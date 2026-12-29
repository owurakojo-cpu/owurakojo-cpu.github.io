import type { ImageMetadata } from 'astro';
import { getCollection, getEntry } from 'astro:content';

const images = {
  ...import.meta.glob<{ default: ImageMetadata }>('./content/projects/*/media/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', { eager: true }),
  ...import.meta.glob<{ default: ImageMetadata }>('./media/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', { eager: true }),
};
const videos = {
  ...import.meta.glob<string>('./content/projects/*/media/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }),
  ...import.meta.glob<string>('./media/*/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' }),
};

export type Media = { name: string; image?: ImageMetadata; video?: string };

/** Every photo and video in a folder, in filename order. A video's still is `<name>.poster.jpg`. */
export function mediaIn(folder: string): Media[] {
  const inside = <T,>(files: Record<string, T>) =>
    Object.entries(files)
      .filter(([path]) => path.startsWith(`./${folder}/`))
      .map(([path, value]) => [path.split('/').pop()!, value] as const);
  const stills = new Map(inside(images).map(([name, file]) => [name, file.default]));
  const list: Media[] = [];
  for (const [name, video] of inside(videos)) {
    const poster = name.replace(/\.\w+$/, '.poster.jpg');
    list.push({ name, video, image: stills.get(poster) });
    stills.delete(poster);
  }
  for (const [name, image] of stills) list.push({ name, image });
  return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

export const projectMedia = (id: string) => mediaIn(`content/projects/${id}/media`);

export async function allProjects() {
  const list = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return list.sort((a, b) => +b.data.date - +a.data.date);
}

export const when = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function youtubeId(url: string) {
  const u = new URL(url);
  const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') ?? u.pathname.split('/').pop();
  if (!id) throw new Error(`Not a YouTube video link: ${url}`);
  return id;
}

/** story.md or aspirations.md. A draft is only returned while working locally. */
export async function mePage(id: string) {
  const page = await getEntry('me', id);
  return page && (import.meta.env.DEV || !page.data.draft) ? page : undefined;
}

const groups = { work: 'Work', research: 'Research', education: 'Education', leadership: 'Leadership and community', award: 'Honors' } as const;

export async function experienceGroups() {
  const all = await getCollection('experience', ({ data }) => import.meta.env.DEV || !data.draft);
  // Newest first: whatever ended last, then whatever started last. Undated entries go at the end.
  const time = (text?: string) => (!text ? 0 : /present|now/i.test(text) ? Infinity : Date.parse(`1 ${text}`) || Date.parse(text) || 0);
  const newer = (a: number, b: number) => (a === b ? 0 : b > a ? 1 : -1);
  all.sort((a, b) => newer(time(a.data.end ?? a.data.start), time(b.data.end ?? b.data.start)) || newer(time(a.data.start), time(b.data.start)));
  return Object.entries(groups)
    .map(([type, label]) => ({ type, label, items: all.filter((e) => e.data.type === type) }))
    .filter((g) => g.items.length);
}

export const years = (d: { start?: string; end?: string }) => [d.start, d.end].filter(Boolean).join(' to ');
