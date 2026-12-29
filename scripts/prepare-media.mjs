// Makes phone photos and videos ready for the web:
//  - HEIC becomes JPG, big photos are resized, location data is removed
//  - MOV and other video becomes MP4 (1080p at most), with a still image
// Your untouched files are moved to originals/, which is never published or committed.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import sharp from 'sharp';

const projects = 'src/content/projects';
const folders = ['src/media/portrait', 'src/media/photos', 'src/media/experience', ...readdirSync(projects).map((p) => join(projects, p, 'media'))].filter(existsSync);
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
let changed = 0, failed = 0;

function keepOriginal(file) {
  let to = join('originals', file);
  for (let n = 2; existsSync(to); n++) {
    const { dir, name, ext } = parse(join('originals', file));
    to = join(dir, `${name}-${n}${ext}`);
  }
  mkdirSync(dirname(to), { recursive: true });
  renameSync(file, to);
}

async function photo(file, dir, name, ext) {
  const heic = /^\.hei[cf]$/i.test(ext);
  if (!heic) {
    const m = await sharp(file).metadata();
    if (!m.exif && !m.xmp && !m.iptc && Math.max(m.width, m.height) <= 2600) return;
  }
  const out = join(dir, heic ? `${name}.jpg` : `${name}${ext}`);
  if (heic && existsSync(out)) throw new Error(`${out} already exists, so rename one of them`);
  const tmp = join(dir, `.tmp-${name}${heic ? '.jpg' : ext}`);
  const mid = join(dir, `.mid-${name}.jpg`);
  try {
    if (heic) run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', file, '--out', mid]);
    let img = sharp(heic ? mid : file).rotate().resize(2600, 2600, { fit: 'inside', withoutEnlargement: true });
    if (heic || /jpe?g/i.test(ext)) img = img.jpeg({ quality: 88 });
    await img.toFile(tmp);
    keepOriginal(file);
    renameSync(tmp, out);
  } finally {
    rmSync(mid, { force: true });
    rmSync(tmp, { force: true });
  }
  changed++;
  console.log(`photo  ${out}`);
}

function video(file, dir, name, ext) {
  const out = join(dir, `${name}.mp4`);
  const still = join(dir, `${name}.poster.jpg`);
  // An MP4 that already has its still has been through here before.
  if (/^\.mp4$/i.test(ext) && existsSync(still)) return;
  if (!/^\.mp4$/i.test(ext) && existsSync(out)) throw new Error(`${out} already exists, so rename one of them`);
  const tmp = join(dir, `.tmp-${name}.mp4`);
  try {
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1',
      '-vf', "scale=w='if(gt(iw,ih),min(1920,iw),-2)':h='if(gt(iw,ih),-2,min(1920,ih))',scale=trunc(iw/2)*2:trunc(ih/2)*2",
      '-c:v', 'libx264', '-crf', '24', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', tmp]);
    const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp]));
    run('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.min(1, seconds / 3)), '-i', tmp, '-frames:v', '1', '-update', '1', '-q:v', '3', still]);
    keepOriginal(file);
    renameSync(tmp, out);
  } finally {
    rmSync(tmp, { force: true });
  }
  changed++;
  console.log(`video  ${out}`);
}

for (const dir of folders) {
  for (const f of readdirSync(dir)) {
    if (f.startsWith('.')) continue;
    const { name, ext } = parse(f);
    const file = join(dir, f);
    try {
      if (/^\.(heic|heif|jpe?g|png|webp)$/i.test(ext)) await photo(file, dir, name, ext);
      else if (/^\.(mov|mp4|m4v|avi|mkv)$/i.test(ext)) video(file, dir, name, ext);
    } catch (e) {
      failed++;
      const why = e.code === 'ENOENT' ? `${e.path} isn't installed (on a Mac: brew install ffmpeg)` : (e.stderr?.toString().trim() || e.message);
      console.error(`Could not prepare ${file}: ${why}`);
    }
  }
}
console.log(changed ? `${changed} prepared. Originals are in originals/.` : failed ? '' : 'Everything is already ready.');
if (failed) process.exit(1);
