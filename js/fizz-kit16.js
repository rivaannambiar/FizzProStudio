/*!
 * Fizz Studio — kit 16:
 *  - ✋ First-person hands: real-looking arms and hands that animate in front of the camera (grab, climb, push,
 *    pick up, open a door, shield your face, wave, knock, reach, throw…). Use them in cutscenes (the "Hands" step)
 *    or from code: hands "grab". Springy follow-through, staggered fingers, breathing sway: no robotic snapping.
 *  - 🎵 AI Brain extras (all optional, off unless you set them): music that plays when it's close to you,
 *    a sound when it catches you, and a "caught" style: turn around to face it, get grabbed, get lifted up, fade out.
 *  - 🪂 New abilities: glide (hold Space while falling, like an umbrella), crouch to hide (invisible while crouching),
 *    shove (push an AI away instead of getting caught).
 * Nothing here changes a game unless the game asks for it. Free and open source (MIT).
 */
(function (root) {
'use strict';
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit16', fn: FizzKit16Module });
FizzKit16Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);

function FizzKit16Module(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang;
  if (!K || !L || K.k16) return; K.k16 = true;
  const T = () => Fizz.THREE || (Fizz.libs && Fizz.libs.THREE) || window.THREE;
  const K16 = Fizz.Kit16 = {};
  const AU = () => Fizz.Audio;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  /* =================================================================
   * ✋ HANDS
   * ================================================================= */
  // a pose for one hand: where the arm is (camera space), how it's turned, the wrist, and how curled each finger is
  // p: [x, y, z]  r: [pitch, yaw, roll] (degrees)  w: [wrist bend up/down, wrist turn] (degrees)
  // c: [index, middle, ring, pinky] curl 0 (straight) .. 1 (fist)   t: thumb curl   s: finger spread 0..1
  const DEG = Math.PI / 180;
  const P = (p, r, w, c, t, s) => ({ p, r, w: w || [0, 0], c: c || [0.25, 0.3, 0.35, 0.4], t: t === undefined ? 0.25 : t, s: s === undefined ? 0.3 : s });
  const AWAY = P([0.24, -0.62, -0.3], [-30, 0, 0], [0, 0], [0.3, 0.35, 0.4, 0.45], 0.3, 0.2);
  const IDLE = P([0.2, -0.2, -0.42], [6, 8, -12], [-6, 0], [0.32, 0.38, 0.44, 0.5], 0.3, 0.25);
  const OPEN = [0.02, 0.03, 0.05, 0.07], FIST = [0.98, 1, 1, 1], GRIP = [0.82, 0.86, 0.88, 0.9], SPLAY = [0, 0, 0.02, 0.04];
  // actions: keyframes for the right hand (R) and left hand (L). "hold" keeps the last pose until hands "hide"
  const ACTIONS = {
    raise: { k: [[0, AWAY, AWAY], [0.55, IDLE, IDLE]], hold: true },
    lower: { k: [[0, null, null], [0.5, AWAY, AWAY]] },
    grab: { side: 'R', k: [[0, AWAY], [0.18, P([0.17, -0.25, -0.4], [10, 6, -20], [-10, 0], [0.4, 0.45, 0.5, 0.55], 0.35, 0.3)],
      [0.5, P([0.1, -0.08, -0.62], [22, 4, -35], [-18, 0], OPEN, 0.05, 0.75)], [0.62, P([0.1, -0.09, -0.64], [20, 4, -38], [-6, 0], GRIP, 0.8, 0.15), 'snap'],
      [1.05, P([0.14, -0.16, -0.46], [14, 6, -30], [-2, 0], GRIP, 0.82, 0.12)], [1.6, P([0.15, -0.17, -0.44], [12, 6, -28], [0, 0], GRIP, 0.82, 0.12)]] },
    climb: { k: [[0, AWAY, AWAY], [0.35, P([0.18, 0.12, -0.5], [70, 10, -10], [-30, 0], OPEN, 0.05, 0.7), P([0.18, 0.12, -0.5], [70, 10, -10], [-30, 0], OPEN, 0.05, 0.7)],
      [0.5, P([0.17, 0.08, -0.55], [80, 8, -6], [-10, 0], GRIP, 0.85, 0.2), P([0.17, 0.08, -0.55], [80, 8, -6], [-10, 0], GRIP, 0.85, 0.2), 'snap'],
      [0.75, P([0.17, 0.06, -0.54], [82, 8, -6], [-8, 0], FIST, 0.9, 0.15), P([0.17, 0.06, -0.54], [82, 8, -6], [-8, 0], FIST, 0.9, 0.15)],
      [1.5, P([0.2, -0.22, -0.46], [40, 12, -10], [10, 0], FIST, 0.9, 0.15), P([0.2, -0.22, -0.46], [40, 12, -10], [10, 0], FIST, 0.9, 0.15)],
      [1.75, P([0.22, -0.3, -0.4], [10, 10, -10], [20, 0], GRIP, 0.6, 0.2), P([0.22, -0.3, -0.4], [10, 10, -10], [20, 0], GRIP, 0.6, 0.2)], [2.2, AWAY, AWAY]] },
    hang: { k: [[0, AWAY, AWAY], [0.4, P([0.17, 0.1, -0.5], [78, 8, -8], [-12, 0], OPEN, 0.05, 0.7), P([0.17, 0.1, -0.5], [78, 8, -8], [-12, 0], OPEN, 0.05, 0.7)],
      [0.55, P([0.17, 0.08, -0.52], [82, 8, -6], [-8, 0], FIST, 0.9, 0.15), P([0.17, 0.08, -0.52], [82, 8, -6], [-8, 0], FIST, 0.9, 0.15), 'snap']], hold: true },
    push: { k: [[0, AWAY, AWAY], [0.3, P([0.2, -0.2, -0.36], [38, 30, -6], [-58, 0], SPLAY, 0.1, 0.6), P([0.2, -0.2, -0.36], [38, 30, -6], [-58, 0], SPLAY, 0.1, 0.6)],
      [0.46, P([0.15, -0.13, -0.6], [22, 16, -4], [-62, 0], SPLAY, 0.1, 0.7), P([0.15, -0.13, -0.6], [22, 16, -4], [-62, 0], SPLAY, 0.1, 0.7), 'snap'],
      [0.85, P([0.18, -0.17, -0.48], [30, 24, -4], [-50, 0], [0.15, 0.18, 0.2, 0.25], 0.2, 0.4), P([0.18, -0.17, -0.48], [30, 24, -4], [-50, 0], [0.15, 0.18, 0.2, 0.25], 0.2, 0.4)], [1.3, AWAY, AWAY]] },
    pickup: { side: 'R', k: [[0, AWAY], [0.45, P([0.12, -0.42, -0.5], [50, 4, -40], [-20, 0], OPEN, 0.05, 0.6)], [0.6, P([0.12, -0.44, -0.5], [52, 4, -42], [-10, 0], GRIP, 0.8, 0.15), 'snap'],
      [1.1, P([0.14, -0.2, -0.4], [12, 8, -60], [0, 0], GRIP, 0.8, 0.15)], [1.6, P([0.15, -0.2, -0.4], [10, 8, -60], [0, 0], GRIP, 0.8, 0.15)]], hold: true },
    openDoor: { side: 'R', k: [[0, AWAY], [0.42, P([0.16, -0.18, -0.56], [8, 6, -82], [-4, 0], [0.2, 0.25, 0.3, 0.35], 0.1, 0.4)], [0.55, P([0.16, -0.18, -0.58], [8, 6, -84], [-4, 0], GRIP, 0.8, 0.12), 'snap'],
      [0.9, P([0.16, -0.18, -0.58], [8, 6, -150], [-4, 0], GRIP, 0.8, 0.12)], [1.35, P([0.18, -0.16, -0.78], [8, 6, -150], [-4, 0], GRIP, 0.8, 0.12)], [1.8, AWAY]] },
    shield: { k: [[0, AWAY, AWAY], [0.16, P([0.1, -0.1, -0.33], [48, 34, 14], [-40, 0], SPLAY, 0.05, 0.9), P([0.1, -0.1, -0.33], [48, 34, 14], [-40, 0], SPLAY, 0.05, 0.9), 'snap'],
      [1.1, P([0.11, -0.11, -0.34], [46, 32, 16], [-38, 0], [0.12, 0.1, 0.12, 0.15], 0.1, 0.85), P([0.11, -0.11, -0.34], [46, 32, 16], [-38, 0], [0.12, 0.1, 0.12, 0.15], 0.1, 0.85)], [1.7, AWAY, AWAY]], shake: 1 },
    wave: { side: 'R', k: [[0, AWAY], [0.4, P([0.17, -0.02, -0.5], [-10, 10, 0], [-50, 0], SPLAY, 0.05, 0.6)], [0.6, P([0.17, -0.02, -0.5], [-10, 10, 25], [-50, 0], SPLAY, 0.05, 0.6)],
      [0.8, P([0.17, -0.02, -0.5], [-10, 10, -15], [-50, 0], SPLAY, 0.05, 0.6)], [1.0, P([0.17, -0.02, -0.5], [-10, 10, 25], [-50, 0], SPLAY, 0.05, 0.6)], [1.2, P([0.17, -0.02, -0.5], [-10, 10, -15], [-50, 0], SPLAY, 0.05, 0.6)], [1.7, AWAY]] },
    knock: { side: 'R', k: [[0, AWAY], [0.35, P([0.13, -0.12, -0.42], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05)], [0.47, P([0.13, -0.12, -0.56], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05), 'snap'],
      [0.62, P([0.13, -0.12, -0.44], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05)], [0.72, P([0.13, -0.12, -0.56], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05), 'snap'], [0.87, P([0.13, -0.12, -0.44], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05)],
      [0.97, P([0.13, -0.12, -0.56], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05), 'snap'], [1.2, P([0.14, -0.14, -0.44], [-2, 4, -70], [-10, 0], FIST, 0.85, 0.05)], [1.7, AWAY]] },
    look: { k: [[0, AWAY, AWAY], [0.6, P([0.12, -0.2, -0.38], [30, 10, 160], [5, 0], [0.15, 0.18, 0.2, 0.25], 0.2, 0.4), P([0.12, -0.2, -0.38], [30, 10, 160], [5, 0], [0.15, 0.18, 0.2, 0.25], 0.2, 0.4)],
      [1.4, P([0.13, -0.18, -0.38], [26, 6, 170], [0, 0], [0.55, 0.6, 0.65, 0.7], 0.5, 0.2), P([0.13, -0.18, -0.38], [26, 6, 170], [0, 0], [0.55, 0.6, 0.65, 0.7], 0.5, 0.2)],
      [2.2, P([0.12, -0.2, -0.38], [30, 10, 165], [5, 0], OPEN, 0.1, 0.6), P([0.12, -0.2, -0.38], [30, 10, 165], [5, 0], OPEN, 0.1, 0.6)], [2.9, AWAY, AWAY]] },
    reach: { side: 'R', k: [[0, AWAY], [0.6, P([0.08, -0.06, -0.72], [18, 2, -30], [-14, 0], OPEN, 0.02, 0.85)], [1.6, P([0.07, -0.05, -0.76], [18, 2, -30], [-16, 0], [0.05, 0.06, 0.08, 0.1], 0.04, 0.9)],
      [2.2, P([0.14, -0.18, -0.48], [10, 6, -20], [0, 0], [0.4, 0.45, 0.5, 0.55], 0.3, 0.3)], [2.6, AWAY]], shake: 0.5 },
    throw: { side: 'R', k: [[0, IDLE], [0.35, P([0.3, -0.02, -0.2], [-30, 30, -20], [20, 0], GRIP, 0.8, 0.1)], [0.52, P([0.08, -0.1, -0.7], [30, -6, -30], [-20, 0], OPEN, 0.05, 0.7), 'snap'], [1.0, AWAY]] },
    point: { side: 'R', k: [[0, AWAY], [0.45, P([0.14, -0.1, -0.58], [8, 6, -20], [-6, 0], [0, 0.95, 1, 1], 0.85, 0.05)], [1.6, P([0.14, -0.1, -0.58], [8, 6, -20], [-6, 0], [0, 0.95, 1, 1], 0.85, 0.05)], [2.0, AWAY]] }
  };
  K16.ACTIONS = ACTIONS;
  const ALIAS = { grabledge: 'climb', ledge: 'climb', pullup: 'climb', hide: 'lower', away: 'lower', show: 'raise', up: 'raise', scared: 'shield', block: 'shield', flinch: 'shield', door: 'openDoor', opendoor: 'openDoor', open: 'openDoor', take: 'pickup', pick: 'pickup', grip: 'grab', hold: 'hang', shove: 'push', hello: 'wave', toss: 'throw' };
  const EASE = { smooth: k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, snap: k => 1 - Math.pow(1 - k, 4), linear: k => k };

  function skinMat(THREE, color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0, emissive: new THREE.Color(color).multiplyScalar(0.16) }); }
  /** builds one realistic-ish arm: sleeve, cuff, forearm, palm, 4 jointed fingers with nails, and a thumb */
  function buildArm(THREE, skin, sleeve, left) {
    const sk = skinMat(THREE, skin), sl = new THREE.MeshStandardMaterial({ color: sleeve, roughness: 0.85, emissive: new THREE.Color(sleeve).multiplyScalar(0.12) }), nail = new THREE.MeshStandardMaterial({ color: new THREE.Color(skin).lerp(new THREE.Color('#ffffff'), 0.45), roughness: 0.3, emissive: new THREE.Color(skin).multiplyScalar(0.15) });
    const g = { root: new THREE.Group(), wrist: new THREE.Group(), fingers: [], thumb: [] };
    const cyl = (r1, r2, h, mat, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 14, 1), mat); m.rotation.x = Math.PI / 2; return m; };
    const sph = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    // forearm runs from the wrist (0,0,0) back towards the elbow (+z)
    const fore = cyl(0.036, 0.043, 0.42, sk); fore.position.z = 0.21; fore.scale.set(1, 1, 0.82); g.root.add(fore);
    const slv = cyl(0.056, 0.062, 0.5, sl, 16); slv.position.z = 0.4; g.root.add(slv);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.009, 8, 18), sl); cuff.position.z = 0.15; g.root.add(cuff);
    g.root.add(g.wrist);
    const wristBall = sph(0.036, sk); wristBall.scale.set(1.15, 0.72, 1); g.wrist.add(wristBall);
    // palm: a soft rounded block
    const palm = sph(0.05, sk); palm.scale.set(1.0, 0.42, 1.12); palm.position.set(0, -0.002, -0.05); g.wrist.add(palm);
    const palm2 = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.03, 0.07), sk); palm2.position.set(0, -0.002, -0.06); g.wrist.add(palm2);
    const heel = sph(0.03, sk); heel.scale.set(1.3, 0.7, 1); heel.position.set(0.012, -0.008, -0.012); g.wrist.add(heel);
    // fingers: index (thumb side) to pinky. In camera space the right hand's thumb points to the middle of the screen (-x)
    const fx = [-0.03, -0.0095, 0.011, 0.03], fl = [1, 1.09, 1.0, 0.8];
    for (let i = 0; i < 4; i++) {
      const base = new THREE.Group(); base.position.set(fx[i], 0.002, -0.1 + (i === 3 ? 0.008 : i === 0 ? 0.002 : 0)); g.wrist.add(base);
      const knuckle = sph(0.0115, sk); knuckle.scale.set(1, 0.85, 1); base.add(knuckle);
      const segs = []; let parent = base; const lens = [0.042, 0.027, 0.022].map(v => v * fl[i]); const rad = [0.0105, 0.0095, 0.0085].map(v => v * (i === 3 ? 0.88 : 1));
      for (let k = 0; k < 3; k++) {
        const j = new THREE.Group(); if (k > 0) j.position.z = -lens[k - 1]; parent.add(j);
        const bone = cyl(rad[k] * 0.92, rad[k], lens[k], sk, 10); bone.position.z = -lens[k] / 2; j.add(bone);
        const joint = sph(rad[k], sk); j.add(joint);
        if (k === 2) { const tip = sph(rad[k] * 0.95, sk); tip.position.z = -lens[k]; j.add(tip); const nl = new THREE.Mesh(new THREE.BoxGeometry(rad[k] * 1.5, 0.002, lens[k] * 0.6), nail); nl.position.set(0, rad[k] * 0.86, -lens[k] * 0.62); j.add(nl); }
        segs.push(j); parent = j;
      }
      g.fingers.push({ base, segs });
    }
    // thumb: comes out of the side of the palm, angled forward and inward
    const tb = new THREE.Group(); tb.position.set(-0.04, -0.008, -0.03); tb.rotation.set(0, 0.85, -0.5); g.wrist.add(tb);
    const tmeat = sph(0.02, sk); tmeat.scale.set(1, 0.8, 1.5); tmeat.position.z = -0.012; tb.add(tmeat);
    let tp = tb; const tl = [0.034, 0.028];
    for (let k = 0; k < 2; k++) {
      const j = new THREE.Group(); j.position.z = k === 0 ? -0.024 : -tl[0]; tp.add(j);
      const bone = cyl(0.0115, 0.0125, tl[k], sk, 10); bone.position.z = -tl[k] / 2; j.add(bone); j.add(sph(0.0125, sk));
      if (k === 1) { const tip = sph(0.0115, sk); tip.position.z = -tl[k]; j.add(tip); const nl = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.002, 0.016), nail); nl.position.set(0, 0.0115, -tl[k] * 0.65); j.add(nl); }
      g.thumb.push(j); tp = j;
    }
    g.root.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 50; m.raycast = () => {}; m.userData.fizzHands = true; } });
    if (left) g.root.scale.x = -1;
    return g;
  }
  function H(rt) { return rt.k16h || (rt.k16h = { on: false }); }
  function ensureRig(rt, opts) {
    const THREE = T(), h = H(rt), cam = rt.pcam || rt.camera; if (!THREE || !cam) return null;
    const skin = (opts && opts.skin) || h.skin || '#e0ac80', sleeve = (opts && opts.sleeve) || h.sleeve || '#3b5b92';
    if (h.rig && (h.skin !== skin || h.sleeve !== sleeve)) { h.rig.group.parent && h.rig.group.parent.remove(h.rig.group); h.rig = null; }
    if (!h.rig) {
      if (!cam.parent && rt.scene) rt.scene.add(cam);
      const group = new THREE.Group(); group.name = 'fizz-hands';
      const R = buildArm(THREE, skin, sleeve, false), Lh = buildArm(THREE, skin, sleeve, true);
      group.add(R.root, Lh.root); cam.add(group);
      h.rig = { group, R, L: Lh }; h.skin = skin; h.sleeve = sleeve;
      h.cur = { R: clonePose(AWAY), L: clonePose(AWAY) }; h.vel = { R: zeroVel(), L: zeroVel() }; h.base = { R: clonePose(AWAY), L: clonePose(AWAY) };
      h.lastQ = cam.quaternion.clone(); h.lag = [0, 0];
    }
    return h.rig;
  }
  const clonePose = p => ({ p: p.p.slice(), r: p.r.slice(), w: p.w.slice(), c: p.c.slice(), t: p.t, s: p.s });
  const zeroVel = () => ({ p: [0, 0, 0], r: [0, 0, 0], w: [0, 0], c: [0, 0, 0, 0], t: 0, s: 0 });
  const mixPose = (a, b, k) => ({ p: a.p.map((v, i) => lerp(v, b.p[i], k)), r: a.r.map((v, i) => lerp(v, b.r[i], k)), w: a.w.map((v, i) => lerp(v, b.w[i], k)), c: a.c.map((v, i) => lerp(v, b.c[i], k)), t: lerp(a.t, b.t, k), s: lerp(a.s, b.s, k) });
  /** play a hand action. opts: side ('right'|'left'|'both'), skin, sleeve, speed. Returns how long it takes (s) */
  K16.play = function (rt, action, opts) {
    opts = opts || {};
    const name = ACTIONS[action] ? action : (ALIAS[String(action || '').toLowerCase().replace(/[\s_-]/g, '')] || Object.keys(ACTIONS).find(k => k.toLowerCase() === String(action || '').toLowerCase()));
    if (!name || !ACTIONS[name]) { if (rt.log) rt.log(`hands: there is no hand action "${action}". Try: ${Object.keys(ACTIONS).join(', ')}`, 'warn'); return 0; }
    const rig = ensureRig(rt, opts); if (!rig) return 0;
    const h = H(rt), A = ACTIONS[name], speed = Math.max(0.2, +opts.speed || 1);
    // single-hand actions use the right hand unless you ask for the left (or both)
    const side = String(opts.side || '').toLowerCase();
    const useL = A.side === 'R' ? side === 'left' || side === 'both' : side !== 'right';
    const useR = A.side === 'R' ? side !== 'left' : side !== 'left';
    h.on = true;
    // start from where the hands are now, so actions blend into each other
    const start = { R: clonePose(h.cur.R), L: clonePose(h.cur.L) };
    const keys = A.k.map(f => ({ t: f[0] / speed, R: f[1], L: f[2] !== undefined && typeof f[2] === 'object' && f[2] !== null ? f[2] : (A.side === 'R' ? f[1] : null), ease: (typeof f[f.length - 1] === 'string' ? f[f.length - 1] : 'smooth') }));
    for (const k of keys) { if (!k.R) k.R = null; }
    h.anim = { name, keys, t: 0, start, useR, useL, hold: !!A.hold || !!opts.hold, dur: keys[keys.length - 1].t, shake: A.shake || 0 };
    return h.anim.dur;
  };
  K16.hide = function (rt, instant) { const h = H(rt); if (!h.rig) return; if (instant) { h.rig.group.visible = false; h.on = false; h.anim = null; h.cur.R = clonePose(AWAY); h.cur.L = clonePose(AWAY); return; } K16.play(rt, 'lower'); };
  function sampleTrack(anim, side, t) {
    const keys = anim.keys; let prev = anim.start[side];
    // walk the keyframes: a null pose means "stay where you are"
    let resolved = [{ t: 0, pose: anim.start[side], ease: 'smooth' }];
    for (let i = 1; i < keys.length; i++) { const pose = keys[i][side] || (side === 'L' && !anim.useL ? null : keys[i][side]); resolved.push({ t: keys[i].t, pose: pose || resolved[resolved.length - 1].pose, ease: keys[i].ease }); }
    if (keys[0][side]) resolved[0] = { t: 0, pose: mixPose(anim.start[side], keys[0][side], 0), ease: 'smooth' };
    if (t <= 0) return resolved[0].pose;
    for (let i = 1; i < resolved.length; i++) {
      const a = resolved[i - 1], b = resolved[i];
      if (t <= b.t) { const k = (t - a.t) / Math.max(1e-4, b.t - a.t); return mixPose(a.pose, b.pose, (EASE[b.ease] || EASE.smooth)(clamp(k, 0, 1))); }
      prev = b.pose;
    }
    return resolved[resolved.length - 1].pose || prev;
  }
  function targetFor(anim, side, t) {
    const pose = clonePose(sampleTrack(anim, side, t));
    // fingers close one after another (index first), like a real grip
    for (let i = 0; i < 4; i++) pose.c[i] = sampleTrack(anim, side, t - i * 0.035).c[i];
    pose.t = sampleTrack(anim, side, t - 0.05).t;
    return pose;
  }
  // springs give the arms weight: they overshoot a tiny bit and settle, instead of snapping into place
  function springStep(cur, vel, tgt, dt, kArm, kFing) {
    const sArr = (a, v, b, k) => { const d = 2 * Math.sqrt(k) * 0.8; for (let i = 0; i < a.length; i++) { const acc = (b[i] - a[i]) * k - v[i] * d; v[i] += acc * dt; a[i] += v[i] * dt; } };
    sArr(cur.p, vel.p, tgt.p, kArm); sArr(cur.r, vel.r, tgt.r, kArm); sArr(cur.w, vel.w, tgt.w, kArm * 1.3); sArr(cur.c, vel.c, tgt.c, kFing);
    const one = (key, k) => { const d = 2 * Math.sqrt(k) * 0.85; const acc = (tgt[key] - cur[key]) * k - vel[key] * d; vel[key] += acc * dt; cur[key] += vel[key] * dt; };
    one('t', kFing); one('s', kFing);
  }
  function applyPose(arm, pose, time, side, shake, lag) {
    const br = Math.sin(time * 1.3 + (side === 'L' ? 1.7 : 0)) * 0.004, sw = Math.sin(time * 0.7 + (side === 'L' ? 0.5 : 0)) * 0.003;
    const tr = shake ? (Math.sin(time * 37 + (side === 'L' ? 2 : 0)) + Math.sin(time * 23.3)) * 0.0022 * shake : 0;
    const mx = side === 'L' ? -1 : 1;
    arm.root.position.set(pose.p[0] * mx + sw * mx + lag[0] + tr, pose.p[1] + br + lag[1] + tr * 0.7, pose.p[2]);
    // the left arm is a mirror image: mirror yaw and roll so both hands move the same way
    arm.root.rotation.set(pose.r[0] * DEG, pose.r[1] * DEG * mx, pose.r[2] * DEG * mx, 'YXZ');
    arm.wrist.rotation.set(pose.w[0] * DEG, pose.w[1] * DEG, 0);
    for (let i = 0; i < 4; i++) {
      const f = arm.fingers[i], c = clamp(pose.c[i], -0.1, 1.05);
      // a curl bends the three joints by different amounts (the middle joint bends most)
      f.segs[0].rotation.x = -c * 1.45; f.segs[1].rotation.x = -c * 1.7; f.segs[2].rotation.x = -c * 1.2;
      f.base.rotation.y = (i - 1.5) * 0.09 * pose.s * (1 - c * 0.8);
    }
    const t = clamp(pose.t, 0, 1); arm.thumb[0].rotation.set(-t * 0.6, t * 0.5, 0); arm.thumb[1].rotation.x = -t * 1.1;
  }
  K.hook('post', (rt, dt) => {
    const h = rt.k16h; if (!h || !h.rig) return;
    dt = Math.min(0.05, dt || 0.016);
    const cam = rt.pcam || rt.camera;
    if (h.anim) {
      const a = h.anim; a.t += dt;
      if (a.useR) h.base.R = targetFor(a, 'R', a.t); if (a.useL) h.base.L = targetFor(a, 'L', a.t);
      if (a.t >= a.dur + 0.15) { if (!a.hold) { h.base.R = clonePose(AWAY); h.base.L = clonePose(AWAY); h.on = false; } h.anim = null; }
    }
    // a hand that isn't part of the action goes (or stays) down out of view
    if (h.anim && !h.anim.useL) h.base.L = AWAY;
    if (h.anim && !h.anim.useR) h.base.R = AWAY;
    // the hands trail behind when you turn your head
    if (cam && h.lastQ) { const THREE = T(); const dq = h.lastQ.clone().invert().multiply(cam.quaternion); const e = new THREE.Euler().setFromQuaternion(dq, 'YXZ'); h.lag[0] = clamp(lerp(h.lag[0], e.y * 0.25, 0.25), -0.04, 0.04); h.lag[1] = clamp(lerp(h.lag[1], -e.x * 0.25, 0.25), -0.04, 0.04); h.lastQ.copy(cam.quaternion); }
    springStep(h.cur.R, h.vel.R, h.base.R, dt, 170, 260); springStep(h.cur.L, h.vel.L, h.base.L, dt, 170, 260);
    const shake = h.anim ? h.anim.shake : 0;
    applyPose(h.rig.R, h.cur.R, rt.time, 'R', shake, h.lag); applyPose(h.rig.L, h.cur.L, rt.time, 'L', shake, h.lag);
    const visible = h.on || h.cur.R.p[1] > -0.55 || h.cur.L.p[1] > -0.55;
    h.rig.group.visible = visible;
  });
  K.hook('dispose', rt => { const h = rt.k16h; if (h && h.rig && h.rig.group.parent) h.rig.group.parent.remove(h.rig.group); rt.k16h = null; });

  // 🎬 the "Hands" cutscene step
  K.cutsceneStepExtra = K.cutsceneStepExtra || {};
  K.cutsceneStepExtra.hands = (rt, run, s, timed) => {
    const d = s.action === 'hide' ? (K16.hide(rt), 0.5) : K16.play(rt, s.action || 'grab', { side: s.side, skin: s.skin, sleeve: s.sleeve, speed: s.speed });
    const wait = s.seconds === '' || s.seconds === undefined ? d : +s.seconds || 0;
    if (!(wait > 0)) return null;
    return { done: false, t: 0, update(dt) { this.t += dt; if (this.t >= wait) this.done = true; }, finish() { this.done = true; } };
  };

  /* =================================================================
   * 🔊 new sounds: "gotcha" (a caught sting) and "grab" (cloth + thud)
   * ================================================================= */
  (function () {
    const A = AU(); if (!A || A.k16) return; A.k16 = true;
    for (const n of ['gotcha', 'grab', 'heartbeatfast', 'glassbreak']) if (!A.builtins.includes(n)) A.builtins.push(n);
    const play0 = A.play.bind(A);
    A.play = function (name, volume, pan) {
      const n = String(name).toLowerCase();
      if (n !== 'gotcha' && n !== 'grab' && n !== 'heartbeatfast' && n !== 'glassbreak') return play0(name, volume, pan);
      const c = this.ensure(); if (!c || !this.enabled) return;
      const out = c.createGain(); out.gain.value = volume === undefined ? 1 : clamp(+volume || 0, 0, 2); out.connect(this.master);
      const t = c.currentTime + 0.01;
      if (n === 'gotcha') { this.noise(t, 0.5, 0.7, 4000, 200, out); this.tone(70, t, 0.9, 'sawtooth', 0.45, 35, out); this.tone(311, t, 0.7, 'square', 0.12, 290, out); this.tone(440, t + 0.02, 0.7, 'square', 0.1, 415, out); this.tone(622, t + 0.04, 0.8, 'sawtooth', 0.08, 590, out); }
      else if (n === 'grab') { this.noise(t, 0.18, 0.5, 1800, 500, out); this.tone(110, t + 0.05, 0.18, 'sine', 0.5, 60, out); }
      else if (n === 'heartbeatfast') { for (let i = 0; i < 4; i++) { this.tone(60, t + i * 0.42, 0.12, 'sine', 0.6, 40, out); this.tone(55, t + i * 0.42 + 0.14, 0.12, 'sine', 0.45, 38, out); } }
      else if (n === 'glassbreak') { this.noise(t, 0.6, 0.6, 9000, 1500, out); for (let i = 0; i < 7; i++) this.tone(2400 + Math.random() * 2500, t + Math.random() * 0.25, 0.12, 'triangle', 0.08, 0, out); }
    };
    // remember the song that was playing, so the chase music can hand it back afterwards
    const pm = A.playMusic.bind(A), sm = A.stopMusic.bind(A); let inPlay = false;
    A.playMusic = function (name, volume) { if (!A.k16self) A.k16last = { name, volume }; inPlay = true; try { return pm(name, volume); } finally { inPlay = false; } };
    A.stopMusic = function () { if (!A.k16self && !inPlay) A.k16last = null; return sm(); };
  })();

  /* =================================================================
   * 🎵 AI Brain: music when it's close to you
   * ================================================================= */
  K.hook('post', (rt, dt) => {
    const k = rt.kit; if (!k || !rt.player) return;
    const s = rt.k16m || (rt.k16m = { t: 0, on: null, away: 0 });
    s.t -= dt; if (s.t > 0) return; s.t = 0.25;
    let best = null;
    for (const e of k.entries) {
      if (e.c.type !== 'AIBrain' || !e.c.nearMusic || e.o.destroyed || !e.st) continue;
      const d = K.distToPlayer(rt, e.o), r = +e.c.nearRange || 12;
      const yes = e.c.nearWhen === 'sees' ? (e.st.sees || (e.st.state && /chase/i.test(e.st.state.name || ''))) && d < r * 1.6 : d < r;
      if (yes && (!best || d < best.d)) best = { d, song: e.c.nearMusic };
    }
    const A = AU(); if (!A) return;
    if (best) {
      s.away = 0;
      if (s.on !== best.song) { s.prev = s.on ? s.prev : (A.k16last || null); s.on = best.song; A.k16self = true; try { A.playMusic(best.song); } finally { A.k16self = false; } }
    } else if (s.on) {
      s.away += 0.25;
      if (s.away > 2) { s.on = null; A.k16self = true; try { if (s.prev && s.prev.name) A.playMusic(s.prev.name, s.prev.volume); else A.stopMusic(); } finally { A.k16self = false; } }
    }
  });

  /* =================================================================
   * 😱 AI Brain: what happens when it catches you
   * ================================================================= */
  const CATCH_THEN = new Set(['lose', 'restart', 'jumpscare', 'detention', 'teleport', 'broadcast']);
  /** called by the AI Brain before a "touching" rule runs. Returns true if we took over (done() runs the rule later) */
  K.aiCatch = function (rt, o, c, st, r, done) {
    if (r.when !== 'touching' || !CATCH_THEN.has(r.then)) return false;
    // 💪 shove: push it away instead of getting caught
    if (K16.has(rt, 'shove') && !(st.shovedAt && rt.time - st.shovedAt < 0.5)) { shove(rt, o, st); return true; }
    if (!c.caughtStyle && !c.caughtSound) return false;
    if (st.catching) return true;
    if (r.then === 'broadcast' && st.catchAt && rt.time - st.catchAt < 2) return false;
    st.catching = true; st.catchAt = rt.time;
    if (c.caughtSound) AU() && AU().play(c.caughtSound);
    if (!c.caughtStyle) { st.catching = false; done(); return true; }
    caughtFx(rt, o, c.caughtStyle, () => { st.catching = false; done(); }, { hands: !!c.caughtHands });
    return true;
  };
  /** where its face is: near the top of the whole model (characters are often taller than their collider) */
  function headPos(rt, o) {
    const THREE = T(); const p = o.node.getWorldPosition(new THREE.Vector3());
    const box = new THREE.Box3(); o.node.traverse(m => { if (m.isMesh && m.visible && !m.userData.fizzHands) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
    if (box.isEmpty()) { p.y += 0.7; return p; }
    const h = box.max.y - box.min.y; p.y = box.max.y - Math.min(0.2, h * 0.075); return p;
  }
  function caughtFx(rt, o, style, done, opts) {
    const THREE = T(), cam = rt.pcam || rt.camera, k = rt.kit;
    const from = { pos: cam.getWorldPosition(new THREE.Vector3()), quat: cam.getWorldQuaternion(new THREE.Quaternion()), fov: cam.fov };
    const dur = style === 'fade' ? 1.1 : style === 'lift' ? 1.9 : style === 'grab' ? 1.6 : 1.2;
    k.k16catch = { t: 0, dur, style, from, o };
    if (rt.player && rt.player.body) rt.player.body.velocity.set(0, rt.player.body.velocity.y, 0);
    if (document.pointerLockElement) { /* keep the lock: you're still playing */ }
    try { if (o) { const p = rt.posOf(o), q = rt.posOf(rt.player); rt.setYaw(o, Math.atan2(q.x - p.x, q.z - p.z), 1); K.setAnim(rt, o, 'grab') || K.setAnim(rt, o, 'attack'); } } catch (e) { /* */ }
    if (style === 'grab' || style === 'lift') { setTimeout(() => { if (rt.kit === k) { if (opts && opts.hands) K16.play(rt, 'shield'); AU() && AU().play('grab'); } }, 330); }
    if (style === 'fade' || style === 'lift') { const f = document.createElement('div'); f.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;transition:opacity .5s;pointer-events:none;z-index:60'; k.ui.appendChild(f); setTimeout(() => { f.style.opacity = '1'; }, (dur - 0.6) * 1000); setTimeout(() => f.remove(), dur * 1000 + 900); k.k16catch.fadeEl = f; }
    setTimeout(() => {
      if (rt.kit !== k) return;
      k.k16catch = null; rt.lastPoseBlendBack = 0.35;
      if (opts && opts.hands) K16.hide(rt, true);
      done();
    }, dur * 1000);
  }
  K16.caughtFx = caughtFx;
  const origPose = K.cameraPose;
  K.cameraPose = function (rt, dt) {
    const c = rt.kit && rt.kit.k16catch;
    if (c && c.o && !c.o.destroyed) {
      const THREE = T(); c.t += dt || 0.016;
      try { const op = rt.posOf(c.o), pp = rt.posOf(rt.player); rt.setYaw(c.o, Math.atan2(pp.x - op.x, pp.z - op.z), 0.35); } catch (e) { /* */ }
      if (!c.headOff) { const hp = headPos(rt, c.o), op = c.o.node.getWorldPosition(new THREE.Vector3()); c.headOff = hp.sub(op); }
      const head = c.o.node.getWorldPosition(new THREE.Vector3()).add(c.headOff), k1 = clamp(c.t / 0.32, 0, 1), e = 1 - Math.pow(1 - k1, 3);
      let pos = c.from.pos.clone();
      // never closer than about a metre, or you'd be looking at the inside of their head
      const flat = new THREE.Vector3(pos.x - head.x, 0, pos.z - head.z); if (flat.length() < 1.45) { if (flat.length() < 1e-3) flat.set(0, 0, 1); flat.setLength(1.45); pos.x = head.x + flat.x; pos.z = head.z + flat.z; }
      const toHead = head.clone().sub(pos); const dist = toHead.length();
      if (c.style === 'grab' || c.style === 'lift') {
        // pulled in towards it, then (lift) hoisted up to its face
        const pull = clamp((c.t - 0.25) / 0.35, 0, 1); pos.add(toHead.clone().setY(0).normalize().multiplyScalar(Math.max(0, dist - 1.45) * 0.6 * pull));
        if (c.style === 'lift') pos.y += clamp((c.t - 0.45) / 0.6, 0, 1) * Math.max(0.3, head.y - pos.y + 0.15);
        const sh = c.t > 0.3 ? 0.03 * Math.max(0, 1 - (c.t - 0.3) / 1.2) : 0; pos.x += (Math.random() - 0.5) * sh; pos.y += (Math.random() - 0.5) * sh;
      }
      const look = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, head, new THREE.Vector3(0, 1, 0)));
      const q = c.from.quat.clone().slerp(look, e);
      if (c.style === 'grab' || c.style === 'lift') q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.sin(c.t * 9) * 0.05 * clamp(1 - c.t / c.dur, 0, 1))));
      return { pos, quat: q, fov: lerp(c.from.fov, c.style === 'turn' ? c.from.fov - 8 : c.from.fov - 14, e), key: 'k16catch', blend: 0, blendBack: 0.35 };
    }
    return origPose ? origPose.apply(this, arguments) : null;
  };

  /* =================================================================
   * 🪂 abilities: glide, crouchHide, shove
   * ================================================================= */
  const NEW_AB = { glide: 'glide', umbrella: 'glide', crouchhide: 'crouchHide', hide: 'crouchHide', invisible: 'crouchHide', shove: 'shove', push: 'shove' };
  const AB = rt => rt.k16ab || (rt.k16ab = new Set());
  K16.has = (rt, a) => AB(rt).has(a);
  K16.unlock = function (rt, a) {
    const n = NEW_AB[String(a || '').toLowerCase().replace(/[\s_-]/g, '')]; if (!n) return false;
    AB(rt).add(n); rt.vm.broadcast('unlocked'); rt.vm.broadcast('unlocked ' + n); return true;
  };
  // unlockAbility "glide" / "crouchHide" / "shove" works too (the old abilities still go to their own code)
  const K14 = Fizz.Kit14;
  if (K14 && K14.unlock && !K14.k16) { K14.k16 = true; const u0 = K14.unlock; K14.unlock = function (rt, ab, quiet) { if (K16.unlock(rt, ab)) return; return u0.apply(this, arguments); }; }
  function shove(rt, o, st) {
    st.shovedAt = rt.time; st.stunUntil = rt.time + 3;
    const p = rt.posOf(o), q = rt.posOf(rt.player); let dx = p.x - q.x, dz = p.z - q.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (o.body) { o.body.velocity.set(dx * 9, 3, dz * 9); }
    else rt.setWorldPos(o, new L.Vec(p.x + dx * 2.5, p.y, p.z + dz * 2.5));
    K16.play(rt, 'push'); AU() && AU().play('punch'); try { rt.burst(rt.posOf(o), 'dust'); } catch (e) { /* */ }
    rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.3;
    try { rt.say(o, 'OOF!', 1.5); } catch (e) { /* */ }
    rt.vm.broadcast('shoved');
  }
  K.hook('post', (rt, dt) => {
    const ab = rt.k16ab; if (!ab || !ab.size || !rt.player || rt.player.destroyed) return;
    const pl = rt.player, c = pl.ctrl, b = pl.body; if (!c || !b) return;
    // 🪂 glide: hold Space while falling and you float down slowly (an umbrella pops open above you)
    if (ab.has('glide')) {
      const gl = !c.grounded && b.velocity.y < -1.5 && rt.keys.has('space') && !rt.inputBlocked();
      if (gl) b.velocity.y = Math.max(b.velocity.y, -1.7);
      umbrella(rt, gl);
    }
    // 🙈 crouch hide: crouching makes you invisible to AI
    if (ab.has('crouchHide')) {
      const hide = !!c.crawling;
      if (hide && !rt.kit.invisible) { rt.kit.invisible = true; rt.k16inv = true; }
      else if (!hide && rt.k16inv) { rt.kit.invisible = false; rt.k16inv = false; }
      if (rt.k16inv !== !!rt.k16invShown) { rt.k16invShown = !!rt.k16inv; if (rt.canvas) rt.canvas.style.filter = rt.k16inv ? 'saturate(.35) brightness(.85) contrast(1.1)' : ''; }
    }
  });
  function umbrella(rt, on) {
    const THREE = T(), cam = rt.pcam || rt.camera; if (!THREE || !cam) return;
    let u = rt.k16umb;
    if (!u && on) {
      if (!cam.parent && rt.scene) rt.scene.add(cam);
      u = rt.k16umb = new THREE.Group();
      const can = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.38, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#e63946', side: THREE.DoubleSide, roughness: 0.6, emissive: new THREE.Color('#e63946').multiplyScalar(0.2) }));
      can.position.y = 0.55; u.add(can);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 6), new THREE.MeshStandardMaterial({ color: '#333' })); pole.position.y = 0.17; u.add(pole);
      u.position.set(0.18, 0.05, -0.35); u.rotation.x = -0.2; cam.add(u);
    }
    if (u) u.visible = on;
  }

  /* =================================================================
   * 🎒 items that stay (or don't) when the scene changes
   * Your bag normally keeps everything between scenes. An Item with "Scene changes: lose it" ticked,
   * or keepItem "Name", no  in code, is taken out of the bag when you go to another scene.
   * ================================================================= */
  K.hook('start', rt => {
    if (!K.inv || !rt.vm) return;
    const inv = K.inv(rt);
    // just arrived from another scene: drop the things that don't come along
    if (rt.k16scene && rt.k16scene !== rt.sceneId) {
      const before = inv.items.length;
      inv.items = inv.items.filter(i => !(inv.defs[String(i.name).toLowerCase()] || {}).leaveBehind);
      if (inv.items.length !== before) { if (inv.sel >= inv.items.length) inv.sel = Math.max(0, inv.items.length - 1); rt.kit.invDirty = true; }
    }
    rt.k16scene = rt.sceneId;
    // remember which items in THIS scene stay behind
    for (const e of rt.kit.entries) if (e.c.type === 'Item' && e.c.leaveBehind && e.c.name) { const k = String(e.c.name).toLowerCase(); inv.defs[k] = Object.assign(inv.defs[k] || {}, { leaveBehind: true }); }
  });

  /* =================================================================
   * 💻 commands
   * ================================================================= */
  K.command((rt, def) => {
    const txt = (a, i) => a[i] === undefined || a[i] === null ? '' : String(a[i]);
    def('hands', (ctx, t, a) => { const act = txt(a, 0) || 'raise'; if (/^(hide|lower|away)$/i.test(act)) { K16.hide(rt); return; } K16.play(rt, act, { side: txt(a, 1), skin: txt(a, 2) || undefined, sleeve: txt(a, 3) || undefined }); }, { global: true });
    def('handsColor', (ctx, t, a) => { const h = H(rt); h.skin = txt(a, 0) || h.skin; h.sleeve = txt(a, 1) || h.sleeve; if (h.rig) ensureRig(rt, { skin: h.skin, sleeve: h.sleeve }); }, { global: true });
    def('hasAbility', (ctx, t, a) => { const n = txt(a, 0); if (K16.has(rt, NEW_AB[n.toLowerCase().replace(/[\s_-]/g, '')] || n)) return true; const s = rt.k14; return !!(s && s.abilities && s.abilities.has(n.toLowerCase())); }, { global: true });
    def('keepItem', (ctx, t, a) => { const n = txt(a, 0); if (!n) return; const inv = K.inv(rt), k = n.toLowerCase(); const keep = a[1] === undefined ? true : L.truthy(a[1]); inv.defs[k] = Object.assign(inv.defs[k] || {}, { leaveBehind: !keep }); }, { global: true });
    def('isCrouching,crouching', () => !!(rt.player && rt.player.ctrl && rt.player.ctrl.crawling), { global: true });
    def('caughtEffect', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : null; const style = txt(a, o ? 1 : 0) || 'turn'; if (o) caughtFx(rt, o, style, () => {}); }, { global: true });
  });

}

/* docs (separate so it runs after the docs module is ready) */
(function (root) {
  'use strict';
  const F = root.Fizz; if (!F || !F.Docs || !F.Docs.addCategory || F.__k16docs) return; F.__k16docs = true;
  const Cm = (name, syntax, desc, example) => ({ name, syntax, desc, example, kind: 'command' });
  try {
    F.Docs.addCategory({ id: 'k16hands', title: '✋ Hands, getting caught & new abilities', blurb: 'First-person hands for cutscenes and gameplay, what happens when an AI catches you, and three new abilities. The AI Brain part also has new boxes: Chase music, Caught sound and Caught style.', items: [
      Cm('hands', 'hands "grab"', 'First-person hands do something: raise, lower, grab, climb, hang, push, pickup, openDoor, shield, wave, knock, look, reach, throw, point. Add "left" or "both" for the one-hand actions. In cutscenes use the ✋ Hands step.', 'when message "found key"\n    hands "pickup"\nend'),
      Cm('handsColor', 'handsColor "#e0ac80", "#3b5b92"', 'Skin colour, then sleeve colour.', 'when start\n    handsColor "#8d5524", "#2a9d8f"\nend'),
      Cm('unlockAbility', 'unlockAbility "glide"', 'New abilities: "glide" (hold Space while falling to float down), "crouchHide" (AI can\'t see you while you crouch), "shove" (push an AI away when it grabs you).', 'when message "got umbrella"\n    unlockAbility "glide"\nend'),
      Cm('hasAbility', 'hasAbility("glide")', 'yes if the player has that ability.', 'when start\n    if hasAbility("shove")\n        say "Try me!"\n    end\nend'),
      Cm('keepItem', 'keepItem "Red Key", no', 'Does this item come with you to the next scene? yes (the normal way) or no (it stays behind). The Item part has a box for this too.', 'when start\n    keepItem "Flashlight", yes\n    keepItem "Toy Sword", no\nend'),
      Cm('isCrouching', 'isCrouching()', 'yes while the player is crouching (C).', 'every 0.2 seconds\n    setInvisible isCrouching()\nend'),
      Cm('caughtEffect', 'caughtEffect Neighbour, "grab"', 'Plays a caught effect with that character: "turn", "grab", "lift" or "fade".', 'when touch "Player"\n    caughtEffect me, "lift"\nend')
    ] });
  } catch (e) { /* docs are optional */ }
})(typeof window !== 'undefined' ? window : globalThis);
