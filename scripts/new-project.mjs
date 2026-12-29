// npm run new -- "Project name"          a project you're working on now
// npm run new -- "Project name" --next   something you plan to build
// npm run new -- "Project name" --done   something already finished
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const title = args.filter((a) => !a.startsWith('--')).join(' ').trim();
const slug = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) {
  console.error('Give the project a name, for example: npm run new -- "Water sensor"');
  process.exit(1);
}
const dir = `src/content/projects/${slug}`;
if (existsSync(dir)) {
  console.error(`${dir} already exists. Nothing was changed.`);
  process.exit(1);
}
const status = args.includes('--next') ? 'next' : args.includes('--done') ? 'done' : 'now';
const d = new Date();
const today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

mkdirSync(`${dir}/media`, { recursive: true });
writeFileSync(`${dir}/media/.gitkeep`, '');
writeFileSync(`${dir}/index.md`, `---
title: ${JSON.stringify(title)}
summary: One sentence on what it is and who it helps.
status: ${status}        # done, now or next
date: ${today}
# context: Personal project
# role: What you did, if it was a team
team: []            # names of people you built it with
tools: {}           # javascript: What it did in this project (names from src/tools.json)
featured: false     # true puts it first on the home page
resume: false       # true lists it on the resume page
draft: true         # delete this line when it's ready to go public
color: "#451a78"    # background color
ink: "#ffffff"      # text color on top of it
links: []           # - { label: Live site, url: "https://..." }
youtube: []         # - { title: Demo, url: "https://youtu.be/..." }
captions: {}        # 01-photo.jpg: What is happening in it
---

## What it does

## How it's built
`);
console.log(`Created ${dir}
  1. Fill in index.md
  2. Put photos and videos in media/ (01-name.jpg comes first and is the cover)
  3. Run: npm run media
  4. Delete the draft line when it's ready`);
