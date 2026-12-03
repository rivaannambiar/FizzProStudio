/*!
 * Fizz Studio — UI editor
 * Design the on-screen UI by dragging: texts, buttons, pictures, bars and panels.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const UE = Fizz.UIEditor = {};
const ED = () => window.FizzStudio && window.FizzStudio.ed;
const KINDS = { text: 'UIText', button: 'UIButton', image: 'UIImage', bar: 'UIBar', panel: 'UIPanel' };
const kindOf = o => Fizz.Runtime.uiKind(o);
const compOf = o => (o.components || []).find(c => c.type === KINDS[kindOf(o)]);
const SIZES = { 'Wide screen (16:9)': [1280, 720], 'Laptop': [1440, 900], 'Phone (sideways)': [844, 390], 'Phone (upright)': [390, 844], 'Tablet': [1024, 768] };

function css() {
  if (document.getElementById('fz-uecss')) return;
  const st = document.createElement('style'); st.id = 'fz-uecss';
  st.textContent = `.ue{position:fixed;inset:0;z-index:900;background:#100a0f;display:grid;grid-template-columns:220px 1fr 290px;grid-template-rows:52px 1fr;color:#f6ead9;font:600 13.5px Nunito,sans-serif}
.ue-top{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:0 12px;border-bottom:1px solid #ffffff14;background:#170f16}
.ue-top h3{font:400 20px 'Lilita One',sans-serif;margin:0 10px 0 0}.ue-top .sp{flex:1}
.ue-left,.ue-right{overflow:auto;padding:10px;background:#150d14}.ue-left{border-right:1px solid #ffffff10}.ue-right{border-left:1px solid #ffffff10}
.ue-sec{font:800 11px Nunito,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.6;margin:12px 2px 6px}
.ue-add{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:#ffffff0a;border:1px solid #ffffff12;color:inherit;border-radius:10px;padding:8px 10px;margin:3px 0;cursor:pointer;font:700 13px Nunito,sans-serif}
.ue-add:hover{background:#ff4f5a33;border-color:#ff4f5a88}.ue-add small{display:block;opacity:.6;font-weight:600;font-size:11px}
.ue-layer{display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:8px;cursor:pointer;margin:1px 0}.ue-layer:hover{background:#ffffff0c}.ue-layer.on{background:#ff4f5a40}
.ue-layer .eye{margin-left:auto;opacity:.7;background:none;border:0;color:inherit;cursor:pointer;font-size:14px}
.ue-mid{position:relative;overflow:hidden;display:grid;place-items:center;background:radial-gradient(#2a1d28 1px,transparent 1px) 0 0/18px 18px}
.ue-stagewrap{position:relative;box-shadow:0 20px 60px #0009;border-radius:6px;overflow:hidden}
.ue-stage{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:linear-gradient(#7cc7ff,#cfe9ff 55%,#8fcf6b 55%,#6fae53)}
.ue-stage.dark{background:linear-gradient(#1b1430,#3a2448 55%,#2a2a2a 55%,#1a1a1a)}
.ue-stage .fz-ui{cursor:move;user-select:none;pointer-events:auto}
.ue-stage .fz-ui.ue-sel{outline:2px solid #ff4f5a;outline-offset:2px}
.ue-stage .fz-ui.ue-hid{opacity:.35}
.ue-h{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #ff4f5a;border-radius:3px;z-index:5;cursor:nwse-resize}
.ue-guide{position:absolute;background:#ff4f5a;z-index:4;pointer-events:none}
.ue-f{margin:7px 0}.ue-f label{display:block;font-size:11.5px;opacity:.7;margin-bottom:3px}
.ue-f input,.ue-f select,.ue-f textarea{width:100%;box-sizing:border-box;background:#0c070b;color:#fff;border:1px solid #ffffff22;border-radius:8px;padding:6px 8px;font:600 13px Nunito,sans-serif}
.ue-f textarea{height:60px;resize:vertical}.ue-row{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ue-grid{display:grid;grid-template-columns:repeat(3,26px);gap:3px}.ue-grid button{width:26px;height:20px;border-radius:5px;border:1px solid #ffffff33;background:#ffffff10;cursor:pointer}.ue-grid button.on{background:#ff4f5a;border-color:#ff4f5a}
.ue-btn{background:#ffffff12;color:#fff;border:1px solid #ffffff22;border-radius:99px;padding:6px 12px;font:800 12.5px Nunito,sans-serif;cursor:pointer}.ue-btn.pri{background:#ff4f5a;border-color:#ff4f5a}
.ue-tip{font-size:12px;opacity:.65;line-height:1.4;margin:6px 2px}`;
  document.head.appendChild(st);
}

UE.open = function () {
  const ed = ED(); if (!ed) return;
  if (window.FizzStudio.S.playing) return ed.toast('Stop the game first to edit the UI.');
  css(); if (Fizz.injectRuntimeCSS) Fizz.injectRuntimeCSS();
  const h = ed.h, pr = ed.project;
  let sel = null, size = SIZES['Wide screen (16:9)'], dark = false, scale = 1;
  const root = h('div', { class: 'ue' });
  const top = h('div', { class: 'ue-top' }), left = h('div', { class: 'ue-left' }), mid = h('div', { class: 'ue-mid' }), right = h('div', { class: 'ue-right' });
  root.append(top, left, mid, right);
  const wrap = h('div', { class: 'ue-stagewrap' }), stage = h('div', { class: 'ue-stage' }); wrap.append(stage); mid.append(wrap);
  const uiObjs = () => ed.scene().objects.filter(o => kindOf(o));
  const changed = (full) => { ed.markDirty && ed.markDirty(); if (full) renderLeft(); renderStage(); };

  // ---------- top bar
  const sizeSel = h('select', { class: 'ue-btn' }, Object.keys(SIZES).map(k => h('option', { value: k, text: k })));
  sizeSel.addEventListener('change', () => { size = SIZES[sizeSel.value]; fit(); renderStage(); });
  const bgBtn = h('button', { class: 'ue-btn', onclick: () => { dark = !dark; stage.classList.toggle('dark', dark); } }, '🌗 Background');
  top.append(h('h3', { text: '🖼 UI editor' }), h('span', { class: 'ue-tip', text: `Scene: ${ed.scene().name}. Drag things to move them, drag the white corner to resize.` }), h('span', { class: 'sp' }), sizeSel, bgBtn,
    h('button', { class: 'ue-btn pri', onclick: close }, '✓ Done'));

  // ---------- adding
  const ADD = [
    ['text', '🔤 Text', 'Words, a score or a timer', () => [{ type: 'UIText', text: 'Hello!', anchor: 'center', offsetX: 0, offsetY: 0, fontSize: 32, color: '#ffffff', font: 'bubbly', background: true }], 'Text'],
    ['button', '🔘 Button', 'Click it to do something', () => [{ type: 'UIButton', text: 'Play', anchor: 'center', offsetX: 0, offsetY: 60, fontSize: 26, color: '#ffffff', background: '#ff4f5a', action: 'none', actionValue: '' }], 'Button'],
    ['image', '🖼 Picture', 'A logo, icon or portrait', () => [Fizz.makeComponent('UIImage', { anchor: 'center' , offsetX: 0, offsetY: -80 })], 'Picture'],
    ['bar', '📊 Bar', 'Health, energy, progress', () => [Fizz.makeComponent('UIBar', {})], 'Health Bar'],
    ['panel', '⬛ Panel', 'A box for menus', () => [Fizz.makeComponent('UIPanel', {})], 'Panel']
  ];
  const READY = [
    ['⭐ Score counter', 'Shows the global variable score', () => { add([{ type: 'UIText', text: '⭐ {score}', anchor: 'top-left', offsetX: 24, offsetY: 20, fontSize: 30, color: '#ffd166', font: 'bubbly', background: true }], 'Score', true); needGlobal('score', 0); }],
    ['❤️ Health bar', 'Linked to the global variable health', () => { add([Fizz.makeComponent('UIBar', { variable: 'health', max: 100, label: '❤️ {value}', anchor: 'top-left', offsetX: 24, offsetY: 70 })], 'Health Bar', true); needGlobal('health', 100); }],
    ['⏱ Timer', 'Counts up from the start', () => { add([{ type: 'UIText', text: '⏱ {time}', anchor: 'top-right', offsetX: 24, offsetY: 20, fontSize: 28, color: '#ffffff', font: 'bubbly', background: true }], 'Timer', true); timerScript(); }],
    ['☰ Menu', 'A menu button and a pop-up menu', () => pauseMenu()],
    ['⏸ Pause button', "Opens Fizz's pause menu (resume, settings, restart)", () => add([{ type: 'UIButton', text: '⏸', anchor: 'top-right', offsetX: 20, offsetY: 20, fontSize: 22, color: '#ffffff', background: '#00000099', action: 'pause', actionValue: '' }], 'Pause Button', true)],
    ['🎬 Title screen', 'A big title with a Play button', () => titleScreen()]
  ];
  function add(comps, name, keepSel) {
    const o = Fizz.newObject(ed.uniqueName(name), comps); ed.scene().objects.push(o);
    sel = o.id; ed.commit(); changed(true); freeSpot(o); renderRight(); if (!keepSel) { /* */ } return o;
  }
  /** Slide a new piece down (or up) until it doesn't sit on top of something already there. */
  function freeSpot(o) {
    const c = compOf(o), k = kindOf(o); if (k === 'panel' || (c.anchor || '').match(/^(center|left|right)$/)) return;
    const hiddenChain = x => { for (let y = x; y; y = y.parent && ed.byId(y.parent)) if (y.active === false) return true; return false; };
    for (let i = 0; i < 12; i++) {
      const el = stage.querySelector(`[data-id="${o.id}"]`); if (!el) return; const A = rectOf(el);
      const hit = [...stage.querySelectorAll('.fz-ui')].some(x => { if (x === el) return false; const ob = ed.byId(x.dataset.id); if (!ob || hiddenChain(ob) || kindOf(ob) === 'panel') return false; const B = rectOf(x); return A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h; });
      if (!hit) return; c.offsetY = (+c.offsetY || 0) + Math.round(A.h + 8); renderStage();
    }
  }
  function needGlobal(n, v) {
    const code = (pr.scripts || []).map(s => s.code).join('\n'); if (new RegExp('global\\s+' + n + '\\b').test(code)) return;
    let s = (pr.scripts || []).find(x => x.name === 'UI Variables');
    if (!s) { s = { id: Fizz.Util.id('sc'), name: 'UI Variables', code: '# Variables your UI shows. Change them from any script.\n', lang: 'fizz' }; pr.scripts.push(s); const holder = Fizz.newObject('UI Variables', [{ type: 'Script', script: s.id, vars: {} }]); ed.scene().objects.push(holder); }
    s.code += `global ${n} = ${v}\n`; ed.toast(`Added "global ${n} = ${v}" in the UI Variables script. Change ${n} from your scripts and the UI updates by itself.`);
  }
  function timerScript() {
    needGlobal('time', 0);
    const s = pr.scripts.find(x => x.name === 'UI Variables'); if (s && !/every 1 seconds?\s*\n\s*time = time \+ 1/.test(s.code)) s.code += '\nevery 1 seconds\n    time = time + 1\nend\n';
  }
  function pauseMenu() {
    const panel = add([Fizz.makeComponent('UIPanel', { width: 380, height: 300 })], 'Menu', true); panel.active = false;
    const kid = (comps, n) => { const o = add(comps, n, true); o.parent = panel.id; return o; };
    kid([{ type: 'UIText', text: 'Menu', anchor: 'center', offsetX: 0, offsetY: -95, fontSize: 44, color: '#ffffff', font: 'bubbly', background: false }], 'Menu Title');
    kid([{ type: 'UIButton', text: '▶ Back to the game', anchor: 'center', offsetX: 0, offsetY: -10, fontSize: 22, color: '#ffffff', background: '#2bb673', action: 'hide', actionValue: panel.name, width: 250 }], 'Back Button');
    kid([{ type: 'UIButton', text: '↻ Restart', anchor: 'center', offsetX: 0, offsetY: 60, fontSize: 22, color: '#ffffff', background: '#ff4f5a', action: 'restart', actionValue: '', width: 250 }], 'Restart Button');
    add([{ type: 'UIButton', text: '☰ Menu', anchor: 'top-right', offsetX: 20, offsetY: 20, fontSize: 20, color: '#ffffff', background: '#00000099', action: 'toggle', actionValue: panel.name }], 'Menu Button', true);
    ed.toast('Made a menu! Everything inside the Menu panel shows and hides with it.'); ed.commit(); changed(true);
  }
  function titleScreen() {
    const panel = add([Fizz.makeComponent('UIPanel', { width: 4000, height: 4000, color: '#140c14', opacity: 0.75, round: 0 })], 'TitleBack', true);
    const t = add([{ type: 'UIText', text: pr.name || 'My Game', anchor: 'center', offsetX: 0, offsetY: -80, fontSize: 72, color: '#ffd166', font: 'bubbly', background: false }], 'TitleText', true);
    const b = add([{ type: 'UIButton', text: '▶ Play', anchor: 'center', offsetX: 0, offsetY: 40, fontSize: 30, color: '#ffffff', background: '#ff4f5a', action: 'message', actionValue: 'play pressed', width: 240 }], 'PlayButton', true);
    const s = { id: Fizz.Util.id('sc'), name: 'Title Screen', lang: 'fizz', code: '# The title screen (made by the UI editor). Play hides it.\nwhen message "play pressed"\n    TitleBack.hide\n    TitleText.hide\n    PlayButton.hide\nend\n' };
    pr.scripts.push(s); ed.scene().objects.push(Fizz.newObject('Title Screen Script', [{ type: 'Script', script: s.id, vars: {} }]));
    void panel; void t; void b; ed.commit(); changed(true);
  }

  // ---------- left: add + layers
  function renderLeft() {
    left.innerHTML = '';
    left.append(h('div', { class: 'ue-sec', text: 'Add' }));
    for (const [, label, desc, mk, name] of ADD) left.append(h('button', { class: 'ue-add', onclick: () => add(mk(), name) }, h('span', {}, label, h('small', { text: desc }))));
    left.append(h('div', { class: 'ue-sec', text: 'Ready-made' }));
    for (const [label, desc, fn] of READY) left.append(h('button', { class: 'ue-add', onclick: fn }, h('span', {}, label, h('small', { text: desc }))));
    left.append(h('div', { class: 'ue-sec', text: 'On screen (top = in front)' }));
    const list = uiObjs().slice().reverse();
    if (!list.length) left.append(h('div', { class: 'ue-tip', text: 'Nothing yet. Add something above!' }));
    for (const o of list) {
      const icon = { text: '🔤', button: '🔘', image: '🖼', bar: '📊', panel: '⬛' }[kindOf(o)];
      const eye = h('button', { class: 'eye', title: o.active === false ? 'Hidden at the start (click to show)' : 'Shown at the start (click to hide)', text: o.active === false ? '🙈' : '👁', onclick: e => { e.stopPropagation(); o.active = o.active === false; ed.commit(); changed(true); } });
      left.append(h('div', { class: 'ue-layer' + (sel === o.id ? ' on' : ''), onclick: () => { sel = o.id; renderLeft(); renderStage(); renderRight(); } }, h('span', { text: icon }), h('span', { text: o.name }), eye));
    }
  }

  // ---------- middle: the stage
  function fit() {
    const r = mid.getBoundingClientRect(); const W = size[0], H = size[1];
    scale = Math.min((r.width - 40) / W, (r.height - 40) / H, 1.2); if (!(scale > 0)) scale = 0.5;
    wrap.style.width = W * scale + 'px'; wrap.style.height = H * scale + 'px';
    stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = `scale(${scale})`;
  }
  function rectOf(el) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale }; }
  function anchorFor(c, R) {
    const W = size[0], H = size[1], cx = R.x + R.w / 2, cy = R.y + R.h / 2;
    const col = cx < W / 3 ? 'left' : cx > W * 2 / 3 ? 'right' : '', row = cy < H / 3 ? 'top' : cy > H * 2 / 3 ? 'bottom' : '';
    const a = row && col ? row + '-' + col : row || col || 'center';
    let ox, oy;
    if (col === 'left') ox = R.x; else if (col === 'right') ox = W - (R.x + R.w); else ox = cx - W / 2;
    if (row === 'top') oy = R.y; else if (row === 'bottom') oy = H - (R.y + R.h); else oy = cy - H / 2;
    c.anchor = a; c.offsetX = Math.round(ox); c.offsetY = Math.round(oy);
  }
  function renderStage() {
    stage.innerHTML = '';
    for (const o of uiObjs()) {
      let el; try { el = Fizz.Runtime.buildUIEl(o, { editor: true }); } catch (e) { continue; }
      el.dataset.id = o.id; { let y = o; while (y) { if (y.active === false) { el.classList.add('ue-hid'); break; } y = y.parent && ed.byId(y.parent); } } if (sel === o.id) el.classList.add('ue-sel');
      el.style.pointerEvents = 'auto';
      { const c = compOf(o); if ((c.anchor || '') === 'top-right' && (+c.offsetY || 0) < 56 && ((pr.game || {}).pause || {}).enabled !== false) el.style.top = ((+c.offsetY || 0) + 54) + 'px'; }
      el.addEventListener('pointerdown', e => startDrag(e, o, el));
      stage.append(el);
    }
    if (((pr.game || {}).pause || {}).enabled !== false) stage.append(h('div', { title: 'The pause button goes here (the game adds it). Things in the top-right corner sit just below it.', style: { position: 'absolute', right: '10px', top: '10px', width: '42px', height: '42px', borderRadius: '50%', background: 'rgba(0,0,0,.35)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '18px', pointerEvents: 'none', opacity: 0.7 } }, '⏸'));
    const o = sel && ed.byId(sel); const el = o && stage.querySelector(`[data-id="${o.id}"]`);
    if (el) { const R = rectOf(el); const hd = h('div', { class: 'ue-h', style: { left: R.x + R.w - 6 + 'px', top: R.y + R.h - 6 + 'px' } }); hd.addEventListener('pointerdown', e => startResize(e, o, el)); stage.append(hd); }
  }
  function guides(R) {
    stage.querySelectorAll('.ue-guide').forEach(g => g.remove());
    const W = size[0], H = size[1];
    if (Math.abs(R.x + R.w / 2 - W / 2) < 1) stage.append(h('div', { class: 'ue-guide', style: { left: W / 2 + 'px', top: 0, width: '1px', height: H + 'px' } }));
    if (Math.abs(R.y + R.h / 2 - H / 2) < 1) stage.append(h('div', { class: 'ue-guide', style: { top: H / 2 + 'px', left: 0, height: '1px', width: W + 'px' } }));
  }
  function startDrag(e, o, el) {
    e.preventDefault(); e.stopPropagation();
    if (sel !== o.id) { sel = o.id; renderLeft(); renderRight(); stage.querySelectorAll('.ue-sel').forEach(x => x.classList.remove('ue-sel')); el.classList.add('ue-sel'); stage.querySelectorAll('.ue-h').forEach(x => x.remove()); }
    const c = compOf(o), R0 = rectOf(el), sx = e.clientX, sy = e.clientY; let moved = false;
    const mv = ev => {
      const dx = (ev.clientX - sx) / scale, dy = (ev.clientY - sy) / scale; if (Math.abs(dx) + Math.abs(dy) > 2) moved = true; if (!moved) return;
      let R = { x: R0.x + dx, y: R0.y + dy, w: R0.w, h: R0.h };
      const W = size[0], H = size[1];
      if (Math.abs(R.x + R.w / 2 - W / 2) < 8) R.x = W / 2 - R.w / 2; if (Math.abs(R.y + R.h / 2 - H / 2) < 8) R.y = H / 2 - R.h / 2;
      R.x = Math.max(0, Math.min(W - R.w, R.x)); R.y = Math.max(0, Math.min(H - R.h, R.y));
      if (Math.abs(R.x) < 8) R.x = 0; if (Math.abs(R.y) < 8) R.y = 0; if (Math.abs(W - R.x - R.w) < 8) R.x = W - R.w; if (Math.abs(H - R.y - R.h) < 8) R.y = H - R.h;
      anchorFor(c, R); Fizz.Runtime.placeUI(el, c); if (kindOf(o) !== 'text' && kindOf(o) !== 'button') el.style.textAlign = ''; guides(R);
    };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); stage.querySelectorAll('.ue-guide').forEach(g => g.remove()); if (moved) { ed.commit(); changed(); renderRight(); } else renderStage(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }
  function startResize(e, o, el) {
    e.preventDefault(); e.stopPropagation();
    const c = compOf(o), k = kindOf(o), R0 = rectOf(el), sx = e.clientX, sy = e.clientY, fs0 = +c.fontSize || 24, w0 = +c.width || R0.w, h0 = +c.height || R0.h;
    const mv = ev => {
      const dx = (ev.clientX - sx) / scale, dy = (ev.clientY - sy) / scale;
      if (k === 'text') c.fontSize = Math.max(8, Math.round(fs0 * (R0.h + dy) / R0.h));
      else if (k === 'button') { c.fontSize = Math.max(8, Math.round(fs0 * (R0.h + dy) / R0.h)); if (+c.width) c.width = Math.max(30, Math.round(w0 + dx)); }
      else { c.width = Math.max(4, Math.round(w0 + dx)); c.height = Math.max(4, Math.round(h0 + dy)); if (ev.shiftKey && k === 'image') c.height = Math.round(c.width * h0 / w0); }
      const nel = Fizz.Runtime.buildUIEl(o, { editor: true }); el.replaceWith(nel); el = nel; el.classList.add('ue-sel'); el.dataset.id = o.id;
      const R = rectOf(el); anchorFor(c, { x: R0.x, y: R0.y, w: R.w, h: R.h }); Fizz.Runtime.placeUI(el, c);
    };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); ed.commit(); changed(); renderRight(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }
  stage.addEventListener('pointerdown', e => { if (e.target === stage) { sel = null; renderLeft(); renderStage(); renderRight(); } });

  // ---------- right: properties
  function field(label, input, tip) { return h('div', { class: 'ue-f' }, h('label', { text: label }), input, tip ? h('div', { class: 'ue-tip', text: tip }) : null); }
  function renderRight() {
    right.innerHTML = '';
    const o = sel && ed.byId(sel);
    if (!o) { right.append(h('div', { class: 'ue-sec', text: 'Tips' }), h('div', { class: 'ue-tip', html: 'Click a piece to change it.<br><br>Put <b>{score}</b> in a text to show a global variable. It updates by itself, no code needed.<br><br>Pieces that are 🙈 hidden at the start can be shown with a button (When clicked: Show) or with <code>Name.show</code> in a script.<br><br>Arrow keys nudge, Shift+arrows nudge more, Delete removes, Ctrl+D copies.' })); return; }
    const c = compOf(o), k = kindOf(o);
    const inp = (key, type, extra) => { const v0 = c[key] == null ? '' : c[key]; const i = h(type === 'textarea' ? 'textarea' : 'input', Object.assign({ value: type === 'color' ? (/^#[0-9a-f]{6}$/i.test(v0) ? v0 : /^#[0-9a-f]{8}$/i.test(v0) ? v0.slice(0, 7) : '#000000') : v0 }, type && type !== 'textarea' ? { type } : {}, extra || {})); i.addEventListener('input', () => { c[key] = type === 'number' || type === 'range' ? +i.value : i.value; changed(); }); i.addEventListener('change', () => ed.commit()); return i; };
    const pick = (key, opts) => { const s = h('select', {}, opts.map(([v, t]) => h('option', { value: v, text: t, selected: String(c[key] || '') === v ? true : null }))); s.addEventListener('change', () => { c[key] = s.value; ed.commit(); changed(); renderRight(); }); return s; };
    const name = h('input', { value: o.name }); name.addEventListener('change', () => { o.name = ed.uniqueName(name.value.trim() || o.name); ed.commit(); changed(true); });
    right.append(h('div', { class: 'ue-sec', text: { text: '🔤 Text', button: '🔘 Button', image: '🖼 Picture', bar: '📊 Bar', panel: '⬛ Panel' }[k] }), field('Name (use it in code)', name));
    if (k === 'text') right.append(field('Text', inp('text', 'textarea'), 'Tip: {score} shows the variable score.'));
    if (k === 'button') right.append(field('Text', inp('text')));
    if (k === 'text' || k === 'button') right.append(h('div', { class: 'ue-row' }, field('Size', inp('fontSize', 'number')), field('Text colour', inp('color', 'color'))), field('Font', pick('font', [['bubbly', 'Bubbly'], ['clean', 'Clean'], ['pixel', 'Pixel'], ['mono', 'Code']])));
    if (k === 'text') { const cb = h('input', { type: 'checkbox', checked: c.background ? true : null, style: { width: 'auto' } }); cb.addEventListener('change', () => { c.background = cb.checked; ed.commit(); changed(); }); right.append(field('Dark box behind', cb)); }
    if (k === 'button') {
      right.append(h('div', { class: 'ue-row' }, field('Button colour', inp('background', 'color')), field('Width (0 = auto)', inp('width', 'number'))));
      right.append(field('When clicked', pick('action', [['none', 'Nothing (use a script)'], ['scene', 'Go to a scene'], ['restart', 'Restart the level'], ['message', 'Send a message'], ['toggle', 'Show/hide a UI piece'], ['show', 'Show a UI piece'], ['hide', 'Hide a UI piece'], ['pause', 'Pause / unpause'], ['win', 'Win'], ['lose', 'Lose'], ['link', 'Open a web link']])));
      if (c.action === 'scene') right.append(field('Which scene', pick('actionValue', [['', 'Pick…']].concat(pr.scenes.map(s => [s.name, s.name])))));
      else if (['toggle', 'show', 'hide'].includes(c.action)) right.append(field('Which piece', pick('actionValue', [['', 'Pick…']].concat(uiObjs().filter(x => x !== o).map(x => [x.name, x.name])))));
      else if (['message', 'win', 'lose', 'link'].includes(c.action)) right.append(field({ message: 'Message', win: 'Win text', lose: 'Lose text', link: 'Web address (https://…)' }[c.action], inp('actionValue'), c.action === 'message' ? 'Scripts can react with: when message "…"' : null));
      else if (c.action === 'none' || !c.action) right.append(h('div', { class: 'ue-tip', text: 'Or write `when clicked` in a script on this button.' }));
    }
    if (k === 'image') {
      const list = (pr.assets || []).filter(a => a.type === 'texture'); const sprites = Fizz.Library ? Fizz.Library.sprites : [];
      const s = h('select', {}, h('option', { value: '', text: '(none)' }), list.length ? h('optgroup', { label: 'Your pictures' }, list.map(a => h('option', { value: a.id, text: a.name, selected: c.picture === a.id ? true : null }))) : null, h('optgroup', { label: 'Built-in' }, sprites.map(sp => h('option', { value: 'builtin:' + sp.id, text: sp.name, selected: c.picture === 'builtin:' + sp.id ? true : null }))), h('option', { value: '__up', text: 'Upload a picture…' }));
      s.addEventListener('change', async () => { if (s.value === '__up') { const f = await ed.pickFile('image/*'); if (f) { const a = await ed.importPicture(f); if (a) c.picture = a.id; } } else c.picture = s.value; ed.commit(); changed(); renderRight(); });
      right.append(field('Picture', s), h('div', { class: 'ue-row' }, field('Width', inp('width', 'number')), field('Height', inp('height', 'number'))), field('Fit', pick('fit', [['contain', 'Whole picture'], ['cover', 'Fill (crop)'], ['stretch', 'Stretch']])), h('div', { class: 'ue-row' }, field('Round corners', inp('round', 'number')), field('Opacity', inp('opacity', 'number', { step: 0.05, min: 0, max: 1 }))));
    }
    if (k === 'bar') right.append(field('Shows the variable', inp('variable'), 'A global variable, like health. Leave empty and set Name.value from a script instead.'), h('div', { class: 'ue-row' }, field('Full at', inp('max')), field('Label', inp('label'))), h('div', { class: 'ue-tip', text: 'In the label, {value} and {max} show the numbers.' }), h('div', { class: 'ue-row' }, field('Fill', inp('color', 'color')), field('When low', inp('lowColor', 'color'))), h('div', { class: 'ue-row' }, field('Width', inp('width', 'number')), field('Height', inp('height', 'number'))));
    if (k === 'panel') right.append(h('div', { class: 'ue-row' }, field('Colour', inp('color', 'color')), field('Opacity', inp('opacity', 'number', { step: 0.05, min: 0, max: 1 }))), h('div', { class: 'ue-row' }, field('Width', inp('width', 'number')), field('Height', inp('height', 'number'))), h('div', { class: 'ue-row' }, field('Round corners', inp('round', 'number')), field('Border', inp('border', 'color'))));
    // position
    const grid = h('div', { class: 'ue-grid' }, ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right'].map(a => h('button', { class: c.anchor === a ? 'on' : '', title: a, onclick: () => { c.anchor = a; c.offsetX = a.includes('left') || a.includes('right') ? 24 : 0; c.offsetY = a.startsWith('top') || a.startsWith('bottom') ? 24 : 0; ed.commit(); changed(); renderRight(); } })));
    right.append(h('div', { class: 'ue-sec', text: 'Position' }), field('Stick to', grid, 'It stays stuck to this side on any screen size.'), h('div', { class: 'ue-row' }, field('Offset X', inp('offsetX', 'number')), field('Offset Y', inp('offsetY', 'number'))));
    const panels = uiObjs().filter(x => kindOf(x) === 'panel' && x !== o);
    if (k !== 'panel' || o.parent) { const ps = h('select', {}, h('option', { value: '', text: '(not inside anything)' }), panels.map(x => h('option', { value: x.id, text: x.name, selected: o.parent === x.id ? true : null }))); ps.addEventListener('change', () => { o.parent = ps.value || null; ed.commit(); changed(true); }); right.append(field('Inside panel', ps, 'Things inside a panel show and hide with it.')); }
    const hid = h('input', { type: 'checkbox', checked: o.active === false ? true : null, style: { width: 'auto' } }); hid.addEventListener('change', () => { o.active = hid.checked ? false : true; ed.commit(); changed(true); });
    right.append(field('Hidden at the start', hid));
    const objs = ed.scene().objects;
    right.append(h('div', { class: 'ue-row', style: { marginTop: '10px' } },
      h('button', { class: 'ue-btn', onclick: () => { const i = objs.indexOf(o); objs.splice(i, 1); objs.push(o); ed.commit(); changed(true); } }, '⬆ To front'),
      h('button', { class: 'ue-btn', onclick: () => { const i = objs.indexOf(o); objs.splice(i, 1); objs.unshift(o); ed.commit(); changed(true); } }, '⬇ To back')),
      h('div', { class: 'ue-row', style: { marginTop: '6px' } },
        h('button', { class: 'ue-btn', onclick: dup }, '⧉ Copy'),
        h('button', { class: 'ue-btn', onclick: del }, '🗑 Delete')));
  }
  function dup() { const o = sel && ed.byId(sel); if (!o) return; const c = JSON.parse(JSON.stringify(o)); c.id = Fizz.Util.id('ob'); c.name = ed.uniqueName(o.name); const cc = compOf(c); cc.offsetY = (+cc.offsetY || 0) + 30; ed.scene().objects.push(c); sel = c.id; ed.commit(); changed(true); renderRight(); }
  function del() { const o = sel && ed.byId(sel); if (!o) return; const sc = ed.scene(); sc.objects = sc.objects.filter(x => x !== o); sel = null; ed.commit(); changed(true); renderRight(); }
  const onKey = e => {
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
    const o = sel && ed.byId(sel);
    if (e.key === 'Escape') { close(); return; }
    if (!o) return; const c = compOf(o), st = e.shiftKey ? 10 : 1;
    const ax = c.anchor || 'top-left', sxn = ax.includes('right') ? -1 : 1, syn = ax.startsWith('bottom') ? -1 : 1;
    if (e.key === 'ArrowLeft') c.offsetX = (+c.offsetX || 0) - st * sxn; else if (e.key === 'ArrowRight') c.offsetX = (+c.offsetX || 0) + st * sxn;
    else if (e.key === 'ArrowUp') c.offsetY = (+c.offsetY || 0) - st * syn; else if (e.key === 'ArrowDown') c.offsetY = (+c.offsetY || 0) + st * syn;
    else if (e.key === 'Delete' || e.key === 'Backspace') { del(); e.preventDefault(); return; }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { dup(); e.preventDefault(); return; }
    else return;
    e.preventDefault(); e.stopPropagation(); renderStage(); renderRight(); clearTimeout(onKey.t); onKey.t = setTimeout(() => ed.commit(), 400);
  };
  function close() { window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onResize); root.remove(); ed.commit(); ed.renderAll(); }
  const onResize = () => { fit(); renderStage(); };
  window.addEventListener('keydown', onKey, true); window.addEventListener('resize', onResize);
  document.body.append(root);
  fit(); renderLeft(); renderStage(); renderRight();
  UE.current = { root, stage, select: id => { sel = id; renderLeft(); renderStage(); renderRight(); }, close };
  return UE.current;
};

Fizz.ToolMenu = Fizz.ToolMenu || [];
Fizz.ToolMenu.push({ label: 'UI editor…', icon: 'image', desc: 'Design the on-screen UI by dragging: text, buttons, pictures, bars, menus', action: () => UE.open() });
})();
