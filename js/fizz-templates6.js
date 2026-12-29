/*!
 * Fizz Studio — starter projects, part 6: 2D phone games and the Bubble Post starter kits
 * - Tappy Bird, Slingshot Smash, Cube Dash: complete 2D games that work with touch (kit 13)
 * - Starter Kit Sandbox + mini starters: the Bubble Post systems (little people, ragdolls, super car, helicopter + helipad,
 *   cannon, explosions, main menu, plane, deliveries, sky drop) in a small world you can build on
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates;
if (!TP || !Fizz.Kit13) return;
const project = (name, id) => ({ fizz: 1, id: id || U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} });
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
const script = (p, name, code) => { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; };
const scr = sc => ({ type: 'Script', script: sc.id, vars: {} });

/* =================================================================
 * 2D phone games
 * ================================================================= */
const CHEERS = `# This script listens to the game and cheers you on.
# The game sends messages like "new best", "game over", "level won" and "level lost".
# Try changing the words, or add your own sounds!

when message "new best"
    showMessage "NEW BEST SCORE! 🏆", 2
    playSound "win", 0.6
end

when message "level won"
    showMessage "AMAZING! 🎉", 2
end

when message "level lost"
    showMessage "So close… try again!", 2
end
`;
function game2D(name, id, comp, sky, blurb, music) {
  TP.list.push({ id, name, tag: '2D · Phone', blurb, build: () => {
    const p = project(name);
    const s = scene(p, 'Game', { sky: 'color', skyColor: sky, fog: false, twoD: true, ambient: 1, music: music || 'none' });
    const cheer = script(p, 'Cheers', CHEERS);
    const obj = (n, comps, t) => { const o = Fizz.newObject(n, comps, t || {}); s.objects.push(o); return o; };
    obj('Main Camera', [{ type: 'Camera', main: true, ortho: true, size: 16, mode: 'fixed' }], { position: [0, 0, 40] });
    obj('Game', [comp, scr(cheer)], { position: [0, 0, 0] });
    p.game = { theme: { font: 'Nunito', titleFont: 'Lilita One', accent: '#ff7a1a', panel: '#2a1a40', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '⏸ Paused', key: 'p', restart: true, settings: true, saves: false }, save: { enabled: false }, mobile: { mode: 'off' } };
    return p;
  } });
}
game2D('Tappy Bird', 'tappybird', { type: 'TapFlyer' }, '#7fd3ff', 'A flappy game that really works, on phones too: tap (or click, or Space) to flap through the pipes. Best score, medals, your own bird picture. Change gravity, gap and speed in the Inspector.', 'happy');
game2D('Slingshot Smash', 'slingshot', { type: 'Slingshot' }, '#8fd8ff', 'Drag back and let go to launch Boomer at wobbly towers of wood, glass and stone. Tap in the air to go BOOM. Pop every Grumble! 4 levels, and you can draw your own levels with letters.', 'happy');
game2D('Pulse Dash', 'pulsedash', { type: 'PulseDash' }, '#14141f', 'A full rhythm-dash game: 8 ways to move (Cube, Rocket, Ball, Saucer, Wave, Robot, Spider, Swing), every orb, pad and portal, click buffering, practice mode with checkpoints, 19 ready-made levels, a level editor with share codes and a bot that checks your levels. Change your jump keys in Settings.');
game2D('Cube Dash', 'cubedash', { type: 'CubeDash' }, '#3b2fc9', 'Your cube runs by itself: tap or hold to jump over spikes, onto blocks, off jump pads and through jump rings. Attempts, progress bar, best %. Draw your own levels with letters.', 'chase');

/* 🏙 a generated city to explore */
if (Fizz.Kit19) TP.list.push({ id: 'cityexplorer', name: 'City Explorer', tag: '3D', blurb: 'A whole city that is different every time you change the seed: every building has its own design. Find the 12 stars hidden on the pavements while cars stop for you and people stroll by. Open Tools › City generator to add your own models to it.', build: () => {
  const p = project('City Explorer'), s = scene(p, 'City', { sky: 'day', fog: true, fogDistance: 480, ambient: 1.1, music: 'happy' }), obj = (n, comps, t) => { const o = Fizz.newObject(n, comps, t || {}); s.objects.push(o); return o; };
  const star = script(p, 'Star', `# A star: it jumps to a random spot on a pavement when the city is ready
when message "city ready"
    p = randomPavement()
    goTo p.x, p.y + 1.2, p.z
end

when update
    turn 0, 2, 0
end

when touch "Player"
    playSound "coin"
    broadcast "star"
    destroy
end
`), game = script(p, 'Game', `# Counts the stars
stars = 0

when message "star"
    stars = stars + 1
    showMessage "{stars} of 12 stars! ⭐", 1.5
    if stars == 12
        win "You found every star in the city!"
    end
end

# Press N for a whole new city!
when key pressed "n"
    makeCity random(1, 99999)
end
`);
  obj('Sun', [{ type: 'Light', kind: 'sun', color: '#fff4e0', brightness: 1.3, shadows: true }], { position: [0, 60, 0], rotation: [50, 35, 0] });
  obj('City', [{ type: 'CityGen', seed: 'star city', style: 'candy', size: 220 }], {});
  obj('Game', [scr(game)], {});
  obj('Player', [{ type: 'PlayerController', view: 'third', walkSpeed: 6, runSpeed: 11, jumpHeight: 1.6, cameraDistance: 6.5 }], { position: [0, 2, 0] }).tag = 'Player';
  for (let i = 0; i < 12; i++) obj('Star ' + (i + 1), [{ type: 'MeshRenderer', shape: 'star', color: '#ffd23f', style: 'toon', low: true }, { type: 'Collider', trigger: true }, scr(star)], { position: [i * 3 - 16, 40, 0], scale: [0.9, 0.9, 0.9] });
  return p;
} });

/* 🗺 ready-made city maps: nothing to win, just a big city to build your own game in */
if (Fizz.Kit19) for (const [id, name, city, set, sun, blurb] of [
  ['map_colourtown', 'City Map: Colour Town', { seed: 'c3', style: 'candy' }, { sky: 'day', music: 'happy' }, 1.3, 'The colourful town with the funfair and its big wheel, a plaza with a fountain and about a hundred different buildings.'],
  ['map_skyscraper', 'City Map: Skyscraper City', { seed: 'b2', style: 'modern', tall: 0.6 }, { sky: 'day', music: 'menu' }, 1.3, 'Tall towers downtown with old streets around them, a building site with a crane, a fire station and a huge car park.'],
  ['map_seaside', 'City Map: Seaside Town', { seed: 'a1', style: 'beach' }, { sky: 'day', music: 'happy' }, 1.4, 'A sunny town by the sea: a beach with parasols, piers and boats, palm trees, a stadium and a city farm.'],
  ['map_spooky', 'City Map: Spooky City', { seed: 'spook', style: 'spooky' }, { sky: 'night', music: 'spooky' }, 0.35, 'A dark city at night with glowing windows, crooked witch roofs and dead trees. Great for scary games.']
]) TP.list.push({ id, name, tag: '3D · Map', blurb: blurb + ' A map with a player in it, ready for your own game. Cars and people move by themselves.', build: () => {
  const p = project(name), s = scene(p, 'City', Object.assign({ fog: true, fogDistance: 480, ambient: 1.1 }, set)), obj = (n, comps, t) => { const o = Fizz.newObject(n, comps, t || {}); s.objects.push(o); return o; };
  obj('Sun', [{ type: 'Light', kind: 'sun', color: set.sky === 'night' ? '#9fb4ff' : '#fff4e0', brightness: sun, shadows: true }], { position: [0, 60, 0], rotation: [50, 35, 0] });
  obj('City', [Object.assign({ type: 'CityGen', size: 220 }, city)], {});
  obj('Player', [{ type: 'PlayerController', view: 'third', walkSpeed: 6, runSpeed: 11, jumpHeight: 1.6, cameraDistance: 6.5 }], { position: [0, 2, 0] }).tag = 'Player';
  return p;
} });

/* =================================================================
 * Starter kits: the Bubble Post systems in a small world
 * ================================================================= */
if (!Fizz.Kit12J) return;
function starter(o) {
  const p = project(o.name);
  const s = scene(p, o.name, { sky: 'day', fog: true, fogDensity: 0.004, ambient: 1.1, music: o.music || 'happy' });
  const obj = (name, comps, t, parent) => { const ob = Fizz.newObject(name, comps, t || {}); if (parent) ob.parent = parent.id; s.objects.push(ob); return ob; };
  const M = (shape, color, extra) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon', low: true }, extra || {});
  const box = (name, pos, scale, color, extra, rot) => obj(name, [M('cube', color, extra), { type: 'Collider' }], { position: pos, scale, rotation: rot || [0, 0, 0] });
  const parts = r => (name, shape, color, pos, scale, rot, extra) => obj(name, [M(shape, color, extra)], { position: pos, rotation: rot || [0, 0, 0], scale: scale || [1, 1, 1] }, r);
  const seat = (r, P, y, z, wheel) => { obj('Seat', [], { position: [0, y, z] }, r); P('Seat Cushion', 'cube', '#2d3436', [0, y - 0.1, z - 0.05], [0.7, 0.18, 0.7]); if (wheel !== false) P('Steering Wheel', 'torus', '#2d3436', [0, y + 0.55, z + 0.5], [0.42, 0.42, 0.42], [60, 0, 0]); };
  // --- the world: grass, a few roads, and the starter world helper ---
  obj('Sun', [{ type: 'Light', kind: 'sun', color: '#fff4e0', brightness: 1.3, shadows: true }], { position: [0, 60, 0], rotation: [50, 35, 0] });
  obj('Starter World', [{ type: 'StarterWorld' }], {});
  box('Ground', [0, -1, 0], [260, 2, 260], '#74cf2c', { pattern: 'grass', tiling: 30 });
  box('Road', [0, 0.02, 0], [10, 0.06, 200], '#5b5d68');
  box('Road 2', [0, 0.03, 30], [200, 0.06, 10], '#5b5d68');
  if (o.voice) obj('Voice', [{ type: 'VoiceChat', mode: 'push', key: 'v', proximity: 35, volume: 1.2 }], {});
  // --- the little courier: little person, ragdolls, grabbing, punching, (main menu), (sky drop) ---
  obj('Player', [{ type: 'PlayerController', view: 'third', walkSpeed: 6, runSpeed: 10.5, jumpHeight: 1.5, cameraDistance: 6.5, canCrawl: false }, { type: 'IsleCourier', title: o.name, start: !!o.menu, drop: !!o.drop, dropHeight: o.dropHeight || 160 }], { position: [6, 1.2, 8], rotation: [0, 180, 0], scale: [0.9, 0.8, 0.9] }).tag = 'Player';
  // --- deliveries: a depot and some places to deliver to ---
  if (o.jobs) {
    obj('Deliveries', [{ type: 'IsleJobs', pay: 1, time: 1 }, { type: 'Money', name: 'Coins', symbol: '🪙' }], {});
    const house = (name, icon, x, z, color, roof, depot) => {
      box(name + ' Building', [x, 3, z - 6], [10, 6, 8], color, { pattern: 'bricks', tiling: 0.8 });
      obj(name + ' Roof', [M('ramp', roof)], { position: [x, 7, z - 6], scale: [10.6, 2, 8.6] });
      obj(name, [{ type: 'DeliveryPlace', name, icon, depot: !!depot }], { position: [x, 0, z] });
    };
    house('Depot', '📮', -14, -4, '#f6f2ea', '#25b5a5', true);
    house('Red House', '🏠', 22, -30, '#e8323c', '#2d3436');
    house('Blue Shop', '🛒', -24, 56, '#4f86c6', '#ffd23f');
    house('Bakery', '🥖', 28, 60, '#e0a43a', '#c0392b');
    if (o.heli) { box('Tall Tower', [40, 12, -60], [12, 24, 12], '#9aa3ad'); obj('Tower Top', [{ type: 'DeliveryPlace', name: 'Tower Top', icon: '🗼' }], { position: [40, 24, -60] }); }
  }
  // --- the SUPER FAST CAR (and a normal car) ---
  const car = (name, x, z, yaw, d, body, stripe) => {
    const w = d.w || 2.2, l = d.l || 4.4, h = d.h || 0.6, wr = 0.45;
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [w, h + wr + 0.3, l], center: [0, (h + wr + 0.3) / 2, 0] }, { type: 'Vehicle', maxSpeed: d.speed, accel: d.accel, turn: 2.2, brake: 24, camDistance: 9, camHeight: 3, horn: 'airhorn', prompt: d.prompt, showSpeed: true, suspension: true }], { position: [x, 0.05, z], rotation: [0, yaw, 0] });
    const P = parts(r);
    for (const sz of [0.32, -0.32]) for (const sx of [-1, 1]) { P('Wheel', 'cylinder', '#26222e', [sx * (w / 2 + 0.05), wr, sz * l], [wr * 2, 0.42, wr * 2], [0, 0, 90]); P('Hubcap', 'cylinder', '#dfe6e9', [sx * (w / 2 + 0.27), wr, sz * l], [wr * 0.9, 0.04, wr * 0.9], [0, 0, 90], { style: 'shiny' }); }
    P('Body', 'cube', body, [0, wr + h / 2, 0], [w, h, l], null, { style: 'shiny' }); P('Nose', 'ramp', body, [0, wr + h + 0.12, 1.6], [w, 0.25, 1.2], [0, 180, 0], { style: 'shiny' });
    if (stripe) for (const sx of [-0.45, 0.45]) P('Racing Stripe', 'cube', stripe, [sx, wr + h + 0.005, 0], [0.3, 0.02, l]);
    P('Spoiler', 'cube', '#2d3436', [0, wr + h + 0.8, -2], [w + 0.3, 0.1, 0.7]); for (const sx of [-0.7, 0.7]) P('Spoiler Leg', 'cube', '#2d3436', [sx, wr + h + 0.4, -2], [0.1, 0.8, 0.1]);
    P('Windscreen', 'cube', '#bfe6ff', [0, wr + h + 0.3, 0.4], [w * 0.85, 0.55, 0.08], [-40, 0, 0], { style: 'glass', opacity: 0.45 });
    for (const sx of [-0.33, 0.33]) P('Headlight', 'sphere', '#fff6c2', [sx * w, wr + h * 0.5, l / 2 + 0.01], [0.35, 0.3, 0.12], null, { style: 'unlit' });
    seat(r, P, wr + h - 0.15, -0.3);
    return r;
  };
  if (o.car) {
    car('SUPER FAST CAR', 12, 4, 0, { speed: 62, accel: 30, prompt: 'Drive the SUPER FAST CAR ⚡' }, '#ffd32a', '#e8323c');
    car('Little Red Car', 16, 4, 0, { speed: 22, accel: 10, prompt: 'Drive' }, '#e8323c', '#ffffff');
    // a ramp to jump off
    obj('Jump Ramp', [M('ramp', '#ffd23f'), { type: 'Collider' }], { position: [0, 1.2, -50], scale: [8, 2.4, 10], rotation: [0, 0, 0] });
    obj('Big Jump Ramp', [M('ramp', '#ff5a8a'), { type: 'Collider' }], { position: [0, 3, -80], scale: [8, 6, 18], rotation: [0, 0, 0] });
  }
  // --- helicopter + helipad (on the ground and on top of a tower) ---
  const pad = (name, x, y, z) => { obj(name, [M('cylinder', '#4a4a58'), { type: 'Collider' }], { position: [x, y + 0.12, z], scale: [12, 0.25, 12] }); obj(name + ' Ring', [M('torus', '#ffd166', { style: 'unlit' })], { position: [x, y + 0.27, z], rotation: [90, 0, 0], scale: [5.4, 5.4, 0.4] }); for (const sx of [-1.6, 1.6]) obj(name + ' H', [M('cube', '#ffffff', { style: 'unlit' })], { position: [x + sx, y + 0.27, z], scale: [0.7, 0.04, 4.6] }); obj(name + ' H Bar', [M('cube', '#ffffff', { style: 'unlit' })], { position: [x, y + 0.27, z], scale: [2.6, 0.04, 0.7] }); };
  const copter = (name, x, y, z, color) => {
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2.6, 2.4, 5], center: [0, 1.4, 0] }, { type: 'IsleCopter', speed: 24, lift: 10, turn: 1.6, prompt: 'Fly the helicopter (Space up, Shift down)', horn: 'wahoo' }], { position: [x, y + 0.3, z] });
    const P = parts(r);
    P('Cockpit', 'sphere', color, [0, 1.3, 0.3], [2.4, 1.5, 3.2], null, { style: 'shiny' }); P('Bubble Window', 'sphere', '#bfe6ff', [0, 2, 0.5], [2.2, 1.8, 2.6], null, { style: 'glass', opacity: 0.3 });
    P('Tail', 'cube', color, [0, 1.7, -2.6], [0.35, 0.35, 3.4]); P('Fin', 'cube', color, [0, 2.2, -4.1], [0.12, 1, 0.7]);
    for (const sx of [-0.8, 0.8]) P('Skid', 'cube', '#333333', [sx, 0.1, 0.3], [0.15, 0.15, 3.4]);
    const rot = obj('Rotor', [M('cylinder', '#333333')], { position: [0, 3, 0.3], scale: [0.3, 0.3, 0.3] }, r);
    obj('Blade', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [26, 0.25, 1.1] }, rot); obj('Blade 2', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [1.1, 0.25, 26] }, rot);
    const tr = obj('Rotor Tail', [M('cylinder', '#333333')], { position: [0.25, 2.2, -4.2], rotation: [0, 0, 90], scale: [0.2, 0.2, 0.2] }, r); obj('Tail Blade', [M('cube', '#2d2d2d')], { position: [0, 0, 0], scale: [6, 0.3, 0.8] }, tr);
    obj('Seat', [], { position: [0, 1.45, 0.4] }, r); P('Seat Cushion', 'cube', '#2d3436', [0, 1.35, 0.35], [0.7, 0.18, 0.7]);
  };
  if (o.heli) {
    pad('Helipad', -30, 0, 10); copter('Red Helicopter', -30, 0.25, 10, '#e8323c');
    if (!o.jobs) box('Tall Tower', [40, 12, -60], [12, 24, 12], '#9aa3ad');
    pad('Tower Helipad', 40, 24, -60);
  }
  // --- cannons ---
  const cannon = (name, x, z, yaw, power) => {
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2, 2, 2], center: [0, 1, 0] }, { type: 'IsleCannon', power: power || 34, angle: 40, prompt: 'Get in the cannon' }], { position: [x, 0, z], rotation: [0, yaw, 0] });
    const P = parts(r); P('Base', 'cube', '#6d4c2f', [0, 0.5, 0], [2, 1, 2]); P('Barrel', 'cylinder', '#2d2d38', [0, 1.6, 0.4], [1.1, 2.6, 1.1], [50, 0, 0], { style: 'shiny' }); P('Ring', 'torus', '#ffd166', [0, 2.4, 1.3], [0.8, 0.8, 0.8], [-40, 0, 0]);
  };
  if (o.cannon) { cannon('Big Cannon', -8, 20, 180, 34); cannon('Huge Cannon', 20, 20, 135, 46); for (let i = 0; i < 3; i++) obj('Target Ring ' + (i + 1), [M('torus', ['#ff5a8a', '#ffd23f', '#3ddc84'][i], { style: 'unlit' })], { position: [-8, 3 + i * 0.1, -30 - i * 25], rotation: [90, 0, 0], scale: [3 + i, 3 + i, 0.5] }); }
  // --- explosions: barrels go boom when hit hard, TNT goes boom when touched ---
  if (o.boom) {
    for (const [x, z] of [[-6, -20], [-5, -21.5], [-7, -22], [24, 14], [25, 15.5]]) obj('Boom Barrel', [M('cylinder', '#e8323c', { style: 'shiny' }), { type: 'Collider' }, { type: 'Rigidbody', mass: 6 }, { type: 'Boom', when: 'hit', radius: 8, power: 16, respawn: 20 }], { position: [x, 0.65, z], scale: [0.9, 1.3, 0.9] });
    for (const [x, z] of [[-20, -30], [-18, -30], [-19, -28]]) obj('TNT', [M('cube', '#c0392b', { pattern: 'stripes' }), { type: 'Collider' }, { type: 'Rigidbody', mass: 4 }, { type: 'Boom', when: 'touch', radius: 9, power: 18, respawn: 25 }], { position: [x, 0.5, z], scale: [1, 1, 1] });
    for (let i = 0; i < 12; i++) obj('Crate', [M('cube', '#d4a056', { pattern: 'planks' }), { type: 'Collider' }, { type: 'Rigidbody', mass: 2 }], { position: [-10 + (i % 4) * 1.05, 0.5 + Math.floor(i / 4) * 1.02, -26], scale: [1, 1, 1] });
  }
  // --- bouncy pads and ramps for ragdoll fun ---
  if (o.ragdoll) {
    for (const [x, z] of [[16, -14], [22, -14]]) obj('Bouncy Pad', [M('cylinder', '#a98bff', { style: 'shiny' }), { type: 'Collider' }, { type: 'IsleBouncy', power: 22 }], { position: [x, 0.25, z], scale: [4, 0.5, 4] });
    obj('Tumble Ramp', [M('ramp', '#5cc8ff'), { type: 'Collider' }], { position: [-24, 2, -14], scale: [8, 4, 12] });
    for (let i = 0; i < 8; i++) box('Stair ' + (i + 1), [30 + i * 2, 0.5 + i * 0.5, 30], [2, 1 + i, 6], i % 2 ? '#ffd23f' : '#ff9ec8');
  }
  // --- a little plane and a runway ---
  if (o.plane) {
    box('Runway', [-60, 0.04, -20], [18, 0.08, 160], '#3d3d48');
    for (let z = -90; z < 60; z += 14) obj('Runway Line', [M('cube', '#ffffff', { style: 'unlit' })], { position: [-60, 0.1, z], scale: [0.8, 0.02, 7] });
    const r = obj('Little Plane', [{ type: 'Collider', shape: 'box', size: [9, 2.6, 7], center: [0, 1.5, 0] }, { type: 'IslePlane', speed: 55, prompt: 'Fly the plane', horn: 'airhorn' }], { position: [-60, 0.05, -90], rotation: [0, 0, 0] });
    const P = parts(r);
    P('Fuselage', 'capsule', '#ffffff', [0, 1.6, 0], [1.4, 3.4, 1.4], [90, 0, 0], { style: 'shiny' }); P('Stripe', 'capsule', '#ff5a8a', [0, 1.6, 0], [1.42, 3.2, 0.4], [90, 0, 0]);
    P('Wing', 'cube', '#ff5a8a', [0, 1.4, 0.4], [9, 0.15, 1.6]); P('Tail Wing', 'cube', '#ff5a8a', [0, 1.8, -3], [3.4, 0.12, 0.9]); P('Tail Fin', 'cube', '#ff5a8a', [0, 2.6, -3.1], [0.12, 1.6, 0.9]);
    const prop = obj('Prop', [M('cylinder', '#2d3436')], { position: [0, 1.6, 3.5], rotation: [90, 0, 0], scale: [0.3, 0.2, 0.3] }, r); obj('Prop Blade', [M('cube', '#2d3436')], { position: [0, 0, 0], scale: [10, 0.3, 1] }, prop);
    for (const sx of [-1, 1]) { P('Wheel', 'cylinder', '#2d3436', [sx * 1.2, 0.35, 0.8], [0.7, 0.3, 0.7], [0, 0, 90]); P('Strut', 'cube', '#b2bec3', [sx * 1, 0.8, 0.8], [0.1, 0.9, 0.1]); }
    P('Tail Wheel', 'cylinder', '#2d3436', [0, 0.6, -3], [0.4, 0.2, 0.4], [0, 0, 90]);
    obj('Seat', [], { position: [0, 2.15, 0.3] }, r);
  }
  // --- sky drop landing targets ---
  if (o.drop && !o.jobs) for (let i = 0; i < 3; i++) obj('Landing Target ' + (i + 1), [M('cylinder', ['#ff5a8a', '#ffffff', '#ff5a8a'][i], { style: 'unlit' })], { position: [6, 0.06 + i * 0.01, 8], scale: [12 - i * 4, 0.04, 12 - i * 4] });
  // a few trees so it feels like somewhere
  for (const [x, z] of [[-40, 40], [-46, 34], [50, 20], [56, 28], [-50, -60], [60, -20], [-34, 80], [36, 90]]) { obj('Tree Trunk', [M('cylinder', '#7a5230'), { type: 'Collider' }], { position: [x, 1.6, z], scale: [0.8, 3.2, 0.8] }); obj('Tree Top', [M('sphere', '#3c8a35')], { position: [x, 4.6, z], scale: [4.4, 3.8, 4.4] }); }
  if (o.notes) script(p, 'Read me', o.notes);
  p.multiplayer = { enabled: false };
  p.game = { theme: { font: 'Nunito', titleFont: 'Lilita One', accent: '#ff5a8a', panel: '#1b1340', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '☕ Coffee break', key: 'p', restart: true, settings: true, saves: false }, save: { enabled: false }, mobile: { mode: 'auto', look: true, run: true } };
  return p;
}
const NOTE = what => `# ${what}
# This starter uses the Bubble Post parts. Click objects to see their settings:
#   Player          -> Isle Courier: the little person (ragdolls, grabbing, punching, main menu, sky drop)
#   Starter World   -> lets the Bubble Post parts work in this small world
#   Depot & houses  -> Delivery place: where parcels go (tick "Depot" on the start)
#   Boom Barrel/TNT -> Explosive: blows up and throws things around
# Copy any object into your own game (with a Starter World object) and it just works.

when start
    showMessage "${what.replace(/"/g, '')}", 3
end
`;
const STARTERS = [
  ['starterkit', 'Starter Kit Sandbox', '🧰', { menu: true, drop: true, jobs: true, car: true, heli: true, cannon: true, boom: true, ragdoll: true, plane: true }, 'Everything from Bubble Post in one small world: little people, ragdolls, the SUPER FAST CAR, a helicopter with helipads, cannons, explosions, a main menu, a plane, deliveries and sky-diving. Build your own game on top!'],
  ['st_ragdoll', 'Starter: Ragdolls', '🤸', { ragdoll: true, boom: true }, 'Floppy little people: bouncy pads, a tumble ramp and stairs. Press R to flop, C to dive, Q to punch.'],
  ['st_supercar', 'Starter: Super car', '🏎️', { car: true }, 'The SUPER FAST CAR (and a normal car) with ramps to jump off.'],
  ['st_heli', 'Starter: Helicopter + helipad', '🚁', { heli: true }, 'A helicopter on a helipad, and a helipad on top of a tall tower. Space goes up, Shift goes down.'],
  ['st_cannon', 'Starter: Cannons', '💣', { cannon: true }, 'Get in a cannon and blast yourself through the target rings.'],
  ['st_boom', 'Starter: Explosions', '💥', { boom: true, ragdoll: true }, 'Barrels that blow up when hit, TNT that blows up when touched, chain reactions and flying crates.'],
  ['st_menu', 'Starter: Main menu', '🎮', { menu: true }, 'A main menu with Play, Customise, Settings and How to play. Press P in the game for the pause menu.'],
  ['st_plane', 'Starter: Plane', '✈️', { plane: true }, 'A little plane on a runway. Speed up, then pull up!'],
  ['st_deliver', 'Starter: Deliveries', '📦', { jobs: true }, 'A parcel depot and houses to deliver to, with a timer, condition and medals.'],
  ['st_skydrop', 'Starter: Sky drop', '🪂', { drop: true }, 'Start by jumping out of the sky. Press Space to open your umbrella (or go splat)!']
];
// Starter packs are not templates any more: the editor's "+ Add → Starter packs" drops one INTO the game you're making.
TP.packs = TP.packs || [];
for (const [id, name, icon, o, blurb] of STARTERS) TP.packs.push({ id, name: name.replace(/^Starter: /, ''), icon, blurb, build: () => starter(Object.assign({ name, notes: NOTE(icon + ' ' + name) }, o)) });
})();
