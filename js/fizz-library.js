/*!
 * Fizz Studio — built-in library
 * Pictures drawn in code (no downloads), ready-made characters with animation rigs,
 * item definitions and lots of prefabs: school, office, home, nature, horror,
 * vehicles, puzzles and games. Everything here is original and free to use.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzLibraryModule(Fizz) {
  'use strict';
  const Lib = Fizz.Library = Fizz.Library || {};

  /* =================================================================
   * Pictures (drawn with canvas, see-through backgrounds)
   * ================================================================= */
  const INK = '#2a1a12';
  const DRAW = {};
  const P = (g, fill, lw) => { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 8; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } };
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
  const ell = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const shine = (g, x, y, rx, ry) => { ell(g, x, y, rx, ry, -0.5); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); };
  const def = (name, label, cat, w, h, fn) => { DRAW[name] = { label, cat, w, h, fn }; };

  def('monster', 'Grinner (monster)', 'Characters', 256, 384, g => {
    poly(g, [[128, 18], [190, 60], [210, 150], [236, 300], [214, 372], [176, 330], [150, 376], [128, 330], [104, 376], [80, 330], [42, 372], [20, 300], [46, 150], [66, 60]]); P(g, '#2b1f3a', 9);
    poly(g, [[46, 160], [8, 250], [20, 330], [34, 260], [60, 210]]); P(g, '#2b1f3a', 7);
    poly(g, [[210, 160], [248, 250], [236, 330], [222, 260], [196, 210]]); P(g, '#2b1f3a', 7);
    ell(g, 92, 112, 26, 32); P(g, '#fffbe8', 6); ell(g, 164, 112, 26, 32); P(g, '#fffbe8', 6);
    circle(g, 98, 120, 9); P(g, '#ff2b3a', 0); circle(g, 158, 120, 9); P(g, '#ff2b3a', 0);
    g.beginPath(); g.moveTo(58, 180); g.quadraticCurveTo(128, 260, 198, 180); g.quadraticCurveTo(128, 214, 58, 180); P(g, '#140a10', 6);
    g.fillStyle = '#fffbe8'; for (let i = 0; i < 9; i++) { const x = 72 + i * 14; poly(g, [[x, 190 + Math.abs(i - 4) * -2], [x + 7, 210 - Math.abs(i - 4)], [x + 14, 190 + Math.abs(i - 4) * -2]]); g.fill(); }
  });
  def('ghost', 'Ghost', 'Characters', 256, 300, g => {
    g.beginPath(); g.moveTo(40, 280); g.lineTo(40, 120); g.bezierCurveTo(40, 20, 216, 20, 216, 120); g.lineTo(216, 280);
    for (let i = 0; i < 4; i++) g.quadraticCurveTo(216 - i * 44 - 22, 250, 216 - (i + 1) * 44, 280);
    g.closePath(); P(g, '#f6f4ff', 9);
    ell(g, 100, 120, 16, 24); P(g, INK, 0); ell(g, 156, 120, 16, 24); P(g, INK, 0); ell(g, 128, 178, 20, 26); P(g, INK, 0);
    shine(g, 80, 70, 22, 10);
  });
  def('kid', 'Student', 'Characters', 256, 384, g => {
    rr(g, 86, 270, 34, 100, 10); P(g, '#2e4a7a'); rr(g, 136, 270, 34, 100, 10); P(g, '#2e4a7a');
    rr(g, 60, 150, 136, 136, 30); P(g, '#ff4f5a'); rr(g, 34, 160, 32, 100, 14); P(g, '#ff4f5a'); rr(g, 190, 160, 32, 100, 14); P(g, '#ff4f5a');
    circle(g, 128, 92, 66); P(g, '#ffd6b0'); g.beginPath(); g.arc(128, 86, 68, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(196, 60); P(g, '#4a2c1a');
    circle(g, 104, 100, 8); P(g, INK, 0); circle(g, 152, 100, 8); P(g, INK, 0);
    g.beginPath(); g.arc(128, 118, 18, 0.2, Math.PI - 0.2); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  });
  def('teacher', 'Teacher', 'Characters', 256, 400, g => {
    rr(g, 84, 280, 36, 112, 10); P(g, '#3a3a46'); rr(g, 136, 280, 36, 112, 10); P(g, '#3a3a46');
    rr(g, 56, 150, 144, 146, 26); P(g, '#5d7c5a'); poly(g, [[128, 156], [140, 176], [128, 250], [116, 176]]); P(g, '#c22f3b', 5);
    rr(g, 30, 160, 32, 110, 14); P(g, '#5d7c5a'); rr(g, 194, 160, 32, 110, 14); P(g, '#5d7c5a');
    circle(g, 128, 90, 64); P(g, '#e8b48a');
    g.beginPath(); g.arc(128, 80, 66, Math.PI, 0); P(g, '#7a7a7a');
    circle(g, 104, 98, 16); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); circle(g, 152, 98, 16); g.stroke(); g.beginPath(); g.moveTo(120, 98); g.lineTo(136, 98); g.stroke();
    circle(g, 104, 98, 5); P(g, INK, 0); circle(g, 152, 98, 5); P(g, INK, 0);
    g.beginPath(); g.moveTo(108, 128); g.lineTo(148, 128); g.lineWidth = 6; g.stroke();
  });
  def('banana', 'Banana', 'Items', 256, 256, g => {
    g.beginPath(); g.moveTo(60, 60); g.quadraticCurveTo(60, 210, 210, 200); g.quadraticCurveTo(226, 186, 206, 178); g.quadraticCurveTo(100, 170, 92, 56); g.closePath(); P(g, '#ffd84a');
    rr(g, 56, 40, 26, 26, 6); P(g, '#6b4a2a', 6); g.beginPath(); g.moveTo(82, 80); g.quadraticCurveTo(92, 170, 190, 186); g.lineWidth = 5; g.strokeStyle = 'rgba(160,110,0,.5)'; g.stroke();
  });
  def('apple', 'Apple', 'Items', 256, 256, g => {
    g.beginPath(); g.moveTo(128, 70); g.bezierCurveTo(40, 20, 10, 150, 70, 210); g.bezierCurveTo(100, 240, 120, 220, 128, 216); g.bezierCurveTo(136, 220, 156, 240, 186, 210); g.bezierCurveTo(246, 150, 216, 20, 128, 70); P(g, '#e8384a');
    rr(g, 120, 30, 14, 46, 6); P(g, '#6b4a2a', 6); ell(g, 160, 44, 28, 14, -0.4); P(g, '#5fbf4a', 6); shine(g, 82, 110, 18, 30);
  });
  def('coin', 'Coin', 'Items', 256, 256, g => {
    circle(g, 128, 128, 104); P(g, '#ffc83d', 10); circle(g, 128, 128, 78); P(g, '#ffd96b', 6);
    poly(g, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 22 : 50, a = i / 10 * Math.PI * 2 - Math.PI / 2; return [128 + Math.cos(a) * r, 130 + Math.sin(a) * r]; })); P(g, '#ffb21f', 6); shine(g, 82, 80, 22, 12);
  });
  def('key', 'Key', 'Items', 256, 256, g => {
    circle(g, 78, 128, 50); P(g, '#ffc83d', 9); circle(g, 78, 128, 20); g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    rr(g, 120, 114, 116, 28, 8); P(g, '#ffc83d', 8); rr(g, 196, 136, 18, 34, 4); P(g, '#ffc83d', 7); rr(g, 168, 136, 16, 26, 4); P(g, '#ffc83d', 7);
  });
  def('keycard', 'Keycard', 'Items', 256, 256, g => {
    rr(g, 30, 60, 196, 136, 18); P(g, '#5cc8ff', 9); rr(g, 50, 84, 60, 70, 8); P(g, '#fbf1e3', 6); circle(g, 80, 108, 14); P(g, '#e8b48a', 5);
    rr(g, 126, 90, 80, 12, 6); P(g, INK, 0); rr(g, 126, 116, 60, 10, 5); P(g, INK, 0); rr(g, 30, 160, 196, 18, 0); P(g, '#2a6a9a', 0);
  });
  def('battery', 'Battery', 'Items', 256, 256, g => {
    rr(g, 70, 50, 116, 180, 18); P(g, '#3a3a46', 9); rr(g, 104, 26, 48, 28, 8); P(g, '#c0c0c8', 7); rr(g, 70, 50, 116, 70, 18); P(g, '#9be564', 0);
    poly(g, [[136, 100], [106, 150], [128, 150], [118, 196], [152, 136], [130, 136]]); P(g, '#ffd23f', 6);
  });
  def('note', 'Note', 'Items', 256, 256, g => {
    poly(g, [[44, 30], [196, 24], [216, 220], [62, 232]]); P(g, '#fbf3df', 8);
    g.strokeStyle = '#b7a684'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(70, 70 + i * 26); g.lineTo(190 + i * 2, 66 + i * 26); g.stroke(); }
    g.strokeStyle = '#c22f3b'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 196); g.quadraticCurveTo(120, 170, 170, 196); g.stroke();
  });
  def('heart', 'Heart', 'Items', 256, 256, g => { g.beginPath(); g.moveTo(128, 222); g.bezierCurveTo(10, 140, 30, 30, 128, 80); g.bezierCurveTo(226, 30, 246, 140, 128, 222); P(g, '#ff4f6a', 9); shine(g, 82, 92, 20, 12); });
  def('star', 'Star', 'Items', 256, 256, g => { poly(g, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 46 : 110, a = i / 10 * Math.PI * 2 - Math.PI / 2; return [128 + Math.cos(a) * r, 136 + Math.sin(a) * r]; })); P(g, '#ffd23f', 9); shine(g, 104, 90, 16, 9); });
  def('gem', 'Gem', 'Items', 256, 256, g => { poly(g, [[70, 60], [186, 60], [230, 110], [128, 226], [26, 110]]); P(g, '#5cc8ff', 9); poly(g, [[70, 60], [100, 110], [26, 110]]); P(g, '#a8e6ff', 0); poly(g, [[100, 110], [156, 110], [128, 226]]); P(g, '#2f9ee0', 0); poly(g, [[70, 60], [186, 60], [230, 110], [128, 226], [26, 110]]); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); });
  def('pizza', 'Pizza', 'Items', 256, 256, g => { poly(g, [[30, 50], [226, 50], [128, 232]]); P(g, '#ffcf5a', 9); rr(g, 22, 34, 212, 30, 14); P(g, '#d38b3a', 8); for (const [x, y] of [[90, 90], [150, 100], [124, 150], [110, 112]]) { circle(g, x, y, 15); P(g, '#d0343c', 5); } });
  def('soda', 'Soda can', 'Items', 256, 256, g => { rr(g, 76, 34, 104, 192, 22); P(g, '#e8384a', 9); rr(g, 76, 100, 104, 50, 0); P(g, '#fbf1e3', 0); g.fillStyle = '#e8384a'; g.font = '400 34px "Lilita One", sans-serif'; g.textAlign = 'center'; g.fillText('FIZZ', 128, 138); rr(g, 76, 34, 104, 192, 22); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); shine(g, 100, 70, 10, 24); });
  def('water', 'Water bottle', 'Items', 256, 256, g => { rr(g, 104, 18, 48, 30, 8); P(g, '#2e6ad1', 7); rr(g, 78, 46, 100, 190, 30); P(g, 'rgba(160,220,255,.9)', 9); rr(g, 78, 110, 100, 56, 0); P(g, '#5cc8ff', 0); shine(g, 102, 90, 10, 30); });
  def('burger', 'Burger', 'Items', 256, 256, g => { g.beginPath(); g.arc(128, 130, 98, Math.PI, 0); P(g, '#e8a24a', 9); rr(g, 24, 128, 208, 22, 10); P(g, '#6fd04a', 6); rr(g, 30, 146, 196, 34, 14); P(g, '#7a3f1f', 7); rr(g, 30, 176, 196, 40, 18); P(g, '#e8a24a', 8); for (const x of [80, 120, 160]) { ell(g, x, 80, 6, 4); P(g, '#fff4d0', 0); } });
  def('mushroom', 'Mushroom', 'Nature', 256, 256, g => { rr(g, 96, 120, 64, 110, 20); P(g, '#fbf1e3', 8); g.beginPath(); g.arc(128, 136, 104, Math.PI, 0); g.closePath(); P(g, '#e8384a', 9); for (const [x, y, r] of [[80, 96, 16], [140, 72, 20], [186, 110, 14], [118, 116, 10]]) { circle(g, x, y, r); P(g, '#fbf1e3', 0); } });
  def('flower', 'Flower', 'Nature', 256, 256, g => { rr(g, 122, 120, 12, 120, 6); P(g, '#4fa84a', 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; circle(g, 128 + Math.cos(a) * 44, 100 + Math.sin(a) * 44, 32); P(g, '#ff8fbf', 7); } circle(g, 128, 100, 30); P(g, '#ffd23f', 7); });
  def('tree', 'Tree', 'Nature', 256, 320, g => { rr(g, 106, 200, 44, 116, 10); P(g, '#7a4f2a', 8); circle(g, 80, 150, 64); P(g, '#4faf4a', 8); circle(g, 176, 150, 64); P(g, '#4faf4a', 8); circle(g, 128, 92, 80); P(g, '#5fc95a', 8); shine(g, 100, 60, 22, 12); });
  def('pine', 'Pine tree', 'Nature', 256, 360, g => { rr(g, 110, 290, 36, 66, 6); P(g, '#7a4f2a', 8); for (let i = 0; i < 3; i++) { poly(g, [[128, 20 + i * 80], [220 - i * -10, 160 + i * 70], [36 + i * -10, 160 + i * 70]]); P(g, ['#3a8f5a', '#2f7d4d', '#276b42'][i], 8); } });
  def('bush', 'Bush', 'Nature', 256, 200, g => { for (const [x, y, r] of [[70, 130, 56], [186, 130, 56], [128, 96, 70]]) { circle(g, x, y, r); P(g, '#4faf4a', 8); } circle(g, 100, 120, 8); P(g, '#e8384a', 4); circle(g, 160, 100, 8); P(g, '#e8384a', 4); });
  def('rock', 'Rock', 'Nature', 256, 200, g => { poly(g, [[30, 180], [50, 100], [110, 50], [190, 70], [230, 140], [220, 184]]); P(g, '#9aa0a8', 9); poly(g, [[110, 50], [190, 70], [150, 110]]); P(g, '#b9bec5', 0); });
  def('cloud', 'Cloud', 'Nature', 320, 200, g => { for (const [x, y, r] of [[90, 120, 56], [160, 90, 70], [236, 120, 56]]) { circle(g, x, y, r); P(g, '#ffffff', 0); } rr(g, 40, 120, 250, 56, 28); P(g, '#ffffff', 0); });
  def('bird', 'Flappy bird', '2D games', 256, 200, g => { ell(g, 120, 104, 90, 74); P(g, '#ffd23f', 9); ell(g, 90, 118, 40, 26, -0.3); P(g, '#fff1a8', 7); circle(g, 160, 76, 28); P(g, '#ffffff', 7); circle(g, 168, 78, 11); P(g, INK, 0); poly(g, [[196, 108], [244, 116], [196, 136]]); P(g, '#ff7a2e', 7); });
  def('pipe', 'Pipe', '2D games', 160, 512, g => { rr(g, 22, 40, 116, 470, 0); P(g, '#5fc95a', 9); rr(g, 8, 6, 144, 56, 10); P(g, '#5fc95a', 9); rr(g, 40, 70, 18, 430, 8); P(g, 'rgba(255,255,255,.4)', 0); });
  def('crate', 'Crate', 'Gameplay', 256, 256, g => { rr(g, 24, 24, 208, 208, 12); P(g, '#c58b4e', 10); g.lineWidth = 10; g.strokeStyle = INK; g.beginPath(); g.moveTo(24, 24); g.lineTo(232, 232); g.moveTo(232, 24); g.lineTo(24, 232); g.stroke(); rr(g, 24, 24, 208, 208, 12); g.stroke(); });
  def('sword', 'Sword', 'Gameplay', 256, 256, g => { poly(g, [[200, 20], [236, 20], [236, 56], [110, 182], [74, 146]]); P(g, '#dfe6ee', 8); rr(g, 50, 150, 70, 22, 8); g.save(); g.translate(92, 164); g.rotate(-Math.PI / 4); g.translate(-92, -164); P(g, '#8a5a2b', 7); g.restore(); circle(g, 50, 206, 22); P(g, '#ffc83d', 7); });
  def('potion', 'Potion', 'Items', 256, 256, g => { rr(g, 104, 26, 48, 44, 8); P(g, '#c58b4e', 7); g.beginPath(); g.moveTo(104, 70); g.lineTo(104, 100); g.bezierCurveTo(20, 130, 40, 236, 128, 236); g.bezierCurveTo(216, 236, 236, 130, 152, 100); g.lineTo(152, 70); g.closePath(); P(g, '#c58bff', 9); shine(g, 92, 160, 14, 26); });
  def('skull', 'Skull', 'Horror', 256, 256, g => { g.beginPath(); g.arc(128, 110, 86, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(176, 230); g.lineTo(80, 230); g.closePath(); P(g, '#f4efe2', 9); ell(g, 94, 120, 24, 28); P(g, INK, 0); ell(g, 162, 120, 24, 28); P(g, INK, 0); poly(g, [[128, 150], [116, 176], [140, 176]]); P(g, INK, 0); });
  def('eye', 'Creepy eye', 'Horror', 256, 160, g => { g.beginPath(); g.moveTo(16, 80); g.quadraticCurveTo(128, -20, 240, 80); g.quadraticCurveTo(128, 180, 16, 80); P(g, '#fffbe8', 9); circle(g, 128, 80, 46); P(g, '#c22f3b', 6); circle(g, 128, 80, 18); P(g, '#140a10', 0); });
  def('poster', 'Missing poster', 'Horror', 220, 300, g => { rr(g, 10, 10, 200, 280, 4); P(g, '#fbf3df', 7); g.fillStyle = '#c22f3b'; g.font = '400 38px "Lilita One", sans-serif'; g.textAlign = 'center'; g.fillText('MISSING', 110, 56); rr(g, 50, 74, 120, 130, 6); P(g, '#d8cdb5', 5); circle(g, 110, 126, 30); P(g, '#e8b48a', 5); g.fillStyle = INK; g.font = '700 16px "Nunito", sans-serif'; g.fillText('HAVE YOU SEEN ME?', 110, 236); g.fillText('Last seen: Room 13', 110, 262); });
  def('exclaim', 'Exclamation', 'Gameplay', 128, 256, g => { rr(g, 40, 16, 48, 160, 22); P(g, '#ffd23f', 8); circle(g, 64, 216, 26); P(g, '#ffd23f', 8); });
  def('arrow', 'Arrow sign', 'Gameplay', 256, 200, g => { poly(g, [[20, 70], [150, 70], [150, 30], [236, 100], [150, 170], [150, 130], [20, 130]]); P(g, '#9be564', 9); });
  def('fire', 'Flame', 'Gameplay', 200, 256, g => { g.beginPath(); g.moveTo(100, 16); g.bezierCurveTo(200, 110, 190, 240, 100, 240); g.bezierCurveTo(10, 240, 0, 110, 100, 16); P(g, '#ff6a1f', 9); g.beginPath(); g.moveTo(100, 100); g.bezierCurveTo(150, 150, 150, 226, 100, 226); g.bezierCurveTo(50, 226, 50, 150, 100, 100); P(g, '#ffd23f', 0); });
  def('door', 'Door', 'Gameplay', 200, 320, g => { rr(g, 20, 10, 160, 300, 6); P(g, '#a8693a', 9); rr(g, 42, 34, 116, 110, 4); P(g, '#8f5730', 6); rr(g, 42, 168, 116, 116, 4); P(g, '#8f5730', 6); circle(g, 150, 166, 10); P(g, '#ffc83d', 5); });
  def('cat', 'Cat', 'Characters', 256, 256, g => { poly(g, [[50, 40], [90, 90], [60, 120]]); P(g, '#ff9d2e', 7); poly(g, [[206, 40], [166, 90], [196, 120]]); P(g, '#ff9d2e', 7); ell(g, 128, 140, 96, 84); P(g, '#ff9d2e', 9); circle(g, 96, 130, 12); P(g, INK, 0); circle(g, 160, 130, 12); P(g, INK, 0); poly(g, [[118, 156], [138, 156], [128, 168]]); P(g, '#ff6f9e', 4); });
  def('slime', 'Slime', 'Characters', 256, 220, g => { g.beginPath(); g.moveTo(20, 200); g.bezierCurveTo(10, 60, 246, 60, 236, 200); g.closePath(); P(g, '#7ee07a', 9); circle(g, 98, 130, 14); P(g, INK, 0); circle(g, 158, 130, 14); P(g, INK, 0); shine(g, 80, 96, 22, 12); });

  const spriteCache = new Map(), urlCache = new Map();
  Lib.sprites = Object.keys(DRAW).map(k => ({ id: k, name: DRAW[k].label, cat: DRAW[k].cat }));
  Lib.spriteCanvas = function (name) {
    const n = String(name).toLowerCase();
    if (spriteCache.has(n)) return spriteCache.get(n);
    const d = DRAW[n] || DRAW.exclaim;
    const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
    const g = c.getContext('2d'); g.lineCap = 'round';
    d.fn(g, d.w, d.h);
    spriteCache.set(n, c);
    return c;
  };
  Lib.spriteURL = function (name) { const n = String(name).toLowerCase(); if (!urlCache.has(n)) urlCache.set(n, Lib.spriteCanvas(n).toDataURL('image/png')); return urlCache.get(n); };

  /* =================================================================
   * Items (what they do when used)
   * ================================================================= */
  Lib.items = {
    Apple: { icon: '🍎', picture: 'builtin:apple', use: 'eat', value: 20, desc: 'Crunchy. Fills hunger a bit.' },
    Banana: { icon: '🍌', picture: 'builtin:banana', use: 'eat', value: 15, desc: 'A banana. Someone keeps leaving these around…' },
    Burger: { icon: '🍔', picture: 'builtin:burger', use: 'eat', value: 45, desc: 'A big burger.' },
    Pizza: { icon: '🍕', picture: 'builtin:pizza', use: 'eat', value: 35, desc: 'Cafeteria pizza.' },
    Mushroom: { icon: '🍄', picture: 'builtin:mushroom', use: 'eat', value: 10, desc: 'Probably safe to eat.' },
    Berries: { icon: '🫐', use: 'eat', value: 8, desc: 'Wild berries.' },
    'Cooked Meat': { icon: '🍖', use: 'eat', value: 40, desc: 'Cooked on a campfire.' },
    Bread: { icon: '🍞', use: 'eat', value: 25, desc: 'Fresh bread.' },
    Water: { icon: '💧', picture: 'builtin:water', use: 'drink', value: 40, desc: 'A bottle of water.' },
    Soda: { icon: '🥤', picture: 'builtin:soda', use: 'energy', value: 30, desc: 'Fizzy! Gives energy.' },
    Coffee: { icon: '☕', use: 'energy', value: 50, desc: 'For tired office workers.' },
    Medkit: { icon: '🩹', use: 'heal', value: 50, desc: 'Heals you.' },
    Bandage: { icon: '🩹', use: 'heal', value: 20, desc: 'Heals a little.' },
    Potion: { icon: '🧪', picture: 'builtin:potion', use: 'heal', value: 35, desc: 'A healing potion.' },
    Battery: { icon: '🔋', picture: 'builtin:battery', use: 'battery', value: 50, desc: 'Charges the flashlight.' },
    Flashlight: { icon: '🔦', use: 'light', consume: false, desc: 'Right-click to switch it on and off.' },
    Coin: { icon: '🪙', picture: 'builtin:coin', use: 'money', value: 1, desc: 'Money!' },
    Gem: { icon: '💎', picture: 'builtin:gem', use: 'money', value: 25, desc: 'Worth a lot.' },
    Key: { icon: '🔑', picture: 'builtin:key', desc: 'Opens a locked door.' },
    'Red Key': { icon: '🔑', color: '#e8384a', desc: 'Opens the red door.' },
    'Blue Key': { icon: '🔑', color: '#5cc8ff', desc: 'Opens the blue door.' },
    Keycard: { icon: '💳', picture: 'builtin:keycard', desc: 'Opens security doors.' },
    Note: { icon: '📝', picture: 'builtin:note', desc: 'A note.' },
    'Red Marker': { icon: '🖍️', color: '#d0343c', desc: 'Draw on whiteboards.' },
    'Blue Marker': { icon: '🖍️', color: '#2f6fd8', desc: 'Draw on whiteboards.' },
    'Black Marker': { icon: '🖍️', color: '#1b2330', desc: 'Draw on whiteboards.' },
    'Green Marker': { icon: '🖍️', color: '#2f9e4a', desc: 'Draw on whiteboards.' },
    Wood: { icon: '🪵', desc: 'For building and campfires.' },
    Stone: { icon: '🪨', desc: 'For tools.' },
    Iron: { icon: '⛓️', desc: 'Shiny metal.' },
    Sword: { icon: '🗡️', picture: 'builtin:sword', desc: 'A trusty sword.' },
    Pickaxe: { icon: '⛏️', desc: 'Mines rocks.' },
    Axe: { icon: '🪓', desc: 'Chops trees.' }
  };

  /* =================================================================
   * Object building helpers
   * ================================================================= */
  function builder() {
    const list = [];
    return {
      list,
      add(name, comps, tr, parent) { const o = Fizz.newObject(name, comps, tr); if (parent) o.parent = parent.id; list.push(o); return o; }
    };
  }
  const M = (shape, color, extra) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, extra || {});
  const COL = extra => Object.assign({ type: 'Collider' }, extra || {});
  const RB = extra => Object.assign({ type: 'Rigidbody' }, extra || {});
  Lib.M = M;

  /* =================================================================
   * Characters (all with a Character Rig)
   * ================================================================= */
  const HUMAN = { head: 'Head', body: 'Body', armL: 'Arm L', armR: 'Arm R', legL: 'Leg L', legR: 'Leg R', mouth: 'Mouth', style: 'human' };
  function humanoid(o) {
    const b = builder();
    const h = o.height || 1;
    const comps = [COL({ shape: 'capsule', size: [0.8, 2 * h, 0.8] })];
    if (o.physics !== false) comps.push(RB({ mass: 3, friction: 0, bounciness: 0, freezeRotation: [true, true, true] }));
    comps.push(Object.assign({ type: 'Rig' }, HUMAN, { idle: o.idle || 'idle' }));
    const r = b.add(o.name, comps, { position: [0, h, 0] });
    r.tag = o.tag || '';
    const P = (name, shape, color, pos, scale, parent, extra) => b.add(name, [M(shape, color, extra)], { position: pos, scale }, parent || r);
    const foot = -h;
    const legH = 0.78 * h * (o.legs || 1), bodyH = 0.8 * h, bw = o.wide || 0.7;
    P('Leg L', 'cube', o.pants, [-0.17 * bw / 0.7, foot + legH / 2, 0], [0.27 * bw / 0.7, legH, 0.3]);
    P('Leg R', 'cube', o.pants, [0.17 * bw / 0.7, foot + legH / 2, 0], [0.27 * bw / 0.7, legH, 0.3]);
    if (o.shoes) { P('Shoe L', 'cube', o.shoes, [-0.17 * bw / 0.7, foot + 0.06, 0.04], [0.29, 0.12, 0.38]); P('Shoe R', 'cube', o.shoes, [0.17 * bw / 0.7, foot + 0.06, 0.04], [0.29, 0.12, 0.38]); }
    const by = foot + legH + bodyH / 2;
    const body = P('Body', 'cube', o.shirt, [0, by, 0], [bw, bodyH, 0.42]);
    const armLen = (o.arms || 1) * 0.74 * h;
    P('Arm L', 'cube', o.sleeve || o.shirt, [-(bw / 2 + 0.12), by + bodyH / 2 - armLen / 2, 0], [0.2, armLen, 0.24]);
    P('Arm R', 'cube', o.sleeve || o.shirt, [bw / 2 + 0.12, by + bodyH / 2 - armLen / 2, 0], [0.2, armLen, 0.24]);
    const hs = o.headSize || 0.52;
    const head = P('Head', o.headShape || 'cube', o.skin, [0, by + bodyH / 2 + hs / 2 + 0.03, 0], [hs, hs * 0.96, hs * 0.92]);
    const eyeC = o.eyes || '#1b1b1b';
    b.add('Eye L', [M('sphere', eyeC, o.glowEyes ? { style: 'glow' } : null)], { position: [-0.22, 0.08, 0.5], scale: [0.17, 0.22, 0.08] }, head);
    b.add('Eye R', [M('sphere', eyeC, o.glowEyes ? { style: 'glow' } : null)], { position: [0.22, 0.08, 0.5], scale: [0.17, 0.22, 0.08] }, head);
    b.add('Mouth', [M('cube', o.mouth || '#5a2a2a')], { position: [0, -0.24, 0.5], scale: [o.mouthW || 0.36, 0.14, 0.05] }, head);
    if (o.hair) b.add('Hair', [M('cube', o.hair)], { position: [0, 0.44, -0.02], scale: [1.08, 0.26, 1.1] }, head);
    if (o.longHair) b.add('Hair Back', [M('cube', o.hair)], { position: [0, -0.1, -0.5], scale: [1.08, 0.9, 0.18] }, head);
    if (o.glasses) { b.add('Glasses', [M('cube', '#1b1b1b')], { position: [0, 0.1, 0.52], scale: [0.86, 0.07, 0.04] }, head); }
    if (o.tie) b.add('Tie', [M('cube', o.tie)], { position: [0, 0.1, 0.52], scale: [0.14, 0.7, 0.04] }, body);
    if (o.cap) b.add('Cap', [M('cylinder', o.cap)], { position: [0, 0.55, 0.05], scale: [1.1, 0.18, 1.15] }, head);
    if (o.backpack) b.add('Backpack', [M('cube', o.backpack)], { position: [0, -0.05, -0.75], scale: [0.8, 0.8, 0.5] }, body);
    if (o.antenna) { const an = b.add('Antenna', [M('cylinder', '#8a8f98')], { position: [0, 0.68, 0], scale: [0.08, 0.4, 0.08] }, head); b.add('Antenna Tip', [M('sphere', '#ff4f5a', { style: 'glow' })], { position: [0, 0.6, 0], scale: [2.4, 0.5, 2.4] }, an); }
    if (o.extra) o.extra(b, r, { head, body, P });
    return b.list;
  }
  function animal(o) {
    const b = builder();
    const comps = [COL({ shape: 'box', size: [0.6, 0.8, 1.1] })];
    if (o.physics !== false) comps.push(RB({ mass: 2, friction: 0, bounciness: 0, freezeRotation: [true, true, true] }));
    comps.push({ type: 'Rig', head: 'Head', body: 'Body', legL: 'Leg FL', legR: 'Leg FR', legL2: 'Leg BL', legR2: 'Leg BR', tail: 'Tail', mouth: 'Mouth', style: 'animal' });
    const r = b.add(o.name, comps, { position: [0, 0.4, 0] });
    const P = (name, shape, color, pos, scale, parent) => b.add(name, [M(shape, color)], { position: pos, scale }, parent || r);
    P('Body', 'cube', o.fur, [0, 0.02, 0], [0.5, 0.38, 0.9]);
    for (const [n, x, z] of [['Leg FL', -0.16, 0.32], ['Leg FR', 0.16, 0.32], ['Leg BL', -0.16, -0.32], ['Leg BR', 0.16, -0.32]]) P(n, 'cube', o.legs || o.fur, [x, -0.25, z], [0.13, 0.32, 0.13]);
    const head = P('Head', 'cube', o.fur, [0, 0.3, 0.52], [0.4, 0.36, 0.38]);
    b.add('Eye L', [M('sphere', '#1b1b1b')], { position: [-0.24, 0.12, 0.5], scale: [0.16, 0.18, 0.08] }, head);
    b.add('Eye R', [M('sphere', '#1b1b1b')], { position: [0.24, 0.12, 0.5], scale: [0.16, 0.18, 0.08] }, head);
    b.add('Nose', [M('sphere', '#2a1a12')], { position: [0, -0.06, 0.55], scale: [0.2, 0.14, 0.1] }, head);
    b.add('Mouth', [M('cube', '#5a2a2a')], { position: [0, -0.3, 0.5], scale: [0.36, 0.1, 0.05] }, head);
    for (const x of [-0.32, 0.32]) b.add('Ear', [M(o.ears === 'pointy' ? 'cone' : 'cube', o.ear || o.fur)], { position: [x, 0.55, -0.1], scale: o.ears === 'pointy' ? [0.3, 0.4, 0.2] : [0.18, 0.4, 0.3] }, head);
    P('Tail', 'cube', o.tailColor || o.fur, [0, 0.12, -0.55], [0.09, 0.09, 0.34]);
    return b.list;
  }
  Lib.characters = [
    { id: 'kid', name: 'Student', icon: '🧒', make: (c) => humanoid({ name: c.name || 'Student', skin: '#ffd6b0', shirt: c.color || '#ff4f5a', pants: '#2e4a7a', shoes: '#fbf1e3', hair: '#4a2c1a', backpack: '#ffd23f', height: 0.85, headSize: 0.58 }) },
    { id: 'girl', name: 'Student (long hair)', icon: '👧', make: (c) => humanoid({ name: c.name || 'Student', skin: '#c98d62', shirt: c.color || '#5cc8ff', pants: '#3a2c5a', shoes: '#ff4f5a', hair: '#1b1b1b', longHair: true, height: 0.85, headSize: 0.58 }) },
    { id: 'teacher', name: 'Teacher', icon: '👩‍🏫', make: (c) => humanoid({ name: c.name || 'Teacher', skin: '#e8b48a', shirt: c.color || '#5d7c5a', pants: '#3a3a46', shoes: '#2a1a12', hair: '#7a7a7a', glasses: true, tie: '#c22f3b', height: 1.05 }) },
    { id: 'principal', name: 'Principal', icon: '🧑‍💼', make: (c) => humanoid({ name: c.name || 'Principal', skin: '#8a5a3c', shirt: c.color || '#26324a', pants: '#1b2330', shoes: '#111', hair: '#1b1b1b', tie: '#ffd23f', height: 1.1, wide: 0.82 }) },
    { id: 'janitor', name: 'Janitor', icon: '🧹', make: (c) => humanoid({ name: c.name || 'Janitor', skin: '#f0c49a', shirt: c.color || '#4b6a8a', pants: '#4b6a8a', shoes: '#2a1a12', cap: '#2e4a7a', height: 1.05, wide: 0.78 }) },
    { id: 'office', name: 'Office worker', icon: '👨‍💻', make: (c) => humanoid({ name: c.name || 'Worker', skin: '#ffd6b0', shirt: c.color || '#f4f4f0', pants: '#3a3a46', shoes: '#2a1a12', hair: '#8a5a2b', tie: '#2f6fd8', glasses: true, height: 1 }) },
    { id: 'villager', name: 'Villager', icon: '🧑‍🌾', make: (c) => humanoid({ name: c.name || 'Villager', skin: '#e8b48a', shirt: c.color || '#9be564', sleeve: '#d8cdb5', pants: '#7a4f2a', shoes: '#4a2c1a', hair: '#c58b4e', height: 1 }) },
    { id: 'knight', name: 'Knight', icon: '🛡️', make: (c) => humanoid({ name: c.name || 'Knight', skin: '#b9c1c9', shirt: c.color || '#9aa4ae', pants: '#7d8894', shoes: '#4b525a', eyes: '#1b2330', height: 1.05, wide: 0.8, extra: (b, r, p) => { b.add('Plume', [M('cube', '#e8384a')], { position: [0, 0.7, 0], scale: [0.14, 0.4, 0.9] }, p.head); } }) },
    { id: 'robot', name: 'Robot', icon: '🤖', make: (c) => humanoid({ name: c.name || 'Robot', skin: '#c0c6ce', shirt: c.color || '#8a96a4', pants: '#5a6470', eyes: '#5cc8ff', glowEyes: true, mouth: '#5cc8ff', antenna: true, height: 1 }) },
    { id: 'zombie', name: 'Zombie', icon: '🧟', make: (c) => humanoid({ name: c.name || 'Zombie', skin: '#8fbf6a', shirt: c.color || '#6a5a8a', pants: '#3a3a46', eyes: '#fff36b', glowEyes: true, hair: '#2a3a1a', height: 1, idle: 'wobble', tag: 'Enemy' }) },
    { id: 'monster', name: 'Monster (Grinner)', icon: '👹', make: (c) => humanoid({ name: c.name || 'Monster', skin: '#2b1f3a', shirt: c.color || '#2b1f3a', pants: '#20172c', eyes: '#ff2b3a', glowEyes: true, mouth: '#fffbe8', mouthW: 0.8, height: 1.25, arms: 1.45, wide: 0.6, headSize: 0.6, tag: 'Enemy' }) },
    { id: 'skeleton', name: 'Skeleton', icon: '💀', make: (c) => humanoid({ name: c.name || 'Skeleton', skin: '#f4efe2', shirt: c.color || '#e8e2d0', pants: '#d8d0bc', eyes: '#1b1b1b', height: 1, wide: 0.5, tag: 'Enemy' }) },
    { id: 'ghost', name: 'Ghost', icon: '👻', make: (c) => { const b = builder(); const r = b.add(c.name || 'Ghost', [COL({ shape: 'capsule', size: [0.8, 1.8, 0.8] }), { type: 'Rig', head: 'Head', body: 'Body', armL: 'Arm L', armR: 'Arm R', mouth: 'Mouth', style: 'ghost' }], { position: [0, 1.2, 0] }); r.tag = 'Enemy'; const body = b.add('Body', [M('capsule', c.color || '#f6f4ff', { opacity: 0.85 })], { position: [0, -0.1, 0], scale: [0.8, 0.75, 0.8] }, r); const head = b.add('Head', [M('sphere', c.color || '#f6f4ff', { opacity: 0.85 })], { position: [0, 0.6, 0], scale: [0.7, 0.7, 0.7] }, r); b.add('Arm L', [M('capsule', c.color || '#f6f4ff', { opacity: 0.85 })], { position: [-0.48, 0.05, 0], scale: [0.18, 0.3, 0.18] }, r); b.add('Arm R', [M('capsule', c.color || '#f6f4ff', { opacity: 0.85 })], { position: [0.48, 0.05, 0], scale: [0.18, 0.3, 0.18] }, r); b.add('Eye L', [M('sphere', '#1b1b1b')], { position: [-0.2, 0.08, 0.45], scale: [0.16, 0.24, 0.1] }, head); b.add('Eye R', [M('sphere', '#1b1b1b')], { position: [0.2, 0.08, 0.45], scale: [0.16, 0.24, 0.1] }, head); b.add('Mouth', [M('sphere', '#1b1b1b')], { position: [0, -0.2, 0.45], scale: [0.2, 0.22, 0.1] }, head); void body; return b.list; } },
    { id: 'dog', name: 'Dog', icon: '🐶', make: (c) => animal({ name: c.name || 'Dog', fur: c.color || '#c58b4e', ear: '#8a5a2b' }) },
    { id: 'cat', name: 'Cat', icon: '🐱', make: (c) => animal({ name: c.name || 'Cat', fur: c.color || '#ff9d2e', ears: 'pointy' }) },
    { id: 'blob', name: 'Blob Buddy', icon: '🫧', make: (c) => { const b = builder(), col = c.color || '#ffd166';
      const r = b.add(c.name || 'Blob Buddy', [COL({ shape: 'capsule', size: [0.8, 1.6, 0.8] }), RB({ mass: 2, friction: 0, bounciness: 0, freezeRotation: [true, true, true] }), { type: 'Rig', head: 'Head', body: 'Body', armL: 'Arm L', armR: 'Arm R', legL: 'Leg L', legR: 'Leg R', mouth: 'Mouth', style: 'human' }], { position: [0, 0.8, 0] });
      const P = (n, sh, cl, pos, sc, par, ex) => b.add(n, [M(sh, cl, ex)], { position: pos, scale: sc }, par || r);
      const body = P('Body', 'sphere', col, [0, -0.25, 0], [0.86, 0.8, 0.8], null, { style: 'shiny' });
      const head = P('Head', 'sphere', col, [0, 0.3, 0], [0.78, 0.72, 0.74], null, { style: 'shiny' });
      for (const [s, x] of [['L', -0.2], ['R', 0.2]]) { const e = b.add('Eye ' + s, [M('sphere', '#ffffff', { style: 'shiny' })], { position: [x, 0.08, 0.42], scale: [0.3, 0.36, 0.18] }, head); b.add('Pupil ' + s, [M('sphere', '#1b1530', { style: 'shiny' })], { position: [0.05 * Math.sign(x), -0.05, 0.42], scale: [0.55, 0.6, 0.5] }, e); b.add('Cheek ' + s, [M('sphere', '#ff8fb8')], { position: [x * 1.75, -0.16, 0.38], scale: [0.16, 0.09, 0.06] }, head); }
      b.add('Mouth', [M('sphere', '#5a1f3a')], { position: [0, -0.2, 0.46], scale: [0.18, 0.08, 0.06] }, head);
      const sprout = b.add('Sprout', [M('cylinder', '#4cc38a')], { position: [0, 0.55, 0], scale: [0.05, 0.22, 0.05] }, head); b.add('Leaf', [M('sphere', '#6fe0a0')], { position: [0.9, 0.5, 0], rotation: [0, 0, -30], scale: [3.2, 1, 1.6] }, sprout);
      P('Arm L', 'sphere', col, [-0.46, -0.2, 0.02], [0.2, 0.36, 0.2], null, { style: 'shiny' }); P('Arm R', 'sphere', col, [0.46, -0.2, 0.02], [0.2, 0.36, 0.2], null, { style: 'shiny' });
      P('Leg L', 'sphere', col, [-0.18, -0.66, 0.04], [0.24, 0.24, 0.3], null, { style: 'shiny' }); P('Leg R', 'sphere', col, [0.18, -0.66, 0.04], [0.24, 0.24, 0.3], null, { style: 'shiny' });
      void body; return b.list; } },
    { id: 'slime', name: 'Slime', icon: '🟢', make: (c) => { const b = builder(); const r = b.add(c.name || 'Slime', [COL({ shape: 'sphere' }), RB({ mass: 1, bounciness: 0.2, freezeRotation: [true, true, true] }), { type: 'Rig', body: 'Body', mouth: 'Mouth', style: 'blob' }], { position: [0, 0.5, 0] }); r.tag = 'Enemy'; const body = b.add('Body', [M('sphere', c.color || '#7ee07a', { style: 'shiny', opacity: 0.9 })], { position: [0, -0.1, 0], scale: [1, 0.8, 1] }, r); b.add('Eye L', [M('sphere', '#1b1b1b')], { position: [-0.18, 0.12, 0.42], scale: [0.12, 0.16, 0.08] }, body); b.add('Eye R', [M('sphere', '#1b1b1b')], { position: [0.18, 0.12, 0.42], scale: [0.12, 0.16, 0.08] }, body); b.add('Mouth', [M('cube', '#2a5a2a')], { position: [0, -0.1, 0.46], scale: [0.2, 0.06, 0.05] }, body); return b.list; } }
  ];
  /** The objects for a character. opts: { color, name, as: 'npc' | 'player' | 'monster' | 'still' } */
  Lib.characterObjects = function (id, opts) {
    opts = opts || {};
    const ch = Lib.characters.find(c => c.id === id) || Lib.characters[0];
    const list = ch.make(opts);
    const r = list[0];
    if (opts.as === 'player') {
      r.components = r.components.filter(c => c.type !== 'Rigidbody' && c.type !== 'Collider');
      r.components.unshift(Fizz.makeComponent('PlayerController', { view: 'third' }));
      r.tag = 'Player'; r.name = opts.name || 'Player';
    } else if (opts.as === 'monster') {
      r.components.push(Fizz.makeComponent('AIBrain'));
      r.tag = 'Enemy';
    } else if (opts.as === 'npc') {
      r.components.push(Fizz.makeComponent('Talker', { lines: 'Hi! I\'m ' + r.name + '.\nNice day, isn\'t it?' }));
    } else if (opts.as === 'wander') {
      r.components.push(Fizz.makeComponent('AIBrain', { start: 'Wander', states: [{ name: 'Wander', action: 'wander', target: '', speed: 1.4, anim: 'auto', text: '', rules: [] }] }));
    }
    if (opts.physics === false) r.components = r.components.filter(c => c.type !== 'Rigidbody');
    return list;
  };

  /* =================================================================
   * Prefabs
   * ================================================================= */
  const PF = [];
  const pf = (id, name, cat, icon, desc, make) => PF.push({ id, name, cat, icon, desc, make });
  const one = (name, comps, tr) => { const b = builder(); b.add(name, comps, tr); return b.list; };
  // building
  pf('wall', 'Wall', 'Building', '🧱', 'A solid wall, 4 m wide.', () => one('Wall', [M('cube', '#e9e2d6', { pattern: 'bricks', style: 'standard' }), COL()], { position: [0, 1.5, 0], scale: [4, 3, 0.2] }));
  pf('walldoor', 'Wall with doorway', 'Building', '🚪', 'A wall with a hole for a door.', () => { const b = builder(); const r = b.add('Doorway Wall', [], { position: [0, 0, 0] }); b.add('Left', [M('cube', '#e9e2d6'), COL()], { position: [-1.5, 1.5, 0], scale: [1, 3, 0.2] }, r); b.add('Right', [M('cube', '#e9e2d6'), COL()], { position: [1.5, 1.5, 0], scale: [1, 3, 0.2] }, r); b.add('Top', [M('cube', '#e9e2d6'), COL()], { position: [0, 2.6, 0], scale: [2, 0.8, 0.2] }, r); return b.list; });
  pf('floor', 'Floor', 'Building', '⬜', 'A big floor with tiles.', () => one('Floor', [M('cube', '#d8d2c4', { pattern: 'tiles', tiling: 4, style: 'standard' }), COL()], { position: [0, -0.1, 0], scale: [12, 0.2, 12] }));
  pf('stairs', 'Stairs', 'Building', '🪜', 'Steps going up 3 m.', () => { const b = builder(); const r = b.add('Stairs', [], {}); for (let i = 0; i < 10; i++) b.add('Step ' + (i + 1), [M('cube', '#c9c2b4'), COL()], { position: [0, (i + 1) * 0.15, i * 0.4], scale: [2, (i + 1) * 0.3, 0.4] }, r); return b.list; });
  pf('room', 'Room', 'Building', '🏠', 'Four walls, a floor, a ceiling light and a doorway.', () => { const b = builder(); const r = b.add('Room', [], {}); const W = (n, p, s) => b.add(n, [M('cube', '#efe6d2', { style: 'standard' }), COL()], { position: p, scale: s }, r); b.add('Floor', [M('cube', '#b98a5a', { pattern: 'planks', tiling: 3, style: 'standard' }), COL()], { position: [0, -0.1, 0], scale: [8, 0.2, 8] }, r); W('Wall Back', [0, 1.5, -4], [8, 3, 0.2]); W('Wall Left', [-4, 1.5, 0], [0.2, 3, 8]); W('Wall Right', [4, 1.5, 0], [0.2, 3, 8]); W('Wall Front L', [-2.5, 1.5, 4], [3, 3, 0.2]); W('Wall Front R', [2.5, 1.5, 4], [3, 3, 0.2]); W('Wall Front Top', [0, 2.6, 4], [2, 0.8, 0.2]); b.add('Ceiling', [M('cube', '#f4f0e6', { style: 'standard' }), COL()], { position: [0, 3.1, 0], scale: [8, 0.2, 8] }, r); b.add('Ceiling Light', [M('cube', '#fff7d6', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#fff1d0', brightness: 1, range: 12, shadows: false }], { position: [0, 2.95, 0], scale: [1.2, 0.08, 0.5] }, r); return b.list; });
  pf('hallway', 'School hallway', 'Building', '🏫', 'A long hallway with lockers on both sides.', () => { const b = builder(); const r = b.add('Hallway', [], {}); b.add('Floor', [M('cube', '#d8d2c4', { pattern: 'tiles', tiling: 6 }), COL()], { position: [0, -0.1, 0], scale: [4, 0.2, 20] }, r); for (const x of [-2, 2]) b.add('Wall', [M('cube', '#c9d8c2'), COL()], { position: [x, 1.5, 0], scale: [0.2, 3, 20] }, r); b.add('Ceiling', [M('cube', '#f0ece0'), COL()], { position: [0, 3.1, 0], scale: [4, 0.2, 20] }, r); for (let i = 0; i < 8; i++) for (const x of [-1.75, 1.75]) b.add('Locker', [M('cube', i % 2 ? '#5c7fa8' : '#4f6f96', { style: 'metal' }), COL()], { position: [x, 1, -8 + i * 2.2], scale: [0.4, 2, 0.8], rotation: [0, x < 0 ? 90 : -90, 0] }, r); for (let i = 0; i < 3; i++) b.add('Hall Light', [M('cube', '#fff7d6', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#fff1d0', brightness: 0.9, range: 10, shadows: false, flicker: i === 1 ? 'broken' : 'none' }], { position: [0, 2.95, -6 + i * 6], scale: [1.2, 0.08, 0.5] }, r); return b.list; });
  pf('pillar', 'Pillar', 'Building', '🏛️', 'A round column.', () => one('Pillar', [M('cylinder', '#e9e2d6', { pattern: 'marble' }), COL()], { position: [0, 1.5, 0], scale: [0.6, 3, 0.6] }));
  pf('fence', 'Fence', 'Building', '🚧', 'A wooden fence.', () => { const b = builder(); const r = b.add('Fence', [], {}); for (let i = 0; i < 5; i++) b.add('Post', [M('cube', '#a8693a', { pattern: 'wood' }), COL()], { position: [-2 + i, 0.5, 0], scale: [0.12, 1, 0.12] }, r); for (const y of [0.35, 0.75]) b.add('Rail', [M('cube', '#b97a45', { pattern: 'wood' }), COL()], { position: [0, y, 0], scale: [4.2, 0.1, 0.06] }, r); return b.list; });
  // school
  pf('desk', 'Student desk', 'School', '🪑', 'A small desk with a chair.', () => { const b = builder(); const r = b.add('Desk', [M('cube', '#d9b07a', { pattern: 'wood' }), COL()], { position: [0, 0.75, 0], scale: [1, 0.06, 0.6] }); const leg = (x, z) => b.add('Leg', [M('cube', '#6b6f76', { style: 'metal' })], { position: [x, -6.2, z], scale: [0.04, 12, 0.06] }, r); leg(-0.45, -0.4); leg(0.45, -0.4); leg(-0.45, 0.4); leg(0.45, 0.4); const ch = b.add('Chair', [M('cube', '#4f6f96'), COL(), { type: 'Seat', eye: [0, 0.75, 0] }], { position: [0, 0.45, 0.65], scale: [0.45, 0.05, 0.45] }); b.add('Back', [M('cube', '#4f6f96')], { position: [0, 8, 0.45], scale: [1, 10, 0.1] }, ch); return b.list; });
  pf('teacherdesk', 'Teacher desk', 'School', '🗄️', 'A big desk.', () => one('Teacher Desk', [M('cube', '#8a5a2b', { pattern: 'wood' }), COL()], { position: [0, 0.45, 0], scale: [2, 0.9, 0.9] }));
  pf('whiteboard', 'Whiteboard + markers', 'School', '🖍️', 'Draw on it! Pick up a marker for colors.', () => { const b = builder(); const r = b.add('Whiteboard', [M('cube', '#f8f8f4', { style: 'shiny' }), COL(), { type: 'Whiteboard' }], { position: [0, 1.6, 0], scale: [3, 1.4, 0.06] }); b.add('Frame Bottom', [M('cube', '#a9b2bc', { style: 'metal' })], { position: [0, -0.52, 1.2], scale: [1.02, 0.05, 3] }, r); const mk = (n, c, x) => b.add(n, [M('cylinder', c, { style: 'shiny' }), COL({ isTrigger: true }), { type: 'Item', name: n, icon: '🖍️', desc: 'Draw on whiteboards.' }], { position: [x, 0.85, 0.12], scale: [0.04, 0.16, 0.04], rotation: [0, 0, 90] }); mk('Red Marker', '#d0343c', -0.4); mk('Blue Marker', '#2f6fd8', -0.2); mk('Black Marker', '#1b2330', 0); mk('Green Marker', '#2f9e4a', 0.2); return b.list; });
  pf('chalkboard', 'Chalkboard', 'School', '🧽', 'A green chalkboard you can write on.', () => one('Chalkboard', [M('cube', '#2f5a3a'), COL(), { type: 'Whiteboard', board: '#2f5a3a', pen: '#f4f4f0', textColor: '#f4f4f0', chalk: true, text: 'Homework: page 42' }], { position: [0, 1.6, 0], scale: [3, 1.3, 0.06] }));
  pf('locker', 'Hiding locker', 'School', '🔒', 'A locker you can hide in (press E).', () => { const b = builder(); const r = b.add('Locker', [M('cube', '#4f6f96', { style: 'metal' }), COL(), { type: 'HidingSpot', style: 'locker' }], { position: [0, 1, 0], scale: [0.8, 2, 0.6] }); for (let i = 0; i < 4; i++) b.add('Vent', [M('cube', '#20304a')], { position: [0, 0.3 - i * 0.04, 0.51], scale: [0.6, 0.012, 0.02] }, r); b.add('Handle', [M('cube', '#c0c6ce', { style: 'metal' })], { position: [0.35, 0, 0.52], scale: [0.04, 0.08, 0.04] }, r); return b.list; });
  pf('bookshelf', 'Bookshelf', 'School', '📚', 'Full of colorful books.', () => { const b = builder(); const r = b.add('Bookshelf', [M('cube', '#8a5a2b', { pattern: 'wood' }), COL()], { position: [0, 1, 0], scale: [1.6, 2, 0.4] }); const cols = ['#e8384a', '#5cc8ff', '#ffd23f', '#9be564', '#c58bff', '#ff9d2e']; for (let s = 0; s < 3; s++) for (let i = 0; i < 7; i++) b.add('Book', [M('cube', cols[(i + s) % 6])], { position: [-0.4 + i * 0.13, -0.32 + s * 0.3, 0.3], scale: [0.07, 0.11 + ((i * 7 + s) % 3) * 0.02, 0.7] }, r); return b.list; });
  pf('clock', 'Wall clock', 'School', '🕒', 'Tick tock.', () => { const b = builder(); const r = b.add('Clock', [M('cylinder', '#fbf1e3'), COL()], { position: [0, 2.4, 0], rotation: [90, 0, 0], scale: [0.5, 0.06, 0.5] }); b.add('Hand', [M('cube', '#1b1b1b'), { type: 'Mover', motion: 'spin', axis: 'y', speed: 2 }], { position: [0, 0.6, 0], scale: [0.04, 0.2, 0.7] }, r); return b.list; });
  pf('cafetable', 'Cafeteria table', 'School', '🍱', 'A long table with benches.', () => { const b = builder(); const r = b.add('Cafeteria Table', [M('cube', '#d9d2c4'), COL()], { position: [0, 0.75, 0], scale: [3, 0.08, 1] }); for (const z of [-0.85, 0.85]) b.add('Bench', [M('cube', '#5c7fa8'), COL()], { position: [0, 0.45, z], scale: [3, 0.08, 0.35] }); b.add('Pizza', [M('sprite', '#ffffff', { texture: 'builtin:pizza' }), COL({ isTrigger: true }), { type: 'Item', name: 'Pizza' }], { position: [0.6, 0.95, 0], scale: [0.35, 0.35, 0.35] }); void r; return b.list; });
  pf('fountain', 'Water fountain', 'School', '🚰', 'Press E to drink.', () => one('Water Fountain', [M('cube', '#c0c6ce', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Drink', message: 'drank water', sound: 'drink' }], { position: [0, 0.5, 0], scale: [0.5, 1, 0.4] }));
  pf('bus', 'School bus', 'Vehicles', '🚌', 'A big yellow bus you can drive.', () => carPrefab('School Bus', '#ffc83d', [2.4, 2.4, 8], 10));
  // home & office
  pf('officedesk', 'Office desk + computer', 'Home & office', '💻', 'A desk with a computer screen that shows text.', () => { const b = builder(); const r = b.add('Office Desk', [M('cube', '#e9e2d6'), COL()], { position: [0, 0.75, 0], scale: [1.6, 0.06, 0.8] }); const mon = b.add('Monitor', [M('cube', '#1b1b1b', { style: 'shiny' }), COL(), { type: 'TV', style: 'modern', glitch: 0, power: 'on', shows: [{ name: 'Desktop', when: 'start', value: '', kind: 'text', text: 'INBOX (3)\n> Quarterly report', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [0, 1.12, -0.2], scale: [0.7, 0.42, 0.04] }); b.add('Stand', [M('cube', '#3a3a46')], { position: [0, -0.7, -2], scale: [0.1, 0.6, 4] }, mon); b.add('Keyboard', [M('cube', '#2a2a32')], { position: [0, 0.8, 0.1], scale: [0.5, 0.02, 0.16] }); b.add('Office Chair', [M('cube', '#1b2330'), COL(), { type: 'Seat', eye: [0, 0.8, 0] }], { position: [0, 0.5, 0.75], scale: [0.5, 0.08, 0.5] }); void r; return b.list; });
  pf('chair', 'Chair (sit on it)', 'Home & office', '🪑', 'Press E to sit.', () => { const b = builder(); const r = b.add('Chair', [M('cube', '#8a5a2b', { pattern: 'wood' }), COL(), { type: 'Seat', eye: [0, 0.8, 0] }], { position: [0, 0.45, 0], scale: [0.5, 0.06, 0.5] }); b.add('Back', [M('cube', '#8a5a2b', { pattern: 'wood' })], { position: [0, 4.5, -0.45], scale: [1, 9, 0.1] }, r); for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) b.add('Leg', [M('cube', '#6b4a2a')], { position: [x, -3.8, z], scale: [0.1, 7.5, 0.1] }, r); return b.list; });
  pf('table', 'Table', 'Home & office', '🟫', 'A plain table.', () => one('Table', [M('cube', '#b98a5a', { pattern: 'wood' }), COL()], { position: [0, 0.75, 0], scale: [1.8, 0.08, 1] }));
  pf('sofa', 'Sofa', 'Home & office', '🛋️', 'A comfy sofa.', () => { const b = builder(); const r = b.add('Sofa', [M('cube', '#c56a5a'), COL(), { type: 'Seat', eye: [0, 0.9, 0] }], { position: [0, 0.3, 0], scale: [2, 0.6, 0.9] }); b.add('Back', [M('cube', '#b05a4c')], { position: [0, 0.75, -0.4], scale: [1, 1, 0.2] }, r); return b.list; });
  pf('bed', 'Bed (hide under it)', 'Home & office', '🛏️', 'Press E to hide under the bed.', () => { const b = builder(); const r = b.add('Bed', [M('cube', '#8a5a2b'), COL(), { type: 'HidingSpot', style: 'bed', view: [0, -0.2, 0], exit: [1.3, 0, 0] }], { position: [0, 0.4, 0], scale: [1.4, 0.3, 2.2] }); b.add('Mattress', [M('cube', '#f4f0e6')], { position: [0, 0.7, 0], scale: [0.95, 0.6, 0.95] }, r); b.add('Pillow', [M('cube', '#5cc8ff')], { position: [0, 1.2, -0.38], scale: [0.7, 0.3, 0.15] }, r); return b.list; });
  pf('lamp', 'Lamp', 'Home & office', '💡', 'A table lamp that lights up.', () => { const b = builder(); const r = b.add('Lamp', [M('cylinder', '#3a3a46'), COL()], { position: [0, 0.35, 0], scale: [0.08, 0.7, 0.08] }); b.add('Shade', [M('cone', '#fff1c8', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#ffd9a0', brightness: 0.6, range: 6, shadows: false }], { position: [0, 0.6, 0], scale: [5, 0.5, 5] }, r); return b.list; });
  pf('ceilinglight', 'Flickering light', 'Horror', '💡', 'A ceiling light that flickers in a scary way.', () => one('Flickering Light', [M('cube', '#fff7d6', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#fff1d0', brightness: 1, range: 12, shadows: false, flicker: 'scary' }], { position: [0, 2.9, 0], scale: [1.2, 0.08, 0.5] }));
  pf('candle', 'Candle', 'Horror', '🕯️', 'A small flickering candle.', () => { const b = builder(); const r = b.add('Candle', [M('cylinder', '#fbf1e3'), COL()], { position: [0, 0.15, 0], scale: [0.08, 0.3, 0.08] }); b.add('Flame', [{ type: 'Light', kind: 'point', color: '#ffb35a', brightness: 0.35, range: 5, shadows: false, flicker: 'candle' }, { type: 'Fire', size: 0.12, smoke: false, light: false, sound: false }], { position: [0, 0.55, 0], scale: [12, 3.3, 12] }, r); return b.list; });
  pf('tv', 'Flat TV', 'Home & office', '📺', 'A modern TV. Add shows in the Inspector.', () => { const b = builder(); const r = b.add('TV', [M('cube', '#111114', { style: 'shiny' }), COL(), { type: 'TV', style: 'modern', glitch: 0, power: 'interact', shows: [{ name: 'News', when: 'interact', value: '', kind: 'text', text: 'BREAKING NEWS\nStrange noises at the school', picture: '', video: '', sound: 'static', subs: 'Reporter: Strange noises were heard at the school last night.\nReporter: Police say there is nothing to worry about.', seconds: 0, dialogue: '' }, { name: 'Cartoon', when: 'interact', value: '', kind: 'colorbars', text: '', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [0, 1.2, 0], scale: [1.6, 0.92, 0.06] }); b.add('Stand', [M('cube', '#2a2a32')], { position: [0, -0.62, 2], scale: [0.4, 0.3, 6] }, r); return b.list; });
  pf('oldtv', 'Old TV (creepy)', 'Horror', '📺', 'A glitchy old TV with static and a talking face.', () => { const b = builder(); const r = b.add('Old TV', [M('cube', '#6b4a2a', { pattern: 'wood' }), COL(), { type: 'TV', style: 'old', glitch: 0.6, power: 'on', shows: [{ name: 'Static', when: 'start', value: '', kind: 'static', text: '', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }, { name: 'Face', when: 'near', value: 3, kind: 'face', text: '', picture: '', video: '', sound: 'static', subs: '0: ???: I see you.\n2.5: ???: You should not be here.', seconds: 6, dialogue: '' }, { name: 'Back to static', when: 'next', value: '', kind: 'static', text: '', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [0, 0.45, 0], scale: [0.9, 0.7, 0.7] }); for (const s of [-1, 1]) b.add('Antenna', [M('cylinder', '#8a8f98', { style: 'metal' })], { position: [s * 0.15, 0.85, 0], rotation: [0, 0, -s * 30], scale: [0.02, 0.6, 0.02] }, r); return b.list; });
  pf('vending', 'Vending machine (shop)', 'Home & office', '🥤', 'Buy snacks with money.', () => one('Vending Machine', [M('cube', '#e8384a', { style: 'shiny' }), COL(), { type: 'Shop' }], { position: [0, 1, 0], scale: [1, 2, 0.8] }));
  pf('plant', 'Plant', 'Home & office', '🪴', 'A potted plant.', () => { const b = builder(); const r = b.add('Plant', [M('cylinder', '#c56a3a'), COL()], { position: [0, 0.25, 0], scale: [0.5, 0.5, 0.5] }); b.add('Leaves', [M('sphere', '#4faf4a')], { position: [0, 1.3, 0], scale: [1.6, 1.8, 1.6] }, r); return b.list; });
  pf('elevator', 'Elevator', 'Doors & puzzles', '🛗', 'A working lift with sliding doors and a button panel.', () => { const b = builder(); const r = b.add('Elevator', [{ type: 'Elevator' }], { position: [0, 0, 0] }); const W = (n, p, s, c) => b.add(n, [M('cube', c || '#a9b2bc', { style: 'metal' }), COL()], { position: p, scale: s }, r); W('Floor', [0, 0.05, 0], [2.4, 0.1, 2.4], '#6b6f76'); W('Back', [0, 1.4, -1.2], [2.4, 2.8, 0.1]); W('Left', [-1.2, 1.4, 0], [0.1, 2.8, 2.4]); W('Right', [1.2, 1.4, 0], [0.1, 2.8, 2.4]); W('Roof', [0, 2.85, 0], [2.4, 0.1, 2.4]); W('Front L', [-0.95, 1.4, 1.2], [0.5, 2.8, 0.1]); W('Front R', [0.95, 1.4, 1.2], [0.5, 2.8, 0.1]); W('Door L', [-0.35, 1.3, 1.25], [0.7, 2.6, 0.06], '#c0c6ce'); W('Door R', [0.35, 1.3, 1.25], [0.7, 2.6, 0.06], '#c0c6ce'); b.add('Elevator Light', [M('cube', '#fff7d6', { style: 'glow' }), { type: 'Light', kind: 'point', color: '#fff1d0', brightness: 0.8, range: 6, shadows: false }], { position: [0, 2.78, 0], scale: [0.8, 0.04, 0.8] }, r); b.add('Panel', [M('cube', '#1b1b1b', { style: 'shiny' })], { position: [1.12, 1.3, 0.6], scale: [0.04, 0.5, 0.3] }, r); return b.list; });
  // doors & puzzles
  pf('door', 'Door', 'Doors & puzzles', '🚪', 'Swings open when you press E.', () => doorPrefab('Door', '#a8693a', {}));
  pf('lockeddoor', 'Locked door + key', 'Doors & puzzles', '🗝️', 'A door that needs the Key. The key is included.', () => { const d = doorPrefab('Locked Door', '#8a3a2a', { locked: true, key: 'Key', lockedText: 'It\'s locked. Maybe there\'s a key somewhere…' }); const k = keyPrefab('Key', '#ffc83d'); k[0].transform.position = [2, 0.8, 2]; return d.concat(k); });
  pf('key', 'Key', 'Doors & puzzles', '🔑', 'A spinning key you can pick up.', () => keyPrefab('Key', '#ffc83d'));
  pf('keycarddoor', 'Keycard door', 'Doors & puzzles', '💳', 'A sliding security door that needs a Keycard.', () => { const d = doorPrefab('Security Door', '#6b7684', { kind: 'slide', locked: true, key: 'Keycard', sound: 'unlock', lockedText: 'ACCESS DENIED — keycard needed', slide: 1.1 }); d[0].components[0].style = 'metal'; d[0].components[0].pattern = 'metal'; return d; });
  pf('keycard', 'Keycard', 'Doors & puzzles', '💳', 'Opens keycard doors.', () => one('Keycard', [M('sprite', '#ffffff', { texture: 'builtin:keycard' }), COL({ isTrigger: true }), { type: 'Item', name: 'Keycard' }, { type: 'Mover', motion: 'bob', speed: 2, height: 0.12 }], { position: [0, 0.8, 0], scale: [0.45, 0.45, 0.45] }));
  pf('keypad', 'Keypad', 'Doors & puzzles', '🔢', 'Type a code to unlock a door (set the door in the Inspector).', () => { const b = builder(); const r = b.add('Keypad', [M('cube', '#2d333d', { style: 'metal' }), COL(), { type: 'Keypad', code: '1234', target: 'Door' }], { position: [0, 1.3, 0], scale: [0.25, 0.35, 0.06] }); b.add('Screen', [M('cube', '#7dff8a', { style: 'glow' })], { position: [0, 0.3, 0.6], scale: [0.7, 0.2, 0.2] }, r); return b.list; });
  pf('lockbox', 'Combination lock box', 'Doors & puzzles', '🧰', 'A box with number dials. Find the code!', () => one('Lock Box', [M('cube', '#7a4a2a', { pattern: 'rust', style: 'metal' }), COL(), { type: 'CombinationLock', code: '101', symbols: '01', style: 'rusted', success: 'message', message: 'box opened' }], { position: [0, 0.4, 0], scale: [1, 0.8, 0.7] }));
  pf('safe', 'Safe (0-9 dials)', 'Doors & puzzles', '🔐', 'A brand new safe with 4 number dials.', () => one('Safe', [M('cube', '#5a6470', { style: 'metal' }), COL(), { type: 'CombinationLock', code: '0427', symbols: '0123456789', style: 'clean', success: 'message', message: 'safe opened', size: 0.2 }], { position: [0, 0.5, 0], scale: [1, 1, 0.8] }));
  pf('note', 'Note (popup)', 'Doors & puzzles', '📝', 'A paper note. Press E to read it.', () => one('Note', [M('image', '#ffffff', { texture: 'builtin:note' }), COL({ isTrigger: true }), { type: 'Popup', title: 'A note', text: 'The code is 1234.\n— the janitor' }], { position: [0, 0.02, 0], rotation: [-90, 0, 0], scale: [0.35, 0.35, 0.35] }));
  pf('button', 'Big button', 'Doors & puzzles', '🔴', 'Press E to send a message.', () => { const b = builder(); const r = b.add('Button Base', [M('cylinder', '#3a3a46'), COL()], { position: [0, 0.1, 0], scale: [0.7, 0.2, 0.7] }); b.add('Big Button', [M('cylinder', '#ff4f5a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Press', message: 'button pressed', sound: 'click' }], { position: [0, 0.9, 0], scale: [0.7, 0.6, 0.7] }, r); return b.list; });
  pf('inspect', 'Strange object (inspect)', 'Doors & puzzles', '🔍', 'Press E to pick it up and turn it around.', () => one('Strange Cube', [M('cube', '#c58bff', { style: 'shiny', pattern: 'hex' }), COL(), { type: 'Inspectable', title: 'A strange cube', text: 'There are numbers scratched on the bottom: 4 2 7.' }], { position: [0, 0.3, 0], scale: [0.4, 0.4, 0.4] }));
  // gameplay
  pf('coin', 'Coin', 'Gameplay', '🪙', 'Spinning coin. Walk into it to collect money.', () => one('Coin', [M('cylinder', '#ffc83d', { style: 'shiny' }), COL({ isTrigger: true }), { type: 'Item', name: 'Coin', pickup: 'touch', goes: 'instant', use: 'money', value: 1, sound: 'coin' }, { type: 'Mover', motion: 'spin', axis: 'z', speed: 6 }], { position: [0, 0.8, 0], rotation: [90, 0, 0], scale: [0.6, 0.1, 0.6] }));
  pf('banana', 'Banana (collectible)', 'Gameplay', '🍌', 'A 2D banana sprite you collect.', () => one('Banana', [M('sprite', '#ffffff', { texture: 'builtin:banana' }), COL({ isTrigger: true }), { type: 'Item', name: 'Banana', pickup: 'touch', sound: 'coin' }, { type: 'Mover', motion: 'bob', speed: 2, height: 0.15 }], { position: [0, 0.8, 0], scale: [0.6, 0.6, 0.6] }));
  for (const [id, n] of [['apple', 'Apple'], ['burger', 'Burger'], ['water', 'Water'], ['soda', 'Soda'], ['battery', 'Battery'], ['potion', 'Potion']]) pf('item-' + id, n, 'Food & items', Lib.items[n].icon, Lib.items[n].desc, () => one(n, [M('sprite', '#ffffff', { texture: 'builtin:' + (id === 'water' ? 'water' : id) }), COL({ isTrigger: true }), { type: 'Item', name: n }], { position: [0, 0.6, 0], scale: [0.5, 0.5, 0.5] }));
  pf('medkit', 'Medkit', 'Food & items', '🩹', 'Heals 50 health.', () => { const b = builder(); const r = b.add('Medkit', [M('cube', '#f4f4f0'), COL(), { type: 'Item', name: 'Medkit', use: 'heal', value: 50, icon: '🩹' }], { position: [0, 0.2, 0], scale: [0.5, 0.3, 0.35] }); b.add('Cross', [M('cube', '#e8384a')], { position: [0, 0.51, 0], scale: [0.5, 0.05, 0.2] }, r); b.add('Cross', [M('cube', '#e8384a')], { position: [0, 0.51, 0], scale: [0.2, 0.05, 0.6] }, r); return b.list; });
  pf('crate', 'Physics crate', 'Gameplay', '📦', 'A wooden crate that falls and tumbles.', () => one('Crate', [M('cube', '#c58b4e', { pattern: 'planks' }), COL(), RB({ mass: 2 })], { position: [0, 0.5, 0] }));
  pf('barrel', 'Exploding barrel', 'Gameplay', '🛢️', 'Explodes when shot (needs Health damage).', () => one('Barrel', [M('cylinder', '#d0343c', { style: 'metal' }), COL(), RB({ mass: 3 }), { type: 'Health', max: 30, start: 30, onDeath: 'explode', bar: false }], { position: [0, 0.6, 0], scale: [0.7, 1.2, 0.7] }));
  pf('spikes', 'Spikes', 'Gameplay', '🔺', 'Hurts whatever touches them.', () => { const b = builder(); const r = b.add('Spikes', [M('cube', '#4b525a', { style: 'metal' }), COL(), { type: 'Damage', amount: 25 }], { position: [0, 0.05, 0], scale: [2, 0.1, 2] }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.add('Spike', [M('cone', '#c0c6ce', { style: 'metal' })], { position: [-0.375 + i * 0.25, 2.5, -0.375 + j * 0.25], scale: [0.1, 4, 0.1] }, r); return b.list; });
  pf('lava', 'Lava', 'Gameplay', '🌋', 'Glowing hot lava. Ouch.', () => one('Lava', [M('cube', '#ff6a1f', { style: 'glow', pattern: 'water' }), COL({ isTrigger: true }), { type: 'Damage', amount: 40, perSecond: true }], { position: [0, 0.02, 0], scale: [4, 0.05, 4] }));
  pf('platform', 'Moving platform', 'Gameplay', '🛹', 'Slides back and forth along a path.', () => one('Moving Platform', [M('cube', '#5cc8ff', { pattern: 'grid' }), COL(), { type: 'Path', points: [[0, 0, 0], [6, 0, 0]], closed: false }, { type: 'Mover', motion: 'path', speed: 2, loop: 'pingpong', wait: 1 }], { position: [0, 1, 0], scale: [2, 0.3, 2] }));
  pf('blade', 'Swinging blade', 'Gameplay', '🪓', 'Swings like a pendulum and hurts you.', () => { const b = builder(); const r = b.add('Blade Pivot', [{ type: 'Mover', motion: 'pendulum', axis: 'z', angle: 60, speed: 3 }], { position: [0, 4, 0] }); b.add('Blade', [M('cube', '#c0c6ce', { style: 'metal' }), COL({ isTrigger: true }), { type: 'Damage', amount: 35, knockback: 9 }], { position: [0, -2.5, 0], scale: [1.2, 0.8, 0.06] }, r); b.add('Rope', [M('cylinder', '#6b4a2a')], { position: [0, -1, 0], scale: [0.05, 2, 0.05] }, r); return b.list; });
  pf('trampoline', 'Trampoline', 'Gameplay', '🤸', 'Super bouncy.', () => one('Trampoline', [M('cylinder', '#ff4f5a'), COL(), RB({ isKinematic: true, bounciness: 1.4 })], { position: [0, 0.2, 0], scale: [2, 0.3, 2] }));
  pf('npc', 'Talking NPC', 'Gameplay', '💬', 'A character you can talk to.', () => Lib.characterObjects('villager', { as: 'npc' }));
  pf('shopkeeper', 'Shop keeper', 'Gameplay', '🛒', 'A character who sells things.', () => { const l = Lib.characterObjects('villager', { name: 'Shop Keeper', color: '#ffd23f' }); l[0].components.push(Fizz.makeComponent('Shop', { title: 'General store' })); return l; });
  pf('enemy', 'Enemy that chases', 'Horror', '👹', 'A monster with an AI Brain: patrols, chases, searches and catches you.', () => Lib.characterObjects('monster', { as: 'monster' }));
  pf('sprite-monster', '2D monster (billboard)', 'Horror', '😈', 'A flat monster that always turns to face you, chasing like in classic indie horror.', () => one('Grinner', [M('sprite', '#ffffff', { texture: 'builtin:monster', style: 'unlit' }), COL({ shape: 'capsule', size: [0.5, 1, 1] }), RB({ mass: 3, friction: 0, freezeRotation: [true, true, true] }), Fizz.makeComponent('AIBrain')], { position: [0, 1.3, 0], scale: [1.7, 2.6, 0.5] }));
  pf('jumpscare', 'Jumpscare zone', 'Horror', '😱', 'An invisible zone that scares you when you walk in.', () => one('Jumpscare Zone', [M('cube', '#c58bff', { style: 'glass', opacity: 0.3 }), COL({ isTrigger: true }), { type: 'Jumpscare', trigger: 'near', range: 1.5 }], { position: [0, 1, 0], scale: [2, 2, 2] }));
  pf('closet', 'Closet (hide)', 'Horror', '🚪', 'A wooden closet you can hide in.', () => one('Closet', [M('cube', '#6b4a2a', { pattern: 'planks' }), COL(), { type: 'HidingSpot', style: 'closet' }], { position: [0, 1.1, 0], scale: [1.2, 2.2, 0.7] }));
  pf('poster', 'Missing poster', 'Horror', '🧾', 'A flat picture on the wall.', () => one('Missing Poster', [M('image', '#ffffff', { texture: 'builtin:poster' }), { type: 'Popup', title: 'MISSING', text: 'Have you seen this student?\nLast seen near Room 13.', style: 'poster' }], { position: [0, 1.6, 0], scale: [0.6, 0.6, 0.6] }));
  // nature
  pf('tree', 'Tree', 'Nature', '🌳', 'A round cartoon tree.', () => { const b = builder(); const r = b.add('Tree', [M('cylinder', '#7a4f2a', { pattern: 'wood' }), COL()], { position: [0, 1, 0], scale: [0.4, 2, 0.4] }); b.add('Leaves', [M('sphere', '#5fc95a')], { position: [0, 1.1, 0], scale: [6, 1.4, 6] }, r); return b.list; });
  pf('pine', 'Pine tree', 'Nature', '🌲', 'A tall pine.', () => { const b = builder(); const r = b.add('Pine', [M('cylinder', '#7a4f2a'), COL()], { position: [0, 0.6, 0], scale: [0.35, 1.2, 0.35] }); for (let i = 0; i < 3; i++) b.add('Needles', [M('cone', ['#3a8f5a', '#2f7d4d', '#276b42'][i])], { position: [0, 1 + i * 0.6, 0], scale: [6 - i * 1.4, 1.2, 6 - i * 1.4] }, r); return b.list; });
  pf('bush', 'Bush', 'Nature', '🌿', 'A leafy bush.', () => one('Bush', [M('sphere', '#4faf4a')], { position: [0, 0.4, 0], scale: [1.4, 0.9, 1.2] }));
  pf('rock', 'Rock', 'Nature', '🪨', 'A big rock you can mine.', () => one('Rock', [M('sphere', '#9aa0a8', { pattern: 'stone' }), COL(), { type: 'Health', max: 60, start: 60, onDeath: 'destroy', message: 'rock broken', bar: true }], { position: [0, 0.5, 0], scale: [1.6, 1.1, 1.3] }));
  pf('flowers', 'Flowers', 'Nature', '🌸', 'A few flat flowers.', () => { const b = builder(); const r = b.add('Flowers', [], {}); for (let i = 0; i < 5; i++) b.add('Flower', [M('sprite', '#ffffff', { texture: 'builtin:flower' })], { position: [Math.cos(i * 1.3) * 0.6, 0.25, Math.sin(i * 1.3) * 0.6], scale: [0.4, 0.4, 0.4] }, r); return b.list; });
  pf('campfire', 'Campfire', 'Nature', '🔥', 'A crackling fire with logs and stones. Hurts if you stand in it.', () => { const b = builder(); const r = b.add('Campfire', [{ type: 'Fire', size: 0.9, hurts: 15 }, COL({ isTrigger: true })], { position: [0, 0.05, 0] }); for (let i = 0; i < 4; i++) b.add('Log', [M('cylinder', '#6b4a2a', { pattern: 'wood' })], { position: [0, 0.08, 0], rotation: [90, i * 45, 0], scale: [0.14, 1, 0.14] }, r); for (let i = 0; i < 9; i++) b.add('Stone', [M('sphere', '#8a8f98', { pattern: 'stone' })], { position: [Math.cos(i / 9 * Math.PI * 2) * 0.7, 0.05, Math.sin(i / 9 * Math.PI * 2) * 0.7], scale: [0.28, 0.2, 0.24] }, r); return b.list; });
  pf('fire', 'Fire', 'Nature', '🔥', 'Just the flames.', () => one('Fire', [{ type: 'Fire' }], { position: [0, 0, 0] }));
  pf('pond', 'Pond', 'Nature', '💧', 'A shiny pond.', () => one('Pond', [M('cylinder', '#5cc8ff', { pattern: 'water', style: 'shiny' })], { position: [0, 0.02, 0], scale: [6, 0.04, 4] }));
  pf('hill', 'Hill', 'Nature', '⛰️', 'A grassy hill.', () => one('Hill', [M('sphere', '#7fcf6a', { pattern: 'grass', tiling: 4 }), COL({ shape: 'sphere' })], { position: [0, -2, 0], scale: [14, 8, 14] }));
  // vehicles
  pf('car', 'Car', 'Vehicles', '🚗', 'Press E to drive. WASD, Space brakes, H honks.', () => carPrefab('Car', '#e8384a', [1.8, 1, 3.6], 16));
  pf('kart', 'Go-kart', 'Vehicles', '🏎️', 'A small fast kart.', () => { const l = carPrefab('Kart', '#5cc8ff', [1.2, 0.5, 2], 22); Object.assign(l[0].components.find(c => c.type === 'Vehicle'), { camDistance: 4.6, camHeight: 1.8 }); return l; });
  // games
  pf('chess', 'Chess table', 'Games', '♟️', 'A table with a real chess game. Press E to play the computer, a friend or online players.', () => { const b = builder(); const r = b.add('Chess Table', [], {}); b.add('Chess Board', [M('cube', '#6b4a2a', { pattern: 'wood' }), COL(), { type: 'ChessBoard' }], { position: [0, 0.82, 0], scale: [1.3, 0.08, 1.3] }, r); b.add('Table Leg', [M('cylinder', '#4a2c1a'), COL()], { position: [0, 0.4, 0], scale: [0.2, 0.8, 0.2] }, r); b.add('Table Foot', [M('cylinder', '#4a2c1a')], { position: [0, 0.04, 0], scale: [0.8, 0.08, 0.8] }, r); for (const z of [-1.1, 1.1]) b.add('Stool', [M('cylinder', '#c56a5a'), COL()], { position: [0, 0.25, z], scale: [0.5, 0.5, 0.5] }, r); return b.list; });
  pf('arcade', 'Arcade machine', 'Games', '🕹️', 'A retro arcade cabinet with a glowing screen.', () => { const b = builder(); const r = b.add('Arcade Machine', [M('cube', '#3a2c5a'), COL()], { position: [0, 1, 0], scale: [0.9, 2, 0.8] }); b.add('Arcade Screen', [M('cube', '#111'), { type: 'TV', style: 'arcade', glitch: 0.1, shows: [{ name: 'Attract', when: 'start', value: '', kind: 'text', text: 'INSERT COIN\nHIGH SCORE 99999', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [0, 0.18, 0.45], rotation: [-15, 0, 0], scale: [0.8, 0.3, 0.05] }, r); return b.list; });
  // 2D
  pf('flappy', 'Flappy bird (2D)', '2D games', '🐤', 'A bird sprite with physics. Use it in a 2D scene.', () => one('Bird', [M('sprite', '#ffffff', { texture: 'builtin:bird', billboard: 'none', style: 'unlit' }), COL({ shape: 'sphere' }), RB({ mass: 1, freezePosition: [false, false, true], freezeRotation: [true, true, true], bounciness: 0 })], { position: [0, 2, 0], scale: [1, 1, 1] }));
  pf('pipes', 'Pipe pair (2D)', '2D games', '🟩', 'Two pipes with a gap between them.', () => { const b = builder(); const r = b.add('Pipes', [], { position: [6, 0, 0] }); b.add('Pipe Top', [M('image', '#ffffff', { texture: 'builtin:pipe', style: 'unlit' }), COL({ shape: 'box' })], { position: [0, 5.2, 0], rotation: [0, 0, 180], scale: [1.4, 6, 1] }, r); b.add('Pipe Bottom', [M('image', '#ffffff', { texture: 'builtin:pipe', style: 'unlit' }), COL({ shape: 'box' })], { position: [0, -5.2, 0], scale: [1.4, 6, 1] }, r); b.add('Score Zone', [COL({ isTrigger: true })], { position: [0.8, 0, 0], scale: [0.3, 3.5, 2] }, r); return b.list; });
  pf('cloud2d', 'Cloud (2D)', '2D games', '☁️', 'A flat cloud.', () => one('Cloud', [M('image', '#ffffff', { texture: 'builtin:cloud', style: 'unlit' })], { position: [0, 5, -2], scale: [3, 3, 1] }));
  pf('sprite', '2D object (always faces you)', '2D games', '🖼️', 'Pick any picture; it turns to face the camera.', () => one('Sprite', [M('sprite', '#ffffff', { texture: 'builtin:star' }), COL()], { position: [0, 1, 0], scale: [1, 1, 1] }));
  Lib.prefabs = PF;
  Lib.categories = ['Building', 'School', 'Home & office', 'Doors & puzzles', 'Gameplay', 'Food & items', 'Horror', 'Nature', 'Vehicles', 'Games', '2D games'];
  Lib.prefab = id => { const p = PF.find(x => x.id === id); return p ? p.make() : null; };

  function doorPrefab(name, color, door) {
    const b = builder();
    const r = b.add(name, [M('cube', color, { pattern: 'planks', style: 'standard' }), COL(), Object.assign({ type: 'Door' }, door)], { position: [0, 1.05, 0], scale: [1, 2.1, 0.1] });
    b.add('Knob', [M('sphere', '#ffc83d', { style: 'shiny' })], { position: [0.38, 0, 0.8], scale: [0.08, 0.04, 1.4] }, r);
    return b.list;
  }
  function keyPrefab(name, color) {
    const b = builder();
    const r = b.add(name, [M('cube', color, { style: 'shiny' }), COL({ isTrigger: true }), { type: 'Item', name, icon: '🔑' }, { type: 'Mover', motion: 'spin', axis: 'y', speed: 3 }], { position: [0, 0.8, 0], scale: [0.5, 0.08, 0.08] });
    b.add('Ring', [M('torus', color, { style: 'shiny' })], { position: [-0.62, 0, 0], scale: [0.5, 3, 1.2] }, r);
    b.add('Tooth', [M('cube', color, { style: 'shiny' })], { position: [0.38, -1.4, 0], scale: [0.12, 2, 1] }, r);
    return b.list;
  }
  function carPrefab(name, color, size, speed) {
    const [w, h, l] = size;
    const b = builder();
    const r = b.add(name, [M('cube', color, { style: 'shiny' }), COL(), { type: 'Vehicle', maxSpeed: speed }], { position: [0, 0.35 + h / 2, 0], scale: [w, h, l] });
    b.add('Cabin', [M('cube', '#bfe6ff', { style: 'glass' })], { position: [0, 0.75, -0.08], scale: [0.86, 0.6, 0.5] }, r);
    // a wheel is a cylinder turned on its side; its size is divided by the body's size so wheels stay round
    for (const [n, x, z] of [['Wheel FL', -0.5, 0.32], ['Wheel FR', 0.5, 0.32], ['Wheel BL', -0.5, -0.32], ['Wheel BR', 0.5, -0.32]]) b.add(n, [M('cylinder', '#1b1b1b')], { position: [x, -0.5, z], rotation: [0, 0, 90], scale: [0.7 / h, 0.25 / w, 0.7 / l] }, r);
    for (const x of [-0.32, 0.32]) b.add('Headlight', [M('sphere', '#fff7c8', { style: 'glow' })], { position: [x, 0.05, 0.5], scale: [0.14, 0.2, 0.04] }, r);
    return b.list;
  }

  Lib.builder = builder; Lib.M = M; Lib.COL = COL; Lib.RB = RB; Lib.HUMAN = HUMAN;
  return Lib;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'library', fn: FizzLibraryModule });
FizzLibraryModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
