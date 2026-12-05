/*!
 * Fizz Studio — gameplay kit, part 9: floppy bubble people
 * Customisable bubble characters (costumes, hats, faces, markers), noodle arms that reach where you look,
 * grabbing and hanging on to anything (walls, props, cars, lorries, planes, friends), real physics ragdolls,
 * punches and knock-outs, seated driving with a free camera, sky-diving drops, comic explosions,
 * player markers and a big bag of silly sound effects.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit9Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, U = Fizz.Util;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit8 || {};
  const K9 = Fizz.Kit9 = { entityProviders: [], vehicleSeats: new WeakMap() };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const S8 = rt => (K8.state ? K8.state(rt) : (rt.k8 || (rt.k8 = {})));
  const S9 = rt => rt.k9 || (rt.k9 = { hands: [null, null], remotes: new Map(), fx: [], oofs: [], cam: { yaw: 0, pitch: -0.25, idle: 0 } });
  const store = { get(k, d) { try { const v = localStorage.getItem('fizz:bp:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fizz:bp:' + k, JSON.stringify(v)); } catch (e) { /* */ } } };
  K9.store = store;

  /* =====================================================================
   * SILLY SOUNDS (all made on the fly, no files)
   * ===================================================================== */
  const A = () => Fizz.Audio;
  const ac = () => A().ensure();
  let sfxBus = null;
  function bus() { const c = ac(); if (!c) return null; if (!sfxBus || sfxBus.context !== c) { sfxBus = c.createGain(); sfxBus.gain.value = 1; sfxBus.connect(A().master); } return sfxBus; }
  function osc(type, f0, f1, dur, vol, at, curve, dest) {
    const c = ac(); if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) { if (curve === 'lin') o.frequency.linearRampToValueAtTime(f1, t + dur); else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || bus()); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function wob(type, f0, f1, dur, vol, lfo, depth, at) { const c = ac(); if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1 || f0), t + dur); l.frequency.value = lfo; lg.gain.value = depth; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(bus()); o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05); }
  function nz(dur, vol, f0, f1, at, type) { const c = ac(); if (!c || !A().noiseBuf) return; const t = c.currentTime + (at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A().noiseBuf; s.loop = true; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 || f0), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus()); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  /** a little gibberish voice: each character has their own pitch */
  function babble(pitch, n, vol, mood) { const c = ac(); if (!c) return; const p = pitch || 1; for (let i = 0; i < (n || 4); i++) { const f = (180 + Math.random() * 160) * p * (mood === 'angry' ? 0.8 : mood === 'happy' ? 1.2 : 1); osc(i % 2 ? 'triangle' : 'square', f, f * (0.8 + Math.random() * 0.5), 0.08 + Math.random() * 0.06, (vol || 0.06), i * 0.1); } }
  const SFX = {
    boing: v => { wob('sine', 180, 520, 0.45, 0.22 * v, 16, 60); },
    bonk: v => { osc('square', 520, 130, 0.16, 0.18 * v); nz(0.08, 0.2 * v, 3000, 400); },
    squeak: v => { osc('sine', 900, 1500, 0.08, 0.15 * v); osc('sine', 1500, 800, 0.1, 0.13 * v, 0.08); },
    slideUp: v => { osc('sine', 300, 1400, 0.6, 0.15 * v, 0, 'lin'); },
    slideDown: v => { osc('sine', 1400, 250, 0.7, 0.15 * v, 0, 'lin'); },
    kazoo: v => { wob('sawtooth', 330, 392, 0.4, 0.07 * v, 7, 12); wob('sawtooth', 392, 330, 0.4, 0.07 * v, 7, 12); },
    honk: v => { osc('square', 330, 300, 0.22, 0.12 * v); osc('square', 415, 380, 0.22, 0.09 * v); },
    clown: v => { osc('square', 600, 420, 0.12, 0.1 * v); osc('square', 420, 600, 0.12, 0.1 * v, 0.13); },
    splat: v => { nz(0.25, 0.4 * v, 1800, 120); osc('sine', 160, 50, 0.25, 0.25 * v); },
    pop: v => { osc('sine', 800, 200, 0.07, 0.2 * v); },
    whoosh: v => { nz(0.35, 0.25 * v, 300, 3000, 0, 'bandpass'); },
    swish: v => { nz(0.18, 0.2 * v, 2500, 600, 0, 'bandpass'); },
    chaching: v => { osc('square', 1320, 1320, 0.08, 0.08 * v); osc('square', 1760, 1760, 0.35, 0.08 * v, 0.08); nz(0.2, 0.08 * v, 6000, 3000, 0.05, 'highpass'); },
    scratch: v => { nz(0.25, 0.3 * v, 2500, 400, 0, 'bandpass'); nz(0.15, 0.3 * v, 400, 2500, 0.25, 'bandpass'); },
    sadTrombone: v => { [[294, 0], [277, 0.35], [262, 0.7], [247, 1.05]].forEach(([f, d], i) => wob('sawtooth', f, i === 3 ? f * 0.94 : f, i === 3 ? 1.1 : 0.32, 0.07 * v, i === 3 ? 6 : 0.1, i === 3 ? 8 : 0.1, d)); },
    airhorn: v => { for (const d of [0, 0.25, 0.5]) { osc('sawtooth', 466, 460, 0.2, 0.09 * v, d); osc('sawtooth', 587, 580, 0.2, 0.07 * v, d); } },
    waah: v => { const f = 380 + Math.random() * 140; wob('sawtooth', f, f * 0.55, 0.9, 0.09 * v, 9, 30); },
    wahoo: v => { osc('square', 330, 520, 0.18, 0.08 * v); osc('square', 520, 660, 0.25, 0.08 * v, 0.18); },
    oof: v => { const f = 220 + Math.random() * 100; osc('sawtooth', f, f * 0.6, 0.22, 0.1 * v); nz(0.12, 0.12 * v, 900, 300); },
    yay: v => { osc('square', 520, 780, 0.18, 0.07 * v); osc('square', 660, 990, 0.25, 0.07 * v, 0.15); },
    moo: v => { wob('sawtooth', 140, 110, 1.1, 0.1 * v, 5, 6); },
    cluck: v => { for (let i = 0; i < 3; i++) osc('square', 900, 600, 0.06, 0.06 * v, i * 0.09); },
    bark: v => { osc('sawtooth', 420, 220, 0.12, 0.13 * v); nz(0.1, 0.12 * v, 1500, 500); osc('sawtooth', 460, 240, 0.12, 0.12 * v, 0.2); },
    quack: v => { wob('sawtooth', 700, 520, 0.18, 0.08 * v, 30, 80); },
    dolphin: v => { for (let i = 0; i < 4; i++) osc('sine', 1800 + Math.random() * 1200, 2600 + Math.random() * 1500, 0.07, 0.07 * v, i * 0.07); },
    snore: v => { nz(1.2, 0.12 * v, 300, 120); },
    tada: v => { [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, f, i === 3 ? 0.7 : 0.14, 0.12 * v, i * 0.1)); },
    punch: v => { nz(0.12, 0.35 * v, 1200, 200); osc('sine', 120, 50, 0.15, 0.3 * v); },
    smack: v => { nz(0.06, 0.4 * v, 5000, 1500, 0, 'highpass'); osc('square', 300, 90, 0.1, 0.12 * v); },
    grab: v => { osc('sine', 260, 420, 0.07, 0.1 * v); },
    letgo: v => { osc('sine', 420, 220, 0.07, 0.06 * v); },
    umbrella: v => { nz(0.3, 0.3 * v, 200, 1500, 0, 'bandpass'); osc('triangle', 200, 300, 0.2, 0.1 * v); },
    magic: v => { for (let i = 0; i < 6; i++) osc('sine', 800 + i * 220, 900 + i * 260, 0.12, 0.06 * v, i * 0.05); },
    zap: v => { osc('sawtooth', 1200, 80, 0.25, 0.09 * v); },
    bigboom: v => { nz(1.6, 0.9 * v, 900, 40); osc('sine', 90, 25, 1.2, 0.7 * v); osc('square', 60, 30, 0.5, 0.15 * v); nz(0.4, 0.4 * v, 4000, 800, 0, 'bandpass'); },
    boom: v => { nz(0.9, 0.7 * v, 1500, 60); osc('sine', 110, 30, 0.7, 0.55 * v); },
    splash: v => { nz(0.5, 0.35 * v, 2500, 300, 0, 'bandpass'); },
    engineSputter: v => { for (let i = 0; i < 5; i++) nz(0.05, 0.2 * v, 400, 200, i * 0.09); },
    bubble: v => { for (let i = 0; i < 3; i++) osc('sine', 400 + Math.random() * 600, 900 + Math.random() * 600, 0.06, 0.06 * v, i * 0.06); },
    ding: v => { osc('triangle', 1318, 1318, 0.5, 0.12 * v); },
    bell: v => { osc('triangle', 988, 988, 0.6, 0.12 * v); osc('triangle', 1318, 1318, 0.5, 0.08 * v); },
    drumroll: v => { for (let i = 0; i < 18; i++) nz(0.05, 0.12 * v, 900, 300, i * 0.05); },
    cheer: v => { for (let i = 0; i < 8; i++) babble(1 + Math.random() * 0.6, 1, 0.04 * v, 'happy'); nz(1, 0.08 * v, 2000, 1500, 0, 'bandpass'); },
    gasp: v => { nz(0.3, 0.12 * v, 1600, 3000, 0, 'bandpass'); },
    fart: v => { wob('sawtooth', 90, 60, 0.5, 0.12 * v, 25, 20); },
    blip: v => { osc('square', 880, 880, 0.05, 0.06 * v); }
  };
  /** play a silly sound; with a position it gets quieter far away */
  function sfx(rt, name, vol, at) {
    const f = SFX[name]; if (!f) { Fizz.Audio.play(name, vol); return; }
    let v = vol === undefined ? 1 : vol;
    if (at && rt && rt.camera) { const d = rt.camera.position.distanceTo(at); if (d > 90) return; v *= clamp(1 - d / 90, 0, 1); }
    try { f(v); } catch (e) { /* audio not ready */ }
  }
  K9.sfx = sfx; K9.babble = babble; K9.SFX = SFX;
  /** the game view's size in CSS pixels, read from the canvas (reading clientWidth every frame made the browser re-layout the page) */
  K9.uiSize = rt => { const r = rt.renderer, c = r && r.domElement; if (c && c.width) { const pr = r.getPixelRatio ? r.getPixelRatio() : 1; return [c.width / pr, c.height / pr]; } return [window.innerWidth, window.innerHeight]; };

  /* =====================================================================
   * WARDROBE: everything a bubble can wear
   * ===================================================================== */
  const COLORS = ['#ffd166', '#ff8fb8', '#7ed6df', '#a29bfe', '#7bd389', '#ffb38a', '#74b9ff', '#ff6b6b', '#f5f6fa', '#2d3436', '#e17055', '#fdcb6e', '#55efc4', '#fd79a8', '#b2bec3', '#8d5524'];
  const W = {
    color: COLORS.map((c, i) => ({ id: 'c' + i, name: c, price: i < 8 ? 0 : 40 })),
    eyes: [['normal', 'Normal', 0], ['sleepy', 'Sleepy', 0], ['angry', 'Grumpy', 30], ['googly', 'Googly', 60], ['hearts', 'In love', 80], ['stars', 'Starstruck', 80], ['cyclops', 'One big eye', 120], ['tiny', 'Tiny dots', 30], ['sparkle', 'Sparkly', 60], ['swirl', 'Dizzy', 90]],
    mouth: [['smile', 'Smile', 0], ['grin', 'Big grin', 0], ['o', 'Ooh', 20], ['tongue', 'Tongue out', 40], ['mustache', 'Mustache', 60], ['beard', 'Wizard beard', 120], ['teeth', 'Buck teeth', 60], ['frown', 'Frown', 20], ['lips', 'Kissy', 50]],
    hat: [['none', 'No hat', 0], ['cap', 'Courier cap', 0], ['tophat', 'Top hat', 120], ['cowboy', 'Cowboy hat', 100], ['crown', 'Crown', 400], ['chef', 'Chef hat', 80], ['hardhat', 'Hard hat', 60], ['propeller', 'Propeller cap', 150], ['cone', 'Traffic cone', 50], ['viking', 'Viking helmet', 160], ['party', 'Party hat', 40], ['beanie', 'Beanie', 40], ['pirate', 'Pirate hat', 140], ['wizard', 'Wizard hat', 200], ['flowers', 'Flower crown', 90], ['bubble', 'Space helmet', 250], ['fish', 'Fish hat', 180], ['straw', 'Straw hat', 60], ['bunny', 'Bunny ears', 90], ['antlers', 'Antlers', 110], ['halo', 'Halo', 300], ['cake', 'Birthday cake', 220], ['bucket', 'Bucket', 20], ['afro', 'Big afro', 130], ['mohawk', 'Mohawk', 110], ['chicken', 'Chicken on head', 260], ['police', 'Police hat', 140], ['toilet', 'Plunger', 70]],
    face: [['none', 'Nothing', 0], ['glasses', 'Glasses', 40], ['shades', 'Cool shades', 90], ['monocle', 'Monocle', 120], ['clown', 'Clown nose', 50], ['eyepatch', 'Eye patch', 60], ['snorkel', 'Snorkel', 80], ['3d', '3D glasses', 70], ['bandit', 'Bandit mask', 100], ['blush', 'Big blush', 20], ['nerd', 'Nerd glasses', 60], ['band', 'Bandage', 30]],
    costume: [['none', 'Just me', 0], ['hotdog', 'Hot dog', 300], ['banana', 'Banana', 300], ['pizza', 'Pizza slice', 280], ['shark', 'Shark', 350], ['dino', 'Dinosaur', 350], ['chicken', 'Chicken', 260], ['box', 'Cardboard box', 120], ['astronaut', 'Astronaut', 400], ['knight', 'Knight', 380], ['ghost', 'Ghost', 200], ['carrot', 'Carrot', 220], ['burger', 'Burger', 300], ['taco', 'Taco', 280], ['duck', 'Rubber duck', 320], ['robot', 'Robot', 360], ['bee', 'Bee', 260], ['frog', 'Frog', 240], ['pumpkin', 'Pumpkin', 220], ['avocado', 'Avocado', 260], ['icecream', 'Ice cream', 300], ['suit', 'Fancy suit', 200], ['hoodie', 'Hoodie', 120], ['tutu', 'Tutu', 140], ['overalls', 'Overalls', 100], ['hero', 'Superhero', 350], ['police', 'Police uniform', 220], ['doctor', 'Doctor coat', 180], ['chef', 'Chef apron', 120], ['courier', 'Bubble Post uniform', 0]],
    back: [['none', 'Nothing', 0], ['bag', 'Courier bag', 0], ['backpack', 'Backpack', 60], ['cape', 'Cape', 150], ['wings', 'Angel wings', 280], ['batwings', 'Bat wings', 260], ['jetpack', 'Jetpack (looks only)', 300], ['shell', 'Turtle shell', 200], ['balloon', 'Balloon', 60], ['guitar', 'Guitar', 180], ['surfboard', 'Surfboard', 160], ['flag', 'Little flag', 80], ['sword', 'Foam sword', 120], ['fish', 'Big fish', 140]],
    feet: [['normal', 'Bare blobs', 0], ['boots', 'Boots', 50], ['flippers', 'Flippers', 90], ['clown', 'Clown shoes', 110], ['skates', 'Roller skates', 140], ['sneakers', 'Sneakers', 60], ['bunny', 'Bunny slippers', 120]],
    size: [['normal', 'Normal', 0], ['tall', 'Tall', 80], ['chubby', 'Chubby', 80], ['tiny', 'Tiny', 120], ['long', 'Noodle', 150]],
    mIcon: ['📦', '⭐', '❤️', '😎', '🐸', '🍕', '🌭', '🍌', '🦄', '👑', '🔥', '💀', '👻', '🚀', '🐱', '🐶', '🦆', '🍩', '🎮', '🌈', '⚡', '🎈', '🐟', '🤡'],
    mColor: ['#ff5a8a', '#ffd166', '#4ecdc4', '#a98bff', '#7bd389', '#ff7a1a', '#5cc8ff', '#ffffff', '#2d3436', '#e8323c', '#ffe066', '#55efc4'],
    mShape: [['pin', 'Pin'], ['star', 'Star'], ['heart', 'Heart'], ['flag', 'Flag'], ['ring', 'Ring']]
  };
  for (const k of ['eyes', 'mouth', 'hat', 'face', 'costume', 'back', 'feet', 'size']) W[k] = W[k].map(([id, name, price]) => ({ id, name, price }));
  K9.WARDROBE = W; K9.COLORS = COLORS;
  const DEFAULT_OUTFIT = { color: 0, eyes: 0, mouth: 0, hat: 1, face: 0, costume: 29, back: 1, feet: 0, size: 0, mIcon: 0, mColor: 0, mShape: 0 };
  const OUT_KEYS = ['color', 'eyes', 'mouth', 'hat', 'face', 'costume', 'back', 'feet', 'size', 'mIcon', 'mColor', 'mShape'];
  const encodeOutfit = o => OUT_KEYS.map(k => o[k] | 0).join('.');
  const decodeOutfit = s => { const out = Object.assign({}, DEFAULT_OUTFIT); if (typeof s === 'string') s.split('.').forEach((v, i) => { if (OUT_KEYS[i] !== undefined && /^\d+$/.test(v)) out[OUT_KEYS[i]] = +v; }); return out; };
  K9.encodeOutfit = encodeOutfit; K9.decodeOutfit = decodeOutfit; K9.DEFAULT_OUTFIT = DEFAULT_OUTFIT;
  function randomOutfit(R, job) { const r = R || Math.random, p = a => Math.floor(r() * a.length); const o = { color: p(COLORS), eyes: p(W.eyes), mouth: p(W.mouth), hat: r() < 0.6 ? p(W.hat) : 0, face: r() < 0.35 ? p(W.face) : 0, costume: r() < 0.12 ? p(W.costume) : [21, 22, 24, 23, 0, 0, 0][p([0, 0, 0, 0, 0, 0, 0])], back: r() < 0.3 ? p(W.back) : 0, feet: r() < 0.5 ? p(W.feet) : 0, size: r() < 0.35 ? p(W.size) : 0, mIcon: p(W.mIcon), mColor: p(W.mColor), mShape: 0 }; if (job) Object.assign(o, job); return o; }
  K9.randomOutfit = randomOutfit;
  const idx = (list, id) => Math.max(0, list.findIndex(x => x.id === id));
  K9.idx = idx;

  /* =====================================================================
   * THE BUBBLE CHARACTER: built from shapes, posed every frame
   * ===================================================================== */
  const matCache = new Map();
  function mat(color, kind) { const key = color + '|' + (kind || ''); let m = matCache.get(key); if (m) return m; const THREE = T();
    if (kind === 'glow') m = new THREE.MeshBasicMaterial({ color });
    else if (kind === 'glass') m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, depthWrite: false });
    else if (kind === 'flat') m = new THREE.MeshLambertMaterial({ color, flatShading: true });
    else if (kind === 'metal') m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.7 });
    else m = new THREE.MeshStandardMaterial({ color, roughness: kind === 'matte' ? 0.85 : 0.32, metalness: 0.02 });
    matCache.set(key, m); return m; }
  K9.mat = mat;
  const G = {};
  function geo(kind) { if (G[kind]) return G[kind]; const THREE = T();
    const g = { s: () => new THREE.SphereGeometry(1, 14, 10), sl: () => new THREE.SphereGeometry(1, 8, 6), b: () => new THREE.BoxGeometry(1, 1, 1), cy: () => new THREE.CylinderGeometry(1, 1, 1, 12), cyl: () => new THREE.CylinderGeometry(1, 1, 1, 7), co: () => new THREE.ConeGeometry(1, 1, 12), co4: () => new THREE.ConeGeometry(1, 1, 4), to: () => new THREE.TorusGeometry(1, 0.25, 6, 16), ring: () => new THREE.TorusGeometry(1, 0.12, 5, 18), hs: () => new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), seg: () => { const c = new THREE.CylinderGeometry(1, 1, 1, 8, 1); c.translate(0, 0.5, 0); return c; }, star: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); }, heart: () => { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(1.4, 0, 1, 1.1, 0, 0.45); s.bezierCurveTo(-1, 1.1, -1.4, 0, 0, -1); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); } }[kind];
    G[kind] = g(); return G[kind]; }
  K9.geo = geo;
  /** add a little shape to a parent */
  function part(parent, kind, color, pos, scale, rot, mkind) { const THREE = T(); const m = new THREE.Mesh(geo(kind), mat(color, mkind)); if (pos) m.position.set(pos[0], pos[1], pos[2]); if (scale) { if (typeof scale === 'number') m.scale.setScalar(scale); else m.scale.set(scale[0], scale[1], scale[2]); } if (rot) m.rotation.set(rot[0], rot[1], rot[2]); m.castShadow = true; parent.add(m); return m; }
  K9.part = part;
  const SIZES = { normal: [1, 1, 1], tall: [0.95, 1.22, 0.95], chubby: [1.25, 0.95, 1.2], tiny: [0.72, 0.72, 0.72], long: [0.85, 1.45, 0.85] };

  function buildChar(outfit, opts) {
    const THREE = T(), o = Object.assign({}, DEFAULT_OUTFIT, outfit || {});
    const col = COLORS[o.color] || COLORS[0], dark = new THREE.Color(col).offsetHSL(0, 0, -0.18).getStyle();
    const g = new THREE.Group(), id = (list, i) => (W[list][i] || W[list][0]).id;
    const sz = SIZES[id('size', o.size)] || SIZES.normal;
    // torso and head: separate so they can wobble and ragdoll
    const torso = new THREE.Group(), head = new THREE.Group(); g.add(torso, head);
    const body = part(torso, 's', col, [0, 0, 0], [0.42 * sz[0], 0.46 * sz[1], 0.4 * sz[2]]);
    const skull = part(head, 's', col, [0, 0, 0], [0.37 * sz[0], 0.35 * Math.min(sz[1], 1.1), 0.36 * sz[2]]);
    // face
    const eyes = id('eyes', o.eyes), face = new THREE.Group(); face.position.set(0, 0.02, 0.3 * sz[2]); head.add(face);
    const pupils = [], lids = [];
    const eye = x => { const e = part(face, 's', '#ffffff', [x, 0.05, 0], [0.11, 0.13, 0.07]); const p = part(e, 's', '#1b1530', [0, -0.1, 0.65], [0.55, 0.55, 0.5]); pupils.push(p); lids.push(e); return e; };
    if (eyes === 'cyclops') { const e = part(face, 's', '#ffffff', [0, 0.06, 0.02], [0.19, 0.19, 0.09]); pupils.push(part(e, 's', '#1b1530', [0, -0.05, 0.65], [0.5, 0.5, 0.5])); lids.push(e); }
    else if (eyes === 'hearts' || eyes === 'stars') { for (const x of [-0.12, 0.12]) { const m = part(face, eyes === 'hearts' ? 'heart' : 'star', eyes === 'hearts' ? '#ff3b6b' : '#ffd32a', [x, 0.07, 0.02], [0.08, 0.08, 0.08]); lids.push(m); } }
    else if (eyes === 'tiny') { for (const x of [-0.11, 0.11]) lids.push(part(face, 's', '#1b1530', [x, 0.06, 0.03], [0.035, 0.045, 0.03])); }
    else if (eyes === 'swirl') { for (const x of [-0.12, 0.12]) { const e = part(face, 's', '#ffffff', [x, 0.05, 0], [0.11, 0.12, 0.06]); part(e, 'ring', '#1b1530', [0, 0, 0.7], [0.55, 0.55, 0.55]); part(e, 'ring', '#1b1530', [0, 0, 0.75], [0.25, 0.25, 0.25]); lids.push(e); } }
    else { eye(-0.12); eye(0.12);
      if (eyes === 'sleepy') for (const l of lids) part(l, 'hs', col, [0, 0.05, 0.05], [1.08, 1.08, 1.1], [0, 0, 0]);
      if (eyes === 'angry') lids.forEach((l, i) => part(l, 'b', '#1b1530', [0, 1, 0.6], [1.4, 0.25, 0.3], [0, 0, i ? 0.5 : -0.5]));
      if (eyes === 'googly') lids.forEach(l => l.scale.multiplyScalar(1.35));
      if (eyes === 'sparkle') pupils.forEach(p => { p.scale.multiplyScalar(1.4); part(p, 's', '#ffffff', [0.3, 0.3, 0.6], 0.3); }); }
    if (o.eyes === idx(W.eyes, 'hearts') || eyes === 'stars') { /* no blinking */ }
    const mouthKind = id('mouth', o.mouth), mouth = new THREE.Group(); mouth.position.set(0, -0.14, 0.03); face.add(mouth);
    if (mouthKind === 'smile' || mouthKind === 'grin') { const t = new THREE.Mesh(new THREE.TorusGeometry(mouthKind === 'grin' ? 0.09 : 0.065, 0.018, 6, 12, Math.PI), mat('#5a1f3a')); t.rotation.z = Math.PI; mouth.add(t); if (mouthKind === 'grin') part(mouth, 'b', '#ffffff', [0, -0.03, 0], [0.12, 0.03, 0.01]); }
    else if (mouthKind === 'o') part(mouth, 's', '#5a1f3a', [0, -0.03, 0], [0.04, 0.05, 0.02]);
    else if (mouthKind === 'tongue') { part(mouth, 's', '#5a1f3a', [0, -0.02, 0], [0.07, 0.035, 0.02]); part(mouth, 's', '#ff6b8a', [0, -0.06, 0.01], [0.035, 0.045, 0.02]); }
    else if (mouthKind === 'mustache') { for (const x of [-1, 1]) part(mouth, 's', '#3d2b1f', [x * 0.06, 0.03, 0.01], [0.07, 0.03, 0.03], [0, 0, x * 0.3]); part(mouth, 's', '#5a1f3a', [0, -0.03, 0], [0.05, 0.02, 0.02]); }
    else if (mouthKind === 'beard') { part(mouth, 'co', '#ecf0f1', [0, -0.12, 0.02], [0.14, 0.26, 0.05], [Math.PI, 0, 0]); }
    else if (mouthKind === 'teeth') { part(mouth, 's', '#5a1f3a', [0, 0, 0], [0.06, 0.03, 0.02]); for (const x of [-0.016, 0.016]) part(mouth, 'b', '#ffffff', [x, -0.03, 0.01], [0.026, 0.04, 0.01]); }
    else if (mouthKind === 'frown') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.017, 6, 12, Math.PI), mat('#5a1f3a')); t.position.y = -0.05; mouth.add(t); }
    else if (mouthKind === 'lips') part(mouth, 's', '#ff3b6b', [0, -0.02, 0], [0.05, 0.035, 0.03]);
    for (const x of [-0.2, 0.2]) part(face, 's', '#ff8fb8', [x, -0.08, -0.03], [0.05, 0.03, 0.02]);
    // face things
    const fc = id('face', o.face);
    if (fc === 'glasses' || fc === 'nerd' || fc === '3d') { for (const [i, x] of [[0, -0.12], [1, 0.12]]) { part(face, 'ring', fc === 'nerd' ? '#2d3436' : '#555', [x, 0.05, 0.06], [0.1, 0.1, 0.4]); if (fc === '3d') part(face, 'cy', i ? '#3498db' : '#e74c3c', [x, 0.05, 0.06], [0.09, 0.01, 0.09], [Math.PI / 2, 0, 0], 'glass'); } part(face, 'b', '#555', [0, 0.06, 0.06], [0.06, 0.012, 0.01]); if (fc === 'nerd') part(face, 'b', '#ffffff', [0, 0.06, 0.07], [0.03, 0.04, 0.02]); }
    else if (fc === 'shades') { part(face, 'b', '#111', [0, 0.06, 0.06], [0.36, 0.09, 0.04]); part(face, 'b', '#111', [0, 0.1, 0.05], [0.4, 0.02, 0.03]); }
    else if (fc === 'monocle') { part(face, 'ring', '#d4af37', [0.12, 0.05, 0.07], [0.1, 0.1, 0.4]); part(face, 'cyl', '#d4af37', [0.2, -0.08, 0.05], [0.005, 0.25, 0.005]); }
    else if (fc === 'clown') part(face, 's', '#ff2d2d', [0, -0.04, 0.09], 0.07);
    else if (fc === 'eyepatch') { part(face, 's', '#111', [0.12, 0.05, 0.06], [0.1, 0.1, 0.03]); part(head, 'to', '#111', [0, 0.06, 0], [0.37, 0.37, 0.12], [Math.PI / 2 - 0.25, 0, 0]); }
    else if (fc === 'snorkel') { part(face, 'b', '#5cc8ff', [0, 0.05, 0.06], [0.36, 0.14, 0.06], null, 'glass'); part(head, 'cy', '#ff7a1a', [0.34, 0.25, 0.05], [0.025, 0.45, 0.025]); }
    else if (fc === 'bandit') part(face, 'b', '#2d3436', [0, 0.06, 0.03], [0.42, 0.1, 0.03]);
    else if (fc === 'blush') for (const x of [-0.2, 0.2]) part(face, 's', '#ff3b6b', [x, -0.07, -0.02], [0.07, 0.04, 0.02]);
    else if (fc === 'band') part(head, 'b', '#f5e6c8', [0.15, 0.2, 0.26], [0.18, 0.06, 0.02], [0, 0.3, 0.5]);
    // hats
    const hat = new THREE.Group(); hat.position.y = 0.3 * Math.min(sz[1], 1.1); head.add(hat); buildHat(hat, id('hat', o.hat), col);
    // costume (around the body, sometimes the head)
    buildCostume(torso, head, id('costume', o.costume), col, sz);
    // back things
    const back = new THREE.Group(); back.position.set(0, 0.05, -0.36 * sz[2]); torso.add(back); buildBack(back, id('back', o.back));
    // arms: noodles with mitten hands
    const arms = [0, 1].map(i => { const up = part(g, 'seg', col, null, [0.085, 0.3, 0.085]), lo = part(g, 'seg', col, null, [0.08, 0.3, 0.08]), hand = part(g, 's', col, null, [0.12, 0.11, 0.12]); return { up, lo, hand, side: i ? 1 : -1 }; });
    // feet
    const fk = id('feet', o.feet), feet = [0, 1].map(i => { const f = new THREE.Group(); g.add(f); buildFoot(f, fk, col, i); return f; });
    const ch = { g, torso, head, body, skull, face, pupils, lids, mouth, arms, feet, hat, sz, outfit: o, color: col, dark, name: opts && opts.name };
    ch.marker = { icon: W.mIcon[o.mIcon] || '📦', color: W.mColor[o.mColor] || '#ff5a8a', shape: (W.mShape[o.mShape] || W.mShape[0])[0] };
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.userData.k9char = ch; } });
    return ch;
  }
  K9.buildChar = buildChar;
  function disposeChar(ch) { if (!ch) return; if (ch.g.parent) ch.g.parent.remove(ch.g); ch.g.traverse(m => { if (m.geometry && !Object.values(G).includes(m.geometry)) m.geometry.dispose(); }); }
  K9.disposeChar = disposeChar;
  function buildHat(h, k, col) {
    const P = (kind, c, p, s, r, m) => part(h, kind, c, p, s, r, m);
    switch (k) {
      case 'cap': P('hs', '#ff5a8a', [0, -0.02, 0], [0.33, 0.2, 0.33]); P('cy', '#ff5a8a', [0, -0.02, 0.24], [0.2, 0.02, 0.17]); P('s', '#ffd166', [0, 0.17, 0], 0.04); break;
      case 'tophat': P('cy', '#1b1530', [0, 0.18, 0], [0.2, 0.36, 0.2]); P('cy', '#1b1530', [0, 0.01, 0], [0.33, 0.03, 0.33]); P('cy', '#e8323c', [0, 0.06, 0], [0.205, 0.06, 0.205]); break;
      case 'cowboy': P('cy', '#a0652d', [0, 0.02, 0], [0.48, 0.03, 0.48]); P('cy', '#a0652d', [0, 0.13, 0], [0.22, 0.22, 0.2]); P('cy', '#5a3818', [0, 0.06, 0], [0.225, 0.05, 0.205]); break;
      case 'crown': { P('cy', '#ffd32a', [0, 0.08, 0], [0.24, 0.16, 0.24], null, 'metal'); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P('co', '#ffd32a', [Math.sin(a) * 0.21, 0.22, Math.cos(a) * 0.21], [0.06, 0.12, 0.06], null, 'metal'); P('s', ['#e74c3c', '#3498db', '#2ecc71'][i % 3], [Math.sin(a) * 0.24, 0.08, Math.cos(a) * 0.24], 0.035); } break; }
      case 'chef': P('cy', '#ffffff', [0, 0.1, 0], [0.24, 0.2, 0.24]); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P('s', '#ffffff', [Math.sin(a) * 0.14, 0.27, Math.cos(a) * 0.14], 0.14); } P('s', '#ffffff', [0, 0.32, 0], 0.15); break;
      case 'hardhat': P('hs', '#ffc312', [0, -0.02, 0], [0.36, 0.26, 0.36]); P('cy', '#ffc312', [0, -0.02, 0.04], [0.4, 0.02, 0.42]); P('b', '#ffc312', [0, 0.2, 0], [0.06, 0.06, 0.4]); break;
      case 'propeller': { P('hs', '#e74c3c', [0, -0.02, 0], [0.33, 0.2, 0.33]); P('cyl', '#555', [0, 0.22, 0], [0.02, 0.1, 0.02]); const pr = new (T().Group)(); pr.position.y = 0.28; h.add(pr); part(pr, 'b', '#ffd32a', [0, 0, 0], [0.5, 0.02, 0.07]); part(pr, 'b', '#3498db', [0, 0, 0], [0.07, 0.02, 0.5]); h.userData.spin = pr; break; }
      case 'cone': P('co', '#ff7a1a', [0, 0.25, 0], [0.24, 0.55, 0.24]); P('cy', '#ffffff', [0, 0.2, 0], [0.17, 0.07, 0.17]); P('b', '#ff7a1a', [0, -0.02, 0], [0.5, 0.04, 0.5]); break;
      case 'viking': P('hs', '#95a5a6', [0, -0.02, 0], [0.35, 0.26, 0.35], null, 'metal'); for (const x of [-1, 1]) P('co', '#f5f0e1', [x * 0.36, 0.12, 0], [0.06, 0.3, 0.06], [0, 0, -x * 0.7]); break;
      case 'party': P('co', '#a29bfe', [0, 0.2, 0], [0.15, 0.42, 0.15]); P('s', '#ffd32a', [0, 0.43, 0], 0.05); for (let i = 0; i < 3; i++) P('to', ['#ff5a8a', '#7bd389', '#ffd166'][i], [0, 0.05 + i * 0.1, 0], [0.13 - i * 0.035, 0.13 - i * 0.035, 0.1], [Math.PI / 2, 0, 0]); break;
      case 'beanie': P('hs', '#e84393', [0, -0.04, 0], [0.37, 0.3, 0.37]); P('cy', '#fd79a8', [0, -0.03, 0], [0.375, 0.08, 0.375]); P('s', '#ffffff', [0, 0.27, 0], 0.08); break;
      case 'pirate': P('b', '#1b1530', [0, 0.08, 0], [0.62, 0.16, 0.26]); P('s', '#1b1530', [0, 0.12, 0], [0.24, 0.12, 0.22]); P('s', '#ffffff', [0, 0.11, 0.21], 0.05); break;
      case 'wizard': P('co', '#4834d4', [0, 0.32, 0], [0.26, 0.7, 0.26]); P('cy', '#4834d4', [0, 0.01, 0], [0.42, 0.02, 0.42]); P('star', '#ffd32a', [0.12, 0.25, 0.17], 0.06); P('star', '#ffd32a', [-0.06, 0.45, 0.1], 0.04); break;
      case 'flowers': for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P('s', ['#ff5a8a', '#ffd166', '#a29bfe', '#ffffff'][i % 4], [Math.sin(a) * 0.3, -0.04, Math.cos(a) * 0.3], 0.07); } break;
      case 'bubble': P('s', '#bfe6ff', [0, -0.28, 0], [0.5, 0.5, 0.5], null, 'glass'); P('to', '#dfe6e9', [0, -0.62, 0], [0.42, 0.42, 0.5], [Math.PI / 2, 0, 0]); break;
      case 'fish': P('s', '#ff9f43', [0, 0.1, 0], [0.38, 0.17, 0.19]); P('co4', '#ff9f43', [0, 0.1, -0.42], [0.15, 0.2, 0.08], [-Math.PI / 2, 0, 0]); P('s', '#ffffff', [0.13, 0.15, 0.27], 0.05); P('s', '#ffffff', [-0.13, 0.15, 0.27], 0.05); break;
      case 'straw': P('cy', '#f6d365', [0, 0.01, 0], [0.55, 0.025, 0.55]); P('hs', '#f6d365', [0, 0.02, 0], [0.26, 0.2, 0.26]); P('cy', '#e74c3c', [0, 0.05, 0], [0.265, 0.04, 0.265]); break;
      case 'bunny': for (const x of [-0.12, 0.12]) { P('s', '#ffffff', [x, 0.28, 0], [0.07, 0.25, 0.04], [0, 0, x]); P('s', '#ff9ff3', [x, 0.28, 0.02], [0.04, 0.18, 0.03], [0, 0, x]); } break;
      case 'antlers': for (const x of [-1, 1]) { P('cyl', '#8d5524', [x * 0.14, 0.16, 0], [0.025, 0.3, 0.025], [0, 0, -x * 0.4]); P('cyl', '#8d5524', [x * 0.22, 0.25, 0.04], [0.02, 0.14, 0.02], [0.4, 0, x * 0.6]); } break;
      case 'halo': { const r = P('ring', '#ffe066', [0, 0.18, 0], [0.24, 0.24, 0.5], [Math.PI / 2, 0, 0], 'glow'); h.userData.float = r; break; }
      case 'cake': P('cy', '#ffd1e8', [0, 0.1, 0], [0.26, 0.18, 0.26]); P('cy', '#ffffff', [0, 0.2, 0], [0.27, 0.04, 0.27]); for (let i = 0; i < 3; i++) { P('cyl', ['#74b9ff', '#ff7675', '#55efc4'][i], [(i - 1) * 0.1, 0.3, 0], [0.015, 0.12, 0.015]); P('s', '#ffd32a', [(i - 1) * 0.1, 0.38, 0], 0.025, null, 'glow'); } break;
      case 'bucket': P('cy', '#7f8c8d', [0, 0.12, 0], [0.3, 0.34, 0.3], null, 'metal'); P('to', '#7f8c8d', [0, 0.22, 0], [0.2, 0.2, 0.5], [0, 0, 0], 'metal'); break;
      case 'afro': for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P('s', '#2d1b10', [Math.sin(a) * 0.22, 0.08 + (i % 2) * 0.08, Math.cos(a) * 0.2 - 0.04], 0.2); } P('s', '#2d1b10', [0, 0.2, -0.04], 0.3); break;
      case 'mohawk': for (let i = 0; i < 5; i++) P('co', '#e84393', [0, 0.06, 0.2 - i * 0.1], [0.05, 0.25, 0.08]); break;
      case 'chicken': { P('s', '#ffffff', [0, 0.14, 0], [0.18, 0.16, 0.22]); P('s', '#ffffff', [0, 0.28, 0.13], 0.1); P('co', '#ffa502', [0, 0.27, 0.25], [0.035, 0.08, 0.035], [Math.PI / 2, 0, 0]); P('s', '#ff4757', [0, 0.38, 0.13], [0.03, 0.05, 0.06]); P('s', '#1b1530', [0.06, 0.3, 0.2], 0.02); P('s', '#1b1530', [-0.06, 0.3, 0.2], 0.02); break; }
      case 'police': P('cy', '#1e3799', [0, 0.08, 0], [0.3, 0.12, 0.3]); P('cy', '#111', [0, 0.02, 0.18], [0.2, 0.02, 0.12]); P('star', '#ffd32a', [0, 0.1, 0.29], 0.045); break;
      case 'toilet': P('cyl', '#8d5524', [0, 0.25, 0], [0.025, 0.4, 0.025]); P('hs', '#e74c3c', [0, -0.02, 0], [0.18, 0.12, 0.18], [Math.PI, 0, 0]); break;
      default: break;
    }
  }
  function buildCostume(torso, head, k, col, sz) {
    const P = (kind, c, p, s, r, m) => part(torso, kind, c, p, s, r, m), H = (kind, c, p, s, r, m) => part(head, kind, c, p, s, r, m);
    switch (k) {
      case 'hotdog': for (const x of [-1, 1]) P('s', '#e1a95f', [x * 0.3, -0.02, 0], [0.24, 0.62, 0.42]); P('s', '#c0392b', [0, 0.05, 0.05], [0.22, 0.8, 0.3]); for (let i = 0; i < 5; i++) P('b', '#ffd32a', [(i % 2 ? 0.05 : -0.05), 0.4 - i * 0.18, 0.33], [0.14, 0.04, 0.03], [0, 0, i % 2 ? 0.6 : -0.6]); break;
      case 'banana': { P('s', '#ffe066', [0, 0.05, 0], [0.5, 0.62, 0.48]); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; P('co', '#ffe066', [Math.sin(a) * 0.3, 0.5, Math.cos(a) * 0.3], [0.17, 0.45, 0.06], [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9]); } H('cyl', '#5a3818', [0, 0.45, 0], [0.04, 0.15, 0.04]); break; }
      case 'pizza': { const m = P('co', '#ffcc66', [0, -0.05, 0.36], [0.5, 0.9, 0.05], [0, 0, Math.PI], 'flat'); void m; P('b', '#c0752a', [0, 0.42, 0.37], [0.9, 0.12, 0.08]); for (const [x, y] of [[-0.12, 0.2], [0.14, 0.05], [0, -0.2], [-0.05, 0.28]]) P('cy', '#c0392b', [x, y, 0.42], [0.07, 0.02, 0.07], [Math.PI / 2, 0, 0]); break; }
      case 'shark': P('s', '#7f8fa6', [0, 0.05, -0.02], [0.47, 0.6, 0.46]); P('s', '#f5f6fa', [0, -0.05, 0.12], [0.36, 0.42, 0.36]); H('co', '#7f8fa6', [0, 0.45, -0.05], [0.08, 0.34, 0.2], [-0.3, 0, 0]); P('co', '#7f8fa6', [0, -0.25, -0.5], [0.07, 0.35, 0.18], [-1.9, 0, 0]); for (let i = 0; i < 7; i++) H('co', '#ffffff', [(i - 3) * 0.08, 0.27, 0.27], [0.03, 0.07, 0.03], [Math.PI, 0, 0]); break;
      case 'dino': P('s', '#6ab04c', [0, 0.05, 0], [0.47, 0.6, 0.46]); P('s', '#badc58', [0, 0, 0.16], [0.3, 0.42, 0.3]); for (let i = 0; i < 5; i++) P('co', '#f9ca24', [0, 0.45 - i * 0.18, -0.4 + i * 0.03], [0.07, 0.15, 0.07], [-0.4, 0, 0]); P('co', '#6ab04c', [0, -0.25, -0.55], [0.2, 0.6, 0.2], [-1.8, 0, 0]); break;
      case 'chicken': P('s', '#ffffff', [0, 0.05, 0], [0.48, 0.6, 0.46]); for (const x of [-1, 1]) P('s', '#f5f6fa', [x * 0.45, 0.05, -0.05], [0.12, 0.3, 0.26], [0, 0, x * 0.3]); H('s', '#ff4757', [0, 0.38, 0], [0.06, 0.12, 0.16]); H('co', '#ffa502', [0, -0.02, 0.38], [0.07, 0.14, 0.07], [Math.PI / 2, 0, 0]); break;
      case 'box': P('b', '#c8a27a', [0, 0.02, 0], [0.9, 0.95, 0.85], null, 'matte'); P('b', '#e0c097', [0, 0.02, 0.43], [0.9, 0.12, 0.02]); break;
      case 'astronaut': P('s', '#f5f6fa', [0, 0.02, 0], [0.47, 0.58, 0.45]); P('b', '#dfe6e9', [0, 0.1, -0.42], [0.5, 0.55, 0.2]); P('b', '#e74c3c', [0.1, 0.25, 0.42], [0.12, 0.08, 0.02]); P('b', '#3498db', [-0.1, 0.25, 0.42], [0.12, 0.08, 0.02]); H('s', '#bfe6ff', [0, 0, 0.02], [0.47, 0.47, 0.47], null, 'glass'); break;
      case 'knight': P('s', '#a4b0be', [0, 0.02, 0], [0.47, 0.58, 0.45], null, 'metal'); H('s', '#a4b0be', [0, 0.02, 0], [0.4, 0.4, 0.4], null, 'metal'); H('b', '#2d3436', [0, 0.04, 0.37], [0.26, 0.05, 0.04]); H('co', '#e74c3c', [0, 0.45, -0.05], [0.04, 0.25, 0.12]); break;
      case 'ghost': P('co', '#f5f6fa', [0, -0.05, 0], [0.55, 1.2, 0.55]); H('s', '#f5f6fa', [0, 0.02, 0], [0.4, 0.4, 0.4]); for (const x of [-0.12, 0.12]) H('s', '#111', [x, 0.05, 0.37], [0.06, 0.08, 0.02]); H('s', '#111', [0, -0.12, 0.37], [0.05, 0.05, 0.02]); break;
      case 'carrot': P('co', '#ff7f27', [0, -0.15, 0], [0.48, 1.25, 0.48], [Math.PI, 0, 0]); for (let i = 0; i < 4; i++) H('co', '#2ecc71', [Math.sin(i * 1.6) * 0.08, 0.48, Math.cos(i * 1.6) * 0.08], [0.06, 0.3, 0.06], [Math.cos(i * 1.6) * 0.3, 0, -Math.sin(i * 1.6) * 0.3]); for (let i = 0; i < 3; i++) P('b', '#e05e00', [0, 0.2 - i * 0.25, 0.32 - i * 0.07], [0.2, 0.025, 0.02]); break;
      case 'burger': P('s', '#d68a3a', [0, 0.32, 0], [0.5, 0.25, 0.48]); P('cy', '#5a3818', [0, 0.05, 0], [0.5, 0.13, 0.48]); P('cy', '#2ecc71', [0, 0.15, 0], [0.53, 0.04, 0.51]); P('b', '#ffd32a', [0, 0.12, 0], [0.75, 0.03, 0.75], [0, 0.78, 0]); P('s', '#d68a3a', [0, -0.12, 0], [0.48, 0.18, 0.46]); for (let i = 0; i < 6; i++) P('s', '#fff3c4', [Math.sin(i) * 0.25, 0.52, Math.cos(i) * 0.25], 0.03); break;
      case 'taco': P('s', '#f6c25b', [0, -0.05, 0], [0.18, 0.62, 0.55]); P('s', '#2ecc71', [0, 0.15, 0], [0.16, 0.5, 0.5]); P('s', '#c0392b', [0, 0.25, 0.25], 0.1); break;
      case 'duck': P('s', '#ffe066', [0, 0.02, 0], [0.5, 0.58, 0.48]); H('co', '#ff7f27', [0, -0.08, 0.4], [0.1, 0.2, 0.06], [Math.PI / 2, 0, 0]); P('co', '#ffe066', [0, 0.1, -0.5], [0.15, 0.3, 0.15], [-1.2, 0, 0]); break;
      case 'robot': P('b', '#b2bec3', [0, 0.02, 0], [0.82, 0.95, 0.75], null, 'metal'); P('b', '#2d3436', [0, 0.15, 0.38], [0.4, 0.25, 0.02]); for (let i = 0; i < 3; i++) P('s', ['#e74c3c', '#2ecc71', '#f1c40f'][i], [(i - 1) * 0.11, 0.15, 0.4], 0.04, null, 'glow'); H('b', '#b2bec3', [0, 0.02, 0], [0.7, 0.62, 0.66], null, 'metal'); H('cyl', '#555', [0, 0.38, 0], [0.02, 0.15, 0.02]); H('s', '#e74c3c', [0, 0.47, 0], 0.05, null, 'glow'); for (const x of [-0.14, 0.14]) H('b', '#5cc8ff', [x, 0.05, 0.34], [0.12, 0.08, 0.02], null, 'glow'); break;
      case 'bee': P('s', '#ffd32a', [0, 0.02, 0], [0.47, 0.58, 0.45]); for (let i = 0; i < 3; i++) P('to', '#1b1530', [0, 0.25 - i * 0.22, 0], [0.43 - Math.abs(i - 1) * 0.06, 0.43 - Math.abs(i - 1) * 0.06, 0.4], [Math.PI / 2, 0, 0]); for (const x of [-1, 1]) P('s', '#ecf0f1', [x * 0.25, 0.3, -0.38], [0.22, 0.12, 0.04], [0, x * 0.5, x * 0.4], 'glass'); for (const x of [-1, 1]) { H('cyl', '#1b1530', [x * 0.1, 0.42, 0.05], [0.015, 0.2, 0.015], [0, 0, x * 0.3]); H('s', '#1b1530', [x * 0.14, 0.52, 0.05], 0.04); } break;
      case 'frog': P('s', '#4cd137', [0, 0.02, 0], [0.48, 0.58, 0.46]); P('s', '#c4e538', [0, -0.05, 0.16], [0.3, 0.4, 0.3]); for (const x of [-0.14, 0.14]) { H('s', '#4cd137', [x, 0.3, 0.12], 0.12); H('s', '#ffffff', [x, 0.32, 0.2], 0.08); H('s', '#111', [x, 0.32, 0.27], 0.04); } break;
      case 'pumpkin': for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P('s', '#ff7f27', [Math.sin(a) * 0.15, 0.02, Math.cos(a) * 0.15], [0.32, 0.55, 0.32]); } H('cyl', '#2d6a2d', [0, 0.42, 0], [0.04, 0.15, 0.04]); break;
      case 'avocado': P('s', '#3c6e26', [0, 0, 0], [0.5, 0.62, 0.48]); P('s', '#c5e17a', [0, 0, 0.12], [0.38, 0.5, 0.4]); P('s', '#8d5524', [0, -0.1, 0.38], [0.2, 0.22, 0.12]); break;
      case 'icecream': P('co', '#e1a95f', [0, -0.25, 0], [0.46, 0.85, 0.46], [Math.PI, 0, 0], 'flat'); H('s', '#ffd1e8', [0, 0.18, 0], [0.45, 0.33, 0.45]); H('s', '#c0392b', [0, 0.5, 0], 0.07); break;
      case 'suit': P('s', '#2d3436', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('co4', '#ffffff', [0, 0.25, 0.32], [0.14, 0.3, 0.04], [Math.PI, Math.PI / 4, 0]); P('b', '#e74c3c', [0, 0.18, 0.4], [0.06, 0.22, 0.02]); break;
      case 'hoodie': P('s', '#6c5ce7', [0, -0.02, 0], [0.45, 0.5, 0.43]); P('s', '#6c5ce7', [0, 0.45, -0.25], [0.32, 0.22, 0.2]); P('b', '#5f4dd6', [0, -0.15, 0.4], [0.35, 0.15, 0.03]); break;
      case 'tutu': for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P('co', '#fd79a8', [Math.sin(a) * 0.42, -0.25, Math.cos(a) * 0.42], [0.12, 0.25, 0.06], [Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2]); } break;
      case 'overalls': P('b', '#2e86de', [0, -0.15, 0.3], [0.48, 0.5, 0.12]); for (const x of [-0.14, 0.14]) P('b', '#2e86de', [x, 0.25, 0.32], [0.06, 0.4, 0.03]); break;
      case 'hero': P('s', '#e74c3c', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('heart', '#ffd32a', [0, 0.12, 0.41], 0.09); P('b', '#ffd32a', [0, -0.18, 0.38], [0.6, 0.05, 0.05]); break;
      case 'police': P('s', '#1e3799', [0, -0.02, 0], [0.44, 0.48, 0.42]); P('star', '#ffd32a', [0.15, 0.18, 0.39], 0.06, null, 'metal'); for (let i = 0; i < 3; i++) P('s', '#ffd32a', [0, 0.25 - i * 0.18, 0.43], 0.025); break;
      case 'doctor': P('s', '#ffffff', [0, -0.02, 0], [0.45, 0.5, 0.43]); P('b', '#e74c3c', [0.13, 0.15, 0.4], [0.08, 0.025, 0.02]); P('b', '#e74c3c', [0.13, 0.15, 0.4], [0.025, 0.08, 0.02]); P('to', '#555', [0, 0.32, 0.22], [0.12, 0.12, 0.3], [0.4, 0, 0]); break;
      case 'chef': P('b', '#ffffff', [0, -0.1, 0.32], [0.5, 0.6, 0.1]); break;
      case 'courier': P('s', '#ff5a8a', [0, 0.05, 0], [0.44, 0.38, 0.42]); P('b', '#ffd166', [0, 0.16, 0.39], [0.14, 0.12, 0.03]); break;
      default: break;
    }
  }
  function buildBack(b, k) {
    const P = (kind, c, p, s, r, m) => part(b, kind, c, p, s, r, m);
    switch (k) {
      case 'bag': P('b', '#7a4fd8', [0.12, -0.12, -0.05], [0.42, 0.42, 0.18]); P('b', '#ffd166', [0.12, -0.05, -0.15], [0.12, 0.1, 0.02]); break;
      case 'backpack': P('b', '#e17055', [0, 0, -0.06], [0.42, 0.5, 0.2]); P('b', '#d35400', [0, -0.12, -0.17], [0.32, 0.18, 0.06]); break;
      case 'cape': { const c = P('b', '#c0392b', [0, -0.25, -0.04], [0.62, 0.95, 0.03]); b.userData.cape = c; break; }
      case 'wings': for (const x of [-1, 1]) P('s', '#ffffff', [x * 0.3, 0.15, -0.08], [0.32, 0.18, 0.05], [0, x * 0.4, x * 0.5]); break;
      case 'batwings': for (const x of [-1, 1]) P('co4', '#2d3436', [x * 0.38, 0.12, -0.08], [0.35, 0.4, 0.04], [Math.PI / 2, 0, x * 1.2]); break;
      case 'jetpack': for (const x of [-0.13, 0.13]) { P('cy', '#b2bec3', [x, 0, -0.08], [0.11, 0.48, 0.11], null, 'metal'); P('co', '#ff7a1a', [x, -0.33, -0.08], [0.08, 0.18, 0.08], [Math.PI, 0, 0], 'glow'); } break;
      case 'shell': P('hs', '#2d6a2d', [0, 0, 0], [0.42, 0.5, 0.25], [-Math.PI / 2, 0, 0]); P('hs', '#4b8b3b', [0, 0, -0.02], [0.3, 0.36, 0.2], [-Math.PI / 2, 0, 0]); break;
      case 'balloon': P('cyl', '#ffffff', [0.2, 0.45, -0.1], [0.008, 1.2, 0.008]); { const bl = P('s', '#ff3b6b', [0.2, 1.15, -0.1], [0.28, 0.34, 0.28]); b.userData.balloon = bl; } break;
      case 'guitar': P('s', '#d35400', [0, -0.18, -0.05], [0.25, 0.3, 0.07]); P('b', '#5a3818', [0, 0.25, -0.05], [0.06, 0.6, 0.04]); break;
      case 'surfboard': P('s', '#00cec9', [0, 0.05, -0.08], [0.22, 0.75, 0.04]); P('b', '#ffffff', [0, 0.05, -0.12], [0.04, 1.2, 0.01]); break;
      case 'flag': P('cyl', '#555', [0.2, 0.4, -0.05], [0.015, 1.2, 0.015]); P('b', '#ff5a8a', [0.38, 0.85, -0.05], [0.35, 0.22, 0.01]); break;
      case 'sword': P('b', '#74b9ff', [0, 0.1, -0.06], [0.08, 0.9, 0.03], [0, 0, 0.5]); P('b', '#ffd32a', [0.1, -0.2, -0.06], [0.3, 0.06, 0.06], [0, 0, 0.5]); break;
      case 'fish': P('s', '#7fb3d5', [0, 0, -0.08], [0.22, 0.45, 0.1]); P('co4', '#7fb3d5', [0, -0.5, -0.08], [0.18, 0.2, 0.05], [Math.PI, 0, 0]); break;
      default: break;
    }
  }
  function buildFoot(f, k, col, i) {
    const P = (kind, c, p, s, r, m) => part(f, kind, c, p, s, r, m);
    switch (k) {
      case 'boots': P('s', '#6d4c2f', [0, 0, 0.03], [0.15, 0.11, 0.22]); P('cy', '#6d4c2f', [0, 0.12, -0.02], [0.11, 0.18, 0.11]); break;
      case 'flippers': P('s', '#2ecc71', [0, -0.02, 0.18], [0.2, 0.04, 0.38]); P('s', col, [0, 0.02, 0], [0.13, 0.09, 0.16]); break;
      case 'clown': P('s', '#e74c3c', [0, 0, 0.12], [0.2, 0.12, 0.36]); P('s', '#ffd32a', [0, 0.08, -0.05], 0.06); break;
      case 'skates': P('s', '#ffffff', [0, 0.04, 0.02], [0.14, 0.12, 0.2]); for (const z of [-0.1, 0.12]) P('cy', '#ff3b6b', [0, -0.08, z], [0.05, 0.12, 0.05], [0, 0, Math.PI / 2]); f.userData.skate = true; break;
      case 'sneakers': P('s', '#ffffff', [0, 0, 0.04], [0.15, 0.1, 0.22]); P('b', '#e74c3c', [0, 0.02, 0.04], [0.31, 0.04, 0.18]); break;
      case 'bunny': P('s', '#ffd1e8', [0, 0, 0.04], [0.17, 0.12, 0.24]); for (const x of [-0.06, 0.06]) P('s', '#ffd1e8', [x, 0.12, 0.12], [0.04, 0.12, 0.03]); break;
      default: P('s', col, [0, 0, 0.03], [0.15, 0.1, 0.21]); break;
    }
    void i;
  }

  /* =====================================================================
   * POSING: noodle arms, waddling, wobbling heads, ragdolls
   * ===================================================================== */
  const V = () => new (T().Vector3)(), Q = () => new (T().Quaternion)();
  const UP = () => new (T().Vector3)(0, 1, 0);
  const tmpQ = [];
  function qYaw(y) { return new (T().Quaternion)().setFromAxisAngle(new (T().Vector3)(0, 1, 0), y); }
  /** one floppy arm: shoulder S, elbow E, hand H. Verlet points with springs, so it lags, swings and stretches */
  function armStep(arm, S, target, pull, stretch, dt, grav, len) {
    const THREE = T();
    if (!arm.E || !isFinite(arm.H.x) || arm.H.distanceTo(S) > 4.5) { arm.E = S.clone().add(new THREE.Vector3(0, -len * 0.5, 0)); arm.Ep = arm.E.clone(); arm.H = S.clone().add(new THREE.Vector3(0, -len, 0.05)); arm.Hp = arm.H.clone(); }
    const damp = Math.pow(0.88, dt * 60), g = -9.8 * (grav === undefined ? 0.7 : grav) * dt * dt;
    for (const [P, Pp] of [[arm.E, arm.Ep], [arm.H, arm.Hp]]) { const vx = (P.x - Pp.x) * damp, vy = (P.y - Pp.y) * damp, vz = (P.z - Pp.z) * damp; Pp.copy(P); P.x += vx; P.y += vy + g; P.z += vz; }
    if (target) { const k = 1 - Math.pow(1 - clamp(pull, 0, 0.95), dt * 60); arm.H.lerp(target, k); }
    const l1 = len * 0.5; let l2 = len * 0.5;
    if (stretch && target) l2 = clamp(S.distanceTo(target) - l1, len * 0.5, 2.6);
    const d = new THREE.Vector3();
    for (let it = 0; it < 4; it++) {
      d.subVectors(arm.E, S); let L = d.length() || 1e-4; arm.E.copy(S).addScaledVector(d, l1 / L);
      d.subVectors(arm.H, arm.E); L = d.length() || 1e-4; const diff = (L - l2) / L; arm.E.addScaledVector(d, diff * 0.3); arm.H.addScaledVector(d, -diff * 0.7);
    }
    d.subVectors(arm.E, S); const L = d.length() || 1e-4; arm.E.copy(S).addScaledVector(d, l1 / L);
  }
  const Y1 = () => new (T().Vector3)(0, 1, 0);
  function placeSeg(m, A, B, r) { const THREE = T(); const d = new THREE.Vector3().subVectors(B, A), L = d.length(); m.position.copy(A); if (L > 1e-5) m.quaternion.setFromUnitVectors(Y1(), d.multiplyScalar(1 / L)); m.scale.set(r, Math.max(0.02, L), r); }
  function drawArms(ch, S2) { const s = ch.sz[0]; ch.arms.forEach((a, i) => { if (!a.E) return; placeSeg(a.up, S2[i], a.E, 0.085 * s); placeSeg(a.lo, a.E, a.H, 0.08 * s); a.hand.position.copy(a.H); a.hand.scale.setScalar(0.12 * s); }); }
  K9.armStep = armStep;
  /** the shoulder points of a character, from its torso */
  function shoulders(ch) { const THREE = T(), s = ch.sz; return [-1, 1].map(x => new THREE.Vector3(x * 0.37 * s[0], 0.12 * s[1], 0.02).applyQuaternion(ch.torso.quaternion).add(ch.torso.position)); }
  /**
   * Pose a character standing/walking/sitting. P: { feet, yaw, vel, grounded, dt, targets:[T|null,T|null], pulls:[k,k], stretch:[b,b],
   *   seat:{pos, quat}, mode:'walk'|'swim'|'fall'|'umbrella'|'drive'|'sit'|'lie', emote, scale, ko }
   */
  function poseStanding(ch, P) {
    const THREE = T(), st = ch.st || (ch.st = { phase: Math.random() * 6, lean: new THREE.Vector2(), leanV: new THREE.Vector2(), head: new THREE.Vector3(), headV: new THREE.Vector3(), squash: 1, squashV: 0, blink: 2 + Math.random() * 3, lastVel: new THREE.Vector3(), yaw: P.yaw || 0, t: 0, air: 0 });
    const dt = Math.min(P.dt || 0.016, 0.05), s = ch.sz, sc = P.scale || 1; st.t += dt;
    const vel = P.vel || new THREE.Vector3(), hs = Math.hypot(vel.x, vel.z), mode = P.mode || 'walk';
    // facing: turn smoothly
    let dy = (P.yaw || 0) - st.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; st.yaw += dy * Math.min(1, dt * (mode === 'drive' ? 30 : 10));
    // lean into acceleration like a wobbly toy
    const acc = new THREE.Vector3().subVectors(vel, st.lastVel).multiplyScalar(1 / Math.max(dt, 1e-3)); st.lastVel.copy(vel);
    const fw = new THREE.Vector3(Math.sin(st.yaw), 0, Math.cos(st.yaw)), rt2 = new THREE.Vector3(fw.z, 0, -fw.x);
    const wantPitch = clamp(acc.dot(fw) * 0.012 + Math.min(hs, 12) * 0.022, -0.35, 0.45), wantRoll = clamp(-acc.dot(rt2) * 0.01, -0.3, 0.3);
    st.leanV.x += ((wantPitch - st.lean.x) * 90 - st.leanV.x * 9) * dt; st.leanV.y += ((wantRoll - st.lean.y) * 90 - st.leanV.y * 9) * dt; st.lean.addScaledVector(st.leanV, dt);
    // waddle
    if (P.grounded && mode === 'walk') st.phase += dt * (3 + hs * 1.6); else st.phase += dt * 2;
    const walkAmt = mode === 'walk' && P.grounded ? Math.min(1, hs / 3) : 0;
    const roll = Math.sin(st.phase) * 0.14 * walkAmt, bounce = Math.abs(Math.sin(st.phase)) * 0.07 * walkAmt;
    // squash and stretch when landing or jumping
    if (!P.grounded) st.air += dt; else { if (st.air > 0.25) st.squashV -= Math.min(6, st.air * 9); st.air = 0; }
    st.squashV += ((1 - st.squash) * 160 - st.squashV * 11) * dt; st.squash += st.squashV * dt; st.squash = clamp(st.squash, 0.6, 1.35);
    if (!P.grounded && mode === 'walk') st.squash = lerp(st.squash, 1 + clamp(vel.y * 0.02, -0.12, 0.15), dt * 8);
    let tq = qYaw(st.yaw), tpos = P.feet.clone();
    const tiltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(st.lean.x, 0, st.lean.y + roll));
    let torsoH = 0.6 * s[1] * sc;
    if (mode === 'drive' && P.seat) { tq = P.seat.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12 + st.lean.x * 0.3, 0, st.lean.y * 0.4))); tpos = P.seat.pos.clone(); torsoH = 0.38 * s[1] * sc; }
    else if (mode === 'swim') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.25, 0, Math.sin(st.t * 4) * 0.25)));
    else if (mode === 'fall') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35 + Math.sin(st.t * 9) * 0.06, 0, Math.sin(st.t * 3) * 0.2)));
    else if (mode === 'sit') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, 0))); torsoH = 0.4 * s[1] * sc; }
    else if (mode === 'lie') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45, 0, 0.1))); torsoH = 0.32 * sc; }
    else tq.multiply(tiltQ);
    // emotes move the whole body
    const em = P.emote;
    if (em === 'dance') { tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(st.t * 6) * 0.5, Math.sin(st.t * 12) * 0.25))); torsoH += Math.abs(Math.sin(st.t * 6)) * 0.12; }
    if (em === 'laugh') tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25 + Math.sin(st.t * 30) * 0.05, 0, 0)));
    if (P.ko) tq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(st.t * 3) * 0.12, 0, Math.sin(st.t * 2.3) * 0.18)));
    ch.torso.position.copy(tpos).add(new THREE.Vector3(0, torsoH + bounce * sc, 0));
    ch.torso.quaternion.copy(tq);
    ch.torso.scale.set(sc * (1 + (1 - st.squash) * 0.5), sc * st.squash, sc * (1 + (1 - st.squash) * 0.5));
    // head on a wobbly spring
    const neck = new THREE.Vector3(0, 0.6 * s[1] * sc * st.squash, 0).applyQuaternion(tq).add(ch.torso.position);
    const hv = st.headV, hp = st.head; if (!st.headInit) { hp.copy(neck); st.headInit = true; }
    if (hp.distanceTo(neck) > 2) hp.copy(neck);
    hv.addScaledVector(new THREE.Vector3().subVectors(neck, hp), 220 * dt); hv.multiplyScalar(Math.pow(0.0009, dt)); hp.addScaledVector(hv, dt);
    ch.head.position.copy(hp); ch.head.quaternion.copy(tq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(hv.length() * 0.04, 0, 0.3) * Math.sin(st.t * 7), Math.sin(st.t * 0.7) * 0.08, Math.sin(st.t * 5) * clamp(hv.length() * 0.03, 0, 0.25))));
    ch.head.scale.setScalar(sc);
    // blinking and googly pupils
    st.blink -= dt; const blinking = st.blink < 0.12; if (st.blink < 0) st.blink = 2 + Math.random() * 4;
    for (const l of ch.lids) l.scale.y = (l.userData.sy || (l.userData.sy = l.scale.y)) * (blinking ? 0.12 : 1);
    ch.pupils.forEach((p, i) => { if (!p.userData.base) p.userData.base = p.position.clone(); const jig = ch.outfit.eyes === 3 ? 0.35 : 0.1; p.position.set(p.userData.base.x + Math.sin(st.t * 9 + i * 2) * jig * Math.min(1, hs / 6 + hv.length() * 0.2), p.userData.base.y - Math.min(0.25, hv.length() * 0.06), p.userData.base.z); });
    // feet
    const fpos = [-1, 1].map(x => {
      if (mode === 'drive' && P.seat) return new THREE.Vector3(x * 0.17 * s[0] * sc, -0.05, 0.42).applyQuaternion(P.seat.quat).add(P.seat.pos);
      if (mode === 'fall') return new THREE.Vector3(x * 0.32 * sc, -0.55 * sc, 0).applyQuaternion(tq).add(ch.torso.position);
      if (mode === 'swim' || mode === 'umbrella' || !P.grounded) return new THREE.Vector3(x * 0.2 * sc, -0.55 * sc + Math.sin(st.t * 10 + x) * 0.08, Math.sin(st.t * 7 + x * 2) * 0.12).applyQuaternion(tq).add(ch.torso.position);
      if (mode === 'sit' || mode === 'lie') return new THREE.Vector3(x * 0.2 * sc, -0.3 * sc, 0.4 * sc).applyQuaternion(tq).add(ch.torso.position);
      const ph = st.phase + (x > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(ph)) * 0.16 * walkAmt, stride = Math.cos(ph) * 0.2 * walkAmt;
      return new THREE.Vector3(x * 0.17 * s[0] * sc, 0.08 * sc + lift, 0.04 + stride).applyQuaternion(qYaw(st.yaw)).add(P.feet);
    });
    ch.feet.forEach((f, i) => { f.position.copy(fpos[i]); f.quaternion.copy(mode === 'drive' && P.seat ? P.seat.quat : qYaw(st.yaw)); f.scale.setScalar(sc); });
    // arms
    const S2 = shoulders(ch), len = 0.62 * s[1] * sc * (ch.outfit.size === 4 ? 1.4 : 1);
    for (let i = 0; i < 2; i++) {
      const x = i ? 1 : -1; let tgt = P.targets && P.targets[i], pull = P.pulls ? P.pulls[i] : 0.2, stretch = P.stretch ? P.stretch[i] : false, grav = 0.7;
      if (!tgt) {
        const side = new THREE.Vector3(x, 0, 0).applyQuaternion(tq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qYaw(st.yaw));
        if (em === 'wave' && i === 1) tgt = S2[i].clone().add(new THREE.Vector3(0, 0.55, 0)).addScaledVector(side, 0.25 + Math.sin(st.t * 12) * 0.25), pull = 0.4;
        else if (em === 'cheer' || em === 'dance') tgt = S2[i].clone().add(new THREE.Vector3(0, 0.5 + (em === 'dance' ? Math.sin(st.t * 6 + i * Math.PI) * 0.3 : 0), 0)).addScaledVector(side, 0.25), pull = 0.35;
        else if (em === 'laugh') tgt = S2[i].clone().addScaledVector(side, -0.15).add(new THREE.Vector3(0, -0.2, 0.3).applyQuaternion(tq)), pull = 0.3;
        else if (mode === 'fall') tgt = S2[i].clone().addScaledVector(side, 0.55).add(new THREE.Vector3(0, 0.15, 0).applyQuaternion(tq)).add(new THREE.Vector3(0, Math.sin(st.t * 11 + i) * 0.1, 0)), pull = 0.25;
        else if (mode === 'swim') tgt = S2[i].clone().add(new THREE.Vector3(0, Math.sin(st.t * 5 + i * Math.PI) * 0.4, 0)).addScaledVector(fwd, Math.cos(st.t * 5 + i * Math.PI) * 0.5), pull = 0.3;
        else if (P.ko) tgt = S2[i].clone().addScaledVector(side, 0.3).add(new THREE.Vector3(0, -0.4 + Math.sin(st.t * 4 + i) * 0.1, 0)), pull = 0.1;
        else if (!P.grounded && mode === 'walk') tgt = S2[i].clone().addScaledVector(side, 0.35).add(new THREE.Vector3(0, 0.35 + Math.sin(st.t * 14 + i * 2) * 0.15, 0)), pull = 0.18;
        else if (mode === 'sit' || mode === 'lie') tgt = S2[i].clone().addScaledVector(side, 0.25).add(new THREE.Vector3(0, -0.3, 0.1)), pull = 0.12;
        else { const sw = Math.sin(st.phase + (i ? 0 : Math.PI)) * 0.32 * walkAmt; tgt = S2[i].clone().addScaledVector(side, 0.12).add(new THREE.Vector3(0, -len * 0.92, 0)).addScaledVector(fwd, sw + 0.05); pull = 0.07 + walkAmt * 0.06; }
      }
      armStep(ch.arms[i], S2[i], tgt, pull, stretch, dt, grav, len);
    }
    drawArms(ch, S2);
    // little extras
    if (ch.hat.userData.spin) ch.hat.userData.spin.rotation.y += dt * (8 + hs * 3);
    if (ch.hat.userData.float) ch.hat.userData.float.position.y = 0.18 + Math.sin(st.t * 3) * 0.03;
  }
  K9.poseStanding = poseStanding;

  /* ---------------- real ragdolls ---------------- */
  const RAG = 1 << 11;
  function makeRagdoll(rt, ch, vel, spin) {
    const CANNON = C(), THREE = T(), s = ch.sz, world = rt.world, mat8 = new CANNON.Material({ friction: 0.6, restitution: 0.25 });
    const q = ch.torso.quaternion, tp = ch.torso.position;
    const toW = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(tp);
    const body = (shape, mass, p, rotExtra) => { const b = new CANNON.Body({ mass, material: mat8, linearDamping: 0.05, angularDamping: 0.3 }); b.addShape(shape); b.position.set(p.x, p.y, p.z); const qq = q.clone(); if (rotExtra) qq.multiply(rotExtra); b.quaternion.set(qq.x, qq.y, qq.z, qq.w); b.collisionFilterGroup = RAG; b.collisionFilterMask = ~RAG; b.allowSleep = false; b.velocity.set(vel.x, vel.y, vel.z); world.addBody(b); return b; };
    const torso = body(new CANNON.Sphere(0.4 * Math.max(s[0], s[2])), 6, tp);
    const head = body(new CANNON.Sphere(0.33 * s[0]), 1.6, toW(0, 0.6 * s[1], 0));
    const ua = [], la = [], legs = [];
    for (const x of [-1, 1]) {
      const sh = toW(x * 0.37 * s[0], 0.12 * s[1], 0.02);
      ua.push(body(new CANNON.Cylinder(0.08, 0.08, 0.3, 6), 0.35, sh.clone().add(new THREE.Vector3(0, -0.15, 0))));
      la.push(body(new CANNON.Cylinder(0.08, 0.1, 0.3, 6), 0.35, sh.clone().add(new THREE.Vector3(0, -0.45, 0))));
      legs.push(body(new CANNON.Sphere(0.14), 0.7, toW(x * 0.17 * s[0], -0.5 * s[1], 0.04)));
    }
    const cons = [];
    const add = c => { world.addConstraint(c); cons.push(c); };
    const v3 = (x, y, z) => new CANNON.Vec3(x, y, z);
    add(new CANNON.ConeTwistConstraint(torso, head, { pivotA: v3(0, 0.42 * s[1], 0), pivotB: v3(0, -0.26, 0), axisA: v3(0, 1, 0), axisB: v3(0, 1, 0), angle: 0.7, twistAngle: 0.5, collideConnected: false }));
    [-1, 1].forEach((x, i) => {
      const shL = new THREE.Vector3(x * 0.37 * s[0], 0.12 * s[1], 0.02);
      add(new CANNON.PointToPointConstraint(torso, v3(shL.x, shL.y, shL.z), ua[i], v3(0, 0.15, 0)));
      add(new CANNON.PointToPointConstraint(ua[i], v3(0, -0.15, 0), la[i], v3(0, 0.15, 0)));
      add(new CANNON.PointToPointConstraint(torso, v3(x * 0.17 * s[0], -0.36 * s[1], 0), legs[i], v3(0, 0.1, 0)));
    });
    if (spin) torso.angularVelocity.set(spin.x, spin.y, spin.z);
    return { torso, head, ua, la, legs, cons, all: [torso, head, ...ua, ...la, ...legs] };
  }
  function removeRagdoll(rt, rd) { if (!rd) return; for (const c of rd.cons) { try { rt.world.removeConstraint(c); } catch (e) { /* */ } } for (const b of rd.all) { try { rt.world.removeBody(b); } catch (e) { /* */ } } }
  function poseRagdoll(ch, rd, dt) {
    const THREE = T(), cp = (o, b) => { o.position.set(b.position.x, b.position.y, b.position.z); o.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); };
    cp(ch.torso, rd.torso); cp(ch.head, rd.head); ch.torso.scale.setScalar(1); ch.head.scale.setScalar(1);
    const end = (b, y) => new THREE.Vector3(0, y, 0).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(new THREE.Vector3(b.position.x, b.position.y, b.position.z));
    const S2 = [];
    ch.arms.forEach((a, i) => { const s = end(rd.ua[i], 0.15); S2.push(s); a.E = end(rd.ua[i], -0.15); a.H = end(rd.la[i], -0.17); a.Ep = a.E.clone(); a.Hp = a.H.clone(); });
    drawArms(ch, S2);
    ch.feet.forEach((f, i) => { cp(f, rd.legs[i]); f.position.y -= 0.04; });
    const st = ch.st; if (st) { st.yaw = Math.atan2(2 * (rd.torso.quaternion.w * rd.torso.quaternion.y + rd.torso.quaternion.x * rd.torso.quaternion.z), 1 - 2 * (rd.torso.quaternion.y * rd.torso.quaternion.y + rd.torso.quaternion.x * rd.torso.quaternion.x)); st.headInit = false; }
    void dt;
  }
  K9.makeRagdoll = makeRagdoll; K9.removeRagdoll = removeRagdoll; K9.poseRagdoll = poseRagdoll;
  /** remote players: show a floppy pose from the torso rotation they send */
  function poseRemoteFlop(ch, pos, quat, dt) {
    const THREE = T(); ch.torso.position.lerp(pos, Math.min(1, dt * 12)); ch.torso.quaternion.slerp(quat, Math.min(1, dt * 10)); ch.torso.scale.setScalar(1);
    const hp = new THREE.Vector3(0, 0.6 * ch.sz[1], 0).applyQuaternion(ch.torso.quaternion).add(ch.torso.position); ch.head.position.lerp(hp, Math.min(1, dt * 20)); ch.head.quaternion.copy(ch.torso.quaternion);
    const S2 = shoulders(ch); for (let i = 0; i < 2; i++) armStep(ch.arms[i], S2[i], null, 0, false, dt, 1.2, 0.62 * ch.sz[1]); drawArms(ch, S2);
    ch.feet.forEach((f, i) => { f.position.copy(new THREE.Vector3((i ? 1 : -1) * 0.17, -0.5, 0.05).applyQuaternion(ch.torso.quaternion).add(ch.torso.position)); f.quaternion.copy(ch.torso.quaternion); });
  }
  /** spinning stars over a knocked-out head */
  function koStars(ch, on, t) {
    const THREE = T();
    if (!ch.stars) { ch.stars = new THREE.Group(); for (let i = 0; i < 4; i++) part(ch.stars, 'star', '#ffd32a', [Math.cos(i / 4 * Math.PI * 2) * 0.35, 0, Math.sin(i / 4 * Math.PI * 2) * 0.35], 0.07, [Math.PI / 2, 0, 0], 'glow'); ch.g.add(ch.stars); }
    ch.stars.visible = !!on; if (!on) return;
    ch.stars.position.copy(ch.head.position).add(new THREE.Vector3(0, 0.45, 0)); ch.stars.rotation.y = t * 5;
  }
  K9.koStars = koStars; K9.poseFlop = poseRemoteFlop; K9.shoulders = shoulders; K9.drawArms = drawArms;
  /** an umbrella for sky-diving */
  function umbrella(ch, on) {
    const THREE = T();
    if (!ch.umb) { ch.umb = new THREE.Group(); const cols = ['#ff5a8a', '#ffd166']; for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(0.95, 4, 6, i / 8 * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.4), mat(cols[i % 2])); seg.material.side = THREE.DoubleSide; ch.umb.add(seg); } part(ch.umb, 'cyl', '#5a3818', [0, -0.55, 0], [0.025, 1.1, 0.025]); part(ch.umb, 's', '#ffd166', [0, 0.85, 0], 0.06); ch.g.add(ch.umb); }
    ch.umb.visible = !!on;
    if (on) { ch.umb.position.copy(ch.head.position).add(new THREE.Vector3(0, 1.25, 0)); ch.umb.rotation.z = Math.sin(performance.now() / 300) * 0.08; }
  }
  K9.umbrella = umbrella;

  /* =====================================================================
   * THE PLAYER: a floppy bubble courier
   * ===================================================================== */
  const CSS = `
.k9-pin{position:absolute;z-index:38;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;font:800 12px Nunito,sans-serif;color:#fff;text-shadow:0 2px 0 #0008;white-space:nowrap}
.k9-pin .ic{width:34px;height:34px;display:grid;place-items:center;font-size:19px;border:3px solid #fff;box-shadow:0 3px 0 #0006;background:var(--c)}
.k9-pin.pin .ic{border-radius:50% 50% 50% 0;transform:rotate(-45deg)}.k9-pin.pin .ic span{transform:rotate(45deg)}
.k9-pin.star .ic{clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);border:0}
.k9-pin.heart .ic{border-radius:50%;}.k9-pin.flag .ic{border-radius:4px 14px 14px 4px}.k9-pin.ring .ic{border-radius:50%;background:transparent;border:5px solid var(--c)}
.k9-pin.edge .ic{opacity:.85}.k9-pin .ar{width:0;height:0;border:8px solid transparent;border-top-color:var(--c);margin-top:-2px}
.k9-pin small{opacity:.85;font-size:10px}
.k9-oof{position:absolute;z-index:37;transform:translate(-50%,-50%);pointer-events:none;font:400 30px "Lilita One",Nunito,sans-serif;color:#ff3b3b;text-shadow:0 3px 0 #000a,0 0 10px #fff8}
.k9-speed{position:absolute;inset:0;z-index:30;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 50%,#ffffff00 0deg 6deg,#ffffff22 6deg 7deg);mask:radial-gradient(circle,transparent 30%,#000 75%);-webkit-mask:radial-gradient(circle,transparent 30%,#000 75%);animation:k9s .25s linear infinite}
@keyframes k9s{to{transform:rotate(7deg)}}
.k9-start{position:absolute;inset:0;z-index:95;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,#ff8fb8cc,#2a1a40ee);pointer-events:auto;overflow:auto}
.k9-start .card{width:min(760px,95vw);background:#fff8ec;border-radius:26px;padding:20px 26px;box-shadow:0 12px 0 #0006;font:700 15px Nunito,sans-serif;color:#2a1a40;max-height:94%;overflow:auto}
.k9-start h1{margin:0;font:400 54px "Lilita One",Nunito,sans-serif;color:#ff5a8a;text-shadow:0 4px 0 #2a1a4022;line-height:1}
.k9-start h3{margin:12px 0 6px}.k9-start .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.k9-start button{min-height:48px;padding:8px 14px;border-radius:14px;border:3px solid #2a1a40;font:800 15px Nunito,sans-serif;cursor:pointer;text-align:left;color:#2a1a40}
.k9-start button small{display:block;font:700 12px Nunito,sans-serif;opacity:.75}.k9-start button:hover{filter:brightness(1.07);transform:translateY(-1px)}
.k9-start input{height:44px;border-radius:12px;border:3px solid #2a1a40;padding:0 12px;font:800 16px Nunito,sans-serif;background:#fff;color:#2a1a40}
.k9-start .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 12px;margin-top:10px;font-size:13px}.k9-start kbd{display:inline-block;min-width:20px;padding:1px 6px;border-radius:6px;background:#2a1a40;color:#fff;font:800 12px Nunito,sans-serif;text-align:center;margin-right:5px}
.k9-start .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}`;
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const pos3 = b => new (T().Vector3)(b.position.x, b.position.y, b.position.z);
  const toast = (rt, t, secs) => { if (Fizz.Kit5 && Fizz.Kit5.toast) Fizz.Kit5.toast(rt, t, secs || 2.5); };
  K9.toast = toast;
  function banner(rt, text, secs) { const b = mk('div', 'k8-banner', text); rt.kit.ui.appendChild(b); setTimeout(() => b.remove(), (secs || 2) * 1000); }
  K9.banner = banner;
  const me = rt => rt.k9 && rt.k9.me;
  K.hooks.move = K.hooks.move || [];

  K.def('BubbleCourier', {
    label: 'Bubble courier (floppy player)', cat: 'Player', icon: '🫧', color: '#ff8fb8',
    desc: 'Put this on the player. A customisable floppy bubble: hold the left/right mouse buttons to reach out and grab anything (boxes, ledges, cars, planes, friends), Q to punch, R to flop like a ragdoll, C to dive, 1-5 for emotes. You sit on vehicles where you can see yourself, and start the game by sky-diving in.',
    defaults: { title: 'Bubble Post', drop: true, start: true, dropHeight: 240 },
    fields: [{ k: 'title', label: 'Game title', type: 'text' }, { k: 'start', label: 'Start screen', type: 'bool', text: 'Name, world and outfit at the start' }, { k: 'drop', label: 'Sky-dive in', type: 'bool', text: 'Jump out of the blimp at the start' }, { k: 'dropHeight', label: 'Drop height', type: 'number', step: 10 }],
    init(rt, o, c, st) {
      css(); const s = S9(rt), s8 = S8(rt);
      s.me = { o, c, st }; s8.courier = { o, c, st }; K9._rt = rt;
      s.outfit = decodeOutfit(store.get('outfit', encodeOutfit(DEFAULT_OUTFIT)));
      s.ch = buildChar(s.outfit); rt.scene.add(s.ch.g);
      o.node.traverse(n => { if (n.isMesh) n.visible = false; });
      s.handsUI = [false, false];
      if (o.body) o.body.addEventListener('collide', e => onBump(rt, e));
      if (o.ctrl) { o.ctrl.baseWalk = o.ctrl.walkSpeed; o.ctrl.baseRun = o.ctrl.runSpeed; o.ctrl.baseJump = o.ctrl.jumpHeight; }
      if (rt._k8world) setTimeout(() => { K8.applyWorld && K8.applyWorld(rt, rt._k8world); if (c.drop !== false) startDrop(rt); }, 60);
      else if (c.start !== false) setTimeout(() => startMenu(rt, c), 30);
      else if (c.drop !== false) startDrop(rt);
    },
    update(rt, o, c, st, dt) { void dt; }
  });

  /* ---------------- start screen ---------------- */
  function startMenu(rt, c) {
    const s = S9(rt); if (s.menu) return;
    const online = rt.project.multiplayer && rt.project.multiplayer.enabled && K.netConfig(rt.project);
    let saved = ''; try { saved = localStorage.getItem('fizz-net-name') || ''; } catch (e) { /* */ }
    const name = mk('input'); name.placeholder = 'Your name'; name.maxLength = 16; name.value = saved.replace(/^(Courier|Player) \d+$/, '');
    const code = mk('input'); code.placeholder = 'CODE'; code.maxLength = 4; code.style.cssText = 'width:96px;text-align:center;text-transform:uppercase;font:400 22px "Lilita One",Nunito,sans-serif';
    const nm = () => name.value.trim() || ('Courier ' + Math.floor(100 + Math.random() * 900));
    const close = () => { s.menu.remove(); s.menu = null; sfx(rt, 'pop'); };
    const go = w => { close(); if (K8.applyWorld) K8.applyWorld(rt, w, nm()); if (c.drop !== false) startDrop(rt); };
    const btn = (label, sub, col, fn) => { const b = mk('button', '', label, mk('small', '', sub)); b.style.background = col; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
    const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const join = () => { const cd = code.value.toUpperCase().replace(/[^A-Z]/g, ''); if (cd.length !== 4) { code.style.borderColor = '#e8323c'; code.focus(); return; } go({ kind: 'join', code: cd }); };
    code.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') join(); }); name.addEventListener('keydown', e => e.stopPropagation());
    const worlds = mk('div', 'g', btn('🏠 My own world', 'Just you. Nobody else can come in.', '#ffd166', () => go({ kind: 'own' })));
    if (online) worlds.append(
      btn('👥 Make a group world', 'Get a code; only friends with it can join', '#7bd389', () => { let cd = ''; for (let i = 0; i < 4; i++) cd += CH[Math.floor(Math.random() * CH.length)]; go({ kind: 'group', code: cd }); }),
      (() => { const j = mk('button', '', 'Join'); j.style.background = '#5cc8ff'; j.style.minHeight = '44px'; j.addEventListener('click', e => { e.stopPropagation(); join(); }); const box = mk('div', '', mk('b', '', '🔑 Join a group world'), mk('div', 'row', code, j)); box.style.cssText = 'border:3px solid #2a1a40;border-radius:14px;padding:6px 10px;background:#a9e4ff'; return box; })(),
      btn('🌍 Everyone\'s world', 'Play with anyone online right now', '#ffb3cf', () => go({ kind: 'everyone' })));
    const extras = mk('div', 'row');
    for (const x of K9.menuExtras || []) extras.append(btn(x.label, x.sub, x.color, () => x.fn(rt, s)));
    const k = (a, b) => mk('div', '', mk('kbd', '', a), b);
    const card = mk('div', 'card', mk('h1', '', '📮 ' + (c.title || 'Bubble Post')), mk('div', '', 'You are a wobbly bubble courier. Deliver packages all over a huge, silly world. Grab anything, hang on to everything, fall over a lot.'),
      online ? mk('div', 'row', mk('b', '', 'Your name'), name) : null, extras.childNodes.length ? extras : null, mk('h3', '', 'Pick a world'), worlds,
      mk('div', 'keys', k('WASD', 'Walk (Shift runs)'), k('Space', 'Jump / umbrella'), k('Hold L/R mouse', 'Grab with left/right hand'), k('E', 'Pick up / get in'), k('Q', 'Punch'), k('F', 'Throw'), k('R', 'Ragdoll flop'), k('C', 'Dive'), k('1-5', 'Emotes'), k('M', 'Big map'), k('V', 'Talk nearby'), k('H', 'Horn'), k('N', 'Change world'), k('T', 'Chat'), k('G', 'Use power-up')));
    s.menu = mk('div', 'k9-start', card); s.menu.addEventListener('keydown', e => e.stopPropagation());
    rt.kit.ui.appendChild(s.menu); if (document.pointerLockElement) document.exitPointerLock();
  }
  K9.startMenu = startMenu;

  /* ---------------- sky-diving in ---------------- */
  function startDrop(rt, x, z, h) {
    const s = S9(rt), o = rt.player; if (!o || !o.body) return;
    if (s.rag) endRagdoll(rt, true);
    const hq = K8.hqSpawn || [0, 2, 0], X = x === undefined ? hq[0] + (Math.random() - 0.5) * 20 : x, Z = z === undefined ? hq[2] + 30 + (Math.random() - 0.5) * 20 : z;
    const H = h || (me(rt) && me(rt).c.dropHeight) || 240;
    if (rt.kit.driving) K.exitCar(rt);
    rt.setWorldPos(o, new L.Vec(X, H, Z)); o.body.velocity.set(0, 0, 0);
    s.drop = { phase: 'fall', t: 0 }; if (o.ctrl) o.ctrl.canMove = false;
    if (!s.speedEl) { s.speedEl = mk('div', 'k9-speed'); rt.kit.ui.appendChild(s.speedEl); }
    banner(rt, '🪂 JUMP!', 1.6); sfx(rt, 'whoosh'); sfx(rt, 'wahoo');
    toast(rt, 'Steer with WASD · Space opens your umbrella', 3);
  }
  K9.startDrop = startDrop;
  function dropTick(rt, dt) {
    const s = S9(rt), d = s.drop, o = rt.player; if (!d || !o || !o.body) return;
    const b = o.body, THREE = T(); d.t += dt;
    const yaw = o.ctrl ? o.ctrl.yaw : 0, fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(-fw.z, 0, fw.x);
    let ix = 0, iz = 0; if (rt.keys.has('w') || rt.keys.has('up')) iz += 1; if (rt.keys.has('s') || rt.keys.has('down')) iz -= 1; if (rt.keys.has('d') || rt.keys.has('right')) ix += 1; if (rt.keys.has('a') || rt.keys.has('left')) ix -= 1;
    const sp = d.phase === 'fall' ? 16 : 7, want = fw.multiplyScalar(iz * sp).addScaledVector(rgt, ix * sp);
    b.velocity.x += (want.x - b.velocity.x) * Math.min(1, dt * 2); b.velocity.z += (want.z - b.velocity.z) * Math.min(1, dt * 2);
    const ground = (K8.heightAt ? K8.heightAt(b.position.x, b.position.z) : 0), above = b.position.y - 0.8 - Math.max(ground, -0.3);
    if (d.phase === 'fall') { b.velocity.y = Math.max(b.velocity.y, -40); if (above < 45 || (rt.keys.has('space') && d.t > 0.6)) { d.phase = 'umbrella'; sfx(rt, 'umbrella'); } if ((d.w = (d.w || 0) - dt) <= 0) { d.w = 0.9; sfx(rt, 'whoosh', 0.5); } }
    else b.velocity.y = Math.max(b.velocity.y - 0 * dt, -4.2);
    const grounded = o.ctrl && o.ctrl.grounded;
    if ((grounded || above < 0.25) && d.t > 0.5) {
      const was = d.phase; s.drop = null; if (o.ctrl) o.ctrl.canMove = true; if (s.speedEl) { s.speedEl.remove(); s.speedEl = null; }
      if (was === 'fall') { startRagdoll(rt, 2, 0, 2, 0, { splat: true }); sfx(rt, 'splat'); } else { sfx(rt, 'boing', 0.6); if (s.ch && s.ch.st) s.ch.st.squashV = -5; }
      if (s.onLand) { const f = s.onLand; s.onLand = null; f(); }
    }
    if (s.speedEl) s.speedEl.style.opacity = d.phase === 'fall' ? '1' : '0.25';
  }

  /* ---------------- bumping into things ---------------- */
  function onBump(rt, e) {
    const s = S9(rt), o = rt.player; if (!o || s.rag || s.drop || rt.kit.driving || (rt.time - (s.lastBump || -9)) < 0.6) return;
    if (s.power && s.power.id === 'shield' && s.power.until > rt.time) return;
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), n = e.contact.ni, ny = Math.abs(n.y);
    if (e.body && e.body.collisionFilterGroup === RAG) return;
    if (ny < 0.55 && v > 9.5) { s.lastBump = rt.time; const b = o.body; startRagdoll(rt, 1.6, -b.velocity.x * 0.45, 3.5, -b.velocity.z * 0.45, { bonk: true }); sfx(rt, 'bonk'); }
    else if (ny > 0.6 && v > 17) { s.lastBump = rt.time; startRagdoll(rt, 2, 0, 1.5, 0, { splat: true }); sfx(rt, 'splat'); }
  }

  /* ---------------- ragdolling ---------------- */
  function startRagdoll(rt, secs, vx, vy, vz, how) {
    const s = S9(rt), s8 = S8(rt), o = rt.player; how = how || {};
    if (!o || !o.body || !s.ch) return false;
    if (rt.kit.driving) { if (!how.explosion) return false; K.exitCar(rt); }
    if (s.power && s.power.id === 'shield' && s.power.until > rt.time && !how.self) { sfx(rt, 'boing', 0.5); return false; }
    const b = o.body, CANNON = C(), THREE = T();
    const v = new THREE.Vector3(b.velocity.x + (vx || 0), b.velocity.y + (vy || 0), b.velocity.z + (vz || 0));
    if (v.length() > 26) v.setLength(26);
    if (s.drop) { s.drop = null; if (s.speedEl) { s.speedEl.remove(); s.speedEl = null; } }
    releaseAll(rt);
    if (s.rag) { for (const p of s.rag.rd.all) { p.velocity.x += vx || 0; p.velocity.y += vy || 0; p.velocity.z += vz || 0; } s.rag.min = Math.max(s.rag.min, s.rag.t + (secs || 1.4)); s.rag.ko = s.rag.ko || !!how.ko; return true; }
    const spin = new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6).multiplyScalar(how.explosion ? 2.2 : how.dive ? 0.3 : 1);
    if (how.dive) { const f = new THREE.Vector3(vx, 0, vz).normalize(); spin.set(f.z * 7, 0, -f.x * 7); }
    const rd = makeRagdoll(rt, s.ch, v, spin);
    s.rag = { rd, t: 0, min: secs || 1.4, still: 0, ko: !!how.ko, how };
    s.saved = { type: b.type, mask: b.collisionFilterMask, group: b.collisionFilterGroup, resp: b.collisionResponse };
    b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.collisionFilterMask = 0; b.velocity.set(0, 0, 0);
    if (o.ctrl) o.ctrl.canMove = false;
    s8.fl = { t: 0, min: secs || 1.4, dive: !!how.dive };
    if (how.explosion) { sfx(rt, 'waah'); sfx(rt, 'slideUp', 0.6); } else if (how.dive) sfx(rt, 'wahoo', 0.8); else if (!how.quiet) sfx(rt, Math.random() < 0.5 ? 'oof' : 'waah', 0.8);
    if (s8.job && s8.job.carried) { s8.job.carried = false; }
    return true;
  }
  function endRagdoll(rt, quiet) {
    const s = S9(rt), s8 = S8(rt), o = rt.player, r = s.rag; if (!r) return;
    const tp = pos3(r.rd.torso), CANNON = C();
    removeRagdoll(rt, r.rd); s.rag = null; s8.fl = null;
    if (o && o.body) {
      const b = o.body, sv = s.saved || {};
      b.type = sv.type !== undefined ? sv.type : CANNON.Body.DYNAMIC; b.collisionResponse = sv.resp !== undefined ? sv.resp : true; b.collisionFilterMask = sv.mask !== undefined ? sv.mask : -1;
      const g = K8.heightAt ? K8.heightAt(tp.x, tp.z) : -50;
      b.position.set(tp.x, Math.max(tp.y + 0.3, g + 0.85), tp.z); b.velocity.set(0, 0, 0); b.wakeUp && b.wakeUp();
      o.node.position.set(b.position.x, b.position.y, b.position.z);
      if (o.ctrl) o.ctrl.canMove = true;
    }
    if (s.ch && s.ch.st) { s.ch.st.squash = 0.65; s.ch.st.squashV = 3; }
    if (!quiet) sfx(rt, 'boing', 0.45);
  }
  K9.startRagdoll = startRagdoll; K9.endRagdoll = endRagdoll;
  // the courier kit's flops become real ragdolls
  K8.onFlop = (rt, secs, vx, vy, vz, dive, explosion) => { if (!me(rt)) return false; startRagdoll(rt, secs, vx, vy, vz, { dive, explosion }); return true; };
  K8.onGetUp = rt => { if (!me(rt)) return false; const r = S9(rt).rag; if (r && r.t > r.min * 0.5) endRagdoll(rt); return true; };
  K8.sfxHook = (rt, n, v) => sfx(rt, n, v);
  K8.forceGetUp = rt => { if (me(rt) && S9(rt).rag) endRagdoll(rt, true); };
  function ragTick(rt, dt) {
    const s = S9(rt), r = s.rag, o = rt.player; if (!r || !o) return;
    r.t += dt; const tb = r.rd.torso, sp = Math.hypot(tb.velocity.x, tb.velocity.y, tb.velocity.z);
    if (S8(rt).fl) S8(rt).fl.t = r.t;
    // float in water
    const sea = K9.waterLevel ? K9.waterLevel(tb.position.x, tb.position.z) : -0.3;
    for (const p of r.rd.all) if (p.position.y < sea) { p.velocity.y += (sea - p.position.y) * 30 * dt + 4 * dt; p.velocity.x *= 1 - dt * 1.5; p.velocity.z *= 1 - dt * 1.5; p.velocity.y *= 1 - dt * 2; }
    // cap silly speeds (no flying off to the moon)
    for (const p of r.rd.all) { const v = p.velocity, l = Math.hypot(v.x, v.y, v.z); if (l > 34) { v.x *= 34 / l; v.y *= 34 / l; v.z *= 34 / l; } }
    r.still = sp < 1.3 ? r.still + dt : 0;
    const wantUp = (rt.keys.has('space') || rt.keys.has('r')) && r.t > Math.min(r.min, 1) * 0.6 && sp < 4;
    if ((r.t > r.min && r.still > 0.5 && !r.ko) || (r.ko && r.t > r.min + 1.2 && r.still > 0.3) || (wantUp && !r.ko) || r.t > 12 || tb.position.y < -60) { endRagdoll(rt); return; }
    // the invisible capsule follows the body, so the camera and friends see you where you are
    const b = o.body; b.position.set(tb.position.x, tb.position.y + 0.15, tb.position.z); b.velocity.set(0, 0, 0);
  }

  /* ---------------- hands: reach, grab, hang on, drag, pull ---------------- */
  function aimDir(rt) { const THREE = T(), d = new THREE.Vector3(); rt.camera.getWorldDirection(d); return d; }
  function handBtn(rt, i) { return i ? rt.keys.has('rightmouse') : rt.keys.has('mouse'); }
  function release(rt, i, fling) {
    const s = S9(rt), h = s.hands[i]; if (!h) return;
    if (h.con) { try { rt.world.removeConstraint(h.con); } catch (e) { /* */ } }
    if (h.ent && h.ent.release) h.ent.release(fling || null);
    s.hands[i] = null; sfx(rt, 'letgo', 0.6);
  }
  function releaseAll(rt) { release(rt, 0); release(rt, 1); }
  K9.releaseAll = releaseAll;
  function tryGrab(rt, i, S, dir, reach) {
    const s = S9(rt), o = rt.player, CANNON = C(), THREE = T(), b = o.body;
    const end = S.clone().addScaledVector(dir, reach), res = new CANNON.RaycastResult();
    const g0 = b.collisionFilterGroup; b.collisionFilterGroup = 0;
    rt.world.raycastClosest(new CANNON.Vec3(S.x, S.y, S.z), new CANNON.Vec3(end.x, end.y, end.z), { skipBackfaces: true, collisionFilterMask: ~RAG }, res);
    b.collisionFilterGroup = g0;
    let best = null;
    if (res.hasHit && res.body && res.body.collisionResponse !== false && !(res.body.rto && res.body.rto === o)) best = { d: res.distance, body: res.body, point: new THREE.Vector3(res.hitPointWorld.x, res.hitPointWorld.y, res.hitPointWorld.z) };
    // people, animals and other things that are not physics bodies
    const probe = S.clone().addScaledVector(dir, reach * 0.75);
    for (const prov of K9.entityProviders) { let list = []; try { list = prov(rt, probe, 1.1) || []; } catch (e) { /* */ } for (const en of list) { const d = S.distanceTo(en.pos); if (d < reach + (en.r || 0.5) && (!best || d < best.d)) best = { d, ent: en, point: en.pos.clone() }; } }
    // friends
    if (rt.net) for (const [pid, av] of rt.net.avatars) { if (!av.o.visible && !(s.remotes.get(pid))) continue; const d = probe.distanceTo(av.cur); if (d < 1.1 && (!best || S.distanceTo(av.cur) < best.d)) best = { d: S.distanceTo(av.cur), remote: pid, point: av.cur.clone(), name: av.name }; }
    if (!best) return null;
    let h;
    if (best.ent) { h = { kind: 'ent', ent: best.ent }; if (best.ent.grab) best.ent.grab(() => s.handPos[i]); }
    else if (best.remote) { h = { kind: 'remote', pid: best.remote, t: 0 }; toast(rt, '🫳 You grabbed ' + (best.name || 'a friend') + '!', 1.4); }
    else {
      const bd = best.body, q = new THREE.Quaternion(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w), local = best.point.clone().sub(pos3(bd)).applyQuaternion(q.clone().invert());
      if (bd.type === CANNON.Body.DYNAMIC && bd.mass > 0) {
        const pa = best.point.clone().sub(pos3(b)).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert());
        const con = new CANNON.PointToPointConstraint(b, new CANNON.Vec3(pa.x, pa.y, pa.z), bd, new CANNON.Vec3(local.x, local.y, local.z), 260);
        rt.world.addConstraint(con); bd.wakeUp && bd.wakeUp();
        h = { kind: 'dyn', body: bd, con, local };
        const j = S8(rt).job; if (j && j.o && j.o.body === bd) { j.carried = false; if (j.phase === 'pickup') { j.phase = 'go'; j.started = true; } }
      } else h = { kind: 'fix', body: bd, local, last: best.point.clone(), vel: new THREE.Vector3() };
    }
    sfx(rt, 'grab', 0.8);
    return h;
  }
  function handsTick(rt, dt) {
    const s = S9(rt), o = rt.player, THREE = T(); if (!o || !o.body || !s.ch) return;
    const b = o.body, ch = s.ch, dir = aimDir(rt), S2 = shoulders(ch), reach = 1.45 * ch.sz[1] * (s.ch.outfit.size === 4 ? 1.4 : 1);
    s.handPos = s.handPos || [new THREE.Vector3(), new THREE.Vector3()]; s.targets = [null, null]; s.pulls = [0.2, 0.2]; s.stretch = [false, false];
    const blocked = rt.kit.modal || s.menu || (rt.kit.chatInput) || !document.pointerLockElement && !rt.touch;
    const sticky = s.power && s.power.id === 'sticky' && s.power.until > rt.time;
    let hangA = new THREE.Vector3(), hanging = 0;
    for (let i = 0; i < 2; i++) {
      const held = !blocked && handBtn(rt, i) && !s.rag && !rt.kit.driving && !s.drop;
      let h = s.hands[i];
      if (!held && h) { release(rt, i, b.velocity); h = null; }
      if (held && !h) { h = s.hands[i] = tryGrab(rt, i, S2[i], dir, reach); }
      if (held) {
        s.targets[i] = S2[i].clone().addScaledVector(dir, reach * 0.95); s.pulls[i] = 0.45;
        if (s.punch && s.punch.side === i) { /* punching arm handled below */ }
      }
      if (!h) { s.handPos[i].copy(s.targets[i] || S2[i]); continue; }
      if (h.kind === 'dyn') {
        if (!h.body.world) { release(rt, i); continue; }
        const want = S2[i].clone().addScaledVector(dir, reach * 0.8), pa = want.clone().sub(pos3(b)).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert());
        h.con.pivotA.set(pa.x, pa.y, pa.z);
        const W = pos3(h.body).add(h.local.clone().applyQuaternion(new THREE.Quaternion(h.body.quaternion.x, h.body.quaternion.y, h.body.quaternion.z, h.body.quaternion.w)));
        s.targets[i] = W; s.pulls[i] = 0.6; s.stretch[i] = true; s.handPos[i].copy(W);
        if (W.distanceTo(S2[i]) > 3.4 && !sticky) { release(rt, i); toast(rt, '😵 Lost grip!', 1); }
      } else if (h.kind === 'fix') {
        const bd = h.body, q = new THREE.Quaternion(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w), W = pos3(bd).add(h.local.clone().applyQuaternion(q));
        const raw = W.clone().sub(h.last).multiplyScalar(1 / Math.max(dt, 1e-3)); if (raw.length() > 80) raw.setLength(80); h.vel.lerp(raw, 0.5); h.last.copy(W);
        s.targets[i] = W; s.pulls[i] = 0.7; s.stretch[i] = true; s.handPos[i].copy(W);
        const dist = W.distanceTo(S2[i]);
        if (dist > 3.6 && !sticky) { release(rt, i); toast(rt, '😵 Lost grip!', 1); continue; }
        hanging++; hangA.add(spring(b, S2[i], W, h.vel, reach * 0.62));
      } else if (h.kind === 'ent') {
        const W = h.ent.pos ? h.ent.pos.clone() : S2[i].clone(); s.handPos[i].copy(S2[i].clone().addScaledVector(dir, reach * 0.8)); s.targets[i] = h.ent.heavy ? W : s.handPos[i].clone(); s.pulls[i] = 0.6; s.stretch[i] = !!h.ent.heavy;
        if (h.ent.gone) { release(rt, i); continue; }
        if (h.ent.heavy) { hanging++; hangA.add(spring(b, S2[i], W, h.ent.vel || new THREE.Vector3(), reach * 0.62)); }
      } else if (h.kind === 'remote') {
        const av = rt.net && rt.net.avatars.get(h.pid); if (!av) { release(rt, i); continue; }
        const W = av.cur.clone(); s.targets[i] = W; s.pulls[i] = 0.6; s.stretch[i] = true;
        const hand = S2[i].clone().addScaledVector(dir, reach * 0.85); hand.y += 0.3; s.handPos[i].copy(hand);
        h.t -= dt; if (h.t <= 0) { h.t = 0.1; K.netSend(rt, '__k8 pull', { to: h.pid, x: +hand.x.toFixed(2), y: +hand.y.toFixed(2), z: +hand.z.toFixed(2), name: rt.net.name, from: rt.net.id }); }
      }
    }
    // hanging on: our own velocity comes from springs, not from walking
    if (hanging && s.vPre) {
      const v = s.vPre.clone().add(hangA.multiplyScalar(dt));
      // swing with WASD
      const yaw = o.ctrl ? o.ctrl.yaw : 0, fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rgt = new THREE.Vector3(-fw.z, 0, fw.x);
      let ix = 0, iz = 0; if (rt.keys.has('w')) iz++; if (rt.keys.has('s')) iz--; if (rt.keys.has('d')) ix++; if (rt.keys.has('a')) ix--;
      v.addScaledVector(fw, iz * 7 * dt).addScaledVector(rgt, ix * 7 * dt);
      // climb: Space pulls you up and over
      if (rt.keys.has('space') && !s.climbT) { s.climbT = 0.45; const pullTo = new THREE.Vector3(); let n = 0; for (const hh of s.hands) if (hh && hh.kind === 'fix') { pullTo.add(hh.last); n++; } if (n) { pullTo.multiplyScalar(1 / n); const up = pullTo.clone().sub(pos3(b)); v.addScaledVector(up.normalize(), 5).add(new THREE.Vector3(0, 5.5, 0)); sfx(rt, 'swish', 0.7); if (n === 2) setTimeout(() => releaseAll(rt), 140); } }
      b.velocity.set(v.x, v.y, v.z);
      if (o.ctrl) o.ctrl.hanging = true;
      // fun: shout when getting dragged fast
      const rel = Math.hypot(v.x, v.z); if (rel > 12 && (s.wheeT = (s.wheeT || 0) - dt) <= 0) { s.wheeT = 3.5; sfx(rt, 'wahoo', 0.7); }
    } else if (o.ctrl) o.ctrl.hanging = false;
    if (s.climbT) { s.climbT -= dt; if (s.climbT <= 0) s.climbT = 0; }
    // package carried with E: both hands on the box
    const j = S8(rt).job; if (j && j.carried && j.o && !j.o.destroyed && !s.targets[0] && !s.targets[1]) { const p = j.o.node.getWorldPosition(new THREE.Vector3()), side = new THREE.Vector3(Math.cos(s.ch.st ? s.ch.st.yaw : 0), 0, -Math.sin(s.ch.st ? s.ch.st.yaw : 0)), w = (j.type.size ? j.type.size[0] : 0.7) / 2 + 0.05; s.targets = [p.clone().addScaledVector(side, w), p.clone().addScaledVector(side, -w)]; s.pulls = [0.5, 0.5]; s.stretch = [true, true]; }
    // punching arm
    if (s.punch) { const P = s.punch; P.t += dt; const k = P.t < 0.09 ? P.t / 0.09 : Math.max(0, 1 - (P.t - 0.09) / 0.2); s.targets[P.side] = S2[P.side].clone().addScaledVector(dir, reach * (0.6 + k * 0.9)); s.pulls[P.side] = 0.85; s.stretch[P.side] = true; if (!P.hit && P.t >= 0.08) { P.hit = true; punchHit(rt, S2[P.side], dir); } if (P.t > 0.3) s.punch = null; }
  }
  /** a rope-like spring from my shoulder to a grip point: returns an acceleration */
  function spring(b, S, W, wv, slack) {
    const THREE = T(), d = W.clone().sub(S), L = d.length(), a = new THREE.Vector3();
    if (L > slack) a.addScaledVector(d.normalize(), (L - slack) * 80);
    a.add(new THREE.Vector3(wv.x - b.velocity.x, (wv.y - b.velocity.y) * 0.6, wv.z - b.velocity.z).multiplyScalar(L > slack * 0.9 ? 5 : 1.2));
    a.y += 4.5;
    if (a.length() > 160) a.setLength(160);
    return a;
  }

  /* ---------------- punches and knock-outs ---------------- */
  function punch(rt) {
    const s = S9(rt); if (s.punch || s.rag || rt.kit.driving || s.drop) return;
    s.punchSide = s.punchSide ? 0 : 1; s.punch = { t: 0, side: s.punchSide, hit: false }; sfx(rt, 'swish', 0.8);
  }
  function punchHit(rt, S, dir) {
    const s = S9(rt), THREE = T(), CANNON = C(), strong = s.power && s.power.id === 'slap' && s.power.until > rt.time ? 3 : 1;
    let hit = false;
    for (const prov of K9.entityProviders) { let list = []; try { list = prov(rt, S.clone().addScaledVector(dir, 1.1), 1.4) || []; } catch (e) { /* */ } for (const en of list) { const to = en.pos.clone().sub(S); if (to.length() < 2 && to.normalize().dot(dir) > 0.3 && en.hit) { en.hit(new THREE.Vector3(dir.x * 9 * strong, 4 + 2 * strong, dir.z * 9 * strong), true); hit = true; if (K8.heat && en.kind === 'person') K8.heat(rt, 0.15); } } }
    if (rt.net) for (const [pid, av] of rt.net.avatars) { const to = av.cur.clone().sub(S); if (to.length() < 2.1 && to.normalize().dot(dir) > 0.3) { K.netSend(rt, '__k9 punch', { to: pid, dx: +dir.x.toFixed(2), dz: +dir.z.toFixed(2), s: strong, name: rt.net.name, from: rt.net.id }); hit = true; } }
    const o = rt.player, b = o.body, res = new CANNON.RaycastResult(), end = S.clone().addScaledVector(dir, 1.7), g0 = b.collisionFilterGroup; b.collisionFilterGroup = 0;
    rt.world.raycastClosest(new CANNON.Vec3(S.x, S.y, S.z), new CANNON.Vec3(end.x, end.y, end.z), { skipBackfaces: true, collisionFilterMask: ~RAG }, res); b.collisionFilterGroup = g0;
    if (res.hasHit && res.body.type === CANNON.Body.DYNAMIC && res.body.mass > 0) { const m = res.body.mass, imp = Math.min(m * 9, 60) * strong; res.body.wakeUp && res.body.wakeUp(); res.body.applyImpulse(new CANNON.Vec3(dir.x * imp, Math.abs(dir.y) * imp + imp * 0.3, dir.z * imp), res.hitPointWorld); hit = true; }
    sfx(rt, hit ? (Math.random() < 0.5 ? 'punch' : 'smack') : 'swish', hit ? 1 : 0.3);
    if (hit && rt.shakeAmt !== undefined) { rt.shakeAmt = 0.12; rt.shakeDur = rt.shakeT = 0.15; }
  }

  /* ---------------- driving: you sit on top, the camera orbits ---------------- */
  function seatOf(veh) {
    const THREE = T(), rec = K9.vehicleSeats.get(veh); let seat = rec;
    if (!seat) {
      let named = null; veh.node.traverse(n => { const ro = n.userData && n.userData.rto; if (!named && ro && ro !== veh && /^seat/i.test(ro.name)) named = n; });
      if (named) seat = { node: named };
      else { const inv = new THREE.Matrix4().copy(veh.node.matrixWorld).invert(), box = new THREE.Box3(), tmp = new THREE.Box3(); veh.node.traverse(n => { if (n.isMesh && n.geometry) { if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); tmp.copy(n.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld)); box.union(tmp); } }); const c = box.getCenter(new THREE.Vector3()); seat = { local: new THREE.Vector3(c.x, box.max.y - 0.3, c.z - (box.max.z - box.min.z) * 0.08) }; }
      K9.vehicleSeats.set(veh, seat);
    }
    const q = veh.node.getWorldQuaternion(new THREE.Quaternion());
    const pos = seat.node ? seat.node.getWorldPosition(new THREE.Vector3()) : seat.local.clone().applyMatrix4(veh.node.matrixWorld);
    return { pos, quat: q };
  }
  K9.seatOf = seatOf;
  const origCam = K.cameraPose;
  K.cameraPose = function (rt, dt) {
    const s = rt.k9;
    if (s && s.cut && s.cut.pose) return s.cut.pose;
    const d = rt.kit && rt.kit.driving;
    if (s && s.me && d && d.o && !d.o.destroyed) {
      const THREE = T(), c = s.cam, vp = d.o.node.getWorldPosition(new THREE.Vector3()), vy = (() => { const e = new THREE.Euler().setFromQuaternion(d.o.node.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return e.y; })();
      if (!c.init || c.veh !== d.o) { c.init = true; c.veh = d.o; c.yaw = vy + Math.PI; c.pitch = -0.5; }
      const sens = 0.0028 * ((rt.player && rt.player.ctrl && rt.player.ctrl.sensitivity) || 1);
      if (document.pointerLockElement && (rt.mouse.dx || rt.mouse.dy)) { c.yaw -= rt.mouse.dx * sens; c.pitch = clamp(c.pitch - rt.mouse.dy * sens, -1.2, 0.5); c.idle = 0; } else c.idle += dt || 0.016;
      const speed = Math.abs(d.st.speed !== undefined ? d.st.speed : d.st.vel ? d.st.vel.length() : 0);
      if (c.idle > 1.3 && speed > 3) { let dy = vy + Math.PI - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.yaw += dy * Math.min(1, (dt || 0.016) * 1.6); }
      const dist = (d.c.camDistance || 8) + (d.c.copter ? 4 : 0), seatNow = seatOf(d.o), tgt = (seatNow ? seatNow.pos.clone() : vp.clone()).add(new THREE.Vector3(0, 1.0, 0)); // aim at you in the seat, not the middle of the car
      const pitch = clamp(c.pitch - (c.lift || 0), -1.35, 0.5);
      const off = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(c.yaw) * Math.cos(pitch)).multiplyScalar(dist);
      const pos = tgt.clone().add(off); const g = K8.heightAt ? K8.heightAt(pos.x, pos.z) + 0.5 : -Infinity; if (pos.y < g) pos.y = g;
      // if the vehicle itself hides you (a van's cargo box, a bin lorry), the camera floats up until it can see you again
      const rc = c.rc || (c.rc = new THREE.Raycaster()), look = tgt.clone().sub(pos), ll = look.length(); rc.set(pos, look.normalize()); rc.near = 0; rc.far = Math.max(0.1, ll - 0.7);
      let hidden = false; try { hidden = rc.intersectObject(d.o.node, true).some(h => h.object.visible !== false && h.object.isMesh); } catch (e) { /* */ }
      c.seeT = hidden ? 0 : (c.seeT || 0) + (dt || 0.016); c.lift = clamp((c.lift || 0) + (hidden ? 1.4 : c.seeT > 2 ? -0.2 : 0) * (dt || 0.016), 0, 0.6);
      const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, tgt, new THREE.Vector3(0, 1, 0)));
      return { pos, quat, fov: 66 + Math.min(14, speed * 0.4), key: 'k9drive', blend: 0.35, blendBack: 0.35 };
    }
    if (s && s.cam) s.cam.init = false;
    return origCam(rt, dt);
  };

  /* ---------------- every frame ---------------- */
  K.hook('pre', (rt) => { const s = rt.k9; if (!s || !s.me || !rt.player || !rt.player.body) return; s.vPre = pos3({ position: rt.player.body.velocity }); });
  K.hooks.move.push((rt, dt) => {
    const s = rt.k9; if (!s || !s.me || !rt.player) return;
    try {
      dropTick(rt, dt); ragTick(rt, dt);
      if (!s.rag) handsTick(rt, dt);
      powerMove(rt, dt);
      // a friend pulling me
      const s8 = S8(rt), b = rt.player.body;
      if (s8.pull && performance.now() < s8.pull.until && !rt.kit.driving && b) {
        const p = s8.pull, tgt = s.rag ? s.rag.rd.torso : b, dx = p.x - tgt.position.x, dy = p.y - tgt.position.y, dz = p.z - tgt.position.z, k = Math.min(1, dt * 6);
        const cap = (v, m) => Math.max(-m, Math.min(m, v));
        tgt.velocity.x += (cap(dx * 7, 9) - tgt.velocity.x) * k; tgt.velocity.y += (cap(dy * 7, 9) - tgt.velocity.y) * k; tgt.velocity.z += (cap(dz * 7, 9) - tgt.velocity.z) * k;
      }
      // heavy packages are heavy
      const o = rt.player; if (o.ctrl && o.ctrl.baseWalk !== undefined) { const j = s8.job, heavy = j && j.carried && j.type && j.type.heavy; const pw = s.power && s.power.until > rt.time ? s.power.id : ''; const m = (heavy ? 0.5 : 1) * (pw === 'rocket' ? 2 : pw === 'giant' ? 1.35 : pw === 'tiny' ? 1.15 : 1); o.ctrl.walkSpeed = o.ctrl.baseWalk * m; o.ctrl.runSpeed = o.ctrl.baseRun * m; o.ctrl.jumpHeight = o.ctrl.baseJump * (pw === 'moon' ? 2.6 : pw === 'giant' ? 1.4 : 1) * (heavy ? 0.6 : 1); }
      // keep the world offline until a world is picked (and in your own world)
      const w = s8.world; if (rt.net && K8.closeNet && (!w || w.kind === 'own')) K8.closeNet(rt);
    } catch (e) { console.error(e); }
  });
  K.hook('post', (rt, dt) => {
    const s = rt.k9; if (!s) return;
    try {
      if (s.me && rt.player && s.ch) poseMe(rt, dt);
      if (s.me) { remotesTick(rt, dt); sendMeta(rt); }
      fxTick(rt, dt);
    } catch (e) { console.error(e); }
  });
  function isSwimming(p) { const sea = K9.waterLevel ? K9.waterLevel(p.x, p.z) : -0.3; return p.y - 0.8 < sea - 0.35 && (K8.heightAt ? K8.heightAt(p.x, p.z) < sea - 0.6 : false); }
  function poseMe(rt, dt) {
    const s = rt.k9, o = rt.player, ch = s.ch, THREE = T();
    const pw = s.power && s.power.until > rt.time ? s.power.id : '';
    ch.g.visible = true;
    if (s.rag) { poseRagdoll(ch, s.rag.rd, dt); koStars(ch, s.rag.ko, rt.time); umbrella(ch, false); return; }
    koStars(ch, false);
    const p = o.node.getWorldPosition(new THREE.Vector3()), b = o.body, vel = b ? new THREE.Vector3(b.velocity.x, b.velocity.y, b.velocity.z) : new THREE.Vector3();
    const d = rt.kit.driving;
    let mode = 'walk', seat = null, targets = s.targets || [null, null];
    if (d && d.o && !d.o.destroyed) { mode = 'drive'; seat = seatOf(d.o); const wheel = new THREE.Vector3(0, 0.55, 0.5).applyQuaternion(seat.quat).add(seat.pos), side = new THREE.Vector3(1, 0, 0).applyQuaternion(seat.quat), steer = d.st.steer || 0; targets = [wheel.clone().addScaledVector(side, -0.22).add(new THREE.Vector3(0, steer * 0.1, 0)), wheel.clone().addScaledVector(side, 0.22).add(new THREE.Vector3(0, -steer * 0.1, 0))]; vel.set(0, 0, 0); }
    else if (s.ride) { mode = s.ride.mode || 'sit'; }
    else if (s.drop) mode = s.drop.phase === 'fall' ? 'fall' : 'umbrella';
    else if (isSwimming(p)) mode = 'swim';
    else if (s.emote && s.emote.until > rt.time && (s.emote.id === 'sit' || s.emote.id === 'lie')) mode = s.emote.id;
    if (mode === 'umbrella') { const S2 = shoulders(ch); targets = [targets[0], S2[1].clone().add(new THREE.Vector3(0, 0.9, 0))]; }
    const feet = s.ride ? s.ride.feet.clone() : p.clone().add(new THREE.Vector3(0, -0.8, 0));
    let yaw = ch.st ? ch.st.yaw : 0; const hs = Math.hypot(vel.x, vel.z);
    if (hs > 0.6 && mode !== 'drive') yaw = Math.atan2(vel.x, vel.z);
    if ((s.hands[0] || s.hands[1] || (rt.keys.has('mouse') || rt.keys.has('rightmouse')) && document.pointerLockElement) && o.ctrl) yaw = o.ctrl.yaw + Math.PI;
    if (mode === 'fall' || mode === 'umbrella') yaw = o.ctrl ? o.ctrl.yaw + Math.PI : yaw;
    if (s.ride) { yaw = s.ride.yaw; if (s.ride.arms) targets = s.ride.arms; }
    const scale = pw === 'giant' ? 2.2 : pw === 'tiny' ? 0.5 : 1;
    poseStanding(ch, { feet, yaw, vel, grounded: o.ctrl ? o.ctrl.grounded : true, dt, targets, pulls: s.pulls, stretch: s.stretch, seat, mode, emote: s.emote && s.emote.until > rt.time ? s.emote.id : null, scale });
    umbrella(ch, mode === 'umbrella');
    ch.g.traverse(m => { if (m.isMesh && m.material) { if (pw === 'invisible') { if (!m.userData.k9inv) { m.userData.k9inv = m.material; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.25; } } else if (m.userData.k9inv) { m.material = m.userData.k9inv; m.userData.k9inv = null; } } });
  }

  /* ---------------- telling friends how I look and what I do ---------------- */
  function sendMeta(rt) {
    const s = rt.k9, n = rt.net; if (!n || !s.me) return;
    const d = rt.kit.driving, vn = d && d.o ? d.o.node : null, s8 = S8(rt);
    const m = n.meta = Object.assign(n.meta || {}, { o: encodeOutfit(s.outfit), fl: s.rag ? 1 : 0, ko: s.rag && s.rag.ko ? 1 : 0 });
    if (s.rag) { const q = s.rag.rd.torso.quaternion; m.rq = [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2), +q.w.toFixed(2)]; } else m.rq = 0;
    m.gr = (s.hands[0] || (s.targets && s.targets[0]) ? 1 : 0) + (s.hands[1] || (s.targets && s.targets[1]) ? 2 : 0) + (s.punch ? 4 : 0);
    if (m.gr && rt.player.ctrl) m.ap = +rt.player.ctrl.pitch.toFixed(1); else m.ap = 0;
    m.v = vn ? [d.o.name, +vn.position.x.toFixed(2), +vn.position.y.toFixed(2), +vn.position.z.toFixed(2), +vn.rotation.y.toFixed(2)] : 0;
    m.pk = s8.job && (s8.job.carried || s8.job.stowed) && s8.job.type ? s8.job.type.icon : 0;
    m.pw = s.power && s.power.until > rt.time ? s.power.id : 0;
    m.em = s.emote && s.emote.until > rt.time ? s.emote.id : 0;
    m.sd = s.drop ? (s.drop.phase === 'fall' ? 1 : 2) : 0;
    m.rd = s.ride ? 1 : 0;
  }

  /* ---------------- other players ---------------- */
  function remotesTick(rt, dt) {
    const s = rt.k9, n = rt.net, THREE = T(), seen = new Set();
    if (n) for (const [pid, av] of n.avatars) {
      seen.add(pid);
      const ps = (n.tree.players || {})[pid] || {}, m = ps.m || {};
      let r = s.remotes.get(pid);
      const code = m.o || encodeOutfit(DEFAULT_OUTFIT);
      if (!r || r.code !== code) { if (r) disposeChar(r.ch); r = Object.assign(r || {}, { code, ch: buildChar(decodeOutfit(code), { name: av.name }), last: av.cur.clone(), vel: new THREE.Vector3(), wasFl: 0 }); rt.scene.add(r.ch.g); s.remotes.set(pid, r); }
      av.o.node.traverse(x => { if (x.isMesh) x.visible = false; });
      const ch = r.ch, cur = av.cur.clone();
      const raw = cur.clone().sub(r.last).multiplyScalar(1 / Math.max(dt, 1e-3)); r.last.copy(cur); if (raw.length() < 40) r.vel.lerp(raw, Math.min(1, dt * 8));
      // their vehicle moves with them
      if (m.v && Array.isArray(m.v)) { const dd = rt.kit.driving; let veh = r.veh && r.veh.name === m.v[0] ? r.veh : (r.veh = rt.findByName(m.v[0])); if (veh && !(dd && dd.o === veh)) { const k = 1 - Math.exp(-10 * dt), cp = veh.node.position; rt.setWorldPos(veh, new L.Vec(lerp(cp.x, m.v[1], k), lerp(cp.y, m.v[2], k), lerp(cp.z, m.v[3], k)), true); let dy = m.v[4] - veh.node.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; veh.node.rotation.y += dy * k; } } else r.veh = null;
      const pw = m.pw || '', scale = pw === 'giant' ? 2.2 : pw === 'tiny' ? 0.5 : 1;
      if (m.fl && Array.isArray(m.rq)) { poseRemoteFlop(ch, cur, new THREE.Quaternion(m.rq[0], m.rq[1], m.rq[2], m.rq[3]).normalize(), dt); koStars(ch, !!m.ko, rt.time); if (!r.wasFl && m.ko) addOof(rt, cur, av.name); }
      else {
        koStars(ch, false);
        let mode = 'walk', seat = null, targets = [null, null];
        if (r.veh) { mode = 'drive'; seat = seatOf(r.veh); const wheel = new THREE.Vector3(0, 0.55, 0.5).applyQuaternion(seat.quat).add(seat.pos), side = new THREE.Vector3(1, 0, 0).applyQuaternion(seat.quat); targets = [wheel.clone().addScaledVector(side, -0.22), wheel.clone().addScaledVector(side, 0.22)]; }
        else if (m.rd) { mode = 'sit'; }
        else if (m.sd) mode = m.sd === 1 ? 'fall' : 'umbrella';
        else if (isSwimming(cur)) mode = 'swim';
        else if (m.em === 'sit' || m.em === 'lie') mode = m.em;
        const yawNet = (ps.r !== undefined ? ps.r : 0);
        const S2 = shoulders(ch), aim = new THREE.Vector3(Math.sin(yawNet - Math.PI) * Math.cos(m.ap || 0), Math.sin(m.ap || 0), Math.cos(yawNet - Math.PI) * Math.cos(m.ap || 0));
        if (m.gr & 1) targets[0] = S2[0].clone().addScaledVector(aim, (m.gr & 4) ? 1.7 : 1.3);
        if (m.gr & 2) targets[1] = S2[1].clone().addScaledVector(aim, (m.gr & 4) ? 1.7 : 1.3);
        if (mode === 'umbrella') targets[1] = S2[1].clone().add(new THREE.Vector3(0, 0.9, 0));
        const hs = Math.hypot(r.vel.x, r.vel.z); let yaw = ch.st ? ch.st.yaw : yawNet; if (hs > 0.7) yaw = Math.atan2(r.vel.x, r.vel.z); if (m.gr || mode !== 'walk') yaw = yawNet - Math.PI + Math.PI;
        poseStanding(ch, { feet: cur.clone().add(new THREE.Vector3(0, -0.8, 0)), yaw: m.gr || mode === 'fall' || mode === 'umbrella' ? yawNet : yaw, vel: r.vel, grounded: Math.abs(r.vel.y) < 1.5, dt, targets, pulls: [0.4, 0.4], stretch: [false, false], seat, mode, emote: m.em || null, scale });
        umbrella(ch, mode === 'umbrella');
      }
      r.wasFl = m.fl ? 1 : 0;
      // the package they carry
      if (m.pk && !r.box) { r.box = part(ch.g, 'b', '#d9a066', null, [0.55, 0.42, 0.55]); } if (r.box) { r.box.visible = !!m.pk; if (m.pk) { r.box.position.copy(ch.torso.position).add(new THREE.Vector3(0, 0.1, 0).add(new THREE.Vector3(0, 0, 0.55).applyQuaternion(ch.torso.quaternion))); r.box.quaternion.copy(ch.torso.quaternion); } }
      pin(rt, r, av, m);
    }
    for (const [pid, r] of s.remotes) if (!seen.has(pid)) { disposeChar(r.ch); if (r.pin) r.pin.remove(); s.remotes.delete(pid); }
    oofTick(rt);
  }
  /** a marker over every friend, pinned to the screen edge when they are far away or behind you */
  function pin(rt, r, av, m) {
    const THREE = T(), ch = r.ch, mk2 = ch.marker;
    if (!r.pin) { r.pin = mk('div', 'k9-pin ' + mk2.shape, mk('div', 'ic', mk('span', '', mk2.icon)), mk('div', 'ar'), mk('b', '', av.name || 'Friend'), mk('small', '', '')); r.pin.style.setProperty('--c', mk2.color); rt.kit.ui.appendChild(r.pin); av.tag && (av.tag.style.display = 'none'); }
    const p = ch.head.position.clone().add(new THREE.Vector3(0, 0.9, 0)), v = p.clone().project(rt.camera), [W, H] = K9.uiSize(rt);
    let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; const behind = v.z > 1, off = behind || x < 20 || x > W - 20 || y < 50 || y > H - 20;
    if (behind) { x = W - x; y = H - 30; }
    x = clamp(x, 30, W - 30); y = clamp(y, 60, H - 20);
    r.pin.style.left = x + 'px'; r.pin.style.top = y + 'px'; r.pin.classList.toggle('edge', off);
    const dist = Math.round(rt.camera.position.distanceTo(p)); r.pin.lastChild.textContent = dist > 25 ? dist + ' m' : (m.pk ? m.pk : '');
    r.pin.lastChild.previousSibling.textContent = av.name || 'Friend';
  }
  function addOof(rt, at, name) { const s = rt.k9; const e = mk('div', 'k9-oof', '✖'); e.title = name || ''; rt.kit.ui.appendChild(e); s.oofs.push({ el: e, at: at.clone(), until: rt.time + 25 }); }
  K9.addOof = addOof;
  function oofTick(rt) { const s = rt.k9, [W, H] = K9.uiSize(rt); s.oofs = s.oofs.filter(o => { if (rt.time > o.until) { o.el.remove(); return false; } const v = o.at.clone().project(rt.camera); const vis = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; o.el.style.display = vis ? '' : 'none'; o.el.style.left = ((v.x + 1) / 2 * W) + 'px'; o.el.style.top = ((1 - v.y) / 2 * H) + 'px'; o.el.style.opacity = String(clamp((o.until - rt.time) / 5, 0.2, 1)); return true; }); }

  /* ---------------- emotes and power-ups that move you ---------------- */
  const EMOTES = { 1: 'wave', 2: 'dance', 3: 'cheer', 4: 'sit', 5: 'laugh' };
  function emote(rt, id) { const s = S9(rt); s.emote = { id, until: rt.time + (id === 'sit' || id === 'lie' ? 9999 : id === 'dance' ? 8 : 2.5) }; if (id === 'laugh') babble(1.3, 6, 0.07, 'happy'); if (id === 'cheer') sfx(rt, 'yay'); if (id === 'wave') babble(1.1, 2, 0.06, 'happy'); if (id === 'dance') sfx(rt, 'kazoo', 0.5); }
  K9.emote = emote;
  function powerMove(rt, dt) {
    const s = S9(rt), o = rt.player; if (!o || !o.body || s.rag || rt.kit.driving) return;
    const b = o.body, pw = s.power && s.power.until > rt.time ? s.power.id : '';
    if (s.emote && s.emote.until > rt.time && (s.emote.id === 'sit' || s.emote.id === 'lie') && Math.hypot(b.velocity.x, b.velocity.z) > 1) s.emote = null;
    if (pw === 'jetpack' && rt.keys.has('space')) { b.velocity.y = Math.min(b.velocity.y + 26 * dt, 9); if ((s.jt = (s.jt || 0) - dt) <= 0) { s.jt = 0.08; rt.burst(o.node.getWorldPosition(new (T().Vector3)()).add(new (T().Vector3)(0, -0.6, 0)), 'sparks'); } }
    if (pw === 'balloon') b.velocity.y += 7.5 * dt;
    if (s.power && s.power.until <= rt.time && !s.power.told) { s.power.told = true; toast(rt, '⌛ Your power-up wore off', 1.6); }
  }

  /* ---------------- comic explosions ---------------- */
  const WORDS = ['KABOOM!', 'BLAM!', 'KAPOW!', 'BOOM!', 'WHAM!', 'KER-SPLODE!', 'BADOOM!', 'POW!'];
  function comicText(rt, at, word, big) {
    const THREE = T(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    g.translate(256, 128); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 80 : 125 + Math.random() * 10; g.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 0.95); } g.closePath(); g.fillStyle = '#ffe14a'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#e8323c'; g.stroke();
    g.font = '400 96px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#2a1a40'; g.rotate(-0.12); g.strokeText(word, 0, 6); g.fillStyle = '#ff3b3b'; g.fillText(word, 0, 6);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.renderOrder = 999; sp.position.copy(at).add(new THREE.Vector3(0, 2.5, 0)); rt.scene.add(sp);
    const size = big ? 14 : 6; let t = 0;
    S9(rt).fx.push(dt => { t += dt; const k = t < 0.15 ? t / 0.15 * 1.3 : t < 0.3 ? 1.3 - (t - 0.15) / 0.15 * 0.3 : 1; sp.scale.set(size * k, size * 0.5 * k, 1); sp.position.y += dt * 1.2; sp.material.rotation = Math.sin(t * 20) * 0.05 * Math.max(0, 1 - t); if (t > 1.1) sp.material.opacity = Math.max(0, 1 - (t - 1.1) / 0.4); if (t > 1.5) { rt.scene.remove(sp); tex.dispose(); sp.material.dispose(); return false; } return true; });
  }
  function comicBoom(rt, at, radius, big) {
    const THREE = T(), s = S9(rt), R = radius || 8, scale = big ? 3 : 1;
    sfx(rt, big ? 'bigboom' : 'boom', 1); setTimeout(() => sfx(rt, 'boing', 0.4), 220);
    // flash
    const flash = new THREE.Mesh(geo('s'), new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true })); flash.position.copy(at); rt.scene.add(flash);
    let ft = 0; s.fx.push(dt => { ft += dt; flash.scale.setScalar(R * 0.9 * scale * Math.min(1, ft / 0.08)); flash.material.opacity = Math.max(0, 1 - ft / 0.2); if (ft > 0.2) { rt.scene.remove(flash); flash.material.dispose(); return false; } return true; });
    // a bubbly toon fireball
    const balls = []; for (let i = 0; i < (big ? 16 : 9); i++) { const m = new THREE.Mesh(geo('sl'), new THREE.MeshToonMaterial({ color: i % 3 === 0 ? '#ffe14a' : i % 3 === 1 ? '#ff9f1a' : '#ff4d2e' })); m.userData.off = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2).multiplyScalar(R * 0.35 * scale); m.userData.r = (0.5 + Math.random() * 0.6) * R * 0.3 * scale; m.position.copy(at).add(m.userData.off); rt.scene.add(m); balls.push(m); }
    let bt = 0; s.fx.push(dt => { bt += dt; const k = bt < 0.12 ? (bt / 0.12) * 1.25 : bt < 0.25 ? 1.25 - (bt - 0.12) / 0.13 * 0.25 : Math.max(0, 1 - (bt - 0.25) / 0.6); for (const m of balls) { m.scale.setScalar(m.userData.r * k); m.position.y += dt * 1.5 * scale; } if (bt > 0.85) { for (const m of balls) { rt.scene.remove(m); m.material.dispose(); } return false; } return true; });
    // round cartoon smoke
    const puffs = []; for (let i = 0; i < (big ? 18 : 9); i++) { const m = new THREE.Mesh(geo('sl'), new THREE.MeshToonMaterial({ color: i % 2 ? '#4a4a55' : '#6b6b78', transparent: true })); m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * R * 0.6, Math.random() * R * 0.3, (Math.random() - 0.5) * R * 0.6).multiplyScalar(scale)); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2, 2 + Math.random() * 3, (Math.random() - 0.5) * 2).multiplyScalar(scale); m.userData.r = (0.4 + Math.random() * 0.5) * R * 0.22 * scale; m.scale.setScalar(0.01); rt.scene.add(m); puffs.push(m); }
    let pt = 0; s.fx.push(dt => { pt += dt; for (const m of puffs) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.multiplyScalar(1 - dt * 0.8); m.scale.setScalar(m.userData.r * Math.min(1, pt / 0.3) * (1 + pt * 0.4)); m.material.opacity = Math.max(0, 1 - Math.max(0, pt - 0.8) / 1.4); } if (pt > 2.2) { for (const m of puffs) { rt.scene.remove(m); m.material.dispose(); } return false; } return true; });
    // shockwave ring
    const ring = new THREE.Mesh(geo('ring'), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.copy(at).add(new THREE.Vector3(0, 0.3, 0)); rt.scene.add(ring);
    let rr = 0; s.fx.push(dt => { rr += dt; ring.scale.set(R * 2.2 * scale * rr / 0.45, R * 2.2 * scale * rr / 0.45, 3); ring.material.opacity = Math.max(0, 0.8 - rr / 0.45 * 0.8); if (rr > 0.45) { rt.scene.remove(ring); ring.material.dispose(); return false; } return true; });
    // flying bits
    const bits = []; for (let i = 0; i < (big ? 24 : 12); i++) { const m = new THREE.Mesh(geo('b'), mat(['#4a4a55', '#c0752a', '#ff9f1a', '#ffffff'][i % 4], 'flat')); m.scale.setScalar(0.15 + Math.random() * 0.3); m.position.copy(at); m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 12, (Math.random() - 0.5) * 18).multiplyScalar(scale * 0.8); rt.scene.add(m); bits.push(m); }
    let dbt = 0; s.fx.push(dt => { dbt += dt; for (const m of bits) { m.userData.v.y -= 22 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 7; } if (dbt > 1.6) { for (const m of bits) rt.scene.remove(m); return false; } return true; });
    comicText(rt, at, WORDS[Math.floor(Math.random() * WORDS.length)], big);
    const d = rt.camera.position.distanceTo(at); if (d < 80 * scale) { rt.shakeAmt = clamp(1 - d / (80 * scale), 0.15, 1) * (big ? 1.4 : 0.8); rt.shakeDur = rt.shakeT = big ? 1.2 : 0.6; }
  }
  K9.comicBoom = comicBoom;
  K8.boomFx = (rt, at, radius) => { if (!me(rt)) return false; comicBoom(rt, at, radius); return true; };
  K8.isBubble = rt => !!me(rt);
  function fxTick(rt, dt) { const s = rt.k9; if (!s.fx.length) return; s.fx = s.fx.filter(f => { try { return f(dt); } catch (e) { return false; } }); }

  /* ---------------- keys and messages ---------------- */
  K.hook('key', (rt, key) => {
    const s = rt.k9; if (!s || !s.me || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (s.menu) return key !== 'escape';
    if (rt.kit.modal) return false;
    if (key === 'e' && (s.rag || (s.drop && !rt.kit.driving))) return true;
    if (key === 'q') { punch(rt); return true; }
    if (EMOTES[key] && !rt.kit.driving && !s.rag) { emote(rt, EMOTES[key]); return true; }
    if (key === 'space' && s.drop && s.drop.phase === 'fall' && s.drop.t > 0.4) { s.drop.phase = 'umbrella'; sfx(rt, 'umbrella'); return true; }
    if (key === 'g' && K9.usePower && K9.usePower(rt)) return true;
    return false;
  });
  K.hook('message', (rt, m, data) => {
    if (m !== '__k9 punch' || !data || typeof data !== 'object' || !rt.net || data.to !== rt.net.id || !rt.k9 || !rt.k9.me) return;
    const s = +data.s || 1; startRagdoll(rt, 2.2, (+data.dx || 0) * 9 * s, 5 + 2 * s, (+data.dz || 0) * 9 * s, { ko: true, explosion: s > 1 }); sfx(rt, 'smack');
    toast(rt, '💫 ' + (data.name || 'Someone') + ' knocked you out!', 2);
  });
  K.hook('dispose', rt => { const s = rt.k9; if (!s) return; if (s.ch) disposeChar(s.ch); for (const r of s.remotes.values()) { disposeChar(r.ch); if (r.pin) r.pin.remove(); } for (const o of s.oofs) o.el.remove(); if (s.menu) s.menu.remove(); if (s.speedEl) s.speedEl.remove(); if (s.rag) removeRagdoll(rt, s.rag.rd); rt.k9 = null; });
  K.command((rt, def) => {
    def('ragdollPlayer', (ctx, t, a) => { startRagdoll(rt, a[0] === undefined ? 2 : +a[0], 0, 4, 0, { self: true }); }, { global: true });
    def('skyDrop', (ctx, t, a) => { startDrop(rt, a[0] === undefined ? undefined : +a[0], a[1] === undefined ? undefined : +a[1]); }, { global: true });
    def('comicBoom', (ctx, t, a) => { const o = t || rt.player; const p = rt.posOf(o); comicBoom(rt, new (T().Vector3)(p.x, p.y, p.z), a[0] === undefined ? 8 : +a[0]); }, { global: true, member: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit9', fn: FizzKit9Module });
FizzKit9Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
