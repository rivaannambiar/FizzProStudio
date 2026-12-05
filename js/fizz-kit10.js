/*!
 * Fizz Studio — gameplay kit, part 10: Bubble World
 * A huge, silly, hand-designed world: downtown full of one-of-a-kind buildings and shops, suburbs of odd houses,
 * a funfair, docks, an airport, beaches and islands with a volcano, factories with machinery, sports fields, farms,
 * a desert with a space centre, forests, snowy mountains with a cable car, a park with a castle, and an underground.
 * Lively people with jobs and personalities, funny animals, traffic, trains, planes, boats, police, thieves,
 * rides, mega bombs, a minimap and a big map you can drop into.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit10Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, U = Fizz.Util;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit8 || {}, K9 = Fizz.Kit9 || {};
  const K10 = Fizz.Kit10 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const sfx = (rt, n, v, at) => K9.sfx ? K9.sfx(rt, n, v, at) : Fizz.Audio.play(n, v);
  const toast = (rt, t, s) => K9.toast ? K9.toast(rt, t, s) : null;
  const banner = (rt, t, s) => K9.banner ? K9.banner(rt, t, s) : null;
  const S10 = rt => rt.k10 || (rt.k10 = { ents: [], anims: [], frame: 0 });
  function hash(x, z, s) { let h = Math.imul((x | 0) * 374761393 + (z | 0) * 668265263 + (s | 0) * 2147483647, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); }
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  K10.rng = rng; K10.hash = hash;

  /* =====================================================================
   * THE MAP (fixed layout, so starters can place things; details vary with the seed)
   * ===================================================================== */
  const HALF = 900, SEA = -0.3, ES = 6;
  K10.HALF = HALF; K10.SEA = SEA;
  const ROADS = [];
  const grid = [-220, -165, -110, -55, 0, 55, 110, 165, 220];
  for (const v of grid) ROADS.push([v, -220, v, 220], [-220, v, 220, v]);
  ROADS.push(
    [-220, 0, -880, 0], [220, 0, 610, 0], [0, -220, 0, -860], [0, 220, 0, 860],
    [-460, -330, 600, -330], [-440, -470, 240, -470], [-440, -610, 240, -610],
    [-330, -220, -330, -660], [-220, -220, -220, -660], [-110, -220, -110, -660], [110, -220, 110, -660], [220, -220, 220, -660],
    [240, -460, 600, -460], [420, -660, 420, 330],
    [220, -120, 610, -120], [220, 120, 610, 120], [220, 300, 590, 300],
    [-460, 330, 600, 330], [-440, 600, 240, 600], [-440, 780, 240, 780], [-220, 330, -220, 860], [110, 330, 110, 860],
    [-460, -460, -460, 860], [-880, 500, -460, 500], [-700, 200, -700, 860], [-880, -200, -460, -200], [-700, -330, -700, 200],
    [-460, -330, -560, -420], [-560, -420, -610, -540], [-610, -540, -660, -625], [-660, -625, -700, -680],
    [-360, 0, -360, -112], [-220, -220, -460, -220], [-460, -330, -460, -220]
  );
  /** named places: the delivery addresses (the first one is HQ) */
  const PLACES = [
    { name: 'Bubble Post HQ', icon: '📮', x: 6, z: 18, area: 'Downtown' },
    { name: 'Worst Buy', icon: '📺', x: 82, z: -30, area: 'Downtown' }, { name: 'Totally Legit Deals', icon: '🕶️', x: -86, z: 30, area: 'Downtown' },
    { name: 'Burger Bonanza', icon: '🍔', x: 140, z: 82, area: 'Downtown' }, { name: 'Hole-y Donuts', icon: '🍩', x: -137, z: -82, area: 'Downtown' },
    { name: 'Leaning Tower of Pizza', icon: '🍕', x: 30, z: 137, area: 'Downtown' }, { name: 'Town Hall', icon: '🏛️', x: -30, z: -30, area: 'Downtown' },
    { name: 'The Very Long Skyscraper', icon: '🏙️', x: 137, z: -137, area: 'Downtown' }, { name: 'Wobble Hospital', icon: '🏥', x: -192, z: 137, area: 'Downtown' },
    { name: 'Bubbleplex Cinema', icon: '🎬', x: 192, z: 30, area: 'Downtown' }, { name: 'Museum of Odd Things', icon: '🦴', x: -30, z: 192, area: 'Downtown' },
    { name: 'Fire Station 9¾', icon: '🚒', x: -192, z: -30, area: 'Downtown' }, { name: 'Police HQ', icon: '🚓', x: 82, z: 192, area: 'Downtown' },
    { name: 'Lollipop School', icon: '🏫', x: -60, z: -398, area: 'Suburbs' }, { name: 'The Upside-Down House', icon: '🙃', x: 165, z: -540, area: 'Suburbs' },
    { name: 'Mushroom Manor', icon: '🍄', x: -270, z: -400, area: 'Suburbs' }, { name: 'Spooky Mansion', icon: '👻', x: -390, z: -640, area: 'Suburbs' },
    { name: '7 Jellybean Lane', icon: '🏠', x: 55, z: -480, area: 'Suburbs' }, { name: 'The Giant Boot', icon: '👢', x: -165, z: -620, area: 'Suburbs' },
    { name: 'Giggle Park Gates', icon: '🎡', x: 330, z: -345, area: 'Funfair' }, { name: 'Bumper Car Arena', icon: '🚗', x: 500, z: -400, area: 'Funfair' }, { name: 'Coaster Station', icon: '🎢', x: 360, z: -560, area: 'Funfair' },
    { name: 'Fishy Wharf', icon: '🐟', x: 520, z: -10, area: 'Harbour' }, { name: 'Container Mountain', icon: '🏗️', x: 330, z: -60, area: 'Harbour' }, { name: 'Cargo Ship Clumsy', icon: '🚢', x: 600, z: 60, area: 'Harbour' },
    { name: 'Wobble International Airport', icon: '✈️', x: 380, z: 320, area: 'Airport' }, { name: 'Control Tower', icon: '🗼', x: 300, z: 440, area: 'Airport' },
    { name: 'Sunburn Beach', icon: '🏖️', x: 620, z: 420, area: 'Beach' }, { name: 'Lifeguard Larry', icon: '🛟', x: 640, z: 610, area: 'Beach' },
    { name: 'Volcano Island Summit', icon: '🌋', x: 795, z: 545, area: 'Volcano' }, { name: 'Treasure Island', icon: '🏴‍☠️', x: 760, z: -420, area: 'Island' },
    { name: 'Gizmo Works Factory', icon: '⚙️', x: 60, z: 360, area: 'Industry' }, { name: 'Junk Mountain', icon: '♻️', x: 170, z: 440, area: 'Industry' }, { name: 'Mega Bomb Bunker', icon: '💣', x: -20, z: 452, area: 'Industry' },
    { name: 'Bounce Stadium', icon: '🏟️', x: -250, z: 410, area: 'Sports' }, { name: 'Wonky Golf Club', icon: '⛳', x: -400, z: 380, area: 'Sports' },
    { name: 'Moo Valley Farm', icon: '🐄', x: -120, z: 640, area: 'Farm' }, { name: 'Corn Maze', icon: '🌽', x: 40, z: 700, area: 'Farm' }, { name: 'Crop Circle', icon: '🛸', x: -330, z: 720, area: 'Farm' },
    { name: 'Dusty Gulch Saloon', icon: '🤠', x: -600, z: 420, area: 'Desert' }, { name: 'UFO Crash Site', icon: '👽', x: -800, z: 300, area: 'Desert' }, { name: 'Space Centre', icon: '🚀', x: -760, z: 760, area: 'Desert' }, { name: 'Nothing To See Here', icon: '🕳️', x: -560, z: 760, area: 'Desert' },
    { name: 'Giant Mushroom Grove', icon: '🍄', x: -620, z: 60, area: 'Forest' }, { name: 'Lumber Mill', icon: '🪵', x: -760, z: -120, area: 'Forest' }, { name: 'Bigfoot\'s Cabin', icon: '🦶', x: -830, z: 140, area: 'Forest' },
    { name: 'Snowcap Ski Lodge', icon: '⛷️', x: -560, z: -470, area: 'Mountains' }, { name: 'Peak Observatory', icon: '🔭', x: -700, z: -690, area: 'Mountains' }, { name: 'Yeti Cave', icon: '❄️', x: -820, z: -560, area: 'Mountains' },
    { name: 'Castle Crumble', icon: '🏰', x: -360, z: -120, area: 'Park' }, { name: 'Giant\'s Picnic', icon: '🥪', x: -300, z: 160, area: 'Park' }, { name: 'Mini Town', icon: '🏘️', x: -400, z: 40, area: 'Park' }, { name: 'Duck Lake', icon: '🦆', x: -310, z: 40, area: 'Park' }
  ];
  K10.PLACES = PLACES; K10.ROADS = ROADS;
  function distSeg(px, pz, r) { const [x1, z1, x2, z2] = r, dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; const t = clamp(((px - x1) * dx + (pz - z1) * dz) / l2, 0, 1); return [Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t)), x1 + dx * t, z1 + dz * t]; }
  function district(x, z) {
    if (x > 640) return 'sea';
    if (Math.abs(x) <= 235 && Math.abs(z) <= 235) return 'downtown';
    if (z < -235 && x >= 250) return 'funfair';
    if (z < -235 && z > -690 && x > -455 && x < 250) return 'suburbs';
    if (z >= -235 && z < 180 && x >= 235) return 'harbour';
    if (z >= 180 && x >= 560) return 'beach';
    if (z >= 180 && x >= 235) return 'airport';
    if (z > 235 && z < 480 && x > -60 && x < 235) return 'industry';
    if (z > 235 && z < 480 && x > -460 && x <= -60) return 'sports';
    if (z >= 480 && x > -460 && x < 235) return 'farm';
    if (x <= -460 && z > 200) return 'desert';
    if (x <= -420 && z <= -300) return 'mountains';
    if (x <= -460) return 'forest';
    if (x > -460 && x < -235 && z > -235 && z < 235) return 'park';
    return 'suburbs';
  }
  K10.district = district;
  /** the land before roads flatten it */
  function natural(x, z) {
    let h = 0;
    // snowy mountains in the north-west
    const mm = sstep(-400, -480, x) * sstep(-280, -360, z);
    if (mm > 0) { const peak = Math.max(0, 175 - Math.hypot(x + 700, z + 700) * 0.62), p2 = Math.max(0, 110 - Math.hypot(x + 830, z + 470) * 0.8), p3 = Math.max(0, 95 - Math.hypot(x + 560, z + 820) * 0.75); h += mm * (Math.max(peak, p2, p3) + vnoise(x * 0.02, z * 0.02, 4) * 14 + 4); }
    // forest hills
    const fm = sstep(-440, -500, x) * (1 - mm); h += fm * (vnoise(x * 0.012, z * 0.012, 3) * 22 + vnoise(x * 0.05, z * 0.05, 7) * 4);
    // desert mesas
    if (x < -470 && z > 210) { const m = vnoise(x * 0.012, z * 0.012, 9); h = Math.max(h * 0.4, m > 0.66 ? 26 : m > 0.55 ? 12 : 1 + vnoise(x * 0.05, z * 0.05, 2) * 2); }
    // rolling farmland
    if (z > 490 && x > -450 && x < 230) h += 2.5 + 2.5 * Math.sin(x * 0.02) * Math.sin(z * 0.025);
    // castle hill and the park's lake
    h += Math.max(0, 26 - Math.hypot(x + 360, z + 150) * 0.38) * (x > -470 && x < -230 ? 1 : 0);
    const dl = Math.hypot(x + 310, z - 40); if (dl < 52) h = Math.min(h, lerp(-3.5, 0, sstep(30, 52, dl)));
    // the sea, the beach and the islands
    h = lerp(h, -12, sstep(625, 690, x));
    if (z > 180 && x > 560) h = Math.min(h, lerp(0.8, -12, sstep(600, 700, x)));
    if (z > -240 && z < 180 && x > 600) h = Math.min(h, lerp(0.3, -12, sstep(612, 626, x)));
    const dv = Math.hypot(x - 795, z - 545); if (dv < 125) { const v = dv < 20 ? 78 + dv * 0.4 : lerp(86, -12, sstep(20, 125, dv)); h = Math.max(h, v); }
    const dt = Math.hypot(x - 760, z + 420); if (dt < 40) h = Math.max(h, lerp(5, -12, sstep(12, 40, dt)));
    const dr = Math.hypot(x - 720, z + 60); if (dr < 18) h = Math.max(h, lerp(4, -12, sstep(6, 18, dr)));
    // keep the busy middle flat
    const flat = (Math.abs(x) < 240 && Math.abs(z) < 240) || (z < -235 && z > -690 && x > -450 && x < 620) || (z > -240 && z < 480 && x > 230 && x < 610) || (z > 235 && z < 480 && x > -460 && x < 240);
    if (flat) h = Math.min(h, 0) + (district(x, z) === 'park' ? h * 0 : 0);
    return h;
  }
  const ROAD_W = 10;
  function preciseHeight(x, z) {
    let best = 1e9, bx = 0, bz = 0;
    for (const r of ROADS) { const d = distSeg(x, z, r); if (d[0] < best) { best = d[0]; bx = d[1]; bz = d[2]; } }
    const n = natural(x, z); if (best > 22) return n;
    const rh = Math.max(natural(bx, bz), 0.05);
    return lerp(rh, n, sstep(ROAD_W * 0.6, 22, best));
  }
  // a fast height lookup from the same grid the physics uses
  let HF = null, HN = 0;
  function heightAt(x, z) {
    if (!HF) return preciseHeight(x, z);
    const gx = (x + HALF) / ES, gz = (HALF - z) / ES, i = Math.floor(gx), j = Math.floor(gz);
    if (i < 0 || j < 0 || i >= HN - 1 || j >= HN - 1) return -12;
    const fx = gx - i, fz = gz - j, h00 = HF[i][j], h10 = HF[i + 1][j], h01 = HF[i][j + 1], h11 = HF[i + 1][j + 1];
    return fx + fz < 1 ? h00 + (h10 - h00) * fx + (h01 - h00) * fz : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }
  K10.heightAt = heightAt;
  const DCOL = { downtown: '#d6d0e2', suburbs: '#86cf63', funfair: '#ffc4dd', harbour: '#bdb7ad', airport: '#a8c98a', beach: '#f6df9c', industry: '#a9a59e', sports: '#5fd068', farm: '#9fcf5c', desert: '#f0c27b', forest: '#4f9e52', mountains: '#9aa7b0', park: '#78d06a', sea: '#e8d39a' };
  function groundColor(x, z, h) {
    const d = district(x, z);
    if (h < SEA - 0.15) return '#e8d39a';
    if (d === 'mountains') return h > 70 ? '#f6f8ff' : h > 40 ? '#dfe6ee' : h > 18 ? '#a4adb5' : '#5f9a55';
    if (d === 'desert') return h > 20 ? '#c8693e' : h > 8 ? '#d9824f' : '#f0c27b';
    if (d === 'farm') return ((Math.floor(x / 34) + Math.floor(z / 28)) & 1) ? (((Math.floor(x / 34) * 7 + Math.floor(z / 28)) % 3) ? '#c9d65a' : '#b88a54') : '#8fc95a';
    if (d === 'forest') return vnoise(x * 0.05, z * 0.05, 5) > 0.6 ? '#3d8a44' : '#4f9e52';
    if (d === 'beach' || (x > 600 && h < 1.2)) return '#f6df9c';
    if (Math.hypot(x - 795, z - 545) < 125) return h > 60 ? '#5a4a4a' : h > 20 ? '#6e6262' : '#8fc95a';
    if (d === 'funfair') return ((Math.floor(x / 8) + Math.floor(z / 8)) & 1) ? '#ffc4dd' : '#c9f1ee';
    return DCOL[d] || '#7cc65e';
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
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
      mesh.position.set(x, y, z); mesh.rotation.y = o.ry || 0; mesh.userData.k10s = 'sign'; rt.scene.add(mesh); st.made.push(mesh); return mesh;
    }
    // instanced bits (trees, lamps, benches, flowers…), also split into chunks
    const inst = new Map();
    function detail(type, x, z, s, ry, y) { const key = Math.floor((x + HALF) / CELL) + ',' + Math.floor((z + HALF) / CELL) + ',' + type; let l = inst.get(key); if (!l) { l = { type, list: [] }; inst.set(key, l); } l.list.push([x, y === undefined ? heightAt(x, z) : y, z, s || 1, ry || 0]); }
    function finish(DETAILS) {
      const mats = { plain: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), win: new THREE.MeshLambertMaterial({ vertexColors: true, map: winTex('office') }), apt: new THREE.MeshLambertMaterial({ vertexColors: true, map: winTex('apt') }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, map: winTex('glass'), roughness: 0.25, metalness: 0.2 }) };
      for (const c of cells.values()) {
        if (!c.p.length) continue; const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.u, 2)); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mats[c.kind] || mats.plain); m.castShadow = c.kind !== 'glow'; m.receiveShadow = true; m.userData.k10s = 'chunk'; rt.scene.add(m); st.made.push(m);
      }
      cells.clear();
      const m4b = new THREE.Matrix4(), qb = new THREE.Quaternion(), vb = new THREE.Vector3(), sb = new THREE.Vector3();
      for (const l of inst.values()) { const d = DETAILS[l.type]; if (!d) continue; for (const pt of d) { const im = new THREE.InstancedMesh(pt.geo, pt.mat, l.list.length); l.list.forEach(([x, y, z, s, ry], i) => { qb.setFromEuler(new THREE.Euler(pt.rx || 0, ry, 0)); vb.set(x + (pt.x || 0) * s, y + pt.y * s, z + (pt.z || 0) * s); sb.set((pt.sx || 1) * s, (pt.sy || 1) * s, (pt.sz || 1) * s); m4b.compose(vb, qb, sb); im.setMatrixAt(i, m4b); }); im.castShadow = pt.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.k10s = 'detail'; im.userData.k10t = l.type; rt.scene.add(im); st.made.push(im); } }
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

  /* ---------------- the ground, roads and water ---------------- */
  function buildGround(rt, st, B) {
    const THREE = T(), CANNON = C(), N = HALF * 2 / ES + 1, data = [];
    for (let i = 0; i < N; i++) { const row = []; for (let j = 0; j < N; j++) row.push(preciseHeight(-HALF + i * ES, HALF - j * ES)); data.push(row); }
    HF = data; HN = N;
    const hb = new CANNON.Body({ mass: 0 }); hb.addShape(new CANNON.Heightfield(data, { elementSize: ES })); hb.position.set(-HALF, 0, HALF); hb.quaternion.setFromEuler(-Math.PI / 2, 0, 0); hb.collisionFilterGroup = WORLD_G; rt.world.addBody(hb); st.bodies.push(hb);
    // render the land in chunks so the far side of the map isn't drawn when you can't see it
    const CH = 30, cc = new THREE.Color();
    for (let ci = 0; ci < N - 1; ci += CH) for (let cj = 0; cj < N - 1; cj += CH) {
      const pos = [], cols = [];
      for (let i = ci; i < Math.min(ci + CH, N - 1); i++) for (let j = cj; j < Math.min(cj + CH, N - 1); j++) {
        const x0 = -HALF + i * ES, z0 = HALF - j * ES, x1 = x0 + ES, z1 = z0 - ES;
        const tri = (a, b, c2) => { const cx = (a[0] + b[0] + c2[0]) / 3, cz = (a[2] + b[2] + c2[2]) / 3, ch = (a[1] + b[1] + c2[1]) / 3; cc.set(groundColor(cx, cz, ch)); cc.offsetHSL(0, 0, (hash(Math.round(cx), Math.round(cz), 5) - 0.5) * 0.05); for (const p of [a, b, c2]) { pos.push(p[0], p[1], p[2]); cols.push(cc.r, cc.g, cc.b); } };
        const A = [x0, data[i][j], z0], Bp = [x1, data[i + 1][j], z0], Cp = [x0, data[i][j + 1], z1], D = [x1, data[i + 1][j + 1], z1];
        tri(A, Bp, Cp); tri(Bp, D, Cp);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.receiveShadow = true; m.userData.k10s = 'ground'; rt.scene.add(m); st.made.push(m);
    }
    // the sea and lakes (a plane that follows you)
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1), new THREE.MeshPhongMaterial({ color: '#2fa8e0', transparent: true, opacity: 0.84, shininess: 100 })); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA - 0.02; rt.scene.add(sea); st.made.push(sea); st.sea = sea;
    // roads with lines, zebra crossings near the school
    const cross = []; for (let a = 0; a < ROADS.length; a++) for (let b = a + 1; b < ROADS.length; b++) { const A = ROADS[a], Bq = ROADS[b]; for (const p of [[A[0], A[1]], [A[2], A[3]]]) if (distSeg(p[0], p[1], Bq)[0] < 1) cross.push(p); for (const p of [[Bq[0], Bq[1]], [Bq[2], Bq[3]]]) if (distSeg(p[0], p[1], A)[0] < 1) cross.push(p); const av = A[0] === A[2], bv = Bq[0] === Bq[2]; if (av !== bv && A[1] !== A[3] | true) { const V2 = av ? A : Bq, Hh = av ? Bq : A; if (Hh[1] === Hh[3] && V2[0] >= Math.min(Hh[0], Hh[2]) - 0.1 && V2[0] <= Math.max(Hh[0], Hh[2]) + 0.1 && Hh[1] >= Math.min(V2[1], V2[3]) - 0.1 && Hh[1] <= Math.max(V2[1], V2[3]) + 0.1) cross.push([V2[0], Hh[1]]); } }
    st.cross = cross; K10.cross = cross;
    for (const r of ROADS) {
      const [x1, z1, x2, z2] = r, len = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / 4));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, ax = lerp(x1, x2, t0), az = lerp(z1, z2, t0), bx = lerp(x1, x2, t1), bz = lerp(z1, z2, t1), ha = preciseHeight(ax, az), hb2 = preciseHeight(bx, bz);
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, l = len / n, pitch = -Math.atan2(hb2 - ha, l), my = (ha + hb2) / 2;
        B.add('box', 'plain', '#4a4a58', mx, my + 0.05, mz, ROAD_W, 0.1, l + 0.8, [pitch, ry, 0]);
        const nearX = cross.some(p => Math.hypot(p[0] - mx, p[1] - mz) < 9);
        if (i % 2 === 0 && !nearX) B.add('box', 'glow', '#ffd84a', mx, my + 0.12, mz, 0.3, 0.03, l * 0.75, [pitch, ry, 0]);
        // pavements in town
        const dd = district(mx, mz); if ((dd === 'downtown' || dd === 'suburbs' || dd === 'funfair') && !nearX) for (const sd of [-1, 1]) { const px = mx + Math.cos(ry) * sd * (ROAD_W / 2 + 1.4), pz = mz - Math.sin(ry) * sd * (ROAD_W / 2 + 1.4); B.add('box', 'plain', '#cfc8dc', px, my + 0.12, pz, 2.8, 0.24, l + 0.8, [0, ry, 0]); }
      }
    }
    for (const [x, z] of cross) { const h = preciseHeight(x, z); B.add('box', 'plain', '#4a4a58', x, h + 0.06, z, ROAD_W + 0.4, 0.1, ROAD_W + 0.4); const dd = district(x, z); if (dd === 'downtown' || dd === 'suburbs') for (const [dx, dz, rr] of [[0, 7.5, 0], [0, -7.5, 0], [7.5, 0, Math.PI / 2], [-7.5, 0, Math.PI / 2]]) for (let k = -3; k <= 3; k++) { const ox = rr ? 0 : k * 1.3, oz = rr ? k * 1.3 : 0; B.add('box', 'glow', '#f5f6fa', x + dx + ox, h + 0.13, z + dz + oz, rr ? 3.2 : 0.7, 0.02, rr ? 0.7 : 3.2); } }
  }
  K10.buildGround = buildGround; K10.preciseHeight = preciseHeight; K10.distSeg = distSeg; K10.natural = natural;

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
   * LAYING OUT THE WORLD
   * ===================================================================== */
  const BC = [-192.5, -137.5, -82.5, -27.5, 27.5, 82.5, 137.5, 192.5];
  function setPlace(name, p) { const pl = PLACES.find(q => q.name === name); if (pl) { pl.x = +p.x.toFixed(1); pl.z = +p.z.toFixed(1); } }
  /** where the front door of a building is (for deliveries) */
  const front = (f, d) => f.world(0, 0, d / 2 + 4.5);
  function buildDowntown(rt, st, B) {
    const R = B.R;
    const special = { '4,4': ['hq', -Math.PI / 2, 'Bubble Post HQ'], '3,3': ['townhall', Math.PI / 2, 'Town Hall'], '3,4': ['plaza', 0, null], '6,1': ['verylong', 0, 'The Very Long Skyscraper'], '0,6': ['hospital', Math.PI / 2, 'Wobble Hospital'], '7,4': ['cinema', -Math.PI / 2, 'Bubbleplex Cinema'], '3,7': ['museum', 0, 'Museum of Odd Things'], '0,3': ['firestation', Math.PI / 2, 'Fire Station 9¾'], '5,7': ['police', 0, 'Police HQ'] };
    const shopLots = { '5,3:1': ['worstbuy', 'Worst Buy'], '2,4:0': ['sketchy', 'Totally Legit Deals'], '6,5:3': ['burger', 'Burger Bonanza'], '1,2:0': ['donut', 'Hole-y Donuts'], '4,6:1': ['pizza', 'Leaning Tower of Pizza'] };
    const others = Object.keys(SHOPS).filter(k => !['worstbuy', 'sketchy', 'burger', 'donut', 'pizza', 'cinema', 'museum'].includes(k));
    const shopPool = others.slice().sort(() => R() - 0.5);
    const towerTypes = Object.keys(TOWERS);
    for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 8; iz++) {
      const bx = BC[ix], bz = BC[iz], key = ix + ',' + iz, h0 = 0;
      B.add('box', 'plain', '#e0dbe9', bx, 0.12, bz, 39, 0.24, 39);
      const sp = special[key];
      if (sp) { const f = B.frame(bx, h0, bz, sp[1]); (SPECIAL[sp[0]] || SHOPS[sp[0]])(f, B, R, 34, 34); if (sp[2]) setPlace(sp[2], front(f, 34)); if (sp[0] === 'plaza') { st.pigeonSpots.push([bx, bz]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; B.detail('bench', bx + Math.cos(a) * 15, bz + Math.sin(a) * 15, 1, -a + Math.PI / 2); B.detail('tree', bx + Math.cos(a + 0.4) * 12, bz + Math.sin(a + 0.4) * 12, 1); } st.benches.push([bx + 15, bz, Math.PI / 2]); } if (sp[0] === 'hospital') st.heliPads.push(f.world(0, 20.4, 0)); continue; }
      for (let lot = 0; lot < 4; lot++) {
        const ox = lot % 2 ? 9.6 : -9.6, oz = lot < 2 ? -9.6 : 9.6, cx = bx + ox, cz = bz + oz, ry = oz > 0 ? 0 : Math.PI, f = B.frame(cx, h0, cz, ry);
        const shop = shopLots[key + ':' + lot];
        const centre = 1 - Math.min(1, Math.hypot(bx, bz) / 260);
        if (shop) { SHOPS[shop[0]](f, B, R, 17, 17); setPlace(shop[1], front(f, 17)); }
        else if (shopPool.length && R() < 0.22) SHOPS[shopPool.pop()](f, B, R, 17, 17);
        else { const t = pick(R, towerTypes), hgt = 12 + R() * 22 + centre * 46 * (R() < 0.5 ? 1 : 0.4); TOWERS[t](f, B, R, 15 + R() * 1.5, 15 + R() * 1.5, Math.round(hgt), pick(R, PASTEL)); if (R() < 0.5) shopFront(f, 15, 15, 0, B, null, R); }
      }
      // street furniture around the block
      for (const [dx, dz, ry] of [[-19, 0, Math.PI / 2], [19, 0, -Math.PI / 2], [0, -19, 0], [0, 19, Math.PI]]) {
        const px = bx + dx, pz = bz + dz, along = dx ? [0, 1] : [1, 0];
        for (let k = -1; k <= 1; k += 2) { B.detail('lamp', px + along[0] * k * 14 + Math.sign(dx) * 0.4, pz + along[1] * k * 14 + Math.sign(dz) * 0.4, 1, ry); }
        const r1 = R();
        if (r1 < 0.45) B.detail('tree', px + along[0] * 6, pz + along[1] * 6, 0.8);
        if (r1 > 0.3) B.detail('hydrant', px + along[0] * -8, pz + along[1] * -8, 1, ry);
        if (R() < 0.5) B.detail('bin', px + along[0] * 9, pz + along[1] * 9, 1, ry);
        if (R() < 0.35) { B.detail('bench', px + along[0] * -3, pz + along[1] * -3, 1, ry + Math.PI); st.benches.push([px + along[0] * -3, pz + along[1] * -3, ry + Math.PI]); }
        if (R() < 0.12) B.detail('phone', px + along[0] * 3, pz + along[1] * 3, 1, ry);
        if (R() < 0.12) B.detail('vending', px + along[0] * 11, pz + along[1] * 11, 1, ry);
      }
    }
    // subway entrance near HQ
    const se = B.frame(4.5, 0, -40, 0); se.box(0, 0.6, 0, 4, 1.2, 6, '#2d3436'); se.box(0, 1.6, -2.7, 4, 2, 0.4, '#2d3436'); se.sign(0, 3, -2.6, 4, 1, 'SUBWAY ↓', { bg: '#0984e3', fg: '#ffffff' }); st.portals.push({ at: se.world(0, 0, 1), to: 'down', name: 'Subway (downtown)' });
  }
  function buildSuburbs(rt, st, B) {
    const R = B.R, types = Object.keys(HOUSES).filter(k => k !== 'haunted');
    const spec = { '-270,-470,-1': 'mushroom', '165,-610,-1': 'upsidedown', '-165,-610,1': 'boot' };
    let last = '';
    for (const street of [-330, -470, -610]) for (let x = -432; x <= 232; x += 26) {
      if ([-330, -220, -110, 0, 110, 220].some(v => Math.abs(v - x) < 13)) continue;
      for (const side of [-1, 1]) {
        if (street === -330 && side === -1 && x > -120 && x < 10) continue;
        const z = street + side * 17, ry = side < 0 ? 0 : Math.PI, f = B.frame(x, 0, z, ry), key = x + ',' + street + ',' + side;
        let t = spec[Object.keys(spec).find(k => { const [kx, kz, ks] = k.split(',').map(Number); return Math.abs(kx - x) < 14 && kz === street && ks === side; })] || null;
        if (!t) { do t = pick(R, types); while (t === last); } last = t;
        HOUSES[t](f, R, pick(R, PASTEL)); yard(B, f, R, x, z);
        if (t === 'mushroom') setPlace('Mushroom Manor', front(f, 12)); if (t === 'upsidedown') setPlace('The Upside-Down House', front(f, 12)); if (t === 'boot') setPlace('The Giant Boot', front(f, 12));
        if (Math.abs(x - 55) < 14 && street === -470 && side === -1) setPlace('7 Jellybean Lane', front(f, 12));
        B.detail('tree', x + 9, z - side * 2, 0.9); if (R() < 0.5) B.detail('bush', x - 7, z + side * 6, 1);
        if (R() < 0.12) st.parked.push([x - 6, street + side * 8.5, ry + Math.PI / 2]);
        void key;
      }
    }
    // school with a playground and a zebra crossing (a crossing guard works here)
    const f = B.frame(-55, 0, -400, 0); f.box(0, 5, 0, 40, 10, 20, '#ffeaa7', { kind: 'apt', col: true }); f.box(0, 10.5, 0, 41, 1, 21, '#e17055'); f.cyl(0, 13, 0, 2.5, 5, '#e17055'); f.cone(0, 17, 0, 3, 3, '#c0392b'); f.sign(0, 8, 10.1, 16, 2.2, 'LOLLIPOP SCHOOL', { bg: '#e84393', fg: '#ffffff' }); f.cyl(0, 13.5, 2.55, 1.4, 0.2, '#ffffff', { rot: [Math.PI / 2, 0, 0] });
    setPlace('Lollipop School', f.world(0, 0, 14));
    for (let i = 0; i < 4; i++) { const ff = B.frame(-85 + i * 8, 0, -372, 0); ff.wedge(0, 1.5, 0, 1.5, 3, 4, '#ff7675', { col: true }); ff.box(0, 1.5, -2.4, 1.6, 3, 0.8, '#74b9ff'); }
    st.crossing = { x: -60, z: -330, school: true };
    // the spooky mansion at the end of the street
    const hf = B.frame(-392, 0, -646, 0); HOUSES.haunted(hf, R); setPlace('Spooky Mansion', front(hf, 10)); for (let i = 0; i < 6; i++) { hf.box(-6 + i * 2.4, 0.6, 9, 0.2, 1.2 + (i % 2) * 0.6, 0.2, '#2d3436'); } st.ghostSpots.push(hf.world(-4, 6, 5));
  }
  function buildFunfair(rt, st, B) {
    const R = B.R;
    const g = B.frame(330, 0, -342, 0); for (const x of [-9, 9]) { g.cyl(x, 6, 0, 1.4, 12, '#ff5a8a', { seg: 16 }); g.sph(x, 12.8, 0, 2, 2, 2, '#ffd166', { kind: 'shiny' }); } g.box(0, 11, 0, 20, 2.4, 1, '#a29bfe'); g.sign(0, 11, 0.55, 18, 2, 'GIGGLE PARK', { bg: '#a29bfe', fg: '#ffffff' }); setPlace('Giggle Park Gates', g.world(0, 0, 4));
    st.rides.push({ type: 'ferris', x: 530, z: -560, r: 22 });
    st.rides.push({ type: 'coaster', x: 410, z: -600 });
    st.rides.push({ type: 'carousel', x: 300, z: -520 });
    st.bumper = { x: 500, z: -400, w: 44, d: 30 }; const bf = B.frame(500, 0, -400, 0); bf.box(0, 0.1, 0, 44, 0.2, 30, '#636e72'); for (const [x, z, w, d] of [[0, -15, 44, 1], [0, 15, 44, 1], [-22, 0, 1, 30], [22, 0, 1, 30]]) bf.box(x, 0.6, z, w, 1.2, d, '#ffd166', { col: true }); for (let i = 0; i < 10; i++) bf.cyl(-20 + i * 4.4, 4, -15.5, 0.2, 8, '#dfe6e9'); bf.box(0, 8, 0, 46, 0.5, 32, '#ff5a8a'); bf.sign(0, 9.4, 16.1, 20, 2, 'BUMPER CARS', { bg: '#ff5a8a', fg: '#ffffff' }); setPlace('Bumper Car Arena', bf.world(0, 0, 19));
    // bouncy castle, circus tent, high striker, slide, stalls
    const bc = B.frame(330, 0, -615, 0); bc.box(0, 0.8, 0, 14, 1.6, 14, '#ff7675'); for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { bc.cyl(x, 3.5, z, 1.4, 7, '#ffd166'); bc.cone(x, 7.8, z, 1.6, 1.6, '#74b9ff'); } for (let i = 0; i < 7; i++) bc.box(-6 + i * 2, 4, -7, 1.6, 4.4, 0.8, i % 2 ? '#74b9ff' : '#ffd166'); st.trampolines.push({ at: bc.world(0, 1.6, 0), r: 6.5 });
    const ct = B.frame(450, 0, -620, 0); ct.cyl(0, 3, 0, 14, 6, '#ff3b3b', { seg: 16, col: true }); ct.cone(0, 9.5, 0, 15, 7, '#ffffff'); for (let i = 0; i < 16; i++) ct.box(Math.sin(i / 16 * Math.PI * 2) * 14.05, 3, Math.cos(i / 16 * Math.PI * 2) * 14.05, 1.2, 6, 0.1, i % 2 ? '#ffffff' : '#ff3b3b', { rot: [0, i / 16 * Math.PI * 2, 0] }); ct.cyl(0, 14, 0, 0.15, 3, '#555'); ct.box(0.8, 15, 0, 1.4, 0.8, 0.05, '#ffd166');
    const hs = B.frame(380, 0, -425, 0); hs.box(0, 6, 0, 1, 12, 0.6, '#dfe6e9'); hs.sph(0, 12.4, 0, 1.2, 1.2, 0.5, '#ffd32a', { kind: 'glow' }); for (let i = 0; i < 10; i++) hs.box(0, 1 + i * 1.1, 0.35, 0.8, 0.9, 0.05, ['#2ecc71', '#2ecc71', '#f1c40f', '#f1c40f', '#e67e22', '#e67e22', '#e74c3c', '#e74c3c', '#9b59b6', '#9b59b6'][i]); hs.box(0, 0.3, 1.2, 1.6, 0.6, 1.6, '#e74c3c'); st.striker = hs.world(0, 0, 2.5);
    const sl = B.frame(585, 0, -300, -Math.PI / 2); sl.box(0, 6, -10, 4, 12, 4, '#74b9ff', { col: true }); sl.wedge(0, 6, 4, 4, 12, 24, '#ffd166', { col: true, rot: [0, Math.PI, 0] }); sl.sign(0, 13, -8, 6, 1.4, 'MEGA SLIDE', { bg: '#74b9ff', fg: '#ffffff' });
    for (let i = 0; i < 6; i++) { const s2 = B.frame(270 + i * 14, 0, -400, 0); s2.box(0, 1, 0, 6, 2, 3, pick(R, PASTEL)); s2.box(0, 3.2, 0, 7, 0.3, 4, pick(R, ['#ff5a8a', '#74b9ff', '#ffd166'])); s2.sign(0, 4.2, 0, 6, 1, pick(R, ['CANDY FLOSS', 'HOT DOGS', 'DUCK FISHING', 'RING TOSS', 'FRIED PICKLES', 'LEMONADE']), { bg: '#ffffff', fg: '#e84393' }); }
    // a pier into the sea, with lights
    const pr = B.frame(660, 0, -560, -Math.PI / 2); pr.box(0, 0.6, 0, 8, 0.6, 80, '#c8a27a', { col: true }); for (let i = 0; i < 9; i++) { pr.cyl(-3.6, 0.5, -36 + i * 9, 0.4, 14, '#8d5524'); pr.cyl(3.6, 0.5, -36 + i * 9, 0.4, 14, '#8d5524'); pr.sph(3.8, 3, -36 + i * 9, 0.4, 0.4, 0.4, pick(R, ['#ffd166', '#ff5a8a', '#74b9ff']), { kind: 'glow' }); }
    for (let i = 0; i < 40; i++) B.detail('flower', 260 + R() * 330, -680 + R() * 430, 1);
  }
  function buildHarbour(rt, st, B) {
    const R = B.R;
    for (let i = 0; i < 120; i++) { const x = 250 + (i % 12) * 7, z = -210 + Math.floor(i / 12) * 9; if (Math.abs(z + 120) < 8 || Math.abs(z) < 8) continue; const lv = R() < 0.4 ? 1 : 0, c = pick(R, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e67e22', '#9b59b6', '#1abc9c']); const f = B.frame(x, 0, z, 0); f.box(0, 1.35 + lv * 2.7, 0, 6.2, 2.7, 2.7, c, { col: true }); f.box(3.12, 1.35 + lv * 2.7, 0, 0.06, 2.3, 2.3, '#ffffff'); if (lv) f.box(0, 1.35, 0, 6.2, 2.7, 2.7, pick(R, ['#e74c3c', '#3498db', '#f1c40f']), { col: true }); }
    setPlace('Container Mountain', { x: 330, z: -48 });
    st.cranes = []; for (const z of [-180, -60, 60, 150]) { const f = B.frame(600, 0, z, 0); for (const [x, zz] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) f.box(x, 12, zz, 1, 24, 1, '#f39c12', { col: true }); f.box(0, 24, 0, 30, 1.6, 12, '#f39c12'); st.cranes.push({ x: 600, z, y: 24 }); }
    // warehouses, the fish market with a giant fish
    for (let i = 0; i < 4; i++) { const f = B.frame(470, 0, -200 + i * 28, Math.PI / 2); f.box(0, 5, 0, 22, 10, 18, pick(R, ['#a4b0be', '#dfe6e9', '#b2bec3']), { col: true }); f.sign(0, 7, 9.05, 8, 3, String(i + 1), { bg: '#2d3436', fg: '#ffffff' }); f.box(0, 3, 9.05, 10, 6, 0.1, '#636e72'); }
    const fm = B.frame(520, 0, 20, -Math.PI / 2); fm.box(0, 3.5, 0, 20, 7, 14, '#00cec9', { col: true }); fm.sph(0, 10, 0, 16, 5, 5, '#ff9f43', { kind: 'shiny' }); fm.cone(-10, 10, 0, 3, 5, '#ff9f43', { rot: [0, 0, Math.PI / 2] }); fm.sph(6, 11, 2.3, 1, 1, 0.4, '#ffffff'); fm.sph(6.2, 11, 2.5, 0.5, 0.5, 0.3, '#111'); fm.sign(0, 5, 7.05, 14, 2, 'FISHY WHARF MARKET', { bg: '#0984e3', fg: '#ffffff' }); setPlace('Fishy Wharf', fm.world(0, 0, 11));
    // the cargo ship Clumsy (walk on its deck)
    const sh = B.frame(668, 0, 60, 0); sh.box(0, -1, 0, 18, 8, 90, '#c0392b', { col: true }); sh.box(0, 3.2, 0, 18, 0.4, 90, '#7f8c8d', { col: true }); sh.box(0, 8, -38, 16, 10, 10, '#ffffff', { kind: 'win', col: true }); sh.box(0, 13.5, -38, 10, 1, 8, '#2d3436'); sh.cyl(4, 16, -40, 1.4, 6, '#e67e22'); for (let i = 0; i < 18; i++) { const zz = -25 + (i % 6) * 11, x2 = Math.floor(i / 6) * 5.8 - 5.8; sh.box(x2, 4.8, zz, 5.6, 2.7, 10, pick(R, ['#3498db', '#2ecc71', '#f1c40f', '#9b59b6']), { col: true }); } sh.sign(9.05, 0.5, 20, 30, 3, 'CLUMSY', { bg: '#c0392b', fg: '#ffffff', ry: Math.PI / 2, border: false }); setPlace('Cargo Ship Clumsy', { x: 630, z: 60 });
    // lighthouse
    const lh = B.frame(628, 0, -228, 0); for (let i = 0; i < 6; i++) lh.cyl(0, 2.5 + i * 5, 0, 3.4 - i * 0.35, 5, i % 2 ? '#ffffff' : '#e74c3c', { seg: 16, col: i === 0 }); lh.collide(0, 15, 0, 5, 30, 5); lh.cyl(0, 31.5, 0, 1.8, 3, '#ffe066', { kind: 'glow' }); lh.cone(0, 34, 0, 2.4, 2.4, '#2d3436'); st.lighthouses.push(lh.world(0, 31.5, 0));
    for (let i = 0; i < 30; i++) B.detail('bollard', 612, -220 + i * 13, 1);
    st.portals.push({ at: new (T().Vector3)(300, 0, -20), to: 'down', name: 'Subway (docks)' }); const p2 = B.frame(300, 0, -20, 0); p2.box(0, 0.6, 0, 4, 1.2, 6, '#2d3436'); p2.sign(0, 2.4, -2.6, 4, 1, 'SUBWAY ↓', { bg: '#0984e3', fg: '#ffffff' });
  }
  function plane(f, x, y, z, s, col, ry) { const P = (k, ...a) => f[k](...a); P('cyl', x, y, z, 1.8 * s, 22 * s, col, { rot: [Math.PI / 2, ry || 0, 0], seg: 16 }); P('sph', x, y, z + 11 * s, 3.6 * s, 3.6 * s, 4 * s, col); P('box', x, y, z - 1 * s, 26 * s, 0.4 * s, 5 * s, col); P('box', x, y + 2.6 * s, z - 10 * s, 0.4 * s, 5 * s, 3 * s, col); P('box', x, y + 0.4 * s, z - 10 * s, 9 * s, 0.3 * s, 2.4 * s, col); for (const sx of [-6, 6]) P('cyl', x + sx * s, y - 1.2 * s, z, 1 * s, 3 * s, '#636e72', { rot: [Math.PI / 2, 0, 0] }); P('box', x, y + 0.8 * s, z + 13 * s, 2.4 * s, 0.8 * s, 0.1 * s, '#9fd3ff'); }
  K10.planeShape = plane;
  function buildAirport(rt, st, B) {
    const R = B.R, f = B.frame(0, 0, 0, 0);
    for (const [x, z0, z1, w] of [[470, 360, 850, 34], [330, 520, 850, 26]]) { B.add('box', 'plain', '#3d3d48', x, 0.1, (z0 + z1) / 2, w, 0.1, z1 - z0); for (let z = z0 + 10; z < z1 - 10; z += 22) B.add('box', 'glow', '#ffffff', x, 0.18, z, 1, 0.03, 11); for (let i = 0; i < 6; i++) { B.add('box', 'glow', '#ffffff', x - w / 2 + 3 + i * 1.8, 0.18, z0 + 8, 1, 0.03, 12); } }
    B.add('box', 'plain', '#4a4a58', 400, 0.09, 600, 140, 0.1, 22);
    const tm = B.frame(300, 0, 245, 0); tm.box(0, 7, 0, 90, 14, 26, '#9fd3ff', { kind: 'glass', col: true }); tm.hemi(0, 14, 0, 92, 10, 28, '#dfe6e9'); tm.sign(0, 11, 13.1, 40, 3, 'WOBBLE INTERNATIONAL AIRPORT', { bg: '#2d3436', fg: '#ffffff' }); setPlace('Wobble International Airport', tm.world(0, 0, 17));
    const ct = B.frame(300, 0, 440, 0); ct.cyl(0, 15, 0, 2.6, 30, '#dfe6e9', { seg: 16, col: true }); ct.cyl(0, 32, 0, 6, 5, '#9fd3ff', { seg: 16, kind: 'glass' }); ct.cyl(0, 35, 0, 6.6, 1, '#2d3436', { seg: 16 }); ct.cyl(0, 37, 0, 0.2, 4, '#dfe6e9'); ct.sph(0, 39, 0, 0.6, 0.6, 0.6, '#e74c3c', { kind: 'glow' }); setPlace('Control Tower', ct.world(0, 0, 8));
    for (let i = 0; i < 3; i++) { const h = B.frame(380 + i * 50, 0, 640, Math.PI); h.hemi(0, 0, 0, 40, 26, 36, '#b2bec3', { kind: 'shiny' }); h.collide(0, 5, -16, 40, 10, 2); h.collide(-19, 5, 0, 2, 10, 36); h.collide(19, 5, 0, 2, 10, 36); plane(h, 0, 3, 0, 0.55, pick(R, ['#ffffff', '#ff5a8a', '#74b9ff'])); }
    for (let i = 0; i < 3; i++) plane(f, 360 + i * 46, 3, 285, 0.6, pick(R, ['#ffffff', '#ffd166', '#a29bfe']));
    const ws = B.frame(500, 0, 380, 0); ws.cyl(0, 3, 0, 0.12, 6, '#dfe6e9'); ws.cone(0.2, 5.6, 1.5, 0.6, 3, '#ff7a1a', { rot: [Math.PI / 2, 0, 0] });
    st.runway = { x: 470, z0: 380, z1: 840 };
  }
  function buildBeach(rt, st, B) {
    const R = B.R;
    for (let i = 0; i < 70; i++) { const z = 190 + R() * 670, x = 570 + R() * 55; if (heightAt(x, z) < 0.1) continue; B.detail('palm', x, z, 0.9 + R() * 0.4, R() * 6); }
    for (let i = 0; i < 26; i++) { const z = 200 + i * 25 + R() * 8, x = 600 + R() * 22, f = B.frame(x, heightAt(x, z), z, R() * 6); const c = pick(R, ['#ff5a8a', '#ffd166', '#74b9ff', '#55efc4', '#a29bfe']); f.cyl(0, 1.5, 0, 0.06, 3, '#ffffff'); f.cone(0, 3, 0, 2, 0.8, c); f.box(1.6, 0.08, 0, 1, 0.05, 2, pick(R, ['#ff7675', '#74b9ff', '#ffeaa7'])); }
    for (const z of [420, 610, 790]) { const f = B.frame(625, heightAt(625, z), z, -Math.PI / 2); for (const [x, zz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(x, 2, zz, 0.2, 4, 0.2, '#ffffff'); f.box(0, 4.2, 0, 2.6, 0.2, 2.6, '#ffffff', { col: true }); f.box(0, 5.4, 0, 2.6, 2.4, 2.6, '#e74c3c'); f.wedge(0, 7, 0, 3, 1, 3, '#ffffff'); if (z === 610) setPlace('Lifeguard Larry', f.world(0, 0, 4)); }
    for (let i = 0; i < 8; i++) { const f = B.frame(578, heightAt(578, 250 + i * 9), 250 + i * 9, -Math.PI / 2); f.box(0, 1.6, 0, 3.6, 3.2, 3.2, pick(R, ['#ff7675', '#74b9ff', '#ffeaa7', '#55efc4', '#fd79a8']), { col: true }); f.wedge(0, 3.8, 0, 4, 1.2, 3.6, '#ffffff'); }
    const vb = B.frame(605, heightAt(605, 500), 500, 0); for (const x of [-4, 4]) vb.cyl(x, 1.5, 0, 0.08, 3, '#ffffff'); vb.box(0, 2.4, 0, 8, 0.9, 0.05, '#ffffff'); st.balls.push([605, 500, 'volley']); setPlace('Sunburn Beach', { x: 590, z: 430 });
    for (let i = 0; i < 6; i++) { const x = 595 + R() * 25, z = 300 + R() * 500, f = B.frame(x, heightAt(x, z), z, R() * 6); f.cyl(0, 0.6, 0, 1, 1.2, '#f6d365', { seg: 6 }); for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) { f.cyl(dx, 1.5, dz, 0.35, 1, '#f6d365', { seg: 6 }); f.cone(dx, 2.3, dz, 0.4, 0.5, '#f6d365', { seg: 6 }); } f.cyl(0, 2, 0, 0.6, 1.6, '#f6d365', { seg: 6 }); f.cone(0, 3.2, 0, 0.7, 0.8, '#f6d365'); }
    // the giant rubber duck at sea
    const dk = B.frame(700, SEA, 160, -Math.PI / 2); dk.sph(0, 3, 0, 14, 9, 18, '#ffe066', { kind: 'shiny', col: true }); dk.sph(0, 10.5, 5, 9, 9, 9, '#ffe066', { kind: 'shiny', col: true }); dk.sph(0, 9.6, 10.5, 4, 1.8, 5, '#ff7f27', { kind: 'shiny' }); for (const x of [-2.6, 2.6]) { dk.sph(x, 12.5, 8.8, 1.5, 1.5, 1, '#ffffff'); dk.sph(x * 1.05, 12.5, 9.5, 0.7, 0.7, 0.5, '#111'); } dk.sph(0, 5, -9, 6, 6, 4, '#ffe066', { rot: [0.6, 0, 0] });
  }
  function buildIndustry(rt, st, B) {
    const R = B.R;
    const gw = B.frame(60, 0, 375, 0); gw.box(0, 8, 0, 80, 16, 50, '#a4b0be', { kind: 'win', tile: 6, col: true }); for (let i = 0; i < 8; i++) gw.wedge(-35 + i * 10, 18, 0, 10, 4, 50, '#7f8c8d', { rot: [0, Math.PI / 2, 0] }); for (const [x, z] of [[-30, -20], [-18, -20], [30, -22]]) { gw.cyl(x, 26, z, 2.2, 20, '#c0392b', { col: true }); gw.cyl(x, 35, z, 2.3, 2, '#ffffff'); st.smoke.push(gw.world(x, 37, z)); } gw.sign(0, 13, 25.1, 30, 3, 'GIZMO WORKS', { bg: '#2d3436', fg: '#ffd166' }); setPlace('Gizmo Works Factory', gw.world(0, 0, 30));
    for (let i = 0; i < 3; i++) gw.cyl(-38.5, 10, -10 + i * 10, 3.5, 0.6, '#7f8c8d', { rot: [0, 0, Math.PI / 2], seg: 6 });
    st.gears.push({ at: gw.world(-40.4, 10, -10), r: 3.5, axis: 'x' }, { at: gw.world(-40.4, 10, 0), r: 3.5, axis: 'x', rev: true }, { at: gw.world(-40.4, 10, 10), r: 3.5, axis: 'x' });
    st.conveyor = { a: gw.world(-20, 1, 32), b: gw.world(30, 1, 32), w: 3 }; B.add('box', 'plain', '#2d3436', (st.conveyor.a.x + st.conveyor.b.x) / 2, 0.6, st.conveyor.a.z, 52, 1.2, 3.2); B.collide((st.conveyor.a.x + st.conveyor.b.x) / 2, 0.6, st.conveyor.a.z, 52, 1.2, 3.2);
    st.crusher = gw.world(35, 0, 32); const cr = B.frame(st.crusher.x, 0, st.crusher.z, 0); for (const x of [-3, 3]) cr.box(x, 5, 0, 0.8, 10, 0.8, '#f39c12'); cr.box(0, 10, 0, 7, 1, 2, '#f39c12'); cr.sign(0, 11.2, 0, 5, 0.8, 'SQUASHER 3000', { bg: '#2d3436', fg: '#f39c12' });
    // junk mountain with a magnet crane
    for (let i = 0; i < 90; i++) { const a = R() * Math.PI * 2, r = R() * 22, h = Math.max(0, 14 - r * 0.6) * R(); B.add(R() < 0.5 ? 'box' : 'cyl', 'plain', pick(R, ['#7f8c8d', '#c0752a', '#636e72', '#a4b0be', '#e74c3c', '#2d3436']), 170 + Math.cos(a) * r, h + 1, 450 + Math.sin(a) * r, 2 + R() * 4, 1 + R() * 2.5, 2 + R() * 4, [R(), R() * 3, R()]); } B.collide(170, 4, 450, 30, 8, 30); setPlace('Junk Mountain', { x: 150, z: 420 });
    st.magnet = { x: 140, z: 470 }; const mg = B.frame(140, 0, 470, 0); mg.cyl(0, 8, 0, 1.2, 16, '#f1c40f', { col: true }); mg.box(0, 2, 0, 4, 4, 4, '#2d3436', { col: true });
    // the Mega Bomb Bunker
    const mb = B.frame(-20, 0, 455, 0); mb.box(0, 3, 0, 24, 6, 18, '#7f8c8d', { col: true }); for (let i = 0; i < 12; i++) mb.box(-11 + i * 2, 6.2, 9.05, 1, 0.4, 0.1, i % 2 ? '#111' : '#ffd32a'); mb.sign(0, 4.5, 9.1, 18, 2.4, 'MEGA BOMB BUNKER\nDO NOT LET DOGS IN', { bg: '#ffd32a', fg: '#111' }); for (let i = 0; i < 16; i++) { mb.box(-15 + i * 2, 1.2, 14, 0.15, 2.4, 0.15, '#636e72'); } mb.box(0, 2.3, 14, 32, 0.1, 0.1, '#636e72'); mb.box(0, 1.2, 14, 32, 0.1, 0.1, '#636e72');
    st.bombs.push({ x: -20, z: 474, y: 0, name: 'Mega Bomb Bunker' }); setPlace('Mega Bomb Bunker', { x: -20, z: 476 });
    st.portals.push({ at: new (T().Vector3)(110, 0, 345), to: 'down', name: 'Subway (factories)' }); const p3 = B.frame(110, 0, 345, 0); p3.box(0, 0.6, 0, 4, 1.2, 6, '#2d3436'); p3.sign(0, 2.4, -2.6, 4, 1, 'SUBWAY ↓', { bg: '#0984e3', fg: '#ffffff' });
    // the railway: a goods train shuttles along here
    st.rail = { z: 495, x0: -440, x1: 560 }; for (let x = -440; x <= 560; x += 2.5) B.add('box', 'plain', '#6d4c41', x, 0.15, 495, 0.6, 0.15, 4.4); B.add('box', 'plain', '#95a5a6', 60, 0.3, 493.6, 1000, 0.15, 0.2); B.add('box', 'plain', '#95a5a6', 60, 0.3, 496.4, 1000, 0.15, 0.2);
    for (let i = 0; i < 20; i++) B.detail('barrel', 200 + R() * 25, 300 + R() * 30, 1);
  }
  function buildSports(rt, st, B) {
    const R = B.R;
    const sx = -250, sz = 410; for (let tier = 0; tier < 6; tier++) { const r = 52 + tier * 3; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, x = sx + Math.cos(a) * r * 1.3, z = sz + Math.sin(a) * r * 0.8; B.add('box', 'plain', tier % 2 ? '#74b9ff' : '#dfe6e9', x, 1 + tier * 1.6, z, 9.6, 1.6, 3.2, [0, -a + Math.PI / 2, 0]); if (tier === 5) B.collide(x, 5, z, 9.6, 10, 3.2, -a + Math.PI / 2); } }
    B.add('box', 'plain', '#4cd137', sx, 0.05, sz, 110, 0.08, 64); for (let i = 0; i < 6; i++) B.add('box', 'plain', i % 2 ? '#44bd32' : '#4cd137', sx - 45 + i * 18, 0.07, sz, 18, 0.06, 64);
    for (const gx of [-52, 52]) { const g = B.frame(sx + gx, 0, sz, gx > 0 ? -Math.PI / 2 : Math.PI / 2); g.box(-6, 3, 0, 0.5, 6, 0.5, '#ffffff', { col: true }); g.box(6, 3, 0, 0.5, 6, 0.5, '#ffffff', { col: true }); g.box(0, 6, 0, 12.5, 0.5, 0.5, '#ffffff'); }
    st.goals = [{ x: sx - 52, z: sz, w: 12 }, { x: sx + 52, z: sz, w: 12 }]; st.balls.push([sx, sz, 'giant']); setPlace('Bounce Stadium', { x: sx, z: sz + 40 });
    const sb = B.frame(sx, 0, sz - 62, 0); sb.box(0, 10, 0, 30, 10, 1, '#2d3436'); st.scoreSign = sb.sign(0, 10, 0.55, 28, 8, 'HOME 0 : 0 AWAY', { bg: '#111', fg: '#ffd32a', glow: true });
    // golf
    for (const [x, z] of [[-400, 360], [-420, 430], [-360, 300], [-440, 290]]) { B.add('cyl16', 'plain', '#7bd389', x, 0.06, z, 26, 0.08, 20); B.add('cyl', 'plain', '#111', x, 0.11, z, 0.8, 0.05, 0.8); const f = B.frame(x, 0, z, 0); f.cyl(0, 2, 0, 0.05, 4, '#ffffff'); f.box(0.5, 3.6, 0, 1, 0.6, 0.05, '#e74c3c'); B.add('cyl16', 'plain', '#f6df9c', x + 14, 0.07, z + 6, 8, 0.08, 6); }
    setPlace('Wonky Golf Club', { x: -400, z: 345 });
    const ch = B.frame(-345, 0, 270, 0); ch.box(0, 3, 0, 16, 6, 10, '#ffffff', { col: true }); ch.wedge(0, 7, 0, 16.6, 2, 10.6, '#27ae60'); ch.wedge(0, 7, 0, 16.6, 2, 10.6, '#27ae60', { rot: [0, Math.PI, 0] }); ch.sign(0, 4.5, 5.05, 12, 1.4, 'WONKY GOLF CLUB', { bg: '#27ae60', fg: '#ffffff' });
    st.balls.push([-380, 340, 'golf']);
  }
  function buildFarm(rt, st, B) {
    const R = B.R;
    const fm = B.frame(-120, heightAt(-120, 660), 660, 0); fm.box(0, 7, 0, 26, 14, 20, '#c0392b', { col: true }); fm.wedge(0, 17, 0, 27, 6, 21, '#7f2a1e'); fm.wedge(0, 17, 0, 27, 6, 21, '#7f2a1e', { rot: [0, Math.PI, 0] }); fm.box(0, 4, 10.05, 10, 8, 0.1, '#ffffff'); fm.box(0, 4, 10.1, 9, 0.5, 0.05, '#ffffff', { rot: [0, 0, 0.7] }); fm.box(0, 4, 10.1, 9, 0.5, 0.05, '#ffffff', { rot: [0, 0, -0.7] }); setPlace('Moo Valley Farm', fm.world(0, 0, 16));
    for (const x of [18, 25]) { fm.cyl(x, 9, -2, 3.2, 18, '#dfe6e9', { col: true, seg: 16 }); fm.hemi(x, 18, -2, 6.6, 4, 6.6, '#95a5a6'); }
    const fh = B.frame(-160, heightAt(-160, 640), 640, Math.PI / 2); HOUSES.cottage(fh, R, '#ffeaa7');
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; B.add('box', 'plain', '#8d5524', -110 + Math.cos(a) * 40, heightAt(-110 + Math.cos(a) * 40, 600 + Math.sin(a) * 30) + 0.7, 600 + Math.sin(a) * 30, 9.5, 0.2, 0.2, [0, -a + Math.PI / 2, 0]); }
    st.pens.push({ x: -110, z: 600, rx: 38, rz: 28, kinds: ['cow', 'cow', 'cow', 'pig', 'pig', 'sheep', 'sheep', 'sheep', 'chicken', 'chicken', 'chicken', 'chicken'] });
    for (const [x, z] of [[20, 860], [-300, 560], [150, 560]]) { const y = heightAt(x, z), f = B.frame(x, y, z, 0); f.cyl(0, 9, 0, 1.5, 18, '#f5f6fa', { seg: 6, col: true }); st.windmills.push(f.world(0, 17, 1.8)); }
    for (let i = 0; i < 8; i++) { const x = -400 + R() * 600, z = 500 + R() * 360, f = B.frame(x, heightAt(x, z), z, R() * 6); f.cyl(0, 1.4, 0, 0.08, 2.8, '#8d5524'); f.box(0, 2.2, 0, 2.4, 0.1, 0.1, '#8d5524'); f.sph(0, 2.2, 0, 0.9, 1.1, 0.7, '#c8a27a'); f.sph(0, 3.2, 0, 0.6, 0.6, 0.6, '#f6d365'); f.cone(0, 3.8, 0, 0.8, 0.6, '#8d5524'); }
    // corn maze with a prize in the middle
    const cm = { x: 40, z: 700, n: 9, c: 6 }; const MR = rng(77), walls = new Set(), vis = new Set(); const stack = [[0, 0]]; vis.add('0,0');
    while (stack.length) { const [cx, cz] = stack[stack.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [cx + dx, cz + dz]).filter(([x, z]) => x >= 0 && z >= 0 && x < cm.n && z < cm.n && !vis.has(x + ',' + z)); if (!nb.length) { stack.pop(); continue; } const [nx, nz] = nb[Math.floor(MR() * nb.length)]; walls.add([cx, cz, nx, nz].join(',')); walls.add([nx, nz, cx, cz].join(',')); vis.add(nx + ',' + nz); stack.push([nx, nz]); }
    const ox = cm.x - cm.n * cm.c / 2, oz = cm.z - cm.n * cm.c / 2;
    for (let i = 0; i < cm.n; i++) for (let j = 0; j < cm.n; j++) { const x = ox + i * cm.c, z = oz + j * cm.c, y = heightAt(x, z); if (!walls.has([i, j, i + 1, j].join(',')) && !(i === cm.n - 1 && j === 0)) { B.add('box', 'plain', '#9acd32', x + cm.c, y + 1.6, z + cm.c / 2, 0.8, 3.2, cm.c); B.collide(x + cm.c, y + 1.6, z + cm.c / 2, 0.8, 3.2, cm.c); } if (!walls.has([i, j, i, j + 1].join(',')) && !(j === cm.n - 1 && i === 4)) { B.add('box', 'plain', '#8fc93a', x + cm.c / 2, y + 1.6, z + cm.c, cm.c, 3.2, 0.8); B.collide(x + cm.c / 2, y + 1.6, z + cm.c, cm.c, 3.2, 0.8); } }
    for (let i = 0; i < cm.n; i++) { B.add('box', 'plain', '#8fc93a', ox + i * cm.c + cm.c / 2, heightAt(ox, oz) + 1.6, oz, cm.c, 3.2, 0.8); B.collide(ox + i * cm.c + cm.c / 2, heightAt(ox, oz) + 1.6, oz, cm.c, 3.2, 0.8); B.add('box', 'plain', '#8fc93a', ox, heightAt(ox, oz) + 1.6, oz + i * cm.c + cm.c / 2, 0.8, 3.2, cm.c); B.collide(ox, heightAt(ox, oz) + 1.6, oz + i * cm.c + cm.c / 2, 0.8, 3.2, cm.c); }
    st.secrets.push({ name: 'Golden Corn', x: cm.x + cm.c / 2, z: cm.z + cm.c / 2, coins: 150, icon: '🌽' }); setPlace('Corn Maze', { x: cm.x, z: oz - 6 });
    // a crop circle that says HI, with a UFO above
    const cc = [[-6, 0], [-6, 2], [-6, 4], [-6, -2], [-6, -4], [-4, 0], [-2, 0], [-2, 2], [-2, 4], [-2, -2], [-2, -4], [3, 0], [3, 2], [3, 4], [3, -2], [3, -4]]; for (const [x, z] of cc) B.add('cyl16', 'plain', '#e1d48a', -330 + x * 3, heightAt(-330 + x * 3, 720 + z * 3) + 0.08, 720 + z * 3, 7, 0.06, 7);
    st.ufo = { x: -330, z: 720 };
    for (let i = 0; i < 400; i++) { const x = -440 + R() * 670, z = 495 + R() * 380; if (Math.hypot(x + 110, z - 600) < 45 || Math.abs(x - 40) < 32 && Math.abs(z - 700) < 32) continue; if (district(x, z) === 'farm' && ((Math.floor(x / 34) + Math.floor(z / 28)) & 1)) B.detail('crop', x, z, 0.8 + R() * 0.4, R() * 6); }
    for (let i = 0; i < 30; i++) st.hay.push([-300 + R() * 500, 520 + R() * 320]);
    for (let i = 0; i < 6; i++) { const x = -60 + i * 6, z = 760; B.add('ico', 'shiny', '#ff7f27', x, heightAt(x, z) + 1, z, 2, 1.6, 2); } B.add('ico', 'shiny', '#ff7f27', -20, heightAt(-20, 775) + 3, 775, 7, 6, 7); B.collide(-20, heightAt(-20, 775) + 3, 775, 5, 5, 5);
    setPlace('Crop Circle', { x: -330, z: 735 });
  }
  function buildDesert(rt, st, B) {
    const R = B.R;
    // cowboy town
    const names = ['SALOON', 'SHERIFF', 'GENERAL STORE', 'BANK (EMPTY)', 'HOTEL', 'BARBER'];
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) { if (i > 2 && side > 0) continue; const x = -640 + i * 18, z = 420 + side * 16, y = heightAt(x, z), f = B.frame(x, y, z, side < 0 ? 0 : Math.PI); f.box(0, 4, 0, 14, 8, 12, pick(R, ['#c8a27a', '#b88a54', '#a0652d', '#d6b38a']), { col: true }); f.box(0, 9, 6.05, 14, 2.4, 0.3, pick(R, ['#c8a27a', '#b88a54'])); f.sign(0, 8.7, 6.25, 10, 1.4, names[(i * 2 + (side > 0 ? 1 : 0)) % names.length], { bg: '#5a3818', fg: '#ffd166' }); f.box(0, 3.4, 7, 14, 0.2, 2, '#8d5524'); for (const x2 of [-6.5, 6.5]) f.box(x2, 1.7, 7.8, 0.2, 3.4, 0.2, '#8d5524'); if (i === 0 && side < 0) setPlace('Dusty Gulch Saloon', f.world(0, 0, 11)); }
    const wt = B.frame(-560, heightAt(-560, 395), 395, 0); for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) wt.box(x, 5, z, 0.3, 10, 0.3, '#8d5524'); wt.cyl(0, 12, 0, 3, 4, '#a0652d', { col: true }); wt.cone(0, 15, 0, 3.4, 2, '#5a3818'); wt.sign(0, 10, 3.05, 5, 1.4, 'WANTED:\nYOU', { bg: '#f5e6c8', fg: '#5a3818' });
    // UFO crash site
    const uf = B.frame(-800, heightAt(-800, 300), 300, 0.4); uf.sph(0, 2, 0, 22, 4, 22, '#b2bec3', { kind: 'shiny', rot: [0.3, 0, 0.2], col: true }); uf.sph(0, 4.5, 0, 8, 5, 8, '#55efc4', { kind: 'glass', rot: [0.3, 0, 0.2] }); for (let i = 0; i < 8; i++) uf.sph(Math.cos(i * 0.8) * 9.5, 2.2 + Math.sin(i * 0.8) * 2, Math.sin(i * 0.8) * 9.5, 0.7, 0.7, 0.7, '#ffe066', { kind: 'glow' }); uf.sign(14, 2, 10, 8, 2, 'ZONE 51½\nNO ALIENS HERE', { bg: '#2d3436', fg: '#55efc4', ry: -0.4 }); setPlace('UFO Crash Site', uf.world(0, 0, 18));
    // Space Centre with a real rocket
    const sc = B.frame(-760, heightAt(-760, 760), 760, 0); sc.cyl(0, 1, 0, 14, 2, '#7f8c8d', { seg: 16, col: true }); for (const [x, z] of [[-8, 0]]) { sc.box(x, 22, z, 3, 44, 3, '#e74c3c'); for (let y = 4; y < 44; y += 4) sc.box(x + 2, y, z, 1, 0.3, 3, '#c0392b'); } st.rocketPad = sc.world(0, 2, 0);
    const mc = B.frame(-720, heightAt(-720, 720), 720, 0.7); mc.box(0, 5, 0, 26, 10, 16, '#dfe6e9', { kind: 'win', col: true }); mc.sign(0, 8, 8.05, 20, 2, 'SPACE CENTRE (MOSTLY)', { bg: '#0984e3', fg: '#ffffff' }); st.radars.push(mc.world(8, 14, -3)); mc.cyl(8, 11, -3, 0.4, 4, '#dfe6e9'); setPlace('Space Centre', mc.world(0, 0, 13));
    // nothing to see here
    const nt = B.frame(-560, heightAt(-560, 760), 760, 0); nt.cyl(0, 0.1, 0, 16, 0.2, '#111', { seg: 16 }); nt.sign(0, 2.5, 18, 8, 2, 'NOTHING TO SEE HERE', { bg: '#ffd32a', fg: '#111' }); nt.cyl(0, 1.25, 18, 0.12, 2.5, '#8d5524'); setPlace('Nothing To See Here', nt.world(0, 0, 22));
    // nodding oil pumps
    for (let i = 0; i < 5; i++) { const x = -860 + i * 30, z = 560 + (i % 2) * 40; st.pumps.push(new (T().Vector3)(x, heightAt(x, z), z)); B.add('box', 'plain', '#2d3436', x, heightAt(x, z) + 2.5, z, 1.2, 5, 1.2); B.collide(x, heightAt(x, z) + 2.5, z, 1.2, 5, 1.2); }
    for (let i = 0; i < 260; i++) { const x = -890 + R() * 430, z = 210 + R() * 680; if (heightAt(x, z) > 6) continue; B.detail(R() < 0.75 ? 'cactus' : 'rock', x, z, 0.7 + R() * 0.8, R() * 6); }
    for (let i = 0; i < 6; i++) st.tumble.push([-850 + R() * 380, 250 + R() * 600]);
    const sk = B.frame(-680, heightAt(-680, 600), 600, 0.6); sk.sph(0, 1, 0, 3, 1.6, 2.4, '#f5f0e1'); for (const x of [-1, 1]) { sk.cone(x * 2.4, 1.6, 0, 0.4, 2.6, '#f5f0e1', { rot: [0, 0, x * 1.2] }); sk.sph(x * 0.7, 1.3, 1.1, 0.4, 0.5, 0.2, '#111'); }
  }
  function buildForest(rt, st, B) {
    const R = B.R;
    for (let i = 0; i < 1500; i++) { const x = -895 + R() * 440, z = -295 + R() * 495; if (ROADS.some(r => distSeg(x, z, r)[0] < 9)) continue; if (Math.hypot(x + 620, z - 60) < 36 || Math.hypot(x + 760, z + 120) < 26 || Math.hypot(x + 830, z - 140) < 18) continue; B.detail(R() < 0.8 ? 'pine' : 'tree', x, z, 0.8 + R() * 0.7, R() * 6); if (R() < 0.08) B.detail('mushroom', x + 2, z + 1, 0.6 + R()); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 10 + R() * 16, x = -620 + Math.cos(a) * r, z = 60 + Math.sin(a) * r, y = heightAt(x, z), s = 2 + R() * 3, f = B.frame(x, y, z, 0), c = pick(R, ['#e74c3c', '#a29bfe', '#ffd166', '#55efc4', '#fd79a8']); f.cyl(0, 2.5 * s, 0, 0.5 * s, 5 * s, '#f5f0e6', { seg: 16, col: true }); f.hemi(0, 5 * s, 0, 5 * s, 2.6 * s, 5 * s, c, { kind: 'shiny' }); for (let k = 0; k < 5; k++) f.sph(Math.cos(k * 1.3) * 1.5 * s, 5 * s + 1.8 * s, Math.sin(k * 1.3) * 1.5 * s, 0.6 * s, 0.25 * s, 0.6 * s, '#ffffff'); st.trampolines.push({ at: f.world(0, 6.3 * s, 0), r: 2.4 * s }); }
    setPlace('Giant Mushroom Grove', { x: -620, z: 92 });
    const lm = B.frame(-760, heightAt(-760, -120), -120, 0); lm.box(0, 4, 0, 24, 8, 14, '#8d5524', { col: true }); lm.wedge(0, 9.5, 0, 25, 3, 15, '#5a3818'); lm.wedge(0, 9.5, 0, 25, 3, 15, '#5a3818', { rot: [0, Math.PI, 0] }); lm.sign(0, 6, 7.05, 12, 1.6, 'LUMBER MILL', { bg: '#5a3818', fg: '#ffd166' }); for (let i = 0; i < 12; i++) lm.cyl(-10 + (i % 4) * 0.01, 0.7 + Math.floor(i / 4) * 1.3, 12 + (i % 4) * 1.4, 0.65, 10, '#a0652d', { rot: [0, 0, Math.PI / 2] }); st.saws.push(lm.world(14, 2, 0)); setPlace('Lumber Mill', lm.world(0, 0, 10));
    const bf = B.frame(-830, heightAt(-830, 140), 140, 0.3); HOUSES.cottage(bf, R, '#8d5524'); bf.sign(0, 3.4, 4.2, 5, 0.9, 'NOT BIGFOOT\'S HOUSE', { bg: '#5a3818', fg: '#ffffff' }); for (let i = 0; i < 6; i++) bf.box(-6 + i * 2.2, 0.03, 10 + i * 3, 0.9, 0.05, 2, '#3d2b1f'); setPlace('Bigfoot\'s Cabin', bf.world(0, 0, 9));
    const cf = B.frame(-600, heightAt(-600, -40), -40, 0); for (let i = 0; i < 6; i++) cf.cyl(Math.cos(i) * 0.6, 0.3, Math.sin(i) * 0.6, 0.2, 1.6, '#8d5524', { rot: [0, i, Math.PI / 2 - 0.3] }); st.fires.push(cf.world(0, 0.5, 0)); for (let i = 0; i < 4; i++) cf.cyl(Math.cos(i * 1.6) * 3.2, 0.4, Math.sin(i * 1.6) * 3.2, 0.5, 0.8, '#6d4c2f');
  }
  function buildMountains(rt, st, B) {
    const R = B.R;
    for (let i = 0; i < 700; i++) { const x = -895 + R() * 470, z = -895 + R() * 600, h = heightAt(x, z); if (h > 48 || ROADS.some(r => distSeg(x, z, r)[0] < 8)) continue; B.detail(h > 25 ? 'snowpine' : 'pine', x, z, 0.8 + R() * 0.5, R() * 6); }
    const sl = B.frame(-560, heightAt(-560, -470), -470, -0.6); sl.box(0, 5, 0, 26, 10, 16, '#a0652d', { col: true }); sl.wedge(0, 12.5, 0, 27, 5, 17, '#f5f6fa'); sl.wedge(0, 12.5, 0, 27, 5, 17, '#f5f6fa', { rot: [0, Math.PI, 0] }); sl.box(0, 6, 8.05, 18, 3, 0.1, '#ffeaa7', { kind: 'glow' }); sl.sign(0, 9, 8.1, 14, 1.6, 'SNOWCAP SKI LODGE', { bg: '#5a3818', fg: '#ffffff' }); setPlace('Snowcap Ski Lodge', sl.world(0, 0, 12));
    // ski jump
    const sj = B.frame(-610, heightAt(-610, -500), -500, 2.4); sj.wedge(0, 6, 0, 6, 12, 30, '#f5f6fa', { col: true }); sj.box(0, 12.5, -16, 6, 1, 4, '#e74c3c'); sj.sign(0, 14, -16, 6, 1.2, 'SKI JUMP (GOOD LUCK)', { bg: '#e74c3c', fg: '#ffffff' });
    // observatory on the peak
    const py = heightAt(-700, -700), ob = B.frame(-700, py, -700, 0.5); ob.cyl(0, 4, 0, 8, 8, '#f5f6fa', { seg: 16, col: true }); ob.hemi(0, 8, 0, 16, 12, 16, '#a29bfe', { kind: 'shiny' }); ob.cyl(3, 13, 2, 1.4, 9, '#2d3436', { rot: [0.7, 0, -0.4] }); setPlace('Peak Observatory', ob.world(0, 0, 12));
    st.cable = { a: new (T().Vector3)(-540, heightAt(-540, -430) + 14, -430), b: new (T().Vector3)(-690, py + 12, -680) };
    for (const t of [0, 0.33, 0.66, 1]) { const p = st.cable.a.clone().lerp(st.cable.b, t), y0 = heightAt(p.x, p.z); B.add('box', 'plain', '#7f8c8d', p.x, (y0 + p.y + 3) / 2, p.z, 1.6, p.y + 3 - y0, 1.6); B.collide(p.x, (y0 + p.y + 3) / 2, p.z, 1.6, p.y + 3 - y0, 1.6); B.add('box', 'plain', '#7f8c8d', p.x, p.y + 3, p.z, 6, 0.8, 1.6, [0, Math.atan2(st.cable.b.x - st.cable.a.x, st.cable.b.z - st.cable.a.z) + Math.PI / 2, 0]); }
    // the yeti's cave and snowy friends
    const yc = B.frame(-820, heightAt(-820, -560), -560, 1.2); yc.hemi(0, 0, 0, 22, 14, 18, '#dfe6ee', { col: true }); yc.hemi(0, 0, 6.5, 9, 9, 5, '#2d3436'); yc.sign(0, 9, 9.5, 8, 1.6, 'YETI CAVE\n(PLEASE KNOCK)', { bg: '#74b9ff', fg: '#ffffff' }); setPlace('Yeti Cave', yc.world(0, 0, 14)); st.yeti = yc.world(0, 0, 9);
    for (let i = 0; i < 10; i++) { const x = -620 + R() * 160, z = -520 + R() * 140, y = heightAt(x, z), f = B.frame(x, y, z, R() * 6); f.sph(0, 1, 0, 2, 2, 2, '#ffffff'); f.sph(0, 2.5, 0, 1.4, 1.4, 1.4, '#ffffff'); f.sph(0, 3.6, 0, 1, 1, 1, '#ffffff'); f.cone(0, 3.6, 0.6, 0.12, 0.6, '#ff7f27', { rot: [Math.PI / 2, 0, 0] }); for (const x2 of [-0.25, 0.25]) f.sph(x2, 3.8, 0.45, 0.1, 0.1, 0.1, '#111'); f.cyl(0, 4.3, 0, 0.5, 0.6, '#2d3436'); }
    for (let i = 0; i < 4; i++) { const x = -660 + i * 30, z = -380 - i * 20, y = heightAt(x, z), f = B.frame(x, y, z, R() * 6); f.hemi(0, 0, 0, 7, 5, 7, '#f5f6fa', { col: true }); f.cyl(0, 1, 3.4, 1, 2, '#f5f6fa', { rot: [Math.PI / 2, 0, 0] }); }
    st.penguinSpots.push([-600, -380], [-650, -420]);
  }
  function buildPark(rt, st, B) {
    const R = B.R;
    for (let i = 0; i < 160; i++) { const x = -455 + R() * 215, z = -230 + R() * 460; if (Math.hypot(x + 310, z - 40) < 56 || Math.hypot(x + 360, z + 150) < 55 || Math.hypot(x + 300, z - 160) < 28 || Math.hypot(x + 400, z - 40) < 24) continue; B.detail(R() < 0.7 ? 'tree' : 'bush', x, z, 0.8 + R() * 0.6, R() * 6); if (R() < 0.3) B.detail('flower', x + 3, z - 2, 1); }
    // Castle Crumble on the hill
    const cy = heightAt(-360, -150), cs = B.frame(-360, cy, -150, 0);
    for (const [x, z] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) { cs.cyl(x, 9, z, 5, 18, '#b2bec3', { seg: 16, col: true }); cs.cone(x, 21, z, 6, 7, '#6c5ce7'); cs.cyl(x, 26, z, 0.15, 3, '#555'); cs.box(x + 0.9, 27, z, 1.6, 1, 0.05, '#ff5a8a'); }
    for (const [x, z, w, d] of [[0, -22, 40, 3], [-22, 0, 3, 40], [22, 0, 3, 40]]) { cs.box(x, 6, z, w, 12, d, '#a4b0be', { col: true }); for (let i = 0; i < Math.max(w, d) / 3; i++) cs.box(x + (w > d ? -w / 2 + 1.5 + i * 3 : 0), 12.7, z + (w > d ? 0 : -d / 2 + 1.5 + i * 3), w > d ? 1.4 : d * 0 + 3, 1.4, w > d ? 3 : 1.4, '#a4b0be'); }
    for (const x of [-14, 14]) { cs.box(x, 6, 22, 12, 12, 3, '#a4b0be', { col: true }); } cs.box(0, 10.5, 22, 16, 3, 3, '#a4b0be'); cs.box(0, 14, -5, 16, 14, 14, '#b2bec3', { col: true, kind: 'apt', tile: 3 }); cs.cone(0, 24, -5, 10, 6, '#6c5ce7', { four: true, rot: [0, Math.PI / 4, 0] });
    cs.sign(0, 16, 23.6, 14, 2, 'CASTLE CRUMBLE', { bg: '#6c5ce7', fg: '#ffd166' }); setPlace('Castle Crumble', cs.world(0, 0, 32)); st.drawbridge = cs.world(0, 0.2, 27);
    // the duck lake: paddle boats live here
    st.lake = { x: -310, z: 40, r: 44 }; setPlace('Duck Lake', { x: -310, z: 92 });
    // Giant's picnic
    const gp = B.frame(-300, 0, 160, 0.2); gp.box(0, 0.05, 0, 34, 0.1, 26, '#e74c3c'); for (let i = 0; i < 6; i++) gp.box(-15 + i * 6, 0.07, 0, 3, 0.1, 26, '#ffffff'); gp.box(-6, 1.5, -3, 12, 1.4, 10, '#f6d365', { col: true }); gp.box(-6, 2.6, -3, 12.4, 0.8, 10.4, '#2ecc71'); gp.box(-6, 3.3, -3, 12, 0.6, 10, '#ff7675'); gp.box(-6, 4.4, -3, 12, 1.4, 10, '#f6d365', { col: true }); gp.cyl(8, 5, 4, 3, 10, '#e74c3c', { seg: 16, col: true }); gp.cyl(8, 10.2, 4, 2.6, 0.4, '#dfe6e9', { seg: 16 }); gp.sign(8, 6, 7.05, 5, 2.4, 'FIZZY\nPOP', { bg: '#e74c3c', fg: '#ffffff', border: false }); gp.box(2, 0.4, 9, 2, 0.4, 16, '#dfe6e9', { kind: 'shiny', col: true }); gp.sph(-14, 3.5, 8, 7, 7, 7, '#e74c3c', { kind: 'shiny', col: true }); gp.cyl(-14, 7.6, 8, 0.25, 1.6, '#5a3818'); setPlace('Giant\'s Picnic', gp.world(0, 0, 18)); st.giant = gp.world(14, 0, -8);
    // Mini Town: tiny houses (you are the giant here)
    for (let i = 0; i < 24; i++) { const x = -412 + (i % 6) * 5, z = 28 + Math.floor(i / 6) * 6, f = B.frame(x, 0, z, (i % 2) * Math.PI); f.box(0, 0.5, 0, 1.6, 1, 1.4, pick(R, PASTEL)); f.wedge(0, 1.25, 0, 1.7, 0.5, 1.5, '#c0392b'); f.wedge(0, 1.25, 0, 1.7, 0.5, 1.5, '#c0392b', { rot: [0, Math.PI, 0] }); } B.add('box', 'plain', '#4a4a58', -398, 0.04, 40, 1.2, 0.04, 26); setPlace('Mini Town', { x: -398, z: 58 }); st.miniTown = { x: -398, z: 40 };
    // the DO NOT PRESS button
    const bt = B.frame(-270, 0, -40, 0); bt.cyl(0, 0.6, 0, 0.8, 1.2, '#2d3436', { col: true }); bt.cyl(0, 1.3, 0, 0.6, 0.3, '#e74c3c', { kind: 'glow' }); bt.sign(0, 2.2, 0, 3.2, 0.8, 'DO NOT PRESS', { bg: '#e74c3c', fg: '#ffffff' }); st.button = bt.world(0, 0, 0);
    // a playground with a seesaw and slide
    const pg = B.frame(-280, 0, 120, 0); pg.wedge(0, 1.5, 0, 1.5, 3, 4, '#ffd166', { col: true }); pg.box(0, 1.5, -2.4, 1.6, 3, 0.8, '#ff7675'); pg.cyl(6, 0.4, 0, 0.3, 0.8, '#2d3436'); st.seesaw = pg.world(6, 0.85, 0);
  }
  function buildIslands(rt, st, B) {
    const R = B.R;
    // volcano with a lava crater, tiki huts and a golden package at the top
    const vt = heightAt(795, 545); B.add('cyl16', 'glow', '#ff6a00', 795, vt - 1.5, 545, 30, 1, 30); st.volcano = { x: 795, z: 545, top: vt };
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, x = 795 + Math.cos(a) * 100, z = 545 + Math.sin(a) * 100; if (heightAt(x, z) < 0.5) continue; const f = B.frame(x, heightAt(x, z), z, -a); f.cyl(0, 1.6, 0, 2, 3.2, '#c8a27a', { seg: 6, col: true }); f.cone(0, 4.4, 0, 3, 2.6, '#a0652d', { seg: 6 }); }
    for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = 70 + R() * 40, x = 795 + Math.cos(a) * r, z = 545 + Math.sin(a) * r; if (heightAt(x, z) > 0.4) B.detail('palm', x, z, 0.9 + R() * 0.4, R() * 6); }
    st.secrets.push({ name: 'Golden Package', x: 812, z: 548, coins: 500, icon: '📦', y: heightAt(812, 548) }); setPlace('Volcano Island Summit', { x: 805, z: 568 });
    // treasure island with a chest and a sleepy skeleton pirate
    B.detail('palm', 760, -420, 1.3, 0.3); const ch = B.frame(765, heightAt(765, -414), -414, 0.4); ch.box(0, 0.6, 0, 2, 1.2, 1.3, '#8d5524', { col: true }); ch.hemi(0, 1.2, 0, 2, 0.8, 1.3, '#a0652d'); ch.box(0, 0.7, 0.66, 0.4, 0.4, 0.05, '#ffd32a', { kind: 'shiny' }); st.secrets.push({ name: 'Pirate Treasure', x: 765, z: -414, coins: 300, icon: '💰' }); setPlace('Treasure Island', { x: 752, z: -405 }); st.pirate = new (T().Vector3)(755, heightAt(755, -425), -425);
    const sw = B.frame(728, -1.5, -462, 0.8); sw.box(0, 0, 0, 7, 5, 22, '#6d4c41', { rot: [0.25, 0, 0.35] }); sw.cyl(0, 5, -2, 0.4, 12, '#5a3818', { rot: [0.4, 0, 0.3] }); sw.box(1, 9, -2, 0.1, 4, 5, '#dfe6e9', { rot: [0.4, 0, 0.3] });
  }
  K10.buildDistricts = function (rt, st, B) { buildDowntown(rt, st, B); buildSuburbs(rt, st, B); buildFunfair(rt, st, B); buildHarbour(rt, st, B); buildAirport(rt, st, B); buildBeach(rt, st, B); buildIndustry(rt, st, B); buildSports(rt, st, B); buildFarm(rt, st, B); buildDesert(rt, st, B); buildForest(rt, st, B); buildMountains(rt, st, B); buildPark(rt, st, B); buildIslands(rt, st, B); };
  /** the instanced little things: shapes for each kind */
  function details() {
    const THREE = T(), L2 = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), S2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), G2 = c => new THREE.MeshBasicMaterial({ color: c });
    const P = (geo, mat, y, o) => Object.assign({ geo, mat, y }, o || {});
    return {
      tree: [P(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), L2('#8d5524'), 1.5), P(new THREE.IcosahedronGeometry(2.4, 0), L2('#55c45a'), 4.3), P(new THREE.IcosahedronGeometry(1.5, 0), L2('#6fd36a'), 5.6, { x: 0.8 })],
      pine: [P(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), L2('#6d4c2f'), 1.5), P(new THREE.ConeGeometry(2.6, 5, 6), L2('#2e7d4f'), 4.6), P(new THREE.ConeGeometry(1.9, 4, 6), L2('#3a9160'), 7.2)],
      snowpine: [P(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), L2('#6d4c2f'), 1.5), P(new THREE.ConeGeometry(2.6, 5, 6), L2('#2e7d4f'), 4.6), P(new THREE.ConeGeometry(1.95, 3, 6), L2('#f5f6fa'), 7.6)],
      palm: [P(new THREE.CylinderGeometry(0.25, 0.4, 7, 6), L2('#b88a54'), 3.5), P(new THREE.ConeGeometry(3.6, 1.4, 7), L2('#3fbf6f'), 7.2), P(new THREE.SphereGeometry(0.35, 6, 5), L2('#6d4c2f'), 6.6, { x: 0.4 })],
      cactus: [P(new THREE.CylinderGeometry(0.55, 0.65, 4, 7), L2('#3e9e4f'), 2), P(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 6), L2('#3e9e4f'), 2.6, { x: 0.85 }), P(new THREE.SphereGeometry(0.3, 6, 5), L2('#ff5a8a'), 4.1)],
      rock: [P(new THREE.DodecahedronGeometry(1.2, 0), L2('#a0866a'), 0.6)],
      bush: [P(new THREE.IcosahedronGeometry(1.2, 0), L2('#4cb050'), 0.8), P(new THREE.SphereGeometry(0.25, 6, 5), L2('#ff5a8a'), 1.6, { x: 0.5 })],
      flower: [P(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 4), L2('#27ae60'), 0.3, { shadow: false }), P(new THREE.SphereGeometry(0.2, 6, 5), L2('#ff7eb6'), 0.65, { shadow: false }), P(new THREE.SphereGeometry(0.18, 6, 5), L2('#ffd166'), 0.6, { x: 0.4, shadow: false })],
      mushroom: [P(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 6), L2('#f5f0e6'), 0.4), P(new THREE.SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), L2('#e74c3c'), 0.75)],
      crop: [P(new THREE.ConeGeometry(0.5, 2.2, 5), L2('#c4d630'), 1.1, { shadow: false })],
      lamp: [P(new THREE.CylinderGeometry(0.1, 0.14, 6, 6), L2('#2d3436'), 3), P(new THREE.BoxGeometry(0.2, 0.2, 1.4), L2('#2d3436'), 6, { z: 0.6 }), P(new THREE.SphereGeometry(0.35, 8, 6), G2('#fff3b0'), 5.8, { z: 1.2 })],
      bench: [P(new THREE.BoxGeometry(2.2, 0.12, 0.6), L2('#a0652d'), 0.55), P(new THREE.BoxGeometry(2.2, 0.5, 0.1), L2('#a0652d'), 0.9, { z: -0.28 }), P(new THREE.BoxGeometry(0.1, 0.55, 0.5), L2('#2d3436'), 0.27, { x: 0.9 }), P(new THREE.BoxGeometry(0.1, 0.55, 0.5), L2('#2d3436'), 0.27, { x: -0.9 })],
      hydrant: [P(new THREE.CylinderGeometry(0.22, 0.26, 0.8, 8), S2('#e74c3c'), 0.4), P(new THREE.SphereGeometry(0.24, 8, 6), S2('#e74c3c'), 0.85), P(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6), S2('#c0392b'), 0.55, { rx: Math.PI / 2 })],
      bin: [P(new THREE.CylinderGeometry(0.4, 0.35, 1, 10), S2('#27ae60'), 0.5), P(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 10), S2('#1e8449'), 1.05)],
      phone: [P(new THREE.BoxGeometry(1.1, 2.4, 1.1), S2('#c0392b'), 1.2), P(new THREE.BoxGeometry(0.8, 1.4, 0.05), new THREE.MeshStandardMaterial({ color: '#9fd3ff', roughness: 0.1 }), 1.4, { z: 0.56 })],
      vending: [P(new THREE.BoxGeometry(1.2, 2, 0.8), S2('#0984e3'), 1), P(new THREE.BoxGeometry(0.8, 1.2, 0.05), G2('#74b9ff'), 1.2, { z: 0.42 })],
      bollard: [P(new THREE.CylinderGeometry(0.3, 0.35, 0.8, 8), L2('#2d3436'), 0.4), P(new THREE.SphereGeometry(0.32, 8, 5), L2('#2d3436'), 0.8)],
      barrel: [P(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10), S2('#2980b9'), 0.6)]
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
  const LINES = {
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
  K10.LINES = LINES;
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
    e.lines = LINES[e.lineKey || job] || LINES.walker; st.ents.push(e); return e;
  }
  K10.person = person;
  function buildPeople(rt, st, R) {
    // walkers on pavements (they follow the road network)
    for (let i = 0; i < 70; i++) { const r = ROADS[Math.floor(R() * 18)], t = R(), x = lerp(r[0], r[2], t), z = lerp(r[1], r[3], t); const e = person(st, R, 'walker', x, z); e.walk = { r, t, dir: R() < 0.5 ? 1 : -1, side: R() < 0.5 ? 1 : -1, speed: 1.1 + R() * 0.8 }; }
    for (let i = 0; i < 30; i++) { const r = ROADS[18 + Math.floor(R() * 17)], t = R(), x = lerp(r[0], r[2], t), z = lerp(r[1], r[3], t); const e = person(st, R, 'walker', x, z); e.walk = { r, t, dir: R() < 0.5 ? 1 : -1, side: R() < 0.5 ? 1 : -1, speed: 1 + R() * 0.8 }; }
    // police officers patrolling on foot (four of them, all over town)
    for (const [x, z] of [[-110, -60], [110, 60], [-60, -400], [380, -100]]) { const e = person(st, R, 'police', x, z); e.patrol = { cx: x, cz: z, r: 40 + R() * 20, a: R() * 6, speed: 1.6 }; }
    // street sweepers
    for (let i = 0; i < 8; i++) { const r = ROADS[Math.floor(R() * 18)], t = R(); const e = person(st, R, 'sweeper', lerp(r[0], r[2], t), lerp(r[1], r[3], t)); e.walk = { r, t, dir: 1, side: 1, speed: 0.6 }; }
    // the crossing guard and the school kids
    if (st.crossing) { const c = st.crossing, g = person(st, R, 'guard', c.x - 7, c.z - 7.5); g.cross = { x: c.x, z: c.z, phase: 0 }; st.guard = g; for (let i = 0; i < 6; i++) { const k = person(st, R, 'kid', c.x - 8 + i * 1.2, c.z - 9); k.kidOf = g; k.slot = i; } }
    // the bench sleepers
    for (let i = 0; i < Math.min(5, st.benches.length); i++) { const b = st.benches[Math.floor(R() * st.benches.length)]; const e = person(st, R, 'sleeper', b[0], b[1]); e.bench = b; e.yaw = b[2]; }
    // workers, chefs, vendors, fishers, lifeguards, farmers and everyone else
    const spots = [
      ['worker', 60, 330], ['worker', 66, 332], ['worker', 170, 425], ['chef', 30, 152], ['chef', 150, 100], ['vendor', 0, 60], ['vendor', 610, 300], ['vendor', 330, -330], ['fisher', 612, -40], ['fisher', 612, 40], ['fisher', 690, -560],
      ['lifeguard', 625, 420], ['lifeguard', 625, 610], ['farmer', -100, 620], ['farmer', -60, 700], ['jogger', -300, 0], ['jogger', 100, -300], ['musician', -27, 40], ['musician', 360, -380], ['painter', -330, 100], ['painter', 140, -200],
      ['tourist', -30, 10], ['tourist', 300, 250], ['tourist', -360, -110], ['rival', 60, -60], ['rival', -150, -150], ['doctor', -192, 115], ['firefighter', -192, -8], ['elder', -55, -5], ['dancer', 82, 60], ['dancer', 400, -500],
      ['mime', -10, -60], ['clown', 300, -440], ['magician', 420, -560], ['reporter', -22, -8], ['knight', -360, -100], ['knight', -380, -150], ['cowboy', -620, 420], ['cowboy', -580, 430], ['alien', -790, 320], ['skier', -570, -460], ['skier', -620, -480],
      ['surfer', 640, 480], ['surfer', 620, 700], ['gym', 130, 60], ['yoga', -300, -20], ['yoga', -296, -24], ['mayor', -398, 52], ['scientist', -740, 735], ['scientist', -40, 440], ['pirate', 755, -425], ['statue', -27, 47], ['giant', -286, 150],
      ['picnic', -310, 170], ['picnic', -306, 172], ['kidtag', -290, 110], ['kidtag', -284, 114], ['kidtag', -280, 108], ['wall', 90, -140], ['pigeon', -30, 36], ['bin', 140, -60], ['bus', 60, 5], ['sign', 20, -100], ['sign', 330, -300], ['sign', -110, 110]
    ];
    for (const [job, x, z] of spots) { const look = ['wall', 'pigeon', 'bin', 'bus', 'sign', 'statue', 'giant', 'picnic', 'kidtag'].includes(job) ? 'walker' : job; const e = person(st, R, look, x, z, { lineKey: job, special: job }); if (job === 'sign') e.signText = pick(R, SIGNS); if (job === 'kidtag') { e.outfit.size = K9.idx(W().size, 'tiny'); } if (job === 'giant') { e.scale = 5; e.r = 3; } if (job === 'statue') { e.outfit.color = 14; } }
    // thieves lurk in town (and underground)
    for (const [x, z] of [[-140, 60], [150, -150], [60, 150], [-90, -180], [330, -100], [UX + 20, UZ + 10]]) { const e = person(st, R, 'thief', x, z); e.thief = { state: 'lurk' }; if (x > 1000) e.pos.y = UY; }
    // shady sellers: one in an alley downtown, three in the underground market
    for (const [x, z, y] of [[-100, 40, 0], [UX - 30, UZ - 20, UY], [UX - 22, UZ - 20, UY], [UX - 14, UZ - 20, UY]]) { const e = person(st, R, 'seller', x, z); e.pos.y = y; e.seller = true; e.yaw = 0; }
    // bigfoot and the yeti
    if (st.yeti) { const y = person(st, R, 'walker', st.yeti.x, st.yeti.z, { lineKey: 'yeti', special: 'yeti' }); y.outfit = Object.assign(y.outfit, { color: 8, size: K9.idx(W().size, 'chubby'), costume: 0, hat: 0, eyes: K9.idx(W().eyes, 'angry') }); y.scale = 2.2; y.r = 1.2; }
    const bf = person(st, R, 'walker', -840, 120, { lineKey: 'bigfoot', special: 'bigfoot' }); bf.outfit = Object.assign(bf.outfit, { color: 15, size: K9.idx(W().size, 'tall'), costume: 0, hat: K9.idx(W().hat, 'afro'), face: 0 }); bf.scale = 1.8; bf.r = 1;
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
  function animal(st, R, kind, x, z, extra) { const d = ANIMAL[kind] || {}; const e = Object.assign({ kind: 'animal', a: kind, pos: new (T().Vector3)(x, d.swim ? SEA : heightAt(x, z), z), home: new (T().Vector3)(x, 0, z), vel: new (T().Vector3)(), yaw: R() * 6, t: R() * 10, fl: 0, r: d.r || 0.5, speed: d.speed || 2, roam: 12, target: null, heavy: !!d.heavy }, extra || {}); st.ents.push(e); return e; }
  K10.animal = animal;
  function buildAnimals(rt, st, R) {
    for (const pen of st.pens) for (const k of pen.kinds) animal(st, R, k, pen.x + (R() - 0.5) * pen.rx * 1.4, pen.z + (R() - 0.5) * pen.rz * 1.4, { roam: pen.rx * 0.8, home: new (T().Vector3)(pen.x, 0, pen.z) });
    for (let i = 0; i < 10; i++) animal(st, R, 'dog', -400 + R() * 600, -620 + R() * 380, { roam: 30 });
    for (const [x, z] of [[-300, 60], [-140, 20], [20, 40]]) animal(st, R, 'dog', x, z, { roam: 25 });
    for (const [x, z] of st.pigeonSpots) for (let i = 0; i < 10; i++) animal(st, R, 'pigeon', x + (R() - 0.5) * 20, z + (R() - 0.5) * 20, { roam: 14 });
    for (let i = 0; i < 12; i++) animal(st, R, 'pigeon', -200 + R() * 400, -200 + R() * 400, { roam: 20 });
    if (st.lake) for (let i = 0; i < 8; i++) { const a = R() * 6; animal(st, R, 'duck', st.lake.x + Math.cos(a) * 25, st.lake.z + Math.sin(a) * 25, { roam: 30, home: new (T().Vector3)(st.lake.x, 0, st.lake.z) }); }
    for (let i = 0; i < 14; i++) animal(st, R, 'seagull', 400 + R() * 260, -250 + R() * 900, { roam: 60, alt: 12 + R() * 15 });
    for (let i = 0; i < 12; i++) animal(st, R, 'crab', 600 + R() * 30, 220 + R() * 600, { roam: 10 });
    for (const [x, z] of st.penguinSpots) for (let i = 0; i < 6; i++) animal(st, R, 'penguin', x + (R() - 0.5) * 30, z + (R() - 0.5) * 30, { roam: 20 });
    for (let i = 0; i < 4; i++) animal(st, R, 'bear', -800 + R() * 300, -250 + R() * 400, { roam: 50 });
    for (let i = 0; i < 8; i++) animal(st, R, 'cat', -400 + R() * 600, -600 + R() * 360, { roam: 12 });
    for (let i = 0; i < 6; i++) animal(st, R, 'dolphin', 680 + R() * 120, 250 + R() * 500, { roam: 60 });
    animal(st, R, 'whale', 840, 100, { roam: 100 });
    for (let i = 0; i < 6; i++) animal(st, R, 'frog', st.lake ? st.lake.x + 40 + R() * 6 : 0, st.lake ? st.lake.z + R() * 10 : 0, { roam: 6 });
  }
  K10.buildAnimals = buildAnimals;

  /* =====================================================================
   * THINGS THAT LIVE IN THE WORLD: updates every frame (near ones often, far ones rarely)
   * ===================================================================== */
  const UX = 1500, UZ = 0, UY = -60;
  K10.UNDER = { x: UX, z: UZ, y: UY };
  const V3 = (x, y, z) => new (T().Vector3)(x, y, z);
  const ppos = rt => rt.player && !rt.player.destroyed ? rt.player.node.getWorldPosition(new (T().Vector3)()) : new (T().Vector3)();
  const groundAt = (x, z) => x > 1200 ? UY : heightAt(x, z);
  K10.groundAt = groundAt;
  K9.waterLevel = (x, z) => x > 1200 ? -999 : SEA;
  // the grab/punch interface for the bubble courier
  K9.entityProviders.push((rt, point, radius) => { const st = rt.k10 && rt.k10.w; if (!st) return []; const out = []; for (const e of st.near) { if (e.pos.distanceTo(point) < radius + e.r) out.push(proxy(rt, st, e)); } return out; });
  function proxy(rt, st, e) {
    return { kind: e.kind, heavy: e.heavy || (e.scale || 1) > 1.5, r: e.r, get pos() { return e.pos.clone().add(V3(0, e.kind === 'person' ? 0.9 * (e.scale || 1) : 0.5, 0)); }, get gone() { return !!e.gone; }, vel: e.vel,
      grab(get) { if (e.heavy || (e.scale || 1) > 1.5) return; e.grabbed = get; e.fl = Math.max(e.fl, 1); if (e.kind === 'animal') { sfx(rt, ANIMAL[e.a] ? ANIMAL[e.a].sound : 'squeak', 0.8, e.pos); if (e.a === 'dog' && !e.tamed) tame(rt, st, e); if (e.a === 'dog' && e.mission) { e.mission = null; toast(rt, '🐶 You stopped the dog! Good catch.', 2); } } else { say(rt, e, pick(Math.random, ['HEY!', 'Put me down!', 'Wheee!', 'Whoa whoa whoa!'])); } },
      release(vel) { if (!e.grabbed) return; e.grabbed = null; e.fl = 2.5; e.flv = vel ? V3(clamp(vel.x, -20, 20), clamp(vel.y, -20, 20) + 2, clamp(vel.z, -20, 20)) : V3(0, 0, 0); },
      hit(imp, ko) { knockEnt(rt, st, e, imp, ko); } };
  }
  function knockEnt(rt, st, e, imp, ko) {
    if (e.scale && e.scale > 2) { say(rt, e, 'HEH. THAT TICKLES.'); return; }
    e.fl = ko ? 3.2 : 2.2; e.flv = imp.clone(); e.ko = !!ko; e.spin = V3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9); e.q = null;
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
      if (!e.bubEl) { e.bubEl = mk('div', 'k10-say', ''); ui.appendChild(e.bubEl); }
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
      case 'pigeon': e.vel.set(0, 0, 0); targets = [e.pos.clone().add(V3(-0.6, 1.6 + Math.sin(e.t * 9) * 0.3, 0.3)), e.pos.clone().add(V3(0.6, 1.6 + Math.cos(e.t * 9) * 0.3, 0.3))]; if (near && rt.time > (e.yell || 0)) { e.yell = rt.time + 5; say(rt, e, pick(Math.random, LINES.pigeon)); } break;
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
    const holding = j && j.o && !j.o.destroyed && (j.carried || (rt.k9 && rt.k9.hands.some(h => h && h.body === j.o.body)));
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
    const C2 = C(); j.carried = false; if (rt.k9 && K9.releaseAll) K9.releaseAll(rt);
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
    if (e.fl > 0) { e.fl -= dt; const v = e.flv || V3(); v.y -= 20 * dt; e.pos.addScaledVector(v, dt); const g = (d.swim ? SEA - 0.2 : groundAt(e.pos.x, e.pos.z)); if (e.pos.y < g) { e.pos.y = g; v.y = Math.abs(v.y) > 3 ? -v.y * 0.35 : 0; v.x *= 0.7; v.z *= 0.7; } return; }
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
    if (d.swim) { const ground = groundAt(e.pos.x, e.pos.z); if (ground > SEA - 0.8 && e.a !== 'duck') { e.pos.x -= e.vel.x * dt * 2; e.pos.z -= e.vel.z * dt * 2; e.target = null; } e.pos.y = SEA - (e.a === 'duck' ? 0.05 : 0.3); if (e.a === 'dolphin') { e.jump = (e.jump || 0) - dt; if (e.jump < -6 - Math.random() * 6) e.jump = 1.4; if (e.jump > 0) e.pos.y = SEA + Math.sin((1.4 - e.jump) / 1.4 * Math.PI) * 4; } if (e.a === 'whale' && Math.random() < dt * 0.05 && near) rt.burst(e.pos.clone().add(V3(0, 3, 3)), 'splash'); }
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
    let t = 0; rt.k9 && rt.k9.fx.push(dt => { t += dt; cloud.position.y = at.y + Math.min(1, t / 3) * 10; cloud.scale.setScalar(Math.min(1.2, 0.2 + t / 2)); cm.opacity = Math.max(0, 1 - Math.max(0, t - 5) / 3); if (t > 8) { rt.scene.remove(cloud); return false; } return true; });
    setTimeout(() => { if (b.mesh) { b.mesh.visible = true; b.mesh.userData.hidden = false; } }, 120000);
  }

  /* =====================================================================
   * TRAFFIC: cars follow the real road network and turn at junctions
   * ===================================================================== */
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
      const y = groundAt(c.x, c.z); c.mesh.position.set(c.x, y, c.z); c.mesh.rotation.y = c.yaw; c.mesh.visible = Math.abs(c.x - me.x) < 230 && Math.abs(c.z - me.z) < 230;
      if (!far) { for (const w of c.mesh.userData.wheels) w.rotation.x += c.speed * cdt / 0.45; if (c.mesh.userData.drum) c.mesh.userData.drum.rotation.z += cdt * 1.5; if (c.mesh.userData.lights) { const f2 = Math.floor(performance.now() / 200) % 2; c.mesh.userData.lights[0].visible = !!f2; c.mesh.userData.lights[1].visible = !f2; } }
      const b = c.body; b.velocity.set((c.x - b.position.x) / Math.max(cdt, 1e-3), 0, (c.z - b.position.z) / Math.max(cdt, 1e-3)); if (b.velocity.length() > 60) b.velocity.set(0, 0, 0); b.position.set(c.x, y, c.z); b.quaternion.setFromEuler(0, c.yaw, 0);
      if (!far) carHits(rt, st, c, me, drv, dv, dsp);
    }
  }
  function carHits(rt, st, c, me, drv, dv, dsp) {
    const sp = c.wreck > 0 ? Math.hypot(c.vx, c.vz) : c.speed, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const s9 = rt.k9;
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
    const invis = rt.k9 && rt.k9.power && rt.k9.power.id === 'invisible' && rt.k9.power.until > rt.time;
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
      const y = groundAt(p.x, p.z); p.mesh.position.set(p.x, y, p.z); p.mesh.rotation.y = p.yaw; const L2 = p.mesh.userData.lights, f = Math.floor(performance.now() / 180) % 2; L2[0].visible = !!f; L2[1].visible = !f;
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
    const THREE = T(), add = m => { rt.scene.add(m); st.made.push(m); m.userData.k10mv = true; return m; };
    const grp = () => add(new THREE.Group());
    // the goods train
    if (st.rail) { const r = st.rail, cars = []; for (let i = 0; i < 6; i++) { const g = grp(), P = (k, c, p, s, ro, m) => K9.part(g, k, c, p, s, ro, m); if (i === 0) { P('b', '#c0392b', [0, 1.6, 0], [2.8, 2.6, 7]); P('cy', '#2d3436', [0, 2.2, 3.6], [1.2, 1.4, 1.2], [Math.PI / 2, 0, 0]); P('b', '#2d3436', [0, 3.3, -1.6], [2.8, 1.4, 3]); P('cy', '#2d3436', [0, 3.6, 2.4], [0.4, 1.6, 0.4]); } else P('b', ['#2980b9', '#27ae60', '#8e44ad', '#f39c12', '#16a085'][i % 5], [0, 1.9, 0], [2.8, 2.8, 8]); for (const z of [-2.5, 2.5]) for (const x of [-1.3, 1.3]) P('cy', '#222', [x, 0.5, z], [0.5, 0.25, 0.5], [0, 0, Math.PI / 2]); cars.push({ g, body: kinBody(rt, st, 2.8, 3, i ? 8 : 7, 1.9) }); } st.train = { cars, x: r.x0 + 30, dir: 1, speed: 0, wait: 0 }; }
    // cargo plane circuit (takes off from the runway, loops the map, lands)
    if (st.runway) { const rw = st.runway, pts = [[rw.x, 0.4, rw.z0], [rw.x, 0.4, rw.z1 - 160], [rw.x, 25, rw.z1 + 60], [rw.x - 200, 140, rw.z1 + 120], [-500, 160, 700], [-760, 170, 100], [-500, 170, -600], [100, 160, -760], [600, 150, -500], [760, 120, 0], [rw.x + 120, 70, rw.z0 - 240], [rw.x, 18, rw.z0 - 120], [rw.x, 0.4, rw.z0 - 20]].map(p => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); const g = grp(); K10.planeShape(B2(g), 0, 0, 0, 0.75, '#ffffff'); K9.part(g, 'b', '#ff5a8a', [0, 0.2, 0], [1.2, 1.5, 16]); st.plane = { curve, u: 0, len: curve.getLength(), g, body: kinBody(rt, st, 4, 3, 17, 0) }; }
    // a news helicopter over downtown, a banner plane, the Bubble Post blimp
    { const g = grp(); K9.part(g, 's', '#0984e3', [0, 0, 0], [2.2, 1.9, 3]); K9.part(g, 'b', '#0984e3', [0, 0.2, -2.6], [0.3, 0.3, 3]); const rot = new THREE.Group(); rot.position.y = 1.2; g.add(rot); K9.part(rot, 'b', '#2d3436', [0, 0, 0], [10, 0.1, 0.4]); K9.part(rot, 'b', '#2d3436', [0, 0, 0], [0.4, 0.1, 10]); for (const x of [-0.8, 0.8]) K9.part(g, 'b', '#2d3436', [x, -1.1, 0], [0.12, 0.12, 2.6]); const s = signTex('NEWS 9'); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: s, side: THREE.DoubleSide })); sp.position.set(1.12, 0.1, 0); sp.rotation.y = Math.PI / 2; g.add(sp); st.heli = { g, rot, a: 0, body: kinBody(rt, st, 2.2, 0.4, 2.8, -1.1) }; }
    { const g = grp(); K10.planeShape(B2(g), 0, 0, 0, 0.3, '#ffd166'); const bt = signTex('BUBBLE POST: WE DELIVER… EVENTUALLY'); const ban = new THREE.Mesh(new THREE.PlaneGeometry(26, 3), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); ban.position.set(0, 0, -18); ban.rotation.y = Math.PI / 2; g.add(ban); st.banner = { g, a: 1 }; }
    { const g = grp(); K9.part(g, 's', '#ff8fb8', [0, 0, 0], [12, 10, 30]); K9.part(g, 'b', '#ffd166', [0, -6, 0], [3, 2, 7]); for (const z of [-12]) for (const [x, y] of [[0, 6], [5, 0], [-5, 0]]) K9.part(g, 'b', '#ff5a8a', [x * 0.9, y * 0.9, z], [x ? 0.4 : 6, x ? 6 : 0.4, 4]); const bt = signTex('📮 BUBBLE POST'); for (const sd of [-1, 1]) { const p2 = new THREE.Mesh(new THREE.PlaneGeometry(22, 4), new THREE.MeshBasicMaterial({ map: bt, side: THREE.DoubleSide })); p2.position.set(sd * 6.05, 0, 0); p2.rotation.y = Math.PI / 2; g.add(p2); } st.blimp = { g, a: 0, body: kinBody(rt, st, 3, 2, 7, -6) }; }
    // hot air balloons over the farm
    st.balloons = []; for (let i = 0; i < 4; i++) { const g = grp(), c1 = pick(R, ['#ff5a8a', '#ffd166', '#74b9ff', '#7bd389', '#a29bfe']); for (let k = 0; k < 8; k++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(6, 4, 10, k / 8 * Math.PI * 2, Math.PI / 4), K9.mat(k % 2 ? c1 : '#ffffff')); seg.position.y = 9; seg.scale.y = 1.25; g.add(seg); } K9.part(g, 'b', '#a0652d', [0, 0, 0], [2.2, 1.4, 2.2]); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K9.part(g, 'cyl', '#555', [x * 1, 2.5, z * 1], [0.03, 3.4, 0.03]); st.balloons.push({ g, cx: -200 + i * 120, cz: 600 + (i % 2) * 120, a: R() * 6, h: 60 + i * 12, body: kinBody(rt, st, 2.2, 1.4, 2.2, 0) }); }
    // boats at sea: a sailboat and a little ferry
    st.boats = []; for (const [cx, cz, r, kind] of [[790, 545, 150, 'sail'], [700, -200, 120, 'ferry'], [740, 300, 80, 'tug']]) { const g = grp(), P = (k, c, p, s, ro, m) => K9.part(g, k, c, p, s, ro, m); if (kind === 'sail') { P('b', '#ffffff', [0, 0.4, 0], [3, 1.2, 9]); P('cy', '#8d5524', [0, 5, 0], [0.12, 9, 0.12]); P('b', '#ffffff', [0, 5, -1.6], [0.05, 7, 3], [0, 0, 0]); } else if (kind === 'ferry') { P('b', '#e74c3c', [0, 0.6, 0], [7, 1.8, 18]); P('b', '#ffffff', [0, 2.4, -2], [6, 1.8, 8]); P('cy', '#ffd166', [0, 4, -4], [0.7, 1.4, 0.7]); } else { P('b', '#2d3436', [0, 0.5, 0], [3.4, 1.4, 6]); P('b', '#ffd166', [0, 1.8, -0.5], [2.4, 1.6, 2.4]); } st.boats.push({ g, cx, cz, r, a: R() * 6, speed: kind === 'sail' ? 0.05 : 0.08, body: kinBody(rt, st, kind === 'ferry' ? 7 : 3, 1.4, kind === 'ferry' ? 18 : 8, 1) }); }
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
    const THREE = T(), add = m => { rt.scene.add(m); st.made.push(m); m.userData.k10mv = true; return m; };
    const y0 = heightAt(rd.x, rd.z);
    if (rd.type === 'ferris') {
      const hub = add(new THREE.Group()); hub.position.set(rd.x, y0 + rd.r + 4, rd.z); const wheel = new THREE.Group(); hub.add(wheel);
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
    const stations = [[-90, -55, 'Downtown', V3(4.5, 0.5, -36)], [90, -55, 'Docks', V3(300, 0.5, -14)], [90, 55, 'Factories', V3(110, 0.5, 351)]];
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
.k10-say{position:absolute;z-index:36;transform:translate(-50%,-100%);background:#fff;color:#2a1a40;border:3px solid #2a1a40;border-radius:14px;padding:4px 10px;font:800 13px Nunito,sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 3px 0 #0005}
.k10-say:after{content:'';position:absolute;left:50%;bottom:-9px;margin-left:-6px;border:6px solid transparent;border-top-color:#2a1a40}
.k10-top{position:absolute;right:14px;top:70px;z-index:40;display:flex;gap:8px;align-items:center;pointer-events:none;font:400 21px "Lilita One",Nunito,sans-serif;color:#fff;text-shadow:0 3px 0 #0007;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 330px)}
.k10-top .pill{background:#1b1340dd;border-radius:14px;padding:5px 12px}.k10-top .stars.on{animation:k10f .5s infinite}@keyframes k10f{50%{color:#5cc8ff}}
.k10-map{position:absolute;right:14px;bottom:14px;z-index:40;width:200px;height:200px;border-radius:50%;border:5px solid #fff;box-shadow:0 6px 0 #0006;overflow:hidden;background:#3a8;pointer-events:none}
.k10-map canvas.top{position:absolute;inset:0;width:100%;height:100%;display:block}
.k10-map canvas.base{position:absolute;left:-25%;top:-25%;width:150%;height:150%;display:block}
.k10-map b{position:absolute;left:0;right:0;top:44%;text-align:center;font:400 18px "Lilita One",Nunito,sans-serif;color:#fff}
.k10-prompt{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);z-index:41;background:#1b1340ee;color:#fff;border-radius:14px;padding:8px 14px;font:800 15px Nunito,sans-serif;pointer-events:none;display:flex;gap:8px;align-items:center}
.k10-prompt kbd{background:#ffd166;color:#2a1a40;border-radius:7px;padding:1px 8px;font:900 14px Nunito,sans-serif}
.k10-big{position:absolute;inset:0;z-index:90;background:#0b0820ee;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;pointer-events:auto}
.k10-big canvas{width:min(84vh,92vw);height:min(84vh,92vw);border-radius:18px;border:6px solid #fff;cursor:crosshair}
.k10-big .row{display:flex;gap:8px}.k10-big button{height:40px;padding:0 16px;border-radius:12px;border:3px solid #fff;background:#2a1a40;color:#fff;font:800 14px Nunito,sans-serif;cursor:pointer}.k10-big button.on{background:#ff5a8a}
.k10-fade{position:absolute;inset:0;z-index:89;background:#000;pointer-events:none;animation:k10fd 1.2s forwards}@keyframes k10fd{0%{opacity:0}40%{opacity:1}100%{opacity:0}}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  /** where drivable things are parked (the starter project puts vehicles here) */
  K10.SPOTS = {
    vans: [[17, 7, 90], [-11, 22, 0]], scooter: [7, 36, 0], sports: [144, 7, 90], monster: [-300, -60, 0], icecream: [-27, 7, 90], bus: [-140, 62, 90], tractor: [-90, 560, 0], buggy: [-618, 471, 0], snowmobile: [-540, -455, 30], golfcart: [-345, 290, 0], firetruck: [-194, -7, 90], police: [80, 213, 0], limo: [194, 7, 90],
    forklift: [300, -110, 0], garbage: [62, -8, 90], cart: [-18, 7, 90], bathtub: [-260, 60, 0], couch: [55, -420, 0], trashcan: [-63, -62, 90], hotdog: [-7, 66, 0], shoe: [-165, -600, 0], lawnmower: [-120, -460, 0], gokart: [384, -453, 90], tank: [-80, 450, 90], bumper: [500, -372, 0], skateboard: [-118, -40, 0], hoverboard: [-30, -48, 0], quad: [-496, -193, 90], unicycle: [330, -360, 0],
    boats: [[640, -100, 90, 'speed'], [660, 230, 90, 'jetski'], [640, 300, 90, 'yacht'], [648, -300, 90, 'pirate'], [-300, 22, 0, 'paddle'], [-320, 60, 0, 'paddle'], [660, 520, 90, 'banana'], [700, -40, 0, 'duckboat']],
    copters: [[-192, 136, 20.4], [420, 560, 0], [-728, 700, 0], [-400, 150, 0]], planes: [[330, 545, 0]], rocket: [-760, 760], balloon: [-148, 521], cannons: [[-260, -10, -90, 30], [600, 350, 90, 38], [-38, 32, 180, 36], [-697, -687, 90, 46], [520, -540, 90, 34], [795, 545, 90, 40]]
  };
  K.def('BubbleWorld', {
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
    K8.setPlaces && K8.setPlaces(PLACES); K8.heightOverride = (x, z) => groundAt(x, z); K8.hqSpawn = [PLACES[0].x - 3, 2.5, PLACES[0].z];
    const s8 = K8.state ? K8.state(rt) : {}; s8.city = { c: { police: c.police !== false }, stub: true };
    // map, HUD, prompt
    makeMap(rt, st);
    st.topEl = mk('div', 'k10-top'); st.worldEl = mk('span', 'pill', ''); st.worldEl.style.fontSize = '15px'; st.starsEl = mk('span', 'pill stars', ''); st.powerEl = mk('span', 'pill', ''); st.moneyEl = mk('span', 'pill', ''); st.topEl.append(st.worldEl, st.starsEl, st.powerEl, st.moneyEl); rt.kit.ui.appendChild(st.topEl);
    st.promptEl = mk('div', 'k10-prompt', mk('kbd', '', 'E'), mk('span', '', '')); st.promptEl.style.display = 'none'; rt.kit.ui.appendChild(st.promptEl);
    rt.scene.fog = new THREE.FogExp2(rt.scene.fog ? rt.scene.fog.color : new THREE.Color('#bfe3ff'), 0.0036);
    if (rt.camera.far < 900) { rt.camera.far = 900; rt.camera.updateProjectionMatrix(); }
    prepCull(rt, st);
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
    for (let i = 0; i < 10; i++) prop('beach', 590 + R() * 30, 230 + R() * 550);
    for (const [x, z] of st.hay) prop('hay', x, z);
    for (let k = 0; k < 12; k++) prop('crate', 0 + (k % 4) * 1.05, 30 + Math.floor(k / 4) * 1.05, Math.floor(k / 4) * 0.01);
    for (let k = 0; k < 16; k++) prop('crate', 420 + (k % 4) * 1.1, -60 + Math.floor(k / 4) * 1.1);
    for (let k = 0; k < 20; k++) prop('cone', -50 + k * 2.5, 60.5);
    for (let k = 0; k < 10; k++) prop('tire', 150 + R() * 30, 420 + R() * 20);
    for (const [x, z] of [[-30, 470], [-27, 470], [-28.5, 472.5], [200, 310], [203, 311], [-610, 440], [-612, 442], [415, -40], [418, -42], [10, 440], [-760, 740], [-757, 742], [480, 360], [-262, 160], [610, -120]]) prop('barrel', x, z);
    void THREE;
  }
  function barrelBoom(rt, st, p) {
    if (p.gone) return; p.gone = true; try { rt.world.removeBody(p.body); } catch (e) { /* */ } p.mesh.visible = false;
    const at = p.body.position; if (K8.boom) K8.boom(rt, at.x, at.y, at.z, 9, true);
    setTimeout(() => { if (!rt.world) return; p.gone = false; p.body.position.set(...p.home); p.body.velocity.set(0, 0, 0); p.body.angularVelocity.set(0, 0, 0); p.body.quaternion.set(0, 0, 0, 1); rt.world.addBody(p.body); p.mesh.visible = true; }, 60000);
  }
  // explosions knock over our people, cars and props too
  (K8.boomHooks || []).push((rt, x, y, z, radius) => {
    const st = rt.k10 && rt.k10.w; if (!st) return; const at = V3(x, y, z);
    for (const e of st.near) { const d = e.pos.distanceTo(at); if (d < radius * 1.3) { const dir = e.pos.clone().sub(at); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize(); knockEnt(rt, st, e, V3(dir.x * 12, 12, dir.z * 12), d < radius * 0.6); } }
    for (const c of st.cars) { const d = Math.hypot(c.x - x, c.z - z); if (d < radius * 1.3) knockCar(rt, c, (c.x - x) / (d || 1) * 14, (c.z - z) / (d || 1) * 14, 3.5); }
    for (const p of st.props) { if (p.gone) continue; const b = p.body, dx = b.position.x - x, dy = b.position.y - y + 1, dz = b.position.z - z, dd = Math.hypot(dx, dy, dz); if (dd < radius * 1.5) { const f = (1 - dd / (radius * 1.5)) * 20 / Math.max(1, b.mass * 0.15); b.wakeUp(); b.velocity.x += dx / dd * f; b.velocity.y += Math.abs(dy / dd) * f + f * 0.6; b.velocity.z += dz / dd * f; if (p.kind === 'barrel' && dd < radius * 0.8) setTimeout(() => barrelBoom(rt, st, p), 150 + Math.random() * 200); } }
  });

  /* ---------------- rides: E to hop on ---------------- */
  function startRide(rt, st, ride) {
    const o = rt.player, s9 = rt.k9; if (!o || !o.body || !s9) return;
    if (s9.rag && K9.endRagdoll) K9.endRagdoll(rt, true);
    const b = o.body, CANNON = C();
    st.riding = Object.assign(ride, { saved: { type: b.type, mask: b.collisionFilterMask, resp: b.collisionResponse } });
    b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.collisionFilterMask = 0; b.velocity.set(0, 0, 0);
    if (o.ctrl) o.ctrl.canMove = false;
    s9.ride = { feet: ride.seat().feet, yaw: ride.seat().yaw, mode: 'sit' };
    sfx(rt, 'pop'); toast(rt, ride.hint || 'Press E to hop off', 2);
  }
  function endRide(rt, st, keepPhysics) {
    const r = st.riding, o = rt.player, s9 = rt.k9; if (!r) return; st.riding = null; if (s9) s9.ride = null;
    if (r.onEnd) r.onEnd();
    if (!keepPhysics && o && o.body) { const b = o.body, sv = r.saved || {}; b.type = sv.type !== undefined ? sv.type : C().Body.DYNAMIC; b.collisionResponse = sv.resp !== undefined ? sv.resp : true; b.collisionFilterMask = sv.mask !== undefined ? sv.mask : -1; const p = r.seat().feet; b.position.set(p.x + 1.6, p.y + 1, p.z); b.velocity.set(0, 0, 0); if (o.ctrl) o.ctrl.canMove = true; }
  }
  K10.endRide = rt => { const st = rt.k10 && rt.k10.w; if (st) endRide(rt, st); };
  K.hooks.move = K.hooks.move || [];
  K.hooks.move.push((rt, dt) => {
    const st = rt.k10 && rt.k10.w; if (!st || !rt.player || !rt.player.body) return;
    const s9 = rt.k9, b = rt.player.body;
    if (st.riding) {
      if (s9 && s9.rag) { s9.saved = st.riding.saved; endRide(rt, st, true); return; }
      const sp = st.riding.seat(); b.position.set(sp.feet.x, sp.feet.y + 0.8, sp.feet.z); b.velocity.set(0, 0, 0); if (s9 && s9.ride) { s9.ride.feet = sp.feet; s9.ride.yaw = sp.yaw; }
      if (st.riding.control) st.riding.control(dt);
      return;
    }
    // conveyor belts carry you along
    if (st.conveyor) { const cv = st.conveyor, p = b.position, minx = Math.min(cv.a.x, cv.b.x), maxx = Math.max(cv.a.x, cv.b.x); if (p.x > minx && p.x < maxx && Math.abs(p.z - cv.a.z) < cv.w / 2 + 0.3 && p.y < 3.2) b.velocity.x += (Math.sign(cv.b.x - cv.a.x) * 4 - b.velocity.x) * Math.min(1, dt * 6); }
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
    if (!to || !rt.player) return; const fade = mk('div', 'k10-fade'); rt.kit.ui.appendChild(fade); setTimeout(() => fade.remove(), 1300); sfx(rt, 'whoosh');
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
  function striker(rt, st) { const strong = rt.k9 && rt.k9.power && rt.k9.power.id === 'slap' && rt.k9.power.until > rt.time; const k = strong ? 1 : Math.random() * 0.95; st.puck = { t: 0, k }; sfx(rt, 'punch'); setTimeout(() => { if (k > 0.9) { sfx(rt, 'bell'); banner(rt, '🔔 SUPER STRONG! +🪙20', 2); K.addMoney(rt, 20); } else toast(rt, pick(Math.random, ['Weak!', 'Meh.', 'Did you even try?', 'So close!']), 1.5); }, 600); }

  /* ---------------- every frame ---------------- */
  const CHAR_BUDGET = 22, CHAR_RANGE = 125;
  /* far-away things are hidden: the fog hides them anyway, and it keeps the game fast */
  function prepCull(rt, st) {
    const THREE = T(), VIEW = { chunk: 540, ground: 600, detail: 420, sign: 240 }, SMALL = { flower: 120, hydrant: 150, bin: 150, bollard: 120, phone: 150, vending: 150, bench: 170, crop: 170, mushroom: 170, barrel: 170, lamp: 260, bush: 220, rock: 300 };
    st.cull = [];
    for (const m of st.made) { const k = m.userData && m.userData.k10s; if (!k) continue; let c, r; if (m.isInstancedMesh || k === 'chunk' || k === 'ground') { const bs = m.isInstancedMesh ? m.boundingSphere : (m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)); if (!bs) continue; c = bs.center.clone().applyMatrix4(m.matrixWorld); r = bs.radius; } else { c = m.position.clone(); r = 8; } st.cull.push({ m, x: c.x, z: c.z, r, far: (k === 'detail' && SMALL[m.userData.k10t]) || VIEW[k] || 500 }); }
    st.movers = []; for (const m of st.made) if (m.userData && m.userData.k10mv) { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m); if (b.isEmpty()) continue; const cen = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()); st.movers.push({ m, off: cen.sub(m.position), r: sz.length() / 2 }); }
    st.vehicles = rt.objects.filter(o => !o.parent && ['Vehicle', 'Boat', 'Copter', 'Plane', 'RocketRide', 'HotAirBalloon', 'Launcher'].some(t => K.entry(o, t)));
  }
  function cullTick(rt, st) {
    const cp = rt.camera.getWorldPosition(new (T().Vector3)()), under = cp.x > 1200;
    for (const c of st.cull) { const d = Math.hypot(c.x - cp.x, c.z - cp.z) - c.r; c.m.visible = !under && d < c.far; }
    for (const mv of st.movers || []) { const p = mv.m.position, d = Math.hypot(p.x + mv.off.x - cp.x, p.z + mv.off.z - cp.z) - mv.r; mv.m.visible = !under && d < 470 && !mv.m.userData.hidden; }
    const drv = rt.kit.driving && rt.kit.driving.o;
    for (const o of st.vehicles || []) { if (o.destroyed) continue; const p = o.node.position, d = Math.hypot(p.x - cp.x, p.z - cp.z), vis = o === drv || (!under && d < 270); if (o.k10vis !== vis) { o.k10vis = vis; for (const ch of o.node.children) ch.visible = vis; } }
  }
  function worldTick(rt, st, dt) {
    const THREE = T(), me = ppos(rt), s9 = rt.k9 || {}, drv = rt.kit.driving, dv = drv && drv.o ? drv.o.node.getWorldPosition(new THREE.Vector3()) : null, dsp = drv ? Math.abs(drv.st.speed !== undefined ? drv.st.speed : drv.st.vel ? drv.st.vel.length() : 0) : 0;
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
    if (st.sea) { st.sea.position.x = me.x; st.sea.position.z = me.z; st.sea.position.y = SEA - 0.02 + Math.sin(rt.time * 0.8) * 0.06; st.sea.visible = me.x < 1200; }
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
      if (rd.wheel) { rd.wheel.rotation.z = t * 0.12; for (const cb of rd.cabins) { const a = cb.a + t * 0.12, x = rd.x + Math.cos(a) * rd.r, y = rd.hub.position.y + Math.sin(a) * rd.r; cb.g.position.set(x, y - 1.2, rd.z); moveBody(cb.body, x, y - 1.2, rd.z, null, dt); } }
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
    if (st.crusherHead) { const c = st.crusherHead, cyc = (t % 5) / 5, y = cyc < 0.6 ? 8 : cyc < 0.66 ? lerp(8, 1.4, (cyc - 0.6) / 0.06) : cyc < 0.8 ? 1.4 : lerp(1.4, 8, (cyc - 0.8) / 0.2); c.g.position.set(st.crusher.x, y, st.crusher.z); moveBody(c.body, st.crusher.x, y, st.crusher.z, null, dt); if (cyc > 0.62 && cyc < 0.66 && Math.abs(me.x - st.crusher.x) < 3 && Math.abs(me.z - st.crusher.z) < 1.6 && me.y < 3 && K9.startRagdoll && rt.time > (c.cd || 0)) { c.cd = rt.time + 3; K9.startRagdoll(rt, 2.5, 0, 2, 4, { ko: true }); banner(rt, '🥞 SQUASHED!', 1.6); sfx(rt, 'splat'); } if (cyc > 0.65 && cyc < 0.67 && me.distanceTo(c.g.position) < 60 && !c.thud) { c.thud = true; sfx(rt, 'bonk', 0.7, c.g.position); } if (cyc > 0.7) c.thud = false; }
    if (st.belt) { const cv = st.conveyor; for (const bb of st.belt) { bb.u = (bb.u + dt * 0.08) % 1; bb.m.position.set(lerp(cv.a.x, cv.b.x, bb.u), 1.8, cv.a.z); bb.m.rotation.y = bb.u * 3; } }
    // mega bomb fuses
    for (const b of st.bombs) { if (b.spark) b.spark.scale.setScalar(0.25 + Math.random() * 0.15 + (b.fuse ? 0.25 : 0)); if (b.fuse) { b.fuse -= dt; if ((b.beep = (b.beep || 0) - dt) <= 0) { b.beep = Math.max(0.1, b.fuse * 0.25); sfx(rt, 'blip', 1, V3(b.x, 3, b.z)); } if (b.fuse <= 0) megaBoom(rt, st, b); } if (b.cool && rt.time > b.cool) b.cool = 0; }
    // the volcano erupts now and then
    if (st.volcano && Math.hypot(me.x - st.volcano.x, me.z - st.volcano.z) < 380) { const v = st.volcano; v.next = v.next || t + 20; if (t > v.next) { v.next = t + 35 + Math.random() * 20; sfx(rt, 'bigboom', 0.6, V3(v.x, v.top, v.z)); banner(rt, '🌋 ERUPTION!', 1.6); for (let i = 0; i < 9; i++) { const m = K9.part(rt.scene, 's', '#ff6a00', [v.x, v.top + 2, v.z], 1.2 + Math.random(), null, 'glow'); const vel = V3((Math.random() - 0.5) * 30, 25 + Math.random() * 20, (Math.random() - 0.5) * 30); rt.k9 && rt.k9.fx.push(d2 => { vel.y -= 20 * d2; m.position.addScaledVector(vel, d2); if (m.position.y < groundAt(m.position.x, m.position.z) || m.position.y < SEA) { rt.scene.remove(m); if (K8.boom && m.position.distanceTo(me) < 120) K8.boom(rt, m.position.x, Math.max(m.position.y, SEA), m.position.z, 5, false); return false; } return true; }); } } }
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
    st.mapEl = mk('div', 'k10-map', base, top, mk('b', '', '')); st.mini = top; st.miniBase = base; rt.kit.ui.appendChild(st.mapEl);
  }
  const MINI_PX = 1.2, MINI_BASE = 300;

  function markers(rt, st) {
    const out = [], s8 = K8.state ? K8.state(rt) : {};
    if (s8.job && K8.jobTarget) { const tg = K8.jobTarget(rt); if (tg) out.push({ x: tg.x, z: tg.z, c: s8.job.phase === 'pickup' ? '#ffd166' : '#7bd389', big: true, icon: s8.job.phase === 'pickup' ? '📦' : '🏁' }); }
    if (s8.wp) out.push({ x: s8.wp.x, z: s8.wp.z, c: '#ff5a8a', big: true, icon: '📍' });
    for (const p of st.police) out.push({ x: p.x, z: p.z, c: Math.floor(performance.now() / 200) % 2 ? '#ff2d2d' : '#2d7dff' });
    if (rt.net) for (const [pid, av] of rt.net.avatars) { const r = rt.k9 && rt.k9.remotes.get(pid); out.push({ x: av.cur.x, z: av.cur.z, c: r ? r.ch.marker.color : '#ffffff', name: av.name, icon: r ? r.ch.marker.icon : '🙂', big: true }); }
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
    st.big = mk('div', 'k10-big', cv, mk('div', 'row', bWp, bDrop, bClose)); st.big.addEventListener('click', e => { if (e.target === st.big) bigMap(rt, st); });
    rt.kit.ui.appendChild(st.big); if (document.pointerLockElement) document.exitPointerLock();
  }
  K10.bigMap = rt => { const st = rt.k10 && rt.k10.w; if (st) bigMap(rt, st); };
  function hud(rt, st) {
    const s8 = K8.state ? K8.state(rt) : {}, stars = Math.floor(s8.heat || 0), s9 = rt.k9;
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
    amb.wind.g.gain.setTargetAtTime(under ? 0 : clamp((me.y - 20) / 60, 0, 1) * 0.14 + (rt.k9 && rt.k9.drop ? 0.12 : 0), t, 0.4);
    amb.city.g.gain.setTargetAtTime(under ? 0.02 : d === 'downtown' ? 0.07 : d === 'suburbs' || d === 'funfair' ? 0.03 : 0.012, t, 0.6);
    amb.drip.g.gain.setTargetAtTime(under ? 0.03 : 0, t, 0.5);
    const dr = rt.kit.driving, sp = dr ? Math.abs(dr.st.speed !== undefined ? dr.st.speed : dr.st.vel ? dr.st.vel.length() : 0) : 0;
    amb.eg.gain.setTargetAtTime(dr ? 0.05 + sp * 0.003 : 0, t, 0.15); amb.eng.frequency.setTargetAtTime((dr && dr.c && dr.c.copter ? 38 : 46) + sp * 5, t, 0.1);
    if (!under && (d === 'forest' || d === 'park' || d === 'farm' || d === 'suburbs') && Math.random() < dt * 0.4 && K9.SFX) { try { K9.sfx(rt, 'squeak', 0.12); } catch (e) { /* */ } }
  }
  function stopAmb() { if (!amb) return; try { for (const k of ['sea', 'wind', 'city', 'drip']) amb[k].s2.stop(); amb.eng.stop(); } catch (e) { /* */ } amb = null; }

  /* ---------------- keys ---------------- */
  K.hook('key', (rt, key) => {
    const st = rt.k10 && rt.k10.w; if (!st || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (rt.k9 && rt.k9.menu) return false;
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
  K.hook('dispose', rt => { if (rt.k10) { const st = rt.k10.w; if (st && st.big) st.big.remove(); rt.k10 = null; } stopSiren(); stopAmb(); });
  K.command((rt, def) => {
    def('megaBomb', () => { const st = rt.k10 && rt.k10.w; if (st && st.bombs[0]) lightBomb(rt, st, st.bombs[0]); }, { global: true });
    def('skyDropTo', (ctx, t, a) => { if (K9.startDrop) K9.startDrop(rt, +a[0], +a[1], 200); }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit10', fn: FizzKit10Module });
FizzKit10Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
