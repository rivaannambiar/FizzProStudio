/*!
 * Fizz Studio — 🤖 a small GDScript runner, used only by the Godot importer.
 * Lots of Godot projects build their world in code (load a model, place it, add_child…) instead of saving it in the scene.
 * This runs those scripts once while importing (_ready, then a while of _process), so the importer can see what they made.
 * It never touches files, the internet or the page: it can only make pretend Godot nodes.
 * Editor only. Free and open source (MIT).
 */
(function (root) {
'use strict';
const Fizz = root.Fizz = root.Fizz || {};
const R = Fizz.GDRun = {};
const T = () => Fizz.libs.THREE;

/* ======================================================= words */
const KW = new Set(['if', 'elif', 'else', 'for', 'while', 'match', 'break', 'continue', 'pass', 'return', 'class', 'class_name', 'extends', 'is', 'in', 'as', 'signal', 'func', 'static', 'const', 'enum', 'var', 'await', 'and', 'or', 'not', 'true', 'false', 'null', 'self', 'super']);
function tokenize(src) {
  const out = [], lines = String(src).replace(/\r/g, '').split('\n'), ind = [0];
  let depth = 0, cont = false, tri = null;
  for (let ln = 0; ln < lines.length; ln++) {
    const s = lines[ln]; let i = 0;
    if (tri) { const e = s.indexOf(tri.q); if (e < 0) { tri.s += s + '\n'; continue; } out.push({ t: 'str', v: tri.s + s.slice(0, e), ln }); i = e + 3; tri = null; }
    else if (!depth && !cont) {
      let w = 0; while (i < s.length && (s[i] === ' ' || s[i] === '\t')) { w += s[i] === '\t' ? 4 : 1; i++; }
      if (i >= s.length || s[i] === '#') continue;
      if (w > ind[ind.length - 1]) { ind.push(w); out.push({ t: 'in', ln }); }
      while (w < ind[ind.length - 1]) { ind.pop(); out.push({ t: 'out', ln }); }
    }
    cont = false;
    while (i < s.length) {
      const c = s[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '#') break;
      if (c === '\\' && !s.slice(i + 1).trim()) { cont = true; break; }
      const rest = s.slice(i); let m;
      if ((m = /^(?:[&^rR])?("""|''')/.exec(rest))) { const e = rest.indexOf(m[1], m[0].length); if (e < 0) { tri = { q: m[1], s: rest.slice(m[0].length) + '\n' }; break; } out.push({ t: 'str', v: rest.slice(m[0].length, e), ln }); i += e + 3; continue; }
      if ((m = /^[&^rR]?("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/.exec(rest))) { const raw = m[1].slice(1, -1); out.push({ t: 'str', v: raw.replace(/\\(.)/g, (_, x) => x === 'n' ? '\n' : x === 't' ? '\t' : x), ln }); i += m[0].length; continue; }
      if ((m = /^0x[0-9a-fA-F_]+|^0b[01_]+/.exec(rest))) { out.push({ t: 'num', v: Number(m[0].replace(/_/g, '')), int: true, ln }); i += m[0].length; continue; }
      if ((m = /^(?:\d[\d_]*(?:\.(?!\.)[\d_]*)?|\.\d[\d_]*)(?:[eE][-+]?\d+)?/.exec(rest))) { const x = m[0].replace(/_/g, ''); out.push({ t: 'num', v: parseFloat(x), int: /^\d+$/.test(x), ln }); i += m[0].length; continue; }
      if ((m = /^\$(?:"([^"]*)"|([\w%]+(?:\/[\w%.]+)*))/.exec(rest))) { out.push({ t: 'path', v: m[1] !== undefined ? m[1] : m[2], ln }); i += m[0].length; continue; }
      const prev = out[out.length - 1], value = prev && (prev.t === 'id' || prev.t === 'num' || prev.t === 'str' || prev.v === ')' || prev.v === ']' || prev.v === '}') && !(prev.t === 'kw');
      if (!value && (m = /^%([A-Za-z_]\w*)/.exec(rest))) { out.push({ t: 'path', v: '%' + m[1], ln }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_]\w*/.exec(rest))) { out.push({ t: KW.has(m[0]) ? 'kw' : 'id', v: m[0], ln }); i += m[0].length; continue; }
      if ((m = /^@\w+/.exec(rest))) { out.push({ t: 'ann', v: m[0], ln }); i += m[0].length; continue; }
      m = /^(\*\*=|<<=|>>=|\*\*|==|!=|<=|>=|&&|\|\||<<|>>|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|:=|->|\.\.|[-+*/%=<>!&|^~()[\]{},:.;?])/.exec(rest);
      if (!m) { i++; continue; }
      if ('([{'.includes(m[0])) depth++; else if (')]}'.includes(m[0])) depth = Math.max(0, depth - 1);
      out.push({ t: 'op', v: m[0] === '&&' ? 'and' : m[0] === '||' ? 'or' : m[0], ln }); i += m[0].length;
    }
    if (!depth && !cont && !tri) out.push({ t: 'nl', ln });
  }
  while (ind.pop() > 0) out.push({ t: 'out', ln: lines.length });
  out.push({ t: 'eof', ln: lines.length });
  return out;
}

/* ======================================================= sentences */
function parse(src) {
  const tk = tokenize(src); let p = 0;
  const pk = o => tk[Math.min(tk.length - 1, p + (o || 0))];
  const is = (v, o) => { const t = pk(o); return (t.t === 'op' || t.t === 'kw') && t.v === v; };
  const eat = v => is(v) ? (p++, true) : false;
  const bad = w => { const e = new Error('line ' + (pk().ln + 1) + ': ' + w); e.gd = true; throw e; };
  const need = v => { if (!eat(v)) bad('expected ' + v); };
  const name = () => { const t = pk(); if (t.t !== 'id' && t.t !== 'kw') bad('expected a name'); p++; return t.v; };
  const nls = () => { while (pk().t === 'nl' || is(';')) p++; };
  const type = () => { let n = name(); while (eat('.')) n = name(); if (eat('[')) { while (!eat(']')) { if (pk().t === 'eof') bad('type'); p++; } } return n; };
  // ---- values
  const BIN = [['or'], ['and'], ['not'], ['in', '==', '!=', '<', '>', '<=', '>=', 'is'], ['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  function expr() {
    let e = lvl(0);
    while (is('if')) { const s = p; p++; const c = lvl(0); if (!eat('else')) { p = s; break; } e = { k: 'tern', c, a: e, b: expr(), ln: pk().ln }; }
    if (eat('as')) e = { k: 'as', a: e, ty: type() };
    return e;
  }
  function lvl(n) {
    if (n === BIN.length) return unary();
    if (BIN[n][0] === 'not') { if (eat('not') || eat('!')) return { k: 'not', a: lvl(n) }; return lvl(n + 1); }
    let a = lvl(n + 1);
    for (;;) {
      const t = pk();
      if (n === 3 && is('not') && is('in', 1)) { p += 2; a = { k: 'not', a: { k: 'bin', op: 'in', a, b: lvl(n + 1) } }; continue; }
      if (!(t.t === 'op' || t.t === 'kw') || !BIN[n].includes(t.v)) return a;
      p++;
      if (t.v === 'is') { const neg = eat('not'); const x = { k: 'is', a, ty: type() }; a = neg ? { k: 'not', a: x } : x; }
      else a = { k: 'bin', op: t.v, a, b: lvl(n + 1), ln: t.ln };
    }
  }
  function unary() {
    if (eat('-')) return { k: 'neg', a: unary() }; if (eat('+')) return unary(); if (eat('~')) return { k: 'inv', a: unary() }; if (eat('!')) return { k: 'not', a: unary() };
    if (eat('await')) return unary();
    let a = post(); if (eat('**')) a = { k: 'bin', op: '**', a, b: unary() }; return a;
  }
  function args(end) { const r = []; while (!is(end)) { r.push(expr()); if (!eat(',')) break; } need(end); return r; }
  function post() {
    let e = atom();
    for (;;) {
      const ln = pk().ln;
      if (eat('(')) e = { k: 'call', f: e, a: args(')'), ln };
      else if (eat('[')) { const i = expr(); need(']'); e = { k: 'idx', o: e, i, ln }; }
      else if (is('.') && (pk(1).t === 'id' || pk(1).t === 'kw')) { p++; e = { k: 'attr', o: e, n: name(), ln }; }
      else return e;
    }
  }
  function atom() {
    const t = pk(); p++;
    if (t.t === 'num') return { k: 'lit', v: t.v, int: t.int };
    if (t.t === 'str') return { k: 'lit', v: t.v };
    if (t.t === 'path') return { k: 'path', v: t.v };
    if (t.t === 'id') return { k: 'id', n: t.v, ln: t.ln };
    if (t.v === 'true') return { k: 'lit', v: true }; if (t.v === 'false') return { k: 'lit', v: false }; if (t.v === 'null') return { k: 'lit', v: null };
    if (t.v === 'self') return { k: 'self' };
    if (t.v === 'super') return { k: 'super' };
    if (t.v === '(') { const e = expr(); need(')'); return e; }
    if (t.v === '[') return { k: 'arr', a: args(']') };
    if (t.v === '{') { const r = []; while (!is('}')) { let k = expr(); if (eat('=')) k = { k: 'lit', v: k.n }; else need(':'); r.push([k, expr()]); if (!eat(',')) break; } need('}'); return { k: 'dict', a: r }; }
    if (t.v === 'func') { if (pk().t === 'id') p++; const f = params(); if (eat('->')) type(); need(':'); f.body = block(); f.k = 'lambda'; return f; }
    p--; return bad('unexpected ' + (t.v || t.t));
  }
  function params() { need('('); const ps = []; while (!is(')')) { const n = name(); let ty = null, d = null; if (eat(':')) { if (is('=')) { p++; d = expr(); } else ty = type(); } if (eat(':=') || eat('=')) d = expr(); ps.push({ n, ty, d }); if (!eat(',')) break; } need(')'); return { ps }; }
  // ---- lines
  function block() {
    if (pk().t !== 'nl') { const b = []; do { b.push(stmt()); } while (eat(';') && pk().t !== 'nl'); return b.filter(Boolean); }
    nls(); if (pk().t !== 'in') return []; p++;
    const b = []; for (;;) { nls(); if (pk().t === 'out') { p++; break; } if (pk().t === 'eof') break; const s = stmt(); if (s) b.push(s); }
    return b;
  }
  function varDecl(ln) {
    const v = { k: 'var', n: name(), ty: null, v: null, ln };
    if (eat(':=')) v.v = expr(); else { if (is(':') && pk(1).t !== 'nl') { p++; if (!is('=')) v.ty = type(); } if (eat('=') || eat(':=')) v.v = expr(); }
    // setters and getters: skipped
    if (is(':') && pk(1).t === 'nl') { p++; nls(); if (pk().t === 'in') { let d = 0; do { if (pk().t === 'in') d++; if (pk().t === 'out') d--; p++; } while (d > 0 && pk().t !== 'eof'); } }
    return v;
  }
  function stmt() {
    const t = pk(), ln = t.ln;
    if (t.t === 'ann') { p++; if (is('(')) { p++; args(')'); } return null; }
    if (t.t === 'kw') switch (t.v) {
      case 'pass': p++; return null;
      case 'break': case 'continue': p++; return { k: t.v };
      case 'return': p++; return { k: 'ret', v: pk().t === 'nl' || is(';') || pk().t === 'out' || pk().t === 'eof' ? null : expr(), ln };
      case 'var': case 'const': p++; return varDecl(ln);
      case 'if': { p++; const s = { k: 'if', c: [], e: null, ln }; const c = expr(); need(':'); s.c.push([c, block()]); for (;;) { const q = p; nls(); if (eat('elif')) { const d = expr(); need(':'); s.c.push([d, block()]); } else if (eat('else')) { need(':'); s.e = block(); break; } else { p = q; break; } } return s; }
      case 'while': { p++; const c = expr(); need(':'); return { k: 'while', c, b: block(), ln }; }
      case 'for': { p++; const n = name(); if (eat(':')) type(); need('in'); const o = expr(); need(':'); return { k: 'for', n, o, b: block(), ln }; }
      case 'match': { p++; const v = expr(); need(':'); nls(); const cs = []; if (pk().t === 'in') { p++; for (;;) { nls(); if (pk().t === 'out') { p++; break; } if (pk().t === 'eof') break; const pats = []; do { if (eat('var')) { pats.push({ bind: name() }); } else if (pk().t === 'id' && pk().v === '_') { p++; pats.push({ any: true }); } else pats.push({ v: expr() }); } while (eat(',')); let g = null; if (pk().t === 'id' && pk().v === 'when') { p++; g = expr(); } need(':'); cs.push({ pats, g, b: block() }); } } return { k: 'match', v, cs, ln }; }
    }
    const e = expr(), o = pk();
    if (o.t === 'op' && /^(=|[-+*/%&|^]=|\*\*=|<<=|>>=)$/.test(o.v)) { p++; return { k: 'set', t: e, op: o.v.slice(0, -1), v: expr(), ln }; }
    return { k: 'expr', e, ln };
  }
  function klass() {
    const c = { ext: null, name: null, vars: [], consts: [], funcs: {}, enums: [], classes: {}, signals: [], errors: [] };
    let onready = false;
    for (;;) {
      nls(); const t = pk(); if (t.t === 'eof') break; if (t.t === 'out') { p++; break; }
      const start = p;
      try {
        if (t.t === 'ann') { p++; if (is('(')) { p++; args(')'); } if (t.v === '@onready') onready = true; continue; }
        if (eat('extends')) { c.ext = pk().t === 'str' ? tk[p++].v : type(); continue; }
        if (eat('class_name')) { c.name = name(); if (eat('extends')) c.ext = pk().t === 'str' ? tk[p++].v : type(); continue; }
        if (eat('static')) continue;
        if (eat('signal')) { c.signals.push(name()); if (is('(')) params(); continue; }
        if (eat('const')) { c.consts.push(varDecl(t.ln)); continue; }
        if (eat('var')) { const v = varDecl(t.ln); v.onready = onready; onready = false; c.vars.push(v); continue; }
        if (eat('enum')) { const n = pk().t === 'id' ? name() : null; need('{'); const it = []; while (!is('}')) { const k = name(); it.push([k, eat('=') ? expr() : null]); if (!eat(',')) break; } need('}'); c.enums.push({ n, it }); continue; }
        if (eat('class')) { const n = name(); let ex = null; if (eat('extends')) ex = type(); need(':'); nls(); if (pk().t === 'in') p++; const k = klass(); k.ext = k.ext || ex; k.name = n; c.classes[n] = k; continue; }
        if (eat('func')) { const n = name(), f = params(); if (eat('->')) type(); need(':'); f.body = block(); f.name = n; c.funcs[n] = f; continue; }
        if (eat('pass')) continue;
        bad('unexpected ' + (t.v || t.t));
      } catch (e) {
        // skip the thing we couldn't read, keep the rest of the script
        if (!e.gd) throw e; c.errors.push(e.message); onready = false;
        let d = 0; p = Math.max(p, start); for (let q = start; q < p; q++) { if (tk[q].t === 'in') d++; if (tk[q].t === 'out') d--; }
        while (pk().t !== 'eof') { const x = pk(); if (x.t === 'in') d++; if (x.t === 'out') { if (d <= 0) break; d--; } p++; if (d <= 0 && (x.t === 'nl' || x.t === 'out') && pk().t !== 'in') break; }
      }
    }
    return c;
  }
  return klass();
}
R.parse = parse;

/* ======================================================= Godot's kinds of values */
class V { constructor(n, a, int) { this.n = n; this.a = a; this.int = !!int; } get x() { return this.a[0]; } get y() { return this.a[1]; } get z() { return this.a[2]; } get w() { return this.a[3]; } }
class Col { constructor(r, g, b, a) { this.c = [r, g, b, a === undefined ? 1 : a]; } }
class Xf { constructor(m, basis) { this.m = m; this.basis = !!basis; } }
class Dict { constructor() { this.m = new Map(); } key(k) { return typeof k === 'object' && k ? (k instanceof V ? 'v' + k.a.join() : 'o' + oid(k)) : typeof k + k; } get(k) { const e = this.m.get(this.key(k)); return e ? e[1] : undefined; } set(k, v) { this.m.set(this.key(k), [k, v]); } has(k) { return this.m.has(this.key(k)); } }
class Cls { constructor(name, ast, owner) { this.name = name; this.ast = ast; this.owner = owner; } }
class Hole { }                                 // "something Fizz doesn't have": answers every question with nothing
const HOLE = new Hole();
let oidN = 0; const oids = new WeakMap(); const oid = o => { if (!oids.has(o)) oids.set(o, ++oidN); return oids.get(o); };
const NODE_LIKE = /(2D|3D)$|^(Node|Control|Label|RichTextLabel|Button|TextureButton|TextureRect|ColorRect|Panel|PanelContainer|ProgressBar|TextureProgressBar|LineEdit|CheckBox|HSlider|VSlider|OptionButton|NinePatchRect|CanvasLayer|Timer|AudioStreamPlayer|AnimationPlayer|AnimationTree|WorldEnvironment|SubViewport|SubViewportContainer|Window|HTTPRequest|ParallaxBackground|ParallaxLayer|[HV]BoxContainer|GridContainer|MarginContainer|CenterContainer|ScrollContainer|ResourcePreloader|TileMap|TileMapLayer)$/;
const RES_LIKE = /^(World|Gradient|Curve|Shape|Texture|Navigation(Mesh|Polygon)|Physics)|Shape[23]D$|^Curve[23]D$|Texture2D$|PhysicsShapeQuery/;
class Obj {
  constructor(cls) { this.cls = cls; this.props = {}; this.name = ''; this.children = []; this.parent = null; this.isNode = NODE_LIKE.test(cls) && !RES_LIKE.test(cls); this.inst = null; this.groups = new Set(); }
}
R.V = V; R.Col = Col; R.Xf = Xf; R.Obj = Obj; R.Hole = Hole; R.Dict = Dict;
const NAMED = { WHITE: 'ffffff', BLACK: '000000', RED: 'ff0000', GREEN: '00ff00', BLUE: '0000ff', YELLOW: 'ffff00', CYAN: '00ffff', MAGENTA: 'ff00ff', GRAY: 'bebebe', ORANGE: 'ffa500', PURPLE: 'a020f0', PINK: 'ffc0cb', BROWN: 'a52a2a', GOLD: 'ffd700', SILVER: 'c0c0c0', DARK_GRAY: 'a9a9a9', LIGHT_GRAY: 'd3d3d3', DIM_GRAY: '696969', DARK_GREEN: '006400', DARK_BLUE: '00008b', DARK_RED: '8b0000', FOREST_GREEN: '228b22', SKY_BLUE: '87ceeb', LIGHT_BLUE: 'add8e6', NAVY_BLUE: '000080', LIME_GREEN: '32cd32', TOMATO: 'ff6347', CRIMSON: 'dc143c', VIOLET: 'ee82ee', INDIGO: '4b0082', TEAL: '008080', TURQUOISE: '40e0d0', BEIGE: 'f5f5dc', TAN: 'd2b48c', CHOCOLATE: 'd2691e', CORAL: 'ff7f50', SALMON: 'fa8072', OLIVE: '808000', MAROON: 'b03060', SADDLE_BROWN: '8b4513', SANDY_BROWN: 'f4a460', SLATE_GRAY: '708090', STEEL_BLUE: '4682b4', ROYAL_BLUE: '4169e1', DEEP_SKY_BLUE: '00bfff', DODGER_BLUE: '1e90ff', CORNFLOWER_BLUE: '6495ed', AQUAMARINE: '7fffd4', LAWN_GREEN: '7cfc00', SPRING_GREEN: '00ff7f', HOT_PINK: 'ff69b4', DEEP_PINK: 'ff1493', FIREBRICK: 'b22222', KHAKI: 'f0e68c', LAVENDER: 'e6e6fa', IVORY: 'fffff0', WHEAT: 'f5deb3', TRANSPARENT: 'ffffff00' };
function color(s, al) {
  if (s instanceof Col) return new Col(s.c[0], s.c[1], s.c[2], al === undefined ? s.c[3] : al);
  let h = String(s).replace(/^#/, ''); const nm = NAMED[h.toUpperCase().replace(/ /g, '_')]; if (nm) h = nm;
  if (/^[0-9a-f]{3,4}$/i.test(h)) h = h.replace(/./g, '$&$&');
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) h = 'ffffff';
  const b = i => parseInt(h.substr(i, 2), 16) / 255; return new Col(b(0), b(2), b(4), al !== undefined ? al : h.length > 6 ? b(6) : 1);
}
const ENUMS = { OPERATION_UNION: 0, OPERATION_INTERSECTION: 1, OPERATION_SUBTRACTION: 2, BG_CLEAR_COLOR: 0, BG_COLOR: 1, BG_SKY: 2, SHADING_MODE_UNSHADED: 0, SHADING_MODE_PER_PIXEL: 1, SHADING_MODE_PER_VERTEX: 2, BILLBOARD_DISABLED: 0, BILLBOARD_ENABLED: 1, BILLBOARD_FIXED_Y: 2, TRANSPARENCY_ALPHA: 1, LOOP_NONE: 0, LOOP_LINEAR: 1, LOOP_PINGPONG: 2, TRANSFORM_2D: 0, TRANSFORM_3D: 1 };
const n = v => typeof v === 'number' ? v : typeof v === 'boolean' ? +v : typeof v === 'string' ? parseFloat(v) || 0 : 0;
const truthy = v => v instanceof Hole ? false : v instanceof V ? v.a.some(x => x) : v instanceof Dict ? v.m.size > 0 : Array.isArray(v) ? v.length > 0 : !!v;
const eq = (a, b) => a === b || (a instanceof V && b instanceof V && a.a.every((x, i) => Math.abs(x - b.a[i]) < 1e-9)) || (a instanceof Col && b instanceof Col && a.c.join() === b.c.join()) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => eq(x, b[i]))) || (a == null && b instanceof Hole) || (b == null && a instanceof Hole);
const str = v => v == null ? '<null>' : v instanceof V ? '(' + v.a.join(', ') + ')' : v instanceof Col ? '(' + v.c.join(', ') + ')' : Array.isArray(v) ? '[' + v.map(str).join(', ') + ']' : v instanceof Obj ? v.name || '<' + v.cls + '>' : v instanceof Hole ? '' : v instanceof Dict ? '{ ' + [...v.m.values()].map(([k, x]) => str(k) + ': ' + str(x)).join(', ') + ' }' : String(v);
const v3 = v => new (T().Vector3)(v.a[0], v.a[1], v.a[2] || 0);
const fromV3 = v => new V(3, [v.x, v.y, v.z]);
const YXZ = 'YXZ';

/* ======================================================= the runner */
/**
 * host: { texts: Map(res path -> text of .gd/.tscn/.tres), find(path) -> real res path or null, scene(path) -> parsed scene,
 *         model(path) -> { clips: [names], nodes: [names] } or null, twoD, fromRaw(raw, sc) }
 */
class Runner {
  constructor(host) {
    this.h = host; this.asts = new Map(); this.classes = new Map(); this.problems = new Map(); this.missing = new Set(); this.steps = 0; this.max = 6e6; this.seed = 12345; this.time = 0; this.tweens = [];
    for (const [p, t] of host.texts) if (/\.gd$/.test(p)) { const m = /^\s*class_name\s+(\w+)/m.exec(t); if (m) this.classes.set(m[1], p); }
  }
  rnd() { let s = this.seed | 0; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return (s >>> 0) / 4294967296; }
  problem(e, ln, f) { const k = (f ? f + ' ' : '') + 'line ' + (ln + 1) + ': ' + (e.message || e); this.problems.set(k, (this.problems.get(k) || 0) + 1); }
  ast(path) { if (!this.asts.has(path)) { let a = null; const t = this.h.texts.get(path); if (t !== undefined) { try { a = parse(t); a.path = path; for (const m of a.errors) this.problems.set(path.split('/').pop() + ' ' + m, 1); } catch (e) { this.problems.set(path.split('/').pop() + ': ' + e.message, 1); } } this.asts.set(path, a); } return this.asts.get(path); }
  baseOf(a) { if (!a || !a.ext) return null; if (/^(res|uid):/.test(a.ext)) return this.ast(this.h.find(a.ext)); if (this.classes.has(a.ext)) return this.ast(this.classes.get(a.ext)); return a.outer && a.outer.classes[a.ext] || null; }
  nativeOf(a) { let g = 0; while (a && g++ < 12) { const b = this.baseOf(a); if (!b) return a.ext || 'RefCounted'; a = b; } return 'Node'; }
  /** Gives a node its script: makes its variables. */
  attach(o, a, exported, args) {
    const chain = []; for (let x = a, g = 0; x && g < 12; x = this.baseOf(x), g++) chain.unshift(x);
    const inst = o.inst = { ast: a, chain, vars: new Map(), ints: new Set(), self: o, statics: {}, ready: [] };
    for (const c of chain) {
      for (const k in c.classes) c.classes[k].outer = c, c.classes[k].path = c.path;
      const env = this.env(inst, c, null);
      for (const e of c.enums) { let nx = 0; const d = new Dict(); for (const [k, v] of e.it) { if (v) nx = n(this.ev(v, env)); d.set(k, nx); if (!e.n) { inst.vars.set(k, nx); inst.ints.add(k); } nx++; } if (e.n) inst.vars.set(e.n, d); }
      for (const v of c.consts) this.guard(() => this.declare(v, env, inst.vars, inst.ints), v.ln, c);
      for (const v of c.vars) { if (v.onready) { inst.vars.set(v.n, null); inst.ready.push([v, env]); } else { this.guard(() => this.declare(v, env, inst.vars, inst.ints), v.ln, c); if (!inst.vars.has(v.n)) inst.vars.set(v.n, null); } }
    }
    if (exported) for (const k in exported) if (inst.vars.has(k)) inst.vars.set(k, exported[k]);
    this.callIf(o, '_init', args || []);
    return inst;
  }
  guard(f, ln, c) { try { return f(); } catch (e) { if (e.stop || e.sig) throw e; this.problem(e, ln || 0, c && c.path ? c.path.split('/').pop() : ''); } }
  env(inst, cls, up) { return { v: new Map(), ints: new Set(), up, inst, cls }; }
  func(o, name, from) { const i = o && o.inst; if (!i) return null; for (let k = (from === undefined ? i.chain.length : from) - 1; k >= 0; k--) if (i.chain[k].funcs[name]) return { f: i.chain[k].funcs[name], c: i.chain[k], k }; return null; }
  callIf(o, name, args) { const f = this.func(o, name); if (f) return this.run(f, o, args); }
  run(fn, o, args, up) {
    if ((this.depth = (this.depth || 0) + 1) > 180) { this.depth--; throw new Error('too many functions inside each other'); }
    const env = this.env(o ? o.inst : up && up.inst, fn.c, up || null); env.level = fn.k; env.fname = fn.f.name;
    try {
      fn.f.ps.forEach((q, i) => { const val = i < args.length ? args[i] : q.d ? this.ev(q.d, env) : null; env.v.set(q.n, val); if (q.ty === 'int') env.ints.add(q.n); });
      this.block(fn.f.body, env); return null;
    } catch (e) { if (e.sig === 'ret') return e.v; throw e; } finally { this.depth--; }
  }
  tick() { if (++this.steps > this.max) { const e = new Error('that script never finishes'); e.stop = true; throw e; } }
  block(b, env) { for (const s of b) { try { this.tick(); this.stmt(s, env); } catch (e) { if (e.stop || e.sig) throw e; this.problem(e, s.ln || 0, env.cls && env.cls.path ? env.cls.path.split('/').pop() : ''); } } }
  declare(v, env, vars, ints) { let val = v.v ? this.ev(v.v, env) : v.ty === 'int' || v.ty === 'float' ? 0 : v.ty === 'String' ? '' : v.ty === 'bool' ? false : /^(Array|Packed\w+Array)$/.test(v.ty || '') ? [] : v.ty === 'Dictionary' ? new Dict() : /^Vector[234]i?$/.test(v.ty || '') ? new V(+v.ty[6], Array(+v.ty[6]).fill(0), /i$/.test(v.ty)) : v.ty === 'Color' ? new Col(0, 0, 0) : null; const int = v.ty === 'int' || (!v.ty && v.v && this.isInt(v.v, env)); if (v.ty === 'int') val = Math.trunc(n(val)); vars.set(v.n, val); int ? ints.add(v.n) : ints.delete(v.n); }
  stmt(s, env) {
    switch (s.k) {
      case 'expr': this.ev(s.e, env); return;
      case 'var': this.declare(s, env, env.v, env.ints); return;
      case 'set': this.assign(s.t, s.op ? this.bin(s.op, this.ev(s.t, env), this.ev(s.v, env), this.isInt(s.t, env) && this.isInt(s.v, env)) : this.ev(s.v, env), env); return;
      case 'ret': { const e = { sig: 'ret', v: s.v ? this.ev(s.v, env) : null }; throw e; }
      case 'break': throw { sig: 'brk' }; case 'continue': throw { sig: 'cnt' };
      case 'if': for (const [c, b] of s.c) if (truthy(this.ev(c, env))) return this.sub(b, env); if (s.e) this.sub(s.e, env); return;
      case 'while': while (truthy(this.ev(s.c, env))) { this.tick(); if (this.loop(s.b, env)) break; } return;
      case 'for': {
        let o = this.ev(s.o, env); const int = s.o.k === 'call' && s.o.f.n === 'range' || typeof o === 'number' || (s.o.k === 'arr' && s.o.a.every(x => this.isInt(x, env)));
        if (typeof o === 'number') o = Array.from({ length: Math.max(0, Math.min(1e6, Math.ceil(o))) }, (_, i) => i); else if (o instanceof Dict) o = [...o.m.values()].map(e => e[0]); else if (typeof o === 'string') o = [...o]; else if (o instanceof V) o = Array.from({ length: Math.max(0, o.y - o.x) }, (_, i) => i + o.x);
        if (!Array.isArray(o)) return;
        for (const x of o.slice()) { this.tick(); if (this.loop(s.b, env, s.n, x, int)) break; } return;
      }
      case 'match': { const v = this.ev(s.v, env); for (const c of s.cs) { const e2 = this.child(env); const hit = c.pats.some(q => q.any || (q.bind ? (e2.v.set(q.bind, v), true) : eq(this.ev(q.v, env), v))); if (hit && (!c.g || truthy(this.ev(c.g, e2)))) return this.block(c.b, e2); } return; }
    }
  }
  child(env) { const e = this.env(env.inst, env.cls, env); e.level = env.level; e.fname = env.fname; return e; }
  sub(b, env) { this.block(b, this.child(env)); }
  loop(b, env, nm, x, int) { const e = this.child(env); if (nm) { e.v.set(nm, x); if (int) e.ints.add(nm); } try { this.block(b, e); } catch (er) { if (er.sig === 'brk') return true; if (er.sig !== 'cnt') throw er; } return false; }
  /** Is this a whole number (int)? Matters because 5 / 2 is 2 in Godot when both are ints. */
  isInt(e, env) {
    switch (e.k) {
      case 'lit': return !!e.int; case 'neg': case 'inv': return this.isInt(e.a, env); case 'tern': return this.isInt(e.a, env) && this.isInt(e.b, env);
      case 'id': for (let x = env; x; x = x.up) if (x.v.has(e.n)) return x.ints.has(e.n); return !!(env.inst && env.inst.ints.has(e.n));
      case 'bin': return /^[-+*/%]$|^\*\*$/.test(e.op) ? this.isInt(e.a, env) && this.isInt(e.b, env) : /^(<<|>>|&|\||\^)$/.test(e.op);
      case 'call': { const f = e.f.k === 'id' ? e.f.n : e.f.k === 'attr' ? e.f.n : ''; return /^(int|randi|randi_range|absi|mini|maxi|clampi|signi|posmod|floori|ceili|roundi|size|length|get_child_count|len|find|hash)$/.test(f) || (/^(abs|min|max|clamp|sign)$/.test(f) && e.a.length > 0 && e.a.every(x => this.isInt(x, env))); }
      case 'attr': if (/^[xyz]$/.test(e.n)) { try { const o = this.ev(e.o, env); return o instanceof V && o.int; } catch (er) { return false; } } return false;
      case 'as': return e.ty === 'int';
    } return false;
  }
  bin(op, a, b, int) {
    if (op === '==') return eq(a, b); if (op === '!=') return !eq(a, b);
    if (op === 'in') return b instanceof Dict ? b.has(a) : Array.isArray(b) ? b.some(x => eq(x, a)) : typeof b === 'string' ? b.includes(str(a)) : b instanceof Obj ? a in b.props : false;
    if (op === '%' && typeof a === 'string') return fmt(a, Array.isArray(b) ? b : [b]);
    if (typeof a === 'string' && typeof b === 'string') { if (op === '+') return a + b; if (op === '<') return a < b; if (op === '>') return a > b; }
    if (Array.isArray(a) && Array.isArray(b) && op === '+') return a.concat(b);
    if (a instanceof Xf) { if (b instanceof Xf) return new Xf(a.m.clone().multiply(b.m), a.basis && b.basis); if (b instanceof V) return fromV3(v3(b).applyMatrix4(a.m)); return a; }
    const f = (x, y) => { switch (op) { case '+': return x + y; case '-': return x - y; case '*': return x * y; case '/': return y === 0 ? 0 : int ? Math.trunc(x / y) : x / y; case '%': return y === 0 ? 0 : x % y; case '**': return Math.pow(x, y); } return 0; };
    if (a instanceof V || b instanceof V) {
      if (/^[<>]=?$/.test(op)) { const i = a.a.findIndex((x, q) => x !== b.a[q]); return i < 0 ? op.length > 1 : this.bin(op[0], a.a[i], b.a[i]); }
      const v = a instanceof V ? a : b; if (v.int && (typeof (a instanceof V ? b : a) === 'number') === false) int = int || (a.int && b.int);
      return new V(v.n, v.a.map((_, i) => f(a instanceof V ? a.a[i] : n(a), b instanceof V ? b.a[i] : n(b))), a instanceof V && b instanceof V ? a.int && b.int : v.int && Number.isInteger(n(a instanceof V ? b : a)));
    }
    if (a instanceof Col || b instanceof Col) { const c = a instanceof Col ? a : b; return new Col(...c.c.map((_, i) => f(a instanceof Col ? a.c[i] : n(a), b instanceof Col ? b.c[i] : n(b)))); }
    const x = n(a), y = n(b);
    switch (op) { case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; case '&': return x & y; case '|': return x | y; case '^': return x ^ y; case '<<': return x << y; case '>>': return x >> y; }
    return f(x, y);
  }
  ev(e, env) {
    this.tick();
    switch (e.k) {
      case 'lit': return e.v; case 'self': return env.inst && env.inst.self; case 'id': return this.ident(e.n, env);
      case 'arr': return e.a.map(x => this.ev(x, env)); case 'dict': { const d = new Dict(); for (const [k, v] of e.a) d.set(this.ev(k, env), this.ev(v, env)); return d; }
      case 'neg': { const v = this.ev(e.a, env); return v instanceof V ? new V(v.n, v.a.map(x => -x), v.int) : -n(v); } case 'inv': return ~n(this.ev(e.a, env));
      case 'not': return !truthy(this.ev(e.a, env)); case 'tern': return truthy(this.ev(e.c, env)) ? this.ev(e.a, env) : this.ev(e.b, env);
      case 'bin': if (e.op === 'and') return truthy(this.ev(e.a, env)) && truthy(this.ev(e.b, env)); if (e.op === 'or') return truthy(this.ev(e.a, env)) || truthy(this.ev(e.b, env)); return this.bin(e.op, this.ev(e.a, env), this.ev(e.b, env), e.op === '/' && this.isInt(e.a, env) && this.isInt(e.b, env));
      case 'as': { const v = this.ev(e.a, env); if (e.ty === 'int') return Math.trunc(n(v)); if (e.ty === 'float') return n(v); return v instanceof Obj && !this.isA(v, e.ty) ? null : v; }
      case 'is': { const v = this.ev(e.a, env); return typeof v === 'number' ? e.ty === 'float' || (e.ty === 'int' && Number.isInteger(v)) : typeof v === 'string' ? e.ty === 'String' : v instanceof V ? e.ty === 'Vector' + v.n + (v.int ? 'i' : '') : Array.isArray(v) ? e.ty === 'Array' : v instanceof Obj && this.isA(v, e.ty); }
      case 'path': return this.path(env.inst && env.inst.self, e.v);
      case 'idx': { const o = this.ev(e.o, env), i = this.ev(e.i, env); if (Array.isArray(o)) return o[i < 0 ? o.length + i : Math.trunc(n(i))]; if (o instanceof Dict) { const v = o.get(i); return v === undefined ? null : v; } if (typeof o === 'string') return o[i < 0 ? o.length + i : i]; if (o instanceof V) return typeof i === 'number' ? o.a[i] : this.attr(o, i); if (o instanceof Obj) return this.attr(o, str(i)); return HOLE; }
      case 'attr': return this.attr(e.o.k === 'super' ? env.inst.self : this.ev(e.o, env), e.n, e);
      case 'lambda': return { fn: { f: e, c: env.cls, k: env.level }, env };
      case 'call': return this.call(e, env);
      case 'super': return env.inst.self;
    }
    throw new Error('can\'t do ' + e.k);
  }
  isA(o, ty) { if (o.cls === ty || ty === 'Object' || (ty === 'Node' && o.isNode)) return true; if (o.inst) for (const c of o.inst.chain) if (c.name === ty) return true; if (ty === 'Node3D' || ty === 'Node2D') return o.cls.endsWith(ty.slice(4)); if (ty === 'Light3D') return /Light3D$/.test(o.cls); if (/^(PhysicsBody|CollisionObject)3D$/.test(ty)) return /Body3D$|Area3D/.test(o.cls); if (ty === 'VisualInstance3D' || ty === 'GeometryInstance3D') return /Mesh|CSG|Sprite3D|Label3D/.test(o.cls); if (ty === 'Mesh' || ty === 'PrimitiveMesh') return /Mesh$/.test(o.cls); if (ty === 'Control') return /Label|Button|Rect|Panel|Container|Control|Bar$/.test(o.cls); return false; }
  ident(nm, env) {
    for (let x = env; x; x = x.up) if (x.v.has(nm)) return x.v.get(nm);
    const i = env.inst;
    if (i) { if (i.vars.has(nm)) return i.vars.get(nm); const f = this.func(i.self, nm); if (f) return { fn: f, self: i.self }; }
    for (let c = env.cls; c; c = c.outer) { if (c.classes[nm]) return new Cls(nm, c.classes[nm]); if (c !== env.cls) { const k = c.consts.find(v => v.n === nm); if (k) return this.ev(k.v, this.env(null, c, null)); } }
    if (nm === 'PI') return Math.PI; if (nm === 'TAU') return Math.PI * 2; if (nm === 'INF') return Infinity; if (nm === 'NAN') return NaN;
    if (this.classes.has(nm)) return new Cls(nm, this.ast(this.classes.get(nm)));
    if (i && i.self && (nm in i.self.props || /^[a-z]/.test(nm))) { const v = this.attr(i.self, nm); if (v !== undefined && !(v instanceof Hole)) return v; }
    if (/^[A-Z]/.test(nm)) return ENUMS[nm] !== undefined ? ENUMS[nm] : new Cls(nm, null);
    if (typeof FN[nm] === 'function') return { native: nm };
    return HOLE;
  }
  assign(t, v, env) {
    if (t.k === 'id') {
      for (let x = env; x; x = x.up) if (x.v.has(t.n)) { x.v.set(t.n, x.ints.has(t.n) && typeof v === 'number' ? Math.trunc(v) : v); return; }
      const i = env.inst; if (!i) return; if (i.vars.has(t.n)) { i.vars.set(t.n, i.ints.has(t.n) && typeof v === 'number' ? Math.trunc(v) : v); return; }
      this.setAttr(i.self, t.n, v); return;
    }
    if (t.k === 'attr' || t.k === 'idx') {
      const o = this.ev(t.o, env), key = t.k === 'attr' ? t.n : this.ev(t.i, env);
      if (o instanceof V) { const ix = typeof key === 'number' ? key : 'xyzw'.indexOf(key); const a = o.a.slice(); a[ix] = n(v); return this.assign(t.o, new V(o.n, a, o.int), env); }
      if (o instanceof Col) { const c = new Col(...o.c); const ix = 'rgba'.indexOf(key); if (ix >= 0) c.c[ix] = n(v); return this.assign(t.o, c, env); }
      if (o instanceof Xf) { const x = new Xf(o.m.clone(), o.basis); if (key === 'origin') x.m.setPosition(v3(v)); else if (key === 'basis') { const q = o.m.elements; x.m = v.m.clone().setPosition(q[12], q[13], q[14]); } return this.assign(t.o, x, env); }
      if (Array.isArray(o)) { o[key < 0 ? o.length + key : Math.trunc(n(key))] = v; return; }
      if (o instanceof Dict) { o.set(key, v); return; }
      if (o instanceof Obj) return this.setAttr(o, str(key), v);
    }
  }
  /* ---------- nodes */
  local(o) { const TH = T(), m = new TH.Matrix4(); const t = this.trs(o); return m.compose(t.p, new TH.Quaternion().setFromEuler(new TH.Euler(t.r.x, t.r.y, t.r.z, YXZ)), t.s); }
  trs(o) { const TH = T(), g = (k, d) => { const v = this.prop(o, k); return v === undefined || v === null ? d : v; }; const two = /2D$/.test(o.cls); const p = g('position', new V(3, [0, 0, 0])), s = g('scale', new V(3, [1, 1, 1])), r = g('rotation', two ? 0 : new V(3, [0, 0, 0])); return { p: v3(p), r: r instanceof V ? v3(r) : new TH.Vector3(0, 0, n(r)), s: s.n === 2 ? new TH.Vector3(s.x, s.y, 1) : v3(s) }; }
  global(o) { const m = this.local(o); let q = o.parent; if (truthy(o.props.top_level)) q = null; while (q) { if (/[23]D$/.test(q.cls)) m.premultiply(this.local(q)); q = q.parent; } return m; }
  setM(o, m) { const TH = T(), p = new TH.Vector3(), q = new TH.Quaternion(), s = new TH.Vector3(); m.decompose(p, q, s); const e = new TH.Euler().setFromQuaternion(q, YXZ); const two = /2D$/.test(o.cls); o.props.position = two ? new V(2, [p.x, p.y]) : fromV3(p); o.props.rotation = two ? e.z : new V(3, [e.x, e.y, e.z]); o.props.scale = two ? new V(2, [s.x, s.y]) : fromV3(s); }
  setGlobal(o, m) { let par = o.parent; while (par && !/[23]D$/.test(par.cls)) par = par.parent; this.setM(o, par ? this.global(par).invert().multiply(m) : m); }
  /** A property's value: what a script set, or what the .tscn says. */
  prop(o, k) {
    if (k in o.props) return o.props[k];
    if (o.raw && k in o.raw) { const v = this.h.fromRaw(o.raw[k], o.sc, this); return (o.props[k] = v); }
    if (o.raw && o.raw.transform && /^(position|rotation|scale)$/.test(k)) { const t = this.h.fromRaw(o.raw.transform, o.sc, this); if (t instanceof Xf) { this.setM(o, t.m); delete o.raw.transform; return o.props[k]; } }
    return undefined;
  }
  path(o, p) {
    if (!o) return null; let c = o;
    for (const q of String(p).split('/')) { if (!c) return null; if (q === '' || q === '.') { if (p[0] === '/') { while (c.parent) c = c.parent; } continue; } if (q === '..') c = c.parent; else if (q[0] === '%') c = this.findDeep(this.topOf(o), x => x.name === q.slice(1)); else if (q === 'root') continue; else c = c.children.find(x => x.name === q) || null; }
    return c;
  }
  topOf(o) { while (o.parent) o = o.parent; return o; }
  findDeep(o, f) { for (const c of o.children) { if (f(c)) return c; const d = this.findDeep(c, f); if (d) return d; } return null; }
  attr(o, nm, e) {
    if (o instanceof Hole || o == null) { if (o == null && e) throw new Error('"' + (e.o.n || 'something') + '" is null, so it has no ' + nm); return HOLE; }
    if (o instanceof V) { const i = 'xyzw'.indexOf(nm); if (i >= 0 && nm.length === 1) return o.a[i]; return { m: o, n: nm }; }
    if (o instanceof Col) { const i = 'rgba'.indexOf(nm); if (i >= 0 && nm.length === 1) return o.c[i]; if (/^[hsv]$/.test(nm)) { const [r, g, b] = o.c, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (nm === 'v') return mx; if (nm === 's') return mx ? d / mx : 0; return d ? ((mx === r ? (g - b) / d + 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) / 6 : 0; } return { m: o, n: nm }; }
    if (o instanceof Xf) { const q = o.m.elements; if (nm === 'origin') return new V(3, [q[12], q[13], q[14]]); if (nm === 'basis') return new Xf(o.m.clone().setPosition(0, 0, 0), true); const i = 'xyz'.indexOf(nm); if (i >= 0 && nm.length === 1) return new V(3, [q[i * 4], q[i * 4 + 1], q[i * 4 + 2]]); return { m: o, n: nm }; }
    if (o instanceof Dict) { const v = o.get(nm); return v !== undefined ? v : { m: o, n: nm }; }
    if (o instanceof Cls) {
      if (o.ast) { for (const en of o.ast.enums) { let nx = 0; const d = new Dict(); for (const [k, v] of en.it) { if (v) nx = n(this.ev(v, this.env(null, o.ast, null))); if (!en.n && k === nm) return nx; d.set(k, nx); nx++; } if (en.n === nm) return d; } const c = o.ast.consts.find(v => v.n === nm); if (c) return this.ev(c.v, this.env(null, o.ast, null)); if (o.ast.classes[nm]) return new Cls(nm, o.ast.classes[nm]); }
      const vm = /^Vector([234])(i?)$/.exec(o.name);
      if (vm) { const d = +vm[1], D = { ZERO: 0, ONE: 1, INF: Infinity }; if (nm in D) return new V(d, Array(d).fill(D[nm]), !!vm[2]); const U3 = { UP: [0, 1, 0], DOWN: [0, -1, 0], LEFT: [-1, 0, 0], RIGHT: [1, 0, 0], FORWARD: [0, 0, -1], BACK: [0, 0, 1] }, U2 = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }, U = d === 3 ? U3 : U2; if (U[nm]) return new V(d, U[nm].slice(), !!vm[2]); }
      if (o.name === 'Color' && NAMED[nm]) return color(nm);
      if (/^(Transform3D|Basis|Quaternion|Transform2D)$/.test(o.name) && nm === 'IDENTITY') return new Xf(new (T().Matrix4)(), o.name !== 'Transform3D');
      if (/^[A-Z][A-Z0-9_]*$/.test(nm)) return ENUMS[nm] !== undefined ? ENUMS[nm] : 0;
      if (/^[A-Z]/.test(nm)) return new Cls(nm, null);
      return { m: o, n: nm };
    }
    if (o instanceof Obj) {
      if (o.inst) { if (o.inst.vars.has(nm)) return o.inst.vars.get(nm); const f = this.func(o, nm); if (f) return { fn: f, self: o }; for (const c of o.inst.chain) if (c.signals.includes(nm)) return { sig: nm, o }; }
      if (nm === 'name') return o.name;
      if (o.isNode) {
        const D = 180 / Math.PI, ps = () => this.prop(o, 'rotation'), two = /2D$/.test(o.cls);
        if (nm === 'position') return this.prop(o, nm) || new V(two ? 2 : 3, two ? [0, 0] : [0, 0, 0]);
        if (nm === 'scale') return this.prop(o, nm) || new V(two ? 2 : 3, two ? [1, 1] : [1, 1, 1]);
        if (nm === 'rotation') return ps() !== undefined ? ps() : two ? 0 : new V(3, [0, 0, 0]);
        if (nm === 'rotation_degrees') { const r = this.attr(o, 'rotation'); return r instanceof V ? new V(3, r.a.map(x => x * D)) : r * D; }
        if (nm === 'global_position') { const q = this.global(o).elements; return two ? new V(2, [q[12], q[13]]) : new V(3, [q[12], q[13], q[14]]); }
        if (nm === 'transform') return new Xf(this.local(o)); if (nm === 'global_transform') return new Xf(this.global(o));
        if (nm === 'basis') return new Xf(this.local(o).setPosition(0, 0, 0), true); if (nm === 'global_basis') return new Xf(this.global(o).setPosition(0, 0, 0), true);
        if (nm === 'quaternion') return new Xf(this.local(o).extractRotation(this.local(o)), true);
        if (nm === 'global_rotation') { const TH = T(), e2 = new TH.Euler().setFromRotationMatrix(new TH.Matrix4().extractRotation(this.global(o)), YXZ); return new V(3, [e2.x, e2.y, e2.z]); }
        if (nm === 'visible') { const v = this.prop(o, nm); return v === undefined ? true : v; }
        if (nm === 'owner') return this.topOf(o);
      }
      const v = this.prop(o, nm); if (v !== undefined) return v;
      return { m: o, n: nm };
    }
    return { m: o, n: nm };
  }
  setAttr(o, nm, v) {
    if (!(o instanceof Obj)) return;
    if (o.inst && o.inst.vars.has(nm)) { o.inst.vars.set(nm, v); return; }
    if (v instanceof Hole) return;
    if (nm === 'name') { o.name = str(v).replace(/[/:@"%.]/g, '_'); return; }
    if (nm === 'script') { if (v instanceof Obj && v.extPath) this.setScript(o, v.extPath); return; }
    if (o.isNode && (v instanceof V || v instanceof Xf || typeof v === 'number')) {
      const D = Math.PI / 180, TH = T();
      if (/^(position|rotation|scale)$/.test(nm)) this.prop(o, nm);
      if (nm === 'rotation_degrees') { o.props.rotation = v instanceof V ? new V(3, v.a.map(x => x * D)) : v * D; if (o.raw && o.raw.transform) { const r = o.props.rotation; delete o.props.rotation; this.prop(o, 'rotation'); o.props.rotation = r; } return; }
      if (nm === 'global_position') { let par = o.parent; while (par && !/[23]D$/.test(par.cls)) par = par.parent; const q = v3(v); if (par) q.applyMatrix4(this.global(par).invert()); this.prop(o, 'position'); o.props.position = v.n === 2 ? new V(2, [q.x, q.y]) : fromV3(q); return; }
      if (nm === 'transform' && v instanceof Xf) return this.setM(o, v.m); if (nm === 'global_transform' && v instanceof Xf) return this.setGlobal(o, v.m);
      if ((nm === 'basis' || nm === 'quaternion') && v instanceof Xf) { const t = this.trs(o), m = v.m.clone(); if (nm === 'quaternion') m.scale(t.s); return this.setM(o, m.setPosition(t.p)); }
      if (nm === 'global_rotation' || nm === 'global_rotation_degrees') { const k = nm === 'global_rotation' ? 1 : D, m = this.global(o), p = new TH.Vector3(), q = new TH.Quaternion(), s = new TH.Vector3(); m.decompose(p, q, s); q.setFromEuler(new TH.Euler(v.x * k, v.y * k, v.z * k, YXZ)); return this.setGlobal(o, m.compose(p, q, s)); }
    }
    o.props[nm] = v;
  }
  setScript(o, path) { const a = this.ast(path); if (a) { this.attach(o, a); o.scriptPath = path; } }
  /* ---------- loading */
  load(p) {
    p = str(p); const f = this.h.find(p);
    if (!f) { this.missing.add(p); if (/\.(glb|gltf|obj|fbx|tscn|scn|blend)$/i.test(p)) { const o = new Obj('PackedScene'); o.extPath = p; o.gone = true; return o; } return null; }
    if (/\.gd$/.test(f)) { const c = new Cls(f.split('/').pop(), this.ast(f)); c.extPath = f; return c; }
    const o = new Obj(/\.(tscn|scn|glb|gltf|fbx|blend)$/i.test(f) ? 'PackedScene' : /\.obj$/i.test(f) ? 'ArrayMesh' : /\.(png|jpe?g|webp|svg|gif)$/i.test(f) ? 'Texture2D' : /\.(ogg|mp3|wav)$/i.test(f) ? 'AudioStream' : 'Resource');
    o.extPath = f; if (/\.tres$/.test(f)) { const r = this.h.tres(f, this); if (r) return r; } return o;
  }
  instance(ps) {
    const p = ps.extPath || '';
    if (ps.gone || /\.(glb|gltf|fbx|blend)$/i.test(p)) {
      const o = new Obj('Node3D'); o.name = p.split('/').pop().replace(/\.\w+$/, ''); o.model = p; o.gone = ps.gone;
      const md = ps.gone ? null : this.h.model(p);
      if (md) { o.clips = md.clips; for (const nm of md.nodes) { const c = new Obj('MeshInstance3D'); c.name = nm; c.inModel = true; c.parent = o; o.children.push(c); } }
      if (!md || md.clips.length) { const ap = new Obj('AnimationPlayer'); ap.name = 'AnimationPlayer'; ap.inModel = true; ap.clips = md ? md.clips : []; ap.of = o; ap.parent = o; if (md) o.children.push(ap); }
      return o;
    }
    return this.tree(p) || new Obj('Node3D');
  }
  /** Makes the nodes of a .tscn. */
  tree(p, d) {
    const sc = this.h.scene(p); if (!sc || (d || 0) > 8) return null; const by = new Map(); let top = null;
    for (const q of sc.nodes) {
      const path = q.parent === undefined ? '.' : q.parent === '.' ? q.name : q.parent + '/' + q.name; let o = by.get(path);
      const raw = Object.assign({}, q.props);
      if (q.instance) { const e = sc.ext[q.instance.args && q.instance.args[0]], f = e && this.h.find(e.path); if (f && /\.(tscn)$/.test(f)) { o = this.tree(f, (d || 0) + 1); } else if (e) { const x = new Obj('PackedScene'); x.extPath = f || e.path; x.gone = !f; if (!f) this.missing.add(e.path); o = this.instance(x); } if (!o) o = new Obj('Node3D'); o.raw = Object.assign({}, o.raw || {}, raw); if (raw.transform) { delete o.raw.position; for (const k of ['position', 'rotation', 'scale']) delete o.props[k]; } if (!o.sc) o.sc = sc; }
      else if (!o) { let found = null; if (!q.type && q.parent !== undefined) { const par = by.get(q.parent); found = par && this.path(par, q.name); } if (found) { o = found; o.raw = Object.assign({}, o.raw, raw); } else { o = new Obj(q.type || 'Node'); o.isNode = true; o.raw = raw; o.sc = sc; } }
      o.name = q.name; by.set(path, o); (q.groups || []).forEach && (q.groups || []).forEach(g => o.groups.add(g));
      if (q.parent === undefined) top = o; else { const par = by.get(q.parent) || (top && this.path(top, q.parent)) || top; if (par && o.parent !== par) { o.parent = par; par.children.push(o); by.set(path, o); } }
    }
    for (const o of by.values()) if (o.raw && o.raw.script && !o.inst) { const s = this.h.fromRaw(o.raw.script, o.sc, this); const f = s && s.extPath; if (f && this.ast(f)) { const exp = {}; for (const k in o.raw) if (!/^(script|transform)$/.test(k)) exp[k] = this.h.fromRaw(o.raw[k], o.sc, this); this.attach(o, this.ast(f), exp); o.scriptPath = f; } }
    return top;
  }
  enter(o) { // the node (and everything in it) joins the game: _ready runs, children first
    if (o.inTree) return; o.inTree = true; this.callSafe(o, '_enter_tree', []);
    for (const c of o.children.slice()) this.enter(c);
    if (o.inst) for (const [v, env] of o.inst.ready) this.guard(() => this.declare(v, env, o.inst.vars, o.inst.ints), v.ln, env.cls);
    this.callSafe(o, '_ready', []);
  }
  callSafe(o, nm, a) { try { return this.callIf(o, nm, a); } catch (e) { if (e.stop) throw e; if (!e.sig) this.problem(e, 0, nm); } }
  add(par, c) { if (!(c instanceof Obj)) return; if (c.parent) c.parent.children = c.parent.children.filter(x => x !== c); c.parent = par; if (!c.name) c.name = c.cls; const base = c.name; let k = 2; while (par.children.some(x => x.name === c.name)) c.name = base + k++; c.isNode = true; if (!par.children.includes(c)) par.children.push(c); if (!c.fixed) c.made = true; if (par.inTree) this.enter(c); }
  frame(dt) { this.time += dt; const go = o => { if (o.dead) return; if (o.inst && o.proc !== false) { this.callSafe(o, '_physics_process', [dt]); this.callSafe(o, '_process', [dt]); } for (const c of o.children.slice()) if (!c.inModel) go(c); }; go(this.rootObj); }
  /* ---------- calling things */
  invoke(f, a) {
    if (f instanceof Hole || f == null) return HOLE;
    if (f.bound) return this.invoke(f.f, a.concat(f.bound));
    if (f.fn) return this.run(f.fn, f.self || null, a, f.env); if (f.native) return FN[f.native](this, a); if (f.n) return this.method(f.m, f.n, a); return HOLE;
  }
  call(e, env) {
    if (e.f.k === 'super') { const f = this.func(env.inst.self, env.fname, env.level); return f ? this.run(f, env.inst.self, e.a.map(x => this.ev(x, env))) : null; }
    if (e.f.k === 'attr' && e.f.o.k === 'super') { const f = this.func(env.inst.self, e.f.n, env.level); return f ? this.run(f, env.inst.self, e.a.map(x => this.ev(x, env))) : null; }
    const a = e.a.map(x => this.ev(x, env));
    if (e.f.k === 'id') {
      const nm = e.f.n; for (let x = env; x; x = x.up) if (x.v.has(nm)) return this.invoke(x.v.get(nm), a);
      const self = env.inst && env.inst.self, f = self && this.func(self, nm); if (f) return this.run(f, self, a);
      if (Object.prototype.hasOwnProperty.call(FN, nm)) return FN[nm](this, a, e, env);
      if (self && /^[a-z_]/.test(nm)) return this.method(self, nm, a); return HOLE;
    }
    if (e.f.k === 'attr') {
      const o = this.ev(e.f.o, env), nm = e.f.n;
      if (o == null) throw new Error('"' + (e.f.o.n || e.f.o.v || 'something') + '" is null, so ' + nm + '() can\'t run');
      if (o instanceof Obj && o.inst) { const f = this.func(o, nm); if (f) return this.run(f, o, a); if (o.inst.vars.has(nm)) return this.invoke(o.inst.vars.get(nm), a); }
      if (o && o.fn || o && o.native || o && o.sig || o && o.bound) { if (nm === 'call') return this.invoke(o, a); if (nm === 'bind') return { bound: a, f: o }; return HOLE; }
      return this.method(o, nm, a);
    }
    return this.invoke(this.ev(e.f, env), a);
  }
  make(c, a) {
    if (c.ast) { const o = new Obj(this.nativeOf(c.ast)); this.attach(o, c.ast, null, a); o.scriptPath = c.ast.outer ? null : c.ast.path; return o; }
    const o = new Obj(c.name); return o;
  }
  method(o, nm, a) {
    const TH = T();
    if (o instanceof Hole || o == null) return HOLE;
    if (o instanceof Cls) {
      if (nm === 'new') return this.make(o, a);
      if (nm === 'instantiate') return this.make(o, a);
      if (o.ast && o.ast.funcs[nm]) return this.run({ f: o.ast.funcs[nm], c: o.ast, k: 0 }, null, a);
      if (o.name === 'Color') { if (nm === 'from_hsv') { const h = ((n(a[0]) % 1) + 1) % 1 * 6, s = n(a[1]), v = n(a[2]), f = k => { const t = (k + h) % 6; return v - v * s * Math.max(0, Math.min(t, 4 - t, 1)); }; return new Col(f(5), f(3), f(1), a[3]); } return color(a[0]); }
      if (o.name === 'Basis' || o.name === 'Quaternion') { if (nm === 'from_euler') return new Xf(new TH.Matrix4().makeRotationFromEuler(new TH.Euler(a[0].x, a[0].y, a[0].z, YXZ)), true); if (nm === 'looking_at') return new Xf(new TH.Matrix4().lookAt(new TH.Vector3(), v3(a[0]), new TH.Vector3(0, 1, 0)), true); }
      if (o.name === 'OS' && /args$/.test(nm)) return []; if (o.name === 'Input') return /vector/.test(nm) ? new V(2, [0, 0]) : /axis|strength/.test(nm) ? 0 : false;
      if (o.name === 'Time') return Math.round(this.time * (/usec/.test(nm) ? 1e6 : 1000)); if (o.name === 'ResourceLoader') return nm === 'exists' ? !!this.h.find(str(a[0])) : this.load(a[0]);
      if (o.name === 'FileAccess') { if (nm === 'file_exists') return !!this.h.find(str(a[0])); if (nm === 'get_file_as_string') return this.h.texts.get(this.h.find(str(a[0]))) || ''; }
      if (o.name === 'Engine') return false;
      return HOLE;
    }
    if (typeof o === 'string') return strM(this, o, nm, a);
    if (Array.isArray(o)) return arrM(this, o, nm, a);
    if (o instanceof Dict) switch (nm) { case 'has': return o.has(a[0]); case 'get': { const v = o.get(a[0]); return v === undefined ? (a.length > 1 ? a[1] : null) : v; } case 'keys': return [...o.m.values()].map(e => e[0]); case 'values': return [...o.m.values()].map(e => e[1]); case 'size': return o.m.size; case 'is_empty': return !o.m.size; case 'erase': return o.m.delete(o.key(a[0])); case 'clear': o.m.clear(); return; case 'duplicate': { const d = new Dict(); d.m = new Map(o.m); return d; } case 'merge': for (const [k, v] of a[0].m.values()) if (a[1] || !o.has(k)) o.set(k, v); return; default: return HOLE; }
    if (o instanceof V) return vecM(o, nm, a);
    if (o instanceof Col) { const c = o.c; switch (nm) { case 'lightened': return new Col(...c.slice(0, 3).map(x => x + (1 - x) * n(a[0])), c[3]); case 'darkened': return new Col(...c.slice(0, 3).map(x => x * (1 - n(a[0]))), c[3]); case 'lerp': return new Col(...c.map((x, i) => x + (a[0 + 0].c[i] - x) * n(a[1]))); case 'inverted': return new Col(1 - c[0], 1 - c[1], 1 - c[2], c[3]); case 'to_html': return c.slice(0, 3).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); } return o; }
    if (o instanceof Xf) {
      const m = o.m.clone(), q = m.elements, pos = new TH.Vector3(q[12], q[13], q[14]);
      switch (nm) {
        case 'translated': return new Xf(new TH.Matrix4().makeTranslation(a[0].x, a[0].y, a[0].z).multiply(m)); case 'translated_local': return new Xf(m.multiply(new TH.Matrix4().makeTranslation(a[0].x, a[0].y, a[0].z)));
        case 'rotated': return new Xf(new TH.Matrix4().makeRotationAxis(v3(a[0]).normalize(), n(a[1])).multiply(m), o.basis); case 'rotated_local': return new Xf(m.multiply(new TH.Matrix4().makeRotationAxis(v3(a[0]).normalize(), n(a[1]))), o.basis);
        case 'scaled': return new Xf(new TH.Matrix4().makeScale(a[0].x, a[0].y, a[0].z).multiply(m), o.basis); case 'scaled_local': return new Xf(m.scale(v3(a[0])), o.basis);
        case 'inverse': case 'affine_inverse': return new Xf(m.invert(), o.basis); case 'orthonormalized': return new Xf(new TH.Matrix4().extractRotation(m).setPosition(pos), o.basis);
        case 'looking_at': { const r = new TH.Matrix4().lookAt(pos, v3(a[0]), a[1] ? v3(a[1]) : new TH.Vector3(0, 1, 0)); return new Xf(r.setPosition(pos)); }
        case 'get_euler': { const e2 = new TH.Euler().setFromRotationMatrix(new TH.Matrix4().extractRotation(m), YXZ); return new V(3, [e2.x, e2.y, e2.z]); } case 'xform': return fromV3(v3(a[0]).applyMatrix4(m));
        case 'slerp': { const A = new TH.Quaternion().setFromRotationMatrix(m), B = new TH.Quaternion().setFromRotationMatrix(a[0].m); return new Xf(new TH.Matrix4().makeRotationFromQuaternion(A.slerp(B, n(a[1]))), true); }
      } return o;
    }
    if (o instanceof Obj) return this.objM(o, nm, a);
    return HOLE;
  }
  objM(o, nm, a) {
    const TH = T(), up = new TH.Vector3(0, 1, 0); let m;
    switch (nm) {
      case 'add_child': case 'add_sibling': this.add(nm === 'add_child' ? o : o.parent, a[0]); return null;
      case 'call_deferred': return typeof a[0] === 'string' ? (this.func(o, a[0]) ? this.callIf(o, a[0], a.slice(1)) : this.objM(o, a[0], a.slice(1))) : null;
      case 'call': return this.func(o, a[0]) ? this.callIf(o, a[0], a.slice(1)) : this.objM(o, str(a[0]), a.slice(1));
      case 'remove_child': o.children = o.children.filter(x => x !== a[0]); if (a[0]) { a[0].parent = null; a[0].inTree = false; } return null;
      case 'queue_free': case 'free': o.dead = true; if (o.parent) o.parent.children = o.parent.children.filter(x => x !== o); return null;
      case 'reparent': { const g = this.global(o); if (o.parent) o.parent.children = o.parent.children.filter(x => x !== o); o.parent = a[0]; a[0].children.push(o); if (o.fixed) o.moved = true; this.setGlobal(o, g); return null; }
      case 'get_node': case 'get_node_or_null': case 'has_node': { const r = this.path(o, a[0]); return nm === 'has_node' ? !!r : r; }
      case 'get_parent': return o.parent; case 'get_children': return o.children.slice(); case 'get_child_count': return o.children.length; case 'get_child': return o.children[a[0] < 0 ? o.children.length + a[0] : a[0]] || null; case 'get_index': return o.parent ? o.parent.children.indexOf(o) : 0;
      case 'find_child': { const re = new RegExp('^' + str(a[0]).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); return this.findDeep(o, x => re.test(x.name)); }
      case 'find_children': { const re = new RegExp('^' + str(a[0]).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i'), r = []; this.findDeep(o, x => { if (re.test(x.name) && (!a[1] || this.isA(x, a[1]))) r.push(x); return false; }); return r; }
      case 'is_inside_tree': return !!o.inTree; case 'is_class': return this.isA(o, a[0]); case 'get_class': return o.cls; case 'has_method': return !!this.func(o, a[0]); case 'has_animation': return !!clip(o, a[0]);
      case 'set': this.setAttr(o, str(a[0]), a[1]); return null; case 'get': { const v = this.attr(o, str(a[0])); return v && v.m ? null : v; } case 'set_meta': o.props['meta_' + a[0]] = a[1]; return null; case 'get_meta': return o.props['meta_' + a[0]]; case 'has_meta': return ('meta_' + a[0]) in o.props;
      case 'set_script': if (a[0] && a[0].ast) { this.attach(o, a[0].ast); o.scriptPath = a[0].ast.path; } return null;
      case 'add_to_group': o.groups.add(a[0]); return null; case 'is_in_group': return o.groups.has(a[0]);
      case 'set_process': case 'set_physics_process': o.proc = !!a[0]; return null;
      case 'instantiate': case 'instance': return this.instance(o); case 'duplicate': return o.isNode ? this.copy(o) : Object.assign(new Obj(o.cls), o, { props: Object.assign({}, o.props) });
      case 'hide': o.props.visible = false; return null; case 'show': o.props.visible = true; return null;
      case 'get_tree': case 'get_viewport': case 'get_window': { const t = new Obj('SceneTree'); t.tree = true; t.of = this.rootObj; t.props.current_scene = this.rootObj; t.props.root = this.rootObj; return t; }
      case 'get_first_node_in_group': return this.findDeep({ children: [this.rootObj] }, x => x.groups.has(a[0])); case 'get_nodes_in_group': { const r = []; this.findDeep({ children: [this.rootObj] }, x => { if (x.groups.has(a[0])) r.push(x); return false; }); return r; }
      case 'get_texture': { const t = new Obj('ViewportTexture'); return t; }
      case 'get_animation_list': return (o.clips || []).map(gdClip); case 'get_animation': { const t = new Obj('Animation'); t.props.loop_mode = 1; return t; }
      case 'play': case 'play_backwards': if (o.of) { const c = clip(o, a[0]) || o.clips[0]; if (c) o.of.clip = c; } else o.playing = true; return null;
      case 'look_at': case 'look_at_from_position': { if (nm !== 'look_at') { this.setAttr(o, 'global_position', a[0]); a = a.slice(1); } m = this.global(o); const p = new TH.Vector3(), q = new TH.Quaternion(), s = new TH.Vector3(); m.decompose(p, q, s); if (a[0].n === 2) { o.props.rotation = Math.atan2(a[0].y - p.y, a[0].x - p.x); return null; } q.setFromRotationMatrix(new TH.Matrix4().lookAt(p, v3(a[0]), a[1] ? v3(a[1]) : up)); this.setGlobal(o, m.compose(p, q, s)); return null; }
      case 'rotate_x': case 'rotate_y': case 'rotate_z': case 'rotate': case 'global_rotate': { if (nm === 'rotate' && typeof a[0] === 'number') { o.props.rotation = n(this.attr(o, 'rotation')) + a[0]; return null; } const ax = nm === 'rotate' || nm === 'global_rotate' ? v3(a[0]).normalize() : new TH.Vector3(+(nm === 'rotate_x'), +(nm === 'rotate_y'), +(nm === 'rotate_z')), an = n(a[a.length - 1]); m = this.local(o); const p = new TH.Vector3().setFromMatrixPosition(m); this.setM(o, new TH.Matrix4().makeRotationAxis(ax, an).multiply(m.setPosition(0, 0, 0)).setPosition(p)); return null; }
      case 'rotate_object_local': this.setM(o, this.local(o).multiply(new TH.Matrix4().makeRotationAxis(v3(a[0]).normalize(), n(a[1])))); return null;
      case 'translate': case 'translate_object_local': if (a[0].n === 2) { this.setAttr(o, 'position', this.bin('+', this.attr(o, 'position'), a[0])); return null; } this.setM(o, this.local(o).multiply(new TH.Matrix4().makeTranslation(a[0].x, a[0].y, a[0].z))); return null;
      case 'global_translate': this.setAttr(o, 'global_position', this.bin('+', this.attr(o, 'global_position'), a[0])); return null;
      case 'to_global': return fromV3(v3(a[0]).applyMatrix4(this.global(o))); case 'to_local': return fromV3(v3(a[0]).applyMatrix4(this.global(o).invert()));
      case 'set_surface_override_material': o.props['surface_material_override/' + a[0]] = a[1]; return null; case 'surface_set_material': o.props.material = a[1]; return null; case 'get_active_material': case 'get_surface_override_material': case 'surface_get_material': return o.props['surface_material_override/' + a[0]] || o.props.material || null;
      case 'set_instance_transform': (o.items = o.items || [])[a[0]] = a[1]; return null; case 'set_instance_color': return null;
      case 'add_theme_color_override': o.props['theme_override_colors/' + a[0]] = a[1]; return null; case 'add_theme_font_size_override': o.props['theme_override_font_sizes/' + a[0]] = a[1]; return null;
      case 'set_anchors_preset': case 'set_anchors_and_offsets_preset': return null;
      case 'randf': return this.rnd(); case 'randi': return Math.floor(this.rnd() * 4294967296); case 'randf_range': case 'randi_range': return FN[nm](this, a); case 'randomize': return null;
      case 'get_noise_2d': case 'get_noise_3d': case 'get_noise_2dv': case 'get_noise_3dv': case 'get_noise_1d': { const f = n(o.props.frequency) || 0.01, q = (a[0] instanceof V ? a[0].a : a.map(n)).map(x => x * f); return noise(q[0], q[1] || 0, q[2] || 0, n(o.props.seed)); }
      case 'set_shader_parameter': return null;
    }
    if (/^set_/.test(nm) && a.length === 1) { this.setAttr(o, nm.slice(4), a[0]); return null; }
    if (/^(get|is)_/.test(nm) && !a.length) { const v = this.attr(o, nm.replace(/^(get|is)_/, '')); return v && v.m ? HOLE : v; }
    return HOLE;
  }
  copy(o) { const c = new Obj(o.cls); Object.assign(c, { name: o.name, props: Object.assign({}, o.props), raw: o.raw && Object.assign({}, o.raw), sc: o.sc, model: o.model, gone: o.gone, clips: o.clips, clip: o.clip, inModel: o.inModel, isNode: o.isNode, items: o.items, groups: new Set(o.groups) }); for (const k of o.children) { const d = this.copy(k); d.parent = c; c.children.push(d); if (d.cls === 'AnimationPlayer') d.of = c; } if (o.scriptPath) this.setScript(c, o.scriptPath); return c; }
}
const gdClip = c => c.replace(/[-_]?(loop|cycle)$/i, '') || c;
const clip = (o, nm) => (o.clips || []).find(c => c === nm || gdClip(c) === nm) || null;
function noise(x, y, z, s) { const h = (i, j, k) => { let q = (i * 374761393 + j * 668265263 + k * 2147483647 + (s | 0) * 1274126177) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967295 * 2 - 1; }; const f = Math.floor, a = f(x), b = f(y), c = f(z), t = v => v * v * (3 - 2 * v), u = t(x - a), v = t(y - b), w = t(z - c), L = (p, q, k) => p + (q - p) * k; return L(L(L(h(a, b, c), h(a + 1, b, c), u), L(h(a, b + 1, c), h(a + 1, b + 1, c), u), v), L(L(h(a, b, c + 1), h(a + 1, b, c + 1), u), L(h(a, b + 1, c + 1), h(a + 1, b + 1, c + 1), u), v), w); }
function fmt(s, a) { let i = 0; return s.replace(/%([-+0]*)(\d*)(?:\.(\d+))?([sdfxc%])/g, (_, fl, w, pr, t) => { if (t === '%') return '%'; const v = a[i++]; let r = t === 'd' ? String(Math.trunc(n(v))) : t === 'f' ? n(v).toFixed(pr === undefined ? 6 : +pr) : t === 'x' ? Math.trunc(n(v)).toString(16) : str(v); if (w) r = fl.includes('-') ? r.padEnd(+w) : r.padStart(+w, fl.includes('0') ? '0' : ' '); return r; }); }
function strM(r, s, m, a) {
  const x = a[0];
  switch (m) { case 'begins_with': return s.startsWith(x); case 'ends_with': return s.endsWith(x); case 'contains': return s.includes(x); case 'substr': return a[1] === undefined || a[1] < 0 ? s.slice(x) : s.substr(x, a[1]); case 'split': return s.split(x === undefined ? '' : x).filter(q => a[1] !== false || q); case 'length': return s.length; case 'to_lower': return s.toLowerCase(); case 'to_upper': return s.toUpperCase(); case 'capitalize': return s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); case 'replace': return s.split(x).join(a[1]); case 'strip_edges': return s.trim(); case 'to_int': return parseInt(s, 10) || 0; case 'to_float': return parseFloat(s) || 0; case 'is_empty': return !s; case 'find': return s.indexOf(x); case 'left': return s.slice(0, x); case 'right': return s.slice(-x); case 'pad_zeros': return s.padStart(x, '0'); case 'get_file': return s.split('/').pop(); case 'get_basename': return s.replace(/\.\w+$/, ''); case 'get_extension': return s.split('.').pop(); case 'join': return x.map(str).join(s); case 'path_join': return s.replace(/\/$/, '') + '/' + x; case 'format': return s.replace(/\{(\w+)\}/g, (q, k) => x instanceof Dict && x.has(k) ? str(x.get(k)) : Array.isArray(x) ? str(x[k]) : q); case 'repeat': return s.repeat(x); case 'is_valid_int': return /^[-+]?\d+$/.test(s); case 'is_valid_float': return /^[-+]?[\d.]+$/.test(s); case 'hash': { let h = 5381; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h; } case 'unicode_at': return s.charCodeAt(x); }
  return HOLE;
}
function arrM(r, o, m, a) {
  const x = a[0], F = (...q) => r.invoke(x, q);
  switch (m) { case 'append': case 'push_back': o.push(x); return null; case 'push_front': o.unshift(x); return null; case 'append_array': o.push(...x); return null; case 'size': return o.length; case 'is_empty': return !o.length; case 'clear': o.length = 0; return null; case 'has': return o.some(q => eq(q, x)); case 'find': return o.findIndex(q => eq(q, x)); case 'erase': { const i = o.findIndex(q => eq(q, x)); if (i >= 0) o.splice(i, 1); return null; } case 'remove_at': o.splice(x, 1); return null; case 'insert': o.splice(x, 0, a[1]); return null; case 'pop_back': return o.length ? o.pop() : null; case 'pop_front': return o.length ? o.shift() : null; case 'pop_at': return o.splice(x, 1)[0]; case 'back': return o.length ? o[o.length - 1] : null; case 'front': return o.length ? o[0] : null; case 'pick_random': return o.length ? o[Math.floor(r.rnd() * o.length)] : null; case 'shuffle': for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r.rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return null; case 'duplicate': return o.slice(); case 'slice': return o.slice(x, a[1]); case 'reverse': o.reverse(); return null; case 'sort': o.sort((p, q) => p < q ? -1 : p > q ? 1 : 0); return null; case 'sort_custom': o.sort((p, q) => truthy(F(p, q)) ? -1 : truthy(F(q, p)) ? 1 : 0); return null; case 'map': return o.map(q => F(q)); case 'filter': return o.filter(q => truthy(F(q))); case 'any': return o.some(q => truthy(F(q))); case 'all': return o.every(q => truthy(F(q))); case 'reduce': return o.reduce((p, q) => F(p, q), a[1]); case 'min': return Math.min(...o); case 'max': return Math.max(...o); case 'resize': while (o.length < x) o.push(null); o.length = x; return null; case 'fill': o.fill(x); return null; case 'count': return o.filter(q => eq(q, x)).length; }
  return HOLE;
}
function vecM(o, m, a) {
  const x = a[0], b = x instanceof V ? x.a : null, L = Math.hypot(...o.a), mk = f => new V(o.n, o.a.map(f), o.int);
  switch (m) {
    case 'length': return L; case 'length_squared': return L * L; case 'normalized': return new V(o.n, o.a.map(q => L ? q / L : 0)); case 'distance_to': return Math.hypot(...o.a.map((q, i) => q - b[i])); case 'distance_squared_to': return Math.hypot(...o.a.map((q, i) => q - b[i])) ** 2; case 'dot': return o.a.reduce((s, q, i) => s + q * b[i], 0);
    case 'cross': return o.n === 2 ? o.x * x.y - o.y * x.x : new V(3, [o.y * x.z - o.z * x.y, o.z * x.x - o.x * x.z, o.x * x.y - o.y * x.x]);
    case 'lerp': return new V(o.n, o.a.map((q, i) => q + (b[i] - q) * a[1])); case 'direction_to': { const d = o.a.map((q, i) => b[i] - q), l = Math.hypot(...d) || 1; return new V(o.n, d.map(q => q / l)); }
    case 'move_toward': { const d = o.a.map((q, i) => b[i] - q), l = Math.hypot(...d); return l <= a[1] ? x : new V(o.n, o.a.map((q, i) => q + d[i] / l * a[1])); }
    case 'rotated': if (o.n === 2) { const c = Math.cos(x), s = Math.sin(x); return new V(2, [o.x * c - o.y * s, o.x * s + o.y * c]); } return fromV3(v3(o).applyAxisAngle(v3(x).normalize(), a[1]));
    case 'abs': return mk(Math.abs); case 'floor': return mk(Math.floor); case 'ceil': return mk(Math.ceil); case 'round': return mk(Math.round); case 'sign': return mk(Math.sign); case 'snapped': return mk((q, i) => Math.round(q / (b ? b[i] : x)) * (b ? b[i] : x)); case 'clamp': return mk((q, i) => Math.min(a[1].a[i], Math.max(b[i], q))); case 'limit_length': return L > (x === undefined ? 1 : x) ? mk(q => q / L * (x === undefined ? 1 : x)) : o; case 'angle': return Math.atan2(o.y, o.x); case 'angle_to': return Math.acos(Math.max(-1, Math.min(1, o.a.reduce((s, q, i) => s + q * b[i], 0) / (L * Math.hypot(...b) || 1)))); case 'angle_to_point': return Math.atan2(x.y - o.y, x.x - o.x); case 'is_equal_approx': return eq(o, x); case 'orthogonal': return new V(2, [o.y, -o.x]); case 'is_zero_approx': return L < 1e-5; case 'is_normalized': return Math.abs(L - 1) < 1e-3; case 'max_axis_index': return o.a.indexOf(Math.max(...o.a));
  } return HOLE;
}
/* ---------- built-in functions */
const M1 = f => (r, a) => a[0] instanceof V ? new V(a[0].n, a[0].a.map(f), a[0].int) : f(n(a[0]));
const FN = {
  range: (r, a) => { const [s, e, k] = a.length < 2 ? [0, n(a[0]), 1] : [n(a[0]), n(a[1]), a.length > 2 ? n(a[2]) : 1], o = []; if (!k) return o; for (let i = s; k > 0 ? i < e : i > e; i += k) { r.tick(); o.push(i); } return o; },
  load: (r, a) => r.load(a[0]), preload: (r, a) => r.load(a[0]),
  print: () => null, prints: () => null, printt: () => null, print_rich: () => null, printerr: () => null, push_warning: () => null, push_error: () => null, print_debug: () => null, assert: () => null, randomize: () => null,
  seed: (r, a) => { r.seed = (n(a[0]) | 0) || 1; return null; }, randf: r => r.rnd(), randi: r => Math.floor(r.rnd() * 4294967296), randf_range: (r, a) => n(a[0]) + r.rnd() * (n(a[1]) - n(a[0])), randi_range: (r, a) => n(a[0]) + Math.floor(r.rnd() * (n(a[1]) - n(a[0]) + 1)), randfn: (r, a) => n(a[0]) + n(a[1]) * Math.sqrt(-2 * Math.log(r.rnd() || 1e-9)) * Math.cos(6.2831853 * r.rnd()),
  sin: M1(Math.sin), cos: M1(Math.cos), tan: M1(Math.tan), asin: M1(Math.asin), acos: M1(Math.acos), atan: M1(Math.atan), sqrt: M1(x => Math.sqrt(Math.max(0, x))), exp: M1(Math.exp), log: M1(Math.log), atan2: (r, a) => Math.atan2(n(a[0]), n(a[1])),
  abs: M1(Math.abs), absf: M1(Math.abs), absi: M1(Math.abs), sign: M1(Math.sign), signf: M1(Math.sign), signi: M1(Math.sign), floor: M1(Math.floor), floorf: M1(Math.floor), floori: M1(Math.floor), ceil: M1(Math.ceil), ceilf: M1(Math.ceil), ceili: M1(Math.ceil), round: M1(Math.round), roundf: M1(Math.round), roundi: M1(Math.round),
  pow: (r, a) => Math.pow(n(a[0]), n(a[1])), fmod: (r, a) => n(a[1]) ? n(a[0]) % n(a[1]) : 0, fposmod: (r, a) => { const b = n(a[1]) || 1; return ((n(a[0]) % b) + b) % b; }, posmod: (r, a) => { const b = n(a[1]) || 1; return ((n(a[0]) % b) + b) % b; }, snapped: (r, a) => { const s = n(a[1]) || 1; return a[0] instanceof V ? vecM(a[0], 'snapped', [a[1]]) : Math.round(n(a[0]) / s) * s; },
  min: (r, a) => Math.min(...a.map(n)), max: (r, a) => Math.max(...a.map(n)), minf: (r, a) => Math.min(...a.map(n)), maxf: (r, a) => Math.max(...a.map(n)), mini: (r, a) => Math.min(...a.map(n)), maxi: (r, a) => Math.max(...a.map(n)),
  clamp: (r, a) => a[0] instanceof V ? vecM(a[0], 'clamp', a.slice(1)) : Math.min(n(a[2]), Math.max(n(a[1]), n(a[0]))), lerp: (r, a) => a[0] instanceof V ? vecM(a[0], 'lerp', a.slice(1)) : a[0] instanceof Col ? r.method(a[0], 'lerp', a.slice(1)) : n(a[0]) + (n(a[1]) - n(a[0])) * n(a[2]), lerp_angle: (r, a) => { const d = ((n(a[1]) - n(a[0])) % 6.283185307 + 9.42477796) % 6.283185307 - Math.PI; return n(a[0]) + d * n(a[2]); }, inverse_lerp: (r, a) => (n(a[2]) - n(a[0])) / ((n(a[1]) - n(a[0])) || 1), remap: (r, a) => n(a[3]) + (n(a[4]) - n(a[3])) * (n(a[0]) - n(a[1])) / ((n(a[2]) - n(a[1])) || 1), move_toward: (r, a) => Math.abs(n(a[1]) - n(a[0])) <= n(a[2]) ? n(a[1]) : n(a[0]) + Math.sign(n(a[1]) - n(a[0])) * n(a[2]), smoothstep: (r, a) => { const t = Math.max(0, Math.min(1, (n(a[2]) - n(a[0])) / ((n(a[1]) - n(a[0])) || 1))); return t * t * (3 - 2 * t); }, wrapf: (r, a) => { const d = n(a[2]) - n(a[1]) || 1; return n(a[1]) + ((n(a[0]) - n(a[1])) % d + d) % d; }, pingpong: (r, a) => { const l = n(a[1]) || 1, t = ((n(a[0]) % (2 * l)) + 2 * l) % (2 * l); return l - Math.abs(t - l); },
  deg_to_rad: (r, a) => n(a[0]) * Math.PI / 180, rad_to_deg: (r, a) => n(a[0]) * 180 / Math.PI, is_equal_approx: (r, a) => Math.abs(n(a[0]) - n(a[1])) < 1e-5, is_zero_approx: (r, a) => Math.abs(n(a[0])) < 1e-5,
  int: (r, a) => Math.trunc(n(a[0])), float: (r, a) => n(a[0]), bool: (r, a) => truthy(a[0]), str: (r, a) => a.map(str).join(''), String: (r, a) => a.length ? str(a[0]) : '', StringName: (r, a) => str(a[0]), NodePath: (r, a) => str(a[0]), len: (r, a) => a[0].length, hash: (r, a) => strM(r, str(a[0]), 'hash', []),
  is_instance_valid: (r, a) => a[0] instanceof Obj && !a[0].dead, weakref: (r, a) => a[0], typeof: () => 0,
  Color: (r, a) => typeof a[0] === 'number' ? new Col(n(a[0]), n(a[1]), n(a[2]), a[3]) : color(a[0] === undefined ? 'black' : a[0], a[1]), Color8: (r, a) => new Col(n(a[0]) / 255, n(a[1]) / 255, n(a[2]) / 255),
  Array: (r, a) => a[0] ? a[0].slice() : [], Dictionary: () => new Dict(), Callable: (r, a) => { const f = r.func(a[0], a[1]); return f ? { fn: f, self: a[0] } : HOLE; },
  Quaternion: (r, a) => a[0] instanceof V && a.length > 1 ? new Xf(new (T().Matrix4)().makeRotationAxis(v3(a[0]).normalize(), n(a[1])), true) : new Xf(new (T().Matrix4)(), true),
  Basis: (r, a) => { const TH = T(); if (a.length === 3) return new Xf(new TH.Matrix4().makeBasis(v3(a[0]), v3(a[1]), v3(a[2])), true); if (a.length === 2) return new Xf(new TH.Matrix4().makeRotationAxis(v3(a[0]).normalize(), n(a[1])), true); return a[0] instanceof Xf ? a[0] : new Xf(new TH.Matrix4(), true); },
  Transform3D: (r, a) => { const TH = T(); if (a.length === 2) return new Xf(a[0].m.clone().setPosition(v3(a[1]))); if (a.length === 4) return new Xf(new TH.Matrix4().makeBasis(v3(a[0]), v3(a[1]), v3(a[2])).setPosition(v3(a[3]))); return a[0] instanceof Xf ? a[0] : new Xf(new TH.Matrix4()); }
};
for (const d of [2, 3, 4]) for (const i of ['', 'i']) FN['Vector' + d + i] = (r, a) => { const s = a[0] instanceof V ? a[0].a : a.map(n); return new V(d, Array.from({ length: d }, (_, k) => { const x = s[k] || 0; return i ? Math.trunc(x) : x; }), !!i); };
for (const t of ['Byte', 'Int32', 'Int64', 'Float32', 'Float64', 'String', 'Vector2', 'Vector3', 'Color']) FN['Packed' + t + 'Array'] = FN.Array;
R.FN = FN;

/* ======================================================= running a scene */
/** Does this project have scripts that add things to the world? */
R.builds = texts => [...texts].some(([p, t]) => /\.gd$/.test(p) && /\badd_child\b/.test(t));
/** Runs a scene: { root, made: how many nodes scripts made, problems, missing, moves: Map(node -> keys) } */
R.play = function (host, path, opts) {
  opts = opts || {};
  const r = new Runner(host), top = r.tree(path); if (!top) return null;
  const mark = o => { o.fixed = true; o.children.forEach(mark); }; mark(top); r.rootObj = top;
  const out = { root: top, made: 0, moves: new Map(), runner: r };
  try { r.enter(top); } catch (e) { r.problem(e, 0, ''); }
  const all = []; const list = o => { for (const c of o.children) if (!c.inModel) { all.push(c); if (c.made) out.made++; list(c); } }; list(top);
  if (out.made) out.moves = record(r, all.filter(o => /3D$/.test(o.cls)).slice(0, 4000), opts);
  // put everything back where it started (moving things are played back by a little script instead)
  out.problems = [...r.problems.keys()]; out.missing = [...r.missing];
  return out;
};
/** Watches _process for a while, and writes down where things go. */
function record(r, objs, opts) {
  const moves = new Map(); if (![...r.asts.values()].some(a => a && (a.funcs._process || a.funcs._physics_process))) return moves;
  const dt = 1 / 20, N = Math.round((opts.seconds || 60) / dt), t0 = Date.now(), TH = T();
  const snap = o => { const g = r.global(o), l = r.trs(o), q = g.elements; return [q[12], q[13], q[14], l.r.x * 180 / Math.PI, l.r.y * 180 / Math.PI, l.r.z * 180 / Math.PI]; };
  const first = objs.map(snap), save = objs.map(o => ({ position: r.attr(o, 'position'), rotation: r.attr(o, 'rotation'), scale: r.attr(o, 'scale') })), live = new Map();
  r.max = r.steps + 3e7; let k = 0;
  const local = objs.map(o => JSON.stringify([r.attr(o, 'position').a, r.attr(o, 'rotation').a]));
  try {
    for (k = 1; k <= N; k++) {
      r.frame(dt);
      if (k <= 40) objs.forEach((o, i) => { if (!live.has(i) && live.size < 200 && JSON.stringify([r.attr(o, 'position').a, r.attr(o, 'rotation').a]) !== local[i]) live.set(i, Array.from({ length: k }, () => first[i].slice())); });
      for (const [i, tr] of live) tr.push(snap(objs[i]));
      if (k === 40 && !live.size) break; if (Date.now() - t0 > 4000) break;
    }
  } catch (e) { if (!e.stop) r.problem(e, 0, '_process'); }
  objs.forEach((o, i) => Object.assign(o.props, save[i]));
  for (const [i, tr] of live) { const m = keysOf(tr, dt); if (m) moves.set(objs[i], m); }
  return moves;
}
/** Samples -> { total, keys: [[time, x, y, z, rx, ry, rz]…] }, looping as neatly as it can. */
function keysOf(tr, dt) {
  const n2 = tr.length; if (n2 < 5) return null;
  for (let i = 1; i < n2; i++) for (let a = 3; a < 6; a++) { while (tr[i][a] - tr[i - 1][a] > 180) tr[i][a] -= 360; while (tr[i][a] - tr[i - 1][a] < -180) tr[i][a] += 360; }
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + (Math.abs(ang(p[3] - q[3])) + Math.abs(ang(p[4] - q[4])) + Math.abs(ang(p[5] - q[5]))) * 0.02;
  const st = []; for (let i = 1; i < n2; i++) st.push(d(tr[i], tr[i - 1])); const typ = st.slice().sort((a, b) => a - b)[Math.floor(st.length * 0.8)] || 0.001;
  const jump = i => st[i - 1] > Math.max(0.5, typ * 6);
  // where does it repeat? (same place AND the same direction)
  let end = n2 - 1, best = Infinity;
  for (let i = 10; i < n2 - 3; i++) { if (jump(i) || jump(i + 1)) continue; const e = d(tr[i], tr[0]) + d(tr[i + 2], tr[2]); if (e < typ * 1.6 + 1e-6 && e < best - 1e-4) { best = e; end = i; } }
  const keys = [[0, ...tr[0]]]; let s = 0;
  for (let i = 2; i <= end + 1; i++) {
    let ok = i <= end && !jump(i);
    if (ok) for (let q = s + 1; q < i && ok; q++) { const f = (q - s) / (i - s); if (d(tr[q], tr[q].map((_, a) => tr[s][a] + (tr[i][a] - tr[s][a]) * f)) > 0.03) ok = false; }
    if (!ok) { keys.push([(i - 1) * dt, ...tr[i - 1]]); s = i - 1; if (i <= end && jump(i)) { keys.push([(i - 1) * dt + 0.001, ...tr[i].map((v, a) => a < 3 && i + 1 <= end && !jump(i + 1) ? v - (tr[i + 1][a] - v) : v)]); keys.push([i * dt, ...tr[i]]); s = i; i++; } }
  }
  if (keys.length > 600) return null;
  return { total: end * dt, keys: keys.map(k => k.map(v => Math.round(v * 1000) / 1000)) };
}
const ang = a => ((a % 360) + 540) % 360 - 180;
R.keysOf = keysOf;
})(typeof window !== 'undefined' ? window : globalThis);
