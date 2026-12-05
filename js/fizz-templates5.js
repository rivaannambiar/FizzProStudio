/*!
 * Fizz Studio — starter projects, part 5: Bubble Post (islands)
 * Wobbly little couriers deliver parcels around a sunny archipelago: a harbour town, a depot, an airfield,
 * a bumper-car stadium, a farm, a factory, Mount Wobble, Stunt Island (ramps and a loop), Palm Island and more.
 * Uses its own kit (fizz-kit12.js), so other games — including Bubble Post 2 — never change because of it.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates, K8 = Fizz.Kit12J, K10 = Fizz.Kit12W;
if (!TP || !K8 || !K10) return;
const H = (x, z) => Math.max(K10.heightAt(x, z), K10.deckAt ? K10.deckAt(x, z) : -1e9);
void U;
TP.list.push({ id: 'bubblepost', name: 'Bubble Post', tag: 'Multiplayer', blurb: 'Wobbly little couriers deliver parcels around a sunny island world: a harbour town, a parcel depot, an airfield, a bumper-car stadium, a farm, a factory, Mount Wobble, a big white bridge to Stunt Island (ramps and a giant loop), Palm Island, Tower Rock and a shipwreck. Ragdolls, grabbing, cars, boats, helicopters, a plane, a rocket, a hot-air balloon, cannons, a SUPER FAST CAR, a main menu with customisation, and online friends.', build: build });
function build() {
  const p = { fizz: 1, id: 'bubble-post-isles', name: 'Bubble Post', created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} };
  const s = { id: 's_isles', name: 'Bubble Isles', settings: Object.assign(Fizz.defaultSceneSettings(), { sky: 'day', fog: true, fogDensity: 0.0016, ambient: 1.1, music: 'funky' }), objects: [] };
  p.scenes.push(s); p.startScene = s.id;
  const obj = (name, comps, t, parent) => { const o = Fizz.newObject(name, comps, t); if (parent) o.parent = parent.id; s.objects.push(o); return o; };
  const M = (shape, color, extra) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon', low: true }, extra || {});
  /** add a part to a vehicle: P(name, shape, colour, [x,y,z], [sx,sy,sz], [rx,ry,rz], {style, opacity}) */
  const parts = r => (name, shape, color, pos, scale, rot, extra) => obj(name, [M(shape, color, extra)], { position: pos, rotation: rot || [0, 0, 0], scale: scale || [1, 1, 1] }, r);
  const seat = (r, P, y, z, wheel) => { obj('Seat', [], { position: [0, y, z] }, r); P('Seat Cushion', 'cube', '#2d3436', [0, y - 0.1, z - 0.05], [0.7, 0.18, 0.7]); if (wheel !== false) P('Steering Wheel', 'torus', '#2d3436', [0, y + 0.55, z + 0.5], [0.42, 0.42, 0.42], [60, 0, 0]); };
  const wheels = (P, w, l, wr, color, n) => { const zs = n === 6 ? [0.36, 0, -0.36] : [0.32, -0.32]; for (const sz of zs) for (const sx of [-1, 1]) { P('Wheel', 'cylinder', color || '#26222e', [sx * (w / 2 + 0.05), wr, sz * l], [wr * 2, 0.42, wr * 2], [0, 0, 90]); P('Hubcap', 'cylinder', '#dfe6e9', [sx * (w / 2 + 0.27), wr, sz * l], [wr * 0.9, 0.04, wr * 0.9], [0, 0, 90], { style: 'shiny' }); } };
  const lights = (P, w, y, z) => { for (const sx of [-0.33, 0.33]) P('Headlight', 'sphere', '#fff6c2', [sx * w, y, z], [0.35, 0.3, 0.12], null, { style: 'unlit' }); };
  /** something you can drive: o = { w, l, h, wheel, speed, accel, turn, cam, horn, prompt } */
  const car = (name, x, z, yaw, o, dress) => {
    const w = o.w || 2.2, l = o.l || 4.4, h = o.h || 1.2, wr = o.wheel === undefined ? 0.45 : o.wheel, y = H(x, z) + 0.05;
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [w, h + wr + 0.3, l], center: [0, (h + wr + 0.3) / 2, 0] }, { type: 'Vehicle', maxSpeed: o.speed || 18, accel: o.accel || 9, turn: o.turn || 2, brake: 24, camDistance: o.cam || 8, camHeight: 3, horn: o.horn || 'honk', prompt: o.prompt || 'Drive', showSpeed: true, suspension: true }], { position: [x, y, z], rotation: [0, yaw, 0] });
    const P = parts(r);
    if (o.wheels !== false) wheels(P, w, l, wr, o.wheelColor, o.six ? 6 : 4);
    dress(P, r, { w, l, h, wr });
    return r;
  };
  const SP = K10.SPOTS;
  /* ---------------- the world and the game ---------------- */
  obj('Sun', [{ type: 'Light', kind: 'sun', color: '#fff4e0', brightness: 1.3, shadows: true }], { position: [0, 60, 0], rotation: [50, 35, 0] });
  obj('Bubble Isles', [{ type: 'IsleWorld', seed: 11, traffic: 46, people: true, animals: true, police: true, props: true }], {});
  obj('Deliveries', [{ type: 'IsleJobs', pay: 1, time: 1 }, { type: 'Money', name: 'Coins', symbol: '🪙' }], {});
  obj('Voice', [{ type: 'VoiceChat', mode: 'push', key: 'v', proximity: 35, volume: 1.2 }], {});
  // water you can swim in (the sea, and Duck Lake in the park)
  obj('Sea', [{ type: 'Water', float: 1.3, drag: 1.2, swim: true, color: '#2fbfd6', see: 0.05 }], { position: [0, -12, 0], scale: [4000, 24, 4000] });
  obj('Duck Pond', [{ type: 'Water', float: 1.3, drag: 1.4, swim: true, color: '#3cc6d6', see: 0.05 }], { position: [K10.POND.x, K10.POND.y - 1.6, K10.POND.z], scale: [42, 3.2, 42] });
  // the player: the floppy bubble (its looks come from the wardrobe, press K in game)
  const hq = K10.PLACES[0];
  obj('Player', [{ type: 'PlayerController', view: 'third', walkSpeed: 6, runSpeed: 10.5, jumpHeight: 1.5, cameraDistance: 6.5, canCrawl: false }, { type: 'IsleCourier', title: 'Bubble Post', start: true, drop: true, dropHeight: 240 }], { position: [hq.x - 3, H(hq.x - 3, hq.z) + 1.2, hq.z], rotation: [0, 180, 0], scale: [0.9, 0.8, 0.9] }).tag = 'Player';

  /* ---------------- cars and silly things with wheels ---------------- */
  const van = (name, at, color, box) => car(name, at[0], at[1], at[2], { w: 2.3, l: 4.8, h: 1.1, speed: 18, prompt: 'Drive the Bubble Post van', horn: 'honk' }, (P, r, d) => {
    P('Body', 'cube', color, [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' });
    P('Cargo Box', 'cube', box, [0, d.wr + d.h + 0.85, -0.7], [d.w * 0.98, 1.7, d.l * 0.62]);
    P('Logo', 'sphere', color, [d.w / 2 + 0.01, d.wr + d.h + 0.9, -0.7], [0.05, 1, 1]); P('Logo 2', 'sphere', color, [-d.w / 2 - 0.01, d.wr + d.h + 0.9, -0.7], [0.05, 1, 1]);
    P('Windscreen', 'cube', '#bfe6ff', [0, d.wr + d.h + 0.45, 1.95], [d.w * 0.9, 0.8, 0.08], [-20, 0, 0], { style: 'glass', opacity: 0.45 });
    P('Parcel Antenna', 'cube', '#ffd166', [0, d.wr + d.h + 2.1, -0.7], [0.5, 0.5, 0.5], [0, 45, 0]);
    seat(r, P, d.wr + d.h, 1.1); lights(P, d.w, d.wr + d.h * 0.6, d.l / 2 + 0.01);
  });
  van('Bubble Van', SP.vans[0], '#ff5a8a', '#ffd166'); van('Bubble Van 2', SP.vans[1], '#5cc8ff', '#ffffff');
  car('Zoom Scooter', SP.scooter[0], SP.scooter[1], SP.scooter[2], { w: 0.8, l: 1.9, h: 0.5, wheel: 0.33, speed: 16, turn: 2.6, cam: 5.5, horn: 'squeak', prompt: 'Ride the scooter' }, (P, r, d) => {
    P('Body', 'capsule', '#7bd389', [0, d.wr + 0.3, 0], [0.7, 0.5, 1.6], [90, 0, 0], { style: 'shiny' }); P('Handlebar Pole', 'cylinder', '#dfe6e9', [0, 1.1, 0.75], [0.08, 1.1, 0.08], [-15, 0, 0]); P('Handlebar', 'cylinder', '#2d3436', [0, 1.6, 0.85], [0.06, 0.9, 0.06], [0, 0, 90]);
    seat(r, P, d.wr + 0.55, -0.15, false); P('Pizza Box', 'cube', '#ffcc66', [0, d.wr + 0.85, -0.75], [0.6, 0.12, 0.6]);
  });
  car('Speedy Sports Car', SP.sports[0], SP.sports[1], SP.sports[2], { h: 0.6, speed: 32, accel: 15, horn: 'airhorn', prompt: 'Drive (VERY fast!)' }, (P, r, d) => {
    P('Body', 'cube', '#e8323c', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' }); P('Nose', 'ramp', '#e8323c', [0, d.wr + d.h + 0.15, 1.5], [d.w, 0.3, 1.2], [0, 180, 0], { style: 'shiny' });
    P('Spoiler', 'cube', '#2d3436', [0, d.wr + d.h + 0.6, -2], [d.w, 0.08, 0.5]); for (const sx of [-0.7, 0.7]) P('Spoiler Leg', 'cube', '#2d3436', [sx, d.wr + d.h + 0.3, -2], [0.08, 0.6, 0.08]);
    P('Stripe', 'cube', '#ffffff', [0, d.wr + d.h + 0.005, 0], [0.4, 0.02, d.l]); P('Windscreen', 'cube', '#bfe6ff', [0, d.wr + d.h + 0.35, 0.4], [d.w * 0.85, 0.6, 0.08], [-35, 0, 0], { style: 'glass', opacity: 0.45 });
    seat(r, P, d.wr + d.h - 0.15, -0.3); lights(P, d.w, d.wr + d.h * 0.5, d.l / 2 + 0.01);
  });
  // ⚡ the SUPER FAST CAR: parked right by the depot where you start (its spot has a big glowing sign)
  const sfc = car('SUPER FAST CAR', SP.superfast[0], SP.superfast[1], SP.superfast[2], { h: 0.55, speed: 62, accel: 30, turn: 2.3, horn: 'airhorn', prompt: 'Drive the SUPER FAST CAR ⚡', cam: 9 }, (P, r, d) => {
    P('Body', 'cube', '#ffd32a', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' }); P('Nose', 'ramp', '#ffd32a', [0, d.wr + d.h + 0.12, 1.6], [d.w, 0.25, 1.2], [0, 180, 0], { style: 'shiny' });
    for (const sx of [-0.45, 0.45]) P('Racing Stripe', 'cube', '#e8323c', [sx, d.wr + d.h + 0.005, 0], [0.3, 0.02, d.l]);
    P('Lightning', 'cube', '#e8323c', [d.w / 2 + 0.01, d.wr + d.h * 0.55, 0], [0.02, 0.35, 2.4], [0, 0, 0]); P('Lightning 2', 'cube', '#e8323c', [-d.w / 2 - 0.01, d.wr + d.h * 0.55, 0], [0.02, 0.35, 2.4]);
    P('Big Spoiler', 'cube', '#2d3436', [0, d.wr + d.h + 0.8, -2], [d.w + 0.3, 0.1, 0.7]); for (const sx of [-0.7, 0.7]) P('Spoiler Leg', 'cube', '#2d3436', [sx, d.wr + d.h + 0.4, -2], [0.1, 0.8, 0.1]);
    for (const sx of [-0.5, 0.5]) { P('Exhaust', 'cylinder', '#b2bec3', [sx, d.wr + 0.25, -d.l / 2 - 0.1], [0.25, 0.4, 0.25], [90, 0, 0], { style: 'shiny' }); P('Flame', 'cone', '#ff7a1a', [sx, d.wr + 0.25, -d.l / 2 - 0.55], [0.3, 0.6, 0.3], [-90, 0, 0], { style: 'unlit' }); }
    P('Windscreen', 'cube', '#bfe6ff', [0, d.wr + d.h + 0.3, 0.4], [d.w * 0.85, 0.55, 0.08], [-40, 0, 0], { style: 'glass', opacity: 0.45 });
    P('Roof Sign', 'cube', '#e8323c', [0, d.wr + d.h + 0.75, -0.4], [1.6, 0.45, 0.12], null, { style: 'unlit' });
    seat(r, P, d.wr + d.h - 0.15, -0.3); lights(P, d.w, d.wr + d.h * 0.5, d.l / 2 + 0.01);
  });
  sfc.tags = ['superfast'];
  car('Monster Truck', SP.monster[0], SP.monster[1], SP.monster[2], { w: 3, l: 4.6, h: 1.1, wheel: 1.1, speed: 21, cam: 10, horn: 'airhorn', prompt: 'Drive the monster truck' }, (P, r, d) => {
    P('Body', 'cube', '#a98bff', [0, d.wr + 0.4 + d.h / 2, 0], [d.w * 0.8, d.h, d.l], null, { style: 'shiny' }); P('Flames', 'cone', '#ff7a1a', [d.w * 0.4 + 0.01, d.wr + 0.9, 0.3], [0.05, 1.6, 0.9], [0, 0, 0]);
    P('Roll Bar', 'torus', '#2d3436', [0, d.wr + d.h + 0.9, -0.6], [1.2, 1.2, 1.2]); seat(r, P, d.wr + 0.4 + d.h, 0.3); lights(P, d.w * 0.8, d.wr + 0.8, d.l / 2 + 0.01);
  });
  car('Ice Cream Truck', SP.icecream[0], SP.icecream[1], SP.icecream[2], { w: 2.3, l: 4.8, h: 1.1, speed: 14, horn: 'bell', prompt: 'Drive the ice cream truck' }, (P, r, d) => {
    P('Body', 'cube', '#ffd1e8', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l]); P('Back Box', 'cube', '#ffffff', [0, d.wr + d.h + 0.8, -0.6], [d.w, 1.6, 3.2]);
    P('Giant Cone', 'cone', '#e0a96d', [0, d.wr + d.h + 2.3, -0.6], [1.1, 1.6, 1.1], [180, 0, 0]); P('Giant Scoop', 'sphere', '#ff8fb8', [0, d.wr + d.h + 3.3, -0.6], [1.4, 1.2, 1.4]); P('Cherry', 'sphere', '#e8323c', [0, d.wr + d.h + 4, -0.6], [0.35, 0.35, 0.35], null, { style: 'shiny' });
    P('Serving Window', 'cube', '#2d3436', [d.w / 2 + 0.01, d.wr + d.h + 0.8, -0.6], [0.04, 0.9, 1.8]); seat(r, P, d.wr + d.h, 1.3); lights(P, d.w, d.wr + 0.6, d.l / 2 + 0.01);
  });
  car('Double-Decker Bus', SP.bus[0], SP.bus[1], SP.bus[2], { w: 2.6, l: 9, h: 1.8, speed: 13, cam: 13, turn: 1.3, horn: 'honk', prompt: 'Drive the bus (from the roof!)', six: true }, (P, r, d) => {
    P('Lower Deck', 'cube', '#ff9f43', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l]); P('Windows', 'cube', '#bfe6ff', [0, d.wr + d.h * 0.62, 0], [d.w + 0.02, 0.6, d.l * 0.9], null, { style: 'glass', opacity: 0.6 });
    P('Top Floor', 'cube', '#ff9f43', [0, d.wr + d.h + 0.2, 0], [d.w, 0.4, d.l]); for (const sx of [-1, 1]) P('Rail', 'cube', '#ffd166', [sx * d.w / 2, d.wr + d.h + 0.85, 0], [0.08, 0.08, d.l]);
    P('Sign', 'cube', '#2d3436', [0, d.wr + d.h - 0.2, d.l / 2 + 0.01], [1.8, 0.4, 0.04]); seat(r, P, d.wr + d.h + 0.4, 3.4);
    for (let i = 0; i < 3; i++) P('Bench', 'cube', '#7a4fd8', [0, d.wr + d.h + 0.6, 1 - i * 2.2], [d.w * 0.8, 0.35, 0.6]);
  });
  car('Tractor', SP.tractor[0], SP.tractor[1], SP.tractor[2], { w: 2, l: 3.2, h: 1, wheel: 0.5, speed: 11, horn: 'moo', prompt: 'Drive the tractor', wheels: false }, (P, r, d) => {
    P('Body', 'cube', '#2ecc71', [0, 1, 0.5], [1.2, 1, 2.4]); P('Chimney', 'cylinder', '#2d3436', [0.3, 2, 1.3], [0.2, 1, 0.2]);
    for (const sx of [-1, 1]) { P('Big Wheel', 'cylinder', '#2d3436', [sx * 1.05, 0.9, -0.7], [1.8, 0.6, 1.8], [0, 0, 90]); P('Big Hub', 'cylinder', '#ffd166', [sx * 1.36, 0.9, -0.7], [0.8, 0.04, 0.8], [0, 0, 90]); P('Small Wheel', 'cylinder', '#2d3436', [sx * 0.85, 0.5, 1.3], [1, 0.4, 1], [0, 0, 90]); }
    seat(r, P, 1.6, -0.6);
  });
  car('Dune Buggy', SP.buggy[0], SP.buggy[1], SP.buggy[2], { w: 2, l: 3.4, h: 0.5, wheel: 0.6, speed: 25, horn: 'wahoo', prompt: 'Drive the dune buggy' }, (P, r, d) => {
    P('Body', 'cube', '#ff7a1a', [0, d.wr + 0.3, 0], [1.6, 0.5, 3]); for (const sx of [-0.7, 0.7]) P('Roll Cage', 'cylinder', '#2d3436', [sx, d.wr + 1.3, -0.4], [0.1, 1.6, 0.1]); P('Roll Top', 'cylinder', '#2d3436', [0, d.wr + 2.1, -0.4], [0.1, 1.5, 0.1], [0, 0, 90]);
    seat(r, P, d.wr + 0.55, -0.2);
  });
  car('Snowmobile', SP.snowmobile[0], SP.snowmobile[1], SP.snowmobile[2], { w: 1.2, l: 2.6, h: 0.6, wheel: 0.2, speed: 21, horn: 'yay', prompt: 'Ride the snowmobile', wheels: false }, (P, r, d) => {
    P('Body', 'capsule', '#2d7dff', [0, 0.65, 0], [1, 0.6, 2.2], [90, 0, 0], { style: 'shiny' }); for (const sx of [-0.5, 0.5]) P('Ski', 'cube', '#dfe6e9', [sx, 0.1, 0.4], [0.25, 0.08, 2.6]); P('Track', 'cube', '#2d3436', [0, 0.25, -0.6], [0.7, 0.4, 1.4]);
    seat(r, P, 1.05, -0.4);
  });
  car('Golf Cart', SP.golfcart[0], SP.golfcart[1], SP.golfcart[2], { w: 1.6, l: 2.6, h: 0.6, wheel: 0.32, speed: 12, horn: 'ding', prompt: 'Drive the golf cart' }, (P, r, d) => {
    P('Body', 'cube', '#ffffff', [0, d.wr + 0.3, 0], [d.w, 0.6, d.l]); for (const [sx, sz] of [[-0.7, 1], [0.7, 1], [-0.7, -1], [0.7, -1]]) P('Pole', 'cylinder', '#b2bec3', [sx, d.wr + 1.3, sz], [0.06, 1.6, 0.06]);
    P('Canopy', 'cube', '#7bd389', [0, d.wr + 2.1, 0], [d.w + 0.2, 0.1, d.l + 0.2]); P('Golf Bag', 'cylinder', '#e8323c', [0, d.wr + 0.9, -1.1], [0.4, 1, 0.4], [-15, 0, 0]); seat(r, P, d.wr + 0.6, 0.2);
  });
  car('Fire Truck', SP.firetruck[0], SP.firetruck[1], SP.firetruck[2], { w: 2.5, l: 7, h: 1.3, speed: 17, cam: 11, horn: 'airhorn', prompt: 'Drive the fire truck', six: true }, (P, r, d) => {
    P('Body', 'cube', '#e8323c', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' }); P('Ladder', 'cube', '#dfe6e9', [0, d.wr + d.h + 0.4, -0.8], [0.9, 0.15, 5.5], [-6, 0, 0]);
    for (let i = 0; i < 8; i++) P('Rung', 'cube', '#b2bec3', [0, d.wr + d.h + 0.5 + i * 0.07, -3.2 + i * 0.7], [0.9, 0.08, 0.08]); P('Siren', 'sphere', '#5cc8ff', [0, d.wr + d.h + 0.2, 2.6], [0.6, 0.35, 0.4], null, { style: 'unlit' });
    P('Hose', 'torus', '#ffd166', [d.w / 2 + 0.1, d.wr + 0.7, -1.5], [0.7, 0.7, 0.7], [0, 90, 0]); seat(r, P, d.wr + d.h, 2.2); lights(P, d.w, d.wr + 0.7, d.l / 2 + 0.01);
  });
  car('Police Car (borrowed)', SP.police[0], SP.police[1], SP.police[2], { h: 0.8, speed: 26, accel: 12, horn: 'airhorn', prompt: 'Borrow the police car (naughty!)' }, (P, r, d) => {
    P('Body', 'cube', '#ffffff', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' }); P('Doors', 'cube', '#2d7dff', [0, d.wr + d.h / 2, 0], [d.w + 0.02, 0.4, 2]);
    P('Light Red', 'cube', '#ff2d2d', [-0.4, d.wr + d.h + 0.85, -0.3], [0.7, 0.25, 0.4], null, { style: 'unlit' }); P('Light Blue', 'cube', '#2d7dff', [0.4, d.wr + d.h + 0.85, -0.3], [0.7, 0.25, 0.4], null, { style: 'unlit' });
    for (const sx of [-0.8, 0.8]) P('Light Post', 'cube', '#2d3436', [sx * 0.5, d.wr + d.h + 0.4, -0.3], [0.08, 0.8, 0.08]);
    seat(r, P, d.wr + d.h - 0.1, 0.3); lights(P, d.w, d.wr + 0.5, d.l / 2 + 0.01);
  });
  car('Super Long Limo', SP.limo[0], SP.limo[1], SP.limo[2], { w: 2.2, l: 11, h: 0.9, speed: 20, cam: 13, turn: 1.2, horn: 'kazoo', prompt: 'Drive the VERY long limo', six: true }, (P, r, d) => {
    P('Body', 'cube', '#2d3436', [0, d.wr + d.h / 2, 0], [d.w, d.h, d.l], null, { style: 'shiny' }); P('Gold Stripe', 'cube', '#ffd32a', [0, d.wr + d.h * 0.7, 0], [d.w + 0.02, 0.1, d.l], null, { style: 'shiny' });
    P('Hot Tub', 'cylinder', '#5cc8ff', [0, d.wr + d.h + 0.05, -3], [1.6, 0.12, 1.6], null, { style: 'glass', opacity: 0.7 }); P('Disco Ball', 'sphere', '#dfe6e9', [0, d.wr + d.h + 1.6, -0.8], [0.5, 0.5, 0.5], null, { style: 'shiny' }); P('Disco Pole', 'cylinder', '#b2bec3', [0, d.wr + d.h + 0.7, -0.8], [0.05, 1.5, 0.05]);
    seat(r, P, d.wr + d.h, 4.2); lights(P, d.w, d.wr + 0.5, d.l / 2 + 0.01);
  });
  car('Forklift', SP.forklift[0], SP.forklift[1], SP.forklift[2], { w: 1.5, l: 2.4, h: 0.9, wheel: 0.35, speed: 9, turn: 2.4, horn: 'scratch', prompt: 'Drive the forklift' }, (P, r, d) => {
    P('Body', 'cube', '#ffd32a', [0, d.wr + 0.45, -0.2], [d.w, 0.9, 1.9]); P('Mast', 'cube', '#2d3436', [0, 1.8, 0.95], [1.1, 2.6, 0.15]); for (const sx of [-0.35, 0.35]) P('Fork', 'cube', '#636e72', [sx, 0.35, 1.6], [0.15, 0.08, 1.2]);
    P('Crate', 'cube', '#d4a056', [0, 0.85, 1.6], [1, 0.9, 1]); P('Counterweight', 'cube', '#2d3436', [0, d.wr + 0.6, -1.15], [d.w, 1.1, 0.4]); seat(r, P, d.wr + 0.9, -0.4);
  });
  car('Garbage Truck', SP.garbage[0], SP.garbage[1], SP.garbage[2], { w: 2.5, l: 6.5, h: 1.2, speed: 13, cam: 11, horn: 'fart', prompt: 'Drive the garbage truck', six: true }, (P, r, d) => {
    P('Cab', 'cube', '#27ae60', [0, d.wr + d.h / 2, 2.2], [d.w, d.h, 2]); P('Container', 'cube', '#1e8449', [0, d.wr + 1.4, -0.9], [d.w, 2.8, 4.4]); P('Smell', 'sphere', '#b8e994', [0, d.wr + 3.2, -1.8], [1.2, 0.6, 1.2], null, { opacity: 0.4 });
    P('Banana Peel', 'sphere', '#ffe066', [0.5, d.wr + 2.9, -0.4], [0.5, 0.1, 0.3]); P('Fish Bone', 'cube', '#dfe6e9', [-0.4, d.wr + 2.9, -1.4], [0.1, 0.1, 0.7]); seat(r, P, d.wr + d.h, 2);
  });
  car('Shopping Cart', SP.cart[0], SP.cart[1], SP.cart[2], { w: 1, l: 1.5, h: 0.8, wheel: 0.15, speed: 13, turn: 3, cam: 5, horn: 'squeak', prompt: 'Ride the shopping cart' }, (P, r, d) => {
    P('Basket Floor', 'cube', '#b2bec3', [0, 0.55, 0], [1, 0.05, 1.4], null, { style: 'shiny' }); for (const sx of [-0.5, 0.5]) P('Side', 'cube', '#b2bec3', [sx, 0.95, 0], [0.04, 0.8, 1.4], null, { opacity: 0.5 }); P('Back', 'cube', '#b2bec3', [0, 0.95, -0.7], [1, 0.8, 0.04], null, { opacity: 0.5 }); P('Front', 'cube', '#b2bec3', [0, 0.95, 0.7], [1, 0.8, 0.04], null, { opacity: 0.5 });
    P('Handle', 'cylinder', '#e8323c', [0, 1.45, -0.85], [0.06, 1, 0.06], [0, 0, 90]); seat(r, P, 0.6, 0, false); P('Baguette', 'capsule', '#e0a96d', [0.3, 1.2, 0.3], [0.15, 0.6, 0.15], [20, 0, 10]);
  });
  car('Bathtub Racer', SP.bathtub[0], SP.bathtub[1], SP.bathtub[2], { w: 1.4, l: 2.6, h: 0.7, wheel: 0.3, speed: 17, horn: 'quack', prompt: 'Drive the bathtub' }, (P, r, d) => {
    P('Tub', 'capsule', '#ffffff', [0, d.wr + 0.45, 0], [1.4, 0.8, 2.4], [90, 0, 0], { style: 'shiny' }); P('Bubbles', 'sphere', '#e3f6ff', [0, d.wr + 0.85, -0.4], [1.1, 0.35, 1.2], null, { opacity: 0.85 });
    P('Shower Pole', 'cylinder', '#b2bec3', [0, d.wr + 1.6, -1.1], [0.06, 2.2, 0.06], null, { style: 'shiny' }); P('Shower Head', 'cone', '#b2bec3', [0, d.wr + 2.6, -0.85], [0.35, 0.3, 0.35], [-120, 0, 0], { style: 'shiny' });
    P('Rubber Duck', 'sphere', '#ffe066', [0.4, d.wr + 1.05, 0.7], [0.35, 0.3, 0.4]); P('Duck Head', 'sphere', '#ffe066', [0.4, d.wr + 1.35, 0.85], [0.22, 0.22, 0.22]); P('Duck Beak', 'cone', '#ff7a1a', [0.4, d.wr + 1.33, 1.05], [0.1, 0.15, 0.1], [90, 0, 0]);
    seat(r, P, d.wr + 0.55, -0.2);
  });
  car('Comfy Couch', SP.couch[0], SP.couch[1], SP.couch[2], { w: 2.4, l: 1.4, h: 0.7, wheel: 0.25, speed: 12, turn: 1.8, horn: 'snore', prompt: 'Drive the couch' }, (P, r, d) => {
    P('Couch Base', 'cube', '#c0392b', [0, d.wr + 0.35, 0], [d.w, 0.6, d.l]); P('Couch Back', 'cube', '#c0392b', [0, d.wr + 0.95, -0.55], [d.w, 1, 0.35]); for (const sx of [-1, 1]) P('Arm', 'cube', '#a93226', [sx * 1.1, d.wr + 0.8, 0], [0.3, 0.6, d.l]);
    P('Cushion', 'cube', '#e74c3c', [-0.5, d.wr + 0.72, 0.1], [0.9, 0.2, 1]); P('TV Remote', 'cube', '#2d3436', [0.6, d.wr + 0.68, 0.3], [0.15, 0.05, 0.4]); P('Lamp', 'cone', '#ffd166', [1.1, d.wr + 1.7, -0.3], [0.5, 0.5, 0.5], null, { style: 'unlit' }); P('Lamp Pole', 'cylinder', '#2d3436', [1.1, d.wr + 1.2, -0.3], [0.05, 0.9, 0.05]);
    seat(r, P, d.wr + 0.68, -0.05);
  });
  car('Wheelie Bin', SP.trashcan[0], SP.trashcan[1], SP.trashcan[2], { w: 1.2, l: 1.2, h: 1.4, wheel: 0.2, speed: 11, turn: 2.6, cam: 6, horn: 'fart', prompt: 'Drive the wheelie bin (it smells)' }, (P, r, d) => {
    P('Bin', 'cube', '#27ae60', [0, 0.8, 0], [1.1, 1.3, 1.1]); P('Lid', 'cube', '#1e8449', [0, 1.75, -0.75], [1.15, 0.08, 1.15], [70, 0, 0]); P('Stinky Cloud', 'sphere', '#b8e994', [0, 2.3, 0], [0.9, 0.5, 0.9], null, { opacity: 0.35 });
    seat(r, P, 1.3, 0, false);
  });
  car('Hot Dog Car', SP.hotdog[0], SP.hotdog[1], SP.hotdog[2], { w: 1.8, l: 4.6, h: 1, wheel: 0.4, speed: 19, horn: 'kazoo', prompt: 'Drive the HOT DOG' }, (P, r, d) => {
    P('Bun', 'capsule', '#e0a96d', [0, d.wr + 0.5, 0], [1.8, 2.3, 1.2], [90, 0, 0]); P('Sausage', 'capsule', '#c0392b', [0, d.wr + 0.95, 0], [1, 2.6, 0.9], [90, 0, 0], { style: 'shiny' });
    for (let i = 0; i < 7; i++) P('Mustard', 'cube', '#ffd32a', [i % 2 ? 0.18 : -0.18, d.wr + 1.42, -1.8 + i * 0.6], [0.12, 0.06, 0.62], [0, i % 2 ? 30 : -30, 0]);
    seat(r, P, d.wr + 1.35, 0.6);
  });
  car('Giant Sneaker', SP.shoe[0], SP.shoe[1], SP.shoe[2], { w: 1.8, l: 3.6, h: 1, wheel: 0.3, speed: 16, horn: 'boing', prompt: 'Drive the giant sneaker' }, (P, r, d) => {
    P('Sole', 'cube', '#ffffff', [0, d.wr + 0.15, 0], [d.w, 0.3, d.l]); P('Toe', 'sphere', '#5cc8ff', [0, d.wr + 0.5, 1], [d.w, 0.9, 1.8]); P('Heel', 'cube', '#5cc8ff', [0, d.wr + 0.9, -0.8], [d.w, 1.5, 1.8]);
    for (let i = 0; i < 4; i++) P('Lace', 'cube', '#ffffff', [0, d.wr + 1.0 + i * 0.12, 0.2 - i * 0.25], [d.w * 0.8, 0.06, 0.08]); P('Tongue', 'cube', '#5cc8ff', [0, d.wr + 1.5, -0.1], [0.9, 0.9, 0.15], [-20, 0, 0]);
    seat(r, P, d.wr + 1.65, -0.8);
  });
  car('Turbo Lawnmower', SP.lawnmower[0], SP.lawnmower[1], SP.lawnmower[2], { w: 1.4, l: 2, h: 0.6, wheel: 0.3, speed: 13, turn: 2.6, cam: 6, horn: 'engineSputter', prompt: 'Ride the lawnmower' }, (P, r, d) => {
    P('Body', 'cube', '#27ae60', [0, d.wr + 0.3, 0.1], [d.w, 0.6, 1.8]); P('Engine', 'cube', '#2d3436', [0, d.wr + 0.75, 0.6], [0.8, 0.4, 0.6]); P('Grass Bag', 'sphere', '#7bd389', [0, d.wr + 0.6, -1.1], [1.1, 0.9, 0.8]);
    seat(r, P, d.wr + 0.65, -0.3);
  });
  car('Go-Kart', SP.gokart[0], SP.gokart[1], SP.gokart[2], { w: 1.4, l: 2.2, h: 0.3, wheel: 0.28, speed: 24, accel: 16, turn: 2.8, cam: 6, horn: 'wahoo', prompt: 'Drive the go-kart' }, (P, r, d) => {
    P('Frame', 'cube', '#ff5a8a', [0, d.wr + 0.1, 0], [1.1, 0.2, 2]); P('Bumper', 'cube', '#2d3436', [0, d.wr + 0.1, 1.1], [1.4, 0.3, 0.2]); P('Number', 'cylinder', '#ffffff', [0, d.wr + 0.35, 0.8], [0.6, 0.05, 0.6], [80, 0, 0]);
    seat(r, P, d.wr + 0.25, -0.3);
  });
  car('Toy Tank', SP.tank[0], SP.tank[1], SP.tank[2], { w: 2.8, l: 4.4, h: 1.1, wheel: 0.4, speed: 10, turn: 1.4, cam: 10, horn: 'bigboom', prompt: 'Drive the (toy) tank', wheels: false }, (P, r, d) => {
    for (const sx of [-1, 1]) P('Track', 'capsule', '#2d3436', [sx * 1.15, 0.6, 0], [0.6, 2.2, 1.1], [90, 0, 0]);
    P('Hull', 'cube', '#6ab04c', [0, 1.1, 0], [2.2, 0.9, 4]); P('Turret', 'cylinder', '#6ab04c', [0, 1.8, -0.2], [1.6, 0.6, 1.6]); P('Barrel', 'cylinder', '#4a8a32', [0, 1.8, 1.6], [0.22, 2.6, 0.22], [90, 0, 0]);
    P('Flower', 'sphere', '#ff8fb8', [0, 1.8, 2.95], [0.35, 0.35, 0.2]); seat(r, P, 2.1, -0.4);
  });
  car('Bumper Car (escaped)', SP.bumper[0], SP.bumper[1], SP.bumper[2], { w: 1.8, l: 2.4, h: 0.5, wheel: 0.15, speed: 12, turn: 3, cam: 6, horn: 'boing', prompt: 'Drive the escaped bumper car', wheels: false }, (P, r, d) => {
    P('Body', 'capsule', '#a98bff', [0, 0.45, 0], [1.8, 0.7, 2.2], [90, 0, 0], { style: 'shiny' }); P('Rubber Ring', 'torus', '#2d3436', [0, 0.35, 0], [1.25, 1.6, 0.6], [90, 0, 0]); P('Pole', 'cylinder', '#b2bec3', [0, 2, -0.8], [0.06, 3, 0.06]);
    seat(r, P, 0.6, -0.1);
  });
  car('Skateboard', SP.skateboard[0], SP.skateboard[1], SP.skateboard[2], { w: 0.6, l: 1.6, h: 0.08, wheel: 0.1, speed: 15, turn: 2.4, cam: 5, horn: 'scratch', prompt: 'Ride the skateboard' }, (P, r, d) => {
    P('Deck', 'cube', '#ff7a1a', [0, d.wr + 0.08, 0], [0.6, 0.06, 1.6]); P('Grip Tape', 'cube', '#2d3436', [0, d.wr + 0.115, 0], [0.55, 0.01, 1.4]); seat(r, P, d.wr + 0.18, 0, false);
  });
  car('Hoverboard', SP.hoverboard[0], SP.hoverboard[1], SP.hoverboard[2], { w: 0.8, l: 1.8, h: 0.1, wheel: 0.3, speed: 20, turn: 2.6, cam: 5.5, horn: 'zap', prompt: 'Ride the hoverboard', wheels: false }, (P, r, d) => {
    P('Board', 'capsule', '#ff8fb8', [0, 0.45, 0], [0.7, 0.9, 0.12], [90, 0, 0], { style: 'shiny' }); P('Glow', 'cylinder', '#5cc8ff', [0, 0.32, 0], [0.6, 0.04, 1.4], null, { style: 'unlit' }); seat(r, P, 0.55, 0, false);
  });
  car('Quad Bike', SP.quad[0], SP.quad[1], SP.quad[2], { w: 1.6, l: 2.2, h: 0.5, wheel: 0.45, speed: 22, turn: 2.4, horn: 'honk', prompt: 'Ride the quad bike' }, (P, r, d) => {
    P('Body', 'cube', '#e17055', [0, d.wr + 0.35, 0], [1.1, 0.5, 2]); P('Handlebar', 'cylinder', '#2d3436', [0, d.wr + 0.95, 0.7], [0.06, 1.1, 0.06], [0, 0, 90]); seat(r, P, d.wr + 0.6, -0.2, false);
  });
  car('Wobbly Unicycle', SP.unicycle[0], SP.unicycle[1], SP.unicycle[2], { w: 0.5, l: 0.8, h: 0.1, wheel: 0.45, speed: 9, turn: 3, cam: 5, horn: 'clown', prompt: 'Ride the unicycle (good luck)', wheels: false }, (P, r, d) => {
    P('Wheel', 'cylinder', '#2d3436', [0, 0.45, 0], [0.9, 0.12, 0.9], [0, 0, 90]); P('Pole', 'cylinder', '#e8323c', [0, 1.1, 0], [0.06, 1.2, 0.06]); seat(r, P, 1.75, 0, false);
  });

  /* ---------------- boats and silly things that float ---------------- */
  const boat = (name, x, z, yaw, o, dress) => {
    const wl = K10.waterAt ? K10.waterAt(x, z) : 0, r = obj(name, [{ type: 'IsleBoat', maxSpeed: o.speed || 20, accel: o.accel || 8, turn: o.turn || 1.4, water: wl - 0.3, prompt: o.prompt || 'Drive boat', horn: o.horn || 'honk' }], { position: [x, wl + 0.2, z], rotation: [0, yaw, 0] });
    dress(parts(r), r); return r;
  };
  const hull = (P, color, w, l) => { P('Hull', 'cube', color, [0, 0.4, 0], [w, 0.9, l], null, { style: 'shiny' }); P('Bow', 'cube', color, [0, 0.4, l / 2], [w * 0.7, 0.9, w * 0.7], [0, 45, 0], { style: 'shiny' }); P('Deck', 'cube', '#f5f0e6', [0, 0.87, 0], [w * 0.9, 0.06, l * 0.95]); };
  const BOATS = {
    speed: [{ speed: 27, prompt: 'Drive the speedboat', horn: 'airhorn' }, (P, r) => { hull(P, '#e8323c', 2.4, 6); P('Windscreen', 'cube', '#bfe6ff', [0, 1.2, 0.8], [2, 0.6, 0.08], [-30, 0, 0], { style: 'glass', opacity: 0.5 }); P('Engine', 'cube', '#2d3436', [0, 0.9, -3.1], [0.8, 0.9, 0.5]); seat(r, P, 0.95, 0); }],
    jetski: [{ speed: 25, turn: 2.2, prompt: 'Ride the jet ski', horn: 'wahoo' }, (P, r) => { P('Body', 'capsule', '#ffd166', [0, 0.4, 0], [0.9, 2.6, 0.7], [90, 0, 0], { style: 'shiny' }); P('Handlebar', 'cylinder', '#2d3436', [0, 1.2, 0.6], [0.06, 0.9, 0.06], [0, 0, 90]); seat(r, P, 0.85, -0.3, false); }],
    yacht: [{ speed: 16, turn: 0.9, prompt: 'Captain the fancy yacht', horn: 'airhorn' }, (P, r) => { hull(P, '#ffffff', 5, 14); P('Lower Cabin', 'cube', '#f5f6fa', [0, 1.8, -1], [4, 2, 6], null, { style: 'shiny' }); P('Windows', 'cube', '#2d3436', [0, 2, -1], [4.05, 0.6, 5.5]); P('Upper Deck', 'cube', '#ffffff', [0, 3, -1.5], [3.4, 0.3, 4]); P('Pool', 'cube', '#5cc8ff', [0, 0.92, -5], [2.4, 0.05, 2.4], null, { style: 'glass', opacity: 0.8 }); P('Radar', 'cylinder', '#b2bec3', [0, 3.9, -2.5], [0.12, 1.6, 0.12]); P('Gold Trim', 'cube', '#ffd32a', [0, 0.86, 0], [5.02, 0.1, 14.02], null, { style: 'shiny' }); seat(r, P, 3.15, 0.2); }],
    pirate: [{ speed: 14, turn: 0.8, prompt: 'Sail the pirate ship (arr!)', horn: 'airhorn' }, (P, r) => { hull(P, '#8b5a2b', 4.4, 12); P('Rail', 'cube', '#6d4c2f', [0, 1.3, 0], [4.4, 0.8, 12]); P('Mast', 'cylinder', '#6d4c2f', [0, 6, 0], [0.4, 10, 0.4]); P('Sail', 'cube', '#f5f0e6', [0, 7, 0.3], [5, 6, 0.1]); P('Skull', 'sphere', '#2d3436', [0, 7.5, 0.4], [1.2, 1.2, 0.1]); P('Flag', 'cube', '#2d3436', [0.8, 11.3, 0], [1.6, 1, 0.05]); P('Wheel', 'torus', '#6d4c2f', [0, 2.2, -4.2], [0.8, 0.8, 0.8]); P('Plank', 'cube', '#a0652d', [2.8, 1.2, 1], [2.4, 0.1, 0.6]); seat(r, P, 1.4, -4.8, false); }],
    paddle: [{ speed: 7, turn: 1.6, prompt: 'Pedal the swan boat', horn: 'quack' }, (P, r) => { P('Swan Body', 'sphere', '#ffffff', [0, 0.5, 0], [2, 1, 2.8]); P('Neck', 'capsule', '#ffffff', [0, 1.6, 1.1], [0.35, 1.2, 0.35], [-10, 0, 0]); P('Head', 'sphere', '#ffffff', [0, 2.5, 1.3], [0.55, 0.5, 0.65]); P('Beak', 'cone', '#ff7a1a', [0, 2.45, 1.75], [0.22, 0.4, 0.22], [90, 0, 0]); P('Eye', 'sphere', '#2d3436', [0.22, 2.6, 1.45], [0.1, 0.1, 0.1]); P('Eye 2', 'sphere', '#2d3436', [-0.22, 2.6, 1.45], [0.1, 0.1, 0.1]); seat(r, P, 0.9, -0.3, false); }],
    banana: [{ speed: 18, turn: 1.6, prompt: 'Ride the banana boat', horn: 'kazoo' }, (P, r) => { P('Banana', 'capsule', '#ffe066', [0, 0.45, 0], [1.1, 4, 1.1], [90, 0, 0], { style: 'shiny' }); P('Tip', 'sphere', '#6d4c2f', [0, 0.6, 2.4], [0.3, 0.3, 0.3]); for (let i = 0; i < 3; i++) P('Handle', 'torus', '#e8323c', [0, 1.1, 1.2 - i * 1.2], [0.3, 0.3, 0.3]); seat(r, P, 1, 1.4, false); }],
    duckboat: [{ speed: 12, turn: 1.4, prompt: 'Ride the GIANT rubber duck', horn: 'quack' }, (P, r) => { P('Duck Body', 'sphere', '#ffe066', [0, 1, 0], [3.4, 2.4, 4], null, { style: 'shiny' }); P('Duck Head', 'sphere', '#ffe066', [0, 3, 1.4], [2, 2, 2], null, { style: 'shiny' }); P('Duck Beak', 'sphere', '#ff7a1a', [0, 2.8, 2.5], [1, 0.4, 0.9]); P('Eye', 'sphere', '#2d3436', [0.55, 3.4, 2.2], [0.25, 0.3, 0.2]); P('Eye 2', 'sphere', '#2d3436', [-0.55, 3.4, 2.2], [0.25, 0.3, 0.2]); P('Tail', 'cone', '#ffe066', [0, 1.9, -2], [1, 1.4, 1], [-50, 0, 0]); seat(r, P, 2.2, -0.6, false); }]
  };
  SP.boats.forEach(([x, z, yaw, kind], i) => { const b = BOATS[kind]; boat({ speed: 'Speedboat', jetski: 'Jet Ski', yacht: 'Fancy Yacht', pirate: 'Pirate Ship', paddle: 'Swan Boat ' + (i - 3), banana: 'Banana Boat', duckboat: 'Giant Rubber Duck' }[kind], x, z, yaw, b[0], b[1]); });

  /* ---------------- things that fly ---------------- */
  const copter = (name, x, z, y, color, horn) => {
    const gy = y || H(x, z);
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2.6, 2.4, 5], center: [0, 1.4, 0] }, { type: 'IsleCopter', speed: 24, lift: 10, turn: 1.6, prompt: 'Fly the helicopter', horn: horn || 'wahoo' }], { position: [x, gy + 0.05, z] });
    const P = parts(r);
    P('Cockpit Floor', 'sphere', color, [0, 1.3, 0.3], [2.4, 1.5, 3.2], null, { style: 'shiny' }); P('Bubble Window', 'sphere', '#bfe6ff', [0, 2, 0.5], [2.2, 1.8, 2.6], null, { style: 'glass', opacity: 0.3 });
    P('Tail', 'cube', color, [0, 1.7, -2.6], [0.35, 0.35, 3.4]); P('Fin', 'cube', color, [0, 2.2, -4.1], [0.12, 1, 0.7]);
    for (const sx of [-0.8, 0.8]) P('Skid', 'cube', '#333333', [sx, 0.1, 0.3], [0.15, 0.15, 3.4]);
    const rot = obj('Rotor', [M('cylinder', '#333333')], { position: [0, 3, 0.3], scale: [0.3, 0.3, 0.3] }, r);
    obj('Blade', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [26, 0.25, 1.1] }, rot); obj('Blade 2', [M('cube', '#2d2d2d')], { position: [0, 0.5, 0], scale: [1.1, 0.25, 26] }, rot);
    const tr = obj('Rotor Tail', [M('cylinder', '#333333')], { position: [0.25, 2.2, -4.2], rotation: [0, 0, 90], scale: [0.2, 0.2, 0.2] }, r);
    obj('Tail Blade', [M('cube', '#2d2d2d')], { position: [0, 0, 0], scale: [6, 0.3, 0.8] }, tr);
    obj('Seat', [], { position: [0, 1.45, 0.4] }, r); P('Seat Cushion', 'cube', '#2d3436', [0, 1.35, 0.35], [0.7, 0.18, 0.7]); P('Joystick', 'cylinder', '#2d3436', [0, 1.75, 0.95], [0.08, 0.6, 0.08], [30, 0, 0]);
    return r;
  };
  const cc = ['#ff5a8a', '#5cc8ff', '#ffd166', '#7bd389'];
  const cc2 = ['#e8323c', '#5cc8ff', '#ffd166', '#7bd389']; SP.copters.forEach(([x, z, y], i) => copter(['Depot Helicopter', 'Airfield Helicopter', 'Tower Rock Chopper', 'Stunt Chopper'][i] || 'Helicopter', x, z, y, cc2[i % cc2.length])); void cc;
  SP.planes.forEach(([x, z, yaw], i) => {
    const y = H(x, z);
    const r = obj(i ? 'Little Plane ' + (i + 1) : 'Little Plane', [{ type: 'Collider', shape: 'box', size: [9, 2.6, 7], center: [0, 1.5, 0] }, { type: 'IslePlane', speed: 55, prompt: 'Fly the plane', horn: 'airhorn' }], { position: [x, y + 0.05, z], rotation: [0, yaw, 0] });
    const P = parts(r);
    P('Fuselage', 'capsule', '#ffffff', [0, 1.6, 0], [1.4, 3.4, 1.4], [90, 0, 0], { style: 'shiny' }); P('Stripe', 'capsule', '#ff5a8a', [0, 1.6, 0], [1.42, 3.2, 0.4], [90, 0, 0]);
    P('Wing', 'cube', '#ff5a8a', [0, 1.4, 0.4], [9, 0.15, 1.6]); P('Tail Wing', 'cube', '#ff5a8a', [0, 1.8, -3], [3.4, 0.12, 0.9]); P('Tail Fin', 'cube', '#ff5a8a', [0, 2.6, -3.1], [0.12, 1.6, 0.9]);
    const prop = obj('Prop', [M('cylinder', '#2d3436')], { position: [0, 1.6, 3.5], rotation: [90, 0, 0], scale: [0.3, 0.2, 0.3] }, r); obj('Prop Blade', [M('cube', '#2d3436')], { position: [0, 0, 0], scale: [10, 0.3, 1] }, prop);
    for (const sx of [-1, 1]) { P('Wheel', 'cylinder', '#2d3436', [sx * 1.2, 0.35, 0.8], [0.7, 0.3, 0.7], [0, 0, 90]); P('Strut', 'cube', '#b2bec3', [sx * 1, 0.8, 0.8], [0.1, 0.9, 0.1]); }
    P('Tail Wheel', 'cylinder', '#2d3436', [0, 0.6, -3], [0.4, 0.2, 0.4], [0, 0, 90]);
    obj('Seat', [], { position: [0, 2.15, 0.3] }, r); P('Windscreen', 'cube', '#bfe6ff', [0, 2.6, 1.1], [1.2, 0.6, 0.08], [-30, 0, 0], { style: 'glass', opacity: 0.4 });
  });
  { const [x, z] = SP.rocket, y = H(x, z) + 2;
    const r = obj('Big Red Rocket', [{ type: 'Collider', shape: 'box', size: [4, 16, 4], center: [0, 8, 0] }, { type: 'IsleRocket', prompt: 'Board the rocket', height: 420 }], { position: [x, y + 0.05, z] });
    const P = parts(r);
    P('Rocket Body', 'cylinder', '#ffffff', [0, 7, 0], [3, 11, 3], null, { style: 'shiny' }); P('Nose Cone', 'cone', '#e8323c', [0, 14.5, 0], [3, 4, 3], null, { style: 'shiny' });
    for (let i = 0; i < 4; i++) { const a = i * 90; P('Fin', 'cube', '#e8323c', [Math.sin(a * Math.PI / 180) * 1.9, 2, Math.cos(a * Math.PI / 180) * 1.9], [0.2, 4, 1.8], [0, a, 0], { style: 'shiny' }); }
    P('Window', 'cylinder', '#5cc8ff', [0, 11, 1.5], [1.4, 0.1, 1.4], [90, 0, 0], { style: 'shiny' }); P('Engine Bell', 'cone', '#636e72', [0, 0.8, 0], [2.4, 1.6, 2.4], null, { style: 'shiny' });
    P('Sticker', 'cube', '#ffd166', [0, 6, 1.52], [1.8, 1.8, 0.02]); obj('Seat', [], { position: [0, 10.6, 1.9] }, r);  }
  { const [x, z] = SP.balloon, y = H(x, z);
    const r = obj('Hot-Air Balloon', [{ type: 'Collider', shape: 'box', size: [2, 1.4, 2], center: [0, 0.7, 0] }, { type: 'IsleBalloon', prompt: 'Climb into the balloon basket' }], { position: [x, y + 0.05, z] });
    const P = parts(r);
    P('Basket', 'cube', '#a0652d', [0, 0.6, 0], [2, 1.2, 2]); P('Balloon', 'sphere', '#ff5a8a', [0, 7.5, 0], [7, 8, 7]);
    for (let i = 0; i < 4; i++) P('Stripe', 'torus', ['#ffd166', '#5cc8ff', '#7bd389', '#ffffff'][i], [0, 5.5 + i * 1.4, 0], [3.5 - Math.abs(i - 1.2) * 0.4, 3.5 - Math.abs(i - 1.2) * 0.4, 0.5], [90, 0, 0]);
    for (const [sx, sz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) P('Rope', 'cylinder', '#6d4c2f', [sx * 1.1, 2.6, sz * 1.1], [0.04, 3, 0.04], [sz * 12, 0, -sx * 12]);
    P('Burner', 'cylinder', '#636e72', [0, 2.2, 0], [0.4, 0.4, 0.4]); obj('Seat', [], { position: [0, 0.45, 0] }, r); }

  /* ---------------- cannons ---------------- */
  const cannon = (name, x, z, yaw, power) => {
    const r = obj(name, [{ type: 'Collider', shape: 'box', size: [2, 2, 2], center: [0, 1, 0] }, { type: 'IsleCannon', power: power || 34, angle: 40, prompt: 'Get in the cannon' }], { position: [x, H(x, z), z], rotation: [0, yaw, 0] });
    const P = parts(r);
    P('Base', 'cube', '#6d4c2f', [0, 0.5, 0], [2, 1, 2]); P('Barrel', 'cylinder', '#2d2d38', [0, 1.6, 0.4], [1.1, 2.6, 1.1], [50, 0, 0], { style: 'shiny' }); P('Ring', 'torus', '#ffd166', [0, 2.4, 1.3], [0.8, 0.8, 0.8], [-40, 0, 0]);
  };
  SP.cannons.forEach(([x, z, yaw, power], i) => cannon(['Depot Cannon', 'Harbour Cannon', 'Stunt Cannon', 'Airfield Cannon', 'Summit Cannon', 'Palm Cannon'][i] || 'Cannon', x, z, yaw, power));

  /* ---------------- online ---------------- */
  p.multiplayer = { enabled: true, databaseURL: 'https://customrpg-b5289-default-rtdb.firebaseio.com', room: 'isles', gameKey: 'bubble-post-isles', avatar: 'blob', playerName: 'Courier', chat: true, rate: 10, showPlayers: true };
  p.game = { theme: { font: 'Nunito', titleFont: 'Lilita One', accent: '#ff5a8a', panel: '#1b1340', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '☕ Coffee break', key: 'p', restart: false, settings: true, saves: false }, save: { enabled: false }, mobile: { mode: 'auto', look: true, run: true } };
  return p;
}
})();
