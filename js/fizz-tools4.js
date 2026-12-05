/*!
 * Fizz Studio — editor tools, part 4
 * Play from here, version history (auto-save versions), auto fence,
 * weapon maker, boss maker, testing helpers.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T4 = Fizz.Tools4 = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function css() {
  if (document.getElementById('fz-t4css')) return;
  const st = document.createElement('style'); st.id = 'fz-t4css';
  st.textContent = `.t4-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin:8px 0}
.t4-card{background:#ffffff0a;border:2px solid #ffffff14;border-radius:12px;padding:8px;text-align:center;cursor:pointer;font:800 13px Nunito,sans-serif;color:inherit}.t4-card .i{font-size:26px;display:block}.t4-card.on{border-color:#ff4f5a;background:#ff4f5a22}
.t4-row{display:grid;grid-template-columns:130px 1fr 52px;gap:8px;align-items:center;margin:6px 0;font:700 13px Nunito,sans-serif}.t4-row input[type=range]{width:100%}.t4-row b{font:700 12px "JetBrains Mono",monospace;text-align:right}
.t4-sec{font:800 12px Nunito,sans-serif;opacity:.65;margin:12px 0 4px;text-transform:uppercase;letter-spacing:.07em}
.t4-ver{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:#ffffff08;margin:5px 0;font:700 13.5px Nunito,sans-serif}.t4-ver small{display:block;opacity:.6;font-weight:600}
.t4-ph{border:1px solid #ffffff18;border-radius:12px;padding:8px 10px;margin:6px 0}.t4-ph .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.t4-ph .chips label{background:#ffffff0d;border-radius:99px;padding:3px 9px;font:700 12px Nunito,sans-serif;cursor:pointer}.t4-ph .chips input{margin-right:4px}
.t4-draw{position:absolute;inset:0;z-index:30;cursor:crosshair}.t4-drawbar{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:31;display:flex;gap:6px;align-items:center;background:#1c1320ee;padding:7px 10px;border-radius:99px;font:800 13px Nunito,sans-serif;color:#fff;box-shadow:0 8px 24px #0008}`;
  document.head.appendChild(st);
}
const slider = (h, label, min, max, step, val, on) => { const r = h('input', { type: 'range', min, max, step, value: val }); const b = h('b', { text: String(val) }); r.addEventListener('input', () => { b.textContent = r.value; on(+r.value); }); return h('div', { class: 't4-row' }, h('span', { text: label }), r, b); };

/* ===================================================== Play from here */
T4.playFrom = function (pos) {
  const fs = FS(); if (!fs || fs.S.playing) return;
  fs.startPlay({ startAt: { x: pos[0], y: pos[1], z: pos[2] } });
};
T4.playFromObject = function (o) {
  const ed = ED(); const THREE = Fizz.libs.THREE; const node = FS().V && FS().V.nodes ? FS().V.nodes.get(o.id) : null;
  let top = o.transform.position[1] + (o.transform.scale[1] || 1) / 2;
  if (node) { const b = new THREE.Box3().setFromObject(node); if (!b.isEmpty()) top = b.max.y; }
  const p = o.transform.position; void ed; T4.playFrom([p[0], top + 0.2, p[2]]);
};
T4.playFromCamera = function () { const V = FS().V; const p = V.pivot; T4.playFrom([p.x, p.y + 0.5, p.z]); };

/* ===================================================== Version history */
const VDB = { db: null };
function vdb() {
  if (VDB.db) return Promise.resolve(VDB.db);
  return new Promise(res => { try { const rq = indexedDB.open('fizz-versions', 1); rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('v')) { const s = d.createObjectStore('v', { keyPath: 'key' }); s.createIndex('pid', 'pid'); } if (!d.objectStoreNames.contains('a')) d.createObjectStore('a', { keyPath: 'key' }); }; rq.onsuccess = () => { VDB.db = rq.result; res(VDB.db); }; rq.onerror = () => res(null); } catch (e) { res(null); } });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
function strip(p) {
  // pictures, models and sounds are stored once, not in every version
  const copy = JSON.parse(JSON.stringify(p)); const blobs = [];
  for (const a of copy.assets || []) if (a.data && a.data.length > 2000) { const key = p.id + ':' + a.id + ':' + a.data.length; blobs.push({ key, data: a.data }); a.data = null; a.blobKey = key; }
  return { copy, blobs };
}
T4.saveVersion = async function (name, auto) {
  const fs = FS(); if (!fs) return false; const p = fs.S.project; const db = await vdb(); if (!db) return false;
  const { copy, blobs } = strip(p); const json = JSON.stringify(copy);
  const last = T4._lastJson; if (auto && last === json) return false; T4._lastJson = json;
  const tx = db.transaction(['v', 'a'], 'readwrite'); const A = tx.objectStore('a');
  for (const b of blobs) { const has = await req(A.get(b.key)).catch(() => null); if (!has) A.put(b); }
  const objs = (p.scenes || []).reduce((n, s) => n + (s.objects || []).length, 0);
  tx.objectStore('v').put({ key: p.id + ':' + Date.now(), pid: p.id, at: Date.now(), name: name || '', auto: !!auto, json, info: `${(p.scenes || []).length} scene${(p.scenes || []).length === 1 ? '' : 's'} · ${objs} objects · ${(p.scripts || []).length} scripts` });
  await new Promise(r => { tx.oncomplete = r; tx.onerror = r; });
  // keep the newest 40 automatic versions per project (named ones are kept forever)
  const all = await T4.listVersions(p.id); const autos = all.filter(v => v.auto); if (autos.length > 40) { const t2 = db.transaction('v', 'readwrite'); for (const v of autos.slice(40)) t2.objectStore('v').delete(v.key); }
  return true;
};
T4.listVersions = async function (pid) {
  const db = await vdb(); if (!db) return []; const list = await req(db.transaction('v').objectStore('v').index('pid').getAll(pid)).catch(() => []);
  return list.sort((a, b) => b.at - a.at);
};
T4.restoreVersion = async function (v) {
  const fs = FS(), ed = ED(); const db = await vdb(); const p = JSON.parse(v.json);
  for (const a of p.assets || []) if (a.blobKey && !a.data) { const cur = (fs.S.project.assets || []).find(x => x.id === a.id && x.data && x.data.length > 0 && p.id + ':' + x.id + ':' + x.data.length === a.blobKey); if (cur) a.data = cur.data; else { const b = await req(db.transaction('a').objectStore('a').get(a.blobKey)).catch(() => null); a.data = b ? b.data : null; } delete a.blobKey; }
  await T4.saveVersion('Before going back in time', false);
  fs.loadProject(p); fs.hideHub && fs.hideHub(); fs.autosave && fs.autosave(); ed.toast('Went back to the version from ' + new Date(v.at).toLocaleString() + '. Your work from before was saved as a version too.');
};
T4.saveVersionNamed = async function () {
  const ed = ED(); const name = await ed.askText('Save a version', 'Give it a name so you can find it later.', 'Before the boss fight');
  if (name === null) return; const ok = await T4.saveVersion(name || 'Saved by hand', false); ed.toast(ok ? '✔ Version saved. Find it in File › Version history.' : 'Could not save a version in this browser.');
};
T4.versions = async function () {
  const fs = FS(), ed = ED(); css(); const h = ed.h; const list = await T4.listVersions(fs.S.project.id);
  const box = h('div', { style: { maxHeight: '440px', overflow: 'auto' } });
  if (!list.length) box.append(h('div', { class: 'card-desc', text: 'No versions yet. Fizz saves one every few minutes while you work, and you can save one by hand with File › Save a version now.' }));
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' minutes ago' : s < 86400 ? Math.round(s / 3600) + ' hours ago' : new Date(t).toLocaleDateString(); };
  for (const v of list) {
    const row = h('div', { class: 't4-ver' }, h('div', {}, h('span', { text: (v.name ? '⭐ ' + v.name : '🕒 Auto-save') + ' · ' + ago(v.at) }), h('small', { text: new Date(v.at).toLocaleString() + ' · ' + v.info })),
      h('button', { class: 'btn small', onclick: async () => { const ok = await ed.confirmBox('Go back to this version?', 'Your game will look like it did ' + ago(v.at) + '. Your current work is saved as a version first, so nothing is lost.', 'Go back'); if (ok) { document.querySelectorAll('.modal-back').forEach(m => m.remove()); T4.restoreVersion(v); } } }, 'Go back'),
      h('button', { class: 'btn small ghost', title: 'Delete this version', onclick: async () => { const db = await vdb(); db.transaction('v', 'readwrite').objectStore('v').delete(v.key); row.remove(); } }, '🗑'));
    box.append(row);
  }
  ed.modal('🕒 Version history', 'Fizz saves a version every 5 minutes while you work (the newest 40 are kept), plus any you save by hand.', [{ label: 'Save a version now…', value: 'save' }, { label: 'Close', value: 'ok', primary: true }], box).then(v => { if (v === 'save') T4.saveVersionNamed(); });
};
// every 5 minutes while the game is being edited
setInterval(() => { const fs = FS(); if (!fs || !fs.S.project || fs.S.playing || document.hidden) return; T4.saveVersion('', true).catch(() => {}); }, 5 * 60 * 1000);

/* ===================================================== Auto fence */
const FENCES = {
  wood: { label: 'Wooden fence', icon: '🪵', post: [0.18, 1.2, 0.18], rails: [0.35, 0.85], railH: 0.1, railD: 0.06, gap: 2, color: '#8b5a2b', post2: '#6b4220' },
  picket: { label: 'White picket', icon: '🏡', post: [0.12, 1.0, 0.06], rails: [0.3, 0.7], railH: 0.08, railD: 0.05, gap: 0.3, color: '#f4f1ea', post2: '#f4f1ea', pickets: true },
  stone: { label: 'Stone wall', icon: '🧱', wall: [1.4, 0.7], color: '#8a8580', pattern: 'stone' },
  brick: { label: 'Brick wall', icon: '🧱', wall: [2.6, 0.35], color: '#a5543a', pattern: 'bricks' },
  metal: { label: 'Metal railing', icon: '🛤', post: [0.08, 1.05, 0.08], rails: [0.5, 1.0], railH: 0.05, railD: 0.05, gap: 2.5, color: '#9aa3ad', post2: '#7a838d', style: 'metal' },
  hedge: { label: 'Hedge', icon: '🌳', wall: [1.3, 0.9], color: '#3f7d3a', pattern: 'grass' },
  invisible: { label: 'Invisible wall', icon: '👻', wall: [4, 0.3], color: '#ffffff', invisible: true }
};
T4.FENCES = FENCES;
T4.buildFence = function (points, kind, opts) {
  const ed = ED(); const F = FENCES[kind] || FENCES.wood; opts = opts || {}; const objs = [];
  const group = Fizz.newObject(ed.uniqueName(F.label), [], { position: [0, 0, 0] }); objs.push(group);
  const r = n => Math.round(n * 1000) / 1000;
  const add = (name, pos, scale, rotY, color, extra) => { const o = Fizz.newObject(name, [{ type: 'MeshRenderer', shape: 'cube', color, style: F.style || 'standard', pattern: (extra && extra.pattern) || F.pattern || 'none' }, { type: 'Collider', shape: 'box' }], { position: pos.map(r), rotation: [0, r(rotY), 0], scale: scale.map(r) }); o.parent = group.id; if (F.invisible) o.components[0].opacity = 0; objs.push(o); return o; };
  const closed = opts.closed && points.length > 2; const pts = closed ? points.concat([points[0]]) : points;
  let n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]; const dx = b[0] - a[0], dz = b[2] - a[2]; const len = Math.hypot(dx, dz); if (len < 0.05) continue;
    const yaw = Math.atan2(dx, dz) * 180 / Math.PI; const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    if (F.wall) { const [h, d] = F.wall; add('Wall ' + (++n), [mid[0], mid[1] + h / 2, mid[2]], [d, h, len + d * 0.5], yaw, F.color); continue; }
    const steps = Math.max(1, Math.round(len / (F.pickets ? 2 : F.gap)));
    for (let k = 0; k <= steps; k++) { if (k === 0 && i > 0) continue; const t = k / steps; const x = a[0] + dx * t, z = a[2] + dz * t, y = a[1] + (b[1] - a[1]) * t; add('Post ' + (++n), [x, y + F.post[1] / 2, z], F.post, yaw, F.post2); }
    for (const ry of F.rails) add('Rail ' + (++n), [mid[0], mid[1] + ry, mid[2]], [F.railD, F.railH, len], yaw, F.color);
    if (F.pickets) { const cnt = Math.floor(len / F.gap); for (let k = 1; k < cnt; k++) { const t = k / cnt; add('Picket ' + (++n), [a[0] + dx * t, a[1] + 0.45, a[2] + dz * t], [0.09, 0.9, 0.04], yaw, F.color); } }
  }
  return objs;
};
T4.fenceTool = function () {
  const fs = FS(), ed = ED(); if (fs.S.playing) return ed.toast('Stop the game first.'); css();
  const host = document.querySelector('#viewport') || fs.V.renderer.domElement.parentElement; const h = ed.h;
  let kind = 'wood', closed = false; const pts = []; const THREE = Fizz.libs.THREE;
  const lineMat = new THREE.LineBasicMaterial({ color: '#ff4f5a', depthTest: false }); let line = null, dots = [];
  const redraw = (extra) => { if (line) { fs.V.scene.remove(line); line.geometry.dispose(); } const all = pts.concat(extra ? [extra] : []).map(p => new THREE.Vector3(p[0], p[1] + 0.05, p[2])); if (all.length > 1) { line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(all), lineMat); line.renderOrder = 999; fs.V.scene.add(line); } };
  const dot = p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff4f5a', depthTest: false })); m.position.set(p[0], p[1] + 0.05, p[2]); m.renderOrder = 999; fs.V.scene.add(m); dots.push(m); };
  const sel = h('select', {}, Object.entries(FENCES).map(([k, f]) => h('option', { value: k, text: f.icon + ' ' + f.label })));
  sel.addEventListener('change', () => { kind = sel.value; });
  const loop = h('label', {}, h('input', { type: 'checkbox', onchange: e => { closed = e.target.checked; } }), ' Close the loop');
  const done = h('button', { class: 'btn small primary', onclick: () => finish() }, '✔ Build it');
  const cancel = h('button', { class: 'btn small ghost', onclick: () => end() }, 'Cancel');
  const undo = h('button', { class: 'btn small ghost', onclick: () => { pts.pop(); const d = dots.pop(); if (d) fs.V.scene.remove(d); redraw(); } }, '↶');
  const bar = h('div', { class: 't4-drawbar' }, h('span', { text: '🖊 Click points on the ground' }), sel, loop, undo, done, cancel);
  const ov = h('div', { class: 't4-draw' });
  const snap = p => [Math.round(p.x * 4) / 4, Math.round(p.y * 100) / 100, Math.round(p.z * 4) / 4];
  ov.addEventListener('pointermove', e => { if (pts.length) redraw(snap(fs.groundPoint(e))); });
  ov.addEventListener('click', e => { const p = snap(fs.groundPoint(e)); pts.push(p); dot(p); redraw(); });
  ov.addEventListener('dblclick', e => { e.preventDefault(); finish(); });
  ov.addEventListener('contextmenu', e => { e.preventDefault(); finish(); });
  const onKey = e => { if (e.key === 'Escape') end(); if (e.key === 'Enter') finish(); };
  window.addEventListener('keydown', onKey);
  host.style.position = host.style.position || 'relative'; host.append(ov, bar);
  function end() { window.removeEventListener('keydown', onKey); ov.remove(); bar.remove(); if (line) fs.V.scene.remove(line); for (const d of dots) fs.V.scene.remove(d); }
  function finish() {
    const uniq = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]) > 0.2);
    if (uniq.length < 2) { ed.toast('Click at least 2 points on the ground first.'); return; }
    let total = 0; for (let i = 1; i < uniq.length; i++) total += Math.hypot(uniq[i][0] - uniq[i - 1][0], uniq[i][2] - uniq[i - 1][2]);
    if (total > 300) { ed.toast(`That fence would be ${Math.round(total)} m long (a click probably landed near the horizon). Undo the last point with ↶ and try again.`, true); return; }
    const objs = T4.buildFence(uniq, kind, { closed }); end(); ed.insertList(objs); ed.toast(`Built ${FENCES[kind].label.toLowerCase()} from ${objs.length - 1} pieces. It's one group in the Hierarchy.`);
  }
  ed.toast('Click on the ground to add points. Double-click or Enter to finish, Esc to cancel.');
};

/* ===================================================== Weapon maker */
T4.weaponMaker = async function (existing) {
  const fs = FS(), ed = ED(); css(); const h = ed.h; const K5 = Fizz.Kit5; if (!K5) return;
  const types = { sword: '🗡 Sword', hammer: '🔨 Hammer', bow: '🏹 Bow', blaster: '🔫 Blaster', shotgun: '💥 Shotgun', staff: '🪄 Fire staff', wand: '❄️ Ice wand', launcher: '💣 Bomb launcher', laser: '⚡ Laser' };
  const w = existing ? Object.assign({}, existing) : Object.assign({ type: 'CustomWeapon' }, Fizz.makeComponent('CustomWeapon', {}));
  const box = h('div');
  const render = () => {
    box.innerHTML = ''; const W = K5.WTYPES[w.weapon] || {};
    const grid = h('div', { class: 't4-grid' }, Object.entries(types).map(([k, l]) => h('div', { class: 't4-card' + (w.weapon === k ? ' on' : ''), onclick: () => { const d = K5.WTYPES[k]; Object.assign(w, { weapon: k, name: l.replace(/^\S+ /, ''), damage: d.damage, rate: d.rate, range: d.range || 2.4, shot: '', count: d.count || 1, spread: d.spread || 0, color: d.color, knock: d.knock || 6, auto: !!d.auto }); render(); } }, h('span', { class: 'i', text: l.split(' ')[0] }), l.replace(/^\S+ /, ''))));
    const name = h('input', { class: 'in', value: w.name }); name.addEventListener('input', () => { w.name = name.value; });
    const color = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '#cccccc' }); color.addEventListener('input', () => { w.color = color.value; });
    box.append(h('div', { class: 't4-sec', text: '1. Pick a weapon' }), grid, h('div', { class: 't4-sec', text: '2. Tune it' }),
      h('div', { class: 't4-row' }, h('span', { text: 'Name' }), name, h('span')), h('div', { class: 't4-row' }, h('span', { text: 'Color' }), color, h('span')),
      slider(h, 'Damage', 1, 150, 1, +w.damage, v => { w.damage = v; }), slider(h, 'Attacks / second', 0.3, 12, 0.1, +w.rate, v => { w.rate = v; }));
    if (W.melee) box.append(slider(h, 'Reach', 1, 6, 0.1, +w.range || 2.4, v => { w.range = v; }), slider(h, 'Knockback', 0, 20, 1, +w.knock || 6, v => { w.knock = v; }));
    else {
      const shots = h('select', { class: 'in' }, h('option', { value: '', text: '(normal for this weapon)' }), Object.keys(K5.SHOTS).map(k => h('option', { value: k, text: k, selected: w.shot === k ? true : null }))); shots.addEventListener('change', () => { w.shot = shots.value; });
      box.append(h('div', { class: 't4-row' }, h('span', { text: 'Shoots' }), shots, h('span')), slider(h, 'Projectiles per shot', 1, 12, 1, +w.count || 1, v => { w.count = v; }), slider(h, 'Spread (°)', 0, 60, 1, +w.spread || 0, v => { w.spread = v; }), slider(h, 'Ammo (0 = ∞)', 0, 60, 1, +w.ammo || 0, v => { w.ammo = v; }));
      const auto = h('input', { type: 'checkbox', checked: w.auto ? true : null }); auto.addEventListener('change', () => { w.auto = auto.checked; }); box.append(h('div', { class: 't4-row' }, h('span', { text: 'Hold to keep firing' }), auto, h('span')));
    }
  };
  render();
  const players = ed.scene().objects.filter(o => o.components.some(c => c.type === 'PlayerController'));
  const ok = await ed.modal('🗡 Weapon maker', existing ? 'Change this weapon.' : (players.length ? 'Make a weapon. It goes to the player (press 1-9 or Q/Z in the game to switch weapons).' : 'Make a weapon. There is no player in this scene yet, so it goes on the selected object.'), [{ label: 'Cancel', value: null }, { label: existing ? 'Save' : 'Give it to the player', value: 'ok', primary: true }], box);
  if (!ok) return;
  if (existing) { Object.assign(existing, w); ed.commit(); ed.renderAll(); return; }
  const target = players[0] || (fs.S.sel && ed.byId(fs.S.sel)); if (!target) return ed.toast('Select an object first.');
  target.components.push(w); ed.commit(); ed.renderAll(); ed.toast(`🗡 ${w.name} added to ${target.name}. Click (or RT) to use it in the game.`);
};

/* ===================================================== Boss maker */
T4.bossMaker = async function (o) {
  const fs = FS(), ed = ED(); css(); const h = ed.h; const K5 = Fizz.Kit5; if (!K5) return;
  o = o || (fs.S.sel && ed.byId(fs.S.sel));
  const existing = o && o.components.find(c => c.type === 'Boss');
  const b = existing ? JSON.parse(JSON.stringify(existing)) : Fizz.makeComponent('Boss', {});
  const box = h('div'); const names = ed.scene().objects.map(x => x.name).filter(n => !o || n !== o.name);
  const render = () => {
    box.innerHTML = '';
    const title = h('input', { class: 'in', value: b.title }); title.addEventListener('input', () => { b.title = title.value; });
    const shot = h('select', { class: 'in' }, Object.keys(K5.SHOTS).map(k => h('option', { value: k, text: k, selected: b.shot === k ? true : null }))); shot.addEventListener('change', () => { b.shot = shot.value; });
    const minion = h('select', { class: 'in' }, h('option', { value: '', text: '(none)' }), names.map(n => h('option', { value: n, text: n, selected: b.minion === n ? true : null }))); minion.addEventListener('change', () => { b.minion = minion.value; });
    box.append(h('div', { class: 't4-row' }, h('span', { text: 'Boss name' }), title, h('span')),
      slider(h, 'Health', 50, 5000, 50, +b.health, v => { b.health = v; }), slider(h, 'Walk speed', 0, 12, 0.5, +b.speed, v => { b.speed = v; }), slider(h, 'Touch damage', 0, 60, 1, +b.touchDamage, v => { b.touchDamage = v; }), slider(h, 'Wakes up within', 5, 80, 1, +b.range || 30, v => { b.range = v; }),
      h('div', { class: 't4-row' }, h('span', { text: 'Projectile' }), shot, h('span')), h('div', { class: 't4-row' }, h('span', { text: 'Helper to summon' }), minion, h('span')),
      h('div', { class: 't4-sec', text: 'Phases (it gets harder as its health drops)' }));
    b.phases.forEach((ph, i) => {
      const at = h('input', { type: 'number', class: 'in', value: ph.at, style: { width: '70px' } }); at.addEventListener('input', () => { ph.at = +at.value; });
      const rest = h('input', { type: 'number', class: 'in', value: ph.rest, step: 0.1, style: { width: '70px' } }); rest.addEventListener('input', () => { ph.rest = +rest.value; });
      const msg = h('input', { class: 'in', value: ph.message || '', placeholder: 'Message when it starts (optional)' }); msg.addEventListener('input', () => { ph.message = msg.value; });
      const chips = h('div', { class: 'chips' }, Object.entries(K5.ATTACKS).map(([k, d]) => { const cb = h('input', { type: 'checkbox', checked: ph.attacks.includes(k) ? true : null }); cb.addEventListener('change', () => { ph.attacks = cb.checked ? ph.attacks.concat(k) : ph.attacks.filter(x => x !== k); }); return h('label', { title: d }, cb, k); }));
      box.append(h('div', { class: 't4-ph' }, h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } }, h('b', { text: 'Phase ' + (i + 1) }), h('span', { text: 'starts at' }), at, h('span', { text: '% health · rests' }), rest, h('span', { text: 's' }), b.phases.length > 1 ? h('button', { class: 'btn small ghost', onclick: () => { b.phases.splice(i, 1); render(); } }, '✕') : null), msg, chips));
    });
    box.append(h('button', { class: 'btn small', onclick: () => { const last = b.phases[b.phases.length - 1]; b.phases.push({ at: Math.max(5, Math.round((last ? last.at : 100) / 2)), attacks: ['spray', 'rain'], rest: 1, message: 'It\'s furious!' }); render(); } }, '+ Add a phase'));
  };
  render();
  const what = o ? `"${o.name}" becomes the boss.` : 'Nothing is selected, so Fizz makes a new monster to be the boss.';
  const ok = await ed.modal('👹 Boss maker', what + ' It gets a big health bar, phases, and warning flashes before every attack.', [{ label: 'Cancel', value: null }, { label: existing ? 'Save boss' : 'Make the boss', value: 'ok', primary: true }], box);
  if (!ok) return;
  if (!o) {
    const p = Fizz.Maker ? Fizz.Maker.random(Math.floor(Math.random() * 1e9), { species: 'monster' }) : null;
    const list = p ? Fizz.Maker.objects(Object.assign(p, { species: 'monster' }), { name: b.title || 'Boss' }) : [Fizz.newObject(b.title || 'Boss', [{ type: 'MeshRenderer', shape: 'cube', color: '#7a1f3d' }, { type: 'Collider', shape: 'box' }])];
    const sp = ed.spawnPoint ? ed.spawnPoint() : [0, 0, 0]; list[0].transform.position = sp; list[0].transform.scale = [2.2, 2.2, 2.2];
    ed.insertList(list); o = list[0];
  }
  if (!o.components.some(c => c.type === 'Health')) o.components.push(Fizz.makeComponent('Health', { max: b.health, start: b.health, bar: false, onDeath: 'nothing' }));
  if (!o.components.some(c => c.type === 'Collider')) o.components.push({ type: 'Collider', shape: 'box' });
  if (existing) Object.assign(existing, b); else o.components.push(b);
  if (!o.tag) o.tag = 'Enemy';
  ed.commit(); ed.renderAll(); ed.select(o.id); ed.toast(`👹 ${b.title} is ready. Walk close to it in the game to start the fight.`);
};

/* ===================================================== Terrain */
T4.addTerrain = function () {
  const ed = ED(); const c = Fizz.makeComponent('Terrain', {}); Fizz.Kit5.terrainGenerate(c, 'hills');
  const o = Fizz.newObject(ed.uniqueName('Terrain'), [c], { position: [0, 0, 0] }); ed.insertList([o]); ed.select(o.id);
  ed.toast('Terrain added! Right-click it in the Hierarchy › 🖌 Sculpt & paint, or pick a shape there.');
  setTimeout(() => T4.terrainBrush(o), 200); return o;
};
T4.terrainBrush = function (o) {
  const fs = FS(), ed = ED(), V = fs.V, THREE = Fizz.libs.THREE, K5 = Fizz.Kit5; css(); const h = ed.h;
  const c = o.components.find(x => x.type === 'Terrain'); if (!c) return;
  if (T4._brush) T4._brush.end();
  const st = { tool: 'raise', size: 6, strength: 0.5, layer: 2, down: false, flat: null, dirty: false };
  const meshOf = () => { const n = V.nodes.get(o.id); return n && n.userData.mesh; };
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: '#ff4f5a', depthTest: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 999; V.scene.add(ring);
  const tools = [['raise', '⬆ Raise'], ['lower', '⬇ Lower'], ['smooth', '〰 Smooth'], ['flatten', '▭ Flatten'], ['noise', '🎲 Bumpy'], ['paint', '🖌 Paint']];
  const tsel = h('select', {}, tools.map(([v, l]) => h('option', { value: v, text: l }))); tsel.addEventListener('change', () => { st.tool = tsel.value; lsel.style.display = st.tool === 'paint' ? '' : 'none'; });
  const lsel = h('select', { style: { display: 'none' } }, h('option', { value: '0', text: '↺ Auto color' }), K5.TLAYERS.map((l, i) => h('option', { value: String(i + 1), text: l[0], selected: i === 1 ? true : null }))); lsel.addEventListener('change', () => { st.layer = +lsel.value; });
  const size = h('input', { type: 'range', min: 1, max: 30, step: 0.5, value: st.size, title: 'Brush size' }); size.addEventListener('input', () => { st.size = +size.value; });
  const str = h('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: st.strength, title: 'Strength' }); str.addEventListener('input', () => { st.strength = +str.value; });
  const gen = h('select', {}, h('option', { value: '', text: '✨ New shape…' }), [['hills', 'Rolling hills'], ['mountains', 'Mountains'], ['island', 'Island'], ['valley', 'Valley'], ['canyon', 'Canyon'], ['flat', 'Flat']].map(([v, l]) => h('option', { value: v, text: l })));
  gen.addEventListener('change', () => { if (!gen.value) return; K5.terrainGenerate(c, gen.value); gen.value = ''; ed.commit(); ed.refreshNode ? ed.refreshNode(o) : ed.rebuildScene(); });
  const bar = h('div', { class: 't4-drawbar' }, h('span', { text: '🖌 Terrain' }), tsel, lsel, h('span', { text: 'Size' }), size, h('span', { text: 'Power' }), str, gen, h('button', { class: 'btn small primary', onclick: () => end() }, '✔ Done'));
  const host = document.querySelector('#viewport') || V.renderer.domElement.parentElement; host.append(bar);
  const cv = V.renderer.domElement; const rc = new THREE.Raycaster();
  const hit = e => { const m = meshOf(); if (!m) return null; const r = cv.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), V.camera); const hh = rc.intersectObject(m, false)[0]; return hh ? hh.point : null; };
  let raf = 0;
  const apply = p => {
    const d = K5.terrainData(c), res = d.res, sz = +c.size || 100, Hm = +c.height || 20, op = o.transform.position, step = sz / res;
    const cx = (p.x - op[0] + sz / 2) / step, cz = (p.z - op[2] + sz / 2) / step, R = st.size / step; const k = st.strength * 0.035;
    if (st.tool === 'flatten' && st.flat === null) { const ix = Math.round(cx), iz = Math.round(cz); st.flat = d.h[clampI(iz, res) * (res + 1) + clampI(ix, res)]; }
    const old = st.tool === 'smooth' ? d.h.slice() : null;
    for (let z = Math.max(0, Math.floor(cz - R)); z <= Math.min(res, Math.ceil(cz + R)); z++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(res, Math.ceil(cx + R)); x++) {
      const dd = Math.hypot(x - cx, z - cz) / R; if (dd > 1) continue; const w = Math.pow(1 - dd * dd, 2); const i = z * (res + 1) + x;
      switch (st.tool) {
        case 'raise': d.h[i] = Math.min(1, d.h[i] + k * w); break;
        case 'lower': d.h[i] = Math.max(0, d.h[i] - k * w); break;
        case 'noise': d.h[i] = Math.max(0, Math.min(1, d.h[i] + (Math.random() - 0.5) * k * 2 * w)); break;
        case 'flatten': d.h[i] += (st.flat - d.h[i]) * Math.min(1, w * st.strength * 0.5); break;
        case 'smooth': { let sum = 0, n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, zz = z + dz; if (xx < 0 || zz < 0 || xx > res || zz > res) continue; sum += old[zz * (res + 1) + xx]; n++; } d.h[i] += (sum / n - d.h[i]) * Math.min(1, w * st.strength); break; }
        case 'paint': if (w > 0.2) d.p[i] = st.layer; break;
      }
    }
    void Hm; st.dirty = true; if (!raf) raf = requestAnimationFrame(() => { raf = 0; const m = meshOf(); if (m) K5.terrainRefresh(m, c); });
  };
  const clampI = (v, res) => Math.max(0, Math.min(res, v));
  const down = e => { if (e.button !== 0) return; const p = hit(e); if (!p) return; e.stopImmediatePropagation(); e.preventDefault(); st.down = true; st.flat = null; apply(p); };
  const move = e => { const p = hit(e); ring.visible = !!p; if (p) { ring.position.set(p.x, p.y + 0.1, p.z); ring.scale.setScalar(st.size); } if (st.down && p) { e.stopImmediatePropagation(); apply(p); } };
  const up = () => { if (!st.down) return; st.down = false; if (st.dirty) { st.dirty = false; K5.terrainSave(c, K5.terrainData(c)); ed.commit(); } };
  cv.addEventListener('pointerdown', down, true); cv.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true);
  const onKey = e => { if (e.key === 'Escape') end(); };
  window.addEventListener('keydown', onKey);
  function end() { cv.removeEventListener('pointerdown', down, true); cv.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('keydown', onKey); bar.remove(); V.scene.remove(ring); ring.geometry.dispose(); T4._brush = null; up(); if (ed.refreshNode) ed.refreshNode(o); }
  T4._brush = { end, st, apply, hit };
  ed.toast('Left-drag on the terrain to sculpt. Right-drag still moves the camera. Esc or Done when finished.');
};

/* ===================================================== Animation editor */
T4.animEditor = function (o) {
  const fs = FS(), ed = ED(), h = ed.h, K5 = Fizz.Kit5, pr = ed.project; css();
  o = o || (fs.S.sel && ed.byId(fs.S.sel)); if (!o) return ed.toast('Select the object you want to animate first.');
  if (fs.S.playing) return ed.toast('Stop the game first.');
  pr.animations = pr.animations || [];
  const anim = o.components.find(c => c.type === 'Animator');
  let clip = (anim && pr.animations.find(a => a.name === anim.clip)) || null;
  const base = { p: o.transform.position.slice(), r: o.transform.rotation.slice(), s: o.transform.scale.slice() };
  const mrc = o.components.find(c => c.type === 'MeshRenderer'); const baseColor = mrc && mrc.color;
  let t = 0, playing = false, raf = 0, selKey = null;
  const node = () => fs.V.nodes.get(o.id);
  const setColor = col => { const n = node(); if (!n || !n.userData.mesh) return; n.userData.mesh.traverse(m => { if (m.material && m.material.color) m.material.color.set(col); }); };
  const show = () => { const n = node(); if (!n || !clip) return; K5.applyPose(n, base, K5.sampleClip(clip, t), setColor); };
  const reset = () => { if (ed.refreshNode) ed.refreshNode(o); };
  const wrap = h('div', { class: 't4-anim' }); const style = document.getElementById('fz-t4anim') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'fz-t4anim', textContent: `.t4-anim{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:min(980px,96vw);z-index:850;background:#1a1218f5;border:1px solid #ffffff1f;border-radius:16px;box-shadow:0 20px 50px #000a;color:#f3e6d8;font:700 13px Nunito,sans-serif;padding:10px 12px}
.t4-anim .top{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.t4-anim select,.t4-anim input{background:#0c070b;color:#fff;border:1px solid #ffffff26;border-radius:8px;padding:4px 7px;font:700 12.5px Nunito,sans-serif}.t4-anim input[type=number]{width:62px}
.t4-anim .tl{position:relative;margin-top:8px;background:#0c070b;border-radius:10px;padding:6px 8px 8px 96px;user-select:none}.t4-anim .ruler{position:relative;height:18px;font:600 10px "JetBrains Mono",monospace;opacity:.6}.t4-anim .ruler span{position:absolute;transform:translateX(-50%)}
.t4-anim .trk{position:relative;height:24px;border-top:1px solid #ffffff0d}.t4-anim .trk .nm{position:absolute;left:-90px;top:4px;width:84px;opacity:.75}.t4-anim .key{position:absolute;top:6px;width:12px;height:12px;background:#ffd166;transform:translateX(-50%) rotate(45deg);border-radius:2px;cursor:ew-resize}.t4-anim .key.sel{background:#ff4f5a;box-shadow:0 0 0 2px #fff}
.t4-anim .ph{position:absolute;top:0;bottom:0;width:2px;background:#ff4f5a;pointer-events:none}.t4-anim .area{position:absolute;left:96px;right:8px;top:6px;bottom:8px}.t4-anim .b{background:#ffffff14;border:1px solid #ffffff22;color:#fff;border-radius:99px;padding:5px 10px;font:800 12px Nunito,sans-serif;cursor:pointer}.t4-anim .b.pri{background:#ff4f5a;border-color:#ff4f5a}.t4-anim .tip{opacity:.6;font-weight:600;margin-top:6px}` }));
  void style;
  const PROPS = [['position', 'Position', () => o.transform.position.map((v, i) => +(v - base.p[i]).toFixed(3))], ['rotation', 'Rotation', () => o.transform.rotation.map((v, i) => +(v - base.r[i]).toFixed(2))], ['scale', 'Scale', () => o.transform.scale.map((v, i) => +(v / (base.s[i] || 1)).toFixed(3))], ['color', 'Color', () => (mrc && mrc.color) || '#ffffff'], ['visible', 'Visible', () => o.active !== false], ['opacity', 'Opacity', () => mrc && mrc.opacity !== undefined ? +mrc.opacity : 1]];
  const newClip = () => { let n = o.name + ' anim', i = 2; while (pr.animations.some(a => a.name === n)) n = o.name + ' anim ' + i++; clip = { id: Fizz.Util.id('an'), name: n, length: 2, loop: false, tracks: [] }; pr.animations.push(clip); attach(); };
  const attach = () => { let a = o.components.find(c => c.type === 'Animator'); if (!a) { a = Fizz.makeComponent('Animator', {}); o.components.push(a); } a.clip = clip.name; ed.commit(); };
  const track = prop => { let tr = clip.tracks.find(x => x.prop === prop); if (!tr) { tr = { prop, keys: [] }; clip.tracks.push(tr); } return tr; };
  const keyNow = props => {
    if (!clip) newClip();
    for (const [prop, , get] of PROPS.filter(p => props.includes(p[0]))) { const tr = track(prop); const v = get(); const ex = tr.keys.find(k => Math.abs(k.t - t) < 0.02); if (ex) ex.v = v; else { tr.keys.push({ t: +t.toFixed(2), v, ease: 'smooth' }); tr.keys.sort((a, b) => a.t - b.t); } }
    // the object itself stays in its start pose; the key holds the change
    o.transform.position = base.p.slice(); o.transform.rotation = base.r.slice(); o.transform.scale = base.s.slice(); if (mrc) { mrc.color = baseColor; }
    ed.commit(); render(); show();
  };
  const fmt = v => (Math.round(v * 100) / 100).toFixed(2);
  function render() {
    wrap.innerHTML = '';
    const csel = h('select', {}, pr.animations.map(a => h('option', { value: a.id, text: a.name, selected: clip && clip.id === a.id ? true : null })), h('option', { value: '__new', text: '＋ New animation' }));
    if (!clip) csel.value = '__new';
    csel.addEventListener('change', () => { if (csel.value === '__new') newClip(); else { clip = pr.animations.find(a => a.id === csel.value); attach(); } t = 0; render(); show(); });
    const nm = h('input', { value: clip ? clip.name : '', placeholder: 'Name', style: { width: '130px' } }); nm.addEventListener('change', () => { if (!clip) return; const old = clip.name; clip.name = nm.value.trim() || old; for (const sc of pr.scenes) for (const ob of sc.objects) for (const c of ob.components) if (c.type === 'Animator' && c.clip === old) c.clip = clip.name; ed.commit(); render(); });
    const len = h('input', { type: 'number', min: 0.1, step: 0.1, value: clip ? clip.length : 2, title: 'Length (seconds)' }); len.addEventListener('change', () => { if (clip) { clip.length = Math.max(0.1, +len.value || 1); ed.commit(); render(); } });
    const loop = h('input', { type: 'checkbox', checked: clip && clip.loop ? true : null }); loop.addEventListener('change', () => { if (clip) { clip.loop = loop.checked; ed.commit(); } });
    const play = h('button', { class: 'b', onclick: () => { playing = !playing; let last = performance.now(); const tick = now => { if (!playing || !clip) return; t += (now - last) / 1000; last = now; if (t > clip.length) { if (clip.loop) t %= clip.length; else { t = clip.length; playing = false; } } show(); paintPh(); if (playing) raf = requestAnimationFrame(tick); else render(); }; if (playing) { if (t >= (clip ? clip.length : 0)) t = 0; raf = requestAnimationFrame(tick); } render(); } }, playing ? '⏸' : '▶');
    const keyAll = h('button', { class: 'b pri', title: 'Move, turn or resize the object first, then press this', onclick: () => keyNow(['position', 'rotation', 'scale']) }, '◆ Key');
    const more = h('select', {}, h('option', { value: '', text: 'Key only…' }), PROPS.map(p => h('option', { value: p[0], text: p[1] })));
    more.addEventListener('change', () => { if (more.value) keyNow([more.value]); });
    const ease = h('select', { title: 'How the selected key eases in' }, Object.keys(K5.EASE).map(e => h('option', { value: e, text: e, selected: selKey && selKey.k.ease === e ? true : null })));
    ease.disabled = !selKey; ease.addEventListener('change', () => { if (selKey) { selKey.k.ease = ease.value; ed.commit(); } });
    const del = h('button', { class: 'b', disabled: selKey ? null : true, onclick: () => { if (!selKey) return; selKey.tr.keys = selKey.tr.keys.filter(k => k !== selKey.k); clip.tracks = clip.tracks.filter(x => x.keys.length); selKey = null; ed.commit(); render(); show(); } }, '🗑 Key');
    const close = h('button', { class: 'b', onclick: () => end() }, '✔ Done');
    wrap.append(h('div', { class: 'top' }, h('b', { text: '🎞 ' + o.name }), csel, nm, h('span', { text: 'Length' }), len, h('label', {}, loop, ' Repeat'), play, h('span', { text: fmt(t) + 's', style: { minWidth: '46px', fontFamily: 'JetBrains Mono, monospace' } }), keyAll, more, h('span', { text: 'Ease' }), ease, del, close));
    const tl = h('div', { class: 'tl' }); const L2 = clip ? clip.length : 2;
    const ruler = h('div', { class: 'ruler' }); for (let i = 0; i <= 10; i++) ruler.append(h('span', { style: { left: (i * 10) + '%' }, text: fmt(L2 * i / 10) })); tl.append(ruler);
    const tracks = clip ? clip.tracks : [];
    for (const tr of tracks) { const row = h('div', { class: 'trk' }, h('span', { class: 'nm', text: (PROPS.find(p => p[0] === tr.prop) || [0, tr.prop])[1] }));
      for (const k of tr.keys) { const kd = h('div', { class: 'key' + (selKey && selKey.k === k ? ' sel' : ''), style: { left: (k.t / L2 * 100) + '%' }, title: `${fmt(k.t)}s` }); kd.addEventListener('pointerdown', e => { e.stopPropagation(); selKey = { tr, k }; const area = row.getBoundingClientRect(); const mv = ev => { k.t = Math.max(0, Math.min(L2, +(((ev.clientX - area.left) / area.width) * L2).toFixed(2))); kd.style.left = (k.t / L2 * 100) + '%'; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); tr.keys.sort((a, b) => a.t - b.t); t = k.t; ed.commit(); render(); show(); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); }); row.append(kd); }
      tl.append(row); }
    if (!tracks.length) tl.append(h('div', { class: 'tip', text: 'No keys yet. Drag the playhead to a time, move or turn the object with the gizmo, then press ◆ Key.' }));
    const ph = h('div', { class: 'ph' }); tl.append(ph);
    const scrub = e => { const r = ruler.getBoundingClientRect(); t = Math.max(0, Math.min(L2, ((e.clientX - r.left) / r.width) * L2)); paintPh(); show(); };
    ruler.style.cursor = 'pointer'; ruler.addEventListener('pointerdown', e => { scrub(e); const mv = ev => scrub(ev); const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); render(); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    wrap.append(tl, h('div', { class: 'tip', text: 'Keys store the change from where the object starts, so the animation works wherever you put it. Scripts: playClip "' + (clip ? clip.name : 'Name') + '". When it ends it sends "' + (clip ? clip.name : 'Name') + ' finished".' }));
    function paintPhInner() { const r = ruler.getBoundingClientRect(), tr = tl.getBoundingClientRect(); ph.style.left = (r.left - tr.left + (t / L2) * r.width) + 'px'; }
    paintPh = paintPhInner; requestAnimationFrame(paintPhInner);
  }
  let paintPh = () => {};
  function end() { playing = false; cancelAnimationFrame(raf); wrap.remove(); reset(); T4._anim = null; }
  if (T4._anim) T4._anim.end(); T4._anim = { end, keyNow, get t() { return t; }, set t(v) { t = v; }, get clip() { return clip; } };
  document.body.append(wrap); render(); show();
};

/* ===================================================== 📱 Companion: test on your phone */
T4.companion = async function () {
  const fs = FS(), ed = ED(), h = ed.h, pr = ed.project; css();
  if (T4._live) return T4._live.show();
  let db = (window.FizzAuth && window.FizzAuth.db()) || (pr.publish && pr.publish.databaseURL) || (pr.multiplayer && pr.multiplayer.databaseURL) || '';
  if (!db) { const v = await ed.askText('📱 Test on phone uses your free Firebase Realtime Database. Paste its address (…firebaseio.com or …firebasedatabase.app):', ''); if (!v) return; db = v.trim(); }
  db = db.replace(/\/+$/, ''); if (!/^https:\/\//.test(db)) return ed.toast('That does not look like a database address.', true);
  const code = Math.random().toString(36).slice(2, 8), base = `${db}/fizz/live/${code}`, sent = new Set();
  // the desktop app's pages live at fizz://app, which a phone can't open, so phones use the website instead
  const siteBase = /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.href.replace(/[^/]*([?#].*)?$/, '') : 'https://rivaannambiar.github.io/FizzProStudio/'; const link = `${siteBase}play.html?live=${code}&db=${encodeURIComponent(db)}`;
  const put = (path, val) => fetch(`${base}/${path}.json`, { method: 'PUT', body: JSON.stringify(val) }).then(r => { if (!r.ok) throw new Error('The database said ' + r.status); });
  let lastJson = '', phones = {}, status = null, pill = null, errors = 0;
  const push = async (force) => {
    const p = JSON.parse(JSON.stringify(fs.S.project));
    for (const a of p.assets || []) if (a.data && a.data.length > 1500) { const key = (a.id + '_' + a.data.length).replace(/[^a-zA-Z0-9_-]/g, ''); if (!sent.has(key)) { if (a.data.length > 9.5e6) { ed.toast(`"${a.name}" is too big to send to the phone (over 9 MB).`, true); a.data = null; continue; } await put('assets/' + key, a.data); sent.add(key); } a.liveKey = key; a.data = null; }
    const json = JSON.stringify(p); if (json === lastJson && !force) return; lastJson = json; await put('project', { json, v: Date.now() });
  };
  try { ed.toast('Sending your game to the cloud for the phone…'); await push(true); } catch (e) { return ed.toast('Could not send the game: ' + e.message + '. Check the database Rules allow writing under fizz/live.', true); }
  const timer = setInterval(() => { if (!fs.S.playing) push().catch(() => {}); }, 1200);
  const logES = new EventSource(`${base}/log.json`); const seen = new Set();
  const onLog = ev => { const d = JSON.parse(ev.data); const items = d.path === '/' ? d.data || {} : { [d.path.slice(1)]: d.data }; for (const [k, v] of Object.entries(items)) { if (!v || seen.has(k)) continue; seen.add(k); if (v.kind === 'error') errors++; if (ed.log) ed.log({ kind: v.kind === 'error' ? 'error' : v.kind === 'warn' ? 'warn' : 'log', text: '📱 ' + v.text }); } paint(); };
  logES.addEventListener('put', onLog); logES.addEventListener('patch', onLog);
  const phES = new EventSource(`${base}/phones.json`); const onPh = ev => { const d = JSON.parse(ev.data); if (d.path === '/') phones = d.data || {}; else if (d.data) phones[d.path.slice(1)] = d.data; paint(); }; phES.addEventListener('put', onPh); phES.addEventListener('patch', onPh);
  const count = () => Object.values(phones).filter(x => x && Date.now() - x.t < 12000).length;
  function paint() { const n = count(); const t = n ? `📱 Live on ${n} phone${n === 1 ? '' : 's'}${errors ? ` · ⚠️ ${errors} error${errors === 1 ? '' : 's'} (see Console)` : ''}` : '📱 Waiting for a phone… scan the code'; if (status) status.textContent = t; if (pill) pill.firstChild.textContent = t; }
  setInterval(paint, 4000);
  const stop = async () => { clearInterval(timer); logES.close(); phES.close(); if (pill) pill.remove(); T4._live = null; fetch(`${base}.json`, { method: 'DELETE' }).catch(() => {}); ed.toast('Stopped testing on the phone.'); };
  const show = () => {
    let qrImg = null; try { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); qrImg = h('img', { src: q.createDataURL(6, 10), style: { width: '230px', height: '230px', imageRendering: 'pixelated', borderRadius: '12px', background: '#fff', display: 'block', margin: '6px auto' } }); } catch (e) { qrImg = h('div', { class: 'card-desc', text: 'Could not draw the QR code: open the link below on your phone instead.' }); }
    status = h('div', { style: { textAlign: 'center', font: '800 14px Nunito,sans-serif', margin: '6px 0' } }); paint();
    const box = h('div', {}, qrImg, status, h('input', { class: 'in', value: link, readonly: true, onclick: e => e.target.select(), style: { width: '100%' } }),
      h('div', { class: 'card-desc', text: 'Scan it with your phone\'s camera. No app needed. When you change something here, the phone updates by itself within a second or two. Errors on the phone show up in your Console with 📱. Phone and computer just need internet, they don\'t need the same Wi-Fi.' }));
    ed.modal('📱 Test on your phone', 'Like MIT App Inventor\'s Companion: your game, live on your phone.', [{ label: 'Stop', value: 'stop' }, { label: 'Keep going', value: 'ok', primary: true }], box).then(v => { status = null; if (v === 'stop') stop(); });
  };
  pill = h('div', { style: { position: 'fixed', right: '14px', bottom: '14px', zIndex: 800, background: '#1c1320', border: '1px solid #ffffff22', color: '#fff', borderRadius: '99px', padding: '7px 8px 7px 14px', font: '800 13px Nunito,sans-serif', display: 'flex', gap: '8px', alignItems: 'center', boxShadow: '0 8px 24px #0008', cursor: 'pointer' } }, h('span', { text: '' }), h('button', { class: 'btn small ghost', text: 'Stop', onclick: e => { e.stopPropagation(); stop(); } }));
  pill.addEventListener('click', () => show()); document.body.append(pill);
  T4._live = { stop, show, push, link, code, base }; show();
};

/* ===================================================== Remix a published game (?remix=ID&db=URL) */
(function remixOnLoad() {
  const q = new URLSearchParams(location.search), id = q.get('remix'), db = (q.get('db') || '').replace(/\/+$/, '');
  if (!id || !/^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(db)) return;
  const go = async () => {
    const fs = FS(), ed = ED(); if (!fs || !fs.loadProject || !ed) return setTimeout(go, 300);
    try {
      const d = await (await fetch(`${db}/fizz/published/${encodeURIComponent(id)}.json`)).json(); if (!d || !d.project) return ed.toast('That game could not be found.', true);
      const p = JSON.parse(d.project); p.id = 'p_' + Math.random().toString(36).slice(2, 11); p.name = (d.name || 'Game') + ' (remix)'; p.remixOf = { id, name: d.name || '', author: d.author || '' }; delete p.publish;
      fs.loadProject(p); fs.hideHub && fs.hideHub(); fs.autosave && fs.autosave(); ed.toast(`🔁 Remixing "${d.name}" by ${d.author || 'someone'}. This is your own copy: change anything!`);
      history.replaceState(null, '', location.pathname);
    } catch (e) { ed.toast('Could not open the remix: ' + e.message, true); }
  };
  setTimeout(go, 600);
})();

/* ===================================================== Menus */
T4.menuFor = function (o) {
  const items = [{ label: '▶ Play from here', icon: 'play', desc: 'Start the game standing on this object', action: () => T4.playFromObject(o) }];
  items.push({ label: '🎞 Animate…', icon: 'play', desc: 'Open the animation editor for this object', action: () => T4.animEditor(o) });
  items.push({ label: '👹 Make it a boss…', icon: 'warn', desc: 'Health bar, phases and attacks', action: () => T4.bossMaker(o) });
  if (o.components.some(c => c.type === 'Terrain')) items.unshift({ label: '🖌 Sculpt & paint terrain', icon: 'plane', desc: 'Raise, lower, smooth and paint the ground', action: () => T4.terrainBrush(o) });
  const w = o.components.find(c => c.type === 'CustomWeapon'); if (w) items.push({ label: '🗡 Edit weapon…', icon: 'sparkle', action: () => T4.weaponMaker(w) });
  return items;
};
Fizz.ToolMenu = Fizz.ToolMenu || [];
Fizz.ToolMenu.push(
  { label: '🔑 Account & sign-in…', icon: 'player', desc: 'Sign in with Google or email to publish, vote and comment', action: () => window.FizzAuth && window.FizzAuth.init().then(() => window.FizzAuth.dialog()) },
  { label: '📱 Test on phone', icon: 'play', desc: 'Scan a QR code: your game runs live on your phone (like MIT App Inventor\'s Companion)', action: () => T4.companion() },
  { label: 'Weapon maker…', icon: 'sparkle', desc: 'Swords, bows, blasters, staffs… then give it to the player', action: () => T4.weaponMaker() },
  { label: 'Boss maker…', icon: 'warn', desc: 'A boss fight with phases and attacks', action: () => T4.bossMaker() },
  { label: 'Animation editor…', icon: 'play', desc: 'Keyframes: make doors swing, platforms move, lights blink', action: () => T4.animEditor() },
  { label: 'Add terrain', icon: 'plane', desc: 'Hills, mountains, islands you can sculpt and paint', action: () => T4.addTerrain() },
  { label: 'Fence & wall tool', icon: 'grid', desc: 'Click points on the ground: fences, walls, hedges, invisible walls', action: () => T4.fenceTool() },
  { label: 'Play from the camera spot', icon: 'play', desc: 'Start the game where the camera is looking', action: () => T4.playFromCamera() }
);
})();
