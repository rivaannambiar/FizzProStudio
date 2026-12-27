/*!
 * Fizz Studio — gameplay kit, part 1
 * Ready-made components you add in the Inspector, no code needed:
 * character animation, AI brains with pathfinding, paths and movers, interaction,
 * inventory and items, doors and keys, keypads and combination locks, popups,
 * inspecting objects, hiding spots, survival stats, money, health and damage.
 * Every component also has Fizz commands, so scripts can drive it too.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKitModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, U = Fizz.Util, NF = L.NOT_FOUND;
  const D2R = Math.PI / 180;
  const K = Fizz.Kit = Fizz.Kit || {};
  K.specs = K.specs || {}; K.order = K.order || []; K.cmdDefs = K.cmdDefs || []; K.hooks = K.hooks || { attach: [], pre: [], post: [], key: [], pointer: [], dispose: [], render: [], message: [], start: [] };
  const T = () => Fizz.libs.THREE;

  /** Register a component. */
  K.def = function (type, spec) {
    spec.type = type;
    if (!K.specs[type]) K.order.push(type);
    K.specs[type] = spec;
    Fizz.Components[type] = { label: spec.label, desc: spec.desc, defaults: spec.defaults || {}, kit: true, cat: spec.cat || 'Gameplay' };
  };
  K.command = fn => K.cmdDefs.push(fn);
  K.hook = (name, fn) => K.hooks[name].push(fn);

  /* ---------------- styles for the in-game UI ---------------- */
  const CSS = `
.fzk{position:absolute;inset:0;pointer-events:none;font-family:"Nunito",system-ui,sans-serif;color:#fff;z-index:7}
.fzk *{box-sizing:border-box}
.fzk-prompt{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);background:rgba(20,12,10,.82);padding:8px 16px 8px 8px;border-radius:999px;font:800 15px "Nunito",sans-serif;display:flex;gap:9px;align-items:center;white-space:nowrap}
.fzk-prompt kbd{background:#fbf1e3;color:#2a1a12;border-radius:7px;padding:2px 9px;font:800 14px "JetBrains Mono",monospace;box-shadow:0 2px 0 #b9a48f}
.fzk-toasts{position:absolute;right:16px;top:70px;display:grid;gap:6px;justify-items:end}
.fzk-toast{background:rgba(20,12,10,.8);padding:6px 12px;border-radius:10px;font:800 14px "Nunito",sans-serif;animation:fzkin .25s}
@keyframes fzkin{from{transform:translateX(20px);opacity:0}}
.fzk-modal{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,6,5,.55);pointer-events:auto;animation:fzkfade .2s}
@keyframes fzkfade{from{opacity:0}}
.fzk-hotbar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:5px;pointer-events:auto}
.fzk-slot{width:52px;height:52px;border-radius:11px;background:rgba(20,12,10,.62);border:2px solid rgba(255,255,255,.14);display:grid;place-items:center;position:relative;font-size:26px;cursor:pointer}
.fzk-slot.sel{border-color:#ffd23f;background:rgba(60,40,10,.75)}
.fzk-slot img{width:38px;height:38px;object-fit:contain;image-rendering:auto}
.fzk-slot b{position:absolute;right:4px;bottom:1px;font:800 12px "JetBrains Mono",monospace;text-shadow:0 1px 2px #000}
.fzk-slot i{position:absolute;left:5px;top:2px;font:700 10px "JetBrains Mono",monospace;font-style:normal;opacity:.6}
.fzk-itemname{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);font:400 20px "Lilita One",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.5);transition:opacity .4s}
.fzk-inv{background:#fff7ec;color:#2a1a12;border-radius:20px;padding:20px;width:min(520px,92%);box-shadow:0 10px 0 rgba(0,0,0,.25)}
.fzk-inv h2{margin:0 0 10px;font:400 28px "Lilita One",sans-serif}
.fzk-inv .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}
.fzk-inv .cell{background:#efe2cf;border-radius:12px;height:68px;display:grid;place-items:center;font-size:30px;position:relative}
.fzk-inv .cell b{position:absolute;right:6px;bottom:2px;font:800 12px "JetBrains Mono",monospace}
.fzk-inv .cell img{width:44px;height:44px;object-fit:contain}
.fzk-inv p{margin:12px 0 0;color:#6b5446;font-weight:700}
.fzk-stats{position:absolute;display:grid;gap:6px}
.fzk-stat{display:flex;align-items:center;gap:7px;font:800 13px "Nunito",sans-serif;text-shadow:0 1px 2px #000}
.fzk-stat .ic{width:22px;text-align:center;font-size:18px}
.fzk-stat .bar{width:150px;height:14px;border-radius:999px;background:rgba(0,0,0,.45);overflow:hidden;border:2px solid rgba(255,255,255,.25)}
.fzk-stat .bar i{display:block;height:100%;border-radius:999px;transition:width .2s}
.fzk-money{position:absolute;background:rgba(20,12,10,.62);padding:6px 14px;border-radius:999px;font:400 22px "Lilita One",sans-serif;display:flex;gap:8px;align-items:center}
.fzk-hp{position:absolute;left:0;top:0;width:60px;height:8px;border-radius:9px;background:rgba(0,0,0,.5);overflow:hidden;border:1px solid rgba(255,255,255,.4)}
.fzk-hp i{display:block;height:100%;background:#ff4f5a}
.fzk-keypad{width:250px;border-radius:18px;padding:16px;box-shadow:0 12px 30px rgba(0,0,0,.6)}
.fzk-keypad .screen{height:54px;border-radius:10px;margin-bottom:12px;display:grid;place-items:center;font:700 28px "JetBrains Mono",monospace;letter-spacing:.2em}
.fzk-keypad .title{font:800 13px "Nunito",sans-serif;margin-bottom:8px;opacity:.8;text-align:center}
.fzk-keypad .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fzk-keypad button{height:50px;border-radius:12px;border:0;font:800 22px "JetBrains Mono",monospace;cursor:pointer}
.fzk-keypad.k-modern{background:#1d2128;color:#9cff9c}.k-modern .screen{background:#06140a;color:#7dff8a;box-shadow:inset 0 0 12px #0a3}.k-modern button{background:#2d333d;color:#e8edf3;box-shadow:0 3px 0 #111}
.fzk-keypad.k-rusted{background:linear-gradient(135deg,#6b3b1d,#3e2414);color:#f3c99a}.k-rusted .screen{background:#1a0f08;color:#ff9d4d}.k-rusted button{background:#8a5a34;color:#2a1608;box-shadow:0 3px 0 #3a200e}
.fzk-keypad.k-old{background:#d8cdb5;color:#3a3226}.k-old .screen{background:#a9b38f;color:#1f2a14}.k-old button{background:#efe7d4;color:#3a3226;box-shadow:0 3px 0 #9c9076;font-family:"Lilita One",sans-serif}
.fzk-keypad.k-scifi{background:#0b0f24;color:#5cc8ff;border:2px solid #5cc8ff}.k-scifi .screen{background:#000;color:#5cc8ff;text-shadow:0 0 8px #5cc8ff}.k-scifi button{background:#101a3a;color:#bfe9ff;border:1px solid #2c5a9a}
.fzk-shake{animation:fzkshake .35s}
@keyframes fzkshake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.fzk-popup{max-width:min(520px,90%);max-height:84%;overflow:auto;border-radius:6px;padding:26px 28px;box-shadow:0 14px 40px rgba(0,0,0,.6);position:relative}
.fzk-popup h3{margin:0 0 10px;font:400 26px "Lilita One",sans-serif}
.fzk-popup p{margin:0;white-space:pre-wrap;font:600 18px/1.5 "Patrick Hand","Nunito",sans-serif}
.fzk-popup img{display:block;max-width:100%;max-height:60vh;margin:0 auto 10px;border-radius:4px}
.fzk-popup small{display:block;margin-top:14px;opacity:.55;font:700 12px "Nunito",sans-serif}
.p-paper{background:#fbf3df;color:#3a2c1c;transform:rotate(-1.2deg);background-image:repeating-linear-gradient(transparent 0 29px,#d6c9ad 29px 30px)}
.p-sticky{background:#ffe96b;color:#3a3100;transform:rotate(1.5deg);border-radius:2px}
.p-dark{background:#15110f;color:#fbf1e3;border:1px solid #3a2c24;border-radius:16px}
.p-letter{background:#fff;color:#222;border-top:8px solid #c22f3b}
.p-poster{background:#ffd23f;color:#2a1a12;border:6px solid #2a1a12;text-align:center}
.p-image{background:none;box-shadow:none;padding:0}
.fzk-inspect{position:absolute;left:0;right:0;bottom:22px;text-align:center;pointer-events:none}
.fzk-inspect h3{margin:0;font:400 28px "Lilita One",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.fzk-inspect p{margin:4px auto 0;max-width:560px;font:700 16px "Nunito",sans-serif;text-shadow:0 1px 3px #000}
.fzk-inspect small{display:block;margin-top:8px;opacity:.7;font-weight:700}
.fzk-hide{position:absolute;inset:0;pointer-events:none}
.h-locker{background:linear-gradient(#000 0 22%,transparent 22% 26%,#000 26% 36%,transparent 36% 40%,#000 40% 50%,transparent 50% 54%,#000 54% 64%,transparent 64% 68%,#000 68%)}
.h-closet{background:repeating-linear-gradient(90deg,#0a0705 0 8%,transparent 8% 10%)}
.h-bed{background:linear-gradient(#000 0 58%,transparent 58%)}
.h-box{background:radial-gradient(ellipse 18% 12% at 50% 50%,transparent 95%,#000 100%)}
.fzk-hide.v{box-shadow:inset 0 0 160px 60px #000}
`;
  K.css = function () {
    if (document.getElementById('fizz-kit-css')) return;
    const st = document.createElement('style'); st.id = 'fizz-kit-css'; st.textContent = CSS + (K.css2 || '');
    document.head.appendChild(st);
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  K.el = el;

  /* ---------------- per-game setup ---------------- */
  K.attachRuntime = function (rt) {
    K.css();
    const ui = el('div', 'fzk');
    rt.overlay.appendChild(ui);
    rt.kit = { entries: [], ui, modal: 0, modals: [], focus: null, prompt: null, toasts: el('div', 'fzk-toasts'), nav: null, navDirty: true, navTime: -9, msgs: [], inspect: null, hiding: null };
    ui.appendChild(rt.kit.toasts);
    const vm = rt.vm, orig = vm.broadcast.bind(vm);
    vm.broadcast = (m, d) => { orig(m, d); for (const fn of K.hooks.message) { try { fn(rt, L.toText(m), d); } catch (e) { console.error(e); } } };
    rt.inputBlocked = () => !!(rt.kit && (rt.kit.modal > 0 || rt.kit.cine || rt.kit.hiding || rt.kit.driving || rt.kit.seated || rt.kit.chess || rt.kit.scaring || rt.kit.k16catch));
  };
  K.installCommands = function (rt) {
    const def = (names, fn, extra) => { const list = names.split(','); for (const n of list) rt.commands[n.trim().toLowerCase()] = Object.assign({ name: list[0].trim(), fn }, extra || {}); };
    const H = helpers(rt);
    for (const fn of K.cmdDefs) fn(rt, def, H);
  };
  function helpers(rt) {
    const num = (a, i, c, w, n, d) => L.argNum(a, i, c, w, n, d);
    const txt = (a, i, c, w, n, d) => L.argText(a, i, c, w, n, d);
    const E = (msg, n, hint) => new L.FizzError(msg, n && n.line, n && n.col, hint);
    const obj = (v, c, n) => {
      if (L.isObj(v)) return v;
      if (typeof v === 'string') { const o = rt.findByName(v) || rt.findAll(v)[0]; if (o) return o; throw E(`\`${c}\`: there is nothing called "${v}".`, n); }
      throw E(`\`${c}\` needs an object.`, n);
    };
    const until = (fn, extra) => new L.WaitRequest('until', Object.assign({ done: fn }, extra || {}));
    return { num, txt, E, obj, until };
  }
  /** Finds the kit entry of a component type on an object. */
  K.entry = (o, type) => (o && o.kitEntries ? o.kitEntries.find(e => e.c.type === type && !e.off) : null) || null;
  /** Part settings can use variables: a field set to {pages} reads the variable pages while the game runs,
   *  and text like "You have {pages} pages" fills it in. Also {Chest.gold} or {me.gold}. Unknown names are left as they are. */
  const LIVE = /\{\s*([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)\s*\}/;
  K.varValue = function (rt, o, path) {
    const NO = K.varValue.NO, parts = path.split('.');
    if (parts.length === 1) {
      if (rt.vm && rt.vm.globals.has(path)) return rt.vm.globals.get(path);
      if (o && o.objVars && o.objVars.has(path.toLowerCase())) return o.objVars.get(path.toLowerCase()).v;
      if (o) for (const si of o.scripts || []) if (si.vars.has(path)) return si.vars.get(path);
      return NO;
    }
    const t = parts[0].toLowerCase() === 'me' ? o : (rt.findByName ? rt.findByName(parts[0]) : null);
    if (!t) return NO;
    for (const si of t.scripts || []) if (si.vars.has(parts[1])) return si.vars.get(parts[1]);
    const v = rt.getMember(t, parts[1]); return v === Fizz.Lang.NOT_FOUND ? NO : v;
  };
  K.varValue.NO = {};
  K.liveFields = function (rt, o, c) {
    if (!Object.keys(c).some(k => typeof c[k] === 'string' && LIVE.test(c[k]))) return c;
    return new Proxy(c, { get(t, k) {
      if (k === '__live') return true;
      const v = t[k]; if (typeof v !== 'string' || !LIVE.test(v)) return v;
      const whole = v.match(/^\s*\{\s*([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)\s*\}\s*$/);
      if (whole) { const x = K.varValue(rt, o, whole[1]); return x === K.varValue.NO ? v : (typeof x === 'number' || typeof x === 'boolean' ? x : Fizz.Lang.toText(x)); }
      return v.replace(new RegExp(LIVE.source, 'g'), (m, p) => { const x = K.varValue(rt, o, p); return x === K.varValue.NO ? m : Fizz.Lang.toText(x); });
    } });
  };
  K.attach = function (rt, created) {
    if (!rt.kit) return;
    const fresh = [];
    for (const o of created) {
      for (const c of o.data.components) {
        const spec = K.specs[c.type];
        if (!spec) continue;
        const ent = { o, c: K.liveFields(rt, o, c), raw: c, spec, st: {} };
        (o.kitEntries = o.kitEntries || []).push(ent);
        rt.kit.entries.push(ent);
        // a part switched off in the Inspector waits until a script turns it on
        if (c.enabled === false) { ent.off = true; ent.pendingInit = true; continue; }
        fresh.push(ent);
      }
    }
    for (const ent of fresh) if (ent.spec.init) { try { ent.spec.init(rt, ent.o, ent.c, ent.st); } catch (e) { console.error(e); rt.log('Could not set up ' + ent.spec.label + ' on ' + ent.o.name + ': ' + e.message, 'warn'); } }
    for (const fn of K.hooks.attach) fn(rt, created);
  };
  K.pre = function (rt, dt) {
    const k = rt.kit; if (!k) return;
    for (const fn of K.hooks.pre) fn(rt, dt);
    for (const ent of k.entries) {
      if (ent.o.destroyed || !ent.spec.update || ent.off) continue;
      if (!ent.o.visible && !ent.spec.always) continue;
      try { ent.spec.update(rt, ent.o, ent.c, ent.st, dt); } catch (e) { reportKit(rt, ent, e); }
    }
  };
  K.post = function (rt, dt) {
    const k = rt.kit; if (!k) return;
    for (const ent of k.entries) {
      if (ent.o.destroyed) { if (ent.st.barEl) ent.st.barEl.remove(); continue; }
      if (!ent.spec.late || ent.off) continue;
      try { ent.spec.late(rt, ent.o, ent.c, ent.st, dt); } catch (e) { reportKit(rt, ent, e); }
    }
    for (const fn of K.hooks.post) fn(rt, dt);
    updateInteract(rt);
    if (k.entries.length > 50 && rt.time % 2 < dt) k.entries = k.entries.filter(e => !e.o.destroyed);
  };
  function reportKit(rt, ent, e) {
    if (ent.failed) return;
    ent.failed = true;
    console.error(e);
    rt.reportError({ fizz: true, message: `${ent.spec.label} on "${ent.o.name}" stopped working: ${e.message}`, hint: 'Check its settings in the Inspector.' }, { name: ent.spec.label, obj: ent.o });
  }
  K.onKey = function (rt, key) {
    for (const fn of K.hooks.key) { if (fn(rt, key)) return true; }
    const k = rt.kit;
    if (k && k.modals.length) { const top = k.modals[k.modals.length - 1]; if (top.onKey && top.onKey(key)) return true; if (key === 'escape') { top.close(); return true; } return key !== 'mouse'; }
    if (key === 'e' && k && k.focus && !rt.ended) { doInteract(rt, k.focus); return true; }
    return false;
  };
  K.onPointer = function (rt, ndc) {
    if (rt.kit && rt.kit.modals.length) return true;
    for (const fn of K.hooks.pointer) { if (fn(rt, ndc)) return true; }
    return false;
  };
  K.render = function (rt) { for (const fn of K.hooks.render) fn(rt); };
  K.dispose = function (rt) { for (const fn of K.hooks.dispose) { try { fn(rt); } catch (e) { console.error(e); } } if (rt.kit) for (const ent of rt.kit.entries) if (ent.spec.dispose) { try { ent.spec.dispose(rt, ent.o, ent.c, ent.st); } catch (e) { /* ignore */ } } };
  K.start = function (rt) { for (const fn of K.hooks.start) { try { fn(rt); } catch (e) { console.error(e); } } };

  /* ---------------- modals ---------------- */
  K.openModal = function (rt, content, opts) {
    opts = opts || {};
    const k = rt.kit;
    const wrap = el('div', 'fzk-modal');
    if (opts.clear) wrap.style.background = 'none';
    wrap.appendChild(content);
    wrap.addEventListener('pointerdown', ev => { ev.stopPropagation(); if (ev.target === wrap && opts.closeOnBack !== false) m.close(); });
    k.ui.appendChild(wrap);
    k.modal++;
    if (document.pointerLockElement) document.exitPointerLock();
    const m = { el: wrap, onKey: opts.onKey, closed: false, close() { if (this.closed) return; this.closed = true; wrap.remove(); k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== m); if (opts.onClose) opts.onClose(); } };
    k.modals.push(m);
    return m;
  };
  K.toast = function (rt, text) {
    const t = el('div', 'fzk-toast', text);
    rt.kit.toasts.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  };

  /* ---------------- interaction (press E) ---------------- */
  function interactSpec(ent) { return !ent.off && ent.spec.interact && (!ent.spec.canInteract || ent.spec.canInteract(ent)); }
  function updateInteract(rt) {
    const k = rt.kit, THREE = T();
    let best = null;
    const p = rt.player;
    if (p && !p.destroyed && !k.modal && !k.cine && !rt.ended) {
      if (k.hiding) best = k.hiding.ent;
      else if (k.driving) best = k.driving.ent;
      else if (k.seated) best = k.seated.ent;
      else if (k.chess) best = k.chess.ent;
      else {
        const pp = new THREE.Vector3(); p.node.getWorldPosition(pp);
        const box = new THREE.Box3(), q = new THREE.Vector3();
        const near = ent => { const range = +ent.c.range || ent.spec.range || 2.6; if (ent.o.node.getWorldPosition(q).distanceTo(pp) > range + 6) return false; box.setFromObject(ent.o.node); ent._d = box.isEmpty() ? q.distanceTo(pp) : box.distanceToPoint(pp); return ent._d <= range; };
        const cands = [];
        for (const ent of k.entries) if (!ent.o.destroyed && ent.o.visible && interactSpec(ent) && near(ent) && (!K.canUse || K.canUse(rt, ent.o)) && (!ent.spec.prompt || ent.spec.prompt(rt, ent.o, ent.c, ent.st) !== null)) cands.push(ent);
        for (const o of rt.objects) if (!o.destroyed && o.visible && o.scripts.length && (!K.canUse || K.canUse(rt, o)) && o.scripts.some(s => s.program.byName.interact) && !(o.kitEntries || []).some(e => e.c.type === 'Interactable')) { const ent = { o, c: { range: 2.6 }, spec: { label: 'Use', scriptOnly: true, prompt: () => 'Use' }, st: {} }; if (near(ent)) cands.push(ent); }
        if (cands.length) {
          const fp = p.ctrl && p.ctrl.view === 'first';
          const camPos = rt.camera.position, camDir = new THREE.Vector3(); rt.camera.getWorldDirection(camDir);
          let lookHit = null;
          if (fp) { const hit = rt.pick(0, 0, 4); if (hit) lookHit = hit; }
          let bestScore = Infinity;
          for (const ent of cands) {
            const d = ent._d;
            box.setFromObject(ent.o.node);
            let under = false;
            if (lookHit) { let x = lookHit; while (x) { if (x === ent.o) { under = true; break; } x = x.parent; } }
            const c = box.isEmpty() ? ent.o.node.getWorldPosition(q) : box.getCenter(q);
            const to = c.clone().sub(fp ? camPos : pp); to.y = fp ? to.y : 0;
            const ang = to.lengthSq() > 1e-6 ? camDir.clone().setY(fp ? camDir.y : 0).normalize().angleTo(to.normalize()) : 0;
            if (!under && ang > (fp ? 0.6 : 1.4) && d > 0.6) continue;
            const score = (under ? -10 : 0) + d + ang * 2;
            if (score < bestScore) { bestScore = score; best = ent; }
          }
        }
      }
    }
    k.focus = best;
    const text = best ? (best.spec.prompt ? best.spec.prompt(rt, best.o, best.c, best.st) : best.spec.label) : null;
    if (text !== k.promptText) {
      k.promptText = text;
      if (k.promptEl) k.promptEl.remove();
      k.promptEl = null;
      if (text) {
        const pe = el('div', 'fzk-prompt'); const kb = el('kbd', '', 'E'); pe.append(kb, document.createTextNode(text));
        k.ui.appendChild(pe); k.promptEl = pe;
      }
    }
  }
  function doInteract(rt, ent) {
    if (K.canUse && !K.canUse(rt, ent.o)) return;
    if (ent.spec.scriptOnly) { rt.fireObj(ent.o, 'interact', {}); return; }
    try { ent.spec.interact(rt, ent.o, ent.c, ent.st); } catch (e) { reportKit(rt, ent, e); }
    rt.fireObj(ent.o, 'interact', {});
    rt.kit.promptText = undefined;
  }
  K.doInteract = doInteract;

  /* ---------------- shared game actions used by many components ---------------- */
  K.success = function (rt, what, target, message, o) {
    switch (what) {
      case 'unlock door': case 'open door': {
        const d = target && rt.findByName(target);
        const de = d && K.entry(d, 'Door');
        if (de) { de.st.locked = false; K.doorSet(rt, de, true); } else if (d) rt.setVisible(d, false);
        break;
      }
      case 'show': { const t = target && rt.findByName(target); if (t) rt.setVisible(t, true); break; }
      case 'hide': { const t = target && rt.findByName(target); if (t) rt.setVisible(t, false); break; }
      case 'win': rt.endGame(true, message || ''); break;
      case 'lose': rt.endGame(false, message || ''); break;
      case 'scene': if (target) { try { rt.requestLoad(target, null); } catch (e) { rt.log(e.message, 'warn'); } } break;
      case 'cutscene': if (target && K.playCutscene) K.playCutscene(rt, target); break;
      case 'dialogue': if (target && K.startDialogue) K.startDialogue(rt, target); break;
      case 'nothing': break;
      default: if (message) rt.vm.broadcast(message);
    }
    if (message && what !== 'message' && what !== 'win' && what !== 'lose' && what !== 'nothing') rt.vm.broadcast(message);
  };
  K.playerPos = rt => rt.player && !rt.player.destroyed ? rt.posOf(rt.player) : null;
  K.distToPlayer = (rt, o) => { const p = K.playerPos(rt); if (!p) return Infinity; return rt.posOf(o).sub(p).length; };

  /* =================================================================
   * Character Rig: Mixamo-style animations for anything
   * ================================================================= */
  const ROLES = ['head', 'body', 'armL', 'armR', 'legL', 'legR', 'legL2', 'legR2', 'mouth', 'tail'];
  const BONE_GUESS = { head: /head$/i, body: /(spine2|spine1|chest|spine)$/i, armL: /(left|l)_?(upper)?_?arm$|leftarm$/i, armR: /(right|r)_?(upper)?_?arm$|rightarm$/i, legL: /(left|l)_?(up)?_?(leg|thigh)$|leftupleg$/i, legR: /(right|r)_?(up)?_?(leg|thigh)$|rightupleg$/i, mouth: /jaw/i, tail: /tail/i };
  const s1 = (t, f) => Math.sin(t * Math.PI * 2 * f);
  // Each animation returns a pose: rotations in degrees for each body part, plus whole-body moves.
  const ANIMS = {
    idle: t => ({ armL: [0, 0, 4 + s1(t, 0.3) * 2], armR: [0, 0, -4 - s1(t, 0.3) * 2], head: [s1(t, 0.25) * 3, s1(t, 0.11) * 6, 0], rootS: 1 + s1(t, 0.3) * 0.012, tail: [0, s1(t, 0.8) * 20, 0] }),
    walk: t => { const s = s1(t, 1.7); return { legL: [-34 * s, 0, 0], legR: [34 * s, 0, 0], legL2: [34 * s, 0, 0], legR2: [-34 * s, 0, 0], armL: [30 * s, 0, 6], armR: [-30 * s, 0, -6], rootY: Math.abs(s) * 0.05, body: [0, 5 * s, 0], head: [0, -3 * s, 0], tail: [0, s * 25, 0] }; },
    run: t => { const s = s1(t, 2.7); return { legL: [-58 * s, 0, 0], legR: [58 * s, 0, 0], legL2: [55 * s, 0, 0], legR2: [-55 * s, 0, 0], armL: [55 * s, 0, 10], armR: [-55 * s, 0, -10], rootY: Math.abs(s) * 0.11, rootX: 11, head: [-6, 0, 0], tail: [10, s * 35, 0] }; },
    sneak: t => { const s = s1(t, 1); return { legL: [-22 * s - 20, 0, 0], legR: [22 * s - 20, 0, 0], armL: [-25, 0, 12], armR: [-25, 0, -12], rootY: -0.22, rootX: 14 }; },
    crawl: t => { const s = s1(t, 1.3); return { rootX: 78, rootY: -0.62, armL: [-160 + 28 * s, 0, 4], armR: [-160 - 28 * s, 0, -4], legL: [-22 * s, 0, 0], legR: [22 * s, 0, 0], head: [-60, 0, 0] }; },
    jump: () => ({ armL: [-150, 0, 18], armR: [-150, 0, -18], legL: [-28, 0, 0], legR: [12, 0, 0], legL2: [-30, 0, 0], legR2: [30, 0, 0] }),
    fall: t => ({ armL: [-30, 0, 70 + s1(t, 3) * 8], armR: [-30, 0, -70 - s1(t, 3) * 8], legL: [-15, 0, 4], legR: [10, 0, -4] }),
    dance: t => { const s = s1(t, 1.6), c = Math.cos(t * Math.PI * 2 * 1.6); return { armL: [-150 + 40 * s, 0, 25], armR: [-150 - 40 * s, 0, -25], body: [0, 22 * s, 0], rootY: Math.abs(c) * 0.12, legL: [-18 * Math.max(0, s), 0, 0], legR: [-18 * Math.max(0, -s), 0, 0], head: [0, 0, 12 * c] }; },
    disco: t => { const b = Math.floor(t * 2.2) % 2; const s = s1(t, 2.2); return { armR: b ? [-170, 0, -12] : [-20, 0, -40], armL: b ? [-20, 0, 40] : [-170, 0, 12], rootZ: (b ? 7 : -7), rootY: Math.abs(s) * 0.06, head: [0, 0, b ? 10 : -10] }; },
    wave: t => ({ armR: [0, 0, -150 + s1(t, 2) * 22], armL: [0, 0, 5], head: [0, 0, s1(t, 1) * 5] }),
    celebrate: t => { const s = s1(t, 2.4); return { armL: [0, 0, 155 + s * 15], armR: [0, 0, -155 - s * 15], rootY: Math.abs(s) * 0.35, head: [-10, 0, 0] }; },
    clap: t => { const s = Math.abs(s1(t, 2.5)); return { armL: [-75, 0, -12 - 18 * s], armR: [-75, 0, 12 + 18 * s] }; },
    point: () => ({ armR: [-90, 0, 0], head: [0, -10, 0] }),
    attack: t => { const k = Math.min(1, t / 0.45); return { armR: [k < 0.4 ? -150 * (k / 0.4) : -150 + 200 * ((k - 0.4) / 0.6), 0, -10], body: [0, k < 0.4 ? -18 : 22, 0], rootX: 6 }; },
    jumpscare: t => ({ armL: [-60, 0, 120 + s1(t, 9) * 10], armR: [-60, 0, -120 - s1(t, 9) * 10], head: [-18 + s1(t, 11) * 9, s1(t, 13) * 9, 0], mouth: 1, rootZf: 0.35, rootX: -8, shake: 0.04 }),
    scared: t => ({ armL: [-120, 0, -30], armR: [-120, 0, 30], head: [12, 0, 0], rootY: -0.08, shake: 0.02 }),
    sit: () => ({ legL: [-88, 0, 0], legR: [-88, 0, 0], rootY: -0.45, armL: [-18, 0, 4], armR: [-18, 0, -4] }),
    sleep: t => ({ rootX: -88, rootY: -0.72, rootS: 1 + s1(t, 0.25) * 0.02, armL: [0, 0, 10], armR: [0, 0, -10] }),
    dead: () => ({ rootX: -90, rootY: -0.72, armL: [0, 0, 70], armR: [0, 0, -70], head: [0, 30, 0] }),
    spin: t => ({ rootSpin: t * 540, armL: [0, 0, 80], armR: [0, 0, -80] }),
    wobble: t => ({ rootZ: s1(t, 1.4) * 14, rootX: s1(t, 0.7) * 5 }),
    hop: t => { const s = Math.abs(s1(t, 1.5)); return { rootY: s * 0.45, rootSY: 1 + (s < 0.15 ? -0.15 : 0.05) }; },
    float: t => ({ rootY: 0.12 + s1(t, 0.35) * 0.15, rootZ: s1(t, 0.5) * 4, armL: [0, 0, 30 + s1(t, 0.4) * 10], armR: [0, 0, -30 - s1(t, 0.4) * 10] }),
    lookaround: t => ({ head: [0, s1(t, 0.3) * 55, 0], body: [0, s1(t, 0.3) * 12, 0] }),
    talk: t => ({ head: [s1(t, 2.2) * 4, s1(t, 0.7) * 6, 0], armR: [-25 + s1(t, 0.9) * 15, 0, -8], mouth: -1 }),
    swim: t => { const s = s1(t, 1.2); return { rootX: 70, armL: [-150 + 60 * s, 0, 20], armR: [-150 - 60 * s, 0, -20], legL: [20 * s, 0, 0], legR: [-20 * s, 0, 0] }; },
    squash: t => { const s = s1(t, 1.5); return { rootSY: 1 + s * 0.15, rootSXZ: 1 - s * 0.08 }; }
  };
  const ONE_SHOT = { wave: 2.2, celebrate: 2.5, clap: 2, attack: 0.45, jumpscare: 1.3, point: 1.6, spin: 1.2 };
  const HOLD = { dead: 1, sit: 1, sleep: 1 };
  K.animations = Object.keys(ANIMS);

  K.def('Rig', {
    label: 'Character Rig', cat: 'Characters & animation', icon: 'player', color: 'var(--cherry)',
    desc: 'Tell it which part is the head, arms, legs and mouth. Then it can walk, run, crawl, dance, wave, jumpscare and talk, like Mixamo but for anything.',
    defaults: { head: '', body: '', armL: '', armR: '', legL: '', legR: '', legL2: '', legR2: '', mouth: '', tail: '', style: 'human', auto: true, idle: 'idle', speed: 1, talk: true, pivot: 'auto', armsDown: true },
    fields: [
      { k: 'style', label: 'Type', type: 'select', options: () => [['human', 'Person / robot'], ['animal', 'Animal (4 legs)'], ['blob', 'Blob / slime'], ['ghost', 'Floating']] },
      { k: 'head', label: 'Head', type: 'child' }, { k: 'body', label: 'Body', type: 'child' }, { k: 'mouth', label: 'Mouth', type: 'child' },
      { k: 'armL', label: 'Left arm', type: 'child' }, { k: 'armR', label: 'Right arm', type: 'child' },
      { k: 'legL', label: 'Left leg', type: 'child' }, { k: 'legR', label: 'Right leg', type: 'child' },
      { k: 'legL2', label: 'Back left leg', type: 'child', when: c => c.style === 'animal' }, { k: 'legR2', label: 'Back right leg', type: 'child', when: c => c.style === 'animal' },
      { k: 'tail', label: 'Tail', type: 'child' },
      { k: 'auto', label: 'Auto animate', type: 'bool', text: 'Walk, run, jump and idle by itself' },
      { k: 'idle', label: 'Standing anim', type: 'select', options: () => K.animations.map(a => [a, a]) },
      { k: 'speed', label: 'Anim speed', type: 'number', step: 0.1, min: 0.1 },
      { k: 'talk', label: 'Talking', type: 'bool', text: 'Move the mouth when it speaks' },
      { k: 'pivot', label: 'Limb pivots', type: 'select', options: () => [['auto', 'Auto (swing from the top)'], ['origin', 'Use each part\'s own center']] }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      st.t = Math.random() * 10; st.anim = null; st.oneShot = 0; st.pose = {}; st.lastPos = rt.posOf(o); st.speed = 0;
      // find the parts
      const desc = [];
      const walk = x => { for (const ch of x.children) { desc.push(ch); walk(ch); } };
      walk(o);
      const findPart = name => { if (!name) return null; const n = String(name).toLowerCase(); const hit = desc.find(d => d.name.toLowerCase() === n) || desc.find(d => d.name.toLowerCase().includes(n)); return hit ? hit.node : null; };
      st.parts = {};
      let bones = [];
      o.node.traverse(n => { if (n.isBone) bones.push(n); });
      for (const r of ROLES) {
        let tgt = findPart(c[r]);
        if (!tgt && bones.length && BONE_GUESS[r]) tgt = bones.find(b => BONE_GUESS[r].test(b.name.replace(/^mixamorig:?/i, ''))) || null;
        if (tgt) st.parts[r] = { node: tgt, bone: !!tgt.isBone };
      }
      // whole-body group, so the body can bob, lean and fall over without touching physics
      const ar = new THREE.Group(); ar.name = '__animRoot';
      const kids = o.node.children.filter(ch => !ch.isLight && !ch.userData.editorIcon);
      o.node.add(ar);
      for (const ch of kids) ar.add(ch);
      st.animRoot = ar;
      o.node.updateMatrixWorld(true);
      const rootQ = o.node.getWorldQuaternion(new THREE.Quaternion()).invert();
      for (const r of Object.keys(st.parts)) {
        const P = st.parts[r];
        let n = P.node;
        if (!P.bone && c.pivot !== 'origin' && /^(arm|leg|tail)/.test(r) && n.parent) {
          const hasMesh = !!(n.userData.mesh);
          if (hasMesh) {
            const box = new THREE.Box3().setFromObject(n);
            if (!box.isEmpty()) {
              const c3 = box.getCenter(new THREE.Vector3());
              const top = new THREE.Vector3(c3.x, r === 'tail' ? c3.y : box.max.y, c3.z);
              const pv = new THREE.Group(); pv.name = '__pivot_' + r;
              n.parent.add(pv);
              pv.position.copy(n.parent.worldToLocal(top.clone()));
              pv.updateMatrixWorld(true);
              pv.attach(n);
              n = pv;
            }
          }
        }
        P.node = n;
        P.restQ = n.quaternion.clone(); P.restP = n.position.clone(); P.restS = n.scale.clone();
        const pq = n.parent ? n.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
        P.P = rootQ.clone().multiply(pq);
        P.Pi = P.P.clone().invert();
      }
      if (st.parts.armL && st.parts.armL.bone && c.armsDown) st.parts.armL.fix = -68;
      if (st.parts.armR && st.parts.armR.bone && c.armsDown) st.parts.armR.fix = 68;
      st.mouthOpen = 0;
    },
    late(rt, o, c, st, dt) {
      const THREE = T();
      st.t += dt * (+c.speed || 1);
      // how fast is it moving?
      const p = rt.posOf(o);
      const v = Math.hypot(p.x - st.lastPos.x, p.z - st.lastPos.z) / Math.max(dt, 1e-4);
      const vy = (p.y - st.lastPos.y) / Math.max(dt, 1e-4);
      st.lastPos = p;
      st.speed = st.speed + (Math.min(v, 30) - st.speed) * Math.min(1, dt * 8);
      let name = null;
      if (st.oneShot > 0) { st.oneShot -= dt; name = st.anim; if (st.oneShot <= 0) { st.anim = st.held || null; } }
      else if (st.anim) name = st.anim;
      if (!name && c.auto !== false) {
        const ctrl = o.ctrl;
        if (ctrl && ctrl.crawling) name = st.speed > 0.3 ? 'crawl' : 'crawl';
        else if (ctrl && !ctrl.grounded && Math.abs(vy) > 1.5) name = vy > 0 ? 'jump' : 'fall';
        else if (st.speed > (c.style === 'blob' ? 0.2 : 0.35)) name = c.style === 'blob' ? 'hop' : st.speed > 3.6 ? 'run' : 'walk';
        else name = c.style === 'ghost' ? 'float' : (c.idle || 'idle');
      }
      if (!name) name = c.idle || 'idle';
      if (c.style === 'ghost' && (name === 'walk' || name === 'run')) name = 'float';
      const fn = ANIMS[name] || ANIMS.idle;
      const tt = st.oneShot > 0 || HOLD[name] ? (st.animT = (st.animT || 0) + dt) : st.t;
      const target = fn(tt);
      if (name === 'walk' || name === 'run' || name === 'crawl') {
        const f = name === 'run' ? 2.7 : name === 'crawl' ? 1.3 : 1.7;
        const want = Math.max(0.5, Math.min(2.2, st.speed / (name === 'run' ? 7 : name === 'crawl' ? 1.6 : 3)));
        Object.assign(target, fn(st.t * want * 0.6 + st.t * 0.4));
        void f;
      }
      if (st.oneShot <= 0 && !HOLD[name]) st.animT = 0;
      // talking mouth
      let talkOpen = 0;
      const talking = o._talking || (rt.bubbles && rt.bubbles.has(o));
      if (c.talk !== false && talking) talkOpen = 0.25 + 0.75 * Math.abs(Math.sin(st.t * 15 + Math.sin(st.t * 7) * 2));
      if (target.mouth === 1) talkOpen = 1;
      st.mouthOpen += (talkOpen - st.mouthOpen) * Math.min(1, dt * 18);
      // blend toward the new pose
      const k = 1 - Math.exp(-14 * dt);
      const pose = st.pose;
      const keys = new Set([...Object.keys(pose), ...Object.keys(target)]);
      for (const key of keys) {
        const want = target[key] !== undefined ? target[key] : (Array.isArray(pose[key]) ? [0, 0, 0] : (key === 'rootS' || key === 'rootSY' || key === 'rootSXZ' ? 1 : 0));
        if (Array.isArray(want)) { const cur = pose[key] || [0, 0, 0]; pose[key] = [cur[0] + (want[0] - cur[0]) * k, cur[1] + (want[1] - cur[1]) * k, cur[2] + (want[2] - cur[2]) * k]; }
        else if (key === 'rootSpin') pose[key] = want;
        else { const cur = pose[key] === undefined ? want : pose[key]; pose[key] = cur + (want - cur) * k; }
      }
      // apply to parts
      const e = new THREE.Euler(), q = new THREE.Quaternion();
      // models whose face points sideways: turn the poses so legs still swing forward/back
      const fo = rt.faceOffset ? rt.faceOffset(o) : 0;
      if (st.foFor !== fo) { st.foFor = fo; st.F = fo ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -fo) : null; st.Fi = st.F ? st.F.clone().invert() : null; }
      for (const r of Object.keys(st.parts)) {
        const P = st.parts[r];
        if (r === 'mouth') {
          if (P.bone) { e.set(st.mouthOpen * 18 * D2R, 0, 0); P.node.quaternion.copy(P.restQ).multiply(q.setFromEuler(e)); }
          else P.node.scale.set(P.restS.x, P.restS.y * (0.35 + st.mouthOpen * 1.9), P.restS.z);
          continue;
        }
        const a = pose[r];
        if (!a && !P.fix) { P.node.quaternion.copy(P.restQ); continue; }
        const ax = a || [0, 0, 0];
        e.set(ax[0] * D2R, ax[1] * D2R, (ax[2] + (P.fix || 0)) * D2R, 'XYZ');
        q.setFromEuler(e); if (st.F) q.premultiply(st.F).multiply(st.Fi);
        const delta = P.Pi.clone().multiply(q).multiply(P.P);
        P.node.quaternion.copy(delta.multiply(P.restQ));
      }
      // whole body
      const ar = st.animRoot;
      const sh = pose.shake ? (Math.random() - 0.5) * pose.shake * 2 : 0;
      ar.position.set(sh, (pose.rootY || 0) + (pose.rootSY ? 0 : 0), (pose.rootZf || 0) + sh);
      ar.rotation.set((pose.rootX || 0) * D2R, ((pose.rootSpin || 0) % 360) * D2R, (pose.rootZ || 0) * D2R, 'YXZ');
      if (st.F) { ar.quaternion.premultiply(st.F).multiply(st.Fi); ar.position.applyQuaternion(st.F); }
      const rs = pose.rootS || 1, sy = pose.rootSY || 1, sxz = pose.rootSXZ || 1;
      ar.scale.set(rs * sxz, rs * sy, rs * sxz);
    }
  });
  /** Play an animation on a rigged object. Returns false when it has no rig. */
  K.setAnim = function (rt, o, name, opts) {
    const ent = K.entry(o, 'Rig');
    if (!ent) return false;
    const st = ent.st;
    const n = name ? String(name).toLowerCase() : null;
    if (n && !ANIMS[n]) return 'unknown';
    if (!n || n === 'auto' || n === 'stop') { st.anim = null; st.oneShot = 0; st.held = null; return true; }
    if (ONE_SHOT[n] && !(opts && opts.loop)) { st.held = st.oneShot > 0 ? st.held : st.anim; st.anim = n; st.oneShot = ONE_SHOT[n]; st.animT = 0; }
    else { st.anim = n; st.oneShot = 0; st.animT = 0; }
    return true;
  };

  /* =================================================================
   * Navigation grid + A* pathfinding (for smart chasing)
   * ================================================================= */
  class NavGrid {
    constructor(rt, level, doors) { this.rt = rt; this.cell = 0.5; this.level = level; this.doors = doors; }
    build() {
      // level: the floor height this grid is for (AI Brain "Many floors"); without one, the ground floor as always
      const lo = this.level === undefined ? 0.4 : this.level + 0.4, hi = this.level === undefined ? 1.9 : this.level + 1.9;
      const rt = this.rt;
      const blockers = [];
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
      for (const o of rt.objects) {
        if (o.destroyed || !o.visible || !o.body || o.dynamic || o.isPlayer || !o.shapeInfo || o.isTrigger) continue;
        if (o.kitEntries && o.kitEntries.some(e => e.c.type === 'AIBrain' || e.c.type === 'Vehicle')) continue;
        // for AI Brains with "Opens doors": a closed door that isn't locked is a way through, not a wall
        if (this.doors && o.kitEntries && o.kitEntries.some(e => e.c.type === 'Door' && !(e.st && e.st.locked))) continue;
        rt.updateOBB(o);
        const bb = o.aabb;
        if (bb.max.y < lo || bb.min.y > hi) { minX = Math.min(minX, bb.min.x); minZ = Math.min(minZ, bb.min.z); maxX = Math.max(maxX, bb.max.x); maxZ = Math.max(maxZ, bb.max.z); continue; }
        blockers.push(o);
        minX = Math.min(minX, bb.min.x); minZ = Math.min(minZ, bb.min.z); maxX = Math.max(maxX, bb.max.x); maxZ = Math.max(maxZ, bb.max.z);
      }
      if (!isFinite(minX)) { minX = -50; minZ = -50; maxX = 50; maxZ = 50; }
      minX -= 2; minZ -= 2; maxX += 2; maxZ += 2;
      const span = Math.max(maxX - minX, maxZ - minZ);
      this.cell = span > 240 ? span / 480 : 0.5;
      const c = this.cell;
      this.ox = minX; this.oz = minZ;
      this.w = Math.min(600, Math.ceil((maxX - minX) / c)); this.h = Math.min(600, Math.ceil((maxZ - minZ) / c));
      this.block = new Uint8Array(this.w * this.h);
      const R = 0.38;
      for (const o of blockers) {
        const ob = o.obb, e = ob.rotation.elements;
        let ax = [e[0], e[2]], az = [e[6], e[8]];
        const la = Math.hypot(ax[0], ax[1]) || 1, lz = Math.hypot(az[0], az[1]) || 1;
        ax = [ax[0] / la, ax[1] / la]; az = [az[0] / lz, az[1] / lz];
        let hx = ob.halfSize.x, hz = ob.halfSize.z;
        if (la < 0.5) hx = ob.halfSize.y; if (lz < 0.5) hz = ob.halfSize.y;
        const bb = o.aabb;
        const i0 = Math.max(0, Math.floor((bb.min.x - R - this.ox) / c)), i1 = Math.min(this.w - 1, Math.ceil((bb.max.x + R - this.ox) / c));
        const j0 = Math.max(0, Math.floor((bb.min.z - R - this.oz) / c)), j1 = Math.min(this.h - 1, Math.ceil((bb.max.z + R - this.oz) / c));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const px = this.ox + (i + 0.5) * c - ob.center.x, pz = this.oz + (j + 0.5) * c - ob.center.z;
          const lx = px * ax[0] + pz * ax[1], lzz = px * az[0] + pz * az[1];
          if (Math.abs(lx) <= hx + R && Math.abs(lzz) <= hz + R) this.block[j * this.w + i] = 1;
        }
      }
    }
    idx(x, z) { const i = Math.floor((x - this.ox) / this.cell), j = Math.floor((z - this.oz) / this.cell); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1; return j * this.w + i; }
    free(i) { return i >= 0 && !this.block[i]; }
    nearestFree(i) {
      if (this.free(i)) return i;
      if (i < 0) return -1;
      const w = this.w, ci = i % w, cj = (i / w) | 0;
      for (let r = 1; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
        const ii = ci + di, jj = cj + dj;
        if (ii < 0 || jj < 0 || ii >= w || jj >= this.h) continue;
        const k = jj * w + ii; if (!this.block[k]) return k;
      }
      return -1;
    }
    line(a, b) {
      const w = this.w;
      let x0 = a % w, y0 = (a / w) | 0; const x1 = b % w, y1 = (b / w) | 0;
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      for (let n = 0; n < 2000; n++) {
        if (this.block[y0 * w + x0]) return false;
        if (x0 === x1 && y0 === y1) return true;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
        if (this.block[y0 * w + x0 - sx] && this.block[(y0 - sy) * w + x0]) return false;
      }
      return false;
    }
    find(from, to, raw) {
      let s = this.nearestFree(this.idx(from.x, from.z)), g = this.nearestFree(this.idx(to.x, to.z));
      if (s < 0 || g < 0) return null;
      if (s === g || (!raw && this.line(s, g))) return [to];
      const w = this.w, N = w * this.h;
      const gs = this.gs && this.gs.length === N ? this.gs : (this.gs = new Float32Array(N));
      const came = this.came && this.came.length === N ? this.came : (this.came = new Int32Array(N));
      const stamp = this.stamp && this.stamp.length === N ? this.stamp : (this.stamp = new Uint32Array(N));
      this.gen = (this.gen || 0) + 1; const gen = this.gen;
      const heap = [], hf = [];
      const push = (n, f) => { heap.push(n); hf.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; let t = heap[p]; heap[p] = heap[i]; heap[i] = t; t = hf[p]; hf[p] = hf[i]; hf[i] = t; i = p; } };
      const pop = () => { const top = heap[0]; const ln = heap.pop(), lf = hf.pop(); if (heap.length) { heap[0] = ln; hf[0] = lf; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break; let t = heap[m]; heap[m] = heap[i]; heap[i] = t; t = hf[m]; hf[m] = hf[i]; hf[i] = t; i = m; } } return top; };
      const gx = g % w, gy = (g / w) | 0;
      const hfun = n => { const dx = Math.abs(n % w - gx), dy = Math.abs(((n / w) | 0) - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
      stamp[s] = gen; gs[s] = 0; came[s] = -1; push(s, hfun(s));
      const shut = this.shut && this.shut.length === N ? this.shut : (this.shut = new Uint32Array(N));
      // search budget grows with distance, so a far or unreachable goal can't freeze the game
      const cap = Math.min(60000, 2000 + 60 * (Math.abs(s % w - gx) + Math.abs(((s / w) | 0) - gy)) * 8);
      let found = false, iters = 0;
      while (heap.length && iters++ < cap) {
        const cur = pop();
        if (cur === g) { found = true; break; }
        if (shut[cur] === gen) continue;
        shut[cur] = gen;
        const cx = cur % w, cy = (cur / w) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= this.h) continue;
          const n = ny * w + nx;
          if (this.block[n]) continue;
          if (dx && dy && (this.block[cy * w + nx] || this.block[ny * w + cx])) continue;
          const ng = gs[cur] + (dx && dy ? 1.414 : 1);
          if (stamp[n] !== gen || ng < gs[n]) { stamp[n] = gen; gs[n] = ng; came[n] = cur; push(n, ng + hfun(n)); }
        }
      }
      if (!found) return null;
      const cells = []; let c = g; while (c !== -1 && cells.length < 5000) { cells.push(c); c = came[c]; }
      cells.reverse();
      const out = []; let anchor = cells[0];
      // raw: every cell centre, no corner cutting (used by AI Brains with "get unstuck" on, after they snag on a corner)
      if (raw) { for (let i = 1; i < cells.length; i++) out.push(cells[i]); }
      else for (let i = 1; i < cells.length; i++) { if (!this.line(anchor, cells[i])) { anchor = cells[i - 1]; out.push(anchor); } }
      const pts = out.map(n => new L.Vec(this.ox + ((n % w) + 0.5) * this.cell, from.y, this.oz + (((n / w) | 0) + 0.5) * this.cell));
      pts.push(to);
      return pts;
    }
  }
  K.nav = function (rt, level, doors) {
    const k = rt.kit;
    if (level !== undefined || doors) {
      const key = (level === undefined ? 'g' : Math.round(level)) + (doors ? 'd' : ''), all = k.navs || (k.navs = {});
      let g = all[key];
      if (!g || (g.gen !== (k.navGen || 0) && rt.time - g.t > 1)) { g = g || new NavGrid(rt, level === undefined ? undefined : Math.round(level), doors); g.build(); g.t = rt.time; g.gen = k.navGen || 0; all[key] = g; }
      return g;
    }
    if (!k.nav || (k.navDirty && rt.time - k.navTime > 1)) { k.nav = k.nav || new NavGrid(rt); k.nav.build(); k.navDirty = false; k.navTime = rt.time; }
    return k.nav;
  };
  /** which floor an agent walks on (only for AI Brains with "Many floors" on; otherwise undefined = the ground floor grid) */
  K.navLevel = function (rt, o) { if (!o.navFloors) return undefined; const p = rt.posOf(o), hh = o.shapeInfo && o.shapeInfo.half ? o.shapeInfo.half.y : 0.9; return Math.round(p.y - hh); };
  /** Walk an object toward a point, around walls when smart is on. Returns true when it has arrived. */
  K.moveAgent = function (rt, o, st, target, speed, opts) {
    opts = opts || {};
    const dt = rt.dt;
    const p = rt.posOf(o);
    const tp = L.isObj(target) ? rt.posOf(target) : target;
    const stopAt = opts.stopAt || 0.45;
    const dist = Math.hypot(tp.x - p.x, tp.z - p.z);
    if (dist < stopAt || speed <= 0) { K.agentVel(rt, o, 0, 0, dt, opts.turn); return true; }
    let wp = tp;
    // AI Brain "Climbs slopes": when the goal is up (or down) a slope, walk straight at it and climb
    const climbing = o.aiClimb && Math.abs(tp.y - p.y) > 0.8;
    if (climbing) st.path = null;
    if (opts.smart !== false && !climbing) {
      st.pathT = (st.pathT || 0) - dt;
      const moved = st.pathGoal ? Math.hypot(st.pathGoal.x - tp.x, st.pathGoal.z - tp.z) : 99;
      // opt-in (AI Brain "Get unstuck"): hardly moved for half a second? walk the grid cell by cell for a bit
      if (o.unstick) {
        st.ustT = (st.ustT || 0) + dt;
        if (st.ustT > 0.5) {
          const q = st.ustP, far = q ? Math.hypot(q.x - p.x, q.z - p.z) : 9;
          if (far < 0.12 && rt.time > (st.rawUntil || 0)) { try { st.path = K.nav(rt, K.navLevel(rt, o), o.opensDoors).find(p, tp, true); } catch (e) { st.path = null; } st.pathGoal = tp; st.rawUntil = rt.time + 2.5; st.pathT = 2.5; }
          st.ustT = 0; st.ustP = { x: p.x, z: p.z };
        }
      }
      if (!st.path || st.pathT <= 0 || moved > 1.2) {
        // big worlds: at most a few route searches per frame, the rest wait their turn (keeping their old route)
        const k = rt.kit; if (k._navT !== rt.time) { k._navT = rt.time; k._navN = 0; }
        if (k._navN < 4 || !st.path) {
          k._navN++;
          try { st.path = K.nav(rt, K.navLevel(rt, o), o.opensDoors).find(p, tp); } catch (e) { st.path = null; }
          st.pathGoal = tp; st.pathT = 0.5 + Math.random() * 0.3;
        } else st.pathT = 0.02;
      }
      if (st.path && st.path.length) {
        while (st.path.length > 1 && Math.hypot(st.path[0].x - p.x, st.path[0].z - p.z) < 0.5) st.path.shift();
        wp = st.path[0];
      }
    }
    let dx = wp.x - p.x, dz = wp.z - p.z;
    const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (opts.smart === false || !st.path) { const s = rt.steer(o, dx, dz, speed, L.isObj(target) ? target : null); if (s) { dx = s[0]; dz = s[1]; } else { dx = dz = 0; } }
    K.agentVel(rt, o, dx * speed, dz * speed, dt, opts.turn);
    return false;
  };
  K.agentVel = function (rt, o, vx, vz, dt, turn) {
    if (o.dynamic) {
      if (!o.slippery) { o.slippery = true; o.body.material = rt.getMaterial(0, 0, true); }
      o.body.velocity.x = vx; o.body.velocity.z = vz; o.body.wakeUp();
      if ((o.climb || o.climbSteep) && rt.climbHelp) rt.climbHelp(o, vx, vz);
    } else if (vx || vz) {
      const p = rt.posOf(o); let y = p.y;
      // AI Brain "Climbs slopes" without a Rigidbody: stand on whatever ground is under the next step
      if (o.aiClimb && o.shapeInfo && o.shapeInfo.half && rt.world) {
        const C = rt.CANNON, hh = o.shapeInfo.half.y, nx = p.x + vx * dt, nz = p.z + vz * dt, res = new C.RaycastResult();
        rt.world.raycastClosest(new C.Vec3(nx, p.y - hh + (o.climbSteep ? 1.2 : 0.7), nz), new C.Vec3(nx, p.y - hh - 1.5, nz), { skipBackfaces: true }, res);
        if (res.hasHit && res.body !== o.body) y = res.hitPointWorld.y + hh;
      }
      rt.setWorldPos(o, new L.Vec(p.x + vx * dt, y, p.z + vz * dt));
    }
    if (Math.abs(vx) + Math.abs(vz) > 0.05) rt.setYaw(o, Math.atan2(vx, vz), 1 - Math.exp(-(turn || 9) * dt));
  };

  /* =================================================================
   * AI Brain: a step-by-step plan of what a character does
   * ================================================================= */
  const AI_ACTIONS = [['idle', 'Stand still'], ['wander', 'Wander around'], ['patrol', 'Follow a path'], ['chase', 'Run to the player'], ['goto', 'Go to an object'], ['flee', 'Run away from the player'], ['follow', 'Follow the player'], ['lookaround', 'Look around'], ['face', 'Turn to the player'], ['investigate', 'Go to where the player was last seen']];
  const AI_WHEN = [['sees', 'Sees the player'], ['lost', 'Lost the player for (seconds)'], ['near', 'Player closer than (meters)'], ['far', 'Player farther than (meters)'], ['hears', 'Hears the player'], ['touching', 'Touches the player'], ['timer', 'After (seconds) in this step'], ['arrived', 'Reached its goal'], ['message', 'Gets the message (text)'], ['hidden', 'Player is hiding'], ['chance', 'Random chance (% per second)'], ['always', 'Always']];
  const AI_THEN = [['goto', 'Switch to step'], ['lose', 'Player loses (text)'], ['jumpscare', 'Jumpscare, then lose'], ['restart', 'Restart the level'], ['say', 'Say (text)'], ['broadcast', 'Send message (text)'], ['animate', 'Play animation (name)'], ['sound', 'Play sound (name)'], ['win', 'Player wins (text)'], ['teleport', 'Send player to object (name)'], ['detention', 'Send to detention (place, seconds)'], ['faster', 'Get faster (adds this much, e.g. 0.2)'], ['slower', 'Get slower (takes away this much)']];
  K.AI = { actions: AI_ACTIONS, when: AI_WHEN, then: AI_THEN };
  K.def('AIBrain', {
    label: 'AI Brain', cat: 'AI & movement', icon: 'sparkle', color: 'var(--grape)',
    desc: 'A step-by-step plan: what it does in each step, which animation it plays, and when it switches steps. Pathfinding walks around walls.',
    defaults: {
      start: 'Patrol', smart: true, turnSpeed: 9, sight: 15, fov: 120, hearing: 7, eyeHeight: 0.6,
      states: [
        { name: 'Patrol', action: 'wander', target: '', speed: 2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
        { name: 'Chase', action: 'chase', target: 'Player', speed: 5, anim: 'auto', text: 'Get back here!', rules: [{ when: 'touching', value: 0, then: 'jumpscare', to: 'You got caught!' }, { when: 'lost', value: 3, then: 'goto', to: 'Search' }] },
        { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 6, then: 'goto', to: 'Patrol' }] }
      ]
    },
    fields: [
      { k: 'start', label: 'First step', type: 'stateRef' },
      { k: 'smart', label: 'Movement', type: 'select', options: () => [[true, 'Smart (finds a way around walls)'], [false, 'Legacy (straight at the target)']], bool: true },
      { k: 'sight', label: 'Sees (m)', type: 'number', step: 1, min: 0 },
      { k: 'fov', label: 'View angle', type: 'number', step: 5, min: 10 },
      { k: 'hearing', label: 'Hears (m)', type: 'number', step: 1, min: 0 },
      { k: 'turnSpeed', label: 'Turn speed', type: 'number', step: 1, min: 1 },
      { k: 'unstick', label: 'Get unstuck on corners', type: 'bool' },
      { k: 'doors', label: 'Opens doors', type: 'bool', text: 'Opens closed doors that aren\'t locked when it walks up to them' },
      { k: 'floors', label: 'Many floors', type: 'bool', text: 'Finds its way on upper floors too (for buildings and ships with several levels)' },
      { k: 'climb', label: 'Climbs slopes', type: 'select', options: () => [['', 'No (walks around them)'], ['slopes', 'Ramps and stairs (up to about 70°)'], ['steep', 'Very steep slopes too (about 85°)']] },
      { k: 'nearMusic', label: 'Chase music', type: 'select', options: () => [['', '(none)']].concat(Object.keys((Fizz.Audio && Fizz.Audio.songs) || {}).map(n => [n, n])), text: 'A song that plays when it\'s close to you (then your old music comes back)' },
      { k: 'nearRange', label: 'Music when closer than (m)', type: 'number', step: 1, min: 1, when: c => !!c.nearMusic },
      { k: 'nearWhen', label: 'Music plays when', type: 'select', options: () => [['', 'It is close to you'], ['sees', 'It is chasing / can see you']], when: c => !!c.nearMusic },
      { k: 'caughtSound', label: 'Caught sound', type: 'select', options: () => [['', '(none)']].concat(((Fizz.Audio && Fizz.Audio.builtins) || []).map(n => [n, n])), text: 'Plays when a "touching" rule catches you' },
      { k: 'caughtStyle', label: 'When it catches you', type: 'select', options: () => [['', 'Just do the rule (like before)'], ['turn', 'Turn around to face it'], ['grab', 'Get grabbed (turn, pulled in, hands up)'], ['lift', 'Get lifted up to its face'], ['fade', 'Turn around, then fade to black']] },
      { k: 'caughtHands', label: 'Show hands when caught', type: 'bool', text: 'Your first-person hands fly up (only for "grabbed" and "lifted")', when: c => c.caughtStyle === 'grab' || c.caughtStyle === 'lift' },
      { k: 'states', label: 'Steps', type: 'list', item: 'aiState', add: () => ({ name: 'New step', action: 'idle', target: '', speed: 2, anim: 'auto', text: '', rules: [] }) }
    ],
    init(rt, o, c, st) { st.inbox = []; st.lastSeen = -99; st.state = null; st.t = 0; if (c.unstick) o.unstick = true; if (c.floors) o.navFloors = true; if (c.doors) o.opensDoors = true; if (c.climb) { o.climb = true; o.aiClimb = true; if (c.climb === 'steep') o.climbSteep = true; } },
    update(rt, o, c, st, dt) {
      const states = c.states || [];
      if (!states.length) return;
      if (rt.kit.cine || rt.kit.dlg) { K.agentVel(rt, o, 0, 0, dt); return; }
      if (st.catching || (st.stunUntil && rt.time < st.stunUntil)) { if (!st.stunUntil || rt.time >= st.stunUntil - 2.4 || !o.body) K.agentVel(rt, o, 0, 0, dt); return; }
      if (!st.state) enterState(rt, o, c, st, c.start);
      const S = st.state;
      if (!S) return;
      st.t += dt;
      const pl = rt.player && !rt.player.destroyed ? rt.player : null;
      // senses (10 times a second)
      st.senseT = (st.senseT || 0) - dt;
      if (st.senseT <= 0) {
        st.senseT = 0.1;
        st.sees = pl ? canSee(rt, o, c, pl) : false;
        if (st.sees) { st.lastSeen = rt.time; st.lastPos = rt.posOf(pl); }
        st.hears = false;
        if (pl && !(rt.kit.hiding || rt.kit.invisible) && pl.ctrl && !pl.ctrl.crawling && !(c.stayIn && K.outOfArea && K.outOfArea(rt, c.stayIn, pl))) {
          const d = rt.posOf(pl).sub(rt.posOf(o)).length;
          const v = pl.body ? Math.hypot(pl.body.velocity.x, pl.body.velocity.z) : 0;
          if (d < (+c.hearing || 0) && (v > pl.ctrl.walkSpeed * 1.15 || !pl.ctrl.grounded)) { st.hears = true; st.lastPos = rt.posOf(pl); }
        }
        // noises from the world: thrown things landing, glass breaking, alarms…
        for (const nz of rt.kit.noises || []) { if (rt.time - nz.t > 0.6 || nz.heardBy && nz.heardBy.has(o)) continue; const me = rt.posOf(o); if (Math.hypot(nz.x - me.x, nz.y - me.y, nz.z - me.z) < (+c.hearing || 8) * nz.loud) { st.hears = true; st.lastPos = new L.Vec(nz.x, nz.y, nz.z); (nz.heardBy = nz.heardBy || new Set()).add(o); } }
      }
      st.touch = pl && !rt.kit.hiding && !rt.kit.invisible ? (o.touching.has(pl) || K.distToPlayer(rt, o) < (o.shapeInfo ? Math.max(o.shapeInfo.half.x, o.shapeInfo.half.z, o.shapeInfo.radius || 0) : 0.5) + 0.75) : false;
      if (!o.listens && !o.wantsTouching) o.wantsTouching = true;
      // rules
      // "Opens doors": push open any closed, unlocked door right in front of it
      if (o.opensDoors) {
        st.doorT = (st.doorT || 0) - dt;
        if (st.doorT <= 0) {
          st.doorT = 0.2; const p = rt.posOf(o);
          for (const e of rt.kit.entries) {
            if (e.c.type !== 'Door' || !e.st || e.st.locked || e.st.target === 1 || e.o.destroyed) continue;
            const q = rt.posOf(e.o); if (Math.abs(q.y - p.y) > 2.5) continue;
            const reach = 1.3 + Math.max(e.o.data.transform.scale[0], e.o.data.transform.scale[2]) / 2;
            if (Math.hypot(q.x - p.x, q.z - p.z) < reach) { K.doorSet(rt, e, true); st.path = null; }
          }
        }
      }
      for (const r of S.rules || []) {
        if (!checkRule(rt, o, c, st, r, pl)) continue;
        if (doRule(rt, o, c, st, r)) return;
      }
      st.inbox.length = 0;
      // action
      const sp = (+S.speed || 0) * (st.speedMul || 1);
      const opts = { smart: c.smart !== false && c.smart !== 'false', turn: +c.turnSpeed || 9 };
      switch (S.action) {
        case 'chase': { const t = (S.target && rt.findByName(S.target)) || pl; if (t && !rt.kit.hiding && !(rt.kit.invisible && t === pl)) st.arrived = K.moveAgent(rt, o, st, t, sp, Object.assign(opts, { stopAt: 0.2 })); else K.agentVel(rt, o, 0, 0, dt); break; }
        case 'goto': { const t = S.target && rt.findByName(S.target); if (t) st.arrived = K.moveAgent(rt, o, st, t, sp, opts); break; }
        case 'investigate': { if (st.lastPos) { st.arrived = K.moveAgent(rt, o, st, st.lastPos, sp, opts); if (st.arrived) lookAround(rt, o, st, dt); } else lookAround(rt, o, st, dt); break; }
        case 'flee': { if (pl) { const p = rt.posOf(o), q = rt.posOf(pl); const away = new L.Vec(p.x * 2 - q.x, p.y, p.z * 2 - q.z); K.moveAgent(rt, o, st, away, sp, opts); } break; }
        case 'follow': { if (pl) { const d = K.distToPlayer(rt, o); if (d > (+S.text || 2.5)) K.moveAgent(rt, o, st, pl, sp, opts); else { K.agentVel(rt, o, 0, 0, dt); faceToward(rt, o, rt.posOf(pl), dt, opts.turn); } } break; }
        case 'patrol': {
          const path = S.target && rt.findByName(S.target);
          const pts = path ? K.pathPoints(rt, path) : null;
          if (pts && pts.length) {
            st.wp = st.wp || 0; st.wpDir = st.wpDir || 1;
            // "Get unstuck": a stop it can't reach for 12 s (something standing on it) is skipped
            if (o.unstick) { if (st.wpWas !== st.wp) { st.wpWas = st.wp; st.wpT = 0; } st.wpT += dt; }
            if (K.moveAgent(rt, o, st, pts[st.wp % pts.length], sp, opts) || (o.unstick && st.wpT > 12)) {
              const pe = K.entry(path, 'Path');
              if (pe && pe.c.closed) st.wp = (st.wp + 1) % pts.length;
              else { if (st.wp + st.wpDir >= pts.length || st.wp + st.wpDir < 0) st.wpDir *= -1; st.wp += st.wpDir; }
              st.path = null;
            }
          } else wanderStep(rt, o, st, sp || 1.5, opts);
          break;
        }
        case 'wander': wanderStep(rt, o, st, sp || 1.5, opts); break;
        case 'lookaround': K.agentVel(rt, o, 0, 0, dt); lookAround(rt, o, st, dt); break;
        case 'face': K.agentVel(rt, o, 0, 0, dt); if (pl) faceToward(rt, o, rt.posOf(pl), dt, opts.turn); break;
        default: K.agentVel(rt, o, 0, 0, dt);
      }
    }
  });
  function enterState(rt, o, c, st, name) {
    const S = (c.states || []).find(s => L.sameText(s.name, name)) || (c.states || [])[0];
    st.state = S; st.t = 0; st.arrived = false; st.path = null; st.inbox = st.inbox || [];
    if (!S) return;
    if (S.anim && S.anim !== 'auto') K.setAnim(rt, o, S.anim, { loop: true }); else K.setAnim(rt, o, null);
    if (S.text && S.action !== 'follow') rt.say(o, S.text, 0);
    if (S.action === 'wander') { st.home = st.home || rt.posOf(o); st.wt = 0; }
  }
  function canSee(rt, o, c, pl) {
    if (rt.kit.hiding || rt.kit.invisible) return false;
    if (c.stayIn && K.outOfArea && K.outOfArea(rt, c.stayIn, pl)) return false;
    const p = rt.posOf(o), q = rt.posOf(pl);
    const d = q.sub(p).length;
    if (d > (+c.sight || 0)) return false;
    if (d > 1.6) {
      const f = rt.forwardOf(o);
      const dir = q.sub(p); const fl = Math.hypot(f.x, f.z) || 1, dl = Math.hypot(dir.x, dir.z) || 1;
      const cos = (f.x * dir.x + f.z * dir.z) / (fl * dl);
      if (cos < Math.cos(((+c.fov || 120) / 2) * D2R)) return false;
    }
    const CANNON = rt.CANNON, res = new CANNON.RaycastResult();
    const from = new CANNON.Vec3(p.x, p.y + (+c.eyeHeight || 0.6), p.z), to = new CANNON.Vec3(q.x, q.y + 0.5, q.z);
    rt.world.raycastClosest(from, to, { skipBackfaces: true, collisionFilterMask: ~2 }, res);
    return !res.hasHit || res.body === o.body || res.distance > from.distanceTo(to) - 0.6;
  }
  function checkRule(rt, o, c, st, r, pl) {
    const v = +r.value || 0;
    switch (r.when) {
      case 'sees': return st.sees;
      case 'lost': return !st.sees && rt.time - st.lastSeen >= (v || 3);
      case 'near': return pl && K.distToPlayer(rt, o) <= (v || 3);
      case 'far': return pl && K.distToPlayer(rt, o) > (v || 10);
      case 'hears': return st.hears;
      case 'touching': return st.touch;
      case 'timer': return st.t >= (v || 3);
      case 'arrived': return !!st.arrived;
      case 'message': return st.inbox.some(m => L.sameText(m, r.value));
      case 'hidden': return !!(rt.kit.hiding || rt.kit.invisible);
      case 'chance': return Math.random() < (v / 100) * rt.dt;
      case 'always': return true;
      default: return false;
    }
  }
  function doRule(rt, o, c, st, r) {
    // optional: a caught sound / caught style / the shove ability (kit 16) run first
    if (K.aiCatch && !st.inCatchDone && K.aiCatch(rt, o, c, st, r, () => { st.inCatchDone = true; try { doRule(rt, o, c, st, r); } finally { st.inCatchDone = false; } })) return true;
    switch (r.then) {
      case 'goto': enterState(rt, o, c, st, r.to); return true;
      case 'lose': rt.endGame(false, r.to || ''); return true;
      case 'win': rt.endGame(true, r.to || ''); return true;
      case 'restart': rt.requestRestart(); return true;
      case 'jumpscare': if (!st.scared) { st.scared = true; K.jumpscare(rt, { from: o, text: r.to, then: 'lose' }); } return true;
      case 'say': if (!st.saidAt || rt.time - st.saidAt > 3) { st.saidAt = rt.time; rt.say(o, r.to || '...', 2); } return false;
      case 'broadcast': if (!st.sentAt || rt.time - st.sentAt > 1) { st.sentAt = rt.time; rt.vm.broadcast(r.to || ''); } return false;
      case 'animate': K.setAnim(rt, o, r.to); return false;
      case 'detention': { if (K.detention && (!st.detAt || rt.time - st.detAt > 3)) { st.detAt = rt.time; const [pl, secs] = String(r.to || '').split(','); K.detention(rt, (pl || '').trim(), parseFloat(secs) || 10); } return false; }
      case 'faster': case 'slower': { if (!st.spedAt || rt.time - st.spedAt > 0.5) { st.spedAt = rt.time; const d = Math.abs(parseFloat(r.to) || 0.2); st.speedMul = Math.max(0.1, (st.speedMul || 1) + (r.then === 'faster' ? d : -d)); } return false; }
      case 'sound': if (!st.sndAt || rt.time - st.sndAt > 1.5) { st.sndAt = rt.time; Fizz.Audio.play(r.to || 'growl'); } return false;
      case 'teleport': { const t = r.to && rt.findByName(r.to); if (t && rt.player) { rt.setWorldPos(rt.player, rt.posOf(t).add(new L.Vec(0, 1, 0))); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); } enterState(rt, o, c, st, c.start); return true; }
      default: return false;
    }
  }
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'AIBrain' && ent.st.inbox) ent.st.inbox.push(m); });
  function wanderStep(rt, o, st, sp, opts) {
    st.wt = (st.wt || 0) - rt.dt;
    if (!st.home) st.home = rt.posOf(o);
    if (st.wt <= 0 || !st.wanderTo) {
      st.wt = 3 + Math.random() * 4;
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 8;
      st.wanderTo = new L.Vec(st.home.x + Math.cos(a) * r, st.home.y, st.home.z + Math.sin(a) * r);
      st.path = null;
      st.pause = Math.random() < 0.3;
    }
    if (st.pause) { K.agentVel(rt, o, 0, 0, rt.dt); return; }
    if (K.moveAgent(rt, o, st, st.wanderTo, sp, opts)) st.wt = Math.min(st.wt, 1);
  }
  function lookAround(rt, o, st, dt) { st.la = (st.la || 0) + dt; o.node.rotation.y += Math.sin(st.la * 1.3) * dt * 1.2; rt.syncBodyRotation(o); }
  function faceToward(rt, o, pos, dt, turn) { const p = rt.posOf(o); rt.setYaw(o, Math.atan2(pos.x - p.x, pos.z - p.z), 1 - Math.exp(-(turn || 8) * dt)); }

  /* =================================================================
   * Paths and movers: smooth trajectories without code
   * ================================================================= */
  K.def('Path', {
    label: 'Path', cat: 'AI & movement', icon: 'ramp', color: 'var(--lime)',
    desc: 'A line of points for movers, patrols and moving platforms. Points are measured from this object.',
    defaults: { points: [[0, 0, 0], [5, 0, 0], [5, 0, 5], [0, 0, 5]], smooth: true, closed: true, show: false },
    fields: [
      { k: 'points', label: 'Points', type: 'points' },
      { k: 'smooth', label: 'Curve', type: 'bool', text: 'Smooth curve through the points' },
      { k: 'closed', label: 'Loop', type: 'bool', text: 'Join the last point to the first' },
      { k: 'show', label: 'Visible', type: 'bool', text: 'Draw the line in the game' }
    ],
    init(rt, o, c, st) {
      if (!c.show) return;
      const THREE = T();
      const pts = K.sampleCurve(K.pathPoints(rt, o), c.smooth, c.closed, 12).map(v => new THREE.Vector3(v.x, v.y + 0.05, v.z));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#ffd23f' }));
      rt.scene.add(line); st.line = line;
    }
  });
  K.pathPoints = function (rt, o) {
    const pe = K.entry(o, 'Path');
    const base = rt.posOf(o);
    const pts = pe ? pe.c.points : (o.data && U.comp(o.data, 'Path') ? U.comp(o.data, 'Path').points : null);
    if (!pts || !pts.length) return [base];
    return pts.map(p => new L.Vec(base.x + (+p[0] || 0), base.y + (+p[1] || 0), base.z + (+p[2] || 0)));
  };
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    return new L.Vec(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z));
  }
  K.sampleCurve = function (pts, smooth, closed, per) {
    if (pts.length < 2) return pts.slice();
    const out = [];
    const n = pts.length, segs = closed ? n : n - 1;
    const at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < segs; i++) {
      for (let k = 0; k < (per || 10); k++) {
        const t = k / (per || 10);
        out.push(smooth ? catmull(at(i - 1), at(i), at(i + 1), at(i + 2), t) : at(i).add(at(i + 1).sub(at(i)).mul(t)));
      }
    }
    out.push(closed ? pts[0] : pts[n - 1]);
    return out;
  };
  const EASE = { linear: k => k, smooth: k => k * k * (3 - 2 * k), 'ease in': k => k * k * k, 'ease out': k => 1 - Math.pow(1 - k, 3), bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; }, elastic: k => k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI) / 3) + 1, back: k => 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2) };
  K.EASE = EASE;
  K.def('Mover', {
    label: 'Mover', cat: 'AI & movement', icon: 'move', color: 'var(--lime)',
    desc: 'Moves this object with no code: along a path, in an orbit, bobbing, swinging like a pendulum or spinning. Great for platforms, enemies and doors.',
    defaults: { motion: 'path', path: '', speed: 3, ease: 'smooth', loop: 'pingpong', wait: 0.5, face: false, turnSpeed: 8, start: 'start', message: '', target: '', radius: 4, height: 0.5, angle: 35, axis: 'y' },
    fields: [
      { k: 'motion', label: 'Motion', type: 'select', options: () => [['path', 'Follow a path'], ['orbit', 'Orbit around'], ['bob', 'Bob up and down'], ['pendulum', 'Swing (pendulum)'], ['spin', 'Spin']] },
      { k: 'path', label: 'Path object', type: 'object', when: c => c.motion === 'path', hint: 'Leave empty to use a Path on this object' },
      { k: 'target', label: 'Orbit around', type: 'object', when: c => c.motion === 'orbit', hint: 'Empty = its starting spot' },
      { k: 'speed', label: 'Speed', type: 'number', step: 0.5, min: 0 },
      { k: 'ease', label: 'Easing', type: 'select', options: () => Object.keys(EASE).map(e => [e, e]), when: c => c.motion === 'path' },
      { k: 'loop', label: 'Repeat', type: 'select', options: () => [['pingpong', 'Back and forth'], ['loop', 'Loop'], ['once', 'Once']], when: c => c.motion === 'path' },
      { k: 'wait', label: 'Pause at ends', type: 'number', step: 0.1, min: 0, when: c => c.motion === 'path' },
      { k: 'face', label: 'Face forward', type: 'bool', text: 'Turn to face where it goes', when: c => c.motion === 'path' || c.motion === 'orbit' },
      { k: 'radius', label: 'Radius', type: 'number', step: 0.5, when: c => c.motion === 'orbit' },
      { k: 'height', label: 'Height', type: 'number', step: 0.1, when: c => c.motion === 'bob' },
      { k: 'angle', label: 'Swing angle', type: 'number', step: 5, when: c => c.motion === 'pendulum' },
      { k: 'axis', label: 'Axis', type: 'select', options: () => [['x', 'X'], ['y', 'Y'], ['z', 'Z']], when: c => c.motion === 'pendulum' || c.motion === 'spin' },
      { k: 'start', label: 'Starts', type: 'select', options: () => [['start', 'When the game starts'], ['message', 'When it gets a message'], ['touch', 'When the player touches it'], ['interact', 'When the player presses E']] },
      { k: 'message', label: 'Message', type: 'text', when: c => c.start === 'message' }
    ],
    init(rt, o, c, st) { st.on = c.start === 'start'; st.t = 0; st.home = rt.posOf(o); st.homeRot = o.node.rotation.clone(); st.dist = 0; st.dir = 1; st.pause = 0; },
    update(rt, o, c, st, dt) {
      if (!st.on) { if (c.start === 'touch' && rt.player && K.distToPlayer(rt, o) < 2.2) st.on = true; else return; }
      st.t += dt;
      const sp = +c.speed || 0;
      if (c.motion === 'path') {
        if (!st.curve) {
          const po = c.path ? rt.findByName(c.path) : o;
          const pe = po && K.entry(po, 'Path');
          let pts = po ? K.pathPoints(rt, po) : [st.home];
          if (po === o) pts = pts.map(p => p.sub(st.home).add(st.home));
          st.closed = pe ? !!pe.c.closed : false;
          st.curve = K.sampleCurve(pts, pe ? pe.c.smooth !== false : true, st.closed, 14);
          st.lens = [0]; for (let i = 1; i < st.curve.length; i++) st.lens.push(st.lens[i - 1] + st.curve[i].sub(st.curve[i - 1]).length);
          st.total = st.lens[st.lens.length - 1] || 1;
        }
        if (!st.curve || st.curve.length < 2) return; // no path to follow yet
        if (st.pause > 0) { st.pause -= dt; return; }
        if (st.done) return;
        const legT = st.total / Math.max(0.01, sp);
        st.leg = (st.leg || 0) + dt / legT;
        if (st.leg >= 1) {
          st.leg = 1;
          if (c.loop === 'once') st.done = true;
          else if (c.loop === 'loop') { st.leg = 0; }
          else { st.leg = 0; st.dir *= -1; }
          st.pause = +c.wait || 0;
          if (st.done || c.loop !== 'loop') { /* keep end pose */ }
        }
        const e = (EASE[c.ease] || EASE.smooth)(Math.min(1, st.leg));
        const u = st.dir > 0 ? e : 1 - e;
        const pos = samplePathAt(st, u * st.total);
        const prev = rt.posOf(o);
        rt.setWorldPos(o, pos, true);
        if (c.face) { const dx = pos.x - prev.x, dz = pos.z - prev.z; if (Math.abs(dx) + Math.abs(dz) > 1e-4) rt.setYaw(o, Math.atan2(dx, dz), 1 - Math.exp(-(+c.turnSpeed || 8) * dt)); }
        if (o.dynamic) o.body.velocity.set(0, 0, 0);
      } else if (c.motion === 'orbit') {
        const center = c.target ? (rt.findByName(c.target) ? rt.posOf(rt.findByName(c.target)) : st.home) : st.home;
        const r = +c.radius || 4, a = st.t * (sp / Math.max(0.5, r));
        const pos = new L.Vec(center.x + Math.cos(a) * r, st.home.y, center.z + Math.sin(a) * r);
        const prev = rt.posOf(o);
        rt.setWorldPos(o, pos, true);
        if (c.face) rt.setYaw(o, Math.atan2(pos.x - prev.x, pos.z - prev.z), 1 - Math.exp(-8 * dt));
      } else if (c.motion === 'bob') {
        rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y + Math.sin(st.t * sp) * (+c.height || 0.5), st.home.z), true);
      } else if (c.motion === 'pendulum') {
        const a = Math.sin(st.t * sp * 0.6) * (+c.angle || 30) * D2R;
        const ax = c.axis || 'z';
        o.node.rotation.copy(st.homeRot); o.node.rotation[ax] += a;
        rt.syncBodyRotation(o);
      } else if (c.motion === 'spin') {
        o.node.rotation[c.axis || 'y'] += sp * 0.4 * dt;
        rt.syncBodyRotation(o);
      }
    },
    interact(rt, o, c, st) { st.on = !st.on || c.loop !== 'once'; if (st.done) { st.done = false; st.leg = 0; st.dir *= -1; } },
    canInteract: ent => ent.c.start === 'interact',
    prompt: () => 'Use'
  });
  function samplePathAt(st, dist) {
    const lens = st.lens, pts = st.curve;
    let i = 1; while (i < lens.length - 1 && lens[i] < dist) i++;
    const a = lens[i - 1], b = lens[i] || a + 1;
    const k = Math.max(0, Math.min(1, (dist - a) / Math.max(1e-6, b - a)));
    return pts[i - 1].add(pts[i].sub(pts[i - 1]).mul(k));
  }
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Mover' && ent.c.start === 'message' && L.sameText(ent.c.message, m)) ent.st.on = true; });

  /* =================================================================
   * Interactable: press E to run "when interact" in a script
   * ================================================================= */
  K.def('Interactable', {
    label: 'Interactable', cat: 'Items & interaction', icon: 'sparkle', color: 'var(--lemon)',
    desc: 'Shows "Press E" when the player is close. Runs `when interact` in this object\'s scripts and can send a message.',
    defaults: { prompt: 'Use', range: 2.5, message: '', sound: '', once: false },
    fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'range', label: 'Range (m)', type: 'number', step: 0.5, min: 0.5 }, { k: 'message', label: 'Send message', type: 'text' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'once', label: 'Once', type: 'bool', text: 'Only works one time' }],
    interact(rt, o, c, st) { st.used = true; if (c.sound) Fizz.Audio.play(c.sound); if (c.message) rt.vm.broadcast(c.message); },
    canInteract: ent => !(ent.c.once && ent.st.used),
    prompt: (rt, o, c) => c.prompt || 'Use'
  });

  /* =================================================================
   * Inventory and items
   * ================================================================= */
  K.inv = rt => { const g = rt.vm.globals; if (!g.has('__inv')) g.set('__inv', { items: [], sel: 0, defs: {} }); return g.get('__inv'); };
  K.itemDef = function (rt, name) {
    const inv = K.inv(rt);
    const lower = String(name).toLowerCase();
    const lib = Fizz.Library && Fizz.Library.items ? Object.entries(Fizz.Library.items).find(([k]) => k.toLowerCase() === lower) : null;
    return Object.assign({ icon: '📦', desc: '' }, lib ? lib[1] : {}, inv.defs[lower] || {});
  };
  K.give = function (rt, name, n, def) {
    const inv = K.inv(rt);
    name = String(name);
    if (def) inv.defs[name.toLowerCase()] = Object.assign(inv.defs[name.toLowerCase()] || {}, def);
    const it = inv.items.find(i => L.sameText(i.name, name));
    if (it) it.n += n; else inv.items.push({ name, n });
    inv.items = inv.items.filter(i => i.n > 0);
    rt.kit.invDirty = true;
  };
  K.take = function (rt, name, n) {
    const inv = K.inv(rt);
    const it = inv.items.find(i => L.sameText(i.name, name));
    if (!it || it.n < n) return false;
    it.n -= n; inv.items = inv.items.filter(i => i.n > 0);
    if (inv.sel >= inv.items.length) inv.sel = Math.max(0, inv.items.length - 1);
    rt.kit.invDirty = true;
    return true;
  };
  K.count = (rt, name) => { const it = K.inv(rt).items.find(i => L.sameText(i.name, name)); return it ? it.n : 0; };
  K.useItem = function (rt, name) {
    const def = K.itemDef(rt, name);
    const use = def.use || 'none', v = def.value === undefined ? 25 : +def.value;
    let used = true;
    switch (use) {
      case 'eat': K.addStat(rt, 'Hunger', v); Fizz.Audio.play('eat'); break;
      case 'drink': K.addStat(rt, 'Water', v); Fizz.Audio.play('drink'); break;
      case 'heal': K.heal(rt, rt.player, v); Fizz.Audio.play('magic'); break;
      case 'energy': K.addStat(rt, 'Energy', v); Fizz.Audio.play('drink'); break;
      case 'money': K.addMoney(rt, v); Fizz.Audio.play('cash'); break;
      case 'light': if (K.toggleFlashlight) K.toggleFlashlight(rt); used = false; break;
      case 'battery': if (!K.addStat(rt, 'Battery', v)) { K.toast(rt, 'Nothing to charge'); used = false; } else Fizz.Audio.play('switch'); break;
      default: used = !!def.message;
    }
    rt.vm.broadcast('use ' + name);
    if (def.message) rt.vm.broadcast(def.message);
    if (used && def.consume !== false && use !== 'none') K.take(rt, name, 1);
  };
  K.def('Inventory', {
    label: 'Inventory', cat: 'Items & interaction', icon: 'folder', color: 'var(--orange)',
    desc: 'A hotbar and a backpack for items you pick up. Number keys pick a slot, right-click uses it, Q drops it, Tab opens the backpack.',
    defaults: { slots: 9, show: true, useKey: 'rightmouse', dropKey: 'q', openKey: 'tab', start: [], keep: 'scenes' },
    fields: [
      { k: 'keep', label: 'Items', type: 'select', options: () => [['scenes', 'Keep them when the scene changes'], ['scene', 'Start empty in every scene']] },
      { k: 'slots', label: 'Hotbar slots', type: 'number', step: 1, min: 1 },
      { k: 'show', label: 'Show hotbar', type: 'bool', text: 'Show the hotbar on screen' },
      { k: 'useKey', label: 'Use key', type: 'text' }, { k: 'dropKey', label: 'Drop key', type: 'text' }, { k: 'openKey', label: 'Backpack key', type: 'text' },
      { k: 'start', label: 'Starting items', type: 'list', item: 'itemStack', add: () => ({ item: 'Apple', amount: 1 }) }
    ],
    init(rt, o, c, st) {
      rt.kit.invComp = c;
      const inv = K.inv(rt);
      // the kit is rebuilt on every scene load, so this clears the items once per load
      if (c.keep === 'scene' && !rt.kit._invReset) { rt.kit._invReset = true; inv.items = []; inv.sel = 0; inv.started = false; }
      if (!inv.started) { inv.started = true; for (const s of c.start || []) if (s.item) K.give(rt, s.item, +s.amount || 1); }
      rt.kit.invDirty = true;
    }
  });
  K.hook('key', (rt, key) => {
    const c = rt.kit.invComp;
    if (!c || rt.kit.modal || rt.ended) return false;
    const inv = K.inv(rt);
    if (/^[1-9]$/.test(key) && +key <= (+c.slots || 9)) { inv.sel = +key - 1; rt.kit.invDirty = true; rt.kit.selShow = 1.6; return false; }
    if (key === L.normalizeKey(c.useKey || 'f')) { const it = inv.items[inv.sel]; if (it) { K.useItem(rt, it.name); rt.kit.invDirty = true; } return false; }
    if (key === L.normalizeKey(c.dropKey || 'q')) { const it = inv.items[inv.sel]; if (it) { dropItem(rt, it.name); } return true; }
    if (key === L.normalizeKey(c.openKey || 'tab')) { openBackpack(rt); return true; }
    return false;
  });
  function itemIconEl(rt, name, big) {
    const def = K.itemDef(rt, name);
    if (def.picture) { const img = document.createElement('img'); const a = Fizz.Assets.find(def.picture); img.src = def.picture.startsWith('builtin:') ? (Fizz.Library.spriteURL(def.picture.slice(8))) : (a ? a.data : ''); return img; }
    return document.createTextNode(def.icon || '📦');
  }
  function dropItem(rt, name) {
    if (!K.take(rt, name, 1)) return;
    const p = rt.player; if (!p) return;
    const f = rt.forwardOf(p), pos = rt.posOf(p).add(new L.Vec(f.x * 1.3, 0.2, f.z * 1.3));
    const def = K.itemDef(rt, name);
    const d = Fizz.newObject(name, [{ type: 'MeshRenderer', shape: def.picture ? 'sprite' : 'cube', texture: def.picture || null, color: def.color || '#ffd23f', style: 'toon' }, { type: 'Collider', isTrigger: true }, { type: 'Item', name, amount: 1, icon: def.icon || '', picture: def.picture || '', use: def.use || 'none', value: def.value, desc: def.desc || '' }], { position: [pos.x, pos.y, pos.z], scale: [0.5, 0.5, 0.5] });
    rt.instantiate([d], null, false);
    Fizz.Audio.play('pop');
  }
  function openBackpack(rt) {
    const inv = K.inv(rt);
    const box = el('div', 'fzk-inv');
    box.appendChild(el('h2', '', 'Backpack'));
    const grid = el('div', 'grid');
    const info = el('p', '', inv.items.length ? 'Click an item to use it.' : 'Nothing here yet. Walk up to items and press E to pick them up.');
    for (const it of inv.items) {
      const cell = el('div', 'cell'); cell.appendChild(itemIconEl(rt, it.name)); cell.appendChild(el('b', '', it.n > 1 ? String(it.n) : ''));
      cell.title = it.name;
      cell.addEventListener('pointerenter', () => { const d = K.itemDef(rt, it.name); info.textContent = it.name + (d.desc ? ': ' + d.desc : ''); });
      cell.addEventListener('click', () => { K.useItem(rt, it.name); m.close(); openBackpack(rt); });
      grid.appendChild(cell);
    }
    box.append(grid, info);
    const m = K.openModal(rt, box, { onKey: k => { if (k === 'tab' || k === 'e') { m.close(); return true; } return false; } });
  }
  K.hook('post', (rt, dt) => {
    const k = rt.kit, c = k.invComp;
    if (k.selShow > 0) { k.selShow -= dt; if (k.nameEl) k.nameEl.style.opacity = k.selShow > 0 ? '1' : '0'; }
    if (!c || !k.invDirty) return;
    k.invDirty = false;
    if (k.hotbar) k.hotbar.remove();
    if (c.show === false) return;
    const inv = K.inv(rt);
    const bar = el('div', 'fzk-hotbar');
    for (let i = 0; i < (+c.slots || 9); i++) {
      const it = inv.items[i];
      const s = el('div', 'fzk-slot' + (i === inv.sel ? ' sel' : ''));
      s.appendChild(el('i', '', String(i + 1)));
      if (it) { s.appendChild(itemIconEl(rt, it.name)); if (it.n > 1) s.appendChild(el('b', '', String(it.n))); s.title = it.name; }
      s.addEventListener('pointerdown', ev => { ev.stopPropagation(); inv.sel = i; k.invDirty = true; k.selShow = 1.6; });
      bar.appendChild(s);
    }
    k.ui.appendChild(bar); k.hotbar = bar;
    if (!k.nameEl) { k.nameEl = el('div', 'fzk-itemname'); k.ui.appendChild(k.nameEl); }
    const sel = inv.items[inv.sel]; k.nameEl.textContent = sel ? sel.name : ''; k.nameEl.style.opacity = k.selShow > 0 ? '1' : '0';
    if (rt.kit.hp) for (const ent of k.entries) if (ent.c.type === 'Health') ent.st.dirty = true;
  });

  K.def('Item', {
    label: 'Item (pickup)', cat: 'Items & interaction', icon: 'sparkle', color: 'var(--orange)',
    desc: 'Something the player can pick up: food, keys, coins, batteries… Choose what it does when used.',
    defaults: { name: 'Apple', amount: 1, icon: '', picture: '', desc: '', pickup: 'interact', goes: 'inventory', use: 'none', value: 25, consume: true, sound: 'pop', message: '' },
    fields: [
      { k: 'name', label: 'Item name', type: 'itemName' },
      { k: 'amount', label: 'Amount', type: 'number', step: 1, min: 1 },
      { k: 'icon', label: 'Icon', type: 'text', hint: 'An emoji like 🍎, or pick a picture below' },
      { k: 'picture', label: 'Picture', type: 'picture' },
      { k: 'desc', label: 'Description', type: 'text' },
      { k: 'pickup', label: 'Pick up by', type: 'select', options: () => [['interact', 'Pressing E'], ['touch', 'Walking into it']] },
      { k: 'goes', label: 'Goes to', type: 'select', options: () => [['inventory', 'The inventory'], ['instant', 'Used right away']] },
      { k: 'use', label: 'When used', type: 'select', options: () => [['none', 'Nothing (just carry it)'], ['eat', 'Eat (fills Hunger)'], ['drink', 'Drink (fills Water)'], ['heal', 'Heal (Health)'], ['energy', 'Energy boost'], ['money', 'Becomes money'], ['light', 'Flashlight on/off']] },
      { k: 'value', label: 'Amount used', type: 'number', step: 5 },
      { k: 'message', label: 'Send message', type: 'text', hint: 'Sent when picked up' },
      { k: 'sound', label: 'Sound', type: 'sound' },
      { k: 'leaveBehind', label: 'Scene changes', type: 'bool', text: 'Lose it when you go to another scene (normally items stay in your bag)' }
    ],
    update(rt, o, c, st) {
      if (c.pickup !== 'touch' || st.taken || !rt.player) return;
      if (K.distToPlayer(rt, o) < 1.3 || (o.touching && o.touching.has(rt.player))) pickUp(rt, o, c, st);
    },
    interact(rt, o, c, st) { pickUp(rt, o, c, st); },
    canInteract: ent => ent.c.pickup !== 'touch',
    prompt: (rt, o, c) => 'Pick up ' + (c.name || o.name)
  });
  function pickUp(rt, o, c, st) {
    if (st.taken) return;
    st.taken = true;
    const name = c.name || o.name;
    const def = { armorSlot: c.armorSlot || undefined, armorPoints: c.armorPoints === undefined ? undefined : +c.armorPoints, icon: c.icon || undefined, picture: c.picture || (o.mr && (o.mr.shape === 'sprite' || o.mr.shape === 'image') ? o.mr.texture : '') || undefined, desc: c.desc, use: c.use, value: c.value, consume: c.consume, color: o.mr ? o.mr.color : undefined, look: K.lookOf ? K.lookOf(rt, o) : undefined };
    Object.keys(def).forEach(key => def[key] === undefined && delete def[key]);
    if (c.sound) Fizz.Audio.play(c.sound);
    if (c.goes === 'instant') {
      K.inv(rt).defs[name.toLowerCase()] = Object.assign(K.inv(rt).defs[name.toLowerCase()] || {}, def);
      for (let i = 0; i < (+c.amount || 1); i++) K.useItem(rt, name);
    } else { K.give(rt, name, +c.amount || 1, def); K.toast(rt, '+' + (+c.amount || 1) + ' ' + name); }
    if (c.message) rt.vm.broadcast(c.message);
    rt.vm.broadcast('picked up ' + name);
    rt.burst(rt.posOf(o), 'sparkle');
    rt.destroyObj(o);
  }

  /* =================================================================
   * Doors and keys
   * ================================================================= */
  K.def('Door', {
    label: 'Door', cat: 'Doors & puzzles', icon: 'move', color: 'var(--berry)',
    desc: 'Swings, slides or lifts open. Can be locked with a key, a keycard, a keypad or a message.',
    defaults: { kind: 'swing', openBy: 'interact', message: '', locked: false, key: '', consumeKey: false, angle: 95, slide: 1.8, seconds: 0.7, autoClose: 0, hinge: 'left', away: false, sound: 'creak', lockedText: 'It\'s locked.', startOpen: false },
    fields: [
      { k: 'kind', label: 'Opens by', type: 'select', options: () => [['swing', 'Swinging on a hinge'], ['slide', 'Sliding sideways'], ['lift', 'Lifting up'], ['sink', 'Sinking down']] },
      { k: 'openBy', label: 'Trigger', type: 'select', options: () => [['interact', 'Pressing E'], ['approach', 'Walking up to it'], ['message', 'A message'], ['none', 'Only code']] },
      { k: 'message', label: 'Message', type: 'text', when: c => c.openBy === 'message' },
      { k: 'locked', label: 'Locked', type: 'bool', text: 'Needs a key to open' },
      { k: 'key', label: 'Key item', type: 'itemName', when: c => c.locked },
      { k: 'consumeKey', label: 'Use up key', type: 'bool', text: 'The key disappears', when: c => c.locked },
      { k: 'lockedText', label: 'Locked text', type: 'text', when: c => c.locked },
      { k: 'hinge', label: 'Hinge side', type: 'select', options: () => [['left', 'Left'], ['right', 'Right']], when: c => c.kind === 'swing' },
      { k: 'away', label: 'Opens away from you', type: 'bool', text: 'Swings to the far side, never into your face', when: c => c.kind === 'swing' },
      { k: 'angle', label: 'Open angle', type: 'number', step: 5, when: c => c.kind === 'swing' },
      { k: 'slide', label: 'Slide distance', type: 'number', step: 0.1, when: c => c.kind !== 'swing' },
      { k: 'seconds', label: 'Open time', type: 'number', step: 0.1, min: 0.05 },
      { k: 'autoClose', label: 'Auto close (s)', type: 'number', step: 0.5, min: 0 },
      { k: 'sound', label: 'Sound', type: 'sound' },
      { k: 'startOpen', label: 'Start open', type: 'bool', text: 'Already open' }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      st.amt = c.startOpen ? 1 : 0; st.target = st.amt; st.locked = !!c.locked;
      st.pos0 = o.node.position.clone(); st.rot0 = o.node.rotation.y;
      const box = new THREE.Box3().setFromObject(o.node);
      const size = box.getSize(new THREE.Vector3());
      const q = new THREE.Quaternion(); o.node.getWorldQuaternion(q);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const s = o.node.getWorldScale(new THREE.Vector3());
      const mr0 = U.comp(o.data, 'MeshRenderer'), mt0 = mr0 && mr0.shape === 'model' && mr0.model ? Fizz.Assets.modelSync(mr0.model) : null;
      st.halfW = Math.max(0.2, mt0 ? mt0.size.x * Math.abs(s.x) / 2 : (mr0 ? 0.5 * Math.abs(s.x) : size.x / 2));
      st.right = right; st.height = size.y || 2;
      st.sign = c.hinge === 'right' ? -1 : 1; st.dir = 1;
      st.fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q); st.c0 = o.node.getWorldPosition(new THREE.Vector3());
      apply(rt, o, c, st);
    },
    update(rt, o, c, st, dt) {
      if (c.openBy === 'approach' && rt.player) {
        const near = K.distToPlayer(rt, o) < 2.6;
        if (near && st.target === 0) { if (!st.locked) K.doorSet(rt, { o, c, st }, true); else tryUnlock(rt, o, c, st, true); }
        else if (!near && st.target === 1 && !c.startOpen) K.doorSet(rt, { o, c, st }, false);
      }
      if (st.target === 1 && +c.autoClose > 0) { st.openT = (st.openT || 0) + dt; if (st.openT > +c.autoClose && K.distToPlayer(rt, o) > 2) K.doorSet(rt, { o, c, st }, false); }
      if (st.amt !== st.target) {
        const step = dt / Math.max(0.05, +c.seconds || 0.7);
        st.amt = st.target > st.amt ? Math.min(st.target, st.amt + step) : Math.max(st.target, st.amt - step);
        apply(rt, o, c, st);
        if (st.amt === st.target) { rt.kit.navDirty = true; rt.kit.navGen = (rt.kit.navGen || 0) + 1; }
      }
    },
    interact(rt, o, c, st) { if (st.locked) tryUnlock(rt, o, c, st); else K.doorSet(rt, { o, c, st }, st.target < 1); },
    canInteract: ent => ent.c.openBy === 'interact',
    prompt: (rt, o, c, st) => st.locked ? (c.key && K.count(rt, c.key) ? 'Unlock with ' + c.key : 'Locked') : (st.target ? 'Close' : 'Open')
  });
  function apply(rt, o, c, st) {
    const THREE = T();
    const e = K.EASE.smooth(st.amt);
    if (c.kind === 'swing') {
      const ang = (+c.angle || 90) * D2R * e * st.sign * (st.dir || 1);
      const hingeLocal = st.right.clone().multiplyScalar(-st.halfW * st.sign);
      const offset = hingeLocal.clone().negate().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).add(hingeLocal);
      o.node.position.copy(st.pos0).add(o.node.parent && o.node.parent !== rt.scene ? offset.applyQuaternion(o.node.parent.getWorldQuaternion(new THREE.Quaternion()).invert()) : offset);
      o.node.rotation.y = st.rot0 + ang;
    } else {
      const d = (+c.slide || 1.8) * e;
      const dir = c.kind === 'lift' ? new THREE.Vector3(0, 1, 0) : c.kind === 'sink' ? new THREE.Vector3(0, -1, 0) : st.right.clone().multiplyScalar(st.sign);
      o.node.position.copy(st.pos0).addScaledVector(dir, d);
    }
  }
  function tryUnlock(rt, o, c, st, quiet) {
    if (c.key && K.count(rt, c.key) > 0) {
      st.locked = false;
      if (c.consumeKey) K.take(rt, c.key, 1);
      Fizz.Audio.play('unlock');
      K.toast(rt, 'Unlocked with ' + c.key);
      rt.vm.broadcast('unlocked ' + o.name);
      K.doorSet(rt, { o, c, st }, true);
    } else if (!quiet || !st.warned) {
      st.warned = true;
      Fizz.Audio.play('locked');
      rt.showMessage(c.lockedText || 'It\'s locked.', 1.6);
    }
  }
  K.doorSet = function (rt, ent, open) {
    const { c, st } = ent;
    if (open && st.locked) return;
    const t = open ? 1 : 0;
    if (st.target === t) return;
    // "Opens away from you": before opening a closed door, pick the swing direction that moves it to the far side
    if (open && c.away && c.kind === 'swing' && st.amt === 0 && rt.player && st.fwd) {
      const THREE = T(), pp = rt.posOf(rt.player), d = (pp.x - st.c0.x) * st.fwd.x + (pp.z - st.c0.z) * st.fwd.z;
      const hingeLocal = st.right.clone().multiplyScalar(-st.halfW * st.sign);
      const off = hingeLocal.clone().negate().applyAxisAngle(new THREE.Vector3(0, 1, 0), (+c.angle || 90) * D2R * st.sign).add(hingeLocal);
      st.dir = (off.x * st.fwd.x + off.z * st.fwd.z) * d > 0 ? -1 : 1;
    }
    st.target = t; st.openT = 0;
    if (c.sound) Fizz.Audio.play(c.sound, 0.8);
    rt.kit.navDirty = true; rt.kit.navGen = (rt.kit.navGen || 0) + 1;
  };
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Door' && ent.c.openBy === 'message' && L.sameText(ent.c.message, m)) { ent.st.locked = false; K.doorSet(rt, ent, ent.st.target < 1); } });

  /* =================================================================
   * Keypad (passcode) and combination lock (click the dials)
   * ================================================================= */
  const SUCCESS = () => [['message', 'Send a message'], ['unlock door', 'Unlock and open a door'], ['show', 'Show a hidden object'], ['hide', 'Hide an object'], ['cutscene', 'Play a cutscene'], ['dialogue', 'Start a dialogue'], ['scene', 'Go to a scene'], ['win', 'Win the game']];
  K.successOptions = SUCCESS;
  K.def('Keypad', {
    label: 'Keypad (passcode)', cat: 'Doors & puzzles', icon: 'grid', color: 'var(--berry)',
    desc: 'Press E to type a code on a number pad. The right code unlocks a door, sends a message, or anything else.',
    defaults: { code: '1234', style: 'modern', title: 'Enter the code', success: 'unlock door', target: '', message: 'code correct', attempts: 0, failText: 'Wrong code', prompt: 'Use keypad' },
    fields: [
      { k: 'code', label: 'Code', type: 'text' }, { k: 'title', label: 'Title', type: 'text' },
      { k: 'style', label: 'Style', type: 'select', options: () => [['modern', 'Modern'], ['rusted', 'Rusted'], ['old', 'Old'], ['scifi', 'Sci-fi']] },
      { k: 'success', label: 'Right code', type: 'select', options: SUCCESS },
      { k: 'target', label: 'Target', type: 'object', hint: 'Door, object, cutscene or scene name' },
      { k: 'message', label: 'Message', type: 'text' },
      { k: 'attempts', label: 'Tries (0 = ∞)', type: 'number', step: 1, min: 0 },
      { k: 'failText', label: 'Wrong text', type: 'text' }, { k: 'prompt', label: 'Prompt', type: 'text' }
    ],
    interact(rt, o, c, st) { if (st.solved) { K.toast(rt, 'Already unlocked'); return; } openKeypad(rt, o, c, st); },
    prompt: (rt, o, c, st) => st.solved ? null : (c.prompt || 'Use keypad')
  });
  function openKeypad(rt, o, c, st) {
    const pad = el('div', 'fzk-keypad k-' + (c.style || 'modern'));
    const title = el('div', 'title', c.title || 'Enter the code');
    const screen = el('div', 'screen', '');
    const keys = el('div', 'keys');
    let typed = '';
    const code = String(c.code || '');
    const show = t => { screen.textContent = t !== undefined ? t : (typed.replace(/./g, '•') || ' '); };
    const press = k => {
      if (k === 'C') { typed = ''; Fizz.Audio.play('click'); show(); return; }
      if (k === 'OK') { check(); return; }
      if (typed.length >= Math.max(code.length, 4) + 2) return;
      typed += k; Fizz.Audio.play('beep', 0.6); show();
      if (typed.length === code.length && code.length) setTimeout(check, 150);
    };
    const check = () => {
      if (typed === code) {
        st.solved = true; Fizz.Audio.play('unlock'); show('OPEN');
        setTimeout(() => { m.close(); K.success(rt, c.success, c.target, c.message, o); }, 450);
      } else {
        st.fails = (st.fails || 0) + 1; Fizz.Audio.play('buzz'); show(c.failText || 'ERROR');
        pad.classList.remove('fzk-shake'); void pad.offsetWidth; pad.classList.add('fzk-shake');
        typed = '';
        if (+c.attempts && st.fails >= +c.attempts) { setTimeout(() => { m.close(); rt.vm.broadcast('keypad failed ' + o.name); }, 500); }
        else setTimeout(() => show(), 700);
      }
    };
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK']) { const b = el('button', '', k); b.type = 'button'; b.addEventListener('click', () => press(k)); keys.appendChild(b); }
    pad.append(title, screen, keys);
    show();
    const m = K.openModal(rt, pad, { onKey: k => { if (/^[0-9]$/.test(k)) { press(k); return true; } if (k === 'enter') { press('OK'); return true; } if (k === 'backspace') { typed = typed.slice(0, -1); show(); return true; } if (k === 'e') { m.close(); return true; } return false; } });
  }

  const LOCK_STYLES = { clean: { body: '#c9d3dc', wheel: '#eef2f5', text: '#1b2330' }, rusted: { body: '#7a4a2a', wheel: '#9a6a44', text: '#2a1608', pattern: 'rust' }, brass: { body: '#b8862e', wheel: '#e0b55a', text: '#3a2508' }, old: { body: '#3a3a3a', wheel: '#5a5a55', text: '#e8e2d0', pattern: 'concrete' } };
  K.def('CombinationLock', {
    label: 'Combination lock', cat: 'Doors & puzzles', icon: 'rotate', color: 'var(--berry)',
    desc: 'Number dials on the front of this object. Click a dial to turn it (0 → 1 → 2…). When every dial matches the code, it opens.',
    defaults: { code: '101', symbols: '01', style: 'clean', success: 'message', target: '', message: 'lock opened', size: 0.28 },
    fields: [
      { k: 'code', label: 'Code', type: 'text' },
      { k: 'symbols', label: 'Dial symbols', type: 'select', options: () => [['01', '0 and 1'], ['0123456789', '0 to 9'], ['ABCDEF', 'A to F'], ['★●▲■', 'Shapes']] },
      { k: 'style', label: 'Style', type: 'select', options: () => [['clean', 'Clean, brand new'], ['rusted', 'Rusted'], ['brass', 'Brass'], ['old', 'Old iron']] },
      { k: 'success', label: 'When opened', type: 'select', options: SUCCESS },
      { k: 'target', label: 'Target', type: 'object' }, { k: 'message', label: 'Message', type: 'text' },
      { k: 'size', label: 'Dial size', type: 'number', step: 0.02, min: 0.05 }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      const code = String(c.code || '0');
      const syms = String(c.symbols || '01');
      const sty = LOCK_STYLES[c.style] || LOCK_STYLES.clean;
      o.node.updateMatrixWorld(true);
      const mesh = o.node.userData.mesh;
      const lb = new THREE.Box3();
      if (mesh && mesh.geometry) { mesh.geometry.computeBoundingBox(); lb.copy(mesh.geometry.boundingBox); } else lb.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
      const ws = o.node.getWorldScale(new THREE.Vector3());
      const size = +c.size || 0.28;
      st.wheels = [];
      const group = new THREE.Group();
      group.position.set(0, (lb.min.y + lb.max.y) / 2, lb.max.z + 0.001);
      group.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      o.node.add(group);
      const n = code.length;
      for (let i = 0; i < n; i++) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 128;
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        const mats = [new THREE.MeshStandardMaterial({ color: sty.wheel, metalness: 0.6, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: sty.wheel, metalness: 0.6, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: sty.wheel, metalness: 0.6, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: sty.wheel, metalness: 0.6, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.3, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: sty.wheel })];
        const w = new THREE.Mesh(new THREE.BoxGeometry(size * 0.8, size, size * 0.5), mats);
        w.position.set((i - (n - 1) / 2) * size * 0.95, 0, size * 0.25);
        w.userData.lockWheel = { i, val: 0, cv, tex, spin: 0 };
        group.add(w);
        st.wheels.push(w);
        drawWheel(w, syms, sty, c.style);
      }
      st.group = group; st.syms = syms; st.sty = sty;
    },
    late(rt, o, c, st, dt) { for (const w of st.wheels || []) { const d = w.userData.lockWheel; if (d.spin > 0) { d.spin = Math.max(0, d.spin - dt * 6); w.rotation.x = -d.spin * Math.PI * 0.5; } } },
    interact(rt, o, c, st) { K.toast(rt, st.solved ? 'It\'s open.' : 'Click the dials to turn them'); },
    prompt: (rt, o, c, st) => st.solved ? null : 'Click the dials'
  });
  function drawWheel(w, syms, sty, style) {
    const d = w.userData.lockWheel, g = d.cv.getContext('2d');
    g.fillStyle = sty.wheel; g.fillRect(0, 0, 128, 128);
    if (style === 'rusted') { for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${40 + Math.random() * 20},10,${0.2 + Math.random() * 0.4})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 8, 2 + Math.random() * 6); } }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
    g.fillStyle = sty.text; g.font = 'bold 84px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(syms[d.val % syms.length], 64, 70);
    d.tex.needsUpdate = true;
  }
  K.hook('pointer', (rt, ndc) => {
    const THREE = T();
    const wheels = [];
    for (const ent of rt.kit.entries) if (ent.c.type === 'CombinationLock' && !ent.st.solved && !ent.o.destroyed) for (const w of ent.st.wheels || []) wheels.push([w, ent]);
    if (!wheels.length) return false;
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), rt.camera); rc.far = 4;
    const hit = rc.intersectObjects(wheels.map(w => w[0]), false)[0];
    if (!hit) return false;
    const [w, ent] = wheels.find(x => x[0] === hit.object);
    const d = w.userData.lockWheel;
    d.val = (d.val + 1) % ent.st.syms.length; d.spin = 1;
    drawWheel(w, ent.st.syms, ent.st.sty, ent.c.style);
    Fizz.Audio.play('click');
    const now = ent.st.wheels.map(x => ent.st.syms[x.userData.lockWheel.val % ent.st.syms.length]).join('');
    if (now === String(ent.c.code)) { ent.st.solved = true; Fizz.Audio.play('unlock'); setTimeout(() => K.success(rt, ent.c.success, ent.c.target, ent.c.message, ent.o), 300); }
    return true;
  });

  /* =================================================================
   * Popups, inspecting and hiding
   * ================================================================= */
  K.popup = function (rt, opts) {
    const box = el('div', 'fzk-popup p-' + (opts.style || 'paper'));
    if (opts.picture) { const img = document.createElement('img'); const pic = opts.picture; img.src = pic.startsWith('builtin:') ? Fizz.Library.spriteURL(pic.slice(8)) : ((Fizz.Assets.find(pic) || Fizz.Assets.findByName(pic, 'texture') || {}).data || ''); box.appendChild(img); }
    if (opts.title) box.appendChild(el('h3', '', opts.title));
    if (opts.text) box.appendChild(el('p', '', opts.text));
    box.appendChild(el('small', '', 'Press E or click to close'));
    Fizz.Audio.play(opts.sound || 'whoosh', 0.5);
    const m = K.openModal(rt, box, { onKey: k => { if (k === 'e' || k === 'enter' || k === 'space') { m.close(); return true; } return false; }, onClose: opts.onClose });
    box.addEventListener('click', () => m.close());
    if (+opts.seconds > 0) setTimeout(() => m.close(), +opts.seconds * 1000);
    return m;
  };
  K.def('Popup', {
    label: 'Popup (note / picture)', cat: 'Story & screens', icon: 'text', color: 'var(--lemon)',
    desc: 'Shows a 2D popup: a note, a letter, a poster or a picture. Opens with E, a key, a touch or a message.',
    defaults: { title: 'A note', text: 'Meet me behind the gym at midnight.', picture: '', style: 'paper', openBy: 'interact', key: 'n', message: '', seconds: 0, prompt: 'Read', once: false },
    fields: [
      { k: 'title', label: 'Title', type: 'text' }, { k: 'text', label: 'Text', type: 'textarea' }, { k: 'picture', label: 'Picture', type: 'picture' },
      { k: 'style', label: 'Style', type: 'select', options: () => [['paper', 'Paper note'], ['sticky', 'Sticky note'], ['letter', 'Letter'], ['poster', 'Poster'], ['dark', 'Dark panel'], ['image', 'Just the picture']] },
      { k: 'openBy', label: 'Opens by', type: 'select', options: () => [['interact', 'Pressing E'], ['click', 'Clicking it'], ['key', 'A key'], ['touch', 'Walking into it'], ['message', 'A message']] },
      { k: 'key', label: 'Key', type: 'text', when: c => c.openBy === 'key' }, { k: 'message', label: 'Message', type: 'text', when: c => c.openBy === 'message' },
      { k: 'seconds', label: 'Auto close (s)', type: 'number', step: 0.5, min: 0 }, { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'once', label: 'Once', type: 'bool', text: 'Only shows one time' }
    ],
    update(rt, o, c, st) { if (c.openBy === 'touch' && !st.near && rt.player && K.distToPlayer(rt, o) < 1.6) { st.near = true; open(rt, c, st); } else if (st.near && K.distToPlayer(rt, o) > 2.5) st.near = false; },
    interact(rt, o, c, st) { open(rt, c, st); },
    canInteract: ent => ent.c.openBy === 'interact' && !(ent.c.once && ent.st.shown),
    prompt: (rt, o, c) => c.prompt || 'Read'
  });
  function open(rt, c, st) { if (c.once && st.shown) return; st.shown = true; K.popup(rt, c); }
  K.hook('pointer', (rt, ndc) => {
    const list = rt.kit.entries.filter(e => e.c.type === 'Popup' && e.c.openBy === 'click' && !e.o.destroyed && e.o.visible);
    if (!list.length) return false;
    const hit = rt.pick(ndc.x, ndc.y, 30);
    let x = hit; while (x) { const e = list.find(en => en.o === x); if (e) { open(rt, e.c, e.st); return true; } x = x.parent; }
    return false;
  });
  K.hook('key', (rt, key) => { if (rt.kit.modal) return false; for (const ent of rt.kit.entries) if (ent.c.type === 'Popup' && ent.c.openBy === 'key' && L.normalizeKey(ent.c.key) === key && !ent.o.destroyed) { open(rt, ent.c, ent.st); return true; } return false; });
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Popup' && ent.c.openBy === 'message' && L.sameText(ent.c.message, m)) open(rt, ent.c, ent.st); });

  K.def('Inspectable', {
    label: 'Inspectable', cat: 'Items & interaction', icon: 'search', color: 'var(--lemon)',
    desc: 'Press E to pick it up and look at it up close. Drag to turn it, scroll to zoom. Shows a title and a description.',
    defaults: { title: '', text: '', distance: 1.6, prompt: 'Inspect' },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'text', label: 'Description', type: 'textarea' }, { k: 'distance', label: 'Distance', type: 'number', step: 0.1, min: 0.3 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    interact(rt, o, c) { K.inspect(rt, o, c); },
    prompt: (rt, o, c) => c.prompt || 'Inspect'
  });
  K.inspect = function (rt, o, c) {
    const THREE = T();
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#ffffff', '#443322', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(2, 3, 4); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(40, rt.camera.aspect, 0.01, 100);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.72, depthWrite: false }));
    shade.position.z = -20; sc.add(shade);
    // copy the object without its engine data (which can't be copied), then put that data back
    const saved = []; o.node.traverse(n => { saved.push([n, n.userData, n.animations]); n.userData = {}; n.animations = []; });
    let clone; try { clone = o.node.clone(true); } finally { saved.forEach(([n, u, a]) => { n.userData = u; n.animations = a; }); }
    clone.traverse(n => { if (n.isLight) n.visible = false; if (n.userData && n.userData.billboard) n.userData.billboard = 'none'; });
    clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0); clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length() || 1;
    const holder = new THREE.Group(); clone.position.sub(ctr); holder.add(clone); sc.add(holder);
    const dist = Math.max(+c.distance || 1.6, size * 1.4);
    holder.position.set(0, 0, -dist);
    const info = el('div', 'fzk-inspect');
    info.appendChild(el('h3', '', c.title || o.name));
    if (c.text) info.appendChild(el('p', '', c.text));
    info.appendChild(el('small', '', 'Drag to turn · Scroll to zoom · E to put it back'));
    const surface = el('div', '');
    surface.style.cssText = 'position:absolute;inset:0;cursor:grab;pointer-events:auto';
    let drag = null;
    surface.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; surface.setPointerCapture(e.pointerId); });
    surface.addEventListener('pointermove', e => { if (!drag) return; holder.rotation.y += (e.clientX - drag[0]) * 0.01; holder.rotation.x += (e.clientY - drag[1]) * 0.01; drag = [e.clientX, e.clientY]; });
    surface.addEventListener('pointerup', () => { drag = null; });
    surface.addEventListener('wheel', e => { e.preventDefault(); holder.position.z = Math.min(-0.3, Math.max(-dist * 4, holder.position.z - e.deltaY * 0.002 * dist)); }, { passive: false });
    const wrap = el('div', ''); wrap.style.cssText = 'position:absolute;inset:0'; wrap.append(surface, info);
    o.node.visible = false;
    Fizz.Audio.play('whoosh', 0.5);
    rt.kit.inspect = { sc, cam, holder };
    const m = K.openModal(rt, wrap, { clear: true, closeOnBack: false, onKey: k => { if (k === 'e') { m.close(); return true; } return false; }, onClose: () => { rt.kit.inspect = null; o.node.visible = o.visibleFlag; rt.vm.broadcast('inspected ' + o.name); } });
  };
  K.hook('render', rt => {
    const ins = rt.kit && rt.kit.inspect;
    if (!ins) return;
    if (!ins.drag) ins.holder.rotation.y += rt.dt * 0.25;
    ins.cam.aspect = rt.camera.aspect; ins.cam.updateProjectionMatrix();
    const r = rt.renderer; r.autoClear = false; r.clearDepth(); r.render(ins.sc, ins.cam); r.autoClear = true;
  });

  K.def('HidingSpot', {
    label: 'Hiding spot', cat: 'Horror', icon: 'eye', color: 'var(--grape)',
    desc: 'Lockers, closets, under the bed… Press E to hide. Monsters with an AI Brain can\'t see you while you hide.',
    defaults: { style: 'locker', view: [0, 0.55, 0], exit: [0, 0, 1.3], prompt: 'Hide', heartbeat: true },
    fields: [
      { k: 'style', label: 'Looks like', type: 'select', options: () => [['locker', 'Inside a locker (slits)'], ['closet', 'Inside a closet (slats)'], ['bed', 'Under a bed'], ['box', 'Inside a box (peephole)'], ['none', 'Nothing in the way']] },
      { k: 'view', label: 'Eye spot', type: 'vec3' }, { k: 'exit', label: 'Exit spot', type: 'vec3' },
      { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'heartbeat', label: 'Heartbeat', type: 'bool', text: 'Play a heartbeat when a monster is near' }
    ],
    interact(rt, o, c, st) { if (rt.kit.hiding) unhide(rt); else hide(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.hiding ? 'Stop hiding' : (c.prompt || 'Hide')
  });
  function hide(rt, o, c, st) {
    const THREE = T(), p = rt.player; if (!p) return;
    const q = o.node.getWorldQuaternion(new THREE.Quaternion());
    const base = o.node.getWorldPosition(new THREE.Vector3());
    const v = c.view || [0, 0.55, 0];
    const eye = base.clone().add(new THREE.Vector3(+v[0] || 0, +v[1] || 0, +v[2] || 0).applyQuaternion(q));
    const look = eye.clone().add(new THREE.Vector3(0, 0, 1).applyQuaternion(q));
    const cq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, look, new THREE.Vector3(0, 1, 0)));
    if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; }
    p.node.visible = false;
    const ov = el('div', 'fzk-hide h-' + (c.style || 'locker'));
    const vig = el('div', 'fzk-hide v');
    rt.kit.ui.append(ov, vig);
    rt.kit.hiding = { ent: { o, c, st, spec: K.specs.HidingSpot }, ov: [ov, vig], q };
    rt.kit.camHide = { pos: eye, quat: cq, base, exit: c.exit };
    Fizz.Audio.play('creak', 0.6);
    rt.vm.broadcast('player hid');
  }
  function unhide(rt) {
    const THREE = T(), h = rt.kit.hiding, p = rt.player;
    if (!h) return;
    const ex = h.ent.c.exit || [0, 0, 1.3];
    const pos = rt.kit.camHide.base.clone().add(new THREE.Vector3(+ex[0] || 0, (+ex[1] || 0) + 1, +ex[2] || 0).applyQuaternion(h.q));
    h.ov.forEach(x => x.remove());
    rt.kit.hiding = null; rt.kit.camHide = null;
    if (p) {
      p.node.visible = p.visibleFlag;
      rt.setWorldPos(p, new L.Vec(pos.x, pos.y, pos.z));
      if (p.body && !p.bodyInWorld) { rt.world.addBody(p.body); p.bodyInWorld = true; p.body.velocity.set(0, 0, 0); }
    }
    Fizz.Audio.play('creak', 0.6);
    rt.vm.broadcast('player came out');
  }
  K.unhide = unhide;
  K.hook('pre', (rt, dt) => {
    if (!rt.kit.hiding || !rt.kit.hiding.ent.c.heartbeat) return;
    rt.kit.hbT = (rt.kit.hbT || 0) - dt;
    if (rt.kit.hbT > 0) return;
    let near = Infinity;
    for (const ent of rt.kit.entries) if (ent.c.type === 'AIBrain' && !ent.o.destroyed) near = Math.min(near, rt.posOf(ent.o).sub(rt.kit.camHide.base).length);
    if (near < 10) { Fizz.Audio.play('heartbeat', 0.9); rt.kit.hbT = 0.4 + near * 0.08; } else rt.kit.hbT = 0.5;
  });

  /* =================================================================
   * Survival stats, money, health and damage
   * ================================================================= */
  const DEFAULT_STATS = [
    { name: 'Health', max: 100, start: 100, drain: 0, regen: 0, runDrain: 0, color: '#ff4f5a', icon: '❤️', empty: 'lose' },
    { name: 'Hunger', max: 100, start: 100, drain: 0.5, regen: 0, runDrain: 0, color: '#ff9d2e', icon: '🍗', empty: 'hurt' },
    { name: 'Water', max: 100, start: 100, drain: 0.8, regen: 0, runDrain: 0, color: '#5cc8ff', icon: '💧', empty: 'hurt' },
    { name: 'Energy', max: 100, start: 100, drain: 0, regen: 8, runDrain: 14, color: '#ffd23f', icon: '⚡', empty: 'slow' }
  ];
  K.def('SurvivalStats', {
    label: 'Survival stats', cat: 'Survival & money', icon: 'physics', color: 'var(--orange)',
    desc: 'Health, hunger, water and energy bars (or your own). They drain over time; food and drinks fill them. Choose what happens when one runs out.',
    defaults: { stats: DEFAULT_STATS, anchor: 'top-left', show: true },
    fields: [
      { k: 'stats', label: 'Bars', type: 'list', item: 'stat', add: () => ({ name: 'Stamina', max: 100, start: 100, drain: 1, regen: 0, runDrain: 0, color: '#9be564', icon: '💪', empty: 'nothing' }) },
      { k: 'anchor', label: 'Position', type: 'anchor' }, { k: 'show', label: 'Show bars', type: 'bool', text: 'Show the bars on screen' }
    ],
    init(rt, o, c, st) {
      const g = rt.vm.globals;
      if (!g.has('__stats')) g.set('__stats', {});
      const vals = g.get('__stats');
      for (const s of c.stats || []) if (vals[s.name] === undefined) vals[s.name] = +s.start;
      rt.kit.statsComp = c;
      if (c.show !== false) {
        const box = el('div', 'fzk-stats');
        Fizz.Runtime.placeUI(box, { anchor: c.anchor || 'top-left', offsetX: 20, offsetY: 70 });
        st.rows = {};
        for (const s of c.stats || []) {
          const row = el('div', 'fzk-stat'); const ic = el('span', 'ic', s.icon || ''); const bar = el('div', 'bar'); const fill = el('i'); fill.style.background = s.color || '#fff'; bar.appendChild(fill);
          row.append(ic, bar); box.appendChild(row); st.rows[s.name] = fill;
        }
        rt.kit.ui.appendChild(box); st.box = box;
      }
    },
    update(rt, o, c, st, dt) {
      const vals = rt.vm.globals.get('__stats'); if (!vals) return;
      const p = rt.player;
      const running = p && p.ctrl && p.body && rt.keys.has('shift') && Math.hypot(p.body.velocity.x, p.body.velocity.z) > p.ctrl.walkSpeed + 0.5;
      for (const s of c.stats || []) {
        let v = vals[s.name]; const was = v;
        v -= (+s.drain || 0) * dt;
        if (running && +s.runDrain) v -= +s.runDrain * dt; else v += (+s.regen || 0) * dt;
        v = Math.max(0, Math.min(+s.max || 100, v));
        vals[s.name] = v;
        if (v <= 0 || was <= 0) {
          if (s.empty === 'hurt') K.addStat(rt, 'Health', -4 * dt);
          else if (s.empty === 'slow' && p && p.ctrl) p.ctrl.tired = true;
          else if ((s.empty === 'lose' || s.empty === 'restart') && !st.ended) { st.ended = true; if (s.empty === 'lose') rt.endGame(false, 'You ran out of ' + s.name.toLowerCase() + '.'); else rt.requestRestart(); }
          if (!st['empty_' + s.name]) { st['empty_' + s.name] = true; rt.vm.broadcast(s.name + ' empty'); }
        } else { st['empty_' + s.name] = false; if (s.empty === 'slow' && p && p.ctrl && v > 15) p.ctrl.tired = false; }
        if (st.rows && st.rows[s.name]) st.rows[s.name].style.width = (100 * v / (+s.max || 100)).toFixed(1) + '%';
      }
    }
  });
  K.addStat = function (rt, name, amount) {
    const vals = rt.vm.globals.get('__stats');
    const comp = rt.kit.statsComp;
    if (!vals || !comp) { if (/^health$/i.test(name) && rt.player) { const he = K.entry(rt.player, 'Health'); if (he) { K.damage(rt, rt.player, -amount); return true; } } return false; }
    const s = (comp.stats || []).find(x => L.sameText(x.name, name));
    if (!s) return false;
    vals[s.name] = Math.max(0, Math.min(+s.max || 100, (vals[s.name] || 0) + amount));
    return true;
  };
  K.getStat = (rt, name) => { const vals = rt.vm.globals.get('__stats'); if (!vals) return 0; const key = Object.keys(vals).find(k => L.sameText(k, name)); return key ? vals[key] : 0; };

  K.def('Money', {
    label: 'Money', cat: 'Survival & money', icon: 'sparkle', color: 'var(--lemon)',
    desc: 'A wallet for the whole game. Pick the name and symbol. Coins and sales add money; shops spend it.',
    defaults: { currency: 'coins', symbol: '🪙', start: 0, show: true, anchor: 'top-right' },
    fields: [{ k: 'currency', label: 'Name', type: 'text' }, { k: 'symbol', label: 'Symbol', type: 'text', hint: 'An emoji or a sign like $ or €' }, { k: 'start', label: 'Starting amount', type: 'number', step: 1 }, { k: 'show', label: 'Show', type: 'bool', text: 'Show the amount on screen' }, { k: 'anchor', label: 'Position', type: 'anchor' }],
    init(rt, o, c, st) {
      const g = rt.vm.globals;
      if (!g.has('__money')) g.set('__money', +c.start || 0);
      rt.kit.moneyComp = c;
      if (c.show !== false) { const m = el('div', 'fzk-money'); Fizz.Runtime.placeUI(m, { anchor: c.anchor || 'top-right', offsetX: 20, offsetY: 70 }); rt.kit.ui.appendChild(m); st.el = m; st.shown = null; }
    },
    late(rt, o, c, st) { if (!st.el) return; const v = rt.vm.globals.get('__money') || 0; if (v !== st.shown) { st.shown = v; st.el.textContent = (c.symbol || '') + ' ' + L.fmtNum(v); } }
  });
  K.addMoney = (rt, n) => { const g = rt.vm.globals; g.set('__money', (g.get('__money') || 0) + n); };
  K.money = rt => rt.vm.globals.get('__money') || 0;

  K.def('Health', {
    label: 'Health', cat: 'Combat', icon: 'physics', color: 'var(--cherry)',
    desc: 'Hit points with an optional bar above it. Choose what happens when it reaches zero.',
    defaults: { max: 100, start: 100, bar: true, onDeath: 'destroy', message: '', regen: 0, sound: 'hit' },
    fields: [
      { k: 'max', label: 'Max', type: 'number', step: 10, min: 1 }, { k: 'start', label: 'Start', type: 'number', step: 10, min: 1 },
      { k: 'bar', label: 'Bar', type: 'bool', text: 'Show a bar above it' }, { k: 'regen', label: 'Heals / second', type: 'number', step: 1, min: 0 },
      { k: 'onDeath', label: 'At zero', type: 'select', options: () => [['destroy', 'Disappear'], ['explode', 'Explode'], ['animate', 'Fall over'], ['lose', 'Player loses'], ['restart', 'Restart'], ['message', 'Send message'], ['nothing', 'Nothing']] },
      { k: 'message', label: 'Message', type: 'text' }, { k: 'sound', label: 'Hit sound', type: 'sound' }
    ],
    init(rt, o, c, st) { st.hp = Math.min(+c.max || 100, +c.start || +c.max || 100); if (c.bar && !o.isPlayer) { st.barEl = el('div', 'fzk-hp'); st.fill = el('i'); st.barEl.appendChild(st.fill); rt.kit.ui.appendChild(st.barEl); } },
    update(rt, o, c, st, dt) { if (+c.regen && st.hp > 0) st.hp = Math.min(+c.max || 100, st.hp + c.regen * dt); },
    late(rt, o, c, st) {
      if (!st.barEl) return;
      if (o.destroyed || !o.visible) { st.barEl.style.display = 'none'; return; }
      const THREE = T(); const v = o.node.getWorldPosition(new THREE.Vector3());
      const top = o.aabb ? o.aabb.max.y : v.y + 1.2; v.y = top + 0.35;
      v.project(rt.camera);
      const r = rt.canvas.getBoundingClientRect();
      if (v.z > 1) { st.barEl.style.display = 'none'; return; }
      st.barEl.style.display = st.hp > 0 && st.hp < (+c.max || 100) ? '' : 'none';
      st.barEl.style.transform = `translate(${(v.x * 0.5 + 0.5) * r.width - 30}px, ${(-v.y * 0.5 + 0.5) * r.height}px)`;
      st.fill.style.width = (100 * st.hp / (+c.max || 100)) + '%';
    },
    dispose(rt, o, c, st) { if (st.barEl) st.barEl.remove(); }
  });
  /** Hurt something (negative amounts heal). Works with Health and with the player's Health bar. */
  K.damage = function (rt, o, amount) {
    if (!o || o.destroyed) return;
    if (o.isPlayer && rt.kit.statsComp && (rt.kit.statsComp.stats || []).some(s => /^health$/i.test(s.name))) { K.addStat(rt, 'Health', -amount); if (amount > 0) { Fizz.Audio.play('hurt', 0.6); K.flash(rt, 'rgba(255,0,0,.35)'); } return; }
    const he = K.entry(o, 'Health');
    if (he) {
      const st = he.st, c = he.c;
      if (st.dead) return;
      st.hp = Math.max(0, Math.min(+c.max || 100, st.hp - amount));
      if (amount > 0) { if (c.sound) Fizz.Audio.play(c.sound, 0.7); if (o.isPlayer) { rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.25; K.flash(rt, 'rgba(255,0,0,.35)'); } }
      if (st.hp <= 0) {
        st.dead = true;
        rt.vm.broadcast((o.name || 'something') + ' died');
        if (c.message) rt.vm.broadcast(c.message);
        if (o.isPlayer && !['restart', 'nothing', 'message'].includes(c.onDeath)) { K.setAnim(rt, o, 'dead'); rt.endGame(false, c.message || 'You died.'); return; }
        switch (c.onDeath) {
          case 'explode': rt.burst(rt.posOf(o), 'boom'); Fizz.Audio.play('boom'); rt.destroyObj(o); break;
          case 'animate': if (!K.setAnim(rt, o, 'dead')) rt.destroyObj(o); if (o.kitEntries) o.kitEntries.forEach(e => { if (e.c.type === 'AIBrain') e.st.state = { rules: [], action: 'idle' }; }); break;
          case 'lose': rt.endGame(false, c.message || 'You were defeated.'); break;
          case 'restart': rt.requestRestart(); break;
          case 'nothing': case 'message': break;
          default: rt.burst(rt.posOf(o), 'smoke'); rt.destroyObj(o);
        }
      }
      return;
    }
    if (o.isPlayer && rt.kit.statsComp) { K.addStat(rt, 'Health', -amount); if (amount > 0) { Fizz.Audio.play('hurt', 0.6); K.flash(rt, 'rgba(255,0,0,.35)'); } }
  };
  K.heal = (rt, o, n) => K.damage(rt, o, -n);
  K.hp = (rt, o) => { const he = K.entry(o, 'Health'); if (he) return he.st.hp; if (o && o.isPlayer) return K.getStat(rt, 'Health'); return 0; };
  K.flash = function (rt, color, secs) {
    const f = el('div', ''); f.style.cssText = `position:absolute;inset:0;background:${color || 'rgba(255,255,255,.8)'};transition:opacity ${secs || 0.35}s;pointer-events:none`;
    rt.kit.ui.appendChild(f); requestAnimationFrame(() => { f.style.opacity = '0'; }); setTimeout(() => f.remove(), (secs || 0.35) * 1000 + 50);
  };
  K.def('Damage', {
    label: 'Damage', cat: 'Combat', icon: 'error', color: 'var(--cherry)',
    desc: 'Hurts things with Health when it touches them: spikes, lava, bullets, enemies\' hands.',
    defaults: { amount: 20, hits: '', perSecond: false, onHit: 'keep', knockback: 5 },
    fields: [{ k: 'amount', label: 'Damage', type: 'number', step: 5 }, { k: 'hits', label: 'Only hits', type: 'text', hint: 'A name or tag, like Enemy or Player. Empty = anything with Health.' }, { k: 'perSecond', label: 'Over time', type: 'bool', text: 'Damage every second while touching' }, { k: 'onHit', label: 'After a hit', type: 'select', options: () => [['keep', 'Stay'], ['destroy', 'Disappear']] }, { k: 'knockback', label: 'Knockback', type: 'number', step: 1, min: 0 }],
    init(rt, o) { o.wantsTouching = true; },
    update(rt, o, c, st, dt) {
      st.cool = (st.cool || 0) - dt;
      for (const t of o.touching || []) {
        if (t.destroyed || t === o) continue;
        if (c.hits && !(L.sameText(t.name, c.hits) || L.sameText(t.tag, c.hits))) continue;
        if (!K.entry(t, 'Health') && !(t.isPlayer && rt.kit.statsComp)) continue;
        if (c.perSecond) K.damage(rt, t, (+c.amount || 0) * dt);
        else {
          st.hitAt = st.hitAt || new Map();
          if (rt.time - (st.hitAt.get(t) || -9) < 0.6) continue;
          st.hitAt.set(t, rt.time); K.damage(rt, t, +c.amount || 0);
          if (+c.knockback && t.body && t.dynamic) { const d = rt.posOf(t).sub(rt.posOf(o)); const l = Math.hypot(d.x, d.z) || 1; t.body.velocity.x += d.x / l * c.knockback; t.body.velocity.z += d.z / l * c.knockback; t.body.velocity.y += c.knockback * 0.4; }
          if (c.onHit === 'destroy') { rt.burst(rt.posOf(o), 'sparkle'); rt.destroyObj(o); return; }
        }
      }
    }
  });

  /* ---------------- commands for part 1 ---------------- */
  K.command((rt, def, H) => {
    const { num, txt, E, obj, until } = H;
    def('animate,playAnim', (ctx, t, a, n) => {
      const name = txt(a, 0, 'animate', 'an animation name, like "dance"', n);
      const r = K.setAnim(rt, t, name, { loop: L.truthy(a[1]) });
      if (r === 'unknown') throw E(`There's no animation called "${name}".`, n, 'Try: ' + K.animations.join(', '));
      if (!r) { try { rt.playAnimation(t, name); } catch (e) { throw E(`"${t.name}" has no Character Rig and no animation called "${name}".`, n, 'Add a Character Rig component, or use a built-in character from Add › Characters.'); } }
    });
    def('stopAnimation,stopAnim', (ctx, t) => { K.setAnim(rt, t, null); });
    def('give,giveItem', (ctx, t, a, n) => { K.give(rt, txt(a, 0, 'give', 'an item name', n), a[1] === undefined ? 1 : num(a, 1, 'give', 'an amount', n)); }, { global: true });
    def('take,takeItem', (ctx, t, a, n) => K.take(rt, txt(a, 0, 'take', 'an item name', n), a[1] === undefined ? 1 : num(a, 1, 'take', 'an amount', n)), { global: true });
    def('has,hasItem', (ctx, t, a, n) => K.count(rt, txt(a, 0, 'has', 'an item name', n)) >= (a[1] === undefined ? 1 : num(a, 1, 'has', 'an amount', n)), { global: true });
    def('itemCount', (ctx, t, a, n) => K.count(rt, txt(a, 0, 'itemCount', 'an item name', n)), { global: true });
    def('selectedItem', () => { const inv = K.inv(rt); const it = inv.items[inv.sel]; return it ? it.name : null; }, { global: true });
    def('selectItem,holdItem', (ctx, t, a) => { const inv = K.inv(rt), name = L.toText(a[0] === undefined ? '' : a[0]); const i = inv.items.findIndex(it => it && L.sameText(it.name, name)); if (i < 0) return false; inv.sel = i; rt.kit.invDirty = true; rt.kit.selShow = 1.6; return true; }, { global: true });
    def('useItem', (ctx, t, a, n) => { K.useItem(rt, txt(a, 0, 'useItem', 'an item name', n)); }, { global: true });
    def('clearInventory', () => { K.inv(rt).items = []; rt.kit.invDirty = true; }, { global: true });
    def('addStat', (ctx, t, a, n) => { const nm = txt(a, 0, 'addStat', 'a bar name, like "Hunger"', n); if (!K.addStat(rt, nm, num(a, 1, 'addStat', 'an amount', n))) throw E(`There's no bar called "${nm}".`, n, 'Add a Survival stats component to the player first.'); }, { global: true });
    def('setStat', (ctx, t, a, n) => { const nm = txt(a, 0, 'setStat', 'a bar name', n); K.addStat(rt, nm, num(a, 1, 'setStat', 'a value', n) - K.getStat(rt, nm)); }, { global: true });
    def('stat', (ctx, t, a, n) => K.getStat(rt, txt(a, 0, 'stat', 'a bar name', n)), { global: true });
    def('addMoney,earn', (ctx, t, a, n) => { K.addMoney(rt, num(a, 0, 'addMoney', 'an amount', n)); }, { global: true });
    def('spend', (ctx, t, a, n) => { const v = num(a, 0, 'spend', 'an amount', n); if (K.money(rt) >= v) { K.addMoney(rt, -v); return true; } return false; }, { global: true });
    def('money', () => K.money(rt), { global: true });
    def('setMoney', (ctx, t, a, n) => { rt.vm.globals.set('__money', num(a, 0, 'setMoney', 'an amount', n)); }, { global: true });
    def('damage,hurt', (ctx, t, a, n) => { if (L.isObj(a[0])) K.damage(rt, a[0], num(a, 1, 'damage', 'an amount', n, 10)); else K.damage(rt, t, num(a, 0, 'damage', 'an amount', n, 10)); });
    def('heal', (ctx, t, a, n) => { if (L.isObj(a[0])) K.heal(rt, a[0], num(a, 1, 'heal', 'an amount', n, 10)); else K.heal(rt, t, num(a, 0, 'heal', 'an amount', n, 10)); });
    def('health', (ctx, t, a) => K.hp(rt, L.isObj(a[0]) ? a[0] : t));
    def('popup,showNote', (ctx, t, a, n) => { const m = K.popup(rt, { text: txt(a, 0, 'popup', 'some text', n), title: a[1] !== undefined ? L.toText(a[1]) : '', style: a[2] !== undefined ? L.toText(a[2]) : 'paper' }); return until(() => m.closed); }, { global: true });
    def('showPicture,showImage', (ctx, t, a, n) => { const m = K.popup(rt, { picture: txt(a, 0, 'showPicture', 'a picture name', n), style: 'image', seconds: a[1] !== undefined ? num(a, 1, 'showPicture', 'seconds', n) : 0 }); return until(() => m.closed); }, { global: true });
    def('closePopup', () => { const ms = rt.kit.modals.slice(); ms.forEach(m => m.close()); }, { global: true });
    def('inspect', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; K.inspect(rt, o, { title: a[1] !== undefined ? L.toText(a[1]) : o.name, text: a[2] !== undefined ? L.toText(a[2]) : '' }); });
    def('open,openDoor', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; const d = K.entry(o, 'Door'); if (d) { d.st.locked = false; K.doorSet(rt, d, true); } });
    def('close,closeDoor', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; const d = K.entry(o, 'Door'); if (d) K.doorSet(rt, d, false); });
    def('unlock', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; const d = K.entry(o, 'Door'); if (d) d.st.locked = false; });
    def('lock', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; const d = K.entry(o, 'Door'); if (d) { K.doorSet(rt, d, false); d.st.locked = true; } });
    def('followPath', (ctx, t, a, n) => {
      const pathObj = obj(a[0], 'followPath', n);
      let ent = K.entry(t, 'Mover');
      if (!ent) { const c = Fizz.makeComponent('Mover', { path: pathObj.name, start: 'start' }); ent = { o: t, c, spec: K.specs.Mover, st: {} }; (t.kitEntries = t.kitEntries || []).push(ent); rt.kit.entries.push(ent); K.specs.Mover.init(rt, t, c, ent.st); }
      ent.c.path = pathObj.name; ent.c.motion = 'path'; if (a[1] !== undefined) ent.c.speed = num(a, 1, 'followPath', 'a speed', n);
      if (a[2] !== undefined) ent.c.loop = txt(a, 2, 'followPath', 'a repeat mode', n);
      ent.st.curve = null; ent.st.on = true; ent.st.leg = 0; ent.st.done = false;
    });
    def('stopPath', (ctx, t) => { const ent = K.entry(t, 'Mover'); if (ent) ent.st.on = false; });
    def('orbit', (ctx, t, a, n) => {
      const target = a[0] === undefined || a[0] === null ? null : obj(a[0], 'orbit', n);
      let ent = K.entry(t, 'Mover');
      if (!ent) { const c = Fizz.makeComponent('Mover', { motion: 'orbit' }); ent = { o: t, c, spec: K.specs.Mover, st: {} }; (t.kitEntries = t.kitEntries || []).push(ent); rt.kit.entries.push(ent); K.specs.Mover.init(rt, t, c, ent.st); }
      Object.assign(ent.c, { motion: 'orbit', target: target ? target.name : '', radius: num(a, 1, 'orbit', 'a radius', n, 4), speed: num(a, 2, 'orbit', 'a speed', n, 3), face: true });
      ent.st.on = true;
    });
    def('arcTo,throwTo', (ctx, t, a, n) => {
      const to = L.isObj(a[0]) ? rt.posOf(a[0]) : (a[0] instanceof L.Vec ? a[0] : null);
      if (!to) throw E('`arcTo` needs a position or an object to fly to.', n, 'Example: arcTo Basket, 3, 1');
      const h = num(a, 1, 'arcTo', 'a height', n, 2), secs = Math.max(0.05, num(a, 2, 'arcTo', 'seconds', n, 1));
      const from = rt.posOf(t); let k = 0;
      if (t.dynamic) t.body.velocity.set(0, 0, 0);
      rt.kit.arcs = rt.kit.arcs || [];
      const arc = { o: t, from, to, h, secs, k, done: false };
      rt.kit.arcs.push(arc);
      return until(() => arc.done);
    });
    def('launchAt', (ctx, t, a, n) => {
      if (!t.body || !t.dynamic) throw E('`launchAt` needs a Rigidbody.', n);
      const to = L.isObj(a[0]) ? rt.posOf(a[0]) : a[0];
      if (!(to instanceof L.Vec)) throw E('`launchAt` needs a position or object.', n);
      const h = Math.max(0.2, num(a, 1, 'launchAt', 'a height', n, 3)), g = Math.abs(rt.world.gravity.y) || 18;
      const p = rt.posOf(t);
      const peak = Math.max(p.y, to.y) + h;
      const vy = Math.sqrt(2 * g * (peak - p.y));
      const tUp = vy / g, tDown = Math.sqrt(2 * Math.max(0.01, peak - to.y) / g), T2 = tUp + tDown;
      t.body.velocity.set((to.x - p.x) / T2, vy, (to.z - p.z) / T2); t.body.wakeUp();
    });
    def('rotateTo,turnSmooth', (ctx, t, a, n) => {
      const r = a[0] instanceof L.Vec ? a[0] : new L.Vec(0, num(a, 0, 'rotateTo', 'an angle', n), 0);
      const secs = Math.max(0.01, num(a, 1, 'rotateTo', 'seconds', n, 0.5));
      const THREE = T();
      const from = t.node.quaternion.clone(), to = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.x * D2R, r.y * D2R, r.z * D2R, 'YXZ'));
      let k = 0;
      rt.kit.rots = rt.kit.rots || [];
      const job = { t, from, to, secs, k, done: false };
      rt.kit.rots.push(job);
      return until(() => job.done);
    });
    def('faceSmooth,turnToward', (ctx, t, a, n) => {
      const pos = L.isObj(a[0]) ? rt.posOf(a[0]) : a[0];
      if (!(pos instanceof L.Vec)) throw E('`faceSmooth` needs an object or position.', n);
      const p = rt.posOf(t);
      const yaw = Math.atan2(pos.x - p.x, pos.z - p.z) / D2R;
      return rt.commands.rotateto.fn(ctx, t, [new L.Vec(0, yaw, 0), a[1] === undefined ? 0.4 : a[1]], n);
    });
    def('aiState,setAIStep', (ctx, t, a, n) => { const ent = K.entry(t, 'AIBrain'); if (!ent) throw E(`"${t.name}" has no AI Brain.`, n); enterState(rt, t, ent.c, ent.st, txt(a, 0, 'aiState', 'a step name', n)); });
  });
  K.hook('pre', (rt, dt) => {
    const k = rt.kit;
    if (k.arcs && k.arcs.length) {
      for (const arc of k.arcs) {
        if (arc.o.destroyed) { arc.done = true; continue; }
        arc.k = Math.min(1, arc.k + dt / arc.secs);
        const f = arc.from, to = arc.to, kk = arc.k;
        const y = f.y + (to.y - f.y) * kk + arc.h * 4 * kk * (1 - kk);
        rt.setWorldPos(arc.o, new L.Vec(f.x + (to.x - f.x) * kk, y, f.z + (to.z - f.z) * kk), true);
        if (arc.k >= 1) arc.done = true;
      }
      k.arcs = k.arcs.filter(a => !a.done);
    }
    if (k.rots && k.rots.length) {
      for (const j of k.rots) {
        if (j.t.destroyed) { j.done = true; continue; }
        j.k = Math.min(1, j.k + dt / j.secs);
        j.t.node.quaternion.copy(j.from).slerp(j.to, K.EASE.smooth(j.k));
        if (j.t.isPlayer && j.t.ctrl) j.t.ctrl.yaw = new (T().Euler)().setFromQuaternion(j.t.node.quaternion, 'YXZ').y + Math.PI;
        rt.syncBodyRotation(j.t);
        if (j.k >= 1) j.done = true;
      }
      k.rots = k.rots.filter(j => !j.done);
    }
  });

  return K;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit', fn: FizzKitModule });
FizzKitModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
