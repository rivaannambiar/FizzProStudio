/*!
 * Fizz Studio — the editor
 * Hierarchy, Inspector, Scene and Game views, code editor, Project and Console,
 * play mode, importing, saving and exporting. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, L = Fizz.Lang, D = Fizz.Docs;
let THREE = null;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

/* =====================================================================
 * Small DOM helpers
 * ===================================================================== */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return e;
}
function icon(name, cls) {
  // components can use an emoji as their icon (🖱️ 💥 🐤…): show the emoji itself
  if (name && !/^[a-z0-9-]+$/.test(name)) { const e = document.createElement('span'); e.className = 'i emo' + (cls ? ' ' + cls : ''); e.textContent = name; e.setAttribute('aria-hidden', 'true'); return e; }
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'i' + (cls ? ' ' + cls : ''));
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + name);
  s.appendChild(u);
  return s;
}
function toast(text, err) {
  const t = h('div', { class: 'toast' + (err ? ' err' : ''), text });
  $('#toasts').appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, err ? 4200 : 2400);
}
function modal(title, text, buttons, extra) {
  return new Promise(resolve => {
    const back = h('div', { class: 'modal-back' });
    const close = v => { back.remove(); resolve(v); };
    const m = h('div', { class: 'modal', role: 'dialog' }, h('h3', { text: title }), text ? h('p', { text }) : null, extra || null,
      h('div', { class: 'row-btns' }, buttons.map(b => h('button', { class: 'btn ' + (b.primary ? 'primary' : ''), text: b.label, onclick: () => close(b.value) }))));
    back.appendChild(m);
    back.addEventListener('pointerdown', e => { if (e.target === back) close(null); });
    document.body.appendChild(back);
    const inp = m.querySelector('input'); if (inp) { inp.focus(); inp.select(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') close(buttons.find(b => b.primary).value); if (e.key === 'Escape') close(null); }); }
    else { const pb = m.querySelector('.btn.primary'); if (pb) pb.focus(); }
  });
}
async function confirmBox(title, text, ok) { return (await modal(title, text, [{ label: 'Cancel', value: false }, { label: ok || 'OK', value: true, primary: true }])) === true; }
async function askText(title, value, ok) {
  const inp = h('input', { class: 'in', value: value || '', id: 'ask-input' });
  const r = await modal(title, '', [{ label: 'Cancel', value: null }, { label: ok || 'OK', value: 'ok', primary: true }], inp);
  return r === 'ok' ? inp.value.trim() : null;
}

/* ---------- menus ---------- */
let openMenuEl = null;
function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; $$('.menubtn.open').forEach(b => b.classList.remove('open')); } }
function showMenu(anchor, items, opts) {
  closeMenu();
  opts = opts || {};
  const m = h('div', { class: 'menu', role: 'menu' });
  let searchInput = null;
  if (opts.search) {
    searchInput = h('input', { placeholder: opts.search, autocomplete: 'off' });
    m.appendChild(h('label', { class: 'search' }, icon('search'), searchInput));
  }
  const list = h('div');
  m.appendChild(list);
  const render = q => {
    list.innerHTML = '';
    for (const it of items) {
      if (q && (it.sep || it.head || !(it.label + ' ' + (it.desc || '')).toLowerCase().includes(q))) continue;
      if (it.sep) { list.appendChild(h('div', { class: 'msep' })); continue; }
      if (it.head) { list.appendChild(h('div', { class: 'mhead', text: it.head })); continue; }
      const b = h('button', { class: 'mi' + (it.desc ? ' two' : ''), disabled: it.disabled ? true : null, role: 'menuitem' },
        it.icon ? icon(it.icon) : h('span', { style: { width: '16px' } }),
        h('span', null, it.label, it.desc ? h('span', { class: 'd', text: it.desc }) : null),
        it.shortcut ? h('span', { class: 'sc', text: it.shortcut }) : (it.submenu ? icon('chevr') : null));
      b.addEventListener('click', e => {
        e.stopPropagation();
        if (it.submenu) { const r = b.getBoundingClientRect(); showMenu({ x: r.right + 4, y: r.top - 6 }, it.submenu, { search: it.submenuSearch }); return; }
        closeMenu(); if (it.action) it.action();
      });
      list.appendChild(b);
    }
  };
  render('');
  if (searchInput) searchInput.addEventListener('input', () => render(searchInput.value.trim().toLowerCase()));
  document.body.appendChild(m);
  let x, y;
  if (anchor && anchor.getBoundingClientRect) { const r = anchor.getBoundingClientRect(); x = r.left; y = r.bottom + 4; anchor.classList.add('open'); }
  else { x = anchor.x; y = anchor.y; }
  const mr = m.getBoundingClientRect();
  x = Math.max(6, Math.min(x, innerWidth - mr.width - 6)); y = Math.max(6, Math.min(y, innerHeight - mr.height - 6));
  m.style.left = x + 'px'; m.style.top = y + 'px';
  openMenuEl = m;
  if (searchInput) setTimeout(() => searchInput.focus(), 0);
}
document.addEventListener('pointerdown', e => { if (openMenuEl && !openMenuEl.contains(e.target) && !(e.target.closest && e.target.closest('.menubtn'))) closeMenu(); });

/* =====================================================================
 * Storage: autosave in the browser (IndexedDB), files for keeping
 * ===================================================================== */
const Store = {
  db: null, ok: true,
  open() {
    return new Promise(res => {
      try {
        const rq = indexedDB.open('fizz-studio', 1);
        rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' }); };
        rq.onsuccess = () => { this.db = rq.result; res(true); };
        rq.onerror = () => { this.ok = false; res(false); };
      } catch (e) { this.ok = false; res(false); }
    });
  },
  tx(mode) { return this.db.transaction('projects', mode).objectStore('projects'); },
  put(p) {
    return new Promise((res, rej) => {
      if (!this.db) return rej(new Error('no storage'));
      try { const r = this.tx('readwrite').put({ id: p.id, name: p.name, updated: Date.now(), data: JSON.stringify(p) }); r.onsuccess = () => res(true); r.onerror = () => rej(r.error); }
      catch (e) { rej(e); }
    });
  },
  list() {
    return new Promise(res => {
      if (!this.db) return res([]);
      try { const r = this.tx('readonly').getAll(); r.onsuccess = () => res((r.result || []).map(x => ({ id: x.id, name: x.name, updated: x.updated, size: x.data.length })).sort((a, b) => b.updated - a.updated)); r.onerror = () => res([]); }
      catch (e) { res([]); }
    });
  },
  get(id) {
    return new Promise(res => {
      if (!this.db) return res(null);
      try { const r = this.tx('readonly').get(id); r.onsuccess = () => { try { res(r.result ? JSON.parse(r.result.data) : null); } catch (e) { res(null); } }; r.onerror = () => res(null); }
      catch (e) { res(null); }
    });
  },
  del(id) { return new Promise(res => { if (!this.db) return res(); try { const r = this.tx('readwrite').delete(id); r.onsuccess = () => res(); r.onerror = () => res(); } catch (e) { res(); } }); },
  setLast(id) { try { localStorage.setItem('fizz-last', id); } catch (e) { /* storage blocked */ } },
  getLast() { try { return localStorage.getItem('fizz-last'); } catch (e) { return null; } },
  pref(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('fizz-pref-' + k)); localStorage.setItem('fizz-pref-' + k, JSON.stringify(v)); } catch (e) { return undefined; } }
};

let downloadsAPI = null;
try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { downloadsAPI = d; }).catch(() => {}); } catch (e) { /* not inside a viewer */ }
async function saveFile(filename, data, mime) {
  if (downloadsAPI) {
    try { await downloadsAPI.save({ filename, data }); toast('Saved ' + filename); return true; }
    catch (e) { if (e && e.code === 'declined') return false; toast('Could not save the file here: ' + ((e && e.message) || 'unavailable'), true); return false; }
  }
  const blob = new Blob([data], { type: mime || 'application/octet-stream' });
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Downloaded ' + filename);
  return true;
}
const safeName = n => (String(n || 'My Game').replace(/[^\w\- ]+/g, '').trim() || 'My Game').replace(/\s+/g, '-');

/* =====================================================================
 * Editor state
 * ===================================================================== */
const S = {
  project: null, sceneId: null, sel: null, tool: 'translate', space: 'world', snap: false,
  playing: false, paused: false, rt: null, tab: 'scene', openScripts: [], collapsed: new Set(),
  history: [], future: [], dirty: false, showGrid: true, showIcons: true, logs: [], btab: 'project', folder: 'scripts',
  clipboard: null, assetSel: null
};
const scene = () => S.project.scenes.find(s => s.id === S.sceneId) || S.project.scenes[0];
const objs = () => scene().objects;
const byId = id => objs().find(o => o.id === id) || null;
const childrenOf = id => objs().filter(o => (o.parent || null) === id);
const scriptById = id => S.project.scripts.find(s => s.id === id) || null;

function snapshot() { const p = S.project; return JSON.stringify({ name: p.name, scenes: p.scenes, scripts: p.scripts, prefabs: p.prefabs, startScene: p.startScene, cutscenes: p.cutscenes || [], dialogues: p.dialogues || [], multiplayer: p.multiplayer || {}, api: p.api || {} }); }
let lastSnap = null;
function commit(label) {
  if (V.wake) V.wake();
  try { syncMulti(); } catch (e) { console.warn('multi-select', e); }
  const snap = snapshot();
  if (snap === lastSnap) return;
  if (lastSnap) { S.history.push(lastSnap); if (S.history.length > 120) S.history.shift(); }
  lastSnap = snap; S.future = [];
  markDirty();
}
const commitSoon = U.debounce(() => commit(), 350);
function restore(snap) {
  const d = JSON.parse(snap);
  const before = scene(), beforeSet = before && JSON.stringify(before.settings || {}), beforeObjs = before ? before.objects : [];
  Object.assign(S.project, d);
  lastSnap = snap;
  if (!S.project.scenes.find(s => s.id === S.sceneId)) S.sceneId = S.project.scenes[0].id;
  if (S.sel && !byId(S.sel)) S.sel = null;
  for (const id of S.openScripts.slice()) if (!scriptById(id)) closeScriptTab(id);
  Code.syncDocs();
  const now = S.project.scenes.find(x => x.id === S.sceneId);
  if (!(before && now && now.id === before.id && JSON.stringify(now.settings || {}) === beforeSet && patchScene(beforeObjs, now.objects))) rebuildScene();
  renderAll(); markDirty();
}
/** Undo/redo in big scenes: only rebuild the objects that changed, instead of the whole 3D scene. */
function patchScene(oldList, newList) {
  if (!THREE || !V.scene || !V.nodes) return false;
  const oldById = new Map(oldList.map(o => [o.id, o])), newIds = new Set(newList.map(o => o.id)), changed = new Set();
  for (const o of newList) { const was = oldById.get(o.id); if (!was || !V.nodes.get(o.id) || JSON.stringify(was) !== JSON.stringify(o)) changed.add(o.id); }
  let gone = 0; for (const o of oldList) if (!newIds.has(o.id)) gone++;
  if (changed.size + gone > Math.max(40, newList.length * 0.3)) return false;
  const drop = id => { const n = V.nodes.get(id); if (n && n.parent) n.parent.remove(n); V.nodes.delete(id); V.icons.delete(id); };
  for (const o of oldList) if (!newIds.has(o.id)) drop(o.id);
  for (const id of changed) drop(id);
  for (const o of newList) if (changed.has(o.id)) buildNode(o);
  for (const o of newList) if (changed.has(o.id) || (o.parent && changed.has(o.parent))) linkNode(o);
  attachGizmo(); renderUIPreview(); apply2D();
  return true;
}
function undo() { if (S.playing) return toast('Stop the game first to undo.'); if (!S.history.length) return toast('Nothing to undo'); S.future.push(lastSnap); restore(S.history.pop()); }
function redo() { if (S.playing) return; if (!S.future.length) return toast('Nothing to redo'); S.history.push(lastSnap); restore(S.future.pop()); }

let saveTimer = null;
function markDirty() {
  S.dirty = true;
  setSaveChip('busy', 'Saving…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(autosave, 900);
}
async function autosave() {
  if (!S.project) return;
  if (!Store.db) { setSaveChip('warn', 'Not saved — use File › Download'); return; }
  try { await Store.put(S.project); Store.setLast(S.project.id); S.dirty = false; setSaveChip('', 'Saved in this browser'); if (window.FizzDesktop) await window.FizzDesktop.saved(S.project); }
  catch (e) { setSaveChip('warn', 'Not saved — use File › Download'); }
}
function setSaveChip(kind, text) { const c = $('#save-chip'); if (!c) return; c.className = 'chip' + (kind ? ' ' + kind : ''); c.lastChild.textContent = text; c.title = Store.db ? 'Your project is saved automatically in this browser. Use File › Download to keep a copy.' : 'This browser blocks saving here. Use File › Download project to keep your work.'; }

/* =====================================================================
 * 3D editor view
 * ===================================================================== */
const V = {
  renderer: null, scene: null, camera: null, nodes: new Map(), grid: null, gizmo: null, helper: null, viewHelper: null,
  yaw: -0.75, pitch: -0.45, dist: 18, pivot: null, keys: new Set(), raycaster: null, icons: new Map(), last: performance.now(), fps: 60
};
function initView() {
  THREE = Fizz.libs.THREE;
  const vp = $('#viewport');
  V.renderer = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: !(Fizz.softwareGL && Fizz.softwareGL()), preserveDrawingBuffer: false }));
  V.renderer.setPixelRatio(Math.min(Fizz.sharpCap ? Fizz.sharpCap() : 2, window.devicePixelRatio || 1));
  vp.prepend(V.renderer.domElement);
  V.renderer.domElement.tabIndex = 0;
  V.camera = new THREE.PerspectiveCamera(55, 1, 0.05, 2000);
  V.pivot = new THREE.Vector3(0, 1, 0);
  V.raycaster = new THREE.Raycaster();
  const ro = new ResizeObserver(() => resizeView());
  ro.observe(vp);
  setupNav();
  setupGizmo();
  // the editor view only redraws while something can be changing (mouse, keys, edits); when you just look at it, the graphics chip can rest
  const wake = () => { V.wakeAt = performance.now(); };
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'keydown', 'keyup', 'input', 'change', 'resize', 'focus']) window.addEventListener(ev, wake, { capture: true, passive: true });
  V.wake = wake; wake();
  requestAnimationFrame(frame);
}
function resizeView() {
  const vp = $('#viewport');
  const w = Math.max(1, vp.clientWidth), hh = Math.max(1, vp.clientHeight);
  V.renderer.setSize(w, hh, false);
  V.camera.aspect = w / hh; V.camera.updateProjectionMatrix();
  if (S.rt) S.rt.resize(w, hh);
}
function makeIconSprite(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(20,14,12,.82)'; g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
  g.strokeStyle = kind === 'camera' ? '#5cc8ff' : kind === 'empty' ? '#c58bff' : '#ffd23f'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath();
  if (kind === 'sun') { g.arc(32, 32, 9, 0, Math.PI * 2); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.moveTo(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14); g.lineTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20); } }
  else if (kind === 'point' || kind === 'spot') { g.arc(32, 28, 10, Math.PI * 0.85, Math.PI * 2.15); g.moveTo(26, 40); g.lineTo(38, 40); g.moveTo(28, 46); g.lineTo(36, 46); }
  else if (kind === 'camera') { g.rect(16, 22, 22, 20); g.moveTo(38, 28); g.lineTo(48, 22); g.lineTo(48, 42); g.lineTo(38, 36); }
  else if (String(kind).startsWith('kit:')) { g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(kind.slice(4), 32, 34); }
  else { g.moveTo(32, 18); g.lineTo(32, 46); g.moveTo(18, 32); g.lineTo(46, 32); }
  g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false }));
  sp.scale.set(0.055, 0.055, 1); sp.renderOrder = 999;
  sp.userData.editorIcon = true;
  return sp;
}
function rebuildScene() {
  if (!THREE) return;
  const old = V.scene;
  V.scene = new THREE.Scene();
  V.nodes = new Map(); V.icons = new Map();
  V.sky = Fizz.Sky.create(); V.scene.add(V.sky);
  V.hemi = new THREE.HemisphereLight('#fff', '#444', 1); V.scene.add(V.hemi);
  Fizz.Sky.apply(V.sky, V.scene, Object.assign(Fizz.defaultSceneSettings(), scene().settings || {}), V.hemi);
  V.grid = makeGrid(); V.grid.visible = S.showGrid; V.scene.add(V.grid);
  Fizz.Assets.setProject(S.project);
  V.kidSet = new Set(objs().map(o => o.parent).filter(Boolean));
  for (const o of objs()) buildNode(o);
  V.kidSet = null;
  for (const o of objs()) linkNode(o);
  if (V.gizmo) V.scene.add(V.gizmo.getHelper());
  V.selBox = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#5cc8ff')); V.selBox.visible = false; V.selBox.userData.editorIcon = true;
  V.scene.add(V.selBox);
  if (old) old.traverse(n => { if (n.isMesh && n.material && n.material.userData && n.material.userData.fizzOwned) n.material.dispose(); });
  attachGizmo();
  renderUIPreview();
  apply2D();
}
function apply2D() {
  const on = !!(scene().settings && scene().settings.twoD);
  if (V.grid) V.grid.rotation.x = on ? Math.PI / 2 : 0;
  if (on !== !!V.lock2D) { V.lock2D = on; V.camera.fov = on ? 22 : 55; V.dist = on ? V.dist * 2.6 : V.dist / 2.6; V.camera.updateProjectionMatrix(); camUpdate(); }
}
function makeGrid() {
  const g = new THREE.Group(); g.userData.editorIcon = true;
  const minor = new THREE.GridHelper(200, 200, 0x6b5546, 0x6b5546); minor.material.transparent = true; minor.material.opacity = 0.18; minor.material.depthWrite = false;
  const major = new THREE.GridHelper(200, 20, 0xffd23f, 0xb0927a); major.material.transparent = true; major.material.opacity = 0.32; major.material.depthWrite = false;
  minor.position.y = major.position.y = 0.004;
  g.add(minor, major);
  return g;
}
function buildNode(o) {
  if (V.wake) V.wake();
  const node = Fizz.Build.createNode(o, { onModelLoaded: id => { const ob = byId(id); if (ob) refreshNode(ob); } });
  V.nodes.set(o.id, node);
  node.visible = o.active !== false;
  { const mrc = U.comp(o, 'MeshRenderer'); if (mrc && mrc.enabled === false && node.userData.mesh) node.userData.mesh.visible = false; }
  const lc = U.comp(o, 'Light'), cam = U.comp(o, 'Camera'), mr = U.comp(o, 'MeshRenderer');
  const isUI = isUIObj(o);
  let kind = null;
  if (lc) kind = lc.kind === 'sun' ? 'sun' : lc.kind; else if (cam) kind = 'camera'; else if (!mr && !isUI && !U.comp(o, 'PlayerController') && !(V.kidSet ? V.kidSet.has(o.id) : objs().some(x => x.parent === o.id))) kind = kitIconFor(o) || 'empty';
  if (kind) { const ic = makeIconSprite(kind); ic.visible = S.showIcons; node.add(ic); V.icons.set(o.id, ic); }
  if (isUI) node.visible = false;
  addPathLine(o, node);
  return node;
}
const KIT_EMOJI = { Fire: '🔥', Spawner: '✨', CameraZone: '🎥', CutsceneTrigger: '🎬', Jumpscare: '😱', Path: '〰', Elevator: '🛗', Mover: '↔', Talker: '💬', Popup: '📝' };
function kitIconFor(o) { for (const c of o.components) if (KIT_EMOJI[c.type]) return 'kit:' + KIT_EMOJI[c.type]; return null; }
function addPathLine(o, node) {
  for (const ch of node.children.slice()) if (ch.userData.pathLine) { node.remove(ch); ch.geometry.dispose(); }
  const pc = U.comp(o, 'Path');
  if (!pc || !Fizz.Kit) return;
  const sc = o.transform.scale || [1, 1, 1];
  const pts = (pc.points || []).map(p => new L.Vec(+p[0] || 0, +p[1] || 0, +p[2] || 0));
  if (pts.length < 2) return;
  const curve = Fizz.Kit.sampleCurve(pts, pc.smooth !== false, !!pc.closed, 12).map(v => new THREE.Vector3(v.x / (sc[0] || 1), v.y / (sc[1] || 1) + 0.05, v.z / (sc[2] || 1)));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve), new THREE.LineDashedMaterial({ color: '#9be564', dashSize: 0.3, gapSize: 0.15, depthTest: false, transparent: true }));
  line.computeLineDistances(); line.renderOrder = 998;
  line.userData.pathLine = true; line.userData.editorIcon = true;
  node.add(line);
  for (const p of curve.length ? pts : []) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#9be564', depthTest: false })); d.position.set(p.x / (sc[0] || 1), p.y / (sc[1] || 1) + 0.05, p.z / (sc[2] || 1)); d.userData.editorIcon = true; d.renderOrder = 998; line.add(d); }
}
function linkNode(o) {
  const node = V.nodes.get(o.id);
  const p = o.parent && V.nodes.get(o.parent);
  (p || V.scene).add(node);
}
function refreshNode(o, transformOnly) {
  const node = V.nodes.get(o.id);
  if (!node) return;
  if (transformOnly) { Fizz.Build.applyTransform(node, o.transform); return; }
  Fizz.Build.applyTransform(node, o.transform);
  Fizz.Build.rebuildVisual(node, o, { onModelLoaded: id => { const ob = byId(id); if (ob) refreshNode(ob); } });
  addPathLine(o, node);
  node.name = o.name;
  node.visible = o.active !== false && !(isUIObj(o));
}
function nodeOwner(obj3d) { let n = obj3d; while (n) { if (n.userData && n.userData.fizzId) return n.userData.fizzId; n = n.parent; } return null; }

/* ---------- camera navigation (Unity style, plus left-drag orbit) ---------- */
function camUpdate() {
  if (V.lock2D) { V.yaw = Math.PI; V.pitch = 0; }
  const cp = Math.cos(V.pitch);
  const dir = new THREE.Vector3(Math.sin(V.yaw) * cp, Math.sin(V.pitch), Math.cos(V.yaw) * cp);
  V.camera.position.copy(V.pivot).addScaledVector(dir, -V.dist);
  V.camera.lookAt(V.pivot);
}
function camSyncFromCamera() {
  const d = new THREE.Vector3(); V.camera.getWorldDirection(d);
  V.pitch = Math.asin(U.clamp(d.y, -1, 1)); V.yaw = Math.atan2(d.x, d.z);
  V.dist = V.camera.position.distanceTo(V.pivot);
}
function focusSelected() {
  const node = S.sel && V.nodes.get(S.sel);
  if (!node) return;
  const box = new THREE.Box3().setFromObject(node);
  const c = box.isEmpty() ? node.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
  const size = box.isEmpty() ? 2 : box.getSize(new THREE.Vector3()).length();
  V.pivot.copy(c); V.dist = U.clamp(size * 1.4 + 2, 3, 120);
  camUpdate();
}
function setupNav() {
  const cv = V.renderer.domElement;
  let mode = null, lx = 0, ly = 0, downX = 0, downY = 0, moved = false;
  cv.addEventListener('pointerdown', e => {
    if (S.playing && S.tab === 'game') return;
    cv.focus();
    if (V.viewHelper && e.button === 0 && V.viewHelper.handleClick(e)) { V.vhAnim = true; return; }
    if (V.gizmo && V.gizmo.dragging) return;
    lx = downX = e.clientX; ly = downY = e.clientY; moved = false;
    if (e.button === 2) mode = e.shiftKey ? 'pan' : 'look';
    else if (e.button === 1) { mode = 'pan'; e.preventDefault(); }
    else if (e.button === 0) mode = (e.altKey || S.tool === 'view') ? 'orbit' : 'maybe';
    if (V.gizmo && V.gizmo.axis && e.button === 0) mode = null;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!mode) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 4) moved = true;
    if (mode === 'maybe' && moved) mode = 'orbit';
    if (V.lock2D && (mode === 'orbit' || mode === 'look')) mode = 'pan';
    if (mode === 'orbit') { V.yaw -= dx * 0.006; V.pitch = U.clamp(V.pitch - dy * 0.006, -1.53, 1.53); camUpdate(); }
    else if (mode === 'look') {
      const camPos = V.camera.position.clone();
      V.yaw -= dx * 0.004; V.pitch = U.clamp(V.pitch - dy * 0.004, -1.53, 1.53);
      const cp = Math.cos(V.pitch);
      const dir = new THREE.Vector3(Math.sin(V.yaw) * cp, Math.sin(V.pitch), Math.cos(V.yaw) * cp);
      V.pivot.copy(camPos).addScaledVector(dir, V.dist); camUpdate();
    } else if (mode === 'pan') {
      const k = V.dist * 0.0016;
      const right = new THREE.Vector3().setFromMatrixColumn(V.camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(V.camera.matrixWorld, 1);
      V.pivot.addScaledVector(right, -dx * k).addScaledVector(up, dy * k); camUpdate();
    }
  });
  const end = e => {
    if (mode === 'maybe' && !moved && e.button === 0) pickAt(e);
    mode = null;
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', () => { mode = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => {
    if (S.playing && S.tab === 'game') return;
    e.preventDefault();
    V.dist = U.clamp(V.dist * Math.pow(1.0015, e.deltaY), 0.4, 600); camUpdate();
  }, { passive: false });
  cv.addEventListener('dragover', e => { e.preventDefault(); });
  cv.addEventListener('drop', e => {
    const data = e.dataTransfer.getData('text/fizz-asset');
    if (!data) return;
    e.preventDefault(); e.stopPropagation();
    const [kind, id] = data.split(':');
    const pt = groundPoint(e);
    if (kind === 'model') addModelObject(id, pt);
    else if (kind === 'prefab') addPrefab(id, pt);
    else if (kind === 'script') { const hit = hitObject(e); if (hit) attachScript(hit, id); }
    else if (kind === 'texture') { const hit = hitObject(e); if (hit) applyTexture(hit, id); }
  });
  window.addEventListener('keydown', e => { if (!isTypingTarget(e.target)) V.keys.add(e.code); });
  window.addEventListener('keyup', e => V.keys.delete(e.code));
  window.addEventListener('blur', () => V.keys.clear());
  V.flyHeld = () => mode === 'look';
  camUpdate();
}
function isTypingTarget(t) { return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || (t.closest && t.closest('.CodeMirror')))); }
function ndc(e) { const r = V.renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
function hitObject(e) {
  V.raycaster.setFromCamera(ndc(e), V.camera);
  const targets = [];
  V.scene.traverse(n => { if ((n.isMesh || n.isSprite) && n.visible && !(n.parent && n.parent.userData.editorIcon) && !isGizmoPart(n)) { if (n.userData.editorIcon && !S.showIcons) return; targets.push(n); } });
  const hits = V.raycaster.intersectObjects(targets, false);
  for (const hh of hits) { if (!visibleChain(hh.object)) continue; const id = nodeOwner(hh.object); if (id) return id; }
  return null;
}
function visibleChain(o) { let n = o; while (n) { if (!n.visible) return false; n = n.parent; } return true; }
function isGizmoPart(n) { let p = n; const helper = V.gizmo && V.gizmo.getHelper(); while (p) { if (p === helper || p === V.grid || p === V.selBox) return true; p = p.parent; } return false; }
function pickAt(e) {
  const id = hitObject(e);
  if (!id) { select(null); return; }
  // Unity-style: first click picks the top-level object, the next click goes one level deeper.
  const chain = []; let o = byId(id);
  while (o) { chain.unshift(o.id); o = o.parent ? byId(o.parent) : null; }
  if (e.ctrlKey || e.metaKey || e.shiftKey) { multiClick(chain[0], { ctrlKey: true }); return; }
  const cur = chain.indexOf(S.sel);
  select(e.altKey ? chain[0] : (cur >= 0 && cur < chain.length - 1 ? chain[cur + 1] : (cur === chain.length - 1 ? chain[cur] : chain[0])));
}
function groundPoint(e) {
  V.raycaster.setFromCamera(ndc(e), V.camera);
  const meshes = []; V.scene.traverse(n => { if (n.isMesh && n.visible && !isGizmoPart(n)) meshes.push(n); });
  const hit = V.raycaster.intersectObjects(meshes, false)[0];
  if (hit) return hit.point;
  const p = new THREE.Vector3();
  V.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p);
  return p || V.pivot.clone();
}
function spawnPoint() {
  const p = V.pivot.clone();
  return [Math.round(p.x * 2) / 2, Math.max(0, Math.round(p.y * 2) / 2), Math.round(p.z * 2) / 2];
}

/* ---------- gizmo (the arrows) ---------- */
function setupGizmo() {
  const TC = Fizz.libs.TransformControls;
  V.gizmo = new TC(V.camera, V.renderer.domElement);
  V.gizmo.setSize(0.95);
  V.gizmo.addEventListener('dragging-changed', e => {
    if (!e.value) { const o = byId(S.sel); if (o) { refreshNode(o); renderInspector(); commit(); } }
  });
  V.gizmo.addEventListener('objectChange', () => {
    const o = byId(S.sel), node = V.nodes.get(S.sel);
    if (!o || !node) return;
    const snap = S.snap || V.keys.has('ControlLeft') || V.keys.has('ControlRight') || V.keys.has('MetaLeft');
    const r = n => Math.round(n * 1000) / 1000;
    if (snap && V.gizmo.mode === 'scale') node.scale.set(Math.max(0.05, Math.round(node.scale.x * 4) / 4), Math.max(0.05, Math.round(node.scale.y * 4) / 4), Math.max(0.05, Math.round(node.scale.z * 4) / 4));
    o.transform.position = node.position.toArray().map(r);
    const e = new THREE.Euler().setFromQuaternion(node.quaternion, 'YXZ');
    o.transform.rotation = [e.x * R2D, e.y * R2D, e.z * R2D].map(v => Math.round(v * 100) / 100);
    o.transform.scale = node.scale.toArray().map(r);
    updateTransformFields(o);
  });
  V.helperOn = true;
  V.viewHelper = new Fizz.libs.ViewHelper(V.camera, V.renderer.domElement);
}
function applyGizmoSettings() {
  if (!V.gizmo) return;
  const snapKey = V.keys.has('ControlLeft') || V.keys.has('ControlRight') || V.keys.has('MetaLeft');
  const snap = S.snap || snapKey;
  V.gizmo.setTranslationSnap(snap ? 0.5 : null);
  V.gizmo.setRotationSnap(snap ? 15 * D2R : null);
  V.gizmo.setScaleSnap(snap ? 0.25 : null);
  V.gizmo.setSpace(S.space);
  if (S.tool !== 'view') V.gizmo.setMode(S.tool);
}
function attachGizmo() {
  if (!V.gizmo) return;
  const node = S.sel && V.nodes.get(S.sel);
  const o = S.sel && byId(S.sel);
  const isUI = o && (isUIObj(o));
  if (node && S.tool !== 'view' && !S.playing && !isUI) { V.gizmo.attach(node); V.gizmo.getHelper().visible = true; }
  else { V.gizmo.detach(); V.gizmo.getHelper().visible = false; }
  applyGizmoSettings();
}

/* ---------- the frame loop ---------- */
function frame(now) {
  const dt = Math.min(0.1, (now - V.last) / 1000); V.last = now;
  V.fps = V.fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05;
  if (V.flyHeld && V.flyHeld() && !(S.playing && S.tab === 'game')) {
    const sp = (V.keys.has('ShiftLeft') || V.keys.has('ShiftRight') ? 26 : 9) * dt;
    const f = new THREE.Vector3(); V.camera.getWorldDirection(f);
    const r = new THREE.Vector3().crossVectors(f, V.camera.up).normalize();
    const mv = new THREE.Vector3();
    if (V.keys.has('KeyW')) mv.add(f); if (V.keys.has('KeyS')) mv.sub(f);
    if (V.keys.has('KeyD')) mv.add(r); if (V.keys.has('KeyA')) mv.sub(r);
    if (V.keys.has('KeyE')) mv.y += 1; if (V.keys.has('KeyQ')) mv.y -= 1;
    if (mv.lengthSq()) { V.pivot.addScaledVector(mv.normalize(), sp); camUpdate(); }
  }
  if (V.viewHelper && V.viewHelper.animating) { V.viewHelper.update(dt); }
  else if (V.vhAnim) { V.vhAnim = false; camSyncFromCamera(); }
  if (V.viewHelper) V.viewHelper.center.copy(V.pivot);
  applyGizmoSettings();
  const codeOpen = S.tab !== 'scene' && S.tab !== 'game';
  if (S.playing && S.rt && !S.rt._ready) { /* still loading: don't run physics yet */ }
  else if (S.playing && S.rt) {
    S.rt.update(S.paused ? 0 : dt);
    if (S.paused && S.rt) S.rt.paused = true;
    if (!codeOpen) {
      if (S.tab === 'game') S.rt.render();
      else { Fizz.Sky.follow(S.rt.sky, V.camera, S.rt.scene); Fizz.Build.frameUpdate(S.rt.scene, V.camera, V.pivot); S.rt.renderer.render(S.rt.scene, V.camera); }
    }
    if ((now | 0) % 6 === 0) liveInspector();
  } else if (V.scene && !codeOpen && (now - (V.wakeAt || 0) < 1500 || now - (V.drawnAt || 0) > 400 || (V.flyHeld && V.flyHeld()) || (V.viewHelper && V.viewHelper.animating))) {
    V.drawnAt = now;
    Fizz.Sky.follow(V.sky, V.camera, V.scene);
    Fizz.Build.frameUpdate(V.scene, V.camera, V.pivot);
    const node = S.sel && V.nodes.get(S.sel);
    if (node && V.selBox) {
      const b = new THREE.Box3().setFromObject(node, true);
      V.selBox.visible = !b.isEmpty(); if (!b.isEmpty()) { V.selBox.box.copy(b.expandByScalar(0.03)); }
    } else if (V.selBox) V.selBox.visible = false;
    // the other selected things get their own boxes
    V.multiBoxes = V.multiBoxes || [];
    for (const b of V.multiBoxes) b.visible = false;
    multiIds().filter(id => id !== S.sel).slice(0, 200).forEach((id, i) => { const n = V.nodes.get(id); if (!n) return; let hb = V.multiBoxes[i]; if (!hb) { hb = new THREE.Box3Helper(new THREE.Box3(), new THREE.Color('#5cc8ff')); hb.userData.editorIcon = true; V.scene.add(hb); V.multiBoxes[i] = hb; } const bb = new THREE.Box3().setFromObject(n); if (!bb.isEmpty()) { hb.box.copy(bb.expandByScalar(0.03)); hb.visible = true; } });
    Fizz.Build.lightBudget(V.scene, V.camera);
    Fizz.Build.renderCulled(V.renderer, V.scene, V.camera);
    if (V.viewHelper) { V.renderer.autoClear = false; V.viewHelper.render(V.renderer); V.renderer.autoClear = true; }
  }
  const info = $('#vp-info');
  if (info && (now | 0) % 10 === 0) info.textContent = `${Math.round(V.fps)} fps · ${objs().length} objects`;
  requestAnimationFrame(frame);
}

/* =====================================================================
 * Selecting, adding, deleting objects
 * ===================================================================== */
/* ---------- 🖱️ multi-select: Ctrl/Shift+click, then every change copies to all of them */
let multiSnap = null, lastClicked = null;
const multiIds = () => (S.multi && S.multi.length > 1 ? S.multi.filter(id => byId(id)) : []);
function multiClick(id, e) {
  S.multi = S.multi || [];
  if (e && (e.ctrlKey || e.metaKey)) {
    if (S.multi.includes(id)) { S.multi = S.multi.filter(x => x !== id); select(S.multi.length ? S.multi[S.multi.length - 1] : null, true); }
    else { S.multi.push(id); select(id, true); }
  } else if (e && e.shiftKey && lastClicked && byId(lastClicked)) {
    const order = [...document.querySelectorAll('#tree .row[data-id]')].map(r => r.getAttribute('data-id'));
    const a = order.indexOf(lastClicked), b = order.indexOf(id);
    if (a >= 0 && b >= 0) { const [x, y] = a < b ? [a, b] : [b, a]; for (const k of order.slice(x, y + 1)) if (!S.multi.includes(k)) S.multi.push(k); }
    select(id, true);
  } else select(id);
  lastClicked = id;
}
// copy whatever changed on the main selected object to the others
function snapForMulti(o) { return JSON.stringify({ t: o.transform, c: o.components, a: o.active, g: o.tag }); }
function syncMulti() {
  const ids = multiIds(); if (!ids.length || !S.sel) { multiSnap = null; return; }
  const o = byId(S.sel); if (!o) return;
  if (!multiSnap) { multiSnap = snapForMulti(o); return; }
  const before = JSON.parse(multiSnap), now = { t: o.transform, c: o.components, a: o.active, g: o.tag };
  const others = ids.filter(id => id !== S.sel).map(byId).filter(Boolean);
  // position moves everyone by the same amount; rotation & scale set the axes you changed
  const dp = now.t.position.map((v, i) => v - before.t.position[i]);
  for (const x of others) {
    if (dp.some(v => Math.abs(v) > 1e-9) && !others.some(y => y.id === x.parent) && x.parent !== o.id) x.transform.position = x.transform.position.map((v, i) => Math.round((v + dp[i]) * 1000) / 1000);
    for (const k of ['rotation', 'scale']) now.t[k].forEach((v, i) => { if (Math.abs(v - before.t[k][i]) > 1e-9) x.transform[k][i] = v; });
    if (now.a !== before.a) x.active = now.a;
    if (now.g !== before.g) x.tag = now.g;
  }
  // parts: changed fields, added parts, removed parts (matched by type, in order)
  const byType = list => { const m = {}; for (const c of list) (m[c.type] = m[c.type] || []).push(c); return m; };
  const B = byType(before.c), N = byType(now.c);
  for (const x of others) {
    const X = byType(x.components);
    for (const type of Object.keys(N)) N[type].forEach((c, i) => {
      const was = (B[type] || [])[i];
      if (!was) { if (!(X[type] || [])[i]) x.components.push(JSON.parse(JSON.stringify(c))); return; }
      const tgt = (X[type] || [])[i]; if (!tgt) return;
      for (const key of Object.keys(c)) if (JSON.stringify(c[key]) !== JSON.stringify(was[key])) tgt[key] = JSON.parse(JSON.stringify(c[key]));
    });
    for (const type of Object.keys(B)) if ((B[type] || []).length > (N[type] || []).length) { const want = (N[type] || []).length; let seen = 0; x.components = x.components.filter(c => c.type !== type || seen++ < want); }
    refreshNode(x);
  }
  multiSnap = snapForMulti(o);
}
function select(id, keepMulti) {
  S.sel = id;
  if (!keepMulti) S.multi = id ? [id] : [];
  multiSnap = null;
  attachGizmo();
  renderTree(); renderInspector(); renderUIPreview();
}
function uniqueName(base) {
  const names = new Set(objs().map(o => o.name));
  if (!names.has(base)) return base;
  const stem = base.replace(/\s*\(\d+\)$/, '');
  for (let i = 1; ; i++) { const n = `${stem} (${i})`; if (!names.has(n)) return n; }
}
function insertObject(o, parent) {
  if (parent !== undefined) o.parent = parent;
  objs().push(o);
  buildNode(o); linkNode(o);
  return o;
}
const ADD = {
  cube: () => Fizz.newObject('Cube', [{ type: 'MeshRenderer', shape: 'cube', color: '#e9e2d6' }, 'Collider']),
  sphere: () => Fizz.newObject('Sphere', [{ type: 'MeshRenderer', shape: 'sphere', color: '#5cc8ff' }, 'Collider']),
  cylinder: () => Fizz.newObject('Cylinder', [{ type: 'MeshRenderer', shape: 'cylinder', color: '#ffd23f' }, 'Collider']),
  capsule: () => Fizz.newObject('Capsule', [{ type: 'MeshRenderer', shape: 'capsule', color: '#c58bff' }, 'Collider']),
  plane: () => Fizz.newObject('Plane', [{ type: 'MeshRenderer', shape: 'plane', color: '#8fcf6b' }, 'Collider'], { scale: [10, 1, 10] }),
  ramp: () => Fizz.newObject('Ramp', [{ type: 'MeshRenderer', shape: 'ramp', color: '#ff9d2e' }, 'Collider'], { scale: [2, 1, 3] }),
  cone: () => Fizz.newObject('Cone', [{ type: 'MeshRenderer', shape: 'cone', color: '#ff4f5a' }, 'Collider']),
  torus: () => Fizz.newObject('Ring', [{ type: 'MeshRenderer', shape: 'torus', color: '#ffd23f' }, 'Collider']),
  empty: () => Fizz.newObject('Empty', []),
  physbox: () => Fizz.newObject('Physics Box', [{ type: 'MeshRenderer', shape: 'cube', color: '#c58b4e', pattern: 'planks' }, 'Collider', 'Rigidbody']),
  ball: () => Fizz.newObject('Ball', [{ type: 'MeshRenderer', shape: 'sphere', color: '#ff4f5a', style: 'shiny' }, 'Collider', { type: 'Rigidbody', bounciness: 0.7 }], { scale: [0.8, 0.8, 0.8] }),
  trigger: () => Fizz.newObject('Trigger Zone', [{ type: 'MeshRenderer', shape: 'cube', color: '#7dff8a', style: 'glass' }, { type: 'Collider', isTrigger: true }], { scale: [3, 2, 3] }),
  player: () => {
    const p = Fizz.newObject('Player', [{ type: 'MeshRenderer', shape: 'capsule', color: '#ff4f5a', style: 'toon' }, 'PlayerController']);
    p.tag = 'Player';
    return p;
  },
  sun: () => Fizz.newObject('Sun', [{ type: 'Light', kind: 'sun' }], { rotation: [50, 35, 0] }),
  point: () => Fizz.newObject('Point Light', [{ type: 'Light', kind: 'point', color: '#ffe2b0' }]),
  spot: () => Fizz.newObject('Spot Light', [{ type: 'Light', kind: 'spot', color: '#ffffff' }], { rotation: [60, 0, 0] }),
  camera: () => Fizz.newObject('Main Camera', [{ type: 'Camera' }], { rotation: [15, 0, 0] }),
  uitext: () => Fizz.newObject('ScoreText', [{ type: 'UIText' }]),
  uibutton: () => Fizz.newObject('Button', [{ type: 'UIButton' }]),
  uiimage: () => Fizz.newObject('Picture', [{ type: 'UIImage' }]),
  uibar: () => Fizz.newObject('Health Bar', [{ type: 'UIBar' }]),
  uipanel: () => Fizz.newObject('Panel', [{ type: 'UIPanel' }]),
  path: () => Fizz.newObject('Path', [{ type: 'Path' }]),
};
function addObject(kind, opts) {
  if (S.playing) return toast('Stop the game first to add things.');
  const o = ADD[kind]();
  o.name = uniqueName(o.name);
  const isUI = isUIObj(o);
  if (!isUI && !(opts && opts.keepPos)) {
    const sp = spawnPoint();
    const mr = U.comp(o, 'MeshRenderer');
    if (mr) sp[1] = Math.max(sp[1], (o.transform.scale[1] || 1) * (mr.shape === 'capsule' ? 1 : mr.shape === 'plane' ? 0 : 0.5));
    if (U.comp(o, 'Light') && U.comp(o, 'Light').kind !== 'sun') sp[1] += 3;
    if (U.comp(o, 'Camera')) sp[1] += 3;
    o.transform.position = sp;
  }
  insertObject(o, opts && opts.parent !== undefined ? opts.parent : null);
  if (kind === 'player') {
    const eye = (n, x) => insertObject(Fizz.newObject(n, [{ type: 'MeshRenderer', shape: 'sphere', color: '#ffffff' }], { position: [x, 0.55, 0.42], scale: [0.18, 0.22, 0.12] }), o.id);
    eye('Eye L', -0.2); eye('Eye R', 0.2);
    if (objs().filter(x => U.comp(x, 'PlayerController')).length > 1) toast('There is already a Player. Only the first one gets controlled.', true);
  }
  select(o.id); commit();
  return o;
}
function deleteSelected() {
  if (S.playing || !S.sel) return;
  const picked = multiIds().length ? multiIds() : [S.sel], kill = new Set(picked);
  let grew = true;
  while (grew) { grew = false; for (const o of objs()) if (o.parent && kill.has(o.parent) && !kill.has(o.id)) { kill.add(o.id); grew = true; } }
  const name = byId(S.sel).name;
  scene().objects = objs().filter(o => !kill.has(o.id));
  for (const id of kill) { const n = V.nodes.get(id); if (n && n.parent) n.parent.remove(n); V.nodes.delete(id); }
  S.sel = null; S.multi = []; multiSnap = null; attachGizmo(); renderAll(); commit();
  toast(picked.length > 1 ? `Deleted ${picked.length} things (Ctrl+Z to undo)` : `Deleted ${name} (Ctrl+Z to undo)`);
}
function cloneSubtree(rootId, list) {
  list = list || objs();
  const out = [], queue = [rootId];
  while (queue.length) { const id = queue.shift(); const o = list.find(x => x.id === id); if (!o) continue; out.push(o); for (const c of list) if (c.parent === id) queue.push(c.id); }
  const ids = new Map(out.map(o => [o.id, U.id('o')]));
  return out.map(o => { const c = U.clone(o); c.id = ids.get(o.id); c.parent = o.id === rootId ? o.parent : ids.get(o.parent); return c; });
}
function duplicateSelected() {
  if (S.playing || !S.sel) return;
  const many = multiIds().filter(id => { const x = byId(id); return !(x.parent && multiIds().includes(x.parent)); });
  if (many.length > 1) {
    const made = [];
    for (const id of many) { const copies = cloneSubtree(id); copies[0].name = uniqueName(copies[0].name); const p = copies[0].transform.position; copies[0].transform.position = p.slice(); scene().objects.push(...copies); for (const c of copies) buildNode(c); for (const c of copies) linkNode(c); made.push(copies[0].id); }
    S.multi = made; select(made[made.length - 1], true); commit(); toast('Duplicated ' + made.length + ' things'); return;
  }
  const copies = cloneSubtree(S.sel);
  copies[0].name = uniqueName(copies[0].name);
  const p = copies[0].transform.position; copies[0].transform.position = p.slice();
  const idx = objs().indexOf(byId(S.sel));
  scene().objects.splice(idx + 1, 0, ...copies);
  for (const c of copies) buildNode(c);
  for (const c of copies) linkNode(c);
  select(copies[0].id); commit();
}
function copySel() { if (S.sel) { S.clipboard = cloneSubtree(S.sel); toast('Copied ' + byId(S.sel).name); } }
function pasteSel() {
  if (!S.clipboard || S.playing) return;
  const ids = new Map(S.clipboard.map(o => [o.id, U.id('o')]));
  const copies = S.clipboard.map((o, i) => { const c = U.clone(o); c.id = ids.get(o.id); c.parent = i === 0 ? null : ids.get(o.parent); return c; });
  copies[0].name = uniqueName(copies[0].name);
  copies[0].transform.position = spawnPoint();
  for (const c of copies) { objs().push(c); buildNode(c); }
  for (const c of copies) linkNode(c);
  select(copies[0].id); commit();
}
function makePrefab(id) {
  const copies = cloneSubtree(id);
  copies[0].parent = null;
  const name = byId(id).name;
  S.project.prefabs = S.project.prefabs || [];
  S.project.prefabs.push({ id: U.id('pf'), name, objects: copies });
  commit(); renderBottom(); toast(`Made a prefab: ${name}. Use spawn("${name}") or drag it from the Project panel.`);
}
function addPrefab(pfId, at) {
  const pf = (S.project.prefabs || []).find(p => p.id === pfId);
  if (!pf || S.playing) return;
  const rootId = pf.objects.find(o => !o.parent).id;
  const copies = cloneSubtree(rootId, pf.objects);
  copies[0].parent = null; copies[0].active = true;
  copies[0].name = uniqueName(copies[0].name);
  if (at) copies[0].transform.position = [at.x, Math.max(at.y, 0) + 0.5, at.z].map(v => Math.round(v * 100) / 100);
  for (const c of copies) { objs().push(c); buildNode(c); }
  for (const c of copies) linkNode(c);
  select(copies[0].id); commit();
}
function addModelObject(assetId, at) {
  const a = Fizz.Assets.find(assetId);
  if (!a || S.playing) return;
  const o = Fizz.newObject(uniqueName(a.name.replace(/\.[a-z0-9]+$/i, '')), [{ type: 'MeshRenderer', shape: 'model', model: assetId, color: '#ffffff' }, { type: 'Collider', shape: 'box' }]);
  const p = at || V.pivot;
  o.transform.position = [p.x, Math.max(0, p.y), p.z].map(v => Math.round(v * 100) / 100);
  insertObject(o, null);
  Fizz.Assets.loadModel(assetId).then(tpl => {
    const node = V.nodes.get(o.id);
    if (tpl && node) { const yMin = tpl.center.y - tpl.size.y / 2; o.transform.position[1] = Math.round((o.transform.position[1] - yMin) * 100) / 100; refreshNode(o); renderInspector(); }
    if (tpl && tpl.animations && tpl.animations.length) { const mr = U.comp(o, 'MeshRenderer'); mr.animation = tpl.animations[0].name; refreshNode(o); renderInspector(); }
  }).catch(() => {});
  select(o.id); commit();
}
function attachScript(objId, scriptId) {
  const o = byId(objId); if (!o || S.playing) return;
  o.components.push({ type: 'Script', script: scriptId, vars: {} });
  select(objId); commit(); toast(`Added ${scriptById(scriptId).name} to ${o.name}`);
}
function applyTexture(objId, texId) {
  const o = byId(objId); if (!o) return;
  const mr = U.comp(o, 'MeshRenderer'); if (!mr) return toast('That object has no Shape to put a picture on.', true);
  mr.texture = texId; mr.pattern = 'none'; if (mr.color === '#e9e2d6') mr.color = '#ffffff';
  refreshNode(o); select(objId); commit();
}

/* =====================================================================
 * Hierarchy panel
 * ===================================================================== */
function objIcon(o) {
  const mr = U.comp(o, 'MeshRenderer'), lc = U.comp(o, 'Light');
  if (U.comp(o, 'PlayerController')) return 'player';
  if (U.comp(o, 'UIText')) return 'text';
  if (U.comp(o, 'UIButton')) return 'button';
  if (lc) return lc.kind === 'sun' ? 'sun' : lc.kind === 'spot' ? 'spot' : 'bulb';
  if (U.comp(o, 'Camera')) return 'camera';
  if (mr) return mr.shape === 'model' ? 'model' : (['cube', 'sphere', 'cylinder', 'capsule', 'plane', 'cone', 'ramp', 'torus'].includes(mr.shape) ? mr.shape : 'cube');
  return 'empty';
}
let dragId = null;
function renderTree() {
  const tree = $('#tree');
  if (!tree || !S.project) return;
  const q = ($('#hier-search').value || '').trim().toLowerCase();
  tree.innerHTML = '';
  tree.appendChild(h('div', { class: 'hier-scene' }, icon('scene'), scene().name));
  // children of every object, worked out once (big scenes used to rescan the whole list for every object)
  const kidsOf = new Map();
  for (const o of objs()) { const k = o.parent || null; let l = kidsOf.get(k); if (!l) kidsOf.set(k, l = []); l.push(o); }
  const rows = [];
  const walk = (parentId, depth) => {
    for (const o of kidsOf.get(parentId) || []) {
      const kids = kidsOf.get(o.id) || [];
      const match = !q || o.name.toLowerCase().includes(q);
      if (match) rows.push({ o, depth: q ? 0 : depth, kids: kids.length });
      if (kids.length && (q || !S.collapsed.has(o.id))) walk(o.id, depth + 1);
    }
  };
  walk(null, 0);
  if (!rows.length) tree.appendChild(h('div', { class: 'empty-note', text: q ? 'Nothing matches.' : 'This scene is empty. Click + to add something.' }));
  if (rows.length <= 300) { for (const r of rows) tree.appendChild(treeRow(r.o, r.depth, r.kids)); return; }
  // big scenes: only the rows you can see are made, the rest appear as you scroll
  const RH = 26, box = h('div', { class: 'tree-virt', style: { position: 'relative', height: rows.length * RH + 'px' } });
  tree.appendChild(box);
  V.treeVirt = { rows, box, RH, from: -1, to: -1 };
  if (!tree._virtScroll) { tree._virtScroll = true; tree.addEventListener('scroll', () => { if (V.treeVirt && V.treeVirt.box.isConnected) drawTreeWindow(); }, { passive: true }); }
  drawTreeWindow(true);
}
function drawTreeWindow(force) {
  const tree = $('#tree'), T = V.treeVirt; if (!tree || !T) return;
  const top = tree.scrollTop - T.box.offsetTop, from = Math.max(0, Math.floor(top / T.RH) - 15), to = Math.min(T.rows.length, Math.ceil((top + tree.clientHeight) / T.RH) + 15);
  if (!force && from === T.from && to === T.to) return;
  T.from = from; T.to = to; T.box.innerHTML = '';
  for (let i = from; i < to; i++) { const r = T.rows[i], row = treeRow(r.o, r.depth, r.kids); row.style.position = 'absolute'; row.style.left = '0'; row.style.right = '0'; row.style.top = (i * T.RH) + 'px'; T.box.appendChild(row); }
}
function treeRow(o, depth, kids) {
    const scripts = o.components.filter(c => c.type === 'Script').length;
    const row = h('div', { class: 'row' + (S.sel === o.id || (S.multi && S.multi.length > 1 && S.multi.includes(o.id)) ? ' sel' : '') + (o.active === false ? ' inactive' : '') + (S.collapsed.has(o.id) ? ' closed' : ''), draggable: 'true', style: { paddingLeft: (6 + depth * 14) + 'px' }, 'data-id': o.id },
      kids ? h('button', { class: 'tw', title: 'Show or hide children', onclick: e => { e.stopPropagation(); S.collapsed.has(o.id) ? S.collapsed.delete(o.id) : S.collapsed.add(o.id); renderTree(); } }, icon('chev')) : h('span', { class: 'tw' }),
      icon(objIcon(o), 'ic'), h('span', { class: 'name', text: o.name }), scripts ? h('span', { class: 'badge', text: 'code' }) : null);
    row.addEventListener('click', e => multiClick(o.id, e));
    row.addEventListener('dblclick', () => startRename(row, o));
    row.addEventListener('contextmenu', e => { e.preventDefault(); select(o.id); showMenu({ x: e.clientX, y: e.clientY }, objectMenu(o)); });
    row.addEventListener('dragstart', e => { dragId = o.id; e.dataTransfer.setData('text/fizz-obj', o.id); e.dataTransfer.effectAllowed = 'move'; });
    row.addEventListener('dragover', e => {
      e.preventDefault();
      const r = row.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
      row.classList.remove('drop-in', 'drop-before', 'drop-after');
      row.classList.add(y < 0.25 ? 'drop-before' : y > 0.75 ? 'drop-after' : 'drop-in');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drop-in', 'drop-before', 'drop-after'));
    row.addEventListener('drop', e => {
      e.preventDefault(); e.stopPropagation();
      const mode = row.classList.contains('drop-before') ? 'before' : row.classList.contains('drop-after') ? 'after' : 'in';
      row.classList.remove('drop-in', 'drop-before', 'drop-after');
      const asset = e.dataTransfer.getData('text/fizz-asset');
      if (asset) { const [k, id] = asset.split(':'); if (k === 'script') attachScript(o.id, id); else if (k === 'texture') applyTexture(o.id, id); return; }
      if (dragId) moveObject(dragId, o.id, mode);
    });
    return row;
}
function wireTreeDrop() {
  const tree = $('#tree');
  tree.addEventListener('dragover', e => e.preventDefault());
  tree.addEventListener('drop', e => {
    if (e.target.closest('.row')) return;
    e.preventDefault();
    const asset = e.dataTransfer.getData('text/fizz-asset');
    if (asset) { const [k, id] = asset.split(':'); if (k === 'model') addModelObject(id); if (k === 'prefab') addPrefab(id); return; }
    if (dragId) moveObject(dragId, null, 'in');
  });
}
function moveObject(id, targetId, mode) {
  if (S.playing || id === targetId) return;
  const o = byId(id);
  if (!o) return;
  if (targetId) { let p = byId(targetId); while (p) { if (p.id === id) return toast('An object can\'t go inside its own child.', true); p = p.parent ? byId(p.parent) : null; } }
  const node = V.nodes.get(id);
  const wpos = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  node.updateWorldMatrix(true, false); node.matrixWorld.decompose(wpos, wq, ws);
  const newParent = mode === 'in' ? targetId : (byId(targetId) ? byId(targetId).parent || null : null);
  o.parent = newParent || null;
  const list = objs();
  list.splice(list.indexOf(o), 1);
  if (mode === 'in' || !targetId) list.push(o);
  else { const ti = list.indexOf(byId(targetId)); list.splice(mode === 'before' ? ti : ti + 1, 0, o); }
  // keep it where it is in the world
  const pn = newParent ? V.nodes.get(newParent) : null;
  const m = new THREE.Matrix4().compose(wpos, wq, ws);
  if (pn) { pn.updateWorldMatrix(true, false); m.premultiply(pn.matrixWorld.clone().invert()); }
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  m.decompose(p, q, s);
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  const r = n => Math.round(n * 1000) / 1000;
  o.transform = { position: p.toArray().map(r), rotation: [e.x * R2D, e.y * R2D, e.z * R2D].map(v => Math.round(v * 100) / 100), scale: s.toArray().map(r) };
  rebuildScene(); renderTree(); renderInspector(); commit();
}
function startRename(row, o) {
  const nm = row.querySelector('.name');
  const inp = h('input', { class: 'rename', value: o.name });
  nm.replaceWith(inp); inp.focus(); inp.select();
  const done = ok => { if (ok && inp.value.trim()) { o.name = inp.value.trim(); refreshNode(o, true); commit(); } renderTree(); renderInspector(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
  inp.addEventListener('blur', () => done(true));
}
function objectMenu(o) {
  return [
    { label: 'Rename', icon: 'text', shortcut: 'F2', action: () => { const row = $(`.row[data-id="${o.id}"]`); if (row) startRename(row, o); } },
    { label: 'Duplicate', icon: 'copy', shortcut: 'Ctrl+D', action: duplicateSelected },
    { label: 'Focus', icon: 'search', shortcut: 'F', action: focusSelected },
    { label: o.active === false ? 'Show (make active)' : 'Hide (make inactive)', icon: 'eye', action: () => { o.active = o.active === false; refreshNode(o); renderAll(); commit(); } },
    { sep: true },
    { label: 'Add child', icon: 'plus', submenu: addMenuItems(o.id) },
    ...(isModelObj(o) && cutBoxOf(o) ? [{ label: 'Cut out what\'s in the Cut Box', icon: 'model', desc: 'Turns everything inside the red box into its own object', action: () => cutBoxApply(o) }] : []),
    ...(isModelObj(o) && String(U.comp(o, 'MeshRenderer').model).includes('::') ? [{ label: 'Undo all cuts', icon: 'undo', desc: 'Put the model back together', action: () => undoCuts(o) }] : []),
    ...(isModelObj(o) && window.Fizz.ModelEdit && Fizz.ModelEdit.canEdit(o) ? [{ label: 'Edit parts (Blender-style)…', icon: 'model', desc: 'Click, paint or box-select bits of the model to delete or separate them', action: () => Fizz.ModelEdit.open(o) }] : []),
    ...(isModelObj(o) ? [{ label: 'Add a Cut Box', icon: 'cube', desc: 'Cut a door or any piece out of a solid model', action: () => cutBoxStart(o) }] : []),
    ...(window.Fizz.Tools4 && !S.playing ? Fizz.Tools4.menuFor(o) : []),
    ...(window.Fizz.Tools3 && !S.playing ? Fizz.Tools3.menuFor(o) : []),
    ...(isModelObj(o) ? [{ label: 'Break into parts…', icon: 'model', desc: 'Pull out a door, window or any piece as its own object', action: () => breakApart(o) }] : []),
    { label: 'Make prefab', icon: 'prefab', desc: 'Save a copy you can spawn from code', action: () => makePrefab(o.id) },
    { label: 'Put in Backpack', icon: 'folder', desc: 'Keep a copy you can use in any project', action: () => putInBackpack(o.id) },
    { label: 'Move to top level', icon: 'chevr', disabled: !o.parent, action: () => moveObject(o.id, null, 'in') },
    { sep: true },
    { label: 'Delete', icon: 'trash', shortcut: 'Del', action: deleteSelected }
  ];
}
function isModelObj(o) { const mr = U.comp(o, 'MeshRenderer'); return !!(mr && mr.shape === 'model' && mr.model && !String(mr.model).split('::')[1]?.match(/^[^-]/)); }
/* Break a model into its pieces: each chosen piece becomes its own child object (so a door can get the Door component). */
async function breakApart(o) {
  const mr = U.comp(o, 'MeshRenderer'); if (!mr || S.playing) return;
  const [base, spec0] = String(mr.model).split('::');
  const removed = spec0 && spec0[0] === '-' ? spec0.slice(1).split(',').filter(Boolean) : [];
  let tpl; try { tpl = await Fizz.Assets.loadModel(base); } catch (e) { toast('That model hasn\'t loaded', true); return; }
  if (tpl.skinned) { toast('Animated characters can\'t be broken into parts', true); return; }
  const parts = Fizz.Assets.modelParts(tpl).filter(p => !removed.includes(p.path));
  if (parts.length < 2) {
    if (await confirmBox(removed.length ? 'No more separate parts' : 'This model is one solid piece', 'No problem: Fizz will add a red Cut Box. Move and resize it so it covers the door (or any piece), then right-click "' + o.name + '" and choose "Cut out what\'s in the Cut Box".', 'Add a Cut Box')) cutBoxStart(o);
    return;
  }
  const search = h('input', { class: 'in', placeholder: 'Search parts, e.g. door', style: { marginBottom: '8px' } });
  const checks = [];
  const list = h('div', { style: { maxHeight: '320px', overflow: 'auto', display: 'grid', gap: '4px' } }, parts.map(p => {
    const cb = h('input', { type: 'checkbox' }); if (/door|gate|window|lid|drawer|hatch/i.test(p.name)) cb.checked = true;
    checks.push({ cb, p });
    return h('label', { style: { display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer' }, 'data-n': p.name.toLowerCase() }, cb, h('span', { text: p.name }));
  }));
  search.addEventListener('input', () => { const q = search.value.toLowerCase(); Array.from(list.children).forEach(l => { l.style.display = l.dataset.n.includes(q) ? '' : 'none'; }); });
  const r = await modal('Break "' + o.name + '" into parts', 'Tick the pieces to pull out. Each one becomes its own object inside "' + o.name + '", so you can move it or add a Door component to it. Doors, gates and windows are ticked for you.', [{ label: 'Cancel', value: null }, { label: 'Pull out all', value: 'all' }, { label: 'Pull out ticked', value: 'ok', primary: true }], h('div', {}, search, list));
  if (!r) return;
  const chosen = r === 'all' ? parts : checks.filter(x => x.cb.checked).map(x => x.p);
  if (!chosen.length) { toast('Tick at least one part', true); return; }
  const made = [];
  for (const p of chosen) {
    const pt = Fizz.Assets.modelSync(base + '::' + p.path); if (!pt) continue;
    const c = Fizz.newObject(uniqueName(p.name), [{ type: 'MeshRenderer', shape: 'model', model: base + '::' + p.path, color: mr.color || '#ffffff' }, { type: 'Collider', shape: 'box' }]);
    const pc = pt.partCenter || { x: 0, y: 0, z: 0 };
    c.transform.position = [pc.x, pc.y, pc.z].map(v => Math.round(v * 1000) / 1000);
    insertObject(c, o.id); made.push(c);
  }
  mr.model = base + '::-' + removed.concat(chosen.map(p => p.path)).join(',');
  const col = U.comp(o, 'Collider');
  if (col && !U.comp(o, 'Rigidbody') && col.shape !== 'mesh') col.shape = 'mesh';
  refreshNode(o); renderAll(); if (made[0]) select(made[0].id); commit();
  toast(`Pulled out ${made.length} part${made.length === 1 ? '' : 's'}. Select one and Add component › Door to make it open.`);
}
function cutBoxOf(o) { return objs().find(x => x.parent === o.id && /^Cut Box/.test(x.name)) || null; }
function cutBoxStart(o) {
  if (S.playing) return;
  const old = cutBoxOf(o); if (old) { select(old.id); toast('Move and resize the red Cut Box so it covers the piece'); return; }
  const mr = U.comp(o, 'MeshRenderer'); const tpl = Fizz.Assets.modelSync(mr.model);
  const ps = o.transform.scale.map(v => Math.abs(+v) || 1);
  const size = tpl ? tpl.size : { x: 4, y: 3, z: 4 }, ctr = tpl ? tpl.center : { x: 0, y: 1.5, z: 0 };
  const want = [1.1, Math.min(2.2, size.y * ps[1] * 0.9), 0.6];
  const sc = want.map((v, i) => Math.round(v / ps[i] * 1000) / 1000);
  const pos = [ctr.x, ctr.y - size.y / 2 + sc[1] / 2, ctr.z + size.z / 2].map(v => Math.round(v * 1000) / 1000);
  const c = Fizz.newObject('Cut Box', [{ type: 'MeshRenderer', shape: 'cube', color: '#ff4f5a', style: 'glass', opacity: 0.45 }], { position: pos, scale: sc });
  insertObject(c, o.id); renderAll(); select(c.id); commit();
  toast('Move and resize the red Cut Box so it covers the door. Then right-click "' + o.name + '" › Cut out what\'s in the Cut Box');
}
async function cutBoxApply(o, forceStyle) {
  if (S.playing) return;
  const cb = cutBoxOf(o); if (!cb) { cutBoxStart(o); return; }
  const style = forceStyle || await modal('How should it cut?', 'Slice: cuts straight through everything inside the red box, walls too, so you get a clean hole. Grab: takes whole pieces that are mostly inside the box (best when the door is already a separate shape).', [{ label: 'Cancel', value: null }, { label: 'Grab whole pieces', value: 'b' }, { label: 'Slice through', value: 's', primary: true }]);
  if (!style) return;
  const mr = U.comp(o, 'MeshRenderer'); const [base, spec0] = String(mr.model).split('::');
  const p = cb.transform.position.map(Number), sc = cb.transform.scale.map(v => Math.abs(+v) || 1), rot = (cb.transform.rotation || [0, 0, 0]).map(v => +v || 0);
  const r3 = v => Math.round(v * 1000) / 1000;
  const tok = style + '(' + [p[0] - sc[0] / 2, p[1] - sc[1] / 2, p[2] - sc[2] / 2, p[0] + sc[0] / 2, p[1] + sc[1] / 2, p[2] + sc[2] / 2].map(r3).join(' ') + (rot.some(v => v) ? ' ' + rot.map(r3).join(' ') : '') + ')';
  const prev = spec0 && spec0[0] === '-' ? spec0.slice(1) : '';
  // the new piece comes from the model as it is now, so earlier cuts stay out of it
  const pieceId = base + '::' + tok + (prev ? '!' + prev : '');
  const pt = Fizz.Assets.modelSync(pieceId);
  if (!pt) { toast('Nothing of the model is inside the red box. Move it over the part you want and try again.', true); return; }
  const n = objs().filter(x => x.parent === o.id && /^Piece/.test(x.name)).length;
  const c = Fizz.newObject(uniqueName(n ? 'Piece ' + (n + 1) : 'Piece'), [{ type: 'MeshRenderer', shape: 'model', model: pieceId, color: mr.color || '#ffffff' }, { type: 'Collider', shape: 'box' }]);
  const pc = pt.partCenter || { x: 0, y: 0, z: 0 };
  c.transform.position = [pc.x, pc.y, pc.z].map(r3);
  scene().objects = objs().filter(x => x.id !== cb.id); const nd = V.nodes.get(cb.id); if (nd && nd.parent) nd.parent.remove(nd); V.nodes.delete(cb.id);
  insertObject(c, o.id);
  mr.model = base + '::-' + (prev ? prev + ',' : '') + tok;
  const col = U.comp(o, 'Collider'); if (col && !U.comp(o, 'Rigidbody') && col.shape !== 'mesh') col.shape = 'mesh';
  refreshNode(o); renderAll(); select(c.id); commit();
  toast('Cut out "' + c.name + '". Want another cut? Right-click "' + o.name + '" › Add a Cut Box again.');
}
/* Put the model back whole: removes all cuts and the pieces made from it. */
async function undoCuts(o) {
  const mr = U.comp(o, 'MeshRenderer'); if (!mr || S.playing) return;
  const base = String(mr.model).split('::')[0];
  if (!(await confirmBox('Put "' + o.name + '" back together?', 'All cuts are undone and the pieces cut from it (and the Cut Box) are deleted.', 'Undo all cuts'))) return;
  const kill = new Set(objs().filter(x => x.parent === o.id && (/^Cut Box/.test(x.name) || ((U.comp(x, 'MeshRenderer') || {}).model || '').startsWith(base + '::'))).map(x => x.id));
  let grew = true; while (grew) { grew = false; for (const x of objs()) if (x.parent && kill.has(x.parent) && !kill.has(x.id)) { kill.add(x.id); grew = true; } }
  scene().objects = objs().filter(x => !kill.has(x.id));
  for (const id of kill) { const nd = V.nodes.get(id); if (nd && nd.parent) nd.parent.remove(nd); V.nodes.delete(id); }
  mr.model = base; refreshNode(o); renderAll(); select(o.id); commit(); toast('"' + o.name + '" is whole again');
}
function addMenuItems(parent) {
  const A = (label, kind, ic, desc) => ({ label, icon: ic, desc, action: () => { const o = addObject(kind, { parent }); if (parent && o) { o.transform.position = [0, 1, 0]; refreshNode(o); select(o.id); } } });
  return [
    { head: 'Shapes' },
    A('Cube', 'cube', 'cube'), A('Sphere', 'sphere', 'sphere'), A('Cylinder', 'cylinder', 'cylinder'), A('Capsule', 'capsule', 'capsule'), A('Plane', 'plane', 'plane'), A('Ramp', 'ramp', 'ramp'), A('Cone', 'cone', 'cone'), A('Ring', 'torus', 'torus'),
    { head: 'Gameplay' },
    A('Player', 'player', 'player', 'Walks, jumps and looks around'), A('Physics Box', 'physbox', 'physics', 'A crate that falls and tumbles'), A('Bouncy Ball', 'ball', 'sphere', 'A ball with physics'), A('Trigger Zone', 'trigger', 'collider', 'Notices touches but isn\'t solid'), A('Empty', 'empty', 'empty', 'An invisible holder for grouping'),
    { head: 'Lights & camera' },
    A('Sun', 'sun', 'sun'), A('Point Light', 'point', 'bulb'), A('Spot Light', 'spot', 'spot'), A('Camera', 'camera', 'camera'),
    { head: 'Screen (UI)' },
    { label: 'Custom cursor', icon: '🖱️', desc: 'Your own picture as the mouse pointer', action: () => { insertList([Fizz.newObject('Custom Cursor', [{ type: 'CustomCursor' }], {})], parent); } },
    A('UI Text', 'uitext', 'text', 'Words on the screen, like a score'), A('UI Button', 'uibutton', 'button'), A('UI Image', 'uiimage', 'image', 'A picture on the screen'), A('UI Bar', 'uibar', 'shape', 'Health, energy or progress'), A('UI Panel', 'uipanel', 'shape', 'A box for menus'),
    { head: 'Ready-made' },
    { label: 'Asset Library…', icon: 'sparkle', desc: 'Doors, keys, TVs, cars, lockers, fire, elevators, chess…', action: () => openLibrary(parent) },
    { label: 'Characters', icon: 'player', desc: 'People, monsters and animals that can walk, run, dance and talk', submenu: characterMenu(parent) },
    { label: 'Starter packs', icon: '🧩', desc: 'Add explosions, ragdolls, cars, a helicopter, a main menu… into THIS game', submenu: starterPackMenu() },
    { label: 'From your Backpack…', icon: 'folder', desc: 'Things you saved to use in any project', action: () => { S.btab = 'backpack'; renderBottom(); } },
    { head: 'Pictures and video' },
    { label: '2D object (faces you)…', icon: 'image', desc: 'Upload a picture. The background can be removed', action: () => pictureObject('sprite', parent) },
    { label: 'Flat picture…', icon: 'image', desc: 'A poster, sign or painting', action: () => pictureObject('image', parent) },
    { label: '3D from a picture…', icon: 'cube', desc: 'Turns a drawing into a thick 3D object', action: () => pictureObject('pixel3d', parent) },
    { label: 'Video screen…', icon: 'grid', desc: 'A TV that plays a video you upload', action: () => videoScreen(parent) },
    { head: 'Movement' },
    A('Path', 'path', 'ramp', 'A line of points for movers and patrols')
  ];
}
function starterPackMenu() {
  const packs = (Fizz.Templates && Fizz.Templates.packs) || [];
  return packs.map(pk => ({ label: pk.icon + '  ' + pk.name, desc: pk.blurb, action: () => addStarterPack(pk) }));
}
/** Put a starter pack's objects and scripts into the open game. Skips things you already have (camera, sun, ground, Starter World);
 *  if you already have a Player, it gets the pack's player parts (like ragdolls) instead of a second player. */
function addStarterPack(pk) {
  if (S.playing) { toast('Stop the game first to add things.'); return; }
  const p = pk.build(), sc = p.scenes.find(x => x.id === p.startScene) || p.scenes[0], have = objs();
  const C = (o, t) => U.comp(o, t), myPlayer = have.find(x => C(x, 'PlayerController'));
  const has = { cam: have.some(x => C(x, 'Camera')), sun: have.some(x => (C(x, 'Light') || {}).kind === 'sun'), world: have.some(x => C(x, 'StarterWorld')) };
  const skip = new Set();
  for (const o of sc.objects) {
    if (o.parent) continue;
    if ((has.cam && C(o, 'Camera')) || (has.sun && (C(o, 'Light') || {}).kind === 'sun') || (has.world && C(o, 'StarterWorld')) || (have.length > 2 && /^(Ground|Floor|Grass)$/i.test(o.name))) skip.add(o.id);
    if (myPlayer && C(o, 'PlayerController')) {
      skip.add(o.id);
      const keep = new Set(['PlayerController', 'MeshRenderer', 'Collider', 'Rigidbody', 'Script', 'Animator']);
      for (const c of o.components) if (!keep.has(c.type) && !C(myPlayer, c.type)) myPlayer.components.push(JSON.parse(JSON.stringify(c)));
      refreshNode(myPlayer);
    }
  }
  let grew = true; while (grew) { grew = false; for (const o of sc.objects) if (o.parent && skip.has(o.parent) && !skip.has(o.id)) { skip.add(o.id); grew = true; } }
  const list = sc.objects.filter(o => !skip.has(o.id));
  for (const s of p.scripts) { s.name = pk.name + ' · ' + s.name; S.project.scripts.push(s); }
  if (list.length) insertList(list, null); else { renderAll(); commit(); }
  toast('🧩 Added the ' + pk.name + ' pack! Its objects are in front of the camera' + (myPlayer ? ', and your Player got its parts.' : '.'));
}
function characterMenu(parent) {
  if (!Fizz.Library) return [];
  return Fizz.Library.characters.map(ch => ({ label: ch.icon + '  ' + ch.name, submenu: [
    { label: 'As the player', icon: 'player', desc: 'You control it (third person)', action: () => addCharacter(ch.id, 'player', parent) },
    { label: 'As a talking NPC', icon: 'text', desc: 'Press E to talk', action: () => addCharacter(ch.id, 'npc', parent) },
    { label: 'As a monster that chases', icon: 'error', desc: 'Patrols, sees you, chases, catches', action: () => addCharacter(ch.id, 'monster', parent) },
    { label: 'Wandering around', icon: 'move', action: () => addCharacter(ch.id, 'wander', parent) },
    { label: 'Just standing', icon: 'empty', action: () => addCharacter(ch.id, 'still', parent) }] }));
}
function addCharacter(id, as, parent) {
  if (as === 'player' && objs().some(x => U.comp(x, 'PlayerController'))) toast('There is already a Player. Remove the old one, or only the first gets controlled.', true);
  const list = Fizz.Library.characterObjects(id, { as });
  insertList(list, parent);
}
/** Add a list of objects (the first is the main one) at the spot in front of the camera. */
function insertList(list, parent, opts) {
  if (S.playing) { toast('Stop the game first to add things.'); return null; }
  if (!list || !list.length) return null;
  const root = list[0], tops = list.filter(o => !o.parent);
  if (!(opts && opts.keepPos)) {
    const sp = parent ? [0, 0, 0] : spawnPoint();
    const dx = sp[0] - root.transform.position[0], dz = sp[2] - root.transform.position[2], dy = parent ? 0 : Math.max(0, sp[1]);
    for (const t of tops) { t.transform.position = [t.transform.position[0] + dx, t.transform.position[1] + dy, t.transform.position[2] + dz].map(v => Math.round(v * 100) / 100); }
  }
  for (const t of tops) { t.name = uniqueName(t.name); if (parent) t.parent = parent; }
  for (const o of list) { objs().push(o); buildNode(o); }
  for (const o of list) linkNode(o);
  select(root.id); renderTree(); commit();
  return root;
}
function pickFile(accept) {
  return new Promise(res => {
    const inp = h('input', { type: 'file', accept, hidden: true });
    inp.addEventListener('change', () => { res(inp.files[0] || null); inp.remove(); });
    document.body.appendChild(inp); inp.click();
  });
}
async function importPicture(file, removeBg) {
  const ext = (file.name.split('.').pop() || 'png').toLowerCase();
  let data = await bytesToDataURL(await file.arrayBuffer(), MIME[ext] || 'image/png');
  let name = file.name;
  if (removeBg) { try { toast('Removing the background…'); data = await Fizz.ImageTools.removeBackground(data, 42); name = name.replace(/\.[a-z0-9]+$/i, '') + '.png'; } catch (e) { toast('Could not remove the background: ' + e.message, true); } }
  const a = addAsset(name, 'texture', removeBg ? 'png' : ext, data, Math.round(data.length * 0.75));
  Fizz.Assets.setProject(S.project);
  markDirty();
  return a;
}
async function pictureObject(kind, parent) {
  if (S.playing) return toast('Stop the game first to add things.');
  const f = await pickFile('image/*'); if (!f) return;
  const rb = kind !== 'image' ? await confirmBox('Remove the background?', 'Fizz can make the plain background around your drawing see-through, so it looks like a real object in your 3D game.', 'Remove it') : false;
  const a = await importPicture(f, rb);
  const comps = [{ type: 'MeshRenderer', shape: kind, texture: a.id, color: '#ffffff', style: kind === 'pixel3d' ? 'toon' : 'standard' }];
  if (kind !== 'image') comps.push({ type: 'Collider' });
  const o = Fizz.newObject(a.name.replace(/\.[a-z0-9]+$/i, ''), comps, { position: [0, kind === 'image' ? 1.5 : 1, 0], scale: kind === 'sprite' ? [2, 2, 2] : [1.5, 1.5, 1.5] });
  insertList([o], parent);
  renderBottom();
  toast(kind === 'sprite' ? 'Added! It always turns to face the camera, like classic indie games.' : kind === 'pixel3d' ? 'Added a 3D object made from your picture.' : 'Added your picture.');
}
async function videoScreen(parent) {
  if (S.playing) return toast('Stop the game first to add things.');
  const f = await pickFile('video/*'); if (!f) return;
  const ext = (f.name.split('.').pop() || 'mp4').toLowerCase();
  if (f.size > 30 * 1024 * 1024) toast('Big videos make your project slow to save. Short clips work best.', true);
  const a = addAsset(f.name, 'video', ext, await bytesToDataURL(await f.arrayBuffer(), MIME[ext] || 'video/mp4'), f.size);
  Fizz.Assets.setProject(S.project); markDirty();
  const list = Fizz.Library.prefab('tv');
  const tv = Fizz.Kit && list[0].components.find(c => c.type === 'TV');
  if (tv) { tv.power = 'on'; tv.shows = [{ name: 'Video', when: 'start', value: '', kind: 'video', text: '', picture: '', video: a.id, sound: '', subs: '', seconds: 0, dialogue: '' }]; }
  insertList(list, parent); renderBottom();
}

/* =====================================================================
 * Inspector
 * ===================================================================== */
const FIELDS = {
  MeshRenderer: [
    { k: 'shape', label: 'Shape', type: 'select', options: () => Fizz.Build.shapes.map(s => [s, s === 'torus' ? 'ring' : s === 'model' ? 'imported model' : s]), visual: true },
    { k: 'model', label: 'Model', type: 'asset', asset: 'model', when: c => c.shape === 'model', visual: true },
    { k: 'front', label: 'Front faces', type: 'select', options: () => [['', 'Forward (normal)'], ['back', 'Backward'], ['left', 'Left'], ['right', 'Right']], when: c => c.shape === 'model' || c.shape === 'custom', hint: 'If it walks sideways or backwards, change this until its face leads the way', visual: true },
    { k: 'animation', label: 'Animation', type: 'anim', when: c => c.shape === 'model' && c.model, visual: true },
    { k: 'color', label: 'Color', type: 'color', visual: true },
    { k: 'style', label: 'Style', type: 'select', options: () => [['standard', 'Matte'], ['toon', 'Cartoon'], ['shiny', 'Shiny'], ['metal', 'Metal'], ['gold', 'Gold'], ['glow', 'Glowing'], ['neon', 'Neon'], ['glass', 'Glass'], ['ice', 'Ice'], ['water', 'Water (moving)'], ['lava', 'Lava (glowing)'], ['hologram', 'Hologram'], ['rubber', 'Rubber'], ['unlit', 'Flat (no shading)']], visual: true },
    { k: 'shine', label: 'Shine (0-1)', type: 'number', step: 0.05, min: 0, max: 1, visual: true, when: c => c.style !== 'unlit' && c.style !== 'toon' },
    { k: 'glow', label: 'Glow strength', type: 'number', step: 0.1, min: 0, max: 6, visual: true, when: c => c.style !== 'unlit' },
    { k: 'pattern', label: 'Pattern', type: 'pattern', when: c => c.shape !== 'model' && !['image', 'sprite', 'pixel3d'].includes(c.shape), visual: true },
    { k: 'texture', label: 'Picture', type: 'picture', when: c => c.shape !== 'model', visual: true },
    { k: 'billboard', label: 'Faces camera', type: 'select', options: () => [['y', 'Turns left/right (like Doom)'], ['full', 'Always flat to the screen'], ['none', 'Never']], when: c => c.shape === 'sprite', visual: true },
    { k: 'pixelated', label: 'Pixel art', type: 'bool', text: 'Keep pixels sharp', when: c => ['image', 'sprite', 'pixel3d'].includes(c.shape), visual: true },
    { k: 'depth', label: 'Thickness', type: 'number', step: 0.02, min: 0.01, when: c => c.shape === 'pixel3d', visual: true },
    { k: 'tiling', label: 'Tiling', type: 'number', step: 0.1, min: 0.05, when: c => (c.pattern && c.pattern !== 'none') || c.texture, visual: true },
    { k: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 1, step: 0.05, visual: true },
    { k: 'castShadows', label: 'Shadows', type: 'bool', text: 'Casts a shadow', visual: true }
  ],
  Collider: [
    { k: 'shape', label: 'Shape', type: 'select', options: () => [['auto', 'Match the shape'], ['box', 'Box'], ['sphere', 'Sphere'], ['capsule', 'Capsule'], ['mesh', 'Exact mesh (models, not moving)']] },
    { k: 'isTrigger', label: 'Trigger', type: 'bool', text: 'Not solid, only notices touches' },
    { k: 'size', label: 'Size', type: 'vec3opt', step: 0.1, def: [1, 1, 1], hint: 'Multiplied by the object\'s scale' },
    { k: 'center', label: 'Center', type: 'vec3', step: 0.05, when: c => Array.isArray(c.size) }
  ],
  Rigidbody: [
    { k: 'mass', label: 'Mass', type: 'number', step: 0.1, min: 0.01 },
    { k: 'useGravity', label: 'Gravity', type: 'bool', text: 'Falls down' },
    { k: 'isKinematic', label: 'Kinematic', type: 'bool', text: 'Only moved by code' },
    { k: 'bounciness', label: 'Bounciness', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'friction', label: 'Friction', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'drag', label: 'Air drag', type: 'range', min: 0, max: 0.95, step: 0.01 },
    { k: 'freezePosition', label: 'Lock move', type: 'bool3' },
    { k: 'freezeRotation', label: 'Lock turn', type: 'bool3' }
  ],
  PlayerController: [
    { k: 'view', label: 'Camera', type: 'select', options: () => [['first', 'First person (eyes)'], ['third', 'Third person (behind)'], ['topdown', 'Top-down (RPG / chess)'], ['side', 'Side-on (platformer)'], ['fixedcam', 'A Camera object (fixed angles)']] },
    { k: 'walkSpeed', label: 'Walk speed', type: 'number', step: 0.5, min: 0 },
    { k: 'runSpeed', label: 'Run speed', type: 'number', step: 0.5, min: 0 },
    { k: 'jumpHeight', label: 'Jump height', type: 'number', step: 0.1, min: 0 },
    { k: 'mouseSensitivity', label: 'Mouse speed', type: 'number', step: 0.1, min: 0.1 },
    { k: 'cameraDistance', label: 'Cam distance', type: 'number', step: 0.5, min: 1, when: c => c.view === 'third' || c.view === 'topdown' || c.view === 'side' },
    { k: 'turnSpeed', label: 'Turn speed', type: 'number', step: 1, min: 1, when: c => c.view !== 'first' },
    { k: 'headBob', label: 'Head bob', type: 'bool', text: 'Camera bobs while walking', when: c => c.view === 'first' },
    { k: 'canJump', label: 'Jumping', type: 'bool', text: 'Space jumps' },
    { k: 'canRun', label: 'Running', type: 'bool', text: 'Shift runs' },
    { k: 'doubleJump', label: 'Double jump', type: 'bool', text: 'Jump again in the air' },
    { k: 'canCrawl', label: 'Crawling', type: 'bool', text: 'Press a key to crawl (fits under things)' },
    { k: 'crawlKey', label: 'Crawl key', type: 'text', when: c => c.canCrawl !== false },
    { k: 'crawlSpeed', label: 'Crawl speed', type: 'number', step: 0.5, min: 0.1, when: c => c.canCrawl !== false },
    { k: 'flashlight', label: 'Flashlight', type: 'select', options: () => [['none', 'None'], ['on', 'Always on'], ['toggle', 'F turns it on and off']] },
    { k: 'flashColor', label: 'Light color', type: 'color', when: c => c.flashlight && c.flashlight !== 'none' },
    { k: 'flashBrightness', label: 'Light power', type: 'number', step: 0.1, min: 0, when: c => c.flashlight && c.flashlight !== 'none' }
  ],
  Light: [
    { k: 'kind', label: 'Type', type: 'select', options: () => [['sun', 'Sun (lights everything)'], ['point', 'Point (bulb)'], ['spot', 'Spot (flashlight)']], visual: true },
    { k: 'color', label: 'Color', type: 'color', visual: true },
    { k: 'brightness', label: 'Brightness', type: 'number', step: 0.1, min: 0, visual: true },
    { k: 'range', label: 'Range', type: 'number', step: 1, min: 0, when: c => c.kind !== 'sun', visual: true },
    { k: 'shadows', label: 'Shadows', type: 'bool', text: 'Casts shadows', visual: true },
    { k: 'flicker', label: 'Flicker', type: 'select', options: () => [['none', 'Steady'], ['candle', 'Candle (soft)'], ['broken', 'Broken bulb'], ['scary', 'Scary flashing'], ['strobe', 'Strobe'], ['pulse', 'Slow pulse'], ['dying', 'Dying']] },
    { k: 'flickerSpeed', label: 'Flicker speed', type: 'number', step: 0.1, min: 0.1, when: c => c.flicker && c.flicker !== 'none' }
  ],
  Camera: [
    { k: 'fov', label: 'Zoom (FOV)', type: 'number', step: 1, min: 10 },
    { k: 'main', label: 'Main', type: 'bool', text: 'Use this camera (when there is no player)' },
    { k: 'mode', label: 'Moves', type: 'select', options: () => [['fixed', 'Stays where it is'], ['lookat', 'Stays, but watches a target'], ['follow', 'Follows a target'], ['behind', 'Follows behind a target'], ['orbit', 'Circles a target'], ['topdown', 'Above a target'], ['side', 'Beside a target (2D)']] },
    { k: 'target', label: 'Target', type: 'object', when: c => c.mode && c.mode !== 'fixed', hint: 'Empty = the player' },
    { k: 'offset', label: 'Offset', type: 'vec3', step: 0.5, when: c => ['follow', 'behind', 'orbit', 'topdown', 'side'].includes(c.mode) },
    { k: 'smooth', label: 'Smoothness', type: 'number', step: 0.02, min: 0, when: c => c.mode && c.mode !== 'fixed', hint: 'Seconds to catch up. 0 = instant' },
    { k: 'ortho', label: 'Flat (2D)', type: 'bool', text: 'Orthographic: no perspective' },
    { k: 'size', label: 'View size', type: 'number', step: 1, min: 1, when: c => c.ortho }
  ],
  UIText: [
    { k: 'text', label: 'Text', type: 'textarea', ui: true },
    { k: 'anchor', label: 'Position', type: 'anchor', ui: true },
    { k: 'offsetX', label: 'Offset X', type: 'number', step: 2, ui: true },
    { k: 'offsetY', label: 'Offset Y', type: 'number', step: 2, ui: true },
    { k: 'fontSize', label: 'Size', type: 'number', step: 1, min: 6, ui: true },
    { k: 'color', label: 'Color', type: 'color', ui: true },
    { k: 'font', label: 'Font', type: 'select', options: () => [['bubbly', 'Bubbly'], ['clean', 'Clean'], ['pixel', 'Pixel'], ['mono', 'Code']], ui: true },
    { k: 'background', label: 'Backing', type: 'bool', text: 'Dark box behind', ui: true }
  ],
  UIButton: [
    { k: 'text', label: 'Text', type: 'text', ui: true },
    { k: 'anchor', label: 'Position', type: 'anchor', ui: true },
    { k: 'offsetX', label: 'Offset X', type: 'number', step: 2, ui: true },
    { k: 'offsetY', label: 'Offset Y', type: 'number', step: 2, ui: true },
    { k: 'fontSize', label: 'Size', type: 'number', step: 1, min: 6, ui: true },
    { k: 'color', label: 'Text color', type: 'color', ui: true },
    { k: 'background', label: 'Button color', type: 'color', ui: true },
    { k: 'width', label: 'Width', type: 'number', step: 10, min: 0, ui: true },
    { k: 'action', label: 'When clicked', type: 'select', options: () => UI_ACTIONS, ui: true },
    { k: 'actionValue', label: 'Which', type: 'text', when: c => c.action && !['none', 'restart', 'pause'].includes(c.action), ui: true }
  ],
  UIImage: [
    { k: 'picture', label: 'Picture', type: 'picture', ui: true },
    { k: 'anchor', label: 'Position', type: 'anchor', ui: true },
    { k: 'offsetX', label: 'Offset X', type: 'number', step: 2, ui: true }, { k: 'offsetY', label: 'Offset Y', type: 'number', step: 2, ui: true },
    { k: 'width', label: 'Width', type: 'number', step: 10, min: 4, ui: true }, { k: 'height', label: 'Height', type: 'number', step: 10, min: 4, ui: true },
    { k: 'fit', label: 'Fit', type: 'select', options: () => [['contain', 'Whole picture'], ['cover', 'Fill (crop)'], ['stretch', 'Stretch']], ui: true },
    { k: 'round', label: 'Round corners', type: 'number', step: 2, min: 0, ui: true }, { k: 'opacity', label: 'Opacity', type: 'number', step: 0.05, min: 0, max: 1, ui: true }
  ],
  UIBar: [
    { k: 'variable', label: 'Shows variable', type: 'text', ui: true }, { k: 'max', label: 'Full at', type: 'text', ui: true }, { k: 'value', label: 'Value (if no variable)', type: 'number', ui: true },
    { k: 'label', label: 'Label', type: 'text', ui: true },
    { k: 'anchor', label: 'Position', type: 'anchor', ui: true },
    { k: 'offsetX', label: 'Offset X', type: 'number', step: 2, ui: true }, { k: 'offsetY', label: 'Offset Y', type: 'number', step: 2, ui: true },
    { k: 'width', label: 'Width', type: 'number', step: 10, min: 10, ui: true }, { k: 'height', label: 'Height', type: 'number', step: 2, min: 4, ui: true },
    { k: 'color', label: 'Fill color', type: 'color', ui: true }, { k: 'lowColor', label: 'Low color', type: 'color', ui: true }
  ],
  UIPanel: [
    { k: 'anchor', label: 'Position', type: 'anchor', ui: true },
    { k: 'offsetX', label: 'Offset X', type: 'number', step: 2, ui: true }, { k: 'offsetY', label: 'Offset Y', type: 'number', step: 2, ui: true },
    { k: 'width', label: 'Width', type: 'number', step: 10, min: 4, ui: true }, { k: 'height', label: 'Height', type: 'number', step: 10, min: 4, ui: true },
    { k: 'color', label: 'Color', type: 'color', ui: true }, { k: 'opacity', label: 'Opacity', type: 'number', step: 0.05, min: 0, max: 1, ui: true },
    { k: 'round', label: 'Round corners', type: 'number', step: 2, min: 0, ui: true }, { k: 'border', label: 'Border color', type: 'color', ui: true }
  ]
};
const UI_ACTIONS = [['none', 'Nothing (use a script)'], ['scene', 'Go to a scene'], ['restart', 'Restart the level'], ['message', 'Send a message'], ['toggle', 'Show/hide a UI piece'], ['show', 'Show a UI piece'], ['hide', 'Hide a UI piece'], ['pause', 'Pause / unpause'], ['win', 'Win'], ['lose', 'Lose'], ['link', 'Open a web link']];
function isUIObj(o) { return !!(o && Fizz.Runtime && Fizz.Runtime.uiKind && Fizz.Runtime.uiKind(o)); }
const COMP_ICON = { UIImage: ['image', 'var(--berry)'], UIBar: ['shape', 'var(--berry)'], UIPanel: ['shape', 'var(--berry)'], MeshRenderer: ['shape', 'var(--lemon)'], Collider: ['collider', 'var(--lime)'], Rigidbody: ['physics', 'var(--orange)'], PlayerController: ['player', 'var(--cherry)'], Light: ['sun', 'var(--lemon)'], Camera: ['camera', 'var(--berry)'], Script: ['script', 'var(--grape)'], UIText: ['text', 'var(--berry)'], UIButton: ['button', 'var(--berry)'] };
const closedCards = new Set(Store.pref('closed-cards') || []);

function scrubLabel(label, get, set, step) {
  label.classList.add('scrub');
  label.addEventListener('pointerdown', e => {
    e.preventDefault();
    let last = e.clientX, v = +get() || 0;
    label.setPointerCapture(e.pointerId);
    const mv = ev => { const dx = ev.clientX - last; last = ev.clientX; v += dx * (step || 0.05) * (ev.shiftKey ? 5 : 1); set(Math.round(v * 1000) / 1000, false); };
    const up = () => { label.removeEventListener('pointermove', mv); label.removeEventListener('pointerup', up); set(v, true); };
    label.addEventListener('pointermove', mv); label.addEventListener('pointerup', up);
  });
}
function numInput(value, onChange, opts) {
  opts = opts || {};
  const inp = h('input', { class: 'in num', type: 'number', step: opts.step || 0.1, value: fmt(value) });
  if (opts.min !== undefined) inp.min = opts.min;
  inp.addEventListener('input', () => { const v = parseFloat(inp.value); if (!isNaN(v)) onChange(v, false); });
  inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (!isNaN(v)) onChange(v, true); });
  return inp;
}
const fmt = v => (Math.round((+v || 0) * 1000) / 1000).toString();

function renderInspector() {
  const box = $('#inspector');
  if (!box || !S.project) return;
  box.innerHTML = '';
  const o = S.sel && byId(S.sel);
  if (!o) { renderSceneSettings(box); return; }
  const dis = S.playing;
  const mIds = multiIds();
  if (mIds.length) {
    multiSnap = multiSnap || snapForMulti(o);
    const others = mIds.filter(id => id !== o.id).map(byId).filter(Boolean);
    const bar = h('div', { class: 'card', style: { borderColor: '#5cc8ff', background: '#5cc8ff14' } },
      h('div', { style: { font: '800 14px Nunito,sans-serif', marginBottom: '4px' } }, '🖱️ ' + mIds.length + ' things selected'),
      h('div', { style: { fontSize: '12px', opacity: '.8', marginBottom: '6px' } }, 'You\'re editing "' + o.name + '". Anything you change here (parts, colours, sizes, moving it) happens to all of them: ' + others.slice(0, 6).map(x => x.name).join(', ') + (others.length > 6 ? '…' : '')),
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px' } },
        h('button', { class: 'btn small', onclick: () => { askText('Rename all ' + mIds.length + '. Use # for a number:', o.name.replace(/\s*\d+$/, '') + ' #').then(t => { if (!t) return; mIds.forEach((id, i) => { const x = byId(id); x.name = t.includes('#') ? t.replace('#', String(i + 1)) : (i ? t + ' ' + (i + 1) : t); refreshNode(x, true); }); renderAll(); commit(); }); } }, '✏️ Rename all'),
        h('button', { class: 'btn small', onclick: () => { const xs = mIds.map(byId); const sorted = [...xs].sort((a, b) => a.transform.position[0] - b.transform.position[0]); const a = sorted[0].transform.position[0], b = sorted[sorted.length - 1].transform.position[0]; sorted.forEach((x, i) => { x.transform.position[0] = Math.round((a + (b - a) * i / Math.max(1, sorted.length - 1)) * 1000) / 1000; refreshNode(x); }); multiSnap = snapForMulti(o); renderInspector(); commit(); } }, '↔️ Spread evenly'),
        h('button', { class: 'btn small', onclick: () => { const y = o.transform.position[1]; mIds.forEach(id => { const x = byId(id); x.transform.position[1] = y; refreshNode(x); }); multiSnap = snapForMulti(o); commit(); } }, '⬌ Same height'),
        h('button', { class: 'btn small', onclick: () => { const g = addObject('empty'); if (!g) return; g.name = uniqueName('Group'); const c = [0, 1, 2].map(i => mIds.reduce((a, id) => a + byId(id).transform.position[i], 0) / mIds.length); g.transform.position = c.map(v => Math.round(v * 100) / 100); for (const id of mIds) { const x = byId(id); if (mIds.includes(x.parent)) continue; x.parent = g.id; x.transform.position = x.transform.position.map((v, i) => Math.round((v - c[i]) * 1000) / 1000); } rebuildScene(); select(g.id); commit(); toast('Grouped ' + mIds.length + ' things'); } }, '📦 Group'),
        h('button', { class: 'btn small', onclick: duplicateSelected }, '📄 Duplicate all'),
        h('button', { class: 'btn small danger', onclick: deleteSelected }, '🗑 Delete all'),
        h('button', { class: 'btn small ghost', onclick: () => select(S.sel) }, 'Just this one')));
    box.appendChild(bar);
  }
  const active = h('input', { type: 'checkbox', title: 'Active (visible and running)', checked: o.active !== false ? true : null });
  active.addEventListener('change', () => { o.active = active.checked; refreshNode(o); renderTree(); commit(); });
  const name = h('input', { class: 'nm', value: o.name, 'aria-label': 'Name' });
  name.addEventListener('change', () => { o.name = name.value.trim() || o.name; refreshNode(o, true); renderTree(); commit(); });
  const tags = ['', 'Player', 'Enemy', 'Coin', 'Page', 'Ground', 'Wall', 'Student'];
  for (const x of objs()) if (x.tag && !tags.includes(x.tag)) tags.push(x.tag);
  const tag = h('select', { class: 'in', style: { maxWidth: '150px' } }, tags.map(t => h('option', { value: t, selected: o.tag === t ? true : null, text: t || 'No tag' })), h('option', { value: '__new', text: 'New tag…' }));
  tag.addEventListener('change', async () => {
    if (tag.value === '__new') { const t = await askText('New tag', '', 'Add tag'); if (t) o.tag = t; }
    else o.tag = tag.value;
    renderInspector(); commit();
  });
  box.appendChild(h('div', { class: 'insp-head' }, active, name, h('div', { class: 'meta' }, h('label', { class: 'mini', text: 'Tag' }), tag, h('span', { class: 'spacer' }), h('button', { class: 'round-btn', title: 'More', onclick: e => showMenu(e.currentTarget, objectMenu(o)) }, icon('more')))));
  if (dis) box.appendChild(h('div', { class: 'card-desc', style: { padding: '8px 12px', color: 'var(--lime)' }, text: 'Playing: these numbers update live. Edits made now are not kept.' }));
  const isUI = isUIObj(o);
  if (!isUI) box.appendChild(transformCard(o));
  o.components.forEach((c, idx) => box.appendChild(componentCard(o, c, idx)));
  const addBtn = h('button', { class: 'btn primary wide' }, icon('plus'), 'Add Component');
  addBtn.addEventListener('click', () => showMenu(addBtn, addComponentItems(o), { search: 'Search components' }));
  box.appendChild(h('div', { class: 'add-comp' }, addBtn));
}
function card(key, title, iconName, color, body, menu, desc, comp, obj) {
  const c = h('div', { class: 'card' + (closedCards.has(key) ? ' closed' : '') + (comp && comp.enabled === false ? ' part-off' : '') });
  const head = h('div', { class: 'card-h' }, icon('chev', 'chev'), h('span', { class: 'ttl' }, (() => { const i = icon(iconName); i.style.color = color; return i; })(), title), menu ? h('button', { class: 'round-btn', title: 'Component menu', onclick: e => { e.stopPropagation(); showMenu(e.currentTarget, menu); } }, icon('more')) : null);
  if (comp) {
    // the on/off switch for this part: off = the game ignores it (a script can switch it on with  enable "Name")
    const on = comp.enabled !== false;
    const sw = h('button', { class: 'part-sw' + (on ? ' on' : ''), title: on ? 'This part is ON. Click to switch it off.' : 'This part is OFF (the game ignores it). Click to switch it on.', onclick: e => { e.stopPropagation(); if (comp.enabled === false) delete comp.enabled; else comp.enabled = false; if (obj) refreshNode(obj); renderInspector(); commit(); } }, h('i'));
    head.insertBefore(sw, head.children[1]);
  }
  head.addEventListener('click', () => { c.classList.toggle('closed'); closedCards.has(key) ? closedCards.delete(key) : closedCards.add(key); Store.pref('closed-cards', [...closedCards]); });
  c.append(head, h('div', { class: 'card-b' }, desc ? h('div', { class: 'card-desc', text: desc }) : null, body));
  return c;
}
function transformCard(o) {
  const rows = [['position', 'Position', 0.05], ['rotation', 'Rotation', 1], ['scale', 'Scale', 0.02]].map(([k, label, step]) => {
    const lab = h('label', { text: label });
    const inputs = [0, 1, 2].map(i => {
      const inp = numInput(o.transform[k][i], (v, done) => { o.transform[k][i] = v; refreshNode(o, true); if (done) { if (k === 'scale') refreshNode(o); commit(); } }, { step });
      inp.dataset.tk = k + i;
      const ax = h('span', { text: 'XYZ'[i] });
      scrubLabel(ax, () => o.transform[k][i], (v, done) => { o.transform[k][i] = v; inp.value = fmt(v); refreshNode(o, true); if (done) { if (k === 'scale') refreshNode(o); commit(); } }, step);
      return h('div', { class: 'ax' }, ax, inp);
    });
    return h('div', { class: 'f tf' }, lab, h('div', { class: 'xyz' }, inputs));
  });
  return card('transform', 'Transform', 'transform', 'var(--berry)', rows, [{ label: 'Reset position', action: () => { o.transform.position = [0, 0, 0]; refreshNode(o, true); renderInspector(); commit(); } }, { label: 'Reset rotation', action: () => { o.transform.rotation = [0, 0, 0]; refreshNode(o, true); renderInspector(); commit(); } }, { label: 'Reset scale', action: () => { o.transform.scale = [1, 1, 1]; refreshNode(o); renderInspector(); commit(); } }]);
}
function updateTransformFields(o) {
  for (const k of ['position', 'rotation', 'scale']) for (let i = 0; i < 3; i++) { const inp = $(`#inspector input[data-tk="${k}${i}"]`); if (inp && document.activeElement !== inp) inp.value = fmt(o.transform[k][i]); }
}
function liveInspector() {
  if (!S.rt || !S.sel) return;
  const rto = S.rt.objects.find(x => x.id === S.sel);
  if (!rto) return;
  const n = rto.node;
  const e = n.rotation;
  const vals = { position: n.position.toArray(), rotation: [e.x * R2D, e.y * R2D, e.z * R2D], scale: n.scale.toArray() };
  for (const k in vals) for (let i = 0; i < 3; i++) { const inp = $(`#inspector input[data-tk="${k}${i}"]`); if (inp && document.activeElement !== inp) inp.value = fmt(vals[k][i]); }
}
function componentCard(o, c, idx) {
  const def = Fizz.Components[c.type] || { label: c.type, desc: '' };
  const kspec = Fizz.Kit && Fizz.Kit.specs[c.type];
  const [ic, color] = COMP_ICON[c.type] || (kspec ? [kspec.icon || 'gear', kspec.color || 'var(--dim)'] : ['gear', 'var(--dim)']);
  const menu = [{ label: 'Remove component', icon: 'trash', action: () => { o.components.splice(idx, 1); refreshNode(o); renderInspector(); renderTree(); commit(); } },
    { label: 'Reset to defaults', icon: 'undo', action: () => { const keep = c.type === 'Script' ? { script: c.script } : {}; o.components[idx] = Object.assign(Fizz.makeComponent(c.type), keep); refreshNode(o); renderInspector(); commit(); } },
    { label: 'Move up', icon: 'chevr', disabled: idx === 0, action: () => { o.components.splice(idx - 1, 0, o.components.splice(idx, 1)[0]); renderInspector(); commit(); } }];
  if (kspec && Fizz.Kit14 && Fizz.Kit14.partSource) menu.unshift({ label: '</> See the code (and make it yours)', icon: '📜', action: () => openPartCode(o, c, idx) });
  if (c.type === 'Script') return scriptCard(o, c, idx, menu);
  const body = [];
  for (const f of FIELDS[c.type] || (kspec && kspec.fields) || []) {
    if (f.when && !f.when(c)) continue;
    body.push(fieldRow(o, c, f, c));
  }
  if (c.type === 'MeshRenderer' && c.texture && !String(c.texture).startsWith('builtin:') && ['sprite', 'image', 'pixel3d', 'cube', 'plane'].includes(c.shape)) body.push(h('div', { class: 'f' }, h('label', { text: '' }), h('button', { class: 'btn small', onclick: () => removeBgFor(o, c) }, icon('sparkle'), 'Remove background')));
  let desc = def.desc;
  if (c.type === 'Collider' && c.isTrigger) desc = 'Things pass through it, but `when touch` still fires. Great for coins, zones and finish lines.';
  if (c.type === 'Rigidbody' && !U.comp(o, 'Collider')) desc = 'Tip: add a Collider too, so it has a solid shape.';
  return card(c.type + idx, def.label, ic, color, body, menu, desc, c, o);
}
function fieldRow(o, c, f, root) {
  root = root || c;
  const set = (v, done) => {
    c[f.k] = v;
    if (f.visual) refreshNode(o);
    if (f.ui) renderUIPreview();
    if (root.type === 'Path') refreshNode(o);
    if (done !== false) { commit(); if (f.k === 'shape' || f.k === 'kind' || f.k === 'view' || f.k === 'pattern' || f.k === 'texture' || f.k === 'model' || f.k === 'isTrigger' || f.type === 'select' || f.type === 'bool' || f.rerender) renderInspector(); renderTree(); }
  };
  const special = kitField(o, c, f, root, set);
  if (special) return special;
  let input;
  switch (f.type) {
    case 'select': {
      const cur = String(c[f.k]);
      const opts = (typeof f.options === 'function' ? f.options(c, o) : f.options || []).map(x => Array.isArray(x) ? x : [x, String(x).charAt(0).toUpperCase() + String(x).slice(1)]);
      input = h('select', { class: 'in' }, opts.map(([v, t]) => h('option', { value: String(v), text: t, selected: String(v) === cur ? true : null })));
      input.addEventListener('change', () => set(f.bool ? input.value === 'true' : f.num ? +input.value : input.value));
      break;
    }
    case 'number': input = numInput(c[f.k], (v, done) => set(f.min !== undefined ? Math.max(f.min, v) : v, done), { step: f.step, min: f.min }); break;
    case 'range': {
      const r = h('input', { type: 'range', min: f.min, max: f.max, step: f.step, value: c[f.k] === undefined ? 1 : c[f.k] });
      const n = numInput(c[f.k] === undefined ? 1 : c[f.k], (v, done) => { r.value = v; set(v, done); }, { step: f.step });
      r.addEventListener('input', () => { n.value = r.value; set(+r.value, false); });
      r.addEventListener('change', () => set(+r.value, true));
      input = h('div', { class: 'range' }, r, n);
      break;
    }
    case 'bool': { const cb = h('input', { type: 'checkbox', checked: c[f.k] ? true : null }); cb.addEventListener('change', () => set(cb.checked)); input = h('label', { class: 'check' }, cb, f.text || ''); break; }
    case 'bool3': {
      const arr = c[f.k] || [false, false, false];
      input = h('div', { class: 'checks' }, [0, 1, 2].map(i => { const cb = h('input', { type: 'checkbox', checked: arr[i] ? true : null }); cb.addEventListener('change', () => { const a = (c[f.k] || [false, false, false]).slice(); a[i] = cb.checked; set(a); }); return h('label', { class: 'check' }, cb, 'XYZ'[i]); }));
      break;
    }
    case 'color': {
      const val = /^#[0-9a-f]{6}$/i.test(c[f.k] || '') ? c[f.k] : '#ffffff';
      const pick = h('input', { type: 'color', value: val });
      const txt = h('input', { class: 'in num', value: c[f.k] || '' });
      pick.addEventListener('input', () => { txt.value = pick.value; set(pick.value, false); });
      pick.addEventListener('change', () => set(pick.value, true));
      txt.addEventListener('change', () => { set(txt.value.trim(), true); });
      input = h('div', { class: 'colorf' }, pick, txt);
      break;
    }
    case 'text': { input = h('input', { class: 'in', value: c[f.k] === undefined || c[f.k] === null ? '' : c[f.k], placeholder: f.hint || null }); input.addEventListener('input', () => set(input.value, false)); input.addEventListener('change', () => set(input.value, true)); break; }
    case 'textarea': { input = h('textarea', { class: 'in', placeholder: f.hint || null }); input.value = c[f.k] || ''; input.addEventListener('input', () => set(input.value, false)); input.addEventListener('change', () => set(input.value, true)); break; }
    case 'asset': {
      const list = (S.project.assets || []).filter(a => a.type === f.asset);
      input = h('select', { class: 'in' }, h('option', { value: '', text: list.length ? 'None' : (f.asset === 'model' ? 'No models yet — import one' : 'None — import a picture') }), list.map(a => h('option', { value: a.id, text: a.name, selected: String(c[f.k] || '').split('::')[0] === a.id ? true : null })));
      input.addEventListener('change', () => { set(input.value || null); if (f.asset === 'texture' && input.value && c.color === '#e9e2d6') { c.color = '#ffffff'; refreshNode(o); } });
      break;
    }
    case 'anim': {
      const tpl = Fizz.Assets.modelSync(c.model);
      const names = tpl && tpl.animations ? tpl.animations.map(a => a.name) : [];
      input = h('select', { class: 'in' }, h('option', { value: '', text: names.length ? 'Don\'t play' : 'This model has no animations' }), names.map(n => h('option', { value: n, text: n, selected: c.animation === n ? true : null })));
      input.addEventListener('change', () => set(input.value));
      break;
    }
    case 'pattern': {
      input = h('div', { class: 'pattern-swatch' }, Fizz.Patterns.list.map(p => {
        const b = h('button', { class: c.pattern === p || (!c.pattern && p === 'none') ? 'on' : '', title: p, style: p === 'none' ? { background: c.color || '#ccc' } : {} }, h('span', { text: p }));
        if (p !== 'none') lazyPatternThumb(b, p, c.color);
        b.addEventListener('click', () => set(p));
        return b;
      }));
      break;
    }
    case 'anchor': {
      const opts = ['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right'];
      input = h('div', { class: 'anchor-grid' }, opts.map(a => { const b = h('button', { class: c.anchor === a ? 'on' : '', title: a }); b.addEventListener('click', () => set(a)); return b; }));
      break;
    }
    default: input = h('span', { text: String(c[f.k]) });
  }
  const lab = h('label', { text: f.label, title: f.hint || null });
  if (f.type === 'number') scrubLabel(lab, () => c[f.k], (v, done) => { const nv = f.min !== undefined ? Math.max(f.min, v) : v; input.value = fmt(nv); set(nv, done); }, f.step || 0.1);
  return h('div', { class: 'f' }, lab, input);
}

/* ---------- extra field types used by the gameplay kit ---------- */
const KIT_ITEM_FIELDS = {
  aiState: [
    { k: 'name', label: 'Step name', type: 'text' },
    { k: 'action', label: 'Do', type: 'select', options: () => Fizz.Kit.AI.actions },
    { k: 'target', label: 'Target', type: 'object', when: c => ['chase', 'goto', 'patrol'].includes(c.action), hint: 'Patrol: a Path object. Chase: empty means the player' },
    { k: 'speed', label: 'Speed', type: 'number', step: 0.5, min: 0, when: c => !['idle', 'lookaround', 'face'].includes(c.action) },
    { k: 'anim', label: 'Animation', type: 'select', options: () => [['auto', 'Automatic (walk / run)']].concat(Fizz.Kit.animations.map(a => [a, a])) },
    { k: 'text', label: 'Says', type: 'text', hint: 'Said when this step starts (optional)' },
    { k: 'rules', label: 'Switch when…', type: 'list', item: 'aiRule', addLabel: 'rule', add: () => ({ when: 'sees', value: 0, then: 'goto', to: '' }) }
  ],
  aiRule: [
    { k: 'when', label: 'When', type: 'select', options: () => Fizz.Kit.AI.when },
    { k: 'value', label: 'Value', type: 'text', when: c => ['lost', 'near', 'far', 'timer', 'message', 'chance'].includes(c.when) },
    { k: 'then', label: 'Then', type: 'select', options: () => Fizz.Kit.AI.then },
    { k: 'to', label: 'Step / text', type: 'stateRef', when: c => c.then !== 'restart' }
  ],
  itemStack: [{ k: 'item', label: 'Item', type: 'itemName' }, { k: 'amount', label: 'Amount', type: 'number', step: 1, min: 1 }],
  stat: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'icon', label: 'Icon', type: 'text', hint: 'An emoji, or a picture name' }, { k: 'color', label: 'Color', type: 'color' }, { k: 'max', label: 'Max', type: 'number', step: 10, min: 1 }, { k: 'start', label: 'Start', type: 'number', step: 10, min: 0 }, { k: 'drain', label: 'Drains / s', type: 'number', step: 0.1 }, { k: 'regen', label: 'Refills / s', type: 'number', step: 0.5 }, { k: 'runDrain', label: 'Running drain', type: 'number', step: 1 }, { k: 'empty', label: 'When empty', type: 'select', options: () => [['nothing', 'Nothing'], ['hurt', 'Hurts health'], ['slow', 'Slows you down'], ['lose', 'Game over'], ['restart', 'Restart']] }],
  tvShow: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'when', label: 'Starts', type: 'select', options: () => [['start', 'When the game starts'], ['after', 'After some seconds'], ['near', 'When you come close (m)'], ['message', 'On a message'], ['interact', 'Press E (like channels)'], ['next', 'After the show before it'], ['none', 'Only from code']] }, { k: 'value', label: 'Seconds / m / msg', type: 'text', when: c => ['after', 'near', 'message'].includes(c.when) }, { k: 'kind', label: 'Shows', type: 'select', options: () => [['text', 'Text'], ['picture', 'A picture'], ['video', 'A video'], ['face', 'A talking face'], ['character', 'A talking character'], ['static', 'Static (snow)'], ['colorbars', 'Color bars'], ['dialogue', 'Starts a dialogue'], ['off', 'Black screen']] }, { k: 'text', label: 'Text', type: 'textarea', when: c => c.kind === 'text' || c.kind === 'character', hint: 'For a character: a name banner under them' }, { k: 'preset', label: 'Character', type: 'select', options: () => (Fizz.Maker ? Fizz.Maker.presets : []).map(x => [x[0], x[0]]), when: c => c.kind === 'character' && !(c.character && typeof c.character === 'object') }, { k: 'picture', label: 'Picture', type: 'picture', when: c => c.kind === 'picture' }, { k: 'video', label: 'Video', type: 'video', when: c => c.kind === 'video' }, { k: 'dialogue', label: 'Dialogue', type: 'dialogue', when: c => c.kind === 'dialogue' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'subs', label: 'Subtitles', type: 'textarea', hint: 'One line each. Add times like  2.5: Hello' }, { k: 'seconds', label: 'Lasts (s)', type: 'number', step: 1, min: 0, hint: '0 = stays on' }],
  floor: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'height', label: 'Height (m)', type: 'number', step: 0.5 }, { k: 'scene', label: 'Scene', type: 'scene' }],
  shopItem: [{ k: 'item', label: 'Item', type: 'itemName' }, { k: 'price', label: 'Price', type: 'number', step: 1, min: 0 }]
};
const openItems = new Set();
let dragList = null;
function descendants(id) { const out = []; const walk = pid => { for (const x of objs()) if (x.parent === pid) { out.push(x); walk(x.id); } }; walk(id); return out; }
function datalistInput(value, names, onSet, placeholder) {
  const id = 'dl-' + Math.random().toString(36).slice(2, 8);
  const inp = h('input', { class: 'in', value: value || '', list: id, placeholder: placeholder || null, autocomplete: 'off' });
  const dl = h('datalist', { id }, [...new Set(names)].filter(Boolean).slice(0, 300).map(n => h('option', { value: n })));
  inp.addEventListener('change', () => onSet(inp.value.trim(), true));
  return h('div', { style: { minWidth: 0 } }, inp, dl);
}
function soundNames() { return [''].concat(Fizz.Audio.builtins, (S.project.assets || []).filter(a => a.type === 'sound').map(a => a.name.replace(/\.[a-z0-9]+$/i, ''))); }
function itemNames() { const n = Fizz.Library ? Object.keys(Fizz.Library.items) : []; for (const sc of S.project.scenes) for (const o of sc.objects) for (const c of o.components) { if (c.type === 'Item' && c.name) n.push(c.name); if (c.type === 'Door' && c.key) n.push(c.key); } return n; }
function kitField(o, c, f, root, set) {
  const row = input => h('div', { class: 'f' }, h('label', { text: f.label, title: f.hint || null }), input);
  switch (f.type) {
    case 'list': return listField(o, c, f, root);
    case 'child': {
      const opts = descendants(o.id);
      const sel = h('select', { class: 'in' }, h('option', { value: '', text: opts.length ? '(none)' : 'No children — add parts first' }), opts.map(x => h('option', { value: x.name, text: x.name, selected: L.sameText(c[f.k] || '', x.name) ? true : null })));
      if (c[f.k] && !opts.some(x => L.sameText(x.name, c[f.k]))) sel.appendChild(h('option', { value: c[f.k], text: c[f.k] + ' (missing)', selected: true }));
      sel.addEventListener('change', () => set(sel.value));
      return row(sel);
    }
    case 'object': {
      let names = objs().filter(x => !f.filter || U.comp(x, f.filter)).map(x => x.name);
      if (f.prefabs) names = names.concat((S.project.prefabs || []).map(p => p.name));
      if (!f.filter) names.unshift('Player');
      return row(datalistInput(c[f.k], names, v => set(v), f.hint || 'Type or pick a name'));
    }
    case 'itemName': return row(datalistInput(c[f.k], itemNames(), v => set(v), 'Item name'));
    case 'sound': { const sel = h('select', { class: 'in' }, soundNames().map(n => h('option', { value: n, text: n || '(none)', selected: (c[f.k] || '') === n ? true : null }))); sel.addEventListener('change', () => { set(sel.value); if (sel.value) { Fizz.Audio.ensure(); Fizz.Audio.play(sel.value); } }); return row(sel); }
    case 'scene': { const sel = h('select', { class: 'in' }, h('option', { value: '', text: '(this scene)' }), S.project.scenes.map(x => h('option', { value: x.name, text: x.name, selected: c[f.k] === x.name ? true : null }))); sel.addEventListener('change', () => set(sel.value)); return row(sel); }
    case 'cutscene': case 'dialogue': {
      const key = f.type === 'cutscene' ? 'cutscenes' : 'dialogues';
      const list = S.project[key] = S.project[key] || [];
      const sel = h('select', { class: 'in' }, h('option', { value: '', text: list.length ? 'Pick one…' : 'None yet' }), list.map(x => h('option', { value: x.name, text: x.name, selected: c[f.k] === x.name ? true : null })), h('option', { value: '__new', text: '+ Make a new one' }));
      sel.addEventListener('change', () => { if (sel.value === '__new') { const it = newStory(f.type); set(it.name); openStory(f.type, it.id); } else set(sel.value); });
      const ed = h('button', { class: 'round-btn', title: 'Edit', onclick: () => { const it = list.find(x => x.name === c[f.k]); if (it) openStory(f.type, it.id); else toast('Pick one first'); } }, icon('script'));
      return row(h('div', { style: { display: 'flex', gap: '4px' } }, h('div', { style: { flex: 1, minWidth: 0 } }, sel), ed));
    }
    case 'picture': return row(pictureInput(c[f.k], v => { if (root.type === 'MeshRenderer' && v && c.color === '#e9e2d6') c.color = '#ffffff'; set(v); }, f.k === 'texture'));
    case 'video': {
      const list = (S.project.assets || []).filter(a => a.type === 'video');
      const sel = h('select', { class: 'in' }, h('option', { value: '', text: list.length ? '(none)' : 'No videos yet' }), list.map(a => h('option', { value: a.id, text: a.name, selected: String(c[f.k] || '').split('::')[0] === a.id ? true : null })), h('option', { value: '__up', text: 'Upload a video…' }));
      sel.addEventListener('change', async () => { if (sel.value === '__up') { const fl = await pickFile('video/*'); if (!fl) { renderInspector(); return; } const ext = (fl.name.split('.').pop() || 'mp4').toLowerCase(); const a = addAsset(fl.name, 'video', ext, await bytesToDataURL(await fl.arrayBuffer(), MIME[ext] || 'video/mp4'), fl.size); Fizz.Assets.setProject(S.project); markDirty(); set(a.id); renderBottom(); } else set(sel.value); });
      return row(sel);
    }
    case 'vec3': case 'vec3opt': {
      const v = c[f.k];
      if (f.type === 'vec3opt' && !Array.isArray(v)) return row(h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, h('span', { class: 'card-desc', style: { padding: 0 }, text: 'Auto' }), h('button', { class: 'btn small ghost', onclick: () => { set(f.def ? f.def.slice() : [1, 1, 1]); renderInspector(); } }, 'Custom')));
      const arr = Array.isArray(v) ? v : [0, 0, 0];
      const box = h('div', { class: 'xyz' }, [0, 1, 2].map(i => h('div', { class: 'ax' }, h('span', { text: 'XYZ'[i] }), numInput(arr[i], (nv, done) => { const a = (Array.isArray(c[f.k]) ? c[f.k] : arr).slice(); a[i] = nv; set(a, done); }, { step: f.step || 0.1 }))));
      if (f.type === 'vec3opt') return row(h('div', { style: { display: 'flex', gap: '4px', alignItems: 'center' } }, h('div', { style: { flex: 1, minWidth: 0 } }, box), h('button', { class: 'var-reset', title: 'Back to automatic', onclick: () => { c[f.k] = null; commit(); refreshNode(o); renderInspector(); } }, icon('undo'))));
      return row(box);
    }
    case 'points': {
      const pts = Array.isArray(c[f.k]) ? c[f.k] : (c[f.k] = []);
      const wrap = h('div', { class: 'klist' });
      pts.forEach((p, i) => wrap.appendChild(h('div', { class: 'pt-row' }, h('b', { text: String(i + 1) }), h('div', { class: 'xyz' }, [0, 1, 2].map(j => h('div', { class: 'ax' }, h('span', { text: 'XYZ'[j] }), numInput(p[j], (nv, done) => { p[j] = nv; set(pts, done); }, { step: 0.5 })))), h('button', { class: 'var-reset', title: 'Remove', onclick: () => { pts.splice(i, 1); set(pts); renderInspector(); } }, icon('close')))));
      wrap.appendChild(h('button', { class: 'btn small wide', onclick: () => { const l = pts[pts.length - 1] || [0, 0, 0]; pts.push([+l[0] + 3, +l[1] || 0, +l[2]]); set(pts); renderInspector(); } }, icon('plus'), 'Add a point'));
      return h('div', { class: 'f-list' }, h('label', { text: f.label }), wrap);
    }
    case 'stateRef': {
      const holder = root && root.states ? root : null;
      const states = holder ? holder.states.map(x => x.name) : [];
      const isGoto = f.k === 'start' || c.then === 'goto';
      if (isGoto && states.length) {
        const sel = h('select', { class: 'in' }, h('option', { value: '', text: 'Pick a step…' }), states.map(n => h('option', { value: n, text: n, selected: c[f.k] === n ? true : null })));
        sel.addEventListener('change', () => set(sel.value));
        return row(sel);
      }
      const inp = h('input', { class: 'in', value: c[f.k] || '', placeholder: c.then === 'animate' ? 'Animation, like dance' : c.then === 'sound' ? 'Sound, like growl' : c.then === 'teleport' ? 'Object name' : 'Text' });
      inp.addEventListener('change', () => set(inp.value));
      return row(inp);
    }
    case 'button': return row(h('button', { class: 'btn small', onclick: () => f.action(o, c) }, f.text || f.label));
    default: return null;
  }
}
function listSummary(item, it, i, f) {
  if (item === 'aiRule') { const w = (Fizz.Kit.AI.when.find(x => x[0] === it.when) || [0, it.when])[1].replace(/ \(.*\)$/, ''); const t = (Fizz.Kit.AI.then.find(x => x[0] === it.then) || [0, it.then])[1].replace(/ \(.*\)$/, ''); return `${w}${it.value !== '' && it.value !== 0 && it.value !== undefined && ['lost', 'near', 'far', 'timer', 'message', 'chance'].includes(it.when) ? ' ' + it.value : ''} → ${t}${it.to ? ' ' + it.to : ''}`; }
  if (item === 'aiState') { const a = (Fizz.Kit.AI.actions.find(x => x[0] === it.action) || [0, it.action])[1]; return `${it.name || 'Step'}: ${a}${it.target ? ' (' + it.target + ')' : ''}${it.anim && it.anim !== 'auto' ? ' · ' + it.anim : ''}`; }
  return (it.icon ? it.icon + ' ' : '') + (it.name || it.item || `${f.label} ${i + 1}`);
}
function listField(o, holder, f, root) {
  const arr = Array.isArray(holder[f.k]) ? holder[f.k] : (holder[f.k] = []);
  const fields = f.itemFields || KIT_ITEM_FIELDS[f.item] || [];
  const wrap = h('div', { class: 'klist' });
  arr.forEach((it, i) => {
    const key = o.id + '|' + root.type + '|' + f.k + '|' + i + '|' + (holder.name || '');
    const open = openItems.has(key);
    const mv = (d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; commit(); renderInspector(); };
    const head = h('div', { class: 'kli-h', draggable: 'true', title: 'Drag to reorder, click to open' },
      h('span', { class: 'grip', text: '⋮⋮' }), h('span', { class: 'kli-n', text: String(i + 1) }), h('span', { class: 'kli-t', text: listSummary(f.item, it, i, f) }),
      h('button', { class: 'kli-b1', title: 'Move up', onclick: e => { e.stopPropagation(); mv(-1); } }, '▲'),
      h('button', { class: 'kli-b1', title: 'Move down', onclick: e => { e.stopPropagation(); mv(1); } }, '▼'),
      h('button', { class: 'kli-b1', title: 'Duplicate', onclick: e => { e.stopPropagation(); arr.splice(i + 1, 0, JSON.parse(JSON.stringify(it))); commit(); renderInspector(); } }, '⧉'),
      h('button', { class: 'kli-b1', title: 'Remove', onclick: e => { e.stopPropagation(); arr.splice(i, 1); commit(); renderInspector(); } }, '✕'));
    head.addEventListener('click', () => { open ? openItems.delete(key) : openItems.add(key); renderInspector(); });
    head.addEventListener('dragstart', e => { dragList = arr; e.dataTransfer.setData('text/fizz-kli', String(i)); e.dataTransfer.effectAllowed = 'move'; });
    const card = h('div', { class: 'kli' + (open ? ' open' : '') }, head);
    card.addEventListener('dragover', e => { if (dragList === arr) { e.preventDefault(); card.classList.add('over'); } });
    card.addEventListener('dragleave', () => card.classList.remove('over'));
    card.addEventListener('drop', e => { card.classList.remove('over'); if (dragList !== arr) return; e.preventDefault(); e.stopPropagation(); const from = +e.dataTransfer.getData('text/fizz-kli'); if (isNaN(from) || from === i) return; const [m] = arr.splice(from, 1); arr.splice(i, 0, m); dragList = null; commit(); renderInspector(); });
    if (open) { const body = h('div', { class: 'kli-body' }); for (const ff of fields) { if (ff.when && !ff.when(it)) continue; body.appendChild(fieldRow(o, it, ff, root)); } card.appendChild(body); }
    wrap.appendChild(card);
  });
  wrap.appendChild(h('button', { class: 'btn small wide', onclick: () => { arr.push(f.add ? f.add() : (f.item && typeof f.item === 'object' ? JSON.parse(JSON.stringify(f.item)) : {})); openItems.add(o.id + '|' + root.type + '|' + f.k + '|' + (arr.length - 1) + '|' + (holder.name || '')); commit(); renderInspector(); } }, icon('plus'), 'Add ' + (f.addLabel || f.label.replace(/s$/, '').toLowerCase())));
  return h('div', { class: 'f-list' }, h('label', { text: f.label }), wrap);
}
function pictureInput(value, onSet, isTexture) {
  const list = (S.project.assets || []).filter(a => a.type === 'texture');
  const sprites = Fizz.Library ? Fizz.Library.sprites : [];
  const sel = h('select', { class: 'in' }, h('option', { value: '', text: '(none)' }),
    list.length ? h('optgroup', { label: 'Your pictures' }, list.map(a => h('option', { value: a.id, text: a.name, selected: value === a.id ? true : null }))) : null,
    h('optgroup', { label: 'Built-in pictures' }, sprites.map(sp => h('option', { value: 'builtin:' + sp.id, text: sp.name, selected: value === 'builtin:' + sp.id ? true : null }))),
    h('option', { value: '__up', text: 'Upload a picture…' }));
  const src = value ? (String(value).startsWith('builtin:') ? Fizz.Library.spriteURL(value.slice(8)) : ((Fizz.Assets.find(value) || {}).data || '')) : '';
  const thumb = h('div', { class: 'pic-thumb', style: src ? { backgroundImage: `url(${src})` } : null });
  sel.addEventListener('change', async () => {
    if (sel.value === '__up') { const fl = await pickFile('image/*'); if (!fl) { renderInspector(); return; } const a = await importPicture(fl, false); onSet(a.id); renderBottom(); return; }
    onSet(sel.value || null);
  });
  void isTexture;
  return h('div', { class: 'pic-field' }, thumb, sel);
}
async function removeBgFor(o, c) {
  const a = Fizz.Assets.find(c.texture); if (!a) return;
  toast('Removing the background…');
  try {
    const url = await Fizz.ImageTools.removeBackground(a.data, 42);
    const na = addAsset(a.name.replace(/\.[a-z0-9]+$/i, '') + ' (no background).png', 'texture', 'png', url, Math.round(url.length * 0.75));
    Fizz.Assets.setProject(S.project);
    c.texture = na.id; if (c.color === '#e9e2d6') c.color = '#ffffff';
    refreshNode(o); renderInspector(); renderBottom(); markDirty(); commit();
    toast('Done! The plain background is now see-through.');
  } catch (e) { toast('Could not remove the background: ' + e.message, true); }
}
const patThumbs = new Map();
/** Pattern previews take a moment to draw: the Inspector shows first, then they fill in (a few per frame). */
const patQueue = [];
function lazyPatternThumb(el, p, color) {
  const k = p + color; if (patThumbs.has(k)) { el.style.backgroundImage = `url(${patThumbs.get(k)})`; return; }
  patQueue.push([el, p, color]);
  if (patQueue.length === 1) requestAnimationFrame(function pump() { const t = performance.now(); while (patQueue.length && performance.now() - t < 8) { const [e, pp, cc] = patQueue.shift(); if (e.isConnected) e.style.backgroundImage = `url(${patternThumb(pp, cc)})`; } if (patQueue.length) requestAnimationFrame(pump); });
}
function patternThumb(p, color) { const k = p + color; if (!patThumbs.has(k)) patThumbs.set(k, Fizz.Patterns.preview(p, color || '#cccccc')); return patThumbs.get(k); }
function scriptCard(o, c, idx, menu) {
  const s = scriptById(c.script);
  const sel = h('select', { class: 'in' }, h('option', { value: '', text: 'Pick a script…' }), S.project.scripts.map(x => h('option', { value: x.id, text: x.name, selected: x.id === c.script ? true : null })));
  sel.addEventListener('change', () => { c.script = sel.value || null; c.vars = {}; renderInspector(); commit(); });
  const body = [h('div', { class: 'f' }, h('label', { text: 'Script' }), sel)];
  if (s) {
    body.push(h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn small primary', onclick: () => openScript(s.id) }, icon('script'), 'Edit code'), h('button', { class: 'btn small ghost', onclick: () => duplicateScriptFor(o, c) }, icon('copy'), 'Make my own copy')));
    const info = L.extractProps(s.code);
    if (info.error) body.push(h('div', { class: 'card-desc', style: { color: '#ff8a92' }, text: `This script has a mistake on line ${info.error.line}: ${info.error.message}` }));
    else if (info.props.length) {
      body.push(h('div', { class: 'card-desc', text: 'Settings from the top of the script. Change them here for just this object.' }));
      const srcLines = s.code.split('\n');
      for (const p of info.props) { const ln = srcLines[(p.line || 1) - 1] || ''; const rg = ln.match(/#\s*(-?[\d.]+)\s*(?:to|-|\.\.)\s*(-?[\d.]+)/); if (rg) p.range = [+rg[1], +rg[2]]; const cm = ln.match(/#\s*(.+)$/); if (cm) p.tip = cm[1].trim(); body.push(varRow(o, c, p)); }
    }
  } else body.push(h('div', { class: 'card-desc', text: 'Pick a script, or make a new one from the Project panel.' }));
  let partName = null; if (s && /^\s*component\s+"/m.test(s.code || '')) { try { const pg = L.parse(s.code); if (pg.component) { partName = '🧩 ' + pg.component.name; if (pg.component.desc) body.unshift(h('div', { class: 'card-desc', text: pg.component.desc })); } } catch (e) { /* mistake shown below */ } }
  return card('Script' + idx, partName || (s ? s.name : 'Script'), 'script', 'var(--grape)', body, menu, null, c, o);
}
function varRow(o, c, p) {
  c.vars = c.vars || {};
  const has = Object.prototype.hasOwnProperty.call(c.vars, p.name);
  const val = has ? c.vars[p.name] : p.value;
  const set = (v, done) => { c.vars[p.name] = v; if (done !== false) { commit(); renderInspector(); } };
  let input;
  if (p.kind === 'number' && p.range) {
    const [lo, hi] = p.range[0] <= p.range[1] ? p.range : [p.range[1], p.range[0]];
    const step = Number.isInteger(lo) && Number.isInteger(hi) && hi - lo >= 5 ? 1 : (hi - lo) / 100;
    const rng = h('input', { type: 'range', min: lo, max: hi, step, value: val, style: { flex: 1 } }); const out = h('span', { text: String(val), style: { minWidth: '34px', textAlign: 'right', font: '700 12px JetBrains Mono, monospace' } });
    rng.addEventListener('input', () => { out.textContent = rng.value; set(+rng.value, false); }); rng.addEventListener('change', () => set(+rng.value));
    input = h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, rng, out);
  } else if (p.kind === 'number') input = numInput(val, (v, done) => set(v, done), { step: Math.abs(p.value) >= 10 ? 1 : 0.1 });
  else if (p.kind === 'bool') { const cb = h('input', { type: 'checkbox', checked: val ? true : null }); cb.addEventListener('change', () => set(cb.checked)); input = h('label', { class: 'check' }, cb, val ? 'true' : 'false'); }
  else if (p.kind === 'color') { const pk = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val) ? val : '#ffffff' }); pk.addEventListener('change', () => set(pk.value)); input = h('div', { class: 'colorf' }, pk, h('input', { class: 'in num', value: val, onchange: e => set(e.target.value) })); }
  else if (p.kind === 'vector') { const arr = Array.isArray(val) ? val : p.value; input = h('div', { class: 'xyz' }, [0, 1, 2].map(i => h('div', { class: 'ax' }, h('span', { text: 'XYZ'[i] }), numInput(arr[i], (v, done) => { const a = (Array.isArray(c.vars[p.name]) ? c.vars[p.name] : arr).slice(); a[i] = v; set(a, done); })))); }
  else { input = h('input', { class: 'in', value: val }); input.addEventListener('change', () => set(input.value)); }
  const lab = h('label', { text: p.name, title: (p.tip ? p.tip + '\n' : '') + (has ? 'Changed for this object' : 'Same as in the script') });
  if (has) lab.style.color = 'var(--lemon)';
  const reset = has ? h('button', { class: 'var-reset', title: 'Use the script\'s value', onclick: () => { delete c.vars[p.name]; commit(); renderInspector(); } }, icon('undo')) : null;
  return h('div', { class: 'f' }, lab, h('div', { style: { display: 'flex', gap: '4px', alignItems: 'center' } }, h('div', { style: { flex: 1, minWidth: 0 } }, input), reset));
}
function duplicateScriptFor(o, c) {
  const s = scriptById(c.script); if (!s) return;
  const copy = { id: U.id('sc'), name: uniqueScriptName(s.name + ' ' + o.name), code: s.code, lang: s.lang || 'fizz' };
  S.project.scripts.push(copy); c.script = copy.id; commit(); renderInspector(); renderBottom(); openScript(copy.id);
}
function addComponentItems(o) {
  const has = t => o.components.some(c => c.type === t);
  const items = [];
  const A = (type, extra) => {
    const def = Fizz.Components[type];
    items.push({ label: def.label, icon: COMP_ICON[type][0], desc: def.desc, disabled: type !== 'Script' && has(type), action: () => { o.components.push(Fizz.makeComponent(type, extra)); if (type === 'Rigidbody' && !has('Collider')) o.components.push(Fizz.makeComponent('Collider')); refreshNode(o); renderInspector(); renderTree(); commit(); } });
  };
  ['MeshRenderer', 'Collider', 'Rigidbody', 'PlayerController', 'Light', 'Camera', 'UIText', 'UIButton', 'UIImage', 'UIBar', 'UIPanel'].forEach(t => A(t));
  if (Fizz.Kit) {
    const cats = {};
    for (const t of Fizz.Kit.order) { const sp = Fizz.Kit.specs[t]; (cats[sp.cat || 'Gameplay'] = cats[sp.cat || 'Gameplay'] || []).push(t); }
    for (const cat of Object.keys(cats)) {
      items.push({ head: cat });
      for (const t of cats[cat]) { const sp = Fizz.Kit.specs[t]; items.push({ label: sp.label, icon: sp.icon || 'gear', desc: sp.desc, disabled: has(t), action: () => { o.components.push(Fizz.makeComponent(t)); if (t === 'Rig' && Fizz.Library) autoRig(o, o.components[o.components.length - 1]); refreshNode(o); renderInspector(); renderTree(); commit(); } }); }
    }
  }
  // scripts that start with  component "Name"  are parts you made in code
  const mine = []; for (const s of S.project.scripts) { if (s.lang === 'js' || !/^\s*component\s+"/m.test(s.code || '')) continue; try { const pg = Fizz.Lang.parse(s.code); if (pg.component) mine.push({ s, c: pg.component }); } catch (e) { /* has a mistake */ } }
  if (mine.length) { items.push({ sep: true }, { head: '🧩 My parts (from code)' }); for (const m of mine) items.push({ label: m.c.name, icon: 'sparkle', desc: m.c.desc || 'Made with code in "' + m.s.name + '"', disabled: o.components.some(c => c.type === 'Script' && c.script === m.s.id), action: () => attachScript(o.id, m.s.id) }); }
  items.push({ sep: true }, { head: 'Scripts' });
  items.push({ label: 'New script', icon: 'plus', desc: 'Start fresh with an empty Fizz script', action: () => { const s = newScript(o.name); o.components.push({ type: 'Script', script: s.id, vars: {} }); renderInspector(); renderTree(); commit(); openScript(s.id); } });
  for (const s of S.project.scripts) items.push({ label: s.name, icon: 'script', action: () => attachScript(o.id, s.id) });
  items.push({ head: 'From the library' });
  for (const lib of D.library) items.push({ label: lib.name, icon: 'sparkle', desc: lib.desc, action: () => { const s = newScript(lib.name, lib.code); attachScript(o.id, s.id); } });
  return items;
}
/** Guess which child is the head, arms, legs and mouth from their names. */
function autoRig(o, rig) {
  const kids = descendants(o.id);
  const find = re => { const k = kids.find(x => re.test(x.name)); return k ? k.name : ''; };
  rig.head = find(/head|face|skull/i); rig.body = find(/body|torso|chest/i); rig.mouth = find(/mouth|jaw/i);
  rig.armL = find(/(arm|hand).*(l|left)\b|left.*(arm|hand)|arm ?l/i); rig.armR = find(/(arm|hand).*(r|right)\b|right.*(arm|hand)|arm ?r/i);
  rig.legL = find(/(leg|foot).*(l|left)\b|left.*(leg|foot)|leg ?l/i); rig.legR = find(/(leg|foot).*(r|right)\b|right.*(leg|foot)|leg ?r/i);
  rig.tail = find(/tail/i);
  const n = ['head', 'body', 'armL', 'armR', 'legL', 'legR', 'mouth'].filter(k => rig[k]).length;
  toast(n ? `Character Rig found ${n} body part${n > 1 ? 's' : ''} by their names. Check them in the Inspector.` : 'Name the parts (Head, Arm L, Leg R, Mouth…) or pick them in the Inspector so the rig knows what to move.');
}
function renderSceneSettings(box) {
  const sc = scene();
  sc.settings = Object.assign(Fizz.defaultSceneSettings(), sc.settings || {});
  const st = sc.settings;
  const apply = done => { if (V.sky) Fizz.Sky.apply(V.sky, V.scene, st, V.hemi); if (done !== false) commit(); };
  const F = (label, input) => h('div', { class: 'f' }, h('label', { text: label }), input);
  const sky = h('select', { class: 'in' }, [['day', 'Sunny day'], ['sunset', 'Sunset'], ['night', 'Night'], ['space', 'Outer space'], ['color', 'My own color']].map(([v, t]) => h('option', { value: v, text: t, selected: st.sky === v ? true : null })));
  sky.addEventListener('change', () => { st.sky = sky.value; apply(); renderInspector(); });
  const body = [F('Sky', sky)];
  if (st.sky === 'color') { const c = h('input', { type: 'color', value: st.skyColor }); c.addEventListener('input', () => { st.skyColor = c.value; apply(false); }); c.addEventListener('change', () => apply()); body.push(F('Sky color', c)); }
  const fog = h('input', { type: 'checkbox', checked: st.fog ? true : null }); fog.addEventListener('change', () => { st.fog = fog.checked; apply(); });
  body.push(F('Fog', h('label', { class: 'check' }, fog, 'Faraway things fade')));
  body.push(F('Fog distance', numInput(st.fogDistance, (v, d) => { st.fogDistance = Math.max(10, v); apply(d); }, { step: 5 })));
  body.push(F('Ambient light', numInput(st.ambient, (v, d) => { st.ambient = Math.max(0, v); apply(d); }, { step: 0.1 })));
  body.push(F('Gravity', numInput(st.gravity, (v, d) => { st.gravity = v; if (d) commit(); }, { step: 1 })));
  const tr = h('select', { class: 'in' }, [['fade', 'Fade to black'], ['white', 'Flash white'], ['slide', 'Slide'], ['circle', 'Circle'], ['blinds', 'Blinds'], ['diamond', 'Diamond'], ['wipe', 'Wipe'], ['zoom', 'Zoom'], ['curtain', 'Curtains'], ['pixels', 'Pixels'], ['star', 'Star'], ['heart', 'Heart'], ['random', 'Random'], ['none', 'None (instant)']].map(([v, t]) => h('option', { value: v, text: t, selected: (st.transition || 'fade') === v ? true : null })));
  tr.addEventListener('change', () => { st.transition = tr.value; commit(); });
  body.push(F('Scene change', tr));
  const two = h('input', { type: 'checkbox', checked: st.twoD ? true : null }); two.addEventListener('change', () => { st.twoD = two.checked; commit(); apply2D(); toast(two.checked ? '2D mode: flat camera, things stay on one plane (X and Y). Great for Flappy Bird style games.' : '3D mode'); });
  body.push(F('2D game', h('label', { class: 'check' }, two, 'Flat side view, no depth')));
  const nm = h('input', { class: 'in', value: sc.name }); nm.addEventListener('change', () => { sc.name = nm.value.trim() || sc.name; renderAll(); commit(); });
  const pn = h('input', { class: 'in', value: S.project.name }); pn.addEventListener('change', () => { S.project.name = pn.value.trim() || S.project.name; commit(); });
  box.appendChild(h('div', { class: 'insp-empty', text: 'Nothing is selected. Click something in the scene or the Hierarchy to edit it. These are the settings for the whole scene:' }));
  box.appendChild(card('scene-settings', 'Scene', 'scene', 'var(--lime)', [F('Scene name', nm), ...body]));
  box.appendChild(card('project-settings', 'Project', 'folder', 'var(--lemon)', [F('Game name', pn),
    F('Starts in', (() => { const s = h('select', { class: 'in' }, S.project.scenes.map(x => h('option', { value: x.id, text: x.name, selected: S.project.startScene === x.id ? true : null }))); s.addEventListener('change', () => { S.project.startScene = s.value; commit(); }); return s; })())]));
  box.appendChild(multiplayerCard(F));
  box.appendChild(apiCard(F));
  for (const fn of (Fizz.EditorCards || [])) { try { box.appendChild(fn(F, card, S.project)); } catch (e) { console.error(e); } }
}
function multiplayerCard(F) {
  const mp = S.project.multiplayer = S.project.multiplayer || {};
  const chk = (k, text, def) => { const cb = h('input', { type: 'checkbox', checked: (mp[k] === undefined ? def : mp[k]) ? true : null }); cb.addEventListener('change', () => { mp[k] = cb.checked; commit(); renderInspector(); }); return h('label', { class: 'check' }, cb, text); };
  const txt = (k, ph) => { const i = h('input', { class: 'in', value: mp[k] || '', placeholder: ph }); i.addEventListener('change', () => { mp[k] = i.value.trim(); commit(); }); return i; };
  const body = [h('div', { class: 'card-desc', text: 'Free online play with Firebase: make a free Firebase project, add a Realtime Database, then paste its config here. Players in the same room see each other and can chat.' }), F('Online', chk('enabled', 'Turn on multiplayer', false))];
  if (mp.enabled) {
    const cfg = h('textarea', { class: 'in', placeholder: 'Paste your firebaseConfig here, or just the databaseURL (https://….firebaseio.com)' }); cfg.value = mp.config || mp.databaseURL || '';
    cfg.addEventListener('change', () => { const v = cfg.value.trim(); if (/^https:\/\/[^\s"']+$/.test(v)) { mp.databaseURL = v; mp.config = ''; } else { mp.config = v; const m = v.match(/databaseURL["']?\s*:\s*["']([^"']+)["']/); mp.databaseURL = m ? m[1] : ''; } commit(); renderInspector(); });
    body.push(F('Firebase', cfg));
    body.push(h('div', { class: 'card-desc', style: { color: mp.databaseURL ? 'var(--lime)' : 'var(--orange)' }, text: mp.databaseURL ? 'Database: ' + mp.databaseURL : 'No databaseURL found yet. In Firebase: Build › Realtime Database › Create database, then copy the config from Project settings.' }));
    body.push(F('Room', txt('room', 'lobby')), F('Name starts', txt('playerName', 'Player')));
    const av = h('select', { class: 'in' }, (Fizz.Library ? Fizz.Library.characters : []).map(c => h('option', { value: c.id, text: c.name, selected: (mp.avatar || 'kid') === c.id ? true : null })));
    av.addEventListener('change', () => { mp.avatar = av.value; commit(); });
    body.push(F('Others look like', av), F('Players', chk('showPlayers', 'Show other players', true)), F('Chat', chk('chat', 'Press Enter or T to chat', true)));
    body.push(F('Chat range', numInput(mp.chatRange || 0, (v, d) => { mp.chatRange = Math.max(0, v); if (d) commit(); }, { step: 5 })));
    body.push(h('div', { class: 'card-desc', text: 'Chat range 0 = everyone sees every message. Above 0 = proximity chat: only players that close (in meters) can read it.' }));
    body.push(h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, h('button', { class: 'btn small', onclick: testFirebase }, icon('globe'), 'Test connection'), h('a', { class: 'btn small ghost', href: 'docs/multiplayer.html', target: '_blank', rel: 'noopener', style: { textDecoration: 'none' } }, icon('book'), 'Step-by-step help')));
  }
  return card('mp-settings', 'Multiplayer', 'globe', 'var(--berry)', body);
}
async function testFirebase() {
  const cfg = Fizz.Kit && Fizz.Kit.netConfig(S.project);
  if (!cfg) return toast('Add your Firebase database URL first.', true);
  try {
    const r = await fetch(cfg.url + '/' + cfg.path + '/ping.json', { method: 'PUT', body: JSON.stringify({ t: Date.now() }) });
    if (r.ok) toast('Connected! Multiplayer will work when you play.'); else toast('Firebase answered ' + r.status + '. Check the database rules allow reading and writing (see the docs).', true);
  } catch (e) { toast('Could not reach Firebase from here. Inside this preview the internet is blocked; export the game or open Fizz Studio from your computer to test.', true); }
}
function apiCard(F) {
  const api = S.project.api = S.project.api || {};
  api.keys = api.keys || [];
  const body = [h('div', { class: 'card-desc', text: 'Use web APIs and AI in your game: getJSON(url), askAI("question"). Put API keys here and write <Name> inside a web address to use one. Careful: anyone who has your game file can read these keys, so only use free or limited keys.' })];
  api.keys.forEach((k, i) => {
    const n = h('input', { class: 'in', value: k.name || '', placeholder: 'Name' }); n.addEventListener('change', () => { k.name = n.value.trim(); commit(); });
    const v = h('input', { class: 'in', type: 'password', value: k.value || '', placeholder: 'Key' }); v.addEventListener('change', () => { k.value = v.value.trim(); commit(); });
    body.push(h('div', { class: 'key-row' }, n, v, h('button', { class: 'var-reset', title: 'Remove', onclick: () => { api.keys.splice(i, 1); commit(); renderInspector(); } }, icon('close'))));
  });
  body.push(h('button', { class: 'btn small wide', onclick: () => { api.keys.push({ name: api.keys.length ? 'Key ' + (api.keys.length + 1) : 'AI', value: '' }); commit(); renderInspector(); } }, icon('plus'), 'Add an API key'));
  const prov = h('select', { class: 'in' }, [['anthropic', 'Claude (Anthropic)'], ['openai', 'OpenAI'], ['gemini', 'Google Gemini'], ['custom', 'Other (OpenAI-style URL)']].map(([v, t]) => h('option', { value: v, text: t, selected: (api.provider || 'anthropic') === v ? true : null })));
  prov.addEventListener('change', () => { api.provider = prov.value; commit(); renderInspector(); });
  body.push(F('askAI uses', prov));
  const keySel = h('select', { class: 'in' }, h('option', { value: '', text: api.keys.length ? 'Pick a key…' : 'Add a key above' }), api.keys.map(k => h('option', { value: k.name, text: k.name, selected: (api.aiKey || 'AI') === k.name ? true : null })));
  keySel.addEventListener('change', () => { api.aiKey = keySel.value; commit(); });
  body.push(F('AI key', keySel));
  const model = h('input', { class: 'in', value: api.model || '', placeholder: api.provider === 'openai' ? 'gpt-4o-mini' : api.provider === 'gemini' ? 'gemini-2.0-flash' : 'claude-haiku-5-5' }); model.addEventListener('change', () => { api.model = model.value.trim(); commit(); });
  body.push(F('Model', model));
  if (api.provider === 'custom') { const u = h('input', { class: 'in', value: api.url || '', placeholder: 'https://…/v1/chat/completions' }); u.addEventListener('change', () => { api.url = u.value.trim(); commit(); }); body.push(F('URL', u)); }
  const sys = h('textarea', { class: 'in', placeholder: 'You are a character in a video game. Answer in one or two short sentences.' }); sys.value = api.system || ''; sys.addEventListener('change', () => { api.system = sys.value; commit(); });
  body.push(F('AI is told', sys));
  return card('api-settings', 'Web & AI', 'sparkle', 'var(--grape)', body);
}

/* =====================================================================
 * UI preview in the Scene view
 * ===================================================================== */
function renderUIPreview() {
  const box = $('#ui-preview');
  if (!box || !S.project) return;
  if (Fizz.injectRuntimeCSS) Fizz.injectRuntimeCSS();
  box.innerHTML = '';
  if (S.playing && S.tab === 'game') return;
  if (S.playing) return;
  for (const o of objs()) {
    if (!isUIObj(o) || o.active === false) continue;
    const el = Fizz.Runtime.buildUIEl(o, { editor: true });
    if (S.sel === o.id) el.classList.add('sel');
    el.addEventListener('pointerdown', e => { e.stopPropagation(); select(o.id); });
    box.appendChild(el);
  }
}

/* =====================================================================
 * Center tabs: Scene, Game, and open scripts
 * ===================================================================== */
function renderTabs() {
  const bar = $('#center-tabs');
  bar.innerHTML = '';
  const T = (id, label, ic, extra) => {
    const b = h('button', { class: 'tab' + (S.tab === id ? ' on' : '') }, icon(ic), label, extra || null);
    b.addEventListener('click', () => setTab(id));
    bar.appendChild(b);
    return b;
  };
  T('scene', 'Scene', 'scene');
  T('game', 'Game', 'play');
  for (const sid of S.openScripts) {
    const s = scriptById(sid); if (!s) continue;
    const st = Code.status.get(sid);
    const x = h('span', { class: 'x', title: 'Close', onclick: e => { e.stopPropagation(); closeScriptTab(sid); } }, icon('close'));
    T('script:' + sid, s.name, 'script', [st && st.error ? h('span', { class: 'err-dot', title: 'Has a mistake' }) : null, x]);
  }
}
function setTab(id) {
  S.tab = id;
  const isCode = id.startsWith('script:');
  $('#viewport').hidden = isCode;
  $('#code-wrap').hidden = !isCode;
  if (isCode) Code.show(id.slice(7));
  $('#vp-hint').hidden = id !== 'scene' || S.playing;
  $('#play-banner').hidden = !S.playing || id !== 'scene';
  if (S.rt) { S.rt.overlay.style.display = id === 'game' ? '' : 'none'; }
  $('#ui-preview').hidden = id === 'game';
  if (V.gizmo) V.gizmo.enabled = id === 'scene' && !S.playing;
  renderTabs(); renderUIPreview();
  if (id === 'game' && S.playing) V.renderer.domElement.focus();
}
function openScript(id, line) {
  if (!S.openScripts.includes(id)) S.openScripts.push(id);
  setTab('script:' + id);
  if (line) Code.goTo(line);
}
function closeScriptTab(id) {
  S.openScripts = S.openScripts.filter(x => x !== id);
  if (S.tab === 'script:' + id) setTab('scene'); else renderTabs();
}

/* =====================================================================
 * Code editor (CodeMirror 5 with a Fizz mode)
 * ===================================================================== */
const Code = {
  cm: null, docs: new Map(), status: new Map(), current: null, size: Store.pref('code-size') || 14,
  init() {
    const CM = window.CodeMirror;
    if (!CM) { $('#code-host').appendChild(h('div', { class: 'empty-note', text: 'The code editor could not load (no internet?). Your scripts are safe.' })); return; }
    defineFizzMode(CM);
    this.cm = CM($('#code-host'), {
      value: '', mode: 'fizz', theme: 'cola', lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false,
      matchBrackets: true, autoCloseBrackets: true, gutters: ['fz-gutter', 'CodeMirror-linenumbers'], lineWrapping: false,
      extraKeys: {
        Enter: cm => smartEnter(cm), Tab: cm => { if (cm.somethingSelected()) cm.indentSelection('add'); else cm.replaceSelection('    '); },
        'Shift-Tab': cm => cm.indentSelection('subtract'), 'Ctrl-Space': cm => showHints(cm, true), 'Ctrl-/': 'toggleComment', 'Cmd-/': 'toggleComment',
        'Ctrl-S': () => { autosave(); toast('Saved'); }, 'Cmd-S': () => { autosave(); toast('Saved'); },
        'Ctrl-H': 'replace', 'Cmd-Alt-F': 'replace', 'Ctrl-G': 'jumpToLine'
      }
    });
    this.cm.getWrapperElement().style.fontSize = this.size + 'px';
    this.cm.on('inputRead', (cm, ch) => { if (/[\w.]/.test(ch.text[0] || '') && !cm.state.completionActive) showHints(cm, false); });
    this.cm.on('change', () => this.onChange());
    tipSetup(this.cm);
    // 💡 explain the line the cursor is on, in plain English
    const host = $('#code-host'); const strip = h('div', { class: 't3-explain', style: { display: 'none' } });
    host.parentNode.insertBefore(strip, host.nextSibling);
    const exBtn = h('button', { class: 'btn small ghost', title: 'Explain the line your cursor is on', style: { marginLeft: '8px' } }, '💡 Explain line');
    const st0 = $('#code-status'); if (st0 && st0.parentNode) st0.parentNode.insertBefore(exBtn, st0);
    const explainNow = () => { if (strip.style.display === 'none' || !Fizz.Tools3) return; const cur = this.cm.getCursor(); const all = this.cm.getValue().split('\n'); strip.innerHTML = '<b>Line ' + (cur.line + 1) + ':</b> ' + Fizz.Tools3.explain(all[cur.line], all, cur.line); };
    exBtn.addEventListener('click', () => { const on = strip.style.display === 'none'; strip.style.display = on ? '' : 'none'; exBtn.classList.toggle('primary', on); Store.pref('explain', on); explainNow(); });
    if (Store.pref && Store.pref('explain')) { strip.style.display = ''; exBtn.classList.add('primary'); }
    this.cm.on('cursorActivity', () => explainNow());
    $('#code-status').addEventListener('click', () => { const st = this.status.get(this.current); const e = st && (st.error || (st.warnings && st.warnings[0])); if (e) this.goTo(e.line); });
    $('#cheat-btn').addEventListener('click', () => { $('#code-wrap').classList.toggle('nocheat'); Store.pref('cheat-hidden', $('#code-wrap').classList.contains('nocheat')); setTimeout(() => this.cm.refresh(), 0); });
    if (Store.pref('cheat-hidden')) $('#code-wrap').classList.add('nocheat');
    $('#code-bigger').addEventListener('click', () => this.setSize(this.size + 1));
    $('#code-smaller').addEventListener('click', () => this.setSize(this.size - 1));
    renderCheat();
  },
  setSize(n) { this.size = U.clamp(n, 10, 26); Store.pref('code-size', this.size); this.cm.getWrapperElement().style.fontSize = this.size + 'px'; this.cm.refresh(); },
  show(id) {
    const s = scriptById(id);
    if (!s || !this.cm) return;
    this.current = id;
    let doc = this.docs.get(id);
    if (!doc) { doc = window.CodeMirror.Doc(s.code, s.lang === 'js' ? 'javascript' : 'fizz'); this.docs.set(id, doc); }
    else if (doc.getValue() !== s.code) doc.setValue(s.code);
    if (this.cm.getDoc() !== doc) this.cm.swapDoc(doc);
    $('#code-title').textContent = s.name + (s.lang === 'js' ? ' (JavaScript)' : '');
    setTimeout(() => { this.cm.refresh(); this.cm.focus(); }, 0);
    this.lint();
  },
  goTo(line) { if (!this.cm) return; setTimeout(() => { this.cm.setCursor({ line: line - 1, ch: 0 }); this.cm.scrollIntoView({ line: line - 1, ch: 0 }, 120); this.cm.focus(); }, 30); },
  onChange() {
    const s = scriptById(this.current);
    if (!s) return;
    s.code = this.cm.getValue();
    clearTimeout(this.t);
    this.t = setTimeout(() => { this.lint(); commit(); if (S.sel) { const o = byId(S.sel); if (o && o.components.some(c => c.script === s.id)) renderInspector(); } }, 450);
  },
  syncDocs() { for (const [id, doc] of this.docs) { const s = scriptById(id); if (!s) this.docs.delete(id); else if (doc.getValue() !== s.code) doc.setValue(s.code); } },
  lint() {
    const s = scriptById(this.current);
    if (!s || !this.cm) return;
    const cm = this.cm;
    cm.clearGutter('fz-gutter');
    for (let i = 0; i < cm.lineCount(); i++) { cm.removeLineClass(i, 'background', 'fz-err-line'); cm.removeLineClass(i, 'background', 'fz-warn-line'); }
    const st = $('#code-status');
    if (s.lang === 'js') { st.className = 'status'; st.textContent = 'JavaScript (advanced)'; this.status.set(s.id, {}); return; }
    const r = checkScript(s);
    this.status.set(s.id, { error: r.error, warnings: r.warnings });
    const mark = (e, kind) => { const ln = Math.max(0, Math.min(cm.lineCount() - 1, (e.line || 1) - 1)); cm.addLineClass(ln, 'background', kind === 'err' ? 'fz-err-line' : 'fz-warn-line'); const m = h('div', { class: 'fz-mark ' + kind, title: e.message + (e.hint ? '\n' + e.hint : '') }); cm.setGutterMarker(ln, 'fz-gutter', m); };
    if (r.error) { mark(r.error, 'err'); st.className = 'status err'; st.textContent = `Line ${r.error.line}: ${r.error.message}${r.error.hint ? '  ' + r.error.hint.split('\n')[0] : ''}`; st.title = r.error.message + '\n' + r.error.hint; }
    else if (r.warnings.length) { r.warnings.forEach(w => mark(w, 'warn')); st.className = 'status warn'; const w = r.warnings[0]; st.textContent = `Line ${w.line}: ${w.message}${w.hint ? '  ' + w.hint : ''}`; st.title = r.warnings.map(x => 'Line ' + x.line + ': ' + x.message + ' ' + x.hint).join('\n'); }
    else { st.className = 'status'; st.textContent = 'Looks good!'; st.title = ''; }
    renderTabs();
  }
};
function projectGlobals() { const out = []; for (const s of S.project.scripts) { try { const info = L.extractProps(s.code); (info.globals || []).forEach(g => out.push(g)); } catch (e) { /* skip */ } } return out; }
function allObjectNames() { const out = new Set(); for (const sc of S.project.scenes) for (const o of sc.objects) out.add(o.name); return [...out]; }
function checkScript(s) {
  const engineCmds = (Fizz.libs && S.rt ? Object.keys(S.rt.commands) : []).concat(kitCommandNames());
  // functions and classes borrowed with  use "Other script"
  const borrowed = []; const seen = new Set(); const take = code => { let pg; try { pg = L.parse(code); } catch (e) { return; } for (const u of pg.uses || []) { const us = S.project.scripts.find(x => x.name.toLowerCase() === String(u).toLowerCase()); if (!us || seen.has(us.id)) continue; seen.add(us.id); try { const up = L.parse(us.code); borrowed.push(...Object.keys(up.functions), ...Object.keys(up.classes || {})); } catch (e) { /* its own mistake */ } take(us.code); } };
  if (/^\s*use\s+"/m.test(s.code || '')) take(s.code);
  return L.check(s.code, { functions: borrowed, commands: D.commandNames().concat(engineCmds, ['moveBackward', 'turnLeft', 'turnRight', 'glideBy', 'follow', 'clone', 'stop', 'freeze', 'log', 'teleport', 'scaleTo', 'gameOver', 'effect', 'bob', 'animate', 'sound', 'music', 'message', 'think', 'nearest']), values: D.valueNames(), objects: allObjectNames(), globals: projectGlobals() });
}
function defineFizzMode(CM) {
  const KW = new Set(['class', 'use', 'saved', 'component', 'after', 'cancel', 'expect', 'until', 'with', 'when', 'end', 'if', 'else', 'elif', 'elseif', 'while', 'repeat', 'forever', 'for', 'each', 'in', 'function', 'return', 'break', 'continue', 'and', 'or', 'not', 'is', 'global', 'every', 'then', 'until', 'times', 'from', 'to', 'step', 'seconds', 'second']);
  const ATOM = new Set(['true', 'false', 'yes', 'no', 'nothing']);
  const EVENTS = new Set(['start', 'update', 'clicked', 'touch', 'leave', 'key', 'pressed', 'released', 'mouse', 'message']);
  const BUILT = new Set(D.commandNames().map(n => n.toLowerCase()).concat(Object.keys(L.FUNCS), kitCommandNames().map(n => n.toLowerCase())));
  const VALS = new Set(['me', 'other', 'delta', 'time', 'player', 'camera', 'pi', 'mousex', 'mousey', 'key', 'data']);
  const openers = /^\s*(when|if|while|repeat|forever|for|function|every|class|after)\b/i;
  CM.defineMode('fizz', () => ({
    startState: () => ({ afterWhen: false, inStr: null }),
    token(stream, state) {
      if (state.inStr) {
        const q = state.inStr;
        if (stream.match(/^\{[^}]*\}/)) return 'variable-3';
        while (!stream.eol()) { const ch = stream.peek(); if (ch === '{') break; stream.next(); if (ch === '\\') { stream.next(); continue; } if (ch === q) { state.inStr = null; return 'string'; } }
        if (stream.eol()) state.inStr = null;
        return 'string';
      }
      if (stream.sol()) state.afterWhen = false;
      if (stream.eatSpace()) return null;
      if (stream.match('#') || stream.match('//')) { stream.skipToEnd(); return 'comment'; }
      const ch = stream.peek();
      if (ch === '"' || ch === "'") { stream.next(); state.inStr = ch; return 'string'; }
      if (stream.match(/^\d+(\.\d+)?s?\b/) || stream.match(/^\.\d+/)) return 'number';
      if (stream.match(/^[A-Za-z_]\w*/)) {
        const w = stream.current(), lw = w.toLowerCase();
        if (lw === 'when' || lw === 'every') { state.afterWhen = lw === 'when'; return 'keyword'; }
        if (state.afterWhen && EVENTS.has(lw)) return 'def';
        if (KW.has(lw)) return 'keyword';
        if (ATOM.has(lw)) return 'atom';
        if (VALS.has(lw) || lw === 'self') return 'variable-2';
        if (stream.peek() === '(' || BUILT.has(lw)) { if (BUILT.has(lw)) return 'builtin'; }
        return 'variable';
      }
      if (stream.match(/^(==|!=|<=|>=|\+=|-=|\*=|\/=|[-+*/%^=<>])/)) return 'operator';
      stream.next(); return null;
    },
    indent(state, textAfter, line) {
      return CM.Pass;
    },
    electricInput: /^\s*(end|else)\b/i,
    lineComment: '#'
  }));
  CM.defineMIME('text/x-fizz', 'fizz');
  Code.openers = openers;
}
function smartEnter(cm) {
  const cur = cm.getCursor(), line = cm.getLine(cur.line);
  const indent = (line.match(/^\s*/) || [''])[0];
  const before = line.slice(0, cur.ch), after = line.slice(cur.ch);
  const isOpener = Code.openers.test(before) && !after.trim();
  let need = false;
  if (isOpener) {
    need = true;
    for (let i = cur.line + 1; i < cm.lineCount(); i++) {
      const l = cm.getLine(i);
      if (!l.trim()) continue;
      const ind = (l.match(/^\s*/) || [''])[0].length;
      if (ind > indent.length) need = false;
      else if (ind === indent.length && /^\s*(end|else)\b/.test(l)) need = false;
      break;
    }
    if (/^\s*if\b/.test(before) && !need) need = false;
  }
  const deeper = isOpener || /^\s*(else)\b/.test(before);
  const ni = indent + (deeper ? '    ' : '');
  if (need) {
    cm.replaceSelection('\n' + ni + '\n' + indent + 'end');
    cm.setCursor({ line: cur.line + 1, ch: ni.length });
  } else {
    cm.replaceSelection('\n' + ni);
  }
  // pull "end" / "else" back to the opener's indent
  if (/^\s*(end|else)\b/.test(line)) {
    let depth = 0, target = '';
    for (let i = cur.line - 1; i >= 0; i--) {
      const l = cm.getLine(i);
      if (/^\s*end\b/.test(l)) depth++;
      else if (Code.openers.test(l)) { if (depth === 0) { target = (l.match(/^\s*/) || [''])[0]; break; } depth--; }
    }
    const curInd = (line.match(/^\s*/) || [''])[0];
    if (curInd !== target) cm.replaceRange(target, { line: cur.line, ch: 0 }, { line: cur.line, ch: curInd.length });
  }
}
function showHints(cm, forced) {
  const CM = window.CodeMirror;
  cm.showHint({
    completeSingle: false,
    hint: () => {
      const cur = cm.getCursor(), line = cm.getLine(cur.line);
      let start = cur.ch; while (start > 0 && /\w/.test(line[start - 1])) start--;
      const word = line.slice(start, cur.ch).toLowerCase();
      if (!forced && word.length < 2) return null;
      const afterDot = line[start - 1] === '.';
      const list = [];
      const add = (text, hd, extra) => list.push(Object.assign({ text, displayText: text, hd, render: (el, self, d) => { el.appendChild(document.createTextNode(d.displayText)); if (d.hd) el.appendChild(h('span', { class: 'hd', text: d.hd })); } }, extra || {}));
      if (/^\s*when\s+\w*$/.test(line.slice(0, cur.ch))) {
        ['start', 'update', 'clicked', 'touch "Player"', 'leave "Player"', 'key pressed "space"', 'key released "e"', 'mouse pressed', 'message "hello"'].forEach(e => add(e, 'event'));
      } else if (afterDot) {
        D.categories.find(c => c.id === 'properties').items.forEach(p => add(p.name, 'property'));
        D.categories.filter(c => ['movement', 'looks', 'physics'].includes(c.id)).forEach(c => c.items.forEach(i => add(i.name, c.title.toLowerCase())));
        ['add', 'remove', 'has', 'length', 'clear'].forEach(n => add(n, 'list'));
      } else {
        D.keywords.forEach(k => add(k.name, 'keyword'));
        D.categories.forEach(c => c.items.forEach(i => { if (!i.method) add(i.name, c.title.toLowerCase()); }));
        D.valueNames().forEach(v => add(v, 'value'));
        const s = scriptById(Code.current);
        if (s) { try { const info = L.extractProps(s.code); info.props.forEach(p => add(p.name, 'your setting')); (info.functions || []).forEach(f => add(f, 'your function')); } catch (e) { /* ignore */ } }
        allObjectNames().filter(n => /^\w+$/.test(n)).forEach(n => add(n, 'object'));
      }
      const seen = new Set();
      const out = list.filter(x => { const k = x.text.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return !word || (k.startsWith(word) && k !== word); }).slice(0, 40);
      if (!out.length) return null;
      return { list: out, from: CM.Pos(cur.line, start), to: CM.Pos(cur.line, cur.ch) };
    }
  });
}
function tipSetup(cm) {
  let tip = null;
  cm.getWrapperElement().addEventListener('mousemove', e => {
    const t = e.target;
    if (!t.classList || !(t.classList.contains('cm-builtin') || t.classList.contains('cm-keyword') || t.classList.contains('cm-def'))) { if (tip) { tip.remove(); tip = null; } return; }
    const word = t.textContent.trim();
    const d = D.lookup(word) || D.lookup('when ' + word);
    if (!d) return;
    if (!tip) { tip = h('div', { class: 'cm-tip' }); document.body.appendChild(tip); }
    tip.innerHTML = '';
    tip.append(h('code', { text: d.syntax || d.name }), h('p', { text: d.desc || '' }));
    tip.style.left = Math.min(e.clientX + 14, innerWidth - 360) + 'px'; tip.style.top = (e.clientY + 18) + 'px';
  });
  cm.getWrapperElement().addEventListener('mouseleave', () => { if (tip) { tip.remove(); tip = null; } });
}
function renderCheat() {
  const box = $('#cheat');
  box.innerHTML = '';
  const q = h('input', { placeholder: 'Search commands', autocomplete: 'off' });
  box.appendChild(h('label', { class: 'search' }, icon('search'), q));
  const list = h('div');
  box.appendChild(list);
  const insert = code => {
    const cm = Code.cm; if (!cm) return;
    const cur = cm.getCursor(); const line = cm.getLine(cur.line);
    const ind = (line.match(/^\s*/) || [''])[0];
    const text = code.split('\n').map((l, i) => i ? ind + l : l).join('\n');
    if (line.trim()) cm.replaceRange('\n' + ind + text, { line: cur.line, ch: line.length }); else cm.replaceRange(text, { line: cur.line, ch: ind.length });
    cm.focus();
  };
  const render = () => {
    const s = q.value.trim().toLowerCase();
    list.innerHTML = '';
    const item = (code, desc) => { const it = h('div', { class: 'cheat-item', title: 'Click to put this in your code' }, h('code', { text: code }), desc ? h('p', { text: desc }) : null); it.addEventListener('click', () => insert(code)); return it; };
    if (!s) list.appendChild(h('p', { class: 'cheat-blurb', text: 'Click anything to put it in your code. Hover a blue word in your code to see what it does.' }));
    const evs = D.events.filter(e => !s || (e.syntax + e.desc).toLowerCase().includes(s));
    if (evs.length) { list.appendChild(h('h3', { text: 'Events' })); evs.forEach(e => list.appendChild(item(e.example, e.desc))); }
    if (!s) { list.appendChild(h('h3', { text: 'Recipes' })); D.snippets.forEach(sn => list.appendChild(item(sn.code, sn.title))); }
    for (const c of D.categories) {
      const items = c.items.filter(i => !s || (i.name + ' ' + i.desc + ' ' + i.syntax).toLowerCase().includes(s));
      if (!items.length) continue;
      list.appendChild(h('h3', { text: c.title }));
      items.forEach(i => list.appendChild(item(i.example, i.desc)));
    }
    if (s) { const sn = D.snippets.filter(x => (x.title + x.code).toLowerCase().includes(s)); if (sn.length) { list.appendChild(h('h3', { text: 'Recipes' })); sn.forEach(x => list.appendChild(item(x.code, x.title))); } }
  };
  q.addEventListener('input', render);
  render();
}

/* =====================================================================
 * Bottom panel: Project and Console
 * ===================================================================== */
function renderBottom() {
  $$('#bottom-tabs .tab').forEach(t => t.classList.toggle('on', t.dataset.btab === S.btab));
  const body = $('#bottom-body'), acts = $('#bottom-acts');
  body.innerHTML = ''; acts.innerHTML = '';
  if (S.btab === 'backpack') { renderBackpack(body, acts); return; }
  if (S.btab === 'console') {
    acts.append(h('button', { class: 'btn small ghost', onclick: () => { S.logs = []; renderBottom(); updateBadge(); } }, icon('trash'), 'Clear'));
    const c = h('div', { class: 'console' });
    if (!S.logs.length) c.appendChild(h('div', { class: 'empty-note', text: 'Messages from your game show up here. Use print "hello" in a script to try it.' }));
    for (const l of S.logs) {
      const src = l.script ? `${l.object ? l.object + ' · ' : ''}${l.script}${l.line ? ' line ' + l.line : ''}` : (l.object || '');
      const srcEl = h('span', { class: 'src' + (l.scriptId ? ' link' : ''), text: src });
      if (l.scriptId) srcEl.addEventListener('click', () => openScript(l.scriptId, l.line));
      c.appendChild(h('div', { class: 'log ' + l.kind }, icon(l.kind === 'error' ? 'error' : l.kind === 'warn' ? 'warn' : l.kind === 'tip' ? 'sparkle' : 'chevr', 'k'),
        h('div', null, l.count > 1 ? h('span', { class: 'cnt', text: l.count }) : null, l.text, l.hint ? h('div', { class: 'hint', text: l.hint }) : null), srcEl));
    }
    body.appendChild(c);
    body.scrollTop = body.scrollHeight;
    return;
  }
  acts.append(
    h('button', { class: 'btn small', onclick: e => showMenu(e.currentTarget, newScriptMenu()) }, icon('plus'), 'New script'),
    h('button', { class: 'btn small', onclick: () => $('#file-import').click() }, icon('upload'), 'Import'),
    h('button', { class: 'btn small ghost', onclick: () => newScene() }, icon('scene'), 'New scene'));
  const counts = { scenes: S.project.scenes.length, scripts: S.project.scripts.length, prefabs: (S.project.prefabs || []).length, models: 0, textures: 0, sounds: 0, videos: 0, cutscenes: (S.project.cutscenes || []).length, dialogues: (S.project.dialogues || []).length };
  for (const a of S.project.assets || []) counts[a.type + 's'] = (counts[a.type + 's'] || 0) + 1;
  const folders = h('div', { class: 'folders' }, [['scenes', 'Scenes', 'scene'], ['scripts', 'Scripts', 'script'], ['prefabs', 'Prefabs', 'prefab'], ['cutscenes', 'Cutscenes', 'camera'], ['dialogues', 'Dialogues', 'text'], ['models', 'Models', 'model'], ['textures', 'Pictures', 'image'], ['sounds', 'Sounds', 'sound'], ['videos', 'Videos', 'play']].map(([k, label, ic]) =>
    h('button', { class: 'folder' + (S.folder === k ? ' on' : ''), onclick: () => { S.folder = k; renderBottom(); } }, icon(ic), label, h('span', { class: 'n', text: counts[k] || 0 }))));
  const grid = h('div', { class: 'assets' });
  const item = (label, sub, ic, opts) => {
    const b = h('button', { class: 'asset' + (opts.sel ? ' sel' : ''), title: opts.title || label, draggable: opts.drag ? 'true' : null },
      h('div', { class: 'thumb', style: opts.img ? { backgroundImage: `url(${opts.img})` } : null }, opts.img ? null : icon(ic)), h('div', { class: 'label', text: label }), sub ? h('div', { class: 'sub', text: sub }) : null);
    if (opts.drag) b.addEventListener('dragstart', e => e.dataTransfer.setData('text/fizz-asset', opts.drag));
    if (opts.open) b.addEventListener('dblclick', opts.open);
    b.addEventListener('click', () => { S.assetSel = opts.key; $$('.asset.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); if (opts.click) opts.click(); });
    if (opts.menu) b.addEventListener('contextmenu', e => { e.preventDefault(); showMenu({ x: e.clientX, y: e.clientY }, opts.menu); });
    grid.appendChild(b);
  };
  const f = S.folder;
  /* folders inside a tab: shows the path, the folders here, and gives back the things in this folder */
  const inFolder = (kind, list) => {
    S.dirs = S.dirs || {}; const all = folderList(kind, list); let cur = S.dirs[kind] || ''; if (cur && !all.includes(cur)) cur = S.dirs[kind] = '';
    const go = d => { S.dirs[kind] = d; renderBottom(); };
    const dropOn = (el, d) => {
      el.addEventListener('dragover', e => { if (Array.from(e.dataTransfer.types).includes('text/fizz-asset')) { e.preventDefault(); el.classList.add('over'); } });
      el.addEventListener('dragleave', () => el.classList.remove('over'));
      el.addEventListener('drop', e => { const v = e.dataTransfer.getData('text/fizz-asset'); if (!v) return; e.preventDefault(); e.stopPropagation(); const it = list.find(x => x.id === v.slice(v.indexOf(':') + 1)); if (it) { it.folder = d; markDirty(); renderBottom(); } });
      return el;
    };
    const bar = h('div', { class: 'crumbs' }), parts = cur ? cur.split('/') : [];
    const crumb = (label, d) => dropOn(h('button', { class: 'crumb' + (d === cur ? ' on' : ''), title: 'Drag things here to move them', onclick: () => go(d) }, label), d);
    bar.append(crumb('All', '')); parts.forEach((q, i) => bar.append(h('span', { text: '›' }), crumb(q, parts.slice(0, i + 1).join('/'))));
    bar.append(h('button', { class: 'crumb new', onclick: async () => { const n = await askText('New folder', 'New folder'); const nm = n && n.replace(/[\\/]+/g, ' ').trim(); if (!nm) return; const d = (cur ? cur + '/' : '') + nm; const fl = S.project.folders = S.project.folders || {}; fl[kind] = [...new Set((fl[kind] || []).concat(d))]; markDirty(); go(d); } }, '+ Folder'));
    grid.appendChild(bar);
    const kids = [...new Set(all.filter(d => d !== cur && (!cur || d.startsWith(cur + '/'))).map(d => (cur ? cur + '/' : '') + d.slice(cur ? cur.length + 1 : 0).split('/')[0]))].sort((a, b) => a.localeCompare(b));
    const inside = d => list.filter(x => (x.folder || '') === d || (x.folder || '').startsWith(d + '/'));
    const move = (from, to) => { for (const x of inside(from)) x.folder = (to + x.folder.slice(from.length)).replace(/^\//, ''); const fl = (S.project.folders || {})[kind]; if (fl) S.project.folders[kind] = [...new Set(fl.map(d => d === from || d.startsWith(from + '/') ? (to + d.slice(from.length)).replace(/^\//, '') : d).filter(Boolean))]; markDirty(); renderBottom(); };
    for (const d of kids) {
      const n = inside(d).length, nm = d.split('/').pop(), up = d.split('/').slice(0, -1).join('/');
      const b = dropOn(h('button', { class: 'asset dir', title: 'Click to open' }, h('div', { class: 'thumb', text: '📁' }), h('div', { class: 'label', text: nm }), h('div', { class: 'sub', text: n + (n === 1 ? ' thing' : ' things') })), d);
      b.addEventListener('click', () => go(d));
      b.addEventListener('contextmenu', e => { e.preventDefault(); showMenu({ x: e.clientX, y: e.clientY }, [
        { label: 'Open', icon: 'folder', action: () => go(d) },
        { label: 'Rename', icon: 'text', action: async () => { const v = await askText('Rename folder', nm); const q = v && v.replace(/[\\/]+/g, ' ').trim(); if (q) move(d, (up ? up + '/' : '') + q); } },
        { label: 'Remove folder', icon: 'trash', desc: 'Keeps the things inside, and moves them out', action: () => move(d, up) }]); });
      grid.appendChild(b);
    }
    return list.filter(x => (x.folder || '') === cur);
  };
  if (f === 'scenes') {
    S.project.scenes.forEach(sc => item(sc.name, sc.id === S.project.startScene ? 'start scene' : (sc.id === S.sceneId ? 'open' : 'scene'), 'scene', { key: sc.id, sel: sc.id === S.sceneId, open: () => switchScene(sc.id), title: 'Double-click to open', menu: [
      { label: 'Open', icon: 'scene', action: () => switchScene(sc.id) },
      { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename scene', sc.name); if (n) { sc.name = n; commit(); renderAll(); } } },
      { label: 'Duplicate', icon: 'copy', action: () => { const c = U.clone(sc); c.id = U.id('s'); c.name = sc.name + ' copy'; S.project.scenes.push(c); commit(); renderAll(); } },
      { label: 'Start the game here', icon: 'play', action: () => { S.project.startScene = sc.id; commit(); renderBottom(); } },
      { label: 'Delete', icon: 'trash', disabled: S.project.scenes.length < 2, action: async () => { if (await confirmBox('Delete scene?', `"${sc.name}" and everything in it will be removed.`, 'Delete')) { S.project.scenes = S.project.scenes.filter(x => x !== sc); if (S.project.startScene === sc.id) S.project.startScene = S.project.scenes[0].id; if (S.sceneId === sc.id) switchScene(S.project.scenes[0].id); commit(); renderAll(); } } }] }));
  } else if (f === 'scripts') {
    const newB = h('button', { class: 'asset new', onclick: e => showMenu(e.currentTarget, newScriptMenu()) }, h('div', { class: 'thumb' }, icon('plus')), h('div', { class: 'label', text: 'New script' }));
    const shown = inFolder('scripts', S.project.scripts);
    grid.appendChild(newB);
    shown.forEach(s => {
      const users = S.project.scenes.reduce((n, sc) => n + sc.objects.filter(o => o.components.some(c => c.script === s.id)).length, 0);
      item(s.name, s.lang === 'js' ? 'javascript' : (users ? `on ${users} object${users > 1 ? 's' : ''}` : 'not used'), 'script', { key: s.id, drag: 'script:' + s.id, open: () => openScript(s.id), title: 'Double-click to edit. Drag onto an object to attach.', menu: [
        { label: 'Edit code', icon: 'script', action: () => openScript(s.id) },
        { label: 'Add to selected object', icon: 'plus', disabled: !S.sel, action: () => attachScript(S.sel, s.id) },
        { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename script', s.name); if (n) { s.name = uniqueScriptName(n, s); commit(); renderAll(); } } },
        { label: 'Duplicate', icon: 'copy', action: () => { const c = { id: U.id('sc'), name: uniqueScriptName(s.name + ' copy'), code: s.code, lang: s.lang }; S.project.scripts.push(c); commit(); renderBottom(); } },
        { label: 'Delete', icon: 'trash', action: async () => { if (await confirmBox('Delete script?', `"${s.name}" will be removed from every object that uses it.`, 'Delete')) { S.project.scripts = S.project.scripts.filter(x => x !== s); for (const sc of S.project.scenes) for (const o of sc.objects) o.components = o.components.filter(c => c.script !== s.id); closeScriptTab(s.id); commit(); renderAll(); } } }] });
    });
    // the code inside the parts this game uses (so every template shows its code, even without scripts)
    const uses = new Map();
    for (const sc of S.project.scenes) for (const o of sc.objects) o.components.forEach((c, idx) => { if (!c || c.type === 'Script' || !Fizz.Kit.specs[c.type]) return; const u = uses.get(c.type) || { n: 0, o, c, idx }; u.n++; uses.set(c.type, u); });
    if (uses.size && Fizz.Kit14) {
      grid.appendChild(h('div', { class: 'empty-note', style: { gridColumn: '1/-1', textAlign: 'left' }, text: '</> Code inside this game\'s parts (' + uses.size + '). Double-click one to read the real code, or make your own version to change it.' }));
      [...uses.entries()].sort((x, y) => y[1].n - x[1].n).forEach(([type, u]) => {
        const mine = (S.project.customParts || []).some(e => e.type === type), label = (Fizz.Kit.specs[type] || {}).label || type;
        item((mine ? '⭐ ' : '</> ') + label, (mine ? 'your code · ' : 'part code · ') + 'on ' + u.n + ' object' + (u.n > 1 ? 's' : ''), 'script', { key: 'part:' + type, open: () => openPartCode(u.o, u.c, u.idx, true), title: 'Double-click to see the code', menu: [
          { label: 'See the code', icon: 'script', action: () => openPartCode(u.o, u.c, u.idx, true) }] });
      });
    }
  } else if (f === 'prefabs') {
    if (!(S.project.prefabs || []).length) grid.appendChild(h('div', { class: 'empty-note', style: { gridColumn: '1/-1' }, text: 'No prefabs yet. Right-click an object in the Hierarchy and pick "Make prefab". Then spawn copies with spawn("Name").' }));
    (S.project.prefabs || []).forEach(pf => item(pf.name, pf.objects.length + ' part' + (pf.objects.length > 1 ? 's' : ''), 'prefab', { key: pf.id, drag: 'prefab:' + pf.id, open: () => addPrefab(pf.id), title: 'Drag into the scene, or double-click to add', menu: [
      { label: 'Add to scene', icon: 'plus', action: () => addPrefab(pf.id) },
      { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename prefab', pf.name); if (n) { pf.name = n; commit(); renderBottom(); } } },
      { label: 'Delete', icon: 'trash', action: () => { S.project.prefabs = S.project.prefabs.filter(x => x !== pf); commit(); renderBottom(); } }] }));
  } else if (f === 'cutscenes' || f === 'dialogues') {
    const kind = f === 'cutscenes' ? 'cutscene' : 'dialogue';
    grid.appendChild(h('button', { class: 'asset new', onclick: () => { const it = newStory(kind); openStory(kind, it.id); } }, h('div', { class: 'thumb' }, icon('plus')), h('div', { class: 'label', text: 'New ' + kind })));
    (S.project[f] || []).forEach(it => item(it.name, kind === 'cutscene' ? (it.steps || []).length + ' steps' : (it.nodes || []).length + ' lines', kind === 'cutscene' ? 'camera' : 'text', { key: it.id, open: () => openStory(kind, it.id), title: 'Double-click to edit', menu: [
      { label: 'Edit', icon: 'script', action: () => openStory(kind, it.id) },
      { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename', it.name); if (n) { it.name = n; commit(); renderBottom(); } } },
      { label: 'Duplicate', icon: 'copy', action: () => { const c = U.clone(it); c.id = U.id(kind[0]); c.name = it.name + ' copy'; S.project[f].push(c); commit(); renderBottom(); } },
      { label: 'Delete', icon: 'trash', action: async () => { if (await confirmBox('Delete ' + it.name + '?', '', 'Delete')) { S.project[f] = S.project[f].filter(x => x !== it); commit(); renderBottom(); } } }] }));
  } else {
    const type = f === 'models' ? 'model' : f === 'textures' ? 'texture' : f === 'videos' ? 'video' : 'sound';
    const list = (S.project.assets || []).filter(a => a.type === type);
    if (!list.length && type === 'video') grid.appendChild(h('div', { class: 'empty-note', style: { gridColumn: '1/-1' }, text: 'Import .mp4 or .webm videos, then show them on a TV (Add › Video screen).' }));
    else if (!list.length) grid.appendChild(h('div', { class: 'empty-note', style: { gridColumn: '1/-1' }, text: type === 'model' ? 'Import .glb, .gltf, .fbx or .obj models, or a .unitypackage from the Unity Asset Store. Drag files right onto this window.' : type === 'texture' ? 'Import .png, .jpg or .webp pictures. Drag one onto an object to put it on.' : 'Import .mp3, .wav or .ogg sounds. Play them with playSound "name".' }));
    (list.length ? inFolder(f, list) : list).forEach(a => item(a.name, `${a.format} · ${U.fmtBytes(a.size || 0)}`, type === 'model' ? 'model' : type === 'texture' ? 'image' : type === 'video' ? 'play' : 'sound', { key: a.id, img: type === 'texture' && a.format !== 'tga' ? a.data : (a.meta && a.meta.thumb) || null, drag: type + ':' + a.id,
      open: type === 'model' ? () => addModelObject(a.id) : type === 'sound' ? () => { Fizz.Audio.ensure(); Fizz.Audio.play(a.name.replace(/\.[a-z0-9]+$/i, '')); } : null,
      title: type === 'model' ? 'Drag into the scene, or double-click to add' : type === 'sound' ? `Double-click to hear it. In code: playSound "${a.name.replace(/\.[a-z0-9]+$/i, '')}"` : 'Drag onto an object to use it',
      menu: [
        type === 'model' ? { label: 'Add to scene', icon: 'plus', action: () => addModelObject(a.id) } : type === 'texture' ? { label: 'Put on selected object', icon: 'image', disabled: !S.sel, action: () => applyTexture(S.sel, a.id) } : { label: 'Play', icon: 'play', action: () => { Fizz.Audio.ensure(); Fizz.Audio.play(a.name.replace(/\.[a-z0-9]+$/i, '')); } },
        type === 'model' ? { label: 'Import size…', icon: 'scale', desc: 'Make the model bigger or smaller', action: async () => { const n = await askText('Import size (1 = as is, 0.01 = shrink 100×)', String((a.meta && a.meta.scale) || 1)); const v = parseFloat(n); if (v > 0) { a.meta = a.meta || {}; a.meta.scale = v; Fizz.Assets.models.delete(a.id); Fizz.Assets.modelReady.delete(a.id); await Fizz.Assets.loadModel(a.id).catch(() => {}); rebuildScene(); commit(); } } } : null,
        { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename', a.name); if (n) { a.name = n; markDirty(); renderBottom(); } } },
        { label: 'Delete', icon: 'trash', action: async () => { if (await confirmBox('Delete ' + a.name + '?', 'Objects using it will show a placeholder.', 'Delete')) { S.project.assets = S.project.assets.filter(x => x !== a); markDirty(); rebuildScene(); renderAll(); } } }
      ].filter(Boolean) }));
  }
  body.appendChild(h('div', { class: 'proj' }, folders, grid));
}
/** Every folder of a tab (and the folders around them). */
function folderList(kind, list) {
  const out = new Set(); const add = d => { const q = d.split('/'); for (let i = 1; i <= q.length; i++) out.add(q.slice(0, i).join('/')); };
  for (const x of list) if (x.folder) add(x.folder); for (const d of ((S.project.folders || {})[kind] || [])) if (d) add(d);
  return [...out];
}
/** Swaps the stand-in boxes of a Godot import for the real models, once those are in the project. Returns how many. */
function fillMissing(project) {
  const models = (project.assets || []).filter(a => a.type === 'model'); let n = 0;
  const tail = x => String(x).toLowerCase().replace(/^res:\/\//, '').split('/');
  for (const sc of project.scenes) for (const o of sc.objects.slice()) {
    if (!o.missingModel) continue;
    const want = tail(o.missingModel); let best = null, bs = 0;
    for (const a of models) { const have = tail((a.folder ? a.folder + '/' : '') + a.name); let k = 0; while (k < have.length && k < want.length && have[have.length - 1 - k] === want[want.length - 1 - k]) k++; if (k > bs) { bs = k; best = a; } }
    if (!best) continue;
    sc.objects = sc.objects.filter(x => !(x.parent === o.id && / \(missing model\)$/.test(x.name)));
    const loop = ((best.meta && best.meta.animations) || []).find(x => /loop|cycle/i.test(x));
    o.components.unshift(Fizz.makeComponent('MeshRenderer', { shape: 'model', model: best.id, color: '#ffffff', animation: loop || '' }));
    const col = o.components.find(c => c.type === 'Collider'); if (col) col.shape = 'box';
    delete o.missingModel; n++;
  }
  return n;
}
function newStory(kind) {
  const key = kind === 'cutscene' ? 'cutscenes' : 'dialogues';
  const list = S.project[key] = S.project[key] || [];
  const base = kind === 'cutscene' ? 'Cutscene' : 'Dialogue';
  let n = list.length + 1; while (list.some(x => x.name === base + ' ' + n)) n++;
  const it = kind === 'cutscene' ? { id: U.id('c'), name: base + ' ' + n, bars: true, skippable: true, then: 'continue', steps: [] } : { id: U.id('d'), name: base + ' ' + n, nodes: [{ id: 'start', speaker: '', text: 'Hello!', choices: [], next: '' }] };
  list.push(it); commit(); renderBottom();
  return it;
}
function openStory(kind, id) { if (Fizz.Tools && Fizz.Tools[kind]) Fizz.Tools[kind](id); else toast('The ' + kind + ' editor is still loading…', true); }
/* ---------- the Backpack: things you keep for every project ---------- */
const Backpack = {
  db: null,
  open() { if (this.db) return Promise.resolve(true); return new Promise(res => { try { const rq = indexedDB.open('fizz-backpack', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('items', { keyPath: 'id' }); rq.onsuccess = () => { this.db = rq.result; res(true); }; rq.onerror = () => res(false); } catch (e) { res(false); } }); },
  async all() { if (!await this.open()) return []; return new Promise(res => { try { const r = this.db.transaction('items', 'readonly').objectStore('items').getAll(); r.onsuccess = () => res((r.result || []).sort((a, b) => b.added - a.added)); r.onerror = () => res([]); } catch (e) { res([]); } }); },
  async put(it) { if (!await this.open()) throw new Error('This browser blocks storage'); return new Promise((res, rej) => { const r = this.db.transaction('items', 'readwrite').objectStore('items').put(it); r.onsuccess = () => res(); r.onerror = () => rej(r.error); }); },
  async del(id) { if (!await this.open()) return; return new Promise(res => { const r = this.db.transaction('items', 'readwrite').objectStore('items').delete(id); r.onsuccess = () => res(); r.onerror = () => res(); }); }
};
function usedRefs(list) {
  const scripts = new Set(), assets = new Set();
  const asset = v => { if (v && typeof v === 'string' && !v.startsWith('builtin:')) assets.add(v); };
  for (const o of list) for (const c of o.components) { if (c.type === 'Script' && c.script) scripts.add(c.script); asset(c.texture); asset(c.model); asset(c.picture); (c.shows || []).forEach(sh => { asset(sh.picture); asset(sh.video); }); }
  return { scripts: S.project.scripts.filter(x => scripts.has(x.id)), assets: (S.project.assets || []).filter(a => assets.has(a.id)) };
}
function objectsThumb(list) {
  try {
    if (!thumbRenderer) { thumbRenderer = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); thumbRenderer.setSize(128, 128, false); thumbRenderer.shadowMap.enabled = false; }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#554433', 2.4)); const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(3, 5, 4); sc.add(dl);
    const nodes = new Map(); for (const o of list) nodes.set(o.id, Fizz.Build.createNode(o, {}));
    for (const o of list) (o.parent && nodes.get(o.parent) || sc).add(nodes.get(o.id));
    sc.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sc); if (box.isEmpty()) return null;
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length() || 1;
    const cam = new THREE.PerspectiveCamera(35, 1, 0.01, size * 20); cam.position.copy(c).add(new THREE.Vector3(size * 0.8, size * 0.55, size * 1.1)); cam.lookAt(c);
    Fizz.Build.frameUpdate(sc, cam, c);
    thumbRenderer.render(sc, cam);
    return thumbRenderer.domElement.toDataURL('image/png');
  } catch (e) { return null; }
}
async function putInBackpack(id) {
  const list = cloneSubtree(id); list[0].parent = null;
  const refs = usedRefs(list);
  try {
    await Backpack.put({ id: U.id('bp'), name: list[0].name, objects: list, scripts: U.clone(refs.scripts), assets: U.clone(refs.assets), thumb: objectsThumb(list), added: Date.now() });
    toast(`"${list[0].name}" is in your Backpack. Open any project and add it from the Backpack tab.`);
    if (S.btab === 'backpack') renderBottom();
  } catch (e) { toast('Could not save to the Backpack: ' + e.message, true); }
}
async function useBackpackItem(it) {
  if (S.playing) return toast('Stop the game first to add things.');
  const map = new Map();
  for (const sc of it.scripts || []) { const same = S.project.scripts.find(x => x.name === sc.name && x.code === sc.code); if (same) map.set(sc.id, same.id); else { const ns = Object.assign({}, sc, { id: U.id('sc'), name: uniqueScriptName(sc.name) }); S.project.scripts.push(ns); map.set(sc.id, ns.id); } }
  S.project.assets = S.project.assets || [];
  for (const a of it.assets || []) { const same = S.project.assets.find(x => x.name === a.name && x.size === a.size && x.format === a.format); if (same) map.set(a.id, same.id); else { const na = Object.assign({}, a, { id: U.id('a') }); S.project.assets.push(na); map.set(a.id, na.id); } }
  const rootId = it.objects.find(o => !o.parent).id;
  const list = cloneSubtree(rootId, it.objects);
  list[0].parent = null;
  const re = v => map.has(v) ? map.get(v) : v;
  for (const o of list) for (const c of o.components) { if (c.script) c.script = re(c.script); if (c.texture) c.texture = re(c.texture); if (c.model) c.model = re(c.model); if (c.picture) c.picture = re(c.picture); (c.shows || []).forEach(sh => { if (sh.picture) sh.picture = re(sh.picture); if (sh.video) sh.video = re(sh.video); }); }
  Fizz.Assets.setProject(S.project);
  await Fizz.Assets.preload(S.project).catch(() => {});
  insertList(list); markDirty(); renderBottom();
  toast('Added ' + it.name + ' from your Backpack');
}
async function renderBackpack(body, acts) {
  acts.append(
    h('button', { class: 'btn small', disabled: !S.sel || null, onclick: () => S.sel && putInBackpack(S.sel) }, icon('plus'), 'Put selected in'),
    h('button', { class: 'btn small ghost', onclick: async () => { const items = await Backpack.all(); if (!items.length) return toast('Your Backpack is empty.'); saveFile('my-backpack.fizzpack.json', JSON.stringify({ fizzBackpack: 1, items }), 'application/json'); } }, icon('download'), 'Export'),
    h('button', { class: 'btn small ghost', onclick: async () => { const f = await pickFile('.json,application/json'); if (!f) return; try { const d = JSON.parse(await f.text()); const items = d.items || []; for (const it of items) { it.id = U.id('bp'); await Backpack.put(it); } toast('Added ' + items.length + ' things to your Backpack'); renderBottom(); } catch (e) { toast('That is not a Backpack file.', true); } } }, icon('upload'), 'Import'));
  const grid = h('div', { class: 'assets' });
  body.appendChild(h('div', { class: 'proj bp' }, h('div', { class: 'bp-side' }, h('b', { text: 'Your Backpack' }), h('p', { text: 'Like the Scratch backpack: things you keep here show up in every project in this browser. Right-click any object › Put in Backpack. Export it to move it to another computer.' })), grid));
  const items = await Backpack.all();
  if (S.btab !== 'backpack') return;
  if (!items.length) grid.appendChild(h('div', { class: 'empty-note', style: { gridColumn: '1/-1' }, text: 'Empty for now. Select an object and press "Put selected in", or right-click it in the Hierarchy.' }));
  for (const it of items) {
    const b = h('button', { class: 'asset', title: 'Double-click to add to this scene' }, h('div', { class: 'thumb', style: it.thumb ? { backgroundImage: `url(${it.thumb})` } : null }, it.thumb ? null : icon('prefab')), h('div', { class: 'label', text: it.name }), h('div', { class: 'sub', text: it.objects.length + ' part' + (it.objects.length > 1 ? 's' : '') + (it.scripts.length ? ' · ' + it.scripts.length + ' script' + (it.scripts.length > 1 ? 's' : '') : '') }));
    b.addEventListener('dblclick', () => useBackpackItem(it));
    b.addEventListener('contextmenu', e => { e.preventDefault(); showMenu({ x: e.clientX, y: e.clientY }, [{ label: 'Add to scene', icon: 'plus', action: () => useBackpackItem(it) }, { label: 'Rename', icon: 'text', action: async () => { const n = await askText('Rename', it.name); if (n) { it.name = n; await Backpack.put(it); renderBottom(); } } }, { label: 'Remove from Backpack', icon: 'trash', action: async () => { await Backpack.del(it.id); renderBottom(); } }]); });
    grid.appendChild(b);
  }
}
/* ---------- the Asset Library ---------- */
function openLibrary(parent, startTab) {
  if (!Fizz.Library) return;
  const Lib = Fizz.Library;
  const back = h('div', { class: 'modal-back' });
  const m = h('div', { class: 'modal lib-modal', role: 'dialog' });
  const close = () => back.remove();
  let tab = startTab || 'things', q = '';
  const tabs = h('div', { class: 'lib-tabs' });
  const search = h('input', { class: 'in', placeholder: 'Search: door, key, monster, fire, TV…', autocomplete: 'off' });
  const grid = h('div', { class: 'lib-grid' });
  const card2 = (emoji, img, name, desc, onclick) => { const b = h('button', { class: 'lib-card', onclick }, h('div', { class: 'lib-ic', style: img ? { backgroundImage: `url(${img})` } : null, text: img ? '' : emoji }), h('b', { text: name }), desc ? h('span', { text: desc }) : null); return b; };
  const render = () => {
    tabs.innerHTML = '';
    for (const [id, label] of [['things', 'Things'], ['characters', 'Characters'], ['pictures', 'Pictures']]) tabs.appendChild(h('button', { class: 'lib-tab' + (tab === id ? ' on' : ''), onclick: () => { tab = id; render(); } }, label));
    grid.innerHTML = '';
    const match = (...xs) => !q || xs.join(' ').toLowerCase().includes(q);
    if (tab === 'things') {
      for (const cat of Lib.categories) {
        const list = Lib.prefabs.filter(p => p.cat === cat && match(p.name, p.desc, p.cat));
        if (!list.length) continue;
        grid.appendChild(h('h4', { class: 'lib-cat', text: cat }));
        for (const p of list) grid.appendChild(card2(p.icon, null, p.name, p.desc, () => { close(); insertList(p.make(), parent); toast('Added ' + p.name + '. Its settings are in the Inspector.'); }));
      }
    } else if (tab === 'characters') {
      grid.appendChild(h('div', { class: 'card-desc', style: { gridColumn: '1/-1' }, text: 'Every character has a Character Rig: it walks, runs, jumps, crawls, dances, waves, jumpscares and moves its mouth when it talks. Pick how to use it.' }));
      for (const ch of Lib.characters) if (match(ch.name)) {
        const b = card2(ch.icon, null, ch.name, 'Click to choose how to use it', null);
        b.addEventListener('click', () => showMenu(b, characterMenu(parent).find(x => x.label.endsWith(ch.name)).submenu.map(x => Object.assign({}, x, { action: () => { close(); x.action(); } }))));
        grid.appendChild(b);
      }
    } else {
      grid.appendChild(h('div', { class: 'card-desc', style: { gridColumn: '1/-1' }, text: 'Built-in pictures, drawn by Fizz. Click one to add it as a 2D object that turns to face you. You can also use them on any Shape, item or popup.' }));
      for (const sp of Lib.sprites) if (match(sp.name, sp.cat)) grid.appendChild(card2('', Lib.spriteURL(sp.id), sp.name, sp.cat, () => { close(); insertList([Fizz.newObject(sp.name, [{ type: 'MeshRenderer', shape: 'sprite', texture: 'builtin:' + sp.id, color: '#ffffff' }, { type: 'Collider' }], { position: [0, 1, 0], scale: [1.5, 1.5, 1.5] })], parent); }));
    }
    if (!grid.children.length) grid.appendChild(h('div', { class: 'empty-note', text: 'Nothing matches "' + q + '".' }));
  };
  search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); render(); });
  m.append(h('div', { class: 'lib-head' }, h('h3', { text: 'Asset Library' }), tabs, search, h('button', { class: 'round-btn', title: 'Close', onclick: close }, icon('close'))), grid);
  back.appendChild(m); back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  back.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.body.appendChild(back);
  render(); setTimeout(() => search.focus(), 30);
}
function newScriptMenu() {
  return [{ label: 'Empty Fizz script', icon: 'script', desc: 'With a little starter code', action: () => { const s = newScript('My Script'); openScript(s.id); if (S.sel) attachScript(S.sel, s.id); } },
    { label: 'From the library', icon: 'sparkle', submenu: D.library.map(lib => ({ label: lib.name, icon: 'sparkle', desc: lib.desc, action: () => { const s = newScript(lib.name, lib.code); openScript(s.id); } })) },
    { sep: true },
    { label: 'JavaScript + Three.js script', icon: 'script', desc: 'Advanced: write real JavaScript with Three.js', action: () => { const s = newScript('Three Script', JS_TEMPLATE, 'js'); openScript(s.id); } }];
}
const JS_TEMPLATE = `// Advanced: a JavaScript script with full Three.js.
// You get: THREE (the Three.js library), me (this object) and game.
//   me.object  is this object's THREE.Group, me.mesh is its mesh
//   game.scene, game.camera, game.time, game.find("Name"), game.print(...)
//   me.run("say", "Hi!") runs any Fizz command
let knot;

function start() {
  const geometry = new THREE.TorusKnotGeometry(0.6, 0.2, 120, 16);
  const material = new THREE.MeshStandardMaterial({ color: 'hotpink', roughness: 0.3 });
  knot = new THREE.Mesh(geometry, material);
  knot.position.y = 2;
  me.object.add(knot);
}

function update(dt) {
  knot.rotation.y += dt;
  knot.rotation.x = Math.sin(game.time) * 0.5;
}
`;
function uniqueScriptName(base, self) { const names = new Set(S.project.scripts.filter(s => s !== self).map(s => s.name)); if (!names.has(base)) return base; for (let i = 2; ; i++) if (!names.has(base + ' ' + i)) return base + ' ' + i; }
function newScript(name, code, lang) {
  const s = { id: U.id('sc'), name: uniqueScriptName(name || 'My Script'), code: code || '# What should this object do?\n\nwhen start\n    say "Hello!"\nend\n', lang: lang || 'fizz' };
  S.project.scripts.push(s); commit(); renderBottom();
  return s;
}
function newScene() {
  if (S.playing) return toast('Stop the game first.');
  const tpl = Fizz.Templates.build('empty');
  const sc = tpl.scenes[0]; sc.name = 'Scene ' + (S.project.scenes.length + 1);
  S.project.scenes.push(sc); commit(); switchScene(sc.id);
  toast(`Made "${sc.name}". Use loadScene "${sc.name}" to go there in your game.`);
}
function switchScene(id) {
  if (S.playing) stopPlay();
  S.sceneId = id; S.sel = null;
  rebuildScene(); renderAll();
}
function log(entry) {
  const last = S.logs[S.logs.length - 1];
  if (last && last.text === entry.text && last.kind === entry.kind && last.line === entry.line && last.script === entry.script) last.count = (last.count || 1) + 1;
  else { S.logs.push(Object.assign({ count: 1 }, entry)); if (S.logs.length > 300) S.logs.shift(); }
  if (S.btab === 'console') renderBottom();
  updateBadge();
  if (entry.kind === 'error' && S.btab !== 'console') { S.btab = 'console'; renderBottom(); }
}
function updateBadge() { const n = S.logs.filter(l => l.kind === 'error').length; const b = $('#err-badge'); b.hidden = !n; b.textContent = n; }

/* =====================================================================
 * Play mode
 * ===================================================================== */
async function startPlay(opts) {
  if (S.playing) return;
  opts = opts && typeof opts === 'object' && !(opts instanceof Event) ? opts : {};
  if (V.gizmo) V.gizmo.detach();
  Fizz.Audio.ensure();
  S.logs = S.logs.filter(l => l.kind !== 'error'); updateBadge();
  const bad = [];
  for (const s of S.project.scripts) if (s.lang !== 'js' && scene().objects.some(o => o.components.some(c => c.script === s.id))) { const r = checkScript(s); if (r.error) bad.push([s, r.error]); }
  for (const [s, e] of bad) log({ kind: 'error', text: e.message, hint: e.hint + '\nThis script is skipped until it is fixed.', script: s.name, scriptId: s.id, line: e.line });
  S.playing = true; S.paused = false;
  document.body.classList.add('playing');
  const proj = JSON.parse(JSON.stringify(S.project));
  proj.startScene = S.sceneId;
  try {
    S.rt = new Fizz.Runtime({ project: proj, sceneId: S.sceneId, renderer: V.renderer, container: $('#viewport'), canvas: V.renderer.domElement, isEditor: true, startAt: opts.startAt || null,
      isActive: () => S.playing && S.tab === 'game' && !S.paused,
      onLog: e => log({ kind: e.kind || 'log', text: e.text, object: e.object, script: e.script, scriptId: e.scriptId }),
      onError: e => log({ kind: 'error', text: e.message, hint: e.hint, object: e.object, script: e.script, scriptId: e.scriptId, line: e.line }),
      onReload: () => {} });
    await S.rt.load();
    resizeView();
    S.rt.start(); S.rt._ready = true;
  } catch (e) {
    console.error(e);
    log({ kind: 'error', text: 'The game could not start: ' + e.message });
    stopPlay(); return;
  }
  updatePlayButtons();
  setTab('game');
  renderInspector(); renderUIPreview();
}
function stopPlay() {
  if (!S.playing) return;
  S.playing = false; S.paused = false;
  document.body.classList.remove('playing');
  if (S.rt) { try { S.rt.dispose(); } catch (e) { console.error(e); } S.rt = null; }
  Fizz.Audio.stopAll();
  updatePlayButtons();
  setTab('scene');
  attachGizmo(); renderInspector(); renderUIPreview();
}
function updatePlayButtons() {
  const pb = $('#play-btn');
  pb.innerHTML = ''; pb.append(icon(S.playing ? 'stop' : 'play'), h('span', { text: S.playing ? 'Stop' : 'Play' }));
  pb.title = S.playing ? 'Stop playing (Ctrl+P)' : 'Play your game (Ctrl+P)';
  $('#pause-btn').disabled = !S.playing; $('#step-btn').disabled = !S.playing;
  $('#pause-btn').classList.toggle('on', S.paused);
  $('#play-banner').hidden = !S.playing || S.tab !== 'scene';
}

/* =====================================================================
 * Importing files (models, pictures, sounds, Unity packages)
 * ===================================================================== */
const EXT = { glb: 'model', gltf: 'model', fbx: 'model', obj: 'model', png: 'texture', jpg: 'texture', jpeg: 'texture', webp: 'texture', gif: 'texture', bmp: 'texture', tga: 'texture', mp3: 'sound', wav: 'sound', ogg: 'sound', m4a: 'sound', mp4: 'video', webm: 'video', mov: 'video', ogv: 'video' };
const MIME = { glb: 'model/gltf-binary', gltf: 'model/gltf+json', fbx: 'application/octet-stream', obj: 'text/plain', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', tga: 'image/x-tga', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg' };
function bytesToDataURL(bytes, mime) {
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob([bytes], { type: mime })); });
}
/** Every command the parts add (setInvisible, aiState, hands…), even when the game isn't running, so the checker knows them. */
let kitCmdCache = null;
function kitCommandNames() {
  const K = Fizz.Kit; if (!K || !K.cmdDefs) return [];
  if (kitCmdCache && kitCmdCache.n === K.cmdDefs.length) return kitCmdCache.names;
  const names = [], P = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : P, apply: () => P, construct: () => P });
  const def = n => String(n || '').split(',').forEach(x => { x = x.trim(); if (x) names.push(x); });
  for (const fn of K.cmdDefs) { try { fn(P, def, P); } catch (e) { /* keep the names found so far */ } }
  kitCmdCache = { n: K.cmdDefs.length, names }; return names;
}
/** paths: optional Map(file -> its path inside the dropped folder), so folders are kept. */
async function importFiles(files, paths) {
  if (S.playing) stopPlay();
  if (Fizz.Godot && Fizz.Godot.looksGodot(files.map(f => f.name))) { await importGodot(Fizz.Godot.fromPairs(files.map(f => ({ path: f.name, file: f })))); return; }
  let added = [], skipped = 0;
  for (const file of files) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (/\.fizzpack\.json$/i.test(file.name)) { try { const d = JSON.parse(await file.text()); for (const it of d.items || []) { it.id = U.id('bp'); await Backpack.put(it); } S.btab = 'backpack'; renderBottom(); toast('Added to your Backpack'); } catch (e) { toast('That is not a Backpack file.', true); } continue; }
    if (ext === 'json' || ext === 'fizz') { openProjectFile(file); return; }
    if (ext === 'unitypackage') { const r = await importUnityPackage(file); added = added.concat(r.added); skipped += r.skipped; continue; }
    if (ext === 'zip' && await isGodotZipFile(file)) { await importGodot(file); return; }
    if (ext === 'zip') { const r = await importUnityZip(file); added = added.concat(r.added); skipped += r.skipped; continue; }
    const type = EXT[ext];
    if (!type) { skipped++; continue; }
    if (file.size > 25 * 1024 * 1024) toast(`${file.name} is big (${U.fmtBytes(file.size)}). Big files make your project slow to save.`, true);
    const at = paths && paths.get(file);
    let data = await bytesToDataURL(await file.arrayBuffer(), MIME[ext]);
    if (ext === 'gltf' && at && Fizz.Godot) data = await Fizz.Godot.inlineGltf(at, file, q => { for (const [f2, p2] of paths) if (p2 === q) return f2; return null; }) || data;
    const a = addAsset(file.name, type, ext, data, file.size);
    if (at && at.includes('/')) a.folder = at.slice(0, at.lastIndexOf('/'));
    added.push(a);
  }
  await finishImport(added, skipped);
}
function addAsset(name, type, format, data, size) {
  S.project.assets = S.project.assets || [];
  const a = { id: U.id('a'), name, type, format, data, size, meta: { scale: 1 } };
  S.project.assets.push(a);
  return a;
}
async function finishImport(added, skipped) {
  if (!added.length) { toast(skipped ? 'Fizz couldn\'t use those files. Try .glb, .fbx, .obj, .png, .jpg, .mp3 or .wav' : 'Nothing imported', true); return; }
  Fizz.Assets.setProject(S.project);
  const models = added.filter(a => a.type === 'model');
  for (const a of models) {
    try {
      const tpl = await Fizz.Assets.loadModel(a.id);
      const big = Math.max(tpl.size.x, tpl.size.y, tpl.size.z);
      if (big > 60) { a.meta.scale = big > 600 ? 0.01 : 0.1; Fizz.Assets.models.delete(a.id); Fizz.Assets.modelReady.delete(a.id); await Fizz.Assets.loadModel(a.id); }
      a.meta.animations = (tpl.animations || []).map(x => x.name);
      a.meta.thumb = modelThumb(Fizz.Assets.modelSync(a.id));
    } catch (e) { log({ kind: 'warn', text: `Couldn't read the model ${a.name}: ${e.message || e}` }); }
  }
  const filled = models.length ? fillMissing(S.project) : 0;
  if (filled) { commit(); rebuildScene(); renderAll(); }
  S.dirs = S.dirs || {};
  S.folder = models.length ? 'models' : added[0].type === 'texture' ? 'textures' : added[0].type === 'video' ? 'videos' : 'sounds';
  S.btab = 'project'; S.dirs[S.folder] = '';
  markDirty(); renderBottom();
  const n = k => added.filter(a => a.type === k).length;
  const parts = [n('model') && `${n('model')} model${n('model') > 1 ? 's' : ''}`, n('texture') && `${n('texture')} picture${n('texture') > 1 ? 's' : ''}`, n('sound') && `${n('sound')} sound${n('sound') > 1 ? 's' : ''}`, n('video') && `${n('video')} video${n('video') > 1 ? 's' : ''}`].filter(Boolean).join(', ');
  toast(`Imported ${parts}${skipped ? ` (skipped ${skipped} file${skipped > 1 ? 's' : ''} Fizz can't use)` : ''}`);
  if (filled) { toast(`🎉 Swapped ${filled} stand-in box${filled === 1 ? '' : 'es'} for the real models!`); return; }
  if (models.length === 1 && n('model') === 1) addModelObject(models[0].id);
}
async function importUnityPackage(file) {
  // A .unitypackage is a gzipped tar. Each asset is a folder: pathname (its path in Unity), asset (the file), asset.meta.
  let bytes;
  try {
    if (!window.DecompressionStream) throw new Error('This browser can\'t unzip Unity packages. Try Chrome, Edge or Firefox.');
    const stream = file.stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) { toast('Couldn\'t open ' + file.name + ': ' + e.message, true); return { added: [], skipped: 0 }; }
  const entries = new Map();
  let off = 0;
  const str = (a, b) => { let s = ''; for (let i = a; i < b && bytes[i]; i++) s += String.fromCharCode(bytes[i]); return s; };
  let longName = null;
  while (off + 512 <= bytes.length) {
    const name0 = str(off, off + 100);
    if (!name0) break;
    const size = parseInt(str(off + 124, off + 136).trim() || '0', 8) || 0;
    const type = String.fromCharCode(bytes[off + 156] || 48);
    const prefix = str(off + 345, off + 500);
    let name = longName || (prefix ? prefix + '/' + name0 : name0);
    longName = null;
    const dataStart = off + 512;
    if (type === 'L') longName = str(dataStart, dataStart + size);
    else if (type === '0' || type === '\0' || type === '7') {
      const parts = name.replace(/^\.\//, '').split('/');
      if (parts.length >= 2) {
        const guid = parts[0], leaf = parts.slice(1).join('/');
        const e = entries.get(guid) || {};
        if (leaf === 'pathname') e.path = new TextDecoder().decode(bytes.subarray(dataStart, dataStart + size)).split('\n')[0].trim();
        else if (leaf === 'asset') e.data = bytes.subarray(dataStart, dataStart + size);
        else if (leaf === 'asset.meta') e.meta = bytes.subarray(dataStart, dataStart + size);
        entries.set(guid, e);
      }
    }
    off = dataStart + Math.ceil(size / 512) * 512;
  }
  const r = await importUnityEntries(entries);
  log({ kind: 'tip', text: `Opened the Unity package "${file.name}": ${r.added.length} usable files, ${r.skipped} skipped.`, hint: UNITY_HINT });
  return r;
}
const UNITY_HINT = 'Fizz uses the models (.fbx, .obj, .glb), pictures, sounds and materials (which picture goes on which model) inside Unity files. Unity C# scripts, prefabs and scenes don\'t carry over, so you rebuild those with Fizz parts and scripts.';
/** Shared by .unitypackage and .zip: entries is a Map guid -> { path, data, meta }. Imports the usable files and maps Unity materials onto the models. */
async function importUnityEntries(entries) {
  const added = []; let skipped = 0;
  const dec = d => new TextDecoder().decode(d);
  const texByGuid = new Map(), mats = [], items = [];
  for (const [guid, e] of entries) {
    if (!e.path || !e.data) continue;
    const base = e.path.split('/').pop(), ext = (base.split('.').pop() || '').toLowerCase();
    if (ext === 'mat') { mats.push({ guid, base, text: dec(e.data) }); continue; }
    const type = EXT[ext];
    if (!type) { if (!/\.(meta|cs|prefab|unity|asset|controller|anim|shader|json|txt|md|asmdef)$/i.test(base)) skipped++; else skipped++; continue; }
    items.push({ guid, base, ext, type, data: e.data, meta: e.meta ? dec(e.meta) : '' });
  }
  items.sort((a, b) => (a.type === 'texture' ? 0 : 1) - (b.type === 'texture' ? 0 : 1));
  for (const it of items) {
    if (it.data.length > 30 * 1024 * 1024) { skipped++; continue; }
    const a = addAsset(it.base, it.type, it.ext, await bytesToDataURL(it.data, MIME[it.ext]), it.data.length);
    added.push(a); if (it.type === 'texture') texByGuid.set(it.guid, a.id); it.asset = a;
  }
  // Unity materials: which picture (and colour) each material uses
  const matByGuid = new Map(), matByName = {};
  for (const m of mats) {
    const t = m.text, name = ((/m_Name:\s*(.*)/.exec(t) || [])[1] || m.base.replace(/\.mat$/i, '')).trim();
    const texOf = prop => { const r = new RegExp('- ' + prop + ':\\s*\\n\\s*m_Texture:\\s*\\{[^}]*guid:\\s*([0-9a-f]{32})', 'i').exec(t); return r ? texByGuid.get(r[1]) : null; };
    const colOf = prop => { const r = new RegExp('- ' + prop + ':\\s*\\{r:\\s*([\\d.e-]+),\\s*g:\\s*([\\d.e-]+),\\s*b:\\s*([\\d.e-]+)', 'i').exec(t); return r ? [+r[1], +r[2], +r[3]] : null; };
    const info = { tex: texOf('_BaseMap') || texOf('_MainTex') || texOf('_BaseColorMap') || texOf('_Albedo') || null, normal: texOf('_BumpMap') || texOf('_NormalMap') || null, color: colOf('_BaseColor') || colOf('_Color') || null };
    matByGuid.set(m.guid, info); matByName[name.toLowerCase().replace(/[._ -]?(mat|material)$/, '').trim()] = info;
  }
  let mapped = 0;
  for (const it of items) {
    if (it.type !== 'model' || !it.asset) continue;
    const um = {};
    // the model's .meta can say "this material name -> that .mat file" (externalObjects / remap)
    const re = /name:\s*([^\n]+)\n(?:[^\n]*\n){0,4}?\s*second:\s*\{[^}]*guid:\s*([0-9a-f]{32})/g; let r;
    while ((r = re.exec(it.meta))) { const info = matByGuid.get(r[2]); if (info) um[r[1].trim().toLowerCase().replace(/[._ -]?(mat|material)$/, '')] = info; }
    for (const k in matByName) if (!(k in um)) um[k] = matByName[k];
    // no materials? textures named like the model still help
    if (!Object.keys(um).length) { const stem = it.base.replace(/\.[^.]+$/, '').toLowerCase(); const tex = items.find(x => x.type === 'texture' && x.base.toLowerCase().replace(/\.[^.]+$/, '').replace(/[_ -]?(albedo|diffuse|basecolor|base_color|color|d|tex)$/i, '') === stem); if (tex && tex.asset) um[stem] = { tex: tex.asset.id }; }
    if (Object.keys(um).length) { it.asset.meta.unityMats = um; mapped++; }
  }
  if (mapped) log({ kind: 'tip', text: `Put Unity materials on ${mapped} model${mapped > 1 ? 's' : ''}, so they keep their pictures and colours.` });
  return { added, skipped };
}
/** A .zip of a Unity project folder (or just its Assets folder). Uses the .meta files to know each file's id. */
async function loadJSZip() {
  if (window.JSZip) return;
  await new Promise((res, rej) => { const s = document.createElement('script'); const me = [...document.scripts].find(x => /fizz-editor\.js/.test(x.src)); s.src = me ? me.src.replace(/fizz-editor\.js.*$/, 'vendor/jszip.min.js') : 'js/vendor/jszip.min.js'; s.onload = res; s.onerror = () => rej(new Error('Couldn\'t load the unzipper')); document.head.appendChild(s); });
}
async function isGodotZipFile(file) { try { await loadJSZip(); const zip = await window.JSZip.loadAsync(await file.arrayBuffer()); file._zip = zip; return Fizz.Godot && Fizz.Godot.isGodotZip(zip); } catch (e) { return false; } }
/** Dropped folders / files: read every file inside, then import as Godot if it is a Godot project. */
async function dropGodot(entries, flat) {
  const pairs = [];
  const readDir = dir => new Promise(res => { const r = dir.createReader(), all = []; const more = () => r.readEntries(list => { if (!list.length) return res(all); all.push(...list); more(); }, () => res(all)); more(); });
  const walk = async en => {
    if (en.isFile) { const f = await new Promise(res => en.file(res, () => res(null))); if (f) pairs.push({ path: en.fullPath.replace(/^\//, ''), file: f }); }
    else if (en.isDirectory && !/^(\.godot|\.git|\.import|node_modules)$/.test(en.name)) for (const c of await readDir(en)) await walk(c);
  };
  try { if (entries.length) for (const en of entries) await walk(en); else flat.forEach(f => pairs.push({ path: f.name, file: f })); } catch (e) { flat.forEach(f => pairs.push({ path: f.name, file: f })); }
  if (!Fizz.Godot.looksGodot(pairs.map(p => p.path))) { const zips = pairs.filter(p => /\.zip$/i.test(p.path)); if (zips.length) return importFiles(zips.map(p => p.file)); const use = pairs.filter(p => !/\.(import|uid|txt|md|bin|gd|tres|gdshader|cfg|DS_Store)$/i.test(p.path)); return importFiles(use.map(p => p.file), new Map(pairs.map(p => [p.file, p.path]))); }
  importGodot(Fizz.Godot.fromPairs(pairs));
}
/** Godot 4 project (a .zip, or files picked as a folder) -> a new Fizz project. */
async function importGodot(src) {
  if (!Fizz.Godot) return toast('The Godot importer didn\'t load.', true);
  toast('Opening the Godot project…');
  try {
    let files;
    if (src instanceof File || (src && src.name && src.arrayBuffer)) { await loadJSZip(); const zip = src._zip || await window.JSZip.loadAsync(await src.arrayBuffer()); files = await Fizz.Godot.fromZip(zip); }
    else if (src instanceof Map) files = src;
    else files = Fizz.Godot.fromFileList(src);
    try { Fizz.Godot.checkOpts = { commands: D.commandNames().concat(kitCommandNames(), ['moveBackward', 'turnLeft', 'turnRight', 'glideBy', 'follow', 'clone', 'stop', 'freeze', 'log', 'teleport', 'scaleTo', 'gameOver', 'sound', 'music', 'message', 'think']), values: D.valueNames() }; } catch (e) { Fizz.Godot.checkOpts = null; }
    const r = await Fizz.Godot.importFiles(files, t => log({ kind: 'info', text: t }));
    if (S.dirty) autosave();
    if ((r.missing || []).length && S.project) {
      const want = new Set(r.missing.map(x => x.split('/').pop().toLowerCase())), have = (S.project.assets || []).filter(a => a.type === 'model' && want.has(a.name.toLowerCase()));
      if (have.length) { for (const a of have) r.project.assets.push(U.clone(a)); const got = new Set(have.map(a => a.name.toLowerCase())); fillMissing(r.project); r.missing = r.missing.filter(x => !got.has(x.split('/').pop().toLowerCase())); r.stats.models += have.length; r.notes.unshift('Used ' + have.length + ' models from the project you had open.'); }
    }
    loadProject(r.project); hideHub();
    const st = r.stats;
    const body = h('div', {}, h('p', { text: `Made "${r.project.name}" with ${st.scenes} scene${st.scenes === 1 ? '' : 's'}, ${st.objects} objects, ${st.scripts} script${st.scripts === 1 ? '' : 's'}, ${st.models} model${st.models === 1 ? '' : 's'}, ${st.pictures} picture${st.pictures === 1 ? '' : 's'} and ${st.sounds} sound${st.sounds === 1 ? '' : 's'}.` }),
      r.notes.length ? h('div', { class: 'card-desc', style: { maxHeight: '240px', overflow: 'auto', textAlign: 'left' } }, ...r.notes.slice(0, 60).map(n => h('div', { text: '• ' + n }))) : null,
      h('p', { class: 'card-desc', text: 'Scripts were translated as well as Fizz can: open them to see the lines marked "# Godot:" that need doing by hand. Your Godot project wasn\'t changed.' }));
    const lost = r.missing || [];
    if (lost.length) {
      const models = lost.some(x => /\.(glb|gltf|fbx|obj|tscn)$/i.test(x));
      body.insertBefore(h('div', { style: { background: '#ffb02022', border: '1px solid #ffb020', borderRadius: '12px', padding: '10px 12px', textAlign: 'left', margin: '8px 0' } },
        h('b', { text: `⚠️ ${lost.length} file${lost.length === 1 ? ' is' : 's are'} missing` }),
        h('div', { text: (models ? 'The coloured boxes are standing in for them. ' : '') + 'To get the real ones, drag the folder they are in (like "Models") into this project now, and Fizz swaps the boxes for them.' }),
        h('div', { class: 'card-desc', style: { maxHeight: '110px', overflow: 'auto' }, text: lost.map(x => x.replace(/^res:\/\//, '')).join(', ') })), body.children[1] || null);
      log({ kind: 'warn', text: 'Godot import: missing files: ' + lost.join(', ') });
    }
    for (const n of r.notes) log({ kind: 'tip', text: 'Godot import: ' + n });
    modal('🤖 Godot project imported!', '', [{ label: 'Let\'s go', value: 'ok', primary: true }], body);
  } catch (e) { console.error(e); toast('Couldn\'t import that Godot project: ' + (e.message || e), true); }
}
async function importUnityZip(file) {
  try {
    if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement('script'); const me = [...document.scripts].find(x => /fizz-editor\.js/.test(x.src)); s.src = me ? me.src.replace(/fizz-editor\.js.*$/, 'vendor/jszip.min.js') : 'js/vendor/jszip.min.js'; s.onload = res; s.onerror = () => rej(new Error('Couldn\'t load the zip reader')); document.head.appendChild(s); });
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const files = Object.values(zip.files).filter(f => !f.dir && !/(^|\/)(__MACOSX|Library|Temp|Logs|obj)\//.test(f.name));
    const byPath = new Map(files.map(f => [f.name, f]));
    const entries = new Map(); let n = 0;
    for (const f of files) {
      if (/\.meta$/i.test(f.name)) continue;
      const metaF = byPath.get(f.name + '.meta'); let meta = null, guid = null;
      if (metaF) { meta = await metaF.async('uint8array'); const g = /guid:\s*([0-9a-f]{32})/.exec(new TextDecoder().decode(meta)); guid = g && g[1]; }
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!EXT[ext] && ext !== 'mat') continue;
      entries.set(guid || ('z' + (n++)), { path: f.name, data: await f.async('uint8array'), meta });
    }
    if (!entries.size) { toast('That zip has no models, pictures or sounds Fizz can use.', true); return { added: [], skipped: files.length }; }
    const r = await importUnityEntries(entries);
    log({ kind: 'tip', text: `Opened the zip "${file.name}": ${r.added.length} usable files.`, hint: UNITY_HINT });
    return r;
  } catch (e) { toast('Couldn\'t open ' + file.name + ': ' + (e.message || e), true); return { added: [], skipped: 0 }; }
}
let thumbRenderer = null;
function modelThumb(tpl) {
  if (!tpl) return null;
  try {
    if (!thumbRenderer) { thumbRenderer = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); thumbRenderer.setSize(128, 128, false); thumbRenderer.shadowMap.enabled = false; }
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#ffffff', '#554433', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 2.5); dl.position.set(3, 5, 4); sc.add(dl);
    const m = Fizz.Assets.cloneModel(tpl); sc.add(m);
    const size = tpl.size.length() || 1;
    const cam = new THREE.PerspectiveCamera(35, 1, 0.01, size * 20);
    cam.position.copy(tpl.center).add(new THREE.Vector3(size * 0.9, size * 0.6, size * 1.2));
    cam.lookAt(tpl.center);
    thumbRenderer.render(sc, cam);
    return thumbRenderer.domElement.toDataURL('image/png');
  } catch (e) { return null; }
}

/* =====================================================================
 * Projects: new, open, download, export
 * ===================================================================== */
function validProject(p) { return p && Array.isArray(p.scenes) && p.scenes.length && p.scenes.every(s => Array.isArray(s.objects)); }
/** see how a part works, and make your own version of it (saved in the project, works in exported games) */
function openPartCode(o, c, idx, all) {
  const K14 = Fizz.Kit14, mine = (S.project.customParts || []).find(e => e.type === c.type);
  if (mine) { editPartCode(mine); return; }
  const src = K14.partSource(c.type);
  const pre = h('textarea', { class: 'part-code', readonly: 'readonly', spellcheck: 'false' }); pre.value = src;
  const extra = h('div', {}, h('p', { class: 'muted', text: 'This is the real code behind this part. Change its settings from your scripts with setComponent, or make your own version you can edit.' }), pre);
  modal('</> ' + ((Fizz.Kit.specs[c.type] || {}).label || c.type), '', [{ label: 'Close', value: null }, { label: '📋 Copy', value: 'copy' }, { label: '⭐ Make my own version', value: 'mine', primary: true }], extra).then(v => {
    if (v === 'copy') { try { navigator.clipboard.writeText(src); toast('Copied'); } catch (e) { /* */ } }
    if (v !== 'mine') return;
    let nt = 'My' + c.type, i = 2; while (Fizz.Kit.specs[nt]) nt = 'My' + c.type + (i++);
    const entry = { type: nt, base: c.type, code: K14.customTemplate(c.type, nt) };
    (S.project.customParts = S.project.customParts || []).push(entry);
    const err = K14.defineCustom(entry); if (err) { toast('Could not make it: ' + err, true); return; }
    if (all) { for (const sc of S.project.scenes) for (const x of sc.objects) x.components.forEach((k, i) => { if (k && k.type === c.type) { x.components[i] = Object.assign({}, k, { type: nt }); if (V.nodes.get(x.id)) refreshNode(x); } }); }
    else { const copy = Object.assign({}, c, { type: nt }); o.components[idx] = copy; refreshNode(o); }
    renderInspector(); renderBottom(); commit(); toast('⭐ Made "' + nt + '"' + (all ? ' for every object that used it' : '') + '. It works like the original; open it to change the code.');
    editPartCode(entry);
  });
}
function editPartCode(entry, draft) {
  const ta = h('textarea', { class: 'part-code', spellcheck: 'false' }); ta.value = draft === undefined ? entry.code : draft;
  ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart; ta.setRangeText('  ', a, ta.selectionEnd, 'end'); } e.stopPropagation(); });
  const err = h('div', { class: 'part-err' });
  const extra = h('div', {}, h('p', { class: 'muted', text: 'Your own part, saved in this project. It is JavaScript: K.def(name, {...}). Press Save to try it (Play to see it run).' }), ta, err);
  modal('⭐ ' + entry.type, '', [{ label: 'Close', value: null }, { label: '📜 Original code', value: 'orig' }, { label: '💾 Save', value: 'save', primary: true }], extra).then(v => {
    if (v === 'orig') { const pre = h('textarea', { class: 'part-code', readonly: 'readonly' }); pre.value = Fizz.Kit14.partSource(entry.base); const d = ta.value; modal('📜 ' + entry.base + ' (original)', '', [{ label: 'Back', value: 1, primary: true }], pre).then(() => editPartCode(entry, d)); return; }
    if (v !== 'save') return;
    const old = entry.code; entry.code = ta.value;
    const e2 = Fizz.Kit14.defineCustom(entry);
    if (e2) { entry.code = old; Fizz.Kit14.defineCustom(entry); toast('There is a mistake in the code: ' + e2, true); const d = ta.value; setTimeout(() => editPartCode(entry, d), 50); return; }
    commit(); renderInspector(); toast('💾 Saved ' + entry.type);
  });
}
function loadProject(p) {
  try { if (Fizz.Kit14 && Fizz.Kit14.loadCustomParts) Fizz.Kit14.loadCustomParts(p); } catch (e) { /* */ }
  if (S.playing) stopPlay();
  p.scripts = p.scripts || []; p.assets = p.assets || []; p.prefabs = p.prefabs || [];
  p.cutscenes = p.cutscenes || []; p.dialogues = p.dialogues || []; p.multiplayer = p.multiplayer || {}; p.api = p.api || {};
  if (!p.id) p.id = U.id('p');
  for (const s of p.scenes) { s.settings = Object.assign(Fizz.defaultSceneSettings(), s.settings || {}); for (const o of s.objects) { o.transform = Object.assign({ position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, o.transform || {}); o.components = o.components || []; } }
  S.project = p;
  S.sceneId = p.startScene && p.scenes.find(s => s.id === p.startScene) ? p.startScene : p.scenes[0].id;
  S.sel = null; S.history = []; S.future = []; S.openScripts = []; S.logs = [];
  Code.docs = new Map(); Code.status = new Map();
  Fizz.Assets.reset(); Fizz.Assets.setProject(p);
  lastSnap = snapshot();
  Fizz.Assets.preload(p).then(() => rebuildScene());
  rebuildScene();
  V.pivot.set(0, 1, 0); V.yaw = -0.75; V.pitch = -0.45; V.dist = 24;
  const pl = objs().find(o => U.comp(o, 'PlayerController'));
  if (pl) { V.pivot.fromArray(pl.transform.position); V.dist = 22; }
  camUpdate();
  renderAll(); setTab('scene'); updatePlayButtons();
  Store.setLast(p.id);
  autosave();
  document.title = p.name + ' · Fizz Studio';
}
function openProjectFile(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const p = JSON.parse(r.result);
      if (!validProject(p)) throw new Error('This file isn\'t a Fizz project.');
      loadProject(p); hideHub(); toast('Opened ' + p.name);
    } catch (e) { toast('Couldn\'t open that file: ' + e.message, true); }
  };
  r.readAsText(file);
}
function downloadProject() { autosave(); saveFile(safeName(S.project.name) + '.fizz.json', JSON.stringify(S.project), 'application/json'); }
function playInNewTab() {
  try {
    // the desktop app gives the game its own window (you can close the editor and keep playing)
    if (Fizz.AppExport && Fizz.AppExport.play(S.project, { debug: true })) return;
    const html = Fizz.Export.html(S.project, { debug: true });
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (!w) { toast('This page can\'t open new tabs, so the game was downloaded. Open the file to play full screen.'); saveFile(safeName(S.project.name) + '.html', html, 'text/html'); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast('Could not open the game: ' + e.message, true); }
}
async function fullscreenGame() {
  if (!S.playing) await startPlay();
  setTab('game');
  const vp = $('#viewport');
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await vp.requestFullscreen(); } catch (e) { toast('Full screen is blocked here. Try Tools › Play in a new tab.', true); }
}
function exportGame() {
  try { const html = Fizz.Export.html(S.project); saveFile(safeName(S.project.name) + '.html', html, 'text/html'); log({ kind: 'tip', text: `Exported "${S.project.name}" as one HTML file.`, hint: 'Open it in any browser to play (it needs the internet for Three.js). To share it for free, upload it to GitHub Pages or itch.io. The docs have step-by-step help.' }); }
  catch (e) { toast('Export failed: ' + e.message, true); }
}

/* =====================================================================
 * Menus, shortcuts and wiring
 * ===================================================================== */
/** the Tools menu in tidy groups (tools added by other files land in the right group by their name) */
const TOOL_GROUPS = [
  ['Characters & art', ['Character Maker', 'Monster Maker', 'Weapon maker', 'Boss maker', 'Paint (2D art)', 'Workshop (3D builder)', 'Animation editor', 'Sound Lab']],
  ['Story & screens', ['Cutscene editor', 'Dialogue editor', 'UI screens', 'UI layout']],
  ['Levels', ['City generator', 'Level painter (2D)', 'Level Maker', 'Add terrain', 'Fence & wall tool', 'Level check']],
  ['Code', ['Recipe builder']],
  ['Test', ['Play full screen', 'Play in a new tab', 'Play from the camera spot', 'Test on phone', 'Chaos Monkeys']],
  ['Share & online', ['Publish online', 'Embed on a website', 'Community', 'Co-op editing', 'Account & sign-in']],
  ['Library', ['Asset Library', 'Backpack', 'Free asset finder']],
  ['Help', ['Guided tour']]
];
const TOOL_RENAME = { 'UI editor': ['UI screens (HUD & menus)', 'Screens you show and hide with showUI: HUD, main menu, game over'], 'UI editor…': ['UI layout (drag on screen)', 'Drag text, buttons, bars and pictures onto this scene\'s screen'] };
function toolsMenu(items) {
  const bare = l => String(l || '').replace(/^[^A-Za-z0-9]+/, '').replace(/…$/, '').trim();
  const seen = new Set(), list = [];
  for (const it of items) {
    if (!it || !it.label) continue;
    const r = TOOL_RENAME[it.label]; const x = r ? Object.assign({}, it, { label: r[0], desc: r[1] }) : it;
    const key = bare(x.label).toLowerCase(); if (seen.has(key)) continue; seen.add(key); list.push(x);
  }
  const out = [], used = new Set();
  for (const [head, names] of TOOL_GROUPS) {
    const g = []; for (const n of names) for (const it of list) if (!used.has(it) && bare(it.label).toLowerCase().startsWith(n.toLowerCase())) { g.push(it); used.add(it); }
    if (g.length) out.push({ head }, ...g);
  }
  const rest = list.filter(it => !used.has(it)); if (rest.length) out.push({ head: 'More' }, ...rest);
  return out;
}
const MENUS = {
  file: () => [
    { label: 'New project…', icon: 'plus', action: showHub },
    { label: 'Open project file…', icon: 'folder', action: () => $('#file-open').click() },
    { sep: true },
    { label: 'Save now', icon: 'download', shortcut: 'Ctrl+S', desc: 'Your work also saves by itself in this browser', action: () => { autosave(); toast('Saved'); } },
    { label: 'Download project', icon: 'download', desc: 'Keep a .fizz.json copy you can open anywhere', action: downloadProject },
    { label: 'Export game', icon: 'export', desc: 'One HTML file anyone can play', action: exportGame },
    { label: 'Download as app', icon: 'download', desc: 'Windows .exe, Mac .dmg, Linux .AppImage or Android .apk', action: () => { autosave(); Fizz.AppExport ? Fizz.AppExport.open(S.project, { html: exportGame }) : exportGame(); } },
    ...(window.Fizz.Tools4 ? [{ sep: true }, { label: 'Version history…', icon: 'undo', desc: 'Go back to how your game looked earlier (saved every few minutes)', action: () => Fizz.Tools4.versions() }, { label: 'Save a version now…', icon: 'download', desc: 'Give this moment a name, like "before the boss"', action: () => Fizz.Tools4.saveVersionNamed() }] : []),
    { sep: true },
    { label: 'Import models, pictures, sounds…', icon: 'upload', desc: 'Also .unitypackage files and .zip Unity folders', action: () => $('#file-import').click() },
    { label: 'Import a Godot 4 project…', icon: 'upload', desc: 'Pick the project folder (or drop its .zip). Makes a new Fizz project from it', action: () => $('#godot-import').click() },
    { label: 'New scene', icon: 'scene', action: newScene }
  ],
  edit: () => [
    ...(window.Fizz.Tools5 ? [
      { label: 'Command palette…', icon: 'search', shortcut: 'Ctrl+K', desc: 'Type anything you want to do', action: () => Fizz.Tools5.palette() },
      { label: 'Find & replace in all scripts…', icon: 'search', shortcut: 'Ctrl+Shift+F', action: () => Fizz.Tools5.findAll() },
      { label: 'Bookmarks…', icon: 'star', desc: 'Save and jump to camera spots', action: () => Fizz.Tools5.bookmarks() },
      { label: 'Add sticky note here', icon: 'plus', desc: 'A note in the scene that players never see', action: () => Fizz.Tools5.addNote() },
      { label: 'TODO list…', icon: 'check', action: () => Fizz.Tools5.todos() },
      { label: 'Project stats…', icon: 'info', action: () => Fizz.Tools5.stats() },
      ...(window.Fizz.Tools7 ? [{ label: 'Data tables…', icon: 'grid', desc: 'Spreadsheets your code can read', action: () => Fizz.Tools7.tables() }, { label: 'Plugins…', icon: 'sparkle', desc: 'Add new parts, commands and tools', action: () => Fizz.Tools7.plugins() }] : []),
      ...(window.Fizz.Kit && Fizz.Kit.liveSettings ? [{ label: '📺 Livestream mode (chat everywhere)', desc: 'Just for fun: pretend chat floats over all of Fizz. Click again to end the stream.', action: () => { const K = Fizz.Kit, c = K.liveSettings(); c.on = !c.on; if (c.on) c.everywhere = true; K.saveLiveSettings(c); toast(c.on ? '📺 You\'re "live"! (just pretend, nobody can see you)' : '📺 Stream ended'); } }] : []),
      { sep: true }] : []),
    { label: 'Undo', icon: 'undo', shortcut: 'Ctrl+Z', action: undo, disabled: !S.history.length },
    { label: 'Redo', icon: 'redo', shortcut: 'Ctrl+Y', action: redo, disabled: !S.future.length },
    { sep: true },
    { label: 'Duplicate', icon: 'copy', shortcut: 'Ctrl+D', action: duplicateSelected, disabled: !S.sel },
    { label: 'Copy', icon: 'copy', shortcut: 'Ctrl+C', action: copySel, disabled: !S.sel },
    { label: 'Paste', icon: 'copy', shortcut: 'Ctrl+V', action: pasteSel, disabled: !S.clipboard },
    { label: 'Delete', icon: 'trash', shortcut: 'Del', action: deleteSelected, disabled: !S.sel },
    { sep: true },
    { label: 'Focus on selection', icon: 'search', shortcut: 'F', action: focusSelected, disabled: !S.sel },
    { label: 'Scene settings', icon: 'gear', action: () => select(null) }
  ],
  add: () => addMenuItems(null),
  tools: () => toolsMenu([
    { label: 'Cutscene editor', icon: 'camera', desc: 'Camera moves, dialogue, sounds, black bars', action: () => { const l = S.project.cutscenes || []; if (l.length) openStory('cutscene', l[0].id); else { const it = newStory('cutscene'); openStory('cutscene', it.id); } } },
    { label: 'Dialogue editor', icon: 'text', desc: 'Conversations with choices', action: () => { const l = S.project.dialogues || []; if (l.length) openStory('dialogue', l[0].id); else { const it = newStory('dialogue'); openStory('dialogue', it.id); } } },
    { label: 'Paint (2D art)', icon: 'image', desc: 'Draw sprites and textures, remove backgrounds', action: () => Fizz.Tools && Fizz.Tools.paint() },
    { label: 'Workshop (3D builder)', icon: 'cube', desc: 'Build buildings and props from simple shapes', action: () => Fizz.Tools && Fizz.Tools.workshop() },
    { label: 'Sound Lab', icon: 'sound', desc: 'Record voice lines, trim and add effects', action: () => Fizz.Tools && Fizz.Tools.soundlab() },
    ...(Fizz.ToolMenu || []).map(f => typeof f === 'function' ? f() : f),
    { label: 'Asset Library…', icon: 'sparkle', action: () => openLibrary(null) },
    { label: 'Backpack', icon: 'folder', desc: 'Your things for every project', action: () => { S.btab = 'backpack'; renderBottom(); } },
    { label: 'Play full screen', icon: 'play', action: fullscreenGame },
    { label: 'Play in a new tab', icon: 'export', desc: 'Your game on its own page', action: playInNewTab }
  ]),
  help: () => [
    { label: 'Open the docs', icon: 'book', action: () => window.open('docs/index.html', '_blank') },
    { label: 'Fizz cheat sheet', icon: 'script', desc: 'Every command, with examples', action: () => window.open('docs/reference.html', '_blank') },
    { label: 'Make the school game (tutorial)', icon: 'sparkle', action: () => window.open('docs/school-game.html', '_blank') },
    { label: 'Using Three.js', icon: 'cube', action: () => window.open('docs/threejs.html', '_blank') },
    { label: 'Gameplay kit (no-code components)', icon: 'sparkle', action: () => window.open('docs/gameplay-kit.html', '_blank') },
    { label: 'Studio tools', icon: 'image', action: () => window.open('docs/tools.html', '_blank') },
    { label: 'Multiplayer and web APIs', icon: 'globe', action: () => window.open('docs/multiplayer.html', '_blank') },
    { sep: true },
    { label: 'Keyboard shortcuts', icon: 'info', action: showShortcuts }
  ]
};
function showShortcuts() {
  const rows = [['W / E / R', 'Move, rotate, scale tool'], ['Q', 'View tool'], ['F', 'Focus on the selected object'], ['Right-drag + WASD', 'Fly around the scene (Q/E down/up, Shift faster)'], ['Left-drag on empty space', 'Orbit around'], ['Middle-drag', 'Pan'], ['Ctrl while dragging arrows', 'Snap to the grid'], ['Ctrl+D', 'Duplicate'], ['Delete', 'Delete'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+P', 'Play / stop'], ['Ctrl+Space (in code)', 'Show suggestions'], ['Ctrl+/ (in code)', 'Comment out a line']];
  const tbl = h('div', { style: { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', marginBottom: '6px' } }, rows.flatMap(([k, d]) => [h('code', { class: 'mono', style: { color: 'var(--lemon)', fontSize: '12px' }, text: k }), h('span', { style: { color: 'var(--dim)' }, text: d })]));
  modal('Keyboard shortcuts', '', [{ label: 'Got it', value: true, primary: true }], tbl);
}
function wire() {
  $$('.menubtn').forEach(b => b.addEventListener('click', () => { if (b.classList.contains('open')) { closeMenu(); return; } showMenu(b, MENUS[b.dataset.menu]()); }));
  $('#hier-add').addEventListener('click', e => showMenu(e.currentTarget, addMenuItems(null), { search: 'What do you want to add?' }));
  $('#hier-search').addEventListener('input', renderTree);
  $$('#tools .tbtn').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
  $('#space-btn').addEventListener('click', () => { S.space = S.space === 'world' ? 'local' : 'world'; const b = $('#space-btn'); b.innerHTML = ''; b.append(icon(S.space === 'world' ? 'globe' : 'local'), h('span', { text: S.space === 'world' ? 'World' : 'Local' })); });
  $('#snap-btn').addEventListener('click', () => { S.snap = !S.snap; $('#snap-btn').classList.toggle('on', S.snap); toast(S.snap ? 'Snapping on: moves in steps of 0.5' : 'Snapping off'); });
  $('#grid-btn').addEventListener('click', () => { S.showGrid = !S.showGrid; $('#grid-btn').classList.toggle('on', S.showGrid); if (V.grid) V.grid.visible = S.showGrid; });
  $('#icons-btn').addEventListener('click', () => { S.showIcons = !S.showIcons; $('#icons-btn').classList.toggle('on', S.showIcons); V.icons.forEach(i => { i.visible = S.showIcons; }); });
  $('#play-btn').addEventListener('click', () => S.playing ? stopPlay() : startPlay());
  const vpt = $('.vp-tools .tb-group');
  if (vpt) vpt.append(h('button', { class: 'tbtn', title: 'Play full screen', onclick: fullscreenGame }, icon('expand')), h('button', { class: 'tbtn', title: 'Play in a new tab', onclick: playInNewTab }, icon('export')));
  $('#pause-btn').addEventListener('click', () => { S.paused = !S.paused; if (S.rt) S.rt.paused = S.paused; if (!S.paused && document.pointerLockElement) {} updatePlayButtons(); });
  $('#step-btn').addEventListener('click', () => { if (!S.rt) return; S.paused = true; S.rt.paused = true; S.rt.stepOnce = true; S.rt.update(1 / 60); updatePlayButtons(); });
  $('#scene-pick').addEventListener('change', e => switchScene(e.target.value));
  $$('#bottom-tabs .tab').forEach(t => t.addEventListener('click', () => { S.btab = t.dataset.btab; renderBottom(); }));
  $('#file-open').addEventListener('change', e => { const f = e.target.files[0]; if (f) openProjectFile(f); e.target.value = ''; });
  { const gi = $('#godot-import'); if (gi) gi.addEventListener('change', e => { const fs = Array.from(e.target.files); e.target.value = ''; if (fs.length) { const zip = fs.find(f => /\.zip$/i.test(f.name)); importGodot(zip && fs.length === 1 ? zip : fs); } }); }
  $('#file-import').addEventListener('change', e => { const fs = Array.from(e.target.files); e.target.value = ''; if (fs.length) importFiles(fs); });
  let dragDepth = 0, dropEl = null;
  window.addEventListener('dragenter', e => { if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return; dragDepth++; if (!dropEl) { dropEl = h('div', { class: 'drop-overlay', text: 'Drop to import into your project (Godot folders and .zips work too)' }); document.body.appendChild(dropEl); } });
  window.addEventListener('dragleave', () => { if (--dragDepth <= 0 && dropEl) { dropEl.remove(); dropEl = null; dragDepth = 0; } });
  window.addEventListener('dragover', e => { if (Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', e => {
    if (dropEl) { dropEl.remove(); dropEl = null; } dragDepth = 0;
    if (!e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    // a Godot folder or Godot files: read folders too
    const entries = Array.from(e.dataTransfer.items || []).map(it => it.webkitGetAsEntry && it.webkitGetAsEntry()).filter(Boolean);
    const flat = Array.from(e.dataTransfer.files);
    if (Fizz.Godot && (entries.some(en => en.isDirectory) || Fizz.Godot.looksGodot(flat.map(f => f.name)))) { dropGodot(entries, flat); return; }
    importFiles(flat);
  });
  window.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', () => { if (S.dirty) autosave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.dirty) autosave(); });
  setupSplitters();
  wireTreeDrop();
}
function setTool(t) {
  S.tool = t;
  $$('#tools .tbtn').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  attachGizmo();
}
function onKey(e) {
  if (isTypingTarget(e.target)) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); S.playing ? stopPlay() : startPlay(); } return; }
  if (!$('#hub').hidden) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'p') { e.preventDefault(); S.playing ? stopPlay() : startPlay(); return; }
  if (mod && k === 's') { e.preventDefault(); autosave(); toast('Saved'); return; }
  if (S.playing && S.tab === 'game') { if (k === 'escape' && !document.pointerLockElement) {} return; }
  if (V.flyHeld && V.flyHeld()) return;
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'd') { e.preventDefault(); duplicateSelected(); return; }
  if (mod && k === 'c') { copySel(); return; }
  if (mod && k === 'v') { pasteSel(); return; }
  if (mod) return;
  if (k === 'delete' || k === 'backspace') { if (S.sel) { e.preventDefault(); deleteSelected(); } return; }
  if (k === 'f') { focusSelected(); return; }
  if (k === 'escape') { select(null); return; }
  if (k === 'f2' && S.sel) { const row = $(`.row[data-id="${S.sel}"]`); if (row) startRename(row, byId(S.sel)); return; }
  if (S.tab !== 'scene') return;
  if (k === 'q') setTool('view'); else if (k === 'w') setTool('translate'); else if (k === 'e') setTool('rotate'); else if (k === 'r') setTool('scale');
}
function setupSplitters() {
  const ws = $('#ws');
  const sizes = Object.assign({ left: 250, right: 320, bottom: 230 }, Store.pref('panes') || {});
  const apply = () => { ws.style.setProperty('--left', sizes.left + 'px'); ws.style.setProperty('--right', sizes.right + 'px'); ws.style.setProperty('--bottom', sizes.bottom + 'px'); };
  apply();
  const mk = (cls, where, onMove) => {
    const s = h('div', { class: 'split ' + cls });
    where.appendChild(s);
    s.addEventListener('pointerdown', e => {
      e.preventDefault(); s.setPointerCapture(e.pointerId);
      const mv = ev => { onMove(ev); apply(); };
      const up = () => { s.removeEventListener('pointermove', mv); s.removeEventListener('pointerup', up); Store.pref('panes', sizes); };
      s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up);
    });
    return s;
  };
  const l = mk('v', $('.p-hier'), e => { sizes.left = U.clamp(e.clientX - 6, 170, 480); }); l.style.right = '-7px';
  const r = mk('v', $('.p-insp'), e => { sizes.right = U.clamp(innerWidth - e.clientX - 6, 240, 560); }); r.style.left = '-7px';
  const b = mk('h', $('.p-bottom'), e => { sizes.bottom = U.clamp(innerHeight - e.clientY - 6, 120, innerHeight * 0.6); }); b.style.top = '-7px';
}
function renderAll() {
  const pick = $('#scene-pick');
  pick.innerHTML = '';
  for (const sc of S.project.scenes) pick.appendChild(h('option', { value: sc.id, text: sc.name, selected: sc.id === S.sceneId ? true : null }));
  renderTree(); renderInspector(); renderBottom(); renderTabs(); renderUIPreview();
}

/* =====================================================================
 * The hub (start screen)
 * ===================================================================== */
async function showHub() {
  if (S.playing) stopPlay();
  if (window.FizzDesktop && window.FizzDesktop.showHub) return window.FizzDesktop.showHub();
  const hub = $('#hub');
  hub.hidden = false; hub.innerHTML = '';
  const recents = await Store.list();
  const close = S.project ? h('button', { class: 'btn', onclick: hideHub }, icon('close'), 'Back to ' + S.project.name) : null;
  const tpls = h('div', { class: 'tpl-grid' });
  const shots = new Map();
  Fizz.Templates.list.forEach((t, i) => {
    const shot = h('div', { class: 'shot' }, h('span', { class: 'pill', text: t.tag }), h('span', { class: 'loading', text: '' }));
    shots.set(t.id, shot);
    const b = h('button', { class: 'tpl' + (t.id === (Fizz.Templates.featured || 'school') ? ' featured' : '') }, shot, h('div', { class: 'meta' }, h('b', { text: t.name }), h('span', { text: t.blurb })));
    b.addEventListener('click', () => { loadProject(t.build()); hideHub(); toast(t.id === 'empty' ? 'Fresh project ready. Press Play any time!' : `Opened ${t.name}. Press Play to try it, then change anything!`); });
    tpls.appendChild(b);
  });
  const ordered = Array.from(tpls.children);
  const school = ordered.find(b => b.classList.contains('featured'));
  if (school) tpls.prepend(school);
  const side = h('div', null,
    recents.length ? h('div', { class: 'side-card' }, h('h2', null, icon('folder'), 'Your projects'), h('div', { class: 'recent' }, recents.slice(0, 8).map(r => {
      const del = h('button', { class: 'round-btn del', title: 'Delete from this browser' }, icon('trash'));
      del.addEventListener('click', async e => { e.stopPropagation(); if (await confirmBox('Delete "' + r.name + '"?', 'It will be removed from this browser. Download it first if you want to keep it.', 'Delete')) { await Store.del(r.id); showHub(); } });
      const it = h('div', { class: 'recent-item', role: 'button', tabindex: '0' }, icon('scene'), h('div', { class: 't' }, h('b', { text: r.name }), h('small', { text: ago(r.updated) + ' · ' + U.fmtBytes(r.size) })), del);
      it.addEventListener('click', async () => { const p = await Store.get(r.id); if (p && validProject(p)) { loadProject(p); hideHub(); } else toast('Couldn\'t open that project.', true); });
      return it;
    }))) : null,
    h('div', { class: 'side-card' }, h('h2', null, icon('script'), 'Fizz code looks like this'),
      h('div', { class: 'code-peek', html: '<span class="c"># Collect a coin</span>\n<span class="k">when</span> <span class="k">touch</span> <span class="s">"Player"</span>\n    <span class="b">playSound</span> <span class="s">"coin"</span>\n    <span class="b">burst</span> <span class="s">"sparkle"</span>\n    <span class="b">destroy</span>\n<span class="k">end</span>\n\n<span class="k">when</span> <span class="k">start</span>\n    <span class="b">chase</span> Player, <span class="n">3</span>\n<span class="k">end</span>' }),
      h('p', { style: { color: 'var(--dim)', margin: '10px 0 0', fontWeight: 600 }, text: 'Plain words, no semicolons. Every block starts with a line like when start and ends with end.' })),
    h('div', { class: 'side-card' }, h('h2', null, icon('book'), 'Learn'), h('ul', null,
      h('li', null, h('a', { href: 'docs/index.html', target: '_blank', rel: 'noopener', text: 'Start here: your first game' })),
      h('li', null, h('a', { href: 'docs/language.html', target: '_blank', rel: 'noopener', text: 'The Fizz language' })),
      h('li', null, h('a', { href: 'docs/reference.html', target: '_blank', rel: 'noopener', text: 'Every command' })),
      h('li', null, h('a', { href: 'docs/school-game.html', target: '_blank', rel: 'noopener', text: 'Build the school game step by step' })),
      h('li', null, h('a', { href: 'docs/gameplay-kit.html', target: '_blank', rel: 'noopener', text: 'Gameplay kit: no-code components' })),
      h('li', null, h('a', { href: 'docs/tools.html', target: '_blank', rel: 'noopener', text: 'Cutscenes, dialogue, Paint, Workshop, Sound Lab' })),
      h('li', null, h('a', { href: 'docs/multiplayer.html', target: '_blank', rel: 'noopener', text: 'Multiplayer, web APIs and AI' })),
      h('li', null, h('a', { href: 'docs/threejs.html', target: '_blank', rel: 'noopener', text: 'How to use Three.js' })),
      h('li', null, h('a', { href: 'docs/assets.html', target: '_blank', rel: 'noopener', text: 'Models, Unity packages and publishing' })))));
  hub.appendChild(h('div', { class: 'hub-in' },
    h('div', { class: 'hub-top' }, (() => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'brand-mark'); const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#logo'); s.appendChild(u); return s; })(),
      h('div', null, h('h1', { html: 'Fizz <span>Studio</span>' }), h('div', { class: 'tag', text: 'Make 3D games in your browser. No installs, free forever.' })),
      h('div', { class: 'acts' }, close, h('button', { class: 'btn', onclick: () => $('#file-open').click() }, icon('folder'), 'Open a project file'), h('a', { class: 'btn', href: 'docs/index.html', target: '_blank', rel: 'noopener', style: { textDecoration: 'none' } }, icon('book'), 'Docs'))),
    h('div', { class: 'hub-grid' }, h('div', null, h('h2', null, icon('sparkle'), 'Start a new game'), tpls), side)));
  setTimeout(() => renderTemplateShots(shots), 60);
}
function hideHub() { $('#hub').hidden = true; resizeView(); }
function ago(t) { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' days ago'; }
const shotCache = new Map();
async function renderTemplateShots(shots) {
  for (const t of Fizz.Templates.list) {
    const el = shots.get(t.id);
    if (!el || !el.isConnected) return;
    // only while the Home screen is showing: making pictures of big templates must never slow down your game
    while ($('#hub').hidden || document.hidden) { await new Promise(r => setTimeout(r, 700)); if (!el.isConnected) return; }
    if (!shotCache.has(t.id)) { try { shotCache.set(t.id, snapTemplate(t.build())); } catch (e) { console.warn(e); shotCache.set(t.id, null); } await new Promise(r => setTimeout(r, 30)); }
    const url = shotCache.get(t.id);
    if (url) { el.style.backgroundImage = `url(${url})`; const ld = el.querySelector('.loading'); if (ld) ld.remove(); }
  }
}
function snapTemplate(p) {
  const r = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }));
  r.setSize(640, 300, false);
  const sc = new THREE.Scene();
  const st = Object.assign(Fizz.defaultSceneSettings(), p.scenes[0].settings || {});
  const sky = Fizz.Sky.create(); sc.add(sky);
  const hemi = new THREE.HemisphereLight('#fff', '#444', 1); sc.add(hemi);
  Fizz.Sky.apply(sky, sc, st, hemi);
  const nodes = new Map();
  for (const o of p.scenes[0].objects) { if (o.active === false || isUIObj(o)) { nodes.set(o.id, new THREE.Group()); continue; } nodes.set(o.id, Fizz.Build.createNode(o, {})); }
  for (const o of p.scenes[0].objects) (o.parent && nodes.get(o.parent) || sc).add(nodes.get(o.id));
  const cam = new THREE.PerspectiveCamera(48, 640 / 300, 0.1, 1500);
  const box = new THREE.Box3();
  for (const o of p.scenes[0].objects) { const n = nodes.get(o.id); const mr = U.comp(o, 'MeshRenderer'); if (n && mr && !(mr.shape === 'plane' || /lava|ground/i.test(o.name))) box.expandByObject(n); }
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const d = Math.max(size.x, size.z, 12);
  if (st.twoD) { cam.position.set(c.x, c.y, c.z + Math.max(size.x, size.y) * 1.1); cam.lookAt(c); }
  else { cam.position.set(c.x - d * 0.55, c.y + d * 0.42, c.z - d * 0.62); cam.lookAt(c.x, c.y - size.y * 0.1, c.z); }
  if (p.shot) { cam.position.fromArray(p.shot.pos); cam.lookAt(new THREE.Vector3().fromArray(p.shot.look)); }
  const towns = []; if (Fizz.Kit19) for (const o of p.scenes[0].objects) { const cg = U.comp(o, 'CityGen'); if (!cg || o.active === false) continue; try { const q = Fizz.Kit19.make(cg, { night: Fizz.Kit19.isNight(st) }), half = (+cg.size || 220) / 2; q.group.position.fromArray(o.transform.position); sc.add(q.group); towns.push(q); if (!p.shot) { cam.position.set(half * 0.72, half * 0.62, half * 0.98); cam.lookAt(0, half * 0.05, 0); } } catch (e) { console.warn(e); } }
  sc.updateMatrixWorld(true);
  Fizz.Build.frameUpdate(sc, cam, c);
  Fizz.Sky.follow(sky, cam, sc);
  r.render(sc, cam);
  const url = r.domElement.toDataURL('image/jpeg', 0.86);
  for (const q of towns) Fizz.Kit19.dispose(q);
  r.dispose(); r.forceContextLoss();
  return url;
}

/* =====================================================================
 * Boot
 * ===================================================================== */
function boot() {
  const libTimer = setTimeout(() => { if (!Fizz.libs) $('#loading-text').textContent = 'Still loading Three.js from the internet… If this stays here, check your connection and reload.'; }, 9000);
  Fizz.whenLibsReady(async () => {
    clearTimeout(libTimer);
    $('#loading').remove();
    $('#app').hidden = false;
    await Store.open();
    initView();
    Code.init();
    wire();
    if (window.FizzDesktop && await window.FizzDesktop.boot()) { resizeView(); return; }
    const lastId = Store.getLast();
    const last = lastId ? await Store.get(lastId) : null;
    if (last && validProject(last)) { loadProject(last); await showHub(); }
    else { loadProject(Fizz.Templates.build('school')); await showHub(); }
    resizeView();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
window.FizzStudio = { S, V, undo, redo, groundPoint, autosave, select, breakApart, cutBoxStart, cutBoxApply, undoCuts, startPlay, stopPlay, loadProject, addObject, importFiles, openScript, showHub, hideHub, exportGame, openLibrary, insertList, playInNewTab,
  ed: { openScript, switchScene, card, numInput, h, icon, toast, modal, askText, confirmBox, showMenu, commit, renderAll, renderInspector, renderBottom, renderTree, objs, byId, scene, insertList, select, uniqueName, addAsset, saveFile, refreshNode, startPlay, stopPlay, spawnPoint, log, markDirty, rebuildScene, bytesToDataURL, pickFile, importPicture, safeName, newStory, cloneSubtree, Store, snapTemplate, setSaveChip, get THREE() { return THREE; }, get project() { return S.project; }, Code, setTab, get MENUS() { return MENUS; }, camUpdate, focusSelected, multiIds, multiClick, addMenuItems, addComponentItems, scriptById, newScene, deleteSelected, duplicateSelected } };
})();
