/* Used by the GitHub build: puts a test game inside the freshly built player and checks it really runs.
 * node selftest.js Windows|macOS|Linux|Android */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const X = require('../desktop/export.js');
const which = process.argv[2];
const game = { name: 'Selftest Game', id: 'selftest', html: fs.readFileSync(path.join(__dirname, 'test-game.html'), 'utf8') };
const dist = path.join(__dirname, 'dist'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fizz-selftest-'));
const fail = m => { console.error('SELFTEST FAILED: ' + m); process.exit(1); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function runAndCheck(cmd, args, env) {
  const result = path.join(tmp, 'result-' + Date.now() + '.json');
  console.log('> running', cmd, args.join(' '));
  const child = cp.spawn(cmd, args, { env: Object.assign({}, process.env, env || {}, { FIZZ_PLAYER_SELFTEST: result }), stdio: 'inherit' });
  child.on('error', e => console.error('could not start:', e.message));
  for (let i = 0; i < 240 && !fs.existsSync(result); i++) await sleep(500);
  await sleep(1500); try { child.kill(); } catch (e) { /* */ }
  if (!fs.existsSync(result)) fail('the game never reported back');
  const r = JSON.parse(fs.readFileSync(result, 'utf8')); console.log(JSON.stringify(r, null, 1));
  if (r.name !== game.name) fail('the game inside was not found (name: ' + r.name + ')');
  if (!/^OK three r170 addons function cannon function/.test(r.title || '')) fail('Three.js / cannon-es did not load from inside the app: ' + r.title);
  console.log('PASS', which);
}
(async () => {
  if (which === 'Windows') {
    const out = path.join(tmp, 'Selftest Game.exe'); await X.appendGame(path.join(dist, 'Fizz-Player-win.exe'), out, game);
    await runAndCheck(out, []);
  } else if (which === 'Linux') {
    const out = path.join(tmp, 'Selftest Game.AppImage'); await X.appendGame(path.join(dist, 'Fizz-Player-linux.AppImage'), out, game);
    await runAndCheck('xvfb-run', ['-a', out, '--no-sandbox'], { APPIMAGE_EXTRACT_AND_RUN: '1' });
  } else if (which === 'macOS') {
    const shell = path.join(dist, 'Fizz-Player-mac.zip');
    // the .zip way (used when the game is made on Windows or Linux)
    const z = path.join(tmp, 'Selftest Game-mac.zip'); await X.macZip(shell, z, game);
    const un = path.join(tmp, 'unzipped'); fs.mkdirSync(un); cp.execFileSync('ditto', ['-x', '-k', z, un]);
    await runAndCheck(path.join(un, 'Selftest Game.app', 'Contents', 'MacOS', 'Fizz Game'), []);
    // the .dmg way (made on a Mac)
    const d = path.join(tmp, 'Selftest Game.dmg'); await X.macDmg(shell, d, game, tmp);
    const mnt = path.join(tmp, 'mnt'); fs.mkdirSync(mnt); cp.execFileSync('hdiutil', ['attach', d, '-nobrowse', '-mountpoint', mnt]);
    try { console.log(cp.execFileSync('codesign', ['--verify', '--deep', '--verbose=2', path.join(mnt, 'Selftest Game.app')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) || 'codesign ok'); await runAndCheck(path.join(mnt, 'Selftest Game.app', 'Contents', 'MacOS', 'Fizz Game'), []); }
    finally { try { cp.execFileSync('hdiutil', ['detach', mnt, '-force']); } catch (e) { /* */ } }
  } else if (which === 'Android') {
    const out = path.join(tmp, 'Selftest Game.apk'); const r = await X.apk(path.join(dist, 'Fizz-Player-android.apk'), out, game, path.join(tmp, 'keys')); console.log(r);
    const bt = path.join(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT, 'build-tools'); const v = fs.readdirSync(bt).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
    const tool = n => path.join(bt, v, n);
    console.log(cp.execFileSync(tool('apksigner'), ['verify', '--verbose', '--print-certs', out], { encoding: 'utf8' }));
    const badge = cp.execFileSync(tool('aapt2'), ['dump', 'badging', out], { encoding: 'utf8' }); console.log(badge.split('\n').slice(0, 6).join('\n'));
    if (!badge.includes("package: name='" + r.package + "'")) fail('the app id was not changed');
    if (!/application-label:'Selftest Game'/.test(badge)) fail('the app name was not changed');
    cp.execFileSync(tool('zipalign'), ['-c', '-P', '16', '-v', '4', out], { stdio: 'ignore' });
    console.log('PASS Android (signature, app id, name and alignment all good)');
  } else fail('which one? ' + which);
  process.exit(0);
})().catch(e => fail(e.stack || e.message));
