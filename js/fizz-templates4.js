/*!
 * Fizz Studio — starter projects, part 4: Bubble Post (wobbly physics deliveries in a huge city)
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates, K8 = Fizz.Kit8;
if (!TP || !K8) return;
const H = (x, z) => K8.heightAt(x, z);
TP.list.push({ id: 'bubblepost', name: 'Bubble Post', tag: 'Multiplayer', blurb: 'Wobbly bubble couriers deliver packages across a huge city with a harbour, beach, island, farm, forest, snowy mountain and desert. Cars, boats, helicopters, cannons, trampolines, police, explosions, ragdolls and online friends with voice chat.', build: build });
function build() {
  const p = { fizz: 1, id: 'bubble-post', name: 'Bubble Post', created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} };
  const s = { id: U.id('s'), name: 'City', settings: Object.assign(Fizz.defaultSceneSettings(), { sky: 'day', fog: true, fogDensity: 0.0035, ambient: 1, music: 'funky' }), objects: [] };
  p.scenes.push(s); p.startScene = s.id;
  const obj = (name, comps, t, parent) => { const o = Fizz.newObject(name, comps, t); if (parent) o.parent = parent.id; s.objects.push(o); return o; };
  const M = (shape, color, extra) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, extra || {});
  obj('Sun', [{ type: 'Light', kind: 'sun', color: '#fff1dc', brightness: 1.15, shadows: true }], { position: [0, 60, 0], rotation: [55, 35, 0] });
  obj('City', [{ type: 'CourierCity', seed: 7, traffic: 26, people: 46, police: true, props: true, map: true }], {});
  obj('Jobs', [{ type: 'CourierJobs', pay: 1, time: 1 }, { type: 'Money', name: 'Coins', symbol: '🪙' }], {});
  obj('Voice', [{ type: 'VoiceChat', mode: 'push', key: 'v', proximity: 35, volume: 1.2 }], {});
  // water you can swim in
  obj('Sea', [M('cube', '#2fa8e0', { opacity: 0.05 }), { type: 'Water', float: 1.3, drag: 1.2, swim: true, color: '#2fa8e0', see: 0.05 }], { position: [285, -6.15, 0], scale: [150, 11.7, 700] });
  obj('Duck Pond', [M('cube', '#3ab0e0'), { type: 'Water', float: 1.3, drag: 1.4, swim: true, color: '#3ab0e0', see: 0.7 }], { position: [-140, -1.65, 40], scale: [26, 2.7, 26] });
  // the player: a bubble courier with a cap and a bag
  const list = Fizz.Library.characterObjects('blob', { color: '#ffd166', name: 'Player', as: 'player' });
  const pl = list[0]; pl.transform.position = [-20, 2.2, 13]; pl.transform.rotation = [0, 180, 0];
  const pc = pl.components.find(c => c.type === 'PlayerController'); Object.assign(pc, { view: 'third', walkSpeed: 6, runSpeed: 10.5, jumpHeight: 1.5, cameraDistance: 6.5, canCrawl: false });
  pl.components.push(Fizz.makeComponent('WobblyBody', { reach: 2.3, grip: 900, climb: 1.6, wobble: 1.2, thirdPerson: true }), Fizz.makeComponent('Courier', { help: true, title: 'Bubble Post' }));
  s.objects.push(...list);
  const head = list.find(o => o.name === 'Head'), body = list.find(o => o.name === 'Body');
  const cap = obj('Cap', [M('sphere', '#ff5a8a', { style: 'shiny' })], { position: [0, 0.42, 0], scale: [0.95, 0.42, 0.95] }, head);
  obj('Cap Brim', [M('cube', '#ff5a8a')], { position: [0, -0.3, 0.55], scale: [0.8, 0.12, 0.6] }, cap);
  obj('Bag', [M('cube', '#7a4fd8')], { position: [0.35, 0, -0.42], scale: [0.5, 0.55, 0.22] }, body);
  obj('Bag Strap', [M('cube', '#7a4fd8')], { position: [0, 0.1, 0], rotation: [0, 0, 40], scale: [1.25, 0.1, 1.2] }, body);
  // drivable things
  const car = (name, x, z, yaw, o) => {
    const w = o.w || 2.2, l = o.l || 4.4, h = o.h || 1.2, y = H(x, z) + 0.05;
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [w, h + 0.6, l], center: [0, (h + 0.6) / 2 + 0.25, 0] }, { type: 'Vehicle', maxSpeed: o.speed || 18, accel: o.accel || 9, turn: o.turn || 2, brake: 24, camDistance: o.cam || 8, camHeight: 3, horn: 'beep', prompt: o.prompt || 'Drive', showSpeed: true, suspension: true }], { position: [x, y, z], rotation: [0, yaw, 0] });
    const wr = o.wheel || 0.45;
    obj('Body', [M('cube', o.color, { style: 'shiny' })], { position: [0, wr + h / 2, 0], scale: [w, h, l] }, r);
    if (o.cab !== false) obj('Cabin', [M('cube', o.cabColor || '#dff3ff', { style: 'glass', opacity: 0.85 })], { position: [0, wr + h + 0.45, o.cabZ !== undefined ? o.cabZ : -0.2], scale: [w * 0.85, 0.9, o.cabL || l * 0.5] }, r);
    if (o.box) obj('Cargo Box', [M('cube', o.boxColor || '#ffffff')], { position: [0, wr + h + 0.8, -l * 0.18], scale: [w * 0.98, 1.6, l * 0.6] }, r);
    if (o.logo) obj('Logo', [M('sphere', o.logo)], { position: [w / 2 + 0.01, wr + h + 0.8, -l * 0.18], scale: [0.05, 0.9, 0.9] }, r);
    for (const [nm, sx, sz] of [['Wheel FL', -1, 1], ['Wheel FR', 1, 1], ['Wheel BL', -1, -1], ['Wheel BR', 1, -1]]) obj(nm, [M('cylinder', '#26222e')], { position: [sx * (w / 2 + 0.02), wr, sz * l * 0.32], rotation: [0, 0, 90], scale: [wr * 2, 0.4, wr * 2] }, r);
    for (const sx of [-0.6, 0.6]) obj('Light', [M('cube', '#fff6c2', { style: 'unlit' })], { position: [sx * w / 2, wr + h * 0.6, l / 2 + 0.01], scale: [0.4, 0.22, 0.05] }, r);
    return r;
  };
  car('Bubble Van', -30, 12, 90, { color: '#ff5a8a', box: true, boxColor: '#ffd166', logo: '#ff5a8a', cab: true, cabZ: 1.3, cabL: 1.4, speed: 17, prompt: 'Drive the van' });
  car('Bubble Van 2', -9, 12, 90, { color: '#5cc8ff', box: true, boxColor: '#ffffff', logo: '#5cc8ff', cabZ: 1.3, cabL: 1.4, speed: 17, prompt: 'Drive the van' });
  car('Zoom Scooter', 2, 13, 0, { color: '#7bd389', w: 0.8, l: 1.9, h: 0.6, wheel: 0.35, cab: false, speed: 15, turn: 2.6, cam: 5.5, prompt: 'Ride the scooter' });
  car('Sports Car', 62, -2.5, 90, { color: '#e8323c', h: 0.8, speed: 30, accel: 14, prompt: 'Drive (fast!)' });
  car('Monster Truck', -100, -22, 0, { color: '#a98bff', w: 2.8, l: 4.6, h: 1.2, wheel: 1, speed: 20, cam: 10, prompt: 'Drive the monster truck' });
  car('Ice Cream Truck', 5, 60, 0, { color: '#ffd1e8', box: true, boxColor: '#ffffff', logo: '#ff8fb8', cabZ: 1.3, cabL: 1.4, speed: 14 });
  car('City Bus', -60, 2.5, 90, { color: '#ff9f43', w: 2.5, l: 9, h: 2.4, cab: false, speed: 13, cam: 12, turn: 1.4, prompt: 'Drive the bus' });
  car('Tractor', -75, 232, 0, { color: '#2ecc71', w: 1.8, l: 3, h: 1, wheel: 0.7, speed: 11, cabL: 1.2 });
  car('Dune Buggy', -250, 160, 0, { color: '#ff7a1a', w: 2, l: 3.4, h: 0.6, wheel: 0.55, speed: 24, cab: false });
  car('Snowmobile', -200, -212, 30, { color: '#2d7dff', w: 1.2, l: 2.6, h: 0.6, wheel: 0.3, speed: 20, cab: false });
  car('Golf Cart', 102, 240, 0, { color: '#ffffff', w: 1.6, l: 2.6, h: 0.7, wheel: 0.32, speed: 12, cabColor: '#c8f7c5' });
  // boats
  const boat = (name, x, z, yaw, o) => {
    const r = obj(name, [{ type: 'Boat', maxSpeed: o.speed || 20, accel: 8, turn: o.turn || 1.4, water: -0.3, prompt: o.prompt || 'Drive boat' }], { position: [x, 0.2, z], rotation: [0, yaw, 0] });
    obj('Hull', [M('cube', o.color, { style: 'shiny' })], { position: [0, 0.4, 0], scale: [o.w || 2.4, 0.9, o.l || 6] }, r);
    obj('Bow', [M('cube', o.color, { style: 'shiny' })], { position: [0, 0.4, (o.l || 6) / 2], rotation: [0, 45, 0], scale: [(o.w || 2.4) * 0.7, 0.9, (o.w || 2.4) * 0.7] }, r);
    obj('Deck', [M('cube', '#f5f0e6')], { position: [0, 0.87, 0], scale: [(o.w || 2.4) * 0.9, 0.06, (o.l || 6) * 0.95] }, r);
    if (o.cabin) obj('Wheelhouse', [M('cube', '#ffffff')], { position: [0, 1.6, -0.6], scale: [(o.w || 2.4) * 0.7, 1.4, 1.8] }, r);
    else obj('Windscreen', [M('cube', '#bfe6ff', { style: 'glass', opacity: 0.7 })], { position: [0, 1.15, 0.6], rotation: [-30, 0, 0], scale: [(o.w || 2.4) * 0.8, 0.6, 0.08] }, r);
    return r;
  };
  boat('Speedboat', 236, 26, 90, { color: '#e8323c', speed: 26 });
  boat('Jet Ski', 236, 56, 90, { color: '#ffd166', w: 1, l: 2.6, speed: 24, turn: 2 });
  boat('Fishing Boat', 232, -24, 90, { color: '#2d7dff', w: 3.2, l: 8, speed: 14, cabin: true, turn: 1 });
  // helicopters
  const copter = (name, x, z, color) => {
    const y = H(x, z);
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2.6, 2.4, 5], center: [0, 1.4, 0] }, { type: 'Copter', speed: 24, lift: 10, turn: 1.6, prompt: 'Fly the helicopter' }], { position: [x, y + 0.05, z] });
    obj('Cockpit', [M('sphere', color, { style: 'shiny' })], { position: [0, 1.5, 0.4], scale: [2.4, 2.1, 3] }, r);
    obj('Window', [M('sphere', '#bfe6ff', { style: 'glass', opacity: 0.8 })], { position: [0, 1.75, 1.3], scale: [1.8, 1.3, 1.4] }, r);
    obj('Tail', [M('cube', color)], { position: [0, 1.7, -2.6], scale: [0.35, 0.35, 3.4] }, r);
    obj('Fin', [M('cube', color)], { position: [0, 2.2, -4.1], scale: [0.12, 1, 0.7] }, r);
    for (const sx of [-0.8, 0.8]) obj('Skid', [M('cube', '#333333')], { position: [sx, 0.1, 0.3], scale: [0.15, 0.15, 3.4] }, r);
    const rot = obj('Rotor', [M('cylinder', '#333333')], { position: [0, 2.75, 0.3], scale: [0.3, 0.3, 0.3] }, r);
    obj('Blade', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [26, 0.25, 1.1] }, rot); obj('Blade 2', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [1.1, 0.25, 26] }, rot);
    const tr = obj('Rotor Tail', [M('cylinder', '#333333')], { position: [0.25, 2.2, -4.2], rotation: [0, 0, 90], scale: [0.2, 0.2, 0.2] }, r);
    obj('Tail Blade', [M('cube', '#2d2d2d')], { position: [0, 0, 0], scale: [6, 0.3, 0.8] }, tr);
  };
  copter('Helicopter', 95, 246, '#ff5a8a'); copter('Park Copter', -152, -22, '#5cc8ff');
  // cannons and trampolines
  const cannon = (name, x, z, yaw, power) => {
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2, 2, 2], center: [0, 1, 0] }, { type: 'Launcher', power: power || 34, angle: 40, prompt: 'Get in the cannon' }], { position: [x, H(x, z), z], rotation: [0, yaw, 0] });
    obj('Base', [M('cube', '#6d4c2f')], { position: [0, 0.5, 0], scale: [2, 1, 2] }, r);
    obj('Barrel', [M('cylinder', '#2d2d38', { style: 'shiny' })], { position: [0, 1.6, 0.4], rotation: [50, 0, 0], scale: [1.1, 2.6, 1.1] }, r);
    obj('Ring', [M('torus', '#ffd166')], { position: [0, 2.4, 1.3], rotation: [-40, 0, 0], scale: [0.8, 0.8, 0.8] }, r);
  };
  cannon('Pond Cannon', -110, 8, -90, 30); cannon('Beach Cannon', 172, 125, 90, 38); cannon('HQ Cannon', -38, 10, 180, 36); cannon('Mountain Cannon', -238, -250, 90, 42);
  for (const [x, z] of [[-120, -20], [-114, -26], [-126, -28], [185, 170], [-5, 40]]) obj('Trampoline', [M('cylinder', '#c58bff'), { type: 'Collider', shape: 'box' }, { type: 'Bouncy', power: 17 }], { position: [x, H(x, z) + 0.3, z], scale: [3, 0.6, 3] });
  p.multiplayer = { enabled: true, databaseURL: 'https://customrpg-b5289-default-rtdb.firebaseio.com', room: 'city', avatar: 'blob', playerName: 'Courier', chat: true, rate: 10, showPlayers: true };
  p.game = { theme: { font: 'Nunito', titleFont: 'Lilita One', accent: '#ff5a8a', panel: '#1b1340', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '☕ Coffee break', key: 'p', restart: true, settings: true, saves: false }, save: { enabled: false }, mobile: { mode: 'auto', look: true, run: true } };
  return p;
}
})();
