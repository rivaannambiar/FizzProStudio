/*!
 * Fizz Studio Hub — the desktop app's home window (projects, templates, learning, settings).
 */
(function () {
  'use strict';
  const N = window.fizzNative || null;
  const $ = s => document.querySelector(s);
  if (N && N.platform === 'darwin') document.documentElement.classList.add('mac');
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  }
  const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = d; return s; };
  const I = {
    plus: '<path d="M12 5v14M5 12h14"/>', open: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1"/><path d="M3 7v10a2 2 0 0 0 2 2h12l4-8H7l-4 8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
  };
  const store = { get(k, d) { try { const v = localStorage.getItem('fzhub-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fzhub-' + k, JSON.stringify(v)); } catch (e) { /* */ } } };
  function ago(t) {
    if (!t) return '—';
    const s = (Date.now() - t) / 1000;
    if (s < 60) return 'Just now'; if (s < 3600) return Math.floor(s / 60) + ' minutes ago'; if (s < 86400) return Math.floor(s / 3600) + ' hours ago';
    if (s < 86400 * 2) return 'Yesterday'; if (s < 86400 * 30) return Math.floor(s / 86400) + ' days ago';
    return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const size = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  function toast(msg, bad) { const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), text: msg }); $('#layer').append(t); setTimeout(() => t.remove(), 3200); }
  function close(el) { if (el) el.remove(); }
  function ask(title, text, okText, danger) {
    return new Promise(res => {
      const sc = h('div', { class: 'scrim' });
      const done = v => { sc.remove(); res(v); };
      sc.append(h('div', { class: 'dlg ask' }, h('h3', { text: title }), h('p', { text }), h('div', { class: 'acts' }, h('button', { class: 'btn ghost', onclick: () => done(false), text: 'Cancel' }), h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => done(true), text: okText }))));
      sc.addEventListener('mousedown', e => { if (e.target === sc) done(false); });
      $('#layer').append(sc);
    });
  }
  function askText(title, value, okText) {
    return new Promise(res => {
      const sc = h('div', { class: 'scrim' }); const inp = h('input', { class: 'field', value: value || '' });
      const done = v => { sc.remove(); res(v); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim()); if (e.key === 'Escape') done(null); });
      sc.append(h('div', { class: 'dlg ask' }, h('h3', { text: title }), inp, h('div', { class: 'acts' }, h('button', { class: 'btn ghost', onclick: () => done(null), text: 'Cancel' }), h('button', { class: 'btn primary', onclick: () => done(inp.value.trim()), text: okText || 'OK' }))));
      $('#layer').append(sc); setTimeout(() => { inp.focus(); inp.select(); }, 20);
    });
  }
  function menu(at, items) {
    const sc = h('div', { style: { inset: 0, position: 'fixed' } });
    const m = h('div', { class: 'menu', style: { position: 'fixed' } }, items.map(it => it === '-' ? h('hr') : h('button', { class: it.bad ? 'bad' : '', onclick: () => { sc.remove(); it.do(); } }, it.label)));
    sc.append(m); sc.addEventListener('mousedown', e => { if (e.target === sc) sc.remove(); });
    $('#layer').append(sc);
    const r = at.getBoundingClientRect(), w = m.offsetWidth, hh = m.offsetHeight;
    m.style.left = Math.min(innerWidth - w - 8, r.right - w) + 'px';
    m.style.top = (r.bottom + hh + 8 > innerHeight ? r.top - hh - 4 : r.bottom + 4) + 'px';
  }

  /* ---------------- template pictures (made once, then remembered) ---------------- */
  const SHOT_V = 'v2';
  const shots = new Map();
  let shotQueue = Promise.resolve();
  function templates() { return (window.Fizz && Fizz.Templates && Fizz.Templates.list) || []; }
  function shotFor(id) {
    if (shots.has(id)) return shots.get(id);
    const cached = store.get('shot-' + SHOT_V + '-' + id, null);
    const p = cached ? Promise.resolve(cached) : (shotQueue = shotQueue.then(() => new Promise(r => setTimeout(r, 16))).then(() => { const url = snap(id); if (url) store.set('shot-' + SHOT_V + '-' + id, url); return url; }));
    shots.set(id, p); return p;
  }
  function paintShot(el, id) { el.classList.add('loading-img'); shotFor(id).then(url => { if (url) el.style.backgroundImage = `url(${url})`; el.classList.remove('loading-img'); }); }
  let snapR = null;
  function snap(id) {
    try {
      if (!Fizz.libs) return null;
      const THREE = Fizz.libs.THREE, U = Fizz.Util;
      const t = templates().find(x => x.id === id); if (!t) return null;
      const p = t.build(), sd = p.scenes.find(s => s.id === p.startScene) || p.scenes[0];
      if (!snapR) { snapR = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })); snapR.setSize(640, 360, false); }
      const r = snapR, sc = new THREE.Scene();
      const st = Object.assign(Fizz.defaultSceneSettings(), sd.settings || {});
      const sky = Fizz.Sky.create(); sc.add(sky);
      const hemi = new THREE.HemisphereLight('#fff', '#444', 1); sc.add(hemi);
      Fizz.Sky.apply(sky, sc, st, hemi);
      const nodes = new Map(), isUI = o => !!(Fizz.Runtime && Fizz.Runtime.uiKind && Fizz.Runtime.uiKind(o));
      for (const o of sd.objects) { if (o.active === false || isUI(o)) { nodes.set(o.id, new THREE.Group()); continue; } try { nodes.set(o.id, Fizz.Build.createNode(o, {})); } catch (e) { nodes.set(o.id, new THREE.Group()); } }
      for (const o of sd.objects) (o.parent && nodes.get(o.parent) || sc).add(nodes.get(o.id));
      const cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 1500), box = new THREE.Box3();
      for (const o of sd.objects) { const n = nodes.get(o.id), mr = U.comp(o, 'MeshRenderer'); if (n && mr && !(mr.shape === 'plane' || /lava|ground/i.test(o.name))) box.expandByObject(n); }
      const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), sz = box.isEmpty() ? new THREE.Vector3(12, 4, 12) : box.getSize(new THREE.Vector3());
      const d = Math.max(sz.x, sz.z, 12);
      if (st.twoD) { cam.position.set(c.x, c.y, c.z + Math.max(sz.x, sz.y) * 0.95); cam.lookAt(c); }
      else { cam.position.set(c.x - d * 0.55, c.y + d * 0.42, c.z - d * 0.62); cam.lookAt(c.x, c.y - sz.y * 0.1, c.z); }
      if (p.shot) { cam.position.fromArray(p.shot.pos); cam.lookAt(new THREE.Vector3().fromArray(p.shot.look)); }
      sc.updateMatrixWorld(true);
      Fizz.Build.frameUpdate(sc, cam, c);
      Fizz.Sky.follow(sky, cam, sc);
      r.render(sc, cam);
      const url = r.domElement.toDataURL('image/jpeg', 0.84);
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      return url;
    } catch (e) { console.warn('template picture', id, e); return null; }
  }

  /* ---------------- pages ---------------- */
  const pages = { projects, templates: templatesPage, learn, community, settings: settingsPage };
  let page = 'projects';
  function go(p) {
    page = p;
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === p));
    const m = $('#main'); m.innerHTML = ''; m.scrollTop = 0;
    pages[p](m);
  }
  document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => go(b.dataset.page)));

  // Projects
  let list = [], view = store.get('view', 'list'), sortBy = store.get('sort', 'opened'), filter = '';
  const stars = new Set(store.get('stars', []));
  async function loadList() { list = N ? await N.listProjects() : []; }
  async function projects(m) {
    const top = h('div', { class: 'head' }, h('h1', { text: 'Projects' }), h('div', { class: 'grow' }),
      h('button', { class: 'btn', onclick: addProject, title: 'Open a .fizz project (or a .fizz.json downloaded from the website)' }, svg(I.open), 'Open'),
      h('button', { class: 'btn primary', onclick: () => newProject() }, svg(I.plus), 'New project'));
    const q = h('input', { placeholder: 'Search projects', value: filter });
    q.addEventListener('input', () => { filter = q.value; draw(); });
    const seg = h('div', { class: 'seg' },
      h('button', { class: view === 'list' ? 'on' : '', title: 'List', onclick: () => { view = 'list'; store.set('view', view); projects(clear(m)); } }, svg(I.list)),
      h('button', { class: view === 'grid' ? 'on' : '', title: 'Grid', onclick: () => { view = 'grid'; store.set('view', view); projects(clear(m)); } }, svg(I.grid)));
    const body = h('div');
    m.append(top, h('div', { class: 'bar' }, h('label', { class: 'search' }, svg(I.search), q), h('div', { class: 'grow', style: { flex: 1 } }), seg), body);
    await loadList();
    draw();
    function draw() {
      body.innerHTML = '';
      const f = filter.trim().toLowerCase();
      let l = list.filter(p => !f || p.name.toLowerCase().includes(f) || p.path.toLowerCase().includes(f));
      const key = { opened: p => -(p.opened || 0), modified: p => -(p.modified || 0), name: p => p.name.toLowerCase() }[sortBy] || (p => -(p.opened || 0));
      l.sort((a, b) => (stars.has(b.path) - stars.has(a.path)) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
      if (!list.length) {
        body.append(h('div', { class: 'empty' }, h('div', { class: 'big', text: '🎮' }), h('h2', { text: 'Make your first game' }), h('p', { text: 'Pick a template and change anything. Projects are saved as real folders on this computer.' }),
          h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px' } }, h('button', { class: 'btn primary', onclick: () => newProject() }, svg(I.plus), 'New project'), h('button', { class: 'btn', onclick: addProject }, svg(I.open), 'Open a project file'))));
        return;
      }
      if (!l.length) { body.append(h('div', { class: 'empty' }, h('p', { text: 'No projects match "' + filter + '".' }))); return; }
      if (view === 'grid') {
        body.append(h('div', { class: 'grid' }, l.map(p => {
          const img = h('div', { class: 'img', style: { backgroundImage: p.thumb ? `url(${p.thumb})` : '' } }, stars.has(p.path) ? h('span', { class: 'tag', text: '★ Starred' }) : null);
          const more = h('button', { class: 'more', text: '⋯', onclick: e => { e.stopPropagation(); projMenu(more, p); } });
          return h('div', { class: 'card' + (p.missing ? ' missing' : ''), onclick: () => openProj(p) }, img, h('div', { class: 'meta' }, h('b', { text: p.name }), h('small', { text: p.missing ? 'Missing — moved or deleted' : 'Edited ' + ago(p.modified) })), more);
        })));
        return;
      }
      const th = (label, k) => h('span', { 'data-sort': k, onclick: () => { sortBy = k; store.set('sort', k); draw(); }, text: label + (sortBy === k ? ' ▾' : '') });
      body.append(h('div', { class: 'table' },
        h('div', { class: 'thead' }, h('span'), h('span'), th('Name', 'name'), th('Modified', 'modified'), h('span', { text: 'Size' }), h('span')),
        l.map(p => {
          const st = h('button', { class: 'star' + (stars.has(p.path) ? ' on' : ''), title: 'Star', onclick: e => { e.stopPropagation(); stars.has(p.path) ? stars.delete(p.path) : stars.add(p.path); store.set('stars', [...stars]); draw(); } }, svg(I.star));
          const more = h('button', { class: 'more', text: '⋯', onclick: e => { e.stopPropagation(); projMenu(more, p); } });
          return h('div', { class: 'row' + (p.missing ? ' missing' : ''), onclick: () => openProj(p), title: p.path },
            st, h('div', { class: 'thumb', style: { backgroundImage: p.thumb ? `url(${p.thumb})` : '' } }),
            h('div', { class: 'nm' }, h('b', { text: p.name }), h('small', { text: p.missing ? 'Missing — moved or deleted' : '‎' + p.folder })),
            h('span', { class: 'dim', text: ago(p.modified) }), h('span', { class: 'dim', text: p.size ? size(p.size) : '' }), more);
        })));
    }
  }
  function clear(m) { m.innerHTML = ''; return m; }
  async function openProj(p) {
    if (p.missing) { if (await ask('Project not found', 'This project\'s folder was moved or deleted. Remove it from the list?', 'Remove')) { await N.forgetProject(p.path); go('projects'); } return; }
    await N.openProject(p.path);
  }
  function projMenu(btn, p) {
    menu(btn, [
      { label: 'Open', do: () => openProj(p) },
      ...(N && N.playGame ? [{ label: '▶ Play in its own window', do: () => withProject(p, pr => Fizz.AppExport.play(pr)) }] : []),
      { label: '📦 Download as app…', do: () => withProject(p, pr => Fizz.AppExport.open(pr)) },
      { label: 'Show in folder', do: () => N.revealProject(p.path) },
      { label: 'Rename…', do: async () => { const n = await askText('Rename project', p.name, 'Rename'); if (n) { await N.renameProject(p.path, n); go('projects'); } } },
      { label: (stars.has(p.path) ? 'Unstar' : 'Star'), do: () => { stars.has(p.path) ? stars.delete(p.path) : stars.add(p.path); store.set('stars', [...stars]); go('projects'); } },
      '-',
      { label: 'Remove from list', do: async () => { await N.forgetProject(p.path); go('projects'); } },
      { label: 'Move to trash…', bad: true, do: async () => { if (await ask('Move "' + p.name + '" to the trash?', 'The whole project folder (with its backups) goes to the trash. You can restore it from there.', 'Move to trash', true)) { const ok = await N.trashProject(p.path); toast(ok ? 'Moved to the trash' : 'Could not move it to the trash', !ok); go('projects'); } } }
    ]);
  }
  /** read a project from disk, then do something with it (play it, make an app) */
  async function withProject(p, fn) {
    if (p.missing) { toast('That project was moved or deleted', true); return; }
    if (!Fizz.Export || !Fizz.AppExport) { toast('Still loading, try again in a moment', true); return; }
    try { fn(JSON.parse(await N.readProject(p.path))); } catch (e) { toast('Could not read that project: ' + e.message, true); }
  }
  async function addProject() {
    const r = await N.addProject();
    if (r && r.error) toast(r.error, true); else if (r) { toast('Opening…'); setTimeout(() => page === 'projects' && go('projects'), 600); }
  }

  /** play a template without making a project */
  function playTemplate(t, b) {
    if (!Fizz.Export || !Fizz.AppExport) { toast('Still loading, try again in a moment', true); return; }
    if (b) b.disabled = true; toast('Opening ' + t.name + '…');
    setTimeout(() => { try { Fizz.AppExport.play(t.build()); } catch (e) { console.error(e); toast('Could not open that game: ' + (e.message || e), true); } setTimeout(() => { if (b) b.disabled = false; }, 1200); }, 40);
  }

  // New project window
  function newProject(preselect) {
    const T = templates(); if (!T.length) { toast('Templates are still loading…'); return; }
    let sel = T.find(t => t.id === preselect) || T.find(t => t.id === (Fizz.Templates.featured || 'school')) || T[0], cat = 'All templates';
    const s = N ? N.settings() : {};
    let dir = s.projectsDir || '';
    const cats = ['All templates', ...Array.from(new Set(T.map(t => t.tag).filter(Boolean)))];
    const sc = h('div', { class: 'scrim' });
    const catEl = h('div', { class: 'cats' }), listEl = h('div', { class: 'tlist' });
    const prev = h('div', { class: 'img' }), title = h('h2'), blurb = h('p');
    const name = h('input', { class: 'field', value: 'My ' + sel.name.replace(/^My /, '') });
    const where = h('div', { class: 'path', text: dir, title: dir });
    let named = false; name.addEventListener('input', () => { named = true; });
    const create = h('button', { class: 'btn primary', onclick: go2 }, 'Create project');
    // just play it: opens in its own window, nothing is saved to your projects
    const tryIt = N && N.playGame ? h('button', { class: 'btn', title: 'Play this template in a new window. Nothing is saved to your projects.', onclick: () => playTemplate(sel, tryIt) }, '▶ Play in new window') : null;
    name.addEventListener('keydown', e => { if (e.key === 'Enter') go2(); });
    function pick(t) { sel = t; title.textContent = t.name; blurb.textContent = t.blurb || ''; prev.style.backgroundImage = ''; paintShot(prev, t.id); if (!named) name.value = 'My ' + t.name.replace(/^My /, ''); drawList(); }
    function drawCats() { catEl.innerHTML = ''; for (const c of cats) catEl.append(h('button', { class: c === cat ? 'on' : '', text: c, onclick: () => { cat = c; drawCats(); drawList(); } })); }
    function drawList() {
      listEl.innerHTML = '';
      for (const t of T.filter(t => cat === 'All templates' || t.tag === cat)) {
        const img = h('div', { class: 'img' }); paintShot(img, t.id);
        listEl.append(h('div', { class: 'tl' + (t === sel ? ' on' : ''), onclick: () => pick(t), ondblclick: () => { pick(t); go2(); } }, img, h('b', { text: t.name })));
      }
    }
    async function go2() {
      create.disabled = true;
      try { await N.createProject({ name: name.value.trim() || sel.name, template: sel.id, dir }); sc.remove(); toast('Creating ' + (name.value.trim() || sel.name) + '…'); setTimeout(() => page === 'projects' && go('projects'), 800); }
      catch (e) { toast('Could not create the project: ' + (e.message || e), true); create.disabled = false; }
    }
    const x = h('button', { class: 'btn ghost x', onclick: () => sc.remove() }, svg(I.x));
    sc.append(h('div', { class: 'dlg newp' },
      h('div', { class: 'top' }, 'New project', x),
      h('div', { class: 'mid' }, catEl, listEl, h('div', { class: 'info' }, prev, title, blurb,
        h('label', { text: 'Project name' }), name,
        h('label', { text: 'Location' }), h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, where, h('button', { class: 'btn', onclick: async () => { const d = await N.pickFolder(); if (d) { dir = d; where.textContent = d; where.title = d; } } }, svg(I.folder))))),
      h('div', { class: 'bot' }, h('button', { class: 'btn ghost', onclick: () => sc.remove(), text: 'Cancel' }), h('div', { style: { flex: 1 } }), tryIt, create)));
    sc.addEventListener('mousedown', e => { if (e.target === sc) sc.remove(); });
    const esc = e => { if (e.key === 'Escape') { sc.remove(); removeEventListener('keydown', esc); } }; addEventListener('keydown', esc);
    $('#layer').append(sc);
    drawCats(); pick(sel); setTimeout(() => { name.focus(); name.select(); }, 30);
  }

  // Templates page
  function templatesPage(m) {
    m.append(h('div', { class: 'head' }, h('h1', { text: 'Templates' }), h('div', { class: 'grow' }), h('button', { class: 'btn primary', onclick: () => newProject() }, svg(I.plus), 'New project')),
      h('div', { class: 'hero' }, h('h2', { text: 'Start from a finished game' }), h('p', { text: 'Every template is a complete, playable game. Open one, press Play, then change anything: the world, the rules, the code.' })));
    const T = templates();
    if (!T.length) { m.append(h('div', { class: 'empty', text: 'Loading templates…' })); setTimeout(() => page === 'templates' && go('templates'), 600); return; }
    m.append(h('div', { class: 'grid' }, T.map(t => { const img = h('div', { class: 'img' }, h('span', { class: 'tag', text: t.tag || 'Game' })); paintShot(img, t.id); return h('div', { class: 'card', onclick: () => newProject(t.id) }, img, h('div', { class: 'meta' }, h('b', { text: t.name }), h('small', { text: t.blurb || '' }))); })));
  }

  // Learn
  function learn(m) {
    const L = [
      ['🚀', '#2f8cff33', 'Start here: your first game', 'Make something playable in ten minutes.', 'docs/index.html'],
      ['📝', '#9be56433', 'The Fizz language', 'Plain-word code: when, if, repeat, and more.', 'docs/language.html'],
      ['📚', '#ffd23f33', 'Every command', 'The full reference, with examples.', 'docs/reference.html'],
      ['🏫', '#ff4f5a33', 'Build the school game', 'A step-by-step tutorial for a whole game.', 'docs/school-game.html'],
      ['🧩', '#c58bff33', 'Gameplay kit', 'No-code components: health, inventory, enemies…', 'docs/gameplay-kit.html'],
      ['🎬', '#ff9d2e33', 'Cutscenes, dialogue and tools', 'Paint, Workshop, Sound Lab and more.', 'docs/tools.html'],
      ['⚙️', '#5cc8ff33', 'Physics', 'Rigidbodies, colliders, joints and vehicles.', 'docs/physics.html'],
      ['🌐', '#4cc38a33', 'Multiplayer and web APIs', 'Play with friends online.', 'docs/multiplayer.html'],
      ['🧊', '#ffffff22', 'Using Three.js', 'Go further with real 3D code.', 'docs/threejs.html'],
      ['📦', '#ff6fb533', 'Models and publishing', 'Import models, Unity packages, share your game.', 'docs/assets.html']
    ];
    m.append(h('div', { class: 'head' }, h('h1', { text: 'Learn' })),
      h('div', { class: 'hero' }, h('h2', { text: 'Learn Fizz Studio' }), h('p', { text: 'Guides and tutorials open right here in the app, and work offline.' }), h('button', { class: 'btn primary', onclick: () => N.openPage('docs/index.html') }, 'Start the first tutorial')),
      h('div', { class: 'learn' }, L.map(([ic, bg, t, d, url]) => h('div', { class: 'lc', onclick: () => N.openPage(url) }, h('div', { class: 'ic', style: { background: bg }, text: ic }), h('div', null, h('b', { text: t }), h('small', { text: d }))))));
  }

  // Community
  async function community(m) {
    const info = N ? await N.info() : { site: '' };
    m.append(h('div', { class: 'head' }, h('h1', { text: 'Community' })),
      h('div', { class: 'hero' }, h('h2', { text: 'Play games made by other people' }), h('p', { text: 'Browse, vote, comment and remix games on the Fizz Studio community. It opens in your web browser, where you can sign in.' }), h('button', { class: 'btn primary', onclick: () => N.openExternal(info.site + 'community.html') }, svg(I.ext), 'Open the community')),
      h('div', { class: 'learn' },
        h('div', { class: 'lc', onclick: () => N.openExternal(info.site) }, h('div', { class: 'ic', style: { background: '#2f8cff33' }, text: '🌐' }), h('div', null, h('b', { text: 'Fizz Studio on the web' }), h('small', { text: 'The browser version: nothing to install, works on any computer.' }))),
        h('div', { class: 'lc', onclick: () => N.openExternal(info.site + 'assets.html') }, h('div', { class: 'ic', style: { background: '#ffd23f33' }, text: '🎨' }), h('div', null, h('b', { text: 'Free assets' }), h('small', { text: 'Models, sounds and pictures you can use in your games.' }))),
        h('div', { class: 'lc', onclick: () => N.openExternal(info.releases) }, h('div', { class: 'ic', style: { background: '#4cc38a33' }, text: '⬇️' }), h('div', null, h('b', { text: 'Downloads' }), h('small', { text: 'Get the newest desktop version.' })))));
  }

  // Settings
  async function settingsPage(m) {
    let s = N ? N.settings() : {};
    const info = N ? await N.info() : {};
    let needRestart = false;
    const restart = h('div', { class: 'box', style: { display: 'none', borderColor: '#2f5f9a', background: '#1b2635' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Restart to use the new settings' }), h('small', { text: 'Open games and projects are saved first.' })), h('button', { class: 'btn primary', onclick: () => N.relaunch(), text: 'Restart now' })));
    const changed = () => { needRestart = true; restart.style.display = ''; };
    const set = async (patch, rs) => { s = await N.setSettings(patch); if (rs) changed(); };
    function opts(key, choices, rs) {
      const box = h('div', { class: 'opt' });
      const draw = () => { box.innerHTML = ''; for (const [v, t, d] of choices) box.append(h('button', { class: String(s[key]) === String(v) ? 'on' : '', onclick: async () => { await set({ [key]: v }, rs); draw(); } }, h('b', { text: t }), h('small', { text: d }))); };
      draw(); return box;
    }
    const sw = (key, rs) => { const b = h('button', { class: 'switch' + (s[key] ? ' on' : '') }); b.onclick = async () => { await set({ [key]: !s[key] }, rs); b.classList.toggle('on', !!s[key]); }; return b; };
    const folder = h('div', { class: 'path', text: s.projectsDir, title: s.projectsDir });
    const gpu = info.gpu || {};
    m.append(h('div', { class: 'head' }, h('h1', { text: 'Settings' })), restart,
      h('div', { class: 'box', style: { marginBottom: '12px', borderColor: 'var(--accent)' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: '⚡ Make everything fast' }), h('small', { text: 'One click for laptops: Balanced graphics, normal sharpness, standard physics, normal frame rate, and automatic step-downs when a game is busy. Restart the app afterwards.' })),
        h('button', { class: 'btn primary', onclick: async (ev) => { try { localStorage.setItem('fizz.keepQuality', '0'); localStorage.setItem('fizz.sharpness', '1'); } catch (e) { /* */ } await set({ quality: 'balanced', physicsHz: 60, uncapped: false }, true); m.innerHTML = ''; await settingsPage(m); const r = [...m.querySelectorAll('.box')][0]; if (r) r.style.display = ''; } }, '⚡ Make it fast'))),
      h('h3', { class: 'sec', text: 'Graphics quality' }),
      opts('quality', [['ultra', 'Ultra', 'Ambient occlusion, bloom, 4× anti-aliasing, big sharp shadows. Best for a gaming PC.'], ['high', 'High', 'Bloom, 4× anti-aliasing and sharp shadows, no ambient occlusion.'], ['balanced', 'Balanced', 'Looks like the website. Best for older laptops.']], true),
      h('div', { class: 'box', style: { marginTop: '10px' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Never lower my graphics' }), h('small', { text: 'Normally, if a game gets slow, Fizz turns down effects, shadows or sharpness by itself to keep it smooth. Switch this on to always keep the look you picked.' })),
        (() => { const on = () => { try { return localStorage.getItem('fizz.keepQuality') === '1'; } catch (e) { return false; } }; const b = h('button', { class: 'switch' + (on() ? ' on' : '') }); b.onclick = () => { try { localStorage.setItem('fizz.keepQuality', on() ? '0' : '1'); } catch (e) { /* */ } b.classList.toggle('on', on()); }; return b; })())),
      h('h3', { class: 'sec', text: 'Sharpness' }),
      (() => { const cur = () => { try { return localStorage.getItem('fizz.sharpness') || '2'; } catch (e) { return '2'; } }; const box = h('div', { class: 'opt' }); const draw = () => { box.innerHTML = ''; for (const [v, t, d] of [['1', 'Normal', 'One dot per normal pixel. Much faster on sharp laptop screens, a tiny bit softer.'], ['1.5', 'Sharp', 'In between.'], ['2', 'Extra sharp', 'Every pixel of a sharp screen. Needs a strong graphics card.']]) box.append(h('button', { class: cur() === v ? 'on' : '', onclick: () => { try { localStorage.setItem('fizz.sharpness', v); } catch (e) { /* */ } draw(); changed(); } }, h('b', { text: t }), h('small', { text: d }))); }; draw(); return box; })(),
      h('h3', { class: 'sec', text: 'Physics' }),
      opts('physicsHz', [[60, 'Standard', '60 steps a second, same as the website.'], [120, 'Precise', '120 steps a second: steadier stacks, fewer things passing through walls.'], [240, 'Extreme', '240 steps a second: for fast vehicles and big piles. Uses more power.']], true),
      h('h3', { class: 'sec', text: 'Performance' }),
      h('div', { class: 'box' }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Unlimited frame rate' }), h('small', { text: 'Don\'t wait for the screen\'s refresh. Smoother on high-refresh monitors; uses more power.' })), sw('uncapped', true))),
      ...(N && N.playGame ? [h('h3', { class: 'sec', text: 'Windows' }),
        opts('separateWindows', [[false, 'Together', 'Close a game\'s editor and the Hub comes back.'], [true, 'Separate', 'Every window lives on its own. Keep playing a game with the editor and Hub closed. The app ends when the last window closes.']]),
        h('div', { class: 'box', style: { marginTop: '10px' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Close the Hub when a project opens' }), h('small', { text: 'Open it again any time with Ctrl+Shift+H (File › Hub).' })), sw('closeHubOnOpen'))),
        h('p', { style: { color: 'var(--faint)', margin: '8px 2px 0' }, text: 'Games you play from the editor (the ↗ button) or from a project\'s ⋯ menu open in their own window.' })] : []),
      ...(window.Fizz && Fizz.Kit && Fizz.Kit.liveSettings ? (() => { const K = Fizz.Kit, cfg = K.liveSettings(); const save = () => K.saveLiveSettings(cfg);
        const onB = h('button', { class: 'switch' + (cfg.on ? ' on' : '') }); onB.onclick = () => { cfg.on = !cfg.on; save(); onB.classList.toggle('on', cfg.on); };
        const aiB = h('button', { class: 'switch' + (cfg.ai ? ' on' : '') }); aiB.onclick = () => { cfg.ai = !cfg.ai; save(); aiB.classList.toggle('on', cfg.ai); };
        const evB = h('button', { class: 'switch' + (cfg.everywhere !== false ? ' on' : '') }); evB.onclick = () => { cfg.everywhere = cfg.everywhere === false; save(); evB.classList.toggle('on', cfg.everywhere !== false); };
        const cam = h('div', { class: 'opt' }); const drawCam = () => { cam.innerHTML = ''; for (const [v, t, d] of [['avatar', 'Cartoon face', 'A funny face that reacts to the game (😱 when you\'re chased, 🤩 when you win).'], ['webcam', 'My real camera', 'Your webcam in the corner, like a real streamer. Fizz asks first. Nothing is recorded or sent anywhere.'], ['none', 'No camera', 'Just the chat and viewers.']]) cam.append(h('button', { class: cfg.cam === v ? 'on' : '', onclick: () => { cfg.cam = v; save(); drawCam(); } }, h('b', { text: t }), h('small', { text: d }))); }; drawCam();
        const nm = h('input', { value: cfg.name || 'You', placeholder: 'Your streamer name', style: { width: '180px' } }); nm.oninput = () => { cfg.name = nm.value.slice(0, 24) || 'You'; save(); };
        return [h('h3', { class: 'sec', text: '📺 Livestream mode (just for fun)' }),
          h('div', { class: 'box' }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Livestream mode' }), h('small', { text: 'Every game you play pretends to be live: a LIVE badge, viewer count, followers, and a chat that reacts to what you do (“RUN!!” when something chases you, “GG” when you win). Not a real stream: nobody can see you. Games can make chat say things with makeChatSay.' })), onB)),
          h('div', { class: 'box', style: { marginTop: '10px' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Chat everywhere' }), h('small', { text: 'The chat floats over ALL of Fizz: this Hub, the editor, menus, the pause menu, photo mode and your games. It talks about what you\'re doing (coding, picking a game, taking photos…). Type in its box to talk to chat. ⇄ moves it to the other side, – hides it.' })), evB)),
          h('div', { style: { marginTop: '10px' } }, cam),
          h('div', { class: 'box', style: { marginTop: '10px' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Streamer name' }), h('small', { text: 'Shown under your camera, and chat says hi to it.' })), nm)),
          h('div', { class: 'box', style: { marginTop: '10px' } }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Smart AI chat' }), h('small', { text: 'If the game you\'re playing has its own AI key (Project settings › Web & AI), chat uses it every 20 seconds for extra messages. Games without a key use Fizz\'s built-in chat.' })), aiB))]; })() : []),
      ...(window.Fizz && Fizz.PaidMode ? (() => { const P = Fizz.PaidMode, b = h('button', { class: 'switch' + (P.on ? ' on' : '') }); b.onclick = () => { P.toggle(); b.classList.toggle('on', P.on); }; return [h('h3', { class: 'sec', text: '😂 Paid Mode (meme)' }),
        h('div', { class: 'box' }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Paid Mode' }), h('small', { text: 'Pretend almost everything costs Fizz Bucks: fake plans, wallet, card screens and pop-ups. A joke: no real money, ever. Works in the Hub and the editor.' })), b),
          (() => { const n = h('button', { class: 'switch' + (P.nag ? ' on' : '') }); n.onclick = () => { P.setNag(!P.nag); n.classList.toggle('on', P.nag); }; return h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Bug me constantly 😈' }), h('small', { text: 'While Paid Mode is on, a begging pop-up every 20 seconds. Each one has a "Stop bugging me" button.' })), n); })(),
          h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Wallet, sponsor codes and dev panel' }), h('small', { text: 'Fizz Bucks, transactions, sponsor codes, and the 🛠️ Dev button.' })), h('button', { class: 'btn', onclick: () => P.wallet(), text: '👛 Open wallet' })))]; })() : []),
      h('h3', { class: 'sec', text: 'Projects' }),
      h('div', { class: 'box' }, h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Where new projects go' }), folder), h('button', { class: 'btn', onclick: async () => { const d = await N.pickFolder(); if (d) { await set({ projectsDir: d }); folder.textContent = d; folder.title = d; } } }, svg(I.folder), 'Change')),
        h('div', { class: 'line' }, h('div', { class: 't' }, h('b', { text: 'Backups' }), h('small', { text: 'Each project keeps its last 10 hourly backups in a Backups folder next to it.' })))),
      h('h3', { class: 'sec', text: 'About' }),
      h('div', { class: 'box' }, h('div', { class: 'kv' },
        h('span', { text: 'Version' }), h('b', { text: info.version || '' }),
        h('span', { text: 'Graphics' }), h('b', { text: gpu.webgl2 ? 'WebGL 2: ' + gpu.webgl2.replace(/_/g, ' ') : 'Unknown' }),
        h('span', { text: 'Engine' }), h('b', { text: `Electron ${info.electron || ''} · Chrome ${info.chrome || ''}` }),
        h('span', { text: 'Libraries' }), h('b', { text: 'Three.js 0.170 · cannon-es 0.20 (built in, works offline)' }))));
  }

  /* ---------------- start ---------------- */
  if (N) {
    N.info().then(i => { $('#ver').textContent = 'Fizz Studio ' + i.version; $('#updates').onclick = e => { e.preventDefault(); N.openExternal(i.releases); }; });
    N.onProjectsChanged(() => { if (page === 'projects' && !document.querySelector('#layer .scrim')) go('projects'); });
  }
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.key.toLowerCase() === 'n') { e.preventDefault(); newProject(); }
    if (e.key.toLowerCase() === 'o') { e.preventDefault(); addProject(); }
  });
  go('projects');
  // make the template pictures in the background once the 3D engine is ready
  if (window.Fizz && Fizz.whenLibsReady) Fizz.whenLibsReady(() => setTimeout(() => templates().forEach(t => shotFor(t.id)), 400));
  window.FizzHub = { go, newProject, snap };
})();
