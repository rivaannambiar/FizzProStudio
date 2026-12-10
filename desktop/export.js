/*!
 * Fizz Studio Desktop — "Download as app": turns a game into a Windows .exe, a Mac .dmg (or .zip), a Linux .AppImage or an Android .apk.
 *
 * How: the "Fizz Game" player apps are built once by GitHub (player/ in the repo) and attached to the newest release.
 * This file downloads the right one (kept for next time) and puts the game inside it:
 *  - .exe and .AppImage: the game is added to the end of the file (the player reads its own file to find it)
 *  - Mac: game.json goes inside the .app; on a Mac it is then signed for this computer and packed into a .dmg
 *  - Android: the game goes into the .apk, the app's name and id are set, and the .apk is signed with a key made for you
 * No compiler is needed, so it takes seconds. Everything here is plain Node, so the GitHub build can test it too.
 */
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { execFile } = require('child_process');

const REPO = 'rivaannambiar/FizzProStudio';
const SHELLS = { windows: 'Fizz-Player-win.exe', mac: 'Fizz-Player-mac.zip', linux: 'Fizz-Player-linux.AppImage', android: 'Fizz-Player-android.apk' };
const MAGIC = 'FIZZ-GAME-DATA-1';
const safeName = n => (String(n || 'My Game').replace(/[<>:"/\\|?*\x00-\x1f]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'My Game');
const run = (cmd, args, opts) => new Promise((res, rej) => execFile(cmd, args, Object.assign({ maxBuffer: 1 << 24 }, opts || {}), (e, out, err) => e ? rej(new Error(cmd + ': ' + (err || e.message))) : res(out)));

/* ---------------- the game, as bytes ---------------- */
function payload(game) { return Buffer.from(JSON.stringify({ v: 1, name: safeName(game.name), id: String(game.id || game.name || 'game'), html: game.html }), 'utf8'); }
function tail(json) { const t = Buffer.alloc(24); t.write(MAGIC, 0, 'latin1'); t.writeUInt32LE(json.length % 4294967296, 16); t.writeUInt32LE(Math.floor(json.length / 4294967296), 20); return Buffer.concat([json, t]); }

/** .exe / .AppImage: a copy of the player with the game on the end */
async function appendGame(shell, out, game) {
  await fsp.copyFile(shell, out);
  await fsp.appendFile(out, tail(payload(game)));
  await fsp.chmod(out, 0o755).catch(() => {});
  return out;
}

/* ---------------- zip files (read and rewrite, keeping every file's bytes as they are) ---------------- */
function readZip(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('not a zip file');
  const count = buf.readUInt16LE(e + 10), cdOff = buf.readUInt32LE(e + 16);
  if (count === 0xffff || cdOff === 0xffffffff) throw new Error('zip64 is not supported');
  const list = []; let p = cdOff;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('broken zip directory');
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
    const it = { made: buf.readUInt16LE(p + 4), need: buf.readUInt16LE(p + 6), flags: buf.readUInt16LE(p + 8), method: buf.readUInt16LE(p + 10), time: buf.readUInt16LE(p + 12), date: buf.readUInt16LE(p + 14), crc: buf.readUInt32LE(p + 16), csize: buf.readUInt32LE(p + 20), size: buf.readUInt32LE(p + 24), iattr: buf.readUInt16LE(p + 36), eattr: buf.readUInt32LE(p + 38), off: buf.readUInt32LE(p + 42), name: buf.toString('utf8', p + 46, p + 46 + nl) };
    if (it.csize === 0xffffffff || it.off === 0xffffffff) throw new Error('zip64 is not supported');
    const lh = it.off; if (buf.readUInt32LE(lh) !== 0x04034b50) throw new Error('broken zip entry ' + it.name);
    const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28);
    it.raw = buf.subarray(start, start + it.csize);
    list.push(it); p += 46 + nl + xl + cl;
  }
  return list;
}
const CRC_T = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; t[n] = c; } return t; })();
function crc(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; }
/** an entry with new contents */
function fileEntry(name, data, opts) {
  opts = opts || {}; const store = opts.store || data.length < 64;
  const raw = store ? data : zlib.deflateRawSync(data, { level: 9 });
  return { name, made: opts.unix ? (3 << 8) | 20 : 20, need: 20, flags: 0x800, method: store ? 0 : 8, time: 0, date: (40 << 9) | (1 << 5) | 1, crc: crc(data), csize: raw.length, size: data.length, iattr: 0, eattr: opts.unix ? ((0o100644 << 16) >>> 0) : 0, raw };
}
function contents(it) { return it.method === 0 ? Buffer.from(it.raw) : it.method === 8 ? zlib.inflateRawSync(it.raw) : (() => { throw new Error('unknown zip compression in ' + it.name); })(); }
function replaced(it, data) { const e = fileEntry(it.name, data, { store: it.method === 0 }); return Object.assign({}, it, { method: e.method, crc: e.crc, csize: e.csize, size: e.size, raw: e.raw, flags: it.flags & ~8 }); }
/** write entries as a zip; files stored without compression start on a 4-byte boundary (what Android needs, "zipalign") */
function writeZip(list, align) {
  const parts = [], cd = []; let off = 0;
  for (const it of list) {
    const name = Buffer.from(it.name, 'utf8');
    let pad = 0; if (align && it.method === 0) { pad = (align - ((off + 30 + name.length) % align)) % align; }
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(it.need, 4); lh.writeUInt16LE((it.flags & ~8) | 0x800, 6); lh.writeUInt16LE(it.method, 8); lh.writeUInt16LE(it.time, 10); lh.writeUInt16LE(it.date, 12); lh.writeUInt32LE(it.crc, 14); lh.writeUInt32LE(it.csize, 18); lh.writeUInt32LE(it.size, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(pad, 28);
    parts.push(lh, name, Buffer.alloc(pad), it.raw);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(it.made, 4); c.writeUInt16LE(it.need, 6); c.writeUInt16LE((it.flags & ~8) | 0x800, 8); c.writeUInt16LE(it.method, 10); c.writeUInt16LE(it.time, 12); c.writeUInt16LE(it.date, 14); c.writeUInt32LE(it.crc, 16); c.writeUInt32LE(it.csize, 20); c.writeUInt32LE(it.size, 24); c.writeUInt16LE(name.length, 28); c.writeUInt16LE(it.iattr, 36); c.writeUInt32LE(it.eattr, 38); c.writeUInt32LE(off, 42);
    cd.push(c, name);
    off += 30 + name.length + pad + it.raw.length;
  }
  const body = Buffer.concat(parts), dir = Buffer.concat(cd);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(body.length, 16);
  return { body, dir, end };
}

/* ---------------- Mac ---------------- */
const MAC_HELP = 'To open this game on a Mac:\n\n1. Double-click the zip to unzip it.\n2. Drag the game into your Applications folder.\n3. The first time, right-click the game and choose Open, then Open again.\n   If the Mac says it is "damaged", open Terminal and type:\n   xattr -cr /Applications/GAME.app\n   then press Return and open the game again.\n\nThis is because the game was not paid-for signed by Apple. It is safe: it was made with Fizz Studio.\n';
/** any computer: a .zip with the game's .app inside */
async function macZip(shell, out, game) {
  const name = safeName(game.name), list = readZip(await fsp.readFile(shell));
  const top = (list.find(e => /^[^/]+\.app\//.test(e.name)) || {}).name; if (!top) throw new Error('the Mac player is missing its .app');
  const from = top.split('/')[0] + '/', to = name + '.app/';
  const outList = list.filter(e => !/^__MACOSX\//.test(e.name)).map(e => Object.assign({}, e, { name: e.name.startsWith(from) ? to + e.name.slice(from.length) : e.name }));
  outList.push(fileEntry(to + 'Contents/Resources/game.json', payload(game), { unix: true }));
  outList.push(fileEntry('How to open on a Mac.txt', Buffer.from(MAC_HELP.replace('GAME', name)), { unix: true }));
  const z = writeZip(outList, 0);
  await fsp.writeFile(out, Buffer.concat([z.body, z.dir, z.end]));
  return out;
}
/** on a Mac: unpack, add the game, give it its own name and id, sign it for this Mac, and make a .dmg */
async function macDmg(shell, out, game, tmpRoot) {
  const name = safeName(game.name), id = 'io.github.rivaannambiar.fizzgame.g' + crypto.createHash('sha1').update(String(game.id || name)).digest('hex').slice(0, 12);
  const tmp = await fsp.mkdtemp(path.join(tmpRoot, 'fizz-mac-'));
  try {
    await run('ditto', ['-x', '-k', shell, tmp]);
    const appDir = (await fsp.readdir(tmp)).find(f => f.endsWith('.app')); if (!appDir) throw new Error('the Mac player is missing its .app');
    const stage = path.join(tmp, 'stage'); await fsp.mkdir(stage);
    const app = path.join(stage, name + '.app'); await fsp.rename(path.join(tmp, appDir), app);
    await fsp.writeFile(path.join(app, 'Contents', 'Resources', 'game.json'), payload(game));
    const plist = path.join(app, 'Contents', 'Info.plist'); let pl = await fsp.readFile(plist, 'utf8');
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    // CFBundleName stays "Fizz Game": Electron finds its helper apps by that name. The name people see is CFBundleDisplayName.
    pl = (/<key>CFBundleDisplayName<\/key>/.test(pl) ? pl.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${esc(name)}$2`) : pl.replace('<dict>', `<dict>\n    <key>CFBundleDisplayName</key>\n    <string>${esc(name)}</string>`)).replace(/(<key>CFBundleIdentifier<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${id}$2`);
    await fsp.writeFile(plist, pl);
    await run('codesign', ['--force', '--deep', '--sign', '-', app]);
    await fsp.symlink('/Applications', path.join(stage, 'Applications'));
    await fsp.rm(out, { force: true });
    // hdiutil sometimes says "Resource busy" (the Mac is still scanning the new app): wait and try again
    for (let i = 0; ; i++) {
      try { await run('hdiutil', ['create', '-volname', name.slice(0, 27), '-srcfolder', stage, '-ov', '-format', 'UDZO', out]); break; }
      catch (e) { if (i >= 5 || !/busy|in use|temporarily/i.test(e.message)) throw e; await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
    }
    return out;
  } finally { await fsp.rm(tmp, { recursive: true, force: true }).catch(() => {}); }
}

/* ---------------- Android ---------------- */
// the placeholders the player .apk was built with (see player/android/app)
const PKG_HOLD = 'com.fizzgame.p0000000000000000', NAME_HOLD = 'FIZZGAMENAME____________________________';
/** swap a same-length text in a compiled Android file (its strings are UTF-8 or UTF-16) */
function swapSame(buf, from, to) {
  let n = 0;
  for (const enc of ['utf8', 'utf16le']) { const a = Buffer.from(from, enc), b = Buffer.from(to, enc); if (a.length !== b.length) continue; let i; while ((i = buf.indexOf(a)) >= 0) { b.copy(buf, i); n++; } }
  return n;
}
/** put a shorter text where the name placeholder is, fixing the length in front of it (Android string pools) */
function setPoolString(buf, hold, text) {
  let n = 0, i;
  const u8 = Buffer.from(hold, 'latin1');
  while ((i = buf.indexOf(u8)) >= 0) {
    if (i >= 2 && buf[i - 1] === hold.length && buf[i - 2] === hold.length) { // UTF-8 pool: [chars][bytes][text][0]
      const t = Buffer.from(text.slice(0, hold.length), 'latin1'); buf.fill(0, i, i + hold.length + 1); t.copy(buf, i); buf[i - 1] = t.length; buf[i - 2] = t.length; n++; // the label is plain ASCII, so characters = bytes
    } else { buf.fill(0x20, i, i + hold.length); Buffer.from(text.slice(0, hold.length), 'latin1').copy(buf, i); n++; }
  }
  const u16 = Buffer.from(hold, 'utf16le');
  while ((i = buf.indexOf(u16)) >= 0) {
    const t = Buffer.from(text.slice(0, hold.length), 'utf16le'); buf.fill(0, i, i + u16.length + 2); t.copy(buf, i);
    if (i >= 2 && buf.readUInt16LE(i - 2) === hold.length) buf.writeUInt16LE(t.length / 2, i - 2);
    n++;
  }
  return n;
}
/* a signing key and certificate made just for this computer (kept, so updates to a game install over the old one) */
function der(tag, ...parts) { const body = Buffer.concat(parts.map(p => Buffer.isBuffer(p) ? p : Buffer.from(p))); const len = body.length; const L = len < 128 ? Buffer.from([len]) : len < 256 ? Buffer.from([0x81, len]) : len < 65536 ? Buffer.from([0x82, len >> 8, len & 255]) : Buffer.from([0x83, len >> 16, (len >> 8) & 255, len & 255]); return Buffer.concat([Buffer.from([tag]), L, body]); }
const SHA256RSA = Buffer.from('06092a864886f70d01010b', 'hex'), CN = Buffer.from('0603550403', 'hex');
function makeCert(key, pub, who) {
  const name = der(0x30, der(0x31, der(0x30, CN, der(0x0c, Buffer.from(who, 'utf8')))));
  const algo = der(0x30, SHA256RSA, Buffer.from([5, 0]));
  const serial = crypto.randomBytes(16); serial[0] = (serial[0] & 0x7f) | 0x01;
  const t = d => d.toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z';
  const tbs = der(0x30, der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, serial), algo, name, der(0x30, der(0x17, Buffer.from(t(new Date()).slice(2))), der(0x18, Buffer.from('20751231235959Z'))), name, pub.export({ type: 'spki', format: 'der' }));
  return der(0x30, tbs, algo, der(0x03, Buffer.from([0]), crypto.sign('sha256', tbs, key)));
}
async function signingKey(dir) {
  const kf = path.join(dir, 'android-key.pem'), cf = path.join(dir, 'android-cert.der');
  try { return { key: crypto.createPrivateKey(await fsp.readFile(kf, 'utf8')), cert: await fsp.readFile(cf) }; } catch (e) { /* make one */ }
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicExponent: 0x10001 });
  const cert = makeCert(privateKey, publicKey, 'Fizz Studio game maker');
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(kf, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 }); await fsp.writeFile(cf, cert);
  return { key: privateKey, cert };
}
/* APK Signature Scheme v2 (what Android 7+ checks) */
const lp = b => { const l = Buffer.alloc(4); l.writeUInt32LE(b.length); return Buffer.concat([l, b]); };
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const u64 = n => { const b = Buffer.alloc(8); b.writeUInt32LE(n % 4294967296); b.writeUInt32LE(Math.floor(n / 4294967296), 4); return b; };
function v2Digest(sections) {
  const chunks = [];
  for (const s of sections) for (let i = 0; i < s.length; i += 1048576) { const c = s.subarray(i, Math.min(s.length, i + 1048576)); chunks.push(crypto.createHash('sha256').update(Buffer.from([0xa5])).update(u32(c.length)).update(c).digest()); }
  return crypto.createHash('sha256').update(Buffer.from([0x5a])).update(u32(chunks.length)).update(Buffer.concat(chunks)).digest();
}
function signV2(z, key, cert) {
  const eocd = Buffer.from(z.end); eocd.writeUInt32LE(z.body.length, 16); // during hashing, the directory "starts" where the signing block will be
  const digest = v2Digest([z.body, z.dir, eocd]);
  const ALG = 0x0103; // RSASSA-PKCS1-v1_5 with SHA2-256
  const signedData = Buffer.concat([lp(lp(Buffer.concat([u32(ALG), lp(digest)]))), lp(lp(cert)), lp(Buffer.alloc(0))]);
  const sig = crypto.sign('sha256', signedData, key);
  const pub = crypto.createPublicKey(key).export({ type: 'spki', format: 'der' });
  const signer = Buffer.concat([lp(signedData), lp(lp(Buffer.concat([u32(ALG), lp(sig)]))), lp(pub)]);
  const value = lp(lp(signer));
  const pair = Buffer.concat([u64(4 + value.length), u32(0x7109871a), value]);
  const size = pair.length + 8 + 16;
  const block = Buffer.concat([u64(size), pair, u64(size), Buffer.from('APK Sig Block 42', 'latin1')]);
  const end = Buffer.from(z.end); end.writeUInt32LE(z.body.length + block.length, 16);
  return Buffer.concat([z.body, block, z.dir, end]);
}
async function apk(shell, out, game, keyDir) {
  const name = safeName(game.name), list = readZip(await fsp.readFile(shell));
  const hash = crypto.createHash('sha1').update(String(game.id || name)).digest('hex').slice(0, 16);
  const pkg = PKG_HOLD.slice(0, -16) + hash;
  const label = name.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').trim() || 'Fizz Game';
  let gotGame = false, gotName = 0, gotPkg = 0;
  const outList = [];
  for (const it of list) {
    if (/^META-INF\/.*\.(SF|RSA|DSA|EC|MF)$/i.test(it.name)) continue; // old signatures
    if (it.name === 'assets/game/index.html') { outList.push(replaced(it, Buffer.from(game.html, 'utf8'))); gotGame = true; continue; }
    if (it.name === 'AndroidManifest.xml') { const b = contents(it); gotPkg += swapSame(b, PKG_HOLD, pkg); outList.push(replaced(it, b)); continue; }
    if (it.name === 'resources.arsc') { const b = contents(it); gotName += setPoolString(b, NAME_HOLD, label); gotPkg += swapSame(b, PKG_HOLD, pkg); outList.push(replaced(it, b)); continue; }
    outList.push(it);
  }
  if (!gotGame) outList.push(fileEntry('assets/game/index.html', Buffer.from(game.html, 'utf8'), { store: true }));
  if (!gotPkg) throw new Error('the Android player is missing its app id placeholder');
  const { key, cert } = await signingKey(keyDir);
  const z = writeZip(outList, 4);
  await fsp.writeFile(out, signV2(z, key, cert));
  return { out, package: pkg, label, renamed: gotName > 0 };
}

/* ---------------- getting the player apps ---------------- */
/** finds the newest release that has this player, downloads it once and keeps it */
async function getShell(platform, { fetch, cacheDir, onProgress }) {
  const asset = SHELLS[platform]; if (!asset) throw new Error('unknown kind of app: ' + platform);
  if (process.env.FIZZ_PLAYER_DIR) { const f = path.join(process.env.FIZZ_PLAYER_DIR, asset); if (fs.existsSync(f)) return f; } // for testing with players built on this computer
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=15`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'FizzStudio' } });
  if (!r.ok) throw new Error('could not reach GitHub (' + r.status + ')');
  const rels = (await r.json()).filter(x => !x.draft);
  let pick = null; for (const rel of rels) { const a = (rel.assets || []).find(x => x.name === asset); if (a) { pick = { tag: rel.tag_name, url: a.browser_download_url, size: a.size }; break; } }
  if (!pick) { const e = new Error('The app maker for this isn\'t ready yet. It appears after the next Fizz Studio release has finished building (about 15 minutes).'); e.code = 'no-shell'; throw e; }
  const dir = path.join(cacheDir, String(pick.tag).replace(/[^\w.-]/g, '_')), file = path.join(dir, asset);
  try { const st = await fsp.stat(file); if (st.size === pick.size) return file; } catch (e) { /* download it */ }
  await fsp.mkdir(dir, { recursive: true });
  const res = await fetch(pick.url, { headers: { 'user-agent': 'FizzStudio' } });
  if (!res.ok || !res.body) throw new Error('download failed (' + res.status + ')');
  const tmp = file + '.part', fh = await fsp.open(tmp, 'w'); let got = 0;
  try { const rd = res.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; await fh.write(value); got += value.length; if (onProgress) onProgress(got, pick.size); } } finally { await fh.close(); }
  if (got !== pick.size) { await fsp.rm(tmp, { force: true }); throw new Error('the download was cut off, please try again'); }
  await fsp.rename(tmp, file);
  for (const d of await fsp.readdir(cacheDir).catch(() => [])) if (path.join(cacheDir, d) !== dir) await fsp.rm(path.join(cacheDir, d), { recursive: true, force: true }).catch(() => {});
  return file;
}
/** the whole job: which app, the game, where to save it */
async function exportApp(o) {
  const shell = o.shell || await getShell(o.platform, o);
  if (o.onProgress) o.onProgress(-1, 0);
  if (o.platform === 'windows' || o.platform === 'linux') return { out: await appendGame(shell, o.out, o.game) };
  if (o.platform === 'mac') return { out: o.out.endsWith('.dmg') ? await macDmg(shell, o.out, o.game, o.tmpDir) : await macZip(shell, o.out, o.game) };
  if (o.platform === 'android') return apk(shell, o.out, o.game, o.keyDir);
  throw new Error('unknown kind of app');
}
const EXT = { windows: '.exe', mac: process.platform === 'darwin' ? '.dmg' : '-mac.zip', linux: '.AppImage', android: '.apk' };
module.exports = { exportApp, getShell, appendGame, macZip, macDmg, apk, readZip, writeZip, signV2, signingKey, makeCert, safeName, EXT, SHELLS, MAGIC };
