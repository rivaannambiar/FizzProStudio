/*!
 * Fizz Studio — 🤖 Godot 4 importer.
 * Turns a Godot 4 project (a .zip or a folder with project.godot) into a Fizz project:
 *  - every .tscn scene becomes a Fizz scene (the main scene starts first)
 *  - shapes (BoxMesh, SphereMesh… and CSG shapes), materials and colours, .glb/.gltf/.obj/.fbx models, pictures, sounds
 *  - cameras, lights, WorldEnvironment, static / rigid / character bodies, areas and collision shapes
 *  - 2D: Sprite2D, AnimatedSprite2D, bodies and shapes, Camera2D, Polygon2D, ColorRect · UI: Label, Button, TextureRect, Panel
 *  - instanced scenes are placed in as copies
 *  - GDScript: the simple bits are translated to Fizz code; anything else is kept as a comment so you can see it
 * Editor only. Free and open source (MIT).
 */
(function (root) {
'use strict';
const Fizz = root.Fizz = root.Fizz || {};
const G = Fizz.Godot = {};
const r3 = v => Math.round(v * 1000) / 1000;

/* ======================================================= reading Godot text files (.tscn, .tres, project.godot) */
/** Reads one Godot value: numbers, strings, Vector3(…), Transform3D(…), Color(…), ExtResource("id"), [arrays], {dicts}… */
function parseValue(src) {
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const val = () => {
    ws();
    const c = src[i];
    if (c === '"') { let s = ''; i++; while (i < src.length && src[i] !== '"') { if (src[i] === '\\') { i++; const e = src[i]; s += e === 'n' ? '\n' : e === 't' ? '\t' : e; } else s += src[i]; i++; } i++; return s; }
    if (c === '&' && src[i + 1] === '"') { i++; return val(); }
    if (c === '^' && src[i + 1] === '"') { i++; return { nodePath: val() }; }
    if (c === '[') { i++; const a = []; ws(); while (i < src.length && src[i] !== ']') { a.push(val()); ws(); if (src[i] === ',') i++; ws(); } i++; return a; }
    if (c === '{') { i++; const o = {}; ws(); while (i < src.length && src[i] !== '}') { const k = val(); ws(); if (src[i] === ':') i++; o[k] = val(); ws(); if (src[i] === ',') i++; ws(); } i++; return o; }
    if (/[0-9]/.test(c) || ('-+.'.includes(c) && /[0-9.]/.test(src[i + 1] || ''))) { const m = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(src.slice(i)); if (m) { i += m[0].length; return parseFloat(m[0]); } }
    const w = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (w) {
      i += w[0].length; ws();
      if (w[0] === 'true') return true; if (w[0] === 'false') return false; if (w[0] === 'null') return null;
      if (src[i] === '(') {
        i++; const args = []; ws();
        while (i < src.length && src[i] !== ')') { args.push(val()); ws(); if (src[i] === ',') i++; ws(); }
        i++;
        return { call: w[0], args };
      }
      return { word: w[0] };
    }
    i++; return null;
  };
  return val();
}
G.parseValue = parseValue;
/** Splits a .tscn / .tres / project.godot file into sections: [{ tag, attrs, props }] */
function parseSections(text) {
  const out = []; let cur = null;
  const lines = String(text).replace(/\r/g, '').split('\n');
  for (let li = 0; li < lines.length; li++) {
    let line = lines[li];
    if (/^\s*;/.test(line) || !line.trim()) continue;
    const head = /^\[([A-Za-z_0-9]+)(.*)\]\s*$/.exec(line);
    if (head) {
      cur = { tag: head[1], attrs: {}, props: {} }; out.push(cur);
      const re = /([A-Za-z_0-9/]+)=("(?:[^"\\]|\\.)*"|[A-Za-z_0-9]+\([^)]*\)|[^\s\]]+)/g; let m;
      while ((m = re.exec(head[2]))) cur.attrs[m[1]] = parseValue(m[2]);
      continue;
    }
    if (!cur) cur = { tag: '', attrs: {}, props: {} }, out.push(cur);
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim(); let rest = line.slice(eq + 1);
    // values can run over many lines: keep reading until brackets / quotes balance
    const balanced = s => { let d = 0, q = false; for (let k = 0; k < s.length; k++) { const ch = s[k]; if (q) { if (ch === '\\') k++; else if (ch === '"') q = false; continue; } if (ch === '"') q = true; else if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; } return d <= 0 && !q; };
    while (!balanced(rest) && li + 1 < lines.length) rest += '\n' + lines[++li];
    cur.props[key] = rest.length > 200000 ? { big: true } : parseValue(rest);
  }
  return out;
}
G.parseSections = parseSections;
const num = (v, d) => typeof v === 'number' ? v : d;
const vec = (v, d) => v && v.call && /^Vector[23]i?$/.test(v.call) ? v.args.map(x => num(x, 0)) : d;
function colorHex(c, d) {
  if (!c || c.call !== 'Color') return d;
  const [r, g, b] = c.args.map(x => Math.max(0, Math.min(1, num(x, 1))));
  const h = x => Math.round(Math.pow(x, 1 / 1) * 255).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
const alpha = c => c && c.call === 'Color' && c.args.length > 3 ? num(c.args[3], 1) : 1;

/* ======================================================= the project's files */
/** files: Map(path inside the project -> { size, bytes() -> Promise<Uint8Array>, text() -> Promise<string> }) */
async function readProject(files, log) {
  // find project.godot (the project might be inside a folder in the zip)
  const pg = [...files.keys()].filter(p => /(^|\/)project\.godot$/.test(p)).sort((a, b) => a.length - b.length)[0];
  if (!pg) throw new Error('There is no project.godot in there, so it isn\'t a Godot project.');
  const base = pg.slice(0, pg.length - 'project.godot'.length);
  const res = new Map();
  for (const [p, f] of files) if (p.startsWith(base) && !/(^|\/)\.godot\//.test(p.slice(base.length))) res.set('res://' + p.slice(base.length), f);
  const proj = parseSections(await res.get('res://project.godot').text());
  const sec = name => (proj.find(s => s.tag === name) || { props: {} }).props;
  const app = sec('application');
  const info = { name: app['config/name'] || 'Godot game', main: app['run/main_scene'] || '', inputs: {}, gravity: num(sec('physics')['3d/default_gravity'], 9.8), ppu: 64 };
  // custom input actions (keys)
  const inp = sec('input');
  for (const k in inp) { const ev = inp[k] && inp[k].events; if (!Array.isArray(ev)) continue; const keys = []; for (const e of ev) { if (!e || e.call !== 'Object') continue; const s = JSON.stringify(e.args); const re = /"(?:physical_keycode|keycode)",(?:null,)?(\d+)/g; let m, code = 0; while ((m = re.exec(s))) if (+m[1] && !code) code = +m[1]; if (code) keys.push(keyFromCode(code)); if (/InputEventMouseButton/.test(s)) keys.push('mouse'); } if (keys.length) info.inputs[k] = keys.filter(Boolean); }
  // uid:// -> path, from .uid files, .import files and scene headers
  const uids = new Map();
  for (const [p, f] of res) {
    if (/\.uid$/.test(p)) { const t = (await f.text()).trim(); if (/^uid:\/\//.test(t)) uids.set(t, p.slice(0, -4)); }
    else if (/\.import$/.test(p)) { const m = /uid="(uid:\/\/[^"]+)"/.exec(await f.text()); if (m) uids.set(m[1], p.slice(0, -7)); }
    else if (/\.(tscn|tres)$/.test(p)) { const t = await f.text(); const m = /^\[gd_(?:scene|resource)[^\]]*uid="(uid:\/\/[^"]+)"/m.exec(t); if (m) uids.set(m[1], p); }
  }
  info.uids = uids; info.res = res;
  if (/^uid:/.test(info.main)) info.main = uids.get(info.main) || '';
  if (log) log(`Found the Godot project "${info.name}" (${res.size} files).`);
  return info;
}
// Godot key codes -> Fizz key names
function keyFromCode(c) {
  if (c >= 65 && c <= 90) return String.fromCharCode(c).toLowerCase();
  if (c >= 48 && c <= 57) return String.fromCharCode(c);
  return ({ 32: 'space', 4194319: 'left', 4194321: 'right', 4194320: 'up', 4194322: 'down', 4194309: 'enter', 4194305: 'escape', 4194325: 'shift', 4194326: 'control', 4194328: 'alt', 4194306: 'tab', 4194308: 'backspace' })[c] || null;
}

/* ======================================================= turning one scene into Fizz objects */
const T = () => Fizz.libs.THREE;
const TWO_D = /^(Node2D|Sprite2D|AnimatedSprite2D|CharacterBody2D|RigidBody2D|StaticBody2D|Area2D|CollisionShape2D|CollisionPolygon2D|Camera2D|TileMap|TileMapLayer|Polygon2D|Line2D|Marker2D|Path2D|PathFollow2D|ParallaxBackground|ParallaxLayer|CanvasLayer|GPUParticles2D|CPUParticles2D|PointLight2D|AudioStreamPlayer2D|RayCast2D|AnimationPlayer|Timer|Node)$/;
const UI = /^(Control|Label|Button|TextureRect|ColorRect|Panel|PanelContainer|MarginContainer|VBoxContainer|HBoxContainer|CenterContainer|RichTextLabel|ProgressBar|TextureButton|LineEdit|TextureProgressBar|NinePatchRect|GridContainer)$/;

class Importer {
  constructor(info, log) { this.info = info; this.log = log; this.assets = new Map(); this.project = null; this.scripts = new Map(); this.scenes = new Map(); this.notes = []; this.stats = { objects: 0, scenes: 0, scripts: 0, models: 0, pictures: 0, sounds: 0, skipped: {} }; }
  note(t) { this.notes.push(t); }
  lost(p) { (this.missing = this.missing || new Set()).add(p); }
  skip(type) { this.stats.skipped[type] = (this.stats.skipped[type] || 0) + 1; }
  path(p) { if (!p) return null; if (/^uid:/.test(p)) return this.info.uids.get(p) || null; return this.info.res.has(p) ? p : this.near(p) || p; }
  /** The file isn't where Godot says (files dropped without their folders): find the one whose path ends most alike. */
  near(p) {
    if (!this.byName) { this.byName = new Map(); for (const k of this.info.res.keys()) { const b = k.split('/').pop().toLowerCase(); if (!this.byName.has(b)) this.byName.set(b, []); this.byName.get(b).push(k); } }
    const want = String(p).toLowerCase().split('/'), list = this.byName.get(want[want.length - 1]); if (!list) return null;
    const score = k => { const a = k.toLowerCase().split('/'); let n = 0; while (n < a.length && n < want.length && a[a.length - 1 - n] === want[want.length - 1 - n]) n++; return n; };
    return list.slice().sort((a, b) => score(b) - score(a))[0];
  }
  async file(p) { p = this.path(p); return p ? this.info.res.get(p) : null; }
  /** Adds a file as a Fizz asset (once). */
  async asset(p, type) {
    p = this.path(p); if (!p) return null;
    if (this.assets.has(p)) return this.assets.get(p);
    const f = this.info.res.get(p); if (!f) { this.lost(p); return null; }
    const ext = (p.split('.').pop() || '').toLowerCase();
    const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', glb: 'model/gltf-binary', gltf: 'model/gltf+json', obj: 'text/plain', fbx: 'application/octet-stream', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav' };
    const kind = type || ({ png: 'texture', jpg: 'texture', jpeg: 'texture', webp: 'texture', svg: 'texture', gif: 'texture', glb: 'model', gltf: 'model', obj: 'model', fbx: 'model', ogg: 'sound', mp3: 'sound', wav: 'sound' })[ext];
    if (!kind) { this.note('Can\'t use ' + p + ' yet.'); this.assets.set(p, null); return null; }
    const bytes = await f.bytes();
    let data = 'data:' + (MIME[ext] || 'application/octet-stream') + ';base64,' + b64(bytes);
    if (ext === 'gltf') { const inl = await this.inlineGltf(p, bytes); if (inl) data = inl; }
    const a = { id: Fizz.Util.id('a'), name: p.split('/').pop(), type: kind, format: ext === 'jpeg' ? 'jpg' : ext, data, size: bytes.length, meta: { scale: 1, from: p } };
    if (kind === 'texture') { const wh = imageSize(bytes, ext); if (wh) a.meta.w = wh[0], a.meta.h = wh[1]; }
    const dir = p.replace(/^res:\/\//, '').split('/').slice(0, -1).join('/'); if (dir) a.folder = dir;
    this.project.assets.push(a); this.assets.set(p, a);
    this.stats[kind === 'model' ? 'models' : kind === 'texture' ? 'pictures' : 'sounds']++;
    return a;
  }
  /** .gltf files point at other files (.bin, pictures): put them inside so it works alone. */
  async inlineGltf(p, bytes) {
    try {
      const j = JSON.parse(new TextDecoder().decode(bytes)), dir = p.slice(0, p.lastIndexOf('/') + 1);
      for (const list of [j.buffers || [], j.images || []]) for (const b of list) if (b.uri && !/^data:/.test(b.uri)) { const f = this.info.res.get(dir + decodeURIComponent(b.uri)); if (f) { const ext = b.uri.split('.').pop().toLowerCase(); b.uri = 'data:' + (ext === 'bin' ? 'application/octet-stream' : ext === 'png' ? 'image/png' : 'image/jpeg') + ';base64,' + b64(await f.bytes()); } }
      return 'data:model/gltf+json;base64,' + b64(new TextEncoder().encode(JSON.stringify(j)));
    } catch (e) { return null; }
  }
  /** A .tscn as nodes, with its resources. Cached. */
  async sceneFile(p) {
    p = this.path(p);
    if (this.scenes.has(p)) return this.scenes.get(p);
    const f = this.info.res.get(p); if (!f) return null;
    const secs = parseSections(await f.text());
    const ext = {}, sub = {}, nodes = [], conns = [];
    for (const s of secs) {
      if (s.tag === 'ext_resource') ext[s.attrs.id] = { type: s.attrs.type, path: s.attrs.uid && this.info.uids.get(s.attrs.uid) || s.attrs.path };
      else if (s.tag === 'sub_resource') sub[s.attrs.id] = Object.assign({ type: s.attrs.type }, s.props);
      else if (s.tag === 'node') nodes.push(Object.assign({}, s.attrs, { props: s.props }));
      else if (s.tag === 'connection') conns.push(s.attrs);
    }
    const sc = { path: p, ext, sub, nodes, conns };
    this.scenes.set(p, sc); return sc;
  }
  /** Follows ExtResource / SubResource to the real thing (sub resources, or .tres files). */
  async resolve(sc, v) {
    if (!v || !v.call) return v;
    sc = sc || { ext: {}, sub: {} };
    if (v.call === 'SubResource') return sc.sub[v.args[0]] || null;
    if (v.call === 'ExtResource') {
      const e = sc.ext[v.args[0]]; if (!e) return null;
      if (/\.tres$/.test(e.path || '')) { const f = await this.file(e.path); if (!f) return null; const secs = parseSections(await f.text()); const r = secs.find(s => s.tag === 'resource'); const inner = { path: e.path, ext: {}, sub: {} }; for (const s of secs) { if (s.tag === 'ext_resource') inner.ext[s.attrs.id] = { type: s.attrs.type, path: s.attrs.uid && this.info.uids.get(s.attrs.uid) || s.attrs.path }; if (s.tag === 'sub_resource') inner.sub[s.attrs.id] = Object.assign({ type: s.attrs.type }, s.props); } const hd = secs.find(s => s.tag === 'gd_resource'); return r ? Object.assign({ type: hd && hd.attrs.type, _sc: inner }, r.props) : null; }
      return { type: e.type, extPath: e.path };
    }
    return v;
  }
  /** Colour / picture / see-through from a Godot material. */
  async material(sc, m) {
    m = await this.resolve(sc, m); if (!m) return null;
    const out = {}, msc = m._sc || sc;
    if (m.albedo_color) { out.color = colorHex(m.albedo_color, '#ffffff'); const a = alpha(m.albedo_color); if (a < 1) out.opacity = r3(a); }
    if (m.albedo_texture) { const t = await this.resolve(msc, m.albedo_texture); if (t && t.extPath) { const a = await this.asset(t.extPath, 'texture'); if (a) { out.texture = a.id; if (!m.albedo_color) out.color = '#ffffff'; } } }
    if (m.emission_enabled) out.style = 'glow';
    if (m.shading_mode === 0) out.style = 'unlit';
    return out;
  }

  /** Builds a whole Fizz scene from a .tscn. */
  async buildScene(p) {
    const sc = await this.sceneFile(p); if (!sc) return null;
    const name = p.replace(/^res:\/\//, '').replace(/\.tscn$/, '').split('/').pop();
    const scene = { id: Fizz.Util.id('s'), name: niceName(name), settings: Object.assign(Fizz.defaultSceneSettings(), { fog: false }), objects: [] };
    this.cur = { scene, twoD: false, hasLight: false, hasCam: false, player: null, ids: new Map(), path: p };
    const rootNode = sc.nodes.find(n => n.parent === undefined);
    const twoD = rootNode && (TWO_D.test(rootNode.type || '') || UI.test(rootNode.type || '')) && rootNode.type !== 'Node' || sc.nodes.some(n => /2D$/.test(n.type || '')) && !sc.nodes.some(n => /3D$/.test(n.type || ''));
    this.cur.twoD = !!twoD;
    if (twoD) Object.assign(scene.settings, { twoD: true, sky: 'color', skyColor: '#4d4d4d', ambient: 1.2, gravity: -24 });
    else scene.settings.gravity = -Math.abs(this.info.gravity || 9.8) * 1.8;
    const ran = await this.runScripts(p); this.cur.ran = ran ? ran.scripts : new Set();
    await this.addNodes(sc, null, [], 0);
    if (ran) await this.addMade(ran);
    // a 3D scene with no light or camera still needs to be seen
    if (!twoD && !this.cur.hasLight) scene.objects.push(Fizz.newObject('Sun', [{ type: 'Light', kind: 'sun', brightness: 1 }], { position: [6, 12, 4], rotation: [50, 30, 0] }));
    if (!this.cur.hasCam && !this.cur.player) scene.objects.push(Fizz.newObject('Main Camera', [{ type: 'Camera', main: true, ortho: !!twoD, size: 10 }], twoD ? { position: [0, 0, 40], rotation: [0, 180, 0] } : { position: [0, 6, 14], rotation: [20, 180, 0] }));
    this.stats.scenes++;
    return scene;
  }
  /* ---------- worlds that are built by code */
  /** Runs the scene's scripts once (see fizz-gdrun.js). Returns null if they don't make anything. */
  async runScripts(p) {
    const R = Fizz.GDRun; if (!R) return null;
    if (!this.texts) {
      this.texts = new Map(); this.glbs = new Map(); this.tresCache = new Map();
      for (const [k, f] of this.info.res) if (/\.(gd|tscn|tres|json|txt|csv)$/.test(k) && !(f.size > 3e6)) this.texts.set(k, await f.text());
      this.canBuild = R.builds(this.texts);
      if (this.canBuild) for (const k of this.info.res.keys()) if (/\.tscn$/.test(k)) await this.sceneFile(k);
    }
    if (!this.canBuild) return null;
    // animations inside the models the scripts talk about
    let words = ''; for (const [k, t] of this.texts) if (/\.(gd|tscn|json)$/.test(k)) words += t + '\n'; words = words.toLowerCase();
    for (const [k, f] of this.info.res) if (/\.(glb|gltf)$/i.test(k) && !this.glbs.has(k) && (words.length > 4e6 || words.includes(k.split('/').pop().replace(/\.\w+$/, '').toLowerCase()))) this.glbs.set(k, glbInfo(await f.bytes()));
    const find = q => { if (!q) return null; if (!/^(res|uid):/.test(q)) q = /^user:/.test(q) ? '' : this.cur.path.replace(/[^/]*$/, '') + q; const r = this.path(q); return r && this.info.res.has(r) ? r : null; };
    const host = { texts: this.texts, find, scene: q => this.scenes.get(find(q)) || null, model: q => this.glbs.get(find(q)) || null, fromRaw: (v, sc, r) => fromRaw(v, sc, r),
      tres: (q, r) => { const secs = parseSections(this.texts.get(q) || ''), rs = secs.find(x => x.tag === 'resource'), hd = secs.find(x => x.tag === 'gd_resource'); if (!rs) return null; const inner = { ext: {}, sub: {} }; for (const x of secs) { if (x.tag === 'ext_resource') inner.ext[x.attrs.id] = { type: x.attrs.type, path: x.attrs.path }; if (x.tag === 'sub_resource') inner.sub[x.attrs.id] = Object.assign({ type: x.attrs.type }, x.props); } const o = new R.Obj((hd && hd.attrs.type) || 'Resource'); o.raw = rs.props; o.sc = inner; return o; } };
    let out = null; try { out = R.play(host, p); } catch (e) { console.warn(e); this.note('A script that builds the world stopped: ' + (e.message || e)); }
    if (!out || !out.made) return null;
    // which scripts did the building?
    out.scripts = new Set(); const mark = o => { if (o.scriptPath && /\badd_child\b/.test(this.texts.get(o.scriptPath) || '') && o.children.some(c => c.made)) out.scripts.add(o.scriptPath); o.children.forEach(mark); }; mark(out.root);
    if (!out.scripts.size) for (const [k, t] of this.texts) if (/\.gd$/.test(k) && /\badd_child\b/.test(t)) out.scripts.add(k);
    for (const m of out.missing) this.lost(m);
    for (const m of out.problems.slice(0, 12)) this.note('While building the world, ' + m);
    this.stats.built = (this.stats.built || 0) + out.made;
    return out;
  }
  /** Turns the nodes that scripts made into Fizz objects. */
  async addMade(ran) {
    const ids = new Map(); let count = 0;
    const go = async (o, path, parentId, made) => {
      let id = parentId;
      if (made || o.made) { if (++count > 6000) return; id = await this.addLive(o, parentId); made = true; }
      else id = this.cur.ids.get(path) || parentId;
      if (id) ids.set(o, id);
      for (const c of o.children) if (!c.inModel) await go(c, path === '.' ? c.name : path + '/' + c.name, id, made);
    };
    await go(ran.root, '.', null, false);
    if (count > 6000) this.note('The scripts made more than 6000 things. Fizz kept the first 6000.');
    // things that kept moving: a little script plays the same path back
    let k = 0; const byId = new Map(this.cur.scene.objects.map(o => [o.id, o]));
    for (const [node, m] of ran.moves) { const o = byId.get(ids.get(node)); if (!o || ++k > 80) continue; this.addPath(o, m); }
    if (k) this.note(k + (k === 1 ? ' thing moves' : ' things move') + ' by code (like cars or a swaying camera). Fizz recorded where they go and plays it back in a loop.');
    // so a player can stand on things: solid boxes on models that stay still
    for (const [node, id] of ids) { const o = byId.get(id); if (o && node.model && !ran.moves.has(node) && !o.components.some(c => c.type === 'Collider')) o.components.push(Fizz.makeComponent('Collider', { shape: node.gone ? 'auto' : 'box' })); }
  }
  /** One node made by a script -> one Fizz object. Returns its id (or its parent's when there is nothing to show). */
  async addLive(o, parentId) {
    const props = Object.assign({}, o.raw || {}); delete props.script;
    for (const k in o.props) props[k] = toRaw(o.props[k]);
    if (o.props.position || o.props.rotation || o.props.scale) delete props.transform;
    if (/^(SubViewport|SubViewportContainer|CanvasLayer|Window)$/.test(o.cls)) return parentId;
    if (o.cls === 'TextureRect' && (!o.props.texture || o.props.texture.cls === 'ViewportTexture') && !(o.raw && o.raw.texture)) return parentId;
    const n = { name: o.name || o.cls, type: o.cls, leaf: !o.children.some(c => !c.inModel) };
    if (o.model) { const id = await this.addModel(n, props, parentId, o.model); const ob = this.cur.scene.objects.find(q => q.id === id), mr = ob && ob.components.find(c => c.shape === 'model'); if (mr && o.clip) mr.animation = o.clip; return id; }
    if (o.cls === 'MultiMeshInstance3D' && o.props.multimesh && o.props.multimesh.items) {
      const mm = o.props.multimesh, holder = this.obj(n.name, [], parentId, this.transform(props), o.cls), mesh = toRaw(mm.props.mesh); let i = 0;
      for (const x of mm.items) if (x && i++ < 1500) await this.addNode({ ext: {}, sub: {}, nodes: [] }, { name: n.name + ' ' + i, type: 'MeshInstance3D', leaf: true }, { mesh, transform: toRaw(x), material_override: props.material_override }, holder.id);
      return holder.id;
    }
    if (o.scriptPath && !this.cur.ran.has(o.scriptPath)) props.script = { type: 'Script', extPath: o.scriptPath };
    return await this.addNode(o.sc || { ext: {}, sub: {}, nodes: [] }, n, props, parentId) || parentId;
  }
  addPath(o, m) {
    const keys = m.keys.map(k => { const q = k.slice(); if (o.flipped) { q[4] = -q[4]; q[5] += 180; q[6] = -q[6]; } return '[' + q.map(r3).join(', ') + ']'; });
    const code = `# Where "${o.name}" goes, recorded from the Godot project.
# Each row is: time, x, y, z, turn x, turn y, turn z. Change "speed" to make it faster or slower.
speed = 1
keys = [${keys.join(', ')}]
total = ${r3(m.total)}
t = 0
i = 1
every frame
    t = t + delta * speed
    if t >= total
        t = t - total
        i = 1
    end
    while i < keys.length - 1 and keys[i + 1][1] <= t
        i = i + 1
    end
    a = keys[i]
    b = keys[i + 1]
    k = clamp((t - a[1]) / max(b[1] - a[1], 0.0001), 0, 1)
    me.position = (a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k)
    me.rotation = (a[5] + (b[5] - a[5]) * k, a[6] + (b[6] - a[6]) * k, a[7] + (b[7] - a[7]) * k)
end
`;
    const scr = { id: Fizz.Util.id('sc'), name: 'Path of ' + o.name, code, lang: 'fizz', folder: 'Paths' }; this.project.scripts.push(scr); this.stats.scripts++;
    o.components.push({ type: 'Script', script: scr.id, vars: {} });
  }
  /** Adds the nodes of a scene under `parentId`. prefix = path to the instanced scene's root. */
  async addNodes(sc, parentId, overrides, depth, asRoot) {
    if (depth > 6) return null;
    let rootId = null; const pre = asRoot ? asRoot.pre : ''; const full = path => path === '.' ? pre || '.' : pre ? pre + '/' + path : path;
    const byPath = new Map(); // Godot node path -> Fizz object id
    for (const n of sc.nodes) {
      const path = n.parent === undefined ? '.' : (n.parent === '.' ? n.name : n.parent + '/' + n.name);
      const parent = n.parent === undefined ? parentId : byPath.get(n.parent === '.' ? '.' : n.parent) || parentId;
      // properties set by the scene that instanced this one win
      const over = overrides.find(o => o.path === path);
      const props = Object.assign({}, n.props, over ? over.props : {});
      let id;
      if (n.instance) {
        // another scene (or a model) put in here
        const e = sc.ext[n.instance.args && n.instance.args[0]];
        const ip = e && (e.path || '');
        if (/\.(glb|gltf|obj|fbx|blend)$/i.test(ip)) id = await this.addModel(n, props, parent, ip);
        else if (/\.tscn$/.test(ip)) {
          const child = await this.sceneFile(ip);
          if (child) {
            const childOver = sc.nodes.filter(m => m !== n && m.parent && (m.parent === path || m.parent.startsWith(path + '/'))).map(m => ({ path: (m.parent === path ? m.name : m.parent.slice(path.length + 1) + '/' + m.name), props: m.props }));
            // the instanced scene's root becomes this node (its name and place, its own parts)
            id = await this.addNodes(child, parent, childOver, depth + 1, { name: n.name, props, pre: full(path) });
          }
        }
        if (id) { byPath.set(path, id); this.cur.ids.set(full(path), id); }
        continue;
      }
      if (overrides.length && over && !n.type) continue;
      let nn = n, pp = props;
      if (n.parent === undefined && asRoot) { nn = Object.assign({}, n, { name: asRoot.name }); pp = Object.assign({}, n.props, { transform: undefined, position: undefined, rotation: undefined, scale: undefined }); for (const k of ['transform', 'position', 'rotation', 'scale', 'visible']) if (asRoot.props[k] !== undefined) pp[k] = asRoot.props[k]; for (const k in asRoot.props) if (pp[k] === undefined && asRoot.props[k] !== undefined) pp[k] = asRoot.props[k]; }
      id = await this.addNode(sc, nn, pp, parent);
      if (id) { byPath.set(path, id); this.cur.ids.set(full(path), id); }
      if (n.parent === undefined) rootId = id;
    }
    // signals like body_entered -> scripts get "when touch"
    for (const c of sc.conns || []) { const fromId = byPath.get(c.from === '.' ? '.' : c.from), toId = byPath.get(c.to === '.' ? '.' : c.to); if (fromId && toId) (this.signals = this.signals || []).push({ from: fromId, to: toId, signal: c.signal, method: c.method }); }
    return rootId;
  }
  transform(props) {
    const THREE = T();
    if (this.cur.twoD) {
      const P = this.info.ppu, pos = vec(props.position, [0, 0]), sc = vec(props.scale, [1, 1]), rot = num(props.rotation, 0);
      if (props.transform && props.transform.call === 'Transform2D') { const a = props.transform.args.map(x => num(x, 0)); return { position: [r3(a[4] / P), r3(-a[5] / P), 0], rotation: [0, 0, r3(-Math.atan2(a[1], a[0]) * 180 / Math.PI)], scale: [r3(Math.hypot(a[0], a[1])), r3(Math.hypot(a[2], a[3])), 1] }; }
      return { position: [r3(pos[0] / P), r3(-pos[1] / P), 0], rotation: [0, 0, r3(-rot * 180 / Math.PI)], scale: [r3(sc[0]), r3(sc[1]), 1] };
    }
    const t = props.transform;
    if (t && t.call === 'Transform3D' && t.args.length >= 12) {
      const a = t.args.map(x => num(x, 0));
      const m = new THREE.Matrix4().set(a[0], a[1], a[2], a[9], a[3], a[4], a[5], a[10], a[6], a[7], a[8], a[11], 0, 0, 0, 1);
      const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(pos, q, s);
      const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'), D = 180 / Math.PI;
      return { position: [r3(pos.x), r3(pos.y), r3(pos.z)], rotation: [r3(e.x * D), r3(e.y * D), r3(e.z * D)], scale: [r3(s.x), r3(s.y), r3(s.z)] };
    }
    const pos = vec(props.position, [0, 0, 0]), rot = vec(props.rotation, [0, 0, 0]), sc = vec(props.scale, [1, 1, 1]), D = 180 / Math.PI;
    return { position: pos.map(r3), rotation: rot.map(x => r3(x * D)), scale: sc.map(r3) };
  }
  obj(name, comps, parent, tr, gtype) {
    const o = Fizz.newObject(name, comps, tr); o.parent = parent || null; if (gtype) o.godot = gtype;
    this.cur.scene.objects.push(o); this.stats.objects++; return o;
  }
  async addModel(n, props, parent, p) {
    const a = await this.asset(p, 'model');
    if (!a) { const st = standIn(p); const h = this.obj(n.name, [], parent, this.transform(props), 'model'); h.missingModel = p; this.obj(n.name + ' (missing model)', [{ type: 'MeshRenderer', shape: st.shape, color: st.color }], h.id, { position: [0, st.size[1] / 2, 0], scale: st.size }); return h.id; }
    return this.obj(n.name, [{ type: 'MeshRenderer', shape: 'model', model: a.id, color: '#ffffff' }], parent, this.transform(props), 'model').id;
  }
  /** One Godot node -> one Fizz object (sometimes with a child for its shape). */
  async addNode(sc, n, props, parent) {
    const type = n.type || 'Node', tr = this.transform(props), comps = [];
    let shapeChild = null, after = [];
    const D3 = !this.cur.twoD;
    if (props.visible === false) tr.hidden = true;
    switch (type) {
      case 'MeshInstance3D': case 'CSGBox3D': case 'CSGSphere3D': case 'CSGCylinder3D': case 'CSGTorus3D': case 'CSGMesh3D': case 'CSGPolygon3D': case 'CSGCombiner3D': {
        const mesh = /^CSG/.test(type) ? Object.assign({ type: type.replace('CSG', '').replace('3D', '') + 'Mesh' }, props) : await this.resolve(sc, props.mesh);
        const shp = await this.meshShape(sc, mesh, props);
        if (props.operation === 2) this.note(`"${n.name}" cuts a hole (CSG subtract). Fizz shows it as a normal shape; use a Cut Box to make the hole.`);
        if (shp) {
          const matV = props.material_override || props['surface_material_override/0'] || props.material || (mesh && mesh.material);
          const mat = await this.material(mesh && mesh._sc || sc, matV) || {};
          if (shp.model) comps.push({ type: 'MeshRenderer', shape: 'model', model: shp.model, color: mat.color || '#ffffff' });
          else { const mr = Object.assign({ type: 'MeshRenderer', shape: shp.shape, color: '#e9e2d6' }, mat); shapeChild = { mr, scale: shp.scale, offset: shp.offset }; }
          if (/^CSG/.test(type) && props.use_collision) comps.push({ type: 'Collider', shape: 'auto' });
        }
        break;
      }
      case 'Camera3D': comps.push({ type: 'Camera', fov: num(props.fov, 75), main: !this.cur.hasCam && props.current !== false, mode: 'fixed' }); this.cur.hasCam = true; break;
      case 'DirectionalLight3D': comps.push({ type: 'Light', kind: 'sun', color: colorHex(props.light_color, '#ffffff'), brightness: r3(num(props.light_energy, 1)), shadows: !!props.shadow_enabled }); this.cur.hasLight = true; break;
      case 'OmniLight3D': comps.push({ type: 'Light', kind: 'point', color: colorHex(props.light_color, '#ffffff'), brightness: r3(num(props.light_energy, 1) * 1.5), range: r3(num(props.omni_range, 5)), shadows: !!props.shadow_enabled }); this.cur.hasLight = true; break;
      case 'SpotLight3D': comps.push({ type: 'Light', kind: 'spot', color: colorHex(props.light_color, '#ffffff'), brightness: r3(num(props.light_energy, 1) * 1.5), range: r3(num(props.spot_range, 5)), shadows: !!props.shadow_enabled }); this.cur.hasLight = true; break;
      case 'WorldEnvironment': await this.environment(sc, props); break;
      case 'StaticBody3D': case 'StaticBody2D': case 'AnimatableBody3D': case 'AnimatableBody2D': comps.push({ type: 'Collider', shape: 'auto' }); break;
      case 'RigidBody3D': case 'RigidBody2D': comps.push({ type: 'Collider', shape: 'auto' }, { type: 'Rigidbody', mass: r3(num(props.mass, 1)), useGravity: num(props.gravity_scale, 1) !== 0, freezeRotation: D3 ? [false, false, false] : [true, true, false], freezePosition: D3 ? [false, false, false] : [false, false, true] }); break;
      case 'Area3D': case 'Area2D': comps.push({ type: 'Collider', shape: 'auto', isTrigger: true }); break;
      case 'CharacterBody3D': case 'CharacterBody2D': {
        const scr = props.script ? await this.resolve(sc, props.script) : null;
        const looksLikePlayer = /player|hero|character|me\b/i.test(n.name) || (scr && scr.extPath && /player|hero/i.test(scr.extPath)) || !this.cur.player;
        if (looksLikePlayer && !this.cur.player) {
          const sp = await this.scriptSpeed(sc, props.script);
          const hasCam = sc.nodes.some(m => (m.parent === n.name || (m.parent || '').startsWith(n.name + '/')) && /Camera/.test(m.type || ''));
          comps.push({ type: 'PlayerController', view: D3 ? (hasCam ? 'first' : 'third') : 'side', walkSpeed: sp.speed || 5, runSpeed: (sp.speed || 5) * 1.7, jumpHeight: sp.jump ? r3(Math.min(6, Math.max(0.6, sp.jump * sp.jump / (2 * (this.info.gravity || 9.8))))) : 1.6 });
          this.cur.player = true;
          if (hasCam && D3) this.note(`"${n.name}" is the player. Its camera is now Fizz's player camera (first person).`);
          else if (hasCam) this.note(`"${n.name}" is the player, and the camera follows it.`);
          else this.note(`"${n.name}" is the player now: Fizz's Player Controller does walking and jumping.`);
        } else comps.push({ type: 'Collider', shape: 'auto' });
        break;
      }
      case 'CollisionShape3D': case 'CollisionShape2D': case 'CollisionPolygon2D': case 'CollisionPolygon3D':
        await this.collision(sc, n, props, parent); return null;
      case 'Sprite2D': case 'Sprite3D': case 'AnimatedSprite2D': case 'AnimatedSprite3D': case 'TextureRect': {
        let tex = props.texture ? await this.resolve(sc, props.texture) : null;
        if (!tex && props.sprite_frames) { const sf = await this.resolve(sc, props.sprite_frames); const first = sf && JSON.stringify(sf).match(/ExtResource\(\\?"?([^"\\)]+)/); if (first) tex = await this.resolve(sf._sc || sc, { call: 'ExtResource', args: [first[1]] }); if (sf) this.note(`"${n.name}" is animated; Fizz shows its first picture.`); }
        const a = tex && tex.extPath ? await this.asset(tex.extPath, 'texture') : null;
        if (type === 'TextureRect') { comps.push({ type: 'UIImage', picture: a ? a.id : '', anchor: 'top-left', offsetX: r3(vec(props.offset_left !== undefined ? { call: 'Vector2', args: [props.offset_left, props.offset_top || 0] } : props.position, [0, 0])[0]), offsetY: r3(num(props.offset_top, 0)), width: r3(num(props.offset_right, 100) - num(props.offset_left, 0)), height: r3(num(props.offset_bottom, 100) - num(props.offset_top, 0)) }); break; }
        if (a) {
          const hf = Math.max(1, num(props.hframes, 1)), vf = Math.max(1, num(props.vframes, 1)), P = D3 ? (1 / num(props.pixel_size, 0.01)) : this.info.ppu;
          const w = (a.meta.w || 64) / hf / P, h = (a.meta.h || 64) / vf / P;
          if (hf > 1 || vf > 1) this.note(`"${n.name}" uses a sprite sheet (${hf}×${vf}); Fizz shows the whole picture.`);
          shapeChild = { mr: { type: 'MeshRenderer', shape: D3 ? 'image' : 'sprite', texture: a.id, color: colorHex(props.modulate, '#ffffff'), billboard: props.billboard ? 'y' : 'none' }, scale: [r3(w * (props.flip_h ? -1 : 1)), r3(h * (props.flip_v ? -1 : 1)), 1], offset: props.centered === false ? [r3(w / 2), r3(-h / 2), 0] : [0, 0, 0] };
        }
        break;
      }
      case 'Polygon2D': case 'ColorRect': {
        if (type === 'ColorRect' && !this.cur.twoD) { comps.push(this.uiBox(props, { type: 'UIPanel', color: colorHex(props.color, '#ffffff'), opacity: alpha(props.color), round: 0 })); break; }
        const P = this.info.ppu;
        if (type === 'ColorRect') { const w = (num(props.offset_right, 40) - num(props.offset_left, 0)) / P, h = (num(props.offset_bottom, 40) - num(props.offset_top, 0)) / P; shapeChild = { mr: { type: 'MeshRenderer', shape: 'cube', color: colorHex(props.color, '#ffffff'), style: 'unlit' }, scale: [r3(w), r3(h), 0.05], offset: [r3(num(props.offset_left, 0) / P + w / 2), r3(-num(props.offset_top, 0) / P - h / 2), 0] }; }
        else { const pts = props.polygon && props.polygon.args ? props.polygon.args : []; const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1); if (xs.length) { const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); shapeChild = { mr: { type: 'MeshRenderer', shape: 'cube', color: colorHex(props.color, '#ffffff'), style: 'unlit' }, scale: [r3((x1 - x0) / P), r3((y1 - y0) / P), 0.05], offset: [r3((x0 + x1) / 2 / P), r3(-(y0 + y1) / 2 / P), 0] }; this.note(`"${n.name}" (a polygon) became a box the same size.`); } }
        break;
      }
      case 'Camera2D': comps.push({ type: 'Camera', main: !this.cur.hasCam, ortho: true, size: r3(10 / num((vec(props.zoom, [1, 1]))[0], 1)), mode: 'fixed' }); this.cur.hasCam = true; tr.position[2] = 40; after.push('follow'); break;
      case 'Label': case 'RichTextLabel': comps.push(this.uiBox(props, { type: 'UIText', text: String(props.text || ''), fontSize: num(props.theme_override_font_sizes && props.theme_override_font_sizes, 0) || num(props['theme_override_font_sizes/font_size'], 24), color: colorHex(props['theme_override_colors/font_color'], '#ffffff'), background: false })); break;
      case 'Button': case 'TextureButton': comps.push(this.uiBox(props, { type: 'UIButton', text: String(props.text || 'Button') })); break;
      case 'Panel': case 'PanelContainer': comps.push(this.uiBox(props, { type: 'UIPanel' })); break;
      case 'ProgressBar': case 'TextureProgressBar': comps.push(this.uiBox(props, { type: 'UIBar', max: num(props.max_value, 100), value: num(props.value, 0) })); break;
      case 'GPUParticles3D': case 'CPUParticles3D': case 'GPUParticles2D': case 'CPUParticles2D': if (Fizz.Components.Particles || (Fizz.Kit && Fizz.Kit.types && Fizz.Kit.types.Particles)) comps.push({ type: 'Particles' }); else this.skip(type); break;
      case 'AudioStreamPlayer': case 'AudioStreamPlayer2D': case 'AudioStreamPlayer3D': {
        const st = props.stream ? await this.resolve(sc, props.stream) : null; const a = st && st.extPath ? await this.asset(st.extPath, 'sound') : null;
        if (a && props.autoplay) (this.autoSounds = this.autoSounds || []).push({ name: n.name, sound: a.name.replace(/\.[a-z0-9]+$/i, ''), loop: true });
        break;
      }
      case 'Label3D': this.note(`"${n.name}" is 3D text: "${String(props.text || '').slice(0, 40)}". Fizz made an empty object there.`); break;
      case 'TileMap': case 'TileMapLayer': this.note(`"${n.name}" is a tile map. Fizz can't read Godot tile maps yet, so paint it again with Fizz's 2D tiles.`); this.skip(type); break;
      case 'AnimationPlayer': case 'AnimationTree': this.skip('animations'); break;
      default: if (!/^(Node|Node3D|Node2D|Marker3D|Marker2D|Control|CanvasLayer|VBoxContainer|HBoxContainer|MarginContainer|CenterContainer|GridContainer|Timer|RayCast3D|RayCast2D|Path3D|Path2D|PathFollow3D|PathFollow2D|NavigationRegion3D|NavigationAgent3D|NavigationAgent2D|SubViewport|SubViewportContainer|ParallaxBackground|ParallaxLayer|Skeleton3D|BoneAttachment3D|VisibleOnScreenNotifier3D|VisibleOnScreenNotifier2D)$/.test(type)) this.skip(type);
    }
    if (UI.test(type) && !comps.some(c => /^UI/.test(c.type))) { /* layout box: empty */ }
    // Godot's cameras, suns and spotlights look along -Z, Fizz's along +Z: turn them round
    let flipKid = null; const flip = type === 'Camera3D' || type === 'Camera2D' || type === 'DirectionalLight3D' || type === 'SpotLight3D';
    if (flip) { if (this.isLeaf(sc, n)) tr.rotation = [r3(-tr.rotation[0]), r3(tr.rotation[1] + 180), r3(-tr.rotation[2])]; else flipKid = comps.splice(0); }
    const o = this.obj(n.name, comps, parent, { position: tr.position, rotation: tr.rotation, scale: tr.scale }, type);
    if (flipKid) this.obj(n.name + (/Camera/.test(type) ? ' view' : ' light'), flipKid, o.id, { rotation: [0, 180, 0] }); else if (flip) o.flipped = true;
    if (tr.hidden) o.active = false;
    if (shapeChild) {
      // keep the Godot node's own size, and put the shape's size on the shape
      const hasKids = true;
      if (!hasKids) { o.components.push(shapeChild.mr); o.transform.scale = o.transform.scale.map((v, i) => r3(v * shapeChild.scale[i])); }
      else if (o.components.every(c => c.type === 'Collider') && this.isLeaf(sc, n)) { o.components.push(shapeChild.mr); o.transform.scale = o.transform.scale.map((v, i) => r3(v * shapeChild.scale[i])); if (shapeChild.offset.some(x => x)) o.transform.position = o.transform.position.map((v, i) => r3(v + shapeChild.offset[i] * (o.transform.scale[i] / (shapeChild.scale[i] || 1)))); }
      else this.obj(n.name + ' shape', [shapeChild.mr], o.id, { position: shapeChild.offset, scale: shapeChild.scale });
    }
    if (props.script) { const s = await this.script(sc, props.script, n, o); if (s) o.components.push({ type: 'Script', script: s.id, vars: {} }); }
    if (after.includes('follow')) { const cam = o.components.find(c => c.type === 'Camera'); if (cam && parent) { const par = this.cur.scene.objects.find(x => x.id === parent); if (par) { cam.mode = 'follow'; cam.target = par.name; cam.offset = [0, 0, 40]; } } }
    return o.id;
  }
  isLeaf(sc, n) { if (n.leaf !== undefined) return n.leaf; const path = n.parent === undefined ? '.' : n.parent === '.' ? n.name : n.parent + '/' + n.name; return !sc.nodes.some(m => m.parent === path); }
  uiBox(props, c) {
    const L = num(props.offset_left, 0), Tp = num(props.offset_top, 0), R = num(props.offset_right, L + 120), B = num(props.offset_bottom, Tp + 40);
    const ax = num(props.anchor_left, 0), ay = num(props.anchor_top, 0);
    const anchor = (ay >= 0.9 ? 'bottom' : ay >= 0.4 ? '' : 'top') + (ax >= 0.9 ? (ay >= 0.4 && ay < 0.9 ? 'right' : '-right') : ax >= 0.4 ? '' : (ay >= 0.4 && ay < 0.9 ? 'left' : '-left'));
    const an = { 'top-left': 'top-left', 'top-right': 'top-right', 'bottom-left': 'bottom-left', 'bottom-right': 'bottom-right', top: 'top', bottom: 'bottom', left: 'left', right: 'right', '': 'center' }[anchor] || 'top-left';
    const out = Object.assign({ anchor: an, offsetX: r3(Math.abs(L)), offsetY: r3(Math.abs(Tp)) }, c);
    if (c.type === 'UIPanel' || c.type === 'UIImage' || c.type === 'UIBar') { out.width = r3(Math.abs(R - L)) || 120; out.height = r3(Math.abs(B - Tp)) || 40; }
    return out;
  }
  async meshShape(sc, mesh, props) {
    if (!mesh) return null;
    const t = mesh.type || '';
    if (mesh.extPath) { const a = await this.asset(mesh.extPath, 'model'); return a ? { model: a.id } : null; }
    const v3 = (k, d) => vec(mesh[k], d);
    if (/^Box/.test(t)) { const s = v3('size', [1, 1, 1]); return { shape: 'cube', scale: s.map(r3), offset: [0, 0, 0] }; }
    if (/^Sphere/.test(t)) { const r = num(mesh.radius, 0.5), h = num(mesh.height, r * 2); return { shape: 'sphere', scale: [r3(r * 2), r3(h), r3(r * 2)], offset: [0, 0, 0] }; }
    if (/^Cylinder/.test(t)) { const r = Math.max(num(mesh.top_radius, num(mesh.radius, 0.5)), num(mesh.bottom_radius, num(mesh.radius, 0.5))), h = num(mesh.height, 2); if (num(mesh.top_radius, 1) === 0) return { shape: 'cone', scale: [r3(r * 2), r3(h), r3(r * 2)], offset: [0, 0, 0] }; return { shape: 'cylinder', scale: [r3(r * 2), r3(h), r3(r * 2)], offset: [0, 0, 0] }; }
    if (/^Capsule/.test(t)) { const r = num(mesh.radius, 0.5), h = num(mesh.height, 2); return { shape: 'capsule', scale: [r3(r * 2), r3(h / 2), r3(r * 2)], offset: [0, 0, 0] }; }
    if (/^Plane|^Quad/.test(t)) { const s = vec(mesh.size, [2, 2]); return /^Quad/.test(t) ? { shape: 'image', scale: [r3(s[0]), r3(s[1]), 1], offset: [0, 0, 0] } : { shape: 'plane', scale: [r3(s[0]), 1, r3(s[1])], offset: [0, 0, 0] }; }
    if (/^Prism/.test(t)) { const s = v3('size', [1, 1, 1]); return { shape: 'pyramid', scale: s.map(r3), offset: [0, 0, 0] }; }
    if (/^Torus/.test(t)) { const o = num(mesh.outer_radius, 1); return { shape: 'torus', scale: [r3(o * 2), r3(o * 2), r3(o * 2)], offset: [0, 0, 0] }; }
    this.note('A "' + t + '" shape became a box.'); return { shape: 'cube', scale: [1, 1, 1], offset: [0, 0, 0] };
  }
  /** CollisionShape -> the Collider on its body gets the right shape and size. */
  async collision(sc, n, props, parentId) {
    const body = this.cur.scene.objects.find(o => o.id === parentId); if (!body) return;
    let col = body.components.find(c => c.type === 'Collider');
    if (!col) { if (body.components.some(c => c.type === 'PlayerController')) return; col = Fizz.makeComponent('Collider', {}); body.components.push(col); }
    const sh = props.shape ? await this.resolve(sc, props.shape) : null; if (!sh) return;
    const tr = this.transform(props), t = sh.type || '';
    const P = this.cur.twoD ? this.info.ppu : 1;
    if (/Box|Rectangle/.test(t)) { const s = vec(sh.size, this.cur.twoD ? [20, 20] : [1, 1, 1]); col.shape = 'box'; col.size = this.cur.twoD ? [r3(s[0] / P), r3(s[1] / P), 1] : s.map(r3); }
    else if (/Sphere|Circle/.test(t)) { const r = num(sh.radius, 0.5) / P; col.shape = 'sphere'; col.size = [r3(r * 2), r3(r * 2), r3(r * 2)]; }
    else if (/Capsule/.test(t)) { const r = num(sh.radius, 0.5) / P, h = num(sh.height, 2) / P; col.shape = 'capsule'; col.size = [r3(r * 2), r3(h), r3(r * 2)]; }
    else if (/Cylinder/.test(t)) { const r = num(sh.radius, 0.5), h = num(sh.height, 2); col.shape = 'box'; col.size = [r3(r * 2), r3(h), r3(r * 2)]; }
    else if (/WorldBoundary/.test(t)) { col.shape = 'box'; col.size = [400, 0.2, 400]; }
    else col.shape = 'mesh';
    if (tr.position.some(v => v)) col.center = tr.position;
  }
  async environment(sc, props) {
    const env = props.environment ? await this.resolve(sc, props.environment) : null; if (!env) return;
    const st = this.cur.scene.settings;
    if (env.background_mode === 1 && env.background_color) { st.sky = 'color'; st.skyColor = colorHex(env.background_color, '#8fd3ff'); }
    if (env.fog_enabled) { st.fog = true; }
    if (env.ambient_light_energy !== undefined) st.ambient = r3(Math.min(1.5, 0.6 + 0.4 * num(env.ambient_light_energy, 1)));
  }
  /** Looks for speed / jump numbers in a player script. */
  async scriptSpeed(sc, sv) {
    const out = {}; const s = sv && await this.resolve(sc, sv); if (!s || !s.extPath) return out;
    const f = await this.file(s.extPath); if (!f) return out; const code = await f.text();
    const sp = /(?:const|var)\s+(?:SPEED|speed|move_speed|walk_speed)\s*(?::\s*\w+)?\s*:?=\s*([\d.]+)/.exec(code); if (sp) out.speed = r3(Math.min(20, +sp[1] / (this.cur.twoD ? this.info.ppu / 2 : 1)));
    const jv = /(?:const|var)\s+(?:JUMP_VELOCITY|jump_velocity|jump_speed|JUMP_SPEED|jump_force)\s*(?::\s*\w+)?\s*:?=\s*-?([\d.]+)/.exec(code); if (jv) out.jump = +jv[1] / (this.cur.twoD ? this.info.ppu / 2 : 1);
    return out;
  }
  async script(sc, sv, n, o) {
    const s = await this.resolve(sc, sv); if (!s || !s.extPath || !/\.gd$/.test(s.extPath)) { if (s && s.extPath) this.note('Can\'t translate ' + s.extPath + ' (only GDScript).'); return null; }
    const key = s.extPath + '|' + o.godot;
    if (this.scripts.has(key)) return this.scripts.get(key);
    const f = await this.file(s.extPath); if (!f) { this.lost(s.extPath); return null; }
    const code = await f.text();
    if (this.cur.ran && this.cur.ran.has(this.path(s.extPath))) return this.ranNote(s.extPath, code);
    const isPlayer = o.components.some(c => c.type === 'PlayerController');
    const fizz = translate(code, { raw: true, inputs: this.info.inputs, isPlayer, name: s.extPath.split('/').pop(), ppu: this.cur.twoD ? this.info.ppu : 1 });
    const scr = { id: Fizz.Util.id('sc'), name: s.extPath.split('/').pop().replace(/\.gd$/, ''), code: fizz, lang: 'fizz' };
    { const d = String(this.path(s.extPath)).replace(/^res:\/\//, '').split('/').slice(0, -1).join('/'); if (d) scr.folder = d; }
    this.project.scripts.push(scr); this.scripts.set(key, scr); this.stats.scripts++;
    return scr;
  }
}
Importer.prototype.ranNote = function (p, code) {
  const key = 'ran|' + p; if (this.scripts.has(key)) return this.scripts.get(key);
  const nm = p.split('/').pop();
  const scr = { id: Fizz.Util.id('sc'), name: nm.replace(/\.gd$/, ''), lang: 'fizz', code: '# ' + nm + ' built this world with code. Fizz ran it while importing, and everything it made is in the scene now.\n# So this script does nothing here: it is only the Godot code, kept as notes.\n\n' + code.replace(/\r/g, '').split('\n').map(l => '# ' + l).join('\n') + '\n' };
  this.project.scripts.push(scr); this.scripts.set(key, scr); return scr;
};
/** A box to stand in for a model that wasn't in the files. */
function standIn(p) {
  const w = String(p).toLowerCase(); const t = (re, size, color, shape) => re.test(w.split('/').pop()) || re.test(w.split('/').slice(-2)[0]) ? { size, color, shape: shape || 'cube' } : null;
  return t(/^ground|grass|floor|tile/, [4, 0.1, 4], '#7cc46a') || t(/^road|street_?(straight|cross|corner)|crossing/, [8, 0.08, 8], '#5a5f6b') || t(/tree|pine|palm/, [1.8, 3.4, 1.8], '#4f9d4a') || t(/bush|plant|hedge/, [1, 0.7, 1], '#69b35c', 'sphere') || t(/house|shop|build|tower|cafe|store/, [4, 5, 4], '#e0a96d') || t(/car|taxi|truck|bus|van|vehicle/, [1.7, 1.3, 3.6], '#e2574c') || t(/lamp|light|pole|sign/, [0.25, 3.4, 0.25], '#8a8f9c') || { size: [0.8, 0.8, 0.8], color: '#b48ade', shape: 'cube' };
}
/** The animation and part names inside a .glb / .gltf */
function glbInfo(b) {
  try {
    let j; if (b[0] === 0x67 && b[1] === 0x6c) { const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), len = dv.getUint32(12, true); j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + len))); } else j = JSON.parse(new TextDecoder().decode(b));
    return { clips: (j.animations || []).map((a, i) => a.name || 'Animation' + i), nodes: (j.nodes || []).map(x => x.name).filter(Boolean).slice(0, 400) };
  } catch (e) { return { clips: [], nodes: [] }; }
}
/** Values: from the .tscn way of writing them to the runner's, and back. */
function fromRaw(v, sc, r) {
  const R = Fizz.GDRun; if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => fromRaw(x, sc, r));
  if (v.nodePath !== undefined) return v.nodePath;
  if (!v.call) { if (v.word) return null; const d = new R.Dict(); for (const k in v) d.set(k, fromRaw(v[k], sc, r)); return d; }
  let m; const a = v.args;
  if ((m = /^Vector([234])(i?)$/.exec(v.call))) return new R.V(+m[1], a.map(x => num(x, 0)), !!m[2]);
  if (v.call === 'Color') return new R.Col(...a.map(x => num(x, 1)));
  if (v.call === 'Transform3D' && a.length >= 12) return new R.Xf(new (T().Matrix4)().set(a[0], a[1], a[2], a[9], a[3], a[4], a[5], a[10], a[6], a[7], a[8], a[11], 0, 0, 0, 1));
  if (v.call === 'SubResource' && sc) { sc.live = sc.live || {}; if (!sc.live[a[0]]) { const q = sc.sub[a[0]]; if (!q) return null; const o = new R.Obj(q.type || 'Resource'); o.raw = q; o.sc = sc; sc.live[a[0]] = o; } return sc.live[a[0]]; }
  if (v.call === 'ExtResource' && sc) { const e = sc.ext[a[0]]; return e ? r.load(e.path) : null; }
  if (/^Array$|^Packed(String|Int|Float|Byte)/.test(v.call)) return (Array.isArray(a[0]) ? a[0] : a).map(x => fromRaw(x, sc, r));
  if (v.call === 'NodePath') return a[0];
  return null;
}
function toRaw(v) {
  const R = Fizz.GDRun; if (v === null || typeof v !== 'object') return v;
  if (v instanceof R.V) return { call: 'Vector' + v.n, args: v.a.slice() };
  if (v instanceof R.Col) return { call: 'Color', args: v.c.slice() };
  if (v instanceof R.Xf) { const e = v.m.elements; return { call: 'Transform3D', args: [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10], e[12], e[13], e[14]] }; }
  if (Array.isArray(v)) return v.map(toRaw);
  if (v instanceof R.Obj) { if (v.extPath) return { type: v.cls, extPath: v.extPath }; const out = Object.assign({}, v.raw || {}, { type: v.cls, _sc: v.sc || { ext: {}, sub: {} } }); for (const k in v.props) out[k] = toRaw(v.props[k]); return out; }
  return null;
}
function niceName(s) { return String(s).replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim() || 'Scene'; }
function b64(bytes) { let s = ''; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); }
function imageSize(b, ext) {
  try {
    if (ext === 'png' && b[0] === 0x89) return [(b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0];
    if ((ext === 'jpg' || ext === 'jpeg') && b[0] === 0xff) { let i = 2; while (i < b.length) { if (b[i] !== 0xff) return null; const m = b[i + 1], len = b[i + 2] << 8 | b[i + 3]; if (m >= 0xc0 && m <= 0xc3) return [b[i + 7] << 8 | b[i + 8], b[i + 5] << 8 | b[i + 6]]; i += 2 + len; } }
    if (ext === 'gif') return [b[6] | b[7] << 8, b[8] | b[9] << 8];
  } catch (e) { /* */ }
  return null;
}

/* ======================================================= GDScript -> Fizz code */
const KEYMAP = { ui_left: ['left', 'a'], ui_right: ['right', 'd'], ui_up: ['up', 'w'], ui_down: ['down', 's'], ui_accept: ['space'], ui_select: ['space'], ui_cancel: ['escape'], jump: ['space'], move_left: ['a', 'left'], move_right: ['d', 'right'], move_forward: ['w', 'up'], move_back: ['s', 'down'], move_backward: ['s', 'down'] };
/** Translates one GDScript file. Lines Fizz can't do stay as comments starting with "# Godot:". */
function translate(code, opts) {
  opts = opts || {};
  const src = String(code).replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
  const out = ['# Translated from Godot: ' + (opts.name || 'script') + '.', '# Lines starting with "# Godot:" are things Fizz can\'t do in the same way yet.', ''];
  if (opts.isPlayer) out.push('# This is the player: Fizz\'s Player Controller already walks, runs and jumps (WASD, arrows, Space).', '');
  const stack = []; // open blocks: { indent }
  const keys = act => { const k = (opts.inputs && opts.inputs[act]) || KEYMAP[act] || [act.replace(/^ui_/, '')]; return k.filter(x => x !== 'mouse'); };
  const keyTest = (fn, act) => { const ks = keys(act); return ks.length ? '(' + ks.map(k => `${fn}("${k}")`).join(' or ') + ')' : 'no'; };
  const outside = (s, fn) => s.split(/("(?:[^"\\]|\\.)*")/).map((part, i) => i % 2 ? part : fn(part)).join('');
  const expr = e => {
    let s = e;
    s = s.replace(/Input\.is_action_just_pressed\(\s*"([^"]+)"\s*\)/g, (_, a) => keyTest('pressed', a));
    s = s.replace(/Input\.is_action_just_released\(\s*"([^"]+)"\s*\)/g, (_, a) => keyTest('released', a));
    s = s.replace(/Input\.is_action_pressed\(\s*"([^"]+)"\s*\)/g, (_, a) => keyTest('keyDown', a));
    s = s.replace(/Input\.is_key_pressed\(\s*KEY_([A-Z0-9_]+)\s*\)/g, (_, k) => `keyDown("${k.toLowerCase()}")`);
    s = s.replace(/Input\.get_axis\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g, (_, a, b) => `((${keyTest('keyDown', b)} and 1 or 0) - (${keyTest('keyDown', a)} and 1 or 0))`);
    s = outside(s, s => {
      s = s.replace(/\bself\./g, 'me.').replace(/\bglobal_position\b/g, 'position').replace(/\bnull\b/g, 'nothing').replace(/\btrue\b/g, 'yes').replace(/\bfalse\b/g, 'no');
      s = s.replace(/\$"?([A-Za-z0-9_ ]+)"?/g, (_, nm) => `find("${nm.trim()}")`).replace(/get_node\(\s*"([^"]+)"\s*\)/g, (_, nm) => `find("${nm.split('/').pop()}")`);
      s = s.replace(/\brandf\(\)/g, 'random(0, 1)').replace(/\brandi_range\(/g, 'random(').replace(/\brandf_range\(/g, 'random(');
      s = s.replace(/\babs\(/g, 'abs(').replace(/\bstr\(/g, 'text(').replace(/\bint\(/g, 'floor(');
      s = s.replace(/&&/g, ' and ').replace(/\|\|/g, ' or ').replace(/!(?!=)/g, 'not ');
      s = s.replace(/\bVector3\(/g, '(').replace(/\bVector2\(/g, '(');
      s = s.replace(/\bposition\.([xyz])\b/g, (m, a) => /\bme\.position/.test(s) ? m : 'me.' + a).replace(/\bme\.me\./g, 'me.');
      return s;
    });
    return s;
  };
  const godotOnly = line => /\b(Input|Engine|OS|Time|ResourceLoader|ProjectSettings|DisplayServer|Performance|JSON|FileAccess|DirAccess)\.|\.basis\b|\bget_vector\b|\bmove_toward\b|\bget_gravity\b|\.normalized\(\)|\blerp\(|\bclamp\(|\bget_tree\(\)|\bget_parent\(\)|\badd_child\(|\binstantiate\(|\btween\b|create_tween/.test(expr(line));
  let inFunc = null;
  const close = ind => { while (stack.length && stack[stack.length - 1].indent >= ind) { const b = stack.pop(); out.push(' '.repeat(b.indent) + (b.kind === 'func' ? 'end' : 'end')); if (b.kind === 'func') { inFunc = null; out.push(''); } } };
  const comment = (ind, line) => out.push(' '.repeat(ind) + '# Godot: ' + line.trim());
  const varsTop = [];
  for (let li = 0; li < src.length; li++) {
    let raw = src[li];
    if (!raw.trim()) continue;
    const ind = raw.length - raw.trimStart().length;
    let line = raw.trim();
    if (line.startsWith('#')) { out.push(' '.repeat(ind) + line); continue; }
    // block ends
    if (!/^(elif|else)\b/.test(line)) close(ind);
    const hashAt = line.indexOf(' #'); if (hashAt > 0 && !/"[^"]*#/.test(line)) line = line.slice(0, hashAt).trim();
    let m;
    if (/^(extends|class_name|@tool|@icon)\b/.test(line)) { out.push('# ' + line); continue; }
    if (/^signal\b/.test(line)) { out.push('# ' + line + '  (send it with: broadcast "' + (line.split(/\s+/)[1] || '').replace(/\(.*$/, '') + '")'); continue; }
    if ((m = /^(?:@export(?:_[a-z_]+)?(?:\([^)]*\))?\s+)?(?:@onready\s+)?(var|const)\s+([A-Za-z_]\w*)\s*(?::\s*[\w\[\]]+)?\s*:?=\s*(.+)$/.exec(line))) {
      const name = m[2], v = m[3];
      const indt = ' '.repeat(ind);
      if (/get_node|\$|preload|load\(|@onready/.test(raw) && !/^\s*var/.test(raw) || /preload\(|load\(/.test(v)) { comment(ind, line); continue; }
      if (godotOnly(v)) { comment(ind, line); continue; }
      if (/\$|get_node/.test(v)) { out.push(indt + name + ' = ' + expr(v)); continue; }
      out.push(indt + (ind === 0 ? '' : '') + name + ' = ' + expr(v)); if (ind === 0) varsTop.push(name); continue;
    }
    if ((m = /^(?:@export\s+)?var\s+([A-Za-z_]\w*)\s*(?::\s*\w+)?$/.exec(line))) { out.push(' '.repeat(ind) + m[1] + ' = 0'); continue; }
    if ((m = /^func\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:->\s*\w+)?\s*:\s*(.*)$/.exec(line))) {
      const fname = m[1], params = m[2].split(',').map(x => x.trim().split(/[:=]/)[0].trim()).filter(Boolean);
      let head;
      if (fname === '_ready') head = 'when start';
      else if (fname === '_process' || fname === '_physics_process') head = 'every frame';
      else if (/body_entered|area_entered/.test(fname)) head = 'when touch';
      else if (/body_exited|area_exited/.test(fname)) head = 'when leave';
      else if (fname === '_input' || fname === '_unhandled_input') { comment(ind, line + '   (keys: use "when key "space" pressed" in Fizz)'); stack.push({ indent: ind, kind: 'skip' }); inFunc = 'skip'; skipBlock(src, li, ind, out); li = skipTo(src, li, ind); stack.pop(); inFunc = null; continue; }
      else head = 'function ' + fname + '(' + params.join(', ') + ')';
      out.push(' '.repeat(ind) + head);
      if (head === 'when touch' && params[0]) out.push(' '.repeat(ind + 4) + params[0] + ' = other');
      if (head === 'every frame' && params[0] && params[0] !== 'delta') out.push(' '.repeat(ind + 4) + params[0] + ' = delta');
      stack.push({ indent: ind, kind: 'func' }); inFunc = fname;
      if (m[3]) out.push(' '.repeat(ind + 4) + stmt(m[3]));
      continue;
    }
    if ((m = /^(if|elif|while)\s+(.+):\s*(.*)$/.exec(line))) {
      const kw = m[1] === 'elif' ? 'else if' : m[1];
      if (m[1] === 'elif') { out.push(' '.repeat(ind) + 'else if ' + expr(m[2])); }
      else { out.push(' '.repeat(ind) + kw + ' ' + expr(m[2])); stack.push({ indent: ind, kind: kw }); }
      if (m[3]) { out.push(' '.repeat(ind + 4) + stmt(m[3])); }
      continue;
    }
    if (/^else\s*:/.test(line)) { out.push(' '.repeat(ind) + 'else'); const rest = line.replace(/^else\s*:\s*/, ''); if (rest) out.push(' '.repeat(ind + 4) + stmt(rest)); continue; }
    if ((m = /^for\s+(\w+)\s+in\s+range\(\s*([^,)]+)\s*\)\s*:\s*$/.exec(line))) { out.push(' '.repeat(ind) + 'for ' + m[1] + ' in range(' + expr(m[2]) + ')'); out.push(' '.repeat(ind + 4) + m[1] + ' = ' + m[1] + ' - 1'); stack.push({ indent: ind, kind: 'for' }); continue; }
    if ((m = /^for\s+(\w+)\s+in\s+(.+):\s*$/.exec(line))) { out.push(' '.repeat(ind) + 'for ' + m[1] + ' in ' + expr(m[2])); stack.push({ indent: ind, kind: 'for' }); continue; }
    if (/^(match|enum|class)\b/.test(line)) { comment(ind, line); li = skipTo(src, li, ind, out); continue; }
    out.push(' '.repeat(ind) + stmt(line));
  }
  close(0);
  function stmt(line) {
    let m;
    line = line.trim();
    if (line === 'pass') return '# (nothing)';
    if ((m = /^print\((.*)\)$/.exec(line))) return 'print ' + expr(m[1]).replace(/,\s*/g, ', ');
    if (line === 'queue_free()' || line === 'self.queue_free()') return 'destroy';
    if ((m = /^(\w+)\.queue_free\(\)$/.exec(line))) return 'destroy ' + m[1];
    if (/^(hide|self\.hide)\(\)$/.test(line) || /^visible\s*=\s*false$/.test(line)) return 'hide';
    if (/^(show|self\.show)\(\)$/.test(line) || /^visible\s*=\s*true$/.test(line)) return 'show';
    if (/get_tree\(\)\.reload_current_scene\(\)/.test(line)) return 'restart';
    if ((m = /get_tree\(\)\.change_scene_to_file\(\s*"res:\/\/(?:.*\/)?([^"/]+)\.tscn"\s*\)/.exec(line))) return 'goToScene "' + niceName(m[1]) + '"';
    if (/get_tree\(\)\.quit\(\)/.test(line)) return '# Godot: ' + line + '  (games in a browser can\'t close themselves)';
    if ((m = /^emit_signal\(\s*"([^"]+)"/.exec(line)) || (m = /^([A-Za-z_]\w*)\.emit\(/.exec(line))) return 'broadcast "' + m[1] + '"';
    if ((m = /^rotate_([xyz])\((.+)\)$/.exec(line))) return m[1] === 'y' ? 'turn (' + expr(m[2]) + ') * 57.2958' : 'spin (' + expr(m[2]) + ') * 57.2958, "' + m[1] + '"';
    if ((m = /^rotation(?:_degrees)?\.([xyz])\s*([+-])=\s*(.+)$/.exec(line))) { const deg = /_degrees/.test(line) ? '' : ' * 57.2958'; return m[1] === 'y' ? 'turn ' + (m[2] === '-' ? '-' : '') + '(' + expr(m[3]) + ')' + deg : '# Godot: ' + line; }
    if ((m = /^(?:translate|global_translate)\((.+)\)$/.exec(line))) return 'move ' + expr(m[1]);
    if ((m = /^position\s*\+=\s*(.+)$/.exec(line))) return 'move ' + expr(m[1]);
    if ((m = /^position\.([xyz])\s*([+\-*/])=\s*(.+)$/.exec(line))) { const k = opts.ppu && opts.ppu !== 1 ? ' / ' + opts.ppu : ''; const sign = m[1] === 'y' && opts.ppu !== 1 ? (m[2] === '+' ? '-' : m[2] === '-' ? '+' : m[2]) : m[2]; return 'me.' + m[1] + ' = me.' + m[1] + ' ' + sign + ' (' + expr(m[3]) + ')' + (m[2] === '+' || m[2] === '-' ? k : ''); }
    if ((m = /^position\s*=\s*(.+)$/.exec(line))) return 'me.position = ' + expr(m[1]);
    if (godotOnly(line)) return '# Godot: ' + line;
    if (/\b(velocity|move_and_slide|move_and_collide|is_on_floor|up_direction|floor_)\b/.test(line)) return '# Godot: ' + line + (opts.isPlayer ? '   (the Player Controller does this)' : '');
    if (/\b(await|yield)\b.*\b(create_timer|timeout)\b/.test(line)) { const t = /create_timer\(\s*([\d.]+)/.exec(line); return t ? 'wait ' + t[1] : '# Godot: ' + line; }
    if ((m = /^\$?"?(AnimationPlayer|AnimatedSprite2D|AnimatedSprite3D)"?\.play\(\s*"([^"]+)"/.exec(line))) return 'playAnimation "' + m[2] + '"';
    if ((m = /\.play\(\)$/.exec(line))) return '# Godot: ' + line + '   (use playSound "name")';
    if ((m = /^([A-Za-z_][\w.]*)\s*([+\-*/]?=)\s*(.+)$/.exec(line))) {
      const lhs = m[1].replace(/^self\./, 'me.'), op = m[2], rhs = expr(m[3]);
      if (/\(|\[/.test(lhs)) return '# Godot: ' + line;
      return op === '=' ? lhs + ' = ' + rhs : lhs + ' = ' + lhs + ' ' + op[0] + ' (' + rhs + ')';
    }
    if ((m = /^return\b(.*)$/.exec(line))) return 'return' + (m[1].trim() ? ' ' + expr(m[1].trim()) : '');
    if (/^(break|continue)$/.test(line)) return line;
    if ((m = /^([A-Za-z_]\w*)\(([^()]*)\)$/.exec(line)) && !/^(add_child|set_process|connect|set_physics_process)$/.test(m[1])) return m[1] + '(' + expr(m[2]) + ')';
    return '# Godot: ' + line;
  }
  const fizz = out.join('\n').replace(/\n{3,}/g, '\n\n');
  return opts.raw ? fizz : fixUp(fizz, opts.check);
}
// skip an indented block (keep it as comments)
function skipTo(src, li, ind, out) { let j = li + 1; while (j < src.length && (!src[j].trim() || (src[j].replace(/\t/g, '    ').length - src[j].replace(/\t/g, '    ').trimStart().length) > ind)) { if (out && src[j].trim()) out.push(' '.repeat(ind) + '# Godot: ' + src[j].trim()); j++; } return j - 1; }
function skipBlock(src, li, ind, out) { /* skipTo with out adds the comments */ skipTo(src, li, ind, out); }
/** Checks the Fizz code with Fizz's own reader; any line it can't read becomes a comment. */
const OUR_CMDS = ['print', 'destroy', 'hide', 'show', 'restart', 'goToScene', 'broadcast', 'turn', 'spin', 'move', 'wait', 'playAnimation', 'playSound', 'keyDown', 'pressed', 'released', 'random', 'abs', 'text', 'floor', 'find'];
function fixUp(code, chk) {
  const L = Fizz.Lang; if (!L || !L.parse) return code;
  let lines = code.split('\n');
  for (let tries = 0; tries < 120; tries++) {
    let e = null;
    try { L.parse(lines.join('\n')); } catch (er) { e = er; }
    if (!e && L.check && chk) {
      // also take out lines that use things Fizz doesn't know (they would stop the script while playing)
      let res = null; try { res = L.check(lines.join('\n'), Object.assign({}, chk, { commands: (chk.commands || []).concat(OUR_CMDS) })); } catch (er) { res = null; }
      const w = res && (res.warnings || []).find(x => /I don't know a command|never given a value/.test(x.message));
      if (w) e = w;
    }
    if (!e) return lines.join('\n');
    {
      const ln = (e.line || 0) - 1;
      if (ln < 0 || ln >= lines.length || /^\s*#/.test(lines[ln])) {
        // can't find the line: comment out the whole thing below the header so it still loads
        return lines.map(l => /^\s*#/.test(l) || !l.trim() ? l : '# ' + l).join('\n') + '\n# (Fizz couldn\'t read this one, so it\'s all notes for now.)\n';
      }
      const l = lines[ln], ind = l.length - l.trimStart().length;
      if (/^\s*(when|every|function|if|while|for|repeat)\b/.test(l)) {
        // a block start: comment it and its block
        let j = ln + 1, depth = 1; lines[ln] = ' '.repeat(ind) + '# Godot: ' + l.trim();
        while (j < lines.length && depth > 0) { const t = lines[j].trim(); if (/^(when|every|function|if|while|for|repeat)\b/.test(t)) depth++; if (t === 'end') depth--; lines[j] = ' '.repeat(ind) + '# ' + t; j++; }
      } else lines[ln] = ' '.repeat(ind) + '# Godot: ' + l.trim();
    }
  }
  return lines.join('\n');
}
G.translate = translate;

/* ======================================================= the whole thing */
/** files: Map(path -> file helpers). Returns { project, notes, stats }. */
G.importFiles = async function (files, log) {
  const info = await readProject(files, log);
  const im = new Importer(info, log);
  const p = im.project = { fizz: 1, id: Fizz.Util.id('p'), name: info.name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {}, godot: { from: info.name } };
  const scenePaths = [...info.res.keys()].filter(k => /\.tscn$/.test(k));
  // the main scene first, then the rest (scenes only used inside others are skipped, so the list stays short)
  const used = new Set();
  for (const sp of scenePaths) { const sc = await im.sceneFile(sp); for (const n of (sc && sc.nodes) || []) if (n.instance) { const e = sc.ext[n.instance.args && n.instance.args[0]]; if (e && e.path) used.add(im.path(e.path)); } }
  const order = [info.main].concat(scenePaths.filter(s => s !== info.main && !used.has(s))).filter(s => s && info.res.has(s));
  if (!order.length && scenePaths.length) order.push(scenePaths[0]);
  for (const sp of order) {
    try {
      const s = await im.buildScene(sp); if (!s) continue;
      // sounds that played by themselves
      if (im.autoSounds && im.autoSounds.length) { const scr = { id: Fizz.Util.id('sc'), name: s.name + ' sounds', code: '# Sounds that played by themselves in Godot\nwhen start\n' + im.autoSounds.map(a => '    playSound "' + a.sound + '"').join('\n') + '\nend\n', lang: 'fizz' }; p.scripts.push(scr); s.objects.push(Fizz.newObject('Sounds', [{ type: 'Script', script: scr.id, vars: {} }])); im.autoSounds = []; }
      p.scenes.push(s); if (sp === info.main || !p.startScene) p.startScene = p.startScene || s.id;
      if (log) log(`Scene "${s.name}": ${s.objects.length} objects.`);
    } catch (e) { im.note('Couldn\'t read the scene ' + sp + ': ' + (e.message || e)); console.warn(e); }
  }
  if (!p.scenes.length) throw new Error('No scenes (.tscn) found. Save your scenes as text (.tscn), not binary (.scn).');
  const objNames = [...new Set(p.scenes.flatMap(sc => sc.objects.map(o => o.name)))];
  const chk = Object.assign({ objects: objNames, values: ['delta', 'other', 'me'] }, G.checkOpts || {}); chk.objects = (chk.objects || []).concat(objNames);
  for (const scr of p.scripts) if (/^# Translated from Godot/.test(scr.code)) scr.code = fixUp(scr.code, chk);
  const sk = Object.entries(im.stats.skipped).map(([k, v]) => `${v}× ${k}`).join(', ');
  if (sk) im.note('Not brought over yet: ' + sk + '.');
  return { project: p, notes: im.notes, stats: im.stats, missing: [...(im.missing || [])] };
};
/** From a zip file (needs JSZip) */
G.fromZip = async function (zip) {
  const files = new Map();
  for (const f of Object.values(zip.files)) { if (f.dir || /(^|\/)(__MACOSX|\.godot|\.import|\.git)\//.test(f.name)) continue; files.set(f.name, { bytes: () => f.async('uint8array'), text: () => f.async('string') }); }
  return files;
};
/** From files picked as a folder (input webkitdirectory) */
G.fromFileList = function (list) {
  return G.fromPairs([...list].map(f => ({ path: f.webkitRelativePath || f.name, file: f })));
};
/** From dropped files: [{ path, file }]. Loose Godot files without project.godot get a pretend one. */
G.fromPairs = function (pairs) {
  const files = new Map();
  for (const { path, file } of pairs) { if (/(^|\/)(\.godot|\.git)\//.test(path)) continue; files.set(path, { bytes: async () => new Uint8Array(await file.arrayBuffer()), text: () => file.text() }); }
  if (![...files.keys()].some(k => /(^|\/)project\.godot$/.test(k))) {
    const paths = [...files.keys()], tscn = paths.find(k => /\.tscn$/.test(k)) || '';
    // put the pretend project.godot in the folder that holds everything
    const parts = paths.map(k => k.split('/').slice(0, -1)); let common = parts[0] || [];
    for (const pp of parts) { let i = 0; while (i < common.length && pp[i] === common[i]) i++; common = common.slice(0, i); }
    const dir = common.length ? common.join('/') + '/' : '';
    const name = (tscn.split('/').pop() || 'Godot scene').replace(/\.tscn$/, '');
    const main = tscn ? 'res://' + tscn.slice(dir.length) : '';
    const txt = '[application]\nconfig/name="' + name.replace(/"/g, '') + '"\nrun/main_scene="' + main + '"\n';
    files.set(dir + 'project.godot', { bytes: async () => new TextEncoder().encode(txt), text: async () => txt });
  }
  return files;
};
// a folder with only models / pictures in it is not a Godot project, even if it came from one
G.looksGodot = names => names.some(n => /(^|\/)project\.godot$|\.tscn$/i.test(n)) || (names.some(n => /\.gd$/i.test(n)) && !names.some(n => /\.(glb|gltf|fbx|obj|png|jpe?g|webp|mp3|ogg|wav)$/i.test(n)));
/** A .gltf from a dropped folder, with its .bin and pictures put inside. */
G.inlineGltf = async function (path, file, find) {
  const res = { get: q => { const f = find(q); return f ? { bytes: async () => new Uint8Array(await f.arrayBuffer()) } : null; } };
  return Importer.prototype.inlineGltf.call({ info: { res } }, path, new Uint8Array(await file.arrayBuffer()));
};
G.isGodotZip = zip => Object.keys(zip.files).some(n => /(^|\/)project\.godot$/.test(n));
})(typeof window !== 'undefined' ? window : globalThis);
