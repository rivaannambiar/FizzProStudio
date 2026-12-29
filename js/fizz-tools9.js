/*!
 * Fizz Studio — editor tools, part 9: 🏙 the City generator's window and live preview.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz, C = Fizz.Kit19; if (!C) return;
const T9 = Fizz.Tools9 = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
const comp = o => o && o.components.find(c => c.type === 'CityGen');
const WORDS = ['banana', 'noodle', 'rocket', 'pickle', 'thunder', 'waffle', 'dragon', 'bubble', 'cactus', 'marble', 'pepper', 'comet', 'biscuit', 'turtle', 'velvet', 'lemon', 'wizard', 'penguin', 'copper', 'mango'];
const newSeed = () => WORDS[Math.floor(Math.random() * WORDS.length)] + ' ' + Math.floor(Math.random() * 1000);

/* ---------- live preview: the city is drawn on its object in the Scene view */
const shown = new Map(); // object id -> { key, city, want, since }
const keyOf = (c, S) => { const s = FS().ed.scene().settings || {}; return JSON.stringify([c.seed, c.style, c.size, c.density, c.tall, c.wonky, c.places, c.clutter, c.mix, c.ink, c.traffic, c.cars, c.people, c.parked, c.names, c.noPlaces, c.items, C.isNight(s), FS().S.sceneId, FS().S.project.id]); };
let busy = false;
async function preview() {
  const fs = FS(); if (busy || !fs || !fs.S || !fs.S.project || !fs.V || !fs.V.nodes || !Fizz.libs || !Fizz.libs.THREE) return; const { S, V } = fs;
  if (S.playing && win) T9.close(); const objs = fs.ed.objs(), live = new Set();
  for (const o of objs) {
    const c = comp(o); if (!c || S.playing) continue; live.add(o.id); const node = V.nodes.get(o.id); if (!node) continue; const e = shown.get(o.id) || { key: '' }; shown.set(o.id, e); const k = keyOf(c);
    if (e.city && e.key === k) { if (e.city.group.parent !== node) node.add(e.city.group); e.city.group.visible = o.active !== false; continue; }
    if (e.want !== k) { e.want = k; e.since = Date.now(); if (e.city) continue; } if (Date.now() - e.since < 350 && e.city) continue;
    busy = true;
    try { await C.load(c); const byName = n => { const q = fs.ed.objs().find(x => x.name.toLowerCase() === String(n).toLowerCase()); return q && V.nodes.get(q.id); }; const city = C.make(c, { night: C.isNight(fs.ed.scene().settings), nodeOf: byName }); if (e.city) C.dispose(e.city); else lift(o, c); e.city = city; e.key = k; city.group.position.y = 0.02; const nd = V.nodes.get(o.id); if (nd) nd.add(city.group); marks(city); T9.last = city.stats; document.dispatchEvent(new CustomEvent('fizz-city', { detail: city.stats })); }
    catch (err) { console.error(err); e.key = k; } finally { busy = false; }
  }
  for (const [id, e] of shown) if (!live.has(id)) { if (S.playing) { if (e.city) e.city.group.removeFromParent(); } else { C.dispose(e.city); shown.delete(id); } }
}
/** a new city: put the camera above it, not inside a building */
function lift(o, c) { const V = FS().V, p = V.camera && V.camera.position, at = o.transform.position, half = (+c.size || 220) / 2 + 20; if (!p || !V.pivot || p.y - at[1] > 45 || Math.abs(p.x - at[0]) > half || Math.abs(p.z - at[2]) > half) return; V.pivot.set(at[0], at[1] + 6, at[2]); V.dist = 130; V.yaw = -0.75; V.pitch = -0.55; FS().ed.camUpdate(); }
/** objects and prefabs only really appear in the game: show see-through copies here */
function marks(city) { const TH = Fizz.libs.THREE; for (const p of city.objs.slice(0, 400)) { let g; if (p.info.node) { const n = p.info.node.clone(true); n.position.set(p.info.origin.x - p.info.c.x, p.info.origin.y - p.info.min.y, p.info.origin.z - p.info.c.z); n.traverse(x => { if (x.isMesh) x.userData.shared = true; }); g = new TH.Group(); g.add(n); } else { g = new TH.Group(); const b = new TH.Mesh(new TH.BoxGeometry(1, 1, 1), new TH.MeshBasicMaterial({ color: '#b48ade', transparent: true, opacity: 0.6 })); b.position.y = 0.5; g.add(b); } g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.scale.setScalar(p.s); city.group.add(g); } }
let clock = performance.now(), poll = 0;
(function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (t - clock) / 1000 || 0)); clock = t || clock; poll -= dt; if (poll <= 0) { poll = 0.25; preview(); } const fs = FS(); if (fs && fs.S && !fs.S.playing) for (const e of shown.values()) if (e.city && e.city.group.parent) e.city.live.tick(dt, null); })();

/* ---------- the window */
function css() { if (document.getElementById('fz-t9css')) return; const st = document.createElement('style'); st.id = 'fz-t9css'; st.textContent = `.ct-w{position:fixed;right:14px;top:70px;bottom:14px;width:min(430px,94vw);z-index:300;background:var(--panel,#1c1512);border:1px solid var(--line,#ffffff22);border-radius:16px;box-shadow:0 14px 40px #000a;display:flex;flex-direction:column;overflow:hidden}
.ct-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,#ffffff22);font-size:17px}.ct-h b{flex:1;font-weight:900}.ct-b{overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:12px}
.ct-row{display:flex;gap:8px;align-items:center}.ct-row label{flex:0 0 118px;font-weight:800;font-size:13px}.ct-row input[type=range]{flex:1;accent-color:var(--lime,#9be15d)}.ct-row output{width:42px;text-align:right;font:700 12px var(--font-code,monospace);opacity:.7}
.ct-st{font-weight:700;font-size:12.5px;line-height:1.5;background:var(--panel-2,#ffffff0c);border-radius:10px;padding:8px 10px}.ct-g{display:flex;flex-direction:column;gap:6px}
.ct-i{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:center;background:var(--panel-2,#ffffff0c);border-radius:11px;padding:5px 8px 5px 5px}.ct-i.off{opacity:.55}.ct-i .th{width:44px;height:44px;border-radius:9px;background:#0003 center/cover;display:grid;place-items:center;font-size:20px}
.ct-i .nm{font-weight:800;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ct-i select{max-width:100%;font-size:12px;padding:3px 5px}.ct-i .mini{display:flex;gap:4px;align-items:center;font-size:11px;font-weight:700}.ct-i .mini input{width:46px;padding:2px 4px;font-size:11px}`; document.head.appendChild(st); }
let win = null;
T9.close = () => { if (win) { win.remove(); win = null; } };
/** opens the window for a city (makes one if there is none) */
T9.open = function (o) {
  const fs = FS(), ed = ED(); if (!fs || !fs.S.project) return; if (fs.S.playing) return ed.toast('Stop the game first.', true);
  if (!comp(o)) o = ed.objs().find(comp);
  if (!o) {
    o = Fizz.newObject('City', [{ type: 'CityGen', seed: newSeed() }], { position: [0, 0, 0] }); ed.insertList([o], null, { keepPos: true }); ed.commit(); ed.renderAll();
    const c = comp(o); addMissing(c); ed.commit(); setTimeout(() => { try { ed.select(o.id); const V = fs.V; V.pivot.set(0, 6, 0); V.dist = 120; V.yaw = -0.75; V.pitch = -0.55; ed.camUpdate(); } catch (e) { /* */ } }, 60);
  }
  show(o);
};
const models = () => (FS().S.project.assets || []).filter(a => a.type === 'model');
/** puts every model of the project in, sorted by what its name says it is */
function addMissing(c) { let n = 0; c.items = c.items || []; for (const a of models()) { if (c.items.some(i => i.model === a.id)) continue; const k = C.guess(((a.folder || '') + '/' + a.name).split('/').pop()); if (k === 'skip') continue; c.items.push(C.newItem({ name: nice(a.name), kind: k, model: a.id })); n++; } return n; }
const nice = s => String(s).replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').replace(/\b\w/g, x => x.toUpperCase());
function show(o) {
  css(); T9.close(); const ed = ED(), h = ed.h, c = comp(o); win = h('div', { class: 'ct-w' }); const body = h('div', { class: 'ct-b' }), st = h('div', { class: 'ct-st', text: 'Building your city…' });
  const save = () => { ed.commit(); if (FS().S.sel === o.id) ed.renderInspector(); };
  const stats = s => { if (s) st.textContent = `🏢 ${s.buildings} buildings, every one a different design · 🏪 ${s.shops} names · 🧩 ${s.custom} of your things placed · 📍 ${[...new Set(s.places.map(p => p.name))].join(', ') || 'no special places'}`; };
  const onCity = e => { if (!win) return document.removeEventListener('fizz-city', onCity); stats(e.detail); }; document.addEventListener('fizz-city', onCity); const old = shown.get(o.id); if (old && old.city) stats(old.city.stats);
  const slider = (label, k, min, max, step, d) => { const v = c[k] === undefined || c[k] === '' ? d : +c[k], out = h('output', { text: String(v) }), i = h('input', { type: 'range', min, max, step, value: v }); i.addEventListener('input', () => { out.textContent = i.value; }); i.addEventListener('change', () => { c[k] = +i.value; save(); }); return h('div', { class: 'ct-row' }, h('label', { text: label }), i, out); };
  const seed = h('input', { class: 'in', value: c.seed || '', style: { flex: 1 } }); seed.addEventListener('change', () => { c.seed = seed.value; save(); });
  const style = h('select', { class: 'in', style: { flex: 1 } }, Object.entries(C.STYLES).map(([k, t]) => h('option', { value: k, text: t, selected: (c.style || 'any') === k ? true : null }))); style.addEventListener('change', () => { c.style = style.value; save(); });
  const list = h('div', { class: 'ct-g' });
  const draw = () => {
    list.innerHTML = ''; const its = c.items || (c.items = []); if (!its.length) list.append(h('div', { class: 'card-desc', text: 'Nothing of yours yet, so everything is made by Fizz. Import some 3D models (drag them in), then press "Add all my models".' }));
    its.forEach((it, i) => {
      const a = it.what === 'object' ? null : models().find(x => x.id === it.model), th = a && a.meta && a.meta.thumb;
      const kind = h('select', { class: 'in' }, Object.entries(C.KINDS).map(([k, t]) => h('option', { value: k, text: t, selected: it.kind === k ? true : null }))); kind.addEventListener('change', () => { it.kind = kind.value; save(); });
      const num = (k, d, t, step) => { const n = h('input', { class: 'in', type: 'number', step, value: it[k] === undefined ? d : it[k], title: t }); n.addEventListener('change', () => { it[k] = +n.value; save(); }); return n; };
      list.append(h('div', { class: 'ct-i' }, h('div', { class: 'th', style: th ? { backgroundImage: `url(${th})` } : null, text: th ? '' : it.what === 'object' ? '🧩' : '📦' }), h('div', { style: { minWidth: 0 } }, h('div', { class: 'nm', text: it.name || it.object || (a && a.name) || 'Pick a model in the Inspector' }), kind, h('div', { class: 'mini' }, 'often', num('often', 5, 'How often, 0 to 10', 1), 'size', num('size', 1, 'Size', 0.1), 'turn', num('turn', 0, 'Turn it, in degrees, if it faces the wrong way', 90))), h('button', { class: 'btn small ghost', title: 'Remove', onclick: () => { its.splice(i, 1); save(); draw(); } }, '✕')));
    });
  };
  win.append(h('div', { class: 'ct-h' }, h('b', { text: '🏙 City generator' }), h('button', { class: 'btn small ghost', onclick: T9.close }, '✕')), body);
  body.append(h('button', { class: 'btn primary', onclick: () => { c.seed = newSeed(); seed.value = c.seed; save(); } }, '🎲 Make a different city'), st,
    h('div', { class: 'ct-row' }, h('label', { text: 'Seed' }), seed), h('div', { class: 'ct-row' }, h('label', { text: 'Style' }), style),
    slider('City size', 'size', 100, 500, 20, 220), slider('Tall buildings', 'tall', 0, 1, 0.05, 0.45), slider('Wonky', 'wonky', 0, 1, 0.05, 0.25), slider('Special places', 'places', 0, 0.8, 0.05, 0.28), slider('Pavement stuff', 'clutter', 0, 1, 0.1, 0.6), slider('Cars', 'cars', 0, 1, 0.1, 0.5), slider('People', 'people', 0, 1, 0.1, 0.5), slider('How much is yours', 'mix', 0, 1, 0.05, 0.5),
    h('div', { style: { fontWeight: 900 } }, '🧩 Your things'), h('div', { class: 'ct-row', style: { flexWrap: 'wrap' } },
      h('button', { class: 'btn small', onclick: () => { const n = addMissing(c); save(); draw(); ed.toast(n ? `Added ${n} model${n === 1 ? '' : 's'}. Check what Fizz thinks each one is!` : models().length ? 'All your models are already in.' : 'This project has no 3D models yet. Drag some in first.', !n); } }, '✨ Add all my models'),
      h('button', { class: 'btn small', onclick: () => { const q = ed.objs().find(x => x.id === FS().S.sel); if (!q || comp(q)) return ed.toast('Click an object in the scene first, then press this.', true); c.items.push(C.newItem({ name: q.name, what: 'object', object: q.name, kind: C.guess(q.name) === 'skip' ? 'street' : C.guess(q.name) })); save(); draw(); } }, '➕ Add the selected object')), list,
    h('div', { class: 'card-desc', text: 'The same thing is never put next to itself, so the more you add, the more different your city gets. Press Play to walk around: cars stop for you, and people stroll about.' }));
  document.body.appendChild(win); draw();
}
(Fizz.ToolMenu = Fizz.ToolMenu || []).push({ label: '🏙 City generator…', icon: 'grid', desc: 'A unique city from your models: every building different', action: () => T9.open() });
C.ui = { open: o => T9.open(o), dice: (o, c) => { c.seed = newSeed(); ED().commit(); ED().renderInspector(); } };
})();
