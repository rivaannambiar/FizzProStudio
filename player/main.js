/*!
 * Fizz Game — plays one game made with Fizz Studio, as its own app.
 * The game travels inside the app file: added to the end of the .exe / .AppImage, or as game.json inside the Mac app.
 * Three.js, cannon-es and the fonts are inside too, so games work without the internet.
 */
'use strict';
const { app, BrowserWindow, protocol, net, shell, Menu, session } = require('electron');
const path = require('path'), fs = require('fs'), crypto = require('crypto');

const MAGIC = 'FIZZ-GAME-DATA-1';
/** a game added to the end of a file: [game JSON][16-byte magic][8-byte length] */
function fromTail(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r'); const size = fs.fstatSync(fd).size; if (size < 24) return null;
    const t = Buffer.alloc(24); fs.readSync(fd, t, 0, 24, size - 24);
    if (t.toString('latin1', 0, 16) !== MAGIC) return null;
    const len = t.readUInt32LE(16) + t.readUInt32LE(20) * 4294967296; if (len <= 0 || len > size - 24) return null;
    const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, size - 24 - len);
    return JSON.parse(b.toString('utf8'));
  } catch (e) { return null; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (e) { /* */ } }
}
function findGame() {
  const tails = [process.env.FIZZ_GAME_FILE, process.env.PORTABLE_EXECUTABLE_FILE, process.env.APPIMAGE, process.execPath].filter(Boolean);
  for (const f of tails) { const g = fromTail(f); if (g && g.html) return g; }
  for (const f of [path.join(process.resourcesPath || '', 'game.json'), path.join(__dirname, 'game.json')]) { try { const g = JSON.parse(fs.readFileSync(f, 'utf8')); if (g && g.html) return g; } catch (e) { /* */ } }
  return null;
}
const game = findGame() || { name: 'Fizz Game', html: '<!doctype html><meta charset="utf-8"><body style="margin:0;display:grid;place-items:center;height:100vh;background:#1b1c1f;color:#fff;font:20px sans-serif;text-align:center"><div>No game inside this app.<br><small>Make one in Fizz Studio and use <b>Download as app</b>.</small></div>' };
const name = String(game.name || 'Fizz Game').slice(0, 80);
// every game keeps its own saves
const id = crypto.createHash('sha1').update(String(game.id || name)).digest('hex').slice(0, 10);
app.setName(name);
app.setPath('userData', path.join(app.getPath('appData'), 'Fizz Games', name.replace(/[<>:"/\\|?*\x00-\x1f]+/g, '').trim().slice(0, 40) + ' ' + id));

protocol.registerSchemesAsPrivileged([{ scheme: 'fizzgame', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.wasm': 'application/wasm', '.png': 'image/png' };
const inside = (base, rel) => { const f = path.normalize(path.join(base, rel)); return f.startsWith(path.normalize(base)) ? f : null; };
async function send(file, cache) { try { return new Response(await fs.promises.readFile(file), { headers: { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': cache ? 'max-age=31536000' : 'no-cache' } }); } catch (e) { return new Response('Not found', { status: 404 }); } }
const MODS = path.join(__dirname, 'node_modules'), LIBS = { three: '0.170.0', 'cannon-es': '0.20.0' };
function serve() {
  protocol.handle('fizzgame', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    if (rel === '' || rel === 'index.html') return new Response(game.html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    if (rel.startsWith('_fonts/')) { const f = inside(path.join(MODS, '@fontsource'), rel.slice(7)); return f ? send(f, true) : new Response('', { status: 403 }); }
    return new Response('Not found', { status: 404 });
  });
  protocol.handle('https', req => {
    try {
      const u = new URL(req.url);
      if (u.hostname === 'cdn.jsdelivr.net') {
        const m = /^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/.exec(u.pathname);
        if (m && LIBS[m[1]] === m[2]) {
          const rel = decodeURIComponent(m[3]);
          if (m[1] === 'three' && rel.startsWith('examples/jsm/')) { const a = inside(path.join(__dirname, 'vendor', 'three-addons'), rel.slice(13)); if (a && fs.existsSync(a)) return send(a, true); }
          const f = inside(path.join(MODS, m[1]), rel); if (f && fs.existsSync(f)) return send(f, true);
        }
      }
      if (u.hostname === 'fonts.googleapis.com') { const f = path.join(__dirname, 'fonts.css'); if (fs.existsSync(f)) return send(f); }
    } catch (e) { /* fall through */ }
    return net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
}

app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(() => {
  serve();
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { label: 'View', submenu: [{ role: 'togglefullscreen' }] }, { role: 'windowMenu' }]) : null);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'midi'].includes(perm)));
  const win = new BrowserWindow({ width: 1280, height: 800, minWidth: 320, minHeight: 240, title: name, backgroundColor: '#000000', show: false, autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('fizzgame://')) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on('page-title-updated', e => e.preventDefault());
  // F11 = full screen (Esc stays with the game, it often pauses)
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.once('ready-to-show', () => win.show());
  win.loadURL('fizzgame://game/index.html');
  // used by the automatic build checks: play for a few seconds, write down what happened, then close
  if (process.env.FIZZ_PLAYER_SELFTEST) {
    const errs = []; win.webContents.on('console-message', (ev) => { const d = ev && ev.level !== undefined ? ev : {}; if (d.level === 'error' || d.level === 3) errs.push(String(d.message).slice(0, 200)); });
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      let r = {}; try { r = await win.webContents.executeJavaScript('({ title: document.title, canvases: document.querySelectorAll("canvas").length, three: !!(window.THREE || document.querySelector("script[type=importmap]")), body: document.body.innerText.slice(0, 120) })'); } catch (e) { r.err = e.message; }
      fs.writeFileSync(process.env.FIZZ_PLAYER_SELFTEST, JSON.stringify(Object.assign({ name, id, userData: app.getPath('userData'), errors: errs }, r), null, 1));
      app.exit(0);
    }, 6000));
  }
});
app.on('window-all-closed', () => app.quit());
