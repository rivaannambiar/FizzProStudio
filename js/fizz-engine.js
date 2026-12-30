/*!
 * Fizz Studio — engine building blocks
 * Shared by the editor and by running games:
 *   Fizz.Util        small helpers
 *   Fizz.Components  the components you can add in the Inspector, with their default settings
 *   Fizz.Patterns    hand-drawn textures (bricks, grass, tiles...) made in code, no image files needed
 *   Fizz.Assets      imported models, pictures and sounds
 *   Fizz.Build       turns an object's settings into Three.js meshes and lights
 *   Fizz.Sky         the sky dome
 *   Fizz.Audio       built-in sound effects and music, made with the Web Audio API
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzEngineModule(Fizz) {
  'use strict';

  /* ---------------- libraries (Three.js and cannon-es arrive from a CDN) ---------------- */
  Fizz.whenLibsReady = function (cb) {
    if (Fizz.libs) { cb(Fizz.libs); return; }
    (Fizz._libWaiters = Fizz._libWaiters || []).push(cb);
  };
  Fizz.setLibs = function (libs) {
    Fizz.libs = libs;
    const w = Fizz._libWaiters || [];
    Fizz._libWaiters = [];
    for (const cb of w) { try { cb(libs); } catch (e) { console.error(e); } }
  };
  const T = () => Fizz.libs.THREE;

  /* ---------------- helpers ---------------- */
  const U = Fizz.Util = {
    id(prefix) { return (prefix || 'o') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); },
    clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); },
    comp(obj, type) { return obj && obj.components ? obj.components.find(c => c.type === type) || null : null; },
    clamp(x, a, b) { return Math.min(b, Math.max(a, x)); },
    escapeHTML(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    deg: Math.PI / 180,
    debounce(fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(this, a), ms); }; },
    fmtBytes(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  };

  /* ---------------- components ---------------- */
  Fizz.Components = {
    MeshRenderer: { label: 'Shape', desc: 'What it looks like: a shape, a color and a pattern.', defaults: { shape: 'cube', color: '#e9e2d6', style: 'standard', pattern: 'none', texture: null, tiling: 1, opacity: 1, castShadows: true, model: null, animation: '', billboard: 'y', pixelated: false, depth: 0.12 } },
    Collider: { label: 'Collider', desc: 'Makes it solid, so things bump into it and touch events work.', defaults: { shape: 'auto', isTrigger: false, size: null, center: [0, 0, 0] } },
    Rigidbody: { label: 'Rigidbody', desc: 'Physics. It falls, bounces, slides and can be pushed.', defaults: { mass: 1, useGravity: true, isKinematic: false, bounciness: 0.1, friction: 0.5, drag: 0.05, freezePosition: [false, false, false], freezeRotation: [false, false, false] } },
    PlayerController: { label: 'Player Controller', desc: 'Walk with WASD or the arrow keys, look with the mouse, jump with Space, run with Shift, crawl with C.', defaults: { view: 'first', walkSpeed: 5, runSpeed: 9, jumpHeight: 1.6, mouseSensitivity: 1, cameraDistance: 5, canJump: true, canRun: true, doubleJump: false, canCrawl: true, crawlSpeed: 2, crawlKey: 'c', turnSpeed: 12, headBob: true, flashlight: 'none', flashColor: '#fff4d6', flashBrightness: 1.2 } },
    Light: { label: 'Light', desc: 'Lights up the scene. A sun lights everything.', defaults: { kind: 'sun', color: '#fff3df', brightness: 1, range: 12, shadows: true, flicker: 'none', flickerSpeed: 1 } },
    Camera: { label: 'Camera', desc: 'A camera you can switch to. Fixed, following, orbiting, top-down or side-on, and orthographic for 2D games.', defaults: { fov: 60, main: true, mode: 'fixed', target: '', offset: [0, 4, -8], smooth: 0.12, ortho: false, size: 10 } },
    Script: { label: 'Script', desc: 'Your Fizz code. Makes it do things.', defaults: { script: null, vars: {} } },
    UIText: { label: 'UI Text', desc: 'Words on the screen, like a score.', defaults: { text: 'Score: 0', anchor: 'top-left', offsetX: 24, offsetY: 24, fontSize: 28, color: '#ffffff', font: 'bubbly', background: true } },
    UIButton: { label: 'UI Button', desc: 'A button on the screen. Pick what it does, or use `when clicked` in its script.', defaults: { text: 'Click me', anchor: 'bottom', offsetX: 0, offsetY: 40, fontSize: 22, color: '#ffffff', background: '#ff4f5a', action: 'none', actionValue: '' } },
    UIImage: { label: 'UI Image', desc: 'A picture on the screen: a logo, an icon, a portrait.', defaults: { picture: '', anchor: 'top-left', offsetX: 24, offsetY: 24, width: 120, height: 120, fit: 'contain', round: 0, opacity: 1 } },
    UIBar: { label: 'UI Bar', desc: 'A bar that fills up: health, energy, progress. Link it to a global variable.', defaults: { variable: 'health', max: 100, value: 100, anchor: 'top-left', offsetX: 24, offsetY: 24, width: 220, height: 24, color: '#7ed957', lowColor: '#ff4f5a', back: 'rgba(0,0,0,0.45)', label: '{value} / {max}' } },
    UIPanel: { label: 'UI Panel', desc: 'A coloured box behind other UI, for menus and pop-ups.', defaults: { anchor: 'center', offsetX: 0, offsetY: 0, width: 360, height: 260, color: '#140c14', opacity: 0.85, round: 18, border: '' } }
  };
  Fizz.makeComponent = function (type, over) {
    const def = Fizz.Components[type];
    return Object.assign({ type }, U.clone(def ? def.defaults : {}), over || {});
  };
  Fizz.newObject = function (name, comps, transform) {
    return {
      id: U.id('o'), name: name || 'Object', tag: '', parent: null, active: true,
      transform: Object.assign({ position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, transform || {}),
      components: (comps || []).map(c => typeof c === 'string' ? Fizz.makeComponent(c) : Fizz.makeComponent(c.type, c))
    };
  };
  Fizz.defaultSceneSettings = function () {
    return { sky: 'day', skyColor: '#8fd3ff', fog: true, fogDistance: 140, ambient: 1, gravity: -18, transition: 'fade', twoD: false };
  };

  /* ---------------- patterns (procedural textures) ---------------- */
  const patternCache = new Map();
  const PATTERNS = ['none', 'checker', 'grid', 'bricks', 'planks', 'tiles', 'grass', 'stone', 'dots', 'stripes', 'wood', 'metal', 'rust', 'concrete', 'carpet', 'sand', 'water', 'marble', 'plaid', 'hex', 'diamonds', 'rug'];
  function drawPattern(name, hex) {
    const THREE = T();
    const S = 256;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    const base = new THREE.Color(hex || '#cccccc');
    const black = new THREE.Color(0, 0, 0), white = new THREE.Color(1, 1, 1);
    const shade = k => { const col = base.clone(); if (k < 0) col.lerp(black, -k); else col.lerp(white, k); return '#' + col.getHexString(); };
    let seed = 7919;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wrap = (x, y, r, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + r >= 0 && X - r <= S && Y + r >= 0 && Y - r <= S) fn(X, Y); } };
    g.fillStyle = shade(0); g.fillRect(0, 0, S, S);
    switch (name) {
      case 'checker':
        g.fillStyle = shade(0.14); g.fillRect(0, 0, S, S);
        g.fillStyle = shade(-0.1); g.fillRect(0, 0, S / 2, S / 2); g.fillRect(S / 2, S / 2, S / 2, S / 2);
        break;
      case 'grid':
        g.strokeStyle = shade(-0.28); g.lineWidth = 6; g.strokeRect(3, 3, S - 6, S - 6);
        g.strokeStyle = shade(-0.12); g.lineWidth = 2;
        g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
        break;
      case 'bricks': {
        g.fillStyle = shade(0.55); g.fillRect(0, 0, S, S);
        const rows = 4, rh = S / rows, bw = S / 2, gap = 5;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * bw / 2;
          for (let b = -1; b < 3; b++) {
            g.fillStyle = shade(rnd() * 0.18 - 0.1);
            const x = b * bw + off;
            g.fillRect(x + gap / 2, r * rh + gap / 2, bw - gap, rh - gap);
            g.fillStyle = 'rgba(255,255,255,0.07)';
            g.fillRect(x + gap / 2, r * rh + gap / 2, bw - gap, 4);
          }
        }
        break;
      }
      case 'planks': {
        const n = 4, pw = S / n;
        for (let p = 0; p < n; p++) {
          g.fillStyle = shade(rnd() * 0.16 - 0.08); g.fillRect(p * pw, 0, pw, S);
          g.strokeStyle = shade(-0.18); g.lineWidth = 1.5;
          for (let k = 0; k < 5; k++) {
            const x = p * pw + 6 + rnd() * (pw - 12);
            g.beginPath(); g.moveTo(x, 0);
            for (let y = 0; y <= S; y += 32) g.lineTo(x + Math.sin(y * 0.05 + k) * 3, y);
            g.stroke();
          }
          g.fillStyle = shade(-0.38); g.fillRect(p * pw, 0, 3, S);
          const jy = rnd() * S; g.fillRect(p * pw, jy, pw, 3);
        }
        break;
      }
      case 'tiles': {
        g.fillStyle = shade(-0.22); g.fillRect(0, 0, S, S);
        const n = 2, tw = S / n, gp = 4;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          g.fillStyle = shade(0.06 + rnd() * 0.06 - 0.03);
          g.fillRect(i * tw + gp, j * tw + gp, tw - gp * 2, tw - gp * 2);
          g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(i * tw + gp, j * tw + gp, tw - gp * 2, 6);
        }
        break;
      }
      case 'grass': {
        for (let k = 0; k < 2600; k++) {
          const x = rnd() * S, y = rnd() * S, len = 4 + rnd() * 9, a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
          g.strokeStyle = shade(rnd() * 0.32 - 0.18); g.lineWidth = 1 + rnd() * 1.2;
          wrap(x, y, len, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * len, Y + Math.sin(a) * len); g.stroke(); });
        }
        break;
      }
      case 'stone': {
        g.fillStyle = shade(-0.3); g.fillRect(0, 0, S, S);
        for (let k = 0; k < 34; k++) {
          const x = rnd() * S, y = rnd() * S, r = 18 + rnd() * 22, col = shade(rnd() * 0.24 - 0.1);
          wrap(x, y, r, (X, Y) => {
            g.fillStyle = col; g.beginPath();
            for (let s = 0; s < 9; s++) { const ang = s / 9 * Math.PI * 2, rr = r * (0.75 + 0.25 * Math.sin(s * 2.3 + k)); g.lineTo(X + Math.cos(ang) * rr, Y + Math.sin(ang) * rr); }
            g.closePath(); g.fill();
          });
        }
        break;
      }
      case 'dots': {
        g.fillStyle = shade(0.32);
        const pts = [[64, 64], [192, 192], [192, 64], [64, 192]];
        pts.forEach(([x, y], i) => { if (i < 2) { g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill(); } });
        g.fillStyle = shade(-0.12);
        pts.forEach(([x, y], i) => { if (i >= 2) { g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fill(); } });
        break;
      }
      case 'stripes': {
        g.fillStyle = shade(0.22);
        for (let k = -2; k < 4; k++) { g.beginPath(); const o = k * 128; g.moveTo(o, 0); g.lineTo(o + 64, 0); g.lineTo(o + 64 + S, S); g.lineTo(o + S, S); g.closePath(); g.fill(); }
        break;
      }
      case 'wood': {
        for (let y = 0; y < S; y += 2) { g.fillStyle = shade(Math.sin(y * 0.09) * 0.06 + (rnd() - 0.5) * 0.05); g.fillRect(0, y, S, 2); }
        g.strokeStyle = shade(-0.22); g.lineWidth = 1.2;
        for (let k = 0; k < 14; k++) { const y0 = rnd() * S; g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, y0 + Math.sin(x * 0.03 + k) * 4); g.stroke(); }
        for (let k = 0; k < 2; k++) { const x = rnd() * S, y = rnd() * S; wrap(x, y, 14, (X, Y) => { g.fillStyle = shade(-0.3); g.beginPath(); g.ellipse(X, Y, 12, 5, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = shade(-0.15); g.beginPath(); g.ellipse(X, Y, 18, 8, 0, 0, Math.PI * 2); g.stroke(); }); }
        break;
      }
      case 'metal': {
        for (let y = 0; y < S; y++) { g.fillStyle = shade((rnd() - 0.5) * 0.07); g.fillRect(0, y, S, 1); }
        g.strokeStyle = shade(-0.25); g.lineWidth = 3; g.strokeRect(1.5, 1.5, S - 3, S - 3);
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.strokeRect(5, 5, S - 10, S - 10);
        for (const [x, y] of [[14, 14], [S - 14, 14], [14, S - 14], [S - 14, S - 14]]) { g.fillStyle = shade(-0.3); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = shade(0.35); g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.5, 0, 7); g.fill(); }
        break;
      }
      case 'rust': {
        const rust = new THREE.Color('#9a4a1c'), dark = new THREE.Color('#4a2410');
        for (let k = 0; k < 120; k++) {
          const x = rnd() * S, y = rnd() * S, r = 4 + rnd() * 26, mix = base.clone().lerp(rnd() < 0.5 ? rust : dark, 0.45 + rnd() * 0.5);
          wrap(x, y, r, (X, Y) => { g.fillStyle = '#' + mix.getHexString(); g.globalAlpha = 0.35 + rnd() * 0.5; g.beginPath(); g.ellipse(X, Y, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); g.fill(); });
        }
        g.globalAlpha = 1;
        for (let k = 0; k < 900; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(70,30,10,.4)' : 'rgba(200,110,50,.35)'; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
        break;
      }
      case 'concrete': {
        for (let k = 0; k < 4000; k++) { g.fillStyle = shade((rnd() - 0.5) * 0.3); g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
        g.strokeStyle = shade(-0.3); g.lineWidth = 1;
        for (let k = 0; k < 3; k++) { let x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (rnd() - 0.5) * 30; y += rnd() * 20; g.lineTo(x, y); } g.stroke(); }
        break;
      }
      case 'carpet': {
        for (let k = 0; k < 9000; k++) { g.fillStyle = shade((rnd() - 0.5) * 0.25); g.fillRect(rnd() * S, rnd() * S, 1.5, 1.5); }
        g.strokeStyle = shade(0.12); g.lineWidth = 3;
        for (let i = -S; i < S * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
        break;
      }
      case 'sand': {
        for (let k = 0; k < 6000; k++) { g.fillStyle = shade((rnd() - 0.5) * 0.28); g.fillRect(rnd() * S, rnd() * S, 1.4, 1.4); }
        g.strokeStyle = shade(0.12); g.lineWidth = 2;
        for (let y = 10; y < S; y += 32) { g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 2 * 2 + y) * 5); g.stroke(); }
        break;
      }
      case 'water': {
        g.lineWidth = 3;
        for (let y = 0; y < S; y += 16) { g.strokeStyle = shade(0.08 + ((y / 16) % 3) * 0.06); g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 4 + y * 0.3) * 4); g.stroke(); }
        for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(rnd() * S, rnd() * S, 8 + rnd() * 10, 2); }
        break;
      }
      case 'marble': {
        g.fillStyle = shade(0.15); g.fillRect(0, 0, S, S);
        for (let k = 0; k < 9; k++) {
          let x = rnd() * S, y = 0;
          g.strokeStyle = k % 3 ? shade(-0.2) : shade(-0.4); g.lineWidth = 0.6 + rnd() * 2;
          g.beginPath(); g.moveTo(x, y);
          while (y < S) { x += (rnd() - 0.5) * 22; y += 6 + rnd() * 10; g.lineTo(x, y); }
          g.stroke();
        }
        break;
      }
      case 'diamonds': {
        // old-fashioned wallpaper: rows of diamonds with a little dot inside
        const D = 64;
        for (let y = 0; y < S + D; y += D) for (let x = 0; x < S + D; x += D) for (const [ox, oy] of [[0, 0], [D / 2, D / 2]]) {
          const cx = x + ox, cy = y + oy;
          g.fillStyle = shade(-0.18); g.beginPath(); g.moveTo(cx, cy - 22); g.lineTo(cx + 14, cy); g.lineTo(cx, cy + 22); g.lineTo(cx - 14, cy); g.closePath(); g.fill();
          g.fillStyle = shade(0.25); g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 11); g.lineTo(cx - 7, cy); g.closePath(); g.fill();
        }
        break;
      }
      case 'rug': {
        // a rug with two bright stripes near each edge
        g.fillStyle = '#ffd23f'; for (const p of [18, 40]) { g.fillRect(p, 0, 8, S); g.fillRect(S - p - 8, 0, 8, S); g.fillRect(0, p, S, 8); g.fillRect(0, S - p - 8, S, 8); }
        break;
      }
      case 'plaid': {
        g.globalAlpha = 0.35;
        for (const [pos, w, k] of [[20, 30, -0.3], [90, 10, 0.4], [150, 40, -0.35], [220, 8, 0.4]]) { g.fillStyle = shade(k); g.fillRect(pos, 0, w, S); g.fillRect(0, pos, S, w); }
        g.globalAlpha = 1;
        break;
      }
      case 'hex': {
        g.strokeStyle = shade(-0.3); g.lineWidth = 3;
        const R = 32, hgt = Math.sqrt(3) * R;
        for (let col = -1; col < 6; col++) for (let row = -1; row < 6; row++) {
          const cx = col * R * 1.5, cy = row * hgt + (col % 2 ? hgt / 2 : 0);
          g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke();
        }
        break;
      }
      default: break;
    }
    return c;
  }
  Fizz.Patterns = {
    list: PATTERNS,
    get(name, hex) {
      const key = name + '|' + hex;
      if (patternCache.has(key)) return patternCache.get(key);
      const THREE = T();
      const tex = new THREE.CanvasTexture(drawPattern(name, hex));
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      patternCache.set(key, tex);
      return tex;
    },
    preview(name, hex) { return drawPattern(name, hex).toDataURL(); }
  };

  /* ---------------- assets ---------------- */
  const A = Fizz.Assets = {
    project: null,
    textures: new Map(),
    models: new Map(),
    modelReady: new Map(),
    blobURLs: new Map(),
    sounds: new Map(),
    setProject(p) { this.project = p; },
    find(id) { return this.project && (this.project.assets || []).find(a => a.id === id) || null; },
    findByName(name, type) {
      if (!this.project) return null;
      const n = String(name).toLowerCase();
      return (this.project.assets || []).find(a => (!type || a.type === type) && (a.name.toLowerCase() === n || a.name.toLowerCase().replace(/\.[a-z0-9]+$/, '') === n)) || null;
    },
    dataToBytes(dataURL) {
      const i = dataURL.indexOf(',');
      const bin = atob(dataURL.slice(i + 1));
      const out = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k);
      return out;
    },
    blobURL(asset) {
      if (this.blobURLs.has(asset.id)) return this.blobURLs.get(asset.id);
      const mime = (asset.data.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream';
      const url = URL.createObjectURL(new Blob([this.dataToBytes(asset.data)], { type: mime }));
      this.blobURLs.set(asset.id, url);
      return url;
    },
    getTexture(id) {
      if (this.textures.has(id)) return this.textures.get(id);
      const THREE = T();
      if (typeof id === 'string' && id.startsWith('builtin:')) {
        const cv = Fizz.Library && Fizz.Library.spriteCanvas ? Fizz.Library.spriteCanvas(id.slice(8)) : null;
        if (!cv) return null;
        const bt = new THREE.CanvasTexture(cv);
        bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 4;
        bt.userData.aspect = cv.width / cv.height;
        this.textures.set(id, bt);
        return bt;
      }
      const asset = this.find(id);
      if (!asset) return null;
      const tex = new THREE.Texture();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      if (asset.format === 'tga' && Fizz.libs.TGALoader) {
        try {
          const t2 = new Fizz.libs.TGALoader().parse(this.dataToBytes(asset.data).buffer);
          t2.colorSpace = THREE.SRGBColorSpace; t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.needsUpdate = true;
          this.textures.set(id, t2); return t2;
        } catch (e) { console.warn('TGA failed', e); }
      }
      const img = new Image();
      tex.userData.listeners = [];
      if (asset.meta && asset.meta.w) tex.userData.aspect = asset.meta.w / asset.meta.h;
      img.onload = () => {
        tex.image = img; tex.needsUpdate = true;
        tex.userData.aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        tex.userData.loaded = true;
        for (const fn of tex.userData.listeners) { try { fn(tex); } catch (e) { /* mesh gone */ } }
        tex.userData.listeners = [];
      };
      img.src = asset.data;
      this.textures.set(id, tex);
      return tex;
    },
    whenTextureReady(tex, fn) {
      if (!tex) return;
      if (tex.image && (tex.image.width || tex.userData.loaded || tex.isCanvasTexture)) { fn(tex); return; }
      (tex.userData.listeners = tex.userData.listeners || []).push(fn);
    },
    aspectOf(id) {
      const t = id ? this.getTexture(id) : null;
      return t && t.userData.aspect ? t.userData.aspect : 1;
    },
    /** A fresh <video> element for a video asset (each TV gets its own). */
    getVideo(id) {
      const asset = this.find(id);
      if (!asset) return null;
      const v = document.createElement('video');
      v.src = this.blobURL(asset); v.loop = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto';
      return v;
    },
    /** Loads (once) and returns { root, animations, size, center } for a model asset. */
    loadModel(id) {
      if (id && String(id).includes('::')) { const base = String(id).split('::')[0]; return this.loadModel(base).then(() => { const t = this.modelSync(id); if (!t) throw new Error('Missing model part'); return t; }); }
      if (this.models.has(id)) return this.models.get(id);
      const asset = this.find(id);
      const p = asset ? this._parseModel(asset).then(tpl => { this.modelReady.set(id, tpl); return tpl; }) : Promise.reject(new Error('Missing model'));
      p.catch(e => console.warn('Model failed to load:', asset && asset.name, e));
      this.models.set(id, p);
      return p;
    },
    modelSync(id) {
      if (id && String(id).includes('::')) {
        const [base, spec] = String(id).split('::');
        const bt = this.modelReady.get(base); if (!bt) return null;
        const have = this.partCache.get(id);
        if (have && have.from === bt) return have;
        const t = this.derivePart(bt, spec); if (t) { t.from = bt; this.partCache.set(id, t); }
        return t;
      }
      return this.modelReady.get(id) || null;
    },
    partCache: new Map(),
    /** The node a part path ("0.2.1" = child indexes from the model root) points at. */
    nodeAt(root, path) { let n = root; for (const i of String(path).split('.')) { if (i === '') continue; n = n && n.children[+i]; } return n || null; },
    /** The pieces a model is made of, as [{path, name, node}], for "Break into parts". */
    modelParts(tpl) {
      if (!tpl || tpl.skinned) return [];
      let n = tpl.root, path = '';
      for (let guard = 0; guard < 8; guard++) {
        const kids = n.children.filter(c => { let m = false; c.traverse(x => { if (x.isMesh) m = true; }); return m; });
        if (kids.length === 1 && !n.isMesh) { path += (path === '' ? '' : '.') + n.children.indexOf(kids[0]); n = kids[0]; continue; }
        return kids.map((c, k) => ({ path: (path === '' ? '' : path + '.') + n.children.indexOf(c), name: c.name || ('Part ' + (k + 1)), node: c }));
      }
      return [];
    },
    /** spec "p" = only that piece (centred on itself); spec "-p1,p2" = the model without those pieces. */
    /** Parses a cut token "b(x1 y1 z1 x2 y2 z2)" (grab whole pieces) or "s(…)" (slice through), in model space. */
    _cutBox(tok) {
      const m = /^([bs])\(([^)]*)\)$/.exec(tok); if (!m) return null; const v = m[2].trim().split(/\s+/).map(Number); if ((v.length !== 6 && v.length !== 9) || v.some(isNaN)) return null;
      const THREE = T(); const bx = new THREE.Box3(new THREE.Vector3(v[0], v[1], v[2]), new THREE.Vector3(v[3], v[4], v[5])); bx.slice = m[1] === 's';
      // optional turn (degrees, like the Cut Box's rotation): points are turned back into the box's own frame before testing
      if (v.length === 9 && (v[6] || v[7] || v[8])) {
        const D = Math.PI / 180, ctr = bx.getCenter(new THREE.Vector3());
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(v[6] * D, v[7] * D, v[8] * D, 'YXZ')).invert();
        bx.toBox = p => p.sub(ctr).applyQuaternion(q).add(ctr);
      }
      return bx;
    },
    _inCut(bx, p) { if (bx.toBox) p = bx.toBox(p.clone()); return bx.containsPoint(p); },
    /** Which triangles a "grab" cut takes: whole connected pieces mostly inside the box; if none, the triangles inside it. Map(mesh -> Set of first-index). */
    _boxPick(meshes, bx) {
      const THREE = T(), pick = new Map(), loose = new Map();
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3();
      let any = false;
      for (const mesh of meshes) {
        const g = mesh.geometry, pos = g.attributes.position; if (!pos) continue;
        const n = g.index ? g.index.count : pos.count, at = i => g.index ? g.index.getX(i) : i, mw = mesh.matrixWorld;
        const key = new Map(), par = new Int32Array(pos.count);
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = Math.round(v.x * 1e4) + ',' + Math.round(v.y * 1e4) + ',' + Math.round(v.z * 1e4); if (key.has(k)) par[i] = key.get(k); else { key.set(k, i); par[i] = i; } }
        const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
        const join = (x, y) => { x = find(x); y = find(y); if (x !== y) par[x] = y; };
        for (let i = 0; i + 2 < n; i += 3) { join(at(i), at(i + 1)); join(at(i), at(i + 2)); }
        const isle = new Map(), inside = [];
        for (let i = 0; i + 2 < n; i += 3) {
          a.fromBufferAttribute(pos, at(i)).applyMatrix4(mw); b.fromBufferAttribute(pos, at(i + 1)).applyMatrix4(mw); c.fromBufferAttribute(pos, at(i + 2)).applyMatrix4(mw);
          const all = this._inCut(bx, a) && this._inCut(bx, b) && this._inCut(bx, c);
          const inb = all || this._inCut(bx, v.copy(a).add(b).add(c).multiplyScalar(1 / 3)); if (inb) inside.push(i);
          const r = find(at(i)); const s = isle.get(r) || { t: 0, in: 0, tris: [], all: [] }; s.t++; if (inb) s.in++; if (all) s.all.push(i); s.tris.push(i); isle.set(r, s);
        }
        const set = new Set();
        // whole pieces that are mostly inside, plus any bit lying fully inside the box (door parts joined to the wall or frame)
        for (const s of isle.values()) { if (s.in / s.t >= 0.5) s.tris.forEach(i => set.add(i)); else s.all.forEach(i => set.add(i)); }
        if (set.size) any = true;
        pick.set(mesh, set); loose.set(mesh, new Set(inside));
      }
      // if nothing at all qualified, take the triangles whose middle is inside
      return any ? pick : loose;
    },
    /** Keeps the triangles (by first index) that keep(i) says yes to. Returns false if none are left. */
    _keepTris(mesh, keep) {
      const src = mesh.geometry, pos = src.attributes.position; if (!pos) return false;
      const n = src.index ? src.index.count : pos.count, idxAt = i => src.index ? src.index.getX(i) : i;
      const groups = src.groups && src.groups.length ? src.groups : [{ start: 0, count: n, materialIndex: 0 }];
      const out = [], newGroups = [];
      for (const g of groups) {
        const st = out.length;
        for (let i = g.start; i + 2 < Math.min(n, g.start + g.count); i += 3) if (keep(i)) out.push(idxAt(i), idxAt(i + 1), idxAt(i + 2));
        if (out.length > st) newGroups.push({ start: st, count: out.length - st, materialIndex: g.materialIndex });
      }
      if (!out.length) return false;
      if (out.length === n) return true;
      const geo = src.clone(); geo.setIndex(out); geo.clearGroups();
      if (src.groups && src.groups.length) newGroups.forEach(g => geo.addGroup(g.start, g.count, g.materialIndex));
      const flat = geo.toNonIndexed(); geo.dispose();
      flat.computeBoundingBox(); flat.computeBoundingSphere();
      mesh.geometry = flat; return true;
    },
    /** Slices a mesh's triangles exactly along the box walls, keeping the inside or the outside part. */
    _sliceTris(mesh, bx, keepInside) {
      const THREE = T(), src = mesh.geometry, pos = src.attributes.position; if (!pos) return false;
      const names = Object.keys(src.attributes).filter(k => !/^skin/.test(k) && src.attributes[k].itemSize <= 4);
      const n = src.index ? src.index.count : pos.count, at = i => src.index ? src.index.getX(i) : i, mw = mesh.matrixWorld;
      const groups = src.groups && src.groups.length ? src.groups : [{ start: 0, count: n, materialIndex: 0 }];
      const outA = {}; names.forEach(k => { outA[k] = []; });
      const newGroups = []; let tris = 0;
      const lo = [bx.min.x, bx.min.y, bx.min.z], hi = [bx.max.x, bx.max.y, bx.max.z];
      const vert = i => { const w = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mw); if (bx.toBox) bx.toBox(w); const d = {}; names.forEach(k => { const A = src.attributes[k], r = []; for (let j = 0; j < A.itemSize; j++) r.push(A.getComponent(i, j)); d[k] = r; }); return { w: [w.x, w.y, w.z], d }; };
      const lerp = (p, q, t) => { const d = {}; names.forEach(k => { d[k] = p.d[k].map((v, j) => v + (q.d[k][j] - v) * t); }); return { w: p.w.map((v, j) => v + (q.w[j] - v) * t), d }; };
      // keep the side of plane (axis, val) where sign*(x-val) >= 0
      const clip = (poly, ax, val, sign) => {
        const out = [];
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length], dp = sign * (p.w[ax] - val), dq = sign * (q.w[ax] - val);
          if (dp >= 0) out.push(p);
          if ((dp >= 0) !== (dq >= 0)) out.push(lerp(p, q, dp / (dp - dq)));
        }
        return out;
      };
      const tiny = (a, b, c) => { const u = [b.w[0] - a.w[0], b.w[1] - a.w[1], b.w[2] - a.w[2]], v = [c.w[0] - a.w[0], c.w[1] - a.w[1], c.w[2] - a.w[2]]; const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; return x * x + y * y + z * z < 1e-12; };
      const emit = poly => { for (let i = 1; i + 1 < poly.length; i++) { if (tiny(poly[0], poly[i], poly[i + 1])) continue; for (const v of [poly[0], poly[i], poly[i + 1]]) names.forEach(k => outA[k].push(...v.d[k])); tris++; } };
      for (const g of groups) {
        const st = tris;
        for (let i = g.start; i + 2 < Math.min(n, g.start + g.count); i += 3) {
          let poly = [vert(at(i)), vert(at(i + 1)), vert(at(i + 2))];
          const allIn = poly.every(v => v.w.every((x, j) => x >= lo[j] && x <= hi[j]));
          const allOut = [0, 1, 2].some(j => poly.every(v => v.w[j] < lo[j]) || poly.every(v => v.w[j] > hi[j]));
          if (allIn || allOut) { if (allIn === keepInside) emit(poly); continue; }
          for (let ax = 0; ax < 3; ax++) for (const [val, sign] of [[lo[ax], 1], [hi[ax], -1]]) {
            if (poly.length < 3) break;
            if (!keepInside) { const outside = clip(poly, ax, val, -sign); if (outside.length >= 3) emit(outside); }
            poly = clip(poly, ax, val, sign);
          }
          if (keepInside && poly.length >= 3) emit(poly);
        }
        if (tris > st) newGroups.push({ start: st * 3, count: (tris - st) * 3, materialIndex: g.materialIndex });
      }
      if (!tris) return false;
      const geo = new THREE.BufferGeometry();
      names.forEach(k => { const A = src.attributes[k]; geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(outA[k]), A.itemSize, A.normalized)); });
      if (src.groups && src.groups.length) newGroups.forEach(gg => geo.addGroup(gg.start, gg.count, gg.materialIndex));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      mesh.geometry = geo; return true;
    },
    /** Connected pieces of one mesh (vertices in the same spot count as joined), as lists of triangle start indices, in a fixed order. */
    _islandsOf(mesh) {
      const g = mesh.geometry; this._isleCache = this._isleCache || new WeakMap();
      if (this._isleCache.has(g)) return this._isleCache.get(g);
      const pos = g.attributes.position; if (!pos) return [];
      const n = g.index ? g.index.count : pos.count, at = i => g.index ? g.index.getX(i) : i;
      const key = new Map(), par = new Int32Array(pos.count);
      for (let i = 0; i < pos.count; i++) { const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4); if (key.has(k)) par[i] = key.get(k); else { key.set(k, i); par[i] = i; } }
      const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      for (let i = 0; i + 2 < n; i += 3) { const a = find(at(i)), b = find(at(i + 1)), c2 = find(at(i + 2)); if (a !== b) par[a] = b; const b2 = find(b); if (c2 !== b2) par[c2] = b2; }
      const groups = new Map();
      for (let i = 0; i + 2 < n; i += 3) { const r = find(at(i)); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
      const out = [...groups.values()].sort((x, y) => x[0] - y[0]);
      this._isleCache.set(g, out); return out;
    },
    /** Every connected piece of a model: [{ path, idx, tris, box, center, size }] in model space. */
    modelIslands(tpl) {
      const THREE = T(), out = [];
      tpl.root.updateMatrixWorld(true);
      const walk = (n, path) => {
        if (n.isMesh && n.visible) {
          const isl = this._islandsOf(n), pos = n.geometry.attributes.position, g = n.geometry, at = i => g.index ? g.index.getX(i) : i, v = new THREE.Vector3();
          isl.forEach((tris, idx) => { const box = new THREE.Box3(); for (const t of tris) for (let k = 0; k < 3; k++) box.expandByPoint(v.fromBufferAttribute(pos, at(t + k)).applyMatrix4(n.matrixWorld)); out.push({ path, idx, tris, box, center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()), mesh: n }); });
        }
        n.children.forEach((ch, i) => walk(ch, path === '' ? String(i) : path + '.' + i));
      };
      walk(tpl.root, '');
      return out;
    },
    /** Applies one cut token to the meshes of a model copy, keeping the inside or outside. */
    _applyCut(c, tok, keepInside) {
      const meshes = []; c.traverse(m => { if (m.isMesh && m.visible) meshes.push(m); });

      const bx = this._cutBox(tok);
      if (!bx) { const n = this.nodeAt(c, tok); if (n) { if (keepInside) return n; n.removeFromParent(); } return null; }
      if (bx.slice) { meshes.forEach(m => { if (!this._sliceTris(m, bx, keepInside)) m.visible = false; }); return null; }
      const pk = this._boxPick(meshes, bx);
      meshes.forEach(m => { const st = pk.get(m) || new Set(); if (!this._keepTris(m, i => keepInside ? st.has(i) : !st.has(i))) m.visible = false; });
      return null;
    },
    /** Triangle sets picked by i(...) / m(...) tokens, per mesh, measured on the untouched copy. */
    _indexSets(c, toks) {
      const want = new Map();
      for (const tok of toks) for (const t of tok.split('+')) {
        const mm = /^([imf])\(([^|)]*)\|([^)]*)\)$/.exec(t.trim()); if (!mm) continue;
        const mesh = this.nodeAt(c, mm[2]); if (!mesh || !mesh.isMesh) continue;
        const set = want.get(mesh) || new Set();
        if (mm[1] === 'f') { for (const r of mm[3].split(',')) { const [x, y] = r.split('-').map(Number); if (isNaN(x)) continue; for (let t2 = x; t2 <= (isNaN(y) ? x : y); t2++) set.add(t2 * 3); } want.set(mesh, set); continue; }
        const ids = mm[3].split(',').map(Number).filter(x => !isNaN(x));
        if (mm[1] === 'i') { const isl = this._islandsOf(mesh); for (const id of ids) (isl[id] || []).forEach(x => set.add(x)); }
        else { const g = mesh.geometry, n = g.index ? g.index.count : g.attributes.position.count; const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]; for (const gr of groups) if (ids.includes(gr.materialIndex)) for (let i = gr.start; i + 2 < gr.start + gr.count; i += 3) set.add(i); }
        want.set(mesh, set);
      }
      return want;
    },
    _isIdx(tok) { return /^[imf]\(/.test(tok); },
    /** spec "-t1,t2,…" = the model with those cuts taken out (in order); spec "t" or "t!t1,t2" = only piece t, after the earlier cuts t1,t2. Tokens: a part path, b(box), s(box), i(path|pieces) or m(path|materials); "a+b" joins pieces. */
    derivePart(tpl, spec) {
      const THREE = T();
      const c = this.cloneModel(tpl); c.updateMatrixWorld(true);
      const toks = str => (str || '').split(/,(?![^(]*\))/).filter(Boolean);
      const meshesOf = () => { const ms = []; c.traverse(m => { if (m.isMesh) ms.push(m); }); return ms; };
      const run = list => { const pre = list.map(t => this._cutBox(t) ? null : this.nodeAt(c, t)); list.forEach((t, i) => { if (this._cutBox(t)) this._applyCut(c, t, false); else if (pre[i]) pre[i].removeFromParent(); c.updateMatrixWorld(true); }); };
      // index-based picks must be measured before anything else changes the triangles
      const applyIdx = (keepToks, removeToks) => {
        const keep = keepToks.length ? this._indexSets(c, keepToks) : null, rem = this._indexSets(c, removeToks);
        for (const m of meshesOf()) {
          const k = keep ? keep.get(m) : null, r = rem.get(m);
          if (keep && !k) { m.visible = false; continue; }
          if (!k && !r) continue;
          if (!this._keepTris(m, i => (k ? k.has(i) : true) && !(r && r.has(i)))) m.visible = false;
        }
        c.updateMatrixWorld(true);
      };
      let root;
      if (spec[0] === '-') {
        const all = toks(spec.slice(1));
        applyIdx([], all.filter(t => this._isIdx(t)));
        run(all.filter(t => !this._isIdx(t)));
        root = c;
      } else {
        const [main, before] = spec.split('!');
        const prev = toks(before);
        const idxMain = this._isIdx(main) || main.includes(')+');
        const mainNode = this._cutBox(main) || idxMain ? null : this.nodeAt(c, main);
        applyIdx(idxMain ? [main] : [], prev.filter(t => this._isIdx(t)));
        run(prev.filter(t => !this._isIdx(t)));
        let piece;
        if (this._cutBox(main) || idxMain) {
          if (this._cutBox(main)) this._applyCut(c, main, true);
          const gone = []; c.traverse(m => { if (m.isMesh && !m.visible) gone.push(m); }); gone.forEach(m => m.removeFromParent());
          let any = false; c.traverse(m => { if (m.isMesh) any = true; }); if (!any) return null;
          piece = c;
        } else {
          const n = mainNode; if (!n || !n.parent) return null;
          n.matrixWorld.decompose(n.position, n.quaternion, n.scale);
          n.removeFromParent(); piece = n;
        }
        piece.updateMatrixWorld(true);
        const box0 = new THREE.Box3(); piece.traverse(m => { if (m.isMesh && m.visible) box0.expandByObject(m); });
        const ctr = box0.isEmpty() ? new THREE.Vector3() : box0.getCenter(new THREE.Vector3());
        piece.position.sub(ctr);
        root = new THREE.Group(); root.add(piece); root.userData.partCenter = ctr;
      }
      root.updateMatrixWorld(true);
      const box = new THREE.Box3(); root.traverse(m => { if (m.isMesh && m.visible) box.expandByObject(m); });
      return { root, animations: spec[0] === '-' ? tpl.animations : [], size: box.isEmpty() ? new THREE.Vector3(1, 1, 1) : box.getSize(new THREE.Vector3()), center: box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), skinned: false, partCenter: root.userData.partCenter || null };
    },
    preload(project) {
      const ids = new Set();
      for (const sc of project.scenes || []) for (const o of sc.objects || []) { const mr = U.comp(o, 'MeshRenderer'); if (mr && mr.shape === 'model' && mr.model) ids.add(mr.model); }
      for (const pf of project.prefabs || []) for (const o of pf.objects || []) { const mr = U.comp(o, 'MeshRenderer'); if (mr && mr.shape === 'model' && mr.model) ids.add(mr.model); }
      return Promise.all([...ids].map(id => this.loadModel(id).catch(() => null)));
    },
    /** Unity imports: puts the right picture and colour on a model's material, using the Unity .mat files that came with it. */
    _unityMat(asset, mt) {
      const um = asset.meta.unityMats, keys = Object.keys(um); if (!keys.length) return;
      const clean = n => String(n || '').toLowerCase().replace(/\s*\(instance\)/g, '').replace(/[._ -]?(mat|material)$/, '').replace(/\.\d+$/, '').trim();
      const k = clean(mt.name); let m = um[k];
      if (!m) { const hit = keys.find(x => x && k && (x.includes(k) || k.includes(x))); m = hit ? um[hit] : keys.length === 1 ? um[keys[0]] : null; }
      if (!m) return;
      const empty = !mt.map || !mt.map.image || (mt.map.image.width || 0) <= 1;
      if (m.tex && empty) { const t = this.getTexture(m.tex); if (t) { mt.map = t; if (mt.color) mt.color.set('#ffffff'); } }
      else if (m.color && mt.color && empty) mt.color.setRGB(m.color[0], m.color[1], m.color[2]);
      if (m.normal && 'normalMap' in mt && !mt.normalMap) { const t = this.getTexture(m.normal); if (t) mt.normalMap = t; }
      mt.needsUpdate = true;
    },
    _manager(asset) {
      const THREE = T();
      const m = new THREE.LoadingManager();
      const self = this;
      m.setURLModifier(url => {
        if (/^(data|blob):/.test(url)) return url;
        const base = decodeURIComponent(url.split(/[\\/]/).pop().split('?')[0]).toLowerCase();
        const stem = base.replace(/\.[a-z0-9]+$/, '');
        const list = (self.project && self.project.assets) || [];
        const hit = list.find(a => a.type === 'texture' && a.name.toLowerCase() === base) || list.find(a => a.type === 'texture' && a.name.toLowerCase().replace(/\.[a-z0-9]+$/, '') === stem);
        if (hit) return self.blobURL(hit);
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
      });
      return m;
    },
    _parseModel(asset) {
      const L = Fizz.libs, THREE = L.THREE;
      return new Promise((resolve, reject) => {
        const done = (obj, animations) => {
          const wrapper = new THREE.Group();
          wrapper.add(obj);
          const s = (asset.meta && asset.meta.scale) || 1;
          obj.scale.multiplyScalar(s);
          wrapper.updateMatrixWorld(true);
          obj.traverse(o => {
            if (o.isMesh) {
              o.castShadow = true; o.receiveShadow = true;
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              mats.forEach(mt => { if (mt && asset.meta && asset.meta.unityMats) this._unityMat(asset, mt); if (mt && mt.map) mt.map.colorSpace = THREE.SRGBColorSpace; if (mt && 'shininess' in mt && mt.shininess > 60) mt.shininess = 30; });
            }
          });
          const box = new THREE.Box3().setFromObject(wrapper);
          const size = box.isEmpty() ? new THREE.Vector3(1, 1, 1) : box.getSize(new THREE.Vector3());
          const center = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
          resolve({ root: wrapper, animations: animations || [], size, center, skinned: (() => { let k = false; obj.traverse(o => { if (o.isSkinnedMesh) k = true; }); return k; })() });
        };
        try {
          const bytes = this.dataToBytes(asset.data);
          const fmt = asset.format;
          if (fmt === 'glb' || fmt === 'gltf') {
            const loader = new L.GLTFLoader(this._manager(asset));
            const payload = fmt === 'glb' ? bytes.buffer : new TextDecoder().decode(bytes);
            loader.parse(payload, '', gltf => done(gltf.scene, gltf.animations), reject);
          } else if (fmt === 'fbx') {
            const loader = new L.FBXLoader(this._manager(asset));
            const obj = loader.parse(bytes.buffer, '');
            done(obj, obj.animations);
          } else if (fmt === 'obj') {
            const loader = new L.OBJLoader(this._manager(asset));
            const obj = loader.parse(new TextDecoder().decode(bytes));
            obj.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshPhongMaterial') { const c = o.material.color; o.material = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }); } });
            done(obj, []);
          } else reject(new Error('Unsupported model format: ' + fmt));
        } catch (e) { reject(e); }
      });
    },
    cloneModel(tpl) {
      const L = Fizz.libs;
      const c = tpl.skinned && L.SkeletonUtils ? L.SkeletonUtils.clone(tpl.root) : tpl.root.clone(true);
      c.animations = tpl.animations;
      return c;
    },
    decodeSound(asset, ctx) {
      if (this.sounds.has(asset.id)) return this.sounds.get(asset.id);
      const bytes = this.dataToBytes(asset.data);
      const p = ctx.decodeAudioData(bytes.buffer.slice(0));
      this.sounds.set(asset.id, p);
      p.catch(() => this.sounds.delete(asset.id));
      return p;
    },
    reset() {
      for (const u of this.blobURLs.values()) URL.revokeObjectURL(u);
      this.textures.clear(); this.models.clear(); this.modelReady.clear(); this.partCache.clear(); this.blobURLs.clear(); this.sounds.clear();
    }
  };

  /* ---------------- building meshes and lights ---------------- */
  const geoCache = new Map();
  let toonRamp = null;
  function baseGeometry(shape) {
    if (geoCache.has(shape)) return geoCache.get(shape);
    const THREE = T();
    let g;
    switch (shape) {
      case 'sphere:low': g = new THREE.SphereGeometry(0.5, 14, 9); break;
      case 'cylinder:low': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 12); break;
      case 'capsule:low': g = new THREE.CapsuleGeometry(0.5, 1, 4, 12); break;
      case 'cone:low': g = new THREE.ConeGeometry(0.5, 1, 12); break;
      case 'torus:low': g = new THREE.TorusGeometry(0.35, 0.15, 8, 20); break;
      case 'sphere': g = new THREE.SphereGeometry(0.5, 32, 20); break;
      case 'cylinder': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 32); break;
      case 'capsule': g = new THREE.CapsuleGeometry(0.5, 1, 8, 20); break;
      case 'plane': g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); break;
      case 'cone': g = new THREE.ConeGeometry(0.5, 1, 32); break;
      case 'torus': g = new THREE.TorusGeometry(0.35, 0.15, 16, 48); break;
      case 'ramp': g = rampGeometry(); break;
      case 'pyramid': g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g = g.toNonIndexed(); g.computeVertexNormals(); boxProjectUV(g, 1, 1, 1, 1); break;
      case 'gable': g = gableGeometry(); break;
      case 'image': case 'sprite': case 'pixel3d': g = new THREE.PlaneGeometry(1, 1); break;
      default: g = new THREE.BoxGeometry(1, 1, 1);
    }
    geoCache.set(shape, g);
    return g;
  }
  /** a triangular roof: a 1x1 base with the ridge along X at the top */
  function gableGeometry() {
    const THREE = T();
    const a = [-0.5, -0.5, -0.5], b = [0.5, -0.5, -0.5], c = [0.5, -0.5, 0.5], d = [-0.5, -0.5, 0.5], e = [-0.5, 0.5, 0], f = [0.5, 0.5, 0];
    const tris = [a, b, c, a, c, d, d, c, f, d, f, e, b, a, e, b, e, f, a, d, e, c, b, f];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3)); g.computeVertexNormals(); boxProjectUV(g, 1, 1, 1, 1); return g;
  }
  function rampGeometry() {
    const THREE = T();
    const a = [-0.5, -0.5, -0.5], b = [0.5, -0.5, -0.5], c = [0.5, -0.5, 0.5], d = [-0.5, -0.5, 0.5], e = [-0.5, 0.5, 0.5], f = [0.5, 0.5, 0.5];
    // bottom, back, slope, left side, right side (counter-clockwise seen from outside)
    const tris = [a, b, c, a, c, d, d, c, f, d, f, e, a, e, f, a, f, b, a, d, e, b, f, c];
    const pos = new Float32Array(tris.flat());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    boxProjectUV(g, 1, 1, 1, 1);
    return g;
  }
  function boxProjectUV(g, sx, sy, sz, tiling) {
    const THREE = T();
    const pos = g.attributes.position, nor = g.attributes.normal;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      const x = pos.getX(i) * sx, y = pos.getY(i) * sy, z = pos.getZ(i) * sz;
      let u, v;
      if (nx >= ny && nx >= nz) { u = z * Math.sign(nor.getX(i) || 1); v = y; }
      else if (ny >= nx && ny >= nz) { u = x; v = z * -Math.sign(nor.getY(i) || 1); }
      else { u = -x * Math.sign(nor.getZ(i) || 1); v = y; }
      uv[i * 2] = u * tiling; uv[i * 2 + 1] = v * tiling;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  function geometryFor(mr, scale) {
    const shape = mr.shape || 'cube';
    const patterned = (mr.pattern && mr.pattern !== 'none') || mr.texture;
    if (!patterned || !['cube', 'plane', 'ramp'].includes(shape)) return baseGeometry(mr.low && ['sphere', 'cylinder', 'capsule', 'cone', 'torus'].includes(shape) ? shape + ':low' : shape);
    const s = scale || [1, 1, 1];
    const r = v => Math.round(Math.abs(v) * 100) / 100;
    const key = `${shape}|${r(s[0])}|${r(s[1])}|${r(s[2])}|${mr.tiling || 1}`;
    if (geoCache.has(key)) return geoCache.get(key);
    let g = baseGeometry(shape).clone();
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    boxProjectUV(g, r(s[0]) || 1, r(s[1]) || 1, r(s[2]) || 1, mr.tiling || 1);
    g.userData.cached = true;
    geoCache.set(key, g);
    return g;
  }
  function makeMaterial(mr, scale) {
    const THREE = T();
    const style = mr.style || 'standard';
    const pattern = mr.pattern && mr.pattern !== 'none' ? mr.pattern : null;
    let map = null;
    if (pattern) map = Fizz.Patterns.get(pattern, mr.color || '#cccccc');
    else if (mr.texture) map = A.getTexture(mr.texture);
    if (map && !['cube', 'plane', 'ramp'].includes(mr.shape)) {
      map = map.clone();
      const s = scale || [1, 1, 1], t = mr.tiling || 1;
      const k = mr.shape === 'sphere' ? 2 : mr.shape === 'cylinder' || mr.shape === 'capsule' || mr.shape === 'cone' ? Math.PI : 1;
      map.repeat.set(Math.max(1, Math.round(Math.abs(s[0]) * k * t)), Math.max(1, Math.round(Math.abs(s[1]) * t)));
      map.needsUpdate = true;
    }
    const opacity = mr.opacity === undefined ? 1 : +mr.opacity;
    const color = new THREE.Color(pattern ? '#ffffff' : (mr.color || '#ffffff'));
    const common = { color, transparent: opacity < 1, opacity };
    let mat;
    switch (style) {
      case 'toon':
        if (!toonRamp) {
          const data = new Uint8Array([90, 170, 255]);
          toonRamp = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
          toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter; toonRamp.needsUpdate = true;
        }
        mat = new THREE.MeshToonMaterial(Object.assign({ gradientMap: toonRamp }, common)); break;
      case 'shiny': mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.22, metalness: 0.05 }, common)); break;
      case 'metal': mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.32, metalness: 0.9 }, common)); break;
      case 'glow': mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.5, emissive: new THREE.Color(mr.color || '#ffffff'), emissiveIntensity: 1.1 }, common)); break;
      case 'glass': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { transparent: true, opacity: Math.min(opacity, 0.35), roughness: 0.05, metalness: 0.2, depthWrite: false })); break;
      case 'unlit': mat = new THREE.MeshBasicMaterial(common); break;
      case 'neon': mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.3, emissive: new THREE.Color(mr.color || '#ff3bd4'), emissiveIntensity: 2.6 }, common)); break;
      case 'hologram': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { transparent: true, opacity: Math.min(opacity, 0.45), emissive: new THREE.Color(mr.color || '#5cc8ff'), emissiveIntensity: 1.4, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide })); mat.userData.holo = true; break;
      case 'gold': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { color: new THREE.Color(pattern ? '#ffffff' : (mr.color && mr.color !== '#ffffff' ? mr.color : '#ffcc33')), roughness: 0.22, metalness: 1, emissive: new THREE.Color('#3a2600'), emissiveIntensity: 0.4 })); break;
      case 'ice': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { color: new THREE.Color(pattern ? '#ffffff' : (mr.color && mr.color !== '#ffffff' ? mr.color : '#bfeaff')), transparent: true, opacity: Math.min(opacity, 0.78), roughness: 0.08, metalness: 0.1, emissive: new THREE.Color('#123344'), emissiveIntensity: 0.4 })); break;
      case 'rubber': mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, metalness: 0 }, common)); break;
      case 'lava': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { color: new THREE.Color('#3a0a00'), emissive: new THREE.Color(mr.color && mr.color !== '#ffffff' ? mr.color : '#ff4a00'), emissiveIntensity: 1.6, roughness: 0.6 })); mat.userData.pulse = 1.6; break;
      case 'water': mat = new THREE.MeshStandardMaterial(Object.assign({}, common, { color: new THREE.Color(pattern ? '#ffffff' : (mr.color && mr.color !== '#ffffff' ? mr.color : '#2f8fd8')), transparent: true, opacity: Math.min(opacity, 0.72), roughness: 0.05, metalness: 0.15, depthWrite: false })); mat.userData.wave = true; break;
      default: mat = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.82, metalness: 0 }, common));
    }
    // fine-tuning sliders (any style that has them)
    if (mr.shine !== undefined && mr.shine !== '' && mat.roughness !== undefined) mat.roughness = Math.max(0, Math.min(1, 1 - +mr.shine));
    if (+mr.glow > 0 && mat.emissive) { mat.emissive = new THREE.Color(mr.glowColor || mr.color || '#ffffff'); mat.emissiveIntensity = +mr.glow; }
    if (map) mat.map = map;
    if (opacity < 1 && style !== 'glass') mat.depthWrite = opacity > 0.5;
    mat.userData.fizzOwned = true;
    return mat;
  }
  function tintModel(obj, hex) {
    const THREE = T();
    if (!hex || hex.toLowerCase() === '#ffffff') return;
    const tint = new THREE.Color(hex);
    obj.traverse(o => {
      if (!o.isMesh) return;
      const one = m => { const c = m.clone(); if (c.color) c.color.multiply(tint); c.userData.fizzOwned = true; return c; };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  function setOpacityDeep(obj, opacity) {
    obj.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => {
        if (!m) return;
        if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity;
        m.opacity = m.userData.baseOpacity * opacity;
        m.transparent = m.opacity < 0.999 || m.userData.baseOpacity < 1;
        m.depthWrite = m.opacity > 0.5;
        m.needsUpdate = true;
      });
    });
  }
  // Turns a picture into chunky 3D pixels (the "2D to 3D" protocol).
  const extrudeCache = new Map();
  function extrudeImage(img, depth, maxRes) {
    const THREE = T();
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const k = Math.min(1, (maxRes || 48) / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 110;
    const pos = [], col = [], nor = [];
    const sx = 1 / h, aspect = w / h, d = depth / 2;
    const c = new THREE.Color();
    const quad = (a, b, cc, dd, n, color) => { for (const v of [a, b, cc, a, cc, dd]) { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); col.push(color.r, color.g, color.b); } };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const i = (y * w + x) * 4;
      c.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace);
      const x0 = x * sx - aspect / 2, x1 = x0 + sx, y1 = 0.5 - y * sx, y0 = y1 - sx;
      quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d], [0, 0, 1], c);
      quad([x1, y0, -d], [x0, y0, -d], [x0, y1, -d], [x1, y1, -d], [0, 0, -1], c);
      const side = c.clone().multiplyScalar(0.72);
      if (!solid(x - 1, y)) quad([x0, y0, -d], [x0, y0, d], [x0, y1, d], [x0, y1, -d], [-1, 0, 0], side);
      if (!solid(x + 1, y)) quad([x1, y0, d], [x1, y0, -d], [x1, y1, -d], [x1, y1, d], [1, 0, 0], side);
      if (!solid(x, y - 1)) quad([x0, y1, d], [x1, y1, d], [x1, y1, -d], [x0, y1, -d], [0, 1, 0], side);
      if (!solid(x, y + 1)) quad([x0, y0, -d], [x1, y0, -d], [x1, y0, d], [x0, y0, d], [0, -1, 0], side);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }
  function flatImageMesh(mr) {
    const THREE = T();
    const tex0 = mr.texture ? A.getTexture(mr.texture) : null;
    let tex = tex0;
    if (tex0 && mr.pixelated) { tex = tex0.clone(); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.userData = tex0.userData; tex.needsUpdate = true; }
    const unlit = mr.style === 'unlit' || mr.style === 'glow';
    const params = { map: tex, transparent: (mr.opacity === undefined ? 1 : +mr.opacity) < 1, opacity: mr.opacity === undefined ? 1 : +mr.opacity, alphaTest: 0.35, side: THREE.DoubleSide, color: new THREE.Color(mr.texture ? '#ffffff' : (mr.color || '#ffffff')) };
    const mat = unlit ? new THREE.MeshBasicMaterial(params) : new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, params));
    if (tex && mr.texture && mr.color && mr.color.toLowerCase() !== '#ffffff' && mr.color.toLowerCase() !== '#e9e2d6') mat.color.set(mr.color);
    mat.userData.fizzOwned = true;
    const mesh = new THREE.Mesh(baseGeometry('image'), mat);
    if (tex) mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.35 });
    const fit = t => { mesh.scale.x = t && t.userData.aspect ? t.userData.aspect : 1; };
    fit(tex0); if (tex0) A.whenTextureReady(tex0, fit);
    if (mr.shape === 'sprite') mesh.userData.billboard = mr.billboard || 'y';
    mesh.castShadow = mr.castShadows !== false; mesh.receiveShadow = !unlit;
    return mesh;
  }
  function pixelMesh(mr) {
    const THREE = T();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    mat.userData.fizzOwned = true;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), mat);
    mesh.castShadow = mr.castShadows !== false; mesh.receiveShadow = true;
    const tex = mr.texture ? A.getTexture(mr.texture) : null;
    const build = t => {
      const img = t && t.image; if (!img) return;
      const key = mr.texture + '|' + (mr.depth || 0.12);
      let geo = extrudeCache.get(key);
      if (!geo) { geo = extrudeImage(img, Math.max(0.01, +mr.depth || 0.12), 56); extrudeCache.set(key, geo); geoCache.set('x|' + key, geo); }
      mesh.geometry = geo;
    };
    if (tex) A.whenTextureReady(tex, build);
    return mesh;
  }
  function meshFor(obj, mr, opts) {
    const THREE = T();
    const scale = obj.transform && obj.transform.scale;
    if (mr.shape === 'image' || mr.shape === 'sprite') return flatImageMesh(mr);
    if (mr.shape === 'pixel3d') return pixelMesh(mr);
    if (mr.shape === 'model') {
      const tpl = mr.model ? A.modelSync(mr.model) : null;
      if (tpl) {
        const m = A.cloneModel(tpl);
        tintModel(m, mr.color);
        m.traverse(o => { if (o.isMesh) { o.castShadow = mr.castShadows !== false; o.receiveShadow = true; } });
        if (mr.opacity !== undefined && mr.opacity < 1) setOpacityDeep(m, mr.opacity);
        return m;
      }
      const ph = new THREE.Mesh(baseGeometry('cube'), new THREE.MeshStandardMaterial({ color: '#9d8fd1', wireframe: true }));
      ph.userData.placeholder = true;
      if (mr.model && opts && opts.onModelLoaded) A.loadModel(mr.model).then(() => opts.onModelLoaded(obj.id)).catch(() => {});
      return ph;
    }
    const mesh = new THREE.Mesh(geometryFor(mr, scale), makeMaterial(mr, scale));
    mesh.castShadow = mr.castShadows !== false && mr.style !== 'glow' && mr.style !== 'glass';
    mesh.receiveShadow = mr.style !== 'unlit';
    return mesh;
  }
  function lightFor(lc) {
    const THREE = T();
    const color = new THREE.Color(lc.color || '#ffffff');
    const b = lc.brightness === undefined ? 1 : +lc.brightness;
    let light;
    if (lc.kind === 'point') {
      light = new THREE.PointLight(color, 40 * b, lc.range || 12, 2);
      light.castShadow = !!lc.shadows;
      if (light.castShadow) { light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; }
    } else if (lc.kind === 'spot') {
      light = new THREE.SpotLight(color, 70 * b, lc.range || 14, 0.6, 0.45, 2);
      light.castShadow = !!lc.shadows;
      light.target.position.set(0, 0, 1);
      light.add(light.target);
      if (light.castShadow) { light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.001; }
    } else {
      light = new THREE.DirectionalLight(color, 2.6 * b);
      light.castShadow = lc.shadows !== false;
      const sh = light.shadow;
      sh.mapSize.set(2048, 2048);
      sh.camera.left = -34; sh.camera.right = 34; sh.camera.top = 34; sh.camera.bottom = -34;
      sh.camera.near = 1; sh.camera.far = 160;
      sh.bias = -0.0004; sh.normalBias = 0.03;
      light.userData.isSun = true;
      light.add(light.target);
    }
    return light;
  }
  function applyTransform(node, t) {
    if (!t) return;
    const D = Math.PI / 180;
    node.position.fromArray(t.position || [0, 0, 0]);
    const r = t.rotation || [0, 0, 0];
    node.rotation.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ');
    node.scale.fromArray(t.scale || [1, 1, 1]);
  }
  function disposeVisual(o) {
    o.traverse(c => {
      if (c.isMesh || c.isPoints || c.isLine) {
        if (c.geometry && !geoCacheHas(c.geometry)) c.geometry.dispose();
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        mats.forEach(m => { if (m && m.userData && m.userData.fizzOwned) { if (m.map && m.map.userData && m.map.userData.cloned) m.map.dispose(); m.dispose(); } });
      }
      if (c.isLight && c.shadow && c.shadow.map) { c.shadow.map.dispose(); }
    });
  }
  function geoCacheHas(g) { for (const v of geoCache.values()) if (v === g) return true; return false; }

  Fizz.Build = {
    extrudeImage,
    baseGeometry, geometryFor, makeMaterial, meshFor, lightFor, applyTransform, disposeVisual, setOpacityDeep,
    shapes: ['cube', 'sphere', 'cylinder', 'capsule', 'plane', 'cone', 'ramp', 'torus', 'image', 'sprite', 'pixel3d', 'model'],
    styles: ['standard', 'toon', 'shiny', 'metal', 'glow', 'glass', 'unlit'],
    /** Make the Three.js group for one object. Children are added by the caller. */
    createNode(obj, opts) {
      const THREE = T();
      const node = new THREE.Group();
      node.name = obj.name;
      node.userData.fizzId = obj.id;
      applyTransform(node, obj.transform);
      this.rebuildVisual(node, obj, opts);
      return node;
    },
    rebuildVisual(node, obj, opts) {
      for (const ch of node.children.slice()) if (ch.userData.fizzVisual) { node.remove(ch); disposeVisual(ch); }
      const mr = U.comp(obj, 'MeshRenderer');
      if (mr) {
        const m = meshFor(obj, mr, opts);
        if (m) { m.userData.fizzVisual = true; m.userData.fizzRole = 'mesh'; node.add(m); node.userData.mesh = m; }
      } else node.userData.mesh = null;
      for (const fn of Fizz.Build.visualHooks || []) { try { const m = fn(obj, opts); if (m) { m.userData.fizzVisual = true; m.userData.fizzRole = 'mesh'; node.add(m); if (!node.userData.mesh) node.userData.mesh = m; } } catch (e) { console.error(e); } }
      const lc = U.comp(obj, 'Light');
      if (lc) {
        const l = lightFor(lc);
        l.userData.fizzVisual = true; l.userData.fizzRole = 'light';
        node.add(l); node.userData.light = l;
      } else node.userData.light = null;
      return node;
    },
    /** Every frame: point sprites at the camera, keep suns' shadows near the action. */
    /**
     * Draw the scene, skipping things too small to see (under ~1.5 pixels on screen) — big worlds get far fewer
     * draw calls, and you can't tell the difference. Everything is put back right after drawing.
     */
    /** Lists of suns, camera-facing sprites and meshes in a scene, refreshed when things are added (or every 0.7 s) instead of searching every node every frame. */
    index(scene) {
      const now = performance.now(); let ix = scene.userData._fzIx;
      if (!ix || ix.n !== scene.children.length || now - ix.at > 700) {
        ix = scene.userData._fzIx = { n: scene.children.length, at: now, suns: [], bills: [], meshes: [], lamps: [] };
        scene.traverse(o => { if (o.isPointLight && !o.userData.fzPool && !o.userData.k14pool) ix.lamps.push(o); if (o.isDirectionalLight && o.userData.isSun) ix.suns.push(o); const b = o.userData.billboard; if (b && b !== 'none') ix.bills.push(o); if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.frustumCulled !== false) ix.meshes.push(o); });
      }
      return ix;
    },
    /**
     * Smart lamps: every lamp costs time for every pixel on screen, so a scene with dozens of lamps crawls on laptops.
     * With more than 8 lamps (or scene.userData.maxLights), only the lamps whose light can reach what the camera sees,
     * nearest first, really shine: a fixed set of lights moves to them, fading in when they swap.
     * Lamps whose light can't reach the view are skipped (they change nothing you can see).
     */
    lightBudget(scene, camera) {
      const THREE = T(), ix = this.index(scene), src = ix.lamps;
      const want = scene.userData.maxLights > 0 ? scene.userData.maxLights : scene.userData.maxLights === 0 ? 0 : (src.length > 8 ? 8 : 0);
      let lb = scene.userData._lb;
      if (!want) {
        if (lb) { for (const n of lb.src) if (n.userData.fzWant) n.visible = true; for (const L of lb.pool) L.parent && L.parent.remove(L); scene.userData._lb = null; }
        return;
      }
      if (!lb) lb = scene.userData._lb = { pool: [], src: [], slot: new Map(), v: new THREE.Vector3(), cp: new THREE.Vector3(), fr: new THREE.Frustum(), m: new THREE.Matrix4(), sph: new THREE.Sphere() };
      while (lb.pool.length < want) { const L = new THREE.PointLight(0xffffff, 0, 10, 2); L.userData.fzPool = true; L.castShadow = false; scene.add(L); lb.pool.push(L); }
      lb.src = src;
      camera.updateMatrixWorld(); lb.cp.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(lb.fw || (lb.fw = new THREE.Vector3()));
      lb.fr.setFromProjectionMatrix(lb.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const cand = [];
      for (const n of src) {
        if (n.visible) { n.userData.fzWant = true; n.visible = false; } // the game (or a script) has it on: we light it through the set instead
        if (!n.userData.fzWant || !n.parent || !(n.intensity > 0)) continue;
        let p = n.parent, on = true; while (p) { if (!p.visible) { on = false; break; } p = p.parent; }
        if (!on) continue;
        const w = n.getWorldPosition(lb.v), range = n.distance || 0;
        if (range > 0) { lb.sph.center.copy(w); lb.sph.radius = range; if (!lb.fr.intersectsSphere(lb.sph)) continue; } // can't reach anything on screen
        // what you look at matters most: lamps in front of the camera win over equally near ones behind it
        const dx = w.x - lb.cp.x, dy = w.y - lb.cp.y, dz = w.z - lb.cp.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const facing = (dx * lb.fw.x + dy * lb.fw.y + dz * lb.fw.z) / dist;
        cand.push({ n, d: dist - range * 0.35 + (facing < 0 ? range * 0.8 + 4 : (1 - facing) * 3), x: w.x, y: w.y, z: w.z });
      }
      cand.sort((a, b) => a.d - b.d);
      const pick = cand.slice(0, want), chosen = new Set(pick.map(c => c.n)), used = new Set();
      for (const [n, i] of lb.slot) { if (!chosen.has(n) || i >= want) lb.slot.delete(n); else used.add(i); }
      for (const c of pick) if (!lb.slot.has(c.n)) { let i = 0; while (used.has(i)) i++; lb.slot.set(c.n, i); used.add(i); const L = lb.pool[i]; if (L) L.intensity = 0; }
      const target = new Array(lb.pool.length).fill(0);
      for (const c of pick) { const i = lb.slot.get(c.n), L = lb.pool[i]; if (!L) continue; L.position.set(c.x, c.y, c.z); L.color.copy(c.n.color); L.distance = c.n.distance; L.decay = c.n.decay; target[i] = c.n.intensity; }
      lb.pool.forEach((L, i) => { L.intensity += (target[i] - L.intensity) * (target[i] > L.intensity ? 0.2 : 1); });
    },
    renderCulled(renderer, scene, camera, px) {
      const THREE = T(); px = px || 1.5;
      if (!camera.isPerspectiveCamera) return renderer.render(scene, camera);
      const list = this._cullList || (this._cullList = []), hid = this._cullHid || (this._cullHid = []);
      list.length = 0; hid.length = 0;
      for (const o of this.index(scene).meshes) if (o.visible && o.parent) list.push(o);
      if (list.length < 400) return renderer.render(scene, camera);
      scene.updateMatrixWorld(); camera.updateMatrixWorld();
      const cp = this._cp || (this._cp = new THREE.Vector3()), c = this._cc || (this._cc = new THREE.Vector3());
      cp.setFromMatrixPosition(camera.matrixWorld);
      const h = renderer.domElement.height || 600, k = h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / (camera.zoom || 1);
      for (const m of list) {
        const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere; if (!bs || !Number.isFinite(bs.radius)) continue;
        c.copy(bs.center).applyMatrix4(m.matrixWorld);
        const e = m.matrixWorld.elements, sc = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
        const d = c.distanceTo(cp) - bs.radius * sc;
        if (d > 0 && bs.radius * sc * k / d < px) { m.visible = false; hid.push(m); }
      }
      const au = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; // already updated above
      try { renderer.render(scene, camera); } finally { scene.matrixWorldAutoUpdate = au; for (const m of hid) m.visible = true; }
    },
    frameUpdate(scene, camera, focus) {
      const THREE = T();
      const cp = camera.getWorldPosition(new THREE.Vector3()), wp = new THREE.Vector3(), pq = new THREE.Quaternion(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      const camQ = camera.getWorldQuaternion(new THREE.Quaternion());
      for (const o of this.index(scene).bills) {
        const b = o.userData.billboard;
        if (!b || b === 'none' || !o.parent) continue;
        o.parent.getWorldQuaternion(pq);
        if (b === 'full') q.copy(camQ);
        else { o.getWorldPosition(wp); q.setFromAxisAngle(up, Math.atan2(cp.x - wp.x, cp.z - wp.z)); }
        o.quaternion.copy(pq.invert().multiply(q));
      }
      this.updateSuns(scene, focus);
    },
    /** Keep each sun's shadow box centered on what the camera is looking at. */
    updateSuns(scene, focus) {
      const THREE = T();
      const dir = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
      for (const o of this.index(scene).suns) {
        if (!o.isDirectionalLight || !o.userData.isSun || !o.parent) continue;
        const node = o.parent;
        node.getWorldQuaternion(q);
        dir.set(0, 0, 1).applyQuaternion(q).normalize();
        p.copy(focus).addScaledVector(dir, -70);
        node.updateWorldMatrix(true, false);
        o.position.copy(node.worldToLocal(p.clone()));
        o.updateMatrixWorld(true);
        o.target.position.copy(o.worldToLocal(focus.clone()));
        o.target.updateMatrixWorld(true);
      }
    }
  };

  /* ---------------- image tools ---------------- */
  Fizz.ImageTools = {
    load(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); },
    async size(src) { const i = await this.load(src); return { w: i.naturalWidth, h: i.naturalHeight }; },
    /** Makes the background see-through by flood-filling from the edges (like a magic wand). */
    async removeBackground(src, tolerance) {
      const img = await this.load(src);
      const w = img.naturalWidth, h = img.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, w, h), px = d.data;
      const tol = (tolerance === undefined ? 42 : tolerance) ** 2 * 3;
      const seen = new Uint8Array(w * h), stack = [];
      const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, 0], [w >> 1, h - 1], [0, h >> 1], [w - 1, h >> 1]];
      for (const [x, y] of corners) {
        const i0 = (y * w + x) * 4; const r0 = px[i0], g0 = px[i0 + 1], b0 = px[i0 + 2];
        if (px[i0 + 3] < 10) continue;
        stack.push(y * w + x);
        while (stack.length) {
          const p = stack.pop(); if (seen[p]) continue;
          const i = p * 4, dr = px[i] - r0, dg = px[i + 1] - g0, db = px[i + 2] - b0;
          if (dr * dr + dg * dg + db * db > tol) continue;
          seen[p] = 1; px[i + 3] = 0;
          const x = p % w, y = (p / w) | 0;
          if (x > 0) stack.push(p - 1); if (x < w - 1) stack.push(p + 1); if (y > 0) stack.push(p - w); if (y < h - 1) stack.push(p + w);
        }
      }
      // soften the edge a little
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const p = y * w + x; if (seen[p]) continue;
        if (seen[p - 1] || seen[p + 1] || seen[p - w] || seen[p + w]) px[p * 4 + 3] = Math.min(px[p * 4 + 3], 150);
      }
      g.putImageData(d, 0, 0);
      return cv.toDataURL('image/png');
    }
  };

  /* ---------------- sky ---------------- */
  const SKIES = {
    day: { top: '#3d9bff', horizon: '#c9ecff', bottom: '#eef8ff', ambientSky: '#d7ecff', ambientGround: '#8a7a62', stars: 0, sun: '#fff6e0' },
    sunset: { top: '#3a3f8f', horizon: '#ff9a62', bottom: '#ffd29a', ambientSky: '#ffc49a', ambientGround: '#6d4a5a', stars: 0.15, sun: '#ffb070' },
    night: { top: '#03061a', horizon: '#1d2a5c', bottom: '#090d22', ambientSky: '#5a6aa8', ambientGround: '#1a1a2a', stars: 1, sun: '#c8d4ff' },
    space: { top: '#000004', horizon: '#0a0624', bottom: '#000000', ambientSky: '#6c63c7', ambientGround: '#151025', stars: 2, sun: '#ffffff' }
  };
  Fizz.Sky = {
    presets: SKIES,
    colors(settings) {
      const s = settings || {};
      if (SKIES[s.sky]) return SKIES[s.sky];
      const THREE = T();
      const c = new THREE.Color(s.skyColor || '#8fd3ff');
      const hex = col => '#' + col.getHexString();
      return { top: hex(c.clone().multiplyScalar(0.75)), horizon: hex(c.clone().lerp(new THREE.Color(1, 1, 1), 0.45)), bottom: hex(c.clone().lerp(new THREE.Color(1, 1, 1), 0.7)), ambientSky: hex(c.clone().lerp(new THREE.Color(1, 1, 1), 0.5)), ambientGround: '#6a6050', stars: 0, sun: '#fff6e0' };
    },
    create() {
      const THREE = T();
      const group = new THREE.Group();
      group.name = '__sky';
      const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
        uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vDir; void main(){ float h = normalize(vDir).y; vec3 c = h > 0.0 ? mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(horizon, bottom, clamp(-h * 3.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
      dome.frustumCulled = false; dome.renderOrder = -1000;
      group.add(dome);
      // stars
      const n = 900, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 420, s = Math.sqrt(1 - u * u);
        pos[i * 3] = Math.cos(th) * s * r; pos[i * 3 + 1] = Math.abs(u) * r * 0.95 + 15; pos[i * 3 + 2] = Math.sin(th) * s * r;
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false }));
      stars.frustumCulled = false; stars.renderOrder = -999;
      group.add(stars);
      // sun disc
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d');
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,250,230,0.95)'); grd.addColorStop(0.32, 'rgba(255,240,200,0.35)'); grd.addColorStop(1, 'rgba(255,230,180,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
      const sunTex = new THREE.CanvasTexture(cv); sunTex.colorSpace = THREE.SRGBColorSpace;
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, depthTest: false, transparent: true }));
      sun.scale.set(70, 70, 1); sun.renderOrder = -998;
      group.add(sun);
      group.userData = { dome, stars, sun, mat };
      return group;
    },
    apply(sky, scene, settings, hemi) {
      const THREE = T();
      const c = this.colors(settings);
      const u = sky.userData;
      u.mat.uniforms.top.value.set(c.top);
      u.mat.uniforms.horizon.value.set(c.horizon);
      u.mat.uniforms.bottom.value.set(c.bottom);
      u.stars.visible = c.stars > 0;
      u.stars.material.opacity = Math.min(1, c.stars);
      u.sun.visible = settings.sky !== 'space';
      u.sun.material.color.set(c.sun);
      if (settings.fog !== false) scene.fog = new THREE.Fog(c.horizon, (settings.fogDistance || 140) * 0.3, settings.fogDistance || 140);
      else scene.fog = null;
      scene.background = new THREE.Color(c.horizon);
      if (hemi) {
        hemi.color.set(c.ambientSky); hemi.groundColor.set(c.ambientGround);
        hemi.intensity = 1.25 * (settings.ambient === undefined ? 1 : settings.ambient);
      }
    },
    follow(sky, camera, scene) {
      if (!sky || !camera) return;
      sky.position.copy(camera.position);
      const u = sky.userData;
      if (!u.sun.visible) return;
      let sun = null;
      for (const o of Fizz.Build.index(scene).suns) if (o.parent) { sun = o; break; }
      if (!sun) { u.sun.visible = false; return; }
      const THREE = T();
      const q = new THREE.Quaternion();
      sun.parent.getWorldQuaternion(q);
      const d = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize();
      u.sun.position.copy(d).multiplyScalar(-380);
      u.sun.visible = d.y < 0.1;
    }
  };

  /* ---------------- audio ---------------- */
  const AU = Fizz.Audio = {
    ctx: null, master: null, musicGain: null, music: null, noiseBuf: null, enabled: true,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(this.ctx.destination);
          this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.35; this.musicGain.connect(this.master);
          const len = this.ctx.sampleRate;
          this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = this.noiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { this.ctx = null; return null; }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, start, dur, type, vol, endFreq, dest) {
      const c = this.ctx;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, start);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g); g.connect(dest || this.master);
      o.start(start); o.stop(start + dur + 0.05);
    },
    noise(start, dur, vol, freqFrom, freqTo, dest) {
      const c = this.ctx;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(freqFrom || 2000, start);
      if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, start + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(vol || 0.4, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.master);
      s.start(start, Math.random() * 0.5); s.stop(start + dur + 0.05);
    },
    fm(freq, endFreq, start, dur, type, vol, lfoHz, lfoDepth, dest, filterHz) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      o.type = type || 'sawtooth'; o.frequency.setValueAtTime(freq, start);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);
      l.frequency.value = lfoHz || 8; lg.gain.value = lfoDepth || 0; l.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      let node = o;
      if (filterHz) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterHz; o.connect(f); node = f; }
      node.connect(g); g.connect(dest || this.master);
      o.start(start); l.start(start); o.stop(start + dur + 0.05); l.stop(start + dur + 0.05);
    },
    builtins: ['coin', 'jump', 'hit', 'hurt', 'win', 'lose', 'click', 'powerup', 'boom', 'laser', 'bell', 'pop', 'step', 'scream', 'creak', 'heartbeat', 'whoosh', 'ding', 'sparks', 'growl', 'pew', 'reload', 'blip', 'unlock', 'locked', 'beep', 'buzz', 'switch', 'eat', 'drink', 'cash', 'thud', 'static', 'splash', 'slam', 'punch', 'magic', 'alarm', 'ghost', 'crackle'],
    play(name, volume, pan) {
      const c = this.ensure();
      if (!c || !this.enabled) return;
      const v = volume === undefined ? 1 : Math.max(0, Math.min(2, +volume || 0));
      const out = c.createGain(); out.gain.value = v;
      if (pan && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, +pan || 0)); out.connect(pn); pn.connect(this.master); } else out.connect(this.master);
      const t = c.currentTime + 0.01;
      const n = String(name).toLowerCase();
      switch (n) {
        case 'coin': this.tone(988, t, 0.08, 'square', 0.22, 0, out); this.tone(1319, t + 0.07, 0.3, 'square', 0.22, 0, out); break;
        case 'jump': this.tone(280, t, 0.2, 'square', 0.2, 720, out); break;
        case 'hit': this.noise(t, 0.14, 0.5, 3000, 300, out); this.tone(140, t, 0.15, 'sine', 0.5, 60, out); break;
        case 'hurt': this.tone(420, t, 0.32, 'sawtooth', 0.18, 130, out); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.11, i === 3 ? 0.5 : 0.14, 'triangle', 0.32, 0, out)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, t + i * 0.18, i === 3 ? 0.6 : 0.2, 'square', 0.16, 0, out)); break;
        case 'click': this.tone(1600, t, 0.035, 'square', 0.15, 0, out); break;
        case 'powerup': [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, t + i * 0.055, 0.1, 'square', 0.15, 0, out)); break;
        case 'boom': this.noise(t, 0.8, 0.8, 1400, 60, out); this.tone(80, t, 0.6, 'sine', 0.6, 35, out); break;
        case 'laser': this.tone(1400, t, 0.22, 'sawtooth', 0.14, 180, out); break;
        case 'pop': this.tone(620, t, 0.09, 'sine', 0.4, 180, out); break;
        case 'step': this.noise(t, 0.06, 0.25, 900, 300, out); break;
        case 'bell': {
          // An old-school electric school bell: a fast-ringing metal tone.
          const g = c.createGain(); g.gain.value = 0; g.connect(out);
          [880, 1245, 1760, 2490].forEach((f, i) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const og = c.createGain(); og.gain.value = 0.22 / (i + 1); o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.9); });
          for (let k = 0; k < 44; k++) { g.gain.setValueAtTime(0.9, t + k * 0.04); g.gain.linearRampToValueAtTime(0.25, t + k * 0.04 + 0.03); }
          g.gain.linearRampToValueAtTime(0, t + 1.85);
          break;
        }
        case 'scream': this.fm(920, 380, t, 1.3, 'sawtooth', 0.32, 23, 90, out, 2600); this.noise(t, 1.1, 0.35, 4000, 900, out); this.fm(640, 300, t + 0.05, 1.2, 'square', 0.12, 31, 60, out, 1800); break;
        case 'creak': this.fm(190, 120, t, 0.9, 'sawtooth', 0.16, 34, 45, out, 900); break;
        case 'heartbeat': this.tone(62, t, 0.16, 'sine', 0.7, 40, out); this.tone(58, t + 0.26, 0.2, 'sine', 0.55, 38, out); break;
        case 'whoosh': this.noise(t, 0.55, 0.45, 600, 3500, out); break;
        case 'ding': this.tone(1319, t, 1.4, 'sine', 0.3, 0, out); this.tone(1047, t + 0.35, 1.6, 'sine', 0.3, 0, out); break;
        case 'sparks': for (let k = 0; k < 9; k++) this.noise(t + Math.random() * 0.6, 0.03, 0.4, 9000, 3000, out); break;
        case 'growl': this.fm(78, 62, t, 1.3, 'sawtooth', 0.4, 17, 25, out, 520); break;
        case 'pew': this.tone(1300, t, 0.16, 'square', 0.18, 260, out); break;
        case 'reload': this.noise(t, 0.04, 0.4, 5000, 2000, out); this.noise(t + 0.28, 0.05, 0.45, 4000, 1500, out); break;
        case 'blip': this.tone(880 + Math.random() * 120, t, 0.03, 'square', 0.08, 0, out); break;
        case 'unlock': this.noise(t, 0.03, 0.4, 6000, 3000, out); this.noise(t + 0.1, 0.03, 0.4, 6000, 3000, out); this.tone(660, t + 0.15, 0.12, 'triangle', 0.25, 990, out); break;
        case 'locked': for (let k = 0; k < 4; k++) this.noise(t + k * 0.07, 0.04, 0.45, 3500, 900, out); break;
        case 'beep': this.tone(1046, t, 0.12, 'sine', 0.3, 0, out); break;
        case 'buzz': this.tone(110, t, 0.45, 'square', 0.22, 0, out); this.tone(116, t, 0.45, 'sawtooth', 0.12, 0, out); break;
        case 'switch': this.noise(t, 0.025, 0.5, 7000, 3000, out); break;
        case 'eat': for (let k = 0; k < 3; k++) this.noise(t + k * 0.16, 0.08, 0.5, 2500, 600, out); break;
        case 'drink': for (let k = 0; k < 3; k++) this.tone(300 + k * 40, t + k * 0.18, 0.12, 'sine', 0.35, 520, out); break;
        case 'cash': this.noise(t, 0.08, 0.3, 6000, 3000, out); this.tone(1568, t + 0.08, 0.5, 'triangle', 0.25, 0, out); this.tone(2093, t + 0.16, 0.6, 'triangle', 0.22, 0, out); break;
        case 'thud': this.tone(95, t, 0.25, 'sine', 0.7, 40, out); this.noise(t, 0.12, 0.35, 700, 200, out); break;
        case 'static': case 'glitch': for (let k = 0; k < 6; k++) this.noise(t + k * 0.07, 0.05, 0.35, 8000, 4000, out); break;
        case 'splash': this.noise(t, 0.6, 0.5, 3500, 400, out); break;
        case 'slam': this.noise(t, 0.2, 0.7, 2500, 300, out); this.tone(70, t, 0.35, 'sine', 0.8, 35, out); break;
        case 'punch': this.noise(t, 0.08, 0.6, 1800, 300, out); this.tone(160, t, 0.12, 'sine', 0.6, 60, out); break;
        case 'magic': [988, 1319, 1568, 1976, 2637].forEach((f, i) => this.tone(f, t + i * 0.06, 0.35, 'sine', 0.16, 0, out)); break;
        case 'alarm': for (let k = 0; k < 6; k++) this.tone(k % 2 ? 660 : 880, t + k * 0.2, 0.18, 'square', 0.18, 0, out); break;
        case 'ghost': this.fm(520, 300, t, 1.6, 'sine', 0.25, 5, 40, out); break;
        case 'crackle': for (let k = 0; k < 14; k++) this.noise(t + Math.random() * 0.9, 0.02, 0.18 + Math.random() * 0.2, 6000, 2500, out); break;
        default: {
          const asset = A.findByName(name, 'sound');
          if (!asset) return false;
          A.decodeSound(asset, c).then(buf => { const s = c.createBufferSource(); s.buffer = buf; s.connect(out); s.start(); }).catch(() => {});
        }
      }
      return true;
    },
    // Little built-in songs. Each step is an eighth note; 0 is a rest.
    songs: {
      happy: { bpm: 132, wave: 'square', bassWave: 'triangle',
        melody: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 74, 0, 71, 0, 74, 0, 72, 0, 76, 0, 79, 81, 79, 0, 77, 76, 74, 0, 72, 0, 0, 0],
        bass: [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 43, 0, 50, 0, 48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 43, 0, 48, 0, 43, 0] },
      lullaby: { bpm: 84, wave: 'sine', bassWave: 'triangle',
        melody: [67, 0, 72, 0, 71, 0, 69, 0, 67, 0, 64, 0, 65, 0, 67, 0, 69, 0, 72, 0, 71, 0, 74, 0, 72, 0, 0, 0, 0, 0, 0, 0],
        bass: [48, 0, 0, 0, 52, 0, 0, 0, 53, 0, 0, 0, 48, 0, 0, 0, 53, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0] },
      spooky: { bpm: 92, wave: 'triangle', bassWave: 'sine',
        melody: [69, 0, 72, 0, 76, 0, 75, 0, 74, 0, 0, 0, 71, 0, 68, 0, 69, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 0, 0, 0, 0],
        bass: [45, 0, 0, 0, 45, 0, 0, 0, 44, 0, 0, 0, 44, 0, 0, 0, 41, 0, 0, 0, 41, 0, 0, 0, 40, 0, 0, 0, 40, 0, 44, 0] },
      chase: { bpm: 168, wave: 'square', bassWave: 'sawtooth',
        melody: [69, 0, 69, 72, 0, 69, 74, 0, 72, 0, 69, 0, 67, 0, 68, 0, 69, 0, 69, 72, 0, 69, 76, 0, 74, 0, 72, 0, 71, 0, 68, 0],
        bass: [45, 45, 57, 45, 45, 57, 45, 57, 43, 43, 55, 43, 44, 44, 56, 44, 45, 45, 57, 45, 45, 57, 45, 57, 41, 41, 53, 41, 40, 40, 52, 40] },
      horror: { bpm: 60, wave: 'triangle', bassWave: 'sine', drone: [55, 82.4], quiet: true,
        melody: [0, 0, 0, 0, 75, 0, 0, 0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 79, 0, 78, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        bass: [33, 0, 0, 0, 0, 0, 0, 0, 34, 0, 0, 0, 0, 0, 0, 0, 33, 0, 0, 0, 0, 0, 0, 0, 32, 0, 0, 0, 0, 0, 0, 0] },
      rpg: { bpm: 120, wave: 'square', bassWave: 'triangle',
        melody: [67, 0, 72, 0, 74, 76, 0, 74, 72, 0, 69, 0, 71, 72, 74, 0, 76, 0, 79, 0, 77, 76, 74, 0, 72, 74, 76, 0, 72, 0, 0, 0],
        bass: [48, 0, 55, 0, 52, 0, 55, 0, 45, 0, 52, 0, 48, 0, 52, 0, 41, 0, 48, 0, 45, 0, 48, 0, 43, 0, 50, 0, 48, 0, 43, 0] },
      office: { bpm: 88, wave: 'sine', bassWave: 'triangle',
        melody: [76, 0, 79, 0, 83, 0, 81, 0, 79, 0, 0, 76, 74, 0, 0, 0, 76, 0, 79, 0, 84, 0, 83, 0, 81, 0, 79, 0, 0, 0, 0, 0],
        bass: [48, 0, 0, 55, 0, 0, 52, 0, 45, 0, 0, 52, 0, 0, 48, 0, 41, 0, 0, 48, 0, 0, 45, 0, 43, 0, 0, 50, 0, 0, 47, 0] },
      battle: { bpm: 176, wave: 'sawtooth', bassWave: 'square',
        melody: [64, 0, 64, 67, 0, 64, 71, 0, 69, 0, 67, 0, 64, 0, 62, 0, 64, 0, 64, 67, 0, 64, 72, 0, 71, 0, 69, 0, 67, 0, 66, 0],
        bass: [40, 40, 52, 40, 40, 52, 40, 52, 36, 36, 48, 36, 38, 38, 50, 38, 40, 40, 52, 40, 40, 52, 40, 52, 35, 35, 47, 35, 38, 38, 50, 38] },
      menu: { bpm: 96, wave: 'triangle', bassWave: 'sine',
        melody: [72, 0, 0, 74, 76, 0, 0, 0, 79, 0, 0, 76, 74, 0, 0, 0, 72, 0, 0, 74, 76, 0, 79, 0, 81, 0, 79, 0, 0, 0, 0, 0],
        bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 57, 0, 0, 0, 53, 0, 0, 0, 55, 0, 0, 0] },
      elevator: { bpm: 104, wave: 'sine', bassWave: 'sine',
        melody: [79, 0, 76, 0, 77, 79, 0, 0, 81, 0, 79, 0, 76, 0, 74, 0, 72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 81, 0, 0, 0],
        bass: [48, 0, 52, 0, 55, 0, 52, 0, 50, 0, 53, 0, 57, 0, 53, 0, 47, 0, 50, 0, 55, 0, 50, 0, 48, 0, 52, 0, 55, 0, 52, 0] },
      mystery: { bpm: 84, wave: 'triangle', bassWave: 'sine', drone: [73.4],
        melody: [74, 0, 77, 0, 81, 0, 80, 0, 0, 0, 77, 0, 74, 0, 0, 0, 73, 0, 76, 0, 80, 0, 79, 0, 0, 0, 76, 0, 73, 0, 0, 0],
        bass: [38, 0, 0, 0, 0, 0, 0, 0, 37, 0, 0, 0, 0, 0, 0, 0, 36, 0, 0, 0, 0, 0, 0, 0, 37, 0, 0, 0, 0, 0, 0, 0] }
    },
    playMusic(name, volume, at) { // at: how many seconds into the song to start (built-in songs)
      const c = this.ensure();
      if (!c) return;
      this.stopMusic();
      this.musicGain.gain.value = 0.35 * (volume === undefined ? 1 : +volume);
      const key = String(name).toLowerCase();
      const song = this.songs[key];
      if (!song) {
        const asset = A.findByName(name, 'sound');
        if (!asset) return false;
        const token = this.music = { asset: true };
        A.decodeSound(asset, c).then(buf => {
          if (this.music !== token) return;
          const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(this.musicGain); s.start();
          token.source = s;
        }).catch(() => {});
        return true;
      }
      const step = 60 / song.bpm / 2;
      const m = this.music = { song, step, next: c.currentTime + 0.05, i: Math.max(0, Math.round((+at || 0) / step)), timer: null, drones: [] };
      for (const f of song.drone || []) {
        const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = 0.05;
        const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 380;
        l.frequency.value = 0.15; lg.gain.value = 0.03; l.connect(lg); lg.connect(g.gain);
        o.connect(flt); flt.connect(g); g.connect(this.musicGain); o.start(); l.start();
        m.drones.push(o, l);
      }
      const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
      const tick = () => {
        if (this.music !== m) return;
        while (m.next < c.currentTime + 0.25) {
          const i = m.i % song.melody.length;
          const mel = song.melody[i], bas = song.bass[i % song.bass.length];
          if (mel) this.tone(mtof(mel), m.next, step * 0.9, song.wave, 0.12, 0, this.musicGain);
          if (bas) this.tone(mtof(bas), m.next, step * 0.95, song.bassWave, 0.18, 0, this.musicGain);
          if (i % 4 === 0 && key !== 'spooky' && !song.quiet && !song.drone) this.noise(m.next, 0.04, 0.12, 5000, 2000, this.musicGain);
          m.next += step; m.i++;
        }
      };
      tick();
      m.timer = setInterval(tick, 50);
      return true;
    },
    stopMusic() {
      const m = this.music;
      this.music = null;
      if (!m) return;
      if (m.timer) clearInterval(m.timer);
      if (m.drones) for (const o of m.drones) { try { o.stop(); } catch (e) { /* stopped */ } }
      if (m.source) { try { m.source.stop(); } catch (e) { /* already stopped */ } }
    },
    stopAll() { this.stopMusic(); }
  };

  return Fizz;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'engine', fn: FizzEngineModule });
FizzEngineModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
