/*!
 * Fizz Studio — starter projects, part 3
 * Gives every starter its own look (fonts, colors, buttons), and adds
 * Endless Island (a world that never ends), Jump Quest (a 3-level 2D platformer)
 * and Monster Party (made with the Character & Monster Maker).
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates;
function project(name) { return { fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} }; }
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
function script(p, name, code) { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; }
const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
const M = (shape, color, o) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, o || {});
function obj(s, name, comps, t, extra) { const o = Object.assign(Fizz.newObject(name, comps, t), extra || {}); s.objects.push(o); return o; }
const theme = (font, titleFont, accent, panel, text, button, pauseTitle, extra) => Object.assign({ theme: { font, titleFont, accent, panel, text, radius: button === 'square' ? 6 : button === 'pixel' ? 0 : 16, button }, pause: { enabled: true, title: pauseTitle, key: 'p', restart: true, settings: true, saves: true }, save: { enabled: true, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true } }, extra || {});

/* ---------------- a unique look for each starter (Schoolyard Scramble stays exactly as it is) */
const THEMES = {
  horror: theme('Special Elite', 'Creepster', '#b0122b', '#0d0a0f', '#f2e9e4', 'square', 'Hiding…', { mobile: { mode: 'auto', look: true, run: true, crawl: true, flashlight: true } }),
  survival: theme('Fredoka', 'Luckiest Guy', '#43a047', '#1e2a17', '#ffffff', 'pill', 'Taking a break'),
  rpg: theme('Comic Neue', 'Cinzel', '#c9a227', '#2a1d0f', '#fff4d6', 'outline', '⚔ Paused'),
  office: theme('Patrick Hand', 'Rubik Mono One', '#3a86ff', '#f8f9fa', '#1b1b1b', 'square', 'Coffee break'),
  shooter: theme('Orbitron', 'Orbitron', '#00e5ff', '#05070d', '#e0fbff', 'square', 'SYSTEM PAUSED'),
  chess: theme('Nunito', 'Cinzel', '#8d6e63', '#2b1d14', '#fff4e6', 'pill', 'Paused'),
  flappy: theme('Press Start 2P', 'Press Start 2P', '#7ed957', '#1b2a41', '#ffffff', 'pixel', 'PAUSED'),
  kart: theme('Baloo 2', 'Bangers', '#ff8c42', '#14213d', '#ffffff', 'pill', 'Pit stop'),
  coins: theme('Chewy', 'Luckiest Guy', '#ffd166', '#3d2b56', '#ffffff', 'pill', 'Paused'),
  sky: theme('Baloo 2', 'Fredoka', '#5cc8ff', '#0b3954', '#ffffff', 'pill', 'Paused'),
  physics: theme('Silkscreen', 'Silkscreen', '#b38cff', '#16161d', '#ffffff', 'pixel', 'PAUSED')
};
for (const e of TP.list) {
  const th = THEMES[e.id]; if (!th || e.themed) continue;
  const build = e.build; e.themed = true;
  e.build = function () { const p = build.apply(this, arguments); p.game = Object.assign(JSON.parse(JSON.stringify(th)), p.game || {}); return p; };
}

/* ---------------- Endless Island */
TP.list.push({ id: 'endless', name: 'Endless Island', tag: 'Explore', blurb: 'A world that never ends: walk in any direction and new hills, lakes, forests and coins appear. Collect 40 coins. Change the seed for a brand new world.', build: () => {
  const p = project('Endless Island');
  const s = scene(p, 'World', { sky: 'day', fog: true, fogDensity: 0.012, ambient: 0.9, music: 'rpg' });
  obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#fff1dc', brightness: 1.1, shadows: true }], { position: [0, 30, 0], rotation: [50, 30, 0] });
  obj(s, 'World', [Fizz.makeComponent('InfiniteWorld', { seed: 2026, biome: 'meadow', height: 9, scale: 42, water: -1.5, trees: 0.55, rocks: 0.35, coins: 0.45, chunkSize: 32, view: 3 })], { position: [0, 0, 0] });
  const pl = Fizz.Maker.objects(Fizz.Maker.normalize({ species: 'human', hair: 'spiky', hairColor: '#f4e04d', top: 'hoodie', topColor: '#ff8c42', extra: 'backpack', extraColor: '#1f7a8c' }), { name: 'Player', as: 'player' });
  pl[0].transform.position = [0, 14, 0]; s.objects.push(...pl);
  const goal = script(p, 'Coin Counter', 'global coins = 0\n\nwhen message "coin"\n    coins = coins + 1\n    if coins == 10\n        showMessage "10 coins! Keep exploring.", 2\n    end\n    if coins >= 40\n        effect "confetti", Player\n        playSound "win"\n        win "You found 40 coins on Endless Island!"\n    end\nend\n');
  obj(s, 'Game Rules', [scr(goal)], {});
  for (let i = 0; i < 6; i++) { const list = Fizz.Maker.objects(Fizz.Maker.random(400 + i), { name: ['Pip', 'Moss', 'Juno', 'Bram', 'Tilly', 'Ziggy'][i], as: 'npc' }); list[0].transform.position = [Math.cos(i) * 12, 14, Math.sin(i) * 12]; s.objects.push(...list); }
  p.ui = { layouts: [{ id: U.id('ui'), name: 'HUD', scene: 'all', hidden: false, elements: [
    { type: 'panel', x: 1.5, y: 2, w: 20, h: 9, bg: 'rgba(20,40,20,.55)', radius: 18 },
    { type: 'text', name: 'Coins', text: '🪙 {coins} / 40', x: 2, y: 2, w: 19, h: 9, size: 28, font: 'Luckiest Guy', shadow: true },
    { type: 'text', text: 'Walk anywhere: the island never ends', x: 30, y: 2, w: 40, h: 6, size: 16, shadow: true }] }] };
  p.game = theme('Fredoka', 'Luckiest Guy', '#43a047', '#1e2a17', '#ffffff', 'pill', 'Resting');
  return p;
} });

/* ---------------- Jump Quest: a 3-level 2D platformer made with the level painter */
const LEVELS = [
  ['........................................................................................................................',
   '........................................................................................................................',
   '........................................................................................................................',
   '..........................................................................................o.o.o.........................',
   '.......................................................................................WWWWWWWWW........................',
   '..................................o.o.o..................................................................................',
   '.................................WWWWWWW.............................o..o..o............................................',
   '..........................................................................................................o.o..........',
   '.......................o..o..............................J........WWWWWWWWWWW............................WWWW...........',
   '......................WWWWWW..........................................................................................F..',
   '.............o.o..........................o..o..o.............................................o..o...................W..',
   '............WWWWW.......................................^^.........................^^........WWWWW......................',
   '..P....................................######....######################....######################.......########..######',
   '##########....###########......########################################....######################.......########..######',
   '##########....###########......########################################....######################.......########..######'],
  ['........................................................................................................................',
   '........................................................................................................................',
   '..........................................................o.o.o.........................................................',
   '.........................................................BBBBBBB........................................o.o.o...........',
   '.............................o.o.o.......................................................................BBBBB...........',
   '............................BBBBBBB.............................M..........................o.o..........................',
   '.............................................................................................BBBB......................F..',
   '.......o.o.o..........................J.........................................E........................................',
   '......BBBBBBB.................................E........BBBB..........BBBBBBBBBBBBBBBB..........................BBBBBBBB..',
   '...............................^^^.......BBBBBBBBBB...................................................................B..',
   '..P...........................BBBBB......................................................................................',
   '#########.........E.........................................................................................#############',
   '#########....BBBBBBBBBB....LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL#############',
   '#########....BBBBBBBBBB....LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL#############',
   '#########....BBBBBBBBBB..................................................................................................'],
  ['........................................................................................................................',
   '...........................................................................................................o.o.o.o......',
   '.........................................................................................................IIIIIIIII......',
   '...................................................o.o.o..................................M.............................',
   '..................................................IIIIIII................................................................',
   '.........................o.o.o..............................................................................F............',
   '........................IIIIIII.......................................J..........E.........................SSSSSSS......',
   '................................................................................IIIIIIII..................................',
   '..............J.....................^^^^............E.........................................................................',
   '.............SSS...................SSSSSS.........SSSSSSSS...................................................................',
   '..P.......................................................................................................................',
   '#######..........E..........................................................................................................',
   '#######.....SSSSSSSSSS......LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL',
   '#######.....SSSSSSSSSS......LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL',
   '#######.....SSSSSSSSSS......................................................................................................']
];
TP.list.push({ id: 'platformer', name: 'Jump Quest', tag: '2D', blurb: 'A 3-level 2D platformer: grassy hills, a lava castle and an ice palace. Coins, spikes, jump pads, moving platforms and slimes. Every level was painted with Tools › Level painter.', build: () => {
  const p = project('Jump Quest');
  const names = ['1 Grassy Hills', '2 Lava Castle', '3 Ice Palace'], skies = ['day', 'sunset', 'night'];
  names.forEach((n, i) => {
    const s = scene(p, n, { twoD: true, sky: skies[i], ambient: 1.1, music: i === 1 ? 'battle' : i === 2 ? 'mystery' : 'menu' });
    obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#ffffff', brightness: 1.1, shadows: false }], { position: [0, 20, 10], rotation: [40, 10, 0] });
    const rows = LEVELS[i].map(r => r.padEnd(120, '.').slice(0, 120));
    const lv = { w: 120, h: rows.length, rows };
    Fizz.Tools.buildLevelData(p, s, lv, { next: i < 2 ? names[i + 1] : null });
    s.level = lv;
    const pl = s.objects.find(o => o.name === 'Player'); if (pl) { pl.components = pl.components.filter(c => c.type !== 'MeshRenderer'); const look = Fizz.newObject('Hero Look', [{ type: 'MeshRenderer', shape: 'sprite', color: '#ffffff', style: 'standard', texture: heroAsset(p) }], { position: [0, 0.05, 0], scale: [2.2, 2.2, 2.2] }); look.parent = pl.id; s.objects.push(look); }
    p.ui = p.ui || { layouts: [] };
  });
  p.ui.layouts.push({ id: U.id('ui'), name: 'HUD', scene: 'all', hidden: false, elements: [
    { type: 'text', text: '🪙 {money}', x: 2, y: 3, w: 18, h: 9, size: 22, font: 'Press Start 2P', shadow: true, align: 'left' },
    { type: 'text', text: '← → move · Space jump · reach the flag', x: 30, y: 3, w: 46, h: 6, size: 12, font: 'Press Start 2P', shadow: true }] });
  p.game = theme('Press Start 2P', 'Press Start 2P', '#ff4f5a', '#1b2a41', '#ffffff', 'pixel', 'PAUSED');
  return p;
} });
function heroAsset(p) {
  let a = p.assets.find(x => x.name === 'Hero.png'); if (a) return a.id;
  const data = Fizz.Maker.toDataURL(Fizz.Maker.normalize({ style: 'pixel', species: 'human', age: 'child', hair: 'spiky', hairColor: '#d1495b', top: 'tshirt', topColor: '#5cc8ff', bottomColor: '#2b2d42', hat: 'cap', hatColor: '#ff4f5a', expression: 'happy', outline: 6 }), 256);
  a = { id: U.id('a'), name: 'Hero.png', type: 'texture', format: 'png', data, size: 20000, meta: { scale: 1 } }; p.assets.push(a); return a.id;
}

/* ---------------- Monster Party: shows off the Character & Monster Maker */
TP.list.push({ id: 'monsters', name: 'Monster Party', tag: 'Showcase', blurb: 'A plaza full of characters and monsters made with the Character & Monster Maker. Find the 6 party stars hidden around the plaza while everyone dances. Bonfire, fireworks and confetti included.', build: () => {
  const p = project('Monster Party');
  const s = scene(p, 'Plaza', { sky: 'sunset', ambient: 1, music: 'menu' });
  obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#ffd9b3', brightness: 1.1, shadows: true }], { position: [0, 20, 0], rotation: [40, 60, 0] });
  obj(s, 'Ground', [M('cube', '#7ed957', { pattern: 'grass', tiling: 6 }), { type: 'Collider' }], { position: [0, -0.5, 0], scale: [60, 1, 60] });
  obj(s, 'Dance Floor', [M('cylinder', '#3d2b56', { style: 'shiny' }), { type: 'Collider' }], { position: [0, 0.05, 0], scale: [14, 0.1, 14] });
  obj(s, 'Bonfire', [Fizz.makeComponent('Particles', { preset: 'fire' })], { position: [0, 0.3, 0] });
  obj(s, 'Smoke', [Fizz.makeComponent('Particles', { preset: 'smoke' })], { position: [0, 1.8, 0] });
  obj(s, 'Magic', [Fizz.makeComponent('Particles', { preset: 'magic' })], { position: [0, 1, 0] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; obj(s, 'Lamp', [M('cylinder', '#2b2d42'), { type: 'Collider' }], { position: [Math.cos(a) * 16, 1.5, Math.sin(a) * 16], scale: [0.2, 3, 0.2] }); obj(s, 'Lamp Light', [{ type: 'Light', kind: 'point', color: ['#ff4f5a', '#ffd166', '#5cc8ff', '#b38cff'][i % 4], brightness: 2, range: 10 }, M('sphere', '#fff6d6', { style: 'glow' })], { position: [Math.cos(a) * 16, 3.2, Math.sin(a) * 16], scale: [0.5, 0.5, 0.5] }); }
  const dances = ['dance', 'disco', 'clap', 'hop', 'celebrate', 'wave', 'spin', 'wobble'];
  const crowd = MKP().concat([...Array(6)].map((_, i) => ['Guest ' + (i + 1), Fizz.Maker.random(900 + i * 31)]));
  crowd.forEach(([name, params], i) => { const a = i / crowd.length * Math.PI * 2, r = 6 + (i % 2) * 2.5; params = Object.assign({}, params, { idle: dances[i % dances.length] }); const list = Fizz.Maker.objects(params, { name, as: i % 3 === 0 ? 'npc' : null }); list[0].transform.position = [Math.cos(a) * r, list[0].transform.position[1], Math.sin(a) * r]; list[0].transform.rotation = [0, -a * 180 / Math.PI - 90, 0]; s.objects.push(...list); });
  const star = script(p, 'Party Star', 'global stars = 0\n\nwhen start\n    spin 90\nend\n\nwhen touch "Player"\n    stars = stars + 1\n    playSound "powerup"\n    effect "stars"\n    if stars >= 6\n        effect "confetti", Player\n        win "You found all 6 party stars!"\n    end\n    destroy\nend\n');
  [[22, 1, 4], [-20, 1, -9], [5, 1, -23], [-8, 1, 21], [18, 4.5, -18], [-23, 1, 14]].forEach((pos, i) => obj(s, 'Party Star ' + (i + 1), [M('sphere', '#ffd166', { style: 'glow' }), { type: 'Collider', isTrigger: true }, scr(star)], { position: pos, scale: [0.7, 0.7, 0.7] }));
  obj(s, 'Tower', [M('cube', '#5d6d7e'), { type: 'Collider' }], { position: [18, 2, -18], scale: [3, 4, 3] });
  for (let i = 0; i < 4; i++) obj(s, 'Step', [M('cube', '#8d99ae'), { type: 'Collider' }], { position: [14.5 - i * 0.01, 0.5 + i * 0.9, -14 - i * 1.1], scale: [1.5, 0.3, 1.2] });
  const fw = script(p, 'Fireworks', 'every 4 seconds\n    effect "explosion", (random(-12, 12), random(10, 16), random(-12, 12))\n    playSound "pop"\nend\n');
  obj(s, 'Fireworks', [scr(fw)], {});
  const pl = Fizz.Maker.objects(Fizz.Maker.normalize({ species: 'human', hair: 'afro', hairColor: '#7b2cbf', top: 'suit', topColor: '#ff4f5a', extra: 'bowtie', extraColor: '#ffd166', glasses: 'sunglasses' }), { name: 'Player', as: 'player' });
  pl[0].transform.position = [0, 1, 11]; pl[0].transform.rotation = [0, 180, 0]; s.objects.push(...pl);
  p.ui = { layouts: [{ id: U.id('ui'), name: 'HUD', scene: 'all', elements: [{ type: 'panel', x: 2, y: 2, w: 22, h: 9, bg: 'rgba(61,43,86,.75)', radius: 20 }, { type: 'text', text: '⭐ {stars} / 6 stars', x: 2, y: 2, w: 22, h: 9, size: 24, font: 'Bangers', shadow: true }, { type: 'text', text: 'Press E to chat with the guests', x: 32, y: 2, w: 36, h: 6, size: 16, shadow: true }] }] };
  p.game = theme('Baloo 2', 'Bangers', '#b38cff', '#2b1b3d', '#ffffff', 'pill', 'Party paused');
  return p;
} });
/* ---------------- Deep Dive Defusers: a 3-player co-op bomb game (one can't see, one can't hear, one can't talk) */
TP.list.push({ id: 'defusers', name: 'Deep Dive Defusers', tag: 'Co-op', blurb: 'Three friends, one bomb, a submarine. One sees only outlines but has the hands, one can\'t hear, one has the manual but can\'t talk. Talk, point and wave your way to a defused bomb. Needs 3 players online (or practise alone).', build: () => {
  const p = project('Deep Dive Defusers');
  const s = scene(p, 'Submarine', { sky: 'night', fog: false, ambient: 0.75, music: '' });
  const metal = (c) => M('cube', c, { style: 'metal', texture: 'metal' });
  obj(s, 'Floor', [metal('#3c4650'), 'Collider'], { position: [0, -0.1, 0], scale: [8, 0.2, 7] });
  obj(s, 'Ceiling', [metal('#2d343c'), 'Collider'], { position: [0, 3.1, 0], scale: [8, 0.2, 7] });
  for (const [n, x, z, sx, sz] of [['Wall Back', 0, -3.5, 8, 0.2], ['Wall Front', 0, 3.5, 8, 0.2], ['Wall Left', -4, 0, 0.2, 7], ['Wall Right', 4, 0, 0.2, 7]]) obj(s, n, [metal('#46525e'), 'Collider'], { position: [x, 1.5, z], scale: [sx, 3, sz] });
  for (const [i, x, z, ry] of [[1, -3.88, -1.4, 90], [2, -3.88, 1.4, 90], [3, 3.88, -1.4, 90], [4, 3.88, 1.4, 90]]) {
    obj(s, 'Porthole Ring ' + i, [M('torus', '#b8860b', { style: 'metal' })], { position: [x, 1.7, z], rotation: [0, ry, 0], scale: [0.7, 0.7, 0.7] });
    obj(s, 'Porthole ' + i, [M('cylinder', '#1e90ff', { style: 'glow' })], { position: [x, 1.7, z], rotation: [0, 0, 90], scale: [0.95, 0.04, 0.95] });
  }
  for (const [i, x] of [[1, -1.8], [2, 1.8]]) { obj(s, 'Ceiling Lamp ' + i, [M('sphere', '#fff1c4', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#ffd9a0', brightness: 2.2, range: 9, shadows: i === 1 }], { position: [x, 2.85, 0], scale: [0.3, 0.3, 0.3] }); }
  obj(s, 'Red Alarm Light', [M('sphere', '#ff3b30', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#ff3b30', brightness: 0.8, range: 6 }], { position: [0, 2.9, -3.2], scale: [0.25, 0.25, 0.25] });
  obj(s, 'Pipe 1', [M('cylinder', '#7a8691', { style: 'metal' })], { position: [-2.5, 2.7, -3.25], rotation: [0, 0, 90], scale: [0.12, 3, 0.12] });
  obj(s, 'Pipe 2', [M('cylinder', '#9c5a3c', { style: 'metal' })], { position: [2.2, 2.5, -3.25], rotation: [0, 0, 90], scale: [0.1, 3.5, 0.1] });
  obj(s, 'Table', [M('cube', '#5b4636', { texture: 'wood' }), 'Collider'], { position: [0, 0.45, -0.6], scale: [2.4, 0.9, 1.2] });
  // the bomb: an empty holder so its parts keep their own size
  const bomb = obj(s, 'Bomb', [Fizz.makeComponent('Bomb', { time: 240, mistakes: 2, startOn: 'game start', onDefuse: 'win', winText: 'Bomb defused! The sub is safe 🎉', loseText: '💥 BOOM! The sub is flooding…' })], { position: [0, 1.42, -0.6] });
  const child = (name, comps, t) => obj(s, name, comps, t, { parent: bomb.id });
  child('Bomb Case', [M('cube', '#3d4a2a', { style: 'toon' }), 'Collider'], { position: [0, 0, 0], scale: [1.5, 1.04, 0.28] });
  child('Timer', [M('cube', '#111111')], { position: [0, 0.38, 0.15], scale: [0.38, 0.17, 0.04] });
  for (const [i, x] of [[1, -0.62], [2, 0.62]]) child('Handle ' + i, [M('torus', '#2b2b2b', { style: 'metal' })], { position: [x, 0.56, 0], rotation: [90, 0, 0], scale: [0.25, 0.25, 0.25] });
  const mods = [['Wires', 'WiresModule', -0.45, 0.08], ['Keypad', 'KeypadModule', 0, 0.08], ['Switches', 'SwitchesModule', 0.45, 0.08], ['Slider', 'SliderModule', -0.225, -0.3], ['Braille', 'BrailleModule', 0.225, -0.3]];
  for (const [n, type, x, y] of mods) child(n + ' Module', [M('cube', '#22262b', { style: 'metal' }), Fizz.makeComponent(type, {})], { position: [x, y, 0.165], scale: [0.36, 0.36, 0.05] });
  // the manual sits on a desk; only the player who can't talk may read it (H opens it anywhere)
  obj(s, 'Desk', [M('cube', '#4a3a2c', { texture: 'wood' }), 'Collider'], { position: [2.9, 0.4, 1.8], scale: [1.2, 0.8, 1] });
  obj(s, 'Manual', [M('cube', '#b3261e'), Fizz.makeComponent('Manual', { title: 'Deep Dive Defusal Manual', roles: 'Mute', key: 'h' })], { position: [2.9, 0.84, 1.8], rotation: [0, 20, 0], scale: [0.32, 0.07, 0.42] });
  const rules = script(p, 'Hazards', '# The sea is not quiet. sharedRandom gives every player the same numbers,\n# so everyone gets the same surprise at the same moment.\nwhen message "game start"\n    wait 25\n    forever\n        n = sharedRandom(1, 3)\n        if n == 1\n            showMessage "📡 SONAR PING!", 2\n            loudNoise 3\n            shake 0.25\n        end\n        if n == 2\n            showMessage "🌊 Rough water!", 2\n            shake 0.7\n        end\n        wait sharedRandom(18, 32)\n    end\nend\n');
  obj(s, 'Game', [Fizz.makeComponent('Roles', {}), Fizz.makeComponent('Lobby', { title: 'Deep Dive Defusers', minPlayers: 3, maxPlayers: 3, roleMode: 'pick', uniqueRoles: true, startMessage: 'game start' }), Fizz.makeComponent('VoiceChat', { mode: 'push', key: 'v' }), scr(rules)], { position: [0, 0, 0] });
  const pl = Fizz.Maker.objects(Fizz.Maker.normalize({ species: 'robot', top: 'hoodie', topColor: '#ffd166' }), { name: 'Player', as: 'player' });
  pl[0].transform.position = [0, 1, 1.1]; pl[0].transform.rotation = [0, 180, 0]; s.objects.push(...pl);
  for (const c of pl[0].components) if (c.type === 'PlayerController') { c.view = 'first'; c.canCrawl = false; c.headBob = false; }
  p.multiplayer = { enabled: true, databaseURL: '', room: 'lobby', chat: true, avatar: 'kid', showPlayers: true, rate: 10 };
  p.ui = { layouts: [{ id: U.id('ui'), name: 'HUD', scene: 'all', hidden: false, elements: [
    { type: 'text', text: 'Hold V to talk · B emotes · hold X to point · G slap · E or click to use · H manual', x: 22, y: 94, w: 56, h: 5, size: 14, shadow: true }] }] };
  p.game = theme('Nunito', 'Bangers', '#ffd166', '#101a26', '#ffffff', 'pill', 'Holding breath…');
  return p;
} });
const MKP = () => Fizz.Maker.presets.slice(0, 16).map(([n, v]) => [n, Fizz.Maker.normalize(v)]);
})();
