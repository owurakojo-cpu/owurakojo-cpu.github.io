# Mighty Doffoe's portfolio

See it on your computer:

```sh
npm install     # first time only
npm run dev     # then open http://localhost:4321
```

Yellow notes that start with "Only you see this" show up here and never on the published site.

## Add a project

```sh
npm run new -- "Project name"           # working on it now
npm run new -- "Project name" --next    # planning to build it
npm run new -- "Project name" --done    # already finished
```

This makes a folder in `src/content/projects/` with an `index.md` to fill in. It stays a draft, hidden from the published site, until you delete the `draft: true` line.

When a project moves along, change its `status` to `now` or `done`. Set `featured: true` to give it a large section on the projects page, `home: true` to put it on the home page (three fit), and `resume: true` to list it on the resume.

## Add photos and videos

1. Drop them in the project's `media/` folder, straight from your phone is fine.
2. Name them in the order you want: `01-first-prototype.jpg`, `02-testing.mov`. The first one is the cover.
3. Run `npm run media`. It converts iPhone files, shrinks big ones and removes location data. Your untouched files move to `originals/`, which isn't published or committed, so back that folder up yourself.
4. Add captions in `index.md` using the final file name: `02-testing.mp4: First test outdoors.`

For videos longer than a minute or two, upload to YouTube and add the link under `youtube:` instead.

Converting video needs ffmpeg (`brew install ffmpeg`). Converting iPhone HEIC photos needs a Mac.

## Show the tools and languages

Each project page has a "What it's made with" section with a logo for each tool. Under `tools:` in `index.md`, write one line per tool saying what it did in that project:

```yaml
tools:
  javascript: "Runs the search."
  raspberry-pi: "Stays on all day to host the app."
```

The names come from `src/tools.json`. To add a new one, put its logo in `public/logos/` and add a line there. Most logos come from [Devicon](https://devicon.dev) (MIT) and [Simple Icons](https://simpleicons.org) (CC0); they belong to their owners. Wake-on-LAN, Scrum, the card reader and the data feeds use plain drawn symbols.

## Change things about you

Anything marked `draft: true` is an example that only you see. Replace the words, then delete that line.

- **Your portrait:** one photo in `src/media/portrait/`
- **Other photos and videos:** `src/media/photos/`, in filename order. Captions go in `captions.json` there: `{ "01-graduation.jpg": "Graduation day" }`
- **Your story:** `src/me/story.md`
- **Your aspirations:** `src/me/aspirations.md`
- **Jobs, research, education, leadership, honors:** `src/me/experience.yaml`. The resume page builds itself from this and can be saved as a PDF.
- **Photos and logos for a job or activity:** put photos in `src/media/experience/`, named after its id in `experience.yaml`: `akomapa-1.jpg`, `african-student-association-1.jpg`. Captions go in `captions.json` there. Logos go in `public/logos/places/`. The campus and resort photos come from Wikimedia Commons, and their credit lines must stay.
- **Your own resume file:** save it as `public/resume.pdf` and the resume page offers it as a download
- **Opening line, email, links, skills:** `src/profile.json`. A link looks like `{ "label": "LinkedIn", "url": "https://..." }`
- **Web address:** `siteUrl`. Change it if you get your own address.

Run `npm run media` after adding photos from your phone.

To take a project off the site without losing it, move its folder from `src/content/projects/` to `hidden-projects/`. Move it back to show it again.

## The demos

`demos/` holds in-browser versions of Nkwapa Health, StatsHub, Mailroom and Kay Home Server. Each uses the real app's screens, with `server.js` standing in for the real server. Nkwapa's made-up people are in `people.js`. StatsHub shows live NBA data, so only its sign-in is pretend.

Mailroom's own code is in the `personal` repository on GitHub (`project-JD/Project Two/FrontEnd/mailroom`). `demos/mailroom/app` is a copy of its screens with a few fixes, and `demo.css` makes them fit a phone.

Kay Home Server lives in its own folder next to this repository (`kay-home-server`). `demos/kay-home-server/build.mjs` copies its two apps from there, and `remote.html` is the pretend computer that the remote buttons open; set `KAY_HOME` if it is somewhere else. If the folder isn't found, the demo already built is kept.

After changing either app or its demo, run `npm run demo`, then `npm run build`.

Never put real patient information in them: everything in a demo is public.

## Publish

`npm run build` puts the finished site in `dist/`. Any static host can serve it.

## Publish

The site is live at https://owurakojo-cpu.github.io. Every push to `main` rebuilds and publishes it in a minute or two (`.github/workflows/publish.yml`). Demos are published as last built, so run `npm run demo` before pushing a demo change.
