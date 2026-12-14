/*!
 * Fizz Studio — gameplay kit, part 4
 * Joints (hinges, springs, ropes, chains), surfaces (ice, rubber, mud),
 * water and buoyancy, cloth, speedrun timers, ghost replays, leaderboards,
 * automatic quality and draw-call merging so games run on anything.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit4Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, U = Fizz.Util, K = Fizz.Kit, el = K.el;
  const T = () => Fizz.libs.THREE;
  const K4 = Fizz.Kit4 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ensure = rt => rt.k4 || (rt.k4 = { joints: [], waters: [], cloths: [], sr: null, perf: { frames: [], pr: 0, low: 0, good: 0, manual: false, shadowsOff: false } });

  const CSS = `
.fz4-timer{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(10,8,14,.72);color:#fff;padding:6px 14px;border-radius:999px;font:800 20px "JetBrains Mono",monospace;z-index:30;display:flex;gap:10px;align-items:center}
.fz4-timer small{font:700 13px "Nunito",sans-serif;opacity:.8}.fz4-timer .good{color:#7ed957}.fz4-timer .bad{color:#ff6b6b}
.fz4-board{position:absolute;inset:0;display:grid;place-items:center;background:rgba(8,5,10,.6);z-index:80;pointer-events:auto;font-family:"Nunito",sans-serif}
.fz4-board .c{background:#1c1420;color:#fff;border-radius:18px;padding:18px 20px;width:min(380px,92vw);box-shadow:0 20px 60px rgba(0,0,0,.5)}
.fz4-board h3{margin:0 0 6px;font:400 26px "Lilita One",sans-serif}.fz4-board ol{margin:8px 0;padding-left:22px;max-height:260px;overflow:auto}.fz4-board li{margin:3px 0}
.fz4-board input{width:100%;padding:8px 10px;border-radius:10px;border:0;margin:6px 0;font:700 15px "Nunito",sans-serif}
.fz4-board button{background:#ff4f5a;color:#fff;border:0;border-radius:99px;padding:8px 14px;font:800 14px "Nunito",sans-serif;cursor:pointer;margin:4px 4px 0 0}
.fz4-board .me{color:#ffd166;font-weight:800}
.fz4-water{position:absolute;inset:0;pointer-events:none;background:rgba(40,120,200,.28);mix-blend-mode:multiply;z-index:6;transition:opacity .2s}`;
  let cssDone = false;
  const css = () => { if (cssDone || typeof document === 'undefined') return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

  /* ================================================================ Joints */
  const JOINT_KINDS = [['hinge', 'Hinge (door, swing, wheel)'], ['spring', 'Spring (bouncy)'], ['rope', 'Rope (slack until pulled tight)'], ['chain', 'Chain (links you can see)'], ['ball', 'Ball joint (turns any way)'], ['fixed', 'Glue (stuck together)']];
  K.def('Joint', {
    label: 'Joint (hinge, spring, rope, chain)', cat: 'Physics', icon: 'physics', color: 'var(--sky)',
    desc: 'Connects this object (it needs a Rigidbody) to another object or to a point in the world. Hinges swing, springs bounce, ropes and chains hang and swing.',
    defaults: { kind: 'hinge', connectTo: '', anchor: [0, 0.5, 0], axis: 'y', length: 0, stiffness: 60, damping: 2, motor: 0, links: 8, show: true, color: '#8d6e63', thickness: 0.05 },
    fields: [
      { k: 'kind', label: 'Kind', type: 'select', options: () => JOINT_KINDS },
      { k: 'connectTo', label: 'Connect to', type: 'object', hint: 'Leave empty to hang it from a point in the world' },
      { k: 'anchor', label: 'Attach point', type: 'vec3', hint: 'Where on this object it is attached (0.5 = its edge)' },
      { k: 'axis', label: 'Hinge axis', type: 'select', options: () => [['y', 'Up (doors, gates)'], ['x', 'Sideways (swings, flaps)'], ['z', 'Forward (wheels, fans)']], when: c => c.kind === 'hinge' },
      { k: 'motor', label: 'Motor speed', type: 'number', step: 10, hint: 'Degrees per second; 0 = no motor', when: c => c.kind === 'hinge' },
      { k: 'length', label: 'Length', type: 'number', step: 0.1, min: 0, hint: '0 = the distance they start at', when: c => ['spring', 'rope', 'chain'].includes(c.kind) },
      { k: 'stiffness', label: 'Stiffness', type: 'number', step: 5, min: 0, when: c => c.kind === 'spring' },
      { k: 'damping', label: 'Damping', type: 'number', step: 0.5, min: 0, when: c => c.kind === 'spring' },
      { k: 'links', label: 'Links', type: 'number', step: 1, min: 2, when: c => c.kind === 'chain' },
      { k: 'show', label: 'Show it', type: 'bool', text: 'Draw the rope, spring or chain', when: c => ['spring', 'rope', 'chain'].includes(c.kind) },
      { k: 'color', label: 'Colour', type: 'color', when: c => ['spring', 'rope', 'chain'].includes(c.kind) },
      { k: 'thickness', label: 'Thickness', type: 'number', step: 0.01, min: 0.005, when: c => ['spring', 'rope', 'chain'].includes(c.kind) }
    ],
    init(rt, o, c, st) { ensure(rt); st.pending = true; },
    update(rt, o, c, st) { if (st.pending) { st.pending = false; makeJoint(rt, o, c, st); } if (st.j) drawJoint(rt, st.j); },
    dispose(rt, o, c, st) { if (st.j) removeJoint(rt, st.j); }
  });
  function worldAnchorBody(rt, p) { const CANNON = rt.CANNON; const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC }); b.position.set(p.x, p.y, p.z); rt.world.addBody(b); return b; }
  function makeJoint(rt, o, c, st) {
    const CANNON = rt.CANNON, THREE = T();
    if (!o.body) { rt.log(`"${o.name}" has a Joint but no Rigidbody, so nothing can swing. Add a Rigidbody to it.`, 'warn'); return; }
    const s = o.node.getWorldScale(new THREE.Vector3());
    const a = Array.isArray(c.anchor) ? c.anchor : [0, 0.5, 0];
    const pivotA = new CANNON.Vec3((+a[0] || 0) * s.x, (+a[1] || 0) * s.y, (+a[2] || 0) * s.z);
    const pivotWorld = new THREE.Vector3(+a[0] || 0, +a[1] || 0, +a[2] || 0); o.node.localToWorld(pivotWorld);
    let other = c.connectTo ? rt.findByName(c.connectTo) : null;
    if (c.connectTo && !other) rt.log(`Joint on "${o.name}" can't find "${c.connectTo}". It hangs from the world instead.`, 'warn');
    let bodyB, pivotB, made = [], anchorObj = null;
    if (other && other.body) { bodyB = other.body; const lp = other.node.worldToLocal(pivotWorld.clone()); const os = other.node.getWorldScale(new THREE.Vector3()); pivotB = new CANNON.Vec3(lp.x * os.x, lp.y * os.y, lp.z * os.z); anchorObj = other; }
    else { const hang = +c.length > 0 ? +c.length : 2; const ap = other ? other.node.getWorldPosition(new THREE.Vector3()) : (c.kind === 'hinge' || c.kind === 'ball' || c.kind === 'fixed' ? pivotWorld : pivotWorld.clone().add(new THREE.Vector3(0, hang, 0))); bodyB = worldAnchorBody(rt, ap); made.push(bodyB); pivotB = new CANNON.Vec3(0, 0, 0); anchorObj = other; }
    const worldB = () => { const v = new CANNON.Vec3(); bodyB.pointToWorldFrame(pivotB, v); return v; };
    const worldA = () => { const v = new CANNON.Vec3(); o.body.pointToWorldFrame(pivotA, v); return v; };
    const j = { o, c, kind: c.kind, bodyA: o.body, bodyB, pivotA, pivotB, made, cons: [], worldA, worldB, links: [] };
    const d0 = worldA().vsub(worldB()).length();
    const len = +c.length > 0 ? +c.length : Math.max(0.05, d0);
    if (c.kind === 'hinge') {
      const ax = c.axis === 'x' ? new CANNON.Vec3(1, 0, 0) : c.axis === 'z' ? new CANNON.Vec3(0, 0, 1) : new CANNON.Vec3(0, 1, 0);
      const axB = new CANNON.Vec3(); bodyB.quaternion.inverse().vmult(o.body.quaternion.vmult(ax), axB);
      const h = new CANNON.HingeConstraint(o.body, bodyB, { pivotA, axisA: ax, pivotB, axisB: axB });
      if (+c.motor) { h.enableMotor(); h.setMotorSpeed(+c.motor * Math.PI / 180); h.setMotorMaxForce(200); }
      j.cons.push(h);
    } else if (c.kind === 'ball') j.cons.push(new CANNON.PointToPointConstraint(o.body, pivotA, bodyB, pivotB));
    else if (c.kind === 'fixed') j.cons.push(new CANNON.LockConstraint(o.body, bodyB));
    else if (c.kind === 'spring') {
      j.spring = new CANNON.Spring(o.body, bodyB, { restLength: len, stiffness: +c.stiffness || 60, damping: +c.damping || 2, localAnchorA: pivotA, localAnchorB: pivotB });
      j.pre = () => j.spring.applyForce(); rt.world.addEventListener('preStep', j.pre);
    } else if (c.kind === 'rope') {
      j.len = len;
      j.pre = () => { // only pulls when tight
        const pa = worldA(), pb = worldB(), d = pa.vsub(pb), dist = d.length();
        if (dist <= j.len || dist < 1e-6) return;
        const n = d.scale(1 / dist), over = dist - j.len;
        const va = o.body.velocity.dot(n), vb = bodyB.type === CANNON.Body.DYNAMIC ? bodyB.velocity.dot(n) : 0;
        const rel = va - vb, ma = o.body.invMass, mb = bodyB.type === CANNON.Body.DYNAMIC ? bodyB.invMass : 0, wsum = ma + mb || 1;
        const imp = (rel > 0 ? rel : 0) + over * 8;
        o.body.velocity.vsub(n.scale(imp * ma / wsum), o.body.velocity);
        if (mb) bodyB.velocity.vadd(n.scale(imp * mb / wsum), bodyB.velocity);
      };
      rt.world.addEventListener('preStep', j.pre);
    } else if (c.kind === 'chain') {
      const n = clamp(Math.round(+c.links || 8), 2, 40), pa = worldA(), pb = worldB();
      let prev = bodyB, prevPivot = pivotB;
      const segLen = len / n;
      for (let i = 1; i < n; i++) {
        const t = i / n, p = new CANNON.Vec3(pb.x + (pa.x - pb.x) * t, pb.y + (pa.y - pb.y) * t, pb.z + (pa.z - pb.z) * t);
        const lb = new CANNON.Body({ mass: 0.15, linearDamping: 0.15, angularDamping: 0.6 }); lb.addShape(new CANNON.Sphere(Math.max(0.03, +c.thickness || 0.05))); lb.position.copy(p);
        lb.collisionFilterGroup = 8; lb.collisionFilterMask = 1; rt.world.addBody(lb); made.push(lb); j.links.push(lb);
        const dc = new CANNON.DistanceConstraint(prev, lb, segLen); j.cons.push(dc); prev = lb; prevPivot = null; void prevPivot;
      }
      j.cons.push(new CANNON.PointToPointConstraint(o.body, pivotA, prev, new CANNON.Vec3(0, 0, 0)));
    }
    for (const cn of j.cons) rt.world.addConstraint(cn);
    if (c.show !== false && ['spring', 'rope', 'chain'].includes(c.kind)) {
      const mat = new THREE.MeshStandardMaterial({ color: c.color || '#8d6e63', roughness: 0.8 });
      j.tube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), mat); j.tube.castShadow = true;
      if (c.kind === 'chain') { j.linkMeshes = j.links.concat([null]).map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.28, 6, 10), mat); m.castShadow = true; rt.scene.add(m); return m; }); }
      else if (c.kind === 'spring') { j.coil = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: c.color || '#9aa5b1' })); rt.scene.add(j.coil); }
      else rt.scene.add(j.tube);
    }
    void anchorObj;
    st.j = j; rt.k4.joints.push(j);
  }
  function seg(mesh, a, b, r) {
    const THREE = T(); const A = new THREE.Vector3(a.x, a.y, a.z), B = new THREE.Vector3(b.x, b.y, b.z), d = B.clone().sub(A), len = d.length();
    mesh.position.copy(A).add(B).multiplyScalar(0.5); mesh.scale.set(r, Math.max(0.001, len), r);
    if (len > 1e-6) mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  function drawJoint(rt, j) {
    const THREE = T(), r = +j.c.thickness || 0.05;
    if (j.kind === 'rope' && j.tube) {
      const pa = j.worldA(), pb = j.worldB(), dist = pa.vsub(pb).length(), slack = Math.max(0, j.len - dist);
      if (!j.curve) { j.curve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), 12, r, 6), j.tube.material); rt.scene.add(j.curve); j.tube.visible = false; }
      const mid = new THREE.Vector3((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - slack * 0.45, (pa.z + pb.z) / 2);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(pa.x, pa.y, pa.z), mid, new THREE.Vector3(pb.x, pb.y, pb.z));
      j.curve.geometry.dispose(); j.curve.geometry = new THREE.TubeGeometry(curve, 14, r, 6);
    } else if (j.kind === 'chain' && j.linkMeshes) {
      const pts = [j.worldB()].concat(j.links.map(b => b.position), [j.worldA()]);
      for (let i = 0; i < j.linkMeshes.length; i++) { const a = pts[i], b = pts[i + 1]; if (!a || !b) continue; const m = j.linkMeshes[i]; const A = new THREE.Vector3(a.x, a.y, a.z), B = new THREE.Vector3(b.x, b.y, b.z); m.position.copy(A).add(B).multiplyScalar(0.5); const d = B.clone().sub(A); const L2 = d.length(); m.scale.set(Math.max(r * 1.6, L2 * 0.5), Math.max(r * 2.2, L2 * 0.62), r * 1.5); if (L2 > 1e-6) { m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.rotateY(i % 2 ? Math.PI / 2 : 0); } }
    } else if (j.kind === 'spring' && j.coil) {
      const pa = j.worldA(), pb = j.worldB(), A = new THREE.Vector3(pb.x, pb.y, pb.z), B = new THREE.Vector3(pa.x, pa.y, pa.z), d = B.clone().sub(A), len = d.length();
      const up = Math.abs(d.y) / (len || 1) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(d, up).normalize(), s2 = new THREE.Vector3().crossVectors(d, s1).normalize();
      const pts = []; const turns = 10, R = Math.max(0.08, r * 3);
      for (let i = 0; i <= turns * 12; i++) { const t = i / (turns * 12), ang = t * turns * Math.PI * 2; pts.push(A.clone().addScaledVector(d, t).addScaledVector(s1, Math.cos(ang) * R).addScaledVector(s2, Math.sin(ang) * R)); }
      j.coil.geometry.dispose(); j.coil.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    }
  }
  function removeJoint(rt, j) {
    for (const cn of j.cons) try { rt.world.removeConstraint(cn); } catch (e) { /* */ }
    if (j.pre) rt.world.removeEventListener('preStep', j.pre);
    for (const b of j.made) try { rt.world.removeBody(b); } catch (e) { /* */ }
    for (const m of [j.tube, j.curve, j.coil].concat(j.linkMeshes || [])) if (m) { m.parent && m.parent.remove(m); m.geometry && m.geometry.dispose(); }
  }

  /* ================================================================ Surfaces */
  const SURFACES = {
    normal: { friction: 0.5, bounce: 0, grip: 1, speed: 1 },
    ice: { friction: 0.02, bounce: 0, grip: 0.07, speed: 1.1 },
    rubber: { friction: 0.9, bounce: 0.85, grip: 1, speed: 1, pbounce: 0.75 },
    mud: { friction: 1, bounce: 0, grip: 1, speed: 0.45 },
    sand: { friction: 0.8, bounce: 0, grip: 0.8, speed: 0.75 },
    trampoline: { friction: 0.6, bounce: 0.95, grip: 1, speed: 1, pbounce: 1.05 },
    sticky: { friction: 2, bounce: 0, grip: 1.4, speed: 0.6 },
    conveyor: { friction: 0.6, bounce: 0, grip: 1, speed: 1 }
  };
  K.def('Surface', {
    label: 'Surface (ice, rubber, mud…)', cat: 'Physics', icon: 'collider', color: 'var(--sky)',
    desc: 'What it feels like to stand on or bump into: slippery ice, bouncy rubber, slow mud, sand, trampolines, sticky goo or a moving conveyor belt.',
    defaults: { kind: 'ice', push: [2, 0, 0] },
    fields: [{ k: 'kind', label: 'Surface', type: 'select', options: () => [['ice', 'Ice (slippery)'], ['rubber', 'Rubber (bouncy)'], ['mud', 'Mud (slow)'], ['sand', 'Sand (a bit slow)'], ['trampoline', 'Trampoline (big bounce)'], ['sticky', 'Sticky goo'], ['conveyor', 'Conveyor belt (moves you)'], ['normal', 'Normal']] },
      { k: 'push', label: 'Belt speed', type: 'vec3', when: c => c.kind === 'conveyor', hint: 'Which way and how fast it carries you' }],
    init(rt, o, c, st) {
      const sf = SURFACES[c.kind] || SURFACES.normal;
      if (st && !st.saved) { st.saved = true; st.surf0 = o.surface || null; st.mat0 = o.body ? o.body.material : null; }
      o.surface = { grip: sf.grip, speed: sf.speed, bounce: sf.pbounce || 0 };
      if (o.body) o.body.material = rt.getMaterial(sf.friction, sf.bounce, false);
    },
    // switched off with disable "Surface": back to a plain floor; switched on: ice/mud/... again
    onSwitch(rt, o, c, st, on) {
      if (on) { this.init(rt, o, c, st); return; }
      o.surface = st.surf0 || null; if (o.body && st.mat0) o.body.material = st.mat0;
    },
    update(rt, o, c) {
      if (c.kind !== 'conveyor' || !rt.player || !rt.player.ctrl) return;
      const pc = rt.player.ctrl; if (!pc.grounded || !pc.groundBody || pc.groundBody.rto !== o) return;
      const v = Array.isArray(c.push) ? c.push : [2, 0, 0]; const b = rt.player.body;
      b.position.x += (+v[0] || 0) * rt.dt; b.position.z += (+v[2] || 0) * rt.dt;
    }
  });

  /* ================================================================ Water & buoyancy */
  K.def('Water', {
    label: 'Water (swim + float)', cat: 'Physics', icon: 'sphere', color: 'var(--sky)',
    desc: 'Turns this box into water. Things with a Rigidbody float or sink, the player can swim (Space to swim up), and the screen turns blue underwater.',
    defaults: { float: 1.2, drag: 1.5, swim: true, color: '#3aa0ff', see: 0.55, splash: true },
    fields: [{ k: 'float', label: 'Float strength', type: 'number', step: 0.1, min: 0, hint: '1 = just floats, 0.5 sinks slowly, 2 bobs up fast' }, { k: 'drag', label: 'Thickness', type: 'number', step: 0.1, min: 0 },
      { k: 'swim', label: 'Swimming', type: 'bool', text: 'The player can swim in it' }, { k: 'color', label: 'Colour', type: 'color' }, { k: 'see', label: 'See-through', type: 'number', step: 0.05, min: 0.05, max: 1 }, { k: 'splash', label: 'Splashes', type: 'bool', text: 'Splash sound and bubbles' }],
    init(rt, o, c, st) {
      ensure(rt); css();
      if (o.body && o.bodyInWorld !== false) { try { rt.world.removeBody(o.body); } catch (e) { /* */ } o.bodyInWorld = false; }
      o.node.traverse(m => { if (m.isMesh && m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = clamp(+c.see || 0.55, 0.05, 1); if (m.material.color) m.material.color.set(c.color || '#3aa0ff'); m.material.depthWrite = false; m.castShadow = false; } });
      st.inside = new Set(); rt.k4.waters.push({ o, c, st });
      st.pre = () => waterStep(rt, o, c, st, rt.world.dt || 1 / 60); rt.world.addEventListener('preStep', st.pre);
    },
    update(rt, o, c, st) {
      const THREE = T();
      const inv = new THREE.Matrix4().copy(o.node.matrixWorld).invert();
      const local = v => new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(inv);
      const inBox = lp => Math.abs(lp.x) <= 0.5 && Math.abs(lp.z) <= 0.5 && lp.y <= 0.5 && lp.y >= -0.5;
      const under = inBox(local(rt.camera.position));
      if (!st.tint) { st.tint = el('div', 'fz4-water'); rt.kit.ui.appendChild(st.tint); }
      st.tint.style.opacity = under ? '1' : '0'; if (under) st.tint.style.background = (c.color || '#3aa0ff') + '55';
    },
    dispose(rt, o, c, st) { if (st.tint) st.tint.remove(); if (st.pre) rt.world.removeEventListener('preStep', st.pre); }
  });
  function waterStep(rt, o, c, st, dt) {
      const THREE = T(), g = Math.abs(rt.world.gravity.y) || 18;
      const inv = new THREE.Matrix4().copy(o.node.matrixWorld).invert();
      const top = new THREE.Vector3(0, 0.5, 0).applyMatrix4(o.node.matrixWorld).y;
      const local = v => new THREE.Vector3(v.x, v.y, v.z).applyMatrix4(inv);
      for (const d of rt.dynamics) {
        const b = d.body; if (!b || d.destroyed || d.bodyInWorld === false) continue;
        const lp = local(b.position);
        if (!(Math.abs(lp.x) <= 0.5 && Math.abs(lp.z) <= 0.5 && lp.y <= 0.7 && lp.y >= -0.5)) { if (st.inside.has(d)) st.inside.delete(d); continue; }
        if (!st.inside.has(d)) { st.inside.add(d); if (c.splash !== false && Math.abs(b.velocity.y) > 2) { Fizz.Audio.play('splash', 0.5); if (Fizz.Kit3 && Fizz.Kit3.effect) try { Fizz.Kit3.effect(rt, 'bubbles', new L.Vec(b.position.x, top, b.position.z)); } catch (e) { /* */ } } }
        const half = d.shapeInfo && d.shapeInfo.half ? d.shapeInfo.half.y : 0.5;
        const sub = clamp((top - (b.position.y - half)) / (half * 2 || 1), 0, 1);
        if (d.isPlayer) {
          if (c.swim === false) continue;
          b.force.y += b.mass * g * 0.92 * sub;
          b.velocity.y *= Math.max(0, 1 - (+c.drag || 1.5) * dt);
          b.velocity.x *= Math.max(0, 1 - 1.2 * dt); b.velocity.z *= Math.max(0, 1 - 1.2 * dt);
          if (rt.keys.has('space') && sub > 0.2) b.velocity.y = Math.min(3.2, b.velocity.y + 14 * dt);
          if (d.ctrl) d.ctrl.swimming = true;
        } else {
          b.force.y += b.mass * g * (+c.float || 1.2) * sub;
          const k = Math.max(0, 1 - (+c.drag || 1.5) * dt * sub);
          b.velocity.x *= k; b.velocity.y *= k; b.velocity.z *= k; b.angularVelocity.scale(k, b.angularVelocity);
          b.wakeUp();
        }
      }
  }

  /* ================================================================ Cloth */
  K.def('Cloth', {
    label: 'Cloth (flags, curtains, capes)', cat: 'Physics', icon: 'sparkle', color: 'var(--sky)',
    desc: 'Makes this flat object wave like fabric: flags in the wind, curtains you can push through, banners. Uses the object\'s width (scale X) and height (scale Y).',
    defaults: { pin: 'top', wind: 2, stiffness: 0.9, detail: 14, push: true },
    fields: [{ k: 'pin', label: 'Held by', type: 'select', options: () => [['top', 'Top edge (curtain, banner)'], ['left', 'Left edge (flag on a pole)'], ['corners', 'Top corners (washing line)'], ['none', 'Nothing (falls)']] },
      { k: 'wind', label: 'Wind', type: 'number', step: 0.5, min: 0 }, { k: 'stiffness', label: 'Stiffness', type: 'number', step: 0.05, min: 0.1, max: 1 },
      { k: 'detail', label: 'Detail', type: 'number', step: 1, min: 4, max: 30 }, { k: 'push', label: 'Pushable', type: 'bool', text: 'The player pushes it out of the way' }],
    init(rt, o, c, st) {
      const THREE = T(), n = clamp(Math.round(+c.detail || 14), 4, 30), s = o.node.getWorldScale(new THREE.Vector3());
      const W = Math.abs(s.x) || 1, H = Math.abs(s.y) || 1;
      const src = o.node.userData.mesh; const mat0 = src && src.material ? src.material.clone() : new THREE.MeshStandardMaterial({ color: '#e63946' });
      mat0.side = THREE.DoubleSide; if (src) src.visible = false;
      const geo = new THREE.PlaneGeometry(1, 1, n, n); const mesh = new THREE.Mesh(geo, mat0); mesh.castShadow = true; mesh.receiveShadow = true; o.node.add(mesh);
      const pts = [], old = [], pin = [];
      for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { const p = new THREE.Vector3((x / n - 0.5) * W, (0.5 - y / n) * H, 0); pts.push(p); old.push(p.clone()); pin.push(c.pin === 'top' ? y === 0 : c.pin === 'left' ? x === 0 : c.pin === 'corners' ? y === 0 && (x === 0 || x === n) : false); }
      const cons = []; const id = (x, y) => y * (n + 1) + x;
      for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { if (x < n) cons.push([id(x, y), id(x + 1, y), W / n]); if (y < n) cons.push([id(x, y), id(x, y + 1), H / n]); if (x < n && y < n) { const dg = Math.hypot(W / n, H / n); cons.push([id(x, y), id(x + 1, y + 1), dg]); cons.push([id(x + 1, y), id(x, y + 1), dg]); } }
      Object.assign(st, { mesh, geo, pts, old, pin, cons, n, W, H, s, t: 0 });
    },
    update(rt, o, c, st, dt) {
      if (!st.pts) return; const THREE = T(); dt = Math.min(dt, 1 / 30); st.t += dt;
      const q = o.node.getWorldQuaternion(new THREE.Quaternion()).invert();
      const grav = new THREE.Vector3(0, -9.8, 0).applyQuaternion(q);
      const w = +c.wind || 0, wind = new THREE.Vector3(0, 0, 1).multiplyScalar(w * (0.6 + 0.4 * Math.sin(st.t * 1.7) + 0.25 * Math.sin(st.t * 4.3)));
      const acc = grav.add(wind);
      let pl = null, pr = 0;
      if (c.push !== false && rt.player) { const wp = rt.player.node.getWorldPosition(new THREE.Vector3()); const lp = o.node.worldToLocal(wp); pl = new THREE.Vector3(lp.x * st.s.x, lp.y * st.s.y, lp.z * st.s.z); pr = rt.player.ctrl ? rt.player.ctrl.radius + 0.1 : 0.6; }
      const stiff = clamp(+c.stiffness || 0.9, 0.1, 1);
      for (let i = 0; i < st.pts.length; i++) { if (st.pin[i]) continue; const p = st.pts[i], o2 = st.old[i]; const v = p.clone().sub(o2).multiplyScalar(0.985); o2.copy(p); p.add(v).addScaledVector(acc, dt * dt); }
      for (let it = 0; it < 4; it++) {
        for (const [a, b, len] of st.cons) { const pa = st.pts[a], pb = st.pts[b]; const d = pb.clone().sub(pa); const L2 = d.length() || 1e-6; const diff = (L2 - len) / L2 * 0.5 * stiff; const fa = st.pin[a] ? 0 : (st.pin[b] ? 2 : 1), fb = st.pin[b] ? 0 : (st.pin[a] ? 2 : 1); pa.addScaledVector(d, diff * fa); pb.addScaledVector(d, -diff * fb); }
        if (pl) for (let i = 0; i < st.pts.length; i++) { if (st.pin[i]) continue; const p = st.pts[i]; const dy = Math.abs(p.y - pl.y); if (dy > (rt.player.ctrl ? rt.player.ctrl.height / 2 : 1)) continue; const dx = p.x - pl.x, dz = p.z - pl.z, d = Math.hypot(dx, dz); if (d < pr && d > 1e-6) { p.x = pl.x + dx / d * pr; p.z = pl.z + dz / d * pr; } }
      }
      const pos = st.geo.attributes.position;
      for (let i = 0; i < st.pts.length; i++) { const p = st.pts[i]; pos.setXYZ(i, p.x / (st.s.x || 1), p.y / (st.s.y || 1), p.z / (st.s.z || 1)); }
      pos.needsUpdate = true; st.geo.computeVertexNormals();
    }
  });

  /* ================================================================ Speedrun timer, ghosts, leaderboards */
  const fmt = t => { if (!isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
  const gameKey = rt => String((rt.project && (rt.project.id || rt.project.name)) || 'game').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* too big */ } } };
  const dbURL = rt => { const p = rt.project || {}; const m = p.multiplayer || {}, pub = p.publish || {}; return (pub.databaseURL || m.databaseURL || '').replace(/\/+$/, ''); };
  K.def('SpeedrunTimer', {
    label: 'Speedrun timer (+ ghost, leaderboard)', cat: 'Game rules', icon: 'play', color: 'var(--lemon)',
    desc: 'A timer at the top of the screen that keeps going through every scene. Stops when you win. Saves your best time, splits for each scene, races a ghost of your best run, and posts times to a leaderboard.',
    defaults: { show: true, ghost: true, splits: true, board: 'local', stopOn: 'win', stopMessage: 'finished', title: 'Fastest runs' },
    fields: [{ k: 'show', label: 'Show timer', type: 'bool', text: 'Show the clock on screen' }, { k: 'ghost', label: 'Ghost', type: 'bool', text: 'Race a see-through ghost of your best run' },
      { k: 'splits', label: 'Splits', type: 'bool', text: 'Show your time at each new scene' },
      { k: 'board', label: 'Leaderboard', type: 'select', options: () => [['local', 'On this computer'], ['online', 'Online (uses your Firebase database)'], ['off', 'Off']] },
      { k: 'stopOn', label: 'Stops when', type: 'select', options: () => [['win', 'The player wins'], ['message', 'A message is sent']] },
      { k: 'stopMessage', label: 'Message', type: 'text', when: c => c.stopOn === 'message' }, { k: 'title', label: 'Board title', type: 'text' }],
    init(rt, o, c) { css(); startRun(rt, c); },
    update(rt, o, c, st, dt) { tickRun(rt, dt); }
  });
  function runState(rt) { const g = rt.vm.globals; let s = g.get('__speedrun'); return s && typeof s === 'object' ? s : null; }
  function startRun(rt, c) {
    const k = ensure(rt);
    let s = runState(rt);
    if (!s || s.done) { s = { t: 0, running: true, splits: [], samples: [], done: false, cfg: Object.assign({}, c), scene: rt.sceneId }; rt.vm.globals.set('__speedrun', s); }
    else { s.cfg = Object.assign({}, c); if (s.scene !== rt.sceneId) { s.splits.push({ scene: sceneName(rt, s.scene), t: s.t }); s.scene = rt.sceneId; } }
    k.sr = s;
    if (c.show !== false) { if (k.timerEl) k.timerEl.remove(); k.timerEl = el('div', 'fz4-timer'); rt.kit.ui.appendChild(k.timerEl); }
    const best = ls.get('fizz:sr:best:' + gameKey(rt), null);
    k.best = best;
    if (c.ghost !== false && best && best.samples) makeGhost(rt, best);
    if (!rt._srWrapped) { rt._srWrapped = true; const orig = rt.endGame.bind(rt); rt.endGame = function (won, text) { const st2 = runState(rt); if (won && st2 && st2.running && (!st2.cfg || st2.cfg.stopOn !== 'message')) finishRun(rt); return orig(won, text); }; }
  }
  function sceneName(rt, id) { const sc = (rt.project.scenes || []).find(x => x.id === id); return sc ? sc.name : 'Scene'; }
  function tickRun(rt, dt) {
    const k = ensure(rt), s = k.sr; if (!s || !s.running || rt.paused || rt.ended) return;
    s.t += dt;
    if (rt.player && !rt.player.destroyed) { s.sampleT = (s.sampleT || 0) - dt; if (s.sampleT <= 0) { s.sampleT = 0.1; const p = rt.posOf(rt.player); s.samples.push([+s.t.toFixed(2), rt.sceneId, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +rt.player.node.rotation.y.toFixed(2)]); if (s.samples.length > 20000) s.samples.splice(0, s.samples.length - 20000); } }
    if (k.timerEl) {
      let delta = '';
      if (k.best && k.best.splits && s.cfg && s.cfg.splits !== false) { const bs = k.best.splits.find(x => x.scene === sceneName(rt, rt.sceneId)); const mine = s.splits.find(x => x.scene === sceneName(rt, rt.sceneId)); if (bs && mine) { const d = mine.t - bs.t; delta = `<small class="${d <= 0 ? 'good' : 'bad'}">${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</small>`; } }
      k.timerEl.innerHTML = '⏱ ' + fmt(s.t) + (k.best ? ` <small>best ${fmt(k.best.t)}</small>` : '') + delta;
    }
    if (k.ghost) moveGhost(rt, k.ghost, s.t);
  }
  function makeGhost(rt, best) {
    const THREE = T(), k = ensure(rt);
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.35, emissive: '#2a8cff', emissiveIntensity: 0.6, depthWrite: false });
    const h = rt.player && rt.player.ctrl ? rt.player.ctrl.height : 2, r = rt.player && rt.player.ctrl ? rt.player.ctrl.radius : 0.46;
    g.add(new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, h - r * 2), 6, 12), mat));
    const face = new THREE.Mesh(new THREE.SphereGeometry(r * 0.25, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); face.position.set(0, h * 0.25, r * 0.8); g.add(face);
    g.visible = false; rt.scene.add(g); k.ghost = { g, samples: best.samples, i: 0 };
  }
  function moveGhost(rt, gh, t) {
    const S2 = gh.samples; if (!S2.length) return;
    while (gh.i < S2.length - 1 && S2[gh.i + 1][0] <= t) gh.i++;
    const a = S2[gh.i], b = S2[Math.min(S2.length - 1, gh.i + 1)];
    if (a[1] !== rt.sceneId || t > S2[S2.length - 1][0] + 1) { gh.g.visible = false; return; }
    const f = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    gh.g.visible = true; gh.g.position.set(a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f); gh.g.rotation.y = a[5];
  }
  function finishRun(rt) {
    const k = ensure(rt), s = runState(rt); if (!s || !s.running) return;
    s.running = false; s.done = true; s.splits.push({ scene: sceneName(rt, rt.sceneId), t: s.t });
    const key = 'fizz:sr:best:' + gameKey(rt), best = ls.get(key, null);
    if (rt.testRun) { K.toast(rt, '🐒 Test run: the time is not saved'); return; }
    const isBest = !best || s.t < best.t;
    if (isBest) { ls.set(key, { t: s.t, splits: s.splits, samples: s.samples, date: Date.now() }); if (!ls.get(key, null)) ls.set(key, { t: s.t, splits: s.splits, samples: s.samples.filter((x, i) => i % 3 === 0), date: Date.now() }); }
    const cfg = s.cfg || {};
    if (cfg.board !== 'off') setTimeout(() => K4.showBoard(rt, { time: s.t, isBest, title: cfg.title, online: cfg.board === 'online' }), 1200);
  }
  K4.finishRun = finishRun;
  /** The leaderboard panel. score = a time (lower is better) unless opts.higher. */
  K4.showBoard = async function (rt, opts) {
    css(); opts = opts || {};
    const kind = opts.higher ? 'score' : 'time', gk = gameKey(rt), lsKey = 'fizz:board:' + kind + ':' + gk;
    const show = v => kind === 'time' ? fmt(v) : String(Math.round(v * 100) / 100);
    const sorter = (a, b) => kind === 'time' ? a.v - b.v : b.v - a.v;
    const wrap = el('div', 'fz4-board'); wrap.addEventListener('pointerdown', e => e.stopPropagation());
    const card = el('div', 'c'); wrap.appendChild(card); rt.kit.ui.appendChild(wrap);
    if (document.pointerLockElement) document.exitPointerLock();
    card.appendChild(el('h3', '', '🏆 ' + (opts.title || (kind === 'time' ? 'Fastest runs' : 'High scores'))));
    if (opts.value !== undefined || opts.time !== undefined) card.appendChild(el('div', '', (kind === 'time' ? 'Your time: ' : 'Your score: ') + show(opts.time !== undefined ? opts.time : opts.value) + (opts.isBest ? '  ⭐ New personal best!' : '')));
    const list = el('ol'); card.appendChild(list);
    const db = opts.online ? dbURL(rt) : '';
    const load = async () => {
      let rows = ls.get(lsKey, []);
      if (db) { try { const r = await fetch(`${db}/fizz/leaderboards/${gk}/${kind}.json`); const j = await r.json(); if (j) rows = Object.values(j); } catch (e) { /* offline: keep local */ } }
      rows = rows.filter(x => x && isFinite(x.v)).sort(sorter).slice(0, 10);
      list.innerHTML = ''; if (!rows.length) list.appendChild(el('li', '', 'No times yet. Be the first!'));
      for (const r of rows) list.appendChild(el('li', r.me === K4.myId ? 'me' : '', `${String(r.name || 'Player').slice(0, 20)} · ${show(r.v)}`));
    };
    await load();
    const value = opts.time !== undefined ? opts.time : opts.value;
    if (value !== undefined) {
      const name = document.createElement('input'); name.placeholder = 'Your name'; name.maxLength = 20; try { name.value = localStorage.getItem('fizz-net-name') || ''; } catch (e) { /* */ }
      const post = el('button', '', 'Add my ' + (kind === 'time' ? 'time' : 'score'));
      post.addEventListener('click', async () => {
        const row = { name: (name.value || 'Player').slice(0, 20), v: +value, date: Date.now(), me: K4.myId };
        try { localStorage.setItem('fizz-net-name', row.name); } catch (e) { /* */ }
        const rows = ls.get(lsKey, []); rows.push(row); ls.set(lsKey, rows.sort(sorter).slice(0, 50));
        if (db) { try { await fetch(`${db}/fizz/leaderboards/${gk}/${kind}.json`, { method: 'POST', body: JSON.stringify(row) }); } catch (e) { /* */ } }
        post.disabled = true; post.textContent = 'Added!'; await load();
      });
      card.append(name, post);
    }
    const close = el('button', '', 'Close'); close.style.background = '#555'; close.addEventListener('click', () => wrap.remove()); card.appendChild(close);
  };
  K4.myId = (() => { try { let v = localStorage.getItem('fizz-me'); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem('fizz-me', v); } return v; } catch (e) { return 'me'; } })();

  K.hook('message', (rt, m) => {
    const s = runState(rt);
    if (s && s.running && s.cfg && s.cfg.stopOn === 'message' && L.sameText(s.cfg.stopMessage || 'finished', m)) finishRun(rt);
  });

  /* ================================================================ Automatic quality + draw-call merging */
  K.hook('start', rt => {
    const k = ensure(rt); css();
    const r = rt.renderer; if (!r) return;
    const dpr = Math.min(Fizz.sharpCap ? Fizz.sharpCap() : 2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const weak = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 8) <= 4 || /Android|iPhone|iPad|CrOS/i.test(navigator.userAgent || ''));
    const soft = !!(Fizz.softwareGL && Fizz.softwareGL());
    if (!k.perf.started) {
      k.perf.started = true; k.perf.max = soft ? Math.min(dpr, 1) : dpr; k.perf.pr = soft ? Math.min(dpr, 0.7) : weak ? Math.min(dpr, 1) : r.getPixelRatio(); if (weak || soft) setPR(rt, k.perf.pr);
      if (soft && (rt.project.game || {}).autoQuality !== false && !(Fizz.keepQuality && Fizz.keepQuality())) {
        // no graphics card: shadows are the most expensive thing, start without them
        k.perf.shadowsOff = true; rt.scene.traverse(n => { if (n.isLight && n.castShadow) n.castShadow = false; });
        if (!Fizz._softTip) { Fizz._softTip = true; setTimeout(() => { try { K.toast(rt, '🐢 Your browser is drawing WITHOUT your graphics card, so 3D games are slow. Fix: browser Settings → System → turn ON "Use graphics acceleration when available", then restart the browser.', 9); } catch (e) { /* */ } }, 2500); }
      }
    }
    const g = rt.project.game || {};
    if (g.optimize !== false) { try { mergeStatics(rt); } catch (e) { console.warn('Fizz merge skipped:', e); } }
  });
  function setPR(rt, v) { const k = rt.k4; k.perf.pr = v; k.perf.set = v; rt.renderer.setPixelRatio(v); try { if (rt.resize) rt.resize(); } catch (e) { /* */ } }
  K.hook('post', (rt, dt) => {
    const k = rt.k4; if (!k || !rt.renderer || (rt.project.game || {}).autoQuality === false || (Fizz.keepQuality && Fizz.keepQuality())) return;
    const pf = k.perf; if (pf.manual) return;
    if (pf.set !== undefined && Math.abs(rt.renderer.getPixelRatio() - pf.set) > 0.01) { pf.manual = true; return; } // the player picked a quality themselves
    const now = performance.now(); if (pf.last) { pf.frames.push(now - pf.last); if (pf.frames.length > 90) pf.frames.shift(); } pf.last = now;
    // enough to judge: 60 frames, or 1.5 seconds' worth when the game is very slow (it used to wait 30 s at 2 fps)
    if (rt.paused || pf.frames.length < 6 || (pf.frames.length < 60 && pf.frames.reduce((a, b) => a + b, 0) < 1500)) return;
    const avg = pf.frames.reduce((a, b) => a + b, 0) / pf.frames.length, fps = 1000 / avg;
    pf.check = (pf.check || 0) + dt; if (pf.check < 1.5) return; pf.check = 0;
    if (fps < 45) {
      // first a little sharpness, then shadows (they cost a lot and are missed less than a blurry screen), then more sharpness
      if (pf.pr > 0.85) setPR(rt, Math.max(0.8, +(pf.pr - (fps < 20 ? 0.35 : 0.2)).toFixed(2)));
      else if (!pf.shadowsOff) { pf.shadowsOff = true; rt.scene.traverse(n => { if (n.isLight && n.castShadow) { n.castShadow = false; } }); }
      else if (pf.pr > 0.6) setPR(rt, Math.max(0.55, +(pf.pr - 0.15).toFixed(2)));
      pf.frames.length = 0;
    } else if (fps > 57 && pf.pr < pf.max) { pf.good++; if (pf.good > 4) { pf.good = 0; setPR(rt, Math.min(pf.max, +(pf.pr + 0.15).toFixed(2))); pf.frames.length = 0; } }
  });
  /** Joins plain, never-changing scenery that looks the same into one mesh each, so the computer draws far fewer things. */
  function mergeStatics(rt) {
    const THREE = T();
    const proj = rt.project; const words = new Set();
    const addWords = txt => { for (const m of String(txt).matchAll(/[A-Za-z_][A-Za-z0-9_ ]*/g)) words.add(m[0].trim().toLowerCase()); };
    for (const s of proj.scripts || []) addWords(s.code || '');
    addWords(JSON.stringify(proj.cutscenes || [])); addWords(JSON.stringify(proj.dialogues || []));
    const refText = (JSON.stringify(proj.cutscenes || []) + JSON.stringify(proj.dialogues || []) + (proj.scripts || []).map(s => s.code).join('\n')).toLowerCase();
    const named = o => refText.includes(String(o.name || '').toLowerCase());
    const plain = o => { if (!o || o.destroyed || o.isPlayer || o.ui) return false; const comps = (o.data && o.data.components) || []; if (comps.some(c => !['MeshRenderer', 'Collider'].includes(c.type))) return false; if (o.rb || o.pc || o.light || o.cam) return false; if (o.visibleFlag === false) return false; if (named(o)) return false; const tg = o.data && o.data.tag; if (tg && !/^(untagged)?$/i.test(tg) && refText.includes(String(tg).toLowerCase())) return false; return true; };
    const ok = o => { let p = o; while (p) { if (!plain(p)) return false; p = p.parent; } return true; };
    const groups = new Map();
    rt.scene.updateMatrixWorld(true);
    for (const o of rt.objects) {
      if (!o.mr || !ok(o)) continue;
      if (['model', 'sprite', 'image', 'pixel3d'].includes(o.mr.shape)) continue;
      const mesh = o.node.userData.mesh; if (!mesh || !mesh.isMesh || !mesh.visible || !mesh.geometry || Array.isArray(mesh.material)) continue;
      const m = mesh.material; if (m.transparent || m.onBeforeCompile && m.onBeforeCompile.toString().length > 30 && !m.userData.fizzToon) { /* custom shaders stay separate */ }
      if (m.transparent) continue;
      // merged in 48 m blocks, so blocks out of view are skipped when drawing
      const wpos = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld), blk = Math.floor(wpos.x / 48) + ',' + Math.floor(wpos.z / 48);
      mesh.userData.fzOwner = o;
      const key = [blk, m.type, m.color ? m.color.getHex() : 0, m.emissive ? m.emissive.getHex() : 0, m.roughness, m.metalness, m.map ? ((m.map.source && m.map.source.uuid) || m.map.uuid) + ':' + m.map.repeat.x.toFixed(3) + ',' + m.map.repeat.y.toFixed(3) : '', m.side, mesh.castShadow, mesh.receiveShadow].join('|');
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(mesh);
    }
    let merged = 0, saved = 0;
    for (const list of groups.values()) {
      if (list.length < 3) continue;
      const pos = [], nor = [], uv = []; let hasUV = true;
      for (const mesh of list) {
        let g = mesh.geometry; if (!g.attributes.position) { hasUV = false; continue; }
        if (g.index) g = g.toNonIndexed();
        const mw = mesh.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(mw);
        const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv; if (!UV) hasUV = false;
        const v = new THREE.Vector3();
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); pos.push(v.x, v.y, v.z); if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } if (UV) uv.push(UV.getX(i), UV.getY(i)); }
        if (g !== mesh.geometry) g.dispose();
      }
      if (!pos.length) continue;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      if (nor.length === pos.length) geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else geo.computeVertexNormals();
      if (hasUV && uv.length === pos.length / 3 * 2) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const big = new THREE.Mesh(geo, list[0].material); big.castShadow = list[0].castShadow; big.receiveShadow = list[0].receiveShadow; big.name = 'Fizz merged scenery'; big.userData.fizzMerged = true;
      rt.scene.add(big);
      // the originals are hidden and never move: stop three.js recalculating them every frame (anything that moves one unfreezes it)
      for (const mesh of list) { mesh.visible = false; mesh.userData.fzMergedAway = true; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; const ow = mesh.userData.fzOwner; if (ow && ow.node) { ow.node.updateMatrix(); ow.node.matrixAutoUpdate = false; } }
      merged++; saved += list.length - 1;
    }
    void words;
    ensure(rt).mergeInfo = { groups: merged, saved };
  }
  K4.mergeStatics = mergeStatics;

  /* ================================================================ Commands */
  K.command((rt, def) => {
    def('startTimer', () => { const k = ensure(rt); const s = runState(rt); if (s) { s.running = true; s.done = false; } else startRun(rt, { show: true, ghost: true, splits: true, board: 'local' }); void k; }, { global: true });
    def('stopTimer', () => finishRun(rt), { global: true });
    def('resetTimer', () => { rt.vm.globals.set('__speedrun', null); const k = ensure(rt); if (k.sr) k.sr = null; }, { global: true });
    def('timer', () => { const s = runState(rt); return s ? Math.round(s.t * 100) / 100 : 0; }, { global: true });
    def('submitScore', (ctx, t, a) => rt.testRun ? K.toast(rt, '🐒 Test run: the score is not saved') : K4.showBoard(rt, { value: +a[0] || 0, higher: true, online: !!dbURL(rt), title: a[1] !== undefined ? L.toText(a[1]) : 'High scores' }), { global: true });
    def('showLeaderboard', (ctx, t, a) => K4.showBoard(rt, { higher: a[0] !== undefined && /score/i.test(L.toText(a[0])), online: !!dbURL(rt) }), { global: true });
    def('setSurface', (ctx, t, a) => { const sf = SURFACES[String(a[0] || 'normal').toLowerCase()] || SURFACES.normal; t.surface = { grip: sf.grip, speed: sf.speed, bounce: sf.pbounce || 0 }; if (t.body) t.body.material = rt.getMaterial(sf.friction, sf.bounce, false); });
  });
  K.hook('dispose', rt => { const k = rt.k4; if (!k) return; for (const j of k.joints) removeJoint(rt, j); k.joints = []; if (k.timerEl) k.timerEl.remove(); if (k.ghost) { k.ghost.g.parent && k.ghost.g.parent.remove(k.ghost.g); k.ghost = null; } });
  return K4;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit4', fn: FizzKit4Module });
FizzKit4Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
