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
    if (!inp.hold) p.fresh = false;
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
        if (inp.hold && p.grounded) { p.vy = -d * (p.mini ? P.cube.jm : P.cube.j); p.grounded = false; }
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
        if (inp.hold && p.grounded) { p.robotT = 0; p.grounded = false; }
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
    if (p.mode === 'cube') { if (!p.grounded) p.rot += (p.flip ? 1 : -1) * DT * 7.2; else p.rot = Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2); }
    else if (p.mode === 'ball') p.rot += (p.flip ? 1 : -1) * DT * sp * 1.4;
    else if (p.mode === 'rocket' || p.mode === 'wave') p.rot = Math.atan2(p.vy, sp) * (p.mode === 'rocket' ? 0.6 : 1);
    else p.rot = 0;
  }
  function solidRect(o) { return o.box; }
  function overlaps(a0, a1, b0, b1) { return a0 < b1 && a1 > b0; }
  function collide(lvl, p, px, py) {
    const s = size(p), d = down(p);
    const slideCeil = p.mode !== 'cube' && p.mode !== 'robot';
    let landed = false;
    const near = lvl.near(p.x - 1, p.x + s + 1);
    // blocks
    for (const o of near) {
      if (!KINDS[o.k].solid) continue;
      const [bx0, by0, bx1, by1] = o.box;
      if (!overlaps(p.x + 0.02, p.x + s - 0.02, bx0, bx1) || !overlaps(p.y, p.y + s, by0, by1)) continue;
      const tol = Math.abs(p.vy) * DT + 0.06 + (p.mode === 'wave' ? 0.12 : 0);
      if (d < 0) {
        if (p.vy <= 0.0001 && py >= by1 - tol) { p.y = by1; if (p.vy < 0) p.vy = 0; landed = true; continue; }
        if (slideCeil && p.vy >= -0.0001 && py + s <= by0 + tol) { p.y = by0 - s; if (p.vy > 0) p.vy = 0; if (p.mode === 'swing' || p.mode === 'ball' || p.mode === 'spider') {} continue; }
      } else {
        if (p.vy >= -0.0001 && py + s <= by0 + tol) { p.y = by0 - s; if (p.vy > 0) p.vy = 0; landed = true; continue; }
        if (slideCeil && p.vy <= 0.0001 && py >= by1 - tol) { p.y = by1; if (p.vy < 0) p.vy = 0; continue; }
      }
    }
    // the floor (and the ceiling in flying modes)
    if (p.y <= p.floor) { p.y = p.floor; if (p.vy < 0) p.vy = 0; if (d < 0) landed = true; }
    if (p.ceil !== null && p.y + s >= p.ceil) { p.y = p.ceil - s; if (p.vy > 0) p.vy = 0; if (d > 0) landed = true; }
    if (p.ceil === null && p.y > 60) { p.dead = 'sky'; return; }
    p.grounded = landed;
    // crushed or ran into a wall: the middle of you is inside a block
    const m = s * 0.3, ix0 = p.x + s / 2 - m / 2, ix1 = ix0 + m, iy0 = p.y + s / 2 - m / 2, iy1 = iy0 + m;
    for (const o of near) {
      if (!KINDS[o.k].solid) continue;
      const b = o.box;
      if (overlaps(ix0, ix1, b[0], b[2]) && overlaps(iy0, iy1, b[1], b[3])) { p.dead = 'wall'; return; }
      // wave dies on any block side it pushes into
      if (p.mode === 'wave' && overlaps(p.x + s * 0.25, p.x + s * 0.75, b[0], b[2]) && overlaps(p.y + s * 0.25, p.y + s * 0.75, b[1], b[3])) { p.dead = 'wall'; return; }
    }
  }
  function spiderZip(lvl, p) {
    // zip to the nearest surface in the other direction, then gravity flips
    const s = size(p), up = -down(p);
    let target = null;
    for (const o of lvl.near(p.x - 1, p.x + s + 1)) {
      if (!KINDS[o.k].solid) continue; const b = o.box;
      if (!overlaps(p.x + 0.05, p.x + s - 0.05, b[0], b[2])) continue;
      if (up > 0 && b[1] >= p.y + s - 0.01) { const ny = b[1] - s; if (target === null || ny < target) target = ny; }
      if (up < 0 && b[3] <= p.y + 0.01) { const ny = b[3]; if (target === null || ny > target) target = ny; }
    }
    if (up > 0 && p.ceil !== null) { const ny = p.ceil - s; if (target === null || ny < target) target = ny; }
    if (up < 0) { const ny = p.floor; if (target === null || ny > target) target = ny; }
    p.flip = !p.flip; p.vy = 0;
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
  function portal(run, lvl, p, o, idx) {
    const kd = KINDS[o.k];
    if (kd.mode) {
      const was = p.mode; p.mode = kd.mode; p.dash = null; p.robotT = -1;
      if (CORRIDOR[p.mode]) { if (o.a > 0) { p.floor = Math.max(0, Math.round(o.y - 1)); p.ceil = p.floor + CORRIDOR[p.mode]; } else setCorridor(p, o.y + 0.5); } else { p.floor = 0; p.ceil = null; }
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
    else if (o.k === 'dO') { if (!run.dual) { run.dual = true; const q = Object.assign({}, p, { used: new Set(p.used), flip: !p.flip, vy: 0, dash: null }); if (p.ceil !== null) q.y = p.ceil - size(p) - (p.y - p.floor); run.ps.push(q); } }
    else if (o.k === 'dF') { if (run.dual) { run.dual = false; run.ps.length = 1; } }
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
  const BUILTIN = [{"name":"First Steps","diff":1,"song":"happy","bg":"#2f6bff","ground":"#1d3fa8","speed":1,"data":"s,18,0;^,29,0;B,30,0+3;s,41,0;B,43,0+7;s,50,0;^,58,0;^,69,0;B,71,0+9;^,80,0;s,89,0;s,100,0;c,111.5,2;^,112,0;B,114,0+7;^,121,0;m1,129,1,0,7;w,152,8;w,157,1;B,161,0*3;B,161,9;B,168,0+21;B,168,1+15;B,170,2+10;B,172,3+6;w,185,8;^,197,0+2;^,197,9,2+2;^,200,9,2;^,203,9,2;^,204,7,2+3;B,204,8+3;B,204,9+3;c,207.5,4;s,208,0;^,208,9,2;^,209,0+2;s,209,9,2;^,210,9,2;^,216,7,2;B,216,8*2;^,222,8,2;B,222,9;B,224,0;^,224,1;B,228,0;^,228,1;m0,236,1,0,7;s,244,0;s,252,0;^,264,0;^,275,0;B,277,0+2;s,287,0;s,295,0;B,297,0+7;c,302.5,2.5;^,304,0;^,313,0;B,315,0+10;s,325,0;B,326,0+10;^,336,0;^,345,0;s,354,0;B,356,0+2"},{"name":"Bounce Town","diff":1,"song":"menu","bg":"#ff4fa8","ground":"#a52a6d","speed":1,"data":"^,5,0;B,6,0+7;^,13,0;^,23,0;s,33,0;s,42,0;B,44,0+6;^,50,0;^,59,0;s,71,0;py,83.5,0;py,95.5,0;s,108,0;py,117.5,0;^,121,0;^,130,0;c,131,2.5;py,140.5,0;^,144,0;m1,153,1,0,7;B,160,8+5;B,160,9+19;^,162,0;B,166,0;^,166,1;B,169,0*2;^,169,2;B,172,0*2;^,172,2;^,175,0;B,177,8+2;^,184,8,2;B,184,9;B,188,0;^,188,1;B,191,0;^,191,1;^,191,9,2;^,196,0;^,198,7,2;B,198,8*2;B,204,9+17;B,207,0+9;B,210,1+3;B,216,8+5;B,219,7+2;B,226,0+17;w,227,9;B,228,1+10;B,229,2+7;w,241,8;m0,249,1,0,7;c,249,4.5;oy,260,2.5;oy,263,4.5;oy,267,6.5;^,281,0+13;oy,281,2.5;oy,283.5,5;oy,287.5,6.5;s,301,0;^,312,0;s,313,0;^,314,0;oy,314,1.5;s,315,0;^,316,0;s,317,0;oy,317,4;^,318,0;s,319,0;oy,319.5,6.5;^,320,0;s,321,0;^,322,0;s,323,0;^,324,0;^,333,0+17;oy,335,1.5;oy,337.5,4;oy,341,5.5;B,345,6+8;py,351.5,7;^,356,0;s,366,0;c,366,2;B,368,0+7;^,375,0;B,377,0+8;py,384.5,1;^,387,0;s,388,0;B,388,4+8;^,389,0;s,390,0;^,391,0;s,392,0;py,394.5,5;^,397,0;oy,397.5,10;s,398,0;^,399,0;s,400,0;^,401,0;s,402,0;^,403,0;s,404,0;s,412,0;py,422.5,0;^,425,0;s,426,0;^,427,0;B,427,2+2;s,428,0;^,429,0;s,430,0"},{"name":"Roll Call","diff":2,"song":"office","bg":"#e0a020","ground":"#8f6210","speed":1,"data":"py,4.5,0;^,7,0+16;B,9,2+7;oy,17.5,5;py,28.5,0;^,31,0+2;^,39,0+6;oy,40.5,2;py,51.5,0;^,54,0+6;oy,54.5,5;py,69.5,0;B,73,0;s,80,0+2;B,82,0+3;m2,91,1,0,7;w,117,3;B,119,5+3;B,119,6+10;^,122,7,2+7;^,125,0+2;w,126,2;w,133,4;w,138,4;^,142,0;B,147,0;^,148,0;B,149,0;B,150,3+9;B,150,4+2;^,152,0;B,153,0;^,154,0;^,154,7,2;B,155,0;B,155,7;^,156,0;^,156,7,2;B,157,0;B,157,7;B,159,0;^,160,0;B,161,0;^,162,0;B,163,0;^,164,0;B,165,0;^,168,0;B,168,4+4;B,168,5+2;B,169,0;s,177,7,2+3;^,180,4,2;B,180,5*3;s,182,7,2+2;c,183,2.5;s,185,0+3;B,188,0*2;^,188,2;s,189,0+3;s,195,7,2+3;^,199,6,2;B,199,7;B,201,3+2;B,201,4+6;s,204,0;gN,210,1,0,7;m0,219,1,0,7;op,228.5,2;op,231,3;op,234,3.5;op,247,2;op,250,3;oy,252.5,3.5;^,265,0+10;op,266,2.5;op,268.5,3;op,270.5,4.5;^,285,0;s,286,0;op,286.5,2;^,287,0;s,288,0;^,289,0;op,289.5,3;s,290,0;^,291,0;s,292,0;^,303,0+11;op,304,2.5;oy,306,3.5;op,309,6;m1,319,1,0,7;B,326,8*2;B,327,9+9;B,328,0;^,328,1;B,332,0;^,332,1;B,334,8+2;c,337.5,3;^,341,0;^,341,9,2;B,342,0+2;^,342,1+2;^,346,0,2+2;B,346,1+2;B,346,2+2;^,346,3+2;^,350,0;^,351,1,2+2;B,351,2+2;^,351,3+2;s,355,0;^,355,9,2;w,361,8;w,365,1;w,369,9;^,379,0+6;^,379,9,2+6;^,381,8,2+3;s,385,0+2;s,385,9,2;B,386,1;^,386,2;^,386,9,2+3;^,387,0+7;s,389,9,2;^,390,8,2*2;^,391,9,2+2;s,393,9,2;s,394,0;^,394,9,2;^,395,0+3;s,395,9,2+2;^,397,9,2;B,403,8+3;B,403,9+3;B,404,7+2;B,405,6;B,412,6*4;B,417,0+2;B,417,1+2;B,417,8+2;B,417,9+2;B,424,0*3;m2,430,1,0,7;s,440,7,2+2;q,441,4;B,444,2+2;B,444,3+12;s,444,7,2+3;q,445,5;s,448,7,2+3;s,449,0+3;q,452,5;s,452,7,2+5;q,457,4;s,459,7,2+4;s,463,0;B,469,0+2;^,469,1+2;B,472,3+8;B,472,4+2;B,475,0+2;^,475,1+2;B,479,0+2;^,479,1+2;B,484,0+2;^,484,1+2;^,493,6,2+2;B,493,7+2;^,498,6,2+2;B,498,7+2;c,501.5,2.5;gN,509,1,0,7;m0,517,1,0,7;op,521.5,2.5;^,522,0+8;oy,524.5,3;^,535,0+2;B,537,0+7;s,544,0+2;py,551.5,0;^,554,0;s,555,0;op,564.5,2.5;s,565,0+2;py,578.5,0;s,581,0+6;B,582,3+3"},{"name":"Sky Hopper","diff":2,"song":"rpg","bg":"#18b8c9","ground":"#0d6f7a","speed":1,"data":"^,4,0+7;oy,6,2;s,20,0+6;oy,21,2.5;^,33,0+6;oy,35,2;B,39,0*3;B,40,0*3;^,41,0+2;^,49,0+2;py,56.5,0;^,59,0;s,60,0;oy,60.5,4;^,61,0;s,62,0;^,63,0;s,64,0;^,65,0;^,74,0;op,74,2.5;py,83.5,0;^,86,0+2;^,97,0+2;op,97.5,2.5;m3,107,1,0,7;s,129,0;^,130,0;s,131,0;q,131,4;^,132,0+2;q,133,2;s,134,0;^,135,0+8;q,135,2;q,139,1;^,140,9,2+3;q,141,1;^,147,0+19;^,153,3,2+3;B,153,4+3;^,153,5+3;^,161,4,2+2;B,161,5+2;^,161,6+2;^,170,0+3;s,173,0;B,174,0;^,174,1;s,175,0;B,176,0;^,176,1;^,176,9,2+3;^,177,0+2;B,179,0;^,179,1;s,179,9,2;s,180,0;^,180,9,2;^,181,0+6;s,181,9,2;^,182,9,2;s,183,9,2;^,184,9,2+2;s,186,9,2;B,187,0*2;^,187,2;^,188,0+3;c,191.5,7.5;^,195,0+2;s,195,9,2;^,196,9,2;s,197,0;s,197,9,2+2;^,198,0+4;^,199,9,2+4;s,202,0;^,203,0+6;s,203,9,2;^,204,9,2+3;s,207,9,2;^,208,9,2+2;s,209,0;^,210,0+2;s,210,9,2;^,211,9,2;B,212,0;B,212,8*2;s,213,0;^,213,9,2+3;^,214,0+2;^,220,0+16;^,220,9,2;w,228,3;m0,240,1,0,7;pp,250.5,0;B,253,0+3;pp,263.5,0;pp,273.5,0;B,276,0+7;^,283,0;s,284,0;B,284,2+10;^,285,0;s,286,0;^,287,0;s,288,0;^,289,0;s,290,0;^,291,0;pp,293.5,3;^,296,0+13;B,297,2+6;B,303,4+3;pp,315.5,0;^,325,0+2;^,335,0;s,336,0;pp,342.5,0;pp,354.5,0;B,357,0+3;m2,367,1,0,7;^,373,5,2;B,373,6*2;c,377,2.5;s,377,7,2;B,380,0;^,380,1;B,385,0*3;^,385,3;s,391,7,2+3;^,395,6,2;B,395,7;s,396,7,2;B,405,0+2;^,405,1+2;B,417,3+2;B,417,4+10;^,417,6,2+2;B,417,7+2;B,423,0+2;^,423,1+2;^,423,6,2+2;B,423,7+2;m3,434,1,0,7;^,442,0+3;^,442,9,2;B,443,1+4;B,443,9+4;s,445,0;^,446,0+4;^,447,9,2+3;B,448,1+4;s,450,0;^,451,0+3;s,454,0;^,455,0+2;^,461,0;B,462,0*3;^,463,0+2;s,465,0+2;^,467,0;^,467,9,2;B,468,0*3;^,469,0+6;B,475,0*6;B,476,0*6;^,477,0+2;s,479,0;B,480,0*5;^,481,0;B,486,0+17;B,486,1+17;B,486,2+10;B,488,3+2;^,488,4;^,494,3;^,497,2;^,498,9,2+3;B,500,2+3;^,501,3;B,507,0+23;B,507,1+23;B,507,2+23;^,508,9,2;s,509,9,2;^,510,9,2+2;B,514,3;B,519,3+11;B,520,4+10;B,522,5+8;c,528.5,9;m0,534,1,0,7;s,541,0+14;oy,542,2;oy,545.5,4;oy,548.5,6;pp,561.5,0;oy,563.5,2.5;^,564,0;s,565,0;^,566,0;s,567,0;oy,567,4.5;^,568,0;s,569,0;^,570,0;s,571,0;^,577,0;^,586,0;s,596,0+7;oy,598,2;s,610,0;pp,617.5,0;B,620,0+8;pp,627.5,1;^,630,0"},{"name":"Upside Town","diff":2,"song":"mystery","bg":"#2f8fd0","ground":"#174f7a","speed":1,"data":"s,4,0+12;oy,5,2.5;B,8,3+10;pp,17.5,4;^,20,0+2;s,28,0+9;oy,29.5,2;B,33,2+7;pp,38.5,3;oy,40.5,5.5;B,42,0+2;^,53,0;^,63,0+2;pp,72.5,0;B,75,0+6;^,81,0;oy,81.5,3.5;s,82,0;^,83,0;s,84,0;^,85,0;s,86,0;B,90,8+36;ob,99,2.5;ob,109,5;B,114,6+31;^,116,5,2+2;^,117,0+12;ob,119,2;q,128,5;ob,128.5,3;B,132,7+56;^,136,0+9;ob,137.5,2;ob,144.5,2.5;^,145,6,2;s,146,6,2;^,147,6,2;s,148,6,2;^,149,6,2;s,150,6,2;^,151,6,2;s,152,6,2;^,153,6,2;s,154,0+18;s,154,6,2;^,155,6,2;ob,155.5,2;c,160,6;^,164,6,2;gN,170,1,0,7;^,172,6,2;m1,178,1,0,7;gF,183,1,0,7;^,205,8,2;B,205,9;w,208,1;^,211,8,2;B,211,9;q,215,7;B,218,5*5;B,232,8+2;B,232,9+2;B,233,7;B,239,5*5;B,245,0+2;B,245,8*2;B,246,9;gN,253,1,0,7;B,260,0+14;B,260,7+5;B,260,8+6;B,260,9+8;^,262,1;^,262,6,2;^,268,1;B,269,1+5;B,270,2+4;^,272,3;B,273,3;m0,279,1,0,7;B,283,7+32;pb,290.5,0;pb,298.5,6,2;B,303,6+42;pb,306.5,0;c,307,2.5;^,309,0+21;^,315,5,2;^,323,5,2;gN,328,1,0,7;B,333,8+53;pb,336.5,0;s,340,0+2;B,340,7;pb,344.5,5,2;s,347,7,2+14;^,355,0;s,356,0;pb,362.5,0;^,365,0+6;gN,368,1,0,7;s,370,7,2+2;m2,377,1,0,7;^,383,6,2+2;B,383,7+2;B,389,0+2;^,389,1+2;^,401,6,2+2;B,401,7+2;s,409,0+6;q,410,4;q,416,3;s,417,0+3;s,421,7,2+3;q,426,4;s,426,7,2+3;q,430,5;s,430,7,2+2;^,438,0+7;c,443,7;B,445,1+12;B,445,2+3;^,447,0+4;^,449,7,2+4;^,452,0+4;B,454,4+3;B,454,5+4;^,455,7,2;gN,461,1,0,7;m0,471,1,0,7;B,471,7+73;^,476,0;s,476,6,2+6;B,477,0+7;pb,483.5,1;q,487,0;gN,488,1,0,7;^,490,6,2;^,498,0+10;^,498,6,2;ob,499,2;s,506,6,2+8;ob,507,3.5;pb,515.5,0;s,518,0+11;s,527,6,2+2;ob,528,4"},{"name":"Zig Zag","diff":3,"song":"chase","bg":"#7d3cff","ground":"#4a1fa6","speed":1,"data":"^,4,0+2;B,4,6+4;B,6,0+7;^,13,0+2;^,23,0+2;q,30,5;^,31,0;B,32,0+7;B,32,1+7;py,37.5,2;B,40,0+3;op,41,7;B,44,0*6;B,45,0*6;q,45,10;B,46,0*6;^,47,0+3;^,56,0+6;oy,58,2;B,62,0+8;B,62,1+8;B,62,7+4;py,69.5,2;^,72,0+7;oy,72.5,7;m4,84,1,0,7;^,104,0+2;s,104,9,2;^,105,9,2+5;s,106,0;^,106,5,2;B,106,6*3;^,107,0+3;s,110,0+2;s,110,9,2;^,111,9,2;^,112,0+4;s,112,9,2;^,113,9,2;s,114,9,2+2;^,115,6,2+3;B,115,7+3;^,115,8+3;s,116,0;^,116,9,2+4;^,117,0+3;^,125,0;^,125,9,2;^,128,0;^,128,9,2;^,130,0;^,130,9,2+2;^,131,0,2+2;B,131,1+2;^,131,2+2;^,132,7,2+2;B,132,8+2;^,132,9+2;^,133,0;^,135,0;^,135,9,2;^,136,7,2+3;B,136,8+3;B,136,9+3;^,140,9,2+3;^,141,4,2+2;B,141,5+2;^,141,6+2;B,149,0+20;B,149,1+20;B,149,8+19;B,149,9+20;B,150,2+7;^,151,3;c,153.5,5;^,156,3;B,160,7+7;^,162,2;^,162,6,2;^,166,2;^,166,6,2;B,173,7+20;B,173,8+20;B,173,9+20;B,175,0;^,175,1;^,179,0;B,181,6+11;B,182,5+9;B,183,4+7;B,198,0*3;B,198,8+2;B,198,9+2;B,199,0*3;B,206,0+2;B,206,7*3;B,207,6*4;B,213,0*3;B,213,8*2;B,218,0*3;B,218,8*2;m0,223,1,0,7;B,229,7+57;ob,232.5,2.5;^,234,0;s,235,0;^,236,0;s,237,0;^,238,0;s,239,0;^,240,0;s,241,0;^,241,6,2;^,242,0;s,243,0;^,244,0;s,245,0;^,246,0;s,247,0;^,248,0;s,249,0;^,249,6,2+2;^,250,0;s,251,0;^,252,0;s,253,0;^,254,0;s,255,0;^,256,0;s,257,0;^,258,0;^,258,6,2;s,259,0;^,260,0;s,261,0;^,262,0;s,263,0;^,264,0;s,265,0;^,266,0;pb,268.5,6,2;B,272,8+38;^,276,0+2;pb,287.5,0;q,291,0+3;c,291,7;gN,292,1,0,7;^,294,7,2;m3,300,1,0,7;^,308,0+6;s,308,9,2;B,309,7+4;^,309,9,2+3;s,312,9,2+2;B,314,0+4;B,314,9+4;^,318,0+2;B,318,2+4;s,318,9,2;^,319,9,2+3;s,320,0;^,321,0+3;s,322,9,2;^,323,9,2+5;s,324,0;^,325,0+2;s,327,0;^,332,0+4;s,336,0;B,337,0*4;^,337,4;^,338,0+2;B,340,0*5;^,340,5;^,341,0;s,342,0+3;^,345,0;B,350,0+13;B,350,1+13;B,350,2+13;B,350,3+13;B,359,4+4;B,362,5;^,367,0+3;s,370,0;^,371,0+15;^,374,1+3;^,378,9,2;^,379,7,2;B,379,8;s,379,9,2;^,380,9,2+4;^,384,1+3;s,384,9,2;^,385,9,2+3;s,386,0;^,387,0;m4,393,1,0,7;w,401,7;s,402,0;^,402,9,2+3;^,403,0+2;w,404,2;^,406,0+2;^,406,9,2+2;w,408,8;^,411,0+2;^,411,9,2;s,412,9,2;w,413,1;^,414,0;s,414,9,2;s,415,0+2;^,415,9,2+2;s,421,0;B,421,8+19;B,421,9+19;B,423,0*3;^,423,3;^,424,0+4;c,424,5;B,428,0*3;^,428,3;^,429,0+3;B,432,0;^,432,1;B,432,7+8;s,433,0;^,434,0+2;B,436,0;^,436,1;^,438,0;s,439,0;^,445,0;q,445,8;s,445,9,2;q,446,3;q,447,8;q,448,3;q,449,8;^,450,0;q,450,3;^,450,9,2;q,451,8;^,452,0+7;q,452,3;^,452,9,2+3;q,453,8;q,454,3;q,455,8;s,455,9,2;q,456,3;^,456,9,2+3;q,457,8;q,458,3;q,459,8;^,460,0;q,460,3;^,460,9,2;^,462,0;q,462,3;s,462,9,2;^,468,0;s,468,9,2+2;B,469,0+4;B,469,7+4;^,470,9,2;^,473,0+4;^,473,9,2+4;B,475,1+4;B,475,7+4;^,478,0;^,478,9,2;s,480,0;s,480,9,2;B,485,0+15;B,485,1+15;B,485,2+6;B,485,3+3;B,485,8+15;B,485,9+15;B,494,7+6;m0,504,1,0,7"},{"name":"Shrink Ray","diff":3,"song":"office","bg":"#d048b8","ground":"#7a1f6a","speed":1,"data":"pp,3.5,0;^,4,4,2+3;B,4,5+3;B,6,0+7;pp,11.5,1;^,14,0;^,21,4,2+5;B,21,5+5;^,23,0;s,24,0;w,30,4;pp,31.5,0;B,34,0+3;pp,43.5,0;q,45,6;^,46,0;pp,52.5,0;pp,60.5,0;oy,63,2;^,64,0+3;B,66,8+3;^,77,0+10;oy,78,2.5;oy,81,4.5;q,84,10;zM,93,1,0,7;^,116,0;^,123,0;^,132,0;s,139,0;B,140,0+9;s,149,0+10;B,150,1+7;zN,164,1,0,7;m1,168,1,0,7;c,171,2;zM,172,1,0,7;B,194,0*3;B,195,0*3;B,202,0*6;B,208,0*4;B,208,9;^,216,0+3;^,216,8,2+2;B,216,9+2;^,218,9,2+2;^,221,9,2;s,222,9,2;s,223,0;^,223,9,2;^,224,0;^,224,7,2+4;B,224,8+4;^,224,9+4;s,225,0;^,226,0;^,228,0;^,228,9,2;^,230,0+5;^,230,9,2+3;^,233,7,2+3;B,233,8+3;B,233,9+3;^,236,9,2;zN,241,1,0,7;s,249,0+2;q,250,4;^,251,0;s,252,0;q,252,4;^,253,0;s,254,0+2;q,254,3;^,256,0+3;q,256,2;^,256,9,2;q,257,9;q,258,1;^,258,9,2+2;s,259,0;q,259,8;^,260,0;s,260,9,2;q,261,7;^,262,9,2;m2,268,1,0,7;zM,274,1,0,7;^,280,5,2;B,280,6*2;s,284,0+3;B,287,0;^,287,1;s,289,0;B,289,4+2;B,290,0*2;^,290,2;B,290,3+4;s,291,0+2;zN,297,1,0,7;^,303,7,2+5;^,310,0+7;c,315.5,7;^,318,0;^,319,7,2+2;^,323,7,2+4;zM,333,1,0,7;^,339,0+3;w,346,3;B,349,5+2;B,349,6+11;^,352,0;^,355,0+5;^,355,7,2+8;w,356,2;zN,367,1,0,7;m3,371,1,0,7;zM,377,1,0,7;B,384,0+13;B,384,1+13;B,384,2+12;B,384,3+12;B,384,4+7;B,386,5+4;B,394,4;zN,403,1,0,7;^,411,0;^,411,9,2+2;s,412,0;^,413,0+2;^,413,1,2+2;B,413,2+2;^,413,3+2;s,413,9,2+2;s,415,0;^,415,9,2+8;^,416,0,2+4;B,416,1+4;B,416,2+4;^,416,3+4;^,420,0+6;^,421,1,2+2;B,421,2+2;^,421,3+2;s,426,0;^,426,2,2+2;B,426,3+2;^,426,4+2;^,427,0+3;B,434,0+19;B,434,1+19;B,434,2+19;B,434,3+19;B,434,4+19;B,434,5+19;^,436,6;^,439,6;^,443,6;^,447,6;^,451,6;m0,458,1,0,7;c,459,7.5;zM,467,1,0,7;^,476,0;s,486,0+11;op,487.5,1.5;oy,489.5,1.5;oy,492,3.5;w,500,2;^,506,0+8;oy,506,1.5;oy,509,2.5;zN,520,1,0,7;py,523.5,0;^,526,0;oy,526.5,5;s,527,0;w,527,10;^,528,0;s,529,0;^,530,0;s,531,0;B,537,5+3;^,538,0;s,539,0;^,547,0;s,548,0"},{"name":"Metal Legs","diff":3,"song":"battle","bg":"#ff7a1a","ground":"#a8480a","speed":1,"data":"^,4,0+2;B,4,6+3;q,11,5;s,12,0+7;oy,14.5,2;q,18,8;^,26,0+2;B,28,0+3;^,38,0;s,39,0;oy,39.5,2;^,40,0;s,41,0;^,42,0;s,43,0;B,43,2+7;^,44,0;s,45,0;^,46,0;s,47,0;^,48,0;s,49,0;^,50,0;s,51,0;^,52,0;q,57,5;s,59,0+9;oy,60.5,2.5;B,63,3+3;m5,74,1,0,7;^,92,0+2;B,103,0+2;^,115,0;B,116,0+8;^,125,0+2;B,125,1+2;s,135,0+12;B,137,2+7;^,152,0;^,159,0;q,160,0;^,170,0+29;B,174,1+6;c,176,2;B,181,2+7;B,188,3+8;m0,204,1,0,7;or,212,2.5;or,216.5,7;or,220.5,11.5;^,236,0;s,237,0;^,238,0;or,238,2;s,239,0;^,240,0;s,241,0;^,242,0;or,242,6.5;s,243,0;^,244,0;s,245,0;or,245.5,11.5;^,246,0;s,247,0;^,248,0;s,249,0;^,250,0;s,251,0;^,252,0;s,253,0;^,254,0;w,260,6;^,261,0;s,262,0;or,262.5,2.5;^,263,0;s,264,0;^,265,0;s,266,0;or,266.5,6.5;^,267,0;s,268,0;^,269,0;s,270,0;or,270.5,11.5;^,271,0;s,272,0;^,273,0;s,274,0;^,275,0;s,276,0;^,277,0;s,278,0;^,279,0;m4,285,1,0,7;zM,290,1,0,7;^,297,0+11;^,297,9,2+7;s,304,9,2;^,305,1;^,305,9,2+2;s,307,9,2;B,312,0+18;B,312,1+18;B,312,2+18;B,312,9+18;zN,334,1,0,7;c,334.5,5.5;B,342,8+4;B,342,9+5;B,344,0*3;^,344,3;^,345,0+2;^,348,0;^,348,9,2;B,349,0*4;^,349,4;^,350,0+2;^,350,9,2+2;s,353,0;^,353,9,2+2;^,354,0;zM,359,1,0,7;^,366,0;^,366,9,2;B,367,2+8;B,367,8+8;^,369,0;^,369,9,2;s,371,0;s,371,9,2;^,373,0+3;s,373,9,2;^,374,9,2+2;zN,381,1,0,7;m0,386,1,0,7;pr,396.5,0;pr,408.5,0;^,421,0+2;w,421,5;pr,430.5,0;^,433,0+7;B,434,4+9;q,438,8;pr,441.5,5;^,445,0+3;pr,455.5,0;^,458,0+3;m5,467,1,0,7;oy,471,1.5;^,472,0+11;oy,474,4;w,474,9;oy,476.5,6.5;^,488,0;c,488,1.5;B,489,0+7;^,496,0+2;s,503,0+2;s,512,0+18;B,512,6+2;B,514,1+10;B,518,5+2;oy,524,4.5;q,528,10;^,536,0+2;oy,536,1;py,546.5,0;q,547,7;^,549,0+3;^,559,0;py,564.5,0;B,565,8+2;^,567,0;s,568,0;oy,568,4.5;^,569,0;s,570,0;^,571,0;s,572,0;B,572,4+3;B,573,0*4;s,575,0+2;m0,584,1,0,7"},{"name":"Looking Glass","diff":4,"song":"mystery","bg":"#ff9d2e","ground":"#8a4f0f","speed":1,"data":"^,4,0+2;q,4,5;^,11,0;s,12,0;oy,12.5,2.5;^,13,0;s,14,0;^,15,0;s,16,0;^,21,0;q,22,0;^,29,0+3;B,30,6+4;^,36,0+2;q,37,5;s,43,0+2;B,45,0+4;q,49,0+2;q,49,7;^,59,0;B,60,0+3;B,60,5+3;^,70,0+2;B,71,5+4;^,76,0;B,77,0+7;q,79,5;py,83.5,1;q,86,0+3;^,86,8,2+4;B,86,9+4;^,95,0+20;q,95,5;oy,96.5,2.5;or,99,5;oy,103,9.5;or,105.5,12;xR,120,1,0,7;B,130,0+2;^,139,0;q,139,6;s,140,0;oy,140,2;^,141,0;s,142,0;^,143,0;s,144,0;^,145,6,2+4;B,145,7+4;s,152,0+2;q,152,6;B,162,0+11;B,162,6+3;^,173,0;s,174,0;c,174.5,2.5;xN,181,1,0,7;m1,184,1,0,7;xR,188,1,0,7;^,194,0+2;s,194,9,2;^,195,9,2;s,196,0;^,196,8,2+3;s,196,9,2;^,197,0+2;^,197,9,2+3;s,199,0;^,200,0+2;^,200,8,2;s,200,9,2;^,201,9,2+8;^,204,5,2;B,204,6*3;q,214,8;q,215,2;^,216,0;q,216,8;s,216,9,2;q,217,1;w,218,0;q,218,8;^,218,9,2;q,219,0;q,220,7;^,221,0+3;w,221,6;^,221,9,2+6;q,222,5;s,224,0;q,224,6;^,225,0;s,226,0;q,226,6;q,227,0;^,228,0;q,228,6;s,228,9,2;q,229,0;w,229,6;^,229,9,2+6;^,230,0;q,230,6;q,232,5;^,239,9,2;^,240,8,2;B,240,9;^,241,0+2;^,241,9,2+2;s,244,0;^,244,1,2+2;B,244,2+2;^,244,3+3;^,244,9,2+6;^,245,0;^,246,0,2+2;B,246,1+2;^,246,2+2;^,248,0;s,249,0;^,252,0;B,252,6*3;s,252,9,2;s,254,0;s,254,9,2;xN,260,1,0,7;B,267,0+7;B,267,1+6;B,267,2+5;B,267,3+4;B,268,4+2;B,273,9+10;^,275,7,2;B,275,8+8;B,276,7+5;B,277,6+3;^,280,6,2;B,282,0;m5,288,1,0,7;B,296,0;^,297,0;w,298,5;B,303,0+11;B,306,1+8;^,312,2+2;s,314,0;B,315,0*4;q,315,8;B,316,0*4;s,317,0+2;^,325,0;s,326,0;B,326,5+3;q,331,3;pp,334.5,0;c,335,2;B,337,0+6;q,343,0;^,344,0;q,346,5;^,352,0;pp,359.5,0;B,360,5+5;^,362,0;s,367,0+7;op,370,3;^,371,7,2+3;B,371,8+3;^,382,0+3;m2,390,1,0,7;xR,393,1,0,7;B,396,2+3;B,396,3+9;^,398,7,2;^,399,4,2+2;B,399,5+2;^,399,6,2+2;B,399,7+2;^,401,0+3;^,401,7,2+4;^,405,6,2+2;B,405,7+2;^,410,0;B,411,0+2;^,411,1+2;B,412,2+6;B,412,3+3;^,413,0+3;xN,420,1,0,7;^,427,7,2+4;w,428,4;^,431,0+5;B,434,4+6;B,434,5+2;^,438,0+5;w,439,3;^,444,0;^,445,7,2;^,450,7,2;B,451,7;^,452,7,2;B,453,7;^,454,7,2+3;B,457,0;B,457,7;^,459,0+2;B,461,0;^,462,0;B,463,0;^,464,7,2;B,465,7;^,466,7,2+3;B,469,7;B,470,2+2;B,470,3+4;^,470,7,2+3;B,473,7;^,474,0;^,474,7,2;B,475,0;^,476,0;^,476,7,2;B,477,0;gN,483,1,0,7;c,483,6.5;m3,491,1,0,7;xR,495,1,0,7;B,502,0+15;B,502,1+15;B,502,2+15;B,502,3+15;B,503,4+14;B,506,5+6;B,516,5;xN,523,1,0,7;^,530,0;s,530,9,2;B,531,0*2;B,531,8+8;B,531,9;s,532,0;B,532,1+3;^,532,9,2+3;^,533,0+2;B,535,0+5;B,535,9;^,536,9,2;s,537,9,2;^,538,9,2;^,539,1;^,539,8,2;B,539,9;^,540,0+2;^,540,9,2;B,541,2+4;B,541,9+4;B,542,0*2;^,543,0+3;^,545,9,2;^,550,0;^,550,9,2;s,551,0;q,551,9;^,552,0+2;s,552,9,2;q,553,9;B,554,0;q,554,1;B,554,9;^,555,0+2;q,555,9;q,556,1;^,556,9,2;s,557,0+2;q,557,9;^,558,9,2;^,559,0+5;q,559,3+2;q,562,4;B,564,0*4;q,564,4;^,565,0+2;s,567,0;^,568,0;q,568,1;s,569,0+2;q,570,1;^,570,9,2+2;^,571,0;m0,577,1,0,7"},{"name":"Web Walker","diff":4,"song":"spooky","bg":"#3b2fc9","ground":"#221a80","speed":1,"data":"B,1,7+87;q,2,6;pb,4.5,0;^,7,0+14;^,13,6,2+2;pb,22.5,6,2;^,25,6,2;s,26,6,2;^,27,6,2;pb,30.5,0;^,33,0;s,34,0;^,35,0;gN,35,1,0,7;^,37,6,2;^,45,0;^,45,6,2+21;^,51,0+2;B,53,0+5;^,58,0+2;B,60,0+5;^,65,0+7;ob,66,3.5;gN,70,1,0,7;^,72,6,2;m6,77,1,0,7;B,100,3+3;B,100,4+2;^,105,7,2+4;B,113,4+3;B,113,5+7;^,116,0;^,117,7,2+8;w,125,3;^,132,0+8;B,134,4+9;B,134,5+2;^,141,0+6;^,144,3,2+2;B,144,4+2;^,144,5+2;B,148,1+7;B,148,2+2;^,150,7,2+3;^,158,0;B,159,0;^,160,0;B,161,0;^,162,0;^,166,7,2;B,167,7;^,168,7,2;B,169,7;^,170,7,2;B,171,7;c,174,7;^,178,0+2;^,182,7,2;^,185,7,2;^,197,0;^,203,7,2+6;B,208,2+2;B,208,3+3;gN,214,1,0,7;m0,222,1,0,7;B,222,8+38;oy,231,2;og,234,5;gN,242,1,0,7;B,247,7+53;^,252,0+32;oy,252,2;^,252,6,2+2;og,255,4.5;^,256,6,2;q,257,6;^,267,6,2;s,268,6,2;^,276,6,2;s,277,6,2;gN,282,1,0,7;^,284,6,2;m4,290,1,0,7;^,296,9,2;q,297,6;q,298,0;^,298,9,2+2;^,299,0;w,300,1;q,300,2;s,301,0;q,301,7;^,301,9,2+8;q,302,0;^,303,0;q,303,6;s,304,0;^,305,0+2;q,305,4;s,307,0;q,307,6;^,308,0;^,313,0;^,313,9,2;^,314,5,2;B,314,6*4;s,315,0;^,315,9,2+4;^,316,0+3;q,316,5;q,318,5;B,319,0;^,319,1;^,319,5,2;B,319,6*4;s,320,0;q,320,5;^,320,9,2;B,321,0;^,321,1;^,321,6,2;B,321,7*3;^,322,0;q,322,7;^,322,9,2;B,323,0;^,323,1;^,323,8,2;B,323,9;^,324,0;q,324,9;q,325,3;c,330.5,5;B,331,0+17;B,331,1+17;B,331,2+17;B,331,8+6;B,331,9+6;B,332,7+5;^,338,3+2;^,338,9,2;B,340,3+8;B,340,4+8;^,340,9,2+2;B,343,5+5;^,343,9,2+3;s,346,9,2;^,347,9,2;^,352,0+4;s,352,9,2;B,353,1;^,353,2;^,353,7,2+2;B,353,8+2;^,353,9,2+3;s,356,0;s,356,9,2;^,357,0+2;B,357,1;^,357,2;^,357,9,2+7;s,359,0;^,359,7,2;B,359,8;^,360,0+5;s,364,9,2;s,365,0+2;^,365,4,2;B,365,5*4;^,365,9,2+2;^,372,0+3;q,372,4;B,372,5+8;s,372,9,2;^,373,9,2+4;q,375,0;^,376,0+2;B,376,1+4;s,377,9,2;s,379,0;s,379,9,2;q,380,5;^,381,0+3;q,381,1;^,381,9,2+2;B,382,1+4;q,382,7;B,382,8+4;s,383,9,2;^,386,0;s,386,9,2;m6,391,1,0,7;zM,399,1,0,7;^,404,0+4;q,405,3;s,410,7,2;q,412,2;s,413,0+2;q,416,3;s,417,7,2;^,418,7,2+2;B,419,4*2;s,420,0;B,420,5+3;zN,425,1,0,7;B,430,2+6;B,430,3+2;^,431,0;B,432,0+2;^,432,1+2;^,432,7,2+2;^,434,0+2;^,438,7,2;B,439,5+2;B,439,6+8;^,441,7,2+6;B,442,0+2;^,442,1+2;^,444,0+6;B,445,1+7;B,445,2+2;B,449,5+3;B,449,6+4;^,449,7,2;zM,455,1,0,7;q,462,2;s,462,7,2;s,464,0+6;B,467,1+5;B,467,2+2;q,467,5;s,469,7,2;^,470,0;s,472,0+4;q,472,4;zN,482,1,0,7;m0,485,1,0,7;B,485,7+70;c,487,1.5;^,490,0+15;oy,490,2;^,490,6,2;s,491,6,2;^,492,6,2;og,493,4.5;s,493,6,2;^,494,6,2;s,495,6,2;^,496,6,2;^,503,6,2;ob,504,4;s,504,6,2;^,505,6,2;s,506,6,2;^,507,6,2;s,508,6,2;^,509,6,2;^,510,0+2;s,510,6,2;^,511,6,2;s,512,6,2;^,513,6,2;s,514,6,2;^,515,6,2;s,516,6,2;^,517,0+22;^,517,6,2;s,518,6,2;^,519,6,2;oy,519.5,2;s,520,6,2;^,521,6,2;og,522,4.5;s,522,6,2;^,523,6,2;s,524,6,2;^,525,6,2;B,531,6;^,532,6,2;gN,537,1,0,7;^,539,6,2;B,542,8+50;oy,546.5,2.5;^,547,0;s,548,0;^,549,0;og,549,5;s,550,0;^,551,0;s,552,0;^,553,0;s,554,0;^,555,0;s,556,0;^,557,0;s,558,0;^,559,0;^,559,7,2;s,560,0;s,560,7,2;oy,560.5,5;^,561,0;^,561,7,2;s,562,0;s,562,7,2;^,563,0;og,563,2;^,563,7,2;s,564,0;s,564,7,2;^,565,0;^,565,7,2;s,566,0;s,566,7,2;^,567,0;^,567,7,2;s,568,7,2;^,569,7,2;s,570,7,2;^,571,7,2;s,572,7,2;^,573,7,2;^,574,0+2;s,574,7,2;^,575,7,2;s,576,7,2"},{"name":"Turbo Lane","diff":4,"song":"chase","bg":"#e23b3b","ground":"#8f1f1f","speed":1,"data":"^,4,0+2;B,4,5+2;B,6,0+7;^,13,0;s,14,0;^,15,0;or,15,3;s,16,0;^,17,0;s,18,0;^,19,0;B,19,5+7;s,20,0;^,21,0;s,22,0;^,23,0;s,24,0;^,25,0;s,26,0;^,27,0;s,28,0;^,29,0;py,35.5,0;q,36,8;s,38,0+7;oy,39,5;s,51,0+8;or,53,2;^,65,0;s,66,0;w,66,6;B,67,0+4;^,71,0+3;v2,79,1,0,7;B,91,0+7;^,109,0+3;B,109,6+4;pr,119.5,0;q,120,7;^,122,0+11;oy,125,5.5;B,127,11+3;^,138,0+3;B,141,0+3;q,141,6;pr,151.5,0;^,154,0+6;pr,165.5,0;c,165.5,2;^,168,0+10;oy,170.5,6;^,179,5,2+5;B,179,6+5;^,185,0;q,186,0;m1,194,1,0,7;B,202,0+4;B,202,7+4;^,202,9,2;q,203,1;s,203,9,2;^,204,9,2;^,206,0;q,206,7;^,206,9,2+3;s,207,0;^,208,0;q,208,6;s,209,9,2;q,210,5;^,210,9,2;^,216,0;^,216,9,2;B,217,0;B,217,8*2;^,218,0;^,218,9,2;B,220,0*3;B,220,9;^,221,0;^,221,9,2;s,222,0;q,222,9;^,223,0;^,223,9,2;B,224,0*3;B,224,9;w,227,0+2;^,227,9,2;^,229,0;^,229,9,2+2;s,230,0;w,231,7;s,232,0;^,232,9,2;s,239,0+2;s,239,9,2;^,240,8,2+4;B,240,9+4;^,241,0;s,242,0;^,243,0;^,245,0;s,245,9,2;s,246,0;^,246,9,2;^,247,5,2+2;B,247,6*4;s,248,0;B,248,6;^,248,7;^,248,9,2+2;^,249,0;B,250,0;B,250,6*4;^,251,0;^,251,9,2;B,257,0+24;B,257,1+24;B,257,2+11;B,258,3+8;^,259,4;B,260,4+5;q,263,5;^,265,4;^,268,2;q,268,9;q,269,2;B,269,9+12;B,270,8+4;^,271,2;^,271,7,2;q,272,7;q,274,8;q,275,2;B,276,2+5;^,276,3;^,276,8,2;q,277,3;B,278,3+3;B,285,0+3;B,285,7+22;B,285,8+22;B,285,9+22;^,286,6,2+2;s,288,0;B,288,6+9;^,290,0;B,291,5+3;s,292,0;s,294,0;^,295,0+2;B,297,0+9;^,297,6,2+2;^,298,1+2;B,300,1+3;s,306,0;m0,312,1,0,7;ok,324,2.5;c,328.5,1.5;ok,331,2.5;s,338,0+3;^,338,5,2+2;B,338,6+2;ok,341,2;^,346,0+2;ok,348,2.5;q,348,5;^,353,0+3;B,354,6+2;ok,356.5,2;q,361,4;s,363,0+2;ok,365,2.5;B,371,5+5;^,372,0+3;s,379,0+3;ok,382.5,2;m2,388,1,0,7;xR,392,1,0,7;^,397,7,2+2;^,399,0+2;B,401,0*2;^,401,2;^,402,2,2+3;B,402,3+3;^,402,4+3;^,403,0+2;B,405,0*2;^,405,2;s,409,7,2+7;B,412,4+2;B,412,5+6;s,415,0;^,420,0+7;^,421,1,2+3;B,421,2+3;^,422,3+2;^,427,7,2+2;B,429,3+3;B,429,4+8;^,431,7,2+3;^,433,0+4;^,436,7,2+4;^,440,3,2;B,440,4+3;B,440,5+3;^,440,6+3;B,441,2+2;B,441,3+10;^,441,7,2+6;^,445,0+3;^,449,0;^,449,7,2+3;s,456,7,2+2;w,457,3;q,457,5;B,459,4+2;B,459,5+8;s,459,7,2+7;^,463,0+2;s,465,0+2;s,467,7,2;w,468,5;^,468,7,2+7;w,472,5;^,474,0+6;q,479,2;s,480,0+4;w,481,2;^,484,7,2;xN,490,1,0,7;v3,493,1,0,7;m0,496,1,0,7;c,500,1.5;q,501,0+3;B,503,5+5;B,504,0+5;py,508.5,1;^,511,0;s,512,0;^,513,0;oy,513.5,6;s,514,0;^,515,0;s,516,0;^,517,0;oy,517.5,8.5;s,518,0;^,519,0;s,520,0;^,521,0;s,522,0;^,523,0;oy,523,10.5;s,524,0;^,525,0;s,526,0;^,527,0;s,528,0;^,529,0;s,530,0;^,531,0;s,532,0;^,533,0;s,534,0;s,541,0+3;py,553.5,0;^,556,0+6;^,569,0;s,570,0;^,571,0;q,571,5;s,572,0;oy,572,2;^,573,0;s,574,0;^,575,0;s,576,0;^,577,0;s,578,0;^,579,0;^,588,0+2;ok,590,2.5;py,596.5,0;s,599,0+3;ok,601.5,5"},{"name":"Pendulum","diff":4,"song":"mystery","bg":"#21a35b","ground":"#13663a","speed":1,"data":"B,1,8+66;^,2,7,2;s,3,7,2;^,4,0+2;^,4,7,2;s,5,7,2;^,6,7,2;s,7,7,2;^,8,7,2;s,9,7,2;^,10,7,2;s,11,7,2;^,12,7,2;^,13,0;s,13,7,2;q,14,0;^,14,7,2;B,15,0+5;s,15,7,2;^,16,7,2;s,17,7,2;^,18,7,2;s,19,7,2;^,20,0+11;^,20,7,2;s,21,7,2;B,22,1+6;^,22,7,2;s,23,7,2;^,24,7,2;s,25,7,2;^,26,7,2;s,27,7,2;^,28,7,2;s,29,7,2;^,30,7,2;s,31,7,2;^,32,7,2;s,33,7,2;^,34,7,2;s,35,7,2;^,36,0+16;^,36,7,2;s,37,7,2;^,38,7,2;oy,38.5,2;s,39,7,2;^,40,7,2;og,41,4.5;s,41,7,2;^,42,7,2;s,43,7,2;^,44,7,2;s,45,7,2;gN,49,1,0,7;^,51,7,2;B,54,7+51;^,59,0;^,59,6,2+8;^,65,0+24;oy,66,2.5;og,68.5,5;B,70,6+2;^,72,6,2;^,79,6,2+3;op,81,4;ok,83.5,3;gN,87,1,0,7;^,89,6,2;m7,95,1,0,7;^,116,9,2+6;w,117,5;^,123,9,2+3;w,124,5;^,127,9,2+4;w,128,8;B,129,0+2;B,130,1;^,137,0;B,138,0*5;^,138,5;^,141,0;B,142,0*3;^,142,3;^,143,0;B,144,0*2;^,144,2;^,145,0;^,145,9,2+2;s,146,0;^,151,0+2;s,151,9,2+2;B,152,8+4;^,154,0;^,154,9,2+2;s,155,0;B,157,8+4;^,158,0+2;s,158,9,2;^,159,9,2;s,160,0;s,160,9,2;^,161,0;^,161,9,2+4;B,163,5+4;s,165,9,2;^,168,9,2+2;^,174,0+3;s,177,0;^,178,0+2;c,179.5,8;s,180,0;^,181,0+5;B,181,1*4;^,181,5;s,186,0;^,187,0+7;^,189,9,2+6;^,191,1+3;s,194,0;s,201,0;^,201,9,2;^,203,0;^,205,0+2;^,205,1,2+4;B,205,2+4;B,205,3+4;^,205,4+4;^,211,0;^,213,0;s,218,0;^,219,0;B,224,0;B,224,9+9;B,225,8+7;^,226,7,2;B,227,7+4;B,228,6+2;^,230,6,2;B,233,0+9;B,234,1+8;^,234,2;B,235,2+7;B,236,3+6;B,239,4+3;^,239,5;m5,248,1,0,7;zM,254,1,0,7;B,259,0+2;^,266,0;s,267,0;^,268,0;q,271,4;^,273,0+2;^,281,0;q,282,0+2;^,288,0;zN,294,1,0,7;s,304,0+3;w,306,5;B,307,0+7;^,311,1;s,322,0+2;B,324,0+3;m6,333,1,0,7;B,336,4+2;B,336,5+5;^,338,0;^,338,7,2+4;c,343,7;^,344,0+4;^,344,2,2+3;B,344,3+3;B,344,4+3;^,344,5+3;^,355,0+2;B,356,3+3;B,356,4+2;^,361,7,2;^,362,6,2;B,362,7;B,370,0*2;^,370,2;s,371,0;B,371,3+5;B,371,4+2;^,372,0;s,373,0+5;s,373,7,2;B,378,0*2;^,378,2;s,379,0;s,385,7,2+9;q,386,2;B,386,5+3;B,386,6+7;s,388,0+2;q,393,5;^,394,7,2;s,397,0+3;q,397,2;^,400,0;q,402,3;s,403,7,2;q,408,4;gN,414,1,0,7;m7,421,1,0,7;zM,425,1,0,7;s,433,0;q,434,5;^,435,0;q,436,5;^,437,0+2;^,438,1,2+2;B,438,2+2;^,438,3+2;q,440,2;^,441,0+5;^,441,9,2+3;q,442,1;q,443,7;q,444,1;^,444,7,2+3;B,444,8+3;^,444,9+3;q,446,1;^,448,0+2;q,448,2;^,448,9,2;s,450,0;q,450,3;B,456,0+13;B,456,1+12;B,456,2+10;B,456,3+9;B,456,4+8;B,456,5+7;B,457,6;^,466,9,2;w,469,6;^,470,9,2;B,471,5*5;w,473,5;^,474,9,2+2;B,476,0+3;B,477,1+2;B,478,2;zN,483,1,0,7;s,491,0;^,492,0;^,494,0+2;c,495.5,8;^,496,0,2+4;B,496,1+4;B,496,2;^,496,3+3;^,497,2+3;^,499,9,2+3;^,500,0+2;^,502,7,2+4;B,502,8+4;B,502,9+4;s,506,9,2;^,507,9,2;s,512,0;s,512,9,2;B,513,0+5;B,513,7+4;B,513,8*2;^,514,9,2+3;^,517,1;B,518,1+4;B,518,7+5;^,519,0+5;^,519,9,2+3;^,522,6,2;B,522,8*2;^,523,9,2+2;s,525,9,2;gN,530,1,0,7;m0,535,1,0,7;oy,543,2.5;^,544,0+3;pr,553.5,0;^,556,0;s,557,0;B,558,0+6;B,558,1+6;B,558,2+6;B,558,3+6;B,563,9+4;^,564,0+3;^,573,0+2;pr,582.5,0;w,583,8;^,585,0+8;oy,587,5.5;q,588,11"},{"name":"Dash Signal","diff":5,"song":"battle","bg":"#14a58a","ground":"#0a5f50","speed":1,"data":"od,10,2,1;s,24,0+7;B,25,5+2;od,25.5,2.5;s,39,0+8;od,40,2.5;B,46,6+3;^,52,0;s,53,0;od,53,2.5,1;^,54,0;q,54,7;s,55,0;^,56,0;s,57,0;^,58,0;s,59,0;^,60,0;s,61,0;^,68,0;s,69,0;od,69.5,2,1;^,70,0;s,71,0;^,72,0;s,73,0;^,74,0;s,75,0;^,76,0;s,77,0;^,77,9,2+4;B,77,10+4;^,83,0;s,84,0;q,84,6;od,84.5,2;^,85,0;s,86,0;^,87,0;s,88,0;^,89,0;q,89,6;s,90,0;^,91,0;^,97,0+9;od,98.5,2;m1,111,1,0,7;s,117,0;^,117,9,2+7;op,117.5,5.5;^,118,0+3;q,119,3;s,121,0;q,121,3;^,122,0;B,123,0+2;^,123,1+2;q,123,2;q,124,9;q,125,0;^,125,9,2+3;^,126,0+2;q,126,8;s,132,9,2+2;q,133,7;q,135,8;^,136,0+3;q,136,1;^,136,9,2+3;^,137,1,2+4;B,137,2+4;^,137,3+4;q,137,8;op,139,5.5;^,141,0;q,142,4;s,143,0+2;q,144,4;q,146,5;^,147,0+4;q,148,4;^,155,0;^,155,9,2;^,156,7,2;B,156,8*2;s,157,0;^,157,9,2;^,158,0+2;s,158,9,2;^,159,9,2;^,161,0;^,161,7,2;B,161,8*2;s,162,0;^,162,9,2;^,163,0;oy,163,4.5;s,163,9,2;q,164,9;B,165,0*3;^,165,3;^,166,0;^,166,9,2+3;B,167,0*3;^,167,3;^,168,0;^,173,0;B,173,6+7;B,173,7+7;B,173,8+9;B,173,9+17;^,174,5,2;B,175,5+4;oy,181.5,4.5;^,182,0;B,183,0*2;^,183,2+2;^,184,0,2;B,184,1;c,184.5,6.5;^,185,0+2;B,187,0*2;^,187,2;^,189,0;B,189,8;^,194,9,2;w,195,6;q,197,5;s,197,9,2;q,199,5;^,199,9,2+2;q,201,7;op,202.5,4;w,203,8;q,204,1;q,205,8;^,206,0+2;q,206,1;^,206,9,2+3;q,207,8+2;q,208,0;q,209,7;q,210,0;^,211,0;^,211,7,2;B,211,8*2;q,212,0;^,212,9,2;q,213,8;q,214,1;q,214,9+2;^,215,0;s,216,0;^,216,9,2;m0,221,1,0,7;zM,227,1,0,7;w,234,4;^,236,0;B,237,0+6;B,239,4+2;^,243,0;s,244,0;^,249,0+2;zN,256,1,0,7;s,261,0+37;oy,261.5,2;q,263,8;B,265,2+7;op,274,5;^,274,8,2+4;B,274,9+4;od,276,6.5;oy,282.5,6;op,285,9;B,287,8+5;^,304,0+2;B,304,6+4;w,311,5;^,313,0+4;op,314.5,2.5;B,325,0;^,326,0;m3,332,1,0,7;xR,337,1,0,7;B,344,0+13;B,344,1+13;B,344,2+13;B,344,3+13;B,344,4+13;or,345,8.5;c,350,8;B,356,5;ob,357.5,7.5;xN,362,1,0,7;^,369,9,2;q,370,5;B,370,6*4;^,371,9,2+7;od,371.5,0.5;q,372,4;q,374,3;q,376,4;q,378,6;s,378,9,2;^,379,9,2+6;q,380,6;q,382,5;oy,382.5,2;q,384,4;s,385,9,2;^,386,9,2;s,391,9,2;q,392,3;^,392,9,2+3;w,393,4;q,394,3;s,395,9,2;q,396,3;^,396,9,2+4;or,396.5,0.5;q,398,3;w,398,4;q,400,5;s,400,9,2+2;q,402,7;^,402,9,2+5;^,403,0;B,404,0+5;B,404,1+5;q,404,7;w,404,8;q,406,6;od,406.5,3;s,407,9,2;^,408,9,2;xR,414,1,0,7;s,420,0;^,420,9,2;B,421,0;^,421,1;w,421,8;B,421,9;^,422,0+2;s,422,9,2;^,423,9,2+4;oy,423.5,6;B,424,0;w,424,1;^,425,0;s,426,0;^,427,0+4;s,427,9,2;^,428,6,2;B,428,7*3;^,429,9,2+5;^,434,5,2;B,434,6*4;s,435,9,2;^,436,9,2+2;or,437,4.5;s,438,9,2;^,439,9,2;xN,445,1,0,7;gN,449,1,0,7;m7,454,1,0,7;od,460.5,2;^,461,0+2;^,461,9,2+2;^,462,4,2+4;B,462,5;^,462,6;s,463,0;^,463,5,2;B,463,6*3;s,463,9,2;B,464,5+2;^,464,6+2;^,464,9,2+4;s,468,9,2;^,469,9,2+4;or,471,1.5;B,478,0;B,478,8*2;or,480,5.5;w,483,0;B,484,0+2;B,484,7*3;B,485,6*4;w,486,6;B,490,0;B,490,6*4;q,491,6;w,494,0;ob,496,3.5;B,501,5*5;B,502,6*4;^,503,6,2;B,503,7*3;oy,504,3.5;B,504,7*3;B,505,0+10;B,505,8*2;B,506,1+8;B,506,9;q,507,2;B,508,2+4;^,508,3;B,509,3+2;c,509.5,7;^,513,8,2;B,513,9+9;B,514,8+8;B,515,7+7;^,517,5,2;B,517,6+5;or,517.5,2;B,520,0;s,526,9,2;^,527,6,2+2;B,527,7+2;B,527,8+3;^,527,9+2;^,528,0+3;^,529,7,2;^,529,9,2+3;B,531,0;^,531,1;ob,531,4.5;^,532,0;s,532,9,2;^,534,0+7;^,534,1,2+3;B,534,2+3;B,534,3+3;^,534,4+3;^,534,9,2;ob,542.5,4;gN,546,1,0,7;m0,548,1,0,7;^,556,0;^,561,0+3;B,569,0;B,569,6+5;^,570,0;^,577,0+3;B,582,7+44;^,584,6,2+4;^,585,0+25;ob,587,2;^,594,6,2+2;B,603,6;^,604,6,2;gN,608,1,0,7;^,610,6,2"},{"name":"Double Vision","diff":5,"song":"office","bg":"#8a4fd0","ground":"#4c2580","speed":1,"data":"zM,3,1,0,7;pp,5.5,0;^,12,0+19;oy,14,1;oy,17,2.5;od,18.5,4;oy,26,3.5;B,26,8+5;^,35,0+2;B,36,4+2;^,41,0+4;oy,42,1;zN,51,1,0,7;B,56,0+4;oy,56,2;pp,65.5,0;oy,67,2.5;^,68,0+33;od,70.5,4.5;oy,79,4.5;B,82,5+6;od,89.5,8.5;w,93,11;m1,106,1,0,7;dO,110,1,0,7;dF,130,1,0,7;B,137,0*4;B,137,9+3;B,138,0*4;B,139,0*4;q,142,9;B,143,0;B,143,8*2;B,148,0+2;B,148,6*4;B,149,7*3;^,156,0+2;^,156,9,2;q,157,9;q,158,0;s,158,9,2+2;^,159,0;q,159,7;q,160,0;^,160,9,2;q,161,6;q,162,0;s,162,9,2+2;^,163,0;q,163,7;q,164,0;^,164,9,2+3;^,165,0;q,165,7;q,166,0;q,167,7;s,168,0;^,168,9,2;q,169,6;^,170,9,2;dO,176,1,0,7;^,182,0;^,182,9,2;s,183,0;^,184,0+4;dF,198,1,0,7;c,203,3;^,204,0+3;^,204,9,2;q,205,6;^,205,7,2+4;B,205,8+4;B,205,9+4;s,207,0+2;q,207,6;^,209,0;q,209,8;^,209,9,2+2;q,210,0;B,211,0+3;B,211,1+3;^,211,2+3;q,211,9;^,212,9,2+3;s,214,0;B,219,0;B,219,8+8;B,219,9+22;^,220,0;^,220,7,2;^,221,6,2;B,221,7+5;B,222,6+3;^,226,7,2;B,227,0+14;^,228,1;B,229,1+5;B,229,2+3;^,232,2;^,232,8,2;B,234,8+4;^,235,1;^,235,7,2;B,236,7;B,238,1+3;^,238,8,2;^,240,2;^,240,8,2;m2,246,1,0,7;^,255,7,2+4;^,259,0+2;^,261,0,2+3;B,261,1+3;B,261,2+3;^,261,3+3;^,264,0+5;^,269,7,2+9;B,275,2+2;B,275,3+4;B,283,0+2;^,283,1+2;B,288,2+8;B,288,3+3;B,289,0+2;^,289,1+2;^,291,0+2;^,292,7,2;B,293,0+2;^,293,1+2;^,293,6,2+2;B,293,7+2;^,295,0+2;B,297,0+2;^,297,1+2;^,300,0;B,301,0+2;^,301,1+2;^,303,0+2;s,309,7,2;q,310,2;^,310,5,2;B,310,6*2;s,311,7,2+3;^,314,4,2;B,314,5*3;og,315,1.5;s,315,7,2+3;s,316,0+2;^,318,6,2;B,318,7;s,320,7,2+3;q,322,3;^,323,5,2;B,323,6*2;s,324,7,2+4;op,326,1.5;^,328,5,2;B,328,6*2;s,330,0;s,330,7,2;s,332,0;B,333,0*2;^,333,2;s,334,0+4;q,335,2;m4,343,1,0,7;dO,347,1,0,7;^,354,0+2;^,354,9,2;B,355,1+4;B,355,8+4;s,355,9,2;s,356,0;^,356,9,2+5;^,357,0+4;dF,371,1,0,7;^,378,0+7;^,378,9,2;B,379,1*3;^,379,4;B,382,1*5;^,382,6;B,384,1*3;^,384,4;s,385,0;^,385,9,2+10;c,385.5,6;^,386,0;B,386,1;^,386,2;s,387,0;^,388,0;B,388,1;^,388,2;s,389,0;^,390,0+2;^,390,6,2+2;B,390,7+2;B,390,8+2;s,395,9,2;^,396,9,2;B,401,0+5;B,401,1+4;^,401,9,2+3;B,402,2+2;w,403,8;^,405,9,2;w,407,5;^,407,9,2+2;w,409,4;^,410,9,2;s,411,9,2;^,412,9,2;B,414,0+4;w,414,6;^,414,9,2+4;B,415,1+3;B,416,2+2;w,416,7;dO,422,1,0,7;^,429,0+2;s,429,9,2;^,430,8,2;B,430,9;s,431,0+2;^,431,9,2+4;^,433,0+4;^,434,1;s,435,9,2;^,436,9,2;dF,444,1,0,7;m1,448,1,0,7;xR,452,1,0,7;^,458,0;^,458,9,2;q,459,0;w,459,6;s,459,9,2;^,460,0+3;^,460,9,2+3;oy,461,3.5;^,463,0,2+3;B,463,1+3;^,463,2+3;w,463,9;s,464,9,2;^,465,9,2+2;^,466,0+3;w,466,3;s,473,0;B,474,0*2;^,474,2;^,474,9,2+3;^,475,0+3;s,477,9,2;s,478,0;^,478,9,2+3;B,479,0*2;^,479,2;^,480,0+3;^,480,1,2+2;B,480,2+2;^,480,3+2;s,481,9,2;od,481.5,6.5;^,482,9,2+3;B,483,0*4;^,483,4;^,484,0+3;s,485,9,2;^,486,9,2+2;s,487,0;^,492,0;s,493,0;s,493,9,2;B,494,0*3;^,494,3+2;od,494,5;B,494,9+10;B,495,0*3;B,495,8+9;^,496,0+2;B,498,0+2;B,498,1+2;^,498,2+2;s,500,0;^,501,0+3;B,502,7+2;xN,509,1,0,7;^,515,0;^,515,9,2+6;q,516,5;^,517,5,2;B,517,6*3;q,518,5;q,520,6;^,521,0+7;s,521,9,2;od,522,3.5;q,522,6;^,522,9,2+6;q,523,1;q,524,6;q,525,1;q,526,6;^,532,0;^,532,9,2+2;B,533,0*4;^,534,0+13;s,534,9,2;od,534.5,7;^,535,9,2+5;w,537,4+2;s,540,9,2;^,541,9,2+3;q,543,3;s,544,9,2;^,545,9,2+3;s,547,0;m3,553,1,0,7;dO,558,1,0,7;c,561,7;^,564,9,2;q,565,9;^,566,9,2;q,567,9;^,568,9,2;q,569,9;s,570,0;s,570,9,2;^,571,0+3;q,571,9;^,572,9,2+2;dF,579,1,0,7;s,586,0;^,587,0+5;B,587,3+4;s,592,0;^,593,0;B,593,4+4;B,594,0*4;^,595,0+3;^,597,4,2+3;B,597,5+4;^,597,6+3;s,598,0;^,599,0+4;^,607,0;B,608,0*4;s,609,0;q,609,3;^,610,0+3;q,611,4;B,613,0*3;^,614,0;^,614,9,2+6;q,615,0;^,616,0;q,616,8;q,617,0;^,618,0+2;q,618,7;q,619,1;B,620,0*2;B,620,7*3;^,621,0;q,621,1;^,621,9,2;s,622,0;q,622,8;s,622,9,2;^,623,0+4;q,623,2;^,623,9,2;q,624,9;q,625,2;^,625,9,2;B,627,0*4;B,628,0*5;^,629,0+2;zM,636,1,0,7;^,643,0+7;w,644,5;q,644,6;q,647,5;w,649,4;s,650,0;^,651,0;s,652,0;^,652,9,2;^,653,0;q,653,8;s,653,9,2;B,654,0*2;^,654,2;^,654,9,2+6;^,655,0+3;w,658,0;^,659,0;zN,665,1,0,7;m0,671,1,0,7"},{"name":"All Eight","diff":5,"song":"battle","bg":"#14141f","ground":"#2a2a44","speed":1,"data":"ot,10,2,0,2;B,11,2+5;B,12,0*2;B,15,0*2;ot,16,5.5,0,3;B,16,7+3;B,18,0*7;^,29,0+2;w,29,8;ot,29.5,2.5,0,3;B,30,4+6;B,31,0+5;B,31,1+5;B,31,2+5;B,31,3+5;^,36,0+3;^,46,0+14;ot,47.5,2,0,3;B,48,3+4;ot,52.5,6.5,0,3;B,53,8+3;m1,65,1,0,7;xR,69,1,0,7;^,75,0+2;s,75,9,2+2;B,76,4+7;s,77,0;^,77,2,2+2;B,77,3+2;ob,77,6;^,78,0+2;s,80,0+2;^,80,2,2+3;B,80,3+3;B,80,5+4;^,82,0+3;B,89,0+15;B,89,1;^,90,8,2;B,90,9+14;^,91,1+2;^,91,7,2;B,91,8+13;B,92,7+10;od,93,3;B,93,6+8;^,96,1+4;^,96,5,2;^,98,5,2+2;xN,109,1,0,7;^,115,0+2;^,115,9,2;q,116,5;B,116,6*4;^,117,9,2;oy,117.5,3;q,118,5;B,118,6*4;q,120,4;^,120,9,2+3;q,122,4;^,123,4,2;B,123,5*5;q,124,4;^,124,9,2;q,126,4;^,126,9,2;s,127,9,2;q,128,6;B,128,7*3;^,129,9,2;^,130,0;s,130,9,2;^,135,0;B,135,9+2;s,136,0;B,137,0*3;^,137,3;^,137,9,2+4;^,138,0+2;B,140,0*3;^,140,3;B,141,0*2;^,141,2;B,141,9+15;^,142,0+4;oy,143,4.5;B,143,8+8;B,144,7+6;B,145,6+4;s,146,0;B,146,5;^,147,0+4;B,152,0*2;^,152,2;^,153,0;B,154,0*3;^,154,3;gN,161,1,0,7;m2,165,1,0,7;B,179,0;^,179,1;B,182,0*3;^,182,3;^,185,7,2+3;^,187,3,2+2;B,187,4+2;B,187,5+4;^,187,6;^,188,6,2;B,188,7;B,189,6+6;^,189,7,2+2;^,192,0;B,198,0+2;^,198,1+2;B,198,2+2;B,198,3+2;^,198,4+2;B,203,0+2;^,203,1+2;B,203,3+8;B,203,4+2;B,207,0+2;^,207,1+2;^,210,0;B,211,0+3;B,211,1;^,211,2+3;^,212,1+2;^,214,0;^,218,6,2+2;B,218,7+2;^,223,7,2+2;s,229,0+9;B,229,2+8;B,229,3+3;s,233,7,2+4;s,240,0+7;q,241,3;op,242,5.5;s,247,7,2;m3,253,1,0,7;zM,257,1,0,7;B,263,0+18;B,263,1+18;B,263,2+12;B,263,3+9;^,263,9,2+2;q,265,4;oy,265,6.5;B,266,4+3;q,267,5;c,269,7.5;s,271,9,2;B,272,9+9;q,273,3;q,276,8;B,278,7+3;B,278,8+3;ob,280.5,3.5;B,285,0+17;B,285,1+8;s,285,9,2;^,286,9,2;B,287,2+3;w,287,9;s,288,9,2;oy,288.5,5.5;^,289,9,2+3;^,292,6,2+2;B,292,7;^,292,8+2;s,292,9,2+2;w,293,7;^,294,9,2+3;^,297,6,2+4;B,297,7+2;B,297,8+4;^,297,9+4;w,299,7;B,300,1+2;B,300,7;^,301,9,2;zN,306,1,0,7;B,313,0+3;B,313,8+20;B,313,9+20;^,314,7,2;^,315,1;^,315,6,2;B,315,7+18;or,316.5,4;B,318,6+15;B,319,5+5;^,320,3,2+3;B,320,4+3;^,325,5,2;B,327,5+5;B,328,4+2;ob,329,1.5;^,332,5,2;m0,337,1,0,7;B,342,6+47;os,346,2.5;^,347,0+9;^,348,5,2;s,349,5,2;^,355,5,2;s,356,5,2;os,356.5,3;^,357,5,2;^,358,0+2;s,358,5,2;^,359,5,2;s,360,5,2;^,361,5,2;s,362,5,2;^,363,5,2;s,364,0+10;os,365,2.5;s,367,5,2+2;gN,372,1,0,7;B,376,8+62;^,381,0;^,381,7,2+12;^,386,0+12;os,388.5,2;^,398,7,2+13;os,399,4.5;^,400,0;B,401,0;^,402,0;^,410,0;s,411,0;os,411.5,2;^,412,0;s,413,0;^,413,7,2;^,414,0;s,414,7,2;s,415,0;^,416,0;s,417,0;^,418,0;s,419,0;gN,419,1,0,7;^,420,0;s,421,0;^,421,7,2;m4,426,1,0,7;gF,429,1,0,7;^,436,0+2;^,436,9,2;^,437,6,2;B,437,7;B,437,9;s,438,0;^,438,9,2+4;^,439,0;B,440,0+4;^,440,1;B,441,1;^,441,2;^,442,1;s,442,9,2;^,443,6,2;B,443,7*3;s,445,0;^,445,9,2;^,446,0+2;s,446,9,2;^,447,9,2;B,448,0*2;B,448,6*4;^,449,0+2;^,449,6,2;B,449,7*3;^,450,9,2+2;s,451,0;B,452,0*2;^,452,2;s,452,9,2;^,453,0;^,453,9,2;^,458,0+4;^,458,9,2+2;w,459,1;^,460,6,2;B,460,7*2;s,460,9,2;^,461,9,2+5;s,462,0;^,463,0+2;q,464,5;s,465,0+2;s,466,9,2+2;^,467,0+10;^,468,9,2+9;w,470,5;^,472,5,2+3;B,472,6+3;^,472,7+3;zM,481,1,0,7;B,488,0+11;B,488,1+11;B,488,2+11;B,488,8+11;B,488,9+11;B,491,6+8;B,491,7+8;zN,503,1,0,7;gN,507,1,0,7;m5,511,1,0,7;c,511,4.5;^,519,0+2;pr,524.5,0;s,527,0+4;w,530,8;^,534,0;B,535,0+4;B,536,1+2;s,545,0+18;oy,547,2.5;oy,549.5,5;oy,553,7;oy,555.5,9.5;^,568,0;s,569,0;^,570,0;^,577,0+4;w,578,7;^,587,0+4;q,593,4;^,596,0;s,597,0;^,598,0;oy,598.5,2;s,599,0;^,600,0;s,601,0;^,602,0;s,603,0;^,608,0+2;^,608,4,2+4;B,608,5+4;^,616,0;^,616,5,2+4;B,616,6+4;s,617,0;^,618,0;s,619,0;m6,625,1,0,7;xR,628,1,0,7;B,632,2+2;B,632,3+8;s,633,7,2+9;q,634,5;s,636,0+2;q,641,3;^,642,7,2;s,643,7,2+4;B,644,2+3;B,644,3+9;q,647,4;^,647,7,2+2;^,649,0;s,649,7,2+3;s,650,0;xN,656,1,0,7;gF,661,1,0,7;B,661,7;^,662,7,2;B,663,0;^,664,0;B,665,0;^,666,0;w,666,5;B,667,0;^,668,0;w,671,4;B,671,7;^,672,7,2;gF,675,1,0,7;B,675,7;^,676,7,2;B,677,0;^,685,7,2;^,686,2,2+2;B,686,3+2;^,686,4+2;^,686,6,2+2;B,686,7+2;^,690,0+2;B,692,0+3;^,692,1;B,693,1+8;B,693,2+2;^,696,6,2+2;B,696,7+2;pp,700.5,2;^,701,6,2+2;B,701,7+2;m7,710,1,0,7;zM,715,1,0,7;^,722,0;B,723,0*6;^,723,6;q,724,6;^,725,0+3;ob,725.5,8.5;q,726,5;B,728,0*4;^,728,4;^,729,0+3;q,729,9;q,730,4;s,730,9,2;^,731,9,2;B,732,0*5;^,732,5;^,733,0+2;q,734,5;s,735,0;od,735.5,8;B,736,0*6;^,736,6;^,737,0+3;q,738,6;c,743.5,7;zN,744,1,0,7;^,751,0+2;B,751,5+20;B,751,6+20;B,751,7+20;B,751,8+20;B,751,9+20;s,753,0;od,753,2;^,754,0+3;B,754,4+4;s,757,0;^,758,0+4;^,762,4,2+2;B,766,4+3;oy,768.5,1;zM,776,1,0,7;^,784,0+2;w,785,5;s,786,0;^,786,4,2+2;B,786,5+2;^,786,6+2;od,786,8.5;^,787,0+2;s,789,0;^,790,0;B,792,0+4;B,792,1+4;^,792,2+4;^,795,9,2+4;^,796,0+3;oy,799,2;zN,803,1,0,7;m0,808,1,0,7;s,816,0;q,818,5;^,822,0;s,823,0;od,823.5,2;^,824,0;s,825,0;B,825,5+4;^,826,0;s,827,0;^,828,0;^,834,0;s,835,0;w,835,5;B,836,0+2;^,845,0+11;q,845,6;od,846.5,2;^,860,0;s,861,0;^,862,0;od,862,2,1;q,862,6;s,863,0;^,864,0;s,865,0;^,866,0;s,867,0;^,868,0;op,868,7;s,869,0;^,870,0;s,871,0;^,872,0;B,873,9+3;^,878,0;q,879,0;s,885,0+7;od,886.5,2.5"},{"name":"Mirror Maze","diff":5,"song":"mystery","bg":"#0f6f7f","ground":"#083e48","speed":1,"data":"xR,3,1,0,7;py,14.5,0;q,17,0+2;^,19,0;^,19,7,2+5;B,19,8+5;^,25,0;s,26,0;B,27,0+7;^,27,4,2+2;B,27,5+2;xN,39,1,0,7;ok,43.5,2;^,48,0;s,49,0;ok,50,2;py,54.5,0;op,57.5,5;q,58,0+3;^,67,0+3;^,68,4,2+2;B,68,5+2;s,77,0;B,78,0+2;B,78,1+2;s,80,0;^,87,0;s,88,0;q,88,5;ok,89,2;py,93.5,0;^,96,0+3;B,97,8+2;py,106.5,0;^,107,7,2+5;B,107,8+5;B,109,0+2;^,111,0;m3,117,1,0,7;gF,122,1,0,7;ob,129,1;^,129,9,2;^,130,4,2;w,130,5;B,130,6*4;^,131,9,2+2;^,133,6,2;B,133,7*3;^,134,9,2+3;s,135,0;^,136,0+4;^,137,8,2+3;B,137,9+3;s,140,0;^,140,9,2;B,141,0*2;^,141,2;s,141,9,2;s,142,0;^,142,9,2;xR,147,1,0,7;gF,152,1,0,7;s,159,0;B,159,7+9;B,159,8+12;B,159,9+13;^,160,5,2+2;B,160,6+8;ob,162,1.5;B,162,5+3;^,169,0+2;B,171,0*2;oy,172,5;xN,176,1,0,7;c,179.5,8;gF,180,1,0,7;^,187,9,2+2;or,187.5,2.5;q,188,6;s,189,9,2;q,190,4;^,190,9,2+6;w,192,5;q,194,5;q,196,3;s,196,9,2;^,197,9,2+6;q,198,3;q,200,3;w,200,4;q,202,4;s,203,9,2;od,203.5,2;q,204,4;^,204,9,2+2;gN,211,1,0,7;m2,215,1,0,7;xR,223,1,0,7;^,228,7,2;B,229,0;^,230,0;B,231,0;^,232,0+3;B,235,7;^,236,7,2;B,237,7;B,238,3+2;B,238,4+7;^,238,7,2;B,239,7;^,240,7,2;B,241,7;^,242,0;w,242,5;^,242,7,2;B,243,0;B,243,7;^,244,7,2+3;B,247,7;^,248,7,2;pp,248.5,0;w,249,4;B,249,7;^,250,0;^,250,7,2+2;xN,257,1,0,7;^,262,7,2;B,263,5*3;B,264,5*3;B,265,6+9;^,265,7,2+6;^,266,0+2;^,270,0;B,271,0+2;^,271,1+2;^,273,0+2;^,273,7,2+2;^,275,6,2+2;B,275,7+2;^,278,7,2;^,279,6,2+2;B,279,7+2;^,282,7,2;zM,288,1,0,7;s,294,0+2;s,295,7,2+5;B,300,4*4;B,301,4*2;s,301,7,2+10;B,302,5+5;s,303,0+2;s,306,0+2;q,311,4;^,311,6,2;B,311,7;s,312,7,2+3;^,315,5,2;B,315,6*2;s,316,7,2+2;s,317,0;zN,323,1,0,7;gN,326,1,0,7;m1,333,1,0,7;xR,337,1,0,7;c,341.5,6.5;^,343,0;^,343,9,2+5;s,344,0;od,344,7;^,345,0;s,346,0;^,347,0+4;w,347,4;s,348,9,2;^,349,9,2+2;B,351,0+4;B,351,1+4;^,351,2+4;^,352,9,2+2;s,354,9,2;^,355,0;^,355,9,2+2;s,356,0+2;^,357,1;s,357,9,2+2;^,358,0,2+2;B,358,1+2;^,358,2+2;od,358.5,6;^,359,9,2+4;^,360,0+3;xN,368,1,0,7;zM,372,1,0,7;B,378,4*6;B,379,5*5;B,380,6*4;^,381,0;B,381,6*4;ob,381.5,3;q,382,0;B,382,6*4;^,383,0;B,383,7+7;B,383,8+7;B,383,9+7;s,384,0;q,384,1;B,385,0;^,385,1;^,386,0+2;q,386,1;q,388,0;B,388,6+2;^,389,0;B,394,5+11;B,394,6+12;B,394,7+13;B,394,8+14;B,394,9+16;B,395,4+3;^,396,3,2;oy,400,2;^,401,4,2;B,402,4+3;^,406,6,2;B,408,0+2;B,409,1;xR,414,1,0,7;B,421,0+14;B,421,6+6;B,421,7+14;B,421,8+14;B,421,9+14;^,422,5,2+2;op,422.5,3.5;^,429,6,2+2;B,433,6+2;zN,440,1,0,7;xN,444,1,0,7;gN,448,1,0,7;v2,452,1,0,7;m0,457,1,0,7;xR,463,1,0,7;B,463,6+39;pb,466.5,0;^,469,0;s,470,0;^,471,0;s,472,0;^,473,0;s,474,0;^,475,0;s,476,0;^,476,5,2+11;^,477,0;s,478,0;oy,478,2.5;og,481.5,0;^,483,0+4;^,493,0+4;B,493,5+3;B,504,5+5;s,505,0+3;B,508,0+9;c,512,2;s,525,0+3;B,527,1+5;B,528,0;s,529,0+2;B,531,0;B,531,8+5;^,532,0+3;xN,542,1,0,7;m4,545,1,0,7;zM,549,1,0,7;B,557,0*5;B,557,9;B,564,0*3;B,564,9;xR,570,1,0,7;w,579,4;^,579,9,2;^,581,9,2+5;q,583,4;w,586,4+2;s,586,9,2;^,587,9,2+3;q,590,6;s,590,9,2+2;w,591,0;^,592,0+3;^,592,9,2;s,593,9,2;^,594,9,2;zN,599,1,0,7;^,606,9,2;B,607,5*5;s,608,9,2;s,609,0;^,609,9,2+2;^,610,0+4;^,611,1,2+3;B,611,2+3;s,611,9,2;^,612,3+2;^,612,9,2+7;s,614,0+3;q,615,2;q,615,8;^,617,0+2;w,619,0;s,619,9,2;^,620,0;^,620,9,2;xN,626,1,0,7;m0,631,1,0,7"},{"name":"Night Shift","diff":5,"song":"horror","bg":"#1b1036","ground":"#3a2066","speed":2,"data":"zM,3,1,0,7;s,8,0+7;or,8.5,1;q,10,7;ot,12,4.5,0,2;B,13,5+5;B,15,0+5;B,15,1*4;B,17,11+3;B,20,6+7;B,21,0*6;^,22,0+2;B,24,0*6;s,25,0+11;oy,28,8.5;B,34,11+3;^,43,0+8;oy,45.5,1;ot,48.5,2.5,0,2;B,49,3+3;B,51,0*3;^,51,5,2+2;B,51,6+2;^,52,0+3;zN,61,1,0,7;^,66,0;s,67,0;B,67,1+5;^,68,0;s,69,0;^,70,0;s,71,0;^,72,0;s,73,0;^,74,0;s,75,0;q,75,7;^,76,0;^,82,0;s,83,0;oy,83.5,2.5;^,84,0;s,85,0;^,86,0;s,87,0;ot,87,5,0,3;^,88,0;B,88,6+3;s,89,0;^,90,0;s,91,0;^,92,0;w,92,9;s,93,0;^,94,0;m4,101,1,0,7;gF,105,1,0,7;zM,110,1,0,7;^,117,0+3;^,117,9,2;B,118,3+8;^,118,8,2;B,118,9+8;B,120,0*3;^,121,0+6;ob,121,6.5;^,124,8,2;B,126,8+5;s,126,9,2;^,127,9,2+3;^,130,4,2;B,130,5*3;B,130,9;B,131,4+4;^,131,9,2;s,132,9,2;^,133,9,2;s,134,9,2;^,135,9,2+2;ob,135.5,0.5;gN,141,1,0,7;B,149,5+13;B,149,6+13;B,149,7+13;B,149,8+13;B,149,9+13;^,150,0+7;ob,151.5,1.5;q,157,0;^,159,0+2;gN,166,1,0,7;zN,171,1,0,7;^,178,0+5;s,178,9,2;q,179,6;w,179,7;^,179,9,2+4;q,180,1;q,181,7;q,182,2;ob,182,4;c,182,4.5;w,183,7;^,184,0+4;q,184,2;s,184,9,2+2;q,185,7;q,186,2+2;^,186,9,2+3;s,188,0;q,188,3;^,190,0;q,190,5;^,192,0;q,192,5;^,194,0;gN,199,1,0,7;m6,203,1,0,7;zM,213,1,0,7;s,218,7,2;q,219,2;s,220,0+2;q,223,2;B,226,5+2;B,226,6+5;s,226,7,2+5;s,227,0+2;q,230,2;zN,235,1,0,7;s,240,7,2;w,241,2;^,241,4,2;B,241,5*3;s,242,7,2+2;B,243,2+2;B,243,3+6;s,245,7,2;^,246,4,2;B,246,5*3;s,247,7,2+2;^,249,4,2;B,249,5*3;w,251,5;B,253,0*3;^,253,3;B,254,3+3;B,254,4+2;zM,260,1,0,7;^,267,0+2;^,272,7,2+3;B,276,2+2;^,276,3+2;^,276,7,2+3;gF,279,1,0,7;^,280,7,2+3;^,282,0+2;zN,288,1,0,7;^,294,0+5;pb,297.5,7,2;^,299,7,2+2;^,301,4,2+2;B,301,5+2;B,301,6+2;^,301,7+2;^,303,7,2;^,306,0;v3,313,1,0,7;m7,316,1,0,7;^,324,0+9;s,324,9,2;oy,324.5,3.5;^,325,6,2+3;B,325,7+3;B,325,8*2;^,326,8+2;^,326,9,2+4;^,330,5,2;B,330,6*4;^,331,9,2;^,332,6,2;B,332,7*3;s,333,0+2;^,333,9,2;^,334,6,2;B,334,7*3;^,335,0+2;^,335,7,2;B,335,8;^,335,9;^,336,9,2+2;s,337,0;B,339,0*2;^,339,2;^,340,0;^,340,9,2;or,341.5,7;^,345,0;^,345,9,2;B,346,3+4;^,347,0;^,347,9,2;s,349,0;ob,349.5,6.5;^,350,0+3;w,350,3;B,352,5+4;c,352,8;^,354,0;s,355,0;^,356,0;s,357,0+2;B,357,3+4;w,357,5;^,359,0+3;^,361,9,2;s,362,0;s,362,9,2+2;^,363,0+2;^,364,9,2;ob,364.5,5;s,369,0;B,369,6*4;^,370,0+3;B,370,6*4;B,371,6*4;B,372,7*3;q,373,0;oy,373,3.5;B,373,7*3;^,374,0+2;B,374,8*2;q,375,1;B,375,9+3;B,376,0*2;^,376,2;^,377,0+4;q,377,2;^,378,9,2+3;q,379,4;B,381,0*4;^,381,4;^,382,0;^,382,9,2+2;s,383,0;q,383,3;B,384,0*2;^,384,2;ob,384,6;B,384,9+7;^,385,0+2;q,385,2;B,386,8+5;B,387,0;^,387,1;B,388,7+3;B,389,6+2;^,390,0;B,395,0+18;^,395,9,2;^,396,5,2;B,396,6*4;w,397,6;^,397,9,2+4;od,398,3;B,401,5*5;^,402,9,2;w,403,6;^,404,9,2;s,405,9,2;^,406,6,2;B,406,7*3;w,408,7;^,408,9,2+3;B,409,1+4;s,411,9,2;^,412,9,2;oy,412.5,5;v2,419,1,0,7;gN,424,1,0,7;m1,429,1,0,7;dO,434,1,0,7;^,440,0+4;^,440,9,2;^,441,7,2+3;B,441,8+3;^,441,9+3;q,442,1;B,444,0;^,444,1;^,444,9,2+3;^,445,0+3;q,445,8;q,446,1;q,447,8;s,447,9,2;q,448,0;^,448,9,2;B,449,0;B,449,9;s,450,0;s,450,9,2;q,451,9;s,452,9,2;^,453,9,2+2;s,455,9,2+2;^,457,9,2;s,458,9,2;^,459,9,2+2;gN,466,1,0,7;B,474,0*2;B,474,9;B,476,0;^,476,1;B,478,0+3;B,478,1+3;B,478,9+2;B,483,0;^,483,1;^,490,0;s,490,9,2;s,491,0;^,491,9,2;^,492,0;s,492,9,2;s,493,0;^,493,9,2+8;^,494,0+6;w,495,1;w,499,1;s,500,0;^,502,0+3;q,502,9;^,503,9,2;s,504,9,2+2;^,507,9,2+2;dF,514,1,0,7;c,520.5,6.5;^,521,0+4;ob,521,7;q,522,4;B,525,0*5;^,525,5;^,527,0+4;w,528,2;^,529,9,2;s,530,9,2;w,531,0;ob,531,4;^,531,9,2;^,532,0+5;s,532,9,2;^,533,9,2+3;s,536,9,2;m0,542,1,0,7;xR,550,1,0,7;^,555,0;s,556,0;od,556.5,2;^,557,0;B,557,5+5;s,558,0;^,559,0;s,560,0;^,561,0;s,562,0;^,563,0;s,564,0;^,565,0;w,568,3;^,573,0;s,574,0;^,575,0;^,583,0;s,584,0;^,585,0;w,594,5;^,595,0;s,596,0;^,597,0;od,597,2.5;s,598,0;^,599,0;s,600,0;^,601,0;s,602,0;^,603,0;B,603,5+3;^,610,0+2;B,612,0+2;B,612,1+2;q,612,6;^,614,0+2;xN,622,1,0,7"},{"name":"Tiny Terror","diff":6,"song":"chase","bg":"#a01840","ground":"#560b22","speed":1,"data":"zM,3,1,0,7;xR,5,1,0,7;pp,8.5,0;B,11,0+2;op,11,1;q,12,5;^,13,0;pp,17.5,0;B,20,0+3;^,23,0;s,24,0;od,24.5,2,1;^,25,0;s,26,0;^,27,0;s,28,0;^,29,0;s,30,0;oy,30,7;^,31,0;s,32,0;B,33,0*8;B,34,0*8;B,35,0*8;B,36,0*8;B,37,0*8;s,38,0+14;od,39,9;oy,45.5,9;py,57.5,0;B,59,6+3;^,60,0+2;B,62,0+7;py,68.5,1;s,71,0+13;od,71,4;oy,80,4;B,83,3+7;B,84,0*3;q,85,0+2;B,87,0*3;^,88,0+9;oy,91,5;B,98,3+2;pp,101.5,0;zN,109,1,0,7;xN,112,1,0,7;m1,114,1,0,7;zM,117,1,0,7;od,122,7;^,123,0+2;^,123,9,2+2;s,126,0+2;q,126,9;q,127,5;^,127,9,2;^,128,0;^,128,2,2+2;B,128,3+2;^,128,4+2;q,128,9;s,129,0+2;^,129,9,2;q,130,9;^,131,0+2;q,131,3;s,131,9,2+2;op,132,4.5;q,132,8;s,133,0;q,133,3;^,133,9,2+2;^,134,0+2;q,134,8;s,135,9,2;zN,140,1,0,7;gF,144,1,0,7;B,150,5+9;B,150,6+14;B,150,7+14;B,150,8+14;B,150,9+14;^,154,0+2;od,154,2.5;B,156,0+8;gN,168,1,0,7;od,173,6.5;^,175,0+5;q,175,9;q,176,4;^,176,9,2;q,177,9;q,178,4;^,178,9,2;q,179,9;s,180,0+2;w,180,3;q,180,4;^,180,9,2;q,181,9;^,182,0;q,182,2;^,182,9,2;q,183,9;^,184,0+3;q,184,1;w,184,9;q,185,8;^,185,9,2+8;q,186,1;ob,186.5,3;w,187,0;q,187,7;^,188,0+5;q,189,7;q,190,1;q,191,7;B,197,0+19;B,197,7*3;B,198,1+18;B,198,7*3;^,199,2;^,199,7,2;B,199,8+2;B,199,9+9;B,200,2+16;ob,202.5,6;^,203,3;^,203,8,2;B,205,8;^,206,3;^,206,8,2;B,209,3+7;c,209,6.5;B,210,4+6;B,213,5+3;m5,220,1,0,7;zM,226,1,0,7;B,230,0+7;^,237,0+3;B,238,2+7;B,240,0*2;^,241,0+2;B,243,0*2;^,243,3+2;q,243,8;s,244,0+7;oy,245.5,5.5;zN,256,1,0,7;B,256,7+62;^,261,0+2;^,261,6,2;s,262,6,2;B,263,0+8;^,263,6,2;s,264,6,2;^,265,6,2;s,266,6,2;^,267,6,2;s,268,6,2;^,269,6,2;og,270.5,5;^,271,0;s,272,0;^,272,6,2+3;^,273,0;s,274,0;^,275,0;s,276,0;^,277,0;s,278,0;^,279,0;s,280,0;^,281,0;s,282,0;^,283,0;ob,283,4.5;^,283,6,2;s,284,6,2;^,285,6,2;s,286,6,2;^,287,6,2;s,288,6,2;^,289,0;oy,289,1.5;^,289,6,2;s,290,0;s,290,6,2;^,291,0;^,291,6,2;og,291.5,4;s,292,0;s,292,6,2;^,293,0;^,293,6,2;s,294,0;s,294,6,2;^,295,0;^,295,6,2;s,296,0;^,297,0;s,298,0;^,299,0;s,300,0;gN,300,1,0,7;^,301,0;s,302,6,2;m4,308,1,0,7;zM,311,1,0,7;dO,314,1,0,7;^,321,0+2;s,321,9,2;w,322,9;q,323,0;^,323,9,2;^,324,0;q,324,9;q,325,0+3;^,325,9,2;q,326,9;s,327,9,2;s,328,0;q,328,9+3;q,329,0;s,330,0;q,331,0;s,331,9,2;s,332,0;q,332,9;q,333,0;^,333,9,2;^,334,0;q,334,9;q,335,0;^,335,9,2+2;^,336,0;dF,341,1,0,7;B,348,0+11;B,348,1+11;B,348,2+11;B,348,3+11;^,348,9,2;q,349,9;B,350,4+9;^,350,9,2+3;ob,350.5,6.5;B,352,5+6;^,354,9,2;^,356,9,2+3;zN,362,1,0,7;dO,366,1,0,7;^,378,0+5;s,378,9,2;q,379,1;^,379,9,2;^,380,8,2+2;B,380,9+2;q,382,8;^,382,9,2+5;s,383,0;q,383,1;^,384,0+2;q,384,8;q,385,1;s,386,0;zM,391,1,0,7;c,396.5,3;^,398,0+2;^,398,9,2;w,399,9;B,400,0+2;^,400,9,2+3;^,402,0+2;s,403,9,2;s,404,0;B,404,9+2;^,405,0+2;^,406,9,2;dF,411,1,0,7;zN,414,1,0,7;gN,418,1,0,7;v2,421,1,0,7;m2,425,1,0,7;zM,431,1,0,7;^,436,7,2;w,437,3;B,437,7;^,438,7,2;B,439,7;^,440,7,2;B,441,7;^,442,7,2;B,443,7;^,444,0;B,445,0;^,446,0;B,447,0;^,448,0;B,449,0;^,450,0;B,451,7;^,452,7,2;zN,457,1,0,7;B,462,4+2;B,462,5+7;^,462,7,2;^,463,6,2+2;B,463,7+2;^,465,7,2+2;B,467,0+2;^,467,1+2;^,467,6,2+2;B,467,7+2;^,469,7,2+2;^,471,6,2+2;B,471,7+2;w,475,4;^,477,6,2+2;B,477,7+2;op,478.5,1.5;w,479,5;^,482,6,2+2;B,482,7+2;^,484,0+2;zM,491,1,0,7;B,497,4+8;B,497,5+2;^,498,0+5;^,499,1,2+3;B,499,2+3;^,499,3+3;s,500,7,2;s,503,0+3;s,503,7,2+2;q,504,2;s,508,0+3;py,510.5,7,2;^,511,0,2+3;B,511,1+3;B,511,2+3;^,511,3+3;^,512,7,2+4;^,514,0+3;zN,522,1,0,7;gN,525,1,0,7;m3,534,1,0,7;zM,539,1,0,7;s,546,0;s,546,9,2;^,547,0+2;B,547,3+4;B,547,9+8;s,549,0+2;od,549.5,6.5;q,550,4;^,551,0+3;B,551,4+4;s,554,0;^,555,0;^,555,9,2;s,556,0;zN,562,1,0,7;s,569,0+2;^,569,9,2;od,569.5,6;^,570,8,2+2;B,570,9+2;^,571,0;^,571,2,2+2;B,571,3+2;^,571,4+2;s,572,0;q,572,9;^,573,0;q,573,4;^,573,9,2;B,574,0+4;B,574,1+4;^,574,2+4;q,574,9;q,575,3;^,575,9,2;s,576,9,2;^,577,9,2+3;^,578,0+2;q,578,8;xR,585,1,0,7;od,590.5,3.5;^,592,0;^,592,9,2;s,593,0;w,593,1;q,593,6;s,593,9,2;^,594,0+3;q,594,2;^,594,9,2+5;q,595,6;q,596,1;s,597,0;q,597,6;q,598,0;w,598,7;^,599,0;s,599,9,2;q,600,0;^,600,9,2+3;^,601,0+2;q,601,8;ob,601.5,4.5;^,607,0+6;^,607,9,2;s,608,9,2;^,609,9,2+10;s,613,0;^,613,1;oy,613.5,4.5;^,614,0+3;c,615.5,3;^,617,5,2;B,617,6*3;^,619,5,2;B,619,6*3;s,619,9,2;^,620,9,2+6;^,623,5,2;B,623,6*3;oy,623.5,3;s,626,9,2;^,627,4,2;B,627,5*4;^,627,9,2+3;xN,635,1,0,7;gN,640,1,0,7;m0,645,1,0,7;zM,653,1,0,7;^,658,0;B,660,4+3;s,668,0+14;or,670,1;or,673.5,4;q,679,9;py,686.5,0;s,689,0+3;B,689,6+4;B,692,0+5;q,697,0+3;^,697,4,2+4;B,697,5+4;^,700,0;py,706.5,0;^,709,0;s,710,0;B,711,0*2;^,712,0;B,712,1+8;s,713,0;B,714,0;w,714,4;^,715,0+2;B,717,0;^,718,0+4;B,719,6+2;w,728,5;^,729,0+2;^,733,2,2+2;B,733,3+2;^,737,0+2;w,740,3;py,745.5,0;B,748,0+3;ot,749,3,0,3;B,750,1*4;^,751,0;B,751,4+2;s,752,0;^,753,0;s,754,0;^,755,0;s,756,0;zN,761,1,0,7"},{"name":"Final Pulse","diff":6,"song":"battle","bg":"#0f0f18","ground":"#33203f","speed":2,"data":"zM,3,1,0,7;oy,7,1.5;B,8,0+3;B,10,6+2;^,16,0;s,17,0;^,18,0;w,18,5;or,18.5,1;s,19,0;^,20,0;s,21,0;^,22,0;s,23,0;oy,23.5,3.5;^,24,0;s,25,0;^,26,0;s,27,0;^,28,0;s,29,0;zN,34,1,0,7;B,35,7+101;^,40,0;^,40,6,2+10;B,41,0+7;B,41,1+7;^,48,0;s,49,0;^,50,0;ob,50,4;s,51,0;^,52,0;s,53,0;^,54,0;s,55,0;^,56,0;^,56,6,2+23;s,57,0;^,58,0;od,58.5,4;s,59,0;^,60,0;s,61,0;^,62,0;s,63,0;^,64,0;s,65,0;^,66,0;s,67,0;^,68,0;s,69,0;oy,69.5,4;^,70,0;s,71,0;^,72,0;oy,73.5,1.5;or,75,0;s,78,0+7;gN,82,1,0,7;^,85,6,2;zM,91,1,0,7;^,96,0;^,96,6,2+14;^,103,0+2;pb,111.5,0;^,114,0+7;gN,117,1,0,7;s,120,6,2+2;zN,126,1,0,7;v3,129,1,0,7;m1,132,1,0,7;^,139,0+2;oy,139,3.5;^,139,9,2;^,140,7,2+2;B,140,8+2;^,140,9+2;^,141,0,2+2;B,141,1+2;^,141,2+2;q,142,8;s,142,9,2;q,143,3;q,144,8;^,145,0+5;q,145,3;^,145,9,2+4;q,146,8;^,147,1,2+2;B,147,2+2;^,147,3+2;q,148,8;q,149,3;s,149,9,2+3;s,150,0;q,150,8;^,151,0+3;q,151,2;q,152,8;^,152,9,2;q,153,2;oy,153,4;s,153,9,2;s,154,0;q,154,8;^,154,9,2+2;^,155,0+2;q,155,2;q,156,9;s,157,0;^,157,9,2;xR,163,1,0,7;^,170,0+6;^,170,9,2+6;q,171,5;B,171,6+4;q,173,5;op,173.5,2;q,175,6;B,176,0+4;B,176,7+4;s,176,9,2;^,177,9,2;q,178,1;s,178,9,2;^,179,9,2+2;s,180,0;q,180,2;xN,187,1,0,7;^,194,0+6;B,194,6+4;B,194,7+18;B,194,8+18;B,194,9+18;B,195,5;oy,196,2;s,200,0;w,200,1;B,201,0*2;^,201,2;s,202,0;^,203,0;s,204,0;B,206,0;^,206,1;B,206,6+6;^,207,0+2;w,208,1;s,209,0;^,210,0+2;op,213,3;zM,217,1,0,7;^,224,0+3;op,224,6.5;^,224,9,2+3;q,226,5;^,228,0+6;^,229,2,2+4;B,229,3+4;^,229,4+3;q,230,5;^,231,9,2+3;q,232,4;zN,239,1,0,7;m4,245,1,0,7;zM,250,1,0,7;B,258,0+13;B,258,1+13;B,258,2+13;B,258,3+12;B,258,4+12;^,258,9,2;B,259,9;ob,260,5.5;^,260,9,2+2;^,263,9,2+3;^,267,9,2+4;zN,276,1,0,7;s,284,0+2;ob,284,6;^,284,9,2;w,285,4;s,285,9,2;^,286,0;^,286,9,2;^,288,0;^,288,9,2;B,289,0*3;^,289,3;s,289,9,2;s,290,0;w,290,9;^,291,0+3;^,291,9,2+3;q,292,2;q,292,7;w,293,6;s,294,0;s,294,9,2;s,296,0;w,296,1;^,296,9,2;^,297,0;s,297,9,2;ob,298.5,4.5;^,302,0;^,302,9,2+3;s,303,0;w,303,4;ob,305,1;q,305,4;s,305,9,2;^,306,9,2+2;q,307,3;s,308,9,2;q,309,3;^,309,9,2+2;c,311,1.5;q,311,3;s,311,9,2;^,312,9,2;q,313,4;s,313,9,2;^,314,9,2+4;s,315,0;q,315,6;^,316,0+2;zM,322,1,0,7;B,329,0+12;B,329,1+12;B,329,2+12;B,329,3+12;B,329,4+12;B,329,9+12;ob,332,7;B,335,5+6;zN,345,1,0,7;m2,350,1,0,7;xR,357,1,0,7;^,362,7,2+10;^,363,2,2+3;B,363,3+3;B,363,4+3;^,363,5+3;^,370,0+6;^,375,1,2+3;B,375,2+3;B,375,3+3;^,375,4+3;^,377,0+4;^,380,7,2+3;xN,388,1,0,7;B,393,2+3;B,393,3+12;^,394,5,2;B,394,6*2;s,398,0+4;^,398,4,2;B,398,5*3;s,399,7,2;^,401,5,2;B,401,6*2;s,402,7,2+2;^,404,6,2;B,404,7;s,405,7,2+4;w,406,4;^,409,6,2;B,409,7;s,410,7,2;w,411,5;^,413,5,2;B,413,6*2;pp,415.5,0;w,417,5;^,417,6,2;B,417,7;^,426,7,2+10;^,427,2,2+2;B,427,3+2;^,427,4+2;^,432,2,2+3;B,432,3+3;^,432,4+3;^,438,0+12;^,438,7,2+2;py,444.5,7,2;^,447,7,2+6;B,450,0+3;B,450,1+3;^,452,2;^,453,0+2;gN,459,1,0,7;v2,462,1,0,7;m5,468,1,0,7;zM,470,1,0,7;B,470,7+69;^,475,0;^,475,6,2;s,476,0;s,476,6,2;oy,476.5,2;^,477,0;^,477,6,2;s,478,0;s,478,6,2;^,479,0;^,479,6,2;s,480,0;og,480,3.5;s,480,6,2;^,481,0;^,481,6,2;s,482,0;s,482,6,2;^,483,0;^,483,6,2;s,484,0;s,484,6,2;^,485,0;s,486,0;^,487,0;s,488,0;^,489,0;s,490,0;^,490,6,2;^,491,0;s,491,6,2;s,492,0;^,492,6,2;^,493,0;s,493,6,2;od,493.5,3.5;s,494,0;^,494,6,2;^,495,0;s,495,6,2;s,496,0;^,496,6,2;^,497,0;s,497,6,2;s,498,0;^,498,6,2;^,499,0;s,499,6,2;s,500,0;^,500,6,2;^,501,0;s,502,0;^,503,0;s,504,0;^,505,0;s,506,0;pr,508.5,6,2;^,511,0;B,511,6+4;s,512,0;^,513,0;s,514,0;^,515,0;s,516,0;^,517,0;s,518,0;^,519,0;s,520,0;gN,520,1,0,7;^,521,0;s,522,0;^,522,6,2;^,523,0;s,523,6,2;zN,529,1,0,7;pr,533.5,0;s,536,0+12;B,536,9+2;od,539,5.5;^,542,8,2+5;B,542,9+5;q,552,5;B,554,0+8;q,562,0+2;B,562,6+2;^,564,0;q,571,3;pr,573.5,0;B,576,0+4;B,579,1*4;B,579,9+3;^,580,0;B,580,4;s,581,0;^,582,0;s,583,0;m6,590,1,0,7;xR,593,1,0,7;^,598,7,2;w,599,2;^,599,6,2+2;B,599,7+2;c,602.5,7;B,605,3+10;B,605,4+2;^,607,0+2;B,609,0+2;^,609,1+2;w,610,2;^,611,0+4;B,615,0+2;^,615,1+2;w,617,5;B,623,7;^,624,7,2;B,625,7;^,628,7,2;B,629,7;^,630,7,2;gF,631,1,0,7;B,631,7;^,632,7,2;B,633,7;^,634,0;B,635,0;^,636,0;B,637,0;B,641,7;B,643,7;^,644,7,2;xN,652,1,0,7;^,657,0+3;pb,657.5,7,2;^,659,7,2+5;gF,664,1,0,7;w,665,5;^,665,7,2+2;^,667,0+8;B,671,3+7;B,671,4+2;^,673,7,2+2;w,675,2;gN,681,1,0,7;m7,688,1,0,7;zM,693,1,0,7;dO,697,1,0,7;^,711,9,2+2;q,713,9;^,714,9,2+5;q,715,7;^,716,0+3;q,717,6;s,719,9,2;s,724,9,2;q,725,6;B,725,7+3;^,725,8+3;^,725,9,2+3;^,726,6,2;q,727,6;s,728,9,2;q,729,6;^,729,9,2+6;q,731,6+3;q,735,6+3;s,736,9,2+2;^,738,9,2;q,739,6;^,740,9,2;q,741,6;B,741,7*3;^,742,9,2+2;q,743,6;q,745,6;s,745,9,2+2;zN,751,1,0,7;^,759,9,2+5;s,764,9,2+2;^,766,9,2;s,767,9,2+2;^,768,0+4;^,769,9,2+3;s,772,0+3;^,772,8,2+3;s,772,9,2;^,773,9,2+5;B,774,1*2;^,775,0+3;dF,783,1,0,7;gN,787,1,0,7;gN,792,1,0,7;m3,796,1,0,7;gF,801,1,0,7;^,808,0;^,808,9,2;^,809,5,2;B,809,6*4;s,810,9,2;or,811,1;q,811,5;^,811,9,2+3;q,813,4;B,814,4*6;q,815,4;^,815,9,2;s,816,9,2;gN,822,1,0,7;xR,827,1,0,7;c,831.5,5;^,834,0;^,834,9,2+3;B,835,0+4;or,835.5,4;s,837,9,2;B,838,1*2;^,838,3;^,839,0+3;B,839,4+4;s,842,0+2;^,844,0+2;B,844,4+4;s,846,0;^,846,1,2+3;B,846,2+3;^,846,3+3;^,847,0+2;B,849,0*2;^,850,0;^,850,9,2;s,851,9,2;^,852,9,2+2;or,855,0;gF,859,1,0,7;B,866,7+11;B,866,8+11;B,866,9+11;q,867,6;or,867.5,2.5;^,868,5,2;B,868,6+9;B,869,5+8;B,870,4;q,871,4;^,872,4,2;q,873,4;q,875,3;B,875,4+2;B,876,3;xN,882,1,0,7;gN,887,1,0,7;v3,892,1,0,7;m0,897,1,0,7;pr,909.5,0;^,912,0+10;od,914.5,6;B,922,0+7;B,922,1+7;B,922,2+7;B,922,3+7;B,922,4+7;^,929,0+7;B,933,10+5;^,942,0;s,943,0;^,944,0;B,944,5+2;s,945,0;zM,952,1,0,7;^,957,0+3;w,959,4;^,966,0;s,967,0;w,967,4;^,968,0;s,969,0;pr,976.5,0;^,979,0;s,980,0;^,981,0;B,981,8+4;s,982,0;^,983,0;s,984,0;^,985,0;q,993,3;^,996,0+7;op,998.5,1;zN,1008,1,0,7"}];
  const DIFF = [null, ['Easy', '#4dff6a', '🙂'], ['Normal', '#3fb8ff', '😃'], ['Hard', '#ffd23f', '😠'], ['Harder', '#ff9d2e', '😡'], ['Insane', '#ff5fd2', '😈'], ['Demon', '#ff4040', '👿']];
  PD.BUILTIN = BUILTIN;
  const builtinLevel = L => ({ id: 'b2:' + L.name, name: L.name, diff: L.diff, song: L.song, bg: L.bg, ground: L.ground, speed: L.speed, mode: 'cube', objs: PD.unpack(L.data), builtin: true });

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
    const j = JSON.stringify({ n: lv.name, s: lv.song, b: lv.bg, g: lv.ground, m: lv.mode, v: lv.speed, mi: lv.mini ? 1 : 0, f: lv.flip ? 1 : 0, a: lv.author || '', d: encode(lv.objs) });
    return 'PULSE1:' + btoa(unescape(encodeURIComponent(j)));
  }
  function readCode(code) {
    const m = /PULSE1:([A-Za-z0-9+/=]+)/.exec(String(code || '').replace(/\s+/g, '')); if (!m) return null;
    try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return { name: j.n || 'Shared level', song: j.s || 'chase', bg: j.b || '#2f6bff', ground: j.g || '#1d3fa8', mode: j.m || 'cube', speed: j.v === undefined ? 1 : j.v, mini: !!j.mi, flip: !!j.f, author: j.a || '', objs: decode(j.d) }; } catch (e) { return null; }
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
  const music = (st, name) => { try { if (!name) { Fizz.Audio.stopMusic(); st.song = null; return; } Fizz.Audio.stopMusic(); if (st.set.music > 0) Fizz.Audio.playMusic(name, st.set.music); st.song = name; } catch (e) { /* */ } };
  function shade(hex, k) { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  /** view: { x0, y0 (bottom left in blocks), px (pixels per block), w, h (pixels), mirror } */
  const sx = (v, x) => { const X = (x - v.x0) * v.px; return v.mirror ? v.w - X : X; };
  const sy = (v, y) => v.h - (y - v.y0) * v.px;
  function drawWorld(g, v, lvl, opts) {
    const set = lvl.settings, bg = set.bg || '#2f6bff', ground = set.ground || shade(bg, -0.4), t = opts.time || 0;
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
    const kd = KINDS[o.k] || {}, X = sx(v, o.x + 0.5), Y = sy(v, o.y + 0.5), s = v.px;
    g.save(); g.translate(X, Y); if (v.mirror) g.scale(-1, 1);
    const turn = -(o.r || 0) * Math.PI / 2;
    const lw = Math.max(1.5, s * 0.07);
    if (o.k === 'B' || o.k === 'H') {
      g.rotate(turn);
      const hh = o.k === 'H' ? 0.5 : 1, top = o.k === 'H' ? 0 : -0.5;
      g.fillStyle = '#0b0b1ccc'; g.fillRect(-s / 2, top * s, s, hh * s);
      g.strokeStyle = '#ffffff'; g.lineWidth = lw; g.strokeRect(-s / 2 + lw / 2, top * s + lw / 2, s - lw, hh * s - lw);
      if (o.k === 'B') { g.strokeStyle = '#ffffff40'; g.lineWidth = lw * 0.7; g.strokeRect(-s * 0.22, -s * 0.22, s * 0.44, s * 0.44); }
    } else if (o.k === '^' || o.k === 's') {
      g.rotate(turn); const h = o.k === 's' ? 0.45 : 1, w = o.k === 's' ? 0.7 : 0.9;
      g.beginPath(); g.moveTo(-s * w / 2, s / 2); g.lineTo(0, s / 2 - s * h); g.lineTo(s * w / 2, s / 2); g.closePath();
      g.fillStyle = '#0b0b1c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = lw; g.stroke();
    } else if (o.k === 'w' || o.k === 'q') {
      const R = (o.k === 'w' ? 0.95 : 0.45) * s; g.rotate(t * 6);
      g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? R : R * 0.82; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath();
      g.fillStyle = '#0b0b1c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = lw; g.stroke();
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
    if (m === 'cube') { g.rotate(p.flip ? p.rot : -p.rot); face(s); }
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
      if (o.box) { const a = sx(v, o.box[0]), b = sx(v, o.box[2]); g.strokeRect(Math.min(a, b), sy(v, o.box[3]), Math.abs(b - a), (o.box[3] - o.box[1]) * v.px); }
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
    desc: 'A whole rhythm-dash game: 8 ways to move (Cube, Rocket, Ball, Saucer, Wave, Robot, Spider, Swing), every orb, pad and portal, practice mode, 19 ready-made levels, a level editor with share codes, and changeable keys.',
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
    for (const lv of st.levels()) list.append(levelCard(rt, st, lv, [btn('▶ Play', () => startPlay(rt, st, lv), 'go'), btn('🛟 Practice', () => startPlay(rt, st, lv, { practice: true }))]));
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
  const toSaved = lv => ({ id: lv.id, name: lv.name, song: lv.song, bg: lv.bg, ground: lv.ground, mode: lv.mode, speed: lv.speed, mini: !!lv.mini, flip: !!lv.flip, author: lv.author || '', data: encode(lv.objs) });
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
    if (!st.practice) music(st, song); else if (fresh) music(st, st.set.practiceMusic ? song : null);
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
    st.dead = 0.0001;
  }
  function win(rt, st) {
    st.won = true; playSfx(st, 'win', 0.8);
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
    st.time += dt;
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
      if (ed.tool === 'build') { props.append(mk('span', '', 'Placing: ' + KINDS[ed.kind].name + '  ·  turn: ' + ['up', 'right', 'down', 'left'][ed.rot] + ' (R)  ·  right-drag or wheel to move around, Ctrl+wheel to zoom')); return; }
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
    for (let i = ed.objs.length - 1; i >= 0; i--) { const o = ed.objs[i], kd = KINDS[o.k]; const tall = kd.portal ? 3 + (o.k === 'tp' ? 0 : Math.max(0, o.a || 0)) : 1, y0 = kd.portal ? o.y - 1 : o.y; if (w.x >= o.x && w.x < o.x + 1 && w.y >= y0 && w.y < y0 + tall) { best = o; break; } }
    return best;
  }
  function edPlace(st, w) {
    const ed = st.ed, x = Math.floor(w.x), y = Math.floor(w.y);
    if (y < 0 || x < 0) return;
    if (ed.objs.some(o => o.x === x && o.y === y && o.k === ed.kind)) return;
    const solid = KINDS[ed.kind].solid || KINDS[ed.kind].hazard;
    if (solid) ed.objs = ed.objs.filter(o => !(o.x === x && o.y === y && (KINDS[o.k].solid || KINDS[o.k].hazard)));
    const turnable = ed.kind === '^' || ed.kind === 's' || ed.kind === 'H' || KINDS[ed.kind].pad || ed.kind === 'od' || ed.kind === 'oD';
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
  function edFlip(st) { const ed = st.ed; if (!ed.sel.size) return; edDo(st); const xs = [...ed.sel].map(o => o.x), mid = Math.min(...xs) + Math.max(...xs); for (const o of ed.sel) { o.x = mid - o.x; if (o.r === 1 || o.r === 3) o.r = (o.r + 2) % 4; } }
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
      if (res && res.ok) modal(st, '✅ It can be beaten!', mk('div', 'pd-sub', 'The bot found a way through. Want to watch it?'), [['Close', cl => cl()], ['🤖 Watch the bot', cl => { cl(); const editLv = st.ed.lv; startPlay(rt, st, Object.assign(lv, { id: 'test' }), { test: { from: null, back: () => openEditor(rt, st, editLv) }, bot: { path: res.path, every: res.every, n: 0 } }); }, 'go']]);
      else { const x = Math.floor(job.best.x); modal(st, '❌ The bot got stuck', mk('div', 'pd-sub', `The furthest it got was block ${x} (${clamp(Math.floor(x / (lvl.len - 10) * 100), 0, 100)}%). Something around there might be impossible. The bot is very good, so if it can't do it, players probably can't either.`), [['Show me', cl => { cl(); st.ed.cam.x = x - 8; st.ed.badX = x; }, 'go']]); }
    };
    setTimeout(go, 30);
  }
  function edSettings(rt, st) {
    const ed = st.ed, lv = ed.lv, box = mk('div');
    const row = (label, input) => { const r = mk('div', 'pd-row'); r.append(mk('span', '', label), input); box.append(r); return input; };
    const name = row('Name', mk('input')); name.type = 'text'; name.value = lv.name;
    const song = row('Song', mk('select')); for (const s of SONGS()) song.append(new Option(s, s)); song.value = lv.song || 'chase';
    const mode = row('Start as', mk('select')); MODES.forEach(m => mode.append(new Option(MODE_NAMES[m], m))); mode.value = lv.mode || 'cube';
    const speed = row('Start speed', mk('select')); SPEED_NAMES.forEach((n, i) => speed.append(new Option(n, i))); speed.value = lv.speed === undefined ? 1 : lv.speed;
    const flip = row('Start upside down', mk('input')); flip.type = 'checkbox'; flip.checked = !!lv.flip;
    const mini = row('Start mini', mk('input')); mini.type = 'checkbox'; mini.checked = !!lv.mini;
    const bg = row('Background colour', mk('input')); bg.type = 'color'; bg.value = lv.bg || '#2f6bff';
    const gr = row('Ground colour', mk('input')); gr.type = 'color'; gr.value = lv.ground || '#1d3fa8';
    const au = row('Made by', mk('input')); au.type = 'text'; au.value = lv.author || '';
    modal(st, '⚙ Level settings', box, [['Cancel', cl => cl()], ['OK', cl => { lv.name = name.value || 'My Level'; lv.song = song.value; lv.mode = mode.value; lv.speed = +speed.value; lv.flip = flip.checked; lv.mini = mini.checked; lv.bg = bg.value; lv.ground = gr.value; lv.author = au.value; ed.dirty = true; cl(); }, 'go']]);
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
