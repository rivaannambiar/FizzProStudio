/*!
 * Fizz Studio — the Fizz language
 * A tiny, friendly programming language for making games.
 *
 *   tokenize()  turns code text into tokens (words, numbers, symbols)
 *   parse()     turns tokens into a tree that describes the program
 *   VM          runs the tree. Every event runs as a "thread", so `wait 2`
 *               simply pauses that one event without freezing the game.
 *
 * Free and open source (MIT). Works in the browser and in Node (for tests).
 */
(function (root) {
'use strict';
function FizzLangModule(Fizz) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Errors — every error a beginner sees comes through here, so the
   * messages are written in plain words with a hint for fixing them.
   * ------------------------------------------------------------------ */
  class FizzError extends Error {
    constructor(message, line, col, hint) {
      super(message);
      this.name = 'FizzError';
      this.fizz = true;
      this.line = line || 0;
      this.col = col || 0;
      this.hint = hint || '';
    }
  }

  /* ------------------------------------------------------------------ *
   * Values
   * ------------------------------------------------------------------ */
  class Vec {
    constructor(x, y, z) { this.x = +x || 0; this.y = +y || 0; this.z = +z || 0; }
    add(o) { return new Vec(this.x + o.x, this.y + o.y, this.z + o.z); }
    sub(o) { return new Vec(this.x - o.x, this.y - o.y, this.z - o.z); }
    mul(s) { return new Vec(this.x * s, this.y * s, this.z * s); }
    get length() { return Math.hypot(this.x, this.y, this.z); }
    normalized() { const l = this.length; return l > 1e-9 ? this.mul(1 / l) : new Vec(0, 0, 0); }
    equals(o) { return o instanceof Vec && Math.abs(this.x - o.x) < 1e-9 && Math.abs(this.y - o.y) < 1e-9 && Math.abs(this.z - o.z) < 1e-9; }
    toArray() { return [this.x, this.y, this.z]; }
    toString() { return '(' + fmtNum(this.x) + ', ' + fmtNum(this.y) + ', ' + fmtNum(this.z) + ')'; }
  }

  const NOT_FOUND = Symbol('not found');

  function isObj(v) { return !!(v && v.__fizzObj); }
  function isRecord(v) { return !!(v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Vec) && !v.__fizzObj && !(typeof WaitRequest !== 'undefined' && v instanceof WaitRequest)); }

  function fmtNum(n) {
    if (typeof n !== 'number') return String(n);
    if (!isFinite(n)) return n > 0 ? 'infinity' : (n < 0 ? '-infinity' : 'not a number');
    if (Number.isInteger(n)) return String(n);
    return String(parseFloat(n.toFixed(3)));
  }

  function toText(v) {
    if (v === null || v === undefined) return 'nothing';
    if (typeof v === 'string') return v;
    if (typeof v === 'number') return fmtNum(v);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (v instanceof Vec) return v.toString();
    if (Array.isArray(v)) return '[' + v.map(toText).join(', ') + ']';
    if (isObj(v)) return v.name || 'object';
    if (isRecord(v)) { try { return JSON.stringify(v); } catch (e) { return '{…}'; } }
    return String(v);
  }

  function typeName(v) {
    if (v === null || v === undefined) return 'nothing';
    if (typeof v === 'number') return 'a number';
    if (typeof v === 'string') return 'some text';
    if (typeof v === 'boolean') return 'true/false';
    if (v instanceof Vec) return 'a position';
    if (Array.isArray(v)) return 'a list';
    if (isObj(v)) return 'an object';
    if (isRecord(v)) return 'a record';
    return 'something';
  }

  function truthy(v) {
    if (v === null || v === undefined || v === false || v === 0 || v === '') return false;
    if (typeof v === 'number' && isNaN(v)) return false;
    if (isObj(v) && v.destroyed) return false;
    return true;
  }

  function sameText(a, b) { return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }

  function equals(a, b) {
    if (a === b) return true;
    if (a === null || a === undefined) return b === null || b === undefined;
    if (b === null || b === undefined) return false;
    if (a instanceof Vec) return a.equals(b);
    if (isObj(a) && typeof b === 'string') return sameText(a.name, b) || (a.tag && sameText(a.tag, b));
    if (isObj(b) && typeof a === 'string') return equals(b, a);
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equals(x, b[i]));
    return false;
  }

  /* ------------------------------------------------------------------ *
   * Suggestions: "Did you mean `score`?"
   * ------------------------------------------------------------------ */
  function editDistance(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = new Array(n + 1), cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      [prev, cur] = [cur, prev];
    }
    return prev[n];
  }
  function suggest(name, candidates) {
    let best = null, bestD = Infinity;
    const seen = new Set();
    for (const c of candidates) {
      if (!c || seen.has(c) || c === name) continue;
      seen.add(c);
      if (c.toLowerCase() === name.toLowerCase()) return c;
      const d = editDistance(name, c);
      if (d < bestD) { bestD = d; best = c; }
    }
    const limit = name.length <= 3 ? 1 : (name.length <= 6 ? 2 : 3);
    return bestD <= limit ? best : null;
  }

  /* ------------------------------------------------------------------ *
   * Keys — one name for every key, used by holding("w") and friends.
   * ------------------------------------------------------------------ */
  const KEY_ALIASES = {
    ' ': 'space', spacebar: 'space', 'space bar': 'space', return: 'enter', esc: 'escape',
    arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
    'up arrow': 'up', 'down arrow': 'down', 'left arrow': 'left', 'right arrow': 'right',
    control: 'ctrl', option: 'alt', click: 'mouse', leftmouse: 'mouse', 'left mouse': 'mouse', mouse1: 'mouse', lmb: 'mouse',
    rightclick: 'rightmouse', 'right mouse': 'rightmouse', mouse2: 'rightmouse', rmb: 'rightmouse', del: 'delete'
  };
  function normalizeKey(k) {
    let s = String(k == null ? '' : k).trim().toLowerCase();
    if (k === ' ') s = ' ';
    return KEY_ALIASES[s] || s;
  }

  /* ------------------------------------------------------------------ *
   * Lexer
   * ------------------------------------------------------------------ */
  const KEYWORDS = new Set(['when', 'end', 'if', 'else', 'elif', 'elseif', 'while', 'repeat', 'forever', 'for',
    'function', 'return', 'break', 'continue', 'and', 'or', 'not', 'is', 'true', 'false', 'yes', 'no',
    'nothing', 'global', 'every', 'then']);
  const CONT_OPS = new Set([',', '+', '-', '*', '/', '%', '^', '==', '!=', '<', '>', '<=', '>=', '=', '+=', '-=', '*=', '/=', '(', '[', '.']);
  const isDigit = c => c >= '0' && c <= '9';
  const isIdStart = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
  const isId = c => isIdStart(c) || isDigit(c);

  function tokenize(src, startLine, startCol) {
    src = String(src || '').replace(/\r\n?/g, '\n');
    const toks = [];
    let i = 0, line = startLine || 1, col = startCol || 1, depth = 0, sp = true;
    const n = src.length;
    const push = (t, v, l, c, extra) => {
      const tok = { t, v, line: l, col: c, sp };
      if (extra) Object.assign(tok, extra);
      toks.push(tok); sp = false;
      return tok;
    };
    const lastTok = () => toks[toks.length - 1];
    while (i < n) {
      const ch = src[i];
      if (ch === '\n') {
        const last = lastTok();
        const cont = depth > 0 || (last && ((last.t === 'op' && CONT_OPS.has(last.v)) || (last.t === 'kw' && (last.v === 'and' || last.v === 'or' || last.v === 'not'))));
        if (!cont && last && last.t !== 'nl') push('nl', '\n', line, col);
        i++; line++; col = 1; sp = true; continue;
      }
      if (ch === ' ' || ch === '\t' || ch === ' ') { i++; col++; sp = true; continue; }
      if (ch === ';') { const last = lastTok(); if (last && last.t !== 'nl') push('nl', ';', line, col); i++; col++; sp = true; continue; }
      if (ch === '#' || (ch === '/' && src[i + 1] === '/')) { while (i < n && src[i] !== '\n') { i++; col++; } continue; }
      if (ch === '/' && src[i + 1] === '*') {
        const sl = line, sc = col; i += 2; col += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; col = 1; } else col++; i++; }
        if (i >= n) throw new FizzError('This comment starts with /* but never ends.', sl, sc, 'Close it with */');
        i += 2; col += 2; sp = true; continue;
      }
      if (isDigit(ch) || (ch === '.' && isDigit(src[i + 1]))) {
        const sc = col; let j = i;
        while (j < n && isDigit(src[j])) j++;
        if (src[j] === '.' && isDigit(src[j + 1])) { j++; while (j < n && isDigit(src[j])) j++; }
        if (isIdStart(src[j] || '')) {
          let k = j; while (k < n && isId(src[k])) k++;
          if (/^(s|sec|secs)$/i.test(src.slice(j, k))) {
            push('num', parseFloat(src.slice(i, j)), line, sc);
            col += k - i; i = k; continue;
          }
          throw new FizzError(`"${src.slice(i, k)}" mixes a number and letters.`, line, sc, 'Names can\'t start with a number. Try a name like ' + src.slice(j, k) + src.slice(i, j) + ' instead.');
        }
        push('num', parseFloat(src.slice(i, j)), line, sc);
        col += j - i; i = j; continue;
      }
      if (isIdStart(ch)) {
        const sc = col; let j = i;
        while (j < n && isId(src[j])) j++;
        const word = src.slice(i, j), low = word.toLowerCase();
        if (KEYWORDS.has(low)) push('kw', low === 'elseif' ? 'elif' : low, line, sc, { raw: word });
        else push('id', word, line, sc);
        col += j - i; i = j; continue;
      }
      if (ch === '"' || ch === "'" || ch === '“' || ch === '”' || ch === '‘' || ch === '’') {
        const q = (ch === '“' || ch === '”') ? '”' : (ch === '‘' || ch === '’') ? '’' : ch;
        const sl = line, sc = col; i++; col++;
        let lit = '';
        const parts = [];
        let interp = false;
        for (;;) {
          if (i >= n || src[i] === '\n') throw new FizzError('This text is missing its closing quote.', sl, sc, 'Text needs quotes on both sides, like "hello".');
          const c = src[i];
          if (c === q) { i++; col++; break; }
          if (c === '\\') {
            const e = src[i + 1];
            const map = { n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'", '{': '{', '}': '}' };
            lit += (e in map) ? map[e] : (e || '');
            i += 2; col += 2; continue;
          }
          if (c === '{') {
            let j = i + 1, d = 1;
            while (j < n && d > 0) {
              const cj = src[j];
              if (cj === '\n') break;
              if (cj === '"' || cj === "'") { const qq = cj; j++; while (j < n && src[j] !== qq && src[j] !== '\n') { if (src[j] === '\\') j++; j++; } j++; continue; }
              if (cj === '{') d++;
              else if (cj === '}') { d--; if (d === 0) break; }
              j++;
            }
            if (d > 0) throw new FizzError('This { inside your text has no matching }.', line, col, 'To show a curly bracket in text, write \\{');
            if (lit) parts.push(lit);
            lit = '';
            parts.push({ expr: src.slice(i + 1, j), line, col: col + 1 });
            interp = true;
            col += j - i + 1; i = j + 1; continue;
          }
          lit += c; i++; col++;
        }
        if (interp) { if (lit) parts.push(lit); push('str', null, sl, sc, { parts }); }
        else push('str', lit, sl, sc);
        continue;
      }
      // operators
      const two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '&&', '||', '=>', '=<'].includes(two)) {
        if (two === '&&') push('kw', 'and', line, col);
        else if (two === '||') push('kw', 'or', line, col);
        else if (two === '=>') push('op', '>=', line, col);
        else if (two === '=<') push('op', '<=', line, col);
        else push('op', two, line, col);
        i += 2; col += 2; continue;
      }
      if ('+-*/%^=<>()[],.:'.includes(ch)) {
        if (ch === '(' || ch === '[') depth++;
        if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
        push('op', ch, line, col);
        i++; col++; continue;
      }
      if (ch === '!') { push('kw', 'not', line, col); i++; col++; continue; }
      if (ch === '{' || ch === '}') throw new FizzError('Fizz doesn\'t use { } curly brackets for blocks.', line, col, 'Start a block with a line like `when start` or `if score > 5`, and finish it with a line that says `end`.');
      throw new FizzError(`I don't understand the symbol "${ch}".`, line, col, 'Check for a typo, or put it inside quotes if it is part of some text.');
    }
    if (toks.length && lastTok().t !== 'nl') push('nl', '\n', line, col);
    push('eof', null, line, col);
    return toks;
  }

  /* ------------------------------------------------------------------ *
   * Parser
   * ------------------------------------------------------------------ */
  function describeTok(t) {
    if (!t) return 'nothing';
    switch (t.t) {
      case 'nl': return 'the end of the line';
      case 'eof': return 'the end of the script';
      case 'str': return 'some text';
      case 'num': return 'the number ' + fmtNum(t.v);
      case 'id': case 'kw': return '`' + (t.raw || t.v) + '`';
      default: return '"' + t.v + '"';
    }
  }
  const BLOCK_END_WORDS = ['if', 'when', 'function', 'while', 'repeat', 'for', 'every', 'forever', 'loop'];
  const UNIT_WORDS = ['seconds', 'second', 'secs', 'sec', 'times', 'time', 'frames'];

  class Parser {
    constructor(toks) { this.toks = toks; this.i = 0; }
    peek(o) { return this.toks[Math.min(this.i + (o || 0), this.toks.length - 1)]; }
    next() { const t = this.toks[Math.min(this.i, this.toks.length - 1)]; this.i++; return t; }
    isKw(v, t) { t = t || this.peek(); return t.t === 'kw' && t.v === v; }
    isOp(v, t) { t = t || this.peek(); return t.t === 'op' && t.v === v; }
    isWord(w, t) { t = t || this.peek(); return t.t === 'id' && t.v.toLowerCase() === w; }
    isWordIn(list, t) { t = t || this.peek(); return (t.t === 'id' || t.t === 'kw') && list.includes(String(t.v).toLowerCase()); }
    atLineEnd() { const t = this.peek(); return t.t === 'nl' || t.t === 'eof' || (t.t === 'op' && t.v === ':' && (this.peek(1).t === 'nl' || this.peek(1).t === 'eof')); }
    err(msg, t, hint) { t = t || this.peek(); return new FizzError(msg, t.line, t.col, hint); }
    skipNl() { while (this.peek().t === 'nl') this.i++; }
    skipColon() { if (this.isOp(':')) this.next(); }
    expect(v, why, open) {
      const t = this.peek();
      if (t.t === 'op' && t.v === v) return this.next();
      if (open && t.line > open.line) throw new FizzError(`The "${open.v}" on line ${open.line} is never closed.`, open.line, open.col, `Add a "${v}" at the end of that line.`);
      throw this.err(`I expected "${v}" ${why || ''} but found ${describeTok(t)}.`.replace('  ', ' '), t);
    }
    expectNl(after) {
      const t = this.peek();
      if (t.t === 'nl') { this.skipNl(); return; }
      if (t.t === 'eof') return;
      if (t.t === 'op' && t.v === '=') throw this.err('There is an extra "=" here.', t, 'To set a variable write `name = value` on its own line. To compare, use `==` or `is`.');
      throw this.err(`I didn't expect ${describeTok(t)} after ${after}.`, t, 'Each instruction goes on its own line. If you meant to give a command more inputs, separate them with commas.');
    }

    parseProgram() {
      const prog = { events: [], everys: [], functions: Object.create(null), props: [], globals: [] };
      this.skipNl();
      while (this.peek().t !== 'eof') {
        const t = this.peek();
        if (this.isKw('when')) prog.events.push(this.parseWhen());
        else if (this.isKw('every')) {
          const e = this.parseEvery();
          if (e.type === 'Event') prog.events.push(e); else prog.everys.push(e);
        }
        else if (this.isKw('function')) {
          const f = this.parseFunction();
          if (prog.functions[f.name]) throw new FizzError(`There are two functions called \`${f.name}\`.`, f.line, 1, 'Give one of them a different name.');
          prog.functions[f.name] = f;
        }
        else if (this.isKw('global')) prog.globals.push(...this.parseGlobal());
        // use "Helpers": borrow the functions and classes of another script
        else if (t.t === 'id' && t.v === 'use' && this.peek(1).t === 'str') { this.next(); const n = this.next(); (prog.uses = prog.uses || []).push(String(n.v)); this.expectNl('the `use` line'); }
        // saved global coins = 0: remembered between plays
        else if (t.t === 'id' && t.v === 'saved' && this.isKw('global', this.peek(1))) { this.next(); const gs = this.parseGlobal(); for (const g of gs) g.saved = true; prog.globals.push(...gs); }
        // component "Spinner", "Spins things": this script shows up as a part you can add
        else if (t.t === 'id' && t.v === 'component' && this.peek(1).t === 'str') { this.next(); const n = this.next(); let desc = ''; if (this.isOp(',')) { this.next(); const d = this.next(); desc = d.t === 'str' ? String(d.v) : ''; } prog.component = { name: String(n.v), desc }; this.expectNl('the `component` line'); }
        // class Enemy ... end
        else if (t.t === 'id' && t.v === 'class' && this.peek(1).t === 'id' && !this.isOp('=', this.peek(1))) { const c = this.parseClass(); prog.classes = prog.classes || Object.create(null); if (prog.classes[c.name]) throw this.err('There are two classes called `' + c.name + '`.', t); prog.classes[c.name] = c; }
        else if (t.t === 'id' && this.isOp('=', this.peek(1))) {
          this.next(); this.next();
          if (this.atLineEnd()) throw this.err(`\`${t.v} =\` needs a value after the "=".`, t, `Example: ${t.v} = 5`);
          const expr = this.parseExpr();
          this.expectNl('this setting');
          prog.props.push({ type: 'Prop', name: t.v, expr, line: t.line });
        }
        else if (this.isKw('end')) throw this.err('There is an extra `end` here.', t, 'Every `end` closes a block like `when start` or `if`. This one has nothing left to close.');
        else if (this.isKw('else') || this.isKw('elif')) throw this.err('This `else` is outside of any `if`.', t, 'Check that the `if` above it has not already been closed with `end`.');
        else throw this.err('This line is outside of any event, so Fizz doesn\'t know when to run it.', t, 'Put it inside an event block, for example:\nwhen start\n    ' + this.lineText(t) + '\nend');
        this.skipNl();
      }
      return prog;
    }
    lineText(t) {
      const parts = [];
      for (let k = this.i; k < this.toks.length; k++) {
        const x = this.toks[k];
        if (x.t === 'nl' || x.t === 'eof') break;
        parts.push(x.t === 'str' ? (x.parts ? '"…"' : JSON.stringify(x.v)) : (x.raw || String(x.v)));
      }
      return parts.join(' ').replace(/ ([,.)\]])/g, '$1').replace(/([(\[.]) /g, '$1') || '...';
    }

    parseWhen() {
      const wt = this.next();
      const w = this.peek();
      const word = (w.t === 'id' || w.t === 'kw') ? String(w.v).toLowerCase() : '';
      let name = null, arg = null;
      const take = () => this.next();
      if (['start', 'starts', 'begin', 'begins', 'started', 'created', 'spawned', 'spawn'].includes(word)) { take(); name = 'start'; }
      else if (word === 'game' || word === 'i') {
        take();
        if (this.isWordIn(['start', 'starts', 'begins'])) { take(); name = 'start'; }
        else if (this.isWord('receive') || this.isWord('get')) { take(); name = 'message'; }
        else if (this.isWord('am')) { take(); if (this.isWordIn(['clicked', 'tapped'])) { take(); name = 'clicked'; } }
      }
      else if (['update', 'updates', 'frame', 'tick', 'always'].includes(word)) { take(); name = 'update'; }
      else if (word === 'every' && this.isWord('frame', this.peek(1))) { take(); take(); name = 'update'; }
      else if (['clicked', 'click', 'tapped', 'tap'].includes(word)) { take(); name = 'clicked'; }
      else if (['interact', 'interacted', 'used', 'use', 'activated', 'activate'].includes(word)) { take(); name = 'interact'; }
      else if (['touch', 'touched', 'touches', 'touching', 'hit', 'bump', 'bumped', 'collide', 'collides', 'enter', 'entered'].includes(word)) { take(); name = 'touch'; }
      else if (['leave', 'left', 'untouch', 'exit', 'exits', 'separate'].includes(word)) { take(); name = 'leave'; }
      else if (word === 'key' || word === 'pressed' || word === 'released' || word === 'press' || word === 'release') {
        take();
        let kind = (word === 'released' || word === 'release') ? 'released' : 'pressed';
        if (word === 'key') {
          if (this.isWordIn(['pressed', 'press', 'down'])) { take(); kind = 'pressed'; }
          else if (this.isWordIn(['released', 'release', 'up'])) { take(); kind = 'released'; }
        }
        if (this.atLineEnd()) throw this.err('Which key? Put its name in quotes.', this.peek(), 'Example: when key pressed "space"');
        arg = this.parseNameArg();
        if (this.isWordIn(['pressed', 'press', 'down'])) { take(); kind = 'pressed'; }
        else if (this.isWordIn(['released', 'release', 'up'])) { take(); kind = 'released'; }
        name = kind === 'pressed' ? 'keypressed' : 'keyreleased';
      }
      else if (word === 'mouse') {
        take();
        name = 'mousepressed';
        if (this.isWordIn(['pressed', 'clicked', 'down', 'click', 'press'])) take();
        else if (this.isWordIn(['released', 'up', 'release'])) { take(); name = 'mousereleased'; }
      }
      else if (['message', 'broadcast', 'receive', 'received', 'signal'].includes(word)) { take(); name = 'message'; }
      else if (word === 'monkey' && this.peek(1).t === 'str') { take(); name = 'monkey'; } // when monkey "get the best grade": a goal for the Test Monkey
      // `when <condition>`: runs each time the condition turns true, like  when score > 10  or  when Player.distanceTo(find("Red Cube")) < 5
      if (!name && this.peek() === w && word !== 'every' && !this.atLineEnd()) {
        const save = this.i; let cond = null;
        const nx = this.peek(1), looksCond = nx && ((nx.t === 'op' && /^(\(|\.|<|>|<=|>=|==|!=)$/.test(nx.v)) || (nx.t === 'kw' && /^(is|and|or)$/.test(nx.v)));
        try { cond = this.parseCondition('when'); } catch (e) { if (looksCond) throw e; this.i = save; cond = null; }
        if (cond) {
          this.skipColon();
          let body;
          if (this.atLineEnd()) { this.expectNl('the `when` line'); body = this.parseBlock(['end'], '`when`', wt.line); this.parseEnd(); }
          else { body = [this.parseStatement()]; }
          const L0 = wt.line, waitCall = { type: 'ExprStmt', expr: { type: 'Call', callee: { type: 'Ident', name: 'wait', line: L0 }, args: [{ type: 'Num', v: 0.05, line: L0 }], line: L0 }, line: L0 };
          const loop = [{ type: 'RepeatUntil', cond, body: [waitCall], line: L0 }, ...body, { type: 'RepeatUntil', cond: { type: 'Unary', op: 'not', arg: cond, line: L0 }, body: [waitCall], line: L0 }];
          return { type: 'Event', name: 'start', arg: null, body: [{ type: 'Forever', body: loop, line: L0 }], line: L0, whenCond: true };
        }
      }
      if (!name) {
        throw this.err(`I don't know the event \`when ${(w.raw || w.v || '').toString()}\`.`, w,
          'Events you can use: when start, when update, when clicked, when interact, when touch "Name", when leave "Name", when key pressed "space", when mouse pressed, when message "hello". Or use: every 2 seconds');
      }
      if ((name === 'touch' || name === 'leave' || name === 'message' || name === 'monkey') && !this.atLineEnd()) arg = this.parseNameArg();
      if (name === 'message' && !arg) throw this.err('Which message? Put it in quotes.', this.peek(), 'Example: when message "door open"');
      // when message "hit" with damage   (the value sent with: broadcast "hit", 25)
      let withNames = null;
      if (name === 'message' && this.peek().t === 'id' && String(this.peek().v).toLowerCase() === 'with') { this.next(); withNames = []; while (this.peek().t === 'id') { withNames.push(this.next().v); if (this.isOp(',')) this.next(); else break; } if (!withNames.length) throw this.err('`with` needs a name for the value.', this.peek(), 'Example: when message "hit" with damage'); }
      this.skipColon();
      this.expectNl('the `when` line');
      const label = '`when ' + (name === 'keypressed' ? 'key pressed' : name === 'keyreleased' ? 'key released' : name === 'mousepressed' ? 'mouse pressed' : name === 'mousereleased' ? 'mouse released' : name) + '`';
      const body = this.parseBlock(['end'], label, wt.line);
      this.parseEnd();
      return { type: 'Event', name, arg, body, line: wt.line, withNames };
    }

    /** After `when touch` or `when key pressed`, a bare word like Coin or space means the text "Coin". */
    parseNameArg() {
      const t = this.peek(), nx = this.peek(1);
      if ((t.t === 'id' || t.t === 'num') && (nx.t === 'nl' || nx.t === 'eof' || (nx.t === 'op' && nx.v === ':') || (nx.t === 'id' && /^(pressed|released|press|release|down|up)$/i.test(nx.v)))) {
        this.next();
        return { type: 'Str', v: String(t.v), line: t.line };
      }
      return this.parseExpr();
    }

    parseEvery() {
      const t = this.next();
      if (this.isWord('frame')) {
        this.next(); this.skipColon(); this.expectNl('`every frame`');
        const body = this.parseBlock(['end'], '`every frame`', t.line);
        this.parseEnd();
        return { type: 'Event', name: 'update', arg: null, body, line: t.line };
      }
      if (this.atLineEnd()) throw this.err('How often? Put a number of seconds after `every`.', this.peek(), 'Example: every 2 seconds');
      const interval = this.parseExpr();
      if (this.isWordIn(UNIT_WORDS)) this.next();
      this.skipColon();
      this.expectNl('the `every` line');
      const body = this.parseBlock(['end'], '`every`', t.line);
      this.parseEnd();
      return { type: 'Every', interval, body, line: t.line };
    }

    parseClass() {
      const t = this.next(), nt = this.next();
      this.skipColon(); this.expectNl('the `class` line');
      const cls = { type: 'Class', name: nt.v, props: [], methods: Object.create(null), line: t.line };
      this.skipNl();
      while (!this.isKw('end')) {
        const x = this.peek();
        if (x.t === 'eof') throw this.err('The `class ' + nt.v + '` that starts on line ' + t.line + ' is missing its `end`.', x);
        if (this.isKw('function')) { const f = this.parseFunction(); cls.methods[f.name] = f; }
        else if (x.t === 'id' && this.isOp('=', this.peek(1))) { this.next(); this.next(); const expr = this.parseExpr(); this.expectNl('this class value'); cls.props.push({ name: x.v, expr, line: x.line }); }
        else throw this.err('Inside a class you can only set values (like health = 100) and write functions.', x, 'Example:\nclass Enemy\n    health = 100\n    function hurt(n)\n        health = health - n\n    end\nend');
        this.skipNl();
      }
      this.parseEnd();
      return cls;
    }

    parseFunction() {
      const t = this.next();
      const nt = this.next();
      if (nt.t !== 'id') throw this.err('A function needs a name.', nt, 'Example: function celebrate()');
      const params = [];
      if (this.isOp('(')) {
        this.next();
        while (!this.isOp(')')) {
          const p = this.next();
          if (p.t !== 'id') throw this.err('Inputs of a function must be simple names.', p, 'Example: function heal(amount)');
          params.push(p.v);
          if (this.isOp(',')) this.next();
          else if (!this.isOp(')')) throw this.err('Separate the inputs with commas.', this.peek());
        }
        this.next();
      } else {
        while (this.peek().t === 'id') { params.push(this.next().v); if (this.isOp(',')) this.next(); }
      }
      this.skipColon();
      this.expectNl('the `function` line');
      const body = this.parseBlock(['end'], '`function ' + nt.v + '`', t.line);
      this.parseEnd();
      return { type: 'Func', name: nt.v, params, body, line: t.line };
    }

    parseGlobal() {
      this.next();
      const out = [];
      for (;;) {
        const id = this.next();
        if (id.t !== 'id') throw this.err('`global` needs a name after it.', id, 'Example: global score = 0');
        let expr = null;
        if (this.isOp('=')) { this.next(); expr = this.parseExpr(); }
        out.push({ type: 'Global', name: id.v, expr, line: id.line });
        if (this.isOp(',')) { this.next(); continue; }
        break;
      }
      this.expectNl('this `global` line');
      return out;
    }

    parseBlock(enders, label, openLine) {
      const stmts = [];
      this.skipNl();
      for (;;) {
        const t = this.peek();
        if (t.t === 'eof') throw new FizzError(`The ${label} block that starts on line ${openLine} is missing its \`end\`.`, openLine, 1, 'Add a line that says `end` after the code that belongs inside it.');
        if (t.t === 'kw' && enders.includes(t.v)) break;
        if (t.t === 'kw' && (t.v === 'else' || t.v === 'elif')) throw this.err('This `else` doesn\'t belong to an `if`.', t, 'An `else` must come after an `if` and before that `if`\'s `end`.');
        if (t.t === 'kw' && (t.v === 'when' || t.v === 'function'))
          throw this.err(`A \`${t.v}\` block can't go inside another block.`, t, `Did you forget the \`end\` of the ${label} block from line ${openLine}?`);
        if (t.t === 'kw' && t.v === 'every') throw this.err('An `every` block can\'t go inside another block.', t, `Did you forget the \`end\` of the ${label} block from line ${openLine}? Or use \`wait\` inside a \`forever\` loop instead.`);
        stmts.push(this.parseStatement());
        this.skipNl();
      }
      return stmts;
    }

    parseEnd() {
      const t = this.next();
      const nt = this.peek();
      if ((nt.t === 'kw' || nt.t === 'id') && nt.line === t.line && BLOCK_END_WORDS.includes(String(nt.v).toLowerCase())) this.next();
      this.expectNl('`end`');
    }

    parseStatement() {
      const t = this.peek();
      if (t.t === 'kw') {
        switch (t.v) {
          case 'if': return this.parseIf();
          case 'while': return this.parseWhile();
          case 'repeat': return this.parseRepeat();
          case 'forever': {
            this.next(); this.skipColon(); this.expectNl('`forever`');
            const body = this.parseBlock(['end'], '`forever`', t.line);
            this.parseEnd();
            return { type: 'Forever', body, line: t.line };
          }
          case 'for': return this.parseFor();
          case 'return': {
            this.next();
            const e = this.atLineEnd() ? null : this.parseExpr();
            this.expectNl('`return`');
            return { type: 'Return', expr: e, line: t.line };
          }
          case 'break': this.next(); this.expectNl('`break`'); return { type: 'Break', line: t.line };
          case 'continue': this.next(); this.expectNl('`continue`'); return { type: 'Continue', line: t.line };
          case 'global': return { type: 'GlobalDecl', names: this.parseGlobal(), line: t.line };
          case 'then': throw this.err('`then` should go at the end of an `if` line.', t);
          case 'true': case 'false': case 'yes': case 'no': case 'nothing': case 'not': case 'is': case 'and': case 'or':
            throw this.err(`A line can't start with \`${t.v}\`.`, t);
          default: break;
        }
      }
      if (t.t === 'id' && !this.isOp('=', this.peek(1)) && !this.isOp('.', this.peek(1)) && !this.isOp('(', this.peek(1))) {
        const w0 = String(t.v).toLowerCase(), nx = this.peek(1), nxw = nx && (nx.t === 'id' || nx.t === 'kw') ? String(nx.v).toLowerCase() : '';
        // wait until pages >= 7
        if (w0 === 'wait' && nxw === 'until') { this.next(); this.next(); const cond = this.parseCondition('wait until'); this.expectNl('`wait until`'); return { type: 'WaitUntil', cond, line: t.line }; }
        // wait for message "door open"
        if (w0 === 'wait' && nxw === 'for' && this.peek(2) && /^(message|broadcast)$/i.test(String(this.peek(2).v))) { this.next(); this.next(); this.next(); const msg = this.parseExpr(); this.expectNl('`wait for message`'); return { type: 'WaitMsg', msg, line: t.line }; }
        // after 5 seconds [as "boom"] ... end   (runs later, without stopping this script)
        if (w0 === 'after' && !(nx.t === 'nl' || nx.t === 'eof')) {
          this.next(); const delay = this.parseExpr();
          if (this.peek().t === 'id' && /^(seconds?|secs?|s)$/i.test(String(this.peek().v))) this.next();
          let name = null; if (this.peek().t === 'id' && String(this.peek().v).toLowerCase() === 'as') { this.next(); name = this.parseExpr(); }
          this.skipColon(); this.expectNl('the `after` line');
          const body = this.parseBlock(['end'], '`after`', t.line); this.parseEnd();
          return { type: 'After', delay, name, body, line: t.line };
        }
        // cancel "boom"   (stops an `after` that hasn't happened yet)
        if (w0 === 'cancel' && !(nx.t === 'nl' || nx.t === 'eof')) { this.next(); const name = this.parseExpr(); this.expectNl('`cancel`'); return { type: 'Cancel', name, line: t.line }; }
        // expect pages == 0, "should start with no pages"
        if (w0 === 'expect' && !(nx.t === 'nl' || nx.t === 'eof')) { this.next(); const cond = this.parseCondition('expect'); let msg = null; if (this.isOp(',')) { this.next(); msg = this.parseExpr(); } this.expectNl('`expect`'); return { type: 'Expect', cond, msg, line: t.line }; }
      }
      if (t.t !== 'id' && !(t.t === 'op' && t.v === '(')) {
        if (t.t === 'str') throw this.err('This line is just some text, so it doesn\'t do anything.', t, 'To show text, use a command like: say "Hello!"  or  print "Hello!"');
        if (t.t === 'num') throw this.err('This line is just a number, so it doesn\'t do anything.', t);
        throw this.err(`A line can't start with ${describeTok(t)}.`, t);
      }
      const head = this.parsePostfix(true);
      const op = this.peek();
      if (op.t === 'op' && ['=', '+=', '-=', '*=', '/='].includes(op.v)) {
        if (!['Ident', 'Member', 'Index'].includes(head.type)) throw this.err('You can only set a variable or a property here.', op, 'Example: score = 10');
        this.next();
        if (this.atLineEnd()) throw this.err(`Nothing comes after the "${op.v}".`, this.peek(), 'Write the value to use, like: score = 10');
        const rhs = this.parseExpr();
        this.expectNl('this line');
        return { type: 'Assign', target: head, op: op.v, expr: rhs, line: t.line, col: t.col };
      }
      if ((head.type === 'Ident' || head.type === 'Member') && this.startsArg()) {
        const args = this.parseArgs();
        return { type: 'Command', callee: head, args, line: t.line, col: t.col };
      }
      if (op.t === 'op' && ['==', '<', '>', '<=', '>=', '!=', '+', '-', '*', '/'].includes(op.v)) {
        throw this.err('This line calculates something but doesn\'t do anything with the answer.', op, 'Did you mean to set a variable? Use one "=", like: score = score + 1');
      }
      this.expectNl('this line');
      return { type: 'ExprStmt', expr: head, line: t.line, col: t.col };
    }

    startsArg() {
      const b = this.peek();
      if (b.t === 'nl' || b.t === 'eof') return false;
      if (b.t === 'num' || b.t === 'str' || b.t === 'id') return true;
      if (b.t === 'kw') return ['true', 'false', 'yes', 'no', 'nothing', 'not'].includes(b.v);
      if (b.t === 'op') {
        if (b.v === '(' || b.v === '[') return true;
        if (b.v === '-') { const c = this.peek(1); return b.sp && !c.sp && (c.t === 'num' || c.t === 'id' || (c.t === 'op' && c.v === '(')); }
      }
      return false;
    }

    parseArgs() {
      const args = [];
      for (;;) {
        args.push(this.parseExpr());
        if (this.isWordIn(UNIT_WORDS)) this.next();
        if (this.isOp(',')) { this.next(); continue; }
        if (this.isKw('for') || this.isWord('over') || this.isWord('in')) {
          const nx = this.peek(1);
          if (nx.t !== 'nl' && nx.t !== 'eof') { this.next(); continue; }
        }
        break;
      }
      this.expectNl('this command');
      return args;
    }

    parseCondition(what) {
      if (this.atLineEnd()) throw this.err(`This \`${what}\` needs something to check.`, this.peek(), `Example: ${what} score > 10`);
      const e = this.parseExpr();
      if (this.isOp('=')) throw this.err('To check if two things are equal, use == or is.', this.peek(), 'A single = is only for setting a variable. Example: if lives == 0');
      return e;
    }

    parseIf() {
      const t = this.next();
      const cond = this.parseCondition('if');
      if (this.isKw('then')) this.next();
      this.skipColon();
      this.expectNl('the `if` line');
      const body = this.parseBlock(['end', 'else', 'elif'], '`if`', t.line);
      const elifs = [];
      let elseBody = null;
      for (;;) {
        const k = this.peek();
        if (this.isKw('elif') || (this.isKw('else') && this.isKw('if', this.peek(1)))) {
          this.next(); if (k.v === 'else') this.next();
          const c = this.parseCondition('else if');
          if (this.isKw('then')) this.next();
          this.skipColon();
          this.expectNl('the `else if` line');
          elifs.push({ cond: c, body: this.parseBlock(['end', 'else', 'elif'], '`else if`', k.line) });
          continue;
        }
        if (this.isKw('else')) {
          this.next(); this.skipColon(); this.expectNl('`else`');
          elseBody = this.parseBlock(['end'], '`else`', k.line);
        }
        break;
      }
      this.parseEnd();
      return { type: 'If', cond, body, elifs, elseBody, line: t.line };
    }

    parseWhile() {
      const t = this.next();
      const cond = this.parseCondition('while');
      if (this.isKw('then') || this.isWord('do')) this.next();
      this.skipColon();
      this.expectNl('the `while` line');
      const body = this.parseBlock(['end'], '`while`', t.line);
      this.parseEnd();
      return { type: 'While', cond, body, line: t.line };
    }

    parseRepeat() {
      const t = this.next();
      let node;
      if (this.isWord('until')) { this.next(); node = { type: 'RepeatUntil', cond: this.parseCondition('repeat until') }; }
      else if (this.isKw('while')) { this.next(); node = { type: 'While', cond: this.parseCondition('repeat while') }; }
      else if (this.isKw('forever') || this.atLineEnd()) { if (!this.atLineEnd()) this.next(); node = { type: 'Forever' }; }
      else { node = { type: 'RepeatN', count: this.parseExpr() }; if (this.isWordIn(UNIT_WORDS)) this.next(); }
      this.skipColon();
      this.expectNl('the `repeat` line');
      node.body = this.parseBlock(['end'], '`repeat`', t.line);
      node.line = t.line;
      this.parseEnd();
      return node;
    }

    parseFor() {
      const t = this.next();
      if (this.isWord('each')) this.next();
      const v = this.next();
      if (v.t !== 'id') throw this.err('`for` needs a name for each item.', v, 'Example: for each coin in findAll("Coin")');
      let node;
      if (this.isWord('in') || this.isWord('of')) {
        this.next();
        node = { type: 'ForEach', name: v.v, iter: this.parseExpr() };
      } else if (this.isWord('from') || this.isOp('=')) {
        this.next();
        const from = this.parseExpr();
        if (!this.isWord('to')) throw this.err('A counting loop needs `to`.', this.peek(), 'Example: for i from 1 to 10');
        this.next();
        const to = this.parseExpr();
        let step = null;
        if (this.isWord('step') || this.isWord('by')) { this.next(); step = this.parseExpr(); }
        node = { type: 'ForRange', name: v.v, from, to, step };
      } else throw this.err('I don\'t understand this `for` loop.', this.peek(), 'Try: for each item in myList   or   for i from 1 to 10');
      if (this.isWord('do')) this.next();
      this.skipColon();
      this.expectNl('the `for` line');
      node.body = this.parseBlock(['end'], '`for`', t.line);
      node.line = t.line;
      this.parseEnd();
      return node;
    }

    // ---- expressions ----
    parseExpr() { return this.parseOr(); }
    parseOr() {
      let l = this.parseAnd();
      while (this.isKw('or')) { const t = this.next(); l = { type: 'Logical', op: 'or', left: l, right: this.parseAnd(), line: t.line }; }
      return l;
    }
    parseAnd() {
      let l = this.parseNot();
      while (this.isKw('and')) { const t = this.next(); l = { type: 'Logical', op: 'and', left: l, right: this.parseNot(), line: t.line }; }
      return l;
    }
    parseNot() {
      if (this.isKw('not')) { const t = this.next(); return { type: 'Unary', op: 'not', arg: this.parseNot(), line: t.line }; }
      return this.parseCompare();
    }
    parseCompare() {
      let l = this.parseAdd();
      for (;;) {
        const t = this.peek();
        let op = null;
        if (t.t === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(t.v)) { this.next(); op = t.v; }
        else if (this.isKw('is')) {
          this.next();
          if (this.isKw('not')) { this.next(); op = '!='; }
          else if (this.isWord('in')) { this.next(); op = 'in'; }
          else if (this.isWord('bigger') || this.isWord('greater') || this.isWord('more')) { this.next(); if (this.isWord('than')) this.next(); op = '>'; }
          else if (this.isWord('smaller') || this.isWord('less') || this.isWord('fewer')) { this.next(); if (this.isWord('than')) this.next(); op = '<'; }
          else op = '==';
        }
        else if (this.isWord('in')) { this.next(); op = 'in'; }
        else if (this.isKw('not') && this.isWord('in', this.peek(1))) { this.next(); this.next(); op = 'notin'; }
        else break;
        if (this.atLineEnd()) throw this.err('Something is missing after this comparison.', this.peek(), 'Example: if score > 10');
        l = { type: 'Binary', op, left: l, right: this.parseAdd(), line: t.line, col: t.col };
      }
      return l;
    }
    parseAdd() {
      let l = this.parseMul();
      while (this.isOp('+') || this.isOp('-')) {
        const t = this.next();
        if (this.atLineEnd()) throw this.err(`Something is missing after the "${t.v}".`, this.peek());
        l = { type: 'Binary', op: t.v, left: l, right: this.parseMul(), line: t.line, col: t.col };
      }
      return l;
    }
    parseMul() {
      let l = this.parseUnary();
      while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
        const t = this.next();
        if (this.atLineEnd()) throw this.err(`Something is missing after the "${t.v}".`, this.peek());
        l = { type: 'Binary', op: t.v, left: l, right: this.parseUnary(), line: t.line, col: t.col };
      }
      return l;
    }
    parseUnary() {
      if (this.isOp('-')) { const t = this.next(); return { type: 'Unary', op: '-', arg: this.parseUnary(), line: t.line }; }
      if (this.isOp('+')) { this.next(); return this.parseUnary(); }
      return this.parsePow();
    }
    parsePow() {
      const base = this.parsePostfix(false);
      if (this.isOp('^')) { const t = this.next(); return { type: 'Binary', op: '^', left: base, right: this.parseUnary(), line: t.line }; }
      return base;
    }
    parsePostfix(stmtHead) {
      let e = this.parsePrimary();
      for (;;) {
        const t = this.peek();
        if (t.t === 'op' && t.v === '.') {
          this.next();
          const id = this.next();
          if (id.t !== 'id' && id.t !== 'kw') throw this.err('I expected a name after the dot.', id, 'Example: Player.position');
          e = { type: 'Member', obj: e, name: String(id.raw || id.v), line: id.line, col: id.col };
          continue;
        }
        if (t.t === 'op' && t.v === '(' && !(stmtHead && t.sp)) {
          this.next();
          const args = [];
          this.skipNl();
          if (!this.isOp(')')) {
            for (;;) {
              args.push(this.parseExpr());
              if (this.isOp(',')) { this.next(); continue; }
              break;
            }
          }
          this.expect(')', 'to close the brackets,', t);
          e = { type: 'Call', callee: e, args, line: t.line, col: t.col };
          continue;
        }
        if (t.t === 'op' && t.v === '[' && !t.sp) {
          this.next();
          const idx = this.parseExpr();
          this.expect(']', 'to close the square brackets,', t);
          e = { type: 'Index', obj: e, index: idx, line: t.line, col: t.col };
          continue;
        }
        break;
      }
      return e;
    }
    parsePrimary() {
      const t = this.next();
      switch (t.t) {
        case 'num': return { type: 'Num', v: t.v, line: t.line };
        case 'str':
          if (t.parts) return { type: 'Template', parts: t.parts.map(p => typeof p === 'string' ? p : parseInner(p)), line: t.line };
          return { type: 'Str', v: t.v, line: t.line };
        case 'id': return { type: 'Ident', name: t.v, line: t.line, col: t.col };
        case 'kw':
          if (t.v === 'true' || t.v === 'yes') return { type: 'Bool', v: true, line: t.line };
          if (t.v === 'false' || t.v === 'no') return { type: 'Bool', v: false, line: t.line };
          if (t.v === 'nothing') return { type: 'Nothing', line: t.line };
          throw this.err(`I didn't expect the word \`${t.raw || t.v}\` here.`, t);
        case 'op':
          if (t.v === '(') {
            this.skipNl();
            const a = this.parseExpr();
            if (this.isOp(',')) {
              this.next();
              const b = this.parseExpr();
              if (!this.isOp(',')) throw this.err('A position needs 3 numbers: (x, y, z).', this.peek(), 'Example: (0, 5, 0)');
              this.next();
              const c = this.parseExpr();
              this.expect(')', 'to close the position,', t);
              return { type: 'VecLit', x: a, y: b, z: c, line: t.line };
            }
            this.expect(')', 'to close the brackets,', t);
            return a;
          }
          if (t.v === '[') {
            const items = [];
            this.skipNl();
            if (!this.isOp(']')) {
              for (;;) {
                items.push(this.parseExpr());
                this.skipNl();
                if (this.isOp(',')) { this.next(); this.skipNl(); if (this.isOp(']')) break; continue; }
                break;
              }
            }
            this.expect(']', 'to close the list,', t);
            return { type: 'List', items, line: t.line };
          }
          throw this.err(`I didn't expect "${t.v}" here.`, t);
        default:
          throw this.err('This line ends too early. Something is missing at the end.', t);
      }
    }
  }

  function parseInner(part) {
    const toks = tokenize(part.expr, part.line, part.col);
    const p = new Parser(toks);
    p.skipNl();
    if (p.peek().t === 'eof') throw new FizzError('There is an empty {} inside this text.', part.line, part.col, 'Put a variable name inside, like "Score: {score}"');
    const e = p.parseExpr();
    p.skipNl();
    if (p.peek().t !== 'eof') throw new FizzError('I couldn\'t understand the part inside { } in this text.', part.line, part.col);
    return e;
  }

  function indexProgram(prog) {
    const by = Object.create(null);
    for (const e of prog.events) (by[e.name] = by[e.name] || []).push(e);
    prog.byName = by;
    return prog;
  }

  const parseCache = new Map();
  function parse(code) {
    code = String(code || '');
    if (parseCache.has(code)) {
      const c = parseCache.get(code);
      if (c.error) throw c.error;
      return c.prog;
    }
    try {
      const prog = indexProgram(new Parser(tokenize(code)).parseProgram());
      parseCache.set(code, { prog });
      if (parseCache.size > 300) parseCache.delete(parseCache.keys().next().value);
      return prog;
    } catch (e) {
      if (e && e.fizz) parseCache.set(code, { error: e });
      throw e;
    }
  }

  /* ------------------------------------------------------------------ *
   * Built-in pure functions (math, lists, text). World commands like
   * moveForward live in the engine and are added through `env`.
   * ------------------------------------------------------------------ */
  function argNum(args, i, cmd, what, node, def) {
    let v = args[i];
    if (v === undefined) {
      if (def !== undefined) return def;
      throw new FizzError(`\`${cmd}\` needs ${what}.`, node && node.line, node && node.col, exampleFor(cmd));
    }
    if (typeof v === 'string' && v.trim() !== '' && !isNaN(+v)) return +v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v !== 'number' || isNaN(v)) throw new FizzError(`\`${cmd}\` needs a number for ${what}, but got ${typeName(v)}.`, node && node.line, node && node.col, exampleFor(cmd));
    return v;
  }
  function argText(args, i, cmd, what, node, def) {
    const v = args[i];
    if (v === undefined || v === null) {
      if (def !== undefined) return def;
      throw new FizzError(`\`${cmd}\` needs ${what}.`, node && node.line, node && node.col, exampleFor(cmd));
    }
    return toText(v);
  }
  function exampleFor(cmd) {
    const d = Fizz.Docs && Fizz.Docs.lookup && Fizz.Docs.lookup(cmd);
    return d && d.example ? 'Example: ' + d.example.split('\n')[0] : '';
  }
  function deg(x) { return x * Math.PI / 180; }

  const FUNCS = Object.create(null);
  function defFn(names, fn) { for (const n of names.split(',')) FUNCS[n.trim().toLowerCase()] = { name: n.trim(), fn }; }

  defFn('random', (a, ctx, node) => {
    if (a.length === 0) return Math.random();
    if (a.length === 1 && Array.isArray(a[0])) return a[0].length ? a[0][Math.floor(Math.random() * a[0].length)] : null;
    const lo = argNum(a, 0, 'random', 'a smallest number', node), hi = argNum(a, 1, 'random', 'a biggest number', node, lo);
    const min = Math.min(lo, hi), max = Math.max(lo, hi);
    if (Number.isInteger(min) && Number.isInteger(max)) return min + Math.floor(Math.random() * (max - min + 1));
    return min + Math.random() * (max - min);
  });
  defFn('pick', (a, ctx, node) => {
    const list = a.length === 1 && Array.isArray(a[0]) ? a[0] : a;
    if (!list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  });
  defFn('chance', (a, ctx, node) => Math.random() * 100 < argNum(a, 0, 'chance', 'a percent (0 to 100)', node));
  defFn('round', (a, ctx, node) => { const x = argNum(a, 0, 'round', 'a number', node); const d = argNum(a, 1, 'round', 'digits', node, 0); const p = Math.pow(10, d); return Math.round(x * p) / p; });
  defFn('floor', (a, c, n) => Math.floor(argNum(a, 0, 'floor', 'a number', n)));
  defFn('ceil', (a, c, n) => Math.ceil(argNum(a, 0, 'ceil', 'a number', n)));
  defFn('abs', (a, c, n) => Math.abs(argNum(a, 0, 'abs', 'a number', n)));
  defFn('sqrt', (a, c, n) => Math.sqrt(Math.max(0, argNum(a, 0, 'sqrt', 'a number', n))));
  defFn('sin', (a, c, n) => Math.sin(deg(argNum(a, 0, 'sin', 'an angle in degrees', n))));
  defFn('cos', (a, c, n) => Math.cos(deg(argNum(a, 0, 'cos', 'an angle in degrees', n))));
  defFn('tan', (a, c, n) => Math.tan(deg(argNum(a, 0, 'tan', 'an angle in degrees', n))));
  defFn('min', (a, c, n) => { const l = (a.length === 1 && Array.isArray(a[0])) ? a[0] : a; return l.length ? Math.min(...l.map((x, i) => argNum(l, i, 'min', 'numbers', n))) : null; });
  defFn('max', (a, c, n) => { const l = (a.length === 1 && Array.isArray(a[0])) ? a[0] : a; return l.length ? Math.max(...l.map((x, i) => argNum(l, i, 'max', 'numbers', n))) : null; });
  defFn('clamp', (a, c, n) => { const x = argNum(a, 0, 'clamp', 'a number', n), lo = argNum(a, 1, 'clamp', 'a lowest value', n), hi = argNum(a, 2, 'clamp', 'a highest value', n); return Math.min(Math.max(x, Math.min(lo, hi)), Math.max(lo, hi)); });
  defFn('lerp', (a, c, n) => {
    const t = argNum(a, 2, 'lerp', 'an amount between 0 and 1', n);
    if (a[0] instanceof Vec && a[1] instanceof Vec) return a[0].add(a[1].sub(a[0]).mul(t));
    const x = argNum(a, 0, 'lerp', 'a start value', n), y = argNum(a, 1, 'lerp', 'an end value', n);
    return x + (y - x) * t;
  });
  defFn('vec,vector,position,pos', (a, c, n) => {
    if (a.length === 1 && a[0] instanceof Vec) return new Vec(a[0].x, a[0].y, a[0].z);
    return new Vec(argNum(a, 0, 'vec', 'an x number', n, 0), argNum(a, 1, 'vec', 'a y number', n, 0), argNum(a, 2, 'vec', 'a z number', n, 0));
  });
  defFn('length,size,len', (a, c, n) => {
    const v = a[0];
    if (Array.isArray(v) || typeof v === 'string') return v.length;
    if (v instanceof Vec) return v.length;
    throw new FizzError('`length` needs a list, some text, or a position.', n.line, n.col);
  });
  defFn('text,str,string', (a) => toText(a[0]));
  defFn('number,num,int', (a, c, n) => { const v = a[0]; if (typeof v === 'number') return v; const x = parseFloat(toText(v)); if (isNaN(x)) throw new FizzError(`"${toText(v)}" isn't a number.`, n.line, n.col); return x; });
  defFn('join', (a) => { const l = Array.isArray(a[0]) ? a[0] : a; const sep = Array.isArray(a[0]) && a.length > 1 ? toText(a[1]) : (Array.isArray(a[0]) ? ', ' : ''); return l.map(toText).join(sep); });
  defFn('upper,uppercase', (a) => toText(a[0]).toUpperCase());
  defFn('lower,lowercase', (a) => toText(a[0]).toLowerCase());
  defFn('list', (a) => a.slice());
  defFn('range', (a, c, n) => { const lo = argNum(a, 0, 'range', 'a start', n); const hi = argNum(a, 1, 'range', 'an end', n, null); const out = []; const s = hi === null ? 1 : lo, e = hi === null ? lo : hi; for (let i = s; i <= e && out.length < 100000; i++) out.push(i); return out; });

  /* ------------------------------------------------------------------ *
   * The virtual machine
   * ------------------------------------------------------------------ */
  class WaitRequest {
    constructor(kind, data) { this.kind = kind; if (data) Object.assign(this, data); }
  }
  const BREAK = { sig: 'break' }, CONTINUE = { sig: 'continue' };
  class ReturnSig { constructor(v) { this.v = v; } }

  class Scope {
    constructor(parent) { this.vars = new Map(); this.parent = parent || null; }
    find(name) { let s = this; while (s) { if (s.vars.has(name)) return s; s = s.parent; } return null; }
  }
  /** a class object's values, seen as variables inside its functions */
  class RecordVars extends Map {
    constructor(rec) { super(); this.rec = rec; }
    get(k) { return this.rec[k]; } set(k, v) { if (this.rec) this.rec[k] = v; return this; } has(k) { return !!this.rec && Object.prototype.hasOwnProperty.call(this.rec, k); }
    delete(k) { return delete this.rec[k]; } get size() { return Object.keys(this.rec || {}).length; }
    entries() { return Object.entries(this.rec || {})[Symbol.iterator](); } [Symbol.iterator]() { return this.entries(); } keys() { return Object.keys(this.rec || {})[Symbol.iterator](); }
    forEach(f) { for (const [k, v] of Object.entries(this.rec || {})) f(v, k, this); }
  }

  // Properties of `me` that can be used without writing `me.` first.
  const BARE_PROPS = new Set(['position', 'rotation', 'scale', 'color', 'visible', 'velocity', 'opacity', 'grounded', 'forward']);
  const BARE_WRITABLE = new Set(['position', 'rotation', 'scale', 'color', 'visible', 'velocity', 'opacity']);

  class ScriptInstance {
    constructor(vm, program, obj, name) {
      this.vm = vm; this.program = program; this.obj = obj; this.name = name || 'script';
      this.vars = new Map(); this.globalNames = new Set();
      this.everys = []; this.running = new Map(); this.alive = true; this.started = false;
    }
    hasFunction(n) { return !!this.program.functions[n]; }
  }

  class VM {
    constructor(env) {
      this.env = env || {};
      this.globals = new Map();
      this.instances = [];
      this.threads = [];
      this.time = 0;
      this.frame = 0;
      this.maxLoop = 200000;
      this.depth = 0;
      this.stopped = false;
    }

    /** Create a script instance for one object. Runs its top-level settings right away. */
    addInstance(program, obj, name, overrides) {
      const inst = new ScriptInstance(this, program, obj, name);
      this.instances.push(inst);
      const ctx = { inst, scope: new Scope(null), th: { ops: 0, depth: 0 } };
      try {
        for (const g of program.globals) {
          inst.globalNames.add(g.name);
          // the first value wins; a bare `global x` (no value) doesn't count, so a later `global x = 0` still sets it
          const blank = this.blankGlobals || (this.blankGlobals = new Set());
          if (g.saved) { (this.savedNames || (this.savedNames = new Set())).add(g.name); if (!this.globals.has(g.name) && this.env.loadSaved) { const sv = this.env.loadSaved(g.name); if (sv !== undefined) { this.globals.set(g.name, sv); continue; } } }
          if (!this.globals.has(g.name)) { this.globals.set(g.name, g.expr ? this.eval(g.expr, ctx) : null); if (!g.expr) blank.add(g.name); }
          else if (g.expr && blank.has(g.name)) { blank.delete(g.name); if (this.globals.get(g.name) === null) this.globals.set(g.name, this.eval(g.expr, ctx)); }
        }
        for (const p of program.props) inst.vars.set(p.name, this.eval(p.expr, ctx));
        if (overrides) {
          for (const k of Object.keys(overrides)) {
            if (!inst.vars.has(k)) continue;
            inst.vars.set(k, coerceOverride(overrides[k], inst.vars.get(k)));
          }
        }
      } catch (e) { this.report(e, inst); }
      for (const ev of program.everys) inst.everys.push({ node: ev, next: Infinity, interval: 1 });
      return inst;
    }

    /** Run `when start` for an instance (call after every instance exists). */
    startInstance(inst) {
      if (inst.started || !inst.alive || inst.off) return;
      inst.started = true;
      const ctx = { inst, scope: new Scope(null), th: { ops: 0, depth: 0 } };
      for (const ev of inst.everys) {
        try { ev.interval = Math.max(0.02, argNum([this.eval(ev.node.interval, ctx)], 0, 'every', 'a number of seconds', ev.node)); }
        catch (e) { this.report(e, inst); ev.interval = Infinity; }
        ev.next = this.time + ev.interval;
      }
      this.fire(inst, 'start');
    }

    removeInstance(inst) {
      inst.alive = false;
      for (const th of this.threads) if (th.inst === inst) th.done = true;
    }

    /** Fire an event on one instance. `info` can hold `other`, `key`, `message`. */
    fire(inst, name, info) {
      if (!inst.alive || inst.off || this.stopped) return false;
      const list = inst.program.byName[name];
      if (!list) return false;
      let any = false;
      for (const h of list) {
        if (h.arg) {
          let want;
          try { want = this.eval(h.arg, { inst, scope: new Scope(null), th: { ops: 0, depth: 0 } }); }
          catch (e) { this.report(e, inst); continue; }
          if (name === 'touch' || name === 'leave' || name === 'clicked') {
            if (!info || !info.other) continue;
            if (isObj(want)) { if (want !== info.other) continue; }
            else if (!this.env.matches || !this.env.matches(info.other, toText(want))) continue;
          } else if (name === 'keypressed' || name === 'keyreleased') {
            if (!info || normalizeKey(want) !== normalizeKey(info.key)) continue;
          } else if (name === 'message' || name === 'monkey') {
            if (!info || !sameText(toText(want), info.message)) continue;
          }
        }
        const locals = {};
        if (info && info.other !== undefined) locals.other = info.other;
        if (info && info.key !== undefined) locals.key = info.key;
        if (info && info.data !== undefined) locals.data = info.data;
        if (h.withNames) { const d = info ? info.data : null; if (h.withNames.length === 1) locals[h.withNames[0]] = d === undefined ? null : d; else h.withNames.forEach((n, i) => { locals[n] = Array.isArray(d) ? (d[i] === undefined ? null : d[i]) : (i === 0 ? d : null); }); }
        this.startThread(inst, h, locals);
        any = true;
      }
      return any;
    }

    broadcast(message, data) {
      if (this.depth > 20) throw new FizzError('Messages are sending each other in a never-ending circle.', 0, 0, 'Check `when message` blocks that broadcast the same message again.');
      this.depth++;
      const mk = toText(message).toLowerCase(); (this.msgCounts || (this.msgCounts = new Map())).set(mk, ((this.msgCounts.get(mk)) || 0) + 1); (this.msgData || (this.msgData = new Map())).set(mk, data === undefined ? null : data);
      try { for (const inst of this.instances.slice()) this.fire(inst, 'message', { message: toText(message), data }); }
      finally { this.depth--; }
    }

    startThread(inst, handler, locals) {
      const scope = new Scope(null);
      if (locals) for (const k of Object.keys(locals)) scope.vars.set(k, locals[k]);
      const th = { inst, handler, gen: null, wait: null, done: false, ops: 0, depth: 0 };
      const ctx = { inst, scope, th };
      th.gen = this.execBlock(handler.body, ctx);
      inst.running.set(handler, th);
      this.resume(th);
      if (!th.done) this.threads.push(th);
      return th;
    }

    resume(th) {
      th.wait = null; th.ops = 0;
      if (!th.inst.alive || this.stopped) { th.done = true; return; }
      let r;
      try { r = th.gen.next(); }
      catch (e) { th.done = true; this.report(e, th.inst); return; }
      if (r.done) { th.done = true; return; }
      const w = r.value;
      if (w && w.kind === 'time') w.until = this.time + w.seconds;
      if (w && w.kind === 'frame') w.frame = this.frame;
      th.wait = w;
    }

    ready(th) {
      const w = th.wait;
      if (!w) return true;
      if (w.kind === 'time') return this.time >= w.until;
      if (w.kind === 'frame') return this.frame > w.frame;
      if (w.kind === 'until') { try { return !!w.done(); } catch (e) { return true; } }
      return true;
    }

    /** Called once per frame by the engine. */
    update(dt) {
      if (this.stopped) return;
      this.time += dt;
      this.frame++;
      const list = this.threads;
      for (let i = 0; i < list.length; i++) {
        const th = list[i];
        if (!th.done && th.wait && !(th.inst && th.inst.off) && this.ready(th)) this.resume(th);
      }
      for (const inst of this.instances) {
        if (!inst.alive || !inst.started || inst.off || this.stopped) continue;
        const ups = inst.program.byName.update;
        if (ups) for (const h of ups) {
          const prev = inst.running.get(h);
          if (prev && !prev.done) continue;
          this.startThread(inst, h, null);
        }
        for (const ev of inst.everys) {
          if (this.time >= ev.next) {
            ev.next = this.time + ev.interval;
            const prev = inst.running.get(ev.node);
            if (prev && !prev.done) continue;
            this.startThread(inst, ev.node, null);
          }
        }
      }
      if (this.threads.length > 64) this.threads = this.threads.filter(t => !t.done);
      for (const inst of this.instances) if (!inst.alive) inst.running.clear();
      if (this.instances.length > 32 && this.frame % 120 === 0) this.instances = this.instances.filter(i => i.alive);
    }

    stop() { this.stopped = true; for (const th of this.threads) th.done = true; }

    report(e, inst) {
      if (this.env.reportError) this.env.reportError(e, inst);
      else if (typeof console !== 'undefined') console.error(e);
    }

    tick(ctx, node) {
      if (++ctx.th.ops > this.maxLoop) {
        throw new FizzError('This loop ran ' + this.maxLoop.toLocaleString('en-US') + ' times in one go, so Fizz stopped it to keep your game from freezing.', node.line, 0,
          'If it should keep going, use `forever` (it waits a moment each time around) or put a `wait` inside the loop.');
      }
    }

    // ---------------- statements ----------------
    *execBlock(stmts, ctx) {
      for (let i = 0; i < stmts.length; i++) {
        const sig = yield* this.exec(stmts[i], ctx);
        if (sig) return sig;
      }
      return undefined;
    }

    *exec(s, ctx) {
      // 🐞 debugger: stop at breakpoints, or at the next line when stepping
      if (this.dbg && s.line && ctx.inst) {
        const d = this.dbg, sid = ctx.inst.scriptId; let hit = false;
        if (d.step && d.step.th === ctx.th && s.line !== d.step.line && (d.step.mode === 'in' || ctx.th.depth <= d.step.depth)) hit = true;
        else if (!d.step) { const set = d.bps && d.bps.get(sid); if (set && set.has(s.line) && !(d.last && d.last.th === ctx.th && d.last.line === s.line && d.last.frame === this.frame)) hit = true; }
        if (hit) {
          d.step = null; d.last = { th: ctx.th, line: s.line, frame: this.frame };
          d.paused = { th: ctx.th, ctx, line: s.line, scriptId: sid, inst: ctx.inst, depth: ctx.th.depth };
          if (this.env.onBreak) try { this.env.onBreak(d.paused); } catch (e) { /* the debugger UI broke */ }
          yield new WaitRequest('until', { done: () => !d.paused });
        }
      }
      switch (s.type) {
        case 'Assign': {
          // `answer = ask("...")` — functions that take time can hand back their answer here.
          if (s.op === '=' && s.expr.type === 'Call') {
            const args = s.expr.args.map(a => this.eval(a, ctx));
            let v = yield* this.invoke(s.expr.callee, args, ctx, s.expr, 'value', false);
            if (v instanceof WaitRequest) { yield v; v = v.result === undefined ? null : v.result; }
            this.assignTo(s.target, v, ctx, s);
            return undefined;
          }
          this.assign(s, ctx); return undefined;
        }
        case 'Command': return yield* this.execCall(s.callee, s.args, ctx, s, true);
        case 'ExprStmt': {
          const e = s.expr;
          if (e.type === 'Call') { yield* this.execCall(e.callee, e.args, ctx, e, true); return undefined; }
          if (e.type === 'Ident' || e.type === 'Member') return yield* this.execCall(e, [], ctx, s, true, true);
          throw new FizzError('This line doesn\'t do anything.', s.line, s.col);
        }
        case 'If': {
          if (truthy(this.eval(s.cond, ctx))) return yield* this.execBlock(s.body, ctx);
          for (const ei of s.elifs) if (truthy(this.eval(ei.cond, ctx))) return yield* this.execBlock(ei.body, ctx);
          if (s.elseBody) return yield* this.execBlock(s.elseBody, ctx);
          return undefined;
        }
        case 'While': {
          while (truthy(this.eval(s.cond, ctx))) {
            this.tick(ctx, s);
            const sig = yield* this.execBlock(s.body, ctx);
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            if (sig) return sig;
          }
          return undefined;
        }
        case 'RepeatUntil': {
          while (!truthy(this.eval(s.cond, ctx))) {
            this.tick(ctx, s);
            const sig = yield* this.execBlock(s.body, ctx);
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            if (sig) return sig;
          }
          return undefined;
        }
        case 'RepeatN': {
          const n = Math.floor(argNum([this.eval(s.count, ctx)], 0, 'repeat', 'a number of times', s));
          for (let i = 0; i < n; i++) {
            this.tick(ctx, s);
            const sig = yield* this.execBlock(s.body, ctx);
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            if (sig) return sig;
          }
          return undefined;
        }
        case 'WaitUntil': {
          const c = s.cond, inst = ctx.inst;
          if (truthy(this.eval(c, ctx))) return undefined;
          yield new WaitRequest('until', { done: () => { try { return truthy(this.eval(c, ctx)); } catch (e) { this.report(e, inst); return true; } } });
          return undefined;
        }
        case 'WaitMsg': {
          const k = toText(this.eval(s.msg, ctx)).toLowerCase(), M = this.msgCounts || (this.msgCounts = new Map()), c0 = M.get(k) || 0;
          yield new WaitRequest('until', { done: () => (M.get(k) || 0) > c0 });
          if (this.msgData && this.msgData.has(k)) ctx.scope.vars.set('data', this.msgData.get(k));
          return undefined;
        }
        case 'After': {
          const secs = Math.max(0, +this.eval(s.delay, ctx) || 0), inst = ctx.inst;
          const locals = {}; let sc = ctx.scope; while (sc) { for (const [k, v] of sc.vars) if (!(k in locals)) locals[k] = v; sc = sc.parent; }
          const handler = { type: 'AfterBody', body: [{ type: 'Sleep', seconds: secs, line: s.line }].concat(s.body), line: s.line };
          const th = this.startThread(inst, handler, locals);
          if (s.name) { const nm = toText(this.eval(s.name, ctx)).toLowerCase(); (inst.timers = inst.timers || new Map()).set(nm, th); }
          return undefined;
        }
        case 'Sleep': { if (s.seconds > 0) yield new WaitRequest('time', { seconds: s.seconds }); return undefined; }
        case 'Cancel': {
          const nm = toText(this.eval(s.name, ctx)).toLowerCase();
          for (const inst of this.instances) { const th = inst.timers && inst.timers.get(nm); if (th) { th.done = true; inst.timers.delete(nm); } }
          return undefined;
        }
        case 'Expect': {
          const ok = truthy(this.eval(s.cond, ctx));
          const msg = s.msg ? toText(this.eval(s.msg, ctx)) : describeNode(s.cond).replace(/`/g, '');
          if (this.env.onExpect) this.env.onExpect(ok, msg, s.line, ctx.inst);
          else if (!ok) this.report(new FizzError('Expect failed: ' + msg, s.line, 0), ctx.inst);
          return undefined;
        }
        case 'Forever': {
          for (;;) {
            const sig = yield* this.execBlock(s.body, ctx);
            if (sig === BREAK) break;
            if (sig && sig !== CONTINUE) return sig;
            yield new WaitRequest('frame');
            if (!ctx.inst.alive) return undefined;
          }
          return undefined;
        }
        case 'ForEach': {
          const it = this.eval(s.iter, ctx);
          let items;
          if (Array.isArray(it)) items = it.slice();
          else if (typeof it === 'string') items = Array.from(it);
          else if (typeof it === 'number') { items = []; for (let i = 1; i <= it; i++) items.push(i); }
          else if (it === null || it === undefined) items = [];
          else throw new FizzError(`\`for each\` needs a list to go through, but got ${typeName(it)}.`, s.line, 0, 'Example: for each coin in findAll("Coin")');
          const scope = new Scope(ctx.scope);
          const c2 = { inst: ctx.inst, scope, th: ctx.th };
          for (const item of items) {
            this.tick(ctx, s);
            scope.vars.set(s.name, item);
            const sig = yield* this.execBlock(s.body, c2);
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            if (sig) return sig;
          }
          return undefined;
        }
        case 'ForRange': {
          const from = argNum([this.eval(s.from, ctx)], 0, 'for', 'a start number', s);
          const to = argNum([this.eval(s.to, ctx)], 0, 'for', 'an end number', s);
          let step = s.step ? argNum([this.eval(s.step, ctx)], 0, 'for', 'a step', s) : (to >= from ? 1 : -1);
          if (step === 0) throw new FizzError('The step of this loop is 0, so it would never finish.', s.line, 0);
          const scope = new Scope(ctx.scope);
          const c2 = { inst: ctx.inst, scope, th: ctx.th };
          for (let i = from; step > 0 ? i <= to + 1e-9 : i >= to - 1e-9; i += step) {
            this.tick(ctx, s);
            scope.vars.set(s.name, i);
            const sig = yield* this.execBlock(s.body, c2);
            if (sig === BREAK) break;
            if (sig === CONTINUE) continue;
            if (sig) return sig;
          }
          return undefined;
        }
        case 'Return': return new ReturnSig(s.expr ? this.eval(s.expr, ctx) : null);
        case 'Break': return BREAK;
        case 'Continue': return CONTINUE;
        case 'GlobalDecl': {
          for (const g of s.names) {
            ctx.inst.globalNames.add(g.name);
            if (g.expr) this.globals.set(g.name, this.eval(g.expr, ctx));
            else if (!this.globals.has(g.name)) this.globals.set(g.name, null);
          }
          return undefined;
        }
        default:
          throw new FizzError('Fizz doesn\'t know how to run this line.', s.line, 0);
      }
    }

    /** Calls a command, a built-in function, or one of your own functions. */
    *execCall(callee, argNodes, ctx, node, asStatement, bare) {
      const args = argNodes.map(a => this.eval(a, ctx));
      const result = yield* this.invoke(callee, args, ctx, node, asStatement ? 'stmt' : 'expr', bare);
      if (result instanceof WaitRequest) {
        if (!asStatement) throw new FizzError('You can\'t wait in the middle of a calculation.', node.line, node.col, 'Put it on its own line, or save the answer first, like: answer = ask("Your name?")');
        yield result;
        return undefined;
      }
      return asStatement ? undefined : result;
    }

    *invoke(callee, args, ctx, node, mode, bare) {
      const env = this.env;
      if (callee.type === 'Ident') {
        const name = callee.name;
        if (bare) {
          const s = ctx.scope.find(name);
          if (s || ctx.inst.vars.has(name) || (this.globals.has(name) && !this.findCommand(name) && !FUNCS[name.toLowerCase()]))
            throw new FizzError(`This line just says \`${name}\`, but doesn't do anything with it.`, node.line, node.col, `To change it, write something like: ${name} = 5`);
        }
        const fn = ctx.inst.program.functions[name];
        if (fn) return yield* this.callUser(ctx.inst, fn, args, ctx, node);
        const cls = ctx.inst.program.classes && ctx.inst.program.classes[name];
        if (cls) return yield* this.makeObject(cls, args, ctx, node);
        const lower = name.toLowerCase();
        const builtin = FUNCS[lower];
        if (builtin) return builtin.fn(args, ctx, node);
        const cmd = this.findCommand(name);
        if (cmd) return cmd.fn(ctx, ctx.inst.obj, args, node, this);
        // Is it a function defined in a different case?
        const fnNames = Object.keys(ctx.inst.program.functions);
        const s = suggest(name, fnNames.concat(this.allCommandNames()));
        throw new FizzError(`I don't know a command called \`${name}\`.`, node.line, callee.col || node.col, s ? `Did you mean \`${s}\`?` : 'Check the spelling, or look it up in the Fizz cheat sheet.');
      }
      if (callee.type === 'Member') {
        const target = this.eval(callee.obj, ctx);
        const m = callee.name;
        if (target === null || target === undefined) {
          throw new FizzError(`${describeNode(callee.obj)} is nothing, so it can't ${m}.`, node.line, node.col, nothingHint(callee.obj));
        }
        if (isObj(target)) {
          if (target.destroyed) return null;
          const scripts = env.scriptsOf ? env.scriptsOf(target) : [];
          for (const si of scripts) {
            const fn = si.program.functions[m];
            if (fn) return yield* this.callUser(si, fn, args, ctx, node);
          }
          const cmd = this.findCommand(m);
          if (cmd && (!cmd.global || cmd.member)) return cmd.fn(ctx, target, args, node, this);
          if (bare) {
            const v = env.getMember ? env.getMember(target, m, ctx) : NOT_FOUND;
            if (v !== NOT_FOUND) throw new FizzError(`This line just says \`${describeNode(callee)}\`, but doesn't do anything with it.`, node.line, node.col);
          }
          const s = suggest(m, this.allCommandNames());
          throw new FizzError(`\`${target.name}\` doesn't have a command called \`${m}\`.`, node.line, node.col, s ? `Did you mean \`${s}\`?` : '');
        }
        if (isRecord(target) && target.__fizzClass) {
          const meth = target.__fizzClass.methods[m];
          if (meth) return yield* this.callMethod(ctx.inst, target, meth, args, ctx, node);
          const ks = Object.keys(target.__fizzClass.methods);
          throw new FizzError(`A ${target.__fizzClass.name} doesn't have a function called \`${m}\`.`, node.line, node.col, ks.length ? 'It has: ' + ks.join(', ') : 'Add one inside the class with: function ' + m + '()');
        }
        return this.callValueMethod(target, m, args, node, callee);
      }
      throw new FizzError('This can\'t be used like a command.', node.line, node.col);
    }

    /** Enemy(…): a new record with the class's values, then its \`setup\` function (if any) runs */
    *makeObject(cls, args, ctx, node) {
      const rec = {}; Object.defineProperty(rec, '__fizzClass', { value: cls, enumerable: false });
      const c2 = { inst: ctx.inst, scope: new Scope(null), th: ctx.th };
      c2.scope.vars = new RecordVars(rec);
      for (const p of cls.props) rec[p.name] = this.eval(p.expr, c2);
      const init = cls.methods.setup || cls.methods.init || cls.methods.create || cls.methods.new;
      if (init) yield* this.callMethod(ctx.inst, rec, init, args, ctx, node);
      return rec;
    }
    *callMethod(inst, rec, fn, args, ctx, node) {
      if (ctx.th.depth > 150) throw new FizzError(`\`${fn.name}\` called itself too many times.`, node.line, node.col);
      const own = new Scope(null); own.vars = new RecordVars(rec);
      const scope = new Scope(own); scope.vars.set('self', rec);
      fn.params.forEach((p, i) => scope.vars.set(p, args[i] === undefined ? null : args[i]));
      const c2 = { inst, scope, th: ctx.th };
      ctx.th.depth++;
      try { const sig = yield* this.execBlock(fn.body, c2); if (sig instanceof ReturnSig) return sig.v; return null; }
      finally { ctx.th.depth--; }
    }

    findCommand(name) {
      const c = this.env.commands;
      if (!c) return null;
      return c[name.toLowerCase()] || null;
    }
    allCommandNames() {
      const out = Object.keys(FUNCS).map(k => FUNCS[k].name);
      const c = this.env.commands;
      if (c) for (const k of Object.keys(c)) out.push(c[k].name || k);
      return out;
    }

    callValueMethod(v, m, args, node, callee) {
      const lm = m.toLowerCase();
      if (Array.isArray(v)) {
        switch (lm) {
          case 'add': case 'push': case 'append': for (const a of args) v.push(a); return null;
          case 'remove': { const i = v.findIndex(x => equals(x, args[0])); if (i >= 0) v.splice(i, 1); return null; }
          case 'removeat': case 'removeitem': { const i = this.listIndex(v, args[0], node); v.splice(i, 1); return null; }
          case 'insert': { const i = this.listIndex(v, args[0], node, true); v.splice(i, 0, args[1]); return null; }
          case 'has': case 'contains': case 'includes': return v.some(x => equals(x, args[0]));
          case 'clear': case 'empty': v.length = 0; return null;
          case 'indexof': case 'find': { const i = v.findIndex(x => equals(x, args[0])); return i >= 0 ? i + 1 : 0; }
          case 'pick': case 'random': return v.length ? v[Math.floor(Math.random() * v.length)] : null;
          case 'shuffle': for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return null;
          case 'sort': v.sort((a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : toText(a).localeCompare(toText(b))); return null;
          case 'join': return v.map(toText).join(args.length ? toText(args[0]) : ', ');
          case 'copy': return v.slice();
          default: break;
        }
        throw new FizzError(`Lists don't have a command called \`${m}\`.`, node.line, node.col, 'Lists can: add, remove, has, clear, indexOf, pick, shuffle, sort, join');
      }
      if (typeof v === 'string') {
        switch (lm) {
          case 'upper': return v.toUpperCase();
          case 'lower': return v.toLowerCase();
          case 'has': case 'contains': case 'includes': return v.toLowerCase().includes(toText(args[0]).toLowerCase());
          case 'split': return v.split(args.length ? toText(args[0]) : ' ');
          case 'replace': return v.split(toText(args[0])).join(toText(args[1]));
          case 'startswith': return v.toLowerCase().startsWith(toText(args[0]).toLowerCase());
          case 'endswith': return v.toLowerCase().endsWith(toText(args[0]).toLowerCase());
          case 'trim': return v.trim();
          default: break;
        }
        throw new FizzError(`Text doesn't have a command called \`${m}\`.`, node.line, node.col, 'Text can: upper, lower, has, split, replace, startsWith, endsWith, trim');
      }
      if (v instanceof Vec) {
        if (lm === 'normalized' || lm === 'normalize' || lm === 'direction') return v.normalized();
        if (lm === 'length') return v.length;
        if (lm === 'flat') return new Vec(v.x, 0, v.z);
      }
      throw new FizzError(`${typeName(v)[0].toUpperCase() + typeName(v).slice(1)} doesn't have a command called \`${m}\`.`, node.line, node.col);
    }

    listIndex(list, iv, node, allowEnd) {
      if (typeof iv !== 'number' || !Number.isInteger(iv)) throw new FizzError('A list position must be a whole number, starting at 1.', node.line, node.col);
      let i = iv < 0 ? list.length + iv : iv - 1;
      const max = allowEnd ? list.length : list.length - 1;
      if (i < 0 || i > max) throw new FizzError(`This list has ${list.length} item${list.length === 1 ? '' : 's'}, so there is no item number ${iv}.`, node.line, node.col, 'Lists start counting at 1.');
      return i;
    }

    *callUser(inst, fn, args, ctx, node) {
      if (ctx.th.depth > 150) throw new FizzError(`\`${fn.name}\` called itself too many times.`, node.line, node.col, 'A function that calls itself needs a way to stop.');
      const scope = new Scope(null);
      fn.params.forEach((p, i) => scope.vars.set(p, args[i] === undefined ? null : args[i]));
      const c2 = { inst, scope, th: ctx.th };
      ctx.th.depth++;
      try {
        const sig = yield* this.execBlock(fn.body, c2);
        if (sig instanceof ReturnSig) return sig.v;
        return null;
      } finally { ctx.th.depth--; }
    }

    runSync(gen, node) {
      const r = gen.next();
      if (!r.done) throw new FizzError('A function that waits can\'t be used inside a calculation.', node.line, node.col, 'Call it on its own line instead.');
      return r.value;
    }

    // ---------------- assignment ----------------
    assign(s, ctx) {
      let value = this.eval(s.expr, ctx);
      if (s.op !== '=') {
        const cur = this.eval(s.target, ctx);
        const op = s.op[0];
        value = this.binary(op, cur, value, s, s.target, s.expr);
      }
      this.assignTo(s.target, value, ctx, s);
    }

    assignTo(t, value, ctx, s) {
      if (t.type === 'Ident') return this.setName(t.name, value, ctx, t);
      if (t.type === 'Member') {
        const base = this.eval(t.obj, ctx);
        if (base === null || base === undefined) throw new FizzError(`${describeNode(t.obj)} is nothing, so it has no \`${t.name}\` to change.`, t.line, t.col, nothingHint(t.obj));
        if (isObj(base)) {
          if (base.destroyed) return;
          const scripts = this.env.scriptsOf ? this.env.scriptsOf(base) : [];
          for (const si of scripts) if (si.vars.has(t.name)) { si.vars.set(t.name, value); return; }
          for (const si of scripts) if (si.globalNames.has(t.name)) { this.globals.set(t.name, value); return; }
          if (this.env.setMember && this.env.setMember(base, t.name, value, ctx, t)) return;
          if (scripts.length) { scripts[0].vars.set(t.name, value); return; }
          throw new FizzError(`\`${t.name}\` can't be changed on \`${base.name}\`.`, t.line, t.col);
        }
        if (base instanceof Vec) {
          const k = t.name.toLowerCase();
          if (k !== 'x' && k !== 'y' && k !== 'z') throw new FizzError(`Positions only have x, y and z, not \`${t.name}\`.`, t.line, t.col);
          const nv = new Vec(base.x, base.y, base.z);
          nv[k] = argNum([value], 0, describeNode(t), 'a number', t);
          return this.assignTo(t.obj, nv, ctx, s);
        }
        throw new FizzError(`You can't change \`${t.name}\` on ${typeName(base)}.`, t.line, t.col);
      }
      if (t.type === 'Index') {
        const base = this.eval(t.obj, ctx);
        const idx = this.eval(t.index, ctx);
        if (!Array.isArray(base)) throw new FizzError('Only lists can be changed with [ ].', t.line, t.col);
        const i = this.listIndex(base, idx, t, true);
        base[i] = value;
        return;
      }
      throw new FizzError('This can\'t be changed.', s.line, s.col);
    }

    setName(name, value, ctx, node) {
      const sc = ctx.scope.find(name);
      if (sc) { sc.vars.set(name, value); return; }
      const inst = ctx.inst;
      if (inst.globalNames.has(name)) { this.globals.set(name, value); return; }
      if (inst.vars.has(name)) { inst.vars.set(name, value); return; }
      if (this.globals.has(name)) { this.globals.set(name, value); return; }
      if (name === 'me') throw new FizzError('`me` always means this object, so it can\'t be changed.', node.line, node.col);
      if (BARE_WRITABLE.has(name) && inst.obj && this.env.setMember) { if (this.env.setMember(inst.obj, name, value, ctx, node)) return; }
      inst.vars.set(name, value);
    }

    // ---------------- expressions ----------------
    eval(e, ctx) {
      switch (e.type) {
        case 'Num': return e.v;
        case 'Str': return e.v;
        case 'Bool': return e.v;
        case 'Nothing': return null;
        case 'Template': {
          let s = '';
          for (const p of e.parts) s += typeof p === 'string' ? p : toText(this.eval(p, ctx));
          return s;
        }
        case 'VecLit': {
          const x = this.eval(e.x, ctx), y = this.eval(e.y, ctx), z = this.eval(e.z, ctx);
          return new Vec(argNum([x], 0, 'position', 'numbers inside ( , , )', e), argNum([y], 0, 'position', 'numbers inside ( , , )', e), argNum([z], 0, 'position', 'numbers inside ( , , )', e));
        }
        case 'List': return e.items.map(it => this.eval(it, ctx));
        case 'Ident': return this.lookup(e.name, ctx, e);
        case 'Member': {
          const base = this.eval(e.obj, ctx);
          return this.member(base, e.name, e, ctx);
        }
        case 'Index': {
          const base = this.eval(e.obj, ctx);
          const idx = this.eval(e.index, ctx);
          if (Array.isArray(base)) return base[this.listIndex(base, idx, e)];
          if (isRecord(base)) return Object.prototype.hasOwnProperty.call(base, idx) ? base[idx] : null;
          if (typeof base === 'string') return Array.from(base)[this.listIndex(Array.from(base), idx, e)];
          if (base === null || base === undefined) throw new FizzError(`${describeNode(e.obj)} is nothing, so it has no items.`, e.line, e.col);
          throw new FizzError(`Only lists and text have items you can get with [ ], not ${typeName(base)}.`, e.line, e.col);
        }
        case 'Call': return this.runSync(this.execCall(e.callee, e.args, ctx, e, false), e);
        case 'Unary': {
          const v = this.eval(e.arg, ctx);
          if (e.op === 'not') return !truthy(v);
          if (typeof v === 'number') return -v;
          if (v instanceof Vec) return v.mul(-1);
          throw new FizzError(`You can't put a minus in front of ${typeName(v)}.`, e.line, e.col);
        }
        case 'Logical': {
          const l = this.eval(e.left, ctx);
          if (e.op === 'and') return truthy(l) ? this.eval(e.right, ctx) : l;
          return truthy(l) ? l : this.eval(e.right, ctx);
        }
        case 'Binary': {
          const l = this.eval(e.left, ctx), r = this.eval(e.right, ctx);
          return this.binary(e.op, l, r, e, e.left, e.right);
        }
        default: throw new FizzError('Fizz doesn\'t understand this part.', e.line, e.col);
      }
    }

    binary(op, l, r, e, ln, rn) {
      switch (op) {
        case '+':
          if (typeof l === 'number' && typeof r === 'number') return l + r;
          if (typeof l === 'string' || typeof r === 'string') {
            if (l === null || l === undefined || r === null || r === undefined) return toText(l) + toText(r);
            return toText(l) + toText(r);
          }
          if (l instanceof Vec && r instanceof Vec) return l.add(r);
          if (Array.isArray(l) && Array.isArray(r)) return l.concat(r);
          if (Array.isArray(l)) throw new FizzError('To put something into a list, use `.add`.', e.line, e.col, 'Example: items.add("key")');
          break;
        case '-':
          if (typeof l === 'number' && typeof r === 'number') return l - r;
          if (l instanceof Vec && r instanceof Vec) return l.sub(r);
          break;
        case '*':
          if (typeof l === 'number' && typeof r === 'number') return l * r;
          if (l instanceof Vec && typeof r === 'number') return l.mul(r);
          if (typeof l === 'number' && r instanceof Vec) return r.mul(l);
          if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, Math.min(1000, Math.floor(r))));
          break;
        case '/':
          if (typeof r === 'number' && r === 0) throw new FizzError('You can\'t divide by zero.', e.line, e.col, 'Check that the number after / is not 0.');
          if (typeof l === 'number' && typeof r === 'number') return l / r;
          if (l instanceof Vec && typeof r === 'number') return l.mul(1 / r);
          break;
        case '%':
          if (typeof l === 'number' && typeof r === 'number') { if (r === 0) throw new FizzError('You can\'t use % with zero.', e.line, e.col); return ((l % r) + r) % r; }
          break;
        case '^':
          if (typeof l === 'number' && typeof r === 'number') return Math.pow(l, r);
          break;
        case '==': return equals(l, r);
        case '!=': return !equals(l, r);
        case '<': case '>': case '<=': case '>=': {
          let a = l, b = r;
          if (typeof a === 'string' && typeof b === 'number' && a.trim() !== '' && !isNaN(+a)) a = +a;
          if (typeof b === 'string' && typeof a === 'number' && b.trim() !== '' && !isNaN(+b)) b = +b;
          if ((typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string')) {
            if (op === '<') return a < b; if (op === '>') return a > b; if (op === '<=') return a <= b; return a >= b;
          }
          break;
        }
        case 'in': case 'notin': {
          let res;
          if (Array.isArray(r)) res = r.some(x => equals(x, l));
          else if (typeof r === 'string') res = r.toLowerCase().includes(toText(l).toLowerCase());
          else if (r === null || r === undefined) res = false;
          else throw new FizzError(`\`in\` needs a list or some text after it, not ${typeName(r)}.`, e.line, e.col);
          return op === 'in' ? res : !res;
        }
        default: break;
      }
      // Something didn't fit — explain it kindly.
      const nl = (l === null || l === undefined), nr = (r === null || r === undefined);
      if (nl || nr) {
        const which = nl ? ln : rn;
        const name = which && which.type === 'Ident' ? `\`${which.name}\`` : (which ? describeNode(which) : 'one side');
        throw new FizzError(`${name} is nothing here, so it can't be used with "${op}".`, e.line, e.col, which && which.type === 'Ident' ? `Give \`${which.name}\` a value first, for example at the top of your script: ${which.name} = 0` : 'Check that every part has a value.');
      }
      const opWord = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '%': 'use % with', '^': 'use ^ with', '<': 'compare', '>': 'compare', '<=': 'compare', '>=': 'compare' }[op] || 'combine';
      throw new FizzError(`You can't ${opWord} ${typeName(l)} and ${typeName(r)}.`, e.line, e.col, typeof l === 'string' || typeof r === 'string' ? 'To turn text into a number, use number("12").' : '');
    }

    lookup(name, ctx, node) {
      const sc = ctx.scope.find(name);
      if (sc) return sc.vars.get(name);
      const inst = ctx.inst;
      if (name === 'me' || name === 'self' || name === 'this') return inst.obj || null;
      if (inst.globalNames.has(name) && this.globals.has(name)) return this.globals.get(name);
      if (inst.vars.has(name)) return inst.vars.get(name);
      if (this.globals.has(name)) return this.globals.get(name);
      const env = this.env;
      if (name === 'other' || name === 'key' || name === 'data') return null;
      if (BARE_PROPS.has(name) && inst.obj && env.getMember) {
        const v = env.getMember(inst.obj, name, ctx);
        if (v !== NOT_FOUND) return v;
      }
      if (name === 'pi' || name === 'PI') return Math.PI;
      if (env.builtinValue) {
        const v = env.builtinValue(name, ctx);
        if (v !== NOT_FOUND && v !== undefined) return v;
      }
      if (env.findByName) {
        const o = env.findByName(name, true);
        if (o) return o;
      }
      // Helpful error
      const cands = [];
      let s = ctx.scope; while (s) { for (const k of s.vars.keys()) cands.push(k); s = s.parent; }
      for (const k of inst.vars.keys()) cands.push(k);
      for (const k of this.globals.keys()) cands.push(k);
      BARE_PROPS.forEach(k => cands.push(k));
      ['delta', 'time', 'player', 'camera', 'mouseX', 'mouseY', 'me'].forEach(k => cands.push(k));
      if (env.objectNames) for (const k of env.objectNames()) cands.push(k);
      const sug = suggest(name, cands);
      if (this.findCommand(name) || FUNCS[name.toLowerCase()] || ctx.inst.program.functions[name]) {
        throw new FizzError(`\`${name}\` is a command, so it needs brackets when used like a value.`, node.line, node.col, `Example: ${name}()`);
      }
      let hint = sug ? `Did you mean \`${sug}\`?` : `Give it a value first, like: ${name} = 0`;
      if (sug && sug.toLowerCase() === name.toLowerCase()) hint = `Did you mean \`${sug}\`? Capital letters matter in names.`;
      throw new FizzError(`I don't know what \`${name}\` is.`, node.line, node.col, hint);
    }

    member(base, name, node, ctx) {
      if (base === null || base === undefined) {
        throw new FizzError(`${describeNode(node.obj)} is nothing, so it has no \`${name}\`.`, node.line, node.col, nothingHint(node.obj));
      }
      if (isObj(base)) {
        const scripts = this.env.scriptsOf ? this.env.scriptsOf(base) : [];
        for (const si of scripts) if (si.vars.has(name)) return si.vars.get(name);
        for (const si of scripts) if (si.globalNames.has(name)) return this.globals.get(name);
        const v = this.env.getMember ? this.env.getMember(base, name, ctx) : NOT_FOUND;
        if (v !== NOT_FOUND) return v;
        const names = (this.env.memberNames ? this.env.memberNames(base) : []);
        for (const si of scripts) for (const k of si.vars.keys()) names.push(k);
        const s = suggest(name, names);
        throw new FizzError(`\`${base.name}\` doesn't have anything called \`${name}\`.`, node.line, node.col, s ? `Did you mean \`${s}\`?` : '');
      }
      const k = name.toLowerCase();
      if (isRecord(base)) return Object.prototype.hasOwnProperty.call(base, name) ? base[name] : null;
      if (base instanceof Vec) {
        if (k === 'x' || k === 'y' || k === 'z') return base[k];
        if (k === 'length') return base.length;
        if (k === 'normalized' || k === 'direction') return base.normalized();
        if (k === 'flat') return new Vec(base.x, 0, base.z);
        throw new FizzError(`Positions have x, y and z, not \`${name}\`.`, node.line, node.col);
      }
      if (Array.isArray(base)) {
        if (k === 'length' || k === 'count' || k === 'size') return base.length;
        if (k === 'first') return base.length ? base[0] : null;
        if (k === 'last') return base.length ? base[base.length - 1] : null;
        if (k === 'isempty' || k === 'empty') return base.length === 0;
        if (k === 'random') return base.length ? base[Math.floor(Math.random() * base.length)] : null;
        throw new FizzError(`Lists don't have \`${name}\`.`, node.line, node.col, 'Lists have: length, first, last, isEmpty');
      }
      if (typeof base === 'string') {
        if (k === 'length') return base.length;
        if (k === 'upper') return base.toUpperCase();
        if (k === 'lower') return base.toLowerCase();
        throw new FizzError(`Text doesn't have \`${name}\`.`, node.line, node.col);
      }
      throw new FizzError(`${typeName(base)[0].toUpperCase() + typeName(base).slice(1)} doesn't have \`${name}\`.`, node.line, node.col);
    }
  }

  function describeNode(n) {
    if (!n) return 'This';
    switch (n.type) {
      case 'Ident': return '`' + n.name + '`';
      case 'Member': return '`' + describeNode(n.obj).replace(/`/g, '') + '.' + n.name + '`';
      case 'Call': return '`' + describeNode(n.callee).replace(/`/g, '') + '(...)`';
      case 'Index': return '`' + describeNode(n.obj).replace(/`/g, '') + '[...]`';
      default: return 'This';
    }
  }
  function nothingHint(n) {
    if (n && n.type === 'Call' && n.callee.type === 'Ident' && /^(find|closest)$/i.test(n.callee.name)) return 'Nothing in your scene matched that name. Check the spelling (and capital letters) of the object\'s name in the Hierarchy.';
    if (n && n.type === 'Ident' && n.name === 'other') return '`other` only has a value inside `when touch`, `when leave` and `when clicked` blocks.';
    if (n && n.type === 'Ident') return `\`${n.name}\` hasn't been given a value yet, or the object it pointed to was destroyed.`;
    return '';
  }

  function coerceOverride(v, def) {
    if (def instanceof Vec && Array.isArray(v)) return new Vec(v[0], v[1], v[2]);
    if (typeof def === 'number') { const x = parseFloat(v); return isNaN(x) ? def : x; }
    if (typeof def === 'boolean') return v === true || v === 'true';
    if (typeof def === 'string') return String(v);
    return v;
  }

  /* ------------------------------------------------------------------ *
   * Tools for the editor: checking code, finding settings for the Inspector
   * ------------------------------------------------------------------ */
  const COLOR_NAMES = new Set(['red', 'green', 'blue', 'yellow', 'orange', 'purple', 'pink', 'white', 'black', 'gray', 'grey', 'brown', 'cyan', 'magenta', 'lime', 'gold', 'silver', 'navy', 'teal', 'violet', 'indigo', 'crimson', 'coral', 'salmon', 'turquoise', 'skyblue', 'hotpink']);
  function isColorText(s) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) || COLOR_NAMES.has(String(s).toLowerCase()); }

  function literalInfo(e) {
    if (!e) return null;
    if (e.type === 'Num') return { kind: 'number', value: e.v };
    if (e.type === 'Unary' && e.op === '-' && e.arg.type === 'Num') return { kind: 'number', value: -e.arg.v };
    if (e.type === 'Str') return { kind: isColorText(e.v) && /^#/.test(e.v) ? 'color' : 'text', value: e.v };
    if (e.type === 'Bool') return { kind: 'bool', value: e.v };
    if (e.type === 'VecLit') {
      const xs = [e.x, e.y, e.z].map(literalInfo);
      if (xs.every(x => x && x.kind === 'number')) return { kind: 'vector', value: xs.map(x => x.value) };
    }
    return null;
  }

  /** The settings at the top of a script, shown as fields in the Inspector. */
  function extractProps(code) {
    let prog;
    try { prog = parse(code); } catch (e) { return { props: [], error: e }; }
    const props = [];
    for (const p of prog.props) {
      const info = literalInfo(p.expr);
      if (info) props.push({ name: p.name, kind: info.kind, value: info.value, line: p.line });
    }
    return { props, globals: prog.globals.map(g => g.name), functions: Object.keys(prog.functions) };
  }

  /** Check code without running it. Returns the first error and a few friendly warnings. */
  function check(code, opts) {
    opts = opts || {};
    let prog;
    try { prog = parse(code); }
    catch (e) { if (e && e.fizz) return { ok: false, error: e, warnings: [] }; throw e; }
    const warnings = [];
    const known = new Set(Object.keys(FUNCS));
    const knownNice = Object.keys(FUNCS).map(k => FUNCS[k].name).concat(opts.commands || [], Object.keys(prog.functions));
    (opts.commands || []).forEach(n => known.add(String(n).toLowerCase()));
    Object.keys(prog.functions).forEach(n => known.add(n.toLowerCase()));
    Object.keys(prog.classes || {}).forEach(n => known.add(n.toLowerCase()));
    (opts.functions || []).forEach(n => known.add(String(n).toLowerCase()));
    const assigned = new Set(['me', 'self', 'this', 'pi', 'PI']);
    prog.props.forEach(p => assigned.add(p.name));
    prog.globals.forEach(g => assigned.add(g.name));
    (opts.globals || []).forEach(n => assigned.add(n));
    (opts.values || []).forEach(n => assigned.add(n));
    (opts.objects || []).forEach(n => assigned.add(n));
    BARE_PROPS.forEach(n => assigned.add(n));
    const walkAssign = (stmts) => {
      for (const s of stmts || []) {
        if (s.type === 'Assign' && s.target.type === 'Ident') assigned.add(s.target.name);
        if (s.type === 'GlobalDecl') s.names.forEach(g => assigned.add(g.name));
        if (s.type === 'ForEach' || s.type === 'ForRange') assigned.add(s.name);
        ['body', 'elseBody'].forEach(k => s[k] && walkAssign(s[k]));
        if (s.elifs) s.elifs.forEach(ei => walkAssign(ei.body));
      }
    };
    const allBodies = [];
    prog.events.forEach(e => allBodies.push({ body: e.body, locals: e.name === 'touch' || e.name === 'leave' || e.name === 'clicked' ? ['other'] : (e.name === 'keypressed' || e.name === 'keyreleased' ? ['key'] : (e.name === 'message' ? ['data'] : [])) }));
    prog.everys.forEach(e => allBodies.push({ body: e.body, locals: [] }));
    Object.values(prog.functions).forEach(f => allBodies.push({ body: f.body, locals: f.params }));
    allBodies.forEach(b => walkAssign(b.body));
    const seen = new Set();
    const warn = (msg, node, hint) => { const k = msg + node.line; if (seen.has(k) || warnings.length > 6) return; seen.add(k); warnings.push(new FizzError(msg, node.line, node.col || 1, hint)); };
    const visitExpr = (e, locals) => {
      if (!e || typeof e !== 'object') return;
      switch (e.type) {
        case 'Ident':
          if (!locals.has(e.name) && !assigned.has(e.name) && !known.has(e.name.toLowerCase()) && !(opts.values || []).includes(e.name)) {
            const s = suggest(e.name, [...assigned, ...locals]);
            warn(`\`${e.name}\` is never given a value in this script.`, e, s ? `Did you mean \`${s}\`?` : 'If it belongs to another object, use that object\'s name, like Player.' + e.name);
          }
          return;
        case 'Call':
          if (e.callee.type === 'Ident') {
            if (!known.has(e.callee.name.toLowerCase())) {
              const s = suggest(e.callee.name, knownNice);
              warn(`I don't know a command called \`${e.callee.name}\`.`, e, s ? `Did you mean \`${s}\`?` : '');
            }
          } else visitExpr(e.callee, locals);
          e.args.forEach(a => visitExpr(a, locals));
          return;
        case 'Member': visitExpr(e.obj, locals); return;
        case 'Index': visitExpr(e.obj, locals); visitExpr(e.index, locals); return;
        case 'Binary': case 'Logical': visitExpr(e.left, locals); visitExpr(e.right, locals); return;
        case 'Unary': visitExpr(e.arg, locals); return;
        case 'List': e.items.forEach(i => visitExpr(i, locals)); return;
        case 'VecLit': visitExpr(e.x, locals); visitExpr(e.y, locals); visitExpr(e.z, locals); return;
        case 'Template': e.parts.forEach(p => typeof p !== 'string' && visitExpr(p, locals)); return;
        default: return;
      }
    };
    const visit = (stmts, locals) => {
      for (const s of stmts || []) {
        switch (s.type) {
          case 'Assign': if (s.target.type !== 'Ident') visitExpr(s.target, locals); visitExpr(s.expr, locals); break;
          case 'Command': case 'ExprStmt': {
            const callee = s.type === 'Command' ? s.callee : (s.expr.type === 'Call' ? s.expr.callee : s.expr);
            const args = s.type === 'Command' ? s.args : (s.expr.type === 'Call' ? s.expr.args : []);
            if (callee.type === 'Ident') {
              if (!known.has(callee.name.toLowerCase())) {
                const s2 = suggest(callee.name, knownNice);
                warn(`I don't know a command called \`${callee.name}\`.`, s, s2 ? `Did you mean \`${s2}\`?` : 'Check the spelling, or look it up in the cheat sheet.');
              }
            } else visitExpr(callee, locals);
            args.forEach(a => visitExpr(a, locals));
            break;
          }
          case 'If': visitExpr(s.cond, locals); visit(s.body, locals); s.elifs.forEach(ei => { visitExpr(ei.cond, locals); visit(ei.body, locals); }); if (s.elseBody) visit(s.elseBody, locals); break;
          case 'While': case 'RepeatUntil': visitExpr(s.cond, locals); visit(s.body, locals); break;
          case 'RepeatN': visitExpr(s.count, locals); visit(s.body, locals); break;
          case 'Forever': visit(s.body, locals); break;
          case 'ForEach': visitExpr(s.iter, locals); visit(s.body, new Set([...locals, s.name])); break;
          case 'ForRange': visitExpr(s.from, locals); visitExpr(s.to, locals); visit(s.body, new Set([...locals, s.name])); break;
          case 'Return': visitExpr(s.expr, locals); break;
          default: break;
        }
      }
    };
    for (const b of allBodies) visit(b.body, new Set(b.locals));
    return { ok: true, program: prog, warnings };
  }

  Fizz.Lang = {
    FizzError, Vec, NOT_FOUND, WaitRequest, VM, ScriptInstance, Scope,
    tokenize, parse, check, extractProps, suggest, editDistance,
    toText, typeName, truthy, equals, fmtNum, isObj, normalizeKey, sameText,
    argNum, argText, isColorText, FUNCS, BARE_PROPS
  };
  return Fizz.Lang;
}

root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'lang', fn: FizzLangModule });
FizzLangModule(root.Fizz);
if (typeof module !== 'undefined' && module.exports) module.exports = root.Fizz;
})(typeof window !== 'undefined' ? window : globalThis);
