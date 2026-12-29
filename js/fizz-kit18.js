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
    rocket: { up: 52, down: 46, max: 10.5 },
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
  const size = p => p.mini ? 0.6 : 1;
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
        p.vy += (inp.hold ? -d * P.rocket.up : d * P.rocket.down) * k * DT;
        p.vy = clamp(p.vy, -P.rocket.max, P.rocket.max);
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
    if (target !== null) { p.zipFrom = p.y; p.y = target; p.grounded = true; p.zipT = 0.12; }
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
    else if (k === 'ob') { p.flip = !p.flip; p.vy = down(p) * jumpV(p, 0.45); if (p.mode === 'wave') p.vy = 0; }
    else if (k === 'og') { p.flip = !p.flip; p.vy = -down(p) * jumpV(p, 1); if (p.mode === 'wave') p.vy = 0; }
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
   * 3. LEVEL PIECES: small hand-made patterns that the ready-made levels are built from.
   *    Each one: (x, a, b) -> { o: [objects], w: width }. a, b = how hard / how big.
   * ===================================================================== */
  const O = (k, x, y, r, a) => ({ k, x, y, r: r || 0, a: a || 0 });
  const PAT = {
    // ---------- cube
    run: (x, a) => ({ o: [], w: a || 4 }),
    spikes: (x, a) => { const o = []; for (let i = 0; i < a; i++) o.push(O('^', x + i, 0)); return { o, w: a + 5 }; },
    smalls: (x, a) => { const o = []; for (let i = 0; i < a; i++) o.push(O('s', x + i, 0)); return { o, w: a + 4 }; },
    step: (x, a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let h = 0; h < a; h++) o.push(O('B', x + i, h)); if (b) o.push(O('^', x + 4, 0), O('^', x + 5, 0)); return { o, w: 9 }; },
    stairs: (x, a) => { const o = []; for (let s = 0; s < a; s++) for (let i = 0; i < 3; i++) { for (let h = 0; h <= s; h++) o.push(O('B', x + s * 3 + i, h)); } for (let i = 0; i < a * 3 + 3; i++) if (i >= a * 3) o.push(O('^', x + i, 0)); return { o, w: a * 3 + 8 }; },
    plat: (x, a, b) => { const o = []; for (let i = 0; i < 6; i++) o.push(O('B', x + i, a)); for (let i = 1; i < 6; i++) if (b && i % 2) o.push(O('^', x + i, 0)); o.push(O('B', x, 0)); for (let h = 1; h < a; h++) o.push(O('B', x, h)); return { o, w: 10 }; },
    padup: (x, a) => { const o = [O('py', x, 0)]; for (let i = 3; i < 9; i++) o.push(O('B', x + i, a)); for (let i = 1; i < 9; i++) o.push(O('^', x + i, 0)); return { o, w: 13 }; },
    orbpit: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) o.push(O('^', x + i, 0)); o.push(O(b || 'oy', x + Math.floor(a / 2) - 1, 2)); return { o, w: a + 5 }; },
    orbchain: (x, a, b) => { const o = []; for (let i = 0; i < a * 4 + 2; i++) o.push(O('^', x + i, 0)); for (let i = 0; i < a; i++) o.push(O(b || 'oy', x + 1 + i * 4, 2 + (i % 2))); return { o, w: a * 4 + 6 }; },
    flipcave: (x, a) => { x += 1; const o = [O('ob', x, 1)]; for (let i = -1; i < a + 2; i++) o.push(O('B', x + i, 5)); for (let i = 2; i < a; i++) o.push(O('^', x + i, 0)); for (let i = 3; i < a; i += 4) o.push(O('^', x + i, 4, 2)); o.push(O('ob', x + a, 3)); return { o, w: a + 7 }; },
    blackdrop: (x, a) => { x += 3; const o = []; for (let i = 0; i < 5; i++) o.push(O('B', x + i, 3)); o.push(O('py', x - 2, 0)); for (let i = 0; i < 8; i++) o.push(O('^', x + i - 1, 0)); o.push(O('^', x + 6, 4), O('ok', x + 5, 4)); return { o, w: 15 }; },
    dashline: (x, a) => { const o = [O('od', x, 1)]; for (let i = 1; i < a + 2; i++) o.push(O('^', x + i, 0)); for (let i = 2; i < a; i += 2) o.push(O('^', x + i, 3, 2)); return { o, w: a + 6 }; },
    pinkhop: (x, a) => { const o = []; for (let i = 0; i < a; i++) { o.push(O('B', x + i * 3, 0), O('^', x + i * 3 + 1, 0), O('^', x + i * 3 + 2, 0)); } return { o, w: a * 3 + 4 }; },
    // ---------- rocket (corridor 0..10)
    pillars: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) { const gap = 4 - Math.min(2, b || 0), mid = 3 + ((i * 7 + x) % 4); for (let h = 0; h < 10; h++) if (h < mid - gap / 2 || h >= mid + gap / 2) o.push(O('B', x + i * 6, h)); } return { o, w: a * 6 + 4 }; },
    tunnel: (x, a, b) => { const o = []; let mid = 5; for (let i = 0; i < a; i++) { mid = clamp(mid + (((i * 13 + x) % 5) - 2) * 0.5, 3, 7); const g = 3.5 - 0.4 * (b || 0), lo = Math.floor(mid - g / 2), hi = Math.ceil(mid + g / 2); for (let h = 0; h < lo; h++) o.push(O('B', x + i, h)); o.push(O('^', x + i, lo)); for (let h = hi; h < 10; h++) o.push(O('B', x + i, h)); o.push(O('^', x + i, hi - 1, 2)); } return { o, w: a + 4 }; },
    // ---------- ball / spider (corridor 0..8): obstacles on floor and ceiling in turn
    alt: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) { const top = i % 2 === 1, xx = x + i * (7 - (b || 0)); if (top) { o.push(O('^', xx, 7, 2), O('^', xx + 1, 7, 2)); if (b > 1) o.push(O('^', xx + 2, 7, 2)); } else { o.push(O('^', xx, 0), O('^', xx + 1, 0)); if (b > 1) o.push(O('^', xx + 2, 0)); } } return { o, w: a * (7 - (b || 0)) + 4 }; },
    altblocks: (x, a) => { const o = []; for (let i = 0; i < a; i++) { const top = i % 2 === 1, xx = x + i * 7; for (let k = 0; k < 3; k++) { if (top) { o.push(O('B', xx + k, 7), O('B', xx + k, 6)); o.push(O('^', xx + k, 5, 2)); } else { o.push(O('B', xx + k, 0), O('B', xx + k, 1)); o.push(O('^', xx + k, 2)); } } } return { o, w: a * 7 + 4 }; },
    // ---------- saucer: gaps in walls
    walls: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) { const gap = 3 - (b > 2 ? 1 : 0), lo = 1 + ((i * 5 + x) % 5); for (let h = 0; h < 10; h++) if (h < lo || h >= lo + gap) o.push(O('B', x + i * 7, h)); } return { o, w: a * 7 + 3 }; },
    // ---------- wave: zig-zag through spikes
    zig: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) { const xx = x + i * 6, up = i % 2 === 0, len = 3 + (b || 0); for (let h = 0; h < len; h++) o.push(O('B', xx, up ? h : 9 - h)); o.push(O('^', xx, up ? len : 9 - len, up ? 0 : 2)); } return { o, w: a * 6 + 3 }; },
    // ---------- robot: different gap sizes
    gaps: (x, a, b) => { const o = []; let xx = x; for (let i = 0; i < a; i++) { const n = 2 + ((i * 3 + (b || 0)) % 4); for (let k = 0; k < n; k++) o.push(O('^', xx + k, 0)); xx += n + 3; } return { o, w: xx - x + 2 }; },
    hiplats: (x, a) => { const o = []; let xx = x; for (let i = 0; i < a; i++) { const h = 1 + (i % 3); for (let k = 0; k < 3; k++) o.push(O('B', xx + k, h)); for (let k = -1; k < 4; k++) o.push(O('^', xx + k, 0)); xx += 6; } return { o, w: xx - x + 3 }; },
    // ---------- swing: holes high and low
    swingcols: (x, a, b) => { const o = []; for (let i = 0; i < a; i++) { const lo = i % 2 ? 6 - (b || 0) : 1, gap = 3; for (let h = 0; h < 10; h++) if (h < lo || h >= lo + gap) o.push(O('B', x + i * 8, h)); } return { o, w: a * 8 + 3 }; },
    // ---------- extras
    coin: (x, a) => ({ o: [O('c', x, a || 1)], w: 1 }),
    portal: (x, m) => ({ o: [O('m' + MODES.indexOf(m), x, 1, 0, 7)], w: 3 }),
    speed: (x, a) => ({ o: [O('v' + a, x, 1, 0, 7)], w: 2 }),
    mini: (x, a) => ({ o: [O(a ? 'zM' : 'zN', x, 1, 0, 7)], w: 2 }),
    grav: (x, a) => ({ o: [O(a ? 'gF' : 'gN', x, 1, 0, 7)], w: 2 })
  };
  PD.PAT = PAT;
  /** Builds a level's objects from its recipe: [[piece, a, b], ...] */
  function fromRecipe(segs) {
    const objs = []; let x = 0;
    for (const sg of segs) { if (sg[0] === 'C') { objs.push(O('c', sg[1], sg[2])); continue; } const f = PAT[sg[0]]; if (!f) continue; const r = f(x, sg[1], sg[2]); objs.push(...r.o); x += r.w; }
    return objs;
  }
  PD.fromRecipe = fromRecipe;

  /** Plays a found path back. */
  PD.replay = (lvl, res, start, fromRun) => { const r = fromRun ? PD.clone(fromRun) : newRun(lvl, start); let prev = !!r.hold; for (const h of res.path) { for (let i = 0; i < res.every; i++) step(r, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; } r.hold = prev; return r; };

  /* =====================================================================
   * 4. READY-MADE LEVELS (made by tools/pulse-levels.js, every one beaten by the bot)
   * ===================================================================== */
  const BUILTIN = [{"name":"First Steps","diff":1,"song":"happy","bg":"#2f6bff","ground":"#1d3fa8","speed":1,"recipe":[["run",8],["stairs",2],["padup",3],["spikes",1],["run",4],["orbpit",4,"oy"],["padup",3],["orbpit",7,"oy"],["run",4],["step",1,0],["orbpit",5,"oy"],["run",2],["pinkhop",3],["spikes",1],["pinkhop",2],["run",3],["smalls",1],["spikes",1],["run",2],["pinkhop",2],["spikes",1],["step",2,0],["run",3],["padup",3],["run",4],["spikes",1],["orbchain",3,"oy"],["smalls",1],["stairs",2],["spikes",1],["run",3],["smalls",2],["spikes",1],["run",3],["orbpit",5,"oy"],["spikes",1],["smalls",1],["run",3],["smalls",1],["run",2],["step",1,0],["run",4],["orbpit",6,"oy"],["orbpit",6,"oy"],["spikes",1],["portal","rocket"],["tunnel",17,0],["pillars",3,0],["run",4],["run",3],["run",3],["run",3],["pillars",3,0],["run",3],["run",3],["pillars",3,0],["run",3],["run",3],["pillars",5,0],["portal","cube"],["stairs",2],["orbchain",3,"oy"],["run",4],["stairs",2],["smalls",1],["stairs",3],["pinkhop",2],["run",2],["smalls",1],["run",3],["padup",3],["smalls",2],["smalls",1],["orbpit",7,"oy"],["smalls",2],["orbchain",3,"oy"],["orbpit",7,"oy"],["run",2],["step",1,0],["stairs",3],["run",6],["C",205,5],["C",376,0.5],["C",547,4.5]]},{"name":"Bounce Town","diff":1,"song":"menu","bg":"#ff4fa8","ground":"#a52a6d","speed":1,"recipe":[["run",8],["smalls",2],["run",2],["step",2,0],["spikes",1],["run",3],["orbpit",5,"oy"],["orbpit",4,"oy"],["step",1,0],["orbpit",6,"oy"],["run",4],["spikes",1],["orbchain",3,"oy"],["run",4],["padup",4],["stairs",2],["step",1,0],["stairs",2],["run",3],["stairs",2],["spikes",1],["stairs",3],["pinkhop",2],["run",3],["run",3],["smalls",3],["step",1,0],["spikes",1],["run",2],["portal","ball"],["altblocks",4],["run",2],["alt",4,0],["run",3],["alt",5,0],["run",4],["alt",5,0],["run",3],["alt",3,0],["portal","cube"],["orbpit",4,"oy"],["spikes",1],["orbpit",7,"oy"],["step",2,0],["run",4],["padup",3],["orbpit",4,"oy"],["orbpit",5,"oy"],["stairs",2],["step",2,0],["orbpit",5,"oy"],["run",4],["pinkhop",2],["orbpit",6,"oy"],["run",3],["run",3],["stairs",3],["portal","rocket"],["pillars",5,0],["run",3],["run",3],["pillars",3,0],["run",2],["pillars",3,0],["run",2],["pillars",3,0],["run",3],["run",3],["pillars",5,0],["run",6],["C",220,1],["C",402.5,0],["C",585,4]]},{"name":"Sky Hopper","diff":2,"song":"rpg","bg":"#18b8c9","ground":"#0d6f7a","speed":1,"recipe":[["run",8],["orbchain",3,"oy"],["smalls",2],["stairs",3],["run",4],["step",2,0],["step",1,0],["stairs",3],["run",4],["step",2,0],["spikes",1],["run",4],["smalls",1],["smalls",1],["run",2],["smalls",1],["spikes",1],["run",3],["padup",4],["step",1,0],["step",1,0],["step",1,0],["orbchain",2,"oy"],["run",4],["portal","saucer"],["run",3],["walls",5,2],["run",2],["walls",3,2],["walls",5,2],["run",4],["walls",4,2],["run",3],["walls",4,2],["run",4],["portal","cube"],["orbpit",7,"oy"],["step",2,0],["run",3],["smalls",1],["orbchain",2,"oy"],["spikes",2],["step",2,0],["run",3],["run",3],["orbpit",7,"oy"],["smalls",1],["stairs",3],["run",2],["step",1,0],["orbchain",2,"oy"],["step",2,0],["run",3],["stairs",2],["portal","rocket"],["pillars",5,1],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","cube"],["step",1,0],["run",3],["padup",3],["orbpit",6,"oy"],["spikes",2],["spikes",1],["step",1,0],["step",2,0],["run",3],["padup",4],["pinkhop",2],["smalls",2],["stairs",3],["run",6],["C",245,0],["C",449,3.5],["C",653,0]]},{"name":"Zig Zag","diff":2,"song":"chase","bg":"#7d3cff","ground":"#4a1fa6","speed":1,"recipe":[["run",8],["pinkhop",3],["run",2],["pinkhop",3],["padup",4],["run",4],["orbpit",7,"oy"],["run",2],["stairs",3],["run",2],["stairs",2],["run",2],["step",1,0],["spikes",2],["run",2],["pinkhop",2],["smalls",2],["run",3],["padup",4],["padup",4],["padup",4],["portal","wave"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","cube"],["orbpit",5,"oy"],["spikes",2],["run",3],["padup",3],["run",2],["smalls",2],["spikes",1],["smalls",1],["stairs",3],["orbpit",5,"oy"],["spikes",2],["run",3],["padup",4],["padup",3],["run",4],["spikes",1],["orbpit",5,"oy"],["smalls",1],["run",2],["portal","ball"],["alt",4,1],["altblocks",2],["alt",3,1],["run",3],["alt",5,1],["run",3],["alt",3,1],["run",3],["alt",6,1],["portal","wave"],["run",3],["zig",5,2],["zig",6,2],["run",2],["zig",3,2],["run",4],["zig",5,2],["run",6],["C",236,0.5],["C",432.5,4],["C",629,6.5]]},{"name":"Metal Legs","diff":3,"song":"battle","bg":"#ff7a1a","ground":"#a8480a","speed":1,"recipe":[["run",8],["spikes",1],["spikes",1],["step",1,1],["run",4],["smalls",2],["spikes",1],["step",1,1],["padup",4],["dashline",6],["run",3],["stairs",3],["padup",3],["run",3],["smalls",1],["run",3],["dashline",9],["spikes",2],["run",2],["step",1,1],["run",3],["smalls",1],["step",1,1],["run",2],["portal","robot"],["run",3],["gaps",3,3],["run",4],["gaps",4,0],["hiplats",3],["gaps",3,1],["gaps",4,1],["gaps",4,1],["gaps",4,0],["portal","rocket"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","robot"],["gaps",4,0],["gaps",4,2],["hiplats",3],["hiplats",3],["run",4],["hiplats",4],["portal","cube"],["padup",3],["spikes",1],["orbpit",4,"oy"],["run",4],["smalls",3],["orbchain",3,"oy"],["run",3],["blackdrop",0],["run",2],["stairs",3],["run",4],["step",1,1],["blackdrop",0],["run",6],["C",231,0],["C",423,0],["C",615,3.5]]},{"name":"Web Walker","diff":3,"song":"spooky","bg":"#3b2fc9","ground":"#221a80","speed":1,"recipe":[["run",8],["smalls",2],["run",2],["step",1,1],["orbchain",4,"oy"],["pinkhop",2],["blackdrop",0],["run",4],["spikes",2],["spikes",1],["spikes",2],["stairs",3],["step",2,1],["run",4],["spikes",2],["run",2],["blackdrop",0],["blackdrop",0],["stairs",3],["portal","spider"],["altblocks",3],["alt",5,1],["alt",6,1],["alt",6,1],["run",4],["alt",5,1],["altblocks",4],["portal","saucer"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["walls",5,3],["run",3],["run",3],["run",3],["run",3],["walls",4,3],["portal","spider"],["alt",6,1],["run",3],["altblocks",4],["run",4],["altblocks",4],["altblocks",4],["smalls",2],["smalls",1],["stairs",2],["smalls",2],["plat",2,1],["orbpit",6,"oy"],["plat",2,1],["spikes",1],["smalls",1],["run",3],["smalls",2],["step",1,1],["blackdrop",0],["run",4],["run",6],["C",236,7],["C",432.5,1],["C",629,0]]},{"name":"Pendulum","diff":3,"song":"mystery","bg":"#21a35b","ground":"#13663a","speed":1,"recipe":[["run",8],["orbpit",6,"or"],["blackdrop",0],["dashline",9],["smalls",3],["run",2],["stairs",3],["pinkhop",3],["run",2],["stairs",2],["step",1,1],["dashline",7],["smalls",2],["step",2,1],["run",4],["spikes",2],["run",2],["portal","swing"],["run",3],["swingcols",5,1],["run",3],["swingcols",3,1],["swingcols",5,1],["run",2],["run",3],["run",3],["run",3],["run",3],["swingcols",4,1],["run",2],["swingcols",4,1],["run",4],["spikes",1],["step",2,1],["spikes",2],["run",3],["smalls",3],["spikes",2],["run",2],["blackdrop",0],["run",3],["stairs",3],["blackdrop",0],["orbchain",2,"op"],["orbpit",7,"op"],["flipcave",11],["portal","wave"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","swing"],["run",3],["swingcols",4,1],["run",3],["run",3],["run",3],["run",3],["run",3],["swingcols",3,1],["run",2],["swingcols",3,1],["swingcols",4,1],["run",6],["C",233,1.5],["C",427,9],["C",621,0]]},{"name":"Turbo Lane","diff":4,"song":"chase","bg":"#e23b3b","ground":"#8f1f1f","speed":2,"recipe":[["run",8],["step",1,1],["run",3],["pinkhop",3],["run",2],["spikes",1],["spikes",1],["orbchain",3,"op"],["pinkhop",3],["run",2],["step",2,1],["stairs",3],["orbpit",5,"op"],["run",3],["stairs",2],["run",4],["step",2,1],["run",2],["orbchain",5,"op"],["run",4],["padup",3],["pinkhop",3],["run",3],["spikes",3],["run",4],["pinkhop",2],["orbpit",6,"oy"],["run",2],["orbpit",7,"oy"],["portal","rocket"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","ball"],["alt",3,2],["alt",6,2],["run",3],["altblocks",4],["run",2],["alt",6,2],["alt",6,2],["alt",3,2],["plat",2,1],["stairs",2],["spikes",1],["run",4],["pinkhop",2],["smalls",2],["orbchain",4,"op"],["run",4],["blackdrop",0],["orbpit",4,"or"],["pinkhop",3],["smalls",1],["smalls",1],["step",2,1],["blackdrop",0],["pinkhop",3],["orbpit",5,"op"],["pinkhop",2],["run",4],["run",6],["C",242.5,2.5],["C",443.5,6.5],["C",645,0.5]]},{"name":"Shrink Ray","diff":4,"song":"office","bg":"#ff5fd2","ground":"#9e2c84","speed":1,"recipe":[["run",8],["smalls",3],["spikes",2],["run",3],["blackdrop",0],["run",4],["step",1,1],["smalls",3],["spikes",2],["pinkhop",3],["run",2],["flipcave",8],["run",2],["spikes",1],["run",3],["padup",3],["run",2],["run",3],["step",1,1],["run",2],["pinkhop",2],["spikes",3],["mini",1],["dashline",7],["run",4],["spikes",2],["run",4],["smalls",1],["stairs",3],["step",1,1],["smalls",1],["spikes",2],["run",3],["dashline",6],["stairs",3],["step",1,1],["spikes",3],["run",4],["smalls",2],["run",4],["stairs",3],["portal","saucer"],["walls",5,4],["run",3],["run",3],["run",3],["walls",3,4],["run",3],["walls",3,4],["run",3],["walls",4,4],["run",3],["walls",5,4],["mini",0],["portal","wave"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","robot"],["hiplats",2],["run",2],["run",3],["gaps",5,3],["hiplats",4],["gaps",4,0],["hiplats",2],["run",2],["run",3],["gaps",4,0],["run",6],["C",239.5,0],["C",439,0],["C",638.5,3.5]]},{"name":"All Eight","diff":5,"song":"battle","bg":"#14141f","ground":"#2a2a44","speed":1,"recipe":[["run",8],["pinkhop",3],["run",2],["smalls",1],["run",4],["pinkhop",3],["spikes",3],["run",4],["spikes",3],["spikes",2],["pinkhop",2],["run",2],["pinkhop",2],["run",3],["pinkhop",2],["padup",3],["spikes",2],["run",3],["portal","rocket"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","ball"],["alt",3,2],["run",3],["run",3],["alt",6,2],["run",4],["run",3],["run",3],["alt",5,2],["run",3],["portal","saucer"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["walls",4,5],["run",3],["walls",5,5],["run",4],["portal","wave"],["zig",4,3],["zig",3,3],["zig",6,3],["zig",4,3],["gaps",4,0],["gaps",3,2],["hiplats",4],["gaps",4,3],["run",3],["portal","spider"],["alt",6,2],["alt",3,2],["run",4],["altblocks",3],["altblocks",2],["portal","swing"],["run",3],["run",3],["run",3],["run",3],["run",3],["swingcols",4,2],["run",3],["swingcols",3,2],["run",3],["swingcols",3,2],["run",3],["portal","cube"],["padup",4],["stairs",3],["spikes",3],["step",1,1],["blackdrop",0],["stairs",3],["run",3],["run",6],["C",304,0],["C",557.5,6.5],["C",810.5,8.5]]},{"name":"Night Shift","diff":5,"song":"horror","bg":"#1b1036","ground":"#3a2066","speed":2,"recipe":[["run",8],["dashline",6],["dashline",6],["orbchain",3,"oy"],["run",2],["step",2,1],["plat",2,1],["run",3],["spikes",3],["smalls",3],["orbpit",4,"or"],["orbpit",6,"or"],["step",2,1],["pinkhop",3],["step",1,1],["run",3],["spikes",1],["orbpit",8,"op"],["smalls",1],["run",4],["spikes",3],["step",2,1],["speed",2],["portal","wave"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","spider"],["altblocks",3],["altblocks",4],["run",2],["alt",3,2],["run",4],["altblocks",2],["run",4],["altblocks",4],["altblocks",4],["speed",3],["portal","swing"],["run",3],["swingcols",3,2],["run",3],["swingcols",4,2],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["swingcols",4,2],["run",3],["run",3],["blackdrop",0],["run",3],["plat",3,1],["run",2],["smalls",1],["run",3],["blackdrop",0],["run",2],["plat",2,1],["run",4],["stairs",2],["step",2,1],["smalls",1],["run",2],["spikes",1],["padup",4],["flipcave",13],["spikes",1],["orbchain",7,"op"],["run",6],["C",240.5,0],["C",441,7],["C",664.5,9]]},{"name":"Final Pulse","diff":6,"song":"chase","bg":"#0f0f18","ground":"#33203f","speed":2,"recipe":[["run",8],["blackdrop",0],["spikes",2],["run",3],["stairs",3],["step",2,1],["dashline",6],["stairs",3],["stairs",2],["orbpit",11,"oy"],["run",4],["step",1,1],["run",4],["stairs",2],["blackdrop",0],["step",2,1],["pinkhop",2],["orbpit",8,"op"],["spikes",3],["orbchain",3,"op"],["run",3],["dashline",8],["speed",3],["portal","rocket"],["pillars",5,2],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["mini",1],["portal","wave"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["mini",0],["portal","ball"],["altblocks",4],["run",3],["alt",4,2],["run",3],["altblocks",3],["altblocks",2],["run",3],["alt",3,2],["run",3],["run",3],["run",3],["altblocks",4],["gaps",3,2],["run",4],["hiplats",4],["gaps",4,2],["run",3],["hiplats",2],["hiplats",4],["run",2],["hiplats",4],["portal","spider"],["run",3],["altblocks",3],["run",3],["alt",3,2],["alt",3,2],["alt",3,2],["alt",3,2],["altblocks",3],["altblocks",2],["portal","swing"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["portal","saucer"],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["run",3],["speed",3],["blackdrop",0],["flipcave",10],["run",3],["orbpit",12,"op"],["step",1,1],["step",1,1],["run",2],["smalls",1],["run",2],["orbpit",7,"op"],["stairs",3],["spikes",2],["plat",2,1],["spikes",3],["run",3],["orbchain",7,"oy"],["run",6],["C",408.5,0],["C",789,7],["C",1170,6]]}];
  const DIFF = [null, ['Easy', '#4dff6a', '🙂'], ['Normal', '#3fb8ff', '😃'], ['Hard', '#ffd23f', '😠'], ['Harder', '#ff9d2e', '😡'], ['Insane', '#ff5fd2', '😈'], ['Demon', '#ff4040', '👿']];
  PD.BUILTIN = BUILTIN;
  const builtinLevel = L => ({ id: 'b:' + L.name, name: L.name, diff: L.diff, song: L.song, bg: L.bg, ground: L.ground, speed: L.speed, mode: 'cube', objs: fromRecipe(L.recipe), builtin: true });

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
  function drawPlayer(g, v, p, set, t, ghost) {
    const s = (p.mini ? 0.6 : 1) * v.px, X = sx(v, p.x + (p.mini ? 0.3 : 0.5)), Y = sy(v, p.y + (p.mini ? 0.3 : 0.5)), c1 = set.col1, c2 = set.col2;
    g.save(); g.translate(X, Y); if (v.mirror) g.scale(-1, 1); if (p.flip) g.scale(1, -1);
    if (ghost) g.globalAlpha = 0.4;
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
  function drawHitbox(g, v, p) {
    const s = p.mini ? 0.6 : 1;
    g.save(); g.strokeStyle = '#ff4040'; g.lineWidth = 1.5;
    const a = sx(v, p.x), b = sx(v, p.x + s); g.strokeRect(Math.min(a, b), sy(v, p.y + s), Math.abs(b - a), s * v.px);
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
    desc: 'A whole rhythm-dash game: 8 ways to move (Cube, Rocket, Ball, Saucer, Wave, Robot, Spider, Swing), every orb, pad and portal, practice mode, 12 ready-made levels, a level editor with share codes, and changeable keys.',
    defaults: { title: 'PULSE DASH', subtitle: 'Tap to the beat. Don\'t touch the spikes.', editor: true, extra: '', startLevel: '' },
    fields: [{ k: 'title', label: 'Game title', type: 'text' }, { k: 'subtitle', label: 'Subtitle', type: 'text' },
      { k: 'editor', label: 'Level editor', type: 'bool', text: 'Let players make their own levels' },
      { k: 'extra', label: 'Your levels (paste share codes, one per line)', type: 'textarea' },
      { k: 'startLevel', label: 'Start straight in this level (name, or leave empty for the menu)', type: 'text' }],
    init(rt, o, c, st) { if (typeof document === 'undefined') return; css(); setup(rt, c, st); },
    update(rt, o, c, st, dt) { if (st.root) tick(rt, c, st, Math.min(0.1, dt)); },
    dispose(rt, o, c, st) { teardown(rt, st); }
  });

  function setup(rt, c, st) {
    st.set = loadSettings(); st.c = c;
    const root = st.root = mk('div', 'pd-root'); (rt.overlay || rt.container).appendChild(root);
    st.cv = mk('canvas'); root.appendChild(st.cv); st.g = st.cv.getContext('2d');
    st.layer = mk('div', 'pd-layer'); root.appendChild(st.layer);
    st.keys = new Set(); st.ptr = false; st.pressed = false; st.off = []; st.time = 0;
    const on = (t, ev, fn, opt) => { t.addEventListener(ev, fn, opt); st.off.push(() => t.removeEventListener(ev, fn, opt)); };
    const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'); };
    on(window, 'keydown', e => {
      if (!st.root || typing(e)) return;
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
    tog('Show hitboxes', 'hitboxes', 'See the real boxes that hit things');
    tog('Wave trail', 'trail');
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
    st.dead = 0; st.won = false; st.acc = 0; st.trail = []; st.parts = [];
    st.runStartX = st.run.ps[0].x; st.lastCpT = st.run.t;
    st.camY = null; st.botPrev = false; if (st.bot) st.bot.n = 0;
    const song = st.lv.song || 'chase';
    if (!st.practice) music(st, song); else if (fresh) music(st, st.set.practiceMusic ? song : null);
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
    setTimeout(() => { st.modalEl = modal(st, st.practice ? 'Practice done!' : st.bot ? 'Bot finished!' : 'Level complete!', body, [['↺ Again', cl => { cl(); st.modalEl = null; startPlay(rt, st, st.lv, { practice: st.practice, test: st.test }); }, 'go'], [st.test ? '🛠 Editor' : '🏠 Menu', cl => { cl(); st.modalEl = null; quitPlay(rt, st); }]]); }, 600);
  }
  function tick(rt, c, st, dt) {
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
          if (st.set.trail) { const p = run.ps[0]; if (p.mode === 'wave' || p.mode === 'rocket' || p.mode === 'swing') { if (!st.trailT || run.t - st.trailT > 0.015) { st.trail.push(run.ps.map(q => [q.x + (q.mini ? 0.3 : 0.5), q.y + (q.mini ? 0.3 : 0.5), q.mode])); st.trailT = run.t; if (st.trail.length > 90) st.trail.shift(); } } else if (st.trail.length) st.trail.shift(); }
        }
        if (st.practice && st.set.autoCp && !run.dead && run.t - st.lastCpT > 2.6) { const p = run.ps[0]; if (!p.dash && (p.grounded || (CORRIDOR[p.mode] && p.mode !== 'ball' && p.mode !== 'spider'))) { placeCp(st); st.lastCpT = run.t; } }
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
