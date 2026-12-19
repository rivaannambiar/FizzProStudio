/*!
 * Fizz Studio — gameplay kit, part 5
 * Input system (keyboard + game controller + touch share named actions).
 * More features are added to this file over time.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit5Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, el = K.el;
  const T = () => Fizz.libs.THREE;
  const K5 = Fizz.Kit5 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** like K.el, but the rest of the arguments are children (elements or text) */
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined) e.append(k); return e; };

  const CSS = `
.fz5-toast{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:rgba(10,8,14,.8);color:#fff;padding:7px 14px;border-radius:999px;font:800 14px "Nunito",sans-serif;z-index:60;pointer-events:none;animation:fz5in .25s}
@keyframes fz5in{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}
.fz5-boss{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:min(560px,80%);z-index:45;text-align:center;font:400 20px "Lilita One","Nunito",sans-serif;color:#fff;text-shadow:0 2px 0 #000a;pointer-events:none}
.fz5-boss .b{height:16px;border-radius:99px;background:rgba(0,0,0,.55);border:2px solid #fff;overflow:hidden;margin-top:4px}.fz5-boss .b i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff2d55,#ff8a3d);transition:width .2s}
.fz5-num{position:absolute;transform:translate(-50%,-50%);font:400 22px "Lilita One","Nunito",sans-serif;color:#ffd166;text-shadow:0 2px 0 #000;pointer-events:none;z-index:44;animation:fz5num .8s ease-out forwards}
@keyframes fz5num{from{opacity:1;margin-top:0}to{opacity:0;margin-top:-50px}}
.fz5-emo{position:absolute;transform:translate(-50%,-100%);font-size:44px;z-index:44;pointer-events:none;animation:fz5pop .3s;filter:drop-shadow(0 3px 0 #0006)}
@keyframes fz5pop{from{transform:translate(-50%,-100%) scale(.3)}to{transform:translate(-50%,-100%) scale(1)}}
.fz5-wheel{position:absolute;inset:0;z-index:70;background:rgba(0,0,0,.35);display:grid;place-items:center}.fz5-wheel .r{position:relative;width:min(340px,80vw);aspect-ratio:1;border-radius:50%;background:rgba(20,14,24,.85);border:3px solid #fff3}
.fz5-wheel button{position:absolute;transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;border:0;background:#ffffff18;font-size:30px;cursor:pointer}.fz5-wheel button:hover,.fz5-wheel button.fz5-focus{background:#ff4f5a;transform:translate(-50%,-50%) scale(1.12)}
.fz5-wheel .c{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#fff;font:400 20px "Lilita One","Nunito",sans-serif}
.fz5-look{position:absolute;inset:0;z-index:72;background:rgba(10,6,14,.72);display:grid;place-items:center;font:700 15px "Nunito",sans-serif;color:#fff}
.fz5-look .card{background:#1d1422;border-radius:20px;padding:18px 20px;width:min(440px,92vw);max-height:92%;overflow:auto;box-shadow:0 20px 60px #000a;text-align:center}.fz5-look h2{font:400 26px "Lilita One","Nunito",sans-serif;margin:0 0 6px}
.fz5-look canvas{width:150px;height:150px}.fz5-look .row{display:grid;grid-template-columns:1fr 34px 1.3fr 34px;gap:6px;align-items:center;margin:5px 0}.fz5-look .row .l{text-align:left;opacity:.8}.fz5-look .row .v{background:#ffffff12;border-radius:8px;padding:5px;text-transform:capitalize}.fz5-look .row .v.sw{height:24px;border:2px solid #fff6}
.fz5-look button{border:0;border-radius:10px;background:#ffffff1a;color:#fff;font:800 15px "Nunito",sans-serif;padding:6px;cursor:pointer}.fz5-look .btns{display:flex;gap:8px;justify-content:center;margin-top:12px}.fz5-look .btns button{padding:9px 18px;border-radius:99px}.fz5-look .go{background:#ff4f5a}
.fz5-look .achs{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-top:8px}.fz5-look .achs .a{background:#ffffff0d;border-radius:12px;padding:10px;opacity:.55;display:grid;gap:2px}.fz5-look .achs .a.got{opacity:1;background:#ffd16622}.fz5-look .achs .i{font-size:28px}.fz5-look .achs span{font-size:12px;opacity:.75}
.fz5-map{position:absolute;z-index:42;border:3px solid #fffc;box-shadow:0 6px 20px #0008;transition:all .25s;cursor:pointer}.fz5-map.round{border-radius:50%}.fz5-map.big{left:50%!important;top:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%);width:min(80vw,80vh)!important;height:min(80vw,80vh)!important;border-radius:18px;z-index:65}
.fz5-photo{position:absolute;inset:0;z-index:80;cursor:grab}.fz5-photo .bar{position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:rgba(10,6,14,.8);padding:8px 10px;border-radius:99px;color:#fff;font:800 14px "Nunito",sans-serif}.fz5-photo .bar button,.fz5-photo select{border:0;border-radius:99px;padding:6px 12px;font:800 13px "Nunito",sans-serif;background:#ffffff1f;color:#fff;cursor:pointer}.fz5-photo .bar .go{background:#ff4f5a}.fz5-photo .tip{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);color:#fffc;font:700 13px "Nunito",sans-serif;text-shadow:0 1px 3px #000}
.fz5-hideui .fzk,.fz5-hideui .fz-ui,.fz5-hideui .fz3-pbtn,.fz5-hideui .fz-hint{visibility:hidden!important}
.fzk-dlg .box.fz5-hasp{padding-left:132px;min-height:110px}.fzk-dlg .fz5-por{position:absolute;left:14px;bottom:12px;width:104px;height:104px;border-radius:16px;object-fit:cover;background:#0006;border:3px solid #fff}
.fz5-ach{position:absolute;right:16px;bottom:16px;z-index:75;display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#2a1f08,#1a1206);border:2px solid #ffd166;border-radius:16px;padding:10px 16px;color:#fff;font:700 14px "Nunito",sans-serif;animation:fz5ach .4s;box-shadow:0 10px 30px #0008}.fz5-ach .i{font-size:34px}.fz5-ach small{display:block;color:#ffd166;font-weight:800;text-transform:uppercase;font-size:11px;letter-spacing:.06em}.fz5-ach b{display:block;font-size:16px}.fz5-ach span{opacity:.8;font-size:12px}
@keyframes fz5ach{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}
.fz5-stats{position:absolute;left:10px;top:60px;z-index:90;background:rgba(8,6,12,.85);color:#fff;font:600 12px "JetBrains Mono",monospace;padding:8px 10px;border-radius:10px;min-width:210px;pointer-events:none}.fz5-stats h4{margin:0 0 4px;font:800 13px "Nunito",sans-serif}.fz5-stats div{display:flex;justify-content:space-between;gap:10px}.fz5-stats .bad{color:#ff6b6b}.fz5-stats .w{display:block;margin-top:4px;opacity:.8;white-space:normal}
.fz5-tmenu,.fz5-tmenu *{pointer-events:auto}.fz5-mod{width:290px;max-height:calc(100% - 80px);overflow:auto}.fz5-mod h4{margin:2px 4px 6px;color:#fff;font:900 16px \"Nunito\",sans-serif}.fz5-row{display:grid;grid-template-columns:1fr;gap:2px;background:#ffffff12;border-radius:10px;padding:6px 10px;color:#fff;font:800 13px \"Nunito\",sans-serif}.fz5-row input{width:100%;accent-color:#ffd23f}.fz5-row b{color:#ffd23f;font-size:12px}.fz5-mod button.small{font-size:12px;padding:6px 10px;opacity:.85}.fz5-tp{border:0;border-radius:10px;padding:8px;background:#ffffff1c;color:#fff;font:800 13px \"Nunito\",sans-serif}.fz5-tp option{color:#000}.fz5-hint{color:#ffffff88;font:700 11px \"Nunito\",sans-serif;text-align:center;margin-top:4px}.fz5-tmenu{position:absolute;right:120px;top:58px;z-index:91;display:grid;gap:4px;background:#1c1320f2;padding:8px;border-radius:14px;box-shadow:0 10px 30px #0009}.fz5-tmenu button{border:0;background:#ffffff12;color:#fff;font:800 13px "Nunito",sans-serif;padding:8px 12px;border-radius:10px;text-align:left;cursor:pointer;pointer-events:auto}.fz5-tmenu button:hover{background:#ff4f5a55}.fz5-tmenu button.on{background:#2bb67355}
.fzk-modal button.fz5-focus,.fzk-dlg button.fz5-focus,.fz3-pause button.fz5-focus,.fz-end button.fz5-focus{outline:3px solid #ffd166;outline-offset:3px}`;
  function css() { if (document.getElementById('fz5css')) return; const st = document.createElement('style'); st.id = 'fz5css'; st.textContent = CSS; document.head.appendChild(st); }
  K5.toast = function (rt, text, secs) {
    if (!rt.kit || !rt.kit.ui) return; css();
    const t = el('div', 'fz5-toast', text); rt.kit.ui.appendChild(t); setTimeout(() => t.remove(), (secs || 2.2) * 1000);
  };

  /* =====================================================================
   * INPUT SYSTEM
   * Every control has a name. The keyboard, a game controller and touch
   * all feed the same names, so games (and your scripts) just ask
   * "is jump pressed?" and work on any device.
   * ===================================================================== */
  const ACTIONS = {
    jump: ['space'], run: ['shift'], use: ['e'], attack: ['mouse', 'f'], aim: ['rightmouse'], crouch: ['c'],
    emote: ['b'], pause: ['p', 'escape'], next: ['q'], prev: ['z'], map: ['m'], photo: ['k']
  };
  K5.ACTIONS = ACTIONS;
  // standard controller layout → the key each button acts like
  const PAD = { 0: 'space', 1: 'c', 2: 'e', 3: 'b', 4: 'shift', 5: 'q', 6: 'rightmouse', 7: 'mouse', 8: 'm', 9: 'p', 10: 'shift', 11: 'v', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
  K5.PAD_NAMES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Back', 9: 'Start', 10: 'L3', 11: 'R3', 12: 'D-pad up', 13: 'D-pad down', 14: 'D-pad left', 15: 'D-pad right' };

  function makeInput(rt) {
    const binds = Object.assign({}, ACTIONS); const custom = ((rt.project.game || {}).input) || {};
    for (const a of Object.keys(custom)) { const v = custom[a]; if (v) binds[a] = (Array.isArray(v) ? v : String(v).split(',')).map(x => L.normalizeKey(String(x).trim())).filter(Boolean); }
    const inp = {
      binds, pad: null, padKeys: new Set(), padPrev: [], stick: { x: 0, y: 0 }, rstick: { x: 0, y: 0 }, touch: null, last: 'keyboard', sens: 1,
      /** smooth movement from a controller or the touch stick (null when not used) */
      analog() {
        const s = Math.hypot(inp.stick.x, inp.stick.y) > 0.18 ? inp.stick : inp.touch && Math.hypot(inp.touch.x, inp.touch.y) > 0.15 ? inp.touch : null;
        if (!s) return null; const m = Math.min(1, Math.hypot(s.x, s.y)); const k = m > 0 ? (m - 0.12) / 0.88 / m : 0;
        return { x: clamp(s.x * k, -1, 1), z: clamp(-s.y * k, -1, 1) };
      },
      down(a) { return (binds[a] || [a]).some(k => rt.keys.has(k)); },
      pressed(a) { return (binds[a] || [a]).some(k => rt.pressedNow.has(k)); },
      released(a) { return (binds[a] || [a]).some(k => rt.releasedNow && rt.releasedNow.has(k)); },
      poll() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
        for (const p of pads || []) if (p && p.connected && p.buttons && p.buttons.length >= 10) { gp = p; break; }
        if (!gp) { if (inp.pad) { inp.pad = null; inp.stick.x = inp.stick.y = 0; for (const k of inp.padKeys) { rt.keys.delete(k); rt.queue.push({ t: 'ku', k }); } inp.padKeys.clear(); K5.toast(rt, '🎮 Controller disconnected'); } return; }
        if (!inp.pad) { inp.pad = gp.id || 'controller'; K5.toast(rt, '🎮 Controller connected!'); }
        const dz = v => Math.abs(v) < 0.15 ? 0 : v;
        inp.stick.x = dz(gp.axes[0] || 0); inp.stick.y = dz(gp.axes[1] || 0);
        inp.rstick.x = dz(gp.axes[2] || 0); inp.rstick.y = dz(gp.axes[3] || 0);
        // the right stick looks around, like moving the mouse
        if (inp.rstick.x || inp.rstick.y) { const sp = 16 * inp.sens; rt.mouse.dx += Math.sign(inp.rstick.x) * inp.rstick.x * inp.rstick.x * sp; rt.mouse.dy += Math.sign(inp.rstick.y) * inp.rstick.y * inp.rstick.y * sp * 0.8; }
        const want = new Set();
        gp.buttons.forEach((b, i) => { const on = typeof b === 'object' ? (b.pressed || b.value > 0.4) : b > 0.4; if (on && PAD[i]) want.add(PAD[i]); });
        // in menus the left stick works like the D-pad
        if (rt.kit && rt.kit.modal > 0) { if (inp.stick.y < -0.6) want.add('up'); if (inp.stick.y > 0.6) want.add('down'); }
        if (Math.hypot(inp.stick.x, inp.stick.y) > 0.2 || want.size) inp.last = 'controller';
        for (const k of want) if (!inp.padKeys.has(k)) { inp.padKeys.add(k); if (!rt.keys.has(k)) { rt.keys.add(k); rt.queue.push({ t: 'kd', k }); } }
        for (const k of [...inp.padKeys]) if (!want.has(k)) { inp.padKeys.delete(k); rt.keys.delete(k); rt.queue.push({ t: 'ku', k }); }
      },
      rumble(strength, secs) {
        const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads || []) { if (!p || !p.vibrationActuator) continue; try { p.vibrationActuator.playEffect('dual-rumble', { duration: Math.round((secs || 0.2) * 1000), strongMagnitude: clamp(strength || 0.6, 0, 1), weakMagnitude: clamp((strength || 0.6) * 0.7, 0, 1) }); } catch (e) { /* not supported */ } }
        try { if (navigator.vibrate && inp.last !== 'controller' && rt.kit && rt.kit.touchUI) navigator.vibrate(Math.round((secs || 0.2) * 1000)); } catch (e) { /* */ }
      }
    };
    return inp;
  }
  K5.input = rt => rt.input || (rt.input = makeInput(rt));
  K.hook('attach', rt => { if (!rt.input) rt.input = makeInput(rt); });

  // controller (and arrow keys) can move through menu buttons; A / Enter presses the highlighted one
  function menuButtons(rt) {
    const k = rt.kit; let box = k && k.modals.length ? k.modals[k.modals.length - 1].el : null;
    if (!box) box = (rt.container || document).querySelector('.fz3-pause') || (rt.container || document).querySelector('.fz-end');
    if (!box) return [];
    return [...box.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.disabled);
  }
  K.hook('key', (rt, key) => {
    const inp = rt.input; if (!inp || inp.last !== 'controller') return false;
    const btns = menuButtons(rt); if (!btns.length) return false;
    const cur = btns.findIndex(b => b.classList.contains('fz5-focus'));
    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
      const d = key === 'up' || key === 'left' ? -1 : 1; const n = cur < 0 ? 0 : (cur + d + btns.length) % btns.length;
      btns.forEach(b => b.classList.remove('fz5-focus')); btns[n].classList.add('fz5-focus'); try { btns[n].focus({ preventScroll: true }); } catch (e) { /* */ } return true;
    }
    if ((key === 'space' || key === 'enter' || key === 'e') && cur >= 0) { btns[cur].click(); btns.forEach(b => b.classList.remove('fz5-focus')); return true; }
    return false;
  });

  /* =====================================================================
   * MOVEMENT: ladders, ziplines, swinging ropes, noclip
   * The player is in at most one "mode" at a time (rt.k5.mode).
   * ===================================================================== */
  K.hooks.move = K.hooks.move || [];
  const k5 = rt => rt.k5 || (rt.k5 = { mode: null, checkpoint: null, lives: null, hit: null, cool: 0 });
  K5.state = k5;
  const V3 = () => new (T().Vector3)();
  function playerBox(rt) { const p = rt.player; const h = p.ctrl ? p.ctrl.height : 2, r = p.ctrl ? p.ctrl.radius : 0.4; const c = rt.posOf(p); return { x: c.x, y: c.y, z: c.z, h, r, feet: c.y - h / 2 }; }
  function stickY(rt) { const an = rt.input && rt.input.analog(); let v = 0; if (rt.autoMove && rt.autoMove.climb) return 1; /* the Test Monkey climbing */ if (rt.keys.has('w') || rt.keys.has('up')) v += 1; if (rt.keys.has('s') || rt.keys.has('down')) v -= 1; if (an && Math.abs(an.z) > 0.3) v = an.z; return clamp(v, -1, 1); }
  function noGravity(rt, b) { b.force.y -= rt.world.gravity.y * b.mass; }
  K5.setMode = function (rt, m) {
    const s = k5(rt), pl = rt.player; if (!pl) return;
    const old = s.mode;
    if (old) { if (old.exit) old.exit(m); if (pl.ctrl && old.prevCanMove !== undefined) pl.ctrl.canMove = old.prevCanMove; }
    s.mode = m;
    if (m && pl.ctrl && m.type !== 'noclip') { m.prevCanMove = pl.ctrl.canMove; pl.ctrl.canMove = false; }
  };
  K.hook('move', (rt, dt) => {
    const s = k5(rt), m = s.mode, pl = rt.player; if (!m || !pl || !pl.body) return;
    if (rt.ended || (rt.kit && (rt.kit.cine || rt.kit.modal))) { if (m.type !== 'noclip') { pl.body.velocity.set(0, 0, 0); noGravity(rt, pl.body); } return; }
    m.update(dt);
  });

  /* ---------- Ladder */
  K.def('Ladder', {
    label: 'Ladder', cat: 'Movement', icon: 'physics', color: '#c58b4a',
    desc: 'Walk into it and press forward (W, up, or the stick) to climb. Jump to let go.',
    defaults: { speed: 3.5, autoGrab: true },
    fields: [{ k: 'speed', label: 'Climb speed', type: 'number' }, { k: 'autoGrab', label: 'Grab by walking into it', type: 'bool' }],
    update(rt, o, c, st) {
      const s = k5(rt), pl = rt.player; if (!pl || !pl.body || rt.ended) return;
      if (s.mode && s.mode.type === 'ladder' && s.mode.o === o) return;
      if (s.mode) return;
      const THREE = T(); const box = st.box || (st.box = new THREE.Box3()); box.setFromObject(o.node); box.expandByScalar(0.45);
      const P = playerBox(rt); const inside = P.x > box.min.x && P.x < box.max.x && P.z > box.min.z && P.z < box.max.z && P.feet < box.max.y - 0.2 && P.y + P.h / 2 > box.min.y;
      if (!inside) return;
      const up = stickY(rt);
      if (up > 0.3 && c.autoGrab !== false || (up < -0.3 && !pl.ctrl.grounded)) climb(rt, o, c, box);
    }
  });
  function climb(rt, o, c, box) {
    const pl = rt.player, b = pl.body, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const m = {
      type: 'ladder', o,
      update(dt) {
        const P = playerBox(rt), up = stickY(rt), sp = +c.speed || 3.5;
        b.velocity.set((clamp(cx, P.x - 0.4, P.x + 0.4) - P.x) * 0 , up * sp, 0); noGravity(rt, b);
        if (rt.pressedNow.has('space')) { const f = V3(); rt.camera.getWorldDirection(f); f.y = 0; f.normalize(); b.velocity.set(-f.x * 3, 5, -f.z * 3); K5.setMode(rt, null); return; }
        if (P.feet > box.max.y - 0.5 && up > 0) { const away = V3().set(P.x - cx, 0, P.z - cz); const f = V3(); rt.camera.getWorldDirection(f); f.y = 0; f.normalize(); b.velocity.set(f.x * 3.5, 4, f.z * 3.5); K5.setMode(rt, null); void away; return; }
        if (pl.ctrl.grounded && up < 0) { K5.setMode(rt, null); return; }
        const inX = P.x > box.min.x - 0.3 && P.x < box.max.x + 0.3 && P.z > box.min.z - 0.3 && P.z < box.max.z + 0.3; if (!inX) K5.setMode(rt, null);
        pl.ctrl.climbing = true;
      },
      exit() { pl.ctrl.climbing = false; }
    };
    K5.setMode(rt, m); Fizz.Audio.play('click', 0.3);
  }

  /* ---------- Zipline */
  K.def('Zipline', {
    label: 'Zipline', cat: 'Movement', icon: 'move', color: '#5cc8ff',
    desc: 'A cable from this object to another one (or to a spot). Press E near the start to ride it. Jump to let go.',
    defaults: { to: '', end: [0, -4, 20], speed: 14, cable: '#2b2b2b', handle: true },
    fields: [{ k: 'to', label: 'Ends at object', type: 'object' }, { k: 'end', label: 'Or ends at offset', type: 'vec3' }, { k: 'speed', label: 'Top speed', type: 'number' }, { k: 'cable', label: 'Cable color', type: 'color' }],
    range: 3,
    init(rt, o, c, st) { st.line = null; },
    ends(rt, o, c) { const a = rt.posOf(o); const tgt = c.to ? rt.findByName(c.to) : null; const e = tgt ? rt.posOf(tgt) : new L.Vec(a.x + (+c.end[0] || 0), a.y + (+c.end[1] || 0), a.z + (+c.end[2] || 0)); const THREE = T(); return [new THREE.Vector3(a.x, a.y + topOf(o), a.z), new THREE.Vector3(e.x, e.y + (tgt ? topOf(tgt) : 0), e.z)]; },
    update(rt, o, c, st) {
      const [A, B] = this.ends(rt, o, c); const key = A.toArray().concat(B.toArray()).map(v => v.toFixed(2)).join();
      if (st.key !== key) { st.key = key; if (st.line) { st.line.parent && st.line.parent.remove(st.line); st.line.geometry.dispose(); } const THREE = T(); const path = new THREE.LineCurve3(A, B); st.line = new THREE.Mesh(new THREE.TubeGeometry(path, 1, 0.035, 6, false), new THREE.MeshStandardMaterial({ color: c.cable || '#2b2b2b', roughness: 0.6, metalness: 0.4 })); rt.scene.add(st.line); }
      st.A = A; st.B = B;
    },
    dispose(rt, o, c, st) { if (st.line) { st.line.parent && st.line.parent.remove(st.line); st.line.geometry.dispose(); } },
    prompt: (rt) => k5(rt).mode ? null : 'Ride zipline',
    interact(rt, o, c, st) { if (!st.A) return; ride(rt, c, st); }
  });
  function topOf(o) { const THREE = T(); const b = new THREE.Box3().setFromObject(o.node); if (b.isEmpty()) return 0; return b.max.y - o.node.getWorldPosition(new THREE.Vector3()).y - 0.15; }
  function ride(rt, c, st) {
    const pl = rt.player, b = pl.body, THREE = T();
    let A = st.A.clone(), B = st.B.clone(); if (A.y < B.y && c.downhill !== false && !c.to) { const t = A; A = B; B = t; }
    const len = A.distanceTo(B), dir = B.clone().sub(A).normalize(); const P = playerBox(rt);
    let t = clamp(new THREE.Vector3(P.x, P.y, P.z).sub(A).dot(dir), 0, len - 1); let v = 3;
    const hang = P.h / 2 + 0.35; Fizz.Audio.play('whoosh', 0.5);
    K5.setMode(rt, {
      type: 'zip',
      update(dt) {
        const slope = -dir.y; v = clamp(v + (slope * 9.8 + 2.5) * dt, 2, +c.speed || 14); t += v * dt;
        const p = A.clone().addScaledVector(dir, Math.min(t, len)); const want = new THREE.Vector3(p.x, p.y - hang, p.z);
        b.velocity.set((want.x - b.position.x) / dt, (want.y - b.position.y) / dt, (want.z - b.position.z) / dt); noGravity(rt, b);
        if (rt.pressedNow.has('space') || t >= len - 0.3) { b.velocity.set(dir.x * v * 0.8, Math.max(3, dir.y * v) + 2, dir.z * v * 0.8); K5.setMode(rt, null); }
      }
    });
  }

  /* ---------- Swinging rope */
  K.def('SwingRope', {
    label: 'Swinging rope', cat: 'Movement', icon: 'physics', color: '#a0743c',
    desc: 'A rope hanging from this object. Jump into it to grab on, press forward to swing higher, and jump to let go.',
    defaults: { length: 6, color: '#8a6a3c', pump: 6 },
    fields: [{ k: 'length', label: 'Rope length', type: 'number' }, { k: 'pump', label: 'Swing power', type: 'number' }, { k: 'color', label: 'Rope color', type: 'color' }],
    init(rt, o, c, st) { const THREE = T(); st.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: c.color || '#8a6a3c', roughness: 0.9 })); rt.scene.add(st.rope); st.sway = Math.random() * 6; st.cool = 0; },
    update(rt, o, c, st, dt) {
      const THREE = T(); const a = rt.posOf(o); const A = new THREE.Vector3(a.x, a.y, a.z), len = +c.length || 6; st.A = A;
      const s = k5(rt), pl = rt.player; st.cool -= dt;
      let end;
      if (s.mode && s.mode.type === 'swing' && s.mode.o === o) end = s.mode.hand.clone();
      else { st.sway += dt; end = A.clone().add(new THREE.Vector3(Math.sin(st.sway * 1.3) * 0.15, -len, Math.cos(st.sway) * 0.1)); }
      const d = end.clone().sub(A); st.rope.position.copy(A); st.rope.scale.set(1, d.length(), 1); st.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
      if (!pl || !pl.body || s.mode || st.cool > 0 || pl.ctrl.grounded) return;
      // grab when the player flies close to the rope
      const P = playerBox(rt), pp = new THREE.Vector3(P.x, P.y + P.h * 0.3, P.z);
      const ab = new THREE.Vector3(0, -len, 0); const tt = clamp(pp.clone().sub(A).dot(ab) / ab.lengthSq(), 0.25, 1); const closest = A.clone().addScaledVector(ab, tt);
      if (closest.distanceTo(pp) < 0.9) swing(rt, o, c, st, A, pp);
    },
    dispose(rt, o, c, st) { if (st.rope) st.rope.parent && st.rope.parent.remove(st.rope); }
  });
  function swing(rt, o, c, st, A, grab) {
    const pl = rt.player, b = pl.body, THREE = T(), len = Math.max(1.5, A.distanceTo(grab));
    let pos = grab.clone().sub(A).setLength(len); let vel = new THREE.Vector3(b.velocity.x, b.velocity.y, b.velocity.z);
    const P0 = playerBox(rt); const handOff = P0.h * 0.3; Fizz.Audio.play('whoosh', 0.4);
    const m = {
      type: 'swing', o, hand: grab.clone(),
      update(dt) {
        const f = V3(); rt.camera.getWorldDirection(f); f.y = 0; f.normalize(); const up = stickY(rt);
        vel.y -= 14 * dt; vel.addScaledVector(f, up * (+c.pump || 6) * dt);
        pos.addScaledVector(vel, dt); pos.setLength(len); const radial = pos.clone().normalize(); vel.addScaledVector(radial, -vel.dot(radial)); vel.multiplyScalar(1 - 0.08 * dt);
        const hand = A.clone().add(pos); m.hand.copy(hand);
        const want = hand.clone(); want.y -= handOff;
        b.velocity.set((want.x - b.position.x) / dt, (want.y - b.position.y) / dt, (want.z - b.position.z) / dt); noGravity(rt, b);
        if (rt.pressedNow.has('space')) { b.velocity.set(vel.x * 1.15, Math.max(vel.y, 0) * 1.1 + 5, vel.z * 1.15); st.cool = 0.6; K5.setMode(rt, null); }
      }
    };
    K5.setMode(rt, m);
  }

  /* ---------- Noclip (testing only): fly through walls */
  K5.noclip = function (rt, on) {
    const pl = rt.player; if (!pl || !pl.body) return;
    const s = k5(rt); on = on === undefined ? !(s.mode && s.mode.type === 'noclip') : on;
    if (!on) { if (s.mode && s.mode.type === 'noclip') K5.setMode(rt, null); return false; }
    const b = pl.body, was = b.collisionResponse;
    K5.setMode(rt, {
      type: 'noclip',
      update(dt) {
        const f = V3(); rt.camera.getWorldDirection(f); const r = new (T().Vector3)().crossVectors(f, new (T().Vector3)(0, 1, 0)).normalize();
        let ix = 0, iz = stickY(rt); if (rt.keys.has('d') || rt.keys.has('right')) ix += 1; if (rt.keys.has('a') || rt.keys.has('left')) ix -= 1;
        const sp = rt.keys.has('shift') ? 22 : 9; const v = f.clone().multiplyScalar(iz * sp).addScaledVector(r, ix * sp);
        if (rt.keys.has('space')) v.y += sp * 0.7; if (rt.keys.has('c') || rt.keys.has('ctrl')) v.y -= sp * 0.7;
        b.velocity.set(v.x, v.y, v.z); noGravity(rt, b); b.collisionResponse = false;
      },
      exit() { b.collisionResponse = was !== false; b.velocity.set(0, 0, 0); }
    });
    K5.toast(rt, '👻 Noclip on: fly with WASD, Space up, C down');
    return true;
  };

  /* ---------- Show hitboxes (testing only) */
  K5.hitboxes = function (rt, on) {
    const s = k5(rt), THREE = T(); on = on === undefined ? !s.hit : on;
    if (!on) { if (s.hit) { rt.scene.remove(s.hit.group); s.hit.group.traverse(n => { if (n.geometry) n.geometry.dispose(); }); s.hit = null; } return false; }
    const group = new THREE.Group(); group.name = 'fz-hitboxes'; rt.scene.add(group);
    s.hit = { group, items: [] };
    const mat = col => new THREE.LineBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: 0.9 });
    const add = (o, b) => {
      const col = o === rt.player ? '#ff3bd4' : b.collisionResponse === false ? '#33e0ff' : b.mass > 0 ? '#ffa31a' : '#5dff6a';
      b.shapes.forEach((sh, i) => {
        let g = null;
        if (sh.halfExtents) g = new THREE.BoxGeometry(sh.halfExtents.x * 2, sh.halfExtents.y * 2, sh.halfExtents.z * 2);
        else if (sh.radius !== undefined && sh.type === 1) g = new THREE.SphereGeometry(sh.radius, 10, 6);
        else if (sh.radiusTop !== undefined) g = new THREE.CylinderGeometry(sh.radiusTop, sh.radiusBottom, sh.height, 10);
        else if (sh.vertices && sh.vertices.length) { const pts = sh.vertices.map(v => new THREE.Vector3(v.x, v.y, v.z)); g = new THREE.BufferGeometry().setFromPoints(pts); }
        if (!g) return;
        const line = g.index || g.attributes.position.count > 2 && !sh.vertices ? new THREE.LineSegments(new THREE.EdgesGeometry(g), mat(col)) : new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: 0.05 }));
        line.renderOrder = 999; group.add(line); s.hit.items.push({ line, b, i });
      });
    };
    for (const o of rt.objects) if (o.body && !o.destroyed) add(o, o.body);
    K5.toast(rt, '📦 Hitboxes: green solid, orange moving, blue trigger, pink player');
    return true;
  };
  K.hook('post', rt => {
    const s = rt.k5; if (!s || !s.hit) return;
    for (const it of s.hit.items) { const b = it.b, off = b.shapeOffsets[it.i], q = b.shapeOrientations[it.i]; const w = b.quaternion.vmult(off); it.line.position.set(b.position.x + w.x, b.position.y + w.y, b.position.z + w.z); const qq = b.quaternion.mult(q); it.line.quaternion.set(qq.x, qq.y, qq.z, qq.w); it.line.visible = !!b.world; }
  });

  /* =====================================================================
   * CHECKPOINTS and START POSITIONS
   * ===================================================================== */
  K.def('Checkpoint', {
    label: 'Checkpoint', cat: 'Movement', icon: 'play', color: '#7ed957',
    desc: 'Touch it and you come back here when you fall or lose (instead of starting over).',
    defaults: { respawnOnDeath: true, lives: 0, message: 'Checkpoint!', order: 0 },
    fields: [{ k: 'respawnOnDeath', label: 'Come back here instead of game over', type: 'bool' }, { k: 'lives', label: 'Lives (0 = unlimited)', type: 'number' }, { k: 'message', label: 'Message', type: 'text' }],
    init(rt, o, c, st) { st.on = false; const mr = o.node.userData.mesh; st.mats = []; if (mr) mr.traverse(n => { if (n.isMesh && n.material && n.material.color) { n.material = n.material.clone(); st.mats.push(n.material); } }); },
    update(rt, o, c, st) {
      const pl = rt.player; if (!pl || st.on) return; const s = k5(rt);
      const THREE = T(); const box = st.box || (st.box = new THREE.Box3()); box.setFromObject(o.node); box.expandByScalar(0.6);
      const P = playerBox(rt); if (!(P.x > box.min.x && P.x < box.max.x && P.z > box.min.z && P.z < box.max.z && P.feet < box.max.y + 0.5 && P.y + P.h / 2 > box.min.y)) return;
      if (s.checkpoint && s.checkpoint.st !== st) s.checkpoint.st.on = false;
      st.on = true; const p = rt.posOf(o); s.checkpoint = { x: p.x, y: Math.max(P.feet, box.min.y + 0.6) + P.h / 2, z: p.z, st, c, yaw: pl.ctrl ? pl.ctrl.yaw : 0 };
      if (+c.lives > 0 && s.lives === null) s.lives = +c.lives;
      for (const m of st.mats) m.color.set('#7ed957'), m.emissive && m.emissive.set('#2a6b1c');
      rt.burst(rt.posOf(o), 'sparkle'); Fizz.Audio.play('ding', 0.7); if (c.message) K5.toast(rt, '🚩 ' + c.message);
      rt.vm && rt.vm.broadcast('checkpoint');
    }
  });
  K5.respawn = function (rt) {
    const s = k5(rt), pl = rt.player; if (!pl || !pl.body) return false;
    const cp = s.checkpoint || rt._startPos; if (!cp) return false;
    K5.setMode(rt, null);
    const b = pl.body; b.velocity.set(0, 0, 0); b.position.set(cp.x, cp.y + 0.3, cp.z); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
    if (cp.yaw !== undefined && pl.ctrl) pl.ctrl.yaw = cp.yaw;
    const hp = K.entry && K.entry(pl, 'Health'); if (hp && hp.st) { hp.st.hp = +hp.c.max || 100; hp.st.dead = false; } try { K.setAnim(rt, pl, 'idle'); } catch (e) { /* */ }
    if (rt.transitionIn) { try { rt.transitionIn('fade'); setTimeout(() => rt.transitionOut && rt.transitionOut(), 260); } catch (e) { /* */ } }
    rt.vm && rt.vm.broadcast('respawned');
    return true;
  };
  // falling or losing sends you back to the last checkpoint
  K.hook('start', rt => {
    if (rt._k5cp) return; rt._k5cp = true;
    const orig = rt.endGame.bind(rt);
    rt.endGame = function (won, text) {
      const s = k5(rt), cp = s.checkpoint;
      if (!won && cp && cp.c.respawnOnDeath !== false && !rt.ended) {
        if (s.lives === null || s.lives > 1) { if (s.lives !== null) s.lives--; K5.respawn(rt); K5.toast(rt, s.lives !== null ? `💔 ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left` : '🚩 Back to the checkpoint'); return; }
      }
      return orig(won, text);
    };
  });
  K.def('StartPosition', {
    label: 'Start position (testing)', cat: 'Movement', icon: 'play', color: '#ffd166',
    desc: 'Like a start pos in Geometry Dash: while testing in the editor, the player starts here. Exported games ignore it.',
    defaults: { enabled: true },
    fields: [{ k: 'enabled', label: 'Use it', type: 'bool' }],
    init(rt, o, c, st) { const mr = o.node.userData.mesh; if (mr && !(rt.opts.isEditor || window.FIZZ_DEBUG)) mr.visible = false; }
  });
  K.hook('start', rt => {
    if (!(rt.opts.isEditor || window.FIZZ_DEBUG) || !rt.player) return;
    const sp = (rt.kit.entries || []).find(e => e.c.type === 'StartPosition' && e.c.enabled !== false);
    const at = rt.opts.startAt || (sp ? (() => { const p = rt.posOf(sp.o); return { x: p.x, y: p.y + 1.2, z: p.z }; })() : null);
    if (!at) return; const b = rt.player.body; if (!b) return;
    b.position.set(at.x, at.y + (rt.player.ctrl ? rt.player.ctrl.height / 2 : 1), at.z); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.velocity.set(0, 0, 0);
    rt.player.node.position.set(b.position.x, b.position.y, b.position.z);
    rt._startPos = { x: b.position.x, y: b.position.y, z: b.position.z };
    K5.toast(rt, '▶ Playing from here');
  });

  /* =====================================================================
   * TEAMS and COLLISION LAYERS
   * ===================================================================== */
  const LAYERS = { Default: 1, Player: 2, Enemy: 4, Projectile: 8, Pickup: 16, Ghost: 32, 'Layer A': 64, 'Layer B': 128 };
  K5.LAYERS = LAYERS;
  K.def('Layer', {
    label: 'Team & layer', cat: 'Combat', icon: 'collider', color: '#b38cff',
    desc: 'Which team it is on (team-mates can\'t hurt each other) and what it passes straight through.',
    defaults: { team: '', layer: 'Default', passThrough: '' },
    fields: [{ k: 'team', label: 'Team', type: 'select', options: () => [['', '(none)'], ['player', 'Player\'s team'], ['enemy', 'Enemies'], ['neutral', 'Neutral (nobody hurts it)'], ['red', 'Red team'], ['blue', 'Blue team']] },
      { k: 'layer', label: 'Layer', type: 'select', options: () => Object.keys(LAYERS).map(k => [k, k]) },
      { k: 'passThrough', label: 'Passes through (layers)', type: 'text', hint: 'Like: Enemy, Player. Ghost passes through everything except Default.' }],
    init(rt, o, c) {
      const b = o.body; if (!b) return;
      const g = LAYERS[c.layer] || 1; if (!o.isPlayer) b.collisionFilterGroup = g;
      let mask = -1; for (const n of String(c.passThrough || '').split(',').map(x => x.trim()).filter(Boolean)) { const bit = LAYERS[n] || LAYERS[Object.keys(LAYERS).find(k => k.toLowerCase() === n.toLowerCase())]; if (bit) mask &= ~bit; }
      if (c.layer === 'Ghost') mask = LAYERS.Default;
      b.collisionFilterMask = mask;
    }
  });
  K5.teamOf = function (o) {
    if (!o) return null; const e = K.entry(o, 'Layer'); if (e && e.c.team) return e.c.team;
    if (o.isPlayer) return 'player'; const tag = String((o.data && o.data.tag) || '').toLowerCase(); if (tag === 'enemy' || K.entry(o, 'Boss')) return 'enemy'; if (tag === 'player') return 'player';
    return null;
  };
  /** Hurt something, unless it's on the same team (or neutral). */
  K5.hurt = function (rt, target, amount, from, opts) {
    if (!target || target.destroyed) return false; opts = opts || {};
    const tt = K5.teamOf(target), ft = typeof from === 'string' ? from : K5.teamOf(from);
    if (tt === 'neutral' || (tt && ft && tt === ft)) return false;
    if (!K.entry(target, 'Health') && !K.entry(target, 'Boss')) return false;
    K.damage(rt, target, amount);
    if (opts.knock && target.body && target.body.mass > 0) { const d = opts.knock; target.body.velocity.x += d.x; target.body.velocity.y += Math.max(1.5, d.y || 0); target.body.velocity.z += d.z; }
    if (opts.burn) status(rt, target, 'burn', opts.burn); if (opts.slow) status(rt, target, 'slow', opts.slow);
    if (target.isPlayer && rt.input) rt.input.rumble(0.5, 0.15);
    K5.hitNumber(rt, target, amount, opts.color);
    return true;
  };
  function status(rt, o, kind, secs) { o._fx = o._fx || {}; o._fx[kind] = Math.max(o._fx[kind] || 0, secs); }
  K.hook('post', (rt, dt) => {
    for (const o of rt.objects) { const fx = o._fx; if (!fx) continue;
      if (fx.burn > 0) { fx.burn -= dt; fx.bt = (fx.bt || 0) + dt; if (fx.bt > 0.5) { fx.bt = 0; K.damage(rt, o, 4); rt.burst(rt.posOf(o), 'fire'); } }
      if (o.isPlayer && o.ctrl) { if (fx.slow > 0) { fx.slow -= dt; if (!fx.slowed) { fx.slowed = [o.ctrl.walkSpeed, o.ctrl.runSpeed]; o.ctrl.walkSpeed *= 0.5; o.ctrl.runSpeed *= 0.5; } } else if (fx.slowed) { [o.ctrl.walkSpeed, o.ctrl.runSpeed] = fx.slowed; fx.slowed = null; } }
    }
  });
  K5.hitNumber = function (rt, o, amount, color) {
    if (!rt.kit || !rt.kit.ui || !(amount > 0)) return; const THREE = T();
    const p = new THREE.Vector3(); o.node.getWorldPosition(p); p.y += 1.4; p.project(rt.camera); if (p.z > 1) return;
    const d = el('div', 'fz5-num', '-' + Math.round(amount)); d.style.left = ((p.x + 1) / 2 * 100) + '%'; d.style.top = ((1 - p.y) / 2 * 100) + '%'; if (color) d.style.color = color;
    rt.kit.ui.appendChild(d); setTimeout(() => d.remove(), 800);
  };

  /* =====================================================================
   * PROJECTILES
   * ===================================================================== */
  const SHOTS = {
    ball: { speed: 22, damage: 15, size: 0.18, color: '#ffd166', gravity: 0, life: 3 },
    arrow: { speed: 32, damage: 25, size: 0.06, length: 0.9, color: '#c9a36b', gravity: 9, life: 4, arrow: true },
    fireball: { speed: 16, damage: 20, size: 0.32, color: '#ff6a1a', glow: true, gravity: 0, life: 3, burn: 3, puff: 'fire' },
    ice: { speed: 18, damage: 12, size: 0.26, color: '#9fe8ff', glow: true, gravity: 0, life: 3, slow: 2.5 },
    bomb: { speed: 12, damage: 40, size: 0.3, color: '#333344', gravity: 14, life: 4, explode: 3.2, bounce: 0.4 },
    rock: { speed: 15, damage: 25, size: 0.35, color: '#8a7f73', gravity: 16, life: 4 },
    bubble: { speed: 6, damage: 8, size: 0.4, color: '#bfe9ff', glow: true, gravity: -0.6, life: 6, opacity: 0.55 },
    laser: { speed: 0, damage: 18, size: 0.05, color: '#ff3355', laser: true, range: 60 }
  };
  K5.SHOTS = SHOTS;
  K5.fire = function (rt, from, dir, opts) {
    const THREE = T(), C = rt.CANNON; const s = k5(rt); s.shots = s.shots || [];
    const preset = SHOTS[(opts && opts.kind) || 'ball'] || SHOTS.ball; const given = {}; for (const k in (opts || {})) if (opts[k] !== undefined && !(typeof opts[k] === 'number' && !Number.isFinite(opts[k]))) given[k] = opts[k]; const o = Object.assign({}, preset, given);
    const d = new THREE.Vector3(dir.x, dir.y, dir.z); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); d.normalize();
    const start = new THREE.Vector3(from.x, from.y, from.z);
    const team = o.team || K5.teamOf(o.owner) || null;
    if (o.laser) {
      const end = start.clone().addScaledVector(d, o.range || 60); const res = new C.RaycastResult();
      rt.world.raycastClosest(new C.Vec3(start.x, start.y, start.z), new C.Vec3(end.x, end.y, end.z), { skipBackfaces: true, collisionFilterMask: ~LAYERS.Projectile }, res);
      if (res.hasHit) { end.set(res.hitPointWorld.x, res.hitPointWorld.y, res.hitPointWorld.z); const hit = res.body.rto; if (hit && hit !== o.owner) K5.hurt(rt, hit, o.damage, team || o.owner, { color: o.color }); rt.burst(end, 'sparks'); }
      const g = new THREE.BufferGeometry().setFromPoints([start, end]); const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: o.color })); rt.scene.add(line); setTimeout(() => { rt.scene.remove(line); g.dispose(); }, 90);
      if (o.sound !== false) Fizz.Audio.play(o.sound || 'laser', 0.4); return null;
    }
    let geo = o.arrow ? new THREE.CylinderGeometry(o.size, o.size, o.length || 0.9, 6).rotateX(Math.PI / 2) : new THREE.SphereGeometry(o.size, 12, 8);
    const mat = new THREE.MeshStandardMaterial({ color: o.color, emissive: o.glow ? o.color : '#000000', emissiveIntensity: o.glow ? 1.2 : 0, transparent: o.opacity !== undefined, opacity: o.opacity === undefined ? 1 : o.opacity, roughness: 0.5 });
    const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(start); rt.scene.add(mesh);
    const shot = { mesh, pos: start.clone(), vel: d.clone().multiplyScalar(o.speed), o, team, life: o.life || 3, owner: o.owner, homing: o.homing ? (o.target || null) : null };
    if (o.arrow) mesh.lookAt(start.clone().add(d));
    s.shots.push(shot); if (o.sound !== false) Fizz.Audio.play(o.sound || (o.arrow ? 'whoosh' : 'pew'), 0.35);
    if (K5.trailFor) K5.trailFor(rt, mesh, { color: o.color, width: o.size * 1.6, life: 0.25 });
    return shot;
  };
  function explode(rt, at, o, team) {
    rt.burst(at, 'boom'); Fizz.Audio.play('boom', 0.6); rt.shakeAmt = 0.3; rt.shakeDur = rt.shakeT = 0.3;
    for (const t of rt.objects) { if (t.destroyed || !t.node) continue; const p = rt.posOf(t); const dd = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z); if (dd < o.explode) K5.hurt(rt, t, o.damage * (1 - dd / o.explode * 0.6), team || o.owner, { knock: { x: (p.x - at.x) / (dd || 1) * 6, y: 5, z: (p.z - at.z) / (dd || 1) * 6 } }); }
  }
  K.hook('post', (rt, dt) => {
    const s = rt.k5; if (!s || !s.shots || !s.shots.length) return; const C = rt.CANNON, THREE = T();
    for (const sh of s.shots) {
      if (sh.dead) continue; sh.life -= dt; const o = sh.o;
      if (sh.homing && !sh.homing.destroyed) { const tp = rt.posOf(sh.homing); const want = new THREE.Vector3(tp.x - sh.pos.x, tp.y + 0.6 - sh.pos.y, tp.z - sh.pos.z).normalize().multiplyScalar(sh.vel.length()); sh.vel.lerp(want, Math.min(1, dt * 2.5)); }
      sh.vel.y -= (o.gravity || 0) * dt;
      const next = sh.pos.clone().addScaledVector(sh.vel, dt);
      const res = new C.RaycastResult();
      rt.world.raycastClosest(new C.Vec3(sh.pos.x, sh.pos.y, sh.pos.z), new C.Vec3(next.x, next.y, next.z), { skipBackfaces: true, collisionFilterMask: ~LAYERS.Projectile }, res);
      let hitObj = res.hasHit ? res.body.rto : null;
      if (res.hasHit && hitObj === sh.owner) { /* fly out of the shooter */ hitObj = null; res.hasHit = false; }
      if (res.hasHit && hitObj && K5.teamOf(hitObj) && K5.teamOf(hitObj) === sh.team && res.body.collisionResponse !== false) { res.hasHit = false; }
      if (res.hasHit && res.body.collisionResponse === false) res.hasHit = false;
      if (res.hasHit) {
        const at = new THREE.Vector3(res.hitPointWorld.x, res.hitPointWorld.y, res.hitPointWorld.z);
        if (o.explode) { if (o.bounce && sh.bounces === undefined && !(hitObj && (K.entry(hitObj, 'Health') || K.entry(hitObj, 'Boss')))) { sh.bounces = 1; const n = res.hitNormalWorld; const v = sh.vel; const dot = v.x * n.x + v.y * n.y + v.z * n.z; v.set(v.x - 2 * dot * n.x, v.y - 2 * dot * n.y, v.z - 2 * dot * n.z).multiplyScalar(o.bounce); sh.pos.copy(at).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), 0.05); sh.mesh.position.copy(sh.pos); continue; } explode(rt, at, o, sh.team); }
        else { if (hitObj) K5.hurt(rt, hitObj, o.damage, sh.team || sh.owner, { burn: o.burn, slow: o.slow, color: o.color, knock: { x: sh.vel.x * 0.15, y: 1.5, z: sh.vel.z * 0.15 } }); rt.burst(at, o.puff || 'sparks'); if (o.pierce && hitObj) { sh.pos.copy(next); sh.mesh.position.copy(next); continue; } }
        sh.dead = true; continue;
      }
      sh.pos.copy(next); sh.mesh.position.copy(next); if (o.arrow) sh.mesh.lookAt(next.clone().add(sh.vel));
      if (sh.life <= 0) { if (o.explode) explode(rt, sh.pos, o, sh.team); sh.dead = true; }
    }
    for (const sh of s.shots) if (sh.dead && sh.mesh.parent) { sh.mesh.parent.remove(sh.mesh); sh.mesh.geometry.dispose(); sh.mesh.material.dispose(); }
    s.shots = s.shots.filter(sh => !sh.dead);
  });
  K.hook('dispose', rt => { const s = rt.k5; if (s && s.shots) for (const sh of s.shots) if (sh.mesh.parent) sh.mesh.parent.remove(sh.mesh); });
  function aimOf(rt, o) {
    const THREE = T(); const pl = o || rt.player; const c = pl && pl.ctrl; const v = c ? c.view : 'third';
    const f = new THREE.Vector3();
    if (c && (v === 'first' || v === 'third')) { rt.camera.getWorldDirection(f); if (v === 'third') f.y = Math.max(f.y + 0.12, -0.3); }
    else if (c && v === 'side') { f.set(c.face || (c.moveX < 0 ? -1 : 1), 0, 0); }
    else { const y = pl.node.rotation.y; f.set(Math.sin(y), 0, Math.cos(y)); }
    return f.normalize();
  }
  K.hook('post', rt => { const c = rt.player && rt.player.ctrl; if (c && Math.abs(c.moveX) > 0.1) c.face = Math.sign(c.moveX); });
  K5.aim = aimOf;
  K.def('Shooter', {
    label: 'Shooter (projectiles)', cat: 'Combat', icon: 'sparkle', color: '#ff6a1a',
    desc: 'Fires projectiles at the player (or straight ahead): turrets, archers, wizards, cannons.',
    defaults: { kind: 'fireball', every: 2, range: 25, damage: 15, speed: 0, aim: 'player', count: 1, spread: 10, homing: false, onlyWhenSeen: true },
    fields: [{ k: 'kind', label: 'Projectile', type: 'select', options: () => Object.keys(SHOTS).map(k => [k, k[0].toUpperCase() + k.slice(1)]) },
      { k: 'every', label: 'Every (seconds)', type: 'number' }, { k: 'range', label: 'Range', type: 'number' }, { k: 'damage', label: 'Damage', type: 'number' }, { k: 'speed', label: 'Speed (0 = normal)', type: 'number' },
      { k: 'aim', label: 'Aims at', type: 'select', options: () => [['player', 'The player'], ['forward', 'Straight ahead']] }, { k: 'count', label: 'Shots at once', type: 'number' }, { k: 'spread', label: 'Spread (degrees)', type: 'number' }, { k: 'homing', label: 'Homing', type: 'bool' }],
    init(rt, o, c, st) { st.t = Math.random() * (+c.every || 2); },
    update(rt, o, c, st, dt) {
      st.t -= dt; if (st.t > 0 || rt.ended || (rt.kit && rt.kit.cine)) return; st.t = +c.every || 2;
      const pl = rt.player; const p = rt.posOf(o); const THREE = T();
      let dir;
      if (c.aim !== 'forward' && pl) { const q = rt.posOf(pl); const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d > (+c.range || 25)) return; dir = new THREE.Vector3(q.x - p.x, q.y + 0.3 - p.y, q.z - p.z); }
      else { const y = o.node.rotation.y; dir = new THREE.Vector3(Math.sin(y), 0, Math.cos(y)); }
      K5.volley(rt, o, new THREE.Vector3(p.x, p.y + 0.4, p.z), dir, c);
    }
  });
  K5.volley = function (rt, owner, from, dir, c) {
    const THREE = T(); const n = Math.max(1, Math.min(24, +c.count || 1)), spread = (+c.spread || 0) * Math.PI / 180;
    const base = new THREE.Vector3(dir.x, dir.y, dir.z).normalize();
    for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread; const d = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a); const start = new THREE.Vector3(from.x, from.y, from.z).addScaledVector(d, 0.9);
      K5.fire(rt, start, d, { kind: c.kind, damage: +c.damage || undefined, speed: +c.speed || undefined, owner, homing: !!c.homing, target: rt.player, sound: i ? false : undefined }); }
  };

  /* =====================================================================
   * CUSTOM WEAPONS (made with the Weapon maker)
   * ===================================================================== */
  const WTYPES = {
    sword: { melee: true, damage: 30, rate: 2.5, range: 2.4, color: '#d9dde6', knock: 6 },
    hammer: { melee: true, damage: 45, rate: 1.2, range: 2.6, color: '#8a7f73', knock: 11 },
    bow: { shot: 'arrow', damage: 30, rate: 1.4, charge: true, color: '#8b5a2b' },
    blaster: { shot: 'ball', damage: 15, rate: 5, color: '#5cc8ff' },
    shotgun: { shot: 'ball', damage: 9, rate: 1.2, count: 6, spread: 22, color: '#555566' },
    staff: { shot: 'fireball', damage: 22, rate: 1.6, color: '#7b4dff' },
    wand: { shot: 'ice', damage: 12, rate: 3, color: '#9fe8ff' },
    launcher: { shot: 'bomb', damage: 45, rate: 0.8, color: '#3d4a3a' },
    laser: { shot: 'laser', damage: 12, rate: 8, auto: true, color: '#ff3355' }
  };
  K5.WTYPES = WTYPES;
  function weaponModel(type, color) {
    const THREE = T(), g = new THREE.Group(); const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.3 });
    const box = (w, h, d, c, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(x, y, z); g.add(b); return b; };
    const cyl = (r, h, c, x, y, z, rx) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m(c)); b.position.set(x, y, z); if (rx) b.rotation.x = rx; g.add(b); return b; };
    switch (type) {
      case 'sword': box(0.08, 0.9, 0.03, color, 0, 0.55, 0); box(0.3, 0.05, 0.08, '#c9a227', 0, 0.1, 0); cyl(0.035, 0.22, '#5a3a22', 0, -0.03, 0); break;
      case 'hammer': cyl(0.04, 0.9, '#6b4a2b', 0, 0.3, 0); box(0.4, 0.22, 0.22, color, 0, 0.75, 0); break;
      case 'bow': { const t = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 6, 16, Math.PI), m(color)); t.rotation.z = Math.PI / 2; g.add(t); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.9, 4), m('#eeeeee')); g.add(s); break; }
      case 'staff': case 'wand': cyl(0.03, type === 'wand' ? 0.45 : 1.3, '#6b4a2b', 0, type === 'wand' ? 0.15 : 0.4, 0); { const s = new THREE.Mesh(new THREE.SphereGeometry(type === 'wand' ? 0.06 : 0.12, 12, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3 })); s.position.y = type === 'wand' ? 0.4 : 1.08; g.add(s); } break;
      default: box(0.12, 0.16, type === 'shotgun' || type === 'launcher' ? 0.8 : 0.5, color, 0, 0.1, -0.15); box(0.08, 0.18, 0.1, '#333', 0, -0.05, 0.05); cyl(type === 'launcher' ? 0.09 : 0.035, 0.3, '#222', 0, 0.12, -0.6, Math.PI / 2);
    }
    g.traverse(n => { if (n.isMesh) n.castShadow = true; });
    return g;
  }
  K5.weaponModel = weaponModel;
  K.def('CustomWeapon', {
    label: 'Custom weapon', cat: 'Combat', icon: 'sparkle', color: '#ff4f5a',
    desc: 'A weapon made with Tools › Weapon maker. Put it on the player: click (or RT) to attack, Q / Z or 1-9 to switch weapons.',
    defaults: { name: 'Sword', weapon: 'sword', damage: 30, rate: 2.5, range: 2.4, shot: '', count: 1, spread: 0, speed: 0, ammo: 0, reload: 1.2, auto: false, knock: 6, color: '#d9dde6', show: true, sound: '' },
    fields: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'weapon', label: 'Type', type: 'select', options: () => Object.keys(WTYPES).map(k => [k, k[0].toUpperCase() + k.slice(1)]) },
      { k: 'damage', label: 'Damage', type: 'number' }, { k: 'rate', label: 'Attacks per second', type: 'number' }, { k: 'range', label: 'Melee reach', type: 'number' },
      { k: 'shot', label: 'Projectile (empty = type default)', type: 'select', options: () => [['', '(default)']].concat(Object.keys(SHOTS).map(k => [k, k])) },
      { k: 'count', label: 'Projectiles per shot', type: 'number' }, { k: 'spread', label: 'Spread (degrees)', type: 'number' }, { k: 'speed', label: 'Projectile speed (0 = normal)', type: 'number' },
      { k: 'ammo', label: 'Ammo (0 = unlimited)', type: 'number' }, { k: 'auto', label: 'Hold to keep firing', type: 'bool' }, { k: 'knock', label: 'Knockback', type: 'number' }, { k: 'color', label: 'Color', type: 'color' }],
    init(rt, o, c, st) {
      const W = Object.assign({}, WTYPES[c.weapon] || WTYPES.sword); st.W = W; st.cool = 0; st.mag = +c.ammo || 0; st.charge = 0; st.swing = 0;
      const s = k5(rt); s.weapons = s.weapons || []; s.weapons.push({ o, c, st }); if (s.weaponIdx === undefined) s.weaponIdx = 0;
      if (c.show !== false && o.isPlayer) { st.model = weaponModel(c.weapon, c.color || W.color); st.model.visible = false; rt.scene.add(st.model); }
    },
    update(rt, o, c, st, dt) {
      const s = k5(rt); const mine = s.weapons[s.weaponIdx] && s.weapons[s.weaponIdx].st === st; st.cool -= dt;
      if (st.model) { st.model.visible = mine && !rt.ended && !(s.mode && s.mode.type !== 'noclip'); if (st.model.visible) placeModel(rt, o, c, st, dt); }
      if (!mine || !o.isPlayer || rt.ended || (rt.inputBlocked && rt.inputBlocked()) || (s.mode && s.mode.type !== 'noclip')) return;
      const inp = K5.input(rt), W = st.W;
      const want = (c.auto || W.auto) ? inp.down('attack') : inp.pressed('attack');
      if (W.charge) { if (inp.down('attack')) st.charge = Math.min(1, st.charge + dt * 1.2); if (inp.released('attack') && st.cool <= 0) { attack(rt, o, c, st, 0.4 + st.charge * 0.8); st.charge = 0; } return; }
      if (want && st.cool <= 0) attack(rt, o, c, st, 1);
    },
    dispose(rt, o, c, st) { if (st.model && st.model.parent) st.model.parent.remove(st.model); }
  });
  function placeModel(rt, o, c, st, dt) {
    const THREE = T(), m = st.model, view = o.ctrl ? o.ctrl.view : 'third';
    st.swing = Math.max(0, st.swing - dt * 5); const sw = Math.sin(st.swing * Math.PI) * 1.8;
    if (view === 'first') { const cam = rt.camera; m.position.copy(cam.position).add(new THREE.Vector3(0.32, -0.3, -0.55).applyQuaternion(cam.quaternion)); m.quaternion.copy(cam.quaternion); m.rotateX(-0.35 - sw); m.rotateY(-0.15); }
    else { const p = rt.posOf(o), y = o.node.rotation.y; const side = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y)), fw = new THREE.Vector3(Math.sin(y), 0, Math.cos(y));
      m.position.set(p.x, p.y - 0.1, p.z).addScaledVector(side, -0.45).addScaledVector(fw, 0.25); m.rotation.set(0, y, 0); m.rotateX(st.W.melee ? 0.4 + sw : -Math.PI / 2 + 0.1); }
  }
  function attack(rt, o, c, st, power) {
    const W = st.W; const rate = +c.rate || W.rate || 2; st.cool = 1 / rate;
    if (+c.ammo > 0) { if (st.mag <= 0) { Fizz.Audio.play('click', 0.5); K5.toast(rt, '🔄 Reloading…', 1); st.cool = +c.reload || 1.2; st.mag = +c.ammo; return; } st.mag--; }
    st.swing = 1; const THREE = T(); const dir = aimOf(rt, o); const p = rt.posOf(o); const team = K5.teamOf(o) || 'player';
    if (W.melee) {
      Fizz.Audio.play(c.sound || 'whoosh', 0.5); const reach = +c.range || W.range || 2.4;
      for (const t of rt.objects) { if (t === o || t.destroyed || !t.visible || !(K.entry(t, 'Health') || K.entry(t, 'Boss'))) continue; const q = rt.posOf(t); const d = new THREE.Vector3(q.x - p.x, 0, q.z - p.z); const dist = d.length(); if (dist > reach + 0.6 || Math.abs(q.y - p.y) > 2.2) continue; d.normalize(); if (d.dot(new THREE.Vector3(dir.x, 0, dir.z).normalize()) < 0.35 && dist > 0.9) continue;
        if (K5.hurt(rt, t, (+c.damage || W.damage) * power, team, { knock: { x: d.x * (+c.knock || W.knock || 5), y: 2, z: d.z * (+c.knock || W.knock || 5) }, color: '#ffffff' })) { rt.burst(q, 'sparks'); Fizz.Audio.play('hit', 0.6); } }
      return;
    }
    const kind = c.shot || W.shot || 'ball';
    const from = new THREE.Vector3(p.x, p.y + 0.35, p.z);
    if (o.ctrl && o.ctrl.view === 'first') from.copy(rt.camera.position).add(new THREE.Vector3(0, -0.15, 0));
    K5.volley(rt, o, from, dir, { kind, damage: (+c.damage || W.damage) * power, speed: (+c.speed || SHOTS[kind].speed || 20) * (W.charge ? power : 1), count: +c.count > 1 ? +c.count : W.count || 1, spread: +c.spread || W.spread || 0 });
    if (rt.input) rt.input.rumble(0.25, 0.06);
  }
  K.hook('post', rt => {
    const s = rt.k5; if (!s || !s.weapons || s.weapons.length < 2 || !rt.input) return;
    let i = s.weaponIdx; if (rt.input.pressed('next')) i++; if (rt.input.pressed('prev')) i--;
    for (let n = 1; n <= 9; n++) if (rt.pressedNow.has(String(n)) && n <= s.weapons.length) i = n - 1;
    i = (i + s.weapons.length) % s.weapons.length; if (i !== s.weaponIdx) { s.weaponIdx = i; K5.toast(rt, '🗡 ' + (s.weapons[i].c.name || s.weapons[i].c.weapon), 1.2); }
  });

  /* =====================================================================
   * BOSSES (made with the Boss maker)
   * ===================================================================== */
  const ATTACKS = {
    charge: 'Charges at you', slam: 'Jumps and slams the ground (jump to dodge the shockwave)', shoot: 'Fires at you', spray: 'Fires in a circle',
    rain: 'Rains projectiles around you', summon: 'Calls in helpers', laser: 'Sweeping laser', teleport: 'Teleports next to you'
  };
  K5.ATTACKS = ATTACKS;
  K.def('Boss', {
    label: 'Boss', cat: 'Combat', icon: 'warn', color: '#ff2d55',
    desc: 'A boss fight: a big health bar, phases that get harder, warning flashes before attacks. Made with Tools › Boss maker.',
    defaults: { title: 'The Boss', health: 500, speed: 3, touchDamage: 15, shot: 'fireball', minion: '', range: 30, winOnDefeat: true, music: '',
      phases: [{ at: 100, attacks: ['charge', 'shoot'], rest: 2.2, message: '' }, { at: 60, attacks: ['charge', 'spray', 'slam'], rest: 1.6, message: 'It\'s getting angry!' }, { at: 25, attacks: ['spray', 'rain', 'slam', 'charge'], rest: 1, message: 'Final phase!' }] },
    fields: [{ k: 'title', label: 'Name on the health bar', type: 'text' }, { k: 'health', label: 'Health', type: 'number' }, { k: 'speed', label: 'Walk speed', type: 'number' }, { k: 'touchDamage', label: 'Touch damage', type: 'number' },
      { k: 'shot', label: 'Projectile', type: 'select', options: () => Object.keys(SHOTS).map(k => [k, k]) }, { k: 'minion', label: 'Helper to summon (object name)', type: 'object' }, { k: 'range', label: 'Wakes up within', type: 'number' }, { k: 'winOnDefeat', label: 'Win when it\'s defeated', type: 'bool' }],
    init(rt, o, c, st) {
      st.max = +c.health || 500; const he = K.entry(o, 'Health'); if (he) { he.c.max = st.max; he.st.hp = st.max; he.c.onDeath = 'nothing'; } else st.hp = st.max;
      st.phase = 0; st.t = 1.5; st.state = 'sleep'; st.mats = []; o.node.traverse(n => { if (n.isMesh && n.material && n.material.emissive) { n.material = n.material.clone(); st.mats.push(n.material); } });
    },
    update(rt, o, c, st, dt) { bossUpdate(rt, o, c, st, dt); },
    dispose(rt, o, c, st) { if (st.bar) st.bar.remove(); }
  });
  const bossHp = (o, st) => { const he = K.entry(o, 'Health'); return he ? he.st.hp : st.hp; };
  const _dmg = K.damage; K.damage = function (rt, o, amount) { const be = K.entry(o, 'Boss'); if (be && !K.entry(o, 'Health')) { if (be.st.state === 'sleep') be.st.state = 'awake'; be.st.hp = Math.max(0, be.st.hp - amount); be.st.flash = 0.12; return; } if (be) { be.st.flash = 0.12; if (be.st.state === 'sleep') be.st.state = 'awake'; } return _dmg.apply(this, arguments); };
  function bossBar(rt, c, st) {
    if (st.bar) return; css(); st.bar = el('div', 'fz5-boss'); const n = el('div', 'n', c.title || 'Boss'); const b = el('div', 'b'); st.fill = el('i'); b.appendChild(st.fill); st.bar.append(n, b); rt.kit.ui.appendChild(st.bar);
  }
  function bossUpdate(rt, o, c, st, dt) {
    const pl = rt.player; if (!pl || st.state === 'dead') return; const THREE = T(); const p = rt.posOf(o), q = rt.posOf(pl); const dist = Math.hypot(q.x - p.x, q.z - p.z);
    if (st.state === 'sleep') { if (dist < (+c.range || 30)) { st.state = 'awake'; } else return; }
    if (!st.bar) { bossBar(rt, c, st); K5.toast(rt, '⚠️ ' + (c.title || 'The boss') + ' appears!', 2.5); rt.shakeAmt = 0.35; rt.shakeDur = rt.shakeT = 0.6; Fizz.Audio.play('growl', 0.8); rt.vm && rt.vm.broadcast('boss started'); }
    const hp = bossHp(o, st), frac = hp / st.max; st.fill.style.width = (frac * 100).toFixed(1) + '%';
    if (st.flash > 0) { st.flash -= dt; for (const m of st.mats) m.emissive.set(st.flash > 0 ? '#ffffff' : (st.tint || '#000000')); }
    if (hp <= 0) { st.state = 'dead'; rt.burst(p, 'boom'); rt.burst(p, 'confetti'); Fizz.Audio.play('boom'); rt.shakeAmt = 0.5; rt.shakeDur = rt.shakeT = 0.8; K5.toast(rt, '🏆 ' + (c.title || 'The boss') + ' defeated!', 3); st.bar.remove(); rt.vm && rt.vm.broadcast('boss defeated'); setTimeout(() => { if (!o.destroyed) rt.destroyObj(o); if (c.winOnDefeat !== false && !rt.ended) rt.endGame(true, (c.title || 'The boss') + ' is defeated!'); }, 1200); return; }
    const phases = (c.phases && c.phases.length ? c.phases : [{ at: 100, attacks: ['charge'], rest: 2 }]).slice().sort((a, b) => b.at - a.at);
    let ph = 0; for (let i = 0; i < phases.length; i++) if (frac * 100 <= +phases[i].at) ph = i;
    if (ph !== st.phase) { st.phase = ph; const P = phases[ph]; st.tint = ['#000000', '#331100', '#550000', '#330033'][Math.min(3, ph)]; for (const m of st.mats) m.emissive.set(st.tint); if (P.message) K5.toast(rt, '😡 ' + P.message, 2.2); rt.shakeAmt = 0.4; rt.shakeDur = rt.shakeT = 0.5; Fizz.Audio.play('growl', 0.9); rt.vm && rt.vm.broadcast('boss phase ' + (ph + 1)); st.t = 1; st.act = null; }
    const P = phases[st.phase]; const spd = (+c.speed || 3) * (1 + st.phase * 0.25);
    // touching hurts
    st.touchCool = (st.touchCool || 0) - dt; if (dist < 1.6 + sizeOfObj(o) / 2 && Math.abs(q.y - p.y) < 2.5 && st.touchCool <= 0) { st.touchCool = 0.8; K5.hurt(rt, pl, +c.touchDamage || 15, o, { knock: { x: (q.x - p.x) / (dist || 1) * 8, y: 4, z: (q.z - p.z) / (dist || 1) * 8 } }); }
    if (st.act) { st.act.t -= dt; st.act.run(dt); if (st.act.t <= 0) { st.act = null; st.t = +P.rest || 2; } return; }
    // walk toward the player between attacks
    K.moveAgent(rt, o, st, pl, spd, { stopAt: 2.5 });
    st.t -= dt; if (st.t > 0) return;
    const list = (P.attacks && P.attacks.length ? P.attacks : ['charge']); const pick = list[Math.floor(Math.random() * list.length)];
    startAttack(rt, o, c, st, pick);
  }
  function sizeOfObj(o) { const THREE = T(); const b = new THREE.Box3().setFromObject(o.node); const v = b.getSize(new THREE.Vector3()); return Math.max(v.x, v.z); }
  function warn(rt, o, st, secs) { st.warnT = secs; for (const m of st.mats) m.emissive.set('#ffcc00'); const THREE = T(); const p = new THREE.Vector3(); o.node.getWorldPosition(p); rt.burst(p, 'sparks'); Fizz.Audio.play('ding', 0.5); setTimeout(() => { for (const m of st.mats) m.emissive.set(st.tint || '#000000'); }, secs * 1000); }
  function startAttack(rt, o, c, st, kind) {
    const THREE = T(); const pl = rt.player; const tel = 0.7 - Math.min(0.3, st.phase * 0.12); warn(rt, o, st, tel);
    const at = () => rt.posOf(o), tgt = () => rt.posOf(pl); const shot = c.shot || 'fireball';
    const act = { t: tel + 1, done: false, run() {} }; let tt = 0;
    const later = fn => { act.run = dt => { tt += dt; if (tt >= tel && !act.done) { act.done = true; fn(); } }; };
    switch (kind) {
      case 'charge': { let dir = null; act.t = tel + 1.2; act.run = dt => { tt += dt; if (tt < tel) return; if (!dir) { const a = at(), b = tgt(); dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize(); Fizz.Audio.play('whoosh'); } const a = at(); K.moveAgent(rt, o, st, new L.Vec(a.x + dir.x * 5, a.y, a.z + dir.z * 5), (+c.speed || 3) * 4, { stopAt: 0.1 }); }; break; }
      case 'slam': later(() => { if (o.body) o.body.velocity.y = 9; setTimeout(() => { const a = at(); rt.burst(a, 'smoke'); rt.shakeAmt = 0.5; rt.shakeDur = rt.shakeT = 0.4; Fizz.Audio.play('boom', 0.7); ring(rt, a); const b = tgt(); const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < 7 && pl.ctrl && pl.ctrl.grounded) K5.hurt(rt, pl, 20 + st.phase * 5, o, { knock: { x: (b.x - a.x) / (d || 1) * 7, y: 6, z: (b.z - a.z) / (d || 1) * 7 } }); }, 650); }); act.t = tel + 1.3; break;
      case 'shoot': later(() => { const a = at(), b = tgt(); K5.volley(rt, o, new THREE.Vector3(a.x, a.y + 0.8, a.z), new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), { kind: shot, count: 3 + st.phase, spread: 25 }); }); break;
      case 'spray': later(() => { const a = at(); const n = 10 + st.phase * 4; for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2; K5.fire(rt, new THREE.Vector3(a.x + Math.sin(ang), a.y + 0.6, a.z + Math.cos(ang)), new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)), { kind: shot, owner: o, sound: i ? false : undefined }); } }); break;
      case 'rain': later(() => { const b = tgt(); for (let i = 0; i < 8 + st.phase * 3; i++) setTimeout(() => { if (rt.ended) return; const x = b.x + (Math.random() - 0.5) * 10, z = b.z + (Math.random() - 0.5) * 10; K5.fire(rt, new THREE.Vector3(x, b.y + 14, z), new THREE.Vector3(0, -1, 0), { kind: shot === 'laser' ? 'rock' : shot, owner: o, speed: 14, sound: false }); }, i * 140); }); act.t = tel + 1.6; break;
      case 'summon': later(() => { const src = c.minion ? rt.findByName(c.minion) : null; if (!src) { K5.toast(rt, 'The boss has no helper set (Boss › Helper to summon)'); return; } const a = at(); for (let i = 0; i < 2 + st.phase; i++) { const ang = Math.random() * Math.PI * 2; try { rt.spawn(src.name, new L.Vec(a.x + Math.sin(ang) * 3, a.y + 1, a.z + Math.cos(ang) * 3)); } catch (e) { /* */ } } rt.burst(a, 'magic'); }); break;
      case 'laser': { act.t = tel + 2; let ang = null; act.run = dt => { tt += dt; if (tt < tel) return; const a = at(), b = tgt(); if (ang === null) ang = Math.atan2(b.x - a.x, b.z - a.z) - 0.9; ang += dt * 0.9; st.lz = (st.lz || 0) - dt; if (st.lz <= 0) { st.lz = 0.08; K5.fire(rt, new THREE.Vector3(a.x, a.y + 0.6, a.z), new THREE.Vector3(Math.sin(ang), -0.04, Math.cos(ang)), { kind: 'laser', owner: o, damage: 6, range: 25, sound: false }); } }; break; }
      case 'teleport': later(() => { const b = tgt(); const ang = Math.random() * Math.PI * 2; rt.burst(at(), 'magic'); rt.setWorldPos(o, new L.Vec(b.x + Math.sin(ang) * 4, b.y + 0.5, b.z + Math.cos(ang) * 4)); rt.burst(rt.posOf(o), 'magic'); Fizz.Audio.play('magic', 0.6); }); break;
    }
    st.act = act;
  }
  function ring(rt, at) {
    const THREE = T(); const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.9, 40), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.8, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(at.x, at.y - 0.9, at.z); rt.scene.add(m);
    let t = 0; const tick = () => { t += 0.016; m.scale.setScalar(1 + t * 14); m.material.opacity = 0.8 * (1 - t / 0.5); if (t < 0.5 && m.parent) requestAnimationFrame(tick); else { rt.scene.remove(m); m.geometry.dispose(); } }; tick();
  }

  /* =====================================================================
   * EMOTES (press B, or Y on a controller)
   * ===================================================================== */
  const EMOTES = [['👋', 'Wave', 'wave'], ['💃', 'Dance', 'dance'], ['🕺', 'Disco', 'disco'], ['🎉', 'Cheer', 'celebrate'], ['👏', 'Clap', 'clap'], ['👉', 'Point', 'point'], ['😂', 'Laugh', 'talk'], ['😱', 'Scared', 'scared'], ['🪑', 'Sit', 'sit'], ['😴', 'Sleep', 'sleep'], ['🌀', 'Spin', 'spin'], ['🐸', 'Hop', 'hop']];
  K5.EMOTES = EMOTES;
  function lookTarget(rt) { const s = k5(rt); return s.costume && !s.costume.o.destroyed ? s.costume.o : rt.player; }
  K5.emote = function (rt, which) {
    const s = k5(rt), pl = rt.player; if (!pl) return;
    const e = EMOTES.find(x => x[1].toLowerCase() === String(which).toLowerCase() || x[2] === which || x[0] === which) || EMOTES[0];
    const who = lookTarget(rt); try { K.setAnim(rt, who, e[2]); } catch (er) { /* no rig */ }
    s.emoting = { t: 3.2, anim: e[2], at: rt.posOf(pl) };
    const b = el('div', 'fz5-emo', e[0]); rt.kit.ui.appendChild(b); s.emoBubble = b; setTimeout(() => b.remove(), 3000);
    rt.vm && rt.vm.broadcast('emote ' + e[1].toLowerCase());
  };
  K.hook('post', (rt, dt) => {
    const s = rt.k5; if (!s) return; const pl = rt.player;
    if (s.emoting) { s.emoting.t -= dt; const p = pl && rt.posOf(pl); const moved = p && Math.hypot(p.x - s.emoting.at.x, p.z - s.emoting.at.z) > 0.3;
      if (s.emoBubble && p) { const THREE = T(); const v = new THREE.Vector3(p.x, p.y + 1.6, p.z).project(rt.camera); s.emoBubble.style.left = ((v.x + 1) / 2 * 100) + '%'; s.emoBubble.style.top = ((1 - v.y) / 2 * 100) + '%'; }
      if (s.emoting.t <= 0 || moved) { s.emoting = null; try { K.setAnim(rt, lookTarget(rt), 'idle'); } catch (e) { /* */ } if (s.emoBubble) s.emoBubble.remove(); } }
    if (!rt.input || !pl || rt.ended || rt.inputBlocked && rt.inputBlocked()) return;
    if (rt.input.pressed('emote') && ((rt.project.game || {}).emotes !== false)) K5.emoteWheel(rt);
  });
  K5.emoteWheel = function (rt) {
    css(); const ov = el('div', 'fz5-wheel'); const ring = el('div', 'r');
    EMOTES.forEach((e, i) => { const a = i / EMOTES.length * Math.PI * 2 - Math.PI / 2; const b = el('button', '', e[0]); b.title = e[1]; b.style.left = (50 + Math.cos(a) * 38) + '%'; b.style.top = (50 + Math.sin(a) * 38) + '%'; b.addEventListener('click', ev => { ev.stopPropagation(); close(); K5.emote(rt, e[1]); }); ring.appendChild(b); });
    ring.appendChild(el('div', 'c', 'Emotes'));
    ov.appendChild(ring); const m = K.openModal ? null : null; void m;
    const close = () => { ov.remove(); rt.kit.modal = Math.max(0, rt.kit.modal - 1); rt.kit.modals = rt.kit.modals.filter(x => x !== entry); };
    const entry = { el: ov, close, onKey: k => { const n = parseInt(k, 10); if (n >= 1 && n <= 9 && EMOTES[n - 1]) { close(); K5.emote(rt, EMOTES[n - 1][1]); return true; } if (k === 'b' || k === 'escape') { close(); return true; } return false; } };
    ov.addEventListener('click', close); rt.kit.ui.appendChild(ov); rt.kit.modal++; rt.kit.modals.push(entry);
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* */ }
  };

  /* =====================================================================
   * CHARACTER CUSTOMIZER for players
   * ===================================================================== */
  K.def('PlayerLook', {
    label: 'Character customizer', cat: 'Characters', icon: 'player', color: '#ff8fc7',
    desc: 'Put it on the player: players pick their own look (hair, clothes, colors…) before playing. Saved for next time.',
    defaults: { ask: 'first', choices: 'style,skin,hair,hairColor,hat,top,topColor,eyes', title: 'Make your character', base: '' },
    fields: [{ k: 'ask', label: 'Ask', type: 'select', options: () => [['first', 'The first time only'], ['always', 'Every time'], ['never', 'Only from the pause menu']] }, { k: 'choices', label: 'What players can change', type: 'text' }, { k: 'title', label: 'Title', type: 'text' }],
    init(rt, o, c, st) {
      const saved = loadLook(rt); if (saved) wear(rt, saved);
      if (c.ask === 'always' || (c.ask !== 'never' && !saved)) setTimeout(() => { if (!rt.ended && !rt.disposed) K5.customize(rt); }, 300);
    }
  });
  const lookKey = rt => 'fizz:look:' + ((rt.project.publish && rt.project.publish.id) || rt.project.id || rt.project.name || 'game');
  function loadLook(rt) { try { const v = localStorage.getItem(lookKey(rt)); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function wear(rt, params) {
    const s = k5(rt), pl = rt.player; if (!pl || !Fizz.Maker) return;
    if (s.costume) { if (!s.costume.o.destroyed) rt.destroyObj(s.costume.o); for (const n of s.costume.hidden) n.visible = true; s.costume = null; }
    const list = Fizz.Maker.objects(Fizz.Maker.normalize(params), { name: 'My Look', tag: 'Costume' }); const made = rt.instantiate(list, rt.posOf(pl), false);
    for (const x of made || []) if (x.body && x.bodyInWorld !== false) { try { rt.world.removeBody(x.body); } catch (e) { /* */ } x.bodyInWorld = false; }
    const hidden = []; pl.node.traverse(n => { if (n.isMesh && n.visible) { n.visible = false; hidden.push(n); } });
    s.costume = { o: made[0], hidden, anim: '' };
  }
  K.hook('post', rt => {
    const s = rt.k5; if (!s || !s.costume || !rt.player) return; const C = s.costume, pl = rt.player; if (C.o.destroyed) return;
    const p = rt.posOf(pl), h = pl.ctrl ? pl.ctrl.height / 2 : 1; C.o.node.position.set(p.x, p.y - h, p.z); C.o.node.rotation.set(0, pl.node.rotation.y, 0, 'YXZ');
    C.o.node.visible = !(pl.ctrl && pl.ctrl.view === 'first');
    if (s.emoting) return; const c = pl.ctrl; const want = !c ? 'idle' : !c.grounded ? 'jump' : c.idle ? 'idle' : rt.keys.has('shift') ? 'run' : 'walk';
    if (C.anim !== want) { C.anim = want; try { K.setAnim(rt, C.o, want); } catch (e) { /* */ } }
  });
  K5.customize = function (rt) {
    if (!Fizz.Maker || !rt.player) return; css();
    const ent = (rt.kit.entries || []).find(e => e.c.type === 'PlayerLook'); const c = ent ? ent.c : { choices: 'style,skin,hair,hairColor,hat,top,topColor,eyes', title: 'Make your character' };
    const MK = Fizz.Maker; let p = MK.normalize(loadLook(rt) || {});
    const allow = String(c.choices || '').split(',').map(x => x.trim()).filter(Boolean);
    const ov = el('div', 'fz5-look'); const card = el('div', 'card'); const cv = document.createElement('canvas'); cv.width = cv.height = 220; const list = el('div', 'list');
    const draw = () => { try { MK.draw(cv, p, { bg: 'transparent' }); } catch (e) { /* */ } };
    for (const k of allow) {
      const o = MK.options.find(x => x.k === k); if (!o) continue; const vals = o.values || o.opts || o.list || []; if (!vals.length) continue;
      const row = el('div', 'row'); const lab = el('span', 'l', o.label); const val = el('span', 'v'); const prev = el('button', '', '◀'), next = el('button', '', '▶');
      const set = d => { const i = vals.indexOf(p[k]); p[k] = vals[(i + d + vals.length) % vals.length]; paint(); draw(); };
      const paint = () => { if (o.type === 'color') { val.textContent = ''; val.style.background = p[k]; val.className = 'v sw'; } else val.textContent = String(p[k]); };
      prev.addEventListener('click', () => set(-1)); next.addEventListener('click', () => set(1)); paint();
      row.append(lab, prev, val, next); list.appendChild(row);
    }
    const rnd = el('button', 'alt', '🎲 Random'); rnd.addEventListener('click', () => { p = MK.normalize(Object.assign({}, MK.random(Math.floor(Math.random() * 1e9)), { species: p.species })); close(); K5.customize(rt); saveTmp(); });
    const saveTmp = () => { try { localStorage.setItem(lookKey(rt), JSON.stringify(p)); } catch (e) { /* */ } };
    const done = el('button', 'go', '✔ Play'); done.addEventListener('click', () => { saveTmp(); wear(rt, p); close(); });
    card.append(el('h2', '', c.title || 'Make your character'), cv, list, mk('div', 'btns', rnd, done)); ov.appendChild(card);
    const close = () => { ov.remove(); rt.kit.modal = Math.max(0, rt.kit.modal - 1); rt.kit.modals = rt.kit.modals.filter(x => x !== entry); };
    const entry = { el: ov, close, onKey: k => k !== 'escape' };
    rt.kit.ui.appendChild(ov); rt.kit.modal++; rt.kit.modals.push(entry); draw();
  };

  /* =====================================================================
   * TRAILS
   * ===================================================================== */
  K5.trailFor = function (rt, target, opts) {
    const s = k5(rt); s.trails = s.trails || []; const THREE = T(); opts = opts || {};
    const N = Math.max(6, Math.min(80, Math.round((opts.life || 0.4) * 60)));
    const pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 4); const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: opts.glow === false ? THREE.NormalBlending : THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; rt.scene.add(mesh);
    const tr = { target, mesh, pts: [], N, life: opts.life || 0.4, width: opts.width || 0.3, color: new THREE.Color(opts.color || '#ffffff'), color2: new THREE.Color(opts.endColor || opts.color || '#ffffff'), minSpeed: opts.minSpeed || 0 };
    s.trails.push(tr); return tr;
  };
  K.hook('post', (rt, dt) => {
    const s = rt.k5; if (!s || !s.trails || !s.trails.length) return; const THREE = T(); const cam = rt.camera.position; const now = rt.time;
    for (const tr of s.trails) {
      const gone = !tr.target.parent || (tr.target.userData && tr.target.userData.fzDead);
      if (!gone) { const p = new THREE.Vector3(); tr.target.getWorldPosition(p); const last = tr.pts[0]; if (!last || last.p.distanceToSquared(p) > 0.0004) tr.pts.unshift({ p, t: now }); }
      while (tr.pts.length && (now - tr.pts[tr.pts.length - 1].t > tr.life || tr.pts.length > tr.N)) tr.pts.pop();
      if (gone && !tr.pts.length) { tr.dead = true; continue; }
      const P = tr.mesh.geometry.attributes.position, C = tr.mesh.geometry.attributes.color; const n = tr.pts.length;
      for (let i = 0; i < tr.N; i++) {
        const a = tr.pts[Math.min(i, n - 1)]; if (!a) { P.setXYZ(i * 2, 0, -9999, 0); P.setXYZ(i * 2 + 1, 0, -9999, 0); continue; }
        const b = tr.pts[Math.min(i + 1, n - 1)] || a; const dir = a.p.clone().sub(b.p); if (dir.lengthSq() < 1e-8) dir.set(1, 0, 0);
        const side = dir.clone().cross(cam.clone().sub(a.p)).normalize(); const k = 1 - Math.min(1, (now - a.t) / tr.life); const w = tr.width * k * 0.5;
        P.setXYZ(i * 2, a.p.x + side.x * w, a.p.y + side.y * w, a.p.z + side.z * w); P.setXYZ(i * 2 + 1, a.p.x - side.x * w, a.p.y - side.y * w, a.p.z - side.z * w);
        const cc = tr.color.clone().lerp(tr.color2, 1 - k); for (const j of [i * 2, i * 2 + 1]) C.setXYZW(j, cc.r, cc.g, cc.b, k * 0.9);
      }
      P.needsUpdate = true; C.needsUpdate = true;
    }
    for (const tr of s.trails) if (tr.dead) { rt.scene.remove(tr.mesh); tr.mesh.geometry.dispose(); tr.mesh.material.dispose(); }
    s.trails = s.trails.filter(t => !t.dead);
  });
  K.def('Trail', {
    label: 'Trail', cat: 'Effects', icon: 'sparkle', color: '#5cc8ff',
    desc: 'A glowing streak behind it when it moves: swords, cars, fast players, comets.',
    defaults: { color: '#5cc8ff', endColor: '#ffffff', width: 0.4, length: 0.4, glow: true },
    fields: [{ k: 'color', label: 'Color', type: 'color' }, { k: 'endColor', label: 'Fades to', type: 'color' }, { k: 'width', label: 'Width', type: 'number' }, { k: 'length', label: 'Length (seconds)', type: 'number' }, { k: 'glow', label: 'Glow', type: 'bool' }],
    init(rt, o, c, st) { st.tr = K5.trailFor(rt, o.node, { color: c.color, endColor: c.endColor, width: +c.width || 0.4, life: +c.length || 0.4, glow: c.glow !== false }); },
    dispose(rt, o, c, st) { if (st.tr) st.tr.target = { parent: null }; }
  });

  /* =====================================================================
   * DAY / NIGHT
   * ===================================================================== */
  K.def('DayNight', {
    label: 'Day & night', cat: 'World', icon: 'sun', color: '#ffb347',
    desc: 'The sun moves across the sky: morning, day, sunset, night (with stars). Sends "night started" and "day started".',
    defaults: { minutes: 4, start: 8, stars: true, darkness: 0.85 },
    fields: [{ k: 'minutes', label: 'A full day lasts (minutes)', type: 'number' }, { k: 'start', label: 'Starts at (hour 0-24)', type: 'number' }, { k: 'stars', label: 'Stars at night', type: 'bool' }, { k: 'darkness', label: 'How dark nights get (0-1)', type: 'number' }],
    init(rt, o, c, st) {
      const THREE = T(); st.hour = clamp(+c.start || 8, 0, 24); st.sun = null; st.lights = [];
      rt.scene.traverse(n => { if (n.isDirectionalLight && !st.sun) st.sun = n; if (n.isHemisphereLight || n.isAmbientLight) st.lights.push([n, n.intensity]); });
      if (st.sun) st.sunI = st.sun.intensity;
      st.skyMats = []; if (rt.sky) rt.sky.traverse(n => { if (n.material && n.material.uniforms) st.skyMats.push(n.material); });
      st.base = st.skyMats.map(m => Object.fromEntries(Object.entries(m.uniforms).filter(([, u]) => u.value && u.value.isColor).map(([k, u]) => [k, u.value.clone()])));
      if (c.stars !== false) { const g = new THREE.BufferGeometry(); const n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95); a[i * 3] = Math.sin(ph) * Math.cos(th) * 400; a[i * 3 + 1] = Math.cos(ph) * 400; a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 400; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); st.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); st.stars.frustumCulled = false; rt.scene.add(st.stars); }
      st.night = null; rt.k5d = st;
    },
    update(rt, o, c, st, dt) {
      const THREE = T(); st.hour = (st.hour + dt * 24 / (Math.max(0.2, +c.minutes || 4) * 60)) % 24;
      const ang = (st.hour - 6) / 24 * Math.PI * 2; const sunH = Math.sin(ang); const day = clamp(sunH * 3 + 0.35, 0, 1); const dark = clamp(+c.darkness || 0.85, 0, 1);
      if (st.sun) { const r = 60; st.sun.position.set(Math.cos(ang) * r, Math.max(4, sunH * r), 20); if (st.sun.target) { st.sun.target.position.set(0, 0, 0); st.sun.target.updateMatrixWorld(); } st.sun.intensity = st.sunI * (0.05 + 0.95 * day); const warm = clamp(1 - Math.abs(sunH) * 3, 0, 1); st.sun.color.setRGB(1, 1 - warm * 0.35, 1 - warm * 0.6); }
      for (const [l, i0] of st.lights) l.intensity = i0 * (1 - dark + dark * (0.25 + 0.75 * day));
      const night = new THREE.Color('#0b1230'), dusk = new THREE.Color('#ff8a5c');
      st.skyMats.forEach((m, i) => { for (const [k, base] of Object.entries(st.base[i])) { const col = base.clone(); const warm = clamp(1 - Math.abs(sunH) * 3, 0, 1) * 0.55; col.lerp(dusk, warm * (k.toLowerCase().includes('hor') ? 1 : 0.4)); col.lerp(night, (1 - day) * dark); m.uniforms[k].value.copy(col); } });
      if (rt.scene.fog) { if (!st.fog0) st.fog0 = rt.scene.fog.color.clone(); rt.scene.fog.color.copy(st.fog0).lerp(night, (1 - day) * dark); }
      if (st.stars) { st.stars.position.copy(rt.camera.position); st.stars.material.opacity = clamp((0.6 - day) * 2, 0, 1); }
      const isNight = day < 0.3; if (isNight !== st.night) { const first = st.night === null; st.night = isNight; if (!first) rt.vm && rt.vm.broadcast(isNight ? 'night started' : 'day started'); }
    },
    dispose(rt, o, c, st) { if (st.stars) rt.scene.remove(st.stars); }
  });

  /* =====================================================================
   * MINIMAP (M opens the big map)
   * ===================================================================== */
  K.def('Minimap', {
    label: 'Minimap', cat: 'UI', icon: 'globe', color: '#7ed957',
    desc: 'A map in the corner with you, enemies, items and goals. Press M (or Back) for the big map.',
    defaults: { corner: 'bottom-right', size: 170, zoom: 1, round: true, rotate: true, enemies: true, items: true, goals: true },
    fields: [{ k: 'corner', label: 'Corner', type: 'select', options: () => [['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['top-left', 'Top left'], ['top-right', 'Top right']] }, { k: 'size', label: 'Size', type: 'number' }, { k: 'zoom', label: 'Zoom', type: 'number' },
      { k: 'round', label: 'Round', type: 'bool' }, { k: 'rotate', label: 'Turns with the camera', type: 'bool' }, { k: 'enemies', label: 'Show enemies', type: 'bool' }, { k: 'items', label: 'Show items', type: 'bool' }, { k: 'goals', label: 'Show goals', type: 'bool' }],
    init(rt, o, c, st) {
      css(); st.cv = document.createElement('canvas'); st.cv.className = 'fz5-map' + (c.round !== false ? ' round' : ''); const sz = clamp(+c.size || 170, 80, 400); st.cv.width = st.cv.height = sz * 2; st.cv.style.width = st.cv.style.height = sz + 'px';
      const [v, h] = String(c.corner || 'bottom-right').split('-'); st.cv.style[v] = (v === 'bottom' && rt.kit && rt.kit.touchUI ? 190 : 16) + 'px'; st.cv.style[h] = '16px'; if (v === 'top' && h === 'right') st.cv.style.top = '66px';
      rt.kit.ui.appendChild(st.cv); st.t = 0; st.big = false; st.cv.addEventListener('click', e => { e.stopPropagation(); st.big = !st.big; });
    },
    update(rt, o, c, st, dt) {
      st.t -= dt; if (rt.input && rt.input.pressed('map')) st.big = !st.big;
      st.cv.classList.toggle('big', st.big); if (st.t > 0) return; st.t = 1 / 20;
      if (!st.statics || (st.st2 = (st.st2 || 0) + 1) % 60 === 0) st.statics = mapStatics(rt);
      drawMap(rt, c, st);
    },
    dispose(rt, o, c, st) { if (st.cv) st.cv.remove(); }
  });
  function mapStatics(rt) {
    const THREE = T(), out = [], box = new THREE.Box3();
    for (const o of rt.objects) { if (o.destroyed || !o.body || o.body.mass > 0 || o.isPlayer || !o.visible || o.body.collisionResponse === false) continue; box.setFromObject(o.node); if (box.isEmpty()) continue; const s = box.getSize(new THREE.Vector3()); if (s.y < 0.25 && s.x * s.z > 400) { out.push({ x1: box.min.x, z1: box.min.z, x2: box.max.x, z2: box.max.z, floor: true }); continue; } out.push({ x1: box.min.x, z1: box.min.z, x2: box.max.x, z2: box.max.z, top: box.max.y }); }
    return out;
  }
  function drawMap(rt, c, st) {
    const cv = st.cv, g = cv.getContext('2d'), W = cv.width, pl = rt.player; if (!pl) return; const p = rt.posOf(pl);
    const scale = (st.big ? 3 : 6) * (+c.zoom || 1) * (W / 340); const yaw = c.rotate !== false && pl.ctrl && (pl.ctrl.view === 'first' || pl.ctrl.view === 'third') ? pl.ctrl.yaw : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(14,12,20,.78)'; g.fillRect(0, 0, W, W);
    g.translate(W / 2, W / 2); g.rotate(yaw); g.scale(scale, scale); g.translate(-p.x, -p.z);
    for (const s of st.statics) { g.fillStyle = s.floor ? 'rgba(120,170,110,.35)' : s.top > p.y + 1.5 ? 'rgba(230,225,240,.85)' : 'rgba(170,165,185,.6)'; g.fillRect(s.x1, s.z1, s.x2 - s.x1, s.z2 - s.z1); }
    const W5 = world5(rt); const dot = (o, col, r) => { const q = rt.posOf(o); g.fillStyle = col; g.beginPath(); g.arc(q.x, q.z, r / scale * (W / 340) * 2.4, 0, Math.PI * 2); g.fill(); };
    if (c.items !== false) for (const o of W5.items) dot(o, '#ffd166', 3.2);
    if (c.goals !== false) for (const o of W5.goals) dot(o, '#7ed957', 4.2);
    if (c.enemies !== false) for (const o of W5.enemies) dot(o, '#ff4f5a', 3.8);
    g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, W / 2); const face = pl.ctrl && (pl.ctrl.view === 'first' || pl.ctrl.view === 'third') ? 0 : -pl.node.rotation.y + Math.PI;
    g.rotate(face); g.fillStyle = '#5cc8ff'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 10); g.lineTo(0, 5); g.lineTo(-10, 10); g.closePath(); g.fill(); g.stroke();
  }
  function world5(rt) {
    const s = k5(rt); if (s.w5 && rt.time - s.w5.t < 0.5) return s.w5;
    const out = { t: rt.time, items: [], goals: [], enemies: [] };
    for (const o of rt.objects) { if (o.destroyed || !o.visible || o.isPlayer || o.isBot) continue; const ents = o.kitEntries || []; const n = (o.name || '') + ' ' + ((o.data && o.data.tag) || '');
      if (ents.some(e => e.c.type === 'Item' || e.c.type === 'Pickup')) out.items.push(o);
      else if (/\b(goal|exit|finish|flag|portal|escape|trophy)\b/i.test(n) || ents.some(e => e.c.type === 'Checkpoint')) out.goals.push(o);
      if (ents.some(e => /^(Enemy|Chaser|AIBrain|Boss|Shooter)$/.test(e.c.type)) || /\benemy\b/i.test(n) || K5.teamOf(o) === 'enemy') out.enemies.push(o); }
    return (s.w5 = out);
  }

  /* =====================================================================
   * PHOTO MODE (K)
   * ===================================================================== */
  const FILTERS = { None: '', Warm: 'sepia(.25) saturate(1.3) hue-rotate(-10deg)', Cool: 'saturate(1.1) hue-rotate(15deg) brightness(1.05)', 'Black & white': 'grayscale(1) contrast(1.15)', Vintage: 'sepia(.6) contrast(1.1) brightness(.95)', Dreamy: 'saturate(1.4) brightness(1.1) blur(.4px)', Comic: 'contrast(1.6) saturate(1.6)' };
  K5.photoMode = function (rt, on) {
    const s = k5(rt); on = on === undefined ? !s.photo : on; css();
    if (!on) { if (!s.photo) return; const P = s.photo; P.ui.remove(); rt.renderer.domElement.style.filter = ''; rt.paused = P.wasPaused; rt.kit.ui.classList.remove('fz5-hideui'); if (rt.overlay) rt.overlay.classList.remove('fz5-hideui'); rt.camOverride = null; s.photo = null; return; }
    if (s.photo || !rt.camera) return;
    const cam = rt.camera, THREE = T(); const P = { wasPaused: rt.paused, pos: cam.position.clone(), yaw: 0, pitch: 0, filter: 'None' };
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); P.yaw = e.y; P.pitch = e.x;
    rt.paused = true; if (rt.overlay) rt.overlay.classList.add('fz5-hideui');
    const ui = el('div', 'fz5-photo'); const bar = el('div', 'bar');
    const fsel = document.createElement('select'); for (const k of Object.keys(FILTERS)) { const op = document.createElement('option'); op.textContent = k; fsel.appendChild(op); } fsel.addEventListener('change', () => { P.filter = fsel.value; rt.renderer.domElement.style.filter = FILTERS[P.filter]; });
    const snap = el('button', 'go', '📸 Take photo'); snap.addEventListener('click', ev => { ev.stopPropagation(); K5.takePhoto(rt, P.filter); });
    const exit = el('button', '', '✕ Exit'); exit.addEventListener('click', ev => { ev.stopPropagation(); K5.photoMode(rt, false); });
    bar.append(el('span', 'h', '📷 Photo mode'), fsel, snap, exit); ui.append(bar, el('div', 'tip', 'Drag to look · WASD to move · Q/E down/up · scroll to zoom'));
    (rt.container || document.body).appendChild(ui); P.ui = ui; s.photo = P;
    let drag = null; ui.addEventListener('pointerdown', ev => { if (ev.target.closest && ev.target.closest('.bar')) return; drag = { x: ev.clientX, y: ev.clientY }; });
    window.addEventListener('pointermove', ev => { if (!drag || !s.photo) return; P.yaw -= (ev.clientX - drag.x) * 0.005; P.pitch = clamp(P.pitch - (ev.clientY - drag.y) * 0.005, -1.5, 1.5); drag = { x: ev.clientX, y: ev.clientY }; });
    window.addEventListener('pointerup', () => { drag = null; });
    ui.addEventListener('wheel', ev => { cam.fov = clamp(cam.fov + Math.sign(ev.deltaY) * 3, 15, 100); cam.updateProjectionMatrix(); ev.preventDefault(); }, { passive: false });
    const tick = () => { if (!s.photo) return; const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), r = new THREE.Vector3(-f.z, 0, f.x); const sp = rt.keys.has('shift') ? 0.4 : 0.12;
      if (rt.keys.has('w')) P.pos.addScaledVector(f, sp); if (rt.keys.has('s')) P.pos.addScaledVector(f, -sp); if (rt.keys.has('d')) P.pos.addScaledVector(r, sp); if (rt.keys.has('a')) P.pos.addScaledVector(r, -sp); if (rt.keys.has('e')) P.pos.y += sp; if (rt.keys.has('q')) P.pos.y -= sp;
      cam.position.copy(P.pos); cam.quaternion.setFromEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ')); requestAnimationFrame(tick); };
    rt.camOverride = true; tick();
  };
  K5.takePhoto = function (rt, filter) {
    try {
      rt.render(); const src = rt.renderer.domElement; const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.filter = FILTERS[filter] || 'none'; g.drawImage(src, 0, 0);
      const url = c.toDataURL('image/png'); const a = document.createElement('a'); a.href = url; a.download = (rt.project.name || 'fizz') .replace(/[^\w -]/g, '') + ' photo.png'; document.body.appendChild(a); a.click(); a.remove();
      K5.toast(rt, '📸 Saved!'); Fizz.Audio.play('click', 0.6);
    } catch (e) { K5.toast(rt, 'Could not save the photo'); }
  };
  K.hook('post', rt => { if (rt.input && rt.input.pressed('photo') && ((rt.project.game || {}).photoMode !== false) && !rt.kit.modal) K5.photoMode(rt, true); });
  K.hook('key', (rt, key) => { if (rt.k5 && rt.k5.photo && (key === 'k' || key === 'escape')) { K5.photoMode(rt, false); return true; } return false; });
  K.hook('dispose', rt => { if (rt.k5 && rt.k5.photo) K5.photoMode(rt, false); });

  /* =====================================================================
   * DIALOGUE PORTRAITS
   * ===================================================================== */
  K5.portrait = function (rt, o) {
    if (!o || !o.node) return null; const s = k5(rt); s.portraits = s.portraits || new Map(); if (s.portraits.has(o)) return s.portraits.get(o);
    let url = null;
    try {
      const pic = K.entry(o, 'Portrait'); if (pic && pic.c.picture) { const a = Fizz.Assets.find(pic.c.picture); if (a) url = a.data; }
      if (!url) {
        const THREE = T(), R = rt.renderer; const box = new THREE.Box3().setFromObject(o.node); if (box.isEmpty()) return null;
        const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3()); const head = new THREE.Vector3(ctr.x, box.max.y - Math.min(size.y * 0.18, 0.45), ctr.z);
        const yaw = o.node.rotation.y; const fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
        cam.position.copy(head).addScaledVector(fw, Math.max(1.2, size.y * 0.75)).add(new THREE.Vector3(0, 0.08, 0)); cam.lookAt(head);
        const tgt = new THREE.WebGLRenderTarget(192, 192); const prev = R.getRenderTarget(); const hidden = [];
        if (rt.player && rt.player !== o) rt.player.node.traverse(n => { if (n.visible) { n.visible = false; hidden.push(n); } });
        try { R.setRenderTarget(tgt); R.clear(); R.render(rt.scene, cam); const px = new Uint8Array(192 * 192 * 4); R.readRenderTargetPixels(tgt, 0, 0, 192, 192, px);
          const c = document.createElement('canvas'); c.width = c.height = 192; const id = c.getContext('2d').createImageData(192, 192); for (let y = 0; y < 192; y++) id.data.set(px.subarray((191 - y) * 768, (192 - y) * 768), y * 768); c.getContext('2d').putImageData(id, 0, 0); url = c.toDataURL(); }
        finally { R.setRenderTarget(prev); tgt.dispose(); for (const n of hidden) n.visible = true; }
      }
    } catch (e) { url = null; }
    s.portraits.set(o, url); return url;
  };
  K.onDialogueLine = function (rt, box, speaker, node) {
    if ((rt.project.game || {}).portraits === false) return; let img = box.querySelector('.fz5-por');
    const url = node && node.portrait ? ((Fizz.Assets.find(node.portrait) || {}).data || null) : K5.portrait(rt, speaker);
    if (!url) { if (img) img.remove(); box.classList.remove('fz5-hasp'); return; }
    if (!img) { img = document.createElement('img'); img.className = 'fz5-por'; box.prepend(img); } img.src = url; box.classList.add('fz5-hasp'); css();
  };
  K.def('Portrait', {
    label: 'Portrait picture', cat: 'Characters', icon: 'image', color: '#ff8fc7',
    desc: 'The face shown next to this character\'s lines in dialogues. Without it, Fizz takes a close-up of them.',
    defaults: { picture: '' }, fields: [{ k: 'picture', label: 'Picture', type: 'picture' }]
  });

  /* =====================================================================
   * ACHIEVEMENTS
   * ===================================================================== */
  K.def('Achievements', {
    label: 'Achievements', cat: 'Game', icon: 'sparkle', color: '#ffd166',
    desc: 'Pop-ups like "Found the secret room!". Each one unlocks when a message is sent (or use `achieve "Name"`). Saved on the player\'s computer.',
    defaults: { list: [{ name: 'First steps', desc: 'Start the game', icon: '👣', when: 'game started' }, { name: 'Explorer', desc: 'Find the secret', icon: '🗺', when: 'found secret' }, { name: 'Champion', desc: 'Win the game', icon: '🏆', when: 'won' }] },
    fields: [{ k: 'list', label: 'Achievements', type: 'list', item: { name: 'New achievement', desc: '', icon: '⭐', when: 'message name' }, itemFields: [{ k: 'icon', label: 'Icon', type: 'text' }, { k: 'name', label: 'Name', type: 'text' }, { k: 'desc', label: 'How to get it', type: 'text' }, { k: 'when', label: 'Unlocks on message', type: 'text' }] }],
    init(rt, o, c, st) { st.got = loadAch(rt); setTimeout(() => { if (rt.vm) rt.vm.broadcast('game started'); }, 50); }
  });
  const achKey = rt => 'fizz:ach:' + ((rt.project.publish && rt.project.publish.id) || rt.project.id || rt.project.name || 'game');
  function loadAch(rt) { try { return new Set(JSON.parse(localStorage.getItem(achKey(rt)) || '[]')); } catch (e) { return new Set(); } }
  K5.achieve = function (rt, name) {
    const ent = (rt.kit.entries || []).find(e => e.c.type === 'Achievements'); const list = ent ? ent.c.list || [] : [];
    const a = list.find(x => L.sameText(x.name, name)) || { name: String(name), icon: '⭐', desc: '' };
    const got = ent ? ent.st.got : loadAch(rt); if (got.has(a.name)) return false; got.add(a.name); if (rt.testRun) return true;
    try { localStorage.setItem(achKey(rt), JSON.stringify([...got])); } catch (e) { /* */ }
    css(); const t = el('div', 'fz5-ach'); t.append(el('div', 'i', a.icon || '🏆'), mk('div', '', el('small', '', 'Achievement unlocked!'), el('b', '', a.name), a.desc ? el('span', '', a.desc) : null)); rt.kit.ui.appendChild(t); setTimeout(() => t.remove(), 4200);
    Fizz.Audio.play('powerup', 0.6); rt.vm && rt.vm.broadcast('achievement ' + a.name); return true;
  };
  K.hook('message', (rt, msg) => { const ent = (rt.kit && rt.kit.entries || []).find(e => e.c.type === 'Achievements'); if (!ent) return; for (const a of ent.c.list || []) if (a.when && L.sameText(a.when, msg)) K5.achieve(rt, a.name); });
  K.hook('start', rt => { if (rt._k5won) return; rt._k5won = true; const orig = rt.endGame.bind(rt); rt.endGame = function (won, text) { if (won && !rt.ended) rt.vm && rt.vm.broadcast('won'); return orig(won, text); }; });
  K5.showAchievements = function (rt) {
    const ent = (rt.kit.entries || []).find(e => e.c.type === 'Achievements'); if (!ent) return; css(); const got = ent.st.got;
    const ov = el('div', 'fz5-look'); const card = el('div', 'card'); const grid = el('div', 'achs');
    for (const a of ent.c.list || []) { const it = el('div', 'a' + (got.has(a.name) ? ' got' : '')); it.append(el('div', 'i', got.has(a.name) ? (a.icon || '🏆') : '🔒'), el('b', '', a.name), el('span', '', a.desc || '')); grid.appendChild(it); }
    const ok = el('button', 'go', 'Close'); card.append(el('h2', '', `🏆 Achievements ${[...got].filter(n => (ent.c.list || []).some(a => a.name === n)).length} / ${(ent.c.list || []).length}`), grid, mk('div', 'btns', ok)); ov.appendChild(card);
    const close = () => { ov.remove(); rt.kit.modal = Math.max(0, rt.kit.modal - 1); rt.kit.modals = rt.kit.modals.filter(x => x !== entry); }; ok.addEventListener('click', close);
    const entry = { el: ov, close }; rt.kit.ui.appendChild(ov); rt.kit.modal++; rt.kit.modals.push(entry);
  };

  /* =====================================================================
   * 3D SOUND
   * ===================================================================== */
  K5.play3D = function (rt, name, at, vol, far) {
    const cam = rt.camera; if (!cam) return Fizz.Audio.play(name, vol);
    const THREE = T(); const p = new THREE.Vector3(at.x, at.y, at.z); const d = p.distanceTo(cam.position); far = far || 30;
    const v = (vol === undefined ? 1 : vol) * Math.pow(clamp(1 - d / far, 0, 1), 1.6); if (v < 0.01) return;
    const rel = p.clone().applyMatrix4(cam.matrixWorldInverse); const pan = clamp(rel.x / Math.max(1, Math.hypot(rel.x, rel.z)), -1, 1) * 0.85;
    Fizz.Audio.play(name, v, pan);
  };
  K.def('SoundSource', {
    label: 'Sound source (3D)', cat: 'Audio', icon: 'sound', color: '#5cc8ff',
    desc: 'A sound that comes from this object: louder when you are close, left or right depending on where it is. Waterfalls, radios, monsters.',
    defaults: { sound: 'growl', loop: true, every: 3, volume: 1, distance: 25, playOnStart: true },
    fields: [{ k: 'sound', label: 'Sound', type: 'sound' }, { k: 'loop', label: 'Repeat', type: 'bool' }, { k: 'every', label: 'Every (seconds)', type: 'number' }, { k: 'volume', label: 'Volume', type: 'number' }, { k: 'distance', label: 'Heard from (distance)', type: 'number' }, { k: 'playOnStart', label: 'Play at the start', type: 'bool' }],
    init(rt, o, c, st) { st.t = c.playOnStart !== false ? 0.2 : (c.loop ? +c.every || 3 : Infinity); },
    update(rt, o, c, st, dt) { st.t -= dt; if (st.t > 0) return; st.t = c.loop ? Math.max(0.3, +c.every || 3) : Infinity; K5.play3D(rt, c.sound, rt.posOf(o), +c.volume || 1, +c.distance || 25); }
  });

  /* =====================================================================
   * PERFORMANCE STATS (testing)
   * ===================================================================== */
  K5.stats = function (rt, on) {
    const s = k5(rt); on = on === undefined ? !s.stats : on; css();
    if (!on) { if (s.stats) { s.stats.el.remove(); rt.vm.update = s.stats.vmU; rt.world.step = s.stats.step; s.stats = null; } return false; }
    const S = { el: el('div', 'fz5-stats'), frames: [], vm: 0, ph: 0, vmU: rt.vm.update, step: rt.world.step, t: 0 };
    const vmU = S.vmU.bind(rt.vm), step = S.step.bind(rt.world);
    rt.vm.update = function () { const t0 = performance.now(); const r = vmU.apply(null, arguments); S.vm = S.vm * 0.9 + (performance.now() - t0) * 0.1; return r; };
    rt.world.step = function () { const t0 = performance.now(); const r = step.apply(null, arguments); S.ph = S.ph * 0.9 + (performance.now() - t0) * 0.1; return r; };
    (rt.container || document.body).appendChild(S.el); s.stats = S; return true;
  };
  K.hook('post', (rt, dt) => {
    const S = rt.k5 && rt.k5.stats; if (!S) return; S.frames.push(dt); if (S.frames.length > 60) S.frames.shift(); S.t -= dt; if (S.t > 0) return; S.t = 0.5;
    const fps = S.frames.length / S.frames.reduce((a, b) => a + b, 0); const info = rt.renderer.info.render; let worst = null, wt = 0;
    if (!S.worstT || rt.time - S.worstT > 3) { S.worstT = rt.time; for (const o of rt.objects) { let n = 0; o.node.traverse(m => { if (m.isMesh && m.geometry) n += (m.geometry.index ? m.geometry.index.count : (m.geometry.attributes.position || { count: 0 }).count) / 3; }); if (n > wt) { wt = n; worst = o; } } S.worst = worst ? `${worst.name}: ${Math.round(wt).toLocaleString()} triangles` : '-'; }
    const row = (k, v, bad) => `<div><span>${k}</span><b${bad ? ' class="bad"' : ''}>${v}</b></div>`;
    S.el.innerHTML = '<h4>📊 Performance</h4>' + row('FPS', Math.round(fps), fps < 30) + row('Frame', (1000 / fps).toFixed(1) + ' ms', fps < 30) + row('Draw calls', info.calls, info.calls > 300) + row('Triangles', Math.round(info.triangles).toLocaleString(), info.triangles > 1.5e6) + row('Objects', rt.objects.length) + row('Physics bodies', rt.world.bodies.length, rt.world.bodies.length > 600) + row('Scripts', S.vm.toFixed(2) + ' ms', S.vm > 4) + row('Physics', S.ph.toFixed(2) + ' ms', S.ph > 5) + `<div class="w">Heaviest: ${String(S.worst || '-').replace(/[<>&]/g, '')}</div>`;
  });

  /* =====================================================================
   * TESTING BUTTON (only while testing in the editor or a test tab)
   * ===================================================================== */
  K.hook('start', rt => {
    if (!(rt.opts.isEditor || window.FIZZ_DEBUG) || !rt.kit) return;
    const b = el('button', 'fz3-pbtn', '🧪'); b.title = 'Testing tools: noclip, hitboxes, performance'; b.style.right = (window.FizzStudio && !rt.opts.exported ? 154 : 154) + 'px';
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => {
      e.stopPropagation(); const old = rt.kit.ui.querySelector('.fz5-tmenu'); if (old) { old.remove(); return; } css();
      K5.modMenu(rt);
    });
    rt.kit.ui.appendChild(b);
    // F7 opens the mod menu too
    const key = e => { if (e.key === 'F7' && !rt.ended) { e.preventDefault(); K5.modMenu(rt); } };
    window.addEventListener('keydown', key); k5(rt).modKey = key;
  });
  K.hook('dispose', rt => { const s = rt.k5; if (s && s.modKey) window.removeEventListener('keydown', s.modKey); if (rt.timeScale) rt.timeScale = 1; });

  /* ---------- 🛠 MOD MENU: noclip, speed, jump height, gravity, slow-mo, god mode, freeze enemies, teleport… (testing only) */
  K5.modMenu = function (rt) {
    const old = rt.kit.ui.querySelector('.fz5-tmenu'); if (old) { old.remove(); return; } css();
    const s = k5(rt), pl = rt.player, ctrl = pl && pl.ctrl;
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* fine */ }
    const mod = s.mod || (s.mod = { speed: 1, jump: ctrl ? ctrl.jumpHeight : 1.2, grav: 1, time: 1, god: false, ghost: false, freeze: false });
    const base = s.modBase || (s.modBase = { walk: ctrl ? ctrl.walkSpeed : 4, run: ctrl ? ctrl.runSpeed : 7, jump: ctrl ? ctrl.jumpHeight : 1.2, g: rt.world ? rt.world.gravity.y : -9.8 });
    const m = el('div', 'fz5-tmenu fz5-mod'); m.appendChild(el('h4', '', '🛠 Mod Menu'));
    for (const ev of ['pointerdown', 'mousedown', 'click', 'keydown', 'wheel']) m.addEventListener(ev, e => e.stopPropagation());
    const toggle = (label, get, fn) => { const it = el('button', get() ? 'on' : '', (get() ? '✔ ' : '') + label); it.addEventListener('click', ev => { ev.stopPropagation(); fn(); it.className = get() ? 'on' : ''; it.textContent = (get() ? '✔ ' : '') + label; }); m.appendChild(it); };
    const slider = (label, min, max, step, get, set, fmt) => {
      const row = el('label', 'fz5-row'); const name = el('span', '', label); const val = el('b', '', fmt(get()));
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = get();
      inp.addEventListener('input', () => { set(+inp.value); val.textContent = fmt(+inp.value); });
      row.append(name, inp, val); m.appendChild(row);
    };
    const applySpeed = () => { if (ctrl) { ctrl.walkSpeed = base.walk * mod.speed; ctrl.runSpeed = base.run * mod.speed; } };
    toggle('👻 Noclip (fly through walls)', () => !!(s.mode && s.mode.type === 'noclip'), () => K5.noclip(rt));
    slider('🏃 Speed', 0.25, 6, 0.25, () => mod.speed, v => { mod.speed = v; applySpeed(); }, v => v + '×');
    slider('🦘 Jump height', 0, 15, 0.1, () => mod.jump, v => { mod.jump = v; if (ctrl) ctrl.jumpHeight = v; }, v => v.toFixed(1) + ' m');
    slider('🌙 Gravity', 0.1, 3, 0.1, () => mod.grav, v => { mod.grav = v; if (rt.world) rt.world.gravity.y = base.g * v; }, v => v.toFixed(1) + '×');
    slider('⏱ Game speed', 0.1, 3, 0.1, () => mod.time, v => { mod.time = v; rt.timeScale = v; }, v => v < 1 ? v.toFixed(1) + '× (slow-mo)' : v.toFixed(1) + '×');
    toggle('🛡 God mode (you can\'t lose)', () => mod.god, () => {
      mod.god = !mod.god;
      if (!s.godHooked) { s.godHooked = true; const end = rt.endGame.bind(rt); rt.endGame = function (won, text) { if (!won && s.mod && s.mod.god) { K.toast && K.toast(rt, '🛡 God mode saved you!'); return; } return end(won, text); }; }
    });
    toggle('🫥 Enemies can\'t see you', () => mod.ghost, () => { mod.ghost = !mod.ghost; rt.kit.invisible = mod.ghost; });
    toggle('🧊 Freeze enemies', () => mod.freeze, () => {
      mod.freeze = !mod.freeze;
      for (const e of rt.kit.entries) if (e.c.type === 'AIBrain' || e.c.type === 'Chaser') { e.off = mod.freeze; if (e.o.body && e.o.dynamic) e.o.body.velocity.set(0, e.o.body.velocity.y, 0); }
    });
    toggle('🎒 Collect every item', () => false, () => { for (const e of rt.kit.entries.slice()) if (e.c.type === 'Item' && !e.o.destroyed && e.spec && e.spec.interact) { try { K.doInteract(rt, e); } catch (er) { /* skip */ } } });
    // teleport to anything interesting
    const pick = document.createElement('select'); pick.className = 'fz5-tp';
    const seen = new Set(), names = [];
    for (const o of rt.objects) { if (o.destroyed || o.isPlayer || seen.has(o.name)) continue; const t = (o.kitEntries || []).map(e => e.c.type); if (o.scripts.length || t.some(x => /Item|Door|Interactable|Keypad|ItemLock|Talker|HidingSpot|Popup|Ladder/.test(x))) { seen.add(o.name); names.push(o.name); } }
    names.sort((a, b) => a.localeCompare(b));
    pick.appendChild(new Option('📍 Teleport to…', ''));
    for (const n of names.slice(0, 300)) pick.appendChild(new Option(n, n));
    pick.addEventListener('change', () => { const o = rt.findByName(pick.value); if (!o || !pl) return; const q = rt.posOf(o), f = rt.forwardOf(o); const THREE = T(); rt.setWorldPos(pl, new THREE.Vector3(q.x + f.x * 1.6, q.y + 0.6, q.z + f.z * 1.6)); if (pl.body) pl.body.velocity.set(0, 0, 0); pick.value = ''; });
    m.appendChild(pick);
    const small = (label, fn) => { const it = el('button', 'small', label); it.addEventListener('click', ev => { ev.stopPropagation(); fn(); }); m.appendChild(it); };
    small('📦 Hitboxes', () => K5.hitboxes(rt)); small('📊 Performance stats', () => K5.stats(rt)); small('📷 Photo mode', () => { m.remove(); K5.photoMode(rt, true); }); small('🚩 Back to checkpoint', () => K5.respawn(rt));
    if (K.live) small('📺 Livestream mode', () => { const cfg = K.liveSettings(); const on = !(rt.k15 && rt.k15.on); cfg.on = on; K.saveLiveSettings(cfg); K.live(rt, on); K.toast(rt, on ? '📺 You\'re "live"! (just pretend, nobody can see you)' : '📺 Stream ended'); });
    small('↺ Reset all mods', () => { mod.speed = 1; mod.jump = base.jump; mod.grav = 1; mod.time = 1; applySpeed(); if (ctrl) ctrl.jumpHeight = base.jump; if (rt.world) rt.world.gravity.y = base.g; rt.timeScale = 1; mod.god = false; mod.ghost = false; rt.kit.invisible = false; if (mod.freeze) { mod.freeze = false; for (const e of rt.kit.entries) if (e.c.type === 'AIBrain' || e.c.type === 'Chaser') e.off = false; } if (s.mode && s.mode.type === 'noclip') K5.noclip(rt, false); m.remove(); K5.modMenu(rt); });
    m.appendChild(el('div', 'fz5-hint', 'F7 opens this menu · only while testing'));
    rt.kit.ui.appendChild(m);
  };

  /* ---------- shiny things reflect the sky (only metal, gold, glass, ice, water and shiny styles) */
  K.hook('start', rt => {
    try {
      const THREE = T(), R = rt.renderer; if (!R || !THREE.PMREMGenerator) return;
      const shiny = []; rt.scene.traverse(n => { if (!n.isMesh) return; for (const m of Array.isArray(n.material) ? n.material : [n.material]) if (m && m.isMeshStandardMaterial && !m.envMap && (m.metalness > 0.5 || m.roughness < 0.3) && !shiny.includes(m)) shiny.push(m); });
      if (!shiny.length) return;
      const col = Fizz.Sky.colors((rt.sceneData && rt.sceneData.settings) || rt.settings || {});
      const env = new THREE.Scene(); const g = new THREE.SphereGeometry(10, 32, 16); const top = new THREE.Color(col.top || '#6fb7ff'), hor = new THREE.Color(col.horizon || '#cfe9ff'), bot = new THREE.Color(col.bottom || '#8a8a7a').multiplyScalar(0.6);
      const cols = []; const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10; const c = y > 0 ? hor.clone().lerp(top, Math.min(1, y * 1.6)) : hor.clone().lerp(bot, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      const sunM = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.4) })); sunM.position.set(5, 7, 3); env.add(sunM);
      const pm = new THREE.PMREMGenerator(R); const tex = pm.fromScene(env, 0.02).texture; pm.dispose(); g.dispose();
      for (const m of shiny) { m.envMap = tex; m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.6; m.needsUpdate = true; }
      k5(rt).envTex = tex;
    } catch (e) { /* reflections are a nice-to-have */ }
  });
  K.hook('dispose', rt => { if (rt.k5 && rt.k5.envTex) rt.k5.envTex.dispose(); });
  /* ---------- moving materials: lava pulses, water shimmers, holograms flicker */
  K.hook('start', rt => { const list = []; rt.scene.traverse(n => { if (!n.isMesh) return; for (const m of Array.isArray(n.material) ? n.material : [n.material]) if (m && m.userData && (m.userData.wave || m.userData.pulse || m.userData.holo) && !list.includes(m)) list.push(m); }); k5(rt).anims = list; });
  K.hook('post', rt => {
    const list = rt.k5 && rt.k5.anims; if (!list || !list.length) return; const t = rt.time;
    for (const m of list) {
      if (m.userData.pulse) m.emissiveIntensity = m.userData.pulse * (0.75 + 0.25 * Math.sin(t * 2.2));
      if (m.userData.holo) m.opacity = 0.32 + 0.12 * Math.sin(t * 9) * (Math.random() > 0.97 ? 3 : 1);
      if (m.userData.wave) { if (m.map) { m.map.offset.x = t * 0.03; m.map.offset.y = Math.sin(t * 0.6) * 0.02; } m.roughness = 0.05 + 0.05 * (1 + Math.sin(t * 1.7)); }
    }
  });

  /* =====================================================================
   * TERRAIN: hills you sculpt and paint (Tools › Terrain)
   * ===================================================================== */
  const TLAYERS = [['grass', '#6fae4f'], ['dark grass', '#4b8a3a'], ['dirt', '#8b6b45'], ['sand', '#e2cf8f'], ['rock', '#8a8580'], ['snow', '#f2f5fa'], ['path', '#b59a6a'], ['lava rock', '#3b2a26']];
  K5.TLAYERS = TLAYERS;
  const b64 = { enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }, dec(str) { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } };
  /** heights as numbers 0..1 (rows go along z, columns along x) */
  K5.terrainData = function (c) {
    const res = clamp(Math.round(+c.res || 64), 8, 160), n = (res + 1) * (res + 1);
    const cache = K5.terrainData.cache || (K5.terrainData.cache = new WeakMap()); const hit = cache.get(c);
    if (hit && hit.res === res && hit.hs === c.heights && hit.ps === c.paint) return hit;
    const h = new Float32Array(n), p = new Uint8Array(n);
    if (c.heights) { try { const u = new Uint16Array(b64.dec(c.heights).buffer); if (u.length === n) for (let i = 0; i < n; i++) h[i] = u[i] / 65535; } catch (e) { /* */ } }
    if (c.paint) { try { const u = b64.dec(c.paint); if (u.length === n) p.set(u); } catch (e) { /* */ } }
    const d = { res, h, p, hs: c.heights, ps: c.paint }; cache.set(c, d); return d;
  };
  K5.terrainSave = function (c, d) {
    const u = new Uint16Array(d.h.length); for (let i = 0; i < u.length; i++) u[i] = Math.round(clamp(d.h[i], 0, 1) * 65535);
    c.heights = b64.enc(new Uint8Array(u.buffer)); c.paint = b64.enc(d.p); d.hs = c.heights; d.ps = c.paint; c.res = d.res;
  };
  function terrainColors(c, d, geo) {
    const THREE = T(), res = d.res, H = +c.height || 20, n = (res + 1) * (res + 1); const col = new Float32Array(n * 3); const tmp = new THREE.Color();
    const pal = TLAYERS.map(l => new THREE.Color((c.colors && c.colors[l[0]]) || l[1])); const nor = geo.attributes.normal;
    for (let i = 0; i < n; i++) {
      if (d.p[i]) tmp.copy(pal[d.p[i] - 1] || pal[0]);
      else if (c.autoColor !== false) { const y = d.h[i], slope = nor ? nor.getY(i) : 1; tmp.copy(pal[0]);
        if (y < 0.04 && H > 2) tmp.lerp(pal[3], clamp((0.04 - y) / 0.04, 0, 1)); if (y > 0.35) tmp.lerp(pal[1], clamp((y - 0.35) / 0.2, 0, 0.6));
        if (slope < 0.82) tmp.lerp(pal[4], clamp((0.82 - slope) / 0.2, 0, 1)); if (y > 0.78) tmp.lerp(pal[5], clamp((y - 0.78) / 0.08, 0, 1)); }
      else tmp.copy(pal[0]);
      const v = ((i * 2654435761) >>> 0) / 4294967296 * 0.06 - 0.03; col[i * 3] = clamp(tmp.r + v, 0, 1); col[i * 3 + 1] = clamp(tmp.g + v, 0, 1); col[i * 3 + 2] = clamp(tmp.b + v, 0, 1);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  K5.terrainMesh = function (c) {
    const THREE = T(), d = K5.terrainData(c), res = d.res, size = +c.size || 100, H = +c.height || 20;
    const geo = new THREE.PlaneGeometry(size, size, res, res); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, d.h[i] * H);
    geo.computeVertexNormals(); terrainColors(c, d, geo);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: !!c.lowPoly }));
    m.receiveShadow = true; m.castShadow = true; m.userData.terrain = true; return m;
  };
  K5.terrainRefresh = function (mesh, c) {
    const d = K5.terrainData(c), H = +c.height || 20, pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, d.h[i] * H); pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); terrainColors(c, d, mesh.geometry); mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox();
  };
  Fizz.Build.visualHooks = Fizz.Build.visualHooks || [];
  Fizz.Build.visualHooks.push(obj => { const c = (obj.components || []).find(x => x.type === 'Terrain'); return c ? K5.terrainMesh(c) : null; });
  /** make hills from noise. kind: hills, mountains, island, valley, flat */
  K5.terrainGenerate = function (c, kind, seed) {
    const d = K5.terrainData(c), res = d.res; seed = seed || Math.floor(Math.random() * 1e6);
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t); const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), dd = hash(xi + 1, yi + 1); return a + (b - a) * xf + (cc - a) * yf + (a - b - cc + dd) * xf * yf; };
    const fbm = (x, y, o) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { v += a * noise(x * f, y * f); f *= 2; a *= 0.5; } return v; };
    for (let z = 0; z <= res; z++) for (let x = 0; x <= res; x++) {
      const u = x / res, v = z / res, i = z * (res + 1) + x; let hgt;
      const dist = Math.hypot(u - 0.5, v - 0.5) * 2;
      switch (kind) {
        case 'flat': hgt = 0.05; break;
        case 'mountains': { const r = 1 - Math.abs(fbm(u * 4, v * 4, 5) * 2 - 1); hgt = Math.pow(r, 2.2) * 0.95 + fbm(u * 8, v * 8, 3) * 0.08; break; }
        case 'island': hgt = clamp(fbm(u * 3, v * 3, 5) * 1.1 - Math.pow(dist, 2.2) * 0.75, 0, 1); break;
        case 'valley': hgt = clamp(Math.pow(Math.abs(u - 0.5 + (fbm(v * 2, 1, 3) - 0.5) * 0.3) * 2, 1.4) * 0.8 + fbm(u * 5, v * 5, 4) * 0.2, 0, 1); break;
        case 'canyon': { const t = fbm(u * 3, v * 3, 4); hgt = t > 0.5 ? 0.7 + fbm(u * 9, v * 9, 2) * 0.05 : 0.12; break; }
        default: hgt = fbm(u * 3, v * 3, 5) * 0.55;
      }
      if (kind !== 'flat') { const edge = Math.min(u, v, 1 - u, 1 - v); if (c.flatEdges && edge < 0.05) hgt *= edge / 0.05; }
      d.h[i] = clamp(hgt, 0, 1);
    }
    d.p.fill(0); K5.terrainSave(c, d);
  };
  K.def('Terrain', {
    label: 'Terrain', cat: 'World', icon: 'plane', color: '#6fae4f',
    desc: 'Hills and valleys you sculpt and paint. Select it and use 🖌 Sculpt & paint (right-click it in the Hierarchy).',
    defaults: { size: 100, res: 64, height: 18, heights: '', paint: '', autoColor: true, lowPoly: false, flatEdges: true },
    fields: [{ k: 'size', label: 'Size', type: 'number' }, { k: 'height', label: 'Max height', type: 'number' }, { k: 'res', label: 'Detail (8-160)', type: 'number' }, { k: 'autoColor', label: 'Color by height (grass, rock, snow)', type: 'bool' }, { k: 'lowPoly', label: 'Low-poly look', type: 'bool' }],
    init(rt, o, c, st) {
      const C = rt.CANNON, d = K5.terrainData(c), res = d.res, size = +c.size || 100, H = +c.height || 20, step = size / res;
      const data = []; for (let ix = 0; ix <= res; ix++) { const col = []; for (let j = 0; j <= res; j++) { const iz = res - j; col.push(d.h[iz * (res + 1) + ix] * H); } data.push(col); }
      const shape = new C.Heightfield(data, { elementSize: step });
      const body = new C.Body({ mass: 0, material: rt.getMaterial ? rt.getMaterial(0.6, 0) : undefined }); body.addShape(shape);
      const p = rt.posOf(o); body.position.set(p.x - size / 2, p.y, p.z + size / 2); body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
      body.rto = o; rt.world.addBody(body); st.body = body; if (!o.body) { o.body = body; o.bodyInWorld = true; }
    },
    dispose(rt, o, c, st) { if (st.body) try { rt.world.removeBody(st.body); } catch (e) { /* */ } }
  });
  K5.terrainHeightAt = function (rt, o, x, z) {
    const c = (o.data.components || []).find(q => q.type === 'Terrain'); if (!c) return null; const d = K5.terrainData(c), res = d.res, size = +c.size || 100, H = +c.height || 20; const p = rt.posOf(o);
    const fx = (x - p.x + size / 2) / size * res, fz = (z - p.z + size / 2) / size * res; if (fx < 0 || fz < 0 || fx > res || fz > res) return null;
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(res, x0 + 1), z1 = Math.min(res, z0 + 1), tx = fx - x0, tz = fz - z0; const g = (a, b) => d.h[b * (res + 1) + a];
    return p.y + ((g(x0, z0) * (1 - tx) + g(x1, z0) * tx) * (1 - tz) + (g(x0, z1) * (1 - tx) + g(x1, z1) * tx) * tz) * H;
  };

  /* =====================================================================
   * ANIMATION CLIPS (made in Tools › Animation editor) and the Animator
   * ===================================================================== */
  const EASE = { linear: t => t, smooth: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) * (1 - t), bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; }, back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, step: t => t < 1 ? 0 : 1 };
  K5.EASE = EASE;
  /** value of one track at time t */
  K5.sampleTrack = function (tr, t) {
    const ks = tr.keys || []; if (!ks.length) return null; if (t <= ks[0].t) return ks[0].v; if (t >= ks[ks.length - 1].t) return ks[ks.length - 1].v;
    let i = 0; while (i < ks.length - 1 && ks[i + 1].t < t) i++; const a = ks[i], b = ks[i + 1]; const k = (EASE[b.ease || 'smooth'] || EASE.smooth)((t - a.t) / Math.max(1e-6, b.t - a.t));
    if (typeof a.v === 'boolean') return k < 1 ? a.v : b.v;
    if (typeof a.v === 'string') { const THREE = T(); return '#' + new THREE.Color(a.v).lerp(new THREE.Color(b.v), k).getHexString(); }
    if (Array.isArray(a.v)) return a.v.map((x, j) => x + (b.v[j] - x) * k);
    return a.v + (b.v - a.v) * k;
  };
  K5.sampleClip = function (clip, t) { const out = {}; for (const tr of clip.tracks || []) { const v = K5.sampleTrack(tr, t); if (v !== null) out[tr.prop] = v; } return out; };
  /** apply sampled values to a Three.js node, relative to its start pose */
  K5.applyPose = function (node, base, pose, setColor) {
    const D = Math.PI / 180;
    if (pose.position) node.position.set(base.p[0] + pose.position[0], base.p[1] + pose.position[1], base.p[2] + pose.position[2]);
    if (pose.rotation) node.rotation.set((base.r[0] + pose.rotation[0]) * D, (base.r[1] + pose.rotation[1]) * D, (base.r[2] + pose.rotation[2]) * D);
    if (pose.scale) node.scale.set(base.s[0] * pose.scale[0], base.s[1] * pose.scale[1], base.s[2] * pose.scale[2]);
    if (pose.color && setColor) setColor(pose.color);
    if (pose.opacity !== undefined && Fizz.Build.setOpacityDeep) Fizz.Build.setOpacityDeep(node, pose.opacity);
  };
  const clipByName = (rt, n) => (rt.project.animations || []).find(a => L.sameText(a.name, n));
  K5.playClip = function (rt, o, name, opts) {
    const clip = clipByName(rt, name); if (!clip || !o) { if (!clip) rt.log(`There is no animation called "${name}". Make one in Tools › Animation editor.`, 'warn'); return null; }
    const tr = o.data.transform; o._clip = { clip, t: 0, speed: (opts && opts.speed) || 1, loop: opts && opts.loop !== undefined ? opts.loop : !!clip.loop, base: { p: tr.position.slice(), r: tr.rotation.slice(), s: tr.scale.slice() }, wp: rt.posOf(o) };
    return o._clip;
  };
  K.hook('post', (rt, dt) => {
    for (const o of rt.objects) {
      const A = o._clip; if (!A || o.destroyed) continue; A.t += dt * A.speed; const len = A.clip.length || 1;
      if (A.t >= len) { if (A.loop) A.t %= len; else { A.t = len; } }
      const pose = K5.sampleClip(A.clip, A.t);
      if (pose.position) { const wp = A.wp; rt.setWorldPos(o, new L.Vec(wp.x + pose.position[0], wp.y + pose.position[1], wp.z + pose.position[2])); }
      const rest = Object.assign({}, pose); delete rest.position;
      if (rest.rotation || rest.scale || rest.opacity !== undefined) { K5.applyPose(o.node, A.base, rest); if (o.body && rest.rotation) { const q = new (T().Quaternion)(); o.node.getWorldQuaternion(q); o.body.quaternion.set(q.x, q.y, q.z, q.w); } }
      if (pose.color) { const m = o.node.userData.mesh; if (m) m.traverse(n => { if (n.material && n.material.color) n.material.color.set(pose.color); }); }
      if (pose.visible !== undefined && pose.visible !== o.visibleFlag) rt.setVisible(o, pose.visible);
      if (A.t >= len && !A.loop) { o._clip = null; rt.vm && rt.vm.broadcast(A.clip.name + ' finished'); }
    }
  });
  K.def('Animator', {
    label: 'Animator', cat: 'Animation', icon: 'play', color: '#ffd166',
    desc: 'Plays an animation you made in Tools › Animation editor (a door swinging, a platform moving, a light blinking). Scripts: `playClip "Name"`.',
    defaults: { clip: '', playOnStart: true, speed: 1, loop: 'clip' },
    fields: [{ k: 'clip', label: 'Animation', type: 'select', options: () => [['', '(pick one)']].concat(((window.FizzStudio && window.FizzStudio.S.project.animations) || []).map(a => [a.name, a.name])) }, { k: 'playOnStart', label: 'Play at the start', type: 'bool' }, { k: 'speed', label: 'Speed', type: 'number' }, { k: 'loop', label: 'Repeat', type: 'select', options: () => [['clip', 'Like the animation says'], ['yes', 'Always repeat'], ['no', 'Play once']] }],
    init(rt, o, c) { if (c.clip && c.playOnStart !== false) setTimeout(() => { if (!o.destroyed) K5.playClip(rt, o, c.clip, { speed: +c.speed || 1, loop: c.loop === 'yes' ? true : c.loop === 'no' ? false : undefined }); }, 0); }
  });

  // a new scene starts fresh (checkpoints, weapons, trails… belong to the old scene); lives carry over
  K.hook('dispose', rt => { const s = rt.k5; if (!s) return; if (s.stats && s.stats.el) s.stats.el.remove(); if (s.photo && s.photo.ui) { s.photo.ui.remove(); if (rt.renderer) rt.renderer.domElement.style.filter = ''; } rt.k5 = { mode: null, checkpoint: null, lives: s.lives, hit: null, cool: 0 }; rt.k5d = null; rt._startPos = null; });

  K.command((rt, def) => {
    const name = (a, i) => String(L.toText(a[i] === undefined ? '' : a[i])).trim().toLowerCase();
    def('actionDown,isHeld', (ctx, t, a) => K5.input(rt).down(name(a, 0)), { global: true });
    def('actionPressed,justPressed', (ctx, t, a) => K5.input(rt).pressed(name(a, 0)), { global: true });
    def('usingController', () => !!K5.input(rt).pad, { global: true });
    def('moveStick', () => { const an = K5.input(rt).analog(); return an ? new L.Vec(an.x, 0, an.z) : new L.Vec(0, 0, 0); }, { global: true });
    def('respawn,backToCheckpoint', () => K5.respawn(rt), { global: true });
    def('lives', () => { const s = k5(rt); return s.lives === null ? -1 : s.lives; }, { global: true });
    def('setLives', (ctx, t, a) => { k5(rt).lives = Math.max(0, +a[0] || 0); }, { global: true });
    def('climbing', () => !!(rt.k5 && rt.k5.mode && rt.k5.mode.type === 'ladder'), { global: true });
    def('shoot', (ctx, t, a) => { const THREE = T(); const kind = a[0] !== undefined ? String(L.toText(a[0])).toLowerCase() : 'ball'; const o = t || rt.player; const p = rt.posOf(o); let dir;
      const tgt = a[1]; if (tgt && tgt.node) { const q = rt.posOf(tgt); dir = new THREE.Vector3(q.x - p.x, q.y - p.y, q.z - p.z); } else if (tgt && tgt.x !== undefined) dir = new THREE.Vector3(tgt.x, tgt.y, tgt.z); else dir = o === rt.player ? aimOf(rt, o) : new THREE.Vector3(Math.sin(o.node.rotation.y), 0, Math.cos(o.node.rotation.y));
      K5.fire(rt, new THREE.Vector3(p.x, p.y + 0.4, p.z).addScaledVector(dir.clone().normalize(), 0.9), dir, { kind, owner: o, damage: a[2] !== undefined ? +a[2] : undefined }); }, { global: true, member: true });
    def('damageTo', (ctx, t, a) => K5.hurt(rt, a[0] && a[0].node ? a[0] : t, a[0] && a[0].node ? (a[1] !== undefined ? +a[1] : 10) : (+a[0] || 10), ctx.inst && ctx.inst.obj), { global: true, member: true });
    def('team', (ctx, t) => K5.teamOf(t) || '', { global: true, member: true });
    def('emote', (ctx, t, a) => K5.emote(rt, a[0] !== undefined ? L.toText(a[0]) : 'wave'), { global: true });
    def('customizeLook,changeLook', () => K5.customize(rt), { global: true });
    def('achieve,unlockAchievement', (ctx, t, a) => K5.achieve(rt, L.toText(a[0] === undefined ? 'Achievement' : a[0])), { global: true });
    def('hasAchievement', (ctx, t, a) => { const e = (rt.kit.entries || []).find(x => x.c.type === 'Achievements'); return !!(e && e.st.got.has(L.toText(a[0]))); }, { global: true });
    def('showAchievements', () => K5.showAchievements(rt), { global: true });
    def('photoMode', () => K5.photoMode(rt, true), { global: true });
    def('timeOfDay', () => rt.k5d ? Math.round(rt.k5d.hour * 10) / 10 : 12, { global: true });
    def('setTimeOfDay', (ctx, t, a) => { if (rt.k5d) rt.k5d.hour = ((+a[0] || 0) % 24 + 24) % 24; }, { global: true });
    def('isNight', () => !!(rt.k5d && rt.k5d.night), { global: true });
    def('playSound3D,play3D', (ctx, t, a) => K5.play3D(rt, L.toText(a[0] === undefined ? 'click' : a[0]), rt.posOf(t || rt.player), a[1] !== undefined ? +a[1] : 1, a[2] !== undefined ? +a[2] : 30), { global: true, member: true });
    def('trail', (ctx, t, a) => { K5.trailFor(rt, (t || rt.player).node, { color: a[0] !== undefined ? L.toText(a[0]) : '#5cc8ff', width: a[1] !== undefined ? +a[1] : 0.4, life: 0.4 }); }, { global: true, member: true });
    def('transition', (ctx, t, a) => { const k = a[0] !== undefined ? L.toText(a[0]) : 'fade'; rt.transitionIn(k); setTimeout(() => rt.transitionOut(), (a[1] !== undefined ? +a[1] : 0.6) * 1000); return new L.WaitRequest('time', { seconds: (a[1] !== undefined ? +a[1] : 0.6) + 0.45 }); }, { global: true });
    def('groundHeight,terrainHeight', (ctx, t, a) => { const v = a[0]; const x = v && v.x !== undefined ? v.x : +a[0], z = v && v.z !== undefined ? v.z : +a[1]; for (const e of rt.kit.entries) if (e.c.type === 'Terrain') { const h = K5.terrainHeightAt(rt, e.o, x, z); if (h !== null) return h; } return Fizz.Kit3 && Fizz.Kit3.heightAt ? Fizz.Kit3.heightAt(rt, x, z) : 0; }, { global: true });
    def('playClip', (ctx, t, a) => { K5.playClip(rt, t || ctx.inst.obj, L.toText(a[0] === undefined ? '' : a[0]), { speed: a[1] !== undefined ? +a[1] : 1 }); }, { global: true, member: true });
    def('stopClip', (ctx, t) => { const o = t || ctx.inst.obj; if (o) o._clip = null; }, { global: true, member: true });
    def('rumble', (ctx, t, a) => { K5.input(rt).rumble(a[0] !== undefined ? +a[0] : 0.6, a[1] !== undefined ? +a[1] : 0.2); }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit5', fn: FizzKit5Module });
FizzKit5Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
