// Makes the ready-made Pulse Dash levels: picks pieces at random and keeps only the ones the bot can get through.
// Run: node tools/pulse-levels.js > /tmp/levels.json
const Fizz = { Kit: { def() {} } }; globalThis.Fizz = Fizz; require('../js/fizz-kit18.js'); const PD = Fizz.Kit18;
let seed = 1; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
// which pieces each mode uses, by difficulty (1 easy .. 6 hardest)
let curSpeed = 1; const SPACING = () => Math.round(PD.SPEEDS[curSpeed] * 0.484);
const MENU = {
  cube: d => [['spikes', ri(1, Math.min(3, 1 + Math.floor(d / 2)))], ['smalls', ri(1, 3)], ['step', ri(1, 2), d > 2 ? 1 : 0], ['stairs', ri(2, 3)], ['plat', ri(2, 3), d > 1 ? 1 : 0], ['padup', ri(3, 4)], ['orbpit', ri(4, 6 + d), pick(d > 2 ? ['oy', 'or', 'op'] : ['oy'])], ['orbchain', ri(2, Math.min(5, 2 + Math.floor(d / 2))), 'oy', SPACING()]].concat(d > 2 ? [['pinkhop', ri(2, 3)], ['flipcave', ri(8, 14)], ['blackdrop', 0], ['dashline', ri(5, 9)]] : []),
  rocket: d => [['pillars', ri(3, 5), Math.min(2, Math.floor((d - 1) / 2))], ['tunnel', ri(10, 18), Math.min(3, d - 1)]],
  ball: d => [['alt', ri(3, 6), Math.min(2, Math.floor(d / 2))], ['altblocks', ri(2, 4)]],
  saucer: d => [['walls', ri(3, 5), d]],
  wave: d => [['zig', ri(3, 6), Math.min(3, d)]],
  robot: d => [['gaps', ri(3, 5), ri(0, 3)], ['hiplats', ri(2, 4)]],
  spider: d => [['alt', ri(3, 6), Math.min(2, Math.floor(d / 2))], ['altblocks', ri(2, 4)]],
  swing: d => [['swingcols', ri(3, 5), Math.min(2, Math.floor(d / 2))]]
};
function make(cfg) {
  seed = cfg.seed; curSpeed = cfg.speed === undefined ? 1 : cfg.speed;
  const every = [0, 18, 15, 13, 11, 9, 8][cfg.diff];
  const segs = [['run', 8]];
  let state = null, x = 8; const path = []; const hist = [];
  const width = sg => PD.PAT[sg[0]](0, sg[1], sg[2]).w;
  const tryAdd = (sg, force) => {
    force = force || sg[0] === 'run' || sg[0] === 'portal' || sg[0] === 'speed' || sg[0] === 'mini';
    const test = segs.concat([sg, ['run', 6]]);
    const lvl = PD.build({ objs: PD.fromRecipe(test), mode: cfg.start || 'cube', speed: cfg.speed, end: x + 200 });
    const until = x + width(sg) - 1.2 - PD.SPEEDS[4] * every / 240;
    const res = PD.solve(lvl, { from: state || undefined, untilX: until, every, budget: 4e5 });
    if (!res.ok) return false;
    if (!force && !fair(lvl, state || PD.newRun(lvl), res.path, until, x)) return false;
    hist.push({ n: segs.length, x, state, p: path.length });
    segs.push(sg); x += width(sg); state = res.end; path.push(...res.path); return true;
  };
  // Is this piece fair? 1) every press / let-go still works a bit early and a bit late (you can recover after)
  // 2) using an orb you fly through never kills you for sure (no trap orbs)
  function fair(lvl, S0, path, until, x0) {
    const canFinish = r => { const j = PD.solveJob(lvl, { from: r, untilX: until, every }); const out = j.run(1.5e5); return !!(out && out.ok); };
    const states = []; { let r = PD.clone(S0), prev = !!r.hold; for (let k = 0; k < path.length; k++) { states.push(PD.clone(r)); const h = !!path[k]; for (let i = 0; i < every; i++) PD.step(r, lvl, { hold: h, press: h && !prev && i === 0 }); prev = h; r.hold = h; } states.push(r); }
    const run = (from, chunks) => { const r = PD.clone(states[from]); let prev = !!r.hold; for (const h of chunks) { for (let i = 0; i < every; i++) { PD.step(r, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); if (r.dead) return null; } prev = !!h; r.hold = !!h; } return r; };
    // timing windows: shift a press (keeping how long it's held) or a let-go, and see which shifts still work
    const tryPath = (p2, from, upto) => { const r = run(from, p2.slice(from, upto)); return !!r && canFinish(r); };
    const window = (k, isPress) => {
      let end = k; while (end < path.length && !!path[end] === !!path[k]) end++;
      const okAt = o => {
        const p2 = path.slice();
        if (isPress) { const L = end - k; for (let q = k; q < end; q++) p2[q] = path[k - 1] === undefined ? (S0.hold ? 1 : 0) : path[k - 1]; for (let q = k + o; q < k + o + L; q++) if (q >= 0 && q < p2.length) p2[q] = path[k]; }
        else { if (o < 0) for (let q = k + o; q < k; q++) { if (q < 0) return false; p2[q] = path[k]; } else for (let q = k; q < k + o; q++) if (q < p2.length) p2[q] = path[k - 1]; }
        const from = Math.max(0, k + Math.min(0, o) - 1), upto = Math.min(p2.length, Math.max(end, k + o + (end - k)) + 2);
        return tryPath(p2, from, upto);
      };
      let n = 1; for (let o = -1; o >= -3 && okAt(o); o--) n++; if (n < 2) for (let o = 1; o <= 2 && okAt(o); o++) n++;
      return n;
    };
    for (let k = 0; k < path.length; k++) {
      const before = k === 0 ? !!S0.hold : !!path[k - 1]; if (!!path[k] === before) continue;
      if (window(k, !before) < 2) return false;
    }
    const orbs = lvl.objs.filter(o => PD.KINDS[o.k].orb && o.x >= x0 - 1);
    for (const o of orbs) {
      let r = PD.clone(S0), prev = !!r.hold, hit = null;
      outer: for (let k = 0; k < path.length; k++) { const h = !!path[k]; for (let i = 0; i < every; i++) { const p = r.ps[0], s = PD.size(p), dx = o.cx - (p.x + s / 2), dy = o.cy - (p.y + s / 2), R = 0.55 + s / 2; if (dx * dx + dy * dy <= R * R && !p.used.has(o.id)) { hit = PD.clone(r); break outer; } PD.step(r, lvl, { hold: h, press: h && !prev && i === 0 }); } prev = h; r.hold = h; }
      if (!hit) continue;
      hit.hold = false; let dead = false;
      for (let i = 0; i < every; i++) { PD.step(hit, lvl, { hold: true, press: i === 0 }); if (hit.dead) { dead = true; break; } }
      hit.hold = true;
      if (dead || !canFinish(hit)) return false;
    }
    return true;
  }
  for (const sec of cfg.sections) {
    const [mode, len, extra] = sec;
    if (extra && extra.speed !== undefined) curSpeed = extra.speed;
    if (extra && extra.speed !== undefined) tryAdd(['speed', extra.speed]) || (tryAdd(['run', 3]), tryAdd(['speed', extra.speed])) || console.error('speed portal failed');
    if (extra && extra.mini !== undefined) (tryAdd(['mini', extra.mini]) || (tryAdd(['run', 3]), tryAdd(['mini', extra.mini])) || console.error('mini failed')) && tryAdd(['run', 4 + curSpeed]);
    if (mode !== (segs.mode || cfg.start || 'cube')) { { let ok = false; for (let t = 0; t < 25 && !ok; t++) { ok = tryAdd(['portal', mode]) || (tryAdd(['run', 2 + t % 3]) && tryAdd(['portal', mode])); if (!ok) { let k = ri(1, 3); while (k-- && hist.length > 2) { const h = hist.pop(); segs.length = h.n; x = h.x; state = h.state; path.length = h.p; } } } if (!ok) throw new Error(cfg.name + ': portal ' + mode); } segs.mode = mode; tryAdd(['run', 5 + curSpeed]); }
    const end = x + len * (+process.env.SCALE || 2);
    let fails = 0, backs = 0;
    while (x < end) {
      const sg = pick(MENU[mode](cfg.diff));
      if (tryAdd(sg)) { fails = 0; if (rnd() < 0.35) tryAdd(['run', ri(2, 4)]); }
      else if (++fails > 6) { if (!tryAdd(['run', 3])) { let k = ri(1, 3); while (k-- && hist.length > 2) { const h = hist.pop(); segs.length = h.n; x = h.x; state = h.state; path.length = h.p; } if (++backs > 400) throw new Error(cfg.name + ' too stuck in ' + mode + ' at ' + x); } fails = 0; }
    }
  }
  tryAdd(['run', 6]);
  // full check, then put the 3 coins on the bot's path (a little above it)
  const lvl = PD.build({ objs: PD.fromRecipe(segs), mode: cfg.start || 'cube', speed: cfg.speed });
  const tail = PD.solve(lvl, { from: state, every, budget: 2e6 }); if (!tail.ok) throw new Error(cfg.name + ': ending failed'); path.push(...tail.path);
  const full = { path, every };
  const r = PD.newRun(lvl); let prev = false; const trace = [];
  for (const h of full.path) { for (let i = 0; i < every; i++) PD.step(r, lvl, { hold: !!h, press: !!h && !prev && i === 0 }); prev = !!h; trace.push([r.ps[0].x, r.ps[0].y]); }
  if (!r.done) throw new Error(cfg.name + ': replay failed at ' + r.ps[0].x + ' ' + r.dead);
  const coins = [0.3, 0.55, 0.8].map(f => { const t = trace[Math.floor(trace.length * f)]; return ['C', Math.round(t[0] * 2) / 2, Math.round(t[1] * 2) / 2]; });
  const out = segs.concat(coins);
  const lvl2 = PD.build({ objs: PD.fromRecipe(out), mode: cfg.start || 'cube', speed: cfg.speed });
  const chk = PD.replay(lvl2, full);
  if (!chk.done || chk.coins.size < 3) console.error(cfg.name + ': coins on path', chk.coins.size, chk.done);
  console.error(cfg.name, 'len', lvl2.len, 'objects', lvl2.objs.length, 'seconds', (lvl2.len / PD.SPEEDS[cfg.speed || 1]).toFixed(0));
  return { name: cfg.name, diff: cfg.diff, song: cfg.song, bg: cfg.bg, ground: cfg.ground, speed: cfg.speed || 1, recipe: out };
}
const LEVELS = [
  { name: 'First Steps', diff: 1, seed: 11, song: 'happy', bg: '#2f6bff', ground: '#1d3fa8', sections: [['cube', 160], ['rocket', 70], ['cube', 90]] },
  { name: 'Bounce Town', diff: 1, seed: 23, song: 'menu', bg: '#ff4fa8', ground: '#a52a6d', sections: [['cube', 110], ['ball', 80], ['cube', 70], ['rocket', 70]] },
  { name: 'Sky Hopper', diff: 2, seed: 37, song: 'rpg', bg: '#18b8c9', ground: '#0d6f7a', sections: [['cube', 90], ['saucer', 80], ['cube', 70], ['rocket', 80], ['cube', 50]] },
  { name: 'Zig Zag', diff: 2, seed: 41, song: 'chase', bg: '#7d3cff', ground: '#4a1fa6', sections: [['cube', 80], ['wave', 70], ['cube', 70], ['ball', 70], ['wave', 60]] },
  { name: 'Metal Legs', diff: 3, seed: 53, song: 'battle', bg: '#ff7a1a', ground: '#a8480a', sections: [['cube', 80], ['robot', 90], ['rocket', 70], ['robot', 60], ['cube', 60]] },
  { name: 'Web Walker', diff: 3, seed: 67, song: 'spooky', bg: '#3b2fc9', ground: '#221a80', sections: [['cube', 80], ['spider', 90], ['saucer', 60], ['spider', 60], ['cube', 50]] },
  { name: 'Pendulum', diff: 3, seed: 71, song: 'mystery', bg: '#21a35b', ground: '#13663a', sections: [['cube', 70], ['swing', 90], ['cube', 60], ['wave', 60], ['swing', 60]] },
  { name: 'Turbo Lane', diff: 4, seed: 83, song: 'chase', bg: '#e23b3b', ground: '#8f1f1f', speed: 2, sections: [['cube', 120], ['rocket', 90], ['ball', 80], ['cube', 90]] },
  { name: 'Shrink Ray', diff: 4, seed: 98, song: 'office', bg: '#ff5fd2', ground: '#9e2c84', sections: [['cube', 70], ['cube', 70, { mini: 1 }], ['saucer', 70], ['wave', 70, { mini: 0 }], ['robot', 70]] },
  { name: 'All Eight', diff: 5, seed: 101, song: 'battle', bg: '#14141f', ground: '#2a2a44', sections: [['cube', 60], ['rocket', 50], ['ball', 50], ['saucer', 50], ['wave', 50], ['robot', 50], ['spider', 50], ['swing', 50], ['cube', 40]] },
  { name: 'Night Shift', diff: 5, seed: 113, song: 'horror', bg: '#1b1036', ground: '#3a2066', speed: 2, sections: [['cube', 90], ['wave', 80, { speed: 2 }], ['spider', 70], ['swing', 70, { speed: 3 }], ['cube', 70, { speed: 2 }]] },
  { name: 'Final Pulse', diff: 6, seed: 127, song: 'chase', bg: '#0f0f18', ground: '#33203f', speed: 2, sections: [['cube', 110], ['rocket', 80, { speed: 3 }], ['wave', 70, { mini: 1 }], ['ball', 70, { mini: 0 }], ['robot', 70, { speed: 2 }], ['spider', 70], ['swing', 70], ['saucer', 60], ['cube', 70, { speed: 3 }]] }
];
const only = process.argv[2];
const out = [];
for (const L of LEVELS) { if (only && L.name !== only) continue; const t = Date.now(); let lv = null; for (let k = 0; k < 6 && !lv; k++) { try { lv = make(Object.assign({}, L, { seed: L.seed + k * 1000 })); } catch (e) { console.error('  retry', L.name, e.message); } } if (!lv) throw new Error('gave up on ' + L.name); out.push(lv); console.error('  took', ((Date.now() - t) / 1000).toFixed(1) + 's'); }
console.log(JSON.stringify(out));
