/*!
 * Fizz Studio Desktop — main process
 * The Hub window (home) and one editor window per project. Projects live in real folders on disk.
 * Three.js, cannon-es and CodeMirror are served from the app itself, so the editor works offline.
 */
'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, shell, dialog, Menu, session, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');
const crypto = require('crypto');
const os = require('os');
const AppExport = require('./export.js');

const ROOT = __dirname;
// a built app has the website copied into ./site; while developing we use the repo itself (one folder up)
const SITE = fs.existsSync(path.join(ROOT, 'site', 'index.html')) ? path.join(ROOT, 'site') : path.join(ROOT, '..');
const HUB = path.join(ROOT, 'hub');
const MODS = path.join(ROOT, 'node_modules');
const SITE_URL = 'https://rivaannambiar.github.io/FizzProStudio/';
// where newer site files come from (FIZZ_LIVE_URL is only for testing)
const LIVE_URL = process.env.FIZZ_LIVE_URL || SITE_URL;
const RELEASES_URL = 'https://github.com/rivaannambiar/FizzProStudio/releases';

if (process.env.FIZZ_USER_DATA) app.setPath('userData', process.env.FIZZ_USER_DATA);
/* ---------------- settings and the projects list ---------------- */
const DATA = () => app.getPath('userData');
const DEFAULTS = { quality: 'ultra', physicsHz: 120, uncapped: false, projectsDir: '', accent: '#2f8cff', reduceMotion: false, separateWindows: false, closeHubOnOpen: false };
// what this version of the app can do (the website checks this before showing new buttons)
const FEATURES = ['windows', 'play-window', 'export-apps', 'serial', 'esp-wifi', 'big-memory'];
function readJSON(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; } }
function writeJSON(file, v) { try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(v, null, 2)); } catch (e) { console.error(e); } }
let settings = null;
function getSettings() {
  if (!settings) settings = Object.assign({}, DEFAULTS, readJSON(path.join(DATA(), 'settings.json'), {}));
  if (!settings.projectsDir) settings.projectsDir = path.join(app.getPath('documents'), 'Fizz Projects');
  return settings;
}
function setSettings(patch) {
  const s = getSettings();
  for (const k of Object.keys(DEFAULTS)) if (patch && k in patch) s[k] = patch[k];
  writeJSON(path.join(DATA(), 'settings.json'), s);
  return s;
}
const listFile = () => path.join(DATA(), 'projects.json');
function projects() { const l = readJSON(listFile(), []); return Array.isArray(l) ? l : []; }
function saveProjects(l) { writeJSON(listFile(), l); }
function remember(file, name) {
  const l = projects().filter(p => p.path !== file);
  l.unshift({ path: file, name: name || path.basename(file, '.fizz'), opened: Date.now() });
  saveProjects(l.slice(0, 200));
}
const known = file => projects().some(p => p.path === file);
const safeName = n => (String(n || 'My Game').replace(/[<>:"/\\|?*\x00-\x1f]+/g, '').trim().slice(0, 60) || 'My Game');
function uniqueFolder(dir, name) {
  let n = safeName(name), i = 1, f = path.join(dir, n);
  while (fs.existsSync(f)) f = path.join(dir, `${n} (${++i})`);
  return f;
}
function newProjectFile(name, dir) {
  const base = dir || getSettings().projectsDir;
  fs.mkdirSync(base, { recursive: true });
  const folder = uniqueFolder(base, name);
  fs.mkdirSync(folder, { recursive: true });
  return path.join(folder, path.basename(folder) + '.fizz');
}

/* ---------------- staying up to date with the website ----------------
 * The website publishes app-files.json: a list of its files with a fingerprint of each. When the app is online it downloads
 * any newer set into its data folder and serves those instead of the copy it was built with, so games made on the website
 * and in the app always run the same code (that is what multiplayer between them needs). It only takes files meant for this
 * version of the app (DESKTOP_API), checks every fingerprint, and keeps the last good set for when you are offline. */
const DESKTOP_API = 1;
const liveRoot = () => path.join(DATA(), 'live');
const LIVE_OK = /^(index\.html|play\.html|community\.html|assets\.html|level-maker\.html|(js|css|desktop\/hub)\/[\w\-./ ]+\.(js|css|html|json|svg|png))$/;
let live = null, nextLive = null;
/** a newly downloaded set is switched on when a window opens, so no window ever mixes old and new files */
function useNewestLive() { if (nextLive) { live = nextLive; nextLive = null; } }
function bundledBuilt() { const m = readJSON(path.join(SITE, 'app-files.json'), null); return m && +m.built || 0; }
function loadLive() {
  const cur = readJSON(path.join(liveRoot(), 'current.json'), null);
  if (!cur || cur.api !== DESKTOP_API || !cur.version || !cur.files || !(+cur.built > bundledBuilt())) return null;
  const dir = path.join(liveRoot(), cur.version);
  return fs.existsSync(dir) ? { version: cur.version, built: +cur.built, dir, files: cur.files } : null;
}
function liveFile(rel) { if (!live || !live.files[rel]) return null; const f = inside(live.dir, rel); return f && fs.existsSync(f) ? f : null; }
async function updateLive() {
  const r = await net.fetch(LIVE_URL + 'app-files.json?t=' + Date.now(), { bypassCustomProtocolHandlers: true, cache: 'no-store' });
  if (!r.ok) return false;
  const m = await r.json();
  if (!m || m.api !== DESKTOP_API || typeof m.version !== 'string' || !/^[\w-]{4,64}$/.test(m.version) || !m.files || typeof m.files !== 'object') return false;
  if (!(+m.built > bundledBuilt()) || (live && live.version === m.version)) return false;
  const list = Object.entries(m.files).filter(([rel, h]) => LIVE_OK.test(rel) && !rel.includes('..') && /^[0-9a-f]{40}$/.test(h));
  const tmp = path.join(liveRoot(), m.version + '.part'); await fsp.rm(tmp, { recursive: true, force: true });
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const [rel, hash] = list[i++];
      const res = await net.fetch(LIVE_URL + rel.split('/').map(encodeURIComponent).join('/') + '?v=' + m.version, { bypassCustomProtocolHandlers: true, cache: 'no-store' });
      if (!res.ok) throw new Error('could not download ' + rel);
      const buf = Buffer.from(await res.arrayBuffer());
      if (crypto.createHash('sha1').update(buf).digest('hex') !== hash) throw new Error('the website is still updating ' + rel);
      const f = inside(tmp, rel); if (!f) throw new Error('bad path'); await fsp.mkdir(path.dirname(f), { recursive: true }); await fsp.writeFile(f, buf);
    }
  };
  try { await Promise.all([worker(), worker(), worker(), worker()]); } catch (e) { await fsp.rm(tmp, { recursive: true, force: true }); throw e; }
  const dir = path.join(liveRoot(), m.version); await fsp.rm(dir, { recursive: true, force: true }); await fsp.rename(tmp, dir);
  const files = Object.fromEntries(list);
  writeJSON(path.join(liveRoot(), 'current.json'), { api: m.api, version: m.version, built: +m.built, files, at: Date.now() });
  for (const d of await fsp.readdir(liveRoot()).catch(() => [])) if (d !== m.version && d !== 'current.json') await fsp.rm(path.join(liveRoot(), d), { recursive: true, force: true }).catch(() => {});
  nextLive = { version: m.version, built: +m.built, dir, files };
  return true;
}

/* ---------------- serving the app (fizz://app/…) ---------------- */
protocol.registerSchemesAsPrivileged([{ scheme: 'fizz', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm', '.md': 'text/markdown', '.txt': 'text/plain' };
async function sendFile(file, extraHeaders) {
  try {
    const buf = await fsp.readFile(file);
    return new Response(buf, { headers: Object.assign({ 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-cache' }, extraHeaders || {}) });
  } catch (e) { return new Response('Not found: ' + path.basename(file), { status: 404 }); }
}
function inside(base, rel) {
  const f = path.normalize(path.join(base, rel));
  return f.startsWith(path.normalize(base)) ? f : null;
}
// libraries the website loads from cdn.jsdelivr.net, matched to the copies bundled in the app
const LOCAL_LIBS = { three: '0.170.0', 'cannon-es': '0.20.0', codemirror: '5.65.16' };
function localLib(url) {
  const m = /^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/.exec(url.pathname);
  if (!m || LOCAL_LIBS[m[1]] !== m[2]) return null;
  const rel = decodeURIComponent(m[3]);
  const addons = path.join(ROOT, 'vendor', 'three-addons');
  if (m[1] === 'three' && rel.startsWith('examples/jsm/') && fs.existsSync(addons)) { const a = inside(addons, rel.slice(13)); if (a && fs.existsSync(a)) return a; }
  const f = inside(path.join(MODS, m[1]), rel);
  return f && fs.existsSync(f) ? f : null;
}

function serve() {
  protocol.handle('fizz', req => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
    if (rel === '' ) rel = 'hub/index.html';
    if (rel.startsWith('hub/')) { const lf = liveFile('desktop/' + (rel === 'hub/' ? 'hub/index.html' : rel)); if (lf) return sendFile(lf); const f = inside(HUB, rel.slice(4) || 'index.html'); return f ? sendFile(f) : new Response('', { status: 403 }); }
    if (rel.startsWith('_game/')) { const g = gameHtml.get(rel.split('/')[1]); return g ? new Response(g, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }) : new Response('This game window was closed.', { status: 404 }); }
    if (rel.startsWith('_fonts/')) { const f = inside(path.join(MODS, '@fontsource'), rel.slice(7)); return f ? sendFile(f) : new Response('', { status: 403 }); }
    const want = rel.endsWith('/') ? rel + 'index.html' : rel, lf = liveFile(want); if (lf) return sendFile(lf);
    const f = inside(SITE, want);
    return f ? sendFile(f) : new Response('', { status: 403 });
  });
  // CDN files come from the app (fast, and works offline); everything else goes to the internet as normal
  const fontsCss = path.join(ROOT, 'fonts.css');
  protocol.handle('https', req => {
    try {
      const u = new URL(req.url);
      if (u.hostname === 'cdn.jsdelivr.net') { const f = localLib(u); if (f) return sendFile(f, { 'cache-control': 'max-age=31536000' }); }
      if (u.hostname === 'fonts.googleapis.com' && fs.existsSync(fontsCss)) return sendFile(fontsCss);
    } catch (e) { /* fall through to the network */ }
    return net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
}

/* ---------------- windows ---------------- */
const ICON = path.join(ROOT, 'build', 'icon.png');
let hubWin = null, quitting = false;
const editors = new Map(); // file path -> window
const gameHtml = new Map(); // game window id -> the game's page
let gameSeq = 0;
const others = except => BrowserWindow.getAllWindows().filter(w => w !== except && !w.isDestroyed());
/** a game in its own window: not tied to the editor or the Hub, so either can be closed while you play */
function openGame(html, name) {
  const id = (++gameSeq).toString(36) + crypto.randomBytes(4).toString('hex');
  gameHtml.set(id, String(html));
  const win = new BrowserWindow({ width: 1280, height: 800, minWidth: 320, minHeight: 240, title: String(name || 'Game').slice(0, 80), backgroundColor: '#000000', show: false, autoHideMenuBar: true, icon: fs.existsSync(ICON) ? ICON : undefined,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  guardNavigation(win);
  win.webContents.on('page-title-updated', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => gameHtml.delete(id));
  useNewestLive(); win.loadURL('fizz://app/_game/' + id + '/index.html');
  return win;
}
/** with "separate windows" on, closing the Hub or an editor never brings the Hub back while other windows are open */
const separate = () => !!getSettings().separateWindows;
function hubAfterOpen() { if (getSettings().closeHubOnOpen && hubWin && !hubWin.isDestroyed()) setTimeout(() => { if (hubWin && !hubWin.isDestroyed() && others(hubWin).length) hubWin.close(); }, 600); }
const flushWait = new Map();
function chrome(extra) {
  const mac = process.platform === 'darwin';
  return Object.assign({
    backgroundColor: '#1b1c1f', show: false, icon: fs.existsSync(ICON) ? ICON : undefined,
    titleBarStyle: 'hidden',
    titleBarOverlay: mac ? undefined : { color: '#141518', symbolColor: '#c9ccd3', height: 36 },
    trafficLightPosition: mac ? { x: 14, y: 11 } : undefined,
    webPreferences: { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false }
  }, extra || {});
}
function guardNavigation(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('fizz://') || url.startsWith('blob:') || url === 'about:blank') return { action: 'allow', overrideBrowserWindowOptions: { width: 1100, height: 760, backgroundColor: '#1b1c1f', autoHideMenuBar: true, icon: fs.existsSync(ICON) ? ICON : undefined, webPreferences: { contextIsolation: true, sandbox: true } } };
    if (/^https:\/\/[^/]*(accounts\.google\.com|firebaseapp\.com|github\.com\/login)/.test(url)) return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 680, autoHideMenuBar: true } };
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('fizz://')) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
}
function openHub() {
  if (hubWin && !hubWin.isDestroyed()) { if (hubWin.isMinimized()) hubWin.restore(); hubWin.show(); hubWin.focus(); return hubWin; }
  hubWin = new BrowserWindow(chrome({ width: 1180, height: 760, minWidth: 900, minHeight: 560, title: 'Fizz Studio Hub' }));
  guardNavigation(hubWin);
  useNewestLive(); hubWin.loadURL('fizz://app/hub/index.html');
  hubWin.once('ready-to-show', () => hubWin.show());
  hubWin.on('closed', () => { hubWin = null; });
  return hubWin;
}
function openEditor(file, extra) {
  const open = editors.get(file);
  if (open && !open.isDestroyed()) { open.show(); open.focus(); return open; }
  const win = new BrowserWindow(chrome({ width: 1500, height: 920, minWidth: 980, minHeight: 620, title: 'Fizz Studio' }));
  win.maximize();
  editors.set(file, win);
  guardNavigation(win);
  const q = new URLSearchParams(Object.assign({ desktop: '1', file }, extra || {}));
  useNewestLive(); win.loadURL('fizz://app/index.html?' + q.toString());
  win.once('ready-to-show', () => win.show());
  // let the editor save before the window closes
  let closing = false;
  win.on('close', e => {
    if (closing || win.webContents.isDestroyed()) return;
    e.preventDefault(); closing = true;
    const done = () => { if (!win.isDestroyed()) win.destroy(); };
    const t = setTimeout(done, 2500);
    flushWait.set(win.webContents.id, () => { clearTimeout(t); done(); });
    win.webContents.send('flush');
  });
  win.on('closed', () => {
    for (const [k, w] of editors) if (w === win) editors.delete(k);
    if (quitting || editors.size || (hubWin && !hubWin.isDestroyed())) return;
    // normally the Hub comes back; in separate mode it only does when nothing else is open (and then the app just ends)
    if (!separate()) openHub();
  });
  if (hubWin && !hubWin.isDestroyed()) hubWin.webContents.send('projects-changed');
  return win;
}

/* ---------------- what the pages may ask for ---------------- */
function handlers() {
  ipcMain.on('settings:get', e => { e.returnValue = getSettings(); });
  ipcMain.handle('settings:set', (e, patch) => setSettings(patch));
  ipcMain.handle('app:info', () => ({ features: FEATURES, version: app.getVersion(), platform: process.platform, electron: process.versions.electron, chrome: process.versions.chrome, gpu: app.getGPUFeatureStatus(), site: SITE_URL, releases: RELEASES_URL }));
  ipcMain.handle('projects:list', async () => {
    const out = [];
    for (const p of projects()) {
      let st = null; try { st = await fsp.stat(p.path); } catch (e) { /* missing */ }
      let thumb = null;
      if (st) { try { thumb = 'data:image/jpeg;base64,' + (await fsp.readFile(path.join(path.dirname(p.path), 'thumbnail.jpg'))).toString('base64'); } catch (e) { /* none yet */ } }
      out.push({ path: p.path, name: p.name, opened: p.opened, modified: st ? st.mtimeMs : 0, size: st ? st.size : 0, missing: !st, thumb, folder: path.dirname(p.path) });
    }
    return out;
  });
  ipcMain.handle('projects:create', (e, o) => {
    const file = newProjectFile(o && o.name, o && o.dir);
    remember(file, path.basename(file, '.fizz'));
    openEditor(file, { new: (o && o.template) || 'empty', name: path.basename(file, '.fizz') }); hubAfterOpen();
    return file;
  });
  ipcMain.handle('projects:open', (e, file) => { if (!fs.existsSync(file)) return false; remember(file, projects().find(p => p.path === file)?.name); openEditor(file); hubAfterOpen(); return true; });
  ipcMain.handle('projects:add', async () => {
    const r = await dialog.showOpenDialog(hubWin || undefined, { title: 'Open a Fizz project', properties: ['openFile'], filters: [{ name: 'Fizz projects', extensions: ['fizz', 'json'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    let file = r.filePaths[0];
    let data; try { data = JSON.parse(await fsp.readFile(file, 'utf8')); } catch (e) { return { error: 'That file is not a Fizz project.' }; }
    if (!data || !Array.isArray(data.scenes)) return { error: 'That file is not a Fizz project.' };
    // a project downloaded from the website gets its own folder, so it can have a thumbnail and backups
    if (!file.endsWith('.fizz')) { const to = newProjectFile(data.name || path.basename(file).replace(/\.fizz\.json$|\.json$/i, '')); await fsp.writeFile(to, JSON.stringify(data)); file = to; }
    remember(file, data.name); openEditor(file); hubAfterOpen();
    return { path: file };
  });
  ipcMain.handle('projects:forget', (e, file) => { saveProjects(projects().filter(p => p.path !== file)); return true; });
  ipcMain.handle('projects:reveal', (e, file) => { if (known(file)) shell.showItemInFolder(file); });
  ipcMain.handle('projects:trash', async (e, file) => {
    if (!known(file)) return false;
    try { await shell.trashItem(path.dirname(file)); } catch (err) { return false; }
    saveProjects(projects().filter(p => p.path !== file)); return true;
  });
  ipcMain.handle('projects:rename', async (e, file, name) => {
    if (!known(file)) return false;
    const l = projects(); const it = l.find(p => p.path === file); if (it) it.name = safeName(name); saveProjects(l);
    try { const d = JSON.parse(await fsp.readFile(file, 'utf8')); d.name = safeName(name); await fsp.writeFile(file, JSON.stringify(d)); } catch (err) { /* */ }
    return true;
  });
  ipcMain.handle('project:read', async (e, file) => { if (!known(file)) throw new Error('Unknown project'); return fsp.readFile(file, 'utf8'); });
  ipcMain.handle('project:write', async (e, file, text, name) => {
    if (!known(file) || !file.endsWith('.fizz')) throw new Error('Unknown project');
    const tmp = file + '.saving';
    await fsp.writeFile(tmp, text); await fsp.rename(tmp, file); // never leave a half-written project
    // one backup per hour, the last 10 kept
    try {
      const dir = path.join(path.dirname(file), 'Backups'); const stamp = new Date().toISOString().slice(0, 13).replace(/[T:]/g, '-');
      const bk = path.join(dir, path.basename(file, '.fizz') + ' ' + stamp + '.fizz');
      if (!fs.existsSync(bk)) { await fsp.mkdir(dir, { recursive: true }); await fsp.writeFile(bk, text); const old = (await fsp.readdir(dir)).filter(f => f.endsWith('.fizz')).sort(); for (const f of old.slice(0, Math.max(0, old.length - 10))) await fsp.unlink(path.join(dir, f)); }
    } catch (err) { /* backups are a bonus */ }
    if (name) { const l = projects(); const it = l.find(p => p.path === file); if (it && it.name !== name) { it.name = name; saveProjects(l); } }
    if (hubWin && !hubWin.isDestroyed()) hubWin.webContents.send('projects-changed');
    return true;
  });
  ipcMain.handle('project:thumb', async (e, file, dataUrl) => {
    if (!known(file) || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/jpeg;base64,')) return false;
    await fsp.writeFile(path.join(path.dirname(file), 'thumbnail.jpg'), Buffer.from(dataUrl.slice(23), 'base64'));
    if (hubWin && !hubWin.isDestroyed()) hubWin.webContents.send('projects-changed');
    return true;
  });
  ipcMain.handle('project:saveAsNew', (e, name) => { const f = newProjectFile(name); remember(f, path.basename(f, '.fizz')); const w = BrowserWindow.fromWebContents(e.sender); for (const [k, v] of editors) if (v === w) editors.delete(k); editors.set(f, w); return f; });
  ipcMain.handle('hub:open', () => { openHub(); });
  ipcMain.handle('pick:folder', async () => { const r = await dialog.showOpenDialog(hubWin || undefined, { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; });
  ipcMain.handle('open:external', (e, url) => { if (/^https:\/\//.test(String(url))) shell.openExternal(url); });
  ipcMain.handle('open:page', (e, rel) => { const w = new BrowserWindow({ width: 1100, height: 780, backgroundColor: '#1b1c1f', autoHideMenuBar: true, icon: fs.existsSync(ICON) ? ICON : undefined, webPreferences: { contextIsolation: true, sandbox: true } }); guardNavigation(w); w.loadURL('fizz://app/' + String(rel).replace(/^\/+/, '')); });
  // ESP32 over Wi-Fi: a plain TCP line connection (the board runs the sketch from Tools › Arduino / ESP32)
  let esp = null;
  ipcMain.handle('esp:connect', (e, host, port) => new Promise(resolve => {
    try { if (esp) esp.destroy(); } catch (er) { /* */ }
    host = String(host || '').trim(); port = +port || 5555;
    if (!/^[\w.-]+$/.test(host)) { resolve({ ok: false, error: 'That address does not look right.' }); return; }
    const sock = require('net').createConnection({ host, port, timeout: 6000 });
    let buf = '', done = false; const send = d => { if (!e.sender.isDestroyed()) e.sender.send('esp-line', d); };
    sock.setEncoding('utf8');
    sock.on('connect', () => { done = true; sock.setTimeout(0); esp = sock; resolve({ ok: true }); });
    sock.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { send({ line: buf.slice(0, i).trim() }); buf = buf.slice(i + 1); } if (buf.length > 4000) buf = ''; });
    sock.on('timeout', () => { if (!done) { done = true; sock.destroy(); resolve({ ok: false, error: 'The ESP32 did not answer. Check the address and that it is on the same Wi-Fi.' }); } });
    sock.on('error', er => { if (!done) { done = true; resolve({ ok: false, error: 'Could not reach the ESP32 (' + er.code + ').' }); } });
    sock.on('close', () => { if (esp === sock) { esp = null; send({ closed: true }); } });
  }));
  ipcMain.handle('esp:send', (e, line) => { if (esp) esp.write(String(line).slice(0, 200) + '\n'); return !!esp; });
  ipcMain.handle('esp:close', () => { try { if (esp) esp.destroy(); } catch (er) { /* */ } esp = null; });
  ipcMain.handle('game:play', (e, html, name) => { if (typeof html !== 'string' || html.length > 400e6) return false; openGame(html, name); return true; });
  // Download as app
  const exported = new Set();
  ipcMain.handle('game:exportApp', async (e, o) => {
    o = o || {}; const platform = String(o.platform);
    if (!AppExport.EXT[platform] || typeof o.html !== 'string') return { error: 'Something was missing.' };
    const name = AppExport.safeName(o.name), ext = AppExport.EXT[platform];
    const kinds = { windows: ['Windows app', ['exe']], mac: ['Mac app', [ext.endsWith('.dmg') ? 'dmg' : 'zip']], linux: ['Linux app', ['AppImage']], android: ['Android app', ['apk']] }[platform];
    const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender) || undefined, { title: 'Save your ' + kinds[0], defaultPath: path.join(app.getPath('downloads'), name + ext), filters: [{ name: kinds[0], extensions: kinds[1] }] });
    if (r.canceled || !r.filePath) return { canceled: true };
    const send = (got, total) => { if (!e.sender.isDestroyed()) e.sender.send('export-progress', { got, total }); };
    try {
      const res = await AppExport.exportApp({ platform, out: r.filePath, game: { name, id: o.id || name, html: o.html },
        fetch: (u, opt) => net.fetch(u, Object.assign({ bypassCustomProtocolHandlers: true }, opt || {})),
        cacheDir: path.join(DATA(), 'players'), keyDir: path.join(DATA(), 'signing'), tmpDir: os.tmpdir(), onProgress: send });
      exported.add(res.out);
      return { ok: true, path: res.out, file: path.basename(res.out) };
    } catch (err) { console.error(err); return { error: err.message || String(err), code: err.code || '' }; }
  });
  ipcMain.handle('game:revealExport', (e, f) => { if (exported.has(f)) shell.showItemInFolder(f); });
  ipcMain.handle('app:relaunch', () => { app.relaunch(); app.exit(0); });
  ipcMain.on('flushed', e => { const f = flushWait.get(e.sender.id); if (f) { flushWait.delete(e.sender.id); f(); } });
  ipcMain.on('win:title', (e, t) => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.setTitle(String(t).slice(0, 120)); });
}

/* ---------------- start ---------------- */
// use the strong graphics card and let the GPU do everything it can
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('enable-features', 'Vulkan,CanvasOopRasterization');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// keep games running when their window is covered or in the background (two game windows on one computer used to fall
// 20-30 seconds out of step in online games, because Windows paused the covered one)
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
// big projects (lots of models, textures and sounds): let a game use much more memory than a browser tab would
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=8192');
try {
  const early = readJSON(path.join(app.getPath('userData'), 'settings.json'), {});
  if (early.uncapped) { app.commandLine.appendSwitch('disable-frame-rate-limit'); app.commandLine.appendSwitch('disable-gpu-vsync'); }
} catch (e) { /* */ }

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (e, argv) => { const f = argv.find(a => a.endsWith('.fizz')); if (f && fs.existsSync(f)) { remember(f); openEditor(f); } else openHub(); });
  app.whenReady().then(async () => {
    nativeTheme.themeSource = 'dark';
    serve(); handlers();
    // use the newest game files from the website (waits a few seconds at most; offline, the last downloaded set is used)
    try { live = loadLive(); } catch (e) { live = null; }
    if (!process.env.FIZZ_NO_LIVE) await Promise.race([updateLive().catch(e => console.warn('live update:', e.message)), new Promise(r => setTimeout(r, 4000))]);
    const mac = process.platform === 'darwin';
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu' }] : []),
      { label: 'File', submenu: [{ label: 'Hub', accelerator: 'CmdOrCtrl+Shift+H', click: openHub }, { type: 'separator' }, mac ? { role: 'close' } : { role: 'quit' }] },
      { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
      { role: 'windowMenu' },
      { role: 'help', submenu: [{ label: 'Fizz Studio website', click: () => shell.openExternal(SITE_URL) }, { label: 'Check for a newer version', click: () => shell.openExternal(RELEASES_URL) }] }
    ]));
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'clipboard-read', 'notifications', 'midi', 'serial'].includes(perm)));
    // Arduino / ESP32 over USB: allow Web Serial, and pick the board (the one that looks like an Arduino or ESP32, else the first port)
    session.defaultSession.setPermissionCheckHandler((wc, perm) => perm === 'serial' ? true : ['media', 'fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'clipboard-read', 'notifications', 'midi'].includes(perm));
    session.defaultSession.setDevicePermissionHandler(d => d.deviceType === 'serial');
    session.defaultSession.on('select-serial-port', (event, ports, wc, callback) => {
      event.preventDefault();
      const looks = p => /arduino|ch34|cp210|silicon|wch|ftdi|usb.?serial|esp|uart|jtag/i.test([p.displayName, p.portName, p.vendorId].join(' ')) || ['2341', '1a86', '10c4', '0403', '303a', '2a03'].includes(String(p.vendorId || '').toLowerCase());
      const pick = ports.find(looks) || ports[0];
      callback(pick ? pick.portId : '');
    });
    const f = process.argv.find(a => a.endsWith('.fizz'));
    if (f && fs.existsSync(f)) { remember(f); openEditor(f); } else openHub();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) openHub(); });
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
