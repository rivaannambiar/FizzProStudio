/*!
 * Fizz Studio — editor tools, part 7: 📋 data tables and 🔌 plugins.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const T7 = Fizz.Tools7 = {};
const FS = () => window.FizzStudio, ED = () => FS() && FS().ed;
function css() {
  if (document.getElementById('fz-t7css')) return;
  const st = document.createElement('style'); st.id = 'fz-t7css';
  st.textContent = `.t7-wrap{overflow:auto;max-height:48vh;border:1px solid #ffffff1a;border-radius:10px;margin-top:8px}
.t7-grid{border-collapse:collapse;font:600 13px Nunito,sans-serif;min-width:100%}.t7-grid th,.t7-grid td{border:1px solid #ffffff14;padding:0;min-width:90px}
.t7-grid input{width:100%;box-sizing:border-box;background:transparent;border:0;color:inherit;padding:6px 8px;font:inherit;outline:none}.t7-grid input:focus{background:#ff6fb522}
.t7-grid th input{font-weight:900;background:#ffffff0c}.t7-grid td.n,.t7-grid th.n{min-width:28px;width:28px;text-align:center;opacity:.5;font-size:11px}.t7-grid td.n button{background:none;border:0;color:#ff8a92;cursor:pointer;opacity:.6}
.t7-tabs{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.t7-tabs button.on{background:#ff6fb5;color:#fff}
.t7-code{width:100%;min-height:300px;box-sizing:border-box;background:#120c16;color:#e8e0ee;border:1px solid #ffffff22;border-radius:10px;padding:10px;font:500 12.5px "JetBrains Mono",monospace;tab-size:4}
.t7-pl{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:#ffffff08;margin:5px 0;font:700 13px Nunito,sans-serif}.t7-pl small{display:block;opacity:.6;font-weight:600}
.t7-help{font:600 12.5px Nunito,sans-serif;opacity:.78;line-height:1.45}.t7-help code{background:#ffffff14;border-radius:5px;padding:1px 5px;font-family:"JetBrains Mono",monospace;font-size:12px}`;
  document.head.appendChild(st);
}
function dlg(title, content, buttons, wide) {
  const h = ED().h; const back = h('div', { class: 'modal-back' }); const close = () => back.remove();
  const m = h('div', { class: 'modal', role: 'dialog', style: { maxWidth: wide ? '980px' : '640px', width: wide ? 'min(980px,96vw)' : 'min(640px,94vw)' } }, h('h3', { text: title }), content, h('div', { class: 'row-btns' }, (buttons || [{ label: 'Close' }]).map(b => h('button', { class: 'btn ' + (b.primary ? 'primary' : ''), text: b.label, onclick: () => { if (b.keep) { b.action(); return; } close(); if (b.action) b.action(); } }))));
  back.appendChild(m); back.addEventListener('pointerdown', e => { if (e.target === back) close(); }); m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); }); document.body.appendChild(back); return { close, m };
}

/* ===================================================== 📋 data tables */
const csvParse = text => { const rows = []; let row = [], cur = '', q = false; for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; } if (cur || row.length) { row.push(cur); rows.push(row); } return rows.filter(r => r.some(x => x.trim())); };
const csvOut = t => [t.cols].concat(t.rows).map(r => r.map(v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
T7.tables = function (openId) {
  css(); const fs = FS(), ed = ED(), h = ed.h, P = fs.S.project; P.tables = P.tables || [];
  let cur = P.tables.find(t => t.id === openId) || P.tables[0] || null;
  const tabs = h('div', { class: 't7-tabs' }), area = h('div');
  const save = () => ed.commit();
  const draw = () => {
    tabs.innerHTML = ''; area.innerHTML = '';
    for (const t of P.tables) tabs.appendChild(h('button', { class: 'btn small' + (t === cur ? ' on' : ''), onclick: () => { cur = t; draw(); } }, '📋 ' + t.name));
    tabs.appendChild(h('button', { class: 'btn small ghost', onclick: () => { const n = prompt('Name of the new table:', 'Items'); if (!n) return; cur = { id: 'tb' + Date.now().toString(36), name: n, cols: ['name', 'damage', 'price'], rows: [['Sword', '10', '50'], ['Shield', '0', '30']] }; P.tables.push(cur); save(); draw(); } }, '+ New table'));
    if (!cur) { area.appendChild(h('div', { class: 't7-help', style: { marginTop: '10px' } }, 'A table is like a spreadsheet for your game: item stats, quiz questions, level settings… Make one, then read it in code. ')); return; }
    const t = cur;
    const grid = h('table', { class: 't7-grid' });
    const head = h('tr', {}, h('th', { class: 'n', text: '#' }), ...t.cols.map((c, ci) => { const inp = h('input', { value: c, title: 'Column name (used in code)' }); inp.onchange = () => { t.cols[ci] = inp.value.trim().replace(/\s+/g, '_') || ('col' + (ci + 1)); save(); draw(); }; return h('th', {}, inp); }), h('th', { class: 'n' }, h('button', { class: 'btn small ghost', title: 'Add a column', onclick: () => { t.cols.push('col' + (t.cols.length + 1)); t.rows.forEach(r => r.push('')); save(); draw(); } }, '+')));
    grid.appendChild(head);
    t.rows.forEach((r, ri) => grid.appendChild(h('tr', {}, h('td', { class: 'n' }, h('button', { title: 'Delete this row', onclick: () => { t.rows.splice(ri, 1); save(); draw(); } }, '✕')), ...t.cols.map((c, ci) => { const inp = h('input', { value: r[ci] == null ? '' : r[ci] }); inp.onchange = () => { r[ci] = inp.value; save(); }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && ri === t.rows.length - 1) { t.rows.push(t.cols.map(() => '')); save(); draw(); setTimeout(() => { const all = area.querySelectorAll('tr:last-child input'); if (all[ci]) all[ci].focus(); }, 0); } }; return h('td', {}, inp); }), h('td', { class: 'n' }))));
    const first = t.cols[0] || 'name', second = t.cols[1] || 'value', ex = t.rows[0] ? t.rows[0][0] : 'Sword';
    area.append(
      h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' } },
        h('button', { class: 'btn small', onclick: () => { t.rows.push(t.cols.map(() => '')); save(); draw(); } }, '+ Row'),
        h('button', { class: 'btn small', onclick: () => { if (t.cols.length > 1) { t.cols.pop(); t.rows.forEach(r => r.length = t.cols.length); save(); draw(); } } }, '− Last column'),
        h('button', { class: 'btn small', onclick: () => { const n = prompt('Rename table:', t.name); if (n) { t.name = n; save(); draw(); } } }, '✏️ Rename'),
        h('button', { class: 'btn small', onclick: async () => { const f = await ed.pickFile('.csv,text/csv,text/plain'); if (!f) return; const rows = csvParse(await f.text()); if (!rows.length) return; t.cols = rows[0].map((c, i) => c.trim().replace(/\s+/g, '_') || 'col' + (i + 1)); t.rows = rows.slice(1).map(r => t.cols.map((c, i) => r[i] || '')); save(); draw(); ed.toast('Imported ' + t.rows.length + ' rows'); } }, '⬆ Import CSV'),
        h('button', { class: 'btn small', onclick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvOut(t)], { type: 'text/csv' })); a.download = t.name + '.csv'; a.click(); } }, '⬇ Export CSV'),
        h('button', { class: 'btn small ghost', onclick: () => { if (!confirm('Delete the table "' + t.name + '"?')) return; P.tables = P.tables.filter(x => x !== t); cur = P.tables[0] || null; save(); draw(); } }, '🗑 Delete table')),
      h('div', { class: 't7-wrap' }, grid),
      h('div', { class: 't7-help', style: { marginTop: '10px' }, html: `Use it in code:<br><code>for item in table("${t.name}")</code> → every row (<code>item.${first}</code>, <code>item.${second}</code>)<br><code>tableRow("${t.name}", "${ex}").${second}</code> → one row, found by its first column<br><code>tableValue("${t.name}", "${ex}", "${second}")</code> → one value` }));
  };
  draw();
  dlg('📋 Data tables', h('div', {}, tabs, area), [{ label: 'Done' }], true);
};

/* ===================================================== 🔌 plugins */
T7.plugins = function () {
  css(); const fs = FS(), ed = ED(), h = ed.h, P = fs.S.project; P.plugins = P.plugins || [];
  const list = h('div');
  const draw = () => {
    list.innerHTML = '';
    if (!P.plugins.length) list.appendChild(h('div', { class: 'empty-note', text: 'No plugins yet. A plugin is a bit of JavaScript that adds new parts, commands or tools to Fizz, and it travels with your game.' }));
    for (const pl of P.plugins) {
      const err = Fizz.Plugins && Fizz.Plugins.errors.get(pl.name);
      const on = h('input', { type: 'checkbox', checked: pl.on !== false ? true : null, title: 'On / off' }); on.onchange = () => { pl.on = on.checked; ed.commit(); ed.toast(pl.on ? 'Plugin on (reload the page if it was off)' : 'Plugin off: reload the page to fully remove what it added'); };
      list.appendChild(h('div', { class: 't7-pl' }, on, h('div', {}, '🔌 ' + pl.name, h('small', { text: err ? '⚠️ ' + err : (pl.desc || (String(pl.code || '').split('\n').length + ' lines')) })), h('div', { style: { display: 'flex', gap: '4px' } },
        h('button', { class: 'btn small', onclick: () => edit(pl) }, '✏️ Edit'),
        h('button', { class: 'btn small ghost', onclick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pluginFile(pl)], { type: 'text/javascript' })); a.download = pl.name.replace(/\W+/g, '-') + '.fizzplugin.js'; a.click(); } }, '⬇'),
        h('button', { class: 'btn small ghost', onclick: () => { if (!confirm('Remove the plugin "' + pl.name + '"?')) return; P.plugins = P.plugins.filter(x => x !== pl); ed.commit(); draw(); } }, '✕'))));
    }
  };
  const pluginFile = pl => '// @fizz-plugin ' + pl.name + '\n' + (pl.desc ? '// @desc ' + pl.desc + '\n' : '') + pl.code;
  const run = pl => { if (!Fizz.Plugins) return; const ok = Fizz.Plugins.load(pl); ed.renderInspector(); draw(); ed.toast(ok ? '🔌 "' + pl.name + '" loaded' : '⚠️ "' + pl.name + '" has a problem: ' + Fizz.Plugins.errors.get(pl.name)); };
  const edit = pl => {
    const ta = h('textarea', { class: 't7-code', spellcheck: 'false' }); ta.value = pl.code;
    ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 4; } });
    dlg('🔌 ' + pl.name, h('div', {}, h('div', { class: 't7-help', style: { marginBottom: '6px' } }, 'JavaScript. Fizz = the engine, K = parts (K.def) and commands (K.command), L = the Fizz language.'), ta), [{ label: 'Cancel' }, { label: 'Save & load', primary: true, action: () => { pl.code = ta.value; ed.commit(); run(pl); } }], true);
    setTimeout(() => ta.focus(), 30);
  };
  const add = (name, code, desc) => { const pl = { id: 'pl' + Date.now().toString(36), name, code, desc: desc || '', on: true }; P.plugins.push(pl); ed.commit(); run(pl); return pl; };
  draw();
  dlg('🔌 Plugins', h('div', {},
    h('div', { class: 't7-help', style: { marginBottom: '8px' } }, '⚠️ A plugin runs real JavaScript, in the editor and in your exported game. Only add plugins you made yourself or got from someone you trust.'),
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
      h('button', { class: 'btn small primary', onclick: () => { const n = prompt('Name your plugin:', 'My Plugin'); if (!n) return; const pl = add(n, Fizz.Plugins ? Fizz.Plugins.starter : ''); edit(pl); } }, '+ New plugin'),
      h('button', { class: 'btn small', onclick: async () => { const f = await ed.pickFile('.js,text/javascript'); if (!f) return; const code = await f.text(); const nm = (code.match(/@fizz-plugin\s+(.+)/) || [])[1] || f.name.replace(/\.(fizzplugin\.)?js$/i, ''); const desc = (code.match(/@desc\s+(.+)/) || [])[1] || ''; if (!confirm('Add the plugin "' + nm.trim() + '"? It will run JavaScript from that file.')) return; add(nm.trim(), code, desc.trim()); draw(); } }, '⬆ Add from file')),
    list), [{ label: 'Done' }]);
};

/* ===================================================== menus & palette */
(Fizz.Tools5Extra = Fizz.Tools5Extra || []).push(() => [
  { em: '📋', label: 'Data tables', desc: 'Spreadsheets your code can read', run: () => T7.tables(), kind: 'Tool' },
  { em: '🔌', label: 'Plugins', desc: 'Add new parts, commands and tools', run: () => T7.plugins(), kind: 'Tool' },
  { em: '📺', label: 'Livestream mode on/off', desc: 'Pretend chat that floats over all of Fizz', run: () => { const K = Fizz.Kit; if (!K || !K.liveSettings) return; const c = K.liveSettings(); c.on = !c.on; K.saveLiveSettings(c); const ed = window.FizzStudio && FizzStudio.ed; if (ed && ed.toast) ed.toast(c.on ? '📺 You\'re "live"! Chat is everywhere now (just pretend)' : '📺 Stream ended'); }, kind: 'Tool' }
]);
// plugins of the project load as soon as it opens in the editor
let lastProj = null; setInterval(() => { const fs = FS(); const P = fs && fs.S && fs.S.project; if (P && P !== lastProj) { lastProj = P; if (Fizz.Plugins && P.plugins && P.plugins.length) { Fizz.Plugins.loadProject(P); } } }, 500);
})();
