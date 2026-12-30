// Makes the ready-made Pulse Dash levels.
//
// It PLAYS FIRST and BUILDS SECOND: a player jumps / flies a route to a beat (clicking real orbs, pads and portals on the way),
// then obstacles are built around that route in lots of different styles. Every part is then checked:
//   1) the route still works  2) every click and let-go still works a bit early or a bit late  3) no orb on the route is a trap
//
// Run: node tools/pulse-levels.js > /tmp/levels.json          (all levels)
//      node tools/pulse-levels.js "Level name" > /tmp/one.json (one level)
//      node tools/pulse-levels.js --write                      (all levels, straight into js/fizz-kit18.js)
const fs = require('fs'), path_ = require('path');
const Fizz = { Kit: { def() {} } }; globalThis.Fizz = Fizz; require('../js/fizz-kit18.js'); const PD = Fizz.Kit18;
const DT = 1 / 240;
let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), rn = (a, b) => a + rnd() * (b - a), yes = p => rnd() < p, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const weighted = o => { const e = Object.entries(o).filter(q => q[1] > 0); let k = rnd() * e.reduce((a, q) => a + q[1], 0); for (const q of e) { k -= q[1]; if (k <= 0) return q[0]; } return e[e.length - 1][0]; };
const EVERY = [0, 18, 16, 14, 12, 11, 10];           // how long one "moment" is, in 1/240 s: easier = longer = more forgiving
const CLEAR = [0, 2.1, 1.75, 1.45, 1.2, 1.05, 0.95]; // empty space kept around the route in flying modes
const TALL = 7;

/** adds an object to a built level */
function put(G, k, x, y, r, a) {
  x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; const id = k + x + ',' + y; if (G.have.has(id)) return null; if ('B^swq'.includes(k)) for (const z of 'B^swq') if (z !== k && G.have.has(z + x + ',' + y)) return null; G.have.add(id);
  const o = PD.build({ objs: [{ k, x, y, r: r || 0, a: a || 0 }] }).objs[0]; o.id = G.id++; G.lvl.objs.push(o);
  const x0 = Math.floor((o.box ? o.box[0] : o.x - 1) / 4), x1 = Math.floor((o.box ? o.box[2] : o.x + 2) / 4); for (let b = x0; b <= x1; b++) { if (!G.lvl.cols.has(b)) G.lvl.cols.set(b, []); G.lvl.cols.get(b).push(o); } return o;
}
function undo(G, n) { while (G.lvl.objs.length > n) { const o = G.lvl.objs.pop(); G.have.delete(o.k + o.x + ',' + o.y); for (const l of G.lvl.cols.values()) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } } }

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
  R.plat = null; wait(pick([-3, 0, 3, 6])); if (pl(R).grounded) return;
  if (k === 'ot') { const up = pick([2, 3]); orbHere(R, 'ot', 0, up); adv(R, 1); adv(R, 0); const h = Math.floor(pl(R).y - 0.1); if (h >= 1 && !pl(R).flip) R.plat = { h, on: false }; untilDown(R); return; }
  if (k === 'od' || k === 'oD') { orbHere(R, k, d > 3 && !R.roof && pl(R).y < 5 ? pick([0, 0, 1]) : 0); const y0 = pl(R).y; adv(R, 1, beat(G, ri(2, 4))); if (Math.abs(pl(R).y - y0) > 6) throw new Dead('far'); adv(R, 0); return air(R, d, Object.assign({}, ev, { od: 0, oD: 0 }), depth + 1); }
  // green swoops away from the new "down" first: be high enough to show the whole curve
  const room = () => { const p = pl(R); return p.flip ? R.roof - p.y - PD.size(p) : p.y; };
  if (k === 'og' && room() < 2.6 && depth < 2) { orbHere(R, 'oy'); adv(R, 1); adv(R, 0); wait(pick([-3, 0, 3])); if (pl(R).grounded) throw new Dead('low'); }
  orbHere(R, k); adv(R, 1, robot ? 1 : 1); adv(R, 0);
  if (k === 'og') { let q = 0; while (fallSpeed(pl(R)) < 0) { const p = pl(R); if ((p.flip ? p.y : R.roof - p.y - PD.size(p)) < 0.15) throw new Dead('green too low'); adv(R, 0); if (++q > 40) throw new Dead('float'); } }
  if (k === 'ok' || k === 'os') { untilDown(R); return; }
  if (k === 'ob' || k === 'og') { untilDown(R); return; }
  air(R, d, ev, depth + 1);
}
function hopRoute(R, d, ev, moves, first) {
  const G = R.G; let n = 0; adv(R, 0, beat(G, first ? 3 : 1));
  const gap = () => { const t = pick(d > 3 ? [0.5, 1, 1, 1.5, 2] : d > 1 ? [1, 1.5, 2, 3] : [1.5, 2, 2, 2.5, 3]); adv(R, 0, beat(G, t)); };
  while (n++ < moves) {
    if (!standing(R)) { R.plat = null; untilDown(R); }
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
  const G = R.G; adv(R, 0, beat(G, first ? 3 : 1)); let flips = 0, guard = 0;
  while (pl(R).x - R.x0 < len) {
    if (++guard > 40) throw new Dead('guard'); if (!standing(R)) { R.plat = null; untilDown(R); }
    adv(R, 0, beat(G, pick(d > 3 ? [0.5, 1, 1, 1.5, 2, 2.5] : [1.5, 2, 2.5, 3, 4])));
    const p = pl(R), H = p.ceil, spider = p.mode === 'spider', w = { swap: 6, mid: d > 1 ? 4 : 0, orb: spider ? 0 : (ev.orbs || 0), pad: ev.pads || 0, grav: ev.grav || 0 }, k = weighted(w); flips++;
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
function flyRoute(R, d, ev, len, first) {
  const G = R.G, H = pl(R).ceil || 10, s0 = PD.size(pl(R)), lo = 1.3, hi = H - s0 - 1.3; let target = clamp(pl(R).y, lo, hi), next = 0, hold = false, rest = 0, special = pl(R).x + rn(4, 9), t = 0;
  if (first) target = 4.5;
  while (pl(R).x - R.x0 < len) {
    const p = pl(R); t++;
    if (t > next) { const big = d > 3 ? rn(2.2, 5.5) : d > 1 ? rn(1.8, 4) : rn(1.2, 3), up = target > (lo + hi) / 2 ? yes(0.22) : yes(0.78); target = clamp(target + (up ? big : -big), lo, hi); if (R.S.dual) target = clamp(target, lo, H / 2 - 1.4); next = t + beat(G, pick(d > 3 ? [2, 2.5, 3, 4] : [3, 4, 5])); }
    const lead = p.mode === 'rocket' ? 0.24 : p.mode === 'swing' ? 0.2 : p.mode === 'saucer' ? 0.12 : 0.05, up = p.y + p.vy * lead < target;
    if (p.x > special && (ev.orbs || ev.pads) && !R.S.dual && !hold) {
      special = p.x + rn(9, 17);
      if (ev.pads && (!ev.orbs || yes(0.4)) && p.mode !== 'wave' && !p.flip && p.vy < 0) { let q = 0; while (!(pl(R).vy < 0 && pl(R).y % 1 < 0.28 && pl(R).y > 1.5)) { adv(R, 0); if (++q > 14) break; } if (q <= 14) { const p2 = pl(R), y = Math.floor(p2.y); const x = Math.floor(p2.x + PD.size(p2)); put(G, pick(['pp', 'py']), x, y); put(G, 'B', x, y - 1); adv(R, 0, 2); if (!pl(R).hit || R.S.t - pl(R).hit.t > 0.3) throw new Dead('air pad'); continue; } }
      if (ev.orbs) { const kinds = p.mode === 'wave' ? ['ob'] : p.mode === 'rocket' ? ['oy', 'op', 'ob', 'ob', 'od'] : ['oy', 'or', 'ob', 'od']; const k = pick(kinds); if (R.S.hold) adv(R, 0, 2); orbHere(R, k); adv(R, 1, k === 'od' ? beat(G, 2) : 1); adv(R, 0, 1); hold = false; continue; }
    }
    if (p.mode === 'rocket' || p.mode === 'wave') { const w = p.flip ? !up : up; if (w !== hold && rest <= 0) { hold = w; rest = d > 3 ? 1 : 2; } rest--; adv(R, hold); }
    else if (p.mode === 'saucer') { const need = p.flip ? !up : up; if (need && (fallSpeed(p) > 1 || p.grounded) && rest <= 0) { adv(R, 1); adv(R, 0); rest = 1; } else { rest--; adv(R, 0); } }
    else { if (p.flip !== up && rest <= 0) { adv(R, 1); adv(R, 0); rest = d > 3 ? 1 : 2; } else { rest--; adv(R, 0); } }
  }
  if (R.S.hold) adv(R, 0, 1);
}

/* ---------------------------------------------------------------- building around the route */
function clearOf(R) {
  const cols = new Map(); for (const q of R.trace) { const c = Math.floor(q[0]); if (!cols.has(c)) cols.set(c, []); cols.get(c).push(q); }
  /** is this box away from the route by at least c? */
  const clear = (x0, y0, x1, y1, c) => { const cx = Math.min(c, 0.8); for (let b = Math.floor(x0 - cx - 1); b <= Math.floor(x1 + cx); b++) for (const q of cols.get(b) || []) if (q[0] < x1 + cx && q[0] + q[2] > x0 - cx && q[1] < y1 + c && q[1] + q[2] > y0 - c) return false; return true; };
  const at = x => { let lo = 99, hi = -99; for (const b of [Math.floor(x) - 1, Math.floor(x)]) for (const q of cols.get(b) || []) if (q[0] < x + 1 && q[0] + q[2] > x) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1] + q[2]); } return lo > 90 ? null : [lo, hi]; };
  return { clear, at };
}
/** corridors: each style builds something different */
const STYLE = {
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
  const B = { x0: Math.ceil(R.x0 + (R.first ? 7 : R.calm ? 5 : 2)), x1: Math.floor(pl(R).x - 1), H, c: CLEAR[d] * (wave ? 0.62 : R.swap ? 0.55 : 1), q };
  B.free = (x, y, w, h, c) => q.clear(x, y, x + w, y + h, c);
  B.below = (c, h) => { const a = q.at(c); return a ? h + 0.5 < (a[0] + a[1]) / 2 : h < H / 2; };
  B.block = (x, y, c) => x >= B.x0 && x < B.x1 && y >= 0 && y < H && B.free(x, y, 1, 1, c) && put(G, 'B', x, y);
  /** the closest place above (s = 1) or below (s = -1) the route where a w x h thing still fits */
  B.edge = (x, w, h, s, extra) => { let lo = 99, hi = -99; for (let i = 0; i < w; i++) { const a = q.at(x + i); if (a) { lo = Math.min(lo, a[0]); hi = Math.max(hi, a[1]); } } if (lo > 90) return null; for (let n = 0; n < 9; n++) { const y = s > 0 ? Math.ceil(hi + 0.2) + n : Math.floor(lo - 0.2) - h - n; if (y < 0 || y + h > H) return null; if (x + w < B.x1 && x >= B.x0 && B.free(x, y, w, h, B.c + (extra || 0))) return y; } return null; };
  B.saw = (k, x, s) => { const y = B.edge(x, 1, 1, s, k === 'w' ? 0.4 : 0); if (y !== null && yes(0.95)) put(G, k, x, y); };
  B.tip = x => { for (const s of [1, -1]) { const a = q.at(x); if (!a) return; for (let n = 0; n < 9; n++) { const y = s > 0 ? Math.floor(a[1]) + n : Math.floor(a[0]) - n; if (G.have.has('B' + x + ',' + y)) { const y2 = y - s; if (B.free(x, y2, 1, 1, Math.max(0.35, B.c * 0.6)) && !G.have.has('B' + x + ',' + y2)) put(G, '^', x, y2, s > 0 ? 2 : 0); break; } } } };
  B.stalk = (x, s) => { const y = B.edge(x, 1, 1, s); if (y === null) return; put(G, '^', x, y, s > 0 ? 2 : 0); for (let h = y + s; h >= 0 && h < H; h += s) put(G, 'B', x, h); };
  B.island = (x, w, h, s) => { const y = B.edge(x, w, h, s, 0.5); if (y === null) return; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(G, 'B', x + i, y + j); for (let i = 0; i < w; i++) { if (y + h < H && B.free(x + i, y + h, 1, 1, 0.5)) put(G, '^', x + i, y + h); if (y > 0 && B.free(x + i, y - 1, 1, 1, 0.5)) put(G, '^', x + i, y - 1, 2); } };
  B.rows = a => { for (let c = B.x0; c < B.x1; c++) { if (!yes(a)) continue; for (const [y, r] of [[0, 0], [H - 1, 2]]) if (!G.have.has('B' + c + ',' + y) && B.free(c, y, 1, 1, Math.max(0.6, B.c * 0.7))) put(G, yes(0.8) ? '^' : 's', c, y, r); } };
  return B;
}
/** cube, robot (and the surfaces for ball and spider): spikes under your jumps, things over your head */
function dress(R, d, safe) {
  const G = R.G, B = builder(R, d), q = B.q, roof = R.roofed, m = [0, 0.75, 0.6, 0.5, 0.4, 0.32, 0.28][d]; B.H = 13;
  const occupied = (c, y) => G.have.has('B' + c + ',' + y), pad = c => G.lvl.objs.some(o => PD.KINDS[o.k].pad && Math.abs(o.x - c) < 1.6);
  // what holds platforms up: pillars, nothing, or a few legs
  const how = pick(['solid', 'float', 'legs', 'float']); for (const [c, y, f] of R.plats) { if (f || how === 'float') continue; if (how === 'legs' && c % 3) continue; for (let h = y - 1; h >= 0; h--) if (q.clear(c, h, c + 1, h + 1, 0.15)) put(G, 'B', c, h); else break; }
  if (safe) return;
  // the floor and the ceiling: groups of spikes where you are in the air
  for (const top of roof ? [false, true] : [false]) {
    let run = []; const flush = () => {
      if (!run.length) return; const long = run.length > 5, max = [0, 1, 2, 3, 3, 4, 4][d]; let use = run;
      if (!long) { const n = Math.min(run.length, yes(0.35) && max > 1 ? max - 1 : max), a = Math.floor((run.length - n) / 2); use = run.slice(a, a + n); }
      const what = long ? pick(['^', '^', 's', 'mix']) : pick(d < 2 ? ['^', 's'] : ['^', '^', '^', 's', 'block', 'q', 'mix']); use.forEach((c, i) => { const y = top ? roof - 1 : 0, r = top ? 2 : 0; if (what === 'block' && !long && q.clear(c, y, c + 1, y + 1, m * 0.8)) { put(G, 'B', c, y); } else if (what === 'q' && q.clear(c, y, c + 1, y + 1, m)) put(G, 'q', c, y); else put(G, what === 's' || (what === 'mix' && i % 2) ? 's' : '^', c, y, r); }); run = [];
    };
    for (let c = B.x0; c < B.x1; c++) { const y = top ? roof - 1 : 0, ok = !occupied(c, y) && !pad(c) && q.clear(c + 0.3, y, c + 0.7, y + 0.6, m * 0.6) && (top ? occupied(c, roof) : true); if (ok) run.push(c); else flush(); } flush();
  }
  // over your head (from "Hard" on)
  if (d >= 3 && !roof) for (let c = B.x0 + 2; c < B.x1 - 3; c += ri(5, 11)) { const k = pick(['w', 'q', 'slab', 'slab', 'spikes', 'none']), a = q.at(c); if (!a) continue; const y = Math.ceil(a[1] + 0.9 + rnd() * 1.2), w = ri(2, 5); if (y > 11) continue;
    if (k === 'w' && q.clear(c - 0.5, y - 0.5, c + 1.5, y + 1.5, 0.45)) put(G, 'w', c, y); else if (k === 'q' && q.clear(c, y, c + 1, y + 1, 0.4)) put(G, 'q', c, y);
    else if ((k === 'slab' || k === 'spikes') && q.clear(c, y - 1, c + w, y + 1, 0.4)) for (let i = 0; i < w; i++) { put(G, 'B', c + i, y); if (k === 'spikes') put(G, '^', c + i, y - 1, 2); } }
  // spikes on platforms, where you have already jumped off or not landed yet
  if (d >= 3) for (const [c, y, f] of R.plats) { const yy = f ? y - 1 : y + 1; if (yes(0.3) && !occupied(c, yy) && !pad(c) && q.clear(c + 0.25, yy, c + 0.75, yy + 0.6, 0.35)) put(G, '^', c, yy, f ? 2 : 0); }
}
const SWAPSTYLE = {
  spikes(B, R) { B.surf('^', 1); }, small(B) { B.surf('s', 1); B.mid('q', 5); }, bumps(B) { B.bumps(2, 1); }, saws(B) { B.mid('w', 5); B.surf('^', 0.4); }, towers(B) { B.bumps(1, 3); B.surf('s', 0.5); }, teeth(B) { B.surf('teeth', 1); }, boxes(B) { for (let c = B.x0 + 1; c < B.x1 - 2; c += ri(4, 7)) B.island(c, ri(2, 3), ri(1, 2), pick([1, -1])); B.surf('^', 0.5); }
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
  const G = { lvl, have: new Set(), id: 1, every, portals: 0 }; let S = PD.newRun(lvl); const S00 = PD.clone(S); let path = []; const used = [], recent = [];
  const part = (fn, tries) => { // tries things until one is good
    for (let k = 0; k < (tries || 160); k++) { const n = lvl.objs.length, R = { G, S: PD.clone(S), path: [], trace: [], plats: [], x0: S.ps[0].x, max: 46, H: S.ps[0].ceil || 10 };
      try { if (fn(R, k) === false) throw new Dead('no'); const P = R.path, until = R.S.ps[0].x - 0.4 - PD.SPEEDS[4] * every / 240; const t = PD.clone(S); let prev = !!t.hold; for (const h of P) { for (let i = 0; i < every; i++) PD.step(t, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; t.hold = prev; if (t.dead) throw new Dead('blocked ' + t.dead); } if (Math.abs(t.ps[0].y - R.S.ps[0].y) > 0.01) throw new Dead('different'); if (!R.simple && !R.first && idle(P, S.ps[0].x, until)) throw new Dead('too easy'); if (!R.simple && !fair(lvl, S, P, every, until, R.x0)) throw new Dead('unfair'); S = t; path = path.concat(P); return R; } catch (e) { if (!(e instanceof Dead)) throw e; cfg.why = cfg.why || {}; cfg.why[e.message] = (cfg.why[e.message] || 0) + 1; undo(G, n); } }
    return null;
  };
  /** can you get through by doing nothing, or by just holding the button? Then it is not a real part. */
  const idle = (P, x0, until) => { for (const h of [false, true]) { const r = PD.clone(S); let first = h && !r.hold; while (!r.dead && r.ps[0].x < until) { PD.step(r, lvl, { hold: h, press: first }); first = false; } if (!r.dead) return true; } return false; };
  const free = () => S.ps[0].mode === 'cube' || S.ps[0].mode === 'robot';
  /** goes through a portal and settles down */
  const through = (k, check) => { const ok = part(R => { R.simple = true; R.nudge = 0; if (yes(0.4)) adv(R, 0, 1); steer(R, 1); tallPortal(R, k); let q = 0; while (!check(R.S)) { steer(R, 1); if (++q > 60) throw new Dead('portal'); } if (['cube', 'robot', 'ball', 'spider'].includes(pl(R).mode)) { if (R.S.hold) adv(R, 0); untilDown(R); if (pl(R).mode === 'cube' || pl(R).mode === 'robot') { let z = 0; while (pl(R).y > 0.01) { adv(R, 0); if (++z > 80) throw new Dead('high'); } } } else steer(R, 3); }, 60); if (!ok) throw new Error('portal ' + k + ' ' + JSON.stringify(cfg.why)); };
  /** keeps flying straight */
  const steer = (R, n) => { for (let i = 0; i < n; i++) { const p = pl(R); if (!FLY.includes(p.mode)) { adv(R, 0); continue; } const mid = R.S.dual ? 2.6 : 4.5, up = p.y + p.vy * (p.mode === 'wave' ? 0.02 : 0.2) < mid; if (p.mode === 'rocket' || p.mode === 'wave') adv(R, p.flip ? !up : up); else if (p.mode === 'saucer') { if ((p.flip ? !up : up) && (fallSpeed(p) > 1 || p.grounded)) { adv(R, 1); adv(R, 0); } else adv(R, 0); } else if (p.flip !== up) { adv(R, 1); adv(R, 0); } else adv(R, 0); } if (R.S.hold && !(['rocket', 'wave'].includes(pl(R).mode))) adv(R, 0); };
  for (const sec of cfg.sections) {
    const d = clamp(d0 + (sec.d || 0), 1, 6), ev = sec.ev || {}, on = (sec.with || '').split(' ').filter(Boolean);
    if (sec.speed !== undefined && S.ps[0].speed !== sec.speed) through('v' + sec.speed, s => s.ps[0].speed === sec.speed);
    if (sec.mode && S.ps[0].flip && !SWAP.includes(sec.mode)) through('gN', s => !s.ps[0].flip);
    if (sec.mode && S.ps[0].mode !== sec.mode) through('m' + PD.MODES.indexOf(sec.mode), s => s.ps[0].mode === sec.mode);
    const mode = S.ps[0].mode, end = S.ps[0].x + sec.len; let first = !!sec.intro;
    const toggles = { mini: ['zM', 'zN', s => s.ps[0].mini], mirror: ['xR', 'xN', s => s.mirror], dual: ['dO', 'dF', s => s.dual], grav: ['gF', 'gN', s => s.ps[0].flip] };
    const put1 = (k, v) => { const T = toggles[k]; if (!!T[2](S) !== v) through(T[v ? 0 : 1], s => !!T[2](s) === v); };
    let turn = 0;
    while (S.ps[0].x < end) {
      // portals change things between parts
      for (const k of on) { if (!toggles[k] || (k === 'grav' && (free() || SWAP.includes(mode)))) continue; const now = !!toggles[k][2](S); if (turn === 0 ? on.length === 1 || yes(0.6) : yes(0.5)) put1(k, turn === 0 ? true : !now); }
      const calm = lvl.objs.some(o => PD.KINDS[o.k].portal && o.x > S.ps[0].x - 14); let kind = null; const flying = FLY.includes(mode), swap = SWAP.includes(mode);
      const R = part((R, k) => {
        R.first = first; R.calm = calm; const safe = first && sec.safe !== false;
        if (flying) {
          const list = (sec.styles || Object.keys(STYLE)).filter(s => !(d < 2 && ['sawtunnel', 'cave', 'bars'].includes(s)) && !(S.dual && ['steps', 'cave', 'low', 'high'].includes(s))); const f = list.filter(s => !recent.slice(-Math.min(5, list.length - 1)).includes(s)); kind = pick(f.length ? f : list);
          flyRoute(R, d, ev, safe ? 16 : rn(16, 27), first); if (!safe) { const B = builder(R, d); STYLE[kind](B); if (d >= 4) STYLE[pick(['saws', 'stalks', 'islands', 'mix', 'sawtunnel'].filter(q => q !== kind))](B); if (mode === 'saucer') B.rows(1); else if (d >= 3 && !['cave', 'pillars'].includes(kind)) B.rows(d > 4 ? 0.9 : 0.6); }
        } else if (swap) {
          R.swap = 1; const list = Object.keys(SWAPSTYLE), f = list.filter(s => !recent.slice(-4).includes(s)); kind = pick(f); swapRoute(R, d, ev, safe ? 16 : rn(17, 30), first); if (!safe) { dressSwap(R, d, kind); if (d >= 4) dressSwap(R, d, pick(['spikes', 'small', 'boxes', 'saws'].filter(q => q !== kind))); }
        } else {
          const E = Object.assign({}, EASY, ev), roofy = on.includes('grav') && (sec.ev ? ['ob', 'og', 'os', 'pb', 'ps', 'oD'].some(q => ev[q]) : 0) && (sec.roof || yes(0.6)); if (roofy) { R.roof = R.roofed = pick([6, 7, 7, 8]); } kind = roofy ? 'roof' : 'hop';
          hopRoute(R, d, E, safe ? ri(1, 2) : ri(2, 5), first); if (R.max && pl(R).x - R.x0 > 58) throw new Dead('too long'); if (sec.need && first && !lvl.objs.some(o => o.x > R.x0 && sec.need.includes(o.k))) throw new Dead('need'); if (roofy && !R.trace.some(q => q[3])) throw new Dead('no flip'); dress(R, d, safe);
          const sig = R.path.join(''); if (used.includes(sig)) throw new Dead('same'); R.sig = sig;
        }
      }, 260);
      if (!R) throw new Error('stuck in ' + mode + ' at ' + S.ps[0].x.toFixed(0) + ' ' + JSON.stringify(cfg.why)); used.push(R.sig); recent.push(kind); first = false; turn++;
    }
    for (const k of ['dual', 'mini', 'mirror', 'grav']) if (!(sec.keep || '').includes(k)) { if (k === 'grav' && free()) continue; put1(k, false); }
  }
  if (S.ps[0].mode !== 'cube') through('m0', s => s.ps[0].mode === 'cube');
  if (!part(R => { R.simple = true; adv(R, 0, 3); })) throw new Error('end');
  // the whole level again from the start, with 3 coins on the route
  const objs = lvl.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r, a: o.a })), r = PD.clone(S00), tr = []; let prev = false; const L2 = PD.build({ objs, mode: 'cube', speed: lvl.settings.speed });
  const play = (L, tr) => { const r = PD.newRun(L); let prev = false; for (const h of path) { for (let i = 0; i < every; i++) PD.step(r, L, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; if (tr) tr.push([r.ps[0].x, r.ps[0].y]); } let n = 0; while (!r.done && !r.dead && n++ < 9999) PD.step(r, L, { hold: false }); return r; }; void r; void prev;
  const a = play(L2, tr); if (!a.done) throw new Error('replay ' + a.dead + ' at ' + a.ps[0].x);
  for (const f of [0.3, 0.57, 0.83]) { let t = tr[Math.floor(tr.length * f)]; for (let i = 0; i < 60; i++) { const q = tr[Math.floor(tr.length * f) + i]; if (q && q[1] > 1.5) { t = q; break; } } objs.push({ k: 'c', x: Math.round(t[0] * 2) / 2, y: Math.round(t[1] * 2) / 2, r: 0, a: 0 }); }
  const L3 = PD.build({ objs, mode: 'cube', speed: lvl.settings.speed }), b = play(L3); if (!b.done || b.coins.size < 3) throw new Error('coins ' + b.coins.size);
  const kinds = [...new Set(objs.map(o => o.k))]; console.error(cfg.name.padEnd(16), 'diff', d0, 'len', L3.len, 'objects', objs.length, 'time', b.t.toFixed(0) + 's', 'uses', kinds.filter(k => !'B^swqcm0'.includes(k)).join(' '));
  return { name: cfg.name, diff: cfg.diff, song: cfg.song, bg: cfg.bg, ground: cfg.ground, speed: lvl.settings.speed, data: PD.pack(objs) };
}

/* ---------------------------------------------------------------- the levels
 * No lessons and no words: every level quietly brings in something new. intro: 1 = its first try is calm (nothing to hit, or an easy one),
 * then it gets harder, then it is mixed with everything from the levels before. "with" = portals that switch on and off on the way. */
const c = (len, ev, o) => Object.assign({ mode: 'cube', len, ev }, o), m = (mode, len, o) => Object.assign({ mode, len }, o);
const only1 = (k, o) => Object.assign({ [k]: 20, plat: 0, land: 1 }, o), G1 = { with: 'grav', roof: 1 };
const LEVELS = [
  // new: jumping, platforms, rocket
  { name: 'First Steps', diff: 1, seed: 11, song: 'happy', bg: '#2f6bff', ground: '#1d3fa8', sections: [c(120, { plat: 2 }, { intro: 1 }), m('rocket', 90, { intro: 1 }), c(110, { plat: 5 })] },
  // new: yellow pad, yellow orb
  { name: 'Bounce Town', diff: 1, seed: 23, song: 'menu', bg: '#ff4fa8', ground: '#a52a6d', sections: [c(60, { plat: 3 }), c(70, { py: 25, plat: 3 }, { intro: 1, need: ['py'] }), m('rocket', 80), c(70, only1('oy'), { intro: 1, need: ['oy'] }), c(80, { oy: 4, py: 4, plat: 3 })] },
  // new: ball, pink orb
  { name: 'Roll Call', diff: 2, seed: 201, song: 'office', bg: '#e0a020', ground: '#8f6210', sections: [c(80, { oy: 3, py: 2 }), m('ball', 110, { intro: 1 }), c(60, only1('op', { oy: 5 }), { intro: 1, need: ['op'] }), m('rocket', 80), m('ball', 60), c(50, { op: 3, oy: 3, py: 2 })] },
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
  { name: 'Final Pulse', diff: 6, seed: 127, song: 'battle', bg: '#0f0f18', ground: '#33203f', speed: 2, sections: [c(110, { oy: 3, or: 2, od: 2, ob: 3, py: 2, pb: 2 }, { with: 'grav mini' }), m('rocket', 100, { ev: { orbs: 1, pads: 1 }, with: 'mini mirror', speed: 3 }), m('wave', 90, { ev: { orbs: 1 }, with: 'dual mini' }), m('ball', 80, { ev: { orbs: 2, pads: 2, grav: 1 }, with: 'mirror' }), m('robot', 80, { ev: { oy: 2, od: 2, og: 2, pr: 2 }, with: 'grav mini', speed: 2 }), m('spider', 80, { ev: { pads: 2, grav: 2 }, with: 'mini mirror' }), m('swing', 90, { ev: { orbs: 1 }, with: 'mini dual' }), m('saucer', 80, { ev: { orbs: 1, pads: 1 }, with: 'grav mirror' }), c(90, { oy: 2, op: 2, os: 3, og: 2, od: 2, pr: 2 }, { with: 'grav mirror mini', speed: 3 })] }
];
const only = process.argv[2] === '--write' ? null : process.argv[2], out = [];
for (const L of LEVELS) { if (only && L.name !== only) continue; const t = Date.now(); let lv = null; for (let k = 0; k < 12 && !lv; k++) { try { lv = make(Object.assign({}, L, { seed: L.seed + k * 1000, why: {} })); } catch (e) { if (process.env.LOUD) console.error('  retry', L.name, e.message.slice(0, 260)); if (!/stuck|portal|end|replay|coins/.test(e.message)) throw e; } } if (!lv) { console.error('GAVE UP', L.name); process.exitCode = 1; continue; } out.push(lv); console.error('   ' + ((Date.now() - t) / 1000).toFixed(1) + 's'); }
if (process.argv[2] === '--write') { if (out.length !== LEVELS.length) throw new Error('some levels are missing'); const f = path_.join(__dirname, '../js/fizz-kit18.js'), A = fs.readFileSync(f, 'utf8').split('\n'), i = A.findIndex(l => l.startsWith('  const BUILTIN = [')); A[i] = '  const BUILTIN = ' + JSON.stringify(out) + ';'; fs.writeFileSync(f, A.join('\n')); console.error('written', (A[i].length / 1024).toFixed(0) + ' KB'); } else console.log(JSON.stringify(out));
