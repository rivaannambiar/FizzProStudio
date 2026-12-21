/*!
 * Fizz Studio — editor tools, part 5
 * ⌨️ Command palette (Ctrl+K), 🔍 find & replace in every script, 🔖 camera bookmarks,
 * 🗒️ sticky notes in the scene, 📊 project stats, ✅ TODO list.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T5 = Fizz.Tools5 = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** a dialog: dlg(title, content, [{label, primary, danger, action}]) → { close } */
function dlg(title, content, buttons) {
  const h = ED().h; const back = h('div', { class: 'modal-back' });
  const close = () => back.remove();
  const m = h('div', { class: 'modal', role: 'dialog', style: { maxWidth: '640px', width: 'min(640px,94vw)' } }, h('h3', { text: title }), content,
    h('div', { class: 'row-btns' }, (buttons || [{ label: 'Close' }]).map(b => h('button', { class: 'btn ' + (b.primary ? 'primary' : '') + (b.danger ? ' danger' : ''), text: b.label, onclick: () => { close(); if (b.action) b.action(); } }))));
  back.appendChild(m); back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  document.body.appendChild(back); return { close };
}
function css() {
  if (document.getElementById('fz-t5css')) return;
  const st = document.createElement('style'); st.id = 'fz-t5css';
  st.textContent = `.t5-pal{position:fixed;left:50%;top:12%;transform:translateX(-50%);width:min(620px,92vw);background:#1d1424;border:2px solid #ffffff22;border-radius:16px;box-shadow:0 20px 60px #000a;z-index:9999;overflow:hidden;font:700 14px Nunito,sans-serif;color:#fff}
.t5-pal input{width:100%;box-sizing:border-box;background:#0000;border:0;border-bottom:1px solid #ffffff18;color:#fff;font:800 18px Nunito,sans-serif;padding:14px 16px;outline:none}
.t5-pal .list{max-height:52vh;overflow:auto;padding:6px}.t5-pal .it{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer}.t5-pal .it.on{background:#ff6fb533}
.t5-pal .it .k{font-size:11px;opacity:.6;margin-left:auto;white-space:nowrap}.t5-pal .it small{display:block;opacity:.6;font-weight:600;font-size:12px}.t5-pal .it .em{width:22px;text-align:center}
.t5-pal mark{background:#ffd23f55;color:inherit;border-radius:3px}.t5-pal .foot{padding:6px 12px;font-size:11.5px;opacity:.55;border-top:1px solid #ffffff12}
.t5-back{position:fixed;inset:0;background:#0006;z-index:9998}
.t5-res{max-height:50vh;overflow:auto;margin-top:8px}.t5-res .sc{font:800 13px Nunito,sans-serif;margin:10px 0 4px;opacity:.85}.t5-res .ln{display:grid;grid-template-columns:42px 1fr;gap:6px;padding:4px 8px;border-radius:8px;cursor:pointer;font:500 12.5px "JetBrains Mono",monospace;white-space:pre;overflow:hidden;text-overflow:ellipsis}.t5-res .ln:hover{background:#ffffff10}.t5-res .ln b{opacity:.5;text-align:right}
.t5-row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}.t5-row input[type=text]{flex:1;min-width:120px}
.t5-notes{position:absolute;inset:0;pointer-events:none;z-index:6;overflow:hidden}.t5-note{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;min-width:90px;max-width:200px;padding:7px 9px 9px;border-radius:4px 4px 12px 4px;box-shadow:0 4px 14px #0007;font:700 12.5px Nunito,sans-serif;color:#222;cursor:pointer;white-space:pre-wrap;word-break:break-word}
.t5-note:after{content:'';position:absolute;left:50%;bottom:-7px;width:2px;height:7px;background:#0005}.t5-note .x{position:absolute;right:3px;top:0;opacity:.45;font-size:13px}
.t5-stat{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin:8px 0}.t5-stat div{background:#ffffff0a;border-radius:12px;padding:10px;text-align:center}.t5-stat b{display:block;font:900 22px Nunito,sans-serif}.t5-stat small{opacity:.7}
.t5-bar{display:grid;grid-template-columns:150px 1fr 60px;gap:8px;align-items:center;font:700 12.5px Nunito,sans-serif;margin:4px 0}.t5-bar i{display:block;height:9px;border-radius:5px;background:linear-gradient(90deg,#ff6fb5,#ffd23f)}
.t5-todo{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:7px 9px;border-radius:10px;background:#ffffff08;margin:5px 0;font:700 13px Nunito,sans-serif}.t5-todo small{opacity:.6;display:block;font-weight:600}`;
  document.head.appendChild(st);
}

/* ===================================================== ⌨️ Command palette */
// fuzzy: letters in order; bonus for word starts and for a match at the start
function fuzzy(q, text) {
  if (!q) return { score: 0, marks: [] };
  const t = text.toLowerCase(); q = q.toLowerCase();
  const at = t.indexOf(q); if (at >= 0) return { score: 100 - at - t.length * 0.1, marks: [[at, at + q.length]] };
  let i = 0, score = 0, last = -2; const marks = [];
  for (let j = 0; j < t.length && i < q.length; j++) if (t[j] === q[i]) { score += (j === last + 1 ? 3 : 1) + (j === 0 || /\W/.test(t[j - 1]) ? 4 : 0); marks.push([j, j + 1]); last = j; i++; }
  return i === q.length ? { score: score - t.length * 0.05, marks } : null;
}
const hl = (text, marks) => { let out = '', k = 0; for (const [a, b] of marks) { out += esc(text.slice(k, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; k = b; } return out + esc(text.slice(k)); };

/** everything you can do, as a flat list */
function commands() {
  const fs = FS(), ed = ED(), S = fs.S, out = [];
  const add = (em, label, desc, run, kind, key) => out.push({ em, label, desc: desc || '', run, kind: kind || 'Do', key });
  // the big actions
  add('▶️', S.playing ? 'Stop playing' : 'Play the game', 'Test your game', () => (S.playing ? fs.stopPlay() : fs.startPlay()), 'Do', 'Ctrl+P');
  add('💾', 'Save now', '', () => { fs.autosave(); ed.toast('Saved'); }, 'Do', 'Ctrl+S');
  add('↩️', 'Undo', '', fs.undo, 'Do', 'Ctrl+Z'); add('↪️', 'Redo', '', fs.redo, 'Do', 'Ctrl+Y');
  if (S.sel) { add('📄', 'Duplicate selected', '', ed.duplicateSelected, 'Do', 'Ctrl+D'); add('🗑', 'Delete selected', '', ed.deleteSelected, 'Do', 'Del'); add('🎯', 'Focus on selected', '', ed.focusSelected, 'Do', 'F'); }
  add('🔍', 'Find & replace in all scripts', 'Search every script at once', () => T5.findAll(), 'Tool', 'Ctrl+Shift+F');
  add('🔖', 'Bookmarks', 'Save and jump to camera spots', () => T5.bookmarks(), 'Tool');
  add('🔖', 'Bookmark this view', 'Remember where the camera is', () => T5.addBookmark(), 'Tool');
  add('🗒️', 'Add sticky note here', 'A note in the scene (players never see it)', () => T5.addNote(), 'Tool');
  add('🗒️', (T5.notesHidden ? 'Show' : 'Hide') + ' sticky notes', '', () => { T5.notesHidden = !T5.notesHidden; }, 'Tool');
  add('📊', 'Project stats', 'Objects, scripts, lines of code…', () => T5.stats(), 'Tool');
  add('✅', 'TODO list', 'Every # TODO in your scripts and notes', () => T5.todos(), 'Tool');
  if (Fizz.Tools4) { add('🕒', 'Version history', 'Go back to an earlier version', () => Fizz.Tools4.versions(), 'Tool'); }
  for (const x of (Fizz.Tools5Extra || [])) try { for (const c of x()) out.push(c); } catch (e) { /* a broken extra */ }
  // every menu item in the editor
  const walk = (items, path) => { for (const it of items || []) { if (!it || it.sep || !it.label) continue; if (it.action && !it.disabled) add('•', it.label, path + (it.desc ? ' · ' + it.desc : ''), it.action, 'Menu', it.shortcut); if (it.sub) walk(typeof it.sub === 'function' ? it.sub() : it.sub, path + ' › ' + it.label); } };
  try { const M = ed.MENUS; for (const k of Object.keys(M)) walk(M[k](), k[0].toUpperCase() + k.slice(1)); } catch (e) { /* menus changed */ }
  try { walk(ed.addMenuItems(null), 'Add'); } catch (e) { /* ok */ }
  // jump to things
  for (const s of S.project.scripts) add('📜', 'Open script: ' + s.name, (s.code.split('\n').length) + ' lines', () => fs.openScript(s.id), 'Script');
  for (const sc of S.project.scenes) if (sc.id !== S.sceneId) add('🎬', 'Go to scene: ' + sc.name, '', () => ed.switchScene(sc.id), 'Scene');
  for (const b of (S.project.bookmarks || [])) add('🔖', 'Jump to: ' + b.name, 'Bookmark', () => T5.goBookmark(b), 'Bookmark');
  for (const o of ed.objs()) add('🧊', o.name, 'Select it' + (o.tag ? ' · tag ' + o.tag : ''), () => { fs.select(o.id); ed.focusSelected(); }, 'Object');
  return out;
}
T5.palette = function () {
  css(); if (document.querySelector('.t5-pal')) return;
  const back = document.createElement('div'); back.className = 't5-back';
  const box = document.createElement('div'); box.className = 't5-pal';
  box.innerHTML = '<input placeholder="Type a command, an object or a script…  (try: play, find, add cube, janitor)"><div class="list"></div><div class="foot">↑↓ to move · Enter to do it · Esc to close · Ctrl+K opens this anytime</div>';
  document.body.append(back, box);
  const inp = box.querySelector('input'), list = box.querySelector('.list');
  const all = commands(); let shown = [], on = 0;
  const recent = JSON.parse(localStorage.getItem('fizz.palRecent') || '[]');
  const draw = () => {
    const q = inp.value.trim();
    if (!q) shown = all.filter(c => c.kind !== 'Object').map(c => ({ c, m: { score: (recent.indexOf(c.label) >= 0 ? 100 - recent.indexOf(c.label) : 0) + (c.kind === 'Do' ? 5 : c.kind === 'Tool' ? 4 : 0), marks: [] } })).sort((a, b) => b.m.score - a.m.score).slice(0, 40);
    else shown = all.map(c => ({ c, m: fuzzy(q, c.label) })).filter(x => x.m).sort((a, b) => b.m.score - a.m.score).slice(0, 60);
    on = Math.min(on, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length ? '' : '<div style="padding:12px;opacity:.6">Nothing found</div>';
    shown.forEach((x, i) => { const d = document.createElement('div'); d.className = 'it' + (i === on ? ' on' : ''); d.innerHTML = `<span class="em">${x.c.em}</span><div>${hl(x.c.label, x.m.marks)}<small>${esc(x.c.kind)}${x.c.desc ? ' · ' + esc(x.c.desc) : ''}</small></div>${x.c.key ? `<span class="k">${esc(x.c.key)}</span>` : ''}`; d.onmouseenter = () => { on = i; mark(); }; d.onclick = () => run(i); list.appendChild(d); });
  };
  const mark = () => [...list.children].forEach((d, i) => d.classList.toggle('on', i === on));
  const close = () => { back.remove(); box.remove(); };
  const run = i => { const x = shown[i]; if (!x) return; close(); const r = recent.filter(l => l !== x.c.label); r.unshift(x.c.label); localStorage.setItem('fizz.palRecent', JSON.stringify(r.slice(0, 12))); try { x.c.run(); } catch (e) { console.error(e); } };
  inp.addEventListener('input', () => { on = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); on = Math.min(shown.length - 1, on + 1); mark(); list.children[on] && list.children[on].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); on = Math.max(0, on - 1); mark(); list.children[on] && list.children[on].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); run(on); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    e.stopPropagation();
  });
  back.onclick = close; draw(); setTimeout(() => inp.focus(), 0);
};
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (!FS() || !FS().S || !FS().S.project) return;
  if (mod && (k === 'k' || (e.shiftKey && k === 'p'))) { e.preventDefault(); e.stopPropagation(); T5.palette(); }
  else if (mod && e.shiftKey && k === 'f') { e.preventDefault(); e.stopPropagation(); T5.findAll(); }
}, true);

/* ===================================================== 🔍 Find & replace in every script */
T5.findAll = function (preset) {
  css(); const fs = FS(), ed = ED(), h = ed.h, S = fs.S;
  const q = h('input', { type: 'text', placeholder: 'Find… (in every script)', value: preset || '' }), r = h('input', { type: 'text', placeholder: 'Replace with… (optional)' });
  const cs = h('input', { type: 'checkbox' }), ww = h('input', { type: 'checkbox' }), rx = h('input', { type: 'checkbox' });
  const res = h('div', { class: 't5-res' }), info = h('div', { style: { fontSize: '12.5px', opacity: '.75', marginTop: '6px' } });
  const pattern = () => { const t = q.value; if (!t) return null; try { let src = rx.checked ? t : t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (ww.checked) src = '\\b' + src + '\\b'; return new RegExp(src, cs.checked ? 'g' : 'gi'); } catch (e) { return null; } };
  const search = () => {
    res.innerHTML = ''; const re = pattern(); if (!re) { info.textContent = q.value ? 'That pattern has a mistake' : 'Type something to find'; return; }
    let n = 0, files = 0;
    for (const s of S.project.scripts) {
      const lines = String(s.code || '').split('\n'), hits = [];
      lines.forEach((ln, i) => { re.lastIndex = 0; if (re.test(ln)) hits.push(i); });
      if (!hits.length) continue; files++; n += hits.length;
      res.appendChild(h('div', { class: 'sc' }, '📜 ' + s.name + ' (' + hits.length + ')'));
      for (const i of hits.slice(0, 200)) { const row = h('div', { class: 'ln' }, h('b', { text: String(i + 1) }), h('span')); re.lastIndex = 0; row.lastChild.innerHTML = esc(lines[i].trim()).replace(new RegExp(re.source.replace(/\\b/g, ''), re.flags), m => '<mark style="background:#ffd23f55;color:inherit">' + m + '</mark>'); row.onclick = () => { m.close(); fs.openScript(s.id, i + 1); }; res.appendChild(row); }
    }
    // object and part names too
    const objHits = ed.objs().filter(o => { re.lastIndex = 0; return re.test(o.name); });
    if (objHits.length) { res.appendChild(h('div', { class: 'sc' }, '🧊 Objects named like that (' + objHits.length + ')')); for (const o of objHits.slice(0, 50)) { const row = h('div', { class: 'ln' }, h('b', { text: '' }), h('span', { text: o.name })); row.onclick = () => { m.close(); fs.select(o.id); ed.focusSelected(); }; res.appendChild(row); } }
    info.textContent = n ? `${n} match${n === 1 ? '' : 'es'} in ${files} script${files === 1 ? '' : 's'}` + (objHits.length ? ` and ${objHits.length} object name${objHits.length === 1 ? '' : 's'}` : '') : (objHits.length ? `${objHits.length} object name${objHits.length === 1 ? '' : 's'}` : 'Not found anywhere');
  };
  const replaceAll = () => {
    const re = pattern(); if (!re) return; let n = 0;
    for (const s of S.project.scripts) { const before = s.code; s.code = String(s.code || '').replace(re, (...a) => { n++; return rx.checked ? a[0].replace(new RegExp(re.source, re.flags.replace('g', '')), r.value) : r.value; }); if (s.code !== before && ed.Code) ed.Code.docs.delete(s.id); }
    if (ed.Code && ed.Code.current) ed.Code.show(ed.Code.current);
    ed.commit(); ed.toast(`Replaced ${n} time${n === 1 ? '' : 's'} (Ctrl+Z to undo)`); search();
  };
  [q, cs, ww, rx].forEach(x => x.addEventListener(x === q ? 'input' : 'change', search));
  q.addEventListener('keydown', e => { if (e.key === 'Enter') search(); e.stopPropagation(); }); r.addEventListener('keydown', e => e.stopPropagation());
  const lab = (el, t) => h('label', { style: { display: 'flex', gap: '4px', alignItems: 'center', fontSize: '12.5px' } }, el, t);
  const m = dlg('🔍 Find & replace in all scripts', h('div', {},
    h('div', { class: 't5-row' }, q), h('div', { class: 't5-row' }, r, h('button', { class: 'btn small primary', onclick: replaceAll }, 'Replace all')),
    h('div', { class: 't5-row' }, lab(cs, 'Match case'), lab(ww, 'Whole word'), lab(rx, 'Pattern (regex)')), info, res), [{ label: 'Close' }]);
  setTimeout(() => { q.focus(); q.select(); search(); }, 30);
};

/* ===================================================== 🔖 Camera bookmarks */
T5.addBookmark = function () {
  const fs = FS(), ed = ED(), V = fs.V, S = fs.S;
  ed.askText('Name this camera spot:', 'Spot ' + ((S.project.bookmarks || []).length + 1)).then(name => {
    if (!name) return; S.project.bookmarks = S.project.bookmarks || [];
    S.project.bookmarks.push({ id: 'bm' + Date.now().toString(36), name, scene: S.sceneId, pivot: V.pivot.toArray().map(v => Math.round(v * 100) / 100), yaw: V.yaw, pitch: V.pitch, dist: V.dist });
    ed.commit(); ed.toast('🔖 Saved "' + name + '": Ctrl+K and type its name to jump back');
  });
};
T5.goBookmark = function (b) {
  const fs = FS(), ed = ED(), V = fs.V;
  const go = () => { V.pivot.fromArray(b.pivot); V.yaw = b.yaw; V.pitch = b.pitch; V.dist = b.dist; ed.camUpdate(); };
  if (b.scene && b.scene !== fs.S.sceneId) { ed.switchScene(b.scene); setTimeout(go, 60); } else go();
  ed.setTab && ed.setTab('scene');
};
T5.bookmarks = function () {
  css(); const fs = FS(), ed = ED(), h = ed.h, S = fs.S; const list = h('div');
  const draw = () => {
    list.innerHTML = ''; const bs = S.project.bookmarks || [];
    if (!bs.length) list.appendChild(h('div', { class: 'empty-note', text: 'No bookmarks yet. Move the camera somewhere useful and press "Bookmark this view".' }));
    for (const b of bs) { const sc = S.project.scenes.find(x => x.id === b.scene); list.appendChild(h('div', { class: 't5-todo' }, h('span', { text: '🔖' }), h('div', {}, b.name, h('small', { text: sc ? sc.name : '' })), h('div', { style: { display: 'flex', gap: '4px' } }, h('button', { class: 'btn small primary', onclick: () => { m.close(); T5.goBookmark(b); } }, 'Go'), h('button', { class: 'btn small ghost', onclick: () => { S.project.bookmarks = bs.filter(x => x !== b); ed.commit(); draw(); } }, '✕')))); }
  };
  draw();
  const m = dlg('🔖 Camera bookmarks', h('div', {}, h('button', { class: 'btn small', onclick: () => { m.close(); T5.addBookmark(); } }, '+ Bookmark this view'), list), [{ label: 'Close' }]);
};

/* ===================================================== 🗒️ Sticky notes in the scene (editor only) */
const NOTE_COLORS = ['#ffe066', '#ffadd2', '#9be7ff', '#b9fbc0', '#ffc78a'];
const notesOf = () => { const sc = ED().scene(); return (sc.notes = sc.notes || []); };
T5.addNote = function (pos) {
  const fs = FS(), ed = ED(), V = fs.V;
  ed.askText('Your note:', '').then(text => {
    if (!text) return; const p = pos || V.pivot.toArray();
    notesOf().push({ id: 'n' + Date.now().toString(36), p: p.map(v => Math.round(v * 100) / 100), text, color: NOTE_COLORS[notesOf().length % NOTE_COLORS.length] });
    ed.commit(); ed.toast('🗒️ Note added (only you see it, never players). Click it to edit.');
  });
};
function editNote(n) {
  const ed = ED(), h = ed.h; const ta = h('textarea', { rows: 4, style: { width: '100%' } }); ta.value = n.text;
  const sw = h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, ...NOTE_COLORS.map(c => h('button', { style: { width: '26px', height: '26px', borderRadius: '50%', background: c, border: n.color === c ? '3px solid #fff' : '2px solid #0003' }, onclick: () => { n.color = c; ed.commit(); m.close(); editNote(n); } })));
  const m = dlg('🗒️ Sticky note', h('div', {}, ta, sw), [{ label: 'Delete', danger: true, action: () => { const l = notesOf(); l.splice(l.indexOf(n), 1); ed.commit(); } }, { label: 'Save', primary: true, action: () => { n.text = ta.value || n.text; ed.commit(); } }]);
  setTimeout(() => ta.focus(), 30);
}
let layer = null;
function drawNotes() {
  requestAnimationFrame(drawNotes);
  const fs = FS(); if (!fs || !fs.S || !fs.S.project || !fs.V || !fs.V.camera) return;
  const vp = document.getElementById('viewport'); if (!vp) return;
  if (!layer || !layer.isConnected) { css(); layer = document.createElement('div'); layer.className = 't5-notes'; vp.appendChild(layer); }
  const S = fs.S, show = !T5.notesHidden && !S.playing && S.tab === 'scene';
  const notes = show ? (ED().scene().notes || []) : [];
  layer.style.display = notes.length ? '' : 'none'; if (!notes.length) { if (layer.childElementCount) layer.innerHTML = ''; return; }
  const THREE = Fizz.libs.THREE, cam = fs.V.camera, w = vp.clientWidth, hh = vp.clientHeight;
  const key = notes.map(n => n.id + n.text + n.color).join('|');
  if (layer._key !== key) { layer._key = key; layer.innerHTML = ''; for (const n of notes) { const d = document.createElement('div'); d.className = 't5-note'; d.textContent = n.text; d.style.background = n.color; d.onclick = e => { e.stopPropagation(); editNote(n); }; d.onpointerdown = e => e.stopPropagation(); layer.appendChild(d); } }
  const v = new THREE.Vector3();
  notes.forEach((n, i) => { const d = layer.children[i]; if (!d) return; v.fromArray(n.p); v.project(cam); const vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2; d.style.display = vis ? '' : 'none'; if (vis) { d.style.left = ((v.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v.y) / 2 * hh) + 'px'; const dist = cam.position.distanceTo(new THREE.Vector3().fromArray(n.p)); d.style.opacity = dist > 80 ? '0.35' : '1'; } });
}
requestAnimationFrame(drawNotes);

/* ===================================================== 📊 Project stats */
T5.stats = function () {
  css(); const fs = FS(), ed = ED(), h = ed.h, P = fs.S.project;
  let objects = 0, parts = 0; const types = {};
  for (const sc of P.scenes) for (const o of sc.objects) { objects++; for (const c of o.components || []) { parts++; types[c.type] = (types[c.type] || 0) + 1; } }
  const scripts = P.scripts.map(s => ({ s, lines: String(s.code || '').split('\n').filter(l => l.trim() && !/^\s*#/.test(l)).length })).sort((a, b) => b.lines - a.lines);
  const lines = scripts.reduce((a, x) => a + x.lines, 0);
  const size = new Blob([JSON.stringify(P)]).size, assets = (P.assets || []).length;
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
  const tile = (n, t) => h('div', {}, h('b', { text: String(n) }), h('small', { text: t }));
  const topTypes = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 10), maxT = topTypes.length ? topTypes[0][1] : 1, maxL = scripts.length ? scripts[0].lines || 1 : 1;
  const usage = new Map(); for (const sc of P.scenes) for (const o of sc.objects) for (const c of o.components || []) if (c.type === 'Script') usage.set(c.script, (usage.get(c.script) || 0) + 1);
  const unused = P.scripts.filter(s => !usage.get(s.id));
  dlg('📊 Project stats', h('div', {},
    h('div', { class: 't5-stat' }, tile(P.scenes.length, 'scenes'), tile(objects, 'objects'), tile(parts, 'parts'), tile(P.scripts.length, 'scripts'), tile(lines, 'lines of code'), tile(assets, 'imported files'), tile(kb(size), 'project size')),
    h('div', { class: 't4-sec', style: { font: '800 12px Nunito', opacity: '.65', margin: '12px 0 4px' } }, 'BIGGEST SCRIPTS'),
    ...scripts.slice(0, 8).map(x => h('div', { class: 't5-bar', style: { cursor: 'pointer' }, onclick: () => fs.openScript(x.s.id) }, h('span', { text: x.s.name }), h('i', { style: { width: (x.lines / maxL * 100) + '%' } }), h('span', { text: x.lines + ' lines' }))),
    h('div', { style: { font: '800 12px Nunito', opacity: '.65', margin: '12px 0 4px' } }, 'MOST USED PARTS'),
    ...topTypes.map(([t, n]) => h('div', { class: 't5-bar' }, h('span', { text: t }), h('i', { style: { width: (n / maxT * 100) + '%' } }), h('span', { text: '×' + n }))),
    unused.length ? h('div', { style: { marginTop: '10px', fontSize: '12.5px', opacity: '.8' } }, '💤 Scripts not used by any object: ' + unused.map(s => s.name).join(', ')) : null), [{ label: 'Close' }]);
};

/* ===================================================== ✅ TODO list */
T5.todos = function () {
  css(); const fs = FS(), ed = ED(), h = ed.h, P = fs.S.project; const list = h('div');
  const draw = () => {
    list.innerHTML = ''; let n = 0;
    for (const s of P.scripts) String(s.code || '').split('\n').forEach((ln, i) => {
      const m = ln.match(/#\s*(TODO|FIXME|BUG|IDEA|DONE)\b:?\s*(.*)$/i); if (!m) return; n++;
      const kind = m[1].toUpperCase(), done = kind === 'DONE';
      const cb = h('input', { type: 'checkbox', checked: done ? true : null, title: done ? 'Mark as not done' : 'Mark as done' });
      cb.onchange = () => { const L = s.code.split('\n'); L[i] = L[i].replace(/#\s*(TODO|FIXME|BUG|IDEA|DONE)\b/i, cb.checked ? '# DONE' : '# TODO'); s.code = L.join('\n'); if (ed.Code) { ed.Code.docs.delete(s.id); if (ed.Code.current === s.id) ed.Code.show(s.id); } ed.commit(); draw(); };
      list.appendChild(h('div', { class: 't5-todo', style: { opacity: done ? '.55' : '1' } }, cb, h('div', { style: { cursor: 'pointer', textDecoration: done ? 'line-through' : '' }, onclick: () => { m2.close(); fs.openScript(s.id, i + 1); } }, ({ TODO: '📝 ', FIXME: '🔧 ', BUG: '🐛 ', IDEA: '💡 ', DONE: '✅ ' }[kind]) + (m[2] || kind), h('small', { text: s.name + ', line ' + (i + 1) })), h('span')));
    });
    for (const sc of P.scenes) for (const note of sc.notes || []) { n++; list.appendChild(h('div', { class: 't5-todo' }, h('span', { text: '🗒️' }), h('div', { style: { cursor: 'pointer' }, onclick: () => { m2.close(); if (sc.id !== fs.S.sceneId) ed.switchScene(sc.id); const V = fs.V; V.pivot.fromArray(note.p); V.dist = 8; ed.camUpdate(); ed.setTab('scene'); } }, note.text, h('small', { text: 'Sticky note in ' + sc.name })), h('span'))); }
    if (!n) list.appendChild(h('div', { class: 'empty-note', text: 'Nothing to do! Write  # TODO make the janitor faster  in any script (or add a sticky note) and it shows up here.' }));
  };
  draw();
  const m2 = dlg('✅ TODO list', h('div', {}, h('div', { style: { fontSize: '12.5px', opacity: '.75', marginBottom: '6px' } }, 'Write # TODO, # FIXME, # BUG or # IDEA in a script. Tick it to turn it into # DONE.'), list), [{ label: 'Close' }]);
};
})();
