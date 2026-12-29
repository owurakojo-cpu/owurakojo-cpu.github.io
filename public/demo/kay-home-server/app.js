'use strict';
/* KAY's Movies — browser side. Plain JavaScript, no build step. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = $('#view');

const state = {
  movies: [], shows: [], byId: new Map(), showOf: new Map(),
  tab: 'home', folder: 'All', query: '', error: null, loaded: false, season: {},
};

// ---------- progress + watched (remembered per device) ----------
const PROGRESS_KEY = 'kay.progress.v1';
const WATCHED_KEY = 'kay.watched.v1';
const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const readProgress = () => readJSON(PROGRESS_KEY);
const readWatched = () => readJSON(WATCHED_KEY);
function getProgress(id) { return readProgress()[id]; }
function setProgress(id, t, d) {
  const p = readProgress();
  if (d && t / d > 0.95) { markWatched(id); delete p[id]; }       // finished
  else if (!d || t < 15) delete p[id];                            // barely started
  else p[id] = { t: Math.floor(t), d: Math.floor(d), at: Date.now() };
  writeJSON(PROGRESS_KEY, p);
}
function markWatched(id) { const w = readWatched(); w[id] = Date.now(); writeJSON(WATCHED_KEY, w); }

/** Where someone is in a series: the episode to play next, and whether to resume it. */
function showStatus(show) {
  const prog = readProgress(), watched = readWatched();
  let last = null;
  for (const e of show.episodes) {
    const at = Math.max(prog[e.id]?.at || 0, watched[e.id] || 0);
    if (at && (!last || at > last.at)) last = { e, at, inProgress: Boolean(prog[e.id]) };
  }
  if (!last) return { next: show.episodes[0], resume: false, started: false, at: 0 };
  if (last.inProgress) return { next: last.e, resume: true, started: true, at: last.at };
  const nxt = show.episodes[show.episodes.indexOf(last.e) + 1];
  return { next: nxt || null, resume: false, started: true, finished: !nxt, at: last.at };
}

// ---------- helpers ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: opts.body ? { 'content-type': 'application/json' } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.locked) { showLock(); throw new Error('locked'); }
  if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), data);
  return data;
}
const fmtSize = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);
const fmtTime = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h ${m}m` : m ? `${m}m` : 'under 1m'; };
const fmtRuntime = (min) => (min ? fmtTime(min * 60) : null);
function hue(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
// Titles without artwork get one of these pairs: background, then lettering.
const INKS = [['#8f2f17', '#ffd9b0'], ['#17485a', '#bfe9ee'], ['#5b2145', '#ffc9d6'], ['#1f5138', '#d2f0b8'], ['#7a4a0c', '#ffe3a3'], ['#2b3270', '#ccd4ff']];
function genStyle(title) {
  const [back, ink] = INKS[hue(title) % INKS.length];
  return `--back: ${back}; --ink: ${ink}`;
}
const titleOf = (x) => x.meta?.title || x.title;
const yearOf = (x) => x.year || x.meta?.year || null;
const posterOf = (x) => x.poster || x.meta?.poster || null;
const backdropOf = (x) => x.meta?.backdrop || posterOf(x);
const epCode = (e) => (e.season === 0 ? `Special ${e.episode}` : `S${e.season}:E${e.episode}${e.episodeEnd ? '–' + e.episodeEnd : ''}`);
const epTitle = (e) => e.meta?.name || e.title;
const seasonName = (n) => (n === 0 ? 'Specials' : `Season ${n}`);

function convertBadge(x) {
  if (x.convert?.state === 'converting') return `<span class="badge busy">Converting ${x.convert.progress ?? 0}%</span>`;
  if (x.convert?.state === 'queued') return '<span class="badge busy">Converting soon</span>';
  if (!x.playable) return `<span class="badge" title="This format may not play in the browser">${esc(x.ext.slice(1).toUpperCase())}</span>`;
  return '';
}
function posterHTML(x, { progress = true, label = null } = {}) {
  const img = posterOf(x);
  const t = titleOf(x);
  let p = null;
  if (progress && x.type === 'movie') p = getProgress(x.id);
  return `<div class="poster">
    ${img
      ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">`
      : `<div class="gen-poster" style="${genStyle(t)}"><b>${esc(t)}</b>${yearOf(x) ? `<em>${yearOf(x)}</em>` : ''}</div>`}
    ${x.type === 'movie' ? convertBadge(x) : ''}
    ${label ? `<span class="badge epcode">${esc(label)}</span>` : ''}
    ${p ? `<div class="progress"><i style="width:${Math.round((p.t / p.d) * 100)}%"></i></div>` : ''}
  </div>`;
}
function cardHTML(x) {
  let sub = yearOf(x) || '&nbsp;';
  let label = null;
  if (x.type === 'show') {
    const st = showStatus(x);
    const n = x.episodes.length;
    sub = `${x.seasons.filter((s) => s > 0).length || 1} season${x.seasons.filter((s) => s > 0).length > 1 ? 's' : ''} · ${n} episode${n > 1 ? 's' : ''}`;
    if (st.started && st.next) label = epCode(st.next);
  }
  const target = x.type === 'show' ? `data-show="${esc(x.id)}"` : `data-id="${esc(x.id)}"`;
  return `<button class="card" ${target} aria-label="${esc(titleOf(x))}${yearOf(x) ? ' ' + yearOf(x) : ''}">
    ${posterHTML(x, { label })}
    <div class="card-title">${esc(titleOf(x))}</div>
    <div class="card-sub">${sub}</div>
  </button>`;
}

// ---------- lock screen ----------
let pin = '';
function showLock() {
  $('#app').hidden = true; $('#player').hidden = true; $('#lock').hidden = false;
  pin = ''; drawDots();
}
function drawDots() { $('#pin-dots').innerHTML = Array.from({ length: Math.max(4, pin.length) }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join(''); }
async function tryUnlock() {
  if (pin.length < 4) return;
  try { await api('/api/unlock', { method: 'POST', body: { pin } }); $('#lock').hidden = true; boot(); }
  catch (e) { $('#pin-error').textContent = e.message === 'locked' ? '' : e.message; pin = ''; drawDots(); }
}
$('#pinpad').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('#pin-error').textContent = '';
  if (b.dataset.k === 'clear') pin = '';
  else if (b.dataset.k === 'ok') return tryUnlock();
  else if (pin.length < 8) pin += b.textContent;
  drawDots();
});
document.addEventListener('keydown', (e) => {
  if ($('#lock').hidden) return;
  if (/^\d$/.test(e.key) && pin.length < 8) { pin += e.key; drawDots(); }
  else if (e.key === 'Backspace') { pin = pin.slice(0, -1); drawDots(); }
  else if (e.key === 'Enter') tryUnlock();
});

// ---------- library ----------
function setLibrary(data) {
  state.movies = data.movies || [];
  state.shows = data.shows || [];
  state.byId = new Map();
  state.showOf = new Map();
  for (const m of state.movies) state.byId.set(m.id, m);
  for (const s of state.shows) {
    state.byId.set(s.id, s);
    for (const e of s.episodes) { state.byId.set(e.id, e); state.showOf.set(e.id, s); }
  }
}
async function loadLibrary(refresh = false) {
  const btn = $('#refresh');
  btn.classList.add('spin');
  try {
    const data = await api(`/api/library${refresh ? '?refresh=1' : ''}`);
    setLibrary(data);
    state.error = null;
    try { localStorage.setItem('kay.library.v2', JSON.stringify(data)); } catch {}
    if (refresh) toast(`Library updated: ${state.movies.length} movies, ${state.shows.length} series`);
  } catch (e) {
    if (e.message === 'locked') return;
    state.error = e;
    // Offline? Show the last list we saw so the app isn't empty.
    if (!state.movies.length && !state.shows.length) {
      try { const cached = JSON.parse(localStorage.getItem('kay.library.v2')); if (cached) setLibrary(cached); } catch {}
    }
  } finally {
    state.loaded = true;
    btn.classList.remove('spin');
    if (!playing) route();
  }
}

function folders() {
  const top = new Set(state.movies.map((m) => m.category).filter(Boolean));
  return top.size > 1 ? ['All', ...[...top].sort((a, b) => (a === 'Movies' ? -1 : b === 'Movies' ? 1 : a.localeCompare(b)))] : [];
}
function matches(x, q) {
  const hay = [titleOf(x), x.title, yearOf(x), ...(x.meta?.genres || []), ...(x.meta?.cast || []).slice(0, 4)].join(' ').toLowerCase();
  return hay.includes(q) || (x.type === 'show' && x.episodes.some((e) => epTitle(e).toLowerCase().includes(q)));
}

// ---------- views ----------
function setTab(tab) {
  state.tab = tab;
  $$('.nav a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.tab === tab)));
}
function skeleton() {
  view.innerHTML = `<div class="section first"><div class="grid">${'<div class="poster skeleton"></div>'.repeat(12)}</div></div>`;
}
function emptyOrError() {
  if (!state.loaded) { skeleton(); return true; }
  if (state.error && !state.movies.length && !state.shows.length) {
    view.innerHTML = `<div class="state"><div>
      <h2>${state.error.offline ? 'The movie server is asleep' : 'Something went wrong'}</h2>
      <p>${esc(state.error.message)} ${state.error.offline ? 'Ask whoever runs Kay Console to wake up the PC, then try again.' : ''}</p>
      <button class="btn play" id="retry">Try again</button></div></div>`;
    $('#retry').onclick = () => loadLibrary(true);
    return true;
  }
  if (!state.movies.length && !state.shows.length) {
    view.innerHTML = `<div class="state"><div><h2>Nothing here yet</h2>
      <p>Add movies to the Movies folder and series to the TV Shows folder on the server (using Kay Console or the network share), then press the refresh button.</p></div></div>`;
    return true;
  }
  return false;
}
function warnBanner() {
  return state.error ? `<div class="section"><div class="warn">Can't reach the server right now. Showing the last list we saw.</div></div>` : '';
}
function footer() {
  const any = state.movies.some((m) => m.meta) || state.shows.some((s) => s.meta);
  return any ? `<footer class="credits">Movie and series information and images from <b>TMDB</b>. This product uses the TMDB API but is not endorsed or certified by TMDB.</footer>` : '';
}

/** A landscape card that carries on where someone stopped. */
function resumeCardHTML({ item: x, st }) {
  const video = st ? st.next : x;
  const p = getProgress(video.id);
  const art = (st && (video.meta?.still || video.still)) || x.meta?.backdrop;
  const note = [st ? `${epCode(video)} ${epTitle(video)}` : null, p ? `${fmtTime(p.d - p.t)} left` : null].filter(Boolean).join(', ');
  return `<button class="card wide" data-play="${esc(video.id)}" aria-label="${esc(`${p ? 'Resume' : 'Play'} ${titleOf(x)}${st ? `, ${epCode(video)}` : ''}`)}">
    <div class="ep-thumb">${art ? `<img src="${esc(art)}" alt="" loading="lazy">` : `<div class="gen-thumb" style="${genStyle(titleOf(x))}"><span>${esc(titleOf(x))}</span></div>`}
      <span class="ep-play"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></span>
      ${p ? `<div class="progress"><i style="width:${Math.round((p.t / p.d) * 100)}%"></i></div>` : ''}</div>
    <div class="card-title">${esc(titleOf(x))}</div>
    <div class="card-sub">${esc(note)}</div>
  </button>`;
}

function continueItems() {
  const prog = readProgress();
  const items = [];
  for (const m of state.movies) if (prog[m.id]) items.push({ item: m, at: prog[m.id].at });
  for (const s of state.shows) {
    const st = showStatus(s);
    if (st.started && st.next) items.push({ item: s, at: st.at, st });
  }
  return items.sort((a, b) => b.at - a.at);
}

function heroHTML(entry) {
  const x = entry.item;
  const isShow = x.type === 'show';
  const st = isShow ? entry.st || showStatus(x) : null;
  const p = !isShow ? getProgress(x.id) : null;
  const bg = backdropOf(x);
  const sharp = Boolean(x.meta?.backdrop);
  let meta = [yearOf(x), x.meta?.genres?.slice(0, 2).join(', '), !isShow && x.meta?.runtime ? fmtRuntime(x.meta.runtime) : null, p ? `${fmtTime(p.d - p.t)} left` : null];
  let playId = x.id, playLabel = p ? 'Resume' : 'Play';
  if (isShow && st.next) {
    playId = st.next.id;
    playLabel = `${st.resume ? 'Resume' : 'Play'} ${epCode(st.next)}`;
    if (st.started) meta = [`${epCode(st.next)} · ${epTitle(st.next)}`];
  }
  const overview = x.meta?.overview;
  return `<section class="hero">
    ${bg ? `<div class="hero-bg${sharp ? ' sharp' : ''}" style="background-image:url('${esc(bg)}')"></div>` : `<div class="hero-bg gen" style="${genStyle(titleOf(x))}"></div>`}
    <div class="hero-content">
      <h1>${esc(titleOf(x))}</h1>
      <div class="meta">${meta.filter(Boolean).map(esc).join(' · ')}</div>
      ${overview ? `<p class="overview clamp3">${esc(overview)}</p>` : ''}
      <div class="actions">
        <button class="btn play" data-play="${esc(playId)}"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>${esc(playLabel)}</button>
        <button class="btn alt" ${isShow ? `data-show="${esc(x.id)}"` : `data-id="${esc(x.id)}"`}>${isShow ? 'Episodes' : 'More info'}</button>
      </div>
    </div>
    ${sharp ? '' : `<div class="hero-poster">${posterHTML(x, { progress: false })}</div>`}</section>`;
}
const row = (title, items, count = null) => (items.length
  ? `<section class="section"><h2>${esc(title)}${count != null ? ` <small>${count}</small>` : ''}</h2><div class="row">${items.map(cardHTML).join('')}</div></section>` : '');

function renderHome() {
  setTab('home');
  if (emptyOrError()) return;
  const q = state.query.trim().toLowerCase();
  if (q) return renderSearch(q);
  const cont = continueItems();
  const recent = [...state.movies, ...state.shows].sort((a, b) => b.added - a.added).slice(0, 18);
  const heroEntry = cont[0] || (() => {
    const pick = recent.slice(0, 8).find((x) => x.meta?.backdrop) || recent.slice(0, 8).find((x) => posterOf(x)) || recent[0];
    return pick && { item: pick, at: 0 };
  })();
  let html = heroEntry ? heroHTML(heroEntry) : '<div style="height:12px"></div>';
  html += warnBanner();
  // The first one is already the big title at the top.
  if (cont.length > 1) html += `<section class="section"><h2>Continue watching</h2><div class="row wide">${cont.slice(1).map(resumeCardHTML).join('')}</div></section>`;
  if (state.movies.length + state.shows.length > 8) html += row('Recently added', recent);
  if (state.shows.length) html += row('Series', state.shows, state.shows.length);
  const cats = folders().filter((f) => f !== 'All');
  if (cats.length) {
    for (const c of cats) html += row(c, state.movies.filter((m) => m.category === c));
  } else {
    html += row('Movies', state.movies, state.movies.length);
  }
  view.innerHTML = html + footer();
}

function renderSearch(q) {
  const list = [...state.movies.filter((m) => matches(m, q)), ...state.shows.filter((s) => matches(s, q))];
  view.innerHTML = `<section class="section first">
    <h1>Results for “${esc(state.query.trim())}” <small>${list.length}</small></h1>
    ${list.length ? `<div class="grid">${list.map(cardHTML).join('')}</div>` : `<p class="muted">Nothing matches that search.</p>`}
  </section>`;
}

function renderMovies() {
  setTab('movies');
  if (emptyOrError()) return;
  const q = state.query.trim().toLowerCase();
  if (q) return renderSearch(q);
  const fl = folders();
  const list = state.movies.filter((m) => state.folder === 'All' || m.category === state.folder);
  view.innerHTML = `${warnBanner()}<section class="section first">
    <h1>Movies <small>${list.length}</small></h1>
    ${fl.length ? `<div class="filters">${fl.map((f) => `<button class="chip" data-folder="${esc(f)}" aria-pressed="${f === state.folder}">${esc(f)}</button>`).join('')}</div>` : ''}
    ${list.length ? `<div class="grid">${list.map(cardHTML).join('')}</div>` : `<p class="muted">No movies yet. Put movie files in the Movies folder.</p>`}
  </section>${footer()}`;
}

function renderSeries() {
  setTab('series');
  if (emptyOrError()) return;
  const q = state.query.trim().toLowerCase();
  if (q) return renderSearch(q);
  view.innerHTML = `${warnBanner()}<section class="section first">
    <h1>Series <small>${state.shows.length}</small></h1>
    ${state.shows.length ? `<div class="grid">${state.shows.map(cardHTML).join('')}</div>`
    : `<p class="muted">No series yet. Put each show in its own folder inside <b>TV Shows</b>, with files named like <code>Show Name S01E01.mp4</code> or in <code>Season 1</code> folders.</p>`}
  </section>${footer()}`;
}

// ---------- series page ----------
function renderShow(id) {
  const s = state.byId.get(id);
  if (!s || s.type !== 'show') { location.replace('#/series'); return; }
  setTab('series');
  const st = showStatus(s);
  const prog = readProgress(), watched = readWatched();
  if (state.season[id] === undefined) state.season[id] = st.next ? st.next.season : s.seasons[0];
  const season = state.season[id];
  const eps = s.episodes.filter((e) => e.season === season);
  const bg = backdropOf(s);
  const m = s.meta || {};
  const facts = [yearOf(s), m.genres?.slice(0, 3).join(', '), m.rating ? `★ ${m.rating}` : null, `${s.episodes.length} episodes`];
  view.innerHTML = `<section class="show-hero">
      ${bg ? `<div class="hero-bg${m.backdrop ? ' sharp' : ''}" style="background-image:url('${esc(bg)}')"></div>` : `<div class="hero-bg gen" style="${genStyle(titleOf(s))}"></div>`}
      <div class="show-head">
        <div class="show-poster">${posterHTML(s, { progress: false })}</div>
        <div class="show-info">
          <h1>${esc(titleOf(s))}</h1>
          <div class="meta">${facts.filter(Boolean).map(esc).join(' · ')}</div>
          ${m.overview ? `<p class="overview">${esc(m.overview)}</p>` : ''}
          ${m.cast?.length ? `<p class="muted small">With ${esc(m.cast.slice(0, 5).join(', '))}</p>` : ''}
          <div class="actions">
            ${st.next ? `<button class="btn play" data-play="${esc(st.next.id)}"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>${st.resume ? 'Resume' : st.started ? 'Play next:' : 'Play'} ${esc(epCode(st.next))}</button>` : ''}
            ${st.finished ? `<button class="btn play" data-play="${esc(s.episodes[0].id)}" data-restart="1">Watch again from the start</button>` : ''}
            <button class="btn alt" data-back>Back</button>
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      ${s.seasons.length > 1 ? `<div class="filters" role="tablist">${s.seasons.map((n) => `<button class="chip" data-season="${n}" aria-pressed="${n === season}">${esc(m.seasonNames?.[n] && !/^Season \d+$/.test(m.seasonNames[n]) ? m.seasonNames[n] : seasonName(n))}</button>`).join('')}</div>` : `<h2>${esc(seasonName(season))}</h2>`}
      <div class="episodes">
        ${eps.map((e) => {
          const p = prog[e.id];
          const done = watched[e.id] && !p;
          const img = e.meta?.still || e.still;
          const info = [e.meta?.runtime ? fmtRuntime(e.meta.runtime) : null, e.meta?.airDate ? new Date(e.meta.airDate).getFullYear() : null].filter(Boolean).join(' · ');
          return `<button class="ep" data-play="${esc(e.id)}" aria-label="${esc(`${epCode(e)} ${epTitle(e)}`)}">
            <div class="ep-thumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<div class="gen-thumb" style="${genStyle(titleOf(s) + e.episode)}"><span>${e.episode}</span></div>`}
              ${p ? `<div class="progress"><i style="width:${Math.round((p.t / p.d) * 100)}%"></i></div>` : ''}
              ${done ? '<span class="watched" title="Watched">✓</span>' : ''}
              ${convertBadge(e)}
              <span class="ep-play"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></span></div>
            <div class="ep-body">
              <div class="ep-title"><span class="ep-num">${e.season === 0 ? 'Special' : e.episode}${e.episodeEnd ? '–' + e.episodeEnd : ''}.</span> ${esc(epTitle(e))}</div>
              ${info ? `<div class="muted small">${esc(info)}</div>` : ''}
              ${e.meta?.overview ? `<p class="ep-overview">${esc(e.meta.overview)}</p>` : ''}
            </div>
          </button>`;
        }).join('')}
      </div>
    </section>${footer()}`;
  window.scrollTo(0, 0);
}

// ---------- movie detail sheet ----------
function openDetail(id) {
  const m = state.byId.get(id);
  if (!m || m.type !== 'movie') return;
  closeDetail();
  const p = getProgress(id);
  const meta = m.meta || {};
  const facts = [
    yearOf(m), meta.certification, meta.runtime ? fmtRuntime(meta.runtime) : null, meta.rating ? `★ ${meta.rating}` : null,
    ...(meta.genres || []).slice(0, 3),
  ].filter(Boolean);
  const tech = [m.ext.slice(1).toUpperCase(), fmtSize(m.size),
    m.subtitles.length ? `CC ${m.subtitles.map((s) => s.label).join(', ')}` : null,
    m.audio?.length ? `Audio: ${['Main', ...m.audio.map((a) => a.label)].join(', ')}` : null,
    m.category && m.category !== 'Movies' ? m.category : null].filter(Boolean);
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(titleOf(m))}">
    <div class="sheet-art" style="${meta.backdrop ? `background-image:url('${esc(meta.backdrop)}')` : genStyle(titleOf(m))}"></div>
    <button class="icon-btn close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg></button>
    ${posterHTML(m, { progress: false })}
    <div class="sheet-body">
      <h2>${esc(titleOf(m))}</h2>
      ${meta.tagline ? `<div class="tagline">${esc(meta.tagline)}</div>` : ''}
      <div class="facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</div>
      ${meta.overview ? `<p class="overview">${esc(meta.overview)}</p>` : ''}
      ${meta.director || meta.cast?.length ? `<p class="muted small">${meta.director ? `Directed by ${esc(meta.director)}. ` : ''}${meta.cast?.length ? `With ${esc(meta.cast.slice(0, 5).join(', '))}.` : ''}</p>` : ''}
      ${p ? `<div class="muted">Stopped at ${fmtTime(p.t)} of ${fmtTime(p.d)}</div>` : ''}
      ${convertNote(m)}
      <div class="actions">
        <button class="btn play" data-play="${esc(m.id)}"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>${p ? 'Resume' : 'Play'}</button>
        ${p ? `<button class="btn alt" data-play="${esc(m.id)}" data-restart="1">Start over</button>` : ''}
      </div>
      <div class="tech">${tech.map(esc).join(' · ')}</div>
    </div></div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('.close')) history.back(); });
  document.body.appendChild(wrap);
  document.body.classList.add('noscroll');
  $('#app').inert = true; // keeps the keyboard inside the details
  $('.btn.play', wrap).focus();
}
function convertNote(x) {
  if (x.convert?.state === 'converting') return `<div class="note">This file is being converted so it plays everywhere (${x.convert.progress ?? 0}% done). You can try playing it now, or come back soon.</div>`;
  if (x.convert?.state === 'queued') return '<div class="note">This file is waiting to be converted so it plays everywhere.</div>';
  if (x.convert?.state === 'failed') return '<div class="warn">The automatic converter couldn\'t convert this file. See Kay Console → Library.</div>';
  if (!x.playable) return `<div class="warn">This is a ${esc(x.ext.slice(1).toUpperCase())} file. Many browsers can't play it. The converter on the PC turns it into MP4 automatically.</div>`;
  return '';
}
function closeDetail() { $$('.sheet-backdrop').forEach((el) => el.remove()); $('#app').inert = false; if ($('#player').hidden) document.body.classList.remove('noscroll'); }

// ---------- player ----------
const video = $('#video');
const extAudio = new Audio();
extAudio.preload = 'auto';
let playing = null, saveTimer = null, idleTimer = null, extOn = false, upNextTimer = null;

function nextEpisode(e) {
  const s = state.showOf.get(e?.id);
  if (!s) return null;
  return s.episodes[s.episodes.indexOf(e) + 1] || null;
}
function play(id, restart = false) {
  const m = state.byId.get(id);
  if (!m || m.type === 'show') return;
  closeDetail();
  hideUpNext();
  playing = m;
  $('#player').hidden = false;
  document.body.classList.add('noscroll');
  $('#player-error').hidden = true;
  const show = state.showOf.get(id);
  const title = show ? `${titleOf(show)} · ${epCode(m)} · ${epTitle(m)}` : titleOf(m) + (yearOf(m) ? ` (${yearOf(m)})` : '');
  $('#player-title').textContent = title;
  document.title = `${show ? titleOf(show) : titleOf(m)} · KAY's Movies`;
  const nxt = nextEpisode(m);
  $('#player-next').hidden = !nxt;
  if (nxt) $('#player-next').dataset.next = nxt.id;

  setSidecar(null);
  video.innerHTML = m.subtitles.map((s) => `<track kind="subtitles" src="${esc(s.url)}" srclang="${esc(s.lang)}" label="${esc(s.label)}">`).join('');
  video.src = m.stream;
  const p = getProgress(id);
  video.addEventListener('loadedmetadata', () => {
    if (p && !restart && p.t < video.duration - 10) video.currentTime = p.t;
    setupAudioMenu();
  }, { once: true });
  video.play().catch(() => { /* autoplay blocked: the user can press play */ });
  clearInterval(saveTimer);
  saveTimer = setInterval(saveNow, 5000);
  poke();
}
function saveNow() { if (playing && video.duration) setProgress(playing.id, video.currentTime, video.duration); }
function stopPlayer() {
  saveNow();
  clearInterval(saveTimer);
  hideUpNext();
  setSidecar(null);
  video.pause();
  video.removeAttribute('src');
  video.innerHTML = '';
  video.load();
  playing = null;
  $('#player').hidden = true;
  $('#audio-menu').hidden = true;
  document.body.classList.remove('noscroll');
  document.title = "KAY's Movies";
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
video.addEventListener('pause', saveNow);
video.addEventListener('ended', () => {
  if (!playing) return;
  markWatched(playing.id);
  setProgress(playing.id, 1, 1);
  const nxt = nextEpisode(playing);
  if (nxt) showUpNext(nxt); else history.back();
});
video.addEventListener('error', () => {
  if (!playing) return;
  const box = $('#player-error');
  box.hidden = false;
  const c = playing.convert?.state;
  box.innerHTML = `<div><h2>${c === 'converting' || c === 'queued' ? 'Almost ready' : "This won't play here"}</h2>
    <p class="muted">${c === 'converting' ? `The PC is converting this file so it plays everywhere (${playing.convert.progress ?? 0}% done). Try again a bit later.`
      : c === 'queued' ? 'The PC will convert this file shortly so it plays everywhere. Try again a bit later.'
      : !playing.playable ? `It's a ${esc(playing.ext.slice(1).toUpperCase())} file, which this browser can't play. The converter on the PC normally fixes this by itself. Check Kay Console → Library.`
      : 'The server may be offline, or the file may be damaged.'}</p>
    <button class="btn play" onclick="history.back()">Back</button></div>`;
});
$('#player-back').addEventListener('click', () => history.back());
$('#player-next').addEventListener('click', (e) => goPlay(e.currentTarget.dataset.next, true));

// Up next (series)
function showUpNext(nxt) {
  const box = $('#upnext');
  let n = 8;
  box.innerHTML = `<div class="upnext-card">
    <div class="muted small">Up next</div>
    <div class="upnext-title">${esc(epCode(nxt))} · ${esc(epTitle(nxt))}</div>
    <div class="actions"><button class="btn play" id="upnext-play">Play now (<span id="upnext-n">${n}</span>)</button><button class="btn alt" id="upnext-cancel">Cancel</button></div>
  </div>`;
  box.hidden = false;
  $('#upnext-play').focus();
  $('#upnext-play').onclick = () => goPlay(nxt.id, true);
  $('#upnext-cancel').onclick = () => { hideUpNext(); };
  upNextTimer = setInterval(() => { n--; const el = $('#upnext-n'); if (el) el.textContent = n; if (n <= 0) goPlay(nxt.id, true); }, 1000);
}
function hideUpNext() { clearInterval(upNextTimer); $('#upnext').hidden = true; $('#upnext').innerHTML = ''; }
function goPlay(id, replace = false) {
  hideUpNext();
  const target = `#/watch/${id}`;
  if (replace) { location.replace(target); } else location.hash = target;
}

// Audio language: the browser's own track switching (Safari) or a separate
// audio file played in step with the video (made by the converter on the PC).
function setSidecar(url) {
  if (!url) {
    if (extOn) { extAudio.pause(); extAudio.removeAttribute('src'); extAudio.load(); video.muted = false; }
    extOn = false;
    return;
  }
  extOn = true;
  extAudio.src = url;
  extAudio.volume = video.volume;
  video.muted = true;
  extAudio.currentTime = video.currentTime;
  if (!video.paused) extAudio.play().catch(() => {});
}
video.addEventListener('play', () => { if (extOn) { extAudio.currentTime = video.currentTime; extAudio.play().catch(() => {}); } });
video.addEventListener('playing', () => { if (extOn) extAudio.play().catch(() => {}); });
['pause', 'waiting'].forEach((ev) => video.addEventListener(ev, () => { if (extOn) extAudio.pause(); }));
video.addEventListener('seeked', () => { if (extOn) extAudio.currentTime = video.currentTime; });
video.addEventListener('ratechange', () => { extAudio.playbackRate = video.playbackRate; });
video.addEventListener('volumechange', () => {
  if (!extOn) return;
  extAudio.volume = video.volume;
  if (!video.muted) video.muted = true; // the sound comes from the separate audio file
});
video.addEventListener('timeupdate', () => {
  if (extOn && !video.paused && Math.abs(extAudio.currentTime - video.currentTime) > 0.3) extAudio.currentTime = video.currentTime;
});

function audioOptions() {
  const native = video.audioTracks;
  if (native && native.length > 1) {
    return [...native].map((t, i) => ({ label: t.label || langName(t.language) || `Track ${i + 1}`, lang: t.language, active: t.enabled, pick: () => { [...native].forEach((x, j) => (x.enabled = j === i)); } }));
  }
  if (playing?.audio?.length) {
    return [{ label: 'Main audio', lang: '', active: !extOn, pick: () => setSidecar(null) },
      ...playing.audio.map((a) => ({ label: a.label, lang: a.lang, active: extOn && extAudio.src.endsWith(a.url), pick: () => setSidecar(a.url) }))];
  }
  return [];
}
function langName(code) { try { return code ? new Intl.DisplayNames([navigator.language], { type: 'language' }).of(code) : ''; } catch { return code; } }
function setupAudioMenu() {
  const opts = audioOptions();
  $('#player-audio').hidden = opts.length < 2;
  // Use the language picked last time, if this movie has it.
  const pref = localStorage.getItem('kay.audioLang');
  if (pref && opts.length > 1) {
    const o = opts.find((x) => x.lang && x.lang.slice(0, 2) === pref);
    if (o && !o.active) o.pick();
  }
}
$('#player-audio').addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('#audio-menu');
  if (!menu.hidden) { menu.hidden = true; return; }
  const opts = audioOptions();
  menu.innerHTML = `<div class="muted small">Audio language</div>${opts.map((o, i) => `<button data-i="${i}" aria-pressed="${o.active}">${o.active ? '✓ ' : ''}${esc(o.label)}</button>`).join('')}`;
  menu.hidden = false;
  menu.onclick = (ev) => {
    const b = ev.target.closest('button[data-i]');
    if (!b) return;
    const o = opts[Number(b.dataset.i)];
    o.pick();
    try { if (o.lang) localStorage.setItem('kay.audioLang', o.lang.slice(0, 2)); else localStorage.removeItem('kay.audioLang'); } catch {}
    menu.hidden = true;
    toast(`Audio: ${o.label}`);
  };
});
document.addEventListener('click', (e) => { if (!e.target.closest('#audio-menu')) $('#audio-menu').hidden = true; });

function poke() {
  $('#player').classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (!video.paused) $('#player').classList.add('idle'); }, 2500);
}
['mousemove', 'touchstart', 'keydown'].forEach((ev) => $('#player').addEventListener(ev, poke, { passive: true }));
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

// ---------- routing ----------
// #/  #/movies  #/series  #/movie/ID  #/show/ID  #/watch/ID[/restart]
let lastList = 'home';
function route() {
  const [, kind, id, extra] = location.hash.split('/');
  if (kind === 'watch' && id) {
    if (!state.byId.has(id)) { if (state.loaded) location.hash = '#/'; return; }
    if (!playing || playing.id !== id) play(id, extra === 'restart');
    return;
  }
  if (playing) stopPlayer();
  if (kind === 'show' && id) { closeDetail(); if (state.loaded) renderShow(id); else skeleton(); return; }
  if (kind === 'movies' || kind === 'series' || !kind || kind === '') lastList = kind || 'home';
  const base = kind === 'movie' ? lastList : kind || 'home';
  if (base === 'movies') renderMovies(); else if (base === 'series') renderSeries(); else renderHome();
  if (kind === 'movie' && id) openDetail(id); else closeDetail();
}
window.addEventListener('hashchange', route);

document.addEventListener('click', (e) => {
  const playBtn = e.target.closest('[data-play]');
  if (playBtn) {
    const target = `#/watch/${playBtn.dataset.play}${playBtn.dataset.restart ? '/restart' : ''}`;
    // Replace the detail-sheet history entry so Back from the player returns to the list.
    if (location.hash.startsWith('#/movie/')) location.replace(target); else location.hash = target;
    return;
  }
  if (e.target.closest('[data-back]')) { history.length > 1 ? history.back() : (location.hash = '#/series'); return; }
  const seasonBtn = e.target.closest('[data-season]');
  if (seasonBtn) {
    const id = location.hash.split('/')[2];
    state.season[id] = Number(seasonBtn.dataset.season);
    const y = window.scrollY;
    renderShow(id);
    window.scrollTo(0, y);
    return;
  }
  const folderBtn = e.target.closest('[data-folder]');
  if (folderBtn) { state.folder = folderBtn.dataset.folder; renderMovies(); return; }
  const showCard = e.target.closest('[data-show]');
  if (showCard) { location.hash = `#/show/${showCard.dataset.show}`; return; }
  const card = e.target.closest('[data-id]');
  if (card && !card.closest('.sheet')) location.hash = `#/movie/${card.dataset.id}`;
});

let searchTimer;
$('#search').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = e.target.value;
    const [, kind] = location.hash.split('/');
    if (!['', undefined, 'movies', 'series'].includes(kind)) history.replaceState(null, '', '#/');
    route();
  }, 150);
});
$('#refresh').addEventListener('click', () => loadLibrary(true));

// Arrow-key navigation between cards (keyboards and TV remotes).
document.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  if (!$('#player').hidden || !$('#lock').hidden || e.target.matches('input')) return;
  const cards = $$('.card, .hero .btn, .sheet .btn, .show-hero .btn, .ep, .filters .chip, .nav a');
  const cur = document.activeElement;
  if (!cards.includes(cur)) { cards[0]?.focus(); e.preventDefault(); return; }
  const r = cur.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bestScore = Infinity;
  for (const c of cards) {
    if (c === cur) continue;
    const b = c.getBoundingClientRect();
    const dx = b.left + b.width / 2 - cx, dy = b.top + b.height / 2 - cy;
    const ok = { ArrowLeft: dx < -5, ArrowRight: dx > 5, ArrowUp: dy < -5, ArrowDown: dy > 5 }[e.key];
    if (!ok) continue;
    const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    const score = horizontal ? Math.abs(dx) + Math.abs(dy) * 3 : Math.abs(dy) + Math.abs(dx) * 0.5;
    if (score < bestScore) { best = c; bestScore = score; }
  }
  if (best) { e.preventDefault(); best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#upnext').hidden) { hideUpNext(); return; }
  if (/^#\/(movie|watch|show)\//.test(location.hash)) history.back();
});

// ---------- install (PWA) ----------
let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('#install').hidden = false; });
$('#install').addEventListener('click', async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null; $('#install').hidden = true;
});
window.addEventListener('appinstalled', () => { $('#install').hidden = true; toast("KAY's Movies is installed"); });
if (false) navigator.serviceWorker.register('/sw.js').catch(() => {});

// ---------- start ----------
function boot() {
  $('#app').hidden = false;
  route();
  loadLibrary();
}
(async () => {
  try {
    const me = await api('/api/me');
    if (me.pinRequired && !me.unlocked) showLock(); else boot();
  } catch { boot(); }
})();
