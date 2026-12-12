/*!
 * Fizz Studio — kit 14 (part A): new game systems, every one controllable from code.
 *  - Explosions, comic pops and ragdolls that work in ANY game (not just Bubble Post)
 *  - Code control for parts that had none: Boom, Custom cursor, the 2D games, Chaos Monkeys, and setComponent for every part
 *  - Accessories: 30 hats, glasses, capes, wings… for any object or character
 *  - Destructible buildings that crumble into pieces, with a destruction score
 *  - Perspective grabbing (things get bigger or smaller by how you hold them) and pressure plates
 *  - Tiny planets with their own gravity, and a player that walks all the way round them
 *  - Parkour: vault, wall run, wall jump, ledge grab, slide, momentum
 * New components never change old games: they only run when you add them.
 */
(function (root) {
'use strict';
function FizzKit14aModule(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang; if (!K || !K.def) return;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K14 = Fizz.Kit14 = Fizz.Kit14 || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const play = (n, v) => { try { Fizz.Audio.play(n, v === undefined ? 1 : v); } catch (e) { /* */ } };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const S = rt => rt.k14 || (rt.k14 = { fx: [], debris: [], score: 0, abilities: new Set(), recipes: [], knock: null, ghosts: [] });
  const wpos = o => o.node.getWorldPosition(new (T().Vector3)());
  const picURL = (rt, v) => {
    if (!v) return ''; v = String(v);
    if (v.startsWith('builtin:')) return Fizz.Library && Fizz.Library.spriteURL ? Fizz.Library.spriteURL(v.slice(8)) : '';
    if (/^(data:|https?:|blob:|fizz:)/.test(v)) return v;
    const as = (rt.project && rt.project.assets) || [];
    const a = as.find(x => x.id === v) || as.find(x => L.sameText ? L.sameText(x.name || '', v) : (x.name || '').toLowerCase() === v.toLowerCase()) || as.find(x => (x.name || '').replace(/\.\w+$/, '').toLowerCase() === v.toLowerCase());
    return a ? a.data || a.url || '' : '';
  };
  const vecArgs = (a, i) => (a[i] instanceof L.Vec ? { x: a[i].x, y: a[i].y, z: a[i].z, used: 1 } : (a.length >= i + 3 && !isNaN(+a[i]) && !isNaN(+a[i + 1]) && !isNaN(+a[i + 2])) ? { x: +a[i], y: +a[i + 1], z: +a[i + 2], used: 3 } : null);
  Object.assign(K14, { T, C, clamp, lerp, play, pick, S, wpos, picURL, vecArgs });

  /* =====================================================================
   * DOCS: new commands show in the code editor's help, autocomplete and cheat sheet
   * ===================================================================== */
  K14.docs = function (cat) { try { if (Fizz.Docs && Fizz.Docs.addCategory) Fizz.Docs.addCategory(cat); } catch (e) { console.error(e); } };
  const Cm = (name, syntax, desc, example, extra) => Object.assign({ name, syntax, desc, example, kind: 'command' }, extra || {});
  const Fn = (name, syntax, desc, example, returns) => ({ name, syntax, desc, example, kind: 'function', returns });
  K14.Cm = Cm; K14.Fn = Fn;

  /* =====================================================================
   * EFFECTS: comic pops ("KABOOM!"), flashes, debris; updated every frame
   * ===================================================================== */
  const POP_COLORS = [['#ffd23f', '#ff4f5a'], ['#ffffff', '#2f8cff'], ['#ff9d2e', '#7b2cbf'], ['#9bf6ff', '#ff006e'], ['#caffbf', '#2a1a40']];
  function popTexture(text, colors) {
    const THREE = T(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    const [fill, edge] = colors || pick(POP_COLORS);
    g.translate(256, 128); g.beginPath(); const spikes = 14;
    for (let i = 0; i < spikes * 2; i++) { const a = i / (spikes * 2) * Math.PI * 2, r = i % 2 ? 78 : 122; g.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r); }
    g.closePath(); g.fillStyle = edge; g.fill(); g.lineWidth = 10; g.strokeStyle = '#1b1022'; g.stroke();
    g.font = '900 92px "Lilita One", Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.rotate(-0.08); g.lineWidth = 16; g.strokeStyle = '#1b1022'; g.strokeText(text, 0, 6); g.fillStyle = fill; g.fillText(text, 0, 6);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  K14.comicPop = function (rt, text, x, y, z, size) {
    const THREE = T(); if (!rt.scene) return;
    const mat = new THREE.SpriteMaterial({ map: popTexture(String(text || 'POW!').slice(0, 14)), transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); sp.renderOrder = 999; sp.raycast = () => {};
    const s = (+size || 1) * 2.6; sp.scale.set(0.01, 0.01, 1); rt.scene.add(sp);
    S(rt).fx.push({ kind: 'pop', obj: sp, t: 0, life: 1.1, s, spin: (Math.random() - 0.5) * 0.4 });
  };
  function flash(rt, x, y, z, r) {
    const THREE = T(); if (!rt.scene) return;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.85, depthWrite: false }));
    ball.position.set(x, y, z); ball.raycast = () => {}; rt.scene.add(ball);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.2, z); ring.raycast = () => {}; rt.scene.add(ring);
    const light = new THREE.PointLight(0xffa040, 6, r * 4); light.position.set(x, y + 1, z); rt.scene.add(light);
    S(rt).fx.push({ kind: 'flash', obj: ball, ring, light, t: 0, life: 0.55, r });
  }
  K.hook('post', (rt, dt) => {
    const s = rt.k14; if (!s) return;
    for (let i = s.fx.length - 1; i >= 0; i--) {
      const f = s.fx[i]; f.t += dt; const k = f.t / f.life;
      if (f.kind === 'pop') { const pop = k < 0.18 ? k / 0.18 * 1.25 : k < 0.3 ? 1.25 - (k - 0.18) / 0.12 * 0.25 : 1; f.obj.scale.set(f.s * 2 * pop, f.s * pop, 1); f.obj.material.rotation = f.spin; f.obj.position.y += dt * 0.6; f.obj.material.opacity = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; }
      else if (f.kind === 'flash') { const r = f.r * (0.3 + k * 0.9); f.obj.scale.setScalar(r); f.obj.material.opacity = 0.85 * (1 - k); f.ring.scale.setScalar(f.r * (0.2 + k * 1.6)); f.ring.material.opacity = 0.9 * (1 - k); f.light.intensity = 6 * (1 - k); }
      if (k >= 1) { for (const m of [f.obj, f.ring, f.light]) if (m) { rt.scene.remove(m); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } if (m.geometry) m.geometry.dispose(); } s.fx.splice(i, 1); }
    }
    // debris pieces: follow their physics bodies, fade, then go away
    for (let i = s.debris.length - 1; i >= 0; i--) {
      const d = s.debris[i]; d.t += dt;
      d.mesh.position.copy(d.body.position); d.mesh.quaternion.copy(d.body.quaternion);
      if (d.t > d.life - 1) { const sc = Math.max(0.01, d.life - d.t); d.mesh.scale.setScalar(sc); }
      if (d.t > d.life || d.body.position.y < -200) { rt.scene.remove(d.mesh); try { rt.world.removeBody(d.body); } catch (e) { /* */ } d.mesh.geometry.dispose(); s.debris.splice(i, 1); }
    }
    // knock-back on the player wears off
    if (s.knock) { s.knock.t -= dt; if (s.knock.t <= 0) s.knock = null; }
    if (s.tumble) tumbleTick(rt, s, dt);
  });
  // knock-back and dashes win over normal walking for a moment (runs after the player moves, before physics)
  (K.hooks.move = K.hooks.move || []).push((rt) => {
    const s = rt.k14; if (!s || !s.knock || !rt.player || !rt.player.body) return;
    const v = rt.player.body.velocity, f = Math.max(0, s.knock.t / s.knock.dur);
    v.x = s.knock.x * (s.knock.keep ? 1 : f); v.z = s.knock.z * (s.knock.keep ? 1 : f);
    if (s.knock.noGravity) v.y = Math.max(v.y, 0) * 0.5;
  });
  /** push the player (vx, vz for a short time; vy once) */
  K14.knock = function (rt, vx, vy, vz, secs, opts) {
    if (!rt.player || !rt.player.body) return;
    const s = S(rt); s.knock = Object.assign({ x: vx, z: vz, t: secs || 0.35, dur: secs || 0.35 }, opts || {});
    if (vy) { rt.player.body.velocity.y = vy; if (rt.player.ctrl) { rt.player.ctrl.grounded = false; rt.player.ctrl.jumping = true; } }
  };

  /* =====================================================================
   * EXPLOSIONS (work in every game)
   * ===================================================================== */
  const BOOM_WORDS = ['BOOM!', 'KABOOM!', 'BLAM!', 'POW!', 'KA-BLAM!', 'WHAM!', 'BANG!'];
  K14.explode = function (rt, x, y, z, radius, power, opts) {
    opts = opts || {}; const r = clamp(+radius || 6, 0.5, 80), p = clamp(+power || 14, 0, 200), CANNON = C();
    const islands = Fizz.Kit12J && rt.c12 && rt.c12.me && Fizz.Kit12J.boom;
    if (islands) { try { Fizz.Kit12J.boom(rt, x, y, z, r, false); } catch (e) { console.error(e); } }
    else {
      flash(rt, x, y, z, r); try { rt.burst({ x, y, z }, 'boom'); rt.burst({ x, y: y + 0.5, z }, 'smoke'); rt.burst({ x, y, z }, 'sparks'); } catch (e) { /* */ }
      play('boom'); rt.shakeAmt = Math.max(rt.shakeAmt || 0, clamp(p / 25, 0.15, 1.2)); rt.shakeDur = rt.shakeT = 0.5;
    }
    if (opts.comic !== false) K14.comicPop(rt, opts.word || pick(BOOM_WORDS), x, y + 1.6, z, clamp(r / 6, 0.7, 2));
    const dmg = opts.damage === undefined ? 40 : +opts.damage;
    for (const o of rt.objects.slice()) {
      if (o.destroyed || o === opts.skip) continue;
      const q = wpos(o), dx = q.x - x, dy = q.y - y, dz = q.z - z, d = Math.hypot(dx, dy, dz);
      if (d > r) continue;
      const f = 1 - d / r, n = d > 0.01 ? 1 / d : 0;
      if (o === rt.player) {
        if (!islands) { K14.knock(rt, dx * n * p * f * 1.1, p * f * 0.8 + 3, dz * n * p * f * 1.1, 0.6); if (opts.ragdoll !== false && f > 0.35) K14.ragdoll(rt, o, 1.6); }
      } else if (o.body && o.body.type === CANNON.Body.DYNAMIC && !islands) {
        const m = o.body.mass || 1; o.body.wakeUp && o.body.wakeUp();
        o.body.applyImpulse(new CANNON.Vec3(dx * n * p * f * m, (p * f * 0.7 + 2) * m, dz * n * p * f * m), o.body.position);
        o.body.angularVelocity.set((Math.random() - 0.5) * 8 * f, (Math.random() - 0.5) * 8 * f, (Math.random() - 0.5) * 8 * f);
      }
      if (dmg && K.entry(o, 'Health')) try { K.damage(rt, o, Math.round(dmg * f)); } catch (e) { /* */ }
      if (K.entry(o, 'Breakable') && Fizz.Kit7 && Fizz.Kit7.smash && f > 0.2) setTimeout(() => Fizz.Kit7.smash(rt, o), 0);
      const de = K.entry(o, 'Destructible'); if (de && f > 0.15) setTimeout(() => K14.shatter(rt, o, null, { x, y, z, p: p * f }), 0);
      const be = K.entry(o, 'Boom'); if (be && !be.st.gone && o !== opts.from) setTimeout(() => { be.st.go = true; }, 120 + Math.random() * 200);
      const bb = K.entry(o, 'BumperBot'); if (bb && K14.botKnock) K14.botKnock(rt, o, bb, dx * n * p * f, p * f * 0.6, dz * n * p * f);
    }
    try { if (Fizz.Kit7 && Fizz.Kit7.noise) Fizz.Kit7.noise(rt, { x, y, z }, 6); } catch (e) { /* */ }
    rt.vm.broadcast('boom', { x, y, z });
  };

  /* =====================================================================
   * RAGDOLL (player or any object), with Bubble Post's floppy ragdoll when it's there
   * ===================================================================== */
  K14.ragdoll = function (rt, o, secs) {
    secs = clamp(+secs || 2, 0.3, 20);
    if (o === rt.player) {
      const cmd = rt.c12 && rt.c12.me && rt.commands.isleragdollplayer ? rt.commands.isleragdollplayer : (K.entry(o, 'BubbleCourier') && rt.commands.ragdollplayer) ? rt.commands.ragdollplayer : null;
      if (cmd) { try { cmd.fn({}, o, [secs], {}); return; } catch (e) { /* use the simple one */ } }
      const s = S(rt), mesh = o.node.userData.mesh || o.node.children[0]; if (!mesh) return;
      if (!s.tumble) s.tumble = { o, mesh, rot: mesh.rotation.clone(), t: 0 };
      s.tumble.secs = secs; s.tumble.t = 0; s.tumble.dir = Math.random() < 0.5 ? -1 : 1;
      if (o.ctrl) o.ctrl.canMove = false;
      rt.vm.broadcast('ragdoll');
      return;
    }
    if (o.body && o.body.type === C().Body.DYNAMIC) { o.body.fixedRotation = false; o.body.updateMassProperties(); o.body.wakeUp && o.body.wakeUp(); o.body.angularVelocity.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10); o.body.velocity.y += 4; }
    else { const r0 = o.node.rotation.clone(); o.node.rotation.z += 1.4; setTimeout(() => { if (!o.destroyed) o.node.rotation.copy(r0); }, secs * 1000); }
  };
  function tumbleTick(rt, s, dt) {
    const tb = s.tumble; tb.t += dt;
    const fallen = Math.min(1, tb.t / 0.25), up = tb.t > tb.secs ? Math.min(1, (tb.t - tb.secs) / 0.35) : 0, a = (1 - up) * fallen * 1.45 * tb.dir;
    tb.mesh.rotation.set(tb.rot.x + Math.sin(tb.t * 9) * 0.15 * (1 - up), tb.rot.y, tb.rot.z + a);
    if (up >= 1) { tb.mesh.rotation.copy(tb.rot); if (tb.o.ctrl) tb.o.ctrl.canMove = true; s.tumble = null; rt.vm.broadcast('got up'); }
  }
  K14.getUp = rt => { const s = S(rt); if (s.tumble) s.tumble.secs = Math.min(s.tumble.secs, s.tumble.t); };

  /* =====================================================================
   * CURSOR from code
   * ===================================================================== */
  function cursorStyle(rt, css) {
    const s = S(rt); if (!s.curStyle) { s.curStyle = document.createElement('style'); document.head.appendChild(s.curStyle); }
    const host = rt.container || document.body; host.classList.add('k14-cursor');
    s.curStyle.textContent = css ? `.k14-cursor, .k14-cursor *, .k14-cursor canvas { cursor: ${css} !important; }` : '';
  }
  K14.setCursor = function (rt, pic, size) {
    const url = picURL(rt, pic); if (!url) return false;
    size = clamp(+size || 32, 8, 128);
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { try { const cv = document.createElement('canvas'), k = size / Math.max(img.width, img.height); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); cursorStyle(rt, `url(${cv.toDataURL()}) ${Math.round(cv.width / 2)} ${Math.round(cv.height / 2)}, auto`); } catch (e) { cursorStyle(rt, `url(${url}) 0 0, auto`); } };
    img.src = url; return true;
  };
  K.hook('dispose', rt => { const s = rt.k14; if (s && s.curStyle) { s.curStyle.remove(); (rt.container || document.body).classList.remove('k14-cursor'); } if (s && s.ui) s.ui.remove(); });

  /* =====================================================================
   * setComponent: change any setting of any part from code (live)
   * ===================================================================== */
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  K14.findEntry = (o, part) => (o && o.kitEntries || []).find(e => norm(e.c.type) === norm(part) || norm(e.spec && e.spec.label) === norm(part))
    // built-in parts too (like PlayerController: "flashlight", "walkSpeed"…), for settings that are read while playing
    || ((o && o.data && o.data.components) || []).filter(c => c && c.type !== 'Script' && norm(c.type) === norm(part)).map(c => ({ c, spec: null }))[0] || null;
  K14.findField = (e, field) => { const keys = Object.keys(e.c).concat(Object.keys((e.spec && e.spec.defaults) || {})); const f = (e.spec && e.spec.fields || []).find(f => norm(f.label) === norm(field)); return keys.find(k => norm(k) === norm(field)) || (f && f.k) || null; };
  const toJS = v => v instanceof L.Vec ? [v.x, v.y, v.z] : (L.isObj && L.isObj(v)) ? v.name : v;
  const toFz = v => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number') ? new L.Vec(v[0], v[1], v[2]) : v === undefined ? null : v;

  /* =====================================================================
   * ACCESSORIES: put on any object or character
   * ===================================================================== */
  const ACC = ['tophat', 'cap', 'crown', 'partyhat', 'wizardhat', 'chefhat', 'viking', 'cowboy', 'beanie', 'tiara', 'headphones', 'glasses', 'sunglasses', 'goggles', 'monocle', 'mustache', 'bowtie', 'scarf', 'cape', 'backpack', 'jetpack', 'wings', 'halo', 'horns', 'catears', 'bunnyears', 'antenna', 'propeller', 'flower', 'sword'];
  K14.ACCESSORIES = ACC;
  function accMesh(kind, color) {
    const THREE = T(), g = new THREE.Group(), col = new THREE.Color(color || '#2a1a40');
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05 }, o || {}));
    const add = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; g.add(m); return m; };
    const main = M(col), dark = M('#1b1022'), gold = M('#ffd23f', { metalness: 0.6, roughness: 0.3 }), white = M('#ffffff'), glass = M('#79d6ff', { transparent: true, opacity: 0.55, metalness: 0.4 });
    switch (kind) {
      case 'tophat': add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), main); add(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 24), main, 0, 0.27); add(new THREE.CylinderGeometry(0.265, 0.265, 0.08, 24), M('#ff4f5a'), 0, 0.08); break;
      case 'cap': add(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), main); add(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 20, 1, false, 0, Math.PI), main, 0, 0.01, 0.12, 0, Math.PI / 2); break;
      case 'crown': { add(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 20, 1, true), gold, 0, 0.08); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.ConeGeometry(0.07, 0.18, 6), gold, Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28); add(new THREE.SphereGeometry(0.035, 8, 6), M(i % 2 ? '#ff4f5a' : '#5cc8ff'), Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3); } break; }
      case 'partyhat': add(new THREE.ConeGeometry(0.22, 0.55, 18), main, 0, 0.28); add(new THREE.SphereGeometry(0.07, 10, 8), white, 0, 0.58); break;
      case 'wizardhat': add(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 24), main); add(new THREE.ConeGeometry(0.28, 0.8, 20), main, 0, 0.42, 0, 0, 0, 0.18); add(new THREE.OctahedronGeometry(0.07), gold, 0.05, 0.4, 0.27); break;
      case 'chefhat': add(new THREE.CylinderGeometry(0.24, 0.24, 0.25, 20), white, 0, 0.12); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.SphereGeometry(0.16, 12, 10), white, Math.cos(a) * 0.14, 0.33, Math.sin(a) * 0.14); } break;
      case 'viking': add(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#9aa3ad', { metalness: 0.6 })); for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.32, 10), white, sx * 0.32, 0.18, 0, 0, 0, -sx * 0.9); break;
      case 'cowboy': add(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24), main); add(new THREE.CylinderGeometry(0.22, 0.27, 0.3, 20), main, 0, 0.16); add(new THREE.TorusGeometry(0.27, 0.025, 6, 20), dark, 0, 0.05, 0, Math.PI / 2); break;
      case 'beanie': add(new THREE.SphereGeometry(0.31, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), main); add(new THREE.SphereGeometry(0.08, 10, 8), white, 0, 0.32); break;
      case 'tiara': { add(new THREE.TorusGeometry(0.26, 0.025, 6, 24, Math.PI), gold, 0, 0.02, 0, 0, 0, 0); add(new THREE.OctahedronGeometry(0.07), M('#c58bff', { metalness: 0.5 }), 0, 0.22, 0); break; }
      case 'headphones': add(new THREE.TorusGeometry(0.33, 0.035, 8, 24, Math.PI), main, 0, -0.05, 0); for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), dark, sx * 0.33, -0.08, 0, 0, 0, Math.PI / 2); break;
      case 'glasses': case 'sunglasses': case 'goggles': { const lens = kind === 'sunglasses' ? dark : kind === 'goggles' ? glass : glass; for (const sx of [-1, 1]) { add(new THREE.TorusGeometry(0.1, 0.018, 6, 18), kind === 'goggles' ? main : dark, sx * 0.13, 0, 0); add(new THREE.CircleGeometry(0.095, 18), lens, sx * 0.13, 0, 0.005); } add(new THREE.BoxGeometry(0.08, 0.02, 0.02), dark); if (kind === 'goggles') add(new THREE.TorusGeometry(0.33, 0.03, 6, 24), main, 0, 0, -0.3, Math.PI / 2); break; }
      case 'monocle': add(new THREE.TorusGeometry(0.1, 0.018, 6, 18), gold, 0.13, 0, 0); add(new THREE.CircleGeometry(0.095, 18), glass, 0.13, 0, 0.005); break;
      case 'mustache': for (const sx of [-1, 1]) add(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), dark, sx * 0.08, 0, 0, 0, 0, sx * 1.25); break;
      case 'bowtie': for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.07, 0.14, 4), main, sx * 0.07, 0, 0, 0, 0, sx * Math.PI / 2); add(new THREE.SphereGeometry(0.035, 8, 6), main); break;
      case 'scarf': add(new THREE.TorusGeometry(0.28, 0.07, 8, 24), main, 0, 0, 0, Math.PI / 2); add(new THREE.BoxGeometry(0.12, 0.35, 0.04), main, 0.12, -0.18, 0.26, 0.2); break;
      case 'cape': add(new THREE.BoxGeometry(0.7, 0.9, 0.03), main, 0, -0.4, -0.28, 0.12); break;
      case 'backpack': add(new THREE.BoxGeometry(0.42, 0.5, 0.22), main, 0, -0.35, -0.3); add(new THREE.BoxGeometry(0.3, 0.18, 0.06), dark, 0, -0.45, -0.43); break;
      case 'jetpack': for (const sx of [-1, 1]) { add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 14), M('#9aa3ad', { metalness: 0.7 }), sx * 0.13, -0.35, -0.3); add(new THREE.ConeGeometry(0.09, 0.18, 12), M('#ff9d2e', { emissive: '#ff6a00', emissiveIntensity: 1.5 }), sx * 0.13, -0.68, -0.3, Math.PI); } break;
      case 'wings': for (const sx of [-1, 1]) { const w = add(new THREE.SphereGeometry(0.35, 14, 10), white, sx * 0.32, -0.25, -0.3); w.scale.set(1, 0.6, 0.12); w.rotation.z = sx * 0.5; } break;
      case 'halo': add(new THREE.TorusGeometry(0.24, 0.03, 8, 28), M('#ffe066', { emissive: '#ffd23f', emissiveIntensity: 1 }), 0, 0.3, 0, Math.PI / 2); break;
      case 'horns': for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.26, 10), M('#ff4f5a'), sx * 0.18, 0.12, 0, 0, 0, -sx * 0.4); break;
      case 'catears': case 'bunnyears': for (const sx of [-1, 1]) { const e = add(kind === 'catears' ? new THREE.ConeGeometry(0.09, 0.2, 4) : new THREE.CapsuleGeometry(0.06, 0.3, 4, 8), main, sx * 0.16, kind === 'catears' ? 0.1 : 0.22, 0, 0, 0, -sx * 0.2); e.castShadow = true; } break;
      case 'antenna': add(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), dark, 0, 0.2); add(new THREE.SphereGeometry(0.06, 10, 8), M('#ff4f5a', { emissive: '#ff4f5a', emissiveIntensity: 0.8 }), 0, 0.42); break;
      case 'propeller': add(new THREE.SphereGeometry(0.29, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), main); add(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), dark, 0, 0.32); { const p = add(new THREE.BoxGeometry(0.6, 0.015, 0.07), M('#ffd23f'), 0, 0.4); p.userData.spin = 14; } break;
      case 'flower': for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.SphereGeometry(0.06, 8, 6), main, Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0); } add(new THREE.SphereGeometry(0.05, 8, 6), M('#ffd23f'), 0, 0, 0.02); break;
      case 'sword': add(new THREE.BoxGeometry(0.06, 0.8, 0.02), M('#dfe6e9', { metalness: 0.8, roughness: 0.2 }), 0, 0.2, 0); add(new THREE.BoxGeometry(0.26, 0.05, 0.06), gold, 0, -0.2); add(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), main, 0, -0.32); break;
      default: add(new THREE.BoxGeometry(0.2, 0.2, 0.2), main);
    }
    return g;
  }
  const SPOT = { head: ['tophat', 'cap', 'crown', 'partyhat', 'wizardhat', 'chefhat', 'viking', 'cowboy', 'beanie', 'tiara', 'headphones', 'halo', 'horns', 'catears', 'bunnyears', 'antenna', 'propeller'], face: ['glasses', 'sunglasses', 'goggles', 'monocle', 'mustache'], neck: ['bowtie', 'scarf'], back: ['cape', 'backpack', 'jetpack', 'wings', 'sword'], side: ['flower'] };
  const spotOf = k => Object.keys(SPOT).find(s => SPOT[s].includes(k)) || 'head';
  K14.wear = function (rt, o, kind, color, size) {
    const THREE = T(); kind = norm(kind); if (!ACC.includes(kind)) return false;
    const box = new THREE.Box3().setFromObject(o.node); if (box.isEmpty()) box.setFromCenterAndSize(wpos(o), new THREE.Vector3(1, 1, 1));
    const top = box.max.y, h = box.max.y - box.min.y, w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const g = accMesh(kind, color), spot = spotOf(kind), s = (+size || 1) * clamp(w / 0.75, 0.3, 4);
    const at = new THREE.Vector3(0, 0, 0), front = Math.max(box.max.z - box.min.z, 0.4) * 0.5;
    at.y = spot === 'head' ? top - 0.02 : spot === 'face' ? top - h * 0.18 : spot === 'neck' ? top - h * 0.36 : spot === 'back' ? top - h * 0.12 : top - h * 0.1;
    at.z = spot === 'face' ? front : spot === 'neck' ? 0 : 0; at.x = spot === 'side' ? w * 0.38 : 0;
    // into the object's own space so it moves and turns with it
    o.node.updateMatrixWorld(true); const wp = new THREE.Vector3(box.getCenter(new THREE.Vector3()).x, at.y, box.getCenter(new THREE.Vector3()).z);
    const local = o.node.worldToLocal(wp.clone()); local.z += at.z / Math.max(0.001, o.node.getWorldScale(new THREE.Vector3()).z); local.x += at.x / Math.max(0.001, o.node.getWorldScale(new THREE.Vector3()).x);
    const ws = o.node.getWorldScale(new THREE.Vector3()); g.scale.set(s / ws.x, s / ws.y, s / ws.z); g.position.copy(local); g.userData.k14acc = kind;
    g.traverse(m => { m.raycast = () => {}; }); o.node.add(g);
    const st = S(rt); (st.spinners = st.spinners || []).push(g);
    return true;
  };
  K14.takeOff = (o, kind) => { for (const ch of o.node.children.slice()) if (ch.userData.k14acc && (!kind || ch.userData.k14acc === norm(kind))) o.node.remove(ch); };
  K.hook('post', (rt, dt) => { const s = rt.k14; if (!s || !s.spinners) return; for (const g of s.spinners) g.traverse(m => { if (m.userData.spin) m.rotation.y += m.userData.spin * dt; }); });
  K.def('Accessory', {
    label: 'Accessory (hat, glasses, cape…)', cat: 'Looks', icon: '🎩', color: '#c58bff',
    desc: 'Puts a hat, glasses, a cape, wings, a crown and more on this object or character. In code: wear Player, "crown".',
    defaults: { kind: 'tophat', color: '#2a1a40', size: 1 },
    fields: [{ k: 'kind', label: 'Accessory', type: 'select', options: () => ACC.map(a => [a, a]) }, { k: 'color', label: 'Colour', type: 'color' }, { k: 'size', label: 'Size', type: 'number', step: 0.1, min: 0.2 }],
    init(rt, o, c) { setTimeout(() => { if (!o.destroyed) K14.wear(rt, o, c.kind, c.color, c.size); }, 0); }
  });

  /* =====================================================================
   * DESTRUCTIBLE: crumbles into real physics pieces
   * ===================================================================== */
  K14.shatter = function (rt, o, pieces, from) {
    const de = K.entry(o, 'Destructible'), THREE = T(), CANNON = C(), s = S(rt);
    if (o.destroyed || (de && de.st.broken)) return 0;
    if (de) de.st.broken = true;
    const c = de ? de.c : {}, n = clamp(Math.round(+pieces || +c.pieces || 3), 1, 6);
    o.node.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o.node); if (box.isEmpty()) return 0;
    const size = box.getSize(new THREE.Vector3()), min = box.min;
    const mesh0 = o.node.userData.mesh; let color = c.color || (mesh0 && mesh0.material && mesh0.material.color ? '#' + mesh0.material.color.getHexString() : '#c9b48a');
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    const nx = n, ny = Math.max(1, Math.round(n * clamp(size.y / Math.max(size.x, size.z), 0.5, 3))), nz = n;
    const cs = new THREE.Vector3(size.x / nx, size.y / ny, size.z / nz), max = 140;
    const origin = from || { x: box.getCenter(new THREE.Vector3()).x, y: min.y, z: box.getCenter(new THREE.Vector3()).z, p: 6 };
    let made = 0;
    for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) {
      if (made >= max) break;
      const jit = 0.85 + Math.random() * 0.15, g = new THREE.BoxGeometry(cs.x * jit, cs.y * jit, cs.z * jit);
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.raycast = () => {};
      const p = new THREE.Vector3(min.x + (ix + 0.5) * cs.x, min.y + (iy + 0.5) * cs.y, min.z + (iz + 0.5) * cs.z);
      m.position.copy(p); rt.scene.add(m);
      const b = new CANNON.Body({ mass: clamp(cs.x * cs.y * cs.z * 4, 0.3, 40), shape: new CANNON.Box(new CANNON.Vec3(cs.x * jit / 2, cs.y * jit / 2, cs.z * jit / 2)) });
      b.position.set(p.x, p.y, p.z);
      const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z, d = Math.hypot(dx, dy, dz) || 1, push = clamp(origin.p || 6, 1, 40) * (0.4 + Math.random() * 0.6);
      b.velocity.set(dx / d * push, Math.abs(dy / d) * push * 0.6 + Math.random() * 2, dz / d * push);
      b.angularVelocity.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      b.linearDamping = 0.05; b.angularDamping = 0.1; rt.world.addBody(b);
      s.debris.push({ mesh: m, body: b, t: 0, life: (+c.debrisLife || 10) + Math.random() * 3 }); made++;
    }
    // too many pieces lying around: the oldest go first
    while (s.debris.length > 600) { const d = s.debris.shift(); rt.scene.remove(d.mesh); try { rt.world.removeBody(d.body); } catch (e) { /* */ } }
    const pts = +c.score || (de ? 0 : 50); s.score += pts;
    if (c.comic !== false) K14.comicPop(rt, pick(['CRASH!', 'SMASH!', 'CRUNCH!', 'KRAK!', 'WHAM!']), origin.x, Math.min(box.max.y, origin.y + 3) + 1, origin.z, clamp(size.y / 4, 0.8, 2.2));
    try { rt.burst({ x: origin.x, y: box.min.y + size.y * 0.4, z: origin.z }, 'dust'); } catch (e) { /* */ }
    play(c.sound || 'hit'); if (Fizz.Kit7 && Fizz.Kit7.noise) Fizz.Kit7.noise(rt, origin, 3);
    rt.destroyObj(o);
    rt.vm.broadcast(c.message || 'destroyed', { score: pts, total: s.score, name: o.name });
    return pts;
  };
  K.def('Destructible', {
    label: 'Destructible (crumbles)', cat: 'Gameplay', icon: '🧱', color: '#ff9d2e',
    desc: 'Crumbles into real pieces when an explosion, a punch or something fast hits it. Adds to the destruction score. Great for buildings, walls and statues. In code: shatter Wall.',
    defaults: { pieces: 3, strength: 9, score: 100, comic: true, debrisLife: 10, color: '', sound: 'hit', message: 'destroyed' },
    fields: [{ k: 'pieces', label: 'Pieces (per side)', type: 'number', step: 1, min: 1, max: 6 }, { k: 'strength', label: 'Breaks at speed', type: 'number', step: 1, min: 1 }, { k: 'score', label: 'Score', type: 'number', step: 10 }, { k: 'comic', label: 'Comic text', type: 'bool' }, { k: 'debrisLife', label: 'Pieces last (s)', type: 'number', step: 1, min: 1 }, { k: 'color', label: 'Piece colour (blank = same)', type: 'text' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'message', label: 'Send message', type: 'text' }],
    init(rt, o, c, st) {
      st.armT = 0.8;
      if (o.body) o.body.addEventListener('collide', e => { if (st.armT > 0 || st.broken) return; let v = 0; try { v = Math.abs(e.contact.getImpactVelocityAlongNormal()); } catch (er) { /* */ } if (v >= (+c.strength || 9)) { const p = e.body.position; setTimeout(() => K14.shatter(rt, o, null, { x: p.x, y: p.y, z: p.z, p: v * 0.8 }), 0); } });
    },
    update(rt, o, c, st, dt) { if (st.armT > 0) st.armT -= dt; }
  });

  /* =====================================================================
   * PERSPECTIVE GRAB: things get bigger or smaller by how far you hold them
   * ===================================================================== */
  const isGrabbable = o => !!(K.entry(o, 'Grabbable') || /grab/i.test(o.tag || (o.data && o.data.tag) || ''));
  function sceneHit(rt, from, dir, max, skip) {
    const THREE = T(), rc = new THREE.Raycaster(from, dir, 0.05, max); const list = [];
    for (const o of rt.objects) if (!o.destroyed && o.visible !== false && o.node.visible && !skip.has(o) && o !== rt.player) list.push(o.node);
    const hit = rc.intersectObjects(list, true).find(h => h.object.visible && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.2) && h.object.type !== 'Sprite');
    return hit ? hit.distance : max;
  }
  K14.grab = function (rt, o) {
    const THREE = T(), s = S(rt); if (s.held || !o || o.destroyed) return false;
    const cam = rt.camera, cp = cam.getWorldPosition(new THREE.Vector3()), q = wpos(o);
    const box = new THREE.Box3().setFromObject(o.node), r = Math.max(0.05, box.getBoundingSphere(new THREE.Sphere()).radius);
    const ge = K.entry(o, 'Grabbable');
    s.held = { o, d0: Math.max(0.5, cp.distanceTo(q)), s0: o.node.scale.clone(), r0: r, yaw: o.node.rotation.y - Math.atan2(-cam.getWorldDirection(new THREE.Vector3()).x, -cam.getWorldDirection(new THREE.Vector3()).z), min: ge ? +ge.c.minScale || 0.1 : 0.1, max: ge ? +ge.c.maxScale || 20 : 20, mass0: o.body ? o.body.mass : 1, type0: o.body ? o.body.type : 0 };
    if (o.body) { o.body.type = C().Body.KINEMATIC; o.body.collisionResponse = false; o.body.velocity.set(0, 0, 0); o.body.angularVelocity.set(0, 0, 0); }
    play('pop'); rt.vm.broadcast('grabbed', o.name); return true;
  };
  K14.dropHeld = function (rt) {
    const s = S(rt), h = s.held; if (!h) return false; s.held = null; const o = h.o; if (o.destroyed) return false;
    const k = o.node.scale.x / h.s0.x;
    if (o.body) { o.body.type = h.type0 || C().Body.DYNAMIC; o.body.collisionResponse = true; o.body.mass = clamp(h.mass0 * k * k * k, 0.05, 5000); o.body.updateMassProperties(); o.body.velocity.set(0, 0, 0); o.needsShape = true; try { rt.rebuildShapes(o); } catch (e) { /* the runtime rebuilds it next frame */ } o.body.wakeUp && o.body.wakeUp(); }
    play('click'); rt.vm.broadcast('dropped', o.name); return true;
  };
  K.def('Grabbable', {
    label: 'Grabbable (perspective)', cat: 'Puzzles', icon: '📦', color: '#5cc8ff',
    desc: 'Pick it up with Perspective grab. Hold it far away and let go: it becomes huge. Hold it close: it becomes tiny. Give it a Rigidbody.',
    defaults: { minScale: 0.1, maxScale: 20 },
    fields: [{ k: 'minScale', label: 'Smallest size', type: 'number', step: 0.05, min: 0.01 }, { k: 'maxScale', label: 'Biggest size', type: 'number', step: 0.5, min: 0.5 }]
  });
  K.def('PerspectiveGrab', {
    label: 'Perspective grab (player)', cat: 'Puzzles', icon: '👁️', color: '#5cc8ff',
    desc: 'Put this on a first-person player. Click (or press E) on a Grabbable object to pick it up; it stays the same size on screen, so it grows when you put it far away and shrinks when you put it close. Click again to let go.',
    defaults: { key: 'e', mouse: true, range: 40, reach: 8 },
    fields: [{ k: 'key', label: 'Key', type: 'key' }, { k: 'mouse', label: 'Click also grabs', type: 'bool' }, { k: 'range', label: 'How far it can go (m)', type: 'number', step: 1, min: 2 }, { k: 'reach', label: 'Pick up from (m)', type: 'number', step: 0.5, min: 1 }],
    update(rt, o, c, st) {
      const THREE = T(), s = S(rt); if (!rt.camera || rt.ended || (rt.kit && rt.kit.modal)) return;
      const key = L.normalizeKey ? L.normalizeKey(c.key || 'e') : 'e';
      const pressed = rt.pressedNow.has(key) || (c.mouse !== false && rt.pressedNow.has('mouse') && document.pointerLockElement);
      const cam = rt.camera, cp = cam.getWorldPosition(new THREE.Vector3()), dir = cam.getWorldDirection(new THREE.Vector3());
      if (pressed) {
        if (s.held) K14.dropHeld(rt);
        else {
          const rc = new THREE.Raycaster(cp, dir, 0.05, +c.reach || 8), cands = rt.objects.filter(x => !x.destroyed && x !== o && isGrabbable(x));
          const hit = rc.intersectObjects(cands.map(x => x.node), true)[0];
          if (hit) { let n = hit.object; while (n && !cands.find(x => x.node === n)) n = n.parent; const target = cands.find(x => x.node === n); if (target) K14.grab(rt, target); }
        }
      }
      const h = s.held; if (!h || h.o.destroyed) { s.held = null; return; }
      // the furthest it can go before it would touch something, keeping its size on screen
      const D = sceneHit(rt, cp, dir, +c.range || 40, new Set([h.o]));
      let d = (D - 0.05) / (1 + h.r0 / h.d0); let k = d / h.d0;
      if (k < h.min) { k = h.min; d = k * h.d0; } if (k > h.max) { k = h.max; d = Math.min(d, D - h.r0 * k - 0.05); }
      d = Math.max(0.3, d);
      const p = cp.clone().addScaledVector(dir, d);
      h.o.node.scale.copy(h.s0).multiplyScalar(k);
      rt.setWorldPos(h.o, new L.Vec(p.x, p.y, p.z));
      h.o.node.rotation.y = h.yaw + Math.atan2(-dir.x, -dir.z);
      if (h.o.body) { h.o.body.position.set(p.x, p.y, p.z); h.o.body.quaternion.copy(h.o.node.quaternion); }
    }
  });
  /* pressure plates: pressed by something big (or heavy) enough, the player, or a clone */
  K.def('PressurePlate', {
    label: 'Pressure plate', cat: 'Puzzles', icon: '⏺️', color: '#5cc8ff',
    desc: 'Goes down when something big enough stands on it (a box you grew, the player, a clone) and sends a message. Sends another message when it comes back up.',
    defaults: { minSize: 1, who: 'anything', message: 'plate on', offMessage: 'plate off', color: '#ff4f5a', onColor: '#3ddc84' },
    fields: [{ k: 'minSize', label: 'Needs size at least', type: 'number', step: 0.1, min: 0 }, { k: 'who', label: 'Pressed by', type: 'select', options: () => [['anything', 'Anything'], ['objects', 'Objects only'], ['player', 'Player (or a clone)']] }, { k: 'message', label: 'Message when pressed', type: 'text' }, { k: 'offMessage', label: 'Message when released', type: 'text' }, { k: 'color', label: 'Colour', type: 'color' }, { k: 'onColor', label: 'Pressed colour', type: 'color' }],
    init(rt, o, c, st) { st.on = false; st.y0 = o.node.position.y; try { rt.setColor(o, c.color); } catch (e) { /* */ } },
    update(rt, o, c, st) {
      const THREE = T(), box = new THREE.Box3().setFromObject(o.node); box.max.y += 0.6; box.min.y -= 0.05; box.expandByScalar(0.02);
      let on = false; const tmp = new THREE.Box3();
      if (c.who !== 'objects') {
        if (rt.player && !rt.player.destroyed && box.containsPoint(wpos(rt.player))) on = true;
        for (const g of (S(rt).ghosts || [])) if (g.mesh && box.containsPoint(g.mesh.position)) on = true;
      }
      if (!on && c.who !== 'player') for (const x of rt.objects) {
        if (x === o || x.destroyed || x === rt.player || !x.body || x.body.type === C().Body.STATIC) continue;
        tmp.setFromObject(x.node); if (!tmp.intersectsBox(box)) continue;
        const sz = tmp.getSize(new THREE.Vector3()); if (Math.max(sz.x, sz.y, sz.z) >= (+c.minSize || 0)) { on = true; break; }
      }
      if (on !== st.on) { st.on = on; try { rt.setColor(o, on ? c.onColor : c.color); } catch (e) { /* */ } play(on ? 'click' : 'pop', 0.7); const m = on ? c.message : c.offMessage; if (m) rt.vm.broadcast(m, o.name); }
      o.node.position.y = lerp(o.node.position.y, st.y0 - (on ? 0.08 : 0), 0.3);
    }
  });

  /* =====================================================================
   * TINY PLANETS: gravity towards the middle, and a player that walks around
   * ===================================================================== */
  function planets(rt) { const s = S(rt); if (!s.planets || s.planetsT !== rt.objects.length) { s.planets = rt.objects.filter(o => K.entry(o, 'Planet')); s.planetsT = rt.objects.length; } return s.planets.filter(p => !p.destroyed); }
  const planetR = p => { const sc = p.node.getWorldScale(new (T().Vector3)()); return Math.max(sc.x, sc.y, sc.z) * 0.5; };
  K14.nearestPlanet = function (rt, q) {
    let best = null, bd = Infinity;
    for (const p of planets(rt)) { const c = K.entry(p, 'Planet').c, cp = wpos(p), r = planetR(p), d = cp.distanceTo(q); if (d < r * (+c.range || 3) && d - r < bd) { bd = d - r; best = { p, c, center: cp, r, dist: d }; } }
    return best;
  };
  K.def('Planet', {
    label: 'Planet (gravity)', cat: 'Physics', icon: '🪐', color: '#5cc8ff',
    desc: 'Put this on a sphere. Everything near it falls towards its middle, so things stand all around it. Use Planet walker on the player to walk round it. In code: spawnOnPlanet "Tree", Planet.',
    defaults: { gravity: 22, range: 3, spin: 0 },
    fields: [{ k: 'gravity', label: 'Gravity', type: 'number', step: 1, min: 0 }, { k: 'range', label: 'Pulls from (× its size)', type: 'number', step: 0.5, min: 1.1 }, { k: 'spin', label: 'Spin (°/s)', type: 'number', step: 1 }],
    update(rt, o, c, st, dt) { if (+c.spin) o.node.rotation.y += (+c.spin) * Math.PI / 180 * dt; }
  });
  K.hook('pre', rt => {
    const pl = planets(rt); if (!pl.length || !rt.world) return; const CANNON = C(), g = rt.world.gravity, THREE = T(), v = new THREE.Vector3();
    for (const o of rt.objects) {
      if (o.destroyed || !o.body || o.body.type !== CANNON.Body.DYNAMIC || K.entry(o, 'Planet')) continue;
      v.set(o.body.position.x, o.body.position.y, o.body.position.z);
      const np = K14.nearestPlanet(rt, v); if (!np) continue;
      const m = o.body.mass, dir = np.center.clone().sub(v).normalize();
      o.body.force.x += -g.x * m + dir.x * np.c.gravity * m; o.body.force.y += -g.y * m + dir.y * np.c.gravity * m; o.body.force.z += -g.z * m + dir.z * np.c.gravity * m;
    }
  });
  /** puts an object on the surface of a planet, standing up, at a random (or given) spot */
  K14.placeOnPlanet = function (rt, o, planet, dir) {
    const THREE = T(), cp = wpos(planet), r = planetR(planet);
    const n = dir ? new THREE.Vector3(dir.x, dir.y, dir.z).normalize() : new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
    const box = new THREE.Box3().setFromObject(o.node), lift = box.isEmpty() ? 0.5 : (wpos(o).y - box.min.y);
    const p = cp.clone().addScaledVector(n, r + lift);
    const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    o.node.quaternion.copy(qq.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2)));
    rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z));
    if (o.body) { o.body.quaternion.copy(o.node.quaternion); }
    return o;
  };
  K.def('PlanetWalker', {
    label: 'Planet walker (player)', cat: 'Player', icon: '🧑‍🚀', color: '#5cc8ff',
    desc: 'A player that walks all the way round planets. W/S walk, A/D turn, Space jumps, Shift runs. Use it instead of the Player controller, with a Rigidbody and a Collider. The camera follows from behind.',
    defaults: { speed: 6, run: 10, jump: 8, turn: 150, camDistance: 7, camHeight: 3 },
    fields: [{ k: 'speed', label: 'Walk speed', type: 'number', step: 0.5, min: 0 }, { k: 'run', label: 'Run speed', type: 'number', step: 0.5, min: 0 }, { k: 'jump', label: 'Jump power', type: 'number', step: 0.5, min: 0 }, { k: 'turn', label: 'Turn speed (°/s)', type: 'number', step: 5, min: 10 }, { k: 'camDistance', label: 'Camera distance', type: 'number', step: 0.5, min: 1 }, { k: 'camHeight', label: 'Camera height', type: 'number', step: 0.5 }],
    init(rt, o, c, st) { const THREE = T(); st.fwd = new THREE.Vector3(0, 0, -1); st.up = new THREE.Vector3(0, 1, 0); if (o.body) { o.body.fixedRotation = true; o.body.updateMassProperties(); o.body.angularDamping = 1; } S(rt).walker = o; },
    update(rt, o, c, st, dt) {
      const THREE = T(); if (!o.body) return;
      const p = new THREE.Vector3(o.body.position.x, o.body.position.y, o.body.position.z), np = K14.nearestPlanet(rt, p);
      const up = np ? p.clone().sub(np.center).normalize() : new THREE.Vector3(0, 1, 0);
      st.up.lerp(up, Math.min(1, dt * 10)).normalize();
      const blocked = rt.ended || (rt.inputBlocked && rt.inputBlocked());
      const K2 = n => !blocked && rt.keys.has(n);
      const turn = (K2('a') || K2('left') ? 1 : 0) - (K2('d') || K2('right') ? 1 : 0);
      st.fwd.applyAxisAngle(st.up, turn * (+c.turn || 150) * Math.PI / 180 * dt);
      st.fwd.addScaledVector(st.up, -st.fwd.dot(st.up)).normalize();
      const fw = (K2('w') || K2('up') ? 1 : 0) - (K2('s') || K2('down') ? 1 : 0), spd = (K2('shift') ? +c.run || 10 : +c.speed || 6) * fw;
      const v = new THREE.Vector3(o.body.velocity.x, o.body.velocity.y, o.body.velocity.z), vn = v.dot(st.up);
      const vt = v.clone().addScaledVector(st.up, -vn), want = st.fwd.clone().multiplyScalar(spd);
      vt.lerp(want, Math.min(1, dt * (np && np.dist - np.r < 1.4 ? 12 : 3)));
      let nvn = vn; const grounded = np && np.dist - np.r < 1.25 && vn < 1.5;
      if (grounded && !blocked && rt.pressedNow.has('space')) { nvn = +c.jump || 8; play('jump', 0.5); }
      if (!np) nvn = vn; // no planet: normal gravity
      const nv = vt.addScaledVector(st.up, nvn);
      o.body.velocity.set(nv.x, nv.y, nv.z);
      if (np) { const m = o.body.mass, g = rt.world.gravity, dir = np.center.clone().sub(p).normalize(); o.body.force.x += -g.x * m + dir.x * np.c.gravity * m; o.body.force.y += -g.y * m + dir.y * np.c.gravity * m; o.body.force.z += -g.z * m + dir.z * np.c.gravity * m; }
      // stand up on the planet, face where you walk
      const right = new THREE.Vector3().crossVectors(st.fwd, st.up).normalize(), back = st.fwd.clone().negate();
      const mtx = new THREE.Matrix4().makeBasis(right, st.up, back), q = new THREE.Quaternion().setFromRotationMatrix(mtx);
      o.node.quaternion.slerp(q, Math.min(1, dt * 12)); o.body.quaternion.copy(o.node.quaternion);
      // camera behind and above
      const cpos = p.clone().addScaledVector(st.up, +c.camHeight || 3).addScaledVector(st.fwd, -(+c.camDistance || 7));
      const look = p.clone().addScaledVector(st.up, 1.2), cm = new THREE.Matrix4().lookAt(cpos, look, st.up);
      const cq = new THREE.Quaternion().setFromRotationMatrix(cm);
      const prev = rt.k14cam; rt.k14cam = { pos: prev ? prev.pos.lerp(cpos, Math.min(1, dt * 6)) : cpos, quat: prev ? prev.quat.slerp(cq, Math.min(1, dt * 6)) : cq, fov: 60, key: 'k14planet', blend: 0 };
    }
  });
  const origCam = K.cameraPose;
  K.cameraPose = function (rt, dt) { if (rt.k14cam) return rt.k14cam; return origCam ? origCam.apply(this, arguments) : null; };

  /* =====================================================================
   * PARKOUR: vault, wall run, wall jump, ledge grab, slide, momentum
   * ===================================================================== */
  function ray(rt, a, b, skip) { const CANNON = C(), r = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(a.x, a.y, a.z), new CANNON.Vec3(b.x, b.y, b.z), { skipBackfaces: true }, r); return r.hasHit && r.body !== skip ? r : null; }
  K.def('ParkourMoves', {
    label: 'Parkour moves (player)', cat: 'Player', icon: '🏃', color: '#ff9d2e',
    desc: 'Put this on the player. Run at a low wall to vault it, jump next to a wall to wall-run, jump again to wall-jump, jump at a ledge to grab and climb it, press C while running to slide. Keep running to build speed.',
    defaults: { vault: true, wallRun: true, wallJump: true, ledgeGrab: true, slide: true, slideKey: 'c', momentum: 1.35, wallRunTime: 1.3 },
    fields: [{ k: 'vault', label: 'Vault low walls', type: 'bool' }, { k: 'wallRun', label: 'Wall run', type: 'bool' }, { k: 'wallJump', label: 'Wall jump', type: 'bool' }, { k: 'ledgeGrab', label: 'Grab ledges', type: 'bool' }, { k: 'slide', label: 'Slide', type: 'bool' }, { k: 'slideKey', label: 'Slide key', type: 'key' }, { k: 'momentum', label: 'Top speed boost (×)', type: 'number', step: 0.05, min: 1 }, { k: 'wallRunTime', label: 'Wall run time (s)', type: 'number', step: 0.1, min: 0.2 }],
    init(rt, o, c, st) { st.cool = 0; st.wr = 0; st.slide = 0; st.run = 0; st.climb = null; if (o.ctrl) { st.walk0 = o.ctrl.walkSpeed; st.run0 = o.ctrl.runSpeed; } if (o.pc && o.pc.canCrawl && L.normalizeKey(c.slideKey || 'c') === L.normalizeKey(o.pc.crawlKey || 'c')) o.pc.canCrawl = false; },
    update(rt, o, c, st, dt) {
      if (o !== rt.player || !o.body || !o.ctrl || rt.ended) return;
      const THREE = T(), b = o.body, v = b.velocity, ctl = o.ctrl, g = Math.abs(rt.world.gravity.y || 18);
      st.cool -= dt;
      const p = new THREE.Vector3(b.position.x, b.position.y, b.position.z);
      const hs = Math.hypot(v.x, v.z), moving = !ctl.idle;
      let dir = moving && hs > 0.5 ? new THREE.Vector3(v.x, 0, v.z).normalize() : (() => { const f = rt.forwardOf(o); return new THREE.Vector3(f.x, 0, f.z).normalize(); })();
      const box = new THREE.Box3().setFromObject(o.node), foot = box.isEmpty() ? p.y - 0.9 : box.min.y, height = box.isEmpty() ? 1.8 : box.max.y - box.min.y;
      // ledge climb in progress
      if (st.climb) {
        st.climb.t += dt; const k = Math.min(1, st.climb.t / 0.38);
        const q = st.climb.from.clone().lerp(st.climb.to, k < 0.6 ? 0 : (k - 0.6) / 0.4); q.y = lerp(st.climb.from.y, st.climb.to.y, Math.min(1, k / 0.6));
        b.position.set(q.x, q.y, q.z); v.set(0, 0, 0); if (k >= 1) { st.climb = null; ctl.canMove = true; }
        return;
      }
      // momentum: running keeps getting a little faster
      if (st.run0) { if (moving && rt.keys.has('shift') && ctl.grounded) st.run = Math.min(1, st.run + dt / 2.5); else if (!moving) st.run = Math.max(0, st.run - dt * 1.5); ctl.runSpeed = st.run0 * lerp(1, +c.momentum || 1.35, st.run); }
      const chest = p.clone(); chest.y = foot + height * 0.6; const knee = p.clone(); knee.y = foot + 0.35; const head = p.clone(); head.y = foot + height + 0.15;
      // VAULT
      if (c.vault !== false && ctl.grounded && hs > 4 && st.cool <= 0) {
        const k1 = ray(rt, knee, knee.clone().addScaledVector(dir, 1.1), b), h1 = ray(rt, head, head.clone().addScaledVector(dir, 1.3), b);
        if (k1 && !h1) { const top = ray(rt, knee.clone().addScaledVector(dir, 0.9).setY(foot + height + 0.2), knee.clone().addScaledVector(dir, 0.9).setY(foot - 0.1), b); const hgt = top ? top.hitPointWorld.y - foot : 1; if (hgt > 0.25 && hgt < height * 0.85) { v.y = Math.sqrt(2 * g * (hgt + 0.45)); v.x = dir.x * Math.max(hs, 6.5); v.z = dir.z * Math.max(hs, 6.5); ctl.grounded = false; ctl.jumping = true; st.cool = 0.5; play('whoosh', 0.5); rt.vm.broadcast('vault'); return; } }
      }
      if (!ctl.grounded) {
        // LEDGE GRAB
        if (c.ledgeGrab !== false && st.cool <= 0 && v.y < 4) {
          const wall = ray(rt, chest, chest.clone().addScaledVector(dir, 0.85), b), above = ray(rt, head.clone().setY(foot + height + 0.6), head.clone().setY(foot + height + 0.6).addScaledVector(dir, 0.9), b);
          if (wall && !above) { const probe = chest.clone().addScaledVector(dir, 0.75); const down = ray(rt, probe.clone().setY(foot + height + 1.3), probe.clone().setY(foot + 0.3), b); if (down && down.hitPointWorld.y > foot + 0.5) { const to = new THREE.Vector3(probe.x + dir.x * 0.2, down.hitPointWorld.y + (p.y - foot) + 0.05, probe.z + dir.z * 0.2); st.climb = { from: p.clone(), to, t: 0 }; ctl.canMove = false; st.cool = 0.6; play('step'); rt.vm.broadcast('ledge grab'); return; } }
        }
        // WALL RUN / WALL JUMP
        const side = new THREE.Vector3(-dir.z, 0, dir.x);
        let wallN = null;
        for (const sx of [1, -1]) { const h = ray(rt, chest, chest.clone().addScaledVector(side, sx * 0.9), b); if (h) { wallN = new THREE.Vector3(h.hitNormalWorld.x, 0, h.hitNormalWorld.z).normalize(); break; } }
        const front = ray(rt, chest, chest.clone().addScaledVector(dir, 0.75), b);
        if (rt.pressedNow.has('space') && c.wallJump !== false && (wallN || front) && st.cool <= 0) {
          const n = wallN || new THREE.Vector3(front.hitNormalWorld.x, 0, front.hitNormalWorld.z).normalize();
          v.x = n.x * 7 + (wallN ? dir.x * 5 : 0); v.z = n.z * 7 + (wallN ? dir.z * 5 : 0); v.y = Math.sqrt(2 * g * 1.6); st.wr = 0; st.cool = 0.25; play('jump', 0.6); rt.vm.broadcast('wall jump');
          S(rt).knock = { x: v.x, z: v.z, t: 0.25, dur: 0.25, keep: true }; return;
        }
        if (c.wallRun !== false && wallN && hs > 4 && moving) {
          if (st.wr === 0) rt.vm.broadcast('wallrun');
          st.wr += dt;
          if (st.wr < (+c.wallRunTime || 1.3)) { v.y = st.wr < 0.25 ? Math.max(v.y, 2.5) : Math.max(v.y + g * dt * 0.85, -1.2); const along = dir.clone().addScaledVector(wallN, -dir.dot(wallN)).normalize(); v.x = along.x * Math.max(hs, 7) - wallN.x * 0.6; v.z = along.z * Math.max(hs, 7) - wallN.z * 0.6; }
        } else st.wr = 0;
      } else st.wr = 0;
      // SLIDE
      if (c.slide !== false && ctl.grounded && hs > 5 && rt.pressedNow.has(L.normalizeKey(c.slideKey || 'c')) && st.slide <= 0) { st.slide = 0.75; st.slideDir = dir.clone(); st.slideV = Math.max(hs * 1.35, 9); play('whoosh', 0.6); rt.vm.broadcast('slide'); }
      if (st.slide > 0) { st.slide -= dt; const k = Math.max(0, st.slide / 0.75); S(rt).knock = { x: st.slideDir.x * st.slideV * (0.55 + 0.45 * k), z: st.slideDir.z * st.slideV * (0.55 + 0.45 * k), t: 0.05, dur: 0.05, keep: true }; const m = o.node.userData.mesh; if (m) m.scale.y = Math.abs(m.scale.y) * 0 + (st.mesh0 || (st.mesh0 = m.scale.y)) * (0.55 + 0.45 * (1 - Math.sin(Math.min(1, (0.75 - st.slide) / 0.75) * Math.PI))); }
      else if (st.mesh0 && o.node.userData.mesh) { o.node.userData.mesh.scale.y = st.mesh0; st.mesh0 = 0; }
    }
  });

  /* =====================================================================
   * SEE THE CODE of any part, and MAKE YOUR OWN VERSION (saved in the project)
   * ===================================================================== */
  function ser(v, ind) {
    ind = ind || '  ';
    if (typeof v === 'function') { const src = v.toString(); return /^(function|\(|async|[a-zA-Z_$][\w$]*\s*=>)/.test(src) ? src : 'function ' + src; }
    if (Array.isArray(v)) return v.length ? '[\n' + v.map(x => ind + '  ' + ser(x, ind + '  ')).join(',\n') + '\n' + ind + ']' : '[]';
    if (v && typeof v === 'object') { const ks = Object.keys(v); return ks.length ? '{ ' + ks.map(k => (/^[a-zA-Z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ': ' + ser(v[k], ind + '  ')).join(', ') + ' }' : '{}'; }
    return JSON.stringify(v === undefined ? null : v);
  }
  /** readable source of a part, so you can learn how it works */
  K14.partSource = function (type) {
    const sp = K.specs[type]; if (!sp) return '';
    const out = ['// The "' + (sp.label || type) + '" part (' + type + '). This is the real code that runs in your game.', '// rt = the running game, o = the object it is on, c = its settings from the Inspector, st = its own memory, dt = seconds since last frame.', "K.def('" + type + "', {"];
    for (const k of Object.keys(sp)) { if (k === 'type' || k === 'name') continue; const v = sp[k]; if (typeof v === 'function') { const src = v.toString(); out.push('  ' + (src.startsWith(k) || src.startsWith('async ' + k) ? src : k + ': ' + src) + ','); } else out.push('  ' + k + ': ' + ser(v, '  ') + ','); }
    out.push('});'); return out.join('\n');
  };
  /** a new part of your own that starts by doing exactly what the original does */
  K14.customTemplate = function (type, newType) {
    const sp = K.specs[type] || {};
    return `// My version of the "${sp.label || type}" part. It starts as a copy that uses the original (called base) for everything.
// Change it however you like:
//  - add your own code in init (runs once at the start) or update (runs every frame)
//  - to change how it works completely, delete the base.update(...) line and write your own (the original code is in "See the code")
// Helpers you can use: Fizz.Kit14 (explode, comicPop, knock, ragdoll, shatter, wear…), rt.posOf(o), rt.setWorldPos(o, pos), rt.vm.broadcast("message")
K.def('${newType}', {
  label: ${JSON.stringify('My ' + (sp.label || type))}, cat: 'My parts', icon: '⭐', color: '#ffd23f',
  desc: ${JSON.stringify('My own version of ' + (sp.label || type) + '. ' + (sp.desc || ''))},
  defaults: Object.assign({}, base.defaults, {
    // new settings of your own go here, like:  bonus: 10
  }),
  fields: (base.fields || []).concat([
    // and show them in the Inspector, like:  { k: 'bonus', label: 'Bonus', type: 'number' }
  ]),
  prompt: base.prompt, interact: base.interact, canInteract: base.canInteract, range: base.range,
  init(rt, o, c, st) {
    if (base.init) base.init(rt, o, c, st);
    // your code (runs once when the game starts)
  },
  update(rt, o, c, st, dt) {
    if (base.update) base.update(rt, o, c, st, dt);
    // your code (runs every frame)
  },
  dispose(rt, o, c, st) { if (base.dispose) base.dispose(rt, o, c, st); }
});
`;
  };
  K14.defineCustom = function (entry) {
    if (!entry || !entry.code) return 'no code';
    try { new Function('Fizz', 'K', 'L', 'base', 'THREE', entry.code)(Fizz, K, L, K.specs[entry.base] || {}, Fizz.libs && Fizz.libs.THREE); return null; }
    catch (e) { console.error('Custom part ' + entry.type + ':', e); return e.message; }
  };
  K14.loadCustomParts = function (project) { const errs = []; for (const e of (project && project.customParts) || []) { const er = K14.defineCustom(e); if (er) errs.push(e.type + ': ' + er); } return errs; };
  const origAttachRT = K.attachRuntime;
  K.attachRuntime = function (rt) { try { const errs = K14.loadCustomParts(rt.project); for (const er of errs) rt.log('My part ' + er, 'warn'); } catch (e) { /* */ } return origAttachRT.apply(this, arguments); };

  /* =====================================================================
   * COMMANDS for everything above (and older parts that had none)
   * ===================================================================== */
  K.command((rt, def, H) => {
    const { num, txt, E, obj } = H;
    const at = (t, a, i) => { const v = vecArgs(a, i); if (v) return v; if (a[i] !== undefined && (L.isObj(a[i]) || typeof a[i] === 'string')) { const q = rt.posOf(obj(a[i], 'explode', null)); return { x: q.x, y: q.y, z: q.z, used: 1 }; } const q = rt.posOf(t || rt.player); return { x: q.x, y: q.y, z: q.z, used: 0 }; };
    def('explode,explosion', (ctx, t, a) => { const p = at(t, a, 0); const i = p.used; K14.explode(rt, p.x, p.y, p.z, a[i] === undefined ? 6 : +a[i], a[i + 1] === undefined ? 14 : +a[i + 1], { from: t }); }, { global: true, member: true });
    def('bigExplosion,megaExplosion', (ctx, t, a) => { const p = at(t, a, 0); K14.explode(rt, p.x, p.y, p.z, 16, 34, { word: 'KA-BOOOM!', damage: 100 }); }, { global: true, member: true });
    def('comicPop,comicText,popText', (ctx, t, a, n) => { const word = txt(a, 0, 'comicPop', 'some text, like "POW!"', n); const p = at(t, a, 1); K14.comicPop(rt, word, p.x, p.y + (p.used ? 0 : 2), p.z, a[1 + (p.used || 0)] === undefined ? 1 : +a[1 + (p.used || 0)]); }, { global: true, member: true });
    def('flop,tumble,ragdollThing', (ctx, t, a) => { const o = (a[0] !== undefined && (L.isObj(a[0]) || (typeof a[0] === 'string' && isNaN(+a[0])))) ? obj(a[0], 'ragdoll', null) : (t || rt.player); const secs = a.find(x => typeof x === 'number'); if (o) K14.ragdoll(rt, o, secs === undefined ? 2 : secs); }, { global: true, member: true });
    def('getUp', () => K14.getUp(rt), { global: true });
    def('detonate,blowUp', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'detonate', n) : t; const be = K.entry(o, 'Boom'); if (be) { be.st.go = true; return; } const de = K.entry(o, 'Destructible'); if (de) { K14.shatter(rt, o); return; } const q = rt.posOf(o); K14.explode(rt, q.x, q.y, q.z, 6, 14, { skip: o }); }, { global: true, member: true });
    def('armExplosive', (ctx, t, a, n) => { const o = obj(a[0], 'armExplosive', n), be = K.entry(o, 'Boom'); if (!be) throw E(`"${o.name}" has no Explosive (Boom) part.`, n); be.c.when = 'timer'; be.c.seconds = a[1] === undefined ? 3 : +a[1]; be.st.t = 0; }, { global: true });
    def('shatter,crumble,smashToPieces', (ctx, t, a, n) => { const o = a[0] !== undefined && (L.isObj(a[0]) || typeof a[0] === 'string') ? obj(a[0], 'shatter', n) : t; const pcs = a.find(x => typeof x === 'number'); return K14.shatter(rt, o, pcs); }, { global: true, member: true });
    def('destructionScore', () => S(rt).score, { global: true });
    def('addDestructionScore', (ctx, t, a, n) => { S(rt).score += num(a, 0, 'addDestructionScore', 'points', n); }, { global: true });
    def('resetDestructionScore', () => { S(rt).score = 0; }, { global: true });
    def('setCursor,cursor', (ctx, t, a, n) => { const pic = txt(a, 0, 'setCursor', 'a picture name', n); if (!K14.setCursor(rt, pic, a[1])) throw E(`There's no picture called "${pic}".`, n, 'Import a picture in the Project panel, then use its name.'); }, { global: true });
    def('hideCursor', () => cursorStyle(rt, 'none'), { global: true });
    def('showCursor,resetCursor', () => cursorStyle(rt, ''), { global: true });
    def('setComponent,setPart', (ctx, t, a, n) => {
      const o = obj(a[0], 'setComponent', n), part = txt(a, 1, 'setComponent', 'a part name, like "Health"', n), field = txt(a, 2, 'setComponent', 'a setting name', n);
      const e = K14.findEntry(o, part); if (!e) throw E(`"${o.name}" has no part called "${part}".`, n, 'Its parts: ' + ((o.kitEntries || []).map(x => x.c.type).join(', ') || 'none that code can change'));
      const k = K14.findField(e, field); if (!k) throw E(`The ${e.c.type} part has no setting called "${field}".`, n, 'Settings: ' + Object.keys(e.c).filter(x => x !== 'type').join(', '));
      e.c[k] = toJS(a[3]);
    }, { global: true });
    def('component,getPart', (ctx, t, a, n) => { const o = obj(a[0], 'component', n), e = K14.findEntry(o, txt(a, 1, 'component', 'a part name', n)); if (!e) return null; const k = K14.findField(e, txt(a, 2, 'component', 'a setting name', n)); return k ? toFz(e.c[k]) : null; }, { global: true });
    def('hasComponent,hasPart', (ctx, t, a, n) => !!K14.findEntry(obj(a[0], 'hasComponent', n), txt(a, 1, 'hasComponent', 'a part name', n)), { global: true });
    def('wear,putOn', (ctx, t, a, n) => { let o = t, i = 0; if (a.length > 1 && (L.isObj(a[0]) || (typeof a[0] === 'string' && !ACC.includes(norm(a[0]))))) { o = obj(a[0], 'wear', n); i = 1; } const kind = txt(a, i, 'wear', 'an accessory, like "crown"', n); if (!K14.wear(rt, o || rt.player, kind, a[i + 1], a[i + 2])) throw E(`There's no accessory called "${kind}".`, n, 'Try: ' + ACC.join(', ')); }, { global: true, member: true });
    def('takeOff,removeAccessories', (ctx, t, a) => { let o = t, kind = null; if (a[0] !== undefined && (L.isObj(a[0]) || (typeof a[0] === 'string' && !ACC.includes(norm(a[0]))))) { o = obj(a[0], 'takeOff', null); kind = a[1]; } else kind = a[0]; K14.takeOff(o || rt.player, kind); }, { global: true, member: true });
    def('grab,pickUpObject', (ctx, t, a, n) => K14.grab(rt, a[0] !== undefined ? obj(a[0], 'grab', n) : t), { global: true, member: true });
    def('dropHeld,letGo', () => K14.dropHeld(rt), { global: true });
    def('held,heldObject', () => (S(rt).held ? S(rt).held.o : null), { global: true });
    def('spawnOnPlanet', (ctx, t, a, n) => { const name = txt(a, 0, 'spawnOnPlanet', 'a prefab or object name', n), pl = obj(a[1], 'spawnOnPlanet', n), cnt = a[2] === undefined ? 1 : Math.max(1, Math.min(200, +a[2] | 0)); let last = null; for (let i = 0; i < cnt; i++) { const o = rt.spawn(name, new L.Vec(0, -9999, 0), n); if (o) last = K14.placeOnPlanet(rt, o, pl); } return last; }, { global: true });
    def('placeOnPlanet', (ctx, t, a, n) => { const o = obj(a[0], 'placeOnPlanet', n), pl = obj(a[1], 'placeOnPlanet', n); K14.placeOnPlanet(rt, o, pl, a[2] instanceof L.Vec ? a[2] : null); }, { global: true });
    def('growPlanet', (ctx, t, a, n) => { const pl = obj(a[0], 'growPlanet', n), k = 1 + (a[1] === undefined ? 0.1 : +a[1]); pl.node.scale.multiplyScalar(k); pl.needsShape = true; try { rt.rebuildShapes(pl); } catch (e) { /* */ } for (const o of rt.objects) { if (o === pl || o.destroyed || o.body && o.body.type === C().Body.DYNAMIC) continue; const np = K14.nearestPlanet(rt, wpos(o)); if (np && np.p === pl) { const q = wpos(o), c2 = wpos(pl), d = q.clone().sub(c2); rt.setWorldPos(o, new L.Vec(c2.x + d.x * k, c2.y + d.y * k, c2.z + d.z * k)); } } }, { global: true });
    def('planetGravity', (ctx, t, a, n) => { const e = K.entry(obj(a[0], 'planetGravity', n), 'Planet'); if (!e) throw E('That object has no Planet part.', n); e.c.gravity = +a[1]; }, { global: true });
    def('surfaceUp', (ctx, t) => { const o = t || S(rt).walker || rt.player; const q = wpos(o), np = K14.nearestPlanet(rt, q); if (!np) return new L.Vec(0, 1, 0); const u = q.clone().sub(np.center).normalize(); return new L.Vec(u.x, u.y, u.z); }, { global: true, member: true });
    def('parkour', (ctx, t, a, n) => { const pl = rt.player, e = pl && K.entry(pl, 'ParkourMoves'); if (!e) throw E('The player has no Parkour moves part.', n); const what = norm(txt(a, 0, 'parkour', 'a move: "vault", "wallrun", "walljump", "ledge" or "slide"', n)); const key = { vault: 'vault', wallrun: 'wallRun', walljump: 'wallJump', ledge: 'ledgeGrab', ledgegrab: 'ledgeGrab', slide: 'slide' }[what]; if (!key) throw E(`There's no parkour move called "${a[0]}".`, n); e.c[key] = a[1] === undefined ? true : L.truthy(a[1]); }, { global: true });
    def('knockPlayer,pushPlayer', (ctx, t, a, n) => { const v = a[0] instanceof L.Vec ? a[0] : new L.Vec(num(a, 0, 'knockPlayer', 'x', n), num(a, 1, 'knockPlayer', 'y', n, 0), num(a, 2, 'knockPlayer', 'z', n, 0)); K14.knock(rt, v.x, v.y, v.z, 0.45); }, { global: true });
    // the 2D games and Chaos Monkeys
    const game = (type, c2, n) => { const o = rt.objects.find(x => K.entry(x, type)); if (!o) throw E(`There's no ${type} game in this scene.`, n); return K.entry(o, type); };
    def('miniGameScore', (ctx, t, a, n) => { for (const ty of ['TapFlyer', 'Slingshot', 'CubeDash']) { const o = rt.objects.find(x => K.entry(x, ty)); if (o) { const st = K.entry(o, ty).st; return st.score || st.pct || 0; } } throw E('There is no 2D mini game (Tappy Bird, Slingshot, Cube Dash) in this scene.', n); }, { global: true });
    def('restartMiniGame', () => rt.requestRestart(), { global: true });
    def('flapSettings', (ctx, t, a, n) => { const e = game('TapFlyer', 0, n); if (a[0] !== undefined) e.c.gravity = +a[0]; if (a[1] !== undefined) e.c.flap = +a[1]; if (a[2] !== undefined) e.c.speed = +a[2]; if (a[3] !== undefined) e.c.gap = +a[3]; }, { global: true });
    def('dashSettings', (ctx, t, a, n) => { const e = game('CubeDash', 0, n); if (a[0] !== undefined) e.c.speed = +a[0]; if (a[1] !== undefined) e.c.jump = +a[1]; if (a[2] !== undefined) e.c.gravity = +a[2]; }, { global: true });
  });
  K14.docs({ id: 'k14fun', title: 'Explosions, ragdolls & smashing', blurb: 'Big booms, comic pops, floppy ragdolls and crumbling buildings. Work in every game.', items: [
    Cm('explode', 'explode x, y, z, radius, power', 'Blows up at a spot (or at an object): flash, smoke, comic "BOOM!", throws things around, hurts Health, smashes Breakables and Destructibles, sets off other explosives. Sends the message "boom".', 'when key pressed "b"\n    explode Player.position + (0, 0, -6), 8, 20\nend'),
    Cm('bigExplosion', 'bigExplosion x, y, z', 'A huge explosion.', 'when message "mission done"\n    bigExplosion Building\nend'),
    Cm('comicPop', 'comicPop "POW!", x, y, z, size', 'A comic-book word pops up in the world.', 'when touch "Player"\n    comicPop "OUCH!"\nend'),
    Cm('flop', 'flop Player, seconds', 'Makes the player (or any object) go floppy and fall over, in any game. Sends "ragdoll", then "got up".', 'when touch "Player"\n    flop Player, 2\nend'),
    Cm('getUp', 'getUp', 'Stops the player\'s ragdoll early.', 'when key pressed "space"\n    getUp\nend'),
    Cm('detonate', 'detonate Barrel', 'Sets off an object with an Explosive part right now (or crumbles a Destructible).', 'when clicked\n    detonate me\nend'),
    Cm('armExplosive', 'armExplosive Barrel, seconds', 'Starts an Explosive\'s timer.', 'when interact\n    armExplosive me, 5\nend'),
    Cm('shatter', 'shatter Wall, pieces', 'Crumbles an object into real physics pieces. Adds its score. Sends "destroyed".', 'when message "boom"\n    shatter Statue\nend'),
    Fn('destructionScore', 'destructionScore()', 'All the points from things you destroyed.', 'when update\n    d = destructionScore()\n    ScoreText.text = "Damage: {d}"\nend', 'number'),
    Cm('addDestructionScore', 'addDestructionScore 500', 'Adds points to the destruction score.', 'addDestructionScore 500'),
    Cm('resetDestructionScore', 'resetDestructionScore', 'Back to 0.', 'resetDestructionScore'),
    Cm('knockPlayer', 'knockPlayer (x, y, z)', 'Shoves the player in a direction.', 'when touch "Player"\n    knockPlayer (0, 10, -12)\nend')
  ] });
  K14.docs({ id: 'k14ctrl', title: 'Control any part from code', blurb: 'Every part (component) you add in the Inspector can be changed while the game runs.', items: [
    Cm('setComponent', 'setComponent Object, "Part", "setting", value', 'Changes any setting of any part while the game runs. Use the names you see in the Inspector.', 'when message "hard mode"\n    setComponent Game, "TapFlyer", "gravity", 45\n    setComponent Player, "PlayerController", "walkSpeed", 9\nend'),
    Fn('component', 'component(Object, "Part", "setting")', 'Reads a part\'s setting.', 'say component(Neighbour, "AIBrain", "sight")', 'any'),
    Fn('hasComponent', 'hasComponent(Object, "Part")', 'Does it have that part?', 'if hasComponent(other, "Health")\n    say "It can be hurt"\nend', 'yes/no'),
    Cm('setCursor', 'setCursor "picture", size', 'Your own picture as the mouse pointer.', 'when start\n    setCursor "crosshair", 32\nend'),
    Cm('hideCursor', 'hideCursor', 'Hides the mouse pointer.', 'hideCursor'),
    Cm('showCursor', 'showCursor', 'The normal pointer again.', 'showCursor'),
    Cm('wear', 'wear Object, "crown", "#ffd23f", size', 'Puts on an accessory: ' + ACC.join(', ') + '.', 'when start\n    wear Player, "propeller"\n    wear Dog, "partyhat", "#ff4f5a"\nend'),
    Cm('takeOff', 'takeOff Object, "crown"', 'Takes accessories off (all of them if you don\'t say which).', 'takeOff Player'),
    Fn('miniGameScore', 'miniGameScore()', 'The score in Tappy Bird / Slingshot / Cube Dash.', 'when message "game over"\n    say "You got " + miniGameScore()\nend', 'number'),
    Cm('flapSettings', 'flapSettings gravity, flap, speed, gap', 'Change Tappy Bird while it runs.', 'flapSettings 40, 12, 6, 4'),
    Cm('dashSettings', 'dashSettings speed, jump, gravity', 'Change Cube Dash while it runs.', 'dashSettings 13'),
    Cm('chaosMonkeys', 'chaosMonkeys 25', 'Lets test bots loose in your game.', 'when key pressed "m"\n    chaosMonkeys 10\nend')
  ] });
  K14.docs({ id: 'k14move', title: 'Perspective, planets & parkour', blurb: 'Grab things that change size, walk round tiny planets, run across rooftops.', items: [
    Cm('grab', 'grab Box', 'Picks up an object with Perspective grab.', 'grab Cube'),
    Cm('dropHeld', 'dropHeld', 'Lets go of what you hold. Sends "dropped".', 'dropHeld'),
    Fn('held', 'held()', 'What you are holding (or nothing).', 'if held() == Key\n    say "Got it"\nend', 'object'),
    Cm('spawnOnPlanet', 'spawnOnPlanet "Tree", Planet, count', 'Puts copies of a prefab or object at random spots on a planet, standing up.', 'when start\n    spawnOnPlanet "Tree", Planet, 12\nend'),
    Cm('placeOnPlanet', 'placeOnPlanet House, Planet', 'Moves an object onto a planet\'s surface.', 'placeOnPlanet House, Planet'),
    Cm('growPlanet', 'growPlanet Planet, 0.1', 'Makes a planet bigger (everything on it moves out with it).', 'when message "level up"\n    growPlanet Planet, 0.2\nend'),
    Cm('planetGravity', 'planetGravity Planet, 30', 'How strongly a planet pulls.', 'planetGravity Moon, 8'),
    Fn('surfaceUp', 'surfaceUp()', 'Which way is "up" on the planet you\'re standing on.', 'when key pressed "space"\n    velocity = surfaceUp() * 12\nend', 'vector'),
    Cm('parkour', 'parkour "wallrun", yes', 'Turns a parkour move on or off: vault, wallrun, walljump, ledge, slide. Moves send messages: "vault", "wallrun", "wall jump", "ledge grab", "slide".', 'when message "got gloves"\n    parkour "ledge", yes\nend')
  ] });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit14a', fn: FizzKit14aModule });
FizzKit14aModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
