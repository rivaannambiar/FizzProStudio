/*!
 * Fizz Studio — kit 18: ⚡ Pulse Dash, a full rhythm-dash game in one part.
 *  - 8 ways to move: Cube, Rocket, Ball, Saucer, Wave, Robot, Spider, Swing
 *  - Orbs: yellow, pink, red, blue, green, black, green dash, pink dash, spider, teleport
 *  - Pads: yellow, pink, red, blue, spider · Portals: modes, gravity, size, 5 speeds, mirror, dual, teleport
 *  - Click buffering (press a bit early and it still counts), coins, practice mode with checkpoints
 *  - Level select with ready-made levels, a full level editor (save, share codes, test from anywhere,
 *    a bot that checks your level can be beaten), and changeable jump keys.
 * Opt-in: only games with a "Pulse Dash" part change. Free and open source (MIT).
 */
(function (root) {
'use strict';
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit18', fn: FizzKit18Module });
FizzKit18Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);

function FizzKit18Module(Fizz) {
  'use strict';
  const K = Fizz.Kit;
  if (!K || K.k18) return; K.k18 = true;
  const PD = Fizz.Kit18 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  /* =====================================================================
   * 1. THE RULES (pure maths, no screen): levels, players, one physics step
   * ===================================================================== */
  const MODES = ['cube', 'rocket', 'ball', 'saucer', 'wave', 'robot', 'spider', 'swing'];
  const MODE_NAMES = { cube: 'Cube', rocket: 'Rocket', ball: 'Ball', saucer: 'Saucer', wave: 'Wave', robot: 'Robot', spider: 'Spider', swing: 'Swing' };
  const SPEEDS = [8.4, 10.4, 12.96, 15.6, 19.2];
  const SPEED_NAMES = ['Slow', 'Normal', 'Fast', 'Faster', 'Fastest'];
  const CORRIDOR = { rocket: 10, saucer: 10, wave: 10, swing: 10, ball: 8, spider: 8 };
  const DT = 1 / 240;
  const BUFFER = 0.11; // seconds a press is remembered (click buffering)
  // how strong orbs and pads are in each mode
  const ORB_K = { cube: 1, robot: 1, spider: 1, rocket: 0.55, saucer: 0.72, ball: 0.72, swing: 0.6, wave: 0 };
  const P = {
    cube: { g: 86, j: 20.8, jm: 17 },
    // the ship floats: a gentle fall, a softer climb, and extra help when you change your mind (press while falling, or let go while rising)
    rocket: { fall: 27, up: 34, stop: 41, save: 43, maxUp: 12, maxDown: 9.6 },
    ball: { g: 60, push: 5.5 },
    saucer: { g: 58, j: 14.2, jm: 12, fall: 16 },
    robot: { g: 86, j: 12.6, jm: 11, hold: 0.24 },
    spider: { g: 86 },
    swing: { g: 40, max: 11 }
  };
  const JUMP = 20.8;
  // every kind of thing you can put in a level
  const KINDS = {
    B: { cat: 'Blocks', name: 'Block', solid: true },
    H: { cat: 'Blocks', name: 'Half block', solid: true },
    '/': { cat: 'Blocks', name: 'Slope', slope: [1, 1] },
    '/g': { cat: 'Blocks', name: 'Gentle slope (2 long)', slope: [2, 1] },
    '/s': { cat: 'Blocks', name: 'Steep slope (2 tall)', slope: [1, 2] },
    D: { cat: 'Blocks', name: 'D-block (put it on a slope: the wave can slide on it)', col: '#5ff7d2' },
    '^': { cat: 'Spikes', name: 'Spike', hazard: true },
    s: { cat: 'Spikes', name: 'Small spike', hazard: true },
    w: { cat: 'Spikes', name: 'Saw', hazard: true },
    q: { cat: 'Spikes', name: 'Small saw', hazard: true },
    oy: { cat: 'Orbs', name: 'Yellow orb (jump)', orb: true, col: '#ffd23f' },
    op: { cat: 'Orbs', name: 'Pink orb (small jump)', orb: true, col: '#ff5fd2' },
    or: { cat: 'Orbs', name: 'Red orb (big jump)', orb: true, col: '#ff4040' },
    ob: { cat: 'Orbs', name: 'Blue orb (flip gravity)', orb: true, col: '#3fb8ff' },
    og: { cat: 'Orbs', name: 'Green orb (flip + jump)', orb: true, col: '#4dff6a' },
    ok: { cat: 'Orbs', name: 'Black orb (slam down)', orb: true, col: '#222233' },
    od: { cat: 'Orbs', name: 'Green dash orb (hold to dash)', orb: true, col: '#4dffb0' },
    oD: { cat: 'Orbs', name: 'Pink dash orb (dash + flip)', orb: true, col: '#ff7ae0' },
    os: { cat: 'Orbs', name: 'Spider orb (zip to the other side)', orb: true, col: '#b06bff' },
    ot: { cat: 'Orbs', name: 'Teleport orb (jump up or down by Amount)', orb: true, col: '#7ff0ff' },
    py: { cat: 'Pads', name: 'Yellow pad', pad: true, col: '#ffd23f' },
    pp: { cat: 'Pads', name: 'Pink pad', pad: true, col: '#ff5fd2' },
    pr: { cat: 'Pads', name: 'Red pad', pad: true, col: '#ff4040' },
    pb: { cat: 'Pads', name: 'Blue pad (flip)', pad: true, col: '#3fb8ff' },
    ps: { cat: 'Pads', name: 'Spider pad', pad: true, col: '#b06bff' },
    gN: { cat: 'Portals', name: 'Gravity: normal', portal: true, col: '#3fb8ff' },
    gF: { cat: 'Portals', name: 'Gravity: upside down', portal: true, col: '#ffd23f' },
    gT: { cat: 'Portals', name: 'Gravity: switch', portal: true, col: '#4dff6a' },
    zN: { cat: 'Portals', name: 'Size: normal', portal: true, col: '#4dff6a' },
    zM: { cat: 'Portals', name: 'Size: mini', portal: true, col: '#ff5fd2' },
    xR: { cat: 'Portals', name: 'Mirror on', portal: true, col: '#ff9d2e' },
    xN: { cat: 'Portals', name: 'Mirror off', portal: true, col: '#3fb8ff' },
    dO: { cat: 'Portals', name: 'Dual on (two of you)', portal: true, col: '#ff9d2e' },
    dF: { cat: 'Portals', name: 'Dual off', portal: true, col: '#3fb8ff' },
    tp: { cat: 'Portals', name: 'Teleport portal (moves you by Amount)', portal: true, col: '#7ff0ff' },
    c: { cat: 'Special', name: 'Coin (3 per level)', col: '#ffd23f' },
    sp: { cat: 'Special', name: 'Start position (for testing)', col: '#4dff6a' }
  };
  MODES.forEach((m, i) => { KINDS['m' + i] = { cat: 'Modes', name: MODE_NAMES[m] + ' portal', portal: true, mode: m, col: ['#4dff6a', '#ff5fd2', '#ff4040', '#ff9d2e', '#3fb8ff', '#ffffff', '#b06bff', '#ffd23f'][i] }; });
  SPEEDS.forEach((v, i) => { KINDS['v' + i] = { cat: 'Speed', name: 'Speed: ' + SPEED_NAMES[i], portal: true, speed: i, col: ['#ff9d2e', '#3fb8ff', '#4dff6a', '#ff5fd2', '#ff4040'][i] }; });
  PD.MODES = MODES; PD.MODE_NAMES = MODE_NAMES; PD.KINDS = KINDS; PD.SPEEDS = SPEEDS; PD.SPEED_NAMES = SPEED_NAMES;

  /** "B,3,0;^,5,0,2;ot,9,2,0,4" -> objects. Each: kind, x, y, turn (0-3), amount */
  function decode(str) {
    const out = [];
    for (const part of String(str || '').split(';')) {
      const a = part.split(','); if (a.length < 3 || !KINDS[a[0]]) continue;
      const x = +a[1], y = +a[2]; if (!isFinite(x) || !isFinite(y)) continue;
      out.push({ k: a[0], x, y, r: (+a[3] || 0) & 3, a: a[4] !== undefined && a[4] !== '' ? +a[4] || 0 : 0 }); if (+a[5]) out[out.length - 1].g = mod360(+a[5]);
    }
    return out;
  }
  const mod360 = v => ((Math.round(v * 10) / 10) % 360 + 360) % 360;
  const n2 = v => String(Math.round(v * 100) / 100);
  function encode(objs) { return objs.map(o => [o.k, n2(o.x), n2(o.y)].concat(o.r || o.a || o.g ? [o.r || 0] : []).concat(o.a || o.g ? [n2(o.a || 0)] : []).concat(o.g ? [n2(o.g)] : []).join(',')).join(';'); }
  PD.decode = decode; PD.encode = encode;

  /** A level ready to play: objects with hitboxes, grouped by column for speed. */
  function build(level) {
    const objs = (Array.isArray(level.objs) ? level.objs : decode(level.data)).map((o, i) => Object.assign({ id: i }, o));
    let len = 20, coin = 0;
    for (const o of objs) {
      const d = KINDS[o.k];
      if (o.k === 'sp' || o.k === 'D') continue;
      len = Math.max(len, o.x + 1);
      if (o.k === 'c') o.coin = coin++;
      // hitbox [x0, y0, x1, y1] for blocks, spikes, pads and portals
      if (o.k === 'B') o.box = [o.x, o.y, o.x + 1, o.y + 1];
      else if (o.k === 'H') o.box = rot([0, 0, 1, 0.5], o);
      else if (d.slope) o.box = [o.x, o.y, o.x + d.slope[0], o.y + d.slope[1]];
      else if (o.k === '^') o.box = rot([0.32, 0, 0.68, 0.55], o);
      else if (o.k === 's') o.box = rot([0.3, 0, 0.7, 0.3], o);
      else if (o.k === 'w') { o.cx = o.x + 0.5; o.cy = o.y + 0.5; o.rad = 0.85; }
      else if (o.k === 'q') { o.cx = o.x + 0.5; o.cy = o.y + 0.5; o.rad = 0.38; }
      else if (d.pad) o.box = rot([0.05, 0, 0.95, 0.3], o);
      else if (d.portal) o.box = [o.x + 0.1, o.y - 1, o.x + 0.9, o.y + 2 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0))];
      else if (d.orb || o.k === 'c') { o.cx = o.x + 0.5; o.cy = o.y + 0.5; }
      if (o.g && o.box) tiltBox(o);
    }
    // D-blocks: every slope (or tilted block) that one touches lets the wave slide
    for (const q of objs) if (q.k === 'D') for (const o of objs) if (o.box && (KINDS[o.k].slope || o.poly && KINDS[o.k].solid) && q.x + 0.05 < o.box[2] && q.x + 0.95 > o.box[0] && q.y + 0.05 < o.box[3] && q.y + 0.95 > o.box[1]) o.slide = true;
    const cols = new Map(), W = 4;
    for (const o of objs) {
      if (o.k === 'sp' || o.k === 'D') continue;
      const x0 = Math.floor((o.box ? o.box[0] : o.x - 1) / W), x1 = Math.floor((o.box ? o.box[2] : o.x + 2) / W);
      for (let b = x0; b <= x1; b++) { if (!cols.has(b)) cols.set(b, []); cols.get(b).push(o); }
    }
    const end = Math.max(Math.ceil(len) + 10, +level.end || 0);
    return { objs, cols, W, len: end, coins: coin, settings: level, near(x0, x1) { const out = []; for (let b = Math.floor(x0 / W); b <= Math.floor(x1 / W); b++) { const l = cols.get(b); if (l) for (const o of l) out.push(o); } return out; } };
  }
  // turn a box drawn for "pointing up" into the object's turn (0 up, 1 right, 2 down, 3 left)
  function rot(b, o) {
    let [x0, y0, x1, y1] = b;
    for (let i = 0; i < (o.r || 0); i++) { [x0, y0, x1, y1] = [y0, 1 - x1, y1, 1 - x0]; }
    return [o.x + x0, o.y + y0, o.x + x1, o.y + y1];
  }
  PD.build = build;
  /* Turned by any angle: "g" = extra degrees, clockwise, around the middle of the thing. Then it gets a real slanted shape (poly). */
  /** the point a thing turns around */
  function pivot(o) { const d = KINDS[o.k]; if (d.slope) return [o.x + d.slope[0] / 2, o.y + d.slope[1] / 2]; if (d.portal) return [o.x + 0.5, o.y - 1 + (3 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0))) / 2]; return [o.x + 0.5, o.y + 0.5]; }
  function tiltBox(o) {
    const b = o.box, [mx, my] = pivot(o), a = o.g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), BL = [b[0], b[1]], BR = [b[2], b[1]], TR = [b[2], b[3]], TL = [b[0], b[3]];
    const pts = KINDS[o.k].slope ? [[BL, BR, TR], [TL, BL, BR], [BL, TR, TL], [TL, BR, TR]][o.r & 3] : [BL, BR, TR, TL]; // anticlockwise
    const P = o.poly = pts.map(([x, y]) => [mx + (x - mx) * c + (y - my) * s, my - (x - mx) * s + (y - my) * c]);
    o.box = [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))];
    // the sides you can stand on (top) or bump your head on (bottom): [slant, height at x = 0]. Nearly upright sides are walls.
    o.tops = []; o.bots = []; P.forEach((q, i) => { const w = P[(i + 1) % P.length], dx = w[0] - q[0], k = (w[1] - q[1]) / dx; if (Math.abs(dx) < 1e-6 || Math.abs(k) > 2.2) return; (dx < 0 ? o.tops : o.bots).push([k, q[1] - k * q[0]]); });
  }
  /** the slanted line at x: [height, slant] (or null if that side is too steep) */
  function lineAt(o, up, x) { let best = null; for (const [k, c] of up ? o.tops : o.bots) { const y = k * x + c; if (!best || (up ? y < best[0] : y > best[0])) best = [y, k]; } return best; }
  /** does the shape touch this box? */
  function polyHit(P, x0, y0, x1, y1) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } if (b <= x0 || a >= x1 || d <= y0 || c >= y1) return false;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], nx = q[1] - p[1], ny = p[0] - q[0]; if (Math.min((x0 - p[0]) * nx, (x1 - p[0]) * nx) + Math.min((y0 - p[1]) * ny, (y1 - p[1]) * ny) >= 0) return false; }
    return true;
  }
  const hits = (o, x0, y0, x1, y1) => { const b = o.box; return x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1] && (!o.poly || polyHit(o.poly, x0, y0, x1, y1)); };

  function newPlayer(set, x, y) {
    return { x: x === undefined ? 0 : x, y: y || 0, vy: 0, mode: MODES.includes(set.mode) ? set.mode : 'cube', flip: !!set.flip, mini: !!set.mini, speed: set.speed === undefined ? 1 : clamp(set.speed | 0, 0, 4), grounded: true, rot: 0, buf: 0, fresh: false, robotT: -1, used: new Set(), floor: 0, ceil: null, dash: null, dead: false, lastSafe: 0 };
  }
  /** A new attempt, from the start or from a start position. */
  function newRun(lvl, from) {
    const set = Object.assign({}, lvl.settings, from || {});
    const p = newPlayer(set, from ? from.x : 0, from ? from.y : 0);
    if (CORRIDOR[p.mode]) setCorridor(p, from && from.cy !== undefined ? from.cy : CORRIDOR[p.mode] / 2);
    if (from && from.y !== undefined) p.y = from.y;
    return { ps: [p], t: 0, done: false, dead: false, coins: new Set(), mirror: false, dual: false, hold: false };
  }
  function setCorridor(p, centerY) {
    const H = CORRIDOR[p.mode];
    if (!H) { p.floor = 0; p.ceil = null; return; }
    p.floor = Math.max(0, Math.round(centerY - H / 2)); p.ceil = p.floor + H;
  }
  const size = p => p.mode === 'wave' ? (p.mini ? 0.32 : 0.5) : p.mini ? 0.6 : 1;
  PD.size = size;
  const down = p => p.flip ? 1 : -1; // which way gravity pulls (y)
  PD.newRun = newRun;
  PD.clone = run => ({ ps: run.ps.map(p => Object.assign({}, p, { used: new Set(p.used), dash: p.dash ? Object.assign({}, p.dash) : null })), t: run.t, done: run.done, dead: run.dead, coins: new Set(run.coins), mirror: run.mirror, dual: run.dual, hold: run.hold });

  /** One small step (1/240 s). inp: { hold, press } (press = pressed since last step). */
  function step(run, lvl, inp, opts) {
    if (run.done || run.dead) return;
    opts = opts || {};
    run.t += DT;
    const ps = run.ps;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      stepPlayer(run, lvl, p, inp, opts, i);
      if (p.dead) { run.dead = p.dead; return; }
    }
    if (ps[0].x >= lvl.len) run.done = true;
  }
  PD.step = step;

  function jumpV(p, k) { return (p.mini ? 0.82 : 1) * JUMP * k * (ORB_K[p.mode] || 0); }
  function stepPlayer(run, lvl, p, inp, opts, idx) {
    const s = size(p), d = down(p), sp = SPEEDS[p.speed];
    if (inp.press) { p.buf = BUFFER; p.fresh = true; }
    else if (p.buf > 0) p.buf -= DT;
    if (!inp.hold) { p.fresh = false; p.lock = false; }
    const wantPress = p.buf > 0 || (opts.holdBuffer !== false && inp.hold && p.fresh);
    const usePress = () => { p.buf = 0; p.fresh = false; };
    // ----- moving left to right
    const px = p.x, py = p.y;
    p.x += sp * DT;
    // ----- dashing (from a dash orb): straight line while you hold
    if (p.dash) {
      if (!inp.hold) { p.vy = p.dash.vy; p.dash = null; }
      else { p.vy = p.dash.vy; p.y += p.vy * DT; }
    }
    if (!p.dash) {
      const m = p.mode;
      if (m === 'cube') {
        if (inp.hold && p.grounded && !p.lock) { p.vy = -d * (p.mini ? P.cube.jm : P.cube.j); p.grounded = false; }
        p.vy += d * P.cube.g * DT;
      } else if (m === 'rocket') {
        const k = p.mini ? 1.2 : 1;
        const R = P.rocket, falling = p.vy * d > 0; p.vy += (inp.hold ? -d * (falling ? R.save : R.up) : d * (falling ? R.fall : R.stop)) * k * DT;
        const v = clamp(p.vy * d, -R.maxUp * k, R.maxDown * k); p.vy = v * d;
      } else if (m === 'ball') {
        if (p.grounded && wantPress) { usePress(); p.flip = !p.flip; p.vy = down(p) * P.ball.push; p.grounded = false; }
        p.vy += down(p) * P.ball.g * DT;
      } else if (m === 'saucer') {
        if (wantPress) { usePress(); p.vy = -d * (p.mini ? P.saucer.jm : P.saucer.j); p.grounded = false; }
        p.vy += d * P.saucer.g * DT;
        if (p.vy * d > P.saucer.fall) p.vy = d * P.saucer.fall;
      } else if (m === 'wave') {
        p.vy = (inp.hold ? -d : d) * sp * (p.mini ? 2 : 1);
      } else if (m === 'robot') {
        if (inp.hold && p.grounded && !p.lock) { p.robotT = 0; p.grounded = false; }
        if (p.robotT >= 0) { if (inp.hold && p.robotT < P.robot.hold) { p.vy = -d * (p.mini ? P.robot.jm : P.robot.j); p.robotT += DT; } else p.robotT = -1; }
        if (p.robotT < 0) p.vy += d * P.robot.g * DT;
      } else if (m === 'spider') {
        if (p.grounded && wantPress) { usePress(); spiderZip(lvl, p); }
        p.vy += down(p) * P.spider.g * DT;
      } else if (m === 'swing') {
        if (wantPress) { usePress(); p.flip = !p.flip; }
        p.vy += down(p) * P.swing.g * DT;
        p.vy = clamp(p.vy, -P.swing.max, P.swing.max);
      }
      if (m !== 'wave' && m !== 'rocket' && m !== 'swing') p.vy = clamp(p.vy, -32, 32);
      p.y += p.vy * DT;
    }
    // ----- bumping into blocks, the floor and the ceiling
    collide(lvl, p, px, py);
    // ----- orbs, pads, portals, spikes, coins
    touch(run, lvl, p, inp, wantPress, usePress, idx);
    // spin the cube in the air (just for looks)
    if (p.mode === 'cube') { if (!p.grounded) p.rot += (p.flip ? 1 : -1) * DT * 7.2; else p.rot = Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2); p.tilt = p.slopeV ? Math.atan(p.slopeV / sp) : 0; }
    else if (p.mode === 'ball') p.rot += (p.flip ? 1 : -1) * DT * sp * 1.4;
    else if (p.mode === 'rocket') p.rot = Math.atan2(p.vy, sp) * 0.6;
    else if (p.mode === 'wave') { const to = Math.atan2(clamp((p.y - py) / DT, -Math.abs(p.vy), Math.abs(p.vy)), sp); if (Math.abs(p.rot) > 1.2) p.rot = to; p.rot += (to - p.rot) * 0.11; } // points where it goes, turns quickly but not in one jump, and lies flat while it slides
    else p.rot = 0;
  }
  /* Slopes. The turn says where the solid corner is: 0 = goes up (solid underneath), 1 = goes down (solid underneath),
   * 2 = goes up (solid above), 3 = goes down (solid above). */
  const rises = o => !(o.r & 1), under = o => (o.r & 3) < 2;
  /** height of the slanted line at x (it carries on past the ends) */
  function slopeY(o, x) { const b = o.box, t = (x - b[0]) / (b[2] - b[0]), h = b[3] - b[1]; return b[1] + (rises(o) ? t : 1 - t) * h; }
  function slopes(p, near, s, d, wasGrounded, slide) {
    const half = s / 2, cx = p.x + half, was = p.slopeV; let landed = false, best = null; p.slopeV = 0; p.tilted = false;
    for (const o of near) {
      const sl = KINDS[o.k].slope; if (!sl && !(o.poly && KINDS[o.k].solid)) continue; const b = o.box; if (p.x + s <= b[0] || p.x >= b[2]) continue;
      const cy = p.y + half; let L = null, up = under(o);
      if (o.poly) { const qx = clamp(cx, b[0], b[2]), t = lineAt(o, true, qx), u = lineAt(o, false, qx); up = !t ? false : !u ? cy > t[0] - half : cy >= clamp((t[0] + u[0]) / 2, b[1], b[3]) - 0.05; L = lineAt(o, up, Math.min(cx, b[2])); if (!L) { const m = s * 0.15; if (polyHit(o.poly, cx - m, cy - m, cx + m, cy + m)) { p.dead = 'wall'; return false; } continue; } }
      const tan = L ? Math.abs(L[1]) : sl[1] / sl[0], rise = L ? L[1] > 0 : rises(o), R = half * Math.sqrt(1 + tan * tan), sf = L ? L[0] : slopeY(o, cx);
      if (!L && cx < b[0] && !rises(o) === up && (up ? cy < b[3] - 0.45 : cy > b[1] + 0.45) && cx < b[0] - s * 0.15) continue; // still in front of its tall side
      if (!L && (up ? cy < b[1] : cy > b[3])) { // came at the flat side
        const deep = up ? p.y + s - b[1] : b[3] - p.y; if (deep <= 0 || cx < b[0] || cx > b[2]) continue; const feet = up ? d > 0 : d < 0;
        if (feet || slide) { p.y = up ? b[1] - s : b[3]; p.vy = 0; if (feet) landed = true; } else if (deep > 0.35) { p.dead = 'wall'; return false; } continue;
      }
      const at = up ? Math.max(Math.min(sf + R, b[3] + half), b[1]) : Math.min(Math.max(sf - R, b[1] - half), b[3]), gap = up ? cy - at : at - cy, feet = up === d < 0;
      const v = (rise ? 1 : -1) * tan * SPEEDS[p.speed]; // how fast the slope lifts you
      const stick = feet && wasGrounded && !slide && gap > 0 && gap < 0.3 && p.vy * d >= -0.01 && cx >= b[0] - 0.05 && cx <= b[2];
      if (gap >= 0 && !stick) continue;
      if (gap < -0.45 - Math.abs(p.vy) * DT) { if (cx >= b[0] && cx <= b[2]) { p.dead = 'wall'; return false; } continue; }
      if (!feet && !slide && gap < -0.3) { p.dead = 'wall'; return false; }
      if (best === null || (up ? at > best : at < best)) { best = at; p.y = at - half; const flat = up ? at >= b[3] + half - 1e-6 : at <= b[1] - half + 1e-6; if (feet) { landed = true; if (o.poly) p.tilted = true; p.slopeV = flat ? was || 0 : v; p.vy = slide ? (flat ? 0 : v) : 0; } else if (p.vy * (up ? 1 : -1) < 0 || slide) p.vy = flat ? 0 : (up ? Math.max : Math.min)(p.vy, v); }
    }
    return landed;
  }
  /** The wave may slide along the top or underside of blocks, but hitting one from the front is a crash.
   * Slopes always crash it, except slopes with a D-block on them: it slides along those too. */
  function waveCrash(p, near, s, px, py) {
    const h = s * 0.34, half = s / 2, cx = p.x + half, qx = px + half, qy = py + half; let cy = p.y + half, by = 0, ramp = 0;
    const touch = o => { const b = o.box; return !(cx + h <= b[0] || cx - h >= b[2] || cy + h <= b[1] || cy - h >= b[3]); };
    // where the middle of the wave has to be to just touch the slanted side at x
    const rest = (o, up, x) => { const b = o.box; let f, R; if (o.poly) { const l = lineAt(o, up, x); if (!l) return null; f = l[0]; R = h * (1 + Math.abs(l[1])); } else { const k = KINDS[o.k].slope; f = slopeY(o, x); R = h * Math.sqrt(1 + (k[1] / k[0]) ** 2); } return up ? Math.min(f + R, b[3] + h) : Math.max(f - R, b[1] - h); };
    const side = o => { if (!o.poly) return under(o); const b = o.box, m = clamp(qx, b[0], b[2]), t = lineAt(o, true, m), u = lineAt(o, false, m); return !t ? false : !u ? true : qy >= (t[0] + u[0]) / 2; };
    const slack = 0.2 + 4 * SPEEDS[p.speed] * DT, on = []; // first: which slopes are you sliding along right now?
    for (const o of near) {
      if (!o.slide) continue; const b = o.box, up = side(o);
      if (cx + h + 0.03 > b[0] && cx - h - 0.03 < b[2]) { const at = rest(o, up, cx), gap = at === null ? 9 : up ? cy - at : at - cy; if (gap < 0.25 && gap > -slack) { ramp = up ? 1 : -1; on.push(o); } }
    }
    for (const o of near) {
      const kd = KINDS[o.k]; if (!kd.slope && !(o.poly && kd.solid)) continue; const b = o.box, up = side(o);
      if (!touch(o)) continue;
      if (o.poly ? !polyHit(o.poly, cx - h, cy - h, cx + h, cy + h) : (() => { const k = kd.slope, R = h * Math.sqrt(1 + (k[1] / k[0]) ** 2), f = slopeY(o, cx); return up ? cy - R >= f : cy + R <= f; })()) continue;
      if (!o.slide) return true;
      if (!o.poly && (up ? qy + h <= b[1] + 1e-6 : qy - h >= b[3] - 1e-6)) { cy = up ? b[1] - h : b[3] + h; by |= up ? 2 : 1; continue; } // its flat side
      const at = rest(o, up, cx), was = rest(o, up, qx); if (at === null || (up ? qy < was - 0.15 : qy > was + 0.15)) { // its tall side
        if (on.some(q => q !== o && q.box[0] < b[0] && side(q) === up) && (up ? b[3] - (cy - h) : cy + h - b[1]) < slack) continue; // ... but it is the other half of a hill you are sliding over
        return true;
      }
      cy = up ? Math.max(cy, at) : Math.min(cy, at); by |= up ? 1 : 2;
    }
    for (const o of near) {
      if (!KINDS[o.k].solid || o.poly || !touch(o)) continue; const b = o.box;
      if (qy - h >= b[3] - 1e-6) { cy = Math.max(cy, b[3] + h); by |= 1; } else if (qy + h <= b[1] + 1e-6) { cy = Math.min(cy, b[1] - h); by |= 2; }
      else if (ramp > 0 && b[3] - (cy - h) < slack || ramp < 0 && cy + h - b[1] < slack) continue; // the block right behind the slope you are sliding on
      else return true;
    }
    if (by === 3) return true; if (by) p.y = cy - half;
    return false;
  }
  function overlaps(a0, a1, b0, b1) { return a0 < b1 && a1 > b0; }
  function collide(lvl, p, px, py) {
    const s = size(p), d = down(p);
    const slideCeil = p.mode !== 'cube' && p.mode !== 'robot';
    let landed = false; const wasGrounded = p.grounded, wasSlope = p.slopeV;
    const near = lvl.near(p.x - 1, p.x + s + 1);
    if (p.mode === 'wave') {
      if (waveCrash(p, near, s, px, py)) { p.dead = 'wall'; return; }
      if (p.y <= p.floor) p.y = p.floor; if (p.ceil !== null && p.y + s >= p.ceil) p.y = p.ceil - s; p.grounded = false; return;
    }
    // blocks
    for (const o of near) {
      if (!KINDS[o.k].solid || o.poly) continue;
      const [bx0, by0, bx1, by1] = o.box;
      if (!overlaps(p.x + 0.02, p.x + s - 0.02, bx0, bx1) || !overlaps(p.y, p.y + s, by0, by1)) continue;
      const tol = Math.abs(p.vy) * DT + (p.tilted ? 0.3 : 0.06); // from a tilted block you may step onto the next one
      if (d < 0) {
        if (p.vy <= 0.0001 && py >= by1 - tol) { p.y = by1; if (p.vy < 0) p.vy = 0; landed = true; continue; }
        if (slideCeil && p.vy >= -0.0001 && py + s <= by0 + tol) { p.y = by0 - s; if (p.vy > 0) p.vy = 0; if (p.mode === 'swing' || p.mode === 'ball' || p.mode === 'spider') {} continue; }
      } else {
        if (p.vy >= -0.0001 && py + s <= by0 + tol) { p.y = by0 - s; if (p.vy > 0) p.vy = 0; landed = true; continue; }
        if (slideCeil && p.vy <= 0.0001 && py >= by1 - tol) { p.y = by1; if (p.vy < 0) p.vy = 0; continue; }
      }
    }
    if (slopes(p, near, s, d, wasGrounded, slideCeil && p.mode !== 'ball' && p.mode !== 'spider')) landed = true; if (p.dead) return;
    // the floor (and the ceiling in flying modes)
    if (p.y <= p.floor) { p.y = p.floor; if (p.vy < 0) p.vy = 0; if (d < 0) landed = true; }
    if (p.ceil !== null && p.y + s >= p.ceil) { p.y = p.ceil - s; if (p.vy > 0) p.vy = 0; if (d > 0) landed = true; }
    if (p.ceil === null && p.y > 60) { p.dead = 'sky'; return; }
    p.grounded = landed;
    // off the top of a ramp: you fly on
    if (!landed && wasSlope && wasSlope * d < 0 && wasGrounded && p.vy * d > -Math.abs(wasSlope)) { const ang = Math.atan(Math.abs(wasSlope) / SPEEDS[p.speed]); p.vy = -d * Math.min(26, Math.abs(wasSlope) * Math.min(1.12 / ang, 1.54) * (p.mode === 'ball' ? 0.75 : 1)); }
    if (!landed) p.slopeV = 0;
    // crushed or ran into a wall: the middle of you is inside a block
    const m = s * 0.3, ix0 = p.x + s / 2 - m / 2, ix1 = ix0 + m, iy0 = p.y + s / 2 - m / 2, iy1 = iy0 + m;
    for (const o of near) {
      if (!KINDS[o.k].solid || o.poly) continue;
      const b = o.box;
      if (overlaps(ix0, ix1, b[0], b[2]) && overlaps(iy0, iy1, b[1], b[3])) { p.dead = 'wall'; return; }
    }
  }
  function spiderZip(lvl, p) {
    // zip to the nearest surface in the other direction, then gravity flips
    const s = size(p), up = -down(p);
    let target = null;
    for (const o of lvl.near(p.x - 1, p.x + s + 1)) {
      if (o.poly) { const kd = KINDS[o.k], c = p.x + s / 2, m = p.y + s / 2, q = o.box, f = (kd.solid || kd.slope) && c > q[0] && c < q[2] && lineAt(o, up < 0, c); if (!f) continue; const R = s / 2 * Math.sqrt(1 + f[1] * f[1]); if (up > 0 && f[0] > m) { const ny = Math.max(f[0] - R, q[1] - s / 2) - s / 2; if (target === null || ny < target) target = ny; } if (up < 0 && f[0] < m) { const ny = Math.min(f[0] + R, q[3] + s / 2) - s / 2; if (target === null || ny > target) target = ny; } continue; }
      if (KINDS[o.k].slope) { const c = p.x + s / 2, q = o.box, sl = KINDS[o.k].slope; if (c < q[0] || c > q[2]) continue; const R = s / 2 * Math.sqrt(1 + (sl[1] / sl[0]) ** 2), f = slopeY(o, c); if (up > 0 && !under(o) && f > p.y + s / 2) { const ny = Math.max(f - R, q[1] - s / 2) - s / 2; if (target === null || ny < target) target = ny; } if (up < 0 && under(o) && f < p.y + s / 2) { const ny = Math.min(f + R, q[3] + s / 2) - s / 2; if (target === null || ny > target) target = ny; } continue; }
      if (!KINDS[o.k].solid) continue; const b = o.box;
      if (!overlaps(p.x + 0.05, p.x + s - 0.05, b[0], b[2])) continue;
      if (up > 0 && b[1] >= p.y + s - 0.01) { const ny = b[1] - s; if (target === null || ny < target) target = ny; }
      if (up < 0 && b[3] <= p.y + 0.01) { const ny = b[3]; if (target === null || ny > target) target = ny; }
    }
    if (up > 0 && p.ceil !== null) { const ny = p.ceil - s; if (target === null || ny < target) target = ny; }
    if (up < 0) { const ny = p.floor; if (target === null || ny > target) target = ny; }
    p.flip = !p.flip; p.vy = 0; p.lock = true; // the click that zipped you doesn't also make you jump
    if (target !== null) { p.zip = { x: p.x + s / 2, a: p.y + s / 2, b: target + s / 2, s, mini: p.mini, flip: !p.flip }; p.y = target; p.grounded = true; p.zipT = 0.12; }
  }
  function touch(run, lvl, p, inp, wantPress, usePress, idx) {
    const s = size(p), cx = p.x + s / 2, cy = p.y + s / 2, d = down(p);
    const hx0 = p.x + s * 0.12, hx1 = p.x + s * 0.88, hy0 = p.y + s * 0.12, hy1 = p.y + s * 0.88;
    for (const o of lvl.near(p.x - 1.5, p.x + s + 1.5)) {
      const kd = KINDS[o.k];
      if (kd.hazard) {
        if (o.box) { if (hits(o, hx0, hy0, hx1, hy1)) { p.dead = 'spike'; return; } }
        else { const dx = clamp(o.cx, hx0, hx1) - o.cx, dy = clamp(o.cy, hy0, hy1) - o.cy; if (dx * dx + dy * dy < o.rad * o.rad) { p.dead = 'saw'; return; } }
        continue;
      }
      if (p.used.has(o.id)) continue;
      if (kd.orb) {
        const dx = o.cx - cx, dy = o.cy - cy, R = 0.55 + s / 2;
        if (dx * dx + dy * dy > R * R || !wantPress) continue;
        if (p.mode === 'wave' && !['ob', 'og', 'od', 'oD', 'ot'].includes(o.k)) continue;
        usePress(); p.used.add(o.id); orb(lvl, p, o); p.hit = { k: o.k, t: run.t };
      } else if (kd.pad) {
        if (!hits(o, p.x, p.y, p.x + s, p.y + s)) continue;
        p.used.add(o.id); pad(lvl, p, o); p.hit = { k: o.k, t: run.t };
      } else if (kd.portal) {
        if (!hits(o, p.x, p.y, p.x + s, p.y + s)) continue;
        p.used.add(o.id); portal(run, lvl, p, o, idx); p.hit = { k: o.k, t: run.t };
      } else if (o.k === 'c') {
        const dx = o.cx - cx, dy = o.cy - cy; if (dx * dx + dy * dy < 0.9) { p.used.add(o.id); run.coins.add(o.coin); }
      }
    }
  }
  /** which way a dash orb sends you, in degrees (more than 0 = up) */
  const dashDeg = o => { let a = [0, 45, 0, -45][o.r & 3] - (o.g || 0); while (a < -180) a += 360; return clamp(a, -70, 70); };
  function orb(lvl, p, o) {
    const d = down(p), k = o.k;
    p.dash = null; p.robotT = -1; p.grounded = false;
    if (k === 'oy') p.vy = -d * jumpV(p, 1);
    else if (k === 'op') p.vy = -d * jumpV(p, 0.72);
    else if (k === 'or') p.vy = -d * jumpV(p, 1.38);
    else if (k === 'ob') { p.flip = !p.flip; p.vy = down(p) * jumpV(p, 0.7); if (p.mode === 'wave') p.vy = 0; }
    // green: gravity flips FIRST, then you jump against the new gravity. So you swoop away and curve back: a smooth U, not a shot at the ceiling
    else if (k === 'og') { p.flip = !p.flip; p.vy = -down(p) * jumpV(p, p.mode === 'rocket' ? 0.7 : 1); }
    else if (k === 'ok') p.vy = d * 26;
    else if (k === 'od' || k === 'oD') {
      if (k === 'oD') p.flip = !p.flip;
      const ang = dashDeg(o) * Math.PI / 180;
      p.dash = { vy: Math.tan(ang) * SPEEDS[p.speed] };
    }
    else if (k === 'os') spiderZip(lvl, p);
    else if (k === 'ot') { p.y = Math.max(p.floor, p.y + (o.a || 0)); p.vy = 0; }
  }
  function pad(lvl, p, o) {
    const k = o.k, d = down(p), m = p.mode === 'wave' ? 0 : 1;
    p.robotT = -1; p.grounded = false;
    if (k === 'py') p.vy = -d * jumpV(p, 1.42) * m;
    else if (k === 'pp') p.vy = -d * jumpV(p, 0.98) * m;
    else if (k === 'pr') p.vy = -d * jumpV(p, 1.8) * m;
    else if (k === 'pb') { p.flip = !p.flip; p.vy = down(p) * jumpV(p, 0.5) * m; }
    else if (k === 'ps') spiderZip(lvl, p);
  }
  const DUALH = 10; // two cubes at once: one on the floor, one on a ceiling
  function portal(run, lvl, p, o, idx) {
    const kd = KINDS[o.k];
    if (kd.mode) {
      const was = p.mode; p.mode = kd.mode; p.dash = null; p.robotT = -1;
      if (CORRIDOR[p.mode]) { if (o.a > 0) { p.floor = Math.max(0, Math.round(o.y - 1)); p.ceil = p.floor + CORRIDOR[p.mode]; } else setCorridor(p, o.y + 0.5); } else { p.floor = 0; p.ceil = run.dual ? DUALH : null; }
      if (was !== p.mode && (p.mode === 'rocket' || p.mode === 'swing' || p.mode === 'saucer')) p.vy *= 0.5;
      if (p.y < p.floor) p.y = p.floor; if (p.ceil !== null && p.y + size(p) > p.ceil) p.y = p.ceil - size(p);
      if (run.dual) for (const q of run.ps) if (q !== p && q.mode !== p.mode) { q.mode = p.mode; q.floor = p.floor; q.ceil = p.ceil; }
    } else if (kd.speed !== undefined) { for (const q of run.ps) q.speed = kd.speed; }
    else if (o.k === 'gN') { if (p.flip) { p.flip = false; p.vy *= 0.5; } }
    else if (o.k === 'gF') { if (!p.flip) { p.flip = true; p.vy *= 0.5; } }
    else if (o.k === 'gT') { p.flip = !p.flip; p.vy *= 0.5; }
    else if (o.k === 'zN') p.mini = false;
    else if (o.k === 'zM') p.mini = true;
    else if (o.k === 'xR') run.mirror = true;
    else if (o.k === 'xN') run.mirror = false;
    else if (o.k === 'dO') { if (!run.dual) { run.dual = true; if (p.ceil === null) p.ceil = DUALH; const q = Object.assign({}, p, { used: new Set(p.used), flip: !p.flip, vy: 0, dash: null }); if (p.ceil !== null) q.y = p.ceil - size(p) - (p.y - p.floor); run.ps.push(q); } }
    else if (o.k === 'dF') { if (run.dual) { run.dual = false; run.ps.length = 1; if (!CORRIDOR[run.ps[0].mode]) run.ps[0].ceil = null; } }
    else if (o.k === 'tp') { p.y = Math.max(p.floor, p.y + (o.a || 0)); p.vy = 0; }
  }

  /** How far you got, 0..100. */
  PD.pct = (run, lvl) => clamp(Math.floor(run.ps[0].x / (lvl.len - 10) * 100), 0, 100);

  /* =====================================================================
   * 2. THE BOT: finds a way through a level (to check levels can be beaten)
   * ===================================================================== */
  /** A bot search you can run a bit at a time: job.run(steps) -> result or null (not done yet). */
  function solveJob(lvl, opts) {
    opts = opts || {};
    const every = opts.every || 6, run0 = opts.from ? PD.clone(opts.from) : newRun(lvl, opts.start);
    const seen = new Set();
    const key = run => { const p = run.ps[0]; return Math.round(p.x * 4) + ':' + Math.round(p.y * 8) + ':' + Math.round(p.vy) + ':' + (p.flip ? 1 : 0) + p.mode[0] + (p.mini ? 1 : 0) + (p.dash ? 'd' : '') + (p.grounded ? 'g' : '') + (p.buf > 0 ? 'b' : '') + (p.fresh ? 'f' : '') + (p.robotT >= 0 ? 'r' + Math.round(p.robotT * 40) : '') + p.used.size + ':' + p.speed + (run.ps.length > 1 ? ':' + Math.round(run.ps[1].y * 8) + (run.ps[1].flip ? 1 : 0) : ''); };
    const job = { steps: 0, best: { x: -1, path: [] }, stack: [{ run: run0, path: [], hold: !!run0.hold }], done: null, every };
    if (opts.untilX && run0.ps[0].x >= opts.untilX) job.done = { ok: true, path: [], steps: 0, every, x: run0.ps[0].x, end: run0 };
    job.run = n => {
      if (job.done) return job.done;
      const stop = job.steps + n, stack = job.stack;
      while (stack.length) {
        const node = stack.pop();
        for (const h of [true, false]) {
          const r = PD.clone(node.run); let ok = true;
          const press = h && !node.hold;
          for (let i = 0; i < every; i++) { step(r, lvl, { hold: h, press: press && i === 0 }, opts); job.steps++; if (r.dead) { ok = false; break; } if (r.done) break; }
          if (!ok) continue;
          r.hold = h;
          const path = node.path.concat([h ? 1 : 0]);
          if (r.ps[0].x > job.best.x) job.best = { x: r.ps[0].x, path };
          if (r.done || (opts.untilX && r.ps[0].x >= opts.untilX)) return (job.done = { ok: true, path, steps: job.steps, every, x: r.ps[0].x, coins: r.coins.size, end: r });
          const kk = key(r) + (h ? 'h' : '');
          if (seen.has(kk)) continue; seen.add(kk);
          stack.push({ run: r, path, hold: h });
        }
        if (job.steps > stop) return null;
      }
      return (job.done = { ok: false, path: job.best.path, steps: job.steps, every, x: job.best.x });
    };
    return job;
  }
  PD.solveJob = solveJob;
  /** Tries to beat a level. Returns { ok, path, every, x }. budget = how many steps it may try. */
  function solve(lvl, opts) { opts = opts || {}; const job = solveJob(lvl, opts); return job.run(opts.budget || 3e6) || { ok: false, path: job.best.path, steps: job.steps, every: job.every, x: job.best.x }; }
  PD.solve = solve;
  /* =====================================================================
   * 3. SMALL STORAGE for the ready-made levels: rows and columns of the same thing are written once.
   *    "B,3,0+4" = 4 blocks to the right, "B,3,0*4" = 4 blocks upwards. (Made by tools/pulse-levels.js)
   * ===================================================================== */
  PD.pack = objs => {
    const has = new Map(), out = []; for (const o of objs) has.set([o.k, o.x, o.y, o.r || 0, o.a || 0, o.g || 0].join(), o);
    for (const o of objs.slice().sort((a, b) => a.x - b.x || a.y - b.y)) {
      const id = (x, y) => [o.k, x, y, o.r || 0, o.a || 0, o.g || 0].join(); if (!has.has(id(o.x, o.y))) continue;
      let w = 1, h = 1; while (has.has(id(o.x + w, o.y))) w++; while (has.has(id(o.x, o.y + h))) h++;
      for (let i = 0; i < Math.max(w, h); i++) has.delete(w >= h ? id(o.x + i, o.y) : id(o.x, o.y + i));
      out.push(encode([o]) + (w >= h ? (w > 1 ? '+' + w : '') : '*' + h));
    }
    return out.join(';');
  };
  PD.unpack = str => { const out = []; for (const part of String(str || '').split(';')) { const m = /^(.*?)(?:([+*])(\d+))?$/.exec(part), o = decode(m[1])[0]; if (!o) continue; const n = +(m[3] || 1); for (let i = 0; i < n; i++) out.push(Object.assign({}, o, m[2] === '*' ? { y: o.y + i } : { x: o.x + i })); } return out; };

  /** Plays a found path back. */
  PD.replay = (lvl, res, start, fromRun) => { const r = fromRun ? PD.clone(fromRun) : newRun(lvl, start); let prev = !!r.hold; for (const h of res.path) { for (let i = 0; i < res.every; i++) step(r, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; } r.hold = prev; return r; };

  /* =====================================================================
   * 4. READY-MADE LEVELS (made by tools/pulse-levels.js, every one beaten by the bot)
   * ===================================================================== */
  const BUILTIN = [{"name":"First Steps","diff":1,"song":"happy","bg":"#2f6bff","ground":"#1d3fa8","speed":1,"data":"^,22,0;s,37,0;^,51,0;B,53,0+9;s,62,0;B,64,0+13;s,77,0;s,90,0;^,104,0;B,106,0+9;s,115,0;B,117,0+2;^,131,0;B,132,0+10;c,141,3;s,142,0;^,157,0;s,171,0;m1,180,1,0,7;q,202,8;w,207,0;B,211,0;B,211,9;w,214,1;/,223,0,3;/,223,1;^,223,9,2;/,224,0,2;/,224,1,1;s,226,0;^,226,9,2;^,228,0;^,228,9,2;^,232,0;/,232,7,3;/,232,8;^,232,9,2+2;s,233,0;/,233,7,2;/,233,8,1;^,236,0+2;^,236,9,2+2;q,243,9;w,247,1;w,251,9;B,260,0+15;B,260,8+6;B,260,9+15;B,263,7+3;c,268.5,4;B,272,1+3;m0,279,1,0,7;^,292,0;B,294,0+9;s,303,0;B,305,0+13;^,318,0;B,319,0+10;B,319,1+10;s,329,0;B,330,0+13;B,330,1+13;s,344,0;^,357,0;B,359,0+9;^,368,0;^,382,0;c,396,2;^,397,0;s,412,0;B,413,0+3;^,428,0;B,430,0+9;s,439,0;s,453,0;B,455,0+8;^,463,0"},{"name":"Bounce Town","diff":1,"song":"menu","bg":"#ff4fa8","ground":"#a52a6d","speed":1,"data":"^,8,0;s,23,0;s,38,0;B,40,0+9;s,49,0;B,50,0+9;B,50,1+9;s,59,0;B,61,0+2;B,61,1+2;^,63,0;s,76,0;s,90,0;^,105,0;B,107,0+9;^,116,0+13;B,118,1+9;py,140.5,0;B,145,2+3;B,147,0*2;s,161,0;B,163,0+10;py,171.5,1;s,175,0;c,189.5,2;^,190,0;py,204.5,0;^,208,0;py,221.5,0;^,224,0;s,225,0;B,225,3+13;^,226,0;s,227,0;^,228,0;s,229,0;^,230,0;s,231,0;^,232,0;s,233,0;^,234,0;s,235,0;^,236,0;s,237,0;^,238,0;s,239,0;B,239,4+3;^,240,0;s,241,0;^,242,0;s,243,0;^,244,0;m1,251,1,0,7;^,260,0+3;^,260,9,2+4;s,263,0;^,264,0+2;s,264,9,2;^,265,9,2;s,266,0;^,267,0+2;B,273,0+6;B,273,1+6;/,273,2,1;^,274,2;/,274,9,3;B,275,9+6;^,278,2;^,278,8,2;B,286,0+7;^,287,1;^,290,1;^,290,7,2;B,290,8+3;B,290,9+3;^,292,1;^,292,7,2;^,297,0;^,297,9,2;^,298,7,2+4;B,298,8+4;B,298,9+4;^,304,9,2+2;^,305,0;^,306,7,2+2;B,306,8+2;^,306,9+2;^,308,0+3;^,308,9,2+3;^,314,0;^,314,9,2;B,323,0*3;B,327,0+3;B,327,1+3;B,327,9+2;B,333,0*4;B,334,0*4;B,335,0*5;m0,343,1,0,7;c,355.5,2;oy,357.5,2;oy,360.5,4.5;oy,364.5,6;oy,385,2;oy,388,4.5;s,405,0+13;oy,406,2;oy,409,4.5;oy,411.5,7;s,430,0;s,445,0+13;oy,446.5,2;oy,449.5,4.5;oy,452,7;^,471,0+12;oy,472,2;oy,474.5,5;oy,477,7;py,494.5,0;^,497,0;oy,497,5;s,498,0;^,499,0;s,500,0;^,501,0;c,501.5,5.5;s,502,0;s,515,0;py,530.5,0;^,533,0+11;oy,534,5;oy,537.5,6.5;^,557,0;s,570,0;s,585,0+9;oy,587,1.5;oy,590,4;B,594,0*5;B,595,0*5;^,597,0"},{"name":"Roll Call","diff":2,"song":"office","bg":"#e0a020","ground":"#8f6210","speed":1,"data":"/g,9,0;B,11,0+3;/g,14,0,1;/,23,0;B,24,0+4;/g,28,0,1;^,39,0+2;B,41,0+10;^,51,0;s,52,0;B,52,1+3;B,54,0;s,55,0;/,67,0;B,68,0+5;/,68,1;B,69,1+2;/g,71,1,1;/g,73,0,1;/g,82,0;/,93,0;B,94,0+7;/,94,1;B,95,1+5;/,100,1,1;/,101,0,1;/,111,0;B,112,0+3;/g,115,0,1;^,124,0;B,125,0+3;B,125,1+3;^,128,0;m2,135,1,0,7;B,149,2+2;B,149,3+7;^,162,5,2;B,162,6*2;^,167,6,2;B,167,7;B,171,0*2;^,171,2;B,176,0;^,176,1;^,184,5,2;B,184,6*2;s,188,0;B,193,0;^,194,0;B,195,0;^,196,0;^,198,0;B,199,0;c,199,7;^,200,0;B,201,0;^,202,0;B,203,0;^,208,7,2;B,209,7;^,210,7,2;B,211,7;^,212,7,2;B,215,0;^,220,0+7;^,227,3,2+2;B,227,4+2;^,227,5+2;^,229,0+3;^,233,7,2+4;^,242,6,2+2;B,242,7+2;gN,251,1,0,7;m0,258,1,0,7;op,269.5,2;^,283,0+10;op,284,2.5;op,286,3.5;op,288,5;^,305,0+12;oy,307,2;op,309.5,4.5;op,312.5,5.5;s,329,0+11;op,330.5,2.5;op,332.5,3.5;op,335,4.5;m1,346,1,0,7;^,355,9,2;/,356,6,3;/,356,7;/,357,6,2;/,357,7,1;^,359,9,2+3;s,361,0;s,363,0;^,363,9,2;s,366,0;^,366,9,2;B,372,0;B,372,8*2;c,377,7;B,379,0*5;B,385,0+3;B,385,1+2;B,386,9+2;B,387,8;B,394,0+4;B,394,1;/,394,2,1;B,394,9+15;/,395,1,1;/,395,8,3;B,396,8+11;/,397,7,3;/,398,0,1;B,398,7+7;^,399,6,2;/,400,6,3;B,401,6+2;^,402,5,2;/,403,6,2;/,405,7,2;/,407,8,2;B,413,0+4;B,413,1+4;B,413,2+4;B,413,3+4;/,414,4;B,415,4+2;^,416,5;^,422,0;^,422,9,2;^,426,0;^,426,7,2;B,426,8*2;^,428,7,2;B,428,8*2;B,433,0;^,433,1;^,433,9,2;m2,441,1,0,7;^,451,7,2+3;w,452,5;B,453,4+2;B,453,5+14;^,457,0+3;^,467,7,2+3;w,471,4;^,476,0;s,481,0+3;q,482,2;s,485,0+7;q,487,2;/,489,7,3;/,490,6,3;B,490,7+6;q,491,2;B,491,6+4;s,493,0+2;/,495,6,2;s,496,0+5;q,496,2;/,496,7,2;q,500,3;s,503,0+4;s,507,7,2;m0,513,1,0,7;py,522.5,0;^,525,0+2;^,540,0;B,541,0+8;B,541,1+8;^,549,0;c,549,4.5;B,550,0+8;B,550,1+8;B,550,2+8;s,558,0+2;B,573,0+4;py,587.5,0;^,590,0+2;^,605,0+2;s,621,0;op,621,2.5;^,637,0+2;py,651.5,0;s,654,0+2"},{"name":"Sky Hopper","diff":2,"song":"rpg","bg":"#18b8c9","ground":"#0d6f7a","speed":1,"data":"^,8,0;^,22,0;B,24,0+9;py,31.5,1;^,34,0+7;oy,35,6;^,51,0+2;py,65.5,0;^,68,0;B,69,0*4;^,70,0;B,70,3+11;s,71,0;B,72,0*3;^,73,0;B,75,0+4;B,75,1*2;B,78,1*2;^,79,0+6;s,97,0;B,99,0+3;/,113,0;B,114,0;/,115,0,1;/,123,0;^,125,0+9;oy,126.5,2;op,129.5,4.5;^,146,0;^,161,0;^,175,0+2;m3,184,1,0,7;B,206,0+14;B,206,1+14;B,206,2+14;B,213,3+7;B,214,4+6;B,216,5+4;^,224,0;B,225,0*3;^,225,3;^,226,0+2;s,228,0+2;c,229.5,6.5;B,230,0;^,230,1;^,231,0+4;^,232,9,2+6;B,235,0;^,235,1;^,236,0+2;B,242,0+8;^,242,9,2+2;^,243,1;/,244,1;s,244,9,2;/,245,1,1;^,245,9,2;s,246,9,2;^,247,1;^,247,9,2;/,248,1;/,248,8,2;B,248,9;B,249,1;/,249,2;/,249,9,2;^,250,0+5;B,255,0+7;B,255,1+7;B,255,2+7;B,255,3+7;/,256,4;/,257,4,1;^,258,4;/,260,4;B,261,4;^,261,5;s,266,0;s,266,9,2;^,267,0+7;^,267,9,2+4;s,271,9,2;^,272,9,2+2;B,273,1;^,273,2;s,274,0;^,275,0+3;s,278,0;^,279,0+6;^,289,0;B,290,0*5;^,291,0+6;B,297,0+2;B,297,1+2;^,299,0+2;s,299,9,2+2;s,301,0;^,301,9,2+2;^,302,0+3;s,303,9,2+2;B,305,0;B,305,8*2;^,306,0+2;^,306,9,2+2;m0,312,1,0,7;pp,325.5,0;B,337,0+3;B,337,1+3;pp,351.5,0;B,354,0+9;pp,361.5,1;s,364,0;pp,377.5,0;s,388,0+2;pp,400.5,0;B,403,0+8;pp,410.5,1;^,413,0;B,414,0+8;pp,420.5,1;^,423,0;^,436,0+2;c,436,2.5;B,438,0+3;m2,448,1,0,7;s,455,7,2+7;q,456,4;B,459,5+2;B,459,6+10;s,463,0+2;s,463,7,2+7;s,466,0+4;q,466,2;B,467,1+5;B,467,2+2;^,481,3,2+3;B,481,4+3;B,481,5+3;^,481,6+3;^,486,7,2;^,489,0+3;^,493,0+3;^,503,6,2+2;B,503,7+2;^,507,6,2+2;B,507,7+2;B,512,0+2;^,512,1+2;B,517,0+2;^,517,1+2;B,517,3+11;B,517,4+3;B,522,0+2;^,522,1+2;gN,534,1,0,7;m3,543,1,0,7;^,552,0+2;^,552,9,2+5;B,553,2+4;s,554,0+2;^,556,0+2;s,558,0;^,559,0+7;B,559,3+4;^,570,0+2;B,572,0*5;^,572,5;s,573,0;^,574,0+2;B,576,0*3;^,576,3;^,577,0;s,578,0;B,579,0*2;^,579,2;^,580,0+2;B,582,0;^,582,1;s,582,9,2;^,583,0;^,583,9,2+3;s,584,0;B,585,0;^,585,1;^,586,0+3;B,586,9+3;^,593,0+9;w,599,5;s,602,0;^,603,0+2;s,605,0+2;^,607,0+4;B,615,0+14;B,615,1+14;B,615,2+14;B,615,3+9;B,617,4+6;B,628,3;m0,635,1,0,7;c,635,5.5;/g,649,0;B,651,0+2;/g,651,1;^,653,0+7;oy,655,2;^,672,0+2;B,673,1+9;B,675,0;q,676,0;B,678,0;pp,680.5,2;B,681,0;q,683,0;pp,694.5,0;B,697,0+8;pp,704.5,1;oy,706,3.5;^,708,0;pp,723.5,0;^,726,0+14;oy,726,2;B,730,2+13;pp,741.5,3;B,744,0;^,758,0"},{"name":"Upside Town","diff":2,"song":"mystery","bg":"#2f8fd0","ground":"#174f7a","speed":1,"data":"^,8,0;B,9,0+8;q,17,0;B,18,0+7;B,18,1+7;B,18,2+7;^,25,0+2;^,40,0+2;^,55,0;s,56,0;pp,67.5,0;^,78,0;s,79,0;B,79,1+9;^,80,0;s,81,0;^,82,0;s,83,0;^,84,0;pp,86.5,2;^,89,0;^,103,0+6;oy,104.5,2;/g,122,0;B,124,0+2;/g,124,1;s,126,0+2;B,132,9+124;ob,139.5,2.5;ob,142,7.5;ob,144,2;ob,155,5.5;ob,157,0.5;ob,159,6;s,165,8,2+22;^,170,0;ob,186,2.5;c,186.5,3.5;^,187,0;ob,188,7.5;s,190,8,2+11;ob,200,2.5;^,201,0;ob,202,7.5;s,204,8,2+11;^,213,0;s,214,0;ob,214,2.5;^,215,0;s,216,0;ob,216,7.5;^,217,0;^,217,8,2;s,218,0;ob,218,2;^,219,0;s,220,0;^,221,0;s,222,0;^,223,0;s,224,0;^,225,0;s,226,0;^,227,0;s,228,0;^,229,0;ob,229,5.5;^,229,8,2+2;ob,231,0.5;^,232,0+8;gN,237,1,0,7;^,239,8,2;m1,247,1,0,7;gF,252,1,0,7;gN,274,1,0,7;B,283,7+6;B,283,8+10;B,283,9+10;^,285,0;^,290,0;gF,298,1,0,7;^,307,9,2;w,308,6;q,308,8*2;^,309,9,2+2;^,310,7,2;s,311,9,2;w,312,7;q,312,9;s,313,0;^,313,9,2+3;^,314,0;^,314,8,2;s,315,0;gN,321,1,0,7;B,330,0+14;B,330,7*3;B,331,7*3;/,332,7,2;B,332,8+2;B,332,9+15;/,334,1;/,334,8,2;B,335,1+7;/,336,2;B,337,2+3;/,340,2,1;/,342,1,1;/,342,8,3;/,343,7,3;B,343,8+4;/,344,0,1;B,344,7+3;/,346,6,3;m0,351,1,0,7;c,353.5,1.5;B,355,7+67;pb,364.5,0;gN,369,1,0,7;^,381,0;^,381,6,2;s,382,6,2;^,383,6,2;s,384,6,2;^,385,6,2;s,386,6,2;^,387,6,2;s,388,6,2;^,389,6,2;s,390,6,2;^,391,6,2;s,392,6,2;^,393,6,2;pb,395.5,0;^,398,0+6;pb,405.5,6,2;B,410,6+47;s,413,5,2;pb,416.5,0;^,419,0+20;s,426,5,2;pb,440.5,5,2;m2,447,1,0,7;s,454,7,2+3;q,455,4;gF,457,1,0,7;s,459,7,2;s,460,0+2;q,462,2;s,464,0+5;s,469,7,2;s,471,7,2+4;q,472,4;s,476,7,2+3;gF,479,1,0,7;q,479,5;s,481,7,2;s,492,0;B,493,0*3;^,493,3;s,494,0+2;B,496,0*2;^,496,2;^,500,6,2;B,500,7;^,503,5,2;B,503,6*2;s,504,7,2+2;B,508,0*2;^,508,2;B,511,0*2;^,511,2;s,512,0+2;B,514,0;^,514,1;s,515,0+3;c,515,7;s,519,7,2;m0,525,1,0,7;B,525,9+106;B,532,8;pb,534.5,0;^,537,0+18;/g,545,8,3;pb,556.5,8,2;^,559,8,2+7;pb,567.5,0;s,570,0+10;ob,578.5,5.5;s,579,8,2;ob,580.5,0.5;^,582,0;s,583,0;^,584,0;s,585,0;^,586,0;gN,586,1,0,7;s,587,0;^,588,0;^,588,8,2;pb,598.5,0;s,601,0+10;^,609,8,2;ob,610,5.5;s,610,8,2;^,611,8,2;ob,612,0.5;s,612,8,2;s,613,0+2;^,613,8,2;ob,614,6;s,614,8,2;^,615,8,2"},{"name":"Zig Zag","diff":3,"song":"chase","bg":"#7d3cff","ground":"#4a1fa6","speed":1,"data":"^,7,0+2;q,14,3;py,21.5,0;B,22,8+4;B,24,0+2;^,26,0;q,28,5;/,40,0;^,41,-1,2;B,41,0+10;/,41,1;B,42,1+7;/,42,2;B,43,2+4;B,43,6+5;/g,47,2,1;/g,49,1,1;^,50,-1,2;/g,51,0,1;q,59,3;^,61,0+3;B,68,3+5;/,77,0;^,78,-1,2;B,78,0+2;/,78,1;B,79,1;/,79,2;^,80,0;s,81,0;^,82,0;op,82,4;s,83,0;^,84,0;oy,84.5,5.5;s,85,0;^,86,0;s,87,0;^,88,0;B,88,6+2;s,89,0;^,90,0;s,91,0;^,92,0;q,100,2;/g,103,0;B,105,0+7;/g,105,1;^,106,5,2+2;B,106,6+2;B,107,1+4;^,110,-1,2+2;/,111,1,1;/,112,0,1;w,117,3;/g,120,0;^,123,0;oy,130.5,2.5;q,131,0+2;B,134,3+2;B,135,0*3;^,136,0;s,137,0;m4,144,1,0,7;^,169,9,2+3;w,171,5;/,172,0;s,172,9,2;B,173,0+2;/,173,1;^,173,9,2+6;/,174,1,1;/,175,0,1;w,175,7;s,179,9,2;c,179.5,2.5;/,180,0;^,180,9,2;B,181,0+3;/,181,1;w,181,7;s,181,9,2;/,182,1,1;^,182,9,2+2;/,183,1;^,188,0;B,189,0*5;B,190,0*5;s,191,0;^,192,0+2;B,194,0*5;^,194,9,2;B,195,0*5;B,196,0*5;s,197,0;^,198,0+2;^,198,9,2+3;s,200,0;B,201,0+3;B,201,7*3;B,202,8*2;B,203,1;B,203,9;^,204,0+4;^,204,9,2+4;B,212,0+8;/,212,1,1;B,212,6+5;B,212,7+10;B,212,8+10;B,212,9+10;/,213,5,3;/,214,5,2;/,217,1;/,217,6,2;B,218,1;/,219,1,1;/,219,6,3;/,220,0,1;/,220,5,3;B,220,6+2;/,221,4,3;B,221,5;/,222,9,3;/,223,8,3;B,223,9+4;/,224,7,3;B,224,8+2;/,225,7,2;/,226,8,2;/,227,9,2;^,228,9,2+3;/,229,0;/,230,0,1;B,235,0+8;/,235,1;/,235,6,2;B,235,7*3;B,236,1+5;/,236,2;/,236,7,2;B,236,8+12;B,236,9+15;B,237,2+3;/,237,3;/,238,3,1;/,239,7,3;/,240,2,1;B,240,7+7;/,241,1,1;/,241,6,3;B,242,6+4;/,243,0,1;/,243,5,3;^,244,0;B,244,5;/,245,0;/,245,5,2;B,246,0+5;/,246,1;/,246,6,2;B,247,1+4;/,247,2;/,247,7,2;B,248,2+3;/,248,3;/,248,8,2;B,249,3+2;/,249,4;/,250,4,1;s,255,0+2;/,255,7,3;B,255,8+6;B,255,9+7;B,256,7+4;B,257,0;^,257,1;^,258,0+4;/,258,6,3;/,259,6,2;/,260,7,2;/,261,8,2;s,262,0;/,262,9,2;^,263,0;q,263,3;s,264,0;^,265,0;s,266,0;^,267,0;B,268,0*4;^,268,4;^,269,0;s,270,0;^,271,0+4;m0,279,1,0,7;B,282,9+93;s,289,8,2;pb,291.5,0;^,294,0;s,295,0;^,296,0;s,297,0;^,298,0;s,299,0;^,300,0;s,301,0;^,301,8,2+2;^,302,0;s,303,0;^,304,0;s,305,0;^,306,0;s,307,0;^,308,0;s,309,0;^,310,0;s,311,0;^,312,0;s,313,0;^,314,0;s,315,0;^,316,0;/g,316,8,3;s,317,0;^,318,0;B,318,8+5;s,319,0;^,320,0;s,321,0;^,322,0;s,323,0;/,323,8,2;^,324,0;s,325,0;^,326,0;s,327,0;^,328,0;s,329,0;^,330,0;s,331,0;^,332,0;s,333,0;/g,333,8,3;^,334,0;s,335,0;B,335,8+3;^,336,0;s,337,0;^,338,0;/g,338,8,2;s,339,0;^,340,0;s,341,0;c,341.5,8;^,342,0;s,343,0;^,344,0;s,345,0;^,346,0;s,347,0;^,348,0;s,349,0;^,349,8,2+3;^,350,0;ob,350,5.5;s,351,0;ob,351.5,1.5;^,352,0;s,353,0;^,354,0;s,355,0;^,356,0;s,357,0;gN,357,1,0,7;^,358,0;s,359,0;^,359,8,2+2;B,363,8+58;^,370,0+3;ob,370,2.5;^,370,7,2;ob,371.5,7;^,373,7,2+33;^,381,0+2;/g,396,0;B,398,0+7;/g,398,1;^,399,-1,2+2;B,400,1+4;^,404,-1,2;/,404,1,1;/,405,0,1;m3,411,1,0,7;^,420,0;B,420,9+4;B,421,0+7;B,422,1+6;^,422,2;^,422,8,2;B,424,2+4;^,424,9,2+2;B,427,3;s,432,0;^,433,0+13;^,434,3,2+2;B,434,4+2;^,434,5+2;^,437,2,2+3;B,437,3+3;^,437,4+3;^,443,3,2+2;B,443,4+2;^,443,5+2;^,450,0+4;s,454,0+3;^,457,0+5;B,457,1*3;^,457,4;s,462,0;^,463,0+3;s,466,0+3;B,466,1*4;^,466,5;^,469,0;s,470,0;^,471,0+3;B,478,0+15;B,478,1+15;B,478,2+15;B,478,3+15;B,481,4+12;B,487,5+6;c,497,7;m4,498,1,0,7;/,507,0,1;^,507,9,2+3;/,509,0;q,509,6;B,510,0+10;/,510,1;s,510,9,2;B,511,1+9;/,511,2;^,511,9,2+3;B,512,2+4;/,512,3;B,513,3+2;/,513,4;/,514,4,1;s,514,9,2;/,515,3,1;w,515,9;/,516,2,1;^,516,9,2+3;/,519,2;s,519,9,2;B,524,0+18;B,524,1+18;B,524,2+18;/,524,3;/,524,7,2;B,524,8+4;B,524,9+5;B,525,3;/,526,3,1;/,526,7,3;/,527,7,2;/,528,3;/,528,8,2;B,529,3+5;/,529,4;/,529,9,2;B,530,4+3;/,530,5;B,531,5;/,532,5,1;/,533,4,1;/,533,9,3;/,534,3,1;/,534,8,3;B,534,9+4;/,535,7,3;B,535,8+2;/,536,7,2;/,537,3;/,537,8,2;B,538,3+4;/,538,4;/,538,9,2;B,539,4+2;/,539,5;/,540,5,1;/,540,9,3;/,541,4,1;/,541,8,3;B,541,9;^,546,0+8;B,546,9+3;/,547,8,3;q,548,3;/,548,8,2;/,549,9,2;q,553,5;s,554,0;^,555,0+4;/,555,9,3;B,556,9;/,557,9,2;s,559,0;B,560,0*4;^,560,4;s,561,0+3;/,561,9,3;B,562,9;/,563,9,2;^,564,0+4;q,566,4;/,567,9,3;/,572,0;/,572,4,3;B,572,5*5;/,573,0,1;/,573,4,2;B,573,5*5;/,574,0;/,574,5,2;B,574,6*4;B,575,0+3;/,575,1;/,575,6,2;B,575,7+9;B,575,8+10;B,575,9+13;B,576,1;/,577,1,1;/,577,6,3;/,578,0,1;/,578,5,3;B,578,6+5;/,579,4,3;B,579,5+2;/,580,4,2;/,581,0;/,581,5,2;B,582,0+8;/,582,1;B,583,1+7;/,583,2;/,583,6,2;B,584,2+6;/,584,7,2;/,585,3;/,585,8,2;B,586,3+4;/,586,4;B,587,4+3;/,588,5;B,589,5;/,589,6;m0,594,1,0,7"},{"name":"Shrink Ray","diff":3,"song":"office","bg":"#d048b8","ground":"#7a1f6a","speed":1,"data":"w,4,3;pp,6.5,0;B,9,0+15;oy,9,2;B,12,1+12;B,12,2+12;B,12,3+12;^,15,6,2+3;B,15,7+3;q,21,7;s,24,0+11;oy,25,6.5;oy,27.5,9;w,37,3;B,46,5+5;pp,46.5,0;^,49,0;^,57,4,2+5;B,57,5+5;^,59,0+2;w,66,3;w,72,3;/g,74,0;B,76,0+2;/g,76,1;s,78,0+2;B,80,0+7;w,82,5;^,87,0+11;oy,89,3;w,90,8;oy,92,5;q,96,11;w,101,3;/,110,0;B,111,0+7;/,111,1;^,112,-1,2;B,112,1+4;^,112,5,2+2;B,112,6+2;^,114,-1,2;/g,116,1,1;^,117,-1,2;/g,118,0,1;zM,126,1,0,7;B,134,0+9;B,144,0+2;B,144,1+2;^,157,0;^,167,0;B,168,0+7;^,175,0+2;B,177,0+7;q,184,0;^,198,0;c,198,1.5;^,209,0;^,217,0;^,226,0;^,234,0;B,235,0+2;zN,243,1,0,7;m1,246,1,0,7;zM,251,1,0,7;zN,273,1,0,7;B,282,0+8;B,282,1+8;B,282,2+8;B,282,3+6;^,283,9,2;^,285,9,2;s,286,9,2+2;/,288,3,1;^,288,9,2+2;zM,295,1,0,7;B,305,0*3;B,305,9;B,310,0*3;B,310,7*3;B,316,0*4;B,316,9+2;B,317,0*4;^,322,0+2;^,322,9,2;/,323,1,3;/,323,2;/,323,8,3;/,323,9;/,324,1,2;/,324,2,1;/,324,8,2;/,324,9,1;s,325,0+2;^,325,9,2+2;^,327,0+3;/,327,1,3;/,327,2;/,327,8,3;/,327,9;/,328,1,2;/,328,2,1;/,328,8,2;/,328,9,1;^,329,9,2;/,330,7,3;/,330,8;^,331,0;/,331,7,2;/,331,8,1;^,331,9,2+2;^,334,9,2;s,335,9,2;/,337,4,3;/,337,5;^,337,9,2;/,338,4,2;/,338,5,1;^,339,9,2;^,341,9,2;zN,347,1,0,7;m2,353,1,0,7;zM,360,1,0,7;c,371.5,2;^,372,0;^,374,1,2+2;B,374,2+2;^,374,3+2;B,379,2+10;B,379,3+2;^,383,7,2+3;B,387,5+2;B,387,6+4;w,395,2;^,398,0+5;w,400,4;w,409,4;^,413,7,2+4;B,414,3+2;B,415,4+10;w,416,5;w,423,5;zN,430,1,0,7;m3,433,1,0,7;zM,439,1,0,7;B,449,0+14;B,449,1+14;B,449,2+14;B,449,3+14;B,449,4+14;/,449,5,1;/,451,5;B,452,5+11;/,454,6;B,455,6+3;/,458,6,1;/,459,6;B,460,6+3;^,467,0+2;^,468,9,2+6;B,469,0*3;^,469,3;^,470,0+2;s,472,0;B,473,0*3;^,473,3;^,474,0+3;s,477,0;^,478,0;^,483,0;s,484,0;^,485,0;s,486,0+2;^,488,0+2;B,490,0+8;B,490,1+8;B,490,2+6;B,490,3+5;B,490,4+4;/,490,5,1;^,492,5;/,494,4,1;/,495,3,1;/,496,2,1;/,496,9,3;/,497,8,3;B,497,9;^,502,0;^,502,9,2;B,503,0*2;B,503,8*2;^,504,0+3;^,504,9,2+5;s,507,0;^,508,0;B,509,0+3;B,509,1+3;B,509,2+3;B,509,9+3;B,510,3+2;s,512,0;^,512,9,2+12;^,513,0;s,514,0;^,515,0+3;B,518,0*5;B,519,0*4;^,520,0+4;zN,529,1,0,7;c,534.5,7;m0,535,1,0,7;zM,544,1,0,7;w,553,4;^,554,0;^,562,0+3;oy,562.5,1.5;q,563,6;B,574,2+2;/,579,0;^,580,-1,2+2;B,580,0+2;/,580,1;B,581,1;/,581,2;^,582,0+3;B,596,4+4;^,598,0;B,606,4+2;^,608,0+13;op,609,1.5;B,611,1+7;py,632.5,0;^,635,0;s,636,0;zN,642,1,0,7"},{"name":"Metal Legs","diff":3,"song":"battle","bg":"#ff7a1a","ground":"#a8480a","speed":1,"data":"q,4,3;^,7,0+2;/g,22,0;B,24,0+8;/g,24,1;B,26,1+4;^,29,-1,2;/g,30,1,1;q,30,5;/g,32,0,1;^,40,0;s,41,0;^,52,0+2;w,60,3;^,66,0+2;B,69,5+4;/,81,0;^,82,-1,2;B,82,0+10;/,82,1;B,83,1+7;/,83,2;B,84,2+4;/g,88,2,1;B,89,6+5;^,90,-1,2;/g,90,1,1;/g,92,0,1;q,96,3;^,103,0;B,104,0+8;q,105,6;^,112,0+6;oy,112.5,3.5;m5,123,1,0,7;B,135,1+3;^,150,0+2;B,153,0*2;s,154,0+2;B,154,1+9;B,156,0;^,157,0;B,159,0;q,160,0+2;B,162,0+4;B,165,1+2;^,166,0;^,178,0;B,179,0+9;^,188,0;s,189,0;^,203,0+2;^,216,0;B,217,0+8;B,226,0+9;^,235,0+18;B,236,2+11;c,245.5,6;B,248,4+2;B,263,0+9;^,272,0;B,273,0+11;^,284,0;B,285,0+9;B,285,1+9;s,294,0;B,295,0*4;B,296,0*4;B,297,0*4;s,298,0+2;m0,306,1,0,7;or,316.5,2.5;or,320,7;or,324.5,11.5;or,347.5,2.5;w,361,5;s,363,0+19;or,364.5,2.5;or,368.5,6.5;or,372,11.5;q,387,3;^,394,0+19;or,395.5,2.5;or,399.5,6.5;or,403.5,11;^,425,0;s,426,0;^,427,0;or,427.5,2;s,428,0;^,429,0;s,430,0;^,431,0;or,431,6.5;s,432,0;^,433,0;s,434,0;or,434.5,11.5;^,435,0;s,436,0;^,437,0;s,438,0;^,439,0;s,440,0;^,441,0;s,442,0;^,443,0;m4,450,1,0,7;zM,454,1,0,7;/,463,0;^,463,9,2;/,464,0,1;s,464,9,2;/,465,0;^,465,9,2+2;B,466,0+4;/,466,1;c,466,7;B,467,1+2;/,467,2;/,467,9,3;/,468,2,1;/,468,9,2;/,469,1,1;^,469,9,2;/,470,0,1;B,470,7*3;B,471,0+7;B,471,1+7;/s,471,2;/s,471,7,2;B,471,9;B,472,2+6;B,472,3+6;/s,472,4;/,472,9,2;B,473,4+5;B,473,5+5;zN,482,1,0,7;B,492,0+12;B,492,1+3;B,492,2+2;/,492,7,2;B,492,8+8;B,492,9+12;/,493,7,3;/,494,2,1;/,494,6,3;B,494,7+5;/,495,1,1;/,495,5,3;B,495,6+3;B,496,5;/,497,1;/,497,5,2;B,498,1+6;/,498,2;/,498,6,2;B,499,2+5;/,499,7,2;/,500,3;/,500,8,2;B,501,3+3;/,502,8,3;B,503,8;zM,508,1,0,7;s,517,0;/,517,9,2;^,518,0+9;q,519,3;/,519,9,3;/,520,9,2;/,523,9,3;/,524,8,3;B,524,9+10;q,525,2;B,525,8+2;s,527,0+2;/,527,8,2;^,529,0+5;/,529,8,3;B,530,8;/,531,8,2;/s,533,7,3;zN,538,1,0,7;m0,543,1,0,7;pr,555.5,0;q,583,5;^,585,0+2;B,592,3+2;pr,599.5,0;^,602,0+3;q,612,3;pr,614.5,0;q,617,0+3;B,619,3+14;^,620,7,2+4;B,620,8+4;B,621,0+4;B,621,1*2;B,624,1*2;^,625,0;s,626,0;B,627,0*3;^,628,0+2;B,630,0*3;q,630,8;pr,631.5,4;^,635,0+3;B,645,3+4;pr,651.5,0;s,654,0+3;pr,669.5,0;^,672,0+2;B,674,3+14;B,675,0*3;^,676,0+2;B,678,0*3;q,679,0+2;c,679,4;B,681,0+4;B,681,1*2;B,684,1*2;^,685,0;s,686,0;^,686,4;B,687,0*3;B,687,4*2;B,688,5+2;^,689,0+3;m5,698,1,0,7;q,707,4;py,708.5,0;^,711,0+2;w,721,4;w,730,3;^,735,0;B,736,0;py,747.5,0;q,750,0+3;B,752,2+12;B,753,0+4;B,753,1;B,754,6+3;B,756,1;^,757,0;s,758,0;B,759,0*2;^,760,0+2;B,762,0*2;py,763.5,3;B,766,0+3;^,770,7,2+5;B,770,8+5;s,782,0+6;oy,783.5,1;B,785,7+2;q,794,3;/g,801,0;B,803,0+6;/g,803,1;B,805,1+2;^,807,-1,2;/g,807,1,1;/g,809,0,1;m0,816,1,0,7"},{"name":"Looking Glass","diff":4,"song":"mystery","bg":"#ff9d2e","ground":"#8a4f0f","speed":1,"data":"^,4,4,2+2;B,4,5+2;^,6,0+2;B,8,0+6;q,9,5;^,14,0;s,15,0;/,25,0;B,26,0;/g,27,0,1;B,29,3+4;py,34.5,0;B,37,0+2;^,52,0;s,53,0;B,57,3+4;/,66,0;q,67,5;^,68,0+11;or,69.5,2;B,74,5+2;/,88,0;B,89,0+2;/,89,1;/,90,1,1;/,91,0,1;py,97.5,0;^,100,0;s,101,0;^,102,0;B,102,2+13;s,103,0;^,104,0;s,105,0;^,106,0;s,107,0;^,108,0;s,109,0;^,110,0;s,111,0;py,113.5,3;^,116,0+3;q,121,5;q,130,3;py,132.5,0;s,135,0+8;or,135.5,5;xR,148,1,0,7;B,171,0+3;xN,180,1,0,7;^,187,0;q,189,5;c,199,1.5;B,199,6+3;^,200,0+47;oy,202,2;B,206,1+7;w,206,7;B,215,1+12;q,215,7;q,220,5;oy,228,4;B,232,4+12;B,235,8+3;q,242,10;^,243,5;m1,253,1,0,7;xR,257,1,0,7;B,265,0+18;B,265,1;B,265,9+7;q,266,8;^,267,1;^,267,7,2;B,267,8+4;B,268,7+2;^,270,1;^,270,7,2;B,272,1+11;B,273,2+8;B,274,3+5;^,275,4;B,276,4+2;q,279,3;^,281,2;B,281,9+2;xN,288,1,0,7;^,297,0+2;^,297,9,2;q,298,9;q,299,0;^,299,9,2;q,300,8;s,301,0;^,301,9,2;q,302,6;s,302,9,2;^,303,9,2+4;q,304,5;^,306,0;^,311,0;^,311,9,2;^,313,0;^,313,9,2;s,314,0;^,315,0;s,316,0;^,316,3,2+2;B,316,4+2;^,316,5+2;^,317,0+2;s,319,0;/,320,0,3;/,320,1;/,321,0,2;/,321,1,1;^,321,9,2+4;^,322,0+3;/,325,0,3;/,325,1;s,325,9,2;/,326,0,2;/,326,1,1;^,326,9,2+8;s,327,0;B,328,0+2;B,328,1+2;^,328,2+2;^,330,0+4;m5,339,1,0,7;s,352,0+2;B,352,5+5;B,354,0+8;w,358,4;pp,360.5,1;^,363,0;q,366,3;pp,375.5,0;c,376,2;B,378,0+10;q,388,0;^,389,0;pp,401.5,0;w,403,6;B,404,0+3;^,416,0+3;^,420,6,2+4;B,420,7+4;pp,432.5,0;^,435,0;B,435,5+3;s,443,0+3;op,443,2;m2,452,1,0,7;xR,454,1,0,7;s,461,7,2+3;s,463,0;s,465,0+7;B,468,2+9;B,468,3+2;^,472,7,2+5;s,473,0+5;q,479,3;s,480,0+6;w,483,4;q,484,4;/g,485,7,3;s,487,0;/g,487,6,3;B,487,7+4;^,488,0+2;/g,489,5,3;B,489,6+2;^,494,0;B,495,0*3;^,495,3;^,496,0+2;B,498,0*2;^,498,2;^,499,0+2;^,502,0+2;^,504,7,2+3;^,507,4,2;B,507,5*3;s,508,7,2+3;B,510,3+2;B,510,4+8;^,511,6,2;B,511,7;s,512,7,2+2;^,513,0;B,514,0;^,514,1;^,514,6,2;B,514,7;s,515,0+3;s,515,7,2+4;xN,523,1,0,7;B,529,4+3;B,529,5+9;^,533,0+5;c,533.5,4;^,540,7,2+7;^,544,4,2+3;B,544,5+3;^,544,6+3;/s,547,0;B,548,0+2;/g,548,1,1;w,548,5;^,548,7,2+4;/g,550,0,1;m3,557,1,0,7;xR,562,1,0,7;^,571,0+4;B,572,2+8;B,575,0*2;^,576,0;s,577,0+2;^,578,9,2+2;^,579,0+2;B,580,3+4;s,581,0;^,582,0+2;s,584,0;^,589,0;s,590,0;B,590,1*3;^,590,4;^,591,0+14;B,594,1*2;^,594,3;B,597,1*2;^,597,3;^,599,9,2+2;s,601,9,2;^,602,7,2;B,602,8;^,602,9,2+3;xN,610,1,0,7;/,618,0;/,619,0,1;/,620,0;q,620,3;B,621,0+6;/,621,1;B,622,1+4;/,622,2;q,622,3;B,623,2+2;/,623,3;/,624,3,1;/,625,2,1;/,626,1,1;q,626,3;/,627,0,1;^,628,0+2;q,628,2;q,630,0;s,630,9,2;^,631,0;^,631,9,2;m0,637,1,0,7"},{"name":"Web Walker","diff":4,"song":"spooky","bg":"#3b2fc9","ground":"#221a80","speed":1,"data":"B,1,9+88;^,2,8,2;s,3,8,2;^,4,8,2;s,5,8,2;^,6,8,2;B,7,0+2;ob,7,2.5;s,7,8,2;ob,9,7.5;^,10,8,2;s,11,8,2;^,12,8,2;s,13,8,2;^,14,8,2;s,15,8,2;^,16,8,2;s,17,8,2;^,18,8,2;/,19,0;s,19,8,2;^,20,0+6;^,20,8,2;s,21,8,2;ob,21.5,2;^,22,8,2;ob,23.5,7.5;^,25,8,2+12;/s,33,0;^,34,0+40;ob,36,4.5;/g,45,8,3;/g,47,7,3;B,47,8+6;B,49,7+3;/,52,7,2;/,53,8,2;/s,61,7,3;B,62,7+2;B,62,8+4;/g,64,7,2;/g,66,8,2;gN,71,1,0,7;^,73,8,2;^,83,0;B,84,0+6;s,90,0+2;w,99,3;^,104,0;q,105,0;B,105,6+4;B,106,0+3;m6,115,1,0,7;B,126,3+3;B,126,4+12;^,141,7,2+8;^,152,0+4;B,161,7;^,162,7,2;B,163,7;^,164,7,2;B,167,7;^,168,7,2;B,169,7;^,170,7,2;B,173,0;^,174,0;B,175,0;^,176,0;B,177,0;B,178,2+4;B,178,3+3;s,183,7,2+3;q,188,3;s,188,7,2+5;B,191,3+3;B,191,4+9;s,194,0+2;q,194,5;s,195,7,2+3;s,199,7,2+5;q,201,4;q,205,5;s,207,0+4;q,209,3;^,217,6,2+2;B,217,7+2;c,223.5,7;B,227,0+2;^,227,1+2;m0,238,1,0,7;B,238,7+40;oy,249,2;og,252,4.5;gN,260,1,0,7;B,265,8+148;oy,271,2.5;s,272,0+28;og,274,5;^,278,7,2;^,291,7,2;s,292,7,2;oy,292.5,5;^,293,7,2;s,294,7,2;og,295,2.5;^,295,7,2;s,296,7,2;^,297,7,2;s,298,7,2;^,299,7,2;s,300,7,2;^,301,7,2;s,302,7,2;^,303,7,2;s,304,7,2;^,305,7,2;s,306,7,2;^,307,7,2;s,308,7,2;^,309,7,2;s,310,7,2;^,311,7,2;B,312,0;s,312,7,2;^,313,0;^,313,7,2;s,314,7,2;s,319,7,2+13;^,322,0;s,323,0;^,324,0;oy,324,2;s,325,0;^,326,0;s,327,0;og,327,4.5;^,328,0;s,329,0;^,330,0;s,331,0;^,332,0;s,333,0;^,334,0;s,335,0;^,336,0;s,337,0;^,338,0;s,339,0;^,340,0;s,341,0;^,342,0;s,343,0;^,344,0;^,344,7,2;s,345,0;s,345,7,2;^,346,0;s,347,0;^,348,0;s,349,0;^,350,0;s,351,0;^,352,0;s,353,0;^,354,0;s,355,0;^,356,0;s,357,0;^,358,0;^,358,7,2;oy,358.5,4.5;s,359,0;s,359,7,2;^,360,0;^,360,7,2;s,361,0;og,361,2;s,361,7,2;^,362,0;^,362,7,2;s,363,0;s,363,7,2;^,364,0;^,364,7,2;s,365,0;s,365,7,2;^,366,7,2;s,367,7,2;^,368,7,2;s,369,7,2;^,370,7,2;s,371,7,2;^,372,7,2;s,373,7,2;^,374,7,2;s,375,7,2;^,376,7,2;s,377,7,2;s,378,0+16;^,378,7,2;s,379,7,2;oy,380,2;^,380,7,2;s,381,7,2;^,382,7,2;og,383,4;s,383,7,2;^,384,7,2;s,385,7,2;^,386,7,2;s,387,7,2;gN,391,1,0,7;^,393,7,2;m4,399,1,0,7;/,407,0;/,407,6,2;B,407,7+6;B,407,9+6;/,408,0,1;/,409,0;B,410,0+2;/,410,1;/,411,1,1;/,412,0,1;s,413,0;/,413,9,3;^,414,0;c,414,4;/,414,8,3;B,414,9+4;B,415,0+2;B,415,1;/,415,2,1;/,415,7,3;B,415,8+2;/,416,1,1;/,416,7,2;/,417,0,1;/,417,8,2;/,418,9,2;^,419,9,2+3;/,420,0;B,421,0;/,421,1;/,426,0,1;/,426,4,3;B,426,5*5;B,427,4*6;/,428,4,2;B,428,5*5;/,429,0;/,429,5,2;B,429,6+13;B,429,7+14;B,429,8+21;B,429,9+21;B,430,0+2;/,430,1;/,431,1,1;/,431,5,3;/,432,0,1;/,432,4,3;B,432,5+2;^,433,0;/,433,4,2;/,434,0;/,434,5,2;B,435,0+3;/,435,1;B,436,1;/,437,1,1;/,438,0,1;/,438,5,3;^,439,0;/,439,4,3;B,439,5+2;/,440,0;/,440,4,2;B,441,0+7;/,441,1;/,441,5,2;B,442,1+5;/,442,2;/,442,6,2;B,443,2+3;/,443,3;/,443,7,2;B,444,3;/,445,3,1;/,445,7,3;/,446,2,1;/,446,6,3;B,446,7+4;/,447,1,1;/,447,5,3;B,447,6+3;/,448,0,1;/,448,4,3;B,448,5+2;B,449,4;/,454,0;/,454,9,3;/,455,0,1;/,455,2,3;/,455,3;/,455,9,2;^,456,0+3;/,456,2,2;/,456,3,1;s,459,0;^,460,0;/,460,4,3;/,460,5;s,461,0;/,461,4,2;/,461,5,1;^,462,0;s,463,0;^,464,0;s,464,9,2;s,465,0;^,465,9,2+7;^,466,0+6;/,468,3,3;/,468,4;/,469,3,2;/,469,4,1;B,476,0+15;B,476,1+5;B,476,2+4;/,476,3;^,476,9,2;B,477,3+2;/,477,4;q,477,8+3;s,477,9,2+2;/,478,4,1;/,479,3,1;^,479,9,2;/,480,2,1;s,480,9,2;/,481,1,1;q,481,6;^,481,9,2+3;q,483,6;/,484,1;s,484,9,2;B,485,1+6;/,485,2;q,485,8;^,485,9,2+6;B,486,2+4;/,486,3;/,487,3,1;q,487,8;w,488,8;q,489,7;/,490,2,1;m6,496,1,0,7;zM,503,1,0,7;w,511,3;^,512,0;B,514,0*2;^,514,2;w,515,5;^,517,5,2;B,517,6*2;w,521,4;s,522,0+4;w,525,2;B,526,2+7;B,526,3+2;^,527,7,2;^,529,5,2;B,529,6*2;^,530,7,2;^,536,0+6;q,537,3;q,541,3;B,541,5+7;B,541,6+2;s,542,0;^,543,0+8;q,548,4;s,551,0+2;B,552,4+7;B,552,5+2;^,553,0+5;q,553,2;^,553,7,2+2;s,556,7,2;zN,562,1,0,7;s,569,0;q,570,2;^,573,7,2+2;s,575,7,2+5;B,576,3+2;B,576,4+7;q,577,5;s,578,0;s,580,0;^,580,7,2+2;s,582,7,2+6;q,584,3;B,587,3+2;B,587,4+3;gN,593,1,0,7;m0,601,1,0,7;B,601,9+136;^,608,8,2;s,609,8,2;c,610,1.5;^,610,8,2;^,611,0+63;s,611,8,2;^,612,8,2;oy,613,2;s,613,8,2;^,614,8,2;s,615,8,2;^,616,8,2;B,617,1+12;s,617,8,2;^,618,8,2;s,619,8,2;^,620,8,2;s,621,8,2;^,622,8,2;s,623,8,2;^,624,8,2;s,625,8,2;^,626,8,2;s,627,8,2;^,628,8,2;s,629,8,2;og,630,4;^,630,8,2;s,631,8,2;^,632,8,2;s,633,8,2;^,634,8,2;^,647,8,2;oy,648,5.5;s,648,8,2;^,649,8,2;s,650,8,2;^,651,8,2;s,652,8,2;^,665,8,2;s,666,8,2;gN,671,1,0,7;^,673,8,2;^,683,0+39;oy,683,2.5;^,683,8,2+8;og,685.5,5;/g,703,8,3;s,713,8,2+2;gN,719,1,0,7;^,721,8,2"},{"name":"Turbo Lane","diff":4,"song":"chase","bg":"#e23b3b","ground":"#8f1f1f","speed":1,"data":"py,6.5,0;q,9,0+2;^,14,2,2+3;B,14,3+3;py,23.5,0;^,24,7,2+2;B,24,8+2;^,26,0+3;oy,26.5,5;B,30,0+7;B,30,1*4;B,31,4+11;B,32,8+3;B,33,1*3;B,36,1*3;q,37,0+2;B,39,0*4;^,40,0+6;B,40,10+2;/,55,0;B,56,0+2;/,56,1;/,57,1,1;/,58,0,1;^,59,0+2;^,73,0+2;B,77,3+4;py,86.5,0;^,89,0;s,90,0;oy,90.5,4.5;^,91,0;s,92,0;^,93,0;s,94,0;or,94,6.5;^,95,0;s,96,0;^,97,0;s,98,0;^,99,0;s,100,0;^,101,0;w,109,3;/s,114,0;B,115,0+2;/g,115,1,1;/g,117,0,1;/,126,0;B,127,0+5;/,127,1;^,128,-1,2+2;B,128,1+3;w,129,4;^,131,-1,2;/,131,1,1;/,132,0,1;v2,138,1,0,7;pr,147.5,0;oy,152.5,5.5;B,158,5+15;pr,171.5,6;^,192,0+2;q,194,5;B,195,0+9;B,212,3+2;B,218,5+4;c,219,1.5;^,220,0+3;^,229,2,2+2;B,229,3+2;w,234,3;^,237,0+2;B,240,0+7;w,242,4;^,247,0;s,248,0;^,249,0;q,258,3;pr,260.5,0;^,263,0;s,264,0;^,264,8,2+3;B,264,9+3;^,265,0;B,266,4+14;B,267,0*4;^,268,0+2;B,269,8+3;B,270,0*4;^,271,0;s,272,0;B,273,0*4;^,274,0+2;B,276,0*4;B,277,0;q,277,8;B,279,0*4;pr,279.5,5;^,282,0+8;q,299,3;s,304,0+3;^,306,4,2+2;B,306,5+2;B,307,0+8;pr,313.5,1;B,316,10+3;^,317,0;s,318,0;B,320,4+2;B,321,0*4;s,323,0+2;m1,332,1,0,7;^,341,0+9;s,341,9,2+2;^,343,9,2;s,344,9,2;^,345,9,2+2;/,346,2,3;/,346,3;/,347,2,2;/,347,3,1;B,348,1*3;^,348,4;/,349,3,3;/,349,4;s,350,0+2;/,350,3,2;/,350,4,1;^,352,0+6;/,352,3,3;/,352,4;/,353,3,2;/,353,4,1;^,357,9,2;^,363,0;w,363,8;^,363,9,2;B,364,0+2;^,364,1+2;^,366,0;^,366,9,2;w,367,2;^,368,0+2;^,368,1,2+2;B,368,2+2;^,368,3+2;s,368,9,2+2;^,371,0+2;^,371,9,2+3;s,373,0;^,374,0;^,374,7,2+4;B,374,8+4;B,374,9+4;s,375,0;q,376,0;^,377,0+2;^,378,9,2+2;w,380,6;^,381,9,2;^,383,9,2+2;^,389,9,2;B,390,6+4;B,390,7*3;s,391,0;^,391,9,2+2;^,392,0;B,393,0+3;^,393,1+2;B,395,1+8;B,395,7+4;^,396,0+2;^,396,6,2;B,396,8*2;^,397,9,2;s,398,0;s,398,9,2;^,399,0;B,399,9+4;q,400,8;^,403,0;q,403,2;^,403,9,2;^,405,0;B,412,0*4;B,413,0*3;w,417,8;B,418,0*2;B,418,7*3;w,422,1;s,428,0;^,428,9,2;^,429,0+2;q,429,1;/,429,8,3;/,429,9;/,430,8,2;/,430,9,1;s,431,0;^,431,9,2+5;^,432,0+3;w,432,7;/,434,6,3;/,434,7;s,435,0;/,435,6,2;/,435,7,1;w,436,0;/,437,7,3;/,437,8;^,438,0+2;/,438,7,2;/,438,8,1;^,438,9,2+2;/,440,0,3;/,440,1;c,440,4.5;w,440,9;/,441,0,2;/,441,1,1;^,441,9,2+2;s,442,0;^,443,0;q,443,9;s,444,0;^,444,9,2+5;^,445,0+4;q,446,4;^,450,0;^,450,9,2;m0,455,1,0,7;ok,473.5,2;ok,489,2.5;^,498,0+2;ok,500,2.5;B,505,3+3;B,512,5+2;^,514,0;B,515,0;ok,517,2;q,523,2;^,526,0+2;ok,529,2;^,543,0;q,544,0;ok,545.5,2;m2,551,1,0,7;xR,555,1,0,7;^,562,7,2+5;B,563,3+2;B,563,4+10;^,567,0+2;^,569,7,2;^,570,0+2;^,570,5,2+2;B,570,6+2;B,570,7+2;^,572,7,2+3;^,577,7,2+7;B,579,2+2;B,579,3+6;^,583,0;xN,589,1,0,7;s,598,0+6;w,599,2;s,605,7,2+9;q,606,4;w,609,5;q,610,5;B,611,4+2;B,611,5+11;^,615,7,2+7;s,616,0+3;s,621,0+2;s,622,7,2;^,623,7,2;xR,629,1,0,7;^,636,7,2+9;q,637,2;/,641,0;B,642,0;/,642,1;q,642,5;^,643,0+6;s,645,7,2+2;^,647,7,2+6;q,651,4;s,653,7,2;^,654,7,2+6;q,656,3;c,659,1.5;s,660,0;s,660,7,2;^,661,0;xN,667,1,0,7;gN,671,1,0,7;v3,680,1,0,7;m0,683,1,0,7;^,697,0+15;op,700,2;oy,703.5,3;B,705,9+2;w,723,2;^,729,0+3;w,740,3;^,744,0;s,745,0;^,746,0;ok,746.5,2.5;B,750,3+3;B,757,4+4;/g,763,0;^,765,-1,2+2;B,765,0+2;/g,765,1;s,768,0+3;^,780,2,2+3;B,780,3+3;^,789,0;s,790,0;B,790,6+3;^,791,0;s,792,0;op,792,2;^,793,0;s,794,0;^,795,0;B,796,0+9;B,796,1+9;^,796,6,2+4;B,796,7+4;^,805,0;s,806,0;^,807,0;^,807,7,2+3;B,807,8+3;s,808,0;op,808,4;^,809,0;s,810,0;^,811,0;s,812,0;^,813,0;s,814,0"},{"name":"Pendulum","diff":4,"song":"mystery","bg":"#21a35b","ground":"#13663a","speed":1,"data":"B,1,7+96;^,2,6,2;s,3,6,2;^,4,6,2;s,5,6,2;^,6,0+2;^,6,6,2;s,7,6,2;^,8,6,2;s,9,6,2;^,10,6,2;s,11,6,2;^,12,6,2;s,13,6,2;^,14,6,2;s,15,6,2;^,16,6,2;s,17,6,2;^,18,6,2;s,19,6,2;^,20,0+61;^,20,6,2;oy,21,2.5;s,21,6,2;og,24,4.5;s,25,6,2+3;^,41,6,2;/s,55,5,3;B,56,5+5;B,56,6+7;/g,61,5,2;/g,63,6,2;/,71,6,3;/,72,5,3;B,72,6+3;B,73,5+2;/s,75,5,2;gN,79,1,0,7;^,81,6,2;B,84,8+65;op,90.5,2.5;s,91,0+28;og,92.5,3.5;^,97,7,2;s,110,7,2+24;oy,111.5,5;og,114,2.5;^,131,0+2;m7,138,1,0,7;^,158,0+7;s,159,9,2;^,160,9,2+6;^,164,1,2+3;B,164,2+3;^,164,3+3;s,165,0;^,166,0+7;B,177,0+5;B,177,1+3;B,177,2+2;/,177,3,1;/,179,2,1;/,180,1,1;^,181,9,2+3;/,182,0,1;s,183,0;s,186,0;q,186,7;^,186,9,2;/,187,0;B,188,0+10;/,188,1;B,189,1+9;/,189,2;B,190,2+8;/,190,3;^,190,9,2;B,191,3+7;/,191,4;B,192,4+6;/,194,5;B,195,5+2;/,195,6;/,196,6,1;/,197,5,1;B,202,0+2;B,202,1;^,202,9,2+2;s,206,9,2;^,207,9,2;^,209,9,2+5;^,211,0;w,211,6;B,212,0+6;c,212.5,3;w,215,7;s,215,9,2+3;^,218,0;^,218,9,2;w,219,7;s,226,9,2+3;/,227,6,3;/,227,7;/,228,6,2;/,228,7,1;^,229,9,2+3;^,230,0+2;^,234,0;^,234,9,2+3;s,235,0;/,235,1,3;/,235,2;^,236,0;/,236,1,2;/,236,2,1;s,237,0;B,242,0+10;B,242,1+3;B,242,2;^,244,2;^,244,8,2;B,244,9+20;B,246,8+18;B,248,7+16;^,249,1;^,249,6,2;^,255,5,2;B,255,6+9;B,256,5+8;^,260,3,2;B,260,4+4;^,263,3,2;B,268,7+3;B,268,8+10;B,268,9+10;^,269,6,2;/,271,7,2;^,272,0;^,275,7,2;^,277,0;/,277,7,3;gN,286,1,0,7;gN,291,1,0,7;m5,294,1,0,7;zM,300,1,0,7;B,309,5+3;^,310,0;^,315,2,2+2;B,315,3+2;/,318,0;^,319,0+3;B,322,0+2;B,332,5+3;^,333,0+2;^,341,0+2;zN,349,1,0,7;/s,356,0;B,357,0*2;/s,358,0,1;w,358,5;^,365,0;q,366,4;/,373,0;B,374,0+5;/,374,1;^,375,-1,2;B,375,1+3;/,375,2;B,376,2;/,377,2,1;B,377,6+3;/,378,1,1;/,379,0,1;s,388,0+2;m6,396,1,0,7;q,404,5;c,404,7;s,405,0+3;^,408,0+2;B,408,4+8;B,408,5+2;s,410,0+8;^,414,1,2+3;B,414,2+3;^,414,3;q,415,3;^,416,3;q,420,4;s,422,7,2+5;q,427,5;/s,428,0;B,429,0+4;B,429,1+4;s,429,7,2+2;q,432,4;/s,433,0,1;s,433,7,2+2;^,439,7,2+2;^,443,7,2+5;/g,447,0;/g,449,0,1;^,449,7,2+7;^,458,0+3;m7,467,1,0,7;zM,472,1,0,7;B,481,0+15;B,481,1+11;B,481,2+7;B,481,3+6;B,481,4+5;B,481,5+4;s,489,9,2+2;w,490,7;^,491,6,2;B,491,7*3;^,492,9,2+2;^,495,9,2;/,500,0;/,500,9,3;/,501,0,1;/,501,9,2;/,502,0;B,503,0+2;/,503,1;/,504,1,1;s,504,9,2;/,505,0,1;B,507,0+6;B,507,1+5;B,507,2+4;B,507,3+3;/,507,4,1;/,510,3,1;/,510,9,3;/,511,2,1;/,511,9,2;/,512,1,1;/,512,7,3;B,512,8+10;B,512,9+10;/,513,0,1;/,513,6,3;B,513,7+9;/,514,5,3;B,514,6+8;/,515,4,3;B,515,5+7;B,516,4+6;/,517,3,3;B,518,3+3;/,521,3,2;B,527,0*3;B,527,8*2;B,530,0*4;B,530,9+2;B,531,0*4;w,534,9;B,535,0+2;B,535,1;B,535,8+2;B,535,9+2;B,536,7;B,541,5*5;^,544,7,2+3;B,544,8+3;^,544,9+2;B,546,0*3;B,546,9;^,553,0;^,553,9,2;B,554,2+4;^,555,0;^,555,9,2;s,556,0+2;s,556,9,2;^,558,0+2;/,558,3,3;/,558,4;/,559,3,2;/,559,4,1;B,560,5+4;^,561,0+4;B,564,3+4;^,566,0+4;/,568,1,3;/,568,2;/,569,1,2;/,569,2,1;^,569,9,2;zN,577,1,0,7;m0,582,1,0,7;c,594.5,1.5;^,595,0+2;B,595,5+5;B,597,0+13;pr,608.5,1;q,611,0+3;q,613,10;B,623,3+2;^,627,0+2;B,636,5+4;^,637,0+2;B,639,0+12;B,644,4+3;q,649,5;^,651,0+2;B,653,0+12;^,664,6,2+3;B,664,7+3;^,665,0;s,666,0;^,667,0;oy,667,3;s,668,0;^,669,0;s,670,0;B,670,9+5;^,671,0;q,680,3;/,684,0;B,685,0+2;/,685,1;B,686,1;/,686,2;s,687,0+17;B,691,1+7;oy,698.5,4.5"},{"name":"Dash Signal","diff":5,"song":"battle","bg":"#14a58a","ground":"#0a5f50","speed":1,"data":"od,10,2;s,27,0+2;^,35,2,2+3;B,35,3+3;^,41,0;s,42,0;^,43,0;od,43,2;s,44,0;^,45,0;s,46,0;^,47,0;s,48,0;^,49,0;B,49,5+3;s,50,0;^,51,0;^,56,2,2+2;B,56,3+2;^,64,0;s,65,0;^,66,0;od,66,2;^,66,4,2+2;B,66,5+2;s,67,0;^,68,0;s,69,0;^,70,0;s,71,0;^,72,0;B,74,5+5;s,85,0+7;od,86.5,2.5;q,99,5;s,101,0+9;od,102.5,2;w,105,6;q,110,5;^,122,0;s,123,0;od,123,2.5;^,124,0;s,125,0;w,125,5;^,126,0;s,127,0;w,132,3;^,141,0;s,142,0;od,142,2.5;^,143,0;B,143,5+3;s,144,0;^,145,0;s,146,0;^,147,0;s,148,0;m1,155,1,0,7;^,163,0+2;s,163,9,2;^,164,9,2+11;ob,164.5,5.5;s,165,0;^,166,0+8;B,166,1*2;^,166,3;B,169,1;^,169,2;^,171,8,2;s,174,0;od,174,2;^,174,5,2;B,174,6*3;^,175,0;s,175,9,2;s,176,0;^,176,9,2;B,181,8+14;B,181,9+14;B,182,0+13;^,183,1;op,183,5;^,183,7,2;B,185,7+6;B,189,1+5;^,189,2;^,189,6,2;ob,193.5,4.5;/,199,0;/,199,9,3;/,200,0,1;^,200,8,2+3;/,200,9,2;^,201,0;B,201,9+2;/,202,0;B,203,0+4;/,203,1;B,204,1+2;/,204,2;^,204,9,2;/,205,2,1;B,205,9;oy,205.5,4.5;/,206,1,1;^,206,9,2;/,207,0,1;s,207,9,2+4;/,208,0;B,209,0+4;/,209,1;B,210,1+2;/,210,2;/,211,2,1;/,212,1,1;/,213,0,1;^,213,9,2;^,218,0;^,218,9,2+3;^,219,5,2+3;q,219,6;B,219,7+3;^,219,8+3;B,220,6+2;c,220.5,2;s,221,9,2;^,223,9,2+2;^,225,0;q,225,8;B,225,9+2;oy,225.5,3.5;s,226,0;^,226,8,2;B,229,0*3;^,229,3+2;^,230,1,2;B,230,2;^,233,0;B,238,0+12;B,238,9+14;^,239,8,2;B,241,7+3;B,241,8+11;ob,245,4;B,247,1+3;^,247,7,2+3;^,251,0;^,257,0+2;^,257,7,2;B,257,8;^,257,9,2;^,258,8,2+2;B,258,9+2;B,259,0+2;^,259,1+2;q,260,2;^,260,9,2;^,261,0+2;q,261,8;s,261,9,2+2;B,262,1;^,262,2;B,263,0+2;^,263,1+2;^,263,8,2+2;B,263,9+2;q,265,8;s,266,9,2;oy,266.5,3;^,267,6,2;B,267,7;^,268,9,2+2;q,269,4;^,269,5,2;B,269,6;^,270,4,2;B,270,5;q,271,5;^,271,9,2;^,273,7,2;B,273,8;^,273,9,2+2;^,275,0;^,275,8,2;B,275,9;gN,282,1,0,7;m0,286,1,0,7;zM,292,1,0,7;/,302,0;^,303,0+6;oy,305.5,1.5;B,308,7+4;B,309,0+5;B,309,1+5;^,314,0+2;B,316,0+6;B,316,1+6;q,322,0;B,323,0*3;^,324,0;s,325,0;zN,331,1,0,7;/g,337,0;B,339,0+5;/g,339,1;^,340,-1,2;^,340,4,2+4;B,340,5+4;B,341,1;/g,342,1,1;^,343,-1,2;/g,344,0,1;q,345,3;py,351.5,0;^,354,0+36;od,354.5,5;B,358,8+5;B,362,2+12;oy,375.5,5;od,378.5,7.5;q,380,11;^,402,0;s,403,0;od,403.5,2;^,404,0;s,405,0;q,405,5;^,406,0;s,407,0;^,408,0;op,408.5,2;s,409,0;^,410,0;s,411,0;m3,417,1,0,7;c,419.5,2.5;xR,421,1,0,7;op,428,3;B,429,0+5;B,429,1+5;/,429,7,2;B,429,8+2;B,429,9+4;/,430,2;B,431,2+3;/,431,8,2;/,432,3;B,433,3;/,433,9,2;^,434,0;s,435,0;/,436,0;B,437,0+2;/,437,1;/,438,1,1;/,438,9,3;/,439,0,1;/,439,8,3;B,439,9+6;/,440,0;/,440,7,3;B,440,8+5;/,441,0,1;/,441,7,2;B,442,0+3;B,442,1+3;/,442,2;ob,442,4.5;/,443,2,1;/,444,7,3;s,449,0;^,449,9,2;B,450,0*3;B,450,9;^,451,0+4;q,451,1;^,451,9,2+4;op,451.5,5;q,452,8;q,453,1;q,454,7;B,455,0+2;B,455,7*3;B,456,7*3;q,457,0;s,457,9,2+2;^,458,0;q,458,6;^,459,9,2;B,460,6*4;s,461,9,2;^,462,9,2;xN,468,1,0,7;oy,475.5,1;B,476,3+12;B,476,4+14;B,476,5+14;B,476,6+14;B,476,7+14;B,476,8+14;B,476,9+14;^,488,3,2;ob,491.5,1.5;s,494,9,2;^,495,6,2;B,495,7*3;s,496,9,2;^,497,0;^,497,9,2+3;s,498,0;^,499,0;B,500,0*2;^,500,2;B,500,8*2;^,501,0+4;^,501,9,2+6;oy,501.5,5;B,505,0*3;^,505,3;^,506,0;s,507,0;s,507,9,2;^,508,0;m7,513,1,0,7;od,520,2.5;^,521,0;^,521,9,2;B,522,0;B,522,5*5;s,523,0;^,523,9,2;^,524,0+2;^,524,6,2;B,524,7*3;^,525,9,2;B,526,0;B,526,6*4;^,528,6,2;B,528,7*3;s,529,0;^,529,9,2+2;B,531,5*5;^,532,9,2;od,534,1;^,534,9,2+2;s,536,9,2;B,541,4*6;B,542,4*6;^,543,3,2;B,543,4*6;B,544,5+16;B,544,6+16;B,544,7+16;B,544,8+16;B,544,9+16;oy,545,1;^,548,0+2;^,550,4,2;^,552,4,2;B,553,4+7;^,555,3,2;od,557,1;^,558,3,2;B,564,4*6;B,565,4*6;B,566,4*6;B,567,4*6;B,568,5*5;B,569,6*4;oy,569.5,2;B,570,7*3;^,571,0+3;B,571,8+2;B,571,9+4;B,574,0*2;^,574,2;^,575,0+3;^,575,9,2;B,578,0*4;^,578,4;^,579,0+2;^,580,9,2;/,585,0;/,585,9,3;/,586,0,1;q,586,7;/,586,9,2;/,587,0;/,587,9,3;B,588,0+2;/,588,1;/,588,8,3;B,588,9+2;/,589,1,1;/,589,8,2;oy,589.5,5.5;/,590,0,1;w,590,1;/,590,9,2;/,591,0;/,591,9,3;/,592,0,1;/,592,9,2;^,593,0;q,593,2;q,593,7;^,593,9,2;/,594,0;s,594,9,2+2;B,595,0+2;/,595,1;/,596,1,1;B,596,8+11;B,596,9+11;/,597,0,1;w,597,2;B,598,0+3;B,598,1+2;B,598,2;/,598,3,1;/,599,2,1;/,600,1,1;/,600,7,3;/,601,0,1;B,601,7+6;/,602,6,3;/,603,0;/,603,5,3;B,603,6+3;/,604,0,1;oy,604,2;/,604,5,2;^,605,0+2;/,606,6,2;c,610.5,5.5;m0,612,1,0,7;/s,626,0;s,628,0+3;/g,636,0;/,638,0,1;s,639,0;B,645,6+3;^,646,0+11;B,647,1+7;w,655,7;B,660,3+3;q,665,3;^,669,0+3;B,678,6+3;^,679,0+3;B,686,3+4;^,693,0+3;^,696,4,2+5;B,696,5+5;B,701,3+3;B,708,0;q,708,5;^,709,0;^,719,2,2+2;B,719,3+2;/g,723,0;B,725,0+4;/g,725,1;w,726,5;^,727,-1,2+2;B,727,1+2;/g,727,2;^,729,0+3"},{"name":"Double Vision","diff":5,"song":"office","bg":"#8a4fd0","ground":"#4c2580","speed":1,"data":"zM,3,1,0,7;B,9,0+5;^,14,0+2;B,17,4+3;^,28,0;^,35,0;B,36,0+6;B,36,4+3;pp,41.5,1;^,44,0;zN,50,1,0,7;pp,55.5,0;s,58,0;^,64,0+6;B,65,1+8;py,71.5,2;s,74,0+11;oy,75,6.5;oy,78,9;w,91,3;^,97,0;q,98,0;^,99,0;zM,105,1,0,7;/g,110,0;^,112,-1,2;B,112,0+2;/g,112,1;/s,114,0,1;w,114,5;^,120,0;B,121,0+6;q,122,5;^,127,0+2;q,132,2;q,138,2;py,140.5,0;^,143,0;s,144,0;zN,149,1,0,7;m1,152,1,0,7;dO,156,1,0,7;^,176,9,2;^,177,6,2;B,177,7*3;w,178,7;^,178,9,2;^,185,6,2;w,185,7;B,185,8*2;^,186,9,2+2;q,189,6;^,189,9,2+4;dF,197,1,0,7;B,206,6*4;c,206.5,2.5;^,207,0;^,207,9,2;/,209,0,3;/,209,1;/,209,6,3;/,209,7;s,209,9,2;/,210,0,2;/,210,1,1;/,210,6,2;/,210,7,1;B,211,0;B,211,7*3;/,214,5,3;/,214,6;s,214,9,2;/,215,5,2;/,215,6,1;B,216,5*5;dO,221,1,0,7;^,229,0;/,230,0,3;/,230,1;/,231,0,2;/,231,1,1;^,232,0;s,233,0;^,234,0;/,235,0,3;/,235,1;/,236,0,2;/,236,1,1;s,237,0;w,238,0;^,239,0+3;^,243,0+3;dF,251,1,0,7;s,259,0+2;^,259,9,2+3;^,261,0;q,263,1;q,263,8;^,264,0+3;^,264,9,2+2;s,266,9,2;m2,272,1,0,7;B,281,2+2;B,281,3+11;s,283,7,2;^,284,5,2;B,284,6*2;^,285,0+5;s,285,7,2;^,286,7,2;^,287,5,2;B,287,6*2;s,288,7,2+2;^,290,5,2;B,290,6*2;^,291,7,2+2;op,292,0.5;^,294,5,2;B,294,6*2;^,295,7,2+2;^,297,5,2;B,297,6*2;^,300,4,2;B,300,5*3;^,301,7,2+3;/s,302,0;s,303,0+4;s,305,7,2+4;^,307,0;B,313,7;^,314,7,2;B,315,7;^,316,7,2;B,317,2+2;B,317,3+9;B,318,4+2;B,318,5+2;^,318,6+2;B,319,7;^,320,7,2;B,321,0;B,321,7;^,322,0;^,322,7,2;B,323,0;B,323,7;^,324,7,2;B,325,7;ob,326,0.5;^,326,7,2;B,329,0;^,330,0;B,331,0;^,332,0;ps,334.5,7,2;^,338,7,2+3;w,339,3;B,342,4+2;B,342,5+10;^,345,0+2;B,348,0+2;B,348,1+2;^,348,2+2;^,350,0+2;^,352,6,2+3;B,352,7+3;^,355,7,2+2;w,357,3;py,359.5,0;m4,362,1,0,7;dO,365,1,0,7;/,375,0;/,375,9,3;B,376,0+12;/,376,1;/,376,8,3;B,376,9+12;/,377,1,1;/,377,8,2;/,380,1;/,380,8,3;/,381,1,1;/,381,8,2;/,383,1;/,383,8,3;/,384,1,1;/,384,8,2;/,388,0,1;/,388,9,2;c,392,3;dF,395,1,0,7;B,404,0+4;B,404,1+3;B,404,2+2;/,404,3;B,404,7+8;B,404,8+8;B,404,9+8;/,405,3,1;/,406,2,1;/,406,6,3;/,407,1,1;/,407,5,3;B,407,6+5;/,408,0,1;/,408,4,3;B,408,5+4;/,409,3,3;B,409,4+2;/,410,3,2;/,411,0;/,411,4,2;B,412,0+3;/,412,1;^,412,9,2+2;B,413,1+2;s,414,9,2;^,419,0+2;^,419,9,2;^,420,8,2;B,420,9;s,421,0;q,421,3;^,421,9,2;^,422,0+3;q,423,5;B,425,0*4;^,425,4;^,426,0;q,426,9;s,427,0;q,427,4;^,427,9,2+2;B,428,0*4;^,428,4;^,429,0+4;q,429,3;s,429,9,2;^,430,9,2+6;q,432,8;B,433,0*2;^,433,2;^,434,0+2;q,434,7;B,440,0+18;B,440,1+18;B,440,2+12;^,440,9,2;/,441,3;q,441,8;s,441,9,2;B,442,3+9;/,442,4;w,442,9;B,443,4+6;/,443,5;B,444,5+2;/,444,6;/,445,6,1;/,446,5,1;q,447,9;^,448,9,2;/,449,4,1;q,449,9;w,450,8;^,450,9,2+2;/,451,3,1;q,451,7;/,452,2,1;s,452,9,2;q,453,6;^,453,9,2+5;/,455,2;q,455,7+2;B,456,2+2;m1,462,1,0,7;xR,466,1,0,7;^,474,0;^,474,9,2;^,475,6,2+2;B,475,7+2;B,475,8+2;^,475,9+2;^,476,0;s,477,0+2;od,477,4;^,477,9,2+6;^,479,0;B,480,0;^,480,1;s,481,0;^,482,0;^,487,0+2;B,487,9+4;B,489,0*3;^,489,3;^,490,0+2;^,491,9,2;s,492,0;/,492,3,3;/,492,4;op,492,6.5;^,493,0;/,493,3,2;/,493,4,1;B,494,0*4;^,494,4;s,495,0;^,496,0;/,496,3,3;/,496,4;s,497,0;/,497,3,2;/,497,4,1;B,498,0*4;^,498,4;s,499,0;/,499,3,3;/,499,4;^,499,9,2;^,500,0+2;/,500,3,2;/,500,4,1;B,502,0*5;^,502,5;^,503,0+3;B,506,0*5;^,506,5;^,507,0;B,512,0+15;B,512,1+3;^,513,9,2;B,515,8+15;B,515,9+15;B,521,1+3;ob,521,4.5;^,527,0+2;B,527,7+3;xN,534,1,0,7;ob,541,2.5;/,542,9,3;B,543,4+4;/,543,9,2;/,544,9,3;/,545,8,3;B,545,9+4;/,546,7,3;B,546,8+2;/,547,7,2;B,548,7+4;/,548,8,2;/,549,9,2;^,550,0;s,550,9,2;/,551,0;^,551,9,2;B,552,0+2;/,552,1;/,553,1,1;B,553,2+4;B,553,9+4;/,554,0,1;s,555,0;^,556,0+4;oy,556,4.5;^,557,9,2;s,558,9,2;^,559,9,2;m3,565,1,0,7;dO,569,1,0,7;c,570.5,5.5;s,577,0;^,577,9,2;^,578,0;^,578,8,2+3;w,578,9;B,579,0+2;^,579,1+2;B,579,9+2;^,581,0+3;^,581,9,2+4;s,584,0+2;s,585,9,2;^,586,0+9;w,586,9;^,587,9,2+3;s,590,9,2;^,591,9,2+4;^,599,0+4;B,599,9+13;s,603,0;^,604,0;s,605,0;^,606,0+5;s,611,0;dF,617,1,0,7;^,626,0+10;^,626,9,2;q,628,4;q,630,5;q,632,6;B,634,1*2;^,634,3;s,636,0;q,636,3;^,637,0;^,637,9,2;dO,643,1,0,7;zM,647,1,0,7;^,656,0+8;^,656,9,2+4;q,657,8;q,658,1;q,659,8;q,660,1;s,660,9,2;q,661,8;^,661,9,2+3;q,662,1;q,663,8;q,664,0;s,664,9,2;s,665,0;^,665,9,2;dF,671,1,0,7;zN,676,1,0,7;m0,681,1,0,7"},{"name":"All Eight","diff":5,"song":"battle","bg":"#14141f","ground":"#2a2a44","speed":1,"data":"ot,9.5,2.5,0,2;B,10,2+12;B,12,0*2;B,15,0*2;B,18,0*2;B,21,0*2;s,34,0+52;ot,35.5,2,0,2;B,36,2+12;w,39,6;ot,50,5,0,3;B,51,6+12;^,55,9,2+5;B,55,10+5;ot,63.5,9.5,0,3;B,65,10+12;ot,77,13.5,0,3;B,77,15+3;m1,92,1,0,7;xR,96,1,0,7;B,104,5+8;B,104,6+9;B,104,7+10;B,104,8+15;B,104,9+15;^,105,4,2;B,106,4+5;B,108,3+2;op,111,0;^,111,4,2;B,115,0+4;B,116,1+3;^,116,2;od,116,5.5;^,116,7,2;B,117,2+2;B,124,0*4;B,125,0*5;ob,125,7;B,126,0*5;q,127,5;q,129,5;B,130,0*6;q,131,5;q,133,5;B,134,0*6;B,135,0*6;q,137,4;B,139,0*4;ob,140.5,6;/,146,0;^,146,9,2+2;/,147,0,1;/,148,0;B,149,0+4;/,149,1;B,150,1+2;/,150,2;/,151,2,1;w,151,3;/,152,1,1;/,153,0,1;^,154,0+2;B,154,5;py,154,6;/,156,0;B,157,0+4;/,157,1;B,158,1+2;/,158,2;q,158,5;/,159,2,1;/,160,1,1;/,161,0,1;w,161,4;^,162,0+3;s,163,9,2+2;s,165,0;^,165,9,2;xN,171,1,0,7;m2,175,1,0,7;^,186,7,2+4;q,187,5;/s,189,0;B,190,0+7;B,190,1+5;^,191,7,2+8;q,194,4;/g,195,1,1;/g,197,0,1;q,199,5;s,200,7,2;^,201,7,2+5;^,205,0;^,210,0;B,211,0;^,211,1;^,212,0+2;B,214,0;^,214,1;^,215,0+2;^,219,6,2;B,219,7;s,220,7,2+2;^,222,6,2;B,222,7;^,223,7,2;s,224,7,2;^,225,0;B,227,0;^,227,1;^,228,0+3;B,231,0*3;^,231,3;^,232,0+3;op,233.5,5.5;B,235,0*3;^,235,3;^,236,0+3;s,238,7,2+2;m3,244,1,0,7;zM,249,1,0,7;B,258,0+15;B,258,1+15;B,258,2+15;B,258,3+6;B,258,4+5;/,258,5;oy,258.5,8;B,259,5+3;/,259,6;B,260,6;/,261,6,1;/,262,5,1;/,263,4,1;/,264,3,1;/,264,9,3;/,265,8,3;B,265,9+3;/,266,3;B,266,8;B,267,3+6;/,267,8,2;/,268,4;ob,268.5,6.5;B,269,4+4;/,270,5;c,270.5,7.5;/,271,5,1;s,272,9,2;zN,278,1,0,7;ob,284.5,0;^,287,9,2;^,288,6,2;B,288,7*3;^,289,9,2;s,290,0;s,290,9,2;^,291,0;^,291,9,2;B,292,0;^,292,1;^,292,8,2;B,292,9;^,293,0+2;^,293,9,2+2;s,295,0;^,295,8,2;w,295,9;^,296,0+2;^,296,9,2+2;^,302,0;^,302,9,2+6;B,303,0*2;^,303,2;^,304,0+4;B,308,0*3;^,308,3;^,309,0;^,309,1,2;B,309,2+2;B,309,3+2;^,309,4+2;or,309,7;B,310,0*2;s,311,0;^,312,0;B,313,0;^,313,1;^,314,0;s,315,0;^,315,9,2+3;^,316,0+3;^,318,8,2;B,318,9;B,319,0+3;B,319,1+3;^,319,2+3;^,319,9,2+3;od,319.5,5.5;^,322,0;s,322,9,2;m0,328,1,0,7;B,332,6+60;s,339,5,2+3;^,342,0+16;os,343,2.5;/,355,5,3;^,358,5,2+12;os,359,3;^,370,0+6;os,371,2.5;gN,374,1,0,7;B,378,8+55;/s,384,0;B,385,0+5;B,385,1+3;^,385,7,2+19;^,386,-1,2+2;/g,388,1,1;/g,390,0,1;^,403,0+15;os,405,2;^,417,7,2;os,418.5,5;m4,423,1,0,7;zM,426,1,0,7;gF,430,1,0,7;B,439,0+11;B,439,1+6;B,439,2+5;B,439,3+4;B,439,4+3;^,439,9,2;/,440,5;/,441,5,1;/,442,4,1;s,442,9,2;/,443,3,1;^,443,9,2;/,444,2,1;s,444,9,2+4;/,445,1,1;/s,447,1;B,448,1+2;/,448,2,1;^,448,9,2+2;gN,454,1,0,7;B,463,0+10;B,463,1+10;B,463,2+10;B,463,3+9;B,463,4+9;B,463,5+4;/,463,6;B,464,6+2;/,466,6,1;/,467,5,1;^,468,9,2;/,469,5;B,470,5;/,470,6;/s,471,5,1;/s,472,3,1;zN,477,1,0,7;s,486,0;B,486,7+7;B,486,8+7;B,486,9+7;^,487,0+2;s,489,0;^,490,0;B,491,0+4;B,491,1+4;B,491,2+4;s,493,9,2;^,494,9,2;m5,499,1,0,7;w,511,5;^,512,0+16;oy,513.5,2.5;c,514.5,4;ot,516.5,5,0,2;B,517,5+13;pr,529.5,6;^,532,0;s,533,0;^,534,0;s,535,0;^,536,0;s,537,0;pr,545.5,0;^,548,0;s,549,0;oy,549.5,5.5;^,550,0;B,550,11+2;s,551,0;^,552,0;s,553,0;B,553,6+12;^,554,0;s,555,0;^,556,0;s,557,0;^,558,0;B,558,11+5;s,559,0;^,560,0;s,561,0;^,562,0;s,563,0;^,564,0;s,565,0;^,566,0;B,566,11+4;s,567,0;^,568,0;w,574,2;pr,580.5,0;^,583,0+3;B,584,9+3;q,593,3;w,598,5;s,599,0;/,606,0;^,607,0;s,608,0;^,609,0;oy,609.5,2;s,610,0;^,611,0;s,612,0;^,613,0;m6,620,1,0,7;xR,622,1,0,7;B,629,3+2;B,629,4+7;s,629,7,2+8;w,630,5;^,631,0+2;s,633,0;q,635,5;w,636,5;s,638,7,2;s,641,0+2;w,641,2;q,642,4;^,648,7,2;^,649,6,2+2;B,649,7+2;^,652,7,2;^,655,0+9;B,658,1+8;B,658,2+2;^,660,7,2+4;s,669,0+5;q,670,3;^,674,0;s,675,0+4;q,676,2;gN,677,1,0,7;s,679,7,2+5;q,684,4;^,686,0;s,687,0+6;q,690,3;pb,691.5,7,2;xN,698,1,0,7;m7,700,1,0,7;zM,704,1,0,7;^,713,0+5;^,713,9,2;od,714,6.5;q,714,9;q,715,4;^,715,9,2;q,716,9;q,717,4;^,717,9,2;s,718,0;q,718,9;B,719,0*4;q,719,4;^,719,9,2;^,720,0+2;q,720,9;q,721,3;^,721,9,2;s,722,0;q,722,9;^,723,0;q,723,2;^,723,9,2;B,724,0*2;^,724,2;q,724,7;B,724,8*2;^,725,0+2;q,725,2;^,725,9,2+2;zN,732,1,0,7;or,740.5,7.5;B,742,0+11;B,742,1+11;B,742,2+11;B,742,3+5;B,742,4+3;B,742,5+2;^,744,5;B,748,9+5;^,749,3;c,749,5;^,749,8,2;od,750,5.5;B,750,8+3;^,752,3;zM,758,1,0,7;oy,766,7;^,768,0;s,769,0;^,770,0+2;s,772,0;s,772,9,2+2;^,773,0+6;q,773,2;^,774,9,2+5;w,776,2;zN,783,1,0,7;m0,788,1,0,7;^,800,4,2+4;B,800,5+4;^,801,0+7;od,803,2;B,806,5+2;w,811,3;^,820,0;q,821,0;B,821,6+5;^,822,0;B,826,3+5;^,835,0+8;od,835.5,2.5,1;B,842,5+2;B,843,0*5;q,844,0+3;/,855,0;^,856,0+2;B,858,0+13;q,863,4;^,871,0+3;B,883,3+2;/,886,0;^,887,0;s,888,0;^,889,0;s,890,0;op,890,2;^,891,0;B,891,7+5;op,891.5,3.5;s,892,0;^,893,0;s,894,0;B,894,3+2;^,895,0;s,896,0;^,897,0"},{"name":"Mirror Maze","diff":5,"song":"mystery","bg":"#0f6f7f","ground":"#083e48","speed":1,"data":"xR,3,1,0,7;ok,9,2.5;q,12,3;^,20,0+3;^,27,2,2+4;B,27,3+4;^,35,0;s,36,0;xN,42,1,0,7;/,48,0;^,49,0+17;op,52.5,1.5;op,54,3;B,57,2+6;/,79,0;/g,80,0,1;q,88,4;py,89.5,0;^,92,0+6;op,93.5,4.5;B,95,9+2;/,110,0;B,111,0+5;/,111,1;B,112,1+3;/,112,2;B,113,2;^,114,-1,2;/,114,2,1;w,114,6;/,115,1,1;/,116,0,1;^,122,0+2;q,129,3;py,136.5,0;w,137,8;^,139,0+3;w,147,3;s,154,0+2;m3,162,1,0,7;xR,166,1,0,7;gF,170,1,0,7;ob,179,0.5;^,179,9,2;B,180,4*6;B,181,4*6;B,182,5*5;s,183,9,2;q,184,6;^,184,9,2+2;q,185,0;B,186,0*2;B,186,8*2;gF,192,1,0,7;/,201,0;/,201,9,3;/,202,0,1;q,202,5;/,202,9,2;ob,202.5,3;^,203,0;/,203,9,3;c,203.5,2.5;/,204,0;q,204,6;/,204,8,3;B,204,9+2;/,205,0,1;/,205,8,2;s,206,0;q,206,8;/,206,9,2;/,207,0;q,207,1;/,207,9,3;/,208,0,1;q,208,8;/,208,9,2;s,209,0;q,209,2;^,209,9,2;^,210,0+2;q,210,8;s,210,9,2;^,211,9,2;xN,217,1,0,7;gF,222,1,0,7;ob,230.5,3;^,231,0;^,231,9,2+6;s,232,0;q,232,6;w,232,7;^,233,0+6;q,234,8;q,235,1;w,236,1;q,236,8;q,237,1;s,237,9,2;q,238,8;^,238,9,2;q,239,0;s,239,9,2+2;^,240,0+2;q,240,7;ob,241,4;^,241,9,2;gN,247,1,0,7;m2,251,1,0,7;zM,260,1,0,7;^,267,7,2+7;oy,267.5,1.5;^,268,3,2+2;B,268,4+2;^,268,5+2;^,272,0+7;^,275,1,2+3;B,275,2+3;^,275,3+3;^,280,0+4;^,283,7,2+7;B,287,3+2;B,287,4+5;xR,294,1,0,7;^,304,0;og,304,5.5;B,305,0;B,305,7;^,306,0;^,306,7,2;B,307,0;B,307,7;^,308,0+3;B,311,0;^,312,0;B,313,0;^,314,0;B,315,0;B,315,7;s,320,7,2+9;w,321,3;q,321,5;pb,326.5,0;s,328,0+5;w,332,2;q,332,3;^,333,0;s,334,0+3;s,336,7,2+6;w,338,5;q,341,4;^,342,7,2+2;s,344,0;s,344,7,2;zN,349,1,0,7;xN,352,1,0,7;gN,355,1,0,7;m1,363,1,0,7;xR,367,1,0,7;zM,371,1,0,7;^,379,0;B,380,0*6;B,381,0*6;od,381,7;B,382,0*6;B,382,9;^,383,0;s,383,9,2+2;B,384,0+4;B,384,1+4;B,384,2+4;B,384,3+4;^,384,4;B,385,4+2;B,385,9+3;c,386.5,7;^,388,0;^,388,9,2;B,390,0+3;B,390,1+3;^,390,2+2;^,390,7,2;B,390,8+4;B,390,9+4;^,391,6,2;B,391,7+3;^,393,0;^,393,6,2;B,395,0;^,395,1;^,395,8,2;B,395,9;oy,395.5,4.5;xN,402,1,0,7;^,411,0;^,411,9,2;B,412,0*3;ob,412,5.5;^,412,8,2;B,412,9;^,413,0;s,413,9,2;B,414,0*3;^,414,3;^,414,9,2;B,415,0*5;B,415,9;^,416,0;^,416,9,2+2;s,417,0;B,419,0*5;^,419,5;^,420,0;s,421,0;zN,426,1,0,7;od,433,6;^,435,0+6;^,435,9,2+3;q,437,3;s,438,9,2+2;q,439,3;^,440,9,2+8;s,441,0;B,441,1*3;^,441,4;^,442,0;s,443,0+2;q,443,2;^,445,0+2;q,445,1;q,446,8;oy,446.5,3.5;^,452,9,2;/,453,0;^,453,7,2;B,453,8*2;B,454,0+7;/,454,1;q,454,7;^,454,9,2+2;B,455,1+4;/,455,2;B,456,2+2;^,456,8,2;B,456,9;^,457,9,2+3;/,458,2,1;/,459,1,1;q,459,8;^,460,7,2;B,460,8*2;/,461,0,1;ob,461,3;^,461,9,2+4;^,462,0+3;/,465,0;w,465,7;s,465,9,2;B,466,0+7;^,466,9,2;/,467,1;^,467,7,2;B,467,8*2;B,468,1+5;/,468,2;^,468,9,2+3;B,469,2+4;q,470,7;s,471,9,2;^,472,9,2;ob,472.5,4;gN,478,1,0,7;v2,482,1,0,7;m0,486,1,0,7;xR,493,1,0,7;q,502,3;^,505,0+3;B,509,5+5;/s,523,0;^,524,0;s,525,0;^,526,0;s,527,0;w,527,9;^,528,0;s,529,0;^,530,0;s,531,0;q,538,3;^,546,0;s,547,0;^,548,0;s,549,0;w,553,3;/,565,0;B,566,0+5;/,566,1;B,567,1+3;^,569,-1,2;/,570,1,1;/,571,0,1;B,579,5+2;^,581,0+3;c,583,2;q,589,3;w,596,4;^,599,0+3;B,602,0+7;q,609,0+3;xN,618,1,0,7;m4,621,1,0,7;xR,625,1,0,7;zM,630,1,0,7;^,639,0+5;B,639,9+10;/,643,8,3;s,644,0;/,644,7,3;B,644,8+5;/s,645,5,3;B,645,7+4;/s,646,3,3;B,646,5+3;B,646,6+3;B,647,3+2;B,647,4+2;^,649,9,2;s,650,9,2+2;^,652,9,2+2;/,653,0;zN,658,1,0,7;B,667,0+4;B,667,1+3;B,667,2+2;/,667,3;/,667,9,3;/,668,3,1;/,668,9,2;/,669,2,1;s,669,9,2;/,670,1,1;^,670,9,2+3;/,671,0,1;/,672,0;/,673,0,1;/,673,3,2;B,673,4*6;B,674,4*6;B,675,4*6;/,676,0;/,676,4,2;B,676,5*5;/,677,0,1;B,677,5*5;s,678,0;B,678,5*5;^,679,0;B,679,5*5;xN,684,1,0,7;zM,689,1,0,7;^,698,0;^,698,9,2+2;B,699,0*2;^,699,2;^,700,0+3;s,700,9,2+2;^,702,9,2;B,703,0*3;^,703,3;/,704,0;/,705,0,1;^,706,0;s,706,9,2;B,707,0*3;^,707,3;^,707,9,2;/,708,0;B,709,0+2;/,709,1;/,710,1,1;/,711,0,1;B,712,0*4;^,712,4;^,713,0;zN,718,1,0,7;m0,722,1,0,7"},{"name":"Night Shift","diff":5,"song":"horror","bg":"#1b1036","ground":"#3a2066","speed":2,"data":"zM,3,1,0,7;^,10,0+13;or,11,1;or,15,4;^,37,0+2;B,39,0+9;B,41,3+2;pr,46.5,1;^,49,0+10;^,50,8,2+2;B,50,9+2;oy,52,5.5;q,56,10;B,65,2+3;q,71,4;^,73,0+2;^,84,0+22;ot,86.5,1,0,3;B,88,2+14;zN,111,1,0,7;m4,114,1,0,7;zM,118,1,0,7;/,127,0;/s,127,5,2;B,127,7+5;B,127,8+6;B,127,9+6;/,128,0,1;^,129,0+4;q,129,1;ob,129,3.5;/,129,6,3;/,130,6,2;/,131,6,3;/s,132,6,2;/,133,0;/s,133,8,2;/,134,0,1;B,135,0*5;^,135,5;^,136,0+4;/,136,9,3;/,137,8,3;B,137,9+5;B,138,8+4;/,139,7,3;B,140,0*2;^,140,2;/,140,7,2;^,141,0;/,141,7,3;ob,142.5,5.5;B,146,0+5;B,146,1+3;B,146,2;/,146,9,3;/,147,2,1;/,147,9,2;/,148,9,3;/,149,1,1;/,149,8,3;B,149,9+4;/,150,7,3;B,150,8+2;/,151,0,1;/,151,7,2;/,152,8,2;/,153,9,2;/,154,9,3;ob,155,1;/,155,9,2;^,156,9,2;^,157,0+4;s,157,9,2;^,158,9,2;s,159,9,2;^,160,9,2;zN,165,1,0,7;/,174,0,1;/,174,4,3;B,174,5+8;B,174,6+9;B,174,7+10;B,174,8+17;B,174,9+19;/,175,3,3;B,175,4+6;/,176,3,2;/,177,0;/,178,0,1;/,180,0;ob,180,1.5;B,181,0+3;/,181,4,2;/,182,5,2;/,183,1;/,183,6,2;^,184,0;/,184,7,2;s,185,0;^,186,0+6;/,187,7,3;/,188,6,3;B,188,7+2;/,189,6,2;/,190,7,2;/,191,8,2;s,192,0;zM,198,1,0,7;/,207,0;/,207,9,3;/,208,0,1;/,208,9,2;s,209,0;^,209,9,2+2;/,210,0;ob,210.5,3;B,211,0+4;/,211,1;s,211,9,2;B,212,1+2;/,212,2;/,212,9,3;/,213,2,1;/,213,9,2;/,214,1,1;^,214,9,2;/,215,0,1;c,215.5,7.5;^,216,0+3;zN,223,1,0,7;m6,228,1,0,7;zM,234,1,0,7;^,241,7,2+3;^,246,0+4;^,246,3,2+3;B,246,4+3;B,246,5+3;^,253,7,2+12;/s,259,0;B,259,4+2;B,259,5+2;^,259,6+2;B,260,0+4;B,260,1+3;/,263,1,1;/,264,0,1;^,269,7,2+13;w,270,2;w,275,3;B,276,4+2;B,276,5+10;^,278,0+12;w,283,2;^,283,7,2+12;B,285,1+11;B,285,2;w,288,5;^,292,0+3;w,293,5;B,294,3+2;B,294,4+3;zN,300,1,0,7;^,308,0+3;^,313,7,2+2;^,316,3,2;B,316,4+2;^,316,5+2;^,316,7,2+7;B,317,2+3;B,317,3+10;^,322,0+3;^,324,7,2+2;v3,332,1,0,7;m7,335,1,0,7;ob,344,4;/,345,0;/,345,9,3;/,346,0,1;q,346,2;/,346,9,2;^,347,0;^,347,9,2;^,349,0+8;q,349,9;s,350,9,2;w,353,4;oy,356.5,8;^,361,0+3;B,362,4;^,362,5;B,364,3;^,364,4;^,365,0+2;ob,365,8;B,366,2+4;^,366,3+4;B,367,0*2;^,368,0+4;^,368,9,2+2;^,370,8,2+3;B,370,9+3;B,371,2+2;^,371,3+2;B,372,0*2;s,373,0;^,373,9,2;s,378,0;^,378,9,2;^,379,0+3;^,379,6,2+4;/,379,7,3;/,379,8;s,379,9,2;/,380,7,2;/,380,8,1;^,380,9,2;B,381,7+2;^,381,8+2;s,381,9,2;s,382,0;^,382,9,2+3;^,383,0+2;oy,383,2;s,385,0;s,385,9,2;^,386,0;^,386,9,2;/,387,0,3;/,387,1;/,387,8,3;/,387,9;/,388,0,2;/,388,1,1;/,388,8,2;/,388,9,1;^,389,0+3;^,389,9,2+3;/,391,2,3;/,391,3;/,392,2,2;/,392,3,1;^,393,0+4;^,393,9,2+3;s,396,9,2;or,396.5,5.5;^,401,0;B,401,7*3;B,402,0+2;^,402,1+2;B,402,7*3;B,403,8+2;B,403,9+16;^,404,0+2;B,406,0*3;^,406,3;^,407,0;B,408,0*2;^,408,2;ob,408,6.5;s,409,0;B,410,0*2;^,410,2;B,410,8+6;s,411,0;B,412,0+2;B,412,1+2;^,412,2+2;B,412,7+3;^,414,0;B,415,0*2;^,415,2;^,416,0+2;B,418,0*3;^,418,3;^,419,0;^,419,9,2;^,424,0+5;^,424,9,2;c,424.5,6.5;q,425,9;^,426,9,2;s,427,9,2;w,428,1;q,428,2;q,428,8;^,428,9,2+3;od,428.5,4;s,429,0;^,430,0;^,432,0+4;^,432,9,2;q,433,2;q,433,7;s,433,9,2;^,434,9,2+2;q,435,1;s,436,0;s,436,9,2;^,437,0+2;^,437,9,2+2;v2,445,1,0,7;m1,451,1,0,7;dO,455,1,0,7;gF,460,1,0,7;^,469,9,2;^,471,0+3;s,474,0;^,475,0+2;q,475,1;s,477,0;q,477,1;^,478,0+5;q,479,1;q,481,1;^,487,0;B,488,0;^,488,1;^,489,0;s,490,0;B,491,0;^,491,1;^,492,0;/,493,0,3;/,493,1;/,494,0,2;/,494,1,1;^,495,0;/,496,0,3;/,496,1;/,497,0,2;/,497,1,1;^,498,0+3;B,501,0;^,501,1;^,502,0+3;s,505,0;s,507,9,2;dF,512,1,0,7;^,521,0+7;^,521,9,2+11;w,522,2;od,524.5,5;w,526,8;s,528,0;^,529,0;B,529,1*2;^,529,3;s,530,0+3;w,530,8;s,532,9,2;^,533,0+4;^,533,9,2+3;^,534,7,2;B,534,8;s,536,9,2;dO,542,1,0,7;B,551,0+3;B,551,1;^,551,9,2+2;/,552,1,1;/,554,0,1;^,555,0;/,556,0;/,557,0,1;dF,566,1,0,7;gN,571,1,0,7;m0,575,1,0,7;w,588,3;s,591,0+12;od,594,2;B,594,5+3;w,601,5;q,612,3;/g,618,0;w,618,4;^,620,-1,2;B,620,0+2;/g,620,1;c,621,1.5;^,622,0+3;B,625,0+10;^,635,0;xR,641,1,0,7;/g,648,0;B,650,0+4;B,650,4+2;/g,654,0,1;B,658,3+2;/,670,0;^,671,-1,2;B,671,0+5;^,673,-1,2;^,675,-1,2;/g,676,0,1;B,677,4+4;^,685,0+9;B,685,6+2;od,687,2;B,696,3+3;B,704,3+2;^,708,0+4;B,713,4+5;^,726,0;q,727,0+2;xN,735,1,0,7"},{"name":"Tiny Terror","diff":6,"song":"chase","bg":"#a01840","ground":"#560b22","speed":1,"data":"zM,3,1,0,7;/,8,0;^,10,0+8;oy,11,2;oy,13,3.5;/,30,0;w,30,4;^,31,-1,2;B,31,0;/,32,0,1;^,39,0;B,40,0+2;zN,47,1,0,7;xR,50,1,0,7;/,56,0;B,57,0+3;/,57,1;B,58,1;/,59,1,1;B,59,5+4;/,60,0,1;w,65,6;^,66,0+18;op,66.5,2.5;B,69,2+12;w,73,6;/,93,0;^,94,0+3;^,103,0+9;od,104.5,2.5;w,113,4;q,118,3;pp,123.5,0;^,126,0;s,132,0+11;op,133.5,2.5;oy,135,4;op,138,6;B,138,10+2;xN,148,1,0,7;m1,150,1,0,7;zM,154,1,0,7;^,162,0+6;^,162,9,2;q,163,9;oy,164,6;s,164,9,2;^,165,9,2+2;q,166,4;s,167,9,2;s,168,0;q,168,4;^,168,9,2+3;^,169,0+3;q,170,1;q,171,8;s,171,9,2;q,172,0;^,172,9,2+6;^,173,0;q,173,6;q,174,0;^,175,0+3;q,175,5;^,182,0;s,182,9,2;B,183,2+4;B,183,9+4;s,184,0;^,185,0+4;od,186.5,7;s,187,9,2;B,188,4+4;q,188,5;B,188,9+8;s,189,0;^,190,0+2;B,192,0*4;^,193,0+3;B,193,2+7;B,196,0*2;B,196,8+4;^,196,9,2;^,197,0+8;s,197,9,2;^,198,9,2;ob,199,5.5;B,199,9;^,200,9,2;s,201,9,2;w,202,4;^,202,9,2+2;s,205,0;^,210,0;B,211,0*6;^,211,6;^,212,0+3;q,214,5;s,215,0;B,216,0*3;^,216,3;s,217,0;^,217,9,2;ob,217.5,5;q,218,8;^,219,7,2;B,219,8*2;^,220,0+2;^,220,9,2+2;^,223,0+2;^,223,9,2;^,224,4,2;B,224,5*5;s,225,0;s,225,9,2;s,227,0;^,227,9,2;c,227.5,3;zN,232,1,0,7;gF,236,1,0,7;^,244,0;B,244,5*5;s,245,0+2;B,245,5*5;od,246,3;B,246,5*5;B,247,0+5;^,247,5,2;B,247,6+5;B,247,7+5;B,247,8+5;B,247,9+5;^,248,1;B,250,1+2;gN,257,1,0,7;m5,261,1,0,7;^,273,4,2+2;B,273,5+2;^,275,0;^,282,0+2;B,286,8+59;^,288,7,2+13;^,291,0+24;oy,293,1.5;og,296,4;^,313,7,2+17;ob,314.5,3.5;/g,322,0;B,324,0+5;/,329,0,1;/,338,0;B,339,0+4;/,339,1;B,340,1;/g,341,1,1;/g,343,0,1;B,347,3+2;/s,350,0;B,351,0+4;B,351,1+3;^,353,4,2+4;B,353,5+4;^,354,-1,2;/,354,1,1;/,355,0,1;^,363,0+2;w,364,5;^,370,0;q,370,6;q,371,0;B,372,0+8;^,380,0;s,381,0;m4,387,1,0,7;zM,390,1,0,7;dO,394,1,0,7;/,403,0,1;/,407,0;B,408,0+3;/,408,1;^,408,9,2;B,409,1+2;s,409,9,2;B,410,8*2;dF,415,1,0,7;s,424,0;/,424,5,2;B,424,6+9;B,424,7+9;B,424,8+10;B,424,9+10;^,425,0;/s,426,4,3;ob,427,0;/,427,3,3;B,427,4*2;/s,428,3,2;B,428,5;/,429,5,2;q,430,0;/,430,5,3;/,431,4,3;B,431,5;c,432,2;/s,432,4,2;^,433,0;/s,433,6,2;zN,438,1,0,7;/,447,0;^,447,9,2;/,448,0,1;^,448,5,2;B,448,6*4;/,449,9,3;/,450,0;/,450,8,3;B,450,9+2;ob,450.5,1.5;/,451,0,1;/,451,8,2;^,452,0;/,452,9,2;^,453,9,2;^,454,4,2;B,454,5*5;s,455,9,2+2;^,457,9,2;zM,462,1,0,7;B,471,0+12;B,471,1+12;B,471,2+12;B,471,3+4;B,471,4+4;B,471,5+3;/,472,6;B,473,6;ob,473,7.5;/s,474,5,1;/s,475,3,1;^,476,9,2;/s,477,3;B,478,3+5;B,478,4+4;/,478,5;B,479,5+3;/s,482,4,1;zN,487,1,0,7;gN,491,1,0,7;v2,495,1,0,7;m2,499,1,0,7;zM,505,1,0,7;^,512,7,2;^,513,4,2;B,513,5*3;^,514,0+4;^,514,7,2+2;B,518,0*2;^,518,2;^,519,4,2+2;B,519,5+2;B,521,0;^,521,1;/,523,7,3;s,524,0;B,524,7+3;B,525,0;^,525,1;/g,527,7,2;^,533,0;B,534,0+2;^,534,1+2;^,536,0+4;B,539,3+11;B,539,4+2;B,540,0+2;^,540,1+2;^,542,0+2;^,543,7,2;B,544,0+2;^,544,1+2;^,544,6,2+2;B,544,7+2;^,547,0;^,547,7,2;B,548,0+2;^,548,1+2;^,548,6,2+2;B,548,7+2;^,550,0;^,550,7,2;B,552,0+2;^,552,1+2;^,554,0+2;B,556,0+2;^,556,1+2;/,559,7,3;^,560,0+2;/,560,6,3;B,560,7+3;B,561,6+2;B,562,0+2;^,562,1+2;/s,563,6,2;^,564,0;zN,570,1,0,7;B,577,0;^,578,0;B,579,0;^,580,0;B,581,0;^,582,0;pb,582.5,7,2;B,583,0;^,584,0;^,585,7,2+2;B,587,7;^,588,7,2;B,589,7;^,590,7,2;B,591,7;^,592,7,2;B,593,0;B,593,7;^,594,0+3;^,594,7,2;B,597,0;^,598,0+3;B,601,0;^,602,0+3;B,605,0;B,605,7;m3,611,1,0,7;zM,616,1,0,7;gF,620,1,0,7;op,628.5,5;^,629,0;^,629,9,2;s,630,0;^,630,7,2+3;B,630,8+3;^,630,9+3;^,631,0+2;^,633,0,2+3;B,633,1+3;^,633,2+3;^,633,9,2;s,634,9,2;^,635,9,2+2;^,636,0+2;^,637,6,2;B,637,7*3;s,638,0;^,638,9,2;gN,643,1,0,7;B,653,0+14;B,653,1+14;B,653,2+14;^,653,3+2;s,653,9,2;oy,654,6;^,654,9,2+2;B,655,3+7;^,655,4;B,656,4+6;^,656,5+3;^,658,6+3;B,659,5+2;^,661,5;^,662,3+4;c,662,8;^,663,4+2;^,664,9,2+2;B,666,3;^,666,4;s,666,9,2;gF,672,1,0,7;ob,680,4;B,681,0+10;B,681,6*4;B,682,6*4;B,683,6*4;B,684,1+7;B,684,7+3;B,684,8+3;B,684,9+7;B,687,2+4;B,690,3;op,690,6;zN,695,1,0,7;op,702,3;B,704,0+10;B,704,7+6;B,704,8+6;B,704,9+10;^,706,1;^,706,6,2;B,710,1+4;^,710,2;^,710,8,2;B,713,2;^,713,3;ob,713,6;gN,718,1,0,7;m0,723,1,0,7;zM,730,1,0,7;py,741.5,0;s,744,0+3;^,749,2,2+3;B,749,3+3;q,755,3;s,762,0+31;ot,763,1.5,0,2;B,764,2+14;w,766,6;B,780,2+8;q,782,5;w,787,7;B,796,2+2;s,806,0+9;or,808,1.5;q,810,7;zN,820,1,0,7"},{"name":"Final Pulse","diff":6,"song":"battle","bg":"#1a0306","ground":"#080103","rev":3,"look":[[0,"#1a0306","#080103","#ff2a3c"],[53,"#3c0610","#100204","#ff4a5c"],[128,"#1a0306","#080103","#ff2a3c"],[198,"#7a0d18","#2a0408","#ffc2c8"],[280,"#3c0610","#100204","#ff4a5c"],[315,"#1a0306","#080103","#ff2a3c"],[473,"#0a0a0c","#000000","#b8bcc4"],[491,"#4a4c52","#141518","#f2f4f8"],[506,"#0a0a0c","#000000","#b8bcc4"],[526,"#4a4c52","#141518","#f2f4f8"],[545,"#0a0a0c","#000000","#b8bcc4"],[570,"#4a4c52","#141518","#f2f4f8"],[596,"#7a0d18","#2a0408","#ffc2c8"],[690,"#1a0306","#080103","#ff2a3c"],[735,"#3c0610","#100204","#ff4a5c"],[803,"#7a0d18","#2a0408","#ffc2c8"],[889,"#3c0610","#100204","#ff4a5c"],[943,"#0a0a0c","#000000","#b8bcc4"],[1043,"#7a0d18","#2a0408","#ffc2c8"],[1061,"#3c0610","#100204","#ff4a5c"],[1139,"#1a0306","#080103","#ff2a3c"],[1155,"#7a0d18","#2a0408","#ffc2c8"],[1225,"#1a0306","#080103","#ff2a3c"],[1251,"#0a0a0c","#000000","#b8bcc4"],[1294,"#3c0610","#100204","#ff4a5c"],[1333,"#7a0d18","#2a0408","#ffc2c8"],[1428,"#1a0306","#080103","#ff2a3c"]],"speed":0,"data":"m1,3,1,0,7;^,23,0+3;B,23,7+3;B,23,8+3;B,23,9+6;^,25,6,2;B,26,0+4;B,26,1+4;^,28,2;B,29,2;^,29,9,2;gF,34,1,0,7;gN,38,1,0,7;gF,41,1,0,7;B,45,0+6;B,45,6*4;q,46,5;B,46,6*4;^,47,5,2;B,47,6*4;q,48,7;B,48,8+3;B,48,9+3;^,50,1;gN,56,1,0,7;v3,56.5,1,0,7;^,62,0;^,62,9,2;s,63,0;w,63,1;w,63,7;q,63,9;^,64,0+11;^,64,9,2+3;^,65,1;^,65,7,2;w,67,1;w,67,7;q,67,9;^,68,9,2+3;^,69,1;^,69,7,2;w,71,1;w,71,7;q,71,9;^,72,9,2+2;^,73,1;^,73,7,2;s,74,9,2;q,75,0;w,75,2;w,75,7;q,75,9;^,76,0+2;^,76,9,2+2;^,82,0;^,82,9,2;q,83,0;w,83,2;w,83,7;q,83,9;^,84,0+3;q,84,2;^,84,9,2+3;^,85,2;^,85,7,2;q,86,2;q,87,0;w,87,2;w,87,7;q,87,9;^,88,0+4;q,88,2;s,88,9,2;^,89,2;^,89,7,2;^,89,9,2;q,90,2;s,90,9,2;w,91,1;w,91,7;q,91,9;s,92,0;q,92,2;^,92,9,2+3;^,93,0+2;^,93,2;^,93,7,2;q,94,2;q,95,0;w,95,2;q,95,7;w,95,8;s,95,9,2;^,96,0+2;q,96,2;^,96,9,2+2;v1,104,1,0,7;m0,104.5,1,0,7;B,108,5+34;pb,110.5,0;pb,113.5,4,2;pb,116.5,0;pb,119.5,4,2;pb,122.5,0;pb,125.5,4,2;m1,131,1,0,7;B,136,4+5;B,136,6+7;B,136,7+12;B,136,8+12;B,136,9+12;^,138,3,2;^,142,5,2;s,144,0;B,145,0+3;B,146,1+2;^,146,2;gF,153,1,0,7;gN,157,1,0,7;gF,161,1,0,7;/,165,0,1;B,165,6+6;B,165,7+7;B,165,8+7;B,165,9+7;s,166,0;/,166,5,3;^,167,0+3;/,167,4,3;B,167,5+3;/,168,4,2;/,170,0;/,170,5,2;B,171,0;/,171,6,2;gN,176,1,0,7;zM,176.5,1,0,7;^,181,0+3;B,181,6+5;B,181,7+9;B,181,8+10;B,181,9+12;B,182,5+2;^,183,4,2;s,184,0;^,185,0;B,186,0+11;B,188,1+9;^,188,2;^,188,6,2;B,190,2+7;B,193,3+4;^,193,9,2;B,194,4+3;^,194,5+2;s,194,9,2;^,195,9,2+2;m2,201,1,0,7;zN,201.5,1,0,7;^,208,7,2+3;q,209,2*2;B,210,5+2;B,210,6+9;s,211,7,2+2;^,213,0+3;^,213,7,2+6;q,216,2;B,217,2+8;B,217,3+2;^,218,0+8;s,219,7,2+2;^,221,7,2+4;^,230,0+4;q,231,3;q,231,5;s,234,0;B,234,2+10;B,234,3+3;^,236,0+5;/,236,1;B,237,1+2;^,238,7,2;/,239,1,1;s,239,7,2+2;s,241,0;^,241,7,2+2;^,242,0+10;s,243,7,2;q,246,2+2;s,251,7,2;^,256,7,2+5;q,257,2*2;s,261,7,2;^,262,0+4;^,262,7,2;s,266,0;B,266,3+12;B,266,4+3;^,268,0+8;/,270,2;^,270,7,2+7;B,271,2+3;/,274,2,1;s,276,0;^,277,0;s,277,7,2;^,282,0+9;gF,283,1,0,7;gN,285,1,0,7;gF,287,1,0,7;gN,289,1,0,7;gF,291,1,0,7;^,292,0+11;gN,293,1,0,7;gF,295,1,0,7;gN,297,1,0,7;gF,299,1,0,7;gN,301,1,0,7;gF,303,1,0,7;^,305,0+8;gN,305,1,0,7;gF,307,1,0,7;gN,309,1,0,7;gF,311,1,0,7;gN,318,1,0,7;m0,318.5,1,0,7;B,322,5+27;pb,324.5,0;pb,327.5,4,2;pb,330.5,0;pb,333.5,4,2;m1,339,1,0,7;^,344,0;^,344,9,2+3;B,345,0;^,345,1;^,345,7,2;B,345,8;/,346,0;B,347,0+2;/,347,1;^,347,7,2;B,347,8;/,347,9,3;/,348,1,1;/,348,9,2;/,349,0,1;^,349,7,2;B,349,8;^,349,9,2;B,350,0;^,350,1;s,350,9,2;s,351,0+2;^,351,9,2+2;m2,357,1,0,7;^,364,7,2;w,365,4;B,365,7;^,368,7,2;B,369,7;B,371,0;^,372,0+3;B,375,0;^,376,0+2;B,379,0;m3,385,1,0,7;^,390,0+5;^,390,9,2;^,391,6,2+2;B,391,7*3;B,392,7;^,392,9,2+3;B,395,0+2;^,395,1+2;^,395,8,2;B,395,9;s,396,9,2;^,397,0;^,397,9,2;m0,402,1,0,7;c,404,4.5;^,412,2,2+2;B,412,3+2;^,416,0;s,417,0;B,418,0+3;m4,427,1,0,7;^,432,0;^,432,9,2+5;B,433,0;^,433,1;^,433,5,2;B,433,6;^,434,0;B,435,0;^,435,1;s,436,0;^,437,0;s,437,9,2;B,438,0;^,438,1;^,438,6,2;B,438,7;^,438,9,2+2;^,439,0+2;^,440,6,2;B,440,7;s,440,9,2;B,441,0;^,441,1;^,441,9,2+3;^,442,0+2;m0,448,1,0,7;w,458,3;^,463,0+8;op,464.5,2.5;w,465,6;op,467,3.5;m1,476,1,0,7;^,481,0;s,481,9,2;B,482,0;^,482,1;^,482,7,2+4;B,482,8+4;B,482,9+4;^,483,0+3;B,484,1+4;^,484,2+2;^,486,0,2+2;B,486,2;^,486,3+2;^,486,9,2+3;^,487,2;^,488,0;zM,493,1,0,7;^,497,0+3;^,497,9,2+3;q,498,5;s,500,0;q,500,4;s,500,9,2+2;^,501,0+2;q,502,6;^,502,9,2+3;q,503,0;^,504,0;m4,509,1,0,7;^,514,9,2+3;s,515,0;q,515,6;q,516,0;^,517,0;q,517,6;s,517,9,2;q,518,0;^,518,9,2+6;^,519,0+3;q,519,7;q,520,2;q,521,7;q,522,0;zN,528,1,0,7;^,533,0;B,534,0*5;^,534,5;s,535,0;^,536,0;^,536,9,2+2;B,537,0*4;^,537,4;^,538,0;B,539,0*5;^,539,5;^,540,0+2;s,541,9,2;s,542,0;m3,548,1,0,7;gF,548.5,1,0,7;gN,553,1,0,7;gF,558,1,0,7;^,562,0;s,562,9,2;B,563,0*2;w,563,2;^,563,9,2;^,564,0;s,564,9,2;B,565,0;^,565,1;^,565,9,2;q,566,0;s,566,9,2;^,567,0+2;^,567,9,2+2;ob,567.5,3;zM,573,1,0,7;^,578,0;s,578,9,2;op,578.5,3.5;B,579,0+2;^,579,1+2;^,579,7,2+2;B,579,8+2;^,579,9,2+3;^,581,0+3;q,581,7;^,582,7,2;B,582,8;s,582,9,2+3;^,583,6,2;B,583,7;q,584,0;B,585,0;^,585,1;^,585,7,2;B,585,8;^,585,9,2+2;^,586,0;B,587,0;^,587,1;^,587,8,2;B,587,9;^,588,0+2;q,588,2;s,588,9,2;B,589,1;^,589,2;q,589,8;^,589,9,2;s,590,0;B,590,2;^,590,3;^,590,8,2;B,590,9;^,591,0+2;q,591,9;ob,591.5,5.5;q,592,3;^,592,9,2+3;s,593,0+2;gN,599,1,0,7;v3,599.5,1,0,7;m1,600,1,0,7;zN,600.5,1,0,7;^,606,0;^,606,9,2;B,607,0*3;B,607,7*3;B,608,0*3;B,608,7*3;s,609,0;^,609,9,2;/,610,0;/,610,9,3;/,611,0,1;/,611,9,2;B,612,0*3;B,612,7*3;B,613,0*3;B,613,7*3;^,614,0+3;^,614,9,2+3;B,617,0*3;^,617,6,2;B,617,7*3;B,618,0*3;B,618,7*3;^,619,0+3;^,619,9,2+2;s,621,9,2;B,622,0*3;^,622,6,2;B,622,7*3;B,623,0*3;B,623,7*3;^,624,0+4;^,624,9,2+4;^,632,0;^,632,9,2;B,633,0+3;B,633,1+3;B,633,2+3;^,633,6,2+2;B,633,7+4;B,633,8+3;B,633,9+3;^,636,0+3;^,636,8;^,636,9,2+3;B,639,0+3;B,639,1+3;B,639,2+3;B,639,7+3;B,639,8+4;B,639,9+3;^,642,0+3;^,642,7,2;^,642,9;^,643,9,2+2;B,645,0+3;B,645,1+5;B,645,2+3;^,645,6,2+6;B,645,7+6;B,645,8+3;B,645,9+3;^,648,0,2+2;^,648,2+2;^,648,8+3;^,648,9,2+3;s,650,0+2;s,651,9,2;^,652,0+2;^,652,9,2;s,653,9,2;^,658,0;^,658,9,2;B,659,0*3;^,659,6,2+2;B,659,7*3;B,660,0*3;B,660,7*3;^,661,0+3;^,661,9,2+3;w,662,1;B,664,0*3;^,664,6,2+2;B,664,7*3;B,665,0*3;B,665,7*3;^,666,0;^,666,9,2;v2,673,1,0,7;B,678,0+11;B,678,1+11;^,678,2+4;^,678,7,2+11;B,678,8+11;B,678,9+11;B,682,2+3;^,682,3+3;^,685,2+4;v3,694,1,0,7;^,699,0;^,699,9,2;B,700,0*3;^,700,3;B,700,9+2;B,701,0*4;^,702,0+2;^,702,9,2+2;B,704,0*5;^,704,5+2;s,704,9,2;B,705,0*5;^,705,9,2+2;^,706,0+2;s,707,9,2;B,708,0*4;^,708,9,2;B,709,0*4;B,709,9;/,710,0;/,710,9,3;/,711,0,1;/,711,9,2;B,712,0+2;B,712,1+2;B,712,8+2;B,712,9+2;^,713,2;B,713,7;^,714,0+3;^,714,9,2+2;s,716,9,2+2;s,717,0;s,722,0;^,722,9,2;B,723,0+3;B,723,1+3;B,723,2+2;^,723,3;^,723,7,2;B,723,8+3;B,723,9+3;^,725,2;^,725,7,2;^,726,0+2;q,726,1;s,726,9,2;q,727,7;^,727,9,2;B,728,0+2;^,728,6,2;B,728,7+3;B,728,8+3;B,728,9+3;B,729,6+2;^,730,0+3;B,730,5;q,731,5;^,731,9,2;s,732,9,2;v2,739,1,0,7;m0,739.5,1,0,7;B,744,8+73;^,747,7,2+11;^,756,0+46;ob,757,2.5;ob,759,6.5;^,760,7,2;ob,761,2;s,761,7,2;^,762,7,2;^,770,7,2+3;^,788,7,2;oy,789,4.5;s,789,7,2;^,790,7,2;s,791,7,2;^,792,7,2;s,793,7,2;^,794,7,2;gN,798,1,0,7;^,801,7,2;m3,807,1,0,7;^,812,0;^,812,9,2;B,813,0+3;B,813,7+3;B,813,9+3;B,814,1+2;s,816,0;^,816,7,2;^,816,9;^,817,0+3;s,817,9,2;^,818,9,2;s,819,9,2;B,820,0*4;^,820,4+2;B,820,9;^,821,0;^,821,1,2;B,821,2*2;^,821,9,2+4;s,822,0;^,823,0+2;s,825,0;^,825,8,2+3;B,825,9+3;c,825.5,5;^,826,0;B,827,0*3;^,828,0+3;^,828,9,2+2;s,835,0;B,836,0*7;^,837,0;^,837,5,2+2;B,837,6+2;^,837,7+2;s,838,0;^,839,0+2;B,841,0*5;B,842,0*4;^,843,0+2;^,844,9,2;s,845,0;s,845,9,2;v3,851,1,0,7;^,856,0+4;s,856,9,2;^,857,9,2;s,858,9,2;^,859,9,2+3;B,860,0*4;^,860,4;^,861,0+3;q,862,4;s,862,9,2;^,863,9,2+10;s,864,0+2;w,865,2;^,866,0+2;B,868,0*4;^,868,4;^,869,0+4;s,873,0;s,873,9,2;^,874,0+2;^,874,9,2+2;^,880,0+3;^,880,9,2;q,881,7;B,881,8+2;^,881,9+2;q,882,1;^,882,7,2;s,883,0;q,883,8;^,883,9,2;^,884,0+3;s,884,9,2;q,885,8;^,885,9,2+2;v1,892,1,0,7;m0,892.5,1,0,7;B,901,3+3;s,906,0+3;B,913,3+5;^,920,0+3;q,928,3;s,935,0+6;q,936,7;oy,936.5,2.5;B,947,3*4;B,948,3*4;B,949,4*3;B,950,5+12;B,950,6+24;B,950,7+36;pb,951,0;^,953,0+3;B,956,0+36;pb,957,4,2;B,962,8+60;pb,963,1;B,968,1+60;pb,969,5,2;q,973,5;B,974,9+36;pb,975,2;B,980,2+36;pb,981,6,2;B,986,10+12;pb,987,3;B,992,3+12;pb,993,7,2;^,995,0+3;B,998,7+36;pb,999,4;q,1001,0+3;B,1004,0+36;pb,1005,6,2;B,1010,6+36;pb,1011,3;pb,1017,5,2;B,1022,5+24;pb,1023,2;pb,1029,4,2;B,1034,4+12;pb,1035,1;pb,1041,3,2;v0,1046,1,0,7;m3,1046.5,1,0,7;^,1051,0+6;s,1051,9,2;w,1052,8;^,1052,9,2+2;q,1053,2;ob,1054,6;w,1055,2;s,1057,0+2;q,1057,2;s,1057,9,2;^,1058,9,2;gN,1063,1,0,7;m1,1063.5,1,0,7;B,1068,0+12;B,1068,1+10;B,1068,2+9;B,1068,3+8;/,1068,4;s,1068,9,2;B,1069,4+2;^,1069,9,2+2;/,1071,4,1;/,1071,9,3;B,1072,9+8;/,1074,8,3;B,1075,8+5;/,1076,3,1;/,1077,2,1;/,1078,1,1;/,1078,7,3;/,1079,6,3;B,1079,7;zM,1084,1,0,7;/,1088,0,1;/,1088,5,3;B,1088,6+9;B,1088,7+9;B,1088,8+9;B,1088,9+9;^,1089,0+3;/,1089,4,3;B,1089,5+3;B,1090,4;/,1091,4,2;/,1092,0;/,1092,5,2;B,1093,0+4;/,1093,1;B,1094,1+3;v2,1101,1,0,7;zN,1101.5,1,0,7;B,1106,0+2;/,1106,1,1;^,1106,9,2;^,1107,6,2;B,1107,7*3;/,1108,0,1;^,1108,9,2;^,1109,0+4;s,1109,9,2;^,1110,9,2;s,1111,9,2;B,1112,5*5;/,1113,0;/,1113,5,2;B,1113,6+8;B,1113,7+8;B,1113,8+8;B,1113,9+8;^,1114,0+4;od,1115,3.5;s,1118,0;^,1119,0;s,1120,0;B,1125,0+3;/,1125,1,1;B,1125,6+12;B,1125,7+12;B,1125,8+12;B,1125,9+12;/,1127,5,3;/,1128,0,1;B,1128,5+9;s,1129,0;^,1130,0+2;s,1132,0;^,1132,4,2+3;/,1133,0;od,1133.5,2.5;B,1134,0+3;^,1141,0;^,1141,6,2+4;B,1141,7+4;B,1141,8+13;B,1141,9+13;s,1142,0;B,1143,0+11;^,1143,1+4;^,1145,7,2+9;B,1147,1+7;^,1147,2+7;m2,1158,1,0,7;zM,1158.5,1,0,7;^,1166,7,2+8;^,1174,0+8;^,1177,2,2+2;B,1177,3+2;B,1177,4+2;^,1177,5+2;op,1180.5,6;^,1184,0+4;^,1185,7,2+4;m3,1193,1,0,7;zN,1193.5,1,0,7;gF,1194,1,0,7;c,1197.5,1.5;gN,1200,1,0,7;gF,1205,1,0,7;^,1210,0;^,1210,9,2;B,1211,0+3;B,1211,8+3;B,1211,9+3;B,1213,1;^,1214,0;s,1214,9,2;/,1215,0;^,1215,9,2+2;/,1216,0,1;ob,1216.5,3.5;B,1217,0+3;B,1217,6*4;B,1218,7*3;B,1219,7*3;^,1220,0+4;^,1220,9,2+3;s,1223,9,2;v1,1229,1,0,7;m4,1229.5,1,0,7;/,1234,0;B,1234,6+16;B,1234,7+16;B,1234,8+16;B,1234,9+16;/,1235,0,1;/,1235,5,3;^,1236,0;B,1236,5+5;/,1237,0;/,1238,0,1;B,1239,0+11;B,1239,1+10;/,1241,5,2;/,1243,5,3;/,1244,5,2;/,1245,2;/,1246,2,1;/,1249,1,1;/,1249,5,3;v2,1254,1,0,7;m1,1254.5,1,0,7;B,1259,0+3;B,1259,7+9;B,1259,8+22;B,1259,9+22;^,1262,0+4;B,1265,5+3;B,1265,6+3;s,1266,0+2;B,1268,0+13;oy,1270,4;B,1271,1+10;B,1274,2+7;^,1274,3;B,1285,0+8;B,1285,1+8;B,1285,2;B,1285,8+7;B,1285,9+8;^,1286,7,2+3;op,1289,3;B,1289,7;^,1290,7,2;B,1292,2;v1,1298,1,0,7;m0,1298.5,1,0,7;zM,1299,1,0,7;B,1302,9+45;^,1305,8,2;s,1306,8,2;^,1307,8,2;s,1308,8,2;^,1309,8,2;s,1310,8,2;^,1311,0;^,1311,8,2;s,1312,0;s,1312,8,2;oy,1312.5,1;^,1313,0;^,1313,8,2;s,1314,0;s,1314,8,2;ob,1314.5,3;^,1315,0;^,1315,8,2;s,1316,0;^,1317,0;ob,1317,8;s,1318,0;q,1318,8+2;^,1319,0;ob,1319,2.5;s,1320,0;^,1320,8,2;^,1321,0;ob,1321,8;s,1322,0;^,1322,8,2+3;^,1323,0;ob,1323.5,2.5;s,1324,0;^,1325,0;s,1326,0;^,1327,0;s,1328,0;gN,1328,1,0,7;^,1329,0;s,1330,0;s,1330,8,2+2;^,1331,0;m1,1336,1,0,7;zN,1336.5,1,0,7;^,1341,0;B,1342,0+2;B,1342,1+2;B,1342,8;^,1344,0+2;ob,1345.5,7;B,1346,0*5;B,1347,0*5;B,1348,0*6;B,1349,0*6;s,1350,0;^,1351,0+4;B,1355,0*6;gN,1361,1,0,7;v2,1361.5,1,0,7;zM,1362,1,0,7;^,1367,0;^,1367,9,2;B,1368,0*3;B,1368,7*3;B,1369,0*3;^,1369,6,2;B,1369,7*3;^,1370,0+3;s,1370,9,2;^,1371,9,2+2;B,1373,0*3;B,1373,7*3;B,1374,0*3;B,1374,7*3;^,1375,0+3;s,1375,9,2;^,1376,9,2;s,1377,9,2;m2,1382,1,0,7;zN,1382.5,1,0,7;^,1390,7,2+5;^,1397,7,2+3;^,1399,0+27;^,1404,2,2+2;B,1404,3+10;^,1404,4;B,1405,4+2;^,1409,7,2+4;^,1422,1,2+2;B,1422,2+2;^,1422,3+2;^,1425,7,2+2;v1,1432,1,0,7;m0,1432.5,1,0,7;q,1438,3;^,1443,0+7;w,1445,7;oy,1445.5,2"},{"name":"GRIEF","diff":6,"song":"horror","bg":"#1a0306","ground":"#080103","rev":2,"look":[[0,"#1a0306","#080103","#ff2a3c"],[80,"#3c0610","#100204","#ff4a5c"],[231,"#7a0d18","#2a0408","#ffc2c8"],[321,"#4a4c52","#141518","#f2f4f8"],[419,"#1a0306","#080103","#ff2a3c"],[497,"#0a0a0c","#000000","#b8bcc4"],[561,"#3c0610","#100204","#ff4a5c"],[620,"#0a0a0c","#000000","#b8bcc4"],[685,"#3c0610","#100204","#ff4a5c"],[738,"#7a0d18","#2a0408","#ffc2c8"],[813,"#0a0a0c","#000000","#b8bcc4"],[834,"#1a0306","#080103","#ff2a3c"],[898,"#3c0610","#100204","#ff4a5c"],[960,"#1a0306","#080103","#ff2a3c"],[1041,"#0a0a0c","#000000","#b8bcc4"],[1068,"#1a0306","#080103","#ff2a3c"],[1106,"#4a4c52","#141518","#f2f4f8"],[1177,"#7a0d18","#2a0408","#ffc2c8"],[1193,"#4a4c52","#141518","#f2f4f8"],[1215,"#1a0306","#080103","#ff2a3c"],[1290,"#3c0610","#100204","#ff4a5c"],[1401,"#1a0306","#080103","#ff2a3c"],[1473,"#3c0610","#100204","#ff4a5c"],[1498,"#1a0306","#080103","#ff2a3c"],[1532,"#4a4c52","#141518","#f2f4f8"],[1591,"#1a0306","#080103","#ff2a3c"],[1610,"#7a0d18","#2a0408","#ffc2c8"],[1663,"#0a0a0c","#000000","#b8bcc4"],[1702,"#4a4c52","#141518","#f2f4f8"],[1845,"#0a0a0c","#000000","#b8bcc4"],[1892,"#3c0610","#100204","#ff4a5c"],[1916,"#0a0a0c","#000000","#b8bcc4"],[1967,"#3c0610","#100204","#ff4a5c"],[2033,"#0a0a0c","#000000","#b8bcc4"],[2079,"#1a0306","#080103","#ff2a3c"]],"speed":2,"data":"m4,4,1,0,7;zM,4.5,1,0,7;/,26,0;/,26,9,3;/,27,0,1;/,27,9,2;^,28,0+4;/,30,1,3;/,30,2;/,31,1,2;/,31,2,1;s,32,0;^,33,0+3;zN,40,1,0,7;B,45,0+12;B,45,1+12;^,45,2+6;^,45,7,2+5;B,45,8+5;B,45,9+12;^,50,8,2+3;B,51,2;^,51,3;^,52,2+5;^,53,7,2+4;B,53,8+4;zM,62,1,0,7;^,67,0+2;s,69,0;^,70,0+2;^,71,9,2;/,72,0;/,72,9,3;/,73,0,1;/,73,9,2;^,74,9,2+2;s,76,9,2;^,77,0;^,77,9,2;m1,82,1,0,7;zN,82.5,1,0,7;B,87,0+8;B,87,1+8;^,87,2+8;^,87,7,2+8;B,87,8+8;B,87,9+8;m4,100,1,0,7;s,105,9,2+3;q,106,5;/,107,0;B,108,0+4;/,108,1;q,108,7;/,108,9,3;B,109,1+2;/,109,2;/,109,8,3;B,109,9+2;/,110,2,1;/,110,8,2;/,111,1,1;q,111,2;/,111,9,2;/,112,0,1;q,112,8;/,112,9,3;/,113,0;/,113,8,3;B,113,9+2;/,114,0,1;q,114,6;/,114,8,2;/,115,9,2;q,116,5;^,116,9,2;/,117,0;/,117,9,3;B,118,0+2;/,118,1;q,118,7;/,118,8,3;B,118,9+2;/,119,1,1;q,119,2;/,119,8,2;/,120,0,1;/,120,9,2;^,121,0;v3,126,1,0,7;/,131,0;/,131,9,3;/,132,0,1;/,132,6,3;/,132,7;/,132,9,2;^,133,0;/,133,6,2;/,133,7,1;^,133,9,2+2;s,134,0;^,135,0+3;/,135,1,3;/,135,2;/,135,7,3;/,135,8;s,135,9,2;/,136,1,2;/,136,2,1;/,136,7,2;/,136,8,1;^,136,9,2;s,137,9,2+3;s,138,0;/,139,0;/,139,7,3;/,139,8;B,140,0+2;/,140,1;/,140,7,2;/,140,8,1;^,140,9,2+5;/,141,1,1;/,142,0,1;^,143,0+2;/,149,0;^,149,6,2+7;B,149,7+7;B,149,8+18;B,149,9+18;/,150,0,1;^,151,0;B,152,0;^,152,1;^,153,0;s,154,0;^,155,0;B,156,0+11;^,156,1+5;^,156,7,2+11;B,161,1+6;^,161,2+6;v2,171,1,0,7;zM,171.5,1,0,7;^,176,0;/,176,7,3;B,176,8+4;B,176,9+8;s,177,0+2;/,177,7,2;/,178,7,3;^,179,0+4;/,179,7,2;/,180,8,2;/,182,8,3;s,183,0;B,183,8;zN,188,1,0,7;/,193,0;/,194,0,1;s,195,0;^,196,0;/,196,9,3;B,197,0*2;^,197,2;/,197,8,3;B,197,9+4;^,198,0+3;/,198,7,3;B,198,8+2;/,199,7,2;/,200,8,2;B,201,0*2;^,201,2;^,201,8,2;/,201,9,2;^,202,0+2;s,202,9,2;zM,208,1,0,7;s,213,0;^,213,9,2;^,214,0+2;/,214,7,3;/,214,8;B,214,9;/,215,7,2;/,215,8,1;^,215,9,2+2;s,216,0;^,217,0+2;s,217,9,2+2;B,219,0;^,219,1;^,219,9,2+2;^,221,7,2;B,221,8*2;s,222,9,2;^,223,9,2+2;/,224,7,3;/,224,8;^,225,0+5;/,225,7,2;/,225,8,1;s,225,9,2;^,226,9,2+4;v3,234,1,0,7;zN,234.5,1,0,7;B,239,0+15;B,239,1+15;^,239,2+8;^,239,8,2+3;B,239,9+15;^,242,7,2;B,242,8;^,243,8,2+11;B,247,2+7;^,247,3;B,248,3+6;^,248,4+6;B,258,0+10;B,258,1+4;^,258,2+4;^,258,6,2+12;B,258,7+17;B,258,8+17;B,258,9+17;^,262,1+6;q,268,0;^,269,0;q,270,0;^,270,5,2+5;B,270,6+5;^,271,0;B,279,0+16;B,279,1+16;^,279,2;^,279,9,2;B,280,2+14;^,280,3;B,281,3+11;^,281,4;B,282,4;^,282,5;^,283,4+9;^,284,9,2;s,285,9,2;^,286,9,2+7;^,292,3+2;^,293,8,2+2;B,293,9+2;^,294,2;B,299,0+3;B,299,1+2;^,299,2+2;^,299,6,2+5;B,299,7+20;B,299,8+20;B,299,9+20;^,301,1;^,302,0+5;^,304,5,2;B,304,6;^,305,6,2+3;^,308,5,2;B,308,6+11;^,309,4,2+10;B,309,5+10;v2,324,1,0,7;zM,324.5,1,0,7;B,329,6*4;B,330,6*4;/,331,0;B,331,6*4;B,332,0+8;/,332,6,2;B,332,7*3;/s,333,1;/s,333,7,2;B,333,9+4;B,334,1+6;B,334,2;/,335,2,1;/,335,8,3;/,336,2;/,336,8,2;B,337,2+2;/s,337,3;/,337,9,2;B,338,3;/,338,4,1;/s,339,2,1;/s,339,8,3;/s,340,0,1;/s,340,6,3;B,340,8+6;B,340,9+6;/s,341,4,3;B,341,6+5;B,341,7+5;B,342,4*2;/,343,4,2;B,343,5+2;/,345,0;/,345,5,2;B,350,5+12;B,350,6+12;B,350,7+13;B,350,8+16;B,350,9+16;/,353,4,3;B,354,4;/,355,4,2;/,356,4,3;B,357,4;/,358,4,2;/,362,0;/s,362,5,2;B,363,0+4;/s,363,1;/,363,7,2;B,364,1+3;/,364,2,1;/s,366,2;/s,366,8,2;/,371,5,3;B,371,6+16;B,371,7+16;B,371,8+16;B,371,9+16;/,372,4,3;B,372,5+10;B,373,4+9;/s,382,4,2;/,384,5,3;B,385,5;/,386,0;/,386,5,2;B,391,0*2;/s,391,2,1;/,391,8,3;B,391,9+14;/s,392,0,1;/s,392,6,3;B,392,8+13;B,393,6*2;/s,394,0;/s,394,6,2;B,395,0*2;/s,396,0,1;/s,396,6,3;/s,397,4,3;B,397,6+8;B,397,7+8;B,398,4*2;/,399,4,2;B,399,5+6;/,402,4,3;B,403,4+2;B,409,5+7;B,409,6+8;B,409,7+8;B,409,8+8;B,409,9+8;/,416,0;/,416,5,2;/,421,0;/,421,9,3;/,422,0,1;/,422,9,2;s,423,9,2;^,424,0+2;/,424,9,3;/,425,8,3;B,425,9+4;B,426,0+2;/,426,1,1;/,426,7,3;B,426,8+2;/,427,7,2;/,428,0,1;/,428,8,2;/,429,0;/,429,9,2;B,430,0+2;/s,430,1;/,430,9,3;/s,431,1,1;/,431,8,3;B,431,9+2;/,432,0,1;/,432,8,2;/,433,9,2;/s,434,0;^,434,9,2;B,435,0*2;s,435,9,2;B,440,0+13;B,440,1*2;/s,440,3,1;/,440,9,3;/s,441,1,1;/s,441,7,3;B,441,9+3;B,442,7*2;/s,443,1;/s,443,7,2;B,444,1+5;B,444,2+4;/s,444,3;/,444,9,2;B,445,3+3;B,445,4+2;/,446,5;/s,447,4,1;/s,448,2,1;/s,448,8,3;/,449,1,1;/s,449,6,3;B,449,8+2;B,449,9+4;/,450,1;/s,450,6,2;B,451,1+2;/s,451,2;/,451,8,2;B,452,2;/,452,3,1;B,457,0+7;/,457,9,3;/,458,9,2;/,459,1;^,459,9,2;B,460,1+4;/,460,2;s,460,9,2;B,461,2+3;/,461,3;B,462,3+2;/,462,4;B,463,4;/,463,5;^,464,0;/,465,0;B,466,0+4;/,466,1;^,466,9,2;B,467,1+2;/,467,2;/,467,9,3;/,468,2,1;/,468,9,2;/,469,1,1;^,469,9,2;/,470,0,1;B,471,0*4;/,471,4,1;B,472,0*3;/,472,3,1;B,473,0*3;/,473,3;/,478,4,3;B,478,5+7;B,478,6+17;B,478,7+17;B,478,8+17;B,478,9+17;B,479,4+6;/,485,0;/s,485,4,2;/,486,0,1;/s,487,4,3;/s,488,4,2;/s,490,4,3;B,491,4+2;B,491,5+4;/,493,4,2;/,499,0,1;/,499,6,3;B,499,7+18;B,499,8+18;B,499,9+18;B,500,6;/s,501,0;/,501,6,2;/s,502,0,1;/,502,6,3;/s,503,4,3;B,503,6+14;/,504,4,2;B,504,5+13;/,505,4,3;B,506,4+4;/,510,4,2;/,512,4,3;/,513,4,2;B,521,5*5;B,522,5*5;B,523,5*5;/,524,0;/,524,5,2;B,524,6+10;B,524,7+14;B,524,8+14;B,524,9+14;/,525,0,1;/,525,5,3;B,526,5+8;/,528,4,3;/,529,4,2;/,530,4,3;/,531,4,2;/,532,4,3;/,533,4,2;/,534,0;/s,534,5,2;B,535,0;/,536,0,1;/s,536,5,3;B,537,5*2;B,542,4*6;/,543,4,2;B,543,5*5;/,544,4,3;B,544,5*5;/s,545,4,2;B,545,6*4;/,546,0;/,546,6,2;B,546,7+4;B,546,8+13;B,546,9+13;B,547,0;/,548,0,1;/s,548,5,3;/,549,0;/s,549,5,2;B,550,0+2;/s,550,1;/,550,7,2;/s,551,1,1;/,552,0,1;/s,552,6,3;/s,553,4,3;B,553,6+5;B,553,7+5;/s,554,4,2;/s,556,4,3;/s,557,4,2;/s,558,0;/s,558,6,2;B,559,0*2;/s,559,2;/s,559,8,2;^,564,0+3;^,564,9,2+9;q,567,8;/,569,4,3;/,569,5;/,570,4,2;/,570,5,1;q,571,4;q,573,6;/,573,8,3;/,573,9;/,574,8,2;/,574,9,1;s,575,0;^,575,9,2;^,576,0+2;q,576,2;/,577,2,3;/,577,3;s,578,0;/,578,2,2;/,578,3,1;^,579,0;s,580,0+2;/,580,2,3;/,580,3;/,581,2,2;/,581,3,1;^,582,0+3;q,582,3;B,589,0*3;B,589,9+16;B,590,0;/s,590,1,1;/s,590,7,3;/,591,0,1;/s,591,5,3;B,591,7+3;B,591,8+11;B,592,5*2;/,593,0;/s,593,5,2;B,594,0+2;/,594,1;/,594,7,2;B,595,1;/s,596,0,1;/s,596,6,3;/s,597,4,3;B,597,6+4;B,597,7+5;B,598,4+2;B,598,5+2;/s,600,4,2;/,601,0;/,601,6,2;B,602,0+3;/s,602,1;/s,602,7,2;B,603,1*2;/s,604,1,1;/s,604,7,3;^,609,0;s,609,9,2;/,610,8,3;/,610,9;/,611,8,2;/,611,9,1;q,612,6;^,612,9,2+2;s,614,0;q,614,9;^,615,0+2;^,615,9,2+2;s,617,9,2;^,618,9,2;v1,622,1,0,7;m0,622.5,1,0,7;zN,623,1,0,7;B,630,9+54;^,633,8,2+9;^,639,0+18;ob,640.5,2.5;ob,643,8;^,644,8,2+2;ob,645,2;ob,647,8;^,649,8,2+2;ob,649.5,2;gN,654,1,0,7;^,656,8,2;v2,661,1,0,7;m1,661.5,1,0,7;s,667,0;B,667,7+2;B,667,8+17;B,668,0+9;B,669,1+6;^,669,2;^,669,7,2;B,671,2+3;q,671,7;^,674,2;^,674,7,2;B,676,7+8;s,677,0;^,678,0;B,678,6+6;s,679,0;^,680,0;^,680,4,2;B,680,5+4;m4,689,1,0,7;/,694,0;/,694,9,3;/,695,0,1;/,695,9,2;/,696,0;s,696,9,2;B,697,0+4;/,697,1;^,697,9,2+2;c,697.5,5.5;B,698,1+2;/,698,2;/,699,2,1;/,700,1,1;/,701,0,1;ob,701.5,8;/,702,0;B,703,0+2;/,703,1;/,704,1,1;/,705,0,1;/,706,0;B,707,0+2;/,707,1;/,708,1,1;s,708,9,2;/,709,0,1;^,709,9,2;^,710,0+3;s,710,9,2;^,711,9,2+2;^,717,0+7;q,718,5;q,721,9;/,722,3,3;/,722,4;ob,722,6.5;^,722,9,2+2;/,723,3,2;/,723,4,1;s,724,0;q,724,8;s,724,9,2;^,725,0+5;^,725,9,2+11;w,727,8;^,734,0+2;ob,736.5,4;gN,741,1,0,7;zM,741.5,1,0,7;^,746,9,2;/,747,6,3;/,747,7;s,747,9,2+2;/,748,6,2;/,748,7,1;^,749,9,2;^,750,0+4;/,750,9,3;/,751,8,3;B,751,9+2;/,752,1,3;/,752,2;/,752,8,2;/,753,1,2;/,753,2,1;/,753,9,2;s,754,0;^,754,9,2+2;/,755,0;B,756,0+4;/,756,1;/,756,9,3;B,757,1+2;/,757,2;/,757,8,3;B,757,9+2;/,758,2,1;/,758,8,2;/,759,1,1;/,759,9,2;/,760,0,1;^,760,9,2+2;^,761,0;m1,766,1,0,7;zN,766.5,1,0,7;gF,767,1,0,7;gN,771,1,0,7;gF,775,1,0,7;^,779,0+6;^,779,9,2;w,780,2;s,780,9,2;q,781,3;^,781,9,2+2;q,783,4;s,783,9,2;s,785,0+4;q,785,5;q,787,5;^,789,0+2;w,789,3;q,789,4;s,791,0;q,791,3;^,791,9,2;^,792,0;q,792,9;s,793,0+3;q,793,3;^,793,9,2;q,794,8;w,794,9;q,795,3;^,795,9,2;^,796,0+4;q,796,9;q,797,3;^,797,9,2+3;w,798,3;B,804,0+4;B,804,1+2;B,804,2;^,804,3;^,804,9,2;^,805,2;s,805,9,2+2;^,806,1+2;^,807,8,2;B,807,9+5;^,808,0+4;^,808,7,2;B,808,8+4;^,809,6,2+2;B,809,7+3;^,811,5,2;B,811,6;gN,816,1,0,7;v1,816.5,1,0,7;m0,817,1,0,7;q,824,2;^,829,0+3;m4,836,1,0,7;dO,836.5,1,0,7;B,841,0+3;B,841,1+2;B,841,8+2;B,841,9+3;/,843,1,1;/,843,8,2;/,844,0,1;/,844,9,2;/,845,4,3;/,845,5;/,846,4,2;/,846,5,1;^,848,0+2;^,848,9,2+2;/,853,0;B,854,0+5;/,854,1;^,854,9,2;/,855,1,1;/,855,8,2;B,855,9+4;/,857,1;/,857,8,3;B,858,1;B,858,8;B,863,0+8;B,863,9+8;/,865,1;/,865,8,3;B,866,1+4;B,866,8+4;/,870,1,1;/,870,8,2;m1,875,1,0,7;^,880,9,2+4;^,881,0+2;B,881,8+4;^,882,7,2+3;s,883,0;^,884,0+3;s,884,9,2;^,885,9,2+2;s,887,9,2;^,888,9,2+2;w,890,7;s,890,9,2;^,891,0;^,891,9,2+4;^,892,6,2;B,892,7*2;s,895,9,2;dF,901,1,0,7;v2,901.5,1,0,7;m4,902,1,0,7;zM,902.5,1,0,7;/,907,0;/,907,9,3;/,908,0,1;/,908,9,2;^,909,0+2;^,909,9,2+5;/,911,0,3;/,911,1;/,912,0,2;/,912,1,1;/,913,0;/,914,0,1;s,914,9,2+2;^,915,0;s,916,0;^,916,9,2+2;^,917,0;s,918,0;^,919,0+3;/s,926,0,1;/,926,6,3;B,926,7+6;B,926,8+7;B,926,9+7;/,927,5,3;B,927,6+5;/,928,0;/,928,5,2;/,929,0,1;/,930,5,3;/,931,5,2;/s,932,0;/s,932,6,2;B,933,0+2;B,933,1+2;/s,933,2;/s,933,8,2;B,934,2*2;^,934,9,2;v1,940,1,0,7;dO,940.5,1,0,7;zN,941,1,0,7;/,946,0;/,946,9,3;/,947,0,1;/,947,9,2;/,948,0;^,948,9,2;B,949,0+2;/,949,1;/,949,9,3;/,950,1,1;/,950,9,2;/,951,0,1;^,951,9,2;^,952,0;/,952,9,3;s,953,0;/,953,8,3;B,953,9+2;B,954,0+5;B,954,1+5;/,954,8,2;/,955,9,2;^,956,9,2+3;dF,963,1,0,7;v2,963.5,1,0,7;m1,964,1,0,7;B,969,0+20;B,969,1+20;B,969,2+9;B,969,3+6;s,969,9,2;^,970,9,2+5;B,971,4+2;B,975,9+14;B,977,8+9;B,979,7+5;^,982,2;^,982,6,2;B,986,2+3;^,986,8,2;B,988,3;^,988,8,2;m4,994,1,0,7;gF,994.5,1,0,7;gN,999,1,0,7;gF,1003,1,0,7;/,1008,4,2;B,1008,5*5;/,1009,0;/,1009,5,2;B,1009,6*4;B,1010,0+10;/,1010,1;/,1010,6,2;B,1010,7+9;B,1010,8+10;B,1010,9+10;B,1011,1+9;/,1011,2;B,1012,2+4;/,1016,2,1;/,1017,6,3;/,1018,2;/,1018,6,2;B,1019,2;/,1019,3;/,1019,7,2;gN,1024,1,0,7;v1,1024.5,1,0,7;m3,1025,1,0,7;s,1030,0+3;^,1030,9,2+3;B,1033,0*4;^,1033,4;^,1034,0+5;/,1034,4,3;/,1034,5;/,1035,4,2;/,1035,5,1;oy,1035,8;v2,1044,1,0,7;m4,1044.5,1,0,7;B,1049,0+17;B,1049,1+17;^,1049,2+14;^,1049,7,2+12;B,1049,8+12;B,1049,9+13;^,1061,8,2;q,1062,9;B,1063,2+3;^,1063,3;^,1063,9,2;B,1064,3+2;^,1064,4+2;q,1064,9;^,1065,9,2;m2,1071,1,0,7;^,1078,7,2;B,1079,7;^,1080,7,2;^,1082,7,2;B,1083,5*3;B,1084,5*2;^,1084,7,2;B,1085,6+8;B,1085,7;^,1086,7,2;B,1087,0;B,1087,7;^,1088,0+3;^,1088,7,2;B,1089,7;^,1090,7,2;B,1091,0;^,1092,0;^,1092,7,2;B,1093,0;B,1093,7;^,1094,0;^,1094,7,2;B,1095,7;^,1096,7,2;B,1097,7;^,1098,7,2;B,1099,7;^,1100,7,2;B,1101,7;^,1102,7,2;B,1103,0;B,1103,7;^,1104,0;gN,1109,1,0,7;m1,1109.5,1,0,7;^,1114,0;^,1114,9,2;B,1115,0+3;B,1115,1+2;B,1115,7+3;B,1115,8+3;B,1115,9+3;^,1116,6,2;B,1117,6;^,1118,0;^,1118,9,2+3;B,1119,0;^,1119,1;^,1120,0;B,1121,0+3;^,1121,1;^,1121,6,2;B,1121,7*3;B,1122,1+2;B,1122,8+2;B,1122,9+2;s,1124,0;od,1124,5.5;^,1124,9,2+3;^,1125,0;s,1126,0;B,1127,0*4;^,1127,7,2;B,1127,8+3;B,1127,9+3;B,1128,0*4;B,1129,0*4;^,1130,0+3;s,1130,9,2;^,1131,8,2;B,1131,9;^,1132,9,2;B,1133,0*4;^,1133,8,2;B,1133,9+3;B,1134,0*4;B,1135,0*4;^,1135,4;^,1135,8,2;^,1136,0;^,1136,9,2;/,1141,0;/,1141,9,3;/,1142,0,1;/,1142,9,2;s,1143,0;/,1143,9,3;^,1144,0+4;/,1144,8,3;B,1144,9+2;/,1145,8,2;/,1146,9,2;w,1147,6;^,1147,9,2;s,1148,0;s,1148,9,2;oy,1149.5,3.5;m4,1153,1,0,7;/,1158,0;/,1159,0,1;B,1159,4;^,1159,5;^,1160,0;/,1161,0;B,1161,4;^,1161,5;B,1162,0+4;/,1162,1;B,1163,1+2;/,1163,2;B,1163,3;^,1163,4;/,1164,2,1;^,1164,9,2;/,1165,1,1;B,1165,3;^,1165,4;/,1166,0,1;/,1167,0;B,1167,4+2;^,1167,5+2;B,1168,0+4;/,1168,1;B,1169,1+2;/,1169,2;/,1170,2,1;B,1170,4+2;^,1170,5+2;/,1171,1,1;/,1172,0,1;^,1173,0+2;B,1173,3;^,1173,4;m1,1179,1,0,7;/,1184,0;s,1184,9,2;/,1185,0,1;w,1185,2;^,1185,9,2+3;^,1186,0+2;s,1188,0;s,1188,9,2+2;^,1189,0+2;m4,1196,1,0,7;^,1201,9,2+12;q,1202,4;/,1202,5,3;/,1202,6;/,1203,5,2;/,1203,6,1;^,1204,0+3;q,1204,6;q,1205,1;q,1206,6;/,1208,4,3;/,1208,5;/,1209,4,2;/,1209,5,1;q,1210,6;q,1211,0;^,1212,0;v1,1218,1,0,7;m0,1218.5,1,0,7;dO,1219,1,0,7;q,1227,5;q,1231,5;^,1233,0+3;^,1233,9,2+2;q,1234,4;q,1238,5;q,1240,4.5;q,1243,4.5;w,1245,5;^,1247,0+3;^,1248,9,2+2;q,1252,5;q,1256,4.5;q,1260,4.5;^,1262,0;^,1262,9,2+2;q,1263,0;q,1264,4.5;c,1271.5,2;^,1272,0+2;q,1272,4;s,1272,9,2+2;q,1278,4;w,1280,4;w,1282,4.5;^,1286,0+3;q,1286,4.5;^,1286,9,2;s,1287,9,2;q,1288,4;dF,1293,1,0,7;v2,1293.5,1,0,7;m1,1294,1,0,7;^,1299,5,2+2;B,1299,6*4;^,1300,0+3;B,1300,6*4;^,1301,6,2+6;B,1301,7+6;B,1301,8+7;B,1301,9+9;B,1303,0+17;^,1303,1+7;^,1307,7,2;^,1308,8,2+2;B,1310,1+10;^,1310,2;^,1310,9,2+4;B,1311,2+9;^,1311,3+2;B,1313,3+7;^,1313,4+2;B,1315,4+5;^,1315,5+5;^,1324,0;B,1325,0*5;B,1326,0*4;^,1326,4;^,1326,9,2+3;^,1327,0+2;B,1329,0*4;^,1329,4;B,1329,8+2;B,1329,9+2;B,1330,0*4;^,1331,0;^,1331,9,2;v1,1336,1,0,7;m4,1336.5,1,0,7;B,1341,0+17;B,1341,1+17;B,1341,2+17;B,1341,3+14;B,1341,4+3;B,1341,5+2;/,1341,6;/,1342,6,1;/,1343,5,1;/,1343,9,3;/,1344,4,1;/,1344,8,3;B,1344,9+4;/,1345,7,3;B,1345,8+2;/,1346,7,2;/,1347,4;/,1347,8,2;B,1348,4+6;/,1348,5;/,1348,9,2;B,1349,5+2;/,1349,6;/,1350,6,1;/,1351,5,1;/,1351,9,3;B,1352,9+6;/,1354,4,1;/,1354,8,3;/,1355,3,1;/,1355,7,3;B,1355,8+3;B,1356,7+2;m3,1362,1,0,7;zM,1362.5,1,0,7;^,1367,0;/,1367,9,3;s,1368,0;w,1368,2;/,1368,9,2;ob,1368.5,5.5;^,1369,0+3;^,1369,9,2+2;w,1371,9;/,1372,0;/,1372,9,3;B,1373,0+2;/,1373,1;/,1373,8,3;B,1373,9+2;/,1374,1,1;/,1374,8,2;/,1375,0,1;/,1375,9,2;s,1376,0;^,1376,9,2+3;^,1377,0+2;s,1379,9,2;^,1380,9,2;oy,1381.5,0.5;^,1385,9,2;^,1386,2,2+3;B,1386,3*7;B,1387,3*7;B,1388,3*7;s,1389,9,2;B,1390,3*7;ob,1391,0;^,1391,9,2;B,1392,3*7;B,1393,3*7;^,1394,4,2+2;B,1394,5+2;^,1394,6+2;^,1394,9,2;s,1395,9,2+2;^,1397,0;^,1397,9,2;B,1398,0;B,1398,5*5;^,1399,0;^,1399,9,2;m0,1404,1,0,7;zN,1404.5,1,0,7;B,1409,9+30;^,1412,8,2;s,1413,8,2;^,1414,8,2;s,1415,8,2;^,1416,8,2;s,1417,8,2;^,1418,8,2;^,1419,0+4;s,1419,8,2;ob,1420,2.5;^,1420,8,2;ob,1422,8;v2,1429,1,0,7;m2,1429.5,1,0,7;s,1434,7,2+7;w,1435,2;q,1439,4;og,1441,1.5;w,1441,5;^,1442,0+4;s,1442,7,2+2;w,1445,5;s,1446,0;q,1446,5;s,1446,7,2+2;v1,1453,1,0,7;m0,1453.5,1,0,7;B,1459,3+3;^,1464,0+7;oy,1466,2.5;v2,1475,1,0,7;m4,1475.5,1,0,7;^,1480,0+2;^,1480,9,2;w,1481,7;s,1481,9,2;q,1482,0;^,1482,9,2+4;s,1483,0;q,1484,0;w,1484,6;s,1485,0;q,1485,6;^,1486,0+2;q,1486,1;s,1486,9,2;q,1487,6;^,1487,9,2+6;w,1488,0;q,1488,1;s,1489,0;q,1489,6;q,1490,0;^,1491,0;q,1491,5;q,1492,0;^,1493,0;q,1493,7;s,1493,9,2;s,1494,0;q,1494,2;^,1494,9,2+2;^,1495,0;v1,1500,1,0,7;m0,1500.5,1,0,7;dO,1501,1,0,7;q,1507,5;q,1509,4.5;w,1511,4.5;^,1513,0;s,1513,9,2+2;B,1514,0;^,1515,0;q,1515,4;q,1518,4.5;w,1522,5;q,1526,4;^,1527,0;B,1528,0;^,1528,9,2+2;^,1529,0;dF,1535,1,0,7;v2,1535.5,1,0,7;m4,1536,1,0,7;zM,1536.5,1,0,7;B,1542,0+3;/s,1542,1,1;^,1542,9,2+3;/,1545,0,1;s,1545,9,2+2;^,1547,9,2+3;s,1550,9,2;/,1551,0;^,1551,9,2+5;B,1552,0;/,1552,1;/s,1553,0,1;/s,1556,0;s,1556,9,2;B,1557,0;/,1557,1,1;^,1557,9,2+3;/,1558,0,1;B,1564,5*5;B,1565,5*5;/,1566,0;/s,1566,5,2;B,1566,7+12;B,1566,8+12;B,1566,9+12;/,1567,0,1;/s,1568,5,3;/,1569,4,3;B,1569,5+9;B,1569,6+9;B,1570,4+4;/,1574,4,2;/,1576,4,3;B,1577,4;B,1582,0+8;^,1582,9,2+5;/,1585,1;B,1586,1+4;/s,1586,2;B,1587,2*2;s,1587,9,2;/s,1588,2,1;^,1588,9,2+2;m1,1594,1,0,7;zN,1594.5,1,0,7;s,1599,0;^,1599,9,2;^,1600,0+3;w,1600,2;^,1600,8,2;B,1600,9;s,1601,9,2;^,1602,9,2+7;s,1603,0;^,1604,0;w,1604,7;B,1605,0;^,1605,1;s,1606,0;^,1607,0+2;v1,1614,1,0,7;m2,1614.5,1,0,7;zM,1615,1,0,7;^,1621,7,2+6;^,1627,0+9;^,1635,7,2;v2,1640,1,0,7;m4,1640.5,1,0,7;zN,1641,1,0,7;gF,1641.5,1,0,7;gN,1645,1,0,7;gF,1649,1,0,7;^,1654,9,2;q,1655,5;B,1655,6*4;^,1656,0+3;^,1656,9,2+3;B,1659,0;w,1659,1;^,1659,7,2;B,1659,8*2;^,1660,0;^,1660,9,2;gN,1665,1,0,7;m0,1665.5,1,0,7;B,1677,3+4;^,1684,0;B,1685,0+3;B,1687,1+8;^,1687,5,2+3;B,1687,6+3;B,1689,0;^,1690,0+2;B,1692,0;^,1693,0;s,1694,0;^,1695,0;s,1696,0;^,1697,0;s,1698,0;^,1699,0;m1,1705,1,0,7;^,1710,3,2+2;B,1710,4*6;B,1711,4*6;^,1712,4,2+2;B,1712,5*5;B,1713,5*5;^,1714,5,2+3;B,1714,6*4;B,1715,6*4;B,1716,6*4;^,1717,0+3;^,1717,6,2+4;B,1717,7+4;B,1717,8+6;B,1717,9+10;B,1720,0+7;^,1720,1+4;^,1721,7,2+2;^,1723,8,2+4;B,1724,1+3;^,1724,2+2;B,1726,2;^,1726,3;m4,1731,1,0,7;B,1736,0+8;B,1736,1+8;B,1736,2+8;B,1736,3+8;B,1736,4+3;B,1736,5+2;/,1736,6;/,1737,6,1;/,1738,5,1;/,1739,4,1;^,1739,9,2;/,1740,9,3;/,1741,4;/,1741,9,2+2;B,1742,4+2;/,1742,5;B,1743,5;/,1744,0;/,1744,9,3;/,1745,0,1;/,1745,8,3;B,1745,9+3;^,1746,0;B,1746,8;s,1747,0;/,1747,8,2;^,1748,0+2;/,1748,9,2;/,1754,0;/,1754,9,3;/,1755,0,1;q,1755,6;/,1755,9,2;q,1756,0;^,1756,9,2+5;/,1757,0;q,1757,6;B,1758,0+4;/,1758,1;B,1759,1+2;/,1759,2;q,1759,8;/,1760,2,1;q,1760,3;/,1761,1,1;q,1761,9;/,1762,0,1;q,1762,3;^,1762,9,2;^,1763,0;/,1763,9,3;s,1764,0;q,1764,1;/,1764,9,2;^,1765,0+4;q,1765,7;^,1765,9,2+5;q,1766,1;q,1767,6;q,1768,1;s,1769,0;q,1769,8;^,1770,0;s,1770,9,2;B,1775,0+10;B,1775,1+10;B,1775,2;/,1775,3,1;/,1775,8,3;B,1775,9+10;/,1776,2,1;/,1776,7,3;B,1776,8+6;/,1777,6,3;B,1777,7+4;/,1778,5,3;B,1778,6+2;/,1779,5,2;/,1780,2;/,1780,6,2;B,1781,2+4;/,1781,3;/,1781,7,2;B,1782,3+2;/,1782,4;/,1782,8,2;/,1783,4,1;/,1783,8,3;/,1784,3,1;/,1784,7,3;B,1784,8;m1,1789,1,0,7;B,1794,0+11;^,1794,1+2;^,1794,7,2+11;B,1794,8+11;B,1794,9+11;B,1796,1+9;^,1796,2+8;B,1804,2;^,1804,3;m4,1810,1,0,7;c,1812,4;s,1815,0+2;/,1815,9,3;/,1816,6,3;/,1816,7;/,1816,9,2;^,1817,0+3;/,1817,6,2;/,1817,7,1;^,1817,9,2+4;s,1820,0;s,1821,9,2;^,1822,9,2+3;/,1824,6,3;/,1824,7;s,1825,0;/,1825,6,2;/,1825,7,1;s,1825,9,2;^,1826,0;^,1826,9,2+2;s,1827,0;v1,1832,1,0,7;m3,1832.5,1,0,7;^,1837,0;^,1837,9,2;B,1838,0+3;B,1838,8+3;B,1838,9+3;B,1839,7+2;^,1841,0+3;^,1841,9,2+3;v2,1848,1,0,7;m2,1848.5,1,0,7;s,1858,7,2;^,1859,4,2;B,1859,5*3;s,1860,7,2+4;q,1863,4;^,1864,5,2;B,1864,6*2;s,1865,0+2;s,1866,7,2;B,1867,0;^,1867,1;s,1868,0+3;q,1869,4;B,1871,0*3;^,1871,3;s,1872,0+3;q,1873,4;ob,1873.5,5.5;B,1875,0*3;^,1875,3;B,1878,0*3;^,1878,3;s,1879,0+3;q,1879,2;B,1882,0;^,1882,1;s,1883,0+2;og,1883.5,5.5;s,1885,7,2;B,1886,0*2;^,1886,2;^,1886,6,2;B,1886,7;s,1887,0+3;s,1887,7,2+2;v1,1895,1,0,7;m3,1895.5,1,0,7;gN,1900,1,0,7;gF,1904,1,0,7;s,1909,0;^,1909,9,2+3;B,1910,0*2;^,1910,2;^,1911,0+2;s,1912,9,2;ob,1912.5,4.5;B,1913,0;^,1913,1;^,1913,8,2;B,1913,9;^,1914,0;^,1914,9,2;v2,1920,1,0,7;m4,1920.5,1,0,7;B,1925,0+17;B,1925,1+3;B,1925,2+2;B,1925,6+14;B,1925,7+15;B,1925,8+16;B,1925,9+17;/,1927,2,1;/,1928,1,1;/,1928,5,3;B,1929,5;/,1930,1;/,1930,5,2;B,1931,1+2;/,1933,1,1;/,1933,5,3;B,1934,5+4;/,1938,1;/,1938,5,2;B,1939,1+3;/,1939,6,2;/,1940,2;/,1940,7,2;B,1941,2;/,1941,3;/,1941,8,2;B,1946,0+19;B,1946,7+3;B,1946,8+19;B,1946,9+19;B,1949,1+6;B,1955,6+3;B,1955,7+3;B,1961,1+3;B,1961,2+3;B,1964,7;m1,1969,1,0,7;zM,1969.5,1,0,7;B,1974,0+16;B,1974,1+16;^,1974,2;^,1974,9,2;B,1975,2+15;^,1975,3;q,1975,9;B,1976,3+14;^,1976,4+2;^,1976,9,2+2;B,1978,4+12;^,1978,5+7;s,1978,9,2;B,1985,5+5;^,1985,6+5;s,1994,0;B,1995,0*4;^,1995,4;^,1995,9,2+2;^,1996,0+4;q,1996,4;q,1997,9;q,1998,4;^,1998,9,2;q,1999,9;B,2000,0*4;^,2000,4;^,2000,9,2;^,2001,0;q,2001,9;s,2002,0;q,2002,4;^,2002,9,2;^,2003,0;s,2004,0;^,2005,0;B,2006,0*5;^,2006,5;^,2007,0;v1,2012,1,0,7;m2,2012.5,1,0,7;zN,2013,1,0,7;s,2020,7,2;^,2021,5,2;B,2021,6*2;s,2022,7,2+7;B,2023,4+2;B,2023,5+8;^,2026,0+5;s,2030,7,2+2;v2,2037,1,0,7;m1,2037.5,1,0,7;B,2042,6*4;q,2043,0;B,2043,6*4;B,2044,0+21;^,2044,1;B,2044,6*4;B,2045,7*3;B,2046,1+17;B,2046,7*3;B,2047,8+2;B,2047,9+4;^,2049,2;^,2049,8,2;B,2050,2+12;B,2051,3+9;^,2051,9,2+6;B,2053,4+2;^,2055,4+2;B,2057,9+8;^,2059,8,2;B,2060,8+5;^,2063,1;^,2063,7,2;^,2069,0+4;^,2069,9,2;^,2070,6,2+3;B,2070,7*3;B,2071,7;^,2071,8;^,2071,9,2;^,2072,7,2;B,2072,8*2;s,2073,0+2;^,2073,9,2;w,2074,1;s,2074,9,2;^,2075,0+2;^,2075,7,2;B,2075,8*2;^,2076,9,2;m4,2082,1,0,7;zM,2082.5,1,0,7;/,2087,9,3;/,2088,5,3;/,2088,6;/,2088,9,2;/,2089,5,2;/,2089,6,1;^,2089,9,2+8;^,2094,0;/,2096,0;/,2096,7,3;/,2096,8;/,2097,0,1;/,2097,7,2;/,2097,8,1;s,2097,9,2+3;^,2098,0+6;/,2100,9,3;/,2101,8,3;B,2101,9+2;/,2102,8,2;/,2103,9,2;^,2104,9,2+3;B,2111,0+5;B,2111,1;/s,2111,2,1;/,2111,8,3;B,2111,9+15;/,2112,1,1;/s,2112,6,3;B,2112,8+2;/,2113,1;/s,2113,6,2;B,2114,1+2;/s,2114,2;/,2114,8,2;/s,2115,2,1;/,2115,8,3;/s,2116,0,1;/s,2116,6,3;B,2116,8+10;/s,2117,4,3;B,2117,6+9;B,2117,7+9;B,2118,4+4;B,2118,5+8;/,2122,4,2;/,2124,4,3;/,2125,4,2;^,2130,9,2;s,2131,9,2;^,2132,9,2;s,2133,9,2;^,2134,9,2+5;/s,2139,0;s,2139,9,2;B,2140,0+3;B,2140,1+3;/s,2140,2;B,2141,2*2;/s,2142,2,1;^,2143,0+3;^,2143,9,2+3;^,2150,0;^,2150,9,2;s,2151,0;q,2151,9;^,2152,0+3;q,2152,1;/,2154,3,3;/,2154,4;s,2155,0;/,2155,3,2;/,2155,4,1;^,2156,0;q,2156,4;s,2157,0+2;/,2157,2,3;/,2157,3;/,2158,2,2;/,2158,3,1;^,2159,0+7;/,2160,1,3;/,2160,2;q,2160,3;/,2161,1,2;/,2161,2,1;q,2162,2;s,2162,9,2;/,2163,1,3;/,2163,2;/,2164,1,2;/,2164,2,1;q,2164,3;zN,2170,1,0,7;m0,2175,1,0,7"}];
  const DIFF = [null, ['Easy', '#4dff6a', '🙂'], ['Normal', '#3fb8ff', '😃'], ['Hard', '#ffd23f', '😠'], ['Harder', '#ff9d2e', '😡'], ['Insane', '#ff5fd2', '😈'], ['Demon', '#ff4040', '👿']];
  PD.BUILTIN = BUILTIN;
  const builtinLevel = L => ({ look: L.look, id: 'b2:' + L.name + (L.rev ? ':' + L.rev : ''), // (rev = a new version of the level, so its score starts again)
    name: L.name, diff: L.diff, song: L.song, bg: L.bg, ground: L.ground, speed: L.speed, mode: 'cube', objs: PD.unpack(L.data), builtin: true });

  /* =====================================================================
   * 5. SAVING (this computer), SHARE CODES, SETTINGS
   * ===================================================================== */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('pulsedash:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pulsedash:' + k, JSON.stringify(v)); } catch (e) { /* full or blocked */ } }
  };
  const DEFAULT_SET = { keys: { jump: ['Space', 'KeyW', 'ArrowUp'], checkpoint: ['KeyZ'], uncheck: ['KeyX'], restart: ['KeyR'], pause: ['Escape', 'KeyP'] }, mouse: true, holdBuffer: true, hitboxes: false, pct: true, autoCp: true, practiceMusic: true, music: 0.8, sfx: true, col1: '#ffd23f', col2: '#3fb8ff', face: 0, trail: true };
  function loadSettings() { const s = store.get('settings', {}); const out = Object.assign({}, DEFAULT_SET, s); out.keys = Object.assign({}, DEFAULT_SET.keys, s.keys || {}); return out; }
  const ACTIONS = { jump: 'Jump / click', checkpoint: 'Place checkpoint (practice)', uncheck: 'Remove checkpoint (practice)', restart: 'Restart', pause: 'Pause / back' };
  const keyName = c => ({ Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Enter: 'Enter', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Backspace: 'Backspace', Tab: 'Tab' })[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
  function shareCode(lv) {
    const j = JSON.stringify({ n: lv.name, s: lv.song, b: lv.bg, g: lv.ground, m: lv.mode, v: lv.speed, mi: lv.mini ? 1 : 0, f: lv.flip ? 1 : 0, a: lv.author || '', u: lv.music && lv.music.src !== 'file' ? cleanMusic(lv.music) || undefined : undefined, d: encode(lv.objs) });
    return 'PULSE1:' + btoa(unescape(encodeURIComponent(j)));
  }
  function readCode(code) {
    const m = /PULSE1:([A-Za-z0-9+/=]+)/.exec(String(code || '').replace(/\s+/g, '')); if (!m) return null;
    try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return { name: j.n || 'Shared level', song: j.s || 'chase', bg: j.b || '#2f6bff', ground: j.g || '#1d3fa8', mode: j.m || 'cube', speed: j.v === undefined ? 1 : j.v, mini: !!j.mi, flip: !!j.f, author: j.a || '', music: cleanMusic(j.u) || undefined, objs: decode(j.d) }; } catch (e) { return null; }
  }
  PD.shareCode = shareCode; PD.readCode = readCode;
  const progress = id => store.get('p:' + id, { best: 0, practice: 0, done: false, coins: [], attempts: 0, jumps: 0 });
  const saveProgress = (id, p) => store.set('p:' + id, p);
  const mine = () => store.get('mine', []);
  const saveMine = list => store.set('mine', list);

  /* =====================================================================
   * 6. DRAWING (one canvas for the game and the editor)
   * ===================================================================== */
  const SONGS = () => (Fizz.Audio && Fizz.Audio.songs ? Object.keys(Fizz.Audio.songs) : ['chase', 'happy']);
  const playSfx = (st, n, v) => { if (!st.set.sfx) return; try { Fizz.Audio.play(n, v === undefined ? 0.6 : v); } catch (e) { /* */ } };
  /* ---- your own music: a Newgrounds song, a link, a file from this computer, or a built-in song. With a start time, a delay, fades...
   * mu = { src: 'song' | 'ng' | 'url' | 'file', song, id, url, key, name, start, delay, vol, fin, fout, loop, credit } */
  const Files = {
    db: null,
    open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, no) => { const q = indexedDB.open('pulsedash-songs', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs'); q.onsuccess = () => ok(this.db = q.result); q.onerror = () => no(q.error); }); },
    async put(key, blob) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction('songs', 'readwrite'); t.objectStore('songs').put(blob, key); t.oncomplete = ok; t.onerror = () => no(t.error); }); },
    async get(key) { const d = await this.open(); return new Promise((ok, no) => { const q = d.transaction('songs').objectStore('songs').get(key); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
  };
  /** "1:23.5" or "83.5" -> seconds */
  const secs = v => { const m = /^\s*(?:(\d+):)?(\d*\.?\d+)\s*$/.exec(String(v === undefined ? '' : v)); return m ? (+m[1] || 0) * 60 + (+m[2]) : 0; };
  /** a Newgrounds number or link -> the song's number */
  const ngId = v => { const m = /audio\/(?:listen|download)\/(\d+)/.exec(v) || /ngfiles\.com\/\d+\/(\d+)_/.exec(v) || /^\s*#?(\d{1,9})\s*$/.exec(v); return m ? m[1] : ''; };
  function cleanMusic(m) {
    if (!m || typeof m !== 'object') return null; const n = (v, d, lo, hi) => clamp(isFinite(+v) && v !== '' && v !== null ? +v : d, lo, hi), o = { src: m.src, start: n(m.start, 0, 0, 36000), delay: n(m.delay, 0, 0, 600), vol: n(m.vol, 1, 0, 1), fin: n(m.fin, 0, 0, 60), fout: n(m.fout, 0, 0, 60), loop: m.loop !== false, credit: String(m.credit || '').slice(0, 90) };
    if (m.src === 'ng') { o.id = ngId(String(m.id || '')); if (!o.id) return null; } else if (m.src === 'url') { o.url = String(m.url || '').trim(); if (!/^https:\/\//i.test(o.url)) return null; } else if (m.src === 'file') { o.key = String(m.key || ''); o.name = String(m.name || 'song').slice(0, 90); if (!o.key) return null; } else { o.src = 'song'; o.song = String(m.song || 'chase'); }
    return o;
  }
  const musicOf = lv => cleanMusic(lv.music || store.get('music', {})[lv.id]);
  const tunes = new Map();
  /** -> an <audio> that is ready to play */
  function loadTune(mu) {
    const key = mu.src + ':' + (mu.id || mu.url || mu.key); if (tunes.has(key)) return tunes.get(key);
    const job = (async () => {
      let url = mu.src === 'ng' ? 'https://www.newgrounds.com/audio/download/' + mu.id : mu.url;
      if (mu.src === 'ng') { const b = await Files.get('ng' + mu.id).catch(() => null); if (b) url = URL.createObjectURL(b); }
      if (mu.src === 'file') { const b = await Files.get(mu.key); if (!b) throw new Error('That song file isn\'t on this computer. Pick it again in 🎵 Music.'); url = URL.createObjectURL(b); }
      const el = new Audio(); el.preload = 'auto';
      await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('The song took too long to load.')), 25000); el.addEventListener('loadedmetadata', () => { clearTimeout(t); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(t); no(new Error(mu.src === 'ng' ? 'Newgrounds blocked song ' + mu.id + '. Fix: 🎵 Music → "Add the downloaded song".' : 'That song couldn\'t be loaded.')); }, { once: true }); el.src = url; el.load(); });
      return el;
    })();
    tunes.set(key, job); job.catch(() => tunes.delete(key)); return job;
  }
  PD.loadTune = loadTune; PD.cleanMusic = cleanMusic; PD.ngId = ngId; PD.secs = secs;
  function stopTune(st) { const T = st.tune; st.tune = null; if (!T) return; if (T.el) try { T.el.pause(); } catch (e) { /* */ } if (T.on && !T.el) Fizz.Audio.stopMusic(); }
  /** how many seconds it takes to get to x */
  function timeTo(lvl, x) { const v = lvl.objs.filter(o => KINDS[o.k].speed !== undefined && o.x < x).sort((a, b) => a.x - b.x); let t = 0, at = 0, sp = SPEEDS[lvl.settings.speed === undefined ? 1 : lvl.settings.speed]; for (const o of v) { t += Math.max(0, o.x - at) / sp; at = Math.max(at, o.x); sp = SPEEDS[KINDS[o.k].speed]; } return t + Math.max(0, x - at) / sp; }
  PD.timeTo = timeTo;
  function startTune(st, mu, off, free) {
    stopTune(st); Fizz.Audio.stopMusic(); const T = st.tune = { mu, off: off || 0, free, clock: 0, on: false, el: null, end: timeTo(st.lvl, st.lvl.len) }; st.song = null;
    if (mu.src === 'song') return;
    T.wait = true; loadTune(mu).then(el => { if (st.tune === T) { T.el = el; T.wait = false; } }).catch(e => { if (st.tune !== T) return; stopTune(st); st.badTune = JSON.stringify(mu); toast(st, '🎵 ' + (e.message || 'No music') + ' Playing a built-in song.', 3.5); music(st, st.lv.song || 'chase'); });
  }
  /** keeps the song in step with the level (runs every frame) */
  function tickTune(st, dt) {
    const T = st.tune; st.seen = performance.now(); if (!T || T.wait) return;
    const mu = T.mu, live = st.screen === 'play' && st.run && !st.paused && (T.free || !st.dead); if (T.free && live) T.clock += dt; if (st.won) T.won = (T.won || 0) + dt;
    const t = T.free ? T.clock : st.run ? st.run.t + T.off : 0, pos = t - mu.delay + (T.won || 0), el = T.el;
    let v = st.set.music * mu.vol; if (mu.fin) v *= clamp(pos / mu.fin, 0, 1); if (mu.fout && !T.free) v *= clamp((T.end - t) / mu.fout, 0, 1); if (T.won) v *= clamp(1 - T.won / 2.5, 0, 1);
    if (!live || pos < 0 || v <= 0.001) { if (T.on) { T.on = false; if (el) el.pause(); else Fizz.Audio.stopMusic(); } return; }
    if (!el) { if (!T.on) { T.on = true; Fizz.Audio.playMusic(mu.song, v, mu.start + pos); } else if (Fizz.Audio.musicGain) Fizz.Audio.musicGain.gain.value = 0.35 * v; return; }
    const len = isFinite(el.duration) ? el.duration : 0; let want = mu.start + pos; if (len && want >= len) { if (!mu.loop) { if (T.on) { T.on = false; el.pause(); } return; } want %= len; }
    el.volume = clamp(v * 0.75, 0, 1);
    if (!T.on || el.paused) { T.on = true; el.currentTime = want; const pr = el.play(); if (pr) pr.catch(() => {}); T.sync = 0; }
    else if ((T.sync = (T.sync || 0) + dt) > 1) { T.sync = 0; if (Math.abs(el.currentTime - want) > 0.12) el.currentTime = want; }
  }
  /** the 🎵 window */
  function musicWindow(st, lv, save) {
    const now = musicOf(lv) || { src: 'song', song: lv.song || 'chase', start: 0, delay: 0, vol: 1, fin: 0, fout: 0, loop: true, credit: '' }, box = mk('div');
    const row = (label, ...el) => { const r = mk('div', 'pd-row'); r.append(mk('span', '', label), ...el); box.append(r); return r; }, text = (v, ph) => { const i = mk('input'); i.type = 'text'; i.value = v || ''; i.placeholder = ph || ''; i.style.width = '250px'; return i; };
    const src = mk('select'); for (const [v, t] of [['ng', '🟧 Newgrounds song'], ['file', '📁 A song file on this computer'], ['url', '🔗 A link to a song (https)'], ['song', '🎹 A built-in Fizz song']]) src.append(new Option(t, v)); src.value = now.src; row('Song from', src);
    const ng = text(now.id, 'Song number or link, like 803223'), rNg = row('Newgrounds song', ng), ngHelp = mk('div', 'pd-sub'); ngHelp.style.margin = '6px 0';
    const link = (t, f) => { const b = btn(t, () => { const u = f(); if (u) window.open(u, '_blank', 'noopener'); }); return b; }; const got = mk('input'); got.type = 'file'; got.accept = 'audio/*,.mp3,.ogg,.wav,.m4a'; got.style.display = 'none';
    const gb = btn('📥 Add the downloaded song', () => ngId(ng.value) ? got.click() : say('Type the song\'s number first.')), have = async () => { const id = ngId(ng.value), b = id && await Files.get('ng' + id).catch(() => null); if (ngId(ng.value) === id) gb.textContent = b ? '✅ Song is saved on this computer' : '📥 Add the downloaded song'; };
    got.addEventListener('change', async () => { const f = got.files[0], id = ngId(ng.value); got.value = ''; if (!f || !id) return; if (f.size > 40e6) return say('That file is too big (40 MB is the most).'); try { await Files.put('ng' + id, f); tunes.delete('ng:' + id); await have(); say('✅ Saved! Song ' + id + ' now plays from this computer.'); } catch (e) { say('Couldn\'t save that file: ' + (e.message || e)); } });
    ng.addEventListener('input', have); have(); ngHelp.append(gb, got, ' ', link('🔎 Find songs', () => 'https://www.newgrounds.com/audio'), ' ', link('🎧 Open this song\'s page', () => ngId(ng.value) ? 'https://www.newgrounds.com/audio/listen/' + ngId(ng.value) : (say('Type the song\'s number first.'), ''))); box.append(ngHelp);
    const url = text(now.url, 'https://…/song.mp3'), rUrl = row('Link', url);
    let file = now.src === 'file' ? { key: now.key, name: now.name } : null; const pickF = mk('input'); pickF.type = 'file'; pickF.accept = 'audio/*,.mp3,.ogg,.wav,.m4a'; pickF.style.display = 'none'; const fb = btn(file ? '🎵 ' + file.name : 'Pick a song…', () => pickF.click()), rFile = row('Song file', fb, pickF);
    pickF.addEventListener('change', async () => { const f = pickF.files[0]; if (!f) return; if (f.size > 40e6) return say('That file is too big (40 MB is the most).'); try { const key = 'f' + Date.now().toString(36); await Files.put(key, f); file = { key, name: f.name }; fb.textContent = '🎵 ' + f.name; say('Got it!'); } catch (e) { say('Couldn\'t save that file: ' + (e.message || e)); } });
    const song = mk('select'); for (const s of SONGS()) song.append(new Option(s, s)); song.value = now.song || lv.song || 'chase'; const rSong = row('Built-in song', song);
    const small = (v, ph) => { const i = text(String(v || 0), ph); i.style.width = '80px'; return i; }, start = small(now.start), delay = small(now.delay), fin = small(now.fin), fout = small(now.fout);
    row('⏩ Start the song at (like 45 or 1:23)', start); row('⏳ Wait before the music starts (seconds)', delay); row('Fade in (seconds)', fin); row('Fade out at the end (seconds)', fout);
    const vol = mk('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = now.vol; row('Volume', vol); const loop = mk('input'); loop.type = 'checkbox'; loop.checked = now.loop !== false; row('Loop if the song is too short', loop);
    const credit = text(now.credit, 'Song name by Artist'); row('Credit (shown when you play)', credit);
    const msg = mk('div', 'pd-sub'); msg.style.cssText = 'margin:8px 0;min-height:18px;color:#ffd23f'; const say = t => { msg.textContent = t; };
    const read = () => cleanMusic({ src: src.value, id: ng.value, url: url.value, key: file && file.key, name: file && file.name, song: song.value, start: secs(start.value), delay: secs(delay.value), fin: secs(fin.value), fout: secs(fout.value), vol: +vol.value, loop: loop.checked, credit: credit.value });
    const show = () => { for (const [r, k] of [[rNg, 'ng'], [ngHelp, 'ng'], [rUrl, 'url'], [rFile, 'file'], [rSong, 'song']]) r.style.display = src.value === k ? '' : 'none'; }; src.addEventListener('change', show); show();
    let test = null; const stop = () => { if (!test) return; clearTimeout(test.t); if (test.el) test.el.pause(); else Fizz.Audio.stopMusic(); test = null; pv.textContent = '▶ Listen'; };
    const pv = btn('▶ Listen', async () => { if (test) return stop(); const mu = read(); if (!mu) return say(src.value === 'ng' ? 'Type a Newgrounds song number, or paste its link.' : src.value === 'file' ? 'Pick a song file first.' : 'That link needs to start with https://'); const me = test = {}; pv.textContent = '⏹ Stop'; music(st, null); say('Loading…');
      try { if (mu.src === 'song') Fizz.Audio.playMusic(mu.song, st.set.music * mu.vol, mu.start); else { const el = await loadTune(mu); if (test !== me) return; me.el = el; if (isFinite(el.duration) && mu.start >= el.duration) { stop(); return say('The song is only ' + Math.floor(el.duration) + ' seconds long, so the start time is too late.'); } el.volume = clamp(st.set.music * mu.vol * 0.75, 0, 1); el.currentTime = mu.start; await el.play(); } if (test !== me) return; say(me.el && isFinite(me.el.duration) ? '✅ It works! The song is ' + Math.floor(me.el.duration / 60) + ':' + String(Math.floor(me.el.duration % 60)).padStart(2, '0') + ' long.' : '✅ Playing!'); me.t = setTimeout(stop, 15000); }
      catch (e) { if (test === me) stop(); say('😕 ' + (e.message || e) + (mu.src === 'ng' ? ' Press "Open this song\'s page", download it there, then press "Add the downloaded song". (No Download button? Then the artist doesn\'t allow it.)' : '')); } });
    const pr = mk('div', 'pd-center'); pr.append(pv); box.append(pr, msg);
    const bs = [['Cancel', cl => { stop(); cl(); }]]; if (!lv.objs || lv.builtin || lv.featured) bs.push(['↺ Normal music', cl => { stop(); save(null); cl(); }]); bs.push(['💾 Save', cl => { const mu = read(); if (!mu) return say(src.value === 'ng' ? 'Type a Newgrounds song number, or paste its link.' : src.value === 'file' ? 'Pick a song file first.' : 'That link needs to start with https://'); stop(); save(mu); cl(); }, 'go']);
    modal(st, '🎵 Music: ' + lv.name, box, bs);
  }
  /** changes the music of a ready-made level (only on this computer) */
  const setMusic = (id, mu) => { const all = store.get('music', {}); if (mu) all[id] = mu; else delete all[id]; store.set('music', all); };
  const music = (st, name) => { stopTune(st); try { if (!name) { Fizz.Audio.stopMusic(); st.song = null; return; } Fizz.Audio.stopMusic(); if (st.set.music > 0) Fizz.Audio.playMusic(name, st.set.music); st.song = name; } catch (e) { /* */ } };
  function shade(hex, k) { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  /** view: { x0, y0 (bottom left in blocks), px (pixels per block), w, h (pixels), mirror } */
  const sx = (v, x) => { const X = (x - v.x0) * v.px; return v.mirror ? v.w - X : X; };
  const sy = (v, y) => v.h - (y - v.y0) * v.px;
  /** levels can change colour on the way. look = [[x, sky, ground, lines], ...], blended over a few blocks */
  function lookAt(look, x) {
    let i = 0; while (i + 1 < look.length && look[i + 1][0] <= x) i++; const a = look[i], b = look[Math.max(0, i - 1)], k = clamp((x - a[0]) / 8, 0, 1);
    const mix = (p, q) => '#' + [1, 3, 5].map(n => Math.round(lerp(parseInt(p.slice(n, n + 2), 16), parseInt(q.slice(n, n + 2), 16), k)).toString(16).padStart(2, '0')).join('');
    return [1, 2, 3].map(n => mix(b[n], a[n]));
  }
  function drawWorld(g, v, lvl, opts) {
    const set = lvl.settings, lk = !opts.editor && set.look ? lookAt(set.look, v.x0 + 5) : null, bg = lk ? lk[0] : set.bg || '#2f6bff', ground = lk ? lk[1] : set.ground || shade(bg, -0.4), t = opts.time || 0; v.line = lk ? lk[2] : null;
    // sky
    const gr = g.createLinearGradient(0, 0, 0, v.h); gr.addColorStop(0, shade(bg, 0.15)); gr.addColorStop(1, shade(bg, -0.35)); g.fillStyle = gr; g.fillRect(0, 0, v.w, v.h);
    // soft squares in the back (slow scroll)
    g.save(); g.globalAlpha = 0.08; g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, v.px * 0.12);
    const pxs = v.px * 4, off = ((v.x0 * v.px * 0.25) % pxs + pxs) % pxs;
    for (let i = -1; i < v.w / pxs + 2; i++) for (let j = 0; j < v.h / pxs + 1; j++) if ((i * 7 + j * 3 + Math.floor((v.x0 * 0.25 * v.px + i * pxs) / pxs)) % 3 === 0) g.strokeRect(i * pxs - off + pxs * 0.2, j * pxs + pxs * 0.2, pxs * 0.6, pxs * 0.6);
    g.restore();
    if (opts.grid) {
      g.strokeStyle = '#ffffff16'; g.lineWidth = 1; g.beginPath();
      for (let x = Math.floor(v.x0); x < v.x0 + v.w / v.px + 1; x++) { const X = sx(v, x); g.moveTo(X, 0); g.lineTo(X, v.h); }
      for (let y = Math.floor(v.y0); y < v.y0 + v.h / v.px + 1; y++) { const Y = sy(v, y); g.moveTo(0, Y); g.lineTo(v.w, Y); }
      g.stroke();
      g.strokeStyle = '#ffffff44'; g.beginPath(); const X0 = sx(v, 0); g.moveTo(X0, 0); g.lineTo(X0, v.h); g.stroke();
    }
    // the floor, and the floor / ceiling of flying parts
    const floorY = sy(v, 0);
    g.fillStyle = ground; g.fillRect(0, floorY, v.w, v.h - floorY + 2);
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.85; g.fillRect(0, floorY - 1, v.w, Math.max(2, v.px * 0.06)); g.globalAlpha = 1;
    for (const c of opts.bands || []) {
      if (c.ceil !== null) { const Y = sy(v, c.ceil); g.fillStyle = ground; g.globalAlpha = 0.92; g.fillRect(0, 0, v.w, Y); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, Y - 1, v.w, Math.max(2, v.px * 0.06)); }
      if (c.floor > 0) { const Y = sy(v, c.floor); g.fillStyle = ground; g.globalAlpha = 0.92; g.fillRect(0, Y, v.w, v.h - Y); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, Y - 1, v.w, Math.max(2, v.px * 0.06)); }
    }
    // the finish line
    if (!opts.editor) { const X = sx(v, lvl.len); if (X > -v.px && X < v.w + v.px) { g.fillStyle = '#ffffff'; for (let j = 0; j * v.px * 0.5 < v.h; j++) { g.globalAlpha = j % 2 ? 0.9 : 0.25; g.fillRect(X, j * v.px * 0.5, v.px * 0.5, v.px * 0.5); } g.globalAlpha = 1; } }
    // the level
    const x0 = v.x0 - 2, x1 = v.x0 + v.w / v.px + 2, list = opts.editor ? opts.objs : lvl.near(x0, x1);
    const used = opts.used, got = opts.coinsGot;
    for (const o of list) {
      if (o.x < x0 - 2 || o.x > x1) continue;
      if ((o.k === 'sp' || o.k === 'D') && !opts.editor) continue;
      drawObj(g, v, o, t, { used: used && used.has(o.id), collected: o.k === 'c' && got && got.has(o.coin), editor: opts.editor, sel: opts.sel && opts.sel.has(o) });
    }
  }
  function drawObj(g, v, o, t, f) {
    const ink1 = v.line || '#ffffff', ink2 = ink1 + '40', kd = KINDS[o.k] || {}, X = sx(v, o.x + 0.5), Y = sy(v, o.y + 0.5), s = v.px;
    g.save(); g.translate(X, Y); if (v.mirror) g.scale(-1, 1);
    if (o.g && o.k !== 'od' && o.k !== 'oD' && o.k !== 'sp') { const [mx, my] = pivot(o), ax = (mx - o.x - 0.5) * s, ay = -(my - o.y - 0.5) * s; g.translate(ax, ay); g.rotate(o.g * Math.PI / 180); g.translate(-ax, -ay); }
    const turn = (o.r || 0) * Math.PI / 2;
    const lw = Math.max(1.5, s * 0.07);
    if (o.k === 'B' || o.k === 'H') {
      g.rotate(turn);
      const hh = o.k === 'H' ? 0.5 : 1, top = o.k === 'H' ? 0 : -0.5;
      g.fillStyle = '#0b0b1ccc'; g.fillRect(-s / 2, top * s, s, hh * s);
      g.strokeStyle = ink1; g.lineWidth = lw; g.strokeRect(-s / 2 + lw / 2, top * s + lw / 2, s - lw, hh * s - lw);
      if (o.k === 'B') { g.strokeStyle = ink2; g.lineWidth = lw * 0.7; g.strokeRect(-s * 0.22, -s * 0.22, s * 0.44, s * 0.44); }
    } else if (kd.slope) {
      const [w, h] = kd.slope, x0 = -s / 2, x1 = x0 + w * s, y0 = s / 2, y1 = y0 - h * s, pts = [[[x0, y0], [x1, y0], [x1, y1]], [[x0, y1], [x0, y0], [x1, y0]], [[x0, y0], [x0, y1], [x1, y1]], [[x0, y1], [x1, y1], [x1, y0]]][o.r & 3], line = rises(o) ? [x0, y0, x1, y1] : [x0, y1, x1, y0];
      g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = '#0b0b1ccc'; g.fill(); g.strokeStyle = ink2; g.lineWidth = lw * 0.7; g.stroke();
      g.strokeStyle = ink1; g.lineWidth = lw * 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(line[0], line[1]); g.lineTo(line[2], line[3]); g.stroke();
    } else if (o.k === '^' || o.k === 's') {
      g.rotate(turn); const h = o.k === 's' ? 0.45 : 1, w = o.k === 's' ? 0.7 : 0.9;
      g.beginPath(); g.moveTo(-s * w / 2, s / 2); g.lineTo(0, s / 2 - s * h); g.lineTo(s * w / 2, s / 2); g.closePath();
      g.fillStyle = '#0b0b1c'; g.fill(); g.strokeStyle = ink1; g.lineWidth = lw; g.stroke();
    } else if (o.k === 'w' || o.k === 'q') {
      const R = (o.k === 'w' ? 0.95 : 0.45) * s; g.rotate(t * 6);
      g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? R : R * 0.82; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath();
      g.fillStyle = '#0b0b1c'; g.fill(); g.strokeStyle = ink1; g.lineWidth = lw; g.stroke();
      g.beginPath(); g.arc(0, 0, R * 0.3, 0, Math.PI * 2); g.stroke();
    } else if (kd.orb) {
      const pulse = 1 + Math.sin(t * 6 + o.x) * 0.06, R = s * 0.38 * pulse;
      g.globalAlpha = f.used ? 0.35 : 1;
      g.fillStyle = kd.col + '55'; g.beginPath(); g.arc(0, 0, R * 1.35, 0, Math.PI * 2); g.fill();
      g.fillStyle = kd.col; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = o.k === 'ok' ? '#ff4040' : '#ffffff'; g.lineWidth = lw; g.stroke();
      if (o.k === 'od' || o.k === 'oD') { g.rotate(-dashDeg(o) * Math.PI / 180); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(R * 0.7, 0); g.lineTo(-R * 0.3, -R * 0.45); g.lineTo(-R * 0.3, R * 0.45); g.fill(); }
      if (o.k === 'ob' || o.k === 'og' || o.k === 'oD') { g.fillStyle = '#ffffffcc'; g.fillRect(-R * 0.12, -R * 0.55, R * 0.24, R * 1.1); }
      if (o.k === 'ot') { g.fillStyle = '#0b0b1c'; g.font = `900 ${s * 0.4}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((o.a || 0) >= 0 ? '↑' : '↓', 0, 0); }
    } else if (kd.pad) {
      g.rotate(turn); g.globalAlpha = f.used ? 0.5 : 1;
      g.fillStyle = kd.col; g.beginPath(); g.ellipse(0, s * 0.5, s * 0.44, s * 0.28, 0, Math.PI, 0); g.fill();
      g.fillStyle = kd.col + '44'; g.beginPath(); g.ellipse(0, s * 0.3, s * 0.3, s * 0.4 + Math.sin(t * 8) * s * 0.05, 0, Math.PI, 0); g.fill();
    } else if (kd.portal) {
      const tall = 3 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0)), midY = (tall / 2 - 1.5) * s;
      g.translate(0, -midY);
      g.globalAlpha = f.used ? 0.55 : 1;
      g.strokeStyle = kd.col; g.lineWidth = s * 0.16; g.beginPath(); g.ellipse(0, 0, s * 0.42, s * tall / 2 - s * 0.1, 0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#ffffffaa'; g.lineWidth = s * 0.05; g.stroke();
      g.fillStyle = kd.col + '30'; g.fill();
      let label = '';
      if (kd.mode) label = { cube: '■', rocket: '➤', ball: '●', saucer: '◓', wave: '⋀', robot: '▣', spider: '✳', swing: '⇅' }[kd.mode];
      else if (kd.speed !== undefined) label = ['<', '>', '>>', '>>>', '>>>>'][kd.speed];
      else label = { gN: '↓', gF: '↑', gT: '⇵', zN: '◻', zM: '▫', xR: '⇄', xN: '→', dO: '⧉', dF: '▢', tp: '⇪' }[o.k] || '';
      g.fillStyle = '#ffffff'; g.font = `900 ${s * 0.55}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 0);
    } else if (o.k === 'c') {
      g.globalAlpha = f.collected ? 0.35 : 1; const b = Math.sin(t * 3 + o.x) * s * 0.06;
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, b, s * 0.4, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#a8740a'; g.lineWidth = lw; g.stroke();
      g.fillStyle = '#fff6c0'; g.font = `900 ${s * 0.45}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 0, b + 1);
    } else if (o.k === 'D') {
      g.fillStyle = '#5ff7d226'; g.fillRect(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92); g.strokeStyle = '#5ff7d2'; g.lineWidth = lw; g.setLineDash([s * 0.12, s * 0.08]); g.strokeRect(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92); g.setLineDash([]);
      g.fillStyle = '#5ff7d2'; g.strokeStyle = '#08302a'; g.lineWidth = lw * 1.4; g.font = `900 ${s * 0.55}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('D', 0, 1); g.fillText('D', 0, 1);
    } else if (o.k === 'sp') {
      g.strokeStyle = '#4dff6a'; g.lineWidth = lw * 1.5; g.setLineDash([s * 0.15, s * 0.1]); g.strokeRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9); g.setLineDash([]);
      g.fillStyle = '#4dff6a'; g.font = `900 ${s * 0.3}px Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('START', 0, 0);
    }
    if (f.sel) { g.restore(); g.save(); g.strokeStyle = '#4dff6a'; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(X - s / 2 - 2, Y - s / 2 - 2 - (kd.portal ? (Math.max(0, o.a || 0) / 2) * s : 0), s + 4, s + 4 + (kd.portal ? (2 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0))) * s : 0) - (kd.portal ? 0 : 0)); }
    g.restore();
  }
  /** the spider's zip: a bright streak that thins out, with fading copies of you along the way */
  function drawZips(g, v, st, run, dt) {
    const seen = st.zipSeen || (st.zipSeen = []), list = st.zips || (st.zips = []);
    run.ps.forEach((p, i) => { if (p.zip && p.zip !== seen[i]) { seen[i] = p.zip; if (st.set.trail && !st.dead && Math.abs(p.x - p.zip.x) < 3) list.push(Object.assign({ life: 1 }, p.zip)); } });
    for (const z of list) {
      const k = z.life, X = sx(v, z.x), A = sy(v, z.a), B = sy(v, z.b), n = Math.max(2, Math.round(Math.abs(z.b - z.a) / 1.1)), w = z.s * v.px;
      g.save(); g.lineCap = 'round';
      for (const [c, q, a] of [[st.set.col2, 0.75, 0.35], [st.set.col1, 0.4, 0.6], ['#ffffff', 0.16, 0.95]]) { g.strokeStyle = c; g.globalAlpha = a * k; g.lineWidth = Math.max(1, w * q * k); g.beginPath(); g.moveTo(X, A + (B - A) * (1 - k) * 0.6); g.lineTo(X, B); g.stroke(); }
      g.restore();
      for (let i = 0; i < n; i++) { const f = i / n, a = (0.15 + f * 0.5) * k; if (a < 0.03) continue; drawPlayer(g, v, { x: z.x - z.s / 2, y: z.a + (z.b - z.a) * f - z.s / 2, mode: 'spider', mini: z.mini, flip: f < 0.5 ? z.flip : !z.flip, rot: 0, grounded: false, vy: 0 }, st.set, st.time, a); }
      z.life -= dt / 0.35;
    }
    st.zips = list.filter(z => z.life > 0);
  }
  function drawPlayer(g, v, p, set, t, ghost) {
    const sz = size(p), s = (p.mode === 'wave' ? (p.mini ? 0.6 : 1) : sz) * v.px, X = sx(v, p.x + sz / 2), Y = sy(v, p.y + sz / 2), c1 = set.col1, c2 = set.col2;
    g.save(); g.translate(X, Y); if (v.mirror) g.scale(-1, 1); if (p.flip) g.scale(1, -1);
    if (ghost) g.globalAlpha = ghost === true ? 0.4 : ghost;
    const lw = Math.max(1.5, s * 0.08), ink = '#0b0b1c';
    const face = (k) => { // the little cube everyone has
      g.fillStyle = c1; g.fillRect(-k / 2, -k / 2, k, k); g.strokeStyle = ink; g.lineWidth = lw; g.strokeRect(-k / 2, -k / 2, k, k);
      g.fillStyle = c2; g.fillRect(-k * 0.28, -k * 0.28, k * 0.56, k * 0.56); g.strokeRect(-k * 0.28, -k * 0.28, k * 0.56, k * 0.56);
      g.fillStyle = ink;
      if (set.face === 1) { g.beginPath(); g.arc(-k * 0.12, -k * 0.05, k * 0.07, 0, Math.PI * 2); g.arc(k * 0.12, -k * 0.05, k * 0.07, 0, Math.PI * 2); g.fill(); }
      else if (set.face === 2) { g.fillRect(-k * 0.2, -k * 0.1, k * 0.4, k * 0.08); }
      else { g.fillRect(-k * 0.18, -k * 0.14, k * 0.1, k * 0.14); g.fillRect(k * 0.08, -k * 0.14, k * 0.1, k * 0.14); g.fillRect(-k * 0.14, k * 0.08, k * 0.28, k * 0.06); }
    };
    const m = p.mode;
    if (m === 'cube') { g.rotate((p.flip ? p.rot : -p.rot) - (p.grounded && p.tilt ? (p.flip ? -p.tilt : p.tilt) : 0)); face(s); }
    else if (m === 'rocket') {
      g.rotate(-(p.flip ? -p.rot : p.rot));
      g.fillStyle = c2; g.strokeStyle = ink; g.lineWidth = lw;
      g.beginPath(); g.moveTo(-s * 0.6, s * 0.1); g.lineTo(s * 0.6, s * 0.1); g.lineTo(s * 0.35, s * 0.42); g.lineTo(-s * 0.5, s * 0.42); g.closePath(); g.fill(); g.stroke();
      g.save(); g.translate(-s * 0.05, -s * 0.12); face(s * 0.5); g.restore();
      g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(-s * 0.6, s * 0.18); g.lineTo(-s * (0.85 + Math.random() * 0.2), s * 0.26); g.lineTo(-s * 0.6, s * 0.34); g.fill();
    } else if (m === 'ball') {
      g.rotate(-p.rot); g.fillStyle = c1; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, s * 0.48, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = c2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 0.4, i * Math.PI / 2, i * Math.PI / 2 + Math.PI / 4); g.closePath(); g.fill(); }
      g.beginPath(); g.arc(0, 0, s * 0.15, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
    } else if (m === 'saucer') {
      g.save(); g.translate(0, -s * 0.18); face(s * 0.45); g.restore();
      g.fillStyle = c2; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.ellipse(0, s * 0.15, s * 0.55, s * 0.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(0, s * 0.2, s * 0.3, s * 0.06, 0, 0, Math.PI * 2); g.fill();
    } else if (m === 'wave') {
      g.rotate(-(p.flip ? -p.rot : p.rot)); const k = s * 0.5, dart = (n, tail, h) => { g.beginPath(); g.moveTo(n * k, 0); g.lineTo(-tail * k, -h * k); g.lineTo(-tail * k * 0.72, 0); g.lineTo(-tail * k, h * k); g.closePath(); g.fill(); };
      g.lineJoin = 'round'; g.fillStyle = c1; g.strokeStyle = ink; g.lineWidth = lw * 0.9; dart(0.72, 0.5, 0.52); g.stroke();
      g.fillStyle = c2; dart(0.34, 0.26, 0.25);
    } else if (m === 'robot') {
      const walk = p.grounded ? Math.sin(t * 22) * 0.12 : 0.15;
      g.fillStyle = c2; g.strokeStyle = ink; g.lineWidth = lw;
      g.fillRect(-s * 0.3 + walk * s, s * 0.15, s * 0.16, s * 0.35); g.strokeRect(-s * 0.3 + walk * s, s * 0.15, s * 0.16, s * 0.35);
      g.fillRect(s * 0.12 - walk * s, s * 0.15, s * 0.16, s * 0.35); g.strokeRect(s * 0.12 - walk * s, s * 0.15, s * 0.16, s * 0.35);
      g.save(); g.translate(0, -s * 0.12); face(s * 0.62); g.restore();
    } else if (m === 'spider') {
      g.strokeStyle = c2; g.lineWidth = lw * 1.6; const k = p.grounded ? Math.sin(t * 25) * 0.1 : 0;
      for (const dx of [-0.42, -0.15, 0.15, 0.42]) { g.beginPath(); g.moveTo(dx * s * 0.6, s * 0.1); g.lineTo((dx + (dx < 0 ? -0.12 : 0.12)) * s + k * s, s * 0.3); g.lineTo((dx + (dx < 0 ? -0.08 : 0.08)) * s, s * 0.5); g.stroke(); }
      g.save(); g.translate(0, -s * 0.05); face(s * 0.6); g.restore();
    } else if (m === 'swing') {
      g.fillStyle = c2; g.strokeStyle = ink; g.lineWidth = lw;
      g.beginPath(); g.moveTo(-s * 0.4, -s * 0.15); g.lineTo(-s * 0.55, -s * 0.5); g.lineTo(s * 0.1, -s * 0.3); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.4, s * 0.15); g.lineTo(-s * 0.55, s * 0.5); g.lineTo(s * 0.1, s * 0.3); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(0, 0, s * 0.42, 0, Math.PI * 2); g.fillStyle = c1; g.fill(); g.stroke();
      g.save(); face(s * 0.42); g.restore();
    }
    g.restore();
  }
  function drawLevelHitboxes(g, v, lvl) {
    g.save(); g.lineWidth = 1.5;
    for (const o of lvl.near(v.x0 - 2, v.x0 + v.w / v.px + 2)) {
      const kd = KINDS[o.k];
      g.strokeStyle = kd.hazard ? '#ff4040' : kd.solid ? '#3fb8ff' : kd.orb || kd.pad ? '#4dff6a' : kd.portal ? '#ffd23f' : '#ffffff';
      if (kd.slope) { const b = o.box, up = under(o), ri = rises(o), P = [[b[0], ri ? b[1] : b[3]], [b[2], ri ? b[3] : b[1]], [ri === up ? b[2] : b[0], up ? b[1] : b[3]]]; g.strokeStyle = '#3fb8ff'; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(sx(v, q[0]), sy(v, q[1])) : g.moveTo(sx(v, q[0]), sy(v, q[1]))); g.closePath(); g.stroke(); }
      else if (o.box) { const a = sx(v, o.box[0]), b = sx(v, o.box[2]); g.strokeRect(Math.min(a, b), sy(v, o.box[3]), Math.abs(b - a), (o.box[3] - o.box[1]) * v.px); }
      else if (o.rad) { g.beginPath(); g.arc(sx(v, o.cx), sy(v, o.cy), o.rad * v.px, 0, Math.PI * 2); g.stroke(); }
      else if (kd.orb) { g.beginPath(); g.arc(sx(v, o.cx), sy(v, o.cy), 0.55 * v.px, 0, Math.PI * 2); g.stroke(); }
    }
    g.restore();
  }
  function drawHitbox(g, v, p) {
    const s = size(p);
    g.save(); g.strokeStyle = '#ff4040'; g.lineWidth = 1.5;
    const a = sx(v, p.x), b = sx(v, p.x + s); g.strokeRect(Math.min(a, b), sy(v, p.y + s), Math.abs(b - a), s * v.px);
    g.strokeStyle = '#ff9d9d'; g.setLineDash([3, 3]); const ha = sx(v, p.x + s * 0.12), hb = sx(v, p.x + s * 0.88); g.strokeRect(Math.min(ha, hb), sy(v, p.y + s * 0.88), Math.abs(hb - ha), s * 0.76 * v.px); g.setLineDash([]);
    g.strokeStyle = '#3fb8ff'; const m = s * 0.3, ia = sx(v, p.x + s / 2 - m / 2), ib = sx(v, p.x + s / 2 + m / 2); g.strokeRect(Math.min(ia, ib), sy(v, p.y + s / 2 + m / 2), Math.abs(ib - ia), m * v.px);
    g.restore();
  }

  /* =====================================================================
   * 7. THE GAME PART: menus, playing, practice, settings, editor
   * ===================================================================== */
  const CSS = `
.pd-root{position:absolute;inset:0;z-index:40;pointer-events:auto;overflow:hidden;font-family:Nunito,system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;background:#14141f}
.pd-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pd-layer{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:auto}
.pd-title{font:400 clamp(34px,7vw,78px) "Lilita One",Nunito,sans-serif;letter-spacing:1px;margin:6vh 0 2vh;text-shadow:0 5px 0 #0008,0 0 30px #ffd23f66;color:#ffd23f;text-align:center}
.pd-sub{opacity:.75;font-weight:700;margin-bottom:3vh;text-align:center;padding:0 12px}
.pd-btns{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;padding:0 12px}
.pd-big{width:150px;height:150px;border-radius:28px;border:4px solid #0008;font:900 20px Nunito,sans-serif;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;box-shadow:0 7px 0 #0006;transition:transform .1s}
.pd-big:hover{transform:translateY(-3px) scale(1.03)}.pd-big:active{transform:translateY(3px)}.pd-big span{font-size:52px;line-height:1}
.pd-btn{background:#ffffff1c;border:2px solid #ffffff30;color:#fff;border-radius:12px;padding:8px 14px;font:800 14px Nunito,sans-serif;cursor:pointer}
.pd-btn:hover{background:#ffffff30}.pd-btn.go{background:#3fbf5f;border-color:#3fbf5f}.pd-btn.warn{background:#d6404f;border-color:#d6404f}.pd-btn.on{background:#ff6fb5;border-color:#ff6fb5}
.pd-bar{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:10px 12px;z-index:3;flex-wrap:wrap}
.pd-list{width:min(760px,94vw);display:flex;flex-direction:column;gap:10px;margin:76px 0 30px}
.pd-card{display:grid;grid-template-columns:64px 1fr auto;gap:14px;align-items:center;background:#0006;border:2px solid #ffffff22;border-radius:18px;padding:12px 14px}
.pd-card .face{width:60px;height:60px;border-radius:14px;display:grid;place-items:center;font-size:34px;border:3px solid #0006}
.pd-card h3{margin:0;font:400 24px "Lilita One",Nunito,sans-serif}.pd-card .meta{font-weight:700;opacity:.8;font-size:13px;margin-top:2px}
.pd-card .pbar{height:10px;background:#0007;border-radius:6px;overflow:hidden;margin-top:6px;width:100%}.pd-card .pbar i{display:block;height:100%;background:#4dff6a}
.pd-card .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.pd-hud{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:min(420px,60vw);z-index:2;pointer-events:none;text-align:center;font-weight:900;text-shadow:0 2px 0 #0008}
.pd-hud .pbar{height:12px;border-radius:7px;background:#0006;border:2px solid #ffffff66;overflow:hidden}.pd-hud .pbar i{display:block;height:100%;background:#4dff6a;width:0}
.pd-pause{position:absolute;right:10px;top:8px;z-index:3;width:42px;height:42px;border-radius:12px;font-size:18px}
.pd-modal{position:absolute;inset:0;background:#000a;display:grid;place-items:center;z-index:10}
.pd-box{background:#24183a;border:3px solid #ffffff2a;border-radius:22px;padding:20px 22px;width:min(520px,92vw);max-height:88vh;overflow:auto;box-shadow:0 12px 40px #0009}
.pd-box h2{margin:0 0 10px;font:400 30px "Lilita One",Nunito,sans-serif;text-align:center}
.pd-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #ffffff14;font-weight:700}
.pd-row .keys{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.pd-key{background:#fff;color:#111;border-radius:7px;padding:3px 8px;font:800 12px Nunito,sans-serif;cursor:pointer}.pd-key:hover{background:#ffb0b0}
.pd-box input[type=text],.pd-box textarea,.pd-box select{background:#0006;border:2px solid #ffffff2a;color:#fff;border-radius:9px;padding:6px 8px;font:700 13px Nunito,sans-serif}
.pd-box textarea{width:100%;box-sizing:border-box;height:90px;font-family:"JetBrains Mono",monospace;font-size:11px}
.pd-center{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.pd-stars{font-size:30px;text-align:center;margin:6px 0}
.pd-toast{position:absolute;left:50%;top:64px;transform:translateX(-50%);background:#000c;padding:8px 14px;border-radius:12px;font-weight:800;z-index:12;pointer-events:none;transition:opacity .3s}
.pd-ed-top{position:absolute;left:0;right:0;top:0;display:flex;gap:6px;align-items:center;padding:7px;background:#000a;z-index:3;flex-wrap:wrap}
.pd-ed-bot{position:absolute;left:0;right:0;bottom:0;background:#000c;z-index:3;padding:6px 8px 8px}
.pd-tabs{display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap;align-items:center}
.pd-tabs .pd-btn{padding:4px 10px;font-size:12px}
.pd-pal{display:flex;gap:5px;overflow-x:auto;padding-bottom:3px}
.pd-pal canvas{position:static;width:46px;height:46px;flex:0 0 auto;border-radius:9px;background:#ffffff12;border:2px solid transparent;cursor:pointer}
.pd-pal canvas.on{border-color:#4dff6a;background:#4dff6a2a}
.pd-props{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:700;font-size:12px;margin-top:5px;min-height:28px}
.pd-props select,.pd-props input{background:#0006;border:1px solid #ffffff33;color:#fff;border-radius:7px;padding:3px 5px;font:700 12px Nunito}
.pd-tip{position:absolute;left:8px;z-index:3;font-weight:700;font-size:12px;opacity:.75;pointer-events:none}`;
  let cssDone = false;
  function css() { if (cssDone || typeof document === 'undefined') return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (label, fn, cls) => { const b = mk('button', 'pd-btn' + (cls ? ' ' + cls : ''), label); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; };

  K.def('PulseDash', {
    label: 'Pulse Dash (rhythm dash game)', cat: '2D Games', icon: '⚡', color: '#ffd23f',
    desc: 'A whole rhythm-dash game: 8 ways to move (Cube, Rocket, Ball, Saucer, Wave, Robot, Spider, Swing), every orb, pad and portal, practice mode, 20 ready-made levels, a level editor with share codes, and changeable keys.',
    defaults: { title: 'PULSE DASH', subtitle: 'Tap to the beat. Don\'t touch the spikes.', editor: true, extra: '', startLevel: '' },
    fields: [{ k: 'title', label: 'Game title', type: 'text' }, { k: 'subtitle', label: 'Subtitle', type: 'text' },
      { k: 'editor', label: 'Level editor', type: 'bool', text: 'Let players make their own levels' },
      { k: 'extra', label: 'Your levels (paste share codes, one per line)', type: 'textarea' },
      { k: 'startLevel', label: 'Start straight in this level (name, or leave empty for the menu)', type: 'text' }],
    init(rt, o, c, st) { if (typeof document === 'undefined') return; css(); setup(rt, c, st); },
    update(rt, o, c, st, dt) { if (st.root) tick(rt, c, st, Math.min(0.1, dt)); },
    dispose(rt, o, c, st) { teardown(rt, st); }
  });

  // Pulse Dash has its own pause menu. Fizz's one uses the same keys, and both at once left the game stuck: so Fizz's one opens ours instead.
  const K3 = Fizz.Kit3, enginePause = K3 && K3.pause, playing = rt => rt && rt.pulse && rt.pulse.root && rt.pulse.root.isConnected ? rt.pulse : null;
  if (enginePause) K3.pause = function (rt, on) { const st = playing(rt); if (!st) return enginePause.apply(this, arguments); if (rt.k3 && rt.k3.pauseEl) return enginePause.call(this, rt, false); if (on && st.screen === 'play' && !st.paused) togglePause(rt, st); else if (!on) rt.paused = false; };
  if (K.hooks && K.hooks.key) K.hooks.key.unshift((rt, key) => !!playing(rt) && (key === 'escape' || key === 'p'));
  function setup(rt, c, st) {
    rt.pulse = st;
    st.set = loadSettings(); st.c = c;
    const root = st.root = mk('div', 'pd-root'); (rt.overlay || rt.container).appendChild(root);
    st.cv = mk('canvas'); root.appendChild(st.cv); st.g = st.cv.getContext('2d');
    st.layer = mk('div', 'pd-layer'); root.appendChild(st.layer);
    st.keys = new Set(); st.ptr = false; st.pressed = false; st.off = []; st.time = 0;
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); st.off.push(() => t.removeEventListener(ev, fn, opt)); };
    const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'); };
    on(window, 'keydown', e => {
      if (!st.root || typing(e)) return;
      if (e.ctrlKey || e.metaKey) { if (st.screen === 'editor') edKey(rt, st, e); return; } // Ctrl+R and friends belong to the browser
      if (st.bind) { e.preventDefault(); e.stopPropagation(); st.bind(e.code); return; }
      const act = actionOf(st, e.code);
      if (st.screen === 'play' || st.screen === 'editor') { if (act || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); }
      if (e.repeat) { if (st.screen === 'editor') edKey(rt, st, e); return; }
      st.keys.add(e.code);
      if (st.screen === 'play') {
        if (st.rec && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); st.rec.finish(); return; }
        if (st.test && st.test.sw && !st.paused && !act && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { st.test.sw(e.code === 'ArrowLeft' ? -1 : 1); return; }
        if (act === 'jump') st.pressed = true;
        else if (act === 'pause') togglePause(rt, st);
        else if (act === 'restart') { if (!st.paused) restartAttempt(rt, st, true); }
        else if (act === 'checkpoint' && st.practice && !st.paused) placeCp(st);
        else if (act === 'uncheck' && st.practice && !st.paused) { st.cps.pop(); toast(st, 'Checkpoint removed'); }
      } else if (st.screen === 'editor') edKey(rt, st, e);
      else if (act === 'pause' && st.back) st.back();
    }, true);
    on(window, 'keyup', e => st.keys.delete(e.code), true);
    on(window, 'blur', () => { st.keys.clear(); st.ptr = false; });
    on(st.cv, 'pointerdown', e => { if (st.screen === 'play') { if (st.set.mouse || e.pointerType === 'touch') { st.ptr = true; st.pressed = true; } } else if (st.screen === 'editor') edDown(rt, st, e); });
    on(window, 'pointerup', e => { st.ptr = false; if (st.screen === 'editor') edUp(rt, st, e); });
    on(st.cv, 'pointermove', e => { if (st.screen === 'editor') edMove(rt, st, e); });
    on(st.cv, 'wheel', e => { if (st.screen === 'editor') { e.preventDefault(); edWheel(st, e); } }, { passive: false });
    on(st.cv, 'contextmenu', e => e.preventDefault());
    // when the whole game is paused no frames come in: then your song waits too
    const nap = setInterval(() => { const T = st.tune; if (T && T.on && performance.now() - (st.seen || 0) > 400) { T.on = false; if (T.el) T.el.pause(); else Fizz.Audio.stopMusic(); } }, 200); st.off.push(() => { clearInterval(nap); stopTune(st); });
    st.levels = () => {
      const out = BUILTIN.map(builtinLevel);
      String(c.extra || '').split(/\n+/).forEach((line, i) => { const l = readCode(line); if (l) out.push(Object.assign(l, { id: 'x:' + i + ':' + l.name, featured: true, diff: 0 })); });
      return out;
    };
    const want = String(c.startLevel || '').trim().toLowerCase();
    const lv = want && st.levels().find(l => l.name.toLowerCase() === want);
    if (lv) startPlay(rt, st, lv); else showMenu(rt, st);
  }
  function teardown(rt, st) {
    for (const f of st.off || []) f(); st.off = [];
    try { Fizz.Audio.stopMusic(); } catch (e) { /* */ }
    if (st.root) st.root.remove(); st.root = null;
  }
  const actionOf = (st, code) => { for (const a in st.set.keys) if (st.set.keys[a].includes(code)) return a; return null; };
  const holdingJump = st => st.ptr || st.set.keys.jump.some(k => st.keys.has(k));
  function toast(st, text, sec) {
    if (st.toastEl) st.toastEl.remove();
    const t = st.toastEl = mk('div', 'pd-toast', text); st.root.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 350); }, (sec || 1.4) * 1000);
  }
  function clearLayer(st) { st.layer.innerHTML = ''; st.layer.style.pointerEvents = ''; st.back = null; }
  function modal(st, title, body, buttons) {
    const m = mk('div', 'pd-modal'), b = mk('div', 'pd-box'); if (title) b.append(mk('h2', '', title));
    if (body) b.append(body);
    const row = mk('div', 'pd-center'); for (const [label, fn, cls] of buttons || []) row.append(btn(label, () => fn(close), cls));
    if (buttons && buttons.length) b.append(row);
    m.append(b); m.addEventListener('pointerdown', e => e.stopPropagation()); st.root.appendChild(m);
    function close() { m.remove(); }
    return { el: m, box: b, close };
  }

  /* ----------------------------- menus */
  function showMenu(rt, st) {
    st.screen = 'menu'; stopRun(st); clearLayer(st); music(st, 'menu');
    const c = st.c, L = st.layer;
    L.append(mk('div', 'pd-title', c.title || 'PULSE DASH'), mk('div', 'pd-sub', c.subtitle || ''));
    const row = mk('div', 'pd-btns');
    const big = (icon, label, col, fn) => { const b = mk('button', 'pd-big'); b.style.background = col; b.append(mk('span', '', icon), mk('div', '', label)); b.addEventListener('click', e => { e.stopPropagation(); playSfx(st, 'click', 0.5); fn(); }); return b; };
    row.append(big('▶', 'Play', '#3fbf5f', () => showLevels(rt, st)));
    if (c.editor !== false) row.append(big('🛠', 'Create', '#ff9d2e', () => showMine(rt, st)));
    row.append(big('🎨', 'Icon', '#ff5fd2', () => showIcon(rt, st)), big('⚙', 'Settings', '#3fb8ff', () => showSettings(rt, st)));
    L.append(row);
    const tip = mk('div', 'pd-sub', 'Jump: ' + st.set.keys.jump.map(keyName).join(' / ') + (st.set.mouse ? ' / click' : '') + ' · change it in ⚙ Settings'); tip.style.marginTop = '4vh'; L.append(tip);
    st.menuDemo = true;
  }
  function header(rt, st, title, back) {
    const bar = mk('div', 'pd-bar'); bar.append(btn('← Back', back), mk('b', '', title)); bar.lastChild.style.cssText = 'font:400 26px "Lilita One",Nunito,sans-serif;margin-left:6px';
    st.layer.append(bar); st.back = back; return bar;
  }
  function levelCard(rt, st, lv, acts) {
    const pr = progress(lv.id), d = DIFF[lv.diff] || ['Featured', '#ffffff', '⭐'];
    const card = mk('div', 'pd-card'), face = mk('div', 'face', d[2]); face.style.background = d[1] + '55';
    const mid = mk('div'), h = mk('h3', '', lv.name);
    const coins = lvlCoins(lv);
    const meta = mk('div', 'meta', d[0] + (pr.done ? ' · ✅ Done' : '') + ' · Best ' + pr.best + '%' + (pr.practice ? ' · Practice ' + pr.practice + '%' : '') + (coins ? ' · ' + '🪙'.repeat((pr.coins || []).length) + '◯'.repeat(Math.max(0, coins - (pr.coins || []).length)) : '') + (pr.attempts ? ' · ' + pr.attempts + ' tries' : ''));
    const bar = mk('div', 'pbar'), fill = mk('i'); fill.style.width = pr.best + '%'; bar.append(fill);
    mid.append(h, meta, bar);
    const a = mk('div', 'acts'); for (const x of acts) a.append(x);
    card.append(face, mid, a); return card;
  }
  const lvlCoins = lv => lv.objs.filter(o => o.k === 'c').length;
  function showLevels(rt, st) {
    st.screen = 'levels'; clearLayer(st);
    header(rt, st, 'Levels', () => showMenu(rt, st));
    const list = mk('div', 'pd-list');
    for (const lv of st.levels()) list.append(levelCard(rt, st, lv, [btn('▶ Play', () => startPlay(rt, st, lv), 'go'), btn('🛟 Practice', () => startPlay(rt, st, lv, { practice: true })), btn('🎵', () => musicWindow(st, lv, mu => { setMusic(lv.id, mu); toast(st, mu ? '🎵 New music for ' + lv.name : 'Back to the normal music'); }))]));
    st.layer.append(list);
  }
  function showMine(rt, st) {
    st.screen = 'mine'; clearLayer(st);
    const bar = header(rt, st, 'My levels', () => showMenu(rt, st));
    bar.append(btn('➕ New level', () => { const lv = { id: 'm:' + Date.now().toString(36), name: 'My Level ' + (mine().length + 1), song: 'chase', bg: '#2f6bff', ground: '#1d3fa8', mode: 'cube', speed: 1, objs: [] }; const all = mine(); all.unshift(toSaved(lv)); saveMine(all); openEditor(rt, st, lv); }, 'go'),
      btn('📥 Paste a share code', () => {
        const ta = mk('textarea'); ta.placeholder = 'PULSE1:…';
        modal(st, 'Add a shared level', ta, [['Cancel', cl => cl()], ['Add it', cl => { const lv = readCode(ta.value); if (!lv) return toast(st, 'That code doesn\'t look right'); lv.id = 'm:' + Date.now().toString(36); const all = mine(); all.unshift(toSaved(lv)); saveMine(all); cl(); showMine(rt, st); toast(st, 'Added "' + lv.name + '"'); }, 'go']]);
      }),
      btn('📋 Copy a ready-made level to edit', () => {
        const sel = mk('select'); for (const L of BUILTIN) sel.append(new Option(L.name, L.name));
        modal(st, 'Copy a level', sel, [['Cancel', cl => cl()], ['Copy', cl => { const b = builtinLevel(BUILTIN.find(x => x.name === sel.value)); const lv = Object.assign({}, b, { id: 'm:' + Date.now().toString(36), name: b.name + ' (copy)', builtin: false }); const all = mine(); all.unshift(toSaved(lv)); saveMine(all); cl(); showMine(rt, st); }, 'go']]);
      }));
    const list = mk('div', 'pd-list'), all = mine();
    if (!all.length) list.append(mk('div', 'pd-sub', 'No levels yet. Press ➕ New level to make one!'));
    for (const sv of all) {
      const lv = fromSaved(sv);
      list.append(levelCard(rt, st, lv, [btn('▶', () => startPlay(rt, st, lv), 'go'), btn('✏️ Edit', () => openEditor(rt, st, lv)),
        btn('🔗 Share', () => { const ta = mk('textarea'); ta.value = shareCode(lv); setTimeout(() => ta.select(), 30); const box = mk('div'); box.append(mk('div', 'pd-sub', 'Copy this code and send it to a friend. They paste it in "My levels". To put it IN your game, paste it into the Pulse Dash part\'s "Your levels" box in the Inspector.'), ta); modal(st, 'Share "' + lv.name + '"', box, [['Copy', cl => { try { navigator.clipboard.writeText(ta.value); toast(st, 'Copied!'); } catch (e) { ta.select(); } }, 'go'], ['Close', cl => cl()]]); }),
        btn('🗑', () => modal(st, 'Delete "' + lv.name + '"?', mk('div', 'pd-sub', 'This can\'t be undone.'), [['Keep it', cl => cl()], ['Delete', cl => { saveMine(mine().filter(x => x.id !== lv.id)); cl(); showMine(rt, st); }, 'warn']]), 'warn')]));
    }
    st.layer.append(list);
  }
  const toSaved = lv => ({ id: lv.id, name: lv.name, song: lv.song, bg: lv.bg, ground: lv.ground, mode: lv.mode, speed: lv.speed, mini: !!lv.mini, flip: !!lv.flip, author: lv.author || '', look: lv.look, music: lv.music || undefined, data: encode(lv.objs) });
  const fromSaved = sv => Object.assign({}, sv, { objs: decode(sv.data), diff: 0 });
  function showSettings(rt, st, back) {
    st.screen = 'settings'; clearLayer(st);
    const goBack = back || (() => showMenu(rt, st));
    header(rt, st, 'Settings', goBack);
    const box = mk('div', 'pd-box'); box.style.marginTop = '70px';
    const save = () => store.set('settings', st.set);
    box.append(mk('h2', '', '⌨️ Keys'), mk('div', 'pd-sub', 'Click a key to remove it. Press "+ Add" and then the key you want.'));
    for (const a in ACTIONS) {
      const r = mk('div', 'pd-row'), keys = mk('div', 'keys');
      const draw = () => { keys.innerHTML = ''; for (const k of st.set.keys[a]) { const kb = mk('span', 'pd-key', keyName(k)); kb.title = 'Remove'; kb.addEventListener('click', () => { st.set.keys[a] = st.set.keys[a].filter(x => x !== k); save(); draw(); }); keys.append(kb); }
        keys.append(btn('+ Add', b => { b.target.textContent = 'Press a key…'; st.bind = code => { st.bind = null; if (code !== 'Escape' || a === 'pause') { for (const o in st.set.keys) if (o !== a) st.set.keys[o] = st.set.keys[o].filter(x => x !== code); if (!st.set.keys[a].includes(code)) st.set.keys[a].push(code); save(); } draw(); }; })); };
      draw(); r.append(mk('span', '', ACTIONS[a]), keys); box.append(r);
    }
    const tog = (label, k, sub) => { const r = mk('div', 'pd-row'); const b = btn(st.set[k] ? 'On' : 'Off', () => { st.set[k] = !st.set[k]; b.textContent = st.set[k] ? 'On' : 'Off'; b.classList.toggle('on', st.set[k]); save(); }); b.classList.toggle('on', !!st.set[k]); const l = mk('span', '', label); if (sub) { l.append(mk('br'), mk('small', '', sub)); l.lastChild.style.opacity = '.6'; } r.append(l, b); box.append(r); };
    tog('Click / tap to jump', 'mouse', 'Touch screens always work');
    tog('Buffering', 'holdBuffer', 'Holding into an orb uses it (presses a little early always count)');
    tog('Auto checkpoints in practice', 'autoCp');
    tog('Music in practice', 'practiceMusic');
    tog('Show percent', 'pct');
    tog('Show hitboxes', 'hitboxes', 'See the real boxes: you (red / blue), spikes (red), blocks (blue), orbs and pads (green), portals (yellow)');
    tog('Trails (wave, rocket, swing, spider)', 'trail');
    tog('Sound effects', 'sfx');
    const mr = mk('div', 'pd-row'), vol = mk('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = st.set.music; vol.addEventListener('input', () => { st.set.music = +vol.value; save(); }); vol.addEventListener('change', () => { if (st.song) music(st, st.song); });
    mr.append(mk('span', '', 'Music volume'), vol); box.append(mr);
    box.append(mk('div', 'pd-center'), btn('Reset keys', () => { st.set.keys = JSON.parse(JSON.stringify(DEFAULT_SET.keys)); save(); showSettings(rt, st, back); }));
    st.layer.append(box);
  }
  function showIcon(rt, st) {
    st.screen = 'icon'; clearLayer(st);
    header(rt, st, 'Your icon', () => showMenu(rt, st));
    const box = mk('div', 'pd-box'); box.style.marginTop = '70px';
    const prev = mk('canvas'); prev.width = 640; prev.height = 90; prev.style.cssText = 'position:static;width:100%;height:auto;background:#0004;border-radius:14px';
    const draw = () => { const g = prev.getContext('2d'); g.clearRect(0, 0, 640, 90); MODES.forEach((m, i) => drawPlayer(g, { x0: 0, y0: 0, px: 50, w: 640, h: 90, mirror: false }, { x: 0.6 + i * 1.55, y: 0.4, mode: m, rot: 0, flip: false, mini: false, grounded: true }, st.set, 0)); };
    const save = () => { store.set('settings', st.set); draw(); };
    const colRow = (label, k) => { const r = mk('div', 'pd-row'), i = mk('input'); i.type = 'color'; i.value = st.set[k]; i.addEventListener('input', () => { st.set[k] = i.value; save(); }); r.append(mk('span', '', label), i); return r; };
    const fr = mk('div', 'pd-row'), fs = mk('select'); ['Happy', 'Round eyes', 'Cool'].forEach((n, i) => fs.append(new Option(n, i))); fs.value = st.set.face; fs.addEventListener('change', () => { st.set.face = +fs.value; save(); }); fr.append(mk('span', '', 'Face'), fs);
    const sw = mk('div', 'pd-center'); for (const [a, b] of [['#ffd23f', '#3fb8ff'], ['#4dff6a', '#ff5fd2'], ['#ff4040', '#ffffff'], ['#b06bff', '#4dffb0'], ['#ff9d2e', '#222233'], ['#ffffff', '#ff4040']]) { const s = btn('', () => { st.set.col1 = a; st.set.col2 = b; showIcon(rt, st); store.set('settings', st.set); }); s.style.background = `linear-gradient(135deg,${a} 50%,${b} 50%)`; s.style.width = '40px'; s.style.height = '30px'; sw.append(s); }
    box.append(prev, colRow('Main colour', 'col1'), colRow('Second colour', 'col2'), fr, sw);
    st.layer.append(box); draw();
  }

  /* ----------------------------- playing */
  function startPlay(rt, st, lv, opts) {
    opts = opts || {};
    clearLayer(st); st.screen = 'play'; st.menuDemo = false;
    st.lv = lv; st.lvl = build(lv); st.practice = !!opts.practice; st.test = opts.test || null; st.bot = opts.bot || null; st.rec = null;
    st.attempt = 0; st.cps = []; st.paused = false; st.jumps = 0; st.trail = [];
    st.pr = progress(lv.id);
    const hud = st.hud = mk('div', 'pd-hud'), pb = mk('div', 'pbar'), fill = mk('i'); pb.append(fill); st.hudFill = fill; st.hudTxt = mk('div', '', ''); hud.append(pb, st.hudTxt);
    st.layer.append(hud); st.layer.style.pointerEvents = 'none';
    const pz = btn('⏸', () => togglePause(rt, st)); pz.className = 'pd-btn pd-pause'; pz.style.pointerEvents = 'auto'; st.layer.append(pz);
    if (st.practice) { const cpb = btn('◆ Checkpoint (' + st.set.keys.checkpoint.map(keyName).join('/') + ')', () => placeCp(st)); cpb.style.cssText = 'position:absolute;left:10px;bottom:10px;pointer-events:auto;z-index:3'; const rb = btn('✖', () => { st.cps.pop(); }); rb.style.cssText = 'position:absolute;left:10px;bottom:52px;pointer-events:auto;z-index:3'; st.layer.append(cpb, rb); }
    restartAttempt(rt, st, true);
  }
  function stopRun(st) { st.run = null; st.lvl = st.lvl || null; }
  function startState(st) {
    if (st.test && st.test.from) return st.test.from;
    return null;
  }
  function restartAttempt(rt, st, fresh) {
    if (st.modalEl) { st.modalEl.close(); st.modalEl = null; }
    st.attempt++; st.pr.attempts = (st.pr.attempts || 0) + 1;
    if (fresh) st.cps = [];
    if (st.practice && st.cps.length) st.run = PD.clone(st.cps[st.cps.length - 1].run);
    else st.run = newRun(st.lvl, startState(st));
    for (const q of st.run.ps) { q.buf = 0; q.fresh = false; q.hit = null; }
    st.run.hold = false;
    st.dead = 0; st.won = false; st.acc = 0; st.trail = []; st.trailT = -1; st.zips = []; st.parts = [];
    st.runStartX = st.run.ps[0].x; st.lastCpT = st.run.t;
    st.camY = null; st.botPrev = false; if (st.bot) st.bot.n = 0;
    const song = st.lv.song || 'chase';
    let mu = musicOf(st.lv); if (fresh) st.badTune = null; if (mu && st.badTune === JSON.stringify(mu)) mu = null; // didn't load: use the built-in song until you start again
    if (mu) { if (!st.practice) { const T = st.tune, off = timeTo(st.lvl, st.runStartX); if (T && !T.free && !fresh) { T.off = off; T.won = 0; } else startTune(st, mu, off, false); } else if (fresh) { if (st.set.practiceMusic) startTune(st, mu, 0, true); else music(st, null); } if (fresh && mu.credit) toast(st, '🎵 ' + mu.credit, 3); }
    else if (!st.practice) music(st, song); else if (fresh) music(st, st.set.practiceMusic ? song : null);
  }
  /** Can you still get through the next second from here? (so practice never puts you somewhere you always die) */
  function safeCp(st, run) {
    const r = PD.clone(run); r.hold = false; for (const q of r.ps) { q.buf = 0; q.fresh = false; }
    const job = PD.solveJob(st.lvl, { from: r, untilX: r.ps[0].x + SPEEDS[r.ps[0].speed] * 1.1, every: 10 });
    const res = job.run(25000); return !!(res && res.ok);
  }
  function placeCp(st) {
    if (!st.run || st.run.dead || st.run.done) return;
    st.cps.push({ run: PD.clone(st.run), x: st.run.ps[0].x, y: st.run.ps[0].y, t: st.run.t });
    playSfx(st, 'blip', 0.4);
  }
  function togglePause(rt, st) {
    if (st.won) return;
    if (st.paused) { st.paused = false; if (st.pauseM) st.pauseM.close(); st.pauseM = null; return; }
    st.paused = true;
    const body = mk('div', 'pd-sub', st.lv.name + ' · Attempt ' + st.attempt + (st.practice ? ' · Practice' : ''));
    const bs = [['▶ Resume', cl => togglePause(rt, st), 'go'], ['↺ Restart', cl => { st.paused = false; cl(); st.pauseM = null; restartAttempt(rt, st, true); }],
      [st.practice ? '⏹ Leave practice' : '🛟 Practice', cl => { cl(); st.pauseM = null; startPlay(rt, st, st.lv, { practice: !st.practice, test: st.test }); }],
      ['⚙ Keys', cl => { cl(); st.pauseM = null; const lv = st.lv, pr = st.practice, te = st.test; showSettings(rt, st, () => startPlay(rt, st, lv, { practice: pr, test: te })); }],
      [st.test ? '🛠 Back to editor' : '🏠 Menu', cl => { cl(); st.pauseM = null; st.paused = false; quitPlay(rt, st); }, 'warn']];
    st.pauseM = modal(st, '⏸ Paused', body, bs);
  }
  function quitPlay(rt, st) {
    saveProgress(st.lv.id, st.pr);
    if (st.test) { const back = st.test.back; st.test = null; back(); return; }
    if (st.lv.builtin || st.lv.featured) showLevels(rt, st); else showMine(rt, st);
  }
  function die(rt, st) {
    const p = st.run.ps[0], pct = PD.pct(st.run, st.lvl);
    playSfx(st, 'hit', 0.7);
    for (let i = 0; i < 24; i++) st.parts.push({ x: p.x + 0.5, y: p.y + 0.5, vx: (Math.random() - 0.3) * 14, vy: (Math.random() - 0.3) * 14, life: 0.6 + Math.random() * 0.4, c: Math.random() < 0.5 ? st.set.col1 : st.set.col2 });
    if (!st.test && !st.bot) {
      if (st.practice) { if (pct > (st.pr.practice || 0)) st.pr.practice = pct; }
      else if (pct > st.pr.best) { st.pr.best = pct; st.newBest = pct; toast(st, 'New best: ' + pct + '%!'); if (rt.vm) rt.vm.broadcast('new best'); }
      saveProgress(st.lv.id, st.pr);
    }
    if (rt.vm) rt.vm.broadcast('level lost');
    st.dead = 0.0001; if (K.liveEvent) K.liveEvent(rt, 'crash');
  }
  function win(rt, st) {
    st.won = true; playSfx(st, 'win', 0.8); if (K.liveEvent) K.liveEvent(rt, 'win');
    const coins = [...st.run.coins];
    if (!st.test && !st.bot) {
      if (st.practice) st.pr.practice = 100;
      else { st.pr.best = 100; st.pr.done = true; st.pr.coins = [...new Set((st.pr.coins || []).concat(coins))]; }
      saveProgress(st.lv.id, st.pr);
    }
    if (rt.vm) rt.vm.broadcast('level won');
    const n = lvlCoins(st.lv);
    const body = mk('div');
    body.append(mk('div', 'pd-stars', n ? '🪙'.repeat(coins.length) + '◯'.repeat(n - coins.length) : '🎉'));
    const row = (a, b) => { const r = mk('div', 'pd-row'); r.append(mk('span', '', a), mk('b', '', b)); return r; };
    body.append(row('Attempts', String(st.attempt)), row('Jumps', String(st.jumps)), row('Time', st.run.t.toFixed(1) + 's'));
    if (st.practice) body.append(mk('div', 'pd-sub', 'Practice complete! Now beat it for real 💪'));
    if (st.bot) body.append(mk('div', 'pd-sub', '🤖 The bot beat it, so your level CAN be beaten.'));
    const won = st.run; setTimeout(() => { if (st.run !== won || st.screen !== 'play' || !st.won) return; st.modalEl = modal(st, st.practice ? 'Practice done!' : st.bot ? 'Bot finished!' : 'Level complete!', body, [['↺ Again', cl => { cl(); st.modalEl = null; startPlay(rt, st, st.lv, { practice: st.practice, test: st.test }); }, 'go'], [st.test ? '🛠 Editor' : '🏠 Menu', cl => { cl(); st.modalEl = null; quitPlay(rt, st); }]]); }, 600);
  }
  /** if anything goes wrong, go back to the menu instead of stopping for good */
  function tick(rt, c, st, dt) {
    try { frame(rt, c, st, dt); st.oops = 0; }
    catch (e) { console.error(e); if ((st.oops = (st.oops || 0) + 1) > 5) throw e; st.paused = false; st.modalEl = st.pauseM = null; st.cv.width = 1; for (const m of [...st.root.children]) if (m !== st.cv && m !== st.layer) m.remove(); showMenu(rt, st); }
  }
  function frame(rt, c, st, dt) {
    st.time += dt; tickTune(st, dt);
    const W = st.root.clientWidth || 800, H = st.root.clientHeight || 450, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (st.cv.width !== Math.round(W * dpr) || st.cv.height !== Math.round(H * dpr)) { st.cv.width = Math.round(W * dpr); st.cv.height = Math.round(H * dpr); }
    const g = st.g; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.screen === 'editor') { edDraw(rt, st, g, W, H); st.pressed = false; return; }
    if (st.screen !== 'play' || !st.run) { drawMenuBg(st, g, W, H); st.pressed = false; return; }
    const run = st.run, lvl = st.lvl;
    if (!st.paused && !st.won) {
      if (st.dead) {
        st.dead += dt;
        if (st.dead > (st.practice ? 0.5 : 0.85)) { if (st.bot) { st.bot = null; startPlay(rt, st, st.lv, { test: st.test }); return; } restartAttempt(rt, st); }
      } else {
        let hold = holdingJump(st), press = st.pressed;
        st.acc += dt;
        while (st.acc >= DT && !run.dead && !run.done) {
          st.acc -= DT;
          if (st.bot) { const b = st.bot, i = Math.floor(b.n / b.every); const h = !!b.path[i]; hold = h; press = h && !st.botPrev && b.n % b.every === 0; if (b.n % b.every === b.every - 1) st.botPrev = h; b.n++; }
          const wasG = run.ps[0].grounded;
          step(run, lvl, { hold, press }, { holdBuffer: st.bot ? true : st.set.holdBuffer }); if (st.rec) recStep(st, hold);
          if (wasG && !run.ps[0].grounded && run.ps[0].vy * -down(run.ps[0]) > 1) st.jumps++;
          press = false;
          if (st.set.trail) { const p = run.ps[0]; if (p.mode === 'wave' || p.mode === 'rocket' || p.mode === 'swing' || p.mode === 'spider') { const wv = p.mode === 'wave', T = st.trail, pt = run.ps.map(q => [q.x + size(q) / 2, q.y + size(q) / 2, q.mode]), a = T[T.length - 2], b = T[T.length - 1];
              if (wv) { const same = a && b && a.length === pt.length && b.length === pt.length && pt.every((q, i) => b[i][2] === 'wave' && a[i][2] === 'wave' && Math.abs((b[i][1] - a[i][1]) * (q[0] - b[i][0]) - (q[1] - b[i][1]) * (b[i][0] - a[i][0])) < 1e-6); if (same) T[T.length - 1] = pt; else T.push(pt); st.trailT = run.t; while (T.length > 2 && T[1][0][0] < p.x - 30) T.shift(); }
              else if (st.trailT === undefined || st.trailT < 0 || run.t < st.trailT || run.t - st.trailT > 0.015) { st.trail.push(pt); st.trailT = run.t; if (st.trail.length > 90) st.trail.shift(); } } else if (st.trail.length) st.trail.shift(); }
        }
        if (st.practice && st.set.autoCp && !run.dead && run.t - st.lastCpT > 2.4) { const p = run.ps[0]; if (!p.dash && (p.grounded || CORRIDOR[p.mode])) { st.lastCpT = run.t - 2.0; if (safeCp(st, run)) { placeCp(st); st.lastCpT = run.t; } } }
        if (run.dead) die(rt, st);
        else if (run.done) win(rt, st);
      }
    }
    st.pressed = false;
    // camera
    const p = run.ps[0];
    const px = Math.max(24, Math.min(H / 11.5, W / 16)), vw = W / px, vh = H / px;
    let cy;
    if (p.ceil !== null && !run.dual) cy = (p.floor + p.ceil) / 2;
    else if (run.dual && run.ps.length > 1) cy = Math.max(vh / 2 - 1.5, (run.ps[0].y + run.ps[1].y) / 2 + 0.5);
    else cy = Math.max(vh / 2 - 1.8, p.y + 0.5 + (p.flip ? -1 : 1));
    st.camY = st.camY === null ? cy : lerp(st.camY, cy, Math.min(1, dt * (p.ceil !== null ? 6 : 4)));
    const v = { x0: p.x - vw * 0.3, y0: st.camY - vh / 2, px, w: W, h: H, mirror: run.mirror };
    st.view = v;
    const bands = run.ps[0].ceil !== null || run.ps[0].floor > 0 ? [{ floor: run.ps[0].floor, ceil: run.ps[0].ceil }] : [];
    drawWorld(g, v, lvl, { time: st.time, used: new Set(run.ps.flatMap(q => [...q.used])), coinsGot: new Set([...(st.pr.coins || []), ...run.coins]), bands });
    // checkpoints
    for (const cp of st.cps) { const X = sx(v, cp.x + 0.5), Y = sy(v, cp.y + 0.5); g.fillStyle = '#4dff6a'; g.strokeStyle = '#0b0b1c'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y - px * 0.4); g.lineTo(X + px * 0.3, Y); g.lineTo(X, Y + px * 0.4); g.lineTo(X - px * 0.3, Y); g.closePath(); g.fill(); g.stroke(); }
    // "Attempt N" written in the world
    g.save(); g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; g.font = `400 ${Math.round(px * 0.9)}px "Lilita One",Nunito,sans-serif`; g.textAlign = 'center'; g.fillText((st.bot ? '🤖 Bot' : st.practice ? 'Practice' : 'Attempt ' + st.attempt), sx(v, st.runStartX + 9), sy(v, 5)); g.restore();
    // wave / rocket trail
    if (st.trail.length > 1) {
      g.save(); g.lineCap = 'round';
      for (let k = 0; k < run.ps.length; k++) {
        const wv = run.ps[k].mode === 'wave', w = Math.max(3, px * (wv ? run.ps[k].mini ? 0.15 : 0.22 : 0.1)); g.lineJoin = wv ? 'miter' : 'round'; g.miterLimit = 4; g.beginPath(); let first = true;
        for (const pt of st.trail) { const q = pt[k]; if (!q) continue; const X = sx(v, q[0]), Y = sy(v, q[1]); if (first) { g.moveTo(X, Y); first = false; } else g.lineTo(X, Y); }
        g.strokeStyle = st.set.col2; g.globalAlpha = wv ? 1 : 0.75; g.lineWidth = w; g.stroke(); if (wv) { g.strokeStyle = '#ffffff'; g.globalAlpha = 0.7; g.lineWidth = w * 0.4; g.stroke(); }
      }
      g.restore();
    }
    drawZips(g, v, st, run, dt);
    if (st.set.hitboxes) drawLevelHitboxes(g, v, lvl);
    if (!st.dead) for (const q of run.ps) { drawPlayer(g, v, q, st.set, st.time); if (st.set.hitboxes) drawHitbox(g, v, q); }
    // bits flying when you crash
    for (const pt of st.parts) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy -= 20 * dt; if (pt.life <= 0) continue; g.globalAlpha = Math.min(1, pt.life * 2); g.fillStyle = pt.c; const k = px * 0.22; g.fillRect(sx(v, pt.x) - k / 2, sy(v, pt.y) - k / 2, k, k); }
    g.globalAlpha = 1; st.parts = st.parts.filter(pt => pt.life > 0);
    // orb / pad flash
    for (const q of run.ps) if (q.hit && run.t - q.hit.t < 0.25) { const kd = KINDS[q.hit.k]; g.save(); g.globalAlpha = 1 - (run.t - q.hit.t) / 0.25; g.strokeStyle = kd.col || '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(sx(v, q.x + 0.5), sy(v, q.y + 0.5), px * (0.6 + (run.t - q.hit.t) * 4), 0, Math.PI * 2); g.stroke(); g.restore(); }
    // HUD
    const pct = PD.pct(run, lvl); st.hudFill.style.width = pct + '%';
    st.hudTxt.textContent = st.set.pct ? pct + '%' + (st.practice ? ' · practice' : '') : '';
  }
  function drawMenuBg(st, g, W, H) {
    // a little level scrolling behind the menus
    if (!st.demo) { st.demo = { lvl: build(builtinLevel(BUILTIN[0])), x: 0 }; }
    const d = st.demo; d.x += 0.016 * 6; if (d.x > d.lvl.len - 20) d.x = 0;
    const px = Math.max(26, Math.min(H / 10.5, W / 15));
    drawWorld(g, { x0: d.x, y0: -1.8, px, w: W, h: H }, d.lvl, { time: st.time });
    g.fillStyle = '#0008'; g.fillRect(0, 0, W, H);
  }

  /* ----------------------------- the editor */
  const CATS = ['Blocks', 'Spikes', 'Orbs', 'Pads', 'Modes', 'Portals', 'Speed', 'Special'];
  function openEditor(rt, st, lv) {
    clearLayer(st); st.screen = 'editor'; music(st, null);
    const ed = st.ed = st.ed && st.ed.lv === lv ? st.ed : { lv, objs: lv.objs.map(o => Object.assign({}, o)), cam: { x: -3, y: -4.5, px: 40 }, kind: 'B', tool: 'build', cat: 'Blocks', sel: new Set(), undo: [], redo: [], rot: 0, g: 0, step: 1, lastPath: null, dirty: false };
    ed.lv = lv;
    const top = mk('div', 'pd-ed-top');
    const back = () => { if (ed.dirty) modal(st, 'Save before leaving?', null, [['Don\'t save', cl => { cl(); st.ed = null; showMine(rt, st); }, 'warn'], ['Cancel', cl => cl()], ['💾 Save', cl => { edSave(st); cl(); st.ed = null; showMine(rt, st); }, 'go']]); else { st.ed = null; showMine(rt, st); } };
    st.back = back;
    const toolBtns = {};
    const tool = (k, label) => { const b = btn(label, () => setTool(k)); toolBtns[k] = b; return b; };
    const setTool = k => { ed.tool = k; for (const n in toolBtns) toolBtns[n].classList.toggle('on', n === k); drawProps(); };
    ed.setTool = setTool;
    top.append(btn('← Back', back), btn('💾 Save', () => { edSave(st); toast(st, 'Saved!'); }, 'go'), tool('build', '🧱 Build (1)'), tool('edit', '✋ Edit (2)'), tool('del', '🧽 Delete (3)'),
      btn('↩', () => edUndo(st)), btn('↪', () => edRedo(st)),
      btn('▶ Test', () => edTest(rt, st, false), 'go'), btn('▶ From start pos', () => edTest(rt, st, true)),
      btn('🤖 Bot check', () => edBot(rt, st)), btn('🌊 Wave maker', () => edWave(rt, st)), btn('⚙ Level', () => edSettings(rt, st)), btn('❔', () => edHelp(st)));
    const nameEl = mk('b', '', ''); nameEl.style.marginLeft = '6px'; top.append(nameEl); ed.nameEl = nameEl;
    const bot = mk('div', 'pd-ed-bot'), tabs = mk('div', 'pd-tabs'), pal = mk('div', 'pd-pal'), props = mk('div', 'pd-props');
    bot.append(tabs, pal, props);
    const drawPal = () => {
      tabs.innerHTML = ''; for (const c of CATS) { const b = btn(c, () => { ed.cat = c; drawPal(); }); if (c === ed.cat) b.classList.add('on'); tabs.append(b); }
      pal.innerHTML = '';
      for (const k in KINDS) if (KINDS[k].cat === ed.cat) {
        const cv = mk('canvas'); cv.width = 92; cv.height = 92; cv.title = KINDS[k].name; if (k === ed.kind) cv.className = 'on';
        const g = cv.getContext('2d'); g.fillStyle = '#2f6bff55'; g.fillRect(0, 0, 92, 92);
        const tall = KINDS[k].portal; drawObj(g, { x0: 0, y0: 0, px: tall ? 26 : 56, w: 92, h: 92 }, { k, x: tall ? 1.27 : 0.32, y: tall ? 1.27 : 0.32, r: 0, a: 0 }, 0, {});
        cv.addEventListener('click', e => { e.stopPropagation(); ed.kind = k; setTool('build'); drawPal(); });
        pal.append(cv);
      }
    };
    ed.drawPal = drawPal;
    const drawProps = ed.drawProps = () => {
      props.innerHTML = '';
      const sel = [...ed.sel];
      if (ed.tool !== 'del') {
        const sp = mk('select'); for (const [v, t] of [[1, '1 block'], [0.5, '½ block'], [0.25, '¼ block'], [0.1, '0.1 (tiny)'], [0.05, '0.05 (super tiny)']]) sp.append(new Option(t, v)); sp.value = ed.step; sp.title = 'How far things move or snap'; sp.addEventListener('change', () => { ed.step = +sp.value; sp.blur(); }); props.append(mk('span', '', 'Step'), sp);
        if (ed.tool === 'build' || sel.length) {
          const an = mk('input'); an.type = 'number'; an.step = 5; an.style.width = '64px'; an.value = ed.tool === 'build' ? angleOf({ k: ed.kind, r: ed.rot, g: ed.g }) : angleOf(sel[0]); an.addEventListener('change', () => { const v = +an.value || 0; if (ed.tool === 'build') { const o = { k: ed.kind, r: ed.rot, g: ed.g }; setAngle(o, v); ed.rot = o.r; ed.g = o.g; } else { edDo(st); for (const o of ed.sel) setAngle(o, v); } });
          props.append(btn('⟲ 15°', () => edSpin(st, -15)), btn('⟳ 15°', () => edSpin(st, 15)), btn('⟳ 45°', () => edSpin(st, 45)), mk('span', '', 'Angle'), an);
        }
      }
      if (ed.tool === 'build') { props.append(mk('span', '', 'Placing: ' + KINDS[ed.kind].name + '  ·  turn: ' + (KINDS[ed.kind].slope ? ['◢ up', '◣ down', '◤ up, on the ceiling', '◥ down, on the ceiling'] : ['up', 'right', 'down', 'left'])[ed.rot] + ' (R, or Shift+R for 15°)  ·  right-drag or wheel to move around, Ctrl+wheel to zoom')); return; }
      if (!sel.length) { props.append(mk('span', '', ed.tool === 'edit' ? 'Click something to pick it, drag a box to pick many. Arrows move, R turns, Ctrl+C / Ctrl+V copy, Delete removes.' : 'Click or drag over things to remove them.')); return; }
      props.append(mk('span', '', sel.length + ' picked'));
      props.append(btn('⟳ Turn (R)', () => edTurn(st, 1)), ...(sel.length > 1 ? [btn('🔄 Turn all together', () => edTogether(st, 90)), btn('🔄 15°', () => edTogether(st, 15))] : []), btn('⇆ Flip', () => edFlip(st)), ...(sel.some(o => KINDS[o.k].slope) ? [btn('Ⓓ Add D-blocks', () => edDs(st))] : []), btn('⧉ Copy (Ctrl+D)', () => edDup(st)), btn('🗑 (Del)', () => edDelSel(st), 'warn'));
      if (sel.length === 1) {
        const o = sel[0], kd = KINDS[o.k];
        if (kd.portal && o.k !== 'tp' || o.k === 'ot' || o.k === 'tp') { const lab = o.k === 'ot' || o.k === 'tp' ? 'Move by (blocks, − is down)' : 'Make taller by'; const i = mk('input'); i.type = 'number'; i.step = 1; i.value = o.a || 0; i.style.width = '56px'; i.addEventListener('change', () => { edDo(st); o.a = +i.value || 0; }); props.append(mk('span', '', lab), i); }
        if (o.k === 'sp') {
          const a = o.a || 0, mode = a % 8, speed = Math.floor(a / 8) % 5, flip = Math.floor(a / 40) % 2, mini = Math.floor(a / 80) % 2;
          const ms = mk('select'); MODES.forEach((m, i) => ms.append(new Option(MODE_NAMES[m], i))); ms.value = mode;
          const ss = mk('select'); SPEED_NAMES.forEach((n, i) => ss.append(new Option(n, i))); ss.value = speed;
          const fs = mk('select'); fs.append(new Option('Normal gravity', 0), new Option('Upside down', 1)); fs.value = flip;
          const zs = mk('select'); zs.append(new Option('Normal size', 0), new Option('Mini', 1)); zs.value = mini;
          const upd = () => { edDo(st); o.a = +ms.value + 8 * +ss.value + 40 * +fs.value + 80 * +zs.value; };
          [ms, ss, fs, zs].forEach(x => x.addEventListener('change', upd)); props.append(mk('span', '', 'Start as'), ms, ss, fs, zs);
        }
        if (o.k === 'od' || o.k === 'oD') props.append(mk('span', '', 'Dash: ' + (dashDeg(o) ? (dashDeg(o) > 0 ? 'up ' : 'down ') + Math.abs(Math.round(dashDeg(o))) + '°' : 'straight') + ' (turn it to change)'));
      }
    };
    st.layer.append(top, bot);
    st.layer.style.pointerEvents = 'none'; top.style.pointerEvents = bot.style.pointerEvents = 'auto';
    
    drawPal(); setTool(ed.tool);
  }
  function edSave(st) {
    const ed = st.ed, lv = ed.lv; lv.objs = ed.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r || 0, a: o.a || 0, g: o.g || 0 }));
    const all = mine(), i = all.findIndex(x => x.id === lv.id), sv = toSaved(lv);
    if (i >= 0) all[i] = sv; else all.unshift(sv);
    saveMine(all); ed.dirty = false;
  }
  function edDo(st) { const ed = st.ed; ed.undo.push(ed.objs.map(o => Object.assign({}, o))); if (ed.undo.length > 120) ed.undo.shift(); ed.redo = []; ed.dirty = true; }
  function edUndo(st) { const ed = st.ed; if (!ed.undo.length) return; ed.redo.push(ed.objs); ed.objs = ed.undo.pop(); ed.sel.clear(); ed.drawProps(); ed.dirty = true; }
  function edRedo(st) { const ed = st.ed; if (!ed.redo.length) return; ed.undo.push(ed.objs); ed.objs = ed.redo.pop(); ed.sel.clear(); ed.drawProps(); ed.dirty = true; }
  const edWorld = (st, e) => { const ed = st.ed, r = st.cv.getBoundingClientRect(); return { x: ed.cam.x + (e.clientX - r.left) / ed.cam.px, y: ed.cam.y + (r.height - (e.clientY - r.top)) / ed.cam.px }; };
  function edHit(st, w) {
    const ed = st.ed, w0 = w; let best = null;
    for (let i = ed.objs.length - 1; i >= 0; i--) { const o = ed.objs[i], kd = KINDS[o.k]; w = w0; if (o.g) { const [mx, my] = pivot(o), a = o.g * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), X = w0.x - mx, Y = w0.y - my; w = { x: mx + X * c - Y * n, y: my + X * n + Y * c }; } const tall = kd.portal ? 3 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0)) : 1, y0 = kd.portal ? o.y - 1 : o.y; const sl = kd.slope || [1, tall]; if (w.x >= o.x && w.x < o.x + sl[0] && w.y >= y0 && w.y < y0 + sl[1]) { best = o; break; } }
    return best;
  }
  const DASH = o => o.k === 'od' || o.k === 'oD', corner = o => !!KINDS[o.k].slope || DASH(o); // these have their own four turns, "g" comes on top
  const own = o => corner(o) || !!KINDS[o.k].portal || !!KINDS[o.k].orb || o.k === 'c' || o.k === 'w' || o.k === 'q';
  function angleOf(o) { return own(o) && !(corner(o)) ? mod360((o.r || 0) * 90 + (o.g || 0)) : corner(o) ? o.g || 0 : mod360((o.r || 0) * 90 + (o.g || 0)); }
  function setAngle(o, v) { if (o.k === 'sp' || o.k === 'D') return; v = mod360(v); if (corner(o)) o.g = v; else if (own(o)) { o.r = 0; o.g = v; } else { o.r = Math.floor(v / 90 + 1e-6) & 3; o.g = Math.round((v - o.r * 90) * 10) / 10; } }
  /** turns by some degrees, each thing around its own middle */
  function edSpin(st, n) { const ed = st.ed; if (ed.tool === 'build') { const o = { k: ed.kind, r: ed.rot, g: ed.g }; setAngle(o, angleOf(o) + n); ed.rot = o.r; ed.g = o.g; } else { if (!ed.sel.size) return; edDo(st); for (const o of ed.sel) setAngle(o, angleOf(o) + n); } ed.drawProps(); }
  /** puts D-blocks on every slope you picked */
  function edDs(st) {
    const ed = st.ed; edDo(st); let n = 0;
    for (const o of ed.sel) { const sl = KINDS[o.k].slope; if (!sl || ed.objs.some(q => q.k === 'D' && q.x > o.x - 0.9 && q.x < o.x + sl[0] - 0.1 && q.y > o.y - 0.9 && q.y < o.y + sl[1] - 0.1)) continue; ed.objs.push({ k: 'D', x: o.x, y: o.y, r: 0, a: 0 }); n++; }
    toast(st, n ? 'Added ' + n + ' D-block' + (n > 1 ? 's' : '') + ': the wave can slide there now' : 'Those slopes already have D-blocks'); ed.drawProps();
  }
  /** turns everything you picked as one piece */
  function edTogether(st, n) {
    const ed = st.ed; if (!ed.sel.size) return; edDo(st); const l = [...ed.sel].map(o => [o, pivot(o)]), xs = l.map(q => q[1][0]), ys = l.map(q => q[1][1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, a = n * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r2 = v => Math.round(v * 100) / 100;
    for (const [o, [x, y]] of l) { const X = x - mx, Y = y - my; o.x = r2(o.x + mx + X * c + Y * s - x); o.y = r2(o.y + my - X * s + Y * c - y); setAngle(o, angleOf(o) + n); }
    const dx = Math.max(0, -Math.min(...l.map(q => q[0].x))), dy = Math.max(0, -Math.min(...l.map(q => q[0].y))); for (const [o] of l) { o.x = r2(o.x + dx); o.y = r2(o.y + dy); } ed.drawProps();
  }
  /** where a new thing goes: the block under the mouse, or the nearest small step */
  const snap = (ed, w) => { const q = ed.step; if (q >= 1) return { x: Math.floor(w.x), y: Math.floor(w.y) }; const f = v => Math.max(0, Math.round(Math.round((v - 0.5) / q) * q * 100) / 100); return { x: f(w.x), y: f(w.y) }; };
  function edPlace(st, w) {
    const ed = st.ed, { x, y } = snap(ed, w);
    if (y < 0 || x < 0) return;
    if (ed.step < 1 && ed.drag && ed.lastPut && Math.abs(ed.lastPut.x - x) < 0.999 && Math.abs(ed.lastPut.y - y) < 0.999) return; ed.lastPut = { x, y }; // drawing a row: don't stack them
    if (ed.objs.some(o => o.x === x && o.y === y && o.k === ed.kind)) return;
    const isSolid = k => KINDS[k].solid || KINDS[k].hazard || KINDS[k].slope;
    if (isSolid(ed.kind)) ed.objs = ed.objs.filter(o => !(o.x === x && o.y === y && isSolid(o.k)));
    const o = { k: ed.kind, x, y, r: 0, g: 0, a: KINDS[ed.kind].portal && ed.kind !== 'tp' ? 0 : ed.kind === 'ot' || ed.kind === 'tp' ? 3 : 0 };
    if (ed.kind === 'sp') o.a = 8; else if (ed.kind !== 'D') { o.r = ed.rot; o.g = ed.g; if (KINDS[ed.kind].portal || KINDS[ed.kind].orb && !DASH(o)) { o.g = mod360(o.r * 90 + o.g); o.r = 0; } } // cube at normal speed
    ed.objs.push(o); ed.dirty = true;
  }
  function edDown(rt, st, e) {
    const ed = st.ed; if (!ed) return; st.cv.setPointerCapture && st.cv.setPointerCapture(e.pointerId);
    const w = edWorld(st, e);
    if (e.button === 2 || e.button === 1 || st.keys.has('Space')) { ed.drag = { kind: 'pan', x: e.clientX, y: e.clientY, cx: ed.cam.x, cy: ed.cam.y }; return; }
    if (ed.tool === 'build') { edDo(st); edPlace(st, w); ed.drag = { kind: 'paint' }; }
    else if (ed.tool === 'del') { edDo(st); const o = edHit(st, w); if (o) ed.objs = ed.objs.filter(x => x !== o); ed.drag = { kind: 'erase' }; }
    else {
      const o = edHit(st, w);
      if (o && ed.sel.has(o) && !e.shiftKey) { edDo(st); ed.drag = { kind: 'move', sx: w.x, sy: w.y, start: [...ed.sel].map(q => [q, q.x, q.y]) }; }
      else if (o) { if (!e.shiftKey) ed.sel.clear(); if (e.shiftKey && ed.sel.has(o)) ed.sel.delete(o); else ed.sel.add(o); edDo(st); ed.drag = { kind: 'move', sx: w.x, sy: w.y, start: [...ed.sel].map(q => [q, q.x, q.y]) }; ed.drawProps(); }
      else { if (!e.shiftKey) ed.sel.clear(); ed.drag = { kind: 'box', a: w, b: w }; ed.drawProps(); }
    }
  }
  function edMove(rt, st, e) {
    const ed = st.ed; if (!ed) return; const w = edWorld(st, e); ed.mouse = w;
    const d = ed.drag; if (!d) return;
    if (d.kind === 'pan') { ed.cam.x = d.cx - (e.clientX - d.x) / ed.cam.px; ed.cam.y = d.cy + (e.clientY - d.y) / ed.cam.px; }
    else if (d.kind === 'paint') edPlace(st, w);
    else if (d.kind === 'erase') { const o = edHit(st, w); if (o) ed.objs = ed.objs.filter(x => x !== o); }
    else if (d.kind === 'move') { const k = ed.step, dx = Math.round((w.x - d.sx) / k) * k, dy = Math.round((w.y - d.sy) / k) * k; for (const [q, x, y] of d.start) { q.x = Math.max(0, Math.round((x + dx) * 100) / 100); q.y = Math.max(0, Math.round((y + dy) * 100) / 100); } ed.dirty = true; }
    else if (d.kind === 'box') d.b = w;
  }
  function edUp(rt, st) {
    const ed = st.ed; if (!ed || !ed.drag) return; const d = ed.drag; ed.drag = null;
    if (d.kind === 'box') { const x0 = Math.min(d.a.x, d.b.x), x1 = Math.max(d.a.x, d.b.x), y0 = Math.min(d.a.y, d.b.y), y1 = Math.max(d.a.y, d.b.y); for (const o of ed.objs) if (o.x + 0.5 >= x0 && o.x + 0.5 <= x1 && o.y + 0.5 >= y0 && o.y + 0.5 <= y1) ed.sel.add(o); ed.drawProps(); }
  }
  function edWheel(st, e) {
    const ed = st.ed; if (!ed) return;
    if (e.ctrlKey || e.metaKey) { const r = st.cv.getBoundingClientRect(), w = edWorld(st, e); ed.cam.px = clamp(ed.cam.px * Math.pow(1.0015, -e.deltaY), 10, 120); ed.cam.x = w.x - (e.clientX - r.left) / ed.cam.px; ed.cam.y = w.y - (r.height - (e.clientY - r.top)) / ed.cam.px; return; }
    const k = 1 / ed.cam.px; if (e.shiftKey) ed.cam.y -= e.deltaY * k; else { ed.cam.x += (e.deltaX || e.deltaY) * k; }
  }
  function edTurn(st, n) { const ed = st.ed; if (ed.tool === 'build') { ed.rot = (ed.rot + n + 4) % 4; ed.drawProps(); return; } if (!ed.sel.size) return; edDo(st); for (const o of ed.sel) { if (corner(o)) o.r = ((o.r || 0) + n + 4) % 4; else setAngle(o, angleOf(o) + n * 90); } ed.drawProps(); }
  function edFlip(st) { const ed = st.ed; if (!ed.sel.size) return; edDo(st); const xs = [...ed.sel].map(o => o.x), mid = Math.min(...xs) + Math.max(...xs); for (const o of ed.sel) { o.x = mid - o.x - (KINDS[o.k].slope ? KINDS[o.k].slope[0] - 1 : 0); if (KINDS[o.k].slope) { o.r = (o.r || 0) ^ 1; o.g = mod360(-(o.g || 0)); } else if (!DASH(o)) setAngle(o, -angleOf(o)); } ed.drawProps(); }
  function edDup(st) { const ed = st.ed; if (!ed.sel.size) return; edDo(st); const xs = [...ed.sel].map(o => o.x), w = Math.max(...xs) - Math.min(...xs) + 1; const copies = [...ed.sel].map(o => Object.assign({}, o, { x: o.x + w })); ed.objs.push(...copies); ed.sel = new Set(copies); ed.drawProps(); }
  function edDelSel(st) { const ed = st.ed; if (!ed.sel.size) return; edDo(st); ed.objs = ed.objs.filter(o => !ed.sel.has(o)); ed.sel.clear(); ed.drawProps(); }
  function edKey(rt, st, e) {
    const ed = st.ed; if (!ed || document.querySelector('.pd-modal')) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.code;
    if (ctrl && k === 'KeyZ') { e.shiftKey ? edRedo(st) : edUndo(st); e.preventDefault(); }
    else if (ctrl && k === 'KeyY') { edRedo(st); e.preventDefault(); }
    else if (ctrl && k === 'KeyS') { edSave(st); toast(st, 'Saved!'); e.preventDefault(); }
    else if (ctrl && k === 'KeyC') { ed.clip = [...ed.sel].map(o => Object.assign({}, o)); toast(st, 'Copied ' + ed.clip.length); }
    else if (ctrl && k === 'KeyV' && ed.clip && ed.clip.length) { edDo(st); const m = ed.mouse || { x: ed.cam.x + 5, y: 1 }, x0 = Math.min(...ed.clip.map(o => o.x)), y0 = Math.min(...ed.clip.map(o => o.y)); const copies = ed.clip.map(o => Object.assign({}, o, { x: Math.floor(m.x) + o.x - x0, y: Math.max(0, Math.floor(m.y) + o.y - y0) })); ed.objs.push(...copies); ed.sel = new Set(copies); ed.setTool('edit'); }
    else if (ctrl && k === 'KeyD') { edDup(st); e.preventDefault(); }
    else if (ctrl && k === 'KeyA') { ed.sel = new Set(ed.objs); ed.setTool('edit'); e.preventDefault(); }
    else if (k === 'Digit1') ed.setTool('build'); else if (k === 'Digit2') ed.setTool('edit'); else if (k === 'Digit3') ed.setTool('del');
    else if (k === 'KeyR' || k === 'KeyE') { if (e.shiftKey) edSpin(st, 15); else edTurn(st, 1); } else if (k === 'KeyQ') { if (e.shiftKey) edSpin(st, -15); else edTurn(st, -1); }
    else if (k === 'Delete' || k === 'Backspace') edDelSel(st);
    else if (k === 'Escape') { if (ed.sel.size) { ed.sel.clear(); ed.drawProps(); } else st.back && st.back(); }
    else if (k.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k)) {
      const dx = (k === 'ArrowRight' || k === 'KeyD') - (k === 'ArrowLeft' || k === 'KeyA'), dy = (k === 'ArrowUp' || k === 'KeyW') - (k === 'ArrowDown' || k === 'KeyS'), n = e.shiftKey ? 5 : 1;
      if (ed.sel.size && ed.tool === 'edit') { if (!e.repeat) edDo(st); const m = e.altKey ? 0.05 : n * ed.step, r2 = v => Math.max(0, Math.round(v * 100) / 100); for (const o of ed.sel) { o.x = r2(o.x + dx * m); o.y = r2(o.y + dy * m); } }
      else { ed.cam.x += dx * n * 2; ed.cam.y += dy * n * 2; }
      e.preventDefault();
    }
  }
  function edLevel(st) { const ed = st.ed; return Object.assign({}, ed.lv, { objs: ed.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r || 0, a: o.a || 0, g: o.g || 0 })) }); }
  function spFrom(o) { const a = o.a || 0; return { x: o.x, y: o.y, mode: MODES[a % 8], speed: Math.floor(a / 8) % 5, flip: !!(Math.floor(a / 40) % 2), mini: !!(Math.floor(a / 80) % 2), cy: o.y + 0.5 }; }
  /* ---- the wave maker: you fly, it builds slopes around your path ---- */
  const WAVE_DIFF = [['Easy', 0.1], ['Medium', 0.072], ['Hard', 0.05], ['Insane', 0.034], ['Extreme', 0.021]]; // how many seconds too early or late a click may be
  PD.WAVE_DIFF = WAVE_DIFF;
  /** pts = the corners of a flight (middle of the wave). -> { objs, low(x), high(x) } : slopes and blocks "gap" above and below it */
  function waveSlopes(pts, o) {
    const G = o.gap, F = o.floor || 0, C = F + 10, out = [], r2 = v => Math.round(v * 100) / 100, segs = [];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0]; if (dx < 0.02) continue; const q = (b[1] - a[1]) / dx, k = Math.sign(q) * [0, 1, 2].reduce((m, t) => Math.abs(Math.abs(q) - t) < Math.abs(Math.abs(q) - m) ? t : m, 0) || 0, l = segs[segs.length - 1]; if (l && l.k === k) l.b = b; else segs.push({ a, b, k }); }
    const at = (x, d) => { let q = segs[0]; for (const t of segs) { if (t.a[0] > x) break; q = t; } return q.a[1] + (q.b[1] - q.a[1]) * clamp((x - q.a[0]) / (q.b[0] - q.a[0]), 0, 1) + d; };
    for (const side of [-1, 1]) {
      const done = new Map(); // so columns that lie on top of each other are only filled once
      const put = (x, y, k) => { // y = where the slanted line is at the left side of this piece
        const n = Math.max(1, Math.abs(k)), lo = Math.min(y, y + k), bottom = k ? lo : side < 0 ? y - 1 : y;
        if (x < o.x0 || (side < 0 ? bottom + n <= F + 0.02 : bottom >= C - 0.02)) return;
        const X = r2(x), Y = r2(bottom); out.push(k ? { k: Math.abs(k) === 2 ? '/s' : '/', x: X, y: Y, r: (side < 0 ? 0 : 2) + (k > 0 ? 0 : 1), a: 0 } : { k: 'B', x: X, y: Y, r: 0, a: 0 });
        if (o.d && k) for (let i = 0; i < n; i++) out.push({ k: 'D', x: X, y: r2(Y + i), r: 0, a: 0 });
        const col = Math.round(x * 4), old = done.get(col); if (old !== undefined && Math.abs(old - Y) < 0.5) return; done.set(col, Y);
        for (let i = 1; i <= o.fill; i++) { const y2 = side < 0 ? Y - i : Y + n - 1 + i; if (side < 0 ? y2 + 1 <= F + 0.02 : y2 >= C - 0.02) break; out.push({ k: 'B', x: X, y: r2(i > 1 ? clamp(y2, F, C - 1) : y2), r: 0, a: 0 }); }
      };
      segs.forEach((q, i) => {
        const k = q.k, A = q.a[0], B = q.b[0], L = B - A, y0 = q.a[1] + side * G, y1 = q.b[1] + side * G, prev = segs[i - 1], next = segs[i + 1];
        const freeR = !next || (side < 0 ? next.k >= k : next.k <= k), freeL = !prev || (side < 0 ? prev.k <= k : prev.k >= k); // there the piece may stick out: it is hidden in the wall
        if (L < 1) { if (freeL) put(B - 1, y1 - k, k); else if (freeR) put(A, y0, k); return; }
        if (freeL && !freeR || !freeL && !freeR) { let x = B - 1; for (; x > A + 1e-6; x--) put(x, y1 - (B - x) * k, k); if (freeL) put(x, y1 - (B - x) * k, k); else put(A, y0, k); }
        else { let x = A; for (; x + 1 < B - 1e-6; x++) put(x, y0 + (x - A) * k, k); put(freeR ? x : B - 1, freeR ? y0 + (x - A) * k : y1 - k, k); }
      });
    }
    return { objs: out, low: x => at(x, -G), high: x => at(x, G), x1: segs.length ? segs[segs.length - 1].b[0] : 0 };
  }
  PD.waveSlopes = waveSlopes;
  /** what the player is like at x, going by the portals before it */
  function stateAt(lv, objs, x) {
    const q = { x, y: 0, mode: lv.mode || 'cube', speed: lv.speed === undefined ? 1 : +lv.speed, mini: !!lv.mini, flip: !!lv.flip, floor: 0 };
    for (const o of objs.filter(o => o.x <= x && KINDS[o.k].portal).sort((a, b) => a.x - b.x)) { const d = KINDS[o.k]; if (d.mode) { q.mode = d.mode; q.floor = CORRIDOR[d.mode] ? Math.max(0, Math.round(o.a > 0 ? o.y - 1 : o.y + 0.5 - CORRIDOR[d.mode] / 2)) : 0; } else if (d.speed !== undefined) q.speed = d.speed; else if (o.k === 'zM') q.mini = true; else if (o.k === 'zN') q.mini = false; else if (o.k === 'gF') q.flip = true; else if (o.k === 'gN') q.flip = false; else if (o.k === 'gT') q.flip = !q.flip; }
    return q;
  }
  function recStep(st, hold) {
    const R = st.rec; if (R.run !== st.run) { R.run = st.run; R.pts = []; R.inp = []; }
    const p = st.run.ps[0], h = size(p) / 2, q = [p.x + h, p.y + h], T = R.pts, a = T[T.length - 2], b = T[T.length - 1]; R.inp.push(hold ? 1 : 0);
    if (a && Math.abs((b[1] - a[1]) * (q[0] - b[0]) - (q[1] - b[1]) * (b[0] - a[0])) < 1e-6) T[T.length - 1] = q; else T.push(q);
  }
  /** all start positions, from left to right */
  const spotsOf = ed => ed.objs.filter(o => o.k === 'sp').sort((a, b) => a.x - b.x || a.y - b.y);
  /** the number of the start position nearest to the middle of the screen */
  function nearSpot(st) { const ed = st.ed, mid = ed.cam.x + (st.root.clientWidth / ed.cam.px) / 2; let best = -1, d = 1e9; spotsOf(ed).forEach((o, i) => { const q = Math.abs(o.x - mid); if (q < d) { d = q; best = i; } }); return best; }
  const showSpot = (st, o) => { const ed = st.ed; ed.cam.x = o ? o.x - (st.root.clientWidth / ed.cam.px) / 2 : -3; };
  /** ◀ Start pos 2 of 3 ▶ while you play. now: -1 = the start of the level. go(i) starts there */
  function spotBar(st, now, go) {
    const list = spotsOf(st.ed); if (!list.length) return; const n = list.length + 1;
    st.test.sw = d => go((now + 1 + d + n) % n - 1);
    const bar = mk('div'); bar.style.cssText = 'position:absolute;left:0;right:0;bottom:10px;display:flex;gap:8px;justify-content:center;align-items:center;pointer-events:none;z-index:3';
    const name = mk('span', 'pd-sub', now < 0 ? 'Start of the level' : 'Start pos ' + (now + 1) + ' of ' + list.length); name.style.cssText = 'margin:0;padding:6px 12px;border-radius:9px;background:#0008;color:#fff;font-weight:800';
    const l = btn('◀', () => st.test && st.test.sw(-1)), q = btn('▶', () => st.test && st.test.sw(1)); l.title = q.title = 'Left and right arrow keys work too'; l.style.pointerEvents = q.style.pointerEvents = 'auto'; bar.append(l, name, q); st.layer.append(bar);
  }
  function edWave(rt, st) {
    const ed = st.ed, box = mk('div'), W = ed.waveSet = ed.waveSet || { diff: 1, mini: '', fill: 2, d: false, clear: true };
    box.append(mk('div', 'pd-sub', 'Fly the wave to your song. When you are done, slopes appear around the path you flew.'));
    const row = (label, el) => { const r = mk('div', 'pd-row'); r.append(mk('span', '', label), el); box.append(r); return el; }, pick = (list, v) => { const s = mk('select'); for (const [k, t] of list) s.append(new Option(t, k)); s.value = v; return s; };
    const diff = row('Difficulty', pick(WAVE_DIFF.map((d, i) => [i, d[0] + (i ? i === 4 ? ' (super tight)' : '' : ' (lots of room)')]), W.diff));
    const from = mk('select'), fill2 = v => { from.innerHTML = ''; from.append(new Option('The start of the level', 'start')); spotsOf(ed).forEach((o, i) => from.append(new Option('Start position ' + (i + 1) + ' (block ' + Math.round(o.x) + ')', i))); from.append(new Option('The left side of my screen', 'view')); from.value = v; if (from.selectedIndex < 0) from.value = 'start'; };
    fill2(ed.objs.some(o => o.k === 'sp') && (W.from === undefined || W.from === 'start' && !W.picked) ? nearSpot(st) : W.from);
    const seen = () => { W.picked = true; if (from.value !== 'view') showSpot(st, spotsOf(ed)[from.value]); }, turn = d => { const n = from.options.length; from.selectedIndex = (from.selectedIndex + d + n) % n; seen(); }; from.addEventListener('change', seen);
    const sw = mk('span'); sw.style.cssText = 'display:flex;gap:6px;align-items:center'; sw.append(btn('◀', () => turn(-1)), from, btn('▶', () => turn(1))); row('Start flying at', sw);
    row('', btn('➕ New start position on my screen', () => { const o = { k: 'sp', x: Math.max(0, Math.round(ed.cam.x + (st.root.clientWidth / ed.cam.px) / 2)), y: 4, r: 0, a: 8 * stateAt(ed.lv, ed.objs, ed.cam.x + (st.root.clientWidth / ed.cam.px) / 2).speed + MODES.indexOf('wave') }; if (ed.objs.some(q => q.k === 'sp' && q.x === o.x)) return toast(st, 'There is already one there'); edDo(st); ed.objs.push(o); fill2(spotsOf(ed).indexOf(o)); seen(); toast(st, 'Added at block ' + o.x); }));
    const mini = row('Wave size', pick([['', 'Same as the level there'], ['0', 'Normal'], ['1', 'Mini (steep slopes)']], W.mini));
    const fill = row('Blocks behind the slopes', pick([[0, 'None, just slopes'], [2, 'A bit (2 blocks)'], [10, 'Fill everything']], W.fill));
    const chk = (label, v) => { const i = mk('input'); i.type = 'checkbox'; i.checked = v; return row(label, i); }, d = chk('Add D-blocks (sliding is safe, much easier)', W.d), clr = chk('Remove old blocks and spikes that are in the way', W.clear);
    const save = () => { W.diff = +diff.value; W.from = from.value; W.mini = mini.value; W.fill = +fill.value; W.d = d.checked; W.clear = clr.checked; };
    const bs = [['Cancel', cl => cl()]]; if (ed.flight) bs.push(['♻ Use my last flight', cl => { save(); cl(); buildWave(rt, st, ed.flight); }]); bs.push(['🌊 Fly!', cl => { save(); cl(); flyWave(rt, st); }, 'go']);
    modal(st, '🌊 Wave maker', box, bs);
  }
  function flyWave(rt, st) {
    const ed = st.ed, spots = spotsOf(ed), spot = spots[ed.waveSet.from], W = ed.waveSet, lv = edLevel(st), editLv = ed.lv; let q;
    if (spot) { q = stateAt(lv, ed.objs, spot.x); const f = spFrom(spot); q.speed = f.speed; q.mini = f.mini; q.flip = f.flip; if (q.mode !== 'wave') q.floor = spot.y > 9 ? Math.round(spot.y - 4.5) : 0; q.y = clamp(spot.y, q.floor, q.floor + 9); }
    else { q = stateAt(lv, ed.objs, W.from === 'view' ? Math.max(0, Math.round(ed.cam.x)) : 0); q.y = q.flip && q.mode === 'wave' ? q.floor + 9 : q.floor; }
    if (W.mini !== '') { q.wantMini = W.mini === '1' && !q.mini ? 'zM' : W.mini === '0' && q.mini ? 'zN' : ''; q.mini = W.mini === '1'; }
    const start = { x: q.x, y: q.y, mode: 'wave', speed: q.speed, mini: !!q.mini, flip: !!q.flip, cy: q.floor + 5 };
    const keep = ed.objs.filter(o => o.x > q.x && (KINDS[o.k].speed !== undefined || ['zM', 'zN', 'gN', 'gF', 'gT'].includes(o.k)) && !(ed.waveObjs && ed.waveObjs.has(o)));
    startPlay(rt, st, Object.assign({}, lv, { id: 'test', name: 'Wave maker', objs: keep, data: undefined, end: q.x + 3000 }), { test: { from: start, back: () => { st.rec = null; openEditor(rt, st, editLv); } } });
    const rec = st.rec = { q, start, run: null, pts: [], inp: [] }; st.hud.style.display = 'none';
    rec.finish = () => { if (st.rec !== rec) return; const fl = { q, start, pts: rec.pts.slice(), inp: rec.inp.slice() }; st.rec = null; st.test = null; st.paused = false; openEditor(rt, st, editLv); if (fl.inp.length < 120) return toast(st, 'That was too short. Fly a bit longer!'); st.ed.flight = fl; buildWave(rt, st, fl); };
    const bar = mk('div'); bar.style.cssText = 'position:absolute;left:0;right:0;top:10px;display:flex;gap:8px;justify-content:center;align-items:center;pointer-events:none'; const ok = btn('✅ Done (Enter)', rec.finish, 'go'), again = btn('↺ Again', () => restartAttempt(rt, st, true)), no = btn('✖ Cancel', () => quitPlay(rt, st)); for (const b of [ok, again, no]) b.style.pointerEvents = 'auto'; bar.append(ok, again, no); st.layer.append(bar);
    spotBar(st, spot ? spots.indexOf(spot) : -1, i => { W.from = i < 0 ? 'start' : String(i); flyWave(rt, st); });
    toast(st, 'Hold = up, let go = down. Press Enter when you are done!', 3);
  }
  function buildWave(rt, st, fl) {
    const ed = st.ed, W = ed.waveSet, { q, start } = fl, tan = start.mini ? 2 : 1, s = start.mini ? 0.32 : 0.5, touchAt = s * 0.34 * Math.sqrt(1 + tan * tan), gap = Math.round((touchAt + 2 * tan * SPEEDS[start.speed] * WAVE_DIFF[W.diff][1]) * 100) / 100;
    const R = waveSlopes(fl.pts, { gap, floor: q.floor, x0: q.x + 2, fill: W.fill, d: W.d });
    edDo(st); if (ed.waveObjs && ed.waveFlight === fl) ed.objs = ed.objs.filter(o => !ed.waveObjs.has(o));
    let gone = 0; if (W.clear) ed.objs = ed.objs.filter(o => { const d = KINDS[o.k]; if (!(d.solid || d.slope || d.hazard) || o.x < q.x - 1 || o.x > R.x1) return true; const w = d.slope || [1, 1], g = o.k === 'w' ? 0.4 : 0; for (let x = Math.max(q.x, o.x - g); x <= o.x + w[0] + g; x += 0.25) if (o.y + w[1] + g > R.low(x) && o.y - g < R.high(x)) { gone++; return false; } return true; });
    const add = R.objs.slice(); if (q.mode !== 'wave') add.push({ k: 'm4', x: q.x, y: q.floor + 1, r: 0, a: 7 });
    if (q.wantMini) add.push({ k: q.wantMini, x: q.x, y: q.floor + 1, r: 0, a: 7 });
    ed.objs = ed.objs.concat(add); ed.waveObjs = new Set(add); ed.waveFlight = fl; ed.sel = new Set(); ed.setTool('edit'); ed.cam.x = q.x - 2;
    // fly it again with the same clicks, to be sure it fits
    const lvl = build(edLevel(st)), run = newRun(lvl, start); let was = 0; for (const h of fl.inp) { if (run.dead || run.done) break; step(run, lvl, { hold: !!h, press: !!h && !was }); was = h; }
    const slopesN = R.objs.filter(o => KINDS[o.k].slope).length, bad = run.dead ? Math.floor(run.ps[0].x) : 0; if (bad) { ed.cam.x = bad - 8; ed.badX = bad; } else ed.badX = null;
    const say = bad ? 'But your own flight crashes at block ' + bad + ' (the red part). Something old may be in the way there, or an orb or portal changed your path.' : 'I flew it again with your clicks and it works!';
    modal(st, bad ? '🌊 Built, but look here' : '🌊 Your wave part is ready', mk('div', 'pd-sub', slopesN + ' slopes, ' + WAVE_DIFF[W.diff][0] + '.' + (gone ? ' Removed ' + gone + ' old things that were in the way.' : '') + ' ' + say), [['OK', cl => cl()], ['🎚 Change difficulty', cl => { cl(); edWave(rt, st); }], ['▶ Play it', cl => { cl(); const editLv = ed.lv; startPlay(rt, st, Object.assign(edLevel(st), { id: 'test' }), { test: { from: start, back: () => openEditor(rt, st, editLv) } }); }, 'go']]);
  }
  function edTest(rt, st, fromStart, at) {
    const ed = st.ed, lv = edLevel(st);
    let from = null; if (at === undefined) at = fromStart ? nearSpot(st) : -1;
    if (fromStart) {
      const sps = spotsOf(ed); if (!sps.length) return toast(st, 'Put a Start position (in Special) first');
      if (at >= 0) from = spFrom(sps[at]);
    }
    const editLv = ed.lv;
    startPlay(rt, st, Object.assign(lv, { id: 'test' }), { test: { from, back: () => openEditor(rt, st, editLv) } });
    if (fromStart) spotBar(st, at, i => edTest(rt, st, true, i));
  }
  function edBot(rt, st) {
    const lv = edLevel(st), lvl = build(lv);
    const body = mk('div'), info = mk('div', 'pd-sub', 'The bot is trying to beat your level…'), bar = mk('div', 'pd-hud'); bar.style.cssText = 'position:static;transform:none;width:100%'; const pb = mk('div', 'pbar'), fill = mk('i'); pb.append(fill); bar.append(pb); body.append(info, bar);
    let stop = false;
    const m = modal(st, '🤖 Bot check', body, [['Stop', cl => { stop = true; cl(); }]]);
    const job = PD.solveJob(lvl, { every: 6 });
    const t0 = Date.now();
    const go = () => {
      if (stop) return;
      const res = job.run(120000);
      fill.style.width = clamp(Math.floor(Math.max(0, job.best.x) / (lvl.len - 10) * 100), 0, 100) + '%';
      if (!res && Date.now() - t0 < 60000) return setTimeout(go, 0);
      m.close();
      if (!st.ed) return; // you left the editor while the bot was busy
      if (res && res.ok) modal(st, '✅ It can be beaten!', mk('div', 'pd-sub', 'The bot found a way through. Want to watch it?'), [['Close', cl => cl()], ['🤖 Watch the bot', cl => { cl(); if (!st.ed) return; const editLv = st.ed.lv; startPlay(rt, st, Object.assign(lv, { id: 'test' }), { test: { from: null, back: () => openEditor(rt, st, editLv) }, bot: { path: res.path, every: res.every, n: 0 } }); }, 'go']]);
      else { const x = Math.floor(job.best.x); modal(st, '❌ The bot got stuck', mk('div', 'pd-sub', `The furthest it got was block ${x} (${clamp(Math.floor(x / (lvl.len - 10) * 100), 0, 100)}%). Something around there might be impossible. The bot is very good, so if it can't do it, players probably can't either.`), [['Show me', cl => { cl(); st.ed.cam.x = x - 8; st.ed.badX = x; }, 'go']]); }
    };
    setTimeout(go, 30);
  }
  function edSettings(rt, st) {
    const ed = st.ed, lv = ed.lv, box = mk('div');
    const row = (label, input) => { const r = mk('div', 'pd-row'); r.append(mk('span', '', label), input); box.append(r); return input; };
    const name = row('Name', mk('input')); name.type = 'text'; name.value = lv.name;
    const song = row('Song', mk('select')); for (const s of SONGS()) song.append(new Option(s, s)); song.value = lv.song || 'chase';
    let mu = lv.music || null; const mb = btn(mu ? '🎵 Change my music…' : '🎵 Newgrounds / my own music…', () => musicWindow(st, Object.assign({}, lv, { music: mu, song: song.value }), m => { mu = m; if (m && m.src === 'song') song.value = m.song; mb.textContent = '🎵 Change my music…'; })), clr = btn('✖', () => { mu = null; mb.textContent = '🎵 Newgrounds / my own music…'; }); clr.title = 'Use the built-in song'; const mr = row('Your own music', mb); mr.parentNode.append(clr);
    const mode = row('Start as', mk('select')); MODES.forEach(m => mode.append(new Option(MODE_NAMES[m], m))); mode.value = lv.mode || 'cube';
    const speed = row('Start speed', mk('select')); SPEED_NAMES.forEach((n, i) => speed.append(new Option(n, i))); speed.value = lv.speed === undefined ? 1 : lv.speed;
    const flip = row('Start upside down', mk('input')); flip.type = 'checkbox'; flip.checked = !!lv.flip;
    const mini = row('Start mini', mk('input')); mini.type = 'checkbox'; mini.checked = !!lv.mini;
    const bg = row('Background colour', mk('input')); bg.type = 'color'; bg.value = lv.bg || '#2f6bff';
    const gr = row('Ground colour', mk('input')); gr.type = 'color'; gr.value = lv.ground || '#1d3fa8';
    const au = row('Made by', mk('input')); au.type = 'text'; au.value = lv.author || '';
    modal(st, '⚙ Level settings', box, [['Cancel', cl => cl()], ['OK', cl => { lv.name = name.value || 'My Level'; lv.song = song.value; if (mu && mu.src === 'song') mu.song = song.value; lv.music = mu; lv.mode = mode.value; lv.speed = +speed.value; lv.flip = flip.checked; lv.mini = mini.checked; lv.bg = bg.value; lv.ground = gr.value; lv.author = au.value; ed.dirty = true; cl(); }, 'go']]);
  }
  function edHelp(st) {
    const b = mk('div', 'pd-sub'); b.style.textAlign = 'left';
    b.innerHTML = '<b>🧱 Build (1)</b>: click or drag to place. R turns it a quarter, Shift+R turns it 15°. Or type any <b>Angle</b>.<br><b>✋ Edit (2)</b>: click to pick, Shift+click picks more, drag a box to pick many. Drag or use the arrows to move (Shift = 5 times as far, Alt = tiny 0.05 steps). <b>Step</b> picks how far things move: 1 block down to 0.05. <b>Turn all together</b> turns what you picked as one piece. Ctrl+C / Ctrl+V copy and paste, Ctrl+D copies to the right, Del removes.<br><b>🧽 Delete (3)</b>: click or drag over things.<br><b>Moving around</b>: right-drag, mouse wheel (Shift+wheel = up/down), Ctrl+wheel zooms, arrows / WASD when nothing is picked.<br><b>▶ Test</b> plays from the start. Put a <b>Start position</b> (in Special) to test from the middle.<br><b>🤖 Bot check</b>: a bot tries to beat your level, and you can watch it.<br><b>Portals</b>: corridors for Rocket, Saucer, Wave, Swing (10 high) and Ball, Spider (8 high) start at the bottom of the portal. Use "Make taller by" to make a portal easier to fly into.<br>Ctrl+S saves.';
    modal(st, '❔ How to use the editor', b, [['Got it', cl => cl(), 'go']]);
  }
  function edDraw(rt, st, g, W, H) {
    const ed = st.ed; if (!ed) return;
    const v = { x0: ed.cam.x, y0: ed.cam.y, px: ed.cam.px, w: W, h: H, mirror: false };
    const lvlLike = { settings: ed.lv, len: 0, near: () => ed.objs };
    drawWorld(g, v, lvlLike, { time: st.time, editor: true, grid: true, objs: ed.objs, sel: ed.sel });
    // corridor guides for portals
    g.save(); g.strokeStyle = '#ffffff55'; g.setLineDash([6, 6]); g.lineWidth = 1.5;
    for (const o of ed.objs) { const kd = KINDS[o.k]; if (!kd.mode || !CORRIDOR[kd.mode]) continue; const H2 = CORRIDOR[kd.mode]; const fl = o.a > 0 ? Math.max(0, Math.round(o.y - 1)) : Math.max(0, Math.round(o.y + 0.5 - H2 / 2)); const X = sx(v, o.x); g.beginPath(); g.moveTo(X, sy(v, fl + H2)); g.lineTo(X + 30 * v.px, sy(v, fl + H2)); g.stroke(); if (fl > 0) { g.beginPath(); g.moveTo(X, sy(v, fl)); g.lineTo(X + 30 * v.px, sy(v, fl)); g.stroke(); } }
    g.restore();
    if (ed.badX) { g.fillStyle = '#ff404055'; g.fillRect(sx(v, ed.badX - 1), 0, v.px * 3, H); }
    // ghost of what you'll place
    if (ed.tool === 'build' && ed.mouse && !ed.drag) { g.save(); g.globalAlpha = 0.5; drawObj(g, v, { k: ed.kind, ...snap(ed, ed.mouse), r: ed.rot, g: ed.g, a: 0 }, st.time, {}); g.restore(); }
    if (ed.drag && ed.drag.kind === 'box') { const a = ed.drag.a, b = ed.drag.b; g.strokeStyle = '#4dff6a'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeRect(sx(v, Math.min(a.x, b.x)), sy(v, Math.max(a.y, b.y)), Math.abs(b.x - a.x) * v.px, Math.abs(b.y - a.y) * v.px); g.setLineDash([]); }
    ed.nameEl.textContent = (ed.lv.name || '') + (ed.dirty ? ' •' : '') + '  ·  ' + ed.objs.length + ' things';
    if (ed.mouse) { const q = snap(ed, ed.mouse); ed.nameEl.textContent += '  ·  x ' + q.x + '  y ' + q.y; }
  }
  PD._ui = { startPlay, showMenu, openEditor, showLevels };
}
