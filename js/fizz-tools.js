/*!
 * Fizz Studio — studio tools
 * Cutscene editor, Dialogue editor, Paint (2D art), Workshop (build buildings and
 * shapes) and Sound Lab (record and edit voice lines). They open over the studio.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T = Fizz.Tools = Fizz.Tools || {};
const U = Fizz.Util, L = Fizz.Lang;
const ED = () => window.FizzStudio.ed;
const h = (...a) => ED().h(...a);
const icon = n => ED().icon(n);

/* ---------- a full-screen tool window ---------- */
function panel(title, ic, onClose) {
  const old = document.querySelector('.tool'); if (old && old._close) old._close();
  const el = h('div', { class: 'tool' });
  const body = h('div', { class: 'tool-body' });
  const acts = h('div', { class: 'tool-acts' });
  const close = () => { el.remove(); document.removeEventListener('keydown', esc, true); if (onClose) onClose(); };
  const esc = e => { if (e.key === 'Escape' && !(e.target.closest && e.target.closest('input,textarea,select'))) { e.stopPropagation(); close(); } };
  el._close = close;
  el.append(h('div', { class: 'tool-head' }, icon(ic), h('h2', { text: title }), acts, h('button', { class: 'btn', onclick: close }, icon('close'), 'Done')), body);
  document.body.appendChild(el);
  document.addEventListener('keydown', esc, true);
  return { el, body, acts, close };
}
const EASES = () => Object.keys(Fizz.Kit.EASE).map(e => [e, e]);
function objNames(filter) { return ED().objs().filter(o => !filter || U.comp(o, filter)).map(o => o.name); }
/** Small field renderer for tool forms. f: {k,label,type,options,when,hint,step,min} */
function field(obj, f, onChange) {
  const set = (v, rerender) => { obj[f.k] = v; onChange(rerender); };
  let input;
  const v = obj[f.k];
  switch (f.type) {
    case 'select': { const cur = String(v === undefined ? '' : v); input = h('select', { class: 'in' }, (typeof f.options === 'function' ? f.options() : f.options).map(([a, b]) => h('option', { value: String(a), text: b, selected: String(a) === cur ? true : null }))); input.addEventListener('change', () => set(f.bool ? input.value === 'true' : f.num ? +input.value : input.value, true)); break; }
    case 'number': { input = h('input', { class: 'in num', type: 'number', step: f.step || 0.1, value: v === undefined || v === '' ? '' : v, placeholder: f.hint || '' }); input.addEventListener('change', () => set(input.value === '' ? '' : +input.value, false)); break; }
    case 'bool': { const cb = h('input', { type: 'checkbox', checked: v ? true : null }); cb.addEventListener('change', () => set(cb.checked, true)); input = h('label', { class: 'check' }, cb, f.text || ''); break; }
    case 'textarea': { input = h('textarea', { class: 'in', placeholder: f.hint || '' }); input.value = v || ''; input.addEventListener('input', () => { obj[f.k] = input.value; onChange(false, true); }); input.addEventListener('change', () => set(input.value, false)); break; }
    case 'vec3': { const a = Array.isArray(v) ? v : [0, 0, 0]; input = h('div', { class: 'xyz' }, [0, 1, 2].map(i => { const n = h('input', { class: 'in num', type: 'number', step: f.step || 0.5, value: a[i] }); n.addEventListener('change', () => { const b = (Array.isArray(obj[f.k]) ? obj[f.k] : a).slice(); b[i] = +n.value; set(b, false); }); return h('div', { class: 'ax' }, h('span', { text: 'XYZ'[i] }), n); })); break; }
    case 'object': case 'list': {
      const id = 'tl-' + Math.random().toString(36).slice(2, 8);
      input = h('div', null, h('input', { class: 'in', value: v || '', list: id, placeholder: f.hint || 'Type or pick a name', autocomplete: 'off', onchange: e => set(e.target.value.trim(), true) }), h('datalist', { id }, [...new Set(f.type === 'list' ? f.options() : (f.player ? ['Player'] : []).concat(objNames(f.filter)))].map(n => h('option', { value: n }))));
      break;
    }
    case 'color': { const c = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#ff4f5a' }); c.addEventListener('change', () => set(c.value, false)); input = c; break; }
    default: { input = h('input', { class: 'in', value: v === undefined || v === null ? '' : v, placeholder: f.hint || '' }); input.addEventListener('change', () => set(input.value, false)); }
  }
  return h('div', { class: 'f' }, h('label', { text: f.label, title: f.hint || '' }), input);
}
function fields(obj, list, onChange) { return list.filter(f => !f.when || f.when(obj)).map(f => field(obj, f, onChange)); }
function sortable(container, arr, render) {
  let from = null;
  [...container.children].forEach((card, i) => {
    const grip = card.querySelector('.grab'); if (!grip) return;
    grip.draggable = true;
    grip.addEventListener('dragstart', e => { from = i; e.dataTransfer.setData('text/plain', 'x'); card.classList.add('dragging'); });
    grip.addEventListener('dragend', () => card.classList.remove('dragging'));
    card.addEventListener('dragover', e => { if (from !== null) { e.preventDefault(); card.classList.add('over'); } });
    card.addEventListener('dragleave', () => card.classList.remove('over'));
    card.addEventListener('drop', e => { e.preventDefault(); card.classList.remove('over'); if (from === null || from === i) return; const [m] = arr.splice(from, 1); arr.splice(i, 0, m); from = null; render(); });
  });
}
function sidebar(kind, list, curId, open) {
  const side = h('div', { class: 'tool-side' }, h('div', { class: 'side-title', text: kind === 'cutscene' ? 'Cutscenes' : 'Dialogues' }));
  for (const it of list) side.appendChild(h('button', { class: 'side-item' + (it.id === curId ? ' on' : ''), onclick: () => open(it.id) }, icon(kind === 'cutscene' ? 'camera' : 'text'), it.name));
  side.appendChild(h('button', { class: 'btn small wide', onclick: () => { const it = ED().newStory(kind); open(it.id); } }, icon('plus'), 'New ' + kind));
  return side;
}

/* =================================================================
 * Cutscene editor
 * ================================================================= */
const SONGS = () => [['', '(stop the music)']].concat(Object.keys(Fizz.Audio.songs).map(s => [s, s]));
const SOUNDS = () => Fizz.Audio.builtins.map(s => [s, s]).concat(((ED().project.assets) || []).filter(a => a.type === 'sound').map(a => { const n = a.name.replace(/\.[a-z0-9]+$/i, ''); return [n, n]; }));
const STEP = {
  camera: { label: 'Camera', em: '🎥', make: () => ({ move: 'cut', camera: '', target: '', seconds: 2, ease: 'smooth' }), fields: [
    { k: 'move', label: 'How', type: 'select', options: [['cut', 'Cut (jump to a shot)'], ['glide', 'Glide to a shot'], ['orbit', 'Circle around the target'], ['follow', 'Follow the target'], ['pan', 'Turn to look at the target'], ['player', 'Back to the game camera']] },
    { k: 'camera', label: 'Shot', type: 'object', filter: 'Camera', hint: 'A Camera object (use “Add shot” below)', when: s => s.move === 'cut' || s.move === 'glide' },
    { k: 'target', label: 'Look at', type: 'object', player: true, hint: 'Optional: an object to look at', when: s => s.move !== 'player' },
    { k: 'seconds', label: 'Seconds', type: 'number', step: 0.5 },
    { k: 'ease', label: 'Easing', type: 'select', options: EASES, when: s => s.move !== 'cut' && s.move !== 'player' },
    { k: 'degrees', label: 'Degrees', type: 'number', step: 15, when: s => s.move === 'orbit', hint: '180' },
    { k: 'radius', label: 'Distance', type: 'number', step: 0.5, when: s => s.move === 'orbit', hint: 'auto' },
    { k: 'height', label: 'Height', type: 'number', step: 0.5, when: s => s.move === 'orbit', hint: 'auto' },
    { k: 'offset', label: 'Offset', type: 'vec3', when: s => s.move === 'follow' },
    { k: 'fov', label: 'Zoom (FOV)', type: 'number', step: 5, hint: 'leave empty', when: s => s.move === 'cut' || s.move === 'glide' }] },
  say: { label: 'Say', em: '💬', make: () => ({ speaker: '', text: 'Hello!', seconds: 0 }), fields: [{ k: 'speaker', label: 'Who', type: 'object', player: true, hint: 'Their mouth moves' }, { k: 'text', label: 'Words', type: 'textarea' }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.5, hint: '0 = wait for a click' }, { k: 'sound', label: 'Voice line', type: 'select', options: () => [['', '(none)']].concat(SOUNDS()) }] },
  dialogue: { label: 'Dialogue', em: '🗨', make: () => ({ name: '' }), fields: [{ k: 'name', label: 'Dialogue', type: 'list', options: () => (ED().project.dialogues || []).map(d => d.name) }] },
  move: { label: 'Move', em: '🏃', make: () => ({ object: '', to: '', mode: 'glide', seconds: 2, ease: 'smooth', face: true }), fields: [{ k: 'object', label: 'Object', type: 'object', player: true }, { k: 'to', label: 'To', type: 'object', player: true, hint: 'Moves to where this object is' }, { k: 'mode', label: 'How', type: 'select', options: [['glide', 'Glide'], ['arc', 'Jump in an arc'], ['teleport', 'Teleport']] }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.5, when: s => s.mode !== 'teleport' }, { k: 'ease', label: 'Easing', type: 'select', options: EASES, when: s => s.mode !== 'teleport' }, { k: 'height', label: 'Arc height', type: 'number', step: 0.5, when: s => s.mode === 'arc' }, { k: 'face', label: 'Face forward', type: 'bool', text: 'Turn to where it goes' }] },
  rotate: { label: 'Turn', em: '🔄', make: () => ({ object: '', faceTo: '', rotation: [0, 90, 0], seconds: 1, ease: 'smooth' }), fields: [{ k: 'object', label: 'Object', type: 'object', player: true }, { k: 'faceTo', label: 'Face', type: 'object', player: true, hint: 'Optional: turn toward this' }, { k: 'rotation', label: 'Rotation', type: 'vec3', when: s => !s.faceTo }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.25 }, { k: 'ease', label: 'Easing', type: 'select', options: EASES }] },
  animate: { label: 'Animation', em: '💃', make: () => ({ object: '', animation: 'wave' }), fields: [{ k: 'object', label: 'Object', type: 'object', player: true }, { k: 'animation', label: 'Animation', type: 'select', options: () => (((window.FizzStudio && window.FizzStudio.S.project.animations) || []).map(a => ['clip:' + a.name, '🎬 ' + a.name + ' (yours)'])).concat(Fizz.Kit.animations.map(a => [a, a]), [['auto', 'back to normal']]) }, { k: 'seconds', label: 'Wait (s)', type: 'number', step: 0.5, hint: '0' }] },
  show: { label: 'Show', em: '👁', make: () => ({ object: '' }), fields: [{ k: 'object', label: 'Object', type: 'object' }] },
  hide: { label: 'Hide', em: '🙈', make: () => ({ object: '' }), fields: [{ k: 'object', label: 'Object', type: 'object', player: true }] },
  sound: { label: 'Sound', em: '🔊', make: () => ({ name: 'whoosh' }), fields: [{ k: 'name', label: 'Sound', type: 'select', options: SOUNDS }, { k: 'seconds', label: 'Wait (s)', type: 'number', step: 0.5, hint: '0' }] },
  music: { label: 'Music', em: '🎵', make: () => ({ name: 'mystery' }), fields: [{ k: 'name', label: 'Song', type: 'select', options: SONGS }] },
  wait: { label: 'Wait', em: '⏱', make: () => ({ seconds: 1 }), fields: [{ k: 'seconds', label: 'Seconds', type: 'number', step: 0.5 }] },
  fade: { label: 'Fade', em: '🌑', make: () => ({ to: 'black', seconds: 1 }), fields: [{ k: 'to', label: 'To', type: 'select', options: [['black', 'Black'], ['white', 'White'], ['clear', 'Clear (fade back in)']] }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.25 }] },
  title: { label: 'Title', em: '🔠', make: () => ({ text: 'Chapter 1', small: '', seconds: 3 }), fields: [{ k: 'small', label: 'Small text', type: 'text', hint: 'Above, like CHAPTER ONE' }, { k: 'text', label: 'Title', type: 'textarea' }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.5 }] },
  shake: { label: 'Shake', em: '📳', make: () => ({ strength: 0.4, seconds: 0.5 }), fields: [{ k: 'strength', label: 'Strength', type: 'number', step: 0.1 }, { k: 'seconds', label: 'Seconds', type: 'number', step: 0.25 }] },
  bars: { label: 'Black bars', em: '▬', make: () => ({ on: true }), fields: [{ k: 'on', label: 'Bars', type: 'bool', text: 'Show the black bars' }] },
  message: { label: 'Message', em: '📣', make: () => ({ text: 'cutscene event' }), fields: [{ k: 'text', label: 'Message', type: 'text', hint: 'Scripts hear it with  when message' }] },
  hands: { label: 'Hands', em: '✋', make: () => ({ action: 'grab', side: '', skin: '#e0ac80', sleeve: '#3b5b92', seconds: '' }), fields: [{ k: 'action', label: 'Action', type: 'select', options: [['raise', 'Raise (bring into view)'], ['grab', 'Grab something'], ['climb', 'Grab a ledge and pull up'], ['hang', 'Hang on (stays)'], ['push', 'Push with both hands'], ['pickup', 'Pick something up (stays)'], ['openDoor', 'Open a door'], ['shield', 'Shield face (scared)'], ['wave', 'Wave'], ['knock', 'Knock'], ['look', 'Look at your hands'], ['reach', 'Reach out (can\'t quite get it)'], ['throw', 'Throw'], ['point', 'Point'], ['lower', 'Lower out of view'], ['hide', 'Hide right away']] }, { k: 'side', label: 'Which hand', type: 'select', options: [['', 'Normal (right, or both)'], ['left', 'Left'], ['right', 'Right'], ['both', 'Both']] }, { k: 'skin', label: 'Skin', type: 'color' }, { k: 'sleeve', label: 'Sleeve', type: 'color' }, { k: 'seconds', label: 'Wait (s)', type: 'number', step: 0.25, hint: 'until it finishes' }] },
  scene: { label: 'Go to scene', em: '🚪', make: () => ({ name: '', transition: 'fade' }), fields: [{ k: 'name', label: 'Scene', type: 'list', options: () => ED().project.scenes.map(s => s.name) }, { k: 'transition', label: 'Transition', type: 'select', options: [['fade', 'Fade'], ['white', 'Flash'], ['slide', 'Slide'], ['circle', 'Circle'], ['blinds', 'Blinds'], ['none', 'None']] }] }
};
function stepSummary(s) {
  switch (s.type) {
    case 'camera': return s.move === 'player' ? 'back to the game camera' : `${s.move}${s.camera ? ' to ' + s.camera : ''}${s.target ? ', look at ' + s.target : ''}${s.seconds ? ' · ' + s.seconds + 's' : ''}`;
    case 'say': return `${s.speaker ? s.speaker + ': ' : ''}“${String(s.text || '').slice(0, 40)}”`;
    case 'move': return `${s.object || '?'} → ${s.to || '?'} (${s.mode || 'glide'})`;
    case 'rotate': return `${s.object || '?'} ${s.faceTo ? 'faces ' + s.faceTo : 'turns'}`;
    case 'animate': return `${s.object || '?'} plays ${String(s.animation || '').replace(/^clip:/, '🎬 ')}`;
    case 'show': case 'hide': return s.object || '?';
    case 'sound': case 'music': return s.name || 'stop';
    case 'wait': return (s.seconds || 0) + ' seconds';
    case 'fade': return 'to ' + s.to;
    case 'title': return s.text;
    case 'dialogue': return s.name || '?';
    case 'message': return s.text;
    case 'scene': return s.name || '?';
    case 'hands': return (s.action || 'grab') + (s.side ? ' (' + s.side + ')' : '');
    default: return '';
  }
}
T.cutscene = function (id) {
  const E = ED(), P = E.project;
  P.cutscenes = P.cutscenes || [];
  let cs = P.cutscenes.find(c => c.id === id) || P.cutscenes[0];
  if (!cs) cs = E.newStory('cutscene');
  const open = new Set();
  const W = panel('Cutscene editor', 'camera', () => { E.renderBottom(); E.renderInspector(); });
  const save = () => { E.commit(); };
  const render = () => {
    W.body.innerHTML = '';
    const main = h('div', { class: 'tool-main' });
    const nm = h('input', { class: 'in big', value: cs.name }); nm.addEventListener('change', () => { cs.name = nm.value.trim() || cs.name; save(); render(); });
    const opts = h('div', { class: 'tool-row' }, nm,
      field(cs, { k: 'bars', label: 'Black bars', type: 'bool', text: 'Movie bars' }, () => save()),
      field(cs, { k: 'skippable', label: 'Skip', type: 'bool', text: 'Esc skips it' }, () => save()),
      field(cs, { k: 'then', label: 'Afterwards', type: 'select', options: [['continue', 'Keep playing'], ['scene', 'Go to a scene'], ['win', 'Win'], ['lose', 'Game over']] }, rr => { save(); if (rr) render(); }),
      cs.then === 'scene' || cs.then === 'win' || cs.then === 'lose' ? field(cs, { k: 'thenValue', label: cs.then === 'scene' ? 'Scene' : 'Text', type: cs.then === 'scene' ? 'list' : 'text', options: () => P.scenes.map(s => s.name) }, () => save()) : null);
    main.appendChild(opts);
    main.appendChild(h('p', { class: 'tool-tip', text: 'Steps run from top to bottom. Tick “at the same time” to run a step together with the next one (like moving a character while the camera glides). Drag ⋮⋮ to reorder.' }));
    const list = h('div', { class: 'steps' });
    (cs.steps || (cs.steps = [])).forEach((s, i) => {
      const def = STEP[s.type] || STEP.wait;
      const isOpen = open.has(i);
      const head = h('div', { class: 'step-h' }, h('span', { class: 'grab', text: '⋮⋮', title: 'Drag to reorder' }), h('span', { class: 'step-n', text: i + 1 }), h('span', { class: 'step-em', text: def.em }), h('b', { text: def.label }), h('span', { class: 'step-sum', text: stepSummary(s) }), s.together ? h('span', { class: 'pill', text: 'with next' }) : null,
        h('button', { class: 'kli-b1', title: 'Duplicate', onclick: e => { e.stopPropagation(); cs.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(s))); save(); render(); } }, '⧉'),
        h('button', { class: 'kli-b1', title: 'Remove', onclick: e => { e.stopPropagation(); cs.steps.splice(i, 1); open.delete(i); save(); render(); } }, '✕'));
      head.addEventListener('click', () => { isOpen ? open.delete(i) : open.add(i); render(); });
      const card = h('div', { class: 'step' + (isOpen ? ' open' : '') }, head);
      if (isOpen) {
        const tsel = h('select', { class: 'in' }, Object.entries(STEP).map(([k, d]) => h('option', { value: k, text: d.em + ' ' + d.label, selected: k === s.type ? true : null })));
        tsel.addEventListener('change', () => { cs.steps[i] = Object.assign({ type: tsel.value }, STEP[tsel.value].make()); save(); render(); });
        card.appendChild(h('div', { class: 'step-b' }, h('div', { class: 'f' }, h('label', { text: 'Step' }), tsel), ...fields(s, def.fields, rr => { save(); if (rr) render(); else head.querySelector('.step-sum').textContent = stepSummary(s); }),
          field(s, { k: 'together', label: 'Timing', type: 'bool', text: 'At the same time as the next step' }, () => { save(); render(); }),
          s.type === 'camera' && (s.move === 'cut' || s.move === 'glide') ? h('button', { class: 'btn small', onclick: () => { s.camera = addShot(); save(); render(); } }, icon('camera'), 'Use the current Scene view as this shot') : null));
      }
      list.appendChild(card);
    });
    if (!cs.steps.length) list.appendChild(h('div', { class: 'empty-note', text: 'No steps yet. Add a camera shot first, then words, moves and sounds.' }));
    main.appendChild(list);
    sortable(list, cs.steps, () => { save(); open.clear(); render(); });
    const adds = h('div', { class: 'add-steps' }, Object.entries(STEP).map(([k, d]) => h('button', { class: 'btn small', onclick: () => { cs.steps.push(Object.assign({ type: k }, d.make())); open.clear(); open.add(cs.steps.length - 1); save(); render(); } }, d.em + ' ' + d.label)));
    main.appendChild(h('div', { class: 'tool-sec' }, h('b', { text: 'Add a step' }), adds));
    W.body.append(sidebar('cutscene', P.cutscenes, cs.id, nid => { cs = P.cutscenes.find(c => c.id === nid); open.clear(); render(); }), main);
  };
  const addShot = () => {
    const E2 = ED(), V = window.FizzStudio.V, THREE = E2.THREE;
    const q = V.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
    const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    const n = E2.uniqueName('Shot 1');
    const o = Fizz.newObject(n, [{ type: 'Camera', main: false }], { position: V.camera.position.toArray().map(v => Math.round(v * 100) / 100), rotation: [e.x, e.y, e.z].map(v => Math.round(v * 180 / Math.PI * 10) / 10) });
    E2.insertList([o], null, { keepPos: true });
    E2.toast('Added the camera "' + n + '" where the Scene view is looking.');
    return n;
  };
  W.acts.append(h('button', { class: 'btn small', onclick: () => { const s = Object.assign({ type: 'camera' }, STEP.camera.make()); s.camera = addShot(); cs.steps.push(s); save(); render(); } }, icon('camera'), 'Add shot from Scene view'),
    h('button', { class: 'btn small primary', onclick: async () => { save(); W.close(); await window.FizzStudio.startPlay(); setTimeout(() => { const rt = window.FizzStudio.S.rt; if (rt) Fizz.Kit.playCutscene(rt, cs.name); }, 300); } }, icon('play'), 'Preview'));
  render();
};

/* =================================================================
 * Dialogue editor
 * ================================================================= */
const ACTIONS = [['none', 'Nothing'], ['give', 'Give item (name, amount)'], ['take', 'Take item (name, amount)'], ['money', 'Give money'], ['spend', 'Take money'], ['set', 'Set a variable (name = value)'], ['add', 'Add to a variable (name, amount)'], ['spawn', 'Spawn something (name, where)'], ['takeheld', 'Take what you\'re holding (name)'], ['message', 'Send a message'], ['cutscene', 'Play a cutscene'], ['dialogue', 'Start another dialogue'], ['scene', 'Go to a scene'], ['sound', 'Play a sound'], ['heal', 'Heal the player'], ['win', 'Win'], ['lose', 'Game over']];
const AHINT = { give: 'Key, 1', take: 'Key, 1', money: '10', spend: '5', set: 'score = 3', add: 'score, 1  (use -1 to take away)', spawn: 'Basketball  or  Basketball, SpawnPoint', takeheld: 'Basketball (or empty: anything)', message: 'door open', heal: '25' };
const NEEDS = [['none', 'Always shown'], ['item', 'Needs an item'], ['noitem', 'Only without an item'], ['holding', 'Only while holding something (name)'], ['money', 'Needs money'], ['variable', 'Needs a variable (name = value)']];
T.dialogue = function (id) {
  const E = ED(), P = E.project;
  P.dialogues = P.dialogues || [];
  let d = P.dialogues.find(x => x.id === id) || P.dialogues[0];
  if (!d) d = E.newStory('dialogue');
  const W = panel('Dialogue editor', 'text', () => { E.renderBottom(); E.renderInspector(); });
  const save = () => E.commit();
  const render = () => {
    W.body.innerHTML = '';
    const main = h('div', { class: 'tool-main' });
    const nm = h('input', { class: 'in big', value: d.name }); nm.addEventListener('change', () => { d.name = nm.value.trim() || d.name; save(); render(); });
    main.appendChild(h('div', { class: 'tool-row' }, nm, field(d, { k: 'speed', label: 'Typing speed', type: 'number', step: 5, hint: '45' }, save), field(d, { k: 'voice', label: 'Voice', type: 'select', options: [[true, 'Little blips'], [false, 'Silent']], bool: true }, save), field(d, { k: 'skippable', label: 'Esc', type: 'select', options: [[true, 'Can skip'], [false, 'Must finish']], bool: true }, save)));
    main.appendChild(h('p', { class: 'tool-tip', text: 'Lines play from top to bottom. Give a line choices to branch: each choice jumps to another line by its name. Write {money} or {score} to show a value. Talkers start a dialogue with their Talker component; code uses  startDialogue "' + d.name + '".' }));
    const ids = () => d.nodes.map(n => n.id);
    const nodes = h('div', { class: 'steps' });
    d.nodes.forEach((n, i) => {
      const card = h('div', { class: 'step open dnode' });
      const head = h('div', { class: 'step-h' }, h('span', { class: 'grab', text: '⋮⋮' }), h('span', { class: 'step-n', text: i + 1 }),
        (() => { const inp = h('input', { class: 'in node-id', value: n.id, title: 'Line name (choices jump here)' }); inp.addEventListener('change', () => { const old = n.id; n.id = inp.value.trim().replace(/\s+/g, '-') || old; for (const m of d.nodes) { if (m.next === old) m.next = n.id; for (const c of m.choices || []) if (c.goto === old) c.goto = n.id; } save(); render(); }); return inp; })(),
        h('span', { class: 'step-sum', text: (n.choices || []).length ? (n.choices.length + ' choice' + (n.choices.length > 1 ? 's' : '')) : '→ ' + (n.next || (d.nodes[i + 1] ? d.nodes[i + 1].id : 'end')) }),
        h('button', { class: 'kli-b1', title: 'Remove line', onclick: () => { d.nodes.splice(i, 1); save(); render(); } }, '✕'));
      card.appendChild(head);
      const b = h('div', { class: 'step-b' },
        field(n, { k: 'speaker', label: 'Who', type: 'object', player: true, hint: 'Name shown; their mouth moves' }, save),
        field(n, { k: 'text', label: 'Says', type: 'textarea' }, save),
        h('details', null, h('summary', { text: 'More: color, sound, animation, action' }),
          field(n, { k: 'color', label: 'Name color', type: 'color' }, save),
          field(n, { k: 'sound', label: 'Voice line', type: 'select', options: () => [['', '(none)']].concat(SOUNDS()) }, save),
          field(n, { k: 'anim', label: 'Animation', type: 'select', options: () => [['', '(none)']].concat(Fizz.Kit.animations.map(a => [a, a])) }, save),
          field(n, { k: 'action', label: 'Then do', type: 'select', options: ACTIONS }, rr => { save(); if (rr) render(); }),
          n.action && n.action !== 'none' ? field(n, { k: 'actionValue', label: 'Value', type: 'text', hint: AHINT[n.action] || '' }, save) : null));
      if (!(n.choices || []).length) b.appendChild(field(n, { k: 'next', label: 'Next', type: 'select', options: () => [['', 'The line below']].concat(ids().filter(x => x !== n.id).map(x => [x, x]), [['end', 'End the dialogue']]) }, rr => { save(); if (rr) render(); }));
      const chs = h('div', { class: 'choices' });
      (n.choices || []).forEach((c, j) => {
        chs.appendChild(h('div', { class: 'choice' }, h('span', { class: 'step-n', text: j + 1 }),
          (() => { const t = h('input', { class: 'in', value: c.text || '', placeholder: 'What you can say' }); t.addEventListener('change', () => { c.text = t.value; save(); }); return t; })(),
          (() => { const s = h('select', { class: 'in' }, [['end', 'End']].concat(ids().map(x => [x, '→ ' + x])).map(([v, l]) => h('option', { value: v, text: l, selected: (c.goto || 'end') === v ? true : null }))); s.addEventListener('change', () => { c.goto = s.value; save(); }); return s; })(),
          h('button', { class: 'kli-b1', title: 'Remove choice', onclick: () => { n.choices.splice(j, 1); save(); render(); } }, '✕'),
          h('div', { class: 'choice-more' }, field(c, { k: 'need', label: 'Shown', type: 'select', options: NEEDS }, rr => { save(); if (rr) render(); }), c.need && c.need !== 'none' ? field(c, { k: 'needValue', label: 'Needs', type: 'text', hint: c.need === 'money' ? '5' : c.need === 'variable' ? 'score = 3' : c.need === 'holding' ? 'Basketball (or empty: anything)' : 'Key' }, save) : null, c.need && c.need !== 'none' ? field(c, { k: 'showLocked', label: 'Locked', type: 'bool', text: 'Show it greyed out with a lock' }, save) : null, field(c, { k: 'action', label: 'Then do', type: 'select', options: ACTIONS }, rr => { save(); if (rr) render(); }), c.action && c.action !== 'none' ? field(c, { k: 'actionValue', label: 'Value', type: 'text', hint: AHINT[c.action] || '' }, save) : null)));
      });
      b.appendChild(chs);
      b.appendChild(h('button', { class: 'btn small', onclick: () => { n.choices = n.choices || []; n.choices.push({ text: 'Okay', goto: 'end', need: 'none', action: 'none' }); save(); render(); } }, icon('plus'), 'Add a choice'));
      card.appendChild(b);
      nodes.appendChild(card);
    });
    main.appendChild(nodes);
    sortable(nodes, d.nodes, () => { save(); render(); });
    main.appendChild(h('button', { class: 'btn wide', onclick: () => { let k = d.nodes.length + 1; while (d.nodes.some(x => x.id === 'line-' + k)) k++; d.nodes.push({ id: 'line-' + k, speaker: d.nodes.length ? d.nodes[d.nodes.length - 1].speaker : '', text: '', choices: [], next: '' }); save(); render(); } }, icon('plus'), 'Add a line'));
    W.body.append(sidebar('dialogue', P.dialogues, d.id, nid => { d = P.dialogues.find(x => x.id === nid); render(); }), main);
  };
  W.acts.append(h('button', { class: 'btn small primary', onclick: async () => { save(); W.close(); await window.FizzStudio.startPlay(); setTimeout(() => { const rt = window.FizzStudio.S.rt; if (rt) Fizz.Kit.startDialogue(rt, d.name); }, 300); } }, icon('play'), 'Try it in the game'));
  render();
};

/* =================================================================
 * Paint: a tiny GIMP for PolyMars-style 2D art
 * ================================================================= */
const PALETTE = ['#2a1a12', '#ffffff', '#ff4f5a', '#ff9d2e', '#ffd23f', '#9be564', '#5cc8ff', '#2f6fd8', '#c58bff', '#ff8fbf', '#8a5a2b', '#ffd6b0', '#c98d62', '#5d7c5a', '#7a7a7a', '#1b2330'];
T.paint = function (assetId) {
  const E = ED();
  const W = panel('Paint', 'image');
  let cv = document.createElement('canvas'), g;
  let tool = 'brush', color = '#2a1a12', size = 8, alpha = 1, zoom = 2, undo = [], redo = [], editing = null;
  const view = h('div', { class: 'paint-view' });
  const wrap = h('div', { class: 'paint-wrap' });
  const status = h('span', { class: 'paint-status' });
  const newCanvas = (w, hh) => { cv = document.createElement('canvas'); cv.width = w; cv.height = hh; g = cv.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round'; g.lineJoin = 'round'; mount(); };
  const mount = () => { wrap.innerHTML = ''; cv.className = 'paint-cv'; wrap.appendChild(cv); fit(); status.textContent = cv.width + ' × ' + cv.height; };
  const fit = () => { cv.style.width = cv.width * zoom + 'px'; cv.style.height = cv.height * zoom + 'px'; cv.style.imageRendering = zoom >= 3 ? 'pixelated' : 'auto'; };
  const push = () => { undo.push(g.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 40) undo.shift(); redo = []; };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  const hex2 = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const flood = (x, y) => {
    const id = g.getImageData(0, 0, cv.width, cv.height), d = id.data, W2 = cv.width, H2 = cv.height;
    x |= 0; y |= 0; const i0 = (y * W2 + x) * 4; const t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const [r, gg, b] = hex2(color), a = Math.round(alpha * 255);
    if (t[0] === r && t[1] === gg && t[2] === b && t[3] === a) return;
    const same = i => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) + Math.abs(d[i + 3] - t[3]) < 40;
    const st = [[x, y]], seen = new Uint8Array(W2 * H2);
    while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= W2 || py >= H2) continue; const k = py * W2 + px; if (seen[k]) continue; seen[k] = 1; const i = k * 4; if (!same(i)) continue; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); }
    g.putImageData(id, 0, 0);
  };
  let drawing = false, last = null, start = null, snap = null;
  wrap.addEventListener('pointerdown', e => {
    if (e.target !== cv) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = pos(e);
    if (tool === 'pick') { const px = g.getImageData(p[0] | 0, p[1] | 0, 1, 1).data; color = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join(''); renderTools(); return; }
    push();
    if (tool === 'fill') { flood(p[0], p[1]); return; }
    if (tool === 'text') { E.askText('Text to write', 'Hello').then(t => { if (!t) return; g.fillStyle = color; g.globalAlpha = alpha; g.font = `${Math.max(8, size * 3)}px "Lilita One", sans-serif`; g.textBaseline = 'top'; g.fillText(t, p[0], p[1]); g.globalAlpha = 1; }); return; }
    drawing = true; last = p; start = p; snap = g.getImageData(0, 0, cv.width, cv.height);
    stroke(p, p);
  });
  wrap.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e);
    if (tool === 'line' || tool === 'rect' || tool === 'ellipse') { g.putImageData(snap, 0, 0); shape(start, p); }
    else { stroke(last, p); last = p; }
  });
  wrap.addEventListener('pointerup', () => { drawing = false; });
  const stroke = (a, b) => {
    g.save();
    g.globalAlpha = alpha;
    if (tool === 'eraser') g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = color; g.lineWidth = size;
    if (tool === 'pencil') { g.imageSmoothingEnabled = false; const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); g.fillStyle = color; for (let i = 0; i <= steps; i++) { const x = a[0] + (b[0] - a[0]) * i / steps, y = a[1] + (b[1] - a[1]) * i / steps; g.fillRect(Math.floor(x - size / 2), Math.floor(y - size / 2), Math.max(1, Math.round(size)), Math.max(1, Math.round(size))); } }
    else { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.01, b[1]); g.stroke(); }
    g.restore();
  };
  const shape = (a, b) => {
    g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = size;
    g.beginPath();
    if (tool === 'line') { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    else if (tool === 'rect') { g.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); fillShapes ? g.fill() : g.stroke(); }
    else { g.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, Math.PI * 2); fillShapes ? g.fill() : g.stroke(); }
    g.restore();
  };
  let fillShapes = true;
  const outline = (w) => {
    push();
    const id = g.getImageData(0, 0, cv.width, cv.height), d = id.data, W2 = cv.width, H2 = cv.height, out = new Uint8ClampedArray(d);
    const [r, gg, b] = hex2(color);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const i = (y * W2 + x) * 4; if (d[i + 3] > 40) continue;
      let near = false;
      for (let dy = -w; dy <= w && !near; dy++) for (let dx = -w; dx <= w; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W2 || yy >= H2 || dx * dx + dy * dy > w * w) continue; if (d[(yy * W2 + xx) * 4 + 3] > 120) { near = true; break; } }
      if (near) { out[i] = r; out[i + 1] = gg; out[i + 2] = b; out[i + 3] = 255; }
    }
    g.putImageData(new ImageData(out, W2, H2), 0, 0);
  };
  const transform = fn => { push(); const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; tmp.getContext('2d').drawImage(cv, 0, 0); fn(tmp); };
  const tools = h('div', { class: 'paint-tools' });
  const renderTools = () => {
    tools.innerHTML = '';
    const TB = (id, label, em) => h('button', { class: 'ptool' + (tool === id ? ' on' : ''), title: label, onclick: () => { tool = id; renderTools(); } }, h('span', { text: em }), label);
    tools.append(h('div', { class: 'pgroup' }, TB('brush', 'Brush', '🖌️'), TB('pencil', 'Pixel pencil', '✏️'), TB('eraser', 'Eraser', '🧽'), TB('fill', 'Fill', '🪣'), TB('line', 'Line', '📏'), TB('rect', 'Box', '⬛'), TB('ellipse', 'Circle', '⚫'), TB('text', 'Text', '🔤'), TB('pick', 'Color picker', '💧')));
    const pal = h('div', { class: 'palette' }, PALETTE.map(c => h('button', { class: 'sw' + (c === color ? ' on' : ''), style: { background: c }, title: c, onclick: () => { color = c; renderTools(); } })));
    const cp = h('input', { type: 'color', value: color }); cp.addEventListener('input', () => { color = cp.value; });
    const sz = h('input', { type: 'range', min: 1, max: 64, value: size }); sz.addEventListener('input', () => { size = +sz.value; szl.textContent = 'Size ' + size; });
    const szl = h('span', { text: 'Size ' + size });
    const al = h('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: alpha }); al.addEventListener('input', () => { alpha = +al.value; });
    const fl = h('input', { type: 'checkbox', checked: fillShapes ? true : null }); fl.addEventListener('change', () => { fillShapes = fl.checked; });
    tools.append(h('div', { class: 'pgroup' }, h('b', { text: 'Color' }), pal, h('div', { class: 'prow' }, cp, h('span', { text: 'Any color' }))),
      h('div', { class: 'pgroup' }, szl, sz, h('span', { text: 'See-through' }), al, h('label', { class: 'check' }, fl, 'Filled boxes and circles')));
    tools.append(h('div', { class: 'pgroup' }, h('b', { text: 'Magic' }),
      h('button', { class: 'btn small', onclick: () => outline(Math.max(1, Math.round(size / 3))) }, '✨ Add outline (uses the color)'),
      h('button', { class: 'btn small', onclick: async () => { push(); const url = await Fizz.ImageTools.removeBackground(cv.toDataURL(), 42); const img = await Fizz.ImageTools.load(url); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0); } }, '🪄 Remove background'),
      h('div', { class: 'prow' }, h('button', { class: 'btn small ghost', onclick: () => transform(t => { g.clearRect(0, 0, cv.width, cv.height); g.save(); g.scale(-1, 1); g.drawImage(t, -cv.width, 0); g.restore(); }) }, '↔ Flip'), h('button', { class: 'btn small ghost', onclick: () => transform(t => { g.clearRect(0, 0, cv.width, cv.height); g.save(); g.scale(1, -1); g.drawImage(t, 0, -cv.height); g.restore(); }) }, '↕ Flip'), h('button', { class: 'btn small ghost', onclick: () => { push(); g.clearRect(0, 0, cv.width, cv.height); } }, '🗑 Clear'))));
  };
  const sizeSel = h('select', { class: 'in' }, [[64, '64 × 64 (pixel art)'], [128, '128 × 128'], [256, '256 × 256'], [512, '512 × 512'], ['512x256', '512 × 256 (wide)'], ['256x512', '256 × 512 (tall character)']].map(([v, t]) => h('option', { value: v, text: t, selected: v === 256 ? true : null })));
  sizeSel.addEventListener('change', async () => { if (!await E.confirmBox('Start a new picture?', 'The current drawing will be cleared.', 'New picture')) return; const v = String(sizeSel.value).split('x'); newCanvas(+v[0], +(v[1] || v[0])); zoom = cv.width <= 64 ? 6 : cv.width <= 128 ? 3 : cv.width > 400 ? 1 : 2; fit(); undo = []; editing = null; });
  const zoomSel = h('select', { class: 'in' }, [1, 2, 3, 4, 6, 8].map(z => h('option', { value: z, text: z * 100 + '%', selected: z === zoom ? true : null })));
  zoomSel.addEventListener('change', () => { zoom = +zoomSel.value; fit(); });
  const openSel = h('select', { class: 'in' }, h('option', { value: '', text: 'Open a picture…' }), (E.project.assets || []).filter(a => a.type === 'texture').map(a => h('option', { value: a.id, text: a.name })), Fizz.Library.sprites.map(sp => h('option', { value: 'builtin:' + sp.id, text: '★ ' + sp.name })));
  const openAsset = async v => { if (!v) return; const src = v.startsWith('builtin:') ? Fizz.Library.spriteURL(v.slice(8)) : (Fizz.Assets.find(v) || {}).data; if (!src) return; const img = await Fizz.ImageTools.load(src); newCanvas(img.naturalWidth, img.naturalHeight); g.drawImage(img, 0, 0); zoom = Math.max(1, Math.min(6, Math.floor(560 / Math.max(img.naturalWidth, img.naturalHeight)))); fit(); undo = []; editing = v.startsWith('builtin:') ? null : v; };
  openSel.addEventListener('change', () => openAsset(openSel.value));
  const keyH = e => { if (!document.body.contains(W.el)) { document.removeEventListener('keydown', keyH); return; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (undo.length) { redo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(undo.pop(), 0, 0); } } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); if (redo.length) { undo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(redo.pop(), 0, 0); } } };
  document.addEventListener('keydown', keyH);
  const saveAs = async asObject => {
    const url = cv.toDataURL('image/png');
    let a;
    if (editing && !asObject && await E.confirmBox('Replace the picture?', 'Objects using it will change too.', 'Replace')) { a = Fizz.Assets.find(editing); a.data = url; a.size = Math.round(url.length * 0.75); }
    else { const n = await E.askText('Name your picture', editing ? (Fizz.Assets.find(editing) || {}).name || 'My drawing' : 'My drawing'); if (!n) return; a = E.addAsset(n.replace(/\.png$/i, '') + '.png', 'texture', 'png', url, Math.round(url.length * 0.75)); editing = a.id; }
    Fizz.Assets.setProject(E.project);
    Fizz.Assets.textures.delete(a.id); Fizz.Assets.blobURLs.delete(a.id);
    E.markDirty(); E.rebuildScene(); E.renderBottom();
    if (asObject) { E.insertList([Fizz.newObject(a.name.replace(/\.png$/i, ''), [{ type: 'MeshRenderer', shape: 'sprite', texture: a.id, color: '#ffffff' }, { type: 'Collider' }], { position: [0, 1, 0], scale: [2, 2, 2] })]); W.close(); }
    else E.toast('Saved ' + a.name + ' to your pictures');
  };
  W.acts.append(sizeSel, zoomSel, openSel, status,
    h('button', { class: 'btn small', onclick: () => E.saveFile('drawing.png', dataURLtoBytes(cv.toDataURL('image/png')), 'image/png') }, icon('download'), 'Download PNG'),
    h('button', { class: 'btn small', onclick: () => saveAs(false) }, icon('image'), 'Save to pictures'),
    h('button', { class: 'btn small primary', onclick: () => saveAs(true) }, icon('plus'), 'Use as 2D object'));
  view.append(tools, h('div', { class: 'paint-area' }, wrap));
  W.body.appendChild(view);
  newCanvas(256, 256);
  renderTools();
  if (assetId) openAsset(assetId);
};
function dataURLtoBytes(url) { const b = atob(url.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }

/* =================================================================
 * Workshop: build buildings, rooms and custom shapes
 * ================================================================= */
T.workshop = function () {
  const E = ED(), THREE = E.THREE;
  const W = panel('Workshop', 'cube', () => { try { renderer.dispose(); } catch (e) { /* */ } stop = true; });
  let stop = false, mode = 'building';
  const B = { width: 16, depth: 12, floors: 1, height: 3.2, wall: '#efe6d2', wallPattern: 'bricks', floor: '#d8d2c4', floorPattern: 'tiles', roof: 'flat', roofColor: '#c56a5a', windows: true, door: true, rooms: 'school', lights: true, name: 'School' };
  const X = { points: '0,0 4,0 4,3 2,4.5 0,3', depth: 1, color: '#5cc8ff', bevel: 0.05, name: 'My Shape' };
  const LA = { profile: '0,0 0.5,0 0.4,0.3 0.15,0.5 0.25,1.4 0.4,1.6 0,1.6', color: '#e9e2d6', sides: 24, name: 'Vase' };
  const renderer = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: true }));
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scn = new THREE.Scene(); scn.background = new THREE.Color('#1c1512');
  scn.add(new THREE.HemisphereLight('#ffffff', '#554433', 1.8)); const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(6, 10, 4); scn.add(dl);
  const grid = new THREE.GridHelper(60, 60, 0x6b5546, 0x3a2c24); scn.add(grid);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
  let preview = new THREE.Group(); scn.add(preview);
  let yaw = 0.7, pitch = 0.5, dist = 30;
  const host = h('div', { class: 'ws-view' }, renderer.domElement);
  let drag = null;
  host.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.008; pitch = U.clamp(pitch + (e.clientY - drag[1]) * 0.006, 0.05, 1.45); drag = [e.clientX, e.clientY]; });
  host.addEventListener('pointerup', () => { drag = null; });
  host.addEventListener('wheel', e => { e.preventDefault(); dist = U.clamp(dist * (1 + e.deltaY * 0.001), 2, 200); }, { passive: false });
  const loop = () => { if (stop) return; const r = host.getBoundingClientRect(); if (r.width) { renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); } const ctr = new THREE.Box3().setFromObject(preview).getCenter(new THREE.Vector3()); cam.position.set(ctr.x + Math.sin(yaw) * Math.cos(pitch) * dist, ctr.y + Math.sin(pitch) * dist, ctr.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(ctr); Fizz.Build.frameUpdate(scn, cam, ctr); renderer.render(scn, cam); requestAnimationFrame(loop); };
  const form = h('div', { class: 'ws-form' });
  const parsePts = s => String(s).trim().split(/\s+/).map(p => p.split(',').map(Number)).filter(p => p.length === 2 && p.every(n => isFinite(n)));
  const extrudeGeo = () => { const pts = parsePts(X.points); if (pts.length < 3) return null; const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.01, +X.depth || 1), bevelEnabled: +X.bevel > 0, bevelSize: +X.bevel || 0, bevelThickness: +X.bevel || 0, bevelSegments: 2 }); g.center(); return g; };
  const latheGeo = () => { const pts = parsePts(LA.profile); if (pts.length < 2) return null; const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), Math.max(3, +LA.sides | 0)); g.computeVertexNormals(); return g; };
  const objectsFor = () => mode === 'building' ? building(B) : mode === 'room' ? building(Object.assign({}, B, { rooms: 'none', width: B.width / 2, depth: B.depth / 2, floors: 1, roof: 'flat', name: 'Room' })) : null;
  const rebuildPreview = () => {
    scn.remove(preview); preview = new THREE.Group(); scn.add(preview);
    if (mode === 'extrude' || mode === 'lathe') {
      const g = mode === 'extrude' ? extrudeGeo() : latheGeo();
      if (g) { const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: mode === 'extrude' ? X.color : LA.color })); preview.add(m); dist = Math.max(4, g.boundingSphere ? g.boundingSphere.radius * 3.2 : 8); g.computeBoundingSphere(); dist = g.boundingSphere.radius * 3.2; }
      return;
    }
    const list = objectsFor(); const nodes = new Map();
    for (const o of list) nodes.set(o.id, Fizz.Build.createNode(o, {}));
    for (const o of list) (o.parent && nodes.get(o.parent) || preview).add(nodes.get(o.id));
    dist = Math.max(B.width, B.depth) * 1.6;
  };
  const renderForm = () => {
    form.innerHTML = '';
    const tabs = h('div', { class: 'lib-tabs' }, [['building', '🏫 Building'], ['room', '🚪 Room'], ['extrude', '🔷 Extrude a shape'], ['lathe', '🏺 Spin a shape']].map(([id, l]) => h('button', { class: 'lib-tab' + (mode === id ? ' on' : ''), onclick: () => { mode = id; renderForm(); rebuildPreview(); } }, l)));
    form.appendChild(tabs);
    const ch = () => rebuildPreview();
    const cols = ['none', 'bricks', 'planks', 'tiles', 'concrete', 'stone', 'wood', 'metal', 'carpet', 'marble', 'grid'].map(p => [p, p]);
    if (mode === 'building' || mode === 'room') {
      form.append(...fields(B, [
        { k: 'name', label: 'Name', type: 'text' },
        { k: 'rooms', label: 'Inside', type: 'select', options: [['school', 'School: hallway + classrooms'], ['office', 'Office: open space + meeting rooms'], ['house', 'House: a few rooms'], ['none', 'Empty (one big room)']], when: () => mode === 'building' },
        { k: 'width', label: 'Width (m)', type: 'number', step: 1 }, { k: 'depth', label: 'Depth (m)', type: 'number', step: 1 },
        { k: 'floors', label: 'Floors', type: 'number', step: 1, when: () => mode === 'building' }, { k: 'height', label: 'Floor height', type: 'number', step: 0.1 },
        { k: 'wall', label: 'Wall color', type: 'color' }, { k: 'wallPattern', label: 'Wall pattern', type: 'select', options: cols },
        { k: 'floor', label: 'Floor color', type: 'color' }, { k: 'floorPattern', label: 'Floor pattern', type: 'select', options: cols },
        { k: 'roof', label: 'Roof', type: 'select', options: [['flat', 'Flat'], ['gable', 'Pointy (gable)'], ['none', 'No roof (see inside)']], when: () => mode === 'building' }, { k: 'roofColor', label: 'Roof color', type: 'color', when: () => mode === 'building' && B.roof !== 'none' },
        { k: 'windows', label: 'Windows', type: 'bool', text: 'Add windows' }, { k: 'door', label: 'Door', type: 'bool', text: 'Front door that opens' }, { k: 'lights', label: 'Lights', type: 'bool', text: 'Ceiling lights' }
      ], rr => { ch(); if (rr) renderForm(); }));
      form.appendChild(h('p', { class: 'tool-tip', text: 'Makes a building out of normal Fizz objects, so you can still move, delete, recolor and script every wall afterwards.' }));
    } else if (mode === 'extrude') {
      form.append(...fields(X, [{ k: 'name', label: 'Name', type: 'text' }, { k: 'points', label: 'Outline (x,y …)', type: 'textarea', hint: '0,0 4,0 4,3 2,4.5 0,3' }, { k: 'depth', label: 'Thickness', type: 'number', step: 0.1 }, { k: 'bevel', label: 'Rounded edges', type: 'number', step: 0.01 }, { k: 'color', label: 'Color', type: 'color' }], () => ch()));
      form.appendChild(pointPad(X, ch));
    } else {
      form.append(...fields(LA, [{ k: 'name', label: 'Name', type: 'text' }, { k: 'profile', label: 'Side shape (x,y …)', type: 'textarea', hint: 'Distance from the middle, height' }, { k: 'sides', label: 'Smoothness', type: 'number', step: 1 }, { k: 'color', label: 'Color', type: 'color' }], () => ch()));
      form.appendChild(h('p', { class: 'tool-tip', text: 'Spins a side outline around the middle, like a pottery wheel: vases, columns, cups, lamps, chess pieces.' }));
    }
    form.appendChild(h('button', { class: 'btn primary wide', onclick: addToScene }, icon('plus'), 'Add to my scene'));
  };
  const pointPad = (obj, ch) => {
    const c = h('canvas', { class: 'ws-pad', width: 260, height: 200, title: 'Click to add a point. Right-click removes the last one.' });
    const g2 = c.getContext('2d');
    const draw = () => { g2.fillStyle = '#120d0b'; g2.fillRect(0, 0, 260, 200); g2.strokeStyle = '#3a2c24'; for (let x = 0; x <= 260; x += 20) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, 200); g2.stroke(); } for (let y = 0; y <= 200; y += 20) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(260, y); g2.stroke(); } const pts = parsePts(obj.points); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.beginPath(); pts.forEach(([x, y], i) => { const px = 20 + x * 20, py = 180 - y * 20; i ? g2.lineTo(px, py) : g2.moveTo(px, py); }); g2.closePath(); g2.stroke(); g2.fillStyle = '#ff4f5a'; for (const [x, y] of pts) { g2.beginPath(); g2.arc(20 + x * 20, 180 - y * 20, 4, 0, 7); g2.fill(); } };
    c.addEventListener('pointerdown', e => { e.preventDefault(); const r = c.getBoundingClientRect(); const x = Math.round(((e.clientX - r.left) / r.width * 260 - 20) / 10) / 2, y = Math.round((180 - (e.clientY - r.top) / r.height * 200) / 10) / 2; const pts = parsePts(obj.points); if (e.button === 2) pts.pop(); else pts.push([x, y]); obj.points = pts.map(p => p.join(',')).join(' '); draw(); ch(); const ta = form.querySelector('textarea'); if (ta) ta.value = obj.points; });
    c.addEventListener('contextmenu', e => e.preventDefault());
    draw();
    return h('div', null, h('p', { class: 'tool-tip', text: 'Or click on the grid to place outline points (1 square = 1 meter). Right-click removes the last point.' }), c);
  };
  const addToScene = async () => {
    if (mode === 'building' || mode === 'room') { E.insertList(objectsFor()); E.toast('Added ' + B.name + '. Every wall is a normal object you can change.'); W.close(); return; }
    const g = mode === 'extrude' ? extrudeGeo() : latheGeo();
    if (!g) return E.toast('The outline needs more points.', true);
    try {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }));
      const sceneE = new THREE.Scene(); sceneE.add(mesh);
      const buf = await new Promise((res, rej) => new GLTFExporter().parse(sceneE, res, rej, { binary: true }));
      const name = (mode === 'extrude' ? X.name : LA.name) || 'Shape';
      const url = await E.bytesToDataURL(new Uint8Array(buf), 'model/gltf-binary');
      const a = E.addAsset(name + '.glb', 'model', 'glb', url, buf.byteLength);
      Fizz.Assets.setProject(E.project);
      await Fizz.Assets.loadModel(a.id).catch(() => {});
      const o = Fizz.newObject(name, [{ type: 'MeshRenderer', shape: 'model', model: a.id, color: mode === 'extrude' ? X.color : LA.color, style: 'toon' }, { type: 'Collider' }], { position: [0, 1, 0] });
      E.insertList([o]); E.markDirty(); E.renderBottom(); E.toast('Added ' + name + ' as a 3D model in your project.'); W.close();
    } catch (e) { E.toast('Could not make the model: ' + e.message, true); }
  };
  W.body.append(form, host);
  renderForm(); rebuildPreview(); requestAnimationFrame(loop);
};
/** A whole building made of ordinary Fizz objects. */
function building(B) {
  const list = [];
  const add = (name, comps, tr, parent) => { const o = Fizz.newObject(name, comps, tr); if (parent) o.parent = parent.id; list.push(o); return o; };
  const M = (color, extra) => Object.assign({ type: 'MeshRenderer', shape: 'cube', color, style: 'standard' }, extra || {});
  const W = Math.max(4, +B.width || 16), D = Math.max(4, +B.depth || 12), FH = Math.max(2.4, +B.height || 3.2), floors = Math.max(1, Math.min(8, +B.floors | 0 || 1)), t = 0.2;
  const root = add(B.name || 'Building', [], { position: [0, 0, 0] });
  const wallM = M(B.wall, { pattern: B.wallPattern, tiling: 2 }), floorM = M(B.floor, { pattern: B.floorPattern, tiling: 3 });
  const wall = (name, x, y, z, sx, sy, sz, parent, m) => add(name, [Object.assign({}, m || wallM), { type: 'Collider' }], { position: [x, y, z], scale: [sx, sy, sz] }, parent || root);
  // a wall along X with optional door / window gaps: gaps = [{at, w, y0, y1}]
  const wallX = (name, z, x0, x1, y0, hh, gaps, parent) => {
    let x = x0;
    const gs = (gaps || []).slice().sort((a, b) => a.at - b.at);
    for (const g2 of gs) {
      const ga = g2.at - g2.w / 2, gb = g2.at + g2.w / 2;
      if (ga > x + 0.05) wall(name, (x + ga) / 2, y0 + hh / 2, z, ga - x, hh, t, parent);
      if (g2.y0 > 0.01) wall(name + ' below', g2.at, y0 + g2.y0 / 2, z, g2.w, g2.y0, t, parent);
      if (g2.y1 < hh - 0.01) wall(name + ' above', g2.at, y0 + (g2.y1 + hh) / 2, z, g2.w, hh - g2.y1, t, parent);
      if (g2.glass) add('Window', [M('#bfe6ff', { style: 'glass', opacity: 0.35 })], { position: [g2.at, y0 + (g2.y0 + g2.y1) / 2, z], scale: [g2.w, g2.y1 - g2.y0, 0.04] }, parent || root);
      x = gb;
    }
    if (x1 > x + 0.05) wall(name, (x + x1) / 2, y0 + hh / 2, z, x1 - x, hh, t, parent);
  };
  const wallZ = (name, x, z0, z1, y0, hh, gaps, parent) => {
    let z = z0;
    for (const g2 of (gaps || []).slice().sort((a, b) => a.at - b.at)) {
      const ga = g2.at - g2.w / 2, gb = g2.at + g2.w / 2;
      if (ga > z + 0.05) wall(name, x, y0 + hh / 2, (z + ga) / 2, t, hh, ga - z, parent);
      if (g2.y1 < hh - 0.01) wall(name + ' above', x, y0 + (g2.y1 + hh) / 2, g2.at, t, hh - g2.y1, g2.w, parent);
      if (g2.y0 > 0.01) wall(name + ' below', x, y0 + g2.y0 / 2, g2.at, t, g2.y0, g2.w, parent);
      if (g2.glass) add('Window', [M('#bfe6ff', { style: 'glass', opacity: 0.35 })], { position: [x, y0 + (g2.y0 + g2.y1) / 2, g2.at], scale: [0.04, g2.y1 - g2.y0, g2.w] }, parent || root);
      z = gb;
    }
    if (z1 > z + 0.05) wall(name, x, y0 + hh / 2, (z + z1) / 2, t, hh, z1 - z, parent);
  };
  const winGaps = (len, skip) => { if (!B.windows) return []; const out = []; const n = Math.floor(len / 4); for (let i = 0; i < n; i++) { const at = -len / 2 + (i + 0.5) * len / n; if (skip && Math.abs(at - skip) < 1.6) continue; out.push({ at, w: 1.4, y0: 1, y1: 2.3, glass: true }); } return out; };
  for (let f = 0; f < floors; f++) {
    const y0 = f * FH;
    const fl = add('Floor ' + (f + 1), [], { position: [0, 0, 0] }, root);
    add('Floor', [Object.assign({}, floorM), { type: 'Collider' }], { position: [0, y0 - 0.1, 0], scale: [W, 0.2, D] }, fl);
    const front = winGaps(W, 0).concat(f === 0 && B.door ? [{ at: 0, w: 1.4, y0: 0, y1: 2.2 }] : []);
    wallX('Front wall', D / 2, -W / 2, W / 2, y0, FH, front, fl);
    wallX('Back wall', -D / 2, -W / 2, W / 2, y0, FH, winGaps(W), fl);
    wallZ('Left wall', -W / 2, -D / 2, D / 2, y0, FH, winGaps(D), fl);
    wallZ('Right wall', W / 2, -D / 2, D / 2, y0, FH, winGaps(D), fl);
    if (B.rooms === 'school' || B.rooms === 'office') {
      const hall = B.rooms === 'school' ? 3 : 4;
      const rooms = Math.max(1, Math.floor(W / (B.rooms === 'school' ? 6 : 8)));
      const rw = W / rooms;
      for (const side of [-1, 1]) {
        const z = side * hall / 2;
        const gaps = []; for (let i = 0; i < rooms; i++) gaps.push({ at: -W / 2 + (i + 0.5) * rw + side * rw * 0.25, w: 1.2, y0: 0, y1: 2.2 });
        wallX(side < 0 ? 'Hall wall back' : 'Hall wall front', z, -W / 2, W / 2, y0, FH, gaps, fl);
        for (let i = 1; i < rooms; i++) wallZ('Room wall', -W / 2 + i * rw, side < 0 ? -D / 2 : hall / 2, side < 0 ? -hall / 2 : D / 2, y0, FH, [], fl);
        if (B.rooms === 'school') for (let i = 0; i < rooms; i++) { const cx = -W / 2 + (i + 0.5) * rw, cz = side * (hall / 2 + (D / 2 - hall / 2) / 2); add('Teacher Desk', [M('#8a5a2b', { pattern: 'wood' }), { type: 'Collider' }], { position: [cx, y0 + 0.45, cz + side * ((D / 2 - hall / 2) / 2 - 0.9)], scale: [1.6, 0.9, 0.7] }, fl); for (let r = 0; r < 2; r++) for (let c2 = -1; c2 <= 1; c2++) add('Desk', [M('#d9b07a', { pattern: 'wood' }), { type: 'Collider' }], { position: [cx + c2 * 1.4, y0 + 0.75, cz - side * (r * 1.3 - 0.2)], scale: [0.9, 0.06, 0.6] }, fl); }
        if (B.rooms === 'school') for (let i = 0; i < Math.floor(W / 1.6); i++) { const lx = -W / 2 + 0.8 + i * 1.6; if (gaps.some(g2 => Math.abs(g2.at - lx) < 1)) continue; add('Locker', [M(i % 2 ? '#5c7fa8' : '#4f6f96', { style: 'metal' }), { type: 'Collider' }], { position: [lx, y0 + 1, z - side * 0.35], scale: [0.7, 2, 0.5] }, fl); }
      }
    } else if (B.rooms === 'house') {
      wallX('Inner wall', 0, -W / 2, W / 2, y0, FH, [{ at: -W / 4, w: 1.1, y0: 0, y1: 2.1 }, { at: W / 4, w: 1.1, y0: 0, y1: 2.1 }], fl);
      wallZ('Inner wall', 0, -D / 2, 0, y0, FH, [], fl);
    }
    if (B.lights) for (let i = 0; i < Math.max(1, Math.round(W / 8)); i++) add('Ceiling Light', [M('#fff7d6', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#fff1d0', brightness: 0.9, range: 12, shadows: false }], { position: [-W / 2 + (i + 0.5) * W / Math.max(1, Math.round(W / 8)), y0 + FH - 0.1, 0], scale: [1.2, 0.08, 0.5] }, fl);
    if (f > 0) { /* ceiling of the floor below is this floor */ }
    if (floors > 1 && f < floors - 1) for (let s = 0; s < 10; s++) add('Step', [M('#c9c2b4'), { type: 'Collider' }], { position: [W / 2 - 1.2, y0 + (s + 1) * FH / 20, -D / 2 + 1 + s * 0.42], scale: [1.6, (s + 1) * FH / 10, 0.42] }, fl);
  }
  const top = floors * FH;
  if (B.roof === 'flat') add('Roof', [M(B.roofColor || '#c56a5a', { pattern: 'concrete' }), { type: 'Collider' }], { position: [0, top + 0.1, 0], scale: [W + 0.4, 0.2, D + 0.4] }, root);
  else if (B.roof === 'gable') { const ang = Math.atan2(2.2, D / 2) * 180 / Math.PI; for (const s of [-1, 1]) add('Roof', [M(B.roofColor || '#c56a5a', { pattern: 'planks' }), { type: 'Collider' }], { position: [0, top + 1.1, s * D / 4], rotation: [s * ang, 0, 0], scale: [W + 0.6, 0.2, Math.hypot(D / 2, 2.2) + 0.3] }, root); }
  if (B.door) add('Front Door', [M('#a8693a', { pattern: 'planks' }), { type: 'Collider' }, Fizz.makeComponent('Door')], { position: [0, 1.1, D / 2], scale: [1.4, 2.2, 0.1] }, root);
  return list;
}
T.building = building;

/* =================================================================
 * Sound Lab: record or import, trim, effects, save as WAV
 * ================================================================= */
T.soundlab = function () {
  const E = ED();
  const W = panel('Sound Lab', 'sound', () => { stopPlay(); if (rec) try { rec.stop(); } catch (e) { /* */ } });
  const ctx = Fizz.Audio.ensure() || new (window.AudioContext || window.webkitAudioContext)();
  let buf = null, sel = null, src = null, rec = null, playStart = 0, undo = [];
  const wave = h('canvas', { class: 'sl-wave', width: 1000, height: 220 });
  const info = h('div', { class: 'sl-info', text: 'Record your voice, open a sound, or pick one from your project.' });
  const g = wave.getContext('2d');
  const draw = () => {
    const Wd = wave.width, Hd = wave.height;
    g.fillStyle = '#120d0b'; g.fillRect(0, 0, Wd, Hd);
    g.strokeStyle = '#3a2c24'; g.beginPath(); g.moveTo(0, Hd / 2); g.lineTo(Wd, Hd / 2); g.stroke();
    if (!buf) { g.fillStyle = '#8a6f5c'; g.font = '700 16px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('No sound yet', Wd / 2, Hd / 2 - 10); return; }
    const d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / Wd));
    if (sel) { g.fillStyle = 'rgba(255,210,63,.18)'; g.fillRect(sel[0] / d.length * Wd, 0, (sel[1] - sel[0]) / d.length * Wd, Hd); }
    g.fillStyle = '#ff4f5a';
    for (let x = 0; x < Wd; x++) { let mn = 1, mx = -1; for (let i = x * step; i < Math.min(d.length, (x + 1) * step); i++) { const v = d[i]; if (v < mn) mn = v; if (v > mx) mx = v; } g.fillRect(x, (1 - mx) * Hd / 2, 1, Math.max(1, (mx - mn) * Hd / 2)); }
    if (src && playStart) { const px = ((ctx.currentTime - playStart) * buf.sampleRate + (src.off || 0)) / d.length * Wd; g.fillStyle = '#ffd23f'; g.fillRect(px, 0, 2, Hd); requestAnimationFrame(draw); }
    info.textContent = `${buf.duration.toFixed(2)} seconds${sel ? ` · selected ${((sel[1] - sel[0]) / buf.sampleRate).toFixed(2)} s` : ''} · drag on the wave to select a part`;
  };
  let dragA = null;
  wave.addEventListener('pointerdown', e => { if (!buf) return; const r = wave.getBoundingClientRect(); dragA = Math.round((e.clientX - r.left) / r.width * buf.length); sel = null; wave.setPointerCapture(e.pointerId); draw(); });
  wave.addEventListener('pointermove', e => { if (dragA === null) return; const r = wave.getBoundingClientRect(); const b = U.clamp(Math.round((e.clientX - r.left) / r.width * buf.length), 0, buf.length); sel = [Math.min(dragA, b), Math.max(dragA, b)]; if (sel[1] - sel[0] < 200) sel = null; draw(); });
  wave.addEventListener('pointerup', () => { dragA = null; });
  const mono = data => { const b = ctx.createBuffer(1, Math.max(1, data.length), (buf && buf.sampleRate) || ctx.sampleRate); b.copyToChannel(data, 0); return b; };
  const set = (data, rate) => { if (buf) undo.push(buf); const b = ctx.createBuffer(1, Math.max(1, data.length), rate || buf.sampleRate); b.copyToChannel(data instanceof Float32Array ? data : Float32Array.from(data), 0); buf = b; sel = null; draw(); };
  const load = async arr => { try { const ab = await ctx.decodeAudioData(arr); const d = new Float32Array(ab.length); for (let c = 0; c < ab.numberOfChannels; c++) { const ch = ab.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] += ch[i] / ab.numberOfChannels; } undo = []; buf = null; set(d, ab.sampleRate); } catch (e) { E.toast('Could not read that sound: ' + e.message, true); } };
  const stopPlay = () => { if (src) { try { src.stop(); } catch (e) { /* */ } src = null; playStart = 0; } };
  const play = () => { if (!buf) return; stopPlay(); src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); const off = sel ? sel[0] : 0; src.off = off; src.start(0, off / buf.sampleRate, sel ? (sel[1] - sel[0]) / buf.sampleRate : undefined); playStart = ctx.currentTime; src.onended = () => { src = null; playStart = 0; draw(); }; draw(); };
  const region = () => sel ? sel : [0, buf.length];
  const fx = (name, fn) => h('button', { class: 'btn small', onclick: () => { if (!buf) return E.toast('Record or open a sound first.', true); fn(); } }, name);
  const dataOf = () => buf.getChannelData(0).slice();
  const effects = h('div', { class: 'sl-fx' },
    h('div', { class: 'pgroup' }, h('b', { text: 'Edit' }),
      fx('✂ Keep only the selection', () => { if (!sel) return E.toast('Drag on the wave to select a part first.'); set(buf.getChannelData(0).slice(sel[0], sel[1])); }),
      fx('🗑 Delete the selection', () => { if (!sel) return E.toast('Select a part first.'); const d = buf.getChannelData(0); const out = new Float32Array(d.length - (sel[1] - sel[0])); out.set(d.subarray(0, sel[0])); out.set(d.subarray(sel[1]), sel[0]); set(out); }),
      fx('🔇 Silence the selection', () => { const d = dataOf(); const [a, b] = region(); d.fill(0, a, b); set(d); }),
      fx('✨ Trim silence at the ends', () => { const d = buf.getChannelData(0); let a = 0, b = d.length - 1; while (a < b && Math.abs(d[a]) < 0.02) a++; while (b > a && Math.abs(d[b]) < 0.02) b--; set(d.slice(Math.max(0, a - 800), Math.min(d.length, b + 800))); }),
      fx('↩ Undo', () => { if (undo.length) { buf = undo.pop(); sel = null; draw(); } })),
    h('div', { class: 'pgroup' }, h('b', { text: 'Loudness' }),
      fx('🔊 Louder', () => { const d = dataOf(); const [a, b] = region(); for (let i = a; i < b; i++) d[i] = U.clamp(d[i] * 1.5, -1, 1); set(d); }),
      fx('🔉 Quieter', () => { const d = dataOf(); const [a, b] = region(); for (let i = a; i < b; i++) d[i] *= 0.66; set(d); }),
      fx('📈 Normalize', () => { const d = dataOf(); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] = d[i] / m * 0.95; set(d); }),
      fx('Fade in', () => { const d = dataOf(); const [a, b] = sel || [0, Math.min(d.length, Math.round(buf.sampleRate * 0.4))]; for (let i = a; i < b; i++) d[i] *= (i - a) / (b - a); set(d); }),
      fx('Fade out', () => { const d = dataOf(); const [a, b] = sel || [Math.max(0, d.length - Math.round(buf.sampleRate * 0.5)), d.length]; for (let i = a; i < b; i++) d[i] *= 1 - (i - a) / (b - a); set(d); })),
    h('div', { class: 'pgroup' }, h('b', { text: 'Voice effects' }),
      fx('🐿 Chipmunk', () => set(resample(dataOf(), 1.5))),
      fx('👹 Monster', () => set(resample(dataOf(), 0.7))),
      fx('🤖 Robot', () => { const d = dataOf(), r = buf.sampleRate; for (let i = 0; i < d.length; i++) d[i] *= Math.sin(2 * Math.PI * 55 * i / r) * 1.4; set(d); }),
      fx('📻 Radio', () => { const d = dataOf(); let lp = 0, hp = 0, prev = 0; for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * 0.35; hp = 0.92 * (hp + lp - prev); prev = lp; d[i] = U.clamp(Math.tanh(hp * 3) * 0.7 + (Math.random() - 0.5) * 0.02, -1, 1); } set(d); }),
      fx('🏛 Echo', () => { const d = dataOf(), del = Math.round(buf.sampleRate * 0.22); const out = new Float32Array(d.length + del * 4); out.set(d); for (let i = 0; i < out.length - del; i++) out[i + del] += out[i] * 0.42; set(out.map(v => U.clamp(v, -1, 1))); }),
      fx('👻 Ghost (reverse echo)', () => { const d = dataOf().reverse(), del = Math.round(buf.sampleRate * 0.15); const out = new Float32Array(d.length + del * 5); out.set(d); for (let i = 0; i < out.length - del; i++) out[i + del] += out[i] * 0.5; out.reverse(); set(out.map(v => U.clamp(v * 0.8, -1, 1))); }),
      fx('⏪ Backwards', () => set(dataOf().reverse())),
      fx('🐢 Slower', () => set(resample(dataOf(), 0.85))), fx('🐇 Faster', () => set(resample(dataOf(), 1.18)))));
  function resample(d, k) { const n = Math.floor(d.length / k), out = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * k, a = Math.floor(x), f = x - a; out[i] = (d[a] || 0) * (1 - f) + (d[a + 1] || 0) * f; } return out; }
  const recBtn = h('button', { class: 'btn primary' }, '⏺ Record');
  recBtn.addEventListener('click', async () => {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); rec = null; recBtn.textContent = '⏺ Record'; recBtn.classList.remove('rec'); const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'audio/webm' }); await load(await blob.arrayBuffer()); };
      rec.start(); recBtn.textContent = '⏹ Stop recording'; recBtn.classList.add('rec');
    } catch (e) { E.toast('The microphone is blocked here. Allow it in your browser, or open Fizz Studio from your own computer. You can also import a sound file.', true); }
  });
  const pick = h('select', { class: 'in' }, h('option', { value: '', text: 'Open a project sound…' }), (E.project.assets || []).filter(a => a.type === 'sound').map(a => h('option', { value: a.id, text: a.name })));
  pick.addEventListener('change', async () => { const a = Fizz.Assets.find(pick.value); if (a) await load(dataURLtoBytes(a.data).buffer); });
  W.acts.append(recBtn,
    h('button', { class: 'btn small', onclick: async () => { const f = await E.pickFile('audio/*'); if (f) await load(await f.arrayBuffer()); } }, icon('upload'), 'Open a file'), pick,
    h('button', { class: 'btn small', onclick: () => src ? stopPlay() : play() }, icon('play'), 'Play / stop'),
    h('button', { class: 'btn small', onclick: () => { if (!buf) return; E.saveFile('voice.wav', wav(buf), 'audio/wav'); } }, icon('download'), 'Download WAV'),
    h('button', { class: 'btn small primary', onclick: async () => { if (!buf) return E.toast('Record or open a sound first.', true); const n = await E.askText('Name this sound', 'voice line'); if (!n) return; const bytes = wav(buf); const url = await E.bytesToDataURL(bytes, 'audio/wav'); E.addAsset(n.replace(/\.wav$/i, '') + '.wav', 'sound', 'wav', url, bytes.length); Fizz.Assets.setProject(E.project); Fizz.Assets.sounds.clear(); E.markDirty(); E.renderBottom(); E.toast(`Saved! Play it with  playSound "${n.replace(/\.wav$/i, '')}"  or pick it in a cutscene or dialogue.`); } }, icon('sound'), 'Save to project'));
  W.body.append(h('div', { class: 'sl' }, wave, info, effects));
  draw();
};
function wav(buffer) {
  const d = buffer.getChannelData(0), rate = buffer.sampleRate, n = d.length;
  const out = new DataView(new ArrayBuffer(44 + n * 2));
  const S = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  S(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); S(8, 'WAVE'); S(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); S(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
  return new Uint8Array(out.buffer);
}
T.wav = wav;
})();
