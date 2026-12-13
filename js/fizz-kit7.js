/*!
 * Fizz Studio — gameplay kit, part 7
 * Sneaking (carry and throw things, noises enemies hear, breakables, traps, security cameras,
 * an enemy that learns where you go), school rules (quizzes, rule zones, detention),
 * a wobbly physics body with grabbing hands, choice moments with fails and endings,
 * and hide-and-seek with body painting and poses.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit7Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, el = K.el;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K7 = Fizz.Kit7 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const btn = (text, fn, cls) => { const b = mk('button', 'fz7-b' + (cls ? ' ' + cls : ''), text); b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; };
  const S = rt => rt.k7 || (rt.k7 = { carry: null, shards: [], heat: null, chose: null, paint: null });
  const P = rt => rt.k7p || (rt.k7p = { freezeUntil: 0, caught: new Set() });
  const myId = rt => rt.net ? rt.net.id : 'me';
  const gameKey = (rt, what) => 'fizz:' + what + ':' + String((rt.project && (rt.project.id || rt.project.name)) || 'game');
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } };
  const camDir = rt => { const v = new (T().Vector3)(); rt.camera.getWorldDirection(v); return v; };
  const camPos = rt => rt.camera.getWorldPosition(new (T().Vector3)());

  const CSS = `
.fz7-b{height:44px;padding:0 18px;border-radius:12px;border:0;background:#ffffff1f;color:#fff;font:800 15px "Nunito",sans-serif;cursor:pointer}.fz7-b:hover{background:#ffffff33}.fz7-b.go{background:#ffd166;color:#2a1a00}
.fz7-stuck{position:absolute;left:50%;top:30%;transform:translateX(-50%);z-index:60;background:#000c;color:#fff;border:3px solid #ff4f5a;border-radius:16px;padding:10px 20px;font:400 26px "Lilita One","Nunito",sans-serif;pointer-events:none}
.fz7-quiz{position:absolute;inset:0;z-index:85;display:grid;place-items:center;background:#0007;pointer-events:auto}
.fz7-quiz .pad{width:min(460px,92%);background:#fffdf3;color:#1d2a4a;border-radius:8px;padding:22px 26px;box-shadow:0 20px 60px #0009;font:700 18px "Patrick Hand","Comic Sans MS","Nunito",sans-serif;background-image:repeating-linear-gradient(#fffdf3 0 30px,#cfe0ff 30px 31px)}
.fz7-quiz h2{margin:0 0 6px;font:400 30px "Patrick Hand","Lilita One",sans-serif;color:#c0262e}
.fz7-quiz .q{font-size:34px;margin:14px 0;letter-spacing:1px}.fz7-quiz .q.bad{animation:fz7glitch .12s infinite;color:#4a0b10}
@keyframes fz7glitch{0%{transform:translate(1px,0)}50%{transform:translate(-2px,1px)}100%{transform:translate(1px,-1px)}}
.fz7-quiz input{width:150px;height:46px;font:700 26px "Patrick Hand","Nunito",sans-serif;border:3px solid #1d2a4a;border-radius:8px;text-align:center;background:#fff}
.fz7-quiz .marks{font-size:26px;letter-spacing:6px;min-height:34px}
.fz7-choice{position:absolute;inset:0;z-index:85;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(#0000,#000b);pointer-events:auto}
.fz7-choice h2{margin:0;font:400 38px "Lilita One","Nunito",sans-serif;color:#fff;text-shadow:0 4px 0 #0008;text-align:center}
.fz7-choice .opts{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;max-width:960px}
.fz7-choice .o{width:170px;min-height:170px;border-radius:22px;border:5px solid #fff;background:#ffffffee;color:#1b1b22;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;font:800 16px "Nunito",sans-serif;box-shadow:0 10px 0 #0006;transition:transform .1s;padding:10px;text-align:center}
.fz7-choice .o:hover{transform:translateY(-4px) scale(1.04)}.fz7-choice .o i{font-style:normal;font-size:64px;line-height:1}
.fz7-choice .bar{width:min(640px,86%);height:14px;border-radius:99px;background:#0008;border:2px solid #fff;overflow:hidden}.fz7-choice .bar b{display:block;height:100%;background:linear-gradient(90deg,#ff4f5a,#ffd166);transition:width .1s linear}
.fz7-fail{position:absolute;inset:0;z-index:88;display:grid;place-items:center;background:#000d;pointer-events:auto;text-align:center;color:#fff;font:700 18px "Nunito",sans-serif}
.fz7-fail .stamp{font:400 110px "Lilita One","Bangers","Nunito",sans-serif;color:#ff2d3a;transform:rotate(-8deg);text-shadow:0 6px 0 #0009;animation:fz7stamp .35s cubic-bezier(.2,2,.4,1)}
.fz7-fail .stamp.end{color:#4cd964}
@keyframes fz7stamp{from{transform:rotate(-8deg) scale(3);opacity:0}}
.fz7-fail p{max-width:560px;margin:8px auto 18px;font-size:20px}
.fz7-found{position:absolute;inset:0;z-index:88;display:grid;place-items:center;background:#0b0912ee;pointer-events:auto;color:#fff;font:700 15px "Nunito",sans-serif}
.fz7-found .card{width:min(720px,94%);max-height:88%;overflow:auto;background:#1c1626;border-radius:20px;padding:20px 24px}
.fz7-found h2{font:400 30px "Lilita One",sans-serif;margin:0 0 4px}.fz7-found .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin:10px 0 16px}
.fz7-found .it{background:#ffffff10;border-radius:12px;padding:10px;text-align:center}.fz7-found .it i{font-style:normal;font-size:34px;display:block}.fz7-found .it.no{opacity:.35}
.fz7-hs{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:47;background:#0b0d14d9;color:#fff;border-radius:14px;padding:6px 16px;font:800 16px "Nunito",sans-serif;pointer-events:none;text-align:center}
.fz7-blind{position:absolute;inset:0;z-index:80;background:#050507;display:grid;place-items:center;color:#fff;font:400 34px "Lilita One","Nunito",sans-serif;text-align:center;pointer-events:none}
.fz7-paint{position:absolute;right:12px;top:60px;z-index:82;width:230px;background:#16131ef2;border-radius:16px;padding:12px;color:#fff;font:700 13px "Nunito",sans-serif;pointer-events:auto;display:grid;gap:8px}
.fz7-paint .sw{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}.fz7-paint .sw button{aspect-ratio:1;border-radius:8px;border:2px solid #0006;cursor:pointer}
.fz7-paint .cur{height:34px;border-radius:10px;border:3px solid #fff}
.fz7-paint .row{display:flex;gap:6px}.fz7-paint .row .fz7-b{flex:1;height:36px;padding:0 6px;font-size:13px}.fz7-paint .fz7-b.on{background:#4ea1ff}
.fz7-paint input[type=range]{width:100%}
.fz7-paintcur{position:absolute;inset:0;z-index:81;cursor:crosshair}
.fz7-poses{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);z-index:47;display:flex;gap:6px;pointer-events:none}.fz7-poses span{background:#0009;color:#fff;border-radius:10px;padding:4px 9px;font:800 12px "Nunito",sans-serif}.fz7-poses span.on{background:#4ea1ff}`;
  function css() { if (document.getElementById('fz7css')) return; const st = document.createElement('style'); st.id = 'fz7css'; st.textContent = CSS; document.head.appendChild(st); }

  /* =====================================================================
   * NOISES: enemies with hearing (AI brain › Hearing) go to check them out
   * ===================================================================== */
  K7.noise = function (rt, pos, loud) {
    if (!rt.kit || !pos) return;
    const list = rt.kit.noises || (rt.kit.noises = []);
    list.push({ x: pos.x, y: pos.y, z: pos.z, loud: clamp(+loud || 1, 0.1, 10), t: rt.time });
    while (list.length && rt.time - list[0].t > 1.5) list.shift();
  };
  const bodyPos = b => ({ x: b.position.x, y: b.position.y, z: b.position.z });
  function impactNoise(rt, o, st, minV, gain, onHit) {
    if (!o.body || st.listening) return; st.listening = true;
    o.body.addEventListener('collide', e => {
      let v = 0; try { v = Math.abs(e.contact.getImpactVelocityAlongNormal()); } catch (er) { /* */ }
      if (v < minV) return;
      if (onHit && onHit(v, e)) return;
      if (rt.time - (st.noiseAt || -9) < 0.25) return; st.noiseAt = rt.time;
      K7.noise(rt, bodyPos(o.body), clamp(v / 6, 0.4, 2.5) * (gain || 1));
      Fizz.Audio.play('thud', clamp(v / 12, 0.15, 0.9));
    });
  }

  /* ---------------- carry, stack and throw ---------------- */
  K.def('Carryable', {
    label: 'Carry and throw', cat: 'Gameplay', icon: 'hand', color: '#ff9d2e',
    desc: 'Press E to pick this up and carry it in front of you. Click to throw it, E to put it down. Stack boxes to climb. When it lands hard it makes a noise enemies can hear. Needs a Rigidbody.',
    defaults: { throwForce: 13, hold: 1.7, noisy: true },
    fields: [{ k: 'throwForce', label: 'Throw strength', type: 'number', step: 1, min: 0 }, { k: 'hold', label: 'Held this far in front', type: 'number', step: 0.1, min: 0.6 }, { k: 'noisy', label: 'Noise', type: 'bool', text: 'Landing hard makes a noise' }],
    init(rt, o, c, st) { if (c.noisy !== false) impactNoise(rt, o, st, 3.2, 1); },
    interact(rt, o, c, st) { const s = S(rt); if (s.carry && s.carry.o === o) drop(rt); else grab(rt, o, c); },
    prompt: (rt, o) => { const s = S(rt); return s.carry && s.carry.o === o ? 'Put down' : o.body && o.body.mass > 0 ? 'Pick up' : null; }
  });
  function grab(rt, o, c) {
    const s = S(rt); if (!o.body || !(o.body.mass > 0)) return;
    if (s.carry) drop(rt);
    s.carry = { o, c, damp: o.body.angularDamping }; o.body.angularDamping = 0.9; Fizz.Audio.play('pop', 0.4);
  }
  function drop(rt, throwIt) {
    const s = S(rt), h = s.carry; if (!h) return; s.carry = null;
    if (h.o.body) { h.o.body.angularDamping = h.damp || 0.01; if (throwIt) { const d = camDir(rt), f = +h.c.throwForce || 13; h.o.body.velocity.set(d.x * f, d.y * f + 2, d.z * f); Fizz.Audio.play('whoosh', 0.5); if (rt.vm) rt.vm.broadcast('threw', h.o.name); } }
  }
  function carryTick(rt) {
    const h = S(rt).carry; if (!h) return;
    if (h.o.destroyed || !h.o.body || rt.ended) { S(rt).carry = null; return; }
    const b = h.o.body, tgt = camPos(rt).add(camDir(rt).multiplyScalar(+h.c.hold || 1.7));
    const dx = tgt.x - b.position.x, dy = tgt.y - b.position.y, dz = tgt.z - b.position.z;
    if (Math.hypot(dx, dy, dz) > 4) { drop(rt); return; }
    b.velocity.set(clamp(dx * 12, -20, 20), clamp(dy * 12, -20, 20), clamp(dz * 12, -20, 20)); b.angularVelocity.scale(0.6, b.angularVelocity); b.wakeUp && b.wakeUp();
  }

  /* ---------------- things that break ---------------- */
  K.def('Breakable', {
    label: 'Breakable', cat: 'Gameplay', icon: 'warn', color: '#ff9d2e',
    desc: 'Smashes into pieces when something hits it hard (a thrown box, a running player). Makes a loud noise and sends a message. Good for windows, vases and crates.',
    defaults: { strength: 6, pieces: 10, sound: 'crackle', loud: 1.8, message: 'something broke' },
    fields: [{ k: 'strength', label: 'Breaks when hit faster than', type: 'number', step: 0.5, min: 0 }, { k: 'pieces', label: 'Pieces', type: 'number', step: 1, min: 0 }, { k: 'sound', label: 'Sound', type: 'text' }, { k: 'loud', label: 'How loud (enemies hear it)', type: 'number', step: 0.1, min: 0 }, { k: 'message', label: 'Message', type: 'text' }],
    init(rt, o, c, st) { impactNoise(rt, o, st, +c.strength || 6, 1, () => { setTimeout(() => K7.smash(rt, o), 0); return true; }); }
  });
  K7.smash = function (rt, o) {
    if (!o || o.destroyed || o._smashed) return; o._smashed = true;
    const e = K.entry(o, 'Breakable'), c = e ? e.c : {}, THREE = T(), CANNON = C();
    const box = new THREE.Box3().setFromObject(o.node), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    let color = '#cfe8ff'; o.node.traverse(n => { if (n.isMesh && n.material && n.material.color && color === '#cfe8ff') color = '#' + n.material.color.getHexString(); });
    const n = clamp(+c.pieces || 10, 0, 40), s = S(rt);
    for (let i = 0; i < n && CANNON && rt.world; i++) {
      const sz = Math.max(0.04, Math.min(size.x, size.y, size.z, 0.6) * (0.25 + Math.random() * 0.3) + Math.max(size.x, size.y, size.z) * 0.06);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 0.6, sz), new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: true, opacity: 0.95 }));
      const p = new THREE.Vector3(mid.x + (Math.random() - 0.5) * size.x, mid.y + (Math.random() - 0.5) * size.y, mid.z + (Math.random() - 0.5) * size.z);
      mesh.position.copy(p); mesh.castShadow = true; rt.scene.add(mesh);
      const body = new CANNON.Body({ mass: 0.08, shape: new CANNON.Box(new CANNON.Vec3(sz / 2, sz * 0.3, sz / 2)), position: new CANNON.Vec3(p.x, p.y, p.z) });
      body.velocity.set((Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5); body.angularVelocity.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      rt.world.addBody(body); s.shards.push({ mesh, body, until: rt.time + 5 + Math.random() * 2 });
    }
    Fizz.Audio.play(c.sound || 'crackle', 1); Fizz.Audio.play('thud', 0.6);
    K7.noise(rt, mid, +c.loud || 1.8);
    if (c.message && rt.vm) rt.vm.broadcast(c.message, o.name);
    rt.destroyObj(o);
  };
  function shardTick(rt) {
    const s = S(rt); if (!s.shards.length) return;
    s.shards = s.shards.filter(x => {
      x.mesh.position.set(x.body.position.x, x.body.position.y, x.body.position.z); x.mesh.quaternion.set(x.body.quaternion.x, x.body.quaternion.y, x.body.quaternion.z, x.body.quaternion.w);
      const left = x.until - rt.time; if (left < 1) x.mesh.material.opacity = Math.max(0, left);
      if (left > 0) return true;
      rt.scene.remove(x.mesh); x.mesh.geometry.dispose(); try { rt.world.removeBody(x.body); } catch (e) { /* */ } return false;
    });
  }

  /* ---------------- stuck in place (traps, detention) ---------------- */
  K7.freeze = function (rt, secs, label) {
    const p = P(rt); if (!rt.player) return;
    p.freezeUntil = rt.time + clamp(+secs || 2, 0.2, 600); p.freezePos = rt.posOf(rt.player); p.freezeLabel = label || 'Stuck!';
  };
  function freezeTick(rt) {
    const p = P(rt), s = S(rt), pl = rt.player;
    if (p.freezeUntil - rt.time > 601) p.freezeUntil = 0; // left over from before a restart
    const on = pl && p.freezePos && rt.time < p.freezeUntil;
    if (on) { rt.setWorldPos(pl, p.freezePos); if (pl.body) pl.body.velocity.set(0, Math.min(0, pl.body.velocity.y), 0); }
    if (on && !s.stuckEl) { css(); s.stuckEl = mk('div', 'fz7-stuck'); rt.kit.ui.appendChild(s.stuckEl); }
    if (s.stuckEl) { if (!on) { s.stuckEl.remove(); s.stuckEl = null; } else s.stuckEl.textContent = `${p.freezeLabel} ${Math.ceil(p.freezeUntil - rt.time)}`; }
  }
  K.detention = function (rt, place, secs) {
    const t = place && (rt.findByName(place) || rt.findAll(place)[0]);
    if (t && rt.player) { rt.setWorldPos(rt.player, rt.posOf(t).add(new L.Vec(0, 1, 0))); if (rt.player.body) rt.player.body.velocity.set(0, 0, 0); }
    K7.freeze(rt, secs || 10, '🏫 Detention!'); Fizz.Audio.play('bell', 0.7);
    if (rt.vm) rt.vm.broadcast('detention', secs || 10);
  };

  /* ---------------- traps ---------------- */
  K.def('Trap', {
    label: 'Trap', cat: 'Gameplay', icon: 'warn', color: '#ff4f5a',
    desc: 'Snaps shut when the player steps on it: they are stuck for a few seconds, and the snap is loud enough for enemies to hear.',
    defaults: { radius: 0.7, seconds: 3, loud: 2.5, message: 'trapped', rearm: 8 },
    fields: [{ k: 'radius', label: 'Triggers within (m)', type: 'number', step: 0.1, min: 0.1 }, { k: 'seconds', label: 'Stuck for (seconds)', type: 'number', step: 0.5, min: 0 }, { k: 'loud', label: 'How loud', type: 'number', step: 0.1, min: 0 }, { k: 'message', label: 'Message', type: 'text' }, { k: 'rearm', label: 'Sets itself again after (0 = never)', type: 'number', step: 1, min: 0 }],
    init(rt, o, c, st) { st.armed = true; st.sy = o.node.scale.y; },
    update(rt, o, c, st) {
      if (!rt.player || rt.ended) return;
      if (!st.armed) { if (+c.rearm > 0 && rt.time > st.reAt) { st.armed = true; o.node.scale.y = st.sy; } return; }
      const a = rt.posOf(o), b = rt.posOf(rt.player);
      if (Math.hypot(a.x - b.x, a.z - b.z) > (+c.radius || 0.7) || Math.abs(a.y - b.y) > 2) return;
      st.armed = false; st.reAt = rt.time + (+c.rearm || 0); o.node.scale.y = st.sy * 2.2;
      Fizz.Audio.play('slam', 1); rt.shakeAmt = 0.3; rt.shakeDur = rt.shakeT = 0.3;
      K7.freeze(rt, +c.seconds || 3, '🪤 Trapped!'); K7.noise(rt, a, +c.loud || 2.5);
      if (c.message && rt.vm) rt.vm.broadcast(c.message, o.name);
    }
  });

  /* ---------------- security cameras ---------------- */
  K.def('SecurityCamera', {
    label: 'Security camera', cat: 'Gameplay', icon: 'eye', color: '#ff4f5a',
    desc: 'Sweeps left and right. If it sees the player it raises the alarm: a loud noise at the player\'s spot (enemies come running) and a message.',
    defaults: { range: 12, angle: 45, sweep: 50, speed: 0.6, loud: 4, message: 'camera spotted you' },
    fields: [{ k: 'range', label: 'Sees this far (m)', type: 'number', step: 1, min: 1 }, { k: 'angle', label: 'View width (degrees)', type: 'number', step: 5, min: 5 }, { k: 'sweep', label: 'Turns left/right by (degrees)', type: 'number', step: 5, min: 0 }, { k: 'speed', label: 'Turn speed', type: 'number', step: 0.1, min: 0 }, { k: 'loud', label: 'Alarm loudness', type: 'number', step: 0.5, min: 0 }, { k: 'message', label: 'Message', type: 'text' }],
    init(rt, o, c, st) { st.y0 = o.node.rotation.y; st.t = 0; o.node.traverse(n => { if (n.isMesh && n.material && n.material.emissive) { n.material = n.material.clone(); (st.mats = st.mats || []).push(n.material); } }); },
    update(rt, o, c, st, dt) {
      st.t += dt; o.node.rotation.y = st.y0 + Math.sin(st.t * (+c.speed || 0.6)) * (+c.sweep || 0) * Math.PI / 180;
      const pl = rt.player; let sees = false;
      if (pl && !rt.kit.hiding && !rt.kit.invisible && !rt.ended) {
        const THREE = T(), cp = o.node.getWorldPosition(new THREE.Vector3()), pp = rt.posOf(pl), to = new THREE.Vector3(pp.x - cp.x, pp.y + 0.6 - cp.y, pp.z - cp.z);
        const d = to.length(), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.node.getWorldQuaternion(new THREE.Quaternion()));
        if (d < (+c.range || 12) && fwd.angleTo(to) < (+c.angle || 45) * Math.PI / 360) sees = clearLine(rt, cp, new THREE.Vector3(pp.x, pp.y + 0.6, pp.z), pl);
      }
      for (const m of st.mats || []) m.emissive.set(sees ? '#ff2020' : '#000000');
      if (sees && rt.time - (st.alarmAt || -9) > 2.5) { st.alarmAt = rt.time; K7.noise(rt, rt.posOf(pl), +c.loud || 4); Fizz.Audio.play('alarm', 0.6); if (c.message && rt.vm) rt.vm.broadcast(c.message, o.name); }
    }
  });
  function clearLine(rt, a, b, target) {
    const CANNON = C(); if (!rt.world || !CANNON) return true;
    const res = new CANNON.RaycastResult();
    rt.world.raycastClosest(new CANNON.Vec3(a.x, a.y, a.z), new CANNON.Vec3(b.x, b.y, b.z), { skipBackfaces: true }, res);
    return !res.hasHit || (target && res.body === target.body);
  }

  /* ---------------- an enemy that learns where you go ---------------- */
  K.def('LearningEnemy', {
    label: 'Learns your moves', cat: 'AI', icon: 'brain', color: '#ff4f5a',
    desc: 'Put this on an enemy. It remembers where the player spends time and gets caught, even after a restart, and places copies of an object (a trap, a camera…) in those spots next time.',
    defaults: { copy: 'Trap', most: 3, cell: 3, remember: 0.75, hint: 'He remembers where you went last time…' },
    fields: [{ k: 'copy', label: 'Object to place in your favourite spots', type: 'object' }, { k: 'most', label: 'Most copies at once', type: 'number', step: 1, min: 0 }, { k: 'cell', label: 'Spot size (m)', type: 'number', step: 0.5, min: 1 }, { k: 'remember', label: 'Memory (0 = forgets, 1 = never forgets)', type: 'number', step: 0.05, min: 0 }, { k: 'hint', label: 'Message when it uses what it learned', type: 'text' }],
    init(rt, o, c, st) {
      const key = gameKey(rt, 'learn') + ':' + rt.sceneId, mem = load(key, {});
      st.key = key; st.heat = {}; st.t = 0;
      for (const [k, v] of Object.entries(mem)) st.heat[k] = v * clamp(+c.remember || 0.75, 0, 1);
      setTimeout(() => placeLearned(rt, o, c, st, mem), 400);
    },
    update(rt, o, c, st, dt) {
      st.t += dt; if (st.t < 0.5 || !rt.player || rt.ended) return; st.t = 0;
      const p = rt.posOf(rt.player), cs = +c.cell || 3, k = Math.round(p.x / cs) + ',' + Math.round(p.z / cs);
      st.heat[k] = (st.heat[k] || 0) + 0.5;
      const br = K.entry(o, 'AIBrain'); if (br && br.st.sees) st.heat[k] += 1.5;
    },
    dispose(rt, o, c, st) { remember(st); }
  });
  function remember(st) { if (!st.key) return; const top = Object.entries(st.heat).sort((a, b) => b[1] - a[1]).slice(0, 60); save(st.key, Object.fromEntries(top)); }
  function placeLearned(rt, o, c, st, mem) {
    if (!c.copy || !(+c.most > 0) || rt.ended) return;
    const cs = +c.cell || 3, start = rt.player ? rt.posOf(rt.player) : null, picks = [];
    for (const [k, v] of Object.entries(mem).sort((a, b) => b[1] - a[1])) {
      if (v < 2 || picks.length >= +c.most) break;
      const [gx, gz] = k.split(',').map(Number), x = gx * cs, z = gz * cs;
      if (start && Math.hypot(x - start.x, z - start.z) < 4) continue;
      if (picks.some(q => Math.hypot(q.x - x, q.z - z) < cs * 1.4)) continue;
      picks.push({ x, z });
    }
    if (!picks.length) return;
    const CANNON = C();
    for (const q of picks) {
      let y = start ? start.y : 0;
      if (rt.world && CANNON) { const res = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(q.x, (start ? start.y : 0) + 6, q.z), new CANNON.Vec3(q.x, (start ? start.y : 0) - 20, q.z), { skipBackfaces: true }, res); if (res.hasHit) y = res.hitPointWorld.y; }
      try { rt.spawn(c.copy, new L.Vec(q.x, y + 0.05, q.z)); } catch (e) { console.warn('learning enemy:', e.message); return; }
    }
    if (c.hint) K.toast(rt, '👀 ' + c.hint);
    if (rt.vm) rt.vm.broadcast('enemy learned', picks.length);
  }

  /* =====================================================================
   * SCHOOL RULES: quiz notebooks, rule zones, detention
   * ===================================================================== */
  K.def('Quiz', {
    label: 'Quiz notebook', cat: 'Puzzles', icon: 'book', color: '#4ea1ff',
    desc: 'Opens a page of maths problems. Every answer sends a message ("right answer" / "wrong answer"), so an enemy can get faster on mistakes (AI rule: Gets the message → Get faster). Counts finished quizzes in the variable "notebooks".',
    defaults: { title: 'Quick! Solve these!', questions: 3, ops: '+-', biggest: 9, impossibleLast: false, right: 'right answer', wrong: 'wrong answer', done: 'quiz done' },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'questions', label: 'Questions', type: 'number', step: 1, min: 1 }, { k: 'ops', label: 'Signs to use (+ - × ÷)', type: 'text' }, { k: 'biggest', label: 'Biggest number', type: 'number', step: 1, min: 2 },
      { k: 'impossibleLast', label: 'Trick', type: 'bool', text: 'The last question is impossible (any answer is wrong)' },
      { k: 'right', label: 'Message for a right answer', type: 'text' }, { k: 'wrong', label: 'Message for a wrong answer', type: 'text' }, { k: 'done', label: 'Message when finished', type: 'text' }],
    interact(rt, o, c, st) { if (!st.done) openQuiz(rt, o, c, st); },
    prompt: (rt, o, c, st) => st.done ? null : 'Open the notebook'
  });
  function problem(c) {
    const ops = String(c.ops || '+-').replace(/[^+\-×x*÷/]/g, '').replace(/[x*]/g, '×').replace(/\//g, '÷') || '+';
    const op = ops[Math.floor(Math.random() * ops.length)], m = Math.max(2, +c.biggest || 9);
    let a = 1 + Math.floor(Math.random() * m), b = 1 + Math.floor(Math.random() * m);
    if (op === '-' && b > a) [a, b] = [b, a];
    if (op === '÷') { a = a * b; }
    return { text: `${a} ${op === '-' ? '−' : op} ${b} =`, ans: op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b };
  }
  function openQuiz(rt, o, c, st) {
    css(); const k = rt.kit; if (S(rt).quiz) return;
    const n = Math.max(1, +c.questions || 3); let i = 0, marks = '';
    const box = mk('div', 'fz7-quiz'), pad = mk('div', 'pad'), q = mk('div', 'q'), inp = mk('input'), mk2 = mk('div', 'marks'), num = mk('div', '');
    inp.inputMode = 'numeric'; inp.autocomplete = 'off';
    pad.append(mk('h2', '', c.title || 'Solve these!'), num, q, mk('div', '', inp, ' ', btn('✔', submit, 'go')), mk2); box.append(pad);
    let cur = null;
    const next = () => {
      num.textContent = `Problem ${i + 1} of ${n}`;
      const trick = c.impossibleLast && i === n - 1;
      cur = trick ? { text: `(${3 + Math.floor(Math.random() * 6)}${'⁷'} ÷ √${11 + Math.floor(Math.random() * 80)}) × ${Math.floor(Math.random() * 99)}.‾${Math.floor(Math.random() * 9)} − ∜π =`, ans: NaN, trick: true } : problem(c);
      q.textContent = cur.text; q.classList.toggle('bad', !!cur.trick); if (cur.trick) Fizz.Audio.play('glitch', 0.5);
      inp.value = ''; setTimeout(() => inp.focus(), 30);
    };
    function submit() {
      if (inp.value.trim() === '') return;
      const ok = !cur.trick && Math.abs(parseFloat(inp.value.replace(',', '.')) - cur.ans) < 1e-6;
      marks += ok ? '✔️' : '❌'; mk2.textContent = marks; Fizz.Audio.play(ok ? 'ding' : 'buzz', 0.6);
      if (rt.vm) rt.vm.broadcast(ok ? (c.right || 'right answer') : (c.wrong || 'wrong answer'), o.name);
      i++;
      if (i < n) { next(); return; }
      st.done = true; const g = rt.vm.globals; g.set('notebooks', (+g.get('notebooks') || 0) + 1);
      setTimeout(() => { close(); if (rt.vm) rt.vm.broadcast(c.done || 'quiz done', o.name); }, 500);
    }
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') submit(); });
    const close = () => { box.remove(); S(rt).quiz = null; k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== entry); };
    const entry = { el: box, close: () => {}, onKey: () => true };
    box.addEventListener('pointerdown', e => e.stopPropagation());
    k.ui.appendChild(box); k.modal++; k.modals.push(entry); S(rt).quiz = entry;
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* */ }
    next();
  }
  K7.openQuiz = (rt, name) => { const e = rt.kit.entries.find(x => x.c.type === 'Quiz' && (!name || L.sameText(x.o.name, name))); if (e) openQuiz(rt, e.o, e.c, e.st); };

  K.def('RuleZone', {
    label: 'Rule zone', cat: 'Gameplay', icon: 'warn', color: '#4ea1ff',
    desc: 'An area with a rule ("no running", "keep out", "no jumping"). Breaking it sends a message, so a teacher enemy can come for you (AI rule: Gets the message → Chase, Touches the player → Send to detention). Can also send you straight to detention.',
    defaults: { rule: 'running', item: '', warning: 'No running in the halls!', message: 'rule broken', detention: '', seconds: 10 },
    fields: [{ k: 'rule', label: 'Rule', type: 'select', options: () => [['running', 'No running'], ['jumping', 'No jumping'], ['inside', 'Keep out (no one allowed in)'], ['item', 'No carrying an item']] },
      { k: 'item', label: 'Item not allowed', type: 'text', when: c => c.rule === 'item' }, { k: 'warning', label: 'Warning', type: 'text' }, { k: 'message', label: 'Message when broken', type: 'text' },
      { k: 'detention', label: 'Send straight to detention at (object, empty = no)', type: 'object' }, { k: 'seconds', label: 'Detention seconds', type: 'number', step: 1, min: 1 }],
    init(rt, o, c, st) { st.last = -9; },
    update(rt, o, c, st) {
      const pl = rt.player; if (!pl || rt.ended || rt.time < P(rt).freezeUntil) return;
      const THREE = T(), box = new THREE.Box3().setFromObject(o.node); box.max.y += 2;
      const p = rt.posOf(pl); if (!box.containsPoint(new THREE.Vector3(p.x, p.y, p.z))) return;
      const v = pl.body ? Math.hypot(pl.body.velocity.x, pl.body.velocity.z) : 0, ctrl = pl.ctrl;
      let broke = false;
      if (c.rule === 'inside') broke = true;
      else if (c.rule === 'running') broke = !!ctrl && v > (ctrl.walkSpeed || 5) * 1.12;
      else if (c.rule === 'jumping') broke = !!ctrl && !ctrl.grounded && pl.body && pl.body.velocity.y > 1.5;
      else if (c.rule === 'item') { const inv = K.inv ? K.inv(rt) : null; broke = !!(inv && inv.items.some(it => it && (!c.item || L.sameText(it.name, c.item)))); }
      if (!broke || rt.time - st.last < 2) return;
      st.last = rt.time;
      if (c.warning) K.toast(rt, '⚠️ ' + c.warning);
      rt.vm.globals.set('rulesBroken', (+rt.vm.globals.get('rulesBroken') || 0) + 1);
      if (c.message && rt.vm) rt.vm.broadcast(c.message, o.name);
      if (c.detention) K.detention(rt, c.detention, +c.seconds || 10);
    }
  });

  /* =====================================================================
   * WOBBLY BODY: grab with two hands (left and right mouse), climb, drag heavy things
   * ===================================================================== */
  K.def('WobblyBody', {
    label: 'Wobbly body with grabbing hands', cat: 'Player', icon: 'hand', color: '#ff9d2e',
    desc: 'Put this on the player. Hold the left / right mouse button to grab with that hand: grab boxes to drag them, grab a ledge and hold Space to climb up. The body wobbles as it moves.',
    defaults: { reach: 2.2, grip: 900, climb: 1.6, wobble: 1, thirdPerson: true },
    fields: [{ k: 'reach', label: 'Arm reach (m)', type: 'number', step: 0.1, min: 0.5 }, { k: 'grip', label: 'Grip strength', type: 'number', step: 50, min: 10 }, { k: 'climb', label: 'Climb speed', type: 'number', step: 0.1, min: 0 }, { k: 'wobble', label: 'Wobble', type: 'number', step: 0.1, min: 0 }, { k: 'thirdPerson', label: 'Camera', type: 'bool', text: 'Camera behind the player' }],
    init(rt, o, c, st) {
      st.hands = { mouse: null, rightmouse: null }; st.sway = { x: 0, z: 0, vx: 0, vz: 0 };
      if (c.thirdPerson && o.ctrl) { o.ctrl.view = 'third'; o.ctrl.pitch = -0.15; }
      const rig = K.entry(o, 'Rig'), find = nm => nm && rt.objects.find(x => x.name === nm && isUnder(x, o));
      st.arms = { mouse: find(rig ? rig.c.armL : 'Arm L') || find('Arm L'), rightmouse: find(rig ? rig.c.armR : 'Arm R') || find('Arm R') };
      st.body = find(rig ? rig.c.body : 'Body') || find('Body');
    },
    update(rt, o, c, st, dt) { wobbleTick(rt, o, c, st, dt); },
    late(rt, o, c, st) { armsPose(rt, o, c, st); },
    dispose(rt, o, c, st) { for (const k of Object.keys(st.hands || {})) letGo(rt, st, k); }
  });
  const isUnder = (x, root) => { let y = x.parent; while (y) { if (y === root) return true; y = y.parent; } return false; };
  function letGo(rt, st, k) { const h = st.hands[k]; if (!h) return; try { rt.world.removeConstraint(h.con); } catch (e) { /* */ } st.hands[k] = null; }
  function wobbleTick(rt, o, c, st, dt) {
    const CANNON = C(); if (!o.body || !CANNON || !rt.world) return;
    const busy = rt.kit.modal || rt.ended;
    for (const k of ['mouse', 'rightmouse']) {
      const held = !busy && rt.keys.has(k);
      if (!held) { letGo(rt, st, k); continue; }
      if (st.hands[k]) continue;
      // reach out from the chest the way the camera looks
      const side = k === 'mouse' ? -0.25 : 0.25, d = camDir(rt), right = new (T().Vector3)(-d.z, 0, d.x).normalize();
      const from = new CANNON.Vec3(o.body.position.x + right.x * side, o.body.position.y + 0.35, o.body.position.z + right.z * side);
      const reach = +c.reach || 2.2, to = new CANNON.Vec3(from.x + d.x * reach, from.y + d.y * reach, from.z + d.z * reach);
      const res = new CANNON.RaycastResult(); rt.world.raycastClosest(from, to, { skipBackfaces: true }, res);
      if (!res.hasHit || res.body === o.body) continue;
      const hp = res.hitPointWorld, other = res.body;
      const pivotA = new CANNON.Vec3(hp.x - o.body.position.x, hp.y - o.body.position.y, hp.z - o.body.position.z);
      const pivotB = other.pointToLocalFrame(hp);
      const con = new CANNON.PointToPointConstraint(o.body, pivotA, other, pivotB, +c.grip || 900);
      rt.world.addConstraint(con); st.hands[k] = { con, other, static: !(other.mass > 0) };
      Fizz.Audio.play('pop', 0.3);
      if (rt.vm) rt.vm.broadcast('grabbed', k === 'mouse' ? 'left' : 'right');
    }
    // climbing: hold Space while gripping something that doesn't move; the hands pull the body up
    const grips = Object.values(st.hands).filter(Boolean);
    if (grips.length && rt.keys.has('space')) for (const h of grips) if (h.static || h.other.mass > o.body.mass * 3) h.con.pivotA.y = Math.max(-0.9, h.con.pivotA.y - (+c.climb || 1.6) * dt);
    // wobble: the body leans with speed and springs back
    const w = +c.wobble || 0, sw = st.sway, vx = o.body.velocity.x, vz = o.body.velocity.z;
    sw.vx += ((vz * 0.04 * w) - sw.x) * 30 * dt; sw.vz += ((-vx * 0.04 * w) - sw.z) * 30 * dt; sw.vx *= 0.86; sw.vz *= 0.86; sw.x += sw.vx * dt * 6; sw.z += sw.vz * dt * 6;
  }
  function armsPose(rt, o, c, st) {
    const pitch = o.ctrl ? o.ctrl.pitch || 0 : 0;
    for (const k of ['mouse', 'rightmouse']) { const a = st.arms[k]; if (a && !a.destroyed && (rt.keys.has(k) || st.hands[k])) { a.node.rotation.x = -(Math.PI / 2) - pitch * 0.9; a.node.rotation.z = 0; } }
    if (st.body && !st.body.destroyed) { const n = st.body.node, ax = clamp(st.sway.x, -0.35, 0.35), az = clamp(st.sway.z, -0.35, 0.35); n.rotation.x += ax - (st.addX || 0); n.rotation.z += az - (st.addZ || 0); st.addX = ax; st.addZ = az; }
  }

  /* =====================================================================
   * CHOICE MOMENTS: pick what happens next, with a timer, funny fails and endings
   * ===================================================================== */
  K.def('ChoiceMoment', {
    label: 'Choice moment', cat: 'Story', icon: 'chat', color: '#c58bff',
    desc: 'The game stops and the player picks what to do from big picture buttons, maybe against a timer. Each choice can lead to a scene, send a message, be a FAIL (with a funny message, then try again) or an ENDING. Every fail and ending found is collected.',
    defaults: { title: 'What do you do?', time: 0, openOn: 'start', message: '', tooSlow: 'You took too long…',
      options: [{ icon: '🔧', label: 'Use the wrench', result: 'continue', value: '', text: '' }, { icon: '🚀', label: 'Rocket boots', result: 'fail', value: 'Sky high', text: 'You flew straight into the ceiling.' }, { icon: '🎈', label: 'Balloons', result: 'ending', value: 'Up, up and away', text: 'You floated off into the sunset.' }] },
    fields: [{ k: 'title', label: 'Question', type: 'text' }, { k: 'time', label: 'Seconds to choose (0 = no limit)', type: 'number', step: 1, min: 0 },
      { k: 'openOn', label: 'Appears', type: 'select', options: () => [['start', 'When the scene starts'], ['message', 'On a message'], ['touch', 'When the player walks into it'], ['command', 'Only from a script (showChoice)']] },
      { k: 'message', label: 'Message', type: 'text', when: c => c.openOn === 'message' }, { k: 'tooSlow', label: 'Fail text if the time runs out', type: 'text', when: c => +c.time > 0 },
      { k: 'options', label: 'Choices', type: 'list', item: { icon: '❓', label: 'A choice', result: 'continue', value: '', text: '' },
        itemFields: [{ k: 'icon', label: 'Picture (emoji)', type: 'text' }, { k: 'label', label: 'Words', type: 'text' },
          { k: 'result', label: 'Leads to', type: 'select', options: () => [['continue', 'Carry on'], ['scene', 'Go to a scene (name)'], ['message', 'Send a message'], ['fail', 'FAIL (then try again)'], ['ending', 'An ENDING']] },
          { k: 'value', label: 'Scene / message / fail or ending name', type: 'text' }, { k: 'text', label: 'Funny text (fails and endings)', type: 'text' }] }],
    init(rt, o, c, st) { if (c.openOn === 'start') setTimeout(() => { if (rt.kit && !rt.ended) K7.choice(rt, o.name); }, 400); },
    update(rt, o, c, st) {
      if (c.openOn !== 'touch' || st.done || !rt.player || rt.kit.modal) return;
      const THREE = T(), box = new THREE.Box3().setFromObject(o.node), p = rt.posOf(rt.player);
      if (box.expandByScalar(0.3).containsPoint(new THREE.Vector3(p.x, p.y, p.z))) { st.done = true; K7.choice(rt, o.name); }
    }
  });
  K7.choice = function (rt, name) {
    const e = rt.kit.entries.find(x => x.c.type === 'ChoiceMoment' && (!name || L.sameText(x.o.name, name)));
    if (!e || S(rt).chose) return;
    css(); const k = rt.kit, c = e.c;
    const box = mk('div', 'fz7-choice'), opts = mk('div', 'opts'), bar = mk('div', 'bar', mk('b'));
    box.append(mk('h2', '', c.title || 'What do you do?'), opts); if (+c.time > 0) box.append(bar);
    const close = () => { box.remove(); clearInterval(timer); S(rt).chose = null; k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== entry); };
    const entry = { el: box, close: () => {}, onKey: key => { const n = parseInt(key, 10); const list = c.options || []; if (n >= 1 && n <= list.length) { close(); outcome(rt, e, list[n - 1]); } return true; } };
    (c.options || []).forEach((op, i) => opts.append(mk('div', 'o', mk('i', '', op.icon || '❓'), op.label || 'Choice ' + (i + 1))));
    [...opts.children].forEach((d, i) => d.addEventListener('click', ev => { ev.stopPropagation(); close(); outcome(rt, e, c.options[i]); }));
    box.addEventListener('pointerdown', ev => ev.stopPropagation());
    const t0 = performance.now(), secs = +c.time || 0;
    const timer = secs ? setInterval(() => { const left = 1 - (performance.now() - t0) / (secs * 1000); bar.firstChild.style.width = Math.max(0, left * 100) + '%'; if (left <= 0) { close(); outcome(rt, e, { result: 'fail', value: 'Too slow', text: c.tooSlow || 'You took too long…', icon: '⏰' }); } }, 50) : 0;
    k.ui.appendChild(box); k.modal++; k.modals.push(entry); S(rt).chose = entry;
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) { /* */ }
    Fizz.Audio.play('whoosh', 0.4);
  };
  function outcome(rt, e, op) {
    const r = op.result || 'continue';
    if (rt.vm) rt.vm.broadcast('chose', op.label || '');
    if (r === 'scene' && op.value) { rt.requestLoad(op.value); return; }
    if (r === 'message') { if (op.value && rt.vm) rt.vm.broadcast(op.value); return; }
    if (r === 'fail') { found(rt, 'fails', op.value || op.label || 'A fail', op.icon); card(rt, 'FAIL', op.text || '', [['↺ Try again', () => K7.choice(rt, e.o.name)]]); Fizz.Audio.play('lose', 0.7); return; }
    if (r === 'ending') { found(rt, 'endings', op.value || op.label || 'An ending', op.icon); card(rt, op.value || 'THE END', op.text || '', [['🏆 Endings and fails', () => K7.showFound(rt)], ['↺ Play again', () => rt.requestRestart()]], true); Fizz.Audio.play('win', 0.8); if (rt.vm) rt.vm.broadcast('ending', op.value || ''); return; }
  }
  function card(rt, stamp, text, buttons, good) {
    css(); const k = rt.kit, box = mk('div', 'fz7-fail'), inner = mk('div', '');
    const close = () => { box.remove(); k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== entry); };
    const entry = { el: box, close: () => {}, onKey: () => true };
    inner.append(mk('div', 'stamp' + (good ? ' end' : ''), stamp), mk('p', '', text), mk('div', '', ...buttons.map(([t, f], i) => btn(t, () => { close(); f(); }, i === 0 ? 'go' : ''))));
    box.append(inner); box.addEventListener('pointerdown', ev => ev.stopPropagation());
    k.ui.appendChild(box); k.modal++; k.modals.push(entry);
  }
  // every fail and ending this player has found, kept on this computer
  function allChoices(rt) {
    const out = { fails: new Map(), endings: new Map() };
    for (const sc of (rt.project && rt.project.scenes) || []) for (const o of sc.objects || []) for (const c of o.components || []) if (c.type === 'ChoiceMoment') for (const op of c.options || []) {
      if (op.result === 'fail') out.fails.set(op.value || op.label, op.icon || '💀');
      if (op.result === 'ending') out.endings.set(op.value || op.label, op.icon || '🏁');
      if (+c.time > 0) out.fails.set('Too slow', '⏰');
    }
    return out;
  }
  function found(rt, kind, name, icon) {
    const key = gameKey(rt, 'found'), f = load(key, { fails: {}, endings: {} });
    const isNew = !f[kind][name]; f[kind][name] = Date.now(); save(key, f);
    if (isNew) { const all = allChoices(rt)[kind]; K.toast(rt, `🆕 New ${kind === 'fails' ? 'fail' : 'ending'} found! (${Object.keys(f[kind]).length}/${Math.max(all.size, Object.keys(f[kind]).length)})`); }
    if (rt.vm) rt.vm.broadcast(kind === 'fails' ? 'fail found' : 'ending found', name);
  }
  K7.showFound = function (rt) {
    css(); const k = rt.kit, f = load(gameKey(rt, 'found'), { fails: {}, endings: {} }), all = allChoices(rt);
    const box = mk('div', 'fz7-found'), cardEl = mk('div', 'card');
    const grid = (kind, map) => { const g = mk('div', 'g'); for (const [nm, ic] of map) { const got = !!f[kind][nm]; g.append(mk('div', 'it' + (got ? '' : ' no'), mk('i', '', got ? ic : '❔'), got ? nm : '???')); } return g; };
    const close = () => { box.remove(); k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== entry); };
    const entry = { el: box, close, onKey: key => { if (key === 'escape') close(); return true; } };
    cardEl.append(mk('h2', '', '🏆 Endings and fails'),
      mk('h3', '', `Endings: ${Object.keys(f.endings).filter(x => all.endings.has(x)).length} / ${all.endings.size}`), grid('endings', all.endings),
      mk('h3', '', `Fails: ${Object.keys(f.fails).filter(x => all.fails.has(x)).length} / ${all.fails.size}`), grid('fails', all.fails),
      btn('Close', close, 'go'));
    box.append(cardEl); box.addEventListener('pointerdown', ev => ev.stopPropagation());
    k.ui.appendChild(box); k.modal++; k.modals.push(entry);
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) { /* */ }
  };

  /* =====================================================================
   * HIDE AND SEEK: rounds with hiders and seekers, paint your body, strike a pose
   * ===================================================================== */
  K.def('HideAndSeek', {
    label: 'Hide and seek rounds', cat: 'Multiplayer', icon: 'eye', color: '#c58bff',
    desc: 'Rounds of hide and seek. Seekers are blindfolded while hiders hide (and paint themselves), then seekers click hiders to find them. Seekers win if everyone is found before time runs out. Works online; alone it\'s a practice round.',
    defaults: { hideTime: 40, seekTime: 180, seekers: 1, catchRange: 6, caught: 'seeker', startOn: 'game start', nextRound: 8 },
    fields: [{ k: 'hideTime', label: 'Seconds to hide', type: 'number', step: 5, min: 5 }, { k: 'seekTime', label: 'Seconds to seek', type: 'number', step: 10, min: 10 }, { k: 'seekers', label: 'Seekers each round', type: 'number', step: 1, min: 1 },
      { k: 'catchRange', label: 'Seekers can tag within (m)', type: 'number', step: 0.5, min: 1 }, { k: 'caught', label: 'Found hiders', type: 'select', options: () => [['seeker', 'Join the seekers'], ['out', 'Watch until the next round']] },
      { k: 'startOn', label: 'First round starts on message (empty = right away)', type: 'text' }, { k: 'nextRound', label: 'Next round after (seconds)', type: 'number', step: 1, min: 2 }],
    init(rt, o, c, st) { S(rt).hs = c; if (rt.net) rt.net.color = '#f4f4f4'; if (!String(c.startOn || '').trim() || !(rt.kit.entries || []).some(e => e.c.type === 'Lobby')) setTimeout(() => startRound(rt), 600); }
  });
  const hsNow = rt => K.netNow ? K.netNow(rt) : Date.now();
  function players(rt) {
    const n = rt.net; if (!n) return [{ id: 'me' }];
    const t = Date.now(), out = [{ id: n.id, j: (n.meta || {}).j || n.joined }];
    for (const [pid, ps] of Object.entries(n.tree.players || {})) if (pid !== n.id && ps && t - (ps.t || 0) < 12000) out.push({ id: pid, j: (ps.m || {}).j || ps.t });
    return out.sort((a, b) => (a.j || 0) - (b.j || 0) || (a.id < b.id ? -1 : 1));
  }
  function startRound(rt) {
    const c = S(rt).hs; if (!c || rt.ended) return;
    const pl = players(rt); if (rt.net && pl[0].id !== rt.net.id) return; // the host runs the rounds
    const prev = rt.net ? K.netGet(rt, '__hs') : P(rt).hs;
    const ids = pl.map(x => x.id).sort(() => Math.random() - 0.5), seekers = rt.net && pl.length > 1 ? ids.slice(0, clamp(+c.seekers || 1, 1, pl.length - 1)) : [];
    const t = hsNow(rt), hs = { n: ((prev && prev.n) || 0) + 1, seekers, hideEnd: t + (+c.hideTime || 40) * 1000, seekEnd: t + ((+c.hideTime || 40) + (+c.seekTime || 180)) * 1000 };
    if (rt.net) K.netSet(rt, '__hs', hs); else P(rt).hs = hs;
  }
  K7.team = rt => { const hs = rt.net ? K.netGet(rt, '__hs') : P(rt).hs, p = P(rt), me = myId(rt); if (!hs) return ''; if ((hs.seekers || []).includes(me)) return 'seeker'; if (p.caught.has(me)) return S(rt).hs && S(rt).hs.caught === 'out' ? 'out' : 'seeker'; return 'hider'; };
  function hidersLeft(rt, hs) { return players(rt).filter(x => !(hs.seekers || []).includes(x.id) && !P(rt).caught.has(x.id)).length; }
  function hideSeekTick(rt) {
    const s = S(rt), c = s.hs; if (!c) return;
    const p = P(rt), hs = rt.net ? K.netGet(rt, '__hs') : p.hs; if (!hs || typeof hs !== 'object') return;
    if (p.round !== hs.n) { p.round = hs.n; p.caught = new Set(); p.over = false; resetPaint(rt); if (rt.vm) rt.vm.broadcast('hiding time', K7.team(rt)); if (K7.team(rt) === 'seeker') K.toast(rt, '🙈 You are a SEEKER. Wait while they hide…'); else K.toast(rt, '🎨 You are a HIDER. Paint yourself (P) and hide!'); }
    const t = hsNow(rt), team = K7.team(rt), phase = t < hs.hideEnd ? 'hide' : t < hs.seekEnd ? 'seek' : 'over';
    const left = hidersLeft(rt, hs);
    if (!s.hsEl) { css(); s.hsEl = mk('div', 'fz7-hs'); rt.kit.ui.appendChild(s.hsEl); }
    const secs = Math.max(0, Math.ceil(((phase === 'hide' ? hs.hideEnd : hs.seekEnd) - t) / 1000));
    s.hsEl.textContent = phase === 'hide' ? `${team === 'seeker' ? '🙈 Seekers wait' : '🎨 Hide!'} ${secs}s` : phase === 'seek' ? `🔎 Seeking ${secs}s · Hiders left: ${left}${team === 'seeker' ? ' · click a hider to tag them' : ''}` : (p.won || '');
    // seekers are blindfolded while hiders hide
    const blind = team === 'seeker' && phase === 'hide';
    if (blind && !s.blindEl) { s.blindEl = mk('div', 'fz7-blind'); rt.kit.ui.appendChild(s.blindEl); }
    if (s.blindEl) { if (!blind) { s.blindEl.remove(); s.blindEl = null; } else { s.blindEl.textContent = `🙈 Eyes closed!\n${secs}`; K7.freeze(rt, 0.3, '🙈'); } }
    if (team === 'out' && rt.player) K7.freeze(rt, 0.3, '👻 Found! Watching…');
    if (phase === 'seek' && !p.seekSaid) { p.seekSaid = hs.n; if (rt.vm) rt.vm.broadcast('seeking time'); Fizz.Audio.play('bell', 0.6); }
    const done = (phase === 'seek' && left === 0 && rt.net) || phase === 'over';
    if (done && !p.over) {
      p.over = true; p.seekSaid = 0;
      const seekersWon = left === 0; p.won = seekersWon ? '🔎 The seekers found everyone!' : '🎉 The hiders survived!';
      K.toast(rt, p.won); Fizz.Audio.play(seekersWon === (team !== 'hider') ? 'win' : 'lose', 0.7);
      if (rt.vm) rt.vm.broadcast(seekersWon ? 'seekers win' : 'hiders win');
      setTimeout(() => startRound(rt), (+c.nextRound || 8) * 1000);
    }
    // nobody's name floats over their head in hide and seek
    if (rt.net) for (const av of rt.net.avatars.values()) if (av.tag) av.tag.style.display = 'none';
  }
  function tryTag(rt, ndc) {
    const s = S(rt), n = rt.net; if (!s.hs || !n || K7.team(rt) !== 'seeker') return false;
    const hs = K.netGet(rt, '__hs'); if (!hs || hsNow(rt) < hs.hideEnd || hsNow(rt) > hs.seekEnd) return false;
    const THREE = T(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), rt.camera); rc.far = +s.hs.catchRange || 6;
    const list = [...n.avatars.entries()].filter(([pid, av]) => !(hs.seekers || []).includes(pid) && !P(rt).caught.has(pid) && av.o.visible);
    const hit = rc.intersectObjects(list.map(([, av]) => av.o.node), true)[0]; if (!hit) return false;
    const found = list.find(([, av]) => { let x = hit.object; while (x) { if (x === av.o.node) return true; x = x.parent; } return false; });
    if (!found) return false;
    caught(rt, found[0]); K.netSend(rt, '__fz7 caught', { from: n.id, id: found[0] });
    return true;
  }
  function caught(rt, id) {
    const p = P(rt); if (p.caught.has(id)) return; p.caught.add(id);
    Fizz.Audio.play('ding', 0.8);
    if (id === myId(rt)) { K.toast(rt, '👀 You were found!'); if (rt.vm) rt.vm.broadcast('you were found'); }
    else { const ps = rt.net && (rt.net.tree.players || {})[id]; K.toast(rt, `🔎 ${(ps && ps.name) || 'Someone'} was found!`); if (rt.vm) rt.vm.broadcast('hider found', (ps && ps.name) || ''); }
  }

  /* ---------------- paint your own body ---------------- */
  K.def('BodyPaint', {
    label: 'Paint your body', cat: 'Player', icon: 'brush', color: '#c58bff',
    desc: 'Press P to paint your character: colour swatches, a brush, fill, and an eyedropper that copies any colour you can see in the world. Online, everyone sees your paint. Great for hiding.',
    defaults: { key: 'p', start: '#f4f4f4', flat: true, size: 128 },
    fields: [{ k: 'key', label: 'Key', type: 'text' }, { k: 'start', label: 'Starting colour', type: 'color' }, { k: 'flat', label: 'Look', type: 'bool', text: 'Paint isn\'t shaded, so copied colours match exactly' }, { k: 'size', label: 'Paint detail', type: 'select', options: () => [['64', 'Low'], ['128', 'Medium'], ['256', 'High']] }],
    init(rt, o, c, st) { S(rt).paintC = c; setTimeout(() => prepBody(rt, o, c), 100); }
  });
  // every mesh of a character gets its own canvases (one per side of a box), so paint can go anywhere
  function prepBody(rt, root, c) {
    const THREE = T(), map = new Map(), size = +c.size || 128;
    const objs = rt.objects.filter(x => !x.destroyed && (x === root || isUnder(x, root)));
    for (const ob of objs) ob.node.traverse(m => {
      if (!m.isMesh || map.has(m) || m.userData.fz7paint) return;
      let owner = ob; for (const x of objs) if (x !== ob && x.node !== ob.node && isNodeUnder(m, x.node) && isNodeUnder(x.node, ob.node)) owner = x;
      const faces = m.geometry && m.geometry.groups && m.geometry.groups.length >= 6 ? 6 : 1;
      const base = c.start || (m.material && m.material.color ? '#' + m.material.color.getHexString() : '#ffffff');
      const mats = [];
      for (let f = 0; f < faces; f++) {
        const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size);
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        mats.push(c.flat !== false ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
        mats[f].userData.fz7 = { cv, tex, base };
      }
      m.material = faces === 6 ? mats : mats[0]; m.userData.fz7paint = { part: owner.name, faces };
      map.set(m, owner.name);
    });
    return map;
  }
  const isNodeUnder = (n, root) => { let x = n; while (x) { if (x === root) return true; x = x.parent; } return false; };
  function meshesOf(rt, root) { const out = []; root.node.traverse(m => { if (m.isMesh && m.userData.fz7paint) out.push(m); }); return out; }
  function dab(m, f, u, v, r, color, fill) {
    const mat = Array.isArray(m.material) ? m.material[f || 0] : m.material, d = mat && mat.userData.fz7; if (!d) return;
    const g = d.cv.getContext('2d'), W = d.cv.width;
    g.fillStyle = color;
    if (fill) g.fillRect(0, 0, W, W); else { g.beginPath(); g.arc(u * W, (1 - v) * W, Math.max(1, r * W), 0, Math.PI * 2); g.fill(); }
    d.tex.needsUpdate = true;
  }
  function applyStroke(rt, root, s) { for (const m of meshesOf(rt, root)) if (m.userData.fz7paint.part === s.p) { dab(m, s.f, s.u, s.v, s.r, s.c, s.k === 'f'); return; } }
  function resetPaint(rt) {
    const roots = [rt.player].concat(rt.net ? [...rt.net.avatars.values()].map(a => a.o) : []).filter(Boolean);
    for (const r of roots) for (const m of meshesOf(rt, r)) for (const mat of [].concat(m.material)) { const d = mat.userData.fz7; if (d) { const g = d.cv.getContext('2d'); g.fillStyle = d.base; g.fillRect(0, 0, d.cv.width, d.cv.width); d.tex.needsUpdate = true; } }
  }
  K7.paintMode = function (rt, on) {
    const s = S(rt), c = s.paintC, pl = rt.player; if (!c || !pl) return;
    if (on === undefined) on = !s.paint;
    if (!on) { if (s.paint) { s.paint.ui.remove(); s.paint.cur.remove(); if (pl.ctrl && s.paint.view) { pl.ctrl.view = s.paint.view; pl.ctrl.distance = s.paint.dist; } s.paint = null; rt.kit.modal = Math.max(0, rt.kit.modal - 1); } return; }
    if (s.paint) return;
    if (s.hs && K7.team(rt) !== 'hider') { K.toast(rt, 'Only hiders can paint'); return; }
    css(); if (!meshesOf(rt, pl).length) prepBody(rt, pl, c);
    const P2 = s.paint = { color: '#7a5c3e', tool: 'brush', size: 0.08, view: pl.ctrl && pl.ctrl.view, dist: pl.ctrl && pl.ctrl.distance };
    if (pl.ctrl) { pl.ctrl.view = 'third'; pl.ctrl.distance = 2.6; }
    const ui = mk('div', 'fz7-paint'), cur = mk('div', 'cur'), sw = mk('div', 'sw');
    for (const col of ['#f4f4f4', '#1e1e22', '#7a5c3e', '#c9a36b', '#5b8c3a', '#2f6f4f', '#3a6fd8', '#8fc7ff', '#d8323c', '#ff9d2e', '#ffd23f', '#9a9aa5']) { const b = mk('button'); b.style.background = col; b.addEventListener('click', e => { e.stopPropagation(); P2.color = col; cur.style.background = col; }); sw.append(b); }
    cur.style.background = P2.color;
    const tools = mk('div', 'row'); const tb = {};
    for (const [k, t] of [['brush', '🖌️ Brush'], ['fill', '🪣 Fill'], ['pick', '💧 Copy']]) { tb[k] = btn(t, () => { P2.tool = k; for (const x of Object.values(tb)) x.classList.remove('on'); tb[k].classList.add('on'); }); tools.append(tb[k]); }
    tb.brush.classList.add('on');
    const size = mk('input'); size.type = 'range'; size.min = 0.02; size.max = 0.3; size.step = 0.01; size.value = P2.size; size.addEventListener('input', () => { P2.size = +size.value; });
    ui.append(mk('b', '', '🎨 Paint yourself'), cur, sw, tools, mk('small', '', 'Brush size'), size, mk('div', 'row', btn('⟲', () => { if (pl.ctrl) pl.ctrl.yaw += 0.6; }), btn('⟳', () => { if (pl.ctrl) pl.ctrl.yaw -= 0.6; }), btn('✓ Done', () => K7.paintMode(rt, false), 'go')),
      mk('small', '', '💧 Copy: click anything to pick up its colour. Drag on your body to paint.'));
    const ov = mk('div', 'fz7-paintcur');
    const ndc = e => { const r = rt.canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }; };
    const paintAt = e => {
      const q = ndc(e);
      if (P2.tool === 'pick') { s.pick = { x: q.x, y: q.y, done: col => { P2.color = col; cur.style.background = col; tb.brush.click(); } }; return; }
      const THREE = T(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(q.x, q.y), rt.camera);
      const hit = rc.intersectObjects(meshesOf(rt, pl), false)[0]; if (!hit || !hit.uv) return;
      const f = hit.face && hit.face.materialIndex || 0, part = hit.object.userData.fz7paint.part;
      const stroke = { p: part, f, u: +hit.uv.x.toFixed(3), v: +hit.uv.y.toFixed(3), r: P2.size / 2, c: P2.color, k: P2.tool === 'fill' ? 'f' : 'd' };
      dab(hit.object, f, stroke.u, stroke.v, stroke.r, stroke.c, stroke.k === 'f');
      (s.paintOut = s.paintOut || []).push(stroke);
    };
    let down = false;
    ov.addEventListener('pointerdown', e => { e.stopPropagation(); down = true; paintAt(e); });
    ov.addEventListener('pointermove', e => { if (down && P2.tool === 'brush') paintAt(e); });
    window.addEventListener('pointerup', () => { down = false; });
    rt.kit.ui.append(ov, ui); P2.ui = ui; P2.cur = ov; rt.kit.modal++;
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (er) { /* */ }
  };
  function paintFlush(rt) {
    const s = S(rt); if (!s.paintOut || !s.paintOut.length || !rt.net || rt.time - (s.paintAt || -9) < 0.12) return;
    s.paintAt = rt.time; const list = s.paintOut.splice(0, 60);
    K.netSend(rt, '__fz7 paint', { from: rt.net.id, s: list });
  }
  function readPick(rt) {
    const s = S(rt); if (!s.pick || !rt.renderer) return;
    const q = s.pick; s.pick = null;
    try {
      const gl = rt.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4);
      gl.readPixels(Math.round((q.x + 1) / 2 * w), Math.round((q.y + 1) / 2 * h), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      q.done('#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join(''));
      Fizz.Audio.play('blip', 0.5);
    } catch (e) { /* */ }
  }

  /* ---------------- poses: 1 stand, 2 curl up, 3 arms up, 4 arms out ---------------- */
  K.def('Poses', {
    label: 'Poses', cat: 'Player', icon: 'user', color: '#c58bff',
    desc: 'Press 1–4 to hold a pose (stand, curl into a ball, arms up, arms out). Moving lets go. Online, everyone sees your pose. Great for blending in.',
    defaults: {}, fields: [],
    init(rt, o, c, st) { S(rt).poses = true; }
  });
  function poseApply(rt, root, pose) {
    if (!root || root.destroyed) return;
    const s = S(rt), key = root.id || root.name, prev = (s.posed = s.posed || {})[key] || 0;
    const ball = pose === 2;
    if ((prev === 2) !== ball) { root.node.scale.x *= ball ? 1.15 : 1 / 1.15; root.node.scale.y *= ball ? 0.55 : 1 / 0.55; root.node.scale.z *= ball ? 1.15 : 1 / 1.15; }
    s.posed[key] = pose;
    if (pose === 3 || pose === 4) for (const nm of ['Arm L', 'Arm R']) { const a = rt.objects.find(x => x.name === nm && !x.destroyed && isUnder(x, root)); if (!a) continue; if (pose === 3) { a.node.rotation.x = Math.PI; a.node.rotation.z = 0; } else { a.node.rotation.x = 0; a.node.rotation.z = (nm === 'Arm L' ? -1 : 1) * Math.PI / 2; } }
  }
  function posesTick(rt) {
    const s = S(rt); if (!s.poses) return;
    const p = P(rt);
    if (p.pose && ['w', 'a', 's', 'd', 'space', 'up', 'down', 'left', 'right'].some(k => rt.keys.has(k))) setPose(rt, 0);
    if (rt.player) poseApply(rt, rt.player, p.pose || 0);
    if (rt.net) for (const [pid, av] of rt.net.avatars) { const ps = (rt.net.tree.players || {})[pid]; poseApply(rt, av.o, (ps && ps.m && ps.m.pose) || 0); }
    if (!s.poseEl) { css(); s.poseEl = mk('div', 'fz7-poses'); rt.kit.ui.appendChild(s.poseEl); }
    const sig = String(p.pose || 0); if (s.poseSig !== sig) { s.poseSig = sig; s.poseEl.innerHTML = ''; ['1 Stand', '2 Ball', '3 Arms up', '4 Arms out'].forEach((t, i) => s.poseEl.append(mk('span', (p.pose || 0) === (i ? i + 1 : 0) || (!p.pose && !i) ? 'on' : '', t))); }
  }
  function setPose(rt, n) { const p = P(rt); p.pose = n <= 1 ? 0 : n; if (rt.net) rt.net.meta = Object.assign({}, rt.net.meta, { pose: p.pose }); }


  /* ---------------- a moving vehicle: the world outside slides past, the floor bumps ---------------- */
  K.def('RideAlong', {
    label: 'Moving vehicle (scenery slides past)', cat: 'Gameplay', icon: 'car', color: '#ff9d2e',
    desc: 'Makes it feel like you are driving: every child of this object slides past (and loops round), and the ride gets bumpy now and then.',
    defaults: { speed: 12, length: 120, bumps: 0.18, bumpEvery: 3 },
    fields: [{ k: 'speed', label: 'Speed', type: 'number', step: 1 }, { k: 'length', label: 'Loop length (m)', type: 'number', step: 10, min: 10 }, { k: 'bumps', label: 'Bump strength', type: 'number', step: 0.05, min: 0 }, { k: 'bumpEvery', label: 'Bump about every (seconds)', type: 'number', step: 0.5, min: 0.5 }],
    init(rt, o, c, st) { st.kids = rt.objects.filter(x => x.parent === o); st.next = 2; st.t = 0; },
    update(rt, o, c, st, dt) {
      const L2 = +c.length || 120, half = L2 / 2, v = (+c.speed || 0) * dt;
      for (const k of st.kids) { if (k.destroyed) continue; const p = k.node.position; p.x -= v; if (p.x < -half) p.x += L2; }
      st.t += dt; if (+c.bumps > 0 && st.t > st.next && !rt.ended) { st.t = 0; st.next = (+c.bumpEvery || 3) * (0.5 + Math.random()); rt.shakeAmt = +c.bumps * (0.6 + Math.random() * 0.8); rt.shakeDur = rt.shakeT = 0.25; if (Math.random() < 0.3) Fizz.Audio.play('thud', 0.25); }
    }
  });
  K7.darkness = function (rt, secs) {
    css(); const d = mk('div', ''); Object.assign(d.style, { position: 'absolute', inset: 0, background: '#000', opacity: 0.88, zIndex: 40, pointerEvents: 'none', transition: 'opacity .4s' });
    rt.kit.ui.appendChild(d); Fizz.Audio.play('whoosh', 0.5); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 450); }, clamp(+secs || 4, 0.5, 60) * 1000);
  };
  /* =====================================================================
   * wiring
   * ===================================================================== */
  K.hook('attach', rt => {
    css();
    const K3 = Fizz.Kit3; if (K3 && K3.mainExtra && !K3._fz7) { K3._fz7 = true; K3.mainExtra.push((rt2, card, b) => { const all = allChoices(rt2); if (all.fails.size || all.endings.size) card.append(b('🏆 Endings and fails', () => { K3.pause(rt2, false); K7.showFound(rt2); }, true)); }); }
  });
  K.hook('pre', rt => { if (!rt.kit) return; carryTick(rt); freezeTick(rt); hideSeekTick(rt); });
  K.hook('post', rt => { if (!rt.kit) return; shardTick(rt); posesTick(rt); paintFlush(rt); });
  K.hook('render', rt => { if (rt.k7) readPick(rt); });
  K.hook('pointer', (rt, ndc) => {
    const s = S(rt);
    if (s.carry) { drop(rt, true); return true; }
    return tryTag(rt, ndc);
  });
  K.hook('key', (rt, key) => {
    const s = S(rt), k = rt.kit; if (!k || k.chatInput || rt.ended) return false;
    if (s.paint && (key === 'escape' || key === String((s.paintC || {}).key || 'p'))) { K7.paintMode(rt, false); return true; }
    if (k.modal) return false;
    if (s.carry && key === 'q') { drop(rt); return true; }
    if (s.paintC && key === String(s.paintC.key || 'p').toLowerCase()) { K7.paintMode(rt, true); return true; }
    if (s.poses && /^[1-4]$/.test(key)) { setPose(rt, +key); return true; }
    return false;
  });
  K.hook('message', (rt, m, data) => {
    if (typeof m !== 'string' || !rt.kit) return;
    const s = S(rt);
    if (s.hs && String(s.hs.startOn || '').trim() && L.sameText(m, s.hs.startOn)) startRound(rt);
    for (const e of rt.kit.entries) if (e.c.type === 'ChoiceMoment' && e.c.openOn === 'message' && e.c.message && L.sameText(m, e.c.message)) K7.choice(rt, e.o.name);
    if (!m.startsWith('__fz7 ') || !data || typeof data !== 'object' || data.from === myId(rt)) return;
    if (m === '__fz7 caught') caught(rt, data.id);
    else if (m === '__fz7 paint' && rt.net) { const av = rt.net.avatars.get(data.from); if (!av) return; if (!meshesOf(rt, av.o).length) prepBody(rt, av.o, s.paintC || { start: '#f4f4f4', flat: true }); for (const st of data.s || []) applyStroke(rt, av.o, st); }
  });
  K.hook('dispose', rt => {
    // a restart sets the game clock back to 0, so a trap/detention timer from before would keep you stuck at the old spot
    if (rt.k7p) { rt.k7p.freezeUntil = 0; rt.k7p.freezePos = null; }
    const s = rt.k7; if (!s) return;
    if (s.carry) drop(rt);
    for (const x of s.shards) { try { rt.scene.remove(x.mesh); rt.world.removeBody(x.body); } catch (e) { /* */ } }
    for (const el2 of [s.stuckEl, s.hsEl, s.blindEl, s.poseEl]) if (el2) el2.remove();
    if (s.paint) { s.paint.ui.remove(); s.paint.cur.remove(); }
    rt.k7 = null;
  });

  K.command((rt, def) => {
    const txt = a => a === undefined || a === null ? '' : L.toText(a);
    const objArg = a => L.isObj(a) ? a : rt.findByName(txt(a));
    def('makeNoise', (ctx, t, a) => { const o = t || rt.player; if (o) K7.noise(rt, rt.posOf(o), a[0] === undefined ? 1.5 : +a[0]); }, { global: true, member: true });
    def('smash', (ctx, t, a) => { const o = a.length ? objArg(a[0]) : t; if (o) K7.smash(rt, o); }, { global: true });
    def('freezePlayer', (ctx, t, a) => { K7.freeze(rt, +a[0] || 2, txt(a[1]) || 'Stuck!'); }, { global: true });
    def('detention', (ctx, t, a) => { K.detention(rt, txt(a[0]), +a[1] || 10); }, { global: true });
    def('openQuiz', (ctx, t, a) => { K7.openQuiz(rt, a.length ? txt(a[0]) : ''); }, { global: true });
    def('showChoice', (ctx, t, a) => { K7.choice(rt, a.length ? txt(a[0]) : ''); }, { global: true });
    def('showEndings', () => { K7.showFound(rt); }, { global: true });
    def('myTeam', () => K7.team(rt), { global: true });
    def('newRound', () => { startRound(rt); }, { global: true });
    def('paintMode', () => { K7.paintMode(rt, true); }, { global: true });
    def('darkness', (ctx, t, a) => { K7.darkness(rt, a[0] === undefined ? 4 : +a[0]); }, { global: true });
    def('setPose', (ctx, t, a) => { setPose(rt, +a[0] || 1); }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit7', fn: FizzKit7Module });
FizzKit7Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
