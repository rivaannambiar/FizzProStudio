/* Gets the player ready to build: the Three.js add-ons in their own folder and fonts.css from the bundled fonts.
 * With --android it also copies Three.js, cannon-es and the fonts into the Android app's assets. */
'use strict';
const fs = require('fs'), path = require('path');
const here = __dirname, mods = path.join(here, 'node_modules');
const jsm = path.join(mods, 'three', 'examples', 'jsm');
fs.rmSync(path.join(here, 'vendor'), { recursive: true, force: true });
fs.cpSync(jsm, path.join(here, 'vendor', 'three-addons'), { recursive: true });
const FONTS = { 'lilita-one': ['400'], nunito: ['500', '600', '700', '800'], 'jetbrains-mono': ['500', '700'], 'press-start-2p': ['400'], 'patrick-hand': ['400'] };
const fontsCss = prefix => { let css = ''; for (const [pkg, ws] of Object.entries(FONTS)) for (const w of ws) { const f = path.join(mods, '@fontsource', pkg, w + '.css'); if (fs.existsSync(f)) css += fs.readFileSync(f, 'utf8').replace(/url\(\.\/files\//g, `url(${prefix}${pkg}/files/`) + '\n'; } return css; };
fs.writeFileSync(path.join(here, 'fonts.css'), fontsCss('fizzgame://game/_fonts/'));
console.log('Player ready: add-ons copied, fonts.css built');
if (process.argv.includes('--android')) {
  const a = path.join(here, 'android', 'app', 'src', 'main', 'assets');
  fs.rmSync(path.join(a, 'npm'), { recursive: true, force: true }); fs.rmSync(path.join(a, 'fonts'), { recursive: true, force: true });
  fs.cpSync(path.join(mods, 'three', 'build'), path.join(a, 'npm', 'three', 'build'), { recursive: true });
  fs.cpSync(jsm, path.join(a, 'npm', 'three', 'examples', 'jsm'), { recursive: true });
  fs.cpSync(path.join(mods, 'cannon-es', 'dist'), path.join(a, 'npm', 'cannon-es', 'dist'), { recursive: true });
  for (const pkg of Object.keys(FONTS)) fs.cpSync(path.join(mods, '@fontsource', pkg, 'files'), path.join(a, 'fonts', pkg, 'files'), { recursive: true, filter: s => !/\.woff$/.test(s) });
  fs.writeFileSync(path.join(a, 'fonts', 'fonts.css'), fontsCss('https://game.fizz/_fonts/').replace(/, url\([^)]*\.woff\) format\('woff'\)/g, ''));
  console.log('Android assets ready');
}
