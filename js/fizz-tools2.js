/*!
 * Fizz Studio — studio tools, part 2
 * Character & Monster Maker, UI editor, 2D level painter, Chaos Monkeys,
 * the guided tutorial (with a ghost cursor), publishing a permanent link,
 * live co-op editing, and the Game settings card (fonts, menus, mobile, saves).
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T2 = Fizz.Tools = Fizz.Tools || {};
const U = Fizz.Util;
const ED = () => window.FizzStudio.ed;
const h = (...a) => ED().h(...a);
const icon = n => ED().icon(n);
const toast = (t, bad) => ED().toast(t, bad);
const commit = () => { const e = ED(); if (e.commit) e.commit(); };
function panel(title, ic, onClose) {
  const old = document.querySelector('.tool'); if (old && old._close) old._close();
  const el = h('div', { class: 'tool' }), body = h('div', { class: 'tool-body' }), acts = h('div', { class: 'tool-acts' });
  const close = () => { el.remove(); document.removeEventListener('keydown', esc, true); if (onClose) onClose(); };
  const esc = e => { if (e.key === 'Escape' && !(e.target.closest && e.target.closest('input,textarea,select'))) { e.stopPropagation(); close(); } };
  el._close = close;
  el.append(h('div', { class: 'tool-head' }, icon(ic), h('h2', { text: title }), acts, h('button', { class: 'btn', onclick: close }, icon('close'), 'Done')), body);
  document.body.appendChild(el); document.addEventListener('keydown', esc, true);
  return { el, body, acts, close };
}
function css() {
  if (document.getElementById('t2-css')) return;
  const s = document.createElement('style'); s.id = 't2-css';
  s.textContent = `
.mk{display:grid;grid-template-columns:330px 1fr 300px;gap:14px;height:100%;min-height:0}
.mk-opts{overflow:auto;padding-right:6px}.mk-opts details{background:var(--panel2,#2a2233);border-radius:12px;margin-bottom:8px;padding:8px 10px}.mk-opts summary{cursor:pointer;font-weight:800}
.mk-row{display:grid;grid-template-columns:110px 1fr;gap:8px;align-items:center;margin:6px 0;font-size:13px}.mk-row input[type=range]{width:100%}.mk-row select{width:100%}
.mk-sw{display:flex;gap:4px;flex-wrap:wrap}.mk-sw b{width:18px;height:18px;border-radius:50%;cursor:pointer;border:2px solid #0004}
.mk-stage{display:flex;flex-direction:column;align-items:center;gap:10px;min-height:0;overflow:auto}.mk-stage canvas{width:min(100%,460px);aspect-ratio:1;border-radius:18px;background:conic-gradient(#3a2e40 25%,#2a2030 0 50%,#3a2e40 0 75%,#2a2030 0) 0 0/24px 24px}
.mk-side{overflow:auto;display:flex;flex-direction:column;gap:10px}.mk-presets{display:flex;flex-wrap:wrap;gap:6px}.mk-presets button{font-size:12px}
.mk-side .sect{background:var(--panel2,#2a2233);border-radius:12px;padding:10px}.mk-side h4{margin:0 0 8px}
.ue{display:grid;grid-template-columns:220px 1fr 300px;gap:14px;height:100%;min-height:0}
.ue-stage{position:relative;aspect-ratio:16/9;width:100%;max-height:100%;background:linear-gradient(135deg,#3b6ea5,#7b2cbf);border-radius:12px;overflow:hidden;align-self:start;user-select:none}
.ue-el{position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;cursor:move;outline:1px dashed #fff6;overflow:hidden;padding:0 6px}
.ue-el.on{outline:2px solid #ffd166;z-index:5}.ue-el .rs{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;background:#ffd166;cursor:nwse-resize}
.ue-list{overflow:auto}.ue-list .it{padding:6px 8px;border-radius:8px;cursor:pointer;margin:2px 0}.ue-list .it.on{background:var(--panel2,#2a2233);font-weight:800}
.ue-props{overflow:auto}.ue-props .mk-row{grid-template-columns:90px 1fr}
.lp{display:grid;grid-template-columns:210px 1fr;gap:14px;height:100%;min-height:0}.lp-pal{overflow:auto;display:flex;flex-direction:column;gap:6px}
.lp-pal button{display:flex;gap:8px;align-items:center;justify-content:flex-start}.lp-pal button.on{outline:2px solid #ffd166}
.lp-grid{overflow:auto;background:#0d1b2a;border-radius:12px}.lp-grid canvas{display:block;image-rendering:pixelated;cursor:crosshair}
.tut-cur{position:fixed;z-index:9999;pointer-events:none;width:30px;height:30px;transition:left .7s cubic-bezier(.5,0,.2,1),top .7s cubic-bezier(.5,0,.2,1);filter:drop-shadow(0 4px 8px #0008)}
.tut-hole{position:fixed;z-index:9997;border-radius:12px;box-shadow:0 0 0 9999px rgba(10,6,14,.55);pointer-events:none;transition:all .45s ease;border:3px solid #ffd166}
.tut-tip{position:fixed;z-index:9998;width:min(360px,90vw);background:#211825;color:#fff;border:2px solid #ffd166;border-radius:16px;padding:14px 16px;box-shadow:0 14px 40px #000a;font:14.5px/1.45 Nunito,sans-serif;transition:left .45s,top .45s}
.tut-tip h3{margin:0 0 6px;font:22px 'Lilita One',sans-serif}.tut-tip .row{display:flex;gap:6px;justify-content:space-between;align-items:center;margin-top:10px}.tut-tip .n{opacity:.7;font-size:12px}
.tut-click{position:fixed;z-index:9999;width:16px;height:16px;border-radius:50%;border:3px solid #ffd166;pointer-events:none;animation:tutc .6s ease-out forwards}@keyframes tutc{from{transform:scale(.3);opacity:1}to{transform:scale(2.6);opacity:0}}
.coop-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:900;background:#211825;color:#fff;border:2px solid #7ed957;border-radius:99px;padding:6px 14px;font:700 13px Nunito,sans-serif;display:flex;gap:8px;align-items:center;box-shadow:0 8px 24px #0008}
.coop-bar i{width:10px;height:10px;border-radius:50%;display:inline-block}
@media (max-width:1000px){.mk,.ue{grid-template-columns:1fr}.lp{grid-template-columns:1fr}}
`;
  document.head.appendChild(s);
}
const row = (label, input) => h('div', { class: 'mk-row' }, h('span', { text: label }), input);
function input(type, value, onchange, extra) { const i = h('input', Object.assign({ class: 'in', type, value }, extra || {})); i.addEventListener(type === 'range' || type === 'color' ? 'input' : 'change', () => onchange(type === 'checkbox' ? i.checked : type === 'range' || type === 'number' ? +i.value : i.value)); if (type === 'checkbox') i.checked = !!value; return i; }
function select(options, value, onchange) { const s = h('select', { class: 'in' }, options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, text: t, selected: String(v) === String(value) ? true : null }); })); s.addEventListener('change', () => onchange(s.value)); return s; }
const download = (name, data) => ED().saveFile(name, data, name.endsWith('.png') ? 'image/png' : 'application/octet-stream');
const dataURLBytes = d => { const b = atob(d.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/* ======================================================= Character & Monster Maker */
const MY_KEY = 'fizz:mycharacters';
T2.maker = function (mode) {
  css();
  const MK = Fizz.Maker;
  const P = panel(mode === 'monster' ? 'Monster Maker' : 'Character Maker', 'sparkle');
  let p = mode === 'monster' ? MK.normalize(MK.presets.find(x => x[0] === 'Grinning monster')[1]) : MK.normalize(MK.presets[0][1]);
  let talk = null, keepKind = true;
  const cv = h('canvas', { width: 512, height: 512 });
  const draw = (o) => MK.draw(cv, p, Object.assign({ size: 512 }, o || {}));
  const opts = h('div', { class: 'mk-opts' });
  const build = () => {
    opts.innerHTML = '';
    for (const g of MK.groups) {
      const d = h('details', { open: g === 'Style' || (mode === 'monster' && g === 'Monster') || g === 'Body' ? true : null }, h('summary', { text: `${g} (${MK.options.filter(o => o.group === g).length})` }));
      for (const o of MK.options.filter(x => x.group === g)) {
        const set = v => { p[o.k] = v; draw(); };
        let inp;
        if (o.type === 'select') inp = select(o.choices, p[o.k], set);
        else if (o.type === 'range') { const val = h('b', { text: String(p[o.k]) }); const r = input('range', p[o.k], v => { val.textContent = String(+v.toFixed(2)); set(v); }, { min: o.choices[0], max: o.choices[1], step: o.choices[2] }); inp = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 38px', gap: '6px', alignItems: 'center' } }, r, val); }
        else if (o.type === 'toggle') inp = input('checkbox', p[o.k], set);
        else { const c = input('color', /^#[0-9a-f]{6}$/i.test(p[o.k]) ? p[o.k] : '#888888', set); inp = h('div', {}, c, o.choices ? h('div', { class: 'mk-sw' }, o.choices.map(cl => h('b', { style: { background: cl }, title: cl, onclick: () => { c.value = cl; set(cl); } }))) : null); }
        d.appendChild(row(o.label, inp));
      }
      opts.appendChild(d);
    }
    draw();
  };
  const role = select([['char', 'Just a character'], ['npc', 'Talks when you press E'], ['wander', 'Walks around'], ['monster', 'Chases the player'], ['player', 'Is the player']], 'char', () => {});
  const name = h('input', { class: 'in', value: mode === 'monster' ? 'Monster' : 'Character' });
  const talkBtn = h('button', { class: 'btn small', onclick: () => { if (talk) { clearInterval(talk); talk = null; draw(); talkBtn.textContent = '💬 Talk preview'; return; } let f = 0; talk = setInterval(() => { f++; draw({ mouthOpen: f % 2, blink: f % 17 === 0 }); }, 140); talkBtn.textContent = '⏹ Stop talking'; } }, '💬 Talk preview');
  const add2D = async () => {
    const data = MK.toDataURL(p, 512); const a = ED().addAsset(name.value + '.png', 'texture', 'png', data, Math.round(data.length * 0.75)); Fizz.Assets.setProject(ED().project);
    const comps = [{ type: 'MeshRenderer', shape: 'sprite', texture: a.id, color: '#ffffff', style: 'standard' }, { type: 'Collider' }];
    if (role.value === 'npc') comps.push(Fizz.makeComponent('Talker', { lines: `Hi! I'm ${name.value}.` }));
    if (role.value === 'monster') { comps.push(Fizz.makeComponent('AIBrain')); }
    if (role.value === 'wander') comps.push(Fizz.makeComponent('AIBrain', { start: 'Wander', states: [{ name: 'Wander', action: 'wander', target: '', speed: 1.4, anim: 'none', text: '', rules: [] }] }));
    const o = Fizz.newObject(name.value, comps, { position: [0, 1.2, 0], scale: [2.4, 2.4, 2.4] }); if (role.value === 'monster') o.tag = 'Enemy';
    ED().insertList([o]); ED().renderBottom(); toast('Added a 2D character that turns to face you.');
  };
  const add3D = () => { const list = MK.objects(p, { name: name.value, as: role.value === 'char' ? null : role.value }); ED().insertList(list); toast(`Added "${name.value}" in 3D with a Character Rig, so all 27 animations work.`); };
  const mine = () => { try { return JSON.parse(localStorage.getItem(MY_KEY) || '[]'); } catch (e) { return []; } };
  const mineBox = h('div', { class: 'mk-presets' });
  const renderMine = () => { mineBox.innerHTML = ''; const l = mine(); if (!l.length) mineBox.appendChild(h('span', { class: 'muted', text: 'Nothing saved yet.' })); l.forEach((c, i) => mineBox.appendChild(h('button', { class: 'btn small', text: c.name, title: 'Load (right-click to delete)', onclick: () => { p = MK.normalize(c.p); name.value = c.name; build(); }, oncontextmenu: e => { e.preventDefault(); const l2 = mine(); l2.splice(i, 1); localStorage.setItem(MY_KEY, JSON.stringify(l2)); renderMine(); } }))); };
  const side = h('div', { class: 'mk-side' },
    h('div', { class: 'sect' }, h('h4', { text: '⭐ Presets' }), h('div', { class: 'mk-presets' }, MK.presets.map(([n, v]) => h('button', { class: 'btn small', text: n, onclick: () => { p = MK.normalize(v); name.value = n; build(); } })))),
    h('div', { class: 'sect' }, h('h4', { text: '🎲 Random' }), h('label', { class: 'check' }, input('checkbox', keepKind, v => { keepKind = v; }), 'Keep the kind and art style'), h('button', { class: 'btn primary', style: { marginTop: '8px', width: '100%' }, onclick: () => { p = MK.random(null, keepKind ? { species: p.species, style: p.style } : null); build(); } }, '🎲 Surprise me')),
    h('div', { class: 'sect' }, h('h4', { text: '➕ Add to your game' }), row('Name', name), row('It…', role),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' } },
        h('button', { class: 'btn primary', onclick: add3D }, '🧊 Add in 3D (animated)'), h('button', { class: 'btn', onclick: add2D }, '🖼️ Add as 2D picture (turns to face you)'),
        h('button', { class: 'btn small ghost', onclick: () => download(name.value + '.png', dataURLBytes(MK.toDataURL(p, 1024))) }, '⬇ Save PNG'), h('button', { class: 'btn small ghost', onclick: () => download(name.value + ' talking sheet.png', dataURLBytes(MK.sheet(p, 512))) }, '⬇ Talking sprite sheet (3 frames)'))),
    h('div', { class: 'sect' }, h('h4', { text: '💾 My characters' }), mineBox, h('button', { class: 'btn small', style: { marginTop: '8px' }, onclick: () => { const l = mine(); l.unshift({ name: name.value, p }); localStorage.setItem(MY_KEY, JSON.stringify(l.slice(0, 60))); renderMine(); toast('Saved to My characters (on this computer).'); } }, '💾 Save this one')));
  P.body.appendChild(h('div', { class: 'mk' }, opts, h('div', { class: 'mk-stage' }, cv, h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } }, talkBtn, h('span', { class: 'muted', text: `${MK.options.length} options · 8 art styles · 9 kinds` }))), side));
  build(); renderMine();
  const close = P.close; P.el._close = () => { if (talk) clearInterval(talk); close(); };
  return P;
};

/* ======================================================= UI editor */
const UI_PRESETS = {
  'Main menu': [{ type: 'panel', x: 0, y: 0, w: 100, h: 100, bg: 'rgba(20,12,28,.65)' }, { type: 'text', name: 'Title', text: 'MY GAME', x: 10, y: 14, w: 80, h: 18, size: 64, font: 'Luckiest Guy', shadow: true }, { type: 'button', text: '▶ Play', x: 35, y: 45, w: 30, h: 11, size: 26, bg: '#ff4f5a', radius: 40, action: 'hide' }, { type: 'button', text: '⚙ Settings', x: 35, y: 60, w: 30, h: 9, size: 20, bg: '#2b2d42', radius: 40, action: 'pause' }],
  'Game HUD': [{ type: 'text', name: 'Score', text: 'Score: {score}', x: 2, y: 3, w: 26, h: 8, size: 24, align: 'left', shadow: true }, { type: 'bar', var: 'health', max: 100, x: 2, y: 12, w: 24, h: 3, color: '#7ed957', radius: 8 }, { type: 'text', text: '🪙 {money}', x: 80, y: 3, w: 18, h: 8, size: 24, align: 'right', shadow: true }],
  'Game over': [{ type: 'panel', x: 25, y: 22, w: 50, h: 56, bg: '#1c1420', radius: 24 }, { type: 'text', text: 'GAME OVER', x: 27, y: 28, w: 46, h: 14, size: 48, color: '#ff4f5a', font: 'Bangers' }, { type: 'button', text: 'Try again', x: 37, y: 52, w: 26, h: 10, size: 22, bg: '#ff4f5a', radius: 14, action: 'restart' }],
  'Dialogue box': [{ type: 'panel', x: 8, y: 70, w: 84, h: 24, bg: 'rgba(15,10,20,.85)', radius: 18, border: '#ffd166' }, { type: 'text', name: 'Speaker', text: 'Name', x: 11, y: 72, w: 30, h: 6, size: 20, align: 'left', color: '#ffd166' }, { type: 'text', name: 'Line', text: 'Hello there!', x: 11, y: 79, w: 78, h: 12, size: 20, align: 'left' }]
};
T2.uiEditor = function () {
  css();
  const pr = ED().project; pr.ui = pr.ui || { layouts: [] }; const lays = pr.ui.layouts;
  if (!lays.length) lays.push({ id: U.id('ui'), name: 'HUD', scene: 'all', hidden: false, elements: JSON.parse(JSON.stringify(UI_PRESETS['Game HUD'])) });
  let cur = lays[0], sel = null;
  const P = panel('UI editor', 'text');
  const list = h('div', { class: 'ue-list' }), stage = h('div', { class: 'ue-stage' }), props = h('div', { class: 'ue-props' });
  const renderList = () => {
    list.innerHTML = '';
    list.append(h('div', { style: { fontWeight: 900, margin: '4px 0 6px' }, text: 'Screens' }));
    for (const l of lays) list.appendChild(h('div', { class: 'it' + (l === cur ? ' on' : ''), text: (l.hidden ? '🙈 ' : '🖥 ') + l.name, onclick: () => { cur = l; sel = null; renderAll(); } }));
    list.append(h('button', { class: 'btn small', style: { marginTop: '8px' }, onclick: () => { const l = { id: U.id('ui'), name: 'Screen ' + (lays.length + 1), scene: 'all', hidden: false, elements: [] }; lays.push(l); cur = l; commit(); renderAll(); } }, '+ New screen'));
    list.append(h('div', { style: { fontWeight: 900, margin: '14px 0 6px' }, text: 'Start from' }));
    for (const k of Object.keys(UI_PRESETS)) list.appendChild(h('button', { class: 'btn small ghost', style: { display: 'block', margin: '4px 0' }, text: '✨ ' + k, onclick: () => { const l = { id: U.id('ui'), name: k, scene: 'all', hidden: k === 'Game over', elements: JSON.parse(JSON.stringify(UI_PRESETS[k])) }; lays.push(l); cur = l; commit(); renderAll(); } }));
    list.append(h('div', { style: { fontWeight: 900, margin: '14px 0 6px' }, text: 'Add to this screen' }));
    for (const [t, lab] of [['text', '🔤 Text'], ['button', '🔘 Button'], ['image', '🖼 Picture'], ['bar', '📊 Bar'], ['panel', '▭ Panel']]) list.appendChild(h('button', { class: 'btn small', style: { display: 'block', margin: '4px 0' }, text: lab, onclick: () => { const e = { type: t, name: t + (cur.elements.length + 1), text: t === 'button' ? 'Button' : t === 'text' ? 'Hello {score}' : '', x: 40, y: 40, w: t === 'bar' ? 22 : 20, h: t === 'bar' ? 3 : 10, size: 22, color: t === 'bar' ? '#7ed957' : '#ffffff', bg: t === 'button' ? '#ff4f5a' : t === 'panel' ? 'rgba(0,0,0,.5)' : '', radius: t === 'button' ? 14 : 6, action: 'message', value: 'clicked ' + t, var: 'health', max: 100 }; cur.elements.push(e); sel = e; commit(); renderAll(); } }));
  };
  const renderStage = () => {
    stage.innerHTML = '';
    cur.elements.forEach(e => {
      const d = h('div', { class: 'ue-el' + (e === sel ? ' on' : '') });
      const s = d.style; s.left = e.x + '%'; s.top = e.y + '%'; s.width = e.w + '%'; s.height = e.h + '%'; s.color = e.color || '#fff'; s.fontSize = (e.size || 18) * 0.6 + 'px'; s.borderRadius = (e.radius || 0) * 0.6 + 'px'; s.fontWeight = '800'; s.justifyContent = e.align === 'left' ? 'flex-start' : e.align === 'right' ? 'flex-end' : 'center';
      if (e.font) { Fizz.Kit3.loadFont(e.font); s.fontFamily = `'${e.font}'`; }
      if (e.type === 'bar') { s.background = e.bg || 'rgba(0,0,0,.45)'; d.appendChild(h('i', { style: { display: 'block', width: '65%', height: '100%', background: e.color, position: 'absolute', left: 0, top: 0 } })); }
      else if (e.bg) s.background = e.bg;
      if (e.border) s.border = '2px solid ' + e.border;
      if (e.type === 'image') { const a = (ED().project.assets || []).find(x => x.id === e.image); s.background = a ? `center/contain no-repeat url("${a.data}")` : 'rgba(255,255,255,.15)'; if (!a) d.textContent = '🖼'; }
      if (e.type === 'text' || e.type === 'button') d.appendChild(document.createTextNode(e.text || ''));
      if (e.shadow) s.textShadow = '0 2px 0 rgba(0,0,0,.5)';
      const rs = h('div', { class: 'rs' }); d.appendChild(rs);
      d.addEventListener('pointerdown', ev => {
        ev.preventDefault(); sel = e; const R = stage.getBoundingClientRect(), sx = ev.clientX, sy = ev.clientY, o = { x: e.x, y: e.y, w: e.w, h: e.h }, resize = ev.target === rs;
        const mv = m => { const dx = (m.clientX - sx) / R.width * 100, dy = (m.clientY - sy) / R.height * 100; if (resize) { e.w = Math.max(2, Math.round(o.w + dx)); e.h = Math.max(2, Math.round(o.h + dy)); } else { e.x = Math.round(Math.max(-10, Math.min(100, o.x + dx))); e.y = Math.round(Math.max(-10, Math.min(100, o.y + dy))); } s.left = e.x + '%'; s.top = e.y + '%'; s.width = e.w + '%'; s.height = e.h + '%'; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); commit(); renderProps(); renderStage(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        if (!d.classList.contains('on')) { stage.querySelectorAll('.on').forEach(x => x.classList.remove('on')); d.classList.add('on'); renderProps(); }
      });
      stage.appendChild(d);
    });
  };
  const renderProps = () => {
    props.innerHTML = '';
    const sc = ED().project.scenes || [];
    props.append(h('div', { style: { fontWeight: 900, marginBottom: '6px' }, text: 'Screen' }), row('Name', input('text', cur.name, v => { cur.name = v || cur.name; commit(); renderList(); })), row('Shows in', select([['all', 'Every scene'], ...sc.map(s => [s.id, s.name])], cur.scene || 'all', v => { cur.scene = v; commit(); })), row('Hidden at start', input('checkbox', cur.hidden, v => { cur.hidden = v; commit(); renderList(); })),
      h('div', { class: 'muted', style: { fontSize: '12px', margin: '4px 0 10px' }, text: `In code: showUI "${cur.name}" · hideUI "${cur.name}"` }),
      h('button', { class: 'btn small ghost', onclick: () => { if (!confirm('Delete this screen?')) return; lays.splice(lays.indexOf(cur), 1); cur = lays[0] || { name: 'HUD', elements: [] }; if (!lays.length) lays.push(cur); commit(); renderAll(); } }, '🗑 Delete screen'));
    if (!sel) { props.append(h('p', { class: 'muted', text: 'Click something on the screen to change it. Drag to move, drag the yellow corner to resize. Write {score} or any variable name in curly brackets to show its value live.' })); return; }
    const e = sel, set = (k, rer) => v => { e[k] = v; commit(); renderStage(); if (rer) renderProps(); };
    props.append(h('div', { style: { fontWeight: 900, margin: '14px 0 6px' }, text: 'Selected ' + e.type }), row('Name', input('text', e.name || '', set('name'))));
    if (e.type === 'text' || e.type === 'button') props.append(row('Text', input('text', e.text || '', set('text'))), row('Font', select(['', ...Fizz.Kit3.FONTS].map(f => [f, f || '(game font)']), e.font || '', set('font'))), row('Size', input('number', e.size || 18, set('size'))), row('Align', select(['center', 'left', 'right'], e.align || 'center', set('align'))), row('Shadow', input('checkbox', e.shadow, set('shadow'))));
    props.append(row(e.type === 'bar' ? 'Fill color' : 'Color', input('color', /^#/.test(e.color || '') ? e.color : '#ffffff', set('color'))));
    if (e.type !== 'image') props.append(row('Background', h('div', { style: { display: 'flex', gap: '6px' } }, input('color', /^#[0-9a-f]{6}$/i.test(e.bg || '') ? e.bg : '#000000', set('bg')), h('button', { class: 'btn small ghost', text: 'None', onclick: () => { e.bg = ''; commit(); renderStage(); } }))));
    props.append(row('Corners', input('number', e.radius || 0, set('radius'))), row('Border', h('div', { style: { display: 'flex', gap: '6px' } }, input('color', e.border || '#ffffff', set('border')), h('button', { class: 'btn small ghost', text: 'None', onclick: () => { e.border = ''; commit(); renderStage(); } }))));
    if (e.type === 'image') props.append(row('Picture', select([['', '(pick one)'], ...(ED().project.assets || []).filter(a => a.type === 'texture').map(a => [a.id, a.name])], e.image || '', set('image'))));
    if (e.type === 'bar') props.append(row('Variable', input('text', e.var || '', set('var'))), row('Max', input('number', e.max || 100, set('max'))));
    if (e.type === 'button') props.append(row('When clicked', select([['message', 'Send a message'], ['scene', 'Go to a scene'], ['hide', 'Hide this screen'], ['pause', 'Open the pause menu'], ['restart', 'Restart'], ['fullscreen', 'Full screen'], ['url', 'Open a website']], e.action || 'message', set('action', true))), row(e.action === 'scene' ? 'Scene name' : e.action === 'url' ? 'Website' : 'Message', input('text', e.value || '', set('value'))), h('div', { class: 'muted', style: { fontSize: '12px' }, text: e.action === 'message' ? `In code: when message "${e.value || ''}"` : '' }));
    props.append(row('Position', h('span', { text: `${e.x}%, ${e.y}% · ${e.w}×${e.h}` })), h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, h('button', { class: 'btn small', onclick: () => { const c = JSON.parse(JSON.stringify(e)); c.x += 3; c.y += 3; cur.elements.push(c); sel = c; commit(); renderAll(); } }, '⧉ Copy'), h('button', { class: 'btn small ghost', onclick: () => { cur.elements.splice(cur.elements.indexOf(e), 1); sel = null; commit(); renderAll(); } }, '🗑 Delete')));
  };
  const renderAll = () => { renderList(); renderStage(); renderProps(); };
  P.body.appendChild(h('div', { class: 'ue' }, list, h('div', {}, stage, h('p', { class: 'muted', style: { fontSize: '12.5px' }, text: 'This is your game screen. Everything is placed in % of the screen, so it fits phones and big screens.' })), props));
  renderAll();
};

/* ======================================================= 2D level painter */
const TILES = [
  ['#', '🟩 Ground', '#7ed957'], ['B', '🧱 Brick', '#d1495b'], ['S', '⬜ Stone', '#9aa5b1'], ['W', '🪵 Thin platform', '#c68642'], ['I', '🧊 Ice', '#bfefff'],
  ['o', '🪙 Coin', '#ffd166'], ['^', '🔺 Spikes', '#e63946'], ['L', '🔥 Lava', '#ff8c42'], ['J', '🟣 Jump pad', '#b38cff'], ['E', '👾 Enemy', '#ff4f5a'],
  ['M', '↔️ Moving platform', '#5cc8ff'], ['F', '🏁 Goal flag', '#ffffff'], ['P', '🙂 Player start', '#ffe066'], ['.', '🧽 Eraser', '#0d1b2a']
];
T2.levelPainter = function () {
  css();
  const ed = ED(), sc = ed.scene(); const W = 120, H = 22, C = 26;
  sc.level = sc.level || { w: W, h: H, rows: Array.from({ length: H }, (_, y) => y >= H - 2 ? '#'.repeat(W) : '.'.repeat(W)) };
  const lv = sc.level; let rows = lv.rows.map(r => r.split('')); let brush = '#';
  const P = panel('Level painter (2D)', 'grid');
  const cv = h('canvas', { width: lv.w * C, height: lv.h * C });
  const g = cv.getContext('2d');
  const colorOf = ch => (TILES.find(t => t[0] === ch) || [0, 0, '#0d1b2a'])[2];
  const draw = () => { g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x <= lv.w; x++) { g.beginPath(); g.moveTo(x * C, 0); g.lineTo(x * C, cv.height); g.stroke(); } for (let y = 0; y <= lv.h; y++) { g.beginPath(); g.moveTo(0, y * C); g.lineTo(cv.width, y * C); g.stroke(); }
    rows.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; g.fillStyle = colorOf(ch); if (ch === 'o') { g.beginPath(); g.arc(x * C + C / 2, y * C + C / 2, C * 0.3, 0, 7); g.fill(); } else if (ch === '^') { g.beginPath(); g.moveTo(x * C + 2, y * C + C); g.lineTo(x * C + C / 2, y * C + 4); g.lineTo(x * C + C - 2, y * C + C); g.fill(); } else if (ch === 'W' || ch === 'M') g.fillRect(x * C, y * C, C, C * 0.35); else g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2); const lab = { E: '👾', F: '🏁', P: '🙂', J: '⏫' }[ch]; if (lab) { g.font = `${C * 0.7}px sans-serif`; g.textAlign = 'center'; g.fillText(lab, x * C + C / 2, y * C + C * 0.78); } })); };
  let down = false;
  const paint = e => { const r = cv.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * lv.w), y = Math.floor((e.clientY - r.top) / r.height * lv.h); if (x < 0 || y < 0 || x >= lv.w || y >= lv.h) return; if (brush === 'P') rows.forEach(rr => rr.forEach((c, i) => { if (c === 'P') rr[i] = '.'; })); rows[y][x] = e.buttons === 2 ? '.' : brush; draw(); };
  cv.addEventListener('pointerdown', e => { down = true; paint(e); cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (down) paint(e); }); cv.addEventListener('pointerup', () => { down = false; lv.rows = rows.map(r => r.join('')); commit(); }); cv.addEventListener('contextmenu', e => e.preventDefault());
  const pal = h('div', { class: 'lp-pal' }, h('b', { text: 'Pick a tile, then paint. Right-click erases.' }));
  const btns = TILES.map(([ch, label]) => { const b = h('button', { class: 'btn small' + (ch === brush ? ' on' : ''), text: label, onclick: () => { brush = ch; btns.forEach(x => x.classList.remove('on')); b.classList.add('on'); } }); return b; });
  pal.append(...btns, h('hr'), h('button', { class: 'btn small ghost', text: '🧹 Clear all', onclick: () => { rows = rows.map((r, y) => r.map(() => y >= lv.h - 2 ? '#' : '.')); draw(); } }), h('button', { class: 'btn small ghost', text: '🎲 Random level', onclick: () => { rows = randomLevel(lv.w, lv.h); draw(); } }));
  P.acts.append(h('button', { class: 'btn primary', onclick: () => { lv.rows = rows.map(r => r.join('')); buildLevel(sc, lv); P.close(); } }, '🏗 Build it into the scene'));
  P.body.appendChild(h('div', { class: 'lp' }, pal, h('div', { class: 'lp-grid' }, cv)));
  if (!rows.some(r => r.includes('P'))) { rows[lv.h - 3][2] = 'P'; } draw();
};
function randomLevel(w, hgt) {
  const rows = Array.from({ length: hgt }, () => Array(w).fill('.'));
  let ground = hgt - 3;
  for (let x = 0; x < w; x++) {
    if (x > 6 && x < w - 6 && Math.random() < 0.08) { x += 2; continue; }
    if (Math.random() < 0.1) ground = Math.max(hgt - 7, Math.min(hgt - 2, ground + (Math.random() < 0.5 ? -1 : 1)));
    for (let y = ground; y < hgt; y++) rows[y][x] = '#';
    if (Math.random() < 0.12) rows[ground - 1 - Math.floor(Math.random() * 3)][x] = 'o';
    if (x > 10 && Math.random() < 0.04) rows[ground - 1][x] = '^';
    if (x > 12 && Math.random() < 0.035) rows[ground - 1][x] = 'E';
    if (Math.random() < 0.05) { const py = ground - 4 - Math.floor(Math.random() * 3); for (let k = 0; k < 4 && x + k < w; k++) rows[py][x + k] = 'W'; }
  }
  rows[hgt - 4][2] = 'P'; rows[hgt - 4][w - 3] = 'F'; for (let y = hgt - 3; y < hgt; y++) { rows[y][1] = rows[y][2] = rows[y][3] = '#'; rows[y][w - 2] = rows[y][w - 3] = rows[y][w - 4] = '#'; }
  return rows;
}
function buildLevel(sc, lv) { const ed = ED(); const o2 = {}; const n = buildLevelData(ed.project, sc, lv, o2); if (o2.hid && o2.hid.length) setTimeout(() => toast('Switched off the 3D ' + o2.hid.join(' and ') + ' so they don\'t cover your 2D level (tick them in the Hierarchy to bring them back).'), 2600); try { Fizz.Assets.setProject(ed.project); } catch (e) { /* */ } ed.rebuildScene && ed.rebuildScene(); ed.renderAll && ed.renderAll(); commit(); toast(`Built your level: ${n} blocks. Press Play!`); }
T2.buildLevelData = buildLevelData;
function buildLevelData(pr, sc, lv, opts) {
  opts = opts || {}; pr.scripts = pr.scripts || []; pr.assets = pr.assets || [];
  sc.settings = sc.settings || {}; const was2D = !!sc.settings.twoD; sc.settings.twoD = true;
  sc.objects = sc.objects.filter(o => !o.levelTile);
  // a 3D project turning 2D: hide the big 3D ground and the starter cube (they'd cover the level); they stay in the Hierarchy, switched off
  const hid = [];
  if (!was2D) for (const o of sc.objects) {
    const mr = (o.components || []).find(c => c.type === 'MeshRenderer'), sz = (o.transform && o.transform.scale) || [1, 1, 1];
    if (!mr || o.active === false) continue;
    if ((/^ground$/i.test(o.name) && (mr.shape === 'plane' || sz[0] >= 20 || sz[2] >= 20)) || (/^cube$/i.test(o.name) && !(o.components || []).some(c => c.type === 'Script'))) { o.active = false; hid.push(o.name); }
  }
  opts.hid = hid;
  // zoom the camera out so a good chunk of the level fits on screen
  for (const o of sc.objects) for (const c of (o.components || [])) if (c.type === 'Camera' && c.main !== false && !(+c.size >= 14)) c.size = 16;
  const scr = (name, code) => { let s = pr.scripts.find(x => x.name === name); if (!s) { s = { id: U.id('sc'), name, code, lang: 'fizz' }; pr.scripts.push(s); } else s.code = code; return { type: 'Script', script: s.id, vars: {} }; };
  const S = {
    coin: scr('Level Coin', 'when touch "Player"\n    addMoney 1\n    playSound "coin"\n    destroy\nend\n'),
    spike: scr('Level Hazard', 'when touch "Player"\n    playSound "hurt"\n    shake 0.3\n    restart\nend\n'),
    pad: scr('Level Jump Pad', 'when touch "Player"\n    playSound "jump"\n    Player.jump 5\nend\n'),
    goal: opts.next ? scr('Level Goal to ' + opts.next, `when touch "Player"\n    playSound "powerup"\n    loadScene "${opts.next}"\nend\n`) : scr('Level Goal', 'when touch "Player"\n    playSound "win"\n    win "Level complete! Coins: {money}"\nend\n'),
    enemy: scr('Level Enemy', 'distance = 3\nseconds = 1.6\n\nwhen start\n    home = position\n    forever\n        glideTo home + (distance, 0, 0), seconds\n        glideTo home - (distance, 0, 0), seconds\n    end\nend\n\nwhen touch "Player"\n    playSound "hurt"\n    restart\nend\n'),
    mover: scr('Level Mover', 'moveBy = (4, 0, 0)\nseconds = 2\n\nwhen start\n    home = position\n    forever\n        glideTo home + moveBy, seconds\n        wait 0.4\n        glideTo home, seconds\n        wait 0.4\n    end\nend\n')
  };
  const add = (name, comps, pos, scale) => { const o = Fizz.newObject(name, comps, { position: pos, scale: scale || [1, 1, 1] }); o.levelTile = true; sc.objects.push(o); return o; };
  const M = (shape, color, extra) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, extra || {});
  const rows = lv.rows, H = lv.h, at = (x, y) => [x + 0.5, (H - 1 - y) + 0.5, 0];
  let start = null, count = 0;
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      const ch = r[x];
      if ('#BSI'.includes(ch)) { let e = x; while (e + 1 < r.length && r[e + 1] === ch) e++; const top = y === 0 || rows[y - 1][x] !== ch; const len = e - x + 1; const col = ch === '#' ? (top ? '#7ed957' : '#a0522d') : (TILES.find(t => t[0] === ch) || [])[2]; add(ch === '#' ? 'Ground' : ch === 'B' ? 'Bricks' : ch === 'S' ? 'Stone' : 'Ice', [M('cube', col, ch === 'B' ? { pattern: 'bricks' } : null), { type: 'Collider' }], [x + len / 2, (H - 1 - y) + 0.5, 0], [len, 1, 2]); count++; x = e + 1; continue; }
      if (ch === 'W') { let e = x; while (e + 1 < r.length && r[e + 1] === 'W') e++; const len = e - x + 1; add('Platform', [M('cube', '#c68642', { pattern: 'wood' }), { type: 'Collider' }], [x + len / 2, (H - 1 - y) + 0.85, 0], [len, 0.3, 2]); count++; x = e + 1; continue; }
      const p = at(x, y);
      if (ch === 'o') add('Coin', [M('cylinder', '#ffd166', { style: 'shiny' }), { type: 'Collider', isTrigger: true }, S.coin], p, [0.6, 0.1, 0.6]).transform.rotation = [90, 0, 0];
      else if (ch === '^') add('Spikes', [M('cone', '#e63946'), { type: 'Collider', isTrigger: true }, S.spike], [p[0], p[1] - 0.2, 0], [0.8, 0.6, 0.8]);
      else if (ch === 'L') add('Lava', [M('cube', '#ff8c42', { style: 'glow' }), { type: 'Collider', isTrigger: true }, S.spike], p, [1, 1, 2]);
      else if (ch === 'J') add('Jump Pad', [M('cube', '#b38cff', { style: 'glow' }), { type: 'Collider', isTrigger: true }, S.pad], [p[0], p[1] - 0.35, 0], [0.9, 0.3, 1.2]);
      else if (ch === 'E') { const sprite = Fizz.Maker ? Fizz.Maker.toDataURL(Fizz.Maker.normalize({ species: 'slime', skin: '#ff4f5a', mouth: 'grin', teeth: 'sharp', hair: 'bald', ears: 'none', nose: 'none' }), 256) : null; let tex = null; if (sprite) { let a = pr.assets.find(x => x.name === 'Level Slime.png'); if (!a) { a = { id: U.id('a'), name: 'Level Slime.png', type: 'texture', format: 'png', data: sprite, size: 30000, meta: { scale: 1 } }; pr.assets.push(a); } tex = a.id; } add('Enemy', [tex ? M('sprite', '#ffffff', { texture: tex, style: 'standard' }) : M('cube', '#ff4f5a'), { type: 'Collider', isTrigger: true }, S.enemy], p, [1, 1, 1]); }
      else if (ch === 'M') add('Moving Platform', [M('cube', '#5cc8ff'), { type: 'Collider' }, S.mover], [p[0], p[1] + 0.35, 0], [2, 0.3, 2]);
      else if (ch === 'F') { add('Goal', [M('cube', '#ffffff', { style: 'glow' }), { type: 'Collider', isTrigger: true }, S.goal], [p[0], p[1] + 0.5, 0], [0.15, 2, 0.15]); add('Flag', [M('cube', '#ff4f5a')], [p[0] + 0.35, p[1] + 1.2, 0], [0.6, 0.4, 0.05]); }
      else if (ch === 'P') start = p;
      x++;
    }
  });
  if (start) { let pl = sc.objects.find(o => (o.components || []).some(c => c.type === 'PlayerController')); if (!pl) { pl = Fizz.newObject('Player', [{ type: 'MeshRenderer', shape: 'capsule', color: '#ffd166', style: 'toon' }, Fizz.makeComponent('PlayerController', { view: 'side' })], { position: [start[0], start[1] + 0.2, 0], scale: [0.6, 0.6, 0.6] }); pl.tag = 'Player'; sc.objects.push(pl); } else pl.transform.position = [start[0], start[1] + 0.2, 0]; }
  return count;
}

/* ======================================================= Chaos Monkeys */
T2.chaos = async function () {
  const n = await ED().modal('🐒 Chaos Monkeys', 'Lets loose a crowd of test bots, each with a random look from the Character Maker. They run around, open doors, grab items and press E on things while a live map shows where they go. Anything that breaks or gets stuck shows up in the report.', [{ label: 'Cancel', value: null }, { label: '10 bots', value: 10 }, { label: '25 bots', value: 25 }, { label: '50 bots', value: 50, primary: true }]);
  if (!n) return;
  await window.FizzStudio.startPlay();
  const wait = () => new Promise(r => setTimeout(r, 400));
  for (let i = 0; i < 20; i++) { const rt = window.FizzStudio.S.rt; if (rt && rt.k3) { Fizz.Kit3.chaos(rt, n); return; } await wait(); }
  toast('The game did not start, so the bots could not join.', true);
};

/* ======================================================= Publish & co-op (Firebase) */
const dbOf = pr => { const m = pr.multiplayer || {}, pub = pr.publish || {}; return (pub.databaseURL || m.databaseURL || '').replace(/\/+$/, ''); };
async function askDB(pr) {
  let db = dbOf(pr); if (db) return db;
  toast('Make a free database at console.firebase.google.com › Build › Realtime Database, then copy its address.');
  const v = await ED().askText('Paste your Firebase Realtime Database URL (…firebaseio.com or …firebasedatabase.app)', '');
  if (!v) return null; db = v.trim().replace(/\/+$/, ''); if (!/^https:\/\//.test(db)) { toast('That does not look like a database address.', true); return null; }
  pr.publish = Object.assign(pr.publish || {}, { databaseURL: db }); commit(); return db;
}
T2.publish = async function () {
  const ed = ED(), pr = ed.project; const FA = window.FizzAuth;
  // sign in first (your games belong to your account, so nobody else can change them)
  let user = null;
  if (FA) { await FA.init(); if (!FA.config() && pr.publish && pr.publish.firebase) { FA.saveConfig(pr.publish.firebase); await FA.init(); } user = await FA.need('Sign in to publish. Your games belong to your account, so only you can change them.'); }
  let db = FA && FA.db() ? FA.db() : null; if (!db) db = await askDB(pr); if (!db) return;
  pr.publish = pr.publish || {}; pr.publish.databaseURL = db; if (!pr.publish.id) pr.publish.id = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  // title, description, tags, cover picture
  const TAGS = ['Adventure', 'Horror', 'Platformer', 'Racing', 'Puzzle', 'Shooter', 'RPG', 'Funny', 'Story', 'Multiplayer', 'Simulator', 'Speedrun'];
  const title = h('input', { class: 'in', value: pr.name || 'My game', maxlength: 60 }), desc = h('textarea', { class: 'in', style: { height: '70px' }, maxlength: 400, placeholder: 'What is your game about? How do you play?' }); desc.value = pr.publish.desc || '';
  const chosen = new Set(pr.publish.tags || []); const tagBox = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, TAGS.map(t => { const b = h('button', { class: 'btn small' + (chosen.has(t) ? ' primary' : ''), text: t }); b.addEventListener('click', () => { if (chosen.has(t)) chosen.delete(t); else if (chosen.size < 4) chosen.add(t); b.classList.toggle('primary', chosen.has(t)); }); return b; }));
  let thumb = pr.publish.thumb || ''; try { const V = window.FizzStudio.V; V.renderer.render(V.scene, V.camera); const src = V.renderer.domElement, c = document.createElement('canvas'); c.width = 400; c.height = 225; const g = c.getContext('2d'); const sw = src.width, sh = src.height, k = Math.max(400 / sw, 225 / sh); g.drawImage(src, (400 - sw * k) / 2, (225 - sh * k) / 2, sw * k, sh * k); thumb = c.toDataURL('image/jpeg', 0.72); } catch (e) { /* keep the old one */ }
  const img = h('img', { src: thumb, style: { width: '100%', borderRadius: '10px', display: thumb ? 'block' : 'none' } });
  const go = await ed.modal('🌍 Publish your game', user ? `Publishing as ${user.name}.` : 'Publishing without an account (anyone with the database can change it).', [{ label: 'Cancel', value: null }, { label: '🌍 Publish', value: 'ok', primary: true }],
    h('div', {}, img, h('div', { class: 'card-desc', text: 'Cover: what the Scene view shows now. Move the camera first for a better picture.' }), h('div', { class: 'f' }, h('label', { text: 'Title' }), title), h('div', { class: 'f' }, h('label', { text: 'Description' }), desc), h('div', { class: 'f' }, h('label', { text: 'Tags (up to 4)' }), tagBox)));
  if (!go) return;
  pr.publish.desc = desc.value.trim(); pr.publish.tags = [...chosen]; pr.publish.thumb = thumb; if (title.value.trim()) pr.name = title.value.trim();
  if (FA && FA.config()) pr.publish.firebase = FA.config();
  const id = pr.publish.id;
  const body = { name: pr.name, author: (user && user.name) || pr.publish.author || (pr.multiplayer && pr.multiplayer.playerName) || 'A Fizz maker', owner: user ? user.uid : undefined, desc: pr.publish.desc, tags: pr.publish.tags, thumb, updated: Date.now(), size: 0, project: JSON.stringify(pr) };
  if (!pr.publish.created) pr.publish.created = Date.now(); body.created = pr.publish.created; if (pr.remixOf) body.remixOf = pr.remixOf;
  body.size = body.project.length;
  if (body.size > 9.5e6) return toast('This game is too big to publish (over 9 MB, usually because of big pictures or sounds). Try smaller files.', true);
  toast('Publishing…');
  try {
    const url = FA && user ? await FA.url('fizz/published/' + id, db) : `${db}/fizz/published/${id}.json`;
    const r = await fetch(url, { method: 'PUT', body: JSON.stringify(body) }); if (!r.ok) throw new Error('The database said ' + r.status + (r.status === 401 ? ' (this game belongs to another account, or the Rules block writing)' : ''));
    const card = { name: body.name, author: body.author, owner: body.owner, desc: body.desc, tags: body.tags, thumb: body.thumb, updated: body.updated, created: body.created, size: body.size, remixOf: body.remixOf || null };
    try { const iu = FA && user ? await FA.url('fizz/index/' + id, db) : `${db}/fizz/index/${id}.json`; await fetch(iu, { method: 'PUT', body: JSON.stringify(card) }); } catch (e) { /* the card is a bonus */ }
    if (FA && user) { try { await FA.api('fizz/users/' + user.uid + '/games/' + id, 'PUT', { name: pr.name, t: Date.now() }, db); } catch (e) { /* profile is a bonus */ } }
    const base = location.href.replace(/[^/]*([?#].*)?$/, '');
    const link = `${base}play.html?game=${id}&db=${encodeURIComponent(db)}`;
    pr.publish.link = link; commit();
    const box = h('div', {}, h('input', { class: 'in', value: link, readonly: true, style: { width: '100%' }, onclick: e => e.target.select() }), h('p', { class: 'muted', style: { fontSize: '12.5px' }, text: 'This link always shows your latest published version. It is also on the community page, where people can vote and comment.' }));
    const v = await ed.modal('🌍 Your game is online!', 'Anyone with this link can play it, on a computer or a phone.', [{ label: 'Copy link', value: 'copy', primary: true }, { label: 'Open it', value: 'open' }, { label: 'Community page', value: 'comm' }, { label: 'Close', value: null }], box);
    if (v === 'copy') { try { await navigator.clipboard.writeText(link); toast('Link copied!'); } catch (e) { toast('Copy it from the box.'); } }
    if (v === 'open') window.open(link, '_blank');
    if (v === 'comm') window.open(`${base}community.html?db=${encodeURIComponent(db)}`, '_blank');
  } catch (e) { toast('Could not publish: ' + e.message + '. Inside the claude.ai preview, online features are blocked: open the studio from your own website.', true); }
};
let coop = null;
T2.coop = async function () {
  const ed = ED(), pr = ed.project;
  if (coop) { coop.stop(); return; }
  const db = await askDB(pr); if (!db) return;
  const room = await ed.askText('Co-op room name: friends who type the same name edit this game with you', (pr.name || 'my game').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  if (!room) return;
  const me = Math.random().toString(36).slice(2, 9), myName = (pr.multiplayer && pr.multiplayer.playerName) || 'Maker ' + me.slice(0, 3);
  const base = `${db}/fizz/coop/${encodeURIComponent(room)}`;
  let lastSent = '', lastApplied = 0, applying = false, people = {};
  const bar = h('div', { class: 'coop-bar' }, h('i', { style: { background: '#7ed957' } }), h('span', { text: 'Co-op: ' + room }), h('span', { class: 'who' }), h('button', { class: 'btn small', text: 'Leave', onclick: () => coop && coop.stop() }));
  document.body.appendChild(bar);
  const send = async () => { if (applying) return; const json = JSON.stringify(ed.project); if (json === lastSent) return; lastSent = json; try { await fetch(base + '/project.json', { method: 'PUT', body: JSON.stringify({ by: me, t: Date.now(), data: json }) }); } catch (e) { /* offline */ } };
  const beat = async () => { try { await fetch(`${base}/people/${me}.json`, { method: 'PUT', body: JSON.stringify({ name: myName, t: Date.now() }) }); } catch (e) { /* */ } };
  const timer = setInterval(send, 1200), hb = setInterval(beat, 4000); beat();
  const es = new EventSource(base + '.json');
  const onData = ev => {
    let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
    const path = msg.path, d = msg.data;
    const proj = path === '/' ? d && d.project : path === '/project' ? d : null;
    if (path === '/' && d && d.people) people = d.people; else if (path.startsWith('/people/')) { const k = path.split('/')[2]; if (d) people[k] = d; else delete people[k]; }
    const live = Object.entries(people).filter(([k, v]) => v && Date.now() - v.t < 15000).map(([k, v]) => v.name); bar.querySelector('.who').textContent = '· ' + live.length + ' here: ' + live.join(', ');
    if (proj && proj.by !== me && proj.t > lastApplied && proj.data) { lastApplied = proj.t; applying = true; try { const p = JSON.parse(proj.data); lastSent = proj.data; window.FizzStudio.loadProject(p, { keepView: true }); toast('Got changes from a co-op friend.'); } catch (e) { /* */ } applying = false; }
  };
  es.addEventListener('put', onData); es.addEventListener('patch', onData);
  es.onerror = () => { bar.querySelector('i').style.background = '#ff4f5a'; };
  coop = { stop() { clearInterval(timer); clearInterval(hb); es.close(); bar.remove(); fetch(`${base}/people/${me}.json`, { method: 'DELETE' }).catch(() => {}); coop = null; toast('Left co-op editing.'); } };
  toast('Co-op is on! Changes sync about once a second. If two people change the game at the same moment, the newest change wins.');
};

/* ======================================================= Tutorial with a ghost cursor */
const TUT = [
  ['Welcome to Fizz Studio!', 'This tour shows every part of the studio. The yellow ghost cursor goes to each thing and explains it. Press Next, or use the arrow keys. You can stop any time.', null],
  ['The menu bar', 'File saves, opens, exports and downloads your game. Edit has undo, redo, copy and paste. Add puts new things in your scene. Tools has all the big helpers. Help opens the docs.', '.menubtn[data-menu="file"]'],
  ['Add things', 'The Add menu has shapes (cube, sphere, ramp…), lights, cameras, a ready-made player, text, 2D pictures, 3D-from-picture objects, sounds and the Asset Library with hundreds of ready-made objects.', '.menubtn[data-menu="add"]', 'add'],
  ['Hierarchy', 'Every object in your scene is listed here. Drag one onto another to make it a child (it moves with its parent). Double-click to rename, right-click for more options like Put in Backpack.', '#tree'],
  ['The Scene view', 'This is your world. Right-click and drag to look around, use the mouse wheel to zoom, and hold right-click with W A S D to fly. Click an object to select it.', '#viewport'],
  ['Move, rotate, scale', 'These buttons (or the keys W, E and R) switch the arrows on the selected object: move it, turn it, or resize it. The magnet snaps to the grid.', '#tools'],
  ['The Inspector', 'Everything about the selected object: its position, color, shape, physics and components. Components are what make things do stuff, like Rigidbody (falls), Collider (solid), Door, Item, AI Brain and 60 more.', '#inspector'],
  ['Play your game', 'Press Play (or Ctrl+P) to try your game right here. Press it again to stop. Changes you make while playing go away when you stop, unless you use the 🎛 Live tweak button and press Keep.', '#play-btn'],
  ['Pause and step', 'Pause freezes the game so you can look around. Step moves it forward one frame at a time, great for finding bugs.', '#pause-btn'],
  ['Scenes', 'A game can have many scenes (levels, menus, rooms). Switch between them here. In code, loadScene "Level 2" goes to another scene.', '#scene-pick'],
  ['The bottom panel', 'Project shows your pictures, sounds, models and scripts. Console shows messages and friendly error help. Backpack keeps objects you can use in every project.', '#bottom-tabs'],
  ['Saving', 'Fizz saves automatically in your browser. This chip shows when it last saved. Use File › Download project to keep a copy or move it to another computer.', '#save-chip'],
  ['Fizz code', 'Select an object and add a Script to write Fizz code. It reads like English:\nwhen touch "Player"\n    playSound "coin"\n    destroy\nend\nThe cheat sheet button lists every command.', '#viewport'],
  ['The Tools menu', 'Tools has the big helpers. Let\'s look inside.', '.menubtn[data-menu="tools"]', 'tools'],
  ['Character & Monster Maker', '60 options and 8 art styles: age, body size, eyes, teeth, horns, tails, hats, glasses and more. Add your character in 3D with all 27 animations, or as a flat 2D picture that turns to face you.', '.menubtn[data-menu="tools"]'],
  ['Cutscenes and dialogue', 'The Cutscene editor moves the camera, characters and text like a movie. The Dialogue editor makes conversations with choices.', '.menubtn[data-menu="tools"]'],
  ['UI editor', 'Design your own menus and HUD: drag buttons, text, pictures and bars onto the screen. Buttons can start the game, change scenes or send messages to your code.', '.menubtn[data-menu="tools"]'],
  ['Level painter', 'For 2D games: paint ground, platforms, coins, spikes, enemies, jump pads and a goal flag on a grid, then press Build. It turns the drawing into a playable level.', '.menubtn[data-menu="tools"]'],
  ['Paint, Workshop and Sound Lab', 'Paint is a small art program for 2D sprites. Workshop builds buildings and 3D shapes. Sound Lab records and edits voice lines.', '.menubtn[data-menu="tools"]'],
  ['Chaos Monkeys', 'Spawns up to 50 test bots with random looks. They try everything in your game while you watch a live map and a report of what broke or got stuck.', '.menubtn[data-menu="tools"]'],
  ['Game settings', 'Click empty space in the scene to see the Game card in the Inspector: pick your game\'s font (or upload one), colors, button style, the pause menu, save slots and mobile controls.', '#inspector', 'deselect'],
  ['Multiplayer and sharing', 'Paste a free Firebase database link in the Multiplayer card to make online games with chat. Tools › Publish online gives you a link anyone can play, and the Community page lists everyone\'s games and game jams.', '#inspector'],
  ['Particles, ragdolls and endless worlds', 'Add Component › Effects has the Particle System (fire, smoke, rain, snow, magic, confetti and more). In code, effect "explosion" makes a quick burst, and ragdoll makes a character flop over. The Endless World component makes land forever.', '#inspector'],
  ['Phones and tablets', 'On touch screens your game shows a joystick, a look area and buttons automatically. You can add your own buttons in the Game card, like "Map=m".', '#viewport'],
  ['You\'re ready!', 'Open a starter game from the hub to see how it works, or start from scratch. The Docs (Help menu) explain every command. Have fun making games!', null]
];
T2.tutorial = function () {
  css();
  let i = 0;
  const cur = h('div', { class: 'tut-cur', html: '' }); cur.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2l16 9-7 2-3 7z" fill="#ffd166" stroke="#1b1320" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const hole = h('div', { class: 'tut-hole' }), tip = h('div', { class: 'tut-tip' });
  cur.style.left = innerWidth / 2 + 'px'; cur.style.top = innerHeight / 2 + 'px';
  document.body.append(hole, tip, cur);
  const closeMenus = () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelectorAll('.menu-pop,.dropdown,.ctx-menu').forEach(m => m.remove()); };
  let ended = false;
  const end = () => { if (ended) return; ended = true; closeMenus(); cur.remove(); hole.remove(); tip.remove(); document.removeEventListener('keydown', key, true); try { localStorage.setItem('fizz:tutorialDone', '1'); } catch (e) { /* */ } };
  const key = e => { if (!e.isTrusted) return; if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } else if (e.key === 'Escape') { e.preventDefault(); end(); } };
  document.addEventListener('keydown', key, true);
  const click = (x, y) => { const c = h('div', { class: 'tut-click' }); c.style.left = x - 8 + 'px'; c.style.top = y - 8 + 'px'; document.body.appendChild(c); setTimeout(() => c.remove(), 700); };
  const go = n => {
    if (n < 0) return; if (n >= TUT.length) return end(); i = n; closeMenus();
    const [title, text, sel, act] = TUT[i];
    let target = sel ? document.querySelector(sel) : null;
    if (act === 'deselect') { try { window.FizzStudio.select(null); } catch (e) { /* */ } }
    const r = target ? target.getBoundingClientRect() : { left: innerWidth / 2 - 60, top: innerHeight / 2 - 40, width: 120, height: 80 };
    const pad = 6; Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px', opacity: target ? 1 : 0 });
    const cx = r.left + Math.min(r.width / 2, 60), cy = r.top + Math.min(r.height / 2, 40);
    cur.style.left = cx + 'px'; cur.style.top = cy + 'px';
    if (act && target) setTimeout(() => { click(cx, cy); if (act === 'add' || act === 'tools') target.click(); }, 750);
    tip.innerHTML = '';
    const pre = text.split('\n'); const body = h('div', {}); pre.forEach((ln, k) => { if (k && /^\s|^when|^end|^ {4}/.test(ln)) body.appendChild(h('code', { style: { display: 'block', fontFamily: 'JetBrains Mono,monospace', fontSize: '12.5px', background: '#0006', padding: '0 6px' }, text: ln })); else body.appendChild(h('div', { text: ln })); });
    tip.append(h('h3', { text: title }), body, h('div', { class: 'row' }, h('span', { class: 'n', text: `${i + 1} / ${TUT.length}` }), h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn small ghost', text: 'Stop tour', onclick: end }), i ? h('button', { class: 'btn small', text: '← Back', onclick: () => go(i - 1) }) : null, h('button', { class: 'btn small primary', text: i === TUT.length - 1 ? 'Finish 🎉' : 'Next →', onclick: () => go(i + 1) }))));
    const tw = Math.min(360, innerWidth * 0.9), below = r.top + r.height + 16 + 220 < innerHeight;
    let left = Math.max(10, Math.min(innerWidth - tw - 10, r.left + r.width / 2 - tw / 2)), top = below ? r.top + r.height + 16 : Math.max(10, r.top - 240);
    if (!target) { left = innerWidth / 2 - tw / 2; top = innerHeight / 2 - 100; }
    if (target && r.height > innerHeight * 0.5) { left = r.left + r.width + 16 + tw < innerWidth ? r.left + r.width + 16 : Math.max(10, r.left - tw - 16); top = Math.max(10, r.top + 40); }
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  };
  go(0);
};

/* ======================================================= Tools menu + settings cards */
/** open one of the site's pages; an older desktop app that doesn't have the page yet opens the website's copy in the browser */
async function openSitePage(page) {
  const N = window.fizzNative;
  if (N && N.isDesktop) {
    let ok = false; try { ok = (await fetch(page, { method: 'HEAD', cache: 'no-store' })).ok; } catch (e) { /* */ }
    if (!ok) { let site = 'https://rivaannambiar.github.io/FizzProStudio/'; try { site = (await N.info()).site || site; } catch (e) { /* */ } N.openExternal(site + page); toast('Opened in your web browser'); return; }
  }
  window.open(page, '_blank');
}
Fizz.ToolMenu = Fizz.ToolMenu || [];
Fizz.ToolMenu.push(
  { label: 'Character Maker', icon: 'player', desc: '60 options, 8 styles, 2D or 3D', action: () => T2.maker('character') },
  { label: 'Monster Maker', icon: 'sparkle', desc: 'Teeth, horns, eyes, tentacles…', action: () => T2.maker('monster') },
  { label: 'UI editor', icon: 'text', desc: 'Menus, HUD, buttons, bars', action: () => T2.uiEditor() },
  { label: 'Level painter (2D)', icon: 'grid', desc: 'Paint platforms, coins, enemies', action: () => T2.levelPainter() },
  { label: 'Level Maker (your own art)', icon: 'grid', desc: 'Upload itch.io art, get a level editor for it', action: () => openSitePage('level-maker.html') },
  { head: 'Test & share' },
  { label: 'Chaos Monkeys', icon: 'player', desc: 'Up to 50 bots test your game', action: () => T2.chaos() },
  { label: 'Publish online', icon: 'globe', desc: 'A link anyone can play', action: () => T2.publish() },
  { label: 'Co-op editing', icon: 'globe', desc: 'Edit together with friends', action: () => T2.coop() },
  { label: 'Community', icon: 'bubble', desc: 'Games, jams, profiles, chat', action: () => window.open('community.html', '_blank') },
  { label: 'Free asset finder', icon: 'search', desc: 'Find free models and unpack Unity packs', action: () => window.open('assets.html', '_blank') },
  { label: 'Guided tour', icon: 'book', desc: 'A walkthrough of every feature', action: () => T2.tutorial() },
  { head: 'More' }
);
Fizz.EditorCards = Fizz.EditorCards || [];
Fizz.EditorCards.push((F, card, pr) => {
  const K3 = Fizz.Kit3, d = K3.defaults(); const g = pr.game = pr.game || {};
  for (const k of ['theme', 'pause', 'save', 'mobile']) g[k] = Object.assign(d[k], g[k] || {});
  const th = g.theme, pa = g.pause, sv = g.save, mo = g.mobile;
  const re = () => { commit(); };
  const sel = (obj, k, options) => select(options, obj[k], v => { obj[k] = v; re(); });
  const txt = (obj, k, ph) => input('text', obj[k] || '', v => { obj[k] = v; re(); }, { placeholder: ph || '' });
  const chk = (obj, k, label) => h('label', { class: 'check' }, input('checkbox', obj[k], v => { obj[k] = v; re(); }), label);
  const col = (obj, k) => input('color', obj[k], v => { obj[k] = v; re(); });
  const up = h('button', { class: 'btn small', onclick: async () => { const f = await ED().pickFile('.ttf,.otf,.woff,.woff2'); if (!f) return; const data = await ED().bytesToDataURL(await f.arrayBuffer(), 'font/' + (f.name.split('.').pop() || 'ttf')); th.fontData = data; th.fontName = f.name.replace(/\.[^.]+$/, ''); re(); ED().renderInspector(); toast('Font added: ' + th.fontName); } }, th.fontName ? '🔤 ' + th.fontName : '⬆ Upload a font');
  const scenes = pr.scenes || [];
  const body = [h('div', { class: 'card-desc', text: 'How your game looks and feels around the edges: fonts, menus, saving and phone controls.' }),
    F('Font', sel(th, 'font', K3.FONTS)), F('Your own font', h('div', { style: { display: 'flex', gap: '6px' } }, up, th.fontName ? h('button', { class: 'btn small ghost', text: 'Remove', onclick: () => { th.fontData = ''; th.fontName = ''; re(); ED().renderInspector(); } }) : null)),
    F('Title font', sel(th, 'titleFont', K3.FONTS)), F('Main color', col(th, 'accent')), F('Panel color', col(th, 'panel')), F('Text color', col(th, 'text')),
    F('Buttons', sel(th, 'button', [['pill', 'Round'], ['square', 'Square'], ['pixel', 'Pixel'], ['outline', 'Outline']])), F('Corners', input('number', th.radius, v => { th.radius = v; re(); })),
    F('Pause menu', chk(pa, 'enabled', 'Press P or Esc to pause')), F('Pause title', txt(pa, 'title', 'Paused')), F('Pause key', txt(pa, 'key', 'p')),
    F('In the menu', h('div', {}, chk(pa, 'saves', 'Save & load'), chk(pa, 'settings', 'Settings'), chk(pa, 'restart', 'Restart'))),
    F('Main menu scene', sel(g, 'menuScene', [['', '(none)'], ...scenes.map(s => [s.id, s.name])])),
    F('Saving', chk(sv, 'enabled', 'Players can save')), F('Save slots', input('number', sv.slots, v => { sv.slots = Math.max(1, Math.min(9, Math.round(v))); re(); })), F('Autosave', chk(sv, 'autosave', 'Save when a scene starts')),
    F('Phone controls', sel(mo, 'mode', [['auto', 'On phones and tablets'], ['on', 'Always (to test)'], ['off', 'Never']])), F('Extra buttons', txt(mo, 'buttons', 'Map=m, Dance=x')),
    F('Phone buttons', h('div', {}, chk(mo, 'look', 'Drag to look'), chk(mo, 'run', 'Push the stick far to run'), chk(mo, 'crawl', 'Crawl button'), chk(mo, 'flashlight', 'Flashlight button'))),
    F('Show FPS', chk(g, 'fps', 'Frames per second counter'))];
  return card('game-settings', 'Game: fonts, menus, saves, phones', 'gear', 'var(--orange)', body);
});
Fizz.EditorCards.push((F, card, pr) => {
  const body = [h('div', { class: 'card-desc', text: 'Put your game online with a link that never expires, edit together with friends, and join the community.' }),
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, h('button', { class: 'btn small primary', onclick: () => T2.publish() }, icon('globe'), 'Publish online'), h('button', { class: 'btn small', onclick: () => T2.coop() }, '👥 Co-op editing'), h('button', { class: 'btn small ghost', onclick: () => window.open('community.html', '_blank') }, '💬 Community'))];
  if (pr.publish && pr.publish.link) body.push(F('Your link', h('input', { class: 'in', value: pr.publish.link, readonly: true, onclick: e => e.target.select() })));
  return card('share-settings', 'Share', 'globe', 'var(--sky)', body);
});
// the guided tour button, always on the start screen
setTimeout(() => { try { const hub = document.getElementById('hub'); if (window.FizzStudio && hub) { const b = h('button', { class: 'btn primary', style: { position: 'fixed', right: '18px', bottom: '18px', zIndex: 50 }, onclick: () => { window.FizzStudio.hideHub(); setTimeout(T2.tutorial, 400); } }, '🎓 New here? Take the guided tour'); hub.appendChild(b); const cm = h('a', { class: 'btn', href: 'community.html', target: '_blank', rel: 'noopener', style: { position: 'fixed', right: '18px', bottom: '70px', zIndex: 50, textDecoration: 'none' } }, '🌍 Community'); hub.appendChild(cm); } } catch (e) { /* */ } }, 1500);
})();
