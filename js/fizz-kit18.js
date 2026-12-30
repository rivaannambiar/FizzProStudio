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
      out.push({ k: a[0], x, y, r: (+a[3] || 0) & 3, a: a[4] !== undefined && a[4] !== '' ? +a[4] || 0 : 0 });
    }
    return out;
  }
  const n2 = v => String(Math.round(v * 100) / 100);
  function encode(objs) { return objs.map(o => [o.k, n2(o.x), n2(o.y)].concat(o.r || o.a ? [o.r || 0] : []).concat(o.a ? [n2(o.a)] : []).join(',')).join(';'); }
  PD.decode = decode; PD.encode = encode;

  /** A level ready to play: objects with hitboxes, grouped by column for speed. */
  function build(level) {
    const objs = (Array.isArray(level.objs) ? level.objs : decode(level.data)).map((o, i) => Object.assign({ id: i }, o));
    let len = 20, coin = 0;
    for (const o of objs) {
      const d = KINDS[o.k];
      if (o.k === 'sp') continue;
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
    }
    const cols = new Map(), W = 4;
    for (const o of objs) {
      if (o.k === 'sp') continue;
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
    else if (p.mode === 'rocket' || p.mode === 'wave') p.rot = Math.atan2(p.vy, sp) * (p.mode === 'rocket' ? 0.6 : 1);
    else p.rot = 0;
  }
  /* Slopes. The turn says where the solid corner is: 0 = goes up (solid underneath), 1 = goes down (solid underneath),
   * 2 = goes up (solid above), 3 = goes down (solid above). */
  const rises = o => !(o.r & 1), under = o => (o.r & 3) < 2;
  /** height of the slanted line at x (it carries on past the ends) */
  function slopeY(o, x) { const b = o.box, t = (x - b[0]) / (b[2] - b[0]), h = b[3] - b[1]; return b[1] + (rises(o) ? t : 1 - t) * h; }
  function slopes(p, near, s, d, wasGrounded, slide) {
    const half = s / 2, cx = p.x + half, was = p.slopeV; let landed = false, best = null; p.slopeV = 0;
    for (const o of near) {
      const sl = KINDS[o.k].slope; if (!sl) continue; const b = o.box; if (p.x + s <= b[0] || p.x >= b[2]) continue;
      const tan = sl[1] / sl[0], up = under(o), cy = p.y + half, R = half * Math.sqrt(1 + tan * tan), sf = slopeY(o, cx);
      if (cx < b[0] && !rises(o) === up && (up ? cy < b[3] - 0.45 : cy > b[1] + 0.45) && cx < b[0] - s * 0.15) continue; // still in front of its tall side
      if (up ? cy < b[1] : cy > b[3]) { // came at the flat side
        const deep = up ? p.y + s - b[1] : b[3] - p.y; if (deep <= 0 || cx < b[0] || cx > b[2]) continue; const feet = up ? d > 0 : d < 0;
        if (feet || slide) { p.y = up ? b[1] - s : b[3]; p.vy = 0; if (feet) landed = true; } else if (deep > 0.35) { p.dead = 'wall'; return false; } continue;
      }
      const at = up ? Math.max(Math.min(sf + R, b[3] + half), b[1]) : Math.min(Math.max(sf - R, b[1] - half), b[3]), gap = up ? cy - at : at - cy, feet = up === d < 0;
      const v = (rises(o) ? 1 : -1) * tan * SPEEDS[p.speed]; // how fast the slope lifts you
      const stick = feet && wasGrounded && !slide && gap > 0 && gap < 0.3 && p.vy * d >= -0.01 && cx >= b[0] - 0.05 && cx <= b[2];
      if (gap >= 0 && !stick) continue;
      if (gap < -0.45 - Math.abs(p.vy) * DT) { if (cx >= b[0] && cx <= b[2]) { p.dead = 'wall'; return false; } continue; }
      if (!feet && !slide && gap < -0.3) { p.dead = 'wall'; return false; }
      if (best === null || (up ? at > best : at < best)) { best = at; p.y = at - half; const flat = up ? at >= b[3] + half - 1e-6 : at <= b[1] - half + 1e-6; if (feet) { landed = true; p.slopeV = flat ? was || 0 : v; p.vy = slide ? (flat ? 0 : v) : 0; } else if (p.vy * (up ? 1 : -1) < 0 || slide) p.vy = flat ? 0 : (up ? Math.max : Math.min)(p.vy, v); }
    }
    return landed;
  }
  /** The wave crashes into anything solid (only the floor and ceiling of its corridor are safe). */
  function waveCrash(p, near, s) {
    const h = s * 0.34, cx = p.x + s / 2, cy = p.y + s / 2;
    for (const o of near) { const kd = KINDS[o.k]; if (!kd.solid && !kd.slope) continue; const b = o.box; if (cx + h <= b[0] || cx - h >= b[2] || cy + h <= b[1] || cy - h >= b[3]) continue; if (kd.solid) return true; const R = h * Math.sqrt(1 + (kd.slope[1] / kd.slope[0]) ** 2), sf = slopeY(o, cx); if (under(o) ? cy - R < sf : cy + R > sf) return true; }
    return false;
  }
  function overlaps(a0, a1, b0, b1) { return a0 < b1 && a1 > b0; }
  function collide(lvl, p, px, py) {
    const s = size(p), d = down(p);
    const slideCeil = p.mode !== 'cube' && p.mode !== 'robot';
    let landed = false; const wasGrounded = p.grounded, wasSlope = p.slopeV;
    const near = lvl.near(p.x - 1, p.x + s + 1);
    if (p.mode === 'wave') {
      if (waveCrash(p, near, s)) { p.dead = 'wall'; return; }
      if (p.y <= p.floor) p.y = p.floor; if (p.ceil !== null && p.y + s >= p.ceil) p.y = p.ceil - s; p.grounded = false; return;
    }
    // blocks
    for (const o of near) {
      if (!KINDS[o.k].solid) continue;
      const [bx0, by0, bx1, by1] = o.box;
      if (!overlaps(p.x + 0.02, p.x + s - 0.02, bx0, bx1) || !overlaps(p.y, p.y + s, by0, by1)) continue;
      const tol = Math.abs(p.vy) * DT + 0.06;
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
      if (!KINDS[o.k].solid) continue;
      const b = o.box;
      if (overlaps(ix0, ix1, b[0], b[2]) && overlaps(iy0, iy1, b[1], b[3])) { p.dead = 'wall'; return; }
    }
  }
  function spiderZip(lvl, p) {
    // zip to the nearest surface in the other direction, then gravity flips
    const s = size(p), up = -down(p);
    let target = null;
    for (const o of lvl.near(p.x - 1, p.x + s + 1)) {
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
        if (o.box) { const b = o.box; if (hx0 < b[2] && hx1 > b[0] && hy0 < b[3] && hy1 > b[1]) { p.dead = 'spike'; return; } }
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
        const b = o.box; if (!(p.x < b[2] && p.x + s > b[0] && p.y < b[3] && p.y + s > b[1])) continue;
        p.used.add(o.id); pad(lvl, p, o); p.hit = { k: o.k, t: run.t };
      } else if (kd.portal) {
        const b = o.box; if (!(p.x < b[2] && p.x + s > b[0] && p.y < b[3] && p.y + s > b[1])) continue;
        p.used.add(o.id); portal(run, lvl, p, o, idx); p.hit = { k: o.k, t: run.t };
      } else if (o.k === 'c') {
        const dx = o.cx - cx, dy = o.cy - cy; if (dx * dx + dy * dy < 0.9) { p.used.add(o.id); run.coins.add(o.coin); }
      }
    }
  }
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
      const ang = [0, 45, 0, -45][o.r & 3] * Math.PI / 180;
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
    const has = new Map(), out = []; for (const o of objs) has.set([o.k, o.x, o.y, o.r || 0, o.a || 0].join(), o);
    for (const o of objs.slice().sort((a, b) => a.x - b.x || a.y - b.y)) {
      const id = (x, y) => [o.k, x, y, o.r || 0, o.a || 0].join(); if (!has.has(id(o.x, o.y))) continue;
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
  const BUILTIN = [{"name":"First Steps","diff":1,"song":"happy","bg":"#2f6bff","ground":"#1d3fa8","speed":1,"data":"^,22,0;s,37,0;^,51,0;B,53,0+9;s,62,0;B,64,0+13;s,77,0;s,90,0;^,104,0;B,106,0+9;s,115,0;B,117,0+2;^,131,0;B,132,0+10;c,141,3;s,142,0;^,157,0;s,171,0;m1,180,1,0,7;q,202,8;w,207,0;B,211,0;B,211,9;w,214,1;/,223,0,3;/,223,1;^,223,9,2;/,224,0,2;/,224,1,1;s,226,0;^,226,9,2;^,228,0;^,228,9,2;^,232,0;/,232,7,3;/,232,8;^,232,9,2+2;s,233,0;/,233,7,2;/,233,8,1;^,236,0+2;^,236,9,2+2;q,243,9;w,247,1;w,251,9;B,260,0+15;B,260,8+6;B,260,9+15;B,263,7+3;c,268.5,4;B,272,1+3;m0,279,1,0,7;^,292,0;B,294,0+9;s,303,0;B,305,0+13;^,318,0;B,319,0+10;B,319,1+10;s,329,0;B,330,0+13;B,330,1+13;s,344,0;^,357,0;B,359,0+9;^,368,0;^,382,0;c,396,2;^,397,0;s,412,0;B,413,0+3;^,428,0;B,430,0+9;s,439,0;s,453,0;B,455,0+8;^,463,0"},{"name":"Bounce Town","diff":1,"song":"menu","bg":"#ff4fa8","ground":"#a52a6d","speed":1,"data":"^,8,0;s,23,0;s,38,0;B,40,0+9;s,49,0;B,50,0+9;B,50,1+9;s,59,0;B,61,0+2;B,61,1+2;^,63,0;s,76,0;s,90,0;^,105,0;B,107,0+9;^,116,0+13;B,118,1+9;py,140.5,0;B,145,2+3;B,147,0*2;s,161,0;B,163,0+10;py,171.5,1;s,175,0;c,189.5,2;^,190,0;py,204.5,0;^,208,0;py,221.5,0;^,224,0;s,225,0;B,225,3+13;^,226,0;s,227,0;^,228,0;s,229,0;^,230,0;s,231,0;^,232,0;s,233,0;^,234,0;s,235,0;^,236,0;s,237,0;^,238,0;s,239,0;B,239,4+3;^,240,0;s,241,0;^,242,0;s,243,0;^,244,0;m1,251,1,0,7;^,260,0+3;^,260,9,2+4;s,263,0;^,264,0+2;s,264,9,2;^,265,9,2;s,266,0;^,267,0+2;B,273,0+6;B,273,1+6;/,273,2,1;^,274,2;/,274,9,3;B,275,9+6;^,278,2;^,278,8,2;B,286,0+7;^,287,1;^,290,1;^,290,7,2;B,290,8+3;B,290,9+3;^,292,1;^,292,7,2;^,297,0;^,297,9,2;^,298,7,2+4;B,298,8+4;B,298,9+4;^,304,9,2+2;^,305,0;^,306,7,2+2;B,306,8+2;^,306,9+2;^,308,0+3;^,308,9,2+3;^,314,0;^,314,9,2;B,323,0*3;B,327,0+3;B,327,1+3;B,327,9+2;B,333,0*4;B,334,0*4;B,335,0*5;m0,343,1,0,7;c,355.5,2;oy,357.5,2;oy,360.5,4.5;oy,364.5,6;oy,385,2;oy,388,4.5;s,405,0+13;oy,406,2;oy,409,4.5;oy,411.5,7;s,430,0;s,445,0+13;oy,446.5,2;oy,449.5,4.5;oy,452,7;^,471,0+12;oy,472,2;oy,474.5,5;oy,477,7;py,494.5,0;^,497,0;oy,497,5;s,498,0;^,499,0;s,500,0;^,501,0;c,501.5,5.5;s,502,0;s,515,0;py,530.5,0;^,533,0+11;oy,534,5;oy,537.5,6.5;^,557,0;s,570,0;s,585,0+9;oy,587,1.5;oy,590,4;B,594,0*5;B,595,0*5;^,597,0"},{"name":"Roll Call","diff":2,"song":"office","bg":"#e0a020","ground":"#8f6210","speed":1,"data":"/g,9,0;B,11,0+3;/g,14,0,1;/,23,0;B,24,0+4;/g,28,0,1;^,39,0+2;B,41,0+10;^,51,0;s,52,0;B,52,1+3;B,54,0;s,55,0;/,67,0;B,68,0+5;/,68,1;B,69,1+2;/g,71,1,1;/g,73,0,1;/g,82,0;/,93,0;B,94,0+7;/,94,1;B,95,1+5;/,100,1,1;/,101,0,1;/,111,0;B,112,0+3;/g,115,0,1;^,124,0;B,125,0+3;B,125,1+3;^,128,0;m2,135,1,0,7;B,149,2+2;B,149,3+7;^,162,5,2;B,162,6*2;^,167,6,2;B,167,7;B,171,0*2;^,171,2;B,176,0;^,176,1;^,184,5,2;B,184,6*2;s,188,0;B,193,0;^,194,0;B,195,0;^,196,0;^,198,0;B,199,0;c,199,7;^,200,0;B,201,0;^,202,0;B,203,0;^,208,7,2;B,209,7;^,210,7,2;B,211,7;^,212,7,2;B,215,0;^,220,0+7;^,227,3,2+2;B,227,4+2;^,227,5+2;^,229,0+3;^,233,7,2+4;^,242,6,2+2;B,242,7+2;gN,251,1,0,7;m0,258,1,0,7;op,269.5,2;^,283,0+10;op,284,2.5;op,286,3.5;op,288,5;^,305,0+12;oy,307,2;op,309.5,4.5;op,312.5,5.5;s,329,0+11;op,330.5,2.5;op,332.5,3.5;op,335,4.5;m1,346,1,0,7;^,355,9,2;/,356,6,3;/,356,7;/,357,6,2;/,357,7,1;^,359,9,2+3;s,361,0;s,363,0;^,363,9,2;s,366,0;^,366,9,2;B,372,0;B,372,8*2;c,377,7;B,379,0*5;B,385,0+3;B,385,1+2;B,386,9+2;B,387,8;B,394,0+4;B,394,1;/,394,2,1;B,394,9+15;/,395,1,1;/,395,8,3;B,396,8+11;/,397,7,3;/,398,0,1;B,398,7+7;^,399,6,2;/,400,6,3;B,401,6+2;^,402,5,2;/,403,6,2;/,405,7,2;/,407,8,2;B,413,0+4;B,413,1+4;B,413,2+4;B,413,3+4;/,414,4;B,415,4+2;^,416,5;^,422,0;^,422,9,2;^,426,0;^,426,7,2;B,426,8*2;^,428,7,2;B,428,8*2;B,433,0;^,433,1;^,433,9,2;m2,441,1,0,7;^,451,7,2+3;w,452,5;B,453,4+2;B,453,5+14;^,457,0+3;^,467,7,2+3;w,471,4;^,476,0;s,481,0+3;q,482,2;s,485,0+7;q,487,2;/,489,7,3;/,490,6,3;B,490,7+6;q,491,2;B,491,6+4;s,493,0+2;/,495,6,2;s,496,0+5;q,496,2;/,496,7,2;q,500,3;s,503,0+4;s,507,7,2;m0,513,1,0,7;py,522.5,0;^,525,0+2;^,540,0;B,541,0+8;B,541,1+8;^,549,0;c,549,4.5;B,550,0+8;B,550,1+8;B,550,2+8;s,558,0+2;B,573,0+4;py,587.5,0;^,590,0+2;^,605,0+2;s,621,0;op,621,2.5;^,637,0+2;py,651.5,0;s,654,0+2"},{"name":"Sky Hopper","diff":2,"song":"rpg","bg":"#18b8c9","ground":"#0d6f7a","speed":1,"data":"^,8,0;^,22,0;B,24,0+9;py,31.5,1;^,34,0+7;oy,35,6;^,51,0+2;py,65.5,0;^,68,0;B,69,0*4;^,70,0;B,70,3+11;s,71,0;B,72,0*3;^,73,0;B,75,0+4;B,75,1*2;B,78,1*2;^,79,0+6;s,97,0;B,99,0+3;/,113,0;B,114,0;/,115,0,1;/,123,0;^,125,0+9;oy,126.5,2;op,129.5,4.5;^,146,0;^,161,0;^,175,0+2;m3,184,1,0,7;B,206,0+14;B,206,1+14;B,206,2+14;B,213,3+7;B,214,4+6;B,216,5+4;^,224,0;B,225,0*3;^,225,3;^,226,0+2;s,228,0+2;c,229.5,6.5;B,230,0;^,230,1;^,231,0+4;^,232,9,2+6;B,235,0;^,235,1;^,236,0+2;B,242,0+8;^,242,9,2+2;^,243,1;/,244,1;s,244,9,2;/,245,1,1;^,245,9,2;s,246,9,2;^,247,1;^,247,9,2;/,248,1;/,248,8,2;B,248,9;B,249,1;/,249,2;/,249,9,2;^,250,0+5;B,255,0+7;B,255,1+7;B,255,2+7;B,255,3+7;/,256,4;/,257,4,1;^,258,4;/,260,4;B,261,4;^,261,5;s,266,0;s,266,9,2;^,267,0+7;^,267,9,2+4;s,271,9,2;^,272,9,2+2;B,273,1;^,273,2;s,274,0;^,275,0+3;s,278,0;^,279,0+6;^,289,0;B,290,0*5;^,291,0+6;B,297,0+2;B,297,1+2;^,299,0+2;s,299,9,2+2;s,301,0;^,301,9,2+2;^,302,0+3;s,303,9,2+2;B,305,0;B,305,8*2;^,306,0+2;^,306,9,2+2;m0,312,1,0,7;pp,325.5,0;B,337,0+3;B,337,1+3;pp,351.5,0;B,354,0+9;pp,361.5,1;s,364,0;pp,377.5,0;s,388,0+2;pp,400.5,0;B,403,0+8;pp,410.5,1;^,413,0;B,414,0+8;pp,420.5,1;^,423,0;^,436,0+2;c,436,2.5;B,438,0+3;m2,448,1,0,7;s,455,7,2+7;q,456,4;B,459,5+2;B,459,6+10;s,463,0+2;s,463,7,2+7;s,466,0+4;q,466,2;B,467,1+5;B,467,2+2;^,481,3,2+3;B,481,4+3;B,481,5+3;^,481,6+3;^,486,7,2;^,489,0+3;^,493,0+3;^,503,6,2+2;B,503,7+2;^,507,6,2+2;B,507,7+2;B,512,0+2;^,512,1+2;B,517,0+2;^,517,1+2;B,517,3+11;B,517,4+3;B,522,0+2;^,522,1+2;gN,534,1,0,7;m3,543,1,0,7;^,552,0+2;^,552,9,2+5;B,553,2+4;s,554,0+2;^,556,0+2;s,558,0;^,559,0+7;B,559,3+4;^,570,0+2;B,572,0*5;^,572,5;s,573,0;^,574,0+2;B,576,0*3;^,576,3;^,577,0;s,578,0;B,579,0*2;^,579,2;^,580,0+2;B,582,0;^,582,1;s,582,9,2;^,583,0;^,583,9,2+3;s,584,0;B,585,0;^,585,1;^,586,0+3;B,586,9+3;^,593,0+9;w,599,5;s,602,0;^,603,0+2;s,605,0+2;^,607,0+4;B,615,0+14;B,615,1+14;B,615,2+14;B,615,3+9;B,617,4+6;B,628,3;m0,635,1,0,7;c,635,5.5;/g,649,0;B,651,0+2;/g,651,1;^,653,0+7;oy,655,2;^,672,0+2;B,673,1+9;B,675,0;q,676,0;B,678,0;pp,680.5,2;B,681,0;q,683,0;pp,694.5,0;B,697,0+8;pp,704.5,1;oy,706,3.5;^,708,0;pp,723.5,0;^,726,0+14;oy,726,2;B,730,2+13;pp,741.5,3;B,744,0;^,758,0"},{"name":"Upside Town","diff":2,"song":"mystery","bg":"#2f8fd0","ground":"#174f7a","speed":1,"data":"^,8,0;B,9,0+8;q,17,0;B,18,0+7;B,18,1+7;B,18,2+7;^,25,0+2;^,40,0+2;^,55,0;s,56,0;pp,67.5,0;^,78,0;s,79,0;B,79,1+9;^,80,0;s,81,0;^,82,0;s,83,0;^,84,0;pp,86.5,2;^,89,0;^,103,0+6;oy,104.5,2;/g,122,0;B,124,0+2;/g,124,1;s,126,0+2;B,132,6+29;ob,140.5,2.5;gN,144,1,0,7;B,149,7+86;^,156,0;s,157,0;ob,157,2.5;^,158,0;s,159,0;^,160,0;s,161,0;^,162,0;s,163,0;^,164,0;s,165,0;^,166,0;s,167,0;^,168,0;s,169,0;^,169,6,2;^,170,0;ob,170,3.5;s,170,6,2;^,171,6,2;s,172,6,2;^,173,6,2;s,174,6,2;^,175,6,2;s,176,6,2;^,177,6,2;s,178,6,2;^,179,6,2;s,180,6,2;^,181,6,2;s,182,6,2;^,183,0;^,183,6,2;s,184,0;s,184,6,2;ob,184.5,2;^,185,0;s,186,0;^,187,0;s,188,0;c,188,6;^,189,0;s,190,0;^,191,0;s,192,0;^,193,0;s,194,0;^,195,0;s,196,0;^,197,0;s,198,0;s,198,6,2+16;^,199,0;ob,199.5,4;s,212,0+7;ob,213,2.5;gN,217,1,0,7;s,219,6,2;m1,225,1,0,7;gF,231,1,0,7;B,254,0*2;^,254,2;B,255,9+13;B,259,0;^,259,1;B,262,8+6;B,263,7+5;B,264,6+4;B,266,5+2;gN,273,1,0,7;B,282,0+18;B,282,1+15;B,282,2+6;B,282,3+3;B,291,9+9;B,294,8+6;s,304,0;^,304,9,2+4;^,305,0+7;^,306,8,2;s,308,9,2+2;^,310,9,2;B,311,1*2;^,311,3;s,312,0;^,313,0+5;s,318,0;m0,324,1,0,7;B,327,6+39;pb,336.5,0;pb,349.5,5,2;B,353,7+78;pb,360.5,0;c,361,3;^,363,0;s,364,0;^,365,0;s,366,0;^,367,0;s,368,0;^,369,0;s,370,0;^,371,0;pb,373.5,6,2;^,376,6,2+9;pb,386.5,0;^,389,0;s,390,0;^,391,0;s,392,0;^,393,0;s,394,0;^,395,0;s,396,0;^,397,0;s,398,0;^,399,0;s,400,0;^,400,6,2+2;^,401,0;s,402,0;^,403,0;s,404,0;^,405,0;s,406,0;^,407,0;s,408,0;^,409,0;s,410,0;^,411,0;s,412,0;pb,414.5,6,2;m2,421,1,0,7;^,429,6,2+2;gF,431,1,0,7;B,439,0+2;^,439,1+2;^,445,6,2+2;B,445,7+2;^,450,6,2+2;B,450,7+2;gF,452,1,0,7;B,466,0*3;^,466,3;B,469,0;^,469,1;/g,470,7,3;/g,472,6,3;B,472,7+8;B,474,0*3;^,474,3;B,474,6+5;s,475,0;s,477,0;B,478,0*3;^,478,3;s,479,0+2;/,479,6,2;/,480,7,2;B,481,0*2;^,481,2;s,482,0;s,484,0;B,485,0*3;^,485,3;s,486,0+3;s,489,7,2;m0,495,1,0,7;B,495,7+142;^,503,6,2+2;s,505,0+43;ob,506,2.5;/,519,6,3;c,520,4.5;/,520,5,3;B,520,6+5;B,521,5+2;/g,523,5,2;/g,525,6,2;/g,534,6,3;/g,536,5,3;B,536,6+6;B,538,5+3;/,541,5,2;/,542,6,2;gN,546,1,0,7;^,548,6,2;^,558,0+26;B,558,6;ob,559,2.5;/g,572,6,3;/g,574,5,3;B,574,6+2;^,576,6,2+2;pb,585.5,6,2;^,588,6,2;s,589,6,2;^,590,6,2;s,591,6,2;^,592,6,2;s,593,6,2;^,594,6,2;s,595,6,2;^,596,6,2;s,597,6,2;^,598,6,2;/g,599,0;s,599,6,2;^,600,6,2;B,601,0+2;/g,601,1;s,601,6,2;^,602,6,2;^,603,0;s,603,6,2;^,604,6,2;B,605,0+10;s,605,6,2;^,606,6,2;s,607,6,2;^,608,6,2;s,609,6,2;^,610,6,2;s,611,6,2;^,612,6,2;s,613,6,2;^,614,6,2;^,615,0+6;ob,615.5,3.5;gN,619,1,0,7;^,621,6,2"},{"name":"Zig Zag","diff":3,"song":"chase","bg":"#7d3cff","ground":"#4a1fa6","speed":1,"data":"^,8,0;s,9,0;op,9,2;^,10,0;B,23,5+4;^,24,0;B,25,0+8;B,25,1+8;q,30,6;py,31.5,2;^,34,0;B,35,0+12;B,35,1+12;B,35,2+12;B,35,3+12;B,35,4+12;B,35,5+12;w,36,9;B,47,11+3;B,48,0+2;q,58,3;^,63,0;B,64,0+3;B,64,1+3;w,64,5;^,67,0;q,75,3;/g,78,0;^,81,0+3;op,82,1;py,91.5,0;^,94,0;s,95,0;B,95,3+12;^,96,0;s,97,0;^,98,0;s,99,0;^,100,0;s,101,0;^,102,0;s,103,0;^,104,0;s,105,0;^,106,0;s,107,0;^,108,0;op,108.5,6.5;s,109,0;^,110,0;s,111,0;^,112,0;s,113,0;B,117,3+3;py,125.5,0;^,128,0+10;oy,129.5,4.5;op,132.5,7;^,133,10,2+2;B,133,11+2;m4,144,1,0,7;^,166,0+3;/,166,7,2;B,166,8+24;B,166,9+24;/,167,7,3;/,168,6,3;B,168,7+4;s,169,0;/,169,5,3;B,169,6+2;^,170,0+5;/,170,5,2;/,171,6,2;/,172,7,2;s,175,0;/,175,7,3;^,176,0;B,176,7+10;s,177,0;^,178,0+4;/,178,6,3;c,179,3;/,179,5,3;B,179,6+6;/,180,5,2;^,181,5,2;/,182,5,3;^,183,4,2;B,183,5;/,184,5,2;s,185,0;/,185,6,2;B,186,0+4;/,186,1;/,186,7,2;B,187,1+2;/,187,2;/,188,2,1;/,188,7,3;/,189,1,1;/,189,6,3;B,189,7;^,194,0+2;^,194,9,2+11;q,195,7;q,196,0;^,197,0;q,197,7;q,198,0;s,199,0+2;q,199,8;q,200,1;^,201,0;q,201,7;s,202,0;q,202,1;^,203,0+5;q,203,8;q,204,2;q,205,9;q,206,2;^,206,9,2;^,212,0+3;^,212,9,2+4;s,215,0+2;s,216,9,2;^,217,0+2;^,217,9,2;s,218,9,2;s,219,0;^,219,9,2+4;B,220,0+13;B,220,1+2;B,220,2;/,220,3,1;/,221,2,1;/,222,1,1;/,223,1;s,223,9,2;B,224,1+9;/,224,2;^,224,9,2+2;B,225,2+8;/,225,3;B,226,3+7;/,226,4;B,227,4+5;/,227,5;B,228,5;/,229,5,1;^,231,9,2+2;/,232,4,1;B,237,0;/,237,5,2;B,237,6+19;B,237,7+19;B,237,8+19;B,237,9+19;/,238,0,1;/,239,5,3;/,240,4,3;B,240,5+15;B,241,4+13;/,254,4,2;/,255,0;/,255,5,2;^,260,0;B,261,0*5;B,262,0*5;B,263,0*4;^,264,0+5;^,264,9,2;s,265,9,2;^,266,9,2;s,267,9,2;^,268,9,2+2;B,269,0+3;B,269,1+3;B,269,2+3;B,270,3+2;B,271,4;^,272,0+6;^,274,9,2+4;B,278,0*2;B,278,8*2;m0,283,1,0,7;B,288,7+110;s,295,6,2+23;/g,299,0;^,301,-1,2;B,301,0+11;/g,301,1;B,303,1+7;/g,303,2;^,304,-1,2+3;B,305,2+3;/g,308,2,1;^,310,-1,2;/g,310,1,1;/g,312,0,1;pb,319.5,0;^,322,0;s,323,0;^,324,0;s,325,0;^,326,0;s,327,0;^,328,0;s,329,0;^,330,0;s,331,0;^,332,0;s,333,0;^,333,6,2+20;ob,333.5,3.5;c,345,2;^,346,0+2;B,348,0+3;B,357,6+3;pb,361.5,0;s,364,0+19;s,375,6,2+2;gN,381,1,0,7;^,383,6,2;m3,389,1,0,7;^,398,0+2;^,398,9,2+2;B,400,0*3;^,400,3;s,400,9,2;s,401,0;^,402,0;B,403,0*3;^,403,3;s,404,0+2;^,406,0+2;s,408,0;B,408,9;^,413,0+3;B,413,8+18;B,413,9+19;^,415,7,2;B,416,0;^,417,0;s,418,0;^,418,7,2;^,419,0+5;B,420,7+5;s,424,0;^,424,6,2;^,425,0+6;^,427,7,2;B,431,0;^,436,0+5;s,441,0+2;^,443,0+9;^,443,2,2+2;B,443,3+2;^,443,4+2;^,449,9,2+2;s,451,9,2;s,452,0+2;^,452,9,2+3;^,454,0;B,459,0+15;B,459,1+15;/,459,2;^,459,9,2+2;B,460,2+14;/,460,3;B,461,3+13;/,462,4;B,463,4+11;^,464,5;/,467,5;B,468,5+6;^,468,6;^,470,6;m4,479,1,0,7;/,488,3,2;B,488,4*6;/,489,0;/,489,4,2;B,489,5*5;B,490,0+5;/,490,1;/,490,5,2;B,490,6*4;B,491,1+3;/,491,2;/,491,6,2;B,491,7+9;B,491,8+11;B,491,9+11;B,492,2;/,493,2,1;/,494,1,1;/,494,6,3;/,495,0,1;c,495,3;/,495,5,3;B,495,6+4;/,496,4,3;B,496,5+2;/,497,4,2;/,498,0;/,498,5,2;B,499,0+3;/,499,1;/,499,6,2;B,500,1+2;/,500,2;/,500,7,2;B,501,2;/,501,3;^,506,0+2;/,506,9,2;B,508,0*3;^,508,3;/,508,9,3;s,509,0;/,509,8,3;B,509,9+11;^,510,0+6;/,510,7,3;B,510,8+3;B,511,7;/,512,7,2;/,513,8,2;q,514,3;s,516,0;/,516,8,3;^,517,0+3;/,517,7,3;B,517,8+3;/,518,6,3;B,518,7+2;/,519,5,3;B,519,6;s,524,9,2;q,525,5;^,525,9,2;s,526,9,2;q,527,5;^,527,9,2+4;q,529,4;^,531,0;q,531,6;s,531,9,2+2;q,532,0;q,533,6;^,533,9,2+4;q,537,4;s,537,9,2;^,538,9,2;/,543,4,3;B,543,5+7;B,543,6+10;B,543,7+10;B,543,8+10;B,543,9+10;/,544,3,3;B,544,4+5;/,545,3,2;/,549,4,2;/,550,0;/,550,5,2;B,551,0;/,552,0,1;/,552,5,3;^,553,9,2+3;^,556,0+5;s,556,9,2;^,557,9,2+3;/,560,8,3;B,560,9+2;s,561,0;/,561,8,2;^,562,0;/,562,9,2;B,567,0+2;B,567,1;/,567,6,3;B,567,7+8;B,567,8+9;B,567,9+19;/,568,1,1;B,568,6+6;/,569,0,1;/,569,5,3;/,570,4,3;B,570,5+3;B,571,4;/,572,4,2;/,573,0;/,573,5,2;B,574,0+12;/,574,1;/,574,6,2;B,575,1+11;/,575,2;/,575,7,2;B,576,2+10;/,576,3;/,576,8,2;B,577,3+5;/,577,4;B,578,4;/,579,4,1;/,579,8,3;B,580,8+6;/,582,3,1;/,583,7,3;B,584,7+2;m0,590,1,0,7"},{"name":"Shrink Ray","diff":3,"song":"office","bg":"#d048b8","ground":"#7a1f6a","speed":1,"data":"w,4,3;pp,6.5,0;B,9,0+15;oy,9,2;B,12,1+12;B,12,2+12;B,12,3+12;^,15,6,2+3;B,15,7+3;q,21,7;s,24,0+11;oy,25,6.5;oy,27.5,9;w,37,3;B,46,5+5;pp,46.5,0;^,49,0;^,57,4,2+5;B,57,5+5;^,59,0+2;w,66,3;w,72,3;/g,74,0;B,76,0+2;/g,76,1;s,78,0+2;B,80,0+7;w,82,5;^,87,0+11;oy,89,3;w,90,8;oy,92,5;q,96,11;w,101,3;/,110,0;B,111,0+7;/,111,1;^,112,-1,2;B,112,1+4;^,112,5,2+2;B,112,6+2;^,114,-1,2;/g,116,1,1;^,117,-1,2;/g,118,0,1;zM,126,1,0,7;B,134,0+9;B,144,0+2;B,144,1+2;^,157,0;^,167,0;B,168,0+7;^,175,0+2;B,177,0+7;q,184,0;^,198,0;c,198,1.5;^,209,0;^,217,0;^,226,0;^,234,0;B,235,0+2;zN,243,1,0,7;m1,246,1,0,7;zM,251,1,0,7;zN,273,1,0,7;B,282,0+8;B,282,1+8;B,282,2+8;B,282,3+6;^,283,9,2;^,285,9,2;s,286,9,2+2;/,288,3,1;^,288,9,2+2;zM,295,1,0,7;B,305,0*3;B,305,9;B,310,0*3;B,310,7*3;B,316,0*4;B,316,9+2;B,317,0*4;^,322,0+2;^,322,9,2;/,323,1,3;/,323,2;/,323,8,3;/,323,9;/,324,1,2;/,324,2,1;/,324,8,2;/,324,9,1;s,325,0+2;^,325,9,2+2;^,327,0+3;/,327,1,3;/,327,2;/,327,8,3;/,327,9;/,328,1,2;/,328,2,1;/,328,8,2;/,328,9,1;^,329,9,2;/,330,7,3;/,330,8;^,331,0;/,331,7,2;/,331,8,1;^,331,9,2+2;^,334,9,2;s,335,9,2;/,337,4,3;/,337,5;^,337,9,2;/,338,4,2;/,338,5,1;^,339,9,2;^,341,9,2;zN,347,1,0,7;m2,353,1,0,7;zM,360,1,0,7;c,371.5,2;^,372,0;^,374,1,2+2;B,374,2+2;^,374,3+2;B,379,2+10;B,379,3+2;^,383,7,2+3;B,387,5+2;B,387,6+4;w,395,2;^,398,0+5;w,400,4;w,409,4;^,413,7,2+4;B,414,3+2;B,415,4+10;w,416,5;w,423,5;zN,430,1,0,7;m3,433,1,0,7;zM,439,1,0,7;B,449,0+14;B,449,1+14;B,449,2+14;B,449,3+14;B,449,4+14;/,449,5,1;/,451,5;B,452,5+11;/,454,6;B,455,6+3;/,458,6,1;/,459,6;B,460,6+3;^,467,0+2;^,468,9,2+6;B,469,0*3;^,469,3;^,470,0+2;s,472,0;B,473,0*3;^,473,3;^,474,0+3;s,477,0;^,478,0;^,483,0;s,484,0;^,485,0;s,486,0+2;^,488,0+2;B,490,0+8;B,490,1+8;B,490,2+6;B,490,3+5;B,490,4+4;/,490,5,1;^,492,5;/,494,4,1;/,495,3,1;/,496,2,1;/,496,9,3;/,497,8,3;B,497,9;^,502,0;^,502,9,2;B,503,0*2;B,503,8*2;^,504,0+3;^,504,9,2+5;s,507,0;^,508,0;B,509,0+3;B,509,1+3;B,509,2+3;B,509,9+3;B,510,3+2;s,512,0;^,512,9,2+12;^,513,0;s,514,0;^,515,0+3;B,518,0*5;B,519,0*4;^,520,0+4;zN,529,1,0,7;c,534.5,7;m0,535,1,0,7;zM,544,1,0,7;w,553,4;^,554,0;^,562,0+3;oy,562.5,1.5;q,563,6;B,574,2+2;/,579,0;^,580,-1,2+2;B,580,0+2;/,580,1;B,581,1;/,581,2;^,582,0+3;B,596,4+4;^,598,0;B,606,4+2;^,608,0+13;op,609,1.5;B,611,1+7;py,632.5,0;^,635,0;s,636,0;zN,642,1,0,7"},{"name":"Metal Legs","diff":3,"song":"battle","bg":"#ff7a1a","ground":"#a8480a","speed":1,"data":"q,4,3;^,7,0+2;/g,22,0;B,24,0+8;/g,24,1;B,26,1+4;^,29,-1,2;/g,30,1,1;q,30,5;/g,32,0,1;^,40,0;s,41,0;^,52,0+2;w,60,3;^,66,0+2;B,69,5+4;/,81,0;^,82,-1,2;B,82,0+10;/,82,1;B,83,1+7;/,83,2;B,84,2+4;/g,88,2,1;B,89,6+5;^,90,-1,2;/g,90,1,1;/g,92,0,1;q,96,3;^,103,0;B,104,0+8;q,105,6;^,112,0+6;oy,112.5,3.5;m5,123,1,0,7;B,135,1+3;^,150,0+2;B,153,0*2;s,154,0+2;B,154,1+9;B,156,0;^,157,0;B,159,0;q,160,0+2;B,162,0+4;B,165,1+2;^,166,0;^,178,0;B,179,0+9;^,188,0;s,189,0;^,203,0+2;^,216,0;B,217,0+8;B,226,0+9;^,235,0+18;B,236,2+11;c,245.5,6;B,248,4+2;B,263,0+9;^,272,0;B,273,0+11;^,284,0;B,285,0+9;B,285,1+9;s,294,0;B,295,0*4;B,296,0*4;B,297,0*4;s,298,0+2;m0,306,1,0,7;or,316.5,2.5;or,320,7;or,324.5,11.5;or,347.5,2.5;w,361,5;s,363,0+19;or,364.5,2.5;or,368.5,6.5;or,372,11.5;q,387,3;^,394,0+19;or,395.5,2.5;or,399.5,6.5;or,403.5,11;^,425,0;s,426,0;^,427,0;or,427.5,2;s,428,0;^,429,0;s,430,0;^,431,0;or,431,6.5;s,432,0;^,433,0;s,434,0;or,434.5,11.5;^,435,0;s,436,0;^,437,0;s,438,0;^,439,0;s,440,0;^,441,0;s,442,0;^,443,0;m4,450,1,0,7;zM,454,1,0,7;/,463,0;^,463,9,2;/,464,0,1;s,464,9,2;/,465,0;^,465,9,2+2;B,466,0+4;/,466,1;c,466,7;B,467,1+2;/,467,2;/,467,9,3;/,468,2,1;/,468,9,2;/,469,1,1;^,469,9,2;/,470,0,1;B,470,7*3;B,471,0+7;B,471,1+7;/s,471,2;/s,471,7,2;B,471,9;B,472,2+6;B,472,3+6;/s,472,4;/,472,9,2;B,473,4+5;B,473,5+5;zN,482,1,0,7;B,492,0+12;B,492,1+3;B,492,2+2;/,492,7,2;B,492,8+8;B,492,9+12;/,493,7,3;/,494,2,1;/,494,6,3;B,494,7+5;/,495,1,1;/,495,5,3;B,495,6+3;B,496,5;/,497,1;/,497,5,2;B,498,1+6;/,498,2;/,498,6,2;B,499,2+5;/,499,7,2;/,500,3;/,500,8,2;B,501,3+3;/,502,8,3;B,503,8;zM,508,1,0,7;s,517,0;/,517,9,2;^,518,0+9;q,519,3;/,519,9,3;/,520,9,2;/,523,9,3;/,524,8,3;B,524,9+10;q,525,2;B,525,8+2;s,527,0+2;/,527,8,2;^,529,0+5;/,529,8,3;B,530,8;/,531,8,2;/s,533,7,3;zN,538,1,0,7;m0,543,1,0,7;pr,555.5,0;q,583,5;^,585,0+2;B,592,3+2;pr,599.5,0;^,602,0+3;q,612,3;pr,614.5,0;q,617,0+3;B,619,3+14;^,620,7,2+4;B,620,8+4;B,621,0+4;B,621,1*2;B,624,1*2;^,625,0;s,626,0;B,627,0*3;^,628,0+2;B,630,0*3;q,630,8;pr,631.5,4;^,635,0+3;B,645,3+4;pr,651.5,0;s,654,0+3;pr,669.5,0;^,672,0+2;B,674,3+14;B,675,0*3;^,676,0+2;B,678,0*3;q,679,0+2;c,679,4;B,681,0+4;B,681,1*2;B,684,1*2;^,685,0;s,686,0;^,686,4;B,687,0*3;B,687,4*2;B,688,5+2;^,689,0+3;m5,698,1,0,7;q,707,4;py,708.5,0;^,711,0+2;w,721,4;w,730,3;^,735,0;B,736,0;py,747.5,0;q,750,0+3;B,752,2+12;B,753,0+4;B,753,1;B,754,6+3;B,756,1;^,757,0;s,758,0;B,759,0*2;^,760,0+2;B,762,0*2;py,763.5,3;B,766,0+3;^,770,7,2+5;B,770,8+5;s,782,0+6;oy,783.5,1;B,785,7+2;q,794,3;/g,801,0;B,803,0+6;/g,803,1;B,805,1+2;^,807,-1,2;/g,807,1,1;/g,809,0,1;m0,816,1,0,7"},{"name":"Looking Glass","diff":4,"song":"mystery","bg":"#ff9d2e","ground":"#8a4f0f","speed":1,"data":"^,4,4,2+2;B,4,5+2;^,6,0+2;B,8,0+6;q,9,5;^,14,0;s,15,0;/,25,0;B,26,0;/g,27,0,1;B,29,3+4;py,34.5,0;B,37,0+2;^,52,0;s,53,0;B,57,3+4;/,66,0;q,67,5;^,68,0+11;or,69.5,2;B,74,5+2;/,88,0;B,89,0+2;/,89,1;/,90,1,1;/,91,0,1;py,97.5,0;^,100,0;s,101,0;^,102,0;B,102,2+13;s,103,0;^,104,0;s,105,0;^,106,0;s,107,0;^,108,0;s,109,0;^,110,0;s,111,0;py,113.5,3;^,116,0+3;q,121,5;q,130,3;py,132.5,0;s,135,0+8;or,135.5,5;xR,148,1,0,7;B,171,0+3;xN,180,1,0,7;^,187,0;q,189,5;c,199,1.5;B,199,6+3;^,200,0+47;oy,202,2;B,206,1+7;w,206,7;B,215,1+12;q,215,7;q,220,5;oy,228,4;B,232,4+12;B,235,8+3;q,242,10;^,243,5;m1,253,1,0,7;xR,257,1,0,7;B,265,0+18;B,265,1;B,265,9+7;q,266,8;^,267,1;^,267,7,2;B,267,8+4;B,268,7+2;^,270,1;^,270,7,2;B,272,1+11;B,273,2+8;B,274,3+5;^,275,4;B,276,4+2;q,279,3;^,281,2;B,281,9+2;xN,288,1,0,7;^,297,0+2;^,297,9,2;q,298,9;q,299,0;^,299,9,2;q,300,8;s,301,0;^,301,9,2;q,302,6;s,302,9,2;^,303,9,2+4;q,304,5;^,306,0;^,311,0;^,311,9,2;^,313,0;^,313,9,2;s,314,0;^,315,0;s,316,0;^,316,3,2+2;B,316,4+2;^,316,5+2;^,317,0+2;s,319,0;/,320,0,3;/,320,1;/,321,0,2;/,321,1,1;^,321,9,2+4;^,322,0+3;/,325,0,3;/,325,1;s,325,9,2;/,326,0,2;/,326,1,1;^,326,9,2+8;s,327,0;B,328,0+2;B,328,1+2;^,328,2+2;^,330,0+4;m5,339,1,0,7;s,352,0+2;B,352,5+5;B,354,0+8;w,358,4;pp,360.5,1;^,363,0;q,366,3;pp,375.5,0;c,376,2;B,378,0+10;q,388,0;^,389,0;pp,401.5,0;w,403,6;B,404,0+3;^,416,0+3;^,420,6,2+4;B,420,7+4;pp,432.5,0;^,435,0;B,435,5+3;s,443,0+3;op,443,2;m2,452,1,0,7;xR,454,1,0,7;s,461,7,2+3;s,463,0;s,465,0+7;B,468,2+9;B,468,3+2;^,472,7,2+5;s,473,0+5;q,479,3;s,480,0+6;w,483,4;q,484,4;/g,485,7,3;s,487,0;/g,487,6,3;B,487,7+4;^,488,0+2;/g,489,5,3;B,489,6+2;^,494,0;B,495,0*3;^,495,3;^,496,0+2;B,498,0*2;^,498,2;^,499,0+2;^,502,0+2;^,504,7,2+3;^,507,4,2;B,507,5*3;s,508,7,2+3;B,510,3+2;B,510,4+8;^,511,6,2;B,511,7;s,512,7,2+2;^,513,0;B,514,0;^,514,1;^,514,6,2;B,514,7;s,515,0+3;s,515,7,2+4;xN,523,1,0,7;B,529,4+3;B,529,5+9;^,533,0+5;c,533.5,4;^,540,7,2+7;^,544,4,2+3;B,544,5+3;^,544,6+3;/s,547,0;B,548,0+2;/g,548,1,1;w,548,5;^,548,7,2+4;/g,550,0,1;m3,557,1,0,7;xR,562,1,0,7;^,571,0+4;B,572,2+8;B,575,0*2;^,576,0;s,577,0+2;^,578,9,2+2;^,579,0+2;B,580,3+4;s,581,0;^,582,0+2;s,584,0;^,589,0;s,590,0;B,590,1*3;^,590,4;^,591,0+14;B,594,1*2;^,594,3;B,597,1*2;^,597,3;^,599,9,2+2;s,601,9,2;^,602,7,2;B,602,8;^,602,9,2+3;xN,610,1,0,7;/,618,0;/,619,0,1;/,620,0;q,620,3;B,621,0+6;/,621,1;B,622,1+4;/,622,2;q,622,3;B,623,2+2;/,623,3;/,624,3,1;/,625,2,1;/,626,1,1;q,626,3;/,627,0,1;^,628,0+2;q,628,2;q,630,0;s,630,9,2;^,631,0;^,631,9,2;m0,637,1,0,7"},{"name":"Web Walker","diff":4,"song":"spooky","bg":"#3b2fc9","ground":"#221a80","speed":1,"data":"w,4,5;^,6,0+2;B,13,3+5;/,21,0;^,22,-1,2+4;B,22,0+11;/,22,1;B,22,6+3;B,23,1+8;/,23,2;B,24,2+5;^,27,-1,2;^,29,-1,2;/g,29,2,1;/g,31,1,1;B,31,6+5;/g,33,0,1;B,37,8+84;s,39,7,2+31;/,43,0;B,44,0+3;/,44,1;B,45,1+2;/s,47,0,1;^,54,0+2;^,68,0+17;ob,69,2.5;^,82,7,2+17;ob,84,5;s,97,0+9;ob,98,2.5;gN,103,1,0,7;^,105,7,2;m6,111,1,0,7;B,133,7;^,134,7,2;B,135,7;^,136,7,2;B,137,7;^,138,7,2;B,139,4+3;B,139,5+12;^,140,7,2;B,141,7;^,142,0;^,142,7,2;B,143,0;B,143,7;^,144,0;^,144,7,2;B,145,0;B,145,7;^,146,0;^,146,7,2;B,147,0;B,147,7;^,148,0;^,150,7,2;B,151,7;^,152,7,2;B,153,7;B,157,0;^,158,0;B,159,0;B,160,1+3;B,160,2+2;s,165,7,2+5;q,166,4;s,171,7,2+6;q,172,2;B,172,5+2;B,172,6+8;s,174,0+4;q,176,2;s,179,7,2+3;q,182,3;s,184,7,2;B,191,0+2;^,191,1+2;B,196,0+2;^,196,1+2;c,197,7;^,207,6,2+2;B,207,7+2;B,210,4+2;B,210,5+8;B,213,0+2;^,213,1+2;^,213,6,2+2;B,213,7+2;w,221,2;w,225,3;^,229,0+4;w,229,3;B,232,4+9;B,232,5+3;^,235,0+7;w,236,3;^,238,7,2;w,240,3;^,243,0+2;w,244,2;m0,251,1,0,7;B,251,8+55;oy,262,2;og,265,4.5;oy,282.5,4.5;og,286,2.5;B,293,6+75;^,296,5,2;s,297,5,2;^,298,5,2;^,299,0;s,300,0;oy,300,2.5;^,301,0;s,302,0;og,302.5,5;^,303,0;s,304,0;^,304,5,2;^,305,0;s,305,5,2;s,306,0;^,307,0;s,308,0;^,309,0;s,310,0;^,311,0;s,312,0;^,313,0;s,314,0;^,315,0;s,316,0;^,317,0;s,318,0;^,318,5,2;^,319,0;s,319,5,2;oy,319.5,3;^,320,5,2;s,321,5,2;og,322,0;^,322,5,2;s,323,5,2;s,324,0+2;^,324,5,2;s,325,5,2;^,326,5,2;s,327,5,2;^,328,5,2;s,329,5,2;^,330,5,2;s,331,5,2;^,332,5,2;s,333,5,2;^,334,5,2;s,335,5,2;^,336,5,2;s,337,5,2;^,338,0;^,338,5,2;s,339,0;s,339,5,2;oy,339.5,2;^,340,0;s,341,0;^,342,0;og,342.5,4.5;s,343,0;^,344,0;s,344,5,2+2;s,345,0;^,346,0;s,347,0;^,348,0;s,349,0;^,350,0;gN,350,1,0,7;s,351,0;^,352,5,2;m4,357,1,0,7;/,365,0;^,365,9,2+3;B,366,0;q,366,5+3;/,367,0,1;^,368,0;s,368,9,2;/,369,0;^,369,9,2+4;B,370,0+7;/,370,1;q,370,7;B,371,1+6;/,371,2;B,372,2+5;/,372,3;q,372,8;B,373,3+4;/,373,4;w,373,9;/,374,4,1;q,374,8;s,374,9,2+2;c,374.5,5.5;^,376,9,2;/,381,0,1;/,381,4,3;B,381,5*5;B,382,4*6;/,383,0;/,383,4,2;B,383,5*5;B,384,0+5;/,384,1;/,384,5,2;B,384,6*4;B,385,1+3;/,385,2;/,385,6,2;B,385,7+12;B,385,8+12;B,385,9+12;B,386,2;/,387,2,1;/,387,6,3;/,388,1,1;/,388,5,3;B,388,6+9;/,389,0,1;/,389,4,3;B,389,5+8;B,390,4;/,391,4,2;/,392,0;B,393,0;/,394,0,1;/,394,4,3;B,395,4+2;/,401,0;/,401,9,3;/,402,0,1;/,402,9,2;/,403,0;/,403,9,3;B,404,0+2;/,404,1;/,404,8,3;B,404,9+2;/,405,1,1;/,405,8,2;/,406,0,1;/,406,9,2;^,407,0;^,407,9,2+2;s,408,0;/,409,0;/,409,3,3;/,409,4;/,409,9,3;B,410,0+6;/,410,1;/,410,3,2;/,410,4,1;/,410,9,2;B,411,1+4;/,411,2;B,412,2+2;/,412,3;/,412,4,3;/,412,5;/,413,3,1;/,413,4,2;/,413,5,1;/,414,2,1;/,415,1,1;/,416,0,1;^,417,0;B,422,0+10;B,422,1+8;B,422,2+7;^,422,9,2+3;^,425,3;s,425,9,2;^,426,9,2+4;/,429,2,1;/,430,1,1;/,430,5,3;B,430,6+8;B,430,7+8;B,430,8+8;B,430,9+8;/,431,1;B,431,5+7;^,432,0;s,433,0+2;/,433,4,3;/,434,4,2;^,435,0+3;/,436,4,3;/,437,4,2;m6,443,1,0,7;zM,450,1,0,7;B,457,5+2;B,457,6+7;^,457,7,2+4;w,458,2;s,459,0+3;s,461,7,2+5;w,463,3;q,464,3;w,467,2;q,468,2;B,468,5*2;s,468,7,2+2;s,469,0;B,469,6+3;s,474,0+2;q,475,4;s,477,0+2;q,479,2;^,481,7,2;s,482,7,2+2;^,484,7,2;s,485,7,2+7;^,486,3,2;B,486,4+3;q,486,5;^,486,6+3;/s,487,0;B,487,5+2;B,488,0+3;B,488,1+2;/,490,1,1;/,491,0,1;q,491,5;B,497,2+2;B,497,3+2;^,497,4+2;^,497,6,2+2;B,497,7+2;^,500,7,2;^,505,0;^,508,6,2+2;B,508,7+2;B,510,2+3;B,510,3+3;^,510,4+3;^,512,6,2+2;B,512,7+2;/,514,0;B,514,4+2;B,514,5+2;^,514,6+2;^,514,7,2+2;B,515,0;/,515,1;/s,516,0,1;zN,522,1,0,7;m0,525,1,0,7;B,525,7+144;^,532,6,2+33;^,534,0+3;c,547.5,1.5;^,548,0+3;^,562,0+23;oy,563.5,2.5;og,566,5;^,567,6,2+3;^,582,6,2+18;ob,584.5,4;^,597,0+2;^,604,6,2+6;^,607,0+46;oy,608.5,2;og,611.5,5;^,612,6,2+3;^,628,6,2;s,642,6,2+6;oy,643,4;gN,651,1,0,7;^,653,6,2"},{"name":"Turbo Lane","diff":4,"song":"chase","bg":"#e23b3b","ground":"#8f1f1f","speed":1,"data":"py,6.5,0;q,9,0+2;^,14,2,2+3;B,14,3+3;py,23.5,0;^,24,7,2+2;B,24,8+2;^,26,0+3;oy,26.5,5;B,30,0+7;B,30,1*4;B,31,4+11;B,32,8+3;B,33,1*3;B,36,1*3;q,37,0+2;B,39,0*4;^,40,0+6;B,40,10+2;/,55,0;B,56,0+2;/,56,1;/,57,1,1;/,58,0,1;^,59,0+2;^,73,0+2;B,77,3+4;py,86.5,0;^,89,0;s,90,0;oy,90.5,4.5;^,91,0;s,92,0;^,93,0;s,94,0;or,94,6.5;^,95,0;s,96,0;^,97,0;s,98,0;^,99,0;s,100,0;^,101,0;w,109,3;/s,114,0;B,115,0+2;/g,115,1,1;/g,117,0,1;/,126,0;B,127,0+5;/,127,1;^,128,-1,2+2;B,128,1+3;w,129,4;^,131,-1,2;/,131,1,1;/,132,0,1;v2,138,1,0,7;pr,147.5,0;oy,152.5,5.5;B,158,5+15;pr,171.5,6;^,192,0+2;q,194,5;B,195,0+9;B,212,3+2;B,218,5+4;c,219,1.5;^,220,0+3;^,229,2,2+2;B,229,3+2;w,234,3;^,237,0+2;B,240,0+7;w,242,4;^,247,0;s,248,0;^,249,0;q,258,3;pr,260.5,0;^,263,0;s,264,0;^,264,8,2+3;B,264,9+3;^,265,0;B,266,4+14;B,267,0*4;^,268,0+2;B,269,8+3;B,270,0*4;^,271,0;s,272,0;B,273,0*4;^,274,0+2;B,276,0*4;B,277,0;q,277,8;B,279,0*4;pr,279.5,5;^,282,0+8;q,299,3;s,304,0+3;^,306,4,2+2;B,306,5+2;B,307,0+8;pr,313.5,1;B,316,10+3;^,317,0;s,318,0;B,320,4+2;B,321,0*4;s,323,0+2;m1,332,1,0,7;^,341,0+9;s,341,9,2+2;^,343,9,2;s,344,9,2;^,345,9,2+2;/,346,2,3;/,346,3;/,347,2,2;/,347,3,1;B,348,1*3;^,348,4;/,349,3,3;/,349,4;s,350,0+2;/,350,3,2;/,350,4,1;^,352,0+6;/,352,3,3;/,352,4;/,353,3,2;/,353,4,1;^,357,9,2;^,363,0;w,363,8;^,363,9,2;B,364,0+2;^,364,1+2;^,366,0;^,366,9,2;w,367,2;^,368,0+2;^,368,1,2+2;B,368,2+2;^,368,3+2;s,368,9,2+2;^,371,0+2;^,371,9,2+3;s,373,0;^,374,0;^,374,7,2+4;B,374,8+4;B,374,9+4;s,375,0;q,376,0;^,377,0+2;^,378,9,2+2;w,380,6;^,381,9,2;^,383,9,2+2;^,389,9,2;B,390,6+4;B,390,7*3;s,391,0;^,391,9,2+2;^,392,0;B,393,0+3;^,393,1+2;B,395,1+8;B,395,7+4;^,396,0+2;^,396,6,2;B,396,8*2;^,397,9,2;s,398,0;s,398,9,2;^,399,0;B,399,9+4;q,400,8;^,403,0;q,403,2;^,403,9,2;^,405,0;B,412,0*4;B,413,0*3;w,417,8;B,418,0*2;B,418,7*3;w,422,1;s,428,0;^,428,9,2;^,429,0+2;q,429,1;/,429,8,3;/,429,9;/,430,8,2;/,430,9,1;s,431,0;^,431,9,2+5;^,432,0+3;w,432,7;/,434,6,3;/,434,7;s,435,0;/,435,6,2;/,435,7,1;w,436,0;/,437,7,3;/,437,8;^,438,0+2;/,438,7,2;/,438,8,1;^,438,9,2+2;/,440,0,3;/,440,1;c,440,4.5;w,440,9;/,441,0,2;/,441,1,1;^,441,9,2+2;s,442,0;^,443,0;q,443,9;s,444,0;^,444,9,2+5;^,445,0+4;q,446,4;^,450,0;^,450,9,2;m0,455,1,0,7;ok,473.5,2;ok,489,2.5;^,498,0+2;ok,500,2.5;B,505,3+3;B,512,5+2;^,514,0;B,515,0;ok,517,2;q,523,2;^,526,0+2;ok,529,2;^,543,0;q,544,0;ok,545.5,2;m2,551,1,0,7;xR,555,1,0,7;^,562,7,2+5;B,563,3+2;B,563,4+10;^,567,0+2;^,569,7,2;^,570,0+2;^,570,5,2+2;B,570,6+2;B,570,7+2;^,572,7,2+3;^,577,7,2+7;B,579,2+2;B,579,3+6;^,583,0;xN,589,1,0,7;s,598,0+6;w,599,2;s,605,7,2+9;q,606,4;w,609,5;q,610,5;B,611,4+2;B,611,5+11;^,615,7,2+7;s,616,0+3;s,621,0+2;s,622,7,2;^,623,7,2;xR,629,1,0,7;^,636,7,2+9;q,637,2;/,641,0;B,642,0;/,642,1;q,642,5;^,643,0+6;s,645,7,2+2;^,647,7,2+6;q,651,4;s,653,7,2;^,654,7,2+6;q,656,3;c,659,1.5;s,660,0;s,660,7,2;^,661,0;xN,667,1,0,7;gN,671,1,0,7;v3,680,1,0,7;m0,683,1,0,7;^,697,0+15;op,700,2;oy,703.5,3;B,705,9+2;w,723,2;^,729,0+3;w,740,3;^,744,0;s,745,0;^,746,0;ok,746.5,2.5;B,750,3+3;B,757,4+4;/g,763,0;^,765,-1,2+2;B,765,0+2;/g,765,1;s,768,0+3;^,780,2,2+3;B,780,3+3;^,789,0;s,790,0;B,790,6+3;^,791,0;s,792,0;op,792,2;^,793,0;s,794,0;^,795,0;B,796,0+9;B,796,1+9;^,796,6,2+4;B,796,7+4;^,805,0;s,806,0;^,807,0;^,807,7,2+3;B,807,8+3;s,808,0;op,808,4;^,809,0;s,810,0;^,811,0;s,812,0;^,813,0;s,814,0"},{"name":"Pendulum","diff":4,"song":"mystery","bg":"#21a35b","ground":"#13663a","speed":1,"data":"B,1,7+96;^,2,6,2;s,3,6,2;^,4,6,2;s,5,6,2;^,6,0+2;^,6,6,2;s,7,6,2;^,8,6,2;s,9,6,2;^,10,6,2;s,11,6,2;^,12,6,2;s,13,6,2;^,14,6,2;s,15,6,2;^,16,6,2;s,17,6,2;^,18,6,2;s,19,6,2;^,20,0+61;^,20,6,2;oy,21,2.5;s,21,6,2;og,24,4.5;s,25,6,2+3;^,41,6,2;/s,55,5,3;B,56,5+5;B,56,6+7;/g,61,5,2;/g,63,6,2;/,71,6,3;/,72,5,3;B,72,6+3;B,73,5+2;/s,75,5,2;gN,79,1,0,7;^,81,6,2;B,84,8+65;op,90.5,2.5;s,91,0+28;og,92.5,3.5;^,97,7,2;s,110,7,2+24;oy,111.5,5;og,114,2.5;^,131,0+2;m7,138,1,0,7;^,158,0+7;s,159,9,2;^,160,9,2+6;^,164,1,2+3;B,164,2+3;^,164,3+3;s,165,0;^,166,0+7;B,177,0+5;B,177,1+3;B,177,2+2;/,177,3,1;/,179,2,1;/,180,1,1;^,181,9,2+3;/,182,0,1;s,183,0;s,186,0;q,186,7;^,186,9,2;/,187,0;B,188,0+10;/,188,1;B,189,1+9;/,189,2;B,190,2+8;/,190,3;^,190,9,2;B,191,3+7;/,191,4;B,192,4+6;/,194,5;B,195,5+2;/,195,6;/,196,6,1;/,197,5,1;B,202,0+2;B,202,1;^,202,9,2+2;s,206,9,2;^,207,9,2;^,209,9,2+5;^,211,0;w,211,6;B,212,0+6;c,212.5,3;w,215,7;s,215,9,2+3;^,218,0;^,218,9,2;w,219,7;s,226,9,2+3;/,227,6,3;/,227,7;/,228,6,2;/,228,7,1;^,229,9,2+3;^,230,0+2;^,234,0;^,234,9,2+3;s,235,0;/,235,1,3;/,235,2;^,236,0;/,236,1,2;/,236,2,1;s,237,0;B,242,0+10;B,242,1+3;B,242,2;^,244,2;^,244,8,2;B,244,9+20;B,246,8+18;B,248,7+16;^,249,1;^,249,6,2;^,255,5,2;B,255,6+9;B,256,5+8;^,260,3,2;B,260,4+4;^,263,3,2;B,268,7+3;B,268,8+10;B,268,9+10;^,269,6,2;/,271,7,2;^,272,0;^,275,7,2;^,277,0;/,277,7,3;gN,286,1,0,7;gN,291,1,0,7;m5,294,1,0,7;zM,300,1,0,7;B,309,5+3;^,310,0;^,315,2,2+2;B,315,3+2;/,318,0;^,319,0+3;B,322,0+2;B,332,5+3;^,333,0+2;^,341,0+2;zN,349,1,0,7;/s,356,0;B,357,0*2;/s,358,0,1;w,358,5;^,365,0;q,366,4;/,373,0;B,374,0+5;/,374,1;^,375,-1,2;B,375,1+3;/,375,2;B,376,2;/,377,2,1;B,377,6+3;/,378,1,1;/,379,0,1;s,388,0+2;m6,396,1,0,7;q,404,5;c,404,7;s,405,0+3;^,408,0+2;B,408,4+8;B,408,5+2;s,410,0+8;^,414,1,2+3;B,414,2+3;^,414,3;q,415,3;^,416,3;q,420,4;s,422,7,2+5;q,427,5;/s,428,0;B,429,0+4;B,429,1+4;s,429,7,2+2;q,432,4;/s,433,0,1;s,433,7,2+2;^,439,7,2+2;^,443,7,2+5;/g,447,0;/g,449,0,1;^,449,7,2+7;^,458,0+3;m7,467,1,0,7;zM,472,1,0,7;B,481,0+15;B,481,1+11;B,481,2+7;B,481,3+6;B,481,4+5;B,481,5+4;s,489,9,2+2;w,490,7;^,491,6,2;B,491,7*3;^,492,9,2+2;^,495,9,2;/,500,0;/,500,9,3;/,501,0,1;/,501,9,2;/,502,0;B,503,0+2;/,503,1;/,504,1,1;s,504,9,2;/,505,0,1;B,507,0+6;B,507,1+5;B,507,2+4;B,507,3+3;/,507,4,1;/,510,3,1;/,510,9,3;/,511,2,1;/,511,9,2;/,512,1,1;/,512,7,3;B,512,8+10;B,512,9+10;/,513,0,1;/,513,6,3;B,513,7+9;/,514,5,3;B,514,6+8;/,515,4,3;B,515,5+7;B,516,4+6;/,517,3,3;B,518,3+3;/,521,3,2;B,527,0*3;B,527,8*2;B,530,0*4;B,530,9+2;B,531,0*4;w,534,9;B,535,0+2;B,535,1;B,535,8+2;B,535,9+2;B,536,7;B,541,5*5;^,544,7,2+3;B,544,8+3;^,544,9+2;B,546,0*3;B,546,9;^,553,0;^,553,9,2;B,554,2+4;^,555,0;^,555,9,2;s,556,0+2;s,556,9,2;^,558,0+2;/,558,3,3;/,558,4;/,559,3,2;/,559,4,1;B,560,5+4;^,561,0+4;B,564,3+4;^,566,0+4;/,568,1,3;/,568,2;/,569,1,2;/,569,2,1;^,569,9,2;zN,577,1,0,7;m0,582,1,0,7;c,594.5,1.5;^,595,0+2;B,595,5+5;B,597,0+13;pr,608.5,1;q,611,0+3;q,613,10;B,623,3+2;^,627,0+2;B,636,5+4;^,637,0+2;B,639,0+12;B,644,4+3;q,649,5;^,651,0+2;B,653,0+12;^,664,6,2+3;B,664,7+3;^,665,0;s,666,0;^,667,0;oy,667,3;s,668,0;^,669,0;s,670,0;B,670,9+5;^,671,0;q,680,3;/,684,0;B,685,0+2;/,685,1;B,686,1;/,686,2;s,687,0+17;B,691,1+7;oy,698.5,4.5"},{"name":"Dash Signal","diff":5,"song":"battle","bg":"#14a58a","ground":"#0a5f50","speed":1,"data":"od,10,2;s,27,0+2;^,35,2,2+3;B,35,3+3;^,41,0;s,42,0;^,43,0;od,43,2;s,44,0;^,45,0;s,46,0;^,47,0;s,48,0;^,49,0;B,49,5+3;s,50,0;^,51,0;^,56,2,2+2;B,56,3+2;^,64,0;s,65,0;^,66,0;od,66,2;^,66,4,2+2;B,66,5+2;s,67,0;^,68,0;s,69,0;^,70,0;s,71,0;^,72,0;B,74,5+5;s,85,0+7;od,86.5,2.5;q,99,5;s,101,0+9;od,102.5,2;w,105,6;q,110,5;^,122,0;s,123,0;od,123,2.5;^,124,0;s,125,0;w,125,5;^,126,0;s,127,0;w,132,3;^,141,0;s,142,0;od,142,2.5;^,143,0;B,143,5+3;s,144,0;^,145,0;s,146,0;^,147,0;s,148,0;m1,155,1,0,7;/,163,0;^,163,9,2;oy,163.5,5;B,164,0+6;/,164,1;q,164,2;B,165,1+4;/,165,2;B,166,2+2;/,166,3;/,167,3,1;/,168,2,1;/,169,1,1;/,170,0,1;^,171,0;/,171,9,3;/,172,0;/,172,8,3;B,172,9+2;/,173,0,1;/,173,8,2;/,174,9,2;/,175,0;/,176,0,1;w,176,7;^,178,0;^,178,9,2;op,180,6;B,184,0*4;B,188,0*3;B,188,8+2;B,188,9+2;B,189,0*3;op,192.5,6.5;q,193,3;B,194,0*5;B,195,0*5;^,198,1,2+3;B,198,2+3;^,198,3+3;^,201,9,2;B,202,0*3;B,202,8+2;B,202,9+2;B,203,0*3;s,208,0+2;^,208,9,2+3;^,210,0;q,210,3;ob,210.5,6;q,212,3;s,213,0;^,214,0;q,214,3;^,216,0+2;q,216,1;s,216,9,2;q,217,9;q,218,0;^,218,9,2;q,219,7;c,219.5,2.5;^,220,0+4;s,220,9,2+2;q,221,5;^,222,9,2+2;q,223,6;q,224,0;ob,224.5,3.5;q,225,6;^,226,0;^,226,9,2;^,232,7,2;B,232,8*2;^,233,0+2;s,233,9,2;^,234,9,2;B,236,0;^,236,1;ob,236.5,4;^,237,0+3;^,237,9,2;^,238,8,2;B,238,9;s,239,9,2;B,240,0*2;^,240,2;/,240,8,3;/,240,9;^,241,0;/,241,8,2;/,241,9,1;s,243,0;^,243,8,2;B,243,9;^,244,0;^,244,9,2;B,249,8+16;B,249,9+16;B,250,0+5;B,251,1+3;^,251,2;^,251,7,2;^,255,7,2;oy,256.5,3;B,257,7+8;B,258,6+5;B,259,5+3;^,260,4,2;^,264,6,2;gN,270,1,0,7;m0,274,1,0,7;zM,279,1,0,7;^,288,0+20;oy,289.5,1.5;oy,292.5,2.5;od,295,4;op,304,3.5;B,305,7+2;s,320,0+2;q,323,3;^,327,0+2;B,333,4+4;s,335,0;s,342,0+13;od,343.5,1;q,346,4;op,350,1;q,351,4;op,352.5,1.5;B,355,0+2;zN,363,1,0,7;/g,369,0;^,371,0+2;^,377,0;B,378,0;^,381,3,2+2;B,381,4+2;B,386,3+2;s,391,0+2;B,393,0+8;py,399.5,1;^,402,0+16;oy,403,5.5;oy,406.5,8;od,410,10;c,416.5,7;q,419,6;B,424,3+2;w,429,5;^,431,0+3;op,431.5,2;m3,441,1,0,7;xR,445,1,0,7;or,450.5,3.5;^,453,0+9;B,454,3+4;^,456,9,2;oy,460.5,7;xN,467,1,0,7;B,475,0+18;B,475,1+13;B,475,2+7;B,475,3+6;B,475,4+5;od,476,6.5;^,477,9,2;/,478,9,3;/,479,9,2;^,480,9,2+3;w,483,9;^,484,9,2+3;/,487,9,3;/,488,8,3;B,488,9+2;w,489,7;/,489,8,2;/,490,9,2;od,490.5,4;s,491,9,2;B,492,1;^,492,9,2;xR,498,1,0,7;oy,505.5,6.5;^,507,0+6;q,509,4;q,511,1;s,512,9,2;q,513,0;^,513,9,2;^,514,0;q,514,7;s,514,9,2;q,515,0;^,515,9,2+2;/,516,0,3;/,516,1;q,516,7;od,516.5,4;/,517,0,2;/,517,1,1;q,517,2;s,517,9,2;^,518,0;^,518,9,2;s,523,0;^,523,9,2;^,524,0+2;s,526,0;^,527,0+10;/,528,4,3;/,528,5;/,529,4,2;/,529,5,1;B,530,1*5;^,530,6;od,530.5,8;/,534,3,3;/,534,4;/,535,3,2;/,535,4,1;s,537,0;xN,542,1,0,7;m7,546,1,0,7;ob,552.5,3;B,554,5+5;B,554,6+14;B,554,7+14;B,554,8+14;B,554,9+14;B,555,4+3;^,558,4,2;^,561,0+3;^,561,5,2+2;oy,563.5,3;B,565,5+3;^,573,0+2;^,573,8,2+3;B,573,9+4;ob,575,5.5;B,576,0;B,576,8;^,577,0;/,577,9,3;/,578,0;/,578,8,3;B,578,9+4;B,579,0+2;/,579,1;/,579,7,3;B,579,8+2;/,580,1,1;w,580,6;/,580,7,2;/,581,0,1;/,581,8,2;^,582,0+2;/,582,9,2;^,583,9,2;/,584,0;s,584,9,2;/,585,0,1;^,585,9,2+2;ob,585.5,2;^,586,0+2;s,587,9,2;s,593,0;^,593,9,2;^,594,0+3;^,594,7,2+2;B,594,8+2;^,594,9+2;q,596,6;^,596,9,2;s,597,9,2;^,598,9,2+4;^,599,5,2+2;B,599,6+2;^,599,7+2;or,600,1.5;^,602,0;q,602,6;s,602,9,2;q,603,0;^,603,9,2;s,604,0;q,604,6;s,604,9,2;^,605,0+2;^,605,5,2+3;B,605,6+3;B,605,7+3;^,605,8+3;^,605,9,2;s,606,9,2;q,607,0;c,607,3;^,607,9,2;q,608,6;q,609,0;^,609,9,2+3;^,610,0+3;q,610,7;q,611,1;s,612,9,2;ob,614.5,5;^,617,0+3;^,617,9,2+5;q,619,3;s,620,0;^,621,0+6;/,621,2,3;/,621,3;od,621.5,5;/,622,2,2;/,622,3,1;s,622,9,2;q,623,3;^,623,9,2+2;q,624,8;q,625,3;/,625,8,3;/,625,9;/,626,8,2;/,626,9,1;s,627,0;q,627,2;^,627,9,2;^,628,0;q,628,8;s,628,9,2;/,629,0,3;/,629,1;^,629,9,2+2;/,630,0,2;/,630,1,1;q,630,7;^,631,0;q,631,1;s,631,9,2;s,632,0;^,632,9,2+2;^,633,0+3;q,633,1;q,634,7;/,634,8,3;/,634,9;q,635,1;ob,635,3.5;/,635,8,2;/,635,9,1;s,636,0;s,636,9,2;^,637,0;/,637,1,3;/,637,2;^,637,9,2+2;s,638,0+2;/,638,1,2;/,638,2,1;m0,644,1,0,7;B,647,7+96;^,654,6,2+21;^,657,0;s,658,0;od,658.5,2.5;^,659,0;s,660,0;^,661,0;s,662,0;^,663,0;s,664,0;^,665,0;s,666,0;^,667,0;B,668,0+5;^,673,0;s,674,0;^,675,0;ob,675,3;s,676,0;^,677,0;s,678,0;^,679,0;s,680,0;^,681,0;s,682,0;^,683,0;s,684,0;^,685,0;s,686,0;^,687,0;s,688,0;/g,688,6,3;^,689,0;s,690,0;/g,690,5,3;B,690,6+2;^,691,0;s,692,0;^,692,6,2;^,693,0;s,693,6,2;ob,693.5,3.5;^,694,6,2;s,695,6,2;^,696,6,2;s,697,6,2;^,698,6,2;s,699,6,2;^,700,6,2;s,701,6,2;^,702,6,2;s,703,6,2;^,704,6,2;s,705,6,2;^,706,0+2;^,706,6,2;s,707,6,2;^,708,6,2;s,709,6,2;^,710,6,2;s,711,6,2;^,712,6,2;s,713,6,2;^,714,6,2;s,715,6,2;^,716,6,2;s,717,6,2;^,718,6,2;s,719,6,2;^,720,6,2;/,721,0;s,721,6,2;B,722,0+5;/,722,1;^,722,6,2;^,723,-1,2;B,723,1+3;/,723,2;s,723,6,2;B,724,2;^,724,6,2;^,725,-1,2+2;/,725,2,1;s,725,6,2;/,726,1,1;^,726,6,2;/,727,0,1;s,727,6,2"},{"name":"Double Vision","diff":5,"song":"office","bg":"#8a4fd0","ground":"#4c2580","speed":1,"data":"zM,3,1,0,7;B,9,0+5;^,14,0+2;B,17,4+3;^,28,0;^,35,0;B,36,0+6;B,36,4+3;pp,41.5,1;^,44,0;zN,50,1,0,7;pp,55.5,0;s,58,0;^,64,0+6;B,65,1+8;py,71.5,2;s,74,0+11;oy,75,6.5;oy,78,9;w,91,3;^,97,0;q,98,0;^,99,0;zM,105,1,0,7;/g,110,0;^,112,-1,2;B,112,0+2;/g,112,1;/s,114,0,1;w,114,5;^,120,0;B,121,0+6;q,122,5;^,127,0+2;q,132,2;q,138,2;py,140.5,0;^,143,0;s,144,0;zN,149,1,0,7;m1,152,1,0,7;dO,156,1,0,7;^,176,9,2;^,177,6,2;B,177,7*3;w,178,7;^,178,9,2;^,185,6,2;w,185,7;B,185,8*2;^,186,9,2+2;q,189,6;^,189,9,2+4;dF,197,1,0,7;B,206,6*4;c,206.5,2.5;^,207,0;^,207,9,2;/,209,0,3;/,209,1;/,209,6,3;/,209,7;s,209,9,2;/,210,0,2;/,210,1,1;/,210,6,2;/,210,7,1;B,211,0;B,211,7*3;/,214,5,3;/,214,6;s,214,9,2;/,215,5,2;/,215,6,1;B,216,5*5;dO,221,1,0,7;^,229,0;/,230,0,3;/,230,1;/,231,0,2;/,231,1,1;^,232,0;s,233,0;^,234,0;/,235,0,3;/,235,1;/,236,0,2;/,236,1,1;s,237,0;w,238,0;^,239,0+3;^,243,0+3;dF,251,1,0,7;s,259,0+2;^,259,9,2+3;^,261,0;q,263,1;q,263,8;^,264,0+3;^,264,9,2+2;s,266,9,2;m2,272,1,0,7;B,281,2+2;B,281,3+11;s,283,7,2;^,284,5,2;B,284,6*2;^,285,0+5;s,285,7,2;^,286,7,2;^,287,5,2;B,287,6*2;s,288,7,2+2;^,290,5,2;B,290,6*2;^,291,7,2+2;op,292,0.5;^,294,5,2;B,294,6*2;^,295,7,2+2;^,297,5,2;B,297,6*2;^,300,4,2;B,300,5*3;^,301,7,2+3;/s,302,0;s,303,0+4;s,305,7,2+4;^,307,0;B,313,7;^,314,7,2;B,315,7;^,316,7,2;B,317,2+2;B,317,3+9;B,318,4+2;B,318,5+2;^,318,6+2;B,319,7;^,320,7,2;B,321,0;B,321,7;^,322,0;^,322,7,2;B,323,0;B,323,7;^,324,7,2;B,325,7;ob,326,0.5;^,326,7,2;B,329,0;^,330,0;B,331,0;^,332,0;ps,334.5,7,2;^,338,7,2+3;w,339,3;B,342,4+2;B,342,5+10;^,345,0+2;B,348,0+2;B,348,1+2;^,348,2+2;^,350,0+2;^,352,6,2+3;B,352,7+3;^,355,7,2+2;w,357,3;py,359.5,0;m4,362,1,0,7;dO,365,1,0,7;/,375,0;/,375,9,3;B,376,0+12;/,376,1;/,376,8,3;B,376,9+12;/,377,1,1;/,377,8,2;/,380,1;/,380,8,3;/,381,1,1;/,381,8,2;/,383,1;/,383,8,3;/,384,1,1;/,384,8,2;/,388,0,1;/,388,9,2;c,392,3;dF,395,1,0,7;B,404,0+4;B,404,1+3;B,404,2+2;/,404,3;B,404,7+8;B,404,8+8;B,404,9+8;/,405,3,1;/,406,2,1;/,406,6,3;/,407,1,1;/,407,5,3;B,407,6+5;/,408,0,1;/,408,4,3;B,408,5+4;/,409,3,3;B,409,4+2;/,410,3,2;/,411,0;/,411,4,2;B,412,0+3;/,412,1;^,412,9,2+2;B,413,1+2;s,414,9,2;^,419,0+2;^,419,9,2;^,420,8,2;B,420,9;s,421,0;q,421,3;^,421,9,2;^,422,0+3;q,423,5;B,425,0*4;^,425,4;^,426,0;q,426,9;s,427,0;q,427,4;^,427,9,2+2;B,428,0*4;^,428,4;^,429,0+4;q,429,3;s,429,9,2;^,430,9,2+6;q,432,8;B,433,0*2;^,433,2;^,434,0+2;q,434,7;B,440,0+18;B,440,1+18;B,440,2+12;^,440,9,2;/,441,3;q,441,8;s,441,9,2;B,442,3+9;/,442,4;w,442,9;B,443,4+6;/,443,5;B,444,5+2;/,444,6;/,445,6,1;/,446,5,1;q,447,9;^,448,9,2;/,449,4,1;q,449,9;w,450,8;^,450,9,2+2;/,451,3,1;q,451,7;/,452,2,1;s,452,9,2;q,453,6;^,453,9,2+5;/,455,2;q,455,7+2;B,456,2+2;m1,462,1,0,7;xR,466,1,0,7;^,474,0;^,474,9,2;^,475,6,2+2;B,475,7+2;B,475,8+2;^,475,9+2;^,476,0;s,477,0+2;od,477,4;^,477,9,2+6;^,479,0;B,480,0;^,480,1;s,481,0;^,482,0;^,487,0+2;B,487,9+4;B,489,0*3;^,489,3;^,490,0+2;^,491,9,2;s,492,0;/,492,3,3;/,492,4;op,492,6.5;^,493,0;/,493,3,2;/,493,4,1;B,494,0*4;^,494,4;s,495,0;^,496,0;/,496,3,3;/,496,4;s,497,0;/,497,3,2;/,497,4,1;B,498,0*4;^,498,4;s,499,0;/,499,3,3;/,499,4;^,499,9,2;^,500,0+2;/,500,3,2;/,500,4,1;B,502,0*5;^,502,5;^,503,0+3;B,506,0*5;^,506,5;^,507,0;B,512,0+15;B,512,1+3;^,513,9,2;B,515,8+15;B,515,9+15;B,521,1+3;ob,521,4.5;^,527,0+2;B,527,7+3;xN,534,1,0,7;ob,541,2.5;/,542,9,3;B,543,4+4;/,543,9,2;/,544,9,3;/,545,8,3;B,545,9+4;/,546,7,3;B,546,8+2;/,547,7,2;B,548,7+4;/,548,8,2;/,549,9,2;^,550,0;s,550,9,2;/,551,0;^,551,9,2;B,552,0+2;/,552,1;/,553,1,1;B,553,2+4;B,553,9+4;/,554,0,1;s,555,0;^,556,0+4;oy,556,4.5;^,557,9,2;s,558,9,2;^,559,9,2;m3,565,1,0,7;dO,569,1,0,7;c,570.5,5.5;s,577,0;^,577,9,2;^,578,0;^,578,8,2+3;w,578,9;B,579,0+2;^,579,1+2;B,579,9+2;^,581,0+3;^,581,9,2+4;s,584,0+2;s,585,9,2;^,586,0+9;w,586,9;^,587,9,2+3;s,590,9,2;^,591,9,2+4;^,599,0+4;B,599,9+13;s,603,0;^,604,0;s,605,0;^,606,0+5;s,611,0;dF,617,1,0,7;^,626,0+10;^,626,9,2;q,628,4;q,630,5;q,632,6;B,634,1*2;^,634,3;s,636,0;q,636,3;^,637,0;^,637,9,2;dO,643,1,0,7;zM,647,1,0,7;^,656,0+8;^,656,9,2+4;q,657,8;q,658,1;q,659,8;q,660,1;s,660,9,2;q,661,8;^,661,9,2+3;q,662,1;q,663,8;q,664,0;s,664,9,2;s,665,0;^,665,9,2;dF,671,1,0,7;zN,676,1,0,7;m0,681,1,0,7"},{"name":"All Eight","diff":5,"song":"battle","bg":"#14141f","ground":"#2a2a44","speed":1,"data":"ot,9.5,2.5,0,2;B,10,2+12;B,12,0*2;B,15,0*2;B,18,0*2;B,21,0*2;s,34,0+52;ot,35.5,2,0,2;B,36,2+12;w,39,6;ot,50,5,0,3;B,51,6+12;^,55,9,2+5;B,55,10+5;ot,63.5,9.5,0,3;B,65,10+12;ot,77,13.5,0,3;B,77,15+3;m1,92,1,0,7;xR,96,1,0,7;B,104,5+8;B,104,6+9;B,104,7+10;B,104,8+15;B,104,9+15;^,105,4,2;B,106,4+5;B,108,3+2;op,111,0;^,111,4,2;B,115,0+4;B,116,1+3;^,116,2;od,116,5.5;^,116,7,2;B,117,2+2;B,124,0*4;B,125,0*5;ob,125,7;B,126,0*5;q,127,5;q,129,5;B,130,0*6;q,131,5;q,133,5;B,134,0*6;B,135,0*6;q,137,4;B,139,0*4;ob,140.5,6;/,146,0;^,146,9,2+2;/,147,0,1;/,148,0;B,149,0+4;/,149,1;B,150,1+2;/,150,2;/,151,2,1;w,151,3;/,152,1,1;/,153,0,1;^,154,0+2;B,154,5;py,154,6;/,156,0;B,157,0+4;/,157,1;B,158,1+2;/,158,2;q,158,5;/,159,2,1;/,160,1,1;/,161,0,1;w,161,4;^,162,0+3;s,163,9,2+2;s,165,0;^,165,9,2;xN,171,1,0,7;m2,175,1,0,7;^,186,7,2+4;q,187,5;/s,189,0;B,190,0+7;B,190,1+5;^,191,7,2+8;q,194,4;/g,195,1,1;/g,197,0,1;q,199,5;s,200,7,2;^,201,7,2+5;^,205,0;^,210,0;B,211,0;^,211,1;^,212,0+2;B,214,0;^,214,1;^,215,0+2;^,219,6,2;B,219,7;s,220,7,2+2;^,222,6,2;B,222,7;^,223,7,2;s,224,7,2;^,225,0;B,227,0;^,227,1;^,228,0+3;B,231,0*3;^,231,3;^,232,0+3;op,233.5,5.5;B,235,0*3;^,235,3;^,236,0+3;s,238,7,2+2;m3,244,1,0,7;zM,249,1,0,7;B,258,0+15;B,258,1+15;B,258,2+15;B,258,3+6;B,258,4+5;/,258,5;oy,258.5,8;B,259,5+3;/,259,6;B,260,6;/,261,6,1;/,262,5,1;/,263,4,1;/,264,3,1;/,264,9,3;/,265,8,3;B,265,9+3;/,266,3;B,266,8;B,267,3+6;/,267,8,2;/,268,4;ob,268.5,6.5;B,269,4+4;/,270,5;c,270.5,7.5;/,271,5,1;s,272,9,2;zN,278,1,0,7;ob,284.5,0;^,287,9,2;^,288,6,2;B,288,7*3;^,289,9,2;s,290,0;s,290,9,2;^,291,0;^,291,9,2;B,292,0;^,292,1;^,292,8,2;B,292,9;^,293,0+2;^,293,9,2+2;s,295,0;^,295,8,2;w,295,9;^,296,0+2;^,296,9,2+2;^,302,0;^,302,9,2+6;B,303,0*2;^,303,2;^,304,0+4;B,308,0*3;^,308,3;^,309,0;^,309,1,2;B,309,2+2;B,309,3+2;^,309,4+2;or,309,7;B,310,0*2;s,311,0;^,312,0;B,313,0;^,313,1;^,314,0;s,315,0;^,315,9,2+3;^,316,0+3;^,318,8,2;B,318,9;B,319,0+3;B,319,1+3;^,319,2+3;^,319,9,2+3;od,319.5,5.5;^,322,0;s,322,9,2;m0,328,1,0,7;B,332,6+60;s,339,5,2+3;^,342,0+16;os,343,2.5;/,355,5,3;^,358,5,2+12;os,359,3;^,370,0+6;os,371,2.5;gN,374,1,0,7;B,378,8+55;/s,384,0;B,385,0+5;B,385,1+3;^,385,7,2+19;^,386,-1,2+2;/g,388,1,1;/g,390,0,1;^,403,0+15;os,405,2;^,417,7,2;os,418.5,5;m4,423,1,0,7;zM,426,1,0,7;gF,430,1,0,7;B,439,0+11;B,439,1+6;B,439,2+5;B,439,3+4;B,439,4+3;^,439,9,2;/,440,5;/,441,5,1;/,442,4,1;s,442,9,2;/,443,3,1;^,443,9,2;/,444,2,1;s,444,9,2+4;/,445,1,1;/s,447,1;B,448,1+2;/,448,2,1;^,448,9,2+2;gN,454,1,0,7;B,463,0+10;B,463,1+10;B,463,2+10;B,463,3+9;B,463,4+9;B,463,5+4;/,463,6;B,464,6+2;/,466,6,1;/,467,5,1;^,468,9,2;/,469,5;B,470,5;/,470,6;/s,471,5,1;/s,472,3,1;zN,477,1,0,7;s,486,0;B,486,7+7;B,486,8+7;B,486,9+7;^,487,0+2;s,489,0;^,490,0;B,491,0+4;B,491,1+4;B,491,2+4;s,493,9,2;^,494,9,2;m5,499,1,0,7;w,511,5;^,512,0+16;oy,513.5,2.5;c,514.5,4;ot,516.5,5,0,2;B,517,5+13;pr,529.5,6;^,532,0;s,533,0;^,534,0;s,535,0;^,536,0;s,537,0;pr,545.5,0;^,548,0;s,549,0;oy,549.5,5.5;^,550,0;B,550,11+2;s,551,0;^,552,0;s,553,0;B,553,6+12;^,554,0;s,555,0;^,556,0;s,557,0;^,558,0;B,558,11+5;s,559,0;^,560,0;s,561,0;^,562,0;s,563,0;^,564,0;s,565,0;^,566,0;B,566,11+4;s,567,0;^,568,0;w,574,2;pr,580.5,0;^,583,0+3;B,584,9+3;q,593,3;w,598,5;s,599,0;/,606,0;^,607,0;s,608,0;^,609,0;oy,609.5,2;s,610,0;^,611,0;s,612,0;^,613,0;m6,620,1,0,7;xR,622,1,0,7;B,629,3+2;B,629,4+7;s,629,7,2+8;w,630,5;^,631,0+2;s,633,0;q,635,5;w,636,5;s,638,7,2;s,641,0+2;w,641,2;q,642,4;^,648,7,2;^,649,6,2+2;B,649,7+2;^,652,7,2;^,655,0+9;B,658,1+8;B,658,2+2;^,660,7,2+4;s,669,0+5;q,670,3;^,674,0;s,675,0+4;q,676,2;gN,677,1,0,7;s,679,7,2+5;q,684,4;^,686,0;s,687,0+6;q,690,3;pb,691.5,7,2;xN,698,1,0,7;m7,700,1,0,7;zM,704,1,0,7;^,713,0+5;^,713,9,2;od,714,6.5;q,714,9;q,715,4;^,715,9,2;q,716,9;q,717,4;^,717,9,2;s,718,0;q,718,9;B,719,0*4;q,719,4;^,719,9,2;^,720,0+2;q,720,9;q,721,3;^,721,9,2;s,722,0;q,722,9;^,723,0;q,723,2;^,723,9,2;B,724,0*2;^,724,2;q,724,7;B,724,8*2;^,725,0+2;q,725,2;^,725,9,2+2;zN,732,1,0,7;or,740.5,7.5;B,742,0+11;B,742,1+11;B,742,2+11;B,742,3+5;B,742,4+3;B,742,5+2;^,744,5;B,748,9+5;^,749,3;c,749,5;^,749,8,2;od,750,5.5;B,750,8+3;^,752,3;zM,758,1,0,7;oy,766,7;^,768,0;s,769,0;^,770,0+2;s,772,0;s,772,9,2+2;^,773,0+6;q,773,2;^,774,9,2+5;w,776,2;zN,783,1,0,7;m0,788,1,0,7;^,800,4,2+4;B,800,5+4;^,801,0+7;od,803,2;B,806,5+2;w,811,3;^,820,0;q,821,0;B,821,6+5;^,822,0;B,826,3+5;^,835,0+8;od,835.5,2.5,1;B,842,5+2;B,843,0*5;q,844,0+3;/,855,0;^,856,0+2;B,858,0+13;q,863,4;^,871,0+3;B,883,3+2;/,886,0;^,887,0;s,888,0;^,889,0;s,890,0;op,890,2;^,891,0;B,891,7+5;op,891.5,3.5;s,892,0;^,893,0;s,894,0;B,894,3+2;^,895,0;s,896,0;^,897,0"},{"name":"Mirror Maze","diff":5,"song":"mystery","bg":"#0f6f7f","ground":"#083e48","speed":1,"data":"xR,3,1,0,7;ok,9,2.5;q,12,3;^,20,0+3;^,27,2,2+4;B,27,3+4;^,35,0;s,36,0;xN,42,1,0,7;/,48,0;^,49,0+17;op,52.5,1.5;op,54,3;B,57,2+6;/,79,0;/g,80,0,1;q,88,4;py,89.5,0;^,92,0+6;op,93.5,4.5;B,95,9+2;/,110,0;B,111,0+5;/,111,1;B,112,1+3;/,112,2;B,113,2;^,114,-1,2;/,114,2,1;w,114,6;/,115,1,1;/,116,0,1;^,122,0+2;q,129,3;py,136.5,0;w,137,8;^,139,0+3;w,147,3;s,154,0+2;m3,162,1,0,7;xR,166,1,0,7;gF,170,1,0,7;ob,179,0.5;^,179,9,2+4;q,180,4;w,181,5;q,182,5;s,183,9,2;q,184,6;^,184,9,2+3;B,185,0+2;w,185,8;B,186,1;gF,191,1,0,7;ob,197.5,1.5;s,200,9,2;^,201,6,2;B,201,7*3;^,202,0;^,202,9,2;/,203,0;^,203,7,2;B,203,8;/,203,9,3;B,204,0+2;/,204,1;/,204,8,3;B,204,9+2;/,205,1,1;/,205,8,2;/,206,0,1;^,206,8,2;/,206,9,2;/,207,0;^,207,9,2+7;B,208,0+4;/,208,1;B,209,1+2;/,209,2;/,210,2,1;od,210.5,6.5;/,211,1,1;B,211,2*2;^,211,4;/,212,0,1;^,213,0;c,213.5,6.5;xN,220,1,0,7;gF,224,1,0,7;oy,231.5,3;s,233,9,2;^,234,9,2+13;^,235,4,2;B,235,5*4;s,240,0;^,241,0;od,246.5,1;s,247,9,2;^,248,9,2;s,249,9,2;gN,255,1,0,7;m2,260,1,0,7;xR,268,1,0,7;zM,271,1,0,7;B,277,5+2;B,277,6+11;^,278,7,2;B,279,7+2;^,280,0+2;^,281,7,2+4;^,283,0+2;B,285,0+2;^,285,1;B,286,1+10;B,286,2+2;^,287,0+5;^,287,7,2+2;^,289,6,2+2;B,289,7+2;^,291,7,2+2;^,293,0+4;^,293,6,2+2;B,293,7+2;^,296,7,2;xN,303,1,0,7;zN,306,1,0,7;B,313,0;^,314,0;B,315,0;^,316,7,2;B,317,7;q,318,5;^,318,7,2;B,319,7;B,320,2+3;B,320,3+8;^,320,7,2;B,321,7;s,322,7,2+2;q,324,4;^,324,7,2;B,325,0;B,325,7;^,326,0;^,326,7,2;B,327,7;q,328,5;s,328,7,2;B,329,7;^,330,7,2;B,331,7;q,332,5;^,332,7,2;B,333,7;s,334,7,2;s,335,0;zM,340,1,0,7;^,348,0+2;^,350,7,2+4;w,353,4;B,356,3+2;B,356,4+8;^,356,7,2+4;^,359,0+5;w,359,5;^,362,7,2+3;w,364,5;zN,370,1,0,7;m1,373,1,0,7;s,381,0;^,381,9,2;^,382,0;B,382,3+4;B,382,9+4;op,382.5,5;s,383,0;^,384,0+3;q,386,3;s,386,9,2;^,388,0;^,388,9,2;xR,394,1,0,7;zM,398,1,0,7;c,406,3;B,407,0;B,407,7*3;op,408,5;/,409,0;/,410,0,1;B,411,0*3;B,411,8*2;/,413,9,3;/,414,9,2;B,415,0*3;B,415,7*3;B,416,0*3;B,416,7*3;B,420,0*3;op,420,6;B,420,9;/,425,0;/,425,9,3;/,426,0,1;/,426,9,2;^,427,0+3;/,427,9,3;/,428,8,3;B,428,9+2;/,429,8,2;/,430,0;/,430,9,2;B,431,0+8;/,431,1;B,431,2;B,431,9;B,432,1+6;/,432,2;ob,432,6;^,432,9,2+3;B,433,2+4;/,433,3;B,434,3+2;/,434,4;/,435,4,1;/,436,3,1;/,437,2,1;/,438,1,1;/,439,0,1;B,444,0+15;B,444,9+21;^,445,7,2+2;B,445,8+20;B,447,6+18;B,447,7+18;B,450,5+3;od,450.5,3;B,453,1+6;^,453,5,2+2;^,459,0;s,461,0;^,462,0;B,462,5+3;s,463,0;^,464,0;zN,469,1,0,7;xN,473,1,0,7;gN,477,1,0,7;v2,481,1,0,7;m0,485,1,0,7;xR,491,1,0,7;q,500,4;^,503,0;q,504,0+2;B,506,0+7;^,513,0+3;B,514,6+3;xN,523,1,0,7;B,523,6+61;^,530,0+2;^,530,5,2+24;s,547,0+2;B,549,0*2;q,550,0+2;B,550,1+5;B,552,0;^,553,0;s,554,0;^,555,0;s,556,0;og,556.5,4.5;^,557,0;s,558,0;^,558,5,2+3;^,559,0;s,560,0;^,561,0;s,562,0;^,563,0;s,564,0;^,565,0;s,566,0;gN,566,1,0,7;^,567,0;s,568,0;xR,575,1,0,7;s,582,0+3;B,591,3+2;^,599,0;B,600,0+2;q,613,3;/s,617,0;^,618,0+6;c,618.5,2.5;B,623,4+15;B,623,9+2;B,624,0*4;^,625,0+2;B,627,0*4;^,628,0+2;B,630,0*4;s,631,0+2;w,631,8;B,633,0*4;^,634,0;s,635,0;B,636,0*4;^,637,0+6;w,637,10;xN,649,1,0,7;m4,652,1,0,7;xR,656,1,0,7;zM,660,1,0,7;/,669,4,2;B,669,5*5;B,670,5*5;/s,671,3,3;B,671,5*5;/s,672,3,2;B,672,5*5;/s,673,5,2;B,673,7*3;^,674,0+3;/,674,1,3;/,674,2;/s,674,7,2;B,674,9+5;/,675,1,2;/,675,2,1;/,676,8,3;B,677,0*3;^,677,3;/,677,8,2;^,678,0;/,678,8,3;xN,683,1,0,7;B,692,0+9;B,692,1+9;B,692,2+5;B,692,3+4;B,692,4+4;B,692,5+3;B,692,6+3;/s,695,5,1;/s,696,3,1;/,697,2,1;/,697,7,3;/,697,8;^,697,9,2+4;/,698,7,2;/,698,8,1;s,705,0;^,706,0;s,707,0;^,708,0;s,709,0;/,709,5,3;/,709,6;^,710,0+4;/,710,5,2;/,710,6,1;^,713,9,2+2;s,714,0+2;s,715,9,2+2;^,716,0;/,717,0,3;/,717,1;^,717,9,2;/,718,0,2;/,718,1,1;s,718,9,2;^,719,0+2;^,719,9,2+2;xR,726,1,0,7;s,735,9,2;^,736,3,2;B,736,4*6;w,737,4;^,737,9,2+5;s,742,9,2;^,743,3,2;B,743,4*6;^,744,9,2+3;s,747,9,2;^,748,3,2;B,748,4*6;^,749,9,2;/,750,0;s,750,9,2;zN,755,1,0,7;xN,759,1,0,7;m0,764,1,0,7"},{"name":"Night Shift","diff":5,"song":"horror","bg":"#1b1036","ground":"#3a2066","speed":2,"data":"zM,3,1,0,7;^,10,0;s,11,0;oy,11,1;^,12,0;s,13,0;^,14,0;ot,14.5,2.5,0,3;s,15,0;B,15,4+14;^,16,0;s,17,0;^,17,7,2+4;B,17,8+4;^,18,0;s,19,0;^,20,0;s,21,0;^,22,0;s,23,0;^,24,0;s,25,0;^,26,0;s,27,0;^,28,0;s,29,0;^,30,0;s,31,0;^,32,0;s,33,0;^,37,1,2+2;B,37,2+2;w,44,3;/s,48,0;^,49,0+27;q,50,7;oy,53.5,5.5;or,57,7;oy,61.5,10;or,65,11.5;zN,82,1,0,7;pr,88.5,0;^,91,0+3;^,91,8,2+3;B,91,9+3;B,94,0+14;B,94,1+14;B,94,2+14;B,94,3+14;B,94,4+14;q,99,8;^,108,0;s,109,0;B,109,10+2;^,110,0;s,111,0;^,112,0;s,113,0;^,117,2,2+5;B,117,3+9;B,128,0+4;ot,129.5,2.5,0,2;B,130,1*3;B,131,1*3;^,132,0+3;m4,140,1,0,7;gF,145,1,0,7;B,154,0+17;B,154,1+8;B,154,2+7;B,154,3+6;B,154,4+5;B,154,5+4;B,154,6+3;/,157,6,1;/,158,5,1;/,159,4,1;^,159,9,2;/,160,3,1;^,160,8,2;B,160,9;/,161,2,1;s,161,9,2;/,162,1,1;q,162,6;^,162,9,2;/,163,1;s,163,9,2;ob,163.5,3;B,164,1+7;^,164,9,2;^,165,6,2;B,165,7*3;/,166,2;^,166,9,2+2;B,167,2+4;/,167,3;B,168,3+2;/,168,4;^,168,8,2;B,168,9;/,169,4,1;w,169,9;/,170,3,1;^,170,9,2;gF,175,1,0,7;zM,179,1,0,7;/,188,0;B,188,7+5;B,188,8+6;B,188,9+6;/,189,0,1;/,190,0;B,191,0+4;/,191,1;B,192,1+2;/,192,2;ob,192,6.5;c,192.5,5;/,193,2,1;/,193,7,2;/,194,1,1;s,194,9,2;/,195,0,1;/,195,9,3;^,196,0+2;/,196,9,2;/,197,9,3;/,198,0;/,198,8,3;B,198,9+2;/,199,0,1;/,199,8,2;B,200,0+5;/,200,1;/,200,9,2;B,201,1+4;/,201,9,3;/,202,2;/,202,9,2;B,203,2;/,203,3;^,203,9,2+2;/s,204,2,1;gN,210,1,0,7;^,220,9,2;^,221,6,2;B,221,7*3;^,222,9,2+2;s,224,9,2;ob,224.5,0;/,225,9,3;/,226,9,2;^,227,0+4;^,227,6,2;B,227,7*3;^,228,9,2+3;zN,235,1,0,7;gN,240,1,0,7;m6,245,1,0,7;zM,250,1,0,7;s,257,7,2+8;B,258,2+3;^,258,3+3;q,258,4;gF,262,1,0,7;s,265,0+3;^,265,7,2;^,268,0;q,268,3;B,268,4+3;^,268,5+3;^,269,3,2+2;s,270,0+3;q,272,2;B,272,3+9;B,272,4;^,273,0+2;s,273,7,2;s,275,0+6;s,275,7,2+4;B,276,6+2;q,277,2;s,285,0+2;w,286,4;s,289,0+4;w,291,3;q,292,5;s,295,7,2+4;w,298,4;B,299,2+2;B,299,3+8;s,301,7,2;s,302,0+3;^,302,7,2+5;w,304,4;^,311,7,2+6;q,312,2;s,317,7,2;q,318,3;^,318,7,2+7;pp,319.5,0;^,321,0;q,323,5;s,325,7,2+2;^,327,7,2+3;B,329,3+2;B,329,4+8;q,329,5;s,330,7,2;^,331,0+3;^,331,7,2+2;s,333,7,2;s,334,0;^,334,7,2+2;q,335,5;zN,341,1,0,7;v3,345,1,0,7;m7,349,1,0,7;^,359,0+2;s,359,9,2;q,360,8;^,360,9,2+4;s,361,0;q,361,2;or,361.5,5;^,362,0+2;q,362,8;q,363,1;s,364,0;q,364,7;s,364,9,2;^,365,0+4;w,365,1;^,365,9,2+2;q,366,6;q,367,1;s,367,9,2;q,368,6;^,368,9,2+2;s,369,0;q,369,1;q,370,6;w,370,7;c,370.5,3.5;q,371,0;^,371,9,2+2;^,372,0;q,372,6;q,373,0;od,373,2.5;s,373,9,2;w,374,0;q,374,5;^,374,9,2+3;q,375,0;s,376,0;q,376,5;^,377,0;s,377,9,2;^,382,0+5;B,382,6*4;B,383,7*3;B,384,7*3;B,385,8+11;B,385,9+11;B,387,0*2;^,387,2;^,388,0;or,388,6;B,389,0*2;^,389,2;s,390,0;^,391,0+5;B,391,7+5;B,394,6+2;^,400,0+3;s,400,9,2;^,401,9,2+2;/,403,0;od,403,5.5;/,403,9,3;/,404,0,1;/,404,9,2;^,405,0;^,405,9,2+4;s,406,0+2;/,408,0;^,408,1,2+3;B,408,2+3;B,408,3+3;^,408,4+3;/,409,0,1;^,409,8,2+2;B,409,9+2;^,410,0+3;^,411,9,2+2;^,417,0;s,417,9,2;B,418,0*4;B,418,9;^,419,0;q,419,2;s,419,9,2;s,420,0;q,420,9;^,421,0+2;q,421,1;^,421,9,2+2;q,422,8;^,423,0,2+3;B,423,1+3;^,423,2+3;s,423,9,2;oy,423.5,4;q,424,8;^,424,9,2;s,425,9,2;^,426,0+2;w,426,8;^,426,9,2;q,427,2;s,427,9,2;q,428,9;^,429,0+10;q,429,3;^,429,9,2+2;w,431,3;q,431,4;q,433,5;q,437,5;od,437.5,8.5;B,439,0*6;^,439,6;s,440,0;^,441,0;gN,449,1,0,7;v2,451,1,0,7;gN,457,1,0,7;m1,462,1,0,7;dO,468,1,0,7;gF,472,1,0,7;B,480,0+11;B,480,1+8;/,488,1,1;/,491,0,1;^,492,0;^,495,9,2+2;dF,502,1,0,7;gN,506,1,0,7;op,513,7;B,515,0+17;B,515,1+9;B,515,2+6;B,515,3+6;B,515,4+6;B,515,5+3;^,522,9,2+2;B,524,8+8;B,524,9+8;B,527,6+3;B,527,7+3;ob,532.5,5;/,536,0;/,536,9,3;/,537,0,1;/,537,9,2;^,538,0+2;^,538,9,2;/,539,9,3;/,540,0;/,540,8,3;B,540,9+4;ob,540.5,4;B,541,0+2;/,541,1;/,541,7,3;B,541,8+2;/,542,1,1;/,542,7,2;/,543,0,1;/,543,8,2;^,544,0;/,544,9,2;/,545,0;/,545,9,3;B,546,0+2;/,546,1;/,546,8,3;B,546,9+2;/,547,1,1;/,547,8,2;/,548,0,1;/,548,9,2;^,549,0+2;^,549,9,2;c,550,4.5;/,550,9,3;/,551,0;/,551,8,3;B,551,9+2;/,552,0,1;/,552,8,2;B,553,0+6;B,553,1+6;B,553,2+6;od,553,4.5;/,553,9,2;B,554,7+5;B,554,8+5;B,554,9+5;m0,563,1,0,7;q,576,3;s,579,0+9;od,581.5,2;B,585,5+4;B,588,0+14;^,602,0+13;od,604,3.5,1;B,613,7+14;B,615,0*7;^,616,0+2;w,617,11;B,618,0*7;B,619,0+3;B,621,1*6;^,622,0;s,623,0;B,624,0*7;^,625,0+9;s,648,0+3;B,650,1+3;B,651,0;^,652,0+3;q,652,5"},{"name":"Tiny Terror","diff":6,"song":"chase","bg":"#a01840","ground":"#560b22","speed":1,"data":"xR,3,1,0,7;q,12,3;^,19,2,2+3;B,19,3+3;/s,23,0;B,24,0+5;B,24,1+3;^,25,-1,2;/g,27,1,1;/g,29,0,1;^,36,0+3;q,39,5;^,48,2,2+3;B,48,3+3;/g,51,0;^,53,-1,2;B,53,0+2;/g,53,1;^,55,0+6;op,57,2;zM,66,1,0,7;xN,68,1,0,7;pp,73.5,0;B,76,0+6;q,77,4;^,82,0+2;B,84,0+2;xR,92,1,0,7;py,97.5,0;^,100,0+6;oy,101,2.5;q,101,6;op,103,4.5;B,106,0+12;B,106,1+12;B,106,2+12;B,106,3+12;py,117.5,4;q,120,0;B,121,0*6;B,122,0*6;B,123,0*6;B,124,0*6;B,125,0*6;^,126,0+4;zN,134,1,0,7;xN,137,1,0,7;m1,140,1,0,7;gF,144,1,0,7;^,152,0+3;B,152,7+16;B,152,8+16;B,152,9+16;/,153,6,3;op,153.5,3;/,154,5,3;B,154,6+14;s,155,0;B,155,5+13;/,156,4,3;B,157,4+11;ob,163,1.5;/,164,3,3;B,165,3;/,166,3,2;zM,173,1,0,7;^,181,0+2;^,181,9,2+2;/,182,6,3;/,182,7;s,183,0;oy,183,3;/,183,6,2;/,183,7,1;s,183,9,2+2;^,184,0+4;^,185,9,2;s,186,9,2;w,187,8;^,187,9,2+2;s,188,0;gF,194,1,0,7;s,203,0;od,203,6.5;B,203,9+15;B,204,0*4;^,204,4*2;^,205,0;^,205,3,2;B,205,4;^,205,5;s,206,0;B,207,0*4;^,207,4+3;^,208,0+2;^,208,2,2+2;B,208,3+2;B,210,0*3;^,210,3;s,211,0;B,211,8+7;^,212,0+2;B,213,7+5;B,214,0;^,214,1;^,215,0+3;B,215,6+3;B,216,5+2;zN,222,1,0,7;gN,226,1,0,7;B,234,0+10;B,234,1+10;B,234,2+8;B,234,3+7;B,234,4+6;B,234,5+4;od,234,7;^,234,9,2+3;c,235,7;s,237,9,2;/,238,5,1;^,238,9,2+6;/,240,4,1;/,241,3,1;/,242,2,1;m5,248,1,0,7;zM,253,1,0,7;^,262,0+2;w,262,4;q,268,4;s,269,0+11;oy,272,2.5;oy,274.5,4;B,282,6+64;^,284,5,2;s,285,5,2;^,286,5,2;/s,287,0;s,287,5,2;B,288,0+2;B,288,1+2;^,288,5,2;s,289,5,2;/s,290,0,1;^,290,5,2;s,291,5,2;^,292,5,2;s,293,5,2;^,294,5,2;s,295,5,2;^,296,5,2;s,297,5,2;^,298,0;^,298,5,2;s,299,5,2;^,300,5,2;s,301,5,2;^,302,5,2;s,303,5,2;pb,305.5,0;^,308,0+23;/,319,5,3;/,320,4,3;B,320,5+3;/g,321,4,2;/g,323,5,2;gN,328,1,0,7;^,330,5,2;/g,338,0;B,340,0+4;/g,340,1;^,341,-1,2;B,342,1+2;/g,342,2;^,344,0+3;B,347,5+5;/g,366,0;B,368,0+2;/g,368,1;^,369,-1,2;^,370,0+2;B,372,0+6;s,378,0+11;B,379,1+7;^,384,2;zN,393,1,0,7;m4,396,1,0,7;zM,399,1,0,7;dO,403,1,0,7;/,412,0;/,412,9,3;/,413,0,1;/,413,9,2;^,414,0+2;s,414,9,2;^,415,9,2;/,416,0;/,417,0,1;/s,419,0,1;/,421,0;B,422,0+4;/s,422,1;B,423,1+3;B,423,2+2;/,423,9,3;/,424,8,3;B,424,9+2;/,425,2,1;/,425,8,2;/s,426,0,1;/,426,9,2;/,428,0;s,429,0;^,429,9,2;^,430,0;s,430,9,2;dF,435,1,0,7;B,444,0+9;B,444,1;s,444,9,2;/,445,1,1;^,445,9,2;ob,446,2;w,446,6;s,446,9,2;c,446.5,2;/s,447,1;^,447,9,2+2;B,448,1+5;B,448,2+5;/s,448,3;B,449,3*2;s,449,9,2;/s,450,3,1;^,450,9,2+3;w,451,8;/,452,3;zN,456,1,0,7;^,465,0+4;^,465,9,2+5;q,466,8;q,467,4;q,468,8;s,469,0;q,469,2;^,470,0+5;q,470,7;s,470,9,2+2;q,471,2;ob,471,4;q,472,7;/,472,8,3;/,472,9;q,473,2;/,473,8,2;/,473,9,1;^,474,9,2;B,479,0+17;B,479,1+17;B,479,2+5;B,479,3+4;B,479,4;/,479,9,3;/,480,4,1;/,480,9,2;w,481,9;/,482,9,3;/,483,3,1;/,483,8,3;B,483,9+4;/,484,2,1;/,484,7,3;B,484,8+2;ob,485,3;/,485,7,2;/,486,2;/,486,8,2;B,487,2+4;/,487,3;/,487,9,2;B,488,3+2;/,488,4;/,488,9,3;/,489,4,1;/,489,8,3;B,489,9+2;/,490,3,1;/,490,8,2;/,491,2,1;w,491,7;/,491,9,2;/,492,2;^,492,9,2+4;B,493,2+3;/,493,3;B,494,3+2;/,494,4;B,495,4;gN,500,1,0,7;v2,503,1,0,7;m2,507,1,0,7;zM,514,1,0,7;^,522,6,2+2;B,522,7+2;pp,522.5,0;^,528,6,2+2;B,528,7+2;op,533,1;^,533,6,2+2;B,533,7+2;^,537,0+4;^,537,6,2+2;B,537,7+2;B,545,0;^,546,0;^,546,3,2+2;B,546,4+2;B,546,5+2;B,547,0;^,548,0;B,549,0;^,550,0;^,550,1,2+2;B,550,2+2;B,550,3+2;^,550,4+2;B,551,0;^,552,0;B,553,7;^,554,7,2;^,555,5,2+3;B,555,6+3;B,555,7+3;^,558,7,2;B,559,7;B,560,2+2;B,560,3+2;^,560,4+2;^,560,7,2;B,561,7;B,562,4*2;^,562,7,2;B,563,5+5;B,563,7;^,564,7,2;B,565,0;B,565,7;zN,570,1,0,7;^,579,0+2;B,580,1+2;^,580,2+2;^,581,0,2;^,583,0;^,585,4,2+3;B,585,5+3;B,585,6+3;^,585,7,2+21;B,588,3+2;B,588,4+9;^,591,0+6;B,602,4+2;B,602,5+6;^,605,0;gN,611,1,0,7;m3,620,1,0,7;xR,625,1,0,7;od,632,6;B,633,0+12;B,633,1+12;B,633,2+12;B,633,3+12;B,633,9+5;^,635,4;^,635,8,2;^,638,9,2;B,641,4+4;^,641,5;od,641.5,7.5;B,643,5+2;zM,650,1,0,7;xN,654,1,0,7;s,664,0;s,664,9,2+2;^,665,0;q,665,2;q,665,7;od,665.5,5;s,666,0+2;q,666,3;^,666,9,2;q,667,7;s,667,9,2;^,668,0+5;q,668,3+2;^,668,9,2+2;q,669,7;q,670,2;s,670,9,2;q,671,7;^,671,9,2+2;q,672,1;B,673,0;q,673,7;B,673,8*2;q,674,0;^,674,9,2+6;s,675,0;q,675,6;q,676,0;^,676,1+3;B,677,0;q,677,6;q,678,0;^,679,0;zN,684,1,0,7;c,685.5,5;gF,689,1,0,7;^,698,0+2;s,698,9,2;^,699,8,2;B,699,9;q,700,0;^,700,9,2+4;ob,700.5,4;^,701,0+3;q,701,8;q,703,7;q,704,0;^,704,7,2;B,704,8*2;^,705,0;^,705,9,2;B,706,0*2;^,706,2;s,706,9,2;^,707,0;q,707,8;^,707,9,2+2;s,708,0;q,708,2;^,709,0;q,709,9;s,710,0;^,710,9,2;m0,716,1,0,7;zM,722,1,0,7;^,734,0+25;ot,734.5,1.5,0,2;B,735,2+14;w,749,7;or,751.5,4;w,755,10;zN,765,1,0,7;py,771.5,0;s,774,0+16;B,774,9+4;B,777,2+16;w,781,7;py,791.5,3;^,794,0;s,795,0;or,795,8;^,796,0;s,797,0;^,798,0;s,799,0;ot,799.5,12.5,0,2;^,800,0;B,800,13+15;s,801,0;^,802,0;s,803,0;^,804,0;s,805,0;^,806,0;s,807,0;^,808,0;s,809,0;^,810,0;s,811,0;^,812,0;s,813,0;^,814,0;s,815,0;or,815.5,16.5;^,816,0;s,817,0;^,818,0;s,819,0;^,820,0;s,821,0;^,822,0;s,823,0;^,824,0;s,825,0;^,826,0;s,827,0;^,828,0;s,829,0;B,836,3+5;^,844,0;B,845,0+2"},{"name":"Final Pulse","diff":6,"song":"battle","bg":"#1a0306","ground":"#080103","rev":3,"look":[[0,"#1a0306","#080103","#ff2a3c"],[53,"#3c0610","#100204","#ff4a5c"],[128,"#1a0306","#080103","#ff2a3c"],[198,"#7a0d18","#2a0408","#ffc2c8"],[280,"#3c0610","#100204","#ff4a5c"],[315,"#1a0306","#080103","#ff2a3c"],[473,"#0a0a0c","#000000","#b8bcc4"],[491,"#4a4c52","#141518","#f2f4f8"],[506,"#0a0a0c","#000000","#b8bcc4"],[526,"#4a4c52","#141518","#f2f4f8"],[545,"#0a0a0c","#000000","#b8bcc4"],[570,"#4a4c52","#141518","#f2f4f8"],[596,"#7a0d18","#2a0408","#ffc2c8"],[690,"#1a0306","#080103","#ff2a3c"],[735,"#3c0610","#100204","#ff4a5c"],[786,"#7a0d18","#2a0408","#ffc2c8"],[869,"#3c0610","#100204","#ff4a5c"],[922,"#0a0a0c","#000000","#b8bcc4"],[1023,"#7a0d18","#2a0408","#ffc2c8"],[1040,"#3c0610","#100204","#ff4a5c"],[1109,"#1a0306","#080103","#ff2a3c"],[1125,"#7a0d18","#2a0408","#ffc2c8"],[1198,"#1a0306","#080103","#ff2a3c"],[1226,"#0a0a0c","#000000","#b8bcc4"],[1267,"#3c0610","#100204","#ff4a5c"],[1308,"#7a0d18","#2a0408","#ffc2c8"],[1410,"#1a0306","#080103","#ff2a3c"]],"speed":0,"data":"m1,3,1,0,7;^,23,0+3;B,23,7+3;B,23,8+3;B,23,9+6;^,25,6,2;B,26,0+4;B,26,1+4;^,28,2;B,29,2;^,29,9,2;gF,34,1,0,7;gN,38,1,0,7;gF,41,1,0,7;B,45,0+6;B,45,6*4;q,46,5;B,46,6*4;^,47,5,2;B,47,6*4;q,48,7;B,48,8+3;B,48,9+3;^,50,1;gN,56,1,0,7;v3,56.5,1,0,7;^,62,0;^,62,9,2;s,63,0;w,63,1;w,63,7;q,63,9;^,64,0+11;^,64,9,2+3;^,65,1;^,65,7,2;w,67,1;w,67,7;q,67,9;^,68,9,2+3;^,69,1;^,69,7,2;w,71,1;w,71,7;q,71,9;^,72,9,2+2;^,73,1;^,73,7,2;s,74,9,2;q,75,0;w,75,2;w,75,7;q,75,9;^,76,0+2;^,76,9,2+2;^,82,0;^,82,9,2;q,83,0;w,83,2;w,83,7;q,83,9;^,84,0+3;q,84,2;^,84,9,2+3;^,85,2;^,85,7,2;q,86,2;q,87,0;w,87,2;w,87,7;q,87,9;^,88,0+4;q,88,2;s,88,9,2;^,89,2;^,89,7,2;^,89,9,2;q,90,2;s,90,9,2;w,91,1;w,91,7;q,91,9;s,92,0;q,92,2;^,92,9,2+3;^,93,0+2;^,93,2;^,93,7,2;q,94,2;q,95,0;w,95,2;q,95,7;w,95,8;s,95,9,2;^,96,0+2;q,96,2;^,96,9,2+2;v1,104,1,0,7;m0,104.5,1,0,7;B,108,5+34;pb,110.5,0;pb,113.5,4,2;pb,116.5,0;pb,119.5,4,2;pb,122.5,0;pb,125.5,4,2;m1,131,1,0,7;B,136,4+5;B,136,6+7;B,136,7+12;B,136,8+12;B,136,9+12;^,138,3,2;^,142,5,2;s,144,0;B,145,0+3;B,146,1+2;^,146,2;gF,153,1,0,7;gN,157,1,0,7;gF,161,1,0,7;/,165,0,1;B,165,6+6;B,165,7+7;B,165,8+7;B,165,9+7;s,166,0;/,166,5,3;^,167,0+3;/,167,4,3;B,167,5+3;/,168,4,2;/,170,0;/,170,5,2;B,171,0;/,171,6,2;gN,176,1,0,7;zM,176.5,1,0,7;^,181,0+3;B,181,6+5;B,181,7+9;B,181,8+10;B,181,9+12;B,182,5+2;^,183,4,2;s,184,0;^,185,0;B,186,0+11;B,188,1+9;^,188,2;^,188,6,2;B,190,2+7;B,193,3+4;^,193,9,2;B,194,4+3;^,194,5+2;s,194,9,2;^,195,9,2+2;m2,201,1,0,7;zN,201.5,1,0,7;^,208,7,2+3;q,209,2*2;B,210,5+2;B,210,6+9;s,211,7,2+2;^,213,0+3;^,213,7,2+6;q,216,2;B,217,2+8;B,217,3+2;^,218,0+8;s,219,7,2+2;^,221,7,2+4;^,230,0+4;q,231,3;q,231,5;s,234,0;B,234,2+10;B,234,3+3;^,236,0+5;/,236,1;B,237,1+2;^,238,7,2;/,239,1,1;s,239,7,2+2;s,241,0;^,241,7,2+2;^,242,0+10;s,243,7,2;q,246,2+2;s,251,7,2;^,256,7,2+5;q,257,2*2;s,261,7,2;^,262,0+4;^,262,7,2;s,266,0;B,266,3+12;B,266,4+3;^,268,0+8;/,270,2;^,270,7,2+7;B,271,2+3;/,274,2,1;s,276,0;^,277,0;s,277,7,2;^,282,0+9;gF,283,1,0,7;gN,285,1,0,7;gF,287,1,0,7;gN,289,1,0,7;gF,291,1,0,7;^,292,0+11;gN,293,1,0,7;gF,295,1,0,7;gN,297,1,0,7;gF,299,1,0,7;gN,301,1,0,7;gF,303,1,0,7;^,305,0+8;gN,305,1,0,7;gF,307,1,0,7;gN,309,1,0,7;gF,311,1,0,7;gN,318,1,0,7;m0,318.5,1,0,7;B,322,5+27;pb,324.5,0;pb,327.5,4,2;pb,330.5,0;pb,333.5,4,2;m1,339,1,0,7;^,344,0;^,344,9,2+3;B,345,0;^,345,1;^,345,7,2;B,345,8;/,346,0;B,347,0+2;/,347,1;^,347,7,2;B,347,8;/,347,9,3;/,348,1,1;/,348,9,2;/,349,0,1;^,349,7,2;B,349,8;^,349,9,2;B,350,0;^,350,1;s,350,9,2;s,351,0+2;^,351,9,2+2;m2,357,1,0,7;^,364,7,2;w,365,4;B,365,7;^,368,7,2;B,369,7;B,371,0;^,372,0+3;B,375,0;^,376,0+2;B,379,0;m3,385,1,0,7;^,390,0+5;^,390,9,2;^,391,6,2+2;B,391,7*3;B,392,7;^,392,9,2+3;B,395,0+2;^,395,1+2;^,395,8,2;B,395,9;s,396,9,2;^,397,0;^,397,9,2;c,399.5,5.5;m0,402,1,0,7;^,412,2,2+2;B,412,3+2;^,416,0;s,417,0;B,418,0+3;m4,427,1,0,7;^,432,0;^,432,9,2+5;B,433,0;^,433,1;^,433,5,2;B,433,6;^,434,0;B,435,0;^,435,1;s,436,0;^,437,0;s,437,9,2;B,438,0;^,438,1;^,438,6,2;B,438,7;^,438,9,2+2;^,439,0+2;^,440,6,2;B,440,7;s,440,9,2;B,441,0;^,441,1;^,441,9,2+3;^,442,0+2;m0,448,1,0,7;w,458,3;^,463,0+8;op,464.5,2.5;w,465,6;op,467,3.5;m1,476,1,0,7;^,481,0;s,481,9,2;B,482,0;^,482,1;^,482,7,2+4;B,482,8+4;B,482,9+4;^,483,0+3;B,484,1+4;^,484,2+2;^,486,0,2+2;B,486,2;^,486,3+2;^,486,9,2+3;^,487,2;^,488,0;zM,493,1,0,7;^,497,0+3;^,497,9,2+3;q,498,5;s,500,0;q,500,4;s,500,9,2+2;^,501,0+2;q,502,6;^,502,9,2+3;q,503,0;^,504,0;m4,509,1,0,7;^,514,9,2+3;s,515,0;q,515,6;q,516,0;^,517,0;q,517,6;s,517,9,2;q,518,0;^,518,9,2+6;^,519,0+3;q,519,7;q,520,2;q,521,7;q,522,0;zN,528,1,0,7;^,533,0;B,534,0*5;^,534,5;s,535,0;^,536,0;^,536,9,2+2;B,537,0*4;^,537,4;^,538,0;B,539,0*5;^,539,5;^,540,0+2;s,541,9,2;s,542,0;m3,548,1,0,7;gF,548.5,1,0,7;gN,553,1,0,7;gF,558,1,0,7;^,562,0;s,562,9,2;B,563,0*2;w,563,2;^,563,9,2;^,564,0;s,564,9,2;B,565,0;^,565,1;^,565,9,2;q,566,0;s,566,9,2;^,567,0+2;^,567,9,2+2;ob,567.5,3;zM,573,1,0,7;^,578,0;s,578,9,2;op,578.5,3.5;B,579,0+2;^,579,1+2;^,579,7,2+2;B,579,8+2;^,579,9,2+3;^,581,0+3;q,581,7;^,582,7,2;B,582,8;s,582,9,2+3;^,583,6,2;B,583,7;q,584,0;B,585,0;^,585,1;^,585,7,2;B,585,8;^,585,9,2+2;^,586,0;B,587,0;^,587,1;^,587,8,2;B,587,9;^,588,0+2;q,588,2;s,588,9,2;B,589,1;^,589,2;q,589,8;^,589,9,2;s,590,0;B,590,2;^,590,3;^,590,8,2;B,590,9;^,591,0+2;q,591,9;ob,591.5,5.5;q,592,3;^,592,9,2+3;s,593,0+2;gN,599,1,0,7;v3,599.5,1,0,7;m1,600,1,0,7;zN,600.5,1,0,7;^,606,0;^,606,9,2;B,607,0*3;B,607,7*3;B,608,0*3;B,608,7*3;s,609,0;^,609,9,2;/,610,0;/,610,9,3;/,611,0,1;/,611,9,2;B,612,0*3;B,612,7*3;B,613,0*3;B,613,7*3;^,614,0+3;^,614,9,2+3;B,617,0*3;^,617,6,2;B,617,7*3;B,618,0*3;B,618,7*3;^,619,0+3;^,619,9,2+2;s,621,9,2;B,622,0*3;^,622,6,2;B,622,7*3;B,623,0*3;B,623,7*3;^,624,0+4;^,624,9,2+4;^,632,0;^,632,9,2;B,633,0+3;B,633,1+3;B,633,2+3;^,633,6,2+2;B,633,7+4;B,633,8+3;B,633,9+3;^,636,0+3;^,636,8;^,636,9,2+3;B,639,0+3;B,639,1+3;B,639,2+3;B,639,7+3;B,639,8+4;B,639,9+3;^,642,0+3;^,642,7,2;^,642,9;^,643,9,2+2;B,645,0+3;B,645,1+5;B,645,2+3;^,645,6,2+6;B,645,7+6;B,645,8+3;B,645,9+3;^,648,0,2+2;^,648,2+2;^,648,8+3;^,648,9,2+3;s,650,0+2;s,651,9,2;^,652,0+2;^,652,9,2;s,653,9,2;^,658,0;^,658,9,2;B,659,0*3;^,659,6,2+2;B,659,7*3;B,660,0*3;B,660,7*3;^,661,0+3;^,661,9,2+3;w,662,1;B,664,0*3;^,664,6,2+2;B,664,7*3;B,665,0*3;B,665,7*3;^,666,0;^,666,9,2;v2,673,1,0,7;B,678,0+11;B,678,1+11;^,678,2+4;^,678,7,2+11;B,678,8+11;B,678,9+11;B,682,2+3;^,682,3+3;^,685,2+4;v3,694,1,0,7;^,699,0;^,699,9,2;B,700,0*3;^,700,3;B,700,9+2;B,701,0*4;^,702,0+2;^,702,9,2+2;B,704,0*5;^,704,5+2;s,704,9,2;B,705,0*5;^,705,9,2+2;^,706,0+2;s,707,9,2;B,708,0*4;^,708,9,2;B,709,0*4;B,709,9;/,710,0;/,710,9,3;/,711,0,1;/,711,9,2;B,712,0+2;B,712,1+2;B,712,8+2;B,712,9+2;^,713,2;B,713,7;^,714,0+3;^,714,9,2+2;s,716,9,2+2;s,717,0;s,722,0;^,722,9,2;B,723,0+3;B,723,1+3;B,723,2+2;^,723,3;^,723,7,2;B,723,8+3;B,723,9+3;^,725,2;^,725,7,2;^,726,0+2;q,726,1;s,726,9,2;q,727,7;^,727,9,2;B,728,0+2;^,728,6,2;B,728,7+3;B,728,8+3;B,728,9+3;B,729,6+2;^,730,0+3;B,730,5;q,731,5;^,731,9,2;s,732,9,2;v2,738,1,0,7;m0,738.5,1,0,7;B,743,7+56;^,746,6,2+12;^,755,0+28;ob,757.5,2.5;^,773,6,2+3;gN,780,1,0,7;q,783,6;m3,789,1,0,7;^,794,0;^,794,9,2;B,795,0;B,795,8*2;^,796,0;s,796,9,2+2;s,797,0;^,798,0+3;^,798,9,2;s,799,9,2;w,800,2;^,800,9,2;B,801,0+3;B,801,1+3;B,801,2+3;B,801,9+2;B,802,3+2;B,803,4;s,804,0;^,805,0;B,806,0*6;B,807,0*7;B,808,0*6;^,808,6;^,809,0;s,810,0;^,811,0;s,812,0;B,813,0*5;s,814,0;c,814.5,6.5;^,815,0;^,820,0;B,821,0*4;B,822,0*4;^,822,9,2+4;^,823,0+2;B,825,0*5;^,826,0+2;v3,833,1,0,7;^,839,0+2;w,840,3;s,841,0;B,842,0*2;^,842,2;^,842,9,2+2;s,843,0;^,844,0;q,844,8;B,844,9;s,845,0;^,845,9,2+3;B,846,0*3;^,846,3;^,847,0+2;w,848,3;s,849,0;^,850,0+3;B,853,0*4;^,853,4;^,854,0+2;^,855,9,2;^,860,0;B,861,0*4;^,861,4;^,862,0+3;q,862,4;q,864,6;B,865,0*6;^,865,6;^,866,0;v1,873,1,0,7;m0,873.5,1,0,7;^,884,2,2+2;B,884,3+2;^,889,0+2;w,894,3;s,903,0+2;q,911,3;s,917,0+3;B,926,3*4;B,927,3*4;B,928,4*3;B,929,5+12;B,929,6+24;B,929,7+36;pb,930,0;^,932,0+3;B,935,0+36;pb,936,4,2;B,941,8+60;pb,942,1;B,947,1+60;pb,948,5,2;B,953,9+36;pb,954,2;B,959,2+36;pb,960,6,2;B,962,6+3;B,965,10+12;pb,966,3;B,971,3+12;pb,972,7,2;s,974,0+3;B,977,7+36;pb,978,4;^,980,0+3;B,983,0+36;pb,984,6,2;w,987,6;B,989,6+36;pb,990,3;pb,996,5,2;^,999,4,2+2;B,999,5+26;pb,1002,2;pb,1008,4,2;B,1013,4+12;pb,1014,1;B,1014,7+2;pb,1020,3,2;v0,1025,1,0,7;m3,1025.5,1,0,7;s,1030,0;^,1030,9,2;w,1031,0;^,1031,8,2;B,1031,9;^,1032,0;op,1032,5;^,1032,9,2+6;s,1033,0;B,1034,0*3;^,1034,3;^,1035,0+3;m1,1043,1,0,7;/,1047,0,1;/,1047,6,3;B,1047,7+7;B,1047,8+8;B,1047,9+9;^,1048,0+3;/,1048,5,3;B,1048,6+5;B,1049,5+2;/,1051,0;/,1051,5,2;B,1052,0+6;/,1053,1;/,1053,6,2;B,1054,1+4;/,1054,7,2;/,1055,2;/,1055,8,2;B,1056,2+2;/,1056,3;/,1056,9,2;B,1057,3;/,1057,4;^,1057,9,2;zM,1063,1,0,7;B,1067,0;B,1067,5+8;B,1067,6+9;B,1067,7+9;B,1067,8+9;B,1067,9+9;/,1068,0,1;/,1068,4,3;^,1069,0;B,1069,4+5;/,1074,4,2;/,1075,5,2;v2,1080,1,0,7;zN,1080.5,1,0,7;B,1085,0+7;B,1085,1+7;B,1085,2+7;/,1085,3;/,1085,8,2;B,1085,9+2;B,1086,3+6;/,1087,4;/,1087,9,2;B,1088,4+4;ob,1088,7;/,1089,5;B,1090,5+2;/,1092,0;B,1093,0+2;/,1093,1;/,1094,1,1;/,1095,0,1;^,1096,0+3;/,1096,9,3;/,1097,9,2;^,1098,9,2+3;B,1099,0+7;B,1099,1+7;B,1099,2+7;^,1100,3;B,1101,8*2;/,1102,3;/,1102,8,2;B,1102,9+5;B,1103,3+3;/,1104,4;B,1105,4;^,1106,0;ob,1106,7;B,1111,0+12;B,1111,1+12;^,1111,2+12;^,1111,8,2;B,1111,9+12;^,1112,7,2+11;B,1112,8+11;m2,1128,1,0,7;zM,1128.5,1,0,7;^,1136,7,2+11;/,1137,2,3;q,1137,4;B,1138,2+2;/,1140,2,2;q,1143,3*2;op,1144.5,1;s,1147,7,2;q,1148,5;^,1148,7,2+3;^,1149,0+9;q,1154,3;q,1157,2;s,1158,0+2;^,1160,0;^,1160,7,2+2;m3,1166,1,0,7;zN,1166.5,1,0,7;gF,1167,1,0,7;gN,1172,1,0,7;gF,1177,1,0,7;^,1182,0;c,1182,2.5;^,1182,9,2;B,1183,0;op,1183,3.5;B,1183,6*4;^,1184,0;B,1184,6*4;B,1185,5*5;^,1186,9,2+3;B,1189,4*6;^,1190,9,2+3;w,1192,4;s,1193,9,2;B,1194,3*7;op,1195,1;^,1195,9,2+2;gN,1201,1,0,7;v1,1201.5,1,0,7;m4,1202,1,0,7;/,1207,0;/,1207,9,3;/,1208,0,1;/,1208,9,2;/,1209,0;s,1209,9,2;B,1210,0+4;/,1210,1;^,1210,9,2;B,1211,1+2;/,1211,2;/,1211,9,3;/,1212,2,1;/,1212,9,2;/,1213,1,1;^,1213,9,2+2;/,1214,0,1;^,1215,0;/,1215,9,3;B,1216,0+8;B,1216,1+8;B,1216,2+8;/,1216,3,1;/,1216,9,2;/,1217,6,3;B,1217,7*3;/,1218,3;/,1218,6,2;B,1218,7*3;B,1219,3+5;/,1219,4;/,1219,7,2;B,1219,8*2;B,1220,4+4;/,1220,5;/,1220,8,2;B,1220,9;B,1221,5+3;/,1221,9,2;/,1223,9,3;v2,1228,1,0,7;m1,1228.5,1,0,7;^,1234,0+3;B,1234,6+19;B,1234,7+19;B,1234,8+19;B,1234,9+19;B,1237,5+3;s,1241,0;^,1242,0;B,1243,0+10;od,1243,3.5;B,1246,1+7;B,1257,0+8;B,1257,6*4;B,1258,7*3;^,1259,1;^,1259,6,2;B,1259,7*3;B,1260,8+3;B,1260,9+5;B,1261,1+4;B,1263,2+2;ob,1263.5,5;^,1264,3;^,1264,8,2;gN,1270,1,0,7;v1,1270.5,1,0,7;m0,1271,1,0,7;zM,1271.5,1,0,7;B,1275,7+46;^,1278,6,2+4;pb,1284.5,0;^,1287,0+19;^,1298,6,2;gN,1303,1,0,7;^,1305,6,2;m1,1310,1,0,7;zN,1310.5,1,0,7;^,1315,0;s,1315,9,2;B,1316,0+3;B,1316,6;B,1316,8+3;B,1316,9+3;B,1317,1+2;^,1319,0+3;^,1319,9,2+2;q,1320,8;op,1320.5,6;s,1321,9,2;s,1322,0;^,1322,9,2;B,1323,0*5;B,1323,9+2;B,1324,0*4;^,1325,0+2;s,1325,9,2;^,1326,9,2;s,1327,0+2;w,1327,9;^,1328,9,2;B,1329,0*3;B,1329,8*2;s,1330,0;s,1330,9,2;v2,1335,1,0,7;zM,1335.5,1,0,7;^,1340,0;^,1340,9,2;B,1341,0*3;B,1341,7*3;B,1342,0*3;B,1342,7*3;s,1343,0;^,1343,9,2+2;^,1344,0+2;w,1344,7;s,1345,9,2;B,1346,0*3;B,1346,7*3;B,1347,0*3;^,1347,6,2;B,1347,7*3;^,1348,0;^,1348,9,2+2;s,1349,0;q,1349,2;^,1350,0;s,1350,9,2;s,1351,0;^,1351,9,2+2;^,1352,0;m2,1357,1,0,7;zN,1357.5,1,0,7;^,1366,7,2+8;^,1367,2,2+3;B,1367,3+3;B,1367,4+3;^,1367,5+3;^,1375,0+10;^,1375,7,2+2;B,1381,1+7;B,1381,2+2;s,1389,0;^,1389,7,2;^,1390,4,2+2;B,1390,5*3;B,1391,5*2;^,1391,7;^,1393,5,2;B,1393,6*2;B,1395,4*3;^,1395,7;B,1396,4*3;s,1396,7,2+3;B,1397,5+10;B,1397,6;s,1398,0;^,1401,6,2+3;B,1401,7+3;^,1404,0;^,1404,7,2+4;B,1405,0*2;^,1405,2;s,1406,0+2;v1,1413,1,0,7;m0,1413.5,1,0,7;^,1419,2,2+3;B,1419,3+3;^,1424,0+7;oy,1426,2"},{"name":"GRIEF","diff":6,"song":"horror","bg":"#1a0306","ground":"#080103","rev":2,"look":[[0,"#1a0306","#080103","#ff2a3c"],[80,"#3c0610","#100204","#ff4a5c"],[231,"#7a0d18","#2a0408","#ffc2c8"],[321,"#4a4c52","#141518","#f2f4f8"],[419,"#1a0306","#080103","#ff2a3c"],[497,"#0a0a0c","#000000","#b8bcc4"],[561,"#3c0610","#100204","#ff4a5c"],[620,"#0a0a0c","#000000","#b8bcc4"],[697,"#3c0610","#100204","#ff4a5c"],[755,"#7a0d18","#2a0408","#ffc2c8"],[826,"#0a0a0c","#000000","#b8bcc4"],[850,"#1a0306","#080103","#ff2a3c"],[911,"#3c0610","#100204","#ff4a5c"],[974,"#1a0306","#080103","#ff2a3c"],[1055,"#0a0a0c","#000000","#b8bcc4"],[1091,"#1a0306","#080103","#ff2a3c"],[1133,"#4a4c52","#141518","#f2f4f8"],[1201,"#7a0d18","#2a0408","#ffc2c8"],[1217,"#4a4c52","#141518","#f2f4f8"],[1241,"#1a0306","#080103","#ff2a3c"],[1299,"#3c0610","#100204","#ff4a5c"],[1412,"#1a0306","#080103","#ff2a3c"],[1498,"#3c0610","#100204","#ff4a5c"],[1521,"#1a0306","#080103","#ff2a3c"],[1543,"#4a4c52","#141518","#f2f4f8"],[1604,"#1a0306","#080103","#ff2a3c"],[1623,"#7a0d18","#2a0408","#ffc2c8"],[1670,"#0a0a0c","#000000","#b8bcc4"],[1708,"#4a4c52","#141518","#f2f4f8"],[1845,"#0a0a0c","#000000","#b8bcc4"],[1882,"#3c0610","#100204","#ff4a5c"],[1908,"#0a0a0c","#000000","#b8bcc4"],[1957,"#3c0610","#100204","#ff4a5c"],[2027,"#0a0a0c","#000000","#b8bcc4"],[2069,"#1a0306","#080103","#ff2a3c"]],"speed":2,"data":"m4,4,1,0,7;zM,4.5,1,0,7;/,26,0;/,26,9,3;/,27,0,1;/,27,9,2;^,28,0+4;/,30,1,3;/,30,2;/,31,1,2;/,31,2,1;s,32,0;^,33,0+3;zN,40,1,0,7;B,45,0+12;B,45,1+12;^,45,2+6;^,45,7,2+5;B,45,8+5;B,45,9+12;^,50,8,2+3;B,51,2;^,51,3;^,52,2+5;^,53,7,2+4;B,53,8+4;zM,62,1,0,7;^,67,0+2;s,69,0;^,70,0+2;^,71,9,2;/,72,0;/,72,9,3;/,73,0,1;/,73,9,2;^,74,9,2+2;s,76,9,2;^,77,0;^,77,9,2;m1,82,1,0,7;zN,82.5,1,0,7;B,87,0+8;B,87,1+8;^,87,2+8;^,87,7,2+8;B,87,8+8;B,87,9+8;m4,100,1,0,7;s,105,9,2+3;q,106,5;/,107,0;B,108,0+4;/,108,1;q,108,7;/,108,9,3;B,109,1+2;/,109,2;/,109,8,3;B,109,9+2;/,110,2,1;/,110,8,2;/,111,1,1;q,111,2;/,111,9,2;/,112,0,1;q,112,8;/,112,9,3;/,113,0;/,113,8,3;B,113,9+2;/,114,0,1;q,114,6;/,114,8,2;/,115,9,2;q,116,5;^,116,9,2;/,117,0;/,117,9,3;B,118,0+2;/,118,1;q,118,7;/,118,8,3;B,118,9+2;/,119,1,1;q,119,2;/,119,8,2;/,120,0,1;/,120,9,2;^,121,0;v3,126,1,0,7;/,131,0;/,131,9,3;/,132,0,1;/,132,6,3;/,132,7;/,132,9,2;^,133,0;/,133,6,2;/,133,7,1;^,133,9,2+2;s,134,0;^,135,0+3;/,135,1,3;/,135,2;/,135,7,3;/,135,8;s,135,9,2;/,136,1,2;/,136,2,1;/,136,7,2;/,136,8,1;^,136,9,2;s,137,9,2+3;s,138,0;/,139,0;/,139,7,3;/,139,8;B,140,0+2;/,140,1;/,140,7,2;/,140,8,1;^,140,9,2+5;/,141,1,1;/,142,0,1;^,143,0+2;/,149,0;^,149,6,2+7;B,149,7+7;B,149,8+18;B,149,9+18;/,150,0,1;^,151,0;B,152,0;^,152,1;^,153,0;s,154,0;^,155,0;B,156,0+11;^,156,1+5;^,156,7,2+11;B,161,1+6;^,161,2+6;v2,171,1,0,7;zM,171.5,1,0,7;^,176,0;/,176,7,3;B,176,8+4;B,176,9+8;s,177,0+2;/,177,7,2;/,178,7,3;^,179,0+4;/,179,7,2;/,180,8,2;/,182,8,3;s,183,0;B,183,8;zN,188,1,0,7;/,193,0;/,194,0,1;s,195,0;^,196,0;/,196,9,3;B,197,0*2;^,197,2;/,197,8,3;B,197,9+4;^,198,0+3;/,198,7,3;B,198,8+2;/,199,7,2;/,200,8,2;B,201,0*2;^,201,2;^,201,8,2;/,201,9,2;^,202,0+2;s,202,9,2;zM,208,1,0,7;s,213,0;^,213,9,2;^,214,0+2;/,214,7,3;/,214,8;B,214,9;/,215,7,2;/,215,8,1;^,215,9,2+2;s,216,0;^,217,0+2;s,217,9,2+2;B,219,0;^,219,1;^,219,9,2+2;^,221,7,2;B,221,8*2;s,222,9,2;^,223,9,2+2;/,224,7,3;/,224,8;^,225,0+5;/,225,7,2;/,225,8,1;s,225,9,2;^,226,9,2+4;v3,234,1,0,7;zN,234.5,1,0,7;B,239,0+15;B,239,1+15;^,239,2+8;^,239,8,2+3;B,239,9+15;^,242,7,2;B,242,8;^,243,8,2+11;B,247,2+7;^,247,3;B,248,3+6;^,248,4+6;B,258,0+10;B,258,1+4;^,258,2+4;^,258,6,2+12;B,258,7+17;B,258,8+17;B,258,9+17;^,262,1+6;q,268,0;^,269,0;q,270,0;^,270,5,2+5;B,270,6+5;^,271,0;B,279,0+16;B,279,1+16;^,279,2;^,279,9,2;B,280,2+14;^,280,3;B,281,3+11;^,281,4;B,282,4;^,282,5;^,283,4+9;^,284,9,2;s,285,9,2;^,286,9,2+7;^,292,3+2;^,293,8,2+2;B,293,9+2;^,294,2;B,299,0+3;B,299,1+2;^,299,2+2;^,299,6,2+5;B,299,7+20;B,299,8+20;B,299,9+20;^,301,1;^,302,0+5;^,304,5,2;B,304,6;^,305,6,2+3;^,308,5,2;B,308,6+11;^,309,4,2+10;B,309,5+10;v2,324,1,0,7;zM,324.5,1,0,7;B,329,6*4;B,330,6*4;/,331,0;B,331,6*4;B,332,0+8;/,332,6,2;B,332,7*3;/s,333,1;/s,333,7,2;B,333,9+4;B,334,1+6;B,334,2;/,335,2,1;/,335,8,3;/,336,2;/,336,8,2;B,337,2+2;/s,337,3;/,337,9,2;B,338,3;/,338,4,1;/s,339,2,1;/s,339,8,3;/s,340,0,1;/s,340,6,3;B,340,8+6;B,340,9+6;/s,341,4,3;B,341,6+5;B,341,7+5;B,342,4*2;/,343,4,2;B,343,5+2;/,345,0;/,345,5,2;B,350,5+12;B,350,6+12;B,350,7+13;B,350,8+16;B,350,9+16;/,353,4,3;B,354,4;/,355,4,2;/,356,4,3;B,357,4;/,358,4,2;/,362,0;/s,362,5,2;B,363,0+4;/s,363,1;/,363,7,2;B,364,1+3;/,364,2,1;/s,366,2;/s,366,8,2;/,371,5,3;B,371,6+16;B,371,7+16;B,371,8+16;B,371,9+16;/,372,4,3;B,372,5+10;B,373,4+9;/s,382,4,2;/,384,5,3;B,385,5;/,386,0;/,386,5,2;B,391,0*2;/s,391,2,1;/,391,8,3;B,391,9+14;/s,392,0,1;/s,392,6,3;B,392,8+13;B,393,6*2;/s,394,0;/s,394,6,2;B,395,0*2;/s,396,0,1;/s,396,6,3;/s,397,4,3;B,397,6+8;B,397,7+8;B,398,4*2;/,399,4,2;B,399,5+6;/,402,4,3;B,403,4+2;B,409,5+7;B,409,6+8;B,409,7+8;B,409,8+8;B,409,9+8;/,416,0;/,416,5,2;/,421,0;/,421,9,3;/,422,0,1;/,422,9,2;s,423,9,2;^,424,0+2;/,424,9,3;/,425,8,3;B,425,9+4;B,426,0+2;/,426,1,1;/,426,7,3;B,426,8+2;/,427,7,2;/,428,0,1;/,428,8,2;/,429,0;/,429,9,2;B,430,0+2;/s,430,1;/,430,9,3;/s,431,1,1;/,431,8,3;B,431,9+2;/,432,0,1;/,432,8,2;/,433,9,2;/s,434,0;^,434,9,2;B,435,0*2;s,435,9,2;B,440,0+13;B,440,1*2;/s,440,3,1;/,440,9,3;/s,441,1,1;/s,441,7,3;B,441,9+3;B,442,7*2;/s,443,1;/s,443,7,2;B,444,1+5;B,444,2+4;/s,444,3;/,444,9,2;B,445,3+3;B,445,4+2;/,446,5;/s,447,4,1;/s,448,2,1;/s,448,8,3;/,449,1,1;/s,449,6,3;B,449,8+2;B,449,9+4;/,450,1;/s,450,6,2;B,451,1+2;/s,451,2;/,451,8,2;B,452,2;/,452,3,1;B,457,0+7;/,457,9,3;/,458,9,2;/,459,1;^,459,9,2;B,460,1+4;/,460,2;s,460,9,2;B,461,2+3;/,461,3;B,462,3+2;/,462,4;B,463,4;/,463,5;^,464,0;/,465,0;B,466,0+4;/,466,1;^,466,9,2;B,467,1+2;/,467,2;/,467,9,3;/,468,2,1;/,468,9,2;/,469,1,1;^,469,9,2;/,470,0,1;B,471,0*4;/,471,4,1;B,472,0*3;/,472,3,1;B,473,0*3;/,473,3;/,478,4,3;B,478,5+7;B,478,6+17;B,478,7+17;B,478,8+17;B,478,9+17;B,479,4+6;/,485,0;/s,485,4,2;/,486,0,1;/s,487,4,3;/s,488,4,2;/s,490,4,3;B,491,4+2;B,491,5+4;/,493,4,2;/,499,0,1;/,499,6,3;B,499,7+18;B,499,8+18;B,499,9+18;B,500,6;/s,501,0;/,501,6,2;/s,502,0,1;/,502,6,3;/s,503,4,3;B,503,6+14;/,504,4,2;B,504,5+13;/,505,4,3;B,506,4+4;/,510,4,2;/,512,4,3;/,513,4,2;B,521,5*5;B,522,5*5;B,523,5*5;/,524,0;/,524,5,2;B,524,6+10;B,524,7+14;B,524,8+14;B,524,9+14;/,525,0,1;/,525,5,3;B,526,5+8;/,528,4,3;/,529,4,2;/,530,4,3;/,531,4,2;/,532,4,3;/,533,4,2;/,534,0;/s,534,5,2;B,535,0;/,536,0,1;/s,536,5,3;B,537,5*2;B,542,4*6;/,543,4,2;B,543,5*5;/,544,4,3;B,544,5*5;/s,545,4,2;B,545,6*4;/,546,0;/,546,6,2;B,546,7+4;B,546,8+13;B,546,9+13;B,547,0;/,548,0,1;/s,548,5,3;/,549,0;/s,549,5,2;B,550,0+2;/s,550,1;/,550,7,2;/s,551,1,1;/,552,0,1;/s,552,6,3;/s,553,4,3;B,553,6+5;B,553,7+5;/s,554,4,2;/s,556,4,3;/s,557,4,2;/s,558,0;/s,558,6,2;B,559,0*2;/s,559,2;/s,559,8,2;^,564,0+3;^,564,9,2+9;q,567,8;/,569,4,3;/,569,5;/,570,4,2;/,570,5,1;q,571,4;q,573,6;/,573,8,3;/,573,9;/,574,8,2;/,574,9,1;s,575,0;^,575,9,2;^,576,0+2;q,576,2;/,577,2,3;/,577,3;s,578,0;/,578,2,2;/,578,3,1;^,579,0;s,580,0+2;/,580,2,3;/,580,3;/,581,2,2;/,581,3,1;^,582,0+3;q,582,3;B,589,0*3;B,589,9+16;B,590,0;/s,590,1,1;/s,590,7,3;/,591,0,1;/s,591,5,3;B,591,7+3;B,591,8+11;B,592,5*2;/,593,0;/s,593,5,2;B,594,0+2;/,594,1;/,594,7,2;B,595,1;/s,596,0,1;/s,596,6,3;/s,597,4,3;B,597,6+4;B,597,7+5;B,598,4+2;B,598,5+2;/s,600,4,2;/,601,0;/,601,6,2;B,602,0+3;/s,602,1;/s,602,7,2;B,603,1*2;/s,604,1,1;/s,604,7,3;^,609,0;s,609,9,2;/,610,8,3;/,610,9;/,611,8,2;/,611,9,1;q,612,6;^,612,9,2+2;s,614,0;q,614,9;^,615,0+2;^,615,9,2+2;s,617,9,2;^,618,9,2;v1,622,1,0,7;m0,622.5,1,0,7;zN,623,1,0,7;B,630,8+54;s,633,7,2+9;^,639,0+30;ob,640.5,2.5;^,654,7,2;oy,655,4.5;s,655,7,2;^,656,7,2;s,657,7,2;op,657.5,2;^,658,7,2;s,659,7,2;^,660,7,2;s,661,7,2;gN,666,1,0,7;^,668,7,2;v2,674,1,0,7;m1,674.5,1,0,7;^,680,0;B,680,9+7;B,681,0+14;B,682,1+13;^,682,2;B,683,2+12;B,685,3+10;^,686,4;^,686,8,2;^,687,9,2+3;B,690,4+5;c,690.5,7;^,691,5;q,692,5;B,693,5;m4,700,1,0,7;/,705,9,3;/,706,9,2;/,707,9,3;^,708,0;/,708,8,3;B,708,9+4;/,709,7,3;B,709,8+2;/,710,7,2;/,711,8,2;/,712,9,2;/,713,0;/,713,9,3;/,714,0,1;/,714,9,2;ob,714.5,2.5;/,715,0;/,715,5,2;B,715,6*4;B,716,0+2;/,716,1;/,716,6,2;B,716,7*3;/,717,1,1;/,717,7,2;B,717,8+4;B,717,9+4;/,718,0,1;^,719,0;s,720,0;/,720,7,3;/,725,0;/,725,9,3;/,726,0,1;/,726,9,2;/,727,0;B,728,0+6;/,728,1;B,729,1+4;/,729,2;w,729,4;B,730,2+2;/,730,3;/,731,3,1;^,731,9,2+3;/,732,2,1;/,733,1,1;/,734,0,1;w,734,9;^,735,0+4;s,735,9,2+3;ob,735.5,5;^,738,9,2+3;B,745,0+8;B,745,1+4;B,745,2+3;B,745,3+2;/,745,4;/,745,8,2;B,745,9+8;/,746,4,1;/,747,3,1;/,747,8,3;/,748,2,1;/,748,7,3;B,748,8+5;/,749,1,1;/,749,6,3;B,749,7+4;/,750,5,3;B,750,6+2;/,751,1;/,751,5,2;B,752,1;/,752,2;/,752,6,2;zM,757,1,0,7;s,762,0;s,762,9,2;^,763,0+2;/,763,7,3;/,763,8;^,763,9,2+2;/,764,7,2;/,764,8,1;s,765,0;s,765,9,2;^,766,0;/,766,1,3;/,766,2;/,766,8,3;/,766,9;s,767,0+3;/,767,1,2;/,767,2,1;/,767,8,2;/,767,9,1;^,770,0+6;^,772,9,2+2;s,774,9,2;^,775,9,2;m1,780,1,0,7;zN,780.5,1,0,7;gF,781,1,0,7;gN,785,1,0,7;gF,790,1,0,7;s,795,0+2;^,795,9,2+3;^,797,0+6;s,798,9,2;^,799,9,2;q,800,3;s,800,9,2;^,801,9,2+7;^,803,0,2+4;B,803,1+4;^,803,2+4;w,804,8;^,807,0;s,808,0;w,808,1;s,808,9,2;^,809,0;^,809,9,2+4;^,810,0,2+2;B,810,1+2;^,810,2+2;^,812,0;B,817,0+7;B,817,1;^,817,2;^,817,8,2+2;B,817,9+7;^,818,1+6;^,819,7,2;B,819,8+5;^,820,6,2+4;B,820,7+4;gN,829,1,0,7;v1,829.5,1,0,7;m0,830,1,0,7;^,843,0+2;B,845,0+3;m4,854,1,0,7;dO,854.5,1,0,7;B,859,0+12;B,859,1+11;B,859,8+11;B,859,9+12;/,870,1,1;/,870,8,2;/,871,0,1;/,871,9,2;^,876,0+2;s,876,9,2;^,877,9,2+5;s,878,0;^,879,0;s,880,0+2;^,882,0;B,882,8+2;B,882,9+2;s,883,0;m1,888,1,0,7;s,893,9,2;s,894,0;^,894,8,2*2;^,895,0+4;^,895,7,2;B,895,8;s,895,9,2;^,896,9,2+3;s,899,0;s,899,9,2+2;^,901,6,2;B,901,7*2;^,901,9,2+5;^,905,6,2;B,905,7*2;s,906,9,2;^,907,9,2+3;dF,914,1,0,7;v2,914.5,1,0,7;m4,915,1,0,7;zM,915.5,1,0,7;/,920,0;/,921,0,1;s,922,0+2;q,922,2;/,922,9,3;/,923,8,3;B,923,9+2;/,924,8,2;q,925,6;/,925,9,2;/,926,9,3;q,927,4;/,927,8,3;B,927,9+4;/,928,7,3;B,928,8+2;q,929,4;/,929,7,2;/,930,8,2;q,931,6;/,931,9,2;^,932,9,2;s,933,0;q,933,9;^,934,0;^,934,9,2;B,939,0+10;B,939,1+10;B,939,2+10;/s,939,3;/,939,9,2;B,940,3+7;B,940,4+7;/,941,5;B,942,5+4;/,946,5,1;/s,947,3,1;/s,948,8,3;v1,953,1,0,7;dO,953.5,1,0,7;zN,954,1,0,7;B,959,0+10;B,959,1+9;B,959,8+5;B,959,9+5;s,964,9,2+2;^,966,9,2;s,967,9,2;/,968,1,1;^,968,9,2;/,969,0,1;/,972,0;dF,977,1,0,7;v2,977.5,1,0,7;m1,978,1,0,7;B,983,0+18;B,983,1+16;B,983,2+15;^,983,9,2+2;^,984,3;B,985,3+11;^,985,4;s,985,9,2;B,986,4+7;B,989,5+2;^,991,5;^,993,4;s,994,9,2;^,995,9,2;^,996,3;^,996,8,2;B,996,9+7;B,998,8+5;B,1000,7+3;^,1001,0+2;^,1002,5,2;B,1002,6;m4,1008,1,0,7;gF,1008.5,1,0,7;gN,1012,1,0,7;gF,1016,1,0,7;B,1021,0+13;B,1021,1+13;B,1021,2+13;B,1021,3+4;B,1021,4+3;/,1021,5;B,1022,5;/,1023,5,1;/,1023,9,3;/,1024,4,1;/,1024,8,3;B,1024,9+6;/,1025,3,1;/,1025,7,3;B,1025,8+4;/,1026,6,3;B,1026,7+2;/,1027,6,2;/,1028,3;/,1028,7,2;B,1029,3+5;/,1029,4;/,1029,8,2;B,1030,4+4;/,1030,5;/,1030,9,2;B,1031,5+2;/,1031,6;/,1032,6,1;/,1033,5,1;/,1033,9,3;gN,1038,1,0,7;v1,1038.5,1,0,7;m3,1039,1,0,7;/,1044,0;^,1044,9,2;/,1045,0,1;op,1045.5,6.5;^,1046,0+7;w,1050,3;^,1050,9,2+2;v2,1058,1,0,7;m4,1058.5,1,0,7;B,1063,0+15;B,1063,1+15;^,1063,2+15;^,1063,7,2+15;B,1063,8+15;B,1063,9+15;B,1082,0+7;B,1082,1+7;^,1082,2+5;^,1082,8,2+2;B,1082,9+7;^,1084,7,2+2;B,1084,8+2;^,1086,8,2+3;B,1087,2+2;^,1087,3+2;m2,1094,1,0,7;^,1106,7,2;q,1107,4;B,1107,7;s,1108,7,2;B,1109,7;^,1110,7,2;B,1111,7;^,1112,7,2;q,1113,4;s,1113,7,2;^,1114,7,2;B,1115,7;^,1116,0;^,1116,7,2;^,1118,0;B,1119,0;^,1120,0;B,1121,0;^,1122,0;B,1123,0;^,1124,0;q,1124,2;og,1124.5,5.5;B,1125,0;^,1126,0;^,1126,7,2;s,1127,0;B,1127,7;^,1128,0;^,1128,7,2;B,1129,0;B,1129,7;^,1130,0;gN,1136,1,0,7;m1,1136.5,1,0,7;^,1141,0;^,1141,9,2;B,1142,0+2;^,1142,1;B,1142,7*3;^,1143,6,2;B,1143,7*3;^,1144,0+2;^,1144,9,2+2;ob,1145,2;w,1145,6;B,1146,0+2;^,1146,5,2+2;B,1146,6*4;^,1147,1;B,1147,6*4;s,1148,0;^,1148,9,2;^,1149,0;s,1149,9,2;B,1150,0;B,1150,6*4;^,1151,0;^,1151,5,2;B,1151,6*4;s,1152,0+2;s,1152,9,2;w,1153,5;^,1153,9,2;^,1154,0+4;^,1154,4,2;B,1154,5*5;B,1155,5*5;^,1156,9,2+2;od,1156.5,2.5;B,1158,0+2;B,1158,5*5;B,1159,5*5;^,1160,0;s,1160,9,2;^,1165,0;^,1165,9,2+6;w,1166,0;q,1166,8;^,1167,0;q,1167,1;s,1168,0;q,1168,8;op,1168.5,6;^,1169,0+3;q,1169,2;q,1170,8;s,1171,9,2;gN,1177,1,0,7;m4,1177.5,1,0,7;^,1183,0;^,1183,9,2+4;B,1184,0*4;^,1184,4;^,1185,0+4;B,1186,2+2;^,1186,3+2;^,1187,8,2;B,1187,9;s,1188,9,2;B,1189,0*2;^,1189,2;^,1189,8,2;B,1189,9;^,1190,0+3;^,1190,9,2+2;^,1191,7,2;B,1191,8;s,1192,9,2;B,1193,0+2;^,1193,1+2;^,1193,6,2+2;B,1193,7+2;^,1193,9,2;B,1194,8*2;^,1195,0;^,1195,9,2;B,1196,0;^,1196,1;^,1196,6,2+3;B,1196,7+3;B,1196,8*2;^,1197,0+3;^,1197,9,2;B,1198,8*2;^,1199,9,2;m1,1204,1,0,7;^,1209,0+2;^,1209,9,2+4;q,1210,7;q,1211,0;^,1212,0;q,1212,6;q,1213,0;s,1213,9,2;^,1214,0+2;q,1214,5;^,1214,9,2+2;m4,1220,1,0,7;^,1225,0;B,1226,0*3;/,1226,3,3;/,1226,4;^,1227,0+3;/,1227,3,2;/,1227,4,1;B,1228,1;^,1228,2;^,1228,9,2+4;s,1230,0;/,1230,1,3;/,1230,2;^,1230,8,2;^,1231,0+3;/,1231,1,2;/,1231,2,1;/,1233,3,3;/,1233,4;B,1234,0*3;/,1234,3,2;/,1234,4,1;^,1235,0+4;^,1235,9,2;/,1236,1,3;/,1236,2;s,1236,9,2;/,1237,1,2;/,1237,2,1;^,1237,9,2;s,1238,9,2;v1,1243,1,0,7;m0,1243.5,1,0,7;dO,1244,1,0,7;q,1250,5;q,1253,5;^,1256,0+3;^,1256,9,2+2;q,1259,4;q,1263,4.5;w,1267,4;q,1269,4.5;^,1270,0+3;c,1270,2;^,1271,9,2+2;q,1278,4;s,1280,0+3;q,1280,4;^,1281,9,2;s,1282,9,2;q,1287,4;w,1291,4.5;^,1295,0+2;s,1295,9,2+2;dF,1302,1,0,7;v2,1302.5,1,0,7;m1,1303,1,0,7;^,1308,0;^,1308,9,2;B,1309,0+3;^,1309,1;B,1309,6*4;B,1310,1+2;B,1310,6*4;B,1311,6*4;^,1312,0+3;^,1312,9,2+3;B,1315,0+3;B,1315,1+3;^,1315,2;^,1315,8,2;B,1315,9+3;B,1316,2+2;B,1317,3;^,1318,0;s,1318,9,2;s,1319,0;^,1319,9,2+2;^,1320,0;B,1321,0*5;^,1321,5+2;s,1321,9,2+2;B,1322,0*5;B,1323,0*5;^,1323,9,2+4;^,1324,0+2;s,1326,0;B,1331,0+9;^,1331,1+3;^,1331,6,2;B,1331,7*3;^,1332,7,2;B,1332,8*2;^,1333,8,2;B,1333,9;B,1334,1+6;^,1334,2+2;^,1334,9,2+5;B,1336,2+4;^,1336,3;B,1337,3+3;^,1337,4+3;v1,1345,1,0,7;m4,1345.5,1,0,7;^,1350,0;^,1350,9,2;B,1351,0*4;B,1351,8*2;^,1352,0+3;^,1352,9,2+4;B,1355,0+4;^,1355,1;B,1356,1+3;B,1356,6*4;B,1357,7*3;B,1358,2;B,1358,8*2;^,1359,0+3;s,1359,9,2+2;^,1361,9,2+2;B,1362,0*3;^,1362,3;B,1363,0*3;B,1363,8*2;^,1364,0+2;^,1364,9,2+4;s,1366,0;^,1367,0;m3,1372,1,0,7;zM,1372.5,1,0,7;^,1377,0;/,1377,9,3;w,1378,0;oy,1378,3;/,1378,9,2;/,1379,0;^,1379,9,2;B,1380,0+2;/,1380,1;/,1380,9,3;/,1381,1,1;w,1381,8;/,1381,9,2;/,1382,0,1;^,1382,9,2+7;^,1383,0+6;w,1385,3;/,1389,0;B,1390,0+4;/,1390,1;ob,1390,7;B,1391,1+2;/,1391,2;/,1392,2,1;w,1392,4;/,1393,1,1;^,1393,9,2;/,1394,0,1;s,1394,9,2;^,1399,0;^,1399,9,2;B,1400,0*2;B,1400,7*3;^,1401,0+6;^,1401,9,2+4;w,1404,6;oy,1404.5,3;B,1405,5*5;B,1406,5*5;s,1407,0;B,1407,5*5;s,1408,9,2+2;gN,1414,1,0,7;m0,1414.5,1,0,7;zN,1415,1,0,7;B,1416,7+40;^,1419,6,2;s,1420,6,2;^,1421,6,2;s,1422,6,2;^,1423,6,2;s,1424,6,2;^,1425,6,2;^,1426,0+2;s,1426,6,2;^,1427,6,2;B,1428,0+6;s,1428,6,2;^,1429,6,2;s,1430,6,2;^,1431,6,2;s,1432,6,2;^,1433,6,2;^,1434,0+6;ob,1434,3.5;gN,1438,1,0,7;^,1440,6,2;v2,1445,1,0,7;m2,1445.5,1,0,7;w,1450,4;q,1450,5;w,1454,3;q,1456,5;^,1456,7,2+3;s,1458,0;^,1459,0+7;w,1461,3;q,1462,2;s,1466,0+5;w,1468,4;oy,1468.5,5.5;q,1469,4;s,1473,0+2;^,1474,7,2+2;v1,1480,1,0,7;m0,1480.5,1,0,7;B,1486,3+3;^,1491,0;B,1492,0+3;B,1492,1+3;^,1495,0;v2,1501,1,0,7;m4,1501.5,1,0,7;s,1506,0;/,1506,9,3;^,1507,0;/,1507,9,2;/,1508,0;q,1508,1;/,1508,9,3;B,1509,0+2;/,1509,1;q,1509,6;/,1509,8,3;B,1509,9+2;/,1510,1,1;/,1510,8,2;/,1511,0,1;q,1511,8;/,1511,9,2;^,1512,0+2;q,1512,2;/,1512,9,3;/,1513,8,3;B,1513,9+6;q,1514,0;/,1514,7,3;B,1514,8+4;/,1515,6,3;B,1515,7+2;/,1516,6,2;q,1517,4;/,1517,7,2;/,1518,8,2;^,1519,0;/,1519,9,2;v1,1524,1,0,7;m0,1524.5,1,0,7;dO,1525,1,0,7;q,1533,4;q,1535,4.5;q,1538,5;^,1539,0+3;^,1539,9,2+2;dF,1547,1,0,7;v2,1547.5,1,0,7;m4,1548,1,0,7;zM,1548.5,1,0,7;^,1553,0+5;/,1553,9,2;s,1558,0;^,1559,0+2;s,1561,0;^,1562,0+2;s,1564,0;^,1565,0;B,1566,0*4;/,1566,4,1;B,1567,0*3;/,1567,3,1;B,1572,0+19;B,1572,1+18;B,1572,2+14;B,1572,3+14;/,1572,9,2;/,1573,4;B,1574,4+8;/,1581,5;/s,1582,4,1;/s,1584,4;/s,1585,4,1;/s,1586,2,1;/s,1586,8,3;B,1587,8*2;/s,1588,2;/,1588,8,2;B,1588,9+3;B,1589,2;/,1589,3,1;/s,1590,1,1;/s,1590,7,3;^,1595,0+6;/,1595,8,2;B,1595,9+7;^,1596,8,2;/,1597,8,3;/s,1598,6,3;B,1598,8+2;/s,1599,6,2;/,1600,8,2;s,1601,0;/,1601,8,3;m1,1606,1,0,7;zN,1606.5,1,0,7;^,1612,0+2;s,1612,9,2;^,1613,8,2;B,1613,9;s,1614,0+2;^,1614,9,2+7;^,1616,0+2;B,1618,0*3;^,1618,3;^,1619,0+2;v1,1626,1,0,7;m2,1626.5,1,0,7;zM,1627,1,0,7;^,1634,7,2+6;og,1639,1;^,1640,0+3;^,1641,7,2+2;v2,1647,1,0,7;m4,1647.5,1,0,7;zN,1648,1,0,7;gF,1648.5,1,0,7;gN,1652,1,0,7;gF,1656,1,0,7;/,1661,9,3;/,1662,9,2;^,1663,9,2+2;/,1664,0;/,1665,0,1;w,1665,6;s,1665,9,2;^,1666,0+2;^,1666,9,2;s,1667,9,2;gN,1672,1,0,7;m0,1672.5,1,0,7;^,1684,2,2+4;B,1684,3+4;s,1691,0+15;od,1694,2.5,1;q,1698,11;m1,1711,1,0,7;^,1716,3,2+2;B,1716,4*6;B,1717,4*6;^,1718,4,2+2;B,1718,5*5;B,1719,5*5;^,1720,5,2+2;B,1720,6*4;B,1721,6*4;^,1722,6,2;B,1722,7*3;^,1723,0;^,1723,7,2+2;B,1723,8+2;B,1723,9+11;s,1724,0;B,1725,0+9;^,1725,1;^,1725,8,2+5;B,1726,1+4;^,1726,2;B,1727,2;^,1727,3;^,1728,2+2;^,1730,1+4;^,1730,7,2+3;B,1730,8+4;^,1733,6,2;B,1733,7;m4,1739,1,0,7;/,1744,0;/,1744,9,3;/,1745,0,1;/,1745,2,3;/,1745,3;/,1745,9,2;/,1746,0;/,1746,2,2;/,1746,3,1;^,1746,9,2+2;B,1747,0+8;/,1747,1;B,1748,1+6;/,1748,2;/,1748,8,3;/,1748,9;B,1749,2+4;/,1749,3;/,1749,8,2;/,1749,9,1;B,1750,3+2;/,1750,4;^,1750,9,2;/,1751,4,1;/,1752,3,1;/,1753,2,1;/,1753,9,3;/,1754,1,1;/,1754,8,3;B,1754,9+4;/,1755,0,1;/,1755,7,3;B,1755,8+2;^,1756,0+4;/,1756,7,2;/,1757,1,3;/,1757,2;/,1757,8,2;/,1758,1,2;/,1758,2,1;/,1758,9,2;^,1759,9,2+2;B,1765,0+18;B,1765,1+2;/,1765,2;B,1765,6+4;B,1765,7+18;B,1765,8+18;B,1765,9+18;/,1766,2,1;/,1767,1,1;/,1767,5,3;/,1768,5,2;/,1769,1;/,1769,6,2;B,1770,1+13;/,1770,2;/,1771,2,1;/,1771,6,3;B,1772,6+2;/,1774,2;/,1774,6,2;B,1775,2+2;/,1775,3;/,1776,3,1;/,1777,2,1;/,1777,6,3;/,1778,2;B,1778,6+2;/,1779,2,1;/,1780,2;/,1780,6,2;B,1781,2;/,1782,2,1;/,1782,6,3;m1,1787,1,0,7;B,1792,0+11;B,1792,1+11;^,1792,2+11;^,1792,7,2+11;B,1792,8+11;B,1792,9+11;c,1805,4.5;m4,1808,1,0,7;B,1813,4*6;/,1814,0;/,1814,4,2;B,1814,5+13;B,1814,6+13;B,1814,7+13;B,1814,8+13;B,1814,9+13;B,1815,0;/,1816,0,1;/,1816,4,3;/,1817,3,3;B,1817,4+2;/,1818,3,2;/,1819,0;/,1819,4,2;/,1820,0,1;/,1821,4,3;/,1822,0;/,1822,4,2;B,1823,0;/,1824,0,1;/,1824,4,3;B,1825,4;/,1826,0;/,1826,4,2;v1,1832,1,0,7;m3,1832.5,1,0,7;^,1837,0;^,1837,9,2;B,1838,0*3;B,1838,8*2;^,1839,0+3;^,1839,9,2+3;B,1842,0*2;B,1842,8*2;v2,1848,1,0,7;m2,1848.5,1,0,7;^,1856,7,2;^,1857,5,2;B,1857,6*2;B,1859,5+3;B,1859,6+11;^,1859,7,2;^,1860,4,2;B,1860,7;^,1861,7,2+4;^,1863,0+2;B,1865,0*2;^,1865,2;s,1865,7,2+7;^,1866,0+2;B,1868,0*2;^,1868,2;^,1869,0+2;^,1872,7,2;^,1873,4,2;B,1873,5*3;s,1874,7,2+2;^,1876,6,2;B,1876,7;^,1877,7,2+3;^,1879,0+2;v1,1886,1,0,7;m3,1886.5,1,0,7;gN,1891,1,0,7;gF,1895,1,0,7;^,1899,0;^,1899,9,2;B,1900,0*2;^,1900,8,2+2;B,1900,9+2;^,1901,0+4;^,1902,9,2;s,1903,9,2+2;B,1905,0;op,1905,3.5;B,1905,7*3;gN,1911,1,0,7;v2,1911.5,1,0,7;m4,1912,1,0,7;/,1917,0,1;/,1917,4,3;B,1917,5+18;B,1917,6+18;B,1917,7+18;B,1917,8+18;B,1917,9+18;/,1918,3,3;B,1918,4+13;/,1919,3,2;/,1927,3,3;B,1928,3+2;/,1930,3,2;/,1931,0;/,1931,4,2;/,1932,0,1;/,1932,4,3;B,1933,4;/,1934,0;/,1934,4,2;B,1939,0+16;B,1939,1+16;B,1939,9+3;B,1942,2+3;B,1942,3+3;B,1945,9+6;B,1951,2+4;B,1951,3+3;B,1951,4+3;B,1954,9;m1,1960,1,0,7;zM,1960.5,1,0,7;B,1966,0+12;B,1966,1+10;B,1966,2+8;^,1966,3+2;^,1966,8,2;B,1966,9;^,1967,9,2;B,1968,3+4;^,1968,4+4;s,1968,9,2;^,1969,9,2+3;^,1972,3+2;^,1972,8,2+4;B,1972,9+12;^,1974,2+2;^,1975,7,2+2;^,1976,1+2;B,1976,8+8;^,1977,6,2+2;B,1977,7+7;s,1978,0;^,1979,0+2;^,1979,5,2+2;B,1979,6+5;^,1981,4,2+3;B,1981,5+3;^,1988,9,2;^,1989,0+3;^,1989,5,2;B,1989,6*4;s,1990,9,2;^,1991,9,2;s,1992,0;s,1992,9,2;B,1993,0;^,1993,1;^,1993,6,2;B,1993,7*3;^,1994,0+4;^,1994,9,2+5;/,1996,6,3;/,1996,7;/,1997,6,2;/,1997,7,1;s,1998,0;v1,2004,1,0,7;m2,2004.5,1,0,7;zN,2005,1,0,7;s,2011,7,2;w,2012,3;^,2012,4,2;B,2012,5*3;s,2013,7,2+2;^,2015,4,2;B,2015,5*3;w,2016,5;s,2018,0;B,2022,0*3;B,2023,1+5;B,2023,2;v2,2030,1,0,7;m1,2030.5,1,0,7;B,2035,4*6;B,2036,4*6;^,2037,3,2;B,2037,4*6;B,2038,4*6;B,2039,5*5;^,2040,5,2;B,2040,6*4;B,2041,6*4;^,2042,0;B,2042,7+12;B,2042,8+12;B,2042,9+12;B,2043,0+5;^,2043,1;^,2043,6,2;B,2045,1;s,2048,0;B,2048,6+6;^,2049,0;^,2049,5,2;s,2050,0;^,2051,0;B,2051,5+3;^,2052,4,2;^,2058,9,2;^,2059,0+7;^,2059,6,2;B,2059,7*3;^,2060,7,2+2;B,2060,8+2;B,2060,9+2;^,2062,9,2+2;^,2064,7,2;B,2064,8*2;^,2065,9,2+2;s,2066,0;m4,2072,1,0,7;zM,2072.5,1,0,7;^,2077,9,2+6;^,2078,3,2;/,2078,4,3;/,2078,5;B,2078,6*3;/,2079,4,2;/,2079,5,1;/,2083,4,3;/,2083,5;s,2083,9,2;/,2084,4,2;/,2084,5,1;^,2084,9,2+2;^,2086,8,2;s,2086,9,2;^,2087,0;^,2087,9,2;s,2088,0;s,2088,9,2;B,2089,0*2;^,2089,2;^,2089,9,2+2;^,2090,0;s,2091,0;s,2091,9,2;B,2096,0+2;/,2096,1;/s,2096,6,2;B,2096,8+19;B,2096,9+19;B,2097,1;/s,2098,0,1;/s,2098,6,3;/s,2099,4,3;B,2099,6+15;B,2099,7+16;/,2100,3,3;B,2100,4+11;B,2100,5+11;B,2101,3+9;/,2110,3,2;/s,2111,4,2;/,2114,0;/,2114,6,2;^,2119,0+3;B,2119,7*3;/,2120,7,2;B,2120,8+15;B,2120,9+15;/,2121,7,3;/s,2122,5,3;B,2122,7+9;/,2123,4,3;B,2123,5*2;/s,2124,4,2;B,2124,6;/,2125,6,2;/,2126,6,3;/s,2127,4,3;B,2127,6+2;/,2128,4,2;B,2128,5;/s,2129,5,2;^,2130,0;s,2131,0;/,2131,7,2;^,2132,0+2;/,2132,7,3;/,2133,7,2;B,2134,0*2;/,2134,2,1;/,2134,7,3;^,2139,0+7;/,2140,2,3;/,2140,3;/,2141,2,2;/,2141,3,1;q,2143,1;s,2143,9,2;/,2144,8,3;/,2144,9;/,2145,8,2;/,2145,9,1;q,2146,6;^,2146,9,2;s,2147,9,2;/,2148,4,3;/,2148,5;^,2148,9,2+3;/,2149,4,2;/,2149,5,1;q,2150,5;/,2151,6,3;/,2151,7;s,2151,9,2;/,2152,6,2;/,2152,7,1;^,2152,9,2+4;/,2154,7,3;/,2154,8;/,2155,7,2;/,2155,8,1;s,2156,9,2;zN,2161,1,0,7;m0,2166,1,0,7"}];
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
      if (mu.src === 'file') { const b = await Files.get(mu.key); if (!b) throw new Error('That song file isn\'t on this computer. Pick it again in 🎵 Music.'); url = URL.createObjectURL(b); }
      const el = new Audio(); el.preload = 'auto';
      await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('The song took too long to load.')), 25000); el.addEventListener('loadedmetadata', () => { clearTimeout(t); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(t); no(new Error(mu.src === 'ng' ? 'Newgrounds didn\'t give us song ' + mu.id + '.' : 'That song couldn\'t be loaded.')); }, { once: true }); el.src = url; el.load(); });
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
    const link = (t, f) => { const b = btn(t, () => { const u = f(); if (u) window.open(u, '_blank', 'noopener'); }); return b; }; ngHelp.append(link('🔎 Find songs', () => 'https://www.newgrounds.com/audio'), ' ', link('🎧 Open this song\'s page', () => ngId(ng.value) ? 'https://www.newgrounds.com/audio/listen/' + ngId(ng.value) : (say('Type the song\'s number first.'), ''))); box.append(ngHelp);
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
      catch (e) { if (test === me) stop(); say('😕 ' + (e.message || e) + (mu.src === 'ng' ? ' The artist may not allow it. If the song\'s page has a Download button, download it there and choose "A song file on this computer".' : '')); } });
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
      if (o.k === 'sp' && !opts.editor) continue;
      drawObj(g, v, o, t, { used: used && used.has(o.id), collected: o.k === 'c' && got && got.has(o.coin), editor: opts.editor, sel: opts.sel && opts.sel.has(o) });
    }
  }
  function drawObj(g, v, o, t, f) {
    const ink1 = v.line || '#ffffff', ink2 = ink1 + '40', kd = KINDS[o.k] || {}, X = sx(v, o.x + 0.5), Y = sy(v, o.y + 0.5), s = v.px;
    g.save(); g.translate(X, Y); if (v.mirror) g.scale(-1, 1);
    const turn = -(o.r || 0) * Math.PI / 2;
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
      if (o.k === 'od' || o.k === 'oD') { g.rotate(-[0, 45, 0, -45][o.r & 3] * Math.PI / 180); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(R * 0.7, 0); g.lineTo(-R * 0.3, -R * 0.45); g.lineTo(-R * 0.3, R * 0.45); g.fill(); }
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
      g.rotate(-(p.flip ? -p.rot : p.rot)); const k = s * 0.55;
      g.fillStyle = c1; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.moveTo(k * 0.8, 0); g.lineTo(-k * 0.6, -k * 0.6); g.lineTo(-k * 0.3, 0); g.lineTo(-k * 0.6, k * 0.6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = c2; g.beginPath(); g.moveTo(k * 0.35, 0); g.lineTo(-k * 0.3, -k * 0.25); g.lineTo(-k * 0.3, k * 0.25); g.fill();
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
    st.lv = lv; st.lvl = build(lv); st.practice = !!opts.practice; st.test = opts.test || null; st.bot = opts.bot || null;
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
          step(run, lvl, { hold, press }, { holdBuffer: st.bot ? true : st.set.holdBuffer });
          if (wasG && !run.ps[0].grounded && run.ps[0].vy * -down(run.ps[0]) > 1) st.jumps++;
          press = false;
          if (st.set.trail) { const p = run.ps[0]; if (p.mode === 'wave' || p.mode === 'rocket' || p.mode === 'swing' || p.mode === 'spider') { if (st.trailT === undefined || st.trailT < 0 || run.t < st.trailT || run.t - st.trailT > 0.015) { st.trail.push(run.ps.map(q => [q.x + size(q) / 2, q.y + size(q) / 2, q.mode])); st.trailT = run.t; if (st.trail.length > 90) st.trail.shift(); } } else if (st.trail.length) st.trail.shift(); }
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
    if (st.trail.length > 1) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; for (let k = 0; k < run.ps.length; k++) { g.strokeStyle = st.set.col2; g.globalAlpha = 0.75; g.lineWidth = Math.max(3, px * (run.ps[k].mode === 'wave' ? 0.22 : 0.1)); g.beginPath(); let first = true; for (const pt of st.trail) { const q = pt[k]; if (!q) continue; const X = sx(v, q[0]), Y = sy(v, q[1]); if (first) { g.moveTo(X, Y); first = false; } else g.lineTo(X, Y); } g.stroke(); } g.restore(); }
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
    const ed = st.ed = st.ed && st.ed.lv === lv ? st.ed : { lv, objs: lv.objs.map(o => Object.assign({}, o)), cam: { x: -3, y: -4.5, px: 40 }, kind: 'B', tool: 'build', cat: 'Blocks', sel: new Set(), undo: [], redo: [], rot: 0, lastPath: null, dirty: false };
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
      btn('🤖 Bot check', () => edBot(rt, st)), btn('⚙ Level', () => edSettings(rt, st)), btn('❔', () => edHelp(st)));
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
      if (ed.tool === 'build') { props.append(mk('span', '', 'Placing: ' + KINDS[ed.kind].name + '  ·  turn: ' + (KINDS[ed.kind].slope ? ['◢ up', '◣ down', '◤ up, on the ceiling', '◥ down, on the ceiling'] : ['up', 'right', 'down', 'left'])[ed.rot] + ' (R)  ·  right-drag or wheel to move around, Ctrl+wheel to zoom')); return; }
      if (!sel.length) { props.append(mk('span', '', ed.tool === 'edit' ? 'Click something to pick it, drag a box to pick many. Arrows move, R turns, Ctrl+C / Ctrl+V copy, Delete removes.' : 'Click or drag over things to remove them.')); return; }
      props.append(mk('span', '', sel.length + ' picked'));
      props.append(btn('⟳ Turn (R)', () => edTurn(st, 1)), btn('⇆ Flip', () => edFlip(st)), btn('⧉ Copy (Ctrl+D)', () => edDup(st)), btn('🗑 (Del)', () => edDelSel(st), 'warn'));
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
        if (o.k === 'od' || o.k === 'oD') props.append(mk('span', '', 'Dash: ' + ['straight', 'up 45°', 'straight', 'down 45°'][o.r & 3] + ' (turn it to change)'));
      }
    };
    st.layer.append(top, bot);
    st.layer.style.pointerEvents = 'none'; top.style.pointerEvents = bot.style.pointerEvents = 'auto';
    const tip = mk('div', 'pd-tip', ''); tip.style.bottom = '150px'; st.layer.append(tip); ed.tipEl = tip;
    drawPal(); setTool(ed.tool);
  }
  function edSave(st) {
    const ed = st.ed, lv = ed.lv; lv.objs = ed.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r || 0, a: o.a || 0 }));
    const all = mine(), i = all.findIndex(x => x.id === lv.id), sv = toSaved(lv);
    if (i >= 0) all[i] = sv; else all.unshift(sv);
    saveMine(all); ed.dirty = false;
  }
  function edDo(st) { const ed = st.ed; ed.undo.push(ed.objs.map(o => Object.assign({}, o))); if (ed.undo.length > 120) ed.undo.shift(); ed.redo = []; ed.dirty = true; }
  function edUndo(st) { const ed = st.ed; if (!ed.undo.length) return; ed.redo.push(ed.objs); ed.objs = ed.undo.pop(); ed.sel.clear(); ed.drawProps(); ed.dirty = true; }
  function edRedo(st) { const ed = st.ed; if (!ed.redo.length) return; ed.undo.push(ed.objs); ed.objs = ed.redo.pop(); ed.sel.clear(); ed.drawProps(); ed.dirty = true; }
  const edWorld = (st, e) => { const ed = st.ed, r = st.cv.getBoundingClientRect(); return { x: ed.cam.x + (e.clientX - r.left) / ed.cam.px, y: ed.cam.y + (r.height - (e.clientY - r.top)) / ed.cam.px }; };
  function edHit(st, w) {
    const ed = st.ed; let best = null;
    for (let i = ed.objs.length - 1; i >= 0; i--) { const o = ed.objs[i], kd = KINDS[o.k]; const tall = kd.portal ? 3 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0)) : 1, y0 = kd.portal ? o.y - 1 : o.y; const sl = kd.slope || [1, tall]; if (w.x >= o.x && w.x < o.x + sl[0] && w.y >= y0 && w.y < y0 + sl[1]) { best = o; break; } }
    return best;
  }
  function edPlace(st, w) {
    const ed = st.ed, x = Math.floor(w.x), y = Math.floor(w.y);
    if (y < 0 || x < 0) return;
    if (ed.objs.some(o => o.x === x && o.y === y && o.k === ed.kind)) return;
    const isSolid = k => KINDS[k].solid || KINDS[k].hazard || KINDS[k].slope;
    if (isSolid(ed.kind)) ed.objs = ed.objs.filter(o => !(o.x === x && o.y === y && isSolid(o.k)));
    const turnable = ed.kind === '^' || ed.kind === 's' || ed.kind === 'H' || KINDS[ed.kind].slope || KINDS[ed.kind].pad || ed.kind === 'od' || ed.kind === 'oD';
    const o = { k: ed.kind, x, y, r: turnable ? ed.rot : 0, a: KINDS[ed.kind].portal && ed.kind !== 'tp' ? 0 : ed.kind === 'ot' || ed.kind === 'tp' ? 3 : 0 };
    if (ed.kind === 'sp') o.a = 8; // cube at normal speed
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
    else if (d.kind === 'move') { const dx = Math.round(w.x - d.sx), dy = Math.round(w.y - d.sy); for (const [q, x, y] of d.start) { q.x = Math.max(0, x + dx); q.y = Math.max(0, y + dy); } ed.dirty = true; }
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
  function edTurn(st, n) { const ed = st.ed; if (ed.tool === 'build') { ed.rot = (ed.rot + n + 4) % 4; ed.drawProps(); return; } if (!ed.sel.size) return; edDo(st); for (const o of ed.sel) o.r = ((o.r || 0) + n + 4) % 4; }
  function edFlip(st) { const ed = st.ed; if (!ed.sel.size) return; edDo(st); const xs = [...ed.sel].map(o => o.x), mid = Math.min(...xs) + Math.max(...xs); for (const o of ed.sel) { o.x = mid - o.x - (KINDS[o.k].slope ? KINDS[o.k].slope[0] - 1 : 0); if (KINDS[o.k].slope) o.r = (o.r || 0) ^ 1; else if (o.r === 1 || o.r === 3) o.r = (o.r + 2) % 4; } }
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
    else if (k === 'KeyR' || k === 'KeyE') edTurn(st, 1); else if (k === 'KeyQ') edTurn(st, -1);
    else if (k === 'Delete' || k === 'Backspace') edDelSel(st);
    else if (k === 'Escape') { if (ed.sel.size) { ed.sel.clear(); ed.drawProps(); } else st.back && st.back(); }
    else if (k.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k)) {
      const dx = (k === 'ArrowRight' || k === 'KeyD') - (k === 'ArrowLeft' || k === 'KeyA'), dy = (k === 'ArrowUp' || k === 'KeyW') - (k === 'ArrowDown' || k === 'KeyS'), n = e.shiftKey ? 5 : 1;
      if (ed.sel.size && ed.tool === 'edit') { if (!e.repeat) edDo(st); for (const o of ed.sel) { o.x = Math.max(0, o.x + dx * n); o.y = Math.max(0, o.y + dy * n); } }
      else { ed.cam.x += dx * n * 2; ed.cam.y += dy * n * 2; }
      e.preventDefault();
    }
  }
  function edLevel(st) { const ed = st.ed; return Object.assign({}, ed.lv, { objs: ed.objs.map(o => ({ k: o.k, x: o.x, y: o.y, r: o.r || 0, a: o.a || 0 })) }); }
  function spFrom(o) { const a = o.a || 0; return { x: o.x, y: o.y, mode: MODES[a % 8], speed: Math.floor(a / 8) % 5, flip: !!(Math.floor(a / 40) % 2), mini: !!(Math.floor(a / 80) % 2), cy: o.y + 0.5 }; }
  function edTest(rt, st, fromStart) {
    const ed = st.ed, lv = edLevel(st);
    let from = null;
    if (fromStart) {
      const sps = ed.objs.filter(o => o.k === 'sp'); if (!sps.length) return toast(st, 'Put a Start position (in Special) first');
      const mid = ed.cam.x + (st.root.clientWidth / ed.cam.px) / 2; sps.sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid)); from = spFrom(sps[0]);
    }
    const editLv = ed.lv;
    startPlay(rt, st, Object.assign(lv, { id: 'test' }), { test: { from, back: () => openEditor(rt, st, editLv) } });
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
    b.innerHTML = '<b>🧱 Build (1)</b>: click or drag to place. R turns it.<br><b>✋ Edit (2)</b>: click to pick, Shift+click picks more, drag a box to pick many. Drag or use the arrows to move (Shift = 5 blocks). Ctrl+C / Ctrl+V copy and paste, Ctrl+D copies to the right, Del removes.<br><b>🧽 Delete (3)</b>: click or drag over things.<br><b>Moving around</b>: right-drag, mouse wheel (Shift+wheel = up/down), Ctrl+wheel zooms, arrows / WASD when nothing is picked.<br><b>▶ Test</b> plays from the start. Put a <b>Start position</b> (in Special) to test from the middle.<br><b>🤖 Bot check</b>: a bot tries to beat your level, and you can watch it.<br><b>Portals</b>: corridors for Rocket, Saucer, Wave, Swing (10 high) and Ball, Spider (8 high) start at the bottom of the portal. Use "Make taller by" to make a portal easier to fly into.<br>Ctrl+S saves.';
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
    if (ed.tool === 'build' && ed.mouse && !ed.drag) { g.save(); g.globalAlpha = 0.5; drawObj(g, v, { k: ed.kind, x: Math.floor(ed.mouse.x), y: Math.floor(ed.mouse.y), r: ed.rot, a: 0 }, st.time, {}); g.restore(); }
    if (ed.drag && ed.drag.kind === 'box') { const a = ed.drag.a, b = ed.drag.b; g.strokeStyle = '#4dff6a'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeRect(sx(v, Math.min(a.x, b.x)), sy(v, Math.max(a.y, b.y)), Math.abs(b.x - a.x) * v.px, Math.abs(b.y - a.y) * v.px); g.setLineDash([]); }
    ed.nameEl.textContent = (ed.lv.name || '') + (ed.dirty ? ' •' : '') + '  ·  ' + ed.objs.length + ' things';
    if (ed.tipEl && ed.mouse) ed.tipEl.textContent = 'x ' + Math.floor(ed.mouse.x) + '  y ' + Math.floor(ed.mouse.y);
  }
  PD._ui = { startPlay, showMenu, openEditor, showLevels };
}
