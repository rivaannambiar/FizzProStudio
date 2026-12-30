/*!
 * Fizz Studio — kit 15:
 *  - 🐒 Smarter Test Monkey: reads the game's scripts to work out what WINS the game (and what has to happen first),
 *    then plans the steps; climbs up to high places with a stepping-stone parkour planner.
 *  - 📺 Livestream mode (just for fun): a fake stream overlay with viewers, a chat that reacts to what you do,
 *    a webcam or avatar facecam, and makeChatSay / chatSay from code. Uses the game's own AI key if it has one.
 */
(function (root) {
'use strict';
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit15', fn: FizzKit15Module });
FizzKit15Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);

function FizzKit15Module(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  if (!K || !L || K.k15) return; K.k15 = true;
  const T = () => Fizz.THREE || (Fizz.libs && Fizz.libs.THREE) || window.THREE;
  const K3 = Fizz.Kit3 || (Fizz.Kit3 = {});

  /* =====================================================================
   * 🐒 THE MONKEY BRAIN: read the scripts, find the way to WIN
   * ===================================================================== */
  /** every handler in every script on every object: { o, trig, arg, body, vars } */
  function handlers(rt) {
    const out = [], fns = new Map();
    for (const o of rt.objects) {
      if (o.destroyed || !o.data) continue;
      for (const c of o.data.components || []) {
        if (c.type !== 'Script') continue;
        const sc = (rt.project.scripts || []).find(x => x.id === c.script); if (!sc) continue;
        const lines = String(sc.code || '').split('\n'), vars = {};
        let cur = null;
        for (const raw of lines) {
          const line = raw.replace(/#.*$/, '');
          if (!cur) {
            const m = line.match(/^(when|every|function)\s+(.*)$/);
            if (m) { cur = { o, kind: m[1], head: m[2].trim(), body: [] }; continue; }
            const v = line.match(/^(?:global\s+)?(\w+)\s*=\s*"([^"]*)"\s*$/); if (v) vars[v[1]] = v[2];
            continue;
          }
          if (/^end\s*$/.test(line)) { finish(cur); cur = null; continue; }
          cur.body.push(line);
        }
        if (cur) finish(cur);
        for (const k of Object.keys(c.vars || {})) if (typeof c.vars[k] === 'string') vars[k] = c.vars[k];
        function finish(h) {
          h.vars = vars; h.text = h.body.join('\n');
          if (h.kind === 'function') { const fm = h.head.match(/^(\w+)/); if (fm) fns.set(h.o.id + ':' + fm[1].toLowerCase(), h); return; }
          let trig = 'other', arg = '';
          const hd = h.head;
          let m;
          if ((m = hd.match(/^touch\s+"([^"]+)"/i))) { trig = 'touch'; arg = m[1]; }
          else if (/^(interact|used|use)\b/i.test(hd)) trig = 'interact';
          else if ((m = hd.match(/^message\s+"([^"]+)"/i))) { trig = 'message'; arg = m[1]; }
          else if (/^(clicked|tapped|click|tap)\b/i.test(hd)) trig = 'tap';
          else if (/^start\b/i.test(hd)) trig = 'start';
          else if (h.kind === 'every') trig = 'every';
          h.trig = trig; h.arg = arg; out.push(h);
        }
      }
    }
    // pull function bodies into the handlers that call them (one level deep is plenty)
    for (const h of out) { let extra = ''; for (const [key, f] of fns) { const name = key.slice(key.indexOf(':') + 1); if (f.o === h.o && new RegExp('\\b' + name + '\\s*\\(', 'i').test(h.text)) extra += '\n' + f.text; } h.full = h.text + extra; }
    return out;
  }
  const wins = h => /^\s*win\b/m.test(h.full);
  const broadcastsOf = h => { const out = []; for (const m of h.full.matchAll(/broadcast\s+(?:"([^"]+)"|(\w+))/g)) { const v = m[1] || h.vars[m[2]]; if (v) out.push(v.toLowerCase()); } return out; };
  const assignsOf = h => { const out = new Set(); for (const m of h.full.matchAll(/^\s*(\w+)\s*(?:=\s*\1\s*[+-]|\+=|-=)/gm)) out.add(m[1].toLowerCase()); for (const m of h.full.matchAll(/^\s*(\w+)\s*=\s*(yes|true|no|false)\b/gm)) out.add(m[1].toLowerCase()); return out; };
  const conditionVars = h => { const out = new Set(); for (const m of h.full.matchAll(/^\s*(?:if|elif|while)\s+(.*)$/gm)) for (const w of m[1].matchAll(/\b([a-zA-Z_]\w*)\b/g)) out.add(w[1].toLowerCase()); for (const k of ['and', 'or', 'not', 'is', 'yes', 'no', 'true', 'false', 'nothing', 'player', 'time', 'has', 'count', 'distanceto', 'touching']) out.delete(k); return out; };
  const visible = o => o && !o.destroyed && o.node && o.node.visible !== false && o.visibleFlag !== false;

  /** Work out the steps to win: [{ o, goal: 'item'|'use'|'touch'|'keypad'|'tap'|'door', code, why }] */
  /** the if/elif/while conditions that must be true for the first line matching rx to run (null: line not found) */
  function guards(h, rx) {
    const stack = [], exits = [];
    for (const raw of h.full.split('\n')) {
      const line = raw.replace(/#.*$/, ''); if (!line.trim()) continue;
      const ind = line.match(/^\s*/)[0].replace(/\t/g, '    ').length, t = line.trim();
      if (/^end\b/.test(t)) { while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop(); continue; }
      let m;
      if ((m = t.match(/^elif\s+(.*)$/))) { while (stack.length && stack[stack.length - 1].ind > ind) stack.pop(); if (stack.length && stack[stack.length - 1].ind === ind) stack[stack.length - 1].cond = m[1]; continue; }
      if (/^else\b/.test(t)) { while (stack.length && stack[stack.length - 1].ind > ind) stack.pop(); if (stack.length && stack[stack.length - 1].ind === ind) stack[stack.length - 1].cond = null; continue; }
      while (stack.length && stack[stack.length - 1].ind >= ind) stack.pop();
      if ((m = t.match(/^(?:if|while)\s+(.*)$/))) { stack.push({ ind, cond: m[1] }); continue; }
      if (/^return\b/.test(t) && stack.length) { for (const x of stack) if (x.cond) exits.push(x.cond); continue; }
      if (rx.test(t)) return stack.map(x => x.cond).filter(Boolean).concat(exits);
    }
    return null;
  }
  const NOTVARS = new Set(['and', 'or', 'not', 'is', 'yes', 'no', 'true', 'false', 'nothing', 'null', 'player', 'me', 'other', 'time', 'has', 'count', 'distanceto', 'touching', 'random', 'len', 'floor', 'round', 'abs', 'chance']);
  const varsIn = conds => { const out = new Set(); for (const c of conds) for (const w of c.replace(/"[^"]*"/g, '').matchAll(/\b([a-zA-Z_]\w*)\b(?!\s*\()/g)) { const v = w[1].toLowerCase(); if (!NOTVARS.has(v) && !/^\d/.test(v)) out.add(v); } return out; };
  const escRx = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Work out the steps to win (or lose): [{ o, goal: 'item'|'use'|'touch'|'keypad'|'tap'|'door', code, why, final }] */
  K3.plan = function (rt, want) {
    want = want === 'lose' ? 'lose' : 'win';
    const k = rt.k3 = rt.k3 || {};
    k.planCache = k.planCache || {};
    const cached = k.planCache[want]; if (cached && rt.time - cached.t < 2) return cached.steps;
    const H = handlers(rt), steps = [], seen = new Set(), endRx = new RegExp('^' + want + '\\b');
    const comps = []; for (const e of rt.kit.entries) if (visible(e.o)) comps.push(e);
    const pp = rt.player ? rt.posOf(rt.player) : null;
    const add = (o, goal, why, x) => { if (!o || !visible(o)) return; { const qy = rt.posOf(o).y; if (pp && (qy > pp.y + 60 || qy < pp.y - 30)) return; } const key = goal + ':' + o.id; if (seen.has(key)) return; seen.add(key); steps.push(Object.assign({ o, goal, why }, x || {})); };
    const itemNamed = name => comps.find(e => e.c.type === 'Item' && L.sameText(e.c.name || e.o.name, name));
    const hidden = o => { const q = rt.posOf(o); return pp && (q.y < pp.y - 30 || q.y > pp.y + 60); };
    const reveal = (o, depth) => {
      // "SilverKey.goTo DrawerSpot.position", "MemoryChip.glideTo …", "show X": do whatever runs that line
      const nm = escRx(String(o.name || '').replace(/\s+/g, '')), rx = new RegExp('^(' + nm + '\\.(goTo|glideTo|position|y|show|visible)|show\\s+' + nm + ')\\b', 'i');
      for (const h of H) if (rx.test(h.full.split('\n').map(x => x.trim()).find(x => rx.test(x)) || '')) { if (K3.log && !k.planLogged) K3.log(rt, '🧠 "' + o.name + '" is hidden away: "' + h.o.name + '" brings it out'); satisfyHandler(h, depth + 1, rx); }
    };
    const satisfyItem = (name, depth, why) => { const it = itemNamed(name); if (!it) return; if (hidden(it.o)) reveal(it.o, depth); add(it.o, 'item', why || 'needs the ' + name); };
    const satisfyMessage = (msg, depth) => {
      if (depth > 7) return; msg = msg.toLowerCase();
      // 1. parts that send this message
      for (const e of comps) {
        const m = String(e.c.message || '').toLowerCase(); if (!m || m !== msg) continue;
        const t = e.c.type;
        if (t === 'Item') add(e.o, 'item', 'sends "' + msg + '"');
        else if (t === 'ItemLock') { satisfyItem(e.c.item, depth + 1, 'the ' + e.o.name + ' needs it'); add(e.o, 'use', 'sends "' + msg + '"'); }
        else if (t === 'Keypad') add(e.o, 'keypad', 'sends "' + msg + '"', { code: String(e.c.code || '') });
        else if (t === 'PressurePlate') add(e.o, e.c.who === 'objects' ? 'plate' : 'touch', e.c.who === 'objects' ? 'needs a box on it to send "' + msg + '"' : 'step on it: sends "' + msg + '"');
        else if (e.spec && e.spec.interact) add(e.o, 'use', 'sends "' + msg + '"');
        else add(e.o, 'touch', 'sends "' + msg + '"');
      }
      // 2. scripts that broadcast it
      const rx = new RegExp('^broadcast\\s+"' + escRx(msg) + '"', 'i');
      for (const h of H) if (broadcastsOf(h).includes(msg)) satisfyHandler(h, depth + 1, rx);
    };
    const satisfyVars = (vars, depth, self) => {
      for (const v of vars) for (const h of H) { if (h === self || !assignsOf(h).has(v)) continue; satisfyHandler(h, depth + 1, new RegExp('^' + escRx(v) + '\\s*(=|\\+=|-=)', 'i')); }
    };
    const busy = new Set();
    function satisfyHandler(h, depth, rx, final) {
      if (depth > 7 || busy.has(h)) return; busy.add(h);
      // first the things that must be true for that line to run ("if has('Key')", "if pages >= 7"), so they're done before it
      const g = rx ? guards(h, rx) || [] : [];
      for (const c of g) for (const m of c.matchAll(/has\(\s*"([^"]+)"\s*\)/g)) satisfyItem(m[1], depth + 1);
      const gv = varsIn(g); if (gv.size) satisfyVars(gv, depth, h);
      if (h.trig === 'touch' && /player/i.test(h.arg)) add(h.o, 'touch', 'its script does something when you touch it', { final, guarded: g.length });
      else if (h.trig === 'interact') add(h.o, 'use', 'its script runs when you press E', { final, guarded: g.length });
      else if (h.trig === 'tap') add(h.o, 'tap', 'its script runs when you tap it', { final, guarded: g.length });
      else if (h.trig === 'message') satisfyMessage(h.arg, depth);
      busy.delete(h);
    }
    const enders = H.filter(h => new RegExp('^\\s*' + want + '\\b', 'm').test(h.full));
    // things in the way: a gate/door/wall near the goal whose script moves, hides or destroys it ("when message "open gate" → glideTo …")
    const OPENS = /^\s*(glideTo|moveTo|slideTo|destroy|hide|fadeOut|open|disable|setVisible|setComponent|move)\b|\.(visible|solid|y)\s*=|collider\s*(off|=\s*(no|false))/m;
    const OPENL = /^(glideTo|moveTo|slideTo|destroy|hide|fadeOut|open|disable|setVisible|setComponent|move)\b|\.(visible|solid|y)\s*=|collider\s*(off|=\s*(no|false))/;
    for (const h of enders) {
      if (want === 'win') {
        const wp = rt.posOf(h.o);
        for (const g of H) {
          if (g === h || g.trig === 'touch' || !OPENS.test(g.full) || enders.includes(g)) continue;
          const gp = rt.posOf(g.o), near = Math.hypot(gp.x - wp.x, gp.z - wp.z) < 25, named = /gate|door|barrier|wall|bars|block|lock|fence|exit|vault/i.test(g.o.name || '');
          if (near && named && g.o !== h.o) { if (K3.log && !k.planLogged) K3.log(rt, '🧠 "' + g.o.name + '" is in the way of "' + h.o.name + '": working out how to open it'); satisfyHandler(g, 1, OPENL); }
        }
      }
      if (want === 'win' && pp) {
        const wp = rt.posOf(h.o);
        if (wp.y > pp.y + 3) for (const g of H) {
          if (g === h) continue;
          for (const m of g.full.matchAll(/^\s*Player\.goTo\s+(\w+)/gm)) {
            const spot = rt.objects.find(o => (o.name || '').replace(/\s+/g, '') === m[1]); if (!spot) continue;
            const sp = rt.posOf(spot); if (Math.hypot(sp.x - wp.x, sp.z - wp.z) > 10 || Math.abs(sp.y - wp.y) > 4) continue;
            if (K3.log && !k.planLogged) K3.log(rt, '🧠 "' + g.o.name + '" takes you up to "' + h.o.name + '"');
            satisfyHandler(g, 1, new RegExp('^Player\\.goTo\\s+' + escRx(m[1])));
          }
        }
      }
      satisfyHandler(h, 0, endRx, true);
    }
    k.planLogged = true;
    // locked doors whose key is lying around: get the key, open the door
    if (want === 'win') for (const e of comps) {
      if (e.c.type !== 'Door' || !e.st || !e.st.locked) continue;
      if (e.c.key && itemNamed(e.c.key)) { const it = itemNamed(e.c.key); if (hidden(it.o)) reveal(it.o, 1); add(it.o, 'item', 'opens the ' + e.o.name, { extra: true }); add(e.o, 'door', 'locked with the ' + e.c.key, { extra: true }); continue; }
      const pad = comps.find(x => x.c.type === 'Keypad' && /door/i.test(x.c.success || '') && L.sameText(x.c.target || '', e.o.name));
      if (pad) add(pad.o, 'keypad', 'unlocks the ' + e.o.name, { code: String(pad.c.code || ''), extra: true });
    }
    k.planCache[want] = { t: rt.time, steps };
    return steps;
  };
  /** things that make you lose, or send you back, when you touch them (janitors, cheat zones…) */
  K3.dangers = function (rt) {
    const k = rt.k3 = rt.k3 || {}; if (k.dangerCache && rt.time - k.dangerCache.t < 3) return k.dangerCache;
    const out = { all: [], chasers: [] };
    for (const h of handlers(rt)) {
      if (h.trig !== 'touch' || !/player/i.test(h.arg) || !visible(h.o)) continue;
      if (/^\s*lose\b|Player\.position\s*=|^\s*restart\b/m.test(h.full) && !out.all.includes(h.o)) { out.all.push(h.o); if (movers(rt).has(h.o)) out.chasers.push(h.o); }
    }
    out.t = rt.time; k.dangerCache = out; return out;
  };
  /** which planned step to do next (nearest one that isn't done yet) */
  /** 🧩 everything useful you can do in this level right now (picked up keys open doors, items go in locks, codes in keypads…) */
  K3.actions = function (rt) {
    const k = rt.k3 = rt.k3 || {}; if (k.actCache && rt.time - k.actCache.t < 1.5) return k.actCache.list;
    const H = handlers(rt), list = [], pp = rt.player ? rt.posOf(rt.player) : null;
    const ok = o => { if (!o || !visible(o)) return false; const qy = rt.posOf(o).y; return !pp || (qy < pp.y + 60 && qy > pp.y - 30); };
    const inv = K.inv ? K.inv(rt) : null, has = n => !!(inv && inv.items.some(x => L.sameText(x.name, n)));
    // which messages does the game listen for? which items does it ask about?
    const heard = new Set(), wanted = new Set();
    for (const h of H) { if (h.trig === 'message' && h.arg) heard.add(h.arg.toLowerCase()); for (const m of h.full.matchAll(/(?:has|take|count)\(\s*"([^"]+)"/g)) wanted.add(m[1].toLowerCase()); }
    const ents = rt.kit.entries.filter(e => ok(e.o) && !e.off);
    const lockNeeds = new Set();
    for (const e of ents) { if (e.c.type === 'ItemLock' && e.c.item) lockNeeds.add(String(e.c.item).toLowerCase()); if (e.c.type === 'Door' && e.c.key && e.st && e.st.locked) lockNeeds.add(String(e.c.key).toLowerCase()); }
    const push = (o, goal, cls, why, x) => list.push(Object.assign({ o, goal, cls, why }, x || {}));
    for (const e of ents) {
      const c = e.c, t = c.type, msg = String(c.message || '').toLowerCase();
      if (t === 'Item') { const n = String(c.name || e.o.name).toLowerCase(); if (lockNeeds.has(n)) push(e.o, 'item', 1, 'opens something (' + (c.name || e.o.name) + ')'); else if (wanted.has(n) || (msg && heard.has(msg))) push(e.o, 'item', 2.5, 'is used somewhere (' + (c.name || e.o.name) + ')'); else push(e.o, 'item', 3, 'might be useful'); }
      else if (t === 'ItemLock' && !(e.st && e.st.done) && c.item) push(e.o, 'use', has(c.item) ? 0.5 : 2.5, has(c.item) ? 'takes the ' + c.item + ' (got it!)' : 'needs the ' + c.item, { needs: c.item });
      else if (t === 'Door' && e.st && e.st.locked && c.key && has(c.key)) push(e.o, 'door', 0.5, 'opens with the ' + c.key + ' (got it!)');
      else if (t === 'Keypad' && c.code && !(e.st && e.st.done)) push(e.o, 'keypad', 1, 'opens with code ' + c.code, { code: String(c.code) });
      else if (t === 'PressurePlate' && msg && heard.has(msg) && !(e.st && e.st.on)) push(e.o, c.who === 'objects' ? 'plate' : 'touch', 1, c.who === 'objects' ? 'needs a box on it' : 'step on it');
      else if (t === 'Breakable' && msg && heard.has(msg) && !(e.st && e.st.broken)) push(e.o, 'use', 2, 'breaking it does something');
      else if ((t === 'Trigger' || t === 'TriggerZone') && msg && heard.has(msg)) push(e.o, 'touch', 1.5, 'tells the game "' + msg + '"');
    }
    // scripts: press-E things and touch zones that do something (and don't just catch you)
    const globals = new Set(); for (const sc of rt.project.scripts || []) for (const m of String(sc.code || '').matchAll(/^\s*global\s+(\w+)/gm)) globals.add(m[1].toLowerCase());
    const DOES0 = /^\s*(broadcast|give|win|open|unlock|show|setComponent|\w+\.(goTo|glideTo|glideBy))\b/m;
    const DOES = { test: t => DOES0.test(t) || [...t.matchAll(/^\s*(\w+)\s*(=|\+=|-=)/gm)].some(m => globals.has(m[1].toLowerCase()) && !/^\s*\w+\s*=\s*\1/.test(m[0])) };
    for (const h of H) {
      if (!ok(h.o) || h.trig === 'message' || h.trig === 'start' || h.trig === 'every' || h.trig === 'other') continue;
      if (h.trig === 'touch' && !/player/i.test(h.arg)) continue;
      if (/^\s*lose\b|Player\.(goTo|position)\s|CaughtSpot|^\s*restart\b/m.test(h.full)) continue;
      if (h.trig === 'touch' && movers(rt).has(h.o)) continue; // bumping into people (hall monitors, janitors…) is never the plan unless the code says so
      const bc = broadcastsOf(h), mine = h.vars && h.vars.message ? [String(h.vars.message).toLowerCase()] : [];
      const useful = bc.concat(mine).some(m => heard.has(m)) || DOES.test(h.full);
      if (!useful) continue;
      push(h.o, h.trig === 'touch' ? 'touch' : h.trig === 'tap' ? 'tap' : 'use', h.trig === 'touch' ? 1.5 : 2, 'its script does something', { script: true });
    }
    k.actCache = { t: rt.time, list }; return list;
  };
  /** which thing to do next: the plan to win first, useful things on the way, everything else when stuck */
  K3.planPick = function (rt, P, p, want) {
    const k = rt.k3 = rt.k3 || {};
    const done = k.doneAct = k.doneAct || new Map(), gen = k.gen || 0, now = rt.time;
    const fresh = o => !P.tried.has(o) || now - P.tried.get(o) > 20;
    const isDone = (s) => { if (s.goal === 'plate') { const pe = K.entry(s.o, 'PressurePlate'); return !!(pe && pe.st && pe.st.on); } const d = done.get(s.goal + ':' + s.o.id); if (d === undefined) return false; return !(s.script || s.goal === 'touch' || s.final) || d === gen; };
    const inv = K.inv ? K.inv(rt) : null, has = n => !!(inv && inv.items.some(x => L.sameText(x.name, n)));
    const doorOpen = s => { if (s.goal !== 'door') return false; const d = K.entry(s.o, 'Door'); if (!d || !d.st) return false; if (d.st.open || d.st.target === 1) return true; return d.st.locked && d.c.key && !has(d.c.key); };
    let steps = K3.plan(rt, want);
    if (want === 'lose') { const fin = steps.filter(s => s.final && visible(s.o)); const easy = fin.filter(s => !s.guarded); steps = easy.length ? easy : fin.length ? fin : steps; }
    let cands = steps.map((s, i) => Object.assign({}, s, { cls: s.extra ? 1 : 0, order: i }));
    if (want !== 'lose') { const seen = new Set(cands.map(s => s.goal + ':' + s.o.id)); for (const a of K3.actions(rt)) { const key = a.goal + ':' + a.o.id; if (!seen.has(key)) { seen.add(key); cands.push(Object.assign({ order: 999 }, a)); } } }
    cands = cands.filter(s => visible(s.o) && fresh(s.o) && !isDone(s) && !doorOpen(s));
    if (!cands.length) return null;
    // score: how important × how far (floors count extra; enemies nearby count a lot)
    const ch = K3.world ? K3.world(rt).chasers.filter(h => !h.destroyed).map(h => rt.posOf(h)) : [];
    const W = [0, 45, 65, 85]; // the plan to win comes first; side jobs only when they're close by or the plan is stuck
    let best = null, bd = Infinity;
    for (const s of cands) {
      const q = rt.posOf(s.o), dy = q.y - p.y;
      let d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(dy) * 4 + (dy > 1.6 ? 15 : 0);
      if (want !== 'lose') for (const c of ch) { const cd = Math.hypot(c.x - q.x, c.z - q.z); if (cd < 9 && Math.abs(c.y - q.y) < 2) d += (9 - cd) * 6; }
      const cls = Math.min(3, s.cls || 0); d += W[Math.floor(cls)] + (cls % 1) * 20;
      if (s.cls === 0 && s.order < 999) d += s.order * 0.5; // follow the plan's order a little
      if (s.script && done.has(s.goal + ':' + s.o.id)) d += 25;
      const fl = k.fails && k.fails.get(s.o.id); if (fl) d += Math.min(4, fl.n) * (fl.inv === invCount(rt) ? 40 : 12); // couldn't get there yet: other things first, but come back once something changed // unreachable so far: try other things first // tried it before: only again after something changed
      if (d < bd) { bd = d; best = s; }
    }
    if (best.goal === 'plate') { if (P.lastWhy !== best.o.id + 'plate' && K3.log) K3.log(rt, '🟥 "' + best.o.name + '" ' + best.why + ': bringing a box'); P.lastWhy = best.o.id + 'plate'; return { o: best.o, goal: 'plate', step: best }; }
    if (P.lastWhy !== best.o.id + best.goal) { P.lastWhy = best.o.id + best.goal; if (K3.log) K3.log(rt, (best.cls === 0 ? '🧠 Plan: "' : '🧩 Useful: "') + best.o.name + '" ' + best.why); }
    return { o: best.o, goal: best.goal === 'touch' ? 'goal' : best.goal === 'keypad' ? 'use' : best.goal, code: best.code, step: best };
  };
  /** 🧠 before starting: read the code, make the plan, show it */
  K3.think = function (rt, P) {
    const k = rt.k3 = rt.k3 || {}; k.planCache = {}; k.actCache = null;
    let steps = []; try { steps = K3.plan(rt, P.mode === 'lose' ? 'lose' : 'win'); } catch (e) { if (K3.log) K3.log(rt, '⚠️ Test Monkey brain error: ' + e.message); }
    const main = steps.filter(s => !s.extra);
    if (K3.log) { K3.log(rt, '🧠 Read your code. Plan to ' + (P.mode === 'lose' ? 'lose' : 'win') + ' (' + main.length + ' steps):'); main.slice(0, 14).forEach((s, i) => K3.log(rt, '   ' + (i + 1) + '. ' + ({ item: 'get', use: 'use', touch: 'go to', keypad: 'type the code at', door: 'open', plate: 'put a box on', tap: 'tap' }[s.goal] || s.goal) + ' "' + s.o.name + '"' + (s.code ? ' (' + s.code + ')' : ''))); if (main.length > 14) K3.log(rt, '   …and ' + (main.length - 14) + ' more'); }
    if (rt.kit && rt.kit.ui) {
      const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);background:#000c;color:#fff;font:800 18px Nunito,sans-serif;padding:14px 22px;border-radius:14px;z-index:80;text-align:center;pointer-events:none';
      el.textContent = '🐒🧠 Test Monkey is reading your code and making a plan…'; const sub = document.createElement('div'); sub.style.cssText = 'font-size:13px;font-weight:700;opacity:.8;margin-top:6px'; sub.textContent = main.length ? main.length + ' steps to ' + (P.mode === 'lose' ? 'lose' : 'win') + ' found' : 'no clear plan: it will explore'; el.appendChild(sub);
      rt.kit.ui.appendChild(el); setTimeout(() => el.remove(), 1600);
    }
  };
  /** how often each thing was tried without luck (unreachable things sink down the list) */
  K3.noteTry = function (rt, o, P) { const k = rt.k3 = rt.k3 || {}; k.fails = k.fails || new Map(); const done = P && P.step && P.step.goal === 'item' ? !visible(o) : false; if (!done) { const f = k.fails.get(o.id) || { n: 0, inv: -1 }; f.n++; f.inv = invCount(rt); k.fails.set(o.id, f); } };
  const invCount = rt => { const inv = K.inv ? K.inv(rt) : null; return inv ? inv.items.reduce((a, x) => a + (x.count || 1), 0) : 0; };
  /** remember what's been done (scripts and zones may be worth redoing after the game changes) */
  K3.markDone = function (rt, step) { const k = rt.k3 = rt.k3 || {}; (k.doneAct = k.doneAct || new Map()).set(step.goal + ':' + step.o.id, k.gen || 0); };

  /* ---------- 🧗 parkour: hop from box to box to reach high places */
  /** objects whose scripts make them walk around (janitors, students…) */
  function movers(rt) {
    const k = rt.k3 = rt.k3 || {}; if (k.movers && rt.time - k.moversT < 5) return k.movers;
    const set = new Set(), rx = /^\s*(wander|chase|patrol|follow|goTo|glideTo|moveTo|flee)\b/m;
    for (const o of rt.objects) for (const c of (o.data && o.data.components) || []) { if (c.type !== 'Script') continue; const sc = (rt.project.scripts || []).find(x => x.id === c.script); if (sc && rx.test(sc.code || '')) { set.add(o); break; } }
    k.movers = set; k.moversT = rt.time; return set;
  }
  const inXZ = (S, x, z, m) => x > S.min.x - m && x < S.max.x + m && z > S.min.z - m && z < S.max.z + m;
  K3.parkour = function (rt, P, p, feet, tp, c) {
    const jh = (c && c.jumpHeight) || 1.6, grounded = !c || c.grounded, runSpd = (c && c.runSpeed) || 9;
    const onLadder = rt.k5 && rt.k5.mode && rt.k5.mode.type === 'ladder';
    const below = tp.y < feet - 1.8;
    const midRoute = P.pk && P.pk.route && P.pk.target === P.target && (P.pk.i > 0 || P.pk.onRamp);
    if (tp.y - feet < 0.9 && !below && !midRoute && !onLadder) { P.pk = null; return null; }
    if (onLadder && P.pk && P.pk.route) { const li = P.pk.route.findIndex(x => x.ladder && x.o === rt.k5.mode.o); if (li >= 0) P.pk.i = li; }
    if ((!P.pk || P.pk.target !== P.target) && !grounded) return null; // plan from the ground, not mid-jump
    // stuck on the same step for 6 s? plan again
    if (P.pk && P.pk.route && grounded) { if (P.pk.lastI !== P.pk.i) { P.pk.lastI = P.pk.i; P.pk.iT = rt.time; } else if (rt.time - (P.pk.iT || rt.time) > 6) P.pk = null; }
    if (!P.pk || P.pk.target !== P.target || (grounded && rt.time - P.pk.t > 8 && !P.pk.box)) P.pk = buildParkour(rt, p, feet, tp, jh, P.target, (c && c.runSpeed) || 9, Math.abs((rt.world && rt.world.gravity.y) || 18));
    const pk = P.pk, route = pk && pk.route; if (!route || !route.length) return pk && pk.support ? pushBox(rt, P, p, feet, jh, pk, c) : null;
    // which stone am I standing on? (only decided while on the ground, so a jump doesn't skip a stone)
    if (grounded) {
      let on = -1, onRamp = -1;
      for (let k = route.length - 1; k >= 0; k--) {
        const S = route[k];
        if (S.ramp) { if (inXZ(S, p.x, p.z, 0.2) && feet > S.bottom + 0.15) { if (feet > S.top - 0.5) { on = k; break; } onRamp = k; } continue; }
        if (Math.abs(feet - S.top) < 0.35 && inXZ(S, p.x, p.z, 0.35)) { on = k; break; }
      }
      const was = pk.i || 0;
      pk.i = on >= 0 ? on + 1 : onRamp >= 0 ? onRamp : feet < route[0].bottom + 0.4 ? 0 : was;
      pk.onRamp = on < 0 && onRamp >= 0;
      if (on < 0 && onRamp < 0 && was > 0 && feet < route[0].bottom + 0.4) { pk.falls = (pk.falls || 0) + 1; if (pk.falls > 4) { P.pk = null; P.t = 0; return null; } }
    }
    const i = pk.i || 0;
    if (i >= route.length) return null; // on the last stone: walk to the target
    const N = route[i];
    if (N.ramp) { pk.dirs = pk.dirs || {}; if (pk.dirs[i] === undefined) pk.dirs[i] = ((route[i + 1] ? route[i + 1].top : tp.y) < N.bottom + 0.6) && feet > N.bottom + 0.8; }
    if (P.pkLog !== N.o.id + ':' + i && !(N.ramp && pk.dirs && pk.dirs[i])) { P.pkLog = N.o.id + ':' + i; if (K3.log) K3.log(rt, (N.ramp ? '🧗 Parkour: walking up "' : '🧗 Parkour: jumping onto "') + N.o.name + '" (' + (i + 1) + '/' + route.length + ')'); }
    if (N.ladder) {
      const lx = (N.min.x + N.max.x) / 2, lz = (N.min.z + N.max.z) / 2, onLad = rt.k5 && rt.k5.mode && rt.k5.mode.type === 'ladder' && rt.k5.mode.o === N.o;
      const nx = route[i + 1] ? (route[i + 1].min.x + route[i + 1].max.x) / 2 : lx, nz = route[i + 1] ? (route[i + 1].min.z + route[i + 1].max.z) / 2 : lz;
      if (onLad) { pk.lad = true; return { wp: new L.Vec(nx, p.y, nz), jump: false, run: false, climb: true, near: true }; }
      const toL = Math.hypot(lx - p.x, lz - p.z);
      return { wp: new L.Vec(lx, p.y, lz), jump: false, run: toL > 3, climb: toL < 1.6, near: toL < 4, walk: toL > 1.6 };
    }
    if (N.ramp && pk.dirs[i]) {
      // ⬇ downhill: in at the top end, out at the bottom
      const R = N.ramp, dx = R.high.x - R.low.x, dz = R.high.z - R.low.z, L2 = Math.hypot(dx, dz) || 1, ux = dx / L2, uz = dz / L2;
      const rx = p.x - R.high.x, rz = p.z - R.high.z, along = -(rx * ux + rz * uz), side = Math.abs(rx * uz - rz * ux);
      const lined = pk.onRamp || (side < R.halfW * 0.7 && along > -2.5);
      if (P.pkLog !== N.o.id + ':d' + i) { P.pkLog = N.o.id + ':d' + i; if (K3.log) K3.log(rt, '⬇ Going down "' + N.o.name + '"'); }
      const aim = lined ? { x: R.low.x - ux * 1.2, z: R.low.z - uz * 1.2 } : { x: R.high.x + ux * 1.3, z: R.high.z + uz * 1.3 };
      const toAim = Math.hypot(aim.x - p.x, aim.z - p.z);
      return { wp: new L.Vec(aim.x, p.y, aim.z), jump: false, run: true, near: lined || toAim < 3, walk: !lined };
    }
    if (N.ramp) {
      // line up with the low end, then run up to the high end
      const R = N.ramp, dx = R.high.x - R.low.x, dz = R.high.z - R.low.z, L2 = Math.hypot(dx, dz) || 1, ux = dx / L2, uz = dz / L2;
      const rx = p.x - R.low.x, rz = p.z - R.low.z, along = rx * ux + rz * uz, side = Math.abs(rx * uz - rz * ux);
      const lined = pk.onRamp || (side < R.halfW * 0.7 && along > -2.5 && along < 0.5);
      if (!lined) {
        // walk round to the bottom end if there's floor there…
        const A = { x: R.low.x - ux * 1.2, z: R.low.z - uz * 1.2 };
        let freeA = true; try { const g = K.nav(rt, Math.abs(feet) < 1 ? undefined : Math.round(feet), true); freeA = g.free(g.idx(A.x, A.z)) && g.free(g.idx(R.low.x - ux * 0.5, R.low.z - uz * 0.5)); } catch (e) { /* no grid */ }
        if (freeA) { const dA = Math.hypot(A.x - p.x, A.z - p.z); return { wp: new L.Vec(A.x, p.y, A.z), jump: false, run: dA > 4, near: dA < 6, walk: true }; }
        // …otherwise get on from the side near the low end (the low end may be up against a wall)
        const nSign = (rx * uz - rz * ux) >= 0 ? 1 : -1, nx = uz * nSign, nz = -ux * nSign, t = 0.7;
        const S2 = { x: R.low.x + ux * t + nx * (R.halfW + 0.9), z: R.low.z + uz * t + nz * (R.halfW + 0.9) }, E = { x: R.low.x + ux * t, z: R.low.z + uz * t };
        const dS = Math.hypot(S2.x - p.x, S2.z - p.z), beside = Math.abs(rx * ux + rz * uz - t) < 0.8 && side < R.halfW + 1.4;
        if (!beside && dS > 0.5) return { wp: new L.Vec(S2.x, p.y, S2.z), jump: false, run: dS > 4, near: dS < 6, walk: true };
        return { wp: new L.Vec(E.x, p.y, E.z), jump: grounded && side < R.halfW + 0.7, run: false, near: true };
      }
      const last = i === route.length - 1, aim = lined ? (last ? { x: R.high.x + ux * 0.6, z: R.high.z + uz * 0.6 } : { x: R.high.x - ux * 0.7, z: R.high.z - uz * 0.7 }) : { x: R.low.x - ux * 1.2, z: R.low.z - uz * 1.2 };
      const toAim = Math.hypot(aim.x - p.x, aim.z - p.z);
      return { wp: new L.Vec(aim.x, p.y, aim.z), jump: grounded && lined && !pk.onRamp && N.bottom > feet + 0.3 && along > -1, run: last || toAim > 2.5, slow: !last && lined && toAim < 1.5, near: lined || i > 0 || toAim < 3 };
    }
    const cx = (N.min.x + N.max.x) / 2, cz = (N.min.z + N.max.z) / 2, w = N.max.x - N.min.x, d = N.max.z - N.min.z;
    const prev = route[i - 1];
    if (prev && prev.ramp) {
      const H = prev.ramp.high, gapH = Math.hypot(Math.max(N.min.x - H.x, 0, H.x - N.max.x), Math.max(N.min.z - H.z, 0, H.z - N.max.z));
      if (gapH > 1.2) {
        // 🏃 long jump: stand at the very top, turn to face the target, run and jump straight away
        let dx = cx - H.x, dz = cz - H.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const spot = { x: H.x + dx * 0.6, z: H.z + dz * 0.6 }, toSpot = Math.hypot(spot.x - p.x, spot.z - p.z);
        if (grounded && !pk.launch && toSpot > 0.4) return { wp: new L.Vec(spot.x, p.y, spot.z), jump: false, run: false, slow: true, near: true };
        if (grounded && !pk.launch) { pk.launch = rt.time; if (K3.log) K3.log(rt, '🏃 Long jump off the top of "' + prev.o.name + '" onto "' + N.o.name + '"!'); }
        if (pk.launch && grounded && rt.time - pk.launch > 1.2) pk.launch = 0; // landed short: try again
        const pl = rt.player, v = pl && pl.body ? pl.body.velocity : null, along = v ? v.x * dx + v.z * dz : 0;
        return { wp: new L.Vec(cx, p.y, cz), jump: grounded && pk.launch && (along > runSpd * 0.6 || rt.time - pk.launch > 0.2), run: true, near: true };
      }
    }
    // aim for the middle of small stones, a spot 0.7 m inside big ones
    const ins = Math.min(0.7, w / 2, d / 2);
    const wx = w < 2.6 ? cx : Math.min(Math.max(p.x, N.min.x + ins), N.max.x - ins), wz = d < 2.6 ? cz : Math.min(Math.max(p.z, N.min.z + ins), N.max.z - ins);
    const gap = Math.hypot(Math.max(N.min.x - p.x, 0, p.x - N.max.x), Math.max(N.min.z - p.z, 0, p.z - N.max.z));
    const up = N.top - feet, jump = grounded && up > 0.15 && gap < (up > jh * 0.7 ? 0.7 : 1.0);
    return { wp: new L.Vec(wx, p.y, wz), jump, run: gap > 1.6 || (up > 0.2 && gap > 0.6), near: gap < 3 || i > 0 };
  };
  /** 📦 no way up? push a box next to the tall thing, then climb box → top */
  function pushBox(rt, P, p, feet, jh, pk, c) {
    const sup = pk.support, reach = jh - 0.12, need = sup.top - feet;
    if (!pk.box) {
      if (pk.noBox) return null;
      let best = null, bd = Infinity;
      for (const o of rt.objects) {
        if (o.destroyed || o.isPlayer || !o.body || !o.dynamic || !o.shapeInfo || o.shapeInfo.kind === 'sphere' || o.isTrigger || !visible(o)) continue;
        if (o.kitEntries && o.kitEntries.some(e => /AIBrain|Chaser|Item/.test(e.c.type))) continue;
        rt.updateOBB(o); const b = o.aabb, h = b.max.y - b.min.y, w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z);
        if (h > reach || need - h > reach || w < 0.6 || w > 3) continue;
        const q = rt.posOf(o), carry = !!K.entry(o, 'Carryable'), d = Math.hypot(q.x - (sup.min.x + sup.max.x) / 2, q.z - (sup.min.z + sup.max.z) / 2) - (carry ? 40 : 0);
        if (d < bd && d < (carry ? 260 : 90)) { bd = d; best = o; }
      }
      if (!best) { pk.noBox = true; if (K3.log) K3.log(rt, '🤷 No box to push near "' + sup.o.name + '"'); return null; }
      pk.box = best; pk.pushT = rt.time; pk.carry = !!K.entry(best, 'Carryable');
      if (K3.log) K3.log(rt, (pk.carry ? '📦 Carrying "' : '📦 Pushing "') + best.name + '" over to "' + sup.o.name + '" to climb up');
    }
    const box = pk.box; if (box.destroyed) { pk.box = null; return null; }
    rt.updateOBB(box); const bb = box.aabb, B = rt.posOf(box), half = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
    // the spot: right against the tall thing, on the side nearest the box
    const cx = Math.min(Math.max(B.x, sup.min.x), sup.max.x), cz = Math.min(Math.max(B.z, sup.min.z), sup.max.z);
    let ox = B.x - cx, oz = B.z - cz; if (Math.abs(ox) > Math.abs(oz)) { ox = Math.sign(ox); oz = 0; } else { oz = Math.sign(oz) || 1; ox = 0; }
    const G = { x: ox ? (ox > 0 ? sup.max.x : sup.min.x) + ox * (half + 0.05) : Math.min(Math.max(B.x, sup.min.x + half), sup.max.x - half), z: oz ? (oz > 0 ? sup.max.z : sup.min.z) + oz * (half + 0.05) : Math.min(Math.max(B.z, sup.min.z + half), sup.max.z - half) };
    const left = Math.hypot(G.x - B.x, G.z - B.z);
    if (pk.carry) return carryBox(rt, P, p, feet, pk, box, B, G, sup, left, c);
    if (left < 0.45 || rt.time - pk.pushT > 70) { if (K3.log) K3.log(rt, left < 0.45 ? '📦 Box in place, climbing!' : '😓 Gave up pushing'); P.pk = null; if (left >= 0.45) { P.t = 0; } return null; }
    // which way should the box go next? (around walls, using the floor map)
    pk.bpT = (pk.bpT || 0) - 1 / 60;
    if (!pk.bpath || pk.bpT <= 0) { try { pk.bpath = K.nav(rt, undefined, true).find(B, new L.Vec(G.x, B.y, G.z)); } catch (e) { pk.bpath = null; } pk.bpT = 1; }
    let nx = G.x, nz = G.z; if (pk.bpath && pk.bpath.length) { while (pk.bpath.length > 1 && Math.hypot(pk.bpath[0].x - B.x, pk.bpath[0].z - B.z) < 1) pk.bpath.shift(); nx = pk.bpath[0].x; nz = pk.bpath[0].z; }
    let ux = nx - B.x, uz = nz - B.z; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const bx = B.x - ux * (half + 0.75), bz = B.z - uz * (half + 0.75), toBehind = Math.hypot(bx - p.x, bz - p.z);
    const dotAhead = ((p.x - B.x) * ux + (p.z - B.z) * uz);
    if (toBehind > 0.6 && !(dotAhead < -half && Math.abs((p.x - B.x) * uz - (p.z - B.z) * ux) < half * 0.8)) {
      // walk round to the back of the box (go wide so we don't shove it the wrong way)
      const sx = p.x - B.x, sz = p.z - B.z, sideSign = (sx * uz - sz * ux) >= 0 ? 1 : -1;
      const wide = dotAhead > -half ? { x: B.x - uz * sideSign * (half + 1.3) - ux * (half + 0.4), z: B.z + ux * sideSign * (half + 1.3) - uz * (half + 0.4) } : { x: bx, z: bz };
      return { wp: new L.Vec(wide.x, p.y, wide.z), jump: false, run: toBehind > 4, near: toBehind < 6 };
    }
    return { wp: new L.Vec(B.x + ux * 3, p.y, B.z + uz * 3), jump: false, run: false, near: true };
  }
  /** 🟥 put a box on a pressure plate: find a box big enough, carry (or push) it there */
  K3.plateMove = function (rt, P, p, feet, tp, c) {
    const pe = K.entry(P.target, 'PressurePlate'); if (!pe) return 'done';
    if (pe.st && pe.st.on) { if (K3.log) K3.log(rt, '✅ "' + P.target.name + '" is pressed!'); return 'done'; }
    const st = P.plateSt = P.plateSt && P.plateSt.plate === P.target ? P.plateSt : { plate: P.target, t: rt.time, pushT: rt.time };
    if (rt.time - st.t > 90) { if (K3.log) K3.log(rt, '😓 Couldn\'t get a box onto "' + P.target.name + '"'); return 'fail'; }
    if (!st.box || st.box.destroyed) {
      let best = null, bd = Infinity; const need = +pe.c.minSize || 0;
      for (const o of rt.objects) {
        if (o.destroyed || o.isPlayer || !o.body || !o.dynamic || !visible(o) || !K.entry(o, 'Carryable')) continue;
        rt.updateOBB(o); const b = o.aabb, sz = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); if (sz < need) continue;
        const q = rt.posOf(o), d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 4; if (d < bd) { bd = d; best = o; }
      }
      if (!best) { if (K3.log) K3.log(rt, '🤷 No box to put on "' + P.target.name + '"'); return 'fail'; }
      st.box = best; if (K3.log) K3.log(rt, '📦 Taking "' + best.name + '" to "' + P.target.name + '"');
    }
    rt.updateOBB(st.box); const B = rt.posOf(st.box), G = { x: tp.x, z: tp.z }, left = Math.hypot(G.x - B.x, G.z - B.z);
    const pk = st; pk.S = pk.S || []; // carryBox wants these
    const sup = { o: P.target, top: tp.y, min: { x: tp.x - 1, z: tp.z - 1 }, max: { x: tp.x + 1, z: tp.z + 1 } };
    const r = carryBox(rt, P, p, feet, pk, st.box, B, G, sup, left, c, true);
    return r || { wp: new L.Vec(G.x, p.y, G.z), jump: false, run: false, near: true };
  };
  /** 📦 pick a box up (Carryable), take it to the spot, put it down */
  function carryBox(rt, P, p, feet, pk, box, B, G, sup, left, c, onPlate) {
    const CE = K.entry(box, 'Carryable'), s7 = rt.k7 || {}, holding = s7.carry && s7.carry.o === box;
    const use = () => { try { CE.spec.interact(rt, CE.o, CE.c, CE.st); } catch (e) { /* ignore */ } };
    if (rt.time - pk.pushT > 120) { if (K3.log) K3.log(rt, '😓 Gave up carrying the box'); P.pk = null; P.t = 0; return null; }
    if (onPlate && !holding && pk.dropped && left >= 1.0) pk.dropped = false; // missed the plate: pick it up again
    if (!holding && pk.dropped && left < 1.0) { if (onPlate) return { wp: new L.Vec(p.x, p.y, p.z), jump: false, run: false, near: true };
      const v = box.body ? box.body.velocity.length() : 0;
      if (v > 0.25 && rt.time - pk.dropT < 2.5) return { wp: new L.Vec(p.x, p.y, p.z), jump: false, run: false, near: true }; // let it settle
      if (K3.log) K3.log(rt, '📦 Box in place, climbing!'); P.pk = null; return null;
    }
    if (!holding) {
      pk.dropped = false;
      const d = Math.hypot(B.x - p.x, B.z - p.z);
      if (d < 1.7 && Math.abs(B.y - p.y) < 1.6 && rt.time - (pk.grabT || -9) > 0.8) { pk.grabT = rt.time; pk.grabs = (pk.grabs || 0) + 1; if (pk.grabs > 6) { if (K3.log) K3.log(rt, '😓 Can\'t hold on to "' + box.name + '"'); pk.noBox = true; pk.box = null; P.pk = null; P.t = 0; return null; } use(); if (K3.log) K3.log(rt, '🙌 Picked up "' + box.name + '"'); return { wp: new L.Vec(B.x, p.y, B.z), jump: false, run: false, near: true }; }
      if (Math.abs(B.y - p.y) > 1.6) { pk.subB = pk.subB || { target: { id: 'box' }, tried: new Map() }; const r = K3.parkour(rt, pk.subB, p, feet, new L.Vec(B.x, B.y, B.z), c); if (r) return r; }
      return { wp: new L.Vec(B.x, p.y, B.z), jump: false, run: d > 3, near: d < 3 };
    }
    // carrying: walk up to the spot (the box is held in front) and put it down when it's over the spot
    const d = Math.hypot(G.x - p.x, G.z - p.z), hold = (CE.c && +CE.c.hold) || 1.7;
    // stand back so the box (held in front) is right over the spot
    const SP = { x: G.x - (G.x - p.x) / (d || 1) * hold, z: G.z - (G.z - p.z) / (d || 1) * hold }, toSP = Math.hypot(SP.x - p.x, SP.z - p.z);
    if (left < 0.55 || (toSP < 0.35 && d < hold + 0.6)) { use(); pk.dropped = true; pk.dropT = rt.time; if (K3.log) K3.log(rt, '📦 Put "' + box.name + '" down next to "' + sup.o.name + '"'); return { wp: new L.Vec(G.x, p.y, G.z), jump: false, run: false, near: true }; }
    // the spot is up on a roof/floor above us? climb there first (ladders, ramps…) holding the box
    if (onPlate && pk.gY === undefined) pk.gY = sup.top - 0.1;
    if (pk.gY === undefined) { pk.gY = feet; for (const st of (pk.S || [])) if (!st.ramp && !st.ladder && st !== sup && inXZ(st, G.x, G.z, 0) && st.top < sup.top - 0.3 && st.top > pk.gY) pk.gY = st.top; }
    if (Math.abs(pk.gY - feet) > 1.2) { pk.sub = pk.sub || { target: { id: 'spot' }, tried: new Map() }; const r = K3.parkour(rt, pk.sub, p, feet, new L.Vec(G.x, pk.gY + 0.6, G.z), c); if (r) return r; }
    return { wp: new L.Vec(d > hold + 1.5 ? G.x : SP.x, p.y, d > hold + 1.5 ? G.z : SP.z), jump: false, run: d > 4.5, slow: d < hold + 1.2, near: d < hold + 1.5 };
  }
  function buildParkour(rt, p, feet, tp, jh, target, runSpd, grav) {
    const out = { t: rt.time, target, route: null, i: 0 };
    const THREE = T(), lo = Math.min(feet - 0.5, tp.y - 1.6), hi = Math.max(tp.y + 1.2, feet + 0.5), minX = Math.min(p.x, tp.x) - 25, maxX = Math.max(p.x, tp.x) + 25, minZ = Math.min(p.z, tp.z) - 25, maxZ = Math.max(p.z, tp.z) + 25;
    const S = [];
    for (const o of rt.objects) {
      if (o.destroyed || o.isPlayer || !o.body || o.isTrigger || !o.shapeInfo || o === target || !visible(o)) continue;
      if (o.kitEntries && o.kitEntries.some(e => /AIBrain|Chaser|Damage|Hazard/.test(e.c.type))) continue;
      if (o.shapeInfo.kind === 'capsule' || movers(rt).has(o)) continue;
      if (o.kitEntries && o.kitEntries.some(e => e.c.type === 'Ladder')) { rt.updateOBB(o); const lb = o.aabb; if (lb && lb.max.y > lo && lb.min.y < hi) S.push({ o, ladder: true, top: lb.max.y, bottom: lb.min.y, min: { x: lb.min.x, z: lb.min.z }, max: { x: lb.max.x, z: lb.max.z } }); continue; } // people and things that walk about aren't stepping stones
      rt.updateOBB(o); const b = o.aabb; if (!b) continue;
      const top = b.max.y; if (top < lo || top > hi) continue;
      if (b.max.x < minX || b.min.x > maxX || b.max.z < minZ || b.min.z > maxZ) continue;
      const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
      if (w < 0.45 || d < 0.45 || w > 120 || d > 120) continue;
      const st = { o, top, bottom: b.min.y, min: { x: b.min.x, z: b.min.z }, max: { x: b.max.x, z: b.max.z } };
      if (o.shapeInfo.kind === 'ramp' && THREE) {
        // the ramp's high end is its local +z side
        const q = new THREE.Quaternion(); o.node.getWorldQuaternion(q); const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q); dir.y = 0; const dl = Math.hypot(dir.x, dir.z) || 1; dir.x /= dl; dir.z /= dl;
        const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hd = Math.abs(dir.x) * w / 2 + Math.abs(dir.z) * d / 2, hw = Math.abs(dir.z) * w / 2 + Math.abs(dir.x) * d / 2;
        st.ramp = { low: { x: cx - dir.x * hd, z: cz - dir.z * hd }, high: { x: cx + dir.x * hd, z: cz + dir.z * hd }, halfW: hw };
      } else st.bottom = top;
      S.push(st);
      if (S.length > 500) break;
    }
    // only climb when the target is really up high (sits on something tall, or floats out of reach)
    const support = S.find(st => !st.ramp && inXZ(st, tp.x, tp.z, 0.2) && st.top <= tp.y + 0.2 && st.top > feet + 0.6);
    const down = tp.y < feet - 1.8;
    if (!support && tp.y - feet < 1.75 && !down) return out;
    out.support = support || null; out.feet = feet;
    const boxGap = (a, x, z) => Math.hypot(Math.max(a.min.x - x, 0, x - a.max.x), Math.max(a.min.z - z, 0, z - a.max.z));
    const gapOf = (a, b) => Math.hypot(Math.max(b.min.x - a.max.x, 0, a.min.x - b.max.x), Math.max(b.min.z - a.max.z, 0, a.min.z - b.max.z));
    const reach = jh - 0.12, far = 2.4;
    // how far a running jump flies, from a spot at height h1 to land at h2 (kept to 85% to be safe)
    const flyFar = (h1, h2) => Math.min(14, runSpd * (Math.sqrt(2 * jh / grav) + Math.sqrt(2 * Math.max(0.05, jh + h1 - h2) / grav)) * 0.85);
    // can you get from stone a (or the floor) onto stone b?
    const link = (a, b) => {
      // ⬇ going down: walk onto a ramp at its high end, off at its low end
      if (down) {
        if (b.ramp && Math.abs(b.top - (a ? a.top : feet)) < 0.7 && (!a || boxGap(a, b.ramp.high.x, b.ramp.high.z) < far)) return true;
        if (a && a.ramp && !b.ramp && Math.abs(b.top - a.bottom) < 0.7 && boxGap(b, a.ramp.low.x, a.ramp.low.z) < far) return true;
        if (!a && !b.ramp && !b.ladder) { const dn = feet - b.top; if (dn > 0.2 && dn < 3) return true; }
        if (a && !a.ramp && !b.ramp && !b.ladder) { const dn = a.top - b.top; if (dn > -0.4 && dn < 3 && gapOf(a, b) < far) return true; }
        if (b.ladder && Math.abs(b.top - (a ? a.top : feet)) < 1 && (!a || gapOf(a, b) < 1.2)) return true;
        if (a && a.ladder && Math.abs(b.top - a.bottom) < 0.8 && gapOf(a, b) < 1.8) return true;
        return false;
      }
      // 🪜 ladders: grab from the floor at their bottom, step off at the top onto something next to it
      if (b.ladder) { const base = a ? a.top : feet; return b.bottom - base <= reach && b.top > base + 0.5 && (!a || gapOf(a, b) < 1.2); }
      if (a && a.ladder) { if (b.ramp) return false; const up = b.top - a.top; return up <= 0.7 && up > -2.5 && gapOf(a, b) < 1.8; }
      if (b.ramp) { // walk onto its low end
        if (b.bottom - (a ? a.top : feet) > reach) return false;
        if (!a) return true;
        const from = a.ramp ? a.ramp.high : null;
        return from ? Math.hypot(from.x - b.ramp.low.x, from.z - b.ramp.low.z) < far + 1 : boxGap(a, b.ramp.low.x, b.ramp.low.z) < far;
      }
      const up = b.top - (a ? a.top : feet); if (up > reach || up < -3) return false; if (!a) return up > 0.2;
      // from the top of a ramp you get a run-up: big jumps (even back over the ramp) are possible
      return a.ramp ? boxGap(b, a.ramp.high.x, a.ramp.high.z) < Math.max(far, flyFar(a.top, b.top)) : gapOf(a, b) < far;
    };
    // goal stones: the target sits on it, or you can jump from it to the target
    const tq = { min: { x: tp.x - 0.3, z: tp.z - 0.3 }, max: { x: tp.x + 0.3, z: tp.z + 0.3 } };
    const isGoal = s => !s.ladder && (!s.ramp && gapOf(s, tq) < 0.4 && tp.y - s.top < 2.2 && tp.y - s.top > -0.6) || (!s.ramp && gapOf(s, tq) < 1.6 && tp.y - s.top < jh + 0.4 && tp.y - s.top > -1.5) || (s.ramp && Math.hypot(s.ramp.high.x - tp.x, s.ramp.high.z - tp.z) < 1.8 && tp.y - s.top < jh);
    // breadth-first search from the floor you're standing on
    const prev = new Map(), q = [];
    for (const s of S) if (link(null, s)) { prev.set(s, null); q.push(s); }
    let goal = null;
    while (q.length) { const a = q.shift(); if (isGoal(a)) { goal = a; break; } for (const b of S) { if (prev.has(b) || !link(a, b)) continue; prev.set(b, a); q.push(b); } }
    out.S = S;
    if (!goal) { if (K3.log && support) K3.log(rt, '🤔 Can\'t jump up onto "' + support.o.name + '": looking for a box to push over'); return out; }
    const route = []; for (let s = goal; s; s = prev.get(s)) route.unshift(s);
    out.route = route;
    if (K3.log) K3.log(rt, '🧗 Parkour plan: ' + route.map(s => s.o.name).join(' → '));
    return out;
  }

  /* ---------- 🏃 escape brain: see who's really chasing, then run somewhere smart (not into a wall) */
  const chasingState = (rt, h) => { const e = K.entry(h, 'AIBrain'); if (!e || !e.st || !e.st.state) return false; return /chase|attack|hunt|catch/i.test((e.st.state.name || '') + ' ' + (e.st.state.action || '')); };
  K3.escape = function (rt, P, p, tp, dist, chasers) {
    P.thLast = P.thLast || new Map();
    const th = [];
    for (const h of chasers) {
      if (h.destroyed || !visible(h)) continue;
      const q = rt.posOf(h); if (Math.abs(q.y - p.y) > 1.6) continue; // up on a ledge / another floor: it can't grab us
      const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 16) continue;
      const last = P.thLast.get(h); let vx = 0, vz = 0;
      if (last && rt.time - last.t > 0.05) { vx = (q.x - last.x) / (rt.time - last.t); vz = (q.z - last.z) / (rt.time - last.t); }
      if (!last || rt.time - last.t > 0.3) P.thLast.set(h, { x: q.x, z: q.z, t: rt.time });
      const closing = (vx * (p.x - q.x) + vz * (p.z - q.z)) / (d || 1);
      th.push({ h, q, d, chasing: d < 4.5 || closing > 0.8 || chasingState(rt, h) });
    }
    if (!th.length) return null;
    th.sort((a, b) => a.d - b.d); const T0 = th[0];
    if (!T0.chasing && T0.d > 3.5) return null;
    if (T0.d > (T0.chasing ? 11 : 3.5)) return null;
    // grab-and-go: the goal is right here and further from the enemy than we are
    const tq = Math.hypot(tp.x - T0.q.x, tp.z - T0.q.z);
    if (dist < 3.5 && tq > dist + 1) return null;
    // otherwise pick the best open spot to run to: far from enemies, not through walls, a bit towards the goal
    let g = null; try { g = K.nav(rt, undefined, true); } catch (e) { g = null; }
    const cur = g ? g.nearestFree(g.idx(p.x, p.z)) : -1;
    let best = null, bs = -1e9;
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      for (const r of [3.5, 7, 11]) {
        const cx = p.x + Math.cos(a) * r, cz = p.z + Math.sin(a) * r;
        if (g) { const ci = g.idx(cx, cz); if (!g.free(ci) || (cur >= 0 && !g.line(cur, ci))) continue; }
        let sc = 0; for (const t of th) { const dd = Math.hypot(cx - t.q.x, cz - t.q.z); sc += Math.min(14, dd) * (t.chasing ? 1.6 : 0.4); if (dd < t.d) sc -= 20; }
        sc -= Math.hypot(cx - tp.x, cz - tp.z) * 0.22;
        // don't run past the enemy's side
        const ex = T0.q.x - p.x, ez = T0.q.z - p.z, dot = ((cx - p.x) * ex + (cz - p.z) * ez) / ((r * T0.d) || 1); sc -= Math.max(0, dot) * 10;
        sc += r * 0.15;
        if (sc > bs) { bs = sc; best = { x: cx, z: cz }; }
      }
    }
    return best ? { x: best.x, z: best.z, threat: T0.h, d: T0.d } : null;
  };

  /* ---------- 🐛 crawl under things (garage doors, desks, vents) */
  K3.crawl = function (rt, P, p, feet, dx, dz) {
    const pl = rt.player, c = pl && pl.ctrl; if (!c || !rt.setCrawl || c.canCrawl === false || !rt.world) return;
    const held = rt.k7 && rt.k7.carry && rt.k7.carry.o; if (held && !c.crawling) return; // the box in our hands isn't a ceiling
    P.crT = (P.crT || 0) - 1 / 60; if (P.crT > 0) return; P.crT = 0.2;
    const CANNON = rt.CANNON || (Fizz.libs && Fizz.libs.CANNON); if (!CANNON) return;
    const hit = (h, dist) => { const r = new CANNON.RaycastResult(), a = new CANNON.Vec3(p.x, feet + h, p.z), b = new CANNON.Vec3(p.x + dx * dist, feet + h, p.z + dz * dist); rt.world.raycastClosest(a, b, { skipBackfaces: true, collisionFilterMask: -1 }, r); return r.hasHit && r.body !== pl.body && !(held && r.body === held.body); };
    if (!c.crawling) {
      // something at head height in front, but room near the floor: get down and crawl
      if (Math.hypot(dx, dz) > 0.1 && hit(1.3, 1.1) && !hit(0.35, 1.4)) { rt.setCrawl(pl, true); P.crawlT = rt.time; if (K3.log) K3.log(rt, '🐛 Test Monkey crawls under it'); }
    } else if (rt.time - (P.crawlT || 0) > 1.2 && !hit(1.3, 0.8)) rt.setCrawl(pl, false); // room to stand again (setCrawl checks the ceiling too)
  };

  /* ---------- 🦘 crouch-jump through a gap in the air (over a low door with a lintel above, through windows):
     jump, then crouch in mid-air so the short body fits through, keep pushing forward, and try again if it fails */
  K3.gapJump = function (rt, P, p, feet, dx, dz) {
    const pl = rt.player, c = pl && pl.ctrl; if (!c || !rt.setCrawl || !rt.world || c.canCrawl === false || pl.pc.canCrawl === false || pl.pc.canJump === false) return null;
    const CANNON = rt.CANNON || (Fizz.libs && Fizz.libs.CANNON); if (!CANNON) return null;
    const held = rt.k7 && rt.k7.carry && rt.k7.carry.o;
    const G = P.gj;
    if (G) {
      if (c.grounded && rt.time - G.t > 0.25) {
        // landed: made it past? great. Still on the same side? stand up and spam it again
        const past = (p.x - G.x) * G.ux + (p.z - G.z) * G.uz > 0.6;
        if (!past) { rt.setCrawl(pl, false); P.gjCool = rt.time + 0.05; } else P.gjN = 0;
        P.gj = null; return null;
      }
      if (rt.time - G.t > 2) { P.gj = null; return null; }
      return 'go';
    }
    if (held || c.crawling || !c.grounded || Math.hypot(dx, dz) < 0.1 || rt.time < (P.gjCool || 0)) return null;
    P.gjT = (P.gjT || 0) - (rt.dt || 1 / 60); if (P.gjT > 0) return null; P.gjT = 0.1;
    const L0 = Math.hypot(dx, dz), ux = dx / L0, uz = dz / L0;
    const hit = (h, dist) => { const r = new CANNON.RaycastResult(), a = new CANNON.Vec3(p.x, feet + h, p.z), b = new CANNON.Vec3(p.x + ux * dist, feet + h, p.z + uz * dist); rt.world.raycastClosest(a, b, { skipBackfaces: true, collisionFilterMask: -1 }, r); return r.hasHit && r.body !== pl.body; };
    if (!hit(0.35, 1.0)) return null;                       // nothing low in front
    const jh = Math.max(0.3, +c.jumpHeight || 1), full = c.fullHeight || c.height || 2, crawlH = Math.max((c.radius || 0.4) * 2.05, full * 0.45);
    let top = -1; for (let h = 0.45; h <= jh - 0.02; h += 0.08) if (!hit(h, 1.3)) { top = h; break; }
    if (top < 0) return null;                               // too high to get over
    if (hit(top + 0.1, 1.6) || hit(top + crawlH - 0.1, 1.6)) return null; // no room even when crouched
    const ceiling = hit(top + full * 0.8, 1.6) || hit(top + full - 0.1, 1.6);
    // with open sky above, a normal jump does it; only crouch-jump under a ceiling, or after being stuck here a while
    P.gjStuck = P.gjLast && Math.hypot(p.x - P.gjLast.x, p.z - P.gjLast.z) < 0.05 ? (P.gjStuck || 0) + 0.1 : 0; P.gjLast = { x: p.x, z: p.z };
    if (!ceiling && P.gjStuck < 1.2) return null;
    // Space + C at the same moment: up we go, already crouched so the head doesn't bonk the top of the gap
    rt.setCrawl(pl, true); P.crawlT = rt.time;
    P.gj = { t: rt.time, x: p.x, z: p.z, ux, uz }; P.gjN = (P.gjN || 0) + 1;
    if (K3.log && (!P.gjLog || rt.time - P.gjLog > 6)) { P.gjLog = rt.time; K3.log(rt, '🦘 Test Monkey crouch-jumps through the gap (Space + C)'); }
    return 'jump';
  };

  /* ---------- 👁 Spectate: watch the Test Monkey play with your own camera (chase, drone, top-down, cinematic) */
  const SPEC_MODES = [['chase', '🎥 Chase'], ['drone', '🛸 Drone'], ['top', '🗺 Top-down'], ['side', '📐 Side'], ['cine', '🎬 Cinematic']];
  K3.spectate = function (rt, mode) {
    const k = rt.k3; if (!k) return;
    if (!mode) { if (k.spec && k.spec.bar) k.spec.bar.remove(); if (k.spec && k.spec.off) k.spec.off(); k.spec = null; return; }
    if (!k.spec) {
      const S = k.spec = { mode, yaw: 0, pitch: 0.55, dist: 9, pos: null, cineT: 0, shot: 'chase' };
      const bar = document.createElement('div'); bar.className = 'fz15spec';
      Object.assign(bar.style, { position: 'absolute', left: '50%', top: '10px', transform: 'translateX(-50%)', zIndex: 70, display: 'flex', gap: '5px', alignItems: 'center', background: '#000b', borderRadius: '12px', padding: '6px 8px', font: '800 12px Nunito,sans-serif', color: '#fff', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '92%' });
      const stop = e => e.stopPropagation(); for (const ev of ['pointerdown', 'mousedown', 'click']) bar.addEventListener(ev, stop);
      const lab = document.createElement('span'); lab.textContent = '👁 Spectating'; lab.style.marginRight = '4px'; bar.appendChild(lab);
      S.btns = {};
      for (const [m, t] of SPEC_MODES) { const b = document.createElement('button'); b.textContent = t; Object.assign(b.style, { border: 0, borderRadius: '8px', padding: '3px 8px', font: '800 12px Nunito,sans-serif', cursor: 'pointer', color: '#fff' }); b.onclick = () => K3.spectate(rt, m); bar.appendChild(b); S.btns[m] = b; }
      const x = document.createElement('button'); x.textContent = '✕'; x.title = 'Stop spectating'; Object.assign(x.style, { border: 0, borderRadius: '8px', padding: '3px 8px', background: '#e53935', color: '#fff', cursor: 'pointer', font: '800 12px Nunito,sans-serif' }); x.onclick = () => K3.spectate(rt, null); bar.appendChild(x);
      const info = document.createElement('div'); Object.assign(info.style, { flexBasis: '100%', textAlign: 'center', color: '#ffd166', fontWeight: 700, minHeight: '14px' }); bar.appendChild(info); S.info = info;
      const tip = document.createElement('div'); Object.assign(tip.style, { flexBasis: '100%', textAlign: 'center', color: '#ccc', fontWeight: 600, fontSize: '11px' }); bar.appendChild(tip); S.tip = tip;
      rt.kit.ui.appendChild(bar); S.bar = bar;
      // drone: drag to turn, scroll to zoom (works with or without the mouse locked)
      const cv = rt.renderer && rt.renderer.domElement; let drag = false;
      const dn = () => { drag = true; }, up = () => { drag = false; };
      const mv = e => { if (!k.spec || k.spec.mode !== 'drone' || !(drag || document.pointerLockElement)) return; S.yaw -= (e.movementX || 0) * 0.006; S.pitch = Math.max(0.05, Math.min(1.45, S.pitch + (e.movementY || 0) * 0.005)); S.dragT = performance.now(); };
      const wh = e => { if (!k.spec || (k.spec.mode !== 'drone' && k.spec.mode !== 'top')) return; S.dist = Math.max(3, Math.min(40, S.dist * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); };
      if (cv) { cv.addEventListener('pointerdown', dn); cv.addEventListener('wheel', wh, { passive: false }); }
      window.addEventListener('pointerup', up); window.addEventListener('pointermove', mv);
      S.off = () => { if (cv) { cv.removeEventListener('pointerdown', dn); cv.removeEventListener('wheel', wh); } window.removeEventListener('pointerup', up); window.removeEventListener('pointermove', mv); };
      log3(rt, '👁 Spectating the Test Monkey. Pick a camera at the top. ✕ to go back to the normal camera.');
    }
    const S = k.spec; S.mode = mode; S.pos = null;
    for (const [m, b] of Object.entries(S.btns)) b.style.background = m === mode ? '#5a3dff' : '#ffffff22';
    S.tip.textContent = { chase: 'Follows right behind the monkey', drone: 'Drag to turn · scroll to zoom (it slowly circles when you let go)', top: 'Looking straight down · scroll to zoom', side: 'From the side, like a platformer', cine: 'Switches cameras by itself, like a movie' }[mode] || '';
  };
  function log3(rt, t) { if (K3.log) K3.log(rt, t); }
  const specPose = function (rt, dt) {
    const k = rt.k3, S = k && k.spec; if (!S) return null;
    if (!k.pilot || !rt.player || rt.player.destroyed) { if (!k.pilot) K3.spectate(rt, null); return null; }
    const THREE = rt.THREE || T(); if (!THREE) return null;
    const pl = rt.player, c = pl.ctrl || {}, q = pl.node.getWorldPosition(new THREE.Vector3()); q.y -= c.visOffset || 0;
    const look = q.clone(); look.y += (c.height || 1.8) * 0.25;
    // which way is it going? (smoothed, so the camera doesn't wobble)
    const v = pl.body ? pl.body.velocity : { x: 0, z: 0 }; const sp = Math.hypot(v.x, v.z);
    if (sp > 0.8) { const want = Math.atan2(-v.x, -v.z); let dd = want - (S.head === undefined ? want : S.head); while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; S.head = (S.head === undefined ? want : S.head) + dd * Math.min(1, dt * 1.8); } else if (S.head === undefined) S.head = c.yaw || 0;
    let mode = S.mode;
    if (mode === 'cine') { S.cineT -= dt; if (S.cineT <= 0) { S.cineT = 5 + Math.random() * 3; const opts = ['chase', 'drone', 'top', 'side', 'low'].filter(x => x !== S.shot); S.shot = opts[Math.floor(Math.random() * opts.length)]; S.pos = null; S.yaw = S.head + Math.PI * (0.5 + Math.random()); } mode = S.shot; }
    let want;
    if (mode === 'chase') want = new THREE.Vector3(Math.sin(S.head) * 5.5, 2.6, Math.cos(S.head) * 5.5).add(q);
    else if (mode === 'low') want = new THREE.Vector3(Math.sin(S.head + 2.6) * 3.5, 0.4, Math.cos(S.head + 2.6) * 3.5).add(q);
    else if (mode === 'side') want = new THREE.Vector3(Math.sin(S.head + Math.PI / 2) * 8, 1.5, Math.cos(S.head + Math.PI / 2) * 8).add(q);
    else if (mode === 'top') want = new THREE.Vector3(0.01, Math.max(8, S.dist * 1.6), 0.01).add(q);
    else { if (!S.dragT || performance.now() - S.dragT > 2500) S.yaw += dt * 0.25; want = new THREE.Vector3(Math.sin(S.yaw) * Math.cos(S.pitch) * S.dist, Math.sin(S.pitch) * S.dist, Math.cos(S.yaw) * Math.cos(S.pitch) * S.dist).add(q); }
    // don't put the camera inside a wall
    if (mode !== 'top' && rt.world && rt.CANNON) {
      const C = rt.CANNON, r = new C.RaycastResult();
      rt.world.raycastClosest(new C.Vec3(look.x, look.y, look.z), new C.Vec3(want.x, want.y, want.z), { skipBackfaces: true, collisionFilterMask: ~2 }, r);
      if (r.hasHit && r.body !== pl.body) { const h = r.hitPointWorld, dir = want.clone().sub(look).normalize(); want.set(h.x, h.y, h.z).addScaledVector(dir, -0.35); }
    }
    if (!S.pos) S.pos = want.clone(); else S.pos.lerp(want, 1 - Math.exp(-dt * (mode === 'top' ? 4 : 6)));
    const m = new THREE.Matrix4().lookAt(S.pos, look, mode === 'top' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0));
    if (S.info && k.pilotEl) S.info.textContent = k.pilotEl.textContent;
    return { pos: S.pos.clone(), quat: new THREE.Quaternion().setFromRotationMatrix(m), fov: 62, key: 'spec' + S.mode, blend: 0.45, blendBack: 0.4 };
  };
  const origSpecPose = K.cameraPose;
  K.cameraPose = function (rt, dt) { const sp = rt.k3 && rt.k3.spec ? specPose(rt, dt) : null; return sp || (origSpecPose ? origSpecPose.apply(this, arguments) : null); };
  K.hook('dispose', rt => { if (rt.k3 && rt.k3.spec) K3.spectate(rt, null); });

  /* ---------- 🎯 your own monkey goals:  when monkey "get the best grade" … end */
  K3.goals = function (rt) {
    const out = [];
    for (const inst of (rt.vm && rt.vm.instances) || []) for (const h of (inst.program && inst.program.byName && inst.program.byName.monkey) || []) { const n = h.arg && h.arg.type === 'Str' ? String(h.arg.v) : null; if (n && !out.some(x => L.sameText(x, n))) out.push(n); }
    return out;
  };
  K3.runGoal = function (rt, name) {
    if (!rt.vm) return false; if (K3.log) K3.log(rt, '🎯 Monkey goal: "' + name + '"');
    let any = false; for (const inst of rt.vm.instances.slice()) if (rt.vm.fire(inst, 'monkey', { message: L.toText(name) })) any = true;
    return any;
  };
  K.command((rt, def) => {
    const E = (m, n, hint) => new L.FizzError(m, n ? n.line : 0, n ? n.col : 0, hint);
    const findThing = (v, n, cmd) => {
      if (L.isObj(v) || v instanceof L.Vec) return v;
      const name = L.toText(v).trim(); if (!name) throw E('`' + cmd + '` needs an object, its name in quotes, or a position.', n, 'Example: ' + cmd + ' "Exit Zone"');
      const p = rt.player ? rt.posOf(rt.player) : new L.Vec(0, 0, 0); let best = null, bd = Infinity;
      for (const pass of [o => L.sameText(o.name || '', name), o => (o.name || '').toLowerCase().includes(name.toLowerCase())]) {
        for (const o of rt.objects) { if (o.isPlayer || !visible(o) || !pass(o)) continue; const q = rt.posOf(o), d = Math.hypot(q.x - p.x, q.z - p.z, q.y - p.y); if (d < bd) { bd = d; best = o; } }
        if (best) return best;
      }
      return null;
    };
    const waitPilot = (P0, secs) => { const t0 = rt.time; return new L.WaitRequest('until', { done: () => { const k = rt.k3; const over = !k || k.pilot !== P0 || rt.ended || rt.time - t0 > secs; if (over && k && k.pilot === P0 && !rt.ended) K3.pilot(rt, null); return over; } }); };
    const order = (goal, v, n, cmd, secs) => {
      const t = findThing(v, n, cmd);
      if (!t) { if (K3.log) K3.log(rt, '🤷 ' + cmd + ': there\'s nothing called "' + L.toText(v) + '"'); return; }
      K3.pilot(rt, 'order', { goal: L.isObj(t) ? goal : 'walk', target: t }); const P0 = rt.k3 && rt.k3.pilot; if (!P0) return;
      return waitPilot(P0, secs || 60);
    };
    def('monkeyGoTo,monkeyGo,monkeyWalkTo,monkeyTouch', (ctx, t, a, n) => order('goal', a[0], n, 'monkeyGoTo'), { global: true });
    def('monkeyUse,monkeyTalkTo,monkeyPress', (ctx, t, a, n) => order('use', a[0], n, 'monkeyUse'), { global: true });
    def('monkeyGrab,monkeyPickUp', (ctx, t, a, n) => order('item', a[0], n, 'monkeyGrab'), { global: true });
    def('monkeyTap,monkeyClick', (ctx, t, a, n) => order('tap', a[0], n, 'monkeyTap'), { global: true });
    def('monkeyCollect,monkeyGetAll', (ctx, t, a, n) => {
      // walk to every object with this name, nearest first, until they're all gone (touch or pick up)
      const name = L.toText(a[0]), t0 = rt.time, secs = a[1] !== undefined ? +a[1] : 240; let P0 = null, last = null, tries = new Map();
      if (K3.log) K3.log(rt, '🧺 Monkey: collecting every "' + name + '"');
      return new L.WaitRequest('until', { done: () => {
        if (rt.ended || rt.time - t0 > secs) return true;
        const k = rt.k3; if (P0 && k && k.pilot === P0) return false;
        if (last && visible(last)) tries.set(last, (tries.get(last) || 0) + 1);
        const p = rt.player ? rt.posOf(rt.player) : new L.Vec(0, 0, 0); let best = null, bd = Infinity;
        for (const o of rt.objects) { if (o.isPlayer || !visible(o) || !L.sameText(o.name || '', name) || (tries.get(o) || 0) >= 3) continue; const q = rt.posOf(o), d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 2; if (d < bd) { bd = d; best = o; } }
        if (!best) { if (K3.log) K3.log(rt, '✅ Got every "' + name + '" it could reach'); return true; }
        const isItem = !!K.entry(best, 'Item'); last = best;
        K3.pilot(rt, 'order', { goal: isItem ? 'item' : 'goal', target: best }); P0 = rt.k3 && rt.k3.pilot; return !P0;
      } });
    }, { global: true });
    def('monkeyType', (ctx, t, a) => { const k = rt.k3 = rt.k3 || {}; k.typeNext = L.toText(a[0]); }, { global: true });
    def('monkeyChoose,monkeyAnswer,monkeyPick', (ctx, t, a) => { const k = rt.k3 = rt.k3 || {}; k.chooseNext = L.toText(a[0]); }, { global: true });
    def('monkeyBeat,monkeyWin', (ctx, t, a) => { K3.pilot(rt, 'win'); const P0 = rt.k3 && rt.k3.pilot; return P0 ? waitPilot(P0, a[0] !== undefined ? +a[0] : 600) : undefined; }, { global: true });
    def('monkeyLose,monkeyFail', (ctx, t, a) => { K3.pilot(rt, 'lose'); const P0 = rt.k3 && rt.k3.pilot; return P0 ? waitPilot(P0, a[0] !== undefined ? +a[0] : 600) : undefined; }, { global: true });
    def('monkeyExplore', (ctx, t, a) => { K3.pilot(rt, 'explore'); const P0 = rt.k3 && rt.k3.pilot; return P0 ? waitPilot(P0, a[0] !== undefined ? +a[0] : 20) : undefined; }, { global: true });
    def('monkeyJump', () => { if (rt.player && rt.player.ctrl) rt.autoMove = { x: 0, z: 0, jump: true }; }, { global: true });
    def('monkeyStop', () => { K3.pilot(rt, null); }, { global: true });
    def('monkeySay,monkeyLog', (ctx, t, a) => { if (K3.log) K3.log(rt, '🐒 ' + L.toText(a[0])); }, { global: true });
    def('monkeyGoal,runMonkeyGoal', (ctx, t, a) => { K3.runGoal(rt, L.toText(a[0])); }, { global: true });
    def('isMonkey,monkeyPlaying', () => !!(rt.k3 && rt.k3.pilot), { global: true });
  });

  /* =====================================================================
   * 📺 LIVESTREAM MODE (just for fun)
   * ===================================================================== */
  const LS = 'fizz.live';
  const liveCfg = () => { try { return Object.assign({ on: false, cam: 'avatar', name: 'You', ai: true, everywhere: true }, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return { on: false, cam: 'avatar', name: 'You', ai: true }; } };
  const saveCfg = c => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* private mode */ } };
  K.liveSettings = liveCfg; K.saveLiveSettings = saveCfg;
  const NAMES = ['Vortrox92', 'PixelPanda', 'noodle_king', 'xXBlockyXx', 'CaptainCrunchy', 'zoomzoom7', 'lil_potato', 'GamerGran', 'SirLaggalot', 'wobbleface', 'Tacocat_44', 'MegaMango', 'BananaBoss', 'frostbyte', 'NotABot', 'sneaky_pete', 'Captain_Bean', 'MooseOnTheLoose', 'quackers', 'TurboTurtle', 'glitchy_gus', 'sockmonster', 'DinoNuggie', 'pancake_pilot', 'yeet_master', 'cloud9', 'BigChungo', 'skrrt_skrrt', 'mint_chip', 'robo_raccoon'];
  const COLORS = ['#ff6b6b', '#ffd23f', '#5cc8ff', '#3ddc84', '#ff9d2e', '#b38cff', '#ff6fb5', '#2ec4b6'];
  const POOL = {
    idle: ['hi chat', 'first!!', 'yooo', 'W stream', 'whats this game called', 'the graphics are crazy', 'hello from Brazil 🇧🇷', 'i love this streamer', 'lets gooo', 'is this a new game?', 'bro is cooking', 'what are we doing today', 'can you say hi to me', 'chat is so fast today', 'no way', '😂😂😂', '🔥🔥🔥', 'lol', 'POGGERS', 'this is peak'],
    still: ['bro is AFK??', 'hello??', 'did he fall asleep', 'MOVE 😭', 'is the stream frozen', 'go go go', 'chat he is thinking', 'loading…'],
    run: ['SPEED', 'zoom zoom', 'bro is sprinting 💨', 'run forrest run', 'so fast'],
    jump: ['jump jump jump', 'parkour!!', 'bro thinks hes a frog 🐸', 'nice jump', 'BUNNY HOP'],
    fall: ['💀💀💀', 'he fell lmao', 'ouch', 'gravity said no', 'RIP knees'],
    chase: ['RUN RUN RUN', 'BEHIND YOU!!!', 'HE\'S RIGHT THERE', 'bro is getting chased 😱', 'HIDE', 'LOOK BEHIND YOU', 'NOOOO', 'he\'s gonna get you', 'GO GO GO GO'],
    caught: ['F', 'F in chat', 'RIP 💀', 'nooooo', 'L', 'he got you 😭', 'unlucky', 'skill issue 😂', 'press F'],
    lose: ['GG 💀', 'try again!!', 'F', 'so close', 'run it back'],
    win: ['GG!!!', 'W W W W', 'LETS GOOOO', 'CLUTCH', 'HE DID IT', '🏆🏆🏆', 'insane', 'GOAT', 'gg ez'],
    item: ['ooh what\'s that', 'nice loot', 'he got it!', 'W item', 'what does it do??'],
    near: ['look at the %', 'press E on the %!', 'what\'s that % for', 'go to the %', 'the % is sus 🤨'],
    msg: ['what was that??', 'did you hear that', 'huh?', 'chat what happened', '👀'],
    hint: ['chat says: %', 'bro just %', 'we gotta %', '% LETS GO'],
    sub: ['just subscribed! 🎉', 'subscribed for 3 months!', 'is now a member! ⭐'],
    editor: ['what are we building today', 'bro is making a game 🔥', 'add a giant cube', 'make the neighbour faster lol', 'is this unity??', 'game dev arc', 'add more explosions', 'put me in the game!!', 'press play press play', 'can you add a dragon 🐉', 'W editor', 'make it harder', 'add a secret room', 'this is gonna be a banger'],
    coding: ['bro is CODING 👨‍💻', 'hacker mode', 'he types so fast', 'is that python?', 'don\'t forget the end', 'big brain code 🧠', 'chat is this real coding', 'the bugs are coming 🐛', 'type faster 😂', 'when start…'],
    hub: ['what game are we playing', 'pick angry neighbour!!', 'play schoolyard scramble', 'make a new game!!', 'so many games 😮', 'click one click one', 'which one chat?', 'new project new project', 'open the last one'],
    pause: ['why did you pause 😭', 'bathroom break?', 'unpause!!', 'chat he paused', 'brb?', 'go back in!!', 'pause gang', 'we waiting…', 'the neighbour is waiting too 😂'],
    photo: ['say cheese 📸', 'nice pic!!', 'photography arc', 'make it a thumbnail', 'that angle tho 🔥', 'post it!!', 'the lighting 😍', 'use a filter'],
    monkey: ['the monkey is cooking 🐒', 'GO MONKEY GO', 'monkey speedrun', 'bro let the monkey play 😂', '🐒🐒🐒', 'monkey > streamer', 'monkey smarter than me', 'can the monkey beat it??', 'monkey diff', 'crouch jump!!'],
    spectate: ['spectator mode 👀', 'drone shot 🎥', 'cinematic 🔥', 'the camera work 😍', 'watch the monkey!!', 'switch camera'],
    crash: ['NOOO', '💀💀💀', 'so close 😭', 'again again', 'that spike tho', 'skill issue 😂', 'F', 'unlucky', 'he clicked too early', 'run it back'],
    dash: ['the timing 🔥', 'click click click', 'bro is locked in', 'this part is so hard', 'the wave part 😭', 'dont choke dont choke', 'he memorised it', 'fluke from 50?', 'the song is a banger', 'new best incoming', 'my hands are sweating', 'one more attempt'],
    dashmenu: ['play final pulse!!', 'do a demon', 'what level next', 'try zig zag', 'change your icon', 'pick the hard one 😈'],
    dashedit: ['bro is making a level 🔥', 'add more spikes', 'put a wave part', 'is it even possible 😂', 'verify it!!', 'add slopes'],
    reply: ['hi!!', 'HI %', 'we love you %', 'W %', '%!!! 👋', 'ok %', 'yes!!', 'lol true', 'agreed', 'no way 😂', 'chat he said hi'],
    tip: ['donated 5 coins: "do a flip"', 'donated 10 coins: "say hi to my mom"', 'donated 2 coins: "jump 10 times"', 'donated 50 coins: "W streamer"']
  };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function liveCss() {
    if (document.getElementById('fz15css')) return; const st = document.createElement('style'); st.id = 'fz15css';
    st.textContent = `.fz15{position:absolute;right:10px;top:110px;width:270px;bottom:120px;z-index:60;pointer-events:none;display:flex;flex-direction:column;gap:6px;font:700 13px "Nunito",sans-serif}
.fz15 .bar{display:flex;gap:6px;align-items:center;background:#000a;color:#fff;border-radius:10px;padding:6px 10px}.fz15 .live{background:#e53935;color:#fff;border-radius:6px;padding:1px 7px;font-weight:900;animation:fz15p 1.2s infinite}
@keyframes fz15p{50%{opacity:.6}}.fz15 .chat{flex:1;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:3px;background:linear-gradient(#0000 30%,#0008);border-radius:10px;padding:8px}
.fz15 .m{color:#fff;text-shadow:0 1px 2px #000;line-height:1.25;word-wrap:break-word;animation:fz15in .2s}.fz15 .m b{margin-right:4px}.fz15 .m.al{background:#7c4dffcc;border-radius:8px;padding:4px 6px}
@keyframes fz15in{from{transform:translateX(20px);opacity:0}}.fz15cam{position:absolute;left:12px;bottom:90px;width:200px;height:150px;border-radius:14px;overflow:hidden;border:3px solid #e53935;z-index:60;background:#222;pointer-events:none;display:flex;align-items:center;justify-content:center}
.fz15cam video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}.fz15cam .face{font-size:84px;transition:transform .2s}.fz15cam .tag{position:absolute;left:6px;bottom:6px;background:#000a;color:#fff;font:800 12px "Nunito",sans-serif;border-radius:6px;padding:2px 6px}
.fz15g{position:fixed;top:56px;bottom:auto;height:min(62vh,520px);width:250px;z-index:2147483000;right:10px}.fz15g.left{right:auto;left:10px}.fz15g.mini{height:auto}.fz15g.mini .chat,.fz15g.mini .gbar,.fz15g.mini .say{display:none}
.fz15g .chat{background:linear-gradient(#0003,#000b)}.fz15g .btn{pointer-events:auto;cursor:pointer;background:#ffffff22;border:0;color:#fff;border-radius:6px;font:800 12px "Nunito",sans-serif;padding:1px 6px}.fz15g .btn:hover{background:#ffffff44}
.fz15g .say{pointer-events:auto;background:#000b;color:#fff;border:1px solid #ffffff33;border-radius:8px;padding:5px 8px;font:700 12px "Nunito",sans-serif;outline:none}.fz15g .m.me{background:#e53935cc;border-radius:8px;padding:4px 6px}
.fz15 .goal{height:8px;background:#ffffff33;border-radius:5px;overflow:hidden}.fz15 .goal i{display:block;height:100%;background:linear-gradient(90deg,#ff6fb5,#ffd23f);width:0}`;
    document.head.appendChild(st);
  }
  /* ---------- 💬 the chat dock: Livestream chat over ALL of Fizz (Hub, editor, menus, pause, photo mode, games) */
  const D = K.liveDock = { el: null, chat: null, viewers: 80 + Math.floor(Math.random() * 400), subs: 0, start: Date.now(), gameTick: 0, rt: null, typed: 0, next: 0, vnext: 0 };
  D.active = () => { const c = liveCfg(); return !!(c.on && c.everywhere !== false); };
  D.ensure = function () {
    if (D.el && D.el.isConnected) return D.el;
    liveCss(); const cfg = liveCfg();
    const el = document.createElement('div'); el.className = 'fz15 fz15g' + (cfg.dockLeft ? ' left' : '') + (cfg.dockMini ? ' mini' : '');
    el.innerHTML = '<div class="bar"><span class="live">● LIVE</span><span class="vw">👁 0</span><span class="tm">0:00</span><span style="margin-left:auto;display:flex;gap:3px"><button class="btn sd" title="Move chat to the other side">⇄</button><button class="btn mn" title="Hide or show the chat">–</button></span></div><div class="bar gbar" style="flex-direction:column;align-items:stretch;gap:3px"><span class="gl">🎯 Follower goal</span><div class="goal"><i></i></div></div><div class="chat"></div><input class="say" maxlength="80" placeholder="💬 Say something to chat…">';
    const stop = e => e.stopPropagation();
    for (const ev of ['pointerdown', 'mousedown', 'click', 'keydown', 'keyup', 'keypress', 'wheel']) el.querySelectorAll('.btn,.say').forEach(b => b.addEventListener(ev, stop));
    el.querySelector('.sd').onclick = () => { const c = liveCfg(); c.dockLeft = !c.dockLeft; saveCfg(c); el.classList.toggle('left', !!c.dockLeft); };
    el.querySelector('.mn').onclick = () => { const c = liveCfg(); c.dockMini = !c.dockMini; saveCfg(c); el.classList.toggle('mini', !!c.dockMini); };
    const inp = el.querySelector('.say');
    inp.addEventListener('keydown', e => {
      if (e.key === 'Escape') { inp.blur(); return; }
      if (e.key !== 'Enter') return; const t = inp.value.trim(); if (!t) return; inp.value = '';
      D.push({ who: liveCfg().name || 'You', text: t, me: true, color: '#fff' });
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) setTimeout(() => D.push({ who: rnd(NAMES), text: vary(rnd(POOL.reply).replace('%', liveCfg().name || 'streamer')) }), 500 + i * 450 + Math.random() * 400);
      D.viewers += 3;
    });
    (document.fullscreenElement || document.body).appendChild(el);
    D.el = el; D.chat = el.querySelector('.chat');
    if (!D.chat.children.length) { D.push({ who: rnd(NAMES), text: 'first!!' }); D.push({ who: rnd(NAMES), text: 'hi ' + (cfg.name || 'streamer') + '!!' }); }
    return el;
  };
  D.remove = function () { if (D.el) D.el.remove(); D.el = D.chat = null; };
  D.push = function (m) {
    if (!D.chat) return;
    const d = document.createElement('div'); d.className = 'm' + (m.al ? ' al' : '') + (m.me ? ' me' : '');
    const b = document.createElement('b'); b.textContent = m.who + ':'; b.style.color = m.color || COLORS[Math.abs(hash(m.who)) % COLORS.length];
    d.appendChild(b); d.appendChild(document.createTextNode(' ' + m.text)); D.chat.appendChild(d);
    while (D.chat.children.length > 16) D.chat.firstChild.remove();
  };
  D.clock = () => { const s = Math.floor((Date.now() - D.start) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  D.draw = function () {
    if (!D.el) return; D.el.querySelector('.vw').textContent = '👁 ' + D.viewers.toLocaleString(); D.el.querySelector('.tm').textContent = D.clock();
    const goal = 10 + Math.floor(D.subs / 10) * 10; D.el.querySelector('.gl').textContent = '🎯 Follower goal: ' + D.subs + ' / ' + goal; D.el.querySelector('.goal i').style.width = Math.min(100, D.subs / goal * 100) + '%';
  };
  /** where are we? decides what chat talks about when no game is running */
  D.where = function () {
    const rt = D.rt && !D.rt.disposed ? D.rt : null;
    if (rt && rt.k5 && rt.k5.photo) return 'photo';
    if (rt && rt.k3 && rt.k3.spec && rt.k3.pilot) return 'spectate';
    if (rt && rt.paused && !rt.ended) return 'pause';
    const hub = document.getElementById('hub'); if ((hub && !hub.hidden && hub.offsetParent !== null) || /\/hub\//.test(location.pathname)) return 'hub';
    if (!window.FizzStudio) return 'idle'; // a game in its own window: nobody is building anything here
    if (Date.now() - D.typed < 2500) return 'coding';
    return 'editor';
  };
  document.addEventListener('keydown', e => { const t = e.target; if (t && (t.closest && (t.closest('.CodeMirror') || t.closest('textarea')))) D.typed = Date.now(); }, true);
  document.addEventListener('fullscreenchange', () => { if (D.el) (document.fullscreenElement || document.body).appendChild(D.el); });
  setInterval(() => {
    if (!D.active()) { if (D.el) D.remove(); return; }
    D.ensure(); const now = Date.now();
    if (now > D.vnext) { D.vnext = now + 1500; if (now - D.gameTick > 1200) { D.viewers = Math.max(12, Math.round(D.viewers * (0.985 + Math.random() * 0.03) + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 4)); if (Math.random() < 0.04) { D.subs++; D.push({ who: rnd(NAMES), text: rnd(POOL.sub), al: true }); } } D.draw(); }
    // while a game is running, the game's own chat (below) does the talking
    if (now - D.gameTick < 1200 && D.where() !== 'photo' && D.where() !== 'pause') return;
    if (now < D.next) return; D.next = now + 1100 + Math.random() * 1700;
    const w = D.where(); D.push({ who: rnd(NAMES), text: vary(rnd(Math.random() < 0.25 ? POOL.idle : POOL[w] || POOL.idle)) });
  }, 250);

  /** turn the stream overlay on or off for this game */
  K.live = function (rt, on) {
    const k = rt.k15 = rt.k15 || {};
    if (!on) { if (k.dock) { D.viewers = k.viewers; D.subs = k.subs; if (D.rt === rt) D.rt = null; } else if (k.el) k.el.remove(); if (k.cam) k.cam.remove(); if (k.stream) k.stream.getTracks().forEach(t => t.stop()); k.on = false; k.el = k.cam = k.stream = null; k.dock = false; return; }
    if (k.on || !rt.kit || !rt.kit.ui) return; k.on = true; liveCss();
    const cfg = liveCfg(); k.cfg = cfg; k.dock = cfg.everywhere !== false;
    k.viewers = k.dock ? D.viewers : 80 + Math.floor(Math.random() * 400); k.subs = k.dock ? D.subs : 0; k.queue = []; k.t = 0; k.start = rt.time; k.flood = null; k.seenNear = new Set(); k.lastEvt = {};
    let el;
    if (k.dock) { el = D.ensure(); D.rt = rt; }
    else {
      el = document.createElement('div'); el.className = 'fz15';
      el.innerHTML = '<div class="bar"><span class="live">● LIVE</span><span class="vw">👁 0</span><span class="tm" style="margin-left:auto">0:00</span></div><div class="bar" style="flex-direction:column;align-items:stretch;gap:3px"><span class="gl">🎯 Follower goal</span><div class="goal"><i></i></div></div><div class="chat"></div>';
      rt.kit.ui.appendChild(el);
    }
    k.el = el; k.chat = el.querySelector('.chat');
    if (cfg.cam !== 'none') {
      const cam = document.createElement('div'); cam.className = 'fz15cam'; cam.innerHTML = '<div class="face">😀</div><div class="tag">🎥 ' + (cfg.name || 'You') + '</div>'; rt.kit.ui.appendChild(cam); k.cam = cam; k.face = cam.querySelector('.face');
      if (cfg.cam === 'webcam' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false }).then(s => { if (!k.on) { s.getTracks().forEach(t => t.stop()); return; } k.stream = s; const v = document.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = s; k.face.replaceWith(v); k.face = null; }).catch(() => { push(rt, { who: 'Fizz', text: '(no webcam: showing your avatar instead)', al: true }); });
      }
    }
    if (!k.dock) { push(rt, { who: rnd(NAMES), text: 'first!!' }); push(rt, { who: rnd(NAMES), text: 'hi ' + (cfg.name || 'streamer') + '!!' }); }
    else push(rt, { who: rnd(NAMES), text: rnd(['game time!!', 'LETS PLAY', 'ooh this game', 'here we go 🎮', 'GLHF']) });
  };
  function push(rt, m) {
    const k = rt.k15; if (!k || !k.chat) return;
    if (k.dock) { if (!D.active()) return; if (!D.chat || !D.chat.isConnected) { D.ensure(); k.el = D.el; k.chat = D.chat; } D.push(m); return; }
    const d = document.createElement('div'); d.className = 'm' + (m.al ? ' al' : '');
    const b = document.createElement('b'); b.textContent = m.who + ':'; b.style.color = m.color || COLORS[Math.abs(hash(m.who)) % COLORS.length];
    d.appendChild(b); d.appendChild(document.createTextNode(' ' + m.text)); k.chat.appendChild(d);
    while (k.chat.children.length > 14) k.chat.firstChild.remove();
  }
  function hash(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; }
  /** chat-ify a line: random caps, emoji, repeats, little typos (so 20 people saying it doesn't look copy-pasted) */
  function vary(s) {
    let t = String(s); const r = Math.random();
    if (r < 0.15) t = t.toUpperCase(); else if (r < 0.25) t = t.toLowerCase();
    if (Math.random() < 0.2) t += ' ' + rnd(['!!', '!!!', '😱', '😂', '💀', '🔥', '👀', 'lol']);
    if (Math.random() < 0.08) t = t + ' ' + t;
    if (Math.random() < 0.08 && t.length > 4) { const i = 1 + Math.floor(Math.random() * (t.length - 2)); t = t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2); }
    return t;
  }
  /** "makeChatSay a, b, c": for a few seconds most of chat says these (with little changes) */
  K.chatFlood = function (rt, lines, secs) {
    const k = rt.k15; if (!k || !k.on) return;
    const lst = lines.map(x => L.toText(x)).filter(Boolean); if (!lst.length) return;
    k.flood = { lines: lst, until: rt.time + (secs || 4) }; k.viewers += 5 + Math.floor(Math.random() * 20);
  };
  K.chatSay = function (rt, text, who) { const k = rt.k15; if (!k || !k.on) return; push(rt, { who: who ? L.toText(who) : rnd(NAMES), text: L.toText(text) }); };
  function say(rt, pool, rep) { const k = rt.k15; const t = rnd(POOL[pool] || POOL.idle); push(rt, { who: rnd(NAMES), text: vary(rep ? t.replace('%', rep) : t) }); k.lastPool = pool; }
  function event(rt, kind, rep, n) { const k = rt.k15; if (!k || !k.on) return; if (rt.time - (k.lastEvt[kind] || -99) < (kind === 'chase' ? 6 : 3)) return; k.lastEvt[kind] = rt.time; k.burst = { pool: kind, rep, left: n || 3 + Math.floor(Math.random() * 4) }; k.viewers += kind === 'win' ? 300 : kind === 'chase' ? 40 : 8; if (k.face) k.face.textContent = { chase: '😱', caught: '😭', crash: '😵', lose: '😭', win: '🤩', fall: '😵', item: '😮', jump: '😆', near: '🤔', msg: '😳' }[kind] || '😀'; }
  K.liveEvent = (rt, kind, rep) => event(rt, kind, rep);

  K.hook('start', rt => {
    if (!rt.kit || !rt.kit.ui || rt.opts.isEditorView) return;
    const cfg = liveCfg(); if (cfg.on) K.live(rt, true);
    // listen for game events
    if (!rt.vm || rt._k15wrap) return; rt._k15wrap = true;
    const bc = rt.vm.broadcast.bind(rt.vm);
    rt.vm.broadcast = function (m, ...a) { if (rt.k3) rt.k3.gen = (rt.k3.gen || 0) + 1; const k = rt.k15; if (k && k.on && Math.random() < 0.35 && !/^(guards|story|spotted|duck|hoop)/i.test(String(m))) event(rt, 'msg'); if (k && k.on && /caught/i.test(String(m))) event(rt, 'caught'); if (k && k.on && /spotted|chase/i.test(String(m))) event(rt, 'chase'); return bc(m, ...a); };
    const end = rt.endGame.bind(rt);
    rt.endGame = function (won, text) { if (rt.k15 && rt.k15.on) { event(rt, won ? 'win' : 'lose'); for (let i = 0; i < 6; i++) setTimeout(() => say(rt, won ? 'win' : 'lose'), i * 250); } return end(won, text); };
  });
  K.hook('dispose', rt => { if (rt.k15) K.live(rt, false); });
  K.hook('post', (rt, dt) => {
    const k = rt.k15; if (!k || !k.on) return; // games without a player character (Pulse Dash, puzzles, menus) are games too
    if (k.dock) { D.gameTick = Date.now(); D.rt = rt; if (!D.el || !D.el.isConnected) { if (!D.active()) return; D.ensure(); } k.el = D.el; k.chat = D.chat; }
    const pl = rt.player && !rt.player.destroyed ? rt.player : null, c = pl && pl.ctrl, p = pl && rt.posOf(pl);
    // what is the streamer doing?
    k.sense = (k.sense || 0) - dt;
    if (pl && k.sense <= 0) {
      k.sense = 0.5;
      const v = pl.body ? Math.hypot(pl.body.velocity.x, pl.body.velocity.z) : 0;
      k.stillT = v < 0.3 ? (k.stillT || 0) + 0.5 : 0;
      if (k.stillT > 12) { event(rt, 'still'); k.stillT = 0; }
      if (c && v > (c.walkSpeed || 4) * 1.2 && Math.random() < 0.15) event(rt, 'run');
      if (k.lastY !== undefined && k.lastY - p.y > 4 && c && c.grounded) event(rt, 'fall');
      if (c && c.grounded) k.lastY = p.y;
      if (c && !c.grounded && Math.random() < 0.1) event(rt, 'jump');
      // enemies close by and coming for you
      for (const e of rt.kit.entries) { if (e.c.type !== 'AIBrain' || !e.st || !e.st.state || e.off) continue; if (/chase/i.test(e.st.state.action || '') || /chase/i.test(e.st.state.name || '')) { const q = rt.posOf(e.o); if (Math.hypot(q.x - p.x, q.z - p.z) < 14) { event(rt, 'chase'); break; } } }
      // interesting things nearby
      for (const e of rt.kit.entries) { if (!e.spec || !e.spec.interact || k.seenNear.has(e.o.id) || e.o.destroyed) continue; const q = rt.posOf(e.o); if (Math.hypot(q.x - p.x, q.z - p.z, q.y - p.y) < 3.5) { k.seenNear.add(e.o.id); if (Math.random() < 0.5) event(rt, 'near', e.o.name, 2); break; } }
      // items in the bag
      const inv = K.inv ? K.inv(rt) : null, n = inv ? inv.items.reduce((s, x) => s + (x.count || 1), 0) : 0;
      if (k.items !== undefined && n > k.items) event(rt, 'item');
      k.items = n;
    }
    // viewers drift, followers trickle in
    k.vt = (k.vt || 0) - dt;
    if (k.vt <= 0) {
      k.vt = 1.5; k.viewers = Math.max(12, Math.round(k.viewers * (0.985 + Math.random() * 0.03) + (Math.random() < 0.5 ? 1 : -1) * Math.random() * 4));
      const vw = k.el.querySelector('.vw'), tm = k.el.querySelector('.tm'), s = Math.floor(rt.time - k.start);
      vw.textContent = '👁 ' + k.viewers.toLocaleString(); tm.textContent = k.dock ? D.clock() : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (k.dock) { D.viewers = k.viewers; D.subs = k.subs; }
      if (Math.random() < 0.05) { k.subs++; push(rt, { who: rnd(NAMES), text: rnd(POOL.sub), al: true }); }
      else if (Math.random() < 0.02) push(rt, { who: rnd(NAMES), text: rnd(POOL.tip), al: true });
      const goal = 10 + Math.floor(k.subs / 10) * 10; k.el.querySelector('.gl').textContent = '🎯 Follower goal: ' + k.subs + ' / ' + goal; k.el.querySelector('.goal i').style.width = Math.min(100, k.subs / goal * 100) + '%';
    }
    // the chat itself
    k.t -= dt;
    if (k.t <= 0) {
      const busy = k.flood && rt.time < k.flood.until;
      k.t = busy ? 0.12 + Math.random() * 0.15 : k.burst ? 0.25 + Math.random() * 0.3 : 0.9 + Math.random() * 1.6;
      if (busy && Math.random() < 0.85) push(rt, { who: rnd(NAMES), text: vary(rnd(k.flood.lines)) });
      else if (k.queue.length) push(rt, { who: rnd(NAMES), text: k.queue.shift() });
      else if (k.burst && k.burst.left > 0) { say(rt, k.burst.pool, k.burst.rep); if (--k.burst.left <= 0) k.burst = null; }
      else if (rt.k3 && rt.k3.pilot && Math.random() < 0.35) say(rt, rt.k3.spec && Math.random() < 0.4 ? 'spectate' : 'monkey');
      else {
        // sometimes repeat what the game's objective says
        const obj = rt.objects.find(o => o.ui && /objective|goal/i.test(o.name || '') && o.uiEl);
        if (obj && Math.random() < 0.08) { const t = (obj.uiEl.textContent || '').replace(/^[^a-zA-Z]+/, '').split(/[,.!:;]/)[0].toLowerCase().trim().slice(0, 34); if (t.length > 3) push(rt, { who: rnd(NAMES), text: rnd(POOL.hint).replace('%', t) }); else say(rt, 'idle'); } else say(rt, rt.pulse && rt.pulse.root && rt.pulse.root.isConnected && Math.random() < 0.6 ? (rt.pulse.screen === 'editor' ? 'dashedit' : rt.pulse.screen === 'play' ? 'dash' : 'dashmenu') : 'idle');
        if (k.face && Math.random() < 0.2) k.face.textContent = rnd(['😀', '😄', '🙂', '😎', '🤪']);
      }
    }
    // smarter chat with the game's own AI key (Project settings › Web & AI), every 20 s
    if (k.cfg && k.cfg.ai && K.apiKey && K.askAI && rt.project.api) {
      const key = K.apiKey(rt, rt.project.api.aiKey || 'AI');
      if (key && !k.aiBusy && rt.time - (k.aiT || -99) > 20) {
        k.aiT = rt.time; k.aiBusy = true;
        const recent = [...k.chat.children].slice(-6).map(x => x.textContent).join(' | ');
        const prompt = 'You write fake LIVESTREAM CHAT messages for a kid-friendly video game stream. The game is "' + (rt.project.name || 'a game') + '". Recent chat: ' + recent + '. Write 6 short, funny, kid-friendly chat messages (max 8 words each) reacting to the stream. One message per line, no names, no numbering.';
        K.askAI(rt, prompt, 'You write short, kind, funny livestream chat messages for kids. Never rude.').then(txt => { for (const line of String(txt || '').split('\n').map(s => s.replace(/^[-*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 6)) k.queue.push(line); }).catch(() => { k.cfg.ai = false; }).then(() => { k.aiBusy = false; });
      }
    }
  });

  /* ---------- 💬 Chat Trigger part: chat says something when you get close (no code needed) */
  K.def('ChatTrigger', {
    label: 'Stream Chat Trigger', icon: 'sparkle', cat: 'Fun',
    desc: 'Livestream mode: when the player gets close, most of the stream chat says these lines.',
    defaults: { radius: 10, lines: 'BRO LOOK BEHIND YOU\nYOOOO\nlook at that!!\nlolololol', seconds: 4, once: true },
    fields: [{ k: 'radius', label: 'How close (m)', type: 'number', step: 1, min: 1 }, { k: 'lines', label: 'Chat says', type: 'textarea', hint: 'One message per row' }, { k: 'seconds', label: 'For how long (s)', type: 'number', step: 1, min: 1 }, { k: 'once', label: 'Only once', type: 'bool' }],
    update(rt, o, c, st) {
      if (!rt.k15 || !rt.k15.on || !rt.player || (c.once && st.done)) return;
      const p = rt.posOf(o), q = rt.posOf(rt.player), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), inside = d < (+c.radius || 10);
      if (inside && !st.inside) { st.done = true; K.chatFlood(rt, String(c.lines || '').split('\n'), +c.seconds || 4); }
      st.inside = inside;
    }
  });

  /* ---------- code commands */
  K.command((rt, def) => {
    // scripts' "when start" can run before the overlay: switch it on right away if Livestream mode is on
    const live = () => { if (!(rt.k15 && rt.k15.on) && liveCfg().on && rt.kit && rt.kit.ui) K.live(rt, true); return !!(rt.k15 && rt.k15.on); };
    def('makeChatSay,chatFlood', (ctx, t, a) => { if (live()) K.chatFlood(rt, a); }, { global: true });
    def('chatSay', (ctx, t, a) => { if (live()) K.chatSay(rt, a[0], a[1]); }, { global: true });
    def('setViewers', (ctx, t, a) => { if (live()) rt.k15.viewers = Math.max(0, Math.round(+a[0] || 0)); }, { global: true });
    def('isLive', () => live(), { global: true });
    def('viewers', () => (live() ? rt.k15.viewers : 0), { global: true });
  });
}

/* docs for the stream commands (separate so it runs after the docs module is ready) */
(function (root) {
  'use strict';
  const F = root.Fizz; if (!F || !F.Docs || !F.Docs.addCategory || F.__k15docs) return; F.__k15docs = true;
  const Cm = (name, syntax, desc, example) => ({ name, syntax, desc, example, kind: 'command' });
  try {
    F.Docs.addCategory({ id: 'k15live', title: '📺 Livestream chat', blurb: 'For Livestream mode (Hub › Settings, or the 🛠 mod menu while testing). When the player isn\'t "live", these do nothing, so they never break a game.', items: [
      Cm('makeChatSay', 'makeChatSay "line 1", "line 2", …', 'For a few seconds most of the stream chat spams these lines (with random CAPS, typos and emoji so it looks real).', 'when start\n    wait until distanceTo(Red Cube) < 50\n    makeChatSay "BRO LOOK BEHIND THE WINDOW", "YOOOO", "Look behind the window!", "lolololol"\nend'),
      Cm('chatSay', 'chatSay "text", "name"', 'One chat message. Leave out the name for a random viewer.', 'when message "door opened"\n    chatSay "omg it opened", "Vortrox92"\nend'),
      Cm('isLive', 'isLive()', 'yes when Livestream mode is on.', 'when start\n    if isLive()\n        chatSay "welcome to the stream!"\n    end\nend'),
      Cm('viewers', 'viewers()', 'How many (pretend) viewers are watching.', 'every 10 seconds\n    if viewers() > 1000\n        give "Streamer Trophy"\n    end\nend'),
      Cm('setViewers', 'setViewers 5000', 'Change the viewer count.', 'when message "boss"\n    setViewers 99999\nend')
    ] });
    F.Docs.addCategory({ id: 'k15lang', title: '🧠 More code power', blurb: 'Waiting for things, timers, tests, classes, sharing code between scripts, saving, data tables and pooling.', items: [
      Cm('wait until', 'wait until pages >= 7', 'Waits right here until it\'s true.', 'when start\n    wait until pages >= 7\n    say "Got them all!", 2\nend'),
      Cm('wait for message', 'wait for message "door open"', 'Waits until that message is sent (the value sent with it is in `data`).', 'when start\n    wait for message "door open"\n    playSound "creak"\nend'),
      Cm('after', 'after 5 seconds as "boom"', 'Runs the code inside later, without stopping the rest of the script. Give it a name to cancel it.', 'when touch "Player"\n    after 3 seconds as "boom"\n        say "BOOM!", 1\n    end\n    say "Run!", 1\nend'),
      Cm('cancel', 'cancel "boom"', 'Stops an `after` that hasn\'t happened yet.', 'when message "defused"\n    cancel "boom"\nend'),
      Cm('expect', 'expect pages == 0, "starts with no pages"', 'A test: shows ✅ or ❌ in the Console, so you know nothing broke.', 'when start\n    expect pages == 0, "starts with no pages"\n    expect Player.y > 0\nend'),
      Cm('message with data', 'when message "hit" with damage', 'Send a value along with a message: broadcast "hit", 25', 'when message "hit" with damage\n    health = health - damage\nend'),
      Cm('saved global', 'saved global coins = 0', 'Remembered on this device even after you close the game. resetSaved forgets them.', 'saved global coins = 0\nsaved global bestTime = 999'),
      Cm('use', 'use "Helpers"', 'Borrow the functions and classes of another script, so you write them once.', 'use "Helpers"\n\nwhen start\n    celebrate()\nend'),
      Cm('class', 'class Enemy … end', 'Your own kind of thing, with values and functions. Make one with Enemy(). A function called setup runs when it\'s made.', 'class Pet\n    name = "Rex"\n    hunger = 5\n    function feed(n)\n        hunger = hunger - n\n    end\nend\n\nwhen start\n    dog = Pet()\n    dog.feed(2)\n    say dog.name + " hunger: " + dog.hunger, 2\nend'),
      Cm('component', 'component "Spinner", "Spins things"', 'Put at the top of a script: it shows up in Add part › My parts, and its settings (like speed = 90) appear in the Inspector.', 'component "Spinner", "Spins things around"\nspeed = 90\n\nevery frame\n    me.turn 0, speed * delta, 0\nend'),
      Cm('table', 'table("Items")', 'Every row of a data table (Edit › Data tables) as a list. Also tableRow("Items", "Sword") and tableValue("Items", "Sword", "damage").', 'when start\n    for item in table("Items")\n        print item.name + ": " + item.damage\n    end\nend'),
      Cm('pool', 'pool "Bullet", 30', 'Makes copies ahead of time. After this, spawn and destroy just reuse them, which is much faster for bullets and effects.', 'when start\n    pool "Bullet", 30\nend')
    ] });
    F.Docs.addCategory({ id: 'k15monkey', title: '🐒 Your own Test Monkey goals', blurb: 'Write  when monkey "goal name"  and it shows up as a 🎯 button in the 🐒 Chaos Monkeys window (or type the name in its order box). The monkey commands wait until each step is done.', items: [
      Cm('when monkey', 'when monkey "get the best grade"', 'A goal for the Test Monkey. Put monkey commands inside.', 'when monkey "get the best grade"\n    monkeyCollect "Homework Page"\n    monkeyType code\n    monkeyUse "Keypad"\n    monkeyGoTo "Exit Zone"\nend'),
      Cm('monkeyGoTo', 'monkeyGoTo "Name"', 'Walks (and parkours) to an object or a position and touches it.', 'monkeyGoTo "Exit Zone"'),
      Cm('monkeyUse', 'monkeyUse "Name"', 'Walks to it and presses E (doors, keypads, people to talk to…).', 'monkeyUse "Fire Alarm"'),
      Cm('monkeyGrab', 'monkeyGrab "Name"', 'Picks up an item.', 'monkeyGrab "Chocolate Milk"'),
      Cm('monkeyCollect', 'monkeyCollect "Name"', 'Gets every object with that name, nearest first.', 'monkeyCollect "Homework Page"'),
      Cm('monkeyType', 'monkeyType "1234"', 'The next keypad or question box it opens, it types this.', 'monkeyType code'),
      Cm('monkeyChoose', 'monkeyChoose "Hard"', 'The next choice or dialogue, it picks the button with this text.', 'monkeyChoose "Hard"'),
      Cm('monkeyBeat', 'monkeyBeat', 'Reads your code and tries to win.', 'when monkey "speedrun"\n    monkeyBeat\nend'),
      Cm('monkeyLose', 'monkeyLose', 'Loses as fast as it can (runs into whatever makes you lose).', 'when monkey "lose as fast as possible"\n    monkeyLose\nend'),
      Cm('monkeyExplore', 'monkeyExplore 20', 'Wanders around for some seconds.', 'monkeyExplore 30'),
      Cm('monkeySay', 'monkeySay "text"', 'Writes a line in the monkey window.', 'monkeySay "Grade is {grade}"'),
      Cm('monkeyJump / monkeyStop', 'monkeyJump', 'Jump, or stop the monkey.', 'monkeyStop'),
      Cm('isMonkey', 'isMonkey()', 'yes while the Test Monkey is playing.', 'if isMonkey()\n    timeLeft = 999\nend')
    ] });
  } catch (e) { console.error(e); }
})(typeof window !== 'undefined' ? window : globalThis);

/* 🔌 plugins: bits of JavaScript saved in the project that add new parts, commands and tools.
   They run in the editor and in exported games. */
(function (root) {
  'use strict';
  const F = root.Fizz = root.Fizz || {}; if (F.Plugins) return;
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  F.Plugins = {
    loaded: new Map(), errors: new Map(),
    loadProject(P) { for (const pl of (P && P.plugins) || []) if (pl && pl.on !== false) this.load(pl); },
    load(pl) {
      const key = pl.name + ':' + hash(String(pl.code || ''));
      if (this.loaded.has(key)) return this.loaded.get(key);
      let ok = true;
      try { new Function('Fizz', 'K', 'L', 'plugin', String(pl.code || ''))(F, F.Kit, F.Lang, { name: pl.name }); this.errors.delete(pl.name); }
      catch (e) { ok = false; this.errors.set(pl.name, e.message); console.error('Plugin "' + pl.name + '" has a problem:', e); }
      this.loaded.set(key, ok); return ok;
    },
    starter: `// 🔌 A Fizz plugin. It runs when your game loads (in the editor and in exported games).
// Fizz = the engine, K = parts & commands, L = the Fizz language.

// 1) a new command anyone can use in code:   sparkle 20
K.command((rt, def) => {
    def('sparkle', (ctx, me, args) => {
        const n = Math.round(args[0] || 10);
        rt.log('✨ sparkle x' + n);
    }, { global: true });
});

// 2) a new part you can add from "Add part" (Fun section)
K.def('Spinner', {
    label: 'Spinner', icon: 'sparkle', cat: 'Fun',
    desc: 'Spins the object around (made by a plugin)',
    defaults: { speed: 90 },
    fields: [{ k: 'speed', label: 'Degrees per second', type: 'number', step: 10 }],
    update(rt, o, c, st, dt) { o.node.rotation.y += (c.speed || 0) * Math.PI / 180 * dt; }
});
`
  };
})(typeof window !== 'undefined' ? window : globalThis);
