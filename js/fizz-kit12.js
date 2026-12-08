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
function FizzKit12JModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit12J = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const S = rt => rt.j12 || (rt.j12 = { heat: 0, police: [], fl: null, job: null, offers: [], props: [], barrels: [], peds: [], cars: [], wp: null, pulled: 0, stats: { done: 0, broke: 0, boom: 0 } });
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
.j12-hud{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:40;display:flex;align-items:center;background:#11131cdd;color:#fff;border-radius:999px;padding:0 16px 0 0;font:800 16px Nunito,sans-serif;box-shadow:0 4px 0 #0006;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 440px)}
.j12-hud .tm{background:#ffd23f;color:#11131c;border-radius:999px;padding:5px 14px;margin-right:12px;font:400 22px "Lilita One",Nunito,sans-serif}.j12-hud .tm.late{background:#ff5a5a;color:#fff}
.j12-hud .ob{overflow:hidden;text-overflow:ellipsis}.j12-hud .cd{margin-left:12px;font-size:13px;opacity:.85}
.j12-hud .bar{width:64px;height:9px;border-radius:5px;background:#ffffff33;margin-left:10px;overflow:hidden;display:inline-block}.j12-hud .bar i{display:block;height:100%}
.j12-medal{position:absolute;left:50%;top:18%;transform:translateX(-50%);z-index:60;pointer-events:none;background:#fff8ec;color:#11131c;border:5px solid #11131c;border-radius:24px;padding:14px 26px 16px;text-align:center;box-shadow:0 10px 0 #0006;animation:j12in .45s cubic-bezier(.2,1.6,.4,1)}
.j12-medal h3{margin:0;font:400 34px "Lilita One",Nunito,sans-serif}.j12-medal .m{width:84px;height:84px;margin:8px auto;border-radius:50%;display:grid;place-items:center;font:400 22px "Lilita One",Nunito,sans-serif;border:5px solid #11131c;box-shadow:inset 0 -8px 0 #0002}
.j12-medal .r{display:flex;justify-content:space-between;gap:30px;font:800 16px Nunito,sans-serif;margin-top:4px}.j12-medal.fail{background:#ffe1e1}.j12-medal.fail h3{color:#d62828}
@keyframes j12in{from{transform:translateX(-50%) scale(.3);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
.j12-top{position:absolute;right:14px;top:70px;z-index:40;display:flex;gap:8px;align-items:center;pointer-events:none;font:400 22px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 3px 0 #0007}
.j12-top .pill{background:#1b1340dd;border-radius:14px;padding:6px 12px}.j12-stars{letter-spacing:2px}.j12-stars.on{animation:j12f .5s infinite}
@keyframes j12f{50%{color:#5cc8ff}}
.j12-map{position:absolute;right:14px;bottom:14px;z-index:40;width:190px;height:190px;border-radius:50%;border:5px solid #fff;box-shadow:0 6px 0 #0006;overflow:hidden;background:#3a8;pointer-events:none}
.j12-big{position:absolute;inset:0;z-index:90;background:#0b0820ee;display:grid;place-items:center;pointer-events:auto}
.j12-big canvas{width:min(86vh,92vw);height:min(86vh,92vw);border-radius:18px;border:6px solid #fff;cursor:crosshair}
.j12-big p{position:absolute;bottom:14px;color:#fff;font:700 15px Nunito,sans-serif;margin:0}
.j12-jobs{position:absolute;inset:0;z-index:90;display:grid;place-items:center;background:#0008;pointer-events:auto}
.j12-jobs .card{width:min(620px,94vw);max-height:92%;overflow:auto;background:#fff8ec;border-radius:22px;padding:18px 22px;box-shadow:0 10px 0 #0005;font:700 15px Nunito,sans-serif;color:#2a1a40}
.j12-jobs h2{margin:0 0 8px;font:400 34px "Lilita One",Nunito,sans-serif;color:#ff5a8a}
.j12-jobs .j{display:flex;gap:12px;align-items:center;padding:10px 12px;margin:7px 0;border-radius:14px;background:#fff;border:3px solid #2a1a40;cursor:pointer}.j12-jobs .j:hover{background:#ffe8a8}
.j12-jobs .j i{font-style:normal;font-size:34px}.j12-jobs .j div{flex:1}.j12-jobs .j small{display:block;color:#7a6a90}.j12-jobs .j em{font:400 22px "Lilita One",Nunito,sans-serif;font-style:normal;color:#1f9e5a}
.j12-jobs .row{display:flex;gap:10px;justify-content:flex-end;margin-top:8px}.j12-jobs button{height:42px;padding:0 18px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:800 15px Nunito,sans-serif;cursor:pointer}
.j12-banner{position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:60;font:400 52px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 5px 0 #0008,0 0 30px #ff5a8a;pointer-events:none;white-space:nowrap;animation:j12pop .35s}
@keyframes j12pop{from{transform:translateX(-50%) scale(.3)}to{transform:translateX(-50%) scale(1)}}
.j12-help{position:absolute;inset:0;z-index:95;display:grid;place-items:center;background:#0009;pointer-events:auto}
.j12-help .card{width:min(680px,94vw);max-height:94%;overflow:auto;background:#fff8ec;border-radius:22px;padding:20px 26px;font:700 15px Nunito,sans-serif;color:#2a1a40;box-shadow:0 10px 0 #0005}
.j12-help h1{margin:0;font:400 44px "Lilita One",Nunito,sans-serif;color:#ff5a8a}.j12-help .g{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin:12px 0}
.j12-help kbd{display:inline-block;min-width:22px;padding:1px 7px;border-radius:7px;background:#2a1a40;color:#fff;font:800 13px Nunito,sans-serif;text-align:center;margin-right:6px}
.j12-help button{height:48px;padding:0 26px;border-radius:14px;border:3px solid #2a1a40;background:#7bd389;font:900 18px Nunito,sans-serif;cursor:pointer}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function banner(rt, text, secs) { const b = mk('div', 'j12-banner', text); rt.kit.ui.appendChild(b); setTimeout(() => b.remove(), (secs || 2) * 1000); }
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
    st.topEl = mk('div', 'j12-top'); st.moneyEl = mk('span', 'pill', ''); st.starsEl = mk('span', 'pill j12-stars', ''); st.worldEl = mk('span', 'pill', ''); st.worldEl.style.fontSize = '16px'; st.topEl.append(st.worldEl, st.starsEl, st.moneyEl); rt.kit.ui.appendChild(st.topEl);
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
    if (local) { const i = s.barrels.indexOf(p); if (rt.net && i >= 0) K.netSend(rt, '__j12 barrel', { i, from: myId(rt) }); }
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
    const mini = document.createElement('canvas'); mini.width = mini.height = 190; st.mapEl = mk('div', 'j12-map', mini); st.mini = mini; rt.kit.ui.appendChild(st.mapEl);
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
    s.big = mk('div', 'j12-big', cv, mk('p', '', 'Click to set a 📍 waypoint (click it again to remove it) · M or Esc to close'));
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
    const card = mk('div', 'j12-help', mk('div', 'card', mk('h1', '', '📮 ' + (c.title || 'Bubble Post')), again ? null : mk('div', '', 'Your job: deliver packages! Grab the package at the 🟡 yellow beacon and bring it to the 🟢 green beacon at its address. Every delivery pays coins, then the next package appears. Don\'t break it, don\'t lose it, don\'t blow it up!'),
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
    if (s.grabbing) { s.pullT = (s.pullT || 0) - dt; if (s.pullT <= 0) { s.pullT = 0.1; const hand = me.clone().addScaledVector(new THREE.Vector3(dir.x, Math.max(dir.y, -0.2), dir.z).normalize(), 1.5); hand.y += 0.4; K.netSend(rt, '__j12 pull', { to: s.grabbing, x: +hand.x.toFixed(2), y: +hand.y.toFixed(2), z: +hand.z.toFixed(2), name: n.name, from: n.id }); } }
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
  K.def('IsleJobs', {
    label: 'Package deliveries', cat: 'Gameplay', icon: '📦', color: '#ffd166',
    desc: 'There is always a package to deliver: pick it up at the yellow beacon and bring it to the green beacon at its address, then the next one appears. Some packages break, float away, are super heavy or explode. Needs Courier City for the addresses.',
    defaults: { pay: 1, time: 1 },
    fields: [{ k: 'pay', label: 'Pay multiplier', type: 'number', step: 0.1, min: 0 }, { k: 'time', label: 'Time multiplier', type: 'number', step: 0.1, min: 0.2 }],
    init(rt, o, c, st) { css(); const s = S(rt); s.jobsC = c; s.hud = mk('div', 'j12-hud'); rt.kit.ui.appendChild(s.hud); s.nextT = setTimeout(function first() { if (rt.j12 !== s) return; if (bp2(rt) && K8.holdJobs && K8.holdJobs(rt)) { s.nextT = setTimeout(first, 1500); return; } if (!s.job) nextJob(rt); }, 1500); const THREE = T();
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
    const data = [Fizz.newObject('Package ' + ty.name, [{ type: 'MeshRenderer', shape: 'cube', color: ty.color, style: 'toon' }, { type: 'Collider', shape: 'box' }, { type: 'Rigidbody', mass: ty.mass, bounciness: 0.1, friction: 0.6 }, { type: 'IslePackage' }], { scale: ty.size })];
    const made = rt.instantiate(data, new L.Vec(x, heightAt(x, z) + 2, z), false);
    s.job = Object.assign({}, j, { o: made[0], phase: 'pickup', left: j.time, hp: 100, started: false, born: rt.time });
    play('powerup', 0.5); toast(rt, `📦 New delivery! ${ty.icon} ${ty.name} for ${j.to.icon} ${j.to.name}. Pick it up at the yellow beacon.`, 3.5);
    const b = made[0].body; if (b) b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); const jb = s.job; if (!jb || jb.o !== made[0] || !jb.started) return; if (v > 3.5) { const dmg = (v - 3.5) * 5 * (ty.fragile || 0.35); jb.hp -= dmg; if (dmg > 4) play('hit', 0.4); } });
  }
  /** the big "how did I do?" card after each delivery */
  function medal(rt, ok, m) {
    const s = S(rt); if (s.medalEl) s.medalEl.remove(); clearTimeout(s.medalT);
    let el;
    if (ok) { const kind = m.stars >= 3 ? ['GOLD', '#ffd23f', 'Unbelievable delivery!'] : m.stars === 2 ? ['SILVER', '#d9dee5', 'Pretty good delivery!'] : ['BRONZE', '#e3a36b', 'Well… it got there.'];
      const md = mk('div', 'm', kind[0]); md.style.background = kind[1];
      el = mk('div', 'j12-medal', mk('h3', '', kind[2]), md, mk('div', 'r', mk('span', '', '📦 Condition'), mk('b', '', Math.round(m.cond * 100) + '%')), m.bonus ? mk('div', 'r', mk('span', '', '⏱ Speedy bonus'), mk('b', '', '+🪙' + m.bonus)) : null, mk('div', 'r', mk('span', '', '💰 Cash'), mk('b', '', '+🪙' + m.pay))); }
    else el = mk('div', 'j12-medal fail', mk('h3', '', 'Delivery failed'), mk('div', '', m.text));
    rt.kit.ui.appendChild(el); s.medalEl = el; s.medalT = setTimeout(() => { if (s.medalEl === el) { el.remove(); s.medalEl = null; } }, 3400);
  }
  function endJob(rt, ok, text) {
    const s = S(rt), j = s.job; if (!j) return;
    s.job = null; if (j.o && !j.o.destroyed) { const p = rt.posOf(j.o); if (!ok) rt.burst(new (T().Vector3)(p.x, p.y, p.z), 'smoke'); rt.destroyObj(j.o); }
    s.beacon.visible = false; s.arrow.visible = false;
    if (ok) { const cond = clamp(j.hp, 0, 100) / 100, bonus = Math.round(j.pay * 0.3 * clamp(j.left / j.time, 0, 1)), pay = Math.round(j.pay * (0.4 + 0.6 * cond)) + bonus; const stars = cond > 0.9 && j.left > 0 ? 3 : cond > 0.6 ? 2 : 1; K.addMoney(rt, pay); s.stats.done++; medal(rt, true, { stars, cond, pay, bonus }); play('cash', 0.9); play('win', 0.5); rt.burst(ppos(rt).add(new (T().Vector3)(0, 2, 0)), 'confetti'); rt.vm.broadcast('delivered', pay); }
    else { medal(rt, false, { text: text || 'Job failed' }); play('lose', 0.6); }
    if (K8.onJobEnd && bp2(rt)) { try { K8.onJobEnd(rt, j, ok); } catch (e) { console.error(e); } }
    clearTimeout(s.nextT); if (!(bp2(rt) && K8.holdJobs && K8.holdJobs(rt))) s.nextT = setTimeout(() => { if (rt.j12 === s && !s.job && rt.player && !(bp2(rt) && K8.holdJobs && K8.holdJobs(rt))) nextJob(rt); }, ok ? 2200 : 3000);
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
      const late = j.started && j.left <= 0, tmTxt = j.started ? Math.floor(tl / 60) + ':' + String(Math.max(0, tl) % 60).padStart(2, '0') : '-:--', bar = mk('span', 'bar', mk('i'));
      bar.firstChild.style.width = clamp(j.hp, 0, 100) + '%'; bar.firstChild.style.background = j.hp > 60 ? '#3ddc84' : j.hp > 30 ? '#ffd23f' : '#ff5a5a';
      const key = j.phase + '|' + tmTxt + '|' + dist + '|' + Math.round(j.hp);
      if (s.hudKey !== key) { s.hudKey = key; s.hud.innerHTML = ''; s.hud.append(mk('span', 'tm' + (late ? ' late' : ''), '🏆 ' + (late ? 'LATE' : tmTxt)), mk('span', 'ob', j.phase === 'pickup' ? `Pick up the ${j.type.name.toLowerCase()} ${j.type.icon}` : `Deliver to ${j.to.icon} ${j.to.name}`), mk('span', 'cd', dist + ' m'), bar); }
    } else {
      s.beacon.visible = false; s.arrow.visible = !!s.wp;
      if (s.wp) { const head = me.clone().add(new THREE.Vector3(0, 1.9, 0)); s.arrow.position.copy(head); s.arrow.lookAt(s.wp.x, head.y, s.wp.z); s.arrow.material.color.set('#ff5a8a'); }
      const key = 'idle|' + s.stats.done; if (s.hudKey !== key) { s.hudKey = key; s.hud.innerHTML = ''; s.hud.append(mk('span', 'tm', '📮'), mk('span', 'ob', 'Next parcel coming…'), mk('span', 'cd', `✅ ${s.stats.done} delivered`)); }
    }
  }
  K8.state = S;
  function carryStart(rt, j) { j.carried = true; play('pop', 0.5); }
  K.def('IslePackage', {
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
  function measure(o, st) { const THREE = T(), box = new THREE.Box3().setFromObject(o.node), wp = o.node.getWorldPosition(new THREE.Vector3()); if (box.isEmpty()) box.setFromCenterAndSize(wp.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(2, 1.2, 3)); /* an object with no shape still gets a size */ st.bottom = wp.y - box.min.y; st.halfLen = (box.max.z - box.min.z) / 2; st.halfW = (box.max.x - box.min.x) / 2; }
  function rideCam(rt, st, p, yaw, dist, h, dt, fovAdd) {
    const THREE = T(), k = rt.kit.driving; const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const want = p.clone().addScaledVector(f, -dist).add(new THREE.Vector3(0, h, 0)); k.cpos = k.cpos ? k.cpos.lerp(want, 1 - Math.exp(-5 * dt)) : want;
    const look = p.clone().add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(f, 4);
    k.pose = { pos: k.cpos.clone(), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(k.cpos, look, new THREE.Vector3(0, 1, 0))), fov: 64 + (fovAdd || 0), key: 'drive', blend: 0.5, blendBack: 0.4 };
    if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.6, p.z));
  }
  const keysOf = rt => ({ f: rt.keys.has('w') || rt.keys.has('up'), b: rt.keys.has('s') || rt.keys.has('down'), l: rt.keys.has('a') || rt.keys.has('left'), r: rt.keys.has('d') || rt.keys.has('right'), up: rt.keys.has('space'), dn: rt.keys.has('shift') });
  K.def('IsleBoat', {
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
      const ground = Math.max(heightAt(p.x, p.z), st.padY === undefined ? -1e9 : st.padY) + st.bottom, flying = p.y > ground + 0.3;
      st.spin = lerp(st.spin, me ? 1 : flying ? 0.6 : 0, dt * 1.5); for (const r of st.rotors) r.rotation.y += st.spin * dt * 30;
      if (!me && !flying) return;
      const yawIn = (kk.l ? 1 : 0) - (kk.r ? 1 : 0), fw = (kk.f ? 1 : 0) - (kk.b ? 1 : 0), up = (kk.up ? 1 : 0) - (kk.dn ? 1 : 0);
      n.rotation.y += yawIn * (+c.turn || 1.6) * dt;
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      const want = f.clone().multiplyScalar(fw * (+c.speed || 22)); want.y = me ? up * (+c.lift || 9) : -6;
      st.vel.lerp(want, Math.min(1, dt * 1.6));
      const np = p.clone().addScaledVector(st.vel, dt);
      const CANNON = C(), res = new CANNON.RaycastResult(), vl = st.vel.length(), mid = p.clone().add(new THREE.Vector3(0, st.bottom + 1.2, 0)), ahead = vl > 0.01 ? mid.clone().addScaledVector(st.vel, (vl * dt + 2.5) / vl) : mid; rt.world.raycastClosest(new CANNON.Vec3(mid.x, mid.y, mid.z), new CANNON.Vec3(ahead.x, ahead.y, ahead.z), { skipBackfaces: true }, res);
      if (res.hasHit && res.hitNormalWorld.y < 0.6 && !(res.body.rto && (res.body.rto === o || res.body.rto.isPlayer || isUnder(res.body.rto, o)))) { st.vel.multiplyScalar(-0.3); play('thud', 0.6); } else p.copy(np);
      { const r2 = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(p.x, p.y + st.bottom + 1.2, p.z), new CANNON.Vec3(p.x, p.y - 0.4, p.z), { skipBackfaces: true }, r2); st.padY = r2.hasHit && r2.hitNormalWorld.y > 0.6 && !(r2.body.rto && (r2.body.rto === o || r2.body.rto.isPlayer || isUnder(r2.body.rto, o))) ? r2.hitPointWorld.y : -1e9; if (p.y < st.padY + st.bottom && st.vel.y <= 0.5) { if (st.vel.y < -12) { st.crash = 0.01; return; } p.y = st.padY + st.bottom; st.vel.y = Math.max(0, st.vel.y); st.vel.x *= 0.9; st.vel.z *= 0.9; } }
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
  K.def('IsleCopter', Object.assign({}, COPTER_CLASSIC, {
    init(rt, o, c, st) { (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).init(rt, o, c, st); },
    update(rt, o, c, st, dt) { return (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).update(rt, o, c, st, dt); },
    interact(rt, o, c, st) { return (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).interact(rt, o, c, st); },
    prompt: (rt, o, c, st) => (bp2(rt) ? COPTER_BP2 : COPTER_CLASSIC).prompt(rt, o, c, st)
  }));
  K.def('IsleCannon', {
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
  K.def('IsleBouncy', {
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
  /** keys your own scripts listen for ("when key pressed "r"") win over the built-in Bubble Post keys */
  Fizz.scriptWantsKey = Fizz.scriptWantsKey || function (rt, key) {
    if (!rt || !key || key === 'escape') return false;
    if (!rt._scriptKeys) { const set = new Set(); for (const sc of (rt.project && rt.project.scripts) || []) { const re = /when\s+key\s+(?:pressed|released)\s+"?([^"\n]+?)"?\s*$/gim; let m; while ((m = re.exec(sc.code || ''))) set.add(m[1].trim().toLowerCase()); } rt._scriptKeys = set; }
    return rt._scriptKeys.has(String(key).toLowerCase());
  };
  K.hook('key', (rt, key) => {
    const s = S(rt), k = rt.kit; if (!k || k.chatInput || rt.ended) return false;
    if (Fizz.scriptWantsKey(rt, key)) return false; // your script uses this key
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
    if (typeof m !== 'string' || !m.startsWith('__j12 ') || !data || typeof data !== 'object' || !rt.net || data.from === rt.net.id) return;
    const s = S(rt);
    if (m === '__j12 pull' && data.to === rt.net.id) { if (!s.pull || performance.now() > s.pull.until + 1500) toast(rt, '🫳 ' + (data.name || 'Someone') + ' grabbed you!', 1.5); s.pull = { x: +data.x, y: +data.y, z: +data.z, until: performance.now() + 300 }; if (!s.fl && Math.random() < 0.02) flop(rt, 1, 0, 0, 0); }
    if (m === '__j12 barrel') { const p = s.barrels[+data.i]; if (p) explode(rt, p, false); }
  });
  K.hook('dispose', rt => { const s = rt.j12; if (!s) return; if (s.big) s.big.remove(); if (s.picker) s.picker.remove(); if (s.menu) s.menu.remove(); stopAmb(); rt.j12 = null; });

  K.command((rt, def) => {
    def('isleWantedLevel', () => Math.floor(S(rt).heat), { global: true });
    def('isleAddWanted', (ctx, t, a) => { heat(rt, a[0] === undefined ? 1 : +a[0]); }, { global: true });
    def('isleExplodeAt', (ctx, t, a) => { const o = t || rt.player; const p = a.length >= 3 ? { x: +a[0], y: +a[1], z: +a[2] } : rt.posOf(o); boom(rt, p.x, p.y, p.z, 9, true); }, { global: true, member: true });
    def('isleRagdoll', (ctx, t, a) => { flop(rt, a[0] === undefined ? 2 : +a[0], 0, 3, 0); }, { global: true });
    def('isleDeliveries', () => S(rt).stats.done, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit12j', fn: FizzKit12JModule });
FizzKit12JModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
/*!
 * Fizz Studio — gameplay kit, part 9: floppy bubble people
 * Customisable bubble characters (costumes, hats, faces, markers), noodle arms that reach where you look,
 * grabbing and hanging on to anything (walls, props, cars, lorries, planes, friends), real physics ragdolls,
 * punches and knock-outs, seated driving with a free camera, sky-diving drops, comic explosions,
 * player markers and a big bag of silly sound effects.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit12CModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, U = Fizz.Util;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit12J || {};
  const K9 = Fizz.Kit12C = { entityProviders: [], vehicleSeats: new WeakMap() };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const S8 = rt => (K8.state ? K8.state(rt) : (rt.j12 || (rt.j12 = {})));
  const S9 = rt => rt.c12 || (rt.c12 = { hands: [null, null], remotes: new Map(), fx: [], oofs: [], cam: { yaw: 0, pitch: -0.25, idle: 0 } });
  const store = { get(k, d) { try { const v = localStorage.getItem('fizz:bpi:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fizz:bpi:' + k, JSON.stringify(v)); } catch (e) { /* */ } } };
  K9.store = store;

  /* =====================================================================
   * SILLY SOUNDS (all made on the fly, no files)
   * ===================================================================== */
  const A = () => Fizz.Audio;
  const ac = () => A().ensure();
  let sfxBus = null;
  function bus() { const c = ac(); if (!c) return null; if (!sfxBus || sfxBus.context !== c) { sfxBus = c.createGain(); sfxBus.gain.value = 1; sfxBus.connect(A().master); } return sfxBus; }
  function osc(type, f0, f1, dur, vol, at, curve, dest) {
    const c = ac(); if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) { if (curve === 'lin') o.frequency.linearRampToValueAtTime(f1, t + dur); else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || bus()); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function wob(type, f0, f1, dur, vol, lfo, depth, at) { const c = ac(); if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1 || f0), t + dur); l.frequency.value = lfo; lg.gain.value = depth; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(bus()); o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05); }
  function nz(dur, vol, f0, f1, at, type) { const c = ac(); if (!c || !A().noiseBuf) return; const t = c.currentTime + (at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A().noiseBuf; s.loop = true; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 || f0), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus()); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  /** a little gibberish voice: each character has their own pitch */
  function babble(pitch, n, vol, mood) { const c = ac(); if (!c) return; const p = pitch || 1; for (let i = 0; i < (n || 4); i++) { const f = (180 + Math.random() * 160) * p * (mood === 'angry' ? 0.8 : mood === 'happy' ? 1.2 : 1); osc(i % 2 ? 'triangle' : 'square', f, f * (0.8 + Math.random() * 0.5), 0.08 + Math.random() * 0.06, (vol || 0.06), i * 0.1); } }
  const SFX = {
    boing: v => { wob('sine', 180, 520, 0.45, 0.22 * v, 16, 60); },
    bonk: v => { osc('square', 520, 130, 0.16, 0.18 * v); nz(0.08, 0.2 * v, 3000, 400); },
    squeak: v => { osc('sine', 900, 1500, 0.08, 0.15 * v); osc('sine', 1500, 800, 0.1, 0.13 * v, 0.08); },
    slideUp: v => { osc('sine', 300, 1400, 0.6, 0.15 * v, 0, 'lin'); },
    slideDown: v => { osc('sine', 1400, 250, 0.7, 0.15 * v, 0, 'lin'); },
    kazoo: v => { wob('sawtooth', 330, 392, 0.4, 0.07 * v, 7, 12); wob('sawtooth', 392, 330, 0.4, 0.07 * v, 7, 12); },
    honk: v => { osc('square', 330, 300, 0.22, 0.12 * v); osc('square', 415, 380, 0.22, 0.09 * v); },
    clown: v => { osc('square', 600, 420, 0.12, 0.1 * v); osc('square', 420, 600, 0.12, 0.1 * v, 0.13); },
    splat: v => { nz(0.25, 0.4 * v, 1800, 120); osc('sine', 160, 50, 0.25, 0.25 * v); },
    pop: v => { osc('sine', 800, 200, 0.07, 0.2 * v); },
    whoosh: v => { nz(0.35, 0.25 * v, 300, 3000, 0, 'bandpass'); },
    swish: v => { nz(0.18, 0.2 * v, 2500, 600, 0, 'bandpass'); },
    chaching: v => { osc('square', 1320, 1320, 0.08, 0.08 * v); osc('square', 1760, 1760, 0.35, 0.08 * v, 0.08); nz(0.2, 0.08 * v, 6000, 3000, 0.05, 'highpass'); },
    scratch: v => { nz(0.25, 0.3 * v, 2500, 400, 0, 'bandpass'); nz(0.15, 0.3 * v, 400, 2500, 0.25, 'bandpass'); },
    sadTrombone: v => { [[294, 0], [277, 0.35], [262, 0.7], [247, 1.05]].forEach(([f, d], i) => wob('sawtooth', f, i === 3 ? f * 0.94 : f, i === 3 ? 1.1 : 0.32, 0.07 * v, i === 3 ? 6 : 0.1, i === 3 ? 8 : 0.1, d)); },
    airhorn: v => { for (const d of [0, 0.25, 0.5]) { osc('sawtooth', 466, 460, 0.2, 0.09 * v, d); osc('sawtooth', 587, 580, 0.2, 0.07 * v, d); } },
    waah: v => { const f = 380 + Math.random() * 140; wob('sawtooth', f, f * 0.55, 0.9, 0.09 * v, 9, 30); },
    wahoo: v => { osc('square', 330, 520, 0.18, 0.08 * v); osc('square', 520, 660, 0.25, 0.08 * v, 0.18); },
    oof: v => { const f = 220 + Math.random() * 100; osc('sawtooth', f, f * 0.6, 0.22, 0.1 * v); nz(0.12, 0.12 * v, 900, 300); },
    yay: v => { osc('square', 520, 780, 0.18, 0.07 * v); osc('square', 660, 990, 0.25, 0.07 * v, 0.15); },
    moo: v => { wob('sawtooth', 140, 110, 1.1, 0.1 * v, 5, 6); },
    cluck: v => { for (let i = 0; i < 3; i++) osc('square', 900, 600, 0.06, 0.06 * v, i * 0.09); },
    bark: v => { osc('sawtooth', 420, 220, 0.12, 0.13 * v); nz(0.1, 0.12 * v, 1500, 500); osc('sawtooth', 460, 240, 0.12, 0.12 * v, 0.2); },
    quack: v => { wob('sawtooth', 700, 520, 0.18, 0.08 * v, 30, 80); },
    dolphin: v => { for (let i = 0; i < 4; i++) osc('sine', 1800 + Math.random() * 1200, 2600 + Math.random() * 1500, 0.07, 0.07 * v, i * 0.07); },
    snore: v => { nz(1.2, 0.12 * v, 300, 120); },
    tada: v => { [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, f, i === 3 ? 0.7 : 0.14, 0.12 * v, i * 0.1)); },
    punch: v => { nz(0.12, 0.35 * v, 1200, 200); osc('sine', 120, 50, 0.15, 0.3 * v); },
    smack: v => { nz(0.06, 0.4 * v, 5000, 1500, 0, 'highpass'); osc('square', 300, 90, 0.1, 0.12 * v); },
    grab: v => { osc('sine', 260, 420, 0.07, 0.1 * v); },
    letgo: v => { osc('sine', 420, 220, 0.07, 0.06 * v); },
    umbrella: v => { nz(0.3, 0.3 * v, 200, 1500, 0, 'bandpass'); osc('triangle', 200, 300, 0.2, 0.1 * v); },
    magic: v => { for (let i = 0; i < 6; i++) osc('sine', 800 + i * 220, 900 + i * 260, 0.12, 0.06 * v, i * 0.05); },
    zap: v => { osc('sawtooth', 1200, 80, 0.25, 0.09 * v); },
    bigboom: v => { nz(1.6, 0.9 * v, 900, 40); osc('sine', 90, 25, 1.2, 0.7 * v); osc('square', 60, 30, 0.5, 0.15 * v); nz(0.4, 0.4 * v, 4000, 800, 0, 'bandpass'); },
    boom: v => { nz(0.9, 0.7 * v, 1500, 60); osc('sine', 110, 30, 0.7, 0.55 * v); },
    splash: v => { nz(0.5, 0.35 * v, 2500, 300, 0, 'bandpass'); },
    engineSputter: v => { for (let i = 0; i < 5; i++) nz(0.05, 0.2 * v, 400, 200, i * 0.09); },
    bubble: v => { for (let i = 0; i < 3; i++) osc('sine', 400 + Math.random() * 600, 900 + Math.random() * 600, 0.06, 0.06 * v, i * 0.06); },
    ding: v => { osc('triangle', 1318, 1318, 0.5, 0.12 * v); },
    bell: v => { osc('triangle', 988, 988, 0.6, 0.12 * v); osc('triangle', 1318, 1318, 0.5, 0.08 * v); },
    drumroll: v => { for (let i = 0; i < 18; i++) nz(0.05, 0.12 * v, 900, 300, i * 0.05); },
    cheer: v => { for (let i = 0; i < 8; i++) babble(1 + Math.random() * 0.6, 1, 0.04 * v, 'happy'); nz(1, 0.08 * v, 2000, 1500, 0, 'bandpass'); },
    gasp: v => { nz(0.3, 0.12 * v, 1600, 3000, 0, 'bandpass'); },
    fart: v => { wob('sawtooth', 90, 60, 0.5, 0.12 * v, 25, 20); },
    blip: v => { osc('square', 880, 880, 0.05, 0.06 * v); }
  };
  /** play a silly sound; with a position it gets quieter far away */
  function sfx(rt, name, vol, at) {
    const f = SFX[name]; if (!f) { Fizz.Audio.play(name, vol); return; }
    let v = vol === undefined ? 1 : vol;
    if (at && rt && rt.camera) { const d = rt.camera.position.distanceTo(at); if (d > 90) return; v *= clamp(1 - d / 90, 0, 1); }
    try { f(v); } catch (e) { /* audio not ready */ }
  }
  K9.sfx = sfx; K9.babble = babble; K9.SFX = SFX;
  /** the game view's size in CSS pixels, read from the canvas (reading clientWidth every frame made the browser re-layout the page) */
  K9.uiSize = rt => { const r = rt.renderer, c = r && r.domElement; if (c && c.width) { const pr = r.getPixelRatio ? r.getPixelRatio() : 1; return [c.width / pr, c.height / pr]; } return [window.innerWidth, window.innerHeight]; };

  /* =====================================================================
   * WARDROBE: everything a bubble can wear
   * ===================================================================== */
  const COLORS = ['#ffd166', '#ff8fb8', '#7ed6df', '#a29bfe', '#7bd389', '#ffb38a', '#74b9ff', '#ff6b6b', '#f5f6fa', '#2d3436', '#e17055', '#fdcb6e', '#55efc4', '#fd79a8', '#b2bec3', '#8d5524', '#1fb5a8', '#d62828', '#2f6fde', '#f4a300'];
  const SKINS = ['#f3c9a5', '#e7b089', '#d0956a', '#a8693f', '#7d4a2b', '#f6d7bd', '#c98b5e', '#5e3820'];
  const HAIRC = ['#3b2516', '#161616', '#7a4a22', '#d9a441', '#b0412e', '#a3a8b0', '#f3ead6', '#4f7bd9', '#e0569b', '#3fae6a'];
  const PANTS = ['#2b4c7e', '#3a3a44', '#6b4f2a', '#4f6b2f', '#7a7a85', '#c8a27a', '#1f6f8b', '#7b3fa0', '#b73a3a', '#e9e2d0'];
  const W = {
    color: COLORS.map((c, i) => ({ id: 'c' + i, name: c, price: i < 8 ? 0 : 40 })),
    eyes: [['normal', 'Normal', 0], ['sleepy', 'Sleepy', 0], ['angry', 'Grumpy', 30], ['googly', 'Googly', 60], ['hearts', 'In love', 80], ['stars', 'Starstruck', 80], ['cyclops', 'One big eye', 120], ['tiny', 'Tiny dots', 30], ['sparkle', 'Sparkly', 60], ['swirl', 'Dizzy', 90]],
    mouth: [['smile', 'Smile', 0], ['grin', 'Big grin', 0], ['o', 'Ooh', 20], ['tongue', 'Tongue out', 40], ['mustache', 'Mustache', 60], ['beard', 'Wizard beard', 120], ['teeth', 'Buck teeth', 60], ['frown', 'Frown', 20], ['lips', 'Kissy', 50]],
    hat: [['none', 'No hat', 0], ['cap', 'Courier cap', 0], ['tophat', 'Top hat', 120], ['cowboy', 'Cowboy hat', 100], ['crown', 'Crown', 400], ['chef', 'Chef hat', 80], ['hardhat', 'Hard hat', 60], ['propeller', 'Propeller cap', 150], ['cone', 'Traffic cone', 50], ['viking', 'Viking helmet', 160], ['party', 'Party hat', 40], ['beanie', 'Beanie', 40], ['pirate', 'Pirate hat', 140], ['wizard', 'Wizard hat', 200], ['flowers', 'Flower crown', 90], ['bubble', 'Space helmet', 250], ['fish', 'Fish hat', 180], ['straw', 'Straw hat', 60], ['bunny', 'Bunny ears', 90], ['antlers', 'Antlers', 110], ['halo', 'Halo', 300], ['cake', 'Birthday cake', 220], ['bucket', 'Bucket', 20], ['afro', 'Big afro', 130], ['mohawk', 'Mohawk', 110], ['chicken', 'Chicken on head', 260], ['police', 'Police hat', 140], ['toilet', 'Plunger', 70]],
    face: [['none', 'Nothing', 0], ['glasses', 'Glasses', 40], ['shades', 'Cool shades', 90], ['monocle', 'Monocle', 120], ['clown', 'Clown nose', 50], ['eyepatch', 'Eye patch', 60], ['snorkel', 'Snorkel', 80], ['3d', '3D glasses', 70], ['bandit', 'Bandit mask', 100], ['blush', 'Big blush', 20], ['nerd', 'Nerd glasses', 60], ['band', 'Bandage', 30]],
    costume: [['none', 'Just me', 0], ['hotdog', 'Hot dog', 300], ['banana', 'Banana', 300], ['pizza', 'Pizza slice', 280], ['shark', 'Shark', 350], ['dino', 'Dinosaur', 350], ['chicken', 'Chicken', 260], ['box', 'Cardboard box', 120], ['astronaut', 'Astronaut', 400], ['knight', 'Knight', 380], ['ghost', 'Ghost', 200], ['carrot', 'Carrot', 220], ['burger', 'Burger', 300], ['taco', 'Taco', 280], ['duck', 'Rubber duck', 320], ['robot', 'Robot', 360], ['bee', 'Bee', 260], ['frog', 'Frog', 240], ['pumpkin', 'Pumpkin', 220], ['avocado', 'Avocado', 260], ['icecream', 'Ice cream', 300], ['suit', 'Fancy suit', 200], ['hoodie', 'Hoodie', 120], ['tutu', 'Tutu', 140], ['overalls', 'Overalls', 100], ['hero', 'Superhero', 350], ['police', 'Police uniform', 220], ['doctor', 'Doctor coat', 180], ['chef', 'Chef apron', 120], ['courier', 'Bubble Post uniform', 0]],
    back: [['none', 'Nothing', 0], ['bag', 'Courier bag', 0], ['backpack', 'Backpack', 60], ['cape', 'Cape', 150], ['wings', 'Angel wings', 280], ['batwings', 'Bat wings', 260], ['jetpack', 'Jetpack (looks only)', 300], ['shell', 'Turtle shell', 200], ['balloon', 'Balloon', 60], ['guitar', 'Guitar', 180], ['surfboard', 'Surfboard', 160], ['flag', 'Little flag', 80], ['sword', 'Foam sword', 120], ['fish', 'Big fish', 140]],
    feet: [['normal', 'Bare blobs', 0], ['boots', 'Boots', 50], ['flippers', 'Flippers', 90], ['clown', 'Clown shoes', 110], ['skates', 'Roller skates', 140], ['sneakers', 'Sneakers', 60], ['bunny', 'Bunny slippers', 120]],
    size: [['normal', 'Normal', 0], ['tall', 'Tall', 80], ['chubby', 'Chubby', 80], ['tiny', 'Tiny', 120], ['long', 'Noodle', 150]],
    mIcon: ['📦', '⭐', '❤️', '😎', '🐸', '🍕', '🌭', '🍌', '🦄', '👑', '🔥', '💀', '👻', '🚀', '🐱', '🐶', '🦆', '🍩', '🎮', '🌈', '⚡', '🎈', '🐟', '🤡'],
    mColor: ['#ff5a8a', '#ffd166', '#4ecdc4', '#a98bff', '#7bd389', '#ff7a1a', '#5cc8ff', '#ffffff', '#2d3436', '#e8323c', '#ffe066', '#55efc4'],
    mShape: [['pin', 'Pin'], ['star', 'Star'], ['heart', 'Heart'], ['flag', 'Flag'], ['ring', 'Ring']],
    skin: SKINS.map((c, i) => ({ id: 's' + i, name: c, price: 0 })),
    hair: [['short', 'Short', 0], ['none', 'Bald', 0], ['spiky', 'Spiky', 30], ['bob', 'Bob', 30], ['long', 'Long', 40], ['bun', 'Bun', 40], ['curly', 'Curly', 50], ['swoop', 'Swoop', 40], ['pony', 'Ponytail', 50], ['flat', 'Flat top', 30]],
    hairColor: HAIRC.map((c, i) => ({ id: 'h' + i, name: c, price: i < 6 ? 0 : 40 })),
    pants: PANTS.map((c, i) => ({ id: 'p' + i, name: c, price: 0 }))
  };
  for (const k of ['eyes', 'mouth', 'hat', 'face', 'costume', 'back', 'feet', 'size', 'hair']) W[k] = W[k].map(([id, name, price]) => ({ id, name, price }));
  K9.WARDROBE = W; K9.COLORS = COLORS; K9.SKINS = SKINS; K9.HAIRC = HAIRC; K9.PANTS = PANTS;
  const DEFAULT_OUTFIT = { color: 16, eyes: 0, mouth: 4, hat: 1, face: 0, costume: 29, back: 1, feet: 0, size: 0, mIcon: 0, mColor: 0, mShape: 0, skin: 0, hair: 0, hairColor: 0, pants: 0 };
  const OUT_KEYS = ['color', 'eyes', 'mouth', 'hat', 'face', 'costume', 'back', 'feet', 'size', 'mIcon', 'mColor', 'mShape', 'skin', 'hair', 'hairColor', 'pants'];
  const encodeOutfit = o => OUT_KEYS.map(k => o[k] | 0).join('.');
  const decodeOutfit = s => { const out = Object.assign({}, DEFAULT_OUTFIT); if (typeof s === 'string') s.split('.').forEach((v, i) => { if (OUT_KEYS[i] !== undefined && /^\d+$/.test(v)) out[OUT_KEYS[i]] = +v; }); return out; };
  K9.encodeOutfit = encodeOutfit; K9.decodeOutfit = decodeOutfit; K9.DEFAULT_OUTFIT = DEFAULT_OUTFIT;
  function randomOutfit(R, job) { const r = R || Math.random, p = a => Math.floor(r() * a.length); const o = { color: p(COLORS), skin: p(SKINS), hair: p(W.hair), hairColor: r() < 0.8 ? Math.floor(r() * 6) : p(HAIRC), pants: p(PANTS), eyes: r() < 0.7 ? 0 : p(W.eyes), mouth: r() < 0.5 ? p([0, 1, 4, 5, 0]) : p(W.mouth), hat: r() < 0.45 ? p(W.hat) : 0, face: r() < 0.35 ? p(W.face) : 0, costume: r() < 0.12 ? p(W.costume) : [21, 22, 24, 23, 0, 0, 0][p([0, 0, 0, 0, 0, 0, 0])], back: r() < 0.3 ? p(W.back) : 0, feet: r() < 0.5 ? p(W.feet) : 0, size: r() < 0.35 ? p(W.size) : 0, mIcon: p(W.mIcon), mColor: p(W.mColor), mShape: 0 }; if (job) Object.assign(o, job); return o; }
  K9.randomOutfit = randomOutfit;
  const idx = (list, id) => Math.max(0, list.findIndex(x => x.id === id));
  K9.idx = idx;

  /* =====================================================================
   * THE BUBBLE CHARACTER: built from shapes, posed every frame
   * ===================================================================== */
  const matCache = new Map();
  function mat(color, kind) { const key = color + '|' + (kind || ''); let m = matCache.get(key); if (m) return m; const THREE = T();
    if (kind === 'glow') m = new THREE.MeshBasicMaterial({ color });
    else if (kind === 'glass') m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, depthWrite: false });
    else if (kind === 'flat') m = new THREE.MeshLambertMaterial({ color, flatShading: true });
    else if (kind === 'metal') m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.7 });
    else m = new THREE.MeshStandardMaterial({ color, roughness: kind === 'matte' ? 0.85 : 0.32, metalness: 0.02 });
    matCache.set(key, m); return m; }
  K9.mat = mat;
  const G = {};
  function geo(kind) { if (G[kind]) return G[kind]; const THREE = T();
    const g = { s: () => new THREE.SphereGeometry(1, 14, 10), sl: () => new THREE.SphereGeometry(1, 8, 6), b: () => new THREE.BoxGeometry(1, 1, 1), cy: () => new THREE.CylinderGeometry(1, 1, 1, 12), cyl: () => new THREE.CylinderGeometry(1, 1, 1, 7), co: () => new THREE.ConeGeometry(1, 1, 12), co4: () => new THREE.ConeGeometry(1, 1, 4), to: () => new THREE.TorusGeometry(1, 0.25, 6, 16), ring: () => new THREE.TorusGeometry(1, 0.12, 5, 18), hs: () => new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), seg: () => { const c = new THREE.CylinderGeometry(1, 1, 1, 8, 1); c.translate(0, 0.5, 0); return c; }, star: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); }, heart: () => { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(1.4, 0, 1, 1.1, 0, 0.45); s.bezierCurveTo(-1, 1.1, -1.4, 0, 0, -1); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); } }[kind];
    G[kind] = g(); return G[kind]; }
  K9.geo = geo;
  /** add a little shape to a parent */
  function part(parent, kind, color, pos, scale, rot, mkind) { const THREE = T(); const m = new THREE.Mesh(geo(kind), mat(color, mkind)); if (pos) m.position.set(pos[0], pos[1], pos[2]); if (scale) { if (typeof scale === 'number') m.scale.setScalar(scale); else m.scale.set(scale[0], scale[1], scale[2]); } if (rot) m.rotation.set(rot[0], rot[1], rot[2]); m.castShadow = true; parent.add(m); return m; }
  K9.part = part;
  const SIZES = { normal: [1, 1, 1], tall: [0.95, 1.22, 0.95], chubby: [1.25, 0.95, 1.2], tiny: [0.72, 0.72, 0.72], long: [0.85, 1.45, 0.85] };

  function buildChar(outfit, opts) {
    const THREE = T(), o = Object.assign({}, DEFAULT_OUTFIT, outfit || {});
    const col = COLORS[o.color] || COLORS[0], dark = new THREE.Color(col).offsetHSL(0, 0, -0.18).getStyle();
    const skin = SKINS[o.skin] || SKINS[0], skinD = new THREE.Color(skin).offsetHSL(0.0, 0.05, -0.07).getStyle(), pants = PANTS[o.pants] || PANTS[0], hairC = HAIRC[o.hairColor] || HAIRC[0], browC = new THREE.Color(hairC).offsetHSL(0, 0, -0.12).getStyle();
    const g = new THREE.Group(), id = (list, i) => (W[list][i] || W[list][0]).id;
    const sz = SIZES[id('size', o.size)] || SIZES.normal;
    // a chunky little person: round tummy in a shirt, trousers with a belt, a big head with a big nose
    const torso = new THREE.Group(), head = new THREE.Group(); g.add(torso, head);
    const body = part(torso, 's', col, [0, 0.05, 0], [0.4 * sz[0], 0.4 * sz[1], 0.35 * sz[2]], null, 'matte');
    part(torso, 's', col, [0, -0.07, 0.05], [0.4 * sz[0], 0.34 * sz[1], 0.37 * sz[2]], null, 'matte');
    part(torso, 'cy', pants, [0, -0.25 * sz[1], 0.01], [0.36 * sz[0], 0.2 * sz[1], 0.33 * sz[2]], null, 'matte');
    part(torso, 's', pants, [0, -0.34 * sz[1], 0.01], [0.36 * sz[0], 0.12 * sz[1], 0.33 * sz[2]], null, 'matte');
    part(torso, 'cy', '#3b2a1e', [0, -0.15 * sz[1], 0.01], [0.375 * sz[0], 0.05, 0.345 * sz[2]], null, 'matte');
    part(torso, 'b', '#e0b84a', [0, -0.15 * sz[1], 0.355 * sz[2]], [0.08, 0.055, 0.03], null, 'metal');
    const skull = part(head, 's', skin, [0, 0, 0], [0.34 * sz[0], 0.36 * Math.min(sz[1], 1.1), 0.33 * sz[2]], null, 'matte');
    for (const x of [-1, 1]) part(head, 's', skin, [x * 0.33 * sz[0], -0.02, -0.02], [0.05, 0.085, 0.06], null, 'matte');
    // the face: little dot eyes, thick brows, a big round nose
    const eyes = id('eyes', o.eyes), face = new THREE.Group(); face.position.set(0, 0.03, 0.29 * sz[2]); head.add(face);
    const pupils = [], lids = [];
    const eye = x => { const e = part(face, 's', '#ffffff', [x, 0.05, 0], [0.1, 0.12, 0.06]); const p = part(e, 's', '#1b1530', [0, -0.1, 0.65], [0.55, 0.55, 0.5]); pupils.push(p); lids.push(e); return e; };
    if (eyes === 'normal') { for (const x of [-0.11, 0.11]) { const e = part(face, 's', '#1d1410', [x, 0.06, 0.01], [0.042, 0.058, 0.03]); part(e, 's', '#ffffff', [0.35, 0.4, 0.6], 0.3, null, 'glow'); lids.push(e); } }
    else if (eyes === 'cyclops') { const e = part(face, 's', '#ffffff', [0, 0.06, 0.02], [0.17, 0.17, 0.08]); pupils.push(part(e, 's', '#1b1530', [0, -0.05, 0.65], [0.5, 0.5, 0.5])); lids.push(e); }
    else if (eyes === 'hearts' || eyes === 'stars') { for (const x of [-0.11, 0.11]) { const m = part(face, eyes === 'hearts' ? 'heart' : 'star', eyes === 'hearts' ? '#ff3b6b' : '#ffd32a', [x, 0.07, 0.02], [0.07, 0.07, 0.07]); lids.push(m); } }
    else if (eyes === 'tiny') { for (const x of [-0.1, 0.1]) lids.push(part(face, 's', '#1b1530', [x, 0.06, 0.02], [0.028, 0.036, 0.025])); }
    else if (eyes === 'swirl') { for (const x of [-0.11, 0.11]) { const e = part(face, 's', '#ffffff', [x, 0.05, 0], [0.1, 0.11, 0.05]); part(e, 'ring', '#1b1530', [0, 0, 0.7], [0.55, 0.55, 0.55]); part(e, 'ring', '#1b1530', [0, 0, 0.75], [0.25, 0.25, 0.25]); lids.push(e); } }
    else { eye(-0.11); eye(0.11);
      if (eyes === 'sleepy') for (const l of lids) part(l, 'hs', skin, [0, 0.05, 0.05], [1.08, 1.08, 1.1], [0, 0, 0]);
      if (eyes === 'googly') lids.forEach(l => l.scale.multiplyScalar(1.35));
      if (eyes === 'sparkle') pupils.forEach(p => { p.scale.multiplyScalar(1.4); part(p, 's', '#ffffff', [0.3, 0.3, 0.6], 0.3); }); }
    const angry = eyes === 'angry';
    for (const x of [-1, 1]) part(face, 'b', browC, [x * 0.11, 0.155, 0.0], [0.12, 0.034, 0.035], [0, 0, x * (angry ? 0.45 : -0.12)], 'matte');
    part(face, 's', skinD, [0, -0.045, 0.06], [0.085, 0.075, 0.085], null, 'matte');
    const mouthKind = id('mouth', o.mouth), mouth = new THREE.Group(); mouth.position.set(0, -0.16, 0.0); face.add(mouth);
    if (mouthKind === 'smile' || mouthKind === 'grin') { const t = new THREE.Mesh(new THREE.TorusGeometry(mouthKind === 'grin' ? 0.09 : 0.065, 0.018, 6, 12, Math.PI), mat('#5a2a2a')); t.rotation.z = Math.PI; mouth.add(t); if (mouthKind === 'grin') part(mouth, 'b', '#ffffff', [0, -0.03, 0], [0.12, 0.03, 0.01]); }
    else if (mouthKind === 'o') part(mouth, 's', '#5a2a2a', [0, -0.03, 0], [0.04, 0.05, 0.02]);
    else if (mouthKind === 'tongue') { part(mouth, 's', '#5a2a2a', [0, -0.02, 0], [0.07, 0.035, 0.02]); part(mouth, 's', '#ff6b8a', [0, -0.06, 0.01], [0.035, 0.045, 0.02]); }
    else if (mouthKind === 'mustache') { for (const x of [-1, 1]) part(mouth, 's', '#3d2b1f', [x * 0.06, 0.03, 0.01], [0.07, 0.03, 0.03], [0, 0, x * 0.3]); part(mouth, 's', '#5a2a2a', [0, -0.03, 0], [0.05, 0.02, 0.02]); }
    else if (mouthKind === 'beard') { part(mouth, 'co', '#ecf0f1', [0, -0.12, 0.02], [0.14, 0.26, 0.05], [Math.PI, 0, 0]); }
    else if (mouthKind === 'teeth') { part(mouth, 's', '#5a2a2a', [0, 0, 0], [0.06, 0.03, 0.02]); for (const x of [-0.016, 0.016]) part(mouth, 'b', '#ffffff', [x, -0.03, 0.01], [0.026, 0.04, 0.01]); }
    else if (mouthKind === 'frown') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.017, 6, 12, Math.PI), mat('#5a2a2a')); t.position.y = -0.05; mouth.add(t); }
    else if (mouthKind === 'lips') part(mouth, 's', '#ff3b6b', [0, -0.02, 0], [0.05, 0.035, 0.03]);
    // face things
    const fc = id('face', o.face);
    if (fc === 'glasses' || fc === 'nerd' || fc === '3d') { for (const [i, x] of [[0, -0.12], [1, 0.12]]) { part(face, 'ring', fc === 'nerd' ? '#2d3436' : '#555', [x, 0.05, 0.06], [0.1, 0.1, 0.4]); if (fc === '3d') part(face, 'cy', i ? '#3498db' : '#e74c3c', [x, 0.05, 0.06], [0.09, 0.01, 0.09], [Math.PI / 2, 0, 0], 'glass'); } part(face, 'b', '#555', [0, 0.06, 0.06], [0.06, 0.012, 0.01]); if (fc === 'nerd') part(face, 'b', '#ffffff', [0, 0.06, 0.07], [0.03, 0.04, 0.02]); }
    else if (fc === 'shades') { part(face, 'b', '#111', [0, 0.06, 0.06], [0.36, 0.09, 0.04]); part(face, 'b', '#111', [0, 0.1, 0.05], [0.4, 0.02, 0.03]); }
    else if (fc === 'monocle') { part(face, 'ring', '#d4af37', [0.12, 0.05, 0.07], [0.1, 0.1, 0.4]); part(face, 'cyl', '#d4af37', [0.2, -0.08, 0.05], [0.005, 0.25, 0.005]); }
    else if (fc === 'clown') part(face, 's', '#ff2d2d', [0, -0.04, 0.09], 0.07);
    else if (fc === 'eyepatch') { part(face, 's', '#111', [0.12, 0.05, 0.06], [0.1, 0.1, 0.03]); part(head, 'to', '#111', [0, 0.06, 0], [0.37, 0.37, 0.12], [Math.PI / 2 - 0.25, 0, 0]); }
    else if (fc === 'snorkel') { part(face, 'b', '#5cc8ff', [0, 0.05, 0.06], [0.36, 0.14, 0.06], null, 'glass'); part(head, 'cy', '#ff7a1a', [0.34, 0.25, 0.05], [0.025, 0.45, 0.025]); }
    else if (fc === 'bandit') part(face, 'b', '#2d3436', [0, 0.06, 0.03], [0.42, 0.1, 0.03]);
    else if (fc === 'blush') for (const x of [-0.2, 0.2]) part(face, 's', '#ff3b6b', [x, -0.07, -0.02], [0.07, 0.04, 0.02]);
    else if (fc === 'band') part(head, 'b', '#f5e6c8', [0.15, 0.2, 0.26], [0.18, 0.06, 0.02], [0, 0.3, 0.5]);
    // hair (under any hat)
    const hair = new THREE.Group(); head.add(hair); buildHair(hair, id('hair', o.hair), hairC, sz, id('hat', o.hat));
    // hats
    const hat = new THREE.Group(); hat.position.y = 0.3 * Math.min(sz[1], 1.1); head.add(hat); buildHat(hat, id('hat', o.hat), col);
    // costume (around the body, sometimes the head)
    buildCostume(torso, head, id('costume', o.costume), col, sz);
    // back things
    const back = new THREE.Group(); back.position.set(0, 0.05, -0.34 * sz[2]); torso.add(back); buildBack(back, id('back', o.back));
    // thick sausage arms: shirt sleeves, then skin, then big mitten hands
    const arms = [0, 1].map(i => { const up = part(g, 'seg', col, null, [0.1, 0.3, 0.1], null, 'matte'), lo = part(g, 'seg', skin, null, [0.088, 0.3, 0.088], null, 'matte'), hand = part(g, 's', skin, null, [0.12, 0.11, 0.12], null, 'matte'); return { up, lo, hand, side: i ? 1 : -1 }; });
    // short stumpy legs and big shoes
    const legs = [0, 1].map(() => part(g, 'seg', pants, null, [0.12, 0.3, 0.12], null, 'matte'));
    const fk = id('feet', o.feet), feet = [0, 1].map(i => { const f = new THREE.Group(); g.add(f); buildFoot(f, fk, col, i); return f; });
    const ch = { g, torso, head, body, skull, face, pupils, lids, mouth, arms, legs, feet, hat, hair, sz, outfit: o, color: col, skin, dark, name: opts && opts.name };
    ch.marker = { icon: W.mIcon[o.mIcon] || '📦', color: W.mColor[o.mColor] || '#ff5a8a', shape: (W.mShape[o.mShape] || W.mShape[0])[0] };
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.c12char = ch; } });
    return ch;
  }
  function buildHair(h, k, c, sz, hatId) {
    const P = (kind, p, s, r) => part(h, kind, c, p, s, r, 'matte'), big = ['bubble', 'afro', 'mohawk', 'chicken', 'cake', 'bucket', 'viking', 'toilet'].includes(hatId);
    if (k === 'none' || big) return;
    const sx = sz[0], sy = Math.min(sz[1], 1.1);
    P('hs', [0, 0.06 * sy, -0.025], [0.355 * sx, 0.31 * sy, 0.35]); P('s', [0, -0.02, -0.09], [0.33 * sx, 0.3 * sy, 0.27]);
    if (k === 'spiky') for (let i = 0; i < 7; i++) { const a = (i / 7 - 0.5) * 2.2; P('co', [Math.sin(a) * 0.2, 0.3 * sy, -0.04 - Math.abs(a) * 0.05], [0.07, 0.17, 0.07], [-0.3, 0, -a * 0.5]); }
    else if (k === 'bob') { for (const x of [-1, 1]) P('s', [x * 0.29 * sx, -0.12, -0.05], [0.11, 0.2, 0.2]); P('s', [0, -0.12, -0.17], [0.3, 0.2, 0.15]); }
    else if (k === 'long') { P('s', [0, -0.25, -0.2], [0.3, 0.38, 0.13]); for (const x of [-1, 1]) P('s', [x * 0.3 * sx, -0.18, -0.06], [0.08, 0.28, 0.13]); }
    else if (k === 'bun') P('s', [0, 0.3 * sy, -0.17], [0.13, 0.13, 0.13]);
    else if (k === 'curly') for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P('s', [Math.cos(a) * 0.25 * sx, 0.18 * sy + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.22 - 0.04], [0.11, 0.11, 0.11]); }
    else if (k === 'swoop') P('s', [-0.12, 0.25 * sy, 0.2], [0.2, 0.08, 0.13], [0.4, 0, 0.5]);
    else if (k === 'pony') { P('s', [0, 0.08, -0.33], [0.07, 0.07, 0.07]); P('s', [0, -0.12, -0.38], [0.08, 0.2, 0.08], [0.4, 0, 0]); }
    else if (k === 'flat') P('cy', [0, 0.27 * sy, -0.02], [0.27 * sx, 0.12, 0.26]);
    else P('s', [0.1, 0.24 * sy, 0.2], [0.14, 0.06, 0.1], [0.3, 0, 0.2]);
  }
  K9.buildHair = buildHair;
  K9.buildChar = buildChar;
  function disposeChar(ch) { if (!ch) return; if (ch.g.parent) ch.g.parent.remove(ch.g); ch.g.traverse(m => { if (m.geometry && !Object.values(G).includes(m.geometry)) m.geometry.dispose(); }); }
  K9.disposeChar = disposeChar;
  function buildHat(h, k, col) {
    const P = (kind, c, p, s, r, m) => part(h, kind, c, p, s, r, m);
    switch (k) {
      case 'cap': P('hs', '#ffc928', [0, -0.03, 0], [0.35, 0.21, 0.35]); P('cy', '#ffc928', [0, -0.03, 0.25], [0.21, 0.025, 0.18]); P('s', '#e8323c', [0, 0.17, 0], 0.04); break;
      case 'tophat': P('cy', '#1b1530', [0, 0.18, 0], [0.2, 0.36, 0.2]); P('cy', '#1b1530', [0, 0.01, 0], [0.33, 0.03, 0.33]); P('cy', '#e8323c', [0, 0.06, 0], [0.205, 0.06, 0.205]); break;
      case 'cowboy': P('cy', '#a0652d', [0, 0.02, 0], [0.48, 0.03, 0.48]); P('cy', '#a0652d', [0, 0.13, 0], [0.22, 0.22, 0.2]); P('cy', '#5a3818', [0, 0.06, 0], [0.225, 0.05, 0.205]); break;
      case 'crown': { P('cy', '#ffd32a', [0, 0.08, 0], [0.24, 0.16, 0.24], null, 'metal'); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P('co', '#ffd32a', [Math.sin(a) * 0.21, 0.22, Math.cos(a) * 0.21], [0.06, 0.12, 0.06], null, 'metal'); P('s', ['#e74c3c', '#3498db', '#2ecc71'][i % 3], [Math.sin(a) * 0.24, 0.08, Math.cos(a) * 0.24], 0.035); } break; }
      case 'chef': P('cy', '#ffffff', [0, 0.1, 0], [0.24, 0.2, 0.24]); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P('s', '#ffffff', [Math.sin(a) * 0.14, 0.27, Math.cos(a) * 0.14], 0.14); } P('s', '#ffffff', [0, 0.32, 0], 0.15); break;
      case 'hardhat': P('hs', '#ffc312', [0, -0.02, 0], [0.36, 0.26, 0.36]); P('cy', '#ffc312', [0, -0.02, 0.04], [0.4, 0.02, 0.42]); P('b', '#ffc312', [0, 0.2, 0], [0.06, 0.06, 0.4]); break;
      case 'propeller': { P('hs', '#e74c3c', [0, -0.02, 0], [0.33, 0.2, 0.33]); P('cyl', '#555', [0, 0.22, 0], [0.02, 0.1, 0.02]); const pr = new (T().Group)(); pr.position.y = 0.28; h.add(pr); part(pr, 'b', '#ffd32a', [0, 0, 0], [0.5, 0.02, 0.07]); part(pr, 'b', '#3498db', [0, 0, 0], [0.07, 0.02, 0.5]); h.userData.spin = pr; break; }
      case 'cone': P('co', '#ff7a1a', [0, 0.25, 0], [0.24, 0.55, 0.24]); P('cy', '#ffffff', [0, 0.2, 0], [0.17, 0.07, 0.17]); P('b', '#ff7a1a', [0, -0.02, 0], [0.5, 0.04, 0.5]); break;
      case 'viking': P('hs', '#95a5a6', [0, -0.02, 0], [0.35, 0.26, 0.35], null, 'metal'); for (const x of [-1, 1]) P('co', '#f5f0e1', [x * 0.36, 0.12, 0], [0.06, 0.3, 0.06], [0, 0, -x * 0.7]); break;
      case 'party': P('co', '#a29bfe', [0, 0.2, 0], [0.15, 0.42, 0.15]); P('s', '#ffd32a', [0, 0.43, 0], 0.05); for (let i = 0; i < 3; i++) P('to', ['#ff5a8a', '#7bd389', '#ffd166'][i], [0, 0.05 + i * 0.1, 0], [0.13 - i * 0.035, 0.13 - i * 0.035, 0.1], [Math.PI / 2, 0, 0]); break;
      case 'beanie': P('hs', '#e84393', [0, -0.04, 0], [0.37, 0.3, 0.37]); P('cy', '#fd79a8', [0, -0.03, 0], [0.375, 0.08, 0.375]); P('s', '#ffffff', [0, 0.27, 0], 0.08); break;
      case 'pirate': P('b', '#1b1530', [0, 0.08, 0], [0.62, 0.16, 0.26]); P('s', '#1b1530', [0, 0.12, 0], [0.24, 0.12, 0.22]); P('s', '#ffffff', [0, 0.11, 0.21], 0.05); break;
      case 'wizard': P('co', '#4834d4', [0, 0.32, 0], [0.26, 0.7, 0.26]); P('cy', '#4834d4', [0, 0.01, 0], [0.42, 0.02, 0.42]); P('star', '#ffd32a', [0.12, 0.25, 0.17], 0.06); P('star', '#ffd32a', [-0.06, 0.45, 0.1], 0.04); break;
      case 'flowers': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P('s', ['#ff5a8a', '#ffd166', '#a29bfe', '#ffffff'][i % 4], [Math.sin(a) * 0.3, -0.04, Math.cos(a) * 0.3], 0.07); } break;
      case 'bubble': P('s', '#bfe6ff', [0, -0.28, 0], [0.5, 0.5, 0.5], null, 'glass'); P('to', '#dfe6e9', [0, -0.62, 0], [0.42, 0.42, 0.5], [Math.PI / 2, 0, 0]); break;
      case 'fish': P('s', '#ff9f43', [0, 0.1, 0], [0.38, 0.17, 0.19]); P('co4', '#ff9f43', [0, 0.1, -0.42], [0.15, 0.2, 0.08], [-Math.PI / 2, 0, 0]); P('s', '#ffffff', [0.13, 0.15, 0.27], 0.05); P('s', '#ffffff', [-0.13, 0.15, 0.27], 0.05); break;
      case 'straw': P('cy', '#f6d365', [0, 0.01, 0], [0.55, 0.025, 0.55]); P('hs', '#f6d365', [0, 0.02, 0], [0.26, 0.2, 0.26]); P('cy', '#e74c3c', [0, 0.05, 0], [0.265, 0.04, 0.265]); break;
      case 'bunny': for (const x of [-0.12, 0.12]) { P('s', '#ffffff', [x, 0.28, 0], [0.07, 0.25, 0.04], [0, 0, x]); P('s', '#ff9ff3', [x, 0.28, 0.02], [0.04, 0.18, 0.03], [0, 0, x]); } break;
      case 'antlers': for (const x of [-1, 1]) { P('cyl', '#8d5524', [x * 0.14, 0.16, 0], [0.025, 0.3, 0.025], [0, 0, -x * 0.4]); P('cyl', '#8d5524', [x * 0.22, 0.25, 0.04], [0.02, 0.14, 0.02], [0.4, 0, x * 0.6]); } break;
      case 'halo': { const r = P('ring', '#ffe066', [0, 0.18, 0], [0.24, 0.24, 0.5], [Math.PI / 2, 0, 0], 'glow'); h.userData.float = r; break; }
      case 'cake': P('cy', '#ffd1e8', [0, 0.1, 0], [0.26, 0.18, 0.26]); P('cy', '#ffffff', [0, 0.2, 0], [0.27, 0.04, 0.27]); for (let i = 0; i < 3; i++) { P('cyl', ['#74b9ff', '#ff7675', '#55efc4'][i], [(i - 1) * 0.1, 0.3, 0], [0.015, 0.12, 0.015]); P('s', '#ffd32a', [(i - 1) * 0.1, 0.38, 0], 0.025, null, 'glow'); } break;
      case 'bucket': P('cy', '#7f8c8d', [0, 0.12, 0], [0.3, 0.34, 0.3], null, 'metal'); P('to', '#7f8c8d', [0, 0.22, 0], [0.2, 0.2, 0.5], [0, 0, 0], 'metal'); break;
      case 'afro': for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P('s', '#2d1b10', [Math.sin(a) * 0.22, 0.08 + (i % 2) * 0.08, Math.cos(a) * 0.2 - 0.04], 0.2); } P('s', '#2d1b10', [0, 0.2, -0.04], 0.3); break;
      case 'mohawk': for (let i = 0; i < 5; i++) P('co', '#e84393', [0, 0.06, 0.2 - i * 0.1], [0.05, 0.25, 0.08]); break;
      case 'chicken': { P('s', '#ffffff', [0, 0.14, 0], [0.18, 0.16, 0.22]); P('s', '#ffffff', [0, 0.28, 0.13], 0.1); P('co', '#ffa502', [0, 0.27, 0.25], [0.035, 0.08, 0.035], [Math.PI / 2, 0, 0]); P('s', '#ff4757', [0, 0.38, 0.13], [0.03, 0.05, 0.06]); P('s', '#1b1530', [0.06, 0.3, 0.2], 0.02); P('s', '#1b1530', [-0.06, 0.3, 0.2], 0.02); break; }
      case 'police': P('cy', '#1e3799', [0, 0.08, 0], [0.3, 0.12, 0.3]); P('cy', '#111', [0, 0.02, 0.18], [0.2, 0.02, 0.12]); P('star', '#ffd32a', [0, 0.1, 0.29], 0.045); break;
      case 'toilet': P('cyl', '#8d5524', [0, 0.25, 0], [0.025, 0.4, 0.025]); P('hs', '#e74c3c', [0, -0.02, 0], [0.18, 0.12, 0.18], [Math.PI, 0, 0]); break;
      default: break;
    }
  }
  function buildCostume(torso, head, k, col, sz) {
    const P = (kind, c, p, s, r, m) => part(torso, kind, c, p, s, r, m), H = (kind, c, p, s, r, m) => part(head, kind, c, p, s, r, m);
    switch (k) {
      case 'hotdog': for (const x of [-1, 1]) P('s', '#e1a95f', [x * 0.3, -0.02, 0], [0.24, 0.62, 0.42]); P('s', '#c0392b', [0, 0.05, 0.05], [0.22, 0.8, 0.3]); for (let i = 0; i < 5; i++) P('b', '#ffd32a', [(i % 2 ? 0.05 : -0.05), 0.4 - i * 0.18, 0.33], [0.14, 0.04, 0.03], [0, 0, i % 2 ? 0.6 : -0.6]); break;
      case 'banana': { P('s', '#ffe066', [0, 0.05, 0], [0.5, 0.62, 0.48]); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; P('co', '#ffe066', [Math.sin(a) * 0.3, 0.5, Math.cos(a) * 0.3], [0.17, 0.45, 0.06], [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9]); } H('cyl', '#5a3818', [0, 0.45, 0], [0.04, 0.15, 0.04]); break; }
      case 'pizza': { const m = P('co', '#ffcc66', [0, -0.05, 0.36], [0.5, 0.9, 0.05], [0, 0, Math.PI], 'flat'); void m; P('b', '#c0752a', [0, 0.42, 0.37], [0.9, 0.12, 0.08]); for (const [x, y] of [[-0.12, 0.2], [0.14, 0.05], [0, -0.2], [-0.05, 0.28]]) P('cy', '#c0392b', [x, y, 0.42], [0.07, 0.02, 0.07], [Math.PI / 2, 0, 0]); break; }
      case 'shark': P('s', '#7f8fa6', [0, 0.05, -0.02], [0.47, 0.6, 0.46]); P('s', '#f5f6fa', [0, -0.05, 0.12], [0.36, 0.42, 0.36]); H('co', '#7f8fa6', [0, 0.45, -0.05], [0.08, 0.34, 0.2], [-0.3, 0, 0]); P('co', '#7f8fa6', [0, -0.25, -0.5], [0.07, 0.35, 0.18], [-1.9, 0, 0]); for (let i = 0; i < 7; i++) H('co', '#ffffff', [(i - 3) * 0.08, 0.27, 0.27], [0.03, 0.07, 0.03], [Math.PI, 0, 0]); break;
      case 'dino': P('s', '#6ab04c', [0, 0.05, 0], [0.47, 0.6, 0.46]); P('s', '#badc58', [0, 0, 0.16], [0.3, 0.42, 0.3]); for (let i = 0; i < 5; i++) P('co', '#f9ca24', [0, 0.45 - i * 0.18, -0.4 + i * 0.03], [0.07, 0.15, 0.07], [-0.4, 0, 0]); P('co', '#6ab04c', [0, -0.25, -0.55], [0.2, 0.6, 0.2], [-1.8, 0, 0]); break;
      case 'chicken': P('s', '#ffffff', [0, 0.05, 0], [0.48, 0.6, 0.46]); for (const x of [-1, 1]) P('s', '#f5f6fa', [x * 0.45, 0.05, -0.05], [0.12, 0.3, 0.26], [0, 0, x * 0.3]); H('s', '#ff4757', [0, 0.38, 0], [0.06, 0.12, 0.16]); H('co', '#ffa502', [0, -0.02, 0.38], [0.07, 0.14, 0.07], [Math.PI / 2, 0, 0]); break;
      case 'box': P('b', '#c8a27a', [0, 0.02, 0], [0.9, 0.95, 0.85], null, 'matte'); P('b', '#e0c097', [0, 0.02, 0.43], [0.9, 0.12, 0.02]); break;
      case 'astronaut': P('s', '#f5f6fa', [0, 0.02, 0], [0.47, 0.58, 0.45]); P('b', '#dfe6e9', [0, 0.1, -0.42], [0.5, 0.55, 0.2]); P('b', '#e74c3c', [0.1, 0.25, 0.42], [0.12, 0.08, 0.02]); P('b', '#3498db', [-0.1, 0.25, 0.42], [0.12, 0.08, 0.02]); H('s', '#bfe6ff', [0, 0, 0.02], [0.47, 0.47, 0.47], null, 'glass'); break;
      case 'knight': P('s', '#a4b0be', [0, 0.02, 0], [0.47, 0.58, 0.45], null, 'metal'); H('s', '#a4b0be', [0, 0.02, 0], [0.4, 0.4, 0.4], null, 'metal'); H('b', '#2d3436', [0, 0.04, 0.37], [0.26, 0.05, 0.04]); H('co', '#e74c3c', [0, 0.45, -0.05], [0.04, 0.25, 0.12]); break;
      case 'ghost': P('co', '#f5f6fa', [0, -0.05, 0], [0.55, 1.2, 0.55]); H('s', '#f5f6fa', [0, 0.02, 0], [0.4, 0.4, 0.4]); for (const x of [-0.12, 0.12]) H('s', '#111', [x, 0.05, 0.37], [0.06, 0.08, 0.02]); H('s', '#111', [0, -0.12, 0.37], [0.05, 0.05, 0.02]); break;
      case 'carrot': P('co', '#ff7f27', [0, -0.15, 0], [0.48, 1.25, 0.48], [Math.PI, 0, 0]); for (let i = 0; i < 4; i++) H('co', '#2ecc71', [Math.sin(i * 1.6) * 0.08, 0.48, Math.cos(i * 1.6) * 0.08], [0.06, 0.3, 0.06], [Math.cos(i * 1.6) * 0.3, 0, -Math.sin(i * 1.6) * 0.3]); for (let i = 0; i < 3; i++) P('b', '#e05e00', [0, 0.2 - i * 0.25, 0.32 - i * 0.07], [0.2, 0.025, 0.02]); break;
      case 'burger': P('s', '#d68a3a', [0, 0.32, 0], [0.5, 0.25, 0.48]); P('cy', '#5a3818', [0, 0.05, 0], [0.5, 0.13, 0.48]); P('cy', '#2ecc71', [0, 0.15, 0], [0.53, 0.04, 0.51]); P('b', '#ffd32a', [0, 0.12, 0], [0.75, 0.03, 0.75], [0, 0.78, 0]); P('s', '#d68a3a', [0, -0.12, 0], [0.48, 0.18, 0.46]); for (let i = 0; i < 6; i++) P('s', '#fff3c4', [Math.sin(i) * 0.25, 0.52, Math.cos(i) * 0.25], 0.03); break;
      case 'taco': P('s', '#f6c25b', [0, -0.05, 0], [0.18, 0.62, 0.55]); P('s', '#2ecc71', [0, 0.15, 0], [0.16, 0.5, 0.5]); P('s', '#c0392b', [0, 0.25, 0.25], 0.1); break;
      case 'duck': P('s', '#ffe066', [0, 0.02, 0], [0.5, 0.58, 0.48]); H('co', '#ff7f27', [0, -0.08, 0.4], [0.1, 0.2, 0.06], [Math.PI / 2, 0, 0]); P('co', '#ffe066', [0, 0.1, -0.5], [0.15, 0.3, 0.15], [-1.2, 0, 0]); break;
      case 'robot': P('b', '#b2bec3', [0, 0.02, 0], [0.82, 0.95, 0.75], null, 'metal'); P('b', '#2d3436', [0, 0.15, 0.38], [0.4, 0.25, 0.02]); for (let i = 0; i < 3; i++) P('s', ['#e74c3c', '#2ecc71', '#f1c40f'][i], [(i - 1) * 0.11, 0.15, 0.4], 0.04, null, 'glow'); H('b', '#b2bec3', [0, 0.02, 0], [0.7, 0.62, 0.66], null, 'metal'); H('cyl', '#555', [0, 0.38, 0], [0.02, 0.15, 0.02]); H('s', '#e74c3c', [0, 0.47, 0], 0.05, null, 'glow'); for (const x of [-0.14, 0.14]) H('b', '#5cc8ff', [x, 0.05, 0.34], [0.12, 0.08, 0.02], null, 'glow'); break;
      case 'bee': P('s', '#ffd32a', [0, 0.02, 0], [0.47, 0.58, 0.45]); for (let i = 0; i < 3; i++) P('to', '#1b1530', [0, 0.25 - i * 0.22, 0], [0.43 - Math.abs(i - 1) * 0.06, 0.43 - Math.abs(i - 1) * 0.06, 0.4], [Math.PI / 2, 0, 0]); for (const x of [-1, 1]) P('s', '#ecf0f1', [x * 0.25, 0.3, -0.38], [0.22, 0.12, 0.04], [0, x * 0.5, x * 0.4], 'glass'); for (const x of [-1, 1]) { H('cyl', '#1b1530', [x * 0.1, 0.42, 0.05], [0.015, 0.2, 0.015], [0, 0, x * 0.3]); H('s', '#1b1530', [x * 0.14, 0.52, 0.05], 0.04); } break;
      case 'frog': P('s', '#4cd137', [0, 0.02, 0], [0.48, 0.58, 0.46]); P('s', '#c4e538', [0, -0.05, 0.16], [0.3, 0.4, 0.3]); for (const x of [-0.14, 0.14]) { H('s', '#4cd137', [x, 0.3, 0.12], 0.12); H('s', '#ffffff', [x, 0.32, 0.2], 0.08); H('s', '#111', [x, 0.32, 0.27], 0.04); } break;
      case 'pumpkin': for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P('s', '#ff7f27', [Math.sin(a) * 0.15, 0.02, Math.cos(a) * 0.15], [0.32, 0.55, 0.32]); } H('cyl', '#2d6a2d', [0, 0.42, 0], [0.04, 0.15, 0.04]); break;
      case 'avocado': P('s', '#3c6e26', [0, 0, 0], [0.5, 0.62, 0.48]); P('s', '#c5e17a', [0, 0, 0.12], [0.38, 0.5, 0.4]); P('s', '#8d5524', [0, -0.1, 0.38], [0.2, 0.22, 0.12]); break;
      case 'icecream': P('co', '#e1a95f', [0, -0.25, 0], [0.46, 0.85, 0.46], [Math.PI, 0, 0], 'flat'); H('s', '#ffd1e8', [0, 0.18, 0], [0.45, 0.33, 0.45]); H('s', '#c0392b', [0, 0.5, 0], 0.07); break;
      case 'suit': P('s', '#2d3436', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('co4', '#ffffff', [0, 0.25, 0.32], [0.14, 0.3, 0.04], [Math.PI, Math.PI / 4, 0]); P('b', '#e74c3c', [0, 0.18, 0.4], [0.06, 0.22, 0.02]); break;
      case 'hoodie': P('s', '#6c5ce7', [0, -0.02, 0], [0.45, 0.5, 0.43]); P('s', '#6c5ce7', [0, 0.45, -0.25], [0.32, 0.22, 0.2]); P('b', '#5f4dd6', [0, -0.15, 0.4], [0.35, 0.15, 0.03]); break;
      case 'tutu': for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P('co', '#fd79a8', [Math.sin(a) * 0.42, -0.25, Math.cos(a) * 0.42], [0.12, 0.25, 0.06], [Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2]); } break;
      case 'overalls': P('b', '#2e86de', [0, -0.15, 0.3], [0.48, 0.5, 0.12]); for (const x of [-0.14, 0.14]) P('b', '#2e86de', [x, 0.25, 0.32], [0.06, 0.4, 0.03]); break;
      case 'hero': P('s', '#e74c3c', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('heart', '#ffd32a', [0, 0.12, 0.41], 0.09); P('b', '#ffd32a', [0, -0.18, 0.38], [0.6, 0.05, 0.05]); break;
      case 'police': P('s', '#1e3799', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('star', '#ffd32a', [0.15, 0.18, 0.39], 0.06, null, 'metal'); for (let i = 0; i < 3; i++) P('s', '#ffd32a', [0, 0.25 - i * 0.18, 0.43], 0.025); break;
      case 'doctor': P('s', '#ffffff', [0, -0.02, 0], [0.45, 0.5, 0.43]); P('b', '#e74c3c', [0.13, 0.15, 0.4], [0.08, 0.025, 0.02]); P('b', '#e74c3c', [0.13, 0.15, 0.4], [0.025, 0.08, 0.02]); P('to', '#555', [0, 0.32, 0.22], [0.12, 0.12, 0.3], [0.4, 0, 0]); break;
      case 'chef': P('b', '#ffffff', [0, -0.1, 0.32], [0.5, 0.6, 0.1]); break;
      case 'courier': P('to', '#ffffff', [0, 0.33 * sz[1], 0.02], [0.2, 0.2, 0.35], [Math.PI / 2 - 0.25, 0, 0], 'matte'); P('b', '#ffd166', [0.17, 0.15, 0.33], [0.12, 0.1, 0.03], [0, 0.35, 0]); P('b', '#e8323c', [0.17, 0.15, 0.345], [0.07, 0.04, 0.02], [0, 0.35, 0]); for (const x of [-1, 1]) P('b', '#2d3436', [x * 0.17, 0.08, 0.31], [0.04, 0.5, 0.03], [0.32, x * 0.3, 0]); break;
      default: break;
    }
  }
  function buildBack(b, k) {
    const P = (kind, c, p, s, r, m) => part(b, kind, c, p, s, r, m);
    switch (k) {
      case 'bag': P('b', '#7a4fd8', [0.12, -0.12, -0.05], [0.42, 0.42, 0.18]); P('b', '#ffd166', [0.12, -0.05, -0.15], [0.12, 0.1, 0.02]); break;
      case 'backpack': P('b', '#e17055', [0, 0, -0.06], [0.42, 0.5, 0.2]); P('b', '#d35400', [0, -0.12, -0.17], [0.32, 0.18, 0.06]); break;
      case 'cape': { const c = P('b', '#c0392b', [0, -0.25, -0.04], [0.62, 0.95, 0.03]); b.userData.cape = c; break; }
      case 'wings': for (const x of [-1, 1]) P('s', '#ffffff', [x * 0.3, 0.15, -0.08], [0.32, 0.18, 0.05], [0, x * 0.4, x * 0.5]); break;
      case 'batwings': for (const x of [-1, 1]) P('co4', '#2d3436', [x * 0.38, 0.12, -0.08], [0.35, 0.4, 0.04], [Math.PI / 2, 0, x * 1.2]); break;
      case 'jetpack': for (const x of [-0.13, 0.13]) { P('cy', '#b2bec3', [x, 0, -0.08], [0.11, 0.48, 0.11], null, 'metal'); P('co', '#ff7a1a', [x, -0.33, -0.08], [0.08, 0.18, 0.08], [Math.PI, 0, 0], 'glow'); } break;
      case 'shell': P('hs', '#2d6a2d', [0, 0, 0], [0.42, 0.5, 0.25], [-Math.PI / 2, 0, 0]); P('hs', '#4b8b3b', [0, 0, -0.02], [0.3, 0.36, 0.2], [-Math.PI / 2, 0, 0]); break;
      case 'balloon': P('cyl', '#ffffff', [0.2, 0.45, -0.1], [0.008, 1.2, 0.008]); { const bl = P('s', '#ff3b6b', [0.2, 1.15, -0.1], [0.28, 0.34, 0.28]); b.userData.balloon = bl; } break;
      case 'guitar': P('s', '#d35400', [0, -0.18, -0.05], [0.25, 0.3, 0.07]); P('b', '#5a3818', [0, 0.25, -0.05], [0.06, 0.6, 0.04]); break;
      case 'surfboard': P('s', '#00cec9', [0, 0.05, -0.08], [0.22, 0.75, 0.04]); P('b', '#ffffff', [0, 0.05, -0.12], [0.04, 1.2, 0.01]); break;
      case 'flag': P('cyl', '#555', [0.2, 0.4, -0.05], [0.015, 1.2, 0.015]); P('b', '#ff5a8a', [0.38, 0.85, -0.05], [0.35, 0.22, 0.01]); break;
      case 'sword': P('b', '#74b9ff', [0, 0.1, -0.06], [0.08, 0.9, 0.03], [0, 0, 0.5]); P('b', '#ffd32a', [0.1, -0.2, -0.06], [0.3, 0.06, 0.06], [0, 0, 0.5]); break;
      case 'fish': P('s', '#7fb3d5', [0, 0, -0.08], [0.22, 0.45, 0.1]); P('co4', '#7fb3d5', [0, -0.5, -0.08], [0.18, 0.2, 0.05], [Math.PI, 0, 0]); break;
      default: break;
    }
  }
  function buildFoot(f, k, col, i) {
    const P = (kind, c, p, s, r, m) => part(f, kind, c, p, s, r, m);
    switch (k) {
      case 'boots': P('s', '#6d4c2f', [0, 0, 0.03], [0.15, 0.11, 0.22]); P('cy', '#6d4c2f', [0, 0.12, -0.02], [0.11, 0.18, 0.11]); break;
      case 'flippers': P('s', '#2ecc71', [0, -0.02, 0.18], [0.2, 0.04, 0.38]); P('s', col, [0, 0.02, 0], [0.13, 0.09, 0.16]); break;
      case 'clown': P('s', '#e74c3c', [0, 0, 0.12], [0.2, 0.12, 0.36]); P('s', '#ffd32a', [0, 0.08, -0.05], 0.06); break;
      case 'skates': P('s', '#ffffff', [0, 0.04, 0.02], [0.14, 0.12, 0.2]); for (const z of [-0.1, 0.12]) P('cy', '#ff3b6b', [0, -0.08, z], [0.05, 0.12, 0.05], [0, 0, Math.PI / 2]); f.userData.skate = true; break;
      case 'sneakers': P('s', '#ffffff', [0, 0, 0.04], [0.15, 0.1, 0.22]); P('b', '#e74c3c', [0, 0.02, 0.04], [0.31, 0.04, 0.18]); break;
      case 'bunny': P('s', '#ffd1e8', [0, 0, 0.04], [0.17, 0.12, 0.24]); for (const x of [-0.06, 0.06]) P('s', '#ffd1e8', [x, 0.12, 0.12], [0.04, 0.12, 0.03]); break;
      default: P('s', '#3b2a1e', [0, 0.01, 0.06], [0.16, 0.11, 0.24], null, 'matte'); P('cy', '#241812', [0, -0.07, 0.05], [0.15, 0.04, 0.22]); break;
    }
    void i;
  }

  /* =====================================================================
   * POSING: noodle arms, waddling, wobbling heads, ragdolls
   * ===================================================================== */
  const V = () => new (T().Vector3)(), Q = () => new (T().Quaternion)();
  const UP = () => new (T().Vector3)(0, 1, 0);
  const tmpQ = [];
  function qYaw(y) { return new (T().Quaternion)().setFromAxisAngle(new (T().Vector3)(0, 1, 0), y); }
  /** one floppy arm: shoulder S, elbow E, hand H. Verlet points with springs, so it lags, swings and stretches */
  function armStep(arm, S, target, pull, stretch, dt, grav, len) {
    const THREE = T();
    if (!arm.E || !isFinite(arm.H.x) || arm.H.distanceTo(S) > 4.5) { arm.E = S.clone().add(new THREE.Vector3(0, -len * 0.5, 0)); arm.Ep = arm.E.clone(); arm.H = S.clone().add(new THREE.Vector3(0, -len, 0.05)); arm.Hp = arm.H.clone(); }
    const damp = Math.pow(0.88, dt * 60), g = -9.8 * (grav === undefined ? 0.7 : grav) * dt * dt;
    for (const [P, Pp] of [[arm.E, arm.Ep], [arm.H, arm.Hp]]) { const vx = (P.x - Pp.x) * damp, vy = (P.y - Pp.y) * damp, vz = (P.z - Pp.z) * damp; Pp.copy(P); P.x += vx; P.y += vy + g; P.z += vz; }
    if (target) { const k = 1 - Math.pow(1 - clamp(pull, 0, 0.95), dt * 60); arm.H.lerp(target, k); }
    const l1 = len * 0.5; let l2 = len * 0.5;
    if (stretch && target) l2 = clamp(S.distanceTo(target) - l1, len * 0.5, 2.6);
    const d = new THREE.Vector3();
    for (let it = 0; it < 4; it++) {
      d.subVectors(arm.E, S); let L = d.length() || 1e-4; arm.E.copy(S).addScaledVector(d, l1 / L);
      d.subVectors(arm.H, arm.E); L = d.length() || 1e-4; const diff = (L - l2) / L; arm.E.addScaledVector(d, diff * 0.3); arm.H.addScaledVector(d, -diff * 0.7);
    }
    d.subVectors(arm.E, S); const L = d.length() || 1e-4; arm.E.copy(S).addScaledVector(d, l1 / L);
  }
  const Y1 = () => new (T().Vector3)(0, 1, 0);
  function placeSeg(m, A, B, r) { const THREE = T(); const d = new THREE.Vector3().subVectors(B, A), L = d.length(); m.position.copy(A); if (L > 1e-5) m.quaternion.setFromUnitVectors(Y1(), d.multiplyScalar(1 / L)); m.scale.set(r, Math.max(0.02, L), r); }
  function drawArms(ch, S2) { const s = ch.sz[0]; ch.arms.forEach((a, i) => { if (!a.E) return; placeSeg(a.up, S2[i], a.E, 0.105 * s); placeSeg(a.lo, a.E, a.H, 0.09 * s); a.hand.position.copy(a.H); a.hand.scale.setScalar(0.125 * s); }); }
  /** short stumpy legs from the hips to the shoes */
  function drawLegs(ch) { if (!ch.legs) return; const THREE = T(), s = ch.sz; ch.legs.forEach((l, i) => { const x = i ? 1 : -1, hip = new THREE.Vector3(x * 0.16 * s[0], -0.3 * s[1], 0.01).multiply(ch.torso.scale).applyQuaternion(ch.torso.quaternion).add(ch.torso.position), f = ch.feet[i], ank = new THREE.Vector3(0, 0.1, -0.02).multiplyScalar(f.scale.x || 1).applyQuaternion(f.quaternion).add(f.position); placeSeg(l, hip, ank, 0.12 * s[0]); }); }
  K9.drawLegs = drawLegs;
  K9.armStep = armStep;
  /** the shoulder points of a character, from its torso */
  function shoulders(ch) { const THREE = T(), s = ch.sz; return [-1, 1].map(x => new THREE.Vector3(x * 0.39 * s[0], 0.17 * s[1], 0.02).applyQuaternion(ch.torso.quaternion).add(ch.torso.position)); }
  /**
   * Pose a character standing/walking/sitting. P: { feet, yaw, vel, grounded, dt, targets:[T|null,T|null], pulls:[k,k], stretch:[b,b],
   *   seat:{pos, quat}, mode:'walk'|'swim'|'fall'|'umbrella'|'drive'|'sit'|'lie', emote, scale, ko }
   */
  function poseStanding(ch, P) {
    const THREE = T(), st = ch.st || (ch.st = { phase: Math.random() * 6, lean: new THREE.Vector2(), leanV: new THREE.Vector2(), head: new THREE.Vector3(), headV: new THREE.Vector3(), squash: 1, squashV: 0, blink: 2 + Math.random() * 3, lastVel: new THREE.Vector3(), yaw: P.yaw || 0, t: 0, air: 0 });
    const dt = Math.min(P.dt || 0.016, 0.05), s = ch.sz, sc = P.scale || 1; st.t += dt;
    const vel = P.vel || new THREE.Vector3(), hs = Math.hypot(vel.x, vel.z), mode = P.mode || 'walk';
    // facing: turn smoothly
    let dy = (P.yaw || 0) - st.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; st.yaw += dy * Math.min(1, dt * (mode === 'drive' ? 30 : 10));
    // lean into acceleration like a wobbly toy
    const acc = new THREE.Vector3().subVectors(vel, st.lastVel).multiplyScalar(1 / Math.max(dt, 1e-3)); st.lastVel.copy(vel);
    const fw = new THREE.Vector3(Math.sin(st.yaw), 0, Math.cos(st.yaw)), rt2 = new THREE.Vector3(fw.z, 0, -fw.x);
    const wantPitch = clamp(acc.dot(fw) * 0.012 + Math.min(hs, 12) * 0.022, -0.35, 0.45), wantRoll = clamp(-acc.dot(rt2) * 0.01, -0.3, 0.3);
    st.leanV.x += ((wantPitch - st.lean.x) * 90 - st.leanV.x * 9) * dt; st.leanV.y += ((wantRoll - st.lean.y) * 90 - st.leanV.y * 9) * dt; st.lean.addScaledVector(st.leanV, dt);
    // waddle
    if (P.grounded && mode === 'walk') st.phase += dt * (3 + hs * 1.6); else st.phase += dt * 2;
    const walkAmt = mode === 'walk' && P.grounded ? Math.min(1, hs / 3) : 0;
    const roll = Math.sin(st.phase) * 0.2 * walkAmt, bounce = Math.abs(Math.sin(st.phase)) * 0.06 * walkAmt;
    // squash and stretch when landing or jumping
    if (!P.grounded) st.air += dt; else { if (st.air > 0.25) st.squashV -= Math.min(6, st.air * 9); st.air = 0; }
    st.squashV += ((1 - st.squash) * 160 - st.squashV * 11) * dt; st.squash += st.squashV * dt; st.squash = clamp(st.squash, 0.6, 1.35);
    if (!P.grounded && mode === 'walk') st.squash = lerp(st.squash, 1 + clamp(vel.y * 0.02, -0.12, 0.15), dt * 8);
    let tq = qYaw(st.yaw), tpos = P.feet.clone();
    const tiltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(st.lean.x, 0, st.lean.y + roll));
    let torsoH = 0.68 * s[1] * sc;
    if (mode === 'drive' && P.seat) { tq = P.seat.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12 + st.lean.x * 0.3, 0, st.lean.y * 0.4))); tpos = P.seat.pos.clone(); torsoH = 0.38 * s[1] * sc; }
    else if (mode === 'swim') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.25, 0, Math.sin(st.t * 4) * 0.25)));
    else if (mode === 'fall') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35 + Math.sin(st.t * 9) * 0.06, 0, Math.sin(st.t * 3) * 0.2)));
    else if (mode === 'sit') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, 0))); torsoH = 0.4 * s[1] * sc; }
    else if (mode === 'lie') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45, 0, 0.1))); torsoH = 0.32 * sc; }
    else tq.multiply(tiltQ);
    // emotes move the whole body
    const em = P.emote;
    if (em === 'dance') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(st.t * 6) * 0.5, Math.sin(st.t * 12) * 0.25))); torsoH += Math.abs(Math.sin(st.t * 6)) * 0.12; }
    if (em === 'laugh') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25 + Math.sin(st.t * 30) * 0.05, 0, 0)));
    if (P.ko) tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(st.t * 3) * 0.12, 0, Math.sin(st.t * 2.3) * 0.18)));
    ch.torso.position.copy(tpos).add(new THREE.Vector3(0, torsoH + bounce * sc, 0));
    ch.torso.quaternion.copy(tq);
    ch.torso.scale.set(sc * (1 + (1 - st.squash) * 0.5), sc * st.squash, sc * (1 + (1 - st.squash) * 0.5));
    // head on a wobbly spring
    const neck = new THREE.Vector3(0, 0.63 * s[1] * sc * st.squash, 0).applyQuaternion(tq).add(ch.torso.position);
    const hv = st.headV, hp = st.head; if (!st.headInit) { hp.copy(neck); st.headInit = true; }
    if (hp.distanceTo(neck) > 2) hp.copy(neck);
    hv.addScaledVector(new THREE.Vector3().subVectors(neck, hp), 220 * dt); hv.multiplyScalar(Math.pow(0.0009, dt)); hp.addScaledVector(hv, dt);
    ch.head.position.copy(hp); ch.head.quaternion.copy(tq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(hv.length() * 0.04, 0, 0.3) * Math.sin(st.t * 7), Math.sin(st.t * 0.7) * 0.08, Math.sin(st.t * 5) * clamp(hv.length() * 0.03, 0, 0.25))));
    ch.head.scale.setScalar(sc);
    // blinking and googly pupils
    st.blink -= dt; const blinking = st.blink < 0.12; if (st.blink < 0) st.blink = 2 + Math.random() * 4;
    for (const l of ch.lids) l.scale.y = (l.userData.sy || (l.userData.sy = l.scale.y)) * (blinking ? 0.12 : 1);
    ch.pupils.forEach((p, i) => { if (!p.userData.base) p.userData.base = p.position.clone(); const jig = ch.outfit.eyes === 3 ? 0.35 : 0.1; p.position.set(p.userData.base.x + Math.sin(st.t * 9 + i * 2) * jig * Math.min(1, hs / 6 + hv.length() * 0.2), p.userData.base.y - Math.min(0.25, hv.length() * 0.06), p.userData.base.z); });
    // feet
    const fpos = [-1, 1].map(x => {
      if (mode === 'drive' && P.seat) return new THREE.Vector3(x * 0.17 * s[0] * sc, -0.05, 0.42).applyQuaternion(P.seat.quat).add(P.seat.pos);
      if (mode === 'fall') return new THREE.Vector3(x * 0.32 * sc, -0.55 * sc, 0).applyQuaternion(tq).add(ch.torso.position);
      if (mode === 'swim' || mode === 'umbrella' || !P.grounded) return new THREE.Vector3(x * 0.2 * sc, -0.55 * sc + Math.sin(st.t * 10 + x) * 0.08, Math.sin(st.t * 7 + x * 2) * 0.12).applyQuaternion(tq).add(ch.torso.position);
      if (mode === 'sit' || mode === 'lie') return new THREE.Vector3(x * 0.2 * sc, -0.3 * sc, 0.4 * sc).applyQuaternion(tq).add(ch.torso.position);
      const ph = st.phase + (x > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(ph)) * 0.16 * walkAmt, stride = Math.cos(ph) * 0.2 * walkAmt;
      return new THREE.Vector3(x * 0.17 * s[0] * sc, 0.08 * sc + lift, 0.04 + stride).applyQuaternion(qYaw(st.yaw)).add(P.feet);
    });
    ch.feet.forEach((f, i) => { f.position.copy(fpos[i]); f.quaternion.copy(mode === 'drive' && P.seat ? P.seat.quat : qYaw(st.yaw)); f.scale.setScalar(sc); });
    drawLegs(ch);
    // arms
    const S2 = shoulders(ch), len = 0.52 * s[1] * sc * (ch.outfit.size === 4 ? 1.4 : 1);
    for (let i = 0; i < 2; i++) {
      const x = i ? 1 : -1; let tgt = P.targets && P.targets[i], pull = P.pulls ? P.pulls[i] : 0.2, stretch = P.stretch ? P.stretch[i] : false, grav = 0.7;
      if (!tgt) {
        const side = new THREE.Vector3(x, 0, 0).applyQuaternion(tq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qYaw(st.yaw));
        if (em === 'wave' && i === 1) tgt = S2[i].clone().add(new THREE.Vector3(0, 0.55, 0)).addScaledVector(side, 0.25 + Math.sin(st.t * 12) * 0.25), pull = 0.4;
        else if (em === 'cheer' || em === 'dance') tgt = S2[i].clone().add(new THREE.Vector3(0, 0.5 + (em === 'dance' ? Math.sin(st.t * 6 + i * Math.PI) * 0.3 : 0), 0)).addScaledVector(side, 0.25), pull = 0.35;
        else if (em === 'laugh') tgt = S2[i].clone().addScaledVector(side, -0.15).add(new THREE.Vector3(0, -0.2, 0.3).applyQuaternion(tq)), pull = 0.3;
        else if (mode === 'fall') tgt = S2[i].clone().addScaledVector(side, 0.55).add(new THREE.Vector3(0, 0.15, 0).applyQuaternion(tq)).add(new THREE.Vector3(0, Math.sin(st.t * 11 + i) * 0.1, 0)), pull = 0.25;
        else if (mode === 'swim') tgt = S2[i].clone().add(new THREE.Vector3(0, Math.sin(st.t * 5 + i * Math.PI) * 0.4, 0)).addScaledVector(fwd, Math.cos(st.t * 5 + i * Math.PI) * 0.5), pull = 0.3;
        else if (P.ko) tgt = S2[i].clone().addScaledVector(side, 0.3).add(new THREE.Vector3(0, -0.4 + Math.sin(st.t * 4 + i) * 0.1, 0)), pull = 0.1;
        else if (!P.grounded && mode === 'walk') tgt = S2[i].clone().addScaledVector(side, 0.35).add(new THREE.Vector3(0, 0.35 + Math.sin(st.t * 14 + i * 2) * 0.15, 0)), pull = 0.18;
        else if (mode === 'sit' || mode === 'lie') tgt = S2[i].clone().addScaledVector(side, 0.25).add(new THREE.Vector3(0, -0.3, 0.1)), pull = 0.12;
        else { const sw = Math.sin(st.phase + (i ? 0 : Math.PI)) * 0.32 * walkAmt; tgt = S2[i].clone().addScaledVector(side, 0.12).add(new THREE.Vector3(0, -len * 0.92, 0)).addScaledVector(fwd, sw + 0.05); pull = 0.07 + walkAmt * 0.06; }
      }
      armStep(ch.arms[i], S2[i], tgt, pull, stretch, dt, grav, len);
    }
    drawArms(ch, S2);
    // little extras
    if (ch.hat.userData.spin) ch.hat.userData.spin.rotation.y += dt * (8 + hs * 3);
    if (ch.hat.userData.float) ch.hat.userData.float.position.y = 0.18 + Math.sin(st.t * 3) * 0.03;
  }
  K9.poseStanding = poseStanding;

  /* ---------------- real ragdolls ---------------- */
  const RAG = 1 << 11;
  function makeRagdoll(rt, ch, vel, spin) {
    const CANNON = C(), THREE = T(), s = ch.sz, world = rt.world, mat8 = new CANNON.Material({ friction: 0.6, restitution: 0.25 });
    const q = ch.torso.quaternion, tp = ch.torso.position;
    const toW = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(tp);
    const body = (shape, mass, p, rotExtra) => { const b = new CANNON.Body({ mass, material: mat8, linearDamping: 0.05, angularDamping: 0.3 }); b.addShape(shape); b.position.set(p.x, p.y, p.z); const qq = q.clone(); if (rotExtra) qq.multiply(rotExtra); b.quaternion.set(qq.x, qq.y, qq.z, qq.w); b.collisionFilterGroup = RAG; b.collisionFilterMask = ~RAG; b.allowSleep = false; b.velocity.set(vel.x, vel.y, vel.z); world.addBody(b); return b; };
    const torso = body(new CANNON.Sphere(0.4 * Math.max(s[0], s[2])), 6, tp);
    const head = body(new CANNON.Sphere(0.34 * s[0]), 1.6, toW(0, 0.63 * s[1], 0));
    const ua = [], la = [], legs = [];
    for (const x of [-1, 1]) {
      const sh = toW(x * 0.39 * s[0], 0.17 * s[1], 0.02);
      ua.push(body(new CANNON.Cylinder(0.08, 0.08, 0.3, 6), 0.35, sh.clone().add(new THREE.Vector3(0, -0.15, 0))));
      la.push(body(new CANNON.Cylinder(0.08, 0.1, 0.3, 6), 0.35, sh.clone().add(new THREE.Vector3(0, -0.45, 0))));
      legs.push(body(new CANNON.Sphere(0.14), 0.7, toW(x * 0.17 * s[0], -0.58 * s[1], 0.04)));
    }
    const cons = [];
    const add = c => { world.addConstraint(c); cons.push(c); };
    const v3 = (x, y, z) => new CANNON.Vec3(x, y, z);
    add(new CANNON.ConeTwistConstraint(torso, head, { pivotA: v3(0, 0.42 * s[1], 0), pivotB: v3(0, -0.24, 0), axisA: v3(0, 1, 0), axisB: v3(0, 1, 0), angle: 0.7, twistAngle: 0.5, collideConnected: false }));
    [-1, 1].forEach((x, i) => {
      const shL = new THREE.Vector3(x * 0.39 * s[0], 0.17 * s[1], 0.02);
      add(new CANNON.PointToPointConstraint(torso, v3(shL.x, shL.y, shL.z), ua[i], v3(0, 0.15, 0)));
      add(new CANNON.PointToPointConstraint(ua[i], v3(0, -0.15, 0), la[i], v3(0, 0.15, 0)));
      add(new CANNON.PointToPointConstraint(torso, v3(x * 0.16 * s[0], -0.42 * s[1], 0), legs[i], v3(0, 0.12, 0)));
    });
    if (spin) torso.angularVelocity.set(spin.x, spin.y, spin.z);
    return { torso, head, ua, la, legs, cons, all: [torso, head, ...ua, ...la, ...legs] };
  }
  function removeRagdoll(rt, rd) { if (!rd) return; for (const c of rd.cons) { try { rt.world.removeConstraint(c); } catch (e) { /* */ } } for (const b of rd.all) { try { rt.world.removeBody(b); } catch (e) { /* */ } } }
  function poseRagdoll(ch, rd, dt) {
    const THREE = T(), cp = (o, b) => { o.position.set(b.position.x, b.position.y, b.position.z); o.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); };
    cp(ch.torso, rd.torso); cp(ch.head, rd.head); ch.torso.scale.setScalar(1); ch.head.scale.setScalar(1);
    const end = (b, y) => new THREE.Vector3(0, y, 0).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(new THREE.Vector3(b.position.x, b.position.y, b.position.z));
    const S2 = [];
    ch.arms.forEach((a, i) => { const s = end(rd.ua[i], 0.15); S2.push(s); a.E = end(rd.ua[i], -0.15); a.H = end(rd.la[i], -0.17); a.Ep = a.E.clone(); a.Hp = a.H.clone(); });
    drawArms(ch, S2);
    ch.feet.forEach((f, i) => { cp(f, rd.legs[i]); f.position.y -= 0.04; f.scale.setScalar(1); });
    drawLegs(ch);
    const st = ch.st; if (st) { st.yaw = Math.atan2(2 * (rd.torso.quaternion.w * rd.torso.quaternion.y + rd.torso.quaternion.x * rd.torso.quaternion.z), 1 - 2 * (rd.torso.quaternion.y * rd.torso.quaternion.y + rd.torso.quaternion.x * rd.torso.quaternion.x)); st.headInit = false; }
    void dt;
  }
  K9.makeRagdoll = makeRagdoll; K9.removeRagdoll = removeRagdoll; K9.poseRagdoll = poseRagdoll;
  /** remote players: show a floppy pose from the torso rotation they send */
  function poseRemoteFlop(ch, pos, quat, dt) {
    const THREE = T(); ch.torso.position.lerp(pos, Math.min(1, dt * 12)); ch.torso.quaternion.slerp(quat, Math.min(1, dt * 10)); ch.torso.scale.setScalar(1);
    const hp = new THREE.Vector3(0, 0.63 * ch.sz[1], 0).applyQuaternion(ch.torso.quaternion).add(ch.torso.position); ch.head.position.lerp(hp, Math.min(1, dt * 20)); ch.head.quaternion.copy(ch.torso.quaternion);
    const S2 = shoulders(ch); for (let i = 0; i < 2; i++) armStep(ch.arms[i], S2[i], null, 0, false, dt, 1.2, 0.52 * ch.sz[1]); drawArms(ch, S2);
    ch.feet.forEach((f, i) => { f.position.copy(new THREE.Vector3((i ? 1 : -1) * 0.17, -0.55, 0.05).applyQuaternion(ch.torso.quaternion).add(ch.torso.position)); f.quaternion.copy(ch.torso.quaternion); });
    drawLegs(ch);
  }
  /** spinning stars over a knocked-out head */
  function koStars(ch, on, t) {
    const THREE = T();
    if (!ch.stars) { ch.stars = new THREE.Group(); for (let i = 0; i < 4; i++) part(ch.stars, 'star', '#ffd32a', [Math.cos(i / 4 * Math.PI * 2) * 0.35, 0, Math.sin(i / 4 * Math.PI * 2) * 0.35], 0.07, [Math.PI / 2, 0, 0], 'glow'); ch.g.add(ch.stars); }
    ch.stars.visible = !!on; if (!on) return;
    ch.stars.position.copy(ch.head.position).add(new THREE.Vector3(0, 0.45, 0)); ch.stars.rotation.y = t * 5;
  }
  K9.koStars = koStars; K9.poseFlop = poseRemoteFlop; K9.shoulders = shoulders; K9.drawArms = drawArms;
  /** an umbrella for sky-diving */
  function umbrella(ch, on) {
    const THREE = T();
    if (!ch.umb) { ch.umb = new THREE.Group(); const cols = ['#ff5a8a', '#ffd166']; for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(0.95, 4, 6, i / 8 * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.4), mat(cols[i % 2])); seg.material.side = THREE.DoubleSide; ch.umb.add(seg); } part(ch.umb, 'cyl', '#5a3818', [0, -0.55, 0], [0.025, 1.1, 0.025]); part(ch.umb, 's', '#ffd166', [0, 0.85, 0], 0.06); ch.g.add(ch.umb); }
    ch.umb.visible = !!on;
    if (on) { ch.umb.position.copy(ch.head.position).add(new THREE.Vector3(0, 1.25, 0)); ch.umb.rotation.z = Math.sin(performance.now() / 300) * 0.08; }
  }
  K9.umbrella = umbrella;

  /* =====================================================================
   * THE PLAYER: a floppy bubble courier
   * ===================================================================== */
  const CSS = `
.c12-pin{position:absolute;z-index:38;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;font:800 12px Nunito,sans-serif;color:#fff;text-shadow:0 2px 0 #0008;white-space:nowrap}
.c12-pin .ic{width:34px;height:34px;display:grid;place-items:center;font-size:19px;border:3px solid #fff;box-shadow:0 3px 0 #0006;background:var(--c)}
.c12-pin.pin .ic{border-radius:50% 50% 50% 0;transform:rotate(-45deg)}.c12-pin.pin .ic span{transform:rotate(45deg)}
.c12-pin.star .ic{clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);border:0}
.c12-pin.heart .ic{border-radius:50%;}.c12-pin.flag .ic{border-radius:4px 14px 14px 4px}.c12-pin.ring .ic{border-radius:50%;background:transparent;border:5px solid var(--c)}
.c12-pin.edge .ic{opacity:.85}.c12-pin .ar{width:0;height:0;border:8px solid transparent;border-top-color:var(--c);margin-top:-2px}
.c12-pin small{opacity:.85;font-size:10px}
.c12-oof{position:absolute;z-index:37;transform:translate(-50%,-50%);pointer-events:none;font:400 30px "Lilita One",Nunito,sans-serif;color:#ff3b3b;text-shadow:0 3px 0 #000a,0 0 10px #fff8}
.c12-speed{position:absolute;inset:0;z-index:30;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 50%,#ffffff00 0deg 6deg,#ffffff22 6deg 7deg);mask:radial-gradient(circle,transparent 30%,#000 75%);-webkit-mask:radial-gradient(circle,transparent 30%,#000 75%);animation:c12s .25s linear infinite}
@keyframes c12s{to{transform:rotate(7deg)}}
.c12-start{position:absolute;inset:0;z-index:95;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,#ff8fb8cc,#2a1a40ee);pointer-events:auto;overflow:auto}
.c12-start .card{width:min(760px,95vw);background:#fff8ec;border-radius:26px;padding:20px 26px;box-shadow:0 12px 0 #0006;font:700 15px Nunito,sans-serif;color:#2a1a40;max-height:94%;overflow:auto}
.c12-start h1{margin:0;font:400 54px "Lilita One",Nunito,sans-serif;color:#ff5a8a;text-shadow:0 4px 0 #2a1a4022;line-height:1}
.c12-start h3{margin:12px 0 6px}.c12-start .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.c12-start button{min-height:48px;padding:8px 14px;border-radius:14px;border:3px solid #2a1a40;font:800 15px Nunito,sans-serif;cursor:pointer;text-align:left;color:#2a1a40}
.c12-start button small{display:block;font:700 12px Nunito,sans-serif;opacity:.75}.c12-start button:hover{filter:brightness(1.07);transform:translateY(-1px)}
.c12-start input{height:44px;border-radius:12px;border:3px solid #2a1a40;padding:0 12px;font:800 16px Nunito,sans-serif;background:#fff;color:#2a1a40}
.c12-start .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 12px;margin-top:10px;font-size:13px}.c12-start kbd{display:inline-block;min-width:20px;padding:1px 6px;border-radius:6px;background:#2a1a40;color:#fff;font:800 12px Nunito,sans-serif;text-align:center;margin-right:5px}
.c12-start .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const pos3 = b => new (T().Vector3)(b.position.x, b.position.y, b.position.z);
  const toast = (rt, t, secs) => { if (Fizz.Kit5 && Fizz.Kit5.toast) Fizz.Kit5.toast(rt, t, secs || 2.5); };
  K9.toast = toast;
  function banner(rt, text, secs) { const b = mk('div', 'j12-banner', text); rt.kit.ui.appendChild(b); setTimeout(() => b.remove(), (secs || 2) * 1000); }
  K9.banner = banner;
  const me = rt => rt.c12 && rt.c12.me;
  K.hooks.move = K.hooks.move || [];

  K.def('IsleCourier', {
    label: 'Bubble courier (floppy player)', cat: 'Player', icon: '🫧', color: '#ff8fb8',
    desc: 'Put this on the player. A customisable floppy bubble: hold the left/right mouse buttons to reach out and grab anything (boxes, ledges, cars, planes, friends), Q to punch, R to flop like a ragdoll, C to dive, 1-5 for emotes. You sit on vehicles where you can see yourself, and start the game by sky-diving in.',
    defaults: { title: 'Bubble Post', drop: true, start: true, dropHeight: 240 },
    fields: [{ k: 'title', label: 'Game title', type: 'text' }, { k: 'start', label: 'Start screen', type: 'bool', text: 'Name, world and outfit at the start' }, { k: 'drop', label: 'Sky-dive in', type: 'bool', text: 'Jump out of the blimp at the start' }, { k: 'dropHeight', label: 'Drop height', type: 'number', step: 10 }],
    init(rt, o, c, st) {
      css(); const s = S9(rt), s8 = S8(rt);
      s.me = { o, c, st }; s8.courier = { o, c, st }; K9._rt = rt;
      s.outfit = decodeOutfit(store.get('outfit', encodeOutfit(DEFAULT_OUTFIT)));
      s.ch = buildChar(s.outfit); rt.scene.add(s.ch.g);
      o.node.traverse(n => { if (n.isMesh) n.visible = false; });
      s.handsUI = [false, false];
      if (o.body) o.body.addEventListener('collide', e => onBump(rt, e));
      if (o.ctrl) { o.ctrl.baseWalk = o.ctrl.walkSpeed; o.ctrl.baseRun = o.ctrl.runSpeed; o.ctrl.baseJump = o.ctrl.jumpHeight; }
      if (rt._k8world) setTimeout(() => { K8.applyWorld && K8.applyWorld(rt, rt._k8world); if (c.drop !== false) startDrop(rt); }, 60);
      else if (c.start !== false) setTimeout(() => startMenu(rt, c), 30);
      else if (c.drop !== false) startDrop(rt);
    },
    update(rt, o, c, st, dt) { void dt; }
  });

  /* ---------------- the main menu: customise and set things up, THEN press Play ---------------- */
  const MM_CSS = `
.c12-mm{position:absolute;inset:0;z-index:95;pointer-events:auto;display:flex;align-items:stretch;font:800 15px Nunito,sans-serif;color:#fff;background:linear-gradient(90deg,#0d2a4dcc 0%,#0d2a4d88 34%,#0d2a4d00 60%)}
.c12-mm .side{width:min(420px,46vw);padding:26px 30px;display:flex;flex-direction:column;gap:12px;overflow:auto}
.c12-mm .logo{font:400 64px/0.9 "Lilita One",Nunito,sans-serif;letter-spacing:1px;color:#ffd23f;text-shadow:0 5px 0 #c2410c,0 9px 0 #0006;transform:rotate(-4deg);margin:6px 0 2px}
.c12-mm .logo span{display:block;color:#fff;text-shadow:0 5px 0 #1fb5a8,0 9px 0 #0006}
.c12-mm .tag{font:800 14px Nunito,sans-serif;opacity:.9;margin-bottom:8px}
.c12-mm .big{display:flex;align-items:center;gap:12px;min-height:58px;padding:0 20px;border:4px solid #0d2a4d;border-radius:18px;font:400 27px "Lilita One",Nunito,sans-serif;color:#0d2a4d;cursor:pointer;box-shadow:0 6px 0 #0d2a4d;transform:skewX(-6deg);text-align:left}
.c12-mm .big:hover{filter:brightness(1.08);transform:skewX(-6deg) translateY(-2px)}.c12-mm .big:active{transform:skewX(-6deg) translateY(3px);box-shadow:0 2px 0 #0d2a4d}
.c12-mm .big small{display:block;font:800 12px Nunito,sans-serif;opacity:.8}
.c12-mm .play{background:#3ddc84;font-size:38px;min-height:74px}
.c12-mm .pane{position:absolute;right:24px;top:24px;bottom:24px;width:min(440px,46vw);background:#fff8ec;color:#0d2a4d;border:4px solid #0d2a4d;border-radius:22px;box-shadow:0 8px 0 #0006;padding:18px 20px;overflow:auto;display:none}
.c12-mm .pane.on{display:block}.c12-mm .pane h2{margin:0 0 10px;font:400 30px "Lilita One",Nunito,sans-serif}
.c12-mm .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;flex-wrap:wrap}.c12-mm .row>b{min-width:120px}
.c12-mm .seg{display:flex;gap:4px;flex-wrap:wrap}.c12-mm .seg button{border:3px solid #0d2a4d;border-radius:12px;background:#fff;color:#0d2a4d;font:800 13px Nunito,sans-serif;padding:6px 10px;cursor:pointer}.c12-mm .seg button.on{background:#ffd23f}
.c12-mm input[type=text]{height:40px;border-radius:12px;border:3px solid #0d2a4d;padding:0 10px;font:800 15px Nunito,sans-serif;width:180px}
.c12-mm input[type=range]{width:180px}
.c12-mm .keys{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:14px}.c12-mm kbd{background:#0d2a4d;color:#fff;border-radius:7px;padding:1px 8px;font:900 13px Nunito,sans-serif;text-align:center}
.c12-mm .hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);font:800 13px Nunito,sans-serif;opacity:.85;text-shadow:0 2px 0 #0008}`;
  let mmCss = false;
  const SETTINGS0 = { name: '', world: 'own', code: '', gfx: 'med', vol: 1, sens: 1, traffic: 'some', mini: true };
  function settings() { return Object.assign({}, SETTINGS0, store.get('settings', {})); }
  K9.settings = settings;
  function applySettings(rt, set) {
    const r = rt.renderer, dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    try { if (r) { r.setPixelRatio(set.gfx === 'low' ? Math.min(dpr, 0.7) : set.gfx === 'high' ? Math.min(dpr, 1.75) : Math.min(dpr, 1)); if (rt.resize) rt.resize(); } } catch (e) { /* */ }
    try { if (Fizz.Audio.master) Fizz.Audio.master.gain.value = 0.55 * set.vol; if (Fizz.Kit3) Fizz.Kit3.volume = set.vol; } catch (e) { /* */ }
    if (rt.player && rt.player.ctrl) rt.player.ctrl.sensitivity = set.sens;
    const w = rt.w12 && rt.w12.w; if (w) { w.cullScale = set.gfx === 'low' ? 0.6 : set.gfx === 'high' ? 1.35 : 1; w.trafficMax = set.traffic === 'none' ? 0 : set.traffic === 'lots' ? 999 : 26; if (w.mapEl) w.mapEl.style.display = set.mini ? '' : 'none'; }
  }
  K9.applySettings = applySettings;
  function startMenu(rt, c, again) {
    const s = S9(rt); if (s.menu) return;
    if (!mmCss) { mmCss = true; const st = document.createElement('style'); st.textContent = MM_CSS; document.head.appendChild(st); }
    const online = rt.project.multiplayer && rt.project.multiplayer.enabled && K.netConfig(rt.project);
    const set = settings(); if (!set.name) { try { set.name = (localStorage.getItem('fizz-net-name') || '').replace(/^(Courier|Player) \d+$/, ''); } catch (e) { /* */ } }
    s.inMenu = { t: 0 }; if (rt.player && rt.player.ctrl) rt.player.ctrl.canMove = false; if (s.drop) { s.drop = null; if (s.speedEl) { s.speedEl.remove(); s.speedEl = null; } }
    if (rt.kit.driving) K.exitCar(rt);
    if (!again) { const hq = K8.hqSpawn || [0, 2, 0]; if (rt.player) { rt.setWorldPos(rt.player, new L.Vec(hq[0], hq[1] + 0.5, hq[2] + 4)); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); } }
    if (document.pointerLockElement) document.exitPointerLock();
    const btn = (cls, label, sub, col, fn) => { const b = mk('button', 'big ' + cls, mk('span', '', label, sub ? mk('small', '', sub) : null)); if (col) b.style.background = col; b.addEventListener('click', e => { e.stopPropagation(); sfx(rt, 'pop', 0.7); fn(); }); return b; };
    const pane = mk('div', 'pane'), showPane = (title, ...kids) => { pane.innerHTML = ''; pane.append(mk('h2', '', title), ...kids); pane.classList.add('on'); };
    const seg = (opts, cur, fn) => { const box = mk('div', 'seg'); for (const [v, label] of opts) { const b = mk('button', v === cur ? 'on' : '', label); b.addEventListener('click', e => { e.stopPropagation(); fn(v); for (const x of box.children) x.classList.toggle('on', x === b); sfx(rt, 'click', 0.5); }); box.append(b); } return box; };
    const row = (label, el) => mk('div', 'row', mk('b', '', label), el);
    const save = () => { store.set('settings', set); applySettings(rt, set); };
    const range = (min, max, step, v, fn) => { const r = mk('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = v; r.addEventListener('input', () => fn(+r.value)); r.addEventListener('keydown', e => e.stopPropagation()); return r; };
    const settingsPane = () => {
      const name = mk('input'); name.type = 'text'; name.placeholder = 'Your name'; name.maxLength = 16; name.value = set.name || ''; name.addEventListener('keydown', e => e.stopPropagation()); name.addEventListener('input', () => { set.name = name.value.trim(); save(); });
      const code = mk('input'); code.type = 'text'; code.placeholder = 'CODE'; code.maxLength = 4; code.value = set.code || ''; code.style.width = '90px'; code.style.textTransform = 'uppercase'; code.addEventListener('keydown', e => e.stopPropagation()); code.addEventListener('input', () => { set.code = code.value.toUpperCase().replace(/[^A-Z]/g, ''); save(); });
      const worlds = [['own', '🏠 Just me']]; if (online) worlds.push(['group', '👥 New group'], ['join', '🔑 Join code'], ['everyone', '🌍 Everyone']);
      showPane('⚙️ Settings',
        online ? row('🙂 Name', name) : null,
        row('🌍 World', seg(worlds, set.world, v => { set.world = v; save(); })),
        online ? row('🔑 Group code', code) : null,
        row('✨ Graphics', seg([['low', 'Fast'], ['med', 'Normal'], ['high', 'Pretty']], set.gfx, v => { set.gfx = v; save(); })),
        row('🚗 Traffic', seg([['none', 'None'], ['some', 'Some'], ['lots', 'Lots']], set.traffic, v => { set.traffic = v; save(); })),
        row('🗺️ Minimap', seg([[true, 'On'], [false, 'Off']], set.mini, v => { set.mini = v; save(); })),
        row('🔊 Volume', range(0, 1, 0.05, set.vol, v => { set.vol = v; save(); })),
        row('🖱️ Look speed', range(0.3, 3, 0.1, set.sens, v => { set.sens = v; save(); })));
    };
    const helpPane = () => { const k = (a, b) => [mk('kbd', '', a), mk('span', '', b)]; showPane('❓ How to play', mk('p', '', 'Pick up parcels at the depot and deliver them anywhere on the islands. Be quick and don’t smash them!'), mk('div', 'keys', ...k('WASD', 'Walk (Shift runs)'), ...k('Space', 'Jump · umbrella when sky-diving'), ...k('Mouse L / R', 'Grab with left / right hand'), ...k('E', 'Pick up · get in and out'), ...k('Q', 'Punch'), ...k('F', 'Throw'), ...k('R', 'Flop over'), ...k('C', 'Dive'), ...k('1-5', 'Emotes'), ...k('M', 'Big map'), ...k('H', 'Horn'), ...k('G', 'Power-up'), ...k('P', 'Pause / main menu'), ...k('T', 'Chat'), ...k('V', 'Talk'))); };
    const play = () => {
      if ((set.world === 'join') && (!set.code || set.code.length !== 4)) { settingsPane(); toast(rt, '🔑 Type a 4-letter group code first', 2); return; }
      close(); save(); try { if (set.name) localStorage.setItem('fizz-net-name', set.name); } catch (e) { /* */ }
      const nm = set.name || ('Courier ' + Math.floor(100 + Math.random() * 900)), CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      let w = { kind: 'own' }; if (online) { if (set.world === 'everyone') w = { kind: 'everyone' }; else if (set.world === 'join') w = { kind: 'join', code: set.code }; else if (set.world === 'group') { let cd = ''; for (let i = 0; i < 4; i++) cd += CH[Math.floor(Math.random() * CH.length)]; w = { kind: 'group', code: cd }; } }
      const same = s.lastWorld && JSON.stringify(s.lastWorld) === JSON.stringify(w) && set.world !== 'group';
      if (!same && K8.applyWorld) { K8.applyWorld(rt, w, nm); s.lastWorld = w; }
      if (rt.player && rt.player.ctrl) rt.player.ctrl.canMove = true;
      if (!s.played && c.drop !== false) startDrop(rt); s.played = true;
      if (rt.tryLock) rt.tryLock();
    };
    const close = () => { if (s.menu) s.menu.remove(); s.menu = null; s.inMenu = null; if (rt.c12) rt.c12.cut = null; };
    const side = mk('div', 'side', mk('div', 'logo', '📮 BUBBLE', mk('span', '', 'POST')), mk('div', 'tag', c.title && c.title !== 'Bubble Post' ? c.title : 'Totally wobbly parcel delivery'),
      btn('play', '▶ PLAY', again ? 'Back to delivering' : 'Sky-dive into the islands', null, play),
      btn('', '👕 CUSTOMISE', 'Skin, hair, clothes, hats, costumes…', '#ffd23f', () => { pane.classList.remove('on'); if (K9.wardrobe) { s.menu.style.display = 'none'; K9.wardrobe(rt, () => { if (s.menu) s.menu.style.display = ''; }); } }),
      btn('', '⚙️ SETTINGS', 'World, name, graphics, sound', '#7cc8ff', settingsPane),
      btn('', '❓ HOW TO PLAY', 'Keys and tips', '#ff9ec8', helpPane));
    for (const x of K9.menuExtras || []) if (!/Customise/.test(x.label)) side.append(btn('', x.label, x.sub, x.color, () => x.fn(rt, s)));
    s.menu = mk('div', 'c12-mm', side, pane, mk('div', 'hint', again ? 'Your game is paused while you are here' : 'Tip: change your look and settings first, then press PLAY'));
    s.menu.addEventListener('keydown', e => e.stopPropagation()); rt.kit.ui.appendChild(s.menu);
    applySettings(rt, set);
  }
  /** while the menu is open: a slow camera that shows off your little courier */
  function menuCam(rt, dt) {
    const s = rt.c12; if (!s || !s.inMenu || !s.ch || (s.menu && s.menu.style.display === 'none')) return;
    const THREE = T(); s.inMenu.t += dt; const ch = s.ch, f = ch.torso.position.clone(), yaw = ch.st ? ch.st.yaw : 0, a = yaw + 0.35 + Math.sin(s.inMenu.t * 0.25) * 0.25, cp = f.clone().add(new THREE.Vector3(Math.sin(a) * 4.2, 0.7, Math.cos(a) * 4.2));
    const look = f.clone().add(new THREE.Vector3(-Math.cos(a) * 1.3, 0.35, Math.sin(a) * 1.3));
    s.cut = { pose: { pos: cp, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cp, look, new THREE.Vector3(0, 1, 0))), fov: 48, key: 'c12menu', blend: 0.6, blendBack: 0.5 } };
  }
  // the pause menu (P or the pause button) gets "Main menu" and "Customise" buttons in this game
  if (Fizz.Kit3 && Fizz.Kit3.mainExtra) Fizz.Kit3.mainExtra.push((rt, card, btn) => { const s = rt.c12; if (!s || !s.me) return; card.append(btn('🏠 Main menu', () => { Fizz.Kit3.pause(rt, false); startMenu(rt, s.me.c, true); }), btn('👕 Customise', () => { Fizz.Kit3.pause(rt, false); if (K9.wardrobe) K9.wardrobe(rt); }, true)); });
  K9.startMenu = startMenu;

  /* ---------------- sky-diving in ---------------- */
  function startDrop(rt, x, z, h) {
    const s = S9(rt), o = rt.player; if (!o || !o.body) return;
    if (s.rag) endRagdoll(rt, true);
    const hq = K8.hqSpawn || [0, 2, 0], X = x === undefined ? hq[0] + (Math.random() - 0.5) * 20 : x, Z = z === undefined ? hq[2] + 30 + (Math.random() - 0.5) * 20 : z;
    const H = h || (me(rt) && me(rt).c.dropHeight) || 240;
    if (rt.kit.driving) K.exitCar(rt);
    rt.setWorldPos(o, new L.Vec(X, H, Z)); o.body.velocity.set(0, 0, 0);
    s.drop = { phase: 'fall', t: 0 }; if (o.ctrl) o.ctrl.canMove = false;
    if (!s.speedEl) { s.speedEl = mk('div', 'c12-speed'); rt.kit.ui.appendChild(s.speedEl); }
    banner(rt, '🪂 JUMP!', 1.6); sfx(rt, 'whoosh'); sfx(rt, 'wahoo');
    toast(rt, 'Steer with WASD · Space opens your umbrella', 3);
  }
  K9.startDrop = startDrop;
  function dropTick(rt, dt) {
    const s = S9(rt), d = s.drop, o = rt.player; if (!d || !o || !o.body) return;
    const b = o.body, THREE = T(); d.t += dt;
    const yaw = o.ctrl ? o.ctrl.yaw : 0, fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(-fw.z, 0, fw.x);
    let ix = 0, iz = 0; if (rt.keys.has('w') || rt.keys.has('up')) iz += 1; if (rt.keys.has('s') || rt.keys.has('down')) iz -= 1; if (rt.keys.has('d') || rt.keys.has('right')) ix += 1; if (rt.keys.has('a') || rt.keys.has('left')) ix -= 1;
    const sp = d.phase === 'fall' ? 16 : 7, want = fw.multiplyScalar(iz * sp).addScaledVector(rgt, ix * sp);
    b.velocity.x += (want.x - b.velocity.x) * Math.min(1, dt * 2); b.velocity.z += (want.z - b.velocity.z) * Math.min(1, dt * 2);
    const ground = (K8.heightAt ? K8.heightAt(b.position.x, b.position.z) : 0), above = b.position.y - 0.8 - Math.max(ground, -0.3);
    if (d.phase === 'fall') { b.velocity.y = Math.max(b.velocity.y, -40); if (rt.keys.has('space') && d.t > 0.6) { d.phase = 'umbrella'; sfx(rt, 'umbrella'); } else if (above < 70 && !d.warned) { d.warned = true; banner(rt, '☂️ SPACE! SPACE!', 1.4); } if ((d.w = (d.w || 0) - dt) <= 0) { d.w = 0.9; sfx(rt, 'whoosh', 0.5); } }
    else b.velocity.y = Math.max(b.velocity.y - 0 * dt, -4.2);
    const grounded = o.ctrl && o.ctrl.grounded;
    if ((grounded || above < 0.25) && d.t > 0.5) {
      const was = d.phase; s.drop = null; if (o.ctrl) o.ctrl.canMove = true; if (s.speedEl) { s.speedEl.remove(); s.speedEl = null; }
      if (was === 'fall') { startRagdoll(rt, 2, 0, 2, 0, { splat: true }); sfx(rt, 'splat'); } else { sfx(rt, 'boing', 0.6); if (s.ch && s.ch.st) s.ch.st.squashV = -5; }
      if (s.onLand) { const f = s.onLand; s.onLand = null; f(); }
    }
    if (s.speedEl) s.speedEl.style.opacity = d.phase === 'fall' ? '1' : '0.25';
  }

  /* ---------------- bumping into things ---------------- */
  function onBump(rt, e) {
    const s = S9(rt), o = rt.player; if (!o || s.rag || s.drop || rt.kit.driving || (rt.time - (s.lastBump || -9)) < 0.6) return;
    if (s.power && s.power.id === 'shield' && s.power.until > rt.time) return;
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), n = e.contact.ni, ny = Math.abs(n.y);
    if (e.body && e.body.collisionFilterGroup === RAG) return;
    if (ny < 0.55 && v > 9.5) { s.lastBump = rt.time; const b = o.body; startRagdoll(rt, 1.6, -b.velocity.x * 0.45, 3.5, -b.velocity.z * 0.45, { bonk: true }); sfx(rt, 'bonk'); }
    else if (ny > 0.6 && v > 17) { s.lastBump = rt.time; startRagdoll(rt, 2, 0, 1.5, 0, { splat: true }); sfx(rt, 'splat'); }
  }

  /* ---------------- ragdolling ---------------- */
  function startRagdoll(rt, secs, vx, vy, vz, how) {
    const s = S9(rt), s8 = S8(rt), o = rt.player; how = how || {};
    if (!o || !o.body || !s.ch) return false;
    if (rt.kit.driving) { if (!how.explosion) return false; K.exitCar(rt); }
    if (s.power && s.power.id === 'shield' && s.power.until > rt.time && !how.self) { sfx(rt, 'boing', 0.5); return false; }
    const b = o.body, CANNON = C(), THREE = T();
    const v = new THREE.Vector3(b.velocity.x + (vx || 0), b.velocity.y + (vy || 0), b.velocity.z + (vz || 0));
    if (v.length() > 26) v.setLength(26);
    if (s.drop) { s.drop = null; if (s.speedEl) { s.speedEl.remove(); s.speedEl = null; } }
    releaseAll(rt);
    if (s.rag) { for (const p of s.rag.rd.all) { p.velocity.x += vx || 0; p.velocity.y += vy || 0; p.velocity.z += vz || 0; } s.rag.min = Math.max(s.rag.min, s.rag.t + (secs || 1.4)); s.rag.ko = s.rag.ko || !!how.ko; return true; }
    const spin = new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6).multiplyScalar(how.explosion ? 2.2 : how.dive ? 0.3 : 1);
    if (how.dive) { const f = new THREE.Vector3(vx, 0, vz).normalize(); spin.set(f.z * 7, 0, -f.x * 7); }
    const rd = makeRagdoll(rt, s.ch, v, spin);
    s.rag = { rd, t: 0, min: secs || 1.4, still: 0, ko: !!how.ko, how };
    s.saved = { type: b.type, mask: b.collisionFilterMask, group: b.collisionFilterGroup, resp: b.collisionResponse };
    b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.collisionFilterMask = 0; b.velocity.set(0, 0, 0);
    if (o.ctrl) o.ctrl.canMove = false;
    s8.fl = { t: 0, min: secs || 1.4, dive: !!how.dive };
    if (how.explosion) { sfx(rt, 'waah'); sfx(rt, 'slideUp', 0.6); } else if (how.dive) sfx(rt, 'wahoo', 0.8); else if (!how.quiet) sfx(rt, Math.random() < 0.5 ? 'oof' : 'waah', 0.8);
    if (s8.job && s8.job.carried) { s8.job.carried = false; }
    return true;
  }
  function endRagdoll(rt, quiet) {
    const s = S9(rt), s8 = S8(rt), o = rt.player, r = s.rag; if (!r) return;
    const tp = pos3(r.rd.torso), CANNON = C();
    removeRagdoll(rt, r.rd); s.rag = null; s8.fl = null;
    if (o && o.body) {
      const b = o.body, sv = s.saved || {};
      b.type = sv.type !== undefined ? sv.type : CANNON.Body.DYNAMIC; b.collisionResponse = sv.resp !== undefined ? sv.resp : true; b.collisionFilterMask = sv.mask !== undefined ? sv.mask : -1;
      const g = K8.heightAt ? K8.heightAt(tp.x, tp.z) : -50;
      b.position.set(tp.x, Math.max(tp.y + 0.3, g + 0.85), tp.z); b.velocity.set(0, 0, 0); b.wakeUp && b.wakeUp();
      o.node.position.set(b.position.x, b.position.y, b.position.z);
      if (o.ctrl) o.ctrl.canMove = true;
    }
    if (s.ch && s.ch.st) { s.ch.st.squash = 0.65; s.ch.st.squashV = 3; }
    if (!quiet) sfx(rt, 'boing', 0.45);
  }
  K9.startRagdoll = startRagdoll; K9.endRagdoll = endRagdoll;
  // the courier kit's flops become real ragdolls
  K8.onFlop = (rt, secs, vx, vy, vz, dive, explosion) => { if (!me(rt)) return false; startRagdoll(rt, secs, vx, vy, vz, { dive, explosion }); return true; };
  K8.onGetUp = rt => { if (!me(rt)) return false; const r = S9(rt).rag; if (r && r.t > r.min * 0.5) endRagdoll(rt); return true; };
  K8.sfxHook = (rt, n, v) => sfx(rt, n, v);
  K8.forceGetUp = rt => { if (me(rt) && S9(rt).rag) endRagdoll(rt, true); };
  function ragTick(rt, dt) {
    const s = S9(rt), r = s.rag, o = rt.player; if (!r || !o) return;
    r.t += dt; const tb = r.rd.torso, sp = Math.hypot(tb.velocity.x, tb.velocity.y, tb.velocity.z);
    if (S8(rt).fl) S8(rt).fl.t = r.t;
    // float in water
    const sea = K9.waterLevel ? K9.waterLevel(tb.position.x, tb.position.z) : -0.3;
    for (const p of r.rd.all) if (p.position.y < sea) { p.velocity.y += (sea - p.position.y) * 30 * dt + 4 * dt; p.velocity.x *= 1 - dt * 1.5; p.velocity.z *= 1 - dt * 1.5; p.velocity.y *= 1 - dt * 2; }
    // cap silly speeds (no flying off to the moon)
    for (const p of r.rd.all) { const v = p.velocity, l = Math.hypot(v.x, v.y, v.z); if (l > 34) { v.x *= 34 / l; v.y *= 34 / l; v.z *= 34 / l; } }
    r.still = sp < 1.3 ? r.still + dt : 0;
    const wantUp = (rt.keys.has('space') || rt.keys.has('r')) && r.t > Math.min(r.min, 1) * 0.6 && sp < 4;
    if ((r.t > r.min && r.still > 0.5 && !r.ko) || (r.ko && r.t > r.min + 1.2 && r.still > 0.3) || (wantUp && !r.ko) || r.t > 12 || tb.position.y < -60) { endRagdoll(rt); return; }
    // the invisible capsule follows the body, so the camera and friends see you where you are
    const b = o.body; b.position.set(tb.position.x, tb.position.y + 0.15, tb.position.z); b.velocity.set(0, 0, 0);
  }

  /* ---------------- hands: reach, grab, hang on, drag, pull ---------------- */
  function aimDir(rt) { const THREE = T(), d = new THREE.Vector3(); rt.camera.getWorldDirection(d); return d; }
  function handBtn(rt, i) { return i ? rt.keys.has('rightmouse') : rt.keys.has('mouse'); }
  function release(rt, i, fling) {
    const s = S9(rt), h = s.hands[i]; if (!h) return;
    if (h.con) { try { rt.world.removeConstraint(h.con); } catch (e) { /* */ } }
    if (h.ent && h.ent.release) h.ent.release(fling || null);
    s.hands[i] = null; sfx(rt, 'letgo', 0.6);
  }
  function releaseAll(rt) { release(rt, 0); release(rt, 1); }
  K9.releaseAll = releaseAll;
  function tryGrab(rt, i, S, dir, reach) {
    const s = S9(rt), o = rt.player, CANNON = C(), THREE = T(), b = o.body;
    const end = S.clone().addScaledVector(dir, reach), res = new CANNON.RaycastResult();
    const g0 = b.collisionFilterGroup; b.collisionFilterGroup = 0;
    rt.world.raycastClosest(new CANNON.Vec3(S.x, S.y, S.z), new CANNON.Vec3(end.x, end.y, end.z), { skipBackfaces: true, collisionFilterMask: ~RAG }, res);
    b.collisionFilterGroup = g0;
    let best = null;
    if (res.hasHit && res.body && res.body.collisionResponse !== false && !(res.body.rto && res.body.rto === o)) best = { d: res.distance, body: res.body, point: new THREE.Vector3(res.hitPointWorld.x, res.hitPointWorld.y, res.hitPointWorld.z) };
    // people, animals and other things that are not physics bodies
    const probe = S.clone().addScaledVector(dir, reach * 0.75);
    for (const prov of K9.entityProviders) { let list = []; try { list = prov(rt, probe, 1.1) || []; } catch (e) { /* */ } for (const en of list) { const d = S.distanceTo(en.pos); if (d < reach + (en.r || 0.5) && (!best || d < best.d)) best = { d, ent: en, point: en.pos.clone() }; } }
    // friends
    if (rt.net) for (const [pid, av] of rt.net.avatars) { if (!av.o.visible && !(s.remotes.get(pid))) continue; const d = probe.distanceTo(av.cur); if (d < 1.1 && (!best || S.distanceTo(av.cur) < best.d)) best = { d: S.distanceTo(av.cur), remote: pid, point: av.cur.clone(), name: av.name }; }
    if (!best) return null;
    let h;
    if (best.ent) { h = { kind: 'ent', ent: best.ent }; if (best.ent.grab) best.ent.grab(() => s.handPos[i]); }
    else if (best.remote) { h = { kind: 'remote', pid: best.remote, t: 0 }; toast(rt, '🫳 You grabbed ' + (best.name || 'a friend') + '!', 1.4); }
    else {
      const bd = best.body, q = new THREE.Quaternion(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w), local = best.point.clone().sub(pos3(bd)).applyQuaternion(q.clone().invert());
      if (bd.type === CANNON.Body.DYNAMIC && bd.mass > 0) {
        const pa = best.point.clone().sub(pos3(b)).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert());
        const con = new CANNON.PointToPointConstraint(b, new CANNON.Vec3(pa.x, pa.y, pa.z), bd, new CANNON.Vec3(local.x, local.y, local.z), 260);
        rt.world.addConstraint(con); bd.wakeUp && bd.wakeUp();
        h = { kind: 'dyn', body: bd, con, local };
        const j = S8(rt).job; if (j && j.o && j.o.body === bd) { j.carried = false; if (j.phase === 'pickup') { j.phase = 'go'; j.started = true; } }
      } else h = { kind: 'fix', body: bd, local, last: best.point.clone(), vel: new THREE.Vector3() };
    }
    sfx(rt, 'grab', 0.8);
    return h;
  }
  function handsTick(rt, dt) {
    const s = S9(rt), o = rt.player, THREE = T(); if (!o || !o.body || !s.ch) return;
    const b = o.body, ch = s.ch, dir = aimDir(rt), S2 = shoulders(ch), reach = 1.45 * ch.sz[1] * (s.ch.outfit.size === 4 ? 1.4 : 1);
    s.handPos = s.handPos || [new THREE.Vector3(), new THREE.Vector3()]; s.targets = [null, null]; s.pulls = [0.2, 0.2]; s.stretch = [false, false];
    const blocked = rt.kit.modal || s.menu || (rt.kit.chatInput) || !document.pointerLockElement && !rt.touch;
    const sticky = s.power && s.power.id === 'sticky' && s.power.until > rt.time;
    let hangA = new THREE.Vector3(), hanging = 0;
    for (let i = 0; i < 2; i++) {
      const held = !blocked && handBtn(rt, i) && !s.rag && !rt.kit.driving && !s.drop;
      let h = s.hands[i];
      if (!held && h) { release(rt, i, b.velocity); h = null; }
      if (held && !h) { h = s.hands[i] = tryGrab(rt, i, S2[i], dir, reach); }
      if (held) {
        s.targets[i] = S2[i].clone().addScaledVector(dir, reach * 0.95); s.pulls[i] = 0.45;
        if (s.punch && s.punch.side === i) { /* punching arm handled below */ }
      }
      if (!h) { s.handPos[i].copy(s.targets[i] || S2[i]); continue; }
      if (h.kind === 'dyn') {
        if (!h.body.world) { release(rt, i); continue; }
        const want = S2[i].clone().addScaledVector(dir, reach * 0.8), pa = want.clone().sub(pos3(b)).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert());
        h.con.pivotA.set(pa.x, pa.y, pa.z);
        const W = pos3(h.body).add(h.local.clone().applyQuaternion(new THREE.Quaternion(h.body.quaternion.x, h.body.quaternion.y, h.body.quaternion.z, h.body.quaternion.w)));
        s.targets[i] = W; s.pulls[i] = 0.6; s.stretch[i] = true; s.handPos[i].copy(W);
        if (W.distanceTo(S2[i]) > 3.4 && !sticky) { release(rt, i); toast(rt, '😵 Lost grip!', 1); }
      } else if (h.kind === 'fix') {
        const bd = h.body, q = new THREE.Quaternion(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w), W = pos3(bd).add(h.local.clone().applyQuaternion(q));
        const raw = W.clone().sub(h.last).multiplyScalar(1 / Math.max(dt, 1e-3)); if (raw.length() > 80) raw.setLength(80); h.vel.lerp(raw, 0.5); h.last.copy(W);
        s.targets[i] = W; s.pulls[i] = 0.7; s.stretch[i] = true; s.handPos[i].copy(W);
        const dist = W.distanceTo(S2[i]);
        if (dist > 3.6 && !sticky) { release(rt, i); toast(rt, '😵 Lost grip!', 1); continue; }
        hanging++; hangA.add(spring(b, S2[i], W, h.vel, reach * 0.62));
      } else if (h.kind === 'ent') {
        const W = h.ent.pos ? h.ent.pos.clone() : S2[i].clone(); s.handPos[i].copy(S2[i].clone().addScaledVector(dir, reach * 0.8)); s.targets[i] = h.ent.heavy ? W : s.handPos[i].clone(); s.pulls[i] = 0.6; s.stretch[i] = !!h.ent.heavy;
        if (h.ent.gone) { release(rt, i); continue; }
        if (h.ent.heavy) { hanging++; hangA.add(spring(b, S2[i], W, h.ent.vel || new THREE.Vector3(), reach * 0.62)); }
      } else if (h.kind === 'remote') {
        const av = rt.net && rt.net.avatars.get(h.pid); if (!av) { release(rt, i); continue; }
        const W = av.cur.clone(); s.targets[i] = W; s.pulls[i] = 0.6; s.stretch[i] = true;
        const hand = S2[i].clone().addScaledVector(dir, reach * 0.85); hand.y += 0.3; s.handPos[i].copy(hand);
        h.t -= dt; if (h.t <= 0) { h.t = 0.1; K.netSend(rt, '__j12 pull', { to: h.pid, x: +hand.x.toFixed(2), y: +hand.y.toFixed(2), z: +hand.z.toFixed(2), name: rt.net.name, from: rt.net.id }); }
      }
    }
    // hanging on: our own velocity comes from springs, not from walking
    if (hanging && s.vPre) {
      const v = s.vPre.clone().add(hangA.multiplyScalar(dt));
      // swing with WASD
      const yaw = o.ctrl ? o.ctrl.yaw : 0, fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(-fw.z, 0, fw.x);
      let ix = 0, iz = 0; if (rt.keys.has('w')) iz++; if (rt.keys.has('s')) iz--; if (rt.keys.has('d')) ix++; if (rt.keys.has('a')) ix--;
      v.addScaledVector(fw, iz * 7 * dt).addScaledVector(rgt, ix * 7 * dt);
      // climb: Space pulls you up and over
      if (rt.keys.has('space') && !s.climbT) { s.climbT = 0.45; const pullTo = new THREE.Vector3(); let n = 0; for (const hh of s.hands) if (hh && hh.kind === 'fix') { pullTo.add(hh.last); n++; } if (n) { pullTo.multiplyScalar(1 / n); const up = pullTo.clone().sub(pos3(b)); v.addScaledVector(up.normalize(), 5).add(new THREE.Vector3(0, 5.5, 0)); sfx(rt, 'swish', 0.7); if (n === 2) setTimeout(() => releaseAll(rt), 140); } }
      b.velocity.set(v.x, v.y, v.z);
      if (o.ctrl) o.ctrl.hanging = true;
      // fun: shout when getting dragged fast
      const rel = Math.hypot(v.x, v.z); if (rel > 12 && (s.wheeT = (s.wheeT || 0) - dt) <= 0) { s.wheeT = 3.5; sfx(rt, 'wahoo', 0.7); }
    } else if (o.ctrl) o.ctrl.hanging = false;
    if (s.climbT) { s.climbT -= dt; if (s.climbT <= 0) s.climbT = 0; }
    // package carried with E: both hands on the box
    const j = S8(rt).job; if (j && j.carried && j.o && !j.o.destroyed && !s.targets[0] && !s.targets[1]) { const p = j.o.node.getWorldPosition(new THREE.Vector3()), side = new THREE.Vector3(Math.cos(s.ch.st ? s.ch.st.yaw : 0), 0, -Math.sin(s.ch.st ? s.ch.st.yaw : 0)), w = (j.type.size ? j.type.size[0] : 0.7) / 2 + 0.05; s.targets = [p.clone().addScaledVector(side, w), p.clone().addScaledVector(side, -w)]; s.pulls = [0.5, 0.5]; s.stretch = [true, true]; }
    // punching arm
    if (s.punch) { const P = s.punch; P.t += dt; const k = P.t < 0.09 ? P.t / 0.09 : Math.max(0, 1 - (P.t - 0.09) / 0.2); s.targets[P.side] = S2[P.side].clone().addScaledVector(dir, reach * (0.6 + k * 0.9)); s.pulls[P.side] = 0.85; s.stretch[P.side] = true; if (!P.hit && P.t >= 0.08) { P.hit = true; punchHit(rt, S2[P.side], dir); } if (P.t > 0.3) s.punch = null; }
  }
  /** a rope-like spring from my shoulder to a grip point: returns an acceleration */
  function spring(b, S, W, wv, slack) {
    const THREE = T(), d = W.clone().sub(S), L = d.length(), a = new THREE.Vector3();
    if (L > slack) a.addScaledVector(d.normalize(), (L - slack) * 80);
    a.add(new THREE.Vector3(wv.x - b.velocity.x, (wv.y - b.velocity.y) * 0.6, wv.z - b.velocity.z).multiplyScalar(L > slack * 0.9 ? 5 : 1.2));
    a.y += 4.5;
    if (a.length() > 160) a.setLength(160);
    return a;
  }

  /* ---------------- punches and knock-outs ---------------- */
  function punch(rt) {
    const s = S9(rt); if (s.punch || s.rag || rt.kit.driving || s.drop) return;
    s.punchSide = s.punchSide ? 0 : 1; s.punch = { t: 0, side: s.punchSide, hit: false }; sfx(rt, 'swish', 0.8);
  }
  function punchHit(rt, S, dir) {
    const s = S9(rt), THREE = T(), CANNON = C(), strong = s.power && s.power.id === 'slap' && s.power.until > rt.time ? 3 : 1;
    let hit = false;
    for (const prov of K9.entityProviders) { let list = []; try { list = prov(rt, S.clone().addScaledVector(dir, 1.1), 1.4) || []; } catch (e) { /* */ } for (const en of list) { const to = en.pos.clone().sub(S); if (to.length() < 2 && to.normalize().dot(dir) > 0.3 && en.hit) { en.hit(new THREE.Vector3(dir.x * 9 * strong, 4 + 2 * strong, dir.z * 9 * strong), true); hit = true; if (K8.heat && en.kind === 'person') K8.heat(rt, 0.15); } } }
    if (rt.net) for (const [pid, av] of rt.net.avatars) { const to = av.cur.clone().sub(S); if (to.length() < 2.1 && to.normalize().dot(dir) > 0.3) { K.netSend(rt, '__c12 punch', { to: pid, dx: +dir.x.toFixed(2), dz: +dir.z.toFixed(2), s: strong, name: rt.net.name, from: rt.net.id }); hit = true; } }
    const o = rt.player, b = o.body, res = new CANNON.RaycastResult(), end = S.clone().addScaledVector(dir, 1.7), g0 = b.collisionFilterGroup; b.collisionFilterGroup = 0;
    rt.world.raycastClosest(new CANNON.Vec3(S.x, S.y, S.z), new CANNON.Vec3(end.x, end.y, end.z), { skipBackfaces: true, collisionFilterMask: ~RAG }, res); b.collisionFilterGroup = g0;
    if (res.hasHit && res.body.type === CANNON.Body.DYNAMIC && res.body.mass > 0) { const m = res.body.mass, imp = Math.min(m * 9, 60) * strong; res.body.wakeUp && res.body.wakeUp(); res.body.applyImpulse(new CANNON.Vec3(dir.x * imp, Math.abs(dir.y) * imp + imp * 0.3, dir.z * imp), res.hitPointWorld); hit = true; }
    sfx(rt, hit ? (Math.random() < 0.5 ? 'punch' : 'smack') : 'swish', hit ? 1 : 0.3);
    if (hit && rt.shakeAmt !== undefined) { rt.shakeAmt = 0.12; rt.shakeDur = rt.shakeT = 0.15; }
  }

  /* ---------------- driving: you sit on top, the camera orbits ---------------- */
  function seatOf(veh) {
    const THREE = T(), rec = K9.vehicleSeats.get(veh); let seat = rec;
    if (!seat) {
      let named = null; veh.node.traverse(n => { const ro = n.userData && n.userData.rto; if (!named && ro && ro !== veh && /^seat/i.test(ro.name)) named = n; });
      if (named) seat = { node: named };
      else { const inv = new THREE.Matrix4().copy(veh.node.matrixWorld).invert(), box = new THREE.Box3(), tmp = new THREE.Box3(); veh.node.traverse(n => { if (n.isMesh && n.geometry) { if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); tmp.copy(n.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld)); box.union(tmp); } }); const c = box.getCenter(new THREE.Vector3()); seat = { local: new THREE.Vector3(c.x, box.max.y - 0.3, c.z - (box.max.z - box.min.z) * 0.08) }; }
      K9.vehicleSeats.set(veh, seat);
    }
    const q = veh.node.getWorldQuaternion(new THREE.Quaternion());
    const pos = seat.node ? seat.node.getWorldPosition(new THREE.Vector3()) : seat.local.clone().applyMatrix4(veh.node.matrixWorld);
    return { pos, quat: q };
  }
  K9.seatOf = seatOf;
  const origCam = K.cameraPose;
  K.cameraPose = function (rt, dt) {
    const s = rt.c12;
    if (s && s.cut && s.cut.pose) return s.cut.pose;
    const d = rt.kit && rt.kit.driving;
    if (s && s.me && d && d.o && !d.o.destroyed) {
      const THREE = T(), c = s.cam, vp = d.o.node.getWorldPosition(new THREE.Vector3()), vy = (() => { const e = new THREE.Euler().setFromQuaternion(d.o.node.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return e.y; })();
      if (!c.init || c.veh !== d.o) { c.init = true; c.veh = d.o; c.yaw = vy + Math.PI; c.pitch = -0.5; }
      const sens = 0.0028 * ((rt.player && rt.player.ctrl && rt.player.ctrl.sensitivity) || 1);
      if (document.pointerLockElement && (rt.mouse.dx || rt.mouse.dy)) { c.yaw -= rt.mouse.dx * sens; c.pitch = clamp(c.pitch - rt.mouse.dy * sens, -1.2, 0.5); c.idle = 0; } else c.idle += dt || 0.016;
      const speed = Math.abs(d.st.speed !== undefined ? d.st.speed : d.st.vel ? d.st.vel.length() : 0);
      if (c.idle > 1.3 && speed > 3) { let dy = vy + Math.PI - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.yaw += dy * Math.min(1, (dt || 0.016) * 1.6); }
      const dist = (d.c.camDistance || 8) + (d.c.copter ? 4 : 0), seatNow = seatOf(d.o), tgt = (seatNow ? seatNow.pos.clone() : vp.clone()).add(new THREE.Vector3(0, 1.0, 0)); // aim at you in the seat, not the middle of the car
      const pitch = clamp(c.pitch - (c.lift || 0), -1.35, 0.5);
      const off = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(c.yaw) * Math.cos(pitch)).multiplyScalar(dist);
      const pos = tgt.clone().add(off); const g = K8.heightAt ? K8.heightAt(pos.x, pos.z) + 0.5 : -Infinity; if (pos.y < g) pos.y = g;
      // if the vehicle itself hides you (a van's cargo box, a bin lorry), the camera floats up until it can see you again
      const rc = c.rc || (c.rc = new THREE.Raycaster()), look = tgt.clone().sub(pos), ll = look.length(); rc.set(pos, look.normalize()); rc.near = 0; rc.far = Math.max(0.1, ll - 0.7);
      let hidden = false; try { hidden = rc.intersectObject(d.o.node, true).some(h => h.object.visible !== false && h.object.isMesh); } catch (e) { /* */ }
      c.seeT = hidden ? 0 : (c.seeT || 0) + (dt || 0.016); c.lift = clamp((c.lift || 0) + (hidden ? 1.4 : c.seeT > 2 ? -0.2 : 0) * (dt || 0.016), 0, 0.6);
      const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, tgt, new THREE.Vector3(0, 1, 0)));
      return { pos, quat, fov: 66 + Math.min(14, speed * 0.4), key: 'c12drive', blend: 0.35, blendBack: 0.35 };
    }
    if (s && s.cam) s.cam.init = false;
    return origCam(rt, dt);
  };

  /* ---------------- every frame ---------------- */
  K.hook('pre', (rt) => { const s = rt.c12; if (!s || !s.me || !rt.player || !rt.player.body) return; s.vPre = pos3({ position: rt.player.body.velocity }); });
  K.hooks.move.push((rt, dt) => {
    const s = rt.c12; if (!s || !s.me || !rt.player) return;
    try {
      dropTick(rt, dt); ragTick(rt, dt);
      if (!s.rag) handsTick(rt, dt);
      powerMove(rt, dt);
      // a friend pulling me
      const s8 = S8(rt), b = rt.player.body;
      if (s8.pull && performance.now() < s8.pull.until && !rt.kit.driving && b) {
        const p = s8.pull, tgt = s.rag ? s.rag.rd.torso : b, dx = p.x - tgt.position.x, dy = p.y - tgt.position.y, dz = p.z - tgt.position.z, k = Math.min(1, dt * 6);
        const cap = (v, m) => Math.max(-m, Math.min(m, v));
        tgt.velocity.x += (cap(dx * 7, 9) - tgt.velocity.x) * k; tgt.velocity.y += (cap(dy * 7, 9) - tgt.velocity.y) * k; tgt.velocity.z += (cap(dz * 7, 9) - tgt.velocity.z) * k;
      }
      // heavy packages are heavy
      const o = rt.player; if (o.ctrl && o.ctrl.baseWalk !== undefined) { const j = s8.job, heavy = j && j.carried && j.type && j.type.heavy; const pw = s.power && s.power.until > rt.time ? s.power.id : ''; const m = (heavy ? 0.5 : 1) * (pw === 'rocket' ? 2 : pw === 'giant' ? 1.35 : pw === 'tiny' ? 1.15 : 1); o.ctrl.walkSpeed = o.ctrl.baseWalk * m; o.ctrl.runSpeed = o.ctrl.baseRun * m; o.ctrl.jumpHeight = o.ctrl.baseJump * (pw === 'moon' ? 2.6 : pw === 'giant' ? 1.4 : 1) * (heavy ? 0.6 : 1); }
      // keep the world offline until a world is picked (and in your own world)
      const w = s8.world; if (rt.net && K8.closeNet && (!w || w.kind === 'own')) K8.closeNet(rt);
    } catch (e) { console.error(e); }
  });
  K.hook('post', (rt, dt) => {
    const s = rt.c12; if (!s) return;
    try {
      if (s.me && rt.player && s.ch) poseMe(rt, dt);
      menuCam(rt, dt);
      if (s.me) { remotesTick(rt, dt); sendMeta(rt); }
      fxTick(rt, dt);
    } catch (e) { console.error(e); }
  });
  function isSwimming(p) { const sea = K9.waterLevel ? K9.waterLevel(p.x, p.z) : -0.3; return p.y - 0.8 < sea - 0.35 && (K8.heightAt ? K8.heightAt(p.x, p.z) < sea - 0.6 : false); }
  function poseMe(rt, dt) {
    const s = rt.c12, o = rt.player, ch = s.ch, THREE = T();
    const pw = s.power && s.power.until > rt.time ? s.power.id : '';
    ch.g.visible = true;
    if (s.rag) { poseRagdoll(ch, s.rag.rd, dt); koStars(ch, s.rag.ko, rt.time); umbrella(ch, false); return; }
    koStars(ch, false);
    const p = o.node.getWorldPosition(new THREE.Vector3()), b = o.body, vel = b ? new THREE.Vector3(b.velocity.x, b.velocity.y, b.velocity.z) : new THREE.Vector3();
    const d = rt.kit.driving;
    let mode = 'walk', seat = null, targets = s.targets || [null, null];
    if (d && d.o && !d.o.destroyed) { mode = 'drive'; seat = seatOf(d.o); const wheel = new THREE.Vector3(0, 0.55, 0.5).applyQuaternion(seat.quat).add(seat.pos), side = new THREE.Vector3(1, 0, 0).applyQuaternion(seat.quat), steer = d.st.steer || 0; targets = [wheel.clone().addScaledVector(side, -0.22).add(new THREE.Vector3(0, steer * 0.1, 0)), wheel.clone().addScaledVector(side, 0.22).add(new THREE.Vector3(0, -steer * 0.1, 0))]; vel.set(0, 0, 0); }
    else if (s.ride) { mode = s.ride.mode || 'sit'; }
    else if (s.drop) mode = s.drop.phase === 'fall' ? 'fall' : 'umbrella';
    else if (isSwimming(p)) mode = 'swim';
    else if (s.emote && s.emote.until > rt.time && (s.emote.id === 'sit' || s.emote.id === 'lie')) mode = s.emote.id;
    if (mode === 'umbrella') { const S2 = shoulders(ch); targets = [targets[0], S2[1].clone().add(new THREE.Vector3(0, 0.9, 0))]; }
    const feet = s.ride ? s.ride.feet.clone() : p.clone().add(new THREE.Vector3(0, -0.8, 0));
    let yaw = ch.st ? ch.st.yaw : 0; const hs = Math.hypot(vel.x, vel.z);
    if (hs > 0.6 && mode !== 'drive') yaw = Math.atan2(vel.x, vel.z);
    if ((s.hands[0] || s.hands[1] || (rt.keys.has('mouse') || rt.keys.has('rightmouse')) && document.pointerLockElement) && o.ctrl) yaw = o.ctrl.yaw + Math.PI;
    if (mode === 'fall' || mode === 'umbrella') yaw = o.ctrl ? o.ctrl.yaw + Math.PI : yaw;
    if (s.ride) { yaw = s.ride.yaw; if (s.ride.arms) targets = s.ride.arms; }
    const scale = pw === 'giant' ? 2.2 : pw === 'tiny' ? 0.5 : 1;
    poseStanding(ch, { feet, yaw, vel, grounded: o.ctrl ? o.ctrl.grounded : true, dt, targets, pulls: s.pulls, stretch: s.stretch, seat, mode, emote: s.emote && s.emote.until > rt.time ? s.emote.id : null, scale });
    umbrella(ch, mode === 'umbrella');
    ch.g.traverse(m => { if (m.isMesh && m.material) { if (pw === 'invisible') { if (!m.userData.c12inv) { m.userData.c12inv = m.material; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.25; } } else if (m.userData.c12inv) { m.material = m.userData.c12inv; m.userData.c12inv = null; } } });
  }

  /* ---------------- telling friends how I look and what I do ---------------- */
  function sendMeta(rt) {
    const s = rt.c12, n = rt.net; if (!n || !s.me) return;
    const d = rt.kit.driving, vn = d && d.o ? d.o.node : null, s8 = S8(rt);
    const m = n.meta = Object.assign(n.meta || {}, { o: encodeOutfit(s.outfit), fl: s.rag ? 1 : 0, ko: s.rag && s.rag.ko ? 1 : 0 });
    if (s.rag) { const q = s.rag.rd.torso.quaternion; m.rq = [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), +q.w.toFixed(2)]; } else m.rq = 0;
    m.gr = (s.hands[0] || (s.targets && s.targets[0]) ? 1 : 0) + (s.hands[1] || (s.targets && s.targets[1]) ? 2 : 0) + (s.punch ? 4 : 0);
    if (m.gr && rt.player.ctrl) m.ap = +rt.player.ctrl.pitch.toFixed(1); else m.ap = 0;
    m.v = vn ? [d.o.name, +vn.position.x.toFixed(2), +vn.position.y.toFixed(2), +vn.position.z.toFixed(2), +vn.rotation.y.toFixed(2)] : 0;
    m.pk = s8.job && (s8.job.carried || s8.job.stowed) && s8.job.type ? s8.job.type.icon : 0;
    m.pw = s.power && s.power.until > rt.time ? s.power.id : 0;
    m.em = s.emote && s.emote.until > rt.time ? s.emote.id : 0;
    m.sd = s.drop ? (s.drop.phase === 'fall' ? 1 : 2) : 0;
    m.rd = s.ride ? 1 : 0;
  }

  /* ---------------- other players ---------------- */
  function remotesTick(rt, dt) {
    const s = rt.c12, n = rt.net, THREE = T(), seen = new Set();
    if (n) for (const [pid, av] of n.avatars) {
      seen.add(pid);
      const ps = (n.tree.players || {})[pid] || {}, m = ps.m || {};
      let r = s.remotes.get(pid);
      const code = m.o || encodeOutfit(DEFAULT_OUTFIT);
      if (!r || r.code !== code) { if (r) disposeChar(r.ch); r = Object.assign(r || {}, { code, ch: buildChar(decodeOutfit(code), { name: av.name }), last: av.cur.clone(), vel: new THREE.Vector3(), wasFl: 0 }); rt.scene.add(r.ch.g); s.remotes.set(pid, r); }
      av.o.node.traverse(x => { if (x.isMesh) x.visible = false; });
      const ch = r.ch, cur = av.cur.clone();
      const raw = cur.clone().sub(r.last).multiplyScalar(1 / Math.max(dt, 1e-3)); r.last.copy(cur); if (raw.length() < 40) r.vel.lerp(raw, Math.min(1, dt * 8));
      // their vehicle moves with them
      if (m.v && Array.isArray(m.v)) { const dd = rt.kit.driving; let veh = r.veh && r.veh.name === m.v[0] ? r.veh : (r.veh = rt.findByName(m.v[0])); if (veh && !(dd && dd.o === veh)) { const k = 1 - Math.exp(-10 * dt), cp = veh.node.position; rt.setWorldPos(veh, new L.Vec(lerp(cp.x, m.v[1], k), lerp(cp.y, m.v[2], k), lerp(cp.z, m.v[3], k)), true); let dy = m.v[4] - veh.node.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; veh.node.rotation.y += dy * k; } } else r.veh = null;
      const pw = m.pw || '', scale = pw === 'giant' ? 2.2 : pw === 'tiny' ? 0.5 : 1;
      if (m.fl && Array.isArray(m.rq)) { poseRemoteFlop(ch, cur, new THREE.Quaternion(m.rq[0], m.rq[1], m.rq[2], m.rq[3]).normalize(), dt); koStars(ch, !!m.ko, rt.time); if (!r.wasFl && m.ko) addOof(rt, cur, av.name); }
      else {
        koStars(ch, false);
        let mode = 'walk', seat = null, targets = [null, null];
        if (r.veh) { mode = 'drive'; seat = seatOf(r.veh); const wheel = new THREE.Vector3(0, 0.55, 0.5).applyQuaternion(seat.quat).add(seat.pos), side = new THREE.Vector3(1, 0, 0).applyQuaternion(seat.quat); targets = [wheel.clone().addScaledVector(side, -0.22), wheel.clone().addScaledVector(side, 0.22)]; }
        else if (m.rd) { mode = 'sit'; }
        else if (m.sd) mode = m.sd === 1 ? 'fall' : 'umbrella';
        else if (isSwimming(cur)) mode = 'swim';
        else if (m.em === 'sit' || m.em === 'lie') mode = m.em;
        const yawNet = (ps.r !== undefined ? ps.r : 0);
        const S2 = shoulders(ch), aim = new THREE.Vector3(Math.sin(yawNet - Math.PI) * Math.cos(m.ap || 0), Math.sin(m.ap || 0), Math.cos(yawNet - Math.PI) * Math.cos(m.ap || 0));
        if (m.gr & 1) targets[0] = S2[0].clone().addScaledVector(aim, (m.gr & 4) ? 1.7 : 1.3);
        if (m.gr & 2) targets[1] = S2[1].clone().addScaledVector(aim, (m.gr & 4) ? 1.7 : 1.3);
        if (mode === 'umbrella') targets[1] = S2[1].clone().add(new THREE.Vector3(0, 0.9, 0));
        const hs = Math.hypot(r.vel.x, r.vel.z); let yaw = ch.st ? ch.st.yaw : yawNet; if (hs > 0.7) yaw = Math.atan2(r.vel.x, r.vel.z); if (m.gr || mode !== 'walk') yaw = yawNet - Math.PI + Math.PI;
        poseStanding(ch, { feet: cur.clone().add(new THREE.Vector3(0, -0.8, 0)), yaw: m.gr || mode === 'fall' || mode === 'umbrella' ? yawNet : yaw, vel: r.vel, grounded: Math.abs(r.vel.y) < 1.5, dt, targets, pulls: [0.4, 0.4], stretch: [false, false], seat, mode, emote: m.em || null, scale });
        umbrella(ch, mode === 'umbrella');
      }
      r.wasFl = m.fl ? 1 : 0;
      // the package they carry
      if (m.pk && !r.box) { r.box = part(ch.g, 'b', '#d9a066', null, [0.55, 0.42, 0.55]); } if (r.box) { r.box.visible = !!m.pk; if (m.pk) { r.box.position.copy(ch.torso.position).add(new THREE.Vector3(0, 0.1, 0).add(new THREE.Vector3(0, 0, 0.55).applyQuaternion(ch.torso.quaternion))); r.box.quaternion.copy(ch.torso.quaternion); } }
      pin(rt, r, av, m);
    }
    for (const [pid, r] of s.remotes) if (!seen.has(pid)) { disposeChar(r.ch); if (r.pin) r.pin.remove(); s.remotes.delete(pid); }
    oofTick(rt);
  }
  /** a marker over every friend, pinned to the screen edge when they are far away or behind you */
  function pin(rt, r, av, m) {
    const THREE = T(), ch = r.ch, mk2 = ch.marker;
    if (!r.pin) { r.pin = mk('div', 'c12-pin ' + mk2.shape, mk('div', 'ic', mk('span', '', mk2.icon)), mk('div', 'ar'), mk('b', '', av.name || 'Friend'), mk('small', '', '')); r.pin.style.setProperty('--c', mk2.color); rt.kit.ui.appendChild(r.pin); av.tag && (av.tag.style.display = 'none'); }
    const p = ch.head.position.clone().add(new THREE.Vector3(0, 0.9, 0)), v = p.clone().project(rt.camera), [W, H] = K9.uiSize(rt);
    let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; const behind = v.z > 1, off = behind || x < 20 || x > W - 20 || y < 50 || y > H - 20;
    if (behind) { x = W - x; y = H - 30; }
    x = clamp(x, 30, W - 30); y = clamp(y, 60, H - 20);
    r.pin.style.left = x + 'px'; r.pin.style.top = y + 'px'; r.pin.classList.toggle('edge', off);
    const dist = Math.round(rt.camera.position.distanceTo(p)); r.pin.lastChild.textContent = dist > 25 ? dist + ' m' : (m.pk ? m.pk : '');
    r.pin.lastChild.previousSibling.textContent = av.name || 'Friend';
  }
  function addOof(rt, at, name) { const s = rt.c12; const e = mk('div', 'c12-oof', '✖'); e.title = name || ''; rt.kit.ui.appendChild(e); s.oofs.push({ el: e, at: at.clone(), until: rt.time + 25 }); }
  K9.addOof = addOof;
  function oofTick(rt) { const s = rt.c12, [W, H] = K9.uiSize(rt); s.oofs = s.oofs.filter(o => { if (rt.time > o.until) { o.el.remove(); return false; } const v = o.at.clone().project(rt.camera); const vis = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; o.el.style.display = vis ? '' : 'none'; o.el.style.left = ((v.x + 1) / 2 * W) + 'px'; o.el.style.top = ((1 - v.y) / 2 * H) + 'px'; o.el.style.opacity = String(clamp((o.until - rt.time) / 5, 0.2, 1)); return true; }); }

  /* ---------------- emotes and power-ups that move you ---------------- */
  const EMOTES = { 1: 'wave', 2: 'dance', 3: 'cheer', 4: 'sit', 5: 'laugh' };
  function emote(rt, id) { const s = S9(rt); s.emote = { id, until: rt.time + (id === 'sit' || id === 'lie' ? 9999 : id === 'dance' ? 8 : 2.5) }; if (id === 'laugh') babble(1.3, 6, 0.07, 'happy'); if (id === 'cheer') sfx(rt, 'yay'); if (id === 'wave') babble(1.1, 2, 0.06, 'happy'); if (id === 'dance') sfx(rt, 'kazoo', 0.5); }
  K9.emote = emote;
  function powerMove(rt, dt) {
    const s = S9(rt), o = rt.player; if (!o || !o.body || s.rag || rt.kit.driving) return;
    const b = o.body, pw = s.power && s.power.until > rt.time ? s.power.id : '';
    if (s.emote && s.emote.until > rt.time && (s.emote.id === 'sit' || s.emote.id === 'lie') && Math.hypot(b.velocity.x, b.velocity.z) > 1) s.emote = null;
    if (pw === 'jetpack' && rt.keys.has('space')) { b.velocity.y = Math.min(b.velocity.y + 26 * dt, 9); if ((s.jt = (s.jt || 0) - dt) <= 0) { s.jt = 0.08; rt.burst(o.node.getWorldPosition(new (T().Vector3)()).add(new (T().Vector3)(0, -0.6, 0)), 'sparks'); } }
    if (pw === 'balloon') b.velocity.y += 7.5 * dt;
    if (s.power && s.power.until <= rt.time && !s.power.told) { s.power.told = true; toast(rt, '⌛ Your power-up wore off', 1.6); }
  }

  /* ---------------- comic explosions ---------------- */
  const WORDS = ['KABOOM!', 'BLAM!', 'KAPOW!', 'BOOM!', 'WHAM!', 'KER-SPLODE!', 'BADOOM!', 'POW!'];
  function comicText(rt, at, word, big) {
    const THREE = T(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    g.translate(256, 128); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 80 : 125 + Math.random() * 10; g.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 0.95); } g.closePath(); g.fillStyle = '#ffe14a'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#e8323c'; g.stroke();
    g.font = '400 96px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#2a1a40'; g.rotate(-0.12); g.strokeText(word, 0, 6); g.fillStyle = '#ff3b3b'; g.fillText(word, 0, 6);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.renderOrder = 999; sp.position.copy(at).add(new THREE.Vector3(0, 2.5, 0)); rt.scene.add(sp);
    const size = big ? 14 : 6; let t = 0;
    S9(rt).fx.push(dt => { t += dt; const k = t < 0.15 ? t / 0.15 * 1.3 : t < 0.3 ? 1.3 - (t - 0.15) / 0.15 * 0.3 : 1; sp.scale.set(size * k, size * 0.5 * k, 1); sp.position.y += dt * 1.2; sp.material.rotation = Math.sin(t * 20) * 0.05 * Math.max(0, 1 - t); if (t > 1.1) sp.material.opacity = Math.max(0, 1 - (t - 1.1) / 0.4); if (t > 1.5) { rt.scene.remove(sp); tex.dispose(); sp.material.dispose(); return false; } return true; });
  }
  function comicBoom(rt, at, radius, big) {
    const THREE = T(), s = S9(rt), R = radius || 8, scale = big ? 3 : 1;
    sfx(rt, big ? 'bigboom' : 'boom', 1); setTimeout(() => sfx(rt, 'boing', 0.4), 220);
    // flash
    const flash = new THREE.Mesh(geo('s'), new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true })); flash.position.copy(at); rt.scene.add(flash);
    let ft = 0; s.fx.push(dt => { ft += dt; flash.scale.setScalar(R * 0.9 * scale * Math.min(1, ft / 0.08)); flash.material.opacity = Math.max(0, 1 - ft / 0.2); if (ft > 0.2) { rt.scene.remove(flash); flash.material.dispose(); return false; } return true; });
    // a bubbly toon fireball
    const balls = []; for (let i = 0; i < (big ? 16 : 9); i++) { const m = new THREE.Mesh(geo('sl'), new THREE.MeshToonMaterial({ color: i % 3 === 0 ? '#ffe14a' : i % 3 === 1 ? '#ff9f1a' : '#ff4d2e' })); m.userData.off = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2).multiplyScalar(R * 0.35 * scale); m.userData.r = (0.5 + Math.random() * 0.6) * R * 0.3 * scale; m.position.copy(at).add(m.userData.off); rt.scene.add(m); balls.push(m); }
    let bt = 0; s.fx.push(dt => { bt += dt; const k = bt < 0.12 ? (bt / 0.12) * 1.25 : bt < 0.25 ? 1.25 - (bt - 0.12) / 0.13 * 0.25 : Math.max(0, 1 - (bt - 0.25) / 0.6); for (const m of balls) { m.scale.setScalar(m.userData.r * k); m.position.y += dt * 1.5 * scale; } if (bt > 0.85) { for (const m of balls) { rt.scene.remove(m); m.material.dispose(); } return false; } return true; });
    // round cartoon smoke
    const puffs = []; for (let i = 0; i < (big ? 18 : 9); i++) { const m = new THREE.Mesh(geo('sl'), new THREE.MeshToonMaterial({ color: i % 2 ? '#4a4a55' : '#6b6b78', transparent: true })); m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * R * 0.6, Math.random() * R * 0.3, (Math.random() - 0.5) * R * 0.6).multiplyScalar(scale)); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2, 2 + Math.random() * 3, (Math.random() - 0.5) * 2).multiplyScalar(scale); m.userData.r = (0.4 + Math.random() * 0.5) * R * 0.22 * scale; m.scale.setScalar(0.01); rt.scene.add(m); puffs.push(m); }
    let pt = 0; s.fx.push(dt => { pt += dt; for (const m of puffs) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(1 - dt * 0.8); m.scale.setScalar(m.userData.r * Math.min(1, pt / 0.3) * (1 + pt * 0.4)); m.material.opacity = Math.max(0, 1 - Math.max(0, pt - 0.8) / 1.4); } if (pt > 2.2) { for (const m of puffs) { rt.scene.remove(m); m.material.dispose(); } return false; } return true; });
    // shockwave ring
    const ring = new THREE.Mesh(geo('ring'), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.copy(at).add(new THREE.Vector3(0, 0.3, 0)); rt.scene.add(ring);
    let rr = 0; s.fx.push(dt => { rr += dt; ring.scale.set(R * 2.2 * scale * rr / 0.45, R * 2.2 * scale * rr / 0.45, 3); ring.material.opacity = Math.max(0, 0.8 - rr / 0.45 * 0.8); if (rr > 0.45) { rt.scene.remove(ring); ring.material.dispose(); return false; } return true; });
    // flying bits
    const bits = []; for (let i = 0; i < (big ? 24 : 12); i++) { const m = new THREE.Mesh(geo('b'), mat(['#4a4a55', '#c0752a', '#ff9f1a', '#ffffff'][i % 4], 'flat')); m.scale.setScalar(0.15 + Math.random() * 0.3); m.position.copy(at); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 12, (Math.random() - 0.5) * 18).multiplyScalar(scale * 0.8); rt.scene.add(m); bits.push(m); }
    let dbt = 0; s.fx.push(dt => { dbt += dt; for (const m of bits) { m.userData.v.y -= 22 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 7; } if (dbt > 1.6) { for (const m of bits) rt.scene.remove(m); return false; } return true; });
    comicText(rt, at, WORDS[Math.floor(Math.random() * WORDS.length)], big);
    const d = rt.camera.position.distanceTo(at); if (d < 80 * scale) { rt.shakeAmt = clamp(1 - d / (80 * scale), 0.15, 1) * (big ? 1.4 : 0.8); rt.shakeDur = rt.shakeT = big ? 1.2 : 0.6; }
  }
  K9.comicBoom = comicBoom;
  K8.boomFx = (rt, at, radius) => { if (!me(rt)) return false; comicBoom(rt, at, radius); return true; };
  K8.isBubble = rt => !!me(rt);
  function fxTick(rt, dt) { const s = rt.c12; if (!s.fx.length) return; s.fx = s.fx.filter(f => { try { return f(dt); } catch (e) { return false; } }); }

  /* ---------------- keys and messages ---------------- */
  K.hook('key', (rt, key) => {
    const s = rt.c12; if (!s || !s.me || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (s.menu) return key !== 'escape';
    if (Fizz.scriptWantsKey(rt, key)) return false; // your script uses this key
    if (rt.kit.modal) return false;
    if (key === 'e' && (s.rag || (s.drop && !rt.kit.driving))) return true;
    if (key === 'q') { punch(rt); return true; }
    if (EMOTES[key] && !rt.kit.driving && !s.rag) { emote(rt, EMOTES[key]); return true; }
    if (key === 'space' && s.drop && s.drop.phase === 'fall' && s.drop.t > 0.4) { s.drop.phase = 'umbrella'; sfx(rt, 'umbrella'); return true; }
    if (key === 'g' && K9.usePower && K9.usePower(rt)) return true;
    return false;
  });
  K.hook('message', (rt, m, data) => {
    if (m !== '__c12 punch' || !data || typeof data !== 'object' || !rt.net || data.to !== rt.net.id || !rt.c12 || !rt.c12.me) return;
    if (data.car) { if (rt.kit.driving) return; const cl = v => Math.max(-60, Math.min(60, +v || 0)); startRagdoll(rt, 3, cl(data.vx), cl(data.vy), cl(data.vz), { ko: true, explosion: true }); sfx(rt, 'smack'); toast(rt, '🚗💥 ' + (data.name || 'Someone') + ' ran you over!', 2); return; }
    const s = +data.s || 1; startRagdoll(rt, 2.2, (+data.dx || 0) * 9 * s, 5 + 2 * s, (+data.dz || 0) * 9 * s, { ko: true, explosion: s > 1 }); sfx(rt, 'smack');
    toast(rt, '💫 ' + (data.name || 'Someone') + ' knocked you out!', 2);
  });
  K.hook('dispose', rt => { const s = rt.c12; if (!s) return; if (s.ch) disposeChar(s.ch); for (const r of s.remotes.values()) { disposeChar(r.ch); if (r.pin) r.pin.remove(); } for (const o of s.oofs) o.el.remove(); if (s.menu) s.menu.remove(); if (s.speedEl) s.speedEl.remove(); if (s.rag) removeRagdoll(rt, s.rag.rd); rt.c12 = null; });
  K.command((rt, def) => {
    def('isleRagdollPlayer', (ctx, t, a) => { startRagdoll(rt, a[0] === undefined ? 2 : +a[0], 0, 4, 0, { self: true }); }, { global: true });
    def('isleSkyDrop', (ctx, t, a) => { startDrop(rt, a[0] === undefined ? undefined : +a[0], a[1] === undefined ? undefined : +a[1]); }, { global: true });
    def('isleComicBoom', (ctx, t, a) => { const o = t || rt.player; const p = rt.posOf(o); comicBoom(rt, new (T().Vector3)(p.x, p.y, p.z), a[0] === undefined ? 8 : +a[0]); }, { global: true, member: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit12c', fn: FizzKit12CModule });
FizzKit12CModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
/*!
 * Fizz Studio — Bubble Post Islands, world part.
 * A sunny archipelago of rolling green hills, grey cliffs and turquoise water: a harbour town, a parcel depot, an
 * airfield, a bumper-car stadium, a farm, a factory, Mount Wobble, a big white bridge to Stunt Island (ramps and a
 * giant loop), Palm Island, Tower Rock and more. People with jobs, animals, traffic, boats, a blimp and balloons.
 * FROZEN: Bubble Post Islands projects rely on this exact behaviour. To remake the game, make a new kit instead.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit12WModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, U = Fizz.Util;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit12J || {}, K9 = Fizz.Kit12C || {};
  const K10 = Fizz.Kit12W = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const sfx = (rt, n, v, at) => K9.sfx ? K9.sfx(rt, n, v, at) : Fizz.Audio.play(n, v);
  const toast = (rt, t, s) => K9.toast ? K9.toast(rt, t, s) : null;
  const banner = (rt, t, s) => K9.banner ? K9.banner(rt, t, s) : null;
  const S10 = rt => rt.w12 || (rt.w12 = { ents: [], anims: [], frame: 0 });
  function hash(x, z, s) { let h = Math.imul((x | 0) * 374761393 + (z | 0) * 668265263 + (s | 0) * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  K10.rng = rng; K10.hash = hash;

  /* =====================================================================
   * THE ISLANDS (fixed layout so the starter project can place vehicles; small details vary with the seed)
   * A sunny archipelago: Parcel Isle (town, depot, harbour, airfield, stadium, farm, factory, Mount Wobble),
   * Stunt Island (ramps and a giant loop), Palm Island, Tower Rock, the Sandbar and a few rocks.
   * ===================================================================== */
  const HALF = 800, SEA = 0, ES = 6;
  function fbm(x, z, s) { return vnoise(x * 0.004, z * 0.004, s) * 0.55 + vnoise(x * 0.011, z * 0.011, s + 1) * 0.3 + vnoise(x * 0.03, z * 0.03, s + 2) * 0.15; }
  /** islands: centre, radii, turn, how hilly, beach width (fraction), cliff (steep sides) */
  const ISLES = [
    { id: 'main', x: -40, z: 70, rx: 330, rz: 250, rot: 0.1, hill: 22, beach: 0.07, seed: 11 },
    { id: 'west', x: -300, z: -40, rx: 165, rz: 235, rot: 0.08, hill: 12, beach: 0.08, seed: 21 },
    { id: 'north', x: 40, z: -190, rx: 250, rz: 175, rot: -0.25, hill: 26, beach: 0.06, seed: 12 },
    { id: 'east', x: 250, z: -40, rx: 150, rz: 215, rot: 0.15, hill: 14, beach: 0.07, seed: 22 },
    { id: 'south', x: 20, z: 240, rx: 250, rz: 105, rot: 0.02, hill: 3, beach: 0.12, seed: 23 },
    { id: 'stunt', x: 640, z: 40, rx: 140, rz: 120, rot: 0.2, hill: 0, beach: 0.25, seed: 13, sand: true },
    { id: 'palm', x: 470, z: 480, rx: 120, rz: 90, rot: -0.4, hill: 14, beach: 0.3, seed: 14 },
    { id: 'tower', x: 250, z: -610, rx: 78, rz: 68, rot: 0, hill: 0, beach: 0.04, seed: 15, cliff: 64 },
    { id: 'sandbar', x: -620, z: -160, rx: 70, rz: 34, rot: 0.6, hill: 1, beach: 0.8, seed: 16 },
    { id: 'wreck', x: -560, z: 430, rx: 46, rz: 40, rot: 0, hill: 3, beach: 0.5, seed: 17 },
    { id: 'rock1', x: -330, z: -520, rx: 40, rz: 32, rot: 0.4, hill: 0, beach: 0.02, seed: 18, cliff: 22 },
    { id: 'rock2', x: 700, z: -330, rx: 34, rz: 28, rot: 0, hill: 0, beach: 0.02, seed: 19, cliff: 16 }
  ];
  const MAIN = ['main', 'west', 'north', 'east', 'south'];
  const ISLE = {}; for (const i of ISLES) ISLE[i.id] = i;
  /** how far inside an island a point is: 1 in the middle, 0 at the waterline, below 0 out at sea */
  function inland(I, x, z) {
    const c = Math.cos(I.rot), s = Math.sin(I.rot), dx = x - I.x, dz = z - I.z, u = (dx * c - dz * s) / I.rx, v = (dx * s + dz * c) / I.rz;
    const d = Math.hypot(u, v) + (vnoise(x * 0.005, z * 0.005, I.seed) - 0.5) * 0.3 + (vnoise(x * 0.018, z * 0.018, I.seed + 5) - 0.5) * 0.08;
    return 1 - d;
  }
  /** Mount Wobble: a big grey rocky mountain in the north of Parcel Isle */
  const POND = { x: -60, z: 70, r: 26, y: 4.9 };
  const MOUNT = { x: 40, z: -150, peak: 98, r: 190 };
  /** flat places (towns, the runway, the stadium): [x, z, half-width, half-depth, height, soft edge, turn] */
  const FLATS = [
    [10, 225, 175, 85, 2.2, 40, 0],      // Port Bubble (the town)
    [-205, 150, 55, 45, 2.6, 30, 0],     // the depot
    [-330, -30, 34, 190, 9, 45, 0],   // the airfield runway
    [-275, -30, 50, 55, 9, 40, 0.05],    // airfield hangars and tower
    [190, 80, 62, 62, 4, 35, 0],         // the stadium
    [-125, -215, 70, 55, 7, 45, 0.3],   // the farm
    [240, -170, 75, 60, 5, 40, -0.2],    // the factory
    [-90, 40, 60, 45, 5.5, 40, 0],       // Picnic Park
    [470, 430, 30, 30, 4, 25, 0]         // the tiki bar on Palm Island
  ];
  function flatAt(x, z, h) {
    for (const [fx, fz, hw, hd, fh, soft, rot] of FLATS) {
      const c = Math.cos(rot), s = Math.sin(rot), dx = x - fx, dz = z - fz, u = Math.abs(dx * c - dz * s), v = Math.abs(dx * s + dz * c);
      const out = Math.max(u - hw, v - hd); if (out > soft) continue;
      h = lerp(fh, h, sstep(0, soft, out));
    }
    return h;
  }
  /** the land before roads shape it */
  function natural(x, z) {
    let h = -16;
    for (const I of ISLES) {
      const t = inland(I, x, z); let ih;
      if (t < 0) ih = lerp(-0.8, -16, sstep(0, I.cliff ? 0.05 : 0.16, -t));
      else if (I.cliff) ih = lerp(1, I.cliff, sstep(0, 0.12, t)) + fbm(x, z, I.seed) * 8 * sstep(0.1, 0.5, t);
      else if (t < I.beach) ih = lerp(-0.8, 1.4, t / I.beach);
      else ih = 1.4 + I.hill * sstep(I.beach, 0.62, t) * (0.35 + 1.1 * fbm(x, z, I.seed));
      if (I.sand && t > 0.3) ih = lerp(ih, 1.6, sstep(0.3, 0.4, t)); // Stunt Island's sandy arena floor
      if (ih > h) h = ih;
    }
    // Stunt Island: a grassy wall around the sand arena (like a dirt bowl)
    { const t = inland(ISLE.stunt, x, z); if (t > 0.13 && t < 0.42) h = Math.max(h, 1.6 + 7 * sstep(0.13, 0.25, t) * (1 - sstep(0.29, 0.42, t)) * (inland(ISLE.stunt, x, z) > 0 ? 1 : 0) * (Math.abs(Math.atan2(z - ISLE.stunt.z, x - ISLE.stunt.x)) < 2.6 ? 1 : 0)); }
    // Mount Wobble
    const dm = Math.hypot(x - MOUNT.x, z - MOUNT.z);
    if (dm < MOUNT.r) { const k = 1 - dm / MOUNT.r; h = Math.max(h, 8 + MOUNT.peak * Math.pow(k, 1.35) * (0.85 + 0.3 * vnoise(x * 0.02, z * 0.02, 31)) + (vnoise(x * 0.06, z * 0.06, 32) - 0.5) * 6 * k); }
    // the harbour: a sheltered bay on the south coast
    { const dh = Math.hypot((x - 170) / 1.4, z - 345); if (dh < 70) h = Math.min(h, lerp(-9, h, sstep(38, 70, dh))); }
    if (h > -0.5) h = flatAt(x, z, h);
    // a duck pond in Picnic Park (its water sits just below the grass)
    const dp = Math.hypot(x - POND.x, z - POND.z); if (dp < POND.r) h = Math.min(h, lerp(POND.y - 2.4, h, sstep(POND.r * 0.55, POND.r, dp)));
    return h;
  }
  /* ---------------- roads: smooth curves, cut into short straight pieces for the cars ---------------- */
  // each road: a list of points [x, z]; loop: joins back to the start. bridge: a fixed-height deck over the water
  const ROAD_LINES = [
    // the coast road round Parcel Isle (traced 44 m in from the shore)
    { loop: true, pts: [[-22,-338],[19,-338],[63,-329],[103,-309],[139,-279],[174,-248],[213,-227],[254,-210],[290,-183],[318,-147],[340,-108],[358,-67],[367,-24],[360,19],[338,58],[306,88],[269,110],[233,135],[204,169],[191,207],[181,235],[149,248],[105,262],[64,281],[22,292],[-24,292],[-72,288],[-119,281],[-163,267],[-204,248],[-243,226],[-279,198],[-311,166],[-338,133],[-360,96],[-379,56],[-394,15],[-403,-29],[-407,-76],[-404,-122],[-392,-164],[-372,-200],[-342,-219],[-304,-213],[-268,-188],[-239,-152],[-209,-117],[-172,-102],[-141,-118],[-134,-155],[-143,-198],[-143,-242],[-125,-283],[-93,-314],[-57,-331]] },
    // town streets of Port Bubble
    { pts: [[-150, 180], [-60, 180], [10, 180], [90, 180], [170, 180]] }, { pts: [[-150, 260], [-60, 260], [10, 260], [90, 260], [170, 260]] },
    { pts: [[-60, 180], [-60, 260], [-66, 289]] }, { pts: [[90, 180], [90, 260], [86, 270]] }, { pts: [[10, 120], [10, 180], [10, 260], [10, 293]] },
    // up the middle: town → picnic park → farm road and the factory road
    { pts: [[10, 120], [-20, 60], [-110, 0], [-190, -80], [-160, -140], [-140, -200]] },
    { pts: [[10, 120], [80, 60], [150, 0], [230, -70], [270, -130], [290, -183]] },
    // the airfield road and the depot lane
    { pts: [[-190, -80], [-260, -50], [-300, -40]] }, { pts: [[-150, 180], [-190, 182], [-222, 205], [-243, 226]] },
    // the stadium
    { pts: [[150, 0], [178, 28], [190, 42]] },
    // up Mount Wobble (a winding road to the top)
    { pts: [[-110, 0], [-60, -60], [-40, -110], [0, -120], [40, -95], [70, -120], [70, -165], [40, -190], [10, -170], [20, -145], [40, -150]] },
    { pts: [[360, 19], [374, 32], [386, 40]] },
    // the big white bridge to Stunt Island
    { bridge: true, h: 16, pts: [[386, 40], [440, 40], [470, 40], [512, 40]] },
    { pts: [[512, 40], [540, 42], [570, 44]] }
  ];
  function catmull(pts, loop, step) {
    const out = [], n = pts.length, P = i => loop ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    const segs = loop ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(1, Math.round(L / step));
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    if (!loop) out.push(pts[n - 1].slice()); else out.push(out[0].slice());
    return out;
  }
  const ROADS = [], BRIDGES = [], LINES = [];
  for (const r of ROAD_LINES) {
    const pts = r.bridge ? r.pts.map(p => p.slice()) : catmull(r.pts, r.loop, 12);
    LINES.push({ pts, bridge: !!r.bridge, h: r.h || 0, loop: !!r.loop });
    for (let i = 0; i < pts.length - 1; i++) { const seg = [pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]; ROADS.push(seg); if (r.bridge) { seg.bridge = true; BRIDGES.push(seg); } }
  }
  /** named places: the delivery addresses (the first one is the depot, where you start) */
  const PLACES = [
    { name: 'Bubble Post Depot', icon: '📮', x: -205, z: 168, area: 'Port Bubble' },
    { name: 'Town Hall', icon: '🏛️', x: 10, z: 222, area: 'Port Bubble' }, { name: 'Loaf Me Tender Bakery', icon: '🥖', x: -100, z: 198, area: 'Port Bubble' },
    { name: 'Worst Buy', icon: '📺', x: 50, z: 198, area: 'Port Bubble' }, { name: 'Totally Legit Deals', icon: '🕶️', x: 130, z: 242, area: 'Port Bubble' },
    { name: 'Leaning Tower of Pizza', icon: '🍕', x: -30, z: 242, area: 'Port Bubble' }, { name: 'Brain Freeze Ice Cream', icon: '🍦', x: 130, z: 198, area: 'Port Bubble' },
    { name: 'Fire Station', icon: '🚒', x: -120, z: 242, area: 'Port Bubble' }, { name: 'Wobble Hospital', icon: '🏥', x: 50, z: 150, area: 'Port Bubble' },
    { name: 'Lollipop School', icon: '🏫', x: -30, z: 150, area: 'Port Bubble' }, { name: 'Harbour Master', icon: '⚓', x: 128, z: 292, area: 'Harbour' },
    { name: 'Fishy Wharf', icon: '🐟', x: 205, z: 274, area: 'Harbour' }, { name: 'Ferris Wheel Pier', icon: '🎡', x: 250, z: 255, area: 'Harbour' },
    { name: 'The Lighthouse', icon: '🗼', x: -372, z: 145, area: 'West Point' }, { name: 'Bumper Arena', icon: '🏟️', x: 190, z: 112, area: 'Stadium' },
    { name: 'Picnic Park', icon: '🧺', x: -95, z: 40, area: 'Picnic Park' }, { name: 'Mount Wobble Summit', icon: '⛰️', x: 40, z: -150, area: 'Mount Wobble' },
    { name: 'Airfield Tower', icon: '✈️', x: -270, z: -60, area: 'Airfield' }, { name: 'Hangar 9', icon: '🛩️', x: -272, z: 0, area: 'Airfield' },
    { name: 'Moo Farm', icon: '🐄', x: -135, z: -195, area: 'Farm' }, { name: 'Windmill Hill', icon: '🌾', x: -110, z: -262, area: 'Farm' },
    { name: 'Gizmo Factory', icon: '⚙️', x: 245, z: -170, area: 'Factory' }, { name: 'Mega Bomb Bunker', icon: '💣', x: 300, z: -90, area: 'Factory' },
    { name: 'Campsite', icon: '⛺', x: -40, z: -300, area: 'North Shore' }, { name: 'Stunt Island Loop', icon: '🎢', x: 650, z: 30, area: 'Stunt Island' },
    { name: 'Mega Ramp', icon: '🛹', x: 600, z: 95, area: 'Stunt Island' }, { name: 'Tiki Bar', icon: '🍹', x: 465, z: 482, area: 'Palm Island' },
    { name: 'Treehouse Village', icon: '🌴', x: 505, z: 440, area: 'Palm Island' }, { name: 'Tower Rock', icon: '📡', x: 250, z: -610, area: 'Tower Rock' },
    { name: 'Fishing Hut', icon: '🎣', x: -625, z: -158, area: 'The Sandbar' }, { name: 'Shipwreck Cove', icon: '🏴‍☠️', x: -560, z: 430, area: 'Shipwreck' },
    { name: 'Bridge Toll Booth', icon: '🌉', x: 528, z: 52, area: 'Stunt Island' }, { name: 'Sunny Beach Huts', icon: '🏖️', x: -310, z: 225, area: 'West Point' }
  ];

  K10.PLACES = PLACES; K10.ROADS = ROADS; K10.LINES = LINES; K10.ISLES = ISLES; K10.MOUNT = MOUNT;
  K10.HALF = HALF; K10.SEA = SEA; K10.POND = POND;
  function distSeg(px, pz, r) { const [x1, z1, x2, z2] = r, dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; const t = clamp(((px - x1) * dx + (pz - z1) * dz) / l2, 0, 1); return [Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)), x1 + dx * t, z1 + dz * t, t]; }
  /* ---------------- where roads meet: snap the ends of side roads onto the road they join ---------------- */
  const CROSS = [];
  (function junctions() {
    const ends = [];
    LINES.forEach((ln, li) => { if (!ln.loop) { ends.push([li, 0]); ends.push([li, ln.pts.length - 1]); } });
    for (const [li, pi] of ends) {
      const p = LINES[li].pts[pi]; let best = null;
      LINES.forEach((ln, lj) => { if (lj === li) return; for (let k = 0; k < ln.pts.length - 1; k++) { const d = distSeg(p[0], p[1], [ln.pts[k][0], ln.pts[k][1], ln.pts[k + 1][0], ln.pts[k + 1][1]]); if (d[0] < 14 && (!best || d[0] < best.d)) best = { d: d[0], x: d[1], z: d[2] }; } });
      if (best) { p[0] = best.x; p[1] = best.z; if (!CROSS.some(c => Math.hypot(c[0] - best.x, c[1] - best.z) < 6)) CROSS.push([best.x, best.z]); }
    }
    // rebuild the straight pieces from the snapped lines
    ROADS.length = 0; BRIDGES.length = 0;
    for (const ln of LINES) for (let i = 0; i < ln.pts.length - 1; i++) { const seg = [ln.pts[i][0], ln.pts[i][1], ln.pts[i + 1][0], ln.pts[i + 1][1]]; if (ln.bridge) { seg.bridge = true; seg.line = ln; BRIDGES.push(seg); } ROADS.push(seg); }
  })();
  K10.cross = CROSS;
  /* ---------------- areas ---------------- */
  function inside(x, z, x0, x1, z0, z1) { return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
  function district(x, z) {
    if (x > 1200) return 'under';
    if (inland(ISLE.stunt, x, z) > -0.05) return 'stunt';
    if (inland(ISLE.palm, x, z) > -0.05) return 'palm';
    if (inland(ISLE.tower, x, z) > -0.05) return 'tower';
    if (inland(ISLE.sandbar, x, z) > -0.1) return 'sandbar';
    if (inland(ISLE.wreck, x, z) > -0.1) return 'wreck';
    if (inside(x, z, -175, 195, 135, 300)) return 'town';
    if (inside(x, z, -265, -150, 105, 205)) return 'depot';
    if (inside(x, z, 95, 300, 240, 380)) return 'harbour';
    if (inside(x, z, -372, -235, -235, 170)) return 'airfield';
    if (Math.hypot(x - 190, z - 80) < 85) return 'stadium';
    if (inside(x, z, -200, -50, -285, -150)) return 'farm';
    if (inside(x, z, 165, 345, -245, -60)) return 'factory';
    if (inside(x, z, -165, -20, -10, 100)) return 'park';
    if (Math.hypot(x - MOUNT.x, z - MOUNT.z) < 150) return 'mountain';
    if (inside(x, z, -110, 30, -340, -270)) return 'camp';
    return 'meadow';
  }
  K10.district = district;
  /* ---------------- roads follow the land smoothly; the land near a road bends to meet it ---------------- */
  const ROAD_W = 9;
  const RS = [], RGRID = new Map(), RG = 24; // road samples [x, z, h, bridge]
  (function roadProfile() {
    for (const ln of LINES) {
      const pts = ln.pts, n = pts.length, hs = [];
      if (ln.bridge) {
        const L0 = []; let tot = 0; for (let i = 0; i < n; i++) { if (i) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L0.push(tot); }
        const h0 = Math.max(1.2, natural(pts[0][0], pts[0][1])), h1 = Math.max(1.2, natural(pts[n - 1][0], pts[n - 1][1]));
        for (let i = 0; i < n; i++) { const t = L0[i] / (tot || 1); hs.push(lerp(h0, h1, t) + (ln.h || 14) * Math.sin(Math.PI * t)); }
        ln.len = tot; ln.L = L0; ln.h0 = h0; ln.h1 = h1;
      } else {
        const raw = pts.map(p => Math.max(1.0, natural(p[0], p[1])));
        for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const j = ln.loop ? (i + k + n - 1) % (n - 1) : clamp(i + k, 0, n - 1), ww = 4 - Math.abs(k); s += raw[j] * ww; w += ww; } hs.push(s / w); }
      }
      ln.hs = hs;
      for (let i = 0; i < n - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L2 = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L2 / 4));
        for (let j = 0; j < k; j++) { const t = j / k, x = lerp(ax, bx, t), z = lerp(az, bz, t), s = [x, z, lerp(hs[i], hs[i + 1], t), ln.bridge ? 1 : 0]; RS.push(s); const key = Math.floor(x / RG) + ',' + Math.floor(z / RG); let b = RGRID.get(key); if (!b) RGRID.set(key, b = []); b.push(s); }
      }
    }
  })();
  /** the nearest road sample (within 30 m) */
  function nearRoad(x, z, maxD) {
    const gx = Math.floor(x / RG), gz = Math.floor(z / RG); let best = null, bd = (maxD || 30) * (maxD || 30);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const b = RGRID.get((gx + i) + ',' + (gz + j)); if (!b) continue; for (const s of b) { const d = (s[0] - x) * (s[0] - x) + (s[1] - z) * (s[1] - z); if (d < bd) { bd = d; best = s; } } }
    return best ? { s: best, d: Math.sqrt(bd) } : null;
  }
  K10.nearRoad = nearRoad;
  function preciseHeight(x, z) {
    const n = natural(x, z), r = nearRoad(x, z, 30);
    if (!r || r.s[3]) return n; // bridges don't bend the land
    // flat across the road and a grass shoulder (one ground cell wide), then back to the hills
    return lerp(r.s[2], n, sstep(ROAD_W / 2 + ES + 0.5, 30, r.d));
  }
  // a fast height lookup from the same grid the physics uses
  let HF = null, HN = 0;
  function heightAt(x, z) {
    if (!HF) return preciseHeight(x, z);
    const gx = (x + HALF) / ES, gz = (HALF - z) / ES, i = Math.floor(gx), j = Math.floor(gz);
    if (i < 0 || j < 0 || i >= HN - 1 || j >= HN - 1) return -16;
    const fx = gx - i, fz = gz - j, h00 = HF[i][j], h10 = HF[i + 1][j], h01 = HF[i][j + 1], h11 = HF[i + 1][j + 1];
    return fx + fz < 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }
  K10.heightAt = heightAt;
  /** the top of a bridge deck under a point, or -Infinity */
  function deckAt(x, z) {
    for (const seg of BRIDGES) { const d = distSeg(x, z, seg); if (d[0] < ROAD_W / 2 + 1.2) { const ln = seg.line, i = ln.pts.findIndex(p => p[0] === seg[0] && p[1] === seg[1]); if (i < 0) continue; return lerp(ln.hs[i], ln.hs[i + 1], d[3]) + 0.35; } }
    return -Infinity;
  }
  K10.deckAt = deckAt;
  /* ---------------- colours of the land ---------------- */
  const GRASS = ['#74cf2c', '#82d936', '#6ac428', '#8fe03e'];
  function groundColor(x, z, h, steep) {
    const d = district(x, z);
    if (h < -0.6) return h < -6 ? '#e6cf8e' : '#f0dca2';
    if (d === 'tower' || (steep > 0.62 && h > 3)) return h > 30 || d === 'tower' ? '#8d929b' : '#9a8a73';
    if (d === 'mountain' && h > 42) return vnoise(x * 0.05, z * 0.05, 41) > 0.5 ? '#8f949d' : '#9ca1a9';
    if (h < 1.7 || (d === 'stunt' && inland(ISLE.stunt, x, z) > 0.33) || d === 'sandbar') return vnoise(x * 0.08, z * 0.08, 42) > 0.55 ? '#f3dc9c' : '#f6e3a8';
    if (d === 'farm') { const bx = Math.floor((x + 300) / 18); return bx % 3 === 0 ? '#d7c45a' : bx % 3 === 1 ? '#8fcf3e' : '#b4874f'; }
    if (d === 'airfield' && Math.abs(x + 330) < 24) return '#8ccf47';
    const n = vnoise(x * 0.025, z * 0.025, 43) * 0.7 + vnoise(x * 0.11, z * 0.11, 44) * 0.3;
    return n > 0.62 ? GRASS[3] : n > 0.48 ? GRASS[1] : n > 0.34 ? GRASS[0] : GRASS[2];
  }
  /* ---------------- fast merged geometry, split into chunks so far-away bits are skipped ---------------- */
  const CELL = 150;
  /** collision groups: the static world, and scripted movers (they never need to touch the world or each other) */
  const WORLD_G = 1 << 12, KIN_G = 1 << 13; K10.WORLD_G = WORLD_G; K10.KIN_G = KIN_G;
  function Builder(rt, st, R) {
    const THREE = T(), CANNON = C();
    const cells = new Map(), base = {};
    const baseGeo = k => { if (base[k]) return base[k]; let g; switch (k) { case 'box': g = new THREE.BoxGeometry(1, 1, 1); break; case 'cyl': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); break; case 'cyl6': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); break; case 'cyl16': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 16); break; case 'cone': g = new THREE.ConeGeometry(0.5, 1, 10); break; case 'cone4': g = new THREE.ConeGeometry(0.5, 1, 4); break; case 'sph': g = new THREE.SphereGeometry(0.5, 12, 8); break; case 'hemi': g = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); break; case 'torus': g = new THREE.TorusGeometry(0.5, 0.18, 8, 20); break; case 'ico': g = new THREE.IcosahedronGeometry(0.5, 0); break; case 'wedge': { g = new THREE.BufferGeometry(); const v = [-0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, 0.5]; const idx = [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2, 0, 4, 5, 0, 5, 1]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); break; } default: g = new THREE.BoxGeometry(1, 1, 1); } g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); base[k] = { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv ? g.attributes.uv.array : null, count: g.attributes.position.count }; return base[k]; };
    const cellOf = (x, z, kind) => { const key = Math.floor((x + HALF) / CELL) + ',' + Math.floor((z + HALF) / CELL) + ',' + kind; let c = cells.get(key); if (!c) { c = { kind, p: [], n: [], c: [], u: [] }; cells.set(key, c); } return c; };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
    /** add one shape: kind of shape, kind of material, colour, position, size, rotation [rx, ry, rz] */
    function add(shape, mk2, color, x, y, z, sx, sy, sz, rot, uvs) {
      const b = baseGeo(shape), c = cellOf(x, z, mk2 || 'plain');
      e.set(rot ? rot[0] || 0 : 0, rot ? rot[1] || 0 : 0, rot ? rot[2] || 0 : 0, 'YXZ'); q.setFromEuler(e); v.set(x, y, z); sc.set(sx, sy, sz); m4.compose(v, q, sc); nm.getNormalMatrix(m4);
      col.set(color); const me = m4.elements, ne = nm.elements;
      for (let i = 0; i < b.count; i++) {
        const px = b.p[i * 3], py = b.p[i * 3 + 1], pz = b.p[i * 3 + 2];
        c.p.push(me[0] * px + me[4] * py + me[8] * pz + me[12], me[1] * px + me[5] * py + me[9] * pz + me[13], me[2] * px + me[6] * py + me[10] * pz + me[14]);
        const nx = b.n[i * 3], ny = b.n[i * 3 + 1], nz = b.n[i * 3 + 2]; let ox = ne[0] * nx + ne[3] * ny + ne[6] * nz, oy = ne[1] * nx + ne[4] * ny + ne[7] * nz, oz = ne[2] * nx + ne[5] * ny + ne[8] * nz; const l = Math.hypot(ox, oy, oz) || 1; c.n.push(ox / l, oy / l, oz / l);
        c.c.push(col.r, col.g, col.b);
        if (uvs && b.u && shape === 'box') { const f = Math.floor(i / 6), s2 = uvs[f]; c.u.push(s2 ? b.u[i * 2] * s2[0] : 0.03, s2 ? b.u[i * 2 + 1] * s2[1] : 0.03); } else c.u.push(0.03, 0.03);
      }
    }
    // walls and floors: one physics body per chunk holding many boxes (hundreds of separate bodies made the physics slow)
    const cbodies = new Map();
    function cellBody(x, z) {
      const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL), key = i + ',' + j; let b = cbodies.get(key);
      if (!b) { b = new CANNON.Body({ mass: 0 }); b.collisionFilterGroup = WORLD_G; b.position.set((i + 0.5) * CELL - HALF, 0, (j + 0.5) * CELL - HALF); rt.world.addBody(b); st.bodies.push(b); cbodies.set(key, b); }
      return b;
    }
    function staticBox(x, y, z, hx, hy, hz, q) { const b = cellBody(x, z); b.addShape(new CANNON.Box(new CANNON.Vec3(Math.max(0.05, hx), Math.max(0.05, hy), Math.max(0.05, hz))), new CANNON.Vec3(x - b.position.x, y - b.position.y, z - b.position.z), q); b.aabbNeedsUpdate = true; return b; }
    function collide(x, y, z, sx, sy, sz, ry) { const q = new CANNON.Quaternion(); if (ry) q.setFromEuler(0, ry, 0); return staticBox(x, y, z, sx / 2, sy / 2, sz / 2, q); }
    /** a local frame: things placed relative to a building's centre, turned by ry */
    function frame(x0, y0, z0, ry) {
      const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), W = (lx, lz) => [x0 + lx * cs + lz * sn, z0 - lx * sn + lz * cs];
      const f = {
        x0, y0, z0, ry: ry || 0, W,
        add(shape, mk2, color, lx, ly, lz, sx, sy, sz, rot, uvs) { const [wx, wz] = W(lx, lz); add(shape, mk2, color, wx, y0 + ly, wz, sx, sy, sz, [rot ? rot[0] || 0 : 0, (rot ? rot[1] || 0 : 0) + (ry || 0), rot ? rot[2] || 0 : 0], uvs); },
        box(lx, ly, lz, sx, sy, sz, color, o) { o = o || {}; const kind = o.kind || 'plain'; const uvs = kind === 'win' || kind === 'apt' || kind === 'glass' ? [[sz / (o.tile || 4), sy / (o.tile || 4)], [sz / (o.tile || 4), sy / (o.tile || 4)], null, null, [sx / (o.tile || 4), sy / (o.tile || 4)], [sx / (o.tile || 4), sy / (o.tile || 4)]] : null; f.add('box', kind, color, lx, ly, lz, sx, sy, sz, o.rot, uvs); if (o.col) { const [wx, wz] = W(lx, lz); collide(wx, y0 + ly, wz, sx, sy, sz, (ry || 0) + (o.rot ? o.rot[1] || 0 : 0)); } },
        cyl(lx, ly, lz, r, h, color, o) { o = o || {}; f.add(o.seg === 6 ? 'cyl6' : o.seg === 16 ? 'cyl16' : 'cyl', o.kind || 'plain', color, lx, ly, lz, r * 2 * (o.sx || 1), h, r * 2 * (o.sz || 1), o.rot); if (o.col) { const [wx, wz] = W(lx, lz); collide(wx, y0 + ly, wz, r * 1.7, h, r * 1.7, ry); } },
        cone(lx, ly, lz, r, h, color, o) { o = o || {}; f.add(o.four ? 'cone4' : 'cone', o.kind || 'plain', color, lx, ly, lz, r * 2 * (o.sx || 1), h, r * 2 * (o.sz || 1), o.rot); },
        sph(lx, ly, lz, sx, sy, sz, color, o) { o = o || {}; f.add('sph', o.kind || 'plain', color, lx, ly, lz, sx, sy, sz, o.rot); if (o.col) { const [wx, wz] = W(lx, lz); collide(wx, y0 + ly, wz, sx * 0.8, sy * 0.8, sz * 0.8, ry); } },
        hemi(lx, ly, lz, sx, sy, sz, color, o) { o = o || {}; f.add('hemi', o.kind || 'plain', color, lx, ly, lz, sx, sy, sz, o.rot); },
        torus(lx, ly, lz, s, color, o) { o = o || {}; f.add('torus', o.kind || 'plain', color, lx, ly, lz, s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1), o.rot); },
        wedge(lx, ly, lz, sx, sy, sz, color, o) { o = o || {}; f.add('wedge', o.kind || 'plain', color, lx, ly, lz, sx, sy, sz, o.rot); if (o.col) { const [wx, wz] = W(lx, lz); const q = new CANNON.Quaternion(); q.setFromEuler(Math.atan2(sy, sz), (ry || 0) + (o.rot ? o.rot[1] || 0 : 0), 0, 'YXZ'); staticBox(wx, y0 + ly, wz, sx / 2, 0.2, Math.hypot(sz, sy) / 2, q); } },
        ico(lx, ly, lz, s, color, o) { o = o || {}; f.add('ico', o.kind || 'plain', color, lx, ly, lz, s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1), o.rot); },
        collide(lx, ly, lz, sx, sy, sz, rry) { const [wx, wz] = W(lx, lz); return collide(wx, y0 + ly, wz, sx, sy, sz, (ry || 0) + (rry || 0)); },
        sign(lx, ly, lz, w, h, text, o) { const [wx, wz] = W(lx, lz); return sign(wx, y0 + ly, wz, w, h, text, Object.assign({}, o, { ry: (ry || 0) + ((o && o.ry) || 0) })); },
        world(lx, ly, lz) { const [wx, wz] = W(lx, lz); return new THREE.Vector3(wx, y0 + ly, wz); }
      };
      return f;
    }
    /** a painted sign with words on it (its own little mesh) */
    function sign(x, y, z, w, h, text, o) {
      o = o || {}; const cv = document.createElement('canvas'), ar = w / h, H = 128, Wd = Math.min(1024, Math.round(H * ar)); cv.width = Wd; cv.height = H; const g = cv.getContext('2d');
      g.fillStyle = o.bg || '#2a1a40'; g.fillRect(0, 0, Wd, H); if (o.border !== false) { g.strokeStyle = o.border || '#ffffff'; g.lineWidth = 8; g.strokeRect(4, 4, Wd - 8, H - 8); }
      const lines = String(text).split('\n'); let fs = Math.min(H * 0.72 / lines.length, 200); g.font = `400 ${fs}px "Lilita One", Impact, sans-serif`; let mw = Math.max(...lines.map(l => g.measureText(l).width)); if (mw > Wd * 0.9) { fs *= Wd * 0.9 / mw; g.font = `400 ${fs}px "Lilita One", Impact, sans-serif`; }
      g.fillStyle = o.fg || '#ffd166'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, Wd / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.7 }));
      mesh.position.set(x, y, z); mesh.rotation.y = o.ry || 0; mesh.userData.w12s = 'sign'; rt.scene.add(mesh); st.made.push(mesh); return mesh;
    }
    // instanced bits (trees, lamps, benches, flowers…), also split into chunks
    const inst = new Map();
    function detail(type, x, z, s, ry, y) { const key = Math.floor((x + HALF) / CELL) + ',' + Math.floor((z + HALF) / CELL) + ',' + type; let l = inst.get(key); if (!l) { l = { type, list: [] }; inst.set(key, l); } l.list.push([x, y === undefined ? heightAt(x, z) : y, z, s || 1, ry || 0]); }
    function finish(DETAILS) {
      const mats = { plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }), rock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }), wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }), shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), win: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, map: winTex('office') }), apt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: winTex('apt') }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex('glass'), roughness: 0.25, metalness: 0.2 }) };
      for (const c of cells.values()) {
        if (!c.p.length) continue; const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.u, 2)); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mats[c.kind] || mats.plain); m.castShadow = c.kind !== 'glow'; m.receiveShadow = true; m.userData.w12s = 'chunk'; rt.scene.add(m); st.made.push(m);
      }
      cells.clear();
      const m4b = new THREE.Matrix4(), qb = new THREE.Quaternion(), vb = new THREE.Vector3(), sb = new THREE.Vector3();
      for (const l of inst.values()) { const d = DETAILS[l.type]; if (!d) continue; for (const pt of d) { const im = new THREE.InstancedMesh(pt.geo, pt.mat, l.list.length); l.list.forEach(([x, y, z, s, ry], i) => { qb.setFromEuler(new THREE.Euler(pt.rx || 0, ry + (pt.ry || 0), pt.rz || 0, 'YXZ')); const ox = (pt.x || 0) * s, oz = (pt.z || 0) * s, cr = Math.cos(ry), sr = Math.sin(ry); vb.set(x + ox * cr + oz * sr, y + pt.y * s, z - ox * sr + oz * cr); sb.set((pt.sx || 1) * s, (pt.sy || 1) * s, (pt.sz || 1) * s); m4b.compose(vb, qb, sb); im.setMatrixAt(i, m4b); }); im.castShadow = pt.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.w12s = 'detail'; im.userData.w12t = l.type; rt.scene.add(im); st.made.push(im); } }
      inst.clear();
    }
    return { R, add, collide, staticBox, frame, sign, detail, finish, THREE };
  }
  function winTex(kind) {
    const THREE = T(), c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    if (kind === 'apt') { g.fillStyle = '#3d5a80'; g.fillRect(16, 14, 32, 30); g.fillStyle = '#ffeaa7'; g.fillRect(18, 16, 13, 26); g.fillStyle = '#ffffff'; g.fillRect(31, 14, 2, 30); g.fillStyle = '#dcdcdc'; g.fillRect(12, 44, 40, 4); }
    else if (kind === 'glass') { g.fillStyle = '#4a78b8'; g.fillRect(2, 2, 60, 60); g.fillStyle = '#8fc1ff'; g.fillRect(4, 4, 26, 26); g.fillStyle = '#6a9ad8'; g.fillRect(34, 34, 26, 26); g.fillStyle = '#ffffff44'; g.fillRect(36, 4, 4, 56); }
    else { g.fillStyle = '#2b4c7e'; g.fillRect(10, 12, 44, 34); g.fillStyle = '#7fb6ff'; g.fillRect(12, 14, 14, 14); g.fillStyle = '#ffffff22'; g.fillRect(36, 14, 16, 30); g.fillStyle = '#dcdcdc'; g.fillRect(0, 52, 64, 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
  }
  K10.Builder = Builder;
  /* ---------------- the ground, the sea, roads and the bridge ---------------- */
  function buildGround(rt, st, B) {
    const THREE = T(), CANNON = C(), N = Math.floor(HALF * 2 / ES) + 1, data = [];
    for (let i = 0; i < N; i++) { const row = []; for (let j = 0; j < N; j++) row.push(preciseHeight(-HALF + i * ES, HALF - j * ES)); data.push(row); }
    HF = data; HN = N;
    const hb = new CANNON.Body({ mass: 0 }); hb.addShape(new CANNON.Heightfield(data, { elementSize: ES })); hb.position.set(-HALF, 0, HALF); hb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); hb.collisionFilterGroup = WORLD_G; rt.world.addBody(hb); st.bodies.push(hb);
    // smooth rolling land: shared corners so it shades softly; deep sea floor is skipped
    const CH = 32, cc = new THREE.Color();
    for (let ci = 0; ci < N - 1; ci += CH) for (let cj = 0; cj < N - 1; cj += CH) {
      const i1 = Math.min(ci + CH, N - 1), j1 = Math.min(cj + CH, N - 1), w = i1 - ci + 1, hgt = j1 - cj + 1;
      let any = false; for (let i = ci; i <= i1 && !any; i++) for (let j = cj; j <= j1; j++) if (data[i][j] > -7) { any = true; break; }
      if (!any) continue;
      const pos = new Float32Array(w * hgt * 3), cols = new Float32Array(w * hgt * 3), idx = [];
      for (let i = ci; i <= i1; i++) for (let j = cj; j <= j1; j++) {
        const k = (i - ci) * hgt + (j - cj), x = -HALF + i * ES, z = HALF - j * ES, h = data[i][j];
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
        const hx = data[Math.min(N - 1, i + 1)][j] - data[Math.max(0, i - 1)][j], hz = data[i][Math.min(N - 1, j + 1)] - data[i][Math.max(0, j - 1)], steep = Math.min(1, Math.hypot(hx, hz) / (ES * 2) * 0.9);
        cc.set(groundColor(x, z, h, steep)); cc.offsetHSL(0, 0, (hash(i, j, 5) - 0.5) * 0.035); cols[k * 3] = cc.r; cols[k * 3 + 1] = cc.g; cols[k * 3 + 2] = cc.b;
      }
      for (let i = 0; i < w - 1; i++) for (let j = 0; j < hgt - 1; j++) {
        const a = i * hgt + j, b = (i + 1) * hgt + j, c = i * hgt + j + 1, d = (i + 1) * hgt + j + 1;
        if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -9) continue;
        idx.push(a, b, c, b, d, c);
      }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })); m.receiveShadow = true; m.userData.w12s = 'ground'; rt.scene.add(m); st.made.push(m);
    }
    buildSea(rt, st);
    { const pm = new THREE.Mesh(new THREE.CircleGeometry(POND.r * 0.86, 40), new THREE.MeshStandardMaterial({ color: '#3cc6d6', transparent: true, opacity: 0.78, roughness: 0.12, normalMap: st.seaTex, normalScale: new THREE.Vector2(0.3, 0.3), depthWrite: false })); pm.rotation.x = -Math.PI / 2; pm.position.set(POND.x, POND.y, POND.z); pm.renderOrder = 2; rt.scene.add(pm); st.made.push(pm); }
    st.cross = CROSS;
    buildRoads(rt, st, B);
    buildBridge(rt, st, B);
  }
  /** turquoise water: light and see-through in the shallows, deep blue further out, white foam at the shore */
  function buildSea(rt, st) {
    const THREE = T(), NW = 200, step = HALF * 2 / NW, pos = [], cols = [], idx = [];
    for (let i = 0; i <= NW; i++) for (let j = 0; j <= NW; j++) {
      const x = -HALF + i * step, z = -HALF + j * step, h = natural(x, z), depth = SEA - h;
      pos.push(x, SEA, z);
      let r, g, b, a;
      if (depth < 0.15) { r = 1; g = 1; b = 1; a = 0.0; }
      else if (depth < 1.0) { r = 0.92; g = 1; b = 1; a = 0.55; }        // foam
      else { const k = clamp((depth - 1) / 13, 0, 1); r = lerp(0.24, 0.05, k); g = lerp(0.9, 0.55, k); b = lerp(0.88, 0.85, k); a = lerp(0.62, 0.93, k); }
      cols.push(r, g, b, a);
    }
    for (let i = 0; i < NW; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1, c = a + 1, d = b + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 4)); g.setIndex(idx); g.computeVertexNormals();
    const ripples = waterNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0.05, normalMap: ripples, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false });
    const sea = new THREE.Mesh(g, mat); sea.renderOrder = 2; sea.position.y = 0.0; rt.scene.add(sea); st.made.push(sea); st.sea = sea; st.seaTex = ripples;
    // the open ocean all the way to the horizon
    const ocean = new THREE.Mesh(new THREE.RingGeometry(HALF * 0.98, 9000, 64, 1), new THREE.MeshStandardMaterial({ color: '#1a9fd9', roughness: 0.15, normalMap: ripples, normalScale: new THREE.Vector2(0.25, 0.25) }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = SEA - 0.05; rt.scene.add(ocean); st.made.push(ocean); st.ocean = ocean;
  }
  function waterNormals() {
    const THREE = T(), S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), img = g.createImageData(S, S);
    const hgt = (x, y) => vnoise(x / 18, y / 18, 71) * 0.6 + vnoise(x / 7, y / 7, 72) * 0.4;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = hgt((x + 1) % S, y) - hgt((x + S - 1) % S, y), dy = hgt(x, (y + 1) % S) - hgt(x, (y + S - 1) % S), k = (y * S + x) * 4; img.data[k] = 128 + dx * 300; img.data[k + 1] = 128 + dy * 300; img.data[k + 2] = 255; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); return t;
  }
  /** grey roads with white dashes, kerbs in town and white rails along the coast */
  function buildRoads(rt, st, B) {
    const THREE = T(), pos = [], nor = [], col = [], asphalt = new THREE.Color('#5b5d68'), dash = new THREE.Color('#ffffff');
    const quad = (a, b, c, d, cl) => { for (const p of [a, b, c, b, d, c]) { pos.push(p[0], p[1], p[2]); nor.push(0, 1, 0); col.push(cl.r, cl.g, cl.b); } };
    for (const ln of LINES) {
      if (ln.bridge) continue;
      const pts = ln.pts, n = pts.length, hs = ln.hs, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(n - 1, i + 1)]; let tx = p1[0] - p0[0], tz = p1[1] - p0[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const h = hs[i] + 0.12, nx = tz, nz = -tx;
        L.push([pts[i][0] + nx * ROAD_W / 2, h, pts[i][1] + nz * ROAD_W / 2]); R.push([pts[i][0] - nx * ROAD_W / 2, h, pts[i][1] - nz * ROAD_W / 2]);
        L[i].c = [pts[i][0], h, pts[i][1], nx, nz];
      }
      let along = 0;
      for (let i = 0; i < n - 1; i++) {
        quad(L[i], R[i], L[i + 1], R[i + 1], asphalt);
        const seg = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
        // dashed middle line
        const [ax, ay, az, anx, anz] = L[i].c, [bx, by, bz, bnx, bnz] = L[i + 1].c; void anx; void anz; void bnx; void bnz;
        const k = Math.max(1, Math.floor(seg / 3));
        for (let j = 0; j < k; j++) { const s0 = along + j * seg / k; if (Math.floor(s0 / 4) % 2) continue; const t0 = j / k, t1 = Math.min(1, (j + 0.6) / k), x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1), y0 = lerp(ay, by, t0) + 0.02, y1 = lerp(ay, by, t1) + 0.02, dx = z1 - z0, dz = -(x1 - x0), dl = Math.hypot(dx, dz) || 1, w = 0.16; quad([x0 + dx / dl * w, y0, z0 + dz / dl * w], [x0 - dx / dl * w, y0, z0 - dz / dl * w], [x1 + dx / dl * w, y1, z1 + dz / dl * w], [x1 - dx / dl * w, y1, z1 - dz / dl * w], dash); }
        along += seg;
        // white rails and kerbs
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, dd = district(mx, mz), ry = Math.atan2(bx - ax, bz - az);
        if (dd === 'town' || dd === 'depot') for (const sd of [-1, 1]) { const nx = (L[i].c[3] + L[i + 1].c[3]) / 2, nz = (L[i].c[4] + L[i + 1].c[4]) / 2; B.add('box', 'plain', '#d9d6cf', mx + nx * sd * (ROAD_W / 2 + 1.3), (ay + by) / 2 + 0.08, mz + nz * sd * (ROAD_W / 2 + 1.3), 2.6, 0.28, seg + 0.6, [0, ry, 0]); }
        else if (i % 2 === 0) for (const sd of [-1, 1]) { const nx = L[i].c[3], nz = L[i].c[4], px = ax + nx * sd * (ROAD_W / 2 + 0.8), pz = az + nz * sd * (ROAD_W / 2 + 0.8), g0 = natural(px + nx * sd * 6, pz + nz * sd * 6); if (g0 < 0.6 || Math.abs(g0 - ay) > 3) { B.add('box', 'plain', '#f2f2ee', px, ay + 0.5, pz, 0.18, 0.9, 0.18); B.add('box', 'plain', '#f2f2ee', (px + bx + nx * sd * (ROAD_W / 2 + 0.8)) / 2, (ay + by) / 2 + 0.85, (pz + bz + nz * sd * (ROAD_W / 2 + 0.8)) / 2, 0.12, 0.22, seg, [0, ry, 0]); } }
      }
    }
    // where roads meet: a plain patch, with zebra stripes in town
    for (const [x, z] of CROSS) { const r = nearRoad(x, z, 6), h = (r ? r.s[2] : heightAt(x, z)) + 0.14; B.add('cyl', 'plain', '#5b5d68', x, h - 0.01, z, ROAD_W + 3, 0.06, ROAD_W + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere();
    // the roads in pieces so far-away bits are skipped (one mesh is fine: it's cheap)
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; rt.scene.add(m); st.made.push(m);
  }
  /** the big white suspension bridge to Stunt Island */
  function buildBridge(rt, st, B) {
    const CANNON = C();
    for (const ln of LINES) {
      if (!ln.bridge) continue;
      const pts = ln.pts, n = pts.length;
      for (let i = 0; i < n - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ay = ln.hs[i], by = ln.hs[i + 1], L2 = Math.hypot(bx - ax, bz - az), k = Math.max(2, Math.ceil(L2 / 6));
        for (let j = 0; j < k; j++) {
          const t0 = j / k, t1 = (j + 1) / k, x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1), y0 = lerp(ay, by, t0), y1 = lerp(ay, by, t1);
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (y0 + y1) / 2, l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), pitch = -Math.atan2(y1 - y0, l);
          B.add('box', 'plain', '#5b5d68', mx, my + 0.15, mz, ROAD_W, 0.3, l + 0.3, [pitch, ry, 0]);
          B.add('box', 'plain', '#f4f4f0', mx, my - 0.6, mz, ROAD_W + 1.6, 1.2, l + 0.3, [pitch, ry, 0]);
          if (j % 2 === 0) B.add('box', 'glow', '#ffffff', mx, my + 0.32, mz, 0.3, 0.02, l * 0.5, [pitch, ry, 0]);
          for (const sd of [-1, 1]) { const nx = Math.cos(ry) * sd, nz = -Math.sin(ry) * sd; B.add('box', 'plain', '#f4f4f0', mx + nx * (ROAD_W / 2 + 0.5), my + 0.8, mz + nz * (ROAD_W / 2 + 0.5), 0.3, 1, l + 0.3, [pitch, ry, 0]); }
          const q = new CANNON.Quaternion(); q.setFromEuler(pitch, ry, 0, 'YXZ'); B.staticBox(mx, my - 0.2, mz, ROAD_W / 2 + 0.8, 0.5, l / 2 + 0.2, q);
          for (const sd of [-1, 1]) { const nx = Math.cos(ry) * sd, nz = -Math.sin(ry) * sd; B.staticBox(mx + nx * (ROAD_W / 2 + 0.6), my + 0.8, mz + nz * (ROAD_W / 2 + 0.6), 0.2, 0.8, l / 2 + 0.2, q); }
        }
      }
      // two tall white towers and the swooping cables
      const tw = [0.22, 0.78].map(t => { let acc = 0; const L0 = ln.L, tot = ln.len, want = t * tot; let i = 0; while (i < n - 2 && L0[i + 1] < want) i++; const u = (want - L0[i]) / ((L0[i + 1] - L0[i]) || 1); void acc; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u), lerp(ln.hs[i], ln.hs[i + 1], u), Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])]; });
      const TOP = 34;
      for (const [x, z, y, ry] of tw) {
        const f = B.frame(x, 0, z, ry);
        for (const sd of [-1, 1]) { f.box(sd * (ROAD_W / 2 + 1.4), (y + TOP) / 2 - 8, 0, 1.6, y + TOP + 16, 1.6, '#f7f7f2', { col: true }); }
        f.box(0, y + TOP - 2, 0, ROAD_W + 4.4, 2.2, 1.6, '#f7f7f2'); f.box(0, y + TOP * 0.55, 0, ROAD_W + 4.4, 1.4, 1.4, '#f7f7f2');
        f.box(0, -6, 0, ROAD_W + 6, 8, 5, '#d8d4cc', { col: true });
      }
      // main cables (sagging between the towers and down to the ends) and the thin hangers
      const P = s => { const L0 = ln.L, tot = ln.len, want = s * tot; let i = 0; while (i < n - 2 && L0[i + 1] < want) i++; const u = (want - L0[i]) / ((L0[i + 1] - L0[i]) || 1); return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u), lerp(ln.hs[i], ln.hs[i + 1], u)]; };
      const cableY = s => { const a = 0.22, b = 0.78, top = TOP; if (s < a) return lerp(P(0)[2] + 2, P(a)[2] + top, s / a); if (s > b) return lerp(P(b)[2] + top, P(1)[2] + 2, (s - b) / (1 - b)); const m = (s - a) / (b - a); return P(s)[2] + 3 + (top - 3) * (4 * (m - 0.5) * (m - 0.5)); };
      const K2 = 60; let prev = null;
      for (let k = 0; k <= K2; k++) {
        const s = k / K2, [x, z, y] = P(s), cy = cableY(s), ryv = Math.atan2(pts[n - 1][0] - pts[0][0], pts[n - 1][1] - pts[0][1]);
        for (const sd of [-1, 1]) {
          const nx = Math.cos(ryv) * sd * (ROAD_W / 2 + 1.4), nz = -Math.sin(ryv) * sd * (ROAD_W / 2 + 1.4), cx = x + nx, cz = z + nz;
          if (prev) { const [px, pz, pcy] = prev[sd > 0 ? 1 : 0], dx = cx - px, dz = cz - pz, dy = cy - pcy, l = Math.hypot(dx, dy, dz); B.add('cyl', 'plain', '#f7f7f2', (cx + px) / 2, (cy + pcy) / 2, (cz + pz) / 2, 0.45, l + 0.2, 0.45, [Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0]); }
          if (k % 2 === 0 && cy - y > 2) B.add('cyl', 'plain', '#f7f7f2', cx, (cy + y) / 2 + 0.3, cz, 0.12, cy - y - 0.6, 0.12);
        }
        const ryn = Math.atan2(pts[n - 1][0] - pts[0][0], pts[n - 1][1] - pts[0][1]), ox = Math.cos(ryn) * (ROAD_W / 2 + 1.4), oz = -Math.sin(ryn) * (ROAD_W / 2 + 1.4);
        prev = [[x - ox, z - oz, cy], [x + ox, z + oz, cy]];
      }
    }
  }
  K10.buildGround = buildGround; K10.preciseHeight = preciseHeight; K10.distSeg = distSeg; K10.natural = natural; K10.inland = inland; K10.ISLE = ISLE; K10.FLATS = FLATS;

  /* =====================================================================
   * ONE-OF-A-KIND BUILDINGS
   * Every lot gets its own design: skyscrapers with odd shapes, shops with giant things on the roof, civic buildings.
   * f = a local frame at the lot's centre on the ground, facing +z (the street). w x d = lot size.
   * ===================================================================== */
  const PASTEL = ['#ff8fb8', '#ffd166', '#7ed6df', '#a29bfe', '#7bd389', '#ffb38a', '#74b9ff', '#fd79a8', '#fdcb6e', '#55efc4', '#e17055', '#81ecec', '#dfe6e9', '#fab1a0', '#b8e994', '#f8a5c2'];
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  function roofJunk(f, R, x, y, z, w, d) {
    const n = 1 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) { const k = R(), px = x + (R() - 0.5) * w * 0.6, pz = z + (R() - 0.5) * d * 0.6;
      if (k < 0.3) f.box(px, y + 0.8, pz, 2.4, 1.6, 2.4, '#b2bec3');
      else if (k < 0.5) { f.cyl(px, y + 2.6, pz, 1.4, 2.6, '#c06c4a', { seg: 16 }); f.cone(px, y + 4.4, pz, 1.6, 1.2, '#8d5524'); for (const dx of [-1, 1]) f.box(px + dx, y + 0.8, pz, 0.2, 1.6, 0.2, '#555'); }
      else if (k < 0.65) { f.cyl(px, y + 3, pz, 0.12, 6, '#dfe6e9'); f.sph(px, y + 6.1, pz, 0.4, 0.4, 0.4, '#e74c3c', { kind: 'glow' }); }
      else if (k < 0.8) { f.cyl(px, y + 0.1, pz, 4, 0.2, '#2d3436', { seg: 16 }); f.box(px, y + 0.22, pz, 0.6, 0.05, 4, '#ffffff'); f.box(px - 1, y + 0.22, pz, 0.6, 0.05, 0.6, '#ffffff'); f.box(px + 1, y + 0.22, pz, 0.6, 0.05, 0.6, '#ffffff'); }
      else f.box(px, y + 0.5, pz, 3, 1, 1.4, '#636e72'); }
  }
  function awning(f, x, y, z, w, c1, c2) { const n = Math.max(2, Math.round(w / 1.4)); for (let i = 0; i < n; i++) f.box(x - w / 2 + (i + 0.5) * w / n, y, z, w / n, 0.12, 1.8, i % 2 ? c1 : c2, { rot: [0.35, 0, 0] }); }
  function shopFront(f, w, d, col, B, name, R, signCol) {
    // the ground floor of a shop: big window, door, awning, sign
    f.box(0, 2.2, d / 2 - 0.02, w * 0.8, 3, 0.1, '#9fd3ff', { kind: 'glass' });
    f.box(w * 0.32, 1.4, d / 2 + 0.02, 1.6, 2.8, 0.1, '#5a3818');
    awning(f, 0, 4.1, d / 2 + 0.8, w * 0.9, '#ffffff', pick(R, ['#e74c3c', '#27ae60', '#2980b9', '#8e44ad', '#f39c12']));
    if (name) f.sign(0, 5.6, d / 2 + 0.08, Math.min(w * 0.95, 16), 1.8, name, { bg: signCol || '#2a1a40', fg: '#ffd166' });
  }
  const SHOPS = {
    burger(f, B, R, w, d) { const h = 7; f.box(0, h / 2, 0, w, h, d, '#ffb142', { col: true }); shopFront(f, w, d, 0, B, 'BURGER BONANZA', R, '#c0392b');
      // a giant burger on the roof
      f.sph(0, h + 1.8, 0, 7, 2.6, 7, '#d68a3a', { kind: 'shiny' }); f.cyl(0, h + 3.1, 0, 3.8, 0.4, '#2ecc71', { seg: 16 }); f.box(0, h + 3.5, 0, 7.4, 0.25, 7.4, '#ffd32a', { rot: [0, 0.7, 0] }); f.cyl(0, h + 4.1, 0, 3.6, 1.2, '#5a3818', { seg: 16 }); f.sph(0, h + 5.8, 0, 7.4, 3.6, 7.4, '#e1a95f', { kind: 'shiny' }); for (let i = 0; i < 9; i++) f.sph(Math.sin(i * 2.4) * 2.4, h + 7.2, Math.cos(i * 2.4) * 2.4, 0.3, 0.15, 0.2, '#fff3c4'); },
    donut(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#ffd1e8', { col: true }); shopFront(f, w, d, 0, B, 'HOLE-Y DONUTS', R, '#e84393');
      f.torus(0, h + 4.5, 0, 9, '#e1a95f', { kind: 'shiny', sz: 1.1, rot: [0, 0, 0] }); f.torus(0, h + 4.5, 0.55, 9.05, '#ff7eb6', { kind: 'shiny', sz: 0.5 }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; f.box(Math.cos(a) * 4.5, h + 4.5 + Math.sin(a) * 4.5, 1.6, 0.25, 0.7, 0.2, pick(R, ['#ffffff', '#74b9ff', '#ffd32a', '#55efc4']), { rot: [0, 0, a + 0.5] }); } f.box(0, h + 0.3, 0, 0.6, 0.6, 0.6, '#555'); },
    pizza(f, B, R, w, d) { const h = 26; for (let i = 0; i < 6; i++) f.cyl(0.25 * i, 2.2 + i * 4.2, 0, 4.2 - i * 0.15, 4.2, i % 2 ? '#f5f0e6' : '#e8dcc5', { seg: 16, rot: [0, 0, 0.06] }); f.collide(0, h / 2, 0, 8, h, 8); shopFront(f, 9, 9, 0, B, 'LEANING TOWER OF PIZZA', R, '#c0392b');
      f.cone(1.6, h + 1.5, 0, 4.4, 0.6, '#ffcc66', { rot: [0, 0, 0.06] }); for (let i = 0; i < 6; i++) f.cyl(1.6 + Math.sin(i) * 2.2, h + 1.85, Math.cos(i) * 2.2, 0.45, 0.1, '#c0392b'); },
    icecream(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#81ecec', { col: true }); shopFront(f, w, d, 0, B, 'BRAIN FREEZE ICE CREAM', R, '#0984e3');
      f.cone(0, h + 4, 0, 2.6, 8, '#e1a95f', { rot: [Math.PI, 0, 0] }); f.sph(0, h + 8.6, 0, 6, 5, 6, '#ffd1e8', { kind: 'shiny' }); f.sph(0, h + 11, 0, 4.6, 4, 4.6, '#a0522d', { kind: 'shiny' }); f.sph(0, h + 13.3, 0, 1, 1, 1, '#e74c3c', { kind: 'shiny' }); },
    worstbuy(f, B, R, w, d) { const h = 10; f.box(0, h / 2, 0, w, h, d, '#1e3799', { col: true }); f.box(0, 2.2, d / 2 - 0.02, w * 0.85, 3.4, 0.1, '#9fd3ff', { kind: 'glass' });
      f.box(-w * 0.28, h + 1.5, d / 2 - 1, 9, 4.4, 0.8, '#ffd32a', { rot: [0, 0, -0.12] }); f.sign(-w * 0.28, h + 1.5, d / 2 - 0.55, 8, 3.2, 'WORST\nBUY', { bg: '#ffd32a', fg: '#1e3799', border: '#1e3799' });
      f.sign(w * 0.2, 6.8, d / 2 + 0.08, 9, 1.4, 'EVERYTHING MUST GO (WRONG)', { bg: '#1e3799', fg: '#ffffff' }); f.box(w * 0.3, h + 2.5, 0, 6, 4, 0.5, '#2d3436'); f.box(w * 0.3, h + 2.5, 0.3, 5.4, 3.4, 0.1, '#00d2d3', { kind: 'glow' }); },
    sketchy(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w * 0.8, h, d * 0.8, '#6d6875', { col: true }); f.box(0, 2, d * 0.4 - 0.02, w * 0.5, 2.6, 0.1, '#3d3d3d', { kind: 'glass' });
      f.sign(0, h + 1.4, d * 0.4, w * 0.75, 2, 'TOTALLY LEGIT DEALS', { bg: '#111', fg: '#ff3bd4', glow: true }); f.sign(-w * 0.2, 2.8, d * 0.4 + 0.1, 4, 2, '99% OFF*', { bg: '#ffeb3b', fg: '#e8323c' }); f.sign(w * 0.22, 1, d * 0.4 + 0.1, 3, 0.6, '*not a scam', { bg: '#ffffff', fg: '#555', border: false });
      for (let i = 0; i < 3; i++) f.box(-w * 0.35 + i * 0.5, 0.4, d * 0.42 + 0.6, 0.45, 0.8, 0.45, '#c8a27a'); f.cyl(w * 0.3, 0.6, d * 0.42 + 0.8, 0.4, 1.2, '#2d3436'); },
    teddy(f, B, R, w, d) { const h = 7; f.box(0, h / 2, 0, w, h, d, '#a29bfe', { col: true }); shopFront(f, w, d, 0, B, 'WOBBLY TOYS', R, '#6c5ce7');
      const c = '#a0652d'; f.sph(0, h + 3, 0, 6, 6.5, 5, c, { kind: 'shiny' }); f.sph(0, h + 7.5, 0, 4.6, 4.2, 4.2, c, { kind: 'shiny' }); for (const x of [-1, 1]) { f.sph(x * 2, h + 9.6, 0, 1.8, 1.8, 1.2, c); f.sph(x * 3, h + 3.6, 1.5, 2, 3.6, 2, c, { rot: [0, 0, x * 0.5] }); f.sph(x * 0.8, h + 8, 1.8, 0.4, 0.5, 0.3, '#111'); } f.sph(0, h + 7, 2, 1.4, 1, 0.9, '#d6b38a'); f.sph(0, h + 7.3, 2.6, 0.4, 0.3, 0.3, '#111'); f.box(0, h + 5.4, 2.3, 2.4, 0.6, 0.4, '#e74c3c'); },
    fishbowl(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#00cec9', { col: true }); shopFront(f, w, d, 0, B, 'FISHY FRIENDS PETS', R, '#0984e3');
      f.sph(0, h + 4, 0, 8, 7.4, 8, '#bfe6ff', { kind: 'glass' }); f.sph(1, h + 4, 0.5, 2.4, 1.4, 0.9, '#ff9f43', { kind: 'shiny' }); f.cone(-1, h + 4, 0.5, 0.9, 1.4, '#ff9f43', { rot: [0, 0, Math.PI / 2] }); f.sph(-1.5, h + 2.5, -1, 1.4, 0.9, 0.6, '#55efc4'); },
    cinema(f, B, R, w, d) { const h = 12; f.box(0, h / 2, 0, w, h, d, '#6c5ce7', { col: true }); f.box(0, 5, d / 2 + 1.5, w * 0.9, 1.6, 3, '#fdcb6e');
      for (let i = 0; i < 14; i++) f.sph(-w * 0.43 + i * w * 0.86 / 13, 4.1, d / 2 + 3, 0.25, 0.25, 0.25, '#fff3b0', { kind: 'glow' });
      f.sign(0, 5, d / 2 + 3.05, w * 0.85, 1.4, 'NOW SHOWING: ATTACK OF THE 50 FT PACKAGE', { bg: '#fdcb6e', fg: '#2d3436', border: false }); f.sign(0, h - 1.5, d / 2 + 0.08, w * 0.8, 3, 'BUBBLEPLEX', { bg: '#2d3436', fg: '#ff7675', glow: true });
      f.box(0, 1.6, d / 2 - 0.02, w * 0.5, 3, 0.1, '#2d3436'); },
    bank(f, B, R, w, d) { const h = 11; f.box(0, h / 2, -1, w, h, d - 2, '#f5f0e6', { col: true }); for (let i = 0; i < 6; i++) f.cyl(-w * 0.42 + i * w * 0.84 / 5, h / 2 - 0.5, d / 2 - 1, 0.6, h - 1, '#ffffff', { seg: 16 });
      f.wedge(0, h + 1.2, d / 2 - 1.5, w + 0.6, 2.4, 3, '#f5f0e6', { rot: [0, Math.PI, 0] }); f.box(0, h + 0.3, 0, w, 0.6, d, '#f5f0e6'); f.sign(0, h - 0.4, d / 2 - 0.3, w * 0.7, 1.4, 'BANK OF MONEY', { bg: '#f5f0e6', fg: '#2d3436', border: false });
      f.cyl(0, h + 5, -2, 3, 0.6, '#ffd32a', { rot: [Math.PI / 2, 0, 0], kind: 'shiny' }); f.sign(0, h + 5, -1.65, 3.6, 3.6, '$', { bg: '#ffd32a', fg: '#b8860b', border: false }); },
    museum(f, B, R, w, d) { const h = 10; f.box(0, h / 2, -2, w, h, d - 4, '#dfe6e9', { col: true }); for (let i = 0; i < 4; i++) f.cyl(-w * 0.3 + i * w * 0.2, h / 2, d / 2 - 2.5, 0.5, h, '#ffffff', { seg: 16 }); f.hemi(0, h, -2, 10, 7, 10, '#a29bfe');
      f.sign(0, h - 1, d / 2 - 2.3, w * 0.8, 1.4, 'MUSEUM OF ODD THINGS', { bg: '#dfe6e9', fg: '#2d3436', border: false });
      // a silly skeleton outside
      const bone = '#f5f0e1'; for (let i = 0; i < 8; i++) f.box(-4 + i, 2.6 + Math.sin(i * 0.8) * 0.6, d / 2 + 4, 0.5, 0.5, 0.5, bone); f.sph(4.5, 3.4, d / 2 + 4, 1.4, 1, 1, bone); for (let i = 0; i < 4; i++) f.box(-3 + i * 2, 1.3, d / 2 + 4, 0.3, 2.6, 0.3, bone); for (let i = 0; i < 5; i++) f.torus(-1 + i * 0.7, 2.4, d / 2 + 4, 1, bone, { rot: [0, Math.PI / 2, 0], sx: 0.6, sy: 0.8 }); },
    arcade(f, B, R, w, d) { const h = 7; f.box(0, h / 2, 0, w, h, d, '#2d3436', { col: true }); f.sign(0, h - 1.4, d / 2 + 0.08, w * 0.85, 2, 'PIXEL PALACE', { bg: '#111', fg: '#00ff99', glow: true });
      for (let i = 0; i < 4; i++) { f.box(-w * 0.3 + i * w * 0.2, 1.3, d / 2 + 0.8, 1.2, 2.6, 1, pick(R, ['#e74c3c', '#3498db', '#9b59b6', '#f1c40f'])); f.box(-w * 0.3 + i * w * 0.2, 1.8, d / 2 + 1.32, 1, 0.8, 0.05, '#00d2d3', { kind: 'glow' }); } f.box(0, 2, d / 2 - 0.02, w * 0.6, 2.4, 0.1, '#ff3bd4', { kind: 'glow' }); },
    gym(f, B, R, w, d) { const h = 7; f.box(0, h / 2, 0, w, h, d, '#e17055', { col: true }); shopFront(f, w, d, 0, B, 'THE SWOLE HOLE GYM', R, '#2d3436');
      f.cyl(0, h + 2, 0, 0.35, 14, '#636e72', { rot: [0, 0, Math.PI / 2], kind: 'shiny' }); for (const x of [-6, 6]) for (const k of [0, 1]) f.cyl(x + (x > 0 ? k : -k) * 1.1, h + 2, 0, 2.4 - k * 0.5, 0.9, '#2d3436', { rot: [0, 0, Math.PI / 2], seg: 16 }); },
    cafe(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#fab1a0', { col: true }); shopFront(f, w, d, 0, B, 'BEAN THERE COFFEE', R, '#6d4c41');
      f.cyl(0, h + 3, 0, 3.2, 6, '#ffffff', { seg: 16 }); f.cyl(0, h + 6, 0, 3.25, 0.4, '#6d4c41', { seg: 16 }); f.torus(3.4, h + 3, 0, 3, '#ffffff', { rot: [0, 0, Math.PI / 2], sz: 0.7 }); for (let i = 0; i < 3; i++) f.sph(-1 + i, h + 8 + i * 0.8, 0, 1, 1.4, 1, '#ffffff'); for (let i = 0; i < 3; i++) { f.cyl(-w * 0.3 + i * 3, 0.6, d / 2 + 3.5, 0.6, 0.08, '#ffffff'); f.cyl(-w * 0.3 + i * 3, 0.3, d / 2 + 3.5, 0.06, 0.6, '#555'); } },
    books(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#b8e994', { col: true }); shopFront(f, w, d, 0, B, 'READ IT & WEEP BOOKS', R, '#079992');
      let y = h; for (let i = 0; i < 6; i++) { const bh = 1 + R() * 0.8; f.box((R() - 0.5) * 1.2, y + bh / 2, 0, 7 - i * 0.5, bh, 5 - i * 0.3, pick(R, ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6']), { rot: [0, (R() - 0.5) * 0.6, 0] }); y += bh; } },
    bakery(f, B, R, w, d) { const h = 6; f.box(0, h / 2, 0, w, h, d, '#ffeaa7', { col: true }); shopFront(f, w, d, 0, B, 'SPRINKLE BAKERY', R, '#e84393');
      f.cyl(0, h + 1.6, 0, 3, 3.2, '#e1a95f', { seg: 16 }); f.sph(0, h + 4, 0, 7.4, 4.4, 7.4, '#ff9ff3', { kind: 'shiny' }); f.sph(0, h + 6.4, 0, 1, 1, 1, '#e74c3c', { kind: 'shiny' }); for (let i = 0; i < 16; i++) f.box(Math.sin(i * 2.3) * 2.6, h + 4.8 + R() * 0.8, Math.cos(i * 2.3) * 2.6, 0.15, 0.5, 0.15, pick(R, ['#ffffff', '#74b9ff', '#ffd32a', '#55efc4']), { rot: [R(), R(), R()] }); },
    barber(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#ffffff', { col: true }); shopFront(f, w, d, 0, B, 'HAIR TODAY, GONE TOMORROW', R, '#c0392b');
      f.cyl(-w * 0.42, 2, d / 2 + 0.6, 0.35, 3, '#ffffff'); for (let i = 0; i < 5; i++) f.box(-w * 0.42, 0.8 + i * 0.55, d / 2 + 0.6, 0.72, 0.18, 0.72, i % 2 ? '#e74c3c' : '#3498db', { rot: [0, 0.7, 0.4] }); f.sph(-w * 0.42, 3.6, d / 2 + 0.6, 0.45, 0.45, 0.45, '#e74c3c', { kind: 'glow' }); },
    laundry(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#74b9ff', { col: true }); shopFront(f, w, d, 0, B, 'SPIN CYCLE LAUNDRY', R, '#0984e3');
      f.box(0, h + 4, 0, 3, 6, 2, '#ffffff', { rot: [0, 0, 0.1] }); f.box(1.8, h + 1.4, 0, 4, 2, 2, '#ffffff', { rot: [0, 0, 0.1] }); f.box(0, h + 6.5, 0, 3.1, 1, 2.1, '#e74c3c', { rot: [0, 0, 0.1] }); },
    cheese(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#ffeaa7', { col: true }); shopFront(f, w, d, 0, B, 'THE BIG CHEESE', R, '#e1b12c');
      f.wedge(0, h + 2.5, 0, 9, 5, 7, '#ffd32a', { kind: 'shiny' }); for (let i = 0; i < 5; i++) f.sph(-3 + i * 1.5, h + 1.5 + (i % 2), 3.4, 0.6, 0.6, 0.3, '#e1b12c'); },
    hats(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#dfe6e9', { col: true }); shopFront(f, w, d, 0, B, 'HATS OFF!', R, '#2d3436');
      f.cyl(0, h + 0.3, 0, 6, 0.6, '#1b1530', { seg: 16 }); f.cyl(0, h + 4, 0, 3.6, 7, '#1b1530', { seg: 16 }); f.cyl(0, h + 1.6, 0, 3.7, 1.2, '#e74c3c', { seg: 16 }); },
    tp(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#ffffff', { col: true }); shopFront(f, w, d, 0, B, 'ROLL WITH IT', R, '#74b9ff');
      f.cyl(0, h + 3.5, 0, 3.5, 7, '#ffffff', { rot: [Math.PI / 2, 0, 0], seg: 16 }); f.cyl(0, h + 3.5, 0.02, 1.2, 7.05, '#c8a27a', { rot: [Math.PI / 2, 0, 0] }); f.box(0, h + 0.2, 4.5, 6.8, 0.1, 4, '#ffffff', { rot: [-0.3, 0, 0] }); },
    thrift(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#e17055', { col: true }); shopFront(f, w, d, 0, B, 'STUFF \'N\' THINGS', R, '#6d4c41');
      for (let i = 0; i < 7; i++) f.box((R() - 0.5) * w * 0.6, h + 0.6 + i * 0.9, (R() - 0.5) * d * 0.4, 1 + R() * 2, 0.9, 1 + R(), pick(R, PASTEL), { rot: [0, R() * 3, (R() - 0.5) * 0.3] }); },
    florist(f, B, R, w, d) { const h = 5; f.box(0, h / 2, 0, w, h, d, '#f8a5c2', { col: true }); shopFront(f, w, d, 0, B, 'PETAL PUSHERS', R, '#e84393');
      for (let i = 0; i < 7; i++) { const x = -w * 0.38 + i * w * 0.76 / 6; f.box(x, 0.4, d / 2 + 1.8, 1.4, 0.8, 1, '#8d5524'); for (let k = 0; k < 3; k++) f.sph(x + (k - 1) * 0.35, 1.1, d / 2 + 1.8, 0.35, 0.35, 0.35, pick(R, ['#ff5a8a', '#ffd166', '#a29bfe', '#ffffff', '#ff7675'])); }
      f.cyl(0, h + 3, 0, 0.4, 6, '#27ae60'); for (let k = 0; k < 6; k++) f.sph(Math.cos(k) * 1.8, h + 6, Math.sin(k) * 1.8, 1.4, 1.4, 0.6, '#ff5a8a'); f.sph(0, h + 6, 0, 1.4, 1.4, 1.4, '#ffd32a'); }
  };
  K10.SHOPS = SHOPS;
  /** tall buildings: each one a different shape */
  const TOWERS = {
    office(f, B, R, w, d, h, col) { f.box(0, h / 2, 0, w, h, d, col, { kind: 'win', col: true }); f.box(0, h + 0.4, 0, w + 0.6, 0.8, d + 0.6, '#ffffff'); roofJunk(f, R, 0, h, 0, w, d); },
    glass(f, B, R, w, d, h, col) { f.box(0, h / 2, 0, w, h, d, col, { kind: 'glass', col: true }); for (let y = 6; y < h; y += 6) f.box(0, y, 0, w + 0.3, 0.3, d + 0.3, '#dfe6e9'); roofJunk(f, R, 0, h, 0, w, d); },
    stepped(f, B, R, w, d, h, col) { let y = 0, sw = w, sd = d; const n = 3 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const sh = h / n; f.box(0, y + sh / 2, 0, sw, sh, sd, col, { kind: 'win', col: true }); f.box(0, y + sh, 0, sw + 0.4, 0.5, sd + 0.4, '#ffffff'); y += sh; sw *= 0.78; sd *= 0.78; } f.cyl(0, y + 3, 0, 0.15, 6, '#dfe6e9'); f.sph(0, y + 6.1, 0, 0.5, 0.5, 0.5, '#e74c3c', { kind: 'glow' }); },
    twist(f, B, R, w, d, h, col) { const n = Math.floor(h / 3.2); for (let i = 0; i < n; i++) f.box(0, i * 3.2 + 1.6, 0, w * 0.85, 3.1, d * 0.85, i % 2 ? col : '#ffffff', { kind: i % 2 ? 'glass' : 'plain', rot: [0, i * 0.07, 0] }); f.collide(0, h / 2, 0, w * 0.8, h, d * 0.8); },
    cylinder(f, B, R, w, d, h, col) { f.cyl(0, h / 2, 0, w * 0.45, h, col, { seg: 16, kind: 'glass' }); for (let y = 5; y < h; y += 5) f.cyl(0, y, 0, w * 0.47, 0.35, '#ffffff', { seg: 16 }); f.cone(0, h + 3, 0, w * 0.45, 6, '#dfe6e9'); f.collide(0, h / 2, 0, w * 0.8, h, w * 0.8); },
    needle(f, B, R, w, d, h, col) { f.cyl(0, h / 2, 0, 2.2, h, '#dfe6e9', { seg: 16 }); f.sph(0, h, 0, 9, 4, 9, col, { kind: 'glass' }); f.cyl(0, h - 1.6, 0, 4.6, 0.5, '#ffffff', { seg: 16 }); f.cone(0, h + 6, 0, 0.6, 10, '#dfe6e9'); f.box(0, 4, 0, w * 0.7, 8, d * 0.7, '#ffffff', { kind: 'win', col: true }); f.collide(0, h / 2, 0, 4, h, 4); },
    pyramid(f, B, R, w, d, h, col) { f.box(0, h / 2, 0, w, h, d, col, { kind: 'win', col: true }); f.cone(0, h + w * 0.4, 0, w * 0.72, w * 0.8, '#ffd32a', { four: true, rot: [0, Math.PI / 4, 0], kind: 'shiny' }); },
    apartments(f, B, R, w, d, h, col) { f.box(0, h / 2, 0, w, h, d, col, { kind: 'apt', col: true }); for (let y = 4; y < h - 1; y += 4) for (const x of [-w * 0.3, w * 0.3]) { f.box(x, y - 0.8, d / 2 + 0.7, 3, 0.25, 1.4, '#ffffff'); f.box(x, y - 0.2, d / 2 + 1.35, 3, 1, 0.1, '#dfe6e9'); if (R() < 0.3) f.cyl(x + 1, y - 0.3, d / 2 + 0.9, 0.35, 0.8, '#27ae60'); } f.box(0, h + 0.5, 0, w + 0.4, 1, d + 0.4, '#ffffff'); roofJunk(f, R, 0, h, 0, w, d); },
    wonky(f, B, R, w, d, h, col) { let y = 0; for (let i = 0; i < 5; i++) { const sh = h / 5; f.box((R() - 0.5) * 2.5, y + sh / 2, (R() - 0.5) * 2.5, w * (0.7 + R() * 0.25), sh, d * (0.7 + R() * 0.25), pick(R, PASTEL), { kind: 'apt', rot: [0, (R() - 0.5) * 0.25, (R() - 0.5) * 0.06] }); y += sh; } f.collide(0, h / 2, 0, w * 0.7, h, d * 0.7); f.cone(0, h + 2, 0, w * 0.4, 4, '#c0392b'); }
  };
  K10.TOWERS = TOWERS;
  /** civic and special buildings: each is used once */
  const SPECIAL = {
    hq(f, B, R, w, d) { const h = 14; f.box(0, h / 2, 0, w, h, d, '#ff5a8a', { kind: 'win', col: true }); f.box(0, h + 1.5, 0, w + 1, 3, d + 1, '#ffd166'); f.sign(0, h + 1.5, d / 2 + 0.6, w * 0.8, 2.4, '📮 BUBBLE POST HQ', { bg: '#2a1a40', fg: '#ffd166' });
      f.box(0, 3, d / 2 + 0.05, w * 0.5, 6, 0.2, '#ffd166'); f.box(0, 2.6, d / 2 + 0.2, w * 0.4, 5.2, 0.2, '#5a3818');
      for (let i = 0; i < 14; i++) f.box((R() - 0.5) * 8, 0.4 + Math.floor(i / 5) * 0.8, d / 2 + 4 + (R() - 0.5) * 2, 0.8, 0.8, 0.8, pick(R, ['#d9a066', '#c8a27a', '#e1a95f']), { rot: [0, R(), 0] });
      f.cyl(w / 2 - 2, h + 9, -d / 2 + 2, 0.2, 18, '#dfe6e9'); },
    townhall(f, B, R, w, d) { const h = 12; f.box(0, h / 2, 0, w, h, d, '#f5f0e6', { kind: 'win', col: true }); for (let i = 0; i < 5; i++) f.cyl(-w * 0.36 + i * w * 0.18, h / 2, d / 2 + 0.8, 0.55, h, '#ffffff', { seg: 16 }); f.cyl(0, h + 3, 0, 5, 6, '#ffffff', { seg: 16 }); f.hemi(0, h + 6, 0, 10, 8, 10, '#55efc4', { kind: 'shiny' }); f.cyl(0, h + 11, 0, 0.3, 3, '#ffd32a'); f.sph(0, h + 12.8, 0, 0.8, 0.8, 0.8, '#ffd32a', { kind: 'shiny' });
      f.cyl(0, h + 3.2, 5.05, 2, 0.2, '#ffffff', { rot: [Math.PI / 2, 0, 0], seg: 16 }); f.box(0, h + 3.6, 5.2, 0.15, 1.4, 0.05, '#111'); f.box(0.4, h + 3.2, 5.2, 1, 0.15, 0.05, '#111'); f.sign(0, h - 1, d / 2 + 1.5, w * 0.6, 1.4, 'TOWN HALL', { bg: '#f5f0e6', fg: '#2d3436', border: false }); },
    firestation(f, B, R, w, d) { const h = 9; f.box(0, h / 2, 0, w, h, d, '#c0392b', { col: true }); for (let i = 0; i < 3; i++) f.box(-w * 0.3 + i * w * 0.3, 2.6, d / 2 + 0.05, w * 0.24, 5, 0.1, '#ecf0f1'); f.box(w * 0.38, h + 5, -d * 0.3, 4, 10, 4, '#c0392b', { col: true }); f.sign(0, h - 1.3, d / 2 + 0.08, w * 0.6, 1.6, 'FIRE STATION 9¾', { bg: '#ecf0f1', fg: '#c0392b' }); f.cyl(w * 0.38, h + 10.4, -d * 0.3, 2.2, 0.6, '#ffd32a'); },
    police(f, B, R, w, d) { const h = 9; f.box(0, h / 2, 0, w, h, d, '#dfe6e9', { kind: 'win', col: true }); f.box(0, h - 1.2, d / 2 + 0.3, w, 1.6, 0.6, '#1e3799'); f.sign(0, h - 1.2, d / 2 + 0.62, w * 0.6, 1.3, 'POLICE HQ', { bg: '#1e3799', fg: '#ffffff', border: false }); for (const [x, c2] of [[-1.5, '#ff2d2d'], [1.5, '#2d7dff']]) f.sph(x, h + 0.7, d / 2 - 1, 0.8, 0.8, 0.8, c2, { kind: 'glow' }); },
    hospital(f, B, R, w, d) { const h = 20; f.box(0, h / 2, 0, w, h, d, '#ffffff', { kind: 'win', col: true }); f.box(0, h - 3, d / 2 + 0.1, 5, 1.4, 0.2, '#e74c3c', { kind: 'glow' }); f.box(0, h - 3, d / 2 + 0.1, 1.4, 5, 0.2, '#e74c3c', { kind: 'glow' }); f.cyl(0, h + 0.15, 0, 7, 0.3, '#2d3436', { seg: 16 }); f.torus(0, h + 0.35, 0, 9, '#ffd32a', { rot: [Math.PI / 2, 0, 0], sz: 0.3 }); f.sign(0, 4, d / 2 + 0.08, w * 0.7, 1.6, 'WOBBLE HOSPITAL', { bg: '#ffffff', fg: '#e74c3c' }); },
    verylong(f, B, R, w, d) { const h = 330; f.box(0, h / 2, 0, 9, h, 9, '#74b9ff', { kind: 'glass', col: true }); for (let y = 20; y < h; y += 20) f.box(0, y, 0, 9.6, 0.6, 9.6, '#ffffff'); f.box(0, h + 0.4, 0, 11, 0.8, 11, '#ffffff'); f.sign(0, h + 3, 0, 9, 2.6, 'YOU MADE IT!\nNOW GET DOWN.', { bg: '#ff5a8a', fg: '#ffffff' }); f.sign(0, 6, 4.6, 8.5, 2.4, 'THE VERY LONG SKYSCRAPER', { bg: '#2a1a40', fg: '#74b9ff' }); f.cyl(0, h + 12, 0, 0.3, 20, '#dfe6e9'); f.sph(0, h + 22, 0, 0.8, 0.8, 0.8, '#e74c3c', { kind: 'glow' });
      // a long, long ladder on the side so you can climb it
      for (let y = 1; y < h; y += 1.2) f.box(4.7, y, 0, 0.2, 0.12, 1.6, '#636e72'); f.box(4.7, h / 2, 0.85, 0.15, h, 0.15, '#636e72'); f.box(4.7, h / 2, -0.85, 0.15, h, 0.15, '#636e72'); },
    plaza(f, B, R, w, d) { f.cyl(0, 0.1, 0, w * 0.45, 0.2, '#e0dbe9', { seg: 16 }); f.cyl(0, 0.6, 0, 6, 1.2, '#b2bec3', { seg: 16, col: true }); f.cyl(0, 0.9, 0, 5.4, 0.8, '#5cc8ff', { seg: 16 }); f.cyl(0, 2.6, 0, 0.8, 3, '#b2bec3'); f.cyl(0, 4.2, 0, 2.6, 0.5, '#b2bec3', { seg: 16 });
      // a statue of the founder: a golden package with a tiny bubble on top
      f.box(-12, 1.5, 0, 3, 3, 3, '#636e72', { col: true }); f.box(-12, 4.4, 0, 2.6, 2.6, 2.6, '#ffd32a', { kind: 'shiny' }); f.sph(-12, 6.6, 0, 1.6, 1.6, 1.6, '#ffd32a', { kind: 'shiny' }); f.sign(-12, 1.5, 1.55, 2.8, 0.8, 'THE FOUNDER', { bg: '#636e72', fg: '#ffd32a', border: false }); }
  };
  K10.SPECIAL = SPECIAL;

  /* ---------------- houses: no two streets look the same ---------------- */
  const HOUSES = {
    cottage(f, R, col) { f.box(0, 2.6, 0, 9, 5.2, 8, col, { kind: 'apt', tile: 3, col: true }); f.wedge(0, 6.6, 0, 9.6, 2.8, 8.6, pick(R, ['#c0392b', '#6c5ce7', '#2d3436', '#e17055'])); f.wedge(0, 6.6, 0, 9.6, 2.8, 8.6, pick(R, ['#c0392b', '#6c5ce7', '#2d3436', '#e17055']), { rot: [0, Math.PI, 0] }); f.box(2.6, 7.6, -1.5, 1, 2.6, 1, '#8d5524'); f.box(0, 1.2, 4.05, 1.4, 2.4, 0.1, '#5a3818'); f.box(-2.6, 2.2, 4.3, 1.8, 0.4, 0.5, '#8d5524'); for (let i = 0; i < 3; i++) f.sph(-3.2 + i * 0.6, 2.6, 4.3, 0.3, 0.3, 0.3, pick(R, ['#ff5a8a', '#ffd166', '#ffffff'])); },
    modern(f, R, col) { f.box(-1, 2, 0, 9, 4, 8, '#f5f6fa', { col: true }); f.box(1.5, 5.5, -0.5, 7, 3, 7, col, { col: true }); f.box(1.5, 5.5, 3.02, 5, 2, 0.1, '#9fd3ff', { kind: 'glass' }); f.box(-3, 2, 4.02, 2.6, 2.6, 0.1, '#9fd3ff', { kind: 'glass' }); f.box(0, 7.1, -0.5, 7.4, 0.2, 7.4, '#2d3436'); },
    mansion(f, R, col) { f.box(0, 4, -1, 14, 8, 9, col, { kind: 'apt', tile: 3, col: true }); for (let i = 0; i < 4; i++) f.cyl(-4.5 + i * 3, 4, 4.2, 0.4, 8, '#ffffff', { seg: 16 }); f.box(0, 8.3, 2.6, 14, 0.6, 3.6, '#ffffff'); f.wedge(0, 9.6, -1, 14.6, 2.6, 9.6, '#2d3436'); f.wedge(0, 9.6, -1, 14.6, 2.6, 9.6, '#2d3436', { rot: [0, Math.PI, 0] });
      // a pool with a diving board
      f.box(9.5, 0.05, 2, 5, 0.1, 8, '#ffffff'); f.box(9.5, 0.12, 2, 4.2, 0.06, 7.2, '#5cc8ff', { kind: 'glow' }); f.box(9.5, 0.6, -2.4, 0.8, 0.12, 2.6, '#dfe6e9'); },
    aframe(f, R, col) { f.wedge(0, 3.5, 0, 8, 7, 4.5, col, { rot: [0, 0, 0], col: true }); f.wedge(0, 3.5, 0, 8, 7, 4.5, col, { rot: [0, Math.PI, 0] }); f.box(0, 3.6, 4.4, 4, 5.2, 0.1, '#9fd3ff', { kind: 'glass', rot: [-0.52, 0, 0] }); f.collide(0, 2.5, 0, 7, 5, 8); },
    mushroom(f, R) { f.cyl(0, 3, 0, 3, 6, '#f5f0e6', { seg: 16, col: true }); f.hemi(0, 5.6, 0, 13, 7, 13, '#e74c3c', { kind: 'shiny' }); for (let i = 0; i < 8; i++) f.sph(Math.sin(i * 2.4) * 4, 8.6 + (i % 3) * 0.6, Math.cos(i * 2.4) * 4, 1.2, 0.5, 1.2, '#ffffff'); f.box(0, 1.2, 3, 1.4, 2.4, 0.2, '#8d5524'); f.cyl(-1.6, 3.4, 2.8, 0.6, 0.1, '#ffeaa7', { rot: [Math.PI / 2, 0, 0] }); },
    upsidedown(f, R, col) { f.wedge(0, 1.4, 0, 9.6, 2.8, 8.6, '#c0392b', { rot: [Math.PI, 0, 0] }); f.wedge(0, 1.4, 0, 9.6, 2.8, 8.6, '#c0392b', { rot: [Math.PI, Math.PI, 0] }); f.box(0, 5.4, 0, 9, 5.2, 8, col, { kind: 'apt', tile: 3, col: true }); f.box(0, 6.8, 4.05, 1.4, 2.4, 0.1, '#5a3818'); f.box(2.6, 1.4, -1.5, 1, 2.6, 1, '#8d5524', { rot: [Math.PI, 0, 0] }); },
    treehouse(f, R) { f.cyl(0, 5, 0, 1.4, 10, '#8d5524', { seg: 6, col: true }); f.box(0, 10, 0, 8, 0.4, 8, '#c8a27a', { col: true }); f.box(0, 12, 0, 6, 4, 6, '#d68a3a'); f.cone(0, 15.5, 0, 5.2, 3, '#27ae60', { four: true, rot: [0, Math.PI / 4, 0] }); f.ico(-3, 16, 3, 5, '#55c45a'); f.ico(3, 14, -3, 4.4, '#4cb050'); for (let y = 1; y < 10; y += 0.8) f.box(1.5, y, 0, 0.12, 0.12, 1.2, '#6d4c2f'); },
    trailer(f, R) { f.cyl(0, 1.7, 0, 1.6, 9, '#dfe6e9', { rot: [Math.PI / 2, 0, 0], seg: 16, kind: 'shiny', col: true }); f.sph(0, 1.7, 4.5, 3.2, 3.2, 1.4, '#dfe6e9', { kind: 'shiny' }); f.sph(0, 1.7, -4.5, 3.2, 3.2, 1.4, '#dfe6e9', { kind: 'shiny' }); f.box(0, 2, 1.6, 1.6, 0.8, 0.1, '#9fd3ff', { kind: 'glass', rot: [0, Math.PI / 2, 0] }); f.box(-1.8, 0.8, 0, 0.6, 1.2, 0.3, '#2d3436'); for (let i = 0; i < 3; i++) f.sph(3 + i * 0.4, 0.8, 3, 0.25, 1.6, 0.25, '#ff5a8a', { rot: [0, 0, 0.3] }); },
    castle(f, R, col) { f.box(0, 3, 0, 9, 6, 8, '#b2bec3', { col: true }); for (const [x, z] of [[-4.5, -4], [4.5, -4], [-4.5, 4], [4.5, 4]]) { f.cyl(x, 4, z, 1.4, 8, '#b2bec3', { seg: 16 }); f.cone(x, 9.2, z, 1.7, 2.6, col); } for (let i = 0; i < 5; i++) f.box(-3.6 + i * 1.8, 6.5, 4, 0.9, 1, 0.5, '#b2bec3'); f.box(0, 1.6, 4.05, 2, 3.2, 0.1, '#5a3818'); },
    boot(f, R) { f.box(0, 4, -1.5, 6, 8, 6, '#8d5524', { col: true }); f.box(0, 1.6, 3, 6, 3.2, 6, '#8d5524', { col: true }); f.box(0, 0.3, 1, 6.4, 0.6, 11, '#2d3436'); for (let i = 0; i < 4; i++) f.box(0, 4.5 + i * 0.9, 1.6, 4, 0.12, 0.1, '#ffd32a', { rot: [0, 0, i % 2 ? 0.4 : -0.4] }); f.box(0, 4.8, 1.55, 1.2, 1.2, 0.1, '#9fd3ff', { kind: 'glass' }); f.box(0, 1.2, 6.05, 1.4, 2.4, 0.1, '#5a3818'); f.cyl(1.5, 9, -1.5, 0.5, 2.4, '#636e72'); },
    teapot(f, R, col) { f.sph(0, 4, 0, 10, 8, 10, col, { kind: 'shiny', col: true }); f.cyl(0, 8.4, 0, 1.6, 1.2, col); f.sph(0, 9.2, 0, 1, 1, 1, '#ffd32a'); f.cyl(5.5, 5.5, 0, 0.8, 5, col, { rot: [0, 0, -0.9] }); f.torus(-5, 4.5, 0, 4, col, { rot: [0, 0, Math.PI / 2], sz: 0.6 }); f.box(0, 1.2, 4.6, 1.4, 2.4, 0.2, '#5a3818'); },
    dome(f, R) { f.hemi(0, 0, 0, 11, 9, 11, '#f5f6fa', { kind: 'shiny' }); f.collide(0, 2.5, 0, 8, 5, 8); f.box(0, 1.2, 5.2, 2, 2.6, 2, '#dfe6e9'); f.sph(-2.5, 3.2, 4.1, 1, 1, 0.3, '#9fd3ff', { kind: 'glass' }); },
    stilts(f, R, col) { for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) f.cyl(x, 2.5, z, 0.25, 5, '#8d5524'); f.box(0, 6.5, 0, 8, 3, 8, col, { kind: 'apt', tile: 3, col: true }); f.wedge(0, 9, 0, 8.6, 2, 8.6, '#2d3436'); f.wedge(0, 9, 0, 8.6, 2, 8.6, '#2d3436', { rot: [0, Math.PI, 0] }); for (let y = 0.6; y < 5; y += 0.9) f.box(0, y, 4.6, 1.2, 0.15, 0.4, '#8d5524'); },
    haunted(f, R) { f.box(0, 4, 0, 12, 8, 9, '#4b3a5a', { col: true }); f.wedge(0, 9.4, 0, 12.6, 2.8, 9.6, '#2d1b33'); f.wedge(0, 9.4, 0, 12.6, 2.8, 9.6, '#2d1b33', { rot: [0, Math.PI, 0] }); f.cyl(5.5, 6, 3.5, 1.4, 12, '#4b3a5a', { seg: 6 }); f.cone(5.5, 13.6, 3.5, 2, 3.2, '#2d1b33'); for (let i = 0; i < 4; i++) f.box(-4 + i * 2.6, 5, 4.55, 1.4, 1.8, 0.1, i === 2 ? '#ffe066' : '#1b1530', { kind: i === 2 ? 'glow' : 'plain', rot: [0, 0, i === 1 ? 0.2 : 0] }); f.sph(-4, 6, 4.8, 0.8, 1.2, 0.5, '#f5f6fa', { kind: 'glow' }); }
  };
  K10.HOUSES = HOUSES;
  function yard(B, f, R, x0, z0) {
    // little garden things: fences, mailboxes, gnomes, flamingos, trampolines
    const k = R();
    for (let i = -4; i <= 4; i++) f.box(i * 1.2, 0.5, 8.5, 0.15, 1, 0.12, '#ffffff'); f.box(0, 0.75, 8.5, 10.6, 0.12, 0.08, '#ffffff'); f.box(0, 0.35, 8.5, 10.6, 0.12, 0.08, '#ffffff');
    f.cyl(4.6, 0.6, 9.4, 0.08, 1.2, '#555'); f.box(4.6, 1.3, 9.4, 0.5, 0.4, 0.7, pick(R, ['#e74c3c', '#2d7dff', '#2ecc71']));
    if (k < 0.25) { f.cone(-3, 0.6, 6, 0.3, 0.7, '#e74c3c'); f.sph(-3, 0.3, 6, 0.35, 0.45, 0.35, '#3498db'); f.sph(-3, 0.25, 6.3, 0.15, 0.1, 0.1, '#f5f0e1'); }
    else if (k < 0.5) for (const x of [-3.5, -2.5]) { f.cyl(x, 0.6, 6.5, 0.04, 1.2, '#ff7eb6'); f.sph(x, 1.4, 6.5, 0.5, 0.35, 0.3, '#ff7eb6'); f.cyl(x + 0.2, 1.8, 6.5, 0.05, 0.6, '#ff7eb6', { rot: [0, 0, 0.4] }); }
    else if (k < 0.65) { f.cyl(-3, 0.5, 6, 2, 0.1, '#2d3436', { seg: 16 }); f.torus(-3, 0.55, 6, 4, '#3498db', { rot: [Math.PI / 2, 0, 0], sz: 0.3 }); B.trampolines.push({ at: f.world(-3, 0.6, 6), r: 2 }); }
    else if (k < 0.8) { f.box(-3, 1.2, 6, 0.15, 2.4, 0.15, '#c0392b', { rot: [0, 0, 0.3] }); f.box(-1.2, 1.2, 6, 0.15, 2.4, 0.15, '#c0392b', { rot: [0, 0, -0.3] }); f.box(-2.1, 2.3, 6, 2.4, 0.15, 0.15, '#c0392b'); f.box(-2.1, 0.7, 6, 0.6, 0.08, 0.3, '#2d3436'); }
    else { f.box(3.5, 0.5, 6, 1.2, 1, 1.2, '#2d3436'); f.box(3.5, 1.05, 6, 1.3, 0.1, 1.3, '#636e72'); }
    void x0; void z0;
  }
  K10.yard = yard;
  /* =====================================================================
   * LAYING OUT THE ISLANDS
   * Every place sits on the real ground (hills!), with a stone plinth where the land slopes.
   * ===================================================================== */
  function setPlace(name, p) { const pl = PLACES.find(q => q.name === name); if (pl) { pl.x = +p.x.toFixed(1); pl.z = +p.z.toFixed(1); } }
  /** where the front door of a building is (for deliveries): just in front of it */
  const front = (f, d) => f.world(0, 0, d / 2 + 2.6);
  /* ---------------- what's already taken (buildings, roads), on a 4 m grid ---------------- */
  const OCC = new Set(), ROCC = new Set(), OG = 4, okey = (i, j) => i + ',' + j;
  function claim(x, z, w, d, ry, pad, set) {
    pad = pad === undefined ? 1.5 : pad; const r = Math.hypot(w, d) / 2 + pad + OG, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    for (let i = Math.floor((x - r) / OG); i <= Math.floor((x + r) / OG); i++) for (let j = Math.floor((z - r) / OG); j <= Math.floor((z + r) / OG); j++) {
      const dx = i * OG + OG / 2 - x, dz = j * OG + OG / 2 - z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      if (Math.abs(lx) <= w / 2 + pad + OG / 2 && Math.abs(lz) <= d / 2 + pad + OG / 2) (set || OCC).add(okey(i, j));
    }
  }
  const claimR = (x, z, r) => claim(x, z, r * 2, r * 2, 0, 0);
  const free = (x, z) => { const k = okey(Math.floor(x / OG), Math.floor(z / OG)); return !OCC.has(k) && !ROCC.has(k); };
  const freeB = (x, z) => !OCC.has(okey(Math.floor(x / OG), Math.floor(z / OG)));
  K10.isFree = free;
  /** a building plot: finds the ground, adds a plinth where the hill drops away, claims the space; returns a frame facing ry */
  function plot(B, x, z, w, d, ry, o) {
    o = o || {}; const cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), W = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    let lo = 1e9; for (const [lx, lz] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, d / 2], [0, -d / 2]]) { const [px, pz] = W(lx, lz); lo = Math.min(lo, heightAt(px, pz)); }
    const [fx, fz] = W(0, d / 2 + 2), y = o.y !== undefined ? o.y : Math.max(heightAt(x, z), heightAt(fx, fz)) + (o.lift || 0);
    const f = B.frame(x, y, z, ry || 0);
    if (y - lo > 0.12 && o.plinth !== false) f.box(0, (lo - 1 - y) / 2, 0, w + 0.8, y - lo + 1, d + 0.8, o.plinth || '#d8cdb6', { col: true });
    if (o.claim !== false) claim(x, z, w, d, ry || 0, o.pad);
    return f;
  }
  /** is a footprint clear: on land, not too steep, off the roads, not on another building */
  function plotOk(x, z, w, d, ry, minH) {
    const cs = Math.cos(ry), sn = Math.sin(ry); let lo = 1e9, hi = -1e9;
    for (const [lx, lz] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, d / 2], [0, -d / 2], [w / 2, 0], [-w / 2, 0]]) {
      const px = x + lx * cs + lz * sn, pz = z - lx * sn + lz * cs, n = natural(px, pz);
      if (n < (minH || 1.8) || !freeB(px, pz)) return false;
      const r = nearRoad(px, pz, 12); if (r && r.d < ROAD_W / 2 + 0.8) return false;
      lo = Math.min(lo, n); hi = Math.max(hi, n);
    }
    return hi - lo < 5;
  }
  /** spots for buildings along the roads (facing the road) */
  function lotsAlong(lines, w, d, gap, setback, test) {
    const out = [];
    for (const ln of lines) {
      if (ln.bridge) continue;
      const pts = ln.pts; let along = 0, next = gap * 0.5;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L;
        while (next <= along + L) {
          const s = next - along, px = ax + tx * s, pz = az + tz * s;
          for (const sd of [-1, 1]) {
            const nx = tz * sd, nz = -tx * sd, off = ROAD_W / 2 + setback + d / 2, x = px + nx * off, z = pz + nz * off, ry = Math.atan2(-nx, -nz);
            if (!test || test(x, z)) out.push({ x, z, ry, w, d });
          }
          next += gap;
        }
        along += L;
      }
    }
    return out;
  }
  const BRICK = ['#c8553d', '#e0a43a', '#3d9a9b', '#f2e3c6', '#9b7fd4', '#4f86c6', '#f08a6c', '#7bb661', '#e8735a', '#5aa9c9'];
  /** a chunky town building: brick walls, rows of windows, a cornice, things on the roof */
  function brick(f, B, R, w, d, h, col, name) {
    f.box(0, h / 2, 0, w, h, d, col, { kind: 'apt', tile: 3.2, col: true });
    f.box(0, h + 0.3, 0, w + 0.7, 0.6, d + 0.7, '#f4efe4'); f.box(0, h + 0.9, 0, w - 0.4, 0.7, d - 0.4, col);
    f.box(0, 3.3, d / 2 + 0.05, w + 0.1, 0.4, 0.12, '#f4efe4');
    shopFront(f, w, d, col, B, name, R, pick(R, ['#2a1a40', '#c0392b', '#1e6f5c', '#2b4c7e']));
    roofJunk(f, R, 0, h + 0.6, 0, w, d);
  }
  /* ---------------- Port Bubble: the harbour town ---------------- */
  function buildTown(rt, st, B) {
    const R = B.R;
    const inTown = (x, z) => district(x, z) === 'town';
    // a car park on the west side of town (claimed first so no building lands on it)
    { const cp = plot(B, -128, 197, 34, 18, Math.PI, { plinth: false, pad: 0 }); cp.box(0, 0.05, 0, 34, 0.1, 18, '#55565f'); for (let i = 0; i < 6; i++) cp.box(-15 + i * 6, 0.12, 2, 0.2, 0.03, 9, '#ffffff', { kind: 'glow' }); }
    // the big ones first
    const th = plot(B, -25, 205, 30, 26, Math.PI); SPECIAL.townhall(th, B, R, 30, 26); setPlace('Town Hall', front(th, 26));
    // a plaza with a fountain in front of the town hall... and pigeons
    const hs = plot(B, 50, 157, 24, 24, 0); SPECIAL.hospital(hs, B, R, 24, 24); setPlace('Wobble Hospital', front(hs, 24));
    const fs = plot(B, -120, 246, 24, 18, 0); SPECIAL.firestation(fs, B, R, 24, 18); setPlace('Fire Station', front(fs, 18));
    const sc = plot(B, -30, 155, 30, 20, 0); school(sc, B, R, 30, 20); setPlace('Lollipop School', front(sc, 20)); st.crossing = Object.assign(sc.world(0, 0, 18), { school: true });
    const named = [['bakery', 'Loaf Me Tender Bakery', -100, 198], ['worstbuy', 'Worst Buy', 50, 198], ['sketchy', 'Totally Legit Deals', 130, 242], ['pizza', 'Leaning Tower of Pizza', -30, 242], ['icecream', 'Brain Freeze Ice Cream', 130, 198]];
    const lots = lotsAlong(LINES, 17, 17, 19.5, 3, inTown).filter(l => plotOk(l.x, l.z, l.w, l.d, l.ry, 1.5));
    for (const [kind, name, nx, nz] of named) {
      let best = null, bd = 1e9; for (const l of lots) { if (l.used || !plotOk(l.x, l.z, 17, 17, l.ry, 1.5)) continue; const dd = Math.hypot(l.x - nx, l.z - nz); if (dd < bd) { bd = dd; best = l; } }
      if (!best) continue; best.used = true; const f = plot(B, best.x, best.z, 17, 17, best.ry); SHOPS[kind](f, B, R, 17, 17); setPlace(name, front(f, 17));
    }
    const pool = ['donut', 'burger', 'cafe', 'books', 'barber', 'laundry', 'cheese', 'hats', 'tp', 'thrift', 'florist', 'arcade', 'gym', 'teddy', 'fishbowl', 'bank'].sort(() => R() - 0.5);
    for (const l of lots) {
      if (l.used || !plotOk(l.x, l.z, 17, 17, l.ry, 1.5)) continue; l.used = true;
      const f = plot(B, l.x, l.z, 17, 17, l.ry);
      if (pool.length && R() < 0.4) SHOPS[pool.pop()](f, B, R, 17, 17);
      else brick(f, B, R, 15 + R() * 1.5, 14 + R() * 2, Math.round(7 + R() * 9), pick(R, BRICK), R() < 0.5 ? null : pick(R, ['FLATS', 'OFFICES', 'TO LET', 'DENTIST', 'LAWYERS & SONS', 'NAP CO.']));
    }
    // street furniture: lamps, benches, bins and hydrants along the town pavements
    for (const ln of LINES) { if (ln.bridge) continue; for (let i = 0; i < ln.pts.length - 1; i += 2) { const [ax, az] = ln.pts[i], [bx, bz] = ln.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2; if (!inTown(mx, mz)) continue; for (const sd of [-1, 1]) { const x = mx + tz * sd * (ROAD_W / 2 + 1.2), z = mz - tx * sd * (ROAD_W / 2 + 1.2), ry = Math.atan2(-tz * sd, tx * sd); if (!free(x, z) && R() < 0.3) continue; const k = R(); B.detail('lamp', x, z, 1, ry); if (k < 0.25) B.detail('hydrant', x + tx * 4, z + tz * 4, 1, ry); else if (k < 0.45) B.detail('bin', x + tx * 4, z + tz * 4, 1, ry); else if (k < 0.6) { B.detail('bench', x + tx * 5, z + tz * 5, 1, ry); st.benches.push([x + tx * 5, z + tz * 5, ry]); } } } }
    st.pigeonSpots.push([-25, 225], [60, 232]);
  }
  function school(f, B, R, w, d) {
    f.box(0, 4.5, 0, w, 9, d, '#e9b44c', { kind: 'apt', tile: 3, col: true }); f.box(0, 9.3, 0, w + 0.6, 0.6, d + 0.6, '#f4efe4');
    f.box(0, 12, -2, 5, 5, 5, '#e9b44c'); f.cone(0, 16, -2, 4, 3, '#c0392b', { four: true, rot: [0, Math.PI / 4, 0] }); f.cyl(0, 11.6, 0.55, 1.4, 0.2, '#ffffff', { rot: [Math.PI / 2, 0, 0], seg: 16 });
    f.sign(0, 7.6, d / 2 + 0.1, w * 0.7, 1.8, '🍭 LOLLIPOP SCHOOL', { bg: '#ff5a8a', fg: '#ffffff' }); f.box(0, 1.6, d / 2 + 0.05, 3, 3.2, 0.12, '#5a3818');
    for (let i = 0; i < 4; i++) { f.cyl(-w / 2 - 3, 1.5 + i * 0.01, -6 + i * 4, 0.08, 3, '#e74c3c'); f.sph(-w / 2 - 3, 3.2, -6 + i * 4, 0.9, 0.9, 0.9, ['#ff5a8a', '#ffd166', '#74b9ff', '#7bd389'][i], { kind: 'shiny' }); }
  }
  /* ---------------- the Bubble Post depot (where you start) ---------------- */
  function buildDepot(rt, st, B) {
    const R = B.R, f = plot(B, -205, 140, 46, 30, 0, { pad: 2 });
    f.box(0, 6.5, 0, 46, 13, 30, '#f6f2ea', { kind: 'apt', tile: 4.5, col: true });
    f.hemi(0, 13, 0, 47, 7, 31, '#25b5a5', { kind: 'shiny' }); f.box(0, 13.1, 0, 47, 0.4, 31, '#1d9688');
    for (let i = -1; i <= 1; i++) { f.box(i * 14, 4.2, 15.06, 10, 8.4, 0.2, '#ffd166'); for (let k = 0; k < 8; k++) f.box(i * 14, 0.6 + k * 1, 15.18, 10, 0.08, 0.05, '#e0a43a'); }
    f.sign(0, 10.7, 15.2, 30, 3.4, '📮 BUBBLE POST', { bg: '#25b5a5', fg: '#ffffff' }); f.sign(0, 8.8, 15.25, 18, 1.1, 'WE DELIVER… EVENTUALLY', { bg: '#ffffff', fg: '#25b5a5', border: false });
    f.box(0, 0.55, 18.5, 46, 1.1, 7, '#b8b2a7', { col: true }); for (let i = 0; i < 9; i++) f.box(-20 + i * 5, 1.12, 21.95, 2.2, 0.04, 0.12, '#ffd166');
    // the parcel lockers (bright yellow, lots of little doors)
    const lk = B.frame(f.world(27, 0, 8).x, f.y0, f.world(27, 0, 8).z, -Math.PI / 2); lk.box(0, 2, 0, 9, 4, 1.4, '#ffd166', { col: true });
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { lk.box(-3.75 + i * 1.5, 0.6 + k * 0.95, 0.72, 1.3, 0.8, 0.05, (i + k) % 3 ? '#f6c33f' : '#ffe08a'); lk.box(-3.3 + i * 1.5, 0.6 + k * 0.95, 0.76, 0.12, 0.12, 0.05, '#2d3436'); }
    lk.sign(0, 4.6, 0.6, 7, 1, 'PARCEL LOCKERS', { bg: '#2d3436', fg: '#ffd166' });
    // piles of packages, pallets and a trolley
    for (let i = 0; i < 26; i++) { const c = pick(R, ['#d9a066', '#c8a27a', '#e1a95f', '#b98a58']), s = 0.6 + R() * 0.7; f.box(-16 + (R() - 0.5) * 8, 1.1 + s / 2 + Math.floor(i / 9) * 0.7, 18 + (R() - 0.5) * 3, s, s * 0.8, s, c, { rot: [0, R(), 0] }); }
    for (let i = 0; i < 3; i++) { f.box(14 + i * 3, 1.25, 19, 2.4, 0.3, 2.4, '#b98a58'); for (let k = 0; k < 4; k++) f.box(13.4 + i * 3 + (k % 2) * 1.2, 1.85 + Math.floor(k / 2) * 0.9, 19 + (k % 2 ? 0.5 : -0.5), 1.1, 0.9, 1.1, '#d9a066'); }
    // flag pole, a helipad and the van car park
    f.cyl(-26, 8, 20, 0.15, 16, '#dfe6e9'); f.box(-24.6, 14.6, 20, 2.8, 1.6, 0.05, '#25b5a5');
    for (let i = 0; i < 6; i++) B.add('box', 'glow', '#ffffff', f.world(-15 + i * 6, 0, 30).x, f.y0 + 0.08, f.world(-15 + i * 6, 0, 30).z, 0.2, 0.03, 6);
    const hp = f.world(-36, 0, -6); helipad(B, st, hp.x, hp.z);
    claim(-205, 172, 52, 30, 0, 0); // the yard and the car park stay clear
    setPlace('Bubble Post Depot', f.world(0, 0, 25));
    st.depot = f.world(0, 0, 25); st.depotFrame = f;
    // the SUPER FAST CAR's parking spot (a big glowing sign so nobody misses it)
    const sp = K10.SPOTS.superfast, sf = B.frame(sp[0], heightAt(sp[0], sp[1]), sp[1], 0);
    sf.box(0, 0.06, 0, 4.4, 0.05, 7, '#ffd32a', { kind: 'glow' }); sf.box(0, 0.08, 0, 3.6, 0.05, 6.2, '#2d3436');
    for (const x of [-3.4, 3.4]) sf.cyl(x, 2.6, -4.2, 0.12, 5.2, '#2d3436');
    sf.sign(0, 5.6, -4.2, 8, 1.9, '⚡ SUPER FAST CAR ⚡', { bg: '#ff2d55', fg: '#ffffff', glow: true }); sf.sign(0, 5.6, -4.26, 8, 1.9, '⚡ SUPER FAST CAR ⚡', { bg: '#ff2d55', fg: '#ffffff', glow: true, ry: Math.PI });
    claim(sp[0], sp[1], 5, 8, 0, 0);
  }
  function helipad(B, st, x, z) { const y = heightAt(x, z), f = B.frame(x, y, z, 0); f.cyl(0, 0.1, 0, 7, 0.25, '#4a4a58', { seg: 16, col: true }); f.cyl(0, 0.24, 0, 6.2, 0.04, '#ffd166', { seg: 16, kind: 'glow' }); f.cyl(0, 0.25, 0, 5.7, 0.05, '#4a4a58', { seg: 16 }); for (const x2 of [-1.6, 1.6]) f.box(x2, 0.3, 0, 0.7, 0.04, 4.6, '#ffffff', { kind: 'glow' }); f.box(0, 0.3, 0, 2.6, 0.04, 0.7, '#ffffff', { kind: 'glow' }); st.heliPads.push(new (T().Vector3)(x, y, z)); claimR(x, z, 7); }
  /* ---------------- the harbour: quay, piers, fish market, cranes, a funfair pier ---------------- */
  function buildHarbour(rt, st, B) {
    const R = B.R;
    const hm = plot(B, 128, 284, 12, 10, Math.PI); hm.box(0, 3, 0, 12, 6, 10, '#f2e3c6', { kind: 'apt', tile: 3, col: true }); hm.box(3, 8, -2, 4, 4, 4, '#f2e3c6', { col: true }); hm.cone(3, 11.2, -2, 3.2, 2.4, '#2b4c7e', { four: true, rot: [0, Math.PI / 4, 0] }); hm.sign(0, 4.8, 5.1, 9, 1.4, '⚓ HARBOUR MASTER', { bg: '#2b4c7e', fg: '#ffffff' }); setPlace('Harbour Master', front(hm, 10));
    const fm = plot(B, 205, 272, 20, 12, 0); fm.box(0, 3.5, 0, 20, 7, 12, '#00b5c8', { col: true }); fm.sph(0, 9.5, 0, 15, 4.5, 4.5, '#ff9f43', { kind: 'shiny' }); fm.cone(-9, 9.5, 0, 2.6, 4.4, '#ff9f43', { rot: [0, 0, Math.PI / 2] }); fm.sph(5.5, 10.4, 2.1, 0.9, 0.9, 0.4, '#ffffff'); fm.sph(5.7, 10.4, 2.3, 0.45, 0.45, 0.3, '#111'); fm.sign(0, 5, 6.06, 14, 1.8, '🐟 FISHY WHARF', { bg: '#0984e3', fg: '#ffffff' }); awning(fm, 0, 3.4, 6.8, 18, '#ffffff', '#0984e3'); setPlace('Fishy Wharf', front(fm, 12));
    // the stone quay along the bay and wooden piers sticking out
    for (let x = 96; x <= 246; x += 6) { const z = qz(x); if (z === null) continue; B.add('box', 'plain', '#b9b2a3', x, 0.4, z, 6.2, 2.4, 4, null); B.collide(x, 0.4, z, 6.2, 2.4, 4); if (x % 12 === 0) B.detail('bollard', x, z - 1.2, 1, 0, 1.6); }
    for (const [px, len] of [[140, 46], [188, 54]]) { const z0 = qz(px); if (z0 === null) continue; const pf = B.frame(px, 1.3, z0 + len / 2 + 1.5, 0); pf.box(0, 0, 0, 5, 0.4, len, '#c8a27a', { col: true }); for (let i = 0; i < len / 6; i++) for (const sx of [-2.3, 2.3]) pf.cyl(sx, -3.5, -len / 2 + 3 + i * 6, 0.3, 7.6, '#7a5230'); for (let i = 0; i < 4; i++) pf.box(sx2(i) * 2.4, 0.6, -len / 2 + 8 + i * 11, 0.4, 0.8, 0.4, '#2d3436'); st.piers.push({ x: px, z0, z1: z0 + len + 1.5, y: 1.5 }); }
    function sx2(i) { return i % 2 ? 1 : -1; }
    // a big harbour crane
    { const cx = 236, cz = (qz(236) || 300) - 6, f = B.frame(cx, 1.6, cz, 0); for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) f.box(x, 9, z, 0.9, 18, 0.9, '#f39c12', { col: true }); f.box(0, 18.5, 0, 9, 1.4, 7, '#f39c12'); f.box(0, 20, 9, 2, 1.4, 30, '#f39c12'); f.box(0, 21.5, -3, 3, 2.4, 3, '#2d3436'); st.cranes.push({ x: cx, z: cz + 14, y: 21.2 }); }
    // containers on the quay
    for (let i = 0; i < 10; i++) { const x = 160 + (i % 5) * 7, z = (qz(160 + (i % 5) * 7) || 300) - 9 - Math.floor(i / 5) * 3, lv = i % 3 === 0 ? 1 : 0, f = B.frame(x, heightAt(x, z), z, 0); f.box(0, 1.35, 0, 6.2, 2.7, 2.7, pick(R, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e67e22']), { col: true }); if (lv) f.box(0, 4.05, 0, 6.2, 2.7, 2.7, pick(R, ['#9b59b6', '#1abc9c']), { col: true }); claim(x, z, 6.2, 2.7, 0, 0.5); }
    // the funfair pier with the Ferris wheel and stalls
    const fp = st.funPier = { x0: 255, z0: 268, x1: 300, z1: 345, y: 2.3 }, ang = Math.atan2(fp.x1 - fp.x0, fp.z1 - fp.z0), plen = Math.hypot(fp.x1 - fp.x0, fp.z1 - fp.z0);
    const pf = B.frame((fp.x0 + fp.x1) / 2, fp.y, (fp.z0 + fp.z1) / 2, ang); pf.box(0, -0.2, 0, 14, 0.5, plen, '#d2a679', { col: true });
    for (let i = 0; i < plen / 7; i++) for (const sx of [-6.2, 6.2]) pf.cyl(sx, -4.5, -plen / 2 + 3 + i * 7, 0.35, 8.6, '#7a5230');
    for (const sx of [-6.8, 6.8]) { pf.box(sx, 0.6, 0, 0.15, 1, plen, '#ffffff'); for (let i = 0; i < plen / 8; i++) pf.sph(sx, 1.4, -plen / 2 + 4 + i * 8, 0.35, 0.35, 0.35, pick(R, ['#ffd166', '#ff5a8a', '#74b9ff']), { kind: 'glow' }); }
    pf.sign(0, 5.2, -plen / 2 + 1, 12, 2, '🎡 FUN PIER', { bg: '#ff5a8a', fg: '#ffffff' }); for (const sx of [-5.8, 5.8]) pf.cyl(sx, 2.6, -plen / 2 + 1, 0.2, 5.2, '#ff5a8a');
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? 4.2 : -4.2, sz = -plen / 2 + 10 + i * 8, s2 = B.frame(pf.world(sx, 0, sz).x, fp.y, pf.world(sx, 0, sz).z, ang + (i % 2 ? -Math.PI / 2 : Math.PI / 2)); s2.box(0, 1, 0, 4.4, 2, 2.6, pick(R, PASTEL)); s2.box(0, 2.9, 0, 5, 0.3, 3.2, pick(R, ['#ff5a8a', '#74b9ff', '#ffd166'])); s2.sign(0, 3.8, 0, 4.4, 0.9, pick(R, ['CANDY FLOSS', 'HOT DOGS', 'DUCK FISHING', 'RING TOSS', 'LEMONADE', 'FRIED PICKLES']), { bg: '#ffffff', fg: '#e84393' }); }
    const fw = pf.world(0, 0, plen / 2 - 12); st.rides.push({ type: 'ferris', x: fw.x, z: fw.z, r: 16, y: fp.y, ry: ang + Math.PI / 2 });
    setPlace('Ferris Wheel Pier', pf.world(0, 0, -plen / 2 - 3));
    st.lighthouses.push(pf.world(0, 9.5, plen / 2 - 1)); pf.cyl(0, 4, plen / 2 - 1, 1.1, 8, '#ffffff', { seg: 16 }); pf.cyl(0, 8.8, plen / 2 - 1, 0.9, 1.6, '#ffe066', { kind: 'glow' }); pf.cone(0, 10.1, plen / 2 - 1, 1.2, 1.2, '#e74c3c');
    claim((fp.x0 + fp.x1) / 2, (fp.z0 + fp.z1) / 2, 15, plen, ang, 0);
  }
  /** where the harbour quay edge is at a given x (the land's edge round the bay) */
  function qz(x) { for (let z = 250; z < 360; z += 1) if (natural(x, z) < 0.3) return z - 2; return null; }
  /* ---------------- West Point: the lighthouse and the beach huts ---------------- */
  function buildWest(rt, st, B) {
    const R = B.R, lh = plot(B, -380, 145, 9, 9, Math.PI / 2, { pad: 3 });
    for (let i = 0; i < 6; i++) lh.cyl(0, 2.5 + i * 4.6, 0, 3.6 - i * 0.32, 4.6, i % 2 ? '#ffffff' : '#e8323c', { seg: 16, col: i === 0 }); lh.collide(0, 14, 0, 5, 28, 5);
    lh.cyl(0, 29.4, 0, 2.4, 0.5, '#2d3436', { seg: 16 }); lh.cyl(0, 31, 0, 1.8, 3, '#ffe066', { kind: 'glow' }); lh.cone(0, 33.6, 0, 2.5, 2.4, '#e8323c'); lh.box(0, 1.6, 3.7, 1.6, 3.2, 0.3, '#5a3818');
    st.lighthouses.push(lh.world(0, 31, 0)); setPlace('The Lighthouse', front(lh, 9));
    const kp = plot(B, -362, 132, 8, 6, Math.PI / 2); HOUSES.cottage(kp, R, '#f2e3c6');
    // a row of beach huts facing the sea
    const hx = -318, hz = 222, ry = Math.atan2(-1, 0.6);
    for (let i = 0; i < 6; i++) { const x = hx + i * 5.2 * 0.5, z = hz + i * 5.2 * 0.86, y = heightAt(x, z); if (y < 0.4) continue; const f = B.frame(x, y + 0.2, z, ry); f.box(0, 1.6, 0, 3.4, 3.2, 3, pick(R, ['#ff7675', '#74b9ff', '#ffeaa7', '#55efc4', '#fd79a8', '#a29bfe']), { col: true }); f.wedge(0, 3.9, 0, 3.8, 1.4, 3.4, '#ffffff'); f.box(0, 1.3, 1.52, 1.2, 2.4, 0.08, '#ffffff'); for (const x2 of [-1.4, 1.4]) f.cyl(x2, -0.4, 1.2, 0.12, 1.4, '#7a5230'); claim(x, z, 3.6, 3.2, ry, 0.5); }
    setPlace('Sunny Beach Huts', { x: hx + 5, z: hz + 4 });
  }
  function plane(f, x, y, z, s, col, ry) { const P = (k, ...a) => f[k](...a); P('cyl', x, y, z, 1.8 * s, 22 * s, col, { rot: [Math.PI / 2, ry || 0, 0], seg: 16 }); P('sph', x, y, z + 11 * s, 3.6 * s, 3.6 * s, 4 * s, col); P('box', x, y, z - 1 * s, 26 * s, 0.4 * s, 5 * s, col); P('box', x, y + 2.6 * s, z - 10 * s, 0.4 * s, 5 * s, 3 * s, col); P('box', x, y + 0.4 * s, z - 10 * s, 9 * s, 0.3 * s, 2.4 * s, col); for (const sx of [-6, 6]) P('cyl', x + sx * s, y - 1.2 * s, z, 1 * s, 3 * s, '#636e72', { rot: [Math.PI / 2, 0, 0] }); P('box', x, y + 0.8 * s, z + 13 * s, 2.4 * s, 0.8 * s, 0.1 * s, '#9fd3ff'); }
  K10.planeShape = plane;
  /* ---------------- the airfield ---------------- */
  function buildAirfield(rt, st, B) {
    const R = B.R, rx = -330, z0 = -205, z1 = 150, ry0 = 9;
    B.add('box', 'plain', '#55565f', rx, ry0 + 0.1, (z0 + z1) / 2, 26, 0.2, z1 - z0);
    for (let z = z0 + 30; z < z1 - 30; z += 20) B.add('box', 'glow', '#ffffff', rx, ry0 + 0.22, z, 0.7, 0.03, 10);
    for (const zz of [z0 + 8, z1 - 8]) for (let i = 0; i < 6; i++) B.add('box', 'glow', '#ffffff', rx - 10 + i * 4, ry0 + 0.22, zz, 1.4, 0.03, 9);
    for (let z = z0; z <= z1; z += 15) for (const sx of [-13.5, 13.5]) B.detail('runlight', rx + sx, z, 1, 0, ry0);
    claim(rx, (z0 + z1) / 2, 26, z1 - z0, 0, 1);
    B.add('box', 'plain', '#5f606a', -300, ry0 + 0.1, -40, 40, 0.2, 14); claim(-300, -40, 40, 14, 0, 0);
    // hangars (big round roofs) and the control tower
    for (const [z, n] of [[-12, '9'], [24, '10']]) { const h = plot(B, -268, z, 24, 30, -Math.PI / 2, { y: ry0 }); h.box(0, 4, 0, 24, 8, 30, '#c9ced6', { col: true }); h.hemi(0, 8, 0, 24.4, 6, 30.4, '#9aa3ae', { kind: 'shiny' }); h.box(0, 4, 15.05, 18, 7.6, 0.2, '#6b7480'); h.sign(0, 9.4, 15.3, 7, 3, n, { bg: '#ffd166', fg: '#2d3436' }); if (n === '9') setPlace('Hangar 9', front(h, 30)); }
    const ct = plot(B, -272, -62, 8, 8, -Math.PI / 2, { y: ry0 }); ct.box(0, 2.5, 0, 10, 5, 8, '#f2e3c6', { col: true }); ct.cyl(0, 12, 0, 2.2, 14, '#f2e3c6', { seg: 16, col: true }); ct.cyl(0, 20.5, 0, 4.6, 3.6, '#9fd3ff', { seg: 16, kind: 'glass' }); ct.cyl(0, 22.6, 0, 5, 0.6, '#2d3436', { seg: 16 }); ct.cyl(0, 24.5, 0, 0.15, 3.4, '#dfe6e9'); ct.sph(0, 26.3, 0, 0.5, 0.5, 0.5, '#e74c3c', { kind: 'glow' }); ct.sign(0, 4, 4.06, 8, 1.4, 'AIRFIELD', { bg: '#2d3436', fg: '#ffffff' }); setPlace('Airfield Tower', front(ct, 8)); st.radars.push(ct.world(0, 26, 0));
    const ws = B.frame(-305, ry0, -150, 0); ws.cyl(0, 3, 0, 0.12, 6, '#dfe6e9'); ws.cone(0.2, 5.6, 1.5, 0.6, 3, '#ff7a1a', { rot: [Math.PI / 2, 0, 0] });
    helipad(B, st, -284, -112);
    st.runway = { x: rx, z0: z0 + 10, z1: z1 - 10, y: ry0 };
    void R;
  }
  /* ---------------- the stadium with the bumper car arena ---------------- */
  function buildStadium(rt, st, B) {
    const cx = 190, cz = 88, y = 4, R = B.R;
    for (let tier = 0; tier < 5; tier++) { const r = 34 + tier * 2.6; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; if (Math.abs(Math.sin(a) + 1) < 0.25) continue; const x = cx + Math.cos(a) * r * 1.25, z = cz + Math.sin(a) * r * 0.9; B.add('box', 'plain', tier % 2 ? '#5aa9c9' : '#f4efe4', x, y + 0.8 + tier * 1.5, z, 7.6, 1.5 + tier * 0.02, 2.6, [0, -a + Math.PI / 2, 0]); if (tier === 4) B.collide(x, y + 4, z, 7.6, 8, 2.6, -a + Math.PI / 2); } }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, f = B.frame(cx + Math.cos(a) * 54, y, cz + Math.sin(a) * 44, 0); f.cyl(0, 10, 0, 0.4, 20, '#dfe6e9'); f.box(0, 20.5, 0, 4, 2, 0.6, '#2d3436'); f.box(0, 20.5, 0.35, 3.6, 1.6, 0.1, '#fffbe0', { kind: 'glow' }); }
    st.bumper = { x: cx, z: cz, w: 44, d: 30, y }; const bf = B.frame(cx, y, cz, 0); bf.box(0, 0.1, 0, 44, 0.2, 30, '#5b5d68'); for (const [x, z, w, d] of [[0, -15, 44, 1], [0, 15, 44, 1], [-22, 0, 1, 30], [22, 0, 1, 30]]) bf.box(x, 0.6, z, w, 1.2, d, '#ffd166', { col: true }); for (let i = 0; i < 10; i++) bf.cyl(-20 + i * 4.4, 4, -15.5, 0.2, 8, '#dfe6e9'); bf.box(0, 8, 0, 46, 0.5, 32, '#ff5a8a'); bf.sign(0, 9.4, -16.1, 20, 2, 'BUMPER CARS', { bg: '#ff5a8a', fg: '#ffffff', ry: Math.PI });
    const sg = B.frame(cx, y, cz - 46, Math.PI); sg.box(0, 6, 0, 22, 2.6, 0.8, '#2b4c7e'); for (const x of [-10, 10]) sg.cyl(x, 2.5, 0, 0.4, 5, '#2b4c7e'); sg.sign(0, 6, 0.45, 20, 2.2, '🏟️ BUMPER ARENA', { bg: '#2b4c7e', fg: '#ffd166' });
    setPlace('Bumper Arena', { x: cx, z: cz - 42 });
    claim(cx, cz, 96, 76, 0, 0);
    void R;
  }
  /* ---------------- the farm: barn, silo, pens, fields, windmills ---------------- */
  function buildFarm(rt, st, B) {
    const R = B.R;
    const bn = plot(B, -150, -218, 20, 14, Math.atan2(10, 18)); bn.box(0, 4, 0, 20, 8, 14, '#c0392b', { col: true }); bn.wedge(0, 10, 0, 20.6, 4, 7.4, '#5a3818', { rot: [0, 0, 0] }); bn.wedge(0, 10, 0, 20.6, 4, 7.4, '#5a3818', { rot: [0, Math.PI, 0] });
    for (const x of [-4, 4]) bn.box(x, 3, 7.05, 3.6, 6, 0.1, '#ffffff'); bn.box(0, 3, 7.06, 0.3, 6, 0.1, '#ffffff'); bn.sign(0, 8.6, 7.2, 8, 1.4, 'MOO FARM', { bg: '#ffffff', fg: '#c0392b' }); setPlace('Moo Farm', front(bn, 14));
    const sl = bn.world(-14, 0, -2); B.add('cyl16', 'plain', '#dfe6e9', sl.x, bn.y0 + 7, sl.z, 6, 14, 6); B.add('hemi', 'shiny', '#b2bec3', sl.x, bn.y0 + 14, sl.z, 6.2, 3, 6.2); B.collide(sl.x, bn.y0 + 7, sl.z, 5, 14, 5); claimR(sl.x, sl.z, 4);
    const fh = plot(B, -112, -186, 10, 9, Math.atan2(-1, 0.4)); HOUSES.cottage(fh, R, '#f2e3c6');
    // animal pens with wooden fences
    const pens = [[-104, -232, 15, 11, ['cow', 'cow', 'cow']], [-176, -190, 9, 7, ['pig', 'pig', 'pig']], [-122, -258, 11, 8, ['sheep', 'sheep', 'sheep', 'sheep']], [-172, -244, 7, 6, ['chicken', 'chicken', 'chicken', 'chicken', 'chicken']]];
    for (const [x, z, rx, rz, kinds] of pens) { const y = heightAt(x, z); fence(B, x, z, rx, rz, y); st.pens.push({ x, z, rx, rz, kinds }); claim(x, z, rx * 2, rz * 2, 0, 0.5); }
    // crops in rows, hay bales, a scarecrow
    for (let i = 0; i < 16; i++) for (let k = 0; k < 22; k++) { const x = -78 + i * 2.6, z = -262 + k * 2.4; if (natural(x, z) < 2 || !free(x, z)) continue; B.detail('crop', x, z, 0.9 + R() * 0.3, R() * 6); }
    for (let i = 0; i < 10; i++) { const x = -140 + R() * 40, z = -170 - R() * 30; if (free(x, z) && natural(x, z) > 2) st.hay.push([x, z]); }
    const sc = B.frame(-62, heightAt(-62, -238), -238, 0.5); sc.cyl(0, 1.5, 0, 0.1, 3, '#7a5230'); sc.box(0, 2.4, 0, 2.4, 0.12, 0.12, '#7a5230'); sc.sph(0, 3.3, 0, 0.7, 0.7, 0.7, '#f6d365'); sc.cone(0, 3.9, 0, 0.8, 0.6, '#c8a27a'); sc.box(0, 2.3, 0, 1, 1.1, 0.5, '#4f86c6');
    // windmills on Windmill Hill
    for (const [x, z] of [[-110, -262], [-86, -284]]) { const y = heightAt(x, z), f = B.frame(x, y, z, 0.6); f.cyl(0, 6, 0, 2.6, 12, '#f2e3c6', { seg: 6, col: true }); f.cone(0, 13.5, 0, 3, 3, '#8d5524', { seg: 6 }); f.box(0, 1.4, 2.4, 1.4, 2.8, 0.2, '#5a3818'); st.windmills.push(f.world(0, 12, 3.2)); claimR(x, z, 4); }
    setPlace('Windmill Hill', { x: -112, z: -255 });
  }
  function fence(B, x, z, rx, rz, y) {
    const post = (px, pz) => B.add('box', 'wood', '#a0652d', px, heightAt(px, pz) + 0.6, pz, 0.2, 1.2, 0.2);
    for (let a = -rx; a <= rx; a += 2) for (const sz of [-rz, rz]) post(x + a, z + sz);
    for (let a = -rz; a <= rz; a += 2) for (const sx of [-rx, rx]) post(x + sx, z + a);
    for (const sz of [-rz, rz]) { B.add('box', 'wood', '#b9783a', x, y + 0.9, z + sz, rx * 2, 0.12, 0.1); B.add('box', 'wood', '#b9783a', x, y + 0.45, z + sz, rx * 2, 0.12, 0.1); B.collide(x, y + 0.6, z + sz, rx * 2, 1.2, 0.2); }
    for (const sx of [-rx, rx]) { B.add('box', 'wood', '#b9783a', x + sx, y + 0.9, z, 0.1, 0.12, rz * 2); B.add('box', 'wood', '#b9783a', x + sx, y + 0.45, z, 0.1, 0.12, rz * 2); B.collide(x + sx, y + 0.6, z, 0.2, 1.2, rz * 2); }
  }
  /* ---------------- the factory and the Mega Bomb Bunker ---------------- */
  function buildFactory(rt, st, B) {
    const R = B.R, gw = plot(B, 218, -196, 46, 30, Math.PI / 2 - 0.2, { pad: 2 });
    gw.box(0, 7, 0, 46, 14, 30, '#a4b0be', { kind: 'win', tile: 5, col: true }); for (let i = 0; i < 5; i++) gw.wedge(-18.4 + i * 9.2, 15.6, 0, 9.2, 3.2, 30, '#7f8c8d', { rot: [0, Math.PI / 2, 0] });
    for (const [x, z] of [[-14, -8], [-4, -9], [12, -10]]) { gw.cyl(x, 20, z, 1.9, 14, '#c0392b', { col: true }); gw.cyl(x, 26.6, z, 2, 1.4, '#ffffff'); st.smoke.push(gw.world(x, 28, z)); }
    gw.sign(0, 11, 15.1, 26, 3, '⚙️ GIZMO FACTORY', { bg: '#2d3436', fg: '#ffd166' }); gw.box(0, 3.5, 15.05, 12, 7, 0.2, '#636e72'); setPlace('Gizmo Factory', front(gw, 30));
    for (let i = 0; i < 3; i++) gw.cyl(23.5, 8, -8 + i * 8, 3, 0.6, '#7f8c8d', { rot: [0, 0, Math.PI / 2], seg: 6 });
    st.gears.push({ at: gw.world(23.9, 8, -8), r: 3, axis: 'x' }, { at: gw.world(23.9, 8, 0), r: 3, axis: 'x', rev: true }, { at: gw.world(23.9, 8, 8), r: 3, axis: 'x' });
    // a conveyor belt out of the factory into the Squasher 3000
    const a = gw.world(-20, 1, 19), b = gw.world(14, 1, 19); st.conveyor = { a, b, w: 3, y: gw.y0 }; const cm = a.clone().lerp(b, 0.5), cl = a.distanceTo(b), cry = Math.atan2(b.x - a.x, b.z - a.z);
    B.add('box', 'plain', '#2d3436', cm.x, gw.y0 + 0.6, cm.z, 3.2, 1.2, cl + 2, [0, cry, 0]); B.collide(cm.x, gw.y0 + 0.6, cm.z, 3.2, 1.2, cl + 2, cry);
    st.crusher = gw.world(18, 0, 19); st.crusher.y = gw.y0; const cr = B.frame(st.crusher.x, gw.y0, st.crusher.z, gw.ry); for (const x of [-3, 3]) cr.box(x, 5, 0, 0.8, 10, 0.8, '#f39c12'); cr.box(0, 10, 0, 7, 1, 2, '#f39c12'); cr.sign(0, 11.2, 0, 5, 0.8, 'SQUASHER 3000', { bg: '#2d3436', fg: '#f39c12' });
    for (let i = 0; i < 14; i++) { const p = gw.world(-22 + R() * 10, 0, 24 + R() * 6); B.detail('barrel', p.x, p.z, 1, R() * 6); }
    // the Mega Bomb Bunker
    const mb = plot(B, 304, -92, 22, 16, -Math.PI / 2 - 0.3); mb.box(0, 3, 0, 22, 6, 16, '#7f8c8d', { col: true }); mb.hemi(0, 6, 0, 22, 3, 16, '#6c7a7d'); for (let i = 0; i < 11; i++) mb.box(-10 + i * 2, 6.2, 8.05, 1, 0.4, 0.1, i % 2 ? '#111' : '#ffd32a');
    mb.sign(0, 4.4, 8.1, 16, 2.4, 'MEGA BOMB BUNKER\nDO NOT LET DOGS IN', { bg: '#ffd32a', fg: '#111' });
    const bp = mb.world(0, 0, 15); st.bombs.push({ x: bp.x, z: bp.z, y: heightAt(bp.x, bp.z), name: 'Mega Bomb Bunker' }); setPlace('Mega Bomb Bunker', mb.world(-6, 0, 12)); claimR(bp.x, bp.z, 5);
  }
  /* ---------------- Mount Wobble: the summit, a cable car up from the park ---------------- */
  function buildMountain(rt, st, B) {
    const R = B.R, sx = 40, sz = -150, sy = heightAt(sx, sz);
    const f = B.frame(sx, sy, sz, 0.4); f.cyl(0, 4, 0, 0.15, 8, '#dfe6e9'); f.box(1.4, 7.2, 0, 2.6, 1.6, 0.05, '#ff5a8a'); f.box(-6, 1.6, 4, 6, 3.2, 4, '#c8a27a', { col: true }); f.wedge(-6, 3.8, 4, 6.6, 1.2, 4.6, '#c0392b'); f.sign(-6, 2.4, 6.05, 5, 0.9, 'SUMMIT SNACKS', { bg: '#ffffff', fg: '#c0392b' });
    f.cyl(4, 0.9, 3, 0.08, 1.8, '#2d3436'); f.cyl(4, 1.9, 3.3, 0.18, 0.9, '#2d3436', { rot: [1.2, 0, 0] });
    B.detail('bench', sx + 3, sz - 5, 1, 2.6);
    setPlace('Mount Wobble Summit', f.world(0, 0, 6)); claimR(sx, sz, 9);
    // grey boulders on the upper slopes
    for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, r = 20 + R() * 110, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; if (natural(x, z) < 25 || !free(x, z)) continue; B.detail(R() < 0.3 ? 'rock2' : 'rock', x, z, 0.8 + R() * 1.8, R() * 6); }
    // the cable car: from Picnic Park to the summit
    const ax = -70, az = -2, ay = heightAt(ax, az), bx = sx - 8, bz = sz + 12, by = heightAt(bx, bz);
    for (const [x, z, y, s] of [[ax, az, ay, 1], [bx, bz, by, -1]]) { const t = B.frame(x, y, z, Math.atan2(bx - ax, bz - az)); for (const lx of [-2.5, 2.5]) t.box(lx, 6, 0, 0.8, 12, 0.8, '#7f8c8d', { col: true }); t.box(0, 12.2, 0, 6.6, 1.2, 3, '#e74c3c'); t.box(0, 0.4, 0, 8, 0.8, 6, '#b2bec3', { col: true }); t.wedge(0, 13.4, 0, 7, 1.4, 3.4, '#c0392b'); void s; claimR(x, z, 6); }
    st.cable = { a: new (T().Vector3)(ax, ay + 12.6, az), b: new (T().Vector3)(bx, by + 12.6, bz) };
    const ca = st.cable.a, cb = st.cable.b, mid = ca.clone().lerp(cb, 0.5), len = ca.distanceTo(cb);
    for (const off of [-0.6, 0.6]) { const dx = cb.x - ca.x, dz = cb.z - ca.z, l2 = Math.hypot(dx, dz), nx = dz / l2 * off, nz = -dx / l2 * off; B.add('cyl', 'plain', '#2d3436', mid.x + nx, mid.y, mid.z + nz, 0.08, len, 0.08, [Math.atan2(l2, cb.y - ca.y), Math.atan2(dx, dz), 0]); }
  }
  /* ---------------- Picnic Park with the duck pond and a playground ---------------- */
  function buildPark(rt, st, B) {
    const R = B.R;
    st.lake = { x: -60, z: 70 };
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3, x = -95 + Math.cos(a) * 18, z = 38 + Math.sin(a) * 14; if (!free(x, z) || natural(x, z) < 2) continue; const f = B.frame(x, heightAt(x, z), z, -a); f.box(0, 0.75, 0, 2.6, 0.12, 1.2, '#b9783a'); for (const sz of [-1, 1]) f.box(0, 0.45, sz * 1, 2.6, 0.1, 0.4, '#b9783a'); f.box(0, 0.78, 0, 2.62, 0.02, 1.22, i % 2 ? '#e74c3c' : '#ffffff'); f.collide(0, 0.5, 0, 2.6, 1, 2.4); claimR(x, z, 2); }
    const pp = B.frame(-95, heightAt(-95, 38), 38, 0); pp.cyl(0, 0.5, 0, 0.7, 1, '#636e72'); pp.box(0, 1.05, 0, 1.6, 0.1, 1, '#2d3436'); st.fires.push(pp.world(0, 1.2, 0));
    setPlace('Picnic Park', { x: -95, z: 52 });
    // the playground: slide, swings, roundabout, a trampoline
    const pg = plot(B, -120, 70, 18, 14, 0.3, { plinth: false }); pg.box(0, 0.05, 0, 18, 0.1, 14, '#f6d6a8');
    pg.box(-5, 1.6, -3, 2, 3.2, 2, '#74b9ff', { col: true }); pg.wedge(-5, 1.6, 1, 1.6, 3.2, 5, '#ffd166', { col: true, rot: [0, Math.PI, 0] });
    for (const x of [2, 6]) pg.cyl(x, 1.6, -4, 0.1, 3.2, '#e74c3c'); pg.box(4, 3.2, -4, 4.4, 0.15, 0.15, '#e74c3c'); for (const x of [3, 5]) { pg.cyl(x, 2.2, -4, 0.02, 2, '#555'); pg.box(x, 1.1, -4, 0.8, 0.08, 0.4, '#2d3436'); }
    pg.cyl(4, 0.2, 3, 2, 0.3, '#ff5a8a', { seg: 16 }); pg.cyl(-1, 0.4, 4, 1.8, 0.1, '#2d3436', { seg: 16 }); pg.torus(-1, 0.45, 4, 3.6, '#3498db', { rot: [Math.PI / 2, 0, 0], sz: 0.3 }); B.trampolines.push({ at: pg.world(-1, 0.5, 4), r: 1.8 });
    // a little wooden jetty into the pond
    const jt = B.frame(-60, 0.9, 49, 0); jt.box(0, 0, 0, 2.4, 0.3, 9, '#c8a27a', { col: true }); for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) jt.cyl(sx * 1, -1.2, -3 + i * 3, 0.15, 2.4, '#7a5230');
    for (let i = 0; i < 18; i++) { const a = R() * Math.PI * 2, x = -60 + Math.cos(a) * (28 + R() * 6), z = 70 + Math.sin(a) * (28 + R() * 6); if (natural(x, z) > 1 && free(x, z)) B.detail(R() < 0.5 ? 'reed' : 'flower', x, z, 1, R() * 6); }
  }
  /* ---------------- the campsite on the north shore ---------------- */
  function buildCamp(rt, st, B) {
    const R = B.R, cx = -40, cz = -300;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = cx + Math.cos(a) * 11, z = cz + Math.sin(a) * 9; if (natural(x, z) < 1.5) continue; const f = B.frame(x, heightAt(x, z), z, -a + Math.PI / 2); f.cone(0, 1.5, 0, 2.4, 3, pick(R, ['#e17055', '#00b894', '#fdcb6e', '#0984e3', '#e84393']), { four: true, rot: [0, Math.PI / 4, 0] }); f.box(0, 0.8, 1.6, 0.9, 1.4, 0.05, '#2d3436'); f.collide(0, 1, 0, 3, 2, 3); claimR(x, z, 2.5); }
    const fp = B.frame(cx, heightAt(cx, cz), cz, 0); for (let i = 0; i < 6; i++) fp.box(Math.cos(i) * 0.5, 0.2, Math.sin(i) * 0.5, 1.2, 0.2, 0.2, '#7a5230', { rot: [0, i, 0] }); st.fires.push(fp.world(0, 0.4, 0));
    for (const a of [0.6, 2.2, 4]) { const p = fp.world(Math.cos(a) * 3.5, 0, Math.sin(a) * 3.5); B.add('cyl', 'wood', '#8d5524', p.x, fp.y0 + 0.3, p.z, 0.6, 2.6, 0.6, [0, a, Math.PI / 2]); }
    setPlace('Campsite', { x: cx + 6, z: cz + 6 }); claimR(cx, cz, 4);
  }
  /* ---------------- Stunt Island: ramps, quarter pipes, a giant loop, floodlights ---------------- */
  function buildStunt(rt, st, B) {
    const R = B.R, CANNON = C(), I = ISLE.stunt, y0 = Math.max(0.8, heightAt(I.x, I.z));
    // the giant loop (with a sideways twist so you come out next to where you went in)
    const lx = 652, lz = 20, LR = 10, N = 40, W2 = 6, lf = B.frame(lx, y0, lz, Math.PI / 2);
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, side = (i / N - 0.5) * 7.5, py = LR - Math.cos(a) * LR + 0.3, pz = Math.sin(a) * LR, seg = Math.PI * 2 * LR / N + 0.25;
      lf.add('box', 'plain', i % 2 ? '#ff5a8a' : '#ffffff', side, py, pz, W2, 0.35, seg, [-a, 0, 0]);
      const wp = lf.world(side, py, pz), q = new CANNON.Quaternion(); q.setFromEuler(-a, lf.ry, 0, 'YXZ'); B.staticBox(wp.x, wp.y, wp.z, W2 / 2, 0.2, seg / 2, q);
      if (i % 4 === 0 && py > 1) for (const sx of [-1, 1]) { const pp = lf.world(side + sx * (W2 / 2 + 0.4), py, pz); B.add('box', 'plain', '#2d3436', pp.x, pp.y, pp.z, 0.25, 0.25, 0.25); }
    }
    lf.wedge(-3.75, 0.24, -3.6, W2, 0.48, 5, '#ffd166', { col: true }); lf.wedge(3.75, 0.24, 3.6, W2, 0.48, 5, '#ffd166', { col: true, rot: [0, Math.PI, 0] });
    lf.sign(0, LR * 2 + 3, 0, 10, 2, '🎢 THE LOOP', { bg: '#2d3436', fg: '#ffd166', ry: Math.PI / 2 });
    setPlace('Stunt Island Loop', lf.world(0, 0, -20)); claim(lx, lz, 30, 34, Math.PI / 2, 0);
    // the mega ramp: drive up, fly off the end
    const mr = B.frame(588, y0, -6, -Math.PI / 2); mr.wedge(0, 6, 0, 10, 12, 44, '#c8a27a', { col: true, rot: [0, Math.PI, 0] }); mr.box(0, 6, -23, 10, 12, 2, '#a0652d', { col: true }); for (let i = 0; i < 6; i++) mr.cyl(i % 2 ? 4.4 : -4.4, 3, -18 + i * 7, 0.3, 6, '#7a5230'); mr.sign(0, 14, -23, 9, 2, 'MEGA RAMP', { bg: '#ff5a8a', fg: '#ffffff' });
    setPlace('Mega Ramp', mr.world(0, 0, 26)); claim(588, -6, 12, 50, -Math.PI / 2, 0);
    // wooden quarter pipes round the edge and kickers in the middle
    for (const [x, z] of [[700, -30], [716, 50], [690, 104], [600, -42], [566, -2]]) qpipe(B, CANNON, x, z, Math.atan2(x - I.x, z - I.z), Math.max(0.8, heightAt(x, z)));
    for (const [x, z, ry] of [[620, 50, 1.2], [670, 84, -1.4], [632, -42, 0.3], [700, 60, 2.5], [575, 62, 1.6]]) { const k = B.frame(x, Math.max(0.8, heightAt(x, z)), z, ry); k.wedge(0, 1, 0, 5, 2, 7, pick(R, ['#ffd166', '#74b9ff', '#ff5a8a']), { col: true }); claim(x, z, 6, 8, ry, 0); }
    // floodlights and a little grandstand on the rim
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4, x = I.x + Math.cos(a) * I.rx * 0.78, z = I.z + Math.sin(a) * I.rz * 0.78, y = heightAt(x, z), f = B.frame(x, y, z, -a - Math.PI / 2); f.cyl(0, 9, 0, 0.35, 18, '#dfe6e9'); f.box(0, 18.4, 0, 4.6, 2, 0.6, '#2d3436'); f.box(0, 18.4, 0.35, 4.2, 1.6, 0.1, '#fffbe0', { kind: 'glow' }); claimR(x, z, 1.5); }
    const gs = B.frame(I.x + 4, Math.max(0.8, heightAt(I.x + 4, I.z + I.rz * 0.72)), I.z + I.rz * 0.72, Math.PI); for (let t = 0; t < 4; t++) gs.box(0, 0.6 + t * 1.1, -t * 1.4, 24, 1.1, 1.6, t % 2 ? '#74b9ff' : '#f4efe4', { col: true }); gs.box(0, 6, -6, 26, 0.3, 4, '#ff5a8a');
    // the toll booth at the end of the bridge
    const tb = plot(B, 530, 56, 4, 4, Math.PI / 2, { pad: 0.5 }); tb.box(0, 1.6, 0, 3, 3.2, 3, '#f4efe4', { col: true }); tb.box(0, 3.4, 0, 3.6, 0.4, 3.6, '#ff5a8a'); tb.box(0, 1.9, 1.52, 1.8, 1, 0.05, '#9fd3ff', { kind: 'glass' }); tb.box(-3.6, 1.2, 1, 6, 0.2, 0.2, '#e74c3c'); tb.sign(0, 4.4, 0, 3.4, 0.8, 'TOLL: 1 HUG', { bg: '#2d3436', fg: '#ffd166' });
    setPlace('Bridge Toll Booth', front(tb, 4));
    for (let i = 0; i < 16; i++) { const x = I.x + (R() - 0.5) * I.rx * 1.3, z = I.z + (R() - 0.5) * I.rz * 1.3; if (natural(x, z) > 1 && free(x, z)) B.detail('cone', x, z, 1, R() * 6); }
  }
  function qpipe(B, CANNON, x, z, ry, y) {
    const f = B.frame(x, y, z, ry), Rr = 6, Wd = 10, N = 6;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI / 2, a1 = (i + 1) / N * Math.PI / 2, am = (a0 + a1) / 2, pz = -Rr + Math.sin(am) * Rr, py = Rr - Math.cos(am) * Rr, seg = Rr * (a1 - a0) + 0.2;
      f.add('box', 'wood', i % 2 ? '#c8a27a' : '#b9874f', 0, py, pz, Wd, 0.3, seg, [-am, 0, 0]);
      const wp = f.world(0, py, pz), q = new CANNON.Quaternion(); q.setFromEuler(-am, ry, 0, 'YXZ'); B.staticBox(wp.x, wp.y, wp.z, Wd / 2, 0.2, seg / 2, q);
    }
    f.box(0, Rr / 2, 0.4, Wd, Rr, 0.6, '#8d5524', { col: true }); f.box(0, Rr + 0.1, 1.4, Wd, 0.2, 2.6, '#c8a27a', { col: true });
    claim(x, z, Wd + 1, 9, ry, 0);
  }
  /* ---------------- Palm Island: the tiki bar and the treehouse village ---------------- */
  function buildPalm(rt, st, B) {
    const R = B.R;
    const tk = plot(B, 462, 486, 10, 8, -2.4); for (const [x, z] of [[-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5]]) tk.cyl(x, 2, z, 0.25, 4, '#c8a27a', { seg: 6 }); tk.cone(0, 5.2, 0, 7.4, 3, '#d9b36a', { four: true, rot: [0, Math.PI / 4, 0] });
    tk.box(0, 0.6, 2.4, 8, 1.2, 1, '#a0652d', { col: true }); tk.box(0, 1.25, 2.4, 8.4, 0.12, 1.3, '#d9b36a'); for (let i = 0; i < 5; i++) { tk.cyl(-3 + i * 1.5, 0.5, 4, 0.3, 1, '#a0652d'); tk.cyl(-3 + i * 1.5, 1.05, 4, 0.4, 0.1, '#e74c3c'); }
    for (let i = 0; i < 6; i++) tk.box(-3 + i * 1.2, 1.5, 2.2, 0.3, 0.5, 0.3, pick(R, ['#ff7675', '#ffeaa7', '#55efc4', '#74b9ff']), { kind: 'shiny' });
    tk.sign(0, 4, 3.6, 6, 1.2, '🍹 TIKI BAR', { bg: '#a0652d', fg: '#ffd166' }); for (const x of [-6, 6]) { tk.cyl(x, 1.3, 4.5, 0.1, 2.6, '#7a5230'); st.fires.push(tk.world(x, 2.8, 4.5)); }
    setPlace('Tiki Bar', front(tk, 8));
    for (const [x, z] of [[500, 432], [516, 452], [492, 452]]) { if (natural(x, z) < 2) continue; const f = plot(B, x, z, 8, 8, R() * 6, { plinth: false }); HOUSES.treehouse(f, R); }
    setPlace('Treehouse Village', { x: 500, z: 445 });
    const I = ISLE.palm; for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, r = R(), x = I.x + Math.cos(a) * I.rx * r, z = I.z + Math.sin(a) * I.rz * r, n = natural(x, z); if (n < 0.3 || !free(x, z)) continue; B.detail('palm', x, z, 0.8 + R() * 0.5, R() * 6); }
    for (let i = 0; i < 6; i++) { const a = R() * Math.PI * 2, x = I.x + Math.cos(a) * I.rx * 0.86, z = I.z + Math.sin(a) * I.rz * 0.86; if (natural(x, z) < 0.3) continue; const f = B.frame(x, heightAt(x, z), z, R() * 6), c = pick(R, ['#ff5a8a', '#ffd166', '#74b9ff', '#55efc4']); f.cyl(0, 1.4, 0, 0.06, 2.8, '#ffffff'); f.cone(0, 2.8, 0, 1.8, 0.7, c); f.box(1.4, 0.06, 0, 0.9, 0.04, 1.9, pick(R, ['#ff7675', '#74b9ff', '#ffeaa7'])); }
  }
  /* ---------------- Tower Rock, the sandbar, the shipwreck ---------------- */
  function buildOuter(rt, st, B) {
    const R = B.R;
    // Tower Rock: a radio tower on top of a tall cliff island (bring a helicopter!)
    const T0 = ISLE.tower, ty = heightAt(T0.x, T0.z), tw = B.frame(T0.x, ty, T0.z, 0.3);
    for (const [x, z] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) tw.box(x * 0.6, 18, z * 0.6, 0.4, 36, 0.4, '#e8323c', { rot: [z * -0.02, 0, x * 0.02] });
    for (let i = 0; i < 9; i++) { const s = 3.1 - i * 0.18; tw.box(0, 2 + i * 4, s / 2, s, 0.25, 0.2, i % 2 ? '#ffffff' : '#e8323c'); tw.box(0, 2 + i * 4, -s / 2, s, 0.25, 0.2, i % 2 ? '#ffffff' : '#e8323c'); tw.box(s / 2, 2 + i * 4, 0, 0.2, 0.25, s, i % 2 ? '#ffffff' : '#e8323c'); tw.box(-s / 2, 2 + i * 4, 0, 0.2, 0.25, s, i % 2 ? '#ffffff' : '#e8323c'); }
    tw.collide(0, 18, 0, 3.4, 36, 3.4); tw.sph(0, 36.8, 0, 0.7, 0.7, 0.7, '#ff2d2d', { kind: 'glow' });
    const hut = B.frame(T0.x + 10, ty, T0.z - 6, 1.1); hut.box(0, 1.8, 0, 6, 3.6, 5, '#dfe6e9', { col: true }); hut.box(0, 3.8, 0, 6.6, 0.4, 5.6, '#2d3436'); hut.box(0, 1.4, 2.55, 1.2, 2.6, 0.1, '#e74c3c'); st.radars.push(hut.world(0, 5.6, 0)); hut.sign(0, 2.8, 2.6, 4.6, 0.9, 'RADIO WOBBLE FM', { bg: '#2d3436', fg: '#55efc4' });
    setPlace('Tower Rock', hut.world(0, 0, 5)); claimR(T0.x, T0.z, 6); claimR(T0.x + 10, T0.z - 6, 5); helipad(B, st, T0.x - 14, T0.z + 10);
    // the sandbar fishing hut on stilts
    const fh = B.frame(-628, 1.6, -160, 0.6); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) fh.cyl(x, -0.6, z, 0.2, 4.4, '#7a5230'); fh.box(0, 0.8, 0, 6, 0.3, 6, '#c8a27a', { col: true }); fh.box(0, 2.4, 0, 4.4, 3, 4.4, '#d68a3a', { col: true }); fh.wedge(0, 4.5, 0, 5, 1.2, 5, '#5a3818'); fh.box(0, 1.9, 2.22, 1.2, 2, 0.1, '#5a3818'); fh.sign(0, 3.4, 2.25, 3.6, 0.7, 'BAIT & STUFF', { bg: '#ffffff', fg: '#0984e3' });
    fh.box(0, 0.8, 8, 1.6, 0.25, 10, '#c8a27a', { col: true }); setPlace('Fishing Hut', fh.world(0, 0, 5)); claimR(-628, -160, 5);
    // the shipwreck: a pirate ship that ran aground (and its sleepy pirate)
    const W0 = ISLE.wreck, sw = B.frame(W0.x + 6, heightAt(W0.x + 6, W0.z), W0.z, 0.8);
    sw.box(0, 1.6, 0, 7, 4.4, 20, '#6d4c41', { rot: [0.08, 0, 0.32], col: true }); sw.box(0, 3.9, -8, 6, 2, 4, '#5d4037', { rot: [0.08, 0, 0.32] }); sw.cyl(0.6, 8, -1, 0.35, 12, '#5a3818', { rot: [0.1, 0, 0.36] }); sw.box(1.8, 10, -1, 0.1, 5, 4.4, '#dfe6e9', { rot: [0.1, 0, 0.36] }); sw.box(2.2, 12.6, -1, 0.05, 1.2, 1.8, '#111', { rot: [0.1, 0, 0.36] });
    const ch = B.frame(W0.x - 6, heightAt(W0.x - 6, W0.z + 4), W0.z + 4, 0.4); ch.box(0, 0.6, 0, 2, 1.2, 1.3, '#8d5524', { col: true }); ch.hemi(0, 1.2, 0, 2, 0.8, 1.3, '#a0652d'); ch.box(0, 0.7, 0.66, 0.4, 0.4, 0.05, '#ffd32a', { kind: 'shiny' });
    st.secrets.push({ name: 'Pirate Treasure', x: W0.x - 6, z: W0.z + 4, coins: 300, icon: '💰' }); st.pirate = new (T().Vector3)(W0.x - 2, heightAt(W0.x - 2, W0.z - 4), W0.z - 4);
    setPlace('Shipwreck Cove', { x: W0.x - 8, z: W0.z - 6 }); claimR(W0.x + 6, W0.z, 12);
    for (let i = 0; i < 10; i++) { const a = R() * Math.PI * 2, x = W0.x + Math.cos(a) * W0.rx * 0.7, z = W0.z + Math.sin(a) * W0.rz * 0.7; if (natural(x, z) > 0.4 && free(x, z)) B.detail('palm', x, z, 0.8 + R() * 0.4, R() * 6); }
    // a golden package hidden on the mountain, a lost sock and other secrets
    st.secrets.push({ name: 'Golden Package', x: 52, z: -128, coins: 500, icon: '📦', y: heightAt(52, -128) });
    st.secrets.push({ name: 'Message in a Bottle', x: -618, z: -170, coins: 150, icon: '🍾' });
  }
  /* ---------------- houses along the country roads ---------------- */
  function buildHouses(rt, st, B) {
    const R = B.R, types = ['cottage', 'cottage', 'cottage', 'modern', 'aframe', 'stilts', 'mushroom', 'trailer', 'boot', 'teapot', 'dome', 'upsidedown', 'cottage', 'modern'];
    const okD = (x, z) => ['meadow', 'park', 'camp', 'farm'].includes(district(x, z));
    const lots = lotsAlong(LINES, 11, 10, 26, 6, okD);
    let n = 0;
    for (const l of lots) {
      if (R() < 0.42 || !plotOk(l.x, l.z, 12, 11, l.ry, 2)) continue;
      const f = plot(B, l.x, l.z, 11, 10, l.ry, { pad: 3 }); HOUSES[types[n++ % types.length]](f, R, pick(R, PASTEL)); yard(B, f, R, l.x, l.z);
      if (R() < 0.6) B.detail('tree', f.world(-7, 0, -3).x, f.world(-7, 0, -3).z, 0.8 + R() * 0.4, R() * 6);
    }
  }
  /* ---------------- nature: puffy trees, palms on the beaches, bushes, rocks, grass and flowers ---------------- */
  function buildNature(rt, st, B) {
    const R = B.R, near = (x, z) => { const r = nearRoad(x, z, 8); return r && r.d < ROAD_W / 2 + 2.5; };
    const noBuild = d => d === 'town' || d === 'depot' || d === 'stadium' || d === 'stunt';
    for (let i = 0; i < 26000; i++) {
      const x = -560 + R() * 1360, z = -660 + R() * 1260, n = natural(x, z);
      if (n < 0.2 || !free(x, z) || near(x, z)) continue;
      const d = district(x, z), grove = vnoise(x * 0.011, z * 0.011, 77), k = R();
      if (d === 'airfield' && Math.abs(x + 330) < 30) continue;
      if (n < 1.6) { if (k < 0.05 && d !== 'stunt') B.detail('palm', x, z, 0.8 + R() * 0.5, R() * 6); else if (k < 0.07) B.detail('shell', x, z, 1, R() * 6); continue; }
      if (d === 'tower' || d === 'stunt') continue;
      if (d === 'mountain' && n > 45) { if (k < 0.04) B.detail('rock', x, z, 0.8 + R() * 2, R() * 6); continue; }
      if (noBuild(d)) { if (k < 0.03) B.detail('tuft', x, z, 1, R() * 6); continue; }
      if (grove > 0.58 && k < 0.16) B.detail(R() < 0.25 ? 'tree2' : 'tree', x, z, 0.9 + R() * 0.7, R() * 6);
      else if (k < 0.012) B.detail('tree', x, z, 0.8 + R() * 0.6, R() * 6);
      else if (k < 0.03) B.detail('bush', x, z, 0.7 + R() * 0.6, R() * 6);
      else if (k < 0.04 && n > 8) B.detail('rock', x, z, 0.6 + R() * 1.4, R() * 6);
      else if (k < 0.33) B.detail('tuft', x, z, 0.8 + R() * 0.6, R() * 6);
      else if (k < 0.37) B.detail('flower', x, z, 1, R() * 6);
    }
    // grey rocks along the cliffy coasts
    for (const I of ISLES) { const per = 2 * Math.PI * Math.max(I.rx, I.rz); for (let i = 0; i < per / 14; i++) { const a = R() * Math.PI * 2, x = I.x + Math.cos(a) * I.rx * 1.02, z = I.z + Math.sin(a) * I.rz * 1.02, n = natural(x, z); if (n > -2 && n < 4 && free(x, z) && R() < (I.cliff ? 0.9 : 0.25)) B.detail(R() < 0.4 ? 'rock2' : 'rock', x, z, 0.8 + R() * 2.4, R() * 6, Math.max(n, -0.6)); } }
  }
  K10.buildDistricts = function (rt, st, B) {
    st.piers = [];
    for (const s of RS) claim(s[0], s[1], ROAD_W + 1, ROAD_W + 1, 0, 0, ROCC);
    st.tunnels = [];
    for (const [x, z, ry, name] of [[-62, 168, 0, 'Town'], [112, 276, 0, 'Harbour'], [262, -146, -1.4, 'Factory']]) { if (!free(x, z)) continue; const f = plot(B, x, z, 4, 6, ry, { pad: 0.5 }); f.box(0, 0.6, 0, 4, 1.2, 6, '#2d3436', { col: true }); f.box(0, 1.6, -2.7, 4, 2, 0.4, '#2d3436'); f.sign(0, 3, -2.6, 4.4, 1, 'SECRET TUNNEL ↓', { bg: '#0984e3', fg: '#ffffff' }); const at = f.world(0, 0, 1); st.portals.push({ at, to: 'down', name: 'Secret tunnel (' + name + ')' }); st.tunnels.push(f.world(0, 0.5, 4)); }
    buildDepot(rt, st, B); buildTown(rt, st, B); buildHarbour(rt, st, B); buildWest(rt, st, B); buildAirfield(rt, st, B); buildStadium(rt, st, B);
    buildFarm(rt, st, B); buildFactory(rt, st, B); buildMountain(rt, st, B); buildPark(rt, st, B); buildCamp(rt, st, B); buildStunt(rt, st, B); buildPalm(rt, st, B); buildOuter(rt, st, B);
    buildHouses(rt, st, B); buildNature(rt, st, B);
  };
  /** the instanced little things: shapes for each kind (parts can lean, turn and sit off-centre) */
  function details() {
    const THREE = T(), L2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true }), M2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), S2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), G2 = c => new THREE.MeshBasicMaterial({ color: c });
    const P = (geo, mat, y, o) => Object.assign({ geo, mat, y }, o || {});
    const blob = new THREE.SphereGeometry(1, 9, 7), leafM = M2('#3c8a35'), leafD = M2('#2f7230'), leafL = M2('#4f9e3f'), trunkM = L2('#7a5230');
    // a curvy palm: three leaning trunk pieces, then drooping leaves
    const palm = [], th = [0.08, 0.2, 0.34]; let px = 0, py = 0; const seg = 2.6, trunkG = new THREE.CylinderGeometry(0.22, 0.3, seg, 6), palmTrunk = L2('#b88a54');
    for (const t of th) { palm.push(P(trunkG, palmTrunk, py + Math.cos(t) * seg / 2, { z: px + Math.sin(t) * seg / 2, rx: t })); py += Math.cos(t) * seg; px += Math.sin(t) * seg; }
    const leafG = new THREE.BoxGeometry(0.9, 0.08, 3.6), palmLeaf = M2('#3fae4f');
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rx = 0.42; palm.push(P(leafG, palmLeaf, py - Math.sin(rx) * 1.8 + 0.1, { x: Math.sin(a) * Math.cos(rx) * 1.8, z: px + Math.cos(a) * Math.cos(rx) * 1.8, ry: a, rx })); }
    palm.push(P(new THREE.SphereGeometry(0.28, 6, 5), L2('#6d4c2f'), py - 0.3, { z: px + 0.25, x: 0.2 }));
    const tuftG = new THREE.ConeGeometry(0.1, 0.75, 3), tuftM = M2('#5fb52c');
    return {
      tree: [P(new THREE.CylinderGeometry(0.28, 0.42, 3.4, 6), trunkM, 1.7, { rz: 0.08 }), P(blob, leafD, 4.4, { sx: 2.5, sy: 2.1, sz: 2.5 }), P(blob, leafM, 5.4, { x: 0.9, z: 0.4, sx: 1.8, sy: 1.6, sz: 1.8 }), P(blob, leafL, 5.9, { x: -0.6, z: -0.5, sx: 1.5, sy: 1.4, sz: 1.5 })],
      tree2: [P(new THREE.CylinderGeometry(0.3, 0.46, 5, 6), trunkM, 2.5, { rx: 0.06 }), P(blob, leafD, 5.4, { sx: 2.9, sy: 2.2, sz: 2.9 }), P(blob, leafM, 7.1, { x: 0.3, sx: 2.2, sy: 2, sz: 2.2 }), P(blob, leafL, 8.4, { z: 0.3, sx: 1.4, sy: 1.3, sz: 1.4 })],
      pine: [P(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), L2('#6d4c2f'), 1.5), P(new THREE.ConeGeometry(2.6, 5, 7), M2('#2e7d4f'), 4.6), P(new THREE.ConeGeometry(1.9, 4, 7), M2('#3a9160'), 7.2)],
      palm,
      bush: [P(blob, leafM, 0.7, { sx: 1.3, sy: 1, sz: 1.3 }), P(blob, leafL, 1, { x: 0.7, sx: 0.8, sy: 0.7, sz: 0.8 })],
      tuft: [P(tuftG, tuftM, 0.3, { rz: 0.3, shadow: false }), P(tuftG, tuftM, 0.32, { x: 0.12, rz: -0.35, shadow: false }), P(tuftG, tuftM, 0.34, { z: 0.12, rx: 0.3, shadow: false })],
      reed: [P(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 4), M2('#6a9a3a'), 0.8, { shadow: false }), P(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 5), L2('#7a5230'), 1.6, { shadow: false })],
      flower: [P(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 4), M2('#27ae60'), 0.3, { shadow: false }), P(new THREE.SphereGeometry(0.2, 6, 5), M2('#ff7eb6'), 0.65, { shadow: false }), P(new THREE.SphereGeometry(0.18, 6, 5), M2('#ffd166'), 0.6, { x: 0.4, shadow: false }), P(new THREE.SphereGeometry(0.16, 6, 5), M2('#ffffff'), 0.5, { z: -0.35, shadow: false })],
      rock: [P(new THREE.DodecahedronGeometry(1.1, 0), L2('#9a9ea6'), 0.45, { sy: 0.75 })],
      rock2: [P(new THREE.DodecahedronGeometry(1.6, 0), L2('#8c9099'), 0.6, { sy: 0.8 }), P(new THREE.DodecahedronGeometry(0.9, 0), L2('#a3a7ae'), 0.5, { x: 1.4, z: 0.5 })],
      shell: [P(new THREE.SphereGeometry(0.18, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), M2('#ffd1dc'), 0.02, { shadow: false })],
      cone: [P(new THREE.ConeGeometry(0.32, 0.8, 8), S2('#ff7a1a'), 0.4), P(new THREE.CylinderGeometry(0.25, 0.27, 0.12, 8), S2('#ffffff'), 0.45)],
      runlight: [P(new THREE.CylinderGeometry(0.12, 0.14, 0.4, 6), L2('#2d3436'), 0.2), P(new THREE.SphereGeometry(0.16, 6, 5), G2('#fff3b0'), 0.45)],
      crop: [P(new THREE.ConeGeometry(0.5, 2.2, 5), M2('#c4d630'), 1.1, { shadow: false })],
      mushroom: [P(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 6), L2('#f5f0e6'), 0.4), P(new THREE.SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), L2('#e74c3c'), 0.75)],
      lamp: [P(new THREE.CylinderGeometry(0.1, 0.14, 6, 6), S2('#2d3436'), 3), P(new THREE.BoxGeometry(0.2, 0.2, 1.4), S2('#2d3436'), 6, { z: 0.6 }), P(new THREE.SphereGeometry(0.35, 8, 6), G2('#fff3b0'), 5.8, { z: 1.2 })],
      bench: [P(new THREE.BoxGeometry(2.2, 0.12, 0.6), L2('#a0652d'), 0.55), P(new THREE.BoxGeometry(2.2, 0.5, 0.1), L2('#a0652d'), 0.9, { z: -0.28 }), P(new THREE.BoxGeometry(0.1, 0.55, 0.5), L2('#2d3436'), 0.27, { x: 0.9 }), P(new THREE.BoxGeometry(0.1, 0.55, 0.5), L2('#2d3436'), 0.27, { x: -0.9 })],
      hydrant: [P(new THREE.CylinderGeometry(0.22, 0.26, 0.8, 8), S2('#e8323c'), 0.4), P(new THREE.SphereGeometry(0.24, 8, 6), S2('#e8323c'), 0.85), P(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6), S2('#b71c1c'), 0.55, { rx: Math.PI / 2 })],
      bin: [P(new THREE.CylinderGeometry(0.4, 0.35, 1, 10), S2('#27ae60'), 0.5), P(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 10), S2('#1e8449'), 1.05)],
      phone: [P(new THREE.BoxGeometry(1.1, 2.4, 1.1), S2('#e8323c'), 1.2), P(new THREE.BoxGeometry(0.8, 1.4, 0.05), new THREE.MeshStandardMaterial({ color: '#9fd3ff', roughness: 0.1 }), 1.4, { z: 0.56 })],
      vending: [P(new THREE.BoxGeometry(1.2, 2, 0.8), S2('#0984e3'), 1), P(new THREE.BoxGeometry(0.8, 1.2, 0.05), G2('#74b9ff'), 1.2, { z: 0.42 })],
      bollard: [P(new THREE.CylinderGeometry(0.3, 0.35, 0.8, 8), L2('#2d3436'), 0.4), P(new THREE.SphereGeometry(0.32, 8, 5), L2('#2d3436'), 0.8)],
      barrel: [P(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10), S2('#2980b9'), 0.6)],
      cactus: [P(new THREE.CylinderGeometry(0.55, 0.65, 4, 7), L2('#3e9e4f'), 2)]
    };
  }
  K10.details = details;

  /* =====================================================================
   * PEOPLE: everyone has a job, an outfit and something silly to say
   * ===================================================================== */
  const W = () => K9.WARDROBE, oid = (list, id) => K9.idx(W()[list], id);
  /** outfits for each job (other bits are random) */
  const JOB_LOOK = {
    police: { hat: 'police', costume: 'police' }, sweeper: { hat: 'cap', costume: 'overalls' }, guard: { hat: 'hardhat', costume: 'police' }, kid: { size: 'tiny' }, sleeper: { costume: 'suit', eyes: 'sleepy' },
    worker: { hat: 'hardhat', costume: 'overalls' }, chef: { hat: 'chef', costume: 'chef' }, vendor: { hat: 'straw' }, fisher: { hat: 'fish', back: 'none' }, lifeguard: { face: 'shades' }, farmer: { hat: 'straw', costume: 'overalls' },
    jogger: { feet: 'sneakers' }, musician: { back: 'guitar', hat: 'beanie' }, painter: { hat: 'beanie', face: 'glasses' }, tourist: { hat: 'straw', face: 'shades', costume: 'hoodie' }, rival: { hat: 'cap', costume: 'hoodie', back: 'bag' },
    doctor: { costume: 'doctor', face: 'glasses' }, firefighter: { hat: 'hardhat' }, elder: { hat: 'tophat', mouth: 'beard', face: 'monocle' }, thief: { face: 'bandit', costume: 'hoodie', hat: 'beanie' }, seller: { face: 'shades', costume: 'suit', hat: 'tophat' },
    dancer: { face: 'shades', hat: 'afro' }, mime: { face: 'none', hat: 'beanie', costume: 'suit' }, clown: { face: 'clown', hat: 'party', feet: 'clown' }, magician: { hat: 'tophat', back: 'cape' }, reporter: { costume: 'suit' }, knight: { costume: 'knight' }, cowboy: { hat: 'cowboy' }, alien: { eyes: 'cyclops' },
    skier: { hat: 'beanie', face: 'snorkel' }, surfer: { back: 'surfboard', face: 'shades' }, gym: { costume: 'none', hat: 'none' }, yoga: { costume: 'tutu' }, mayor: { hat: 'tophat', costume: 'suit', mouth: 'mustache' }, scientist: { costume: 'doctor', face: 'nerd' }, pirate: { hat: 'pirate', face: 'eyepatch' }
  };
  const JOB_COLOR = { alien: 4, knight: 14, pirate: 8 };
  const SAYS = {
    police: ['Move along, wobbly citizen.', 'I\'ve got my eye on you.', 'No jaywalking. Or jaywobbling.'], sweeper: ['Another day, another dust bunny.', 'Mind the pile!', 'Swish swish swish.'], guard: ['STOP! Kids crossing!', 'Look both ways, twice!'], kid: ['Wheee!', 'Tag, you\'re it!', 'My mum says I\'m bouncy.'],
    sleeper: ['Zzz… five more minutes…', 'Zzz… not the bees…', 'Zzz… mmm… pancakes…'], worker: ['Hard hat area! …that means you.', 'Bonk bonk bonk.', 'Is it lunch yet?'], chef: ['Pizza! Fresh pizza!', 'Who wants a slice?', 'Oops, dropped one.'], vendor: ['Ice cream! Get your ice cream!', 'Hot dogs! Hot dogs!', 'Buy one, get… one.'],
    fisher: ['Caught another boot.', 'Shh, the fish are napping.', 'The big one got away. Again.'], lifeguard: ['No running! …or wobbling!', 'Swim between the flags!'], farmer: ['Get back here, chicken!', 'Moo. I mean… hello.'], jogger: ['Can\'t stop, on a jog!', 'Puff… puff…'], musician: ['🎵 La la laaa 🎵', 'Tips welcome!'], painter: ['It\'s a self-portrait.', 'Hold still!'],
    tourist: ['Say cheese!', 'Is this the famous… thing?'], rival: ['Speedy Snail Couriers! We\'re faster! (we aren\'t)', 'Bubble Post? Never heard of it.'], doctor: ['Have you tried NOT falling over?', 'Next!'], firefighter: ['Stand back! Very small fire!'], elder: ['In my day we delivered uphill both ways.', 'Slow down, youngster!'],
    thief: ['Nice package you got there…', 'Heh heh heh.'], seller: ['Psst. Wanna buy a power-up?', 'Totally legit. No refunds.'], dancer: ['Can\'t stop the groove!', '🎶 Boogie! 🎶'], wall: ['Ow.', 'This wall is new.', 'Ow. Again.'], pigeon: ['STOP LOOKING AT ME, BIRD!', 'They\'re plotting something.'],
    bin: ['Don\'t ask.', 'It\'s actually cosy in here.'], bus: ['The bus is coming any minute now.', 'I\'ve been waiting since Tuesday.'], sign: ['Read my sign!', 'Honk if you love wobbling!'], mime: ['…', '(pretends to be stuck in a box)'], clown: ['Want a balloon animal?', 'Honk honk!'], magician: ['Is this your card?', 'Ta-daaa!'],
    reporter: ['Breaking news: someone fell over!', 'Back to you in the studio.'], knight: ['Halt! Who wobbles there?', 'This castle is very… crumbly.'], cowboy: ['Howdy, partner.', 'This town ain\'t big enough for both our wobbles.'], alien: ['Take me to your… courier.', 'Beep boop. Nice planet.'], skier: ['Whoa whoa WHOA!', 'Fresh powder!'],
    surfer: ['Gnarly wobbles, dude!', 'Surf\'s up!'], gym: ['Do you even lift, bubble?', 'One more rep!'], yoga: ['Breathe in… breathe out…', 'Namaste wobbly.'], mayor: ['Vote for me! Again!', 'I am the mayor of this tiny town.'], scientist: ['Science!', 'Please don\'t press the button.'], pirate: ['Arr… zzz…', 'Yo ho… zzz…'], statue: ['…', '(the statue blinks)'],
    giant: ['FEE FI FO… SNACK.', 'DON\'T TOUCH MY SANDWICH.'], picnic: ['Lovely day for a picnic!', 'Ants! ANTS!'], kidtag: ['You can\'t catch me!', 'Nyah nyah!'], walker: ['Lovely day!', 'Hello!', 'Hmm hmm hmm.', 'Busy busy.'], bigfoot: ['…', '(bigfoot runs away)'], yeti: ['ROAR. …hello.', 'Brr.']
  };
  K10.SAYS = SAYS;
  const SIGNS = ['THE END IS NEAR(ISH)', 'FREE HUGS', 'WILL WOBBLE FOR FOOD', 'MORE BENCHES!', 'NO MORE MONDAYS', 'THE MOON IS A BIG EGG', 'HONK IF YOU\'RE BOUNCY'];
  function outfitFor(R, job) {
    const o = K9.randomOutfit(R), look = JOB_LOOK[job] || {};
    for (const [k, v] of Object.entries(look)) o[k] = typeof v === 'string' ? oid(k, v) : v;
    if (JOB_COLOR[job] !== undefined) o.color = JOB_COLOR[job];
    if (!look.costume && !['kid', 'alien', 'gym'].includes(job) && R() < 0.85) o.costume = K9.idx(W().costume, pick(R, ['suit', 'hoodie', 'overalls', 'none', 'none', 'tutu', 'doctor', 'hero'].slice(0, R() < 0.9 ? 5 : 8)));
    return o;
  }
  const NAMES = ['Bob', 'Wanda', 'Gus', 'Pip', 'Mabel', 'Dot', 'Ziggy', 'Barry', 'Flo', 'Otto', 'Nora', 'Bubbles', 'Chuck', 'Lulu', 'Ferdinand', 'Peggy', 'Doug', 'Mimi', 'Stan', 'Trixie', 'Wally', 'Gertie', 'Biff', 'Olive', 'Moe', 'Kiki', 'Reggie', 'Bea', 'Ned', 'Penny'];
  /** a person entity */
  function person(st, R, job, x, z, extra) {
    const e = Object.assign({ kind: 'person', job, pos: new (T().Vector3)(x, heightAt(x, z), z), home: new (T().Vector3)(x, 0, z), vel: new (T().Vector3)(), yaw: R() * 6, t: R() * 10, fl: 0, outfit: outfitFor(R, job), name: pick(R, NAMES), pitch: 0.8 + R() * 0.6, r: 0.5, say: 0, state: 'idle' }, extra || {});
    e.lines = SAYS[e.lineKey || job] || SAYS.walker; st.ents.push(e); return e;
  }
  K10.person = person;
  /** a spot on a road line (by distance along it), for walkers */
  function lineCum(ln) { if (ln.cum) return ln.cum; const c = [0]; for (let i = 1; i < ln.pts.length; i++) c.push(c[i - 1] + Math.hypot(ln.pts[i][0] - ln.pts[i - 1][0], ln.pts[i][1] - ln.pts[i - 1][1])); ln.cum = c; return c; }
  function linePt(ln, s) { const c = lineCum(ln); let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const u = (s - c[i]) / ((c[i + 1] - c[i]) || 1); return [lerp(ln.pts[i][0], ln.pts[i + 1][0], u), lerp(ln.pts[i][1], ln.pts[i + 1][1], u)]; }
  K10.lineCum = lineCum;
  function walker(st, R, job, inTown, speed) {
    for (let k = 0; k < 40; k++) {
      const ln = LINES[Math.floor(R() * LINES.length)]; if (ln.bridge) continue; const c = lineCum(ln), s = R() * c[c.length - 1], [x, z] = linePt(ln, s), dd = district(x, z);
      if (inTown && dd !== 'town' && dd !== 'depot') continue; if (!inTown && natural(x, z) < 1.5) continue;
      const side = R() < 0.5 ? 1 : -1, e = person(st, R, job, x, z); e.walk = { ln, s, i: 0, dir: R() < 0.5 ? 1 : -1, side, speed: speed || 1 + R() * 0.8 }; return e;
    }
    return null;
  }
  const placeAt = (name, dx, dz) => { const p = PLACES.find(q => q.name === name) || PLACES[0]; return [p.x + (dx || 0), p.z + (dz || 0)]; };
  function buildPeople(rt, st, R) {
    // walkers on the pavements in town, and a few out in the countryside
    for (let i = 0; i < 70; i++) walker(st, R, 'walker', true);
    for (let i = 0; i < 26; i++) walker(st, R, 'walker', false);
    for (let i = 0; i < 6; i++) walker(st, R, 'sweeper', true, 0.6);
    for (let i = 0; i < 5; i++) walker(st, R, 'jogger', false, 3.2);
    // police officers patrolling on foot
    for (const [x, z] of [[-60, 222], [92, 222], [10, 150], [160, 272]]) { const e = person(st, R, 'police', x, z); e.patrol = { cx: x, cz: z, r: 30 + R() * 15, a: R() * 6, speed: 1.6 }; }
    // the crossing guard and the school kids
    if (st.crossing) { const c = st.crossing, g = person(st, R, 'guard', c.x - 7, c.z - 7.5); g.cross = { x: c.x, z: c.z, phase: 0 }; st.guard = g; for (let i = 0; i < 6; i++) { const k = person(st, R, 'kid', c.x - 8 + i * 1.2, c.z - 9); k.kidOf = g; k.slot = i; } }
    // the bench sleepers
    for (let i = 0; i < Math.min(5, st.benches.length); i++) { const b = st.benches[Math.floor(R() * st.benches.length)]; const e = person(st, R, 'sleeper', b[0], b[1]); e.bench = b; e.yaw = b[2]; }
    // everyone with a job, in the places they belong
    const P = placeAt, spots = [
      ['worker', ...P('Gizmo Factory', 4, 2)], ['worker', ...P('Gizmo Factory', -3, 4)], ['worker', ...P('Fishy Wharf', -22, -4)], ['chef', ...P('Leaning Tower of Pizza', 2, 1)], ['chef', ...P('Loaf Me Tender Bakery', 2, 1)], ['vendor', ...P('Ferris Wheel Pier', 3, 2)], ['vendor', ...P('Picnic Park', 8, -6)], ['vendor', ...P('Brain Freeze Ice Cream', 2, 1)],
      ['fisher', 140, (st.piers[0] ? st.piers[0].z1 - 2 : 330)], ['fisher', 188, (st.piers[1] ? st.piers[1].z1 - 2 : 340)], ['fisher', ...P('Fishing Hut', 0, 2)], ['lifeguard', ...P('Sunny Beach Huts', -6, 8)], ['farmer', ...P('Moo Farm', 3, 2)], ['farmer', ...P('Windmill Hill', 4, 4)],
      ['musician', ...P('Town Hall', 6, 3)], ['musician', ...P('Ferris Wheel Pier', -3, 6)], ['painter', ...P('The Lighthouse', 6, 6)], ['painter', ...P('Mount Wobble Summit', 3, 3)], ['tourist', ...P('Mount Wobble Summit', -4, 2)], ['tourist', ...P('The Lighthouse', -5, 3)], ['tourist', ...P('Ferris Wheel Pier', 1, 8)],
      ['rival', ...P('Bubble Post Depot', 14, 8)], ['rival', ...P('Worst Buy', -3, 2)], ['doctor', ...P('Wobble Hospital', 2, 1)], ['firefighter', ...P('Fire Station', 3, 1)], ['elder', ...P('Picnic Park', -10, 4)], ['dancer', ...P('Tiki Bar', 2, 2)], ['dancer', ...P('Tiki Bar', -2, 3)],
      ['mime', ...P('Town Hall', -6, 4)], ['clown', ...P('Ferris Wheel Pier', 0, 14)], ['magician', ...P('Ferris Wheel Pier', 2, 20)], ['reporter', ...P('Town Hall', 0, 6)], ['knight', ...P('Bumper Arena', 4, -3)], ['cowboy', ...P('Moo Farm', -6, 4)], ['cowboy', ...P('Moo Farm', -8, 6)], ['alien', ...P('Tower Rock', 2, 2)],
      ['surfer', ...P('Tiki Bar', 10, 14)], ['surfer', ...P('Sunny Beach Huts', 4, 12)], ['gym', ...P('Bumper Arena', -5, -3)], ['yoga', ...P('Picnic Park', 12, 10)], ['yoga', ...P('Picnic Park', 14, 12)], ['mayor', ...P('Town Hall', 2, 2)], ['scientist', ...P('Tower Rock', -3, 3)], ['scientist', ...P('Gizmo Factory', 8, 4)],
      ['statue', ...P('Town Hall', -10, 8)], ['giant', 120, -40], ['picnic', ...P('Picnic Park', -4, -10)], ['picnic', ...P('Picnic Park', -2, -11)], ['kidtag', -118, 64], ['kidtag', -114, 68], ['kidtag', -122, 72], ['pigeon', -25, 226], ['bin', ...P('Bubble Post Depot', -20, 6)], ['bus', -16, 300], ['sign', ...P('Worst Buy', 6, 3)], ['sign', ...P('Harbour Master', 6, 2)], ['sign', ...P('Bridge Toll Booth', 4, 4)]
    ];
    if (st.pirate) spots.push(['pirate', st.pirate.x, st.pirate.z]);
    for (const [job, x, z] of spots) { if (natural(x, z) < 0.6 && job !== 'fisher') continue; const look = ['wall', 'pigeon', 'bin', 'bus', 'sign', 'statue', 'giant', 'picnic', 'kidtag'].includes(job) ? 'walker' : job; const e = person(st, R, look, x, z, { lineKey: job, special: job }); if (job === 'fisher') e.pos.y = Math.max(e.pos.y, 1.5); if (job === 'sign') e.signText = pick(R, SIGNS); if (job === 'kidtag') { e.outfit.size = K9.idx(W().size, 'tiny'); } if (job === 'giant') { e.scale = 5; e.r = 3; } if (job === 'statue') { e.outfit.color = 14; } }
    // thieves lurk in town (and underground)
    for (const [x, z] of [[-150, 232], [118, 226], [-232, 186], [272, 286], [UX + 20, UZ + 10]]) { const e = person(st, R, 'thief', x, z); e.thief = { state: 'lurk' }; if (x > 1000) e.pos.y = UY; }
    // shady sellers: one in a town alley, three in the underground market
    for (const [x, z, y] of [[-96, 168, null], [UX - 30, UZ - 20, UY], [UX - 22, UZ - 20, UY], [UX - 14, UZ - 20, UY]]) { const e = person(st, R, 'seller', x, z); if (y !== null) e.pos.y = y; e.seller = true; e.yaw = 0; }
    // bigfoot lives in the north-west woods
    const bf = person(st, R, 'walker', -340, -240, { lineKey: 'bigfoot', special: 'bigfoot' }); bf.outfit = Object.assign(bf.outfit, { color: 15, size: K9.idx(W().size, 'tall'), costume: 0, hat: K9.idx(W().hat, 'afro'), face: 0 }); bf.scale = 1.8; bf.r = 1;
  }
  K10.buildPeople = buildPeople;

  /* ---------------- animals ---------------- */
  function animalMesh(kind) {
    const THREE = T(), g = new THREE.Group(), P = (k, c, p, s, r, m) => K9.part(g, k, c, p, s, r, m), legs = [];
    const leg = (c, x, z, len, w) => { const l = new THREE.Group(); l.position.set(x, len, z); g.add(l); K9.part(l, 'cy', c, [0, -len / 2, 0], [w, len, w]); legs.push(l); };
    switch (kind) {
      case 'dog': P('s', '#d68a3a', [0, 0.55, 0], [0.32, 0.26, 0.5]); P('s', '#d68a3a', [0, 0.85, 0.42], [0.24, 0.22, 0.26]); P('s', '#5a3818', [0, 0.82, 0.66], [0.07, 0.06, 0.06]); for (const x of [-0.15, 0.15]) { P('s', '#5a3818', [x, 1.02, 0.36], [0.07, 0.16, 0.05], [0, 0, x * 2]); P('s', '#111', [x * 0.6, 0.92, 0.6], 0.04); } P('cy', '#d68a3a', [0, 0.7, -0.5], [0.05, 0.4, 0.05], [-0.8, 0, 0]); for (const [x, z] of [[-0.16, 0.3], [0.16, 0.3], [-0.16, -0.3], [0.16, -0.3]]) leg('#d68a3a', x, z, 0.4, 0.07); break;
      case 'cow': P('s', '#ffffff', [0, 1.15, 0], [0.7, 0.55, 1.05]); for (let i = 0; i < 4; i++) P('s', '#2d3436', [(i % 2 ? 0.45 : -0.4), 1.25 + (i % 2) * 0.1, -0.4 + i * 0.3], [0.25, 0.25, 0.3]); P('s', '#ffffff', [0, 1.4, 0.95], [0.38, 0.36, 0.42]); P('s', '#ffb3c6', [0, 1.28, 1.25], [0.28, 0.2, 0.15]); for (const x of [-0.2, 0.2]) { P('co', '#f5f0e1', [x, 1.75, 0.9], [0.05, 0.2, 0.05]); P('s', '#111', [x * 0.9, 1.5, 1.22], 0.05); } for (const [x, z] of [[-0.35, 0.6], [0.35, 0.6], [-0.35, -0.6], [0.35, -0.6]]) leg('#ffffff', x, z, 0.8, 0.12); break;
      case 'pig': P('s', '#ffb3c6', [0, 0.55, 0], [0.45, 0.4, 0.6]); P('s', '#ffb3c6', [0, 0.7, 0.55], [0.32, 0.3, 0.28]); P('cy', '#ff8fab', [0, 0.66, 0.82], [0.13, 0.08, 0.13], [Math.PI / 2, 0, 0]); for (const x of [-0.12, 0.12]) P('s', '#111', [x, 0.82, 0.78], 0.04); for (const [x, z] of [[-0.22, 0.3], [0.22, 0.3], [-0.22, -0.3], [0.22, -0.3]]) leg('#ffb3c6', x, z, 0.3, 0.09); break;
      case 'sheep': for (let i = 0; i < 7; i++) P('s', '#f5f6fa', [Math.sin(i) * 0.25, 0.8 + (i % 2) * 0.15, Math.cos(i) * 0.3], 0.32); P('s', '#2d3436', [0, 0.85, 0.55], [0.2, 0.22, 0.25]); for (const [x, z] of [[-0.2, 0.25], [0.2, 0.25], [-0.2, -0.25], [0.2, -0.25]]) leg('#2d3436', x, z, 0.5, 0.06); break;
      case 'chicken': P('s', '#ffffff', [0, 0.45, 0], [0.25, 0.25, 0.3]); P('s', '#ffffff', [0, 0.72, 0.18], 0.14); P('co', '#ffa502', [0, 0.7, 0.33], [0.04, 0.1, 0.04], [Math.PI / 2, 0, 0]); P('s', '#ff4757', [0, 0.88, 0.16], [0.04, 0.07, 0.08]); for (const x of [-0.06, 0.06]) leg('#ffa502', x, 0, 0.22, 0.025); break;
      case 'duck': P('s', '#ffe066', [0, 0.25, 0], [0.25, 0.2, 0.32]); P('s', '#ffe066', [0, 0.48, 0.2], 0.14); P('co', '#ff7f27', [0, 0.46, 0.36], [0.06, 0.14, 0.04], [Math.PI / 2, 0, 0]); break;
      case 'pigeon': P('s', '#95a5a6', [0, 0.18, 0], [0.12, 0.12, 0.18]); P('s', '#7f8c8d', [0, 0.32, 0.1], 0.08); P('co', '#2d3436', [0, 0.31, 0.19], [0.02, 0.05, 0.02], [Math.PI / 2, 0, 0]); break;
      case 'seagull': P('s', '#ffffff', [0, 0.2, 0], [0.14, 0.14, 0.24]); P('s', '#ffffff', [0, 0.34, 0.16], 0.09); P('co', '#ffd32a', [0, 0.33, 0.27], [0.025, 0.08, 0.025], [Math.PI / 2, 0, 0]); for (const x of [-1, 1]) P('s', '#b2bec3', [x * 0.26, 0.24, 0], [0.28, 0.03, 0.12]); break;
      case 'crab': P('s', '#e74c3c', [0, 0.18, 0], [0.32, 0.14, 0.24]); for (const x of [-1, 1]) { P('s', '#e74c3c', [x * 0.38, 0.22, 0.15], [0.12, 0.08, 0.1]); P('s', '#ffffff', [x * 0.08, 0.36, 0.1], 0.05); } for (let i = 0; i < 6; i++) P('cy', '#c0392b', [(i < 3 ? -1 : 1) * 0.32, 0.08, -0.12 + (i % 3) * 0.12], [0.02, 0.2, 0.02], [0, 0, (i < 3 ? -1 : 1) * 1.2]); break;
      case 'penguin': P('s', '#2d3436', [0, 0.55, 0], [0.32, 0.5, 0.3]); P('s', '#ffffff', [0, 0.5, 0.12], [0.24, 0.4, 0.22]); P('s', '#2d3436', [0, 1.05, 0], 0.24); P('co', '#ffa502', [0, 1.02, 0.25], [0.05, 0.12, 0.05], [Math.PI / 2, 0, 0]); for (const x of [-0.09, 0.09]) P('s', '#ffffff', [x, 1.1, 0.2], 0.05); for (const x of [-0.12, 0.12]) P('s', '#ffa502', [x, 0.05, 0.08], [0.08, 0.04, 0.12]); break;
      case 'bear': P('s', '#6d4c41', [0, 1.1, 0], [0.8, 0.7, 1.1]); P('s', '#6d4c41', [0, 1.5, 0.95], [0.45, 0.42, 0.42]); P('s', '#a1887f', [0, 1.4, 1.3], [0.2, 0.16, 0.14]); for (const x of [-0.25, 0.25]) { P('s', '#6d4c41', [x, 1.88, 0.88], 0.12); P('s', '#111', [x * 0.6, 1.6, 1.25], 0.05); } for (const [x, z] of [[-0.4, 0.6], [0.4, 0.6], [-0.4, -0.6], [0.4, -0.6]]) leg('#6d4c41', x, z, 0.7, 0.18); break;
      case 'cat': P('s', '#ff9f43', [0, 0.35, 0], [0.18, 0.18, 0.32]); P('s', '#ff9f43', [0, 0.55, 0.26], 0.15); for (const x of [-0.08, 0.08]) { P('co', '#ff9f43', [x, 0.72, 0.24], [0.05, 0.1, 0.03]); P('s', '#2ecc71', [x, 0.58, 0.39], 0.035); } P('cy', '#ff9f43', [0, 0.55, -0.32], [0.03, 0.45, 0.03], [-0.4, 0, 0]); for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]]) leg('#ff9f43', x, z, 0.2, 0.04); break;
      case 'dolphin': P('s', '#74b9ff', [0, 0.3, 0], [0.5, 0.45, 1.5]); P('s', '#dfe6e9', [0, 0.2, 0.1], [0.4, 0.3, 1.3]); P('cy', '#74b9ff', [0, 0.25, 1.3], [0.08, 0.5, 0.08], [Math.PI / 2, 0, 0]); P('co', '#74b9ff', [0, 0.75, -0.1], [0.08, 0.5, 0.25], [-0.4, 0, 0]); P('s', '#74b9ff', [0, 0.3, -1.4], [0.6, 0.06, 0.22]); for (const x of [-0.16, 0.16]) P('s', '#111', [x * 1.7, 0.45, 0.95], 0.05); break;
      case 'whale': P('s', '#5d6d7e', [0, 1, 0], [3, 2.2, 7]); P('s', '#dfe6e9', [0, 0.4, 0.5], [2.4, 1.2, 6]); P('s', '#5d6d7e', [0, 1, -7], [3.4, 0.3, 1.2]); for (const x of [-1.6, 1.6]) P('s', '#111', [x, 1.4, 4.6], 0.2); break;
      case 'frog': P('s', '#4cd137', [0, 0.15, 0], [0.18, 0.12, 0.2]); for (const x of [-0.08, 0.08]) P('s', '#ffffff', [x, 0.27, 0.1], 0.05); break;
      default: P('s', '#888', [0, 0.4, 0], 0.4);
    }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    g.userData.legs = legs; return g;
  }
  K10.animalMesh = animalMesh;
  const ANIMAL = { dog: { speed: 4.5, r: 0.6, sound: 'bark' }, cow: { speed: 1, r: 1.2, sound: 'moo', heavy: true }, pig: { speed: 1.5, r: 0.7, sound: 'fart' }, sheep: { speed: 1.4, r: 0.7, sound: 'moo' }, chicken: { speed: 3.5, r: 0.4, sound: 'cluck', flee: true }, duck: { speed: 1.2, r: 0.4, sound: 'quack', swim: true }, pigeon: { speed: 2, r: 0.3, sound: 'blip', flee: true, fly: true },
    seagull: { speed: 6, r: 0.4, sound: 'squeak', fly: true }, crab: { speed: 1.5, r: 0.5, sound: 'blip' }, penguin: { speed: 1.2, r: 0.6, sound: 'squeak' }, bear: { speed: 5, r: 1.2, sound: 'bigboom', heavy: true }, cat: { speed: 3, r: 0.4, sound: 'squeak', flee: true }, dolphin: { speed: 9, r: 1.4, sound: 'dolphin', swim: true }, whale: { speed: 3, r: 7, sound: 'moo', swim: true, heavy: true }, frog: { speed: 2, r: 0.3, sound: 'blip' } };
  function animal(st, R, kind, x, z, extra) { const d = ANIMAL[kind] || {}; const e = Object.assign({ kind: 'animal', a: kind, pos: new (T().Vector3)(x, d.swim ? waterAt(x, z) : heightAt(x, z), z), home: new (T().Vector3)(x, 0, z), vel: new (T().Vector3)(), yaw: R() * 6, t: R() * 10, fl: 0, r: d.r || 0.5, speed: d.speed || 2, roam: 12, target: null, heavy: !!d.heavy }, extra || {}); st.ents.push(e); return e; }
  K10.animal = animal;
  const waterAt = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r ? POND.y : SEA;
  K10.waterAt = waterAt;
  function landAt(R, x0, x1, z0, z1, minH) { for (let k = 0; k < 30; k++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (natural(x, z) > (minH || 2)) return [x, z]; } return [x0, z0]; }
  function seaAt(R, x0, x1, z0, z1) { for (let k = 0; k < 30; k++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (natural(x, z) < -5) return [x, z]; } return [x0, z0]; }
  function buildAnimals(rt, st, R) {
    for (const pen of st.pens) for (const k of pen.kinds) animal(st, R, k, pen.x + (R() - 0.5) * pen.rx * 1.4, pen.z + (R() - 0.5) * pen.rz * 1.4, { roam: pen.rx * 0.8, home: new (T().Vector3)(pen.x, 0, pen.z) });
    for (let i = 0; i < 10; i++) { const [x, z] = landAt(R, -380, 340, -300, 290, 3); animal(st, R, 'dog', x, z, { roam: 30 }); }
    for (const [x, z] of [[-196, 178], [-40, 232], [100, 205]]) animal(st, R, 'dog', x, z, { roam: 25 });
    for (const [x, z] of st.pigeonSpots) for (let i = 0; i < 10; i++) animal(st, R, 'pigeon', x + (R() - 0.5) * 20, z + (R() - 0.5) * 20, { roam: 14 });
    for (let i = 0; i < 10; i++) { const [x, z] = landAt(R, -150, 170, 140, 290); animal(st, R, 'pigeon', x, z, { roam: 20 }); }
    if (st.lake) for (let i = 0; i < 8; i++) { const a = R() * 6, r = R() * 14; animal(st, R, 'duck', st.lake.x + Math.cos(a) * r, st.lake.z + Math.sin(a) * r, { roam: 14, home: new (T().Vector3)(st.lake.x, 0, st.lake.z) }); }
    for (let i = 0; i < 16; i++) { const [x, z] = i < 8 ? [100 + R() * 160, 260 + R() * 90] : [-420 + R() * 140, 120 + R() * 160]; animal(st, R, 'seagull', x, z, { roam: 60, alt: 12 + R() * 15 }); }
    for (let i = 0; i < 14; i++) { const [x, z] = i < 6 ? landAt(R, -330, -290, 210, 250, 0.2) : i < 10 ? landAt(R, 380, 560, 420, 560, 0.2) : landAt(R, -650, -590, -175, -145, 0.2); animal(st, R, 'crab', x, z, { roam: 10 }); }
    for (const [x, z] of [[160, -280], [-150, -300]]) animal(st, R, 'bear', x, z, { roam: 50 });
    for (let i = 0; i < 8; i++) { const [x, z] = landAt(R, -150, 170, 140, 290); animal(st, R, 'cat', x, z, { roam: 12 }); }
    for (let i = 0; i < 7; i++) { const [x, z] = seaAt(R, 380, 520, -120, 380); animal(st, R, 'dolphin', x, z, { roam: 60 }); }
    for (let i = 0; i < 3; i++) { const [x, z] = seaAt(R, -560, -470, -60, 260); animal(st, R, 'dolphin', x, z, { roam: 60 }); }
    animal(st, R, 'whale', -220, 520, { roam: 100 });
    for (let i = 0; i < 6; i++) { const a = R() * 6; animal(st, R, 'frog', st.lake.x + Math.cos(a) * 23, st.lake.z + Math.sin(a) * 23, { roam: 6 }); }
  }
  K10.buildAnimals = buildAnimals;

  /* =====================================================================
   * THINGS THAT LIVE IN THE WORLD: updates every frame (near ones often, far ones rarely)
   * ===================================================================== */
  const UX = 1500, UZ = 0, UY = -60;
  K10.UNDER = { x: UX, z: UZ, y: UY };
  const V3 = (x, y, z) => new (T().Vector3)(x, y, z);
  const ppos = rt => rt.player && !rt.player.destroyed ? rt.player.node.getWorldPosition(new (T().Vector3)()) : new (T().Vector3)();
  const groundAt = (x, z) => x > 1200 ? UY : Math.max(heightAt(x, z), deckAt(x, z));
  K10.groundAt = groundAt;
  K9.waterLevel = (x, z) => x > 1200 ? -999 : K10.waterAt ? K10.waterAt(x, z) : SEA;
  // the grab/punch interface for the bubble courier
  K9.entityProviders.push((rt, point, radius) => { const st = rt.w12 && rt.w12.w; if (!st) return []; const out = []; for (const e of st.near) { if (e.pos.distanceTo(point) < radius + e.r) out.push(proxy(rt, st, e)); } return out; });
  function proxy(rt, st, e) {
    return { kind: e.kind, heavy: e.heavy || (e.scale || 1) > 1.5, r: e.r, get pos() { return e.pos.clone().add(V3(0, e.kind === 'person' ? 0.9 * (e.scale || 1) : 0.5, 0)); }, get gone() { return !!e.gone; }, vel: e.vel,
      grab(get) { if (e.heavy || (e.scale || 1) > 1.5) return; e.grabbed = get; e.fl = Math.max(e.fl, 1); if (e.kind === 'animal') { sfx(rt, ANIMAL[e.a] ? ANIMAL[e.a].sound : 'squeak', 0.8, e.pos); if (e.a === 'dog' && !e.tamed) tame(rt, st, e); if (e.a === 'dog' && e.mission) { e.mission = null; toast(rt, '🐶 You stopped the dog! Good catch.', 2); } } else { say(rt, e, pick(Math.random, ['HEY!', 'Put me down!', 'Wheee!', 'Whoa whoa whoa!'])); } },
      release(vel) { if (!e.grabbed) return; e.grabbed = null; e.fl = 2.5; e.flv = vel ? V3(clamp(vel.x, -20, 20), clamp(vel.y, -20, 20) + 2, clamp(vel.z, -20, 20)) : V3(0, 0, 0); },
      hit(imp, ko) { knockEnt(rt, st, e, imp, ko); } };
  }
  function knockEnt(rt, st, e, imp, ko) {
    if (e.scale && e.scale > 2) { say(rt, e, 'HEH. THAT TICKLES.'); return; }
    e.fl = Math.max(ko ? 3.2 : 2.2, imp.y / 10 + 1.4); e.flv = imp.clone(); e.ko = !!ko; e.spin = V3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9); e.q = null;
    sfx(rt, e.kind === 'animal' ? (ANIMAL[e.a] || {}).sound || 'squeak' : (Math.random() < 0.5 ? 'oof' : 'waah'), 0.7, e.pos);
    if (e.thief && e.thief.state === 'flee') dropLoot(rt, st, e);
    if (e.kind === 'person' && Math.random() < 0.5) setTimeout(() => say(rt, e, pick(Math.random, ['OW!', 'Rude!', 'My wobbles!', 'I\'m telling my mum!', 'Was that necessary?!'])), 900);
  }
  K10.knockEnt = knockEnt;
  /** speech bubbles */
  function say(rt, e, text, secs) {
    if (!e.ch && e.kind !== 'animal') return; e.bubble = { text, until: rt.time + (secs || 3) };
    if (K9.babble && rt.camera.position.distanceTo(e.pos) < 25) K9.babble(e.pitch || 1, Math.min(6, 2 + Math.floor(text.length / 8)), 0.05, /!/.test(text) ? 'angry' : 'happy');
  }
  K10.say = say;
  function bubbles(rt, st) {
    const ui = rt.kit.ui, [W2, H2] = K9.uiSize(rt);
    for (const e of st.near) {
      const b = e.bubble; if (!b || rt.time > b.until) { if (e.bubEl) { e.bubEl.remove(); e.bubEl = null; } if (b) e.bubble = null; continue; }
      if (!e.bubEl) { e.bubEl = mk('div', 'w12-say', ''); ui.appendChild(e.bubEl); }
      if (e.bubEl.textContent !== b.text) e.bubEl.textContent = b.text;
      const head = e.ch ? e.ch.head.position.clone() : e.pos.clone(); head.y += 0.9 * (e.scale || 1);
      const v = head.project(rt.camera); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      e.bubEl.style.display = vis ? '' : 'none'; e.bubEl.style.left = ((v.x + 1) / 2 * W2) + 'px'; e.bubEl.style.top = ((1 - v.y) / 2 * H2) + 'px';
    }
    for (const e of st.wasNear || []) if (!st.nearSet.has(e) && e.bubEl) { e.bubEl.remove(); e.bubEl = null; }
  }

  /* ---------------- people ---------------- */
  function moveTo(e, x, z, speed, dt) { const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz); if (d < 0.05) { e.vel.set(0, 0, 0); return true; } const s = Math.min(speed, d / Math.max(dt, 1e-3)); e.vel.set(dx / d * s, 0, dz / d * s); e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.yaw = Math.atan2(dx, dz); return d < 0.3; }
  function personTick(rt, st, e, dt, me, near) {
    e.t += dt; const s8 = K8.state ? K8.state(rt) : {}, heat = Math.floor(s8.heat || 0), job = e.special || e.job;
    let targets = null, mode = 'walk', emote = null, props = null;
    if (e.grabbed) { const h = e.grabbed(); if (h) { e.pos.lerp(h.clone().add(V3(0, -0.9, 0)), Math.min(1, dt * 14)); e.vel.set(0, 0, 0); } return { flop: true }; }
    if (e.fl > 0) { e.fl -= dt; const v = e.flv || V3(); v.y -= 20 * dt; e.pos.addScaledVector(v, dt); const g = groundAt(e.pos.x, e.pos.z) + 0.3; if (e.pos.y < g) { e.pos.y = g; v.y = Math.abs(v.y) > 3 ? -v.y * 0.35 : 0; v.x *= 0.7; v.z *= 0.7; if (e.spin) e.spin.multiplyScalar(0.6); } if (e.fl <= 0) { e.ko = false; e.pos.y = groundAt(e.pos.x, e.pos.z); e.q = null; } return { flop: true }; }
    e.pos.y = groundAt(e.pos.x, e.pos.z);
    const dMe = Math.hypot(me.x - e.pos.x, me.z - e.pos.z);
    // say something when you walk up
    if (near && dMe < 6 && rt.time > (e.sayT || 0) && e.lines) { e.sayT = rt.time + 9 + Math.random() * 6; say(rt, e, pick(Math.random, e.lines)); }
    if (e.thief) return thiefTick(rt, st, e, dt, me, dMe);
    if (e.seller) { e.yaw = Math.atan2(me.x - e.pos.x, me.z - e.pos.z); e.vel.set(0, 0, 0); if (dMe < 8) targets = [null, e.pos.clone().add(V3(Math.sin(e.yaw) * 0.6, 1.6 + Math.sin(e.t * 6) * 0.15, Math.cos(e.yaw) * 0.6))]; return { targets }; }
    switch (job) {
      case 'police': {
        if (heat >= 1 && dMe < 40 && me.x < 1200 === e.pos.x < 1200) { moveTo(e, me.x, me.z, 5.6, dt); if (dMe < 1.4 && !rt.kit.driving && rt.time > (e.tackleT || 0)) { e.tackleT = rt.time + 4; if (K8.busted) K8.busted(rt); } if (rt.time > (e.shoutT || 0)) { e.shoutT = rt.time + 4; say(rt, e, pick(Math.random, ['STOP RIGHT THERE!', 'HALT, WOBBLER!', 'You\'re nicked!'])); } }
        else { const p = e.patrol; p.a += dt * p.speed / p.r; moveTo(e, p.cx + Math.cos(p.a) * p.r, p.cz + Math.sin(p.a) * p.r, p.speed, dt); }
        break; }
      case 'sweeper': walkRoute(e, dt); targets = sweepArms(e); if (near && Math.random() < dt * 0.8) rt.burst(e.pos.clone().add(V3(Math.sin(e.yaw) * 0.8, 0.1, Math.cos(e.yaw) * 0.8)), 'dust'); props = 'broom'; break;
      case 'guard': {
        const c = e.cross, ph = (rt.time % 20) / 20; c.phase = ph; const out = ph > 0.3 && ph < 0.75;
        st.crossBlock = out ? { x: c.x, z: c.z } : null;
        moveTo(e, c.x - 7 + (out ? 7 : 0), c.z - 7.5, 2, dt); e.yaw = out ? Math.PI / 2 : 0; if (out) targets = [null, e.pos.clone().add(V3(0, 2.1, 0.3))]; props = 'stop'; break; }
      case 'kid': { const g = e.kidOf, c = g.cross, ph = c.phase, across = ph > 0.38 && ph < 0.7, back = ph >= 0.7 || ph < 0.3; const side = (Math.floor(rt.time / 20) % 2) ? 1 : -1; const tz = c.z + (across ? side * 9 : back ? side * 9 : -side * 9) * 1; moveTo(e, c.x - 8 + e.slot * 1.2, across ? c.z + side * 9 : tz, across ? 2.2 : 1.4, dt); emote = across ? null : (e.slot % 3 === 0 ? 'wave' : null); break; }
      case 'sleeper': mode = e.awake && rt.time < e.awake ? 'walk' : 'lie'; e.vel.set(0, 0, 0); e.yaw = e.bench[2]; if (mode === 'lie') { e.pos.set(e.bench[0], groundAt(e.bench[0], e.bench[1]) + 0.45, e.bench[1]); props = 'paper'; if (near && rt.time > (e.zT || 0)) { e.zT = rt.time + 4; say(rt, e, 'Zzz…', 2); if (dMe < 15) sfx(rt, 'snore', 0.5, e.pos); } } break;
      case 'worker': e.vel.set(0, 0, 0); targets = [null, e.pos.clone().add(V3(Math.sin(e.yaw) * 0.5, 1.2 + Math.abs(Math.sin(e.t * 5)) * 0.7, Math.cos(e.yaw) * 0.5))]; props = 'hammer'; if (near && dMe < 30 && Math.sin(e.t * 5) > 0.97) sfx(rt, 'bonk', 0.25, e.pos); break;
      case 'chef': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.3, 1.5 + Math.abs(Math.sin(e.t * 3)) * 0.3, 0.4)), e.pos.clone().add(V3(0.3, 1.5 + Math.abs(Math.sin(e.t * 3)) * 0.3, 0.4))]; props = 'pizza'; break;
      case 'vendor': case 'surfer': case 'scientist': case 'mayor': e.vel.set(0, 0, 0); if (dMe < 12) { e.yaw = Math.atan2(me.x - e.pos.x, me.z - e.pos.z); emote = Math.sin(e.t * 0.5) > 0.6 ? 'wave' : null; } break;
      case 'fisher': e.vel.set(0, 0, 0); e.yaw = Math.PI / 2; targets = [null, e.pos.clone().add(V3(0.8, 1.6, 0))]; props = 'rod'; if (near && rt.time > (e.catchT || (e.catchT = rt.time + 10 + Math.random() * 20))) { e.catchT = rt.time + 20 + Math.random() * 30; say(rt, e, pick(Math.random, ['Another boot!', 'A FISH! …no, a sock.', 'Got one! It\'s… a teapot?'])); sfx(rt, 'splash', 0.5, e.pos); } break;
      case 'lifeguard': e.vel.set(0, 0, 0); e.yaw = Math.PI / 2 + Math.sin(e.t * 0.4) * 0.8; targets = [e.pos.clone().add(V3(Math.sin(e.yaw) * 0.4 - 0.1, 1.25, Math.cos(e.yaw) * 0.4)), e.pos.clone().add(V3(Math.sin(e.yaw) * 0.4 + 0.1, 1.25, Math.cos(e.yaw) * 0.4))]; break;
      case 'farmer': { let ch = e.chase; if (!ch || ch.gone || ch.pos.distanceTo(e.pos) > 40) ch = e.chase = st.ents.find(a => a.a === 'chicken' && a.pos.distanceTo(e.pos) < 40); if (ch) { moveTo(e, ch.pos.x, ch.pos.z, 3.2, dt); targets = [e.pos.clone().add(V3(-0.4, 1.4, 0.6).applyAxisAngle(V3(0, 1, 0), e.yaw)), e.pos.clone().add(V3(0.4, 1.4, 0.6).applyAxisAngle(V3(0, 1, 0), e.yaw))]; if (rt.time > (e.yell || 0) && near) { e.yell = rt.time + 6; say(rt, e, 'Get back here, chicken!'); } } break; }
      case 'jogger': { e.ja = (e.ja || 0) + dt * 4 / 30; moveTo(e, e.home.x + Math.cos(e.ja) * 30, e.home.z + Math.sin(e.ja) * 30, 4.2, dt); break; }
      case 'musician': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.2, 1, 0.45).applyAxisAngle(V3(0, 1, 0), e.yaw)), e.pos.clone().add(V3(0.2, 0.75 + Math.sin(e.t * 12) * 0.12, 0.45).applyAxisAngle(V3(0, 1, 0), e.yaw))]; props = 'guitar'; if (near && dMe < 18 && Math.random() < dt * 2) { sfx(rt, 'blip', 0.3, e.pos); } if (near && rt.time > (e.noteT || 0)) { e.noteT = rt.time + 2.5; say(rt, e, pick(Math.random, ['♪ ♫ ♪', '🎵 La la laaa 🎵', '♫ Wobble wobble ♫']), 2); } break;
      case 'painter': e.vel.set(0, 0, 0); targets = [null, e.pos.clone().add(V3(Math.sin(e.t * 2) * 0.3, 1.4 + Math.cos(e.t * 3) * 0.3, 0.7).applyAxisAngle(V3(0, 1, 0), e.yaw))]; props = 'easel'; break;
      case 'tourist': e.vel.set(0, 0, 0); if (dMe < 15) e.yaw = Math.atan2(me.x - e.pos.x, me.z - e.pos.z); targets = [e.pos.clone().add(V3(-0.15, 1.3, 0.45).applyAxisAngle(V3(0, 1, 0), e.yaw)), e.pos.clone().add(V3(0.15, 1.3, 0.45).applyAxisAngle(V3(0, 1, 0), e.yaw))]; props = 'camera'; if (near && dMe < 15 && rt.time > (e.flashT || 0)) { e.flashT = rt.time + 3 + Math.random() * 3; rt.burst(e.pos.clone().add(V3(Math.sin(e.yaw) * 0.6, 1.35, Math.cos(e.yaw) * 0.6)), 'sparks'); sfx(rt, 'blip', 0.4, e.pos); } break;
      case 'firefighter': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.2, 1.1, 0.6)), e.pos.clone().add(V3(0.2, 1.1, 0.6))]; if (near && Math.random() < dt * 4) rt.burst(e.pos.clone().add(V3(0, 1, 3)), 'splash'); break;
      case 'dancer': e.vel.set(0, 0, 0); emote = 'dance'; break;
      case 'mime': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.5, 1.3 + Math.sin(e.t * 2) * 0.3, 0.5)), e.pos.clone().add(V3(0.5, 1.3 + Math.cos(e.t * 2) * 0.3, 0.5))]; break;
      case 'clown': e.vel.set(0, 0, 0); props = 'balloons'; targets = [null, e.pos.clone().add(V3(0.4, 1.8, 0.2))]; if (near && dMe < 6 && rt.time > (e.honk || 0)) { e.honk = rt.time + 5; sfx(rt, 'clown', 0.7, e.pos); } break;
      case 'magician': e.vel.set(0, 0, 0); targets = [null, e.pos.clone().add(V3(0.4, 1.4 + Math.abs(Math.sin(e.t)) * 0.5, 0.5))]; if (near && rt.time > (e.magT || 0)) { e.magT = rt.time + 7; rt.burst(e.pos.clone().add(V3(0.4, 2, 0.5)), 'sparks'); sfx(rt, 'magic', 0.4, e.pos); } break;
      case 'knight': { e.ka = (e.ka || 0) + dt * 0.12; moveTo(e, e.home.x + Math.cos(e.ka) * 8, e.home.z + Math.sin(e.ka) * 8, 1.2, dt); props = 'sword'; break; }
      case 'cowboy': e.vel.set(0, 0, 0); targets = [null, e.pos.clone().add(V3(Math.cos(e.t * 6) * 0.6, 2.2, Math.sin(e.t * 6) * 0.6))]; break;
      case 'alien': e.vel.set(0, 0, 0); emote = Math.sin(e.t) > 0.5 ? 'wave' : null; break;
      case 'skier': e.vel.set(0, 0, 0); props = 'skis'; break;
      case 'gym': e.vel.set(0, 0, 0); { const up = Math.abs(Math.sin(e.t * 1.6)); targets = [e.pos.clone().add(V3(-0.4, 1.1 + up * 1.1, 0.1)), e.pos.clone().add(V3(0.4, 1.1 + up * 1.1, 0.1))]; props = 'dumbbell'; } break;
      case 'yoga': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.1, 2.3, 0)), e.pos.clone().add(V3(0.1, 2.3, 0))]; break;
      case 'pirate': mode = 'lie'; e.vel.set(0, 0, 0); if (near && rt.time > (e.zT || 0)) { e.zT = rt.time + 4; say(rt, e, 'Arr… zzz…', 2); } break;
      case 'picnic': mode = 'sit'; e.vel.set(0, 0, 0); break;
      case 'giant': mode = 'sit'; e.vel.set(0, 0, 0); targets = [null, e.pos.clone().add(V3(0, (1.6 + Math.abs(Math.sin(e.t * 0.5)) * 1.2) * 5, 2))]; break;
      case 'statue': { e.vel.set(0, 0, 0); const look = new (T().Vector3)(); rt.camera.getWorldDirection(look); const to = e.pos.clone().sub(rt.camera.position).normalize(); if (look.dot(to) < 0.2 && dMe > 3 && dMe < 30) { moveTo(e, me.x, me.z, 1.6, dt); e.vel.set(0, 0, 0); } else e.yaw = Math.atan2(me.x - e.pos.x, me.z - e.pos.z); break; }
      case 'kidtag': { if (!e.tgt || e.pos.distanceTo(e.tgt) < 1) e.tgt = e.home.clone().add(V3((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16)); moveTo(e, e.tgt.x, e.tgt.z, 3, dt); break; }
      case 'wall': { e.wt = (e.wt || 0) + dt; const k = e.wt % 4; if (k < 2) moveTo(e, e.home.x + k * 1.2, e.home.z, 1.2, dt); else if (k < 2.05 && !e.bonked) { e.bonked = true; knockEnt(rt, st, e, V3(-3, 3, 0), false); sfx(rt, 'bonk', 0.6, e.pos); } else if (k > 3.5) { e.bonked = false; e.pos.x = e.home.x; } break; }
      case 'pigeon': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.6, 1.6 + Math.sin(e.t * 9) * 0.3, 0.3)), e.pos.clone().add(V3(0.6, 1.6 + Math.cos(e.t * 9) * 0.3, 0.3))]; if (near && rt.time > (e.yell || 0)) { e.yell = rt.time + 5; say(rt, e, pick(Math.random, SAYS.pigeon)); } break;
      case 'bin': e.vel.set(0, 0, 0); props = 'bin'; break;
      case 'bus': mode = 'sit'; e.vel.set(0, 0, 0); props = 'busstop'; break;
      case 'sign': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.2, 2.4, 0.2)), e.pos.clone().add(V3(0.2, 2.4, 0.2))]; props = 'sign'; if (dMe < 15) e.yaw = Math.atan2(me.x - e.pos.x, me.z - e.pos.z); break;
      case 'yeti': { if (dMe < 14 && rt.time > (e.roarT || 0)) { e.roarT = rt.time + 8; say(rt, e, 'ROOOAR!'); sfx(rt, 'moo', 1, e.pos); rt.shakeAmt = 0.3; rt.shakeDur = rt.shakeT = 0.5; } if (dMe < 14) { moveTo(e, me.x, me.z, 3, dt); if (dMe < 2.2 && K9.startRagdoll) { K9.startRagdoll(rt, 2.5, (me.x - e.pos.x) * 6, 9, (me.z - e.pos.z) * 6, { ko: true }); } } else moveTo(e, e.home.x, e.home.z, 1.5, dt); break; }
      case 'bigfoot': { if (dMe < 35) { const ax = e.pos.x - me.x, az = e.pos.z - me.z, l = Math.hypot(ax, az) || 1; moveTo(e, e.pos.x + ax / l * 5, e.pos.z + az / l * 5, 7, dt); } else e.vel.set(0, 0, 0); break; }
      case 'elder': walkRoute(e, dt, 0.35); props = 'cane'; break;
      default: if (e.walk) walkRoute(e, dt); else e.vel.set(0, 0, 0);
    }
    return { targets, mode, emote, props };
  }
  function walkRoute(e, dt, slow) {
    const w = e.walk; if (!w) { e.vel.set(0, 0, 0); return; }
    if (w.ln) {
      const ln = w.ln, c = K10.lineCum(ln), tot = c[c.length - 1], v = slow || w.speed; w.s += w.dir * v * dt;
      if (w.s > tot) { if (ln.loop) w.s -= tot; else { w.s = tot; w.dir = -1; } } if (w.s < 0) { if (ln.loop) w.s += tot; else { w.s = 0; w.dir = 1; } }
      while (w.i < c.length - 2 && c[w.i + 1] < w.s) w.i++; while (w.i > 0 && c[w.i] > w.s) w.i--;
      const [x1, z1] = ln.pts[w.i], [x2, z2] = ln.pts[w.i + 1], len = (c[w.i + 1] - c[w.i]) || 1, u = (w.s - c[w.i]) / len, off = 6.6 * w.side;
      moveTo(e, lerp(x1, x2, u) + (z2 - z1) / len * off, lerp(z1, z2, u) - (x2 - x1) / len * off, v * 1.5, dt); return;
    }
    const [x1, z1, x2, z2] = w.r, len = Math.hypot(x2 - x1, z2 - z1) || 1;
    w.t += w.dir * (slow || w.speed) * dt / len; if (w.t > 1) { w.t = 1; w.dir = -1; } if (w.t < 0) { w.t = 0; w.dir = 1; }
    const nx = (z2 - z1) / len, nz = -(x2 - x1) / len, off = 7.2 * w.side;
    const tx = lerp(x1, x2, w.t) + nx * off, tz = lerp(z1, z2, w.t) + nz * off;
    moveTo(e, tx, tz, (slow || w.speed) * 1.5, dt);
  }
  function sweepArms(e) { const f = V3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), sw = Math.sin(e.t * 4) * 0.4, r2 = V3(f.z, 0, -f.x); return [e.pos.clone().add(V3(0, 0.9, 0)).addScaledVector(f, 0.5).addScaledVector(r2, sw), e.pos.clone().add(V3(0, 0.55, 0)).addScaledVector(f, 0.8).addScaledVector(r2, sw * 1.3)]; }
  /** thieves: sneak up, snatch your package, run */
  function thiefTick(rt, st, e, dt, me, dMe) {
    const s8 = K8.state ? K8.state(rt) : {}, j = s8.job, th = e.thief;
    const holding = j && j.o && !j.o.destroyed && (j.carried || (rt.c12 && rt.c12.hands.some(h => h && h.body === j.o.body)));
    if (th.state === 'lurk') { if (!e.tgt || e.pos.distanceTo(e.tgt) < 1) e.tgt = e.home.clone().add(V3((Math.random() - 0.5) * 20, 0, (Math.random() - 0.5) * 20)); moveTo(e, e.tgt.x, e.tgt.z, 0.8, dt); if (holding && dMe < 28 && !j.thief && rt.time > (th.cool || 0)) { th.state = 'dash'; say(rt, e, 'Ooh, shiny package!'); } }
    else if (th.state === 'dash') { if (!holding) { th.state = 'lurk'; } else { moveTo(e, me.x, me.z, 9.2, dt); if (dMe < 1.3) steal(rt, st, e, j); } }
    else if (th.state === 'flee') {
      if (!j || j.thief !== e || j.o.destroyed) { th.state = 'lurk'; } else {
        const ax = e.pos.x - me.x, az = e.pos.z - me.z, l = Math.hypot(ax, az) || 1; let tx = e.pos.x + ax / l * 6, tz = e.pos.z + az / l * 6; tx = clamp(tx, -HALF + 20, HALF - 20); tz = clamp(tz, -HALF + 20, HALF - 20); if (e.pos.x > 1200) { tx = clamp(tx, UX - 110, UX + 110); tz = clamp(tz, UZ - 70, UZ + 70); }
        moveTo(e, tx, tz, dMe > 60 ? 4 : 8.4, dt);
        const b = j.o.body; if (b) { b.position.set(e.pos.x, e.pos.y + 2.1, e.pos.z); b.velocity.set(0, 0, 0); } j.o.node.position.set(e.pos.x, e.pos.y + 2.1, e.pos.z);
        if (rt.time > (th.taunt || 0)) { th.taunt = rt.time + 5; say(rt, e, pick(Math.random, ['Mine now!', 'Catch me if you can!', 'Nyah nyah!', 'Finders keepers!'])); }
        if (dMe > 220) { dropLoot(rt, st, e); }
      }
      return { targets: [e.pos.clone().add(V3(-0.3, 2, 0.1)), e.pos.clone().add(V3(0.3, 2, 0.1))] };
    }
    return {};
  }
  function steal(rt, st, e, j) {
    const C2 = C(); j.carried = false; if (rt.c12 && K9.releaseAll) K9.releaseAll(rt);
    j.thief = e; j.phase = 'pickup'; const b = j.o.body; if (b) { e.savedType = b.type; b.type = C2.Body.KINEMATIC; b.velocity.set(0, 0, 0); }
    e.thief.state = 'flee'; sfx(rt, 'scratch'); banner(rt, '🦹 THIEF!', 1.6); toast(rt, 'A thief grabbed your package! Tackle him (dive, punch or drive into him) to get it back!', 4);
    if (K8.heat) { /* the police don't care about thieves. typical. */ }
  }
  function dropLoot(rt, st, e) {
    const s8 = K8.state ? K8.state(rt) : {}, j = s8.job; e.thief.state = 'lurk'; e.thief.cool = rt.time + 40;
    if (!j || j.thief !== e) return; j.thief = null; const b = j.o.body; if (b) { b.type = e.savedType !== undefined ? e.savedType : C().Body.DYNAMIC; b.position.set(e.pos.x, e.pos.y + 1.5, e.pos.z); b.velocity.set(0, 5, 0); b.wakeUp && b.wakeUp(); }
    toast(rt, '📦 You got your package back!', 2); sfx(rt, 'yay');
  }

  /* ---------------- animals ---------------- */
  function tame(rt, st, e) { e.tamed = rt.time; e.mission = null; e.missionAt = rt.time + 9 + Math.random() * 8; toast(rt, '🐶 A new best friend! (Keep an eye on it…)', 2.5); sfx(rt, 'bark'); }
  function animalTick(rt, st, e, dt, me, near) {
    e.t += dt; const d = ANIMAL[e.a] || {}, dMe = Math.hypot(me.x - e.pos.x, me.z - e.pos.z);
    if (e.grabbed) { const h = e.grabbed(); if (h) e.pos.lerp(h.clone().add(V3(0, -0.4, 0)), Math.min(1, dt * 14)); return; }
    if (e.ufo) { e.pos.y += (e.ufo.up ? 3 : -6) * dt; e.pos.y = clamp(e.pos.y, groundAt(e.pos.x, e.pos.z), e.ufo.top); return; }
    if (e.fl > 0) { e.fl -= dt; const v = e.flv || V3(); v.y -= 20 * dt; e.pos.addScaledVector(v, dt); const g = (d.swim ? waterAt(e.pos.x, e.pos.z) - 0.2 : groundAt(e.pos.x, e.pos.z)); if (e.pos.y < g) { e.pos.y = g; v.y = Math.abs(v.y) > 3 ? -v.y * 0.35 : 0; v.x *= 0.7; v.z *= 0.7; } return; }
    let speed = 0, tx = e.pos.x, tz = e.pos.z;
    if (e.a === 'dog' && e.tamed) {
      if (!e.mission && rt.time > e.missionAt) { const b = nearestBomb(st, e.pos); if (b) { e.mission = b; say(rt, e, '❗'); sfx(rt, 'bark'); toast(rt, '🐶 Uh oh… your dog just had an IDEA. It\'s running to the ' + b.name + '!', 4); } else e.missionAt = rt.time + 20; }
      if (e.mission) { tx = e.mission.x; tz = e.mission.z; speed = 9.5; if (Math.hypot(tx - e.pos.x, tz - e.pos.z) < 4) { lightBomb(rt, st, e.mission, e); e.mission = null; e.tamed = 0; e.sooty = true; } }
      else if (dMe > 3) { tx = me.x; tz = me.z; speed = Math.min(8, dMe * 1.5); } if (near && rt.time > (e.heart || 0)) { e.heart = rt.time + 3; e.bubble = { text: e.mission ? '💣' : '❤️', until: rt.time + 1.5 }; }
    } else if (e.a === 'dolphin' && st.riding && st.riding.e === e) return;
    else if (e.a === 'bear' && dMe < 16 && !e.calm) { tx = me.x; tz = me.z; speed = d.speed; if (rt.time > (e.roar || 0)) { e.roar = rt.time + 6; sfx(rt, 'moo', 0.9, e.pos); e.bubble = { text: 'RAWR!', until: rt.time + 1.5 }; } if (dMe < 2 && K9.startRagdoll) { K9.startRagdoll(rt, 2.5, (me.x - e.pos.x) * 5, 8, (me.z - e.pos.z) * 5, { ko: true }); e.calm = true; setTimeout(() => { e.calm = false; }, 15000); } }
    else if (e.a === 'crab' && dMe < 1.3 && rt.time > (e.pinch || 0) && K9.startRagdoll && !rt.kit.driving) { e.pinch = rt.time + 6; K9.startRagdoll(rt, 1, 0, 4, 0, {}); toast(rt, '🦀 PINCH!', 1); sfx(rt, 'squeak'); }
    else if (d.flee && dMe < (e.a === 'pigeon' ? 7 : 6)) { const ax = e.pos.x - me.x, az = e.pos.z - me.z, l = Math.hypot(ax, az) || 1; tx = e.pos.x + ax / l * 5; tz = e.pos.z + az / l * 5; speed = d.speed; if (e.a === 'pigeon') e.flyUp = 3; }
    else { if (!e.target || Math.hypot(e.target.x - e.pos.x, e.target.z - e.pos.z) < 1 || rt.time > (e.retarget || 0)) { e.retarget = rt.time + 3 + Math.random() * 6; const a = Math.random() * Math.PI * 2, r = Math.random() * e.roam; e.target = V3(e.home.x + Math.cos(a) * r, 0, e.home.z + Math.sin(a) * r); e.rest = Math.random() < 0.4; } if (!e.rest) { tx = e.target.x; tz = e.target.z; speed = d.speed * (d.fly ? 1 : 0.4); } }
    if (speed > 0) { const dx = tx - e.pos.x, dz = tz - e.pos.z, l = Math.hypot(dx, dz); if (l > 0.1) { e.vel.set(dx / l * speed, 0, dz / l * speed); e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; let dy = Math.atan2(dx, dz) - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; e.yaw += dy * Math.min(1, dt * 6); } } else e.vel.set(0, 0, 0);
    if (d.swim) { const ground = groundAt(e.pos.x, e.pos.z), wl = waterAt(e.pos.x, e.pos.z); if (ground > wl - 0.8) { e.pos.x -= e.vel.x * dt * 2; e.pos.z -= e.vel.z * dt * 2; e.target = null; } e.pos.y = wl - (e.a === 'duck' ? 0.05 : 0.3); if (e.a === 'dolphin') { e.jump = (e.jump || 0) - dt; if (e.jump < -6 - Math.random() * 6) e.jump = 1.4; if (e.jump > 0) e.pos.y = SEA + Math.sin((1.4 - e.jump) / 1.4 * Math.PI) * 4; } if (e.a === 'whale' && Math.random() < dt * 0.05 && near) rt.burst(e.pos.clone().add(V3(0, 3, 3)), 'splash'); }
    else if (d.fly) { const alt = e.alt || 0; if (e.a === 'pigeon') { e.flyUp = Math.max(0, (e.flyUp || 0) - dt); e.pos.y = groundAt(e.pos.x, e.pos.z) + (e.flyUp > 0 ? 4 * Math.min(1, e.flyUp) : 0); } else { e.ga = (e.ga || Math.random() * 6) + dt * 0.25; e.pos.x = e.home.x + Math.cos(e.ga) * e.roam; e.pos.z = e.home.z + Math.sin(e.ga) * e.roam; e.yaw = e.ga + Math.PI; e.pos.y = Math.max(groundAt(e.pos.x, e.pos.z), SEA) + alt; } }
    else e.pos.y = groundAt(e.pos.x, e.pos.z);
    if (near && dMe < 8 && rt.time > (e.snd || 0) && Math.random() < dt * 0.3) { e.snd = rt.time + 6; sfx(rt, d.sound || 'squeak', 0.6, e.pos); if (e.a === 'cow') e.bubble = { text: 'MOO.', until: rt.time + 1.5 }; }
  }
  function nearestBomb(st, p) { let best = null, bd = 1e9; for (const b of st.bombs) { if (b.cool) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } } return best; }
  /** the dog (or anyone) sets off a mega bomb */
  function lightBomb(rt, st, b, by) {
    if (b.cool || b.fuse) return; b.fuse = 3; sfx(rt, 'drumroll', 1, V3(b.x, 0, b.z)); toast(rt, '💣 BEEP… BEEP… BEEP…', 2.5);
    void by;
  }
  K10.lightBomb = lightBomb;
  function megaBoom(rt, st, b) {
    const THREE = T(), at = V3(b.x, (b.y || heightAt(b.x, b.z)) + 3, b.z);
    b.fuse = 0; b.cool = rt.time + 120; if (b.mesh) { b.mesh.visible = false; b.mesh.userData.hidden = true; }
    if (K9.comicBoom) K9.comicBoom(rt, at, 26, true);
    banner(rt, '💥 MEGA BOMB! 💥', 3); sfx(rt, 'airhorn', 0.6);
    // everything nearby goes flying
    const me = ppos(rt), dm = me.distanceTo(at);
    if (dm < 90 && K9.startRagdoll) { const dir = me.clone().sub(at); dir.y = 0; if (dir.lengthSq() < 1e-3) dir.set(1, 0, 0); dir.normalize(); const f = 1 - dm / 90 * 0.6; if (rt.kit.driving) K.exitCar(rt); K9.startRagdoll(rt, 4, dir.x * 13 * f, 24 * f, dir.z * 13 * f, { explosion: true }); }
    for (const e of st.ents) { const d = e.pos.distanceTo(at); if (d < 80 && !(e.scale > 2)) { const dir = e.pos.clone().sub(at); dir.y = 0; dir.normalize(); knockEnt(rt, st, e, V3(dir.x * 14, 18 * (1 - d / 100), dir.z * 14), true); } }
    for (const c of st.cars) { const d = Math.hypot(c.x - at.x, c.z - at.z); if (d < 80) { const dx = (c.x - at.x) / (d || 1), dz = (c.z - at.z) / (d || 1); knockCar(rt, c, dx * 20, dz * 20, 5); } }
    for (const p of st.props) { const bd = p.body, d = Math.hypot(bd.position.x - at.x, bd.position.z - at.z); if (d < 70) { bd.wakeUp(); bd.velocity.x += (bd.position.x - at.x) / (d || 1) * 25; bd.velocity.y += 20; bd.velocity.z += (bd.position.z - at.z) / (d || 1) * 25; } }
    // a cartoon mushroom cloud
    const cloud = new THREE.Group(); cloud.position.copy(at); rt.scene.add(cloud);
    const cm = new THREE.MeshToonMaterial({ color: '#8a7f8f', transparent: true }), fm = new THREE.MeshToonMaterial({ color: '#ffb142' });
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(K9.geo('sl'), i < 3 ? fm : cm); m.position.set((Math.random() - 0.5) * 6, i * 5, (Math.random() - 0.5) * 6); m.scale.setScalar(4 + Math.random() * 2); cloud.add(m); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, m = new THREE.Mesh(K9.geo('sl'), cm); m.position.set(Math.cos(a) * 14, 40, Math.sin(a) * 14); m.scale.setScalar(10); cloud.add(m); }
    let t = 0; rt.c12 && rt.c12.fx.push(dt => { t += dt; cloud.position.y = at.y + Math.min(1, t / 3) * 10; cloud.scale.setScalar(Math.min(1.2, 0.2 + t / 2)); cm.opacity = Math.max(0, 1 - Math.max(0, t - 5) / 3); if (t > 8) { rt.scene.remove(cloud); return false; } return true; });
    setTimeout(() => { if (b.mesh) { b.mesh.visible = true; b.mesh.userData.hidden = false; } }, 120000);
  }

  /* =====================================================================
   * TRAFFIC: cars follow the real road network and turn at junctions
   * ===================================================================== */
  /** cars sit on the hills: height from all four wheels, tilted to match the slope (smoothly) */
  function slopePose(c, x, z, yaw, len, dt) {
    const s = Math.sin(yaw), co = Math.cos(yaw), hl = len * 0.4, hw = 0.9;
    const hf = groundAt(x + s * hl, z + co * hl), hb = groundAt(x - s * hl, z - co * hl), hr = groundAt(x + co * hw, z - s * hw), hlft = groundAt(x - co * hw, z + s * hw);
    const k = Math.min(1, (dt || 0.016) * 10);
    c.pitch = (c.pitch || 0) + (clamp(Math.atan2(hb - hf, hl * 2), -0.7, 0.7) - (c.pitch || 0)) * k;
    c.roll = (c.roll || 0) + (clamp(Math.atan2(hlft - hr, hw * 2), -0.5, 0.5) - (c.roll || 0)) * k;
    return Math.max((hf + hb) / 2, groundAt(x, z) - 0.15);
  }
  K10.slopePose = slopePose;
  function buildGraph(st) {
    const nodes = new Map(), key = (x, z) => Math.round(x) + ',' + Math.round(z);
    const node = (x, z) => { const k = key(x, z); let n = nodes.get(k); if (!n) { n = { x, z, out: [] }; nodes.set(k, n); } return n; };
    for (const r of ROADS) {
      const [x1, z1, x2, z2] = r, len = Math.hypot(x2 - x1, z2 - z1), pts = [0, 1];
      for (const c of st.cross) { const d = distSeg(c[0], c[1], r); if (d[0] < 1) { const t = ((c[0] - x1) * (x2 - x1) + (c[1] - z1) * (z2 - z1)) / (len * len); if (t > 0.001 && t < 0.999) pts.push(t); } }
      pts.sort((a, b) => a - b);
      for (let i = 0; i < pts.length - 1; i++) { if (pts[i + 1] - pts[i] < 1e-3) continue; const a = node(lerp(x1, x2, pts[i]), lerp(z1, z2, pts[i])), b = node(lerp(x1, x2, pts[i + 1]), lerp(z1, z2, pts[i + 1])); const L2 = Math.hypot(b.x - a.x, b.z - a.z); if (L2 < 3) continue; a.out.push({ a, b, len: L2 }); b.out.push({ a: b, b: a, len: L2 }); }
    }
    st.graph = [...nodes.values()].filter(n => n.out.length);
  }
  const LANE = 2.6;
  function lanePt(ed, s) { const dx = (ed.b.x - ed.a.x) / ed.len, dz = (ed.b.z - ed.a.z) / ed.len; return [ed.a.x + dx * s - dz * LANE, ed.a.z + dz * s + dx * LANE, Math.atan2(dx, dz)]; }
  const CAR_TYPES = {
    sedan: { len: 4.4, h: 1.1, speed: 11, cols: ['#ff7675', '#74b9ff', '#55efc4', '#a29bfe', '#ffeaa7', '#dfe6e9', '#2d3436'] }, taxi: { len: 4.4, h: 1.1, speed: 12, cols: ['#ffd32a'] }, bus: { len: 10, h: 2.7, speed: 8, cols: ['#ff9f43', '#0984e3'] }, schoolbus: { len: 9, h: 2.5, speed: 8, cols: ['#ffc312'] },
    van: { len: 5.4, h: 2.1, speed: 10, cols: ['#ffffff', '#b2bec3', '#ff5a8a'] }, lorry: { len: 12, h: 3, speed: 8, cols: ['#e74c3c', '#2d3436', '#27ae60'] }, icecream: { len: 5.4, h: 2.1, speed: 7, cols: ['#ffd1e8'] }, garbage: { len: 7, h: 2.8, speed: 7, cols: ['#27ae60'] },
    police: { len: 4.6, h: 1.1, speed: 13, cols: ['#ffffff'] }, fire: { len: 8, h: 2.6, speed: 11, cols: ['#e74c3c'] }, limo: { len: 7.5, h: 1.1, speed: 11, cols: ['#2d3436', '#ffffff'] }, mixer: { len: 7.5, h: 2.6, speed: 8, cols: ['#f39c12'] }, mini: { len: 3, h: 1.2, speed: 10, cols: ['#ff5a8a', '#55efc4', '#ffd166'] }, pickup: { len: 5, h: 1.3, speed: 11, cols: ['#c0392b', '#2980b9', '#8d5524'] }
  };
  function carMesh(type, color) {
    const THREE = T(), g = new THREE.Group(), d = CAR_TYPES[type], len = d.len, h = d.h, P = (k, c, p, s, r, m) => K9.part(g, k, c, p, s, r, m);
    const body = P('b', color, [0, 0.55 + h / 2, 0], [2.2, h, len], null); body.material = K9.mat(color);
    if (['sedan', 'taxi', 'police', 'limo', 'mini'].includes(type)) { P('b', '#cfe8ff', [0, 0.55 + h + 0.42, -0.2], [1.9, 0.85, len * (type === 'limo' ? 0.7 : 0.5)], null, 'glass'); P('b', color, [0, 0.55 + h + 0.88, -0.2], [1.92, 0.08, len * (type === 'limo' ? 0.7 : 0.5)]); }
    else if (type === 'pickup') { P('b', '#cfe8ff', [0, 0.55 + h + 0.45, 0.9], [1.9, 0.9, 1.8], null, 'glass'); P('b', color, [0, 0.55 + h + 0.92, 0.9], [1.92, 0.1, 1.8]); }
    else { P('b', '#cfe8ff', [0, 0.55 + h * 0.72, 0.02], [2.24, 0.7, len * 0.86], null, 'glass'); P('b', '#cfe8ff', [0, 0.55 + h * 0.72, len / 2 + 0.01], [1.9, 0.8, 0.05], null, 'glass'); }
    const wheels = []; for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = P('cy', '#222', [x * 1.1, 0.45, z * len * 0.33], [0.45, 0.36, 0.45], [0, 0, Math.PI / 2]); wheels.push(w); if (len > 8) wheels.push(P('cy', '#222', [x * 1.1, 0.45, z * len * 0.33 - z * 1.2], [0.45, 0.36, 0.45], [0, 0, Math.PI / 2])); }
    for (const x of [-0.7, 0.7]) { P('b', '#fff6c2', [x, 0.95, len / 2 + 0.01], [0.45, 0.28, 0.05], null, 'glow'); P('b', '#ff3b3b', [x, 0.95, -len / 2 - 0.01], [0.45, 0.22, 0.05], null, 'glow'); }
    switch (type) {
      case 'taxi': P('b', '#2d3436', [0, 0.55 + h + 1.05, -0.2], [0.9, 0.3, 0.45]); break;
      case 'police': { const lr = P('b', '#ff2d2d', [-0.3, 0.55 + h + 1.05, -0.2], [0.5, 0.25, 0.4], null, 'glow'), lb = P('b', '#2d7dff', [0.3, 0.55 + h + 1.05, -0.2], [0.5, 0.25, 0.4], null, 'glow'); g.userData.lights = [lr, lb]; P('b', '#1e3799', [0, 0.95, 0], [2.24, 0.3, len * 0.6]); break; }
      case 'lorry': P('b', '#dfe6e9', [0, 2.2, -1.8], [2.4, 3.2, len * 0.7]); P('b', color, [0, 1.6, len / 2 - 1.6], [2.3, 2.2, 2.8]); break;
      case 'icecream': P('co', '#e1a95f', [0, 3.3, 0], [0.5, 1.2, 0.5], [Math.PI, 0, 0]); P('s', '#ff9ff3', [0, 4.1, 0], 0.6); break;
      case 'garbage': P('b', '#1e8449', [0, 2.2, -1.5], [2.3, 2.6, 4]); break;
      case 'fire': P('b', '#dfe6e9', [0, 3.3, -0.5], [0.6, 0.3, len * 0.8]); for (let i = 0; i < 8; i++) P('b', '#dfe6e9', [0, 3.3, -3 + i * 0.8], [0.9, 0.1, 0.1]); break;
      case 'mixer': { const dr = new THREE.Group(); dr.position.set(0, 2.6, -1.2); g.add(dr); K9.part(dr, 's', '#ecf0f1', [0, 0, 0], [1.4, 1.4, 2.6]); for (let i = 0; i < 4; i++) K9.part(dr, 'b', '#e67e22', [0, 0, -1.6 + i * 1.1], [2.9, 0.2, 0.2], [0, 0, i]); g.userData.drum = dr; break; }
      case 'schoolbus': P('b', '#2d3436', [0, 1.1, 0], [2.24, 0.2, len]); break;
    }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.userData.wheels = wheels; return g;
  }
  K10.carMesh = carMesh;
  function carBody(rt, st, len, h) { const CANNON = C(); const b = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); b.collisionFilterGroup = KIN_G; b.collisionFilterMask = ~(WORLD_G | KIN_G); b.addShape(new CANNON.Box(new CANNON.Vec3(1.1, (h + 0.6) / 2, len / 2)), new CANNON.Vec3(0, (h + 0.6) / 2 + 0.3, 0)); rt.world.addBody(b); st.bodies.push(b); return b; }
  function buildTraffic(rt, st, R, count) {
    buildGraph(st);
    const kinds = ['sedan', 'sedan', 'sedan', 'taxi', 'taxi', 'bus', 'van', 'van', 'lorry', 'lorry', 'icecream', 'garbage', 'police', 'fire', 'limo', 'mixer', 'mini', 'mini', 'pickup', 'pickup', 'schoolbus'];
    for (let i = 0; i < count; i++) {
      const type = kinds[i % kinds.length], d = CAR_TYPES[type], color = pick(R, d.cols), n = st.graph[Math.floor(R() * st.graph.length)], ed = n.out[Math.floor(R() * n.out.length)];
      const mesh = carMesh(type, color); rt.scene.add(mesh); st.made.push(mesh);
      const c = { type, mesh, ed, s: R() * ed.len, speed: 0, max: d.speed * (0.85 + R() * 0.3), len: d.len, x: 0, z: 0, yaw: 0, wreck: 0, vx: 0, vz: 0, spin: 0, honk: 0, body: carBody(rt, st, d.len, d.h), turn: null, h: d.h };
      const p = lanePt(ed, c.s); c.x = p[0]; c.z = p[1]; c.yaw = p[2]; st.cars.push(c);
    }
  }
  function knockCar(rt, c, vx, vz, secs) { c.wreck = secs || 3; c.vx = vx; c.vz = vz; c.spin = (Math.random() - 0.5) * 7; c.turn = null; sfx(rt, 'bonk', 0.6, V3(c.x, 1, c.z)); }
  K10.knockCar = knockCar;
  function nextEdge(ed) { const outs = ed.b.out.filter(o => o.b !== ed.a); return outs.length ? outs[Math.floor(Math.random() * outs.length)] : ed.b.out.find(o => o.b === ed.a) || ed; }
  function trafficTick(rt, st, dt, me, drv, dv, dsp) {
    const fr = st.frame;
    for (let ci = 0; ci < st.cars.length; ci++) {
      const c = st.cars[ci], far = Math.abs(c.x - me.x) > 380 || Math.abs(c.z - me.z) > 380;
      if (st.trafficMax !== undefined && ci >= st.trafficMax) { if (c.mesh.visible) c.mesh.visible = false; if (c.body) c.body.position.set(0, -500, 0); continue; }
      if (far && (fr + ci) % 6) { continue; }
      const cdt = far ? dt * 6 : dt;
      if (c.wreck > 0) { c.wreck -= cdt; c.x += c.vx * cdt; c.z += c.vz * cdt; c.vx *= 1 - cdt * 1.4; c.vz *= 1 - cdt * 1.4; c.yaw += c.spin * cdt; c.spin *= 1 - cdt * 2; if (c.wreck <= 0) { let best = null, bd = 1e9; for (const n of st.graph) { const d = Math.hypot(n.x - c.x, n.z - c.z); if (d < bd) { bd = d; best = n; } } c.ed = best.out[0]; c.s = 0; c.speed = 0; } }
      else {
        // brake for people, cars, the crossing guard and you
        let want = c.max; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
        const ahead = (x, z, gap, w) => { const dx = x - c.x, dz = z - c.z, a = dx * fx + dz * fz, s2 = Math.abs(dx * fz - dz * fx); return a > 0 && a < gap && s2 < (w || 2.6); };
        if (!far) {
          if (rt.player && !drv && ahead(me.x, me.z, 8 + c.len / 2)) { want = 0; c.honk += cdt; if (c.honk > 1.4) { c.honk = -2.5; sfx(rt, c.type === 'lorry' || c.type === 'bus' ? 'airhorn' : 'honk', 0.4, V3(c.x, 1, c.z)); } }
          if (dv && ahead(dv.x, dv.z, 9 + c.len / 2)) want = 0;
          if (st.crossBlock && Math.hypot(st.crossBlock.x - c.x, st.crossBlock.z - c.z) < 16 && ahead(st.crossBlock.x, st.crossBlock.z, 16, 9)) want = 0;
          for (const o of st.cars) if (o !== c && Math.abs(o.x - c.x) < 18 && Math.abs(o.z - c.z) < 18 && ahead(o.x, o.z, 7 + (c.len + o.len) / 2)) { want = 0; break; }
        }
        c.speed += clamp(want - c.speed, -16 * cdt, 4 * cdt);
        if (c.turn) { const T2 = c.turn; T2.u += c.speed * cdt / T2.len; if (T2.u >= 1) { c.ed = T2.next; c.s = 7; c.turn = null; } else { const u = T2.u, a = T2.p0, b = T2.p1, d = T2.p2; c.x = (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * d[0]; c.z = (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * d[1]; const tx = 2 * (1 - u) * (b[0] - a[0]) + 2 * u * (d[0] - b[0]), tz = 2 * (1 - u) * (b[1] - a[1]) + 2 * u * (d[1] - b[1]); c.yaw = Math.atan2(tx, tz); } }
        if (!c.turn) {
          c.s += c.speed * cdt;
          if (c.s > c.ed.len - 7) {
            const nx = nextEdge(c.ed), p0 = lanePt(c.ed, c.ed.len - 7), p2 = lanePt(nx, Math.min(7, nx.len / 2)), e1 = lanePt(c.ed, c.ed.len), s2 = lanePt(nx, 0);
            const d1x = (c.ed.b.x - c.ed.a.x) / c.ed.len, d1z = (c.ed.b.z - c.ed.a.z) / c.ed.len, d2x = (nx.b.x - nx.a.x) / nx.len, d2z = (nx.b.z - nx.a.z) / nx.len, dot = d1x * d2x + d1z * d2z;
            const p1 = Math.abs(dot) > 0.9 ? [e1[0], e1[1]] : [e1[0] + s2[0] - c.ed.b.x, e1[1] + s2[1] - c.ed.b.z];
            c.turn = { p0, p1, p2, u: 0, next: nx, len: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + 0.5 };
          }
          else { const p = lanePt(c.ed, c.s); c.x = p[0]; c.z = p[1]; let dy = p[2] - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.yaw += dy * Math.min(1, cdt * 8); }
        }
      }
      const vis = Math.abs(c.x - me.x) < 260 && Math.abs(c.z - me.z) < 260, y = vis ? slopePose(c, c.x, c.z, c.yaw, c.len || 4.4, dt) : groundAt(c.x, c.z); c.mesh.visible = vis; c.mesh.position.set(c.x, y, c.z); if (vis) c.mesh.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
      if (!far) { for (const w of c.mesh.userData.wheels) w.rotation.x += c.speed * cdt / 0.45; if (c.mesh.userData.drum) c.mesh.userData.drum.rotation.z += cdt * 1.5; if (c.mesh.userData.lights) { const f2 = Math.floor(performance.now() / 200) % 2; c.mesh.userData.lights[0].visible = !!f2; c.mesh.userData.lights[1].visible = !f2; } }
      const b = c.body; b.velocity.set((c.x - b.position.x) / Math.max(cdt, 1e-3), 0, (c.z - b.position.z) / Math.max(cdt, 1e-3)); if (b.velocity.length() > 60) b.velocity.set(0, 0, 0); b.position.set(c.x, y, c.z); b.quaternion.setFromEuler(0, c.yaw, 0);
      if (!far) carHits(rt, st, c, me, drv, dv, dsp);
    }
  }
  function carHits(rt, st, c, me, drv, dv, dsp) {
    const sp = c.wreck > 0 ? Math.hypot(c.vx, c.vz) : c.speed, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const s9 = rt.c12;
    if (rt.player && !drv && sp > 3.5 && !(s9 && s9.rag && s9.rag.t < 0.5)) { const dx = me.x - c.x, dz = me.z - c.z, a = dx * fx + dz * fz, s2 = Math.abs(dx * fz - dz * fx); if (Math.abs(a) < c.len / 2 + 0.7 && s2 < 1.6 && Math.abs(me.y - groundAt(c.x, c.z) - 1) < 2.2 && K9.startRagdoll) { K9.startRagdoll(rt, 2.4, fx * sp * 1.1 + dx * 0.5, 5 + sp * 0.35, fz * sp * 1.1 + dz * 0.5, { explosion: sp > 9 }); sfx(rt, 'bonk'); c.speed *= 0.3; } }
    if (drv && dv && dsp > 4 && c.wreck <= 0) { const dx = c.x - dv.x, dz = c.z - dv.z, d = Math.hypot(dx, dz); if (d < c.len / 2 + 2.2) { knockCar(rt, c, dx / d * dsp * 0.8, dz / d * dsp * 0.8, 3); if (K8.heat) K8.heat(rt, c.type === 'police' ? 0.9 : 0.3); rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.3; } }
    for (const e of st.near) { if (e.fl > 0 || e.kind !== 'person' && e.kind !== 'animal' || e.scale > 1.5) continue; const dx = e.pos.x - c.x, dz = e.pos.z - c.z; if (sp > 3 && Math.abs(dx * fx + dz * fz) < c.len / 2 + 0.4 && Math.abs(dx * fz - dz * fx) < 1.5) knockEnt(rt, st, e, V3(fx * sp + dx, 5 + sp * 0.3, fz * sp + dz), false); }
  }
  /* ---------------- police: they chase you when the stars come out ---------------- */
  function policeTick(rt, st, dt, me, drv) {
    const s8 = K8.state(rt), stars = Math.floor(s8.heat || 0), THREE = T();
    s8.calm = (s8.calm || 0) + dt;
    const near = st.police.some(p => Math.hypot(p.x - me.x, p.z - me.z) < 50);
    if (s8.calm > 6) s8.heat = Math.max(0, (s8.heat || 0) - dt * (near ? 0.04 : 0.2));
    const invis = rt.c12 && rt.c12.power && rt.c12.power.id === 'invisible' && rt.c12.power.until > rt.time;
    const want = stars >= 1 && me.x < 1200 ? Math.min(5, stars + 1) : 0;
    while (st.police.length < want) { const a = Math.random() * Math.PI * 2, x = clamp(me.x + Math.cos(a) * 110, -HALF + 20, 600), z = clamp(me.z + Math.sin(a) * 110, -HALF + 20, HALF - 20); const mesh = carMesh('police', '#ffffff'); rt.scene.add(mesh); st.made.push(mesh); st.police.push({ mesh, x, z, yaw: Math.atan2(me.x - x, me.z - z), speed: 0, wreck: 0, vx: 0, vz: 0, spin: 0, len: 4.6, body: carBody(rt, st, 4.6, 1.1), rams: 0, hitCd: 0 }); }
    if (!want && st.police.length) { for (const p of st.police) { rt.scene.remove(p.mesh); rt.world.removeBody(p.body); } st.police = []; toast(rt, '😎 You lost the police!', 2); }
    for (const p of st.police) {
      p.hitCd -= dt;
      if (p.wreck > 0) { p.wreck -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 1.4; p.vz *= 1 - dt * 1.4; p.yaw += p.spin * dt; }
      else {
        const tgt = invis ? V3(p.x + Math.sin(p.yaw) * 20, 0, p.z + Math.cos(p.yaw) * 20) : drv ? drv.o.node.getWorldPosition(new THREE.Vector3()) : me;
        const dx = tgt.x - p.x, dz = tgt.z - p.z, d = Math.hypot(dx, dz); let dy = Math.atan2(dx, dz) - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        p.yaw += clamp(dy, -2.3 * dt, 2.3 * dt); p.speed += clamp((d < 6 ? 5 : 14 + stars * 2.4) - p.speed, -12 * dt, 7 * dt);
        const CANNON = C(), res = new CANNON.RaycastResult(), y0 = groundAt(p.x, p.z) + 1.1;
        rt.world.raycastClosest(new CANNON.Vec3(p.x, y0, p.z), new CANNON.Vec3(p.x + Math.sin(p.yaw) * 5, y0, p.z + Math.cos(p.yaw) * 5), { skipBackfaces: true }, res);
        if (res.hasHit && res.body.mass === 0 && res.body !== p.body && res.body.type !== CANNON.Body.KINEMATIC && !(res.body.rto && res.body.rto.isPlayer)) { p.yaw += 1.8 * dt * (Math.sin(performance.now() / 700 + p.x) > 0 ? 1 : -1); p.speed *= 0.9; }
        else { p.x += Math.sin(p.yaw) * p.speed * dt; p.z += Math.cos(p.yaw) * p.speed * dt; }
        if (d < 3.3 && p.hitCd <= 0 && !invis) { p.hitCd = 1.2; if (!drv) { if (K8.busted) K8.busted(rt); return; } p.rams++; rt.shakeAmt = 0.4; rt.shakeDur = rt.shakeT = 0.3; sfx(rt, 'bonk'); if (drv.st.speed !== undefined) drv.st.speed *= 0.4; if (st.police.reduce((n, q) => n + q.rams, 0) >= 6) { if (K8.busted) K8.busted(rt); return; } }
      }
      const y = slopePose(p, p.x, p.z, p.yaw, 4.6, dt); p.mesh.position.set(p.x, y, p.z); p.mesh.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ'); const L2 = p.mesh.userData.lights, f = Math.floor(performance.now() / 180) % 2; L2[0].visible = !!f; L2[1].visible = !f;
      const b = p.body; b.velocity.set((p.x - b.position.x) / Math.max(dt, 1e-3), 0, (p.z - b.position.z) / Math.max(dt, 1e-3)); if (b.velocity.length() > 60) b.velocity.set(0, 0, 0); b.position.set(p.x, y, p.z); b.quaternion.setFromEuler(0, p.yaw, 0);
    }
    const nearest = st.police.reduce((m, p) => Math.min(m, Math.hypot(p.x - me.x, p.z - me.z)), 999);
    sirenVol(nearest < 160 ? clamp(1 - nearest / 160, 0, 1) * 0.15 : 0);
  }
  let siren = null;
  function sirenVol(v) { const c = Fizz.Audio.ensure(); if (!c) return; if (!siren) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.value = 760; l.frequency.value = 1.6; lg.gain.value = 260; l.connect(lg); lg.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(Fizz.Audio.master); o.start(); l.start(); siren = { o, g, l }; } siren.g.gain.setTargetAtTime(v, c.currentTime + 0.02, 0.2); }
  function stopSiren() { if (!siren) return; try { siren.o.stop(); siren.l.stop(); } catch (e) { /* */ } siren = null; }

  /* =====================================================================
   * MOVING THINGS: trains, planes, helicopters, blimps, balloons, boats, rides and machines
   * Anything with a body can be grabbed and ridden.
   * ===================================================================== */
  function kinBody(rt, st, sx, sy, sz, oy) { const CANNON = C(), b = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); b.collisionFilterGroup = KIN_G; b.collisionFilterMask = ~(WORLD_G | KIN_G); b.addShape(new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)), new CANNON.Vec3(0, oy || 0, 0)); rt.world.addBody(b); st.bodies.push(b); return b; }
  function moveBody(b, x, y, z, q, dt) { b.velocity.set((x - b.position.x) / Math.max(dt, 1e-3), (y - b.position.y) / Math.max(dt, 1e-3), (z - b.position.z) / Math.max(dt, 1e-3)); if (b.velocity.length() > 120) b.velocity.set(0, 0, 0); b.position.set(x, y, z); if (q) b.quaternion.set(q.x, q.y, q.z, q.w); }
  K10.kinBody = kinBody; K10.moveBody = moveBody;
  function buildMovers(rt, st, R) {
    const THREE = T(), add = m => { rt.scene.add(m); st.made.push(m); m.userData.w12mv = true; return m; };
    const grp = () => add(new THREE.Group());
    // the goods train
    if (st.rail) { const r = st.rail, cars = []; for (let i = 0; i < 6; i++) { const g = grp(), P = (k, c, p, s, ro, m) => K9.part(g, k, c, p, s, ro, m); if (i === 0) { P('b', '#c0392b', [0, 1.6, 0], [2.8, 2.6, 7]); P('cy', '#2d3436', [0, 2.2, 3.6], [1.2, 1.4, 1.2], [Math.PI / 2, 0, 0]); P('b', '#2d3436', [0, 3.3, -1.6], [2.8, 1.4, 3]); P('cy', '#2d3436', [0, 3.6, 2.4], [0.4, 1.6, 0.4]); } else P('b', ['#2980b9', '#27ae60', '#8e44ad', '#f39c12', '#16a085'][i % 5], [0, 1.9, 0], [2.8, 2.8, 8]); for (const z of [-2.5, 2.5]) for (const x of [-1.3, 1.3]) P('cy', '#222', [x, 0.5, z], [0.5, 0.25, 0.5], [0, 0, Math.PI / 2]); cars.push({ g, body: kinBody(rt, st, 2.8, 3, i ? 8 : 7, 1.9) }); } st.train = { cars, x: r.x0 + 30, dir: 1, speed: 0, wait: 0 }; }
    // cargo plane circuit (takes off from the runway, loops the map, lands)
    if (st.runway) { const rw = st.runway, Y = rw.y || 0, pts = [[rw.x, Y + 0.4, rw.z0], [rw.x, Y + 0.4, rw.z1 - 160], [rw.x, Y + 25, rw.z1 + 60], [rw.x - 200, 140, rw.z1 + 120], [-500, 160, 700], [-760, 170, 100], [-500, 170, -600], [100, 160, -760], [600, 150, -500], [760, 120, 0], [rw.x + 120, 70, rw.z0 - 260], [rw.x, Y + 24, rw.z0 - 130], [rw.x, Y + 0.4, rw.z0 - 10]].map(p => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); const g = grp(); K10.planeShape(B2(g), 0, 0, 0, 0.75, '#ffffff'); K9.part(g, 'b', '#ff5a8a', [0, 0.2, 0], [1.2, 1.5, 16]); st.plane = { curve, u: 0, len: curve.getLength(), g, body: kinBody(rt, st, 4, 3, 17, 0) }; }
    // a news helicopter over downtown, a banner plane, the Bubble Post blimp
    { const g = grp(); K9.part(g, 's', '#0984e3', [0, 0, 0], [2.2, 1.9, 3]); K9.part(g, 'b', '#0984e3', [0, 0.2, -2.6], [0.3, 0.3, 3]); const rot = new THREE.Group(); rot.position.y = 1.2; g.add(rot); K9.part(rot, 'b', '#2d3436', [0, 0, 0], [10, 0.1, 0.4]); K9.part(rot, 'b', '#2d3436', [0, 0, 0], [0.4, 0.1, 10]); for (const x of [-0.8, 0.8]) K9.part(g, 'b', '#2d3436', [x, -1.1, 0], [0.12, 0.12, 2.6]); const s = signTex('NEWS 9'); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: s, side: THREE.DoubleSide })); sp.position.set(1.12, 0.1, 0); sp.rotation.y = Math.PI / 2; g.add(sp); st.heli = { g, rot, a: 0, body: kinBody(rt, st, 2.2, 0.4, 2.8, -1.1) }; }
    { const g = grp(); K10.planeShape(B2(g), 0, 0, 0, 0.3, '#ffd166'); const bt = signTex('BUBBLE POST: WE DELIVER… EVENTUALLY'); const ban = new THREE.Mesh(new THREE.PlaneGeometry(26, 3), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); ban.position.set(0, 0, -18); ban.rotation.y = Math.PI / 2; g.add(ban); st.banner = { g, a: 1 }; }
    { const g = grp(); K9.part(g, 's', '#ff8fb8', [0, 0, 0], [12, 10, 30]); K9.part(g, 'b', '#ffd166', [0, -6, 0], [3, 2, 7]); for (const z of [-12]) for (const [x, y] of [[0, 6], [5, 0], [-5, 0]]) K9.part(g, 'b', '#ff5a8a', [x * 0.9, y * 0.9, z], [x ? 0.4 : 6, x ? 6 : 0.4, 4]); const bt = signTex('📮 BUBBLE POST'); for (const sd of [-1, 1]) { const p2 = new THREE.Mesh(new THREE.PlaneGeometry(22, 4), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); p2.position.set(sd * 6.05, 0, 0); p2.rotation.y = Math.PI / 2; g.add(p2); } st.blimp = { g, a: 0, body: kinBody(rt, st, 3, 2, 7, -6) }; }
    // hot air balloons over the farm
    st.balloons = []; for (let i = 0; i < 4; i++) { const g = grp(), c1 = pick(R, ['#ff5a8a', '#ffd166', '#74b9ff', '#7bd389', '#a29bfe']); for (let k = 0; k < 8; k++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(6, 4, 10, k / 8 * Math.PI * 2, Math.PI / 4), K9.mat(k % 2 ? c1 : '#ffffff')); seg.position.y = 9; seg.scale.y = 1.25; g.add(seg); } K9.part(g, 'b', '#a0652d', [0, 0, 0], [2.2, 1.4, 2.2]); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K9.part(g, 'cyl', '#555', [x * 1, 2.5, z * 1], [0.03, 3.4, 0.03]); const BP = [[-150, -170, 78], [150, -260, 112], [-60, 250, 82], [420, 250, 70]][i]; st.balloons.push({ g, cx: BP[0], cz: BP[1], a: R() * 6, h: BP[2], body: kinBody(rt, st, 2.2, 1.4, 2.2, 0) }); }
    // boats at sea: a sailboat and a little ferry
    st.boats = []; for (const [cx, cz, r, kind] of [[150, 470, 100, 'sail'], [-560, 120, 75, 'ferry'], [420, -330, 110, 'tug']]) { const g = grp(), P = (k, c, p, s, ro, m) => K9.part(g, k, c, p, s, ro, m); if (kind === 'sail') { P('b', '#ffffff', [0, 0.4, 0], [3, 1.2, 9]); P('cy', '#8d5524', [0, 5, 0], [0.12, 9, 0.12]); P('b', '#ffffff', [0, 5, -1.6], [0.05, 7, 3], [0, 0, 0]); } else if (kind === 'ferry') { P('b', '#e74c3c', [0, 0.6, 0], [7, 1.8, 18]); P('b', '#ffffff', [0, 2.4, -2], [6, 1.8, 8]); P('cy', '#ffd166', [0, 4, -4], [0.7, 1.4, 0.7]); } else { P('b', '#2d3436', [0, 0.5, 0], [3.4, 1.4, 6]); P('b', '#ffd166', [0, 1.8, -0.5], [2.4, 1.6, 2.4]); } st.boats.push({ g, cx, cz, r, a: R() * 6, speed: kind === 'sail' ? 0.05 : 0.08, body: kinBody(rt, st, kind === 'ferry' ? 7 : 3, 1.4, kind === 'ferry' ? 18 : 8, 1) }); }
    // rides
    for (const rd of st.rides) buildRide(rt, st, rd);
    // bumper cars
    if (st.bumper) { const b = st.bumper; b.cars = []; for (let i = 0; i < 9; i++) { const g = grp(), c1 = pick(R, ['#ff5a8a', '#ffd166', '#74b9ff', '#7bd389', '#a29bfe', '#ff7a1a']); K9.part(g, 's', c1, [0, 0.6, 0], [1.6, 0.6, 2]); K9.part(g, 'to', '#2d3436', [0, 0.35, 0], [1.55, 1.8, 1.4], [Math.PI / 2, 0, 0]); K9.part(g, 'cyl', '#dfe6e9', [0, 2.6, -0.6], [0.04, 4, 0.04]); K9.part(g, 'cy', '#2d3436', [0, 1.1, 0.5], [0.3, 0.06, 0.3], [0.6, 0, 0]); const e = { g, x: b.x + (Math.random() - 0.5) * 30, z: b.z + (Math.random() - 0.5) * 18, vx: (Math.random() - 0.5) * 6, vz: (Math.random() - 0.5) * 6, yaw: Math.random() * 6, ai: i > 0, body: kinBody(rt, st, 1.8, 1.2, 2.2, 0.6) }; if (e.ai) { e.driver = K9.buildChar(K9.randomOutfit()); rt.scene.add(e.driver.g); st.made.push(e.driver.g); } b.cars.push(e); } }
    // cable car gondolas
    if (st.cable) { st.gondolas = []; for (let i = 0; i < 2; i++) { const g = grp(); K9.part(g, 'b', '#e74c3c', [0, 0, 0], [3, 2.6, 3]); K9.part(g, 'b', '#cfe8ff', [0, 0.3, 0], [3.05, 1.2, 3.05], null, 'glass'); K9.part(g, 'cyl', '#555', [0, 2.6, 0], [0.06, 2.6, 0.06]); st.gondolas.push({ g, u: i * 0.5, dir: i ? -1 : 1, body: kinBody(rt, st, 3, 0.3, 3, -1.15) }); } }
    // harbour cranes carry containers back and forth
    st.craneLoads = []; for (const cr of st.cranes || []) { const g = grp(); K9.part(g, 'b', pick(R, ['#e74c3c', '#3498db', '#2ecc71']), [0, 0, 0], [6.2, 2.7, 2.7]); K9.part(g, 'cyl', '#555', [0, 6, 0], [0.05, 10, 0.05]); st.craneLoads.push({ g, cr, t: R() * 10, body: kinBody(rt, st, 6.2, 2.7, 2.7, 0) }); }
    // the UFO over the crop circle
    if (st.ufo) { const g = grp(); K9.part(g, 's', '#b2bec3', [0, 0, 0], [12, 2.2, 12], null, 'metal'); K9.part(g, 's', '#55efc4', [0, 1, 0], [5, 3, 5], null, 'glass'); for (let i = 0; i < 8; i++) K9.part(g, 's', '#ffe066', [Math.cos(i * 0.8) * 5.4, -0.3, Math.sin(i * 0.8) * 5.4], 0.4, null, 'glow'); const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 24, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#aaffee', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = -12; g.add(beam); st.ufo.g = g; st.ufo.beam = beam; st.ufo.t = 0; }
    // machines that spin, nod and squash
    st.spinners = [];
    for (const w of st.windmills) { const g = grp(); g.position.copy(w); for (let k = 0; k < 4; k++) { const p2 = new THREE.Group(); p2.rotation.z = k * Math.PI / 2; g.add(p2); K9.part(p2, 'b', '#ffffff', [0, 4.5, 0], [1.2, 9, 0.15]); } st.spinners.push({ g, axis: 'z', speed: 1.1 }); }
    for (const r2 of st.radars) { const g = grp(); g.position.copy(r2); K9.part(g, 's', '#dfe6e9', [0, 0, 0], [4, 4, 1.2], [0.4, 0, 0]); st.spinners.push({ g, axis: 'y', speed: 0.8 }); }
    for (const l of st.lighthouses) { const g = grp(); g.position.copy(l); const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 50, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff7b0', transparent: true, opacity: 0.18, depthWrite: false })); beam.rotation.z = Math.PI / 2; beam.position.x = 25; g.add(beam); st.spinners.push({ g, axis: 'y', speed: 0.9 }); }
    for (const gr of st.gears) { const g = grp(); g.position.copy(gr.at); const m = new THREE.Mesh(new THREE.CylinderGeometry(gr.r, gr.r, 0.8, 12), K9.mat('#95a5a6', 'metal')); m.rotation.z = Math.PI / 2; g.add(m); for (let k = 0; k < 12; k++) { const t2 = K9.part(g, 'b', '#95a5a6', [0, Math.cos(k / 12 * Math.PI * 2) * (gr.r + 0.4), Math.sin(k / 12 * Math.PI * 2) * (gr.r + 0.4)], [0.8, 0.8, 0.8], [k / 12 * Math.PI * 2, 0, 0], 'metal'); void t2; } st.spinners.push({ g, axis: 'x', speed: gr.rev ? -1 : 1 }); }
    for (const s2 of st.saws) { const g = grp(); g.position.copy(s2); const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 16), K9.mat('#dfe6e9', 'metal')); m.rotation.x = Math.PI / 2; g.add(m); st.spinners.push({ g, axis: 'z', speed: 14, hurt: 2.2 }); }
    st.pumpHeads = st.pumps.map(p => { const g = grp(); g.position.copy(p).add(V3(0, 5, 0)); K9.part(g, 'b', '#2d3436', [0, 0, 0], [0.8, 0.8, 9]); K9.part(g, 'b', '#e74c3c', [0, -0.5, 4.4], [1, 2.2, 1.2]); return g; });
    if (st.crusher) { const g = grp(); K9.part(g, 'b', '#636e72', [0, 0, 0], [6, 1.5, 3], null, 'metal'); st.crusherHead = { g, body: kinBody(rt, st, 6, 1.5, 3, 0), t: 0 }; }
    if (st.magnet) { const g = grp(); g.position.set(st.magnet.x, 16, st.magnet.z); K9.part(g, 'b', '#f1c40f', [0, 0, 9], [1, 1, 18]); K9.part(g, 'cy', '#e74c3c', [0, -2, 17], [1.6, 0.8, 1.6]); const car = carMesh('sedan', '#c0752a'); car.position.set(0, -5.5, 17); car.rotation.z = 0.2; g.add(car); st.spinners.push({ g, axis: 'y', speed: 0.25 }); }
    if (st.conveyor) { st.belt = []; for (let i = 0; i < 9; i++) { const m = K9.part(grp(), 'b', pick(R, ['#d9a066', '#c8a27a', '#e1a95f']), [0, 0, 0], 1.2); st.belt.push({ m: m.parent, u: i / 9 }); } }
    // mega bombs (giant cartoon bombs)
    for (const b of st.bombs) { const g = grp(); g.position.set(b.x, (b.y || heightAt(b.x, b.z)), b.z); K9.part(g, 'cy', '#636e72', [0, 1, 0], [3.5, 2, 3.5], null, 'metal'); K9.part(g, 's', '#1b1530', [0, 5, 0], 3.4, null, 'metal'); K9.part(g, 'cy', '#7f8c8d', [0, 8.6, 0], [0.8, 0.8, 0.8]); K9.part(g, 'cyl', '#c8a27a', [0.4, 9.6, 0], [0.1, 1.6, 0.1], [0, 0, -0.4]); const spark = K9.part(g, 's', '#ffd32a', [0.75, 10.4, 0], 0.3, null, 'glow'); const skull = K9.part(g, 's', '#ffffff', [0, 5.6, 3.1], [1.1, 1, 0.3]); for (const x of [-0.4, 0.4]) K9.part(skull, 's', '#111', [x, 0.1, 0.8], 0.25); b.mesh = g; b.spark = spark; }
    // the underground
    buildUnderground(rt, st, R);
  }
  function B2(g) { const P = (k, c, x, y, z, sx, sy, sz, ro) => K9.part(g, k, c, [x, y, z], [sx, sy, sz], ro); return { cyl: (x, y, z, r, h, c, o) => P('cy', c, x, y, z, r, h, r, o && o.rot), sph: (x, y, z, sx, sy, sz, c) => P('s', c, x, y, z, sx / 2, sy / 2, sz / 2), box: (x, y, z, sx, sy, sz, c) => P('b', c, x, y, z, sx, sy, sz) }; }
  function signTex(text) { const THREE = T(), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ff5a8a'; g.font = '400 72px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 66); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
  K10.signTex = signTex;
  function buildRide(rt, st, rd) {
    const THREE = T(), add = m => { rt.scene.add(m); st.made.push(m); m.userData.w12mv = true; return m; };
    const y0 = rd.y !== undefined ? rd.y : heightAt(rd.x, rd.z);
    if (rd.type === 'ferris') {
      const hub = add(new THREE.Group()); hub.position.set(rd.x, y0 + rd.r + 4, rd.z); hub.rotation.y = rd.ry || 0; const wheel = new THREE.Group(); hub.add(wheel);
      for (const zz of [-1.5, 1.5]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(rd.r, 0.35, 6, 40), K9.mat('#ff5a8a')); rim.position.z = zz; wheel.add(rim); for (let i = 0; i < 12; i++) { const sp = K9.part(wheel, 'b', '#ffffff', [Math.cos(i / 12 * Math.PI * 2) * rd.r / 2, Math.sin(i / 12 * Math.PI * 2) * rd.r / 2, zz], [0.25, rd.r, 0.25], [0, 0, i / 12 * Math.PI * 2 - Math.PI / 2]); void sp; } }
      for (const sx of [-1, 1]) { K9.part(hub, 'b', '#dfe6e9', [sx * rd.r * 0.35, -(rd.r + 4) / 2, 0], [0.8, rd.r + 4, 0.8], [0, 0, -sx * 0.32]); }
      rd.cabins = []; for (let i = 0; i < 10; i++) { const g = add(new THREE.Group()); K9.part(g, 'b', pick(Math.random, ['#ffd166', '#74b9ff', '#7bd389', '#a29bfe', '#ff7a1a']), [0, -0.4, 0], [2.6, 0.3, 2.6]); K9.part(g, 'b', '#ffffff', [0, 1.4, 0], [2.6, 0.2, 2.6]); for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) K9.part(g, 'cyl', '#dfe6e9', [x, 0.5, z], [0.06, 1.8, 0.06]); rd.cabins.push({ g, a: i / 10 * Math.PI * 2, body: kinBody(rt, st, 2.6, 0.3, 2.6, -0.4), seat: true }); }
      rd.wheel = wheel; rd.hub = hub; rd.t = 0;
    } else if (rd.type === 'coaster') {
      const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(new THREE.Vector3(rd.x + Math.cos(a) * 70, y0 + 6 + (i % 4 === 0 ? 22 : i % 4 === 2 ? 3 : 12) + (i === 4 ? 12 : 0), rd.z + Math.sin(a) * 40 + Math.sin(a * 3) * 10)); }
      const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.4); rd.curve = curve; rd.len = curve.getLength();
      for (const off of [-0.7, 0.7]) { const pts2 = curve.getSpacedPoints(300).map((p, i, arr) => { const t = arr[(i + 1) % arr.length].clone().sub(p).normalize(), side = new THREE.Vector3(t.z, 0, -t.x).normalize(); return p.clone().addScaledVector(side, off); }); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2, true), 300, 0.18, 5, true), K9.mat('#e74c3c', 'metal')); add(tube); }
      for (const p of curve.getSpacedPoints(40)) { const h = p.y - heightAt(p.x, p.z); const m = new THREE.Mesh(K9.geo('cy'), K9.mat('#dfe6e9')); m.scale.set(0.25, h, 0.25); m.position.set(p.x, p.y - h / 2, p.z); m.castShadow = true; add(m); }
      rd.carts = []; for (let i = 0; i < 4; i++) { const g = add(new THREE.Group()); K9.part(g, 'b', ['#ffd166', '#74b9ff', '#ff5a8a', '#7bd389'][i], [0, 0.6, 0], [2, 1, 2.8]); K9.part(g, 'b', '#2d3436', [0, 1.2, -1.2], [2, 1, 0.3]); rd.carts.push({ g, off: i * 3.4, body: kinBody(rt, st, 2, 0.5, 2.8, 0.4), seat: true }); }
      rd.u = 0; rd.v = 8;
    } else if (rd.type === 'carousel') {
      const g = add(new THREE.Group()); g.position.set(rd.x, y0, rd.z); K9.part(g, 'cy', '#ffd166', [0, 0.3, 0], [12, 0.6, 12]); K9.part(g, 'co', '#ff5a8a', [0, 7.5, 0], [13, 3, 13]); K9.part(g, 'cy', '#a29bfe', [0, 3.5, 0], [1, 7, 1]);
      rd.spin = new THREE.Group(); g.add(rd.spin); rd.horses = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, h = new THREE.Group(); h.position.set(Math.cos(a) * 4.5, 1.5, Math.sin(a) * 4.5); h.rotation.y = -a; rd.spin.add(h); K9.part(h, 's', pick(Math.random, ['#ffffff', '#ffd1e8', '#a0652d']), [0, 0, 0], [0.5, 0.5, 1.1]); K9.part(h, 's', '#ffffff', [0, 0.6, 0.8], [0.3, 0.4, 0.45]); K9.part(h, 'cyl', '#ffd32a', [0, 1.8, 0], [0.06, 5, 0.06]); rd.horses.push({ h, a, seat: true }); }
      rd.t = 0;
    }
  }
  /* ---------------- the underground: subway, sewers, black market, a secret room ---------------- */
  function buildUnderground(rt, st, R) {
    const B = st.B, f = B.frame(UX, UY, UZ, 0), W2 = 260, D2 = 180, H2 = 14;
    f.box(0, -1, 0, W2, 2, D2, '#4a4a55', { col: true }); f.box(0, H2 + 1, 0, W2, 2, D2, '#2d2d35', { col: true });
    for (const [x, z, w, d] of [[0, -D2 / 2, W2, 2], [0, D2 / 2, W2, 2], [-W2 / 2, 0, 2, D2], [W2 / 2, 0, 2, D2]]) f.box(x, H2 / 2, z, w, H2, d, '#5a5a66', { col: true });
    for (let i = 0; i < 26; i++) f.box(-W2 / 2 + 10 + i * 9.6, H2 - 0.3, 0, 1.2, 0.3, 1.2, '#fff3b0', { kind: 'glow' });
    for (let i = 0; i < 12; i++) f.box(-W2 / 2 + 12 + i * 21, H2 - 0.3, 60, 1.2, 0.3, 1.2, '#fff3b0', { kind: 'glow' }), f.box(-W2 / 2 + 12 + i * 21, H2 - 0.3, -60, 1.2, 0.3, 1.2, '#fff3b0', { kind: 'glow' });
    // subway track loop and the train
    const loop = [[-110, -70], [110, -70], [110, 70], [-110, 70]]; for (let i = 0; i < 4; i++) { const a = loop[i], b = loop[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]); B.add('box', 'plain', '#3d3d48', UX + (a[0] + b[0]) / 2, UY + 0.05, UZ + (a[1] + b[1]) / 2, 6, 0.1, len + 6, [0, ry, 0]); for (const sd of [-1, 1]) B.add('box', 'plain', '#95a5a6', UX + (a[0] + b[0]) / 2 + Math.cos(ry) * sd * 1, UY + 0.2, UZ + (a[1] + b[1]) / 2 - Math.sin(ry) * sd * 1, 0.2, 0.2, len + 6, [0, ry, 0]); }
    st.subway = { loop, u: 0, cars: [] }; for (let i = 0; i < 4; i++) { const g = new (T().Group)(); rt.scene.add(g); st.made.push(g); K9.part(g, 'b', '#dfe6e9', [0, 1.8, 0], [3, 3.2, 9]); K9.part(g, 'b', '#0984e3', [0, 2.2, 0], [3.05, 0.6, 9.05]); K9.part(g, 'b', '#cfe8ff', [0, 2.8, 0], [3.06, 0.9, 8], null, 'glass'); st.subway.cars.push({ g, body: kinBody(rt, st, 3, 3.2, 9, 1.8) }); }
    // stations with stairs up
    const tn = st.tunnels || [], stations = [[-90, -55, 'Town', tn[0] || V3(0, 3, 170)], [90, -55, 'Harbour', tn[1] || V3(150, 3, 280)], [90, 55, 'Factory', tn[2] || V3(260, 6, -150)]];
    for (const [x, z, name, up] of stations) { const sf = B.frame(UX + x, UY, UZ + z, 0); sf.box(0, 0.6, 0, 30, 1.2, 8, '#b2bec3', { col: true }); sf.sign(0, 5, -3.9, 14, 1.6, name.toUpperCase() + ' STATION', { bg: '#0984e3', fg: '#ffffff' }); for (let i = 0; i < 6; i++) sf.box(8, 1.2 + i * 0.6, -1 - i * 0.8, 4, 0.6, 0.8, '#7f8c8d'); st.portals.push({ at: sf.world(8, 1.2, -4), to: 'up', name: 'Stairs up (' + name + ')', dest: up, station: sf.world(0, 1.4, 2) }); }
    // link the surface entrances to their stations
    st.portals.forEach(p => { if (p.to === 'down') { const s2 = st.portals.find(q => q.to === 'up' && q.dest && q.dest.distanceTo(p.at) < 20); p.dest = s2 ? s2.station : V3(UX - 90, UY + 1.4, UZ - 53); } });
    // the black market
    const bm = B.frame(UX - 22, UY, UZ - 26, 0); bm.sign(0, 9, -6, 26, 3, 'BLACK MARKET (VERY SECRET)', { bg: '#111', fg: '#ff3bd4', glow: true });
    for (let i = 0; i < 3; i++) { bm.box(-8 + i * 8, 1, 2, 6, 2, 2.4, '#5a3818', { col: true }); bm.box(-8 + i * 8, 4.2, 2, 6.6, 0.2, 3, pick(R, ['#8e44ad', '#16a085', '#c0392b'])); bm.cyl(-10 + i * 8, 2.4, 2, 0.08, 4.4, '#2d3436'); bm.cyl(-6 + i * 8, 2.4, 2, 0.08, 4.4, '#2d3436'); for (let k = 0; k < 4; k++) bm.box(-9.5 + i * 8 + k, 2.3, 2, 0.5, 0.6, 0.5, pick(R, ['#ffd32a', '#55efc4', '#ff7675', '#74b9ff']), { kind: 'glow' }); }
    st.market = bm.world(0, 0, 6);
    // a green sewer channel with a bridge
    B.add('box', 'glow', '#5de05d', UX + 30, UY + 0.02, UZ, 10, 0.05, 150); B.add('box', 'plain', '#8d5524', UX + 30, UY + 0.4, UZ - 10, 12, 0.4, 4); B.collide(UX + 30, UY + 0.4, UZ - 10, 12, 0.4, 4);
    for (const [x, z, t] of [[-120, 0, 'WOBBLE WAS HERE'], [0, 88, 'BUBBLE POST SUCKS\n- SPEEDY SNAIL'], [120, -20, 'RATS ONLY'], [60, -88, 'DON\'T FEED THE RATS']]) B.sign(UX + x * 1.07, UY + 5, UZ + z * 1.0, 16, 3, t, { bg: '#2d3436', fg: pick(R, ['#ff3bd4', '#55efc4', '#ffd32a', '#ff7675']), border: false, ry: x ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0) });
    // the developer's secret room
    const dr = B.frame(UX + 100, UY, UZ + 82, Math.PI); dr.box(0, 1, 0, 6, 0.2, 3, '#8d5524'); dr.box(0, 0.5, 0, 0.3, 1, 0.3, '#5a3818'); dr.box(0, 2.1, -0.8, 3, 1.8, 0.2, '#2d3436'); dr.sign(0, 2.1, -0.65, 2.8, 1.6, 'MADE WITH\nFIZZ STUDIO', { bg: '#1b1c1f', fg: '#ff5a8a', glow: true }); st.secrets.push({ name: 'Developer\'s Desk', x: UX + 100, z: UZ + 80, y: UY, coins: 200, icon: '💻' });
    st.secrets.push({ name: 'Lost Sock', x: UX + 30, z: UZ + 60, y: UY, coins: 50, icon: '🧦' });
  }
  K10.buildMovers = buildMovers;

  /* =====================================================================
   * THE WORLD COMPONENT
   * ===================================================================== */
  const CSS = `
.w12-say{position:absolute;z-index:36;transform:translate(-50%,-100%);background:#fff;color:#2a1a40;border:3px solid #2a1a40;border-radius:14px;padding:4px 10px;font:800 13px Nunito,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 3px 0 #0005}
.w12-say:after{content:'';position:absolute;left:50%;bottom:-9px;margin-left:-6px;border:6px solid transparent;border-top-color:#2a1a40}
.w12-top{position:absolute;right:14px;top:70px;z-index:40;display:flex;gap:8px;align-items:center;pointer-events:none;font:400 21px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 3px 0 #0007;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 330px)}
.w12-top .pill{background:#1b1340dd;border-radius:14px;padding:5px 12px}.w12-top .stars.on{animation:w12f .5s infinite}@keyframes w12f{50%{color:#5cc8ff}}
.w12-map{position:absolute;right:14px;bottom:14px;z-index:40;width:200px;height:200px;border-radius:50%;border:5px solid #fff;box-shadow:0 6px 0 #0006;overflow:hidden;background:#3a8;pointer-events:none}
.w12-map canvas.top{position:absolute;inset:0;width:100%;height:100%;display:block}
.w12-map canvas.base{position:absolute;left:-25%;top:-25%;width:150%;height:150%;display:block}
.w12-map b{position:absolute;left:0;right:0;top:44%;text-align:center;font:400 18px "Lilita One",Nunito,sans-serif;color:#fff}
.w12-prompt{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);z-index:41;background:#1b1340ee;color:#fff;border-radius:14px;padding:8px 14px;font:800 15px Nunito,sans-serif;pointer-events:none;display:flex;gap:8px;align-items:center}
.w12-prompt kbd{background:#ffd166;color:#2a1a40;border-radius:7px;padding:1px 8px;font:900 14px Nunito,sans-serif}
.w12-big{position:absolute;inset:0;z-index:90;background:#0b0820ee;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;pointer-events:auto}
.w12-big canvas{width:min(84vh,92vw);height:min(84vh,92vw);border-radius:18px;border:6px solid #fff;cursor:crosshair}
.w12-big .row{display:flex;gap:8px}.w12-big button{height:40px;padding:0 16px;border-radius:12px;border:3px solid #fff;background:#2a1a40;color:#fff;font:800 14px Nunito,sans-serif;cursor:pointer}.w12-big button.on{background:#ff5a8a}
.w12-fade{position:absolute;inset:0;z-index:89;background:#000;pointer-events:none;animation:w12fd 1.2s forwards}@keyframes w12fd{0%{opacity:0}40%{opacity:1}100%{opacity:0}}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  /** where drivable things are parked (the starter project puts vehicles here) */
  K10.SPOTS = {
    vans: [[-214, 171, 0], [-204, 171, 0]], superfast: [-190, 172, 0], scooter: [-226, 171, 0], sports: [-141, 196, 180], monster: [598, 18, 90], icecream: [-92, 22, 300], bus: [-40, 304, 90], tractor: [-128, -196, 30], buggy: [588, -18, 45], snowmobile: [56, -136, 0], golfcart: [472, 468, 0], firetruck: [-113, 196, 180], police: [-127, 196, 180],
    limo: [-134, 196, 180], forklift: [-176, 162, 0], garbage: [-238, 170, 0], cart: [-120, 196, 180], bathtub: [-110, 22, 90], couch: [-122, 46, 0], trashcan: [-234, 152, 0], hotdog: [145, 276, 90], shoe: [-20, -288, 0], lawnmower: [-180, -132, 0], gokart: [160, 32, 0], tank: [318, -112, 0], bumper: [190, 88, 0], skateboard: [620, 62, 0], hoverboard: [-198, 178, 0], quad: [-44, -252, 0], unicycle: [228, 258, 0],
    boats: [[146, 322, 0, 'speed'], [182, 326, 0, 'jetski'], [198, 334, 0, 'yacht'], [216, 372, 90, 'pirate'], [-60, 74, 0, 'paddle'], [-52, 80, 30, 'paddle'], [340, 470, 0, 'banana'], [-560, 378, 0, 'duckboat']],
    copters: [[-241, 134, 0], [-284, -112, 0], [236, -600, 0], [690, 70, 0]], planes: [[-330, -186, 0]], rocket: [706, 76], balloon: [-35, 30], cannons: [[-240, 176, 90, 30], [232, 262, 120, 40], [722, 22, 90, 38], [-300, 100, 0, 34], [46, -140, 180, 46], [440, 500, -60, 40]]
  };

  K.def('IsleWorld', {
    label: 'Bubble World (huge world)', cat: 'World', icon: '🌍', color: '#ff8fb8',
    desc: 'A huge, silly world: a downtown where every building is different, suburbs of odd houses, a funfair, docks, an airport, beaches and islands with a volcano, factories, a stadium, farms, a desert with a space centre, forests, snowy mountains, a castle park and an underground with a black market. Full of people with jobs, funny animals, traffic, police, trains, planes, boats, rides and mega bombs. Minimap with M for the big map (and sky-drop travel).',
    defaults: { seed: 11, traffic: 46, people: true, animals: true, police: true, props: true },
    fields: [{ k: 'seed', label: 'Seed (colours and details)', type: 'number' }, { k: 'traffic', label: 'Cars driving around', type: 'number', step: 1, min: 0 }, { k: 'people', label: 'People', type: 'bool', text: 'Lively people with jobs' }, { k: 'animals', label: 'Animals', type: 'bool', text: 'Dogs, dolphins, cows and friends' }, { k: 'police', label: 'Police', type: 'bool', text: 'Chase you when you cause chaos' }, { k: 'props', label: 'Props', type: 'bool', text: 'Balls, crates, cones, hay and explosive barrels' }],
    init(rt, o, c, st) { css(); const s = S10(rt); s.w = st; st.c = c; buildWorld(rt, st, c); },
    update(rt, o, c, st, dt) { worldTick(rt, st, dt); },
    always: true,
    dispose(rt, o, c, st) { for (const x of st.made || []) { rt.scene.remove(x); if (x.geometry) x.geometry.dispose(); } for (const b of st.bodies || []) { try { rt.world.removeBody(b); } catch (e) { /* */ } } for (const p of st.props || []) { try { rt.world.removeBody(p.body); } catch (e) { /* */ } } for (const e of st.ents || []) { if (e.ch) K9.disposeChar(e.ch); if (e.bubEl) e.bubEl.remove(); } for (const el of [st.mapEl, st.topEl, st.promptEl, st.big]) if (el) el.remove(); stopSiren(); stopAmb(); HF = null; if (K8.setPlaces) K8.setPlaces(null); K8.heightOverride = null; K8.hqSpawn = null; }
  });
  function buildWorld(rt, st, c) {
    const THREE = T(), R = rng((+c.seed || 11) * 7919);
    Object.assign(st, { made: [], bodies: [], ents: [], near: [], nearSet: new Set(), cars: [], police: [], props: [], frame: 0, pigeonSpots: [], benches: [], heliPads: [], portals: [], parked: [], ghostSpots: [], rides: [], trampolines: [], cranes: [], lighthouses: [], balls: [], smoke: [], gears: [], bombs: [], windmills: [], secrets: [], hay: [], radars: [], pumps: [], tumble: [], saws: [], fires: [], penguinSpots: [], pens: [] });
    const B = Builder(rt, st, R); B.trampolines = st.trampolines; st.B = B;
    buildGround(rt, st, B);
    K10.buildDistricts(rt, st, B);
    buildMovers(rt, st, R);
    B.finish(details());
    if (c.people !== false) buildPeople(rt, st, R);
    if (c.animals !== false) buildAnimals(rt, st, R);
    buildTraffic(rt, st, R, +c.traffic >= 0 ? +c.traffic : 46);
    if (c.props !== false) buildProps(rt, st, R);
    // hook into the delivery and courier kits
    K8.setPlaces && K8.setPlaces(PLACES); K8.heightOverride = (x, z) => groundAt(x, z); K8.hqSpawn = [PLACES[0].x - 3, groundAt(PLACES[0].x - 3, PLACES[0].z) + 1.6, PLACES[0].z];
    const s8 = K8.state ? K8.state(rt) : {}; s8.city = { c: { police: c.police !== false }, stub: true };
    // map, HUD, prompt
    makeMap(rt, st);
    st.topEl = mk('div', 'w12-top'); st.worldEl = mk('span', 'pill', ''); st.worldEl.style.fontSize = '15px'; st.starsEl = mk('span', 'pill stars', ''); st.powerEl = mk('span', 'pill', ''); st.moneyEl = mk('span', 'pill', ''); st.topEl.append(st.worldEl, st.starsEl, st.powerEl, st.moneyEl); rt.kit.ui.appendChild(st.topEl);
    st.promptEl = mk('div', 'w12-prompt', mk('kbd', '', 'E'), mk('span', '', '')); st.promptEl.style.display = 'none'; rt.kit.ui.appendChild(st.promptEl);
    rt.scene.fog = new THREE.FogExp2(new THREE.Color('#bfe6ff'), 0.0016); if (rt.scene.background && rt.scene.background.isColor) rt.scene.background.set('#8fd3ff');
    if (rt.camera.far < 2200) { rt.camera.far = 2200; rt.camera.updateProjectionMatrix(); }
    prepCull(rt, st);
    // a big floating label over the SUPER FAST CAR, so you can always spot it
    const sfc = rt.objects.find(o => o.name === 'SUPER FAST CAR' && !o.parent);
    if (sfc) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g2 = cv.getContext('2d'); g2.fillStyle = '#ff2d55'; g2.beginPath(); g2.roundRect ? g2.roundRect(6, 6, 500, 116, 40) : g2.rect(6, 6, 500, 116); g2.fill(); g2.lineWidth = 8; g2.strokeStyle = '#ffffff'; g2.stroke(); g2.fillStyle = '#ffffff'; g2.font = '400 64px "Lilita One", Impact, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('⚡ SUPER FAST ⚡', 256, 68);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: true })); sp.scale.set(4.4, 1.1, 1); sp.position.set(0, 3.4, 0); sp.raycast = () => {}; sp.castShadow = false; sfc.node.add(sp); st.sfcLabel = sp; }
    const saved = K9.store ? K9.store.get('coins', 0) : 0; if (saved && rt.vm && !rt.vm.globals.get('__money')) K.addMoney(rt, saved);
  }
  /* ---------------- props you can kick, throw and blow up ---------------- */
  function buildProps(rt, st, R) {
    const THREE = T(), CANNON = C();
    const prop = (kind, x, z, y) => {
      let shape, geo, color, mass, h;
      switch (kind) {
        case 'crate': shape = new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)); geo = new THREE.BoxGeometry(1, 1, 1); color = '#d4a056'; mass = 6; h = 0.5; break;
        case 'cone': shape = new CANNON.Cylinder(0.08, 0.32, 0.8, 8); geo = new THREE.ConeGeometry(0.32, 0.8, 8); color = '#ff7a1a'; mass = 1; h = 0.4; break;
        case 'beach': shape = new CANNON.Sphere(0.9); geo = new THREE.IcosahedronGeometry(0.9, 1); color = pick(R, PASTEL); mass = 1.5; h = 0.9; break;
        case 'giant': shape = new CANNON.Sphere(3); geo = new THREE.IcosahedronGeometry(3, 2); color = '#ff5a8a'; mass = 20; h = 3; break;
        case 'volley': case 'golf': shape = new CANNON.Sphere(kind === 'golf' ? 1.2 : 0.4); geo = new THREE.IcosahedronGeometry(kind === 'golf' ? 1.2 : 0.4, 1); color = '#ffffff'; mass = kind === 'golf' ? 4 : 0.6; h = kind === 'golf' ? 1.2 : 0.4; break;
        case 'hay': shape = new CANNON.Cylinder(0.9, 0.9, 1.2, 10); geo = new THREE.CylinderGeometry(0.9, 0.9, 1.2, 10); color = '#f6d365'; mass = 12; h = 0.9; break;
        case 'tire': shape = new CANNON.Cylinder(0.6, 0.6, 0.4, 10); geo = new THREE.TorusGeometry(0.45, 0.2, 8, 14); color = '#2d3436'; mass = 3; h = 0.6; break;
        default: shape = new CANNON.Cylinder(0.45, 0.45, 1.2, 10); geo = new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10); color = '#e8323c'; mass = 8; h = 0.6;
      }
      const body = new CANNON.Body({ mass, linearDamping: 0.12, angularDamping: 0.25 }); body.addShape(shape); body.position.set(x, (y === undefined ? groundAt(x, z) : y) + h + 0.05, z);
      if (kind === 'hay') body.quaternion.setFromEuler(0, 0, Math.PI / 2);
      body.allowSleep = true; body.sleepSpeedLimit = 0.3; body.sleepTimeLimit = 1; rt.world.addBody(body);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5, flatShading: kind !== 'beach' })); mesh.castShadow = true; rt.scene.add(mesh); st.made.push(mesh);
      if (kind === 'barrel') { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.25, 10), new THREE.MeshBasicMaterial({ color: '#ffd84a' })); mesh.add(band); }
      if (kind === 'beach' || kind === 'giant') for (let i = 0; i < 3; i++) { const st2 = new THREE.Mesh(new THREE.TorusGeometry(kind === 'giant' ? 3.01 : 0.905, kind === 'giant' ? 0.25 : 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: ['#ffffff', '#ffd166', '#74b9ff'][i] })); st2.rotation.set(i * 1.05, i * 0.7, 0); mesh.add(st2); }
      const p = { kind, body, mesh, home: [x, body.position.y, z] }; st.props.push(p);
      if (kind === 'barrel') body.addEventListener('collide', e => { if (rt.time < 8 || p.gone) return; const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 7.5) setTimeout(() => barrelBoom(rt, st, p), 60); });
      return p;
    };
    st.prop = prop;
    for (const [x, z, k] of st.balls) prop(k === 'volley' ? 'volley' : k === 'giant' ? 'giant' : k === 'golf' ? 'golf' : 'beach', x, z);
    for (let i = 0; i < 8; i++) { const x = -330 + R() * 30, z = 200 + R() * 40; if (natural(x, z) > 0.3) prop('beach', x, z); }
    for (let i = 0; i < 4; i++) prop('beach', 455 + R() * 20, 500 + R() * 10);
    for (const [x, z] of st.hay) prop('hay', x, z);
    for (let k = 0; k < 12; k++) prop('crate', -222 + (k % 4) * 1.05, 162 + Math.floor(k / 4) * 1.05);
    for (let k = 0; k < 12; k++) prop('crate', 168 + (k % 4) * 1.1, 282 + Math.floor(k / 4) * 1.1);
    for (let k = 0; k < 16; k++) prop('cone', 560 + k * 2.6, 30);
    for (let k = 0; k < 8; k++) prop('tire', 620 + R() * 30, 50 + R() * 20);
    for (const [x, z] of [[300, -108], [302, -110], [298, -111], [250, -160], [253, -158], [-560, 440], [-562, 442], [180, 300], [183, 301], [700, 40], [703, 42], [-262, 120], [-90, -220]]) prop('barrel', x, z);
    void THREE;
  }
  function barrelBoom(rt, st, p) {
    if (p.gone) return; p.gone = true; try { rt.world.removeBody(p.body); } catch (e) { /* */ } p.mesh.visible = false;
    const at = p.body.position; if (K8.boom) K8.boom(rt, at.x, at.y, at.z, 9, true);
    setTimeout(() => { if (!rt.world) return; p.gone = false; p.body.position.set(...p.home); p.body.velocity.set(0, 0, 0); p.body.angularVelocity.set(0, 0, 0); p.body.quaternion.set(0, 0, 0, 1); rt.world.addBody(p.body); p.mesh.visible = true; }, 60000);
  }
  // explosions knock over our people, cars and props too
  (K8.boomHooks || []).push((rt, x, y, z, radius) => {
    const st = rt.w12 && rt.w12.w; if (!st) return; const at = V3(x, y, z);
    for (const e of st.near) { const d = e.pos.distanceTo(at); if (d < radius * 1.3) { const dir = e.pos.clone().sub(at); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize(); knockEnt(rt, st, e, V3(dir.x * 12, 12, dir.z * 12), d < radius * 0.6); } }
    for (const c of st.cars) { const d = Math.hypot(c.x - x, c.z - z); if (d < radius * 1.3) knockCar(rt, c, (c.x - x) / (d || 1) * 14, (c.z - z) / (d || 1) * 14, 3.5); }
    for (const p of st.props) { if (p.gone) continue; const b = p.body, dx = b.position.x - x, dy = b.position.y - y + 1, dz = b.position.z - z, dd = Math.hypot(dx, dy, dz); if (dd < radius * 1.5) { const f = (1 - dd / (radius * 1.5)) * 20 / Math.max(1, b.mass * 0.15); b.wakeUp(); b.velocity.x += dx / dd * f; b.velocity.y += Math.abs(dy / dd) * f + f * 0.6; b.velocity.z += dz / dd * f; if (p.kind === 'barrel' && dd < radius * 0.8) setTimeout(() => barrelBoom(rt, st, p), 150 + Math.random() * 200); } }
  });

  /* ---------------- rides: E to hop on ---------------- */
  function startRide(rt, st, ride) {
    const o = rt.player, s9 = rt.c12; if (!o || !o.body || !s9) return;
    if (s9.rag && K9.endRagdoll) K9.endRagdoll(rt, true);
    const b = o.body, CANNON = C();
    st.riding = Object.assign(ride, { saved: { type: b.type, mask: b.collisionFilterMask, resp: b.collisionResponse } });
    b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.collisionFilterMask = 0; b.velocity.set(0, 0, 0);
    if (o.ctrl) o.ctrl.canMove = false;
    s9.ride = { feet: ride.seat().feet, yaw: ride.seat().yaw, mode: 'sit' };
    sfx(rt, 'pop'); toast(rt, ride.hint || 'Press E to hop off', 2);
  }
  function endRide(rt, st, keepPhysics) {
    const r = st.riding, o = rt.player, s9 = rt.c12; if (!r) return; st.riding = null; if (s9) s9.ride = null;
    if (r.onEnd) r.onEnd();
    if (!keepPhysics && o && o.body) { const b = o.body, sv = r.saved || {}; b.type = sv.type !== undefined ? sv.type : C().Body.DYNAMIC; b.collisionResponse = sv.resp !== undefined ? sv.resp : true; b.collisionFilterMask = sv.mask !== undefined ? sv.mask : -1; const p = r.seat().feet; b.position.set(p.x + 1.6, p.y + 1, p.z); b.velocity.set(0, 0, 0); if (o.ctrl) o.ctrl.canMove = true; }
  }
  K10.endRide = rt => { const st = rt.w12 && rt.w12.w; if (st) endRide(rt, st); };
  K.hooks.move = K.hooks.move || [];
  K.hooks.move.push((rt, dt) => {
    const st = rt.w12 && rt.w12.w; if (!st || !rt.player || !rt.player.body) return;
    const s9 = rt.c12, b = rt.player.body;
    if (st.riding) {
      if (s9 && s9.rag) { s9.saved = st.riding.saved; endRide(rt, st, true); return; }
      const sp = st.riding.seat(); b.position.set(sp.feet.x, sp.feet.y + 0.8, sp.feet.z); b.velocity.set(0, 0, 0); if (s9 && s9.ride) { s9.ride.feet = sp.feet; s9.ride.yaw = sp.yaw; }
      if (st.riding.control) st.riding.control(dt);
      return;
    }
    // conveyor belts carry you along
    if (st.conveyor) { const cv = st.conveyor, p = b.position, ux = cv.b.x - cv.a.x, uz = cv.b.z - cv.a.z, L = Math.hypot(ux, uz) || 1, t2 = ((p.x - cv.a.x) * ux + (p.z - cv.a.z) * uz) / (L * L), side = Math.abs((p.x - cv.a.x) * uz - (p.z - cv.a.z) * ux) / L; if (t2 > 0 && t2 < 1 && side < cv.w / 2 + 0.3 && p.y < (cv.y || 0) + 3.2) { b.velocity.x += (ux / L * 4 - b.velocity.x) * Math.min(1, dt * 6); b.velocity.z += (uz / L * 4 - b.velocity.z) * Math.min(1, dt * 6); } }
    // trampolines and bouncy mushrooms
    const half = rt.player.ctrl ? rt.player.ctrl.height / 2 : 0.8, feet = b.position.y - half;
    for (const t of st.trampolines) { const dx = b.position.x - t.at.x, dz = b.position.z - t.at.z; if (dx * dx + dz * dz < t.r * t.r && feet < t.at.y + 0.5 && feet > t.at.y - 0.7 && b.velocity.y <= 0.5) { b.velocity.y = t.r > 4 ? 15 : 19; if (rt.player.ctrl) rt.player.ctrl.lastGrounded = -1; sfx(rt, 'boing', 0.8); break; } }
  });
  function seatOn(obj, off, yawFn) { return () => { const p = obj.getWorldPosition(new (T().Vector3)()); if (off) p.add(off); const q = obj.getWorldQuaternion(new (T().Quaternion)()), e = new (T().Euler)().setFromQuaternion(q, 'YXZ'); return { feet: p, yaw: yawFn ? yawFn(e.y) : e.y }; }; }
  /** what can I do here? (rides, animals, portals, shops, buttons) */
  function interactables(rt, st, me) {
    const list = [], THREE = T(), add = (d, label, fn) => list.push({ d, label, fn });
    for (const rd of st.rides) {
      if (rd.cabins) for (const cb of rd.cabins) { const p = cb.g.position; const d = me.distanceTo(p); if (d < 4) add(d, 'Ride the Ferris wheel', () => startRide(rt, st, { seat: seatOn(cb.g, V3(0, -0.25, 0), y => y), hint: 'Wheee! Press E to hop off (careful up high!)' })); }
      if (rd.carts) for (const ct of rd.carts) { const d = me.distanceTo(ct.g.position); if (d < 4) add(d, 'Ride the rollercoaster', () => startRide(rt, st, { seat: seatOn(ct.g, V3(0, 0.6, 0)), hint: 'Hold on to your wobbles! E to hop off' })); }
      if (rd.horses) for (const hr of rd.horses) { const p = hr.h.getWorldPosition(new THREE.Vector3()); const d = me.distanceTo(p); if (d < 3.5) add(d, 'Ride a carousel horse', () => startRide(rt, st, { seat: seatOn(hr.h, V3(0, 0.3, 0), y => y), hint: 'Round and round! E to hop off' })); }
    }
    if (st.gondolas) for (const gd of st.gondolas) { const d = me.distanceTo(gd.g.position); if (d < 4) add(d, 'Ride the cable car', () => startRide(rt, st, { seat: seatOn(gd.g, V3(0, -1, 0)), hint: 'Nice view! E to hop off' })); }
    if (st.bumper && st.bumper.cars) { const pc = st.bumper.cars[0], d = me.distanceTo(V3(pc.x, me.y, pc.z)); if (d < 3.5) add(d, 'Drive a bumper car', () => startRide(rt, st, { seat: () => ({ feet: V3(pc.x, groundAt(pc.x, pc.z) + 0.6, pc.z), yaw: pc.yaw }), hint: 'WASD to drive, BONK everyone! E to hop off', control: dt => bumperControl(rt, st, pc, dt), onEnd: () => { pc.vx = pc.vz = 0; } })); }
    if (st.subway) for (const sc of st.subway.cars) { const d = me.distanceTo(sc.g.position); if (d < 5) add(d, 'Ride the subway', () => startRide(rt, st, { seat: seatOn(sc.g, V3(0, 0.5, 0)), hint: 'Next stop… somewhere! E to hop off' })); }
    if (st.train) for (const tc of st.train.cars) { const d = me.distanceTo(tc.g.position); if (d < 5) add(d, 'Ride the train', () => startRide(rt, st, { seat: seatOn(tc.g, V3(0, 3.3, 0)), hint: 'Riding on top! E to hop off' })); }
    for (const e of st.near) {
      const d = me.distanceTo(e.pos); if (d > 4) continue;
      if (e.a === 'dolphin') add(d, 'Ride the dolphin (it\'s a bit wild)', () => dolphinRide(rt, st, e));
      else if (e.a === 'dog' && !e.tamed) add(d, 'Pet the dog', () => tame(rt, st, e));
      else if (e.a === 'cow') add(d, 'Pat the cow', () => { e.bubble = { text: 'MOO?', until: rt.time + 2 }; sfx(rt, 'moo', 0.8, e.pos); });
      else if (e.seller) add(d, 'Shop at the black market', () => { if (K10.openShop) K10.openShop(rt, 'black'); else toast(rt, 'Shop closed.', 1.5); });
      else if (e.special === 'sleeper') add(d, 'Wake him up', () => { e.awake = rt.time + 10; say(rt, e, pick(Math.random, ['WHA-? I\'m awake!', 'Five more minutes!', 'Was I snoring? I wasn\'t snoring.'])); });
      else if (e.kind === 'person' && e.lines) add(d, 'Talk to ' + e.name, () => say(rt, e, pick(Math.random, e.lines), 4));
    }
    for (const p of st.portals) { const d = me.distanceTo(V3(p.at.x, me.y, p.at.z)); if (d < 4) add(d, p.to === 'down' ? '🚇 Go down to the underground' : '⬆️ Climb up to the street', () => teleport(rt, st, p.dest)); }
    if (st.button && me.distanceTo(st.button) < 3.5) add(me.distanceTo(st.button), 'Press the button (don\'t)', () => pressButton(rt, st));
    if (st.striker && me.distanceTo(st.striker) < 3.5) add(me.distanceTo(st.striker), 'Test your strength', () => striker(rt, st));
    for (const b of st.bombs) { const d = me.distanceTo(V3(b.x, me.y, b.z)); if (d < 6 && !b.cool && !b.fuse) add(d, 'Poke the mega bomb (bad idea)', () => lightBomb(rt, st, b)); }
    if (st.market && me.distanceTo(st.market) < 6) add(me.distanceTo(st.market), 'Browse the black market', () => { if (K10.openShop) K10.openShop(rt, 'black'); });
    list.sort((a, b) => a.d - b.d); return list[0] || null;
  }
  function teleport(rt, st, to) {
    if (!to || !rt.player) return; const fade = mk('div', 'w12-fade'); rt.kit.ui.appendChild(fade); setTimeout(() => fade.remove(), 1300); sfx(rt, 'whoosh');
    setTimeout(() => { if (rt.kit.driving) K.exitCar(rt); rt.setWorldPos(rt.player, new L.Vec(to.x, to.y + 1.2, to.z)); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); }, 450);
  }
  function bumperControl(rt, st, pc, dt) {
    const yaw = pc.yaw; let th = 0, tr = 0; if (rt.keys.has('w')) th += 1; if (rt.keys.has('s')) th -= 1; if (rt.keys.has('a')) tr += 1; if (rt.keys.has('d')) tr -= 1;
    pc.yaw += tr * 2.6 * dt; pc.vx += Math.sin(yaw) * th * 14 * dt; pc.vz += Math.cos(yaw) * th * 14 * dt;
  }
  function dolphinRide(rt, st, e) {
    e.ride = { t: 0, end: 12 + Math.random() * 8, vy: 0, spin: 0 }; sfx(rt, 'dolphin'); banner(rt, '🐬 EEEEE!', 1.4);
    startRide(rt, st, { e, seat: () => ({ feet: e.pos.clone().add(V3(0, 0.75, 0)), yaw: e.yaw }), hint: 'The dolphin is going NUTS! Steer with A/D!', control: dt => {
      const r = e.ride; r.t += dt; const steer = (rt.keys.has('a') ? 1 : 0) - (rt.keys.has('d') ? 1 : 0);
      e.yaw += (steer * 2 + Math.sin(r.t * 3.7) * 2.4 + (Math.random() - 0.5) * 3) * dt; const sp = 14 + Math.sin(r.t * 1.3) * 6;
      e.pos.x += Math.sin(e.yaw) * sp * dt; e.pos.z += Math.cos(e.yaw) * sp * dt; if (groundAt(e.pos.x, e.pos.z) > SEA - 1) { e.yaw += Math.PI * 0.7; }
      r.vy -= 22 * dt; e.pos.y += r.vy * dt; if (e.pos.y < SEA - 0.3) { e.pos.y = SEA - 0.3; if (Math.random() < 0.06) { r.vy = 8 + Math.random() * 8; sfx(rt, 'dolphin', 0.8); rt.burst(e.pos.clone(), 'splash'); } else r.vy = 0; }
      if (r.t > r.end) { endRide(rt, st); if (K9.startRagdoll) K9.startRagdoll(rt, 3, Math.sin(e.yaw) * 14, 20, Math.cos(e.yaw) * 14, { explosion: true }); sfx(rt, 'waah'); banner(rt, '🐬 YEET!', 1.6); e.ride = null; }
    } });
  }
  const BUTTON = [
    (rt, st) => { banner(rt, '🦆 IT\'S RAINING DUCKS', 2); const me = ppos(rt); for (let i = 0; i < 25; i++) setTimeout(() => { const p = st.prop('beach', me.x + (Math.random() - 0.5) * 16, me.z + (Math.random() - 0.5) * 16, me.y + 15); p.mesh.material.color.set('#ffe066'); setTimeout(() => { try { rt.world.removeBody(p.body); } catch (e) { /* */ } rt.scene.remove(p.mesh); st.props.splice(st.props.indexOf(p), 1); }, 20000); }, i * 60); },
    (rt) => { banner(rt, '🚀 BOING', 1.5); if (K9.startRagdoll) K9.startRagdoll(rt, 3, 0, 26, 0, { explosion: true }); },
    (rt, st) => { banner(rt, '💃 EVERYBODY DANCE', 2); st.danceUntil = rt.time + 12; sfx(rt, 'kazoo'); },
    (rt) => { banner(rt, '🌙 LOW GRAVITY', 2); const g0 = rt.world.gravity.y; rt.world.gravity.y = -5; setTimeout(() => { if (rt.world) rt.world.gravity.y = g0; }, 12000); },
    (rt) => { banner(rt, '📯 HONK', 1.5); sfx(rt, 'airhorn'); rt.burst(ppos(rt).add(V3(0, 2, 0)), 'confetti'); },
    (rt) => { banner(rt, 'Nothing happened.', 2); setTimeout(() => { sfx(rt, 'sadTrombone'); }, 600); },
    (rt) => { banner(rt, '💰 FREE MONEY (5)', 2); K.addMoney(rt, 5); sfx(rt, 'chaching'); }
  ];
  function pressButton(rt, st) { if (rt.time < (st.btnT || 0)) { toast(rt, 'The button is recharging. It needs a nap.', 1.5); return; } st.btnT = rt.time + 6; sfx(rt, 'click', 1); pick(Math.random, BUTTON)(rt, st); }
  function striker(rt, st) { const strong = rt.c12 && rt.c12.power && rt.c12.power.id === 'slap' && rt.c12.power.until > rt.time; const k = strong ? 1 : Math.random() * 0.95; st.puck = { t: 0, k }; sfx(rt, 'punch'); setTimeout(() => { if (k > 0.9) { sfx(rt, 'bell'); banner(rt, '🔔 SUPER STRONG! +🪙20', 2); K.addMoney(rt, 20); } else toast(rt, pick(Math.random, ['Weak!', 'Meh.', 'Did you even try?', 'So close!']), 1.5); }, 600); }

  /* ---------------- every frame ---------------- */
  const CHAR_BUDGET = 22, CHAR_RANGE = 125;
  /* far-away things are hidden: the fog hides them anyway, and it keeps the game fast */
  function prepCull(rt, st) {
    const THREE = T(), VIEW = { chunk: 820, ground: 1800, detail: 520, sign: 260 }, SMALL = { flower: 120, tuft: 110, shell: 60, reed: 120, cone: 150, runlight: 320, hydrant: 150, bin: 150, bollard: 120, phone: 150, vending: 150, bench: 170, crop: 200, mushroom: 170, barrel: 170, lamp: 260, bush: 240, rock: 360, rock2: 560 };
    st.cull = [];
    for (const m of st.made) { const k = m.userData && m.userData.w12s; if (!k) continue; let c, r; if (m.isInstancedMesh || k === 'chunk' || k === 'ground') { const bs = m.isInstancedMesh ? m.boundingSphere : (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)); if (!bs) continue; c = bs.center.clone().applyMatrix4(m.matrixWorld); r = bs.radius; } else { c = m.position.clone(); r = 8; } st.cull.push({ m, x: c.x, z: c.z, r, far: (k === 'detail' && SMALL[m.userData.w12t]) || VIEW[k] || 500 }); }
    st.movers = []; for (const m of st.made) if (m.userData && m.userData.w12mv) { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m); if (b.isEmpty()) continue; const cen = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()); st.movers.push({ m, off: cen.sub(m.position), r: sz.length() / 2 }); }
    st.vehicles = rt.objects.filter(o => !o.parent && ['Vehicle', 'IsleBoat', 'IsleCopter', 'IslePlane', 'IsleRocket', 'IsleBalloon', 'IsleCannon'].some(t => K.entry(o, t)));
  }
  function cullTick(rt, st) {
    const cp = rt.camera.getWorldPosition(new (T().Vector3)()), under = cp.x > 1200;
    const cs = st.cullScale || 1; for (const c of st.cull) { const d = Math.hypot(c.x - cp.x, c.z - cp.z) - c.r; c.m.visible = !under && d < c.far * cs; }
    for (const mv of st.movers || []) { const p = mv.m.position, d = Math.hypot(p.x + mv.off.x - cp.x, p.z + mv.off.z - cp.z) - mv.r; mv.m.visible = !under && d < 700 && !mv.m.userData.hidden; }
    const drv = rt.kit.driving && rt.kit.driving.o;
    for (const o of st.vehicles || []) { if (o.destroyed) continue; const p = o.node.position, d = Math.hypot(p.x - cp.x, p.z - cp.z), vis = o === drv || (!under && d < 330); if (o.w12vis !== vis) { o.w12vis = vis; for (const ch of o.node.children) ch.visible = vis; } }
  }
  /** your car hits people and animals: they go FLYING (and other players get knocked out) */
  function runOver(rt, st, drv, dv, dsp) {
    const o = drv.o, s2 = drv.st, yaw = o.node.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), sgn = Math.sign(s2.speed || 1), hl = (s2.halfLen || 2.2) + 0.5, hw = (s2.halfW || 1.1) + 0.45;
    const inBox = (x, y, z) => { const dx = x - dv.x, dz = z - dv.z, a = dx * fx + dz * fz, b = dx * fz - dz * fx; return Math.abs(a) < hl && Math.abs(b) < hw && Math.abs(y - dv.y) < 2.6 ? [a, b] : null; };
    const fling = (b, sp) => { const side = Math.sign(b) || 1, f = Math.min(sp, 45); return [fx * sgn * f * 1.25 + fz * side * f * 0.25, 7 + f * 0.55, fz * sgn * f * 1.25 - fx * side * f * 0.25]; };
    for (const e of st.near) {
      if (e.fl > 0 || e.grabbed || (e.kind !== 'person' && e.kind !== 'animal') || (e.scale || 1) > 2 || e.ufo) continue;
      const hit = inBox(e.pos.x, e.pos.y + 0.6, e.pos.z); if (!hit) continue;
      const v = fling(hit[1], dsp); knockEnt(rt, st, e, V3(v[0], v[1], v[2]), dsp > 8);
      if (dsp > 8) { sfx(rt, Math.random() < 0.5 ? 'smack' : 'bonk', 1, e.pos); rt.shakeAmt = 0.15; rt.shakeDur = rt.shakeT = 0.15; if (e.kind === 'person' && Math.random() < 0.5) say(rt, e, pick(Math.random, ['WAAAH!', 'MY HAT!', 'NOT AGAIN!', 'WHEEEE!', 'I\'M FLYING!', 'OUCH!']), 1.5); }
      if (K8.heat && e.kind === 'person') K8.heat(rt, 0.1);
    }
    if (rt.net) for (const [pid, av] of rt.net.avatars) { if (!av.cur || rt.time < (av.hitT || 0)) continue; const hit = inBox(av.cur.x, av.cur.y, av.cur.z); if (!hit) continue; av.hitT = rt.time + 1.5; const v = fling(hit[1], dsp); K.netSend(rt, '__c12 punch', { to: pid, car: 1, vx: +v[0].toFixed(1), vy: +v[1].toFixed(1), vz: +v[2].toFixed(1), name: rt.net.name, from: rt.net.id }); sfx(rt, 'smack', 1, av.cur); }
  }
  function worldTick(rt, st, dt) {
    const THREE = T(), me = ppos(rt), s9 = rt.c12 || {}, drv = rt.kit.driving, dv = drv && drv.o ? drv.o.node.getWorldPosition(new THREE.Vector3()) : null, dsp = drv ? Math.abs(drv.st.speed !== undefined ? drv.st.speed : drv.st.vel ? drv.st.vel.length() : 0) : 0;
    st.frame++;
    if (st.frame % 6 === 1) cullTick(rt, st);
    // who is near? (people get characters, animals get meshes)
    st.wasNear = st.near; st.near = []; st.nearSet = new Set();
    const cand = [];
    for (const e of st.ents) { const d = Math.abs(e.pos.x - me.x) + Math.abs(e.pos.z - me.z); e.d = d; if (d < 150) { st.near.push(e); st.nearSet.add(e); } if (e.kind === 'person' && d < 180) cand.push(e); }
    cand.sort((a, b) => a.d - b.d);
    let built = 0;
    cand.forEach((e, i) => { const want = i < CHAR_BUDGET && e.d < CHAR_RANGE; if (want && !e.ch && built < 2) { e.ch = K9.buildChar(e.outfit, { name: e.name }); rt.scene.add(e.ch.g); built++; } if (e.ch) e.ch.g.visible = want; });
    for (const e of st.ents) { if (e.ch && e.d > 260) { K9.disposeChar(e.ch); e.ch = null; e.props = null; } if (e.kind === 'animal') { if (!e.mesh && e.d < 170) { e.mesh = animalMesh(e.a); rt.scene.add(e.mesh); st.made.push(e.mesh); } if (e.mesh) e.mesh.visible = e.d < 170; } }
    // update everyone (near ones every frame, far ones now and then)
    for (let i = 0; i < st.ents.length; i++) {
      const e = st.ents[i], near = st.nearSet.has(e); if (!near && (st.frame + i) % 12) continue;
      const edt = near ? dt : dt * 12;
      if (e.kind === 'person') { const r = personTick(rt, st, e, edt, me, near) || {}; if (e.ch && e.ch.g.visible) posePerson(rt, st, e, r, dt); }
      else { animalTick(rt, st, e, edt, me, near); if (e.mesh && e.mesh.visible) poseAnimal(rt, e, dt); }
    }
    bubbles(rt, st);
    trafficTick(rt, st, dt, me, drv, dv, dsp);
    if (drv && dv && dsp > 2.5) runOver(rt, st, drv, dv, dsp);
    if (st.c.police !== false) policeTick(rt, st, dt, me, drv);
    moversTick(rt, st, dt, me);
    for (const p of st.props) { if (p.gone) continue; p.mesh.position.copy(p.body.position); p.mesh.quaternion.copy(p.body.quaternion); if (p.body.position.y < -40 && p.body.position.x < 1200) { p.body.position.set(...p.home); p.body.velocity.set(0, 0, 0); } }
    // goals at the stadium
    const gb = st.props.find(p => p.kind === 'giant'); if (gb && st.goals) for (const g of st.goals) { const bp = gb.body.position; if (Math.abs(bp.x - g.x) < 3.5 && Math.abs(bp.z - g.z) < g.w / 2 && bp.y < 7) { st.score = st.score || [0, 0]; st.score[g.x < -250 ? 1 : 0]++; banner(rt, '⚽ GOOOAL!', 2.2); sfx(rt, 'cheer'); sfx(rt, 'airhorn', 0.5); rt.burst(V3(bp.x, bp.y + 2, bp.z), 'confetti'); bp.set(-250, 5, 410); gb.body.velocity.set(0, 0, 0); } }
    // secrets
    for (const sc of st.secrets) { if (sc.got) continue; const d = Math.hypot(me.x - sc.x, me.z - sc.z); if (!sc.mesh && d < 120) { sc.mesh = new THREE.Group(); K9.part(sc.mesh, 'b', '#ffd32a', [0, 0, 0], 1.1, null, 'metal'); K9.part(sc.mesh, 'ring', '#ffffff', [0, 0, 0], 1, [Math.PI / 2, 0, 0], 'glow'); sc.mesh.position.set(sc.x, (sc.y !== undefined ? sc.y : groundAt(sc.x, sc.z)) + 1.4, sc.z); rt.scene.add(sc.mesh); st.made.push(sc.mesh); } if (sc.mesh) { sc.mesh.rotation.y += dt * 2; sc.mesh.position.y += Math.sin(rt.time * 3) * 0.01; } if (d < 2.4 && Math.abs(me.y - (sc.mesh ? sc.mesh.position.y : me.y)) < 4) { sc.got = true; if (sc.mesh) sc.mesh.visible = false; const key = 'secret:' + sc.name, seen = K9.store && K9.store.get(key, false); banner(rt, sc.icon + ' SECRET FOUND: ' + sc.name.toUpperCase(), 3); sfx(rt, 'tada'); rt.burst(me.clone().add(V3(0, 1, 0)), 'confetti'); if (!seen) { K.addMoney(rt, sc.coins); K9.store && K9.store.set(key, true); toast(rt, '+🪙' + sc.coins, 2); } else toast(rt, '(You already found this one before)', 2); } }
    // the prompt for E
    const it = rt.kit.modal || s9.menu ? null : st.riding ? { label: 'Hop off' } : interactables(rt, st, me);
    st.current = it; const show = !!it && !(it.d !== undefined && K10.focusDist(rt) < it.d + 0.4);
    st.promptEl.style.display = show ? '' : 'none'; if (show) st.promptEl.lastChild.textContent = it.label;
    // fall out of the world: back to HQ
    if (rt.player && rt.player.body && me.y < (me.x > 1200 ? UY - 30 : -40) && !s9.rag) { const h = K8.hqSpawn; rt.setWorldPos(rt.player, new L.Vec(h[0], h[1], h[2])); rt.player.body.velocity.set(0, 0, 0); toast(rt, 'Whoops! Back to HQ.', 2); }
    // sun shadows and the sea follow you
    if (!st.sun) rt.scene.traverse(o => { if (!st.sun && o.isDirectionalLight && o.userData.isSun) st.sun = o; });
    if (st.sun && st.sun.parent) { const lw = st.sun.getWorldPosition(new THREE.Vector3()), tw = st.sun.target.getWorldPosition(new THREE.Vector3()), dir = tw.sub(lw).normalize(), want = me.clone().addScaledVector(dir, -80), par = st.sun.parent; if (par.parent) par.parent.worldToLocal(want); par.position.copy(want); }
    if (st.sea) { st.sea.position.y = Math.sin(rt.time * 0.8) * 0.05; st.sea.visible = st.ocean.visible = me.x < 1200; if (st.seaTex) { st.seaTex.offset.x = rt.time * 0.006; st.seaTex.offset.y = rt.time * 0.004; } }
    if ((st.mt = (st.mt || 0) + dt) > 0.06) { st.mt = 0; drawMini(rt, st); }
    hud(rt, st);
    ambience(rt, st, me, dt);
    if ((st.saveT = (st.saveT || 0) + dt) > 3) { st.saveT = 0; if (K9.store) K9.store.set('coins', K.money(rt)); }
  }
  /** dress and pose a person every frame */
  function posePerson(rt, st, e, r, dt) {
    const THREE = T(), ch = e.ch, sc = e.scale || 1;
    if (e.fl > 0 || r.flop) { if (!e.q) e.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.3, e.yaw, 0)); if (e.spin && !e.grabbed) { const s2 = e.spin, w = new THREE.Quaternion().setFromEuler(new THREE.Euler(s2.x * dt, s2.y * dt, s2.z * dt)); e.q.multiply(w); } K9.poseFlop(ch, e.pos.clone().add(V3(0, 0.35 * sc, 0)), e.q, dt); K9.koStars(ch, e.ko, rt.time); propPose(rt, e, null); return; }
    K9.koStars(ch, false);
    const emote = st.danceUntil > rt.time ? 'dance' : r.emote || null;
    K9.poseStanding(ch, { feet: e.pos, yaw: e.yaw, vel: e.vel, grounded: true, dt, targets: r.targets || [null, null], pulls: [0.3, 0.3], stretch: [false, false], mode: r.mode || 'walk', emote, scale: sc });
    propPose(rt, e, r.props);
  }
  /** little things people hold */
  function propPose(rt, e, kind) {
    const THREE = T(), ch = e.ch;
    if (!kind) { if (e.prop) e.prop.visible = false; return; }
    if (!e.prop || e.propKind !== kind) { if (e.prop) ch.g.remove(e.prop); e.propKind = kind; const g = e.prop = new THREE.Group(); ch.g.add(g); const P = (k, c, p, s, ro, m) => K9.part(g, k, c, p, s, ro, m);
      switch (kind) { case 'broom': P('cyl', '#a0652d', [0, 0, 0], [0.04, 1.6, 0.04]); P('co', '#f6d365', [0, -0.85, 0], [0.18, 0.4, 0.18], [Math.PI, 0, 0]); break; case 'hammer': P('cyl', '#a0652d', [0, 0, 0], [0.03, 0.5, 0.03]); P('b', '#636e72', [0, 0.25, 0], [0.25, 0.12, 0.12]); break; case 'stop': P('cyl', '#dfe6e9', [0, -0.3, 0], [0.03, 1.2, 0.03]); { const sgn = P('cy', '#e74c3c', [0, 0.4, 0], [0.4, 0.05, 0.4], [Math.PI / 2, 0, 0]); void sgn; P('b', '#ffffff', [0, 0.4, 0.04], [0.5, 0.12, 0.02]); } break; case 'paper': P('b', '#f5f6fa', [0, 0, 0], [0.9, 0.02, 0.6]); P('b', '#2d3436', [0.1, 0.012, 0.05], [0.5, 0.01, 0.06]); break;
        case 'pizza': P('cy', '#ffcc66', [0, 0, 0], [0.45, 0.04, 0.45]); for (let i = 0; i < 4; i++) P('cy', '#c0392b', [Math.cos(i) * 0.2, 0.03, Math.sin(i) * 0.2], [0.06, 0.02, 0.06]); break; case 'rod': P('cyl', '#5a3818', [0, 0, 0], [0.025, 2.6, 0.025], [0, 0, -0.9]); P('cyl', '#ffffff', [1.6, -0.5, 0], [0.005, 2.4, 0.005]); P('s', '#e74c3c', [1.6, -1.7, 0], 0.06); break; case 'camera': P('b', '#2d3436', [0, 0, 0], [0.3, 0.2, 0.15]); P('cy', '#636e72', [0, 0, 0.12], [0.07, 0.12, 0.07], [Math.PI / 2, 0, 0]); break;
        case 'guitar': P('s', '#d35400', [0, 0, 0], [0.22, 0.26, 0.07]); P('b', '#5a3818', [0.35, 0.15, 0], [0.5, 0.05, 0.04], [0, 0, 0.3]); break; case 'easel': P('b', '#a0652d', [0, 0.6, 0.5], [0.06, 1.8, 0.06], [0.2, 0, 0]); P('b', '#ffffff', [0, 1.2, 0.55], [0.8, 0.6, 0.03]); P('s', '#ff7675', [0.1, 1.25, 0.57], [0.15, 0.12, 0.01]); P('s', '#74b9ff', [-0.15, 1.15, 0.57], [0.12, 0.1, 0.01]); break; case 'balloons': for (let i = 0; i < 4; i++) { P('cyl', '#ffffff', [0, 0.6, 0], [0.004, 1.2, 0.004]); P('s', ['#ff5a8a', '#ffd166', '#74b9ff', '#7bd389'][i], [(i - 1.5) * 0.25, 1.4 + (i % 2) * 0.2, 0], [0.18, 0.22, 0.18]); } break;
        case 'sword': P('b', '#dfe6e9', [0, 0.45, 0], [0.05, 0.9, 0.02], null, 'metal'); P('b', '#ffd32a', [0, 0, 0], [0.25, 0.05, 0.05]); break; case 'skis': for (const x of [-0.15, 0.15]) P('b', '#e74c3c', [x, 0, 0], [0.1, 0.02, 1.6]); break; case 'cane': P('cyl', '#5a3818', [0, -0.4, 0], [0.025, 0.9, 0.025]); break; case 'dumbbell': P('cyl', '#636e72', [0, 0, 0], [0.04, 0.9, 0.04], [0, 0, Math.PI / 2]); for (const x of [-0.45, 0.45]) P('cy', '#2d3436', [x, 0, 0], [0.18, 0.12, 0.18], [0, 0, Math.PI / 2]); break;
        case 'bin': P('cy', '#27ae60', [0, 0, 0], [0.55, 1.2, 0.55], null); P('cy', '#1e8449', [0.45, 0.75, 0], [0.58, 0.08, 0.58], [0, 0, 0.6]); break; case 'busstop': P('cyl', '#555', [0, 1.2, -0.6], [0.04, 2.4, 0.04]); P('cy', '#0984e3', [0, 2.4, -0.6], [0.35, 0.05, 0.35], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) P('cyl', '#ffffff', [Math.cos(i) * 0.4, 1.4 + i * 0.1, Math.sin(i) * 0.3 - 0.2], [0.003, 0.9, 0.003], [i, 0, i * 0.7]); break;
        case 'sign': { const tex = K10.signTex(e.signText || 'HELLO'); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); m.position.set(0, 0.5, 0.05); g.add(m); P('cyl', '#a0652d', [0, -0.2, 0], [0.03, 1.2, 0.03]); break; } }
    }
    const g = e.prop; g.visible = true; const hR = ch.arms[1].H || ch.torso.position, hL = ch.arms[0].H || ch.torso.position;
    if (kind === 'paper') { g.position.copy(ch.torso.position).add(V3(0, 0.45, 0)); g.quaternion.copy(ch.torso.quaternion); }
    else if (kind === 'bin') { g.position.copy(e.pos).add(V3(0, 0.6, 0)); g.quaternion.identity(); ch.torso.position.y -= 0.6; }
    else if (kind === 'easel' || kind === 'busstop' || kind === 'skis') { g.position.copy(e.pos).add(V3(0, kind === 'skis' ? 0.05 : 0, 0)); g.rotation.set(0, e.yaw, 0); }
    else if (kind === 'sign' || kind === 'balloons' || kind === 'stop') { g.position.copy(kind === 'sign' ? hL.clone().lerp(hR, 0.5) : hR); g.rotation.set(0, e.yaw, 0); }
    else { g.position.copy(kind === 'guitar' ? ch.torso.position.clone().add(V3(0, -0.05, 0.35).applyQuaternion(ch.torso.quaternion)) : hR); g.quaternion.copy(ch.torso.quaternion); if (kind === 'broom') g.rotateX(0.5); }
  }
  function poseAnimal(rt, e, dt) {
    const m = e.mesh, legs = m.userData.legs || [], hs = Math.hypot(e.vel.x, e.vel.z);
    m.position.copy(e.pos); m.rotation.set(0, e.yaw, 0);
    if (e.fl > 0 || e.grabbed) { m.rotation.z = Math.PI * 0.9; m.rotation.x = Math.sin(rt.time * 8) * 0.3; for (const l of legs) l.rotation.x = Math.sin(rt.time * 20 + l.position.x * 9) * 0.8; return; }
    if (e.ride) { m.rotation.z = Math.sin(rt.time * 9) * 0.5; m.rotation.x = -e.ride.vy * 0.06; }
    e.wp = (e.wp || 0) + dt * hs * 3; legs.forEach((l, i) => { l.rotation.x = Math.sin(e.wp + (i % 2 ? 0 : Math.PI)) * Math.min(0.8, hs * 0.25); });
    if (ANIMAL[e.a] && ANIMAL[e.a].fly && e.a !== 'pigeon') m.rotation.z = Math.sin(rt.time * 2) * 0.2;
    if (e.a === 'dog' && e.tamed) m.position.y += Math.abs(Math.sin(rt.time * 12)) * 0.12;
    if (e.a === 'penguin' && hs > 0.5 && Math.sin(e.t * 0.3) > 0.7) { m.rotation.x = 1.3; }
    if (e.bubble && rt.time < e.bubble.until) { /* animals can show emoji bubbles via the same system */ }
  }
  /* =====================================================================
   * CARS ON HILLS: smooth slopes, gravity, and real jumps off ramps and hill tops.
   * Only used while this game runs — every other game keeps the normal cars.
   * ===================================================================== */
  (function smoothCars() {
    const V = K.specs.Vehicle; if (!V || V.__isle) return; V.__isle = true;
    const orig = V.update;
    V.update = function (rt, o, c, st, dt) { return rt.w12 && rt.w12.w && rt.c12 && rt.c12.me ? isleCar(rt, o, c, st, dt) : orig.apply(this, arguments); };
  })();
  function isKid(a, b) { let p = a.parent; while (p) { if (p === b) return true; p = p.parent; } return false; }
  function carRay(rt, from, to, self) {
    let best = null, bd = Infinity;
    rt.world.raycastAll(from, to, { skipBackfaces: true }, r => { const ro = r.body && r.body.rto; if (ro && (ro === self || isKid(ro, self) || ro.isPlayer)) return; if (r.body && r.body.collisionResponse === false) return; if (r.distance < bd) { bd = r.distance; best = { y: r.hitPointWorld.y, ny: r.hitNormalWorld.y, body: r.body }; } });
    return best;
  }
  function isleCar(rt, o, c, st, dt) {
    const k = rt.kit, driving = k.driving && k.driving.o === o, THREE = T(), CANNON = C(), CV = (x, y, z) => new CANNON.Vec3(x, y, z);
    let thr = 0, steer = 0, brake = false;
    if (driving && !k.modal && !rt.ended) {
      if (rt.keys.has('w') || rt.keys.has('up')) thr += 1; if (rt.keys.has('s') || rt.keys.has('down')) thr -= 1;
      if (rt.keys.has('a') || rt.keys.has('left')) steer += 1; if (rt.keys.has('d') || rt.keys.has('right')) steer -= 1;
      brake = rt.keys.has('space');
    }
    const max = +c.maxSpeed || 16; st.vy = st.vy || 0; st.pitch = st.pitch || 0; st.roll = st.roll || 0;
    if (!st.air) {
      if (thr) st.speed += thr * (+c.accel || 9) * dt * (Math.sign(thr) !== Math.sign(st.speed) && Math.abs(st.speed) > 0.5 ? 1.8 : 1);
      else st.speed *= Math.max(0, 1 - dt * 0.6);
      if (brake) st.speed = Math.sign(st.speed) * Math.max(0, Math.abs(st.speed) - (+c.brake || 22) * dt);
    }
    if (st.speed > max) st.speed -= (st.speed - max) * Math.min(1, dt * (thr > 0 ? 3 : 0.8));
    st.speed = clamp(st.speed, -max * 0.4, max * 1.3);
    st.steer += (steer - st.steer) * Math.min(1, dt * 6);
    if (Math.abs(st.speed) < 0.02 && !thr && !st.air && Math.abs(st.vy) < 0.05) { st.speed = 0; if (!driving) return; }
    const grip = st.air ? 0.12 : Math.min(1, Math.abs(st.speed) / 4);
    const yaw = o.node.rotation.y + st.steer * (+c.turn || 2) * dt * grip * Math.sign(st.speed) * (brake ? 1.4 : 1);
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), p = o.node.getWorldPosition(new THREE.Vector3());
    const step = st.speed * dt, base = p.y - st.bottom, dir = Math.sign(step) || 1, reach = st.halfLen + Math.abs(step) + 0.1;
    // walls stop you; slopes and ramps (anything facing upwards) you just drive up
    let blocked = false;
    for (const hgt of [0.5, 1.15]) {
      const w = carRay(rt, CV(p.x, base + hgt, p.z), CV(p.x + f.x * reach * dir, base + hgt, p.z + f.z * reach * dir), o);
      if (!w) continue;
      if (w.body.type === 1 && w.body.mass < 50) { w.body.velocity.x += f.x * st.speed * 0.7; w.body.velocity.z += f.z * st.speed * 0.7; w.body.velocity.y += Math.abs(st.speed) * 0.3; w.body.wakeUp(); continue; }
      if (w.ny > 0.5) continue;
      blocked = true; break;
    }
    if (blocked) { if (Math.abs(st.speed) > 6) { sfx(rt, 'thud', 0.7); rt.shakeAmt = 0.2; rt.shakeDur = rt.shakeT = 0.2; } st.speed = -st.speed * 0.25; }
    else p.addScaledVector(f, step);
    // feel the ground under all four wheels
    const cs = Math.cos(yaw), sn = Math.sin(yaw), hw = st.halfW * 0.8, hl = st.halfLen * 0.8;
    const feel = (lx, lz) => { const wx = p.x + lx * cs + lz * sn, wz = p.z - lx * sn + lz * cs, b0 = p.y - st.bottom; const h = carRay(rt, CV(wx, b0 + 1.6, wz), CV(wx, b0 - 6, wz), o); return h ? h.y : null; };
    const fl = feel(-hw, hl), fr = feel(hw, hl), bl = feel(-hw, -hl), br = feel(hw, -hl), hs = [fl, fr, bl, br].filter(h => h !== null);
    let gy = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length + st.bottom : null;
    // water: cars bob on top (slowly), so they never get lost at the bottom of the sea
    const wl = K10.waterAt ? K10.waterAt(p.x, p.z) : SEA, wet = gy === null || gy - st.bottom < wl - 0.4;
    if (wet) { const fy = wl - 0.45 + st.bottom; if (gy === null || fy > gy) gy = fy; if (!st.wet && p.y - st.bottom < wl + 0.5) { st.wet = true; rt.burst(p.clone(), 'splash'); sfx(rt, 'splash', 0.8, p); } st.speed *= 1 - Math.min(1, dt * 1.8); } else st.wet = false;
    if (st.air || gy === null || gy < p.y - 0.35) {
      // flying: gravity takes over
      st.air = true; st.vy -= 26 * dt; p.y += st.vy * dt;
      if (gy !== null && p.y <= gy) {
        if (st.vy < -10) { sfx(rt, 'thud', 0.9); rt.shakeAmt = 0.35; rt.shakeDur = rt.shakeT = 0.3; if (driving) rt.burst(p.clone(), 'dust'); }
        p.y = gy; st.vy = st.vy < -8 ? -st.vy * 0.18 : 0; st.air = st.vy > 0.5;
      }
      st.pitch += (clamp(-Math.atan2(st.vy, Math.abs(st.speed) + 2) * 0.7, -0.7, 0.7) - st.pitch) * Math.min(1, dt * 2.2); st.roll *= 1 - Math.min(1, dt * 2);
    } else {
      // on the ground: glide along it; if it falls away faster than we can, we take off (ramps! hill tops!)
      const want = Math.max(p.y + (gy - p.y) * Math.min(1, dt * 20), gy - 0.04), vyNew = (want - p.y) / Math.max(dt, 1e-3);
      if (st.vy > 1.2 && vyNew < st.vy - 26 * dt - 2.2) { st.air = true; p.y += st.vy * dt; }
      else { st.vy = clamp(vyNew, -40, 40); p.y = want; }
      if (hs.length === 4 && !wet) {
        st.pitch += (clamp(Math.atan2(((bl + br) - (fl + fr)) / 2, hl * 2), -0.9, 0.9) - st.pitch) * Math.min(1, dt * 12);
        st.roll += (clamp(Math.atan2(((fl + bl) - (fr + br)) / 2, hw * 2), -0.7, 0.7) - st.roll) * Math.min(1, dt * 12);
        st.speed += Math.sin(st.pitch) * 9.8 * dt * (thr ? 0.45 : 0.85);
      } else { st.pitch *= 1 - Math.min(1, dt * 4); st.roll *= 1 - Math.min(1, dt * 4); }
    }
    const lean = clamp(-thr * 0.04 + (brake ? 0.05 * Math.sign(st.speed) : 0), -0.08, 0.08);
    st.lean = (st.lean || 0) + (lean - (st.lean || 0)) * Math.min(1, dt * 5);
    o.node.rotation.set(st.pitch + st.lean, yaw, st.roll + st.steer * Math.min(1, Math.abs(st.speed) / max) * 0.06, 'YXZ');
    rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true);
    st.spin += st.speed * dt / 0.35;
    for (const w of st.wheels) w.n.rotation.set(w.r0.x + st.spin, w.r0.y + (w.front ? st.steer * 0.45 : 0), w.r0.z, 'YXZ');
    if (driving) {
      const want = p.clone().addScaledVector(f, -(+c.camDistance || 7)).add(new THREE.Vector3(0, +c.camHeight || 2.6, 0));
      k.driving.cpos = k.driving.cpos ? k.driving.cpos.lerp(want, 1 - Math.exp(-6 * dt)) : want;
      const look = p.clone().add(new THREE.Vector3(0, 1, 0)).addScaledVector(f, 3);
      k.driving.pose = { pos: k.driving.cpos.clone(), quat: K.lookQuat(k.driving.cpos, look), fov: 62 + Math.abs(st.speed) * 0.5, key: 'drive', blend: 0.5, blendBack: 0.4 };
      if (k.driving.hud) k.driving.hud.firstChild.textContent = Math.round(Math.abs(st.speed) * 3.6) + ' ';
      if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.5, p.z));
    }
  }

  /* ---------------- moving things, every frame ---------------- */
  function moversTick(rt, st, dt, me) {
    const THREE = T(), t = rt.time;
    // goods train
    if (st.train) { const tr = st.train, r = st.rail; if (tr.wait > 0) { tr.wait -= dt; tr.speed = 0; if (tr.wait <= 0) { tr.dir *= -1; sfx(rt, 'airhorn', 0.5, V3(tr.x, 2, r.z)); } } else { tr.speed = Math.min(14, tr.speed + 3 * dt); tr.x += tr.dir * tr.speed * dt; const lead = tr.x + tr.dir * 30; if (lead > r.x1 || lead < r.x0) { tr.wait = 8; } }
      tr.cars.forEach((c, i) => { const x = tr.x - tr.dir * i * 9, y = groundAt(x, r.z); c.g.position.set(x, y, r.z); c.g.rotation.y = tr.dir > 0 ? Math.PI / 2 : -Math.PI / 2; moveBody(c.body, x, y, r.z, c.g.quaternion, dt); }); }
    // cargo plane
    if (st.plane) { const p = st.plane, onGround = p.u < 0.04 || p.u > 0.96, sp = onGround ? 22 : 38; p.u = (p.u + sp * dt / p.len) % 1; const pos = p.curve.getPointAt(p.u), tan = p.curve.getTangentAt(p.u); p.g.position.copy(pos).add(V3(0, 2.2, 0)); p.g.lookAt(pos.clone().add(tan).add(V3(0, 2.2, 0))); moveBody(p.body, p.g.position.x, p.g.position.y, p.g.position.z, p.g.quaternion, dt); if (p.g.position.distanceTo(me) < 140 && (p.snd = (p.snd || 0) - dt) <= 0) { p.snd = 1.2; sfx(rt, 'whoosh', 0.5, p.g.position); } }
    // news helicopter, banner plane, blimp
    if (st.heli) { const h = st.heli; h.a += dt * 0.12; const x = Math.cos(h.a) * 150, z = Math.sin(h.a * 1.3) * 120, y = 75 + Math.sin(h.a * 3) * 8; h.g.position.set(x, y, z); h.g.rotation.set(0.12, -h.a + Math.PI, Math.sin(h.a * 2) * 0.1); h.rot.rotation.y += dt * 25; moveBody(h.body, x, y, z, h.g.quaternion, dt); }
    if (st.banner) { const b = st.banner; b.a += dt * 0.06; b.g.position.set(Math.cos(b.a) * 300, 110, Math.sin(b.a) * 260); b.g.rotation.y = -b.a + Math.PI; }
    if (st.blimp) { const b = st.blimp; b.a += dt * 0.015; const x = Math.cos(b.a) * 220, z = Math.sin(b.a) * 180 + 40; b.g.position.set(x, 220, z); b.g.rotation.y = -b.a + Math.PI; moveBody(b.body, x, 214, z, b.g.quaternion, dt); K10.blimpPos = b.g.position; }
    for (const b of st.balloons || []) { b.a += dt * 0.03; const x = b.cx + Math.cos(b.a) * 90, z = b.cz + Math.sin(b.a) * 70, y = b.h + Math.sin(b.a * 4) * 6; b.g.position.set(x, y, z); moveBody(b.body, x, y, z, null, dt); }
    for (const b of st.boats || []) { b.a += dt * b.speed; const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r; b.g.position.set(x, SEA + Math.sin(t * 1.3 + b.cx) * 0.2, z); b.g.rotation.set(Math.sin(t) * 0.04, -b.a, Math.sin(t * 0.8) * 0.05); moveBody(b.body, x, SEA + 0.5, z, b.g.quaternion, dt); }
    // rides
    for (const rd of st.rides) {
      const near = Math.hypot(rd.x - me.x, rd.z - me.z) < 300;
      if (rd.wheel) { rd.wheel.rotation.z = t * 0.12; const fc = Math.cos(rd.ry || 0), fs = Math.sin(rd.ry || 0); for (const cb of rd.cabins) { const a = cb.a + t * 0.12, x = rd.x + Math.cos(a) * rd.r * fc, z = rd.z - Math.cos(a) * rd.r * fs, y = rd.hub.position.y + Math.sin(a) * rd.r; cb.g.position.set(x, y - 1.2, z); moveBody(cb.body, x, y - 1.2, z, null, dt); } }
      if (rd.carts && near) { const p0 = rd.curve.getPointAt(rd.u), hmax = 40; rd.v = Math.max(9, Math.sqrt(Math.max(1, 196 + 2 * 9.8 * (hmax - (p0.y - heightAt(rd.x, rd.z)))))); rd.u = (rd.u + rd.v * dt / rd.len) % 1; for (const ct of rd.carts) { const u = (rd.u - ct.off / rd.len + 1) % 1, p = rd.curve.getPointAt(u), tn = rd.curve.getTangentAt(u); ct.g.position.copy(p).add(V3(0, 0.2, 0)); ct.g.lookAt(p.clone().add(tn).add(V3(0, 0.2, 0))); moveBody(ct.body, ct.g.position.x, ct.g.position.y + 0.4, ct.g.position.z, ct.g.quaternion, dt); } if (st.riding && rd.carts.some(c => st.riding.seat && Math.random() < 0)) { /* */ } }
      if (rd.spin) { rd.spin.rotation.y = t * 0.6; for (const h of rd.horses) h.h.position.y = 1.5 + Math.sin(t * 2 + h.a * 3) * 0.5; }
    }
    // bumper cars bonk each other
    if (st.bumper && st.bumper.cars) { const b = st.bumper, cars = b.cars;
      for (const c of cars) { if (c.ai) { c.vx += Math.sin(c.yaw) * 6 * dt; c.vz += Math.cos(c.yaw) * 6 * dt; c.yaw += Math.sin(t * 0.7 + c.x) * 1.5 * dt; } c.vx *= 1 - dt * 0.9; c.vz *= 1 - dt * 0.9; const sp = Math.hypot(c.vx, c.vz); if (sp > 9) { c.vx *= 9 / sp; c.vz *= 9 / sp; } c.x += c.vx * dt; c.z += c.vz * dt;
        if (Math.abs(c.x - b.x) > b.w / 2 - 1.4) { c.x = b.x + Math.sign(c.x - b.x) * (b.w / 2 - 1.4); c.vx *= -0.8; c.yaw = Math.atan2(c.vx, c.vz); }
        if (Math.abs(c.z - b.z) > b.d / 2 - 1.4) { c.z = b.z + Math.sign(c.z - b.z) * (b.d / 2 - 1.4); c.vz *= -0.8; c.yaw = Math.atan2(c.vx, c.vz); } }
      for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], c = cars[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz); if (d < 2.4 && d > 0) { const nx = dx / d, nz = dz / d, rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz; if (rv < 0) { const imp = -rv * 0.9; a.vx -= nx * imp; a.vz -= nz * imp; c.vx += nx * imp; c.vz += nz * imp; if (Math.hypot(a.x - me.x, a.z - me.z) < 40) sfx(rt, 'bonk', 0.4, V3(a.x, 1, a.z)); } const push = (2.4 - d) / 2; a.x -= nx * push; a.z -= nz * push; c.x += nx * push; c.z += nz * push; } }
      for (const c of cars) { const y = groundAt(c.x, c.z) + 0.2; c.g.position.set(c.x, y, c.z); c.g.rotation.y = c.yaw; moveBody(c.body, c.x, y, c.z, c.g.quaternion, dt); if (c.driver) { const f = c.g.position; K9.poseStanding(c.driver, { feet: f.clone().add(V3(0, 0.3, 0)), yaw: c.yaw, vel: V3(), grounded: true, dt, mode: 'sit', targets: [f.clone().add(V3(Math.sin(c.yaw) * 0.6 - 0.2, 1.2, Math.cos(c.yaw) * 0.6)), f.clone().add(V3(Math.sin(c.yaw) * 0.6 + 0.2, 1.2, Math.cos(c.yaw) * 0.6))], pulls: [0.4, 0.4], stretch: [false, false] }); c.driver.g.visible = Math.hypot(c.x - me.x, c.z - me.z) < 120; } } }
    // cable car
    if (st.gondolas) for (const gd of st.gondolas) { gd.u += gd.dir * dt * 0.025; if (gd.u > 1) { gd.u = 1; gd.dir = -1; } if (gd.u < 0) { gd.u = 0; gd.dir = 1; } const p = st.cable.a.clone().lerp(st.cable.b, gd.u); gd.g.position.copy(p).add(V3(0, -3.2 + Math.sin(t * 2) * 0.1, 0)); moveBody(gd.body, gd.g.position.x, gd.g.position.y, gd.g.position.z, null, dt); }
    // harbour cranes
    for (const cl of st.craneLoads || []) { cl.t += dt; const k = (Math.sin(cl.t * 0.25) + 1) / 2, x = cl.cr.x - 14 + k * 28, y = cl.cr.y - 8 - Math.abs(Math.cos(cl.t * 0.25)) * 6; cl.g.position.set(x, y, cl.cr.z); moveBody(cl.body, x, y, cl.cr.z, null, dt); }
    // the UFO abducts cows
    if (st.ufo && st.ufo.g) { const u = st.ufo; u.t += dt; const y = heightAt(u.x, u.z) + 26 + Math.sin(t * 1.5) * 2; u.g.position.set(u.x + Math.sin(t * 0.3) * 6, y, u.z + Math.cos(t * 0.3) * 6); u.g.rotation.y += dt; const on = (u.t % 22) < 9; u.beam.visible = on; if (on && !u.cow) { u.cow = st.ents.find(e => e.a === 'cow' && Math.hypot(e.pos.x - u.x, e.pos.z - u.z) < 80); if (u.cow) { u.cow.home = V3(u.x, 0, u.z); u.cow.pos.x = u.x; u.cow.pos.z = u.z; u.cow.ufo = { up: true, top: y - 3 }; } } if (!on && u.cow) { u.cow.ufo.up = false; if (u.cow.pos.y <= groundAt(u.cow.pos.x, u.cow.pos.z) + 0.05) { u.cow.ufo = null; u.cow = null; } } }
    // spinning, nodding, squashing machines
    for (const sp of st.spinners || []) { if (sp.g.position.distanceTo(me) > 260) continue; sp.g.rotation[sp.axis] += sp.speed * dt; if (sp.hurt && sp.g.position.distanceTo(me) < sp.hurt && K9.startRagdoll && rt.time > (sp.cd || 0)) { sp.cd = rt.time + 3; K9.startRagdoll(rt, 1.6, (me.x - sp.g.position.x) * 4, 6, (me.z - sp.g.position.z) * 4, {}); sfx(rt, 'zap'); toast(rt, '🪚 Ouch! Saws are sharp.', 1.5); } }
    (st.pumpHeads || []).forEach((g, i) => { g.rotation.x = Math.sin(t * 1.4 + i) * 0.35; });
    if (st.crusherHead) { const c = st.crusherHead, cyc = (t % 5) / 5, by = st.crusher.y || 0, y = by + (cyc < 0.6 ? 8 : cyc < 0.66 ? lerp(8, 1.4, (cyc - 0.6) / 0.06) : cyc < 0.8 ? 1.4 : lerp(1.4, 8, (cyc - 0.8) / 0.2)); c.g.position.set(st.crusher.x, y, st.crusher.z); moveBody(c.body, st.crusher.x, y, st.crusher.z, null, dt); if (cyc > 0.62 && cyc < 0.66 && Math.abs(me.x - st.crusher.x) < 3 && Math.abs(me.z - st.crusher.z) < 1.6 && me.y < by + 3 && K9.startRagdoll && rt.time > (c.cd || 0)) { c.cd = rt.time + 3; K9.startRagdoll(rt, 2.5, 0, 2, 4, { ko: true }); banner(rt, '🥞 SQUASHED!', 1.6); sfx(rt, 'splat'); } if (cyc > 0.65 && cyc < 0.67 && me.distanceTo(c.g.position) < 60 && !c.thud) { c.thud = true; sfx(rt, 'bonk', 0.7, c.g.position); } if (cyc > 0.7) c.thud = false; }
    if (st.belt) { const cv = st.conveyor; for (const bb of st.belt) { bb.u = (bb.u + dt * 0.08) % 1; bb.m.position.set(lerp(cv.a.x, cv.b.x, bb.u), (cv.y || 0) + 1.8, lerp(cv.a.z, cv.b.z, bb.u)); bb.m.rotation.y = bb.u * 3; } }
    // mega bomb fuses
    for (const b of st.bombs) { if (b.spark) b.spark.scale.setScalar(0.25 + Math.random() * 0.15 + (b.fuse ? 0.25 : 0)); if (b.fuse) { b.fuse -= dt; if ((b.beep = (b.beep || 0) - dt) <= 0) { b.beep = Math.max(0.1, b.fuse * 0.25); sfx(rt, 'blip', 1, V3(b.x, 3, b.z)); } if (b.fuse <= 0) megaBoom(rt, st, b); } if (b.cool && rt.time > b.cool) b.cool = 0; }
    // the volcano erupts now and then
    if (st.volcano && Math.hypot(me.x - st.volcano.x, me.z - st.volcano.z) < 380) { const v = st.volcano; v.next = v.next || t + 20; if (t > v.next) { v.next = t + 35 + Math.random() * 20; sfx(rt, 'bigboom', 0.6, V3(v.x, v.top, v.z)); banner(rt, '🌋 ERUPTION!', 1.6); for (let i = 0; i < 9; i++) { const m = K9.part(rt.scene, 's', '#ff6a00', [v.x, v.top + 2, v.z], 1.2 + Math.random(), null, 'glow'); const vel = V3((Math.random() - 0.5) * 30, 25 + Math.random() * 20, (Math.random() - 0.5) * 30); rt.c12 && rt.c12.fx.push(d2 => { vel.y -= 20 * d2; m.position.addScaledVector(vel, d2); if (m.position.y < groundAt(m.position.x, m.position.z) || m.position.y < SEA) { rt.scene.remove(m); if (K8.boom && m.position.distanceTo(me) < 120) K8.boom(rt, m.position.x, Math.max(m.position.y, SEA), m.position.z, 5, false); return false; } return true; }); } } }
    // chimney smoke, campfires, ghosts and tumbleweeds
    if (st.frame % 20 === 0) { for (const s2 of st.smoke) if (s2.distanceTo(me) < 200) rt.burst(s2.clone(), 'smoke'); for (const f of st.fires) if (f.distanceTo(me) < 60) rt.burst(f.clone(), 'sparks'); }
    if (!st.ghosts && st.ghostSpots.length) st.ghosts = st.ghostSpots.map(p => { const g = new THREE.Group(); K9.part(g, 'co', '#f5f6fa', [0, -0.5, 0], [0.8, 2, 0.8], null, 'glass'); K9.part(g, 's', '#f5f6fa', [0, 0.6, 0], 0.7, null, 'glass'); for (const x of [-0.2, 0.2]) K9.part(g, 's', '#111', [x, 0.7, 0.6], [0.1, 0.15, 0.05]); rt.scene.add(g); st.made.push(g); return { g, home: p }; });
    for (const gh of st.ghosts || []) { gh.g.position.copy(gh.home).add(V3(Math.sin(t * 0.7) * 4, Math.sin(t * 2) * 0.5, Math.cos(t * 0.5) * 3)); if (gh.g.position.distanceTo(me) < 5 && rt.time > (gh.boo || 0)) { gh.boo = rt.time + 10; banner(rt, '👻 BOO!', 1.2); sfx(rt, 'gasp'); if (rt.player && rt.player.body && !rt.kit.driving) rt.player.body.velocity.y = 9; } }
    if (!st.tumbles && st.tumble.length) st.tumbles = st.tumble.map(([x, z]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#a0866a', wireframe: true })); rt.scene.add(m); st.made.push(m); return { m, x, z }; });
    for (const tw of st.tumbles || []) { tw.x += dt * 5; if (tw.x > -470) tw.x = -890; tw.m.position.set(tw.x, groundAt(tw.x, tw.z) + 1 + Math.abs(Math.sin(t * 3 + tw.z)) * 1.4, tw.z); tw.m.rotation.z -= dt * 5; }
    // the subway
    if (st.subway) { const sw = st.subway, L = sw.loop, per = [0, 220, 140, 220, 140], tot = 720; sw.u = (sw.u + dt * 12) % tot; sw.cars.forEach((c, i) => { let s = (sw.u - i * 10 + tot) % tot, k = 0; while (s > per[k + 1]) { s -= per[k + 1]; k++; } const a = L[k], b = L[(k + 1) % 4], ln = per[k + 1], x = UX + lerp(a[0], b[0], s / ln), z = UZ + lerp(a[1], b[1], s / ln); c.g.position.set(x, UY, z); c.g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); moveBody(c.body, x, UY + 1.8, z, c.g.quaternion, dt); }); }
    if (st.puck) { st.puck.t += dt; if (st.puck.t > 1.2) st.puck = null; }
  }

  /* ---------------- minimap and big map ---------------- */
  function makeMap(rt, st) {
    const W2 = 450, cv = document.createElement('canvas'); cv.width = cv.height = W2; const g = cv.getContext('2d'), sc = W2 / (HALF * 2);
    for (let i = 0; i < W2; i++) for (let j = 0; j < W2; j++) { const x = -HALF + (i + 0.5) / sc, z = -HALF + (j + 0.5) / sc, h = natural(x, z); g.fillStyle = h < SEA ? (h < -6 ? '#1f7fc1' : '#3aa6e0') : groundColor(x, z, h); g.fillRect(i, j, 1, 1); }
    g.strokeStyle = '#4a4a58'; g.lineCap = 'round'; g.lineWidth = Math.max(2, ROAD_W * sc * 1.2); for (const r of ROADS) { g.beginPath(); g.moveTo((r[0] + HALF) * sc, (r[1] + HALF) * sc); g.lineTo((r[2] + HALF) * sc, (r[3] + HALF) * sc); g.stroke(); }
    st.mapImg = cv; st.mapSc = sc;
    // the minimap: a sharper copy of the map, copied (never scaled or rotated) into a canvas that the browser turns with you.
    // Scaling and rotating a big picture 16 times a second made the browser hoard hundreds of MB of picture memory.
    const N = Math.round(HALF * 2 * MINI_PX), big = document.createElement('canvas'); big.width = big.height = N; const bg = big.getContext('2d');
    bg.imageSmoothingEnabled = true; bg.drawImage(cv, 0, 0, N, N);
    bg.strokeStyle = '#4a4a58'; bg.lineCap = 'round'; bg.lineWidth = ROAD_W * MINI_PX; for (const r of ROADS) { bg.beginPath(); bg.moveTo((r[0] + HALF) * MINI_PX, (r[1] + HALF) * MINI_PX); bg.lineTo((r[2] + HALF) * MINI_PX, (r[3] + HALF) * MINI_PX); bg.stroke(); }
    st.miniBig = big;
    const base = document.createElement('canvas'); base.width = base.height = MINI_BASE; base.className = 'base';
    const top = document.createElement('canvas'); top.width = top.height = 200; top.className = 'top';
    st.mapEl = mk('div', 'w12-map', base, top, mk('b', '', '')); st.mini = top; st.miniBase = base; rt.kit.ui.appendChild(st.mapEl);
  }
  const MINI_PX = 1.2, MINI_BASE = 300;

  function markers(rt, st) {
    const out = [], s8 = K8.state ? K8.state(rt) : {};
    if (s8.job && K8.jobTarget) { const tg = K8.jobTarget(rt); if (tg) out.push({ x: tg.x, z: tg.z, c: s8.job.phase === 'pickup' ? '#ffd166' : '#7bd389', big: true, icon: s8.job.phase === 'pickup' ? '📦' : '🏁' }); }
    if (s8.wp) out.push({ x: s8.wp.x, z: s8.wp.z, c: '#ff5a8a', big: true, icon: '📍' });
    for (const p of st.police) out.push({ x: p.x, z: p.z, c: Math.floor(performance.now() / 200) % 2 ? '#ff2d2d' : '#2d7dff' });
    if (rt.net) for (const [pid, av] of rt.net.avatars) { const r = rt.c12 && rt.c12.remotes.get(pid); out.push({ x: av.cur.x, z: av.cur.z, c: r ? r.ch.marker.color : '#ffffff', name: av.name, icon: r ? r.ch.marker.icon : '🙂', big: true }); }
    return out;
  }
  function drawMini(rt, st) {
    if (!st.mini) return; const g = st.mini.getContext('2d'), Wd = 200, me = ppos(rt), under = me.x > 1200;
    const [UW, UH] = K9.uiSize(rt), msz = Math.round(clamp(Math.min(UW, UH) * 0.3, 96, 200)); if (st.miniSz !== msz) { st.miniSz = msz; st.mapEl.style.width = st.mapEl.style.height = msz + 'px'; }
    const label = under ? '🚇 UNDERGROUND' : ''; if (st.mapEl.lastChild.textContent !== label) st.mapEl.lastChild.textContent = label;
    const yaw = rt.player && rt.player.ctrl ? rt.player.ctrl.yaw : 0;
    // the map underneath: a plain copy of the part around you, turned by the browser
    const bgc = st.miniBase.getContext('2d'), B = MINI_BASE;
    if (under) { if (!st.miniUnder) { bgc.fillStyle = '#2d2d35'; bgc.fillRect(0, 0, B, B); st.miniUnder = true; } }
    else { st.miniUnder = false; const sx = Math.round((me.x + HALF) * MINI_PX - B / 2), sy = Math.round((me.z + HALF) * MINI_PX - B / 2), N = st.miniBig.width; bgc.fillStyle = '#2f8fd8'; bgc.fillRect(0, 0, B, B); const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(N, sx + B), y1 = Math.min(N, sy + B); if (x1 > x0 && y1 > y0) bgc.drawImage(st.miniBig, x0, y0, x1 - x0, y1 - y0, x0 - sx, y0 - sy, x1 - x0, y1 - y0); }
    const rot = 'rotate(' + yaw.toFixed(3) + 'rad)'; if (st.miniRot !== rot) { st.miniRot = rot; st.miniBase.style.transform = rot; }
    // markers on top (not turned, so the icons stay upright)
    g.clearRect(0, 0, Wd, Wd);
    if (under) return;
    const zoom = MINI_PX * 1.5 * Wd / B; // marker pixels per metre: the base canvas is shown at 150% of the round frame
    const toScr = (x, z) => { const dx = (x - me.x) * zoom, dz = (z - me.z) * zoom, c = Math.cos(yaw), s2 = Math.sin(yaw); return [Wd / 2 + dx * c - dz * s2, Wd / 2 + dx * s2 + dz * c]; };
    for (const m of markers(rt, st)) { let [x, y] = toScr(m.x, m.z); const dx = x - Wd / 2, dy = y - Wd / 2, d = Math.hypot(dx, dy); if (d > Wd / 2 - 11) { if (!m.big) continue; x = Wd / 2 + dx / d * (Wd / 2 - 11); y = Wd / 2 + dy / d * (Wd / 2 - 11); } g.fillStyle = m.c; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, m.big ? 7 : 4, 0, Math.PI * 2); g.fill(); g.stroke(); if (m.icon) { g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText(m.icon, x, y - 9); } }
    g.fillStyle = '#ff5a8a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(Wd / 2, Wd / 2 - 9); g.lineTo(Wd / 2 + 6, Wd / 2 + 7); g.lineTo(Wd / 2 - 6, Wd / 2 + 7); g.closePath(); g.fill(); g.stroke();
  }
  function bigMap(rt, st) {
    if (st.big) { st.big.remove(); st.big = null; return; }
    const cv = document.createElement('canvas'), Wd = 1000; cv.width = cv.height = Wd; const g = cv.getContext('2d'), k = Wd / (HALF * 2);
    let mode = 'wp';
    const draw = () => { g.drawImage(st.mapImg, 0, 0, Wd, Wd); g.textAlign = 'center';
      for (const p of PLACES) { const x = (p.x + HALF) * k, y = (p.z + HALF) * k; g.font = '20px sans-serif'; g.fillText(p.icon, x, y + 7); g.font = 'bold 12px Nunito, sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000a'; g.strokeText(p.name, x, y + 22); g.fillStyle = '#fff'; g.fillText(p.name, x, y + 22); }
      for (const m of markers(rt, st)) { const x = (m.x + HALF) * k, y = (m.z + HALF) * k; g.fillStyle = m.c; g.beginPath(); g.arc(x, y, m.big ? 10 : 6, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); if (m.icon) { g.font = '18px sans-serif'; g.fillText(m.icon, x, y - 13); } if (m.name) { g.font = 'bold 12px Nunito'; g.fillStyle = '#fff'; g.fillText(m.name, x, y + 24); } }
      const me = ppos(rt); if (me.x < 1200) { g.fillStyle = '#ff5a8a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc((me.x + HALF) * k, (me.z + HALF) * k, 10, 0, Math.PI * 2); g.fill(); g.stroke(); g.font = 'bold 14px Nunito'; g.fillStyle = '#fff'; g.fillText('YOU', (me.x + HALF) * k, (me.z + HALF) * k - 14); } };
    draw();
    const bWp = mk('button', 'on', '📍 Waypoint'), bDrop = mk('button', '', '🪂 Sky-drop here'), bClose = mk('button', '', 'Close (M)');
    const setMode = m => { mode = m; bWp.classList.toggle('on', m === 'wp'); bDrop.classList.toggle('on', m === 'drop'); };
    bWp.addEventListener('click', e => { e.stopPropagation(); setMode('wp'); }); bDrop.addEventListener('click', e => { e.stopPropagation(); setMode('drop'); }); bClose.addEventListener('click', e => { e.stopPropagation(); bigMap(rt, st); });
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * HALF * 2 - HALF, z = (e.clientY - r.top) / r.height * HALF * 2 - HALF; const s8 = K8.state ? K8.state(rt) : {};
      if (mode === 'drop') { bigMap(rt, st); if (st.riding) endRide(rt, st); if (K9.startDrop) K9.startDrop(rt, x, z, 200); return; }
      s8.wp = s8.wp && Math.hypot(s8.wp.x - x, s8.wp.z - z) < 15 ? null : { x, z }; draw(); sfx(rt, 'blip', 0.5); });
    st.big = mk('div', 'w12-big', cv, mk('div', 'row', bWp, bDrop, bClose)); st.big.addEventListener('click', e => { if (e.target === st.big) bigMap(rt, st); });
    rt.kit.ui.appendChild(st.big); if (document.pointerLockElement) document.exitPointerLock();
  }
  K10.bigMap = rt => { const st = rt.w12 && rt.w12.w; if (st) bigMap(rt, st); };
  function hud(rt, st) {
    const s8 = K8.state ? K8.state(rt) : {}, stars = Math.floor(s8.heat || 0), s9 = rt.c12;
    if (st.starsEl) { st.starsEl.textContent = stars ? '⭐'.repeat(stars) : ''; st.starsEl.style.display = stars ? '' : 'none'; st.starsEl.classList.toggle('on', stars > 0); }
    st.moneyEl.textContent = '🪙 ' + K.money(rt);
    const w = s8.world; st.worldEl.textContent = (K8.worldLabel ? K8.worldLabel(w) : '') + (rt.net ? ' · ' + K.playersOnline(rt) + ' online' : ''); st.worldEl.style.display = w ? '' : 'none';
    const pw = s9 && s9.power && s9.power.until > rt.time ? s9.power : null; st.powerEl.style.display = pw ? '' : 'none'; if (pw) st.powerEl.textContent = (pw.icon || '⚡') + ' ' + Math.ceil(pw.until - rt.time) + 's';
  }
  /* ---------------- sounds of the world ---------------- */
  let amb = null;
  function ambience(rt, st, me, dt) {
    const c = Fizz.Audio.ensure(); if (!c || !Fizz.Audio.noiseBuf) return; const A2 = Fizz.Audio;
    if (!amb) { const mkN = (type, f, q) => { const s2 = c.createBufferSource(); s2.buffer = A2.noiseBuf; s2.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = c.createGain(); g.gain.value = 0; s2.connect(fl); fl.connect(g); g.connect(A2.master); s2.start(); return { s2, g }; };
      const eng = c.createOscillator(), eg = c.createGain(), ef = c.createBiquadFilter(); eng.type = 'sawtooth'; ef.type = 'lowpass'; ef.frequency.value = 480; eg.gain.value = 0; eng.connect(ef); ef.connect(eg); eg.connect(A2.master); eng.start();
      amb = { sea: mkN('lowpass', 420), wind: mkN('bandpass', 900, 0.5), city: mkN('lowpass', 260), drip: mkN('bandpass', 1800, 6), eng, eg }; }
    const t = c.currentTime + 0.1, under = me.x > 1200, d = district(me.x, me.z);
    amb.sea.g.gain.setTargetAtTime(under ? 0 : clamp(1 - (610 - me.x) / 70, 0, 1) * 0.2 * (0.7 + 0.3 * Math.sin(performance.now() / 1300)), t, 0.3);
    amb.wind.g.gain.setTargetAtTime(under ? 0 : clamp((me.y - 20) / 60, 0, 1) * 0.14 + (rt.c12 && rt.c12.drop ? 0.12 : 0), t, 0.4);
    amb.city.g.gain.setTargetAtTime(under ? 0.02 : d === 'town' || d === 'depot' ? 0.07 : d === 'harbour' || d === 'stadium' ? 0.03 : 0.012, t, 0.6);
    amb.drip.g.gain.setTargetAtTime(under ? 0.03 : 0, t, 0.5);
    const dr = rt.kit.driving, sp = dr ? Math.abs(dr.st.speed !== undefined ? dr.st.speed : dr.st.vel ? dr.st.vel.length() : 0) : 0;
    amb.eg.gain.setTargetAtTime(dr ? 0.05 + sp * 0.003 : 0, t, 0.15); amb.eng.frequency.setTargetAtTime((dr && dr.c && dr.c.copter ? 38 : 46) + sp * 5, t, 0.1);
    if (!under && (d === 'forest' || d === 'park' || d === 'farm' || d === 'suburbs') && Math.random() < dt * 0.4 && K9.SFX) { try { K9.sfx(rt, 'squeak', 0.12); } catch (e) { /* */ } }
  }
  function stopAmb() { if (!amb) return; try { for (const k of ['sea', 'wind', 'city', 'drip']) amb[k].s2.stop(); amb.eng.stop(); } catch (e) { /* */ } amb = null; }

  /* ---------------- keys ---------------- */
  K.hook('key', (rt, key) => {
    const st = rt.w12 && rt.w12.w; if (!st || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (rt.c12 && rt.c12.menu) return false;
    if (Fizz.scriptWantsKey(rt, key)) return false; // your script uses this key
    if (st.big) { if (key === 'escape' || key === 'm') { bigMap(rt, st); return true; } return true; }
    if (rt.kit.modal) return false;
    if (key === 'm') { bigMap(rt, st); return true; }
    if (key === 'e') {
      if (st.riding) { endRide(rt, st); sfx(rt, 'pop'); return true; }
      const it = st.current; if (it && it.fn) { if (focusDist(rt) < it.d + 0.4) return false; it.fn(); return true; }
    }
    return false;
  });
  function focusDist(rt) { const f = rt.kit && rt.kit.focus; if (!f) return Infinity; const o = f.o || f; return o && o.node ? o.node.getWorldPosition(new (T().Vector3)()).distanceTo(ppos(rt)) : Infinity; }
  K10.focusDist = focusDist;
  K.hook('dispose', rt => { if (rt.w12) { const st = rt.w12.w; if (st && st.big) st.big.remove(); rt.w12 = null; } stopSiren(); stopAmb(); });
  K.command((rt, def) => {
    def('isleMegaBomb', () => { const st = rt.w12 && rt.w12.w; if (st && st.bombs[0]) lightBomb(rt, st, st.bombs[0]); }, { global: true });
    def('isleSkyDropTo', (ctx, t, a) => { if (K9.startDrop) K9.startDrop(rt, +a[0], +a[1], 200); }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit12w', fn: FizzKit12WModule });
FizzKit12WModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
/*!
 * Fizz Studio — gameplay kit, part 11: Bubble Post extras
 * The wardrobe (spend coins on costumes, hats, faces and markers), the black market, power-ups,
 * a speedrun timer, a silly story mode with cutscenes, and planes, rockets and hot-air balloons.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit12XModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit12J || {}, K9 = Fizz.Kit12C || {}, K10 = Fizz.Kit12W || {};
  const K11 = Fizz.Kit12X = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const sfx = (rt, n, v, at) => K9.sfx ? K9.sfx(rt, n, v, at) : Fizz.Audio.play(n, v);
  const toast = (rt, t, s) => K9.toast && K9.toast(rt, t, s);
  const banner = (rt, t, s) => K9.banner && K9.banner(rt, t, s);
  const store = K9.store || { get: (k, d) => d, set() {} };
  const S11 = rt => rt.x12 || (rt.x12 = { pickups: [], peels: [] });
  const V3 = (x, y, z) => new (T().Vector3)(x, y, z);
  const ppos = rt => rt.player && !rt.player.destroyed ? rt.player.node.getWorldPosition(new (T().Vector3)()) : new (T().Vector3)();
  const CSS = `
.x12-panel{position:absolute;inset:0;z-index:92;display:flex;align-items:flex-end;justify-content:flex-start;pointer-events:none}
.x12-panel .box{pointer-events:auto;margin:14px;width:min(470px,94vw);max-height:calc(100% - 28px);overflow:auto;background:#fff8ec;border-radius:22px;padding:14px 16px;box-shadow:0 10px 0 #0006;font:700 14px Nunito,sans-serif;color:#2a1a40}
.x12-panel h2{margin:0 0 6px;font:400 30px "Lilita One",Nunito,sans-serif;color:#ff5a8a}
.x12-tabs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}.x12-tabs button{height:32px;padding:0 10px;border-radius:10px;border:2px solid #2a1a40;background:#fff;font:800 12px Nunito,sans-serif;cursor:pointer}.x12-tabs button.on{background:#2a1a40;color:#fff}
.x12-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.x12-grid button{min-height:52px;border-radius:12px;border:3px solid #2a1a40;background:#fff;font:800 12px Nunito,sans-serif;cursor:pointer;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#2a1a40}
.x12-grid button.on{background:#ffd166}.x12-grid button.locked{opacity:.85;background:#f1ece4}.x12-grid button small{font:800 11px Nunito,sans-serif;color:#1f9e5a}.x12-grid .sw{width:30px;height:22px;border-radius:8px;border:2px solid #2a1a40}
.x12-row{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:8px}.x12-row button{height:40px;padding:0 14px;border-radius:12px;border:3px solid #2a1a40;background:#7bd389;font:900 14px Nunito,sans-serif;cursor:pointer}
.x12-dlg{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);z-index:93;width:min(760px,94vw);background:#fff8ec;border:4px solid #2a1a40;border-radius:20px;padding:12px 18px 14px;font:700 17px Nunito,sans-serif;color:#2a1a40;box-shadow:0 8px 0 #0006;pointer-events:auto;cursor:pointer}
.x12-dlg b{display:block;font:400 22px "Lilita One",Nunito,sans-serif;color:#ff5a8a}.x12-dlg small{position:absolute;right:16px;bottom:8px;color:#7a6a90;font-size:12px}
.x12-bars:before,.x12-bars:after{content:'';position:absolute;left:0;right:0;height:11%;background:#000;z-index:91;pointer-events:none}.x12-bars:before{top:0}.x12-bars:after{bottom:0}
.x12-skip{position:absolute;right:16px;top:16px;z-index:94;height:38px;padding:0 14px;border-radius:12px;border:3px solid #fff;background:#2a1a40;color:#fff;font:800 13px Nunito,sans-serif;cursor:pointer;pointer-events:auto}
.x12-timer{font-variant-numeric:tabular-nums}
.x12-story{position:absolute;inset:0;z-index:92;display:grid;place-items:center;background:#0009;pointer-events:auto}.x12-story .box{width:min(620px,94vw);max-height:90%;overflow:auto;background:#fff8ec;border-radius:22px;padding:16px 20px;font:700 14px Nunito,sans-serif;color:#2a1a40;box-shadow:0 10px 0 #0006}
.x12-story .ch{display:flex;gap:10px;align-items:center;padding:8px 10px;margin:6px 0;border-radius:14px;border:3px solid #2a1a40;background:#fff;cursor:pointer}.x12-story .ch.lock{opacity:.5;cursor:default}.x12-story .ch i{font-style:normal;font-size:28px}.x12-story .ch div{flex:1}.x12-story .ch small{display:block;color:#7a6a90}`;
  let cssDone = false; function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

  /* =====================================================================
   * THE WARDROBE: spend coins on looking ridiculous
   * ===================================================================== */
  const ICONS = { hat: { none: '🚫', cap: '🧢', tophat: '🎩', cowboy: '🤠', crown: '👑', chef: '👨‍🍳', hardhat: '⛑️', propeller: '🌀', cone: '🚧', viking: '🪖', party: '🥳', beanie: '🧶', pirate: '🏴‍☠️', wizard: '🧙', flowers: '🌸', bubble: '🫧', fish: '🐟', straw: '👒', bunny: '🐰', antlers: '🦌', halo: '😇', cake: '🎂', bucket: '🪣', afro: '🌀', mohawk: '🦔', chicken: '🐔', police: '👮', toilet: '🪠' },
    costume: { none: '🫧', hotdog: '🌭', banana: '🍌', pizza: '🍕', shark: '🦈', dino: '🦖', chicken: '🐔', box: '📦', astronaut: '👩‍🚀', knight: '🛡️', ghost: '👻', carrot: '🥕', burger: '🍔', taco: '🌮', duck: '🦆', robot: '🤖', bee: '🐝', frog: '🐸', pumpkin: '🎃', avocado: '🥑', icecream: '🍦', suit: '🤵', hoodie: '🧥', tutu: '🩰', overalls: '👖', hero: '🦸', police: '👮', doctor: '🩺', chef: '🧑‍🍳', courier: '📮' },
    eyes: { normal: '👀', sleepy: '😪', angry: '😠', googly: '🤪', hearts: '😍', stars: '🤩', cyclops: '👁️', tiny: '•_•', sparkle: '✨', swirl: '😵‍💫' }, mouth: { smile: '🙂', grin: '😁', o: '😮', tongue: '😛', mustache: '🥸', beard: '🧔', teeth: '🦷', frown: '🙁', lips: '💋' },
    face: { none: '🚫', glasses: '👓', shades: '🕶️', monocle: '🧐', clown: '🤡', eyepatch: '🏴‍☠️', snorkel: '🤿', '3d': '🎞️', bandit: '🦝', blush: '😊', nerd: '🤓', band: '🩹' },
    back: { none: '🚫', bag: '👜', backpack: '🎒', cape: '🦸', wings: '👼', batwings: '🦇', jetpack: '🚀', shell: '🐢', balloon: '🎈', guitar: '🎸', surfboard: '🏄', flag: '🚩', sword: '🗡️', fish: '🐟' },
    feet: { normal: '🫧', boots: '🥾', flippers: '🐸', clown: '🤡', skates: '🛼', sneakers: '👟', bunny: '🐰' }, size: { normal: '⚪', tall: '📏', chubby: '🍩', tiny: '🐜', long: '🍝' } };
  ICONS.hair = { short: '💇', none: '👨‍🦲', spiky: '⚡', bob: '👩', long: '💁', bun: '🍩', curly: '🌀', swoop: '🌊', pony: '🐴', flat: '⬛' };
  const TABS = [['color', '👕 Shirt'], ['pants', '👖 Trousers'], ['skin', '🙂 Skin'], ['hair', '💇 Hair'], ['hairColor', '🎨 Hair colour'], ['size', '📏 Shape'], ['eyes', '👀 Eyes'], ['mouth', '👄 Mouth'], ['hat', '🎩 Hats'], ['face', '🕶️ Face'], ['costume', '🌭 Costumes'], ['back', '🎒 Back'], ['feet', '👞 Shoes'], ['mIcon', '📍 Marker'], ['mColor', '🖍️ Marker colour'], ['mShape', '⭐ Marker shape']];
  const owned = () => new Set(store.get('owned', []));
  const own = key => { const o = owned(); o.add(key); store.set('owned', [...o]); };
  function priceOf(tab, i) { const W = K9.WARDROBE; if (tab === 'mIcon' || tab === 'mColor' || tab === 'mShape') return i < 4 ? 0 : 25; const it = W[tab][i]; return it ? it.price : 0; }
  function applyOutfit(rt, o) {
    const s9 = rt.c12; if (!s9 || !s9.ch) return; s9.outfit = Object.assign({}, o); store.set('outfit', K9.encodeOutfit(s9.outfit));
    const old = s9.ch, st = old.st; K9.disposeChar(old); s9.ch = K9.buildChar(s9.outfit); s9.ch.st = st; rt.scene.add(s9.ch.g);
  }
  K11.applyOutfit = applyOutfit;
  function wardrobe(rt, onClose) {
    css(); const s = S11(rt), s9 = rt.c12; if (!s9 || !s9.ch) return; if (s.wardrobe) { closeWardrobe(rt); return; } s.onWardClose = onClose || null;
    if (document.pointerLockElement) document.exitPointerLock();
    let tab = 'costume'; const draft = Object.assign({}, s9.outfit), original = Object.assign({}, s9.outfit);
    const box = mk('div', 'box'), tabs = mk('div', 'x12-tabs'), grid = mk('div', 'x12-grid'), coins = mk('b', '', ''), info = mk('div', '', '');
    const render = () => {
      tabs.innerHTML = ''; for (const [k, label] of TABS) { const b = mk('button', k === tab ? 'on' : '', label); b.addEventListener('click', e => { e.stopPropagation(); tab = k; render(); }); tabs.append(b); }
      grid.innerHTML = ''; const W = K9.WARDROBE, list = tab === 'color' ? K9.COLORS : tab === 'skin' ? K9.SKINS : tab === 'hairColor' ? K9.HAIRC : tab === 'pants' ? K9.PANTS : tab === 'mIcon' ? W.mIcon : tab === 'mColor' ? W.mColor : tab === 'mShape' ? W.mShape.map(x => x[1]) : W[tab].map(x => x.id), o = owned();
      list.forEach((it, i) => {
        const key = tab + ':' + i, price = tab === 'color' ? (i < 8 || i >= 16 ? 0 : 40) : priceOf(tab, i), have = price === 0 || o.has(key), sel = draft[tab] === i;
        const swatch = ['color', 'mColor', 'skin', 'hairColor', 'pants'].includes(tab), label = swatch ? mk('span', 'sw') : tab === 'mIcon' ? mk('span', '', it) : mk('span', '', (ICONS[tab] && ICONS[tab][it]) || '•');
        if (swatch) label.style.background = it;
        const name = swatch || tab === 'mIcon' ? '' : tab === 'mShape' ? it : W[tab][i].name;
        const b = mk('button', (sel ? 'on ' : '') + (have ? '' : 'locked'), label, name ? mk('span', '', name) : null, have ? null : mk('small', '', '🪙' + price));
        b.addEventListener('click', e => { e.stopPropagation(); if (!have) { if (K.money(rt) < price) { toast(rt, 'Not enough coins! Deliver more packages 📦', 2); sfx(rt, 'sadTrombone', 0.5); return; } K.addMoney(rt, -price); own(key); sfx(rt, 'chaching'); toast(rt, 'Bought! 🛍️', 1.2); } draft[tab] = i; applyOutfit(rt, draft); sfx(rt, 'pop', 0.6); render(); });
        grid.append(b);
      });
      coins.textContent = '🪙 ' + K.money(rt);
    };
    const done = mk('button', '', '✅ Looking good!'); done.addEventListener('click', e => { e.stopPropagation(); closeWardrobe(rt); });
    const rnd = mk('button', '', '🎲 Random'); rnd.style.background = '#a9e4ff'; rnd.addEventListener('click', e => { e.stopPropagation(); const o = owned(), W = K9.WARDROBE; for (const [k] of TABS) { const n = k === 'color' ? K9.COLORS.length : k === 'skin' ? K9.SKINS.length : k === 'hairColor' ? K9.HAIRC.length : k === 'pants' ? K9.PANTS.length : k === 'mIcon' ? W.mIcon.length : k === 'mColor' ? W.mColor.length : k === 'mShape' ? W.mShape.length : W[k].length; const okk = []; for (let i = 0; i < n; i++) { const p = k === 'color' ? (i < 8 || i >= 16 ? 0 : 40) : priceOf(k, i); if (p === 0 || o.has(k + ':' + i)) okk.push(i); } draft[k] = okk[Math.floor(Math.random() * okk.length)]; } applyOutfit(rt, draft); render(); sfx(rt, 'magic'); });
    const undo = mk('button', '', '↩ Undo'); undo.style.background = '#ffd1e8'; undo.addEventListener('click', e => { e.stopPropagation(); Object.assign(draft, original); applyOutfit(rt, draft); render(); });
    box.append(mk('h2', '', '👕 Courier Closet'), info, tabs, grid, mk('div', 'x12-row', coins, undo, rnd, done));
    info.textContent = 'Dress up your courier! Locked things cost coins from deliveries. Your marker is what friends see over your head.';
    s.wardrobe = mk('div', 'x12-panel', box); box.addEventListener('keydown', e => e.stopPropagation()); rt.kit.ui.appendChild(s.wardrobe); render();
    s.wcam = 0; sfx(rt, 'pop');
  }
  function closeWardrobe(rt) { const s = S11(rt); if (s.wardrobe) { s.wardrobe.remove(); s.wardrobe = null; } if (rt.c12) rt.c12.cut = null; sfx(rt, 'pop'); const f = s.onWardClose; s.onWardClose = null; if (f) f(); }
  K11.wardrobe = wardrobe; K9.wardrobe = wardrobe;

  /* =====================================================================
   * POWER-UPS and the BLACK MARKET
   * ===================================================================== */
  const POWERS = {
    rocket: { name: 'Rocket Shoes', icon: '👟', secs: 20, price: 60, tip: 'Super speed!' }, moon: { name: 'Moon Boots', icon: '🌙', secs: 20, price: 60, tip: 'Giant jumps!' }, jetpack: { name: 'Jetpack', icon: '🚀', secs: 15, price: 120, tip: 'Hold Space to fly!' },
    balloon: { name: 'Balloon Pack', icon: '🎈', secs: 12, price: 50, tip: 'You float!' }, giant: { name: 'Giant Mode', icon: '🦖', secs: 20, price: 150, tip: 'You are HUGE!' }, tiny: { name: 'Tiny Mode', icon: '🐜', secs: 20, price: 40, tip: 'You are tiny!' },
    sticky: { name: 'Sticky Gloves', icon: '🧤', secs: 40, price: 80, tip: 'Never lose your grip, packages can\'t break!' }, slap: { name: 'Super Slap', icon: '👋', secs: 25, price: 90, tip: 'Q punches send people flying!' }, invisible: { name: 'Invisibility', icon: '👻', secs: 20, price: 140, tip: 'Police and thieves can\'t see you!' },
    shield: { name: 'Bubble Shield', icon: '🫧', secs: 25, price: 90, tip: 'Nothing knocks you over!' }, banana: { name: 'Banana Peels', icon: '🍌', secs: 30, price: 40, tip: 'Press G to drop a banana peel!' }, magnet: { name: 'Package Magnet', icon: '🧲', secs: 15, price: 70, tip: 'Your package flies to you!' }, freeze: { name: 'Time Turtle', icon: '🐢', secs: 25, price: 100, tip: 'Delivery timer is frozen!' }
  };
  K11.POWERS = POWERS;
  function givePower(rt, id) { const s9 = rt.c12, p = POWERS[id]; if (!s9 || !p) return; s9.power = { id, until: rt.time + p.secs, icon: p.icon }; banner(rt, p.icon + ' ' + p.name.toUpperCase(), 1.6); toast(rt, p.tip, 2.5); sfx(rt, 'magic'); }
  K11.givePower = givePower;
  K9.usePower = rt => { const s9 = rt.c12; if (!s9 || !s9.power || s9.power.until < rt.time) return false; if (s9.power.id === 'banana') { dropPeel(rt); return true; } return false; };
  function dropPeel(rt) { const s = S11(rt), p = ppos(rt), THREE = T(); const m = new THREE.Group(); for (let i = 0; i < 3; i++) K9.part(m, 's', '#ffe066', [Math.cos(i * 2.1) * 0.25, 0.05, Math.sin(i * 2.1) * 0.25], [0.3, 0.05, 0.12], [0, i * 2.1, 0]); m.position.set(p.x, p.y - 0.78, p.z); rt.scene.add(m); s.peels.push({ m, at: rt.time + 0.8, until: rt.time + 60 }); sfx(rt, 'squeak'); }
  function powersTick(rt, dt, me) {
    const s = S11(rt), s9 = rt.c12, s8 = K8.state ? K8.state(rt) : {}, pw = s9 && s9.power && s9.power.until > rt.time ? s9.power.id : '';
    // floating power-up pickups all over the world
    for (const pk of s.pickups) { if (!pk.m) continue; pk.m.rotation.y += dt * 2; pk.m.position.y = pk.y + 1.4 + Math.sin(rt.time * 3 + pk.x) * 0.2; pk.m.visible = rt.time > pk.back && Math.abs(me.x - pk.x) < 160 && Math.abs(me.z - pk.z) < 160; if (pk.m.visible && Math.hypot(me.x - pk.x, me.z - pk.z) < 1.8 && Math.abs(me.y - pk.m.position.y) < 2.5) { pk.back = rt.time + 60; givePower(rt, pk.id); rt.burst(pk.m.position.clone(), 'sparks'); } }
    // banana peels: people (and you) slip
    s.peels = s.peels.filter(b => { if (rt.time > b.until) { rt.scene.remove(b.m); return false; } if (rt.time < b.at) return true; const w = rt.w12 && rt.w12.w; if (w) for (const e of w.near) if (e.kind === 'person' && e.fl <= 0 && e.pos.distanceTo(b.m.position) < 0.8 && K10.knockEnt) { K10.knockEnt(rt, w, e, V3(Math.sin(e.yaw) * 6, 8, Math.cos(e.yaw) * 6), false); sfx(rt, 'slideUp', 0.6, e.pos); rt.scene.remove(b.m); return false; } if (me.distanceTo(b.m.position) < 0.8 && rt.player && rt.player.body && K9.startRagdoll && !rt.kit.driving) { const v = rt.player.body.velocity; K9.startRagdoll(rt, 1.8, v.x * 0.6, 7, v.z * 0.6, { self: true }); sfx(rt, 'slideUp'); rt.scene.remove(b.m); return false; } return true; });
    // magnet and time turtle work on the current delivery
    const j = s8.job; if (j && j.o && !j.o.destroyed) {
      if (pw === 'magnet' && !j.carried && !j.stowed && j.o.body && !j.thief) { const b = j.o.body, d = V3(me.x - b.position.x, me.y + 0.5 - b.position.y, me.z - b.position.z); if (d.length() > 1.2) { d.setLength(Math.min(14, d.length() * 2)); b.velocity.set(d.x, d.y, d.z); b.wakeUp && b.wakeUp(); } }
      if (pw === 'freeze' && j.started) j.left += dt;
      if (pw === 'sticky') j.hp = Math.max(j.hp, s.hpLock !== undefined ? s.hpLock : j.hp); s.hpLock = pw === 'sticky' ? j.hp : undefined;
    }
  }
  const SHOP_ITEMS = () => [...Object.entries(POWERS).map(([id, p]) => ({ id, label: p.icon + ' ' + p.name, sub: p.tip + ' (' + p.secs + 's)', price: p.price, buy: rt => givePower(rt, id) })),
    { id: 'mystery', label: '🎁 Mystery Box', sub: 'Could be anything. No refunds.', price: 75, buy: rt => { const r = Math.random(); if (r < 0.5) { const ids = Object.keys(POWERS); givePower(rt, ids[Math.floor(Math.random() * ids.length)]); } else if (r < 0.7) { K.addMoney(rt, 150); banner(rt, '💰 JACKPOT! +150', 2); sfx(rt, 'chaching'); } else if (r < 0.85) { banner(rt, '🧦 It\'s a sock.', 2); sfx(rt, 'sadTrombone'); } else { banner(rt, '💥 IT WAS A BOMB', 1.6); const p = ppos(rt); if (K8.boom) K8.boom(rt, p.x, p.y, p.z, 6, false); } } },
    { id: 'costume', label: '🕶️ "Totally Real" Costume', sub: 'Unlocks a random costume you don\'t own', price: 160, buy: rt => { const W = K9.WARDROBE, o = owned(), opts = W.costume.map((c, i) => i).filter(i => W.costume[i].price > 0 && !o.has('costume:' + i)); if (!opts.length) { toast(rt, 'You already own every costume. Show-off.', 2); K.addMoney(rt, 160); return; } const i = opts[Math.floor(Math.random() * opts.length)]; own('costume:' + i); banner(rt, (ICONS.costume[W.costume[i].id] || '') + ' ' + W.costume[i].name.toUpperCase() + ' UNLOCKED', 2.2); sfx(rt, 'tada'); } }];
  function openShop(rt, kind) {
    css(); const s = S11(rt); if (s.shop) { s.shop.remove(); s.shop = null; return; } if (document.pointerLockElement) document.exitPointerLock();
    const box = mk('div', 'box'), list = mk('div', ''), coins = mk('b', '', '🪙 ' + K.money(rt));
    for (const it of SHOP_ITEMS()) { const row = mk('div', 'ch', mk('i', '', it.label.split(' ')[0]), mk('div', '', mk('b', '', it.label.slice(it.label.indexOf(' ') + 1)), mk('small', '', it.sub)), mk('b', '', '🪙' + it.price)); row.addEventListener('click', e => { e.stopPropagation(); if (K.money(rt) < it.price) { toast(rt, 'Not enough coins, pal.', 1.6); sfx(rt, 'sadTrombone', 0.5); return; } K.addMoney(rt, -it.price); sfx(rt, 'chaching'); it.buy(rt); coins.textContent = '🪙 ' + K.money(rt); }); list.append(row); }
    const close = mk('button', '', 'Leave'); close.style.cssText = 'height:40px;padding:0 16px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:900 14px Nunito,sans-serif;cursor:pointer';
    close.addEventListener('click', e => { e.stopPropagation(); s.shop.remove(); s.shop = null; });
    box.append(mk('h2', '', kind === 'black' ? '🕶️ The Black Market' : '🛍️ Shop'), mk('div', '', kind === 'black' ? '"Psst. Everything here fell off a truck. Totally legit."' : ''), list, mk('div', 'x12-row', coins, close));
    s.shop = mk('div', 'x12-story', box); s.shop.addEventListener('click', e => { if (e.target === s.shop) { s.shop.remove(); s.shop = null; } }); rt.kit.ui.appendChild(s.shop);
    if (K9.babble) K9.babble(0.8, 5, 0.06, 'happy');
  }
  K11.openShop = openShop; K10.openShop = openShop;

  /* =====================================================================
   * SPEEDRUN TIMER
   * ===================================================================== */
  const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
  function timerTick(rt) {
    const s = S11(rt), w = rt.w12 && rt.w12.w; if (!w || !w.topEl) return;
    if (!s.timerEl) { s.timerEl = mk('span', 'pill x12-timer', ''); s.timerEl.title = 'Speedrun timer (Y to show/hide)'; w.topEl.prepend(s.timerEl); s.timerOn = store.get('timer', true); }
    s.timerEl.style.display = s.timerOn ? '' : 'none'; if (!s.timerOn) return;
    const st = s.story && s.story.runStart !== undefined ? rt.time - s.story.runStart : rt.time - (s.worldStart || 0);
    s.timerEl.textContent = '⏱ ' + fmt(Math.max(0, st)) + (s.story && s.story.runStart !== undefined ? ' 📖' : '');
  }
  K8.onJobEnd = (rt, j, ok) => {
    if (!rt.c12 || !rt.c12.me) return; const s = S11(rt); if (ok && j && j.born !== undefined) { const t = rt.time - j.born, key = 'best:' + j.from.name + '>' + j.to.name, best = store.get(key, 0); if (!best || t < best) store.set(key, t); toast(rt, '⏱ Delivered in ' + fmt(t) + (best ? ' (best ' + fmt(Math.min(best, t)) + ')' : ' — new best!'), 3); }
    if (s.story && s.story.active && s.story.job === j) storyJobDone(rt, ok);
  };

  /* =====================================================================
   * STORY MODE: ten silly chapters with cutscenes
   * ===================================================================== */
  const BOSS = { name: 'Mr. Wobbleton', icon: '🎩', outfit: { color: 6, hat: 2, mouth: 4, costume: 21, face: 3, size: 2 } };
  const SLICK = { name: 'Slick Snailsworth', icon: '🐌', outfit: { color: 4, hat: 11, costume: 22, face: 2, mouth: 1, eyes: 2 } };
  const GRAN = { name: 'Granny Gertie', icon: '👵', outfit: { color: 13, hat: 14, costume: 0, face: 1, mouth: 0, eyes: 1, size: 3 } };
  const CHAPTERS = [
    { title: 'First Day!', icon: '📮', at: 'Bubble Post Depot', cast: [BOSS], lines: [[BOSS, 'Welcome to Bubble Post, rookie! I\'m Mr. Wobbleton, the boss.'], [BOSS, 'Here, we deliver packages. Usually in one piece. Sometimes in several.'], [BOSS, 'Take this parcel to the Town Hall. Use your hands — hold the mouse buttons to grab things!'], [BOSS, 'And try not to fall over. …Oh, you already did. Off you go!']], job: { type: 0, from: 'Bubble Post Depot', to: 'Town Hall', time: 120 }, win: [[BOSS, 'You did it! The mayor got his… parcel. Good job, rookie!']], reward: 60 },
    { title: 'Granny\'s Vase', icon: '🏺', at: 'Sunny Beach Huts', cast: [GRAN], lines: [[GRAN, 'Oh hello dearie! My antique vase is at the Totally Legit Deals.'], [GRAN, 'It\'s 400 years old and VERY fragile. Like me!'], [GRAN, 'Bring it home without a single crack, and I\'ll bake you a pie. Probably.']], job: { type: 1, from: 'Totally Legit Deals', to: 'Sunny Beach Huts', time: 150, fragile: 3.2 }, win: [[GRAN, 'Not a scratch! You\'re a darling. The pie is in the oven. It\'s on fire, but it\'s in there.']], reward: 120 },
    { title: 'Hot Pizza Panic', icon: '🍕', at: 'Leaning Tower of Pizza', cast: [{ name: 'Chef Luigi-ish', icon: '👨‍🍳', outfit: { color: 8, hat: 5, costume: 28, mouth: 4 } }], lines: [[null, 'The firefighters at Fire Station are STARVING.'], [{ name: 'Chef', icon: '👨‍🍳' }, 'This pizza must be HOT when it arrives! Go go go!']], job: { type: 2, from: 'Leaning Tower of Pizza', to: 'Fire Station', time: 75 }, win: [[{ name: 'Firefighter Flo', icon: '🧑‍🚒' }, 'Pizza! The only fire we never put out. Thanks, courier!']], reward: 110 },
    { title: 'The Rival', icon: '🐌', at: 'Bubble Post Depot', cast: [SLICK, BOSS], lines: [[SLICK, 'Well well well. Bubble Post\'s new "courier". Adorable.'], [SLICK, 'I\'m Slick Snailsworth of Speedy Snail Couriers. We\'re the fastest in town.'], [BOSS, 'You\'re literally called SNAIL couriers.'], [SLICK, 'Prove you\'re faster: take this trophy up to the Mount Wobble Summit. Bet you can\'t.']], job: { type: 9, from: 'Bubble Post Depot', to: 'Mount Wobble Summit', time: 260 }, win: [[SLICK, 'WHAT?! Impossible! This isn\'t over, bubble!']], reward: 200 },
    { title: 'Thief Trouble', icon: '🦹', at: 'Town Hall', cast: [{ name: 'Officer Dot', icon: '👮', outfit: { color: 2, hat: 26, costume: 26 } }], lines: [[{ name: 'Officer Dot', icon: '👮' }, 'A shiny diamond must go from Worst Buy to the Town Hall vault.'], [{ name: 'Officer Dot', icon: '👮' }, 'Thieves are EVERYWHERE today. If one grabs it, tackle him! Dive with C or punch with Q!']], job: { type: { k: 'diamond', name: 'Shiny diamond', icon: '💎', color: '#74b9ff', size: [0.5, 0.5, 0.5], mass: 2, pay: 2, fragile: 1 }, from: 'Worst Buy', to: 'Town Hall', time: 180, thieves: 3 }, win: [[{ name: 'Officer Dot', icon: '👮' }, 'Safe and sound! You\'d make a great cop. Please don\'t, though.']], reward: 180 },
    { title: 'Party Balloons', icon: '🎈', at: 'Ferris Wheel Pier', cast: [{ name: 'Captain Bones', icon: '🏴‍☠️', outfit: { color: 8, hat: 12, face: 5, mouth: 4 } }], lines: [[null, 'Captain Bones is having a birthday party on Shipwreck Cove!'], [{ name: 'Captain Bones', icon: '🏴‍☠️' }, 'Arr! Bring me balloons, matey! Don\'t let \'em float away — they\'re sneaky!'], [null, 'Tip: use a boat or a helicopter. Balloons in a vehicle ride on the roof.']], job: { type: 4, from: 'Ferris Wheel Pier', to: 'Shipwreck Cove', time: 260 }, win: [[{ name: 'Captain Bones', icon: '🏴‍☠️' }, 'Balloons! Best birthday in 300 years! Yo ho ho!']], reward: 220 },
    { title: 'The Hungry Yeti', icon: '❄️', at: 'Mount Wobble Summit', cast: [{ name: 'The Yeti', icon: '❄️', outfit: { color: 8, size: 2, eyes: 2, hat: 0 } }], lines: [[null, 'High up on Mount Wobble, someone is very, very hungry.'], [{ name: 'The Yeti', icon: '❄️' }, 'ROAR. …Hello. I would like an ice cream cake please. From Brain Freeze Ice Cream.'], [{ name: 'The Yeti', icon: '❄️' }, 'Hurry before it melts. Or I will be… mildly upset.']], job: { type: 7, from: 'Brain Freeze Ice Cream', to: 'Campsite', time: 300 }, win: [[{ name: 'The Yeti', icon: '❄️' }, 'NOM. …Thank you. You may keep your head. (That was a joke.)']], reward: 260 },
    { title: 'Rocket Mail', icon: '🚀', at: 'Airfield Tower', cast: [{ name: 'Dr. Fizzbang', icon: '🧪', outfit: { color: 8, costume: 27, face: 10, hat: 0, mouth: 5 } }], lines: [[{ name: 'Dr. Fizzbang', icon: '🧪' }, 'An alien got stuck on Tower Rock and wants to send a postcard home!'], [{ name: 'Dr. Fizzbang', icon: '🧪' }, 'Take this postcard from the Airfield Tower to the Tower Rock. Our rocket is… available. Ish.']], job: { type: { k: 'postcard', name: 'Alien postcard', icon: '💌', color: '#ff9ff3', size: [0.6, 0.1, 0.4], mass: 1, pay: 2 }, from: 'Airfield Tower', to: 'Tower Rock', time: 200 }, win: [[{ name: 'Zorp the Alien', icon: '👽' }, 'Beep boop! Mom will be so happy. Here, have some space money.']], reward: 250 },
    { title: 'The Mega Package', icon: '🧨', at: 'Bubble Post Depot', cast: [SLICK], lines: [[SLICK, 'Heh heh heh. I sent Bubble Post a special package. It\'s ticking.'], [null, 'IT\'S A GIANT FIREWORK BOMB! Get it far away — to the Mega Bomb Bunker!'], [SLICK, 'Don\'t drop it. Or do. I\'d love to see that.']], job: { type: 5, from: 'Bubble Post Depot', to: 'Mega Bomb Bunker', time: 320 }, win: [[null, 'You threw it into the volcano. BOOM. The volcano is now slightly bigger. Nice!'], [SLICK, 'Curses! Foiled by a bubble!']], reward: 400 },
    { title: 'Employee of the Month', icon: '🏆', at: 'Loaf Me Tender Bakery', cast: [BOSS], lines: [[BOSS, 'Rookie… I mean, COURIER. The whole town is throwing a party at the depot.'], [BOSS, 'One last delivery: the Golden Cake, from Loaf Me Tender Bakery to the Bubble Post Depot. It\'s the guest of honour!']], job: { type: { k: 'goldcake', name: 'Golden Cake', icon: '🎂', color: '#ffd32a', size: [0.9, 0.7, 0.9], mass: 4, pay: 3, fragile: 1.6 }, from: 'Brain Freeze Ice Cream', to: 'Bubble Post Depot', time: 160 }, win: [[BOSS, 'EMPLOYEE OF THE MONTH! You wobbled, you fell, you exploded a bit… and you delivered!'], [BOSS, 'Here: a golden crown. Wear it with pride. And maybe a helmet.']], reward: 1000, finale: true }
  ];
  K11.CHAPTERS = CHAPTERS;
  const place = name => (K8.PLACES || []).find(p => p.name === name) || (K8.PLACES || [])[0];
  K8.holdJobs = rt => { if (!rt.c12 || !rt.c12.me) return false; const s = rt.x12; return !!(s && s.story && s.story.active); };
  function storyMenu(rt) {
    css(); const s = S11(rt); if (s.storyEl) { s.storyEl.remove(); s.storyEl = null; return; } if (document.pointerLockElement) document.exitPointerLock();
    const done = store.get('story', 0), box = mk('div', 'box', mk('h2', '', '📖 Story: The Great Delivery'), mk('div', '', 'Ten silly chapters. Your best full-story time: ' + (store.get('storyBest', 0) ? fmt(store.get('storyBest', 0)) : '—')));
    CHAPTERS.forEach((ch, i) => { const lock = i > done; const row = mk('div', 'ch' + (lock ? ' lock' : ''), mk('i', '', lock ? '🔒' : ch.icon), mk('div', '', mk('b', '', 'Chapter ' + (i + 1) + ': ' + ch.title), mk('small', '', i < done ? '✅ Done (play again any time)' : lock ? 'Finish the chapter before' : 'Next up!')), mk('b', '', '🪙' + ch.reward)); if (!lock) row.addEventListener('click', e => { e.stopPropagation(); s.storyEl.remove(); s.storyEl = null; startChapter(rt, i, i === 0); }); box.append(row); });
    const close = mk('button', '', 'Close'); close.style.cssText = 'height:40px;padding:0 16px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:900 14px Nunito,sans-serif;cursor:pointer;margin-top:6px'; close.addEventListener('click', e => { e.stopPropagation(); s.storyEl.remove(); s.storyEl = null; }); box.append(close);
    s.storyEl = mk('div', 'x12-story', box); s.storyEl.addEventListener('click', e => { if (e.target === s.storyEl) { s.storyEl.remove(); s.storyEl = null; } }); rt.kit.ui.appendChild(s.storyEl);
  }
  K11.storyMenu = storyMenu;
  function startChapter(rt, i, fresh) {
    const s = S11(rt), ch = CHAPTERS[i]; if (!ch) return;
    if (K8.cancelJob) K8.cancelJob(rt);
    if (rt.kit.driving) K.exitCar(rt); if (K10.endRide) K10.endRide(rt);
    s.story = Object.assign(s.story || {}, { active: true, i, job: null });
    if (fresh || s.story.runStart === undefined) s.story.runStart = rt.time;
    const at = place(ch.at);
    if (rt.player) { rt.setWorldPos(rt.player, new L.Vec(at.x + 3, (K8.heightAt ? K8.heightAt(at.x, at.z) : 0) + 2, at.z + 3)); rt.player.body && rt.player.body.velocity.set(0, 0, 0); }
    cutscene(rt, { title: 'Chapter ' + (i + 1) + ': ' + ch.title, at, cast: ch.cast, lines: ch.lines }, () => {
      const jt = typeof ch.job.type === 'number' ? K8.TYPES[ch.job.type] : Object.assign({}, ch.job.type), from = place(ch.job.from), to = place(ch.job.to);
      if (ch.job.fragile) jt.fragile = ch.job.fragile;
      const d = Math.hypot(from.x - to.x, from.z - to.z);
      K8.startJob(rt, { type: jt, from, to, dist: d, pay: Math.round(30 + d * 0.2), time: ch.job.time });
      const s8 = K8.state(rt); s.story.job = s8.job; banner(rt, ch.icon + ' ' + ch.title.toUpperCase(), 2);
      if (ch.job.thieves && rt.w12 && rt.w12.w) { const w = rt.w12.w; let n = 0; for (const e of w.ents) if (e.thief && n < ch.job.thieves) { e.pos.set(from.x + (Math.random() - 0.5) * 50, 0, from.z + (Math.random() - 0.5) * 50); e.home = e.pos.clone(); e.thief.state = 'lurk'; e.thief.cool = 0; n++; } }
    });
  }
  function storyJobDone(rt, ok) {
    const s = S11(rt), st = s.story, ch = CHAPTERS[st.i]; st.job = null;
    if (!ok) { setTimeout(() => { banner(rt, '📖 Try again!', 1.6); startChapter(rt, st.i, false); }, 2600); return; }
    const done = store.get('story', 0); if (st.i + 1 > done) store.set('story', st.i + 1);
    setTimeout(() => cutscene(rt, { title: '✅ ' + ch.title, at: ppos(rt), cast: ch.cast, lines: ch.win, party: ch.finale }, () => {
      K.addMoney(rt, ch.reward); sfx(rt, 'chaching'); banner(rt, '+🪙' + ch.reward, 2);
      if (ch.finale) { const W = K9.WARDROBE; own('hat:' + W.hat.findIndex(h => h.id === 'crown')); const total = rt.time - st.runStart, best = store.get('storyBest', 0); if (!best || total < best) store.set('storyBest', total); toast(rt, '👑 Crown unlocked! Story time: ' + fmt(total) + (best && best < total ? ' (best ' + fmt(best) + ')' : ' — NEW BEST!'), 6); st.active = false; st.runStart = undefined; if (K8.nextJob) setTimeout(() => K8.nextJob(rt), 3000); return; }
      st.active = false; const next = CHAPTERS[st.i + 1];
      if (next) setTimeout(() => { toast(rt, '📖 Next chapter: ' + next.title + ' — press J to continue the story', 4); if (K8.nextJob) K8.nextJob(rt); }, 1200);
    }), 2300);
  }
  /** a cutscene: camera shots around the scene, characters, and a dialogue box */
  function cutscene(rt, sc, done) {
    css(); const s = S11(rt), s9 = rt.c12, THREE = T(); if (!s9) { done(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    const at = V3(sc.at.x, (K8.heightAt ? K8.heightAt(sc.at.x, sc.at.z) : 0), sc.at.z), cast = [];
    (sc.cast || []).forEach((c, i) => { if (!c.outfit) return; const chr = K9.buildChar(Object.assign({}, K9.DEFAULT_OUTFIT, c.outfit)); rt.scene.add(chr.g); cast.push({ c, chr, pos: at.clone().add(V3(-2 + i * 3, 0, -3)) }); });
    const ui = rt.kit.ui; ui.classList.add('x12-bars');
    const dlg = mk('div', 'x12-dlg', mk('b', '', ''), mk('span', '', ''), mk('small', '', 'Click or Space ▶')), skip = mk('button', 'x12-skip', 'Skip ⏭'); ui.append(dlg, skip);
    const lines = sc.lines || []; let li = -1, typed = 0, t0 = rt.time, fin = false;
    const next = () => { if (fin) return; if (li >= 0 && typed < (lines[li] ? lines[li][1].length : 0)) { typed = 999; return; } li++; typed = 0; if (li >= lines.length) finish(); else { const [who] = lines[li]; dlg.firstChild.textContent = who ? (who.icon || '') + ' ' + who.name : '📮 Narrator'; if (K9.babble) K9.babble(who === SLICK ? 0.8 : who === GRAN ? 1.4 : 1, 5, 0.06, 'happy'); } };
    const finish = () => { if (fin) return; fin = true; ui.classList.remove('x12-bars'); dlg.remove(); skip.remove(); for (const c of cast) K9.disposeChar(c.chr); s9.cut = null; s.cutKey = null; done && done(); };
    dlg.addEventListener('click', e => { e.stopPropagation(); next(); }); skip.addEventListener('click', e => { e.stopPropagation(); li = lines.length; typed = 999; finish(); });
    s.cutKey = k => { if (k === 'space' || k === 'enter' || k === 'e') next(); if (k === 'escape') { li = lines.length; finish(); } return true; };
    if (sc.title) banner(rt, sc.title, 2.2);
    if (sc.party) { for (let i = 0; i < 6; i++) setTimeout(() => { if (K9.comicBoom) { const p = at.clone().add(V3((Math.random() - 0.5) * 40, 40 + Math.random() * 20, (Math.random() - 0.5) * 40)); rt.burst(p, 'confetti'); sfx(rt, 'pop'); } }, i * 500); sfx(rt, 'cheer'); }
    next();
    s.cutTick = dt => {
      if (fin) return; const tt = rt.time - t0, line = lines[li];
      if (line) { typed += dt * 45; dlg.children[1].textContent = line[1].slice(0, Math.floor(typed)); }
      const speaker = line && line[0] ? cast.find(c => c.c === line[0]) : null;
      for (const c of cast) { K9.poseStanding(c.chr, { feet: c.pos, yaw: Math.atan2(at.x - c.pos.x + 3, at.z - c.pos.z + 6), vel: V3(), grounded: true, dt, emote: c === speaker ? (Math.floor(tt) % 2 ? 'wave' : null) : null, targets: [null, null] }); }
      const focus = speaker ? speaker.pos : at, ang = tt * 0.15 + (li % 2) * 1.2, dist = 7, cpos = focus.clone().add(V3(Math.sin(ang) * dist, 3.2, Math.cos(ang) * dist + 2));
      s9.cut = { pose: { pos: cpos, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cpos, focus.clone().add(V3(0, 1.3, 0)), V3(0, 1, 0))), fov: 55, key: 'x12cut', blend: 0.6, blendBack: 0.6 } };
    };
  }
  K11.cutscene = cutscene;

  /* =====================================================================
   * MORE THINGS TO RIDE: planes, a real rocket, hot-air balloons
   * ===================================================================== */
  function enter(rt, o, c, st, type) { const p = rt.player; if (!p || rt.kit.driving) return; if (rt.c12 && rt.c12.rag && K9.endRagdoll) K9.endRagdoll(rt, true); if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; } p.node.visible = false; rt.kit.driving = { o, c, st, hud: null, ent: { o, c, st, spec: K.specs[type] } }; sfx(rt, 'pop'); }
  function measure(o, st) { const THREE = T(), box = new THREE.Box3().setFromObject(o.node), wp = o.node.getWorldPosition(new THREE.Vector3()); if (box.isEmpty()) box.setFromCenterAndSize(wp.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(2, 1.2, 3)); /* an object with no shape still gets a size */ st.bottom = wp.y - box.min.y; st.halfW = (box.max.x - box.min.x) / 2; }
  const keys = rt => ({ f: rt.keys.has('w'), b: rt.keys.has('s'), l: rt.keys.has('a'), r: rt.keys.has('d'), up: rt.keys.has('space'), dn: rt.keys.has('shift') });
  const gh = (x, z) => K8.heightAt ? K8.heightAt(x, z) : 0;
  function setPlayerTo(rt, p) { if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.6, p.z)); }
  K.def('IslePlane', {
    label: 'Plane (flyable)', cat: 'Vehicles', icon: '✈️', color: '#74b9ff',
    desc: 'Press E to get in. W = throttle up, S = throttle down, A/D = turn, Space = nose up, Shift = nose down. Go fast on the runway to take off. Land gently… or don\'t.',
    defaults: { speed: 55, prompt: 'Fly the plane' },
    fields: [{ k: 'speed', label: 'Top speed', type: 'number', step: 1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.speed = 0; st.pitch = 0; st.vy = 0; measure(o, st); st.home = o.node.position.clone(); st.homeRot = o.node.rotation.y; },
    update(rt, o, c, st, dt) {
      const THREE = T(), d = rt.kit.driving, me = d && d.o === o, k = me ? keys(rt) : {}, n = o.node, p = n.getWorldPosition(new THREE.Vector3());
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; n.visible = true; st.speed = 0; n.rotation.set(0, st.homeRot, 0); rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y, st.home.z), true); } return; }
      const ground = gh(p.x, p.z) + st.bottom, air = p.y > ground + 0.5;
      if (!me && !air) return;
      st.speed = clamp(st.speed + ((k.f ? 1 : 0) - (k.b ? 1.4 : 0)) * 14 * dt - (me ? 0 : 6 * dt), 0, +c.speed || 55);
      const lift = clamp((st.speed - 24) / 20, 0, 1);
      st.pitch = lerp(st.pitch, ((k.up ? 1 : 0) - (k.dn ? 1 : 0)) * 0.5 * lift, dt * 2);
      n.rotation.order = 'YXZ'; n.rotation.y += ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * dt * (air ? 0.8 : 0.5); n.rotation.z = lerp(n.rotation.z, ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * -0.5 * lift, dt * 3); n.rotation.x = -st.pitch;
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      st.vy = air ? lerp(st.vy, st.speed * Math.sin(st.pitch) * 0.9 - (1 - lift) * 9, dt * 2) : Math.max(0, st.speed * Math.sin(st.pitch));
      p.addScaledVector(f, st.speed * dt); p.y += st.vy * dt;
      if (p.y < ground) { if (st.vy < -9 || (st.speed > 20 && Math.abs(n.rotation.z) > 0.4)) { crash(rt, o, st, p, me); return; } p.y = ground; st.vy = 0; }
      p.y = Math.min(p.y, 420);
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
      for (const ch of n.children) if (ch.userData && ch.userData.rto && /^prop$/i.test(ch.userData.rto.name)) ch.rotation.y += (st.speed + (me ? 8 : 0)) * dt;
    },
    always: true,
    interact(rt, o, c, st) { if (st.dead) return; if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); if (o.node.position.y > gh(o.node.position.x, o.node.position.z) + 6) { st.speed *= 0.8; banner(rt, '✈️ Uh oh, the plane has nobody in it…', 2); } } else enter(rt, o, c, st, 'IslePlane'); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Fly the plane')
  });
  function crash(rt, o, st, p, me) { if (K8.boom) K8.boom(rt, p.x, p.y, p.z, 9, false); o.node.visible = false; st.dead = 25; if (me) { K.exitCar(rt); if (K9.startRagdoll) K9.startRagdoll(rt, 3, 0, 18, 0, { explosion: true }); } }
  K.def('IsleRocket', {
    label: 'Rocket (ride to space… almost)', cat: 'Vehicles', icon: '🚀', color: '#e74c3c',
    desc: 'Press E to board. 3… 2… 1… LIFT OFF! A/D/W/S steer a little. It runs out of fuel high up and goes KABOOM, and you sky-dive back down with your umbrella.',
    defaults: { prompt: 'Board the rocket', height: 420 },
    fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'height', label: 'How high it goes', type: 'number', step: 10 }],
    init(rt, o, c, st) { st.home = o.node.position.clone(); st.t = -1; st.speed = 0; },
    update(rt, o, c, st, dt) {
      const d = rt.kit.driving, me = d && d.o === o, n = o.node, p = n.getWorldPosition(new (T().Vector3)());
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; n.visible = true; n.rotation.set(0, 0, 0); rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y, st.home.z), true); } return; }
      if (st.t < 0) return; st.t += dt;
      if (st.t < 3) { if (Math.floor(st.t) !== Math.floor(st.t - dt)) { banner(rt, String(3 - Math.floor(st.t)), 0.8); sfx(rt, 'blip'); } if (me) setPlayerTo(rt, p); return; }
      if (!st.lift) { st.lift = true; banner(rt, '🚀 LIFT OFF!', 1.5); sfx(rt, 'boom'); sfx(rt, 'wahoo'); }
      st.speed = Math.min(60, st.speed + 18 * dt); const k = me ? keys(rt) : {};
      n.rotation.z = lerp(n.rotation.z, ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * 0.3, dt * 2); n.rotation.x = lerp(n.rotation.x, ((k.f ? 1 : 0) - (k.b ? 1 : 0)) * 0.3, dt * 2);
      p.y += st.speed * dt; p.x -= n.rotation.z * st.speed * dt * 0.5; p.z += n.rotation.x * st.speed * dt * 0.5;
      if (Math.random() < dt * 25) rt.burst(p.clone().add(new (T().Vector3)(0, -2, 0)), 'smoke'); if (Math.random() < dt * 30) rt.burst(p.clone().add(new (T().Vector3)(0, -2, 0)), 'sparks');
      rt.shakeAmt = 0.15; rt.shakeDur = rt.shakeT = 0.1;
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
      if (p.y > st.home.y + (+c.height || 420) || st.t > 16) { if (K9.comicBoom) K9.comicBoom(rt, p.clone(), 14); n.visible = false; st.t = -1; st.lift = false; st.speed = 0; st.dead = 30; if (me) { K.exitCar(rt); if (K9.startDrop) K9.startDrop(rt, p.x, p.z, p.y); banner(rt, '💥 OUT OF FUEL! 🪂', 2); } }
    },
    always: true,
    interact(rt, o, c, st) { if (st.dead || st.t >= 0) { if (rt.kit.driving && rt.kit.driving.o === o && st.t < 3) { K.exitCar(rt); st.t = -1; } return; } enter(rt, o, c, st, 'IsleRocket'); st.t = 0; },
    prompt: (rt, o, c, st) => rt.kit.driving ? 'Bail out' : (c.prompt || 'Board the rocket')
  });
  K.def('IsleBalloon', {
    label: 'Hot-air balloon', cat: 'Vehicles', icon: '🎈', color: '#ff7a1a',
    desc: 'Press E to climb into the basket. Space = burner (go up), Shift = let air out (go down), WASD = drift. Slow, peaceful… until you jump out.',
    defaults: { prompt: 'Climb into the basket' }, fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.vel = new (T().Vector3)(); measure(o, st); st.speed = 0; },
    update(rt, o, c, st, dt) {
      const d = rt.kit.driving, me = d && d.o === o, k = me ? keys(rt) : {}, n = o.node, p = n.getWorldPosition(new (T().Vector3)()), ground = gh(p.x, p.z) + st.bottom;
      if (!me && p.y <= ground + 0.3) return;
      const yaw = rt.player && rt.player.ctrl ? rt.player.ctrl.yaw : 0, fw = new (T().Vector3)(-Math.sin(yaw), 0, -Math.cos(yaw)), rg = new (T().Vector3)(-fw.z, 0, fw.x);
      const want = fw.multiplyScalar(((k.f ? 1 : 0) - (k.b ? 1 : 0)) * 6).addScaledVector(rg, ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * 6); want.y = me ? (k.up ? 4 : k.dn ? -4 : -0.6) : -2;
      st.vel.lerp(want, Math.min(1, dt * 0.6)); p.addScaledVector(st.vel, dt); if (p.y < ground) { p.y = ground; st.vel.y = 0; } p.y = Math.min(p.y, 300); st.speed = st.vel.length();
      if (k.up && Math.random() < dt * 20) rt.burst(p.clone().add(new (T().Vector3)(0, 3, 0)), 'sparks');
      n.rotation.z = Math.sin(performance.now() / 900) * 0.04; rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
    },
    always: true,
    interact(rt, o, c, st) { if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); } else enter(rt, o, c, st, 'IsleBalloon'); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Climb into the basket')
  });

  /* ---------------- silly horns (H while driving) ---------------- */
  const HORNS = new Set(['honk', 'clown', 'kazoo', 'airhorn', 'quack', 'moo', 'fart', 'bell', 'boing', 'dolphin', 'cluck', 'bark', 'waah', 'wahoo', 'slideUp', 'yay', 'tada', 'squeak', 'ding', 'scratch']);
  K8.onHorn = (rt, d) => { if (!rt.c12 || !rt.c12.me) return false; const h = d && d.c && d.c.horn; if (!h || !HORNS.has(h)) return false; sfx(rt, h, 1); return true; };

  /* ---------------- wiring it all up ---------------- */
  K9.menuExtras = K9.menuExtras || [];
  K9.menuExtras.push({ label: '👕 Customise', sub: 'Hot dogs, bananas, crowns…', color: '#ffd1e8', fn: rt => wardrobe(rt) }, { label: '📖 Story mode', sub: 'Pick a world, then press J', color: '#c9f1ee', fn: rt => { toast(rt, 'Pick a world first, then press J for the story!', 3); } });
  K.hook('key', (rt, key) => {
    const s = rt.x12; if (s && s.cutKey) return s.cutKey(key);
    if (Fizz.scriptWantsKey(rt, key)) return false; // your script uses this key
    if (!rt.c12 || !rt.c12.me || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (rt.c12.menu) { return false; }
    if (s && s.wardrobe) { if (key === 'escape' || key === 'k') { closeWardrobe(rt); return true; } return true; }
    if (s && (s.shop || s.storyEl)) { if (key === 'escape') { if (s.shop) { s.shop.remove(); s.shop = null; } if (s.storyEl) { s.storyEl.remove(); s.storyEl = null; } return true; } return true; }
    if (rt.kit.modal) return false;
    if (key === 'k') { wardrobe(rt); return true; }
    if (key === 'j') { storyMenu(rt); return true; }
    if (key === 'y') { const s2 = S11(rt); s2.timerOn = !s2.timerOn; store.set('timer', s2.timerOn); return true; }
    return false;
  });
  K.hook('post', (rt, dt) => {
    const s = rt.x12; if (!rt.c12 || !rt.c12.me) return; const s2 = S11(rt);
    try {
      if (s2.worldStart === undefined) s2.worldStart = rt.time;
      if (!s2.pickInit && rt.w12 && rt.w12.w) { s2.pickInit = true; spawnPickups(rt, s2); }
      powersTick(rt, dt, ppos(rt)); timerTick(rt);
      if (s2.cutTick) s2.cutTick(dt);
      if (s2.wardrobe && rt.c12.ch) { s2.wcam += dt; const THREE = T(), ch = rt.c12.ch, f = ch.torso.position.clone(), yaw = ch.st ? ch.st.yaw : 0, a = yaw + 0.5 + Math.sin(s2.wcam * 0.4) * 0.3, cp = f.clone().add(V3(Math.sin(a) * 3.6, 0.9, Math.cos(a) * 3.6)); rt.c12.cut = { pose: { pos: cp, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cp, f.clone().add(V3(-Math.cos(a) * 0.9, 0.3, Math.sin(a) * 0.9)), V3(0, 1, 0))), fov: 50, key: 'x12ward', blend: 0.5, blendBack: 0.5 } }; }
    } catch (e) { console.error(e); }
    void s;
  });
  function spawnPickups(rt, s) {
    const THREE = T(), ids = Object.keys(POWERS), R = K10.rng ? K10.rng(4242) : Math.random, places = (K8.PLACES || []).slice(1);
    const spots = places.map(p => [p.x + (R() - 0.5) * 16, p.z + (R() - 0.5) * 16]);
    for (let i = 0; i < 30; i++) spots.push([(R() - 0.5) * 1500, (R() - 0.5) * 1500]);
    spots.forEach(([x, z], i) => { const y = K10.groundAt ? K10.groundAt(x, z) : gh(x, z); if (y < -0.2 && x < 1200) return; const id = ids[i % ids.length], m = new THREE.Group(); const icon = K10.signTex ? null : null; void icon; K9.part(m, 's', '#ffffff', [0, 0, 0], 0.55, null, 'glass'); K9.part(m, 'ring', '#ffd166', [0, 0, 0], 0.62, [Math.PI / 2, 0, 0], 'glow'); const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.font = '96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(POWERS[id].icon, 64, 70); const tx = new THREE.CanvasTexture(cv); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx })); sp.scale.set(0.8, 0.8, 1); m.add(sp); m.position.set(x, y + 1.4, z); rt.scene.add(m); s.pickups.push({ id, x, z, y, m, back: 0 }); });
  }
  K.hook('dispose', rt => { const s = rt.x12; if (!s) return; for (const el of [s.wardrobe, s.shop, s.storyEl, s.timerEl]) if (el) el.remove(); if (rt.kit && rt.kit.ui) rt.kit.ui.classList.remove('x12-bars'); rt.x12 = null; });
  K.command((rt, def) => {
    def('isleGivePowerUp', (ctx, t, a) => givePower(rt, String(a[0] || 'rocket')), { global: true });
    def('isleOpenWardrobe', () => wardrobe(rt), { global: true });
    def('isleStoryChapter', (ctx, t, a) => startChapter(rt, Math.max(0, (+a[0] || 1) - 1), true), { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit12x', fn: FizzKit12XModule });
FizzKit12XModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
