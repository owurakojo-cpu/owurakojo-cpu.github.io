import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: './src/content/projects',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    // done = finished, now = working on it, next = planned
    status: z.enum(['done', 'now', 'next']).default('done'),
    date: z.coerce.date(),
    context: z.string().optional(),
    role: z.string().optional(),
    // Everyone else who worked on it
    team: z.array(z.string()).default([]),
    stack: z.array(z.string()).default([]),
    // Names from src/tools.json, each with a sentence on what it did in this project
    tools: z.record(z.string(), z.string()).default({}),
    featured: z.boolean().default(false),
    // true puts it on the home page, which has room for three
    home: z.boolean().default(false),
    // true lists it on the resume page
    resume: z.boolean().default(false),
    draft: z.boolean().default(false),
    color: z.string().default('#451a78'),
    ink: z.string().default('#ffffff'),
    // A full web address, or a page on this site starting with /
    links: z.array(z.object({ label: z.string(), url: z.union([z.url(), z.string().startsWith('/')]) })).default([]),
    // YouTube links. Video files go in the media folder instead.
    youtube: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
    captions: z.record(z.string(), z.string()).default({}),
    mediaNote: z.string().optional(),
  }),
});

const me = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/me' }),
  schema: z.object({ title: z.string(), draft: z.boolean().default(false) }),
});

const experience = defineCollection({
  loader: file('./src/me/experience.yaml'),
  schema: z.object({
    type: z.enum(['work', 'research', 'education', 'leadership', 'award']),
    title: z.string(),
    place: z.string().optional(),
    start: z.coerce.string().optional(),
    end: z.coerce.string().optional(),
    points: z.array(z.string()).default([]),
    logo: z.string().optional(),
    color: z.string().default('#451a78'),
    // Something to try, from src/components/play
    play: z.enum(['base-minus-four', 'power-series']).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, me, experience };
