// Makes the ready-made Pulse Dash levels.
//
// It PLAYS FIRST and BUILDS SECOND: a player jumps / flies a route to a beat (clicking real orbs, pads and portals on the way),
// then obstacles are built around that route in lots of different styles. Every part is then checked:
//   1) the route still works  2) every click and let-go still works a bit early or a bit late  3) no orb on the route is a trap
//
// Run: node tools/pulse-levels.js > /tmp/levels.json          (all levels)
//      node tools/pulse-levels.js "Level name" > /tmp/one.json (one level)
//      node tools/pulse-levels.js --write [names]              (straight into js/fizz-kit18.js)
const fs = require('fs'), path_ = require('path');
const Fizz = { Kit: { def() {} } }; globalThis.Fizz = Fizz; require('../js/fizz-kit18.js'); const PD = Fizz.Kit18;
const DT = 1 / 240;
let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), rn = (a, b) => a + rnd() * (b - a), yes = p => rnd() < p, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const weighted = o => { const e = Object.entries(o).filter(q => q[1] > 0); let k = rnd() * e.reduce((a, q) => a + q[1], 0); for (const q of e) { k -= q[1]; if (k <= 0) return q[0]; } return e[e.length - 1][0]; };
const EVERY = [0, 18, 16, 14, 12, 11, 10];           // how long one "moment" is, in 1/240 s: easier = longer = more forgiving
const CLEAR = [0, 2.1, 1.75, 1.45, 1.2, 1.05, 0.95]; // empty space kept around the route in flying modes
const FALL = 0.8; // seconds you get after falling down (cube and robot), before you have to press again
const FLIP = [0, 0.5, 0.42, 0.38, 0.34, 0.3, 0.28]; // ... after a blue orb or blue pad: you picked that flip yourself, so no long wait
const flipped = (p, t) => p.hit && (p.hit.k === 'ob' || p.hit.k === 'pb') && t - p.hit.t < 1;
const LOOK = [0, 0.55, 0.5, 0.45, 0.4, 0.36, 0.34];  // ... after swapping sides (ball, spider)
const LOOK2 = [0, 0.38, 0.33, 0.28, 0.24, 0.2, 0.18]; // ... and after a normal little hop
const TALL = 7;

/** adds an object to a built level */
function put(G, k, x, y, r, a) {
  x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const id = k + x + ',' + y; if (G.have.has(id)) return null; if ('B^swq'.includes(k)) for (const z of 'B^swq') if (z !== k && G.have.has(z + x + ',' + y)) return null; G.have.add(id);
  const o = PD.build({ objs: [{ k, x, y, r: r || 0, a: a || 0 }] }).objs[0]; o.id = G.id++; G.lvl.objs.push(o); o.cells = []; const sl = PD.KINDS[k].slope; if (sl) for (let i = 0; i < sl[0]; i++) for (let j = 0; j < sl[1]; j++) { const c = 'B' + (x + i) + ',' + (y + j); if (!G.have.has(c)) { G.have.add(c); o.cells.push(c); } }
  const x0 = Math.floor((o.box ? o.box[0] : o.x - 1) / 4), x1 = Math.floor((o.box ? o.box[2] : o.x + 2) / 4); for (let b = x0; b <= x1; b++) { if (!G.lvl.cols.has(b)) G.lvl.cols.set(b, []); G.lvl.cols.get(b).push(o); } return o;
}
function undo(G, n) { while (G.lvl.objs.length > n) { const o = G.lvl.objs.pop(); G.have.delete(o.k + o.x + ',' + o.y); for (const c of o.cells) G.have.delete(c); for (const l of G.lvl.cols.values()) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } } }

/* ---------------------------------------------------------------- playing a route */
class Dead extends Error {}
/** plays n moments with the button held or not, and remembers where you were */
function adv(R, hold, n) {
  const G = R.G;
  for (let q = 0; q < (n || 1); q++) {
    const press = hold && !R.S.hold;
    for (let i = 0; i < G.every; i++) {
      const p = R.S.ps[0], s = PD.size(p);
      if (R.plat) ground(R, p, s);
      if (R.roof) for (let c = Math.floor(p.x + 1); c <= p.x + 14; c++) put(G, 'B', c, R.roof);
      PD.step(R.S, G.lvl, { hold: !!hold, press: press && i === 0 }); if (R.S.dead) throw new Dead(R.S.dead + ' ' + p.mode);
      if (i % 3 === 0) for (const w of R.S.ps) R.trace.push([w.x, w.y, PD.size(w), w.flip, w.grounded]);
    }
    R.S.hold = !!hold; R.path.push(hold ? 1 : 0); if (R.path.length > 900) throw new Dead('long');
  }
}
/** keeps a platform under you (or over you, when gravity is upside down) while you stand on it */
function ground(R, p, s) { const f = p.flip, h = R.plat.h, y = f ? h : h - 1, near = f ? p.y + s + p.vy * DT * 3 >= h - 0.02 : p.y + p.vy * DT * 3 <= h + 0.02; if (R.plat.on || near) { R.plat.on = true; for (let c = Math.floor(p.x); c <= Math.floor(p.x + s + 0.25); c++) if (put(R.G, 'B', c, y)) R.plats.push([c, y, f]); } }
const pl = R => R.S.ps[0];
const fallSpeed = p => p.flip ? p.vy : -p.vy; // more than 0 = falling
function untilDown(R, max) { let n = 0; while (!pl(R).grounded) { adv(R, 0); if (++n > (max || 90)) throw new Dead('no landing'); } }
const beat = (G, b) => Math.max(1, Math.round(b * 0.2 * 240 / G.every));
function orbHere(R, k, r, a) { const p = pl(R), s = PD.size(p), sp = PD.SPEEDS[p.speed]; const o = put(R.G, k, p.x + s / 2 - 0.5 + sp * 0.03, p.y + s / 2 - 0.5 + p.vy * 0.02, r, a); if (!o) throw new Dead('orb'); o.made = 1; return o; }
function tallPortal(R, k) { const p = pl(R); R.G.portals++; put(R.G, k, Math.ceil(p.x + PD.size(p)) + 1, 1, 0, TALL); }

/** a hill or a ramp on the surface you are rolling / running on */
function hill(R, d, ramp) {
  const p = pl(R), s = PD.size(p), f = p.flip, base = f ? Math.round(p.y + s) : Math.round(p.y), G = R.G, k = pick(d > 3 ? ['/', '/', '/g', '/s'] : ['/', '/g']), [w, h] = PD.KINDS[k].slope, n = k === '/s' ? 1 : ri(1, d > 2 ? 3 : 2), x = Math.ceil(p.x + s) + 1, Y = (y, hh) => f ? base - y - hh : base + y;
  const col = (c, hh) => { for (let j = 0; j < hh; j++) if (put(G, 'B', c, Y(j, 1))) R.plats.push([c, Y(j, 1), 1]); };
  for (let i = 0; i < n; i++) { for (let q = 0; q < w; q++) col(x + i * w + q, i * h); if (!put(G, k, x + i * w, Y(i * h, h), f ? 3 : 0)) throw new Dead('hill'); }
  R.plat = null; let end = x + n * w; if (!ramp) { const flat = ri(0, 5), k2 = pick(d > 3 ? ['/', '/g', '/s'] : ['/', '/g']), [w2, h2] = PD.KINDS[k2].slope; for (let c = 0; c < flat; c++) col(end + c, n * h); end += flat; if ((n * h) % h2) { throw new Dead('uneven'); } const m2 = n * h / h2; for (let i = 0; i < m2; i++) { for (let q = 0; q < w2; q++) col(end + i * w2 + q, (m2 - 1 - i) * h2); if (!put(G, k2, end + i * w2, Y((m2 - 1 - i) * h2, h2), f ? 2 : 1)) throw new Dead('hill'); } end += m2 * w2; }
  let q = 0; while (pl(R).x < end - (ramp ? 0.2 : -0.2)) { adv(R, 0); if (++q > 80) throw new Dead('hill'); }
}

/* ---------------------------------------------------------------- cube and robot: jump to the beat */
const jumpHold = (R, big) => pl(R).mode === 'robot' ? (big ? beat(R.G, 1.3) : ri(1, beat(R.G, 1.2))) : 1;
function standing(R) { return pl(R).grounded; }
/** what happens in the air after a jump, pad or orb */
function air(R, d, ev, depth) {
  const G = R.G, robot = pl(R).mode === 'robot', wait = v => { let n = 0; while (fallSpeed(pl(R)) < v && !pl(R).grounded) { adv(R, 0); if (++n > 80) throw new Dead('float'); } };
  const w = {}; for (const k of Object.keys(ev)) if (k[0] === 'o') w[k] = ev[k]; if (depth > (d > 3 ? 3 : 2)) for (const k in w) delete w[k];
  w.land = ev.land === undefined ? 5 : ev.land; w.plat = pl(R).flip ? 0 : ev.plat === undefined ? 4 : ev.plat;
  if (!R.roof) { delete w.ob; delete w.og; delete w.os; delete w.oD; }
  const k = weighted(w);
  if (k === 'land') { R.plat = null; untilDown(R); return; }
  if (k === 'plat') {
    wait(2); const y = pl(R).y, top = Math.floor(y - 0.35); if (top < 1 || top > 9) { R.plat = null; untilDown(R); return; }
    R.plat = { h: clamp(top - (yes(0.5) ? 1 : 0), 1, 9), on: false }; untilDown(R); if (pl(R).y < R.plat.h - 0.1) throw new Dead('missed'); return;
  }
  R.plat = null; wait(pick(k === 'ob' ? [-9, -6, -3, 0] : [-3, 0, 3, 6])); if (pl(R).grounded) return;
  if (k === 'ot') { const up = pick([2, 3]); orbHere(R, 'ot', 0, up); adv(R, 1); adv(R, 0); const h = Math.floor(pl(R).y - 0.1); if (h >= 1 && !pl(R).flip) R.plat = { h, on: false }; untilDown(R); return; }
  if (k === 'od' || k === 'oD') { orbHere(R, k, d > 3 && !R.roof && pl(R).y < 5 ? pick([0, 0, 1]) : 0); const y0 = pl(R).y; adv(R, 1, beat(G, ri(2, 4))); if (Math.abs(pl(R).y - y0) > 6) throw new Dead('far'); adv(R, 0); return air(R, d, Object.assign({}, ev, { od: 0, oD: 0 }), depth + 1); }
  // green swoops away from the new "down" first: be high enough to show the whole curve
  const room = () => { const p = pl(R); return p.flip ? R.roof - p.y - PD.size(p) : p.y; };
  if (k === 'og' && room() < 2.6 && depth < 2) { orbHere(R, 'oy'); adv(R, 1); adv(R, 0); wait(pick([-3, 0, 3])); if (pl(R).grounded) throw new Dead('low'); }
  orbHere(R, k); adv(R, 1, robot ? 1 : 1); adv(R, 0);
  if (k === 'og') { let q = 0; while (fallSpeed(pl(R)) < 0) { const p = pl(R); if ((p.flip ? p.y : R.roof - p.y - PD.size(p)) < 0.15) throw new Dead('green too low'); adv(R, 0); if (++q > 40) throw new Dead('float'); } }
  if (k === 'ok' || k === 'os') { untilDown(R); return; }
  if (k === 'ob') { // blue orb chains: the next one is right there, while you are still in the air
    const most = d < 2 ? 0 : d < 4 ? ri(1, 2) : ri(1, 4), t = Math.max(3, Math.round(rn(0.18, 0.25) * 240 / G.every));
    for (let i = 0; i < most; i++) { adv(R, 0, t - 2); const p = pl(R), y = p.y, s = PD.size(p); if (p.grounded || y < 0.4 || y + s > R.roof - 0.4) break; orbHere(R, 'ob'); R.chain = 1; adv(R, 1); adv(R, 0); }
    untilDown(R); return;
  }
  if (k === 'og') { untilDown(R); return; }
  air(R, d, ev, depth + 1);
}
function hopRoute(R, d, ev, moves, first) {
  const G = R.G; let n = 0; adv(R, 0, Math.max(beat(G, first ? 3 : 1), Math.ceil((R.fresh ? FALL : LOOK[d]) * 240 / G.every)));
  const look = () => { let i = R.trace.length - 1; const y = R.trace[i][1]; let far = 0; while (i > 0 && R.trace[i][4]) i--; while (i > 0 && !R.trace[i][4]) { far = Math.max(far, Math.abs(R.trace[i][1] - y)); i--; } const z = pl(R).zip; if (z && z !== R.zip) far = 9; R.zip = z; return Math.ceil((far > 2.4 ? flipped(pl(R), R.S.t) ? FLIP[d] : FALL : LOOK2[d]) * 240 / G.every) + 1; };
  const gap = () => { const t = flipped(pl(R), R.S.t) ? 0.5 : pick(d > 3 ? [0.5, 1, 1, 1.5, 2] : d > 1 ? [1, 1.5, 2, 3] : [1.5, 2, 2, 2.5, 3]); const w = look(); if (w * G.every / 240 > 1.2 && ev.hill && !R.plat && yes(0.5)) { const n0 = R.path.length; adv(R, 0, 2); hill(R, d, false); if (!standing(R)) untilDown(R); adv(R, 0, Math.max(beat(G, t), w - (R.path.length - n0), look())); } else adv(R, 0, Math.max(beat(G, t), w)); };
  while (n++ < moves) {
    if (!standing(R)) { R.plat = null; untilDown(R); }
    if (ev.hill && !R.plat && yes(ev.hill / (ev.hill + 7))) { const ramp = yes(0.4); hill(R, d, ramp); if (ramp) air(R, d, ev, 0); else if (!standing(R)) untilDown(R); if (pl(R).x - R.x0 > R.max) break; if (n < moves) gap(); continue; }
    const pads = {}; for (const k of Object.keys(ev)) if (k[0] === 'p' && k !== 'plat') pads[k] = ev[k]; if (!R.roof) { delete pads.pb; delete pads.ps; }
    const total = Object.values(pads).reduce((a, b) => a + b, 0);
    if (total && yes(total / (total + 5)) || (ev.jump === 0 && total)) {
      const k = weighted(pads), p = pl(R), s = PD.size(p), x = Math.ceil(p.x + s) + 0.5, y = p.flip ? Math.round(p.y + s) - 1 : Math.round(p.y); put(G, k, x, y, p.flip ? 2 : 0); const was = R.plat; let q = 0; while (!pl(R).hit || pl(R).hit.k !== k || R.S.t - pl(R).hit.t > 0.1) { adv(R, 0); if (++q > 12) throw new Dead('pad'); } R.plat = null; if (k === 'pb' || k === 'ps') untilDown(R); else air(R, d, ev, 0); void was;
    } else { adv(R, 1, jumpHold(R)); R.plat = null; adv(R, 0); air(R, d, ev, 0); }
    if (pl(R).x - R.x0 > R.max) break; if (n < moves) gap();
  }
  if (pl(R).flip) { tallPortal(R, 'gN'); adv(R, 0, 2); let q = 0; while (pl(R).flip) { adv(R, 0); if (++q > 20) throw new Dead('gN'); } }
  R.plat = null; let q = 0; while (!(pl(R).grounded && pl(R).y < 0.01)) { adv(R, 0); if (++q > 90) throw new Dead('no floor'); } R.roof = 0; adv(R, 0, 2);
}

/* ---------------------------------------------------------------- ball and spider: swap sides to the beat */
function swapRoute(R, d, ev, len, first) {
  const G = R.G, wait = Math.ceil((pl(R).mode === 'spider' ? LOOK[d] : LOOK[d] * 0.8) * 240 / G.every); adv(R, 0, Math.max(wait, beat(G, first ? 3 : 1))); let flips = 0, guard = 0;
  while (pl(R).x - R.x0 < len) {
    if (++guard > 40) throw new Dead('guard'); if (!standing(R)) { R.plat = null; untilDown(R); }
    adv(R, 0, Math.max(wait, beat(G, pick(d > 3 ? [0.5, 1, 1, 1.5, 2, 2.5] : [1.5, 2, 2.5, 3, 4]))));
    const p = pl(R), H = p.ceil, spider = p.mode === 'spider', w = { swap: 6, mid: d > 1 ? 4 : 0, orb: spider ? 0 : (ev.orbs || 0), pad: ev.pads || 0, grav: ev.grav || 0, hill: R.plat ? 0 : ev.hill || 0 }, k = weighted(w); flips++;
    if (k === 'hill') { const ramp = !spider && yes(0.3); hill(R, d, ramp); untilDown(R); continue; }
    if (k === 'pad') { const s = PD.size(p), kk = pick(spider ? ['ps', 'pb', 'pp'] : ['pb', 'pp', 'py', 'ps']); put(G, kk, Math.ceil(p.x + s) + 0.5, p.flip ? Math.round(p.y + s) - 1 : Math.round(p.y), p.flip ? 2 : 0); adv(R, 0, 3); R.plat = null; untilDown(R); continue; }
    if (k === 'grav') { tallPortal(R, p.flip ? 'gN' : 'gF'); const f = p.flip; let q = 0; while (pl(R).flip === f) { adv(R, 0); if (++q > 20) throw new Dead('grav'); } R.plat = null; untilDown(R); continue; }
    const from = R.plat; R.plat = null; let mid = 0;
    if (k === 'mid') { const up = !p.flip, y = p.y, s = PD.size(p), room = up ? H - y - s : y; if (room > 4) { mid = up ? Math.round(y + s + rn(1.6, room - 1.6)) : Math.round(y - rn(1.6, room - 1.6)); } }
    void from;
    if (mid) R.plat = { h: mid, on: false };
    if (spider && mid) { const y = p.flip ? mid - 1 : mid; for (let c = Math.floor(p.x); c <= Math.floor(p.x + 2); c++) if (put(G, 'B', c, y)) R.plats.push([c, y, !p.flip]); R.plat.on = true; }
    adv(R, 1); adv(R, 0);
    if (k === 'orb' && !pl(R).grounded) { adv(R, 0, 1); if (!pl(R).grounded) { orbHere(R, pick(['ob', 'oy', 'op', 'og'])); adv(R, 1); adv(R, 0); } }
    untilDown(R);
  }
  if (pl(R).flip && pl(R).mode !== 'ball' && pl(R).mode !== 'spider') throw new Dead('flip'); R.plat = null; untilDown(R); adv(R, 0, 2);
}

/* ---------------------------------------------------------------- rocket, saucer, wave, swing: fly from height to height */
function flyRoute(R, d, ev, len, first, straight) {
  const G = R.G, H = pl(R).ceil || 10, s0 = PD.size(pl(R)), lo = 1.3, hi = H - s0 - 1.3; let target = clamp(pl(R).y, lo, hi), next = 0, hold = false, rest = 0, special = pl(R).x + rn(4, 9), t = 0;
  if (first) target = 4.5;
  while (pl(R).x - R.x0 < len) {
    const p = pl(R); t++;
    if (t > next) { const big = d > 3 ? rn(2.2, 5.5) : d > 1 ? rn(1.8, 4) : rn(1.2, 3), up = target > (lo + hi) / 2 ? yes(0.22) : yes(0.78); target = clamp(target + (up ? big : -big), lo, hi); if (R.S.dual) target = clamp(target, lo, H / 2 - 1.4); next = t + beat(G, pick(d > 3 ? [2, 2.5, 3, 4] : [3, 4, 5])); if (straight) target = (R.S.dual ? 2.7 : 4.5) + rn(-0.5, 0.5); }
    const lead = p.mode === 'rocket' ? 0.24 : p.mode === 'swing' ? 0.2 : p.mode === 'saucer' ? 0.12 : 0.05, up = p.y + p.vy * lead < target;
    if (p.x > special && (ev.orbs || ev.pads) && !R.S.dual && !hold) {
      special = p.x + rn(9, 17);
      if (ev.pads && (!ev.orbs || yes(0.4)) && p.mode !== 'wave' && !p.flip && p.vy < 0) { let q = 0; while (!(pl(R).vy < 0 && pl(R).y % 1 < 0.28 && pl(R).y > 1.5)) { adv(R, 0); if (++q > 14) break; } if (q <= 14) { const p2 = pl(R), y = Math.floor(p2.y); const x = Math.floor(p2.x + PD.size(p2)); put(G, pick(['pp', 'py']), x, y); put(G, 'B', x, y - 1); adv(R, 0, 2); if (!pl(R).hit || R.S.t - pl(R).hit.t > 0.3) throw new Dead('air pad'); continue; } }
      if (ev.orbs) { const kinds = p.mode === 'wave' ? ['ob'] : p.mode === 'rocket' ? ['oy', 'op', 'ob', 'ob', 'od'] : p.mode === 'saucer' ? ['op', 'op', 'oy', 'ob', 'ob'] : ['oy', 'or', 'ob', 'od']; const k = pick(kinds); if (R.S.hold) adv(R, 0, 2); orbHere(R, k); adv(R, 1, k === 'od' ? beat(G, 2) : 1); adv(R, 0, 1); hold = false; continue; }
    }
    if (p.mode === 'rocket' || p.mode === 'wave') { const w = p.flip ? !up : up; if (w !== hold && rest <= 0) { hold = w; rest = d > 3 ? 1 : 2; } rest--; adv(R, hold); }
    else if (p.mode === 'saucer') { const need = p.flip ? !up : up; if (need && (fallSpeed(p) > 1 || p.grounded) && rest <= 0) { adv(R, 1); adv(R, 0); rest = 1; } else { rest--; adv(R, 0); } }
    else { if (p.flip !== up && rest <= 0) { adv(R, 1); adv(R, 0); rest = d > 3 ? 1 : 2; } else { rest--; adv(R, 0); } }
  }
  if (R.S.hold) adv(R, 0, 1);
}

/** the wave: straight diagonals only. Long zigzags, quick little ones, climbing stairs, dives, and (in hard levels) fast tapping */
function waveRoute(R, d, ev, len, first, straight, zig) {
  const G = R.G, H = pl(R).ceil || 10; let up = pl(R).y < 4.5, list = [], special = pl(R).x + rn(6, 12), pat = '';
  const u = { zig: () => { const a = rn(2.4, 5); return [a, a * rn(0.7, 1.2), a]; }, small: () => Array.from({ length: ri(3, 5) }, () => rn(1.2, 2.2)), climb: () => { const a = rn(2, 3), b = rn(0.7, 1.3); return [a, b, a, b, a]; }, spam: () => { const a = rn(0.55, 0.9); return Array.from({ length: ri(6, 10) }, () => a); }, cross: () => [rn(5, 7.5)], mix: () => [rn(1, 5), rn(1, 5)] };
  while (pl(R).x - R.x0 < len) {
    const p = pl(R), s = PD.size(p); if (!list.length) { pat = first ? 'zig' : zig && yes(0.7) ? zig : pick((d > 4 ? ['zig', 'small', 'climb', 'spam', 'cross', 'mix'] : d > 3 ? ['zig', 'small', 'climb', 'cross', 'mix'] : ['zig', 'zig', 'small', 'climb', 'cross']).filter(q => q !== pat)); list = u[pat](); }
    if (ev.orbs && !R.S.dual && p.x > special) { special = p.x + rn(10, 18); if (R.S.hold) adv(R, 0, 1); orbHere(R, 'ob'); adv(R, 1, 1); adv(R, 0, 1); up = pl(R).y < 4.5; list = []; continue; }
    let L = list.shift(); const lo = 0.9, hi = (R.S.dual ? H / 2 - 0.6 : H - 0.9) - s, room = up ? hi - p.y : p.y - lo; if (room < 0.5) { up = !up; continue; } L = Math.min(L, room);
    const per = PD.SPEEDS[p.speed] * (p.mini ? 2 : 1) * G.every / 240, n = Math.max(1, Math.round(L / per)); adv(R, p.flip ? !up : up, n); up = !up;
  }
  if (R.S.hold) adv(R, 0, 1);
}

/** no clicking: blue pads throw you up and down between a floor and a ceiling, all by themselves */
function padRoute(R, d, n) { R.auto = 1; R.roof = R.roofed = pick([4, 5]); adv(R, 0, 3); for (let i = 0; i < n; i++) { const p = pl(R), s = PD.size(p), f = p.flip; put(R.G, 'pb', Math.ceil(p.x + s) + 0.5, f ? R.roof - 1 : 0, f ? 2 : 0); let q = 0; while (pl(R).flip === f) { adv(R, 0); if (++q > 20) throw new Dead('pad'); } untilDown(R); } if (pl(R).flip) throw new Dead('odd'); R.roof = 0; adv(R, 0, 3); }
/** blue pads that carry you up a staircase and down again */
function padStairs(R, d, ups) {
  R.auto = 1; const G = R.G, T = R.tun = { next: Math.floor(pl(R).x) + 5, f: 0, c: 4 }, fill = to => { for (; T.next <= to; T.next++) { for (let h = Math.max(0, T.f - 3); h < T.f; h++) put(G, 'B', T.next, h); for (let h = T.c; h < T.c + 3; h++) put(G, 'B', T.next, h); } };
  fill(T.next + 2); for (let i = 0; i < ups * 4; i++) { // the side you are NOT on takes a step, then a pad throws you there
    const f = pl(R).flip, dir = i < ups * 2 ? 1 : -1; if (f) T.f = Math.max(0, T.f + dir); else T.c += dir; const x = Math.max(T.next, Math.ceil(pl(R).x + 1)) + 1; fill(x + 4); put(G, 'pb', x, f ? T.c - 1 : T.f, f ? 2 : 0);
    let q = 0; while (pl(R).flip === f) { adv(R, 0); if (++q > 30) throw new Dead('pad'); } untilDown(R); }
  if (pl(R).flip || T.f !== 0) throw new Dead('odd'); adv(R, 0, 3);
}
/** a long row of gravity portals: you wobble straight through */
function rowRoute(R, d, n) { R.auto = 1; adv(R, 0, 2); const p = pl(R), x = Math.ceil(p.x + PD.size(p)) + 1; for (let i = 0; i < n; i++) put(R.G, i % 2 ? 'gN' : 'gF', x + i * 2, 1, 0, TALL); let q = 0; while (pl(R).x < x + n * 2) { adv(R, 0); if (++q > 200) throw new Dead('row'); } untilDown(R); adv(R, 0, 2); }

/* ---------------------------------------------------------------- building around the route */
function clearOf(R) {
  const cols = new Map(); for (const q of R.trace) { const c = Math.floor(q[0]); if (!cols.has(c)) cols.set(c, []); cols.get(c).push(q); }
  /** is this box away from the route by at least c? */
  const clear = (x0, y0, x1, y1, c) => { const cx = Math.min(c, 0.8); for (let b = Math.floor(x0 - cx - 1); b <= Math.floor(x1 + cx); b++) for (const q of cols.get(b) || []) if (q[0] < x1 + cx && q[0] + q[2] > x0 - cx && q[1] < y1 + c && q[1] + q[2] > y0 - c) return false; return true; };
  const at = x => { let lo = 99, hi = -99; for (const b of [Math.floor(x) - 1, Math.floor(x)]) for (const q of cols.get(b) || []) if (q[0] < x + 1 && q[0] + q[2] > x) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1] + q[2]); } return lo > 90 ? null : [lo, hi]; };
  return { clear, at };
}
const G_ = B => B.G;
/** corridors: each style builds something different */
const STYLE = {
  /** big columns from above and below with teeth, evenly spaced: the straight fly */
  columns(B) { const w = pick([2, 3]), g = pick([2, 3]); for (let x = B.x0 + 1; x < B.x1 - w; x += w + g) for (let c = x; c < x + w; c++) for (let h = 0; h < B.H; h++) B.block(c, h, B.c * 1.05); for (let c = B.x0 + 1; c < B.x1; c++) if (yes(0.6)) B.tip(c); },
  /** saws hanging on chains, in pairs, evenly spaced */
  chains(B) { for (let c = B.x0 + 1; c < B.x1; c += 4) for (const s of [1, -1]) { const y = B.edge(c, 1, 1, s, 0.45); if (y !== null) { put(B.G, 'w', c, y); for (let h = y + s * 2; h >= 0 && h < B.H; h += s) put(B.G, 'q', c, h); } const y2 = B.edge(c + 2, 1, 1, s, 0.3); if (y2 !== null) put(B.G, '^', c + 2, y2, s > 0 ? 2 : 0); } B.rows(0.8); },
  /** a row of jaws: a solid roof and floor full of teeth */
  jaws(B) { for (let c = B.x0; c < B.x1; c++) for (let h = 0; h < B.H; h++) B.block(c, h, B.c + 0.9); for (let c = B.x0; c < B.x1; c++) B.tip(c); },
  /** lots of little blocks with a spike, pointing at you */
  specks(B) { for (let c = B.x0 + 1; c < B.x1; c += pick([1, 2, 2])) for (const s of [1, -1]) { if (!yes(0.75)) continue; const y = B.edge(c, 1, 1, s, 0.1); if (y === null) continue; put(G_(B), '^', c, y, s > 0 ? 2 : 0); const y2 = y + s; if (y2 >= 0 && y2 < B.H) put(G_(B), 'B', c, y2); } },
  /** stairs above you and below you */
  stairs(B) { STYLE.steps(B); for (let c = B.x0 + 2; c < B.x1; c += ri(2, 4)) B.tip(c); },
  /** a tunnel of slopes that follows you: the real wave corridor */
  tube(B) { B.ground(1, 1); B.ground(-1, 1); },
  /** a tunnel with gaps in it, and triangles poking in */
  arrows(B) { B.ground(1, 0.55); B.ground(-1, 0.55); for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(3, 5)) { B.pyramid(c, 1); B.pyramid(c, -1); } },
  hillslow(B) { B.ground(-1, 1); for (let c = B.x0 + 2; c < B.x1; c += ri(4, 7)) B.saw(pick(['w', 'q']), c, 1); },
  hillshigh(B) { B.ground(1, 1); for (let c = B.x0 + 2; c < B.x1; c += ri(4, 7)) yes(0.5) ? B.stalk(c, -1) : B.saw('q', c, -1); },
  triangles(B) { let s = yes(0.5) ? 1 : -1; for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(3, 6)) { B.pyramid(c, s); if (yes(0.5)) B.pyramid(c, -s); s = -s; } },
  diamonds(B) { let s = 1; for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(3, 5)) { B.diamond(c, s); if (yes(0.35)) B.diamond(c, -s); s = -s; } B.rows(0.4); },
  teeth(B) { B.ground(1, 0.6); B.ground(-1, 0.6); for (let c = B.x0 + 1; c < B.x1; c += ri(2, 4)) B.tip(c); },
  pillars(B) { let x = B.x0 + 1; while (x < B.x1) { const w = pick([1, 1, 2, 3]); for (let c = x; c < x + w && c < B.x1; c++) for (let h = 0; h < B.H; h++) B.block(c, h, B.c); x += w + ri(3, 6); } },
  cave(B) { for (let c = B.x0; c < B.x1; c++) for (let h = 0; h < B.H; h++) B.block(c, h, B.c * 1.2 + 0.15); for (let c = B.x0 + 2; c < B.x1; c += ri(3, 6)) B.tip(c); },
  low(B) { for (let c = B.x0; c < B.x1; c++) for (let h = 0; h < 6; h++) B.below(c, h) && B.block(c, h, B.c); for (let c = B.x0 + 2; c < B.x1; c += ri(4, 7)) B.saw('w', c, 1); },
  high(B) { for (let c = B.x0; c < B.x1; c++) for (let h = 4; h < B.H; h++) !B.below(c, h) && B.block(c, h, B.c); for (let c = B.x0 + 2; c < B.x1; c += ri(3, 5)) B.stalk(c, -1); },
  saws(B) { let s = yes(0.5) ? 1 : -1; for (let c = B.x0 + 1; c < B.x1; c += ri(3, 5)) { B.saw(yes(0.75) ? 'w' : 'q', c, s); s = yes(0.8) ? -s : s; } },
  sawtunnel(B) { for (let c = B.x0 + 1; c < B.x1; c += 2) { B.saw('q', c, 1); B.saw('q', c + 1, -1); } },
  islands(B) { let s = 1; for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(4, 7)) { B.island(c, ri(2, 4), ri(1, 2), s); if (yes(0.4)) B.island(c + 1, 2, 1, -s); s = -s; } B.rows(0.35); },
  stalks(B) { let s = 1; for (let c = B.x0 + 1; c < B.x1; c += ri(2, 5)) { B.stalk(c, s); if (yes(0.35)) B.stalk(c, -s); s = -s; } },
  steps(B) { for (let c = B.x0; c < B.x1; c += 3) { const w = 3; let lo = 0, hi = B.H; for (let h = 0; h < B.H; h++) for (let i = 0; i < w; i++) { if (B.below(c + 1, h)) { if (B.free(c, h, w, 1, B.c)) B.block(c + i, h, 0.2); } else if (B.free(c, h, w, 1, B.c)) B.block(c + i, h, 0.2); } void lo; void hi; } },
  spikes(B) { B.rows(1); let s = 1; for (let c = B.x0 + 2; c < B.x1; c += ri(4, 6)) { yes(0.5) ? B.stalk(c, s) : B.island(c, 3, 1, s); s = -s; } },
  bars(B) { for (let c = B.x0 + 1; c < B.x1 - 1; c += ri(4, 6)) { for (const s of [1, -1]) { const y = B.edge(c, 4, 1, s); if (y !== null) for (let i = 0; i < 4; i++) B.block(c + i, y, 0.2); } } },
  mix(B) { let s = 1; for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(3, 5)) { const k = ri(0, 4); if (k === 0) for (let h = 0; h < B.H; h++) B.block(c, h, B.c); else if (k === 1) B.saw('w', c, s); else if (k === 2) B.stalk(c, s); else if (k === 3) B.island(c, 3, 1, s); else { B.saw('q', c, 1); B.saw('q', c, -1); } s = -s; } }
};
function builder(R, d) {
  const G = R.G, q = clearOf(R), p = R.trace[0], H = R.H, wave = pl(R).mode === 'wave'; void p;
  const B = { G, x0: Math.ceil(R.x0 + (R.first ? 7 : R.calm ? (G.local ? 3 : 7) : 2)), x1: Math.floor(pl(R).x - 1), H, c: CLEAR[d] * (wave ? [0, 0.7, 0.62, 0.58, 0.55, 0.5, 0.46][d] : R.swap ? 0.55 : 1), q };
  if (wave && G.local) B.c = Math.max(B.c, PD.SPEEDS[pl(R).speed] * (pl(R).mini ? 2 : 1) * G.every / 240 * (pl(R).mini ? 1.05 : 1.15)); // the faster you go, the wider the tunnel
  B.free = (x, y, w, h, c) => q.clear(x, y, x + w, y + h, c);
  B.below = (c, h) => { const a = q.at(c); return a ? h + 0.5 < (a[0] + a[1]) / 2 : h < H / 2; };
  B.block = (x, y, c) => x >= B.x0 && x < B.x1 && y >= 0 && y < H && B.free(x, y, 1, 1, c) && put(G, 'B', x, y);
  /** the closest place above (s = 1) or below (s = -1) the route where a w x h thing still fits */
  B.edge = (x, w, h, s, extra) => { let lo = 99, hi = -99; for (let i = 0; i < w; i++) { const a = q.at(x + i); if (a) { lo = Math.min(lo, a[0]); hi = Math.max(hi, a[1]); } } if (lo > 90) return null; for (let n = 0; n < 9; n++) { const y = s > 0 ? Math.ceil(hi + 0.2) + n : Math.floor(lo - 0.2) - h - n; if (y < 0 || y + h > H) return null; if (x + w < B.x1 && x >= B.x0 && B.free(x, y, w, h, B.c + (extra || 0))) return y; } return null; };
  B.saw = (k, x, s) => { const y = B.edge(x, 1, 1, s, k === 'w' ? 0.4 : 0); if (y !== null && yes(0.95)) put(G, k, x, y); };
  B.tip = x => { for (const s of [1, -1]) { const a = q.at(x); if (!a) return; for (let n = 0; n < 9; n++) { const y = s > 0 ? Math.floor(a[1]) + n : Math.floor(a[0]) - n; if (G.have.has('B' + x + ',' + y)) { const y2 = y - s; if (B.free(x, y2, 1, 1, Math.max(0.35, B.c * 0.6)) && !G.have.has('B' + x + ',' + y2)) put(G, '^', x, y2, s > 0 ? 2 : 0); break; } } } };
  B.stalk = (x, s) => { const y = B.edge(x, 1, 1, s); if (y === null) return; put(G, '^', x, y, s > 0 ? 2 : 0); for (let h = y + s; h >= 0 && h < H; h += s) put(G, 'B', x, h); };
  B.island = (x, w, h, s) => { const y = B.edge(x, w, h, s, 0.5); if (y === null) return; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(G, 'B', x + i, y + j); for (let i = 0; i < w; i++) { if (y + h < H && B.free(x + i, y + h, 1, 1, 0.5)) put(G, '^', x + i, y + h); if (y > 0 && B.free(x + i, y - 1, 1, 1, 0.5)) put(G, '^', x + i, y - 1, 2); } };
  /** solid ground (s = -1) or roof (s = 1) that follows the route, joined up with slopes. part = how much of the way */
  B.ground = (s, part) => {
    const mini = wave && pl(R).mini, k = mini ? 2 : 1, n = B.x1 - B.x0 + 1; if (n < 4) return; const h = [], gap = B.c * (wave ? 1 : 1.1);
    for (let i = 0; i < n; i++) { let v = s > 0 ? 0 : 99; const x = B.x0 + i; for (const t of R.trace) if (t[0] < x + 0.55 && t[0] + t[2] > x - 0.55) v = s > 0 ? Math.max(v, t[1] + t[2] + gap) : Math.min(v, t[1] - gap); h.push(clamp(s > 0 ? Math.ceil(v) : Math.floor(v), 0, H)); }
    for (let q = 0; q < 2; q++) { for (let i = 1; i < n; i++) h[i] = s > 0 ? Math.max(h[i], h[i - 1] - k) : Math.min(h[i], h[i - 1] + k); for (let i = n - 2; i >= 0; i--) h[i] = s > 0 ? Math.max(h[i], h[i + 1] - k) : Math.min(h[i], h[i + 1] + k); }
    let on = true, left = 0; for (let i = 0; i + 1 < n; i++) { if (part < 1 && left-- <= 0) { on = yes(part); left = ri(4, 9); } if (!on) continue; const a = h[i], b = h[i + 1], lo = Math.min(a, b), hi = Math.max(a, b), x = B.x0 + i; if (s < 0) { for (let y = 0; y < lo; y++) put(G, 'B', x, y); if (hi > lo) put(G, hi - lo === 2 ? '/s' : '/', x, lo, b > a ? 0 : 1); } else { for (let y = hi; y < H; y++) put(G, 'B', x, y); if (hi > lo) put(G, hi - lo === 2 ? '/s' : '/', x, lo, b > a ? 2 : 3); } }
  };
  const cells = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (y + j < 0 || y + j >= H || x + i < B.x0 || x + i >= B.x1 || ['B', '^', 's', 'w', 'q'].some(k => G.have.has(k + (x + i) + ',' + (y + j)))) return false; return true; };
  /** a triangle standing on the floor (s = -1) or hanging from the roof (s = 1), as tall as the route allows */
  B.pyramid = (c, s) => { for (let h = ri(3, 6); h >= 1; h--) { let ok = true; for (let i = 0; i < h && ok; i++) for (const x of [c - 1 - i, c + i]) { const t = h - i; if (!cells(x, s < 0 ? 0 : H - t, 1, t) || !B.free(x, s < 0 ? 0 : H - t, 1, t - 0.5, B.c * 0.9)) ok = false; } if (!ok) continue; for (let i = 0; i < h; i++) for (const [x, r] of [[c - 1 - i, s < 0 ? 0 : 3], [c + i, s < 0 ? 1 : 2]]) { const t = h - i - 1; for (let j = 0; j < t; j++) put(G, 'B', x, s < 0 ? j : H - 1 - j); put(G, '/', x, s < 0 ? t : H - 1 - t, r); } return; } };
  B.diamond = (c, s) => { const y = B.edge(c, 2, 2, s, -0.1); if (y === null || !cells(c, y, 2, 2)) return; put(G, '/', c, y + 1, 0); put(G, '/', c + 1, y + 1, 1); put(G, '/', c, y, 3); put(G, '/', c + 1, y, 2); };
  /** with two of you: something in the middle, between the two */
  B.core = c => { for (const h of [3, 2]) { const y = H / 2 - h / 2; if (h === 2) { if (cells(c, y, 2, 2) && B.free(c, y, 2, 2, B.c * 0.6)) { put(G, '/', c, y + 1, 0); put(G, '/', c + 1, y + 1, 1); put(G, '/', c, y, 3); put(G, '/', c + 1, y, 2); return; } } } };
  B.rows = a => { for (let c = B.x0; c < B.x1; c++) { if (!yes(a)) continue; for (const [y, r] of [[0, 0], [H - 1, 2]]) if (!G.have.has('B' + c + ',' + y) && B.free(c, y, 1, 1, Math.max(0.6, B.c * 0.7))) put(G, yes(0.8) ? '^' : 's', c, y, r); } };
  return B;
}
/** cube, robot (and the surfaces for ball and spider): spikes under your jumps, things over your head */
function dress(R, d, safe) {
  const G = R.G, B = builder(R, d), q = B.q, two = R.S.dual, roof = R.roofed || (two ? 10 : 0), m = [0, 0.75, 0.6, 0.5, 0.4, 0.32, 0.28][d]; B.H = 13;
  const occupied = (c, y) => G.have.has('B' + c + ',' + y), pad = c => G.lvl.objs.some(o => PD.KINDS[o.k].pad && Math.abs(o.x - c) < 1.6);
  // what holds platforms up: pillars, nothing, or a few legs
  const how = pick(['solid', 'float', 'legs', 'float']); for (const [c, y, f] of R.plats) { if (f || how === 'float') continue; if (how === 'legs' && c % 3) continue; for (let h = y - 1; h >= 0; h--) if (q.clear(c, h, c + 1, h + 1, 0.15)) put(G, 'B', c, h); else break; }
  if (safe) return;
  // the floor and the ceiling: groups of spikes where you are in the air
  for (const top of roof || R.S.dual ? [false, true] : [false]) {
    let run = []; const flush = () => {
      if (!run.length) return; const long = run.length > 5, max = [0, 1, 2, 3, 3, 4, 4][d]; let use = run;
      if (!long) { const n = Math.min(run.length, yes(0.35) && max > 1 ? max - 1 : max), a = Math.floor((run.length - n) / 2); use = run.slice(a, a + n); }
      const what = long ? pick(['^', '^', 's', 'mix']) : pick(d < 2 ? ['^', 's'] : ['^', '^', '^', 's', 'block', 'q', 'mix']); use.forEach((c, i) => { const y = top ? roof - 1 : 0, r = top ? 2 : 0; if (what === 'block' && !long && q.clear(c, y, c + 1, y + 1, m * 0.8)) { put(G, 'B', c, y); } else if (what === 'q' && q.clear(c, y, c + 1, y + 1, m)) put(G, 'q', c, y); else put(G, what === 's' || (what === 'mix' && i % 2) ? 's' : '^', c, y, r); }); run = [];
    };
    for (let c = B.x0; c < B.x1; c++) { const y = top ? roof - 1 : 0, ok = !occupied(c, y) && !pad(c) && q.clear(c + 0.3, y, c + 0.7, y + 0.6, m * 0.6) && (top && !two ? occupied(c, roof) : true); if (ok) run.push(c); else flush(); } flush();
  }
  // two cubes: saws spinning in the middle, between them
  if (two) for (let c = B.x0 + 1; c < B.x1; c += ri(2, 4)) { const k = pick(['w', 'q', 'q']), y = pick([4, 4.5, 5]), m2 = k === 'w' ? 0.8 : 0.4; if (q.clear(c - (k === 'w' ? 0.5 : 0), y - (k === 'w' ? 0.5 : 0), c + (k === 'w' ? 1.5 : 1), y + (k === 'w' ? 1.5 : 1), m2 * 0.7)) put(G, k, c, y); }
  // over your head (from "Hard" on)
  if (d >= 3 && !roof) for (let c = B.x0 + 2; c < B.x1 - 3; c += ri(5, 11)) { const k = pick(['w', 'q', 'slab', 'slab', 'spikes', 'none']), a = q.at(c); if (!a) continue; const y = Math.ceil(a[1] + 0.9 + rnd() * 1.2), w = ri(2, 5); if (y > 11) continue;
    if (k === 'w' && q.clear(c - 0.5, y - 0.5, c + 1.5, y + 1.5, 0.45)) put(G, 'w', c, y); else if (k === 'q' && q.clear(c, y, c + 1, y + 1, 0.4)) put(G, 'q', c, y);
    else if ((k === 'slab' || k === 'spikes') && q.clear(c, y - 1, c + w, y + 1, 0.4)) for (let i = 0; i < w; i++) { put(G, 'B', c + i, y); if (k === 'spikes') put(G, '^', c + i, y - 1, 2); } }
  // spikes on platforms, where you have already jumped off or not landed yet
  if (d >= 3) for (const [c, y, f] of R.plats) { const yy = f ? y - 1 : y + 1; if (yes(0.3) && !occupied(c, yy) && !pad(c) && q.clear(c + 0.25, yy, c + 0.75, yy + 0.6, 0.35)) put(G, '^', c, yy, f ? 2 : 0); }
}
const WAVE_STYLES = ['tube', 'tube', 'teeth', 'hillslow', 'hillshigh', 'triangles', 'diamonds', 'pillars', 'sawtunnel', 'stalks'];
const SWAPSTYLE = {
  spikes(B, R) { B.surf('^', 1); }, small(B) { B.surf('s', 1); B.mid('q', 5); }, bumps(B) { B.bumps(2, 1); }, saws(B) { B.mid('w', 5); B.surf('^', 0.4); }, hexes(B) { let s = 1; for (let c = B.x0 + 1; c < B.x1 - 5; c += ri(3, 5)) { const w = ri(2, 4), y = B.edge(c, w + 2, 1, s, 0.3); if (y !== null && y > 0 && y < B.H - 1) { put(B.G, '/', c, y, s > 0 ? 3 : 0); for (let i = 1; i <= w; i++) put(B.G, 'B', c + i, y); put(B.G, '/', c + w + 1, y, s > 0 ? 2 : 1); c += w; } s = -s; } B.surf('^', 1); B.mid('q', 7); }, towers(B) { B.bumps(1, 3); B.surf('s', 0.5); }, teeth(B) { B.surf('teeth', 1); }, boxes(B) { for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(4, 7)) B.island(c, ri(2, 3), ri(1, 2), pick([1, -1])); B.surf('^', 0.5); }
};
function dressSwap(R, d, style) {
  const G = R.G, B = builder(R, d), q = B.q, H = B.H;
  B.surf = (k, a) => { for (const [y, r] of [[0, 0], [H - 1, 2]]) { let on = 0, off = 0; for (let c = B.x0; c < B.x1; c++) { if (off > 0) { off--; continue; } if (on <= 0) { on = ri(2, 5 + d); if (!yes(a)) { off = on; on = 0; continue; } } on--; if (on === 0) off = ri(1, 2); if (!G.have.has('B' + c + ',' + y) && q.clear(c + 0.2, y, c + 0.8, y + 0.7, Math.max(0.3, B.c * 0.55))) { if (k === 'teeth' && c % 2) put(G, 'B', c, y); else put(G, k === 's' ? 's' : '^', c, y, r); } } } };
  B.bumps = (w, h) => { for (let c = B.x0 + 1; c < B.x1 - w; c += w + ri(2, 4)) for (const s of [1, -1]) { let ok = true; const hh = ri(1, h), y0 = s > 0 ? H - hh : 0; if (!q.clear(c, s > 0 ? y0 - 1 : 0, c + w, s > 0 ? H : hh + 1, B.c * 0.6)) ok = false; if (!ok) continue; for (let i = 0; i < w; i++) { for (let j = 0; j < hh; j++) put(G, 'B', c + i, y0 + j); put(G, '^', c + i, s > 0 ? y0 - 1 : hh, s > 0 ? 2 : 0); } } };
  B.mid = (k, gap) => { for (let c = B.x0 + 1; c < B.x1; c += ri(gap - 1, gap + 2)) { const ys = [2, 3, 4, 5].filter(y => q.clear(c - 0.35, y - 0.35, c + 1.35, y + 1.35, B.c * 0.8)); if (ys.length) put(G, k, c, pick(ys)); } };
  SWAPSTYLE[style](B, R);
}

/* ---------------------------------------------------------------- is this part fair? */
function fair(lvl, S0, path, every, until, x0) {
  const canFinish = r => { const out = PD.solveJob(lvl, { from: r, untilX: until, every }).run(1.2e5); return !!(out && out.ok); };
  const states = []; { const r = PD.clone(S0); let prev = !!r.hold; for (const v of path) { states.push(PD.clone(r)); const h = !!v; for (let i = 0; i < every; i++) PD.step(r, lvl, { hold: h, press: h && !prev && i === 0 }); if (r.dead) return false; prev = h; r.hold = h; } states.push(r); }
  const go = (p2, from, upto) => { const r = PD.clone(states[from]); let prev = !!r.hold; for (let k = from; k < upto; k++) { const h = !!p2[k]; for (let i = 0; i < every; i++) { PD.step(r, lvl, { hold: h, press: h && !prev && i === 0 }); if (r.dead) return false; } prev = h; r.hold = h; } return canFinish(r); };
  for (let k = 0; k < path.length; k++) {
    const before = k === 0 ? !!S0.hold : !!path[k - 1], isPress = !before; if (!!path[k] === before) continue; let end = k; while (end < path.length && !!path[end] === !!path[k]) end++;
    const ok = o => { const p2 = path.slice(); if (isPress) { for (let q = k; q < end; q++) p2[q] = 0; for (let q = k + o; q < end + o; q++) if (q >= 0 && q < p2.length) p2[q] = 1; } else if (o < 0) { for (let q = k + o; q < k; q++) { if (q < 0) return false; p2[q] = 0; } } else for (let q = k; q < k + o; q++) if (q < p2.length) p2[q] = 1; const from = Math.max(0, k + Math.min(0, o) - 1); return go(p2, from, Math.min(p2.length, Math.max(end, end + o) + 2)); };
    let n = 1; if (ok(-1)) n++; if (n < 2 && ok(1)) n++; if (n < 2) return false;
  }
  for (const o of lvl.objs) { if (!PD.KINDS[o.k].orb || o.x < x0 - 1) continue; // trap orbs?
    const r = PD.clone(S0); let prev = !!r.hold, hit = null; outer: for (const v of path) { const h = !!v; for (let i = 0; i < every; i++) { const p = r.ps[0], s = PD.size(p), dx = o.cx - p.x - s / 2, dy = o.cy - p.y - s / 2, Q = 0.55 + s / 2; if (dx * dx + dy * dy <= Q * Q && !p.used.has(o.id)) { hit = PD.clone(r); break outer; } PD.step(r, lvl, { hold: h, press: h && !prev && i === 0 }); } prev = h; r.hold = h; }
    if (!hit) continue; hit.hold = false; for (let i = 0; i < every; i++) PD.step(hit, lvl, { hold: true, press: i === 0 }); hit.hold = true; if (hit.dead || !canFinish(hit)) return false; }
  return true;
}

/* ---------------------------------------------------------------- a whole level */
const FLY = ['rocket', 'saucer', 'wave', 'swing'], SWAP = ['ball', 'spider'];
const EASY = { jump: 5, plat: 3, land: 6 };
function make(cfg) {
  seed = cfg.seed * 7919; const d0 = cfg.diff, every = EVERY[d0], lvl = PD.build({ objs: [], mode: 'cube', speed: cfg.speed === undefined ? 1 : cfg.speed, end: 9999 });
  const G = { lvl, have: new Set(), id: 1, every, portals: 0, local: cfg.local }; let S = PD.newRun(lvl); const S00 = PD.clone(S); let path = []; const used = [], recent = [];
  const part = (fn, tries) => { // tries things until one is good
    for (let k = 0; k < (tries || 160); k++) { const n = lvl.objs.length, R = { G, S: PD.clone(S), path: [], trace: [], plats: [], x0: S.ps[0].x, max: 74, H: S.ps[0].ceil || 10 };
      try { if (fn(R, k) === false) throw new Dead('no'); const P = R.path, until = R.S.ps[0].x - 0.4 - PD.SPEEDS[4] * every / 240; const t = PD.clone(S); let prev = !!t.hold; for (const h of P) { for (let i = 0; i < every; i++) PD.step(t, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; t.hold = prev; if (t.dead) throw new Dead('blocked ' + t.dead); } if (Math.abs(t.ps[0].y - R.S.ps[0].y) > 0.01) throw new Dead('different'); if (!R.simple && !R.first && !R.auto && !(cfg.local && ((cfg.t || {})[cfg.si] || 0) > 4) && idle(P, S.ps[0].x, until)) throw new Dead('too easy'); if (!R.simple && blind(P, R.d || d0)) throw new Dead('blind jump'); if (!R.simple && !fair(lvl, S, P, every, until, R.x0)) throw new Dead('unfair'); S = t; path = path.concat(P); return R; } catch (e) { if (!(e instanceof Dead)) throw e; cfg.why = cfg.why || {}; cfg.why[e.message] = (cfg.why[e.message] || 0) + 1; undo(G, n); } }
    return null;
  };
  /** can you get through by doing nothing, or by just holding the button? Then it is not a real part. */
  const idle = (P, x0, until) => { for (const h of [false, true]) { const r = PD.clone(S); let first = h && !r.hold; while (!r.dead && r.ps[0].x < until) { PD.step(r, lvl, { hold: h, press: first }); first = false; } if (!r.dead) return true; } return false; };
  /** No blind jumps: every time you land, you must live for a moment without pressing anything. */
  const blind = (P, d) => {
    const t = PD.clone(S), one = p => !FLY.includes(p.mode); let prev = !!t.hold, was = t.ps[0].grounded, far = t.ps[0].y, near = far, zip = t.ps[0].zip;
    for (const h of P) for (let i = 0; i < every; i++) {
      PD.step(t, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); if (i === 0) { prev = !!h; t.hold = prev; } const p = t.ps[0]; if (!one(p)) continue;
      if (!p.grounded) { far = was ? p.y : Math.max(far, p.y); near = was ? p.y : Math.min(near, p.y); }
      const landed = p.grounded && !was, zipped = p.zip && p.zip !== zip; was = p.grounded; zip = p.zip; if (!landed && !zipped) continue;
      const drop = zipped ? 9 : p.flip ? p.y - near : far - p.y, jumper = p.mode === 'cube' || p.mode === 'robot', time = drop > 2.6 ? (jumper ? flipped(p, t.t) ? FLIP[d] : FALL : LOOK[d]) : LOOK2[d], r = PD.clone(t); r.hold = false; for (let q = 0; q < time * 240; q++) { PD.step(r, lvl, { hold: false }); if (r.dead) return true; }
    }
    return false;
  };
  const free = () => S.ps[0].mode === 'cube' || S.ps[0].mode === 'robot';
  /** goes through a portal and settles down */
  const through = (k, check) => { const ok = part(R => { R.simple = true; R.nudge = 0; if (yes(0.4)) adv(R, 0, 1); steer(R, 1); tallPortal(R, k); let q = 0; while (!check(R.S)) { steer(R, 1); if (++q > 60) throw new Dead('portal'); } if (['cube', 'robot', 'ball', 'spider'].includes(pl(R).mode)) { if (R.S.hold) adv(R, 0); untilDown(R); if (pl(R).mode === 'cube' || pl(R).mode === 'robot') { let z = 0; while (pl(R).y > 0.01) { adv(R, 0); if (++z > 80) throw new Dead('high'); } } } else steer(R, 3); }, 60); if (!ok) throw new Error('portal ' + k + ' ' + JSON.stringify(cfg.why)); };
  /** several portals right behind each other, like in the big levels */
  const enter = sec => {
    const m2 = sec.mode, fr = m2 === 'cube' || m2 === 'robot', has = k => sec.set.includes(k), p0 = S.ps[0], L = [], swapTo = SWAP.includes(m2);
    if (S.dual && !has('dual')) L.push('dF'); if (p0.flip && !(has('grav') && !fr) && !(swapTo && SWAP.includes(p0.mode))) L.push('gN'); if (p0.speed !== sec.speed) L.push('v' + sec.speed); if (p0.mode !== m2) L.push('m' + PD.MODES.indexOf(m2));
    if (!S.dual && has('dual')) L.push('dO'); if (S.mirror !== has('mirror')) L.push(has('mirror') ? 'xR' : 'xN'); if (p0.mini !== has('mini')) L.push(has('mini') ? 'zM' : 'zN'); if (has('grav') && !fr && !swapTo && !p0.flip) L.push('gF');
    if (!L.length) return;
    const done = q => q.ps[0].speed === sec.speed && q.ps[0].mode === m2 && q.dual === has('dual') && q.mirror === has('mirror') && q.ps[0].mini === has('mini') && (fr ? !q.ps[0].flip : swapTo || q.ps[0].flip === has('grav'));
    const ok = part(R => { R.simple = true; if (yes(0.3)) adv(R, 0, 1); steer(R, 1); const p = pl(R), x = Math.ceil(p.x + PD.size(p)) + 1; L.forEach((k, i) => put(G, k, x + i * 0.5, 1, 0, TALL)); let q = 0; while (!done(R.S) || pl(R).x < x + (L.length - 1) * 0.5) { steer(R, 1); if (++q > 60) throw new Dead('portal'); } if (!FLY.includes(m2)) { if (R.S.hold) adv(R, 0); untilDown(R); if (fr) { let z = 0; while (pl(R).y > 0.01) { adv(R, 0); if (++z > 80) throw new Dead('high'); } } } else steer(R, 2); }, 120);
    if (!ok) throw new Error('portal ' + L.join('+') + ' ' + JSON.stringify(cfg.why));
  };
  /** keeps flying straight */
  const steer = (R, n) => { for (let i = 0; i < n; i++) { const p = pl(R); if (!FLY.includes(p.mode)) { adv(R, 0); continue; } const mid = R.S.dual ? 2.6 : 4.5, up = p.y + p.vy * (p.mode === 'wave' ? 0.02 : 0.2) < mid; if (p.mode === 'rocket' || p.mode === 'wave') adv(R, p.flip ? !up : up); else if (p.mode === 'saucer') { if ((p.flip ? !up : up) && (fallSpeed(p) > 1 || p.grounded)) { adv(R, 1); adv(R, 0); } else adv(R, 0); } else if (p.flip !== up) { adv(R, 1); adv(R, 0); } else adv(R, 0); } if (R.S.hold && !(['rocket', 'wave'].includes(pl(R).mode))) adv(R, 0); };
  const marks = [], looks = []; let fails = 0;
  for (let si = 0; si < cfg.sections.length; si++) { const sec = cfg.sections[si];
    cfg.si = si; marks[si] = { n: lvl.objs.length, S: PD.clone(S), p: path.length, u: used.length, r: recent.length, l: looks.length };
    try { section(sec, cfg.sections[si + 1]); if (cfg.local) check(marks[si]); }
    catch (e) { if (!cfg.local || !/stuck|portal|end/.test(e.message) || ++fails > 400) throw e; const m = marks[si]; m.tries = (cfg.t = cfg.t || {})[si] = ((cfg.t || {})[si] || 0) + 1; const back = cfg.t[si] % 5 === 0 && si > 0 ? 1 : 0, w = marks[si - back]; if (process.env.LOUD > 1) console.error('   redo', si, sec.mode, e.message.slice(0, 200)); undo(G, w.n); S = PD.clone(w.S); path.length = w.p; used.length = w.u; recent.length = w.r; looks.length = w.l; cfg.why = {}; si -= back + 1; }
  }
  /** the bot plays the newest part its own way: it must get through, and its falls must give you time too */
  function check(m) {
    if (S.ps[0].x - m.S.ps[0].x < 8) return;
    for (const e of [every, every + 4]) { const j = PD.solve(lvl, { from: m.S, untilX: S.ps[0].x - 1.5, every: e, budget: 1e6 }); if (!j.ok) throw new Error('end: bot stuck'); const r = PD.clone(m.S); let prev = r.hold ? 1 : 0, far = r.ps[0].y, was = r.ps[0].grounded;
      for (const h of j.path) { for (let i = 0; i < e; i++) { PD.step(r, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); if (i === 0) prev = h; if (r.dead) break; const p = r.ps[0]; if (p.mode !== 'cube' && p.mode !== 'robot') { was = false; far = p.y; continue; } if (!p.grounded) far = was ? p.y : p.flip ? Math.min(far, p.y) : Math.max(far, p.y); if (p.grounded && !was && Math.abs(far - p.y) > 2.6) { const c = PD.clone(r); c.hold = false; for (let q = 0; q < (flipped(p, r.t) ? 0.26 : 0.74) * 240; q++) { PD.step(c, lvl, { hold: false }); if (c.dead) throw new Error('end: blind jump'); } } was = p.grounded; } r.hold = !!prev; } }
  }
  function section(sec, nextSec) {
    const startX = S.ps[0].x; if (sec.look) looks.push([Math.round(startX), ...LOOKS[sec.look]]);
    const d = clamp(d0 + (sec.d || 0), 1, 6), ev = sec.ev || {}, on = (sec.with || '').split(' ').filter(Boolean);
    if (sec.set !== undefined) enter(sec);
    if (sec.speed !== undefined && S.ps[0].speed !== sec.speed) through('v' + sec.speed, s => s.ps[0].speed === sec.speed);
    if (S.dual && sec.set !== undefined && !sec.set.includes('dual')) through('dF', s => !s.dual);
    if (sec.mode && S.ps[0].flip && !SWAP.includes(sec.mode)) through('gN', s => !s.ps[0].flip);
    if (sec.mode && S.ps[0].mode !== sec.mode) through('m' + PD.MODES.indexOf(sec.mode), s => s.ps[0].mode === sec.mode);
    const mode = S.ps[0].mode, end = cfg.local ? Math.max(startX + sec.len, S.ps[0].x + 9) : S.ps[0].x + sec.len; let first = !!sec.intro;
    const toggles = { mini: ['zM', 'zN', s => s.ps[0].mini], mirror: ['xR', 'xN', s => s.mirror], dual: ['dO', 'dF', s => s.dual], grav: ['gF', 'gN', s => s.ps[0].flip] };
    if (sec.set !== undefined) for (const k of ['dual', 'mirror', 'mini', 'grav']) { if (k === 'grav' && (free() || SWAP.includes(S.ps[0].mode))) continue; const v = sec.set.includes(k), T = toggles[k]; if (!!T[2](S) !== v) through(T[v ? 0 : 1], s => !!T[2](s) === v); }
    const put1 = (k, v) => { const T = toggles[k]; if (!!T[2](S) !== v) through(T[v ? 0 : 1], s => !!T[2](s) === v); };
    let turn = 0;
    while (S.ps[0].x < end - (cfg.local ? 5 : 0)) {
      // portals change things between parts
      for (const k of on) { if (!toggles[k] || (k === 'grav' && (free() || SWAP.includes(mode)))) continue; const now = !!toggles[k][2](S); if (turn === 0 ? on.length === 1 || yes(0.6) : yes(0.5)) put1(k, turn === 0 ? true : !now); }
      const calm = lvl.objs.some(o => PD.KINDS[o.k].portal && o.x > S.ps[0].x - 14); let kind = null; const flying = FLY.includes(mode), swap = SWAP.includes(mode);
      const R = part((R, k) => {
        R.first = first; R.calm = calm; R.fresh = lvl.objs.some(o => PD.KINDS[o.k].mode && o.x > S.ps[0].x - 9); R.d = d; const safe = first && sec.safe !== false;
        if (sec.auto && !(R.auto = 0) && swap) { kind = 'row'; rowRoute(R, d, sec.n || 14); dressSwap(R, d, 'spikes'); }
        else if (flying) {
          const list = (sec.styles || (mode === 'wave' ? WAVE_STYLES : Object.keys(STYLE))).filter(s => !(d < 2 && ['sawtunnel', 'cave', 'bars'].includes(s)) && !(S.dual && ['steps', 'cave', 'low', 'high'].includes(s))); const f = list.filter(s => !recent.slice(-Math.min(5, list.length - 1)).includes(s)); kind = pick(f.length ? f : list); if (mode === 'wave' && !sec.styles && turn % 3 !== 2) kind = pick(['tube', 'tube', 'teeth', 'hillslow', 'hillshigh', 'arrows'].filter(q => recent[recent.length - 1] !== q || q === 'tube'));
          (mode === 'wave' ? waveRoute : flyRoute)(R, d, ev, safe ? 16 : sec.set !== undefined ? clamp(end - pl(R).x, 11, mode === 'wave' ? rn(17, 23) : rn(18, 28)) : rn(16, 27), first, sec.straight, sec.zig); if (!safe) { const B = builder(R, d); STYLE[kind](B); if (d >= 4 && !(mode === 'wave' && ['tube', 'teeth', 'arrows'].includes(kind))) STYLE[pick((mode === 'wave' ? ['triangles', 'diamonds', 'sawtunnel', 'stalks'] : ['saws', 'stalks', 'islands', 'mix', 'sawtunnel', 'triangles', 'diamonds']).filter(q => q !== kind))](B); if (mode === 'wave' && S.dual) for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(2, 4)) B.core(c); if (mode === 'saucer' || mode === 'wave' || cfg.local) B.rows(1); else if (d >= 3 && !['cave', 'pillars', 'tube'].includes(kind)) B.rows(d > 4 ? 0.9 : 0.6); }
        } else if (swap) {
          R.swap = 1; const list = sec.swap || Object.keys(SWAPSTYLE).filter(q => q !== 'hexes'), f = list.filter(s => !recent.slice(-Math.min(4, list.length - 1 || -1)).includes(s)); kind = pick(f.length ? f : list); swapRoute(R, d, ev, safe ? 16 : cfg.local ? clamp(end - pl(R).x, 13, rn(17, 30)) : rn(17, 30), first); if (!safe) { dressSwap(R, d, kind); if (d >= 4) dressSwap(R, d, pick(['spikes', 'small', 'boxes', 'saws'].filter(q => q !== kind && kind !== 'hexes').concat(kind === 'hexes' ? ['small'] : []))); }
        } else if (sec.auto) { kind = sec.auto; if (sec.auto === 'pads') padRoute(R, d, sec.n || 8); else if (sec.auto === 'stairs') padStairs(R, d, sec.n || 4); else rowRoute(R, d, sec.n || 14); dress(R, d, false); }
        else {
          if (S.dual) for (const q in ev) if (q !== 'jump') delete ev[q]; const E = S.dual ? { jump: 5, land: 5, plat: 0 } : Object.assign({}, EASY, ev), roofy = on.includes('grav') && (sec.ev ? ['ob', 'og', 'os', 'pb', 'ps', 'oD'].some(q => ev[q]) : 0) && (sec.roof || yes(0.6)); if (roofy) { R.roof = R.roofed = pick(ev.ob && d > 1 ? [7, 8, 8, 9] : [6, 7, 7, 8]); } kind = roofy ? 'roof' : 'hop';
          if (cfg.local) R.max = Math.max(12, end - pl(R).x - 6); hopRoute(R, d, E, safe ? ri(1, 2) : ri(2, 5), first); if (R.max && pl(R).x - R.x0 > 92) throw new Dead('too long'); if (sec.need && first && !lvl.objs.some(o => o.x > R.x0 && sec.need.includes(o.k))) throw new Dead('need'); if (roofy && !R.trace.some(q => q[3])) throw new Dead('no flip'); if (roofy && d > 1 && (ev.ob || 0) > 2 && !R.chain && k < 150) throw new Dead('no blue chain'); dress(R, d, safe);
          const sig = R.path.join(''); if (used.includes(sig)) throw new Dead('same'); R.sig = sig;
        }
      }, 260);
      if (!R) throw new Error('stuck in ' + mode + ' at ' + S.ps[0].x.toFixed(0) + ' ' + JSON.stringify(cfg.why)); used.push(R.sig); recent.push(kind); first = false; turn++;
    }
    if (sec.set === undefined) for (const k of ['dual', 'mini', 'mirror', 'grav']) if (!(sec.keep || '').includes(k)) { if (k === 'grav' && free()) continue; put1(k, false); }
  }
  if (S.dual) through('dF', s => !s.dual); if (S.ps[0].flip) through('gN', s => !s.ps[0].flip); for (const [a, b, f] of [['zM', 'zN', s => s.ps[0].mini], ['xR', 'xN', s => s.mirror]]) if (f(S)) through(b, s => !f(s));
  if (S.ps[0].mode !== 'cube') through('m0', s => s.ps[0].mode === 'cube');
  if (!part(R => { R.simple = true; adv(R, 0, 3); })) throw new Error('end');
  // the whole level again from the start, with 3 coins on the route
  const objs = lvl.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r, a: o.a })), r = PD.clone(S00), tr = []; let prev = false; const L2 = PD.build({ objs, mode: 'cube', speed: lvl.settings.speed });
  const play = (L, tr) => { const r = PD.newRun(L); let prev = false; for (const h of path) { for (let i = 0; i < every; i++) PD.step(r, L, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; if (tr) tr.push([r.ps[0].x, r.ps[0].y]); } let n = 0; while (!r.done && !r.dead && n++ < 9999) PD.step(r, L, { hold: false }); return r; }; void r; void prev;
  const a = play(L2, tr); if (!a.done) throw new Error('replay ' + a.dead + ' at ' + a.ps[0].x);
  for (const f of [0.3, 0.57, 0.83]) { let t = tr[Math.floor(tr.length * f)]; for (let i = 0; i < 60; i++) { const q = tr[Math.floor(tr.length * f) + i]; if (q && q[1] > 1.5) { t = q; break; } } objs.push({ k: 'c', x: Math.round(t[0] * 2) / 2, y: Math.round(t[1] * 2) / 2, r: 0, a: 0 }); }
  const L3 = PD.build({ objs, mode: 'cube', speed: lvl.settings.speed }), b = play(L3); if (!b.done || b.coins.size < 3) throw new Error('coins ' + b.coins.size);
  // another player may find another way: the bot does, so its falls must give you time as well
  if (!cfg.local) for (const e of [every, every + 3]) {
    const j = PD.solve(L3, { every: e, budget: 4e6 }); if (!j.ok) throw new Error('end: bot stuck'); const r = PD.newRun(L3); let prev = 0, far = 0, was = true;
    for (const h of j.path) for (let i = 0; i < e; i++) { PD.step(r, L3, { hold: !!h, press: !!h && !prev && i === 0 }); if (i === 0) prev = h; if (r.done || r.dead) break; const p = r.ps[0]; if (p.mode !== 'cube' && p.mode !== 'robot') { was = false; far = p.y; continue; } if (!p.grounded) far = was ? p.y : p.flip ? Math.min(far, p.y) : Math.max(far, p.y); if (p.grounded && !was && Math.abs(far - p.y) > 2.6) { const c = PD.clone(r); c.hold = false; for (let q = 0; q < (flipped(p, r.t) ? 0.26 : 0.74) * 240; q++) { PD.step(c, L3, { hold: false }); if (c.dead) throw new Error('end: blind jump on another way at ' + p.x.toFixed(0)); } } was = p.grounded; }
  }
  const kinds = [...new Set(objs.map(o => o.k))]; console.error(cfg.name.padEnd(16), 'diff', d0, 'len', L3.len, 'objects', objs.length, 'time', b.t.toFixed(0) + 's', 'uses', kinds.filter(k => !'B^swqcm0'.includes(k)).join(' '));
  return { name: cfg.name, diff: cfg.diff, song: cfg.song, bg: cfg.bg, ground: cfg.ground, rev: cfg.rev, look: looks.length ? looks : undefined, speed: lvl.settings.speed, data: PD.pack(objs) };
}

/* ---------------------------------------------------------------- the levels
 * No lessons and no words: every level quietly brings in something new. intro: 1 = its first try is calm (nothing to hit, or an easy one),
 * then it gets harder, then it is mixed with everything from the levels before. "with" = portals that switch on and off on the way. */
const c = (len, ev, o) => Object.assign({ mode: 'cube', len, ev }, o), m = (mode, len, o) => Object.assign({ mode, len }, o);
const LOOKS = { black: ['#1a0306', '#080103', '#ff2a3c'], red: ['#7a0d18', '#2a0408', '#ffc2c8'], dark: ['#0a0a0c', '#000000', '#b8bcc4'], grey: ['#4a4c52', '#141518', '#f2f4f8'], glow: ['#3c0610', '#100204', '#ff4a5c'] };
const demon = l => l.map(([mode, t, speed, set, o]) => Object.assign({ mode, len: Math.round(t * PD.SPEEDS[speed]), speed, set }, o, { ev: Object.assign({}, o.ev) }));
const only1 = (k, o) => Object.assign({ [k]: 20, plat: 0, land: 1 }, o), G1 = { with: 'grav', roof: 1 };
const LEVELS = [
  // new: jumping, platforms, rocket
  { name: 'First Steps', diff: 1, seed: 11, song: 'happy', bg: '#2f6bff', ground: '#1d3fa8', sections: [c(120, { plat: 2 }, { intro: 1 }), m('rocket', 90, { intro: 1 }), c(110, { plat: 5 })] },
  // new: yellow pad, yellow orb
  { name: 'Bounce Town', diff: 1, seed: 23, song: 'menu', bg: '#ff4fa8', ground: '#a52a6d', sections: [c(60, { plat: 3 }), c(70, { py: 25, plat: 3 }, { intro: 1, need: ['py'] }), m('rocket', 80), c(70, only1('oy'), { intro: 1, need: ['oy'] }), c(80, { oy: 4, py: 4, plat: 3 })] },
  // new: ball, slopes, pink orb
  { name: 'Roll Call', diff: 2, seed: 201, song: 'office', bg: '#e0a020', ground: '#8f6210', sections: [c(90, { oy: 2, py: 1, hill: 12 }, { intro: 1, need: ['/', '/g'] }), m('ball', 110, { intro: 1 }), c(60, only1('op', { oy: 5 }), { intro: 1, need: ['op'] }), m('rocket', 80), m('ball', 60), c(50, { op: 3, oy: 3, py: 2 })] },
  // new: saucer, pink pad
  { name: 'Sky Hopper', diff: 2, seed: 37, song: 'rpg', bg: '#18b8c9', ground: '#0d6f7a', sections: [c(80, { oy: 3, op: 2, py: 2 }), m('saucer', 120, { intro: 1 }), c(70, { pp: 25, plat: 3 }, { intro: 1, need: ['pp'] }), m('ball', 60), m('saucer', 70), c(50, { pp: 3, oy: 3 })] },
  // new: gravity (blue orb, blue pad, gravity portals)
  { name: 'Upside Town', diff: 2, seed: 223, song: 'mystery', bg: '#2f8fd0', ground: '#174f7a', sections: [c(60, { oy: 3, pp: 2 }), c(60, only1('ob'), { ...G1, intro: 1, need: ['ob'] }), m('rocket', 80, { with: 'grav', intro: 1 }), c(60, { pb: 30, plat: 0, land: 4 }, { ...G1, intro: 1, need: ['pb'] }), m('ball', 70, { ev: { grav: 4 } }), c(60, { ob: 4, pb: 3, oy: 2 }, G1)] },
  // new: wave
  { name: 'Zig Zag', diff: 3, seed: 41, song: 'chase', bg: '#7d3cff', ground: '#4a1fa6', sections: [c(80, { oy: 3, op: 2, py: 2 }), m('wave', 120, { intro: 1, d: -1 }), c(60, { ob: 3, pb: 2, oy: 2 }, G1), m('saucer', 70), m('wave', 90)] },
  // new: size portals
  { name: 'Shrink Ray', diff: 3, seed: 227, song: 'office', bg: '#d048b8', ground: '#7a1f6a', sections: [c(60, { oy: 3, pp: 2 }), c(70, { plat: 4 }, { with: 'mini', intro: 1, d: -1 }), m('rocket', 80, { with: 'mini', intro: 1 }), m('ball', 60, { with: 'mini' }), m('saucer', 70, { with: 'mini' }), c(60, { oy: 3, op: 2, py: 2 }, { with: 'mini' })] },
  // new: robot, red orb, red pad
  { name: 'Metal Legs', diff: 3, seed: 53, song: 'battle', bg: '#ff7a1a', ground: '#a8480a', sections: [c(60, { oy: 3, py: 2 }), m('robot', 120, { ev: { plat: 5 }, intro: 1, d: -1 }), c(60, only1('or'), { intro: 1, need: ['or'] }), m('wave', 70, { with: 'mini' }), c(50, { pr: 30, plat: 4 }, { intro: 1, need: ['pr'] }), m('robot', 80, { ev: { oy: 3, py: 2 } })] },
  // new: mirror portals
  { name: 'Looking Glass', diff: 4, seed: 229, song: 'mystery', bg: '#ff9d2e', ground: '#8a4f0f', sections: [c(70, { oy: 3, or: 2, py: 2 }), c(60, { oy: 2, plat: 4 }, { with: 'mirror', intro: 1, d: -1 }), m('rocket', 80, { with: 'mirror' }), m('robot', 70, { ev: { op: 2, pp: 2 } }), m('ball', 80, { with: 'mirror' }), m('saucer', 70, { with: 'mirror' })] },
  // new: spider, green orb
  { name: 'Web Walker', diff: 4, seed: 67, song: 'spooky', bg: '#3b2fc9', ground: '#221a80', sections: [c(70, { oy: 3, ob: 3, pb: 2 }, { with: 'grav' }), m('spider', 120, { intro: 1, d: -1 }), c(60, only1('og'), { ...G1, intro: 1, need: ['og'] }), m('wave', 80), m('spider', 70, { with: 'mini' }), c(60, { og: 3, ob: 2, oy: 3 }, G1)] },
  // new: faster speeds, black orb
  { name: 'Turbo Lane', diff: 4, seed: 83, song: 'chase', bg: '#e23b3b', ground: '#8f1f1f', sections: [c(70, { oy: 3, or: 2, py: 2 }), c(90, { oy: 3, pr: 2 }, { speed: 2, intro: 1 }), m('rocket', 110), c(60, only1('ok', { plat: 1 }), { intro: 1, need: ['ok'] }), m('ball', 90, { with: 'mirror' }), c(90, { oy: 3, ok: 2, op: 2, py: 2 }, { speed: 3 })] },
  // new: swing
  { name: 'Pendulum', diff: 4, seed: 71, song: 'mystery', bg: '#21a35b', ground: '#13663a', sections: [c(70, { op: 3, og: 3, ok: 2 }, { with: 'grav' }), m('swing', 130, { intro: 1, d: -1 }), m('robot', 70, { with: 'mini' }), m('spider', 60), m('swing', 90, { with: 'mini' }), c(50, { oy: 3, pr: 2 })] },
  // new: dash orb, orbs inside flying modes
  { name: 'Dash Signal', diff: 5, seed: 233, song: 'battle', bg: '#14a58a', ground: '#0a5f50', sections: [c(70, only1('od'), { intro: 1, d: -1, need: ['od'] }), m('rocket', 100, { ev: { orbs: 1 }, d: -1 }), c(80, { od: 4, oy: 3, op: 2, py: 2 }, { with: 'mini' }), m('saucer', 90, { ev: { orbs: 1 }, with: 'mirror' }), m('swing', 80, { ev: { orbs: 1 } }), c(60, { od: 3, ob: 3 }, { with: 'grav' })] },
  // new: dual, pads in the air
  { name: 'Double Vision', diff: 5, seed: 239, song: 'office', bg: '#8a4fd0', ground: '#4c2580', sections: [c(80, { oy: 3, od: 2, pp: 2, py: 2 }, { with: 'mini' }), m('rocket', 110, { with: 'dual', intro: 1, d: -1 }), m('ball', 80, { ev: { orbs: 2, pads: 2 } }), m('wave', 80, { with: 'dual' }), m('rocket', 90, { ev: { pads: 1, orbs: 1 }, with: 'mirror' }), m('saucer', 80, { with: 'dual mini' })] },
  // new: teleport orb, spider orb. All eight modes in one level
  { name: 'All Eight', diff: 5, seed: 101, song: 'battle', bg: '#14141f', ground: '#2a2a44', sections: [c(60, only1('ot', { plat: 1 }), { intro: 1, d: -1, need: ['ot'] }), m('rocket', 70, { ev: { orbs: 1, pads: 1 }, with: 'mirror' }), m('ball', 60, { ev: { orbs: 1, pads: 1 } }), m('saucer', 70, { ev: { orbs: 1 }, with: 'mini' }), c(60, only1('os'), { ...G1, need: ['os'] }), m('wave', 60, { with: 'mini grav' }), m('robot', 70, { ev: { oy: 3, ot: 2, pr: 2 } }), m('spider', 60, { ev: { pads: 2, grav: 2 }, with: 'mirror' }), m('swing', 70, { ev: { orbs: 1 }, with: 'mini' }), c(50, { od: 3, op: 3 })] },
  // everything mixed
  { name: 'Mirror Maze', diff: 5, seed: 131, song: 'mystery', bg: '#0f6f7f', ground: '#083e48', sections: [c(90, { oy: 3, ok: 2, op: 2, py: 2 }, { with: 'mirror' }), m('saucer', 80, { ev: { orbs: 1, pads: 1 }, with: 'mirror grav' }), m('ball', 80, { ev: { orbs: 2, pads: 1, grav: 1 }, with: 'mirror mini' }), m('rocket', 90, { ev: { orbs: 1 }, with: 'mirror mini' }), c(70, { ob: 3, og: 3, pb: 2, os: 2 }, { with: 'mirror grav', speed: 2 }), m('wave', 70, { with: 'mirror mini' })] },
  { name: 'Night Shift', diff: 5, seed: 113, song: 'horror', bg: '#1b1036', ground: '#3a2066', speed: 2, sections: [c(80, { oy: 3, or: 3, ot: 2, pr: 2 }, { with: 'mini' }), m('wave', 90, { ev: { orbs: 1 }, with: 'grav mini' }), m('spider', 80, { ev: { pads: 2, grav: 1 }, with: 'mini' }), m('swing', 90, { ev: { orbs: 1 }, speed: 3 }), m('rocket', 90, { ev: { orbs: 1, pads: 1 }, with: 'dual grav', speed: 2 }), c(60, { od: 3, ob: 3, pb: 2 }, { with: 'grav mirror' })] },
  { name: 'Tiny Terror', diff: 6, seed: 137, song: 'chase', bg: '#a01840', ground: '#560b22', sections: [c(90, { oy: 3, op: 2, od: 2, pp: 2, py: 2 }, { with: 'mini mirror' }), m('rocket', 90, { ev: { orbs: 1 }, with: 'mini grav' }), m('robot', 80, { ev: { oy: 2, ob: 2, og: 2, pb: 1 }, with: 'mini grav' }), m('wave', 90, { ev: { orbs: 1 }, with: 'mini dual' }), m('ball', 80, { ev: { orbs: 2, pads: 1 }, with: 'mini', speed: 2 }), m('saucer', 80, { ev: { orbs: 1, pads: 1 }, with: 'mini mirror grav' }), c(60, { or: 3, ot: 2, py: 2 }, { with: 'mini' })] },
  // the two big ones. Made part by part (sec = seconds): "set" = the portals that are on
  // the two big ones. [mode, seconds, speed, portals that are on, ...]
  { name: 'Final Pulse', diff: 6, local: 1, rev: 3, seed: 127, song: 'battle', bg: '#1a0306', ground: '#080103', speed: 0, sections: demon([
    ['rocket', 3.2, 0, '', { styles: ['stairs'], intro: 1, look: 'black' }], ['rocket', 1.4, 0, 'grav', { styles: ['stairs'] }], ['rocket', 3, 3, '', { styles: ['chains'], straight: 1, look: 'glow' }],
    ['cube', 2.7, 1, '', { auto: 'pads', n: 6 }], ['rocket', 2, 1, '', { styles: ['cave', 'tube'], look: 'black' }], ['rocket', 2, 1, 'grav', { styles: ['tube'] }], ['rocket', 2.4, 1, 'mini', { styles: ['tube', 'cave'] }],
    ['ball', 8, 1, '', { swap: ['hexes'], look: 'red' }], ['ball', 3, 1, '', { auto: 'row', n: 15, look: 'glow' }],
    ['cube', 2.5, 1, '', { auto: 'pads', n: 4, look: 'black' }], ['rocket', 1.6, 1, '', { styles: ['specks'], straight: 1 }], ['ball', 2.4, 1, '', { swap: ['teeth', 'spikes'] }], ['saucer', 1.6, 1, '', { styles: ['specks'] }], ['cube', 1.7, 1, '', { ev: { op: 2 } }], ['wave', 1.8, 1, '', { styles: ['teeth', 'specks'], zig: 'small' }],
    ['cube', 1.4, 1, '', { ev: { op: 9 } }], ['rocket', 1.6, 1, '', { styles: ['specks'], look: 'dark' }], ['rocket', 1.4, 1, 'mini', { styles: ['specks', 'saws'], look: 'grey' }], ['wave', 1.8, 1, 'mini', { styles: ['saws', 'sawtunnel'], look: 'dark' }], ['wave', 1.6, 1, '', { styles: ['specks', 'stalks'], look: 'grey' }],
    ['saucer', 2.4, 1, 'grav', { styles: ['saws', 'specks'], ev: { orbs: 1 }, look: 'dark' }], ['saucer', 2.6, 1, 'mini', { styles: ['saws', 'specks'], ev: { orbs: 1 }, look: 'grey' }],
    ['rocket', 4.6, 3, '', { styles: ['columns'], straight: 1, look: 'red' }], ['rocket', 1.6, 2, '', { styles: ['jaws'], straight: 1 }], ['rocket', 2.8, 3, '', { styles: ['columns'], look: 'black' }],
    ['cube', 3.6, 2, '', { ev: { oy: 5, ob: 5 }, with: 'grav', roof: 1, look: 'glow' }], ['saucer', 3.4, 2, '', { styles: ['pillars'], look: 'red' }], ['saucer', 2.4, 3, '', { styles: ['saws', 'sawtunnel'] }],
    ['cube', 5.4, 1, '', { ev: { op: 4, oy: 5, ob: 4, plat: 3 }, with: 'grav', look: 'glow' }], ['cube', 3, 1, '', { auto: 'stairs', n: 4, look: 'dark' }],
    ['saucer', 2, 0, '', { styles: ['saws'], ev: { orbs: 1 }, look: 'red' }], ['rocket', 2.4, 0, '', { styles: ['tube'], look: 'glow' }], ['rocket', 2, 0, 'mini', { styles: ['tube'] }], ['rocket', 2.4, 2, '', { styles: ['tube', 'teeth'], ev: { orbs: 1 } }], ['rocket', 1.2, 2, '', { styles: ['jaws'], straight: 1, look: 'black' }],
    ['ball', 2.8, 2, 'mini', { swap: ['hexes', 'boxes'], ev: { orbs: 5 }, look: 'red' }], ['saucer', 2.7, 2, 'grav', { styles: ['pillars', 'columns'], ev: { orbs: 1 } }], ['wave', 3, 1, '', { styles: ['pillars', 'arrows'], look: 'black' }],
    ['rocket', 3, 2, '', { styles: ['cave', 'steps'], ev: { orbs: 1 }, look: 'dark' }], ['cube', 3, 1, 'mini', { ev: { op: 4, oy: 4, ob: 3, pb: 3 }, with: 'grav', roof: 1, look: 'glow' }], ['rocket', 2.3, 1, '', { styles: ['pillars'], ev: { orbs: 1 }, look: 'red' }], ['rocket', 1.6, 2, 'mini', { styles: ['columns'], straight: 1 }], ['ball', 3.8, 2, '', { swap: ['towers', 'boxes', 'bumps'] }], ['cube', 1.5, 1, '', { ev: { oy: 5 }, look: 'black' }]
  ]) },
  { name: 'GRIEF', diff: 6, local: 1, rev: 2, seed: 151, song: 'horror', bg: '#1a0306', ground: '#080103', speed: 2, sections: demon([
    ['wave', 2.3, 2, 'mini', { styles: ['triangles', 'tube'], intro: 1, look: 'black' }], ['wave', 1.6, 2, '', { styles: ['teeth', 'jaws'], zig: 'small' }], ['wave', 1.5, 2, 'mini', { styles: ['triangles'] }], ['rocket', 1.2, 2, '', { styles: ['jaws'], straight: 1, look: 'glow' }], ['wave', 2.4, 2, '', { styles: ['diamonds', 'triangles'], zig: 'cross' }], ['wave', 2.8, 3, '', { styles: ['diamonds', 'jaws'], zig: 'small' }], ['wave', 1.2, 2, 'mini', { styles: ['teeth'], zig: 'small' }], ['wave', 1.5, 2, '', { styles: ['triangles'], zig: 'cross' }], ['wave', 1.9, 2, 'mini', { styles: ['triangles', 'diamonds'] }], ['wave', 5.8, 3, '', { styles: ['jaws'], zig: 'small', look: 'red' }],
    ['wave', 7, 2, 'mini', { styles: ['tube'], look: 'grey' }], ['wave', 6, 2, 'mini', { styles: ['tube', 'arrows'], look: 'black' }], ['wave', 5, 2, 'mini', { styles: ['tube'], look: 'dark' }], ['wave', 4.5, 2, 'mini', { styles: ['tube', 'diamonds'], zig: 'cross', look: 'glow' }],
    ['cube', 3.2, 1, '', { ev: { op: 4, ob: 4, oy: 4 }, with: 'grav', roof: 1, look: 'dark' }], ['rocket', 2, 2, '', { styles: ['cave'] }],
    ['wave', 4.2, 2, '', { styles: ['saws', 'arrows'], ev: { orbs: 1 }, look: 'glow' }], ['wave', 2, 2, 'mini', { styles: ['triangles', 'diamonds'], look: 'red' }], ['rocket', 3.6, 2, 'grav', { styles: ['saws', 'jaws'] }], ['cube', 1.6, 1, '', { ev: { ob: 0 }, look: 'dark' }],
    ['wave', 3.4, 1, 'dual', { styles: ['tube', 'teeth'], look: 'black' }], ['rocket', 2.4, 1, 'dual', { styles: ['spikes', 'specks'] }], ['wave', 3, 2, 'mini', { styles: ['tube', 'triangles'], look: 'glow' }], ['wave', 2.2, 1, 'dual', { styles: ['arrows', 'tube'] }], ['rocket', 2.3, 2, '', { styles: ['cave', 'stalks'], look: 'black' }], ['wave', 2.3, 2, 'grav', { styles: ['tube'] }], ['saucer', 1.8, 1, '', { styles: ['saws', 'stalks'], ev: { orbs: 1 } }], ['wave', 2.4, 2, '', { styles: ['jaws'], zig: 'small', look: 'dark' }],
    ['ball', 3, 2, '', { swap: ['spikes', 'teeth'], ev: { orbs: 5 }, look: 'black' }], ['rocket', 3.2, 2, '', { styles: ['saws', 'columns'], ev: { orbs: 1 }, look: 'grey' }], ['wave', 2, 2, '', { styles: ['specks'], zig: 'small' }], ['rocket', 1.2, 2, '', { styles: ['saws'], look: 'red' }], ['wave', 1.6, 2, '', { styles: ['diamonds'], look: 'grey' }],
    ['cube', 6, 1, 'dual', { look: 'black' }], ['rocket', 3.2, 2, '', { styles: ['columns', 'jaws'], look: 'glow' }], ['wave', 2.3, 1, '', { styles: ['pillars', 'tube'] }], ['saucer', 4, 1, 'mini', { styles: ['pillars', 'saws'], ev: { orbs: 1 } }], ['cube', 2.4, 1, '', { ev: { oy: 4, ob: 4, op: 2 }, with: 'grav', roof: 1, look: 'black' }], ['ball', 2, 2, '', { swap: ['boxes', 'saws'], ev: { orbs: 3 } }], ['cube', 2, 1, '', { ev: { oy: 4, op: 2 } }], ['wave', 1.8, 2, '', { styles: ['triangles', 'saws'], look: 'glow' }], ['cube', 2.6, 1, 'dual', { look: 'black' }],
    ['wave', 4.2, 2, 'mini', { styles: ['tube', 'teeth'], look: 'grey' }], ['rocket', 1.4, 2, '', { styles: ['stalks'], look: 'black' }], ['ball', 2, 1, 'mini', { swap: ['spikes', 'saws'], ev: { orbs: 3 }, look: 'red' }], ['wave', 1.4, 2, 'grav', { styles: ['saws', 'triangles'] }], ['cube', 2.5, 2, '', { ev: { od: 3, oy: 2, hill: 2 }, look: 'dark' }], ['rocket', 2, 2, '', { styles: ['jaws', 'pillars'], look: 'grey' }], ['wave', 4, 2, '', { styles: ['tube', 'arrows', 'triangles'] }], ['rocket', 1.5, 2, '', { styles: ['jaws'], straight: 1 }], ['wave', 2, 2, '', { styles: ['diamonds', 'tube'] }], ['saucer', 1.2, 1, '', { styles: ['pillars'] }],
    ['ball', 2.7, 2, '', { swap: ['towers', 'boxes'], ev: { orbs: 4 }, look: 'dark' }], ['saucer', 2.3, 1, 'grav', { styles: ['stalks', 'pillars'], ev: { orbs: 1 }, look: 'glow' }], ['wave', 3.7, 2, '', { styles: ['tube', 'steps'], look: 'dark' }], ['rocket', 3.3, 2, 'mini', { styles: ['stalks', 'jaws'], look: 'glow' }], ['ball', 1.8, 1, '', { swap: ['towers'] }], ['rocket', 3.2, 2, '', { styles: ['cave', 'stalks'], look: 'dark' }], ['wave', 6.8, 2, 'mini', { styles: ['tube', 'teeth', 'diamonds'], look: 'black' }]
  ]) }
];
LEVELS.forEach((L, i) => { if (L.local) return; for (const q of L.sections) if (q.mode === 'cube' || q.mode === 'robot') q.len = Math.round(q.len * 1.35); if (i > 1) for (const q of L.sections) { const m0 = q.mode; if (!q.intro && (m0 === 'cube' || m0 === 'robot' || m0 === 'ball' || m0 === 'spider')) q.ev = Object.assign({ hill: m0 === 'ball' || m0 === 'spider' ? 2 : 3 }, q.ev); } });
const write = process.argv[2] === '--write', names = process.argv.slice(write ? 3 : 2), out = [];
for (const L of LEVELS) { if (names.length && !names.includes(L.name)) continue; const t = Date.now(); let lv = null; for (let k = 0; k < 40 && !lv; k++) { try { lv = make(Object.assign({}, L, { seed: L.seed + k * 1000, why: {} })); } catch (e) { if (process.env.LOUD) console.error('  retry', L.name, e.message.slice(0, 260)); if (!/stuck|portal|end|replay|coins/.test(e.message)) throw e; } } if (!lv) { console.error('GAVE UP', L.name); process.exitCode = 1; continue; } out.push(lv); console.error('   ' + ((Date.now() - t) / 1000).toFixed(1) + 's'); }
if (write) { if (out.length !== (names.length || LEVELS.length)) throw new Error('some levels are missing'); const f = path_.join(__dirname, '../js/fizz-kit18.js'), A = fs.readFileSync(f, 'utf8').split('\n'), i = A.findIndex(l => l.startsWith('  const BUILTIN = [')); const now = names.length ? JSON.parse(A[i].slice(18).trim().replace(/;$/, '')) : []; for (const l of out) { const q = now.findIndex(x => x.name === l.name); if (q >= 0) now[q] = l; else now.push(l); } A[i] = '  const BUILTIN = ' + JSON.stringify(now) + ';'; fs.writeFileSync(f, A.join('\n')); console.error('written', (A[i].length / 1024).toFixed(0) + ' KB'); } else console.log(JSON.stringify(out));
