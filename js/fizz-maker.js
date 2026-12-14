/*!
 * Fizz Studio — Character & Monster Maker
 * 60 options, 8 art styles. Draws a 2D picture (thick outlines, simple shapes)
 * and builds a rigged 3D character from the same settings.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzMakerModule(Fizz) {
  'use strict';
  const MK = Fizz.Maker = Fizz.Maker || {};
  const O = [];
  const opt = (k, label, group, type, choices, def, extra) => O.push(Object.assign({ k, label, group, type, choices, def }, extra || {}));
  const SKIN = ['#f9d7b5', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3a21', '#ffe0bd', '#ffcd94'];
  const MONSTER = ['#7ed957', '#5cc8ff', '#b38cff', '#ff7ab0', '#ffb347', '#ff4f5a', '#6ee7b7', '#9aa5b1', '#3d2b56', '#2f5a3a', '#d7f75b', '#26c6da'];
  const CLOTH = ['#ff4f5a', '#5cc8ff', '#ffd166', '#7ed957', '#b38cff', '#2b2d42', '#f8f8f8', '#ff8c42', '#1f7a8c', '#8d6e63', '#e63946', '#3a86ff', '#212121', '#ffafcc'];
  const HAIR = ['#2b1a12', '#5a3825', '#a0522d', '#e6be8a', '#f4e04d', '#d1495b', '#1b1b1b', '#cfcfcf', '#7b2cbf', '#00b4d8', '#ff70a6', '#ffffff'];
  // ---- style
  opt('style', 'Art style', 'Style', 'select', ['cartoon', 'pixel', 'lowpoly', 'horror', 'human', 'chibi', 'complex', 'robot', 'capsule'], 'cartoon');
  opt('species', 'Kind', 'Style', 'select', ['human', 'monster', 'alien', 'robot', 'animal', 'ghost', 'slime', 'skeleton', 'zombie'], 'human');
  opt('outline', 'Outline thickness', 'Style', 'range', [0, 10, 1], 6);
  opt('outlineColor', 'Outline color', 'Style', 'color', null, '#1b1320');
  opt('idle', 'Idle animation', 'Style', 'select', ['idle', 'wobble', 'float', 'hop', 'lookaround', 'dance'], 'idle');
  // ---- body
  opt('age', 'Age', 'Body', 'select', ['child', 'teen', 'adult', 'old'], 'teen');
  opt('height', 'Height', 'Body', 'range', [0.6, 1.6, 0.05], 1);
  opt('fat', 'Body size', 'Body', 'range', [0, 1, 0.05], 0.3);
  opt('muscle', 'Muscles', 'Body', 'range', [0, 1, 0.05], 0.2);
  opt('headSize', 'Head size', 'Body', 'range', [0.6, 1.8, 0.05], 1);
  opt('armLen', 'Arm length', 'Body', 'range', [0.5, 1.6, 0.05], 1);
  opt('legLen', 'Leg length', 'Body', 'range', [0.4, 1.6, 0.05], 1);
  opt('neck', 'Neck', 'Body', 'range', [0, 1, 0.05], 0.2);
  opt('posture', 'Posture', 'Body', 'select', ['straight', 'hunched', 'proud'], 'straight');
  opt('skin', 'Skin color', 'Body', 'color', SKIN, '#f1c27d');
  opt('pattern', 'Skin pattern', 'Body', 'select', ['none', 'spots', 'stripes', 'scales', 'patches', 'stitches', 'freckles'], 'none');
  opt('patternColor', 'Pattern color', 'Body', 'color', null, '#00000033');
  // ---- head & face
  opt('headShape', 'Head shape', 'Face', 'select', ['round', 'square', 'oval', 'tall', 'wide', 'triangle', 'blob', 'bean'], 'round');
  opt('ears', 'Ears', 'Face', 'select', ['round', 'none', 'pointy', 'elf', 'cat', 'bunny', 'bat', 'dog'], 'round');
  opt('nose', 'Nose', 'Face', 'select', ['dot', 'none', 'button', 'long', 'pig', 'beak', 'triangle', 'big'], 'dot');
  opt('brows', 'Eyebrows', 'Face', 'select', ['normal', 'none', 'thick', 'angry', 'sad', 'unibrow', 'raised'], 'normal');
  opt('expression', 'Expression', 'Face', 'select', ['happy', 'neutral', 'angry', 'scared', 'crazy', 'sleepy', 'smug'], 'happy');
  opt('blush', 'Blush', 'Face', 'toggle', null, false);
  opt('scar', 'Scar', 'Face', 'select', ['none', 'cheek', 'eye', 'stitched', 'bandage'], 'none');
  opt('makeup', 'Face paint', 'Face', 'select', ['none', 'lipstick', 'eyeliner', 'clown', 'warpaint'], 'none');
  // ---- eyes
  opt('eyeCount', 'Number of eyes', 'Eyes', 'select', ['2', '1', '3', '4', '6'], '2');
  opt('eyeSize', 'Eye size', 'Eyes', 'range', [0.4, 2.2, 0.05], 1);
  opt('eyeStyle', 'Eye style', 'Eyes', 'select', ['round', 'dot', 'anime', 'sleepy', 'spiral', 'glowing', 'button', 'hollow', 'cat', 'square'], 'round');
  opt('eyeColor', 'Eye color', 'Eyes', 'color', ['#3a86ff', '#2b9348', '#6f4e37', '#1b1b1b', '#e63946', '#ffd166', '#b38cff'], '#6f4e37');
  opt('eyeGap', 'Eye spacing', 'Eyes', 'range', [0.5, 1.6, 0.05], 1);
  opt('pupil', 'Pupil size', 'Eyes', 'range', [0.2, 1, 0.05], 0.55);
  // ---- mouth & teeth
  opt('mouth', 'Mouth', 'Mouth', 'select', ['smile', 'grin', 'open', 'frown', 'flat', 'o', 'zigzag', 'huge', 'smirk', 'cat'], 'smile');
  opt('mouthSize', 'Mouth size', 'Mouth', 'range', [0.4, 2.4, 0.05], 1);
  opt('teeth', 'Teeth', 'Mouth', 'select', ['none', 'flat', 'buck', 'fangs', 'sharp', 'jagged', 'braces', 'gap', 'missing', 'gold'], 'flat');
  opt('teethColor', 'Teeth color', 'Mouth', 'color', null, '#fffbe8');
  opt('tongue', 'Tongue out', 'Mouth', 'toggle', null, false);
  opt('drool', 'Drool', 'Mouth', 'toggle', null, false);
  // ---- hair
  opt('hair', 'Hair', 'Hair', 'select', ['short', 'bald', 'spiky', 'long', 'ponytail', 'afro', 'mohawk', 'bob', 'buns', 'messy', 'curly', 'sidepart'], 'short');
  opt('hairColor', 'Hair color', 'Hair', 'color', HAIR, '#5a3825');
  opt('facialHair', 'Facial hair', 'Hair', 'select', ['none', 'stubble', 'mustache', 'beard', 'goatee', 'wizard'], 'none');
  opt('glasses', 'Glasses', 'Hair', 'select', ['none', 'round', 'square', 'sunglasses', 'monocle', 'goggles', 'eyepatch'], 'none');
  opt('hat', 'Hat', 'Hair', 'select', ['none', 'cap', 'beanie', 'tophat', 'crown', 'party', 'witch', 'cowboy', 'headphones', 'helmet', 'halo'], 'none');
  opt('hatColor', 'Hat color', 'Hair', 'color', CLOTH, '#ff4f5a');
  // ---- clothes
  opt('top', 'Top', 'Clothes', 'select', ['tshirt', 'hoodie', 'suit', 'dress', 'tank', 'sweater', 'armor', 'labcoat', 'uniform', 'none'], 'tshirt');
  opt('topColor', 'Top color', 'Clothes', 'color', CLOTH, '#5cc8ff');
  opt('bottom', 'Bottom', 'Clothes', 'select', ['pants', 'shorts', 'skirt', 'none'], 'pants');
  opt('bottomColor', 'Bottom color', 'Clothes', 'color', CLOTH, '#2b2d42');
  opt('shoes', 'Shoes', 'Clothes', 'select', ['sneakers', 'boots', 'none', 'heels'], 'sneakers');
  opt('shoeColor', 'Shoe color', 'Clothes', 'color', CLOTH, '#f8f8f8');
  opt('extra', 'Accessory', 'Clothes', 'select', ['none', 'scarf', 'necklace', 'backpack', 'cape', 'tie', 'bowtie', 'badge'], 'none');
  opt('extraColor', 'Accessory color', 'Clothes', 'color', CLOTH, '#ffd166');
  // ---- monster parts
  opt('horns', 'Horns', 'Monster', 'select', ['none', 'small', 'big', 'ram', 'antlers', 'unicorn'], 'none');
  opt('tail', 'Tail', 'Monster', 'select', ['none', 'short', 'long', 'devil', 'fluffy'], 'none');
  opt('wings', 'Wings', 'Monster', 'select', ['none', 'bat', 'angel', 'bug'], 'none');
  opt('spikes', 'Spikes', 'Monster', 'select', ['none', 'back', 'head', 'all'], 'none');
  opt('tentacles', 'Tentacles', 'Monster', 'range', [0, 6, 1], 0);
  opt('extraArms', 'Extra arms', 'Monster', 'range', [0, 2, 1], 0);
  opt('claws', 'Claws', 'Monster', 'toggle', null, false);
  opt('antenna', 'Antennae', 'Monster', 'toggle', null, false);
  opt('accent', 'Monster color 2', 'Monster', 'color', MONSTER, '#b38cff');
  opt('glow', 'Glowing eyes', 'Monster', 'toggle', null, false);
  MK.options = O;
  MK.groups = [...new Set(O.map(o => o.group))];
  MK.defaults = () => { const p = {}; for (const o of O) p[o.k] = o.def; return p; };
  MK.normalize = p => Object.assign(MK.defaults(), p || {});

  // ------------------------------------------------------------ random
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  MK.random = function (seed, base) {
    const R = rng(seed == null ? (Math.random() * 1e9) | 0 : seed), pick = a => a[Math.floor(R() * a.length)], p = MK.defaults();
    const sp = (base && base.species) || pick(['human', 'human', 'human', 'monster', 'monster', 'alien', 'robot', 'animal', 'ghost', 'slime', 'skeleton', 'zombie']);
    p.species = sp; p.style = (base && base.style) || pick(['cartoon', 'cartoon', 'cartoon', 'chibi', 'complex', 'lowpoly', 'pixel', 'horror', 'human']);
    for (const o of O) {
      if (['species', 'style', 'outlineColor', 'patternColor', 'idle'].includes(o.k)) continue;
      if (o.type === 'select') o.k === 'eyeCount' ? (p[o.k] = R() < 0.75 || sp === 'human' ? '2' : pick(o.choices)) : (p[o.k] = R() < 0.45 ? o.def : pick(o.choices));
      else if (o.type === 'range') p[o.k] = Math.round((o.choices[0] + R() * (o.choices[1] - o.choices[0])) / o.choices[2]) * o.choices[2];
      else if (o.type === 'toggle') p[o.k] = R() < 0.2;
      else if (o.type === 'color') p[o.k] = o.choices ? pick(o.choices) : o.def;
    }
    p.headSize = 0.85 + R() * 0.5; p.height = 0.8 + R() * 0.45; p.outline = 5 + Math.floor(R() * 3); p.eyeSize = 0.8 + R() * 0.6;
    if (sp === 'human' || sp === 'zombie') { p.horns = 'none'; p.tail = 'none'; p.wings = 'none'; p.spikes = 'none'; p.tentacles = 0; p.extraArms = 0; p.antenna = false; p.claws = false; p.skin = pick(SKIN); }
    if (sp === 'monster' || sp === 'alien' || sp === 'slime') p.skin = pick(MONSTER);
    if (sp === 'zombie') { p.skin = pick(['#9bc48a', '#7fa36b', '#a7b59a']); p.expression = 'crazy'; p.teeth = pick(['jagged', 'missing']); }
    if (sp === 'skeleton') p.skin = '#f1f0e8';
    if (sp === 'ghost') p.skin = '#f4f7ff';
    if (sp === 'robot') { p.skin = pick(['#9aa5b1', '#cfd8dc', '#ffd166', '#5cc8ff']); p.antenna = true; }
    if (sp !== 'human') p.hair = R() < 0.6 ? 'bald' : p.hair;
    p.idle = pick(['idle', 'idle', 'wobble', 'lookaround', 'hop']);
    return p;
  };
  MK.presets = [
    ['Student', { species: 'human', age: 'teen', hair: 'short', top: 'hoodie', topColor: '#5cc8ff', extra: 'backpack', extraColor: '#ff4f5a' }],
    ['Teacher', { species: 'human', age: 'adult', height: 1.15, hair: 'bob', hairColor: '#2b1a12', glasses: 'square', top: 'sweater', topColor: '#8d6e63', expression: 'smug', mouth: 'flat' }],
    ['Grandpa', { species: 'human', age: 'old', hair: 'bald', hairColor: '#cfcfcf', facialHair: 'mustache', glasses: 'round', posture: 'hunched', top: 'sweater', topColor: '#1f7a8c', brows: 'thick' }],
    ['Grinning monster', { species: 'monster', skin: '#3d2b56', headShape: 'oval', headSize: 1.5, eyeCount: '2', eyeSize: 1.7, eyeStyle: 'hollow', mouth: 'huge', mouthSize: 2.2, teeth: 'sharp', expression: 'crazy', hair: 'bald', top: 'none', bottom: 'none', shoes: 'none', claws: true, armLen: 1.5, height: 1.4, fat: 0.1, ears: 'none', nose: 'none', brows: 'none', style: 'horror' }],
    ['Zombie', { species: 'zombie', skin: '#9bc48a', expression: 'crazy', teeth: 'jagged', top: 'tshirt', topColor: '#6d6875', pattern: 'stitches', hair: 'messy', hairColor: '#2b1a12', eyeStyle: 'hollow' }],
    ['Robot', { species: 'robot', skin: '#9aa5b1', headShape: 'square', eyeStyle: 'square', eyeColor: '#5cc8ff', glow: true, mouth: 'flat', teeth: 'braces', hair: 'bald', antenna: true, top: 'armor', topColor: '#5d6d7e', ears: 'none', nose: 'none' }],
    ['Ghost', { species: 'ghost', skin: '#f4f7ff', eyeStyle: 'hollow', mouth: 'o', hair: 'bald', ears: 'none', nose: 'none', brows: 'none', top: 'none', idle: 'float' }],
    ['Slime', { species: 'slime', skin: '#7ed957', eyeStyle: 'dot', mouth: 'grin', teeth: 'none', hair: 'bald', ears: 'none', nose: 'none', idle: 'wobble' }],
    ['Alien', { species: 'alien', skin: '#6ee7b7', headSize: 1.6, headShape: 'bean', eyeStyle: 'anime', eyeColor: '#1b1b1b', eyeSize: 1.8, antenna: true, hair: 'bald', ears: 'none', nose: 'none', mouth: 'o', teeth: 'none', top: 'uniform', topColor: '#b38cff' }],
    ['Knight', { species: 'human', top: 'armor', topColor: '#9aa5b1', hat: 'helmet', hatColor: '#9aa5b1', extra: 'cape', extraColor: '#e63946', muscle: 0.7, brows: 'angry', expression: 'angry' }],
    ['Cat person', { species: 'animal', skin: '#ffb347', ears: 'cat', nose: 'triangle', mouth: 'cat', tail: 'long', pattern: 'stripes', patternColor: '#c46a1b', hair: 'bald', eyeStyle: 'cat', eyeColor: '#7ed957' }],
    ['Demon', { species: 'monster', skin: '#e63946', horns: 'big', tail: 'devil', wings: 'bat', teeth: 'fangs', eyeStyle: 'glowing', eyeColor: '#ffd166', glow: true, expression: 'smug', hair: 'bald', top: 'none', accent: '#3d2b56', claws: true }],
    ['Skeleton', { species: 'skeleton', skin: '#f1f0e8', eyeStyle: 'hollow', nose: 'triangle', teeth: 'flat', mouth: 'grin', hair: 'bald', ears: 'none', top: 'none', bottom: 'none', shoes: 'none' }],
    ['Clown', { species: 'human', hair: 'afro', hairColor: '#ff4f5a', nose: 'big', makeup: 'clown', mouth: 'huge', teeth: 'flat', top: 'suit', topColor: '#ffd166', extra: 'bowtie', extraColor: '#5cc8ff', hat: 'party', hatColor: '#7ed957' }],
    ['Wizard', { species: 'human', age: 'old', facialHair: 'wizard', hairColor: '#ffffff', hat: 'witch', hatColor: '#3a0ca3', top: 'dress', topColor: '#3a0ca3', extra: 'cape', extraColor: '#7b2cbf' }],
    ['Bug monster', { species: 'monster', skin: '#d7f75b', eyeCount: '6', eyeStyle: 'dot', antenna: true, wings: 'bug', extraArms: 2, teeth: 'jagged', mouth: 'zigzag', hair: 'bald', top: 'none', bottom: 'none', shoes: 'none' }]
  ];

  // ------------------------------------------------------------ colors
  const hex = c => { c = String(c || '#888').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); return [parseInt(c.slice(0, 2), 16) || 0, parseInt(c.slice(2, 4), 16) || 0, parseInt(c.slice(4, 6), 16) || 0]; };
  const rgb = (a, al) => al == null ? `rgb(${a.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')})` : `rgba(${a.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${al})`;
  const shade = (c, k) => rgb(hex(c).map(v => k < 0 ? v * (1 + k) : v + (255 - v) * k));
  const grayish = (c, k) => { const a = hex(c), g = (a[0] + a[1] + a[2]) / 3; return rgb(a.map(v => v + (g - v) * k)); };

  // ------------------------------------------------------------ 2D drawing
  /** Draws the character facing the viewer. opts: { mouthOpen, blink, size } */
  MK.draw = function (canvas, params, opts) {
    const p = MK.normalize(params); opts = opts || {};
    const size = opts.size || canvas.width || 512;
    const pixel = p.style === 'pixel', W = pixel ? 96 : size;
    const cv = pixel ? document.createElement('canvas') : canvas; cv.width = W; cv.height = W;
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, W);
    if (p.style === 'capsule') { drawCapsule(g, W, p, opts); return canvas; }
    const st = p.style, horror = st === 'horror' || p.species === 'zombie', low = st === 'lowpoly', cx = 0;
    const col = c => horror ? shade(grayish(c, 0.45), -0.18) : c;
    const age = { child: 1.25, teen: 1.1, adult: 1, old: 0.98 }[p.age] || 1;
    const chibi = st === 'chibi', human = st === 'human';
    const sp = p.species, noLegs = sp === 'ghost' || sp === 'slime', noArms = sp === 'slime';
    const H = p.height * (p.age === 'child' ? 0.8 : 1);
    const headR = 62 * p.headSize * age * (chibi ? 1.45 : human ? 0.78 : 1) * (sp === 'alien' ? 1.15 : 1);
    const bodyW = 96 * (0.75 + p.fat * 0.9 + p.muscle * 0.35) * (sp === 'slime' ? 1.8 : 1);
    const bodyH = 118 * H * (chibi ? 0.7 : 1);
    const legH = noLegs ? 0 : 112 * H * p.legLen * (chibi ? 0.55 : human ? 1.25 : 1);
    const legW = 30 * (0.8 + p.fat * 0.7);
    const armL = 108 * H * p.armLen * (chibi ? 0.7 : 1), armW = 26 * (0.8 + p.fat * 0.5 + p.muscle * 0.5);
    const neckH = 6 + p.neck * 26;
    const hunch = p.posture === 'hunched' ? 14 : p.posture === 'proud' ? -4 : 0;
    const bodyTop = legH + bodyH, headY = bodyTop + neckH + headR * 0.85 - hunch;
    let total = headY + headR * 1.25 + (p.hat !== 'none' ? headR * 0.8 : 0) + (p.horns !== 'none' ? headR * 0.6 : 0) + (p.antenna ? headR * 0.5 : 0);
    const wide = Math.max(bodyW + armW * 4 + 40, headR * 2.6, (p.wings !== 'none' ? bodyW + 260 : 0));
    const scale = Math.min((W * 0.92) / total, (W * 0.94) / wide);
    const lw = Math.max(pixel ? 1 : 0, p.outline * (pixel ? 0.25 : 1.15)) / (pixel ? 1 : 1) * (pixel ? 1 : 1);
    g.save(); g.translate(W / 2, W - W * 0.04); g.scale(scale, -scale);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const OUT = p.outlineColor;
    const stroke = (w) => { if (p.outline > 0) { g.lineWidth = (w || lw) / (pixel ? 1 : 1) * (pixel ? 96 / size * 4 : 1) / (pixel ? scale : 1) * (pixel ? 1 : 1); g.strokeStyle = OUT; g.stroke(); } };
    const LW = pixel ? 1.6 / scale : lw;
    const fillStroke = (fill, w) => { g.fillStyle = fill; g.fill(); if (p.outline > 0) { g.lineWidth = w != null ? w : LW; g.strokeStyle = OUT; g.stroke(); } };
    const ell = (x, y, rx, ry, rot) => { g.beginPath(); if (low) { const n = 7; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); } else g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); };
    const rr = (x, y, w, h, r) => { g.beginPath(); r = low ? 0 : Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); };
    const poly = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
    const shine = (x, y, rx, ry) => { if (st === 'complex' || st === 'human') { g.save(); g.globalAlpha = 0.22; g.fillStyle = '#fff'; ell(x - rx * 0.3, y + ry * 0.35, rx * 0.45, ry * 0.3); g.fill(); g.restore(); } if (low) { g.save(); g.globalAlpha = 0.14; g.fillStyle = '#000'; g.beginPath(); g.moveTo(x, y - ry); g.lineTo(x + rx, y); g.lineTo(x + rx * 0.4, y + ry); g.closePath(); g.fill(); g.restore(); } };
    const skin = col(p.skin), top = col(p.topColor), bot = col(p.bottomColor), acc = col(p.accent);
    const bodyCol = p.top === 'none' || sp === 'slime' || sp === 'ghost' ? skin : top;
    // ---- behind the body
    if (p.wings !== 'none') {
      const wc = p.wings === 'angel' ? '#ffffff' : p.wings === 'bug' ? 'rgba(190,240,255,0.75)' : col(p.accent);
      for (const s of [-1, 1]) {
        if (p.wings === 'bat') poly([[s * bodyW * 0.3, bodyTop - 20], [s * (bodyW * 0.5 + 120), bodyTop + 60], [s * (bodyW * 0.5 + 100), bodyTop - 10], [s * (bodyW * 0.5 + 70), bodyTop + 10], [s * (bodyW * 0.5 + 50), bodyTop - 40], [s * (bodyW * 0.5 + 20), bodyTop - 20]]);
        else ell(s * (bodyW * 0.5 + 60), bodyTop - 10, 75, p.wings === 'bug' ? 50 : 40, s * 0.5);
        fillStroke(wc);
      }
    }
    if (p.extra === 'cape') { poly([[-bodyW * 0.5, bodyTop], [bodyW * 0.5, bodyTop], [bodyW * 0.75, legH * 0.25], [-bodyW * 0.75, legH * 0.25]]); fillStroke(col(p.extraColor)); }
    if (p.tail !== 'none') {
      g.beginPath(); g.moveTo(bodyW * 0.3, legH + 20);
      const tl = p.tail === 'short' ? 40 : 110; g.quadraticCurveTo(bodyW * 0.5 + tl, legH - 10, bodyW * 0.5 + tl * 0.8, legH + tl * 0.7);
      g.lineWidth = p.tail === 'fluffy' ? 34 : 14; g.strokeStyle = OUT; g.stroke(); g.lineWidth = p.tail === 'fluffy' ? 34 - LW * 2 : 14 - LW * 1.4; g.strokeStyle = p.tail === 'fluffy' ? shade(skin, 0.2) : skin; g.stroke();
      if (p.tail === 'devil') { poly([[bodyW * 0.5 + tl * 0.8, legH + tl * 0.7 + 22], [bodyW * 0.5 + tl * 0.8 - 18, legH + tl * 0.7 - 4], [bodyW * 0.5 + tl * 0.8 + 18, legH + tl * 0.7 - 4]]); fillStroke(skin); }
    }
    if (p.hair === 'long' || p.hair === 'ponytail') { rr(-headR * 1.05, headY - headR * 1.6, headR * 2.1, headR * 1.9, headR * 0.5); fillStroke(col(p.hairColor)); }
    // ---- legs
    if (!noLegs) {
      for (const s of [-1, 1]) {
        const lx = s * Math.max(legW * 0.6, bodyW * 0.22);
        rr(lx - legW / 2, 0, legW, legH + 6, legW * 0.4); fillStroke(p.bottom === 'none' || p.bottom === 'shorts' || p.bottom === 'skirt' ? skin : bot);
        if (p.bottom === 'shorts') { rr(lx - legW / 2 - 2, legH * 0.55, legW + 4, legH * 0.45 + 6, 6); fillStroke(bot); }
        if (sp === 'skeleton') { g.beginPath(); g.moveTo(lx, 10); g.lineTo(lx, legH); g.lineWidth = 3; g.strokeStyle = '#bdbab0'; g.stroke(); }
        if (p.shoes !== 'none') { const sh = p.shoes === 'boots' ? 34 : 18; rr(lx - legW * 0.7 + (p.shoes === 'heels' ? 4 : 0), -4, legW * 1.4, sh, 8); fillStroke(col(p.shoeColor)); }
      }
    }
    if (p.bottom === 'skirt' && !noLegs) { poly([[-bodyW * 0.48, legH + 10], [bodyW * 0.48, legH + 10], [bodyW * 0.7, legH * 0.45], [-bodyW * 0.7, legH * 0.45]]); fillStroke(bot); }
    // ---- tentacles
    for (let i = 0; i < p.tentacles; i++) { const x = (i - (p.tentacles - 1) / 2) * (bodyW / Math.max(1, p.tentacles)) * 0.9; g.beginPath(); g.moveTo(x, legH + 10); g.bezierCurveTo(x - 20, legH - 40, x + 30, legH - 60, x + (i % 2 ? 20 : -20), Math.max(0, legH - 100)); g.lineWidth = 20; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 20 - LW * 1.4; g.strokeStyle = acc; g.stroke(); }
    // ---- body
    const bx = -bodyW / 2, by = legH - (noLegs ? 0 : 6);
    if (sp === 'ghost') { g.beginPath(); g.moveTo(bx, bodyTop); g.lineTo(bx - 10, by + 10); for (let i = 0; i <= 6; i++) g.quadraticCurveTo(bx - 10 + (bodyW + 20) * (i - 0.5) / 6, by - 18, bx - 10 + (bodyW + 20) * i / 6, by + 10); g.lineTo(-bx, bodyTop); g.closePath(); fillStroke(skin); }
    else if (sp === 'slime') { ell(0, (bodyTop + by) / 2, bodyW / 2, (bodyTop - by) / 2 + 10); fillStroke(skin); shine(0, (bodyTop + by) / 2, bodyW / 2, (bodyTop - by) / 2); }
    else {
      const bw2 = p.top === 'dress' ? bodyW * 1.25 : bodyW;
      if (p.top === 'dress') poly([[-bodyW / 2, bodyTop], [bodyW / 2, bodyTop], [bw2 / 2 + 10, by - 30], [-bw2 / 2 - 10, by - 30]]); else rr(bx, by, bodyW, bodyH + 6, 18 + p.fat * 30);
      fillStroke(bodyCol); shine(0, by + bodyH / 2, bodyW / 2, bodyH / 2);
      if (sp === 'skeleton' && p.top === 'none') for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-bodyW * 0.32, by + bodyH * (0.35 + i * 0.15)); g.lineTo(bodyW * 0.32, by + bodyH * (0.35 + i * 0.15)); g.lineWidth = 5; g.strokeStyle = '#bdbab0'; g.stroke(); }
      if (p.top === 'hoodie') { rr(-bodyW * 0.3, by + bodyH * 0.12, bodyW * 0.6, bodyH * 0.3, 10); fillStroke(shade(top, -0.12), LW * 0.6); }
      if (p.top === 'suit' || p.top === 'labcoat') { poly([[0, bodyTop], [-bodyW * 0.18, bodyTop], [0, by + bodyH * 0.45]]); fillStroke('#ffffff', LW * 0.6); poly([[0, bodyTop], [bodyW * 0.18, bodyTop], [0, by + bodyH * 0.45]]); fillStroke('#ffffff', LW * 0.6); }
      if (p.top === 'armor') { rr(bx + 10, by + bodyH * 0.45, bodyW - 20, bodyH * 0.45, 12); fillStroke(shade(top, 0.25), LW * 0.6); }
      if (p.top === 'uniform') { g.fillStyle = shade(top, -0.25); g.fillRect(bx, by + bodyH * 0.1, bodyW, 10); }
      if (p.top === 'tank') { g.fillStyle = skin; g.fillRect(bx + 6, bodyTop - 26, 22, 26); g.fillRect(-bx - 28, bodyTop - 26, 22, 26); }
      if (p.top === 'sweater') for (let i = 0; i < 3; i++) { g.fillStyle = shade(top, -0.15); g.fillRect(bx + 4, by + 14 + i * 22, bodyW - 8, 6); }
    }
    // ---- arms
    const armY = bodyTop - 10;
    const drawArm = (s, dy, len, c) => {
      const ax = s * (bodyW / 2 + armW * 0.35);
      rr(ax - armW / 2, armY - len - dy, armW, len, armW * 0.45); fillStroke(c);
      ell(ax, armY - len - dy, armW * 0.62, armW * 0.62); fillStroke(skin);
      if (p.claws) for (let k = -1; k <= 1; k++) { poly([[ax + k * armW * 0.35, armY - len - dy - armW * 0.4], [ax + k * armW * 0.35 - 5, armY - len - dy - armW * 0.4 - 4], [ax + k * armW * 0.35 + 1, armY - len - dy - armW * 0.4 - 22]]); fillStroke('#fffbe8', LW * 0.5); }
    };
    if (!noArms) {
      const sleeve = p.top === 'tank' || p.top === 'none' || sp === 'ghost' ? skin : top;
      for (const s of [-1, 1]) drawArm(s, 0, sp === 'ghost' ? armL * 0.5 : armL, sleeve);
      for (let i = 0; i < p.extraArms; i++) for (const s of [-1, 1]) drawArm(s * 1.12, 26 + i * 26, armL * 0.85, acc);
    }
    if (p.extra === 'backpack') { rr(-bodyW / 2 - 6, bodyTop - 50, 14, 46, 4); fillStroke(col(p.extraColor), LW * 0.6); rr(bodyW / 2 - 8, bodyTop - 50, 14, 46, 4); fillStroke(col(p.extraColor), LW * 0.6); }
    if (p.extra === 'tie') { poly([[0, bodyTop - 4], [-10, bodyTop - 16], [-6, by + bodyH * 0.3], [0, by + bodyH * 0.22], [6, by + bodyH * 0.3], [10, bodyTop - 16]]); fillStroke(col(p.extraColor), LW * 0.6); }
    if (p.extra === 'bowtie') { poly([[0, bodyTop - 10], [-22, bodyTop], [-22, bodyTop - 22]]); fillStroke(col(p.extraColor), LW * 0.6); poly([[0, bodyTop - 10], [22, bodyTop], [22, bodyTop - 22]]); fillStroke(col(p.extraColor), LW * 0.6); }
    if (p.extra === 'badge') { ell(-bodyW * 0.25, bodyTop - 34, 10, 10); fillStroke(col(p.extraColor), LW * 0.5); }
    if (p.extra === 'necklace') { g.beginPath(); g.arc(0, bodyTop + 6, bodyW * 0.28, Math.PI * 1.15, Math.PI * 1.85); g.lineWidth = 5; g.strokeStyle = col(p.extraColor); g.stroke(); ell(0, bodyTop - bodyW * 0.26, 8, 9); fillStroke(col(p.extraColor), LW * 0.5); }
    // ---- neck & head
    if (neckH > 6 && sp !== 'slime' && sp !== 'ghost') { rr(-headR * 0.25, bodyTop - 6, headR * 0.5, neckH + 10, 6); fillStroke(skin); }
    if (p.extra === 'scarf') { rr(-bodyW * 0.42, bodyTop - 14, bodyW * 0.84, 26, 12); fillStroke(col(p.extraColor)); rr(bodyW * 0.1, bodyTop - 70, 22, 60, 8); fillStroke(col(p.extraColor)); }
    const hx = cx, hy = sp === 'slime' ? (bodyTop + by) / 2 + 10 : headY;
    const hr = sp === 'slime' ? bodyW * 0.42 : headR;
    // ears behind head
    const ear = (s) => {
      const ex = hx + s * hr * 0.95, ey = hy + hr * 0.1, e = p.ears;
      if (e === 'round') { ell(ex, ey, hr * 0.22, hr * 0.28); fillStroke(skin); }
      else if (e === 'pointy' || e === 'elf') { poly([[ex - s * 6, ey + 18], [ex + s * hr * (e === 'elf' ? 0.65 : 0.35), ey + hr * (e === 'elf' ? 0.5 : 0.3)], [ex - s * 4, ey - 16]]); fillStroke(skin); }
      else if (e === 'cat') { poly([[hx + s * hr * 0.25, hy + hr * 0.8], [hx + s * hr * 0.75, hy + hr * 1.35], [hx + s * hr * 0.92, hy + hr * 0.45]]); fillStroke(skin); }
      else if (e === 'bunny') { ell(hx + s * hr * 0.4, hy + hr * 1.45, hr * 0.2, hr * 0.62, s * 0.15); fillStroke(skin); }
      else if (e === 'bat') { poly([[hx + s * hr * 0.3, hy + hr * 0.8], [hx + s * hr * 1.1, hy + hr * 1.5], [hx + s * hr * 0.95, hy + hr * 0.3]]); fillStroke(acc); }
      else if (e === 'dog') { ell(ex + s * 6, ey - hr * 0.25, hr * 0.22, hr * 0.48, s * 0.3); fillStroke(shade(skin, -0.25)); }
    };
    if (sp !== 'slime' && sp !== 'ghost') { ear(-1); ear(1); }
    if (sp !== 'slime') {
      const hs = p.headShape;
      if (sp === 'robot' || hs === 'square') { rr(hx - hr, hy - hr, hr * 2, hr * 2, hr * 0.25); }
      else if (hs === 'oval' || hs === 'tall') ell(hx, hy, hr * 0.85, hr * (hs === 'tall' ? 1.25 : 1.1));
      else if (hs === 'wide') ell(hx, hy, hr * 1.2, hr * 0.85);
      else if (hs === 'triangle') poly([[hx - hr * 1.05, hy + hr * 0.75], [hx + hr * 1.05, hy + hr * 0.75], [hx + hr * 0.4, hy - hr], [hx - hr * 0.4, hy - hr]]);
      else if (hs === 'blob') { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, r = hr * (1 + 0.08 * Math.sin(i * 2.7)); const px = hx + Math.cos(a) * r, py = hy + Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); }
      else if (hs === 'bean') ell(hx, hy + hr * 0.15, hr * 0.95, hr * 1.15);
      else ell(hx, hy, hr, hr);
      fillStroke(sp === 'ghost' ? skin : skin); shine(hx, hy, hr, hr);
    }
    // skin pattern
    if (p.pattern !== 'none') {
      g.save(); g.fillStyle = p.patternColor.length > 7 ? p.patternColor : rgb(hex(p.patternColor), 0.35); g.strokeStyle = p.patternColor.length > 7 ? p.patternColor : rgb(hex(p.patternColor), 0.5);
      const R = rng(7);
      if (p.pattern === 'spots' || p.pattern === 'freckles') for (let i = 0; i < (p.pattern === 'spots' ? 9 : 14); i++) { const a = R() * Math.PI * 2, d = R() * hr * 0.8; const fy = p.pattern === 'freckles' ? hy - hr * 0.15 + (R() - 0.5) * hr * 0.25 : hy + Math.sin(a) * d; const fx = p.pattern === 'freckles' ? hx + (R() < 0.5 ? -1 : 1) * hr * (0.25 + R() * 0.3) : hx + Math.cos(a) * d; ell(fx, fy, p.pattern === 'spots' ? 8 + R() * 10 : 3, p.pattern === 'spots' ? 8 + R() * 10 : 3); g.fill(); }
      if (p.pattern === 'stripes') for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(hx + i * hr * 0.35, hy + hr * 0.95); g.lineTo(hx + i * hr * 0.3 + 8, hy + hr * 0.45); g.lineWidth = 8; g.stroke(); }
      if (p.pattern === 'scales') for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(hx + i * 22 + (r % 2) * 11, hy + hr * 0.5 - r * 16, 10, Math.PI, 0, true); g.lineWidth = 3; g.stroke(); }
      if (p.pattern === 'patches') { ell(hx - hr * 0.45, hy + hr * 0.3, hr * 0.35, hr * 0.3); g.fill(); ell(hx + hr * 0.5, hy - hr * 0.4, hr * 0.25, hr * 0.2); g.fill(); }
      if (p.pattern === 'stitches') { g.beginPath(); g.moveTo(hx - hr * 0.7, hy + hr * 0.55); g.lineTo(hx + hr * 0.2, hy + hr * 0.75); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); for (let i = 0; i < 5; i++) { const t = i / 4, x = hx - hr * 0.7 + t * hr * 0.9, y = hy + hr * 0.55 + t * hr * 0.2; g.beginPath(); g.moveTo(x - 3, y - 7); g.lineTo(x + 3, y + 7); g.stroke(); } }
      g.restore();
    }
    // spikes
    if (p.spikes === 'head' || p.spikes === 'all') for (let i = -2; i <= 2; i++) { const a = Math.PI / 2 + i * 0.32, x = hx + Math.cos(a) * hr * 0.95, y = hy + Math.sin(a) * hr * 0.95; poly([[x - 12 * Math.sin(a), y + 12 * Math.cos(a) * -1], [x + Math.cos(a) * 34, y + Math.sin(a) * 34], [x + 12 * Math.sin(a), y - 12 * Math.cos(a) * -1]]); fillStroke(acc); }
    if (p.spikes === 'back' || p.spikes === 'all') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = by + bodyH * (0.3 + i * 0.25); poly([[s * bodyW / 2, y - 12], [s * (bodyW / 2 + 26), y + 6], [s * bodyW / 2, y + 14]]); fillStroke(acc); }
    // hair front
    const hc = col(p.hairColor), hairTop = hy + hr * (p.headShape === 'tall' ? 1.25 : 1);
    if (sp !== 'slime' && sp !== 'ghost' && p.hair !== 'bald') {
      const H2 = p.hair;
      if (H2 === 'short' || H2 === 'sidepart' || H2 === 'long' || H2 === 'ponytail' || H2 === 'bob') { g.beginPath(); g.ellipse(hx, hy + hr * 0.25, hr * 1.04, hr * 0.85, 0, Math.PI * 0.03, Math.PI * 0.97); if (H2 === 'sidepart') g.lineTo(hx - hr * 0.2, hy + hr * 0.45); g.closePath(); fillStroke(hc); if (H2 === 'bob') { rr(hx - hr * 1.08, hy - hr * 0.45, hr * 0.32, hr * 0.9, 10); fillStroke(hc); rr(hx + hr * 0.76, hy - hr * 0.45, hr * 0.32, hr * 0.9, 10); fillStroke(hc); } if (H2 === 'ponytail') { ell(hx + hr * 0.95, hy + hr * 0.2, hr * 0.25, hr * 0.5, -0.4); fillStroke(hc); } }
      else if (H2 === 'spiky' || H2 === 'messy') { const n = H2 === 'spiky' ? 7 : 9, pts = [[hx - hr, hy + hr * 0.35]]; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI - t * Math.PI; pts.push([hx + Math.cos(a) * hr * 1.05, hy + Math.sin(a) * hr * 0.9 + hr * 0.1]); if (i < n) pts.push([hx + Math.cos(a - Math.PI / n / 2) * hr * (H2 === 'spiky' ? 1.45 : 1.2), hy + Math.sin(a - Math.PI / n / 2) * hr * (H2 === 'spiky' ? 1.35 : 1.1) + hr * 0.1]); } pts.push([hx + hr, hy + hr * 0.35]); poly(pts); fillStroke(hc); }
      else if (H2 === 'afro' || H2 === 'curly') { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + i / 8 * 0.9); ell(hx + Math.cos(a) * hr * (H2 === 'afro' ? 1.05 : 0.9), hy + Math.sin(a) * hr * (H2 === 'afro' ? 1 : 0.85) + hr * 0.15, hr * (H2 === 'afro' ? 0.42 : 0.3), hr * (H2 === 'afro' ? 0.42 : 0.3)); fillStroke(hc, LW * 0.7); } }
      else if (H2 === 'mohawk') { poly([[hx - hr * 0.18, hy + hr * 0.85], [hx - hr * 0.1, hy + hr * 1.6], [hx + hr * 0.1, hy + hr * 1.6], [hx + hr * 0.18, hy + hr * 0.85]]); fillStroke(hc); }
      else if (H2 === 'buns') { for (const s of [-1, 1]) { ell(hx + s * hr * 0.7, hy + hr * 0.95, hr * 0.32, hr * 0.32); fillStroke(hc); } g.beginPath(); g.ellipse(hx, hy + hr * 0.25, hr * 1.02, hr * 0.82, 0, Math.PI * 0.05, Math.PI * 0.95); g.closePath(); fillStroke(hc); }
    }
    // horns & antennae
    if (p.horns !== 'none') for (const s of [-1, 1]) {
      const bxh = hx + s * hr * 0.55, byh = hairTop - hr * 0.15, hc2 = p.horns === 'unicorn' ? '#ffd166' : shade(acc, 0.35);
      if (p.horns === 'unicorn') { if (s > 0) { poly([[hx - 12, hairTop - 4], [hx, hairTop + hr * 0.9], [hx + 12, hairTop - 4]]); fillStroke(hc2); } continue; }
      if (p.horns === 'ram') { g.beginPath(); g.arc(bxh + s * 20, byh, 26, 0, Math.PI * 2); g.lineWidth = 16; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 10; g.strokeStyle = hc2; g.stroke(); continue; }
      if (p.horns === 'antlers') { g.beginPath(); g.moveTo(bxh, byh); g.lineTo(bxh + s * 30, byh + 60); g.moveTo(bxh + s * 14, byh + 28); g.lineTo(bxh + s * 44, byh + 36); g.moveTo(bxh + s * 24, byh + 48); g.lineTo(bxh + s * 14, byh + 76); g.lineWidth = 12; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#a1764a'; g.stroke(); continue; }
      const hl = p.horns === 'big' ? hr * 0.9 : hr * 0.45; poly([[bxh - 12, byh], [bxh + s * hl * 0.35, byh + hl], [bxh + 12, byh]]); fillStroke(hc2);
    }
    if (p.antenna) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * hr * 0.3, hairTop - 6); g.lineTo(hx + s * hr * 0.55, hairTop + hr * 0.6); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); ell(hx + s * hr * 0.55, hairTop + hr * 0.6, 10, 10); fillStroke(sp === 'robot' ? '#ff4f5a' : acc); }
    // hats
    const hatC = col(p.hatColor);
    if (p.hat === 'cap') { g.beginPath(); g.ellipse(hx, hy + hr * 0.45, hr * 1.02, hr * 0.62, 0, 0, Math.PI); g.closePath(); fillStroke(hatC); rr(hx - hr * 0.2, hy + hr * 0.38, hr * 1.35, hr * 0.16, 6); fillStroke(shade(hatC, -0.15)); }
    else if (p.hat === 'beanie') { g.beginPath(); g.ellipse(hx, hy + hr * 0.45, hr * 1.04, hr * 0.7, 0, 0, Math.PI); g.closePath(); fillStroke(hatC); rr(hx - hr * 1.05, hy + hr * 0.3, hr * 2.1, hr * 0.28, 8); fillStroke(shade(hatC, -0.15)); ell(hx, hy + hr * 1.18, hr * 0.16, hr * 0.16); fillStroke('#fff'); }
    else if (p.hat === 'tophat') { rr(hx - hr * 0.62, hairTop - 6, hr * 1.24, hr * 0.95, 4); fillStroke(hatC); rr(hx - hr * 0.95, hairTop - 10, hr * 1.9, 14, 6); fillStroke(hatC); }
    else if (p.hat === 'crown') { poly([[hx - hr * 0.6, hairTop - 8], [hx - hr * 0.6, hairTop + 34], [hx - hr * 0.3, hairTop + 16], [hx, hairTop + 40], [hx + hr * 0.3, hairTop + 16], [hx + hr * 0.6, hairTop + 34], [hx + hr * 0.6, hairTop - 8]]); fillStroke('#ffd166'); }
    else if (p.hat === 'party' || p.hat === 'witch') { poly([[hx - hr * (p.hat === 'witch' ? 0.55 : 0.4), hairTop - 8], [hx + (p.hat === 'witch' ? hr * 0.3 : 0), hairTop + hr * (p.hat === 'witch' ? 1.2 : 0.9)], [hx + hr * (p.hat === 'witch' ? 0.55 : 0.4), hairTop - 8]]); fillStroke(hatC); if (p.hat === 'witch') { rr(hx - hr * 1.1, hairTop - 14, hr * 2.2, 14, 6); fillStroke(hatC); } }
    else if (p.hat === 'cowboy') { rr(hx - hr * 1.3, hairTop - 14, hr * 2.6, 16, 8); fillStroke(hatC); rr(hx - hr * 0.6, hairTop - 4, hr * 1.2, hr * 0.55, 14); fillStroke(hatC); }
    else if (p.hat === 'headphones') { g.beginPath(); g.arc(hx, hy + 6, hr * 1.06, Math.PI * 0.05, Math.PI * 0.95); g.lineWidth = 10; g.strokeStyle = OUT; g.stroke(); for (const s of [-1, 1]) { rr(hx + s * hr * 1.02 - 12, hy - 18, 24, 40, 8); fillStroke(hatC); } }
    else if (p.hat === 'helmet') { g.beginPath(); g.ellipse(hx, hy + hr * 0.1, hr * 1.1, hr * 1.05, 0, 0, Math.PI); g.closePath(); fillStroke(hatC); rr(hx - hr * 0.08, hy - hr * 0.5, hr * 0.16, hr * 0.75, 4); fillStroke(shade(hatC, -0.2), LW * 0.6); }
    else if (p.hat === 'halo') { g.beginPath(); g.ellipse(hx, hairTop + 24, hr * 0.6, 12, 0, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = '#ffd166'; g.stroke(); }
    // ---- face
    const ex = { happy: 0, neutral: 0, angry: 1, scared: -1, crazy: 2, sleepy: 3, smug: 4 }[p.expression] || 0;
    const fy = sp === 'slime' ? hy + hr * 0.15 : hy + hr * 0.1;
    const n = +p.eyeCount || 2, er = hr * 0.18 * p.eyeSize * (human ? 0.7 : 1);
    const eyes = n === 1 ? [[0, 0, 1.4]] : n === 2 ? [[-1, 0, 1], [1, 0, 1]] : n === 3 ? [[-1, -0.1, 1], [1, -0.1, 1], [0, 0.85, 0.8]] : n === 4 ? [[-1.2, 0, 0.85], [1.2, 0, 0.85], [-0.45, 0.8, 0.7], [0.45, 0.8, 0.7]] : [[-1.3, 0, 0.7], [0, 0.15, 0.85], [1.3, 0, 0.7], [-0.7, 0.85, 0.55], [0.7, 0.85, 0.55], [0, -0.75, 0.5]];
    const gap = hr * 0.36 * p.eyeGap;
    const eyeC = col(p.eyeColor), glow = p.glow || p.eyeStyle === 'glowing';
    for (const [ix, iy, k] of eyes) {
      const x = hx + ix * gap, y = fy + iy * er * 1.2, r = er * k;
      const es = sp === 'robot' && p.eyeStyle === 'round' ? 'square' : p.eyeStyle;
      if (opts.blink || es === 'sleepy' || ex === 3) { g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y - r * 0.5, x + r, y); g.lineWidth = Math.max(4, LW); g.strokeStyle = OUT; g.stroke(); continue; }
      if (glow) { g.save(); g.shadowColor = eyeC; g.shadowBlur = 25; }
      if (es === 'hollow') { ell(x, y, r * 1.05, r * 1.25); fillStroke(horror ? '#0b0709' : '#16111a'); if (glow || horror) { ell(x, y - r * 0.1, r * 0.25, r * 0.25); g.fillStyle = glow ? eyeC : '#e63946'; g.fill(); } }
      else if (es === 'dot') { ell(x, y, r * 0.45, r * 0.55); g.fillStyle = OUT; g.fill(); }
      else if (es === 'button') { ell(x, y, r * 0.8, r * 0.8); fillStroke('#222'); for (const [a, b] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]]) { ell(x + a * r, y + b * r, r * 0.12, r * 0.12); g.fillStyle = '#ddd'; g.fill(); } }
      else if (es === 'spiral') { ell(x, y, r, r); fillStroke('#fff'); g.beginPath(); for (let t = 0; t < 14; t++) { const a = t * 0.9, rr2 = r * t / 15; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); }
      else if (es === 'square') { rr(x - r, y - r * 0.8, r * 2, r * 1.6, 3); fillStroke(glow ? eyeC : '#fff'); if (!glow) { g.fillStyle = OUT; g.fillRect(x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.6); } }
      else {
        ell(x, y, r, r * (es === 'anime' ? 1.35 : 1.12)); fillStroke(es === 'glowing' ? eyeC : '#ffffff');
        if (es !== 'glowing') {
          const pr = r * p.pupil * (ex === -1 ? 0.6 : 1), py = y - (ex === 2 ? r * 0.2 : 0) + (es === 'anime' ? -r * 0.1 : 0);
          if (es === 'cat') { ell(x, py, pr * 0.35, pr * 1.2); g.fillStyle = eyeC; g.fill(); }
          else { ell(x, py, pr, pr * (es === 'anime' ? 1.3 : 1)); g.fillStyle = eyeC; g.fill(); ell(x, py, pr * 0.55, pr * 0.55 * (es === 'anime' ? 1.3 : 1)); g.fillStyle = '#111'; g.fill(); }
          ell(x - pr * 0.35, py + pr * 0.4, pr * 0.28, pr * 0.28); g.fillStyle = '#fff'; g.fill();
          if (es === 'anime') { ell(x + pr * 0.3, py - pr * 0.4, pr * 0.15, pr * 0.15); g.fill(); }
        }
      }
      if (glow) g.restore();
      if (ex === 1 || ex === 4) { g.beginPath(); g.moveTo(x - r * 1.2, y + r * (ex === 1 ? 1.25 : 0.55)); g.lineTo(x + r * 1.2, y + r * (ex === 1 ? 0.6 : 0.55)); g.lineTo(x + r * 1.2, y + r * 1.6); g.lineTo(x - r * 1.2, y + r * 1.6); g.closePath(); g.fillStyle = skin; g.fill(); g.beginPath(); g.moveTo(x - r * 1.2, y + r * (ex === 1 ? 1.25 : 0.55)); g.lineTo(x + r * 1.2, y + r * (ex === 1 ? 0.6 : 0.55)); g.lineWidth = Math.max(3, LW * 0.8); g.strokeStyle = OUT; g.stroke(); }
    }
    if (horror && p.eyeStyle !== 'hollow') for (const [ix] of eyes.slice(0, 2)) { g.beginPath(); g.moveTo(hx + ix * gap, fy - er); g.lineTo(hx + ix * gap + 3, fy - er - 26); g.lineWidth = 4; g.strokeStyle = 'rgba(40,0,0,0.55)'; g.stroke(); }
    // eyebrows
    if (p.brows !== 'none' && sp !== 'robot' && sp !== 'slime' && sp !== 'skeleton') {
      const by2 = fy + er * 1.55 + 4, bt = p.brows === 'thick' ? 9 : 5, ang = p.brows === 'angry' || ex === 1 ? 0.35 : p.brows === 'sad' || ex === -1 ? -0.3 : p.brows === 'raised' ? -0.1 : 0;
      g.save(); g.lineWidth = bt; g.strokeStyle = sp === 'human' || sp === 'zombie' ? shade(hc, -0.2) : OUT;
      if (p.brows === 'unibrow') { g.beginPath(); g.moveTo(hx - gap - er, by2); g.quadraticCurveTo(hx, by2 - 8, hx + gap + er, by2); g.stroke(); }
      else for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * (gap - er * 0.9), by2 - s * 0 + (p.brows === 'raised' ? 8 : 0) - ang * 12); g.lineTo(hx + s * (gap + er * 0.9), by2 + ang * 12 + (p.brows === 'raised' ? 8 : 0)); g.stroke(); }
      g.restore();
    }
    // glasses
    if (p.glasses !== 'none' && n === 2) {
      g.save(); g.lineWidth = 5; g.strokeStyle = OUT;
      for (const s of [-1, 1]) {
        const x = hx + s * gap, rad = er * 1.45;
        if (p.glasses === 'monocle' && s < 0) continue;
        if (p.glasses === 'eyepatch') { if (s > 0) continue; ell(x, fy, rad, rad * 0.9); g.fillStyle = '#111'; g.fill(); g.beginPath(); g.moveTo(hx - hr, fy + hr * 0.5); g.lineTo(hx + hr, fy - hr * 0.1); g.stroke(); continue; }
        if (p.glasses === 'square' || p.glasses === 'sunglasses') { rr(x - rad, fy - rad * 0.8, rad * 2, rad * 1.6, 6); if (p.glasses === 'sunglasses') { g.fillStyle = '#111'; g.fill(); } g.stroke(); }
        else if (p.glasses === 'goggles') { ell(x, fy, rad, rad); g.fillStyle = 'rgba(160,220,255,0.45)'; g.fill(); g.lineWidth = 9; g.stroke(); g.lineWidth = 5; }
        else { ell(x, fy, rad, rad); g.stroke(); }
      }
      if (p.glasses !== 'monocle' && p.glasses !== 'eyepatch') { g.beginPath(); g.moveTo(hx - gap + er * 1.45, fy); g.lineTo(hx + gap - er * 1.45, fy); g.stroke(); }
      g.restore();
    }
    // nose
    const ny = fy - er * 1.1 - 4;
    if (sp !== 'slime' && sp !== 'robot') {
      const nz = p.nose;
      if (nz === 'dot') { ell(hx, ny, 5, 4); g.fillStyle = shade(skin, -0.35); g.fill(); }
      else if (nz === 'button' || nz === 'big') { ell(hx, ny, nz === 'big' ? 20 : 10, nz === 'big' ? 20 : 8); fillStroke(nz === 'big' && p.makeup === 'clown' ? '#e63946' : shade(skin, -0.12), LW * 0.7); }
      else if (nz === 'long') { poly([[hx - 7, ny + 12], [hx + 30, ny - 10], [hx + 6, ny - 6]]); fillStroke(shade(skin, -0.1), LW * 0.7); }
      else if (nz === 'pig') { ell(hx, ny, 16, 12); fillStroke(shade(skin, 0.15), LW * 0.7); ell(hx - 5, ny, 3, 4); g.fillStyle = OUT; g.fill(); ell(hx + 5, ny, 3, 4); g.fill(); }
      else if (nz === 'beak') { poly([[hx - 14, ny + 6], [hx, ny - 22], [hx + 14, ny + 6]]); fillStroke('#ffb347', LW * 0.7); }
      else if (nz === 'triangle') { poly([[hx - 8, ny - 6], [hx, ny + 8], [hx + 8, ny - 6]]); fillStroke(sp === 'skeleton' ? '#2b2024' : shade(skin, -0.2), LW * 0.6); }
    }
    // mouth
    const mw = hr * 0.32 * p.mouthSize * (human ? 0.8 : 1), my = ny - 16 - mw * 0.25, open = opts.mouthOpen || 0;
    let ms = p.mouth; if (open && (ms === 'smile' || ms === 'flat' || ms === 'frown' || ms === 'smirk' || ms === 'cat')) ms = 'open';
    const teethRow = (x0, x1, yTop, h2, down) => {
      const t = p.teeth, tc = t === 'gold' ? '#ffd166' : p.teethColor, w = x1 - x0;
      if (t === 'none') return;
      g.save(); g.fillStyle = tc; g.strokeStyle = OUT; g.lineWidth = Math.max(2, LW * 0.45);
      if (t === 'flat' || t === 'braces' || t === 'gap' || t === 'missing' || t === 'gold') { const cnt = 6; for (let i = 0; i < cnt; i++) { if (t === 'gap' && i === 3) continue; if (t === 'missing' && (i === 1 || i === 4)) continue; const tx = x0 + i * w / cnt; g.beginPath(); g.rect(tx + 1, down ? yTop - h2 : yTop, w / cnt - 2, h2); g.fill(); g.stroke(); } if (t === 'braces') { g.beginPath(); g.moveTo(x0, yTop + (down ? -h2 / 2 : h2 / 2)); g.lineTo(x1, yTop + (down ? -h2 / 2 : h2 / 2)); g.strokeStyle = '#b0b7c3'; g.lineWidth = 4; g.stroke(); } }
      else if (t === 'buck') { const cw = w * 0.16; for (const s of [-1, 1]) { g.beginPath(); g.rect((x0 + x1) / 2 + (s < 0 ? -cw : 0), yTop - h2 * 1.6, cw, h2 * 1.6); g.fill(); g.stroke(); } }
      else if (t === 'fangs') { for (const s of [0.18, 0.82]) { const fx = x0 + w * s; g.beginPath(); g.moveTo(fx - 9, yTop); g.lineTo(fx, yTop - h2 * 2); g.lineTo(fx + 9, yTop); g.closePath(); g.fill(); g.stroke(); } }
      else { const cnt = t === 'jagged' ? 7 : 9, R2 = rng(3); for (let i = 0; i < cnt; i++) { const tx = x0 + (i + 0.5) * w / cnt, hh = h2 * (t === 'jagged' ? 0.7 + R2() * 0.9 : 1.15); g.beginPath(); g.moveTo(tx - w / cnt / 2, yTop); g.lineTo(tx, down ? yTop - hh : yTop + hh); g.lineTo(tx + w / cnt / 2, yTop); g.closePath(); g.fill(); g.stroke(); } }
      g.restore();
    };
    g.save();
    if (p.makeup === 'clown') { ell(hx, my, mw * 1.25, mw * 0.55); g.fillStyle = '#fff'; g.fill(); }
    if (ms === 'smile' || ms === 'cat') { g.beginPath(); if (ms === 'cat') { g.moveTo(hx - mw * 0.6, my + 4); g.quadraticCurveTo(hx - mw * 0.3, my - 10, hx, my + 2); g.quadraticCurveTo(hx + mw * 0.3, my - 10, hx + mw * 0.6, my + 4); } else { g.moveTo(hx - mw, my + 6); g.quadraticCurveTo(hx, my - mw * 0.6 - (ex === 0 ? 8 : 0), hx + mw, my + 6); } g.lineWidth = Math.max(5, LW); g.strokeStyle = p.makeup === 'lipstick' ? '#d62828' : OUT; g.stroke(); }
    else if (ms === 'frown') { g.beginPath(); g.moveTo(hx - mw * 0.8, my - 6); g.quadraticCurveTo(hx, my + mw * 0.45, hx + mw * 0.8, my - 6); g.lineWidth = Math.max(5, LW); g.strokeStyle = OUT; g.stroke(); }
    else if (ms === 'flat' || ms === 'smirk') { g.beginPath(); g.moveTo(hx - mw * 0.7, my); g.lineTo(hx + mw * 0.7, my + (ms === 'smirk' ? 9 : 0)); g.lineWidth = Math.max(5, LW); g.strokeStyle = OUT; g.stroke(); }
    else if (ms === 'zigzag') { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(hx - mw + i * mw / 3, my + (i % 2 ? 8 : -6)); g.lineWidth = Math.max(5, LW); g.strokeStyle = OUT; g.stroke(); }
    else {
      const big = ms === 'huge' || ms === 'grin', mh = ms === 'o' ? mw * 0.8 : big ? mw * (ms === 'huge' ? 0.85 : 0.55) * (1 + open * 0.4) : mw * (0.55 + open * 0.3), mww = ms === 'o' ? mw * 0.6 : big ? mw * (ms === 'huge' ? 1.35 : 1.15) : mw * 0.85;
      g.beginPath(); if (ms === 'o') g.ellipse(hx, my, mww, mh / 1.3, 0, 0, Math.PI * 2); else { g.moveTo(hx - mww, my + mh * 0.15); g.quadraticCurveTo(hx, my - mh * 1.6, hx + mww, my + mh * 0.15); g.quadraticCurveTo(hx, my + mh * 0.5, hx - mww, my + mh * 0.15); g.closePath(); }
      g.fillStyle = '#3a0f19'; g.fill(); g.save(); g.clip();
      if (p.tongue || open) { ell(hx, my - mh * 0.75, mww * 0.5, mh * 0.45); g.fillStyle = '#ff6b8b'; g.fill(); }
      teethRow(hx - mww, hx + mww, my + mh * 0.25, Math.max(8, mh * 0.32), true);
      if (big && (p.teeth === 'sharp' || p.teeth === 'jagged' || p.teeth === 'flat')) teethRow(hx - mww * 0.85, hx + mww * 0.85, my - mh * 0.95, Math.max(6, mh * 0.25), false);
      g.restore();
      g.lineWidth = Math.max(5, LW); g.strokeStyle = OUT; g.stroke();
    }
    if ((ms === 'smile' || ms === 'flat') && (p.teeth === 'buck' || p.teeth === 'fangs')) teethRow(hx - mw * 0.7, hx + mw * 0.7, my + (ms === 'smile' ? -mw * 0.25 : 0), 10, true);
    if (p.tongue && !open && (ms === 'smile' || ms === 'flat' || ms === 'frown')) { ell(hx + mw * 0.2, my - 14, 11, 15); fillStroke('#ff6b8b', LW * 0.6); }
    if (p.drool) { g.beginPath(); g.moveTo(hx + mw * 0.5, my - 4); g.quadraticCurveTo(hx + mw * 0.55, my - 30, hx + mw * 0.48, my - 38); g.lineWidth = 6; g.strokeStyle = 'rgba(180,230,255,0.85)'; g.stroke(); }
    g.restore();
    // facial hair
    const fhc = col(p.hairColor);
    if (p.facialHair === 'mustache') { for (const s of [-1, 1]) { ell(hx + s * mw * 0.45, my + 12, mw * 0.5, 9, s * -0.25); fillStroke(fhc, LW * 0.6); } }
    else if (p.facialHair === 'beard' || p.facialHair === 'wizard') { g.beginPath(); g.moveTo(hx - hr * 0.78, fy - 4); g.quadraticCurveTo(hx - hr * 0.6, my - (p.facialHair === 'wizard' ? hr * 1.6 : hr * 0.55), hx, my - (p.facialHair === 'wizard' ? hr * 1.9 : hr * 0.7)); g.quadraticCurveTo(hx + hr * 0.6, my - (p.facialHair === 'wizard' ? hr * 1.6 : hr * 0.55), hx + hr * 0.78, fy - 4); g.lineTo(hx + mw, my - 4); g.quadraticCurveTo(hx, my - 20, hx - mw, my - 4); g.closePath(); fillStroke(fhc); }
    else if (p.facialHair === 'goatee') { poly([[hx - 12, my - 10], [hx + 12, my - 10], [hx, my - 40]]); fillStroke(fhc, LW * 0.6); }
    else if (p.facialHair === 'stubble') { g.save(); g.fillStyle = rgb(hex(fhc), 0.5); const R = rng(11); for (let i = 0; i < 60; i++) { const a = Math.PI * (1.1 + R() * 0.8), d = hr * (0.6 + R() * 0.35); g.fillRect(hx + Math.cos(a) * d, fy + Math.sin(a) * d * 0.9 - 6, 2.5, 2.5); } g.restore(); }
    // blush, scars, makeup
    if (p.blush) for (const s of [-1, 1]) { ell(hx + s * hr * 0.55, fy - er * 1.4, hr * 0.17, hr * 0.1); g.fillStyle = 'rgba(255,105,140,0.45)'; g.fill(); }
    if (p.makeup === 'warpaint') { g.fillStyle = 'rgba(230,57,70,0.8)'; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.fillRect(hx + s * hr * 0.45 - 18, fy - er * 1.6 - i * 12, 36, 6); }
    if (p.makeup === 'eyeliner') for (const [ix] of eyes.slice(0, 2)) { g.beginPath(); g.moveTo(hx + ix * gap - er, fy + er * 0.6); g.quadraticCurveTo(hx + ix * gap, fy + er * 1.25, hx + ix * gap + er * 1.4 * Math.sign(ix || 1), fy + er * 1.1); g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke(); }
    if (p.scar !== 'none') { g.save(); g.strokeStyle = p.scar === 'bandage' ? '#f1e3c8' : '#8e3b46'; g.lineWidth = p.scar === 'bandage' ? 14 : 5; g.beginPath(); if (p.scar === 'eye') { g.moveTo(hx + gap - 6, fy + er * 2.2); g.lineTo(hx + gap + 10, fy - er * 2.2); } else { g.moveTo(hx - hr * 0.7, fy - er * 0.6); g.lineTo(hx - hr * 0.3, fy - er * 2.2); } g.stroke(); if (p.scar === 'stitched') { for (let i = 0; i < 4; i++) { const t = i / 3, x = hx - hr * 0.7 + t * hr * 0.4, y = fy - er * 0.6 - t * er * 1.6; g.beginPath(); g.moveTo(x - 8, y - 2); g.lineTo(x + 8, y + 2); g.lineWidth = 3; g.stroke(); } } g.restore(); }
    g.restore();
    if (pixel) { const ctx = canvas.getContext('2d'); canvas.width = size; canvas.height = size; ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, size, size); ctx.drawImage(cv, 0, 0, size, size); }
    return canvas;
  };
  /** "capsule" art style: a simple rounded capsule person (like the students in Schoolyard Scramble) */
  function drawCapsule(g, W, p, opts) {
    const body = p.top === 'none' ? p.skin : p.topColor, OUT = p.outlineColor, lw = Math.max(0, p.outline) * W / 300;
    const hgt = Math.min(1.5, Math.max(0.6, p.height)), bw = W * (0.3 + p.fat * 0.12), bh = W * 0.62 * hgt / 1.15;
    const x0 = W / 2 - bw / 2, y1 = W * 0.95, y0 = y1 - bh, r = bw / 2;
    const cap = (x, y, w, h, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad); g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
    const paint = (fill) => { g.fillStyle = fill; g.fill(); if (lw > 0) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); } };
    if (p.extra === 'backpack') { cap(x0 - bw * 0.12, y0 + bh * 0.3, bw * 0.2, bh * 0.35, bw * 0.06); paint(p.extraColor); }
    cap(x0, y0, bw, bh, r); paint(body);
    g.save(); cap(x0, y0, bw, bh, r); g.clip(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x0 + bw * 0.12, y0, bw * 0.16, bh); g.restore();
    if (p.hair !== 'bald' && p.hat === 'none') { g.beginPath(); g.ellipse(W / 2, y0 + r * 0.55, bw * 0.47, r * 0.55, 0, Math.PI, 0); paint(p.hairColor); }
    const ey = y0 + r * 1.05, gap = bw * 0.2 * (p.eyeGap || 1), er = bw * 0.1 * p.eyeSize, blink = opts && opts.blink, glow = p.glow || p.eyeStyle === 'glowing';
    for (const s of [-1, 1]) {
      g.beginPath(); if (blink) g.ellipse(W / 2 + s * gap, ey, er, er * 0.18, 0, 0, Math.PI * 2); else g.ellipse(W / 2 + s * gap, ey, er, er * 1.2, 0, 0, Math.PI * 2); paint(glow ? p.eyeColor : '#ffffff');
      if (!blink && !glow) { g.beginPath(); g.arc(W / 2 + s * gap, ey + er * 0.25, er * 0.5 * (p.pupil || 1), 0, Math.PI * 2); g.fillStyle = p.eyeColor; g.fill(); }
    }
    if (p.glasses !== 'none' && p.glasses !== 'eyepatch') { g.lineWidth = Math.max(2, lw); g.strokeStyle = '#1b1b1b'; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * gap, ey, er * 1.5, 0, Math.PI * 2); if (p.glasses === 'sunglasses') { g.fillStyle = '#111'; g.fill(); } g.stroke(); } }
    const my = ey + er * 2.4, mw = bw * 0.16 * p.mouthSize;
    g.beginPath(); g.lineWidth = Math.max(2, lw * 0.8); g.strokeStyle = OUT;
    if (opts && opts.mouthOpen) { g.ellipse(W / 2, my, mw * 0.6, mw * 0.5, 0, 0, Math.PI * 2); g.fillStyle = '#5a1f2a'; g.fill(); g.stroke(); }
    else if (p.mouth === 'frown') { g.arc(W / 2, my + mw, mw, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else if (p.mouth === 'flat') { g.moveTo(W / 2 - mw * 0.7, my); g.lineTo(W / 2 + mw * 0.7, my); g.stroke(); }
    else { g.arc(W / 2, my - mw * 0.4, mw, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    if (p.hat === 'cap' || p.hat === 'beanie' || p.hat === 'helmet') { g.beginPath(); g.ellipse(W / 2, y0 + r * 0.5, bw * 0.5, r * 0.5, 0, Math.PI, 0); paint(p.hatColor); if (p.hat === 'cap') { cap(W / 2 - bw * 0.05, y0 + r * 0.42, bw * 0.62, bw * 0.08, bw * 0.03); paint(p.hatColor); } }
    else if (p.hat !== 'none') { cap(W / 2 - bw * 0.3, y0 - bw * 0.35, bw * 0.6, bw * 0.4, bw * 0.06); paint(p.hatColor); }
    if (p.extra === 'tie') { cap(W / 2 - bw * 0.05, my + er * 1.5, bw * 0.1, bh * 0.28, bw * 0.03); paint(p.extraColor); }
    if (p.extra === 'scarf') { cap(x0 + bw * 0.02, my + er * 1.2, bw * 0.96, bw * 0.12, bw * 0.05); paint(p.extraColor); }
  }
  MK.toDataURL = function (params, size, opts) { const c = document.createElement('canvas'); c.width = c.height = size || 512; MK.draw(c, params, Object.assign({ size: size || 512 }, opts || {})); return c.toDataURL('image/png'); };
  /** Sprite sheet: frame 0 = mouth closed, 1 = mouth open, 2 = blink. */
  MK.sheet = function (params, size) { size = size || 256; const c = document.createElement('canvas'); c.width = size * 3; c.height = size; const g = c.getContext('2d'); [{}, { mouthOpen: 1 }, { blink: true }].forEach((o, i) => { const f = document.createElement('canvas'); f.width = f.height = size; MK.draw(f, params, Object.assign({ size }, o)); g.drawImage(f, i * size, 0); }); return c.toDataURL('image/png'); };

  // ------------------------------------------------------------ 3D
  /** Builds scene objects (the same kind the Library makes) with a Character Rig. */
  MK.objects = function (params, opts) {
    const p = MK.normalize(params); opts = opts || {};
    const Lib = Fizz.Library, b = Lib.builder(), M = Lib.M;
    const st = p.style, low = st === 'lowpoly' || st === 'pixel' || p.species === 'robot', horror = st === 'horror' || p.species === 'zombie';
    const mat = (shape, color, extra) => { const m = M(shape, horror ? grayish(color, 0.4) : color, extra); if (st === 'complex' || st === 'human') m.style = 'standard'; return m; };
    const round = low ? 'cube' : 'sphere';
    const age = { child: 0.75, teen: 0.9, adult: 1, old: 0.95 }[p.age] || 1;
    const h = (p.height || 1) * age, chibi = st === 'chibi';
    const sp = p.species, noLegs = sp === 'ghost' || sp === 'slime';
    if (st === 'capsule') return capsule3D(p, opts, b, M, h);
    const comps = [Lib.COL({ shape: 'capsule', size: [0.8, 2 * h, 0.8] })];
    if (opts.physics !== false) comps.push(Lib.RB({ mass: 3, friction: 0, bounciness: 0, freezeRotation: [true, true, true] }));
    comps.push(Object.assign({ type: 'Rig' }, Lib.HUMAN, { idle: p.idle || 'idle' }));
    const r = b.add(opts.name || 'Character', comps, { position: [0, h, 0] });
    r.tag = opts.tag || '';
    r.makerParams = JSON.parse(JSON.stringify(p));
    const P = (name, shape, color, pos, scale, parent, extra) => b.add(name, [mat(shape, color, extra)], { position: pos, scale }, parent || r);
    const foot = -h, bw = 0.5 + p.fat * 0.45 + p.muscle * 0.15;
    const legH = noLegs ? 0.05 : 0.78 * h * p.legLen * (chibi ? 0.6 : 1), bodyH = (sp === 'slime' ? 1.2 : 0.78) * h * (chibi ? 0.75 : 1);
    const pants = p.bottom === 'none' ? p.skin : p.bottomColor, shirt = p.top === 'none' || sp === 'slime' || sp === 'ghost' ? p.skin : p.topColor;
    P('Leg L', 'cube', pants, [-0.17 * bw / 0.6, foot + legH / 2, 0], [0.26 * bw / 0.6, Math.max(0.05, legH), 0.3]);
    P('Leg R', 'cube', pants, [0.17 * bw / 0.6, foot + legH / 2, 0], [0.26 * bw / 0.6, Math.max(0.05, legH), 0.3]);
    if (p.shoes !== 'none' && !noLegs) { P('Shoe L', 'cube', p.shoeColor, [-0.17 * bw / 0.6, foot + 0.06, 0.04], [0.29, p.shoes === 'boots' ? 0.24 : 0.12, 0.38]); P('Shoe R', 'cube', p.shoeColor, [0.17 * bw / 0.6, foot + 0.06, 0.04], [0.29, p.shoes === 'boots' ? 0.24 : 0.12, 0.38]); }
    const by = foot + legH + bodyH / 2;
    const body = P('Body', sp === 'slime' || sp === 'ghost' ? round : 'cube', shirt, [0, by, 0], [bw * (sp === 'slime' ? 1.6 : 1), bodyH, 0.42 + p.fat * 0.3]);
    const armLen = p.armLen * 0.72 * h * (chibi ? 0.7 : 1);
    const sleeve = p.top === 'tank' || p.top === 'none' ? p.skin : shirt;
    if (sp !== 'slime') {
      P('Arm L', 'cube', sleeve, [-(bw / 2 + 0.12), by + bodyH / 2 - armLen / 2, 0], [0.2 + p.muscle * 0.08, armLen, 0.24]);
      P('Arm R', 'cube', sleeve, [bw / 2 + 0.12, by + bodyH / 2 - armLen / 2, 0], [0.2 + p.muscle * 0.08, armLen, 0.24]);
      for (let i = 0; i < p.extraArms; i++) { P('Extra Arm L' + i, 'cube', p.accent, [-(bw / 2 + 0.16), by - 0.1 - i * 0.18, 0.1], [0.16, armLen * 0.8, 0.18]); P('Extra Arm R' + i, 'cube', p.accent, [bw / 2 + 0.16, by - 0.1 - i * 0.18, 0.1], [0.16, armLen * 0.8, 0.18]); }
    }
    const hs = 0.5 * p.headSize * (chibi ? 1.5 : st === 'human' ? 0.82 : 1) * (sp === 'alien' ? 1.2 : 1);
    const headShape = sp === 'robot' || p.headShape === 'square' ? 'cube' : p.headShape === 'tall' || p.headShape === 'bean' ? 'capsule' : round;
    const headParent = sp === 'slime' ? body : r;
    const head = sp === 'slime' ? b.add('Head', [], { position: [0, 0.1, 0] }, body) : P('Head', headShape, p.skin, [0, by + bodyH / 2 + hs / 2 + 0.03 + p.neck * 0.12, 0], [hs * (p.headShape === 'wide' ? 1.25 : 1), hs * (p.headShape === 'tall' ? 1.3 : 0.98), hs * 0.92], headParent);
    const fz = sp === 'slime' ? 0.48 : 0.5;
    const n = +p.eyeCount || 2, es = 0.17 * p.eyeSize * (st === 'human' ? 0.7 : 1);
    const eyeColor = p.eyeStyle === 'hollow' ? '#120d12' : p.eyeStyle === 'glowing' || p.glow ? p.eyeColor : '#ffffff';
    const eyeExtra = p.glow || p.eyeStyle === 'glowing' ? { style: 'glow' } : null;
    const spots = n === 1 ? [[0, 0.1]] : n === 2 ? [[-0.22, 0.08], [0.22, 0.08]] : n === 3 ? [[-0.24, 0.05], [0.24, 0.05], [0, 0.3]] : n === 4 ? [[-0.28, 0.05], [0.28, 0.05], [-0.12, 0.3], [0.12, 0.3]] : [[-0.3, 0.02], [0, 0.08], [0.3, 0.02], [-0.16, 0.3], [0.16, 0.3], [0, -0.1]];
    spots.forEach(([x, y], i) => {
      const e = b.add(i === 0 ? 'Eye L' : i === 1 ? 'Eye R' : 'Eye ' + (i + 1), [mat(p.eyeStyle === 'square' ? 'cube' : 'sphere', eyeColor, eyeExtra)], { position: [x * p.eyeGap, y, fz], scale: [es, es * 1.25, 0.08] }, head);
      if (p.eyeStyle !== 'hollow' && p.eyeStyle !== 'glowing' && !p.glow && p.eyeStyle !== 'dot') b.add('Pupil', [mat('sphere', p.eyeColor)], { position: [0, -0.05, 0.6], scale: [p.pupil, p.pupil, 0.5] }, e);
    });
    const mw = 0.36 * p.mouthSize, big = p.mouth === 'huge' || p.mouth === 'grin' || p.mouth === 'open';
    const mouth = b.add('Mouth', [mat('cube', big ? '#3a0f19' : '#5a2a2a')], { position: [0, -0.24, fz], scale: [mw, big ? 0.2 * p.mouthSize : 0.1, 0.05] }, head);
    if (p.teeth !== 'none' && big) { const cnt = 5; for (let i = 0; i < cnt; i++) b.add('Tooth', [mat(p.teeth === 'sharp' || p.teeth === 'jagged' || p.teeth === 'fangs' ? 'cone' : 'cube', p.teeth === 'gold' ? '#ffd166' : p.teethColor)], { position: [-0.4 + i * 0.2, 0.3, 0.6], scale: [0.14, 0.45, 0.4], rotation: [180, 0, 0] }, mouth); }
    if (p.nose !== 'none' && sp !== 'slime' && sp !== 'robot') P('Nose', p.nose === 'long' ? 'cone' : 'sphere', p.nose === 'big' && p.makeup === 'clown' ? '#e63946' : shade(p.skin, -0.1), [0, -0.08, 0.53], [p.nose === 'big' ? 0.2 : 0.1, p.nose === 'big' ? 0.2 : 0.1, p.nose === 'long' ? 0.3 : 0.1], head, null);
    const hair = p.hairColor;
    if (p.hair !== 'bald' && sp !== 'slime' && sp !== 'ghost') {
      if (p.hair === 'afro' || p.hair === 'curly') P('Hair', round, hair, [0, 0.28, -0.05], [1.35, 0.95, 1.3], head);
      else if (p.hair === 'spiky' || p.hair === 'mohawk') { for (let i = -1; i <= 1; i++) P('Spike', 'cone', hair, [i * (p.hair === 'mohawk' ? 0 : 0.25), 0.62, i * (p.hair === 'mohawk' ? 0.25 : 0)], [0.25, 0.4, 0.25], head); P('Hair', 'cube', hair, [0, 0.44, -0.02], [1.06, 0.22, 1.08], head); }
      else { P('Hair', 'cube', hair, [0, 0.44, -0.02], [1.08, 0.26, 1.1], head); if (p.hair === 'long' || p.hair === 'ponytail' || p.hair === 'bob') P('Hair Back', 'cube', hair, [0, p.hair === 'bob' ? 0 : -0.1, -0.5], [1.08, p.hair === 'bob' ? 0.6 : 0.9, 0.18], head); if (p.hair === 'buns') { P('Bun', 'sphere', hair, [-0.4, 0.55, 0], [0.3, 0.3, 0.3], head); P('Bun', 'sphere', hair, [0.4, 0.55, 0], [0.3, 0.3, 0.3], head); } }
    }
    if (p.facialHair === 'beard' || p.facialHair === 'wizard') P('Beard', 'cube', hair, [0, p.facialHair === 'wizard' ? -0.55 : -0.38, 0.4], [0.8, p.facialHair === 'wizard' ? 0.8 : 0.35, 0.3], head);
    if (p.facialHair === 'mustache') P('Mustache', 'cube', hair, [0, -0.17, 0.52], [0.45, 0.08, 0.06], head);
    if (p.glasses !== 'none' && p.glasses !== 'eyepatch') P('Glasses', 'cube', p.glasses === 'sunglasses' ? '#111111' : '#1b1b1b', [0, 0.08, 0.53], [0.86, p.glasses === 'sunglasses' ? 0.2 : 0.07, 0.04], head);
    if (p.glasses === 'eyepatch') P('Eyepatch', 'cube', '#111111', [-0.22, 0.08, 0.54], [0.26, 0.26, 0.04], head);
    if (p.ears !== 'none' && p.ears !== 'round' && sp !== 'slime') for (const s of [-1, 1]) P('Ear', 'cone', p.ears === 'bat' ? p.accent : p.skin, p.ears === 'cat' || p.ears === 'bunny' || p.ears === 'bat' ? [s * 0.3, 0.62, 0] : [s * 0.55, 0.05, 0], p.ears === 'bunny' ? [0.16, 0.7, 0.1] : [0.22, 0.35, 0.12], head);
    if (p.horns !== 'none') { if (p.horns === 'unicorn') P('Horn', 'cone', '#ffd166', [0, 0.7, 0.2], [0.12, 0.5, 0.12], head); else for (const s of [-1, 1]) P('Horn', 'cone', shade(p.accent, 0.35), [s * 0.3, 0.62, 0], p.horns === 'big' ? [0.16, 0.6, 0.16] : [0.12, 0.3, 0.12], head); }
    if (p.antenna) for (const s of [-1, 1]) { P('Antenna', 'cylinder', '#333333', [s * 0.2, 0.7, 0], [0.04, 0.4, 0.04], head); P('Antenna Ball', 'sphere', p.species === 'robot' ? '#ff4f5a' : p.accent, [s * 0.2, 0.92, 0], [0.12, 0.12, 0.12], head); }
    if (p.hat === 'cap' || p.hat === 'beanie' || p.hat === 'helmet') P('Hat', p.hat === 'helmet' ? round : 'cylinder', p.hatColor, [0, 0.52, 0.02], [1.12, p.hat === 'helmet' ? 0.7 : 0.25, 1.14], head);
    if (p.hat === 'tophat') { P('Hat', 'cylinder', p.hatColor, [0, 0.85, 0], [0.7, 0.6, 0.7], head); P('Hat Brim', 'cylinder', p.hatColor, [0, 0.55, 0], [1.1, 0.05, 1.1], head); }
    if (p.hat === 'party' || p.hat === 'witch') P('Hat', 'cone', p.hatColor, [0, 0.9, 0], [p.hat === 'witch' ? 0.9 : 0.5, 0.8, p.hat === 'witch' ? 0.9 : 0.5], head);
    if (p.hat === 'crown') P('Crown', 'cylinder', '#ffd166', [0, 0.62, 0], [0.75, 0.25, 0.75], head);
    if (p.hat === 'halo') P('Halo', 'torus', '#ffd166', [0, 0.85, 0], [0.5, 0.5, 0.5], head, { style: 'glow' });
    if (p.extra === 'backpack') P('Backpack', 'cube', p.extraColor, [0, -0.05, -0.75], [0.8, 0.8, 0.5], body);
    if (p.extra === 'cape') P('Cape', 'cube', p.extraColor, [0, -0.1, -0.6], [1.1, 1.1, 0.06], body);
    if (p.extra === 'tie') P('Tie', 'cube', p.extraColor, [0, 0.1, 0.52], [0.14, 0.7, 0.04], body);
    if (p.extra === 'scarf') P('Scarf', 'cube', p.extraColor, [0, 0.48, 0.05], [1.05, 0.14, 1.1], body);
    if (p.tail !== 'none') P('Tail', p.tail === 'fluffy' ? 'sphere' : 'cylinder', p.tail === 'fluffy' ? shade(p.skin, 0.2) : p.skin, [0, -0.35, -0.6], p.tail === 'fluffy' ? [0.4, 0.4, 0.4] : [0.1, p.tail === 'short' ? 0.3 : 0.8, 0.1], body, null);
    if (p.wings !== 'none') for (const s of [-1, 1]) P('Wing', 'cube', p.wings === 'angel' ? '#ffffff' : p.wings === 'bug' ? '#bfefff' : p.accent, [s * 0.75, 0.25, -0.55], [1.1, 0.7, 0.04], body);
    for (let i = 0; i < p.tentacles; i++) P('Tentacle', 'cylinder', p.accent, [(i - (p.tentacles - 1) / 2) * 0.25, -0.75, 0], [0.12, 0.6, 0.12], body);
    if (p.spikes !== 'none') for (let i = 0; i < 3; i++) P('Spike', 'cone', p.accent, [0, 0.35 - i * 0.3, -0.6], [0.18, 0.3, 0.18], body);
    if (opts.as === 'player') { r.components = r.components.filter(c => c.type !== 'Rigidbody' && c.type !== 'Collider'); r.components.unshift(Fizz.makeComponent('PlayerController', { view: 'third' })); r.tag = 'Player'; r.name = opts.name || 'Player'; }
    else if (opts.as === 'monster') { r.components.push(Fizz.makeComponent('AIBrain')); r.tag = 'Enemy'; }
    else if (opts.as === 'npc') r.components.push(Fizz.makeComponent('Talker', { lines: 'Hi! I\'m ' + (opts.name || 'a new face') + '.\nNice to meet you!' }));
    else if (opts.as === 'wander') r.components.push(Fizz.makeComponent('AIBrain', { start: 'Wander', states: [{ name: 'Wander', action: 'wander', target: '', speed: 1.4, anim: 'auto', text: '', rules: [] }] }));
    return b.list;
  };
  /** "capsule" art style in 3D: one capsule body with eyes (like the Schoolyard Scramble students and janitor) */
  function capsule3D(p, opts, b, M, h) {
    const Lib = Fizz.Library, w = 0.8 + p.fat * 0.3, body = p.top === 'none' ? p.skin : p.topColor;
    const comps = [Lib.COL({ shape: 'capsule', size: [w, 2 * h, w] })];
    if (opts.physics !== false) comps.push(Lib.RB({ mass: 3, friction: 0, bounciness: 0, freezeRotation: [true, true, true] }));
    comps.push(Object.assign({ type: 'Rig' }, Lib.HUMAN, { idle: p.idle || 'idle' }));
    const r = b.add(opts.name || 'Character', comps, { position: [0, h, 0] });
    r.tag = opts.tag || '';
    r.makerParams = JSON.parse(JSON.stringify(p));
    // parts are children of the scaled capsule, so positions are in "capsule units" (the capsule is 1 wide, 2 tall)
    const bod = b.add('Body', [M('capsule', body, { style: 'toon' })], { position: [0, 0, 0], scale: [w, h, w] }, r);
    const P = (name, shape, color, pos, scale, extra) => b.add(name, [M(shape, color, extra || { style: 'toon' })], { position: pos, scale }, bod);
    b.add('Head', [], { position: [0, 0.5, 0] }, bod);
    const glow = p.glow || p.eyeStyle === 'glowing', es = 0.2 * p.eyeSize, gap = 0.2 * (p.eyeGap || 1);
    for (const [s, n] of [[-1, 'Eye L'], [1, 'Eye R']]) {
      const e = P(n, 'sphere', glow ? p.eyeColor : '#ffffff', [s * gap, 0.55, 0.43], [es, es * 1.1, 0.12], glow ? { style: 'glow' } : null);
      if (!glow) b.add('Pupil', [M('sphere', p.eyeColor)], { position: [0, -0.1, 0.45], scale: [0.5 * (p.pupil || 1), 0.5 * (p.pupil || 1), 0.4] }, e);
    }
    if (p.mouth !== 'flat') P('Mouth', 'cube', '#5a2a2a', [0, 0.3, 0.47], [0.22 * p.mouthSize, p.mouth === 'open' || p.mouth === 'huge' || p.mouth === 'o' ? 0.1 : 0.04, 0.04]);
    if (p.hair !== 'bald' && p.hat === 'none') P('Hair', 'sphere', p.hairColor, [0, 0.78, -0.02], [1.02, 0.42, 1.02]);
    if (p.hat === 'cap' || p.hat === 'beanie' || p.hat === 'helmet') { P('Cap', 'sphere', p.hatColor, [0, 0.8, 0], [1.04, 0.45, 1.04]); if (p.hat === 'cap') P('Cap Brim', 'cube', p.hatColor, [0, 0.82, 0.4], [0.72, 0.05, 0.4]); }
    else if (p.hat === 'tophat') { P('Hat', 'cylinder', p.hatColor, [0, 1.15, 0], [0.6, 0.45, 0.6]); P('Hat Brim', 'cylinder', p.hatColor, [0, 0.93, 0], [0.95, 0.04, 0.95]); }
    else if (p.hat === 'party' || p.hat === 'witch') P('Hat', 'cone', p.hatColor, [0, 1.2, 0], [0.5, 0.6, 0.5]);
    else if (p.hat === 'crown') P('Crown', 'cylinder', '#ffd166', [0, 1.0, 0], [0.6, 0.2, 0.6]);
    else if (p.hat === 'halo') P('Halo', 'torus', '#ffd166', [0, 1.25, 0], [0.45, 0.45, 0.45], { style: 'glow' });
    if (p.glasses !== 'none' && p.glasses !== 'eyepatch') P('Glasses', 'cube', p.glasses === 'sunglasses' ? '#111111' : '#1b1b1b', [0, 0.56, 0.5], [0.72, p.glasses === 'sunglasses' ? 0.18 : 0.05, 0.04]);
    if (p.extra === 'backpack') P('Backpack', 'cube', p.extraColor, [0, 0.1, -0.5], [0.75, 0.75, 0.35]);
    if (p.extra === 'tie') P('Tie', 'cube', p.extraColor, [0, -0.05, 0.49], [0.12, 0.5, 0.04]);
    if (p.extra === 'scarf') P('Scarf', 'cylinder', p.extraColor, [0, 0.12, 0], [1.06, 0.12, 1.06]);
    if (p.extra === 'cape') P('Cape', 'cube', p.extraColor, [0, -0.1, -0.5], [0.95, 1.2, 0.05]);
    if (opts.as === 'player') { r.components = r.components.filter(c => c.type !== 'Rigidbody' && c.type !== 'Collider'); r.components.unshift(Fizz.makeComponent('PlayerController', { view: 'third' })); r.tag = 'Player'; r.name = opts.name || 'Player'; }
    else if (opts.as === 'monster') { r.components.push(Fizz.makeComponent('AIBrain')); r.tag = 'Enemy'; }
    else if (opts.as === 'npc') r.components.push(Fizz.makeComponent('Talker', { lines: 'Hi! I\'m ' + (opts.name || 'a new face') + '.\nNice to meet you!' }));
    else if (opts.as === 'wander') r.components.push(Fizz.makeComponent('AIBrain', { start: 'Wander', states: [{ name: 'Wander', action: 'wander', target: '', speed: 1.4, anim: 'auto', text: '', rules: [] }] }));
    return b.list;
  }
  MK.describe = p => { p = MK.normalize(p); return `${p.style} ${p.species}${p.horns !== 'none' ? ' with horns' : ''}`; };
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'maker', fn: FizzMakerModule });
FizzMakerModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
