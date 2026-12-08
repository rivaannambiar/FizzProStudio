/* Copies the website into ./site (so the app has everything inside it) and builds fonts.css from the bundled fonts.
 * Run by "npm run dist" and by the GitHub build. With --dev, only the fonts are built (the app then reads the repo directly). */
'use strict';
const fs = require('fs'), path = require('path');
const here = __dirname, repo = path.join(here, '..'), site = path.join(here, 'site');
const dev = process.argv.includes('--dev');
const COPY = ['index.html', 'play.html', 'community.html', 'assets.html', 'level-maker.html', 'LICENSE', 'app-files.json', 'js', 'css', 'docs'];
if (!dev) {
  fs.rmSync(site, { recursive: true, force: true });
  for (const item of COPY) { const from = path.join(repo, item); if (fs.existsSync(from)) fs.cpSync(from, path.join(site, item), { recursive: true }); }
  console.log('Copied the website into desktop/site');
}
// Three.js add-ons live in three/examples, a folder name the packager leaves out, so give them their own folder
const jsm = path.join(here, 'node_modules', 'three', 'examples', 'jsm');
if (fs.existsSync(jsm)) { fs.rmSync(path.join(here, 'vendor'), { recursive: true, force: true }); fs.cpSync(jsm, path.join(here, 'vendor', 'three-addons'), { recursive: true }); console.log('Copied the Three.js add-ons'); }
// fonts: the same families the website asks Google Fonts for, served from inside the app
const FONTS = { 'lilita-one': ['400'], nunito: ['500', '600', '700', '800'], 'jetbrains-mono': ['500', '700'], 'press-start-2p': ['400'], 'patrick-hand': ['400'] };
let css = '';
for (const [pkg, weights] of Object.entries(FONTS)) {
  for (const w of weights) {
    const f = path.join(here, 'node_modules', '@fontsource', pkg, w + '.css');
    if (!fs.existsSync(f)) { console.warn('font missing:', pkg, w); continue; }
    css += fs.readFileSync(f, 'utf8').replace(/url\(\.\/files\//g, `url(fizz://app/_fonts/${pkg}/files/`) + '\n';
  }
}
if (css) { fs.writeFileSync(path.join(here, 'fonts.css'), css); console.log('Built fonts.css'); }
