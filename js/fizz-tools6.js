/*!
 * Fizz Studio — editor tools, part 6: tools for code
 * 🐞 debugger (breakpoints, step, see variables), 👁 live variable watch, 🔥 hot reload,
 * 🧩 snippets, ✨ tidy (formatter), 🔤 rename everywhere, 🧱 block coding view.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T6 = Fizz.Tools6 = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const curScript = () => { const ed = ED(); return ed && ed.Code && ed.Code.current ? ed.scriptById(ed.Code.current) : null; };
const show = (txt) => ED().toast(txt);

function css() {
  if (document.getElementById('fz-t6css')) return;
  const st = document.createElement('style'); st.id = 'fz-t6css';
  st.textContent = `.t6-bp{width:14px}.t6-dot{width:11px;height:11px;border-radius:50%;background:#ff4d6d;margin:3px 0 0 2px;box-shadow:0 0 0 2px #ff4d6d55}
.t6-cur{background:#ffd23f33!important;outline:1px solid #ffd23f88}
.t6-panel{position:fixed;right:14px;bottom:14px;width:330px;max-height:62vh;display:flex;flex-direction:column;background:#1d1424f2;border:2px solid #ffffff22;border-radius:14px;box-shadow:0 14px 40px #0009;z-index:900;font:700 13px Nunito,sans-serif;color:#fff}
.t6-panel .hd{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #ffffff14;cursor:move;font-weight:900}.t6-panel .hd .sp{flex:1}.t6-panel .bd{overflow:auto;padding:6px 8px}
.t6-panel .sec{font:900 11px Nunito,sans-serif;opacity:.6;letter-spacing:.07em;margin:8px 2px 3px;text-transform:uppercase}
.t6-v{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:center;padding:3px 6px;border-radius:7px}.t6-v:hover{background:#ffffff0c}.t6-v b{font:700 12.5px "JetBrains Mono",monospace;color:#9be7ff}.t6-v span{font:600 12.5px "JetBrains Mono",monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:text}.t6-v span.chg{color:#ffd23f}.t6-v button{background:none;border:0;color:#fff;opacity:.45;cursor:pointer;font-size:13px}
.t6-dbg .where{background:#ffd23f22;border-radius:9px;padding:7px 9px;margin:4px 0 6px;line-height:1.35}.t6-btns{display:flex;gap:5px;flex-wrap:wrap;padding:6px 8px;border-top:1px solid #ffffff14}
.t6-snip{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center;padding:7px 9px;border-radius:10px;background:#ffffff08;margin:5px 0;cursor:pointer}.t6-snip:hover{background:#ff6fb522}.t6-snip small{display:block;opacity:.6;font-weight:600}.t6-snip pre{grid-column:1/-1;margin:4px 0 0;font:500 11.5px "JetBrains Mono",monospace;opacity:.75;white-space:pre-wrap;max-height:90px;overflow:hidden}
/* 🧱 blocks */
.t6-blocks{position:absolute;inset:0;display:grid;grid-template-columns:200px 1fr;background:#17111c;z-index:5}
.t6-pal{overflow:auto;padding:8px;border-right:1px solid #ffffff14}.t6-pal .cat{font:900 11px Nunito,sans-serif;opacity:.65;letter-spacing:.07em;margin:10px 2px 4px;text-transform:uppercase}
.t6-ws{overflow:auto;padding:14px 18px 120px;position:relative}
.t6-b{position:relative;margin:3px 0;border-radius:9px;font:800 13px Nunito,sans-serif;color:#fff;box-shadow:0 2px 0 #0004;user-select:none}
.t6-b>.ln{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:6px 30px 6px 10px;min-height:22px;cursor:grab}
.t6-b input{background:#fff;color:#222;border:0;border-radius:99px;padding:2px 8px;font:700 12.5px "JetBrains Mono",monospace;min-width:24px;outline:none}
.t6-b input.raw{border-radius:6px;background:#ffffffe6;width:100%;min-width:200px;flex:1}
.t6-b .kids{margin:0 0 0 16px;padding:4px 0 4px 8px;min-height:16px;border-left:6px solid #0003;background:#0002;border-radius:0 0 0 8px}
.t6-b>.mid,.t6-b>.foot{padding:4px 10px;font-size:12px;opacity:.9}.t6-b>.foot{min-height:8px;border-radius:0 0 9px 9px}
.t6-b .del{position:absolute;right:6px;top:5px;opacity:0;background:none;border:0;color:#fff;cursor:pointer;font-size:14px}.t6-b:hover>.del{opacity:.7}
.t6-b.drag{opacity:.4}.t6-drop{height:4px;border-radius:2px;margin:0}.t6-drop.on{height:10px;background:#ffd23f;margin:2px 0}
.t6-b.c-event{background:#d69e00}.t6-b.c-control{background:#e07b1a}.t6-b.c-looks{background:#8b5cf6}.t6-b.c-motion{background:#3b82f6}.t6-b.c-sound{background:#d946a8}.t6-b.c-var{background:#ea580c}.t6-b.c-game{background:#16a34a}.t6-b.c-code{background:#4b5563}.t6-b.c-note{background:#fde68a;color:#5b4500}.t6-b.c-func{background:#db2777}
.t6-pal .t6-b>.ln{cursor:grab;padding-right:10px}.t6-blank{height:8px}
.t6-tip{font:600 12px Nunito,sans-serif;opacity:.6;margin:0 0 10px}
#code-wrap .code-bar{flex-wrap:wrap;row-gap:4px;height:auto;min-height:40px;padding-top:4px;padding-bottom:4px}#code-wrap .code-bar .status{min-width:60px;flex:1 1 90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#code-wrap .code-bar .spacer{flex:0 0 0}
#t6-watch,#t6-snip,#t6-tidy,#t6-ren{padding-left:7px;padding-right:7px;font-size:15px}`;
  document.head.appendChild(st);
}

/* ===================================================== 🐞 breakpoints + debugger */
const bpOf = () => { const P = FS().S.project; return (P.breakpoints = P.breakpoints || {}); };
function bpMap() { const m = new Map(); for (const [id, lines] of Object.entries(bpOf())) if (lines && lines.length) m.set(id, new Set(lines)); return m; }
function syncBpToRt() { const rt = FS().S.rt; if (!rt || !rt.vm) return; const m = bpMap(); if (m.size) { rt.vm.dbg = rt.vm.dbg || {}; rt.vm.dbg.bps = m; } else if (rt.vm.dbg && !rt.vm.dbg.paused) rt.vm.dbg = null; }
function drawBp(cm, s) {
  cm.clearGutter('t6-bp'); const lines = (bpOf()[s.id] || []);
  for (const ln of lines) if (ln - 1 < cm.lineCount()) { const d = document.createElement('div'); d.className = 't6-dot'; d.title = 'Breakpoint: the game pauses here. Click to remove.'; cm.setGutterMarker(ln - 1, 't6-bp', d); }
}
function toggleBp(line) {
  const s = curScript(); if (!s) return; const all = bpOf(), L = new Set(all[s.id] || []);
  L.has(line) ? L.delete(line) : L.add(line); all[s.id] = [...L].sort((a, b) => a - b); if (!all[s.id].length) delete all[s.id];
  drawBp(ED().Code.cm, s); syncBpToRt();
  if (L.has(line) && !localStorage.getItem('fizz.bpTip')) { localStorage.setItem('fizz.bpTip', '1'); show('🔴 Breakpoint! When the game reaches this line it pauses, so you can look at every variable.'); }
}
// keep breakpoints on the right lines while you type
function moveBpWithEdits(cm, s) { const out = []; for (let i = 0; i < cm.lineCount(); i++) { const info = cm.lineInfo(i); if (info && info.gutterMarkers && info.gutterMarkers['t6-bp']) out.push(i + 1); } if (out.length) bpOf()[s.id] = out; else delete bpOf()[s.id]; }

let dbgPanel = null, curLine = null;
const fmt = v => { try { if (v === null || v === undefined) return 'nothing'; if (typeof v === 'string') return '"' + v + '"'; if (typeof v === 'boolean') return v ? 'yes' : 'no'; if (typeof v === 'number') return String(Math.round(v * 1000) / 1000); if (v && v.data && v.name) return '[' + v.name + ']'; if (v instanceof Fizz.Lang.Vec) return '(' + [v.x, v.y, v.z].map(n => Math.round(n * 100) / 100).join(', ') + ')'; if (Array.isArray(v)) return '[' + v.slice(0, 8).map(fmt).join(', ') + (v.length > 8 ? ', …' : '') + ']'; return Fizz.Lang.toText ? Fizz.Lang.toText(v) : String(v); } catch (e) { return '?'; } };
const parseVal = (t, old) => { t = t.trim(); if (/^-?\d+(\.\d+)?$/.test(t)) return +t; if (/^(yes|true)$/i.test(t)) return true; if (/^(no|false)$/i.test(t)) return false; if (/^nothing$/i.test(t)) return null; const m = t.match(/^"(.*)"$/); if (m) return m[1]; return typeof old === 'number' ? (+t || 0) : t; };
function varRow(h, name, val, set, pin) {
  const sp = h('span', { text: fmt(val), title: 'Click to change it' });
  if (set) sp.onclick = () => { const nv = prompt('New value for ' + name + ' (a number, "text", yes or no):', fmt(val)); if (nv == null) return; try { set(parseVal(nv, val)); } catch (e) { alert(e.message); } };
  return h('div', { class: 't6-v' }, h('b', { text: name }), sp, pin ? h('button', { title: pin.on ? 'Unpin' : 'Pin to the top of the watch list', onclick: pin.fn }, pin.on ? '📌' : '📍') : h('span'));
}
Fizz.onDebugBreak = function (rt, info) { setTimeout(() => debugUI(rt, info), 0); };
function debugUI(rt, info) {
  css(); const fs = FS(), ed = ED(), h = ed.h;
  // open the script at the line
  fs.openScript(info.scriptId, info.line);
  setTimeout(() => { const cm = ed.Code.cm; if (curLine != null) cm.removeLineClass(curLine, 'background', 't6-cur'); curLine = info.line - 1; cm.addLineClass(curLine, 'background', 't6-cur'); }, 60);
  if (dbgPanel) dbgPanel.remove();
  const body = h('div', { class: 'bd' });
  const s = ed.scriptById(info.scriptId);
  body.appendChild(h('div', { class: 'where' }, '⏸ Paused on ', h('b', { text: (s ? s.name : 'script') + ', line ' + info.line }), h('br'), h('small', { text: 'Object: ' + (info.inst && info.inst.obj ? info.inst.obj.name : '?') })));
  // locals (inside this when/function), then this object's variables, then globals
  const locals = []; let sc = info.ctx && info.ctx.scope; while (sc) { if (sc.vars) for (const [k, v] of sc.vars) if (!locals.some(x => x[0] === k)) locals.push([k, v, sc]); sc = sc.parent; }
  if (locals.length) { body.appendChild(h('div', { class: 'sec', text: 'Here (in this block)' })); for (const [k, v, scp] of locals) body.appendChild(varRow(h, k, v, nv => { scp.vars.set(k, nv); debugUI(rt, info); })); }
  if (info.inst && info.inst.vars.size) { body.appendChild(h('div', { class: 'sec', text: 'This object\'s variables' })); for (const [k, v] of info.inst.vars) body.appendChild(varRow(h, k, v, nv => { info.inst.vars.set(k, nv); debugUI(rt, info); })); }
  const g = rt.vm.globals; if (g.size) { body.appendChild(h('div', { class: 'sec', text: 'Globals' })); for (const [k, v] of g) body.appendChild(varRow(h, k, v, nv => { g.set(k, nv); debugUI(rt, info); })); }
  const go = mode => {
    const d = rt.vm.dbg; if (!d) return;
    if (mode) d.step = { th: info.th, mode, depth: mode === 'out' ? info.depth - 1 : info.depth, line: info.line }; else d.step = null;
    d.paused = null; rt.dbgPaused = null; rt.paused = false;
    if (curLine != null) { ed.Code.cm.removeLineClass(curLine, 'background', 't6-cur'); curLine = null; }
    dbgPanel.remove(); dbgPanel = null; if (!mode) ed.setTab('game');
  };
  const stop = () => { FS().S.project.breakpoints = {}; const cs = curScript(); if (cs) drawBp(ed.Code.cm, cs); rt.vm.dbg && (rt.vm.dbg.bps = new Map()); go(null); show('Breakpoints cleared, game running'); };
  dbgPanel = h('div', { class: 't6-panel t6-dbg', style: { right: '14px', top: '70px', bottom: 'auto' } }, h('div', { class: 'hd' }, '🐞 Debugger', h('span', { class: 'sp' })), body,
    h('div', { class: 't6-btns' }, h('button', { class: 'btn small primary', title: 'Keep playing (F8)', onclick: () => go(null) }, '▶ Continue'), h('button', { class: 'btn small', title: 'Run this line, stop at the next one (F10)', onclick: () => go('over') }, '⤵ Next line'), h('button', { class: 'btn small', title: 'Go inside a function call (F11)', onclick: () => go('in') }, '↘ Step in'), h('button', { class: 'btn small ghost', title: 'Remove all breakpoints and keep playing', onclick: stop }, '✕ Stop debugging')));
  dragPanel(dbgPanel); document.body.appendChild(dbgPanel);
  dbgPanel._go = go;
}
document.addEventListener('keydown', e => { if (!dbgPanel || !dbgPanel._go) return; if (e.key === 'F8') { e.preventDefault(); dbgPanel._go(null); } else if (e.key === 'F10') { e.preventDefault(); dbgPanel._go('over'); } else if (e.key === 'F11') { e.preventDefault(); dbgPanel._go('in'); } }, true);
function dragPanel(p) { const hd = p.querySelector('.hd'); let sx, sy, ox, oy; hd.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; const r = p.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; const mv = ev => { p.style.left = (ox + ev.clientX - sx) + 'px'; p.style.top = (oy + ev.clientY - sy) + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }); }

/* ===================================================== 👁 live variable watch */
let watch = null;
T6.watch = function (on) {
  css(); const fs = FS(), ed = ED(), h = ed.h;
  if (on === undefined) on = !watch; if (!on) { if (watch) { watch.remove(); watch = null; } return; }
  if (watch) return;
  const body = h('div', { class: 'bd' });
  watch = h('div', { class: 't6-panel' }, h('div', { class: 'hd' }, '👁 Live variables', h('span', { class: 'sp' }), h('button', { class: 'btn small ghost', onclick: () => T6.watch(false) }, '✕')), body);
  dragPanel(watch); document.body.appendChild(watch);
  const prev = new Map();
  const draw = () => {
    if (!watch) return; setTimeout(draw, 250);
    const S = fs.S, rt = S.rt, P = S.project; P.watchPins = P.watchPins || [];
    body.innerHTML = '';
    if (!rt || !rt.vm) { body.appendChild(h('div', { class: 'empty-note', text: '▶ Play your game: every variable shows here and changes live. Click a value to change it while you play!' })); return; }
    const pin = name => ({ on: P.watchPins.includes(name), fn: () => { P.watchPins = P.watchPins.includes(name) ? P.watchPins.filter(x => x !== name) : P.watchPins.concat(name); } });
    const row = (name, val, set) => { const r = varRow(h, name.replace(/^.*?\./, (m) => m), val, set, pin(name)); const key = name, f = fmt(val); if (prev.has(key) && prev.get(key) !== f) r.children[1].classList.add('chg'); prev.set(key, f); return r; };
    const g = rt.vm.globals, objOf = id => rt.objects.find(o => o.data && o.data.id === id);
    // pinned first
    if (P.watchPins.length) { body.appendChild(h('div', { class: 'sec', text: '📌 Pinned' })); for (const nm of P.watchPins) { const [a, b] = nm.includes('.') ? nm.split('.') : [null, nm]; if (!a) { if (g.has(b)) body.appendChild(row(nm, g.get(b), v => g.set(b, v))); continue; } const o = rt.objects.find(x => x.name === a && !x.destroyed); const inst = o && (o.scripts || []).find(i => i.vars && i.vars.has(b)); if (inst) body.appendChild(row(nm, inst.vars.get(b), v => inst.vars.set(b, v))); } }
    body.appendChild(h('div', { class: 'sec', text: 'Globals' }));
    if (!g.size) body.appendChild(h('div', { style: { opacity: '.55', fontSize: '12px', padding: '2px 6px' } }, 'No globals'));
    for (const [k, v] of g) body.appendChild(row(k, v, nv => g.set(k, nv)));
    const o = S.sel && objOf(S.sel);
    if (o && (o.scripts || []).some(i => i.vars && i.vars.size)) { body.appendChild(h('div', { class: 'sec', text: 'Selected: ' + o.name })); for (const inst of o.scripts) if (inst.vars) for (const [k, v] of inst.vars) body.appendChild(row(o.name + '.' + k, v, nv => inst.vars.set(k, nv))); }
    else body.appendChild(h('div', { style: { opacity: '.55', fontSize: '12px', padding: '6px' } }, 'Select an object in the list to see its own variables too.'));
  };
  draw();
};

/* ===================================================== 🔥 hot reload */
let hotT = 0;
function onCodeChange() {
  const fs = FS(), S = fs.S, rt = S.rt, s = curScript(); if (!rt || !s || s.lang === 'js' || S.project.hotReload === false) return;
  clearTimeout(hotT); hotT = setTimeout(() => {
    const r = rt.hotReload(s.id, s.code);
    if (r && r.error) return; // the code has a mistake: keep the old one running until it's fixed
    if (r && r.count) { show('🔥 Hot reloaded "' + s.name + '" (' + r.count + ' object' + (r.count === 1 ? '' : 's') + '): the game kept running'); syncBpToRt(); }
  }, 700);
}

/* ===================================================== 🧩 snippets */
const SNIPPETS = [
  ['Collectible coin', 'Spins, and gives a point when you touch it', 'global coins = 0\n\nwhen start\n    forever\n        me.turn 0, 3, 0\n        wait 0\n    end\nend\n\nwhen touch "Player"\n    coins = coins + 1\n    playSound "coin"\n    destroy me\nend'],
  ['Door that needs a key', 'Opens only if you have the key', 'when interact\n    if has("Key")\n        playSound "unlock"\n        say "It opened!", 2\n        hide me\n    else\n        say "It\'s locked. I need a key.", 2\n    end\nend'],
  ['Enemy that chases you', 'Chases the player; touching it loses', 'when start\n    forever\n        chase Player\n        wait 0\n    end\nend\n\nwhen touch "Player"\n    lose "You got caught!"\nend'],
  ['Patrol back and forth', 'Walks between two spots forever', 'when start\n    forever\n        glideTo (me.x + 10, me.y, me.z), 3\n        glideTo (me.x - 10, me.y, me.z), 3\n    end\nend'],
  ['Countdown timer', 'Lose when the time runs out', 'global timeLeft = 60\n\nevery 1 seconds\n    timeLeft = timeLeft - 1\n    if timeLeft <= 0\n        lose "Out of time!"\n    end\nend'],
  ['Win zone', 'Touch it to win', 'when touch "Player"\n    win "You made it!"\nend'],
  ['Bobbing up and down', 'Floats like a pickup', 'when start\n    forever\n        glideTo (me.x, me.y + 0.5, me.z), 1\n        glideTo (me.x, me.y - 0.5, me.z), 1\n    end\nend'],
  ['Checkpoint message', 'Tells everyone when you reach it', 'when touch "Player"\n    broadcast "checkpoint"\n    say "Checkpoint!", 2\nend'],
  ['Listen for a message', 'Does something when a message is sent', 'when message "open gate"\n    playSound "creak"\n    hide me\nend'],
  ['Talk when you press E', 'A character that says a few lines', 'when interact\n    say "Hi there!", 2\n    say "Have you seen my cat?", 3\nend'],
  ['Spawn enemies every few seconds', 'Makes copies of an object', 'every 5 seconds\n    spawn "Enemy", (random(-10, 10), 1, random(-10, 10))\nend'],
  ['Health and damage', 'Lose when health hits zero', 'global health = 100\n\nwhen message "hurt"\n    health = health - 10\n    shake 0.3\n    if health <= 0\n        lose "You ran out of health"\n    end\nend'],
  ['Count to a goal', 'Win after collecting enough', 'global collected = 0\n\nwhen message "collected"\n    collected = collected + 1\n    if collected >= 5\n        win "You got them all!"\n    end\nend'],
  ['Random chance', 'Sometimes does something', 'every 3 seconds\n    if chance(30)\n        say "Boo!", 1\n    end\nend']
];
const userSnips = () => { try { return JSON.parse(localStorage.getItem('fizz.snippets') || '[]'); } catch (e) { return []; } };
T6.insert = function (text) {
  const ed = ED(), cm = ed.Code && ed.Code.cm; if (!cm || !curScript()) { show('Open a script first'); return; }
  const cur = cm.getCursor(), ind = (cm.getLine(cur.line).match(/^\s*/) || [''])[0];
  const lines = text.split('\n').map((l, i) => (i ? ind : '') + l).join('\n');
  cm.replaceSelection((cm.getLine(cur.line).trim() ? '\n' + ind : '') + lines + '\n'); cm.focus();
};
T6.snippets = function () {
  css(); const ed = ED(), h = ed.h; const list = h('div');
  const add = (name, desc, code, mine) => list.appendChild(h('div', { class: 't6-snip', onclick: () => { close(); T6.insert(code); } }, h('div', {}, name, h('small', { text: desc })), mine ? h('button', { class: 'btn small ghost', onclick: e => { e.stopPropagation(); localStorage.setItem('fizz.snippets', JSON.stringify(userSnips().filter(x => x.name !== name))); close(); T6.snippets(); } }, '✕') : h('span'), h('pre', { text: code })));
  const mine = userSnips(); if (mine.length) { list.appendChild(h('div', { class: 't4-sec', style: { font: '900 11px Nunito', opacity: '.6', margin: '6px 2px' } }, 'YOUR SNIPPETS')); for (const s of mine) add(s.name, 'Saved by you', s.code, true); }
  list.appendChild(h('div', { style: { font: '900 11px Nunito', opacity: '.6', margin: '10px 2px 4px' } }, 'READY-MADE'));
  for (const [n, d, c] of SNIPPETS) add(n, d, c);
  const saveSel = () => { const cm = ED().Code.cm; const sel = cm && cm.getSelection(); if (!sel || !sel.trim()) { show('Select some code first, then press this'); return; } const name = prompt('Name your snippet:', 'My snippet'); if (!name) return; const L = userSnips().filter(x => x.name !== name); L.unshift({ name, code: sel.replace(/^\s+|\s+$/g, '') }); localStorage.setItem('fizz.snippets', JSON.stringify(L)); show('🧩 Saved "' + name + '"'); close(); };
  const { close } = dlg('🧩 Snippets: ready-made code', h('div', {}, h('button', { class: 'btn small', onclick: saveSel }, '+ Save the code I selected as a snippet'), list));
};

/* ===================================================== ✨ tidy (formatter) */
const OPEN = /^(when|every|function|if|while|repeat|forever|for)\b/, MIDDLE = /^(else|elif)\b/;
function shapeOf(code) { try { const strip = x => JSON.stringify(x, (k, v) => (k === 'line' || k === 'col' ? undefined : v)); return strip(Fizz.Lang.parse(code)); } catch (e) { return null; } }
function isOneLiner(lines, i) {
  // "when x < 5 say 'hi'" style one-liners (and "if x then y" if Fizz ever allows it): the next real line isn't indented more and isn't "end"
  const t = lines[i].trim(); if (!/^when\b/.test(t)) return false;
  const ind = lines[i].match(/^\s*/)[0].length; for (let j = i + 1; j < lines.length; j++) { const u = lines[j]; if (!u.trim() || /^\s*#/.test(u)) continue; return !(u.match(/^\s*/)[0].length > ind || /^\s*end\b/.test(u)); }
  return true;
}
T6.tidyText = function (code) {
  const lines = String(code).replace(/\t/g, '    ').split('\n'); const out = []; let depth = 0, blanks = 0;
  lines.forEach((raw, i) => {
    const t = raw.trim();
    if (!t) { if (++blanks <= 1 && out.length) out.push(''); return; } blanks = 0;
    if (/^end\b/.test(t)) depth = Math.max(0, depth - 1);
    if (MIDDLE.test(t)) { out.push('    '.repeat(Math.max(0, depth - 1)) + t); return; }
    out.push('    '.repeat(depth) + t.replace(/\s+$/, ''));
    if (OPEN.test(t) && !isOneLiner(lines, i)) depth++;
  });
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n') + '\n';
};
T6.tidy = function () {
  const s = curScript(), cm = ED().Code.cm; if (!s || s.lang === 'js') { show('Open a Fizz script first'); return; }
  const before = cm.getValue(), after = T6.tidyText(before);
  if (after === before) { show('✨ Already tidy!'); return; }
  const a = shapeOf(before), b = shapeOf(after);
  if (a && b && a !== b) { show('Tidying would change what the code does, so I left it'); return; }
  const cur = cm.getCursor(); cm.setValue(after); cm.setCursor(cur); show('✨ Tidied up: indents fixed, extra spaces removed');
};

/* ===================================================== 🔤 rename everywhere */
function replaceOutsideStrings(line, from, to) {
  const re = new RegExp('\\b' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g'); let out = '', inStr = false, buf = '', n = 0;
  const ph = new RegExp('\\{' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}', 'g'); // "{score}" placeholders inside text
  const flush = () => { if (!buf) return; if (inStr) out += buf.replace(ph, () => { n++; return '{' + to + '}'; }); else { out += buf.replace(re, () => { n++; return to; }); } buf = ''; };
  for (let i = 0; i < line.length; i++) { const ch = line[i]; if (!inStr && ch === '#') { flush(); out += line.slice(i); return { text: out, n }; } if (ch === '"') { flush(); out += ch; inStr = !inStr; continue; } buf += ch; }
  flush(); return { text: out, n };
}
T6.renameEverywhere = function (word) {
  const fs = FS(), ed = ED(), P = fs.S.project, cm = ed.Code && ed.Code.cm;
  if (!word && cm) { const r = cm.findWordAt(cm.getCursor()); word = cm.getRange(r.anchor, r.head).trim(); }
  if (!word || !/^\w+$/.test(word)) word = prompt('What do you want to rename? (a variable, function or object name)', '') || ''; if (!word) return;
  const objs = []; for (const sc of P.scenes) for (const o of sc.objects) if (o.name === word || o.name.replace(/\s+/g, '') === word) objs.push(o);
  const to = prompt('Rename "' + word + '" everywhere to:', word); if (!to || to === word) return;
  if (!/^[A-Za-z_][\w ]*$/.test(to)) { show('Names can use letters, numbers and _ (and spaces for objects)'); return; }
  const toWord = to.replace(/\s+/g, '');
  let n = 0, files = 0;
  for (const s of P.scripts) {
    if (s.lang === 'js') continue; let changed = false;
    const lines = String(s.code || '').split('\n').map(l => { let r = replaceOutsideStrings(l, word, toWord); if (r.n) { changed = true; n += r.n; } let t = r.text; if (objs.length) { const q = '"' + objs[0].name + '"'; if (t.includes(q)) { t = t.split(q).join('"' + to + '"'); changed = true; n++; } } return t; });
    if (changed) { s.code = lines.join('\n'); files++; if (ed.Code) ed.Code.docs.delete(s.id); }
    // the script's settings in the Inspector (vars) too
  }
  for (const sc of P.scenes) for (const o of sc.objects) for (const c of o.components || []) { if (c.vars && Object.prototype.hasOwnProperty.call(c.vars, word)) { c.vars[toWord] = c.vars[word]; delete c.vars[word]; n++; } for (const k of Object.keys(c)) if (k !== 'type' && typeof c[k] === 'string') { if (objs.length && c[k] === objs[0].name) { c[k] = to; n++; } else if (c[k].includes('{' + word + '}')) { c[k] = c[k].split('{' + word + '}').join('{' + toWord + '}'); n++; } } }
  for (const o of objs) { o.name = to; n++; }
  if (ed.Code && ed.Code.current) ed.Code.show(ed.Code.current);
  ed.renderAll(); ed.commit();
  show(`🔤 Renamed "${word}" → "${to}": ${n} change${n === 1 ? '' : 's'}${files ? ' in ' + files + ' script' + (files === 1 ? '' : 's') : ''}${objs.length ? ' (and ' + objs.length + ' object' + (objs.length === 1 ? '' : 's') + ')' : ''}. Ctrl+Z to undo.`);
};

/* ===================================================== 🧱 block coding view */
// Each line of code becomes a block; known lines get nice fields, anything else stays as an editable code block.
const PAT = [
  ['event', /^when start$/, 'when the game starts', 'when start'],
  ['event', /^when touch "(.*)"$/, 'when I touch {s}', 'when touch "{0}"'],
  ['event', /^when interact$/, 'when the player presses E on me', 'when interact'],
  ['event', /^when (?:key|keydown) "(.*)"$/, 'when key {s} is pressed', 'when key "{0}"'],
  ['event', /^when message "(.*)"$/, 'when I get the message {s}', 'when message "{0}"'],
  ['event', /^when clicked$/, 'when clicked', 'when clicked'],
  ['event', /^when monkey "(.*)"$/, 'when the Test Monkey goal {s}', 'when monkey "{0}"'],
  ['event', /^when (.+)$/, 'when {e} becomes true', 'when {0}'],
  ['event', /^every (.+) seconds?$/, 'every {n} seconds', 'every {0} seconds'],
  ['event', /^every frame$/, 'every frame', 'every frame'],
  ['func', /^function (\w+)\((.*)\)$/, 'function {w} ( {e} )', 'function {0}({1})'],
  ['control', /^forever$/, 'forever', 'forever'],
  ['control', /^repeat until (.+)$/, 'repeat until {e}', 'repeat until {0}'],
  ['control', /^repeat (.+?)(?: times)?$/, 'repeat {n} times', 'repeat {0} times'],
  ['control', /^while (.+)$/, 'while {e}', 'while {0}'],
  ['control', /^for (\w+) in (.+)$/, 'for each {w} in {e}', 'for {0} in {1}'],
  ['control', /^if (.+)$/, 'if {e}', 'if {0}'],
  ['control', /^wait (.+)$/, 'wait {n} seconds', 'wait {0}'],
  ['control', /^return(?: (.+))?$/, 'stop here, give back {e}', 'return {0}'],
  ['looks', /^say "(.*)", (.+)$/, 'say {s} for {n} seconds', 'say "{0}", {1}'],
  ['looks', /^say "(.*)"$/, 'say {s}', 'say "{0}"'],
  ['looks', /^show$|^show me$/, 'show me', 'show'],
  ['looks', /^hide$|^hide me$/, 'hide me', 'hide'],
  ['sound', /^playSound "(.*)"$/, 'play sound {s}', 'playSound "{0}"'],
  ['sound', /^playMusic "(.*)"$/, 'play music {s}', 'playMusic "{0}"'],
  ['motion', /^glideTo (.+), (.+)$/, 'glide to {e} in {n} seconds', 'glideTo {0}, {1}'],
  ['motion', /^goTo (.+)$/, 'go to {e}', 'goTo {0}'],
  ['motion', /^chase (.+)$/, 'chase {e}', 'chase {0}'],
  ['motion', /^me\.turn (.+)$/, 'turn by {e}', 'me.turn {0}'],
  ['motion', /^jump$/, 'jump', 'jump'],
  ['game', /^win "(.*)"$/, 'WIN with message {s}', 'win "{0}"'],
  ['game', /^win$/, 'WIN', 'win'],
  ['game', /^lose "(.*)"$/, 'LOSE with message {s}', 'lose "{0}"'],
  ['game', /^lose$/, 'LOSE', 'lose'],
  ['game', /^broadcast "(.*)"$/, 'send message {s}', 'broadcast "{0}"'],
  ['game', /^give "(.*)"$/, 'give the player {s}', 'give "{0}"'],
  ['game', /^take "(.*)"$/, 'take {s} away', 'take "{0}"'],
  ['game', /^spawn "(.*)", (.+)$/, 'make a copy of {s} at {e}', 'spawn "{0}", {1}'],
  ['game', /^destroy (.+)$/, 'remove {e}', 'destroy {0}'],
  ['game', /^shake (.+)$/, 'shake the camera {n}', 'shake {0}'],
  ['var', /^global (\w+) = (.+)$/, 'make global {w} = {e}', 'global {0} = {1}'],
  ['var', /^(\w+) = \1 \+ (.+)$/, 'change {w} by {e}', '{0} = {0} + {1}'],
  ['var', /^([\w.]+) = (.+)$/, 'set {w} to {e}', '{0} = {1}']
];
const PALETTE = [
  ['Events', ['when start\nend', 'when touch "Player"\nend', 'when interact\nend', 'when key "space"\nend', 'when message "go"\nend', 'every 1 seconds\nend', 'when score > 10\nend']],
  ['Control', ['wait 1', 'if score > 10\nend', 'if has("Key")\nelse\nend', 'repeat 10 times\nend', 'forever\nend', 'repeat until score > 10\nend', 'while lives > 0\nend']],
  ['Looks & sound', ['say "Hello!", 2', 'say "Hi"', 'show', 'hide', 'playSound "coin"', 'playMusic "happy"']],
  ['Motion', ['goTo (0, 1, 0)', 'glideTo (0, 1, 5), 2', 'chase Player', 'me.turn 0, 90, 0', 'jump']],
  ['Game', ['win "You won!"', 'lose "Oh no!"', 'broadcast "go"', 'give "Key"', 'take "Key"', 'spawn "Coin", (0, 1, 0)', 'destroy me', 'shake 0.3']],
  ['Variables', ['global score = 0', 'score = score + 1', 'score = 0']],
  ['Other', ['# a note to yourself', 'function doStuff()\nend', 'print "debug"']]
];
function matchLine(t) {
  if (/^#/.test(t)) return { cat: 'note', label: null, raw: true, note: true };
  for (const [cat, re, label, tpl] of PAT) { const m = t.match(re); if (m && !(cat === 'event' && /^when \{0\}$/.test(tpl) && /^(touch|key|message|interact|start|clicked|monkey)\b/.test(t.slice(5)))) return { cat, label, tpl, vals: m.slice(1).map(x => x == null ? '' : x) }; }
  return { cat: 'code', raw: true };
}
// code → tree (line based, so nothing is ever lost)
function toTree(code) {
  const lines = String(code).replace(/\t/g, '    ').split('\n'); const root = { kids: [] }, stack = [{ node: root, list: root.kids }];
  lines.forEach((raw, i) => {
    const t = raw.trim(); const top = stack[stack.length - 1];
    if (!t) { top.list.push({ blank: true }); return; }
    if (/^end\b/.test(t) && stack.length > 1) { stack.pop(); return; }
    if (MIDDLE.test(t) && stack.length > 1) { const blk = stack[stack.length - 1].node; blk.parts = blk.parts || []; const part = { text: t, kids: [] }; blk.parts.push(part); stack[stack.length - 1].list = part.kids; return; }
    if (OPEN.test(t) && !isOneLiner(lines, i)) { const b = { text: t, kids: [], block: true }; top.list.push(b); stack.push({ node: b, list: b.kids }); return; }
    top.list.push({ text: t });
  });
  while (root.kids.length && root.kids[root.kids.length - 1].blank) root.kids.pop();
  return root;
}
function toCode(list, depth) { let out = ''; const ind = '    '.repeat(depth || 0); for (const n of list) { if (n.blank) { out += '\n'; continue; } out += ind + n.text + '\n'; if (n.block) { out += toCode(n.kids, (depth || 0) + 1); for (const p of n.parts || []) { out += ind + p.text + '\n' + toCode(p.kids, (depth || 0) + 1); } out += ind + 'end\n'; } } return out; }
let bview = null;
T6.blocks = function (on) {
  css(); const ed = ED(), host = document.getElementById('code-host');
  if (on === undefined) on = !bview; const btn = document.getElementById('t6-blk');
  const wrap = document.getElementById('code-wrap');
  if (!on) { if (bview) { bview.el.remove(); if (wrap && !bview.hadNoCheat) wrap.classList.remove('nocheat'); bview = null; } if (btn) { btn.classList.remove('primary'); btn.textContent = '🧱 Blocks'; } ed.Code.cm.refresh(); return; }
  const s = curScript(); if (!s) { show('Open a script first'); return; } if (s.lang === 'js') { show('Blocks work with Fizz scripts, not JavaScript'); return; }
  if (btn) btn.classList.add('primary');
  const h = ed.h; const el = h('div', { class: 't6-blocks' }); host.style.position = 'relative'; host.appendChild(el);
  bview = { el, id: s.id, tree: toTree(s.code), hadNoCheat: wrap && wrap.classList.contains('nocheat') };
  if (wrap) wrap.classList.add('nocheat'); if (btn) btn.textContent = '📝 Code';
  renderBlocks();
};
function commitBlocks() { const ed = ED(), s = ed.scriptById(bview.id); if (!s) return; const code = toCode(bview.tree.kids, 0); s.code = code; ed.Code.docs.delete(s.id); ed.Code.show(s.id); ed.commit(); }
function renderBlocks() {
  const ed = ED(), h = ed.h, el = bview.el; el.innerHTML = '';
  // palette
  const pal = h('div', { class: 't6-pal' }, h('div', { class: 't6-tip', text: 'Drag blocks into your script. Click 📝 Code anytime to see the same thing as text.' }));
  for (const [cat, items] of PALETTE) { pal.appendChild(h('div', { class: 'cat', text: cat })); for (const code of items) { const b = blockEl(toTree(code).kids[0], null, true); b.draggable = true; b.addEventListener('dragstart', e => { drag = { fresh: code }; e.dataTransfer.setData('text/plain', code); }); pal.appendChild(b); } }
  pal.addEventListener('dragover', e => { if (drag && !drag.fresh) e.preventDefault(); });
  pal.addEventListener('drop', e => { e.preventDefault(); if (drag && drag.node) { drag.list.splice(drag.list.indexOf(drag.node), 1); drag = null; commitBlocks(); renderBlocks(); } });
  const ws = h('div', { class: 't6-ws' }); listEl(ws, bview.tree.kids);
  el.append(pal, ws);
}
let drag = null;
function dropZone(list, index) {
  const h = ED().h; const z = h('div', { class: 't6-drop' });
  z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('on'); }); z.addEventListener('dragleave', () => z.classList.remove('on'));
  z.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); if (!drag) return;
    let nodes; if (drag.fresh) nodes = toTree(drag.fresh).kids; else { const from = drag.list.indexOf(drag.node); if (drag.list === list && (from === index || from === index - 1)) { drag = null; renderBlocks(); return; } drag.list.splice(from, 1); if (drag.list === list && from < index) index--; nodes = [drag.node]; }
    list.splice(index, 0, ...nodes); drag = null; commitBlocks(); renderBlocks(); });
  return z;
}
function listEl(parent, list) { parent.appendChild(dropZone(list, 0)); list.forEach((n, i) => { parent.appendChild(n.blank ? ED().h('div', { class: 't6-blank' }) : blockEl(n, list)); parent.appendChild(dropZone(list, i + 1)); }); }
function lineEl(n, onChange) {
  const h = ED().h, m = matchLine(n.text); const ln = h('div', { class: 'ln' });
  if (m.raw) { const inp = h('input', { class: 'raw', value: m.note ? n.text.replace(/^#\s?/, '') : n.text, title: m.note ? 'A note (comment)' : 'Code Fizz shows as text: you can type anything here' }); if (m.note) ln.appendChild(h('span', { text: '💬' })); inp.addEventListener('change', () => { n.text = m.note ? '# ' + inp.value : inp.value; onChange(); }); inp.addEventListener('keydown', e => e.stopPropagation()); ln.appendChild(inp); return { ln, cat: m.cat }; }
  let vi = 0; const vals = m.vals.slice(), inputs = [];
  for (const part of m.label.split(/(\{[sneEw]\})/)) {
    if (!part) continue;
    const f = part.match(/^\{(\w)\}$/);
    if (!f) { ln.appendChild(h('span', { text: part.trim() })); continue; }
    const idx = vi++; const inp = h('input', { value: vals[idx] || '', size: Math.max(2, String(vals[idx] || '').length + 1) }); inputs.push(inp);
    inp.addEventListener('input', () => { inp.size = Math.max(2, inp.value.length + 1); }); inp.addEventListener('keydown', e => e.stopPropagation());
    inp.addEventListener('change', () => { vals[idx] = inp.value; n.text = m.tpl.replace(/\{(\d)\}/g, (x, k) => vals[+k] != null ? vals[+k] : '').replace(/\s+$/, '').replace(/^return $/, 'return'); onChange(); });
    ln.appendChild(inp);
  }
  return { ln, cat: m.cat };
}
function blockEl(n, list, inPalette) {
  const h = ED().h; const onChange = () => { if (!inPalette) commitBlocks(); };
  const { ln, cat } = lineEl(n, onChange);
  const b = h('div', { class: 't6-b c-' + cat }, ln);
  if (n.block) {
    const kids = h('div', { class: 'kids' }); if (!inPalette) listEl(kids, n.kids); b.appendChild(kids);
    for (const p of n.parts || []) { const mid = lineEl(p, onChange); mid.ln.className = 'mid'; b.appendChild(mid.ln); const k2 = h('div', { class: 'kids' }); if (!inPalette) listEl(k2, p.kids); b.appendChild(k2); }
    b.appendChild(h('div', { class: 'foot' }));
  }
  if (!inPalette) {
    b.draggable = true;
    b.addEventListener('dragstart', e => { e.stopPropagation(); drag = { node: n, list }; e.dataTransfer.setData('text/plain', n.text); setTimeout(() => b.classList.add('drag'), 0); });
    b.addEventListener('dragend', () => b.classList.remove('drag'));
    b.appendChild(h('button', { class: 'del', title: 'Delete this block', onclick: () => { list.splice(list.indexOf(n), 1); commitBlocks(); renderBlocks(); } }, '🗑'));
  }
  return b;
}
T6._tree = { toTree, toCode };

/* ===================================================== a small dialog */
function dlg(title, content, buttons) {
  const h = ED().h; const back = h('div', { class: 'modal-back' }); const close = () => back.remove();
  const m = h('div', { class: 'modal', role: 'dialog', style: { maxWidth: '640px', width: 'min(640px,94vw)' } }, h('h3', { text: title }), content, h('div', { class: 'row-btns' }, (buttons || [{ label: 'Close' }]).map(b => h('button', { class: 'btn ' + (b.primary ? 'primary' : ''), text: b.label, onclick: () => { close(); if (b.action) b.action(); } }))));
  back.appendChild(m); back.addEventListener('pointerdown', e => { if (e.target === back) close(); }); m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); }); document.body.appendChild(back); return { close };
}

/* ===================================================== wire it into the code editor */
function setup() {
  const ed = ED(); if (!ed || !ed.Code || !ed.Code.cm) { setTimeout(setup, 300); return; }
  css(); const cm = ed.Code.cm, h = ed.h;
  cm.setOption('gutters', ['t6-bp'].concat(cm.getOption('gutters') || []));
  cm.on('gutterClick', (c, line, gutter) => { if (gutter === 't6-bp' || gutter === 'CodeMirror-linenumbers') toggleBp(line + 1); });
  cm.on('swapDoc', () => { const s = curScript(); if (s) drawBp(cm, s); if (bview && (!s || bview.id !== s.id)) T6.blocks(false); });
  cm.on('change', (c, ch) => { const s = curScript(); if (!s) return; if (ch.origin !== 'setValue' && (ch.text.length > 1 || ch.removed.length > 1)) moveBpWithEdits(cm, s); onCodeChange(); });
  cm.setOption('extraKeys', Object.assign({}, cm.getOption('extraKeys') || {}, { F2: () => T6.renameEverywhere(), 'Shift-Alt-F': () => T6.tidy(), 'Ctrl-Alt-L': () => T6.tidy(), F9: () => toggleBp(cm.getCursor().line + 1) }));
  const bar = document.querySelector('#code-wrap .code-bar .spacer'); if (bar) {
    const B = (id, label, title, fn) => { const b = h('button', { class: 'btn small ghost', id, title, onclick: fn }, label); bar.parentNode.insertBefore(b, bar.nextSibling); return b; };
    B('t6-watch', '👁', 'Live variables: see every variable change while you play', () => T6.watch());
    B('t6-snip', '🧩', 'Snippets: ready-made code to drop in', () => T6.snippets());
    B('t6-tidy', '✨', 'Tidy: fix all the indents (Shift+Alt+F)', () => T6.tidy());
    B('t6-ren', '🔤', 'Rename a variable, function or object everywhere (F2)', () => T6.renameEverywhere());
    B('t6-blk', '🧱 Blocks', 'Switch between blocks and text', () => T6.blocks());
  }
  const s = curScript(); if (s) drawBp(cm, s);
  // new games get the breakpoints and debugger
  setInterval(() => { const rt = FS().S.rt; if (rt && rt.vm && !rt._t6) { rt._t6 = true; syncBpToRt(); } }, 300);
  // more things in the command palette
  (Fizz.Tools5Extra = Fizz.Tools5Extra || []).push(() => {
    const out = [], c = (em, label, desc, run) => out.push({ em, label, desc, run, kind: 'Code' });
    c('👁', 'Live variable watch', 'See every variable while you play', () => T6.watch(true));
    c('🧩', 'Snippets', 'Ready-made code', () => T6.snippets());
    c('✨', 'Tidy this script', 'Fix indents', () => T6.tidy());
    c('🔤', 'Rename everywhere…', 'Variables, functions, objects', () => T6.renameEverywhere());
    c('🧱', 'Blocks / text view', 'Block coding', () => T6.blocks());
    c('🔴', 'Clear all breakpoints', '', () => { FS().S.project.breakpoints = {}; const s = curScript(); if (s) drawBp(ED().Code.cm, s); syncBpToRt(); show('Breakpoints cleared'); });
    c('🔥', (FS().S.project.hotReload === false ? 'Turn on' : 'Turn off') + ' hot reload', 'Code changes apply while the game is playing', () => { const P = FS().S.project; P.hotReload = P.hotReload === false; show('🔥 Hot reload ' + (P.hotReload === false ? 'off' : 'on')); });
    for (const [n, d, code] of SNIPPETS) c('🧩', 'Insert snippet: ' + n, d, () => T6.insert(code));
    return out;
  });
}
setup();
})();
