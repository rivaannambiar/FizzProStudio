/* Builds "Totally Legit Academy" (Parts 1 + 2) as a Fizz project. Original characters, story and art. */
window.buildTLA = function () {
  const Fizz = window.Fizz, U = Fizz.Util, MK = Fizz.Maker, Lib = Fizz.Library;
  const C = (t, o) => Fizz.makeComponent(t, o || {});
  const p = { fizz: 1, id: U.id('p'), name: 'Totally Legit Academy', created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {},
    game: { theme: { font: 'Fredoka', titleFont: 'Luckiest Guy', accent: '#ff4f7a', panel: '#1a1024', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: 'Paused (it\'s fine, school can wait)', key: 'p', restart: true, settings: true, saves: true }, save: { enabled: true, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true, crawl: true, flashlight: true, buttons: '' }, fps: false } };
  let S = null;
  const scene = (name, set) => { S = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), set || {}), objects: [] }; p.scenes.push(S); if (!p.startScene) p.startScene = S.id; return S; };
  const script = (name, code) => { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; };
  const scr = sc => ({ type: 'Script', script: sc.id, vars: {} });
  const M = (shape, color, o) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'standard' }, o || {});
  const obj = (name, comps, pos, extra) => { const o = Object.assign(Fizz.newObject(name, comps, Object.assign({ position: pos || [0, 0, 0] }, (extra && extra.t) || {})), extra && extra.o || {}); S.objects.push(o); return o; };
  // box(name, pos, scale, color, {pattern, style, rot, solid, comps, parent, hidden, tiling, opacity, shape, tex})
  const box = (name, pos, scale, color, o) => {
    o = o || {};
    const comps = [M(o.shape || 'cube', color, { pattern: o.pattern || 'none', style: o.style || 'standard', tiling: o.tiling || 1, opacity: o.opacity === undefined ? 1 : o.opacity, texture: o.tex || null })];
    if (o.solid !== false) comps.push({ type: 'Collider', isTrigger: !!o.trigger });
    if (o.comps) comps.push(...o.comps);
    const ob = Fizz.newObject(name, comps, { position: pos, scale, rotation: o.rot || [0, 0, 0] });
    if (o.parent) ob.parent = o.parent.id; if (o.hidden) ob.active = false; if (o.tag) ob.tag = o.tag;
    S.objects.push(ob); return ob;
  };
  const T = 0.25;
  // a wall along X (at z) or Z (at x) with door gaps [{at, w, h}]
  const wallX = (name, z, x0, x1, h, col, gaps, pat) => { let x = x0; for (const g of (gaps || []).sort((a, b) => a.at - b.at)) { const a = g.at - g.w / 2, b = g.at + g.w / 2; if (a > x + 0.02) box(name, [(x + a) / 2, h / 2, z], [a - x, h, T], col, { pattern: pat }); box(name + ' top', [g.at, (g.h + h) / 2, z], [g.w, h - g.h, T], col, { pattern: pat }); x = b; } if (x1 > x + 0.02) box(name, [(x + x1) / 2, h / 2, z], [x1 - x, h, T], col, { pattern: pat }); };
  const wallZ = (name, x, z0, z1, h, col, gaps, pat) => { let z = z0; for (const g of (gaps || []).sort((a, b) => a.at - b.at)) { const a = g.at - g.w / 2, b = g.at + g.w / 2; if (a > z + 0.02) box(name, [x, h / 2, (z + a) / 2], [T, h, a - z], col, { pattern: pat }); box(name + ' top', [x, (g.h + h) / 2, g.at], [T, h - g.h, g.w], col, { pattern: pat }); z = b; } if (z1 > z + 0.02) box(name, [x, h / 2, (z + z1) / 2], [T, h, z1 - z], col, { pattern: pat }); };
  const sign = (name, text, pos, rotY, w, h, style) => box(name, pos, [w, h, 0.08], '#1b1b22', { rot: [0, rotY, 0], solid: false, comps: [C('TV', { style: style || 'modern', glitch: 0, glow: false, power: 'on', subtitles: false, shows: [{ name: 'sign', when: 'start', value: '', kind: 'text', text, picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] })] });
  const light = (name, pos, color, b, range, flicker, parent) => { const l = Fizz.newObject(name, [{ type: 'Light', kind: 'point', color, brightness: b, range, shadows: false, flicker: flicker || 'none' }], { position: pos }); if (parent) l.parent = parent.id; S.objects.push(l); return l; };
  const candle = (name, pos) => { const c = box(name, pos, [0.08, 0.28, 0.08], '#fbf1e3', { solid: false }); const f = Fizz.newObject(name + 'Flame', [{ type: 'Light', kind: 'point', color: '#ffb35a', brightness: 0.35, range: 4, shadows: false, flicker: 'candle' }, { type: 'Fire', size: 0.1, smoke: false, light: false }], { position: [0, 0.65, 0] }); f.parent = c.id; S.objects.push(f); return f; };
  const camShot = (name, pos, rot) => obj(name, [{ type: 'Camera', main: false, fov: 60 }], pos, { t: { rotation: rot || [0, 0, 0] } });
  const place = (list, at, rotY, name) => { for (const o of list) { if (!o.parent) { const q = o.transform.position; o.transform.position = [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; if (rotY !== undefined) o.transform.rotation = [0, rotY, 0]; if (name) o.name = name; } S.objects.push(o); } return list[0]; };
  const prefab = id => Lib.prefab(id);
  const person = (params, name, at, rotY, as, extra) => { const list = MK.objects(params, { name, as: as || 'npc' }); const r = list[0]; r.name = name; if (extra && extra.hidden) r.active = false; if (extra && extra.ghost) list.forEach(o => o.components.forEach(c => { if (c.type === 'MeshRenderer') { c.opacity = 0.6; c.style = 'glow'; } })); if (extra && extra.static) r.components = r.components.filter(c => !['Rigidbody', 'Talker', 'AIBrain'].includes(c.type)); return place(list, at, rotY); };
  const fp = (pos, rotY, extra) => obj('Player', [M('capsule', '#ff4f7a', { style: 'toon' }), C('PlayerController', Object.assign({ view: 'first', walkSpeed: 4, runSpeed: 7.5, jumpHeight: 1, flashlight: 'toggle', crawlSpeed: 2 }, extra || {})), C('Inventory', { slots: 6 })], pos, { t: { rotation: [0, rotY, 0] }, o: { tag: 'Player' } });
  const ui = (name, text, anchor, ox, oy, size, extra) => obj(name, [Object.assign({ type: 'UIText', text, anchor, offsetX: ox, offsetY: oy, fontSize: size || 24, color: '#ffffff', font: 'bubbly', background: true }, extra || {})]);
  const say = (speaker, text, extra) => Object.assign({ type: 'say', speaker, text, seconds: 0 }, extra || {});
  const cam = (camera, target, move, seconds, extra) => Object.assign({ type: 'camera', move: move || 'cut', camera, target: target || '', seconds: seconds || 0 }, extra || {});
  const cut = (name, steps, then, thenValue) => p.cutscenes.push({ id: U.id('c'), name, bars: true, skippable: true, then: then || 'continue', thenValue: thenValue || '', blendBack: 0.8, steps });
  const dlg = (name, nodes) => p.dialogues.push({ id: U.id('d'), name, nodes });
  const node = (id, speaker, text, extra) => Object.assign({ id, speaker, text, color: '', sound: '', anim: '', next: '', action: 'none', actionValue: '', choices: [] }, extra || {});
  const choice = (text, go, extra) => Object.assign({ text, goto: go, need: 'none', needValue: '', action: 'none', actionValue: '', showLocked: false }, extra || {});
  const tex = (name, draw, w, h) => { const c = document.createElement('canvas'); c.width = w || 512; c.height = h || 512; draw(c.getContext('2d'), c.width, c.height); const a = { id: U.id('a'), name, type: 'texture', format: 'png', data: c.toDataURL('image/png'), size: 0, meta: { scale: 1 } }; a.size = a.data.length; p.assets.push(a); return a.id; };
  const wrap = (g, text, x, y, maxW, lh) => { for (const para of text.split('\n')) { let line = ''; for (const w of para.split(' ')) { const t2 = line ? line + ' ' + w : w; if (g.measureText(t2).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t2; } g.fillText(line, x, y); y += lh; } return y; };

  /* ------------------------------ characters (all original) ------------------------------ */
  const DOTTIE = { style: 'cartoon', species: 'human', age: 'old', height: 0.95, fat: 0.45, skin: '#f1c27d', hair: 'buns', hairColor: '#b38cff', glasses: 'goggles', top: 'sweater', topColor: '#ff70a6', bottom: 'skirt', bottomColor: '#3a86ff', shoes: 'sneakers', shoeColor: '#ffd166', extra: 'scarf', extraColor: '#ffd166', expression: 'happy', mouth: 'grin', brows: 'raised', blush: true };
  const PICKLES = { style: 'cartoon', species: 'human', age: 'adult', height: 1.1, fat: 0.6, skin: '#ffe0bd', headShape: 'bean', hair: 'bald', facialHair: 'mustache', hairColor: '#2b1a12', glasses: 'monocle', top: 'suit', topColor: '#2f5a3a', extra: 'bowtie', extraColor: '#7ed957', expression: 'smug', mouth: 'smirk', brows: 'raised', hat: 'tophat', hatColor: '#2f5a3a' };
  const HUSH = { style: 'horror', species: 'monster', skin: '#b9a7d6', height: 1.55, fat: 0.05, headShape: 'tall', headSize: 1.2, neck: 0.9, armLen: 1.6, legLen: 1.3, posture: 'hunched', eyeStyle: 'hollow', eyeSize: 1.5, mouth: 'huge', mouthSize: 2.1, teeth: 'jagged', expression: 'crazy', hair: 'long', hairColor: '#1b1b1b', top: 'dress', topColor: '#3d2b56', bottom: 'none', shoes: 'heels', shoeColor: '#1b1b1b', claws: true, brows: 'none' };
  const HUSH_SMILE = Object.assign({}, HUSH, { style: 'cartoon', mouth: 'smile', teeth: 'none', expression: 'happy', eyeStyle: 'round', mouthSize: 1, blush: true });
  const MELODY = { style: 'cartoon', species: 'human', age: 'adult', height: 1.05, skin: '#ffe0bd', hair: 'long', hairColor: '#e6be8a', top: 'dress', topColor: '#b38cff', bottom: 'none', shoes: 'heels', shoeColor: '#ffffff', expression: 'happy', mouth: 'smile', glasses: 'round', hat: 'halo', hatColor: '#ffd166' };
  const RUMBLE = { style: 'horror', species: 'monster', skin: '#ff8c42', height: 1.5, fat: 0.7, muscle: 1, headShape: 'square', headSize: 0.9, eyeCount: '2', eyeStyle: 'glowing', eyeColor: '#ffd166', eyeSize: 0.8, brows: 'angry', mouth: 'zigzag', mouthSize: 1.6, teeth: 'sharp', expression: 'angry', hair: 'mohawk', hairColor: '#e63946', hat: 'headphones', hatColor: '#e63946', top: 'tank', topColor: '#e63946', bottom: 'shorts', bottomColor: '#212121', extra: 'necklace', extraColor: '#c0c0c0', horns: 'small' };
  const RAY = { style: 'cartoon', species: 'human', age: 'adult', height: 1.15, muscle: 0.8, skin: '#c68642', hair: 'short', hairColor: '#1b1b1b', facialHair: 'beard', hat: 'cap', hatColor: '#e63946', top: 'hoodie', topColor: '#e63946', bottom: 'pants', bottomColor: '#212121', extra: 'necklace', extraColor: '#c0c0c0', expression: 'happy', mouth: 'grin' };
  const GOALIE = { style: 'robot', species: 'robot', skin: '#9aa5b1', headShape: 'square', eyeStyle: 'square', eyeColor: '#26c6da', mouth: 'flat', top: 'none', bottom: 'none', shoes: 'none', antenna: true, hat: 'cap', hatColor: '#3a86ff' };

  /* ------------------------------ pictures ------------------------------ */
  const siteTex = tex('Sketchy website', (g, W, H) => {
    g.fillStyle = '#dfe1e5'; g.fillRect(0, 0, W, 60);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(90, 12, W - 120, 36, 18); g.fill();
    g.fillStyle = '#d93025'; g.font = 'bold 20px sans-serif'; g.fillText('⚠ Not secure', 104, 38);
    g.fillStyle = '#333'; g.font = '20px sans-serif'; g.fillText('totally-legit-academy.biz.xyz.co/ENROLL_NOW!!!', 240, 38);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(22 + i * 22, 30, 8, 0, 7); g.fill(); });
    const bg = g.createLinearGradient(0, 60, 0, H); bg.addColorStop(0, '#ff00cc'); bg.addColorStop(1, '#3300ff'); g.fillStyle = bg; g.fillRect(0, 60, W, H - 60);
    g.fillStyle = '#ffff00'; g.font = 'bold 54px Impact, sans-serif'; g.textAlign = 'center'; g.fillText('TOTALLY LEGIT ACADEMY', W / 2, 140);
    g.fillStyle = '#fff'; g.font = 'bold 28px Comic Sans MS, sans-serif'; g.fillText('100% REAL SCHOOL!!! ENROLL TODAY!!!', W / 2, 185);
    g.fillText('★★★★★ "Best school ever" - Totally Legit Academy', W / 2, 225);
    const ad = (x, y, w, h, c, t1, t2) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.fillStyle = '#000'; g.font = 'bold 22px sans-serif'; g.fillText(t1, x + w / 2, y + h / 2 - 4); g.font = '16px sans-serif'; g.fillText(t2, x + w / 2, y + h / 2 + 20); };
    ad(30, 260, 300, 120, '#00ff66', 'DOWNLOAD MORE HOMEWORK', 'click here (safe!!)');
    ad(W - 330, 260, 300, 120, '#ffcc00', 'YOU ARE VISITOR #999,999!', 'claim your free bus');
    ad(30, 400, 300, 110, '#00e5ff', 'FREE PIZZA FRIDAYS*', '*pizza not included');
    ad(W - 330, 400, 300, 110, '#ff6b6b', 'TEACHERS HATE THIS!', 'one weird trick');
    g.fillStyle = '#ff0'; g.fillRect(W / 2 - 150, 300, 300, 160); g.fillStyle = '#000'; g.font = 'bold 30px sans-serif'; g.fillText('ENROLL NOW!', W / 2, 360);
    g.font = '18px sans-serif'; g.fillText('No refunds. No questions.', W / 2, 395); g.fillText('No escape*', W / 2, 425); g.font = '12px sans-serif'; g.fillText('*from fun', W / 2, 445);
    g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText('© 1997 Totally Legit Academy · Headmaster H. Pickles · Not a trap', W / 2, H - 20);
  }, 1024, 640);
  const reportTex = tex('Lost lever report', (g, W, H) => {
    g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#b0122b'; g.font = 'bold 30px Courier New, monospace'; g.textAlign = 'center';
    g.fillText('LOST PROPERTY REPORT', W / 2, 60); g.font = '18px Courier New, monospace'; g.fillStyle = '#222'; g.textAlign = 'left';
    wrap(g, 'ITEM: The Wonderfully Handy Lever\n\nStudents kept pulling it to open the Perfectly Normal Wall and skip music class. Headmaster Pickles has locked it in the LEVER LOCKBOX.\n\nThe lockbox has a 3-number dial. The Headmaster forgot the code, so he built the Pickles-O-Matic Memory Machine to remember it for him.', 40, 110, W - 80, 26);
    g.fillStyle = '#b0122b'; g.font = 'bold 40px Courier New'; g.save(); g.translate(W - 150, H - 70); g.rotate(-0.25); g.strokeStyle = '#b0122b'; g.lineWidth = 4; g.strokeRect(-110, -40, 220, 60); g.fillText('DENIED', -85, 5); g.restore();
  });
  const pageTex = tex('Song page', (g, W, H) => {
    g.fillStyle = '#f7efd9'; g.fillRect(0, 0, W, H); g.strokeStyle = '#222'; g.lineWidth = 2;
    for (let s = 0; s < 5; s++) for (let l = 0; l < 5; l++) { const y = 90 + s * 85 + l * 10; g.beginPath(); g.moveTo(30, y); g.lineTo(W - 30, y); g.stroke(); }
    g.fillStyle = '#222'; for (let i = 0; i < 40; i++) { const s = i % 5, x = 60 + (i * 47) % (W - 100), y = 90 + s * 85 + ((i * 7) % 5) * 10; g.beginPath(); g.ellipse(x, y, 7, 5, -0.4, 0, 7); g.fill(); g.fillRect(x + 6, y - 32, 2, 32); }
    g.font = 'italic bold 30px Georgia'; g.textAlign = 'center'; g.fillText('The Hushabye Song', W / 2, 50);
  });
  const scribbleTex = tex('Wall scribbles', (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(150,0,10,0.92)'; g.font = 'bold 120px Creepster, Impact, sans-serif'; g.textAlign = 'center';
    g.save(); g.translate(W / 2, 180); g.rotate(-0.06); g.fillText('SHHHHHH', 0, 0); g.restore();
    g.font = 'bold 56px Creepster, Impact'; g.fillText('QUIET IN MY CLASS', W / 2, 300); g.fillText('WHERE IS MY SONG', W / 2, 380);
    for (let i = 0; i < 26; i++) { const x = 40 + Math.random() * (W - 80); g.fillRect(x, 190 + Math.random() * 40, 5, 40 + Math.random() * 120); }
  }, 1024, 512);
  const plaqueTex = tex('Wall plaque', (g, W, H) => { g.fillStyle = '#c9a227'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6b4f10'; g.lineWidth = 12; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#3a2a06'; g.textAlign = 'center'; g.font = 'bold 40px Georgia'; g.fillText('THE PERFECTLY', W / 2, 80); g.fillText('NORMAL WALL', W / 2, 130); g.font = 'italic 24px Georgia'; g.fillText('(nothing behind it. please ignore.)', W / 2, 185); }, 512, 220);
  const socketTex = tex('Lever socket sign', (g, W, H) => { g.fillStyle = '#222'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.font = 'bold 34px sans-serif'; g.fillText('WONDERFULLY HANDY', W / 2, 60); g.fillText('LEVER GOES HERE', W / 2, 105); g.font = '22px sans-serif'; g.fillStyle = '#fff'; g.fillText('(it is missing. obviously.)', W / 2, 150); }, 512, 180);

  /* ================================================================
   * Scene 1: Great-Aunt Dottie's kitchen
   * ================================================================ */
  scene('Kitchen', { sky: 'day', fog: false, ambient: 0.85 });
  const kitchenGo = script('Kitchen', `# Plays the opening, then off to school.
when start
    playMusic "happy", 0.35
end
`);
  obj('Kitchen Game', [scr(kitchenGo)]);
  box('Floor', [0, -0.1, 0], [10, 0.2, 10], '#e8dcc8', { pattern: 'checker', tiling: 5 });
  box('Ceiling', [0, 3.1, 0], [10, 0.2, 10], '#fff8ee', { solid: false });
  wallX('Wall', -5, -5, 5, 3, '#ffd6a5', [], 'stripes'); wallX('Wall', 5, -5, 5, 3, '#ffd6a5', [{ at: 0, w: 2.4, h: 2.4 }], 'stripes');
  wallZ('Wall', -5, -5, 5, 3, '#ffd6a5', [], 'stripes'); wallZ('Wall', 5, -5, 5, 3, '#ffd6a5', [], 'stripes');
  box('Window', [0, 1.6, 5], [2.4, 1.6, 0.05], '#bfe6ff', { style: 'glass', opacity: 0.4 });
  box('Counter', [-3.6, 0.45, 2], [1.6, 0.9, 5.6], '#8d6e63', { pattern: 'wood' }); box('Counter Top', [-3.6, 0.93, 2], [1.7, 0.08, 5.7], '#f8f8f8', { pattern: 'marble' });
  box('Fridge', [-3.8, 1.1, -3.6], [1.2, 2.2, 1.1], '#e9f5ff', { style: 'shiny' }); box('Fridge Handle', [-3.15, 1.4, -3.6], [0.06, 0.6, 0.06], '#9aa5b1', { style: 'metal', solid: false });
  box('Stove', [-3.6, 0.95, 0.6], [1.4, 0.05, 1.2], '#212121'); for (const [x, z] of [[-3.9, 0.3], [-3.3, 0.3], [-3.9, 0.9], [-3.3, 0.9]]) box('Burner', [x, 0.99, z], [0.32, 0.02, 0.32], '#555', { shape: 'cylinder', solid: false });
  box('Kettle', [-3.6, 1.12, 0.6], [0.35, 0.3, 0.35], '#ff4f5a', { shape: 'sphere', style: 'shiny', solid: false });
  box('Table', [0, 0.75, 0], [2.4, 0.1, 1.4], '#c58b4e', { pattern: 'planks' }); for (const [x, z] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]]) box('Table Leg', [x, 0.36, z], [0.1, 0.72, 0.1], '#8d5a2b');
  box('Cat Clock', [3, 2.2, -4.85], [0.6, 0.6, 0.05], '#212121', { shape: 'cylinder', rot: [90, 0, 0], solid: false });
  box('Plant Pot', [3.8, 0.3, 3.8], [0.6, 0.6, 0.6], '#c2703d', { shape: 'cylinder' }); box('Plant', [3.8, 0.95, 3.8], [0.9, 0.9, 0.9], '#43a047', { shape: 'sphere', solid: false });
  box('Rug', [0, 0.01, 0], [4, 0.02, 3], '#b38cff', { pattern: 'plaid', solid: false });
  const lap = obj('Laptop', [], [0, 0.8, 0.25]);
  box('Laptop Base', [0, 0.02, 0], [0.9, 0.04, 0.6], '#3a3a46', { style: 'metal', parent: lap, solid: false });
  box('Laptop Screen', [0, 0.32, 0.3], [0.9, 0.6, 0.04], '#111', { parent: lap, solid: false, rot: [-15, 0, 0], comps: [C('TV', { style: 'modern', glitch: 0.05, glow: true, power: 'on', subtitles: false, shows: [{ name: 'site', when: 'start', value: '', kind: 'picture', text: '', picture: siteTex, video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] })] });
  person(DOTTIE, 'Great-Aunt Dottie', [0, 0, 1.6], 180, 'npc', { static: true });
  light('Kitchen Light', [0, 2.8, 0], '#fff1dc', 1.1, 12);
  fp([0, 1, -1.6], 0);
  camShot('Shot Table', [2.4, 2.1, -2.6]); camShot('Shot Dottie', [0.4, 1.55, -0.6]); camShot('Shot Screen', [0, 1.25, -0.55]); camShot('Shot Wide', [3.6, 2.6, -3.8]);
  dlg('Kitchen Talk', [
    node('a', 'Great-Aunt Dottie', 'Isn\'t it GORGEOUS? Totally Legit Academy! It opened yesterday!', { choices: [choice('Aunt Dottie... it says NOT SECURE.', 'b'), choice('Why is there an ad for "Download More Homework"?', 'b2')] }),
    node('b', 'Great-Aunt Dottie', 'Not secure? Nonsense, dearie. It has five stars! From itself!', { next: 'c' }),
    node('b2', 'Great-Aunt Dottie', 'Homework is good for you! The more the merrier! They\'re giving it away for FREE!', { next: 'c' }),
    node('c', 'You', '', { choices: [choice('I\'m not going.', 'd'), choice('Absolutely not. No way.', 'd')] }),
    node('d', 'Great-Aunt Dottie', 'Too late! I already signed you up. Paid with my coupon book! Grab your bag, sweetie, we\'re leaving NOW.', { next: 'end' })
  ]);
  cut('Kitchen Intro', [
    { type: 'fade', to: 'black', seconds: 0 }, cam('Shot Wide', 'Great-Aunt Dottie'), { type: 'fade', to: 'clear', seconds: 1.2 },
    { type: 'title', small: 'Part 1', text: 'TOTALLY LEGIT ACADEMY', seconds: 3, together: true },
    cam('Shot Dottie', 'Great-Aunt Dottie', 'glide', 2.5, { ease: 'ease in out' }),
    say('Great-Aunt Dottie', 'Sweetie! Come look what I found on the interweb!'),
    { type: 'rotate', object: 'Laptop', rotation: [0, 180, 0], seconds: 1.4 }, { type: 'sound', name: 'whoosh' },
    cam('Shot Screen', 'Laptop Screen', 'glide', 1.2), { type: 'wait', seconds: 1.4 },
    say('Great-Aunt Dottie', 'A BRAND NEW SCHOOL! And they still have one place left. Just for you!'),
    { type: 'dialogue', name: 'Kitchen Talk' },
    cam('Shot Table', 'Great-Aunt Dottie', 'glide', 1.2), say('You', '...she already signed me up.'),
    { type: 'fade', to: 'black', seconds: 1.2 }
  ], 'scene', 'Campus');
  obj('Intro Trigger', [C('CutsceneTrigger', { cutscene: 'Kitchen Intro', trigger: 'start' })]);

  /* ================================================================
   * Scene 2: the campus (drop-off, walls, exploring)
   * ================================================================ */
  scene('Campus', { sky: 'day', fog: true, fogDistance: 120, ambient: 1 });
  const campus = script('Campus', `# Drop-off, the trap walls and the music building.
global trapped = 0

when start
    GoalText.text = "Go in through the gate"
end

when message "enter gate"
    if trapped == 0
        trapped = 1
        playSound "boom"
        shake 0.5, 1.5
        showMessage "WHAT?! The walls are coming up!", 3
        TrapNorth.glideBy (0, 14, 0), 2.5
        TrapSouth.glideBy (0, 14, 0), 2.5
        TrapEast.glideBy (0, 14, 0), 2.5
        TrapWest.glideBy (0, 14, 0), 2.5
        GateBars.glideBy (0, 5, 0), 1.5
        playMusic "mystery", 0.4
        wait 3
        GoalText.text = "You're trapped! Find a door that opens"
    end
end

when message "enter music"
    playSound "creak"
    loadScene "Music Wing"
end
`);
  obj('Campus Game', [scr(campus)]);
  box('Grass', [0, -0.1, 4], [90, 0.2, 90], '#7ccf6b', { pattern: 'grass', tiling: 30 });
  box('Road', [0, 0.01, -30], [120, 0.04, 8], '#3a3a46', { pattern: 'concrete', tiling: 10, solid: false });
  for (let x = -56; x < 60; x += 6) box('Road Line', [x, 0.04, -30], [3, 0.02, 0.25], '#ffd23f', { solid: false });
  box('Path', [0, 0.02, 2], [5, 0.04, 44], '#d9cbb0', { pattern: 'tiles', tiling: 8, solid: false });
  box('Path', [0, 0.02, 14], [40, 0.04, 4], '#d9cbb0', { pattern: 'tiles', tiling: 8, solid: false });
  // fence + gate
  wallX('Fence', -22, -30, 30, 1.6, '#2b2d42', [{ at: 0, w: 5, h: 0 }], 'metal');
  wallZ('Fence', -30, -22, 32, 1.6, '#2b2d42', [], 'metal'); wallZ('Fence', 30, -22, 32, 1.6, '#2b2d42', [], 'metal'); wallX('Fence', 32, -30, 30, 1.6, '#2b2d42', [], 'metal');
  box('Gate Pillar', [-2.9, 2, -22], [0.8, 4, 0.8], '#b0122b', { pattern: 'bricks' }); box('Gate Pillar', [2.9, 2, -22], [0.8, 4, 0.8], '#b0122b', { pattern: 'bricks' });
  sign('Gate Sign', 'TOTALLY LEGIT ACADEMY\nest. last tuesday', [0, 4.6, -22], 180, 6.6, 1.3, 'arcade');
  box('GateBars', [0, -2.6, -22], [5, 5, 0.3], '#2b2d42', { pattern: 'grid', style: 'metal' });
  box('Gate Trigger', [0, 1, -16], [5, 2, 2], '#fff', { trigger: true, opacity: 0, comps: [scr(script('Gate Trigger', 'when touch "Player"\n    broadcast "enter gate"\nend\n'))] });
  // trap walls (under the ground until you walk in)
  box('TrapSouth', [0, -7.5, -23], [64, 14, 1], '#4a4458', { pattern: 'concrete', tiling: 6 }); box('TrapNorth', [0, -7.5, 33], [64, 14, 1], '#4a4458', { pattern: 'concrete', tiling: 6 });
  box('TrapWest', [-31, -7.5, 5], [1, 14, 58], '#4a4458', { pattern: 'concrete', tiling: 6 }); box('TrapEast', [31, -7.5, 5], [1, 14, 58], '#4a4458', { pattern: 'concrete', tiling: 6 });
  // the four buildings
  const building = (label, cx, cz, col, msg, open) => {
    const w = 14, d = 11, h = 7, front = cz - d / 2;
    box(label + ' Building', [cx, h / 2, cz], [w, h, d], col, { pattern: 'bricks', tiling: 4 });
    box(label + ' Roof', [cx, h + 0.3, cz], [w + 0.8, 0.6, d + 0.8], '#3a3a46');
    for (const dx of [-4.5, 4.5]) for (const y of [2, 4.8]) box('Window', [cx + dx, y, front - 0.03], [2.4, 1.5, 0.05], '#bfe6ff', { style: 'glass', opacity: 0.55, solid: false });
    sign(label + ' Sign', label, [cx, h - 1, front - 0.08], 180, 6, 1.2, 'modern');
    const dr = box(label + 'Door', [cx, 1.2, front - 0.1], [1.8, 2.4, 0.15], open ? '#7ed957' : '#8d5a2b', { pattern: 'planks', comps: open ? [C('Interactable', { prompt: 'Enter the ' + label + ' building', range: 2.5, message: 'enter music', sound: 'creak' })] : [C('Door', { locked: true, lockedText: msg, sound: 'locked' })] });
    box('Steps', [cx, 0.1, front - 1], [4, 0.2, 1.6], '#c9c2b4');
    return dr;
  };
  building('MATH', -16, 4, '#ff8c8c', 'Locked. A note says: "Closed for calculating. Back in 3.14 days."');
  building('PHYSICS', 16, 4, '#8cc8ff', 'Locked. The door won\'t budge. Gravity, probably.');
  building('P.E.', -16, 24, '#ffd166', 'Locked. You hear a whistle and a LOT of yelling inside. Maybe later...');
  building('MUSIC', 16, 24, '#c9a7ff', '', true);
  // fountain
  box('Fountain Base', [0, 0.35, 14], [5, 0.7, 5], '#cfcfcf', { shape: 'cylinder', pattern: 'stone' }); box('Fountain Water', [0, 0.66, 14], [4.4, 0.1, 4.4], '#5cc8ff', { shape: 'cylinder', style: 'glass', opacity: 0.7, solid: false });
  box('Fountain Pillar', [0, 1.3, 14], [0.5, 1.8, 0.5], '#cfcfcf', { shape: 'cylinder', pattern: 'stone' }); box('Fountain Bowl', [0, 2.2, 14], [1.6, 0.3, 1.6], '#cfcfcf', { shape: 'cylinder', pattern: 'stone' });
  obj('Fountain Spray', [C('Particles', { preset: 'rain', playOnStart: true })], [0, 2.5, 14]);
  // basketball court
  box('Court', [-14, 0.03, -10], [14, 0.04, 8], '#e07a3f', { solid: false }); box('Court Line', [-14, 0.06, -10], [0.12, 0.02, 8], '#ffffff', { solid: false });
  for (const s of [-1, 1]) { const x = -14 + s * 6.5; box('Hoop Pole', [x, 1.6, -10], [0.15, 3.2, 0.15], '#9aa5b1', { style: 'metal' }); box('Backboard', [x - s * 0.1, 3.3, -10], [0.08, 1, 1.5], '#ffffff'); box('Hoop', [x - s * 0.45, 3, -10], [0.55, 0.55, 0.55], '#ff4f5a', { shape: 'torus', rot: [90, 0, 0], solid: false }); }
  box('Basketball', [-14, 0.5, -9], [0.5, 0.5, 0.5], '#e8732a', { shape: 'sphere', comps: [{ type: 'Rigidbody', bounciness: 0.75 }] });
  // football goal + robot goalkeeper
  box('Goal Post', [11.5, 1.1, -12], [0.15, 2.2, 0.15], '#ffffff'); box('Goal Post', [18.5, 1.1, -12], [0.15, 2.2, 0.15], '#ffffff'); box('Goal Bar', [15, 2.2, -12], [7.15, 0.15, 0.15], '#ffffff'); box('Goal Net', [15, 1.1, -12.9], [7, 2.2, 0.05], '#ffffff', { pattern: 'grid', opacity: 0.5 });
  box('Football', [15, 0.35, -8], [0.45, 0.45, 0.45], '#ffffff', { shape: 'sphere', pattern: 'hex', comps: [{ type: 'Rigidbody', bounciness: 0.6 }] });
  const goalie = person(GOALIE, 'Goalbot 3000', [15, 0, -11.6], 180, 'npc');
  goalie.components = goalie.components.filter(c => c.type !== 'Rigidbody');
  goalie.components.find(c => c.type === 'Talker').lines = 'BEEP. NO GOALS ALLOWED. EVER.\nI HAVE SAVED 1,048,576 SHOTS.\nTHE HEADMASTER SAYS NOBODY LEAVES. BEEP.\nDO NOT ASK ABOUT THE MUSIC BUILDING. BEEP BOOP.';
  goalie.components.push(scr(script('Goalbot', 'when start\n    forever\n        glideBy (2.4, 0, 0), 1.1\n        glideBy (-2.4, 0, 0), 1.1\n    end\nend\n')));
  // plants, benches, lamps
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 26; i++) { const x = -28 + rnd() * 56, z = -20 + rnd() * 50; if (Math.abs(x) < 6 || (Math.abs(x) > 8 && Math.abs(x) < 24 && ((z > -2 && z < 10) || (z > 17 && z < 31))) || (z < -5 && z > -15)) continue; place(prefab(rnd() > 0.5 ? 'tree' : 'pine'), [x, 0, z]); }
  for (let i = 0; i < 22; i++) { const x = -27 + rnd() * 54, z = -20 + rnd() * 50; if (Math.abs(x) < 3.5 || (Math.abs(x) > 8 && Math.abs(x) < 24 && ((z > -3 && z < 10) || (z > 17 && z < 31)))) continue; place(prefab(rnd() > 0.5 ? 'bush' : 'flowers'), [x, 0, z]); }
  for (const [x, z] of [[-4, 6], [4, 6], [-4, 20], [4, 20]]) { box('Bench', [x, 0.45, z], [0.6, 0.12, 2], '#8d5a2b', { pattern: 'planks' }); box('Bench Legs', [x, 0.2, z], [0.5, 0.4, 1.6], '#2b2d42'); place(prefab('plant'), [x, 0, z + (z < 10 ? -2 : 2)]); }
  for (const [x, z] of [[-3.5, -6], [3.5, -6], [-3.5, 26], [3.5, 26]]) box('Lamp Post', [x, 2, z], [0.15, 4, 0.15], '#2b2d42');
  // drop-off: the car, Dottie and the shots
  const van = obj('Dottie Van', [], [-60, 0, -30], { t: { rotation: [0, 90, 0] } });
  box('Van Body', [0, 1.1, 0], [2.3, 1.5, 4.4], '#ff70a6', { parent: van, style: 'toon', solid: false });
  box('Van Stripe', [0, 1.1, 0], [2.32, 0.3, 4.42], '#ffd166', { parent: van, solid: false });
  box('Van Window', [0, 1.5, 1.6], [2.1, 0.6, 1.1], '#bfe6ff', { parent: van, style: 'glass', opacity: 0.6, solid: false });
  for (const [x, z] of [[-1.1, 1.4], [1.1, 1.4], [-1.1, -1.4], [1.1, -1.4]]) box('Wheel', [x, 0.4, z], [0.8, 0.3, 0.8], '#212121', { parent: van, shape: 'cylinder', rot: [0, 0, 90], solid: false });
  const wings = obj('Van Wings', [], [0, 1.4, 0]); wings.parent = van.id; wings.active = false;
  box('Wing', [0, 0, 0], [6, 0.12, 1.2], '#ffd166', { parent: wings, solid: false });
  box('Rocket', [0, 0, -2.6], [0.8, 0.8, 1], '#9aa5b1', { parent: wings, shape: 'cylinder', rot: [90, 0, 0], style: 'metal', solid: false });
  box('Rocket Flame', [0, 0, -3.4], [0.6, 1, 0.6], '#ff8c42', { parent: wings, style: 'glow', shape: 'cone', rot: [-90, 0, 0], solid: false });
  obj('Van Stop', [], [-4, 0.9, -30]); obj('Van Sky', [], [30, 60, -30]); obj('Van Space', [], [80, 160, -30]);
  camShot('Shot Road', [-20, 4, -40]); camShot('Shot Ground', [1.2, 0.35, -26.6], [-6, 237, 28]); camShot('Shot Sky', [0, 1.4, -27], [25, 160, 0]); camShot('Shot School', [0, 1.7, -26]);
  camShot('Shot Walls', [0, 9, -40]);
  fp([0, 1, -27], 0);
  ui('GoalText', 'Go in through the gate', 'top-right', 22, 22, 18, { font: 'clean' });
  cut('Drop-off', [
    { type: 'fade', to: 'black', seconds: 0 }, cam('Shot Road', 'Dottie Van'), { type: 'fade', to: 'clear', seconds: 1 },
    { type: 'music', name: 'happy' },
    { type: 'move', object: 'Dottie Van', to: 'Van Stop', seconds: 4, together: true }, cam('Shot Road', 'Dottie Van', 'pan', 4),
    say('Great-Aunt Dottie', 'Here we are, sweetie! Have a LOVELY first day!', { seconds: 1.5 }),
    say('Great-Aunt Dottie', 'Out you pop!', { seconds: 0.8 }),
    { type: 'sound', name: 'thud' }, { type: 'shake', strength: 0.5, seconds: 0.5 }, cam('Shot Ground', ''), { type: 'wait', seconds: 0.8 },
    say('You', 'OW. She threw me out of the car...', { seconds: 1 }),
    { type: 'show', object: 'Van Wings' }, { type: 'sound', name: 'powerup' }, { type: 'wait', seconds: 0.6 },
    say('Great-Aunt Dottie', 'Bye bye! I\'m off to bingo... ON THE MOON!', { seconds: 1.2 }),
    { type: 'sound', name: 'whoosh' }, { type: 'move', object: 'Dottie Van', to: 'Van Sky', seconds: 2.2, mode: 'arc', height: 6, together: true }, cam('Shot Ground', 'Dottie Van', 'pan', 2.2),
    { type: 'move', object: 'Dottie Van', to: 'Van Space', seconds: 1.5, together: true }, cam('Shot Sky', 'Van Space', 'glide', 1.5),
    { type: 'wait', seconds: 0.6 }, { type: 'hide', object: 'Dottie Van' },
    cam('Shot School', 'Gate Sign', 'glide', 2), { type: 'title', small: 'Your new school', text: 'TOTALLY LEGIT ACADEMY', seconds: 3 },
    { type: 'music', name: '' }, { type: 'camera', move: 'player', seconds: 1 }
  ]);
  obj('Drop-off Trigger', [C('CutsceneTrigger', { cutscene: 'Drop-off', trigger: 'start' })]);

  /* ================================================================
   * Scene 3: the Music Wing (Part 1)
   * ================================================================ */
  scene('Music Wing', { sky: 'night', fog: true, fogDistance: 30, ambient: 0.32 });
  const H = 3.4, WALL = '#6d5a7a', WALL2 = '#4a3d55';
  const music = script('Music Wing', `# Part 1: the lever, the Memory Machine and Mrs. Hush.
global digits = 0
global code1 = "?"
global code2 = "?"
global code3 = "?"
global pages = 0
global chase = 0
global caught = 0

when start
    playMusic "horror", 0.5
    GoalText.text = "Look around the Music building"
end

when message "inspected Lost Property Report"
    if digits == 0
        GoalText.text = "Talk to the Memory Machine (the TV)"
        CodeText.text = "Lockbox code: {code1} {code2} {code3}"
        CodeText.show
    end
end

when message "digit"
    digits = digits + 1
    CodeText.text = "Lockbox code: {code1} {code2} {code3}"
    playSound "ding"
    if digits >= 3
        GoalText.text = "Open the Lever Lockbox (click the dials)"
    end
end

when message "lockbox opened"
    LockboxLid.hide
    HandyLever.show
    GoalText.text = "Take the Wonderfully Handy Lever"
end

when message "picked up Wonderfully Handy Lever"
    GoalText.text = "Put the lever in its slot next to the wall"
end

when message "use socket"
    if has("Wonderfully Handy Lever")
        take "Wonderfully Handy Lever"
        SocketSpot.hide
        LeverHandle.show
        playSound "click"
        GoalText.text = "Pull the lever!"
    else
        showMessage "The lever is missing. Read the report on the desk.", 3
    end
end

when message "pull lever"
    LeverHandle.hide
    LeverDown.show
    playSound "boom"
    shake 0.4, 1.4
    PerfectlyNormalWall.glideBy (0, -3.6, 0), 2.5
    Plaque.glideBy (0, -3.6, 0), 2.5
    GoalText.text = "Go through the wall"
end

when message "peek"
    HushPeek.show
    playSound "ghost"
    wait 1.2
    HushPeek.hide
    close ChoirDoor
    playSound "slam"
    lock ChoirDoor
    shake 0.3, 0.4
    GoalText.text = "The choir room locked! Find a key"
end

when message "picked up Choir Room Key"
    GoalText.text = "Unlock the Choir Room"
end

when message "Hush Reveal started"
    ChoirZone.hide
end

when message "candles"
    PianoCandle1Flame.setBrightness 3
    PianoCandle2Flame.setBrightness 3
    PianoCandle3Flame.setBrightness 3
    Scribbles.show
    playSound "ghost"
end

when message "Hush Reveal finished"
    chase = 1
    unlock ChoirExit
    open ChoirExit
    Page1.show
    Page2.show
    Page3.show
    Page4.show
    Page5.show
    PageText.show
    Hush.aiState "Patrol"
    playMusic "chase", 0.35
    GoalText.text = "Find the 5 pages! Hide in a stall or under the office desk"
end

when message "picked up Song Page"
    pages = pages + 1
    PageText.text = "Song pages: {pages} / 5"
    flickerLights 0.8
    if pages >= 5
        PianoSpot.show
        playMusic "spooky", 0.3
        GoalText.text = "Play the song on the piano in the Choir Room!"
    end
end

when message "caught"
    if caught == 0
        caught = 1
        Hush.aiState "Idle"
        Hush.jumpscare
        Player.goTo (0, 1, -11)
        Hush.goTo (9, 0.1, 16)
        showMessage "She caught you! Your pages are safe. Try again...", 3
        wait 2
        Hush.aiState "Patrol"
        caught = 0
    end
end

when message "whistle"
    give "Melody's Whistle"
end

when message "play song"
    PianoSpot.hide
    Hush.aiState "Idle"
    playCutscene "Lullaby"
end
`);
  obj('Music Game', [scr(music)]);
  // floors & ceilings
  box('Floor', [0, -0.1, 3], [36, 0.2, 38], '#3b2f2a', { pattern: 'planks', tiling: 10 });
  box('Ceiling', [0, H + 0.1, 3], [36, 0.2, 38], '#2a2230', { solid: false });
  // lobby: x -8..8, z -14..-2 ; waiting room x -16..-8
  wallX('Lobby Wall', -14, -16, 8, H, WALL, [{ at: 0, w: 2, h: 2.4 }], 'stripes');
  box('Front Door', [0, 1.2, -14.05], [2, 2.4, 0.12], '#2b1d14', { pattern: 'planks', comps: [C('Door', { locked: true, lockedText: 'The front door locked behind you. Of course it did.', sound: 'locked' })] });
  wallZ('Lobby Wall', 8, -14, -2, H, WALL, [], 'stripes');
  wallZ('Waiting Wall', -8, -14, -2, H, WALL, [{ at: -8, w: 1.6, h: 2.4 }], 'stripes'); wallZ('Waiting Wall', -16, -14, -2, H, WALL, [], 'stripes');
  wallX('North Wall', -2, -16, -2, H, WALL, [], 'stripes'); wallX('North Wall', -2, 2, 8, H, WALL, [], 'stripes');
  box('PerfectlyNormalWall', [0, H / 2, -2], [4, H, 0.3], '#7d6a8a', { pattern: 'bricks', tiling: 2 });
  box('Plaque', [0, 2.3, -2.2], [1.6, 0.7, 0.02], '#ffffff', { tex: plaqueTex, solid: false, parent: null });
  // reception desk + report
  box('Reception Desk', [-3.5, 0.55, -8], [3.4, 1.1, 1], '#5a3825', { pattern: 'wood' }); box('Desk Top', [-3.5, 1.12, -8], [3.6, 0.06, 1.2], '#2b1d14');
  box('Reception Sign', [-3.5, 1.5, -8.5], [1.6, 0.4, 0.05], '#ffffff', { solid: false, comps: [] }).components[0].color = '#c9a227';
  sign('Reception Label', 'RECEPTION\n(nobody here)', [-3.5, 1.55, -8.55], 180, 1.6, 0.45, 'modern');
  box('Desk Bell', [-2.4, 1.2, -8], [0.22, 0.12, 0.22], '#ffd166', { shape: 'sphere', style: 'metal', solid: false, comps: [C('Interactable', { prompt: 'Ring', range: 2, sound: 'bell' })] });
  box('Lost Property Report', [-3.9, 1.16, -8.05], [0.5, 0.01, 0.65], '#ffffff', { tex: reportTex, rot: [0, 15, 0], comps: [C('Inspectable', { title: 'LOST PROPERTY REPORT', text: 'ITEM: The Wonderfully Handy Lever.\n\nStudents kept pulling it to open the Perfectly Normal Wall and skip music class, so Headmaster Pickles locked it in the LEVER LOCKBOX.\n\nThe lockbox has a 3-number dial. He forgot the code, so he built the Pickles-O-Matic Memory Machine to remember it for him.', distance: 1.1, prompt: 'Examine' })] });
  candle('Desk Candle', [-4.9, 1.29, -8]);
  // waiting room (empty) + chairs
  for (let i = 0; i < 4; i++) place(prefab('chair'), [-14.8, 0, -12 + i * 2.2], 90);
  box('Old Poster', [-15.85, 1.8, -8], [0.05, 1.2, 0.9], '#e9e2d6', { solid: false });
  light('Waiting Light', [-12, 3, -8], '#9fb7ff', 0.4, 8, 'dying');
  // TV memory machine (north wall, facing the lobby)
  const tv = box('Headmaster Pickles', [-5, 2.1, -2.25], [2.4, 1.5, 0.2], '#1b1b22', { rot: [0, 180, 0], comps: [
    C('TV', { style: 'old', glitch: 0.2, glow: true, power: 'off', range: 12, subtitles: false, shows: [{ name: 'pickles', when: 'message', value: 'inspected Lost Property Report', kind: 'character', character: PICKLES, text: 'PICKLES-O-MATIC MEMORY MACHINE 3000', bg: '#2f5a3a', picture: '', video: '', sound: 'static', subs: '', seconds: 0, dialogue: '' }] }),
    C('Talker', { mode: 'dialogue', dialogue: 'Memory Machine', face: false, prompt: 'Talk', voice: true })] });
  box('Machine Body', [-5, 0.7, -2.5], [2.6, 1.4, 0.6], '#9aa5b1', { style: 'metal', pattern: 'metal' });
  for (let i = 0; i < 6; i++) box('Machine Light', [-6.1 + i * 0.44, 1.2, -2.82], [0.16, 0.16, 0.04], ['#ff4f5a', '#ffd23f', '#7ed957'][i % 3], { style: 'glow', solid: false });
  // filing cabinet with the clues
  box('Filing Cabinet', [6.9, 1, -6], [1, 2, 1.4], '#7a8a99', { style: 'metal', pattern: 'metal' });
  sign('Cabinet Label', 'HEADMASTER\'S\nPRIVATE FILES', [6.38, 2.25, -6], -90, 1.2, 0.4, 'modern');
  const clue = (name, y, desc, icon, color) => { box(name + ' Drawer', [6.35, y, -6], [0.1, 0.5, 1.2], '#647482', { style: 'metal', solid: false }); return box(name, [6.1, y + 0.05, -6], [0.28, 0.28, 0.28], color, { shape: 'sphere', solid: false, comps: [C('Item', { name, icon, desc, pickup: 'interact', goes: 'inventory', use: 'none', sound: 'pop' })] }); };
  clue('Dried-Up Cactus', 1.55, 'A tiny pot labelled "R.I.P. PRICKLES. Best friend. Never complained."', '🌵', '#6b8e23');
  clue('Old Report Card', 1.0, 'HUMPHREY GUSTAVO PICKLES. Remembering Things: D-. "Humphrey forgets his own lunch."', '📄', '#fbf6e8');
  clue('Emergency Gherkins', 0.45, 'A jar: "EMERGENCY GHERKINS. FAVOURITE SNACK. DO NOT TOUCH. - H.P."', '🥒', '#7ed957');
  // lever lockbox + socket
  box('Lockbox Table', [-7.1, 0.45, -3.2], [1.4, 0.9, 0.9], '#5a3825', { pattern: 'wood' });
  box('Lever Lockbox', [-7.1, 1.2, -3.1], [0.9, 0.6, 0.6], '#3a3a46', { rot: [0, 180, 0], style: 'metal', comps: [C('CombinationLock', { code: '739', symbols: '0123456789', style: 'brass', success: 'message', target: '', message: 'lockbox opened', size: 0.2 })] });
  sign('Lockbox Label', 'LEVER LOCKBOX', [-7.1, 1.75, -3.1], 180, 1, 0.25, 'modern');
  box('LockboxLid', [-7.1, 1.53, -3.1], [0.92, 0.06, 0.62], '#2b2b33', { rot: [0, 180, 0], style: 'metal', solid: false });
  box('HandyLever', [-7.1, 1.62, -3.1], [0.12, 0.12, 0.6], '#ff4f5a', { hidden: true, solid: false, comps: [C('Item', { name: 'Wonderfully Handy Lever', icon: '🕹️', desc: 'It\'s handy. It\'s wonderful. It\'s a lever.', pickup: 'interact', goes: 'inventory', sound: 'powerup' })] });
  box('Socket Panel', [2.9, 1.4, -2.2], [0.9, 0.9, 0.1], '#2b2b33', { style: 'metal' });
  box('Socket Sign', [2.9, 2.2, -2.2], [1.1, 0.4, 0.02], '#ffffff', { tex: socketTex, solid: false });
  box('SocketSpot', [2.9, 1.4, -2.32], [0.3, 0.3, 0.1], '#111111', { solid: false, comps: [C('Interactable', { prompt: 'Put the lever in', range: 2.2, message: 'use socket' })] });
  box('LeverHandle', [2.9, 1.65, -2.4], [0.1, 0.55, 0.1], '#ff4f5a', { hidden: true, solid: false, comps: [C('Interactable', { prompt: 'Pull the lever', range: 2.2, message: 'pull lever', once: true })] });
  box('LeverDown', [2.9, 1.2, -2.4], [0.1, 0.55, 0.1], '#ff4f5a', { hidden: true, solid: false, rot: [160, 0, 0] });
  light('Lobby Light', [0, 3.1, -8], '#ffd6a5', 0.55, 10, 'scary'); light('TV Glow', [-5, 2.2, -3], '#9fd6ff', 0.2, 5);
  // hallway x -2..2, z -2..20
  wallZ('Hall Wall W', -2, -2, 20, H, WALL2, [{ at: 5.5, w: 1.6, h: 2.4 }, { at: 14, w: 1.6, h: 2.4 }], 'stripes');
  wallZ('Hall Wall E', 2, -2, 20, H, WALL2, [{ at: 4.5, w: 1.6, h: 2.4 }, { at: 10, w: 1.6, h: 2.4 }, { at: 18, w: 1.6, h: 2.4 }], 'stripes');
  wallX('Hall End', 20, -16, 16, H, WALL2, [], 'stripes');
  box('Peek Zone', [0, 1, 1.5], [4, 2, 1.5], '#fff', { trigger: true, opacity: 0, comps: [scr(script('Peek Zone', 'when touch "Player"\n    broadcast "peek"\n    destroy\nend\n'))] });
  light('Hall Light', [0, 3.1, 4], '#c9b6ff', 0.4, 9, 'broken'); light('Hall Light', [0, 3.1, 15], '#c9b6ff', 0.35, 9, 'dying');
  // office x -10..-2, z 2..9
  wallX('Office Wall', 2, -10, -2, H, WALL, [], 'planks'); wallX('Office Wall', 9, -10, -2, H, WALL, [], 'planks'); wallZ('Office Wall', -10, 2, 9, H, WALL, [], 'planks');
  sign('Office Sign', 'OFFICE', [-1.8, 2.7, 5.5], 90, 1, 0.3, 'modern');
  box('Office Desk', [-6.5, 0.75, 5.5], [2.2, 0.1, 1.1], '#5a3825', { pattern: 'wood' }); box('Desk Side', [-7.5, 0.36, 5.5], [0.1, 0.72, 1.1], '#5a3825'); box('Desk Side', [-5.5, 0.36, 5.5], [0.1, 0.72, 1.1], '#5a3825'); box('Desk Back', [-6.5, 0.36, 6], [2.1, 0.72, 0.06], '#5a3825');
  candle('Office Candle', [-6, 0.94, 5.4]);
  box('Under Desk', [-6.5, 0.3, 5.4], [1.6, 0.5, 0.8], '#000000', { solid: false, opacity: 0, comps: [C('HidingSpot', { style: 'bed', view: [0, 0.05, -0.2], exit: [0, 0, -1.4], prompt: 'Hide under the desk' })] });
  place(prefab('bookshelf'), [-9.5, 0, 3.5], 90); place(prefab('chair'), [-6.5, 0, 4.4], 180);
  box('Choir Room Key', [-9.2, 1.55, 7.6], [0.3, 0.12, 0.08], '#ffd166', { style: 'metal', solid: false, comps: [C('Item', { name: 'Choir Room Key', icon: '🗝️', desc: 'A brass key with a tiny music note on it.', sound: 'pop' })] });
  box('Key Hook', [-9.85, 1.6, 7.6], [0.1, 0.1, 0.4], '#2b1d14', { solid: false });
  // bathroom x -10..-2, z 10..18 with 3 stalls
  wallX('Bath Wall', 10, -10, -2, H, '#9fc5c9', [], 'tiles'); wallX('Bath Wall', 18, -10, -2, H, '#9fc5c9', [], 'tiles'); wallZ('Bath Wall', -10, 10, 18, H, '#9fc5c9', [], 'tiles');
  sign('Bath Sign', 'BATHROOM', [-1.8, 2.7, 14], 90, 1.2, 0.3, 'modern');
  for (let i = 0; i < 3; i++) { const z = 11.4 + i * 2.2; box('Stall Wall', [-8.2, 1, z - 1.05], [3.4, 2, 0.06], '#7a8a99'); box('Toilet', [-9.4, 0.3, z], [0.5, 0.6, 0.6], '#ffffff', { shape: 'cylinder', style: 'shiny' }); box('Stall Door', [-6.55, 1, z], [0.06, 1.8, 1.4], '#5b7c8a', { solid: false, opacity: i === 1 ? 1 : 0.95 }); }
  box('Stall Wall', [-8.2, 1, 17.95], [3.4, 2, 0.06], '#7a8a99');
  box('Hide Stall', [-8.4, 1, 13.6], [1.2, 1.6, 1], '#000', { solid: false, opacity: 0, comps: [C('HidingSpot', { style: 'closet', view: [0.6, 0.55, 0], exit: [1.9, 0, 0], prompt: 'Hide in the stall' })] });
  box('Sink', [-3, 0.85, 17.5], [1, 0.2, 0.6], '#ffffff', { style: 'shiny' }); box('Mirror', [-3, 1.8, 17.85], [1, 0.9, 0.04], '#cfe7ff', { style: 'metal' });
  light('Bath Light', [-6, 3.1, 14], '#b9fff0', 0.35, 8, 'strobe');
  // janitor closet x 2..7, z 2..7
  wallX('Closet Wall', 2, 2, 7, H, WALL2, [], 'concrete'); wallX('Closet Wall', 7, 2, 7, H, WALL2, [], 'concrete'); wallZ('Closet Wall', 7, 2, 7, H, WALL2, [], 'concrete');
  sign('Closet Sign', 'JANITOR', [1.8, 2.7, 4.5], -90, 1, 0.3, 'modern');
  box('Bucket', [5.5, 0.3, 3], [0.6, 0.6, 0.6], '#ffd166', { shape: 'cylinder' }); box('Mop', [5.9, 1, 3.3], [0.06, 2, 0.06], '#8d6e63', { rot: [10, 0, 10] });
  box('Shelf', [6.6, 1.2, 5], [0.6, 0.08, 2.4], '#8d6e63'); box('Shelf', [6.6, 1.9, 5], [0.6, 0.08, 2.4], '#8d6e63');
  // choir room x 2..16, z 8..20 (double room, 2 doors)
  wallX('Choir Wall', 8, 2, 16, H, '#3d2b56', [], 'stripes'); wallZ('Choir Wall', 16, 8, 20, H, '#3d2b56', [], 'stripes');
  sign('Choir Sign', 'CHOIR ROOM', [1.8, 2.75, 10], -90, 1.4, 0.3, 'modern');
  box('ChoirDoor', [2.05, 1.2, 10], [0.12, 2.4, 1.6], '#5a3825', { rot: [0, 90, 0], pattern: 'planks', comps: [C('Door', { startOpen: true, key: 'Choir Room Key', consumeKey: true, lockedText: 'Locked tight. It needs a key.', sound: 'creak', hinge: 'left' })] }).transform.scale = [1.6, 2.4, 0.12];
  box('ChoirExit', [2.05, 1.2, 18], [1.6, 2.4, 0.12], '#5a3825', { rot: [0, 90, 0], pattern: 'planks', comps: [C('Door', { locked: true, lockedText: 'Locked from the other side.', sound: 'creak' })] });
  for (let r = 0; r < 3; r++) { box('Riser', [12.5 + r * 1.1, 0.15 + r * 0.3, 14], [1.1, 0.3 + r * 0.6, 10], '#5a3825', { pattern: 'planks' }); for (let k = 0; k < 4; k++) place(prefab('chair'), [12.5 + r * 1.1, 0.3 + r * 0.6, 10.5 + k * 2.3], -90); }
  // piano
  box('Piano', [7, 0.65, 17.6], [3, 1.3, 1.2], '#111111', { style: 'shiny' }); box('Piano Keys', [7, 0.95, 16.85], [2.6, 0.08, 0.35], '#ffffff', { solid: false });
  for (let i = 0; i < 18; i++) if ([1, 2, 4, 5, 6].includes(i % 7)) box('Black Key', [5.85 + i * 0.14, 1.01, 16.95], [0.07, 0.05, 0.2], '#111', { solid: false });
  box('Piano Lid', [7, 1.75, 17.9], [3, 0.06, 1], '#111111', { rot: [-25, 0, 0], solid: false, style: 'shiny' }); box('Piano Bench', [7, 0.4, 16], [1.6, 0.12, 0.5], '#111111');
  candle('PianoCandle1', [5.9, 1.44, 17.5]); candle('PianoCandle2', [7, 1.44, 17.5]); candle('PianoCandle3', [8.1, 1.44, 17.5]);
  box('PianoSpot', [7, 1, 16.6], [2.6, 0.6, 0.4], '#000', { solid: false, opacity: 0, hidden: true, comps: [C('Interactable', { prompt: 'Play the Hushabye Song', range: 2.6, message: 'play song', once: true })] });
  box('Scribbles', [9, 2, 19.86], [5, 2.5, 1], '#ffffff', { shape: 'image', tex: scribbleTex, solid: false, hidden: true, rot: [0, 180, 0] });
  box('ChoirZone', [6, 1, 12], [6, 2, 6], '#fff', { trigger: true, opacity: 0, comps: [scr(script('Choir Zone', 'when touch "Player"\n    if chase == 0\n        playCutscene "Hush Reveal"\n    end\nend\n'))] });
  light('Choir Light', [9, 3.1, 14], '#ff9d7a', 0.25, 12, 'pulse');
  // Mrs. Hush (the monster), plus the peek / smile / Melody versions for cutscenes
  const hush = person(HUSH, 'Hush', [7, 0, 16.4], 0, 'monster');
  Object.assign(hush.components.find(c => c.type === 'AIBrain'), { start: 'Idle', sight: 13, fov: 130, hearing: 8, turnSpeed: 7, states: [
    { name: 'Idle', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Patrol', action: 'wander', target: '', speed: 2.3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.6, anim: 'auto', text: 'SHHHHHHH!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'lost', value: 3, then: 'goto', to: 'Search' }, { when: 'chance', value: 12, then: 'sound', to: 'ghost' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 7, then: 'goto', to: 'Patrol' }] }] });
  hush.transform.scale = [1.25, 1.25, 1.25];
  person(HUSH, 'HushPeek', [2.9, 0, 10.4], -90, 'npc', { hidden: true, static: true });
  person(HUSH_SMILE, 'HushSmile', [9, 0, 16.4], -90, 'npc', { hidden: true, static: true }).transform.scale = [1.25, 1.25, 1.25];
  person(MELODY, 'Melody', [9, 0.4, 16.4], -90, 'npc', { hidden: true, static: true, ghost: true });
  obj('Hush Mark', [], [9, 0.1, 16.4]); obj('Melody Up', [], [9, 9, 16.4]);
  // pages (hidden until the chase)
  const pg = (i, pos) => box('Page' + i, pos, [0.5, 0.65, 1], '#ffffff', { shape: 'image', tex: pageTex, solid: false, hidden: true, comps: [C('Item', { name: 'Song Page', icon: '🎼', desc: 'A page of the Hushabye Song.', sound: 'magic' }), C('Mover', { motion: 'spin', speed: 60 })] });
  pg(1, [-3.5, 1.55, -8.3]); pg(2, [-9.4, 1.4, 3.8]); pg(3, [6.4, 1.5, 5.6]); pg(4, [-3, 1.25, 17.3]); pg(5, [-14.8, 1.2, -4]);
  camShot('Shot Choir', [4, 1.8, 12]); camShot('Shot Piano', [7, 1.6, 14.6]); camShot('Shot Close', [8.6, 1.9, 13.6]); camShot('Shot Scribbles', [9, 1.8, 14.5]); camShot('Shot Lullaby', [4.6, 1.8, 15]); camShot('Shot Up', [6, 1.4, 13], [20, 0, 0]);
  fp([0, 1, -12], 0);
  ui('GoalText', 'Look around', 'top-right', 22, 22, 18, { font: 'clean' });
  const ct = ui('CodeText', 'Lockbox code: ? ? ?', 'top-left', 22, 20, 22); ct.active = false;
  const pt = ui('PageText', 'Song pages: 0 / 5', 'top-left', 22, 64, 22); pt.active = false;
  dlg('Memory Machine', [
    node('hi', 'Headmaster Pickles', 'Ahem! Headmaster Humphrey Pickles here. If you\'re watching this, I forgot the lockbox code AGAIN.', { next: 'menu' }),
    node('menu', 'Headmaster Pickles', 'The machine asks me three questions. Each right answer prints one number. My files might jog my memory!', { choices: [
      choice('Question 1', 'q1', { need: 'variable', needValue: 'code1 == ?' }), choice('Question 2', 'q2', { need: 'variable', needValue: 'code2 == ?' }), choice('Question 3', 'q3', { need: 'variable', needValue: 'code3 == ?' }), choice('Bye, Headmaster.', 'bye')] }),
    node('q1', 'Memory Machine', 'QUESTION 1: What was the name of Headmaster Pickles\' first pet?', { choices: [
      choice('Show him the Dried-Up Cactus', 'c1', { need: 'item', needValue: 'Dried-Up Cactus' }), choice('Mr. Whiskers', 'no'), choice('Prickles', 'y1', { action: 'set', actionValue: 'code1 = 7' }), choice('Captain Fluff', 'no'), choice('Doug', 'no')] }),
    node('c1', 'Headmaster Pickles', 'PRICKLES! My first pet! A cactus! Never complained, never ran away... never moved at all, actually.', { next: 'q1' }),
    node('y1', 'Memory Machine', 'DING DING! CORRECT. NUMBER 1 IS... 7.', { action: 'message', actionValue: 'digit', next: 'menu' }),
    node('q2', 'Memory Machine', 'QUESTION 2: What is Headmaster Pickles\' middle name?', { choices: [
      choice('Show him the Old Report Card', 'c2', { need: 'item', needValue: 'Old Report Card' }), choice('Bartholomew', 'no'), choice('Reginald', 'no'), choice('Gustavo', 'y2', { action: 'set', actionValue: 'code2 = 3' }), choice('Steve', 'no')] }),
    node('c2', 'Headmaster Pickles', 'My report card! "Humphrey GUSTAVO Pickles". D-minus in Remembering Things. Rude, but fair.', { next: 'q2' }),
    node('y2', 'Memory Machine', 'DING DING! CORRECT. NUMBER 2 IS... 3.', { action: 'message', actionValue: 'digit', next: 'menu' }),
    node('q3', 'Memory Machine', 'QUESTION 3: What is Headmaster Pickles\' favourite snack?', { choices: [
      choice('Show him the Emergency Gherkins', 'c3', { need: 'item', needValue: 'Emergency Gherkins' }), choice('Cheese puffs', 'no'), choice('Broccoli', 'no'), choice('Buttered toast', 'no'), choice('Gherkins', 'y3', { action: 'set', actionValue: 'code3 = 9' })] }),
    node('c3', 'Headmaster Pickles', 'MY EMERGENCY GHERKINS! Crunchy, sour, perfect. Wait... is that why everyone calls me Pickles?', { next: 'q3' }),
    node('y3', 'Memory Machine', 'DING DING! CORRECT. NUMBER 3 IS... 9.', { action: 'message', actionValue: 'digit', next: 'menu' }),
    node('no', 'Memory Machine', 'BZZZZT! WRONG. Headmaster Pickles is disappointed in you. (He is also disappointed in himself.)', { sound: 'buzz', next: 'menu' }),
    node('bye', 'Headmaster Pickles', 'Off you go! And whatever you do... don\'t go behind the Perfectly Normal Wall. Hehe.', { next: 'end' })
  ]);
  cut('Hush Reveal', [
    { type: 'music', name: '' }, cam('Shot Choir', 'Hush'),
    { type: 'sound', name: 'ding' }, { type: 'wait', seconds: 0.4 }, { type: 'sound', name: 'buzz' }, { type: 'wait', seconds: 0.3 }, { type: 'sound', name: 'ding' },
    say('???', '*plink* ...*CLANG*... too long... my fingers are too LONG... I can\'t remember how it goes...'),
    cam('Shot Piano', 'Hush', 'glide', 2),
    say('???', 'Hush now... hush... no. NO. Where is my song?!'),
    { type: 'sound', name: 'creak' }, say('You', '(the floor creaked...)', { seconds: 0.8 }),
    { type: 'message', text: 'candles' }, { type: 'wait', seconds: 0.4 },
    cam('Shot Scribbles', 'Scribbles', 'glide', 1.2), { type: 'wait', seconds: 1.2 },
    cam('Shot Close', 'Hush', 'glide', 1), { type: 'rotate', object: 'Hush', faceTo: 'Player', seconds: 2.6 }, { type: 'sound', name: 'growl' },
    { type: 'shake', strength: 0.35, seconds: 0.8 }, say('Mrs. Hush', 'SHHHHHHHHHHHHHH!!!', { seconds: 1.2 }),
    { type: 'title', small: 'Mrs. Hush wants her song back', text: 'FIND THE 5 PAGES', seconds: 2.5 },
    { type: 'camera', move: 'player', seconds: 0.6 }
  ]);
  cut('Lullaby', [
    { type: 'music', name: 'lullaby' }, cam('Shot Lullaby', 'Piano'), { type: 'move', object: 'Hush', to: 'Hush Mark', mode: 'teleport' }, { type: 'rotate', object: 'Hush', faceTo: 'Piano', seconds: 0 },
    say('You', '(you put the 5 pages on the piano and start to play...)'),
    cam('Shot Close', 'Hush', 'glide', 3), { type: 'wait', seconds: 1.5 },
    say('Mrs. Hush', '...', { seconds: 1.4 }),
    { type: 'hide', object: 'Hush' }, { type: 'show', object: 'HushSmile' }, { type: 'sound', name: 'magic' }, { type: 'wait', seconds: 1.6 },
    say('Mrs. Hush', 'Hush now... hush now... the stars are all humming...', { seconds: 2.2 }),
    { type: 'fade', to: 'white', seconds: 0.8 }, { type: 'hide', object: 'HushSmile' }, { type: 'show', object: 'Melody' }, { type: 'fade', to: 'clear', seconds: 1 },
    say('Melody', 'Thank you. I remember now... my name is Melody. I taught music here, before Headmaster Pickles plugged in his Memory Machine.'),
    say('Melody', 'It doesn\'t just remember things for HIM. It takes memories from everyone else. That\'s what turned me into... that.'),
    say('Melody', 'The other teachers are still stuck. Coach is in the gym. Take my whistle. He\'ll listen to it.'),
    { type: 'move', object: 'Melody', to: 'Melody Up', seconds: 4, together: true }, cam('Shot Up', 'Melody', 'pan', 4),
    { type: 'sound', name: 'powerup' }, { type: 'message', text: 'whistle' },
    { type: 'title', small: 'You got: Melody\'s Whistle', text: 'PART 1 COMPLETE', seconds: 3.5 },
    { type: 'fade', to: 'black', seconds: 1.2 }
  ], 'scene', 'Gym');

  /* ================================================================
   * Scene 4: the Gym (Part 2, a brand-new chapter)
   * ================================================================ */
  scene('Gym', { sky: 'night', fog: true, fogDistance: 45, ambient: 0.45 });
  const gym = script('Gym', `# Part 2: Coach Rumble's lost trophies.
global trophies = 0
global placed = 0
global caught = 0

when start
    playMusic "mystery", 0.4
    GoalText.text = "Find Coach Rumble's 4 trophies. WALK, don't run!"
end

when message "picked up Golden Trophy"
    trophies = trophies + 1
    TrophyText.text = "Trophies: {trophies} / 4"
    if trophies >= 4
        CaseSpot.show
        GoalText.text = "Put the trophies back in the trophy case!"
    end
end

when message "caught"
    if caught == 0
        caught = 1
        Rumble.aiState "Idle"
        Rumble.jumpscare
        Player.goTo (0, 1, -12)
        Rumble.goTo (0, 0.1, 10)
        showMessage "TWENTY LAPS! ...Okay, try again. Your trophies are safe.", 3
        wait 2
        Rumble.aiState "Patrol"
        caught = 0
    end
end

when message "fill case"
    CaseSpot.hide
    CaseTrophies.show
    Rumble.aiState "Idle"
    playCutscene "Trophies"
end
`);
  obj('Gym Game', [scr(gym)]);
  box('Gym Floor', [0, -0.1, 0], [30, 0.2, 32], '#d8a25a', { pattern: 'planks', tiling: 12 });
  box('Gym Ceiling', [0, 8.1, 0], [30, 0.2, 32], '#2a2a32', { solid: false });
  for (const [x, z, w, d] of [[0, -16, 30, T], [0, 16, 30, T]]) box('Gym Wall', [x, 4, z], [w, 8, d], '#c8d6e5', { pattern: 'concrete', tiling: 6 });
  wallZ('Gym Wall', -15, -16, 16, 8, '#c8d6e5', [{ at: 6, w: 2, h: 2.6 }], 'concrete'); wallZ('Gym Wall', 15, -16, 16, 8, '#c8d6e5', [{ at: -4, w: 2, h: 2.6 }], 'concrete');
  box('Court Circle', [0, 0.02, 0], [6, 0.02, 6], '#ffffff', { shape: 'torus', solid: false, rot: [90, 0, 0] }); box('Half Line', [0, 0.02, 0], [30, 0.02, 0.15], '#ffffff', { solid: false });
  for (const s of [-1, 1]) { box('Backboard', [0, 4.2, s * 15.6], [2, 1.2, 0.1], '#ffffff'); box('Hoop', [0, 3.5, s * 15], [0.6, 0.6, 0.6], '#ff4f5a', { shape: 'torus', rot: [90, 0, 0], solid: false }); }
  for (let r = 0; r < 4; r++) box('Bleacher', [-12.5 + r * 0.9, (r + 1) * 0.25, 0], [0.9, (r + 1) * 0.5, 20], '#8d6e63', { pattern: 'planks' });
  box('Mat Pile', [11, 0.6, 10], [3, 1.2, 2], '#3a86ff');
  box('Mat Hide', [11, 0.6, 11.5], [2.4, 1, 1], '#000', { solid: false, opacity: 0, comps: [C('HidingSpot', { style: 'box', view: [0, 0.2, -0.6], exit: [0, 0, 1.3], prompt: 'Hide behind the mats' })] });
  for (let i = 0; i < 6; i++) { const l = place(prefab('locker'), [14.5, 0, 6 + i * 1.1], -90); if (i % 2 === 0) l.components.push(C('HidingSpot', { style: 'locker' })); }
  place(prefab('locker'), [-14.5, 0, -10], 90);
  // side rooms: storage (east, through door at z=-4), locker room (west, z=6)
  box('Storage Floor', [19, -0.1, -4], [8, 0.2, 8], '#8d8d8d', { pattern: 'concrete' }); box('Storage Roof', [19, 3.1, -4], [8, 0.2, 8], '#2a2a32', { solid: false });
  wallX('Storage Wall', -8, 15, 23, 3, '#9aa5b1', [], 'concrete'); wallX('Storage Wall', 0, 15, 23, 3, '#9aa5b1', [], 'concrete'); wallZ('Storage Wall', 23, -8, 0, 3, '#9aa5b1', [], 'concrete');
  for (let i = 0; i < 6; i++) box('Ball', [17 + (i % 3) * 0.7, 0.3, -6.5 + Math.floor(i / 3) * 0.7], [0.5, 0.5, 0.5], ['#ff4f5a', '#ffd23f', '#5cc8ff'][i % 3], { shape: 'sphere', comps: [{ type: 'Rigidbody', bounciness: 0.7 }] });
  box('Locker Floor', [-19, -0.1, 6], [8, 0.2, 8], '#9fc5c9', { pattern: 'tiles' }); box('Locker Roof', [-19, 3.1, 6], [8, 0.2, 8], '#2a2a32', { solid: false });
  wallX('Locker Wall', 2, -23, -15, 3, '#9fc5c9', [], 'tiles'); wallX('Locker Wall', 10, -23, -15, 3, '#9fc5c9', [], 'tiles'); wallZ('Locker Wall', -23, 2, 10, 3, '#9fc5c9', [], 'tiles');
  box('Shower Bench', [-19, 0.25, 6], [3, 0.5, 0.6], '#8d6e63');
  light('Storage Light', [19, 2.8, -4], '#fff1dc', 0.4, 8, 'dying'); light('Locker Light', [-19, 2.8, 6], '#b9fff0', 0.4, 8, 'broken');
  for (const [x, z] of [[-7, -8], [7, -8], [-7, 8], [7, 8]]) light('Gym Light', [x, 7.6, z], '#fff8e7', 0.55, 16, x > 0 && z > 0 ? 'scary' : 'none');
  // trophy case + TV
  box('Trophy Case', [0, 1.3, 15.6], [4, 2.6, 0.6], '#5a3825', { pattern: 'wood' }); box('Case Glass', [0, 1.4, 15.28], [3.6, 2.2, 0.05], '#bfe6ff', { style: 'glass', opacity: 0.35, solid: false });
  const caseT = obj('CaseTrophies', [], [0, 1.6, 15.5]); caseT.active = false;
  for (let i = 0; i < 4; i++) box('Shelf Trophy', [-1.2 + i * 0.8, 0, 0], [0.3, 0.5, 0.3], '#ffd166', { parent: caseT, style: 'metal', shape: 'cylinder', solid: false });
  box('CaseSpot', [0, 1, 14.6], [3, 1.5, 0.6], '#000', { solid: false, opacity: 0, hidden: true, comps: [C('Interactable', { prompt: 'Put the trophies back', range: 2.5, message: 'fill case', once: true })] });
  box('Gym TV', [6, 5.2, 15.8], [3, 1.9, 0.2], '#1b1b22', { rot: [0, 180, 0], comps: [C('TV', { style: 'old', glitch: 0.15, glow: true, power: 'on', range: 30, subtitles: false, shows: [{ name: 'pickles', when: 'start', value: '', kind: 'character', character: PICKLES, text: 'HEADMASTER PICKLES - LIVE', bg: '#2f5a3a', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] })] }).name = 'Gym TV';
  // trophies
  const tr = (pos) => { const t = box('Golden Trophy', pos, [0.35, 0.5, 0.35], '#ffd166', { style: 'metal', shape: 'cylinder', solid: false, comps: [C('Item', { name: 'Golden Trophy', icon: '🏆', desc: '"STATE CHAMPIONS". Coach Rumble\'s pride and joy.', sound: 'coin' }), C('Mover', { motion: 'spin', speed: 90 })] }); box('Trophy Cup', [0, 0.7, 0], [1.8, 0.6, 1.8], '#ffd166', { parent: t, style: 'metal', shape: 'sphere', solid: false }); return t; };
  tr([-11.6, 1.3, -7]); tr([20.5, 0.4, -6.8]); tr([-21, 0.75, 8.5]); tr([0, 0.35, -14.5]);
  // Coach Rumble
  const rb = person(RUMBLE, 'Rumble', [0, 0, 8], 180, 'monster');
  rb.transform.scale = [1.35, 1.35, 1.35];
  Object.assign(rb.components.find(c => c.type === 'AIBrain'), { start: 'Idle', sight: 12, fov: 110, hearing: 14, turnSpeed: 7, states: [
    { name: 'Idle', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Patrol', action: 'wander', target: '', speed: 2.4, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Chase' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 5, anim: 'auto', text: 'NO RUNNING IN MY GYM!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'lost', value: 3, then: 'goto', to: 'Search' }, { when: 'chance', value: 10, then: 'sound', to: 'beep' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: 'Where are you, cadet?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 6, then: 'goto', to: 'Patrol' }] }] });
  person(RAY, 'Coach Ray', [0, 0, 12.5], 180, 'npc', { hidden: true, static: true }).transform.scale = [1.2, 1.2, 1.2];
  obj('Rumble Mark', [], [0, 0.1, 12.5]);
  camShot('Shot Gym', [0, 4, -12]); camShot('Shot TV', [5, 4.2, 10.5]); camShot('Shot Rumble', [0, 2.3, 4]); camShot('Shot Case', [2.4, 2, 10]);
  fp([0, 1, -12], 0);
  ui('GoalText', 'Find the trophies', 'top-right', 22, 22, 18, { font: 'clean' });
  ui('TrophyText', 'Trophies: 0 / 4', 'top-left', 22, 20, 22);
  cut('Gym Intro', [
    { type: 'fade', to: 'black', seconds: 0 }, cam('Shot Gym', 'Rumble'), { type: 'fade', to: 'clear', seconds: 1.2 },
    { type: 'title', small: 'Part 2', text: 'THE GYM', seconds: 3, together: true }, { type: 'wait', seconds: 3 },
    cam('Shot TV', 'Gym TV', 'glide', 2),
    say('Headmaster Pickles', 'WELL, WELL. You "helped" Melody. How... thoughtful. I\'m SO proud of you. (I am not.)'),
    say('Headmaster Pickles', 'Meet Coach Rumble. He lost his team\'s four golden trophies thirty years ago and he has been VERY grumpy ever since.'),
    say('Headmaster Pickles', 'Oh, and one tiny rule: NO. RUNNING. He can hear you from across the gym. Toodle-oo!'),
    cam('Shot Rumble', 'Rumble', 'glide', 1.4), { type: 'sound', name: 'beep' }, { type: 'shake', strength: 0.3, seconds: 0.6 },
    say('Coach Rumble', 'WHO\'S IN MY GYM?! DROP AND GIVE ME TWENTY!!!', { seconds: 1.6 }),
    { type: 'message', text: 'go' }, { type: 'camera', move: 'player', seconds: 0.8 }
  ]);
  obj('Gym Intro Trigger', [C('CutsceneTrigger', { cutscene: 'Gym Intro', trigger: 'start' })]);
  obj('Gym Starter', [scr(script('Gym Starter', 'when message "Gym Intro finished"\n    Rumble.aiState "Patrol"\nend\n'))]);
  cut('Trophies', [
    cam('Shot Case', 'Trophy Case'), { type: 'move', object: 'Rumble', to: 'Rumble Mark', mode: 'teleport' }, { type: 'rotate', object: 'Rumble', faceTo: 'Trophy Case', seconds: 0 },
    { type: 'music', name: 'lullaby' }, { type: 'wait', seconds: 1 },
    say('Coach Rumble', '...my... my TROPHIES?! The State Champions... *sniff*'),
    say('You', '(you blow Melody\'s whistle)'), { type: 'sound', name: 'beep' },
    { type: 'fade', to: 'white', seconds: 0.8 }, { type: 'hide', object: 'Rumble' }, { type: 'show', object: 'Coach Ray' }, { type: 'fade', to: 'clear', seconds: 1 },
    say('Coach Ray', 'Whoa. I\'m... me again! Coach Ray! I remember EVERYTHING. The team, the trophies... and that rotten Memory Machine.'),
    say('Coach Ray', 'Pickles has been using it to steal everyone\'s favourite memories. He keeps the main machine in the MATH building.'),
    say('Coach Ray', 'Here, take my keycard. It opens the Math building. Go get him, champ!'),
    cam('Shot TV', 'Gym TV', 'glide', 1.5),
    say('Headmaster Pickles', 'WHAT?! Two teachers?! FINE. FINE! Come to the Math building then... and bring a calculator. You\'ll NEED it. MWAHAHA!'),
    { type: 'title', small: 'Next: Part 3 - The Math Building', text: 'PART 2 COMPLETE', seconds: 3.5 },
    { type: 'fade', to: 'black', seconds: 1.2 }
  ], 'scene', 'Math Wing');

  /* ================================================================
   * Scene 5: the Math Wing (Part 3)
   * ================================================================ */
  const SUM = { style: 'horror', species: 'monster', skin: '#ecebe4', height: 1.4, fat: 0, armLen: 1.45, legLen: 1.2, neck: 0.6, headShape: 'square', headSize: 1.25, eyeCount: '6', eyeStyle: 'round', eyeSize: 0.9, eyeColor: '#e63946', brows: 'angry', mouth: 'zigzag', mouthSize: 1.5, teeth: 'sharp', expression: 'crazy', hair: 'messy', hairColor: '#cfcfcf', top: 'sweater', topColor: '#2b2d42', bottom: 'pants', bottomColor: '#2b2d42', extra: 'tie', extraColor: '#ffd23f', posture: 'hunched' };
  const ABACUS = { style: 'cartoon', species: 'human', age: 'old', height: 1.05, skin: '#f1c27d', hair: 'sidepart', hairColor: '#cfcfcf', facialHair: 'mustache', glasses: 'square', top: 'sweater', topColor: '#1f7a8c', bottom: 'pants', bottomColor: '#2b2d42', extra: 'tie', extraColor: '#ffd23f', expression: 'happy', mouth: 'smile' };
  scene('Math Wing', { sky: 'night', fog: true, fogDistance: 35, ambient: 0.35 });
  const math = script('Math Wing', `# Part 3: the vault code and Mr. Sum.
global caught = 0

when start
    playMusic "mystery", 0.4
    GoalText.text = "Find the 4 vault digits on the chalkboards"
end

when message "vault open"
    unlock VaultDoor
    open VaultDoor
    playSound "unlock"
    GoalText.text = "Look inside the vault"
end

when message "picked up Golden Calculator"
    SumDesk.show
    playMusic "chase", 0.3
    Sum.aiState "Chase"
    showMessage "He heard the vault open! RUN!", 3
    GoalText.text = "Put the calculator on Mr. Sum's desk (Room 2)"
end

when message "caught"
    if caught == 0
        caught = 1
        Sum.aiState "Idle"
        Sum.jumpscare
        Player.goTo (0, 1, -10)
        Sum.goTo (0, 0.1, 12)
        showMessage "ZERO out of TEN! ...Try again.", 3
        wait 2
        Sum.aiState "Patrol"
        caught = 0
    end
end

when message "give calculator"
    take "Golden Calculator"
    SumDesk.hide
    Sum.aiState "Idle"
    playCutscene "Calculator"
end
`);
  obj('Math Game', [scr(math)]);
  const MW = '#c9d6c2';
  box('Floor', [0, -0.1, 6], [26, 0.2, 38], '#bfb6a5', { pattern: 'tiles', tiling: 10 }); box('Ceiling', [0, H + 0.1, 6], [26, 0.2, 38], '#2a2a32', { solid: false });
  wallX('South Wall', -12, -12, 12, H, MW, [], 'stripes');
  wallZ('Hall W', -2, -12, 18, H, MW, [{ at: -3, w: 1.6, h: 2.4 }, { at: 9, w: 1.6, h: 2.4 }], 'stripes');
  wallZ('Hall E', 2, -12, 18, H, MW, [{ at: -3, w: 1.6, h: 2.4 }, { at: 9, w: 1.6, h: 2.4 }], 'stripes');
  for (const sx of [-1, 1]) { const a = Math.min(sx * 2, sx * 12), b = Math.max(sx * 2, sx * 12); wallX('Room Wall', -8, a, b, H, MW, [], 'stripes'); wallX('Room Wall', 3, a, b, H, MW, [], 'stripes'); wallX('Room Wall', 15, a, b, H, MW, [], 'stripes'); wallZ('Room Wall', sx * 12, -8, 15, H, MW, [], 'stripes'); }
  wallX('North Wall', 18, -12, -1.2, H, '#5a6670', [], 'metal'); wallX('North Wall', 18, 1.2, 12, H, '#5a6670', [], 'metal');
  box('VaultDoor', [0, 1.2, 18], [2.4, 2.4, 0.3], '#9aa5b1', { style: 'metal', pattern: 'metal', comps: [C('Door', { kind: 'slide', slide: 2.4, locked: true, lockedText: 'A huge steel vault door. There\'s a keypad on the right.', sound: 'unlock' })] });
  sign('Vault Sign', 'VAULT\n(DEFINITELY NO MEMORIES INSIDE)', [0, 2.95, 17.8], 180, 2.6, 0.6, 'security');
  const kp = place(prefab('keypad'), [1.75, 0, 17.8], 180, 'Vault Keypad');
  Object.assign(kp.components.find(c => c.type === 'Keypad'), { code: '4725', style: 'modern', title: 'VAULT: 4 digits', success: 'message', message: 'vault open', target: '' });
  // vault room
  box('Vault Floor', [0, -0.05, 21], [6, 0.1, 6], '#5a6670', { pattern: 'metal' }); wallZ('Vault Wall', -3, 18, 24, H, '#5a6670', [], 'metal'); wallZ('Vault Wall', 3, 18, 24, H, '#5a6670', [], 'metal'); wallX('Vault Wall', 24, -3, 3, H, '#5a6670', [], 'metal');
  box('Pedestal', [0, 0.5, 22], [0.8, 1, 0.8], '#2b2d42', { style: 'metal' });
  box('Golden Calculator', [0, 1.1, 22], [0.35, 0.08, 0.5], '#ffd166', { style: 'metal', solid: false, comps: [C('Item', { name: 'Golden Calculator', icon: '🧮', desc: 'Engraved: "To Mr. Abacus Sum, Teacher of the Year". It still remembers him.', sound: 'magic' })] });
  for (let i = 0; i < 6; i++) box('Memory Jar', [-2.4 + (i % 2) * 4.8, 0.9 + Math.floor(i / 2) * 0.7, 19.5 + Math.floor(i / 2) * 1.6], [0.35, 0.5, 0.35], ['#b38cff', '#5cc8ff', '#7ed957'][i % 3], { shape: 'cylinder', style: 'glow', opacity: 0.8, solid: false });
  light('Vault Light', [0, 3, 21], '#b38cff', 0.8, 8, 'pulse');
  // chalkboards (one digit in each classroom)
  const board = (label, text, x, z, rotY) => { box(label + ' Frame', [x, 1.8, z], [3.4, 1.9, 0.12], '#8d5a2b', { rot: [0, rotY, 0], solid: false }); sign(label, text, [x + Math.sin(rotY * Math.PI / 180) * 0.07, 1.8, z + Math.cos(rotY * Math.PI / 180) * 0.07], rotY, 3.2, 1.7, 'security'); };
  board('Board 1', 'DIGIT 1\nhow many EYES does\nMr. Sum have... minus 2?', -11.8, -2.5, 90);
  board('Board 2', 'DIGIT 2\n3 + 4 = ?', 11.8, -2.5, -90);
  board('Board 3', 'DIGIT 3\n10 / 5 = ?', -11.8, 9, 90);
  board('Board 4', 'DIGIT 4\nhow many song pages\ndid Mrs. Hush lose?', 11.8, 9, -90);
  for (const [x, z0] of [[-7, -7], [7, -7], [-7, 4.5], [7, 4.5]]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) place(prefab('desk'), [x + (c - 0.5) * 3, 0, z0 + 2 + r * 2.6], x < 0 ? 90 : -90);
  sign('Room Sign', 'ROOM 1', [-2.15, 2.75, -3], -90, 1, 0.3, 'modern'); sign('Room Sign', 'ROOM 2', [2.15, 2.75, -3], 90, 1, 0.3, 'modern'); sign('Room Sign', 'ROOM 3', [-2.15, 2.75, 9], -90, 1, 0.3, 'modern'); sign('Room Sign', 'ROOM 4', [2.15, 2.75, 9], 90, 1, 0.3, 'modern');
  place(prefab('teacherdesk'), [9.5, 0, -5.5], -90, 'Sum Teacher Desk');
  box('SumDesk', [9.5, 1, -5.5], [1.6, 1, 1], '#000', { solid: false, opacity: 0, hidden: true, comps: [C('Interactable', { prompt: 'Put the Golden Calculator on his desk', range: 2.6, message: 'give calculator', once: true })] });
  const note = place(prefab('note'), [0, 0, -9.2], 0, 'Sum Note'); note.transform.position = [1.4, 0.9, -9.5];
  Object.assign(note.components.find(c => c.type === 'Popup'), { title: 'A note in neat handwriting', text: 'If anything happens to me, the vault code is the four DIGITS on my four chalkboards, in order (Rooms 1, 2, 3, 4).\n\nRoom 3\'s lights are broken. Bring a flashlight (press F).\n\nDon\'t let Pickles near my Golden Calculator.\n- Mr. A. Sum, Maths', style: 'paper' });
  box('Note Table', [1.4, 0.4, -9.5], [0.8, 0.8, 0.6], '#8d5a2b');
  for (let i = 0; i < 5; i++) { const l = place(prefab('locker'), [-1.6, 0, 0 + i * 1.1], 90); l.components.push(C('HidingSpot', { style: 'locker' })); }
  for (let i = 0; i < 4; i++) { const l = place(prefab('locker'), [1.6, 0, 11 + i * 1.1], -90); if (i % 2 === 0) l.components.push(C('HidingSpot', { style: 'locker' })); }
  light('Hall Light', [0, 3.1, -6], '#e9f5ff', 0.5, 10, 'none'); light('Hall Light', [0, 3.1, 6], '#e9f5ff', 0.45, 10, 'scary'); light('Hall Light', [0, 3.1, 15], '#e9f5ff', 0.4, 10, 'broken');
  light('Room Light', [-7, 3.1, -2.5], '#fff1dc', 0.55, 10); light('Room Light', [7, 3.1, -2.5], '#fff1dc', 0.55, 10); light('Room Light', [7, 3.1, 9], '#fff1dc', 0.4, 10, 'dying');
  const sum = person(SUM, 'Sum', [0, 0, 12], 180, 'monster'); sum.transform.scale = [1.3, 1.3, 1.3];
  Object.assign(sum.components.find(c => c.type === 'AIBrain'), { start: 'Idle', sight: 13, fov: 120, hearing: 9, turnSpeed: 7, states: [
    { name: 'Idle', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Patrol', action: 'wander', target: '', speed: 2.4, anim: 'auto', text: 'one... two... three...', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.8, anim: 'auto', text: 'I SMELL A WRONG ANSWER!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'lost', value: 3, then: 'goto', to: 'Search' }, { when: 'chance', value: 10, then: 'sound', to: 'growl' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3.1, anim: 'auto', text: 'Carry the one...', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 7, then: 'goto', to: 'Patrol' }] }] });
  person(ABACUS, 'Mr. Abacus', [8.2, 0, -5.5], 90, 'npc', { hidden: true, static: true });
  obj('Sum Mark', [], [8.2, 0.1, -5.5]);
  const mtv = box('Math TV', [0, 2.6, -11.85], [2, 1.2, 0.15], '#1b1b22', { solid: false, comps: [C('TV', { style: 'old', glitch: 0.15, glow: true, power: 'on', range: 20, subtitles: false, shows: [{ name: 'pickles', when: 'start', value: '', kind: 'character', character: PICKLES, text: 'PICKLES - LIVE', bg: '#2f5a3a', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] })] });
  camShot('Shot Math TV', [0, 1.8, -8.5]); camShot('Shot Hall', [0, 2.4, -6]); camShot('Shot Desk', [5.5, 1.9, -3.2]);
  fp([0, 1, -10], 0);
  ui('GoalText', 'Find the vault code', 'top-right', 22, 22, 18, { font: 'clean' });
  cut('Math Intro', [
    { type: 'fade', to: 'black', seconds: 0 }, cam('Shot Math TV', 'Math TV'), { type: 'fade', to: 'clear', seconds: 1 },
    { type: 'title', small: 'Part 3', text: 'THE MATH BUILDING', seconds: 3, together: true }, { type: 'wait', seconds: 3 },
    say('Headmaster Pickles', 'Ah, my favourite student! Welcome to MATHS. My dear Mr. Sum guards the vault. He has never, ever lost count.'),
    say('Headmaster Pickles', 'Count your steps, little one. He certainly will. Toodle-oo!'),
    cam('Shot Hall', 'Sum', 'glide', 1.5), { type: 'sound', name: 'growl' },
    say('Mr. Sum', 'ONE... TWO... THREE... FOUR... FIVE... SIX eyes, all watching YOU...', { seconds: 2 }),
    { type: 'camera', move: 'player', seconds: 0.8 }
  ]);
  obj('Math Intro Trigger', [C('CutsceneTrigger', { cutscene: 'Math Intro', trigger: 'start' })]);
  obj('Math Starter', [scr(script('Math Starter', 'when message "Math Intro finished"\n    Sum.aiState "Patrol"\nend\n'))]);
  cut('Calculator', [
    cam('Shot Desk', 'Sum Teacher Desk'), { type: 'move', object: 'Sum', to: 'Sum Mark', mode: 'teleport' }, { type: 'rotate', object: 'Sum', faceTo: 'Sum Teacher Desk', seconds: 0 },
    { type: 'music', name: 'lullaby' }, { type: 'wait', seconds: 0.8 },
    say('Mr. Sum', '...my... calculator? Teacher... of the... Year...'),
    { type: 'fade', to: 'white', seconds: 0.8 }, { type: 'hide', object: 'Sum' }, { type: 'show', object: 'Mr. Abacus' }, { type: 'fade', to: 'clear', seconds: 1 },
    say('Mr. Abacus', 'Goodness gracious. Six eyes! I do apologise, young one. Abacus Sum, maths teacher. Thank you.'),
    say('Mr. Abacus', 'You must know the truth. Pickles wasn\'t always like this. He forgot everything first, his name, his friends, his whole life.'),
    say('Mr. Abacus', 'He built the Memory Machine to get his memories back. But it can only TAKE memories. So it took ours instead.'),
    say('Mr. Abacus', 'The machine\'s heart is in the PHYSICS building. Pull its three memory fuses and everyone gets their memories back. Even him.'),
    { type: 'title', small: 'Next: Part 4 - The Physics Building', text: 'PART 3 COMPLETE', seconds: 3.5 },
    { type: 'fade', to: 'black', seconds: 1.2 }
  ], 'scene', 'Physics Lab');

  /* ================================================================
   * Scene 6: the Physics Lab (Part 4, the finale)
   * ================================================================ */
  const TRON = { style: 'robot', species: 'robot', skin: '#9aa5b1', height: 1.3, fat: 0.8, headShape: 'square', headSize: 1.3, eyeCount: '1', eyeStyle: 'glowing', eyeColor: '#7ed957', eyeSize: 1.8, facialHair: 'mustache', hairColor: '#2b1a12', mouth: 'zigzag', teeth: 'jagged', hat: 'tophat', hatColor: '#2f5a3a', top: 'armor', topColor: '#2f5a3a', bottom: 'none', shoes: 'boots', antenna: true, expression: 'angry', brows: 'angry' };
  const DRONE = { style: 'robot', species: 'robot', skin: '#ff4f5a', height: 0.7, fat: 0.3, headShape: 'round', eyeCount: '1', eyeStyle: 'glowing', eyeColor: '#ffd23f', mouth: 'flat', top: 'none', bottom: 'none', shoes: 'none', antenna: true };
  const PICKLES_KIND = Object.assign({}, PICKLES, { expression: 'happy', mouth: 'smile', brows: 'normal', blush: true });
  scene('Physics Lab', { sky: 'space', fog: false, ambient: 0.85, gravity: -9 });
  const phys = script('Physics Lab', `# Part 4: pull the three memory fuses.
global fuses = 0
global caught = 0

when start
    setGravity -9
    playMusic "battle", 0.35
    GoalText.text = "Pull the 3 Memory Fuses (gravity is broken here!)"
end

when message "fuse"
    fuses = fuses + 1
    FuseText.text = "Memory Fuses: {fuses} / 3"
    playSound "sparks"
    shake 0.4, 0.8
    flickerLights 1
    if fuses == 1
        Fuse1Glow.hide
    end
    if fuses == 2
        Fuse2Glow.hide
    end
    if fuses >= 3
        Fuse3Glow.hide
        BigLever.show
        playMusic "chase", 0.4
        GoalText.text = "Pull the BIG RED LEVER in the middle!"
    end
end

when message "fuse 1"
    Fuse1.hide
    broadcast "fuse"
end

when message "fuse 2"
    Fuse2.hide
    broadcast "fuse"
end

when message "fuse 3"
    Fuse3.hide
    broadcast "fuse"
end

when message "caught"
    if caught == 0
        caught = 1
        Drone1.aiState "Idle"
        Drone2.aiState "Idle"
        jumpscare
        Player.goTo (0, 1, -16)
        Drone1.goTo (-8, 0.1, 6)
        Drone2.goTo (8, 0.1, 6)
        showMessage "FORGET-RAY'D! Your fuses stay pulled. Try again!", 3
        wait 2
        Drone1.aiState "Patrol"
        Drone2.aiState "Patrol"
        caught = 0
    end
end

when message "pull big lever"
    BigLever.hide
    Drone1.aiState "Idle"
    Drone2.aiState "Idle"
    playCutscene "Finale"
end

when message "boom"
    burst "explosion"
    playSound "boom"
    shake 0.8, 1.5
    MachineCore.hide
    Tron.hide
    PicklesHuman.show
end
`);
  obj('Physics Game', [scr(phys)]);
  box('Lab Floor', [0, -0.1, 0], [40, 0.2, 40], '#3a3f4a', { pattern: 'hex', tiling: 10 });
  wallX('Lab Wall', -20, -20, 20, 10, '#5a6670', [], 'metal'); wallX('Lab Wall', 20, -20, 20, 10, '#5a6670', [], 'metal'); wallZ('Lab Wall', -20, -20, 20, 10, '#5a6670', [], 'metal'); wallZ('Lab Wall', 20, -20, 20, 10, '#5a6670', [], 'metal');
  for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [0, -10]]) light('Lab Light', [x, 8, z], '#9fd6ff', 1.2, 26);
  sign('Lab Sign', 'PHYSICS LAB\nGRAVITY: BROKEN (SORRY)', [0, 7, -19.8], 0, 8, 1.6, 'security');
  // the machine in the middle
  box('Machine Base', [0, 0.5, 4], [7, 1, 7], '#2b2d42', { style: 'metal', pattern: 'metal' });
  const core = box('MachineCore', [0, 3.6, 4], [3, 5, 3], '#b38cff', { shape: 'cylinder', style: 'glow', opacity: 0.85 });
  for (let i = 0; i < 4; i++) box('Machine Pipe', [Math.cos(i * 1.57) * 3, 4, 4 + Math.sin(i * 1.57) * 3], [0.4, 8, 0.4], '#9aa5b1', { style: 'metal' });
  light('Core Light', [0, 4, 4], '#b38cff', 1.4, 18, 'pulse');
  const tron = person(TRON, 'Tron', [0, 1, 1.6], 180, 'npc', { static: true }); tron.transform.scale = [2.2, 2.2, 2.2];
  person(PICKLES_KIND, 'PicklesHuman', [0, 1, 1.6], 180, 'npc', { hidden: true, static: true });
  box('BigLever', [0, 0.7, -1.4], [0.25, 1.4, 0.25], '#ff4f5a', { hidden: true, solid: false, rot: [-20, 0, 0], comps: [C('Interactable', { prompt: 'Pull the BIG RED LEVER', range: 3, message: 'pull big lever', once: true })] });
  // three fuses up high, reached with jump pads and moving platforms
  const pad = (x, z, h) => box('Jump Pad', [x, 0.1, z], [1.6, 0.2, 1.6], '#ffd23f', { shape: 'cylinder', style: 'glow', comps: [scr(script('Jump Pad ' + x + z, 'when touch "Player"\n    playSound "jump"\n    Player.jump ' + h + '\nend\n'))] });
  const fuse = (i, x, y, z) => { box('Fuse Shelf', [x, y - 0.3, z], [3, 0.4, 3], '#5a6670', { style: 'metal' }); box('Fuse' + i, [x, y + 0.6, z], [0.5, 1, 0.5], '#2b2d42', { style: 'metal', comps: [C('Interactable', { prompt: 'Pull Memory Fuse ' + i, range: 2.4, message: 'fuse ' + i, once: true })] }); box('Fuse' + i + 'Glow', [x, y + 1.35, z], [0.6, 0.6, 0.6], '#7ed957', { shape: 'sphere', style: 'glow', solid: false }); light('Fuse Light', [x, y + 1.6, z], '#7ed957', 0.7, 6); };
  fuse(1, -15, 4, -12); pad(-11, -12, 6);
  fuse(2, 15, 5, -6); pad(11, -6, 6.5);
  fuse(3, 0, 6.5, 16); pad(-6, 13, 4); { const pl = place(prefab('platform'), [-3.5, 3.4, 15], 0); pl.components.find(c => c.type === 'Path').points = [[0, 0, 0], [0, 2.6, 0]]; }
  box('Ledge', [-6, 2.9, 15.5], [2.5, 0.4, 2.5], '#5a6670', { style: 'metal' });
  for (let i = 0; i < 8; i++) box('Floating Crate', [-16 + i * 4.3, 0.6, 18 - (i % 2) * 34], [1, 1, 1], '#c58b4e', { pattern: 'planks', comps: [{ type: 'Rigidbody' }] });
  // security drones
  const drone = (name, x, z) => { const d = person(DRONE, name, [x, 0, z], 180, 'monster'); d.transform.scale = [1.2, 1.2, 1.2]; Object.assign(d.components.find(c => c.type === 'AIBrain'), { start: 'Idle', sight: 11, fov: 140, hearing: 6, turnSpeed: 9, states: [
    { name: 'Idle', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Patrol', action: 'wander', target: '', speed: 2.6, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.2, anim: 'auto', text: 'FORGET... FORGET...', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'lost', value: 3, then: 'goto', to: 'Patrol' }, { when: 'chance', value: 15, then: 'sound', to: 'beep' }] }] }); return d; };
  drone('Drone1', -8, 6); drone('Drone2', 8, 6);
  // the ending cast
  person(MELODY, 'Melody End', [-3, 0.3, -3], 180, 'npc', { hidden: true, static: true });
  person(RAY, 'Ray End', [-1.5, 0, -3.4], 180, 'npc', { hidden: true, static: true });
  person(ABACUS, 'Abacus End', [1.5, 0, -3.4], 180, 'npc', { hidden: true, static: true });
  person(DOTTIE, 'Dottie End', [4, 0, -6], -90, 'npc', { hidden: true, static: true });
  const van2 = obj('Moon Van', [], [4, 40, -9]); van2.active = false;
  box('Van Body', [0, 1.1, 0], [2.3, 1.5, 4.4], '#ff70a6', { parent: van2, style: 'toon', solid: false }); box('Van Stripe', [0, 1.1, 0], [2.32, 0.3, 4.42], '#ffd166', { parent: van2, solid: false });
  box('Wing', [0, 1.4, 0], [6, 0.12, 1.2], '#ffd166', { parent: van2, solid: false }); for (const [x, z] of [[-1.1, 1.4], [1.1, 1.4], [-1.1, -1.4], [1.1, -1.4]]) box('Wheel', [x, 0.4, z], [0.8, 0.3, 0.8], '#212121', { parent: van2, shape: 'cylinder', rot: [0, 0, 90], solid: false });
  obj('Van Land', [], [4, 0, -9]);
  const ptv = box('Lab TV', [0, 6.5, 12], [4, 2.4, 0.2], '#1b1b22', { rot: [0, 180, 0], solid: false, comps: [C('TV', { style: 'hologram', glitch: 0.3, glow: true, power: 'on', range: 40, subtitles: false, shows: [{ name: 'tron', when: 'start', value: '', kind: 'character', character: TRON, text: 'PICKLES-O-TRON', bg: '#1b2a1b', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] })] });
  camShot('Shot Lab', [0, 5, -16]); camShot('Shot Tron', [0, 3.2, -2]); camShot('Shot Boom', [7, 4, -8]); camShot('Shot Cast', [0, 2, -9]); camShot('Shot Van', [8, 2, -14]);
  fp([0, 1, -16], 0, { jumpHeight: 1.3 });
  ui('GoalText', 'Pull the fuses', 'top-right', 22, 22, 18, { font: 'clean' });
  ui('FuseText', 'Memory Fuses: 0 / 3', 'top-left', 22, 20, 22);
  cut('Physics Intro', [
    { type: 'fade', to: 'black', seconds: 0 }, cam('Shot Lab', 'MachineCore'), { type: 'fade', to: 'clear', seconds: 1.2 },
    { type: 'title', small: 'Part 4', text: 'THE PHYSICS BUILDING', seconds: 3, together: true }, { type: 'wait', seconds: 3 },
    cam('Shot Tron', 'Tron', 'glide', 2), { type: 'sound', name: 'alarm' },
    say('Pickles-O-Tron', 'YOU AGAIN! I plugged MYSELF into the machine. Now I remember EVERYTHING. Everyone\'s everything!'),
    say('Pickles-O-Tron', 'Three teachers "saved". How adorable. My drones will make you forget you ever came here. FORGET-RAYS, ENGAGE!'),
    say('You', '(three glowing fuses, way up high... and the gravity in here feels really floaty...)'),
    { type: 'camera', move: 'player', seconds: 0.8 }
  ]);
  obj('Physics Intro Trigger', [C('CutsceneTrigger', { cutscene: 'Physics Intro', trigger: 'start' })]);
  obj('Physics Starter', [scr(script('Physics Starter', 'when message "Physics Intro finished"\n    Drone1.aiState "Patrol"\n    Drone2.aiState "Patrol"\nend\n'))]);
  cut('Finale', [
    cam('Shot Tron', 'Tron'), say('Pickles-O-Tron', 'NO! NOT THE BIG RED LEVER! Everyone knows you never pull the big red lev-'),
    { type: 'sound', name: 'alarm' }, { type: 'shake', strength: 0.5, seconds: 1.2 }, cam('Shot Boom', 'MachineCore', 'glide', 1),
    { type: 'message', text: 'boom' }, { type: 'fade', to: 'white', seconds: 0.5 }, { type: 'wait', seconds: 0.8 }, { type: 'fade', to: 'clear', seconds: 1.5 },
    { type: 'music', name: 'lullaby' },
    cam('Shot Tron', 'PicklesHuman', 'glide', 1.5),
    say('Headmaster Pickles', '...where am I? Oh. OH. Oh dear. I remember now. All of it. My name, my school... what I did.'),
    say('Headmaster Pickles', 'I was so scared of forgetting, I made everyone else forget instead. I\'m so, so sorry.'),
    { type: 'show', object: 'Melody End' }, { type: 'show', object: 'Ray End' }, { type: 'show', object: 'Abacus End' }, { type: 'sound', name: 'magic' },
    cam('Shot Cast', 'Ray End', 'glide', 1.5),
    say('Melody', 'We remember too, Humphrey. And we remember the kind headmaster you used to be.'),
    say('Coach Ray', 'Twenty laps of apologising, Pickles. Then we\'re good.'),
    say('Mr. Abacus', 'And let\'s rename the school. "Totally Legit Academy" does not add up.'),
    { type: 'show', object: 'Moon Van' }, { type: 'sound', name: 'whoosh' }, cam('Shot Van', 'Moon Van', 'pan', 0.5),
    { type: 'move', object: 'Moon Van', to: 'Van Land', seconds: 3, together: true }, cam('Shot Van', 'Moon Van', 'pan', 3), { type: 'sound', name: 'thud' }, { type: 'shake', strength: 0.4, seconds: 0.5 },
    { type: 'show', object: 'Dottie End' },
    say('Great-Aunt Dottie', 'YOO-HOO! Back from moon bingo! I won a slightly used asteroid! So, sweetie... how was your first day?'),
    say('You', '...'),
    say('You', 'Honestly? Pretty legit.'),
    say('Great-Aunt Dottie', 'Wonderful! Because I signed you up for summer school TOO!'),
    { type: 'fade', to: 'black', seconds: 1.5 },
    { type: 'title', small: 'Thanks for playing', text: 'TOTALLY LEGIT ACADEMY - THE END', seconds: 5 }
  ], 'win', 'You saved the whole school! THE END');

  return p;
};
