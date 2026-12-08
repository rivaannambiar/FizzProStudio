// Writes app-files.json: the list of website files the desktop app keeps up to date (with a fingerprint of each).
// Run it after changing anything in js/, css/, desktop/hub/ or the main pages:   node tools/desktop-manifest.js
// The app (desktop/main.js) downloads a newer set when it is online. Bump API only when the app itself must change too.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const API = 1;
const repo = path.join(__dirname, '..');
const OK = /^(index\.html|play\.html|community\.html|assets\.html|level-maker\.html|(js|css|desktop\/hub)\/[\w\-./ ]+\.(js|css|html|json|svg|png))$/;
const files = {};
const walk = rel => {
  const abs = path.join(repo, rel);
  if (!fs.existsSync(abs)) return;
  if (fs.statSync(abs).isDirectory()) { for (const n of fs.readdirSync(abs).sort()) walk(rel ? rel + '/' + n : n); return; }
  if (OK.test(rel)) files[rel] = crypto.createHash('sha1').update(fs.readFileSync(abs)).digest('hex');
};
for (const top of ['index.html', 'play.html', 'community.html', 'assets.html', 'level-maker.html', 'js', 'css', 'desktop/hub']) walk(top);
const version = crypto.createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 16);
const old = (() => { try { return JSON.parse(fs.readFileSync(path.join(repo, 'app-files.json'), 'utf8')); } catch (e) { return null; } })();
if (old && old.version === version && old.api === API) { console.log('app-files.json is already up to date (' + version + ')'); process.exit(0); }
fs.writeFileSync(path.join(repo, 'app-files.json'), JSON.stringify({ api: API, version, built: Date.now(), files }, null, 1) + '\n');
console.log('app-files.json: ' + Object.keys(files).length + ' files, version ' + version);
