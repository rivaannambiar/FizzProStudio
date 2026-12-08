/*!
 * Fizz Studio — gameplay kit, part 13: starters, custom cursors and 2D arcade games
 * - CustomCursor: your own mouse pointer pictures (normal, hover, pressed)
 * - StarterWorld + DeliveryPlace + Boom: use the Bubble Post systems (little people, ragdolls, sky drop, main menu,
 *   deliveries, helicopters, cannons, planes, explosions) in your own small world
 * - TapFlyer, Slingshot, CubeDash: complete 2D games that work with touch, mouse and keyboard
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit13Module(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K13 = Fizz.Kit13 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const play = (n, v) => { try { Fizz.Audio.play(n, v === undefined ? 1 : v); } catch (e) { /* */ } };
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined) e.append(k); return e; };
  const store = { get(k, d) { try { const v = localStorage.getItem('fizz:k13:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fizz:k13:' + k, JSON.stringify(v)); } catch (e) { /* */ } } };
  /** a picture field's value (your upload or a built-in picture) as a URL */
  const picURL = (rt, v) => !v ? '' : String(v).startsWith('builtin:') ? (Fizz.Library && Fizz.Library.spriteURL ? Fizz.Library.spriteURL(String(v).slice(8)) : '') : (((rt.project && rt.project.assets) || []).find(a => a.id === v) || {}).data || '';
  K13.picURL = picURL;
  const CSS = `
.k13-big{position:absolute;left:0;right:0;top:9%;text-align:center;z-index:40;pointer-events:none;font:400 64px "Lilita One",Nunito,sans-serif;color:#fff;-webkit-text-stroke:3px #2a1a40;paint-order:stroke;text-shadow:0 5px 0 #2a1a40}
.k13-hint{position:absolute;left:0;right:0;top:58%;text-align:center;z-index:40;pointer-events:none;font:400 30px "Lilita One",Nunito,sans-serif;color:#fff;-webkit-text-stroke:2px #2a1a40;paint-order:stroke;animation:k13p 1s ease-in-out infinite}
@keyframes k13p{50%{transform:scale(1.08)}}
.k13-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:250px;max-width:92%;background:#fff8ec;color:#2a1a40;border:5px solid #2a1a40;border-radius:24px;padding:16px 22px;text-align:center;box-shadow:0 10px 0 #0006;font:800 16px Nunito,sans-serif;pointer-events:auto;animation:k13in .4s cubic-bezier(.2,1.6,.4,1)}
.k13-card h2{margin:0 0 6px;font:400 38px "Lilita One",Nunito,sans-serif}.k13-card .row{display:flex;justify-content:space-between;gap:24px;margin:4px 0}
.k13-card button{margin:10px 4px 0;min-height:48px;padding:0 20px;border:4px solid #2a1a40;border-radius:16px;background:#3ddc84;color:#2a1a40;font:400 24px "Lilita One",Nunito,sans-serif;cursor:pointer;box-shadow:0 5px 0 #2a1a40}
.k13-card button.alt{background:#ffd23f}.k13-card .medal{width:74px;height:74px;margin:8px auto;border-radius:50%;border:5px solid #2a1a40;display:grid;place-items:center;font:400 18px "Lilita One",Nunito,sans-serif}
.k13-card .stars{font-size:40px;letter-spacing:4px}
@keyframes k13in{from{transform:translate(-50%,-50%) scale(.3);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
.k13-top{position:absolute;left:12px;right:110px;top:10px;z-index:40;display:flex;justify-content:space-between;align-items:center;gap:10px;pointer-events:none;font:400 26px "Lilita One",Nunito,sans-serif;color:#fff;-webkit-text-stroke:2px #2a1a40;paint-order:stroke}
.k13-bar{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:min(46vw,420px);height:14px;border:3px solid #fff;border-radius:10px;background:#0006;z-index:40;pointer-events:none;overflow:hidden}.k13-bar i{display:block;height:100%;background:#3ddc84}
.k13-place{pointer-events:none}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function canvasTex(w, h, draw) { const THREE = T(), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function imageTex(url, cb) { const THREE = T(), t = new THREE.TextureLoader().load(url, cb); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const basic = (o) => new (T().MeshBasicMaterial)(Object.assign({ transparent: true }, o));
  function quad(w, h, mat) { const THREE = T(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); return m; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* =====================================================================
   * 2D GAME BASE: an orthographic camera we steer, pointer helpers, a clean-up list
   * ===================================================================== */
  const origCam = K.cameraPose;
  K.cameraPose = function (rt, dt) { if (rt.k13cam) return rt.k13cam; return origCam ? origCam.apply(this, arguments) : null; };
  function arcade(rt, st) {
    const THREE = T(); st.made = []; st.els = []; st.off = [];
    st.g = new THREE.Group(); rt.scene.add(st.g); st.made.push(st.g);
    st.cam = { x: 0, y: 0, h: 16 };
    st.ptr = { down: false, x: 0, y: 0, pressed: false, released: false };
    const el = rt.canvas || (rt.renderer && rt.renderer.domElement);
    const pos = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / Math.max(1, r.width), (e.clientY - r.top) / Math.max(1, r.height)]; };
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); st.off.push(() => t.removeEventListener(ev, fn, o)); };
    if (el) {
      el.style.touchAction = 'none';
      on(el, 'pointerdown', e => { if (rt.paused) return; const [x, y] = pos(e); st.ptr.sx = x; st.ptr.sy = y; st.ptr.nx = x; st.ptr.ny = y; st.ptr.down = true; st.ptr.pressed = true; try { el.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
      on(window, 'pointermove', e => { const [x, y] = pos(e); st.ptr.nx = x; st.ptr.ny = y; });
      on(window, 'pointerup', () => { if (st.ptr.down) st.ptr.released = true; st.ptr.down = false; });
    }
    st.ui = (cls, text) => { const e = mk('div', cls, text || ''); (rt.kit && rt.kit.ui ? rt.kit.ui : rt.container).appendChild(e); st.els.push(e); return e; };
    return st;
  }
  /** keep the camera on a spot, making sure at least `minW` x `h` world units are visible */
  function aimCam(rt, st, x, y, h, minW) {
    const THREE = T(), asp = (rt.pcam && rt.pcam.aspect) || 1.6, hh = Math.max(h, (minW || 0) / asp);
    st.cam.x = x; st.cam.y = y; st.cam.h = hh; st.cam.w = hh * asp;
    if (rt.mainCam && rt.mainCam.cam) rt.mainCam.cam.size = hh;
    rt.k13cam = { pos: new THREE.Vector3(x, y, 40), quat: new THREE.Quaternion(), fov: 50, key: 'k13', blend: 0 };
  }
  /** where the pointer is in the world */
  const ptrWorld = (st, nx, ny) => [st.cam.x + (nx - 0.5) * st.cam.w, st.cam.y + (0.5 - ny) * st.cam.h];
  const tapped = (rt, st) => st.ptr.pressed || (rt.pressedNow && (rt.pressedNow.has('space') || rt.pressedNow.has('up') || rt.pressedNow.has('w')));
  const holding = (rt, st) => st.ptr.down || (rt.keys && (rt.keys.has('space') || rt.keys.has('up') || rt.keys.has('w')));
  function endFrame(st) { st.ptr.pressed = false; st.ptr.released = false; }
  function teardown(rt, st) {
    for (const f of st.off || []) f(); for (const e of st.els || []) e.remove();
    for (const m of st.made || []) { if (m.parent) m.parent.remove(m); m.traverse && m.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    if (rt.k13cam) rt.k13cam = null;
  }
  function card(rt, st, title, rows, buttons) {
    if (st.cardEl) st.cardEl.remove();
    const c = mk('div', 'k13-card', mk('h2', '', title), ...rows);
    for (const [label, fn, alt] of buttons || []) { const b = mk('button', alt ? 'alt' : '', label); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); play('click', 0.5); fn(); }); c.append(b); }
    (rt.kit && rt.kit.ui ? rt.kit.ui : rt.container).appendChild(c); st.cardEl = c; st.els.push(c); return c;
  }
  const row = (a, b) => mk('div', 'row', mk('span', '', a), mk('b', '', b));
  // little particle bursts (squares that fly and fade)
  function burst(st, x, y, color, n, speed) {
    const THREE = T();
    st.parts = st.parts || [];
    for (let i = 0; i < (n || 12); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), basic({ color })); m.position.set(x, y, 3); st.g.add(m); const a = Math.random() * Math.PI * 2, s = (speed || 6) * (0.4 + Math.random()); st.parts.push({ m, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 2, life: 0.6 + Math.random() * 0.4, t: 0 }); }
  }
  function partsTick(st, dt) { if (!st.parts) return; for (let i = st.parts.length - 1; i >= 0; i--) { const p = st.parts[i]; p.t += dt; p.vy -= 18 * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.rotation.z += dt * 8; p.m.material.opacity = Math.max(0, 1 - p.t / p.life); if (p.t > p.life) { st.g.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); st.parts.splice(i, 1); } } }

  /* =====================================================================
   * TAP FLYER: tap to flap through the pipes
   * ===================================================================== */
  function birdTex(color, wingUp) {
    return canvasTex(128, 128, (g) => {
      const body = color || '#ffd23f';
      g.lineWidth = 6; g.strokeStyle = '#2a1a40';
      g.fillStyle = body; g.beginPath(); g.ellipse(60, 66, 42, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(58, 82, 26, 16, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(80, 52, 15, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#2a1a40'; g.beginPath(); g.arc(85, 54, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(92, 66); g.lineTo(122, 72); g.lineTo(92, 82); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = new (T().Color)(body).offsetHSL(0, 0, -0.12).getStyle(); g.beginPath(); g.ellipse(40, wingUp ? 52 : 74, 22, 13, wingUp ? -0.5 : 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
    });
  }
  function stripeTex(c1, c2) { return canvasTex(64, 8, (g, w) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, c2); gr.addColorStop(0.25, c1); gr.addColorStop(0.4, '#ffffff'); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, 8); }); }
  K.def('TapFlyer', {
    label: 'Tap Flyer (flappy game)', cat: '2D Games', icon: '🐤', color: '#ffd23f',
    desc: 'A whole flappy game in one component: tap, click or press Space to flap through the pipes. Works on phones. Put it on any object in a 2D scene with a Camera set to orthographic.',
    defaults: { gravity: 30, flap: 10, speed: 4.4, gap: 4.6, every: 1.55, bird: '#ffd23f', picture: '', pipe: '#5ec43b', sky: '#7fd3ff', ground: '#ded895' },
    fields: [{ k: 'gravity', label: 'Gravity', type: 'number', step: 1 }, { k: 'flap', label: 'Flap strength', type: 'number', step: 0.5 }, { k: 'speed', label: 'Pipe speed', type: 'number', step: 0.1 }, { k: 'gap', label: 'Gap size', type: 'number', step: 0.1 }, { k: 'every', label: 'Seconds between pipes', type: 'number', step: 0.05 },
      { k: 'bird', label: 'Bird colour', type: 'color' }, { k: 'picture', label: 'Bird picture (optional)', type: 'picture' }, { k: 'pipe', label: 'Pipe colour', type: 'color' }, { k: 'sky', label: 'Sky colour', type: 'color' }, { k: 'ground', label: 'Ground colour', type: 'color' }],
    init(rt, o, c, st) { css(); flyerSetup(rt, o, c, st); },
    update(rt, o, c, st, dt) { try { flyerTick(rt, o, c, st, Math.min(dt, 0.05)); } finally { endFrame(st); } },
    dispose(rt, o, c, st) { teardown(rt, st); }
  });
  const FG = -6.2, FCEIL = 8.4;
  function flyerSetup(rt, o, c, st) {
    const THREE = T(); arcade(rt, st); aimCam(rt, st, 0, 0.8, 16.5, 10);
    // sky, sun, hills and clouds (they slide slower than the pipes: parallax)
    const sky = quad(400, 60, basic({ map: canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, new THREE.Color(c.sky).offsetHSL(0, 0, -0.12).getStyle()); gr.addColorStop(1, new THREE.Color(c.sky).offsetHSL(0, 0, 0.12).getStyle()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }), depthWrite: false })); sky.position.set(0, 2, -20); st.g.add(sky);
    st.hills = []; const hillTex = canvasTex(512, 128, (g) => { g.fillStyle = '#8fd98a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(i * 100 + 40, 128, 70, 60 + (i % 3) * 18, 0, Math.PI, 0); g.fill(); } g.fillStyle = '#ffffff55'; for (let i = 0; i < 5; i++) g.fillRect(i * 110 + 60, 70 - (i % 2) * 20, 16, 58); });
    hillTex.wrapS = THREE.RepeatWrapping; hillTex.repeat.set(4, 1); const hills = quad(120, 7, basic({ map: hillTex })); hills.position.set(0, FG + 3.4, -10); st.g.add(hills); st.hillsTex = hillTex;
    st.clouds = []; const cloudTex = canvasTex(256, 128, (g) => { g.fillStyle = '#ffffff'; for (const [x, y, r] of [[70, 80, 40], [120, 60, 52], [175, 78, 40], [128, 90, 40]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } });
    for (let i = 0; i < 6; i++) { const m = quad(5, 2.5, basic({ map: cloudTex, depthWrite: false })); m.position.set(-24 + i * 9, 3 + (i % 3) * 1.6, -8); st.g.add(m); st.clouds.push(m); }
    // ground: a stripy band that scrolls
    const gt = canvasTex(64, 64, (g) => { g.fillStyle = c.ground; g.fillRect(0, 0, 64, 64); g.fillStyle = new THREE.Color(c.ground).offsetHSL(0, 0, -0.06).getStyle(); for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 8, 64); g.lineTo(i + 40, 14); g.lineTo(i + 32, 14); g.fill(); } g.fillStyle = '#73bf2e'; g.fillRect(0, 0, 64, 14); g.fillStyle = '#5a9a22'; g.fillRect(0, 12, 64, 3); });
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(60, 1); const ground = quad(120, 4, basic({ map: gt })); ground.position.set(0, FG - 2, 2); st.g.add(ground); st.groundTex = gt;
    // the pipes (made ahead of time and reused)
    st.pipeTex = stripeTex(c.pipe, new THREE.Color(c.pipe).offsetHSL(0, 0, -0.18).getStyle()); st.pipeTex.wrapT = THREE.RepeatWrapping;
    st.pipeMat = basic({ map: st.pipeTex }); st.lipMat = basic({ map: st.pipeTex }); st.edge = basic({ color: '#2a1a40' });
    st.pipes = [];
    for (let i = 0; i < 6; i++) { const grp = new THREE.Group(); const parts = []; for (const s of [1, -1]) { const out = quad(2.36, 30, st.edge), body = quad(2.2, 30, st.pipeMat), lipO = quad(2.86, 1.06, st.edge), lip = quad(2.7, 0.9, st.lipMat); out.position.z = -0.01; lipO.position.z = 0.01; lip.position.z = 0.02; grp.add(out, body, lipO, lip); parts.push({ s, out, body, lipO, lip }); } grp.visible = false; st.g.add(grp); st.pipes.push({ grp, parts, x: 0, y: 0, on: false, scored: false }); }
    // the bird
    st.birdTex = [birdTex(c.bird, false), birdTex(c.bird, true)];
    st.bird = quad(1.6, 1.6, basic({ map: st.birdTex[0] })); st.bird.position.z = 1; st.g.add(st.bird);
    const pic = picURL(rt, c.picture); if (pic) st.bird.material.map = imageTex(pic);
    st.scoreEl = st.ui('k13-big', ''); st.hintEl = st.ui('k13-hint', '');
    st.best = store.get('flap:best', 0);
    flyerReset(rt, c, st);
  }
  function flyerReset(rt, c, st) {
    st.state = 'ready'; st.y = 1; st.vy = 0; st.rot = 0; st.score = 0; st.t = 0; st.spawnT = 0.2; st.wing = 0; st.deadT = 0;
    for (const p of st.pipes) { p.on = false; p.grp.visible = false; }
    if (st.cardEl) { st.cardEl.remove(); st.cardEl = null; }
    st.scoreEl.textContent = '0'; st.hintEl.textContent = '👆 Tap to flap!'; st.hintEl.style.display = '';
  }
  function flyerTick(rt, o, c, st, dt) {
    const w = st.cam.w || 10; aimCam(rt, st, 0, 0.8, 16.5, 10);
    const bx = Math.max(-w / 2 + 2.4, -w * 0.22), g = +c.gravity || 30, speed = st.state === 'play' ? (+c.speed || 4.4) : st.state === 'ready' ? (+c.speed || 4.4) * 0.6 : 0;
    st.t += dt; st.wing = Math.max(0, st.wing - dt);
    if (speed) { st.groundTex.offset.x += speed * dt / 2; st.hillsTex.offset.x += speed * dt * 0.012; for (const m of st.clouds) { m.position.x -= speed * 0.15 * dt; if (m.position.x < -30) m.position.x += 54; } }
    const flap = () => { st.vy = +c.flap || 10; st.wing = 0.18; play('jump', 0.35); };
    if (st.state === 'ready') {
      st.y = 1 + Math.sin(st.t * 4) * 0.35; st.rot = 0;
      if (tapped(rt, st)) { st.state = 'play'; st.hintEl.style.display = 'none'; flap(); }
    } else if (st.state === 'play') {
      if (tapped(rt, st)) flap();
      st.vy -= g * dt; st.vy = Math.max(st.vy, -22); st.y += st.vy * dt;
      st.rot = lerp(st.rot, clamp(st.vy * 0.08, -1.35, 0.45), Math.min(1, dt * (st.vy > 0 ? 14 : 4)));
      // pipes come in from the right
      st.spawnT -= dt; if (st.spawnT <= 0) { st.spawnT = +c.every || 1.55; const p = st.pipes.find(q => !q.on); if (p) { const gap = Math.max(3.2, (+c.gap || 4.6) - Math.min(st.score * 0.03, 1)), lo = FG + gap / 2 + 1.1, hi = FCEIL - 1.3 - gap / 2; p.on = true; p.scored = false; p.gap = gap; p.x = w / 2 + 2; p.y = lo + Math.random() * Math.max(0.1, hi - lo); p.grp.visible = true; for (const pt of p.parts) { const cy = pt.s * (gap / 2 + 15); pt.out.position.y = cy; pt.body.position.y = cy; pt.lipO.position.y = pt.s * (gap / 2 + 0.45); pt.lip.position.y = pt.s * (gap / 2 + 0.45); } } }
      const R = 0.5;
      for (const p of st.pipes) {
        if (!p.on) continue; p.x -= speed * dt; p.grp.position.set(p.x, p.y, 0);
        if (p.x < -w / 2 - 3) { p.on = false; p.grp.visible = false; continue; }
        if (!p.scored && p.x + 1.1 < bx) { p.scored = true; st.score++; st.scoreEl.textContent = String(st.score); play('coin', 0.5); }
        // circle vs the two pipe boxes (lips included)
        for (const s of [1, -1]) { const y0 = s > 0 ? p.y + p.gap / 2 : -100, y1 = s > 0 ? 100 : p.y - p.gap / 2, nx = clamp(bx, p.x - 1.35, p.x + 1.35), ny = clamp(st.y, y0, y1); if ((bx - nx) ** 2 + (st.y - ny) ** 2 < R * R) { flyerDie(rt, c, st); return; } }
      }
      if (st.y < FG + 0.55) { st.y = FG + 0.55; flyerDie(rt, c, st); return; }
      if (st.y > FCEIL) { st.y = FCEIL; st.vy = 0; }
    } else if (st.state === 'dead') {
      st.deadT += dt; if (st.y > FG + 0.55) { st.vy -= g * dt; st.y = Math.max(FG + 0.55, st.y + st.vy * dt); st.rot = lerp(st.rot, -1.5, dt * 6); }
      if (st.deadT > 0.7 && st.cardEl && !st.cardEl.dataset.ready) { st.cardEl.dataset.ready = '1'; }
      if (st.deadT > 0.9 && tapped(rt, st) && !(st.ptr.pressed && st.cardEl && st.cardEl.matches(':hover'))) flyerReset(rt, c, st);
    }
    st.bird.position.set(bx, st.y, 1); st.bird.rotation.z = st.rot;
    if (!picURL(rt, c.picture)) st.bird.material.map = st.birdTex[st.wing > 0 || (st.state === 'ready' && Math.sin(st.t * 12) > 0) ? 1 : 0];
    partsTick(st, dt);
  }
  function flyerDie(rt, c, st) {
    if (st.state === 'dead') return; st.state = 'dead'; st.deadT = 0; st.vy = Math.max(st.vy, 4); play('hit', 0.8); setTimeout(() => play('lose', 0.5), 250);
    rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.25; burst(st, st.bird.position.x, st.y, c.bird, 14, 5);
    const nb = st.score > st.best; if (nb) { st.best = st.score; store.set('flap:best', st.best); }
    if (rt.vm) rt.vm.broadcast(nb ? 'new best' : 'game over');
    const medal = st.score >= 40 ? ['GOLD', '#ffd23f'] : st.score >= 20 ? ['SILVER', '#d9dee5'] : st.score >= 10 ? ['BRONZE', '#e3a36b'] : null;
    const m = medal ? mk('div', 'medal', medal[0]) : null; if (m) m.style.background = medal[1];
    setTimeout(() => { if (st.state !== 'dead') return; card(rt, st, nb && st.score > 0 ? 'New best! 🎉' : 'Game over', [m, row('Score', String(st.score)), row('Best', String(st.best))], [['▶ Play again', () => flyerReset(rt, c, st)]]); }, 450);
  }

  /* =====================================================================
   * SLINGSHOT: drag back and let go to launch; knock the towers over and pop all the Grumbles
   * Levels are little text pictures (edit them in the Inspector):
   *   W wood box  S stone box  G glass box  = wooden plank  | wooden pillar  o a Grumble  (bottom row sits on the ground)
   * ===================================================================== */
  const SLING_LEVELS = `Level 1: First wobble
  o
=====
|   |
| o |

Level 2: Glass house
   o
 GGGGG
 G   G
 G o G
SSSSSSS

Level 3: Twin towers
 o       o
===     ===
| |  W  | |
| |  W  | |
|o|  o  |o|

Level 4: Stone fort
    o
   SSS
  W   W
  W o W
 SSSSSSS
 G  o  G
 G     G`;
  K.def('Slingshot', {
    label: 'Slingshot (launch game)', cat: '2D Games', icon: '🪃', color: '#ff7a1a',
    desc: 'A whole launch-and-smash game: drag back from the slingshot and let go. Tap while flying to go BOOM. Pop every Grumble to win. Levels are little text pictures you can edit.',
    defaults: { shots: 4, power: 7.5, gravity: 15, levels: SLING_LEVELS, sky: '#8fd8ff' },
    fields: [{ k: 'shots', label: 'Shots per level', type: 'number', step: 1, min: 1 }, { k: 'power', label: 'Launch power', type: 'number', step: 0.5 }, { k: 'gravity', label: 'Gravity', type: 'number', step: 1 }, { k: 'sky', label: 'Sky colour', type: 'color' },
      { k: 'levels', label: 'Levels (W wood, S stone, G glass, = plank, | pillar, o Grumble)', type: 'textarea' }],
    init(rt, o, c, st) { css(); slingSetup(rt, o, c, st); },
    update(rt, o, c, st, dt) { try { slingTick(rt, o, c, st, Math.min(dt, 0.05)); } finally { endFrame(st); } },
    dispose(rt, o, c, st) { teardown(rt, st); }
  });
  function parseSlingLevels(text) {
    const out = []; let cur = null;
    for (const raw of String(text || '').split('\n')) { const line = raw.replace(/\s+$/, ''); if (/^level\b/i.test(line.trim())) { cur = { name: line.trim().replace(/^level\s*\d*\s*:?\s*/i, '') || 'Level', rows: [] }; out.push(cur); continue; } if (!line.trim()) { if (cur && cur.rows.length) cur = null; continue; } if (!cur) { cur = { name: 'Level ' + (out.length + 1), rows: [] }; out.push(cur); } cur.rows.push(line); }
    return out.filter(l => l.rows.length);
  }
  const MATS = { W: { hp: 5, color: '#c98a4b', mass: 1, score: 500 }, S: { hp: 12, color: '#9aa3ad', mass: 2.4, score: 800 }, G: { hp: 1.6, color: '#9fe3ff', mass: 0.6, score: 300 } };
  function matTex(kind, cracked) {
    const m = MATS[kind] || MATS.W;
    return canvasTex(64, 64, (g) => {
      g.fillStyle = m.color; g.fillRect(0, 0, 64, 64);
      if (kind === 'W') { g.strokeStyle = '#a06a35'; g.lineWidth = 3; for (let y = 8; y < 64; y += 14) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(20, y + 4, 40, y - 4, 64, y + 2); g.stroke(); } }
      if (kind === 'S') { g.fillStyle = '#8a929b'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i * 23) % 64, (i * 37) % 64, 6, 0, Math.PI * 2); g.fill(); } }
      if (kind === 'G') { g.fillStyle = '#ffffffaa'; g.fillRect(8, 6, 8, 40); g.fillRect(22, 6, 4, 22); }
      g.strokeStyle = '#2a1a40'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58);
      if (cracked) { g.strokeStyle = '#2a1a40'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 8); g.lineTo(30, 30); g.lineTo(22, 44); g.lineTo(40, 58); g.moveTo(30, 30); g.lineTo(52, 22); g.stroke(); }
    });
  }
  function grumbleTex(hurt) {
    return canvasTex(128, 128, (g) => {
      g.lineWidth = 6; g.strokeStyle = '#2a1a40'; g.fillStyle = hurt ? '#b98ee0' : '#9a63d6'; g.beginPath(); g.arc(64, 68, 50, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffffff'; for (const x of [46, 82]) { g.beginPath(); g.arc(x, 62, 13, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#2a1a40'; g.beginPath(); g.arc(x + 2, 64, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffffff'; }
      g.lineWidth = 7; g.beginPath(); g.moveTo(32, 40); g.lineTo(58, 48); g.moveTo(96, 40); g.lineTo(70, 48); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.arc(64, 98, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      if (hurt) { g.lineWidth = 4; g.beginPath(); g.moveTo(84, 20); g.lineTo(100, 40); g.lineTo(92, 46); g.stroke(); }
    });
  }
  function boomerTex() {
    return canvasTex(128, 128, (g) => {
      g.lineWidth = 6; g.strokeStyle = '#2a1a40'; g.fillStyle = '#ff8a1f'; g.beginPath(); g.arc(64, 66, 48, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(64, 84, 26, 0, Math.PI); g.fill();
      g.fillStyle = '#3c6cf0'; g.fillRect(18, 40, 92, 16); g.strokeRect(18, 40, 92, 16);
      g.fillStyle = '#ffffff'; for (const x of [48, 80]) { g.beginPath(); g.arc(x, 48, 11, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.fillStyle = '#2a1a40'; for (const x of [51, 83]) { g.beginPath(); g.arc(x, 49, 4, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(64, 76, 12, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    });
  }
  const SX = -14, SY = 3.2;
  function slingSetup(rt, o, c, st) {
    const THREE = T(); arcade(rt, st);
    st.levels = parseSlingLevels(c.levels); if (!st.levels.length) st.levels = parseSlingLevels(SLING_LEVELS);
    st.lv = clamp(store.get('sling:level', 0) | 0, 0, st.levels.length - 1);
    const sky = quad(500, 120, basic({ map: canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, new THREE.Color(c.sky).offsetHSL(0, 0, -0.1).getStyle()); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }), depthWrite: false })); sky.position.set(0, 20, -30); st.g.add(sky);
    const hills = quad(160, 16, basic({ map: canvasTex(512, 128, (g) => { g.fillStyle = '#a6e38f'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(i * 80 + 20, 128, 70, 70 + (i % 3) * 20, 0, Math.PI, 0); g.fill(); } }) })); hills.position.set(0, 6, -20); st.g.add(hills);
    const grass = quad(240, 12, basic({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5ec43b'; g.fillRect(0, 0, 64, 12); g.fillStyle = '#4aa52f'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 10, 4, 6); }) })); grass.material.map.wrapS = THREE.RepeatWrapping; grass.material.map.repeat.set(40, 1); grass.position.set(0, -6, 0.5); st.g.add(grass);
    // the slingshot (a wooden Y)
    const wood = basic({ color: '#7a4a24' }), dark = basic({ color: '#2a1a40' });
    const fork = (x, y, w, h, r) => { const e = quad(w + 0.16, h + 0.16, dark); e.position.set(x, y, 0.9); e.rotation.z = r || 0; const m = quad(w, h, wood); m.position.set(x, y, 0.92); m.rotation.z = r || 0; st.g.add(e, m); };
    fork(SX, 1.2, 0.5, 2.6); fork(SX - 0.5, 2.9, 0.4, 1.4, 0.35); fork(SX + 0.5, 2.9, 0.4, 1.4, -0.35);
    st.bands = [0, 1].map(() => { const m = quad(1, 0.16, basic({ color: '#5a2d14' })); m.position.z = 1.1; st.g.add(m); return m; });
    st.dots = []; for (let i = 0; i < 16; i++) { const d = quad(0.22, 0.22, basic({ color: '#ffffff', opacity: 0.9 })); d.position.z = 2; d.visible = false; st.g.add(d); st.dots.push(d); }
    st.texCache = {}; st.boomerTex = boomerTex(); st.grumbleTex = [grumbleTex(false), grumbleTex(true)];
    st.top = st.ui('k13-top', ''); st.top.append(mk('span', '', ''), mk('span', '', ''), mk('span', '', ''));
    st.hint = st.ui('k13-hint', '👆 Drag back and let go!');
    slingLoad(rt, c, st);
  }
  function slingLoad(rt, c, st) {
    const THREE = T(), CANNON = C();
    if (st.world) { for (const b of st.bodies || []) { if (b.mesh) { st.g.remove(b.mesh); } } }
    if (st.cardEl) { st.cardEl.remove(); st.cardEl = null; }
    const world = st.world = new CANNON.World({ gravity: new CANNON.Vec3(0, -(+c.gravity || 15), 0) }); world.allowSleep = true; world.solver.iterations = 25; world.defaultContactMaterial.friction = 0.6; world.defaultContactMaterial.restitution = 0.08;
    const ground = new CANNON.Body({ mass: 0 }); ground.addShape(new CANNON.Box(new CANNON.Vec3(400, 1, 2))); ground.position.set(0, -1, 0); world.addBody(ground);
    st.bodies = []; st.grumbles = 0; st.score = 0; st.shotsLeft = Math.max(1, +c.shots || 4); st.state = 'aim'; st.ball = null; st.turnT = 0; st.boomUsed = false;
    const L0 = st.levels[st.lv], rows = L0.rows, H = rows.length, X0 = 4;
    let maxX = 10;
    const used = rows.map(r => r.split('').map(() => false));
    const add = (kind, x, y, w, h) => {
      const shape = kind === 'o' ? new CANNON.Sphere(0.45) : new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, 0.5));
      const m = MATS[kind] || { hp: 3, mass: 0.8, score: 5000 }, b = new CANNON.Body({ mass: kind === 'o' ? 0.8 : m.mass * w * h, linearDamping: 0.05, angularDamping: 0.1 }); b.addShape(shape); b.position.set(x, y, 0); b.linearFactor.set(1, 1, 0); b.angularFactor.set(0, 0, 1); b.sleepSpeedLimit = 0.25; b.sleepTimeLimit = 0.6; world.addBody(b);
      b.kind = kind; b.hp = kind === 'o' ? 2.2 : m.hp * Math.max(1, w * h * 0.6); b.maxHp = b.hp; b.w = w; b.h = h;
      const mesh = kind === 'o' ? quad(1.1, 1.1, basic({ map: st.grumbleTex[0] })) : quad(w, h, basic({ map: st.texCache[kind] || (st.texCache[kind] = matTex(kind, false)) }));
      if (kind === 'G') mesh.material.opacity = 0.85; mesh.position.z = 1; st.g.add(mesh); b.mesh = mesh; st.bodies.push(b);
      if (kind === 'o') st.grumbles++;
      b.addEventListener('collide', e => { if (st.settleT > 0) return; const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 2.2) hurt(b, (v - 2.2) * (e.body && e.body.isBall ? 1.6 : 0.8)); });
      maxX = Math.max(maxX, x + w / 2);
    };
    const hurt = (b, d) => { if (b.dead) return; b.hp -= d; if (b.kind === 'o') b.mesh.material.map = st.grumbleTex[b.hp < b.maxHp * 0.6 ? 1 : 0]; else if (b.hp < b.maxHp * 0.5) b.mesh.material.map = st.texCache[b.kind + 'x'] || (st.texCache[b.kind + 'x'] = matTex(b.kind, true)); if (b.hp <= 0) kill(b); };
    const kill = b => { if (b.dead) return; b.dead = true; b.removeMe = true; const p = b.position; burst(st, p.x, p.y, b.kind === 'o' ? '#9a63d6' : (MATS[b.kind] || {}).color || '#fff', b.kind === 'o' ? 16 : 8, 4); if (b.kind === 'o') { st.grumbles--; st.score += 5000; play('pop', 0.9); } else { st.score += (MATS[b.kind] || {}).score || 300; play(b.kind === 'G' ? 'hit' : 'creak', 0.4); } };
    st.hurt = hurt; st.kill = kill;
    for (let r = 0; r < H; r++) {
      const line = rows[r], y = H - 1 - r;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i]; if (used[r][i] || ch === ' ') continue;
        if (ch === '=') { let j = i; while (j < line.length && line[j] === '=') { used[r][j] = true; j++; } add('W', X0 + (i + j) / 2, y + 0.8, j - i, 0.4); continue; }
        if (ch === '|') { let k = r; while (k < H && rows[k][i] === '|') { used[k][i] = true; k++; } const top = H - r, bot = H - k; add('W', X0 + i + 0.5, (top + bot) / 2, 0.45, top - bot); continue; }
        if (MATS[ch]) { add(ch, X0 + i + 0.5, y + 0.5, 1, 1); continue; }
        if (ch === 'o' || ch === 'O') { add('o', X0 + i + 0.5, y + 0.46, 0, 0); continue; }
      }
    }
    st.maxX = maxX; st.settleT = 0.8;
    st.hint.style.display = ''; st.hint.textContent = '👆 Drag back and let go!';
    slingNewBall(rt, c, st);
  }
  function slingNewBall(rt, c, st) {
    const m = quad(1, 1, basic({ map: st.boomerTex })); m.position.set(SX, SY, 1.2); st.g.add(m);
    st.ball = { mesh: m, body: null, x: SX, y: SY }; st.state = 'aim'; st.pull = null; st.boomUsed = false;
  }
  function slingTick(rt, o, c, st, dt) {
    const THREE = T(), CANNON = C();
    const x0 = SX - 6.5, x1 = st.maxX + 4, span = Math.max(22, x1 - x0);
    aimCam(rt, st, (x0 + x1) / 2, 5.5, 15, span);
    // physics, in small steps for steady towers
    if (st.settleT > 0) st.settleT -= dt;
    st.world.step(1 / 120, dt, 6);
    for (const b of st.bodies) { if (b.removeMe) { b.removeMe = false; st.world.removeBody(b); st.g.remove(b.mesh); continue; } if (b.dead) continue; b.mesh.position.set(b.position.x, b.position.y, 1); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)); b.mesh.rotation.z = e.z; if (b.position.y < -6 || Math.abs(b.position.x) > 200) { st.kill(b); } }
    const ball = st.ball;
    const [wx, wy] = ptrWorld(st, st.ptr.nx || 0, st.ptr.ny || 0);
    if (st.state === 'aim' && ball) {
      if (st.ptr.pressed && !st.cardEl) { st.pull = { on: true }; st.hint.style.display = 'none'; }
      if (st.pull && st.ptr.down) {
        let dx = wx - SX, dy = wy - SY; const L2 = Math.hypot(dx, dy), MAX = 3.2; if (L2 > MAX) { dx *= MAX / L2; dy *= MAX / L2; }
        ball.x = SX + dx; ball.y = SY + dy; ball.mesh.position.set(ball.x, ball.y, 1.2);
        // aim dots: where it would fly
        const vx = -dx * (+c.power || 7.5), vy = -dy * (+c.power || 7.5), g = +c.gravity || 15;
        st.dots.forEach((d, i) => { const t = (i + 1) * 0.09; d.position.set(ball.x + vx * t, ball.y + vy * t - 0.5 * g * t * t, 2); d.visible = Math.hypot(dx, dy) > 0.5; d.scale.setScalar(1 - i * 0.04); });
      }
      if (st.pull && st.ptr.released) {
        st.dots.forEach(d => { d.visible = false; });
        const dx = ball.x - SX, dy = ball.y - SY;
        if (Math.hypot(dx, dy) < 0.6) { ball.x = SX; ball.y = SY; ball.mesh.position.set(SX, SY, 1.2); st.pull = null; }
        else {
          const b = new CANNON.Body({ mass: 3, linearDamping: 0.01, angularDamping: 0.2 }); b.addShape(new CANNON.Sphere(0.5)); b.position.set(ball.x, ball.y, 0); b.linearFactor.set(1, 1, 0); b.angularFactor.set(0, 0, 1); b.isBall = true; b.allowSleep = false;
          b.velocity.set(-dx * (+c.power || 7.5), -dy * (+c.power || 7.5), 0); st.world.addBody(b); ball.body = b; st.state = 'fly'; st.turnT = 0; st.shotsLeft--; st.pull = null; play('whoosh', 0.8);
          b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (e.body && e.body.hp !== undefined && v > 1) st.hurt(e.body, v * 0.9); });
        }
      }
      // rubber bands
      const prongs = [[SX - 0.75, 3.5], [SX + 0.75, 3.5]];
      st.bands.forEach((m, i) => { const [px, py] = prongs[i], dx = ball.x - px, dy = ball.y - py, L2 = Math.hypot(dx, dy); m.visible = true; m.scale.x = Math.max(0.01, L2); m.position.set(px + dx / 2, py + dy / 2, i ? 1.3 : 1.1); m.rotation.z = Math.atan2(dy, dx); });
    } else st.bands.forEach(m => { m.visible = false; });
    if (st.state === 'fly' && ball && ball.body) {
      const b = ball.body; st.turnT += dt; ball.mesh.position.set(b.position.x, b.position.y, 1.2); ball.mesh.rotation.z -= b.velocity.x * dt * 0.8;
      // tap again while flying: BOOM!
      if (st.ptr.pressed && !st.boomUsed && st.turnT > 0.15) { st.boomUsed = true; const p = b.position; burst(st, p.x, p.y, '#ff7a1a', 26, 9); burst(st, p.x, p.y, '#ffd23f', 18, 7); play('boom', 1); rt.shakeAmt = 0.4; rt.shakeDur = rt.shakeT = 0.35;
        for (const q of st.bodies) { if (q.dead) continue; const dx = q.position.x - p.x, dy = q.position.y - p.y, d = Math.hypot(dx, dy); if (d < 3.6) { const f = (1 - d / 3.6) * 14; q.wakeUp(); q.velocity.x += dx / (d || 1) * f; q.velocity.y += dy / (d || 1) * f + 2; st.hurt(q, (1 - d / 3.6) * 7); } }
        st.world.removeBody(b); st.g.remove(ball.mesh); st.state = 'wait'; st.turnT = 0; }
      else { const slow = b.velocity.length() < 0.4; st.stillT = slow ? (st.stillT || 0) + dt : 0; if (st.stillT > 1 || st.turnT > 8 || b.position.y < -5 || b.position.x > st.maxX + 30 || b.position.x < SX - 25) { st.world.removeBody(b); st.g.remove(ball.mesh); st.state = 'wait'; st.turnT = 0; } }
    }
    if (st.state === 'wait') {
      st.turnT += dt; const moving = st.bodies.some(q => !q.dead && q.velocity.length() > 0.6);
      if (st.turnT > 1.2 && (!moving || st.turnT > 4)) {
        if (st.grumbles <= 0) slingEnd(rt, c, st, true);
        else if (st.shotsLeft <= 0) slingEnd(rt, c, st, false);
        else slingNewBall(rt, c, st);
      }
    }
    if (st.state === 'aim' && st.grumbles <= 0 && st.settleT <= 0) slingEnd(rt, c, st, true);
    const t = st.top.children; t[0].textContent = '⭐ ' + st.score; t[1].textContent = st.levels[st.lv].name; t[2].textContent = '🟠'.repeat(Math.max(0, st.shotsLeft + (st.state === 'aim' ? 1 : 0)));
    partsTick(st, dt);
  }
  function slingEnd(rt, c, st, won) {
    if (st.state === 'end') return; st.state = 'end';
    if (st.ball && st.ball.mesh && st.ball.mesh.parent && !st.ball.body) { st.g.remove(st.ball.mesh); st.shotsLeft++; }
    if (won) { st.score += st.shotsLeft * 10000; play('win', 0.7); } else play('lose', 0.6);
    const stars = won ? 1 + (st.shotsLeft >= 1 ? 1 : 0) + (st.shotsLeft >= 2 ? 1 : 0) : 0, last = st.lv >= st.levels.length - 1;
    if (rt.vm) rt.vm.broadcast(won ? 'level won' : 'level lost');
    const btns = won ? [[last ? '↺ Play again' : '▶ Next level', () => { st.lv = last ? 0 : st.lv + 1; store.set('sling:level', st.lv); slingLoad(rt, c, st); }], ['↺ Retry', () => slingLoad(rt, c, st), true]] : [['↺ Try again', () => slingLoad(rt, c, st)]];
    setTimeout(() => card(rt, st, won ? (last ? 'You beat every level! 🏆' : 'Level cleared!') : 'Out of shots!', [won ? mk('div', 'stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)) : mk('div', '', 'Some Grumbles are still grumbling…'), row('Score', String(st.score))], btns), 400);
  }

  /* =====================================================================
   * CUBE DASH: you're a cube that never stops. Tap or hold to jump over spikes. Don't hit walls!
   * Level picture (edit it in the Inspector): # block  ^ spike  v ceiling spike  = half block  p jump pad  o jump ring
   * The bottom line sits on the floor. You run from left to right.
   * ===================================================================== */
  const DASH_LEVEL = [
    ' ',
    ' ',
    ' ',
    '                                                                                                                                                     o                                                                                           o',
    '                                                                          ###                                          #####                                                     ###                  #####',
    '              ^       ^       ##       ^^       ##^^       ^^^       ###  ###^^     === ^      ^^       p ^^^^       ^^^^   ^^^^^      ^^^       ^^^^^^^^^       ##^^       ###  ###^^     ^^       ^^^^   ^^^^^      p ^^^^       ^^^       ^^^^^^^^^       ^'
  ].join('\n');
  K.def('CubeDash', {
    label: 'Cube Dash (rhythm jumper)', cat: '2D Games', icon: '🟧', color: '#ff7a1a',
    desc: 'A dash game: your cube runs by itself. Tap, click or press Space (hold to keep jumping) to jump over spikes and onto blocks. Draw your own levels with letters in the Inspector.',
    defaults: { speed: 10.4, jump: 20.5, gravity: 84, level: DASH_LEVEL, cube: '#ff9d2e', bg: '#3b2fc9' },
    fields: [{ k: 'speed', label: 'Speed (blocks per second)', type: 'number', step: 0.1 }, { k: 'jump', label: 'Jump strength', type: 'number', step: 0.1 }, { k: 'gravity', label: 'Gravity', type: 'number', step: 1 }, { k: 'cube', label: 'Cube colour', type: 'color' }, { k: 'bg', label: 'Background colour', type: 'color' },
      { k: 'level', label: 'Level (# block, ^ spike, v ceiling spike, = half block, p pad, o jump ring)', type: 'textarea' }],
    init(rt, o, c, st) { css(); dashSetup(rt, o, c, st); },
    update(rt, o, c, st, dt) { try { dashTick(rt, o, c, st, Math.min(dt, 0.05)); } finally { endFrame(st); } },
    dispose(rt, o, c, st) { teardown(rt, st); }
  });
  /** turn a level picture into cells: {x, y, k} (y = 0 is the row on the floor) */
  function parseDash(text) {
    const rows = String(text || '').split('\n').map(r => r.replace(/\s+$/, '')); while (rows.length && !rows[0].trim()) rows.shift(); while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
    const H = rows.length, cells = []; let len = 0;
    rows.forEach((r, ri) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if ('#^v=po'.includes(k)) { cells.push({ x: i, y: H - 1 - ri, k }); len = Math.max(len, i + 1); } } });
    return { cells, len: Math.max(len, 20) };
  }
  K13.parseDash = parseDash;
  /** one physics step for the cube (shared with the level checker). s: {x, y, vy, grounded, dead, done}; in: {hold, press} */
  function dashStep(s, lvl, P, inp, dt) {
    if (s.dead || s.done) return;
    s.x += P.speed * dt;
    if (inp.hold && s.grounded) { s.vy = P.jump; s.grounded = false; s.jumped = true; }
    s.vy -= P.gravity * dt; if (s.vy < -40) s.vy = -40;
    const py = s.y; s.y += s.vy * dt;
    const L2 = s.x + 0.04, R2 = s.x + 0.96; let ground = 0, landed = false;
    for (const c of lvl.near(s.x)) {
      if (c.k === '#' || c.k === '=') {
        const top = c.y + (c.k === '=' ? 0.5 : 1), bot = c.y, cl = c.x, cr = c.x + 1;
        if (R2 <= cl || L2 >= cr) continue;
        if (py >= top - 0.06 && s.y <= top && s.vy <= 0) { s.y = top; s.vy = 0; landed = true; continue; }
        if (s.y < top - 0.06 && s.y + 1 > bot + 0.08) { s.dead = 'wall'; return; }
      } else if (c.k === '^' || c.k === 'v') {
        const bx0 = c.x + 0.3, bx1 = c.x + 0.7, by0 = c.k === '^' ? c.y : c.y + 0.45, by1 = c.k === '^' ? c.y + 0.55 : c.y + 1;
        if (s.x + 0.15 < bx1 && s.x + 0.85 > bx0 && s.y + 0.15 < by1 && s.y + 0.85 > by0) { s.dead = 'spike'; return; }
      } else if (c.k === 'p') {
        if (s.x + 0.9 > c.x + 0.1 && s.x + 0.1 < c.x + 0.9 && s.y < c.y + 0.3 && s.y + 1 > c.y && !s.padT) { s.vy = P.jump * 1.38; s.grounded = false; s.padT = 0.2; s.jumped = true; }
      } else if (c.k === 'o') {
        const dx = s.x + 0.5 - (c.x + 0.5), dy = s.y + 0.5 - (c.y + 0.5);
        if (dx * dx + dy * dy < 0.9 && inp.press && !s.grounded && s.orbUsed !== c) { s.vy = P.jump * 1.05; s.orbUsed = c; s.jumped = true; }
      }
    }
    if (s.padT) s.padT = Math.max(0, s.padT - dt);
    if (s.y <= ground) { s.y = ground; if (s.vy < 0) s.vy = 0; landed = true; }
    s.grounded = landed;
    if (s.x > lvl.len + 6) s.done = true;
  }
  K13.dashStep = dashStep;
  function dashLevel(text) {
    const p = parseDash(text), buckets = new Map();
    for (const c of p.cells) { for (const b of [Math.floor(c.x / 4)]) { if (!buckets.has(b)) buckets.set(b, []); buckets.get(b).push(c); } }
    p.near = x => { const b = Math.floor(x / 4), out = []; for (let i = b - 1; i <= b + 1; i++) { const l = buckets.get(i); if (l) out.push(...l); } return out; };
    return p;
  }
  K13.dashLevel = dashLevel;
  function dashSetup(rt, o, c, st) {
    const THREE = T(); arcade(rt, st);
    st.lvl = dashLevel(c.level); st.attempt = 0; st.best = store.get('dash:best', 0);
    // background: a big colour wash with soft squares, and the floor
    const bgTex = canvasTex(256, 256, (g) => { const base = new THREE.Color(c.bg); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, base.clone().offsetHSL(0.03, 0, 0.08).getStyle()); gr.addColorStop(1, base.clone().offsetHSL(-0.03, 0, -0.12).getStyle()); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffffff18'; g.lineWidth = 6; for (let i = 0; i < 6; i++) g.strokeRect(10 + i * 41, 20 + (i % 3) * 70, 60, 60); });
    bgTex.wrapS = THREE.RepeatWrapping; bgTex.repeat.set(3, 1); st.bg = quad(90, 40, basic({ map: bgTex, depthWrite: false })); st.bg.position.z = -10; st.g.add(st.bg); st.bgTex = bgTex;
    const floorTex = canvasTex(64, 64, (g) => { const base = new THREE.Color(c.bg).offsetHSL(0, 0, -0.18); g.fillStyle = base.getStyle(); g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ffffff44'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 4); });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(st.lvl.len + 80, 6); st.floor = quad(st.lvl.len + 80, 6, basic({ map: floorTex })); st.floor.position.set((st.lvl.len + 80) / 2 - 20, -3, 0.5); st.g.add(st.floor);
    // level pieces
    const blockTex = canvasTex(64, 64, (g) => { g.fillStyle = '#10102a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.strokeRect(14, 14, 36, 36); });
    const spikeTex = canvasTex(64, 64, (g) => { g.fillStyle = '#10102a'; g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(4, 62); g.lineTo(32, 6); g.lineTo(60, 62); g.closePath(); g.fill(); g.stroke(); });
    const padTex = canvasTex(64, 32, (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(32, 28, 28, 12, 0, Math.PI, 0); g.fill(); });
    const orbTex = canvasTex(64, 64, (g) => { g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#ffd23f88'; g.beginPath(); g.arc(32, 32, 14, 0, Math.PI * 2); g.fill(); });
    const mats = { '#': basic({ map: blockTex }), '=': basic({ map: blockTex }), '^': basic({ map: spikeTex }), v: basic({ map: spikeTex }), p: basic({ map: padTex }), o: basic({ map: orbTex }) };
    for (const cl of st.lvl.cells) {
      let m;
      if (cl.k === '=') { m = quad(1, 0.5, mats['=']); m.position.set(cl.x + 0.5, cl.y + 0.25, 1); }
      else if (cl.k === 'p') { m = quad(1, 0.4, mats.p); m.position.set(cl.x + 0.5, cl.y + 0.2, 1); }
      else { m = quad(1, 1, mats[cl.k]); m.position.set(cl.x + 0.5, cl.y + 0.5, 1); if (cl.k === 'v') m.rotation.z = Math.PI; if (cl.k === 'o') st.orbs = (st.orbs || []).concat(m); }
      st.g.add(m);
    }
    // the finish line
    const fin = quad(1.2, 40, basic({ map: canvasTex(16, 16, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#10102a'; g.fillRect(i * 4, j * 4, 4, 4); } }) })); fin.material.map.magFilter = THREE.NearestFilter; fin.material.map.wrapT = THREE.RepeatWrapping; fin.material.map.repeat.set(1, 30); fin.position.set(st.lvl.len + 4, 17, 0.8); st.g.add(fin);
    // the cube
    st.cubeTex = canvasTex(64, 64, (g) => { g.fillStyle = c.cube; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#10102a'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#ffe9a8'; g.fillRect(14, 14, 36, 36); g.strokeRect(14, 14, 36, 36); g.fillStyle = '#10102a'; g.fillRect(20, 22, 8, 10); g.fillRect(36, 22, 8, 10); g.fillRect(22, 38, 20, 5); });
    st.cube = quad(1, 1, basic({ map: st.cubeTex })); st.cube.position.z = 2; st.g.add(st.cube);
    st.trail = []; for (let i = 0; i < 8; i++) { const t = quad(0.5, 0.5, basic({ color: c.cube, opacity: 0.0 })); t.position.z = 1.5; st.g.add(t); st.trail.push(t); }
    st.bar = st.ui('k13-bar', mk('i')); st.top = st.ui('k13-top', ''); st.top.append(mk('span', '', ''), mk('span', '', ''));
    st.hint = st.ui('k13-hint', '👆 Tap to jump · hold to keep jumping');
    dashReset(rt, c, st);
  }
  function dashReset(rt, c, st) {
    st.s = { x: -6, y: 0, vy: 0, grounded: true, rot: 0 }; st.attempt++; st.deadT = 0; st.state = 'run'; st.camY = 4.5; st.acc = 0;
    if (st.cardEl) { st.cardEl.remove(); st.cardEl = null; }
    st.cube.visible = true;
  }
  function dashTick(rt, o, c, st, dt) {
    const P = { speed: +c.speed || 10.4, jump: +c.jump || 20.5, gravity: +c.gravity || 84 }, s = st.s;
    if (st.state === 'run') {
      const inp = { hold: holding(rt, st), press: tapped(rt, st) || holding(rt, st) };
      if (inp.hold && st.hint.style.display !== 'none' && s.x > -4) st.hint.style.display = 'none';
      st.acc += dt; while (st.acc >= 1 / 240) { st.acc -= 1 / 240; dashStep(s, st.lvl, P, inp, 1 / 240); if (s.dead || s.done) break; }
      // spin while flying, snap flat when landing
      if (!s.grounded) s.rot -= dt * Math.PI / (2 * P.jump / P.gravity) ; else s.rot = Math.round(s.rot / (Math.PI / 2)) * (Math.PI / 2);
      if (s.dead) { st.state = 'dead'; st.deadT = 0; play('hit', 0.9); burst(st, s.x + 0.5, s.y + 0.5, c.cube, 22, 8); st.cube.visible = false; rt.shakeAmt = 0.3; rt.shakeDur = rt.shakeT = 0.3; const pct = clamp(Math.floor(s.x / st.lvl.len * 100), 0, 100); if (pct > st.best) { st.best = pct; store.set('dash:best', pct); } }
      if (s.done) { st.state = 'won'; play('win', 0.8); burst(st, s.x, s.y + 1, '#ffd23f', 30, 9); store.set('dash:best', 100); st.best = 100; if (rt.vm) rt.vm.broadcast('level won'); card(rt, st, 'Level complete! 🎉', [row('Attempts', String(st.attempt))], [['↺ Play again', () => { st.attempt = 0; dashReset(rt, c, st); }]]); }
    } else if (st.state === 'dead') { st.deadT += dt; if (st.deadT > 0.75) dashReset(rt, c, st); }
    const cx = s.x + 7; st.camY = lerp(st.camY, Math.max(4.5, s.y + 1.5), Math.min(1, dt * 3));
    aimCam(rt, st, cx, st.camY, 13, 22);
    st.cube.position.set(s.x + 0.5, s.y + 0.5, 2); st.cube.rotation.z = s.rot;
    st.bg.position.set(cx, st.camY, -10); st.bgTex.offset.x = cx * 0.004;
    st.trail.forEach((t, i) => { if (st.state !== 'run') { t.material.opacity = 0; return; } t.position.set(s.x + 0.5 - (i + 1) * 0.35, s.y + 0.5 - (s.grounded ? 0.25 : 0), 1.5); t.material.opacity = 0.35 * (1 - i / st.trail.length); t.scale.setScalar(1 - i * 0.09); });
    for (const m of st.orbs || []) m.rotation.z += dt * 3;
    const pct = clamp(Math.floor(s.x / st.lvl.len * 100), 0, 100); st.bar.firstChild.style.width = pct + '%';
    st.top.children[0].textContent = 'Attempt ' + st.attempt; st.top.children[1].textContent = 'Best ' + st.best + '%';
    partsTick(st, dt);
  }

  /* =====================================================================
   * CUSTOM CURSOR: your own mouse pointer pictures
   * ===================================================================== */
  K.def('CustomCursor', {
    label: 'Custom cursor (mouse pointer)', cat: 'UI', icon: '🖱️', color: '#a98bff',
    desc: 'Use your own pictures as the mouse pointer: a normal one, one for hovering over buttons, and one while the mouse is pressed. Upload PNG, GIF, SVG or .cur files.',
    defaults: { picture: '', hover: '', press: '', size: 40, hotX: 0, hotY: 0, big: false },
    fields: [{ k: 'picture', label: 'Cursor picture', type: 'picture' }, { k: 'hover', label: 'Over buttons (optional)', type: 'picture' }, { k: 'press', label: 'While pressed (optional)', type: 'picture' },
      { k: 'size', label: 'Size (pixels)', type: 'number', step: 2, min: 8 }, { k: 'hotX', label: 'Click point across (0 = left, 1 = right)', type: 'number', step: 0.05, min: 0, max: 1 }, { k: 'hotY', label: 'Click point down (0 = top, 1 = bottom)', type: 'number', step: 0.05, min: 0, max: 1 },
      { k: 'big', label: 'Huge cursor', type: 'bool', text: 'Draw it as a picture that follows the mouse (for cursors bigger than 128 pixels or animated GIFs)' }],
    init(rt, o, c, st) { cursorSetup(rt, c, st); },
    dispose(rt, o, c, st) { cursorOff(rt, st); }
  });
  /** shrink a picture to the cursor size (browsers only allow small cursors) */
  function cursorImage(url, size) {
    return new Promise(res => {
      if (!url) return res(null);
      if (/^data:image\/(x-icon|vnd\.microsoft\.icon)|\.cur($|\?)/i.test(url)) return res(url);
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => { try { const s = Math.max(8, Math.min(128, size | 0)), cv = document.createElement('canvas'); cv.width = s; cv.height = s; const g = cv.getContext('2d'), k = Math.min(s / img.width, s / img.height); g.drawImage(img, (s - img.width * k) / 2, (s - img.height * k) / 2, img.width * k, img.height * k); res(cv.toDataURL('image/png')); } catch (e) { res(url); } };
      img.onerror = () => res(null); img.src = url;
    });
  }
  K13.cursorImage = cursorImage;
  async function cursorSetup(rt, c, st) {
    const root2 = rt.container || document.body, id = 'k13c' + Math.random().toString(36).slice(2, 8), size = Math.max(8, Math.min(c.big ? 512 : 128, +c.size || 40));
    st.id = id; root2.classList.add(id);
    const urls = { n: picURL(rt, c.picture), h: picURL(rt, c.hover), p: picURL(rt, c.press) };
    if (!urls.n) return;
    const hx = Math.round(clamp(+c.hotX || 0, 0, 1) * Math.min(size, 128)), hy = Math.round(clamp(+c.hotY || 0, 0, 1) * Math.min(size, 128));
    const down = () => root2.classList.add('k13-down'), up = () => root2.classList.remove('k13-down');
    root2.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up, true); st.off = [() => root2.removeEventListener('pointerdown', down, true), () => window.removeEventListener('pointerup', up, true)];
    if (c.big) {
      // a picture that follows the mouse (any size, animated GIFs too)
      const img = mk('img', ''); img.src = urls.n; img.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;pointer-events:none;z-index:99999;object-fit:contain;transform:translate(-9999px,-9999px)`; document.body.appendChild(img); st.img = img;
      const move = e => { const locked = !!document.pointerLockElement; img.style.display = locked ? 'none' : ''; img.style.transform = `translate(${e.clientX - clamp(+c.hotX || 0, 0, 1) * size}px,${e.clientY - clamp(+c.hotY || 0, 0, 1) * size}px)`; const over = e.target && e.target.closest && e.target.closest('button,a,[role=button],select,input'); img.src = (root2.classList.contains('k13-down') && urls.p) || (over && urls.h) || urls.n; };
      window.addEventListener('pointermove', move, true); st.off.push(() => window.removeEventListener('pointermove', move, true));
      const s2 = document.createElement('style'); s2.textContent = `.${id},.${id} *{cursor:none!important}`; document.head.appendChild(s2); st.style = s2; return;
    }
    const [n, h, p] = await Promise.all([cursorImage(urls.n, size), cursorImage(urls.h, size), cursorImage(urls.p, size)]);
    if (!n || !st.id) return;
    const cur = (u, fb) => `url("${u}") ${hx} ${hy}, ${fb}`;
    const s2 = document.createElement('style');
    s2.textContent = `.${id},.${id} *{cursor:${cur(n, 'auto')}!important}` + (h ? `.${id} button,.${id} a,.${id} [role=button],.${id} select,.${id} input[type=range]{cursor:${cur(h, 'pointer')}!important}` : '') + (p ? `.${id}.k13-down,.${id}.k13-down *{cursor:${cur(p, 'auto')}!important}` : '');
    document.head.appendChild(s2); st.style = s2;
  }
  function cursorOff(rt, st) { const root2 = rt.container || document.body; if (st.id) root2.classList.remove(st.id, 'k13-down'); st.id = null; if (st.style) st.style.remove(); if (st.img) st.img.remove(); for (const f of st.off || []) f(); }

  /* =====================================================================
   * STARTERS: use the Bubble Post systems in your own small world
   * ===================================================================== */
  /** the highest solid thing under a point (roofs, helipads, the ground) */
  function groundRay(rt, x, z) {
    const CANNON = C(); let best = -2;
    if (!rt.world) return 0;
    rt.world.raycastAll(new CANNON.Vec3(x, 300, z), new CANNON.Vec3(x, -60, z), { skipBackfaces: true }, r => { const b = r.body; if (!b || b.type !== CANNON.Body.STATIC || b.collisionResponse === false) return; if (b.rto && (b.rto.isPlayer || (b.rto.kitEntries || []).some(e => /Copter|Plane|Boat|Cannon|Rocket|Balloon|Vehicle/.test(e.c.type)))) return; if (r.hitPointWorld.y > best) best = r.hitPointWorld.y; });
    return best;
  }
  K13.groundRay = groundRay;
  K.def('StarterWorld', {
    label: 'Starter world (Bubble Post systems)', cat: 'World', icon: '🧰', color: '#3ddc84',
    desc: 'Lets the Bubble Post parts work in your own small world: the little courier (Isle Courier), deliveries (Isle Jobs + Delivery place objects), helicopters, cannons, planes and explosions. Put it on one object in the scene.',
    defaults: {},
    fields: [],
    init(rt, o, c, st) {
      const K8 = Fizz.Kit12J; if (!K8) return; st.K8 = K8;
      K8.heightOverride = (x, z) => groundRay(rt, x, z);
      setTimeout(() => { if (rt.world) collectPlaces(rt, K8); }, 0);
    },
    dispose(rt, o, c, st) { const K8 = st.K8; if (!K8) return; K8.heightOverride = null; if (K8.setPlaces) K8.setPlaces(null); K8.hqSpawn = null; }
  });
  function collectPlaces(rt, K8) {
    const list = [];
    for (const o of rt.objects) { const e = K.entry(o, 'DeliveryPlace'); if (!e) continue; const p = o.node.getWorldPosition(new (T().Vector3)()); list.push({ name: e.c.name || o.name, icon: e.c.icon || '📦', x: p.x, z: p.z, area: e.c.depot ? 'Depot' : 'Town', depot: !!e.c.depot }); }
    if (!list.length) return;
    list.sort((a, b) => (b.depot ? 1 : 0) - (a.depot ? 1 : 0));
    if (K8.setPlaces) K8.setPlaces(list);
    const d = list[0]; K8.hqSpawn = [d.x - 2, groundRay(rt, d.x - 2, d.z) + 1.6, d.z + 2];
  }
  /* Bubble Post parts in any project: if a game uses them but has no islands world and no Starter world, act as if it had a Starter world */
  K.hook('pre', rt => {
    if (rt._k13auto !== undefined) return;
    rt._k13auto = false;
    const K8 = Fizz.Kit12J; if (!K8 || !rt.objects) return;
    let isle = false;
    for (const o of rt.objects) for (const e of (o.kitEntries || [])) { const ty = e.c && e.c.type; if (ty === 'IsleWorld' || ty === 'StarterWorld') return; if (/^Isle|^DeliveryPlace$/.test(ty)) isle = true; }
    if (!isle) return;
    rt._k13auto = true; K8.heightOverride = (x, z) => groundRay(rt, x, z); collectPlaces(rt, K8);
  });
  K.hook('dispose', rt => { const K8 = Fizz.Kit12J; if (rt._k13auto && K8) { K8.heightOverride = null; if (K8.setPlaces) K8.setPlaces(null); K8.hqSpawn = null; } });
  K.def('DeliveryPlace', {
    label: 'Delivery place', cat: 'World', icon: '📮', color: '#ffd23f',
    desc: 'A place parcels can be delivered to (with Isle Jobs and a Starter world). Tick "Depot" on one of them: that is where parcels are picked up and where you start.',
    defaults: { name: '', icon: '📦', depot: false, sign: true },
    fields: [{ k: 'name', label: 'Name (blank = object name)', type: 'text' }, { k: 'icon', label: 'Icon', type: 'text' }, { k: 'depot', label: 'Depot', type: 'bool', text: 'Parcels start here (and so do you)' }, { k: 'sign', label: 'Sign', type: 'bool', text: 'Show a floating name sign' }],
    init(rt, o, c, st) {
      if (c.sign === false) return; const THREE = T(), name = (c.icon || '') + ' ' + (c.name || o.name);
      const tex = canvasTex(512, 128, (g) => { g.fillStyle = c.depot ? '#25b5a5' : '#2a1a40'; rr(g, 6, 6, 500, 116, 36); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#ffffff'; g.font = '400 54px "Lilita One", Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name.trim().slice(0, 22), 256, 68); });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); sp.scale.set(4.6, 1.15, 1); const p = o.node.getWorldPosition(new THREE.Vector3()); sp.position.set(p.x, p.y + 4.2, p.z); sp.raycast = () => {}; rt.scene.add(sp); st.sp = sp;
    },
    dispose(rt, o, c, st) { if (st.sp) { rt.scene.remove(st.sp); st.sp.material.map.dispose(); } }
  });
  K.def('Boom', {
    label: 'Explosive (boom!)', cat: 'Gameplay', icon: '💥', color: '#ff5a5a',
    desc: 'Blows up with a big cartoon explosion: when something hits it hard, when you touch it, or after some seconds. Knocks people over (ragdolls!) and throws things around. Comes back after a while.',
    defaults: { when: 'hit', radius: 8, power: 16, seconds: 3, respawn: 20 },
    fields: [{ k: 'when', label: 'Explodes', type: 'select', options: [['hit', 'When hit hard'], ['touch', 'When touched'], ['timer', 'After some seconds'], ['start', 'Straight away (for effects)']] }, { k: 'radius', label: 'Blast size (m)', type: 'number', step: 0.5 }, { k: 'power', label: 'Push power', type: 'number', step: 1 }, { k: 'seconds', label: 'Seconds (for "after some seconds")', type: 'number', step: 0.5 }, { k: 'respawn', label: 'Comes back after (seconds, 0 = never)', type: 'number', step: 1 }],
    init(rt, o, c, st) {
      st.t = 0; st.home = o.node.position.clone();
      if (o.body && (c.when === 'hit' || c.when === 'touch')) o.body.addEventListener('collide', e => { if (st.gone || rt.time < 1) return; const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), other = e.body && e.body.rto; if (c.when === 'touch' ? (other && other.isPlayer) || v > 2 : v > 6.5) st.go = true; });
      if (c.when === 'start') st.go = true;
    },
    update(rt, o, c, st, dt) {
      st.t += dt;
      if (!st.gone && c.when === 'timer' && st.t > (+c.seconds || 3)) st.go = true;
      if (!st.gone && c.when === 'touch' && rt.player) { const a = o.node.getWorldPosition(new (T().Vector3)()), b = rt.player.node.getWorldPosition(new (T().Vector3)()); if (a.distanceTo(b) < 1.6) st.go = true; }
      if (st.go && !st.gone) { st.go = false; explode(rt, o, c, st); }
      if (st.gone && +c.respawn > 0 && rt.time > st.backAt) { st.gone = false; st.t = 0; o.node.visible = true; if (o.body) { o.body.position.set(st.home.x, st.home.y, st.home.z); o.body.velocity.set(0, 0, 0); o.body.angularVelocity.set(0, 0, 0); o.body.quaternion.set(0, 0, 0, 1); if (!o.bodyInWorld) { rt.world.addBody(o.body); o.bodyInWorld = true; } } else o.node.position.copy(st.home); }
    }
  });
  function explode(rt, o, c, st) {
    const THREE = T(), p = o.node.getWorldPosition(new THREE.Vector3()), R = +c.radius || 8, K8 = Fizz.Kit12J;
    st.gone = true; st.backAt = rt.time + (+c.respawn || 0); o.node.visible = false; if (o.body && o.bodyInWorld !== false) { try { rt.world.removeBody(o.body); } catch (e) { /* */ } o.bodyInWorld = false; }
    if (K8 && K8.boom && rt.c12 && rt.c12.me) K8.boom(rt, p.x, p.y, p.z, R, true);
    else { rt.burst(p, 'boom'); rt.burst(p, 'smoke'); play('boom', 1); rt.shakeAmt = 0.5; rt.shakeDur = rt.shakeT = 0.4; if (rt.player && rt.player.body) { const q = rt.player.node.getWorldPosition(new THREE.Vector3()), d = q.distanceTo(p); if (d < R) { const f = (1 - d / R) * (+c.power || 16), dir = q.clone().sub(p).normalize(); rt.player.body.velocity.set(dir.x * f, Math.abs(dir.y) * f + f * 0.6, dir.z * f); } } }
    // throw nearby things around
    for (const b of rt.world.bodies) { if (b.type !== 1 || b === o.body) continue; const dx = b.position.x - p.x, dy = b.position.y - p.y + 0.5, dz = b.position.z - p.z, d = Math.hypot(dx, dy, dz); if (d > R * 1.3 || d < 1e-3) continue; const f = (1 - d / (R * 1.3)) * (+c.power || 16); b.wakeUp && b.wakeUp(); b.velocity.x += dx / d * f; b.velocity.y += Math.abs(dy) / d * f + f * 0.5; b.velocity.z += dz / d * f; }
    // set off other explosives nearby (chain reactions!)
    for (const q of rt.objects) { if (q === o) continue; const e = K.entry(q, 'Boom'); if (!e || e.st.gone) continue; const qp = q.node.getWorldPosition(new THREE.Vector3()); if (qp.distanceTo(p) < R * 0.8) setTimeout(() => { e.st.go = true; }, 120 + Math.random() * 200); }
  }
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit13', fn: FizzKit13Module });
FizzKit13Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
