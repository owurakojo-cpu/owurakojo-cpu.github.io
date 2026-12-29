/* Stands in for the Raspberry Pi and the Windows PC, so both apps run in one browser tab.
   Every movie, person and computer here is made up. Nothing is sent anywhere. */
(() => {
  const ROOT = document.documentElement.dataset.root; // '' for the movie app, '../' for the console
  const KEY = 'kay.demo.v1';
  const media = (f) => `${ROOT}media/${f}`;
  const GB = 1e9, DAY = 864e5, T0 = Date.UTC(2026, 10, 2, 19);

  // ---------- the made-up library ----------
  const film = (id, title, year, file, gb, art, added, meta, more = {}) => ({ id, title, year, path: file, size: gb * GB, art, added: T0 - added * DAY, meta: meta && { title, year, ...meta }, subtitles: [], ...more });
  const MOVIES = [
    film('harbor', 'Night Harbor', 2021, 'Movies/Night Harbor (2021)/Night Harbor (2021).mp4', 3.4, 'harbor', 1, {
      tagline: 'Some tides always come back.', certification: 'PG', runtime: 112, rating: 7.9, genres: ['Mystery', 'Drama'], director: 'Marcus Lee', cast: ['Grace Boateng', 'Daniel Shaw', 'Ines Duarte'],
      overview: 'A retired detective returns to the fishing town she left decades ago, where a missing boat and an old promise pull her back into one last case.' }, { subtitles: ['en', 'fr'] }),
    film('lanterns', 'Paper Lanterns', 2019, 'Movies/Paper Lanterns (2019).mp4', 2.8, 'lanterns', 3, {
      tagline: 'Every light is a letter home.', certification: 'PG', runtime: 104, rating: 8.2, genres: ['Drama', 'Family'], director: 'Lena Osei', cast: ['Mei Tanaka', 'Samuel Reed', 'Ada Mensah'],
      overview: 'Each autumn a hillside town sends lanterns into the sky. This year, one of them comes back with an answer.' }, { subtitles: ['en'] }),
    film('summer', 'The Long Summer', 2016, 'Movies/The Long Summer (2016).mp4', 2.1, 'summer', 9, {
      certification: 'PG', runtime: 97, rating: 7.1, genres: ['Drama'], director: 'Peter Hale', cast: ['Rosa Lind', 'Tom Adjei'],
      overview: 'Three cousins spend a dry summer on their grandfather’s farm, and find out why he never sold the far field.' }),
    film('rocket', 'Rocket Fox', 2023, 'Movies/Kids/Rocket Fox (2023).mp4', 1.6, 'rocket', 2, {
      tagline: 'Small paws. Big sky.', certification: 'G', runtime: 84, rating: 7.6, genres: ['Animation', 'Adventure'], director: 'Nana Brooks', cast: ['Ivy Cole', 'Ben Asante'],
      overview: 'A young fox builds a rocket from kitchen parts to return a fallen star before the sky gets too dark.' }, { subtitles: ['en'], category: 'Kids' }),
    film('garden', 'Moon Garden', 2020, 'Movies/Kids/Moon Garden (2020).mp4', 1.5, 'garden', 6, {
      certification: 'G', runtime: 79, rating: 7.4, genres: ['Animation', 'Fantasy'], director: 'Lena Osei', cast: ['Ada Mensah', 'Leo Park'],
      overview: 'When the moon stops rising, a girl plants what is left of its light and waits to see what grows.' }, { category: 'Kids' }),
    film('camp', 'Summer Camp', 2018, 'Movies/Kids/Summer Camp (2018).mp4', 1.4, 'camp', 14, {
      certification: 'PG', runtime: 91, rating: 6.8, genres: ['Comedy', 'Family'], director: 'Tom Adjei', cast: ['Ivy Cole', 'Leo Park'],
      overview: 'Two rival cabins have one week, one lake and one missing canoe to become friends.' }, { category: 'Kids' }),
    film('beach', 'Beach Day', 2024, 'Movies/Family Videos/Beach Day 2024.mp4', 0.9, null, 5, null, { category: 'Family Videos', clip: 'ocean' }),
    film('oldhome', 'Old Home Movie', 1998, 'Movies/Family Videos/Old Home Movie (1998).avi', 1.2, null, 0, null, { category: 'Family Videos', clip: 'summer' }),
  ];
  const ep = (show, dir, s, e, title, art, overview, runtime = 42) => ({ id: `${show}-${s}-${e}`, title, season: s, episode: e, year: null, size: 0.7 * GB, added: T0 - 4 * DAY,
    path: `${dir}${show === 'light' ? `/Season ${s}` : ''}/${show === 'light' ? 'Lighthouse Keepers' : 'Ocean Life'} S0${s}E0${e} - ${title}.mp4`, art, subtitles: [], meta: { name: title, overview, runtime, airDate: `${2021 + s}-06-15`, still: `${art}-back.jpg` } });
  const LK = 'TV Shows/Lighthouse Keepers', OL = 'Documentaries/Ocean Life';
  const SHOWS = [
    { id: 'light', title: 'Lighthouse Keepers', year: 2022, art: 'light', added: T0 - 4 * DAY, meta: { title: 'Lighthouse Keepers', year: 2022, rating: 8.1, genres: ['Drama'], cast: ['Nadia Appiah', 'George Hill'], seasonNames: {},
      overview: 'On a remote island, a new keeper and a stubborn old crew keep the light burning through fog, storms and their own secrets.' },
      episodes: [
        ep('light', LK, 1, 1, 'The New Keeper', 'light', 'Alex arrives on the island and learns the light must never go out.'),
        ep('light', LK, 1, 2, 'Fog', 'harbor', 'A thick fog rolls in and a supply boat goes missing.'),
        ep('light', LK, 1, 3, 'The Storm', 'light', 'The worst storm in fifty years tests everyone.'),
        ep('light', LK, 2, 1, 'Spring Tide', 'harbor', 'A year later, a visitor brings news from the mainland.'),
        ep('light', LK, 2, 2, 'The Second Lamp', 'light', 'A light appears on an island where nobody lives.')] },
    { id: 'ocean', title: 'Ocean Life', year: 2023, art: 'ocean', added: T0 - 11 * DAY, meta: { title: 'Ocean Life', year: 2023, rating: 8.6, genres: ['Documentary'], cast: [], seasonNames: {},
      overview: 'A slow journey from the sunlit reefs to the quiet floor of the sea.' },
      episodes: [ep('ocean', OL, 1, 1, 'The Deep', 'ocean', 'Whales cross a sea that sunlight never reaches.', 51), ep('ocean', OL, 1, 2, 'Reefs', 'ocean', 'A reef wakes up, one colour at a time.', 49)] },
  ];
  const LANG = { en: 'English', fr: 'French', es: 'Spanish', de: 'German' };

  // ---------- what visitors change, kept in this browser ----------
  const fresh = () => {
    const files = {};
    for (const m of MOVIES) { files[m.path] = { size: m.size, at: m.added }; for (const l of m.subtitles) files[m.path.replace(/\.\w+$/, `.${l}.srt`)] = { size: 48000, at: m.added }; }
    for (const s of SHOWS) for (const e of s.episodes) files[e.path] = { size: e.size, at: e.added };
    files['Movies/Night Harbor (2021)/poster.jpg'] = { size: 410000, at: T0 };
    files['Converted originals/Summer Camp (2018).mkv'] = { size: 1.9 * GB, at: T0 - 14 * DAY };
    return {
      power: 'on', wakeAt: 0, files, folders: [], paths: {}, titles: {}, meta: {}, subs: {}, queue: [], paused: false,
      job: { path: 'Movies/Family Videos/Old Home Movie (1998).avi', action: 'transcode', why: ['old video format'], done: 38, at: Date.now() },
      recent: [
        { path: 'Movies/Kids/Summer Camp (2018).mkv', output: 'Movies/Kids/Summer Camp (2018).mp4', status: 'done', message: 'Converted to MP4 (quick copy). Original kept in "Converted originals"', at: T0 - 14 * DAY },
        { path: 'Movies/The Long Summer (2016).mp4', status: 'skipped', message: 'Already plays everywhere', at: T0 - 9 * DAY }],
      online: { tmdbKeySet: true, osApiKeySet: true, osPasswordSet: false, metaLanguage: 'en-US', osUsername: '', subtitleLanguages: 'en, fr', convertAuto: true, keepOriginals: true, encoder: 'auto' },
      settings: { agentUrl: 'http://192.168.1.50:7700', agentTokenSet: true, wolMac: 'AA:BB:CC:DD:EE:FF', wolBroadcast: '255.255.255.255', moviesPinSet: false },
      out: false,
    };
  };
  const seed = () => {
    const at = Date.now();
    localStorage.setItem('kay.progress.v1', JSON.stringify({ harbor: { t: 2520, d: 6720, at }, rocket: { t: 3900, d: 5040, at: at - DAY }, 'light-1-2': { t: 1100, d: 2520, at: at - 2 * DAY } }));
    localStorage.setItem('kay.watched.v1', JSON.stringify({ 'light-1-1': at - 3 * DAY, 'ocean-1-1': at - 5 * DAY }));
  };
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  if (!db) { db = fresh(); try { seed(); } catch { /* private window */ } }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window */ } };
  save();
  window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) db = JSON.parse(e.newValue); });

  // ---------- the pretend computers ----------
  const JOB_SECONDS = 90;
  function tick() {
    if (db.power === 'waking' && Date.now() > db.wakeAt) db.power = 'on';
    if (db.power !== 'on') { if (db.job) db.job.at = Date.now(); return save(); }
    const j = db.job;
    if (j) {
      j.done = Math.min(100, j.done + ((Date.now() - j.at) / 1000 / JOB_SECONDS) * 100); j.at = Date.now();
      if (j.done >= 100) {
        const out = j.path.replace(/\.\w+$/, '.mp4');
        if (db.files[j.path]) movePath(j.path, out);
        db.files[`Converted originals/${j.path.split('/').pop()}`] = { size: 1.2 * GB, at: Date.now() };
        db.recent.unshift({ path: j.path, output: out, status: 'done', message: 'Converted to MP4. Original kept in "Converted originals"', at: Date.now() });
        db.job = null;
      }
    }
    if (!db.job && !db.paused && db.queue.length) db.job = { path: db.queue.shift(), action: 'transcode', why: ['this format does not play in browsers'], done: 0, at: Date.now() };
    save();
  }
  const online = () => db.power === 'on';
  const isVideo = (p) => /\.(mp4|m4v|mov|webm|mkv|avi|wmv|mpe?g|ts)$/i.test(p);
  const plays = (p) => /\.(mp4|m4v|webm|mov)$/i.test(p);
  const extOf = (p) => (p.match(/\.\w+$/) || ['.mp4'])[0].toLowerCase();
  const jobFor = (p) => (db.job?.path === p ? { state: 'converting', progress: Math.round(db.job.done) } : db.queue.includes(p) ? { state: 'queued' } : null);
  /** Renames a file or folder everywhere, including the library's own record of where each title is. */
  function movePath(from, to) {
    const swap = (p) => (p === from ? to : p.startsWith(`${from}/`) ? to + p.slice(from.length) : p);
    for (const p of Object.keys(db.files)) if (swap(p) !== p) { db.files[swap(p)] = db.files[p]; delete db.files[p]; }
    db.folders = db.folders.map(swap);
    for (const x of [...MOVIES, ...SHOWS.flatMap((s) => s.episodes)]) { const now = db.paths[x.id] || x.path; if (swap(now) !== now) db.paths[x.id] = swap(now); }
    db.queue = db.queue.map(swap);
    if (db.job) db.job.path = swap(db.job.path);
  }

  const pic = (art, kind) => (art ? `${art}-${kind}.jpg` : null);
  function subsOf(x, path) {
    const langs = [...x.subtitles, ...(db.subs[x.id] || [])];
    return [...new Set(langs)].map((l) => ({ lang: l, label: LANG[l] || l.toUpperCase(), path: path.replace(/\.\w+$/, `.${l}.srt`), url: media(`${LANG[l] ? l : 'en'}.vtt`) }));
  }
  /** The library in the shape the Windows PC sends it. */
  function library() {
    const entry = (x) => {
      const path = db.paths[x.id] || x.path;
      return db.files[path] && { ...x, path, folder: path.split('/').slice(0, -1).join('/'), ext: extOf(path), playable: plays(path), convert: jobFor(path), subtitles: subsOf(x, path) };
    };
    const known = new Set([...MOVIES, ...SHOWS.flatMap((s) => s.episodes)].map((x) => db.paths[x.id] || x.path));
    const added = Object.keys(db.files).filter((p) => p.startsWith('Movies/') && isVideo(p) && !known.has(p))
      .map((p) => ({ id: `new-${p}`, path: p, title: p.split('/').pop().replace(/\.\w+$/, '').replace(/[._]/g, ' '), year: null, size: db.files[p].size, added: db.files[p].at, subtitles: [], meta: null }));
    const movies = [...MOVIES, ...added].map(entry).filter(Boolean).map((m) => {
      const fix = db.meta[m.id];
      const meta = fix || (m.meta && { ...m.meta, poster: pic(m.art, 'poster'), backdrop: pic(m.art, 'back') });
      const top = m.path.split('/');
      return { ...m, category: top.length > 2 && ['Kids', 'Family Videos'].includes(top[1]) ? top[1] : 'Movies', metaKey: m.id, metaStatus: meta ? 'ok' : 'notfound', meta };
    }).sort((a, b) => a.title.localeCompare(b.title));
    const shows = SHOWS.map((s) => {
      const episodes = s.episodes.map(entry).filter(Boolean);
      return { ...s, episodes, seasons: [...new Set(episodes.map((e) => e.season))], size: episodes.length * 0.7 * GB, metaKey: s.id, metaStatus: 'ok', meta: db.meta[s.id] || { ...s.meta, poster: pic(s.art, 'poster'), backdrop: pic(s.art, 'back') } };
    }).filter((s) => s.episodes.length);
    return { movies, shows };
  }
  /** The same list the way the Raspberry Pi hands it to viewers. */
  function forViewers() {
    const { movies, shows } = library();
    const meta = (m) => m && { ...m, poster: m.poster && media(m.poster), backdrop: m.backdrop && media(m.backdrop), still: m.still && media(m.still) };
    const video = (x, type) => ({ ...x, type, meta: meta(x.meta), stream: x.playable && (x.art || x.clip) ? media(`${x.clip || x.art}.mp4`) : 'data:,', audio: [] });
    return { name: 'Kay Server', movies: movies.map((m) => video(m, 'movie')), shows: shows.map((s) => ({ ...s, type: 'show', meta: meta(s.meta), episodes: s.episodes.map((e) => video(e, 'episode')) })) };
  }
  function listFolder(dir) {
    const items = new Map();
    const under = dir ? `${dir}/` : '';
    for (const [p, f] of [...Object.entries(db.files), ...db.folders.map((p) => [`${p}/`, null])]) {
      if (!p.startsWith(under) || p === under) continue;
      const [name, ...rest] = p.slice(under.length).split('/');
      const path = under + name;
      if (rest.length) { if (!items.has(path)) items.set(path, { name, path, type: 'folder', size: null, modified: f?.at || T0 }); } else items.set(path, { name, path, type: 'file', size: f.size, modified: f.at });
    }
    if (dir && !items.size && !db.folders.includes(dir)) fail(404, 'Folder not found');
    return { path: dir, items: [...items.values()].sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1)) };
  }
  const exists = (p) => p in db.files || db.folders.includes(p) || Object.keys(db.files).some((f) => f.startsWith(`${p}/`));

  function fail(status, error, more) { throw { status, body: { error, ...more } }; }
  const started = Date.now();
  const wobble = (base, by) => Math.round(base + Math.sin(Date.now() / 7000) * by);

  function status() {
    const up = (Date.now() - started) / 1000;
    const out = { configured: true, online: online(), pi: { name: 'Demo Pi', cpu: { load: wobble(9, 4), temp: 47.2 + Math.sin(Date.now() / 9000) }, memory: { used: 1.3e9, total: 4.1e9 }, uptime: 18 * 86400 + up } };
    if (!online()) return { ...out, server: null, error: db.power === 'waking' ? 'The PC is starting up' : 'Windows server is offline or unreachable' };
    const lib = library();
    out.server = { name: 'Demo PC', os: 'Windows 11 Pro', uptime: 6 * 86400 + 5 * 3600 + up, cpu: { load: wobble(db.job ? 58 : 7, 5), cores: 8, temp: db.job ? 61 : 44 }, memory: { used: 7.1e9, total: 17.1e9 }, disk: { used: 1.34e12, free: 0.66e12, total: 2e12 }, movies: lib.movies.length, shows: lib.shows.length };
    return out;
  }
  function convertStatus() {
    return { available: true, paused: db.paused, auto: db.online.convertAuto, encoder: 'Intel graphics chip', queue: db.queue, recent: db.recent,
      current: db.job && { path: db.job.path, action: db.job.action, why: db.job.why, progress: Math.round(db.job.done), elapsed: Math.round((db.job.done / 100) * JOB_SECONDS) } };
  }
  const TITLES = [...MOVIES, ...SHOWS];
  const search = (q) => TITLES.filter((x) => x.meta && x.title.toLowerCase().includes(q.toLowerCase().trim().split(' ')[0]));

  function answer(method, path, q, body) {
    tick();
    const is = (m, p) => method === m && path === p;
    if (is('GET', '/api/me')) return { pinRequired: Boolean(db.pin), unlocked: !db.pin || sessionStorage.getItem('kay.pin') === db.pin, loggedIn: !db.out, needsSetup: false };
    if (is('POST', '/api/login')) { db.out = false; save(); return { ok: true }; }
    if (is('POST', '/api/unlock')) {
      if (body.pin !== db.pin) fail(401, 'Wrong PIN');
      sessionStorage.setItem('kay.pin', body.pin); return { ok: true };
    }
    if (is('POST', '/api/logout')) { db.out = true; save(); return { ok: true }; }
    if (is('GET', '/api/library')) return online() ? forViewers() : fail(502, 'The movie server is switched off or unreachable.', { offline: true });
    if (is('GET', '/api/status')) return status();
    if (is('GET', '/api/settings')) return db.settings;
    if (is('PUT', '/api/settings')) {
      Object.assign(db.settings, { agentUrl: body.agentUrl, wolMac: body.wolMac, wolBroadcast: body.wolBroadcast });
      if ('moviesPin' in body) { db.pin = body.moviesPin; db.settings.moviesPinSet = Boolean(db.pin); }
      save(); return { ok: true };
    }
    if (is('POST', '/api/power/wake')) {
      if (online()) return { message: 'The PC is already on.' };
      db.power = 'waking'; db.wakeAt = Date.now() + 6000; save(); return { message: 'Wake-up signal sent. In this demo the PC takes about 6 seconds to start.' };
    }
    if (method === 'POST' && path.startsWith('/api/power/')) {
      if (!online()) fail(502, 'The PC is already off');
      const restart = path.endsWith('restart');
      db.power = restart ? 'waking' : 'off'; db.wakeAt = Date.now() + 6000; save();
      return { message: restart ? 'Restarting. In this demo it takes about 6 seconds.' : 'The PC is off. The movie app now shows it as asleep. Use Wake up to turn it back on.' };
    }
    if (is('GET', '/api/remote')) return { setup: true, running: true, devices: [{ id: 'pc', name: 'Demo PC', windows: true, online: online(), os: 'Windows 11 Pro' }, { id: 'pi', name: 'Demo Pi', windows: false, online: true, os: 'Raspberry Pi OS' }] };
    if (is('GET', '/api/remote/sign-in')) return { url: 'https://demo-pi.example', user: 'demo', password: '(made up for this demo)' };
    if (!path.startsWith('/api/agent/')) fail(404, 'Not found');

    // Everything below is answered by the Windows PC, so it has to be on.
    if (!online()) fail(502, 'Windows server is offline or unreachable');
    const at = path.slice('/api/agent'.length);
    if (at === '/files' && method === 'GET') return listFolder(q.get('path') || '');
    if (at === '/files' && method === 'DELETE') {
      const p = q.get('path'), gone = (f) => f === p || f.startsWith(`${p}/`);
      for (const f of Object.keys(db.files)) if (gone(f)) delete db.files[f];
      db.folders = db.folders.filter((f) => !gone(f)); db.queue = db.queue.filter((f) => !gone(f));
      if (db.job && gone(db.job.path)) db.job = null;
      save(); return { ok: true };
    }
    if (at === '/files/mkdir') {
      const p = [body.path, body.name].filter(Boolean).join('/');
      if (exists(p)) fail(409, 'That name is already used here');
      db.folders.push(p); save(); return { ok: true };
    }
    if (at === '/files/rename') {
      const parts = body.path.split('/'), name = parts.pop();
      const to = body.name ? [...parts, body.name].join('/') : [body.to.replace(/^\/+|\/+$/g, ''), name].filter(Boolean).join('/');
      if (to !== body.path && exists(to)) fail(409, 'That name is already used here');
      if (`${to}/`.startsWith(`${body.path}/`) && to !== body.path) fail(400, "A folder can't be moved into itself");
      movePath(body.path, to); save(); return { ok: true };
    }
    if (at === '/library') return { ...library(), info: { configured: true, pending: 0, lastError: null } };
    if (at === '/settings' && method === 'GET') return db.online;
    if (at === '/settings') {
      // Keys and passwords are noted as "saved" but never kept.
      for (const [k, v] of Object.entries(body)) { if (['tmdbKey', 'osApiKey', 'osPassword'].includes(k)) db.online[`${k}Set`] = true; else db.online[k] = v; }
      save(); return db.online;
    }
    if (at === '/convert') return convertStatus();
    if (at === '/convert/pause' || at === '/convert/resume') { db.paused = at.endsWith('pause'); save(); return convertStatus(); }
    if (at === '/convert/cancel') { if (db.job) db.recent.unshift({ path: db.job.path, status: 'failed', message: 'Stopped by hand', at: Date.now() }); db.job = null; save(); return { ok: true }; }
    if (at === '/convert/scan') { queueNew(); save(); return { ok: true }; }
    if (at === '/convert/file') { if (!jobFor(body.path)) db.queue.push(body.path); db.recent = db.recent.filter((r) => !(r.path === body.path && r.status === 'failed')); save(); return { ok: true }; }
    if (at === '/meta/refresh') { if (body.key) delete db.meta[body.key]; else db.meta = {}; save(); return { ok: true }; }
    if (at === '/meta/search') return { results: search(q.get('q') || '').map((x) => ({ id: TITLES.indexOf(x), title: x.title, year: x.year, overview: x.meta.overview })) };
    if (at === '/meta/match') {
      const x = TITLES[body.tmdbId];
      if (!x) fail(404, 'Not found');
      db.meta[body.key] = { ...x.meta, poster: pic(x.art, 'poster'), backdrop: pic(x.art, 'back') }; save(); return { ok: true };
    }
    if (at === '/subtitles/search') {
      const name = body.path.split('/').pop().replace(/\.\w+$/, '');
      const langs = body.languages.split(',').map((l) => l.trim().toLowerCase()).filter((l) => LANG[l]);
      return { results: langs.flatMap((lang, i) => [{ fileId: i * 2 + 1, name, lang, downloads: 18420 - i * 5100, exact: true }, { fileId: i * 2 + 2, name: `${name} SDH`, lang, downloads: 3110 - i * 640, hearingImpaired: true }]) };
    }
    if (at === '/subtitles/download') {
      const x = [...MOVIES, ...SHOWS.flatMap((s) => s.episodes)].find((m) => (db.paths[m.id] || m.path) === body.path);
      const saved = body.path.replace(/\.\w+$/, `.${body.lang}.srt`);
      if (x) db.subs[x.id] = [...new Set([...(db.subs[x.id] || []), body.lang])];
      db.files[saved] = { size: 47000, at: Date.now() }; save(); return { saved, remaining: 19 };
    }
    return fail(404, 'Not found');
  }
  function queueNew() {
    for (const p of Object.keys(db.files)) if (isVideo(p) && !plays(p) && !p.startsWith('Converted originals/') && !jobFor(p)) db.queue.push(p);
  }

  // ---------- take the place of the network ----------
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, opts = {}) => {
    const url = String(input.url || input);
    if (!url.startsWith('/api/')) return realFetch(input, opts);
    const u = new URL(url, 'http://demo');
    await new Promise((r) => setTimeout(r, 120));
    const send = (data, status_ = 200) => new Response(JSON.stringify(data), { status: status_, headers: { 'content-type': 'application/json' } });
    try { return send(answer(opts.method || 'GET', u.pathname, u.searchParams, opts.body ? JSON.parse(opts.body) : {})); }
    catch (e) { if (!e.status) throw e; return send(e.body, e.status); }
  };
  // Uploads: only the name and size are noted. The file itself is never read.
  window.XMLHttpRequest = class {
    upload = {};
    open(_, url) { this.folder = new URL(url, 'http://demo').searchParams.get('path') || ''; }
    send(form) {
      const file = form.get('file');
      let pct = 0;
      const step = setInterval(() => {
        pct = Math.min(100, pct + 12);
        this.upload.onprogress?.({ lengthComputable: true, loaded: (file.size * pct) / 100, total: file.size });
        if (pct < 100) return;
        clearInterval(step);
        const p = [this.folder, file.name].filter(Boolean).join('/');
        db.files[p] = { size: file.size, at: Date.now() };
        if (db.online.convertAuto) queueNew();
        save(); this.status = 200; this.responseText = '{}'; this.onload?.();
      }, 120);
    }
  };

  // ---------- things that need the real computers ----------
  const say = (msg) => { const t = document.querySelector('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 5000); };
  const openTab = window.open.bind(window);
  window.addEventListener('click', (e) => {
    const el = e.target.closest('a[href^="/api/"], [data-act="download"]');
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    const url = new URL(el.getAttribute('href') || '/', 'http://demo');
    // The remote buttons open a pretend computer (remote.html) in a new tab.
    if (url.pathname === '/api/remote/go') openTab(`${ROOT}remote/index.html${url.search}`, '_blank'); else say('There is no real file behind this in the demo.');
  }, true);
  window.open = () => { say('There is no real file behind this in the demo.'); return null; };

  window.addEventListener('DOMContentLoaded', () => {
    document.querySelector('#demo-reset')?.addEventListener('click', () => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('kay.')) localStorage.removeItem(k);
      history.replaceState(null, '', location.pathname);
      location.reload();
    });
  });
})();
