'use strict';
/* Kay Console — browser side. Plain JavaScript, no build step. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- helpers ----------
async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: opts.body && !(opts.body instanceof FormData) ? { 'content-type': 'application/json', ...opts.headers } : opts.headers,
    body: opts.body && !(opts.body instanceof FormData) ? JSON.stringify(opts.body) : opts.body,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.endsWith('/login')) { showLogin(); throw new Error('Please log in'); }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const fmtBytes = (n) => {
  if (n == null) return '–';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 100 || i === 0 ? 0 : 1)} ${u[i]}`;
};
const fmtUptime = (s) => {
  if (s == null) return '–';
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
};
const fmtDate = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
function toast(msg, bad = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show${bad ? ' bad' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = 'toast'), 3500);
}

function dialog({ title, text = '', input = null, ok = 'OK', danger = false }) {
  const d = $('#dialog');
  $('#dialog-title').textContent = title;
  $('#dialog-text').textContent = text;
  const inp = $('#dialog-input');
  inp.hidden = input === null;
  inp.value = input ?? '';
  const okBtn = $('#dialog-ok');
  okBtn.textContent = ok;
  okBtn.className = `btn ${danger ? 'danger' : 'primary'}`;
  d.returnValue = '';
  d.showModal();
  if (input !== null) { inp.focus(); inp.select(); }
  return new Promise((resolve) => {
    d.addEventListener('close', () => resolve(d.returnValue === 'ok' ? (input !== null ? inp.value.trim() : true) : null), { once: true });
  });
}

// ---------- login ----------
function showLogin(needsSetup = false) {
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#login-hint').textContent = needsSetup ? 'First time here: choose a console password (6+ characters).' : 'Enter your console password.';
  $('#login-password').focus();
  stopPolling();
}
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-error').textContent = '';
  try {
    await api('/api/login', { method: 'POST', body: { password: $('#login-password').value } });
    $('#login-password').value = '';
    startApp();
  } catch (err) { $('#login-error').textContent = err.message; }
});
$('#logout').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); showLogin(); });

// ---------- tabs ----------
function selectTab(name) {
  $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  $$('.tab').forEach((s) => (s.hidden = s.id !== `tab-${name}`));
  history.replaceState(null, '', `#${name}`);
  if (name === 'files') loadFiles(currentPath);
  if (name === 'settings') loadSettings();
  if (name === 'library') openLibrary(); else closeLibrary();
  if (name === 'remote') loadRemote();
}
$$('.tabs button').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.tab)));
window.addEventListener('hashchange', () => {
  const t = location.hash.slice(1);
  if (!$('#app').hidden && $(`#tab-${t}`) && $(`#tab-${t}`).hidden) selectTab(t);
});

// ---------- dashboard ----------
let pollTimer = null;
function setGauge(id, pct, label) {
  const g = $(id);
  const v = Math.max(0, Math.min(100, Math.round(pct || 0)));
  g.style.setProperty('--v', `${v}%`);
  g.style.setProperty('--c', v > 90 ? 'var(--bad)' : v > 75 ? 'var(--warn)' : 'var(--ok)');
  $('strong', g).textContent = label ?? `${v}%`;
}
async function refreshStatus() {
  let s;
  try { s = await api('/api/status'); } catch { return; }
  const conn = $('#conn');
  conn.textContent = s.online ? 'Server online' : 'Server offline';
  conn.className = `pill ${s.online ? 'ok' : 'bad'}`;

  const alert = $('#dash-alert');
  if (!s.configured) { alert.hidden = false; alert.textContent = 'Not connected yet. Open Settings and type in the server address and token from the Windows PC.'; }
  else if (s.error) { alert.hidden = false; alert.textContent = s.error + (s.online ? '' : '. Try Power → Wake up.'); }
  else alert.hidden = true;

  const srv = s.server;
  $('#dash-title').textContent = !s.configured ? 'Not connected yet' : s.online && !s.error ? 'Everything is running' : s.online ? 'The PC needs attention' : 'The PC is offline';
  if (srv) {
    $('#srv-name').textContent = srv.name;
    setGauge('#g-cpu', srv.cpu.load);
    $('#s-cpu').textContent = `${srv.cpu.cores} cores${srv.cpu.temp ? ` · ${Math.round(srv.cpu.temp)}°C` : ''}`;
    setGauge('#g-mem', (srv.memory.used / srv.memory.total) * 100);
    $('#s-mem').textContent = `${fmtBytes(srv.memory.used)} of ${fmtBytes(srv.memory.total)}`;
    setGauge('#g-disk', (srv.disk.used / srv.disk.total) * 100);
    $('#s-disk').textContent = `${fmtBytes(srv.disk.free)} free of ${fmtBytes(srv.disk.total)}`;
    $('#s-movies').textContent = srv.movies == null ? '–' : `${srv.movies} movies, ${srv.shows ?? 0} series`;
    $('#s-uptime').textContent = fmtUptime(srv.uptime);
    $('#s-os').textContent = srv.os;
  } else {
    ['#g-cpu', '#g-mem', '#g-disk'].forEach((g) => setGauge(g, 0, '–'));
    ['#s-cpu', '#s-mem', '#s-disk'].forEach((x) => ($(x).textContent = 'Offline'));
    ['#srv-name', '#s-os'].forEach((x) => ($(x).textContent = ''));
    ['#s-movies', '#s-uptime'].forEach((x) => ($(x).textContent = '–'));
  }
  const pi = s.pi;
  $('#pi-name').textContent = pi.name;
  $('#p-cpu').textContent = `${pi.cpu.load}%`;
  $('#p-temp').textContent = pi.cpu.temp ? `${pi.cpu.temp.toFixed(1)}°C` : 'n/a';
  $('#p-mem').textContent = `${fmtBytes(pi.memory.used)} / ${fmtBytes(pi.memory.total)}`;
  $('#p-uptime').textContent = fmtUptime(pi.uptime);
}
function startPolling() { stopPolling(); refreshStatus(); pollTimer = setInterval(() => { if (!document.hidden) refreshStatus(); }, 5000); }
function stopPolling() { clearInterval(pollTimer); }

// ---------- files ----------
let currentPath = '';
const VIDEO = /\.(mp4|m4v|mov|webm|mkv|avi|wmv|mpg|mpeg|ts)$/i;
const IMAGE = /\.(jpe?g|png|webp|gif)$/i;
const SUB = /\.(srt|vtt)$/i;

const ICONS = {
  folder: 'M3 5h7l2 2h9v13H3z',
  video: 'M7 4v16l13-8z',
  image: 'M3 4h18v16H3zm2 13h14l-5-7-4 5-2-2z',
  file: 'M6 3h8l5 5v13H6zm7 1.5V9h4.500z',
};

function renderCrumbs(p) {
  const parts = p ? p.split('/') : [];
  const crumbs = [`<button data-path="">Media</button>`];
  parts.forEach((part, i) => {
    crumbs.push(`<span class="sep">/</span><button data-path="${esc(parts.slice(0, i + 1).join('/'))}">${esc(part)}</button>`);
  });
  $('#crumbs').innerHTML = crumbs.join('');
}
$('#crumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) loadFiles(b.dataset.path); });

async function loadFiles(p = '') {
  let data;
  try { data = await api(`/api/agent/files?path=${encodeURIComponent(p)}`); }
  catch (err) { toast(err.message, true); $('#file-rows').innerHTML = ''; $('#files-empty').hidden = false; $('#files-empty').textContent = err.message; return; }
  currentPath = data.path;
  renderCrumbs(currentPath);
  $('#files-empty').hidden = data.items.length > 0;
  $('#files-empty').textContent = 'This folder is empty. Drag movies here or press Upload.';
  $('#file-rows').innerHTML = data.items.map((it) => {
    const kind = it.type === 'folder' ? 'folder' : VIDEO.test(it.name) ? 'video' : IMAGE.test(it.name) ? 'image' : SUB.test(it.name) ? 'sub' : 'file';
    const icon = kind === 'sub' ? 'CC' : `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[kind]}"/></svg>`;
    return `<tr data-path="${esc(it.path)}" data-type="${it.type}" data-name="${esc(it.name)}">
      <td><button class="fname" data-act="open"><span class="ico ${kind}">${icon}</span><span>${esc(it.name)}</span></button></td>
      <td class="hide-sm muted">${it.type === 'folder' ? '–' : fmtBytes(it.size)}</td>
      <td class="hide-sm muted">${fmtDate(it.modified)}</td>
      <td><div class="row-actions">
        ${it.type === 'file' ? '<button data-act="download" title="Download">Download</button>' : ''}
        <button data-act="rename" title="Rename">Rename</button>
        <button data-act="move" title="Move">Move</button>
        <button data-act="delete" class="del" title="Delete">Delete</button>
      </div></td></tr>`;
  }).join('');
}

$('#file-rows').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const row = btn.closest('tr');
  const { path, type, name } = row.dataset;
  try {
    switch (btn.dataset.act) {
      case 'open':
        if (type === 'folder') return loadFiles(path);
        return window.open(`/api/agent/raw?path=${encodeURIComponent(path)}`, '_blank');
      case 'download':
        return (location.href = `/api/agent/raw?download=1&path=${encodeURIComponent(path)}`);
      case 'rename': {
        const newName = await dialog({ title: 'Rename', input: name, ok: 'Rename' });
        if (!newName || newName === name) return;
        await api('/api/agent/files/rename', { method: 'POST', body: { path, name: newName } });
        toast('Renamed');
        break;
      }
      case 'move': {
        const to = await dialog({ title: `Move "${name}"`, text: 'Type the folder to move it into, like Movies/Kids. Leave empty for the main Media folder.', input: currentPath, ok: 'Move' });
        if (to === null) return;
        await api('/api/agent/files/rename', { method: 'POST', body: { path, to } });
        toast('Moved');
        break;
      }
      case 'delete': {
        const sure = await dialog({ title: `Delete "${name}"?`, text: type === 'folder' ? 'The folder and everything inside it will be deleted for good.' : 'This file will be deleted for good. It does not go to the Recycle Bin.', ok: 'Delete', danger: true });
        if (!sure) return;
        await api(`/api/agent/files?path=${encodeURIComponent(path)}`, { method: 'DELETE' });
        toast('Deleted');
        break;
      }
    }
    loadFiles(currentPath);
  } catch (err) { toast(err.message, true); }
});

$('#btn-mkdir').addEventListener('click', async () => {
  const name = await dialog({ title: 'New folder', input: '', ok: 'Create' });
  if (!name) return;
  try { await api('/api/agent/files/mkdir', { method: 'POST', body: { path: currentPath, name } }); loadFiles(currentPath); }
  catch (err) { toast(err.message, true); }
});

// Uploads: XMLHttpRequest gives us a progress bar.
function uploadFiles(files) {
  const folder = currentPath;
  for (const file of files) {
    const el = document.createElement('div');
    el.className = 'upload';
    el.innerHTML = `<span>${esc(file.name)}</span><span class="pct muted">0%</span><div class="bar"><i></i></div>`;
    $('#uploads').prepend(el);
    const form = new FormData();
    form.append('file', file, file.name);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/agent/files/upload?path=${encodeURIComponent(folder)}`);
    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable) return;
      const pct = Math.round((ev.loaded / ev.total) * 100);
      $('i', el).style.width = pct + '%';
      $('.pct', el).textContent = `${pct}% · ${fmtBytes(ev.loaded)} of ${fmtBytes(ev.total)}`;
    };
    xhr.onload = () => {
      const ok = xhr.status >= 200 && xhr.status < 300;
      el.classList.add(ok ? 'done' : 'failed');
      $('i', el).style.width = '100%';
      let msg = 'Done';
      if (!ok) { try { msg = JSON.parse(xhr.responseText).error; } catch { msg = `Failed (${xhr.status})`; } }
      $('.pct', el).textContent = msg;
      if (ok && currentPath === folder) loadFiles(folder);
      if (ok) setTimeout(() => el.remove(), 6000);
    };
    xhr.onerror = () => { el.classList.add('failed'); $('.pct', el).textContent = 'Connection lost'; };
    xhr.send(form);
  }
}
$('#file-input').addEventListener('change', (e) => { uploadFiles(e.target.files); e.target.value = ''; });
const dz = $('#dropzone');
let dragDepth = 0;
dz.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; dz.classList.add('drag'); });
dz.addEventListener('dragover', (e) => e.preventDefault());
dz.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; dz.classList.remove('drag'); } });
dz.addEventListener('drop', (e) => {
  e.preventDefault(); dragDepth = 0; dz.classList.remove('drag');
  const files = [...e.dataTransfer.files];
  if (files.length) uploadFiles(files);
});

// ---------- power ----------
$$('[data-power]').forEach((btn) => btn.addEventListener('click', async () => {
  const action = btn.dataset.power;
  if (action !== 'wake') {
    const sure = await dialog({
      title: action === 'restart' ? 'Restart the PC?' : 'Shut down the PC?',
      text: 'Anyone watching a movie will be interrupted.',
      ok: action === 'restart' ? 'Restart' : 'Shut down',
      danger: true,
    });
    if (!sure) return;
  }
  btn.disabled = true;
  try {
    const r = await api(`/api/power/${action}`, { method: 'POST' });
    $('#power-msg').textContent = r.message || 'Done';
    toast(r.message || 'Done');
  } catch (err) { $('#power-msg').textContent = err.message; toast(err.message, true); }
  finally { btn.disabled = false; }
}));

// ---------- settings ----------
async function loadSettings() {
  const s = await api('/api/settings');
  const f = $('#settings-form');
  f.agentUrl.value = s.agentUrl || '';
  f.agentToken.value = '';
  f.agentToken.placeholder = s.agentTokenSet ? 'Saved. Leave empty to keep it' : 'Paste the token from the Windows PC';
  f.wolMac.value = s.wolMac || '';
  f.wolBroadcast.value = s.wolBroadcast || '';
  f.newPassword.value = '';
  f.moviesPin.value = '';
  f.moviesPin.placeholder = s.moviesPinSet ? 'PIN is set. Leave empty to keep it' : 'No PIN set. Type 4–8 digits to add one';
  f.removePin.checked = false;
  f.removePin.parentElement.hidden = !s.moviesPinSet;
  loadOnlineSettings();
}
async function loadOnlineSettings() {
  const f = $('#online-form');
  let s;
  try { s = await api('/api/agent/settings'); } catch (err) { $('#online-msg').textContent = `Can't reach the PC: ${err.message}`; f.querySelectorAll('input,select,button').forEach((el) => (el.disabled = true)); return; }
  f.querySelectorAll('input,select,button').forEach((el) => (el.disabled = false));
  $('#online-msg').textContent = '';
  const secret = (name, set, what) => { f[name].value = ''; f[name].placeholder = set ? 'Saved. Leave empty to keep it' : `Paste your ${what}`; };
  secret('tmdbKey', s.tmdbKeySet, 'TMDB key');
  secret('osApiKey', s.osApiKeySet, 'OpenSubtitles API key');
  secret('osPassword', s.osPasswordSet, 'OpenSubtitles password');
  f.metaLanguage.value = s.metaLanguage || 'en-US';
  f.osUsername.value = s.osUsername || '';
  f.subtitleLanguages.value = s.subtitleLanguages || 'en';
  f.convertAuto.checked = s.convertAuto;
  f.keepOriginals.checked = s.keepOriginals;
  f.encoder.value = s.encoder || 'auto';
}
$('#online-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const body = {
    metaLanguage: f.metaLanguage.value.trim() || 'en-US', osUsername: f.osUsername.value.trim(),
    subtitleLanguages: f.subtitleLanguages.value.trim() || 'en', convertAuto: f.convertAuto.checked,
    keepOriginals: f.keepOriginals.checked, encoder: f.encoder.value,
  };
  for (const k of ['tmdbKey', 'osApiKey', 'osPassword']) if (f[k].value.trim()) body[k] = f[k].value.trim();
  try {
    await api('/api/agent/settings', { method: 'PUT', body });
    $('#online-msg').textContent = 'Saved on the PC ✓';
    toast('Saved on the PC');
    loadOnlineSettings();
  } catch (err) { $('#online-msg').textContent = err.message; toast(err.message, true); }
});
$('#settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const body = { agentUrl: f.agentUrl.value, wolMac: f.wolMac.value.trim(), wolBroadcast: f.wolBroadcast.value.trim() };
  if (f.agentToken.value.trim()) body.agentToken = f.agentToken.value.trim();
  if (f.newPassword.value) body.newPassword = f.newPassword.value;
  if (f.removePin.checked) body.moviesPin = '';
  else if (f.moviesPin.value.trim()) body.moviesPin = f.moviesPin.value.trim();
  try {
    await api('/api/settings', { method: 'PUT', body });
    $('#settings-msg').textContent = 'Saved ✓';
    toast('Settings saved');
    loadSettings();
    refreshStatus();
  } catch (err) { $('#settings-msg').textContent = err.message; toast(err.message, true); }
});


// ---------- library: converter, movie info, subtitles ----------
let convTimer = null;
let libData = null;
function openLibrary() { refreshConverter(); loadLibraryList(); clearInterval(convTimer); convTimer = setInterval(() => { if (!document.hidden) refreshConverter(); }, 3000); }
function closeLibrary() { clearInterval(convTimer); }
const fmtDur = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h ${m}m` : m ? `${m}m` : `${s}s`; };
const fileName = (p) => p.split('/').pop();
const ACTION = { remux: 'Quick convert (copying the picture)', transcode: 'Full convert (re-encoding the picture)', extract: 'Pulling out subtitles / audio languages', checking: 'Checking the file' };

async function refreshConverter() {
  let c;
  try { c = await api('/api/agent/convert'); } catch (err) {
    const old = /^Not found$/i.test(err.message);
    $('#conv-state').textContent = old ? 'PC needs updating' : 'Windows PC offline';
    $('#conv-state').className = 'pill bad';
    $('#conv-desc').textContent = old
      ? 'The Windows PC is still running the old version of Kay Server Agent, which has no converter. Copy the new windows-server files over C:\\KayServer on the PC and run install.ps1 again as administrator (guide chapter 16).'
      : `Can't reach the Kay Server Agent on the Windows PC (${err.message}). Check the Dashboard: if it says offline, wake the PC or check the server address in Settings.`;
    return;
  }
  const st = $('#conv-state');
  if (c.available === false) { st.textContent = 'FFmpeg missing'; st.className = 'pill bad'; }
  else if (c.paused) { st.textContent = 'Paused'; st.className = 'pill'; }
  else if (c.current) { st.textContent = 'Working'; st.className = 'pill ok'; }
  else { st.textContent = c.auto ? 'Watching for new files' : 'Manual mode'; st.className = 'pill ok'; }
  $('#conv-desc').textContent = c.available === false
    ? 'The converter needs FFmpeg on the Windows PC. Run install.ps1 on the PC again to add it.'
    : `Turns MKV, AVI and other files into MP4 so they play on every device. ${c.auto ? 'New files are converted automatically about 2 minutes after they finish copying.' : 'Automatic converting is off: use Convert in the list below.'} ${c.encoder ? `Using: ${c.encoder}.` : ''}`;
  $('#conv-pause').textContent = c.paused ? 'Resume' : 'Pause';
  $('#conv-pause').dataset.paused = String(c.paused);
  $('#conv-auto').checked = c.auto;
  const cur = $('#conv-current');
  cur.hidden = !c.current;
  if (c.current) {
    const pct = c.current.progress || 0;
    const eta = pct > 2 ? fmtDur((c.current.elapsed / pct) * (100 - pct)) : null;
    cur.innerHTML = `<div><strong>${esc(fileName(c.current.path))}</strong></div>
      <div class="muted small">${esc(ACTION[c.current.action] || c.current.action)}${c.current.why?.length ? ` · ${esc(c.current.why.join(', '))}` : ''}${c.current.encoder ? ` · ${esc(c.current.encoder)}` : ''}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="muted small">${pct}% · running ${fmtDur(c.current.elapsed)}${eta ? ` · about ${eta} left` : ''} <button class="btn ghost small" id="conv-cancel">Stop this one</button></div>`;
    $('#conv-cancel').onclick = async () => { if (await dialog({ title: 'Stop this conversion?', text: 'The file is left as it is. You can try again later with Retry.', ok: 'Stop', danger: true })) api('/api/agent/convert/cancel', { method: 'POST' }).then(refreshConverter); };
  }
  $('#conv-queue-wrap').hidden = !c.queue.length;
  $('#conv-qn').textContent = c.queue.length ? `(${c.queue.length})` : '';
  $('#conv-queue').innerHTML = c.queue.slice(0, 20).map((p) => `<li><span>${esc(p)}</span></li>`).join('');
  $('#conv-recent-wrap').hidden = !c.recent.length;
  $('#conv-recent').innerHTML = c.recent.slice(0, 12).map((r) => {
    const cls = r.status === 'done' ? 'ok' : r.status === 'failed' ? 'bad' : 'skip';
    const label = r.status === 'done' ? 'Done' : r.status === 'failed' ? 'Failed' : 'Skipped';
    return `<li><span><strong>${esc(fileName(r.output || r.path))}</strong><br><span class="muted small">${esc(r.message || '')} · ${fmtDate(r.at)}</span></span>
      ${r.status === 'failed' ? `<button class="btn small" data-retry="${esc(r.path)}">Retry</button>` : ''}<span class="st ${cls}">${label}</span></li>`;
  }).join('');
}
$('#conv-recent').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-retry]'); if (!b) return;
  try { await api('/api/agent/convert/file', { method: 'POST', body: { path: b.dataset.retry } }); toast('Added to the queue'); refreshConverter(); }
  catch (err) { toast(err.message, true); }
});
$('#conv-scan').addEventListener('click', async () => {
  try { await api('/api/agent/convert/scan', { method: 'POST' }); toast('Checked for new files'); refreshConverter(); } catch (err) { toast(err.message, true); }
});
$('#conv-pause').addEventListener('click', async (e) => {
  const paused = e.currentTarget.dataset.paused === 'true';
  try { await api(`/api/agent/convert/${paused ? 'resume' : 'pause'}`, { method: 'POST' }); refreshConverter(); } catch (err) { toast(err.message, true); }
});
$('#conv-auto').addEventListener('change', async (e) => {
  try { await api('/api/agent/settings', { method: 'PUT', body: { convertAuto: e.target.checked } }); toast(e.target.checked ? 'Automatic converting on' : 'Automatic converting off'); refreshConverter(); }
  catch (err) { toast(err.message, true); }
});

// Titles + online info
async function loadLibraryList() {
  try { libData = await api('/api/agent/library'); } catch (err) { $('#lib-rows').innerHTML = ''; $('#lib-empty').hidden = false; $('#lib-empty').textContent = `Can't load the library from the Windows PC: ${err.message}`; return; }
  if (!libData.shows) {
    // An agent from before series/converter support answers /library without these.
    $('#info-state').textContent = 'PC needs updating'; $('#info-state').className = 'pill bad';
    $('#info-desc').textContent = 'Update the Windows PC (copy the new windows-server files and run install.ps1 again) to get synopses, posters, subtitles and series.';
    $('#lib-rows').innerHTML = ''; return;
  }
  const info = libData.info || {};
  const st = $('#info-state');
  if (!info.configured) { st.textContent = 'No TMDB key'; st.className = 'pill'; }
  else if (info.pending) { st.textContent = `Looking up ${info.pending}…`; st.className = 'pill ok'; setTimeout(() => { if (!$('#tab-library').hidden) loadLibraryList(); }, 4000); }
  else if (info.lastError) { st.textContent = 'Problem'; st.className = 'pill bad'; }
  else { st.textContent = 'Up to date'; st.className = 'pill ok'; }
  $('#info-desc').innerHTML = !info.configured
    ? 'Add a free TMDB key in <b>Settings</b> to get synopses, posters and episode names automatically.'
    : info.lastError ? esc(info.lastError) : 'Synopses and posters are looked up automatically. If a title is wrong, use <b>Fix match</b>. Use <b>Subtitles</b> to download subtitles.';
  renderLibraryList();
}
function infoTag(x) {
  if (x.metaStatus === 'ok') return `<span class="tag ok">✓ ${esc(x.meta.title)}${x.meta.year ? ` (${x.meta.year})` : ''}</span>`;
  if (x.metaStatus === 'notfound') return '<span class="tag bad">Not found</span>';
  if (x.metaStatus === 'error') return `<span class="tag bad" title="${esc(x.metaMessage || '')}">Error</span>`;
  if (x.metaStatus === 'waiting') return '<span class="tag wait">Waiting</span>';
  return '<span class="tag">Off</span>';
}
function renderLibraryList() {
  if (!libData) return;
  const q = $('#lib-filter').value.trim().toLowerCase();
  const rows = [
    ...libData.shows.map((s) => ({ kind: 'show', x: s })),
    ...libData.movies.map((m) => ({ kind: 'movie', x: m })),
  ].filter(({ x }) => !q || x.title.toLowerCase().includes(q) || (x.meta?.title || '').toLowerCase().includes(q));
  $('#lib-empty').hidden = rows.length > 0;
  $('#lib-empty').textContent = 'No movies or series found yet.';
  $('#lib-rows').innerHTML = rows.map(({ kind, x }) => {
    const sub = kind === 'show'
      ? `Series · ${x.seasons.length} season${x.seasons.length > 1 ? 's' : ''} · ${x.episodes.length} episodes`
      : `Movie · ${x.ext.slice(1).toUpperCase()} · ${fmtBytes(x.size)}${x.subtitles.length ? ` · ${x.subtitles.length} subtitle${x.subtitles.length > 1 ? 's' : ''}` : ''}${x.convert ? ` · ${x.convert.state === 'converting' ? `converting ${x.convert.progress || 0}%` : x.convert.state}` : ''}`;
    const convertBtn = kind === 'movie' && !x.playable && !x.convert ? `<button data-act="convert">Convert</button>` : '';
    return `<tr data-kind="${kind}" data-id="${esc(x.id)}">
      <td><strong>${esc(x.title)}</strong>${x.year ? ` <span class="muted">(${x.year})</span>` : ''}<div class="sub">${esc(sub)}</div><div class="sub hide-lg">${infoTag(x)}</div></td>
      <td class="hide-sm">${infoTag(x)}</td>
      <td><div class="row-actions">${convertBtn}<button data-act="match">Fix match</button><button data-act="refresh">Refresh</button><button data-act="subs">Subtitles</button></div></td></tr>`;
  }).join('');
}
$('#lib-filter').addEventListener('input', renderLibraryList);
$('#info-refresh-all').addEventListener('click', async () => {
  if (!await dialog({ title: 'Look everything up again?', text: 'All synopses and posters are downloaded again from TMDB. Titles you fixed by hand are looked up again too.', ok: 'Look up again' })) return;
  try { await api('/api/agent/meta/refresh', { method: 'POST', body: {} }); toast('Looking everything up again'); loadLibraryList(); } catch (err) { toast(err.message, true); }
});
$('#lib-rows').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]'); if (!btn) return;
  const tr = btn.closest('tr');
  const kind = tr.dataset.kind;
  const x = (kind === 'show' ? libData.shows : libData.movies).find((i) => i.id === tr.dataset.id);
  if (!x) return;
  try {
    if (btn.dataset.act === 'refresh') { await api('/api/agent/meta/refresh', { method: 'POST', body: { key: x.metaKey } }); toast('Looking it up again'); setTimeout(loadLibraryList, 1500); }
    if (btn.dataset.act === 'match') openMatch(kind, x);
    if (btn.dataset.act === 'subs') openSubtitles(kind, x);
    if (btn.dataset.act === 'convert') { await api('/api/agent/convert/file', { method: 'POST', body: { path: x.path } }); toast('Added to the converter queue'); refreshConverter(); }
  } catch (err) { toast(err.message, true); }
});

// Panel (bigger dialog for searching)
function openPanel(title, html) {
  $('#panel-title').textContent = title;
  $('#panel-content').innerHTML = html;
  const d = $('#panel');
  if (!d.open) d.showModal();
  return $('#panel-content');
}
$('#panel-close').addEventListener('click', () => $('#panel').close());

function openMatch(kind, x) {
  const el = openPanel(`Fix match: ${x.title}`, `
    <p class="muted small">Search TMDB and pick the right ${kind === 'show' ? 'series' : 'movie'}.</p>
    <form class="panel-form" id="match-form"><input name="q" value="${esc(x.title)}" placeholder="Title" required><input name="year" value="${x.year || ''}" placeholder="Year" inputmode="numeric" style="flex:0 1 90px"><button class="btn primary small">Search</button></form>
    <div class="results" id="match-results"></div>`);
  const form = $('#match-form', el);
  const search = async () => {
    const out = $('#match-results', el);
    out.innerHTML = '<p class="muted">Searching…</p>';
    try {
      const r = await api(`/api/agent/meta/search?type=${kind === 'show' ? 'tv' : 'movie'}&q=${encodeURIComponent(form.q.value)}&year=${encodeURIComponent(form.year.value)}`);
      out.innerHTML = r.results.length ? r.results.map((m) => `<div class="result"><strong>${esc(m.title)}${m.year ? ` (${m.year})` : ''}</strong><button class="btn small" data-tmdb="${m.id}" data-title="${esc(m.title)}">Use this</button><p>${esc(m.overview || 'No description')}</p></div>`).join('') : '<p class="muted">Nothing found. Try a shorter title, or remove the year.</p>';
    } catch (err) { out.innerHTML = `<p class="error">${esc(err.message)}</p>`; }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); search(); });
  $('#match-results', el).addEventListener('click', async (e) => {
    const b = e.target.closest('[data-tmdb]'); if (!b) return;
    b.disabled = true; b.textContent = 'Saving…';
    try {
      await api('/api/agent/meta/match', { method: 'POST', body: { key: x.metaKey, type: kind === 'show' ? 'tv' : 'movie', tmdbId: Number(b.dataset.tmdb), title: x.title } });
      $('#panel').close(); toast(`Matched to ${b.dataset.title}`); loadLibraryList();
    } catch (err) { toast(err.message, true); b.disabled = false; b.textContent = 'Use this'; }
  });
  search();
}

async function openSubtitles(kind, x) {
  let langs = 'en';
  try { langs = (await api('/api/agent/settings')).subtitleLanguages || 'en'; } catch {}
  const eps = kind === 'show' ? x.episodes : null;
  const el = openPanel(`Subtitles: ${x.title}`, `
    <p class="muted small">Searches OpenSubtitles.com. "Exact match" means made for this exact file, so it will be in sync.</p>
    <form class="panel-form" id="subs-form">
      ${eps ? `<select name="path">${eps.map((e) => `<option value="${esc(e.path)}">S${e.season}:E${e.episode} · ${esc(e.meta?.name || e.title)}${e.subtitles.length ? ` (has ${e.subtitles.length})` : ''}</option>`).join('')}</select>` : `<input type="hidden" name="path" value="${esc(x.path)}">`}
      <input name="languages" value="${esc(langs)}" placeholder="Languages, e.g. en,fr" style="flex:0 1 160px">
      <button class="btn primary small">Search</button></form>
    ${!eps && x.subtitles.length ? `<p class="muted small">Already has: ${x.subtitles.map((s) => esc(s.label)).join(', ')}</p>` : ''}
    <div class="results" id="subs-results"></div>`);
  const form = $('#subs-form', el);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('#subs-results', el);
    out.innerHTML = '<p class="muted">Searching…</p>';
    try {
      const r = await api('/api/agent/subtitles/search', { method: 'POST', body: { path: form.path.value, languages: form.languages.value } });
      out.innerHTML = r.results.length ? r.results.map((s) => `<div class="result"><span><strong>${esc(s.name)}</strong><br><span class="muted small">${esc(s.lang.toUpperCase())} · ${s.downloads.toLocaleString()} downloads${s.exact ? ' · <b class="tag ok">Exact match</b>' : ''}${s.hearingImpaired ? ' · for deaf & hard of hearing' : ''}${s.aiTranslated ? ' · machine translated' : ''}</span></span>
        <button class="btn small" data-file="${s.fileId}" data-lang="${esc(s.lang)}">Download</button></div>`).join('') : '<p class="muted">No subtitles found in those languages.</p>';
    } catch (err) { out.innerHTML = `<p class="error">${esc(err.message)}</p>`; }
  });
  $('#subs-results', el).addEventListener('click', async (e) => {
    const b = e.target.closest('[data-file]'); if (!b) return;
    b.disabled = true; b.textContent = 'Downloading…';
    try {
      const r = await api('/api/agent/subtitles/download', { method: 'POST', body: { path: form.path.value, fileId: Number(b.dataset.file), lang: b.dataset.lang } });
      b.textContent = 'Saved ✓';
      toast(`Saved ${fileName(r.saved)}${r.remaining != null ? ` · ${r.remaining} downloads left today` : ''}`);
      loadLibraryList();
    } catch (err) { toast(err.message, true); b.disabled = false; b.textContent = 'Download'; }
  });
  form.requestSubmit();
}


// ---------- remote control (Kay Remote) ----------
// A drawing of a desktop, not a live picture. The colors come from the device's class.
const DEVICE_ART = '<svg class="dev-art" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="a-wall" width="320" height="150"/><circle class="a-glow" cx="262" cy="20" r="92"/><rect class="a-win" x="42" y="26" width="128" height="78" rx="6"/><path class="a-bar" d="M42 32a6 6 0 0 1 6-6h116a6 6 0 0 1 6 6v8H42z"/><path class="a-line" d="M54 54h70M54 66h96M54 78h52"/><rect class="a-win" x="142" y="58" width="124" height="66" rx="6"/><path class="a-bar" d="M142 64a6 6 0 0 1 6-6h112a6 6 0 0 1 6 6v8H142z"/><path class="a-line" d="M154 86h84M154 98h58"/><rect class="a-task" y="134" width="320" height="16"/></svg>';

async function loadRemote(refresh = false) {
  const st = $('#remote-state');
  let r;
  try { r = await api(`/api/remote${refresh ? '?refresh=1' : ''}`); } catch (err) { st.textContent = 'Error'; st.className = 'pill bad'; $('#remote-desc').textContent = err.message; return; }
  const list = $('#remote-devices');
  $('#remote-open').hidden = !r.setup;
  $('#remote-signin').hidden = !r.setup;
  if (!r.setup) {
    st.textContent = 'Not set up'; st.className = 'pill';
    $('#remote-desc').innerHTML = 'Kay Remote isn\'t installed on the Pi yet. Copy the latest files to the Pi and run <code>bash install.sh</code> there (guide chapter 13, "Remote control").';
    list.innerHTML = ''; $('#remote-add').hidden = true; return;
  }
  $('#remote-add').hidden = false;
  if (!r.running) {
    st.textContent = 'Not running'; st.className = 'pill bad';
    $('#remote-desc').textContent = `Kay Remote isn't answering on the Pi (${r.error || 'no answer'}). On the Pi run: sudo systemctl restart kay-remote`;
    list.innerHTML = ''; return;
  }
  const online = r.devices.filter((d) => d.online).length;
  st.textContent = `${online} of ${r.devices.length} online`; st.className = `pill ${online ? 'ok' : ''}`;
  $('#remote-desc').textContent = 'Control the Windows PC or the Pi as if you were sitting in front of it. Each button opens in a new tab.';
  const hasWindows = r.devices.some((d) => d.windows);
  $('#remote-add').hidden = hasWindows;
  list.innerHTML = r.devices.length ? r.devices.map((d) => {
    const go = (view) => `/api/remote/go?node=${encodeURIComponent(d.id)}&view=${view}`;
    return `<div class="device ${d.windows ? 'win' : 'pi'} ${d.online ? '' : 'off'}">
      ${DEVICE_ART}
      <div class="dev-name"><strong>${esc(d.name)}</strong><span class="muted small"><i class="dot ${d.online ? 'on' : ''}"></i>${d.online ? 'Online' : 'Offline'}${d.os ? ` · ${esc(d.os)}` : ''}</span></div>
      <div class="dev-actions">
        <a class="btn primary small" href="${go('desktop')}" target="_blank" rel="noopener">Remote desktop</a>
        <a class="btn small" href="${go('terminal')}" target="_blank" rel="noopener">Terminal</a>
        <a class="btn small" href="${go('files')}" target="_blank" rel="noopener">Files</a>
      </div>
      ${d.windows && !d.online ? '<p class="muted small">Is the PC off? <button class="linklike" data-wake>Open Power to wake it up</button></p>' : ''}</div>`;
  }).join('') : '<p class="muted">No devices yet. Add the Windows PC below.</p>';
}
$('#remote-devices').addEventListener('click', (e) => { if (e.target.closest('[data-wake]')) selectTab('power'); });
$('#remote-refresh').addEventListener('click', () => loadRemote(true));
$('#remote-signin').addEventListener('click', async () => {
  try {
    const r = await api('/api/remote/sign-in');
    await dialog({ title: 'Kay Remote sign-in', text: `Only needed if you open Kay Remote without these buttons.\n\nAddress: ${r.url}\nUsername: ${r.user}\nPassword: ${r.password}`, ok: 'Done' });
  } catch (err) { toast(err.message, true); }
});

// ---------- start ----------
function startApp() {
  $('#login').hidden = true;
  $('#app').hidden = false;
  const tab = location.hash.slice(1);
  selectTab(['dashboard', 'files', 'library', 'remote', 'power', 'settings'].includes(tab) ? tab : 'dashboard');
  startPolling();
}
(async function start(tries = 0) {
  try {
    const me = await api('/api/me');
    if (me.loggedIn) startApp(); else showLogin(me.needsSetup);
  } catch {
    // The Pi may be restarting: try again for a little while before asking to log in.
    if (tries < 8) setTimeout(() => start(tries + 1), 2000); else showLogin();
  }
})();
