/*!
 * Fizz Studio — editor tools, part 8: ✏️ Model Parts editor (Blender-style).
 * Click, paint or box-select the bits of a 3D model, then delete them or
 * separate them into their own object. Stored as cut tokens, so it is undoable
 * (right-click › Undo all cuts) and never changes the model file itself.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const ME = Fizz.ModelEdit = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
const A = () => Fizz.Assets;
const SEL_COL = 0xff9a3c;

function css() {
  if (document.getElementById('fz-t8css')) return;
  const st = document.createElement('style'); st.id = 'fz-t8css';
  st.textContent = `.me-back{position:fixed;inset:0;z-index:800;background:#15101a;display:flex;flex-direction:column;font:700 13px Nunito,sans-serif;color:#f3eaf7}
.me-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 10px;background:#211829;border-bottom:1px solid #ffffff18}
.me-top .ttl{font-weight:900;font-size:15px;margin-right:8px}
.me-top button,.me-side button{background:#ffffff10;border:1px solid #ffffff1c;color:inherit;border-radius:9px;padding:6px 10px;font:inherit;cursor:pointer}
.me-top button:hover,.me-side button:hover{background:#ffffff22}.me-top button.on{background:#ff6fb5;border-color:#ff6fb5;color:#fff}
.me-top button.go{background:#3fbf7f;border-color:#3fbf7f;color:#fff}.me-top button.bad{background:#e2475a;border-color:#e2475a;color:#fff}
.me-top .sp{flex:1}.me-top .grp{display:flex;gap:4px;padding:0 6px;border-right:1px solid #ffffff18}
.me-main{flex:1;display:flex;min-height:0}.me-view{flex:1;position:relative;min-width:0}.me-view canvas{display:block;width:100%;height:100%;outline:none}
.me-side{width:230px;padding:10px;background:#1b1422;border-left:1px solid #ffffff14;overflow:auto;display:flex;flex-direction:column;gap:7px}
.me-side button{text-align:left}.me-side .h{font-weight:900;opacity:.75;margin-top:6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.me-side .tip{font-weight:600;opacity:.7;font-size:12px;line-height:1.45}.me-side kbd,.me-help kbd{background:#ffffff18;border-radius:4px;padding:0 5px;font:700 11px "JetBrains Mono",monospace}
.me-stat{position:absolute;left:10px;bottom:10px;background:#000a;border-radius:8px;padding:6px 10px;pointer-events:none}
.me-rect{position:absolute;border:1.5px dashed #ff9a3c;background:#ff9a3c22;pointer-events:none;display:none}
.me-brush{position:absolute;border:2px solid #ff9a3cbb;border-radius:50%;pointer-events:none;display:none;transform:translate(-50%,-50%)}
.me-side input[type=range]{width:100%}`;
  document.head.appendChild(st);
}

/* tri numbers -> "0-5,9,12-30" */
function ranges(list) {
  list.sort((a, b) => a - b); const out = [];
  for (let i = 0; i < list.length;) { let j = i; while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++; out.push(i === j ? String(list[i]) : list[i] + '-' + list[j]); i = j + 1; }
  return out.join(',');
}
const splitToks = str => (str || '').split(/,(?![^(]*\))/).filter(Boolean);

/** What the object's model is now: the whole model with removals, or one piece. */
function specOf(o) {
  const mr = (o.components || []).find(c => c.type === 'MeshRenderer'); if (!mr || mr.shape !== 'model' || !mr.model) return null;
  const s = String(mr.model), k = s.indexOf('::'); const base = k < 0 ? s : s.slice(0, k), spec = k < 0 ? '' : s.slice(k + 2);
  if (!spec || spec[0] === '-') return { mr, base, piece: false, removed: splitToks(spec.slice(1)) };
  const [main, prev] = spec.split('!');
  return { mr, base, piece: true, main, removed: splitToks(prev) };
}

ME.canEdit = o => !!specOf(o);

ME.open = async function (o) {
  const ed = ED(); if (!ed) return; css();
  if (FS().S && FS().S.playing) return ed.toast('Stop playing first, then edit the model.', true);
  const info = specOf(o); if (!info) return ed.toast('This only works on 3D models.', true);
  let tpl = A().modelSync(info.base); if (!tpl) try { tpl = await A().loadModel(info.base); } catch (e) { tpl = null; }
  if (!tpl) return ed.toast('That model has not loaded yet. Try again in a second.', true);
  if (tpl.skinned) return ed.toast('This model has bones (it is rigged), so its parts can\'t be edited here. Try a Cut Box instead.', true);
  const THREE = Fizz.libs.THREE;

  /* ---------- the model, part by part ---------- */
  const root = A().cloneModel(tpl); root.updateMatrixWorld(true);
  const parts = [];
  const walk = (n, path) => { if (n.isMesh && n.visible && n.geometry && n.geometry.attributes.position) parts.push({ mesh: n, path }); n.children.forEach((ch, i) => walk(ch, path === '' ? String(i) : path + '.' + i)); };
  walk(root, '');
  if (!parts.length) return ed.toast('This model has no shapes to edit.', true);
  let totalTris = 0;
  for (const P of parts) {
    const g = P.mesh.geometry, pos = g.attributes.position, n = g.index ? g.index.count : pos.count;
    P.geo = g; P.n = Math.floor(n / 3); totalTris += P.n;
    P.at = i => g.index ? g.index.getX(i) : i;
    P.gone = new Uint8Array(P.n);   // removed before this editor was opened
    P.del = new Uint8Array(P.n);    // deleted now
    P.sep = new Int16Array(P.n);    // 0, or which separated piece (1..)
    P.hid = new Uint8Array(P.n);    // hidden just for viewing
    P.sel = new Uint8Array(P.n);
    // centres and normals in model space
    const C = new Float32Array(P.n * 3), N = new Float32Array(P.n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mw = P.mesh.matrixWorld;
    for (let t = 0; t < P.n; t++) {
      a.fromBufferAttribute(pos, P.at(3 * t)).applyMatrix4(mw); b.fromBufferAttribute(pos, P.at(3 * t + 1)).applyMatrix4(mw); c.fromBufferAttribute(pos, P.at(3 * t + 2)).applyMatrix4(mw);
      C[3 * t] = (a.x + b.x + c.x) / 3; C[3 * t + 1] = (a.y + b.y + c.y) / 3; C[3 * t + 2] = (a.z + b.z + c.z) / 3;
      b.sub(a); c.sub(a); b.cross(c); const L = b.length() || 1; N[3 * t] = b.x / L; N[3 * t + 1] = b.y / L; N[3 * t + 2] = b.z / L;
    }
    P.C = C; P.N = N;
    // materials: our own copies so "see-through" doesn't touch the game
    const mats = Array.isArray(P.mesh.material) ? P.mesh.material : [P.mesh.material];
    P.mats = mats.map(m => { const k = m.clone(); k.side = THREE.DoubleSide; return k; });
    P.mesh.material = Array.isArray(P.mesh.material) ? P.mats : P.mats[0];
  }
  // welded neighbours (built when first needed)
  const adj = P => {
    if (P.vt) return;
    const pos = P.geo.attributes.position, key = new Map(), wid = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4); let id = key.get(k); if (id === undefined) { id = key.size; key.set(k, id); } wid[i] = id; }
    const tv = new Int32Array(P.n * 3); for (let t = 0; t < P.n; t++) for (let k = 0; k < 3; k++) tv[3 * t + k] = wid[P.at(3 * t + k)];
    const cnt = new Int32Array(key.size + 1); for (let i = 0; i < tv.length; i++) cnt[tv[i] + 1]++;
    for (let i = 0; i < key.size; i++) cnt[i + 1] += cnt[i];
    const fill = cnt.slice(), lst = new Int32Array(tv.length); for (let i = 0; i < tv.length; i++) lst[fill[tv[i]]++] = (i / 3) | 0;
    P.tv = tv; P.vs = cnt; P.vt = lst;
  };
  const neighbours = (P, t, edgeOnly, fn) => {
    adj(P); const seen = new Set();
    for (let k = 0; k < 3; k++) { const v = P.tv[3 * t + k]; for (let j = P.vs[v]; j < P.vs[v + 1]; j++) { const u = P.vt[j]; if (u === t || seen.has(u)) continue; seen.add(u);
      if (edgeOnly) { let shared = 0; for (let q = 0; q < 3; q++) { const w = P.tv[3 * u + q]; if (w === P.tv[3 * t] || w === P.tv[3 * t + 1] || w === P.tv[3 * t + 2]) shared++; } if (shared < 2) continue; }
      fn(u); } }
  };

  // what was already removed (or, for a piece, what isn't part of it)
  const idxSets = toks => A()._indexSets(root, toks);
  const markBox = (tok, into) => {
    const bx = A()._cutBox(tok); if (!bx) return;
    if (!bx.slice) { const pk = A()._boxPick(parts.map(P => P.mesh), bx); for (const P of parts) { const st = pk.get(P.mesh); if (st) st.forEach(i => into(P, i / 3)); } return; }
    const v = new THREE.Vector3();
    for (const P of parts) for (let t = 0; t < P.n; t++) if (A()._inCut(bx, v.set(P.C[3 * t], P.C[3 * t + 1], P.C[3 * t + 2]))) into(P, t);
  };
  const removeToks = list => {
    const idx = list.filter(t => A()._isIdx(t)), boxes = list.filter(t => !A()._isIdx(t));
    const sets = idxSets(idx); for (const P of parts) { const st = sets.get(P.mesh); if (st) st.forEach(i => { P.gone[i / 3] = 1; }); }
    for (const t of boxes) { if (A()._cutBox(t)) markBox(t, (P, k) => { P.gone[k] = 1; }); else { const nd = A().nodeAt(root, t); if (nd) nd.traverse(m => { const P = parts.find(x => x.mesh === m); if (P) P.gone.fill(1); }); } }
  };
  if (info.piece) {
    const keep = parts.map(P => new Uint8Array(P.n)), K = P => keep[parts.indexOf(P)];
    if (A()._isIdx(info.main) || info.main.includes(')+')) { const sets = idxSets([info.main]); for (const P of parts) { const st = sets.get(P.mesh); if (st) st.forEach(i => { K(P)[i / 3] = 1; }); } }
    else if (A()._cutBox(info.main)) markBox(info.main, (P, k) => { K(P)[k] = 1; });
    else { const nd = A().nodeAt(root, info.main); if (nd) nd.traverse(m => { const P = parts.find(x => x.mesh === m); if (P) K(P).fill(1); }); }
    for (const P of parts) for (let t = 0; t < P.n; t++) if (!K(P)[t]) P.gone[t] = 1;
  }
  removeToks(info.removed);

  /* ---------- window ---------- */
  const h = ed.h;
  const back = h('div', { class: 'me-back' });
  const view = h('div', { class: 'me-view' }), side = h('div', { class: 'me-side' }), stat = h('div', { class: 'me-stat' }), rect = h('div', { class: 'me-rect' }), brushRing = h('div', { class: 'me-brush' });
  const modeBtns = {}, MODES = [['piece', '🧩 Piece', '1'], ['flat', '⬛ Flat face', '2'], ['tri', '🔺 Triangle', '3'], ['brush', '🖌 Paint', '4'], ['box', '▭ Box', 'B']];
  let mode = 'piece', xray = false, wire = false, brushR = 0;
  const top = h('div', { class: 'me-top' }, h('span', { class: 'ttl', text: '✏️ Edit parts: ' + o.name }));
  const g1 = h('div', { class: 'grp' }); MODES.forEach(([k, label, key]) => { const b = h('button', { title: 'Select by ' + label.slice(2).toLowerCase() + ' (' + key + ')', onclick: () => setMode(k) }, label); modeBtns[k] = b; g1.appendChild(b); });
  const xrayBtn = h('button', { title: 'See through the model, so Box and Paint grab the back too (Alt+Z)', onclick: () => setXray(!xray) }, '👻 See-through');
  const wireBtn = h('button', { title: 'Show the little triangles the model is made of', onclick: () => setWire(!wire) }, '🕸 Triangles');
  top.append(g1, h('div', { class: 'grp' }, xrayBtn, wireBtn),
    h('button', { class: 'bad', title: 'Delete what\'s selected (X or Delete)', onclick: () => doDelete() }, '❌ Delete'),
    h('button', { title: 'Make what\'s selected its own object, e.g. a door you can open (P)', onclick: () => doSeparate() }, '✂️ Separate'),
    h('span', { class: 'sp' }),
    h('button', { title: 'Undo (Ctrl+Z)', onclick: () => undo() }, '↩'), h('button', { title: 'Redo (Ctrl+Y)', onclick: () => redo() }, '↪'),
    h('button', { onclick: () => close(false) }, 'Cancel'), h('button', { class: 'go', onclick: () => close(true) }, '✅ Done'));
  const radius = h('input', { type: 'range', min: 0.02, max: 1, step: 0.01, value: 0.15 });
  side.append(
    h('div', { class: 'h', text: 'Select' }),
    h('button', { onclick: () => selAll(1) }, '⬚ Select all (A)'), h('button', { onclick: () => selAll(0) }, '✖ Select none (Alt+A)'),
    h('button', { onclick: () => invert() }, '🔁 Invert (Ctrl+I)'), h('button', { onclick: () => grow() }, '➕ Grow (+)'),
    h('button', { onclick: () => linked() }, '🔗 Select linked (L)'),
    h('div', { class: 'h', text: 'Paint size' }), radius,
    h('div', { class: 'h', text: 'View' }),
    h('button', { onclick: () => hideSel() }, '🙈 Hide selected (H)'), h('button', { onclick: () => unhide() }, '👀 Show hidden (Alt+H)'),
    h('button', { onclick: () => frame(true) }, '🎯 Zoom to selection (.)'), h('button', { onclick: () => frame(false) }, '🏠 Zoom to whole model (Home)'),
    h('div', { class: 'h', text: 'How to' }),
    h('div', { class: 'tip', html: '<b>Click</b> a part to select it. <kbd>Shift</kbd>+click adds, <kbd>Ctrl</kbd>+click removes.<br><b>Drag</b> on empty space to turn around, <b>right-drag</b> to slide, <b>wheel</b> to zoom. <kbd>Alt</kbd>+drag always turns.<br>Door stuck to the wall? Use <b>Flat face</b> or <b>Box</b>, or <b>Paint</b> over it.<br>Can\'t reach the back? Turn on <b>See-through</b>, or <b>Hide</b> the front.<br>Press <b>Done</b> to keep it. Right-click the model › Undo all cuts brings everything back.' }));
  view.append(stat, rect, brushRing);
  back.append(top, h('div', { class: 'me-main' }, view, side));
  document.body.appendChild(back);

  /* ---------- 3D view ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.tabIndex = 0; view.prepend(cv);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a2233');
  scene.add(new THREE.HemisphereLight(0xffffff, 0x554466, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 5000);
  scene.add(root);
  const selMat = new THREE.MeshBasicMaterial({ color: SEL_COL, transparent: true, opacity: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  const wireMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 });
  for (const P of parts) {
    P.overlay = new THREE.Mesh(new THREE.BufferGeometry(), selMat); P.overlay.matrixAutoUpdate = false; P.overlay.matrix.copy(P.mesh.matrixWorld); P.overlay.renderOrder = 5; P.overlay.raycast = () => {};
    scene.add(P.overlay);
  }
  const box0 = new THREE.Box3().setFromObject(root), size0 = box0.getSize(new THREE.Vector3()), R0 = Math.max(size0.x, size0.y, size0.z) || 1;
  const grid = new THREE.GridHelper(R0 * 3, 30, 0x666677, 0x3a3344); grid.position.y = box0.min.y; scene.add(grid);
  radius.value = String(Math.round(R0 * 0.06 * 100) / 100); radius.max = String(Math.max(1, R0 * 0.4)); radius.min = String(R0 * 0.005); radius.step = String(R0 / 500);
  const camS = { target: box0.getCenter(new THREE.Vector3()), yaw: 0.7, pitch: 0.35, dist: R0 * 1.8 };
  const camUpdate = () => {
    const cp = Math.cos(camS.pitch);
    camera.position.set(camS.target.x + Math.sin(camS.yaw) * cp * camS.dist, camS.target.y + Math.sin(camS.pitch) * camS.dist, camS.target.z + Math.cos(camS.yaw) * cp * camS.dist);
    camera.lookAt(camS.target); camera.near = Math.max(0.001, camS.dist / 2000); camera.far = camS.dist * 50 + R0 * 10; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    sun.position.copy(camera.position).add(new THREE.Vector3(R0, R0 * 2, R0)); dirty = true;
  };
  let dirty = true;

  /* ---------- drawing what's left and what's picked ---------- */
  const live = (P, t) => !P.gone[t] && !P.del[t] && !P.sep[t] && !P.hid[t];
  const rebuild = () => {
    for (const P of parts) {
      const g = P.geo, groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: P.n * 3, materialIndex: 0 }];
      const idx = [], map = [], ng = [];
      for (const gr of groups) { const st = idx.length; for (let i = gr.start; i + 2 < Math.min(P.n * 3, gr.start + gr.count); i += 3) { const t = i / 3; if (!live(P, t)) continue; idx.push(P.at(i), P.at(i + 1), P.at(i + 2)); map.push(t); } if (idx.length > st) ng.push({ start: st, count: idx.length - st, materialIndex: gr.materialIndex }); }
      const geo = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) geo.setAttribute(k, g.attributes[k]);
      geo.setIndex(idx); if (g.groups && g.groups.length) ng.forEach(x => geo.addGroup(x.start, x.count, x.materialIndex));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      if (P.disp && P.disp !== g) P.disp.dispose(); P.disp = geo; P.map = map; P.mesh.geometry = geo;
      if (P.wire) { P.wire.geometry.dispose(); P.wire.removeFromParent(); P.wire = null; }
      if (wire && idx.length < 600000) { P.wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), wireMat); P.wire.matrixAutoUpdate = false; P.wire.matrix.copy(P.mesh.matrixWorld); P.wire.raycast = () => {}; scene.add(P.wire); }
    }
    for (const P of parts) for (let t = 0; t < P.n; t++) if (!live(P, t)) P.sel[t] = 0;
    drawSel();
  };
  const drawSel = () => {
    let n = 0, left = 0;
    for (const P of parts) {
      const idx = []; for (let t = 0; t < P.n; t++) { if (live(P, t)) left++; if (P.sel[t]) { idx.push(P.at(3 * t), P.at(3 * t + 1), P.at(3 * t + 2)); n++; } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', P.geo.attributes.position); geo.setIndex(idx); geo.computeBoundingSphere();
      P.overlay.geometry.dispose(); P.overlay.geometry = geo;
    }
    const seps = pieces.length, dl = parts.reduce((s, P) => s + P.del.reduce((a, b) => a + b, 0), 0);
    stat.textContent = (n ? `${n.toLocaleString()} triangle${n === 1 ? '' : 's'} selected · ` : 'Nothing selected · ') + `${left.toLocaleString()} showing` + (dl ? ` · ${dl.toLocaleString()} deleted` : '') + (seps ? ` · ${seps} separated` : '');
    dirty = true;
  };

  /* ---------- undo ---------- */
  const pieces = []; // [{ name }] — piece k is P.sep === k+1
  const snap = () => ({ p: parts.map(P => ({ del: P.del.slice(), sep: P.sep.slice(), hid: P.hid.slice(), sel: P.sel.slice() })), n: pieces.length });
  const restore = s => { parts.forEach((P, i) => { P.del.set(s.p[i].del); P.sep.set(s.p[i].sep); P.hid.set(s.p[i].hid); P.sel.set(s.p[i].sel); }); pieces.length = s.n; rebuild(); };
  const undos = [], redos = [];
  const save = () => { undos.push(snap()); if (undos.length > 60) undos.shift(); redos.length = 0; };
  const undo = () => { if (!undos.length) return; redos.push(snap()); restore(undos.pop()); };
  const redo = () => { if (!redos.length) return; undos.push(snap()); restore(redos.pop()); };

  /* ---------- selecting ---------- */
  const anySel = () => parts.some(P => P.sel.some(x => x));
  const apply = (P, list, how) => { for (const t of list) if (live(P, t)) P.sel[t] = how === 'sub' ? 0 : 1; };
  const clearSel = () => parts.forEach(P => P.sel.fill(0));
  const howOf = e => e.ctrlKey || e.metaKey ? 'sub' : e.shiftKey ? 'add' : 'set';
  const selAll = v => { save(); for (const P of parts) for (let t = 0; t < P.n; t++) P.sel[t] = v && live(P, t) ? 1 : 0; drawSel(); };
  const invert = () => { save(); for (const P of parts) for (let t = 0; t < P.n; t++) P.sel[t] = live(P, t) && !P.sel[t] ? 1 : 0; drawSel(); };
  const grow = () => { save(); for (const P of parts) { const add = []; for (let t = 0; t < P.n; t++) if (P.sel[t]) neighbours(P, t, false, u => add.push(u)); apply(P, add, 'add'); } drawSel(); };
  const flood = (P, t0, ok) => { const out = [t0], seen = new Uint8Array(P.n); seen[t0] = 1; for (let i = 0; i < out.length; i++) neighbours(P, out[i], true, u => { if (!seen[u] && live(P, u) && ok(u)) { seen[u] = 1; out.push(u); } }); return out; };
  const pieceOf = (P, t) => flood(P, t, () => true);
  const flatOf = (P, t) => { const nx = P.N[3 * t], ny = P.N[3 * t + 1], nz = P.N[3 * t + 2]; return flood(P, t, u => P.N[3 * u] * nx + P.N[3 * u + 1] * ny + P.N[3 * u + 2] * nz > 0.995); };
  const linked = () => { save(); for (const P of parts) { const seeds = []; for (let t = 0; t < P.n; t++) if (P.sel[t]) seeds.push(t); const seen = new Uint8Array(P.n); for (const s of seeds) if (!seen[s]) for (const u of pieceOf(P, s)) { seen[u] = 1; P.sel[u] = 1; } } drawSel(); };
  const ray = new THREE.Raycaster();
  const ndc = e => { const r = cv.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const hitAt = e => { ray.setFromCamera(ndc(e), camera); const hs = ray.intersectObjects(parts.map(P => P.mesh), false); for (const x of hs) { const P = parts.find(p => p.mesh === x.object); if (P && x.faceIndex != null && P.map[x.faceIndex] !== undefined) return { P, t: P.map[x.faceIndex], point: x.point }; } return null; };
  const facing = (P, t) => { if (xray) return true; const cx = camera.position.x - P.C[3 * t], cy = camera.position.y - P.C[3 * t + 1], cz = camera.position.z - P.C[3 * t + 2]; const d = cx * P.N[3 * t] + cy * P.N[3 * t + 1] + cz * P.N[3 * t + 2]; return d > 0; };
  const clickPick = e => {
    const hit = hitAt(e), how = howOf(e);
    save();
    if (how === 'set') clearSel();
    if (!hit) { drawSel(); return; }
    const list = mode === 'tri' ? [hit.t] : mode === 'flat' ? flatOf(hit.P, hit.t) : pieceOf(hit.P, hit.t);
    if (how === 'set' || how === 'add') apply(hit.P, list, 'add'); else apply(hit.P, list, 'sub');
    drawSel();
  };
  const paintAt = (e, how) => {
    const hit = hitAt(e); if (!hit) return; const r = +radius.value, r2 = r * r, p = hit.point;
    for (const P of parts) for (let t = 0; t < P.n; t++) { if (!live(P, t)) continue; const dx = P.C[3 * t] - p.x, dy = P.C[3 * t + 1] - p.y, dz = P.C[3 * t + 2] - p.z; if (dx * dx + dy * dy + dz * dz <= r2 && facing(P, t)) P.sel[t] = how === 'sub' ? 0 : 1; }
    drawSel();
  };
  const boxPick = (x0, y0, x1, y1, how) => {
    const r = cv.getBoundingClientRect(), v = new THREE.Vector3();
    const lx = Math.min(x0, x1) - r.left, hx = Math.max(x0, x1) - r.left, ly = Math.min(y0, y1) - r.top, hy = Math.max(y0, y1) - r.top;
    if (how === 'set') clearSel();
    for (const P of parts) for (let t = 0; t < P.n; t++) {
      if (!live(P, t)) continue; v.set(P.C[3 * t], P.C[3 * t + 1], P.C[3 * t + 2]).project(camera); if (v.z > 1 || v.z < -1) continue;
      const sx = (v.x + 1) / 2 * r.width, sy = (1 - v.y) / 2 * r.height;
      if (sx >= lx && sx <= hx && sy >= ly && sy <= hy && facing(P, t)) P.sel[t] = how === 'sub' ? 0 : 1;
    }
    drawSel();
  };
  const showRing = e => {
    if (mode !== 'brush') { brushRing.style.display = 'none'; return; }
    const hit = hitAt(e), r = cv.getBoundingClientRect(); if (!hit) { brushRing.style.display = 'none'; return; }
    // how big the paint ball looks on screen
    const a = hit.point.clone().project(camera), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(+radius.value), b = hit.point.clone().add(right).project(camera);
    const px = Math.abs(b.x - a.x) / 2 * r.width;
    Object.assign(brushRing.style, { display: 'block', left: (e.clientX - r.left) + 'px', top: (e.clientY - r.top) + 'px', width: px * 2 + 'px', height: px * 2 + 'px' });
  };

  /* ---------- deleting, separating, hiding ---------- */
  const doDelete = () => {
    if (!anySel()) return ed.toast('Select something first: click a part of the model.', true);
    save(); for (const P of parts) for (let t = 0; t < P.n; t++) if (P.sel[t]) { P.del[t] = 1; P.sel[t] = 0; } rebuild();
  };
  const doSeparate = () => {
    if (!anySel()) return ed.toast('Select something first, then press Separate to make it its own object.', true);
    save(); pieces.push({}); const k = pieces.length;
    for (const P of parts) for (let t = 0; t < P.n; t++) if (P.sel[t]) { P.sep[t] = k; P.sel[t] = 0; }
    rebuild(); ed.toast('Separated! It becomes its own object when you press Done.');
  };
  const hideSel = () => { if (!anySel()) return; save(); for (const P of parts) for (let t = 0; t < P.n; t++) if (P.sel[t]) { P.hid[t] = 1; P.sel[t] = 0; } rebuild(); };
  const unhide = () => { save(); parts.forEach(P => P.hid.fill(0)); rebuild(); };
  const frame = onlySel => {
    const b = new THREE.Box3(), v = new THREE.Vector3();
    for (const P of parts) for (let t = 0; t < P.n; t++) if (onlySel ? P.sel[t] : live(P, t)) b.expandByPoint(v.set(P.C[3 * t], P.C[3 * t + 1], P.C[3 * t + 2]));
    if (b.isEmpty()) return; const s = b.getSize(v); camS.target.copy(b.getCenter(new THREE.Vector3())); camS.dist = Math.max(R0 * 0.05, Math.max(s.x, s.y, s.z) * 1.8 + R0 * 0.05); camUpdate();
  };
  const setMode = k => { mode = k; Object.entries(modeBtns).forEach(([n, b]) => b.classList.toggle('on', n === k)); brushRing.style.display = 'none'; cv.style.cursor = k === 'box' ? 'crosshair' : k === 'brush' ? 'none' : 'default'; };
  const setXray = on => { xray = on; xrayBtn.classList.toggle('on', on); for (const P of parts) for (const m of P.mats) { m.transparent = on ? true : m.userData.wasT; m.opacity = on ? 0.3 * m.userData.wasO : m.userData.wasO; m.depthWrite = !on; m.needsUpdate = true; } selMat.depthTest = !on; dirty = true; };
  const setWire = on => { wire = on; wireBtn.classList.toggle('on', on); rebuild(); };
  parts.forEach(P => P.mats.forEach(m => { m.userData.wasT = m.transparent; m.userData.wasO = m.opacity; }));

  /* ---------- mouse ---------- */
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    cv.focus(); cv.setPointerCapture(e.pointerId);
    const how = howOf(e);
    if (e.button === 0 && !e.altKey && mode === 'box') drag = { kind: 'box', x: e.clientX, y: e.clientY, how };
    else if (e.button === 0 && !e.altKey && mode === 'brush') { save(); drag = { kind: 'paint', how: how === 'sub' ? 'sub' : 'add' }; paintAt(e, drag.how); }
    else if (e.button === 2 || (e.button === 0 && e.shiftKey && e.altKey)) drag = { kind: 'pan', x: e.clientX, y: e.clientY };
    else drag = { kind: e.button === 0 && !e.altKey ? 'maybe' : 'orbit', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, e };
  });
  cv.addEventListener('pointermove', e => {
    showRing(e);
    if (!drag) return;
    if (drag.kind === 'box') { const r = cv.getBoundingClientRect(); Object.assign(rect.style, { display: 'block', left: Math.min(drag.x, e.clientX) - r.left + 'px', top: Math.min(drag.y, e.clientY) - r.top + 'px', width: Math.abs(e.clientX - drag.x) + 'px', height: Math.abs(e.clientY - drag.y) + 'px' }); return; }
    if (drag.kind === 'paint') { paintAt(e, drag.how); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.kind === 'maybe' && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 4) drag.kind = 'orbit';
    if (drag.kind === 'orbit') { camS.yaw -= dx * 0.008; camS.pitch = Math.max(-1.55, Math.min(1.55, camS.pitch + dy * 0.008)); camUpdate(); }
    else if (drag.kind === 'pan') { const k = camS.dist * 0.0018, rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1); camS.target.addScaledVector(rt, -dx * k).addScaledVector(up, dy * k); camUpdate(); }
  });
  const up = e => {
    if (!drag) return; const d = drag; drag = null;
    if (d.kind === 'box') { rect.style.display = 'none'; if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 4) { clickPick(e); return; } save(); boxPick(d.x, d.y, e.clientX, e.clientY, d.how); }
    else if (d.kind === 'maybe') clickPick(e);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; rect.style.display = 'none'; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerleave', () => { brushRing.style.display = 'none'; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'brush' && (e.ctrlKey || e.shiftKey)) { radius.value = String(+radius.value * Math.pow(1.0015, -e.deltaY)); showRing(e); return; } camS.dist = Math.max(R0 * 0.01, Math.min(R0 * 40, camS.dist * Math.pow(1.0015, e.deltaY))); camUpdate(); }, { passive: false });

  /* ---------- keys (the main editor doesn't hear them while this is open) ---------- */
  const onKey = e => {
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && t.type !== 'range') return;
    e.stopImmediatePropagation();
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    let done = true;
    if (ctrl && k === 'z') e.shiftKey ? redo() : undo();
    else if (ctrl && k === 'y') redo();
    else if (ctrl && k === 'i') invert();
    else if (e.altKey && k === 'a') selAll(0);
    else if (e.altKey && k === 'h') unhide();
    else if (e.altKey && k === 'z') setXray(!xray);
    else if (ctrl) done = false;
    else if (k === '1') setMode('piece'); else if (k === '2') setMode('flat'); else if (k === '3') setMode('tri'); else if (k === '4') setMode('brush'); else if (k === 'b') setMode('box');
    else if (k === 'a') selAll(1);
    else if (k === 'x' || k === 'delete' || k === 'backspace') doDelete();
    else if (k === 'p') doSeparate();
    else if (k === 'h') hideSel();
    else if (k === 'l') linked();
    else if (k === '+' || k === '=') grow();
    else if (k === '.') frame(true); else if (k === 'home') frame(false);
    else if (k === 'escape') close(false);
    else if (k === 'enter') close(true);
    else done = false;
    if (done) e.preventDefault();
  };
  window.addEventListener('keydown', onKey, true);
  const onKeyUp = e => { const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return; e.stopImmediatePropagation(); };
  window.addEventListener('keyup', onKeyUp, true);

  /* ---------- loop ---------- */
  let alive = true;
  const resize = () => { const w = view.clientWidth || 800, hh = view.clientHeight || 600; renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); dirty = true; };
  const ro = new ResizeObserver(resize); ro.observe(view);
  const loop = () => { if (!alive) return; requestAnimationFrame(loop); if (dirty) { dirty = false; renderer.render(scene, camera); } };
  setMode('piece'); rebuild(); resize(); camUpdate(); loop();
  ME._last = { parts, pieces, setMode, doDelete, doSeparate, clickPick, boxPick, selAll, camS, camUpdate, close: ok => close(ok), hitAt, camera, cv };

  /* ---------- closing: turn the edits into cut tokens ---------- */
  const tokOf = test => { const out = []; for (const P of parts) { const list = []; for (let t = 0; t < P.n; t++) if (test(P, t)) list.push(t); if (list.length) out.push(`f(${P.path}|${ranges(list)})`); } return out.join('+'); };
  async function close(ok) {
    if (ok) {
      const delTok = tokOf((P, t) => P.del[t] && !P.gone[t]);
      const sepToks = pieces.map((_, i) => tokOf((P, t) => P.sep[t] === i + 1)).filter(Boolean);
      if (delTok || sepToks.length) finish(delTok, sepToks);
      else ed.toast('No changes made.');
    } else if (undos.length && !(await ed.confirmBox('Throw away your changes?', 'Nothing you did in the parts editor will be kept.', 'Throw away'))) return;
    alive = false; ro.disconnect();
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true);
    for (const P of parts) { if (P.disp) P.disp.dispose(); P.overlay.geometry.dispose(); if (P.wire) P.wire.geometry.dispose(); P.mats.forEach(m => m.dispose()); }
    selMat.dispose(); wireMat.dispose(); renderer.dispose(); back.remove();
  }
  function finish(delTok, sepToks) {
    const r3 = v => Math.round(v * 1000) / 1000;
    const oldId = String(info.mr.model), oldPt = A().modelSync(oldId);
    const oldC = oldPt && oldPt.partCenter ? oldPt.partCenter.clone() : null;
    const removed = info.removed.concat(delTok ? [delTok] : [], sepToks);
    const newId = info.piece ? info.base + '::' + info.main + '!' + removed.join(',') : info.base + '::-' + removed.join(',');
    // a piece is centred on itself: keep it where it was when its middle moves
    const newPt = A().modelSync(newId);
    info.mr.model = newId;
    if (info.piece && oldC && newPt && newPt.partCenter) {
      const d = newPt.partCenter.clone().sub(oldC), t = o.transform, D = Math.PI / 180, r = t.rotation || [0, 0, 0];
      d.multiply(new THREE.Vector3().fromArray((t.scale || [1, 1, 1]).map(Number))).applyEuler(new THREE.Euler(r[0] * D, r[1] * D, r[2] * D, 'YXZ'));
      t.position = (t.position || [0, 0, 0]).map((v, i) => r3(+v + d.getComponent(i)));
    }
    // separated bits: new objects inside this one, in the same place
    const made = [], myC = info.piece ? (newPt && newPt.partCenter ? newPt.partCenter : oldC) : null;
    sepToks.forEach((tok, i) => {
      const id = info.base + '::' + tok + (info.removed.length ? '!' + info.removed.join(',') : '');
      const pt = A().modelSync(id); if (!pt) return;
      const c = Fizz.newObject(ed.uniqueName('Part ' + (i + 1)), [{ type: 'MeshRenderer', shape: 'model', model: id, color: info.mr.color || '#ffffff' }, { type: 'Collider', shape: 'box' }]);
      const pc = (pt.partCenter || new THREE.Vector3()).clone(); if (myC) pc.sub(myC);
      c.transform.position = [pc.x, pc.y, pc.z].map(r3); c.parent = o.id; ed.insertList([c], o.id, { keepPos: true }); made.push(c);
    });
    const col = (o.components || []).find(c => c.type === 'Collider'), rb = (o.components || []).find(c => c.type === 'Rigidbody');
    if (col && !rb && col.shape !== 'mesh' && !info.piece) col.shape = 'mesh';
    ed.refreshNode(o); ed.renderAll(); ed.commit();
    if (made.length) { ed.select(made[0].id); ed.toast(`Done! ${made.length === 1 ? '"' + made[0].name + '" is' : made.length + ' parts are'} now separate. Add a Door component to make it open. Right-click "${o.name}" › Undo all cuts to put it back.`); }
    else ed.toast(`Done! Removed from "${o.name}". Right-click it › Undo all cuts to put everything back.`);
  }
};
})();
