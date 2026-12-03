/*!
 * Fizz Studio — editor tools, part 3
 * Recipe builder, "explain this line", level check, embed code,
 * splitting models (pieces, colours) and auto-rigging characters.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz, U = Fizz.Util;
const T3 = Fizz.Tools3 = {};
const ED = () => window.FizzStudio && window.FizzStudio.ed;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = s => '"' + String(s == null ? '' : s).replace(/"/g, "'") + '"';
const isName = s => /^[A-Za-z_][A-Za-z0-9_]*$/.test(String(s || ''));

function css() {
  if (document.getElementById('fz-t3css')) return;
  const st = document.createElement('style'); st.id = 'fz-t3css';
  st.textContent = `.t3-row{display:grid;grid-template-columns:minmax(170px,1.5fr) 1fr 1fr 1fr auto;gap:6px;margin:6px 0;align-items:center}.t3-row select,.t3-row input{min-width:0}
.t3-code{background:#140e12;color:#ffd9a8;border-radius:10px;padding:10px;font:12.5px/1.5 "JetBrains Mono",monospace;white-space:pre;max-height:220px;overflow:auto;margin-top:8px}
.t3-sec{font:800 13px Nunito,sans-serif;opacity:.8;margin:10px 0 2px;text-transform:uppercase;letter-spacing:.06em}
.t3-issue{display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border-radius:10px;background:rgba(255,255,255,.04);margin:5px 0;font:600 13.5px Nunito,sans-serif}
.t3-issue b{font-weight:800}.t3-issue button{margin-left:auto;flex:none}
.t3-explain{border-top:1px solid rgba(255,255,255,.08);padding:7px 12px;font:600 13px/1.45 Nunito,sans-serif;color:#f3e6d8;background:rgba(255,200,120,.06);max-height:110px;overflow:auto}
.t3-explain code{font:600 12px "JetBrains Mono",monospace;background:rgba(0,0,0,.3);padding:1px 5px;border-radius:5px;color:#ffd166}`;
  document.head.appendChild(st);
}

/* ===================================================== Explain this line */
const KW = {
  if: 'checks something. The lines inside only run when it is true.',
  else: 'runs the lines below it when the <code>if</code> above was <b>not</b> true.',
  repeat: 'runs the lines inside again and again.',
  forever: 'runs the lines inside forever, again and again. Put a <code>wait</code> inside so the game doesn\'t freeze.',
  while: 'keeps running the lines inside for as long as the check is true.',
  for: 'goes through a list (or a range of numbers) one item at a time and runs the lines inside for each one.',
  function: 'makes your own command. The lines inside run whenever you use its name.',
  return: 'stops this function and gives back an answer.',
  break: 'jumps out of the loop it is in, right now.',
  global: 'makes a variable that every script can see, and that is kept when the scene changes.'
};
T3.explain = function (line, lines, at) {
  const D = Fizz.Docs; const raw = String(line || ''); const note = raw.trim().startsWith('#') ? '' : (raw.match(/\s#\s*([^"]*)$/) || [])[1]; const t = (note !== undefined && note !== '' ? raw.replace(/\s#[^"]*$/, '') : raw).trim();
  if (!t) return 'An empty line. It does nothing; it just makes the code easier to read.';
  if (t.startsWith('#')) return 'A <b>comment</b>: a note for people. Fizz skips it completely.';
  const parts = [];
  const strs = [...t.matchAll(/"([^"]*)"/g)].map(m => m[1]);
  const vars = [...t.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_.]*)\}/g)].map(m => m[1]);
  const first = t.split(/[\s(]/)[0];
  if (/^when\b/.test(t) || /^every\b/.test(t)) {
    const w2 = t.split(/\s+/).slice(0, 2).join(' ').replace(/"/g, ''), w3 = t.split(/\s+/).slice(0, 3).join(' ').replace(/"/g, '');
    const ev = (D.events || []).find(e => { const sy = e.syntax.replace(/"[^"]*"/g, '').trim(); return sy === w3 || sy === w2 || w3.startsWith(sy) && sy.split(' ').length >= 2; }) || (D.events || []).find(e => e.syntax.split(' ')[0] === t.split(' ')[0] && t.split(' ')[0] === 'every');
    parts.push(ev ? `An <b>event</b>: ${esc(ev.desc)}` : 'An <b>event</b>: the lines inside run when this happens.');
    if (/^when touch/.test(t) && strs[0]) parts.push(`Here: when this object touches anything named or tagged <code>${esc(strs[0])}</code>.`);
    if (/^when message/.test(t) && strs[0]) parts.push(`Here: when anything sends the message <code>${esc(strs[0])}</code> (with <code>broadcast</code>, a button, an item pickup, a cutscene…).${/^picked up /.test(strs[0]) ? ' "picked up …" is sent by itself when the player picks up that item.' : ''}${/^inspected /.test(strs[0]) ? ' "inspected …" is sent when the player puts that object down after looking at it.' : ''}${/ (started|finished)$/.test(strs[0]) ? ' A cutscene sends this by itself when it starts or finishes.' : ''}`);
    if (/^every/.test(t)) { const n = t.match(/every\s+([\d.]+)/); if (n) parts.push(`Here: every ${n[1]} second${n[1] === '1' ? '' : 's'}.`); }
    return parts.join(' ');
  }
  if (t === 'end') {
    let depth = 0; let opener = null;
    for (let i = (at || 0) - 1; i >= 0 && lines; i--) { const l = String(lines[i]).trim(); if (l === 'end') depth++; else if (/^(when|every|if|repeat|forever|while|for|function)\b/.test(l)) { if (depth === 0) { opener = l; break; } depth--; } }
    return `<b>end</b> closes a block${opener ? `: the one that started with <code>${esc(opener)}</code>` : ''}. Everything between them belongs to it.`;
  }
  const kw = first.toLowerCase();
  if (KW[kw]) {
    parts.push(`<b>${esc(kw)}</b> ${KW[kw]}`);
    if (kw === 'if' || kw === 'while') { const cond = t.replace(/^(if|while)\s+/, ''); parts.push(`The check here: <code>${esc(cond)}</code>.`); if (/has\(/.test(cond)) parts.push('<code>has("…")</code> is true when the player is carrying that item.'); if (/==/.test(cond)) parts.push('<code>==</code> means "is the same as".'); if (/>=|<=/.test(cond)) parts.push('<code>&gt;=</code> means "at least", <code>&lt;=</code> means "at most".'); }
    if (kw === 'repeat') { const n = t.match(/repeat\s+(\S+)\s+times/); if (n) parts.push(`Here it runs ${esc(n[1])} times.`); if (/until/.test(t)) parts.push('It stops as soon as the check after <code>until</code> is true.'); }
    if (kw === 'global') { const m = t.match(/^global\s+(\w+)\s*=\s*(.+)$/); if (m) parts.push(`This one is called <code>${esc(m[1])}</code> and starts as <code>${esc(m[2])}</code>.`); }
    return parts.join(' ');
  }
  // assignments
  const asg = t.match(/^([A-Za-z_][\w]*(?:\.[\w]+)?)\s*=\s*(.+)$/);
  if (asg && !/^[=]/.test(asg[2])) {
    const [, name, val] = asg;
    if (name.includes('.')) { const [obj, prop] = name.split('.'); parts.push(`Changes <b>${esc(prop)}</b> of the object called <code>${esc(obj)}</code> to <code>${esc(val)}</code>.`); if (prop === 'text') parts.push('<code>text</code> is what an on-screen text (UI Text) says.'); }
    else if (new RegExp('^' + name + '\\s*\\+\\s*([\\d.]+)$').test(val)) parts.push(`Adds ${esc(val.split('+')[1].trim())} to the variable <code>${esc(name)}</code>. Use this for counting.`);
    else if (new RegExp('^' + name + '\\s*-\\s*([\\d.]+)$').test(val)) parts.push(`Takes ${esc(val.split('-')[1].trim())} away from <code>${esc(name)}</code>.`);
    else parts.push(`Stores <code>${esc(val)}</code> in a variable called <code>${esc(name)}</code>, so you can use it later.`);
    if (vars.length) parts.push(`The <code>{${esc(vars[0])}}</code> part is replaced by the value of <code>${esc(vars[0])}</code>.`);
    return parts.join(' ');
  }
  // commands: Obj.cmd args / cmd args
  const m = t.match(/^(?:([A-Za-z_][\w]*)\.)?([A-Za-z_][\w]*)\s*(.*)$/);
  if (m) {
    const [, obj, cmd, rest] = m;
    const item = D.lookup ? D.lookup(cmd) : null;
    if (item) parts.push(`<b>${esc(cmd)}</b>: ${esc(item.desc)}`);
    else parts.push(`Runs <b>${esc(cmd)}</b>${/^[A-Z]/.test(cmd) ? ' (a command you made with <code>function</code>, or an object\'s name)' : ''}.`);
    if (obj) parts.push(`It is done to the object called <code>${esc(obj)}</code>${obj === 'Player' ? ' (the player)' : ''}.`);
    else if (item && /^(hide|show|destroy|glideTo|glideBy|move|turn|spin|setColor|say|jump)$/.test(cmd) && !rest) parts.push('No object name in front, so it is done to the object this script is on.');
    if (rest) parts.push(`Details given: <code>${esc(rest)}</code>.`);
    if (cmd === 'jumpscare' && obj) parts.push('With a name in front, the camera zooms into that monster\'s face.');
    if (vars.length) parts.push(`<code>{${esc(vars[0])}}</code> is replaced by the value of <code>${esc(vars[0])}</code>.`);
    const fns = [...rest.matchAll(/([a-zA-Z_]\w*)\(/g)].map(x => x[1]).filter(f => D.lookup && D.lookup(f));
    for (const f of fns.slice(0, 2)) parts.push(`<code>${esc(f)}()</code>: ${esc(D.lookup(f).desc)}`);
    return parts.join(' ');
  }
  return 'Fizz will try to run this line. If it is red, click the message at the bottom to see what is wrong.';
};

/* ===================================================== Recipe builder */
const EVENTS = [['start', 'The game starts'], ['touch', 'The player touches this'], ['interact', 'The player presses E on this'], ['click', 'This is clicked'], ['key', 'A key is pressed'], ['message', 'A message is received'], ['pickup', 'The player picks up an item'], ['collect', 'The player has collected N items'], ['every', 'Every few seconds']];
const ACTIONS = [
  ['sound', 'Play a sound', ['sound']], ['message', 'Show a message', ['text']], ['hide', 'Hide an object', ['object']], ['show', 'Show an object', ['object']],
  ['open', 'Open a door', ['object']], ['unlock', 'Unlock a door', ['object']], ['moveby', 'Slide an object', ['object', 'xyz', 'seconds']],
  ['give', 'Give the player an item', ['item', 'number']], ['take', 'Take an item away', ['item']], ['add', 'Add to a counter', ['var', 'number']], ['set', 'Set a counter', ['var', 'number']],
  ['scene', 'Go to a scene', ['scene']], ['win', 'The player wins', ['text']], ['lose', 'The player loses', ['text']], ['cutscene', 'Play a cutscene', ['cutscene']], ['dialogue', 'Start a dialogue', ['dialogue']],
  ['shake', 'Shake the screen', []], ['burst', 'Particle burst', ['effect']], ['spawn', 'Spawn a copy of', ['object']], ['scare', 'Jumpscare', ['object?']], ['broadcast', 'Send a message', ['text']], ['wait', 'Wait', ['seconds']], ['destroy', 'Remove this object', []], ['jump', 'Make the player jump', ['number']], ['save', 'Save the game', []]
];
function actionCode(a) {
  const v = a.v || {};
  switch (a.k) {
    case 'sound': return `playSound ${q(v.sound || 'coin')}`;
    case 'message': return `showMessage ${q(v.text || 'Hello!')}, 3`;
    case 'hide': return v.object && isName(v.object) ? `${v.object}.hide` : 'hide';
    case 'show': return v.object && isName(v.object) ? `${v.object}.show` : 'show';
    case 'open': return `open ${v.object || 'Door'}`;
    case 'unlock': return `unlock ${v.object || 'Door'}`;
    case 'moveby': return `${v.object && isName(v.object) ? v.object + '.' : ''}glideBy (${v.xyz || '0, 3, 0'}), ${v.seconds || 1}`;
    case 'give': return `give ${q(v.item || 'Key')}${+v.number > 1 ? ', ' + v.number : ''}`;
    case 'take': return `take ${q(v.item || 'Key')}`;
    case 'add': return `${v.var || 'score'} = ${v.var || 'score'} + ${v.number || 1}`;
    case 'set': return `${v.var || 'score'} = ${v.number || 0}`;
    case 'scene': return `loadScene ${q(v.scene || 'Level 2')}`;
    case 'win': return `win ${q(v.text || 'You win!')}`;
    case 'lose': return `lose ${q(v.text || 'Game over')}`;
    case 'cutscene': return `playCutscene ${q(v.cutscene || 'Intro')}`;
    case 'dialogue': return `startDialogue ${q(v.dialogue || 'Talk')}`;
    case 'shake': return 'shake 0.4, 0.6';
    case 'burst': return `burst ${q(v.effect || 'confetti')}`;
    case 'spawn': return `spawn ${q(v.object || 'Coin')}, position + (0, 2, 0)`;
    case 'scare': return v.object && isName(v.object) ? `${v.object}.jumpscare` : 'jumpscare';
    case 'broadcast': return `broadcast ${q(v.text || 'something happened')}`;
    case 'wait': return `wait ${v.seconds || 1}`;
    case 'destroy': return 'destroy';
    case 'jump': return `Player.jump ${v.number || 6}`;
    case 'save': return 'save 1';
  }
  return '';
}
function recipeCode(r) {
  const ind = '    ', lines = [], globals = [];
  const acts = r.actions.map(actionCode).filter(Boolean);
  for (const a of r.actions) if ((a.k === 'add' || a.k === 'set') && !globals.includes(a.v.var || 'score')) globals.push(a.v.var || 'score');
  let head;
  switch (r.event) {
    case 'start': head = 'when start'; break;
    case 'touch': head = 'when touch "Player"'; break;
    case 'interact': head = 'when interact'; break;
    case 'click': head = 'when clicked'; break;
    case 'key': head = `when key pressed ${q(r.key || 'e')}`; break;
    case 'message': head = `when message ${q(r.msg || 'door open')}`; break;
    case 'pickup': head = `when message ${q('picked up ' + (r.item || 'Key'))}`; break;
    case 'collect': head = `when message ${q('picked up ' + (r.item || 'Coin'))}`; break;
    case 'every': head = `every ${r.secs || 2} seconds`; break;
  }
  const counter = 'got' + String(r.item || 'Coin').replace(/[^A-Za-z0-9]/g, '');
  if (r.event === 'collect') globals.unshift(counter);
  for (const g of globals) lines.push(`global ${g} = 0`);
  if (globals.length) lines.push('');
  lines.push('# Made with the recipe builder');
  lines.push(head);
  let body = acts.map(a => a);
  let cond = '';
  if (r.cond === 'has') cond = `has(${q(r.condItem || 'Key')})`;
  else if (r.cond === 'var') cond = `${r.condVar || 'score'} ${r.condOp || '>='} ${r.condVal || 10}`;
  if (r.event === 'collect') { lines.push(ind + `${counter} = ${counter} + 1`); const c2 = `${counter} >= ${r.count || 5}`; cond = cond ? `${c2} and ${cond}` : c2; }
  if (cond) { lines.push(ind + 'if ' + cond); body.forEach(b => lines.push(ind + ind + b)); if (r.elseText) { lines.push(ind + 'else'); lines.push(ind + ind + `showMessage ${q(r.elseText)}, 3`); } lines.push(ind + 'end'); }
  else body.forEach(b => lines.push(ind + b));
  lines.push('end');
  return lines.join('\n') + '\n';
}
T3.recipe = async function () {
  const ed = ED(); if (!ed) return; css();
  const h = ed.h, pr = ed.project;
  const objs = () => { const names = new Set(); for (const sc of pr.scenes) for (const o of sc.objects) if (o.name) names.add(o.name); return [...names].sort(); };
  const opt = (list, val) => list.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return h('option', { value: v, text: l, selected: v === val ? true : null }); });
  const r = { event: 'touch', cond: 'none', actions: [{ k: 'sound', v: { sound: 'coin' } }, { k: 'add', v: { var: 'score', number: 1 } }, { k: 'destroy', v: {} }] };
  const sel = ed.byId && window.FizzStudio.S.sel ? ed.byId(window.FizzStudio.S.sel) : null;
  const wrap = h('div', {});
  const code = h('div', { class: 't3-code' });
  const sounds = ['coin', 'jump', 'hit', 'hurt', 'win', 'lose', 'click', 'powerup', 'pop', 'bell', 'ding', 'boom', 'laser', 'magic', 'unlock', 'creak', 'scream', 'growl', 'splash', 'whoosh'].concat((pr.assets || []).filter(a => a.type === 'sound').map(a => a.name));
  const field = (kind, a) => {
    const v = a.v;
    const inp = (key, ph, type) => { const i = h('input', { class: 'in', placeholder: ph, value: v[key] || '' }); if (type) i.type = type; i.addEventListener('input', () => { v[key] = i.value; refresh(false); }); return i; };
    const pick = (key, list, first) => { const s = h('select', { class: 'in' }, h('option', { value: '', text: first }), opt(list, v[key])); s.addEventListener('change', () => { v[key] = s.value; refresh(false); }); return s; };
    switch (kind) {
      case 'sound': return pick('sound', sounds, 'Sound…');
      case 'text': return inp('text', 'Text');
      case 'object': return pick('object', objs(), 'Object…');
      case 'object?': return pick('object', objs(), '(full-screen picture)');
      case 'xyz': return inp('xyz', 'x, y, z  e.g. 0, 3, 0');
      case 'seconds': return inp('seconds', 'Seconds', 'number');
      case 'item': return inp('item', 'Item name');
      case 'number': return inp('number', 'Number', 'number');
      case 'var': return inp('var', 'Counter name (no spaces)');
      case 'scene': return pick('scene', pr.scenes.map(s => s.name), 'Scene…');
      case 'cutscene': return pick('cutscene', (pr.cutscenes || []).map(s => s.name), 'Cutscene…');
      case 'dialogue': return pick('dialogue', (pr.dialogues || []).map(s => s.name), 'Dialogue…');
      case 'effect': return pick('effect', ['confetti', 'sparkle', 'smoke', 'boom', 'hearts', 'fire', 'sparks', 'magic', 'explosion', 'stars', 'bubbles'], 'Effect…');
    }
    return h('span');
  };
  function render() {
    wrap.innerHTML = '';
    const ev = h('select', { class: 'in' }, opt(EVENTS, r.event)); ev.addEventListener('change', () => { r.event = ev.value; render(); });
    const evRow = h('div', { class: 't3-row', style: { gridTemplateColumns: '2fr 1fr 1fr' } }, ev);
    const mk = (key, ph) => { const i = h('input', { class: 'in', placeholder: ph, value: r[key] || '' }); i.addEventListener('input', () => { r[key] = i.value; refresh(false); }); return i; };
    if (r.event === 'key') evRow.append(mk('key', 'Key, e.g. e'));
    if (r.event === 'message') evRow.append(mk('msg', 'Message'));
    if (r.event === 'pickup' || r.event === 'collect') evRow.append(mk('item', 'Item name'));
    if (r.event === 'collect') evRow.append(mk('count', 'How many'));
    if (r.event === 'every') evRow.append(mk('secs', 'Seconds'));
    const cd = h('select', { class: 'in' }, opt([['none', 'Always'], ['has', 'Only if the player has an item'], ['var', 'Only if a counter is…']], r.cond)); cd.addEventListener('change', () => { r.cond = cd.value; render(); });
    const cdRow = h('div', { class: 't3-row', style: { gridTemplateColumns: '2fr 1fr 1fr 1fr' } }, cd);
    if (r.cond === 'has') cdRow.append(mk('condItem', 'Item name'));
    if (r.cond === 'var') { cdRow.append(mk('condVar', 'Counter')); const op = h('select', { class: 'in' }, opt([['>=', 'at least'], ['==', 'exactly'], ['<=', 'at most'], ['>', 'more than'], ['<', 'less than']], r.condOp || '>=')); op.addEventListener('change', () => { r.condOp = op.value; refresh(false); }); cdRow.append(op, mk('condVal', 'Number')); }
    if (r.cond !== 'none') cdRow.append(mk('elseText', 'Otherwise say… (optional)'));
    wrap.append(h('div', { class: 't3-sec', text: '1. When…' }), evRow, h('div', { class: 't3-sec', text: '2. Check (optional)' }), cdRow, h('div', { class: 't3-sec', text: '3. Then do…' }));
    r.actions.forEach((a, i) => {
      const def = ACTIONS.find(x => x[0] === a.k) || ACTIONS[0];
      const s = h('select', { class: 'in' }, opt(ACTIONS.map(x => [x[0], x[1]]), a.k)); s.addEventListener('change', () => { a.k = s.value; a.v = {}; render(); });
      const row = h('div', { class: 't3-row' }, s, ...def[2].map(k => field(k, a)));
      while (row.children.length < 4) row.append(h('span'));
      row.append(h('button', { class: 'btn small ghost', title: 'Remove', onclick: () => { r.actions.splice(i, 1); render(); } }, '✕'));
      wrap.append(row);
    });
    wrap.append(h('button', { class: 'btn small', onclick: () => { r.actions.push({ k: 'sound', v: { sound: 'ding' } }); render(); } }, '+ Add another thing to do'));
    wrap.append(h('div', { class: 't3-sec', text: 'Your code' }), code);
    refresh(false);
  }
  function refresh() { code.textContent = recipeCode(r); }
  render();
  const target = sel ? `"${sel.name}"` : 'a new object called "Recipe"';
  const ok = await ed.modal('🧪 Recipe builder', `Pick what happens, and Fizz writes the code for you. It goes on ${target}.`, [{ label: 'Cancel', value: null }, { label: 'Add to my game', value: 'ok', primary: true }], wrap);
  if (!ok) return;
  let o = sel;
  if (!o) { o = Fizz.newObject('Recipe', []); ed.insertList([o]); }
  if (r.event === 'interact' && !o.components.some(c => c.type === 'Interactable')) o.components.push(Fizz.makeComponent('Interactable', {}));
  if ((r.event === 'touch' || r.event === 'click') && !o.components.some(c => c.type === 'Collider')) o.components.push(Fizz.makeComponent('Collider', {}));
  const s = { id: U.id('sc'), name: (o.name || 'Recipe') + ' recipe', code: recipeCode(r), lang: 'fizz' };
  let n = 2; while (pr.scripts.some(x => x.name === s.name)) s.name = (o.name || 'Recipe') + ' recipe ' + n++;
  pr.scripts.push(s); o.components.push({ type: 'Script', script: s.id, vars: {} });
  ed.commit(); ed.renderAll(); ed.toast('Recipe added! Press Play to try it, or open the script to see the code.');
};
T3.recipeCode = recipeCode;
{ const base = T3.explain; T3.explain = function (line, lines, at) { const out = base(line, lines, at); const m = String(line || '').match(/^\s*\S.*?\s#\s*([^"]*)$/); if (!m) return out; const rg = m[1].match(/(-?[\d.]+)\s*(?:to|-|\.\.)\s*(-?[\d.]+)/); return out + ` The note after <code>#</code> is a comment${rg ? `; "${esc(m[1].trim())}" also makes this a slider from ${rg[1]} to ${rg[2]} in the Inspector` : ''}.`; }; }

/* ===================================================== Level check */
T3.levelCheck = function () {
  const ed = ED(); if (!ed) return; css();
  const pr = ed.project, issues = [];
  const add = (sev, text, go) => issues.push({ sev, text, go });
  const allObjs = []; for (const sc of pr.scenes) for (const o of sc.objects) allObjs.push({ o, sc });
  const names = new Set(allObjs.map(x => String(x.o.name || '').toLowerCase()));
  const comp = (o, t) => (o.components || []).find(c => c.type === t);
  const code = (pr.scripts || []).map(s => s.code).join('\n');
  const story = JSON.stringify(pr.cutscenes || []) + JSON.stringify(pr.dialogues || []);
  const mentioned = n => (code + story).toLowerCase().includes(String(n).toLowerCase());
  if (!pr.scenes.find(s => s.id === pr.startScene)) add('err', 'The game has no start scene. Pick one in Project › Starts in.');
  let canWin = /\bwin\b/.test(code) || (pr.cutscenes || []).some(c => c.then === 'win') || allObjs.some(x => (x.o.components || []).some(c => c.type === 'AIBrain' && (c.states || []).some(s => (s.rules || []).some(r => r.then === 'win'))));
  if (!canWin) add('tip', 'Nothing in your game makes the player <b>win</b>. Add <code>win "…"</code> somewhere, or a cutscene that ends with Win.');
  for (const sc of pr.scenes) {
    const os = sc.objects;
    const players = os.filter(o => comp(o, 'PlayerController'));
    if (!players.length && !os.some(o => comp(o, 'Camera'))) add('warn', `Scene <b>${esc(sc.name)}</b> has no player and no camera, so there is nothing to see.`);
    if (players.length > 1) add('err', `Scene <b>${esc(sc.name)}</b> has ${players.length} players. Only one can be controlled.`, { scene: sc.id, id: players[1].id });
    for (const p of players) {
      const pp = p.transform.position, ps = p.transform.scale || [1, 1, 1];
      if (pp[1] < -5) add('err', `The player in <b>${esc(sc.name)}</b> starts far below the ground (y ${pp[1]}).`, { scene: sc.id, id: p.id });
      // stuck inside something solid?
      for (const o of os) {
        if (o === p || !comp(o, 'Collider') || comp(o, 'Collider').isTrigger || !comp(o, 'MeshRenderer') || o.parent) continue;
        if ((comp(o, 'MeshRenderer').shape || 'cube') !== 'cube' || (o.transform.rotation || [0, 0, 0]).some(v => Math.abs(v) > 1)) continue;
        const op = o.transform.position, s = o.transform.scale || [1, 1, 1];
        const inside = Math.abs(pp[0] - op[0]) < s[0] / 2 - 0.05 && Math.abs(pp[2] - op[2]) < s[2] / 2 - 0.05 && Math.abs(pp[1] - op[1]) < s[1] / 2 + (ps[1] || 1) * 0.5;
        if (inside) { add('err', `The player in <b>${esc(sc.name)}</b> starts inside <b>${esc(o.name)}</b> and will get stuck or pushed out.`, { scene: sc.id, id: p.id }); break; }
      }
      const ground = os.some(o => { const c = comp(o, 'Collider'); if (!c || c.isTrigger || o === p) return false; const op = o.transform.position, s = o.transform.scale || [1, 1, 1]; return op[1] < pp[1] && Math.abs(op[0] - pp[0]) <= Math.max(1, s[0] / 2 + 0.5) && Math.abs(op[2] - pp[2]) <= Math.max(1, s[2] / 2 + 0.5); }) || os.some(o => comp(o, 'InfiniteWorld'));
      if (!ground && !sc.settings?.twoD) add('warn', `Nothing solid is under the player in <b>${esc(sc.name)}</b>, so they may fall forever.`, { scene: sc.id, id: p.id });
    }
    for (const o of os) {
      const door = comp(o, 'Door');
      if (door && door.key) { const has = allObjs.some(x => (x.o.components || []).some(c => c.type === 'Item' && String(c.name || x.o.name).toLowerCase() === String(door.key).toLowerCase())) || new RegExp('give\\s+"' + door.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"', 'i').test(code); if (!has) add('err', `Door <b>${esc(o.name)}</b> needs the key "${esc(door.key)}", but there is no item called that anywhere.`, { scene: sc.id, id: o.id }); }
      const it = comp(o, 'Item');
      if (it && o.active === false && !mentioned(o.name)) add('warn', `Item <b>${esc(o.name)}</b> starts hidden and nothing ever shows it, so it can never be picked up.`, { scene: sc.id, id: o.id });
      const kp = comp(o, 'Keypad'); if (kp && !String(kp.code || '').trim()) add('err', `Keypad <b>${esc(o.name)}</b> has no code.`, { scene: sc.id, id: o.id });
      const ct = comp(o, 'CutsceneTrigger'); if (ct && ct.cutscene && !(pr.cutscenes || []).some(c => U.sameText ? c.name.toLowerCase() === ct.cutscene.toLowerCase() : c.name === ct.cutscene)) add('err', `<b>${esc(o.name)}</b> plays a cutscene called "${esc(ct.cutscene)}" that doesn't exist.`, { scene: sc.id, id: o.id });
      const tk = comp(o, 'Talker'); if (tk && tk.mode === 'dialogue' && tk.dialogue && !(pr.dialogues || []).some(d => d.name.toLowerCase() === String(tk.dialogue).toLowerCase())) add('err', `<b>${esc(o.name)}</b> starts a dialogue "${esc(tk.dialogue)}" that doesn't exist.`, { scene: sc.id, id: o.id });
      if (o.transform.position[1] < -60) add('warn', `<b>${esc(o.name)}</b> is very far below the world (y ${o.transform.position[1]}).`, { scene: sc.id, id: o.id });
      if (comp(o, 'Joint') && !comp(o, 'Rigidbody')) add('err', `<b>${esc(o.name)}</b> has a Joint but no Rigidbody, so it can't move.`, { scene: sc.id, id: o.id });
    }
  }
  // scripts
  const cmdNames = new Set(); try { for (const c of Fizz.Docs.categories) for (const i of c.items) cmdNames.add(i.syntax.split(/[\s(]/)[0].replace(/^thing\./, '').toLowerCase()); } catch (e) { /* */ }
  const skip = new Set(['player', 'me', 'other', 'camera', 'list', 'text', 'thing', 'math']);
  for (const s of pr.scripts || []) {
    if (s.lang === 'js') continue;
    let chk = null; try { chk = Fizz.Lang.check(s.code, {}); } catch (e) { chk = null; }
    if (chk && chk.error) add('err', `Script <b>${esc(s.name)}</b> has a mistake on line ${chk.error.line}: ${esc(chk.error.message)}`, { script: s.id, line: chk.error.line });
    const lines = s.code.split('\n');
    lines.forEach((ln, i) => {
      const l = ln.replace(/#.*$/, '').replace(/"[^"]*"/g, '""');
      for (const m of l.matchAll(/\b([A-Z][A-Za-z0-9_]*)\.(\w+)/g)) { const nm = m[1]; if (skip.has(nm.toLowerCase()) || names.has(nm.toLowerCase())) continue; const isFn = new RegExp('function\\s+' + nm + '\\b').test(code); if (!isFn) add('warn', `Script <b>${esc(s.name)}</b> line ${i + 1} uses <code>${esc(nm)}</code>, but no object has that name.`, { script: s.id, line: i + 1 }); }
      for (const m of ln.matchAll(/loadScene\s+"([^"]+)"/g)) if (!pr.scenes.some(sc => sc.name.toLowerCase() === m[1].toLowerCase())) add('err', `Script <b>${esc(s.name)}</b> line ${i + 1} goes to scene "${esc(m[1])}", which doesn't exist.`, { script: s.id, line: i + 1 });
      for (const m of ln.matchAll(/playCutscene\s+"([^"]+)"/g)) if (!(pr.cutscenes || []).some(c => c.name.toLowerCase() === m[1].toLowerCase())) add('err', `Script <b>${esc(s.name)}</b> line ${i + 1} plays cutscene "${esc(m[1])}", which doesn't exist.`, { script: s.id, line: i + 1 });
      for (const m of ln.matchAll(/startDialogue\s+"([^"]+)"/g)) if (!(pr.dialogues || []).some(c => c.name.toLowerCase() === m[1].toLowerCase())) add('err', `Script <b>${esc(s.name)}</b> line ${i + 1} starts dialogue "${esc(m[1])}", which doesn't exist.`, { script: s.id, line: i + 1 });
    });
    if (/^\s*forever\b/m.test(s.code) && !/\b(wait|glideTo|glideBy|glide|popup|ask|choose|playCutscene|followPath)\b/.test(s.code)) add('warn', `Script <b>${esc(s.name)}</b> has a <code>forever</code> loop with no <code>wait</code>. That can freeze the game.`, { script: s.id });
  }
  // cutscenes & dialogues
  for (const c of pr.cutscenes || []) for (const st of c.steps || []) { const keys = st.type === 'camera' ? ['camera', 'target'] : ['move', 'rotate', 'show', 'hide', 'animation', 'anim'].includes(st.type) ? ['object', 'to', 'faceTo'] : st.type === 'say' ? [] : []; for (const key of keys) { const v = st[key]; if (!v || typeof v !== 'string' || /^\s*-?\d/.test(v) || v === 'Player' || names.has(v.toLowerCase())) continue; add('warn', `Cutscene <b>${esc(c.name)}</b> (${esc(st.type)} step) uses "${esc(v)}", but no object has that name.`); } }
  if ((pr.cutscenes || []).some(c => c.then === 'scene' && c.thenValue && !pr.scenes.some(s => s.name.toLowerCase() === String(c.thenValue).toLowerCase()))) add('err', 'A cutscene goes to a scene that doesn\'t exist when it ends.');
  for (const d of pr.dialogues || []) { const ids = new Set((d.nodes || []).map(n => n.id)); for (const n of d.nodes || []) { for (const go of [n.next].concat((n.choices || []).map(c => c.goto))) if (go && go !== 'end' && !ids.has(go)) add('err', `Dialogue <b>${esc(d.name)}</b>: "${esc(n.id)}" goes to "${esc(go)}", which doesn't exist.`); } }
  const size = JSON.stringify(pr).length; if (size > 25e6) add('warn', `Your project is big (${Math.round(size / 1e6)} MB). It may load slowly; remove pictures or models you don't use.`);
  // show
  const uniq = []; const seen = new Set(); for (const i of issues) { if (seen.has(i.text)) continue; seen.add(i.text); uniq.push(i); }
  const order = { err: 0, warn: 1, tip: 2 }; uniq.sort((a, b) => order[a.sev] - order[b.sev]);
  const h = ed.h, list = h('div', { style: { maxHeight: '420px', overflow: 'auto' } });
  if (!uniq.length) list.append(h('div', { class: 't3-issue' }, '✅', h('span', { text: 'No problems found. Nice work!' })));
  for (const i of uniq) {
    const row = h('div', { class: 't3-issue' }, h('span', { text: i.sev === 'err' ? '❌' : i.sev === 'warn' ? '⚠️' : '💡' }));
    const tx = h('span'); tx.innerHTML = i.text; row.append(tx);
    if (i.go) row.append(h('button', { class: 'btn small', onclick: () => { try { if (i.go.script) { window.FizzStudio.openScript ? window.FizzStudio.openScript(i.go.script, i.go.line) : ed.openScript(i.go.script, i.go.line); } else { if (i.go.scene && window.FizzStudio.switchScene) window.FizzStudio.switchScene(i.go.scene); ed.select(i.go.id); } } catch (e) { /* */ } } }, 'Show me'));
    list.append(row);
  }
  const counts = { err: uniq.filter(x => x.sev === 'err').length, warn: uniq.filter(x => x.sev === 'warn').length };
  ed.modal('🔎 Level check', `${counts.err} problem${counts.err === 1 ? '' : 's'} and ${counts.warn} warning${counts.warn === 1 ? '' : 's'}. Fix the ❌ ones first.`, [{ label: 'Close', value: 'ok', primary: true }], list);
  return uniq;
};

/* ===================================================== Embed anywhere */
T3.embed = async function () {
  const ed = ED(); if (!ed) return; css();
  const pr = ed.project, h = ed.h;
  const pub = pr.publish || {}, db = (pub.databaseURL || (pr.multiplayer || {}).databaseURL || '').replace(/\/+$/, '');
  if (!pub.id || !db) { const go = await ed.confirmBox('Publish first?', 'To embed your game on another website, it needs a link. Publish it online first (free, uses your Firebase database).', 'Publish now'); if (go && Fizz.Tools && Fizz.Tools.publish) await Fizz.Tools.publish(); return; }
  const base = location.href.replace(/[^/]*([?#].*)?$/, '');
  const url = `${base}play.html?game=${encodeURIComponent(pub.id)}&db=${encodeURIComponent(db)}`;
  const w = h('input', { class: 'in', type: 'number', value: 960 }), hh = h('input', { class: 'in', type: 'number', value: 600 });
  const box = h('textarea', { class: 'in', style: { height: '96px', fontFamily: 'JetBrains Mono, monospace', fontSize: '12px' } });
  const make = () => { box.value = `<iframe src="${url}" width="${w.value}" height="${hh.value}" style="border:0;border-radius:12px;max-width:100%" allow="fullscreen; autoplay; gamepad" allowfullscreen title="${esc(pr.name || 'Fizz game')}"></iframe>`; };
  w.addEventListener('input', make); hh.addEventListener('input', make); make();
  const copy = h('button', { class: 'btn small primary', onclick: async () => { try { await navigator.clipboard.writeText(box.value); ed.toast('Copied! Paste it into any website.'); } catch (e) { box.select(); } } }, 'Copy code');
  const body = h('div', {}, h('div', { class: 'f' }, h('label', { text: 'Width' }), w), h('div', { class: 'f' }, h('label', { text: 'Height' }), hh), box, copy,
    h('div', { class: 'card-desc', html: 'Works on Google Sites (Insert › Embed › Embed code), Wix, WordPress, Notion (/embed), blogs and your own pages. For itch.io, use File › Export game and upload the HTML file instead.' }));
  ed.modal('🌐 Embed your game anywhere', 'Paste this code into any website to show your game right there.', [{ label: 'Done', value: 'ok', primary: true }], body);
};

/* ===================================================== Splitting & auto-rig */
function modelBase(o) { const mr = (o.components || []).find(c => c.type === 'MeshRenderer'); if (!mr || mr.shape !== 'model' || !mr.model) return null; const [base, spec] = String(mr.model).split('::'); if (spec && spec[0] !== '-') return null; return { mr, base, removed: spec ? spec.slice(1).split(/,(?![^(]*\))/).filter(Boolean) : [] }; }
T3.isModel = o => !!modelBase(o);
async function tplOf(base) { try { return await Fizz.Assets.loadModel(base); } catch (e) { return null; } }
function addPieces(o, info, pieces, opts) {
  const ed = ED(), FS = window.FizzStudio; opts = opts || {};
  const made = [];
  for (const pc of pieces) {
    const id = info.base + '::' + pc.tok;
    const pt = Fizz.Assets.modelSync(id); if (!pt) continue;
    const c = Fizz.newObject(ed.uniqueName(pc.name), [{ type: 'MeshRenderer', shape: 'model', model: id, color: info.mr.color || '#ffffff' }].concat(opts.colliders === false ? [] : [{ type: 'Collider', shape: 'box' }]));
    const cc = pt.partCenter || { x: 0, y: 0, z: 0 }; c.transform.position = [cc.x, cc.y, cc.z].map(v => Math.round(v * 1000) / 1000);
    c.parent = o.id; ed.insertList([c], o.id, { keepPos: true });
    made.push(c);
  }
  info.mr.model = info.base + '::-' + info.removed.concat(pieces.map(p => p.tok)).join(',');
  if (opts.rootCollider === 'none') o.components = o.components.filter(c => c.type !== 'Collider');
  ed.refreshNode(o); ed.renderAll(); ed.commit();
  return made;
}
/** Split a model into its connected pieces (works even when it is one mesh). */
T3.splitPieces = async function (o) {
  const ed = ED(); const info = modelBase(o); if (!info) return;
  const tpl = await tplOf(info.base); if (!tpl) return ed.toast('That model has not loaded yet.', true);
  if (tpl.skinned) return ed.toast('This model is already rigged (it has bones), so it animates by itself.', true);
  let isl = Fizz.Assets.modelIslands(tpl).filter(x => x.tris.length >= 1);
  if (isl.length < 2) return ed.toast('This model is one single connected piece. Try "Split by colour" or "Auto-rig", or use a Cut Box.', true);
  // too many tiny bits: join each small one to the nearest big one
  const big = isl.filter(x => x.tris.length >= 6 || isl.length <= 40);
  const groups = big.map(x => [x]);
  for (const x of isl) if (!big.includes(x)) { let best = 0, bd = Infinity; groups.forEach((g, i) => { const d = g[0].center.distanceTo(x.center); if (d < bd) { bd = d; best = i; } }); groups[best].push(x); }
  while (groups.length > 60) { groups.sort((a, b) => a.reduce((s, x) => s + x.tris.length, 0) - b.reduce((s, x) => s + x.tris.length, 0)); const g = groups.shift(); let best = 0, bd = Infinity; groups.forEach((h2, i) => { const d = h2[0].center.distanceTo(g[0].center); if (d < bd) { bd = d; best = i; } }); groups[best].push(...g); }
  const tokOf = g => { const byMesh = new Map(); for (const x of g) { if (!byMesh.has(x.path)) byMesh.set(x.path, []); byMesh.get(x.path).push(x.idx); } return [...byMesh.entries()].map(([p, ids]) => `i(${p}|${ids.join(',')})`).join('+'); };
  const box = tpl.root ? new (Fizz.libs.THREE.Box3)().setFromObject(tpl.root) : null;
  const where = c => { if (!box) return ''; const s = box.getSize(new Fizz.libs.THREE.Vector3()), n = c.clone().sub(box.min); const y = n.y / (s.y || 1), x = n.x / (s.x || 1); return (y > 0.7 ? 'Top' : y < 0.3 ? 'Bottom' : 'Middle') + (x < 0.33 ? ' left' : x > 0.66 ? ' right' : ''); };
  const pieces = groups.map((g, i) => ({ tok: tokOf(g), name: `${where(g[0].center)} piece ${i + 1}` }));
  const ok = await ed.confirmBox('Split into ' + pieces.length + ' pieces?', `Each connected part of "${o.name}" becomes its own object inside it, in the same place. Then you can move, rotate, hide or animate each one, or add a Door, Joint or Rig.`, 'Split it');
  if (!ok) return;
  const made = addPieces(o, info, pieces, { rootCollider: 'none' });
  ed.toast(`Split into ${made.length} pieces. Click one in the Hierarchy to move it.`);
  return made;
};
/** Split by colour (material). */
T3.splitColours = async function (o) {
  const ed = ED(); const info = modelBase(o); if (!info) return;
  const tpl = await tplOf(info.base); if (!tpl) return;
  const byMat = new Map();
  const walk = (n, path) => { if (n.isMesh && n.visible) { const mats = Array.isArray(n.material) ? n.material : [n.material]; const g = n.geometry; const groups = g.groups && g.groups.length ? g.groups : [{ materialIndex: 0 }]; const used = new Set(groups.map(x => x.materialIndex || 0)); for (const mi of used) { const m = mats[mi] || mats[0]; const key = (m && m.name) || (m && m.color ? '#' + m.color.getHexString() : 'colour'); if (!byMat.has(key)) byMat.set(key, []); byMat.get(key).push(`m(${path}|${mi})`); } } n.children.forEach((ch, i) => walk(ch, path === '' ? String(i) : path + '.' + i)); };
  walk(tpl.root, '');
  if (byMat.size < 2) return ed.toast('This model only uses one colour/material. Try "Split into pieces" or "Auto-rig".', true);
  const pieces = [...byMat.entries()].map(([k, toks]) => ({ tok: toks.join('+'), name: String(k).replace(/^#/, 'Colour ').slice(0, 30) || 'Colour' }));
  if (!(await ed.confirmBox(`Split into ${pieces.length} colours?`, 'Every part that uses the same colour or material becomes one object.', 'Split it'))) return;
  const made = addPieces(o, info, pieces, { rootCollider: 'none' });
  ed.toast(`Split into ${made.length} colour groups.`);
  return made;
};
/** Auto-rig a character model: finds head, arms and legs, splits them and adds a Character Rig. */
T3.autoRig = async function (o, opts) {
  const ed = ED(); opts = opts || {}; const info = modelBase(o); if (!info) return;
  const tpl = await tplOf(info.base); if (!tpl) return ed.toast('That model has not loaded yet.', true);
  if (tpl.skinned) { if (!o.components.some(c => c.type === 'Rig')) { o.components.push(Fizz.makeComponent('Rig', {})); ed.commit(); ed.renderAll(); } return ed.toast('This model already has bones, so I just added a Character Rig. It will walk and animate by itself.'); }
  const THREE = Fizz.libs.THREE;
  tpl.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tpl.root), size = box.getSize(new THREE.Vector3());
  const H = size.y, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, pad = Math.max(size.x, size.z, H);
  // which way does it face? arms stick out sideways, so the wide direction is left-right
  const pts = []; { const v = new THREE.Vector3(); tpl.root.traverse(m => { if (!m.isMesh) return; const P = m.geometry.attributes.position; const step = Math.max(1, Math.floor(P.count / 6000)); for (let i = 0; i < P.count; i += step) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pts.push([v.x, v.y, v.z]); } }); }
  const pct = (arr, f) => { const a = arr.slice().sort((x, y) => x - y); return a.length ? a[Math.floor(a.length * f)] : 0; };
  const mid = pts.filter(p => (p[1] - box.min.y) / (H || 1) > 0.42 && (p[1] - box.min.y) / (H || 1) < 0.8);
  const sideways = opts.facing === 'forward' ? false : opts.facing === 'sideways' ? true : pct(mid.map(p => Math.abs(p[2] - cz)), 0.97) > pct(mid.map(p => Math.abs(p[0] - cx)), 0.97) * 1.25;
  const lat = p => sideways ? -(p[2] - cz) : p[0] - cx, latSize = sideways ? size.z : size.x;
  const isl = Fizz.Assets.modelIslands(tpl).filter(x => x.tris.length >= 4);
  let parts = null;
  // 1) a model built from separate pieces: sort the pieces into body parts
  if (isl.length >= 4 && !opts.slice) {
    const role = x => { const y = (x.center.y - box.min.y) / (H || 1), dx = lat([x.center.x, 0, x.center.z]) / (latSize || 1); if (y > 0.72 && Math.abs(dx) < 0.25) return 'head'; if (y < 0.42) return dx < 0 ? 'legL' : 'legR'; if (Math.abs(dx) > 0.17 && y < 0.88) return dx < 0 ? 'armL' : 'armR'; return 'body'; };
    const groups = { head: [], armL: [], armR: [], legL: [], legR: [] };
    for (const x of isl) { const r = role(x); if (groups[r]) groups[r].push(x); }
    const found = Object.values(groups).filter(g => g.length).length;
    if (found >= 3 && groups.legL.length + groups.legR.length > 0) {
      const tok = g => { const m = new Map(); for (const x of g) { if (!m.has(x.path)) m.set(x.path, []); m.get(x.path).push(x.idx); } return [...m.entries()].map(([p, ids]) => `i(${p}|${ids.join(',')})`).join('+'); };
      parts = Object.entries(groups).filter(([, g]) => g.length).map(([r, g]) => ({ role: r, tok: tok(g) }));
    }
  }
  // 2) one solid mesh: slice it into head, arms and legs by its shape
  if (!parts) {
    const yN = p => (p[1] - box.min.y) / (H || 1);
    const headY = box.min.y + H * (opts.head || 0.8), legTop = box.min.y + H * (opts.legs || 0.42);
    const hip = pts.filter(p => yN(p) > 0.42 && yN(p) < 0.56).map(p => Math.abs(lat(p))).sort((a, b) => a - b);
    let torsoHalf = hip.length ? hip[Math.floor(hip.length * 0.92)] : latSize * 0.2; torsoHalf = Math.max(torsoHalf, latSize * 0.12);
    const band = pts.filter(p => p[1] > legTop && p[1] < headY);
    const out = band.filter(p => Math.abs(lat(p)) > torsoHalf * 1.12).length;
    const hasArms = band.length && out / band.length > 0.03;
    const r3 = n => Math.round(n * 1000) / 1000, B = (x1, y1, z1, x2, y2, z2) => 's(' + [x1, y1, z1, x2, y2, z2].map(r3).join(' ') + ')';
    const BIG = pad * 2;
    // a box between two left-right amounts (l1..l2) and two heights, whichever way the model faces
    const LB = (l1, y1, l2, y2) => sideways ? B(box.min.x - pad, y1, cz - l2, box.max.x + pad, y2, cz - l1) : B(cx + l1, y1, box.min.z - pad, cx + l2, y2, box.max.z + pad);
    parts = [{ role: 'head', tok: LB(-BIG, headY, BIG, box.max.y + pad) },
      { role: 'legL', tok: LB(-BIG, box.min.y - pad, 0, legTop) }, { role: 'legR', tok: LB(0, box.min.y - pad, BIG, legTop) }];
    if (hasArms) parts.push({ role: 'armL', tok: LB(-BIG, legTop, -torsoHalf * 1.1, headY) }, { role: 'armR', tok: LB(torsoHalf * 1.1, legTop, BIG, headY) });
  }
  const NAMES = { head: 'Head', armL: 'Left Arm', armR: 'Right Arm', legL: 'Left Leg', legR: 'Right Leg' };
  const list = parts.filter(p => p.role !== 'body').map(p => ({ tok: p.tok, name: NAMES[p.role], role: p.role }));
  if (!opts.quiet && !(await ed.confirmBox('Auto-rig "' + o.name + '"?', `Fizz found: ${list.map(p => p.name).join(', ')}. They become separate parts that swing from the right places, and a Character Rig is added so it can walk, run, dance and talk.`, 'Rig it'))) return;
  // undo old cuts from a previous rig attempt
  const kids = ed.objs().filter(x => x.parent === o.id && /^(Head|Left Arm|Right Arm|Left Leg|Right Leg)/.test(x.name));
  if (kids.length) { const sc = ed.scene(); sc.objects = sc.objects.filter(x => !kids.includes(x)); info.mr.model = info.base; info.removed = []; }
  const made = addPieces(o, info, list, { colliders: false });
  const rig = o.components.find(c => c.type === 'Rig') || (o.components.push(Fizz.makeComponent('Rig', {})), o.components[o.components.length - 1]);
  for (const p of list) { const m = made.find(x => x.name.startsWith(p.name)); if (m) rig[p.role] = m.name; }
  rig.auto = true; rig.pivot = 'auto';
  if (sideways) { if (info.mr.front !== 'left') info.mr.front = 'right'; } else if (info.mr.front === 'left' || info.mr.front === 'right') info.mr.front = '';
  ed.commit(); ed.renderAll();
  if (!opts.quiet) ed.toast(sideways ? 'Rigged! This model faces sideways, so "Front faces" is set to Right. If it walks backwards, change it to Left (in Shape).' : 'Rigged! Press Play: it walks when it moves. Walking backwards? Set "Front faces" to Backward (in Shape).');
  return made;
};
T3.autoRigAdjust = async function (o) {
  const ed = ED(), h = ed.h;
  const head = h('input', { type: 'range', min: 0.55, max: 0.95, step: 0.01, value: 0.8 }), legs = h('input', { type: 'range', min: 0.15, max: 0.6, step: 0.01, value: 0.42 });
  const facing = h('select', { class: 'in' }, h('option', { value: '', text: 'Work it out for me' }), h('option', { value: 'forward', text: 'Toward the camera / away' }), h('option', { value: 'sideways', text: 'Sideways (left or right)' }));
  const body = h('div', {}, h('div', { class: 'f' }, h('label', { text: 'Which way does its face point?' }), facing), h('div', { class: 'f' }, h('label', { text: 'Neck line (higher = smaller head)' }), head), h('div', { class: 'f' }, h('label', { text: 'Hip line (higher = longer legs)' }), legs),
    h('div', { class: 'card-desc', text: 'This slices the model by height, which works best for one-piece characters (like a banana man). The arms are found automatically.' }));
  const ok = await ed.modal('Auto-rig (adjust)', 'Move the lines to where the neck and hips are on your character.', [{ label: 'Cancel', value: null }, { label: 'Rig it', value: 'ok', primary: true }], body);
  if (!ok) return;
  return T3.autoRig(o, { slice: true, head: +head.value, legs: +legs.value, facing: facing.value, quiet: false });
};
T3.menuFor = function (o) {
  if (!T3.isModel(o)) return [];
  return [
    { label: 'Split into pieces', icon: 'model', desc: 'Every connected part becomes its own object', action: () => T3.splitPieces(o) },
    { label: 'Split by colour', icon: 'model', desc: 'Parts with the same colour/material become one object', action: () => T3.splitColours(o) },
    { label: 'Auto-rig as a character', icon: 'player', desc: 'Finds the head, arms and legs and makes it walk', action: () => T3.autoRig(o) },
    { label: 'Auto-rig (adjust)…', icon: 'player', desc: 'Choose where the neck and hips are', action: () => T3.autoRigAdjust(o) }
  ];
};

/* ===================================================== Menus */
Fizz.ToolMenu = Fizz.ToolMenu || [];
Fizz.ToolMenu.push(
  { label: 'Recipe builder…', icon: 'sparkle', desc: 'Make game rules by picking from lists. Fizz writes the code.', action: () => T3.recipe() },
  { label: 'Level check', icon: 'search', desc: 'Find mistakes: stuck players, missing keys, broken links', action: () => T3.levelCheck() },
  { label: 'Embed on a website…', icon: 'globe', desc: 'Code to put your game on any web page', action: () => T3.embed() }
);
})();
