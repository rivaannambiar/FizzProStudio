/*!
 * Fizz Studio — gameplay kit, part 8: wobbly deliveries
 * A big low-poly city with districts (downtown, suburbs, harbour, beach, island, park, farm,
 * forest, snowy mountain, desert, airfield, industry), traffic, people, police and a wanted level,
 * delivery jobs with packages that break, float away or explode, floppy ragdoll couriers who can
 * grab and pull each other, boats, helicopters, cannons, trampolines, explosive barrels and a minimap.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit8Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit8 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const S = rt => rt.k8 || (rt.k8 = { heat: 0, police: [], fl: null, job: null, offers: [], props: [], barrels: [], peds: [], cars: [], wp: null, pulled: 0, stats: { done: 0, broke: 0, boom: 0 } });
  const myId = rt => rt.net ? rt.net.id : 'me';
  const audio = () => Fizz.Audio.ensure();
  const play = (n, v) => Fizz.Audio.play(n, v);
  const ppos = rt => rt.player && !rt.player.destroyed ? rt.player.node.getWorldPosition(new (T().Vector3)()) : new (T().Vector3)();
  const save = (k, v) => { try { localStorage.setItem('fizz:k8:' + k, JSON.stringify(v)); } catch (e) { /* */ } };
  const load = (k, d) => { try { const v = localStorage.getItem('fizz:k8:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };

  /* ---------------- music: a funky delivery groove */
  Fizz.Audio.songs.funky = { bpm: 116, wave: 'square', bassWave: 'triangle',
    melody: [72, 0, 0, 75, 0, 77, 0, 72, 0, 0, 70, 0, 72, 0, 0, 0, 72, 0, 0, 75, 0, 77, 0, 79, 0, 77, 75, 0, 72, 0, 0, 0, 77, 0, 0, 79, 0, 82, 0, 79, 0, 77, 0, 75, 77, 0, 0, 0, 72, 0, 75, 0, 72, 0, 70, 0, 67, 0, 70, 0, 72, 0, 0, 0],
    bass: [36, 0, 48, 0, 36, 0, 46, 48, 36, 0, 48, 0, 34, 0, 46, 0, 41, 0, 53, 0, 41, 0, 51, 53, 43, 0, 55, 0, 43, 0, 46, 48] };

  const CSS = `
.k8-hud{position:absolute;left:14px;top:14px;z-index:40;width:270px;background:#1b1340dd;color:#fff;border-radius:16px;padding:10px 14px;font:700 14px Nunito,sans-serif;box-shadow:0 6px 0 #0006;pointer-events:none}
.k8-hud b{font:400 20px "Lilita One",Nunito,sans-serif;display:block}.k8-hud .bar{height:8px;border-radius:5px;background:#ffffff33;margin-top:6px;overflow:hidden}.k8-hud .bar i{display:block;height:100%;background:#7bd389}
.k8-top{position:absolute;right:14px;top:70px;z-index:40;display:flex;gap:8px;align-items:center;pointer-events:none;font:400 22px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 3px 0 #0007}
.k8-top .pill{background:#1b1340dd;border-radius:14px;padding:6px 12px}.k8-stars{letter-spacing:2px}.k8-stars.on{animation:k8f .5s infinite}
@keyframes k8f{50%{color:#5cc8ff}}
.k8-map{position:absolute;right:14px;bottom:14px;z-index:40;width:190px;height:190px;border-radius:50%;border:5px solid #fff;box-shadow:0 6px 0 #0006;overflow:hidden;background:#3a8;pointer-events:none}
.k8-big{position:absolute;inset:0;z-index:90;background:#0b0820ee;display:grid;place-items:center;pointer-events:auto}
.k8-big canvas{width:min(86vh,92vw);height:min(86vh,92vw);border-radius:18px;border:6px solid #fff;cursor:crosshair}
.k8-big p{position:absolute;bottom:14px;color:#fff;font:700 15px Nunito,sans-serif;margin:0}
.k8-jobs{position:absolute;inset:0;z-index:90;display:grid;place-items:center;background:#0008;pointer-events:auto}
.k8-jobs .card{width:min(620px,94vw);max-height:92%;overflow:auto;background:#fff8ec;border-radius:22px;padding:18px 22px;box-shadow:0 10px 0 #0005;font:700 15px Nunito,sans-serif;color:#2a1a40}
.k8-jobs h2{margin:0 0 8px;font:400 34px "Lilita One",Nunito,sans-serif;color:#ff5a8a}
.k8-jobs .j{display:flex;gap:12px;align-items:center;padding:10px 12px;margin:7px 0;border-radius:14px;background:#fff;border:3px solid #2a1a40;cursor:pointer}.k8-jobs .j:hover{background:#ffe8a8}
.k8-jobs .j i{font-style:normal;font-size:34px}.k8-jobs .j div{flex:1}.k8-jobs .j small{display:block;color:#7a6a90}.k8-jobs .j em{font:400 22px "Lilita One",Nunito,sans-serif;font-style:normal;color:#1f9e5a}
.k8-jobs .row{display:flex;gap:10px;justify-content:flex-end;margin-top:8px}.k8-jobs button{height:42px;padding:0 18px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:800 15px Nunito,sans-serif;cursor:pointer}
.k8-banner{position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:60;font:400 52px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 5px 0 #0008,0 0 30px #ff5a8a;pointer-events:none;white-space:nowrap;animation:k8pop .35s}
@keyframes k8pop{from{transform:translateX(-50%) scale(.3)}to{transform:translateX(-50%) scale(1)}}
.k8-help{position:absolute;inset:0;z-index:95;display:grid;place-items:center;background:#0009;pointer-events:auto}
.k8-help .card{width:min(680px,94vw);max-height:94%;overflow:auto;background:#fff8ec;border-radius:22px;padding:20px 26px;font:700 15px Nunito,sans-serif;color:#2a1a40;box-shadow:0 10px 0 #0005}
.k8-help h1{margin:0;font:400 44px "Lilita One",Nunito,sans-serif;color:#ff5a8a}.k8-help .g{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:12px 0}
.k8-help kbd{display:inline-block;min-width:22px;padding:1px 7px;border-radius:7px;background:#2a1a40;color:#fff;font:800 13px Nunito,sans-serif;text-align:center;margin-right:6px}
.k8-help button{height:48px;padding:0 26px;border-radius:14px;border:3px solid #2a1a40;background:#7bd389;font:900 18px Nunito,sans-serif;cursor:pointer}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function banner(rt, text, secs) { const b = mk('div', 'k8-banner', text); rt.kit.ui.appendChild(b); setTimeout(() => b.remove(), (secs || 2) * 1000); }
  const toast = (rt, t, s) => { if (Fizz.Kit5 && Fizz.Kit5.toast) Fizz.Kit5.toast(rt, t, s || 2.5); else banner(rt, t, s); };

  /* =====================================================================
   * THE CITY: one fixed layout (so starters can place things), details from the seed
   * ===================================================================== */
  const SEA = -0.3, HALF = 320;
  function hash(x, z, s) { let h = Math.imul((x | 0) * 374761393 + (z | 0) * 668265263 + (s | 0) * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // roads: [x1, z1, x2, z2]
  const ROADS = [];
  for (const v of [-80, -40, 0, 40, 80]) { ROADS.push([v, -90, v, 90], [-90, v, 90, v]); }
  ROADS.push([0, -90, 0, -300], [0, 90, 0, 300], [-90, 0, -300, 0], [90, 0, 205, 0], [-260, -160, 150, -160], [-280, 160, 200, 160], [-160, -280, -160, 280], [140, -200, 140, 300],
    [-160, -120, 140, -120], [-160, -200, 140, -200], [-90, 80, -160, 80], [-90, -80, -160, -80], [90, -80, 140, -80], [90, 80, 140, 80],
    [-160, -200, -200, -230], [-200, -230, -235, -240], [-235, -240, -250, -260], [-280, 160, -280, 260], [140, 250, 60, 250]);
  let PLACES = [
    { name: 'Bubble Post HQ', icon: '📮', x: -20, z: 13, area: 'HQ' }, { name: 'Sprinkle Bakery', icon: '🧁', x: 58, z: -47, area: 'Downtown' }, { name: 'Gumball Arcade', icon: '🕹️', x: -58, z: -33, area: 'Downtown' },
    { name: 'Town Hall', icon: '🏛️', x: 22, z: -22, area: 'Downtown' }, { name: 'Pizza Palace', icon: '🍕', x: 47, z: 58, area: 'Downtown' }, { name: 'Wobble Hospital', icon: '🏥', x: -60, z: 62, area: 'Downtown' },
    { name: '3 Jellybean Lane', icon: '🏠', x: -66, z: -126, area: 'Suburbs' }, { name: '12 Marshmallow Road', icon: '🏡', x: 70, z: -166, area: 'Suburbs' }, { name: 'Lollipop School', icon: '🏫', x: -20, z: -206, area: 'Suburbs' },
    { name: 'Fishy Wharf', icon: '🐟', x: 175, z: -8, area: 'Harbour' }, { name: 'Container Yard', icon: '🏗️', x: 170, z: -60, area: 'Harbour' }, { name: 'Pier Fun Fair', icon: '🎡', x: 196, z: 40, area: 'Harbour' },
    { name: 'Sunny Beach Hut', icon: '🏖️', x: 182, z: 140, area: 'Beach' }, { name: 'Lighthouse Island', icon: '🗼', x: 268, z: 181, area: 'Island' },
    { name: 'Rocket Factory', icon: '🚀', x: 30, z: 133, area: 'Industry' }, { name: 'Junk Yard', icon: '♻️', x: -50, z: 140, area: 'Industry' },
    { name: 'Moo Moo Farm', icon: '🐄', x: -60, z: 240, area: 'Farm' }, { name: 'Windmill Hill', icon: '🌾', x: 20, z: 280, area: 'Farm' },
    { name: 'Airfield Hangar', icon: '✈️', x: 110, z: 262, area: 'Airfield' }, { name: 'Duck Pond Park', icon: '🦆', x: -120, z: 20, area: 'Park' }, { name: 'Skate Park', icon: '🛹', x: -120, z: -50, area: 'Park' },
    { name: 'Treetop Cabin', icon: '🌲', x: -246, z: 35, area: 'Forest' }, { name: 'Snowcap Ski Lodge', icon: '⛷️', x: -205, z: -220, area: 'Mountain' }, { name: 'Peak Observatory', icon: '🔭', x: -241, z: -253, area: 'Mountain' },
    { name: 'Cactus Gas Station', icon: '⛽', x: -265, z: 175, area: 'Desert' }, { name: 'Canyon Ranch', icon: '🤠', x: -290, z: 255, area: 'Desert' }];
  for (const p of PLACES) if (p.area === 'Downtown' || p.area === 'Suburbs') { let best = null; for (const r of ROADS) { const d = distSeg(p.x, p.z, r); if (!best || d[0] < best[0]) best = d; } const dx = p.x - best[1], dz = p.z - best[2], l = Math.hypot(dx, dz) || 1; p.x = best[1] + dx / l * 7; p.z = best[2] + dz / l * 7; }
  K8.PLACES = PLACES; K8.ROADS = ROADS;
  /** another world (like Bubble World) can supply its own addresses and ground */
  const PLACES0 = PLACES;
  K8.setPlaces = list => { PLACES = list || PLACES0; K8.PLACES = PLACES; };
  K8.boomHooks = [];
  function distSeg(px, pz, r) { const [x1, z1, x2, z2] = r, dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; const t = clamp(((px - x1) * dx + (pz - z1) * dz) / l2, 0, 1); return [Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)), x1 + dx * t, z1 + dz * t]; }
  function natural(x, z) {
    let h = 0;
    const west = sstep(-160, -230, x); h += west * (3 + 9 * vnoise(x * 0.025, z * 0.025, 3));
    const dm = Math.hypot(x + 255, z + 262); h += Math.max(0, 52 - dm * 0.55) * sstep(-150, -200, x);
    if (x < -180 && z > 120) { const m = vnoise(x * 0.03, z * 0.03, 9); h = Math.max(h * 0.3, m > 0.62 ? 14 : m > 0.5 ? 7 : 0.8); }
    if (z > 200 && x > -180 && x < 60) h += 1.6 * Math.sin(x * 0.05) * Math.sin(z * 0.07) + 1.6;
    if (x > -200 && x < 130 && z > -210 && z < 200) h *= 0.1;
    const dp = Math.hypot(x + 140, z - 40); if (dp < 22) h = Math.min(h, lerp(-2.5, 0, sstep(10, 22, dp)));
    const sea = sstep(200, 232, x); h = lerp(h, -8, sea);
    if (z > 100 && z < 210 && x > 150) h = Math.min(h, lerp(0.6, -8, sstep(170, 232, x)));
    const di = Math.hypot(x - 275, z - 190); if (di < 40) h = Math.max(h, lerp(4, -8, sstep(18, 40, di)));
    return h;
  }
  const ROAD_W = 9;
  function heightAt(x, z) {
    if (K8.heightOverride) return K8.heightOverride(x, z);
    let best = 1e9, bx = 0, bz = 0;
    for (const r of ROADS) { const d = distSeg(x, z, r); if (d[0] < best) { best = d[0]; bx = d[1]; bz = d[2]; } }
    const n = natural(x, z); if (best > 18) return n;
    const rh = Math.max(natural(bx, bz), 0.05);
    return lerp(rh, n, sstep(ROAD_W * 0.6, 18, best));
  }
  function biomeColor(x, z, h) {
    if (h < SEA - 0.2) return '#e8d39a';
    if (x < -180 && z > 120) return h > 6 ? '#d9824f' : '#f0c27b';
    if (x > 150 && z > 100 && x < 240) return '#f5dfa0';
    if (h > 20) return '#f4f7ff'; if (h > 13) return '#b9c4cf';
    if (x < -195) return '#4f9e52';
    if (z > 200 && x > -180 && x < 60) return ((Math.floor(x / 26) + Math.floor(z / 22)) & 1) ? '#c9d65a' : '#8fc95a';
    if (x > 60 && z > 210) return '#9bb87a';
    if (z > 95 && z < 200 && x > -95 && x < 100) return '#a7a39b';
    if (x > 95 && x < 205 && z < 100) return '#b8b2a8';
    if (Math.abs(x) < 95 && Math.abs(z) < 95) return '#c9c3d6';
    return '#7cc65e';
  }

  /* ---------- geometry helpers: merge many boxes into one mesh with vertex colours */
  function Merger() { const pos = [], nor = [], col = [], uv = []; const THREE = T(); const tmp = new THREE.Color();
    return { add(geo, m, color, uvScale) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; tmp.set(color);
        for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(tmp.r, tmp.g, tmp.b); if (uvScale && u) { const f = Math.floor(i / 6); const s = uvScale[f] || [0, 0]; uv.push(s[0] ? u.getX(i) * s[0] : 0.02, s[1] ? u.getY(i) * s[1] : 0.02); } else uv.push(0.02, 0.02); } g.dispose(); },
      mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; },
      get empty() { return !pos.length; } }; }
  function M4(x, y, z, sx, sy, sz, ry, rx, rz) { const THREE = T(); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(sx, sy, sz)); }
  function windowTex(house) {
    const THREE = T(), c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    if (house) { g.fillStyle = '#3d5a80'; g.fillRect(18, 18, 28, 26); g.fillStyle = '#ffffff'; g.fillRect(31, 18, 2, 26); g.fillRect(18, 30, 28, 2); }
    else { g.fillStyle = '#2b4c7e'; g.fillRect(10, 12, 44, 34); g.fillStyle = '#7fb6ff'; g.fillRect(12, 14, 14, 14); g.fillStyle = '#ffffff22'; g.fillRect(36, 14, 16, 30); g.fillStyle = '#dcdcdc'; g.fillRect(0, 52, 64, 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
  }
  const PASTEL = ['#ff8fb8', '#ffd166', '#7ed6df', '#a29bfe', '#7bd389', '#ffb38a', '#74b9ff', '#fd79a8', '#fdcb6e', '#55efc4', '#e17055', '#81ecec'];

  K.def('CourierCity', {
    label: 'Courier City (big world)', cat: 'World', icon: '🏙️', color: '#ff8fb8',
    desc: 'A huge colourful low-poly city with downtown, suburbs, harbour, beach, island, park, farm, forest, snowy mountain, desert and an airfield. Adds traffic, wandering people, police that chase you when you cause chaos, explosive barrels, physics props and a minimap (M for the big map).',
    defaults: { seed: 7, traffic: 26, people: 46, police: true, props: true, map: true },
    fields: [{ k: 'seed', label: 'Seed (colours and details)', type: 'number' }, { k: 'traffic', label: 'Cars driving around', type: 'number', step: 1, min: 0 }, { k: 'people', label: 'People walking around', type: 'number', step: 1, min: 0 },
      { k: 'police', label: 'Police', type: 'bool', text: 'Chase you when you cause chaos' }, { k: 'props', label: 'Props', type: 'bool', text: 'Crates, cones, balls and explosive barrels' }, { k: 'map', label: 'Minimap', type: 'bool', text: 'Show the minimap (M = big map)' }],
    init(rt, o, c, st) { css(); const s = S(rt); s.city = st; st.c = c; buildCity(rt, st, c); },
    update(rt, o, c, st, dt) { cityTick(rt, st, dt); },
    always: true,
    dispose(rt, o, c, st) { for (const x of st.made || []) rt.scene.remove(x); for (const b of st.bodies || []) { try { rt.world.removeBody(b); } catch (e) { /* */ } } if (st.mapEl) st.mapEl.remove(); if (st.topEl) st.topEl.remove(); stopAmb(st); }
  });
  K8.heightAt = heightAt;

  function buildCity(rt, st, c) {
    const THREE = T(), CANNON = C(), R = rng((+c.seed || 7) * 9973);
    st.made = []; st.bodies = []; st.anim = [];
    const add = m => { rt.scene.add(m); st.made.push(m); return m; };
    const box = (x, y, z, sx, sy, sz, ry) => { const b = new CANNON.Body({ mass: 0 }); b.addShape(new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2))); b.position.set(x, y, z); if (ry) b.quaternion.setFromEuler(0, ry, 0); rt.world.addBody(b); st.bodies.push(b); return b; };
    st.box = box;
    // ground: a heightfield you can drive and walk on
    const ES = 4, N = HALF * 2 / ES + 1, data = [];
    for (let i = 0; i < N; i++) { const row = []; for (let j = 0; j < N; j++) row.push(heightAt(-HALF + i * ES, HALF - j * ES)); data.push(row); }
    const hb = new CANNON.Body({ mass: 0 }); hb.addShape(new CANNON.Heightfield(data, { elementSize: ES })); hb.position.set(-HALF, 0, HALF); hb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); rt.world.addBody(hb); st.bodies.push(hb);
    const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, N - 1, N - 1).toNonIndexed(); geo.rotateX(-Math.PI / 2);
    const P = geo.attributes.position, cols = new Float32Array(P.count * 3), cc = new THREE.Color();
    for (let i = 0; i < P.count; i += 3) { let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { const x = P.getX(i + k), z = P.getZ(i + k), gi = Math.round((x + HALF) / ES), gj = Math.round((HALF - z) / ES); P.setY(i + k, data[gi][gj]); cx += x; cz += z; } cx /= 3; cz /= 3; cc.set(biomeColor(cx, cz, heightAt(cx, cz))); cc.offsetHSL(0, 0, (hash(cx, cz, 5) - 0.5) * 0.05); for (let k = 0; k < 3; k++) cols.set([cc.r, cc.g, cc.b], (i + k) * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); ground.receiveShadow = true;
    // the sea (looks only; the swimming water is a Water object in the scene)
    const sea = add(new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1), new THREE.MeshPhongMaterial({ color: '#2fa8e0', transparent: true, opacity: 0.82, shininess: 90 }))); sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA - 0.02, 0); st.sea = sea;
    // roads with dashed lines
    const roads = Merger(), lines = Merger(), unit = new THREE.BoxGeometry(1, 1, 1), cross = [];
    for (let i = 0; i < ROADS.length; i++) for (let j = i + 1; j < ROADS.length; j++) { const a = ROADS[i], b = ROADS[j]; for (const p of [[a[0], a[1]], [a[2], a[3]]]) if (distSeg(p[0], p[1], b)[0] < 1) cross.push(p); for (const p of [[b[0], b[1]], [b[2], b[3]]]) if (distSeg(p[0], p[1], a)[0] < 1) cross.push(p); if ((a[0] === a[2]) !== (b[0] === b[2])) { const v = a[0] === a[2] ? a : b, hz = v === a ? b : a; if (hz[1] === hz[3] && v[0] >= Math.min(hz[0], hz[2]) && v[0] <= Math.max(hz[0], hz[2]) && hz[1] >= Math.min(v[1], v[3]) && hz[1] <= Math.max(v[1], v[3])) cross.push([v[0], hz[1]]); } }
    st.cross = cross;
    for (const r of ROADS) {
      const [x1, z1, x2, z2] = r, len = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1), n = Math.ceil(len / 3);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, ax = lerp(x1, x2, t0), az = lerp(z1, z2, t0), bx = lerp(x1, x2, t1), bz = lerp(z1, z2, t1), ha = heightAt(ax, az), hb2 = heightAt(bx, bz);
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, l = len / n, pitch = -Math.atan2(hb2 - ha, l);
        roads.add(unit, M4(mx, (ha + hb2) / 2 + 0.04, mz, ROAD_W, 0.1, l + 0.6, ry, pitch), '#4a4a58');
        if (i % 2 === 0 && !cross.some(p => Math.hypot(p[0] - mx, p[1] - mz) < 9)) lines.add(unit, M4(mx, (ha + hb2) / 2 + 0.1, mz, 0.35, 0.04, l * 0.8, ry, pitch), '#ffd84a');
      }
    }
    add(roads.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }))).castShadow = false;
    add(lines.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))).castShadow = false;
    // buildings
    const tall = Merger(), small = Merger(), deco = Merger();
    const building = (x, z, w, d, h, color, ry, house) => {
      const y0 = heightAt(x, z);
      (house ? small : tall).add(unit, M4(x, y0 + h / 2, z, w, h, d, ry || 0), color, house ? [[w / 7, h / 4], [w / 7, h / 4], null, null, [w / 7, h / 4], [w / 7, h / 4]] : [[d / 4, h / 4], [d / 4, h / 4], null, null, [w / 4, h / 4], [w / 4, h / 4]]);
      box(x, y0 + h / 2, z, w, h, d, ry || 0);
      return y0 + h;
    };
    st.building = building;
    const reserved = [[-20, 20]];
    for (const bx of [-60, -20, 20, 60]) for (const bz of [-60, -20, 20, 60]) {
      deco.add(unit, M4(bx, 0.1, bz, 31, 0.2, 31), '#d9d4e4');
      if (reserved.some(r => r[0] === bx && r[1] === bz)) continue;
      for (const ox of [-7.5, 7.5]) for (const oz of [-7.5, 7.5]) {
        if (R() < 0.12) { treeSpots.push([bx + ox, bz + oz, 'round']); continue; }
        const centre = 1 - Math.hypot(bx, bz) / 110, h = 8 + R() * 18 + centre * 26, w = 10 + R() * 3, col = PASTEL[Math.floor(R() * PASTEL.length)];
        const top = building(bx + ox, bz + oz, w, w, h, col);
        deco.add(unit, M4(bx + ox, top + 0.4, bz + oz, w + 0.6, 0.8, w + 0.6), '#ffffff');
        if (R() < 0.5) deco.add(new THREE.CylinderGeometry(1.2, 1.2, 2.4, 8), M4(bx + ox + 2, top + 1.6, bz + oz - 2, 1, 1, 1), '#c06c4a');
        if (R() < 0.6) deco.add(unit, M4(bx + ox - 2, top + 1.1, bz + oz + 2, 2.4, 1.4, 2.4), '#b2bec3');
        const side = Math.abs(ox) > 0 ? Math.sign(ox) : 1; deco.add(unit, M4(bx + ox + side * (w / 2 + 0.8), 3.2, bz + oz, 1.6, 0.25, w * 0.9), PASTEL[Math.floor(R() * PASTEL.length)]);
      }
    }
    // HQ
    const hq = building(-20, 26, 22, 14, 10, '#ff5a8a'); deco.add(unit, M4(-20, hq + 1.5, 26, 23, 3, 15), '#ffd166');
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = '#2a1a40'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffd166'; g.font = 'bold 62px "Lilita One", Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('📮 BUBBLE POST', 256, 70); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sign = add(new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshBasicMaterial({ map: tx }))); sign.position.set(-20, 7.5, 18.9); sign.rotation.y = Math.PI; }
    // suburbs: houses along the streets
    for (const rz of [-120, -160, -200]) for (let x = -150; x <= 130; x += 19) for (const side of [-1, 1]) {
      if ([-80, -40, 0, 40, 80].some(v => Math.abs(v - x) < 10)) continue;
      const z = rz + side * 13, col = PASTEL[Math.floor(R() * PASTEL.length)], w = 9 + R() * 2, h = 4.5 + R() * 3;
      const top = building(x, z, w, 8, h, col, 0, true);
      const roof = new THREE.ConeGeometry(w * 0.78, 3.4, 4); roof.rotateY(Math.PI / 4);
      deco.add(roof, M4(x, top + 1.7, z, 1, 1, 8 / w * 1.05), ['#c0392b', '#6c5ce7', '#2d3436', '#e17055'][Math.floor(R() * 4)]);
      deco.add(unit, M4(x, heightAt(x, z) + 0.6, z - side * 5.5, w + 3, 1.2, 0.2), '#ffffff');
      if (R() < 0.7) treeSpots.push([x + 6, z - side * 3, 'round']);
    }
    // industry, harbour, farm, airfield, mountain, desert, island landmarks
    for (let i = 0; i < 6; i++) { const x = -70 + i * 26, z = 120 + (i % 2) * 34; building(x, z, 20, 16, 9 + R() * 4, ['#a4b0be', '#dfe6e9', '#b2bec3'][i % 3]); }
    for (const [x, z] of [[-60, 175], [-35, 175], [60, 110]]) { deco.add(new THREE.CylinderGeometry(1.6, 2.2, 22, 10), M4(x, 11, z, 1, 1, 1), '#c0392b'); deco.add(new THREE.CylinderGeometry(1.7, 1.7, 2, 10), M4(x, 19, z, 1, 1, 1), '#ffffff'); box(x, 11, z, 4, 22, 4); st.anim.push({ smoke: [x, 23, z] }); }
    { const r = add(new THREE.Group()); r.position.set(30, 0, 140); const bodyM = new THREE.MeshLambertMaterial({ color: '#f5f6fa' }); const b = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 18, 12), bodyM); b.position.y = 9; const n = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 12), new THREE.MeshLambertMaterial({ color: '#e84118' })); n.position.y = 20.5; r.add(b, n); for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 3), new THREE.MeshLambertMaterial({ color: '#e84118' })); f.position.set(Math.sin(k * 2.09) * 2.2, 2, Math.cos(k * 2.09) * 2.2); f.rotation.y = k * 2.09; r.add(f); } box(30, 9, 140, 4, 18, 4); st.rocket = r; }
    // containers + cranes at the harbour
    for (let i = 0; i < 46; i++) { const x = 115 + (i % 8) * 7, z = -80 + Math.floor(i / 8) * 4 * 3.2, lvl = R() < 0.4 ? 1 : 0; if (Math.abs(z + 8) < 6) continue; const col = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e67e22', '#9b59b6'][Math.floor(R() * 6)]; deco.add(unit, M4(x, 1.3 + lvl * 2.6, z, 6.2, 2.6, 2.6), col); box(x, 1.3 + lvl * 2.6, z, 6.2, 2.6, 2.6); }
    for (const z of [-50, 30]) { for (const dx of [-4, 4]) { deco.add(unit, M4(200 + dx, 11, z, 1, 22, 1), '#f39c12'); box(200 + dx, 11, z, 1, 22, 1); } deco.add(unit, M4(196, 22, z, 30, 1.6, 1.6), '#f39c12'); }
    // pier + fun fair
    deco.add(unit, M4(225, 0.2, 40, 50, 0.8, 10), '#c8a27a'); box(225, 0.2, 40, 50, 0.8, 10);
    { const fw = add(new THREE.Group()); fw.position.set(232, 13, 46); const rimM = new THREE.MeshLambertMaterial({ color: '#ff5a8a' }); fw.add(new THREE.Mesh(new THREE.TorusGeometry(11, 0.35, 6, 24), rimM)); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 11, 0.2), rimM); sp.position.set(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0); sp.rotation.z = a - Math.PI / 2; fw.add(sp); const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), new THREE.MeshLambertMaterial({ color: PASTEL[k % PASTEL.length] })); cab.position.set(Math.cos(a) * 11, Math.sin(a) * 11 - 1, 0); cab.userData.a = a; fw.add(cab); } st.anim.push({ wheel: fw }); deco.add(unit, M4(232, 6.5, 46, 1, 13, 1), '#ffffff'); }
    // farm: barn, silos, windmills, fields
    building(-60, 252, 18, 14, 8, '#c0392b'); { const roof = new THREE.ConeGeometry(12.5, 5, 4); roof.rotateY(Math.PI / 4); deco.add(roof, M4(-60, heightAt(-60, 252) + 10.5, 252, 1, 1, 0.8), '#7f2a1e'); }
    for (const [x, z] of [[-40, 262], [-34, 262]]) { deco.add(new THREE.CylinderGeometry(2.4, 2.4, 14, 10), M4(x, heightAt(x, z) + 7, z, 1, 1, 1), '#dfe6e9'); box(x, 7, z, 4.6, 14, 4.6); }
    for (const [x, z] of [[20, 285], [-110, 280], [50, 230]]) { const y0 = heightAt(x, z); deco.add(new THREE.CylinderGeometry(1.2, 2.4, 14, 6), M4(x, y0 + 7, z, 1, 1, 1), '#f5f6fa'); box(x, y0 + 7, z, 3, 14, 3); const bl = add(new THREE.Group()); bl.position.set(x, y0 + 13, z + 2.6); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7, 0.15), new THREE.MeshLambertMaterial({ color: '#ffffff' })); b.position.y = 3.5; const p = new THREE.Group(); p.rotation.z = k * Math.PI / 2; p.add(b); bl.add(p); } st.anim.push({ spin: bl, speed: 1.2 }); }
    // airfield
    deco.add(unit, M4(110, 0.12, 280, 16, 0.12, 70), '#3d3d48'); for (let k = 0; k < 7; k++) deco.add(unit, M4(110, 0.2, 252 + k * 9, 0.8, 0.05, 4), '#ffffff');
    building(150, 230, 26, 20, 10, '#dfe6e9'); building(80, 225, 5, 5, 16, '#74b9ff'); deco.add(unit, M4(80, 17, 225, 7, 3, 7), '#2d3436');
    // mountain: observatory + ski lodge
    { const y = heightAt(-250, -262); deco.add(new THREE.CylinderGeometry(5, 5, 5, 12), M4(-250, y + 2.5, -262, 1, 1, 1), '#f5f6fa'); deco.add(new THREE.SphereGeometry(5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M4(-250, y + 5, -262, 1, 1, 1), '#a29bfe'); box(-250, y + 3, -262, 9, 7, 9); }
    building(-205, -228, 16, 10, 7, '#8d5524', 0.4);
    // desert: gas station, mesas already in the land
    building(-265, 182, 10, 8, 4, '#ffeaa7'); deco.add(unit, M4(-265, 5.5, 170, 14, 0.5, 8), '#e17055'); for (const dx of [-5, 5]) { deco.add(unit, M4(-265 + dx, 2.7, 170, 0.5, 5, 0.5), '#dfe6e9'); }
    // island lighthouse
    { const y = heightAt(275, 190); for (let k = 0; k < 4; k++) deco.add(new THREE.CylinderGeometry(2.2 - k * 0.3, 2.5 - k * 0.3, 4, 10), M4(275, y + 2 + k * 4, 190, 1, 1, 1), k % 2 ? '#ffffff' : '#e74c3c'); box(275, y + 8, 190, 4.4, 16, 4.4); const beam = add(new THREE.Mesh(new THREE.ConeGeometry(4, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff7b0', transparent: true, opacity: 0.25, depthWrite: false }))); beam.position.set(275, y + 17, 190); beam.rotation.z = Math.PI / 2; const piv = add(new THREE.Group()); piv.position.set(275, y + 17, 190); beam.position.set(20, 0, 0); piv.add(beam); st.anim.push({ spin: piv, speed: 0.9, axis: 'y' }); }
    // cabins in the forest
    for (const [x, z] of [[-246, 46], [-230, -60], [-290, 90]]) { const top = building(x, z, 9, 7, 4.5, '#8d5524', 0, true); const roof = new THREE.ConeGeometry(7, 3, 4); roof.rotateY(Math.PI / 4); deco.add(roof, M4(x, top + 1.5, z, 1, 1, 0.8), '#2d3436'); }
    // park: skate ramps, soccer pitch, playground
    for (const [x, z, ry] of [[-128, -48, 0], [-112, -48, Math.PI], [-120, -62, Math.PI / 2]]) { const b = new CANNON.Body({ mass: 0 }); b.addShape(new CANNON.Box(new CANNON.Vec3(3, 0.2, 4))); b.position.set(x, 1, z); b.quaternion.setFromEuler(0.32, ry, 0, 'YXZ'); rt.world.addBody(b); st.bodies.push(b); deco.add(unit, M4(x, 1, z, 6, 0.4, 8, ry, 0.32), '#b2bec3'); }
    deco.add(unit, M4(-125, 0.06, 60, 40, 0.06, 26), '#4cd137'); for (const gx of [-145, -105]) { deco.add(unit, M4(gx, 1.2, 60, 0.3, 2.4, 7), '#ffffff'); deco.add(unit, M4(gx, 2.4, 60, 0.3, 0.3, 7), '#ffffff'); }
    st.goals = [[-146, 60], [-104, 60]];
    const bmat = new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTex(false) }), hmat = new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTex(true) });
    add(tall.mesh(bmat)); add(small.mesh(hmat)); add(deco.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
    // trees and plants: instanced
    const trees = { round: [], pine: [], palm: [], cactus: [] };
    for (const t of treeSpots) trees[t[2]].push([t[0], t[1]]); treeSpots.length = 0;
    for (let i = 0; i < 900; i++) { const x = -HALF + R() * HALF * 2, z = -HALF + R() * HALF * 2, h = heightAt(x, z); if (h < SEA + 0.6 || ROADS.some(r => distSeg(x, z, r)[0] < 8)) continue;
      if (x < -180 && z > 120) { if (R() < 0.5) trees.cactus.push([x, z]); } else if (x < -190 || (x < -150 && z < -200)) { if (h < 24) trees.pine.push([x, z]); } else if (x > 150 && z > 100 && x < 215) trees.palm.push([x, z]); else if (x > -195 && x < -95 && Math.abs(z) < 95 && Math.hypot(x + 140, z - 40) > 26 && Math.hypot(x + 125, z - 60) > 24) trees.round.push([x, z]); else if (z > 200 && R() < 0.15) trees.round.push([x, z]); else if (x > -200 && x < 140 && z < -100 && R() < 0.2) trees.round.push([x, z]); }
    const inst = (geo, color, list, sy, yoff, sc) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), list.length); list.forEach(([x, z], i) => { const s = (sc || 1) * (0.8 + hash(x, z, 1) * 0.5); m.setMatrixAt(i, M4(x, heightAt(x, z) + yoff * s, z, s, s * (sy || 1), s, hash(x, z, 2) * 6)); }); m.castShadow = true; add(m); };
    inst(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), '#8d5524', trees.round, 1, 1.5); inst(new THREE.IcosahedronGeometry(2.4, 0), '#55c45a', trees.round, 1, 4.2);
    inst(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), '#6d4c2f', trees.pine, 1, 1.5); inst(new THREE.ConeGeometry(2.4, 7, 6), '#2e7d4f', trees.pine, 1, 6);
    inst(new THREE.CylinderGeometry(0.25, 0.35, 7, 6), '#b88a54', trees.palm, 1, 3.5); inst(new THREE.ConeGeometry(3.4, 1.2, 7), '#3fbf6f', trees.palm, 1, 7.2);
    inst(new THREE.CylinderGeometry(0.6, 0.7, 4, 7), '#3e9e4f', trees.cactus, 1, 2); inst(new THREE.CylinderGeometry(0.35, 0.35, 1.8, 6), '#3e9e4f', trees.cactus.map(([x, z]) => [x + 0.9, z]), 1, 2.6);
    for (const list of [trees.round, trees.pine, trees.palm, trees.cactus]) for (const [x, z] of list) if (Math.abs(x) < 220 && Math.abs(z) < 220 || list === trees.pine && hash(x, z, 4) < 0.3) box(x, heightAt(x, z) + 2, z, 0.8, 4, 0.8);
    // street lamps downtown
    const lamps = []; for (const v of [-80, -40, 0, 40, 80]) for (let t = -84; t <= 84; t += 28) { lamps.push([v + 5.4, t + 14]); lamps.push([t + 14, v - 5.4]); }
    inst(new THREE.CylinderGeometry(0.12, 0.15, 6, 6), '#2d3436', lamps, 1, 3); inst(new THREE.SphereGeometry(0.45, 8, 6), '#fff3b0', lamps, 1, 6.1);
    // traffic and people
    if (c.props !== false) makeProps(rt, st, R);
    makeTraffic(rt, st, +c.traffic || 0, R);
    makePeople(rt, st, +c.people || 0, R);
    if (c.map !== false) makeMap(rt, st);
    st.topEl = mk('div', 'k8-top'); st.moneyEl = mk('span', 'pill', ''); st.starsEl = mk('span', 'pill k8-stars', ''); st.worldEl = mk('span', 'pill', ''); st.worldEl.style.fontSize = '16px'; st.topEl.append(st.worldEl, st.starsEl, st.moneyEl); rt.kit.ui.appendChild(st.topEl);
    rt.scene.fog = new THREE.FogExp2(rt.scene.fog ? rt.scene.fog.color : new THREE.Color('#bfe3ff'), 0.0035);
    if (rt.vm && load('money', 0) && !rt.vm.globals.get('__money')) K.addMoney(rt, load('money', 0));
  }
  const treeSpots = [];

  /* ---------- props: crates, cones, balls, hay bales and explosive barrels (real physics) */
  function makeProps(rt, st, R) {
    const THREE = T(), CANNON = C(), s = S(rt);
    const prop = (kind, x, z, y) => {
      let shape, geo, color, mass, h;
      if (kind === 'crate') { shape = new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)); geo = new THREE.BoxGeometry(1, 1, 1); color = '#d4a056'; mass = 6; h = 0.5; }
      else if (kind === 'cone') { shape = new CANNON.Cylinder(0.08, 0.32, 0.8, 8); geo = new THREE.ConeGeometry(0.32, 0.8, 8); color = '#ff7a1a'; mass = 1; h = 0.4; }
      else if (kind === 'ball') { shape = new CANNON.Sphere(0.9); geo = new THREE.IcosahedronGeometry(0.9, 1); color = PASTEL[Math.floor(R() * PASTEL.length)]; mass = 2; h = 0.9; }
      else if (kind === 'soccer') { shape = new CANNON.Sphere(0.45); geo = new THREE.IcosahedronGeometry(0.45, 1); color = '#ffffff'; mass = 1; h = 0.45; }
      else if (kind === 'hay') { shape = new CANNON.Cylinder(0.9, 0.9, 1.2, 10); geo = new THREE.CylinderGeometry(0.9, 0.9, 1.2, 10); color = '#f6d365'; mass = 12; h = 0.9; }
      else { shape = new CANNON.Cylinder(0.45, 0.45, 1.2, 10); geo = new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10); color = '#e8323c'; mass = 8; h = 0.6; }
      const body = new CANNON.Body({ mass, linearDamping: 0.15, angularDamping: 0.25 }); body.addShape(shape); body.position.set(x, (y === undefined ? heightAt(x, z) : y) + h + 0.05, z);
      if (kind === 'hay') body.quaternion.setFromEuler(0, 0, Math.PI / 2);
      body.allowSleep = true; body.sleepSpeedLimit = 0.3; body.sleepTimeLimit = 1;
      rt.world.addBody(body);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: kind !== 'ball' })); mesh.castShadow = true; rt.scene.add(mesh); st.made.push(mesh);
      if (kind === 'barrel') { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.25, 10), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); mesh.add(band); }
      const p = { kind, body, mesh, home: [x, body.position.y, z] }; s.props.push(p);
      if (kind === 'barrel') { s.barrels.push(p); body.addEventListener('collide', e => { if (rt.time < 6) return; const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 7.5) setTimeout(() => explode(rt, p, true), 60); }); }
      if (kind === 'soccer') st.ball = p;
      return p;
    };
    K8.prop = prop;
    for (const v of [-40, 0, 40]) for (let k = 0; k < 4; k++) prop('cone', v + 2 + k * 0.9, 50 + k * 2.2);
    for (let k = 0; k < 14; k++) prop('cone', -26 + k * 3, 4.2);
    for (let k = 0; k < 18; k++) prop('crate', 150 + (k % 6) * 1.1, 10 + Math.floor(k / 6) * 1.1, Math.floor(k / 6) * 0 + 0);
    for (let k = 0; k < 9; k++) prop('crate', -10 + (k % 3) * 1.05, 40 + Math.floor(k / 3) * 0.01, Math.floor(k / 3) * 1.02);
    for (let k = 0; k < 6; k++) prop('ball', 170 + k * 6, 150 + (k % 2) * 8);
    prop('soccer', -125, 60);
    for (let k = 0; k < 10; k++) prop('hay', -100 + k * 9, 225 + (k % 3) * 6);
    for (const [x, z] of [[-258, 176], [-262, 176], [-260, 179], [-255, 165], [-50, 150], [-48, 151.2], [-52, 151.2], [158, -12], [160, -12], [10, 120], [12, 121], [-14, 9], [118, 260], [120, 262]]) prop('barrel', x, z);
  }
  function explode(rt, p, local) {
    const s = S(rt); if (!p || p.gone) return; p.gone = true;
    const at = p.body.position, THREE = T();
    try { rt.world.removeBody(p.body); } catch (e) { /* */ } p.mesh.visible = false;
    boom(rt, at.x, at.y, at.z, 9, local);
    if (local) { const i = s.barrels.indexOf(p); if (rt.net && i >= 0) K.netSend(rt, '__k8 barrel', { i, from: myId(rt) }); }
    setTimeout(() => { if (!rt.world) return; p.gone = false; const h = p.home; p.body.position.set(h[0], h[1], h[2]); p.body.velocity.set(0, 0, 0); p.body.angularVelocity.set(0, 0, 0); p.body.quaternion.set(0, 0, 0, 1); rt.world.addBody(p.body); p.mesh.visible = true; }, 45000);
    void THREE;
  }
  /** a big boom: pushes everything, flops couriers, people and cars, sets off other barrels */
  /** true only in Bubble Post 2 (its courier is in the game): its new explosions, helicopters etc. never touch other games */
  function bp2(rt) { return !!(K8.isBubble && K8.isBubble(rt)); }
  K8.bp2 = bp2;
  function boom(rt, x, y, z, radius, mine) {
    const s = S(rt), THREE = T(), at = new THREE.Vector3(x, y, z), isBp2 = bp2(rt);
    if (!(isBp2 && K8.boomFx && K8.boomFx(rt, at, radius))) { rt.burst(at, 'boom'); rt.burst(at, 'smoke'); rt.burst(at, 'sparks'); play('boom', 1); play('crackle', 0.6); }
    if (isBp2) for (const f of K8.boomHooks) { try { f(rt, x, y, z, radius, mine); } catch (e) { console.error(e); } }
    const me = ppos(rt), d = me.distanceTo(at);
    if (d < 60) { rt.shakeAmt = clamp(1 - d / 60, 0.1, 1) * 0.9; rt.shakeDur = rt.shakeT = 0.7; }
    for (const p of s.props) { if (p.gone) continue; const b = p.body, dx = b.position.x - x, dy = b.position.y - y + 1, dz = b.position.z - z, dd = Math.hypot(dx, dy, dz); if (dd < radius * 1.4) { const f = (1 - dd / (radius * 1.4)) * 22 / Math.max(1, b.mass * 0.15); b.wakeUp(); b.velocity.x += dx / dd * f; b.velocity.y += Math.abs(dy / dd) * f + f * 0.6; b.velocity.z += dz / dd * f; b.angularVelocity.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); if (p.kind === 'barrel' && dd < radius * 0.8) setTimeout(() => explode(rt, p, mine), 150 + Math.random() * 200); } }
    for (const o of rt.dynamics || []) { if (!o.body || o.isPlayer) continue; const b = o.body, dx = b.position.x - x, dz = b.position.z - z, dd = Math.hypot(dx, dz) || 1; if (dd < radius) { const f = (1 - dd / radius) * 16; b.velocity.x += dx / dd * f; b.velocity.y += f; b.velocity.z += dz / dd * f; b.wakeUp(); } }
    for (const pd of s.peds) { const dx = pd.x - x, dz = pd.z - z, dd = Math.hypot(dx, dz) || 1; if (dd < radius) flopPed(rt, pd, dx / dd * 12, 10, dz / dd * 12); }
    for (const car of s.cars.concat(s.police)) { const dx = car.x - x, dz = car.z - z, dd = Math.hypot(dx, dz) || 1; if (dd < radius) knock(rt, car, dx / dd * 10, dz / dd * 10, 1.4); }
    if (!isBp2) { if (d < radius && rt.player && !(rt.kit.driving)) { const dir = me.clone().sub(at); dir.y = 0; dir.normalize(); flop(rt, 2.6, dir.x * 15, 13, dir.z * 15); } }
    else if (d < radius * 1.3 && rt.player && (!rt.kit.driving || d < radius * 0.8)) { const dir = me.clone().sub(at); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5); dir.normalize(); const f = 1 - Math.min(1, d / (radius * 1.3)) * 0.5; flop(rt, 3, dir.x * 13 * f, 21 * f, dir.z * 13 * f, false, true); }
    if (mine && d < 45 && rt.time > 6) { heat(rt, 1); s.stats.boom++; }
  }
  K8.boom = boom;

  /* ---------- traffic: cars looping around the roads */
  const LOOPS = [[[-80, -80], [80, -80], [80, 80], [-80, 80]], [[-40, -40], [40, -40], [40, 40], [-40, 40]], [[-160, -160], [140, -160], [140, 160], [-160, 160]], [[0, -80], [80, -80], [80, 0], [0, 0]], [[-160, -120], [140, -120], [140, -200], [-160, -200]], [[-80, 0], [-160, 0], [-160, 80], [-80, 80]]];
  function loopPath(loop, rev) {
    const pts = rev ? loop.slice().reverse() : loop.slice(), n = pts.length, out = [];
    for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]]; const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2); const n1 = [d1[1] / l1, -d1[0] / l1], n2 = [d2[1] / l2, -d2[0] / l2]; const m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...m) || 1, dot = (m[0] * n1[0] + m[1] * n1[1]) / ml; out.push([p[0] - m[0] / ml * 2.3 / dot, p[1] - m[1] / ml * 2.3 / dot]); }
    const segs = []; let total = 0; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, s0: total }); total += l; }
    return { segs, total };
  }
  function pathAt(path, s) { s = ((s % path.total) + path.total) % path.total; for (const g of path.segs) if (s <= g.s0 + g.l) { const t = (s - g.s0) / g.l; return [lerp(g.a[0], g.b[0], t), lerp(g.a[1], g.b[1], t), Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1])]; } const g = path.segs[0]; return [g.a[0], g.a[1], 0]; }
  function carMesh(color, kind) {
    const THREE = T(), g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const len = kind === 'bus' ? 9 : kind === 'van' ? 5.2 : 4.2, hgt = kind === 'bus' ? 2.6 : kind === 'van' ? 2.1 : 1.1;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, hgt, len), m(color)); body.position.y = 0.55 + hgt / 2; g.add(body);
    if (kind !== 'bus' && kind !== 'van') { const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.2), m('#dfe9f5')); cab.position.set(0, 0.55 + hgt + 0.45, -0.2); g.add(cab); }
    else { const win = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.7, len * 0.9), m('#bcd8f0')); win.position.y = 0.55 + hgt * 0.72; g.add(win); }
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 10), m('#222')); w.rotation.z = Math.PI / 2; w.position.set(x * 1.05, 0.42, z * len * 0.32); g.add(w); }
    for (const x of [-0.65, 0.65]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.1), new THREE.MeshBasicMaterial({ color: '#fff6c2' })); l.position.set(x, 0.9, len / 2); g.add(l); }
    if (kind === 'taxi') { const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.4), m('#222')); s2.position.set(0, 0.55 + hgt + 1.05, -0.2); g.add(s2); }
    if (kind === 'police') { const lr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: '#ff2d2d' })), lb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: '#2d7dff' })); lr.position.set(-0.3, 0.55 + hgt + 1.02, -0.2); lb.position.set(0.3, 0.55 + hgt + 1.02, -0.2); g.add(lr, lb); g.userData.lights = [lr, lb]; const st2 = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.3, len * 0.6), m('#1e3799')); st2.position.y = 0.95; g.add(st2); }
    g.traverse(x => { if (x.isMesh) x.castShadow = true; });
    g.userData.len = len; return g;
  }
  function carBody(rt, len) { const CANNON = C(); const b = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); b.addShape(new CANNON.Box(new CANNON.Vec3(1.05, 0.9, len / 2)), new CANNON.Vec3(0, 1.1, 0)); rt.world.addBody(b); return b; }
  function makeTraffic(rt, st, count, R) {
    const s = S(rt), paths = []; for (const l of LOOPS) paths.push(loopPath(l, false), loopPath(l, true));
    for (let i = 0; i < count; i++) {
      const kind = ['car', 'car', 'taxi', 'van', 'car', 'bus'][Math.floor(R() * 6)], color = kind === 'taxi' ? '#ffd32a' : kind === 'bus' ? '#ff9f43' : PASTEL[Math.floor(R() * PASTEL.length)];
      const mesh = carMesh(color, kind); rt.scene.add(mesh); st.made.push(mesh);
      const path = paths[i % paths.length];
      const car = { mesh, path, s: R() * path.total, speed: 0, max: 8 + R() * 4, x: 0, z: 0, yaw: 0, kind, wreck: 0, vx: 0, vz: 0, spin: 0, body: carBody(rt, mesh.userData.len), honk: 0 };
      st.bodies.push(car.body); s.cars.push(car);
    }
  }
  function knock(rt, car, vx, vz, secs) { car.wreck = secs || 3; car.vx = vx; car.vz = vz; car.spin = (Math.random() - 0.5) * 6; play('thud', 0.6); }
  function trafficTick(rt, st, dt) {
    const s = S(rt), me = ppos(rt), drv = rt.kit.driving, dv = drv ? drv.o.node.getWorldPosition(new (T().Vector3)()) : null, dspeed = drv ? Math.abs(drv.st.speed || (drv.st.vel ? drv.st.vel.length() : 0)) : 0;
    for (const car of s.cars) {
      if (car.wreck > 0) { car.wreck -= dt; car.x += car.vx * dt; car.z += car.vz * dt; car.vx *= 1 - dt * 1.5; car.vz *= 1 - dt * 1.5; car.yaw += car.spin * dt; car.spin *= 1 - dt * 2; if (car.wreck <= 0) { /* back onto the road */ const best = { d: 1e9 }; for (let q = 0; q < car.path.total; q += 4) { const p = pathAt(car.path, q), d = Math.hypot(p[0] - car.x, p[1] - car.z); if (d < best.d) { best.d = d; best.s = q; } } car.s = best.s; car.speed = 0; } }
      else {
        const p = pathAt(car.path, car.s), fx = Math.sin(p[2]), fz = Math.cos(p[2]);
        let want = car.max;
        const block = (x, z, gap) => { const dx = x - car.x, dz = z - car.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); return ahead > 0 && ahead < gap && side < 2.6; };
        if (rt.player && !drv && block(me.x, me.z, 7)) { want = 0; car.honk += dt; if (car.honk > 1.6) { car.honk = -2; playHorn(0.35); } }
        if (dv && block(dv.x, dv.z, 8)) want = 0;
        for (const o of s.cars) if (o !== car && block(o.x, o.z, 8) && o.path === car.path) want = 0;
        car.speed += clamp(want - car.speed, -14 * dt, 5 * dt); car.s += car.speed * dt;
        const q = pathAt(car.path, car.s); car.x = q[0]; car.z = q[1];
        let dy = q[2] - car.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; car.yaw += dy * Math.min(1, dt * 7);
      }
      const y = heightAt(car.x, car.z); car.mesh.position.set(car.x, y, car.z); car.mesh.rotation.y = car.yaw;
      const b = car.body; const nx = car.x, nz = car.z; b.velocity.set((nx - b.position.x) / Math.max(dt, 1e-3), 0, (nz - b.position.z) / Math.max(dt, 1e-3)); b.position.set(nx, y, nz); b.quaternion.setFromEuler(0, car.yaw, 0);
      hitChecks(rt, car, me, drv, dv, dspeed, dt);
    }
  }
  function hitChecks(rt, car, me, drv, dv, dspeed, dt) {
    const s = S(rt), sp = car.wreck > 0 ? Math.hypot(car.vx, car.vz) : car.speed;
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    if (rt.player && !drv && sp > 3 && !(s.fl && s.fl.t < 0.4)) { const dx = me.x - car.x, dz = me.z - car.z; if (Math.hypot(dx, dz) < 2.6 && Math.abs(me.y - heightAt(car.x, car.z) - 1) < 2) { flop(rt, 2.5, fx * sp * 1.3 + dx, 6 + sp * 0.4, fz * sp * 1.3 + dz); play('punch', 0.9); car.speed *= 0.3; } }
    if (drv && dv && dspeed > 4 && car.wreck <= 0) { const dx = car.x - dv.x, dz = car.z - dv.z, d = Math.hypot(dx, dz); if (d < 3.6) { knock(rt, car, dx / d * dspeed * 0.9, dz / d * dspeed * 0.9, 3); heat(rt, car.police ? 0.8 : 0.35); rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.3; if (car.police) car.rams = (car.rams || 0); } }
    for (const pd of s.peds) { if (pd.fl > 0) continue; const dx = pd.x - car.x, dz = pd.z - car.z; if (sp > 3 && Math.hypot(dx, dz) < 2.2) flopPed(rt, pd, fx * sp + dx, 5 + sp * 0.3, fz * sp + dz); }
    void dt;
  }
  /* ---------- people walking around */
  function blobMesh(color) {
    const THREE = T(), g = new THREE.Group(), sh = c => new THREE.MeshPhongMaterial({ color: c, shininess: 80 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), sh(color)); body.scale.set(1, 1.15, 0.95); body.position.y = 0.62; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), sh(color)); head.position.y = 1.15; g.add(head);
    for (const x of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), sh('#ffffff')); e.position.set(x, 1.2, 0.3); const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), sh('#1b1530')); p.position.set(x, 1.19, 0.38); g.add(e, p); }
    const armL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), sh(color)); armL.scale.set(1, 1.8, 1); armL.position.set(-0.45, 0.7, 0); const armR = armL.clone(); armR.position.x = 0.45; g.add(armL, armR);
    for (const x of [-0.16, 0.16]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), sh(color)); f.scale.set(1, 0.7, 1.3); f.position.set(x, 0.1, 0.05); g.add(f); }
    g.traverse(x => { if (x.isMesh) x.castShadow = true; }); g.userData.arms = [armL, armR];
    const piv = new THREE.Group(); piv.add(g); g.position.y = -0.6; piv.userData.inner = g; return piv;
  }
  K8.blobMesh = blobMesh;
  function makePeople(rt, st, count, R) {
    const s = S(rt), loops = [];
    for (const bx of [-60, -20, 20, 60]) for (const bz of [-60, -20, 20, 60]) loops.push(loopPath([[bx - 16, bz - 16], [bx + 16, bz - 16], [bx + 16, bz + 16], [bx - 16, bz + 16]], R() < 0.5));
    loops.push(loopPath([[-180, -80], [-100, -80], [-100, 80], [-180, 80]], false), loopPath([[160, 110], [205, 110], [205, 200], [160, 200]], true), loopPath([[-150, -132], [130, -132], [130, -148], [-150, -148]], false));
    for (let i = 0; i < count; i++) {
      const mesh = blobMesh(PASTEL[Math.floor(R() * PASTEL.length)]); rt.scene.add(mesh); st.made.push(mesh);
      const path = loops[i % loops.length]; s.peds.push({ mesh, path, s: R() * path.total, speed: 1.1 + R() * 0.8, x: 0, z: 0, y: 0, fl: 0, vx: 0, vy: 0, vz: 0, t: R() * 9 });
    }
  }
  function flopPed(rt, pd, vx, vy, vz) { if (pd.fl > 0.5) return; pd.fl = 3; pd.vx = vx; pd.vy = vy; pd.vz = vz; pd.y = heightAt(pd.x, pd.z) + 0.6; pd.spin = (Math.random() - 0.5) * 12; Fizz.Audio.play(Math.random() < 0.5 ? 'hurt' : 'pop', 0.5); oof(0.6); }
  function peopleTick(rt, st, dt) {
    const s = S(rt), me = ppos(rt), drv = rt.kit.driving, dv = drv ? drv.o.node.getWorldPosition(new (T().Vector3)()) : null, dsp = drv ? Math.abs(drv.st.speed || (drv.st.vel ? drv.st.vel.length() : 0)) : 0;
    const vel = rt.player && rt.player.body ? rt.player.body.velocity : null, mysp = vel ? Math.hypot(vel.x, vel.z) : 0;
    for (const pd of s.peds) {
      const m = pd.mesh, inner = m.userData.inner; pd.t += dt;
      if (Math.abs(pd.x - me.x) > 160 || Math.abs(pd.z - me.z) > 160) { m.visible = false; pd.s += pd.speed * dt; const p = pathAt(pd.path, pd.s); pd.x = p[0]; pd.z = p[1]; continue; }
      m.visible = true;
      if (pd.fl > 0) {
        pd.fl -= dt; pd.vy -= 20 * dt; pd.x += pd.vx * dt; pd.y += pd.vy * dt; pd.z += pd.vz * dt; const g = heightAt(pd.x, pd.z) + 0.3;
        if (pd.y < g) { pd.y = g; pd.vy = Math.abs(pd.vy) > 3 ? -pd.vy * 0.35 : 0; pd.vx *= 0.7; pd.vz *= 0.7; pd.spin *= 0.6; }
        m.position.set(pd.x, pd.y, pd.z); m.rotation.x = lerp(m.rotation.x, -Math.PI / 2, Math.min(1, dt * 6)); m.rotation.z += (pd.spin || 0) * dt;
        const [a1, a2] = inner.userData.arms; a1.rotation.z = Math.sin(pd.t * 18) * 1.2; a2.rotation.z = -Math.sin(pd.t * 18) * 1.2;
        if (pd.fl <= 0) { const best = { d: 1e9 }; for (let q = 0; q < pd.path.total; q += 2) { const p = pathAt(pd.path, q), d = Math.hypot(p[0] - pd.x, p[1] - pd.z); if (d < best.d) { best.d = d; best.s = q; } } pd.s = best.s; m.rotation.set(0, 0, 0); }
        continue;
      }
      pd.s += pd.speed * dt; const p = pathAt(pd.path, pd.s); pd.x = p[0]; pd.z = p[1];
      const y = heightAt(pd.x, pd.z) + 0.6; m.position.set(pd.x, y + Math.abs(Math.sin(pd.t * 8)) * 0.06, pd.z); m.rotation.set(0, p[2], 0);
      const [a1, a2] = inner.userData.arms; a1.rotation.x = Math.sin(pd.t * 8) * 0.6; a2.rotation.x = -Math.sin(pd.t * 8) * 0.6;
      if (dv && dsp > 3 && Math.hypot(pd.x - dv.x, pd.z - dv.z) < 2.4) { const f = drv.o.node.getWorldDirection(new (T().Vector3)()); flopPed(rt, pd, f.x * dsp * 1.2, 5 + dsp * 0.3, f.z * dsp * 1.2); heat(rt, 0.5); }
      else if (!drv && rt.player && Math.hypot(pd.x - me.x, pd.z - me.z) < 1.1 && (mysp > 7.5 || (s.fl && s.fl.dive))) { flopPed(rt, pd, (pd.x - me.x) * 5, 5, (pd.z - me.z) * 5); heat(rt, 0.15); }
    }
  }

  /* ---------- police and the wanted level */
  function heat(rt, n) { const s = S(rt), c = s.city && s.city.c; if (!c || c.police === false) return; const before = Math.floor(s.heat); s.heat = clamp(s.heat + n, 0, 5.99); s.calm = 0; if (Math.floor(s.heat) > before && Math.floor(s.heat) >= 1) { play('alarm', 0.4); toast(rt, '🚨 ' + '⭐'.repeat(Math.floor(s.heat)) + ' The police are after you!', 2); } }
  K8.heat = heat;
  function policeTick(rt, st, dt) {
    const s = S(rt), me = ppos(rt), stars = Math.floor(s.heat), drv = rt.kit.driving, THREE = T();
    s.calm = (s.calm || 0) + dt;
    const near = s.police.some(p => Math.hypot(p.x - me.x, p.z - me.z) < 45);
    if (s.calm > 6) s.heat = Math.max(0, s.heat - dt * (near ? 0.04 : 0.22));
    const want = stars >= 1 ? Math.min(4, stars) : 0;
    while (s.police.length < want) {
      const a = Math.random() * Math.PI * 2, x = clamp(me.x + Math.cos(a) * 85, -HALF + 10, 200), z = clamp(me.z + Math.sin(a) * 85, -HALF + 10, HALF - 10);
      const mesh = carMesh('#ffffff', 'police'); rt.scene.add(mesh); st.made.push(mesh);
      s.police.push({ mesh, x, z, yaw: Math.atan2(me.x - x, me.z - z), speed: 0, wreck: 0, vx: 0, vz: 0, spin: 0, police: true, body: carBody(rt, mesh.userData.len), rams: 0, hitCd: 0 });
    }
    if (!want && s.police.length) { for (const p of s.police) { rt.scene.remove(p.mesh); rt.world.removeBody(p.body); } s.police = []; toast(rt, '😎 You lost the police!', 2); }
    for (const p of s.police) {
      p.hitCd -= dt;
      if (p.wreck > 0) { p.wreck -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5; p.yaw += p.spin * dt; }
      else {
        const target = drv ? drv.o.node.getWorldPosition(new THREE.Vector3()) : me;
        const dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz), want2 = Math.atan2(dx, dz);
        let dy = want2 - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; p.yaw += clamp(dy, -2.4 * dt, 2.4 * dt);
        const top = 13 + stars * 2.2; p.speed += clamp((d < 6 ? 5 : top) - p.speed, -12 * dt, 7 * dt);
        const nx = p.x + Math.sin(p.yaw) * p.speed * dt, nz = p.z + Math.cos(p.yaw) * p.speed * dt;
        const CANNON = C(), res = new CANNON.RaycastResult(), y0 = heightAt(p.x, p.z) + 1.1;
        rt.world.raycastClosest(new CANNON.Vec3(p.x, y0, p.z), new CANNON.Vec3(p.x + Math.sin(p.yaw) * 4, y0, p.z + Math.cos(p.yaw) * 4), { skipBackfaces: true, collisionFilterMask: -1 }, res);
        if (res.hasHit && res.body.mass === 0 && res.body !== p.body && res.body.type !== CANNON.Body.KINEMATIC && !(res.body.rto && res.body.rto.isPlayer)) { p.yaw += 1.6 * dt * (Math.sin(performance.now() / 700 + p.x) > 0 ? 1 : -1); p.speed *= 0.9; } else { p.x = nx; p.z = nz; }
        if (d < 3.2 && p.hitCd <= 0) {
          p.hitCd = 1.2;
          if (!drv) { busted(rt); return; }
          p.rams++; rt.shakeAmt = 0.4; rt.shakeDur = rt.shakeT = 0.3; play('thud', 0.9); if (drv.st.speed !== undefined) drv.st.speed *= 0.4;
          if (s.police.reduce((n, q) => n + q.rams, 0) >= 5) { busted(rt); return; }
        }
      }
      const y = heightAt(p.x, p.z); p.mesh.position.set(p.x, y, p.z); p.mesh.rotation.y = p.yaw;
      const L2 = p.mesh.userData.lights, f = Math.floor(performance.now() / 180) % 2; L2[0].visible = !!f; L2[1].visible = !f;
      const b = p.body; b.velocity.set((p.x - b.position.x) / Math.max(dt, 1e-3), 0, (p.z - b.position.z) / Math.max(dt, 1e-3)); b.position.set(p.x, y, p.z); b.quaternion.setFromEuler(0, p.yaw, 0);
      for (const pd of s.peds) if (pd.fl <= 0 && Math.hypot(pd.x - p.x, pd.z - p.z) < 2.2 && p.speed > 3) flopPed(rt, pd, Math.sin(p.yaw) * p.speed, 6, Math.cos(p.yaw) * p.speed);
    }
    const nearest = s.police.reduce((m, p) => Math.min(m, Math.hypot(p.x - me.x, p.z - me.z)), 999);
    siren(nearest < 150 ? clamp(1 - nearest / 150, 0, 1) * 0.16 : 0);
  }
  function busted(rt) {
    const s = S(rt), lose = Math.floor(K.money(rt) * 0.2);
    if (lose) K.addMoney(rt, -lose);
    for (const p of s.police) { rt.scene.remove(p.mesh); rt.world.removeBody(p.body); } s.police = []; s.heat = 0;
    if (rt.kit.driving) K.exitCar(rt);
    banner(rt, '🚔 BUSTED!', 2.4); play('lose', 0.8);
    toast(rt, lose ? `The police fined you 🪙${lose}. Back to HQ!` : 'Back to HQ you go!', 3);
    if (rt.player) { const h = K8.hqSpawn || [-20, 2, 12]; rt.setWorldPos(rt.player, new L.Vec(h[0], h[1], h[2])); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); }
  }

  /* ---------- the minimap and the big map */
  function makeMap(rt, st) {
    const W = 320, cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d'), sc = W / (HALF * 2);
    for (let i = 0; i < W; i += 2) for (let j = 0; j < W; j += 2) { const x = -HALF + i / sc, z = -HALF + j / sc, h = natural(x, z); g.fillStyle = h < SEA ? (h < -4 ? '#1f7fc1' : '#3aa6e0') : biomeColor(x, z, h); g.fillRect(i, j, 2, 2); }
    g.strokeStyle = '#4a4a58'; g.lineWidth = ROAD_W * sc * 1.1; g.lineCap = 'round'; for (const r of ROADS) { g.beginPath(); g.moveTo((r[0] + HALF) * sc, (r[1] + HALF) * sc); g.lineTo((r[2] + HALF) * sc, (r[3] + HALF) * sc); g.stroke(); }
    g.strokeStyle = '#ffd84a'; g.lineWidth = 0.6; for (const r of ROADS) { g.beginPath(); g.moveTo((r[0] + HALF) * sc, (r[1] + HALF) * sc); g.lineTo((r[2] + HALF) * sc, (r[3] + HALF) * sc); g.stroke(); }
    st.mapImg = cv; st.mapSc = sc;
    const mini = document.createElement('canvas'); mini.width = mini.height = 190; st.mapEl = mk('div', 'k8-map', mini); st.mini = mini; rt.kit.ui.appendChild(st.mapEl);
  }
  function markers(rt) {
    const s = S(rt), out = [];
    if (s.job) { const t = jobTarget(rt); if (t) out.push({ x: t.x, z: t.z, c: s.job.phase === 'pickup' ? '#ffd166' : '#7bd389', big: true, icon: s.job.phase === 'pickup' ? '📦' : '🏁' }); }
    if (s.wp) out.push({ x: s.wp.x, z: s.wp.z, c: '#ff5a8a', big: true, icon: '📍' });
    for (const p of s.police) out.push({ x: p.x, z: p.z, c: Math.floor(performance.now() / 200) % 2 ? '#ff2d2d' : '#2d7dff' });
    if (rt.net) for (const av of rt.net.avatars.values()) if (av.o.visible) out.push({ x: av.cur.x, z: av.cur.z, c: '#ffffff', name: av.name });
    return out;
  }
  function drawMini(rt, st) {
    if (!st.mini) return; const g = st.mini.getContext('2d'), W = 190, me = ppos(rt), sc = st.mapSc, zoom = 1.6;
    const yaw = rt.player && rt.player.ctrl ? rt.player.ctrl.yaw : 0;
    g.save(); g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2); g.rotate(yaw); g.scale(zoom / sc / 2 * 2, zoom / sc / 2 * 2);
    g.drawImage(st.mapImg, -(me.x + HALF) * sc, -(me.z + HALF) * sc);
    g.restore();
    const toScr = (x, z) => { const dx = (x - me.x) * zoom, dz = (z - me.z) * zoom, c = Math.cos(yaw), s2 = Math.sin(yaw); return [W / 2 + dx * c - dz * s2, W / 2 + dx * s2 + dz * c]; };
    for (const m of markers(rt)) { let [x, y] = toScr(m.x, m.z); const dx = x - W / 2, dy = y - W / 2, d = Math.hypot(dx, dy); if (d > W / 2 - 10) { if (!m.big) continue; x = W / 2 + dx / d * (W / 2 - 10); y = W / 2 + dy / d * (W / 2 - 10); } g.fillStyle = m.c; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, m.big ? 7 : 4, 0, Math.PI * 2); g.fill(); g.stroke(); if (m.icon) { g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText(m.icon, x, y - 9); } }
    g.fillStyle = '#ff5a8a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, W / 2 - 9); g.lineTo(W / 2 + 6, W / 2 + 7); g.lineTo(W / 2 - 6, W / 2 + 7); g.closePath(); g.fill(); g.stroke();
  }
  function bigMap(rt) {
    const s = S(rt), st = s.city; if (!st || !st.mapImg) return; if (s.big) { s.big.remove(); s.big = null; return; }
    const cv = document.createElement('canvas'), W = 900; cv.width = cv.height = W; const g = cv.getContext('2d'), k = W / (HALF * 2);
    const draw = () => { g.drawImage(st.mapImg, 0, 0, W, W); g.textAlign = 'center';
      for (const p of PLACES) { const x = (p.x + HALF) * k, y = (p.z + HALF) * k; g.font = '22px sans-serif'; g.fillText(p.icon, x, y + 7); g.font = 'bold 13px Nunito, sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000a'; g.strokeText(p.name, x, y + 24); g.fillStyle = '#fff'; g.fillText(p.name, x, y + 24); }
      for (const m of markers(rt)) { const x = (m.x + HALF) * k, y = (m.z + HALF) * k; g.fillStyle = m.c; g.beginPath(); g.arc(x, y, m.big ? 11 : 7, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); if (m.icon) { g.font = '20px sans-serif'; g.fillText(m.icon, x, y - 14); } if (m.name) { g.font = 'bold 13px Nunito'; g.fillStyle = '#fff'; g.fillText(m.name, x, y - 12); } }
      const me = ppos(rt); g.fillStyle = '#ff5a8a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc((me.x + HALF) * k, (me.z + HALF) * k, 10, 0, Math.PI * 2); g.fill(); g.stroke(); g.font = 'bold 14px Nunito'; g.fillStyle = '#fff'; g.fillText('YOU', (me.x + HALF) * k, (me.z + HALF) * k - 14); };
    draw();
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * HALF * 2 - HALF, z = (e.clientY - r.top) / r.height * HALF * 2 - HALF; s.wp = s.wp && Math.hypot(s.wp.x - x, s.wp.z - z) < 12 ? null : { x, z }; draw(); play('blip', 0.5); });
    s.big = mk('div', 'k8-big', cv, mk('p', '', 'Click to set a 📍 waypoint (click it again to remove it) · M or Esc to close'));
    s.big.addEventListener('click', e => { if (e.target === s.big) bigMap(rt); });
    rt.kit.ui.appendChild(s.big); if (document.pointerLockElement) document.exitPointerLock();
  }

  /* ---------- sound: engines, sirens, the sea, the wind and the city */
  let amb = null;
  function ambience(rt, st, dt) {
    const c = audio(); if (!c) return; const A = Fizz.Audio;
    if (!amb) {
      const mkNoise = (type, f, q) => { const src = c.createBufferSource(); src.buffer = A.noiseBuf; src.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = c.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(A.master); src.start(); return { src, g, fl }; };
      const eng = c.createOscillator(), eg = c.createGain(), ef = c.createBiquadFilter(); eng.type = 'sawtooth'; ef.type = 'lowpass'; ef.frequency.value = 500; eg.gain.value = 0; eng.connect(ef); ef.connect(eg); eg.connect(A.master); eng.start();
      const sir = c.createOscillator(), sg = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); sir.type = 'triangle'; sir.frequency.value = 760; lfo.frequency.value = 1.6; lg.gain.value = 260; lfo.connect(lg); lg.connect(sir.frequency); sg.gain.value = 0; sir.connect(sg); sg.connect(A.master); sir.start(); lfo.start();
      amb = { sea: mkNoise('lowpass', 420), wind: mkNoise('bandpass', 900, 0.5), city: mkNoise('lowpass', 260), eng, eg, sg, sir };
    }
    const me = ppos(rt), t = c.currentTime + 0.1;
    const seaV = clamp(1 - (190 - me.x) / 60, 0, 1) * 0.22 * (0.7 + 0.3 * Math.sin(performance.now() / 1300));
    amb.sea.g.gain.setTargetAtTime(seaV, t, 0.3); amb.wind.g.gain.setTargetAtTime(clamp((me.y - 10) / 25, 0, 1) * 0.12, t, 0.5);
    amb.city.g.gain.setTargetAtTime(Math.abs(me.x) < 100 && Math.abs(me.z) < 100 ? 0.07 : 0.015, t, 0.6);
    const d = rt.kit.driving, sp = d ? Math.abs(d.st.speed !== undefined ? d.st.speed : d.st.vel ? d.st.vel.length() : 0) : 0;
    amb.eg.gain.setTargetAtTime(d ? 0.05 + sp * 0.003 : 0, t, 0.15); amb.eng.frequency.setTargetAtTime((d && d.c && d.c.copter ? 40 : 46) + sp * 5, t, 0.1);
    void dt; void st;
  }
  function siren(v) { if (amb) amb.sg.gain.setTargetAtTime(v, Fizz.Audio.ctx.currentTime + 0.05, 0.2); }
  function stopAmb() { if (!amb) return; try { for (const k of ['sea', 'wind', 'city']) amb[k].src.stop(); amb.eng.stop(); amb.sir.stop(); } catch (e) { /* */ } amb = null; }
  function playHorn(v) { const c = audio(); if (!c) return; const A = Fizz.Audio, t = c.currentTime; A.tone(392, t, 0.35, 'square', 0.1 * (v || 1) * 2); A.tone(494, t, 0.35, 'square', 0.08 * (v || 1) * 2); }
  function oof(v) { const c = audio(); if (!c) return; const A = Fizz.Audio, t = c.currentTime, f = 260 + Math.random() * 160; A.fm(f, f * 0.55, t, 0.28, 'sawtooth', 0.12 * (v || 1), 26, 30, null, 1400); }
  K8.oof = oof; K8.playHorn = playHorn; K8.explode = (rt, p) => explode(rt, p, true);

  function cityTick(rt, st, dt) {
    const s = S(rt), THREE = T();
    trafficTick(rt, st, dt); peopleTick(rt, st, dt); policeTick(rt, st, dt);
    for (const p of s.props) { if (p.gone) continue; p.mesh.position.copy(p.body.position); p.mesh.quaternion.copy(p.body.quaternion); if (p.body.position.y < -30) { p.body.position.set(...p.home); p.body.velocity.set(0, 0, 0); } }
    // goal!
    if (st.ball && !st.ball.gone) { const b = st.ball.body.position; for (const [gx, gz] of st.goals) if (Math.abs(b.x - gx) < 1.2 && Math.abs(b.z - gz) < 3.4 && b.y < 2.6) { banner(rt, '⚽ GOAL!', 2); rt.burst(new THREE.Vector3(b.x, b.y + 1, b.z), 'confetti'); play('win', 0.6); b.set(-125, 2, 60); st.ball.body.velocity.set(0, 0, 0); } }
    const t = performance.now() / 1000;
    for (const a of st.anim) {
      if (a.wheel) { a.wheel.rotation.z = t * 0.15; for (const ch of a.wheel.children) if (ch.userData.a !== undefined) ch.rotation.z = -t * 0.15; }
      if (a.spin) { if (a.axis === 'y') a.spin.rotation.y = t * a.speed; else a.spin.rotation.z = t * a.speed; }
      if (a.smoke && Math.random() < dt * 1.2 && ppos(rt).distanceTo(new THREE.Vector3(...a.smoke)) < 160) rt.burst(new THREE.Vector3(...a.smoke), 'smoke');
    }
    // the sun's shadows follow the player
    if (!st.sun) rt.scene.traverse(o => { if (!st.sun && o.isDirectionalLight && o.userData.isSun) st.sun = o; });
    if (st.sun && st.sun.parent) { const me = ppos(rt), lw = st.sun.getWorldPosition(new THREE.Vector3()), tw = st.sun.target.getWorldPosition(new THREE.Vector3()), dir = tw.sub(lw).normalize(); const want = me.clone().addScaledVector(dir, -70); const par = st.sun.parent; if (par.parent) par.parent.worldToLocal(want); par.position.copy(want); }
    if (st.sea) { const me = ppos(rt); st.sea.position.x = me.x; st.sea.position.z = me.z; st.sea.position.y = SEA - 0.02 + Math.sin(t * 0.8) * 0.06; }
    if (st.mini && (st.mt = (st.mt || 0) + dt) > 0.05) { st.mt = 0; drawMini(rt, st); }
    const stars = Math.floor(s.heat); st.starsEl.textContent = stars ? '⭐'.repeat(stars) : ''; st.starsEl.style.display = stars ? '' : 'none'; st.starsEl.classList.toggle('on', stars > 0);
    st.moneyEl.textContent = '🪙 ' + K.money(rt);
    if ((st.saveT = (st.saveT || 0) + dt) > 3) { st.saveT = 0; save('money', K.money(rt)); }
    ambience(rt, st, dt);
    if (rt.player && rt.player.body && rt.player.body.position.y < -25) { rt.setWorldPos(rt.player, new L.Vec(-20, 3, 12)); rt.player.body.velocity.set(0, 0, 0); }
  }

  /* =====================================================================
   * THE COURIER: a floppy bubble who can ragdoll, dive, grab and pull friends
   * ===================================================================== */
  K.def('Courier', {
    label: 'Floppy courier', cat: 'Player', icon: '🫧', color: '#ff8fb8',
    desc: 'Put this on the player (with Wobbly body). R = flop like a ragdoll (Space to get up), C = dive, F = throw what you carry. Big hits, falls and explosions flop you too. Hold the mouse on a friend to grab and pull them. Shows the controls at the start.',
    defaults: { help: true, title: 'Bubble Post' },
    fields: [{ k: 'help', label: 'Controls card', type: 'bool', text: 'Show the controls at the start' }, { k: 'title', label: 'Title on the card', type: 'text' }],
    init(rt, o, c, st) {
      css(); const s = S(rt); s.courier = { o, c, st };
      const THREE = T(); st.piv = new THREE.Group(); const kids = o.node.children.slice(); o.node.add(st.piv); for (const k of kids) if (!k.isCamera) st.piv.attach(k);
      if (rt._k8world) setTimeout(() => applyWorld(rt, rt._k8world), 50); else showHelp(rt, c);
      if (o.body) o.body.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 15 && !rt.kit.driving) flop(rt, 2, o.body.velocity.x * 0.5, 2, o.body.velocity.z * 0.5); });
    },
    update(rt, o, c, st, dt) { courierTick(rt, o, c, st, dt); }
  });
  /* ---------------- worlds: your own, a group's (with a code), or everyone's */
  const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  function closeNet(rt) { const n = rt.net; if (!n) return; for (const av of n.avatars.values()) { try { rt.destroyObj(av.o); } catch (e) { /* */ } if (av.tag) av.tag.remove(); } try { n.close(); } catch (e) { /* */ } rt.net = null; }
  function applyWorld(rt, w, name) {
    const s = S(rt); s.world = w; rt._k8world = w;
    if (name) { try { localStorage.setItem('fizz-net-name', name); } catch (e) { /* */ } }
    const online = rt.project.multiplayer && rt.project.multiplayer.enabled && K.netConfig(rt.project);
    if (w.kind === 'own' || !online) closeNet(rt);
    else { const room = w.kind === 'everyone' ? 'city' : 'group-' + w.code; if (!rt.net || rt.net.room !== room) K.netJoin(rt, room); if (rt.net && name) rt.net.name = name; }
    if (w.kind === 'group') { banner(rt, '🔑 Your world code: ' + w.code, 3.5); toast(rt, 'Tell your friends the code ' + w.code + ' so they can join your world!', 6); }
    if (w.kind === 'join') toast(rt, '👥 You joined world ' + w.code + '!', 3);
    if (w.kind === 'everyone') toast(rt, '🌍 You are in everyone\'s world', 3);
    if (w.kind === 'own') toast(rt, '🏠 Your own world: just you', 3);
  }
  K8.applyWorld = applyWorld; K8.closeNet = closeNet; K8.worldLabel = w => worldLabel(w); K8.showWorldPicker = (rt, c, again) => showHelp(rt, c, again);
  function worldLabel(w) { return !w ? '' : w.kind === 'own' ? '🏠 My world' : w.kind === 'everyone' ? '🌍 Everyone' : '👥 World ' + w.code; }
  function showHelp(rt, c, again) {
    const s = S(rt); if (s.picker) return;
    const k = (a, b) => mk('div', '', mk('kbd', '', a), b);
    const close = () => { card.remove(); s.picker = null; play('pop', 0.6); };
    const online = rt.project.multiplayer && rt.project.multiplayer.enabled && K.netConfig(rt.project);
    let saved = ''; try { saved = localStorage.getItem('fizz-net-name') || ''; } catch (e) { /* */ }
    const name = mk('input'); name.placeholder = 'Your name'; name.maxLength = 16; name.value = saved.replace(/^(Courier|Player) \d+$/, ''); name.style.cssText = 'height:42px;border-radius:12px;border:3px solid #2a1a40;padding:0 12px;font:800 16px Nunito,sans-serif;width:180px;background:#fff;color:#2a1a40';
    const code = mk('input'); code.placeholder = 'CODE'; code.maxLength = 4; code.style.cssText = 'height:42px;width:90px;border-radius:12px;border:3px solid #2a1a40;text-align:center;font:400 22px "Lilita One",Nunito,sans-serif;text-transform:uppercase;background:#fff;color:#2a1a40';
    const nm = () => name.value.trim() || ('Courier ' + Math.floor(100 + Math.random() * 900));
    const go = (w) => { close(); applyWorld(rt, w, nm()); };
    const big = (icon, title, sub, fn, col) => { const b = mk('button', '', mk('div', '', icon + ' ' + title), mk('small', '', sub)); b.style.cssText = 'height:auto;min-height:64px;padding:8px 12px;text-align:left;background:' + col + ';display:flex;flex-direction:column;gap:2px'; b.querySelector('small').style.cssText = 'font:700 12px Nunito,sans-serif;opacity:.8'; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
    const join = () => { const cd = code.value.toUpperCase().replace(/[^A-Z]/g, ''); if (cd.length !== 4) { code.style.borderColor = '#e8323c'; code.focus(); return; } go({ kind: 'join', code: cd }); };
    code.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join(); }); name.addEventListener('keydown', e => e.stopPropagation());
    const picks = mk('div', 'g');
    picks.append(big('🏠', 'My own world', 'Just you. Nobody else can come in.', () => go({ kind: 'own' }), '#ffd166'));
    if (online) {
      picks.append(big('👥', 'Make a group world', 'Get a code. Only friends with the code can join.', () => { let cd = ''; for (let i = 0; i < 4; i++) cd += CODE_CH[Math.floor(Math.random() * CODE_CH.length)]; go({ kind: 'group', code: cd }); }, '#7bd389'),
        (() => { const row = mk('div', ''); row.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:4px'; const j = mk('button', '', 'Join'); j.style.cssText = 'height:42px;background:#5cc8ff'; j.addEventListener('click', e => { e.stopPropagation(); join(); }); row.append(code, j); const box = mk('div', 'joinbox', mk('div', '', '🔑 Join a group world'), mk('small', '', 'Type your friend\'s code:'), row); box.style.cssText = 'border:3px solid #2a1a40;border-radius:14px;padding:8px 12px;background:#a9e4ff;font:800 15px Nunito,sans-serif'; box.querySelector('small').style.cssText = 'font:700 12px Nunito,sans-serif;opacity:.8'; return box; })(),
        big('🌍', 'Everyone\'s world', 'Play with anyone who is online right now.', () => go({ kind: 'everyone' }), '#ffb3cf'));
    }
    const card = mk('div', 'k8-help', mk('div', 'card', mk('h1', '', '📮 ' + (c.title || 'Bubble Post')), again ? null : mk('div', '', 'Your job: deliver packages! Grab the package at the 🟡 yellow beacon and bring it to the 🟢 green beacon at its address. Every delivery pays coins, then the next package appears. Don\'t break it, don\'t lose it, don\'t blow it up!'),
      online ? mk('div', '', mk('b', '', 'Your name: '), name) : null, mk('h3', '', again ? 'Change world' : 'Pick a world'), picks,
      again ? null : mk('div', 'g', k('WASD', 'Walk (Shift runs)'), k('Space', 'Jump / get up'), k('Mouse hold', 'Grab: boxes, ledges, cars, friends'), k('E', 'Pick up a package / get in'), k('F', 'Throw'), k('R', 'Flop like a ragdoll'), k('C', 'Dive'), k('M', 'Big map'), k('V', 'Talk (people near you hear)'), k('H', 'Horn'), k('N', 'Change world'), k('T', 'Chat'))));
    if (again) { const x = mk('button', '', 'Cancel'); x.addEventListener('click', e => { e.stopPropagation(); close(); }); card.firstChild.append(x); }
    card.addEventListener('keydown', e => e.stopPropagation());
    s.picker = card; rt.kit.ui.appendChild(card); if (document.pointerLockElement) document.exitPointerLock();
  }
  /** flop the local courier: secs on the floor, then a push */
  function flop(rt, secs, vx, vy, vz, dive, explosion) {
    if (K8.onFlop) { const r = K8.onFlop(rt, secs, vx, vy, vz, dive, explosion); if (r !== false && r !== undefined) return r; }
    const s = S(rt), o = rt.player; if (!o || !o.body || rt.kit.driving) return;
    if (!s.fl) { oof(1); play('punch', 0.5); }
    s.fl = { t: 0, min: secs || 1.4, dive: !!dive, roll: 0 };
    if (o.ctrl) o.ctrl.canMove = false;
    const b = o.body; b.velocity.x += vx || 0; b.velocity.y += vy || 0; b.velocity.z += vz || 0; b.wakeUp();
    s.flyV = [b.velocity.x, b.velocity.z];
  }
  K8.flop = flop;
  function getUp(rt) { if (K8.onGetUp && K8.onGetUp(rt)) return; const s = S(rt), o = rt.player; s.fl = null; if (o && o.ctrl) o.ctrl.canMove = true; play('jump', 0.4); }
  function courierTick(rt, o, c, st, dt) {
    const s = S(rt), b = o.body, THREE = T(); if (!b) return;
    if (!o.ctrl) { if (!st.warned) { st.warned = true; rt.log('"Floppy courier" only works on the player (an object with a Player Controller).', 'tip'); } return; }
    const piv = st.piv, t = performance.now() / 1000;
    if (s.fl) {
      const f = s.fl; f.t += dt;
      // keep sliding: the controller would stop us at once
      const g = o.ctrl && o.ctrl.grounded; if (s.flyV) { const k = g ? Math.exp(-3 * dt) : Math.exp(-0.2 * dt); s.flyV[0] *= k; s.flyV[1] *= k; b.velocity.x = s.flyV[0]; b.velocity.z = s.flyV[1]; }
      const hs = Math.hypot(b.velocity.x, b.velocity.z);
      f.roll += hs * dt * 1.6;
      const dir = Math.atan2(b.velocity.x, b.velocity.z);
      piv.rotation.set(-Math.PI / 2 + Math.sin(f.roll) * 0.25, 0, f.roll, 'XYZ'); piv.position.y = -0.45;
      void dir;
      flail(o, t, 1.4);
      if (f.t > f.min && (rt.keys.has('space') || f.t > f.min + 2.5) && hs < 2) getUp(rt);
    } else {
      piv.rotation.x *= Math.exp(-10 * dt); piv.rotation.z *= Math.exp(-10 * dt); piv.position.y *= Math.exp(-10 * dt);
      // a little wobble while walking
      const hs = Math.hypot(b.velocity.x, b.velocity.z); piv.rotation.z += Math.sin(t * 11) * Math.min(1, hs / 8) * 0.06 * dt * 20 * 0.05;
      if (!o.ctrl.grounded && b.velocity.y < -17) s.fallFast = true; else if (o.ctrl.grounded && s.fallFast) { s.fallFast = false; flop(rt, 1.6, 0, 0, 0); }
      if (!o.ctrl.grounded) flail(o, t, 0.4);
    }
    // heavy packages slow you down
    const pk = s.job && s.job.carried ? s.job.type : null; if (o.ctrl) { if (o.ctrl.baseWalk === undefined) { o.ctrl.baseWalk = o.ctrl.walkSpeed; o.ctrl.baseRun = o.ctrl.runSpeed; } const m = pk && pk.heavy ? 0.45 : 1; o.ctrl.walkSpeed = o.ctrl.baseWalk * m; o.ctrl.runSpeed = o.ctrl.baseRun * m; }
    // pulled by a friend
    if (s.pull && performance.now() < s.pull.until && !rt.kit.driving) { const p = s.pull, dx = p.x - b.position.x, dy = p.y - b.position.y, dz = p.z - b.position.z; b.velocity.x += (dx * 9 - b.velocity.x) * Math.min(1, dt * 6); b.velocity.y += (dy * 9 - b.velocity.y) * Math.min(1, dt * 6); b.velocity.z += (dz * 9 - b.velocity.z) * Math.min(1, dt * 6); if (s.flyV) { s.flyV[0] = b.velocity.x; s.flyV[1] = b.velocity.z; } }
    pullTick(rt, o, dt);
    if (rt.net && (!s.world || s.world.kind === 'own')) closeNet(rt);
    if (s.city && s.city.worldEl) s.city.worldEl.textContent = worldLabel(s.world) + (rt.net ? ' · ' + K.playersOnline(rt) + ' online' : '');
    // multiplayer: tell everyone about my flop and my vehicle
    if (rt.net) { const d = rt.kit.driving, n = d ? d.o.node : null; rt.net.meta = Object.assign(rt.net.meta || {}, { fl: s.fl ? 1 : 0, v: n ? [d.o.name, +n.position.x.toFixed(2), +n.position.y.toFixed(2), +n.position.z.toFixed(2), +n.rotation.y.toFixed(2)] : 0, pk: s.job && (s.job.carried || s.job.stowed) ? s.job.type.icon : 0 }); remotes(rt, dt); }
    void THREE;
  }
  function flail(o, t, amt) {
    const rig = K.entry(o, 'Rig'), find = nm => rt0(o).objects.find(x => x.name === nm && isUnder(x, o));
    const st = o._k8limbs || (o._k8limbs = { aL: find((rig && rig.c.armL) || 'Arm L'), aR: find((rig && rig.c.armR) || 'Arm R'), lL: find((rig && rig.c.legL) || 'Leg L'), lR: find((rig && rig.c.legR) || 'Leg R') });
    if (st.aL) st.aL.node.rotation.z = -0.4 - Math.abs(Math.sin(t * 13)) * amt; if (st.aR) st.aR.node.rotation.z = 0.4 + Math.abs(Math.sin(t * 13 + 1)) * amt;
    if (st.lL) st.lL.node.rotation.x = Math.sin(t * 15) * amt * 0.7; if (st.lR) st.lR.node.rotation.x = -Math.sin(t * 15) * amt * 0.7;
  }
  const rt0 = o => o.rt || o.runtime || K8._rt;
  function isUnder(x, o) { let p = x.parentObj || (x.node && x.node.parent && x.node.parent.userData.rto); let n = x.node && x.node.parent; while (n) { if (n.userData && n.userData.rto === o) return true; n = n.parent; } void p; return false; }
  /** grabbing a friend: hold a mouse button while looking at them */
  function pullTick(rt, o, dt) {
    const s = S(rt), n = rt.net; if (!n || s.fl || rt.kit.driving) { s.grabbing = null; return; }
    const held = rt.keys.has('mouse') || rt.keys.has('rightmouse');
    if (!held) { if (s.grabbing) s.grabbing = null; return; }
    const THREE = T(), cam = rt.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    const me = ppos(rt);
    if (!s.grabbing) { for (const [pid, av] of n.avatars) { if (!av.o.visible) continue; const d = av.cur.clone().sub(me); const dist = d.length(); if (dist < 2.8 && d.normalize().dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) > 0.4) { s.grabbing = pid; play('pop', 0.5); toast(rt, '🫳 You grabbed ' + (av.name || 'a friend') + '!', 1.5); break; } } }
    if (s.grabbing) { s.pullT = (s.pullT || 0) - dt; if (s.pullT <= 0) { s.pullT = 0.1; const hand = me.clone().addScaledVector(new THREE.Vector3(dir.x, Math.max(dir.y, -0.2), dir.z).normalize(), 1.5); hand.y += 0.4; K.netSend(rt, '__k8 pull', { to: s.grabbing, x: +hand.x.toFixed(2), y: +hand.y.toFixed(2), z: +hand.z.toFixed(2), name: n.name, from: n.id }); } }
  }
  /** other players: their flops and the vehicles they drive */
  function remotes(rt, dt) {
    const n = rt.net, THREE = T(); if (!n) return;
    for (const [pid, av] of n.avatars) {
      const ps = (n.tree.players || {})[pid], m = ps && ps.m ? ps.m : {};
      if (!av.k8) { av.k8 = { piv: new THREE.Group() }; const kids = av.o.node.children.slice(); av.o.node.add(av.k8.piv); for (const k of kids) av.k8.piv.attach(k); const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.6), new THREE.MeshLambertMaterial({ color: '#d9a066' })); box.position.set(0, 0.2, 0.7); box.visible = false; av.k8.piv.add(box); av.k8.box = box; }
      const pv = av.k8.piv;
      if (m.fl) { pv.rotation.x = lerp(pv.rotation.x, -Math.PI / 2, Math.min(1, dt * 8)); pv.rotation.z += dt * 3; pv.position.y = lerp(pv.position.y, -0.5, dt * 8); } else { pv.rotation.x *= Math.exp(-8 * dt); pv.rotation.z *= Math.exp(-8 * dt); pv.position.y *= Math.exp(-8 * dt); }
      av.k8.box.visible = !!m.pk;
      if (m.v && Array.isArray(m.v)) { const d = rt.kit.driving; const veh = av.k8.veh && av.k8.veh.name === m.v[0] ? av.k8.veh : (av.k8.veh = rt.findByName(m.v[0])); if (veh && !(d && d.o === veh)) { const cur = veh.node.position; const k = 1 - Math.exp(-10 * dt); rt.setWorldPos(veh, new L.Vec(lerp(cur.x, m.v[1], k), lerp(cur.y, m.v[2], k), lerp(cur.z, m.v[3], k)), true); let dy = m.v[4] - veh.node.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; veh.node.rotation.y += dy * k; } av.o.node.visible = false; av.tag.style.opacity = '0.6'; } else { if (av.k8.veh) av.k8.veh = null; av.o.node.visible = true; av.tag.style.opacity = ''; }
    }
  }

  /* =====================================================================
   * DELIVERY JOBS
   * ===================================================================== */
  const TYPES = [
    { k: 'box', name: 'Parcel', icon: '📦', color: '#d9a066', size: [0.7, 0.5, 0.7], mass: 4, pay: 1 },
    { k: 'fragile', name: 'Fragile vase', icon: '🏺', color: '#9ad1ff', size: [0.5, 0.8, 0.5], mass: 3, pay: 1.6, fragile: 2.6 },
    { k: 'pizza', name: 'Hot pizza', icon: '🍕', color: '#ffcc66', size: [0.8, 0.2, 0.8], mass: 2, pay: 1.3, timeMul: 0.6 },
    { k: 'piano', name: 'Piano', icon: '🎹', color: '#2b2b33', size: [1.6, 1.2, 0.8], mass: 70, pay: 2.3, heavy: true },
    { k: 'balloon', name: 'Party balloons', icon: '🎈', color: '#ff5a8a', size: [0.6, 0.6, 0.6], mass: 1, pay: 1.5, float: true },
    { k: 'tnt', name: 'Fireworks (TNT!)', icon: '🧨', color: '#e8323c', size: [0.6, 0.6, 0.6], mass: 3, pay: 2.1, fragile: 1.6, boom: true },
    { k: 'fish', name: 'Giant fish', icon: '🐟', color: '#7fb3d5', size: [1.4, 0.4, 0.5], mass: 6, pay: 1.2 },
    { k: 'cake', name: 'Ice cream cake', icon: '🍦', color: '#ffd1e8', size: [0.6, 0.5, 0.6], mass: 2, pay: 1.5, timeMul: 0.75, fragile: 3.5 },
    { k: 'tv', name: 'Giant TV', icon: '📺', color: '#3d3d48', size: [1.5, 1, 0.3], mass: 25, pay: 1.9, heavy: true, fragile: 1.4 },
    { k: 'trophy', name: 'Gold trophy', icon: '🏆', color: '#ffd32a', size: [0.5, 0.9, 0.5], mass: 5, pay: 1.7 }];
  K8.TYPES = TYPES;
  K.def('CourierJobs', {
    label: 'Package deliveries', cat: 'Gameplay', icon: '📦', color: '#ffd166',
    desc: 'There is always a package to deliver: pick it up at the yellow beacon and bring it to the green beacon at its address, then the next one appears. Some packages break, float away, are super heavy or explode. Needs Courier City for the addresses.',
    defaults: { pay: 1, time: 1 },
    fields: [{ k: 'pay', label: 'Pay multiplier', type: 'number', step: 0.1, min: 0 }, { k: 'time', label: 'Time multiplier', type: 'number', step: 0.1, min: 0.2 }],
    init(rt, o, c, st) { css(); const s = S(rt); s.jobsC = c; s.hud = mk('div', 'k8-hud'); rt.kit.ui.appendChild(s.hud); s.nextT = setTimeout(function first() { if (rt.k8 !== s) return; if (bp2(rt) && K8.holdJobs && K8.holdJobs(rt)) { s.nextT = setTimeout(first, 1500); return; } if (!s.job) nextJob(rt); }, 1500); const THREE = T();
      s.beacon = new THREE.Group(); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 80, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#7bd389', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })); cyl.position.y = 40; const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.25, 6, 32), new THREE.MeshBasicMaterial({ color: '#7bd389' })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; s.beacon.add(cyl, ring); s.beacon.visible = false; rt.scene.add(s.beacon);
      s.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 4), new THREE.MeshBasicMaterial({ color: '#ffd166' })); s.arrow.geometry.rotateX(Math.PI / 2); s.arrow.visible = false; rt.scene.add(s.arrow); },
    update(rt, o, c, st, dt) { jobsTick(rt, dt); },
    always: true,
    dispose(rt) { const s = S(rt); if (s.hud) s.hud.remove(); if (s.beacon) rt.scene.remove(s.beacon); if (s.arrow) rt.scene.remove(s.arrow); }
  });
  /** the next delivery: picked up near you (or at HQ), delivered somewhere across town */
  function nextJob(rt) {
    const s = S(rt), c = s.jobsC || {}, me = ppos(rt);
    const ty = s.stats.done === 0 ? TYPES[0] : TYPES[Math.floor(Math.random() * TYPES.length)];
    const hq = PLACES[0], nearHQ = Math.hypot(me.x - hq.x, me.z - hq.z) < 90;
    const from = nearHQ ? hq : PLACES.slice().sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))[0];
    const far = PLACES.filter(p => p !== from && Math.hypot(p.x - from.x, p.z - from.z) > (s.stats.done < 2 ? 40 : 70));
    const close = far.filter(p => Math.hypot(p.x - from.x, p.z - from.z) < (s.stats.done < 2 ? 130 : s.stats.done < 6 ? 260 : 900));
    const pool = close.length ? close : far, to = pool[Math.floor(Math.random() * pool.length)];
    const d = Math.hypot(from.x - to.x, from.z - to.z);
    startJob(rt, { type: ty, from, to, dist: d, pay: Math.round((25 + d * 0.3) * ty.pay * (+c.pay || 1)), time: Math.round((45 + d / 4.2) * (ty.timeMul || 1) * (+c.time || 1)) });
  }
  K8.nextJob = nextJob; K8.startJob = (rt, j) => startJob(rt, j); K8.cancelJob = rt => { const s = S(rt), j = s.job; if (!j) return; s.job = null; if (j.o && !j.o.destroyed) rt.destroyObj(j.o); if (s.beacon) s.beacon.visible = false; if (s.arrow) s.arrow.visible = false; }; K8.endJob = (rt, ok, text) => endJob(rt, ok, text); K8.jobTarget = rt => jobTarget(rt); K8.busted = rt => busted(rt);
  function startJob(rt, j) {
    const s = S(rt);
    const ty = j.type, x = j.from.x + (Math.random() - 0.5) * 3, z = j.from.z + (Math.random() - 0.5) * 3;
    const data = [Fizz.newObject('Package ' + ty.name, [{ type: 'MeshRenderer', shape: 'cube', color: ty.color, style: 'toon' }, { type: 'Collider', shape: 'box' }, { type: 'Rigidbody', mass: ty.mass, bounciness: 0.1, friction: 0.6 }, { type: 'Package' }], { scale: ty.size })];
    const made = rt.instantiate(data, new L.Vec(x, heightAt(x, z) + 2, z), false);
    s.job = Object.assign({}, j, { o: made[0], phase: 'pickup', left: j.time, hp: 100, started: false, born: rt.time });
    play('powerup', 0.5); toast(rt, `📦 New delivery! ${ty.icon} ${ty.name} for ${j.to.icon} ${j.to.name}. Pick it up at the yellow beacon.`, 3.5);
    const b = made[0].body; if (b) b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); const jb = s.job; if (!jb || jb.o !== made[0] || !jb.started) return; if (v > 3.5) { const dmg = (v - 3.5) * 5 * (ty.fragile || 0.35); jb.hp -= dmg; if (dmg > 4) play('hit', 0.4); } });
  }
  function endJob(rt, ok, text) {
    const s = S(rt), j = s.job; if (!j) return;
    s.job = null; if (j.o && !j.o.destroyed) { const p = rt.posOf(j.o); if (!ok) rt.burst(new (T().Vector3)(p.x, p.y, p.z), 'smoke'); rt.destroyObj(j.o); }
    s.beacon.visible = false; s.arrow.visible = false;
    if (ok) { const cond = clamp(j.hp, 0, 100) / 100, bonus = Math.round(j.pay * 0.3 * clamp(j.left / j.time, 0, 1)), pay = Math.round(j.pay * (0.4 + 0.6 * cond)) + bonus; const stars = cond > 0.9 && j.left > 0 ? 3 : cond > 0.6 ? 2 : 1; K.addMoney(rt, pay); s.stats.done++; banner(rt, '⭐'.repeat(stars) + ' DELIVERED! +🪙' + pay, 2.6); play('cash', 0.9); play('win', 0.5); rt.burst(ppos(rt).add(new (T().Vector3)(0, 2, 0)), 'confetti'); rt.vm.broadcast('delivered', pay); }
    else { banner(rt, '💔 ' + (text || 'Job failed'), 2.4); play('lose', 0.6); }
    if (K8.onJobEnd && bp2(rt)) { try { K8.onJobEnd(rt, j, ok); } catch (e) { console.error(e); } }
    clearTimeout(s.nextT); if (!(bp2(rt) && K8.holdJobs && K8.holdJobs(rt))) s.nextT = setTimeout(() => { if (rt.k8 === s && !s.job && rt.player && !(bp2(rt) && K8.holdJobs && K8.holdJobs(rt))) nextJob(rt); }, ok ? 2200 : 3000);
  }
  function jobTarget(rt) { const s = S(rt), j = s.job; if (!j) return null; if (j.phase === 'pickup') { const p = rt.posOf(j.o); return { x: p.x, z: p.z, y: p.y }; } return { x: j.to.x, z: j.to.z, y: heightAt(j.to.x, j.to.z) }; }
  function jobsTick(rt, dt) {
    const s = S(rt), j = s.job, THREE = T(), me = ppos(rt), d = rt.kit.driving;
    if (j && (!j.o || j.o.destroyed)) { s.job = null; return; }
    if (j) {
      const b = j.o.body, pos = j.o.node.getWorldPosition(new THREE.Vector3());
      // stowed in a vehicle: ride on the roof
      if (j.stowed) { if (!d) { j.stowed = false; if (b && !j.o.bodyInWorld) { rt.world.addBody(b); j.o.bodyInWorld = true; } carryStart(rt, j); } else { const vp = d.o.node.getWorldPosition(new THREE.Vector3()), bb = new THREE.Box3().setFromObject(d.o.node); rt.setWorldPos(j.o, new L.Vec(vp.x, bb.max.y + j.type.size[1] / 2 + 0.05, vp.z)); j.o.node.rotation.y = d.o.node.rotation.y; } }
      else if (d && (j.carried || pos.distanceTo(d.o.node.getWorldPosition(new THREE.Vector3())) < 6)) { j.stowed = true; j.carried = false; if (b && j.o.bodyInWorld !== false) { rt.world.removeBody(b); j.o.bodyInWorld = false; } toast(rt, j.type.icon + ' Package loaded!', 1.5); if (j.phase === 'pickup') { j.phase = 'go'; j.started = true; } }
      if (j.carried && b) { const dir = new THREE.Vector3(); rt.camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); const want = me.clone().addScaledVector(dir, 1.25); want.y += 0.25 + Math.sin(performance.now() / 160) * 0.05; if (bp2(rt) && pos.distanceTo(want) > 7) { rt.setWorldPos(j.o, new L.Vec(want.x, want.y, want.z)); b.velocity.set(0, 0, 0); } b.velocity.x = (want.x - b.position.x) * 14; b.velocity.y = (want.y - b.position.y) * 14; b.velocity.z = (want.z - b.position.z) * 14; b.angularVelocity.set(0, 0, 0); b.quaternion.setFromEuler(0, Math.atan2(dir.x, dir.z), Math.sin(performance.now() / 230) * 0.15); if (S(rt).fl) { j.carried = false; toast(rt, '😵 You dropped it!', 1.4); } }
      if (j.type.float && !j.carried && !j.stowed && b && j.started) { b.velocity.y = Math.max(b.velocity.y, 1.6); if (pos.y > heightAt(pos.x, pos.z) + 45) { s.stats.broke++; endJob(rt, false, 'Your balloons floated away 🎈'); return; } }
      if (j.phase === 'pickup' && (j.carried || j.stowed)) { j.phase = 'go'; j.started = true; play('ding', 0.6); }
      if (j.started) { j.left -= dt; if (j.left <= 0) { if (j.type.boom) { const p2 = rt.posOf(j.o); s.stats.boom++; endJob(rt, false, 'The fireworks went off! 🧨'); boom(rt, p2.x, p2.y, p2.z, 9, true); return; } j.left = 0; } }
      if (j.hp <= 0) { const p2 = rt.posOf(j.o); s.stats.broke++; if (j.type.boom) { endJob(rt, false, 'KABOOM! 🧨'); boom(rt, p2.x, p2.y, p2.z, 9, true); } else { play('slam', 0.8); endJob(rt, false, 'The ' + j.type.name + ' broke! 💔'); } return; }
      if (pos.y < -8 || (!j.carried && !j.stowed && pos.y < SEA - 0.6 && heightAt(pos.x, pos.z) < SEA - 1)) { s.stats.broke++; endJob(rt, false, 'The package sank! 🌊'); return; }
      if (j.phase === 'go' && Math.hypot(pos.x - j.to.x, pos.z - j.to.z) < 5.5) { endJob(rt, true); return; }
      const t = jobTarget(rt); s.beacon.visible = true; s.beacon.position.set(t.x, j.phase === 'pickup' ? t.y - 0.4 : t.y, t.z); s.beacon.children.forEach(ch => ch.material.color.set(j.phase === 'pickup' ? '#ffd166' : '#7bd389')); s.beacon.children[1].scale.setScalar(j.phase === 'pickup' ? 0.4 : 1);
      s.arrow.visible = true; const head = d ? d.o.node.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 4, 0)) : me.clone().add(new THREE.Vector3(0, 2.3, 0)); s.arrow.position.copy(head); s.arrow.lookAt(t.x, head.y, t.z); s.arrow.material.color.set(j.phase === 'pickup' ? '#ffd166' : '#7bd389');
      const dist = Math.round(Math.hypot(t.x - me.x, t.z - me.z)), tl = Math.ceil(j.left);
      s.hud.innerHTML = ''; s.hud.append(mk('b', '', j.type.icon + ' ' + j.type.name), mk('div', '', j.phase === 'pickup' ? `📦 Pick it up at ${j.from.name}` : `🏁 Deliver to ${j.to.icon} ${j.to.name}`), mk('div', '', `📍 ${dist} m · ⏱ ${j.started ? Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0') : 'starts when you pick it up'} · 🪙${j.pay}`));
      const bar = mk('div', 'bar', mk('i')); bar.firstChild.style.width = clamp(j.hp, 0, 100) + '%'; bar.firstChild.style.background = j.hp > 60 ? '#7bd389' : j.hp > 30 ? '#ffd166' : '#ff5a5a'; s.hud.append(mk('div', '', 'Condition ' + Math.max(0, Math.round(j.hp)) + '%'), bar);
      if (j.started && j.left <= 0) s.hud.append(mk('div', '', '⌛ Late! Paid less.'));
      s.hud.append(mk('div', '', `✅ ${s.stats.done} delivered`));
    } else {
      s.beacon.visible = false; s.arrow.visible = !!s.wp;
      if (s.wp) { const head = me.clone().add(new THREE.Vector3(0, 1.9, 0)); s.arrow.position.copy(head); s.arrow.lookAt(s.wp.x, head.y, s.wp.z); s.arrow.material.color.set('#ff5a8a'); }
      s.hud.innerHTML = ''; s.hud.append(mk('b', '', '📮 Next package coming…'), mk('div', '', `✅ ${s.stats.done} delivered · 🪙 ${K.money(rt)}`));
    }
  }
  K8.state = S;
  function carryStart(rt, j) { j.carried = true; play('pop', 0.5); }
  K.def('Package', {
    label: 'Package (delivery)', cat: 'Gameplay', icon: '📦', color: '#d9a066', hidden: true,
    desc: 'Made by Delivery jobs. E to pick it up or put it down, F to throw.',
    defaults: {}, fields: [], range: 2.6,
    interact(rt, o) { const s = S(rt), j = s.job; if (!j || j.o !== o) return; if (j.carried) { j.carried = false; play('thud', 0.4); } else carryStart(rt, j); },
    prompt: (rt, o) => { const j = S(rt).job; return j && j.o === o && j.carried ? 'Put down' : 'Pick up'; },
    canInteract: ent => { return true; void ent; }
  });

  /* =====================================================================
   * VEHICLES: boats and helicopters, plus cannons and trampolines
   * ===================================================================== */
  function enterRide(rt, o, c, st) {
    const p = rt.player; if (!p || rt.kit.driving) return;
    if (S(rt).fl) { if (bp2(rt) && K8.forceGetUp) K8.forceGetUp(rt); else getUp(rt); }
    if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; }
    p.node.visible = false;
    rt.kit.driving = { o, c, st, hud: null, ent: { o, c, st, spec: K.specs[c.type] } };
    play('switch', 0.6); rt.vm.broadcast('got in ' + o.name);
  }
  function measure(o, st) { const THREE = T(), box = new THREE.Box3().setFromObject(o.node), wp = o.node.getWorldPosition(new THREE.Vector3()); st.bottom = wp.y - box.min.y; st.halfLen = (box.max.z - box.min.z) / 2; st.halfW = (box.max.x - box.min.x) / 2; }
  function rideCam(rt, st, p, yaw, dist, h, dt, fovAdd) {
    const THREE = T(), k = rt.kit.driving; const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const want = p.clone().addScaledVector(f, -dist).add(new THREE.Vector3(0, h, 0)); k.cpos = k.cpos ? k.cpos.lerp(want, 1 - Math.exp(-5 * dt)) : want;
    const look = p.clone().add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(f, 4);
    k.pose = { pos: k.cpos.clone(), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(k.cpos, look, new THREE.Vector3(0, 1, 0))), fov: 64 + (fovAdd || 0), key: 'drive', blend: 0.5, blendBack: 0.4 };
    if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.6, p.z));
  }
  const keysOf = rt => ({ f: rt.keys.has('w') || rt.keys.has('up'), b: rt.keys.has('s') || rt.keys.has('down'), l: rt.keys.has('a') || rt.keys.has('left'), r: rt.keys.has('d') || rt.keys.has('right'), up: rt.keys.has('space'), dn: rt.keys.has('shift') });
  K.def('Boat', {
    label: 'Boat (drivable on water)', cat: 'Vehicles', icon: '🚤', color: '#5cc8ff',
    desc: 'Press E to get in. W/S throttle, A/D steer, E to get out (splash!). Bobs on the waves and stops at the beach.',
    defaults: { maxSpeed: 20, accel: 8, turn: 1.4, water: -0.3, prompt: 'Drive boat' },
    fields: [{ k: 'maxSpeed', label: 'Top speed', type: 'number', step: 1 }, { k: 'accel', label: 'Acceleration', type: 'number', step: 1 }, { k: 'turn', label: 'Steering', type: 'number', step: 0.1 }, { k: 'water', label: 'Water height', type: 'number', step: 0.1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.speed = 0; st.steer = 0; measure(o, st); },
    update(rt, o, c, st, dt) {
      const THREE = T(), d = rt.kit.driving, me = d && d.o === o, kk = me ? keysOf(rt) : {};
      const thr = (kk.f ? 1 : 0) - (kk.b ? 1 : 0), steer = (kk.l ? 1 : 0) - (kk.r ? 1 : 0);
      st.speed += thr * (+c.accel || 8) * dt; if (!thr) st.speed *= Math.exp(-0.7 * dt); st.speed = clamp(st.speed, -(+c.maxSpeed || 20) * 0.35, +c.maxSpeed || 20);
      st.steer = lerp(st.steer, steer, Math.min(1, dt * 4));
      if (!me && Math.abs(st.speed) < 0.05) { st.speed = 0; }
      const n = o.node; n.rotation.y += st.steer * (+c.turn || 1.4) * dt * clamp(Math.abs(st.speed) / 5, 0.2, 1) * Math.sign(st.speed || 1);
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y)), p = n.getWorldPosition(new THREE.Vector3());
      const nx = p.x + f.x * st.speed * dt, nz = p.z + f.z * st.speed * dt, front = heightAt(nx + f.x * st.halfLen * Math.sign(st.speed || 1), nz + f.z * st.halfLen * Math.sign(st.speed || 1));
      if (front > (+c.water || SEA) - 0.5) { if (Math.abs(st.speed) > 4) play('thud', 0.5); st.speed = -st.speed * 0.3; } else { p.x = nx; p.z = nz; }
      const t = performance.now() / 1000, wy = (+c.water || SEA) + Math.sin(t * 1.7 + p.x * 0.1) * 0.15;
      p.y = wy + st.bottom - 0.35;
      n.rotation.x = Math.sin(t * 1.3 + p.z * 0.1) * 0.05 - Math.abs(st.speed) * 0.006; n.rotation.z = Math.sin(t * 1.1) * 0.05 - st.steer * Math.min(1, Math.abs(st.speed) / 10) * 0.18;
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true);
      if (Math.abs(st.speed) > 6 && Math.random() < dt * 8) rt.burst(p.clone().addScaledVector(f, -st.halfLen), 'splash');
      if (me) rideCam(rt, st, p, n.rotation.y, 9, 3.6, dt, Math.abs(st.speed) * 0.4);
    },
    always: true,
    interact(rt, o, c, st) { if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); play('splash', 0.6); } else enterRide(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Get out' : (c.prompt || 'Drive boat')
  });
  const COPTER_BP2 = {
    label: 'Helicopter', cat: 'Vehicles', icon: '🚁', color: '#ff9d2e',
    desc: 'Press E to get in. Space = up, Shift = down, W/S = forwards/backwards, A/D = turn, E = jump out (it keeps flying… and crashes!). Bumping into things at speed sends it into a spin. Children named "Rotor" spin.',
    defaults: { speed: 22, lift: 9, turn: 1.6, prompt: 'Fly', copter: true },
    fields: [{ k: 'speed', label: 'Top speed', type: 'number', step: 1 }, { k: 'lift', label: 'Climb speed', type: 'number', step: 1 }, { k: 'turn', label: 'Turning', type: 'number', step: 0.1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.vel = new (T().Vector3)(); st.spin = 0; st.speed = 0; measure(o, st); st.rotors = []; o.node.traverse(n => { const ro = n.userData && n.userData.rto; if (ro && ro !== o && /rotor/i.test(ro.name)) st.rotors.push(n); }); st.home = o.node.position.clone(); st.homeRot = o.node.rotation.y; },
    update(rt, o, c, st, dt) {
      const THREE = T(), d = rt.kit.driving, me = d && d.o === o, kk = me ? keysOf(rt) : {}, n = o.node, p = n.getWorldPosition(new THREE.Vector3());
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; st.crash = 0; st.vel.set(0, 0, 0); n.visible = true; n.rotation.set(0, st.homeRot, 0); rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y, st.home.z), true); } return; }
      const ground = Math.max(heightAt(p.x, p.z), st.padY === undefined ? -1e9 : st.padY) + st.bottom, flying = p.y > ground + 0.3;
      st.spin = lerp(st.spin, me || st.crash ? 1 : flying ? 0.7 : 0, dt * 1.5); for (const r of st.rotors) r.rotation.y += st.spin * dt * 30;
      if (!me && !flying && !st.crash) return;
      if (st.crash) {
        // out of control: spinning, smoking, falling
        st.crash += dt; n.rotation.y += dt * 5; n.rotation.z = Math.sin(st.crash * 6) * 0.5; st.vel.y -= 9 * dt; p.addScaledVector(st.vel, dt);
        if (Math.random() < dt * 10) rt.burst(p.clone(), 'smoke');
        if (p.y <= ground + 0.2 || st.crash > 9) { boom(rt, p.x, Math.max(p.y, ground), p.z, 8, false); if (me) { K.exitCar(rt); flop(rt, 3, 0, 14, 0, false, true); } n.visible = false; st.dead = 20; st.speed = 0; return; }
        rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) rideCam(rt, st, p, n.rotation.y, 14, 5, dt, 6); return;
      }
      const yawIn = (kk.l ? 1 : 0) - (kk.r ? 1 : 0), fw = (kk.f ? 1 : 0) - (kk.b ? 1 : 0), up = (kk.up ? 1 : 0) - (kk.dn ? 1 : 0);
      st.yawV = lerp(st.yawV || 0, yawIn * (+c.turn || 1.6), dt * 3); n.rotation.y += st.yawV * dt;
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      const want = f.clone().multiplyScalar(fw * (+c.speed || 22)); want.y = me ? up * (+c.lift || 9) : -6;
      st.vel.lerp(want, Math.min(1, dt * 1.3));
      // a little turbulence: helicopters are wobbly
      if (flying) { const tt = performance.now() / 1000; st.vel.x += Math.sin(tt * 1.7 + p.z) * dt * 1.5; st.vel.z += Math.cos(tt * 1.3 + p.x) * dt * 1.5; st.vel.y += Math.sin(tt * 2.3) * dt * 1.2; }
      st.speed = st.vel.length();
      const np = p.clone().addScaledVector(st.vel, dt);
      const CANNON = C(), res = new CANNON.RaycastResult(), vl = st.vel.length(), mid = p.clone().add(new THREE.Vector3(0, st.bottom + 1.2, 0)), ahead = vl > 0.01 ? mid.clone().addScaledVector(st.vel, (vl * dt + 2.5) / vl) : mid; rt.world.raycastClosest(new CANNON.Vec3(mid.x, mid.y, mid.z), new CANNON.Vec3(ahead.x, ahead.y, ahead.z), { skipBackfaces: true }, res);
      if (res.hasHit && res.hitNormalWorld.y < 0.6 && !(res.body.rto && (res.body.rto === o || res.body.rto.isPlayer || isUnder(res.body.rto, o)))) { if (st.speed > 11 && flying) { st.crash = 0.01; if (K8.sfxHook) K8.sfxHook(rt, 'waah'); play('alarm', 0.6); if (me) banner(rt, '🚨 MAYDAY! MAYDAY!', 2); st.vel.multiplyScalar(-0.4); st.vel.y = 2; return; } st.vel.multiplyScalar(-0.3); play('thud', 0.6); } else p.copy(np);
      { const r2 = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(p.x, p.y + st.bottom + 1.2, p.z), new CANNON.Vec3(p.x, p.y - 0.4, p.z), { skipBackfaces: true }, r2); st.padY = r2.hasHit && r2.hitNormalWorld.y > 0.6 && !(r2.body.rto && (r2.body.rto === o || r2.body.rto.isPlayer || isUnder(r2.body.rto, o))) ? r2.hitPointWorld.y : -1e9; if (p.y < st.padY + st.bottom && st.vel.y <= 0.5) { if (st.vel.y < -12) { st.crash = 0.01; return; } p.y = st.padY + st.bottom; st.vel.y = Math.max(0, st.vel.y); st.vel.x *= 0.9; st.vel.z *= 0.9; } }
      const g2 = heightAt(p.x, p.z) + st.bottom; if (p.y < g2) { if (st.vel.y < -12) { st.crash = 0.01; return; } p.y = g2; st.vel.y = Math.max(0, st.vel.y); st.vel.x *= 0.9; st.vel.z *= 0.9; }
      p.y = Math.min(p.y, 260);
      n.rotation.order = 'YXZ'; n.rotation.x = lerp(n.rotation.x, fw * 0.25 + Math.sin(performance.now() / 300) * 0.02, dt * 3); n.rotation.z = lerp(n.rotation.z, -st.yawV * 0.12 + Math.sin(performance.now() / 410) * 0.03, dt * 3);
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true);
      if (me) rideCam(rt, st, p, n.rotation.y, 12, 4.5, dt, st.vel.length() * 0.3);
    },
    always: true,
    interact(rt, o, c, st) { if (st.dead) return; if (rt.kit.driving && rt.kit.driving.o === o) { const p = o.node.getWorldPosition(new (T().Vector3)()), flying = p.y > heightAt(p.x, p.z) + st.bottom + 3; K.exitCar(rt); const v = st.vel; if (rt.player && rt.player.body) rt.player.body.velocity.set(v.x, v.y, v.z); if (flying) { st.crash = 0.01; banner(rt, '🚁 Nobody is flying it now…', 2); } } else enterRide(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Fly')
  };
  const COPTER_CLASSIC = {
    label: 'Helicopter', cat: 'Vehicles', icon: '🚁', color: '#ff9d2e',
    desc: 'Press E to get in. Space = up, Shift = down, W/S = forwards/backwards, A/D = turn, E = jump out (wheee!). Children named "Rotor" spin.',
    defaults: { speed: 22, lift: 9, turn: 1.6, prompt: 'Fly', copter: true },
    fields: [{ k: 'speed', label: 'Top speed', type: 'number', step: 1 }, { k: 'lift', label: 'Climb speed', type: 'number', step: 1 }, { k: 'turn', label: 'Turning', type: 'number', step: 0.1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.vel = new (T().Vector3)(); st.spin = 0; measure(o, st); st.rotors = []; o.node.traverse(n => { const ro = n.userData && n.userData.rto; if (ro && ro !== o && /rotor/i.test(ro.name)) st.rotors.push(n); }); },
    update(rt, o, c, st, dt) {
      const THREE = T(), d = rt.kit.driving, me = d && d.o === o, kk = me ? keysOf(rt) : {}, n = o.node, p = n.getWorldPosition(new THREE.Vector3());
      const ground = heightAt(p.x, p.z) + st.bottom, flying = p.y > ground + 0.3;
      st.spin = lerp(st.spin, me ? 1 : flying ? 0.6 : 0, dt * 1.5); for (const r of st.rotors) r.rotation.y += st.spin * dt * 30;
      if (!me && !flying) return;
      const yawIn = (kk.l ? 1 : 0) - (kk.r ? 1 : 0), fw = (kk.f ? 1 : 0) - (kk.b ? 1 : 0), up = (kk.up ? 1 : 0) - (kk.dn ? 1 : 0);
      n.rotation.y += yawIn * (+c.turn || 1.6) * dt;
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      const want = f.clone().multiplyScalar(fw * (+c.speed || 22)); want.y = me ? up * (+c.lift || 9) : -6;
      st.vel.lerp(want, Math.min(1, dt * 1.6));
      const np = p.clone().addScaledVector(st.vel, dt);
      const CANNON = C(), res = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(p.x, p.y, p.z), new CANNON.Vec3(np.x + Math.sign(st.vel.x) * 2.5, np.y, np.z + Math.sign(st.vel.z) * 2.5), { skipBackfaces: true }, res);
      if (res.hasHit && !(res.body.rto && (res.body.rto === o || res.body.rto.isPlayer || isUnder(res.body.rto, o)))) { st.vel.multiplyScalar(-0.3); play('thud', 0.6); } else p.copy(np);
      const g2 = heightAt(p.x, p.z) + st.bottom; if (p.y < g2) { p.y = g2; st.vel.y = Math.max(0, st.vel.y); st.vel.x *= 0.9; st.vel.z *= 0.9; }
      p.y = Math.min(p.y, 140);
      n.rotation.x = lerp(n.rotation.x, fw * 0.22, dt * 3); n.rotation.z = lerp(n.rotation.z, -yawIn * 0.15, dt * 3); n.rotation.order = 'YXZ';
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true);
      if (me) rideCam(rt, st, p, n.rotation.y, 12, 4.5, dt, st.vel.length() * 0.3);
    },
    always: true,
    interact(rt, o, c, st) { if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); const v = st.vel; if (rt.player && rt.player.body) { rt.player.body.velocity.set(v.x, v.y, v.z); } } else enterRide(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Fly')
  };
  // Bubble Post 2 has wobbly helicopters that spin out and crash; every other game keeps the original helicopter
  K.def('Copter', Object.assign({}, COPTER_CLASSIC, {
    init(rt, o, c, st) { (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).init(rt, o, c, st); },
    update(rt, o, c, st, dt) { return (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).update(rt, o, c, st, dt); },
    interact(rt, o, c, st) { return (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).interact(rt, o, c, st); },
    prompt: (rt, o, c, st) => (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).prompt(rt, o, c, st)
  }));
  K.def('Launcher', {
    label: 'Cannon (launch the player)', cat: 'Physics', icon: '💥', color: '#e8323c',
    desc: 'Press E to climb in, then BOOM: you fly through the air like a ragdoll. It shoots the way the object faces (its blue arrow), tilted up.',
    defaults: { power: 34, angle: 40, prompt: 'Get in the cannon' },
    fields: [{ k: 'power', label: 'Power', type: 'number', step: 1 }, { k: 'angle', label: 'Angle up (°)', type: 'number', step: 1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    interact(rt, o, c) {
      const p = rt.player; if (!p || !p.body || rt.kit.driving) return; const THREE = T(), at = o.node.getWorldPosition(new THREE.Vector3());
      rt.setWorldPos(p, new L.Vec(at.x, at.y + 1.6, at.z)); p.body.velocity.set(0, 0, 0); play('click', 0.6);
      setTimeout(() => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.node.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; f.normalize(); const a = (+c.angle || 40) * Math.PI / 180, pw = +c.power || 34; rt.setWorldPos(p, new L.Vec(at.x + f.x * 1.5, at.y + 2, at.z + f.z * 1.5)); p.body.velocity.set(0, 0, 0); flop(rt, 2.5, f.x * Math.cos(a) * pw, Math.sin(a) * pw, f.z * Math.cos(a) * pw); rt.burst(at.clone().add(new THREE.Vector3(0, 2, 0)), 'smoke'); rt.burst(at.clone().add(new THREE.Vector3(0, 2, 0)), 'boom'); play('boom', 0.8); rt.shakeAmt = 0.4; rt.shakeDur = rt.shakeT = 0.4; }, 700);
    },
    prompt: (rt, o, c) => c.prompt || 'Get in the cannon'
  });
  K.def('Bouncy', {
    label: 'Trampoline', cat: 'Physics', icon: '🟣', color: '#c58bff',
    desc: 'Land on top of it to bounce up high. Things that fall on it bounce too.',
    defaults: { power: 17 },
    fields: [{ k: 'power', label: 'Bounce power', type: 'number', step: 1 }],
    update(rt, o, c, st) {
      const p = rt.player; if (!p || !p.body || rt.kit.driving) return; const THREE = T(), box = st.box || (st.box = new THREE.Box3().setFromObject(o.node)), b = p.body, half = p.ctrl ? p.ctrl.height / 2 : 1, feet = b.position.y - half;
      if (b.position.x > box.min.x && b.position.x < box.max.x && b.position.z > box.min.z && b.position.z < box.max.z && feet < box.max.y + 0.35 && feet > box.max.y - 0.6 && b.velocity.y <= 0.5) { b.velocity.y = +c.power || 17; if (p.ctrl) { p.ctrl.jumping = true; p.ctrl.lastGrounded = -1; } play('jump', 0.7); Fizz.Audio.tone && audio() && Fizz.Audio.tone(300, Fizz.Audio.ctx.currentTime, 0.25, 'sine', 0.2, 700); }
    }
  });

  /* ---------------- keys and messages */
  K.hook('attach', rt => { css(); K8._rt = rt; });
  K.hook('key', (rt, key) => {
    const s = S(rt), k = rt.kit; if (!k || k.chatInput || rt.ended) return false;
    if (!s.city && !s.jobsC && !s.courier) return false;
    if (key === 'escape' && s.big) { bigMap(rt); return true; }
    if (s.picker) return key !== 'escape' ? true : false;
    if (k.modal && !s.big && !s.menu) return false;
    if (key === 'm' && s.city && s.city.mapImg) { bigMap(rt); return true; }
    if (s.big || s.menu) return true;
    if (s.courier) {
      if (key === 'r' && !k.driving) { if (s.fl) { if (s.fl.t > 0.5) getUp(rt); } else flop(rt, 1, 0, 2, 0); return true; }
      if (key === 'c' && !k.driving && !s.fl && rt.player) { const THREE = T(), dir = new THREE.Vector3(); rt.camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); flop(rt, 1.1, dir.x * 11, 4.5, dir.z * 11, true); return true; }
      if (key === 'f' && s.job && s.job.carried && s.job.o.body) { const THREE = T(), dir = new THREE.Vector3(); rt.camera.getWorldDirection(dir); s.job.carried = false; const b = s.job.o.body; b.velocity.set(dir.x * 13, dir.y * 13 + 4, dir.z * 13); play('whoosh', 0.6); return true; }
      if (key === 'h' && k.driving && bp2(rt) && K8.onHorn && K8.onHorn(rt, k.driving)) return true;
      if (key === 'h' && k.driving && !K.entry(k.driving.o, 'Vehicle')) { playHorn(1); return true; }
      if (key === 'n' && !s.picker) { showHelp(rt, s.courier.c, true); return true; }
    }
    return false;
  });
  K.hook('message', (rt, m, data) => {
    if (typeof m !== 'string' || !m.startsWith('__k8 ') || !data || typeof data !== 'object' || !rt.net || data.from === rt.net.id) return;
    const s = S(rt);
    if (m === '__k8 pull' && data.to === rt.net.id) { if (!s.pull || performance.now() > s.pull.until + 1500) toast(rt, '🫳 ' + (data.name || 'Someone') + ' grabbed you!', 1.5); s.pull = { x: +data.x, y: +data.y, z: +data.z, until: performance.now() + 300 }; if (!s.fl && Math.random() < 0.02) flop(rt, 1, 0, 0, 0); }
    if (m === '__k8 barrel') { const p = s.barrels[+data.i]; if (p) explode(rt, p, false); }
  });
  K.hook('dispose', rt => { const s = rt.k8; if (!s) return; if (s.big) s.big.remove(); if (s.picker) s.picker.remove(); if (s.menu) s.menu.remove(); stopAmb(); rt.k8 = null; });

  K.command((rt, def) => {
    def('wantedLevel', () => Math.floor(S(rt).heat), { global: true });
    def('addWanted', (ctx, t, a) => { heat(rt, a[0] === undefined ? 1 : +a[0]); }, { global: true });
    def('explodeAt', (ctx, t, a) => { const o = t || rt.player; const p = a.length >= 3 ? { x: +a[0], y: +a[1], z: +a[2] } : rt.posOf(o); boom(rt, p.x, p.y, p.z, 9, true); }, { global: true, member: true });
    def('ragdoll', (ctx, t, a) => { flop(rt, a[0] === undefined ? 2 : +a[0], 0, 3, 0); }, { global: true });
    def('deliveries', () => S(rt).stats.done, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit8', fn: FizzKit8Module });
FizzKit8Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
