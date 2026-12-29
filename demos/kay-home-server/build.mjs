// Copies the real screens of KAY's Movies and Kay Console and puts server.js behind them.
// The apps live in their own folder; set KAY_HOME if it is somewhere else.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const home = process.env.KAY_HOME || join(here, '../../../../kay-home-server');
const out = join(here, '../../public/demo/kay-home-server');
if (!existsSync(join(home, 'raspberry-pi'))) {
  console.log(`Kay home server not found at ${home}. Keeping the demo that is already built.`);
  process.exit();
}

const bar = readFileSync(join(here, 'bar.html'), 'utf8');
const fill = (values) => bar.replace(/{{([\w-]+)}}/g, (_, k) => values[k] ?? '');
/** Replaces text that must be there, so a change in the app can't break the demo quietly. */
function swap(text, from, to) {
  if (!text.includes(from)) throw new Error(`Not found in the app: ${from}`);
  return text.replaceAll(from, to);
}
function build(app, to, root, values) {
  const from = join(home, 'raspberry-pi', app, 'public');
  mkdirSync(to, { recursive: true });
  for (const f of ['styles.css', 'fonts']) cpSync(join(from, f), join(to, f), { recursive: true });
  let html = readFileSync(join(from, 'index.html'), 'utf8').replace(/ *<link rel="(manifest|apple-touch-icon)".*\n/g, '').replace(/(href|src)="\/(?=[\w])/g, '$1="');
  html = swap(html, '<html lang="en">', `<html lang="en" data-root="${root}">`);
  html = swap(html, '<body>', `<body>\n${fill(values)}`);
  html = swap(html, '<script src="app.js"></script>', `<script src="${root}server.js"></script>\n  <script src="app.js"></script>`);
  writeFileSync(join(to, 'index.html'), html);
  return readFileSync(join(from, 'app.js'), 'utf8');
}

rmSync(out, { recursive: true, force: true });
const movies = build('movies', out, '', { back: '../../work/kay-home-server/', note: 'Made-up movies with short, silent clips. Nothing here is a real computer.', movies: './index.html', 'movies-on': ' aria-current="page"', console: 'console/index.html' });
writeFileSync(join(out, 'app.js'), swap(movies, "if ('serviceWorker' in navigator)", 'if (false)'));
mkdirSync(join(out, 'icons'));
cpSync(join(home, 'raspberry-pi/movies/public/icons/icon.svg'), join(out, 'icons/icon.svg'));
const panel = build('console', join(out, 'console'), '../', { back: '../../../work/kay-console/', note: 'A pretend PC and Raspberry Pi. Switch things off, move files, try anything.', movies: '../index.html', console: './index.html', 'console-on': ' aria-current="page"' });
writeFileSync(join(out, 'console/app.js'), panel);
cpSync(join(home, 'raspberry-pi/console/public/icon.svg'), join(out, 'console/icon.svg'));
const top = fill({ back: '../../../work/kay-remote/', note: 'A stand-in for a remote session. The real one shows the computer itself.', movies: '../index.html', console: '../console/index.html' });
mkdirSync(join(out, 'remote'));
cpSync(join(home, 'raspberry-pi/remote/web/kay-remote.svg'), join(out, 'remote/kay-remote.svg'));
writeFileSync(join(out, 'remote/index.html'), swap(readFileSync(join(here, 'remote.html'), 'utf8'), '<body>', `<body>\n${top}`));
cpSync(join(here, 'media'), join(out, 'media'), { recursive: true });
cpSync(join(here, 'server.js'), join(out, 'server.js'));
console.log(`Built ${out}`);
