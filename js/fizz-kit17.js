/*!
 * Fizz Studio — kit 17: build your OWN kind of game, not just the templates.
 *  - 🌍 World Generator: Perlin-noise worlds from a SEED. Shapes, biomes, water, colours, and spawn rules for
 *    everything (what, where, how many, how clumped, how big, when). Ten kinds of trees, each with its own wood.
 *  - 🌾 Grass field: Muck-style swaying grass (instanced blades, wind, bends away from you).
 *  - 🕐 Clock: a time system (hours, days, seasons, an on-screen clock, messages every hour).
 *  - 🛡 Armour: equip helmets, chestplates, leggings and boots; they soak up damage.
 *  - ❤️ More Health options: invincibility time, hit flash, damage numbers, boss bar, death effects, drops.
 *  - 🎒 Inventory styles: controller (4 slots), radial, minimal, vertical… with whoosh / pop / slide animations.
 *  - 🪑 Placing things: a build menu for furniture (tables, chairs, chests, beds, lamps…), with a ghost preview.
 *  - 📦 Chests: store items, move them between your bag and the chest.
 *  - 🧱 Building mode: walls, floors, stairs and roofs on a grid, in wood, brick or metal (Fortnite style).
 *  - 🔧 Parts that used to live only inside templates: Lever, Scene door, Secret passage, Objective list.
 * Every part is opt-in: games that don't use them don't change. Free and open source (MIT).
 */
(function (root) {
'use strict';
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit17', fn: FizzKit17Module });
FizzKit17Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);

function FizzKit17Module(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  if (!K || !L || K.k17) return; K.k17 = true;
  const T = () => Fizz.THREE || (Fizz.libs && Fizz.libs.THREE) || window.THREE;
  const K17 = Fizz.Kit17 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const AU = () => Fizz.Audio;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style'); s.textContent = `
.k17-prompt{position:absolute;left:50%;top:58%;transform:translateX(-50%);background:#000b;color:#fff;padding:6px 12px;border-radius:10px;font:800 14px Nunito,sans-serif;pointer-events:none;display:none}
.k17-prompt b{background:#fff;color:#111;border-radius:5px;padding:0 6px;margin-right:6px}
.k17-clock{position:absolute;padding:6px 12px;border-radius:12px;background:#0009;color:#fff;font:800 16px "JetBrains Mono",monospace;pointer-events:none;display:flex;gap:8px;align-items:center}
.k17-clock svg{width:44px;height:44px}
.k17-num{position:absolute;font:900 20px Nunito,sans-serif;color:#fff;text-shadow:0 2px 0 #000,0 0 6px #000;pointer-events:none;transition:transform .9s ease-out,opacity .9s;white-space:nowrap}
.k17-boss{position:absolute;left:50%;top:18px;transform:translateX(-50%);width:min(520px,70%);text-align:center;color:#fff;font:400 20px "Lilita One",sans-serif;text-shadow:0 2px 0 #000;pointer-events:none}
.k17-boss .bar{height:16px;border-radius:10px;background:#0008;border:2px solid #fff;overflow:hidden;margin-top:4px}.k17-boss .bar i{display:block;height:100%;background:#ff3b3b;transition:width .25s}
.k17-armor{position:absolute;left:16px;bottom:86px;background:#0009;color:#fff;border-radius:12px;padding:4px 10px;font:800 15px Nunito,sans-serif;pointer-events:none}
.k17-panel{background:#fff7ec;color:#2a1a12;border-radius:20px;padding:18px;width:min(560px,94%);box-shadow:0 10px 0 rgba(0,0,0,.25);font-family:Nunito,sans-serif}
.k17-panel h2{margin:0 0 10px;font:400 26px "Lilita One",sans-serif}.k17-panel h3{margin:10px 0 6px;font:800 14px Nunito,sans-serif;color:#6b5446}
.k17-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:7px}
.k17-cell{background:#efe2cf;border-radius:12px;min-height:58px;display:grid;place-items:center;font-size:26px;position:relative;cursor:pointer;padding:4px;text-align:center}
.k17-cell small{font:800 11px Nunito,sans-serif;display:block}.k17-cell b{position:absolute;right:5px;bottom:2px;font:800 11px "JetBrains Mono",monospace}
.k17-cell:hover{background:#ffd8a8}.k17-cell.no{opacity:.45}
.k17-build{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);background:#000b;color:#fff;border-radius:12px;padding:6px 12px;font:800 13px Nunito,sans-serif;pointer-events:none;display:flex;gap:10px}
.k17-build span{opacity:.6}.k17-build span.on{opacity:1;color:#ffd166}
.k17-obj{position:absolute;right:16px;top:124px;background:#0009;color:#fff;border-radius:12px;padding:8px 12px;font:800 14px Nunito,sans-serif;pointer-events:none;max-width:320px}
.k17-obj div{margin:2px 0}.k17-obj .done{opacity:.6;text-decoration:line-through}
/* inventory styles */
.fzk-hotbar.k17-controller{display:grid;grid-template-columns:repeat(3,auto);grid-template-rows:repeat(3,auto);gap:4px;left:auto;right:24px;bottom:24px;transform:none}
.fzk-hotbar.k17-controller .fzk-slot{border-radius:50%}
.fzk-hotbar.k17-vertical{flex-direction:column;left:14px;bottom:50%;transform:translateY(50%)}
.fzk-hotbar.k17-minimal .fzk-slot{background:transparent!important;box-shadow:none!important;border:none!important}.fzk-hotbar.k17-minimal .fzk-slot.sel{background:#ffffff22!important;border-radius:10px}
.fzk-hotbar.k17-big .fzk-slot{transform:scale(1.25);margin:0 8px}
.fzk-hotbar.k17-radial{left:50%;bottom:50%;transform:translate(-50%,50%);width:0;height:0;display:block}
.fzk-hotbar.k17-radial .fzk-slot{position:absolute;transform:translate(-50%,-50%)}
.fzk-hotbar.k17-top{bottom:auto;top:14px}
.fzk-hotbar.k17-hide{opacity:0;transition:opacity .4s}.fzk-hotbar.k17-show{opacity:1;transition:opacity .2s}
@keyframes k17whoosh{0%{transform:translateY(40px) scale(.6);filter:blur(4px);opacity:0}60%{transform:translateY(-6px) scale(1.12);filter:blur(0)}100%{transform:none;opacity:1}}
@keyframes k17pop{0%{transform:scale(.4)}60%{transform:scale(1.3)}100%{transform:scale(1)}}
@keyframes k17slide{0%{transform:translateX(-30px);opacity:0}100%{transform:none;opacity:1}}
@keyframes k17bounce{0%,100%{transform:none}30%{transform:translateY(-14px)}60%{transform:translateY(0)}80%{transform:translateY(-5px)}}
@keyframes k17spin{0%{transform:rotate(-180deg) scale(.5)}100%{transform:none}}
.fzk-slot.k17a-whoosh>*{animation:k17whoosh .35s ease-out}.fzk-slot.k17a-pop{animation:k17pop .3s ease-out}.fzk-slot.k17a-slide>*{animation:k17slide .25s ease-out}.fzk-slot.k17a-bounce{animation:k17bounce .45s}.fzk-slot.k17a-spin>*{animation:k17spin .35s ease-out}
@keyframes k17barin{0%{transform:translate(-50%,80px);opacity:0}100%{transform:translate(-50%,0);opacity:1}}
.fzk-hotbar.k17-barin{animation:k17barin .35s ease-out}
`; document.head.appendChild(s);
  }

  /* =================================================================
   * 🎲 SEEDS & PERLIN NOISE
   * ================================================================= */
  function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const seedOf = v => { if (typeof v === 'number' && isFinite(v)) return Math.floor(v) >>> 0; const s = String(v == null ? '' : v); if (/^-?\d+$/.test(s.trim())) return (+s) >>> 0; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  /** classic improved Perlin noise with a seeded permutation */
  function Perlin(seed) {
    const r = mulberry(seed), p = new Uint8Array(512), q = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    for (let i = 0; i < 512; i++) p[i] = q[i & 255];
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const grad = (h, x, y, z) => { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : ((h & 15) === 12 || (h & 15) === 14) ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
    const n3 = (x, y, z) => {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
      const u = fade(x), v = fade(y), w = fade(z), A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
      return lerp(lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
        lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    };
    const fbm = (x, z, oct, pers, lac) => { let a = 1, f = 1, s = 0, m = 0; for (let i = 0; i < (oct || 4); i++) { s += a * n3(x * f, 0.37 + i * 1.7, z * f); m += a; a *= pers || 0.5; f *= lac || 2; } return s / m; };
    return { n3, n2: (x, y) => n3(x, y, 0.5), fbm };
  }
  K17.Perlin = Perlin; K17.mulberry = mulberry; K17.seedOf = seedOf;
  const RS = rt => rt.k17 || (rt.k17 = { seed: (Math.random() * 1e9) >>> 0 });
  K17.noise = rt => { const s = RS(rt); if (!s.perlin || s.perlinSeed !== s.seed) { s.perlin = Perlin(s.seed); s.perlinSeed = s.seed; } return s.perlin; };
  K17.rand = rt => { const s = RS(rt); if (!s.rng || s.rngSeed !== s.seed) { s.rng = mulberry(s.seed); s.rngSeed = s.seed; } return s.rng; };

  /* =================================================================
   * 🌲 TREES, ROCKS AND PLANTS (built from shapes, drawn instanced so thousands are fast)
   * ================================================================= */
  // ten kinds of wood: bark colour, leaf colour, shape, height, and what you get when you chop it
  const WOOD = {
    oak: { bark: '#6b4423', leaves: '#3f8f3a', shape: 'round', h: 1, log: 'Oak Log' },
    birch: { bark: '#e8e4d8', leaves: '#7cc05a', shape: 'tall', h: 1.15, log: 'Birch Log', spots: true },
    pine: { bark: '#5a3a22', leaves: '#24603a', shape: 'cone', h: 1.25, log: 'Pine Log' },
    spruce: { bark: '#4a3020', leaves: '#1f4d33', shape: 'cone', h: 1.5, log: 'Spruce Log' },
    darkoak: { bark: '#3b2414', leaves: '#2d5a1e', shape: 'wide', h: 0.9, log: 'Dark Oak Log' },
    cherry: { bark: '#5e2f2a', leaves: '#ffb7d5', shape: 'round', h: 0.95, log: 'Cherry Log' },
    maple: { bark: '#6d4c41', leaves: '#e8692e', shape: 'round', h: 1.05, log: 'Maple Log' },
    palm: { bark: '#a3794f', leaves: '#4caf50', shape: 'palm', h: 1.3, log: 'Palm Log' },
    jungle: { bark: '#7a5c2e', leaves: '#2e8b2e', shape: 'wide', h: 1.6, log: 'Jungle Log' },
    dead: { bark: '#5c544c', leaves: null, shape: 'dead', h: 0.9, log: 'Old Wood' }
  };
  K17.WOOD = WOOD;
  const KINDS = Object.keys(WOOD).map(k => 'tree:' + k).concat(['rock', 'boulder', 'bush', 'berrybush', 'flowers', 'mushroom', 'cactus', 'crystal', 'chest']);
  K17.KINDS = KINDS;
  /** a kind's parts: [{ geo, color, y offset }], made at size 1 */
  function kindParts(THREE, kind) {
    const parts = [];
    const add = (geo, color, extra) => parts.push(Object.assign({ geo, color }, extra || {}));
    if (kind.startsWith('tree:')) {
      const w = WOOD[kind.slice(5)] || WOOD.oak, H = 4 * w.h;
      const trunkH = w.shape === 'palm' ? H * 1.1 : w.shape === 'cone' ? H * 0.45 : H * 0.6;
      const trunk = new THREE.CylinderGeometry(w.shape === 'palm' ? 0.13 : 0.18, w.shape === 'palm' ? 0.22 : 0.28, trunkH, 7); trunk.translate(0, trunkH / 2, 0);
      if (w.shape === 'palm') { const pos = trunk.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setX(i, pos.getX(i) + Math.pow(y / trunkH, 2) * 0.8); } trunk.computeVertexNormals(); }
      add(trunk, w.bark, { trunk: true, radius: 0.3, height: trunkH });
      if (w.shape === 'round') { const g = new THREE.IcosahedronGeometry(H * 0.36, 1); g.translate(0, trunkH + H * 0.18, 0); add(g, w.leaves); const g2 = new THREE.IcosahedronGeometry(H * 0.26, 1); g2.translate(H * 0.2, trunkH + H * 0.05, H * 0.08); add(g2, w.leaves); }
      else if (w.shape === 'tall') { const g = new THREE.IcosahedronGeometry(H * 0.28, 1); g.scale(1, 1.5, 1); g.translate(0, trunkH + H * 0.15, 0); add(g, w.leaves); }
      else if (w.shape === 'wide') { const g = new THREE.IcosahedronGeometry(H * 0.42, 1); g.scale(1.3, 0.75, 1.3); g.translate(0, trunkH + H * 0.12, 0); add(g, w.leaves); }
      else if (w.shape === 'cone') { for (let i = 0; i < 3; i++) { const r = H * (0.36 - i * 0.09), g = new THREE.ConeGeometry(r, H * 0.42, 8); g.translate(0, trunkH * 0.7 + i * H * 0.24 + H * 0.2, 0); add(g, w.leaves); } }
      else if (w.shape === 'palm') { for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(0.25, 0.06, 1.8); g.translate(0, 0, 0.9); g.rotateX(0.35); g.rotateY(i * Math.PI / 3); g.translate(0.8, trunkH, 0); add(g, w.leaves); } }
      else if (w.shape === 'dead') { for (let i = 0; i < 3; i++) { const g = new THREE.CylinderGeometry(0.05, 0.09, 1.4, 5); g.translate(0, 0.7, 0); g.rotateZ(0.7 * (i % 2 ? 1 : -1)); g.rotateY(i * 2.1); g.translate(0, trunkH * 0.8, 0); add(g, w.bark); } }
      if (w.spots) { const g = new THREE.CylinderGeometry(0.285, 0.285, 0.12, 7); g.translate(0, trunkH * 0.4, 0); add(g, '#2b2b2b'); const g2 = g.clone(); g2.translate(0, trunkH * 0.25, 0); add(g2, '#2b2b2b'); }
    } else if (kind === 'rock' || kind === 'boulder') { const s = kind === 'boulder' ? 1.8 : 0.7; const g = new THREE.DodecahedronGeometry(s, 0); g.scale(1, 0.7, 1.1); g.translate(0, s * 0.35, 0); add(g, kind === 'boulder' ? '#7d7f84' : '#8d9096', { trunk: true, radius: s * 0.9, height: s * 1.2 }); }
    else if (kind === 'bush' || kind === 'berrybush') { const g = new THREE.IcosahedronGeometry(0.7, 1); g.scale(1.2, 0.8, 1.1); g.translate(0, 0.5, 0); add(g, '#3d8b37'); if (kind === 'berrybush') for (let i = 0; i < 6; i++) { const b = new THREE.SphereGeometry(0.09, 6, 5); const a = i * 1.05; b.translate(Math.cos(a) * 0.72, 0.6 + (i % 2) * 0.2, Math.sin(a) * 0.62); add(b, '#d62839'); } }
    else if (kind === 'flowers') { const cols = ['#ff6b9a', '#ffd166', '#c77dff', '#ffffff']; for (let i = 0; i < 4; i++) { const st = new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4); const a = i * 1.7, r = 0.25; st.translate(Math.cos(a) * r, 0.17, Math.sin(a) * r); add(st, '#3a7d2c'); const f = new THREE.SphereGeometry(0.07, 6, 4); f.translate(Math.cos(a) * r, 0.37, Math.sin(a) * r); add(f, cols[i]); } }
    else if (kind === 'mushroom') { const st = new THREE.CylinderGeometry(0.07, 0.09, 0.3, 6); st.translate(0, 0.15, 0); add(st, '#f1e6d0'); const cap = new THREE.SphereGeometry(0.22, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); cap.translate(0, 0.28, 0); add(cap, '#d62828'); }
    else if (kind === 'cactus') { const g = new THREE.CylinderGeometry(0.25, 0.28, 2.4, 8); g.translate(0, 1.2, 0); add(g, '#3a8a3a', { trunk: true, radius: 0.3, height: 2.4 }); const a = new THREE.CylinderGeometry(0.14, 0.14, 0.9, 6); a.translate(0.45, 1.3, 0); add(a, '#3a8a3a'); const b = new THREE.CylinderGeometry(0.14, 0.14, 0.4, 6); b.rotateZ(Math.PI / 2); b.translate(0.3, 0.9, 0); add(b, '#3a8a3a'); }
    else if (kind === 'crystal') { for (let i = 0; i < 3; i++) { const g = new THREE.OctahedronGeometry(0.35 + i * 0.1, 0); g.scale(0.6, 2, 0.6); g.rotateZ((i - 1) * 0.35); g.translate((i - 1) * 0.3, 0.6 + i * 0.1, 0); add(g, ['#9b5de5', '#4cc9f0', '#f15bb5'][i], { glow: true }); } }
    return parts;
  }
  K17.kindParts = kindParts;
  /** what you get when you gather a kind (E near it) */
  const GIVES = k => k.startsWith('tree:') ? (WOOD[k.slice(5)] || WOOD.oak).log : k === 'rock' || k === 'boulder' ? 'Stone' : k === 'berrybush' ? 'Berries' : k === 'bush' ? 'Sticks' : k === 'mushroom' ? 'Mushroom' : k === 'flowers' ? 'Flower' : k === 'cactus' ? 'Cactus' : k === 'crystal' ? 'Crystal' : 'Thing';
  const VERB = k => k.startsWith('tree:') ? 'Chop' : k === 'rock' || k === 'boulder' || k === 'crystal' ? 'Mine' : 'Pick';

  /* =================================================================
   * 🌍 WORLD GENERATOR
   * ================================================================= */
  const RULE_FIELDS = [
    { k: 'what', label: 'What', type: 'select', options: () => KINDS.map(k => [k, k.replace('tree:', '🌳 ')]).concat([['object', '🧩 An object or prefab (by name)']]) },
    { k: 'object', label: 'Object / prefab name', type: 'text', when: r => r.what === 'object' },
    { k: 'count', label: 'How many', type: 'number', step: 10, min: 0 },
    { k: 'minH', label: 'Lowest (0 = sea, 1 = peaks)', type: 'number', step: 0.05 },
    { k: 'maxH', label: 'Highest', type: 'number', step: 0.05 },
    { k: 'maxSlope', label: 'Steepest ground (°)', type: 'number', step: 5 },
    { k: 'biome', label: 'Biome', type: 'select', options: () => [['any', 'Anywhere'], ['forest', 'Forest / grass'], ['desert', 'Desert'], ['snow', 'Snow']] },
    { k: 'cluster', label: 'Clumping (0 even, 1 tight groups)', type: 'number', step: 0.1 },
    { k: 'spacing', label: 'Space between (m)', type: 'number', step: 0.5 },
    { k: 'scaleMin', label: 'Smallest size', type: 'number', step: 0.1 }, { k: 'scaleMax', label: 'Biggest size', type: 'number', step: 0.1 },
    { k: 'align', label: 'Tilt with the ground', type: 'bool' },
    { k: 'harvest', label: 'Can be gathered (E)', type: 'bool', text: 'Chop trees for wood, mine rocks for stone, pick berries…' },
    { k: 'gives', label: 'Gives (blank = automatic)', type: 'text', when: r => r.harvest },
    { k: 'when', label: 'Appears', type: 'select', options: () => [['', 'With the world'], ['message', 'When a message is sent'], ['night', 'At night (Clock)'], ['day', 'In the day (Clock)']] },
    { k: 'message', label: 'Message', type: 'text', when: r => r.when === 'message' }
  ];
  const newRule = (what, count, x) => Object.assign({ what, object: '', count, minH: 0.08, maxH: 0.75, maxSlope: 35, biome: 'any', cluster: 0.4, spacing: 2, scaleMin: 0.8, scaleMax: 1.3, align: false, harvest: true, gives: '', when: '', message: '' }, x || {});
  K.def('WorldGen', {
    label: 'World generator', cat: 'World', icon: '🌍', color: '#4caf50',
    desc: 'Makes a whole world from a SEED with Perlin noise: hills, mountains, islands, canyons… plus water, biomes, grass, and spawn rules for trees (10 wood types), rocks, plants, chests or your own objects. Same seed = same world.',
    defaults: { seed: '', size: 240, res: 128, height: 34, scale: 70, octaves: 5, roughness: 0.5, shape: 'hills', water: true, waterLevel: 0.22, waterColor: '#2f8fd8', biomes: true, biomeSize: 3,
      sand: '#e3cf8f', grass: '#5aa845', rock: '#7d7f84', snow: '#f4f7fb', desert: '#e8c27a', snowLine: 0.78, rockSlope: 38, lowPoly: false, collide: true,
      grassOn: true, grassCount: 40000, grassHeight: 0.55, grassBase: '#2f6b23', grassTip: '#a8d85a', wind: 1,
      gen: 'start', message: 'generate world', centre: true,
      rules: [newRule('tree:oak', 140, { biome: 'forest' }), newRule('tree:birch', 60, { biome: 'forest', cluster: 0.7 }), newRule('tree:pine', 90, { minH: 0.45, maxH: 0.8 }), newRule('tree:palm', 30, { minH: 0.22, maxH: 0.32, cluster: 0.2 }), newRule('rock', 120, { maxSlope: 60, harvest: true, scaleMin: 0.6, scaleMax: 1.6 }), newRule('bush', 120, { harvest: false, maxH: 0.6 }), newRule('flowers', 200, { harvest: false, cluster: 0.8, spacing: 1, maxH: 0.5 }), newRule('cactus', 40, { biome: 'desert' }), newRule('berrybush', 25, { maxH: 0.55 })] },
    fields: [
      { k: 'seed', label: 'Seed', type: 'text', hint: 'Blank = a new world every time. Type any number or word.' },
      { k: 'shape', label: 'Shape', type: 'select', options: () => [['hills', 'Rolling hills'], ['mountains', 'Mountains'], ['islands', 'Islands'], ['plains', 'Plains'], ['canyons', 'Canyons'], ['terraces', 'Terraces'], ['dunes', 'Dunes'], ['craters', 'Craters'], ['flat', 'Flat']] },
      { k: 'size', label: 'World size (m)', type: 'number', step: 20, min: 20 }, { k: 'res', label: 'Detail (16-256)', type: 'number', step: 16, min: 16 },
      { k: 'height', label: 'Height (m)', type: 'number', step: 2 }, { k: 'scale', label: 'Hill size (m)', type: 'number', step: 5, min: 5 },
      { k: 'octaves', label: 'Noise layers', type: 'number', step: 1, min: 1 }, { k: 'roughness', label: 'Roughness (0-1)', type: 'number', step: 0.05 },
      { k: 'water', label: 'Water', type: 'bool', text: 'Fill the low parts with water' }, { k: 'waterLevel', label: 'Water level (0-1)', type: 'number', step: 0.02, when: c => c.water }, { k: 'waterColor', label: 'Water colour', type: 'color', when: c => c.water },
      { k: 'biomes', label: 'Biomes', type: 'bool', text: 'Deserts, forests and snowy areas' }, { k: 'biomeSize', label: 'Biome size', type: 'number', step: 0.5, when: c => c.biomes },
      { k: 'grass', label: 'Grass colour', type: 'color' }, { k: 'sand', label: 'Sand colour', type: 'color' }, { k: 'desert', label: 'Desert colour', type: 'color', when: c => c.biomes }, { k: 'rock', label: 'Rock colour', type: 'color' }, { k: 'snow', label: 'Snow colour', type: 'color' },
      { k: 'snowLine', label: 'Snow above (0-1)', type: 'number', step: 0.05 }, { k: 'rockSlope', label: 'Rock on slopes steeper than (°)', type: 'number', step: 5 },
      { k: 'lowPoly', label: 'Low-poly look', type: 'bool' }, { k: 'collide', label: 'Solid ground', type: 'bool' },
      { k: 'grassOn', label: 'Swaying grass', type: 'bool', text: 'Muck-style grass that waves in the wind and bends away from you' },
      { k: 'grassCount', label: 'Grass blades (around you)', type: 'number', step: 5000, min: 0, when: c => c.grassOn }, { k: 'grassHeight', label: 'Grass height', type: 'number', step: 0.05, when: c => c.grassOn },
      { k: 'grassBase', label: 'Grass bottom colour', type: 'color', when: c => c.grassOn }, { k: 'grassTip', label: 'Grass tip colour', type: 'color', when: c => c.grassOn }, { k: 'wind', label: 'Wind', type: 'number', step: 0.1, when: c => c.grassOn },
      { k: 'gen', label: 'Make the world', type: 'select', options: () => [['start', 'When the game starts'], ['message', 'When a message is sent']] },
      { k: 'message', label: 'Message', type: 'text', when: c => c.gen === 'message' },
      { k: 'centre', label: 'Player starts on land', type: 'bool', text: 'Moves the player onto dry ground near the middle' },
      { k: 'gatherKey', label: 'Gather with', type: 'select', options: () => [['e', 'E key'], ['click', 'Clicking'], ['both', 'E or clicking']] },
      { k: 'toolPower', label: 'Tools matter', type: 'bool', text: 'Axes chop faster, rocks need a pickaxe, ores need a better pickaxe (Wood < Stone < Iron < Mithril)' },
      { k: 'rules', label: 'Spawn rules (what, where, how)', type: 'list', itemFields: RULE_FIELDS, addLabel: 'rule', add: () => newRule('tree:oak', 50) }
    ],
    init(rt, o, c, st) { st.c = c; if (c.gen !== 'message') K17.generate(rt, o, c, st); },
    update(rt, o, c, st, dt) {
      if (st.grass) { st.grass.material.userData.t && (st.grass.material.userData.t.value += dt); const at = st.grass.userData.at; if (at && rt.player && !rt.player.destroyed) { const p = rt.posOf(rt.player); if (Math.hypot(p.x - at.x, p.z - at.z) > st.grass.userData.step) st.grass.userData.refill(Math.round(p.x), Math.round(p.z)); } }
      harvestTick(rt, st, dt);
      pushOut(rt, st);
      // rules that only show at night / in the day (needs a Clock)
      const ck = rt.kit.clock; if (ck && st.ready) { const night = ck.h < 6 || ck.h >= 19; for (const R of st.rules) { if (R.rule.when !== 'night' && R.rule.when !== 'day') continue; const on = R.rule.when === 'night' ? night : !night; if (R.visible !== on) showRule(rt, R, on); } }
    },
    dispose(rt, o, c, st) { K17.clearWorld(rt, st); }
  });
  K.hook('message', (rt, m) => { for (const e of rt.kit.entries) if (e.c.type === 'WorldGen' && e.c.gen === 'message' && L.sameText(e.c.message, m)) K17.generate(rt, e.o, e.c, e.st); for (const e of rt.kit.entries) if (e.c.type === 'WorldGen' && e.st.ready) for (const r of e.st.rules || []) if (r.rule.when === 'message' && L.sameText(r.rule.message, m)) showRule(rt, r, true); });
  K17.clearWorld = function (rt, st) {
    for (const m of st.meshes || []) { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); }
    for (const b of st.bodies || []) try { rt.world.removeBody(b); } catch (e) { /* */ }
    for (const o of st.spawned || []) try { if (!o.destroyed) rt.destroyObj(o); } catch (e) { /* */ }
    st.meshes = []; st.bodies = []; st.spawned = []; st.rules = []; st.ready = false;
  };
  K17.generate = function (rt, o, c, st) {
    const THREE = T(), C = rt.CANNON; if (!THREE || !C) return;
    K17.clearWorld(rt, st);
    const seed = c.seed === '' || c.seed === undefined || c.seed === null ? (Math.random() * 1e9) >>> 0 : seedOf(c.seed);
    st.seed = seed; RS(rt).seed = seed; try { rt.vm.globals.set('worldSeed', seed); } catch (e) { /* */ }
    const P = Perlin(seed), rnd = mulberry(seed ^ 0x9e3779b9);
    const size = Math.max(20, +c.size || 240), res = clamp(Math.round(+c.res || 128), 16, 256), H = +c.height || 30, scale = Math.max(5, +c.scale || 70), oct = clamp(+c.octaves || 5, 1, 8), pers = clamp(+c.roughness || 0.5, 0.05, 0.95);
    const op = rt.posOf(o), step = size / res, half = size / 2;
    const shape = c.shape || 'hills';
    const h01 = (x, z) => {
      const nx = x / scale, nz = z / scale; let n = P.fbm(nx, nz, oct, pers) * 0.5 + 0.5;
      switch (shape) {
        case 'mountains': { const r = 1 - Math.abs(P.fbm(nx * 0.8, nz * 0.8, oct, pers) * 2); n = Math.pow(clamp(r, 0, 1), 2.2) * 0.85 + n * 0.15; break; }
        case 'islands': { const d = Math.hypot(x, z) / half; n = n * 1.25 - Math.pow(d, 2.2) * 0.9 - 0.05; break; }
        case 'plains': n = 0.3 + (n - 0.5) * 0.35; break;
        case 'canyons': { const r = Math.abs(P.fbm(nx * 0.7, nz * 0.7, 3, 0.5)); n = r < 0.08 ? 0.12 + r : 0.55 + n * 0.3; break; }
        case 'terraces': { const steps = 6; const s = n * steps, f = s - Math.floor(s); n = (Math.floor(s) + Math.pow(f, 4)) / steps; break; }
        case 'dunes': n = 0.3 + Math.abs(Math.sin((x * 0.9 + P.n2(nx, nz) * 30) / scale * 4)) * 0.25 * (0.5 + n); break;
        case 'craters': { const cr = Math.abs(P.n2(nx * 0.6, nz * 0.6)); n = 0.35 + n * 0.3 - (cr < 0.12 ? (0.12 - cr) * 2.5 : 0) + (cr > 0.12 && cr < 0.18 ? 0.08 : 0); break; }
        case 'flat': n = 0.3; break;
      }
      return clamp(n, 0, 1);
    };
    const biomeAt = (x, z) => { if (!c.biomes) return 'forest'; const t = P.fbm(x / (scale * (+c.biomeSize || 3)) + 31.7, z / (scale * (+c.biomeSize || 3)) - 12.3, 3, 0.5); return t > 0.18 ? 'desert' : t < -0.2 ? 'snow' : 'forest'; };
    // heights
    const N = res + 1, hs = new Float32Array(N * N);
    for (let iz = 0; iz <= res; iz++) for (let ix = 0; ix <= res; ix++) hs[iz * N + ix] = h01(-half + ix * step, -half + iz * step);
    const water = c.water ? clamp(+c.waterLevel || 0.22, 0, 1) : -1;
    st.size = size; st.res = res; st.H = H; st.hs = hs; st.op = { x: op.x, y: op.y, z: op.z }; st.water = water; st.biomeAt = biomeAt;
    const heightAt = (x, z) => { const fx = clamp((x - op.x + half) / step, 0, res), fz = clamp((z - op.z + half) / step, 0, res); const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(res, x0 + 1), z1 = Math.min(res, z0 + 1), tx = fx - x0, tz = fz - z0; const g = (a, b) => hs[b * N + a]; return ((g(x0, z0) * (1 - tx) + g(x1, z0) * tx) * (1 - tz) + (g(x0, z1) * (1 - tx) + g(x1, z1) * tx) * tz); };
    st.heightAt = (x, z) => op.y + heightAt(x, z) * H;
    const slopeAt = (x, z) => { const a = heightAt(x - step, z) * H, b = heightAt(x + step, z) * H, d = heightAt(x, z - step) * H, e = heightAt(x, z + step) * H; return Math.atan(Math.hypot(b - a, e - d) / (2 * step)) * 180 / Math.PI; };
    // mesh with colours by height, slope and biome
    const geo = new THREE.PlaneGeometry(size, size, res, res); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
    const CS = { sand: new THREE.Color(c.sand || '#e3cf8f'), grass: new THREE.Color(c.grass || '#5aa845'), rock: new THREE.Color(c.rock || '#7d7f84'), snow: new THREE.Color(c.snow || '#f4f7fb'), desert: new THREE.Color(c.desert || '#e8c27a') };
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), ix = Math.round((x + half) / step), iz = Math.round((z + half) / step), h = hs[clamp(iz, 0, res) * N + clamp(ix, 0, res)];
      pos.setY(i, h * H);
      const wx = x + op.x, wz = z + op.z, sl = slopeAt(wx, wz), bio = biomeAt(x, z);
      if (water >= 0 && h < water + 0.025) tmp.copy(CS.sand);
      else if (h > (+c.snowLine || 0.78) || bio === 'snow' && h > water + 0.06) tmp.copy(CS.snow);
      else if (sl > (+c.rockSlope || 38)) tmp.copy(CS.rock);
      else tmp.copy(bio === 'desert' ? CS.desert : CS.grass).offsetHSL(0, 0, (P.n2(x * 0.15, z * 0.15)) * 0.06);
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: !!c.lowPoly });
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(op.x, op.y, op.z); mesh.receiveShadow = true; mesh.userData.k17ground = true; rt.scene.add(mesh); st.meshes.push(mesh); st.ground = mesh;
    if (o.node.userData.mesh) o.node.userData.mesh.visible = false;
    // physics: a heightfield, the same way the Terrain part does it
    if (c.collide !== false) {
      const data = []; for (let ix = 0; ix <= res; ix++) { const col = []; for (let j = 0; j <= res; j++) { const iz = res - j; col.push(hs[iz * N + ix] * H); } data.push(col); }
      const body = new C.Body({ mass: 0 }); body.addShape(new C.Heightfield(data, { elementSize: step }));
      body.position.set(op.x - half, op.y, op.z + half); body.quaternion.setFromEuler(-Math.PI / 2, 0, 0); body.rto = o; rt.world.addBody(body); st.bodies.push(body);
    }
    // water
    if (water >= 0) {
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.6, size * 1.6), new THREE.MeshStandardMaterial({ color: c.waterColor || '#2f8fd8', transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.1 }));
      wm.rotation.x = -Math.PI / 2; wm.position.set(op.x, op.y + water * H, op.z); rt.scene.add(wm); st.meshes.push(wm); st.waterMesh = wm;
    }
    // spawn rules
    st.rules = []; st.solid = {};
    let colliders = 0;
    for (const rule of c.rules || []) {
      const what = rule.what || 'rock', count = clamp(+rule.count || 0, 0, 5000);
      const spots = [], grid = new Map(), sp = Math.max(0.3, +rule.spacing || 1.5), cell = k => Math.floor(k / sp);
      const minH = +rule.minH || 0, maxH = rule.maxH === undefined || rule.maxH === '' ? 1 : +rule.maxH, maxSl = +rule.maxSlope || 90, clump = clamp(+rule.cluster || 0, 0, 1);
      for (let tries = 0; tries < count * 12 && spots.length < count; tries++) {
        const x = (rnd() - 0.5) * size, z = (rnd() - 0.5) * size, wx = x + op.x, wz = z + op.z, h = heightAt(wx, wz);
        if (h < minH || h > maxH) continue;
        if (water >= 0 && h < water + 0.01) continue;
        if (slopeAt(wx, wz) > maxSl) continue;
        if (rule.biome && rule.biome !== 'any' && biomeAt(x, z) !== rule.biome) continue;
        if (clump > 0 && P.n2(x / 18 + 5.1, z / 18 - 3.3) < clump - 0.6) continue;
        const gx = cell(x), gz = cell(z); let near = false; for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1; b++) if (grid.has((gx + a) + ',' + (gz + b))) { near = true; break; }
        if (near) continue; grid.set(gx + ',' + gz, 1);
        const s = lerp(+rule.scaleMin || 1, +rule.scaleMax || 1, rnd());
        spots.push({ x: wx, z: wz, y: op.y + h * H, s, r: rnd() * Math.PI * 2, slope: rule.align ? new THREE.Vector3(heightAt(wx - 1, wz) - heightAt(wx + 1, wz), 2 / H, heightAt(wx, wz - 1) - heightAt(wx, wz + 1)).normalize() : null, alive: true });
      }
      const R = { rule, what, spots, meshes: [], visible: !rule.when };
      if (what === 'object' || what === 'chest') {
        R.objects = [];
        for (const p of spots.slice(0, 300)) { let made = null; try { if (what === 'chest') made = K17.placeBuiltin(rt, 'chest', new THREE.Vector3(p.x, p.y, p.z), p.r); else { made = rt.spawn(rule.object, new L.Vec(p.x, p.y + 0.5, p.z)); if (made) { rt.setYaw && rt.setYaw(made, p.r, 1); if (p.s !== 1) made.node.scale.multiplyScalar(p.s); } } } catch (e) { rt.log && rt.log('World generator: ' + e.message, 'warn'); break; } if (made) { R.objects.push(made); st.spawned.push(made); if (!R.visible) rt.setVisible(made, false); } }
      } else {
        const parts = kindParts(THREE, what), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
        for (const part of parts) {
          const im = new THREE.InstancedMesh(part.geo, new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.85, flatShading: true, emissive: part.glow ? new THREE.Color(part.color).multiplyScalar(0.5) : 0x000000 }), Math.max(1, spots.length));
          spots.forEach((p, i) => { q.setFromAxisAngle(up, p.r); if (p.slope) q.premultiply(new THREE.Quaternion().setFromUnitVectors(up, p.slope)); m4.compose(new THREE.Vector3(p.x, p.y - 0.05, p.z), q, new THREE.Vector3(p.s, p.s, p.s)); im.setMatrixAt(i, m4); });
          im.count = spots.length; im.castShadow = !!part.trunk || what.startsWith('tree'); im.receiveShadow = true; im.visible = R.visible; rt.scene.add(im); st.meshes.push(im); R.meshes.push(im);
          // solid trunks and rocks (not flowers or bushes)
          // trunks and rocks are solid, using a cheap grid check (no physics bodies, so big worlds stay fast)
          if (part.trunk && c.collide !== false) for (const p of spots) { p.rad = part.radius * p.s; p.top = p.y + part.height * p.s; colliders++; const key = Math.floor(p.x / 8) + ',' + Math.floor(p.z / 8); (st.solid[key] || (st.solid[key] = [])).push({ p, R }); }
        }
        R.gives = rule.gives || GIVES(what); R.verb = VERB(what); R.harvest = !!rule.harvest;
      }
      st.rules.push(R);
    }
    // grass
    if (c.grassOn !== false && (+c.grassCount || 0) > 0) st.grass = K17.makeGrass(rt, st, { follow: true, seed: seed, count: +c.grassCount, height: +c.grassHeight || 0.55, base: c.grassBase, tip: c.grassTip, wind: +c.wind, size, heightAt: st.heightAt, filter: (x, z) => { const h = heightAt(x, z); return !(water >= 0 && h < water + 0.03) && h < (+c.snowLine || 0.78) && biomeAt(x - op.x, z - op.z) === 'forest' && slopeAt(x, z) < (+c.rockSlope || 38); }, centre: op });
    st.ready = true;
    // put the player on dry land near the middle
    if (c.centre !== false && rt.player && !rt.player.destroyed) {
      let best = null; for (let r = 0; r < size / 2 && !best; r += step * 2) for (let a = 0; a < 16; a++) { const x = op.x + Math.cos(a / 16 * Math.PI * 2) * r, z = op.z + Math.sin(a / 16 * Math.PI * 2) * r, h = heightAt(x, z); if (h > water + 0.04 && slopeAt(x, z) < 25) { best = [x, z]; break; } }
      if (best) { rt.setWorldPos(rt.player, new L.Vec(best[0], st.heightAt(best[0], best[1]) + 1.6, best[1])); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); }
    }
    rt.vm.broadcast('world generated');
  };
  function showRule(rt, R, on) {
    R.visible = on;
    for (const m of R.meshes) m.visible = on;
    for (const p of R.spots) if (p.body) p.body.collisionResponse = on && p.alive;
    for (const o of R.objects || []) try { rt.setVisible(o, on); } catch (e) { /* */ }
  }
  /** keeps the player (and anything with a body that walks) out of tree trunks and rocks */
  function pushOut(rt, st) {
    if (!st.ready || !st.solid) return;
    const movers = [rt.player].concat((rt.kit.entries || []).filter(e => e.c.type === 'AIBrain').map(e => e.o));
    for (const o of movers) {
      if (!o || o.destroyed || !o.body) continue; const b = o.body.position, gx = Math.floor(b.x / 8), gz = Math.floor(b.z / 8), me = 0.4;
      for (let a = -1; a <= 1; a++) for (let c2 = -1; c2 <= 1; c2++) {
        const list = st.solid[(gx + a) + ',' + (gz + c2)]; if (!list) continue;
        for (const { p, R } of list) {
          if (!p.alive || !R.visible || b.y > p.top + 0.5 || b.y < p.y - 2) continue;
          const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), min = p.rad + me;
          if (d < min && d > 1e-4) { const k = (min - d) / d; b.x += dx * k; b.z += dz * k; const v = o.body.velocity, vn = (v.x * dx + v.z * dz) / d; if (vn < 0) { v.x -= vn * dx / d; v.z -= vn * dz / d; } }
        }
      }
    }
  }
  // ⛏ gathering: E near a tree / rock / bush
  function harvestTick(rt, st, dt) {
    if (!st.ready || !rt.player || rt.player.destroyed) return;
    st.ht = (st.ht || 0) - dt; if (st.ht > 0) return; st.ht = 0.12;
    const q = rt.posOf(rt.player); let best = null, bd = 9;
    if (st.near && st.near.p.alive && st.near.p.hits && (st.near.p.x - q.x) ** 2 + (st.near.p.z - q.z) ** 2 < 12) { best = st.near; bd = -1; }
    if (bd >= 0) for (const R of st.rules) { if (!R.harvest || !R.visible) continue; for (const p of R.spots) { if (!p.alive) continue; const d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2; if (d < bd && Math.abs(p.y - q.y) < 4) { bd = d; best = { R, p }; } } }
    st.near = best;
    css(); if (!st.prompt) { st.prompt = el('div', 'k17-prompt'); rt.kit.ui.appendChild(st.prompt); }
    if (best) { st.prompt.style.display = 'block'; st.prompt.innerHTML = ''; st.prompt.append(el('b', '', 'E'), document.createTextNode(best.R.verb + ' (' + best.R.gives + ')' + (best.p.hits ? ' ' + '●'.repeat(best.p.hits) : ''))); } else st.prompt.style.display = 'none';
    // grow back
    const now = rt.time; for (const R of st.rules) for (let i = 0; i < R.spots.length; i++) { const p = R.spots[i]; if (!p.alive && p.back && now > p.back) { p.alive = true; p.hits = 0; setInst(R, i, p, 1); if (p.body) p.body.collisionResponse = true; } }
  }
  function setInst(R, i, p, s) { const THREE = T(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r); if (p.slope) q.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.slope)); m4.compose(new THREE.Vector3(p.x, p.y - 0.05, p.z), q, new THREE.Vector3(p.s * s, p.s * s, p.s * s)); for (const m of R.meshes) { m.setMatrixAt(i, m4); m.instanceMatrix.needsUpdate = true; } }
  K.hook('key', (rt, key) => {
    if ((key !== 'e' && key !== 'mouse') || rt.kit.modal || rt.inputBlocked()) return false;
    if (key === 'mouse' && ((rt.kit.placer && rt.kit.placer.st.holding) || (rt.kit.builder && rt.kit.builder.st.on))) return false;
    for (const e of rt.kit.entries) {
      if (e.c.type !== 'WorldGen' || !e.st.near) continue;
      const gk = e.c.gatherKey || 'e'; if ((key === 'e' && gk === 'click') || (key === 'mouse' && gk === 'e')) continue;
      if (key === 'mouse') { const THREE = T(), cam = rt.pcam || rt.camera, f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())), cp = cam.getWorldPosition(new THREE.Vector3()), np = e.st.near.p; const d = new THREE.Vector3(np.x - cp.x, 0, np.z - cp.z).normalize(); f.y = 0; f.normalize(); if (f.dot(d) < 0.55) continue; }
      const { R, p } = e.st.near, i = R.spots.indexOf(p);
      p.hits = (p.hits || 0) + 1; AU() && AU().play('hit', 0.6);
      try { rt.burst(new L.Vec(p.x, p.y + 1, p.z), R.what.startsWith('tree') ? 'leaves' : 'dust'); } catch (er) { /* */ }
      setInst(R, i, p, p.hits % 2 ? 0.92 : 1);
      let need = R.what.startsWith('tree') ? 3 : R.what === 'boulder' ? 4 : R.what === 'rock' || R.what === 'crystal' ? 2 : 1;
      if (e.c.toolPower) {
        const tree = R.what.startsWith('tree'), rock = R.what === 'rock' || R.what === 'boulder' || R.what === 'crystal';
        if (tree) { const t = K17.toolTier(rt, 'axe'); need = t ? Math.max(1, 5 - t) : 6; }
        if (rock) { const t = K17.toolTier(rt, 'pickaxe'), want = R.what === 'rock' ? 1 : R.what === 'boulder' ? 2 : 3; if (t < want) { p.hits = Math.max(0, p.hits - 1); K.toast(rt, '⛏ You need a ' + ['', 'Wood', 'Stone', 'Iron'][want] + ' Pickaxe (or better) for this'); AU() && AU().play('buzz', 0.5); return true; } need = Math.max(1, 5 - t); }
      }
      if (p.hits >= need) {
        p.alive = false; p.back = rt.time + 60; setInst(R, i, p, 0.0001); if (p.body) p.body.collisionResponse = false;
        const n = R.what.startsWith('tree') ? 3 + Math.floor(Math.random() * 2) : R.what === 'boulder' ? 4 : 1 + Math.floor(Math.random() * 2);
        K.give(rt, R.gives, n, { icon: R.what.startsWith('tree') ? '🪵' : R.what === 'rock' || R.what === 'boulder' ? '🪨' : R.what === 'berrybush' ? '🫐' : R.what === 'crystal' ? '💎' : '🌿' });
        AU() && AU().play('pop'); rt.vm.broadcast('gathered'); rt.vm.broadcast('got ' + R.gives);
        try { if (rt.toast) rt.toast('+' + n + ' ' + R.gives); } catch (er) { /* */ }
      }
      return true;
    }
    return false;
  });
  /** best tool of a kind in the bag: 0 none, 1 wood, 2 stone, 3 iron, 4 mithril/gold/diamond */
  K17.toolTier = function (rt, kind) {
    let best = 0; const inv = K.inv(rt);
    for (const it of inv.items) { if (!it) continue; const n = it.name.toLowerCase(); const isPick = /pick ?axe/.test(n), isAxe = /\baxe\b/.test(n) && !isPick; if ((kind === 'axe' && !isAxe) || (kind === 'pickaxe' && !isPick)) continue; const t = /mithril|diamond|gold/.test(n) ? 4 : /iron|steel/.test(n) ? 3 : /stone/.test(n) ? 2 : 1; if (t > best) best = t; }
    return best;
  };
  K17.worldOf = rt => { const e = rt.kit && rt.kit.entries.find(e => e.c.type === 'WorldGen' && e.st.ready); return e ? e.st : null; };

  /* =================================================================
   * 🌾 GRASS (instanced blades with a wind + "bend away from the player" shader)
   * ================================================================= */
  K17.makeGrass = function (rt, st, o) {
    const THREE = T(), count = clamp(Math.round(o.count || 20000), 0, 200000), H = o.height || 0.5;
    const blade = new THREE.PlaneGeometry(0.11, 1, 1, 4); blade.translate(0, 0.5, 0);
    const bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) * (1 - y * 0.92)); }
    const nrm = blade.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    const tU = { value: 0 }, pU = { value: new THREE.Vector3(0, -999, 0) };
    mat.userData.t = tU;
    const base = new THREE.Color(o.base || '#2f6b23'), tip = new THREE.Color(o.tip || '#a8d85a'), wind = o.wind === undefined || isNaN(o.wind) ? 1 : o.wind;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uT = tU; sh.uniforms.uP = pU; sh.uniforms.uBase = { value: base }; sh.uniforms.uTip = { value: tip }; sh.uniforms.uWind = { value: wind };
      sh.vertexShader = 'uniform float uT; uniform vec3 uP; uniform float uWind; varying float vY;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vY = position.y;
        vec3 root = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float k = position.y * position.y;
        vec2 w = vec2(sin(uT * 1.7 + root.x * 0.35 + root.z * 0.2), cos(uT * 1.3 + root.z * 0.3)) * 0.28 * uWind;
        w += vec2(sin(uT * 0.6 + root.x * 0.05), 0.0) * 0.25 * uWind;
        vec2 away = root.xz - uP.xz; float d = length(away);
        vec2 push = d < 1.4 && abs(root.y - uP.y) < 2.5 ? normalize(away + 0.0001) * (1.4 - d) * 0.9 : vec2(0.0);
        vec3 off = vec3(w.x + push.x, -length(push) * 0.35, w.y + push.y) * k;
        mat3 gIm = mat3(instanceMatrix); float s2 = dot(gIm[0], gIm[0]);
        transformed += (transpose(gIm) * off) / max(s2, 0.0001);`);
      sh.fragmentShader = 'uniform vec3 uBase; uniform vec3 uTip; varying float vY;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(uBase * 0.7, uTip, smoothstep(0.0, 1.0, vY));');
    };
    const im = new THREE.InstancedMesh(blade, mat, Math.max(1, count));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = o.size || 100, c0 = o.centre || { x: 0, z: 0 };
    let n = 0; const r = Math.random;
    if (o.follow) {
      // a thick patch around the player that moves with them (blades sit on a fixed grid, so nothing jumps around)
      const per = o.per || 8, radius = Math.sqrt(count / per / Math.PI), seedB = o.seed || 7;
      const fill = (cx, cz) => {
        n = 0; const R2 = radius * radius, x0 = Math.floor(cx - radius), x1 = Math.ceil(cx + radius), z0 = Math.floor(cz - radius), z1 = Math.ceil(cz + radius);
        for (let gx = x0; gx <= x1 && n < count; gx++) for (let gz = z0; gz <= z1 && n < count; gz++) {
          if ((gx + 0.5 - cx) ** 2 + (gz + 0.5 - cz) ** 2 > R2) continue;
          const rr = mulberry((Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663) ^ seedB) >>> 0);
          for (let k = 0; k < per && n < count; k++) {
            const x = gx + rr(), z = gz + rr(), sz = rr(), rot = rr();
            if (o.filter && !o.filter(x, z)) continue;
            const y = o.heightAt ? o.heightAt(x, z) : (c0.y || 0), s2 = H * (0.6 + sz * 0.8);
            q.setFromAxisAngle(up, rot * Math.PI * 2); m4.compose(new THREE.Vector3(x, y - 0.02, z), q, new THREE.Vector3(s2 * 0.9 + 0.2, s2, s2 * 0.9 + 0.2)); im.setMatrixAt(n++, m4);
          }
        }
        im.count = n; im.instanceMatrix.needsUpdate = true; im.userData.at = { x: cx, z: cz };
      };
      im.userData.refill = fill; im.userData.step = Math.max(3, radius * 0.25);
      const p0 = rt.player && !rt.player.destroyed ? rt.posOf(rt.player) : c0; fill(Math.round(p0.x), Math.round(p0.z));
    } else
    for (let tries = 0; tries < count * 3 && n < count; tries++) {
      const x = c0.x + (r() - 0.5) * size, z = c0.z + (r() - 0.5) * size;
      if (o.filter && !o.filter(x, z)) continue;
      const y = o.heightAt ? o.heightAt(x, z) : (c0.y || 0); const s = H * (0.6 + r() * 0.8);
      q.setFromAxisAngle(up, r() * Math.PI * 2); m4.compose(new THREE.Vector3(x, y - 0.02, z), q, new THREE.Vector3(s * 0.9 + 0.2, s, s * 0.9 + 0.2)); im.setMatrixAt(n++, m4);
    }
    if (!o.follow) im.count = n;
 im.frustumCulled = false; im.receiveShadow = true; rt.scene.add(im); st.meshes.push(im);
    im.onBeforeRender = () => { if (rt.player && !rt.player.destroyed) { const p = rt.posOf(rt.player); pU.value.set(p.x, p.y - 0.9, p.z); } };
    return im;
  };
  K.def('GrassField', {
    label: 'Grass field', cat: 'World', icon: '🌾', color: '#7cb342',
    desc: 'Lots of swaying grass blades on this area (its size is the box). It waves in the wind and bends away when you walk through it, like in Muck. Grows on top of whatever ground is under it.',
    defaults: { count: 15000, height: 0.55, base: '#2f6b23', tip: '#a8d85a', wind: 1 },
    fields: [{ k: 'count', label: 'Blades', type: 'number', step: 1000, min: 0 }, { k: 'height', label: 'Height', type: 'number', step: 0.05 }, { k: 'base', label: 'Bottom colour', type: 'color' }, { k: 'tip', label: 'Tip colour', type: 'color' }, { k: 'wind', label: 'Wind', type: 'number', step: 0.1 }],
    init(rt, o, c, st) {
      const THREE = T(), C = rt.CANNON; st.meshes = [];
      const box = new THREE.Box3().setFromObject(o.node), sz = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      if (o.node.userData.mesh) o.node.userData.mesh.visible = false;
      const groundY = (x, z) => { const w = K17.worldOf(rt); if (w) return w.heightAt(x, z); if (!C || !rt.world) return box.min.y; const r = new C.RaycastResult(); rt.world.raycastClosest(new C.Vec3(x, box.max.y + 20, z), new C.Vec3(x, box.min.y - 20, z), { skipBackfaces: true, collisionFilterMask: ~2 }, r); return r.hasHit ? r.hitPointWorld.y : box.min.y; };
      const S = Math.max(sz.x, sz.z);
      st.mesh = K17.makeGrass(rt, st, { count: c.count, height: +c.height || 0.5, base: c.base, tip: c.tip, wind: +c.wind, size: S, heightAt: groundY, centre: { x: mid.x, z: mid.z }, filter: (x, z) => Math.abs(x - mid.x) <= sz.x / 2 && Math.abs(z - mid.z) <= sz.z / 2 });
    },
    update(rt, o, c, st, dt) { if (st.mesh) st.mesh.material.userData.t.value += dt; },
    dispose(rt, o, c, st) { for (const m of st.meshes || []) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } }
  });

  /* =================================================================
   * 🕐 CLOCK: the time system
   * ================================================================= */
  K.def('Clock', {
    label: 'Clock (time system)', cat: 'World', icon: '🕐', color: '#ffb347',
    desc: 'Game time: hours, days and seasons. Sends "hour 7", "morning", "noon", "evening", "midnight", "new day" and "season Summer". Can show a clock, and moves the Day & night sun if you have one. Code: hour(), minute(), day(), setTime 18.',
    defaults: { minutes: 10, start: 8, startDay: 1, seasons: false, seasonDays: 7, seasonNames: 'Spring, Summer, Autumn, Winter', show: 'digital', corner: 'top-right', twelve: false, hourly: true, pauseInCutscenes: true },
    fields: [
      { k: 'minutes', label: 'A day lasts (real minutes)', type: 'number', step: 1, min: 0.1 }, { k: 'start', label: 'Starts at (hour)', type: 'number', step: 1 }, { k: 'startDay', label: 'Starting day', type: 'number', step: 1 },
      { k: 'show', label: 'Clock on screen', type: 'select', options: () => [['none', 'None'], ['digital', 'Digital'], ['analog', 'Clock face'], ['both', 'Both'], ['sun', 'Sun / moon icon']] },
      { k: 'corner', label: 'Where', type: 'select', options: () => [['top-right', 'Top right'], ['top-left', 'Top left'], ['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['top', 'Top middle']], when: c => c.show !== 'none' },
      { k: 'twelve', label: '12-hour clock (AM/PM)', type: 'bool' }, { k: 'hourly', label: 'Send a message every hour', type: 'bool' },
      { k: 'seasons', label: 'Seasons', type: 'bool' }, { k: 'seasonDays', label: 'Days per season', type: 'number', step: 1, when: c => c.seasons }, { k: 'seasonNames', label: 'Season names', type: 'text', when: c => c.seasons },
      { k: 'pauseInCutscenes', label: 'Stop the clock in cutscenes', type: 'bool' }
    ],
    init(rt, o, c, st) { st.h = ((+c.start || 0) % 24 + 24) % 24; st.day = +c.startDay || 1; st.speed = 1; st.paused = false; st.lastH = Math.floor(st.h); rt.kit.clock = st; st.c = c; css(); if (c.show && c.show !== 'none') { st.ui = el('div', 'k17-clock'); const cr = c.corner || 'top-right'; Object.assign(st.ui.style, cr === 'top-right' ? { top: '64px' } : cr.includes('top') ? { top: cr === 'top' ? '56px' : '14px' } : { bottom: '90px' }, cr.includes('left') ? { left: '14px' } : cr === 'top' ? { left: '50%', transform: 'translateX(-50%)' } : { right: '14px' }); if (cr === 'top-left') st.ui.style.top = '150px'; rt.kit.ui.appendChild(st.ui); } },
    update(rt, o, c, st, dt) {
      if (st.paused || (c.pauseInCutscenes !== false && rt.kit.cine)) return;
      const before = st.h; st.h += dt * st.speed * 24 / (Math.max(0.1, +c.minutes || 10) * 60);
      if (st.h >= 24) { st.h -= 24; st.day++; rt.vm.broadcast('new day'); rt.vm.broadcast('day ' + st.day); if (c.seasons) { const sd = Math.max(1, +c.seasonDays || 7); if ((st.day - 1) % sd === 0) rt.vm.broadcast('season ' + seasonName(c, st)); } }
      const hh = Math.floor(st.h);
      if (hh !== st.lastH) { st.lastH = hh; if (c.hourly !== false) rt.vm.broadcast('hour ' + hh); const named = { 6: 'morning', 12: 'noon', 18: 'evening', 0: 'midnight' }[hh]; if (named) rt.vm.broadcast(named); }
      void before;
      if (rt.k5d) rt.k5d.hour = st.h; // drive Day & night
      if (st.ui) drawClock(st, c);
    },
    dispose(rt, o, c, st) { if (st.ui) st.ui.remove(); if (rt.kit.clock === st) rt.kit.clock = null; }
  });
  const seasonName = (c, st) => { const names = String(c.seasonNames || 'Spring, Summer, Autumn, Winter').split(',').map(s => s.trim()).filter(Boolean); const sd = Math.max(1, +c.seasonDays || 7); return names[Math.floor((st.day - 1) / sd) % names.length] || ''; };
  function clockText(st, c) { const h = Math.floor(st.h), m = Math.floor((st.h - h) * 60); const mm = String(m).padStart(2, '0'); if (c.twelve) return ((h % 12) || 12) + ':' + mm + (h < 12 ? ' AM' : ' PM'); return String(h).padStart(2, '0') + ':' + mm; }
  function drawClock(st, c) {
    const t = clockText(st, c), mode = c.show; const key = t + '|' + st.day;
    if (st.drawn === key) return; st.drawn = key; st.ui.innerHTML = '';
    if (mode === 'analog' || mode === 'both') { const h = st.h % 12, m = (st.h % 1) * 60; const ah = (h / 12) * 360, am = m / 60 * 360; st.ui.insertAdjacentHTML('beforeend', `<svg viewBox="-22 -22 44 44"><circle r="20" fill="#fff" stroke="#333" stroke-width="2"/><line x1="0" y1="0" x2="0" y2="-10" stroke="#222" stroke-width="3" stroke-linecap="round" transform="rotate(${ah})"/><line x1="0" y1="0" x2="0" y2="-16" stroke="#e63946" stroke-width="2" stroke-linecap="round" transform="rotate(${am})"/></svg>`); }
    if (mode === 'sun') st.ui.append(el('span', '', st.h >= 6 && st.h < 18 ? '☀️' : '🌙'));
    if (mode === 'digital' || mode === 'both' || mode === 'sun') st.ui.append(el('span', '', t));
    st.ui.append(el('span', '', 'Day ' + st.day + (c.seasons ? ' · ' + seasonName(c, st) : '')));
  }

  /* =================================================================
   * 🛡 ARMOUR
   * ================================================================= */
  const SLOTS = ['head', 'chest', 'legs', 'feet', 'shield', 'ring'];
  const SLOT_ICON = { head: '⛑', chest: '🦺', legs: '👖', feet: '🥾', shield: '🛡', ring: '💍' };
  (function addItemFields() {
    const it = K.specs.Item; if (!it || it.k17) return; it.k17 = true;
    it.fields.push({ k: 'armorSlot', label: 'Armour slot', type: 'select', options: () => [['', 'Not armour']].concat(SLOTS.map(s => [s, SLOT_ICON[s] + ' ' + s])) }, { k: 'armorPoints', label: 'Armour points', type: 'number', step: 1, min: 0, when: c => !!c.armorSlot });
    const use = it.fields.find(f => f.k === 'use'); if (use && typeof use.options === 'function') { const o0 = use.options; use.options = () => o0().concat([['armor', 'Wear it (armour)']]); }
  })();
  const ARM = rt => { const g = rt.vm.globals; if (!g.has('__armor')) g.set('__armor', {}); return g.get('__armor'); };
  K17.armorPoints = rt => Object.values(ARM(rt)).reduce((a, x) => a + (+x.pts || 0), 0);
  /** armour you crafted (no Item part): work out the slot and points from its name */
  K17.armorGuess = function (name) {
    const n = String(name).toLowerCase(); const slot = /helmet|helm|hat|cap|hood/.test(n) ? 'head' : /chest|shirt|tunic|plate/.test(n) ? 'chest' : /legging|pants|trousers/.test(n) ? 'legs' : /boots|shoes/.test(n) ? 'feet' : /shield/.test(n) ? 'shield' : /\bring\b/.test(n) ? 'ring' : null;
    if (!slot) return null; const mat = /mithril|diamond/.test(n) ? 3 : /iron|steel/.test(n) ? 2 : /gold/.test(n) ? 1.6 : /leather|hide|wolf/.test(n) ? 1.2 : 1;
    return { slot, pts: Math.round(({ head: 6, chest: 10, legs: 8, feet: 4, shield: 8, ring: 3 })[slot] * mat) };
  };
  K17.equip = function (rt, name) {
    const def = K.itemDef(rt, name), guess = !def.armorSlot ? K17.armorGuess(name) : null; const slot = def.armorSlot || (guess && guess.slot) || 'chest', pts = +def.armorPoints || (guess && guess.pts) || 5;
    if (!K.take(rt, name, 1)) return false;
    const a = ARM(rt); if (a[slot]) K.give(rt, a[slot].name, 1);
    a[slot] = { name, pts }; AU() && AU().play('reload', 0.6); K.toast(rt, SLOT_ICON[slot] + ' ' + name + ' (+' + pts + ' armour)');
    rt.vm.broadcast('equipped ' + name); rt.kit.armorDirty = true; return true;
  };
  K17.unequip = function (rt, slot) { const a = ARM(rt); if (!a[slot]) return false; K.give(rt, a[slot].name, 1); delete a[slot]; rt.kit.armorDirty = true; return true; };
  const use0 = K.useItem;
  K.useItem = function (rt, name) { const def = K.itemDef(rt, name); if (def.use === 'armor' || (def.armorSlot && (!def.use || def.use === 'none')) || (rt.kit.armorComp && (!def.use || def.use === 'none') && K17.armorGuess(name))) { K17.equip(rt, name); return; } return use0.apply(this, arguments); };
  K.def('Armor', {
    label: 'Armour', cat: 'Combat', icon: '🛡️', color: '#90a4ae',
    desc: 'Lets this character wear armour items (helmet, chestplate, leggings, boots, shield, ring). Armour soaks up damage. Make an Item with an "Armour slot", pick it up, then use it (right-click) to wear it. Press K to see what you\'re wearing.',
    defaults: { formula: 'percent', hud: true, key: 'k', start: [] },
    fields: [{ k: 'formula', label: 'Armour works by', type: 'select', options: () => [['percent', 'Less damage the more you wear (100 points = half damage)'], ['flat', 'Takes away its points from every hit']] }, { k: 'hud', label: 'Show armour on screen', type: 'bool' }, { k: 'key', label: 'Armour screen key', type: 'text' }],
    init(rt, o, c, st) { rt.kit.armorComp = c; rt.kit.armorObj = o; css(); if (c.hud !== false) { st.hud = el('div', 'k17-armor'); rt.kit.ui.appendChild(st.hud); } rt.kit.armorDirty = true; },
    update(rt, o, c, st) { if (st.hud && rt.kit.armorDirty) { rt.kit.armorDirty = false; const p = K17.armorPoints(rt); st.hud.textContent = '🛡 ' + p; st.hud.style.display = p ? '' : 'none'; } },
    dispose(rt, o, c, st) { if (st.hud) st.hud.remove(); }
  });
  K.hook('key', (rt, key) => {
    const c = rt.kit.armorComp; if (!c || rt.kit.modal || key !== L.normalizeKey(c.key || 'k')) return false;
    const box = el('div', 'k17-panel'); box.appendChild(el('h2', '', '🛡 Armour: ' + K17.armorPoints(rt)));
    const grid = el('div', 'k17-grid'); const a = ARM(rt);
    for (const sl of SLOTS) { const cell = el('div', 'k17-cell' + (a[sl] ? '' : ' no')); cell.append(document.createTextNode(SLOT_ICON[sl]), el('small', '', a[sl] ? a[sl].name + ' +' + a[sl].pts : sl)); cell.onclick = () => { if (K17.unequip(rt, sl)) { m.close(); } }; grid.appendChild(cell); }
    box.append(grid, el('h3', '', 'Click a piece to take it off. Use an armour item from your bag to wear it.'));
    const m = K.openModal(rt, box, { onKey: k => { if (k === L.normalizeKey(c.key || 'k')) { m.close(); return true; } return false; } });
    return true;
  });

  /* =================================================================
   * ❤️ MORE HEALTH OPTIONS (all off unless you set them)
   * ================================================================= */
  (function addHealthFields() {
    const hs = K.specs.Health; if (!hs || hs.k17) return; hs.k17 = true;
    hs.fields.push(
      { k: 'invincible', label: 'Safe after a hit (s)', type: 'number', step: 0.1, min: 0 },
      { k: 'flash', label: 'Flash colour when hit', type: 'color' },
      { k: 'numbers', label: 'Damage numbers', type: 'bool', text: 'Little numbers pop up when it gets hurt' },
      { k: 'knockback', label: 'Knock back when hit', type: 'number', step: 1, min: 0 },
      { k: 'hitFx', label: 'Hit effect', type: 'select', options: () => [['', 'None'], ['sparks', 'Sparks'], ['dust', 'Dust'], ['magic', 'Magic'], ['confetti', 'Confetti'], ['smoke', 'Smoke']] },
      { k: 'barStyle', label: 'Health bar', type: 'select', options: () => [['', 'Above it (when hurt)'], ['boss', 'Big boss bar at the top'], ['hidden', 'Hidden']] },
      { k: 'barColor', label: 'Bar colour', type: 'color' },
      { k: 'bossName', label: 'Boss name', type: 'text', when: c => c.barStyle === 'boss' },
      { k: 'deathFx', label: 'Death effect', type: 'select', options: () => [['', 'Normal'], ['fade', 'Fade away'], ['shrink', 'Shrink away'], ['spin', 'Spin and shrink'], ['launch', 'Fly up into the sky'], ['confetti', 'Burst of confetti']] },
      { k: 'deathSound', label: 'Death sound', type: 'sound' },
      { k: 'drop', label: 'Drops item', type: 'text', hint: 'An item name, like Gold' }, { k: 'dropAmount', label: 'How many', type: 'number', step: 1, min: 1, when: c => !!c.drop },
      { k: 'spawnOnDeath', label: 'Spawns on death', type: 'text', hint: 'An object or prefab name' }
    );
  })();
  const dmg0 = K.damage;
  K.damage = function (rt, o, amount) {
    if (!o || o.destroyed) return dmg0.apply(this, arguments);
    const he = K.entry(o, 'Health'), c = he && he.c, st = he && he.st;
    // armour
    if (amount > 0 && rt.kit.armorComp && (o === rt.kit.armorObj || (o.isPlayer && rt.kit.armorObj && rt.kit.armorObj.isPlayer))) { const p = K17.armorPoints(rt); if (p > 0) amount = rt.kit.armorComp.formula === 'flat' ? Math.max(1, amount - p) : amount * 100 / (100 + p); }
    if (!he || amount <= 0) return dmg0.call(this, rt, o, amount);
    if (+c.invincible && st.safeUntil && rt.time < st.safeUntil) return;
    const before = st.hp, fx = c.deathFx, wouldDie = before - amount <= 0 && !st.dead;
    const custom = wouldDie && fx && !o.isPlayer && (c.onDeath === 'destroy' || c.onDeath === 'explode' || !c.onDeath);
    const od = c.onDeath; if (custom) c.onDeath = 'nothing';
    try { dmg0.call(this, rt, o, amount); } finally { if (custom) c.onDeath = od; }
    const took = before - st.hp; if (took <= 0) return;
    if (+c.invincible) st.safeUntil = rt.time + +c.invincible;
    if (c.flash) flashObj(o, c.flash);
    if (c.numbers) floatNum(rt, o, Math.round(took));
    if (c.hitFx) try { rt.burst(rt.posOf(o).add(new L.Vec(0, 0.8, 0)), c.hitFx); } catch (e) { /* */ }
    if (+c.knockback && rt.player && o.body && !o.isPlayer) { const p = rt.posOf(o), q = rt.posOf(rt.player); const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1; o.body.velocity.set(dx / l * c.knockback, Math.min(6, c.knockback * 0.4), dz / l * c.knockback); }
    if (st.hp <= 0) {
      if (c.deathSound) AU() && AU().play(c.deathSound);
      const p = rt.posOf(o);
      if (c.drop) { for (let i = 0; i < Math.max(1, +c.dropAmount || 1); i++) dropPickup(rt, c.drop, new L.Vec(p.x + (Math.random() - 0.5), p.y + 0.4, p.z + (Math.random() - 0.5))); }
      if (c.spawnOnDeath) try { rt.spawn(c.spawnOnDeath, p); } catch (e) { rt.log && rt.log(e.message, 'warn'); }
      if (custom) deathAnim(rt, o, fx, od);
    }
  };
  function flashObj(o, color) { const THREE = T(); const ms = []; o.node.traverse(n => { if (n.isMesh && n.material && n.material.emissive) ms.push([n.material, n.material.emissive.clone()]); }); for (const [m] of ms) m.emissive.set(color); setTimeout(() => { for (const [m, e] of ms) m.emissive.copy(e); }, 120); void THREE; }
  function floatNum(rt, o, n) {
    css(); const THREE = T(), v = o.node.getWorldPosition(new THREE.Vector3()); v.y += 1.6; v.project(rt.camera); const r = rt.canvas.getBoundingClientRect(); if (v.z > 1) return;
    const d = el('div', 'k17-num', '-' + n); d.style.left = ((v.x * 0.5 + 0.5) * r.width) + 'px'; d.style.top = ((-v.y * 0.5 + 0.5) * r.height) + 'px'; rt.kit.ui.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'translateY(-50px) scale(1.3)'; d.style.opacity = '0'; }); setTimeout(() => d.remove(), 950);
  }
  function deathAnim(rt, o, fx, od) {
    const t0 = rt.time, s0 = o.node.scale.clone(), p0 = o.node.position.clone();
    if (o.body) o.body.collisionResponse = false;
    if (fx === 'confetti') { try { rt.burst(rt.posOf(o), 'confetti'); } catch (e) { /* */ } rt.destroyObj(o); return; }
    const mats = []; o.node.traverse(n => { if (n.isMesh && n.material) { n.material = n.material.clone(); n.material.transparent = true; mats.push(n.material); } });
    const tick = () => {
      if (o.destroyed) return; const k = clamp((rt.time - t0) / 0.8, 0, 1);
      if (fx === 'fade') mats.forEach(m => { m.opacity = 1 - k; });
      if (fx === 'shrink' || fx === 'spin') o.node.scale.copy(s0).multiplyScalar(Math.max(0.001, 1 - k));
      if (fx === 'spin') o.node.rotation.y += 0.4;
      if (fx === 'launch') { o.node.position.y = p0.y + k * k * 25; o.node.rotation.z += 0.3; }
      if (k >= 1) { if (od === 'explode') { try { rt.burst(rt.posOf(o), 'boom'); } catch (e) { /* */ } } rt.destroyObj(o); return; }
      requestAnimationFrame(tick);
    };
    tick();
  }
  function dropPickup(rt, name, pos) {
    const def = K.itemDef(rt, name);
    const d = Fizz.newObject(name, [{ type: 'MeshRenderer', shape: 'sphere', color: def.color || '#ffd23f', style: 'shiny' }, { type: 'Collider', isTrigger: true }, { type: 'Item', name, amount: 1, icon: def.icon || '🎁', pickup: 'touch', goes: 'inventory', sound: 'coin' }], { position: [pos.x, pos.y, pos.z], scale: [0.35, 0.35, 0.35] });
    try { rt.instantiate([d], null, false); } catch (e) { /* */ }
  }
  // boss bars and bar colours
  K.hook('post', (rt) => {
    const k = rt.kit; if (!k || !k.entries) return;
    for (const e of k.entries) {
      if (e.c.type !== 'Health' || !e.st) continue; const c = e.c, st = e.st;
      if (c.barColor && st.fill) st.fill.style.background = c.barColor;
      if (c.barStyle === 'hidden' && st.barEl) st.barEl.style.display = 'none';
      if (c.barStyle === 'boss') {
        if (st.barEl) st.barEl.style.display = 'none';
        css(); if (!st.boss) { st.boss = el('div', 'k17-boss'); st.boss.append(el('div', '', c.bossName || e.o.name), el('div', 'bar')); st.boss.lastChild.appendChild(el('i')); k.ui.appendChild(st.boss); }
        const max = +c.max || 100; st.boss.lastChild.firstChild.style.width = (100 * Math.max(0, st.hp) / max) + '%'; if (c.barColor) st.boss.lastChild.firstChild.style.background = c.barColor;
        let near = true; if (rt.player && !rt.player.destroyed && !e.o.destroyed) { const a = rt.posOf(e.o), b = rt.posOf(rt.player); near = Math.hypot(a.x - b.x, a.z - b.z) < 80; }
        st.boss.style.display = e.o.destroyed || st.hp <= 0 || e.o.visible === false || !near ? 'none' : '';
      }
    }
  });
  K.hook('dispose', rt => { for (const e of (rt.kit && rt.kit.entries) || []) if (e.st && e.st.boss) e.st.boss.remove(); });

  /* =================================================================
   * 🎒 INVENTORY STYLES (opt-in fields on the Inventory part)
   * ================================================================= */
  (function addInvFields() {
    const is = K.specs.Inventory; if (!is || is.k17) return; is.k17 = true;
    is.fields.push(
      { k: 'style', label: 'Hotbar style', type: 'select', options: () => [['', 'Classic row'], ['controller', 'Controller (4 slots, like a D-pad)'], ['radial', 'Radial (a circle in the middle)'], ['vertical', 'Down the left side'], ['minimal', 'Minimal (no boxes)'], ['big', 'Big slots']] },
      { k: 'barPlace', label: 'Hotbar position', type: 'select', options: () => [['', 'Bottom'], ['top', 'Top']], when: c => !c.style || c.style === 'minimal' || c.style === 'big' },
      { k: 'anim', label: 'When you pick a slot', type: 'select', options: () => [['', 'Nothing'], ['whoosh', 'Whoosh in'], ['pop', 'Pop'], ['slide', 'Slide'], ['bounce', 'Bounce'], ['spin', 'Spin']] },
      { k: 'autohide', label: 'Hide the hotbar after (s, 0 = never)', type: 'number', step: 1, min: 0 },
      { k: 'slotColor', label: 'Slot colour', type: 'color' }, { k: 'selColor', label: 'Picked slot colour', type: 'color' }
    );
  })();
  K.hook('post', (rt, dt) => {
    const k = rt.kit, c = k && k.invComp; if (!c || !k.hotbar) return;
    const st = k.k17inv || (k.k17inv = { sel: -1, bar: null, idle: 0 });
    const inv = K.inv(rt);
    if (st.bar !== k.hotbar) {
      st.bar = k.hotbar; const bar = st.bar; css();
      if (c.style) bar.classList.add('k17-' + c.style); if (c.barPlace === 'top') bar.classList.add('k17-top');
      const slots = [...bar.children];
      if (c.style === 'controller') { const cellPos = [[2, 1], [1, 2], [3, 2], [2, 3]]; slots.forEach((s, i) => { if (i < 4) { s.style.gridColumn = cellPos[i][0]; s.style.gridRow = cellPos[i][1]; } else s.style.display = 'none'; }); }
      if (c.style === 'radial') { const n = slots.length, R = Math.max(70, n * 14); slots.forEach((s, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; s.style.left = Math.cos(a) * R + 'px'; s.style.top = Math.sin(a) * R + 'px'; }); bar.style.display = st.radialOpen ? '' : 'none'; }
      slots.forEach((s, i) => { if (c.slotColor && i !== inv.sel) s.style.background = c.slotColor; if (c.selColor && i === inv.sel) s.style.background = c.selColor; });
      if (inv.sel !== st.sel) { const s = slots[inv.sel]; if (c.anim && s && st.sel !== -1) { s.classList.add('k17a-' + c.anim); } if (+c.autohide && st.sel !== -1 && !c.style && st.idle > +c.autohide) { bar.classList.add('k17-barin'); } st.sel = inv.sel; }
      st.idle = 0;
    }
    if (+c.autohide) { st.idle += dt; st.bar.classList.toggle('k17-hide', st.idle > +c.autohide); st.bar.classList.toggle('k17-show', st.idle <= +c.autohide); }
    if (c.style === 'radial') st.bar.style.display = rt.keys.has('tab') || st.idle < 1.5 ? '' : 'none';
  });
  // controller style: the 4 slots use 1–4 and also the arrow keys
  K.hook('key', (rt, key) => {
    const c = rt.kit.invComp; if (!c || c.style !== 'controller' || rt.kit.modal) return false;
    const map = { up: 0, left: 1, right: 2, down: 3 }; if (!(key in map)) return false;
    const inv = K.inv(rt); inv.sel = map[key]; rt.kit.invDirty = true; rt.kit.selShow = 1.6; return false;
  });

  /* =================================================================
   * 🪑 FURNITURE (built from shapes) + placing it with a ghost preview
   * ================================================================= */
  // parts: [shape, colour, [x, y, z], [sx, sy, sz], extra components for that part]
  const FURN = {
    table: { name: 'Table', icon: '🪵', parts: [['cube', '#a0692e', [0, 0.78, 0], [1.6, 0.08, 0.9]], ...[[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].map(([x, z]) => ['cube', '#7a4f22', [x, 0.37, z], [0.08, 0.74, 0.08]])] },
    chair: { name: 'Chair', icon: '🪑', parts: [['cube', '#a0692e', [0, 0.46, 0], [0.5, 0.06, 0.5]], ['cube', '#a0692e', [0, 0.78, -0.22], [0.5, 0.6, 0.06]], ...[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z]) => ['cube', '#7a4f22', [x, 0.22, z], [0.05, 0.44, 0.05]])] },
    chest: { name: 'Chest', icon: '📦', parts: [['cube', '#8b5a2b', [0, 0.32, 0], [1, 0.64, 0.62], [{ type: 'Chest', slots: 12, title: 'Chest' }], { pattern: 'planks' }], ['cube', '#6b4220', [0, 0.7, 0], [1.04, 0.16, 0.66]], ['cube', '#ffd166', [0, 0.52, 0.32], [0.16, 0.18, 0.04]]] },
    bed: { name: 'Bed', icon: '🛏', parts: [['cube', '#7a4f22', [0, 0.25, 0], [1.1, 0.4, 2.1]], ['cube', '#f1faee', [0, 0.5, 0.1], [1, 0.14, 1.8]], ['cube', '#e63946', [0, 0.55, 0.35], [1.02, 0.1, 1.3]], ['cube', '#ffffff', [0, 0.62, -0.75], [0.7, 0.12, 0.35]], ['cube', '#7a4f22', [0, 0.6, -1.02], [1.1, 1, 0.08]]] },
    lamp: { name: 'Lamp', icon: '💡', parts: [['cylinder', '#495057', [0, 0.05, 0], [0.4, 0.1, 0.4]], ['cylinder', '#adb5bd', [0, 0.8, 0], [0.06, 1.5, 0.06]], ['cone', '#ffe8a3', [0, 1.6, 0], [0.55, 0.4, 0.55], [{ type: 'Light', kind: 'point', color: '#ffd8a8', brightness: 1, range: 9, shadows: false }], { style: 'glow' }]] },
    bench: { name: 'Bench', icon: '🪑', parts: [['cube', '#a0692e', [0, 0.45, 0], [1.8, 0.08, 0.45]], ['cube', '#7a4f22', [-0.75, 0.22, 0], [0.08, 0.44, 0.4]], ['cube', '#7a4f22', [0.75, 0.22, 0], [0.08, 0.44, 0.4]]] },
    crate: { name: 'Crate', icon: '📦', parts: [['cube', '#c79a5a', [0, 0.45, 0], [0.9, 0.9, 0.9], null, { pattern: 'planks' }]] },
    barrel: { name: 'Barrel', icon: '🛢', parts: [['cylinder', '#8b5a2b', [0, 0.5, 0], [0.7, 1, 0.7], null, { pattern: 'planks' }], ['cylinder', '#495057', [0, 0.8, 0], [0.72, 0.06, 0.72]], ['cylinder', '#495057', [0, 0.2, 0], [0.72, 0.06, 0.72]]] },
    campfire: { name: 'Campfire', icon: '🔥', parts: [['cylinder', '#5c544c', [0, 0.08, 0], [1, 0.16, 1]], ['cone', '#ff7b00', [0, 0.45, 0], [0.5, 0.7, 0.5], [{ type: 'Light', kind: 'point', color: '#ff9e40', brightness: 1.3, range: 10, shadows: false }], { style: 'glow' }], ['cube', '#5a3a22', [0, 0.18, 0], [0.9, 0.12, 0.12]], ['cube', '#5a3a22', [0, 0.18, 0], [0.12, 0.12, 0.9]]] },
    fence: { name: 'Fence', icon: '🚧', parts: [['cube', '#a0692e', [0, 0.5, 0], [2, 0.1, 0.06]], ['cube', '#a0692e', [0, 0.85, 0], [2, 0.1, 0.06]], ['cube', '#7a4f22', [-0.95, 0.5, 0], [0.1, 1, 0.1]], ['cube', '#7a4f22', [0.95, 0.5, 0], [0.1, 1, 0.1]]] },
    shelf: { name: 'Shelf', icon: '📚', parts: [['cube', '#8b5a2b', [0, 1, -0.15], [1.4, 2, 0.06]], ...[0.3, 0.9, 1.5].map(y => ['cube', '#a0692e', [0, y, 0], [1.4, 0.06, 0.36]]), ['cube', '#8b5a2b', [-0.68, 1, 0], [0.05, 2, 0.36]], ['cube', '#8b5a2b', [0.68, 1, 0], [0.05, 2, 0.36]]] },
    torch: { name: 'Torch', icon: '🔦', parts: [['cylinder', '#7a4f22', [0, 0.7, 0], [0.08, 1.4, 0.08]], ['sphere', '#ffb703', [0, 1.45, 0], [0.18, 0.24, 0.18], [{ type: 'Light', kind: 'point', color: '#ffb703', brightness: 1, range: 7, shadows: false }], { style: 'glow' }]] },
    sofa: { name: 'Sofa', icon: '🛋', parts: [['cube', '#457b9d', [0, 0.3, 0], [2, 0.4, 0.9]], ['cube', '#457b9d', [0, 0.7, -0.35], [2, 0.6, 0.2]], ['cube', '#3a6a88', [-0.95, 0.55, 0], [0.15, 0.5, 0.9]], ['cube', '#3a6a88', [0.95, 0.55, 0], [0.15, 0.5, 0.9]]] },
    workbench: { name: 'Workbench', icon: '🛠', parts: [['cube', '#8b5a2b', [0, 0.85, 0], [1.6, 0.12, 0.8], null, { pattern: 'planks' }], ['cube', '#6b4220', [0, 0.4, 0], [1.4, 0.8, 0.6]], ['cube', '#adb5bd', [0.4, 0.95, 0], [0.3, 0.08, 0.15]]] },
    door: { name: 'Door', icon: '🚪', parts: [['cube', '#7a4f22', [0, 1.1, 0], [1.1, 2.2, 0.1], [{ type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }], { pattern: 'planks' }]] }
  };
  K17.FURN = FURN;
  /** puts a piece of furniture into the world. Returns the root object */
  K17.placeBuiltin = function (rt, kind, pos, yaw, extra) {
    const f = FURN[kind]; if (!f) return null;
    const rootD = Fizz.newObject(f.name, [], { position: [pos.x, pos.y, pos.z], rotation: [0, (yaw || 0) * 180 / Math.PI, 0] });
    const datas = [rootD];
    for (const [shape, color, p, sc, comps, mr] of f.parts) { const d = Fizz.newObject(f.name + ' part', [Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, mr || {}), { type: 'Collider' }].concat((comps || []).map(c => Object.assign({}, c))), { position: p, scale: sc }); d.parent = rootD.id; datas.push(d); }
    if (extra) Object.assign(rootD, extra);
    const made = rt.instantiate(datas, null, false); rt.vm.broadcast('placed ' + f.name);
    return made && made[0];
  };
  function ghostFor(THREE, kind, objectData) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#7cf27c', transparent: true, opacity: 0.45, depthWrite: false });
    const f = FURN[kind];
    if (f) for (const [shape, , p, sc] of f.parts) { const geo = shape === 'cylinder' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 12) : shape === 'sphere' ? new THREE.SphereGeometry(0.5, 12, 8) : shape === 'cone' ? new THREE.ConeGeometry(0.5, 1, 12) : new THREE.BoxGeometry(1, 1, 1); const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...sc); m.raycast = () => {}; g.add(m); }
    else { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); const s = (objectData && objectData.transform && objectData.transform.scale) || [1, 1, 1]; m.scale.set(...s); m.position.y = s[1] / 2; m.raycast = () => {}; g.add(m); }
    g.userData.mat = mat; return g;
  }
  /** where the crosshair points on the ground, within reach */
  function aimPoint(rt, reach) {
    const THREE = T(), C = rt.CANNON, cam = rt.pcam || rt.camera; const from = cam.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
    const to = from.clone().addScaledVector(dir, reach); const r = new C.RaycastResult();
    rt.world.raycastClosest(new C.Vec3(from.x, from.y, from.z), new C.Vec3(to.x, to.y, to.z), { skipBackfaces: true, collisionFilterMask: ~2 }, r);
    let p = r.hasHit && (!rt.player || r.body !== rt.player.body) ? new THREE.Vector3(r.hitPointWorld.x, r.hitPointWorld.y, r.hitPointWorld.z) : to;
    const r2 = new C.RaycastResult(); rt.world.raycastClosest(new C.Vec3(p.x, p.y + 0.3, p.z), new C.Vec3(p.x, p.y - 30, p.z), { skipBackfaces: true, collisionFilterMask: ~2 }, r2);
    if (r2.hasHit) p.y = r2.hitPointWorld.y; return { p, dir };
  }
  const PLACE_FIELDS = [{ k: 'thing', label: 'Thing', type: 'select', options: () => Object.keys(FURN).map(k => [k, FURN[k].icon + ' ' + FURN[k].name]).concat([['object', '🧩 An object or prefab (by name)']]) }, { k: 'object', label: 'Object / prefab name', type: 'text', when: r => r.thing === 'object' }, { k: 'cost', label: 'Costs item (blank = free)', type: 'text' }, { k: 'amount', label: 'How many', type: 'number', step: 1, min: 1, when: r => !!r.cost }];
  K.def('Placer', {
    label: 'Place things (build menu)', cat: 'Items & interaction', icon: '🪑', color: '#ffb703',
    desc: 'Press B to open a menu of things to place: tables, chairs, chests, beds, lamps, campfires, fences, doors… or your own objects. A see-through ghost shows where it goes: R turns it, click (or E) places it, Esc cancels. Things can cost items.',
    defaults: { key: 'b', grid: 0.5, reach: 6, things: [{ thing: 'table', cost: '', amount: 1 }, { thing: 'chair', cost: '', amount: 1 }, { thing: 'chest', cost: '', amount: 1 }, { thing: 'bed', cost: '', amount: 1 }, { thing: 'lamp', cost: '', amount: 1 }, { thing: 'campfire', cost: '', amount: 1 }, { thing: 'fence', cost: '', amount: 1 }, { thing: 'crate', cost: '', amount: 1 }] },
    fields: [{ k: 'key', label: 'Menu key', type: 'text' }, { k: 'grid', label: 'Snap to grid (m, 0 = free)', type: 'number', step: 0.25, min: 0 }, { k: 'reach', label: 'Reach (m)', type: 'number', step: 1, min: 1 }, { k: 'things', label: 'Things you can place', type: 'list', itemFields: PLACE_FIELDS, addLabel: 'thing', add: () => ({ thing: 'table', cost: '', amount: 1 }) }],
    init(rt, o, c, st) { rt.kit.placer = { c, st }; st.yaw = 0; },
    update(rt, o, c, st) {
      if (!st.holding || !st.ghost) return;
      const THREE = T(); const { p, dir } = aimPoint(rt, +c.reach || 6); const g = +c.grid || 0;
      if (g > 0) { p.x = Math.round(p.x / g) * g; p.z = Math.round(p.z / g) * g; }
      st.ghost.position.copy(p); st.ghost.rotation.y = st.yaw; st.at = p; void dir; void THREE;
      const ok = canAfford(rt, st.holding); st.ghost.userData.mat.color.set(ok ? '#7cf27c' : '#ff6b6b');
    },
    dispose(rt, o, c, st) { if (st.ghost && st.ghost.parent) st.ghost.parent.remove(st.ghost); }
  });
  const canAfford = (rt, t) => !t.cost || K.count(rt, t.cost) >= (+t.amount || 1);
  function stopHolding(rt, st) { if (st.ghost && st.ghost.parent) st.ghost.parent.remove(st.ghost); st.ghost = null; st.holding = null; if (st.hint) { st.hint.remove(); st.hint = null; } }
  function openPlaceMenu(rt) {
    const { c, st } = rt.kit.placer; css();
    const box = el('div', 'k17-panel'); box.appendChild(el('h2', '', '🔨 Place something'));
    const grid = el('div', 'k17-grid');
    for (const t of c.things || []) {
      const f = FURN[t.thing]; const name = f ? f.name : (t.object || '?');
      const cell = el('div', 'k17-cell' + (canAfford(rt, t) ? '' : ' no')); cell.append(document.createTextNode(f ? f.icon : '🧩'), el('small', '', name + (t.cost ? ' · ' + (+t.amount || 1) + ' ' + t.cost : '')));
      cell.onclick = () => { m.close(); stopHolding(rt, st); const THREE = T(); const data = !f && rt.sceneData ? (rt.sceneData.objects || []).find(d => L.sameText(d.name, t.object)) : null; st.ghost = ghostFor(THREE, t.thing, data); rt.scene.add(st.ghost); st.holding = t; st.hint = el('div', 'k17-build'); st.hint.textContent = 'Click / E: place · R: turn · Esc: cancel'; rt.kit.ui.appendChild(st.hint); };
      grid.appendChild(cell);
    }
    box.append(grid, el('h3', '', 'Pick something, aim where it goes, then click.'));
    const m = K.openModal(rt, box, { onKey: k => { if (k === L.normalizeKey(c.key || 'b')) { m.close(); return true; } return false; } });
  }
  K.hook('key', (rt, key) => {
    const P = rt.kit.placer; if (!P || rt.kit.modal) return false; const { c, st } = P;
    if (!st.holding) { if (key === L.normalizeKey(c.key || 'b') && !rt.inputBlocked()) { const B = rt.kit.builder; if (B && B.st.on) { B.st.on = false; if (B.st.ghost) B.st.ghost.visible = false; if (B.st.ui) { B.st.ui.remove(); B.st.ui = null; B.st.uiKey = null; } } openPlaceMenu(rt); return true; } return false; }
    if (key === 'r') { st.yaw += Math.PI / 4; return true; }
    if (key === 'escape' || key === L.normalizeKey(c.key || 'b')) { stopHolding(rt, st); return true; }
    if (key === 'mouse' || key === 'e') {
      const t = st.holding; if (!st.at) return true;
      if (!canAfford(rt, t)) { K.toast(rt, 'You need ' + (+t.amount || 1) + ' ' + t.cost); AU() && AU().play('buzz'); return true; }
      if (t.cost) K.take(rt, t.cost, +t.amount || 1);
      if (FURN[t.thing]) K17.placeBuiltin(rt, t.thing, st.at, st.yaw);
      else try { const o = rt.spawn(t.object, new L.Vec(st.at.x, st.at.y + 0.5, st.at.z)); if (o) rt.setYaw(o, st.yaw, 1); } catch (e) { rt.log(e.message, 'warn'); }
      AU() && AU().play('thud', 0.7); try { rt.burst(new L.Vec(st.at.x, st.at.y + 0.2, st.at.z), 'dust'); } catch (e) { /* */ }
      if (!canAfford(rt, t)) stopHolding(rt, st);
      return true;
    }
    return false;
  });

  /* =================================================================
   * 📦 CHESTS
   * ================================================================= */
  const CHESTS = rt => { const g = rt.vm.globals; if (!g.has('__chests')) g.set('__chests', {}); return g.get('__chests'); };
  K.def('Chest', {
    label: 'Chest (storage)', cat: 'Items & interaction', icon: '📦', color: '#8b5a2b',
    desc: 'Press E to open it and move items between the chest and your bag. It remembers what is inside, even when you change scenes.',
    defaults: { title: 'Chest', slots: 12, start: [] },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'slots', label: 'Slots', type: 'number', step: 1, min: 1 }, { k: 'start', label: 'Starts with', type: 'list', item: 'itemStack', add: () => ({ item: 'Gold', amount: 3 }) }],
    init(rt, o, c, st) { const p = rt.posOf(o); st.key = (rt.sceneId || '') + ':' + (o.data && o.data.name) + ':' + Math.round(p.x) + ',' + Math.round(p.z); const all = CHESTS(rt); if (!all[st.key]) all[st.key] = (c.start || []).filter(s => s.item).map(s => ({ name: s.item, n: +s.amount || 1 })); },
    interact(rt, o, c, st) { openChest(rt, o, c, st); },
    prompt: (rt, o, c) => 'Open ' + (c.title || 'chest'), range: 2.6
  });
  function openChest(rt, o, c, st) {
    css(); const items = CHESTS(rt)[st.key]; const inv = K.inv(rt);
    const box = el('div', 'k17-panel'); AU() && AU().play('creak', 0.6);
    const draw = () => {
      box.innerHTML = ''; box.appendChild(el('h2', '', '📦 ' + (c.title || 'Chest')));
      const g1 = el('div', 'k17-grid'), g2 = el('div', 'k17-grid');
      const cellFor = (it, onClick) => { const d = K.itemDef(rt, it.name); const cell = el('div', 'k17-cell'); cell.append(document.createTextNode(d.icon || '📦'), el('small', '', it.name)); if (it.n > 1) cell.append(el('b', '', String(it.n))); cell.onclick = ev => onClick(ev.shiftKey); return cell; };
      for (let i = 0; i < Math.max(+c.slots || 12, items.length); i++) { const it = items[i]; if (!it) { g1.appendChild(el('div', 'k17-cell no')); continue; } g1.appendChild(cellFor(it, all => { const n = all ? it.n : 1; it.n -= n; K.give(rt, it.name, n); if (it.n <= 0) items.splice(items.indexOf(it), 1); AU() && AU().play('pop', 0.5); draw(); })); }
      for (const it of inv.items) g2.appendChild(cellFor(it, all => { if (items.length >= (+c.slots || 12) && !items.find(x => L.sameText(x.name, it.name))) { K.toast(rt, 'The chest is full'); return; } const n = all ? it.n : 1; const name = it.name; if (!K.take(rt, name, n)) return; const have = items.find(x => L.sameText(x.name, name)); if (have) have.n += n; else items.push({ name, n }); AU() && AU().play('pop', 0.5); draw(); }));
      box.append(el('h3', '', 'In the chest (click to take, shift-click for all)'), g1, el('h3', '', 'Your bag (click to put in)'), g2);
    };
    draw();
    const m = K.openModal(rt, box, { onKey: k => { if (k === 'e' || k === 'tab') { m.close(); return true; } return false; } });
    rt.vm.broadcast('opened ' + (o.name || 'chest'));
  }

  /* =================================================================
   * 🧱 BUILDING MODE (walls, floors, stairs, roofs on a grid)
   * ================================================================= */
  const MAT_FIELDS = [{ k: 'name', label: 'Material', type: 'text' }, { k: 'color', label: 'Colour', type: 'color' }, { k: 'pattern', label: 'Look', type: 'select', options: () => [['planks', 'Planks'], ['bricks', 'Bricks'], ['grid', 'Metal grid'], ['stone', 'Stone'], ['none', 'Plain']] }, { k: 'hp', label: 'Health', type: 'number', step: 50, min: 1 }, { k: 'cost', label: 'Costs item (blank = free)', type: 'text' }, { k: 'amount', label: 'How many', type: 'number', step: 1, min: 1, when: r => !!r.cost }];
  const MATS0 = [{ name: 'Wood', color: '#b07a43', pattern: 'planks', hp: 150, cost: '', amount: 1 }, { name: 'Brick', color: '#b5523b', pattern: 'bricks', hp: 300, cost: '', amount: 1 }, { name: 'Metal', color: '#9aa5b1', pattern: 'grid', hp: 500, cost: '', amount: 1 }, { name: 'Birch', color: '#e8dcc0', pattern: 'planks', hp: 150, cost: '', amount: 1 }, { name: 'Dark Oak', color: '#4a2e18', pattern: 'planks', hp: 180, cost: '', amount: 1 }, { name: 'Cherry', color: '#c97a7e', pattern: 'planks', hp: 150, cost: '', amount: 1 }];
  K.def('BuildMode', {
    label: 'Building mode', cat: 'Items & interaction', icon: '🧱', color: '#ff8c42',
    desc: 'Press X to start building, like in Fortnite: Z wall, C floor, V stairs, F roof. A ghost shows the piece on the grid in front of you; click to place it. T changes the material (wood, brick, metal, birch, dark oak, cherry…). Pieces can cost items and can be broken.',
    defaults: { key: 'x', grid: 4, height: 3.5, wallKey: 'z', floorKey: 'c', stairsKey: 'v', roofKey: 'f', matKey: 't', materials: MATS0 },
    fields: [{ k: 'key', label: 'Build mode key', type: 'text' }, { k: 'grid', label: 'Grid size (m)', type: 'number', step: 0.5, min: 1 }, { k: 'height', label: 'Wall height (m)', type: 'number', step: 0.5, min: 1 },
      { k: 'wallKey', label: 'Wall key', type: 'text' }, { k: 'floorKey', label: 'Floor key', type: 'text' }, { k: 'stairsKey', label: 'Stairs key', type: 'text' }, { k: 'roofKey', label: 'Roof key', type: 'text' }, { k: 'matKey', label: 'Change material key', type: 'text' },
      { k: 'materials', label: 'Materials', type: 'list', itemFields: MAT_FIELDS, addLabel: 'material', add: () => ({ name: 'Stone', color: '#8d9096', pattern: 'stone', hp: 400, cost: '', amount: 1 }) }],
    init(rt, o, c, st) { rt.kit.builder = { c, st }; st.on = false; st.piece = 'wall'; st.mat = 0; st.taken = new Set(); },
    update(rt, o, c, st) { if (st.on) updateGhost(rt, c, st); },
    dispose(rt, o, c, st) { if (st.ghost && st.ghost.parent) st.ghost.parent.remove(st.ghost); if (st.ui) st.ui.remove(); }
  });
  function pieceAt(rt, c, st) {
    const G = +c.grid || 4, Hh = +c.height || 3.5, pl = rt.player; if (!pl) return null;
    const q = rt.posOf(pl), cam = rt.pcam || rt.camera, THREE = T(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; f.normalize();
    const feet = q.y - (pl.ctrl ? pl.ctrl.height / 2 : 0.9);
    const lvl = Math.round(feet / Hh) * Hh, ax = Math.abs(f.x) > Math.abs(f.z) ? 'x' : 'z';
    const tx = q.x + f.x * G * 0.8, tz = q.z + f.z * G * 0.8; const cx = Math.floor(tx / G), cz = Math.floor(tz / G);
    const P = { level: lvl, cx, cz, ax };
    if (st.piece === 'wall') { const ex = ax === 'x' ? (f.x > 0 ? Math.floor(q.x / G) + 1 : Math.floor(q.x / G)) * G : (cx + 0.5) * G, ez = ax === 'z' ? (f.z > 0 ? Math.floor(q.z / G) + 1 : Math.floor(q.z / G)) * G : (cz + 0.5) * G; Object.assign(P, { pos: [ex, lvl + Hh / 2, ez], scale: ax === 'x' ? [0.2, Hh, G] : [G, Hh, 0.2], rot: [0, 0, 0], key: 'w' + ax + ex + ',' + lvl + ',' + ez }); }
    else if (st.piece === 'floor') Object.assign(P, { pos: [(cx + 0.5) * G, lvl + 0.1, (cz + 0.5) * G], scale: [G, 0.2, G], rot: [0, 0, 0], key: 'f' + cx + ',' + lvl + ',' + cz });
    else if (st.piece === 'roof') Object.assign(P, { pos: [(cx + 0.5) * G, lvl + Hh + 0.1, (cz + 0.5) * G], scale: [G, 0.2, G], rot: [0, 0, 0], key: 'r' + cx + ',' + lvl + ',' + cz });
    else { const len = Math.hypot(G, Hh), ang = Math.atan2(Hh, G) * 180 / Math.PI; const yaw = ax === 'x' ? (f.x > 0 ? -90 : 90) : (f.z > 0 ? 180 : 0); Object.assign(P, { pos: [(cx + 0.5) * G, lvl + Hh / 2, (cz + 0.5) * G], scale: [G, 0.2, len], rot: [ang, yaw, 0], key: 's' + cx + ',' + lvl + ',' + cz }); }
    return P;
  }
  function updateGhost(rt, c, st) {
    const THREE = T(); const P = pieceAt(rt, c, st); if (!P) return; st.P = P;
    if (!st.ghost) { st.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.4, depthWrite: false })); st.ghost.raycast = () => {}; rt.scene.add(st.ghost); }
    st.ghost.visible = true; st.ghost.position.set(...P.pos); st.ghost.scale.set(...P.scale); st.ghost.rotation.set(P.rot[0] * Math.PI / 180, P.rot[1] * Math.PI / 180, 0, 'YXZ');
    const m = (c.materials || MATS0)[st.mat] || MATS0[0]; const ok = !st.taken.has(P.key) && (!m.cost || K.count(rt, m.cost) >= (+m.amount || 1));
    st.ghost.material.color.set(ok ? (m.color || '#4cc9f0') : '#ff4f5a');
    drawBuildUI(rt, c, st);
  }
  function drawBuildUI(rt, c, st) {
    css(); if (!st.ui) { st.ui = el('div', 'k17-build'); rt.kit.ui.appendChild(st.ui); }
    const m = (c.materials || MATS0)[st.mat] || MATS0[0]; const key = st.piece + st.mat + (m.cost ? K.count(rt, m.cost) : '');
    if (st.uiKey === key) return; st.uiKey = key; st.ui.innerHTML = '';
    const bits = [['wall', (c.wallKey || 'z').toUpperCase() + ' Wall'], ['floor', (c.floorKey || 'c').toUpperCase() + ' Floor'], ['stairs', (c.stairsKey || 'v').toUpperCase() + ' Stairs'], ['roof', (c.roofKey || 'f').toUpperCase() + ' Roof']];
    for (const [k, t] of bits) { const s = el('span', k === st.piece ? 'on' : '', t); st.ui.appendChild(s); }
    st.ui.appendChild(el('span', 'on', (c.matKey || 't').toUpperCase() + ' ' + m.name + (m.cost ? ' (' + K.count(rt, m.cost) + ' ' + m.cost + ')' : '')));
    st.ui.appendChild(el('span', '', 'Click: build · ' + (c.key || 'x').toUpperCase() + ': stop'));
  }
  K.hook('key', (rt, key) => {
    const B = rt.kit.builder; if (!B || rt.kit.modal) return false; const { c, st } = B; const N = k => L.normalizeKey(k);
    if (key === N(c.key || 'x') && !rt.inputBlocked()) { st.on = !st.on; if (st.on && rt.kit.placer && rt.kit.placer.st.holding) stopHolding(rt, rt.kit.placer.st); if (!st.on) { if (st.ghost) st.ghost.visible = false; if (st.ui) { st.ui.remove(); st.ui = null; st.uiKey = null; } } AU() && AU().play('click'); return true; }
    if (!st.on) return false;
    const pick = { [N(c.wallKey || 'z')]: 'wall', [N(c.floorKey || 'c')]: 'floor', [N(c.stairsKey || 'v')]: 'stairs', [N(c.roofKey || 'f')]: 'roof' };
    if (pick[key]) { st.piece = pick[key]; st.uiKey = null; return true; }
    if (key === N(c.matKey || 't')) { st.mat = (st.mat + 1) % (c.materials || MATS0).length; st.uiKey = null; return true; }
    if (key === 'mouse') {
      const P = st.P; if (!P || st.taken.has(P.key)) return true;
      const m = (c.materials || MATS0)[st.mat] || MATS0[0];
      if (m.cost) { if (K.count(rt, m.cost) < (+m.amount || 1)) { K.toast(rt, 'You need ' + (+m.amount || 1) + ' ' + m.cost); AU() && AU().play('buzz'); return true; } K.take(rt, m.cost, +m.amount || 1); }
      st.taken.add(P.key);
      const d = Fizz.newObject(m.name + ' ' + st.piece, [{ type: 'MeshRenderer', shape: 'cube', color: m.color || '#b07a43', style: 'toon', pattern: m.pattern || 'planks', tiling: 0.5 }, { type: 'Collider' }, { type: 'Health', max: +m.hp || 150, start: +m.hp || 150, bar: true, onDeath: 'destroy', deathFx: 'shrink', sound: 'hit' }], { position: P.pos, scale: P.scale, rotation: P.rot });
      d.tag = 'Built'; const made = rt.instantiate([d], null, false); const ob = made && made[0]; if (ob) { const k0 = P.key; ob.k17piece = k0; }
      AU() && AU().play('thud', 0.8); rt.vm.broadcast('built ' + st.piece);
      return true;
    }
    return false;
  });
  K.hook('message', (rt, m) => { const B = rt.kit && rt.kit.builder; if (!B || !/ died$/.test(m)) return; for (const k of [...B.st.taken]) { const alive = rt.objects.some(o => o.k17piece === k && !o.destroyed); if (!alive) B.st.taken.delete(k); } });

  /* =================================================================
   * 🔧 PARTS THAT USED TO LIVE ONLY INSIDE TEMPLATES
   * ================================================================= */
  K.def('Lever', {
    label: 'Lever / switch', cat: 'Doors & puzzles', icon: '🕹️', color: '#ffd60a',
    desc: 'Press E to flip it. It turns, plays a sound and sends a message. Can flip back (on / off) or only once. Messages can open Doors, move Movers, start cutscenes…',
    defaults: { mode: 'toggle', onMessage: 'lever on', offMessage: 'lever off', angle: 60, axis: 'z', sound: 'switch', prompt: 'Pull the lever', needs: '' },
    fields: [{ k: 'mode', label: 'Works', type: 'select', options: () => [['toggle', 'On and off'], ['once', 'Only once'], ['button', 'Like a button (springs back)']] }, { k: 'onMessage', label: 'Message when on', type: 'text' }, { k: 'offMessage', label: 'Message when off', type: 'text', when: c => c.mode === 'toggle' }, { k: 'angle', label: 'Turns by (°)', type: 'number', step: 5 }, { k: 'axis', label: 'Turns around', type: 'select', options: () => [['x', 'X'], ['y', 'Y'], ['z', 'Z']] }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'needs', label: 'Needs item (blank = none)', type: 'text' }],
    init(rt, o, c, st) { st.on = false; st.r0 = o.node.rotation.clone(); },
    interact(rt, o, c, st) {
      if (c.mode === 'once' && st.on) return;
      if (c.needs && !K.count(rt, c.needs)) { K.toast(rt, 'You need the ' + c.needs); AU() && AU().play('locked'); return; }
      st.on = !st.on; const a = (+c.angle || 60) * Math.PI / 180 * (st.on ? 1 : 0); o.node.rotation.copy(st.r0); o.node.rotation[c.axis || 'z'] += a; rt.syncBodyRotation && rt.syncBodyRotation(o);
      if (c.sound) AU() && AU().play(c.sound);
      rt.vm.broadcast(st.on ? (c.onMessage || 'lever on') : (c.offMessage || 'lever off'));
      if (c.mode === 'button') setTimeout(() => { st.on = false; o.node.rotation.copy(st.r0); }, 400);
    },
    canInteract: ent => !(ent.c.mode === 'once' && ent.st.on), prompt: (rt, o, c) => c.prompt || 'Pull the lever', range: 2.4
  });
  K.def('SceneDoor', {
    label: 'Scene door', cat: 'Doors & puzzles', icon: '🚪', color: '#4361ee',
    desc: 'Press E (or walk in) to go to another scene. Can need an item (a key), use it up, and say which spot you arrive at (an object name in the new scene).',
    defaults: { scene: '', arrive: '', needs: '', consume: false, trigger: 'interact', prompt: 'Go in', lockedText: 'Locked.', fade: true },
    fields: [{ k: 'scene', label: 'Goes to scene', type: 'scene' }, { k: 'arrive', label: 'Arrive at (object in that scene)', type: 'text' }, { k: 'trigger', label: 'Opens when', type: 'select', options: () => [['interact', 'Pressing E'], ['touch', 'Walking in']] }, { k: 'needs', label: 'Needs item', type: 'text' }, { k: 'consume', label: 'Uses the item up', type: 'bool', when: c => !!c.needs }, { k: 'lockedText', label: 'Locked text', type: 'text', when: c => !!c.needs }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) {},
    update(rt, o, c, st) { if (c.trigger === 'touch' && rt.player && !st.going && K.distToPlayer(rt, o) < 1.4) go(rt, o, c, st); },
    interact(rt, o, c, st) { go(rt, o, c, st); },
    canInteract: ent => ent.c.trigger !== 'touch', prompt: (rt, o, c) => c.prompt || 'Go in', range: 2.6
  });
  function go(rt, o, c, st) {
    if (st.going) return;
    if (c.needs && !K.count(rt, c.needs)) { K.toast(rt, c.lockedText || 'Locked.'); AU() && AU().play('locked'); return; }
    if (c.needs && c.consume) K.take(rt, c.needs, 1);
    if (!c.scene) { rt.log('Scene door: pick a scene to go to.', 'warn'); return; }
    st.going = true; rt.vm.globals.set('__arrive', c.arrive || ''); AU() && AU().play('creak');
    try { rt.requestLoad(c.scene, null, c.fade !== false ? 'fade' : null); } catch (e) { rt.log(e.message, 'warn'); st.going = false; }
  }
  K.hook('start', rt => { try { const a = rt.vm.globals.get('__arrive'); if (a && rt.player) { const t = rt.findByName(a); if (t) { rt.setWorldPos(rt.player, rt.posOf(t).add(new L.Vec(0, 1, 0))); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); } rt.vm.globals.set('__arrive', ''); } } catch (e) { /* */ } });
  K.def('SecretPassage', {
    label: 'Secret passage', cat: 'Doors & puzzles', icon: '🖼️', color: '#7b2cbf',
    desc: 'A painting, bookshelf or washing machine that slides out of the way, when you press E on it or when a message is sent. Can need an item.',
    defaults: { by: 'interact', message: 'open passage', move: [0, 0, 2], seconds: 1.2, needs: '', prompt: 'Look closer', sound: 'creak', sends: 'passage opened' },
    fields: [{ k: 'by', label: 'Opens when', type: 'select', options: () => [['interact', 'Pressing E'], ['message', 'A message is sent']] }, { k: 'message', label: 'Message', type: 'text', when: c => c.by === 'message' }, { k: 'move', label: 'Slides by (x, y, z)', type: 'vec3' }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.1 }, { k: 'needs', label: 'Needs item', type: 'text' }, { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'sends', label: 'Sends message', type: 'text' }],
    init(rt, o, c, st) { st.open = false; },
    interact(rt, o, c, st) { if (c.by === 'interact') openPassage(rt, o, c, st); },
    canInteract: ent => ent.c.by === 'interact' && !ent.st.open, prompt: (rt, o, c) => c.prompt || 'Look closer', range: 2.4
  });
  function openPassage(rt, o, c, st) {
    if (st.open) return; if (c.needs && !K.count(rt, c.needs)) { K.toast(rt, 'Something is missing… (' + c.needs + ')'); return; }
    st.open = true; const m = c.move || [0, 0, 2], to = rt.posOf(o).add(new L.Vec(+m[0] || 0, +m[1] || 0, +m[2] || 0));
    rt.addTween(o, 'pos', to, +c.seconds || 1.2); if (c.sound) AU() && AU().play(c.sound); if (c.sends) rt.vm.broadcast(c.sends);
  }
  K.hook('message', (rt, msg) => { for (const e of rt.kit.entries) if (e.c.type === 'SecretPassage' && e.c.by === 'message' && L.sameText(e.c.message, msg)) openPassage(rt, e.o, e.c, e.st); });
  const OBJ_FIELDS = [{ k: 'text', label: 'Task', type: 'text' }, { k: 'done', label: 'Ticked by message', type: 'text' }];
  K.def('Objectives', {
    label: 'Objective list', cat: 'UI', icon: '📋', color: '#2a9d8f',
    desc: 'A to-do list in the corner. Each task gets ticked off when its message is sent. When all are done it sends "all objectives done" (and can win the game).',
    defaults: { title: 'Objectives', corner: 'top-right', tasks: [{ text: 'Find the key', done: 'got key' }, { text: 'Open the door', done: 'door opened' }], hideDone: false, winWhenDone: false },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'corner', label: 'Where', type: 'select', options: () => [['top-right', 'Top right'], ['top-left', 'Top left']] }, { k: 'hideDone', label: 'Hide finished tasks', type: 'bool' }, { k: 'winWhenDone', label: 'Win when all are done', type: 'bool' }, { k: 'tasks', label: 'Tasks', type: 'list', itemFields: OBJ_FIELDS, addLabel: 'task', add: () => ({ text: 'New task', done: 'task done' }) }],
    init(rt, o, c, st) { css(); st.done = new Set(); st.ui = el('div', 'k17-obj'); if (c.corner === 'top-left') { st.ui.style.right = 'auto'; st.ui.style.left = '16px'; } rt.kit.ui.appendChild(st.ui); st.draw = () => { st.ui.innerHTML = ''; st.ui.appendChild(el('b', '', '📋 ' + (c.title || 'Objectives'))); (c.tasks || []).forEach((t, i) => { const d = st.done.has(i); if (d && c.hideDone) return; st.ui.appendChild(el('div', d ? 'done' : '', (d ? '✅ ' : '⬜ ') + t.text)); }); }; st.draw(); },
    dispose(rt, o, c, st) { if (st.ui) st.ui.remove(); }
  });
  K.hook('message', (rt, msg) => { for (const e of rt.kit.entries) { if (e.c.type !== 'Objectives' || !e.st.done) continue; (e.c.tasks || []).forEach((t, i) => { if (!e.st.done.has(i) && L.sameText(t.done, msg)) { e.st.done.add(i); AU() && AU().play('ding'); e.st.draw(); if (e.st.done.size === (e.c.tasks || []).length) { rt.vm.broadcast('all objectives done'); if (e.c.winWhenDone) rt.endGame(true, 'Everything done! 🎉'); } } }); } });

  /* =================================================================
   * 💻 COMMANDS
   * ================================================================= */
  K.command((rt, def) => {
    const num = (a, i, d) => a[i] === undefined ? d : +a[i];
    def('setSeed', (ctx, t, a) => { RS(rt).seed = seedOf(a[0]); }, { global: true });
    def('seed,worldSeed', () => RS(rt).seed, { global: true });
    def('noise,perlin', (ctx, t, a) => { const P = K17.noise(rt); return a.length >= 3 ? P.n3(+a[0], +a[1], +a[2]) : P.n2(+a[0] || 0, +a[1] || 0); }, { global: true });
    def('noise01', (ctx, t, a) => K17.noise(rt).n2(+a[0] || 0, +a[1] || 0) * 0.5 + 0.5, { global: true });
    def('fbm,smoothNoise', (ctx, t, a) => K17.noise(rt).fbm(+a[0] || 0, +a[1] || 0, num(a, 2, 4), 0.5), { global: true });
    def('seededRandom,randomSeeded', (ctx, t, a) => { const r = K17.rand(rt)(); if (!a.length) return r; const lo = +a[0], hi = num(a, 1, lo); return Number.isInteger(lo) && Number.isInteger(hi) ? Math.floor(lo + r * (hi - lo + 1)) : lo + r * (hi - lo); }, { global: true });
    def('terrainHeight,groundHeight', (ctx, t, a) => { const w = K17.worldOf(rt); return w ? w.heightAt(+a[0] || 0, +a[1] || 0) : 0; }, { global: true });
    def('generateWorld,regenerateWorld', (ctx, t, a) => { for (const e of rt.kit.entries) if (e.c.type === 'WorldGen') { if (a.length) e.c.seed = String(a[0]); K17.generate(rt, e.o, e.c, e.st); } }, { global: true });
    def('hour', () => rt.kit.clock ? Math.floor(rt.kit.clock.h) : 0, { global: true });
    def('minute', () => rt.kit.clock ? Math.floor((rt.kit.clock.h % 1) * 60) : 0, { global: true });
    def('timeOfDay', () => rt.kit.clock ? rt.kit.clock.h : 0, { global: true });
    def('dayNumber,currentDay', () => rt.kit.clock ? rt.kit.clock.day : 1, { global: true });
    def('season', () => rt.kit.clock && rt.kit.clock.c.seasons ? seasonName(rt.kit.clock.c, rt.kit.clock) : '', { global: true });
    def('setTime', (ctx, t, a) => { const c = rt.kit.clock; if (c) { c.h = ((+a[0] || 0) % 24 + 24) % 24; c.lastH = Math.floor(c.h); c.drawn = null; } }, { global: true });
    def('setTimeSpeed,timeSpeed', (ctx, t, a) => { const c = rt.kit.clock; if (c) c.speed = Math.max(0, num(a, 0, 1)); }, { global: true });
    def('pauseTime', () => { if (rt.kit.clock) rt.kit.clock.paused = true; }, { global: true });
    def('resumeTime', () => { if (rt.kit.clock) rt.kit.clock.paused = false; }, { global: true });
    def('equip,wearArmor', (ctx, t, a) => K17.equip(rt, String(a[0] || '')), { global: true });
    def('unequip,takeOffArmor', (ctx, t, a) => K17.unequip(rt, String(a[0] || '').toLowerCase()), { global: true });
    def('armor,armour', () => K17.armorPoints(rt), { global: true });
    def('setStatMax,statMax', (ctx, t, a) => { const c = rt.kit.statsComp; if (!c) return false; const st = (c.stats || []).find(x => L.sameText(x.name, String(a[0] || ''))); if (!st) return false; st.max = Math.max(1, +a[1] || 100); rt.kit.statsDirty = true; return true; }, { global: true });
    def('defineItem,itemInfo', (ctx, t, a) => { const inv = K.inv(rt), k = String(a[0] || '').toLowerCase(); if (!k) return; const d = inv.defs[k] = Object.assign(inv.defs[k] || {}, {}); if (a[1] !== undefined && a[1] !== '') d.icon = String(a[1]); if (a[2] !== undefined && a[2] !== '') d.use = String(a[2]); if (a[3] !== undefined) d.value = +a[3]; rt.kit.invDirty = true; }, { global: true });
    def('toolTier', (ctx, t, a) => K17.toolTier(rt, /pick/i.test(String(a[0] || '')) ? 'pickaxe' : 'axe'), { global: true });
    def('placeThing,placeFurniture', (ctx, t, a) => { const kind = String(a[0] || 'table').toLowerCase(); const v = a[1]; const p = v && v.x !== undefined ? v : (rt.player ? rt.posOf(rt.player).add(new L.Vec(0, -0.9, 0)) : new L.Vec(0, 0, 0)); return K17.placeBuiltin(rt, kind, { x: p.x, y: p.y, z: p.z }, (num(a, 2, 0)) * Math.PI / 180); }, { global: true });
  });

/* ===== kit 17b: AI that stays in its area, and the item you hold shown in your view ===== */
{
  const F = Fizz, root = typeof window !== 'undefined' ? window : globalThis; if (!K.k17b) { K.k17b = true;
  const T = () => F.THREE || (F.libs && F.libs.THREE) || root.THREE;
  /* ---------- 🚧 Stays inside: an AI never leaves a box, and can't see or hear you outside it ---------- */
  const areaBox = (rt, name) => {
    const cache = rt.kit.k17areas || (rt.kit.k17areas = new Map()); let o = cache.get(name);
    if (!o || o.destroyed) { o = rt.findByName(name); cache.set(name, o); } if (!o) return null;
    const THREE = T(), p = o.node.getWorldPosition(new THREE.Vector3()), s = o.node.getWorldScale(new THREE.Vector3());
    return { x0: p.x - Math.abs(s.x) / 2, x1: p.x + Math.abs(s.x) / 2, y0: p.y - Math.abs(s.y) / 2, y1: p.y + Math.abs(s.y) / 2, z0: p.z - Math.abs(s.z) / 2, z1: p.z + Math.abs(s.z) / 2 };
  };
  K.outOfArea = function (rt, name, who) { const b = areaBox(rt, String(name)); if (!b || !who || who.destroyed) return false; const q = rt.posOf(who); return q.x < b.x0 || q.x > b.x1 || q.z < b.z0 || q.z > b.z1 || q.y < b.y0 || q.y > b.y1; };
  (function addField() { const sp = K.specs.AIBrain; if (!sp || sp.k17b) return; sp.k17b = true; sp.fields.push({ k: 'stayIn', label: 'Stays inside (object name)', type: 'text', hint: 'Name of a box (it can be invisible). The AI never leaves it, and can\'t see or hear you when you\'re outside it. Great for "he never crosses the road".' }); })();
  K.hook('post', rt => {
    if (!rt.kit || !rt.kit.entries || rt.kit.cine) return;
    for (const e of rt.kit.entries) {
      if (e.c.type !== 'AIBrain' || !e.c.stayIn || e.o.destroyed || !e.o.body) continue;
      const b = areaBox(rt, String(e.c.stayIn)); if (!b) continue;
      const P = e.o.body.position, v = e.o.body.velocity, m = 0.4;
      if (P.x < b.x0 + m) { P.x = b.x0 + m; if (v.x < 0) v.x = 0; } if (P.x > b.x1 - m) { P.x = b.x1 - m; if (v.x > 0) v.x = 0; }
      if (P.z < b.z0 + m) { P.z = b.z0 + m; if (v.z < 0) v.z = 0; } if (P.z > b.z1 - m) { P.z = b.z1 - m; if (v.z > 0) v.z = 0; }
    }
  });
  /* ---------- 🪜 AI climbs ladders, 🪟 AI jumps over things and through windows (both opt-in) ---------- */
  (function addClimbFields() { const sp = K.specs.AIBrain; if (!sp || sp.k17c) return; sp.k17c = true;
    sp.fields.push({ k: 'ladders', label: 'Climbs ladders', type: 'bool', text: 'Climbs up a Ladder when the player is higher up' });
    sp.fields.push({ k: 'vault', label: 'Jumps over things', type: 'bool', text: 'When something is in the way (a box, a fence, a window sill) it jumps over it, or climbs through the window' }); })();
  const K5ish = () => (F.Kit5 && F.Kit5.play3D) || null;
  K.hook('post', rt => {
    if (!rt.kit || !rt.kit.entries || rt.kit.cine || rt.ended) return;
    const THREE = T(), dt = rt.dt || 0.016, pl = rt.player;
    let ladders = null;
    for (const e of rt.kit.entries) {
      if (e.c.type !== 'AIBrain' || (!e.c.ladders && !e.c.vault) || e.o.destroyed || !e.o.body) continue;
      const o = e.o, b = o.body, st = e.st, P = b.position;
      const act = st.state && st.state.action, chasing = act === 'chase' || act === 'investigate' || act === 'goto' || act === 'follow';
      const goal = pl && act === 'chase' ? rt.posOf(pl) : (st.lastPos || (pl ? rt.posOf(pl) : null));
      const half = (o.shapeInfo && o.shapeInfo.half) ? o.shapeInfo.half.y : 1;
      // a vault in progress: glide over the thing, no bumping
      if (st.k17v) {
        const v = st.k17v; v.t += dt; const k = Math.min(1, v.t / v.dur);
        P.x = v.a.x + (v.b.x - v.a.x) * k; P.z = v.a.z + (v.b.z - v.a.z) * k; P.y = v.a.y + (v.b.y - v.a.y) * k + Math.sin(k * Math.PI) * v.lift;
        b.velocity.set(0, 0, 0); b.collisionResponse = false;
        if (k >= 1) { b.collisionResponse = true; st.k17v = null; st.path = null; }
        continue;
      }
      // ladders
      if (e.c.ladders && chasing && goal) {
        if (!ladders) ladders = rt.kit.entries.filter(q => q.c.type === 'Ladder' && !q.o.destroyed).map(q => new THREE.Box3().setFromObject(q.o.node).expandByScalar(0.5));
        const feet = P.y - half;
        const L = ladders.find(bx => P.x > bx.min.x && P.x < bx.max.x && P.z > bx.min.z && P.z < bx.max.z && feet < bx.max.y - 0.1 && P.y + half > bx.min.y);
        if (L && goal.y > feet + 1.2) {
          const cx = (L.min.x + L.max.x) / 2, cz = (L.min.z + L.max.z) / 2;
          if (feet > L.max.y - 0.7) { const dx = goal.x - P.x, dz = goal.z - P.z, d = Math.hypot(dx, dz) || 1; P.x += dx / d * 3 * dt; P.z += dz / d * 3 * dt; P.y += 3 * dt; b.velocity.set(0, 0, 0); }
          else { P.x += (cx - P.x) * 3 * dt; P.z += (cz - P.z) * 3 * dt; P.y += 3.2 * dt; b.velocity.set(0, 0, 0); }
          st.k17climbing = true; continue;
        }
        st.k17climbing = false;
        // the player is up high and there's a ladder nearby that goes up there: walk to it first
        if (goal.y > feet + 1.8 && Math.hypot(goal.x - P.x, goal.z - P.z) < 14) {
          let best = null, bd = 12;
          for (const bx of ladders) { if (bx.min.y > feet + 0.8 || bx.max.y < goal.y - 1.8) continue; const cx = (bx.min.x + bx.max.x) / 2, cz = (bx.min.z + bx.max.z) / 2, d = Math.hypot(cx - P.x, cz - P.z); if (d < bd) { bd = d; best = [cx, cz]; } }
          if (best) { const dx = best[0] - P.x, dz = best[1] - P.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(3.5, d * 3); P.x += dx / d * sp * dt; P.z += dz / d * sp * dt; b.velocity.x = 0; b.velocity.z = 0; rt.setYaw(o, Math.atan2(dx, dz), 0.3); st.path = null; continue; }
        }
      }
      // jump over / through: it wants to move but hardly moves
      if (e.c.vault && chasing && goal) {
        const want = Math.hypot(b.velocity.x, b.velocity.z);
        st.k17t = (st.k17t || 0) + dt;
        if (st.k17t > 0.45) {
          const last = st.k17p; st.k17t = 0; st.k17p = { x: P.x, z: P.z };
          const moved = last ? Math.hypot(last.x - P.x, last.z - P.z) : 9;
          const gd = Math.hypot(goal.x - P.x, goal.z - P.z);
          if ((want > 0.8 || gd > 1.6) && gd > 1.2 && moved < 0.25 && rt.world) {
            const C = rt.CANNON; let dx = goal.x - P.x, dz = goal.z - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
            if (want > 0.8) { dx = b.velocity.x / want; dz = b.velocity.z / want; }
            const feet = P.y - half, ray = (y, len) => { const r = new C.RaycastResult(); rt.world.raycastClosest(new C.Vec3(P.x, y, P.z), new C.Vec3(P.x + dx * len, y, P.z + dz * len), { skipBackfaces: true }, r); return r.hasHit && r.body !== b ? r.distance : null; };
            const low = ray(feet + 0.4, 2.4);
            if (low !== null) {
              // find a gap above the obstacle (a box top, a fence top, or a window)
              for (let h = 0.8; h <= 2.4; h += 0.2) {
                if (ray(feet + h, low + 1.6) !== null) continue;
                const far = low + 1.5, tx = P.x + dx * far, tz = P.z + dz * far, r = new C.RaycastResult();
                rt.world.raycastClosest(new C.Vec3(tx, feet + h + 0.2, tz), new C.Vec3(tx, feet - 3, tz), { skipBackfaces: true }, r);
                if (!r.hasHit) break;
                st.k17v = { t: 0, dur: 0.7, a: { x: P.x, y: P.y, z: P.z }, b: { x: tx, y: r.hitPointWorld.y + half + 0.05, z: tz }, lift: Math.max(0.3, h - 0.3) };
                rt.setYaw(o, Math.atan2(dx, dz), 1);
                try { if (K5ish()) K5ish()(rt, 'whoosh', rt.posOf(o), 0.6, 20); } catch (er) { }
                break;
              }
            }
          }
        }
      }
    }
  });
  /* ---------- 🌐 Online sync: what one player changes in the world, everyone sees (opt-in, one per scene) ---------- */
  K.def('OnlineSync', {
    label: 'Online world sync', cat: 'Multiplayer', icon: 'users', color: '#c58bff',
    desc: 'Online games: when a player moves, breaks, opens, hides or picks up something in the world, everybody sees it (boxes, doors, windows, keys, things moved by scripts). Needs Multiplayer turned on.',
    defaults: { rate: 6, after: 6 }, fields: [{ k: 'rate', label: 'Updates per second', type: 'number', step: 1, min: 1 }, { k: 'after', label: 'Watch my changes for (seconds after I do something)', type: 'number', step: 1, min: 1 }],
    init(rt, o, c, st) {
      const S = rt.kit.k17sync = { c, last: new Map(), t: 0, act: -99, applying: false, seen: new Set() };
      const mark = () => { S.act = rt.time; };
      S.onKey = e => { if (!/^(KeyW|KeyA|KeyS|KeyD|Arrow|ShiftLeft|ShiftRight|Space)/.test(e.code || '')) mark(); };
      window.addEventListener('keydown', S.onKey, true); window.addEventListener('mousedown', mark, true);
      // destroyed things (picked-up keys, broken windows)
      if (!rt.k17origDestroy) { rt.k17origDestroy = rt.destroyObj.bind(rt); rt.destroyObj = function (ob) { const s = rt.kit && rt.kit.k17sync; if (s && rt.net && ob && ob.data && ob.data.id && !ob.cloneOf && !ob._netGone && !ob.netId && rt.time - s.act < (+s.c.after || 6)) K.netSend(rt, '__syncGone', ob.data.id); return rt.k17origDestroy.apply(rt, arguments); }; }
      // doors
      if (!K.k17origDoorSet) { K.k17origDoorSet = K.doorSet; K.doorSet = function (rt2, ent, open) { const s = rt2.kit && rt2.kit.k17sync; const before = ent.st.target; const r = K.k17origDoorSet.apply(K, arguments); if (s && rt2.net && !s.applying && ent.st.target !== before && ent.o.data && ent.o.data.id && rt2.time - s.act < (+s.c.after || 6)) K.netSend(rt2, '__syncDoor', [ent.o.data.id, !!open]); return r; }; }
    },
    dispose(rt, o, c, st) { const S = rt.kit && rt.kit.k17sync; if (S) { window.removeEventListener('keydown', S.onKey, true); } }
  });
  const syncSkip = ob => !ob || ob.destroyed || ob.cloneOf || ob.netId || ob.isPlayer || ob === undefined || !ob.data || !ob.data.id || (ob.data.components || []).some(cc => /^(Door|AIBrain|PlayerController|Spinner|Mover|Lever|SecretPassage|Light|Camera|ParticleSystem|Animator|WorldGen|GrassField|Clock|Lobby|Roles|OnlineSync)$/.test(cc.type)) || ob.tag === 'NetPlayer';
  const syncById = (rt, id) => { const m = rt.kit.k17syncIdx || (rt.kit.k17syncIdx = new Map()); let o = m.get(id); if (!o || o.destroyed) { o = rt.objects.find(x => x.data && x.data.id === id && !x.cloneOf); if (o) m.set(id, o); } return o; };
  const syncSig = ob => { const n = ob.node, p = n.position, q = n.quaternion, s = n.scale; return [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3), +q.w.toFixed(3), +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2), n.visible ? 1 : 0]; };
  K.hook('message', (rt, m, d) => {
    const S = rt.kit && rt.kit.k17sync; if (!S) return;
    if (m === '__syncGone') { const ob = syncById(rt, d); if (ob && !ob.destroyed) { ob._netGone = true; rt.destroyObj(ob); } }
    else if (m === '__syncDoor' && Array.isArray(d)) { const ob = syncById(rt, d[0]); const ent = ob && (ob.kitEntries || []).find(e => e.c.type === 'Door'); if (ent) { S.applying = true; try { ent.st.locked = false; K.k17origDoorSet(rt, ent, !!d[1]); } finally { S.applying = false; } } }
  });
  K.hook('post', rt => {
    const S = rt.kit && rt.kit.k17sync, n = rt.net; if (!S || !n) return;
    // ① others' changes: apply them
    const vars = (n.tree && n.tree.vars) || {};
    for (const k in vars) {
      if (k.charCodeAt(0) !== 95 || k.slice(0, 4) !== '_ob_') continue;
      const v = vars[k]; if (!v || v.by === n.id || S.seen.has(k + v.t)) continue;
      const ob = syncById(rt, k.slice(4)); if (!ob || ob.destroyed) continue;
      const a = v.s, nd = ob.node; S.seen.add(k + v.t);
      nd.position.set(a[0], a[1], a[2]); nd.quaternion.set(a[3], a[4], a[5], a[6]); nd.scale.set(a[7], a[8], a[9]); nd.visible = !!a[10];
      if (ob.body) { ob.body.position.set(a[0], a[1], a[2]); ob.body.quaternion.set(a[3], a[4], a[5], a[6]); ob.body.velocity.set(0, 0, 0); if (ob.body.angularVelocity) ob.body.angularVelocity.set(0, 0, 0); }
      S.last.set(ob, JSON.stringify(syncSig(ob)));
    }
    // ② my changes: send what changed since I last did something
    S.t -= rt.dt || 0.016; if (S.t > 0) return; S.t = 1 / Math.max(1, +S.c.rate || 6);
    const mine = rt.time - S.act < (+S.c.after || 6), held = rt.k7 && rt.k7.carry && rt.k7.carry.o;
    for (const ob of rt.objects) {
      if (syncSkip(ob) || ob.node.parent !== rt.scene) continue;
      const sig = JSON.stringify(syncSig(ob)), was = S.last.get(ob);
      if (was === undefined) { S.last.set(ob, sig); continue; }
      if (was === sig) continue;
      S.last.set(ob, sig);
      if (mine || ob === held) K.netSet(rt, '_ob_' + ob.data.id, { s: syncSig(ob), by: n.id, t: Date.now() });
    }
  });
  /* ---------- ✋ the item you're holding, shown in your view ---------- */
  K.lookOf = function (rt, o) {
    try { const mr = o.mr; if (!mr) return undefined; const THREE = T(), s = o.node.getWorldScale(new THREE.Vector3()); return { mr: JSON.parse(JSON.stringify(mr)), scale: [Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)] }; } catch (e) { return undefined; }
  };
  (function addInvField() { const sp = K.specs.Inventory; if (!sp || sp.k17b) return; sp.k17b = true; sp.fields.push({ k: 'heldView', label: 'Show the held item', type: 'bool', text: 'The item you picked in the hotbar shows in your hand (first person), like holding a wrench or a key' }); })();
  function buildHeld(rt, name) {
    const THREE = T(), def = K.itemDef(rt, name), g = new THREE.Group();
    let node = null;
    if (def.look && def.look.mr) {
      try { const d = F.newObject(name, [Object.assign({}, def.look.mr)], { scale: def.look.scale || [1, 1, 1] }); node = F.Build.createNode(d, {}); } catch (e) { node = null; }
    }
    if (!node) { node = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshToonMaterial ? new THREE.MeshToonMaterial({ color: def.color || '#ffd23f' }) : new THREE.MeshLambertMaterial({ color: def.color || '#ffd23f' })); node.scale.setScalar(0.5); }
    g.add(node); g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g); const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); const k = 0.26 / Math.max(0.001, sz.x, sz.y, sz.z);
    node.position.sub(c); const wrap = new THREE.Group(); g.scale.setScalar(k); wrap.add(g);
    wrap.traverse(n => { if (n.isMesh) { n.material = Array.isArray(n.material) ? n.material.map(m => m.clone()) : n.material.clone(); (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { m.depthTest = false; m.depthWrite = false; m.transparent = m.transparent || false; }); n.renderOrder = 999; n.raycast = () => {}; n.castShadow = false; n.frustumCulled = false; } });
    return wrap;
  }
  K.hook('post', (rt, dt) => {
    const k = rt.kit, c = k && k.invComp; if (!c || !c.heldView) return;
    const cam = rt.pcam || rt.camera; if (!cam) return;
    if (!cam.parent && rt.scene) rt.scene.add(cam);
    const st = k.k17held || (k.k17held = { name: null, node: null, t: 0, raise: 0, lastYaw: 0, sway: 0 });
    const inv = K.inv(rt), it = inv.items[inv.sel], name = it ? it.name : null;
    const pl = rt.player, show = name && pl && !pl.destroyed && pl.ctrl && pl.ctrl.view === 'first' && !k.cine && !k.modal && !(k.k16catch) && !rt.photoMode;
    if (name !== st.name) { if (st.node && st.node.parent) st.node.parent.remove(st.node); st.node = name ? buildHeld(rt, name) : null; st.name = name; st.raise = 0; if (st.node) cam.add(st.node); }
    if (!st.node) return;
    st.node.visible = !!show; if (!show) return;
    st.raise = Math.min(1, st.raise + dt * 5); st.t += dt;
    const v = pl.body ? Math.hypot(pl.body.velocity.x, pl.body.velocity.z) : 0, walk = Math.min(1, v / 5) * (pl.ctrl.grounded ? 1 : 0.2);
    const yaw = pl.ctrl.yaw || 0; let dy = yaw - st.lastYaw; st.lastYaw = yaw; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
    st.sway += (Math.max(-0.12, Math.min(0.12, dy * 2)) - st.sway) * Math.min(1, dt * 8);
    const bob = Math.sin(st.t * 9) * 0.012 * walk, bobX = Math.cos(st.t * 4.5) * 0.01 * walk, breathe = Math.sin(st.t * 1.6) * 0.004;
    const ease = 1 - Math.pow(1 - st.raise, 3);
    st.node.position.set(0.3 + bobX + st.sway * 0.4, -0.27 + bob + breathe - (1 - ease) * 0.35, -0.55);
    st.node.rotation.set(0.15 + (1 - ease) * 0.6, -0.55 + st.sway, 0.12 + st.sway * 0.5);
  });
  K.hook('dispose', rt => { const st = rt.kit && rt.kit.k17held; if (st && st.node && st.node.parent) st.node.parent.remove(st.node); });
} }

}

/* docs (separate so it runs after the docs module is ready) */
(function (root) {
  'use strict';
  const F = root.Fizz; if (!F || !F.Docs || !F.Docs.addCategory || F.__k17docs) return; F.__k17docs = true;
  const Cm = (name, syntax, desc, example) => ({ name, syntax, desc, example, kind: 'command' });
  try {
    F.Docs.addCategory({ id: 'k17world', title: '🌍 Worlds, seeds, noise & time', blurb: 'For the World generator, Grass field and Clock parts, or your own procedural ideas. The same seed always makes the same world.', items: [
      Cm('setSeed', 'setSeed 1234', 'Sets the seed for noise() and seededRandom(). Words work too: setSeed "banana".', 'when start\n    setSeed 42\n    say seededRandom(1, 6)\nend'),
      Cm('noise', 'noise(x, y)', 'Perlin noise: a smooth random number from -1 to 1. Nearby x, y give similar values. noise(x, y, z) for 3D.', 'for i in range(0, 10)\n    spawn "Tree", (i * 4, noise01(i * 0.3, 0) * 5, 0)\nend'),
      Cm('noise01', 'noise01(x, y)', 'Perlin noise from 0 to 1.', 'say noise01(3.2, 7.1)'),
      Cm('fbm', 'fbm(x, y, layers)', 'Bumpier noise made of several noise layers (fractal noise).', 'say fbm(x / 50, z / 50, 5)'),
      Cm('seededRandom', 'seededRandom(1, 10)', 'A random number that is the same every time for the same seed.', 'when start\n    setSeed 7\n    say seededRandom(1, 100)\nend'),
      Cm('terrainHeight', 'terrainHeight(x, z)', 'How high the generated world is at x, z.', 'Coin.goTo (10, terrainHeight(10, 5) + 1, 5)'),
      Cm('generateWorld', 'generateWorld "my seed"', 'Makes the World generator build a new world (with a new seed if you give one).', 'when key pressed "n"\n    generateWorld seededRandom(1, 99999)\nend'),
      Cm('hour', 'hour()', 'The hour on the Clock (0–23). Also minute(), timeOfDay(), dayNumber(), season().', 'if hour() >= 20\n    say "Bedtime!"\nend'),
      Cm('setTime', 'setTime 18.5', 'Sets the Clock (18.5 = half past six in the evening). setTimeSpeed 10 makes time fly, pauseTime / resumeTime.', 'when message "slept"\n    setTime 7\nend')
    ] });
    F.Docs.addCategory({ id: 'k17stuff', title: '🛡 Armour, building & furniture', blurb: 'For the Armour, Placer, Chest and Building mode parts.', items: [
      Cm('equip', 'equip "Iron Helmet"', 'Wears an armour item from the bag (it needs an Armour slot in its Item part).', 'when message "got helmet"\n    equip "Iron Helmet"\nend'),
      Cm('unequip', 'unequip "head"', 'Takes off the armour in a slot: head, chest, legs, feet, shield, ring.', 'unequip "chest"'),
      Cm('armor', 'armor()', 'How many armour points the player is wearing.', 'if armor() > 20\n    say "Tanky!"\nend'),
      Cm('placeThing', 'placeThing "table", (0, 0, 5), 90', 'Puts furniture in the world: table, chair, chest, bed, lamp, bench, crate, barrel, campfire, fence, shelf, torch, sofa, workbench, door.', 'when start\n    placeThing "campfire", (3, 0, 3)\nend')
    ] });
  } catch (e) { /* docs are optional */ }
})(typeof window !== 'undefined' ? window : globalThis);
