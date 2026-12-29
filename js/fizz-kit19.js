/*!
 * Fizz Studio — kit 19: 🏙 the City generator.
 *  - A whole city from a SEED: streets (never a boring grid), blocks, districts, parks and special places
 *  - Every building is designed from scratch (shape, floors, walls, roof, windows, shop, extras) and no design is used twice
 *  - YOUR things: add models, objects or prefabs (buildings, shops, trees, cars, street props, landmarks…). They are mixed in, sized and
 *    turned to face the street, and the same one is never put close to itself
 *  - Alive: cars that stop at lights and for you, people walking about, spinning things
 * Opt-in: only games with a "City generator" part change. Free and open source (MIT).
 */
(function (root) {
'use strict';
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit19', fn: FizzKit19Module });
FizzKit19Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);

function FizzKit19Module(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  if (!K || !L || K.k19) return; K.k19 = true;
  const T = () => Fizz.THREE || (Fizz.libs && Fizz.libs.THREE);
  const C19 = Fizz.Kit19 = {};
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sin = Math.sin, cos = Math.cos;
  const seedOf = s => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function Rnd(seed) {
    let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.n = (lo, hi) => lo + f() * (hi - lo); f.i = (lo, hi) => Math.floor(lo + f() * (hi - lo + 1)); f.pick = l => l[Math.floor(f() * l.length)]; f.yes = p => f() < p;
    f.shuffle = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    /** takes things out one at a time, and only starts again when all have been used */
    f.bag = l => { let q = [], last = null; return () => { if (!q.length) { q = f.shuffle(l); if (q.length > 1 && q[q.length - 1] === last) q.unshift(q.pop()); } return (last = q.pop()); }; };
    return f;
  }

  /* =====================================================================
   * 1. MESHER: draws lots of little shapes into a few big meshes
   * ===================================================================== */
  const colCache = new Map();
  const rgb = c => { let v = colCache.get(c); if (!v) { const q = new (T().Color)(c); v = [q.r, q.g, q.b]; colCache.set(c, v); } return v; };
  const mixC = (a, b, k) => '#' + new (T().Color)(a).lerp(new (T().Color)(b), k).getHexString();
  const shade = (c, k) => mixC(c, k < 0 ? '#000000' : '#ffffff', Math.abs(k));
  class Buf { constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.uv = []; } get empty() { return !this.i.length; } }
  class Mesher {
    constructor(ink) { this.ink = ink; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st = []; this.reset(); }
    reset() { this.b = { solid: new Buf(), ink: new Buf(), glass: new Buf(), glow: new Buf(), sign: new Buf() }; this.solids = []; }
    /** draw inside a moved / turned frame: yaw in radians, and an optional lean [round x, round z] */
    at(x, y, z, yaw, fn, lean) {
      this.st.push(this.m); const m = this.m, c = cos(yaw || 0), s = sin(yaw || 0); let r = [c, 0, s, 0, 1, 0, -s, 0, c];
      const mul = (p, q) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(p[i * 3] * q[j] + p[i * 3 + 1] * q[3 + j] + p[i * 3 + 2] * q[6 + j]); return o; };
      if (lean) { const cx = cos(lean[0]), sx = sin(lean[0]), cz = cos(lean[1]), sz = sin(lean[1]); r = mul(r, [cz, -sz, 0, cx * sz, cx * cz, -sx, sx * sz, sx * cz, cx]); }
      const o = mul(m, r); o.push(m[0] * x + m[1] * y + m[2] * z + m[9], m[3] * x + m[4] * y + m[5] * z + m[10], m[6] * x + m[7] * y + m[8] * z + m[11]);
      this.m = o; try { fn(); } finally { this.m = this.st.pop(); }
    }
    w(x, y, z) { const m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[9], m[3] * x + m[4] * y + m[5] * z + m[10], m[6] * x + m[7] * y + m[8] * z + m[11]]; }
    get yaw() { return Math.atan2(this.m[2], this.m[8]); }
    /** a flat shape from points going round anti-clockwise (seen from outside) */
    poly(pts, color, buf, uv) {
      const B = this.b[buf || 'solid'], q = pts.map(p => this.w(p[0], p[1], p[2])), a = q[0], b = q[1], d = q[2];
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const c = rgb(color), s = B.p.length / 3;
      q.forEach((p, i) => { B.p.push(p[0], p[1], p[2]); B.n.push(nx, ny, nz); B.c.push(c[0], c[1], c[2]); if (uv) B.uv.push(uv[i][0], uv[i][1]); });
      for (let i = 1; i + 1 < q.length; i++) B.i.push(s, s + i, s + i + 1);
    }
    /** the same flat shape, seen from both sides */
    both(pts, color, under) { this.poly(pts, color); this.poly(pts.slice().reverse().map(p => [p[0], p[1] - 0.02, p[2]]), under || shade(color, -0.3)); }
    inkPoly(pts) { const B = this.b.ink, s = B.p.length / 3; for (const p of pts) { const q = this.w(p[0], p[1], p[2]); B.p.push(q[0], q[1], q[2]); } for (let i = 1; i + 1 < pts.length; i++) B.i.push(s, s + i + 1, s + i); }
    quad(x0, y0, x1, y1, z, color, buf, uv) { this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color, buf, uv); }
    flat(x0, z0, x1, z1, y, color, buf) { this.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], color, buf); }
    /** box: bottom middle at x, y, z. o: { ink, tx, tz (top size 0..1), buf, bottom, top (colour), sx, sz (slide the top) } */
    box(x, y, z, w, h, d, color, o) {
      o = o || {}; const a = w / 2, b = d / 2, tx = o.tx === undefined ? 1 : o.tx, tz = o.tz === undefined ? 1 : o.tz, ox = o.sx || 0, oz = o.sz || 0;
      const V = e => { const ra = a + e, rb = b + e, y0 = y - e, y1 = y + h + e, ta = a * tx + e, tb = b * tz + e; return [[x - ra, y0, z + rb], [x + ra, y0, z + rb], [x + ra, y0, z - rb], [x - ra, y0, z - rb], [x + ox - ta, y1, z + oz + tb], [x + ox + ta, y1, z + oz + tb], [x + ox + ta, y1, z + oz - tb], [x + ox - ta, y1, z + oz - tb]]; };
      const F = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], v = V(0);
      F.forEach((f, i) => { if (i === 5 && !o.bottom) return; if (i === 4 && (tx === 0 || tz === 0)) return; this.poly(f.map(k => v[k]), i === 4 && o.top ? o.top : color, o.buf); });
      if (this.ink && o.ink) { const u = V(o.ink === 1 ? 0.045 : o.ink); F.forEach((f, i) => { if (i === 5 && !o.bottom) return; this.inkPoly(f.map(k => u[k])); }); }
    }
    /** cylinder / cone: bottom middle at x, y, z */
    cyl(x, y, z, r0, r1, h, n, color, o) {
      o = o || {}; const ring = (r, yy, e) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [x + sin(a) * (r + e), yy, z + cos(a) * (r + e)]; }), A = ring(r0, y, 0), B = ring(r1, y + h, 0);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.poly(r1 > 0.001 ? [A[i], A[j], B[j], B[i]] : [A[i], A[j], B[i]], color, o.buf); }
      if (r1 > 0.001) this.poly(B, o.top || color, o.buf); if (o.bottom) this.poly(A.slice().reverse(), color, o.buf);
      if (this.ink && o.ink) { const e = o.ink === 1 ? 0.045 : o.ink, P = ring(r0, y - e, e), Q = ring(r1, y + h + e, e); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.inkPoly([P[i], P[j], Q[j], Q[i]]); } this.inkPoly(Q); if (o.bottom) this.inkPoly(P.slice().reverse()); }
    }
    /** a low-poly ball, squashed by sx, sy, sz */
    ball(x, y, z, sx, sy, sz, color, o) {
      o = o || {}; const n = o.n || 6, k = o.k || 4, P = e => { const g = []; for (let j = 0; j <= k; j++) { const t = j / k * PI, r = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; r.push([x + sin(t) * sin(a) * (sx + e), y + cos(t) * (sy + e), z + sin(t) * cos(a) * (sz + e)]); } g.push(r); } return g; };
      const go = (g, f) => { for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = g[j][i], b = g[j][q], c = g[j + 1][i], d = g[j + 1][q]; f(j === 0 ? [a, c, d] : j === k - 1 ? [a, c, b] : [a, c, d, b], j); } };
      const low = shade(color, -0.13); go(P(0), (q, j) => this.poly(q, j >= k * 0.6 ? low : color, o.buf)); if (this.ink && o.ink) go(P(o.ink === 1 ? 0.05 : o.ink), q => this.inkPoly(q));
    }
    /** a roof: ridge along x. o.ridge: how far the ridge ends are pulled in (a hip roof) */
    gable(x, y, z, w, h, d, color, wall, o) {
      o = o || {}; const a = w / 2, b = d / 2, r = o.ridge || 0, V = e => [[x - a - e, y - e, z + b + e], [x + a + e, y - e, z + b + e], [x + a + e, y - e, z - b - e], [x - a - e, y - e, z - b - e], [x - a + r - e, y + h + e, z], [x + a - r + e, y + h + e, z]], v = V(0), F = [[0, 1, 5, 4], [2, 3, 4, 5]], G = [[1, 2, 5], [3, 0, 4]];
      F.forEach(f => this.poly(f.map(i => v[i]), color)); G.forEach(f => this.poly(f.map(i => v[i]), r ? color : wall || color)); this.poly([v[3], v[2], v[1], v[0]], shade(color, -0.4));
      if (this.ink && o.ink) { const u = V(0.05); F.concat(G).forEach(f => this.inkPoly(f.map(i => u[i]))); }
    }
    /** a donut standing up, facing +z */
    ring(x, y, z, R, r, n, color, o) {
      o = o || {}; const k = 6, P = e => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return Array.from({ length: k }, (_, j) => { const b = j / k * TAU, q = R + cos(b) * (r + e); return [x + sin(a) * q, y + cos(a) * q, z + sin(b) * (r + e)]; }); });
      const go = (g, f) => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = (i + 1) % n, q = (j + 1) % k; f([g[i][j], g[i][q], g[p][q], g[p][j]], j); } };
      go(P(0), (q, j) => this.poly(q, o.top && j < 3 ? o.top : color)); if (this.ink && o.ink) go(P(0.045), q => this.inkPoly(q));
    }
    /** something you can't walk through */
    wall(x, y, z, w, h, d) { const c = this.w(x, y + h / 2, z); this.solids.push([c[0], c[1], c[2], w / 2, h / 2, d / 2, this.yaw]); }
  }

  /* =====================================================================
   * 2. SIGNS: every shop gets its own name, painted on one big picture
   * ===================================================================== */
  const WHO = ['Nana', 'Captain Cod', 'Uncle Bo', 'Mister Pip', 'Lady Fig', 'Old Tom', 'Zuzu', 'Big Al', 'Dr Wobble', 'Auntie Mo', 'Little Leo', 'Queen Bea', 'Sir Reg', 'Koko', 'Granny Jo', 'Prof Plop', 'Dizzy', 'Milo', 'Mama Rosa', 'Sunny', 'Biscuit', 'Tiny', 'Juno', 'Otto', 'Pickle'];
  const ADJ = ['Happy', 'Golden', 'Sleepy', 'Wonky', 'Lucky', 'Purple', 'Hungry', 'Cosy', 'Flying', 'Secret', 'Midnight', 'Dancing', 'Soggy', 'Electric', 'Tiny', 'Grumpy', 'Crooked', 'Jolly', 'Rusty', 'Velvet', 'Silly', 'Magic'];
  const SHOPS = [
    ['donut', '🍩', ['Donuts', 'Donut Hole', 'Glaze'], '#ff8fc7'], ['coffee', '☕', ['Coffee', 'Beans', 'Espresso'], '#7a4a2b'], ['icecream', '🍦', ['Gelato', 'Ice Cream', 'Scoops'], '#8fe0d0'], ['pizza', '🍕', ['Pizza', 'Slice', 'Pizzeria'], '#e5482f'],
    ['book', '📚', ['Books', 'Pages', 'Bookshop'], '#3f6fb5'], ['burger', '🍔', ['Burgers', 'Bun', 'Grill'], '#f2a03d'], ['flower', '🌷', ['Flowers', 'Petals', 'Blooms'], '#e86aa6'], ['fish', '🐟', ['Fish & Chips', 'Catch', 'Aquarium'], '#3aa0c9'],
    ['music', '🎸', ['Records', 'Guitars', 'Noise'], '#8a4fd0'], ['toy', '🧸', ['Toys', 'Toy Box', 'Playroom'], '#ffcc33'], ['pet', '🐶', ['Pets', 'Paws', 'Kennel'], '#6bbf59'], ['hat', '🎩', ['Hats', 'Hat Box', 'Tailor'], '#4a4a62'],
    ['bike', '🚲', ['Bikes', 'Wheels', 'Spokes'], '#2fae9b'], ['cake', '🎂', ['Bakery', 'Cakes', 'Crumbs'], '#f6b7c9'], ['game', '🎮', ['Arcade', 'Games', 'Pixels'], '#5b4bff'], ['noodle', '🍜', ['Noodles', 'Ramen', 'Dumplings'], '#d8392b'],
    ['barber', '💈', ['Barber', 'Haircuts', 'Clips'], '#3d7be0'], ['bank', '🏦', ['Bank', 'Savings', 'Coins'], '#3f7f5a'], ['clock', '🕰', ['Clocks', 'Repairs', 'Tick Tock'], '#a8743a'], ['shoe', '👟', ['Shoes', 'Laces', 'Kicks'], '#ff6a3d'],
    ['star', '⭐', ['Cinema', 'Comics', 'Theatre'], '#c0304f'], ['fruit', '🍉', ['Fruit', 'Market', 'Juice'], '#58b84a'], ['tool', '🔧', ['Hardware', 'Garage', 'Fix-It'], '#e0a020'], ['taco', '🌮', ['Tacos', 'Cantina', 'Salsa'], '#f07f2f'], ['magic', '🔮', ['Magic', 'Potions', 'Oddities'], '#6a3fa0'], ['camera', '📷', ['Photos', 'Cameras', 'Studio'], '#2f3e55']
  ];
  const ADS = ['BUY MORE SOCKS', "EAT AT JOE'S", 'LOST: ONE GOOSE', 'NEW! SQUARE EGGS', 'HONK LESS', 'DRINK FIZZ', 'WOW! TOAST', 'MOON FOR SALE', 'CALL YOUR NAN', 'VOTE FOR DUCK', 'SOUP NOW', 'BEST BEANS', 'YOU LOOK NICE', 'HOVER SHOES', 'NO REFUNDS', 'FREE HUGS', 'THINK BIG', 'NAP TIME'];
  const COLS = 5, ROWS = 24;
  class Signs {
    constructor(r, own) { this.r = r; this.used = new Set(); this.list = []; this.own = (own || []).slice(); this.next = r.bag(SHOPS); }
    fresh(make) { let t = ''; for (let k = 0; k < 60; k++) { t = make(k); if (!this.used.has(t)) break; } this.used.add(t); return t; }
    shop() {
      const r = this.r, s = this.next(), nm = this.own.length ? this.own.shift() : this.fresh(() => { const w = r.pick(s[2]); return r.pick([() => r.pick(WHO) + "'s " + w, () => 'The ' + r.pick(ADJ) + ' ' + w, () => r.pick(ADJ) + ' ' + w, () => w + ' & Co', () => r.pick(WHO) + ' & ' + r.pick(WHO), () => 'Just ' + w, () => w + ' ' + r.i(2, 99)])(); });
      return { kind: s[0], icon: s[1], name: nm, color: s[3], uv: this.add(nm, s[1], r.pick([s[3], shade(s[3], -0.45), '#23202b', '#fff6e2'])) };
    }
    ad() { const r = this.r; return this.add(this.fresh(k => k > 30 ? 'HELLO ' + r.i(10, 999) : r.pick(ADS)), '', r.pick(DOORS)); }
    add(text, icon, bg) { const i = this.list.length % (COLS * ROWS); if (this.list.length < COLS * ROWS) this.list.push({ text, icon, bg, font: this.r.i(0, 4) }); else this.list.length++; const u = (i % COLS) / COLS, v = 1 - (Math.floor(i / COLS) + 1) / ROWS; return [[u, v], [u + 1 / COLS, v], [u + 1 / COLS, v + 1 / ROWS], [u, v + 1 / ROWS]]; }
    texture() {
      const TH = T(), cv = document.createElement('canvas'); cv.width = cv.height = 2048; const g = cv.getContext('2d'), w = 2048 / COLS, h = 2048 / ROWS;
      for (let i = 0; i < Math.min(this.list.length, COLS * ROWS); i++) {
        const s = this.list[i]; if (!s) continue; const x = (i % COLS) * w, y = Math.floor(i / COLS) * h, c = rgb(s.bg), light = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 > 0.42, fg = light ? '#23202b' : ['#ffffff', '#ffe27a', '#ffffff', '#bff4ff', '#ffd0e4'][i % 5];
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = s.bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 4; if (i % 3) g.strokeRect(x + 6, y + 6, w - 12, h - 12);
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = s.icon ? (i % 2 ? s.icon + ' ' + s.text : s.text + ' ' + s.icon) : s.text; let px = 50; const F = ['400 %px "Lilita One"', '900 %px Nunito', '700 %px "Patrick Hand"', 'italic 900 %px Georgia', '800 %px "JetBrains Mono"'][s.font] + ',sans-serif';
        for (; px > 14; px -= 2) { g.font = F.replace('%', px); if (g.measureText(t).width < w - 34) break; } g.fillText(t, x + w / 2, y + h / 2 + 3); g.restore();
      }
      const t = new TH.CanvasTexture(cv); t.colorSpace = TH.SRGBColorSpace; t.anisotropy = 8; return t;
    }
  }

  /* =====================================================================
   * 3. BUILDINGS, designed one at a time.
   *    The front is at z = 0 facing +z, the building goes back to z = -d, x from -w/2 to w/2
   * ===================================================================== */
  const PALS = {
    candy: ['#f7b7a3', '#ffd6a0', '#a8d8c0', '#9cc9e8', '#e8b4d8', '#f6e3a1', '#c3b2ea', '#ef9a9a', '#8fd0cf', '#ffc27d', '#b9dd8b', '#f5efe0'],
    brick: ['#b5533c', '#c96f4a', '#8f4335', '#d9a066', '#a8705a', '#e2c9a0', '#7d5a4f', '#c98a5a', '#94765c', '#d7b28a', '#6f4b46', '#bfae94'],
    modern: ['#f2f0ea', '#3f4d60', '#d8dde3', '#5a6b7d', '#e8ddcb', '#4a5262', '#b9c6cf', '#8a5a44', '#e0b23a', '#3c7a78', '#c9d6c2', '#a33f3a'],
    beach: ['#ffffff', '#7fd6d9', '#ffe08a', '#ff9f8a', '#a9e0ff', '#f7c6d0', '#c8efc0', '#ffb870', '#e9e3ff', '#5fb7c9', '#fff1c9', '#f58ea0'],
    spooky: ['#6b5f88', '#7a6d90', '#5a6b6b', '#8a6270', '#6d7a60', '#94829a', '#544f70', '#7a5f50', '#87907e', '#6a5a5a', '#7a84a0', '#94707a']
  };
  const ROOFS = { candy: ['#d94f3d', '#c8693a', '#4f7fa3', '#7a4b78', '#3f8f7a', '#b13f55', '#8a5a3a', '#5c6fb0'], brick: ['#5a4038', '#6f3f34', '#4a5560', '#7b5b3c', '#3f4a44', '#8a4a3a'], modern: ['#4c5661', '#30363f', '#7a828a', '#5d5148', '#8b9299'], beach: ['#f07f5a', '#3f9fb0', '#e8c55a', '#d86a7a', '#5fae8f'], spooky: ['#3a3050', '#4a3545', '#38453f', '#50444a', '#2f2f45'] };
  const TRIM = ['#fffaf0', '#f3e2c0', '#ffffff', '#4a4252', '#e8d6b8', '#7a5a4a'], DOORS = ['#c0392b', '#2d6f8e', '#3f7d4e', '#e0a030', '#6b3f7a', '#264653', '#d76a3a', '#8f2f4f', '#4fb0a5', '#f2c14e'], GLASS = ['#8fc7dd', '#7fb4cf', '#a4d5e0', '#6f9fc0', '#93b9c9'], GREEN = ['#4f9d4a', '#6fb551', '#3f8a5a', '#5fae55'], BLOOM = ['#ff6b8a', '#ffd24a', '#ffffff', '#c77dff', '#ff8a4a'];
  const CARC = ['#e0402f', '#3d7be0', '#ffc83a', '#ffffff', '#3fae6a', '#ff8a3d', '#8a4fd0', '#3a4a5f', '#ff8ac0', '#5fc6d0', '#a8c83a', '#c9b89a', '#7a2f3f'];

  /** One window at x, y (bottom middle) on a wall facing +z */
  function windowAt(m, r, x, y, w, h, z, D) {
    const lit = r.yes(D.lit), t = D.trim, s = D.win, pane = (a, b, c, d, zz) => m.quad(a, b, c, d, zz, lit ? '#ffe2a0' : D.glass, lit ? 'glow' : 'glass');
    if (s === 'strip') return pane(x - w / 2, y, x + w / 2, y + h, z + 0.03);
    m.quad(x - w / 2 - 0.1, y - 0.07, x + w / 2 + 0.1, y + h + 0.09, z + 0.05, t); if (s === 'arch') m.poly([[x - w / 2 - 0.1, y + h, z + 0.05], [x + w / 2 + 0.1, y + h, z + 0.05], [x + w * 0.3, y + h + w * 0.32, z + 0.05], [x - w * 0.3, y + h + w * 0.32, z + 0.05]], t);
    pane(x - w / 2, y, x + w / 2, y + h, z + 0.065);
    if (s !== 'pane') { m.quad(x - 0.03, y, x + 0.03, y + h, z + 0.075, t); m.quad(x - w / 2, y + h * 0.52, x + w / 2, y + h * 0.52 + 0.06, z + 0.075, t); m.box(x, y - 0.17, z + 0.1, w + 0.34, 0.11, 0.2, t); } else m.quad(x - w / 2, y + h * 0.7, x + w / 2, y + h * 0.7 + 0.05, z + 0.075, t);
    if (s === 'shutter') for (const q of [-1, 1]) m.box(x + q * (w / 2 + w * 0.27), y - 0.04, z + 0.05, w * 0.4, h + 0.08, 0.08, D.accent);
    const q = r();
    if (D.boxes && q < 0.3) { m.box(x, y - 0.1, z + 0.2, w + 0.1, 0.2, 0.24, '#8a5a3a'); for (let i = 0; i < 4; i++) m.box(x - w * 0.36 + i * w * 0.24, y + 0.08, z + 0.2, 0.17, 0.18, 0.17, r.pick(BLOOM)); }
    else if (D.ac && q > 0.86) { m.box(x, y - 0.02, z + 0.24, 0.72, 0.44, 0.42, '#cfd3d4', { ink: 0.025, bottom: 1 }); m.quad(x - 0.28, y + 0.06, x + 0.28, y + 0.34, z + 0.46, '#7d8588'); }
    else if (D.awn && q > 0.72) m.both([[x - w / 2 - 0.14, y + h - 0.1, z + 0.6], [x + w / 2 + 0.14, y + h - 0.1, z + 0.6], [x + w / 2 + 0.14, y + h + 0.24, z + 0.08], [x - w / 2 - 0.14, y + h + 0.24, z + 0.08]], D.accent);
  }
  /** a wall full of windows. y0 = first floor's bottom */
  function facade(m, r, w, y0, floors, fh, D) {
    if (w < 1.6 || floors < 1) return; const n = Math.max(1, Math[D.win === 'strip' || D.win === 'tall' ? 'round' : 'floor'](w / D.gap)), ww = w / n;
    if (D.win === 'strip') { for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) windowAt(m, r, -w / 2 + (i + 0.5) * ww, y0 + f * fh + fh * 0.28, ww - 0.14, fh * 0.58, 0, D); return; }
    if (D.win === 'tall') { for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * ww; m.box(x + ww / 2, y0, 0.06, 0.16, floors * fh, 0.14, D.trim); for (let f = 0; f < floors; f++) { const lit = r.yes(D.lit); m.quad(x - ww / 2 + 0.12, y0 + f * fh + 0.2, x + ww / 2 - 0.12, y0 + f * fh + fh - 0.12, 0.03, lit ? '#ffe2a0' : D.glass, lit ? 'glow' : 'glass'); } } return; }
    const W = Math.min(D.ww, ww * (D.win === 'shutter' ? 0.5 : 0.72));
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) if (!(D.skip && (i * 7 + f * 3 + D.odd) % 5 === 0)) windowAt(m, r, -w / 2 + (i + 0.5) * ww, y0 + f * fh + fh * 0.3, W, fh * D.wh, 0, D);
    if (D.band) for (let f = 0; f <= floors; f++) m.box(0, y0 + f * fh - 0.06, 0.04, w + 0.06, 0.14, 0.12, D.trim);
  }
  /** windows round a box part: sides = which ones show [front, right, back, left] */
  function around(m, r, x, z, w, d, y0, floors, fh, D, sides) { [[0, d / 2, 0, w], [w / 2, 0, PI / 2, d], [0, -d / 2, PI, w], [-w / 2, 0, -PI / 2, d]].forEach((s, i) => { if (!sides || sides[i]) m.at(x + s[0], 0, z + s[1], s[2], () => facade(m, r, s[3], y0, floors, fh, D)); }); }
  function pot(m, r, x, z) { m.cyl(x, 0, z, 0.17, 0.22, 0.34, 7, '#b0603a'); m.ball(x, 0.6, z, 0.28, 0.34, 0.28, r.pick(GREEN)); }
  function door(m, r, x, D, z) {
    z = z || 0; const k = D.door, w = k === 'double' ? 1.6 : 1.05; m.box(x, 0, z + 0.04, w + 0.3, 2.45, 0.12, D.trim); m.quad(x - w / 2, 0.02, x + w / 2, 2.25, z + 0.11, D.doorC); m.quad(x - w * 0.3, 1.35, x + w * 0.3, 1.95, z + 0.12, D.glass, 'glass'); m.box(x + w * 0.34, 1, z + 0.14, 0.09, 0.09, 0.09, '#ffd76a');
    m.box(x, 0, z + 0.35, w + 0.6, 0.14, 0.7, '#b9b2a6'); if (k === 'hood') m.box(x, 2.55, z + 0.4, w + 0.6, 0.12, 0.85, D.accent, { ink: 0.03, bottom: 1 }); if (r.yes(0.4)) for (const q of [-1, 1]) pot(m, r, x + q * (w / 2 + 0.45), z + 0.4);
  }
  /** big funny things that stand on top of shops, or hang on the front when s is small */
  function prop(m, r, kind, x, y, z, s) {
    const I = { ink: 0.04 }; m.at(x, y, z, 0, () => {
      m.box(0, 0, 0, 0.14, 0.4 * s, 0.14, '#5a5560'); const b = 0.4 * s;
      if (kind === 'donut') { m.ring(0, b + s * 0.9, 0, s * 0.62, s * 0.3, 14, '#d99a55', { ink: 1, top: r.pick(['#ff7ab8', '#7a4a2b', '#8fe0d0', '#ffd24a']) }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r() * 0.3; m.box(sin(a) * s * 0.62, b + s * 0.9 + cos(a) * s * 0.62, s * 0.29, 0.07 * s, 0.16 * s, 0.05, r.pick(['#ffffff', '#ffe14a', '#4ad0ff', '#7dff8a'])); } }
      else if (kind === 'coffee') { m.cyl(0, b, 0, s * 0.42, s * 0.6, s * 1.2, 12, '#ffffff', I); m.cyl(0, b + s * 0.35, 0, s * 0.51, s * 0.57, s * 0.45, 12, '#8a5a3a'); m.cyl(0, b + s * 1.2, 0, s * 0.66, s * 0.56, s * 0.14, 12, '#7a4a2b', I); }
      else if (kind === 'icecream') { m.cyl(0, b, 0, 0.04, s * 0.45, s * 1.1, 9, '#e2a55c', I); const c = r.shuffle(['#ffb3d1', '#fff3d6', '#9be3c8', '#7a4a2b', '#ffd86b']); m.ball(0, b + s * 1.25, 0, s * 0.5, s * 0.45, s * 0.5, c[0], { ink: 0.04, n: 9, k: 5 }); m.ball(0, b + s * 1.8, 0, s * 0.4, s * 0.38, s * 0.4, c[1], { ink: 0.04, n: 9, k: 5 }); m.ball(0, b + s * 2.2, 0, s * 0.13, s * 0.13, s * 0.13, '#e0263b'); }
      else if (kind === 'pizza') { m.box(0, b, 0, s * 1.6, s * 1.45, 0.24, '#ffd25a', { ink: 0.04, tx: 1 }); m.box(0, b + s * 1.4, 0, s * 1.75, s * 0.26, 0.42, '#c98240', I); for (const q of [[-0.45, 1.1], [0.42, 1.15], [0, 0.7], [-0.4, 0.4], [0.45, 0.45]]) m.ball(q[0] * s, b + q[1] * s, 0.12, s * 0.16, s * 0.16, 0.05, '#d8402f', { n: 8 }); }
      else if (kind === 'burger') { m.cyl(0, b, 0, s * 0.68, s * 0.75, s * 0.3, 12, '#dd9a4a', I); m.cyl(0, b + s * 0.3, 0, s * 0.82, s * 0.82, s * 0.1, 12, '#6fc04a'); m.cyl(0, b + s * 0.4, 0, s * 0.76, s * 0.76, s * 0.2, 12, '#6b3a22', I); m.box(0, b + s * 0.6, 0, s * 1.3, 0.06, s * 1.3, '#ffcf3a'); m.ball(0, b + s * 0.68, 0, s * 0.76, s * 0.55, s * 0.76, '#e5a552', { ink: 0.04, n: 12, k: 6 }); }
      else if (kind === 'fish') { m.ball(0, b + s * 0.7, 0, s * 0.95, s * 0.5, s * 0.3, r.pick(['#ff8a3d', '#4ab8e0', '#ffd24a']), { ink: 0.04, n: 10, k: 6 }); for (const q of [0.03, -0.03]) m.poly(q > 0 ? [[s * 0.8, b + s * 0.7, q], [s * 1.45, b + s * 0.25, q], [s * 1.45, b + s * 1.15, q]] : [[s * 1.45, b + s * 1.15, q], [s * 1.45, b + s * 0.25, q], [s * 0.8, b + s * 0.7, q]], '#e0602a'); m.ball(-s * 0.6, b + s * 0.82, s * 0.2, s * 0.12, s * 0.12, s * 0.08, '#ffffff'); m.ball(-s * 0.63, b + s * 0.82, s * 0.28, s * 0.06, s * 0.06, s * 0.05, '#222'); }
      else if (kind === 'book') { m.box(0, b, 0, s * 1.2, s * 1.5, s * 0.36, '#fff6e2', { bottom: 1 }); for (const q of [-1, 1]) m.box(0, b - 0.04, s * 0.2 * q, s * 1.3, s * 1.6, 0.09, '#3f6fb5', I); m.box(-s * 0.63, b - 0.04, 0, 0.1, s * 1.6, s * 0.46, '#2f5590'); m.box(0, b + s * 0.8, s * 0.24, s * 0.8, s * 0.3, 0.05, '#ffd76a'); }
      else if (kind === 'cake') { m.cyl(0, b, 0, s * 0.8, s * 0.8, s * 0.5, 12, '#f8d7e3', I); m.cyl(0, b + s * 0.5, 0, s * 0.55, s * 0.55, s * 0.45, 12, '#fff3e0', I); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; m.box(sin(a) * s * 0.33, b + s * 0.95, cos(a) * s * 0.33, 0.08, s * 0.32, 0.08, '#6ad0ff'); m.box(sin(a) * s * 0.33, b + s * 1.27, cos(a) * s * 0.33, 0.09, 0.14, 0.09, '#ffd24a', { buf: 'glow' }); } }
      else if (kind === 'noodle') { m.cyl(0, b, 0, s * 0.4, s * 0.85, s * 0.6, 12, '#d8392b', I); m.cyl(0, b + s * 0.58, 0, s * 0.76, s * 0.76, 0.08, 12, '#f2d38a'); for (const q of [0, 0.14]) m.box(s * 0.2 + q, b + s * 0.5, q, 0.09, s * 1.3, 0.09, '#8a5a3a', { sx: s * 0.5 }); }
      else if (kind === 'hat') { m.cyl(0, b, 0, s * 0.95, s * 0.95, s * 0.1, 14, '#23202b', I); m.cyl(0, b + s * 0.1, 0, s * 0.55, s * 0.62, s * 0.95, 14, '#3a3548', I); m.cyl(0, b + s * 0.12, 0, s * 0.58, s * 0.59, s * 0.2, 14, '#c0304f'); }
      else if (kind === 'clock') clockFace(m, 0, b + s * 0.8, 0.1, s * 0.8, '#8a5a3a');
      else if (kind === 'star') { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.42 : 1; P.push([-sin(a) * s * q, b + s + cos(a) * s * q]); } for (let i = 0; i < 10; i++) { const p = P[i], q = P[(i + 1) % 10]; m.poly([[0, b + s, 0.25], [p[0], p[1], 0], [q[0], q[1], 0]], '#ffd23f', 'glow'); m.poly([[0, b + s, -0.25], [q[0], q[1], 0], [p[0], p[1], 0]], '#ffb52f'); } }
      else if (kind === 'fruit') { m.ball(0, b + s * 0.7, 0, s * 0.75, s * 0.7, s * 0.7, r.pick(['#e0263b', '#ff9a2e', '#7ac74f', '#f2d43a']), { ink: 0.04, n: 10, k: 6 }); m.box(0, b + s * 1.35, 0, 0.1, s * 0.3, 0.1, '#6b4a2a'); m.ball(s * 0.25, b + s * 1.52, 0, s * 0.28, s * 0.08, s * 0.14, '#4fae4a'); }
      else if (kind === 'game') { m.box(0, b + s * 0.3, 0, s * 1.7, s * 0.85, s * 0.35, '#5b4bff', { ink: 0.04, bottom: 1 }); m.box(-s * 0.45, b + s * 0.65, s * 0.19, s * 0.45, s * 0.14, 0.06, '#ffffff'); m.box(-s * 0.45, b + s * 0.5, s * 0.19, s * 0.14, s * 0.45, 0.06, '#ffffff'); m.ball(s * 0.35, b + s * 0.85, s * 0.2, s * 0.13, s * 0.13, s * 0.08, '#ff5a6a'); m.ball(s * 0.6, b + s * 0.65, s * 0.2, s * 0.13, s * 0.13, s * 0.08, '#ffd24a'); }
      else if (kind === 'barber') { m.cyl(0, b, 0, s * 0.24, s * 0.24, s * 1.6, 10, '#ffffff', I); for (let i = 0; i < 5; i++) m.cyl(0, b + s * (0.08 + i * 0.31), 0, s * 0.255, s * 0.255, s * 0.14, 10, i % 2 ? '#e0263b' : '#3d7be0'); m.ball(0, b + s * 1.75, 0, s * 0.28, s * 0.28, s * 0.28, '#dfe6ea', I); }
      else if (kind === 'flower') { m.box(0, b, 0, 0.14, s * 0.7, 0.14, '#4f9d4a'); const c = r.pick(BLOOM); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.ball(sin(a) * s * 0.45, b + s * 1.15 + cos(a) * s * 0.45, 0, s * 0.27, s * 0.27, s * 0.12, c, I); } m.ball(0, b + s * 1.15, 0.05, s * 0.26, s * 0.26, s * 0.2, '#ffd23f', I); }
      else if (kind === 'music') { m.ball(0, b + s * 0.4, 0, s * 0.5, s * 0.42, s * 0.17, '#c9572f', { ink: 0.04, n: 9 }); m.ball(0, b + s * 0.9, 0, s * 0.38, s * 0.33, s * 0.16, '#c9572f', { ink: 0.04, n: 9 }); m.box(0, b + s * 0.95, 0.04, s * 0.14, s * 1.1, 0.12, '#5a3a22', I); m.box(0, b + s * 2, 0.04, s * 0.26, s * 0.3, 0.12, '#23202b'); m.ball(0, b + s * 0.62, s * 0.16, s * 0.14, s * 0.14, 0.04, '#23202b'); }
      else if (kind === 'magic') { m.cyl(0, b, 0, s * 0.45, s * 0.3, s * 0.35, 8, '#8a5a3a', I); m.ball(0, b + s * 0.9, 0, s * 0.62, s * 0.62, s * 0.62, '#b48aff', { buf: 'glow', ink: 0.04, n: 10, k: 6 }); }
      else if (kind === 'taco') { m.ball(0, b + s * 0.35, 0, s * 0.9, s * 0.62, s * 0.3, '#f0b64a', { ink: 0.04, n: 10, k: 6 }); for (let i = 0; i < 6; i++) m.ball(-s * 0.6 + i * s * 0.24, b + s * (0.72 + sin(i / 5 * PI) * 0.24), 0, s * 0.17, s * 0.14, s * 0.24, r.pick(['#6fc04a', '#e0402f', '#fff3d6'])); }
      else if (kind === 'pet') { m.ball(0, b + s * 0.8, 0, s * 0.62, s * 0.58, s * 0.5, '#d9a066', { ink: 0.04, n: 9, k: 6 }); for (const q of [-1, 1]) { m.ball(q * s * 0.6, b + s * 0.85, 0, s * 0.18, s * 0.45, s * 0.16, '#8a5a3a', I); m.ball(q * s * 0.23, b + s * 0.95, s * 0.46, s * 0.09, s * 0.12, 0.06, '#23202b'); } m.ball(0, b + s * 0.68, s * 0.52, s * 0.14, s * 0.1, s * 0.1, '#23202b'); }
      else if (kind === 'toy') { const c = r.shuffle(['#e0263b', '#3d7be0', '#ffd24a', '#4fae4a', '#ff8ac0']); for (const [q, yy, i] of [[-0.42, 0, 0], [0.42, 0, 1], [0, 0.75, 2]]) m.at(q * s, b + yy * s, 0, 0.3 - i * 0.35, () => m.box(0, 0, 0, s * 0.72, s * 0.72, s * 0.72, c[i], I)); }
      else { m.box(0, b, 0, s * 1.6, s, 0.3, r.pick(DOORS), I); m.box(0, b + s * 0.12, 0.13, s * 1.3, s * 0.75, 0.08, '#fff6e2'); m.ball(0, b + s * 0.5, 0.2, s * 0.24, s * 0.24, 0.06, r.pick(DOORS), { n: 9 }); }
    });
  }
  function clockFace(m, x, y, z, s, rim) { m.at(x, y, z, 0, () => { m.cyl(0, -0.06, 0, s, s, 0.12, 18, rim || '#4a4252', { ink: 0.03, bottom: 1 }); m.cyl(0, 0.06, 0, s * 0.86, s * 0.86, 0.02, 18, '#fff6e2'); m.box(0, 0.08, -s * 0.25, s * 0.1, 0.03, s * 0.6, '#23202b'); m.box(s * 0.18, 0.08, 0, s * 0.45, 0.03, s * 0.1, '#23202b'); }, [PI / 2, 0]); }
  function parasol(m, r, x, y, z, R, h) { const a = r.pick(DOORS), n = 8; m.cyl(x, y, z, 0.03, 0.03, h, 4, '#aaa'); for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU; m.both([[x + sin(p) * R, y + h - 0.35, z + cos(p) * R], [x + sin(q) * R, y + h - 0.35, z + cos(q) * R], [x, y + h, z]], i % 2 ? a : '#fffaf0'); } }
  /** the ground floor of a shop */
  function shopfront(m, r, w, h, D, S) {
    const c = S.color, dx = r.pick([-1, 0, 1]) * (w / 2 - 1.1); m.box(0, 0, 0.05, w - 0.1, h - 0.15, 0.14, D.shopBase);
    const parts = [], x0 = -w / 2 + 0.3, x1 = w / 2 - 0.3; if (dx - 0.8 - x0 > 0.9) parts.push([x0, dx - 0.8]); if (x1 - dx - 0.8 > 0.9) parts.push([dx + 0.8, x1]);
    for (const [p, q] of parts) { m.box((p + q) / 2, 0.42, 0.13, q - p, h - 1.45, 0.08, D.trim); const lit = r.yes(0.6 + D.lit); m.quad(p + 0.09, 0.52, q - 0.09, h - 1.12, 0.18, lit ? '#fff0c4' : '#a9d9e6', lit ? 'glow' : 'glass'); const bars = Math.floor((q - p) / 1.9); for (let i = 1; i <= bars; i++) m.box(p + i * (q - p) / (bars + 1), 0.45, 0.2, 0.09, h - 1.55, 0.06, D.trim); const n = Math.floor((q - p) / 0.55); if (r.yes(0.6)) { m.quad(p + 0.1, 1.5, q - 0.1, 1.55, 0.185, D.trim); for (let i = 0; i < n; i++) if (r.yes(0.6)) m.quad(p + 0.25 + i * 0.55, 1.55, p + 0.5 + i * 0.55, 1.55 + r.n(0.15, 0.45), 0.19, r.pick(CARC)); } for (let i = 0; i < n; i++) if (r.yes(0.75)) m.quad(p + 0.25 + i * 0.55, 0.53, p + 0.42 + i * 0.55 + r.n(0, 0.16), 0.53 + r.n(0.15, 0.6), 0.19, r.pick(['#ff7a7a', '#ffd24a', '#6ac0ff', '#8fdc7a', '#c79aff', c])); }
    m.box(dx, 0, 0.13, 1.3, 2.4, 0.08, D.trim); m.quad(dx - 0.52, 0.05, dx + 0.52, 2.28, 0.18, D.doorC); m.quad(dx - 0.38, 0.75, dx + 0.38, 2.1, 0.19, '#a9d9e6', 'glass'); m.box(dx, 0, 0.45, 1.6, 0.1, 0.6, '#b9b2a6');
    const sw = Math.min(w - 0.4, 6.4), sh = clamp(sw / 4.8, 0.6, 1.05); m.box(0, h - 0.12 - sh * 0.5, 0.2, sw + 0.16, sh + 0.12, 0.2, shade(c, -0.35), { ink: 0.035, bottom: 1 }); m.quad(-sw / 2, h - 0.06 - sh * 0.5, sw / 2, h - 0.06 + sh * 0.5, 0.31, '#ffffff', 'sign', S.uv);
    const aw = D.awning, ay = h - 0.25 - sh * 0.5, dp = r.n(1.05, 1.6), n = Math.max(3, Math.round(w / 0.62)), c2 = r.pick(['#fffaf0', '#fff1d0', shade(c, 0.55)]);
    if (aw === 'stripe' || aw === 'scallop') for (let i = 0; i < n; i++) { const a = -w / 2 + 0.05 + i * (w - 0.1) / n, b = a + (w - 0.1) / n, cc = i % 2 ? c : c2; m.both([[a, ay - 0.5, dp], [b, ay - 0.5, dp], [b, ay, 0.12], [a, ay, 0.12]], cc); m.poly(aw === 'scallop' ? [[a, ay - 0.5, dp], [(a + b) / 2, ay - 0.82, dp], [b, ay - 0.5, dp]] : [[a, ay - 0.72, dp], [b, ay - 0.72, dp], [b, ay - 0.5, dp], [a, ay - 0.5, dp]], cc); }
    else if (aw === 'flat') { m.box(0, ay - 0.25, dp / 2, w - 0.1, 0.14, dp, shade(c, -0.2), { ink: 0.03, bottom: 1 }); for (const q of [-1, 1]) m.cyl(q * (w / 2 - 0.3), 0, dp - 0.15, 0.06, 0.06, ay - 0.25, 6, '#4a4650'); }
    else for (let i = 0; i < n; i++) m.ball(-w / 2 + (i + 0.5) * w / n, ay - 0.1, 0.3, 0.09, 0.09, 0.09, '#fff0a8', { buf: 'glow', n: 5, k: 3 });
    const out = r.i(0, 5), ex = w / 2 - 0.8;
    if (out === 0) { m.box(-dx * 0.6 + 0.4, 0, 1.9, 0.7, 1.05, 0.5, '#5a3a22', { tz: 0.1 }); } else if (out === 1) for (const q of [-1, 1]) { m.cyl(q * w / 4, 0.72, 2.1, 0.45, 0.45, 0.05, 10, '#fff6e2', { bottom: 1 }); parasol(m, r, q * w / 4, 0, 2.1, 0.95, 2.4); for (const u of [-1, 1]) m.box(q * w / 4 + u * 0.7, 0, 2.1, 0.34, 0.45, 0.34, D.accent); }
    else if (out === 2) for (let i = 0; i < 3; i++) { m.box(ex - i * 0.75, 0, 0.7, 0.66, 0.5, 0.5, '#b9824a', { ink: 0.02 }); for (let j = 0; j < 5; j++) m.ball(ex - 0.2 - i * 0.75 + (j % 3) * 0.2, 0.55, 0.6 + (j > 2 ? 0.2 : 0), 0.12, 0.12, 0.12, ['#ff9a2e', '#7ac74f', '#e0263b'][i], { n: 5, k: 3 }); } else if (out === 3) { m.box(ex, 0, 0.55, 0.85, 1.8, 0.7, r.pick(CARC), { ink: 0.03 }); m.quad(ex - 0.34, 0.5, ex + 0.2, 1.65, 0.91, '#e8fbff', 'glow'); }
  }
  /** things on a flat roof */
  function roofStuff(m, r, w, d, D, n, city) {
    const kinds = r.shuffle(['tank', 'ac', 'garden', 'hut', 'antenna', 'solar', 'sky', 'pigeons', 'chairs', 'board', 'dish', 'chimney', 'pool', 'laundry', 'greenhouse']), spots = r.shuffle([[-0.27, -0.25], [0.27, -0.25], [0, 0.22], [-0.27, 0.25], [0.27, 0.25]]), a = Math.min(w, d) * 0.3;
    for (let i = 0; i < Math.min(n, spots.length); i++) m.at(spots[i][0] * w, 0, -d / 2 + spots[i][1] * d, 0, () => {
      const k = kinds[i];
      if (k === 'tank') { for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(p * 0.6, 0, q * 0.6, 0.12, 1.2, 0.12, '#5a4a3a'); m.cyl(0, 1.2, 0, 0.95, 0.95, 1.7, 10, '#a8703f', { ink: 1, bottom: 1 }); m.cyl(0, 2.9, 0, 1.08, 0, 0.8, 10, '#6b4a3a', { ink: 1 }); }
      else if (k === 'ac') { const c = r.i(1, 3); for (let j = 0; j < c; j++) { m.box((j - 1) * 1.15, 0, 0, 0.95, 0.8, 0.95, '#c3c9cc', { ink: 0.03 }); m.cyl((j - 1) * 1.15, 0.8, 0, 0.33, 0.33, 0.08, 8, '#5f676b'); } }
      else if (k === 'garden') { m.box(0, 0, 0, a * 1.6, 0.35, a * 1.2, '#8a5a3a', { ink: 0.03, top: '#5a3f2a' }); for (let j = 0; j < 7; j++) m.ball(r.n(-a, a) * 0.65, 0.5, r.n(-a, a) * 0.45, 0.28, r.n(0.25, 0.6), 0.28, r.pick(['#4f9d4a', '#7ac74f', '#ff8a4a', '#e0506a'])); }
      else if (k === 'hut') { m.box(0, 0, 0, 2, 2.2, 1.8, D.wall, { ink: 1, top: '#6d6a70' }); m.quad(-0.4, 0, 0.4, 1.8, 0.92, D.doorC); }
      else if (k === 'antenna') { m.cyl(0, 0, 0, 0.07, 0.03, 4.5, 5, '#d8dde0'); for (let j = 0; j < 4; j++) m.box(0, 2.4 + j * 0.5, 0, 1.3 - j * 0.25, 0.05, 0.05, '#d8dde0'); m.ball(0, 4.55, 0, 0.1, 0.1, 0.1, '#ff4040', { buf: 'glow' }); }
      else if (k === 'solar') for (let j = 0; j < 3; j++) m.both([[-0.9, 0.2, j * 0.95 - 0.2], [0.9, 0.2, j * 0.95 - 0.2], [0.9, 0.8, j * 0.95 - 0.8], [-0.9, 0.8, j * 0.95 - 0.8]], '#2a4a8a');
      else if (k === 'sky') { m.box(0, 0, 0, 1.8, 0.5, 1.4, D.trim); m.gable(0, 0.5, 0, 1.7, 0.6, 1.3, '#a9d9e6'); }
      else if (k === 'pigeons') for (let j = 0; j < 5; j++) { const q = r.n(-1, 1), u = r.n(-1, 1); m.ball(q, 0.16, u, 0.1, 0.12, 0.17, '#8d94a3', { n: 5, k: 3 }); m.ball(q, 0.32, u + 0.1, 0.07, 0.07, 0.07, '#5f7f78', { n: 5, k: 3 }); }
      else if (k === 'chairs') { for (const q of [-0.6, 0.6]) { m.box(q, 0.25, 0, 0.55, 0.08, 1.3, D.accent, { bottom: 1 }); m.box(q, 0.3, -0.65, 0.55, 0.6, 0.08, '#fffaf0'); } parasol(m, r, 0, 0, 0, 1.2, 2.4); }
      else if (k === 'dish') { m.box(0, 0, 0, 0.2, 0.9, 0.2, '#888'); m.at(0, 1.1, 0, r() * 6, () => m.cyl(0, 0, 0, 0.1, 0.75, 0.25, 10, '#eef2f4', { ink: 0.03, bottom: 1 }), [0.9, 0]); }
      else if (k === 'chimney') { m.box(0, 0, 0, 0.8, 1.7, 0.7, '#a4533f', { ink: 0.03 }); m.box(0, 1.7, 0, 1, 0.18, 0.9, '#6b3a30'); m.cyl(0, 1.88, 0, 0.16, 0.13, 0.4, 6, '#c96f4a'); }
      else if (k === 'pool') { m.box(0, 0, 0, a * 1.9, 0.5, a * 1.3, '#f2f4f2', { ink: 0.03 }); m.flat(-a * 0.85, -a * 0.55, a * 0.85, a * 0.55, 0.53, '#3fc8e8'); m.at(a * 0.3, 0.62, 0, 0, () => m.ring(0, 0, 0, 0.3, 0.1, 8, '#ff7ab8'), [PI / 2, 0]); }
      else if (k === 'laundry') { for (const q of [-1.4, 1.4]) m.box(q, 0, 0, 0.08, 1.7, 0.08, '#777'); m.box(0, 1.62, 0, 2.8, 0.03, 0.03, '#eee'); for (let j = 0; j < 4; j++) { const hh = r.n(0.6, 0.95); m.box(-1 + j * 0.65, 1.62 - hh, 0, 0.5, hh, 0.03, r.pick(['#ffffff', '#ff8a8a', '#8ac0ff', '#ffe08a', '#b8e8a8'])); } }
      else if (k === 'greenhouse') { m.box(0, 0, 0, 2.4, 1.3, 1.7, '#bfe9df', { ink: 0.03 }); m.gable(0, 1.3, 0, 2.5, 0.8, 1.8, '#d4f3ec', '#d4f3ec', { ink: 1 }); }
      else { for (const q of [-1.6, 1.6]) m.box(q, 0, 0, 0.14, 1.3, 0.14, '#4a4650'); m.box(0, 1.2, 0, 4.4, 1.05, 0.16, '#4a4650', { ink: 0.04, bottom: 1 }); m.quad(-2.1, 1.29, 2.1, 2.16, 0.1, '#ffffff', 'sign', city.signs.ad()); }
    });
  }
  function flatRoof(m, r, w, d, y, D, city, n) {
    m.flat(-w / 2, -d, w / 2, 0, y + 0.01, '#8b8784'); const h = 0.55, p = D.parapet; for (const [x, z, a, b] of [[0, -0.12, w + 0.12, 0.3], [0, -d + 0.12, w + 0.12, 0.3], [-w / 2 + 0.12, -d / 2, 0.3, d], [w / 2 - 0.12, -d / 2, 0.3, d]]) m.box(x, y - 0.02, z, a, h, b, D.trim, { ink: 0.035 });
    if (p === 'teeth') for (let i = 0; i < Math.floor(w / 1.1); i++) m.box(-w / 2 + 0.55 + i * 1.1, y + h, -0.12, 0.6, 0.4, 0.3, D.trim); if (p === 'crest') { m.box(0, y + h, -0.12, w * 0.45, 0.6, 0.3, D.trim, { tx: 0.6, ink: 0.03 }); m.ball(0, y + h + 0.3, 0.06, 0.22, 0.22, 0.06, D.accent, { n: 8 }); } if (p === 'cornice') m.box(0, y - 0.35, 0.12, w + 0.4, 0.38, 0.4, D.trim, { ink: 0.03, bottom: 1 });
    m.at(0, y, 0, 0, () => roofStuff(m, r, w, d, D, n === undefined ? r.i(1, 3) : n, city));
  }
  function pitchedRoof(m, r, w, d, y, D, kind) {
    const c = D.roofC, s = Math.min(w, d), h = s * r.n(0.32, 0.62), ov = 0.35, z = -d / 2, I = { ink: 1 };
    if (kind === 'side') m.gable(0, y, z, w + ov, h, d + ov * 2, c, D.wall, I);
    else if (kind === 'front') m.at(0, y, z, PI / 2, () => m.gable(0, 0, 0, d + ov, h, w + ov, c, D.wall, I));
    else if (kind === 'hip') m.gable(0, y, z, w + ov * 2, h, d + ov * 2, c, c, { ink: 1, ridge: s * 0.45 });
    else if (kind === 'mansard') { m.box(0, y, z, w + 0.3, 2.1, d + 0.3, c, { ink: 1, tx: 1 - 1.4 / w, tz: 1 - 1.4 / d, top: shade(c, -0.25) }); const n = Math.max(1, Math.floor(w / 2.4)); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; m.box(x, y + 0.35, -0.25, 1.1, 1.25, 0.8, D.trim, { ink: 0.03 }); m.quad(x - 0.38, y + 0.5, x + 0.38, y + 1.4, 0.16, D.glass, 'glass'); m.gable(x, y + 1.6, -0.25, 1.3, 0.45, 0.95, c, c); } }
    else if (kind === 'witch') { m.box(0, y, z, w + 0.5, h * 0.5, d + 0.5, c, { ink: 1, tx: 0.55, tz: 0.55 }); m.box(0, y + h * 0.5, z, (w + 0.5) * 0.55, h * 2.1, (d + 0.5) * 0.55, c, { ink: 1, tx: 0, tz: 0, sx: r.n(-0.8, 0.8) }); }
    else if (kind === 'dome') { m.flat(-w / 2, -d, w / 2, 0, y + 0.01, '#8b8784'); m.cyl(0, y, z, s * 0.46, s * 0.46, 0.7, 14, D.trim, I); m.ball(0, y + 0.7, z, s * 0.44, s * 0.42, s * 0.44, c, { ink: 1, n: 14, k: 8 }); m.cyl(0, y + 0.6 + s * 0.42, z, 0.1, 0.02, 1.4, 5, '#ffd76a'); }
    else if (kind === 'step') { m.at(0, y, z, PI / 2, () => m.gable(0, 0, 0, d - 0.3, h, w - 0.4, c, D.wall, I)); for (let i = 0; i < 4; i++) m.box(0, y + i * h / 4 * 1.05, -0.15, w * (1 - i / 4), h / 4 * 1.05 + 0.02, 0.36, D.wall, { ink: 0.035, top: D.trim }); }
    if (r.yes(0.65) && kind !== 'dome' && kind !== 'witch') { const x = r.pick([-1, 1]) * w * 0.28, zz = -d * r.n(0.3, 0.7); m.box(x, y + h * 0.15, zz, 0.75, h * 0.85 + 0.9, 0.65, '#a4533f', { ink: 0.035 }); m.box(x, y + h + 0.9, zz, 0.92, 0.16, 0.82, '#6b3a30'); m.cyl(x, y + h + 1.05, zz, 0.15, 0.12, 0.35, 6, '#c96f4a'); }
  }
  const near = (a, b) => { const p = rgb(a), q = rgb(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 0.2; };
  /** the choices that make a building. city.used stops the same design twice; `last` stops neighbours looking alike */
  function design(r, city, type, last) {
    const W = PALS[city.pal], R = ROOFS[city.pal]; let D, sig;
    for (let k = 0; k < 200; k++) {
      const wi = r.i(0, W.length - 1), ac = r.i(0, DOORS.length - 1);
      D = { type, wall: shade(W[wi], r.n(-0.1, 0.1)), roofC: shade(r.pick(R), r.n(-0.08, 0.08)), trim: r.pick(TRIM), accent: DOORS[ac], doorC: r.pick(DOORS), glass: r.pick(GLASS), shopBase: r.pick(['#4a4252', '#fffaf0', '#7a5a4a', '#2f5f6a', '#8a3f4f', '#3f6a4a']),
        win: r.pick(type === 'tower' ? ['strip', 'tall', 'strip', 'pane'] : ['cross', 'shutter', 'arch', 'pane', 'cross', 'shutter']), gap: r.n(1.9, 2.9), ww: r.n(0.95, 1.45), wh: r.n(0.42, 0.56), skip: r.yes(0.18), odd: r.i(0, 4), band: r.yes(0.35), boxes: r.yes(0.45), ac: r.yes(0.3), awn: r.yes(0.25), lit: city.night ? r.n(0.35, 0.7) : 0.08,
        door: r.pick(['step', 'hood', 'double']), awning: r.pick(['stripe', 'scallop', 'flat', 'bulbs', 'stripe']), parapet: r.pick(['plain', 'teeth', 'crest', 'cornice']), roof: r.pick(['flat', 'side', 'front', 'hip', 'mansard', 'step', 'flat', city.wonky > 0.3 || city.pal === 'spooky' ? 'witch' : 'dome']), fh: r.n(2.9, 3.5), form: r.i(0, 6), deco: r.i(0, 7) };
      if (last && k < 25 && (near(last.wall, D.wall) || last.roof === D.roof || (last.win === D.win && last.trim === D.trim))) continue;
      sig = [type, wi, D.roof, D.win, D.form, D.parapet, D.deco, D.awning, ac].join('|'); if (!city.used.has(sig)) break;
    }
    city.used.add(sig); D.lean = r.yes(city.wonky) ? r.n(-1, 1) * 0.06 * (0.4 + city.wonky) : 0; return D;
  }
  function building(m, r, city, type, w, d, floors, sides, last, shop) {
    const D = design(r, city, type, last), I = { ink: 1 }; D.H = 0;
    const go = () => {
      if (type === 'tower') return tower(m, r, city, D, w, d, floors, shop);
      const gh = shop ? r.n(3.7, 4.4) : 0, up = shop ? floors - 1 : floors, H = gh + up * D.fh, form = floors > 2 ? D.form : 0, all = [1, 1, 1, 1];
      const top = (hh, a, b, n) => { D.H = Math.max(D.H, hh); if (D.roof === 'flat' || floors > 5 || Math.max(a, b) > 17) flatRoof(m, r, a, b, hh, D, city, n); else pitchedRoof(m, r, a, b, hh, D, D.roof === 'dome' && Math.min(a, b) < 6 ? 'hip' : D.roof); };
      if (form === 1 && floors > 3) { const f1 = Math.ceil(up * 0.6), h1 = gh + f1 * D.fh, W = w - 1.2, B = d - 2.6; m.box(0, 0, -d / 2, w, h1, d, D.wall, I); around(m, r, 0, -d / 2, w, d, gh, f1, D.fh, D, sides); m.flat(-w / 2, -d, w / 2, 0, h1 + 0.01, '#8b8784'); m.box(0, h1, -0.1, w + 0.1, 0.7, 0.2, D.trim, { ink: 0.03 }); for (let i = 0; i < 3; i++) m.ball(-w / 3 + i * w / 3, h1 + 0.6, -0.8, 0.45, 0.5, 0.45, r.pick(GREEN)); m.at(0, 0, -2.2, 0, () => { m.box(0, h1, -B / 2, W, H - h1, B, shade(D.wall, 0.1), I); around(m, r, 0, -B / 2, W, B, h1, up - f1, D.fh, D, all); top(H, W, B); }); }
      else if (form === 2 && w > 8.5) { m.box(0, 0, -d / 2, w, H, d, D.wall, I); around(m, r, 0, -d / 2, w, d, gh, up, D.fh, D, sides); top(H, w, d); const q = r.pick([-1, 1]), R = r.n(1.5, 2.1), hh = H + r.n(1.5, 3.5), cx = q * (w / 2 - R * 0.7), cz = -R * 0.55; m.cyl(cx, gh, cz, R, R, hh - gh, 10, shade(D.wall, 0.12), { ink: 1, bottom: 1 }); const D2 = Object.assign({}, D, { win: 'pane', boxes: 0, ac: 0, awn: 0 }); for (let f = 0; f <= up; f++) for (let a = -1; a <= 1; a++) { const an = a * 0.75 + q * 0.4; m.at(cx + sin(an) * R * 0.96, 0, cz + cos(an) * R * 0.96, an, () => windowAt(m, r, 0, gh + f * D.fh + D.fh * 0.3, 0.7, D.fh * 0.45, 0, D2)); } const rh = R * r.n(1.4, 2.4); m.cyl(cx, hh, cz, R + 0.35, 0, rh, 10, D.roofC, { ink: 1, bottom: 1 }); m.cyl(cx, hh + rh - 0.3, cz, 0.06, 0.02, 1.5, 4, '#ffd76a'); }
      else if (form === 3 && floors > 2) { let y = gh || D.fh, left = gh ? up : up - 1, a = w, dx = 0; m.box(0, 0, -d / 2, w, y, d, D.wall, I); if (!gh) around(m, r, 0, -d / 2, w, d, 0, 1, D.fh, D, [0, sides[1], sides[2], sides[3]]); while (left > 0) { const n = Math.min(left, r.i(1, 2)), h = n * D.fh; dx = r.n(-0.6, 0.6); a = w - r.n(0, 1.6); const dz = r.n(-0.3, 0.35), c = r.pick(PALS[city.pal]); m.at(dx, 0, dz, 0, () => { m.box(0, y, -d / 2, a, h, d - 0.4, c, { ink: 1, bottom: 1 }); around(m, r, 0, -d / 2, a, d - 0.4, y, n, D.fh, D, all); }); y += h; left -= n; } m.at(dx, 0, -0.3, 0, () => top(y, a - 0.2, d - 1)); }
      else if (form === 4 && w > 10) { const ww = w * 0.36, md = d * 0.55; for (const q of [-1, 1]) { const cut = q < 0 && up > 2 ? 1 : 0, hh = H - cut * D.fh; m.at(q * (w / 2 - ww / 2), 0, 0, 0, () => { m.box(0, 0, -d / 2, ww, hh, d, D.wall, I); around(m, r, 0, -d / 2, ww, d, gh, up - cut, D.fh, D, [1, 1, sides[2], 1]); top(hh, ww, d, 1); }); } m.at(0, 0, md - d, 0, () => { const hh = H - D.fh; m.box(0, 0, -md / 2, w * 0.3, hh, md, shade(D.wall, -0.12), I); facade(m, r, w * 0.28, gh || D.fh, up - 2, D.fh, D); m.flat(-w * 0.15, -md, w * 0.15, 0, hh + 0.02, '#8b8784'); }); }
      else { m.box(0, 0, -d / 2, w, H, d, D.wall, I); around(m, r, 0, -d / 2, w, d, gh, up, D.fh, D, sides); top(H, w, d); }
      if (shop) shopfront(m, r, w, gh, D, shop); else door(m, r, r.pick([-0.25, 0, 0.25]) * w, D);
      if (shop) { if (r.yes(0.55) && floors < 5 && D.roof === 'flat') prop(m, r, shop.kind, r.pick([-0.2, 0, 0.2]) * w, D.H + 0.5, -1.2, r.n(1, 1.6)); else if (r.yes(0.6)) prop(m, r, shop.kind, r.pick([-1, 1]) * (w / 2 - 0.7), gh + 0.1, 0.55, 0.45); }
      const u0 = gh || D.fh, uf = gh ? up : up - 1, dk = D.deco, rail = '#4a4650';
      if (dk === 1 && uf > 1) for (let f = 0; f < uf; f++) { const y = u0 + f * D.fh, x = w * 0.18; m.box(x, y, 0.75, w * 0.42, 0.1, 1.3, rail, { bottom: 1 }); for (let i = 0; i <= 6; i++) m.box(x - w * 0.2 + i * w * 0.4 / 6, y, 1.36, 0.05, 0.9, 0.05, rail); m.box(x, y + 0.9, 1.36, w * 0.42, 0.06, 0.07, rail); if (f < uf - 1) for (const q of [-0.3, 0.3]) m.box(x + q, y, 0.7, 0.06, D.fh, 0.06, rail, { sx: f % 2 ? 1.2 : -1.2 }); }
      else if (dk === 2 && uf > 0) for (let f = 0; f < uf; f++) for (const q of w > 9 ? [-0.25, 0.25] : [0]) { const y = u0 + f * D.fh; if (r.yes(0.2)) continue; m.box(q * w, y, 0.55, 2.4, 0.16, 1.1, D.trim, { ink: 0.03, bottom: 1 }); m.box(q * w, y + 0.16, 1.02, 2.4, 0.75, 0.1, D.odd % 2 ? D.accent : '#cfe6ea'); if (r.yes(0.5)) m.ball(q * w + r.n(-0.8, 0.8), y + 0.5, 0.6, 0.28, 0.4, 0.28, '#5aa64f'); }
      else if (dk === 3) for (let i = 0; i < 9; i++) m.ball(-w / 2 + r.n(0.2, w * 0.3), r.n(0.3, Math.min(D.H, 11) - 1), 0.08, r.n(0.5, 1), r.n(0.5, 1), 0.2, r.pick(GREEN));
      else if (dk === 4 && uf > 0) { const x = -w / 2 + 0.5, hh = Math.min(uf * D.fh, 5) - 0.4, S = city.signs.add(shop ? shop.icon + shop.icon + shop.icon : r.pick(['HOTEL', 'ROOMS', 'YOGA', 'DENTIST', 'DANCE', 'KARATE', 'LAWYER', 'TAILOR', 'RADIO', 'LOFTS']) + (r.yes(0.4) ? ' ' + r.i(2, 88) : ''), '', D.accent), uv = [S[3], S[0], S[1], S[2]]; m.at(x, u0 + 0.2, 0.85, 0, () => { m.box(0, 0, 0, 0.18, hh, 1.1, shade(D.accent, -0.3), { ink: 0.035, bottom: 1 }); m.poly([[0.1, 0.1, 0.45], [0.1, 0.1, -0.45], [0.1, hh - 0.1, -0.45], [0.1, hh - 0.1, 0.45]], '#ffffff', 'sign', uv); m.poly([[-0.1, 0.1, -0.45], [-0.1, 0.1, 0.45], [-0.1, hh - 0.1, 0.45], [-0.1, hh - 0.1, -0.45]], '#ffffff', 'sign', uv); }); }
      else if (dk === 6 && !shop) m.box(0, 0, 0.02, w + 0.04, 1.1, 0.12, shade(D.wall, -0.35));
    };
    if (D.lean) m.at(0, 0, 0, 0, go, [0, D.lean]); else go();
    m.wall(0, 0, -d / 2, w, D.H || 6, d); return D;
  }
  function tower(m, r, city, D, w, d, floors, shop) {
    const I = { ink: 1 }, fh = r.n(2.9, 3.4), kind = r.pick(['slab', 'steps', 'twist', 'round', 'wedge', 'twin', 'blocks', 'taper', 'hex']), gh = shop ? 4 : 4.4, c = D.wall, z = -d / 2, W = w - 0.8, Q = d - 0.8; let H = gh + floors * fh; D.roof = 'tower';
    m.box(0, 0, z, w, gh, d, shade(c, -0.18), I); m.flat(-w / 2, -d, w / 2, 0, gh + 0.01, '#8b8784'); if (shop) shopfront(m, r, w, gh, D, shop); else { m.quad(-w * 0.4, 0.3, w * 0.4, gh - 1, 0.03, '#cfeef5', 'glass'); m.box(0, gh - 0.9, 0.9, w * 0.5, 0.18, 1.9, D.accent, { ink: 0.03, bottom: 1 }); door(m, r, 0, Object.assign({}, D, { door: 'double' })); }
    const part = (x, zz, a, b, y, n, col) => { m.box(x, y, zz, a, n * fh, b, col || c, I); around(m, r, x, zz, a, b, y, n, fh, D); m.flat(x - a / 2, zz - b / 2, x + a / 2, zz + b / 2, y + n * fh + 0.01, '#8b8784'); }, cap = (x, zz, a, b, y) => m.at(x, 0, zz + b / 2, 0, () => flatRoof(m, r, a, b, y, D, city, 2));
    const mast = (x, y, zz, h) => { m.cyl(x, y, zz, 0.14, 0.03, h, 5, '#d8dde0'); m.ball(x, y + h, zz, 0.18, 0.18, 0.18, '#ff4040', { buf: 'glow' }); };
    if (kind === 'steps' || kind === 'taper') { let y = gh, left = floors, a = W, b = Q; while (left > 0) { const n = Math.min(left, Math.max(2, Math.round(floors * r.n(0.25, 0.45)))); part(0, z, a, b, y, n, shade(c, (floors - left) / floors * 0.22)); y += n * fh; left -= n; if (left > 0) { a *= r.n(0.68, 0.86); b *= r.n(0.7, 0.88); } } if (kind === 'taper') { m.box(0, y, z, a, a * 0.7, b, D.roofC, { ink: 1, tx: 0, tz: 0 }); mast(0, y + a * 0.6, z, 5); H = y + a * 0.7; } else cap(0, z, a, b, y); }
    else if (kind === 'twist') { const n = Math.max(3, Math.floor(floors / 2)), t = r.n(0.05, 0.14) * r.pick([-1, 1]), s = Math.min(W, Q) * 0.84; for (let i = 0; i < n; i++) m.at(0, gh + i * fh * 2, z, i * t, () => { m.box(0, 0, 0, s, fh * 2, s, i % 2 ? c : shade(c, 0.14), { ink: 1, bottom: 1 }); around(m, r, 0, 0, s, s, 0, 2, fh, D); }); H = gh + n * 2 * fh; m.at(0, H, z, n * t, () => { m.box(0, 0, 0, s * 0.8, 0.8, s * 0.8, D.trim, I); mast(0, 0.8, 0, 6); }); }
    else if (kind === 'round') { const s = Math.min(W, Q) / 2; m.cyl(0, gh, z, s, s, floors * fh, 14, c, I); for (let f = 0; f < floors; f++) { const lit = r.yes(D.lit * 0.6); m.cyl(0, gh + f * fh + fh * 0.3, z, s + 0.05, s + 0.05, fh * 0.5, 14, lit ? '#ffe2a0' : D.glass, { buf: lit ? 'glow' : 'glass' }); } m.cyl(0, H, z, s * 1.08, s * 1.08, 0.6, 14, D.trim, { ink: 1, bottom: 1 }); if (r.yes(0.5)) { m.cyl(0, H + 0.6, z, s * 0.7, s * 0.7, 0.05, 16, '#4a4f57'); m.box(0, H + 0.66, z, 1, 0.03, 0.4, '#ffffff'); for (const q of [-0.7, 0.7]) m.box(q, H + 0.66, z, 0.4, 0.03, 2.4, '#ffffff'); } else m.ball(0, H + 0.6, z, s * 0.8, s * 0.6, s * 0.8, D.roofC, { ink: 1, n: 12, k: 6 }); }
    else if (kind === 'hex') { const s = Math.min(W, Q) / 2, q = s * cos(PI / 6); m.cyl(0, gh, z, s, s, floors * fh, 6, c, I); for (let j = 0; j < 6; j++) { const a = (j + 0.5) / 6 * TAU; m.at(sin(a) * q, 0, z + cos(a) * q, a, () => facade(m, r, s * 0.92, gh, floors, fh, D)); } m.cyl(0, H, z, s * 1.1, s * 0.5, s * 0.7, 6, D.roofC, { ink: 1, bottom: 1 }); mast(0, H + s * 0.7, z, 4); }
    else if (kind === 'wedge') { part(0, z, W, Q, gh, floors); const h = r.n(3, 7), a = W / 2, b = Q / 2; m.poly([[-a, H, z + b], [a, H, z + b], [a, H + h, z - b], [-a, H + h, z - b]], D.roofC); m.poly([[a, H, z - b], [-a, H, z - b], [-a, H + h, z - b], [a, H + h, z - b]], c); m.poly([[a, H, z + b], [a, H, z - b], [a, H + h, z - b]], c); m.poly([[-a, H, z - b], [-a, H, z + b], [-a, H + h, z - b]], c); H += h; }
    else if (kind === 'twin' && W > 11) { const a = W * 0.4, f2 = Math.max(3, floors - r.i(1, 4)), x = W * 0.29; part(-x, z, a, Q, gh, floors); part(x, z, a, Q, gh, f2, shade(c, 0.12)); m.box(0, gh + Math.floor(f2 * 0.65) * fh, z, W * 0.24, fh, Q * 0.4, D.accent, { ink: 1, bottom: 1 }); cap(-x, z, a, Q, H); cap(x, z, a, Q, gh + f2 * fh); }
    else if (kind === 'blocks') { let y = gh, left = floors; while (left > 0) { const n = Math.min(left, r.i(2, 4)), a = W * r.n(0.62, 1), b = Q * r.n(0.62, 1); part(r.n(-1, 1) * (W - a) / 2, z + r.n(-1, 1) * (Q - b) / 2, a, b, y, n, r.yes(0.4) ? r.pick(PALS[city.pal]) : c); y += n * fh; left -= n; } mast(0, y, z, 5); }
    else { part(0, z, W, Q, gh, floors); cap(0, z, W, Q, H); if (r.yes(0.45)) { m.box(0, H - 1.6, -0.3, W * 0.8, 1.5, 0.25, shade(D.accent, -0.3), { ink: 0.03, bottom: 1 }); m.quad(-W * 0.38, H - 1.5, W * 0.38, H - 0.2, -0.16, '#ffffff', 'sign', city.signs.add(city.signs.fresh(() => r.pick(['FIZZ', 'MEGACORP', 'NIMBUS', 'BIG CO', 'ZOOM', 'ORBIT', 'BANANA', 'QUARTZ', 'PLUM', 'TOASTER', 'HIPPO', 'ACORN']) + r.pick([' TOWER', ' INC', '', ' ' + r.i(2, 99)])), '', D.accent)); } }
    D.H = H;
  }

  /** a house with its own garden: w x d is the whole plot */
  function cottage(m, r, city, w, d, last) {
    const D = design(r, city, 'house', last), I = { ink: 1 }, hw = Math.min(w - 2.2, r.n(6.2, 9.5)), hd = Math.min(d * 0.55, r.n(5.5, 8)), fl = r.pick([1, 1, 2, 2, 2, 3]), side = r.pick([-1, 1]), x = side * (w - hw) / 2 * 0.7, z = -r.n(3.2, Math.max(3.4, d - hd - 3)), H = fl * D.fh;
    m.flat(-w / 2, -d, w / 2, 0, 0.02, grassOf(city, r)); m.box(x, 0.02, z / 2, 1.3, 0.05, -z, r.pick(['#c9bfae', '#b88f6a', '#a9a5a0', '#d9cfae']));
    m.at(x, 0, z, 0, () => {
      m.box(0, 0, -hd / 2, hw, H, hd, D.wall, I); if (fl > 1) around(m, r, 0, -hd / 2, hw, hd, D.fh, fl - 1, D.fh, D); pitchedRoof(m, r, hw, hd, H, D, D.roof === 'flat' ? r.pick(['side', 'front', 'hip']) : D.roof === 'dome' ? 'hip' : D.roof); door(m, r, 0, D);
      for (const q of [-1, 1]) windowAt(m, r, q * hw * 0.32, 0.95, 1.2, 1.25, 0, D); for (const q of [-1, 1]) m.at(q * hw / 2, 0, -hd / 2, q * PI / 2, () => windowAt(m, r, 0, 0.95, 1.1, 1.2, 0, D));
      const ex = r.i(0, 4);
      if (ex === 0) { m.box(0, 0.03, 1, hw * 0.8, 0.22, 2, '#b98a5a', { ink: 0.03 }); for (const q of [-1, 1]) m.box(q * hw * 0.37, 0.2, 1.85, 0.16, 2.5, 0.16, D.trim); m.both([[-hw * 0.44, 2.6, 2.2], [hw * 0.44, 2.6, 2.2], [hw * 0.44, 3.1, 0], [-hw * 0.44, 3.1, 0]], D.roofC); }
      else if (ex === 1) { const a = hw * 0.5; if (hw + a < w - 0.6) m.at(-side * (hw / 2 + a / 2 - 0.1), 0, -hd * 0.25, 0, () => { const b = hd * 0.7, h = D.fh * 0.9; m.box(0, 0, -b / 2, a, h, b, shade(D.wall, -0.1), I); m.gable(0, h, -b / 2, a + 0.4, 1.3, b + 0.5, D.roofC, D.wall, I); m.quad(-a * 0.38, 0, a * 0.38, 2.2, 0.03, '#f3efe6'); for (let i = 1; i < 4; i++) m.quad(-a * 0.38, i * 0.55, a * 0.38, i * 0.55 + 0.05, 0.04, '#b8b2a6'); }); }
      else if (ex === 2) { m.cyl(hw * 0.36, 0, -0.2, 1.2, 1.2, H * 0.95, 8, shade(D.wall, 0.15), I); m.cyl(hw * 0.36, H * 0.95, -0.2, 1.45, 0, 1.9, 8, D.roofC, { ink: 1, bottom: 1 }); m.quad(hw * 0.36 - 0.4, 1, hw * 0.36 + 0.4, 2.1, 0.95, D.glass, 'glass'); }
      m.wall(0, 0, -hd / 2, hw, H + 1.5, hd);
    });
    const F = r.pick(['picket', 'hedge', 'brick', 'none', 'log']), fc = r.pick(['#fffaf0', '#8a5a3a', '#e8d6b8']), fence = (a, b, solid) => { const l = b - a, c = (a + b) / 2; if (l < 0.6 || F === 'none') return; if (F === 'hedge') m.box(c, 0, 0, l, 0.95, 0.6, '#4f9d4a', { ink: 0.03 }); else if (F === 'brick') { m.box(c, 0, 0, l, 0.8, 0.28, '#b5533c', { ink: 0.03 }); m.box(c, 0.8, 0, l + 0.1, 0.12, 0.4, '#d8d0c0'); } else if (F === 'picket') { for (let p = a + 0.12; p < b; p += 0.36) m.box(p, 0, 0, 0.16, 0.9, 0.05, fc, { tx: 0.55 }); m.box(c, 0.5, -0.04, l, 0.08, 0.04, fc); } else for (let i = 0; i < 2; i++) m.box(c, 0.35 + i * 0.4, 0, l, 0.12, 0.12, '#8a5a3a'); if (solid) m.wall(c, 0, 0, l, 0.9, 0.2); };
    m.at(0, 0, -0.25, 0, () => { fence(-w / 2 + 0.1, x - 0.9, 1); fence(x + 0.9, w / 2 - 0.1, 1); }); m.at(w / 2 - 0.05, 0, -d / 2, PI / 2, () => fence(-d / 2 + 0.3, d / 2 - 0.3));
    m.box(x + 1.25, 0, -0.2, 0.1, 1, 0.1, '#6b4a3a'); m.box(x + 1.25, 1, -0.2, 0.26, 0.26, 0.45, D.accent, { ink: 0.02, bottom: 1 });
    const yard = r.shuffle(YARD), zs = [[-side * w * 0.3, z / 2 - 0.4], [-side * w * 0.3, z - hd * 0.6], [side * w * 0.36, z - hd - 1.8]]; zs.forEach((s, i) => { if (s[1] < -1.2 && s[1] > -d + 1.2) yardThing(m, r, yard[i], s[0], s[1]); });
    city.trees.push([m.w(-side * w * 0.38, 0, -r.n(1.6, 3)), r.n(0.6, 1)]); if (r.yes(0.6)) city.trees.push([m.w(side * w * 0.38, 0, -d + 1.5), r.n(0.8, 1.2)]); return D;
  }
  const YARD = ['pool', 'swing', 'trampoline', 'veg', 'gnomes', 'dog', 'shed', 'table', 'tent', 'pond', 'sand', 'bird'];
  function duck(m, x, y, z, yaw, c, beak) { m.at(x, y, z, yaw, () => { m.ball(0, 0.16, 0, 0.24, 0.18, 0.36, c, { ink: 0.02 }); m.ball(0, 0.45, 0.24, 0.13, 0.13, 0.13, beak); m.box(0, 0.42, 0.4, 0.1, 0.05, 0.14, '#ff9a2e'); }); }
  function yardThing(m, r, k, x, z) {
    m.at(x, 0.02, z, r.n(-0.4, 0.4), () => {
      const c = r.pick(DOORS);
      if (k === 'pool') { m.cyl(0, 0, 0, 1.7, 1.7, 0.55, 14, '#3d7be0', { ink: 0.03, top: '#5fd6f0' }); m.at(0.4, 0.6, 0.2, 0, () => m.ring(0, 0, 0, 0.3, 0.1, 8, '#ff7ab8'), [PI / 2, 0]); }
      else if (k === 'swing') { for (const q of [-1.3, 1.3]) for (const u of [-0.5, 0.5]) m.box(q, 0, u, 0.1, 2.2, 0.1, c, { sz: -u }); m.box(0, 2.15, 0, 2.8, 0.12, 0.12, c, { bottom: 1 }); for (const q of [-0.5, 0.5]) { m.box(q, 0.55, 0, 0.5, 0.07, 0.25, '#8a5a3a', { bottom: 1 }); for (const u of [-0.22, 0.22]) m.box(q + u, 0.55, 0, 0.03, 1.6, 0.03, '#ddd'); } }
      else if (k === 'trampoline') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.box(sin(a) * 1.4, 0, cos(a) * 1.4, 0.09, 0.6, 0.09, '#777'); } m.cyl(0, 0.6, 0, 1.6, 1.6, 0.1, 14, c, { ink: 0.03, bottom: 1 }); m.cyl(0, 0.71, 0, 1.3, 1.3, 0.02, 14, '#23202b'); }
      else if (k === 'veg') for (let i = 0; i < 3; i++) { m.box(0, 0, i * 0.8 - 0.8, 2.6, 0.18, 0.5, '#6b4a2f'); for (let j = 0; j < 5; j++) m.ball(-1 + j * 0.5, 0.28, i * 0.8 - 0.8, 0.16, [0.2, 0.3, 0.14][i], 0.16, ['#7ac74f', '#ff9a2e', '#c0304f'][i], { n: 5, k: 3 }); }
      else if (k === 'gnomes') for (let i = 0; i < 3; i++) { const q = i * 0.7 - 0.7; m.cyl(q, 0, 0, 0.17, 0.12, 0.32, 7, DOORS[(i * 3 + 1) % 10]); m.ball(q, 0.42, 0, 0.12, 0.12, 0.12, '#f2c49a'); m.ball(q, 0.34, 0.08, 0.1, 0.12, 0.07, '#ffffff'); m.cyl(q, 0.48, 0, 0.14, 0, 0.36, 7, ['#e0263b', '#3d7be0', '#4fae4a'][i]); }
      else if (k === 'dog') { m.box(0, 0, 0, 1.1, 0.8, 1.2, c, { ink: 0.03 }); m.at(0, 0.8, 0, PI / 2, () => m.gable(0, 0, 0, 1.4, 0.55, 1.3, '#8a4a3a', c, { ink: 1 })); m.quad(-0.26, 0, 0.26, 0.6, 0.61, '#23202b'); m.cyl(0.9, 0, 0.6, 0.2, 0.24, 0.12, 8, '#e0263b'); }
      else if (k === 'shed') { m.box(0, 0, 0, 2, 1.8, 1.6, '#a8764a', { ink: 1 }); m.gable(0, 1.8, 0, 2.3, 0.7, 1.9, '#5a6b5a', '#a8764a', { ink: 1 }); m.quad(-0.4, 0, 0.4, 1.5, 0.81, '#6b4a2f'); m.wall(0, 0, 0, 2, 2, 1.6); }
      else if (k === 'table') { m.box(0, 0.62, 0, 1.8, 0.08, 0.8, '#b98a5a', { ink: 0.02, bottom: 1 }); for (const q of [-0.7, 0.7]) { m.box(q, 0, 0, 0.1, 0.62, 0.7, '#8a5a3a'); m.box(0, 0.35, q, 1.8, 0.07, 0.3, '#b98a5a', { bottom: 1 }); } parasol(m, r, 0, 0.6, 0, 1.3, 1.9); }
      else if (k === 'tent') m.gable(0, 0, 0, 2.4, 1.5, 1.9, c, shade(c, -0.2), { ink: 1 });
      else if (k === 'pond') { m.cyl(0, 0, 0, 1.4, 1.4, 0.04, 12, '#3f9fc0'); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; m.ball(sin(a) * 1.45, 0.08, cos(a) * 1.45, 0.24, 0.18, 0.24, r.pick(['#a9a5a0', '#8f8a85', '#bdb7ad']), { n: 5, k: 3 }); } duck(m, 0.3, 0.02, 0.2, 1, '#ffd23f', '#ffd23f'); }
      else if (k === 'sand') { m.box(0, 0, 0, 1.9, 0.25, 1.9, c, { ink: 0.02, top: '#f0d894' }); m.cyl(0.2, 0.25, 0, 0.3, 0.16, 0.35, 8, '#e0c070'); m.cyl(-0.5, 0.25, 0.4, 0.14, 0.18, 0.26, 7, '#e0263b'); }
      else { m.cyl(0, 0, 0, 0.12, 0.08, 1, 6, '#c9c3b8'); m.cyl(0, 1, 0, 0.12, 0.5, 0.18, 10, '#d8d2c6', { ink: 0.02, top: '#5fc6e0', bottom: 1 }); m.ball(0.3, 1.28, 0, 0.09, 0.09, 0.13, '#3d7be0'); }
    });
  }
  function warehouse(m, r, city, w, d, last) {
    const D = design(r, city, 'industry', last), h = r.n(5, 9), I = { ink: 1 }, kind = r.i(0, 2); m.box(0, 0, -d / 2, w, h, d, D.wall, I); D.H = h; D.roof = 'factory';
    if (kind === 0) { const n = Math.max(2, Math.round(w / 4.5)); for (let i = 0; i < n; i++) { const a = -w / 2 + i * w / n, b = a + w / n, t = h + 2.2; m.poly([[a, h, 0], [b, h, 0], [a, t, 0]], D.wall); m.poly([[b, h, -d], [a, h, -d], [a, t, -d]], D.wall); m.poly([[b, h, 0], [b, h, -d], [a, t, -d], [a, t, 0]], D.roofC); m.poly([[a, h, -d], [a, h, 0], [a, t, 0], [a, t, -d]], D.glass, 'glass'); } } else flatRoof(m, r, w, d, h, D, city, 4);
    const c = r.i(1, 3); for (let i = 0; i < c; i++) { const x = -w * 0.3 + i * 2.4, hh = r.n(6, 11); m.cyl(x, h, -d * 0.7, 0.85, 0.6, hh, 10, '#b5533c', I); for (let j = 0; j < 2; j++) m.cyl(x, h + hh * (0.55 + j * 0.25), -d * 0.7, 0.75, 0.72, 0.6, 10, '#fffaf0'); }
    const n = Math.max(1, Math.floor(w / 5)); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; if (r.yes(0.75)) { m.box(x, 0, 0.03, 3.4, 3.6, 0.1, D.trim); m.quad(x - 1.5, 0, x + 1.5, 3.4, 0.09, D.accent); for (let j = 1; j < 6; j++) m.quad(x - 1.5, j * 0.56, x + 1.5, j * 0.56 + 0.06, 0.1, shade(D.accent, -0.3)); } else door(m, r, x, D); m.box(x, h - 1.2, 0.03, 2.6, 0.9, 0.1, D.trim); m.quad(x - 1.2, h - 1.12, x + 1.2, h - 0.38, 0.09, D.glass, 'glass'); }
    m.wall(0, 0, -d / 2, w, h, d); return D;
  }

  /* =====================================================================
   * 4. TREES, CARS, STREET THINGS
   * ===================================================================== */
  const grassOf = (city, r) => city.pal === 'spooky' ? r.pick(['#5f7052', '#6a7a58']) : r.pick(['#7cc46a', '#86cc70', '#74ba60', '#93cf6a']);
  function tree(m, r, city, s, kind) {
    const sp = city.pal === 'spooky'; kind = kind || r.pick(city.pal === 'beach' ? ['palm', 'palm', 'round', 'bushy'] : sp ? ['dead', 'round', 'pine', 'dead'] : ['round', 'bushy', 'pine', 'tall', 'blossom', 'round', 'autumn', 'cube', 'bushy']);
    const c = shade(r.pick(sp ? ['#5f6b48', '#7a6848', '#8a5a3f', '#4f5a48'] : ['#4fae4a', '#3f9d52', '#6fbf4a', '#5aa83f', '#2f8f5a', '#86c94f']), r.n(-0.08, 0.1)), tr = r.pick(['#8a5a3a', '#7a4f35', '#6b4a3a', '#9a7a5a']), I = { ink: 1, n: 7, k: 5 }, h = s * r.n(1.3, 2.2);
    m.at(0, 0, 0, r() * TAU, () => {
      if (kind === 'pine') { m.cyl(0, 0, 0, 0.2 * s, 0.14 * s, h * 0.7, 6, tr); const n = r.i(2, 4); for (let i = 0; i < n; i++) m.cyl(0, h * 0.5 + i * 1.05 * s, 0, (1.45 - i * 0.3) * s, 0, 1.7 * s, 8, i % 2 ? shade(c, 0.08) : c, { ink: 1, bottom: 1 }); }
      else if (kind === 'palm') { let x = 0; const n = 6, q = r.n(0.08, 0.24) * s; for (let i = 0; i < n; i++) { m.cyl(x, i * 0.75 * s, 0, 0.21 * s, 0.17 * s, 0.8 * s, 6, i % 2 ? '#a8804f' : '#96703f', { ink: 0.035 }); x += q * i * 0.35; } for (let i = 0; i < 7; i++) m.at(x, n * 0.75 * s, 0, i / 7 * TAU, () => { const w = 0.34 * s, l = 1.9 * s; m.both([[w, 0.1, 0.2], [-w, 0.1, 0.2], [-w * 0.8, 0.35 * s, l * 0.5], [w * 0.8, 0.35 * s, l * 0.5]].reverse(), c); m.both([[w * 0.8, 0.35 * s, l * 0.5], [-w * 0.8, 0.35 * s, l * 0.5], [0, -0.35 * s, l]].reverse(), shade(c, -0.1)); }); for (let i = 0; i < 3; i++) m.ball(x + sin(i * 2.1) * 0.2, n * 0.75 * s - 0.1, cos(i * 2.1) * 0.2, 0.15 * s, 0.15 * s, 0.15 * s, '#6b4a2f'); }
      else if (kind === 'dead') { m.cyl(0, 0, 0, 0.26 * s, 0.1 * s, h * 1.7, 6, '#5a4c46', { ink: 1 }); for (let i = 0; i < 5; i++) m.at(0, h * (0.7 + i * 0.2), 0, i * 2.2, () => m.cyl(0, 0, 0, 0.09 * s, 0, 1.2 * s, 4, '#5a4c46'), [0.9, 0]); }
      else if (kind === 'cube') { m.cyl(0, 0, 0, 0.16 * s, 0.14 * s, h, 6, tr); m.box(0, h * 0.8, 0, 1.9 * s, 1.7 * s, 1.9 * s, c, { ink: 1, bottom: 1, top: shade(c, 0.12) }); }
      else if (kind === 'tall') { m.cyl(0, 0, 0, 0.18 * s, 0.14 * s, h, 6, tr); m.ball(0, h + 1.5 * s, 0, 0.85 * s, 2.1 * s, 0.85 * s, c, I); }
      else { const col = kind === 'blossom' ? r.pick(['#ff9ec4', '#ffc4dc', '#fff0f4', '#e79aff']) : kind === 'autumn' ? r.pick(['#f08a2e', '#e0502f', '#f2c03a']) : c, n = kind === 'bushy' ? 3 : r.i(1, 2); m.cyl(0, 0, 0, 0.21 * s, 0.15 * s, h, 6, tr, { ink: 0.035 }); if (n === 1) m.ball(0, h + 0.75 * s, 0, 1.3 * s, 1.15 * s, 1.3 * s, col, { ink: 1, n: 9, k: 6 }); else for (let i = 0; i < n; i++) { const a = i / n * TAU; m.ball(sin(a) * 0.62 * s, h + (0.45 + (i % 2) * 0.5) * s, cos(a) * 0.62 * s, r.n(0.8, 1.1) * s, r.n(0.75, 1) * s, r.n(0.8, 1.1) * s, i % 2 ? shade(col, 0.08) : col, I); } }
    }, [r.n(-0.07, 0.07), r.n(-0.07, 0.07)]);
    m.wall(0, 0, 0, 0.45 * s, 3, 0.45 * s);
  }
  const CARS = { hatch: [1.7, 3.3], sedan: [1.75, 4.1], van: [1.85, 4.4], pickup: [1.85, 4.6], truck: [2.1, 6.2], bus: [2.4, 8.6], taxi: [1.75, 4], beetle: [1.6, 3.2], ice: [1.95, 4.6], sport: [1.8, 4], jeep: [1.8, 3.7], camper: [2.1, 5.6] };
  /** a car facing +z, wheels on y = 0. Returns [w, h, l] */
  function car(m, r, kind, col) {
    kind = kind || r.pick(Object.keys(CARS)); const c = col || (kind === 'taxi' ? '#ffc83a' : r.pick(CARC)), [w, l] = CARS[kind], gl = '#5f8fa8', G = { buf: 'glass' }, B = { ink: 0.035, bottom: 1 }, big = kind === 'truck' || kind === 'bus' || kind === 'camper', wh = big ? 0.45 : 0.35, b = wh * 0.75; let H = b + 1.4;
    for (const z of [-l * 0.31, l * 0.31]) for (const q of [-1, 1]) m.at(q * (w / 2 - 0.05), wh, z, 0, () => { m.cyl(0, -0.13, 0, wh, wh, 0.26, 10, '#23202b', { bottom: 1 }); m.cyl(0, -0.15, 0, wh * 0.5, wh * 0.5, 0.3, 8, '#cfd3d6', { bottom: 1 }); }, [0, PI / 2]);
    const cab = (z, len, y, h, t, cc) => { m.box(0, y, z, w * 0.92, h, len, gl, { ink: 0.035, tx: 0.84, tz: t, buf: 'glass' }); m.box(0, y + h * 0.86, z, w * 0.92 * 0.87, h * 0.16, len * (t + 0.03), cc || c); for (const q of [-1, 1]) m.box(q * w * 0.455, y, z, 0.05, h * 0.9, 0.12, cc || c, { sx: -q * w * 0.066 }); };
    if (kind === 'bus') { m.box(0, b, 0, w, 2.6, l, c, B); H = b + 2.6; for (const q of [-1, 1]) for (let i = 0; i < 5; i++) m.box(q * (w / 2 + 0.005), b + 1.15, -l * 0.36 + i * l * 0.17, 0.02, 0.95, l * 0.13, gl, G); m.box(0, b + 0.95, l / 2 + 0.005, w * 0.84, 1.25, 0.02, gl, G); m.box(0, b + 0.62, 0, w + 0.03, 0.14, l + 0.03, '#fffaf0', { bottom: 1 }); }
    else if (kind === 'truck') { m.box(0, b, 0, w * 0.8, 0.3, l, '#4a4650', { bottom: 1 }); m.box(0, b + 0.3, l * 0.36, w, 1.6, l * 0.27, c, B); m.box(0, b + 1.05, l * 0.495 + 0.005, w * 0.84, 0.65, 0.02, gl, G); m.box(0, b + 0.3, -l * 0.15, w * 1.05, 2.3, l * 0.68, r.pick(CARC), B); m.box(0, b + 1.2, -l * 0.15, w * 1.06, 0.4, l * 0.5, r.pick(['#fffaf0', '#23202b', '#ffd23f'])); H = b + 2.6; }
    else if (kind === 'van' || kind === 'ice' || kind === 'camper') { const h = kind === 'camper' ? 2 : 1.65; H = b + h; m.box(0, b, -0.2, w, h, l - 0.4, kind === 'ice' ? '#fff3e0' : c, B); m.box(0, b, l / 2 - 0.2, w * 0.97, 0.72, 0.4, c, B); m.box(0, b + 0.78, l / 2 - 0.395, w * 0.86, 0.68, 0.02, gl, G); for (const q of [-1, 1]) m.box(q * (w / 2 + 0.005), b + 0.85, l * 0.24, 0.02, 0.55, 0.8, gl, G); if (kind === 'ice') { m.box(0, b, -0.2, w + 0.02, 0.5, l - 0.38, c); m.cyl(0, H, -0.5, 0.03, 0.26, 0.6, 8, '#e2a55c'); m.ball(0, H + 0.75, -0.5, 0.34, 0.32, 0.34, '#ffb3d1', { ink: 0.03, n: 8 }); m.box(w / 2 + 0.2, b + 1.45, -0.6, 0.45, 0.06, 1.5, '#ff8ac0', { bottom: 1 }); } else if (kind === 'camper') { m.box(0, b + 0.9, -0.2, w + 0.03, 0.22, l - 0.38, r.pick(CARC)); m.box(0, H, -0.6, 1, 0.25, 1.4, '#e8ecee', { ink: 0.02 }); } }
    else if (kind === 'pickup') { m.box(0, b, 0, w, 0.72, l, c, B); cab(l * 0.1, 1.6, b + 0.72, 0.72, 0.72); m.flat(-w * 0.42, -l * 0.47, w * 0.42, -l * 0.15, b + 0.74, '#4a4650'); if (r.yes(0.6)) for (let i = 0; i < 3; i++) m.box(r.n(-0.4, 0.4), b + 0.72, -l * 0.42 + i * 0.5, 0.5, r.n(0.3, 0.6), 0.45, r.pick(['#b9824a', '#58b84a', '#ffd23f']), { ink: 0.02 }); }
    else if (kind === 'beetle') { m.ball(0, b + 0.35, 0, w / 2, 0.5, l / 2, c, { ink: 0.035, n: 12, k: 6 }); m.ball(0, b + 0.72, -0.12, w * 0.42, 0.58, l * 0.28, gl, { buf: 'glass', ink: 0.035, n: 12, k: 6 }); m.ball(0, b + 1.05, -0.12, w * 0.34, 0.3, l * 0.22, c, { n: 12, k: 6 }); H = b + 1.3; }
    else if (kind === 'sport') { m.box(0, b, 0, w, 0.52, l, c, { ink: 0.035, bottom: 1, tz: 0.94 }); cab(-0.2, 1.9, b + 0.52, 0.48, 0.55); m.box(0, b + 0.52, -l * 0.42, w * 0.95, 0.35, 0.1, '#23202b'); m.box(0, b + 0.86, -l * 0.43, w, 0.06, 0.34, c, { bottom: 1 }); m.box(0, b + 0.525, l * 0.05, 0.4, 0.015, l * 0.86, '#fffaf0'); H = b + 1; }
    else if (kind === 'jeep') { m.box(0, b, 0, w, 0.8, l, c, B); cab(-0.35, 2.1, b + 0.8, 0.75, 0.94, '#4a4650'); m.ring(0, b + 0.75, -l / 2 - 0.12, 0.28, 0.12, 10, '#23202b'); H = b + 1.55; }
    else { m.box(0, b, 0, w, 0.7, l, c, B); cab(kind === 'hatch' ? -0.25 : -0.12, 2.05, b + 0.7, 0.68, 0.66); if (kind === 'taxi') { m.box(0, H - 0.02, -0.1, 0.7, 0.26, 0.3, '#fffaf0', { ink: 0.02 }); for (const q of [-1, 1]) for (let i = 0; i < 8; i++) m.box(q * (w / 2 + 0.004), b + 0.42, -1 + i * 0.27, 0.012, 0.13, 0.135, i % 2 ? '#23202b' : '#fffaf0'); } else if (r.yes(0.25)) { if (r.yes(0.5)) { m.box(0, H, -0.1, 0.9, 0.35, 1.2, '#8a5a3a', { ink: 0.02 }); m.box(0.1, H + 0.35, 0, 0.6, 0.25, 0.7, '#3d7be0'); } else m.ball(0, H + 0.1, 0, 0.22, 0.09, 1.3, '#ffd23f', { ink: 0.02 }); } }
    for (const q of [-1, 1]) { m.box(q * w * 0.34, b + 0.32, l / 2 + 0.01, 0.3, 0.2, 0.05, '#fff6cf', { buf: 'glow' }); m.box(q * w * 0.36, b + 0.32, -l / 2 - 0.01, 0.26, 0.16, 0.05, '#e0263b'); m.box(0, b + 0.02, q * l / 2, w * 0.98, 0.16, 0.14, '#cfd3d6', { bottom: 1 }); }
    return [w, H, l];
  }
  /** street things: stand at 0, 0, 0 with the road towards +z */
  const STREET = {
    bench: (m, r) => { const c = r.pick(['#b98a5a', '#c0573a', '#4f7f9d', '#5a8a5a']); for (const q of [-0.75, 0.75]) m.box(q, 0, 0, 0.09, 0.45, 0.45, '#4a4650'); for (let i = 0; i < 3; i++) m.box(0, 0.45, -0.18 + i * 0.18, 1.8, 0.06, 0.14, c, { bottom: 1 }); for (let i = 0; i < 2; i++) m.box(0, 0.62 + i * 0.22, -0.28, 1.8, 0.15, 0.06, c, { ink: 0.02 }); m.wall(0, 0, 0, 1.8, 0.6, 0.5); },
    bin: (m, r) => { const c = r.pick(['#3f8a5a', '#5a5660', '#3d7be0', '#e0a030']); m.cyl(0, 0, 0, 0.26, 0.31, 0.8, 9, c, { ink: 0.03 }); m.cyl(0, 0.8, 0, 0.34, 0.3, 0.1, 9, shade(c, -0.3)); },
    hydrant: (m, r) => { const c = r.pick(['#e0263b', '#ffc83a', '#3d7be0']); m.cyl(0, 0, 0, 0.2, 0.17, 0.6, 8, c, { ink: 0.03 }); m.ball(0, 0.62, 0, 0.19, 0.16, 0.19, c, { ink: 0.025, n: 8 }); m.box(0, 0.32, 0, 0.56, 0.16, 0.16, '#d8dde0', { bottom: 1 }); },
    mail: (m, r) => { const c = r.pick(['#3d5fc0', '#d8392b', '#e0a030']); m.box(0, 0, 0, 0.55, 1.05, 0.5, c, { ink: 0.03 }); m.ball(0, 1.05, 0, 0.27, 0.22, 0.25, c, { n: 8 }); m.quad(-0.18, 0.78, 0.18, 0.84, 0.26, '#23202b'); },
    phone: (m, r) => { const c = r.pick(['#d8392b', '#2f8a6a', '#3d7be0']); for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(p * 0.44, 0, q * 0.44, 0.12, 2.3, 0.12, c); m.box(0, 0, 0, 0.84, 2.2, 0.84, '#bfe6ee', { buf: 'glass' }); m.box(0, 2.25, 0, 1.12, 0.3, 1.12, c, { ink: 0.035, bottom: 1 }); m.wall(0, 0, 0, 1, 2.5, 1); },
    planter: (m, r) => { m.box(0, 0, 0, 1.4, 0.5, 0.6, r.pick(['#c9bfae', '#b0603a', '#5a6b7d']), { ink: 0.03, top: '#5a3f2a' }); for (let i = 0; i < 6; i++) m.ball(-0.5 + i * 0.2, 0.62, r.n(-0.12, 0.12), 0.16, r.n(0.14, 0.3), 0.16, r.pick(BLOOM.concat(GREEN)), { n: 5, k: 3 }); },
    news: (m, r) => { m.box(0, 0, 0, 2.4, 2.1, 1.4, r.pick(DOORS), { ink: 1 }); m.box(0, 2.1, 0.25, 2.8, 0.18, 2.2, '#fffaf0', { ink: 0.03, bottom: 1 }); m.quad(-1, 0.95, 1, 1.85, 0.71, '#4a4252'); for (let i = 0; i < 8; i++) m.quad(-1 + (i % 4) * 0.5 + 0.05, 1 + Math.floor(i / 4) * 0.42, -0.6 + (i % 4) * 0.5, 1.36 + Math.floor(i / 4) * 0.42, 0.72, r.pick(['#ff7a7a', '#ffe08a', '#8ac0ff', '#ffffff', '#b8e8a8'])); m.wall(0, 0, 0, 2.4, 2.3, 1.4); },
    vending: (m, r) => { m.box(0, 0, 0, 1, 1.95, 0.8, r.pick(CARC), { ink: 0.035 }); m.quad(-0.4, 0.6, 0.2, 1.8, 0.41, '#e8fbff', 'glow'); for (let i = 0; i < 9; i++) m.quad(-0.34 + (i % 3) * 0.18, 0.72 + Math.floor(i / 3) * 0.36, -0.24 + (i % 3) * 0.18, 0.94 + Math.floor(i / 3) * 0.36, 0.42, r.pick(CARC)); m.wall(0, 0, 0, 1, 2, 0.8); },
    busstop: (m, r) => { const c = r.pick(['#4a4252', '#2f6f8a', '#7a2f3f']); for (const q of [-1.5, 1.5]) m.box(q, 0, -0.5, 0.1, 2.4, 0.1, c); m.box(0, 0.3, -0.5, 3, 1.9, 0.04, '#cfeef5', { buf: 'glass' }); m.box(0, 2.4, -0.1, 3.4, 0.12, 1.3, c, { ink: 0.03, bottom: 1 }); m.box(0, 0.45, -0.25, 2.4, 0.08, 0.4, '#b98a5a', { bottom: 1 }); m.box(2, 0, 0.3, 0.08, 2.6, 0.08, c); m.box(2, 2.1, 0.3, 0.5, 0.5, 0.06, '#ffd23f', { ink: 0.02, bottom: 1 }); m.wall(0, 0, -0.5, 3, 2.4, 0.2); },
    bikes: (m, r) => { const n = r.i(2, 4); for (let i = 0; i < n; i++) m.at(-0.9 + i * 0.6, 0.33, 0, PI / 2 + r.n(-0.15, 0.15), () => { const c = r.pick(CARC); for (const q of [-0.5, 0.5]) m.ring(q, 0, 0, 0.3, 0.035, 10, '#23202b'); m.box(0, 0.15, 0, 0.75, 0.06, 0.05, c, { bottom: 1 }); m.box(-0.2, 0.05, 0, 0.05, 0.5, 0.05, c); m.box(-0.2, 0.52, 0, 0.24, 0.06, 0.13, '#23202b'); m.box(0.42, 0, 0, 0.05, 0.62, 0.05, c); m.box(0.42, 0.6, 0, 0.06, 0.05, 0.46, '#888'); }); },
    hotdog: (m, r) => { m.box(0, 0.45, 0, 1.7, 0.7, 0.85, r.pick(['#ffffff', '#ffd23f', '#e0402f']), { ink: 0.035, bottom: 1 }); for (const q of [-0.55, 0.55]) m.ring(q, 0.3, 0.45, 0.24, 0.05, 9, '#23202b'); parasol(m, r, 0.3, 1.15, 0, 1.25, 1.5); m.ball(-0.4, 1.28, 0, 0.36, 0.13, 0.15, '#e2a55c', { n: 8 }); m.ball(-0.4, 1.34, 0, 0.42, 0.09, 0.09, '#c0452f', { n: 8 }); m.wall(0, 0, 0, 1.7, 1.4, 0.9); },
    cones: (m, r) => { const n = r.i(3, 5); for (let i = 0; i < n; i++) { const x = i * 0.7 - 1.2, z = r.n(-0.2, 0.2); m.box(x, 0, z, 0.42, 0.05, 0.42, '#e0602a'); m.cyl(x, 0.05, z, 0.16, 0.03, 0.6, 7, '#ff7a2e', { ink: 0.02 }); m.cyl(x, 0.28, z, 0.115, 0.085, 0.14, 7, '#ffffff'); } m.box(0.2, 0, -0.5, 1.8, 0.9, 0.08, '#ffd23f', { ink: 0.02 }); for (let i = 0; i < 4; i++) m.quad(-0.6 + i * 0.45, 0.35, -0.4 + i * 0.45, 0.8, -0.45, '#23202b'); },
    crates: (m, r) => { const n = r.i(2, 5); for (let i = 0; i < n; i++) m.at(r.n(-0.6, 0.6), i > 2 ? 0.6 : 0, r.n(-0.3, 0.2), r.n(0, 1), () => m.box(0, 0, 0, 0.6, 0.6, 0.6, r.pick(['#b9824a', '#c9945a', '#a06f3a']), { ink: 0.025 })); },
    map: (m, r) => { for (const q of [-0.5, 0.5]) m.box(q, 0, 0, 0.09, 1.9, 0.09, '#5a3a22'); m.box(0, 0.9, 0, 1.2, 0.95, 0.09, '#5a3a22', { ink: 0.025, bottom: 1 }); m.quad(-0.52, 0.97, 0.52, 1.78, 0.05, '#cfe8b8'); for (let i = 0; i < 4; i++) m.quad(-0.45 + i * 0.25, 0.97, -0.41 + i * 0.25, 1.78, 0.055, '#ffffff'); m.quad(0.05, 1.35, 0.14, 1.44, 0.06, '#e0263b'); },
    statue: (m, r) => { m.box(0, 0, 0, 1.1, 1, 1.1, '#c9c3b8', { ink: 1 }); const c = r.pick(['#8fb8a8', '#d8b24a', '#a9a5a0']), k = r.i(0, 3), I = { ink: 0.035, n: 8, k: 5 }; if (k === 0) { m.ball(0, 1.55, 0, 0.42, 0.5, 0.55, c, I); m.ball(0, 2.2, 0.35, 0.28, 0.28, 0.28, c, I); m.box(0, 2.1, 0.68, 0.2, 0.09, 0.3, c); } else if (k === 1) { m.cyl(0, 1, 0, 0.35, 0.22, 1.1, 8, c, I); m.ball(0, 2.3, 0, 0.24, 0.26, 0.24, c, I); m.box(0.5, 1.8, 0, 0.75, 0.15, 0.15, c, { ink: 0.025, bottom: 1 }); m.cyl(0, 2.48, 0, 0.35, 0.25, 0.12, 8, c); } else if (k === 2) { m.ring(0, 1.8, 0, 0.6, 0.2, 12, c, { ink: 1 }); m.ball(0, 1.8, 0, 0.25, 0.25, 0.25, '#ffd76a', I); } else for (let i = 0; i < 4; i++) m.at(0, 1 + i * 0.5, 0, i * 0.5, () => m.box(0, 0, 0, 0.8 - i * 0.14, 0.5, 0.8 - i * 0.14, c, { ink: 0.03, bottom: 1 })); m.wall(0, 0, 0, 1.1, 2.4, 1.1); },
    cat: (m, r) => { const c = r.pick(['#e08a3a', '#4a4252', '#f3efe6', '#9a9088']); m.ball(0, 0.22, 0, 0.13, 0.2, 0.18, c); m.ball(0, 0.48, 0.1, 0.13, 0.12, 0.12, c); for (const q of [-1, 1]) m.cyl(q * 0.075, 0.56, 0.1, 0.05, 0, 0.1, 4, c); m.box(0, 0.05, -0.2, 0.05, 0.5, 0.05, c, { sz: -0.12 }); }
  };
  function lamp(m, city, style) {
    const c = ['#4a5a6a', '#4a4652', '#2f5f4a', '#7a7f86'][style], g = { buf: 'glow', n: 8, k: 5 }; m.cyl(0, 0, 0, 0.17, 0.13, 0.35, 8, c, { ink: 0.025 }); m.wall(0, 0, 0, 0.25, 4, 0.25); let p;
    if (style === 0) { m.cyl(0, 0.3, 0, 0.07, 0.05, 3.9, 6, c, { ink: 0.025 }); m.box(0, 4.15, 0.55, 0.09, 0.09, 1.2, c, { bottom: 1 }); m.box(0, 4, 1.15, 0.34, 0.14, 0.6, c, { ink: 0.025 }); m.box(0, 3.95, 1.15, 0.26, 0.06, 0.5, '#fff0b8', { buf: 'glow', bottom: 1 }); p = [0, 3.9, 1.15]; }
    else if (style === 1) { m.cyl(0, 0.3, 0, 0.07, 0.06, 2.9, 6, c, { ink: 0.025 }); m.cyl(0, 3.2, 0, 0.14, 0.24, 0.55, 6, '#fff0b8', { buf: 'glow' }); m.cyl(0, 3.75, 0, 0.32, 0, 0.32, 6, c, { ink: 0.025, bottom: 1 }); p = [0, 3.4, 0]; }
    else if (style === 2) { m.cyl(0, 0.3, 0, 0.07, 0.05, 3.2, 6, c, { ink: 0.025 }); m.box(0, 3.4, 0, 1.2, 0.07, 0.07, c, { bottom: 1 }); for (const q of [-0.6, 0.6]) m.ball(q, 3.6, 0, 0.21, 0.21, 0.21, '#fff0b8', g); p = [0, 3.6, 0]; }
    else { m.cyl(0, 0.3, 0, 0.09, 0.03, 3.6, 5, c, { ink: 0.025 }); m.cyl(0, 3.85, 0.2, 0.42, 0.05, 0.22, 10, '#ff8a3d', { ink: 0.025, bottom: 1 }); m.ball(0, 3.83, 0.2, 0.17, 0.12, 0.17, '#fff0b8', g); p = [0, 3.7, 0.2]; } city.lamps.push(m.w(p[0], p[1], p[2]));
  }

  /* =====================================================================
   * 5. SPECIAL PLACES: each gets a whole block. w x d is the space, the middle is 0, 0
   * ===================================================================== */
  const trees = (m, r, city, w, d, n, k) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, s = Math.max(Math.abs(sin(a)), Math.abs(cos(a))); city.trees.push([m.w(sin(a) / s * w * 0.46, 0, cos(a) / s * d * 0.46), r.n(0.7, 1.2) * (k || 1)]); } };
  const PLACES = {
    park: (m, r, city, w, d) => {
      m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, grassOf(city, r)); const pc = r.pick(['#d9cfae', '#c9b48a', '#cfc8bd']), px = r.n(-0.2, 0.2) * w, R = Math.min(w, d) * r.n(0.16, 0.24), sx = r.pick([-1, 1]), sz = r.pick([-1, 1]), qx = sx * w * 0.2, qz = sz * d * 0.2, pz = -sz * d * 0.08, gx = -sx * w * 0.27, gz = -sz * d * 0.27;
      m.flat(px - 1.1, -d / 2, px + 1.1, d / 2, 0.04, pc); m.flat(-w / 2, pz - 1.1, w / 2, pz + 1.1, 0.045, pc); m.cyl(qx, 0.03, qz, R + 0.5, R + 0.5, 0.04, 16, '#cfc8bd'); m.cyl(qx, 0.05, qz, R, R, 0.05, 16, '#45a8d0');
      if (r.yes(0.35)) { m.cyl(qx, 0.1, qz, 0.5, 0.35, 1.4, 8, '#c9c3b8', { ink: 1 }); m.cyl(qx, 1.4, qz, 0.35, 1.1, 0.3, 10, '#d8d2c6', { ink: 1, bottom: 1 }); m.ball(qx, 1.95, qz, 0.35, 0.35, 0.35, '#8fdcf2', { buf: 'glow' }); } else for (let i = 0; i < 4; i++) { const a = r() * TAU, q = r.n(0.3, 0.8) * R; duck(m, qx + sin(a) * q, 0.08, qz + cos(a) * q, r() * TAU, i ? '#ffffff' : '#ffd23f', i ? '#3f8a5a' : '#ffd23f'); }
      const gaz = r.yes(0.7); if (gaz) m.at(gx, 0, gz, 0, () => { m.cyl(0, 0, 0, 2.7, 2.7, 0.3, 8, '#e8dcc6', { ink: 1 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.box(sin(a) * 2.4, 0.3, cos(a) * 2.4, 0.16, 2.6, 0.16, '#fffaf0'); } m.cyl(0, 2.9, 0, 3.1, 0.2, 1.7, 8, r.pick(DOORS), { ink: 1, bottom: 1 }); m.ball(0, 4.75, 0, 0.22, 0.22, 0.22, '#ffd76a'); });
      const n = Math.round(w * d / 90); for (let i = 0; i < n; i++) { const x = r.n(-0.46, 0.46) * w, z = r.n(-0.46, 0.46) * d; if (Math.hypot(x - qx, z - qz) < R + 1.5 || Math.abs(x - px) < 1.8 || Math.abs(z - pz) < 1.8 || (gaz && Math.hypot(x - gx, z - gz) < 3.6)) continue; if (r.yes(0.75)) city.trees.push([m.w(x, 0, z), r.n(0.8, 1.6)]); else for (let j = 0; j < 7; j++) m.ball(x + r.n(-0.8, 0.8), 0.2, z + r.n(-0.8, 0.8), 0.13, 0.2, 0.13, r.pick(BLOOM), { n: 5, k: 3 }); }
      for (let i = 0; i < 4; i++) city.props.push([m.w(px + (i % 2 ? 1.7 : -1.7), 0, -d * 0.3 + i * d * 0.2), m.yaw + (i % 2 ? -PI / 2 : PI / 2), 'bench']);
    },
    plaza: (m, r, city, w, d) => {
      const a = r.pick(['#d9c9b0', '#c9c3d0', '#e0b89a', '#bcc9c4']), b = shade(a, -0.12), n = Math.round(w / 3.2), k = Math.round(d / 3.2); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.flat(-w / 2 + i * w / n, -d / 2 + j * d / k, -w / 2 + (i + 1) * w / n, -d / 2 + (j + 1) * d / k, 0.02, (i + j) % 2 ? a : b);
      const f = r.i(0, 3), st = '#d8d2c6'; if (f === 0) { m.cyl(0, 0, 0, 4.2, 4.2, 0.7, 16, '#c9c3b8', { ink: 1, top: '#45b8e0' }); m.cyl(0, 0.7, 0, 0.6, 0.45, 2, 10, st, { ink: 1 }); m.cyl(0, 2.5, 0, 0.4, 1.9, 0.5, 12, st, { ink: 1, top: '#8fdcf2' }); m.cyl(0, 3, 0, 0.2, 0.9, 0.9, 10, st, { ink: 1, top: '#8fdcf2' }); m.wall(0, 0, 0, 7, 0.8, 7); }
      else if (f === 1) { m.box(0, 0, 0, 4, 1.4, 4, '#c9c3b8', { ink: 1 }); m.box(0, 1.4, 0, 2.4, r.n(11, 19), 2.4, '#e2d6bd', { ink: 1, tx: 0.55, tz: 0.55 }); m.wall(0, 0, 0, 4, 9, 4); }
      else if (f === 2) { m.box(0, 0, 0, 3.4, 9, 3.4, '#b5533c', { ink: 1 }); m.box(0, 9, 0, 4, 2.6, 4, '#e8d6b8', { ink: 1, bottom: 1 }); for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * PI / 2, () => clockFace(m, 0, 10.3, 2.05, 1)); m.box(0, 11.6, 0, 4.6, 3.4, 4.6, '#3f8f7a', { ink: 1, tx: 0, tz: 0, bottom: 1 }); m.wall(0, 0, 0, 3.4, 11, 3.4); }
      else { const c = r.shuffle(CARC); for (let i = 0; i < 7; i++) m.at(r.n(-0.3, 0.3), i * 1.35, 0, i * 0.35, () => m.box(0, 0, 0, 3.6 - i * 0.35, 1.3, 1.1, c[i], { ink: 1, bottom: 1 })); m.wall(0, 0, 0, 3.4, 8, 2); }
      for (let i = 0; i < 8; i++) { const an = (i + 0.5) / 8 * TAU, q = Math.min(w, d) * 0.36; city.props.push([m.w(sin(an) * q, 0, cos(an) * q), m.yaw + an + PI, i % 2 ? 'bench' : r.pick(['planter', 'hotdog', 'statue', 'map'])]); } trees(m, r, city, w, d, 8);
    },
    playground: (m, r, city, w, d) => {
      m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, grassOf(city, r)); m.flat(-w * 0.38, -d * 0.36, w * 0.38, d * 0.36, 0.05, r.pick(['#e88a5a', '#6ab0d8', '#d8a0c8'])); const c = r.shuffle(CARC);
      m.at(-w * 0.18, 0.05, 0, r.n(-0.3, 0.3), () => { for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(p, 0, q, 0.18, 3.4, 0.18, c[0]); m.box(0, 1.8, 0, 2.2, 0.15, 2.2, c[1], { ink: 0.03, bottom: 1 }); m.box(0, 3.4, 0, 2.8, 1.4, 2.8, c[2], { ink: 1, tx: 0, tz: 0, bottom: 1 }); m.both([[4, 0.2, 0.5], [4, 0.2, -0.5], [1, 1.9, -0.5], [1, 1.9, 0.5]], c[3]); for (const q of [-0.55, 0.55]) for (const e of [0.01, -0.01]) { const P = [[1, 1.8, q + e], [4, 0.15, q + e], [4, 0.45, q + e], [1, 2.2, q + e]]; m.poly(e > 0 ? P : P.reverse(), c[4]); } for (let i = 0; i < 6; i++) m.box(-1.2, 0.2 + i * 0.3, 0, 0.1, 0.08, 1, '#fffaf0', { bottom: 1 }); m.wall(0, 1.8, 0, 2.2, 0.2, 2.2); });
      yardThing(m, r, 'swing', w * 0.2, -d * 0.2); yardThing(m, r, 'sand', w * 0.24, d * 0.2); m.at(0, 0.05, d * 0.24, 0, () => { m.cyl(0, 0, 0, 0.2, 0.2, 0.5, 6, '#777'); m.cyl(0, 0.35, 0, 1.6, 1.6, 0.14, 12, c[5], { ink: 0.03, bottom: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m.box(sin(a) * 1.3, 0.5, cos(a) * 1.3, 0.08, 0.7, 0.08, '#fffaf0'); } });
      for (let i = 0; i < 3; i++) { const x = -w * 0.3 + i * 1.3, z = -d * 0.27; m.cyl(x, 0, z, 0.07, 0.07, 0.45, 5, '#888'); m.ball(x, 0.65, z, 0.22, 0.24, 0.5, c[6 + i], { ink: 0.025 }); m.ball(x, 0.97, z + 0.42, 0.18, 0.2, 0.2, c[6 + i], { ink: 0.025 }); } trees(m, r, city, w, d, 9);
    },
    court: (m, r, city, w, d) => {
      const c = r.pick(['#3f7fb0', '#b0573a', '#4f8a5a', '#7a5aa0']), a = Math.min(w * 0.42, d * 0.7), b = Math.min(a * 0.58, d * 0.42), ln = (p, q, s, t) => m.flat(p, q, s, t, 0.05, '#ffffff'); m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#8f9a94'); m.flat(-a, -b, a, b, 0.04, c); ln(-a, -b, a, -b + 0.12); ln(-a, b - 0.12, a, b); ln(-a, -b, -a + 0.12, b); ln(a - 0.12, -b, a, b); ln(-0.06, -b, 0.06, b); m.cyl(0, 0.05, 0, 1.7, 1.7, 0.004, 20, '#ffffff'); m.cyl(0, 0.055, 0, 1.55, 1.55, 0.004, 20, shade(c, 0.12));
      for (const q of [-1, 1]) { m.flat(Math.min(q * a, q * (a - 4)), -1.8, Math.max(q * a, q * (a - 4)), 1.8, 0.055, shade(c, -0.25)); m.at(q * (a + 0.4), 0, 0, -q * PI / 2, () => { m.cyl(0, 0, 0, 0.14, 0.12, 3.3, 7, '#4a4650', { ink: 0.03 }); m.box(0, 2.7, 0.5, 1.9, 1.25, 0.09, '#ffffff', { ink: 0.03, bottom: 1 }); m.quad(-0.35, 2.9, 0.35, 3.4, 0.555, '#e0402f'); m.at(0, 2.85, 0.95, 0, () => m.ring(0, 0, 0, 0.34, 0.04, 12, '#ff7a2e'), [PI / 2, 0]); }); const n = Math.round(2 * a / 2.5), zz = q * (b + 1.3); for (let i = 0; i <= n; i++) m.box(-a - 0.8 + i * (2 * a + 1.6) / n, 0, zz, 0.08, 3, 0.08, '#5f676b'); for (let i = 0; i < 4; i++) m.box(0, 0.5 + i * 0.8, zz, 2 * a + 1.6, 0.04, 0.04, '#8b9498', { bottom: 1 }); }
      m.ball(1.4, 0.2, 0.9, 0.17, 0.17, 0.17, '#ff8a2e', { ink: 0.02, n: 8, k: 5 }); trees(m, r, city, w, d, 8, 0.9);
    },
    gas: (m, r, city, w, d) => {
      const c = r.pick(['#e0402f', '#3d7be0', '#3fae6a', '#ff8a3d']), z = d * 0.15, S = city.signs.shop(), sw = Math.min(w * 0.6, 13), D = design(r, city, 'gas', null); m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#a9a7a4'); for (const p of [-4.4, 4.4]) for (const q of [-2.4, 2.4]) m.box(p, 0, z + q, 0.4, 4.6, 0.4, '#fffaf0', { ink: 0.03 }); m.box(0, 4.6, z, 11, 0.9, 7, c, { ink: 1, bottom: 1, top: '#d8d4cc' }); m.box(0, 4.85, z, 11.1, 0.25, 7.1, '#fffaf0', { bottom: 1 });
      for (const p of [-2, 2]) { m.box(p, 0, z, 1.2, 0.2, 3.6, '#d8d4cc'); for (const q of [-0.9, 0.9]) { m.box(p, 0.2, z + q, 0.7, 1.6, 0.6, c, { ink: 0.03 }); m.quad(p - 0.25, 1.15, p + 0.25, 1.6, z + q + 0.31, '#cfeef5', 'glow'); } m.wall(p, 0, z, 1, 1.8, 3); }
      m.at(0, 0, -d * 0.24, 0, () => { m.box(0, 0, -2.5, sw, 3.9, 5, D.wall, { ink: 1 }); shopfront(m, r, sw, 3.9, D, S); flatRoof(m, r, sw, 5, 3.9, D, city, 2); m.wall(0, 0, -2.5, sw, 4, 5); }); m.box(w * 0.4, 0, d * 0.42, 0.35, 5.3, 0.35, '#4a4650'); m.box(w * 0.4, 5.2, d * 0.42, 3.8, 0.95, 0.3, '#4a4650', { ink: 1, bottom: 1 }); m.quad(w * 0.4 - 1.8, 5.27, w * 0.4 + 1.8, 6.08, d * 0.42 + 0.17, '#ffffff', 'sign', city.signs.add('FUEL ' + r.i(1, 9) + '.' + r.i(10, 99), '⛽', c)); m.at(0, 0.03, z, 0, () => car(m, r));
    },
    site: (m, r, city, w, d) => {
      const n = r.i(3, 6), a = Math.min(w * 0.42, 14), b = Math.min(d * 0.42, 12), ox = -w * 0.16, cx = w * 0.3, H = n * 3 + 9, Y = '#ffc83a'; m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#c9a878'); for (let f = 0; f <= n; f++) { for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) if (f < n && !(f === n - 1 && p === 1)) m.box(ox + p * a / 2, f * 3, q * b / 2, 0.4, 3, 0.4, '#e0802f', { ink: 0.03 }); if (f) { const cut = f === n ? 0.55 : 1; m.box(ox - a / 2 * (1 - cut), f * 3 - 0.15, 0, a * cut + 0.6, 0.28, b + 0.6, '#b9b2a6', { ink: 1, bottom: 1 }); } } m.wall(ox, 0, 0, a, 2.6, b);
      for (const p of [-0.6, 0.6]) for (const q of [-0.6, 0.6]) m.box(cx + p, 0, q, 0.16, H, 0.16, Y); for (let i = 0; i < H / 1.3; i++) { for (const q of [-0.6, 0.6]) m.box(cx, i * 1.3, q, 1.3, 0.1, 0.1, Y, { bottom: 1 }); m.box(cx + 0.6, i * 1.3, 0, 0.1, 0.1, 1.3, Y, { bottom: 1 }); } m.at(cx, H, 0, r.n(-0.8, 0.8), () => { m.box(-3.5, 0, 0, 17, 0.7, 0.8, Y, { ink: 0.05, bottom: 1 }); m.box(4, -1, 0, 2, 1.7, 1.4, '#8b8784', { ink: 1, bottom: 1 }); m.box(0.4, -1.2, 0.9, 1.3, 1.5, 1.2, '#fffaf0', { ink: 0.03, bottom: 1 }); m.box(0, 0.7, 0, 0.4, 2.6, 0.4, Y); m.box(-9.5, -6, 0, 0.05, 6, 0.05, '#555'); m.box(-9.5, -7, 0, 2.4, 1, 0.6, '#c96f4a', { ink: 0.03, bottom: 1 }); }); m.wall(cx, 0, 0, 1.4, 12, 1.4);
      for (let i = 0; i < 4; i++) m.at(r.n(0, 0.4) * w, 0, (i % 2 ? 1 : -1) * r.n(0.25, 0.4) * d, r.n(-0.4, 0.4), () => { if (i === 0) m.cyl(0, 0, 0, 2, 0.2, 1.3, 9, '#d8bd8a'); else if (i === 1) for (let j = 0; j < 6; j++) m.box(0, j * 0.22, 0, 3 - (j % 2) * 0.3, 0.2, 1, '#b98a5a'); else if (i === 2) for (let j = 0; j < 6; j++) m.at((j % 3) * 0.85, 0.4 + (j > 2 ? 0.7 : 0), -1.2, 0, () => m.cyl(0, 0, 0, 0.4, 0.4, 2.4, 9, '#a9b0b4', { bottom: 1, top: '#4a4650' }), [PI / 2, 0]); else { m.box(0, 0.35, 0, 1.9, 0.7, 2.8, '#ffb52f', { ink: 1, bottom: 1 }); m.box(0, 1.05, -0.4, 1.3, 1.2, 1.3, '#ffb52f', { ink: 1 }); m.box(0, 1.2, -0.38, 1.32, 0.8, 1.32, '#5f8fa8', { buf: 'glass' }); for (const q of [-0.95, 0.95]) m.box(q, 0, 0, 0.45, 0.65, 3.1, '#4a4650', { ink: 0.03 }); m.box(0, 0.2, 1.9, 2.3, 0.8, 0.3, '#8b8784', { ink: 0.03 }); m.wall(0, 0, 0, 2, 2, 3); } });
      for (let s = 0; s < 4; s++) m.at(0, 0, 0, s * PI / 2, () => { const l = s % 2 ? d : w, e = (s % 2 ? w : d) / 2 - 0.3; for (let i = 0; i < Math.floor(l / 2.6); i++) if (!(s === 0 && i === 2)) m.box(-l / 2 + 1.3 + i * 2.6, 0, e, 2.5, 1.9, 0.08, i % 2 ? '#3d7be0' : '#fffaf0'); });
    },
    parking: (m, r, city, w, d) => {
      m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#74777f'); const n = Math.floor((w - 4) / 2.9); for (const row of d > 26 ? [-0.36, -0.06, 0.32] : [-0.3, 0.3]) for (let i = 0; i < n; i++) { const x = -w / 2 + 3.4 + i * 2.9; m.flat(x - 1.5, row * d - 2.5, x - 1.38, row * d + 2.5, 0.04, '#ffffff'); if (r.yes(0.62)) m.at(x, 0.03, row * d, r.yes(0.5) ? 0 : PI, () => { const s = car(m, r, r.pick(['hatch', 'sedan', 'van', 'pickup', 'beetle', 'sport', 'jeep'])); m.wall(0, 0, 0, s[0], s[1], s[2]); }); }
      m.at(w / 2 - 1.4, 0, d / 2 - 1.6, 0, () => { m.box(0, 0, 0, 1.6, 2.3, 1.6, '#ffc83a', { ink: 1 }); m.box(0, 2.3, 0, 2.1, 0.2, 2.1, '#4a4650', { ink: 0.03, bottom: 1 }); m.quad(-0.5, 1.1, 0.5, 1.9, 0.82, '#cfeef5', 'glass'); }); for (let i = 0; i < 5; i++) city.trees.push([m.w(-w * 0.4 + i * w * 0.2, 0, d * 0.13), r.n(0.6, 0.9)]);
    },
    market: (m, r, city, w, d) => {
      m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#cdbfa6'); const nx = Math.max(2, Math.floor(w / 6)), nz = Math.max(2, Math.floor(d / 6.5)), next = r.bag(CARC); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (r.yes(0.9)) m.at(-w / 2 + (i + 0.5) * w / nx + r.n(-0.5, 0.5), 0, -d / 2 + (j + 0.5) * d / nz, (j % 2 ? PI : 0) + r.n(-0.2, 0.2), () => {
        const c = next(), W = r.n(2.8, 3.8), f = r.i(0, 5); for (const p of [-1, 1]) for (const q of [-1, 1]) m.box(p * W / 2, 0, q * 0.9, 0.09, 2.3 - q * 0.15, 0.09, '#8a5a3a'); for (let k = 0; k < 6; k++) { const a = -W / 2 - 0.2 + k * (W + 0.4) / 6, b = a + (W + 0.4) / 6; m.both([[a, 2.05, 1.3], [b, 2.05, 1.3], [b, 2.6, -1], [a, 2.6, -1]], k % 2 ? c : '#fffaf0'); } m.box(0, 0, 0.4, W, 0.85, 1, '#b98a5a', { ink: 0.03 });
        for (let k = 0; k < 12; k++) { const x = -W * 0.42 + (k % 6) * W * 0.168, z = 0.2 + Math.floor(k / 6) * 0.4; if (f === 0) m.ball(x, 0.98, z, 0.16, 0.16, 0.16, r.pick(['#ff9a2e', '#e0263b', '#7ac74f', '#ffe14a'])); else if (f === 1) m.cyl(x, 0.85, z, 0.11, 0.15, 0.24, 6, r.pick(CARC)); else if (f === 2) { m.box(x, 0.85, z, 0.05, 0.3, 0.05, '#4f9d4a'); m.ball(x, 1.22, z, 0.13, 0.13, 0.13, r.pick(BLOOM), { n: 5, k: 3 }); } else if (f === 3) m.box(x, 0.85, z, 0.26, r.n(0.08, 0.35), 0.2, r.pick(CARC)); else m.ball(x, 0.95, z, 0.2, 0.08, 0.1, f === 4 ? '#e2a55c' : '#8fb8d0'); } m.wall(0, 0, 0.4, W, 1, 1); });
    },
    church: (m, r, city, w, d) => {
      const c = r.pick(['#e8dcc6', '#c9c2b6', '#c98a6a', '#f3efe6']), D = design(r, city, 'church', null), W = Math.min(10, w * 0.4), l = Math.min(18, d * 0.55), h = r.n(6, 8), z = d * 0.12, th = h + r.n(5, 9), GL = ['#e0402f', '#3d7be0', '#ffc83a', '#3fae6a', '#c77dff']; m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, grassOf(city, r)); m.flat(-1.4, 0, 1.4, d / 2, 0.04, '#cfc8bd');
      m.at(0, 0, z, 0, () => { m.box(0, 0, -l / 2, W, h, l, c, { ink: 1 }); m.at(0, h, -l / 2, PI / 2, () => m.gable(0, 0, 0, l + 0.6, W * 0.75, W + 0.9, D.roofC, c, { ink: 1 })); m.box(0, 0, 1.3, 4.2, th, 4, shade(c, -0.05), { ink: 1 }); m.box(0, th, 1.3, 4.8, r.n(6, 11), 4.6, D.roofC, { ink: 1, tx: 0, tz: 0, bottom: 1 }); m.quad(-1, 0, 1, 3, 3.32, '#6b4a32'); m.at(0, th - 3.6, 3.32, 0, () => { m.cyl(0, -0.04, 0, 1.15, 1.15, 0.08, 16, '#fffaf0'); for (let i = 0; i < 8; i++) m.at(0, 0.05, 0, i / 8 * TAU, () => m.poly([[0, 0, 0], [-0.38, 0, 0.95], [0.38, 0, 0.95]], GL[i % 4], 'glow')); }, [PI / 2, 0]); for (const q of [-1, 1]) m.at(q * W / 2, 0, -l / 2, q * PI / 2, () => { for (let i = 0; i < 4; i++) { const x = -l * 0.36 + i * l * 0.24; m.box(x, 1.5, 0.03, 1.3, 3, 0.06, '#fffaf0'); for (let k = 0; k < 6; k++) m.quad(x - 0.52 + (k % 2) * 0.54, 1.6 + Math.floor(k / 2) * 0.95, x - 0.02 + (k % 2) * 0.54, 2.45 + Math.floor(k / 2) * 0.95, 0.07, GL[(k + i) % 5], 'glow'); } }); m.wall(0, 0, -l / 2 + 1, W, h, l + 4); }); trees(m, r, city, w, d, 11, 1.1);
      if (r.yes(0.6)) for (let i = 0; i < 9; i++) m.box(-w * 0.4 + (i % 3) * 1.6, 0, -d * 0.36 + Math.floor(i / 3) * 1.8, 0.7, r.n(0.7, 1.2), 0.2, r.pick(['#a9a5a0', '#8f8a85', '#bdb7ad']), { ink: 0.025, tx: 0.8 });
    },
    school: (m, r, city, w, d) => {
      const D = design(r, city, 'school', null), c = r.pick(['#d98a5a', '#e8c06a', '#c96a5a', '#7fb0c9']), W = w * 0.8, dp = Math.min(9, d * 0.32), h = 6.8, c2 = shade(c, 0.18); D.wall = c; D.win = 'pane'; D.gap = 2.4; m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#b9b4a8');
      m.at(0, 0, -d * 0.12, 0, () => { m.box(0, 0, -dp / 2, W, h, dp, c, { ink: 1 }); around(m, r, 0, -dp / 2, W, dp, 0, 2, 3.4, D); flatRoof(m, r, W, dp, h, D, city, 3); m.box(0, 0, 0.6, 6, h + 1.4, 2.4, c2, { ink: 1 }); m.at(0, h + 1.4, 0.6, PI / 2, () => m.gable(0, 0, 0, 2.8, 2, 6.6, D.roofC, c2, { ink: 1 })); m.box(0, 3.4, 1.82, 5.4, 1.2, 0.1, '#4a4252'); m.quad(-2.6, 3.45, 2.6, 4.55, 1.88, '#ffffff', 'sign', city.signs.add(r.pick(WHO) + ' School', '🏫', '#2f5f4a')); door(m, r, 0, Object.assign({}, D, { door: 'double' }), 1.8); clockFace(m, 0, 6.2, 1.86, 0.75); m.wall(0, 0, -dp / 2 + 0.5, W, h, dp + 1.5); });
      m.cyl(w * 0.3, 0, d * 0.25, 0.07, 0.05, 7, 6, '#d8dde0', { ink: 0.02 }); m.box(w * 0.3 + 0.9, 5.8, d * 0.25, 1.7, 1.1, 0.04, r.pick(CARC), { bottom: 1 }); for (let i = 0; i < 8; i++) m.flat(-w * 0.3 + (i % 2) * 0.9, d * 0.1 + i * 0.95, -w * 0.3 + 0.85 + (i % 2) * 0.9, d * 0.1 + i * 0.95 + 0.85, 0.04, ['#ff9ab0', '#9ad0ff', '#ffe08a', '#b8e8a8'][i % 4]); m.at(w * 0.05, 0.02, d * 0.36, PI / 2, () => { const s = car(m, r, 'bus', '#ffb52f'); m.wall(0, 0, 0, s[0], s[1], s[2]); }); trees(m, r, city, w, d, 8);
    },
    fair: (m, r, city, w, d) => {
      const R = Math.min(w, d) * 0.3, x = -w * 0.16, c = r.shuffle(CARC); m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#d9b98a'); for (const q of [-1.4, 1.4]) for (const p of [-1, 1]) m.box(x + p * R * 0.45, 0, q, 0.35, R + 1.6, 0.3, '#fffaf0', { ink: 1, sx: -p * R * 0.45 }); city.wheels.push({ at: m.w(x, R + 1.6, 0), yaw: m.yaw, R, colors: c }); m.wall(x, 0, 0, R, 3, 3);
      m.at(w * 0.28, 0, d * 0.22, 0, () => { m.cyl(0, 0, 0, 3.4, 3.4, 0.4, 14, c[0], { ink: 1 }); m.cyl(0, 0.4, 0, 0.6, 0.6, 3, 10, '#ffd76a'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.cyl(sin(a) * 2.5, 0.4, cos(a) * 2.5, 0.05, 0.05, 3, 5, '#ffd76a'); m.at(sin(a) * 2.5, 1 + (i % 2) * 0.4, cos(a) * 2.5, a + PI / 2, () => { m.ball(0, 0.3, 0, 0.2, 0.24, 0.5, c[i], { ink: 0.025 }); m.ball(0, 0.75, 0.42, 0.14, 0.24, 0.17, c[i], { ink: 0.025 }); }); } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; m.both([[sin(a) * 3.8, 3.4, cos(a) * 3.8], [sin(b) * 3.8, 3.4, cos(b) * 3.8], [0, 5.6, 0]], i % 2 ? c[1] : '#fffaf0'); } m.wall(0, 0, 0, 5, 3, 5); });
      m.at(w * 0.28, 0, -d * 0.25, 0, () => { const h = r.n(3, 4.5), n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, cc = i % 2 ? c[2] : '#fffaf0'; m.poly([[sin(a) * 4, 0, cos(a) * 4], [sin(b) * 4, 0, cos(b) * 4], [sin(b) * 3.7, 3, cos(b) * 3.7], [sin(a) * 3.7, 3, cos(a) * 3.7]], cc); m.poly([[sin(a) * 4.1, 3, cos(a) * 4.1], [sin(b) * 4.1, 3, cos(b) * 4.1], [0, 3 + h, 0]], cc); } m.box(0, 2.9 + h, 0, 0.08, 1.8, 0.08, '#888'); m.box(0.5, 4.2 + h, 0, 0.95, 0.5, 0.04, c[3], { bottom: 1 }); m.wall(0, 0, 0, 7, 4, 7); });
      for (let i = 0; i < Math.round(w * d / 190); i++) { const px = r.n(-0.4, 0.4) * w, pz = r.n(-0.36, 0.3) * d; if ((Math.abs(px - x) < R * 0.6 && Math.abs(pz) < 4) || (px > w * 0.28 - 6.5 && px < w * 0.28 + 6.5 && (Math.abs(pz - d * 0.22) < 6 || Math.abs(pz + d * 0.25) < 6.5))) continue; m.at(px, 0, pz, r.pick([0, PI, PI / 2, -PI / 2]), () => { const cc = r.pick(CARC), k = r.i(0, 3); if (k < 3) { m.box(0, 0, 0, 3, 1, 1.8, cc, { ink: 1 }); for (const a of [-1.4, 1.4]) for (const b of [-0.8, 0.8]) m.box(a, 1, b, 0.1, 1.5, 0.1, '#fffaf0'); for (let j = 0; j < 6; j++) { const a = -1.7 + j * 0.567; m.both([[a, 2.4, 1.3], [a + 0.567, 2.4, 1.3], [a + 0.567, 3.1, -1], [a, 3.1, -1]], j % 2 ? cc : '#fffaf0'); } for (let j = 0; j < 7; j++) m.ball(-1.2 + j * 0.4, 1.2, 0.3, 0.17, 0.19, 0.17, r.pick(CARC)); prop(m, r, r.pick(['donut', 'burger', 'icecream', 'star', 'toy', 'fish', 'taco', 'cake']), 0, 2.8, -0.2, 0.6); m.wall(0, 0, 0, 3, 2.5, 1.8); } else for (let j = 0; j < 9; j++) { const bx = r.n(-0.6, 0.6), by = r.n(1.9, 3.1), bz = r.n(-0.5, 0.5); m.box(bx * 0.5, 0.2, bz * 0.5, 0.02, by - 0.2, 0.02, '#eee', { sx: bx * 0.5, sz: bz * 0.5 }); m.ball(bx, by, bz, 0.24, 0.3, 0.24, r.pick(CARC), { ink: 0.02 }); } }); }
      for (let i = 0; i < 6; i++) city.props.push([m.w(-w * 0.42 + i * w * 0.14, 0, d * 0.4), m.yaw, r.pick(['hotdog', 'bench', 'crates', 'news', 'bin', 'vending'])]); trees(m, r, city, w, d, 7);
    },
    stadium: (m, r, city, w, d) => {
      const g = '#5fb04a', c = r.shuffle(CARC), a = w * 0.3, b = d * 0.27, ln = (p, q, s, t) => m.flat(p, q, s, t, 0.055, '#fff'); m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#b9b4a8'); for (let i = 0; i < 8; i++) m.flat(-a + i * a / 4, -b, -a + (i + 1) * a / 4, b, 0.04, i % 2 ? g : shade(g, 0.1)); ln(-a, -b, a, -b + 0.15); ln(-a, b - 0.15, a, b); ln(-a, -b, -a + 0.15, b); ln(a - 0.15, -b, a, b); ln(-0.07, -b, 0.07, b); for (const q of [-a, a]) { for (const u of [-1.8, 1.8]) m.box(q, 0, u, 0.12, 2, 0.12, '#fff'); m.box(q, 2, 0, 0.12, 0.12, 3.7, '#fff', { bottom: 1 }); }
      for (let s = 0; s < 4; s++) m.at(0, 0, 0, s * PI / 2, () => { const l = (s % 2 ? b : a) * 2 + 2, off = (s % 2 ? a : b) + 1; for (let k = 0; k < 4; k++) { m.box(0, 0, off + k * 0.95, l, 0.6 + k * 0.6, 0.95, '#cfc8bd', { ink: 0.02 }); for (let i = 0; i < Math.floor(l / 0.8); i++) { const x = -l / 2 + 0.4 + i * 0.8, y = 0.6 + k * 0.6, z = off + k * 0.95; m.box(x, y, z + 0.1, 0.5, 0.3, 0.3, c[s]); if (r.yes(0.25)) { m.box(x, y + 0.1, z - 0.05, 0.34, 0.5, 0.26, r.pick(CARC)); m.ball(x, y + 0.75, z - 0.05, 0.15, 0.16, 0.15, r.pick(SKIN), { n: 5, k: 3 }); } } } m.wall(0, 0, off + 1.6, l, 2.6, 3.8); });
      for (const p of [-1, 1]) for (const q of [-1, 1]) { m.box(p * w * 0.46, 0, q * d * 0.45, 0.4, 14, 0.4, '#8b9498', { ink: 1 }); m.at(p * w * 0.46, 14, q * d * 0.45, Math.atan2(-p, -q), () => { m.box(0, 0, 0, 3, 1.8, 0.4, '#5f676b', { ink: 1, bottom: 1 }); for (let i = 0; i < 6; i++) m.ball(-1 + (i % 3), 0.5 + Math.floor(i / 3) * 0.85, 0.25, 0.3, 0.3, 0.1, '#fffbe0', { buf: 'glow' }); }); }
    },
    fire: (m, r, city, w, d) => {
      const D = design(r, city, 'fire', null), W = Math.min(w * 0.65, 18), dp = 9, tx = W / 2 + 1.8; D.wall = '#c94f3d'; D.win = 'pane'; m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#b9b4a8');
      m.at(0, 0, 0, 0, () => { m.box(0, 0, -dp / 2, W, 7.8, dp, D.wall, { ink: 1 }); for (let i = 0; i < 3; i++) { const x = (i - 1) * W * 0.32; m.box(x, 0, 0.04, 4, 4.1, 0.14, '#fffaf0'); m.quad(x - 1.8, 0, x + 1.8, 3.9, 0.12, i === 1 ? '#4a4252' : '#e8e2d6'); if (i !== 1) for (let k = 0; k < 3; k++) m.quad(x - 1.5 + k * 1.05, 2.4, x - 0.6 + k * 1.05, 3.2, 0.13, '#7fb4cf', 'glass'); } facade(m, r, W, 4.7, 1, 3, D); flatRoof(m, r, W, dp, 7.8, D, city, 2); m.box(tx, 0, -3, 3.6, 14, 3.6, shade(D.wall, 0.1), { ink: 1 }); m.box(tx, 14, -3, 4.4, 2, 4.4, D.roofC, { ink: 1, tx: 0, tz: 0, bottom: 1 }); m.wall(0, 0, -dp / 2, W, 8, dp); m.wall(tx, 0, -3, 3.6, 14, 3.6); m.quad(-2.4, 4.2, 2.4, 5.2, 0.16, '#ffffff', 'sign', city.signs.add('FIRE STATION ' + r.i(2, 40), '🚒', '#7a1f1f')); });
      m.at(0, 0.02, d * 0.22, 0.12, () => { m.box(0, 0.4, 0, 2.3, 1.9, 7, '#e0263b', { ink: 1, bottom: 1 }); m.box(0, 1.3, 3.5, 2, 0.8, 0.04, '#5f8fa8', { buf: 'glass' }); m.box(0, 0.95, 0, 2.34, 0.22, 7.04, '#fffaf0', { bottom: 1 }); for (const q of [-1.12, 1.12]) for (const z of [-2.3, 0.2, 2.4]) m.at(q, 0.5, z, 0, () => m.cyl(0, -0.15, 0, 0.5, 0.5, 0.3, 10, '#23202b', { bottom: 1 }), [0, PI / 2]); m.box(0, 2.4, -0.6, 0.9, 0.25, 6.4, '#d8dde0', { ink: 0.03 }); for (const q of [-0.7, 0.7]) m.box(q, 2.3, 2.9, 0.4, 0.3, 0.3, '#3da0ff', { buf: 'glow' }); m.wall(0, 0, 0, 2.3, 2.6, 7); }); trees(m, r, city, w, d, 8);
    },
    farm: (m, r, city, w, d) => {
      m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, grassOf(city, r)); for (let i = 0; i < 5; i++) { const z = -d * 0.44 + i * d * 0.09, c = ['#7ac74f', '#ffd24a', '#c0304f', '#5fae55', '#ff9a2e'][i]; m.box(-w * 0.18, 0, z, w * 0.56, 0.2, d * 0.06, '#7a5535'); for (let k = 0; k < Math.floor(w * 0.56 / 0.9); k++) m.ball(-w * 0.45 + k * 0.9, 0.4, z, 0.26, r.n(0.2, 0.5), 0.26, c, { n: 5, k: 3 }); }
      m.at(w * 0.26, 0, -d * 0.12, 0, () => { m.box(0, 0, -4, 7.5, 5, 8, '#b8392b', { ink: 1 }); m.at(0, 5, -4, PI / 2, () => m.gable(0, 0, 0, 8.6, 3, 8.4, '#7b7a80', '#b8392b', { ink: 1 })); m.box(0, 0, 0.05, 3.4, 3.6, 0.1, '#fffaf0'); m.quad(-1.5, 0, 1.5, 3.4, 0.12, '#8a2a20'); m.wall(0, 0, -4, 7.5, 6, 8); m.cyl(-6, 0, -5, 1.6, 1.6, 8, 12, '#cfd3d6', { ink: 1 }); m.ball(-6, 8, -5, 1.6, 1.2, 1.6, '#a9b0b4', { ink: 1, n: 12, k: 6 }); m.wall(-6, 0, -5, 3, 8, 3); });
      for (let i = 0; i < 6; i++) m.at(r.n(-0.4, 0.4) * w, 0.02, r.n(0.12, 0.42) * d, r() * TAU, () => { const cow = i % 2, k = cow ? 1 : 0.65, hd = cow ? '#fffaf0' : '#4a4252'; m.ball(0, 0.95 * k, 0, 0.47 * k, 0.45 * k, 0.8 * k, '#fffaf0', { ink: 0.03 }); m.ball(0, 1.35 * k, 0.95 * k, 0.26 * k, 0.28 * k, 0.32 * k, hd, { ink: 0.025 }); for (const p of [-0.25, 0.25]) for (const q of [-0.45, 0.45]) m.box(p * k, 0, q * k, 0.14 * k, 0.65 * k, 0.14 * k, hd); if (cow) for (const q of [-1, 1]) m.ball(q * 0.29, 1.05, q * 0.25, 0.2, 0.22, 0.26, '#3a3340'); }); trees(m, r, city, w, d, 9, 1.2);
    }
  };
  const SKIN = ['#f2c49a', '#8a5a3a', '#c98a5a', '#5a3a2a', '#ffd9b8', '#a86f48'];
  const SMALL = ['gas', 'court', 'playground', 'fire', 'church'], ROOMY = ['stadium', 'fair', 'school', 'farm', 'site'];
  /** fills the empty edges of a special place: hedges, flower beds, kiosks, trees */
  function edges(m, r, city, w, d, kind) {
    for (let s = 0; s < 4; s++) m.at(0, 0, 0, s * PI / 2, () => { const l = s % 2 ? d : w, e = (s % 2 ? w : d) / 2; let u = -l / 2 + 2; while (u < l / 2 - 3) { const q = r.i(0, 5), a = r.n(2.5, 5); if (Math.abs(u + a / 2) > 3.4) { if (q < 2) m.box(u + a / 2, 0, e - 0.7, a, r.n(0.6, 1.1), 0.8, r.pick(GREEN), { ink: 0.03 }); else if (q === 2) { m.box(u + a / 2, 0, e - 0.8, a, 0.3, 1.1, '#a89a88', { ink: 0.02, top: '#5a3f2a' }); for (let i = 0; i < a * 3; i++) m.ball(u + 0.3 + i / 3 * 0.92, 0.42, e - 0.8 + r.n(-0.3, 0.3), 0.15, r.n(0.15, 0.3), 0.15, r.pick(BLOOM), { n: 5, k: 3 }); } else if (q < 5) city.trees.push([m.w(u + a / 2, 0, e - 1.4), r.n(0.7, 1.2)]); else city.props.push([m.w(u + a / 2, 0, e - 1.2), m.yaw, r.pick(['bench', 'statue', 'planter', 'bikes', 'news', 'map', 'phone'])]); } u += a + r.n(0.6, 2); } });
    if (['gas', 'court', 'fire', 'church', 'playground'].includes(kind) && w * d > 1500) for (let i = 0; i < Math.min(16, w * d / 170); i++) { const x = r.pick([-1, 1]) * r.n(0.36, 0.44) * w, z = r.n(-0.4, 0.4) * d; if (Math.abs(x) < 12) continue; if (kind === 'gas' && r.yes(0.5)) m.at(x, 0.03, z, r.pick([0, PI]), () => { const s = car(m, r); m.wall(0, 0, 0, s[0], s[1], s[2]); }); else city.trees.push([m.w(x, 0, z), r.n(0.8, 1.5)]); }
  }
  const PLACE_NAMES = { park: 'Park', plaza: 'Plaza', playground: 'Playground', court: 'Basketball court', gas: 'Fuel station', site: 'Building site', parking: 'Car park', market: 'Market', church: 'Church', school: 'School', fair: 'Funfair', stadium: 'Stadium', fire: 'Fire station', farm: 'City farm' };
  C19.PLACE_NAMES = PLACE_NAMES;

  /* =====================================================================
   * 6. THE PLAN: streets, blocks, crossings
   * ===================================================================== */
  const PAVE = 3.4;
  function plan(r, c) {
    const W = clamp(+c.size || 260, 90, 700), D = W * r.n(0.82, 1), min = 26 + (1 - clamp(c.density === undefined || c.density === '' ? 0.6 : +c.density, 0, 1)) * 18, roads = [], blocks = [], ring = 9, X = W / 2, Z = D / 2;
    for (const [ax, p, a, b] of [['x', -Z, -X, X], ['x', Z, -X, X], ['z', -X, -Z, Z], ['z', X, -Z, Z]]) roads.push({ ax, p, a, b, w: ring, big: false });
    const cut = (x0, z0, x1, z1, depth) => {
      const w = x1 - x0, d = z1 - z0, rw = depth < 2 ? 13 : depth < 4 ? 9 : 7.5, canX = w > min * 2 + rw, canZ = d > min * 2 + rw;
      if ((!canX && !canZ) || (depth > 3 && Math.max(w, d) < min * 3 && r.yes(0.18))) { blocks.push({ x0, z0, x1, z1 }); return; }
      const vert = canX && (!canZ || (w / d > 1.25 ? true : d / w > 1.25 ? false : r.yes(0.5))), lo = min + rw / 2, k = vert ? r.n(x0 + lo, x1 - lo) : r.n(z0 + lo, z1 - lo);
      if (vert) { roads.push({ ax: 'z', p: k, a: z0, b: z1, w: rw, big: depth < 2 }); cut(x0, z0, k - rw / 2, z1, depth + 1); cut(k + rw / 2, z0, x1, z1, depth + 1); }
      else { roads.push({ ax: 'x', p: k, a: x0, b: x1, w: rw, big: depth < 2 }); cut(x0, z0, x1, k - rw / 2, depth + 1); cut(x0, k + rw / 2, x1, z1, depth + 1); }
    };
    cut(-X + ring / 2, -Z + ring / 2, X - ring / 2, Z - ring / 2, 0);
    // stretch road ends to the middle of the road they meet
    const ends = roads.map(q => ['a', 'b'].map(e => { let best = null; for (const o of roads) { if (o.ax === q.ax || q.p < o.a - 7 || q.p > o.b + 7) continue; const g = Math.abs(o.p - q[e]); if (g < o.w / 2 + 0.6 && (!best || g < best[0])) best = [g, o.p]; } return best ? best[1] : q[e]; })); roads.forEach((q, i) => { q.a = ends[i][0]; q.b = ends[i][1]; });
    const nodes = [], edges = [], N = (x, z) => { let n = nodes.find(q => Math.abs(q.x - x) < 0.5 && Math.abs(q.z - z) < 0.5); if (!n) { n = { x, z, e: [], id: nodes.length }; nodes.push(n); } return n; };
    for (const q of roads) { const at = [q.a, q.b]; for (const o of roads) if (o.ax !== q.ax && o.p >= q.a - 0.5 && o.p <= q.b + 0.5 && q.p >= o.a - 0.5 && q.p <= o.b + 0.5) at.push(o.p); at.sort((a, b) => a - b); const u = at.filter((v, i) => !i || v - at[i - 1] > 0.5); for (let i = 0; i + 1 < u.length; i++) { const A = q.ax === 'x' ? N(u[i], q.p) : N(q.p, u[i]), B = q.ax === 'x' ? N(u[i + 1], q.p) : N(q.p, u[i + 1]); if (A === B) continue; const e = { A, B, ax: q.ax, w: q.w, big: q.big, id: edges.length }; edges.push(e); A.e.push(e); B.e.push(e); } }
    for (const n of nodes) { n.hw = Math.max(0, ...n.e.filter(e => e.ax === 'z').map(e => e.w)) / 2; n.hd = Math.max(0, ...n.e.filter(e => e.ax === 'x').map(e => e.w)) / 2; n.light = n.e.length > 2 && n.e.some(e => e.big); n.off = r() * 16; }
    return { W, D, roads, blocks, nodes, edges };
  }

  /* =====================================================================
   * 7. YOUR THINGS: models, objects and prefabs
   * ===================================================================== */
  const KINDS = { building: '🏢 Building', shop: '🏪 Shop', house: '🏠 House with a garden', landmark: '🗽 Landmark (gets its own square)', tree: '🌳 Tree', plant: '🌿 Bush / plant', street: '🪑 Street prop', lamp: '💡 Street lamp', car: '🚗 Car (drives around)', parked: '🅿️ Parked car', roof: '🛰 On rooftops', park: '🎠 In parks', person: '🚶 Person (walks around)' };
  C19.KINDS = KINDS;
  /** guesses what a model is from its name */
  C19.guess = name => {
    const n = String(name).toLowerCase().replace(/\.\w+$/, ''), t = (re, k) => re.test(n) ? k : null;
    return t(/road|street_(straight|cross|corner|turn|end)|ground|_grass$|floor|tile|pavement|sidewalk|skybox/, 'skip') || t(/lamp|street_?light|lantern/, 'lamp') || t(/traffic_?light|hydrant|bench|bin\b|trash|mail|sign|cone|barrier|kiosk|bus_?stop|vending|phone|crate|barrel|bike|fence|chair|table|desk|globe|backpack|book|beanbag|mat\b/, 'street') || t(/shop|cafe|store|restaurant|market|bakery|diner/, 'shop') || t(/house|cottage|cabin|villa|\bhut/, /row|town/.test(n) ? 'building' : 'house') || t(/building|tower|apart|office|skyscraper|hotel|school|hospital|classroom|bank/, 'building') || t(/taxi|(^|[_ -])car([_ -]|\d|$)|truck|(^|[_ -])bus|(^|[_ -])van|vehicle|jeep|suv|sedan|hatch|pickup/, 'car') || t(/tree|pine|palm|oak/, 'tree') || t(/bush|plant|flower|shrub|hedge|rock/, 'plant') || t(/statue|fountain|monument|ferris|castle|windmill/, 'landmark') || t(/person|people|woman|guy|boy|girl|character|zombie/, 'person') || t(/climb|slide|swing|playground|gazebo|picnic/, 'park') || 'street';
  };
  function modelInfo(id) { const tpl = Fizz.Assets.modelSync(id); if (!tpl) return null; if (tpl.k19) return tpl.k19; const TH = T(); tpl.root.updateMatrixWorld(true); const b = new TH.Box3().setFromObject(tpl.root); return (tpl.k19 = { id, tpl, size: b.getSize(new TH.Vector3()), min: b.min.clone(), c: b.getCenter(new TH.Vector3()) }); }
  function objectInfo(name, nodeOf) { const TH = T(), nd = nodeOf && nodeOf(name), b = new TH.Box3(); if (nd) { nd.updateWorldMatrix(true, true); b.setFromObject(nd); } if (!nd || b.isEmpty()) return { object: name, size: { x: 1, y: 1, z: 1 }, min: { y: -0.5 }, c: { x: 0, z: 0 }, origin: { x: 0, y: 0, z: 0 } }; return { object: name, node: nd, size: b.getSize(new TH.Vector3()), min: b.min.clone(), c: b.getCenter(new TH.Vector3()), origin: nd.getWorldPosition(new TH.Vector3()) }; }
  function things(c, nodeOf) {
    const by = {}; for (const k in KINDS) by[k] = [];
    for (const it of c.items || []) {
      if (!it || !by[it.kind] || it.off) continue; const info = it.what === 'object' ? (it.object ? objectInfo(it.object, nodeOf) : null) : it.model ? modelInfo(it.model) : null; if (!info) continue;
      const s = clamp(+it.size || 1, 0.01, 100), turn = (+it.turn || 0) * PI / 180, side = Math.abs(sin(turn)) > 0.7, w = info.size.x * s, d = info.size.z * s;
      by[it.kind].push({ it, info, s, w: side ? d : w, h: info.size.y * s, d: side ? w : d, often: clamp(it.often === undefined || it.often === '' ? 5 : +it.often, 0, 10), turn, spots: [], max: +it.max || 0, vary: it.vary === undefined ? 0.08 : clamp(+it.vary || 0, 0, 0.6) });
    }
    return by;
  }
  /** picks one of your things for a spot, never one that already stands close by */
  function pickThing(r, list, x, z, apart, fits) {
    const ok = list.filter(t => t.often > 0 && (!t.max || t.spots.length < t.max) && (!fits || fits(t)) && !(apart && t.spots.some(p => Math.hypot(p[0] - x, p[1] - z) < apart))); if (!ok.length) return null;
    const w = ok.map(t => t.often / (1 + t.spots.length * 0.35)); let k = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ok.length; i++) { k -= w[i]; if (k <= 0) return ok[i]; } return ok[ok.length - 1];
  }

  /* =====================================================================
   * 8. PUTTING IT ALL TOGETHER
   * ===================================================================== */
  C19.STYLES = { any: 'Surprise me', candy: 'Colourful town', brick: 'Old brick town', modern: 'Modern city', beach: 'Seaside', spooky: 'Spooky' };
  /** buffers -> meshes */
  function meshes(TH, m, group, keep) { for (const k in m.b) { const b = m.b[k]; if (b.empty) continue; const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.Float32BufferAttribute(b.p, 3)); if (b.n.length) g.setAttribute('normal', new TH.Float32BufferAttribute(b.n, 3)); if (b.c.length) g.setAttribute('color', new TH.Float32BufferAttribute(b.c, 3)); if (b.uv.length) g.setAttribute('uv', new TH.Float32BufferAttribute(b.uv, 2)); g.setIndex(b.i); const me = new TH.Mesh(g, keep ? keep[k] : null); me.userData.k = k; me.castShadow = k === 'solid'; me.receiveShadow = k === 'solid' || k === 'sign'; group.add(me); } }
  /** Makes the city. Nothing here touches a running game, so the editor uses it for its preview too. */
  C19.make = function (c, opts) {
    opts = opts || {}; const TH = T(), seed = seedOf(c.seed === '' || c.seed === undefined || c.seed === null ? 'fizz' : c.seed), r = Rnd(seed), t0 = Date.now(), pct = (v, d) => clamp(v === undefined || v === '' ? d : +v, 0, 1);
    const pal = PALS[c.style] ? c.style : r.pick(['candy', 'brick', 'modern', 'beach']), P = plan(Rnd(seed ^ 0x51ab), c), night = !!opts.night, ink = c.ink !== false;
    const city = { pal, night, wonky: pct(c.wonky, 0.25), used: new Set(), signs: new Signs(Rnd(seed ^ 77), String(c.names || '').split(/\n+/).map(s => s.trim()).filter(Boolean)), trees: [], props: [], lamps: [], wheels: [], places: [], count: 0, custom: 0 };
    const mine = things(c, opts.nodeOf), mix = pct(c.mix, 0.5), tall = pct(c.tall, 0.45), clutter = pct(c.clutter, 0.6), inst = new Map(), objs = [], group = new TH.Group(), solids = [], m = new Mesher(ink); group.name = 'City';
    const mats = { solid: new TH.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }), ink: new TH.MeshBasicMaterial({ color: '#17131c' }), glass: new TH.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.1 }), glow: new TH.MeshBasicMaterial({ vertexColors: true }) };
    const flush = () => { meshes(TH, m, group); if (m.solids.length) solids.push(m.solids); m.reset(); };
    /** stands one of your things somewhere, and makes it solid */
    const put = (t, x, y, z, yaw, scale, solid) => {
      t.spots.push([x, z]); city.custom++; const s = t.s * (scale || 1) * (1 + (r() - 0.5) * 2 * t.vary), p = { x, y, z, yaw: yaw + t.turn, s };
      if (t.info.object) objs.push(Object.assign(p, { name: t.info.object, info: t.info })); else { if (!inst.has(t.info)) inst.set(t.info, []); const v = t.vary ? r.n(0.88, 1.08) : 1; p.tint = t.vary ? [v * r.n(0.95, 1.04), v * r.n(0.95, 1.04), v * r.n(0.95, 1.04)] : [1, 1, 1]; inst.get(t.info).push(p); }
      if (solid && !t.info.object) { const k = solid === true ? 0.92 : solid, h = t.info.size.y * s; m.solids.push([x, y + h / 2, z, t.info.size.x * s * k / 2, h / 2, t.info.size.z * s * k / 2, p.yaw]); }
    };
    const slab = (x, y, z, w, h, d) => m.solids.push([x, y + h / 2, z, w / 2, h / 2, d / 2, 0]);

    // ---- the ground and the roads
    const X = P.W / 2, Z = P.D / 2, gcol = pal === 'spooky' ? '#5a6b4e' : pal === 'beach' ? '#e8d6a0' : '#7fbf69', road = pal === 'spooky' ? '#3f3d4a' : '#525764', pave = r.pick({ candy: ['#d8cfc2', '#cfc8d0', '#e0d2b8'], brick: ['#b9b2a6', '#a9a39a'], modern: ['#cfd3d6', '#c3c6c9'], beach: ['#f0e2c4', '#e8dcc8'], spooky: ['#7d7a85', '#6f6c78'] }[pal]), ox = X + 4.5, oz = Z + 4.5, far = 170;
    m.flat(-ox, -oz, ox, oz, 0, road); for (const [a, b, e, f] of [[-ox - far, -oz - far, ox + far, -oz], [-ox - far, oz, ox + far, oz + far], [-ox - far, -oz, -ox, oz], [ox, -oz, ox + far, oz]]) m.flat(a, b, e, f, 0.02, gcol);
    for (const e of P.edges) {
      const hor = e.ax === 'x', a = (hor ? e.A.x : e.A.z) + (hor ? e.A.hw : e.A.hd), b = (hor ? e.B.x : e.B.z) - (hor ? e.B.hw : e.B.hd), p = hor ? e.A.z : e.A.x, l = b - a; if (l < 2) continue;
      const F = (u0, v0, u1, v1, col) => hor ? m.flat(Math.min(u0, u1), p + v0, Math.max(u0, u1), p + v1, 0.014, col) : m.flat(p + v0, Math.min(u0, u1), p + v1, Math.max(u0, u1), 0.014, col), n = Math.floor((l - 8) / 4), W2 = '#ece9e2';
      if (e.big) { F(a + 4.6, -0.22, b - 4.6, -0.08, '#ffd24a'); F(a + 4.6, 0.08, b - 4.6, 0.22, '#ffd24a'); } for (let i = 0; i < n; i++) if (e.big) for (const q of [-1, 1]) F(a + 5 + i * 4, q * e.w * 0.25 - 0.07, a + 7 + i * 4, q * e.w * 0.25 + 0.07, W2); else F(a + 5 + i * 4, -0.08, a + 7 + i * 4, 0.08, W2);
      for (const [s, q, nd] of [[a, 1, e.A], [b, -1, e.B]]) if (nd.e.length > 2 && l > 10) { const k = Math.floor(e.w / 1.05); for (let i = 0; i < k; i++) { const v = -e.w / 2 + (i + 0.5) * e.w / k; F(s + q * 0.6, v - 0.28, s + q * 3, v + 0.28, W2); } const plus = (q > 0) !== hor; F(s + q * 3.7, plus ? 0.2 : -e.w / 2 + 0.2, s + q * 4.1, plus ? e.w / 2 - 0.2 : -0.2, W2); }
      if (r.yes(0.5) && l > 12) { const u = r.n(a + 5, b - 5), v = r.n(-1, 1) * e.w * 0.3; m.cyl(hor ? u : p + v, 0.004, hor ? p + v : u, 0.42, 0.42, 0.014, 9, '#3f434e'); }
    }
    slab(0, -2, 0, P.W + 2 * far, 2, P.D + 2 * far); flush();
    // ---- beyond the city: hills and woods, and the sea on one side of a seaside town
    const sea = pal === 'beach' ? r.i(0, 3) : -1, sideOf = (x, z) => Math.abs(x) - X > Math.abs(z) - Z ? (x > 0 ? 0 : 1) : z > 0 ? 2 : 3, nh = Math.round((P.W + P.D) / 16);
    for (let i = 0; i < nh; i++) { const a = i / nh * TAU + r.n(-0.05, 0.05), q = r.n(1.35, 1.8), x = sin(a) * (X + 34) * q, z = cos(a) * (Z + 34) * q, s = r.n(12, 34); if (sideOf(x, z) === sea || (Math.abs(x) < X + s + 8 && Math.abs(z) < Z + s + 8)) continue; m.ball(x, -s * 0.12, z, s, s * r.n(0.35, 0.8), s, shade(gcol, r.n(-0.22, 0.06)), { n: 10, k: 6, ink: 0.12 }); }
    for (let i = 0; i < nh * 2; i++) { const a = r() * TAU, k = Math.max(Math.abs(sin(a)), Math.abs(cos(a))), x = sin(a) / k * (X + r.n(8, 24)), z = cos(a) / k * (Z + r.n(8, 24)); if (sideOf(x, z) !== sea) m.at(x, 0, z, 0, () => tree(m, r, city, r.n(1, 2.2))); if (i % 14 === 0) flush(); }
    if (sea >= 0) { m.at(0, 0, 0, [PI / 2, -PI / 2, 0, PI][sea], () => {
      const e = (sea < 2 ? X : Z) + 6, l = (sea < 2 ? Z : X) + 60; m.flat(-l * 2, e + 9, l * 2, e + 190, 0.05, '#3fb0d8'); m.flat(-l * 2, e + 6.5, l * 2, e + 9, 0.045, '#bfeaf2');
      for (let i = 0; i < 5; i++) { const x = -l * 0.6 + i * l * 0.3 + r.n(-8, 8); if (i % 2) { m.box(x, 0.3, e + 18, 3.4, 0.35, 26, '#a8764a', { ink: 1, bottom: 1 }); for (let k = 0; k < 10; k++) m.box(x + (k % 2 ? 1.5 : -1.5), 0, e + 7 + Math.floor(k / 2) * 5.5, 0.3, 1.2, 0.3, '#7a5535'); m.wall(x, 0.27, e + 18, 3.4, 0.38, 26); }
        m.at(x + r.n(9, 15), 0, e + r.n(22, 50), r() * TAU, () => { m.box(0, 0.1, 0, 2.2, 1, 5.4, r.pick(CARC), { ink: 1, tx: 1.15, tz: 1.12 }); m.box(0, 1.1, -0.4, 1.5, 1.1, 2, '#fffaf0', { ink: 1 }); if (r.yes(0.6)) { m.box(0, 1, 1, 0.12, 6, 0.12, '#8a5a3a'); const S = [[0, 1.6, 0.9], [0, 1.6, -2.2], [0, 6.6, 0.9]]; m.poly(S, '#fffaf0'); m.poly(S.slice().reverse(), '#e8e0d0'); } }); }
      for (let i = 0; i < 16; i++) m.at(r.n(-l * 0.6, l * 0.6), 0.03, e + r.n(0.5, 5), r() * TAU, () => { parasol(m, r, 0, 0, 0, 1.4, 2.4); m.box(1.1, 0, 0.6, 0.8, 0.06, 1.8, r.pick(CARC)); });
    }); } flush();

    // ---- which blocks are special? They are spread out, and nothing repeats until everything has been used
    const off = new Set(String(c.noPlaces || '').split(/[,\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean)), keys = Object.keys(PLACES).filter(k => !off.has(k) && !off.has(PLACE_NAMES[k].toLowerCase())), bag = r.bag(keys.length ? keys : ['park']), blocks = r.shuffle(P.blocks), marks = r.shuffle(mine.landmark), spots = [], want = Math.max(marks.length ? 1 : 0, Math.round(blocks.length * pct(c.places, 0.28)));
    for (const b of blocks) { b.w = b.x1 - b.x0; b.d = b.z1 - b.z0; b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2; b.r = Math.hypot(b.cx, b.cz) / Math.hypot(X, Z); }
    for (let i = 0; i < want; i++) { let best = null, bs = -1e9; for (const b of blocks) { if (b.place) continue; const s = Math.min(300, ...spots.map(q => Math.hypot(q.cx - b.cx, q.cz - b.cz))) + r() * 25; if (s > bs) { bs = s; best = b; } } if (!best) break; if (marks.length && (i % 2 || !keys.length || want - i <= marks.length)) { best.place = 'mark'; best.mark = marks.shift(); } else { best.place = bag(); const big = best.w * best.d; for (let k = 0; k < 5 && ((big > 2600 && SMALL.includes(best.place)) || (big < 1900 && ROOMY.includes(best.place))); k++) best.place = bag(); } spots.push(best); }
    let last = null;
    for (const b of blocks) {
      const y = 0.15, iw = b.w - PAVE * 2, id = b.d - PAVE * 2, gl = shade(pave, -0.13), n = Math.floor(b.w / 3), k = Math.floor(b.d / 3); city.trees = []; city.props = [];
      m.box(b.cx, 0, b.cz, b.w, y, b.d, shade(pave, -0.25), { top: pave }); slab(b.cx, -0.5, b.cz, b.w, 0.65, b.d); for (let i = 1; i < n; i++) for (const q of [b.z0, b.z1 - PAVE]) m.flat(b.x0 + i * b.w / n - 0.03, q, b.x0 + i * b.w / n + 0.03, q + PAVE, y + 0.006, gl); for (let i = 1; i < k; i++) for (const q of [b.x0, b.x1 - PAVE]) m.flat(q, b.z0 + i * b.d / k - 0.03, q + PAVE, b.z0 + i * b.d / k + 0.03, y + 0.006, gl);
      if (b.place) {
        const turn = r.i(0, 3), odd = turn % 2, w = odd ? id : iw, d = odd ? iw : id;
        m.at(b.cx, y, b.cz, turn * PI / 2, () => { if (b.place !== 'mark') { PLACES[b.place](m, r, city, w, d); if (b.place !== 'site' && b.place !== 'stadium') edges(m, r, city, w, d, b.place); return; } const s = Math.min(w, d); m.flat(-w / 2, -d / 2, w / 2, d / 2, 0.02, '#d9c9b0'); m.flat(-w * 0.42, -d * 0.42, w * 0.42, d * 0.42, 0.03, grassOf(city, r)); m.cyl(0, 0, 0, s * 0.31, s * 0.29, 0.3, 18, '#cfc8bd', { ink: 1 }); m.wall(0, 0, 0, s * 0.5, 0.3, s * 0.5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; city.props.push([m.w(sin(a) * s * 0.36, 0, cos(a) * s * 0.36), m.yaw + a + PI, i % 2 ? 'bench' : 'planter']); } trees(m, r, city, w, d, 10); });
        if (b.mark) put(b.mark, b.cx, y + 0.3, b.cz, turn * PI / 2, clamp(Math.min(w, d) * 0.5 / Math.max(b.mark.w, b.mark.d), 0.05, 1.5), true);
        city.places.push({ name: b.mark ? b.mark.it.name || 'Landmark' : PLACE_NAMES[b.place], x: b.cx, y, z: b.cz });
        if (['park', 'plaza', 'playground', 'mark'].includes(b.place)) for (let i = 0; i < 4; i++) { const a = (i + r()) / 4 * TAU, x = b.cx + sin(a) * iw * 0.38, z = b.cz + cos(a) * id * 0.38, t = pickThing(r, mine.park, x, z, 9); if (t) put(t, x, y, z, r() * TAU, 1, 0.8); }
      } else fill(b, iw, id, y);
      for (const [p, s] of city.trees) { const t = mine.tree.length && r.yes(Math.max(0.25, mix)) ? pickThing(r, mine.tree, p[0], p[2], 0) : null, q = !t && mine.plant.length && r.yes(0.25) ? pickThing(r, mine.plant, p[0], p[2], 0) : null; if (t) put(t, p[0], p[1], p[2], r() * TAU, clamp(s, 0.7, 1.4), 0.2); else if (q) put(q, p[0], p[1], p[2], r() * TAU, r.n(0.8, 1.4)); else m.at(p[0], p[1], p[2], 0, () => tree(m, r, city, s)); }
      for (const [p, yaw, k2] of city.props) m.at(p[0], p[1], p[2], yaw, () => STREET[k2](m, r)); pavement(b, y); flush();
    }
    /** fills a block with buildings along its four sides and a yard in the middle */
    function fill(b, iw, id, y) {
      const q = b.r + r.n(-0.13, 0.13), zone = q > 0.62 ? (r.yes(0.2) ? 'factory' : 'houses') : tall > 0.15 && q < 0.18 + tall * 0.25 ? 'centre' : 'town', homes = zone === 'houses', works = zone === 'factory', dp = homes ? clamp(id * 0.48, 11, 17) : clamp(Math.min(iw, id) * 0.42, 8.5, 13), x0 = b.cx - iw / 2, z0 = b.cz - id / 2, yard = r.pick(['garden', 'paved', 'garden', 'parking']);
      m.flat(x0, z0, x0 + iw, z0 + id, y + 0.01, homes || yard === 'garden' ? grassOf(city, r) : yard === 'paved' ? '#b8ad9c' : '#8a8c93');
      for (const [sx, sz, yaw, len, own] of [[b.cx, z0 + id, 0, iw, 1], [b.cx, z0, PI, iw, 1], [x0 + iw, b.cz, PI / 2, id - dp * 2 - 0.6, 0], [x0, b.cz, -PI / 2, id - dp * 2 - 0.6, 0]]) {
        if (len < 6) continue; let u = 0; const plots = [], at = v => [sx + cos(yaw) * v, sz - sin(yaw) * v];
        while (len - u > 5) {
          const left = len - u, kind = homes ? 'house' : works ? 'factory' : zone === 'centre' ? r.pick(['tower', 'tower', 'shop', 'flats', 'shop']) : r.pick(['shop', 'shop', 'flats', 'shop', 'flats']); let w = homes ? r.n(11.5, 17) : works ? r.n(14, 24) : kind === 'tower' ? r.n(11, 17) : r.n(6.4, 12.5), t = null;
          const list = homes ? mine.house.concat(mine.building.filter(g => g.h < 12)) : works ? [] : mine.shop.concat(mine.building); if (list.length && r.yes(mix * clamp(0.3 + list.length * 0.14, 0, 1))) { const o = at(u + w / 2 - len / 2); t = pickThing(r, list, o[0], o[1], 26 + (1 - mix) * 20 + 60 / list.length, g => g.w <= left - 0.2 && g.d <= dp + 3); }
          if (t) w = t.w + (homes ? 4 : 0.6); if (left - w < 5.2) w = t ? w : left; if (!t && w > (works ? 30 : homes ? 24 : 19)) w = left / 2; w = Math.min(w, left); plots.push({ u, w, t, kind }); u += w; if (!homes && r.yes(0.13) && len - u > 9) { plots.push({ u, w: 2.4, alley: true }); u += 2.4; }
        }
        plots.forEach((p, i) => { const [px, pz] = at(p.u + p.w / 2 - len / 2), open = g => !g || g.alley || g.t, L2 = open(plots[i - 1]) && (own || i) ? 1 : 0, R2 = open(plots[i + 1]) && (own || i < plots.length - 1) ? 1 : 0, dist = Math.hypot(px / X, pz / Z) / 1.41;
          m.at(px, y, pz, yaw, () => {
            if (p.alley) { for (let k2 = 0; k2 < 3; k2++) if (r.yes(0.7)) m.at(r.n(-0.4, 0.4), 0.02, -2 - k2 * 2.6, r.n(-0.3, 0.3), () => STREET[r.pick(['bin', 'crates', 'crates', 'cat'])](m, r)); return; }
            if (p.t) { const back = homes ? r.n(2, 4) : 0.1, o = m.w(0, 0, -back - p.t.d / 2); put(p.t, o[0], y, o[2], yaw, 1, true); last = null; if (homes) { m.box(0, 0.02, -back / 2, 1.4, 0.04, back, '#c9bfae'); city.trees.push([m.w(p.w * 0.42, 0, -1.6), r.n(0.6, 1)]); } return; }
            city.count++; if (p.kind === 'house') { last = cottage(m, r, city, p.w, dp, last); return; }
            const front = works ? 1.5 : r.yes(0.16) ? r.n(0.4, 1.2) : 0, w = p.w - (works ? 2 : 0.06), d = Math.max(6, dp - front - r.n(0, 1.5)), shop = p.kind === 'shop' || (p.kind === 'tower' && r.yes(0.4)) ? city.signs.shop() : null;
            m.at(0, 0, -front, 0, () => { last = works ? warehouse(m, r, city, w, d, last) : building(m, r, city, p.kind, w, d, p.kind === 'tower' ? Math.round(lerp(6, 9 + tall * 24, Math.pow(clamp(1 - dist, 0, 1), 1.5) * r.n(0.45, 1.1))) : clamp(Math.round(r.n(1.6, 3.2 + tall * 5 * (1.15 - dist))), shop ? 1 : 2, 12), [1, R2, 1, L2], last, shop); });
            if (mine.roof.length && r.yes(0.4) && last.roof === 'flat' && !last.lean) { const t2 = pickThing(r, mine.roof, px, pz, 20, g => g.w < w * 0.6 && g.d < d * 0.6), o = m.w(0, last.H + 0.02, -front - d / 2); if (t2) put(t2, o[0], o[1], o[2], yaw + r.pick([0, PI / 2, PI])); }
          }); });
      }
      const yw = iw - dp * 2 - 2, yd = id - dp * 2 - 2; if (yw < 4 || yd < 4) return; const kinds = r.shuffle(YARD), n = Math.min(9, Math.floor(yw * yd / 42) + 1); for (let i = 0; i < n; i++) { const x = b.cx + ((i % 3) - 1 + r.n(-0.3, 0.3)) * yw * 0.3, z = b.cz + (Math.floor(i / 3) - (n > 3 ? 1 : 0) + r.n(-0.3, 0.3)) * yd * 0.3; if (!homes && yard === 'parking') { if (i * 2.9 + 3.5 < yw) m.at(b.cx - yw / 2 + 2 + i * 2.9, y + 0.02, b.cz, 0, () => { const s = car(m, r); m.wall(0, 0, 0, s[0], s[1], s[2]); }); } else if (r.yes(0.4)) city.trees.push([[x, y, z], r.n(0.8, 1.4)]); else m.at(x, y, z, 0, () => yardThing(m, r, kinds[i], 0, 0)); }
    }
    /** lamps, trees, all sorts of things and parked cars along the kerb */
    function pavement(b, y) {
      const next = city.nextProp || (city.nextProp = r.bag(['bench', 'bin', 'hydrant', 'mail', 'phone', 'planter', 'news', 'vending', 'busstop', 'bikes', 'hotdog', 'cones', 'crates', 'map', 'statue', 'cat', 'bench', 'bin', 'planter', 'bikes'])), style = b.r > 0.6 ? 3 : r.i(0, 2), cars = mine.parked.concat(mine.car);
      for (const [x0, z0, yaw, len] of [[b.x0, b.z1, 0, b.w], [b.x1, b.z0, PI, b.w], [b.x1, b.z1, PI / 2, b.d], [b.x0, b.z0, -PI / 2, b.d]]) m.at(x0, y, z0, yaw, () => {
        let u = 4.2 + r() * 2, k = r.i(0, 2); while (u < len - 4) {
          const o = m.w(u, 0, -0.55);
          if (k % 3 === 0) { const t = mine.lamp.length && r.yes(Math.max(0.5, mix)) ? pickThing(r, mine.lamp, o[0], o[2], 0) : null; if (t) { put(t, o[0], y, o[2], yaw, 1, 0.2); city.lamps.push([o[0], y + t.h * 0.85, o[2]]); } else m.at(u, 0, -0.55, 0, () => lamp(m, city, style)); }
          else if (k % 3 === 1 || !r.yes(clutter)) { if (r.yes(0.7)) { const t = mine.tree.length && r.yes(mix) ? pickThing(r, mine.tree, o[0], o[2], 0) : null; m.box(u, 0, -0.7, 1.3, 0.03, 1.1, '#6b4a2f'); if (t) put(t, o[0], y, o[2], r() * TAU, 0.85, 0.2); else m.at(u, 0, -0.7, 0, () => tree(m, r, city, r.n(0.7, 1))); } }
          else { const t = mine.street.length && r.yes(Math.max(0.3, mix)) ? pickThing(r, mine.street, o[0], o[2], 14, g => g.w < 4 && g.d < 2.4) : null; if (t) { const p = m.w(u, 0, -0.3 - t.d / 2); put(t, p[0], y, p[2], yaw + PI, 1, 0.8); } else m.at(u, 0, -0.95, PI, () => STREET[next()](m, r)); const g = mine.plant.length && r.yes(0.15) ? m.w(u + 1.6, 0, -0.7) : null, t3 = g && pickThing(r, mine.plant, g[0], g[2], 6); if (t3) put(t3, g[0], y, g[2], r() * TAU, 0.8); }
          k++; u += r.n(3.1, 5.2);
        }
        if (c.parked === false) return; let v = 9 + r() * 6; while (v < len - 10) { if (r.yes(0.4)) { const o = m.w(v, 0, 1.05), t = cars.length && r.yes(mix) ? pickThing(r, cars, o[0], o[2], 12, g => g.d < 6.5) : null; if (t) put(t, o[0], 0.01, o[2], yaw + PI / 2, 1, true); else m.at(v, 0.01 - y, 1.05, PI / 2, () => { const s = car(m, r, r.pick(['hatch', 'sedan', 'van', 'beetle', 'sport', 'jeep', 'pickup', 'taxi'])); m.wall(0, 0, 0, s[0], s[1], s[2]); }); } v += r.n(6, 9); }
      });
    }
    // ---- traffic lights
    const lights = []; for (const n of P.nodes) if (n.light) for (const e of n.e) { const s = e.A === n ? 1 : -1, hor = e.ax === 'x', f = (hor ? n.hw : n.hd) + 0.9, g = e.w / 2 + 0.55; m.at(hor ? n.x + s * f : n.x + s * g, 0.15, hor ? n.z - s * g : n.z + s * f, hor ? s * PI / 2 : s > 0 ? 0 : PI, () => { m.cyl(0, 0, 0, 0.09, 0.07, 3.4, 6, '#4a4252', { ink: 0.025 }); m.box(0, 2.5, 0.12, 0.44, 1.25, 0.34, '#2b2833', { ink: 0.03, bottom: 1 }); m.wall(0, 0, 0, 0.3, 3, 0.3); lights.push({ n, ax: e.ax, at: [2.72, 3.1, 3.48].map(h => m.w(0, h, 0.31)) }); }); } flush();
    if (typeof document !== 'undefined') { const tx = city.signs.texture(); mats.sign = new TH.MeshStandardMaterial({ map: tx, roughness: 0.7, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: night ? 0.75 : 0.12 }); } else mats.sign = new TH.MeshStandardMaterial();
    group.traverse(o => { if (o.isMesh) o.material = mats[o.userData.k]; });
    // ---- your models: drawn all at once, neighbourhood by neighbourhood, so big cities stay fast
    const M = new TH.Matrix4(), Q = new TH.Quaternion(), UP = new TH.Vector3(0, 1, 0), col = new TH.Color();
    for (const [info, list] of inst) { const cells = new Map(), base = new TH.Matrix4().makeTranslation(-info.c.x, -info.min.y, -info.c.z); for (const p of list) { const k = Math.floor(p.x / 70) + ',' + Math.floor(p.z / 70); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); } info.tpl.root.traverse(o => { if (!o.isMesh || o.visible === false) return; for (const cell of cells.values()) { const im = new TH.InstancedMesh(o.geometry, o.material, cell.length); cell.forEach((p, i) => { M.compose(new TH.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), new TH.Vector3(p.s, p.s, p.s)).multiply(base).multiply(o.matrixWorld); im.setMatrixAt(i, M); im.setColorAt(i, col.setRGB(p.tint[0], p.tint[1], p.tint[2])); }); im.castShadow = im.receiveShadow = true; im.userData.shared = true; im.computeBoundingSphere(); group.add(im); } }); }
    const live = life(TH, c, P, city, mine, mats, ink, group, Rnd(seed ^ 0xc0de), blocks, lights);
    return { group, mats, solids, plan: P, city, objs, mine, seed, live, blocks, stats: { buildings: city.count, designs: city.used.size, custom: city.custom, places: city.places, blocks: blocks.length, shops: city.signs.used.size, ms: Date.now() - t0 } };
  };
  C19.dispose = q => { if (!q) return; q.group.removeFromParent(); q.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && !o.userData.shared && o.geometry) o.geometry.dispose(); }); for (const k in q.mats) { if (q.mats[k].map) q.mats[k].map.dispose(); q.mats[k].dispose(); } };

  /* =====================================================================
   * 9. LIFE: cars, people, the big wheel, traffic lights. live.tick(dt, player) moves everything
   * ===================================================================== */
  function life(TH, c, P, city, mine, mats, ink, group, r, blocks, lights) {
    const L3 = { cars: [], walkers: [], time: r() * 16, horn: null }, A = Fizz.Assets;
    const alone = fn => { const m = new Mesher(ink), g = new TH.Group(); g.userData.size = fn(m); meshes(TH, m, g, mats); return g; };
    /** a moving copy of one of your models, playing its animation */
    const clone = t => { const g = new TH.Group(); if (t.info.tpl) { const n = A.cloneModel(t.info.tpl), b = new TH.Group(); n.position.x -= t.info.c.x; n.position.y -= t.info.min.y; n.position.z -= t.info.c.z; b.add(n); b.rotation.y = t.turn; b.scale.setScalar(t.s); g.add(b); n.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.shared = true; } }); const an = t.info.tpl.animations || [], cl = an.find(a => /run|walk|drive|loop/i.test(a.name)) || an[0]; if (cl) { g.userData.mixer = new TH.AnimationMixer(n); g.userData.mixer.clipAction(cl).play(); } } else if (t.info.node) { const n = t.info.node.clone(true); n.position.set(t.info.origin.x - t.info.c.x, t.info.origin.y - t.info.min.y, t.info.origin.z - t.info.c.z).multiplyScalar(t.s); n.scale.multiplyScalar(t.s); n.traverse(o => { if (o.isMesh) o.userData.shared = true; }); g.add(n); } g.userData.size = [t.w, t.h, t.d]; return g; };
    // ---- cars
    const ends = e => e.ax === 'x' ? [e.A.x + e.A.hw, e.B.x - e.B.hw, e.A.z] : [e.A.z + e.A.hd, e.B.z - e.B.hd, e.A.x], pt = (e, dir, u, off) => e.ax === 'x' ? [u, ends(e)[2] + dir * off] : [ends(e)[2] - dir * off, u], good = P.edges.filter(e => { const q = ends(e); return q[1] - q[0] > 6; }), n = c.traffic === false ? 0 : Math.min(60, Math.round(good.length * clamp(c.cars === undefined || c.cars === '' ? 0.5 : +c.cars, 0, 1) * 0.55)), kinds = r.bag(Object.keys(CARS)), cols = r.bag(CARC), mixC2 = mine.car.length ? Math.max(0.35, clamp(c.mix === undefined ? 0.5 : +c.mix, 0, 1)) : 0, next = mine.car.length ? r.bag(mine.car) : null;
    const slots = r.shuffle(good); for (let i = 0; i < n && slots.length; i++) { const e = slots[i % slots.length], dir = i < slots.length ? (r.yes(0.5) ? 1 : -1) : -1, q = ends(e), t = next && r.yes(mixC2) ? next() : null, k = kinds(), g = t ? clone(t) : alone(m => car(m, r, k, k === 'taxi' ? null : cols())); group.add(g); L3.cars.push({ g, e, dir, u: r.n(q[0] + 2, q[1] - 2), v: 0, max: r.n(5.5, 8.5), len: g.userData.size[2], turn: null, wait: 0, x: 0, z: 0, yaw: 0 }); }
    const green = (nd, ax) => { const t = (L3.time + nd.off) % 16; return ax === 'x' ? (t < 6.5 ? 2 : t < 8 ? 1 : 0) : (t >= 8 && t < 14.5 ? 2 : t >= 14.5 ? 1 : 0); }; L3.green = green;
    const lane = e => e.w * 0.25;
    function choose(cr) { const nd = cr.dir > 0 ? cr.e.B : cr.e.A, opt = nd.e.filter(e => e !== cr.e && ends(e)[1] - ends(e)[0] > 6), e = opt.length ? r.pick(opt) : cr.e, dir = e.A === nd ? 1 : -1, from = pt(cr.e, cr.dir, cr.dir > 0 ? ends(cr.e)[1] : ends(cr.e)[0], lane(cr.e)), q = ends(e), to = pt(e, dir, dir > 0 ? q[0] : q[1], lane(e)); const straight = e.ax === cr.e.ax && dir === cr.dir, h = cr.e.ax === 'x', mid = straight ? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] : e === cr.e ? [from[0] + (h ? cr.dir * 3 : 0), from[1] + (h ? 0 : cr.dir * 3)] : h ? [to[0], from[1]] : [from[0], to[1]]; return { e, dir, nd, from, mid, to, s: 0, len: Math.max(2, (Math.hypot(mid[0] - from[0], mid[1] - from[1]) + Math.hypot(to[0] - mid[0], to[1] - mid[1])) * 0.9) }; }
    function moveCar(cr, dt, pl) {
      let want = cr.max; const fx = sin(cr.yaw), fz = cos(cr.yaw); if (cr.next === undefined) cr.next = choose(cr);
      if (pl) { const dx = pl.x - cr.x, dz = pl.z - cr.z, f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (f > 0 && f < cr.len / 2 + 7 && s < 1.7 && pl.y < 2.5) { want = f < cr.len / 2 + 2.4 ? 0 : (f - cr.len / 2 - 2) * 0.9; cr.wait += dt; if (cr.wait > 2.2) { cr.wait = -5; if (L3.horn) L3.horn(cr); } } else if (cr.wait > 0) cr.wait = 0; }
      for (const o of L3.cars) { if (o === cr) continue; const dx = o.x - cr.x, dz = o.z - cr.z, f = dx * fx + dz * fz; if (f <= 0 || f > 12) continue; const s = Math.abs(dx * fz - dz * fx); if (s > 1.5 || sin(o.yaw) * fx + cos(o.yaw) * fz < 0.2) continue; const gap = f - (cr.len + o.len) / 2; want = Math.min(want, gap < 1.4 ? 0 : (gap - 1) * 1.3); }
      if (!cr.turn) {
        const q = ends(cr.e), left = cr.dir > 0 ? q[1] - cr.u : cr.u - q[0], nd = cr.next.nd, stop = nd.e.length > 2 ? 4.4 : 0.2, room = left - stop - cr.len / 2; if (nd.e.length > 2 && room < 9 && room > -1.5) { const g = nd.light ? green(nd, cr.e.ax) : 2, free = !nd.busy || nd.busy === cr || (nd.light && nd.busy.e.ax === cr.e.ax); if (g < 2 || !free) want = Math.min(want, room < 0.4 ? 0 : room * 0.9); else if (room < 3) nd.busy = cr; }
        cr.v += clamp(want - cr.v, -14 * dt, 3.4 * dt); if (cr.v < 0.02) cr.v = 0; cr.u += cr.dir * cr.v * dt; if ((cr.dir > 0 ? q[1] - cr.u : cr.u - q[0]) <= 0) { cr.turn = cr.next; cr.turn.s = 0; }
        const p = pt(cr.e, cr.dir, cr.u, lane(cr.e)); cr.x = p[0]; cr.z = p[1]; cr.yaw = cr.e.ax === 'x' ? cr.dir * PI / 2 : cr.dir > 0 ? 0 : PI;
      } else {
        const t = cr.turn, sharp = t.e.ax !== cr.e.ax || t.e === cr.e; cr.v += clamp(Math.min(want, sharp ? 4 : 9) - cr.v, -14 * dt, 3.4 * dt); if (cr.v < 0.02) cr.v = 0; t.s += cr.v * dt; const k = clamp(t.s / t.len, 0, 1), a = (1 - k) * (1 - k), b = 2 * k * (1 - k), d = k * k; cr.x = t.from[0] * a + t.mid[0] * b + t.to[0] * d; cr.z = t.from[1] * a + t.mid[1] * b + t.to[1] * d; const vx = (1 - k) * (t.mid[0] - t.from[0]) + k * (t.to[0] - t.mid[0]), vz = (1 - k) * (t.mid[1] - t.from[1]) + k * (t.to[1] - t.mid[1]); if (vx || vz) cr.yaw = Math.atan2(vx, vz);
        if (k >= 1) { cr.e = t.e; cr.dir = t.dir; const q = ends(t.e); cr.u = t.dir > 0 ? q[0] : q[1]; if (t.nd.busy === cr) t.nd.busy = null; cr.turn = null; cr.next = choose(cr); }
      }
    }
    // ---- people: they stroll round the blocks
    const np = Math.min(150, Math.round(blocks.length * 5 * clamp(c.people === undefined || c.people === '' ? 0.5 : +c.people, 0, 1))), parts = [], G = (g, y, x, z) => { g.translate(x || 0, y, z || 0); return g; };
    const spec = [['leg', G(new TH.BoxGeometry(0.15, 0.62, 0.17), -0.31), -0.1], ['leg', G(new TH.BoxGeometry(0.15, 0.62, 0.17), -0.31), 0.1], ['body', G(new TH.CylinderGeometry(0.17, 0.25, 0.62, 8), 0.93)], ['arm', G(new TH.BoxGeometry(0.11, 0.5, 0.12), -0.25), -0.28], ['arm', G(new TH.BoxGeometry(0.11, 0.5, 0.12), -0.25), 0.28], ['head', G(new TH.SphereGeometry(0.21, 10, 8), 1.45)], ['hair', G(new TH.SphereGeometry(0.225, 10, 6, 0, TAU, 0, PI * 0.52), 1.48)], ['hat', G(new TH.CylinderGeometry(0.16, 0.19, 0.2, 9), 1.72)], ['bag', G(new TH.BoxGeometry(0.3, 0.38, 0.16), 0.98, 0, -0.27)]];
    const people = [], nextP = mine.person.length ? r.bag(mine.person) : null; for (let i = 0; i < np; i++) { const b = r.pick(blocks), t = nextP && r.yes(0.5) ? nextP() : null, w = b.w - 3.4, d = b.d - 3.4, per = 2 * (w + d), p = { b, w, d, per, s: r() * per, dir: r.yes(0.5) ? 1 : -1, v: r.n(0.7, 1.6), k: r.n(0.82, 1.12) * (r.yes(0.15) ? 0.68 : 1), ph: r() * 6, off: r.n(-0.25, 0.25), stop: 0 }; if (t) { p.g = clone(t); group.add(p.g); L3.walkers.push(p); } else { p.col = { leg: r.pick(['#3a4a6b', '#4a4252', '#6b5a4a', '#8a3f4f', '#3f6a5a', '#c9b89a']), body: r.pick(CARC), head: r.pick(SKIN), hair: r.pick(['#2b2320', '#6b4a2a', '#d9a05a', '#8a3a22', '#c9c3b8', '#ff8ac0', '#4a8ac0']), hat: r.pick(DOORS), bag: r.pick(DOORS) }; p.col.arm = p.col.body; p.hat = r.yes(0.28); p.bag = r.yes(0.25); people.push(p); } }
    if (people.length) for (const [k, g, x] of spec) { const im = new TH.InstancedMesh(g, new TH.MeshStandardMaterial({ roughness: 0.85 }), people.length); people.forEach((p, i) => im.setColorAt(i, new TH.Color(p.col[k]))); im.castShadow = true; im.frustumCulled = false; group.add(im); parts.push([k, im, x || 0]); }
    const M = new TH.Matrix4(), N = new TH.Matrix4(), E = new TH.Euler(), Q = new TH.Quaternion(), V1 = new TH.Vector3(), V2 = new TH.Vector3(), ZERO = new TH.Matrix4().makeScale(0, 0, 0);
    function walk(p, dt, pl) { let v = p.v; if (p.stop > 0) { p.stop -= dt; v = 0; } else if (r() < dt * 0.02) p.stop = r.n(1, 4); if (pl && (pl.x - p.x) ** 2 + (pl.z - p.z) ** 2 < 1.2) { v = 0; p.stop = Math.max(p.stop, 0.6); } p.now = v; p.s = (p.s + p.dir * v * dt + p.per) % p.per; let s = p.s, x, z, yaw; const { b, w, d } = p, o = p.off; if (s < w) { x = b.x0 + 1.7 + s; z = b.z0 + 1.7 + o; yaw = PI / 2; } else if ((s -= w) < d) { x = b.x1 - 1.7 - o; z = b.z0 + 1.7 + s; yaw = 0; } else if ((s -= d) < w) { x = b.x1 - 1.7 - s; z = b.z1 - 1.7 - o; yaw = -PI / 2; } else { s -= w; x = b.x0 + 1.7 + o; z = b.z1 - 1.7 - s; yaw = PI; } if (p.dir < 0) yaw += PI; p.x = x; p.z = z; p.ty = yaw; if (p.yaw === undefined) p.yaw = yaw; let dy = (yaw - p.yaw) % TAU; if (dy > PI) dy -= TAU; if (dy < -PI) dy += TAU; p.yaw += dy * Math.min(1, dt * 8); p.ph += v * dt * 6.5; }
    // ---- the big wheel, traffic lights, chimney smoke
    const wheels = city.wheels.map(w => { const g = new TH.Group(); g.position.fromArray(w.at); g.rotation.y = w.yaw; const n2 = 12, spin = alone(m => { m.ring(0, 0, 0.75, w.R, 0.14, 28, w.colors[0], { ink: 1 }); m.ring(0, 0, -0.75, w.R, 0.14, 28, w.colors[0], { ink: 1 }); for (let i = 0; i < n2; i++) { const a = i / n2 * TAU; m.at(0, 0, 0, 0, () => { m.box(0, 0, 0.75, 0.12, w.R, 0.1, '#fffaf0'); m.box(0, 0, -0.75, 0.12, w.R, 0.1, '#fffaf0'); m.ball(0, w.R, 0.8, 0.14, 0.14, 0.14, '#ffe08a', { buf: 'glow' }); }, [0, a]); } m.at(0, 0, -1.2, 0, () => m.cyl(0, 0, 0, 0.5, 0.5, 2.4, 10, '#ffd76a', { ink: 1, bottom: 1 }), [PI / 2, 0]); }), cabs = []; g.add(spin); for (let i = 0; i < n2; i++) { const cb = alone(m => { m.box(0, -1.7, 0, 1.5, 0.75, 1.2, w.colors[i % 13], { ink: 0.035, bottom: 1 }); for (const q of [-0.65, 0.65]) m.box(q, -0.95, 0, 0.07, 0.8, 0.07, '#fffaf0'); m.box(0, -0.25, 0, 1.7, 0.25, 1.4, w.colors[(i + 3) % 13], { ink: 0.03, bottom: 1, tx: 0.7 }); }); g.add(cb); cabs.push(cb); } group.add(g); return { spin, cabs, R: w.R, a: 0 }; });
    let bulbs = null; if (lights.length) { bulbs = new TH.InstancedMesh(new TH.SphereGeometry(0.12, 8, 6), new TH.MeshBasicMaterial(), lights.length * 3); lights.forEach((l, i) => l.at.forEach((p, j) => bulbs.setMatrixAt(i * 3 + j, M.makeTranslation(p[0], p[1], p[2])))); bulbs.frustumCulled = false; group.add(bulbs); }
    const ON = ['#4dff7a', '#ffd23f', '#ff4a4a'].map(x => new TH.Color(x)), OFF = ['#1f4a2c', '#5a4a1a', '#5a1f1f'].map(x => new TH.Color(x)); let lit = 0;
    L3.tick = (dt, pl) => {
      L3.time += dt; for (const cr of L3.cars) { moveCar(cr, dt, pl); cr.g.position.set(cr.x, 0.01, cr.z); cr.g.rotation.y = cr.yaw; if (cr.g.userData.mixer) cr.g.userData.mixer.update(dt * clamp(cr.v / 5, 0, 1.6)); }
      for (const p of L3.walkers) { walk(p, dt, pl); p.g.position.set(p.x, 0.15, p.z); p.g.rotation.y = p.yaw; if (p.g.userData.mixer) p.g.userData.mixer.update(p.now ? dt : 0); else p.g.position.y += Math.abs(sin(p.ph)) * 0.05; }
      people.forEach((p, i) => { walk(p, dt, pl); const sw = p.now ? sin(p.ph) * 0.55 : 0; M.compose(V1.set(p.x, 0.15 + Math.abs(cos(p.ph)) * (p.now ? 0.04 : 0), p.z), Q.setFromEuler(E.set(0, p.yaw, 0)), V2.setScalar(p.k)); for (const [k, im, x] of parts) { if ((k === 'hat' && !p.hat) || (k === 'bag' && !p.bag)) { im.setMatrixAt(i, ZERO); continue; } if (k === 'leg' || k === 'arm') { N.makeRotationX(sw * (x > 0 ? 1 : -1) * (k === 'arm' ? -1 : 1)).setPosition(x, k === 'leg' ? 0.64 : 1.2, 0); im.setMatrixAt(i, N.premultiply(M)); } else im.setMatrixAt(i, M); } }); for (const q of parts) q[1].instanceMatrix.needsUpdate = true;
      for (const w of wheels) { w.a += dt * 0.12; w.spin.rotation.z = w.a; w.cabs.forEach((cb, i) => { const a = w.a + i / w.cabs.length * TAU; cb.position.set(-sin(a) * w.R, cos(a) * w.R, 0); }); }
      if (bulbs && (lit -= dt) <= 0) { lit = 0.25; lights.forEach((l, i) => { const g = green(l.n, l.ax); [2, 1, 0].forEach((st, j) => bulbs.setColorAt(i * 3 + j, g === st ? ON[j] : OFF[j])); }); bulbs.instanceColor.needsUpdate = true; }
    };
    L3.tick(0.0001, null); return L3;
  }

  /* =====================================================================
   * 10. THE PART
   * ===================================================================== */
  const ITEM_FIELDS = [
    { k: 'name', label: 'Name', type: 'text' }, { k: 'kind', label: 'What is it?', type: 'select', options: () => Object.entries(KINDS) },
    { k: 'what', label: 'Made from', type: 'select', options: () => [['model', 'A 3D model'], ['object', 'An object or prefab (by name)']] },
    { k: 'model', label: 'Model', type: 'select', options: () => [['', 'Pick a model…']].concat((((typeof window !== 'undefined' && window.FizzStudio && window.FizzStudio.S.project) || {}).assets || []).filter(a => a.type === 'model').map(a => [a.id, a.name])), when: r => r.what !== 'object' },
    { k: 'object', label: 'Object / prefab name', type: 'object', prefabs: true, when: r => r.what === 'object' },
    { k: 'often', label: 'How often (0-10)', type: 'number', step: 1, min: 0, max: 10 }, { k: 'max', label: 'At most (0 = no limit)', type: 'number', step: 1, min: 0 },
    { k: 'size', label: 'Size', type: 'number', step: 0.1, min: 0.01 }, { k: 'turn', label: 'Turn (°), if the front is wrong', type: 'number', step: 90 }, { k: 'vary', label: 'Change size and colour (0-0.6)', type: 'number', step: 0.05, min: 0 }
  ];
  C19.newItem = o => Object.assign({ name: '', kind: 'building', what: 'model', model: '', object: '', often: 5, max: 0, size: 1, turn: 0, vary: 0.08 }, o || {});
  K.def('CityGen', {
    label: 'City generator', cat: 'World', icon: '🏙', color: '#ff8a5a',
    desc: 'A whole city from a SEED. Every building is designed from scratch and no two are the same. Add your own models (buildings, shops, trees, cars, street props, landmarks…) and they get mixed in. Cars stop at lights and for you, and people walk about.',
    defaults: { seed: 'fizz city', style: 'any', size: 220, density: 0.6, tall: 0.45, wonky: 0.25, places: 0.28, clutter: 0.6, mix: 0.5, ink: true, traffic: true, cars: 0.5, people: 0.5, parked: true, collide: true, centre: true, names: '', noPlaces: '', items: [] },
    fields: [
      { k: 'seed', label: 'Seed', type: 'text', hint: 'Any word or number. The same seed always makes the same city.' },
      { k: '_dice', label: 'New city', type: 'button', text: '🎲 Make a different city', action: (o, c) => C19.ui && C19.ui.dice(o, c) }, { k: '_open', label: 'Your things', type: 'button', text: '🧩 Add my models…', action: (o, c) => C19.ui && C19.ui.open(o, c) },
      { k: 'style', label: 'Style', type: 'select', options: () => Object.entries(C19.STYLES) }, { k: 'size', label: 'City size (m)', type: 'number', step: 20, min: 90, max: 700 },
      { k: 'density', label: 'Small blocks (0-1)', type: 'number', step: 0.1, min: 0, max: 1 }, { k: 'tall', label: 'Tall buildings (0-1)', type: 'number', step: 0.05, min: 0, max: 1 }, { k: 'wonky', label: 'Wonky (0-1)', type: 'number', step: 0.05, min: 0, max: 1 },
      { k: 'places', label: 'Special places (0-1)', type: 'number', step: 0.05, min: 0, max: 0.9, hint: 'Parks, markets, the funfair, building sites…' }, { k: 'clutter', label: 'Things on the pavement (0-1)', type: 'number', step: 0.1, min: 0, max: 1 },
      { k: 'mix', label: 'How much is yours (0-1)', type: 'number', step: 0.1, min: 0, max: 1, hint: '0 = only Fizz buildings, 1 = yours wherever they fit' }, { k: 'items', label: 'Your things', type: 'list', itemFields: ITEM_FIELDS, addLabel: 'thing', add: () => C19.newItem() },
      { k: 'ink', label: 'Cartoon outlines', type: 'bool' }, { k: 'traffic', label: 'Traffic', type: 'bool', text: 'Cars drive around' }, { k: 'cars', label: 'How many cars (0-1)', type: 'number', step: 0.1, min: 0, max: 1, when: c => c.traffic !== false }, { k: 'people', label: 'How many people (0-1)', type: 'number', step: 0.1, min: 0, max: 1 }, { k: 'parked', label: 'Parked cars', type: 'bool' },
      { k: 'collide', label: 'Solid', type: 'bool', text: 'You can\'t walk through things' }, { k: 'centre', label: 'Player starts in town', type: 'bool' },
      { k: 'names', label: 'Your shop names (one per line)', type: 'textarea' }, { k: 'noPlaces', label: 'Places to leave out (like: Church, Stadium)', type: 'text' }
    ],
    init(rt, o, c, st) { C19.start(rt, o, c, st); },
    update(rt, o, c, st, dt) {
      const q = st.city; if (!q) return; const p = rt.player && !rt.player.destroyed ? rt.posOf(rt.player) : null, pl = p ? { x: p.x - st.at.x, y: p.y - st.at.y, z: p.z - st.at.z } : null; q.live.tick(Math.min(dt, 0.05), pl);
      for (const cr of q.live.cars) if (cr.body) { const b = cr.body, x = cr.x + st.at.x, z = cr.z + st.at.z; b.position.set(x, st.at.y + cr.h / 2 + 0.05, z); b.quaternion.setFromEuler(0, cr.yaw, 0); b.velocity.set(sin(cr.yaw) * cr.v, 0, cos(cr.yaw) * cr.v); b.aabbNeedsUpdate = true; }
      if (st.pool && p && (st.pt = (st.pt || 0) - dt) <= 0) { st.pt = 0.3; const near = q.city.lamps.map(l => [(l[0] - pl.x) ** 2 + (l[2] - pl.z) ** 2, l]).sort((a, b) => a[0] - b[0]); st.pool.forEach((l, i) => { const n = near[i]; l.visible = !!n && n[0] < 1600; if (n) l.position.set(n[1][0], n[1][1] - 0.2, n[1][2]); }); }
    },
    dispose(rt, o, c, st) { C19.stop(rt, st); }
  });
  C19.load = c => Promise.all((c.items || []).filter(i => i && i.what !== 'object' && i.model).map(i => Fizz.Assets.loadModel(i.model).catch(() => null)));
  C19.isNight = s => !!s && (s.sky === 'night' || s.sky === 'space' || (s.sky === 'color' && rgb(s.skyColor || '#8fd3ff').reduce((a, b) => a + b, 0) < 0.35));
  C19.stop = function (rt, st) { st.gen = (st.gen || 0) + 1; for (const b of st.bodies || []) try { rt.world.removeBody(b); } catch (e) { /* */ } for (const o of st.spawned || []) try { if (!o.destroyed) rt.destroyObj(o); } catch (e) { /* */ } st.bodies = []; st.spawned = []; C19.dispose(st.city); st.city = null; st.pool = null; };
  C19.start = function (rt, o, c, st) {
    C19.stop(rt, st); const gen = st.gen, need = (c.items || []).some(i => i && i.what !== 'object' && i.model && !Fizz.Assets.modelSync(i.model)), go = () => {
      if (st.gen !== gen || !rt.scene) return; const TH = T(), C = rt.CANNON, op = rt.posOf(o), at = st.at = { x: op.x, y: op.y + 0.02, z: op.z }, night = C19.isNight(rt.settings);
      const q = st.city = C19.make(c, { night, nodeOf: name => { const f = rt.findAll(name)[0]; return f && f.node; } }); q.group.position.set(at.x, at.y, at.z); rt.scene.add(q.group); if (o.node.userData.mesh) o.node.userData.mesh.visible = false;
      if (c.collide !== false && C) {
        const box = (list, x, y, z) => { const b = new C.Body({ mass: 0 }); b.position.set(x, y, z); for (const s of list) { const e = new C.Quaternion(); e.setFromEuler(0, s[6], 0); b.addShape(new C.Box(new C.Vec3(Math.max(0.02, s[3]), Math.max(0.02, s[4]), Math.max(0.02, s[5]))), new C.Vec3(at.x + s[0] - x, at.y + s[1] - y, at.z + s[2] - z), e); } b.rto = o; rt.world.addBody(b); st.bodies.push(b); };
        for (const list of q.solids) { const cells = new Map(); for (const s of list) { if (s[3] > 20 || s[5] > 20) { box([s], at.x + s[0], at.y + s[1], at.z + s[2]); continue; } const k = Math.floor(s[0] / 9) + ',' + Math.floor(s[2] / 9); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } for (const l of cells.values()) box(l, at.x + l[0][0], at.y + l[0][1], at.z + l[0][2]); }
        for (const cr of q.live.cars) { const s = cr.g.userData.size; cr.h = s[1]; const b = new C.Body({ mass: 0, type: C.Body.KINEMATIC }); b.addShape(new C.Box(new C.Vec3(s[0] / 2, s[1] / 2, s[2] / 2))); b.rto = o; rt.world.addBody(b); st.bodies.push(b); cr.body = b; }
      }
      q.live.horn = cr => { if (!rt.player || rt.player.destroyed) return; const p = rt.posOf(rt.player); if (Math.hypot(p.x - at.x - cr.x, p.z - at.z - cr.z) < 14) try { Fizz.Audio.play('buzz', 0.35); } catch (e) { /* */ } };
      for (const p of q.objs.slice(0, 400)) try { const i = p.info, s = p.s, y = at.y + p.y + (i.origin.y - i.min.y) * s, n = rt.spawn(p.name, new L.Vec(at.x + p.x, y, at.z + p.z)); if (n) { st.spawned.push(n); n.node.rotation.y += p.yaw; if (s !== 1) n.node.scale.multiplyScalar(s); if (rt.syncBodyRotation) rt.syncBodyRotation(n); } } catch (e) { rt.log && rt.log('City generator: couldn\'t place "' + p.name + '": ' + (e.message || e), 'warn'); break; }
      if (night) { st.pool = []; for (let i = 0; i < 6; i++) { const l = new TH.PointLight('#ffd890', 34, 15, 1.8); q.group.add(l); st.pool.push(l); } }
      if (c.centre !== false && rt.player && !rt.player.destroyed) { const b = q.blocks.slice().sort((a, b2) => a.r - b2.r)[0]; if (b) { rt.setWorldPos(rt.player, new L.Vec(at.x + b.x1 - 1.7, at.y + 1.3, at.z + b.z1 - 1.7)); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); if (rt.player.ctrl) rt.player.ctrl.yaw = PI * 0.25; } }
      rt.vm.broadcast('city ready');
    };
    if (need) C19.load(c).then(go).catch(e => console.error(e)); else go();
  };
  K.command((rt, def) => {
    const ent = n => { const e = rt.kit.entries.find(q => q.c.type === 'CityGen'); if (!e) throw new L.FizzError('There is no City generator in this scene.', n || 0, 0, 'Add one: Tools › City generator'); return e; }, V = (e, x, y, z) => new L.Vec(e.st.at.x + x, e.st.at.y + y, e.st.at.z + z);
    def('makeCity,newCity', (ctx, t, a, n) => { const e = ent(n); if (a[0] !== undefined) e.c = Object.assign(e.c, { seed: L.toText(a[0]) }); C19.start(rt, e.o, e.c, e.st); }, { global: true });
    def('cityPlace', (ctx, t, a, n) => { const e = ent(n), w = String(L.toText(a[0] || '')).toLowerCase(), l = ((e.st.city || {}).stats || { places: [] }).places, p = l.find(q => q.name.toLowerCase() === w) || l.find(q => q.name.toLowerCase().includes(w)); return p ? V(e, p.x, p.y, p.z) : null; }, { global: true });
    def('cityPlaces', (ctx, t, a, n) => { const e = ent(n); return e.st.city ? e.st.city.stats.places.map(p => p.name) : []; }, { global: true });
    def('randomPavement,randomStreet', (ctx, t, a, n) => { const e = ent(n), q = e.st.city; if (!q) return null; const b = q.blocks[Math.floor(Math.random() * q.blocks.length)], s = Math.random() < 0.5; return V(e, s ? lerp(b.x0 + 2, b.x1 - 2, Math.random()) : Math.random() < 0.5 ? b.x0 + 1.7 : b.x1 - 1.7, 0.15, s ? (Math.random() < 0.5 ? b.z0 + 1.7 : b.z1 - 1.7) : lerp(b.z0 + 2, b.z1 - 2, Math.random())); }, { global: true });
  });
}

/* docs (separate so it runs after the docs module is ready) */
(function (root) {
  'use strict';
  const F = root.Fizz; if (!F || !F.Docs || !F.Docs.addCategory || F.__k19docs) return; F.__k19docs = true;
  const Cm = (name, syntax, desc, example) => ({ name, syntax, desc, example, kind: 'command' });
  try {
    F.Docs.addCategory({ id: 'k19city', title: '🏙 City generator', blurb: 'For the City generator part (Tools › City generator). It sends the message "city ready" when the city is built.', items: [
      Cm('makeCity', 'makeCity "banana town"', 'Builds a new city from a seed. The same seed always makes the same city.', 'when key pressed "n"\n    makeCity random(1, 99999)\nend'),
      Cm('cityPlace', 'cityPlace("Park")', 'Where a special place is (nothing if this city has none). Places: Park, Plaza, Playground, Basketball court, Fuel station, Building site, Car park, Market, Church, School, Funfair, Stadium, Fire station, City farm, and your own landmarks by name.', 'when message "city ready"\n    p = cityPlace("Funfair")\n    if p != nothing\n        Player.goTo p.x, p.y + 2, p.z\n    end\nend'),
      Cm('cityPlaces', 'cityPlaces()', 'A list of the special places in this city.', 'when message "city ready"\n    print cityPlaces()\nend'),
      Cm('randomPavement', 'randomPavement()', 'A random spot on a pavement: good for coins, enemies and missions.', 'when message "city ready"\n    repeat 20\n        spawn "Coin", randomPavement()\n    end\nend')
    ] });
  } catch (e) { /* docs are optional */ }
})(typeof window !== 'undefined' ? window : globalThis);
