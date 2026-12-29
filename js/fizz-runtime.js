/*!
 * Fizz Studio — game runtime
 * Runs a scene: physics (cannon-es), the player controller, scripts, touch events,
 * on-screen UI, particles, sounds. Also builds stand-alone exported games.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzRuntimeModule(Fizz) {
  'use strict';
  const L = Fizz.Lang, U = Fizz.Util, NF = L.NOT_FOUND;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const PLAYER_GROUP = 2;

  Fizz.CDN = {
    three: 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
    addons: 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/',
    cannon: 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'
  };

  const CSS = [
    '.fz-overlay{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:"Nunito",system-ui,sans-serif;color:#fff;z-index:5;user-select:none;-webkit-user-select:none}',
    '.fz-ui{position:absolute;white-space:pre-wrap;line-height:1.15;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
    '.fz-ui.bg{background:rgba(18,10,8,.55);padding:.35em .7em;border-radius:.6em;backdrop-filter:blur(4px)}',
    '.fz-ui.f-bubbly{font-family:"Lilita One","Nunito",system-ui,sans-serif;letter-spacing:.02em}',
    '.fz-ui.f-clean{font-family:"Nunito",system-ui,sans-serif;font-weight:800}',
    '.fz-ui.f-pixel{font-family:"Press Start 2P","JetBrains Mono",monospace;font-size:.7em}',
    '.fz-ui.f-mono{font-family:"JetBrains Mono",ui-monospace,monospace;font-weight:700}',
    '.fz-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:999px;padding:.55em 1.3em;font-family:"Lilita One","Nunito",sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.35);transition:transform .08s}',
    '.fz-btn:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.35)}',
    '.fz-bubble{position:absolute;left:0;top:0;transform-origin:50% 100%;background:#fffaf2;color:#2a1a12;font:800 15px/1.25 "Nunito",system-ui,sans-serif;padding:7px 12px;border-radius:14px;max-width:240px;text-align:center;box-shadow:0 3px 0 rgba(0,0,0,.25);white-space:pre-wrap}',
    '.fz-bubble:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-top-color:#fffaf2;border-bottom:0}',
    '.fz-msg{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:400 clamp(26px,5vw,54px)/1.1 "Lilita One","Nunito",sans-serif;text-align:center;color:#fff;-webkit-text-stroke:2px rgba(40,16,10,.55);text-shadow:0 5px 0 rgba(40,16,10,.45);animation:fzpop .35s cubic-bezier(.2,1.6,.4,1);max-width:90%;white-space:pre-wrap}',
    '@keyframes fzpop{from{transform:translate(-50%,-50%) scale(.4);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}',
    '.fz-end{position:absolute;inset:0;display:grid;place-items:center;background:rgba(20,10,8,.55);backdrop-filter:blur(3px);pointer-events:auto;animation:fzfade .3s}',
    '@keyframes fzfade{from{opacity:0}to{opacity:1}}',
    '.fz-card{background:#fff7ec;color:#2a1a12;border-radius:22px;padding:26px 34px 24px;text-align:center;box-shadow:0 10px 0 rgba(0,0,0,.25);max-width:min(420px,86%);animation:fzpopc .4s cubic-bezier(.2,1.5,.4,1)}',
    '@keyframes fzpopc{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}',
    '.fz-card h2{margin:0 0 6px;font:400 44px/1 "Lilita One","Nunito",sans-serif}',
    '.fz-card.win h2{color:#e8384a}.fz-card.lose h2{color:#4b3b8f}',
    '.fz-card p{margin:0 0 18px;font:700 17px/1.35 "Nunito",sans-serif;color:#5a4334}',
    '.fz-card button{font:400 19px/1 "Lilita One",sans-serif;border:0;border-radius:999px;padding:12px 26px;background:#ff4f5a;color:#fff;cursor:pointer;box-shadow:0 4px 0 #b02a35}',
    '.fz-card small{display:block;margin-top:12px;color:#8a6f5c;font:600 13px "Nunito",sans-serif}',
    '.fz-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(20,12,10,.7);padding:8px 16px;border-radius:999px;font:700 13px "Nunito",sans-serif;white-space:nowrap;transition:opacity .3s}',
    '.fz-cross{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.35)}',
    '.fz-toast{position:absolute;left:12px;bottom:12px;max-width:60%;background:#3a1420;color:#ffd7dc;padding:8px 12px;border-radius:10px;font:600 12px/1.3 "JetBrains Mono",monospace;pointer-events:auto;z-index:31}',
    '.fz-end{z-index:30}.fz-msg{z-index:8}.fz-hint{z-index:8}',
    '.fz-trans{position:absolute;inset:0;z-index:40;pointer-events:none}',
    '.fz-trans.t-fade{background:#000;animation:fztin .4s forwards}.fz-trans.t-white{background:#fff;animation:fztin .4s forwards}',
    '.fz-trans.t-slide{background:#120c0a;animation:fztslide .4s cubic-bezier(.6,0,.3,1) forwards}.fz-trans.t-circle{background:#000;animation:fztcircle .42s ease-in forwards}',
    '.fz-trans.t-blinds{display:grid;grid-template-rows:repeat(10,1fr)}.fz-trans.t-blinds i{background:#000;transform:scaleY(0);animation:fztbar .4s forwards}',
    '.fz-trans.t-diamond{background:#000;animation:fztdia .45s ease-in forwards}@keyframes fztdia{from{clip-path:polygon(50% 50%,50% 50%,50% 50%,50% 50%)}to{clip-path:polygon(50% -60%,160% 50%,50% 160%,-60% 50%)}}',
    '.fz-trans.t-wipe{background:#000;animation:fztwipe .42s cubic-bezier(.7,0,.3,1) forwards}@keyframes fztwipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}',
    '.fz-trans.t-zoom{background:radial-gradient(circle,#000 0,#000 40%,#0000 70%);animation:fztzoom .45s ease-in forwards}@keyframes fztzoom{from{transform:scale(0);opacity:.4}to{transform:scale(3);opacity:1}}',
    '.fz-trans.t-curtain{display:flex}.fz-trans.t-curtain i{flex:1;background:linear-gradient(90deg,#5a0f1c,#8b1a2b 40%,#5a0f1c);animation:fztcurl .45s ease-in forwards}.fz-trans.t-curtain i+i{animation-name:fztcurr}@keyframes fztcurl{from{transform:translateX(-100%)}to{transform:none}}@keyframes fztcurr{from{transform:translateX(100%)}to{transform:none}}',
    '.fz-trans.t-pixels{display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(8,1fr)}.fz-trans.t-pixels i{background:#000;opacity:0;animation:fztin .12s forwards}',
    '.fz-trans.t-star,.fz-trans.t-heart{background:#000;animation:fztshape .5s ease-in forwards}.fz-trans.t-star{--s:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}.fz-trans.t-heart{--s:polygon(50% 92%,10% 52%,4% 30%,14% 12%,32% 8%,50% 24%,68% 8%,86% 12%,96% 30%,90% 52%)}',
    '@keyframes fztshape{0%{clip-path:circle(0)}60%{clip-path:var(--s);transform:scale(.6)}100%{clip-path:var(--s);transform:scale(4)}}',
    '.fz-trans.out{animation:fztout .45s forwards!important}',
    '@keyframes fztin{from{opacity:0}to{opacity:1}}@keyframes fztslide{from{transform:translateX(-100%)}to{transform:none}}@keyframes fztcircle{from{clip-path:circle(0% at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}@keyframes fztbar{to{transform:scaleY(1)}}@keyframes fztout{from{opacity:1}to{opacity:0}}',
    '.fz-full{position:absolute;right:10px;top:10px;z-index:35;width:34px;height:34px;border:0;border-radius:10px;background:rgba(20,12,10,.55);color:#fff;font:700 18px sans-serif;cursor:pointer;opacity:.7}.fz-full:hover{opacity:1}'
  ].join('\n');
  function injectCSS() {
    if (typeof document === 'undefined' || document.getElementById('fizz-runtime-css')) return;
    const s = document.createElement('style'); s.id = 'fizz-runtime-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  Fizz.injectRuntimeCSS = injectCSS;
  /**
   * Is the browser drawing WITHOUT the graphics card (hardware acceleration off or blocked)? Then every pixel is
   * slow, so games start lighter (no edge smoothing, simpler shadows, lower resolution) and show a tip once.
   */
  let swGL;
  Fizz.softwareGL = function () {
    if (swGL !== undefined) return swGL;
    swGL = false;
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        Fizz.glName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        swGL = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(Fizz.glName);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      }
    } catch (e) { swGL = false; }
    return swGL;
  };
  /** "Never lower my graphics" (Hub › Settings): no automatic quality step-downs. */
  /** the sharpest the 3D view may be (Hub › Settings › Sharpness): 1 = normal pixels, 2 = every pixel of a sharp screen */
  Fizz.sharpCap = function () { try { const v = +localStorage.getItem('fizz.sharpness'); return v > 0 ? v : 2; } catch (e) { return 2; } };
  Fizz.keepQuality = function () { try { return localStorage.getItem('fizz.keepQuality') === '1'; } catch (e) { return false; } };
  Fizz.configureRenderer = function (renderer) {
    const THREE = Fizz.libs.THREE;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = Fizz.softwareGL() ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return renderer;
  };

  function keyName(e) {
    const c = e.code || '';
    if (c.startsWith('Key')) return c.slice(3).toLowerCase();
    if (c.startsWith('Digit')) return c.slice(5);
    if (/^Numpad\d$/.test(c)) return c.slice(6);
    const map = { Space: 'space', Enter: 'enter', NumpadEnter: 'enter', ShiftLeft: 'shift', ShiftRight: 'shift', ControlLeft: 'ctrl', ControlRight: 'ctrl', AltLeft: 'alt', AltRight: 'alt', Tab: 'tab', Escape: 'escape', Backspace: 'backspace', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Delete: 'delete', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/' };
    return map[c] || L.normalizeKey(e.key || '');
  }
  function isTyping(e) {
    const t = e.target;
    if (!t || !t.tagName) return false;
    return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || (t.closest && t.closest('.CodeMirror'));
  }
  const baseName = n => String(n || '').replace(/\s*(\(\d+\)|\d+)$/, '');
  function matches(o, f) {
    if (!o || !f) return false;
    return L.sameText(o.name, f) || L.sameText(baseName(o.name), f) || (!!o.tag && L.sameText(o.tag, f));
  }
  const approach = (cur, target, maxDelta) => cur < target ? Math.min(target, cur + maxDelta) : Math.max(target, cur - maxDelta);
  const smooth = k => k * k * (3 - 2 * k);
  const angleLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

  /* ---------------- objects in a running game ---------------- */
  const OFF_AT_START = new Set(['Rigidbody', 'PlayerController', 'Camera']);
  class RTObject {
    constructor(rt, data) {
      this.__fizzObj = true;
      this.rt = rt; this.data = data; this.id = data.id; this.name = data.name; this.tag = data.tag || '';
      this.node = null; this.body = null; this.bodyInWorld = false; this.scripts = []; this.destroyed = false;
      this.visibleFlag = data.active !== false;
      this.parent = null; this.children = [];
      this.mr = U.comp(data, 'MeshRenderer'); this.collider = U.comp(data, 'Collider'); this.rb = U.comp(data, 'Rigidbody');
      this.pc = U.comp(data, 'PlayerController'); this.cam = U.comp(data, 'Camera');
      this.uiText = U.comp(data, 'UIText'); this.uiButton = U.comp(data, 'UIButton'); this.uiImage = U.comp(data, 'UIImage'); this.uiBar = U.comp(data, 'UIBar'); this.uiPanel = U.comp(data, 'UIPanel'); this.ui = this.uiButton || this.uiText || this.uiImage || this.uiBar || this.uiPanel;
      this.touching = new Set(); this.listens = false; this.wantsTouching = false;
      this.beh = {}; this.opacity = 1; this.started = false;
    }
    get visible() { return this.visibleFlag && !this.destroyed && (!this.parent || this.parent.visible); }
    get dynamic() { return !!(this.body && this.body.type === 1); }
  }

  /* ---------------- particles ---------------- */
  const BURSTS = {
    confetti: { count: 90, speed: [4, 9], cone: 0.9, gravity: -11, drag: 0.6, life: 1.8, size: 0.2, sprite: 'square', colors: ['#ff4f5a', '#ffd84a', '#5cc8ff', '#9be564', '#ff9d2e', '#c58bff'] },
    sparkle: { count: 34, speed: [1, 3.5], cone: 2, gravity: 1.2, drag: 1.8, life: 0.9, size: 0.18, sprite: 'star', colors: ['#fff6c2', '#ffd84a', '#ffffff'] },
    smoke: { count: 26, speed: [0.4, 1.4], cone: 0.7, gravity: 1.4, drag: 0.8, life: 1.6, size: 0.9, sprite: 'soft', colors: ['#8a8a8a', '#b5b0aa', '#6f6a66'] },
    boom: { count: 70, speed: [4, 11], cone: 2, gravity: -5, drag: 1.4, life: 1.0, size: 0.38, sprite: 'soft', colors: ['#ffb02e', '#ff5a1f', '#ffe07a', '#7a5a4a'] },
    hearts: { count: 14, speed: [0.8, 2], cone: 0.6, gravity: 1.6, drag: 0.8, life: 1.6, size: 0.42, sprite: 'heart', colors: ['#ff5f9e', '#ff8fbf', '#ff4f5a'] },
    sparks: { count: 46, speed: [3, 8], cone: 1.4, gravity: -16, drag: 0.4, life: 0.8, size: 0.09, sprite: 'soft', colors: ['#fff3b0', '#ffd23f', '#ff9d2e'] },
    dust: { count: 20, speed: [0.3, 1.2], cone: 1.2, gravity: 0.3, drag: 1.2, life: 1.4, size: 0.5, sprite: 'soft', colors: ['#d8cdb5', '#c9b99a'] },
    splash: { count: 36, speed: [2, 5], cone: 0.6, gravity: -14, drag: 0.5, life: 0.9, size: 0.16, sprite: 'soft', colors: ['#a8e6ff', '#5cc8ff', '#ffffff'] },
    magic: { count: 40, speed: [0.6, 2.6], cone: 2, gravity: 0.8, drag: 1.4, life: 1.3, size: 0.2, sprite: 'star', colors: ['#c58bff', '#5cc8ff', '#ffd23f', '#ffffff'] },
    leaves: { count: 18, speed: [0.5, 2], cone: 1, gravity: -2, drag: 1.5, life: 2, size: 0.25, sprite: 'square', colors: ['#5fc95a', '#3a8f5a', '#ffd23f'] }
  };
  const spriteCache = {};
  function spriteTex(kind) {
    if (spriteCache[kind]) return spriteCache[kind];
    const THREE = Fizz.libs.THREE;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff';
    if (kind === 'square') g.fillRect(14, 20, 36, 24);
    else if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 30, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); }
    else if (kind === 'heart') { g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 34, 10, 8, 32, 22); g.bezierCurveTo(54, 8, 60, 34, 32, 54); g.fill(); }
    else { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    spriteCache[kind] = t; return t;
  }

  /* ======================================================================
   * The runtime
   * ====================================================================== */
  /** A contact table that only stores pairs that touched (same API as cannon's ArrayCollisionMatrix). */
  /**
   * Big-world physics speed-up: still things (walls, floors, scenery) sit in a fixed grid; only moving things look up
   * what is near them, instead of every body being compared with lots of others every step. Raycasts use the grid too.
   */
  function makeGridBroadphase(CANNON) {
    if (!makeGridBroadphase.C) {
      const STATIC = CANNON.Body.STATIC, SLEEPING = CANNON.Body.SLEEPING, CELL = 6, MAXC = 64;
      makeGridBroadphase.C = class extends CANNON.Broadphase {
        constructor() { super(); this.useBoundingBoxes = true; this.grid = new Map(); this.big = []; this.movers = []; this.changed = true; this.ns = -1; this.st = 0; }
        setWorld(world) { if (this.world === world) return; this.world = world; this.changed = true; const f = () => { this.changed = true; }; world.addEventListener('addBody', f); world.addEventListener('removeBody', f); }
        range(lo, hi) { const x0 = Math.floor(lo.x / CELL), x1 = Math.floor(hi.x / CELL), z0 = Math.floor(lo.z / CELL), z1 = Math.floor(hi.z / CELL); return Number.isFinite(x0 + x1 + z0 + z1) ? [x0, x1, z0, z1] : null; }
        put(b) {
          if (b.aabbNeedsUpdate) b.updateAABB();
          const r = this.range(b.aabb.lowerBound, b.aabb.upperBound);
          if (!r || (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > MAXC) { b._gk = 'big'; this.big.push(b); return; }
          const keys = b._gk = [];
          for (let x = r[0]; x <= r[1]; x++) for (let z = r[2]; z <= r[3]; z++) { const k = x * 1e6 + z; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); keys.push(k); }
        }
        take(b) {
          if (b._gk === 'big') { const i = this.big.indexOf(b); if (i >= 0) this.big.splice(i, 1); }
          else if (b._gk) for (const k of b._gk) { const l = this.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } }
          b._gk = null;
        }
        rebuild(bodies) { this.grid.clear(); this.big.length = 0; let n = 0; for (const b of bodies) { b._gk = null; if (b.type === STATIC) { n++; this.put(b); } } this.ns = n; this.changed = false; }
        test(a, b, p1, p2) { if (this.needBroadphaseCollision(a, b)) this.intersectionTest(a, b, p1, p2); }
        collisionPairs(world, p1, p2) {
          const bodies = world.bodies, mv = this.movers; mv.length = 0; let ns = 0;
          if (this.changed) this.rebuild(bodies);
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.type === STATIC) { ns++; if (!b._gk) this.put(b); else if (b.aabbNeedsUpdate) { this.take(b); this.put(b); } }
            else { if (b._gk) this.take(b); if (b.aabbNeedsUpdate) b.updateAABB(); mv.push(b); }
          }
          if (ns !== this.ns) { this.rebuild(bodies); }
          // moving things against each other: small counts pairwise, big counts through a grid of their own
          const M = mv.length;
          let dgrid = null, dbig = null;
          if (M > 48) { dgrid = this.dgrid || (this.dgrid = new Map()); dgrid.clear(); dbig = []; for (const b of mv) { const r = this.range(b.aabb.lowerBound, b.aabb.upperBound); if (!r || (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > MAXC) { dbig.push(b); b._dr = null; continue; } b._dr = r; for (let x = r[0]; x <= r[1]; x++) for (let z = r[2]; z <= r[3]; z++) { const k = x * 1e6 + z; let l = dgrid.get(k); if (!l) dgrid.set(k, l = []); l.push(b); } } }
          for (let i = 0; i < M; i++) {
            const a = mv[i], awake = a.sleepState !== SLEEPING;
            if (dgrid) {
              if (awake) {
                const st = ++this.st; a._gs = st;
                const near = b => { if (b._gs === st) return; b._gs = st; if (b.sleepState !== SLEEPING && b.id < a.id) return; this.test(a, b, p1, p2); };
                for (const b of dbig) near(b);
                const r = a._dr; if (r) { for (let x = r[0]; x <= r[1]; x++) for (let z = r[2]; z <= r[3]; z++) { const l = dgrid.get(x * 1e6 + z); if (l) for (const b of l) near(b); } } else for (const b of mv) near(b);
              }
            } else for (let j = i + 1; j < M; j++) this.test(a, mv[j], p1, p2);
            if (!awake) continue;
            // moving thing against the still things near it
            const st = ++this.st;
            for (const b of this.big) this.test(a, b, p1, p2);
            const r = this.range(a.aabb.lowerBound, a.aabb.upperBound);
            if (!r || (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > 400) { for (const b of bodies) if (b.type === STATIC && b._gk !== 'big') this.test(a, b, p1, p2); continue; }
            for (let x = r[0]; x <= r[1]; x++) for (let z = r[2]; z <= r[3]; z++) { const l = this.grid.get(x * 1e6 + z); if (l) for (const b of l) if (b._gs !== st) { b._gs = st; this.test(a, b, p1, p2); } }
          }
        }
        aabbQuery(world, aabb, result) {
          result = result || [];
          if (this.changed) this.rebuild(world.bodies);
          const r = this.range(aabb.lowerBound, aabb.upperBound), bodies = world.bodies;
          if (!r || (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > 600) { for (const b of bodies) { if (b.aabbNeedsUpdate) b.updateAABB(); if (b.aabb.overlaps(aabb)) result.push(b); } return result; }
          const st = ++this.st, see = b => { if (b._gs === st) return; b._gs = st; if (b.aabbNeedsUpdate) b.updateAABB(); if (b.aabb.overlaps(aabb)) result.push(b); };
          for (const b of this.big) see(b);
          for (const b of bodies) if (b.type !== STATIC || !b._gk) see(b);
          for (let x = r[0]; x <= r[1]; x++) for (let z = r[2]; z <= r[3]; z++) { const l = this.grid.get(x * 1e6 + z); if (l) for (const b of l) see(b); }
          return result;
        }
      };
    }
    return new makeGridBroadphase.C();
  }
  class SparseContacts {
    constructor() { this.m = new Set(); }
    key(bi, bj) { let i = bi.index, j = bj.index; if (j > i) { const t = j; j = i; i = t; } return i * (i + 1) / 2 + j; }
    get(bi, bj) { return this.m.has(this.key(bi, bj)) ? 1 : 0; }
    set(bi, bj, v) { const k = this.key(bi, bj); if (v) this.m.add(k); else this.m.delete(k); }
    reset() { this.m.clear(); }
    setNumObjects() { }
  }
  class Runtime {
    constructor(opts) {
      this.opts = opts;
      this.project = opts.project;
      this.THREE = Fizz.libs.THREE; this.CANNON = Fizz.libs.CANNON;
      this.renderer = opts.renderer;
      this.canvas = opts.canvas || this.renderer.domElement;
      this.container = opts.container || this.canvas.parentElement;
      if (getComputedStyle(this.container).position === 'static') this.container.style.position = 'relative';
      this.sceneId = opts.sceneId || this.project.startScene || (this.project.scenes[0] && this.project.scenes[0].id);
      this.keys = new Set(); this.pressedNow = new Set(); this.releasedNow = new Set(); this.queue = [];
      this.mouse = { x: 0.5, y: 0.5, dx: 0, dy: 0, dragging: false, lx: 0, ly: 0 };
      this.listeners = []; this.errorsSeen = new Map();
      this.paused = false; this.ended = false; this.time = 0; this.dt = 1 / 60;
      if (Fizz.Plugins) try { Fizz.Plugins.loadProject(this.project); } catch (e) { console.error('plugin', e); }
      injectCSS();
      this.overlay = document.createElement('div');
      this.overlay.className = 'fz-overlay';
      this.container.appendChild(this.overlay);
      this.raycaster = new this.THREE.Raycaster();
      this.commands = makeCommands(this);
      if (Fizz.Kit) Fizz.Kit.installCommands(this);
      this.setupInput();
    }
    get camera() { return this.useOrtho && this.ocam ? this.ocam : this.pcam; }
    set camera(c) { this.pcam = c; }
    wantsLock() {
      const p = this.player;
      if (!p || this.ended || !p.ctrl || (p.ctrl.view !== 'first' && p.ctrl.view !== 'third')) return false;
      const k = this.kit;
      if (k && (k.modal || k.chess || k.cine || (k.seated && k.seated.c.freeMouse))) return false;
      if (this.paused || (this.k5 && this.k5.photo)) return false;
      // a testing menu (mod menu, etc.) is open: keep the mouse free so its sliders and dropdowns work
      if (k && k.ui && k.ui.querySelector('.fz5-tmenu')) return false;
      return true;
    }
    /** Hide the mouse for looking around. Browsers sometimes say no (for about a second after Esc),
     *  so we just try again on the next click instead of giving up. */
    tryLock() {
      const el = this.canvas; if (!el || !el.requestPointerLock || document.pointerLockElement === el || !this.wantsLock() || this.lockFailed) return;
      const wait = 1150 - (performance.now() - (this.lockLostAt || -1e9));
      if (wait > 0) { this.lockSoon = true; if (!this.lockRetry) this.lockRetry = setTimeout(() => { this.lockRetry = null; this.tryLock(); }, wait + 60); return; }
      const fail = () => { this.lockFails = (this.lockFails || 0) + 1; if (this.lockFails >= 4) this.lockFailed = true; };
      try { const p = el.requestPointerLock(); if (p && p.then) p.then(() => { this.lockFails = 0; }, fail); } catch (err) { fail(); }
    }

    async load() {
      Fizz.Assets.setProject(this.project);
      await Fizz.Assets.preload(this.project);
      this.buildWorld(null);
    }

    log(text, kind, inst) { if (this.opts.onLog) this.opts.onLog({ text, kind: kind || 'log', object: inst && inst.obj ? inst.obj.name : '', script: inst ? inst.name : '', scriptId: inst ? inst.scriptId : null }); else console.log(text); }

    reportError(e, inst) {
      const script = inst ? inst.name : 'script', object = inst && inst.obj ? inst.obj.name : '';
      const key = script + '|' + object + '|' + (e && e.line) + '|' + (e && e.message);
      const now = performance.now();
      const seen = this.errorsSeen.get(key);
      if (seen && now - seen.t < 5000) { seen.count++; return; }
      this.errorsSeen.set(key, { t: now, count: 1 });
      if (!e || !e.fizz) console.error(e);
      const info = { message: e && e.fizz ? e.message : 'Something went wrong inside Fizz: ' + (e && e.message || e), hint: (e && e.hint) || '', line: (e && e.line) || 0, col: (e && e.col) || 0, script, scriptId: inst && inst.scriptId, object, internal: !(e && e.fizz) };
      if (this.opts.onError) this.opts.onError(info);
      else this.toast(`${object ? object + ' · ' : ''}${script}${info.line ? ' line ' + info.line : ''}: ${info.message}`);
    }
    toast(text) {
      const t = document.createElement('div'); t.className = 'fz-toast'; t.textContent = text;
      this.overlay.appendChild(t); setTimeout(() => t.remove(), 6000);
    }

    /* ---------- building the world ---------- */
    buildWorld(keepGlobals) {
      const THREE = this.THREE, CANNON = this.CANNON;
      const sd = this.project.scenes.find(s => s.id === this.sceneId) || this.project.scenes[0];
      this.sceneData = sd; this.sceneId = sd.id;
      this.settings = Object.assign(Fizz.defaultSceneSettings(), sd.settings || {});
      this.scene = new THREE.Scene();
      this.scene.matrixAutoUpdate = false; // the scene itself never moves, so it shouldn't make every object recalculate every frame
      this.sky = Fizz.Sky.create(); this.scene.add(this.sky);
      this.hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); this.scene.add(this.hemi);
      Fizz.Sky.apply(this.sky, this.scene, this.settings, this.hemi);
      const r = this.canvas.getBoundingClientRect();
      this.camera = new THREE.PerspectiveCamera(65, (r.width || 16) / (r.height || 9), 0.05, (Fizz.Pro && Fizz.Pro.far) || 1500);
      this.camera.position.set(0, 5, 10);
      this.world = new CANNON.World({ gravity: new CANNON.Vec3(0, +this.settings.gravity || -18, 0) });
      this.world.broadphase = (Fizz.Pro && Fizz.Pro.sapBroadphase) ? new CANNON.SAPBroadphase(this.world) : makeGridBroadphase(CANNON); this.world.broadphase.setWorld(this.world);
      this.world.allowSleep = true;
      // Big-world speed-up: cannon's default contact table has a slot for EVERY pair of bodies and clears all of them
      // every step (millions with a few thousand bodies). This one only remembers pairs that touched.
      this.world.collisionMatrix = new SparseContacts(); this.world.collisionMatrixPrevious = new SparseContacts();
      this.physHz = (Fizz.Pro && Fizz.Pro.hz) || 60;
      this.world.solver.iterations = (Fizz.Pro && Fizz.Pro.iterations) || 12;
      this.world.defaultContactMaterial.friction = 0.4;
      this.world.defaultContactMaterial.restitution = 0;
      this.world.addEventListener('preStep', () => this.preStep());
      // cannon-es treats the friction limit as an impulse per step, which makes friction ~60x too strong.
      // Scaling the "friction gravity" by the step size gives normal, realistic sliding.
      this.world.frictionGravity = new CANNON.Vec3(0, Math.abs(this.world.gravity.y) / this.physHz, 0);
      this.materials = new Map();
      this.objects = []; this.byId = new Map(); this.dynamics = []; this.statics = [];
      this.tweens = []; this.particles = []; this.bubbles = new Map(); this.mixers = [];
      this.jsScripts = [];
      this.player = null; this.mainCam = null; this.shakeT = 0; this.ended = false; this.time = 0;
      this.vm = new L.VM(this.makeEnv());
      if (keepGlobals) this.vm.globals = keepGlobals;
      this.overlay.innerHTML = '';
      this.overlay.className = 'fz-overlay';
      this.camKey = undefined; this.camBlend = null; this.useOrtho = false; this.lastPoseBlendBack = 0; this.lastCam = null; this.defaultCamSet = false;
      this.twoD = !!this.settings.twoD;
      if (Fizz.Kit) Fizz.Kit.attachRuntime(this);
      const datas = U.clone(sd.objects || []);
      this.instantiate(datas, null, true);
      this.cameraObj = this.makeCameraObj();
      this.hint = document.createElement('div'); this.hint.className = 'fz-hint'; this.overlay.appendChild(this.hint);
      this.cross = document.createElement('div'); this.cross.className = 'fz-cross'; this.cross.hidden = true; this.overlay.appendChild(this.cross);
      this.scene.traverse(o => { if (o.isLight && o.shadow && o.shadow.camera) o.shadow.camera.layers.enable(1); });
      this.updateCamera(0);
      this.startTips();
    }

    /** Create runtime objects from a list of object settings. Returns the created objects. */
    instantiate(datas, rootPos, initial) {
      const created = [];
      for (const d of datas) {
        // Rigidbody, Player Controller and Camera switched off in the Inspector are left out (they can't be switched on later)
        if (d.components && d.components.some(c => c.enabled === false)) d.components = d.components.filter(c => !(c.enabled === false && OFF_AT_START.has(c.type)));
        const o = new RTObject(this, d);
        o.node = Fizz.Build.createNode(d, {});
        o.node.userData.rto = o;
        this.objects.push(o); this.byId.set(o.id, o);
        created.push(o);
      }
      for (const o of created) {
        const p = o.data.parent && this.byId.get(o.data.parent);
        if (p && !p.destroyed) { o.parent = p; p.children.push(o); p.node.add(o.node); }
        else this.scene.add(o.node);
      }
      if (rootPos && created[0]) created[0].node.position.set(rootPos.x, rootPos.y, rootPos.z);
      this.scene.updateMatrixWorld(true);
      for (const o of created) {
        if (o.mr && o.mr.shape === 'model' && o.mr.animation) this.playAnimation(o, o.mr.animation, true);
        if (o.cam && o.cam.main !== false && !this.mainCam) this.mainCam = o;
        this.setupPhysics(o);
        if (o.ui) this.createUI(o);
      }
      for (const o of created) this.applyVisibility(o);
      for (const o of created) this.attachScripts(o);
      if (Fizz.Kit) Fizz.Kit.attach(this, created);
      for (const o of created) for (const c of o.data.components) if (c.enabled === false && !(Fizz.Kit && Fizz.Kit.specs[c.type]) && c.type !== 'Script') this.setPartOn(o, c, false);
      if (!initial) for (const o of created) if (o.visible) this.startObject(o);
      return created;
    }

    /** Switch one part (component) of an object on or off while the game runs. */
    setPartOn(o, c, on) {
      c.enabled = !!on;
      if (c.type === 'Script') { const inst = o.scripts.find(i => i.comp === c); if (inst) { inst.off = !on; if (on && !inst.started && o.visible) this.vm.startInstance(inst); } return true; }
      const ent = (o.kitEntries || []).find(e => e.c === c || e.raw === c);
      if (ent) {
        const was = !ent.off; ent.off = !on;
        if (on && ent.pendingInit) { ent.pendingInit = false; try { if (ent.spec.init) ent.spec.init(this, o, c, ent.st); } catch (e) { this.log('Could not set up ' + ent.spec.label + ' on ' + o.name + ': ' + e.message, 'warn'); } }
        else if (was !== on && ent.spec.onSwitch) { try { ent.spec.onSwitch(this, o, ent.c, ent.st, on); } catch (e) { this.log('Could not switch ' + ent.spec.label + ' on ' + o.name + ': ' + e.message, 'warn'); } }
        return true;
      }
      switch (c.type) {
        case 'MeshRenderer': { const m = o.node && o.node.userData.mesh; if (m) m.visible = !!on; return true; }
        case 'Collider': if (o.body) { o.body.collisionResponse = !!on; o.partNoCollide = !on; } return true;
        case 'Light': if (o.node) o.node.traverse(n => { if (n.isLight) { if (n.userData.fzI === undefined) n.userData.fzI = n.intensity; n.intensity = on ? n.userData.fzI : 0; } }); return true;
        case 'UIText': case 'UIButton': case 'UIImage': case 'UIBar': case 'UIPanel': if (o.uiEl) o.uiEl.style.display = on ? '' : 'none'; return true;
        default: if (OFF_AT_START.has(c.type)) { if (on) this.log(`A ${c.type} that starts switched off can't be switched on during the game. Leave it on in the Inspector instead.`, 'warn'); return false; }
      }
      return false;
    }
    /** Finds a part by its type ("Light"), its name in the Inspector ("Point Light"), or a script's name. */
    findPart(o, what, nth) {
      const w = String(what || '').trim().toLowerCase().replace(/\s+/g, '');
      const scripts = this.project.scripts || [];
      const all = (o.data.components || []).filter(c => {
        if (c.type.toLowerCase() === w) return true;
        const spec = Fizz.Kit && Fizz.Kit.specs[c.type]; if (spec && spec.label && spec.label.toLowerCase().replace(/\s+/g, '') === w) return true;
        if (c.type === 'Script') { const s = scripts.find(x => x.id === c.script); if (s && s.name.toLowerCase().replace(/\s+/g, '') === w) return true; }
        return false;
      });
      return all[Math.max(0, (nth || 1) - 1)] || null;
    }

    attachScripts(o) {
      for (const c of o.data.components) {
        if (c.type !== 'Script') continue;
        const s = (this.project.scripts || []).find(x => x.id === c.script);
        if (!s) continue;
        if (s.lang === 'js') { this.attachJS(o, s); continue; }
        let prog;
        try { prog = L.parse(s.code); if (prog.uses) prog = this.withUses(prog, s); }
        catch (e) { this.reportError(e, { name: s.name, obj: o, scriptId: s.id }); continue; }
        const inst = this.vm.addInstance(prog, o, s.name, c.vars);
        inst.scriptId = s.id; inst.comp = c; if (c.enabled === false) inst.off = true;
        o.scripts.push(inst);
        if (prog.byName.touch || prog.byName.leave) {
          o.listens = true;
          if (!o.collider && !o.pc && !o.rb && !this.warnedNoCollider) {
            this.warnedNoCollider = true;
            this.log(`"${o.name}" uses \`when touch\` but has no Collider, so it can't touch anything. Add a Collider in the Inspector.`, 'tip');
          }
        }
      }
    }

    /** use "Helpers": this script also gets the functions, classes and globals of the scripts it uses */
    withUses(prog, s, depth) {
      this._useCache = this._useCache || new WeakMap();
      if (this._useCache.has(prog)) return this._useCache.get(prog);
      const out = Object.assign({}, prog, { functions: Object.assign(Object.create(null), prog.functions), classes: Object.assign(Object.create(null), prog.classes || {}), globals: prog.globals.slice() });
      for (const name of prog.uses) {
        const u = (this.project.scripts || []).find(x => L.sameText(x.name, name));
        if (!u) throw new L.FizzError(`\`use "${name}"\`: there's no script called "${name}".`, 1, 0, 'Make a script with that name, or check the spelling.');
        if (u === s || (depth || 0) > 6) continue;
        let up = L.parse(u.code); if (up.uses) up = this.withUses(up, u, (depth || 0) + 1);
        for (const k of Object.keys(up.functions)) if (!out.functions[k]) out.functions[k] = up.functions[k];
        for (const k of Object.keys(up.classes || {})) if (!out.classes[k]) out.classes[k] = up.classes[k];
        for (const g of up.globals) out.globals.push(g);
      }
      this._useCache.set(prog, out); return out;
    }

    /** 💾 saved globals: remembered on this device between plays */
    savedKey() { return 'fizz.saved.' + (this.project.id || this.project.name || 'game'); }
    savedStore() { if (this._saved) return this._saved; try { this._saved = JSON.parse(localStorage.getItem(this.savedKey()) || '{}'); } catch (e) { this._saved = {}; } return this._saved; }
    saveSaved(force) {
      const names = this.vm && this.vm.savedNames; if (!names || !names.size) return;
      const st = this.savedStore(); let changed = false;
      for (const n of names) { const v = this.vm.globals.get(n); let j; try { j = JSON.stringify(v, (k, x) => (x && x.__fizzObj ? undefined : x)); } catch (e) { continue; } if (j === undefined) continue; if (JSON.stringify(st[n]) !== j) { st[n] = JSON.parse(j); changed = true; } }
      if (changed || force) try { localStorage.setItem(this.savedKey(), JSON.stringify(st)); } catch (e) { /* storage full or blocked */ }
    }

    /** ♻️ object pooling: make copies ahead of time, then spawn/destroy just reuse them */
    makePool(name, n) {
      const key = String(name).toLowerCase(); this.pools = this.pools || new Map();
      const pl = this.pools.get(key) || { name, free: [] }; this.pools.set(key, pl);
      this._poolFill = true;
      try { for (let i = 0; i < n; i++) { const o = this.spawn(name, new L.Vec(0, -500, 0)); if (!o) break; this.markPooled(o); this.parkObj(o); pl.free.push(o); } }
      finally { this._poolFill = false; }
      return pl.free.length;
    }
    markPooled(o) { o.pooled = true; for (const c of o.children) this.markPooled(c); }
    parkObj(o) {
      o.parked = true; o.destroyed = true;
      for (const inst of o.scripts) this.vm.removeInstance(inst); o.scripts = [];
      if (o.body && o.bodyInWorld) { this.world.removeBody(o.body); o.bodyInWorld = false; }
      o.node.visible = false; this.tweens = this.tweens.filter(t => t.o !== o);
      for (const c of o.children) this.parkObj(c);
    }
    unparkObj(o, pos) {
      const all = []; const walk = x => { all.push(x); for (const c of x.children) walk(c); }; walk(o);
      for (const x of all) { x.parked = false; x.destroyed = false; if (!this.objects.includes(x)) this.objects.push(x); this.byId.set(x.id, x); x.node.visible = x.data.active !== false; }
      if (pos) o.node.position.set(pos.x, pos.y, pos.z);
      this.scene.updateMatrixWorld(true);
      for (const x of all) if (x.body) { const wp = new this.THREE.Vector3(); x.node.getWorldPosition(wp); x.body.position.set(wp.x, wp.y, wp.z); x.body.velocity.set(0, 0, 0); if (x.body.angularVelocity) x.body.angularVelocity.set(0, 0, 0); if (!x.bodyInWorld) { this.world.addBody(x.body); x.bodyInWorld = true; } }
      if (Fizz.Kit && this.kit) { const fresh = all.filter(x => !this.kit.entries.some(e => e.o === x)); if (fresh.length) Fizz.Kit.attach(this, fresh); }
      for (const x of all) { x.scripts = []; this.attachScripts(x); }
      for (const x of all) if (x.visible !== false) this.startObject(x);
      return o;
    }

    /** 📋 data tables (Project › Tables): rows become records */
    tableRows(name) {
      const t = (this.project.tables || []).find(x => L.sameText(x.name, name));
      if (!t) return null;
      const conv = v => { const s = String(v == null ? '' : v).trim(); if (s === '') return null; if (/^-?\d+(\.\d+)?$/.test(s)) return +s; if (/^(yes|true)$/i.test(s)) return true; if (/^(no|false)$/i.test(s)) return false; return s; };
      return (t.rows || []).map(r => { const rec = {}; (t.cols || []).forEach((c, i) => { rec[c || ('col' + (i + 1))] = conv(r[i]); }); return rec; });
    }

    /** 🔥 hot reload: swap in new code for a script while the game keeps running (variables are kept) */
    hotReload(scriptId, code) {
      try { L.parse(code); } catch (e) { return { error: e }; }
      let n = 0;
      for (const inst of this.vm.instances) {
        if (inst.scriptId !== scriptId || !inst.alive) continue;
        const prog = L.parse(code), old = inst.program, ctx = { inst, scope: new L.Scope(null), th: { ops: 0, depth: 0 } };
        const was = []; for (const [h, th] of inst.running) if (!th.done) { was.push(h); th.done = true; }
        for (const th of this.vm.threads) if (th.inst === inst) th.done = true;
        inst.program = prog; inst.running.clear(); n++;
        try {
          for (const g of prog.globals) { inst.globalNames.add(g.name); if (!this.vm.globals.has(g.name) && g.expr) this.vm.globals.set(g.name, this.vm.eval(g.expr, ctx)); }
          for (const p of prog.props) if (!inst.vars.has(p.name)) inst.vars.set(p.name, this.vm.eval(p.expr, ctx));
        } catch (e) { this.reportError(e, inst); }
        inst.everys = prog.everys.map(ev => { let iv = 1; try { iv = Math.max(0.02, +this.vm.eval(ev.interval, ctx) || 1); } catch (e) { /* keep 1 s */ } return { node: ev, next: this.vm.time + iv, interval: iv }; });
        // loops that were running in "when start" start again with the new code
        for (const h of was) { const names = Object.keys(old.byName).filter(k => old.byName[k].includes(h)); for (const k of names) { if (k !== 'start') continue; const nh = (prog.byName.start || [])[old.byName.start.indexOf(h)]; if (nh) this.vm.startThread(inst, nh, null); } }
        if (prog.byName.touch || prog.byName.leave) inst.obj.listens = true;
      }
      return { count: n };
    }

    attachJS(o, s) {
      let api;
      try {
        // Advanced: a JavaScript script gets THREE (the Three.js library), me and game.
        const make = new Function('THREE', 'me', 'game', 'Fizz', s.code + '\n;return {start: typeof start === "function" ? start : null, update: typeof update === "function" ? update : null};');
        api = make(this.THREE, this.jsMe(o), this.jsGame(), Fizz);
      } catch (e) {
        this.reportError({ fizz: true, message: 'JavaScript error: ' + e.message, hint: /eval|Content Security/i.test(e.message) ? 'This preview blocks JavaScript scripts. They work when you open Fizz Studio from your own computer or website.' : '' }, { name: s.name, obj: o, scriptId: s.id });
        return;
      }
      this.jsScripts.push({ o, s, api, started: false });
    }
    jsMe(o) {
      const rt = this;
      return {
        get object() { return o.node; }, get mesh() { return o.node.userData.mesh; }, get name() { return o.name; }, fizz: o,
        run(cmd, ...args) { const c = rt.commands[String(cmd).toLowerCase()]; if (!c) throw new Error('No Fizz command called ' + cmd); return c.fn({ inst: { obj: o } }, o, args, { line: 0 }, rt.vm); }
      };
    }
    jsGame() {
      const rt = this;
      return {
        get scene() { return rt.scene; }, get camera() { return rt.camera; }, get renderer() { return rt.renderer; }, get time() { return rt.time; },
        find(name) { const f = rt.findByName(name); return f ? rt.jsMe(f) : null; },
        broadcast(msg) { rt.vm.broadcast(String(msg)); }, print(...a) { rt.log(a.join(' ')); },
        holding(k) { return rt.keys.has(L.normalizeKey(k)); }
      };
    }
    runJS(kind, dt) {
      for (const j of this.jsScripts) {
        if (j.o.destroyed || !j.api) continue;
        try {
          if (!j.started) { j.started = true; if (j.api.start) j.api.start(); }
          if (kind === 'update' && j.api.update) j.api.update(dt);
        } catch (e) {
          this.reportError({ fizz: true, message: 'JavaScript error: ' + e.message }, { name: j.s.name, obj: j.o, scriptId: j.s.id });
          j.api = null;
        }
      }
    }

    startObject(o) {
      if (o.started) return;
      o.started = true;
      for (const inst of o.scripts) this.vm.startInstance(inst);
      for (const c of o.children) if (c.visible) this.startObject(c);
    }

    start() {
      for (const o of this.objects) if (o.visible && !o.parent) this.startObject(o);
      this.runJS('start', 0);
      this.started = true;
      if (Fizz.Kit) Fizz.Kit.start(this);
    }

    startTips() {
      if (!this.opts.isEditor || this.tipsShown) return;
      this.tipsShown = true;
      let lights = 0;
      this.scene.traverse(o => { if (o.isLight && !o.isHemisphereLight) lights++; });
      if (!this.player && !this.mainCam) this.log('There is no Player Controller or Camera in this scene, so the game view uses a default camera. Add a Player from the + menu.', 'tip');
      if (!lights) this.log('There are no lights in this scene besides the sky. Add a Sun from the + menu to get shadows.', 'tip');
    }

    /* ---------- physics ---------- */
    getMaterial(friction, bounce, frictionless) {
      const CANNON = this.CANNON;
      const key = frictionless ? 'player' : (+friction).toFixed(2) + '|' + (+bounce).toFixed(2);
      if (this.materials.has(key)) return this.materials.get(key).mat;
      const rec = { mat: new CANNON.Material(key), friction: +friction, bounce: +bounce, frictionless: !!frictionless };
      for (const other of [...this.materials.values(), rec]) {
        const f = rec.frictionless || other.frictionless ? 0 : (rec.friction + other.friction) / 2;
        const r = rec.frictionless || other.frictionless ? 0 : Math.max(rec.bounce, other.bounce);
        this.world.addContactMaterial(new CANNON.ContactMaterial(rec.mat, other.mat, { friction: f, restitution: r }));
      }
      this.materials.set(key, rec);
      return rec.mat;
    }

    worldScale(o) { const THREE = this.THREE; const s = new THREE.Vector3(); o.node.getWorldScale(s); return new THREE.Vector3(Math.abs(s.x) || 0.001, Math.abs(s.y) || 0.001, Math.abs(s.z) || 0.001); }

    shapeInfo(o, col) {
      const info = this.shapeInfo0(o, col);
      // 2D games: what you see is what you hit, whatever its depth (Z) is
      if (this.twoD && info.kind === 'box' && !o.pc) {
        const q = new this.THREE.Quaternion(); o.node.getWorldQuaternion(q);
        const zAxis = new this.THREE.Vector3(0, 0, 1).applyQuaternion(q);
        if (Math.abs(zAxis.z) > 0.98) info.half.z = Math.max(info.half.z, 60);
      }
      return info;
    }
    shapeInfo0(o, col) {
      const THREE = this.THREE;
      const s = this.worldScale(o);
      let shape = col.shape && col.shape !== 'auto' ? col.shape : null;
      const ms = o.mr ? o.mr.shape : 'cube';
      if (!shape) shape = ({ cube: 'box', sphere: 'sphere', cylinder: 'cylinder', capsule: 'capsule', plane: 'plane', cone: 'cone', ramp: 'ramp', torus: 'torus', model: 'box', image: 'box', sprite: 'box', pixel3d: 'box' })[ms] || 'box';
      if ((ms === 'image' || ms === 'sprite') && shape === 'box' && !(col.size && col.size.some(v => +v > 0))) {
        const asp = o.node.userData.mesh ? o.node.userData.mesh.scale.x : 1;
        const info2 = { kind: 'box', half: new THREE.Vector3(s.x * asp / 2, s.y / 2, ms === 'sprite' ? s.x * asp / 2 : 0.03), offset: new THREE.Vector3(), scale: s.clone() };
        return info2;
      }
      const info = { kind: 'box', half: new THREE.Vector3(s.x / 2, s.y / 2, s.z / 2), offset: new THREE.Vector3(), scale: s.clone() };
      if (ms === 'model' && o.mr.model) {
        const tpl = Fizz.Assets.modelSync(o.mr.model);
        if (tpl) {
          info.half.set(tpl.size.x * s.x / 2, tpl.size.y * s.y / 2, tpl.size.z * s.z / 2);
          info.offset.set(tpl.center.x * s.x, tpl.center.y * s.y, tpl.center.z * s.z);
        }
      }
      const cs = Array.isArray(col.size) && col.size.length === 3 && col.size.some(v => +v > 0) ? col.size.map(v => Math.max(0.01, +v || 1)) : null;
      if (cs) {
        const ctr = Array.isArray(col.center) ? col.center : [0, 0, 0];
        info.half.set(cs[0] * s.x / 2, cs[1] * s.y / 2, cs[2] * s.z / 2);
        info.offset.set((+ctr[0] || 0) * s.x, (+ctr[1] || 0) * s.y, (+ctr[2] || 0) * s.z);
        if (shape === 'sphere') { info.kind = 'sphere'; info.radius = Math.max(info.half.x, info.half.y, info.half.z); return info; }
        if (shape === 'capsule') { info.kind = 'capsule'; info.radius = Math.max(info.half.x, info.half.z); info.height = cs[1] * s.y; return info; }
        info.kind = 'box'; return info;
      }
      switch (shape) {
        case 'sphere': info.kind = 'sphere'; info.radius = ms === 'model' ? Math.max(info.half.x, info.half.y, info.half.z) : Math.max(s.x, s.y, s.z) / 2; break;
        case 'cylinder': info.kind = 'cylinder'; info.radius = Math.max(s.x, s.z) / 2; info.height = s.y; break;
        case 'cone': info.kind = 'cone'; info.radius = Math.max(s.x, s.z) / 2; info.height = s.y; break;
        case 'capsule': info.kind = 'capsule'; info.radius = Math.max(s.x, s.z) / 2; info.height = 2 * s.y; info.half.set(info.radius, s.y, info.radius); break;
        case 'plane': info.kind = 'box'; info.half.set(s.x / 2, 0.05, s.z / 2); info.offset.set(0, -0.05, 0); break;
        case 'ramp': info.kind = 'ramp'; break;
        case 'torus': info.kind = 'box'; info.half.set(s.x / 2, s.y / 2, 0.15 * s.z); break;
        case 'mesh': info.kind = ms === 'model' ? 'mesh' : 'box'; break;
        default: info.kind = 'box';
      }
      return info;
    }

    addShapes(body, info, o) {
      const CANNON = this.CANNON;
      const off = new CANNON.Vec3(info.offset.x, info.offset.y, info.offset.z);
      const h = info.half;
      switch (info.kind) {
        case 'sphere': body.addShape(new CANNON.Sphere(info.radius), off); break;
        case 'cylinder': body.addShape(new CANNON.Cylinder(info.radius, info.radius, info.height, 16), off); break;
        case 'cone': body.addShape(new CANNON.Cylinder(0.02, info.radius, info.height, 16), off); break;
        case 'capsule': {
          const r = info.radius, mid = Math.max(0, info.height / 2 - r);
          if (mid > 0.02) body.addShape(new CANNON.Cylinder(r, r, mid * 2, 12), off);
          body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(off.x, off.y + mid, off.z));
          body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(off.x, off.y - mid, off.z));
          break;
        }
        case 'ramp': {
          // the slope passes right through the box's middle, so the shape is built around its own centre (inside it)
          // and moved back into place: same ramp, but the physics engine is happier
          const cy = -h.y / 3, cz = h.z / 3;
          const V = (x, y, z) => new CANNON.Vec3(x * h.x, y * h.y - cy, z * h.z - cz);
          const verts = [V(-1, -1, -1), V(1, -1, -1), V(1, -1, 1), V(-1, -1, 1), V(-1, 1, 1), V(1, 1, 1)];
          const off2 = off ? new CANNON.Vec3(off.x, off.y + cy, off.z + cz) : new CANNON.Vec3(0, cy, cz);
          body.addShape(new CANNON.ConvexPolyhedron({ vertices: verts, faces: [[0, 1, 2, 3], [3, 2, 5, 4], [0, 4, 5, 1], [0, 3, 4], [1, 5, 2]] }), off2);
          break;
        }
        case 'mesh': {
          const tpl = Fizz.Assets.modelSync(o.mr.model);
          if (tpl) {
            const verts = [], idx = [];
            const THREE = this.THREE, v = new THREE.Vector3();
            tpl.root.updateMatrixWorld(true);
            tpl.root.traverse(m => {
              if (!m.isMesh || !m.visible) return;
              const g = m.geometry, pos = g.attributes.position, base = verts.length / 3;
              for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); verts.push(v.x * info.scale.x, v.y * info.scale.y, v.z * info.scale.z); }
              if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
              else for (let i = 0; i < pos.count; i++) idx.push(base + i);
            });
            if (verts.length) { body.addShape(new CANNON.Trimesh(verts, idx)); break; }
          }
          body.addShape(new CANNON.Box(new CANNON.Vec3(h.x, h.y, h.z)), off);
          break;
        }
        default: body.addShape(new CANNON.Box(new CANNON.Vec3(Math.max(0.005, h.x), Math.max(0.005, h.y), Math.max(0.005, h.z))), off);
      }
    }

    hasDynamicAncestor(o) { let p = o.parent; while (p) { if ((p.rb && !p.rb.isKinematic) || p.pc) return true; p = p.parent; } return false; }

    setupPhysics(o) {
      if (o.ui) return;
      if (o.pc) { this.setupPlayer(o); return; }
      const col = o.collider || (o.rb ? { shape: 'auto', isTrigger: false } : null);
      if (!col) return;
      o.shapeInfo = this.shapeInfo(o, col);
      if (col.isTrigger) { o.isTrigger = true; return; }
      if (this.hasDynamicAncestor(o)) return;
      this.createBody(o);
    }

    createBody(o) {
      const CANNON = this.CANNON, THREE = this.THREE;
      const rb = o.rb;
      const dynamic = !!(rb && !rb.isKinematic);
      const body = new CANNON.Body({ mass: dynamic ? Math.max(0.01, +rb.mass || 1) : 0, type: dynamic ? CANNON.Body.DYNAMIC : (rb && rb.isKinematic ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC) });
      if (o.shapeInfo.kind === 'mesh' && dynamic) o.shapeInfo.kind = 'box';
      this.addShapes(body, o.shapeInfo, o);
      body.material = this.getMaterial(rb ? (rb.friction === undefined ? 0.5 : rb.friction) : 0.5, rb ? (rb.bounciness || 0) : 0, false);
      if (dynamic) {
        body.linearDamping = U.clamp(rb.drag === undefined ? 0.05 : +rb.drag, 0, 0.99);
        body.angularDamping = 0.2;
        const fp = rb.freezePosition || [], fr = rb.freezeRotation || [];
        body.linearFactor.set(fp[0] ? 0 : 1, fp[1] ? 0 : 1, fp[2] ? 0 : 1);
        body.angularFactor.set(fr[0] ? 0 : 1, fr[1] ? 0 : 1, fr[2] ? 0 : 1);
        if (this.twoD) { body.linearFactor.z = 0; body.angularFactor.x = 0; body.angularFactor.y = 0; }
        if (fr[0] && fr[1] && fr[2]) { body.fixedRotation = true; body.updateMassProperties(); }
        o.noGravity = rb.useGravity === false;
        body.sleepSpeedLimit = 0.12; body.sleepTimeLimit = 0.7;
        this.dynamics.push(o);
      } else this.statics.push(o);
      const p = new THREE.Vector3(), q = new THREE.Quaternion();
      o.node.getWorldPosition(p); o.node.getWorldQuaternion(q);
      body.position.set(p.x, p.y, p.z); body.quaternion.set(q.x, q.y, q.z, q.w);
      body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position);
      body.previousQuaternion.copy(body.quaternion); body.interpolatedQuaternion.copy(body.quaternion);
      body.rto = o; o.body = body;
      o.lastMatrix = o.node.matrixWorld.clone();
    }

    setupPlayer(o) {
      const CANNON = this.CANNON, THREE = this.THREE;
      if (this.player) { this.log('There is more than one Player Controller. Only "' + this.player.name + '" will be controlled.', 'tip'); return; }
      this.player = o; { const pp = o.node.getWorldPosition(new this.THREE.Vector3()); this._startPos = { x: pp.x, y: pp.y, z: pp.z }; }
      const pc = o.pc, s = this.worldScale(o);
      let r = 0.5 * Math.max(s.x, s.z) * 0.92, h = 2 * s.y;
      // the hitbox matches what the player looks like (a capsule is 2 tall, a cube, sprite or model is its own size)
      const pm = o.node.userData.mesh;
      if (o.mr && o.mr.shape !== 'capsule' && pm) {
        o.node.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(pm);
        if (!bb.isEmpty()) {
          const sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3()), np = o.node.getWorldPosition(new THREE.Vector3());
          const flat = ['image', 'sprite', 'pixel3d'].includes(o.mr.shape) || sz.z < 0.15;
          h = Math.max(0.3, sz.y);
          r = Math.min(h / 2, 0.5 * (flat ? sz.x : Math.max(sz.x, sz.z)) * 0.92);
          const dy = ctr.y - np.y;
          if (Math.abs(dy) > 0.02) pm.position.y -= dy / (s.y || 1); // centre the look on the hitbox
          o.flatLook = flat;
        }
      }
      const body = new CANNON.Body({ mass: 5, type: CANNON.Body.DYNAMIC, fixedRotation: true, linearDamping: 0 });
      const mid = Math.max(0, h / 2 - r);
      body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, -mid, 0));
      if (mid > 0.01) { body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, mid, 0)); body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, 0, 0)); }
      body.material = this.getMaterial(0, 0, true);
      body.collisionFilterGroup = PLAYER_GROUP;
      body.allowSleep = false;
      body.updateMassProperties();
      const p = new THREE.Vector3(); o.node.getWorldPosition(p);
      body.position.set(p.x, p.y, p.z); body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position);
      body.rto = o; o.body = body; o.isPlayer = true;
      this.dynamics.push(o);
      const e = new THREE.Euler().setFromQuaternion(o.node.quaternion, 'YXZ');
      const VIEWS = ['first', 'third', 'topdown', 'side', 'fixedcam'];
      const view = this.twoD ? 'side' : (VIEWS.includes(pc.view) ? pc.view : 'first');
      if (view === 'side') { body.linearFactor.z = 0; }
      o.ctrl = {
        view, yaw: e.y + Math.PI, pitch: view === 'third' ? -0.25 : 0, crawling: false, fullHeight: h, visOffset: 0,
        grounded: false, groundBody: null, groundNormal: new CANNON.Vec3(0, 1, 0), lastGrounded: -1, jumpBuffer: -1, jumping: false, jumpsLeft: 0,
        radius: r, height: h, eye: h * 0.36, camDist: +pc.cameraDistance || 5, curDist: +pc.cameraDistance || 5,
        walkSpeed: +pc.walkSpeed || 5, runSpeed: +pc.runSpeed || 9, jumpHeight: pc.jumpHeight === undefined ? 1.6 : +pc.jumpHeight,
        sensitivity: +pc.mouseSensitivity || 1, canMove: true, moveX: 0, moveZ: 0, idle: true, turnSpeed: +pc.turnSpeed || 12
      };
      o.shapeInfo = { kind: 'capsule', radius: r, height: h, half: new THREE.Vector3(r, h / 2, r), offset: new THREE.Vector3(), scale: s };
      if (o.ctrl.view === 'first') o.node.traverse(c => { if (c.isMesh) c.layers.set(1); });
    }

    preStep() {
      const g = this.world.gravity;
      for (const o of this.dynamics) {
        const b = o.body;
        if (!b || o.destroyed) continue;
        if (o.noGravity) { b.force.x -= g.x * b.mass; b.force.y -= g.y * b.mass; b.force.z -= g.z * b.mass; }
        if (o.isPlayer && o.ctrl.grounded && o.ctrl.idle && !o.ctrl.jumping && o.ctrl.groundNormal.y > 0.6) {
          const n = o.ctrl.groundNormal, gn = g.x * n.x + g.y * n.y + g.z * n.z;
          b.force.x -= (g.x - gn * n.x) * b.mass; b.force.y -= (g.y - gn * n.y) * b.mass; b.force.z -= (g.z - gn * n.z) * b.mass;
        }
      }
    }

    syncKinematic(dt) {
      const THREE = this.THREE, CANNON = this.CANNON;
      this.scene.updateMatrixWorld();
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      for (const o of this.statics) {
        const b = o.body;
        if (!b || o.destroyed || !o.bodyInWorld) continue;
        if (!o.node.matrixAutoUpdate && o.node.parent === this.scene && !o.kinTarget) continue; // frozen: can't have moved
        const m = o.node.matrixWorld;
        if (!o.lastMatrix.equals(m)) {
          m.decompose(p, q, s);
          const ls = o.shapeInfo.scale;
          if (Math.abs(Math.abs(s.x) - ls.x) > 1e-4 || Math.abs(Math.abs(s.y) - ls.y) > 1e-4 || Math.abs(Math.abs(s.z) - ls.z) > 1e-4) this.rebuildShapes(o);
          if (b.type === CANNON.Body.STATIC) { b.type = CANNON.Body.KINEMATIC; b.updateMassProperties(); }
          const idt = 1 / Math.max(dt, 1e-4);
          b.velocity.set((p.x - b.position.x) * idt, (p.y - b.position.y) * idt, (p.z - b.position.z) * idt);
          const cq = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
          const dq = q.clone().multiply(cq.invert());
          if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
          const ang = 2 * Math.acos(Math.min(1, dq.w)), sn = Math.sqrt(Math.max(0, 1 - dq.w * dq.w));
          if (sn > 1e-6) b.angularVelocity.set(dq.x / sn * ang * idt, dq.y / sn * ang * idt, dq.z / sn * ang * idt); else b.angularVelocity.set(0, 0, 0);
          o.kinTarget = { p: p.clone(), q: q.clone() };
          o.lastMatrix.copy(m);
          b.wakeUp();
        } else if (o.kinTarget) {
          b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); o.kinTarget = null;
        }
      }
    }
    afterStepKinematic() {
      for (const o of this.statics) {
        const t = o.kinTarget, b = o.body;
        if (!t || !b) continue;
        b.position.set(t.p.x, t.p.y, t.p.z); b.quaternion.set(t.q.x, t.q.y, t.q.z, t.q.w);
        b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
        b.previousQuaternion.copy(b.quaternion); b.interpolatedQuaternion.copy(b.quaternion);
      }
    }
    rebuildShapes(o) {
      if (!o.body) { if (o.shapeInfo) o.shapeInfo = this.shapeInfo(o, o.collider || { shape: 'auto' }); return; }
      const b = o.body;
      while (b.shapes.length) b.removeShape(b.shapes[0]);
      o.shapeInfo = this.shapeInfo(o, o.collider || { shape: 'auto' });
      this.addShapes(b, o.shapeInfo, o);
      b.updateMassProperties(); b.aabbNeedsUpdate = true; b.wakeUp();
    }

    syncDynamic() {
      const THREE = this.THREE;
      const m = new THREE.Matrix4(), pw = new THREE.Vector3(), qw = new THREE.Quaternion(), sw = new THREE.Vector3();
      for (const o of this.dynamics) {
        const b = o.body;
        if (!b || o.destroyed || !o.bodyInWorld) continue;
        const p = b.interpolatedPosition, q = b.interpolatedQuaternion;
        const node = o.node, par = node.parent;
        if (!par || par === this.scene) {
          node.position.set(p.x, p.y + (o.isPlayer && o.ctrl ? o.ctrl.visOffset : 0), p.z);
          if (!o.isPlayer) node.quaternion.set(q.x, q.y, q.z, q.w);
        } else {
          par.updateWorldMatrix(true, false);
          node.getWorldScale(sw);
          qw.set(q.x, q.y, q.z, q.w);
          if (o.isPlayer) node.getWorldQuaternion(qw);
          m.compose(pw.set(p.x, p.y, p.z), qw, sw);
          m.premultiply(par.matrixWorld.clone().invert());
          m.decompose(node.position, node.quaternion, node.scale);
        }
      }
    }

    /* ---------- player ---------- */
    groundCheck(o) {
      const CANNON = this.CANNON, c = o.ctrl, b = o.body;
      const footY = b.position.y - c.height / 2, r = c.radius;
      let best = null;
      const res = new CANNON.RaycastResult();
      for (const [ox, oz] of [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) {
        const from = new CANNON.Vec3(b.position.x + ox * r, footY + r, b.position.z + oz * r);
        const to = new CANNON.Vec3(from.x, footY - 0.22, from.z);
        res.reset();
        this.world.raycastClosest(from, to, { collisionFilterMask: ~PLAYER_GROUP, skipBackfaces: true }, res);
        if (res.hasHit && (!best || res.hitPointWorld.y > best.y)) best = { y: res.hitPointWorld.y, n: res.hitNormalWorld.clone(), body: res.body };
      }
      c.grounded = !!best && best.n.y > 0.5 && b.velocity.y < 2.5;
      c.groundBody = c.grounded ? best.body : null;
      if (c.grounded) c.groundNormal.copy(best.n); else c.groundNormal.set(0, 1, 0);
    }

    updatePlayer(dt) {
      const o = this.player;
      if (!o || o.destroyed || !o.body || !o.bodyInWorld) return;
      const c = o.ctrl, b = o.body, pc = o.pc;
      const blocked = this.inputBlocked ? this.inputBlocked() : false;
      const view = c.view, look = view === 'first' || view === 'third';
      if (look && !blocked) {
        const sens = 0.0024 * c.sensitivity;
        c.yaw -= this.mouse.dx * sens; c.pitch -= this.mouse.dy * sens;
        c.pitch = U.clamp(c.pitch, view === 'first' ? -1.5 : -1.2, view === 'first' ? 1.5 : 0.55);
      }
      let ix = 0, iz = 0;
      if (this.keys.has('w') || this.keys.has('up')) iz += 1;
      if (this.keys.has('s') || this.keys.has('down')) iz -= 1;
      if (this.keys.has('d') || this.keys.has('right')) ix += 1;
      if (this.keys.has('a') || this.keys.has('left')) ix -= 1;
      // analog sticks (game controller, touch stick) give smooth movement
      const an = this.input && this.input.analog ? this.input.analog() : null; if (an) { ix = an.x; iz = an.z; }
      if (!c.canMove || this.ended || blocked) ix = iz = 0;
      let mx, mz;
      if (look) { const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = -fz, rz = fx; mx = fx * iz + rx * ix; mz = fz * iz + rz * ix; }
      else if (view === 'topdown') { mx = ix; mz = -iz; }
      else if (view === 'side') { mx = ix; mz = 0; }
      else {
        const f = new this.THREE.Vector3(); this.pcam.getWorldDirection(f); f.y = 0;
        if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
        mx = f.x * iz - f.z * ix; mz = f.z * iz + f.x * ix;
      }
      // test-bot autopilot steers the real player
      if (this.autoMove && c.canMove && !this.ended && !blocked) { mx = this.autoMove.x; mz = view === 'side' ? 0 : this.autoMove.z; if (this.autoMove.jump) { c.jumpBuffer = this.time; this.autoMove.jump = false; } }
      const ml = Math.hypot(mx, mz);
      if (ml > 1) { mx /= ml; mz /= ml; }
      c.moveX = mx; c.moveZ = mz; c.idle = ml < 0.01;
      const ck = L.normalizeKey(pc.crawlKey || 'c');
      if (pc.canCrawl !== false && this.pressedNow.has(ck) && !blocked && !this.ended) this.setCrawl(o, !c.crawling);
      const running = pc.canRun !== false && (this.keys.has('shift') || !!(this.autoMove && this.autoMove.run && !blocked)) && !c.crawling && !c.tired;
      const speed = c.crawling ? (+pc.crawlSpeed || 2) : running ? c.runSpeed : c.walkSpeed * (c.tired ? 0.7 : 1);
      this.groundCheck(o);
      const now = this.time;
      if (c.grounded) { c.lastGrounded = now; c.jumpsLeft = pc.doubleJump ? 1 : 0; }
      // surfaces: ice slides, mud slows, rubber bounces (Surface component)
      const surf = c.grounded && c.groundBody && c.groundBody.rto ? c.groundBody.rto.surface : null;
      const sMul = surf && surf.speed ? surf.speed : 1;
      let tvx = mx * speed * sMul, tvz = mz * speed * sMul;
      if (c.grounded && c.groundBody && c.groundBody.type === this.CANNON.Body.KINEMATIC) { tvx += c.groundBody.velocity.x; tvz += c.groundBody.velocity.z; }
      const v = b.velocity, accel = c.grounded ? (surf && surf.grip !== undefined ? 60 * surf.grip : 60) : (view === 'side' ? 45 : 16);
      if (surf && surf.bounce && c.fallSpeed > 3 && !c.jumping) { v.y = c.fallSpeed * surf.bounce; c.jumping = true; c.jumpCut = true; c.lastGrounded = -1; }
      c.fallSpeed = c.grounded ? 0 : Math.max(0, -v.y);
      v.x = approach(v.x, tvx, accel * dt); v.z = approach(v.z, tvz, accel * dt);
      if ((this.pressedNow.has('space') || (view === 'side' && (this.pressedNow.has('w') || this.pressedNow.has('up')))) && pc.canJump !== false && c.canMove && !this.ended && !blocked && !c.crawling) c.jumpBuffer = now;
      if (now - c.jumpBuffer < 0.14) {
        const jv = Math.sqrt(2 * Math.abs(this.world.gravity.y || 18) * Math.max(0.05, c.jumpHeight));
        if (now - c.lastGrounded < 0.12 && !c.jumping) { v.y = jv; c.jumping = true; c.jumpBuffer = -1; c.lastGrounded = -1; c.grounded = false; }
        else if (!c.grounded && c.jumpsLeft > 0) { v.y = jv * 0.92; c.jumpsLeft--; c.jumpBuffer = -1; }
      }
      if (c.grounded && v.y <= 0.05) { c.jumping = false; c.jumpCut = false; }
      // platformer feel: let go of jump early for a short hop
      if (view === 'side' && c.jumping && !c.jumpCut && v.y > 0 && !this.keys.has('space') && !this.keys.has('w') && !this.keys.has('up')) { v.y *= 0.6; c.jumpCut = true; }
      if (c.grounded && !c.jumping && c.idle && !(surf && surf.grip !== undefined && surf.grip < 0.5)) { v.x = approach(v.x, tvx, 120 * dt); v.z = approach(v.z, tvz, 120 * dt); }
      if (view === 'side' && o.flatLook && o.node.userData.mesh) {
        const pm = o.node.userData.mesh;
        if (Math.abs(mx) > 0.01) pm.scale.x = Math.abs(pm.scale.x) * (mx < 0 ? -1 : 1);
      } else if (view !== 'first' && !c.idle && (!o.parent)) {
        const target = Math.atan2(mx, mz) + this.faceOffset(o);
        const e = o.node.rotation;
        o.node.rotation.set(0, angleLerp(e.y, target, 1 - Math.exp(-c.turnSpeed * dt)), 0, 'YXZ');
      }
      if (view === 'side') v.z = 0;
      b.wakeUp();
    }
    /** Crawling makes the player short, so it fits through vents and under desks. */
    setCrawl(o, on) {
      const CANNON = this.CANNON, c = o.ctrl, b = o.body;
      if (!b || c.crawling === on) return;
      if (!on) {
        const res = new CANNON.RaycastResult();
        this.world.raycastClosest(new CANNON.Vec3(b.position.x, b.position.y, b.position.z), new CANNON.Vec3(b.position.x, b.position.y + c.fullHeight * 0.85, b.position.z), { collisionFilterMask: ~PLAYER_GROUP, skipBackfaces: true }, res);
        if (res.hasHit) return;
      }
      c.crawling = on;
      while (b.shapes.length) b.removeShape(b.shapes[0]);
      const r = c.radius, h = on ? Math.max(r * 2.05, c.fullHeight * 0.45) : c.fullHeight;
      const mid = Math.max(0, h / 2 - r);
      b.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, -mid, 0));
      if (mid > 0.01) { b.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, mid, 0)); b.addShape(new CANNON.Sphere(r), new CANNON.Vec3(0, 0, 0)); }
      b.updateMassProperties();
      const dy = (h - c.height) / 2;
      b.position.y += dy; b.previousPosition.y += dy; b.interpolatedPosition.y += dy;
      c.height = h;
      o.shapeInfo.height = h; o.shapeInfo.half.y = h / 2;
      const rig = o.kitEntries && o.kitEntries.some(e => e.c.type === 'Rig');
      c.visOffset = on && rig ? (c.fullHeight - h) / 2 : 0;
      this.vm.broadcast(on ? 'started crawling' : 'stopped crawling');
    }

    updateCamera(dt) {
      const THREE = this.THREE, CANNON = this.CANNON, cam = this.pcam;
      const o = this.player;
      let ortho = false, orthoSize = 12;
      const follow = (want, k) => { if (!this.camFollow || dt === 0 || k >= 1) this.camFollow = want.clone(); else this.camFollow.lerp(want, k); return this.camFollow; };
      if (o && !o.destroyed && o.ctrl && !this.kit?.driving) {
        const c = o.ctrl, pos = new THREE.Vector3();
        o.node.getWorldPosition(pos);
        pos.y -= c.visOffset || 0;
        if (c.view === 'first') {
          const eye = c.height * 0.36;
          c.eyeNow = c.eyeNow === undefined || dt === 0 ? eye : c.eyeNow + (eye - c.eyeNow) * Math.min(1, dt * 10);
          let bob = 0;
          if (o.pc.headBob !== false && c.grounded && !c.idle && !this.ended) { c.bobT = (c.bobT || 0) + dt * (c.crawling ? 6 : this.keys.has('shift') ? 13 : 9); bob = Math.sin(c.bobT) * (c.crawling ? 0.025 : 0.045); }
          cam.position.set(pos.x, pos.y + c.eyeNow + bob, pos.z);
          cam.rotation.set(c.pitch, c.yaw, Math.sin((c.bobT || 0) * 0.5) * bob * 0.12, 'YXZ');
          if (!o.parent) o.node.rotation.set(0, c.yaw + Math.PI, 0, 'YXZ');
          cam.fov = 70;
        } else if (c.view === 'topdown') {
          const d = c.camDist, target = pos.clone();
          cam.position.copy(follow(target.clone().add(new THREE.Vector3(0, d * 1.6, d * 0.9)), 1 - Math.exp(-8 * dt)));
          cam.lookAt(target); cam.fov = 55;
        } else if (c.view === 'side') {
          const d = c.camDist, target = new THREE.Vector3(pos.x, pos.y + 0.6, pos.z);
          cam.position.copy(follow(target.clone().add(new THREE.Vector3(0, 0.8, d * 2.2)), 1 - Math.exp(-6 * dt)));
          cam.lookAt(new THREE.Vector3(cam.position.x, target.y, target.z)); cam.fov = 50;
          if (this.twoD) { ortho = true; orthoSize = (this.mainCam && +this.mainCam.cam.size) || d * 2.4; }
        } else if (c.view === 'fixedcam') {
          if (this.mainCam && !this.mainCam.destroyed) { const inf = this.applyCamObj(this.mainCam, dt); ortho = inf.ortho; orthoSize = inf.size; }
          else { cam.position.copy(follow(pos.clone().add(new THREE.Vector3(0, 7, 9)), 1 - Math.exp(-4 * dt))); cam.lookAt(pos); cam.fov = 60; }
        } else {
          const target = new THREE.Vector3(pos.x, pos.y + c.height * 0.32, pos.z);
          const cp = Math.cos(c.pitch);
          const dir = new THREE.Vector3(-Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp);
          let want = c.camDist;
          if (this.world && dt > 0) {
            const res = new CANNON.RaycastResult();
            const from = new CANNON.Vec3(target.x, target.y, target.z);
            const to = new CANNON.Vec3(target.x - dir.x * want, target.y - dir.y * want, target.z - dir.z * want);
            this.world.raycastClosest(from, to, { collisionFilterMask: ~PLAYER_GROUP, skipBackfaces: true }, res);
            if (res.hasHit) want = Math.max(0.8, res.distance - 0.3);
          }
          c.curDist = want < c.curDist ? want : c.curDist + (want - c.curDist) * Math.min(1, dt * 4);
          cam.position.copy(target).addScaledVector(dir, -c.curDist);
          cam.lookAt(target);
          cam.fov = 62;
        }
      } else if (this.mainCam && !this.mainCam.destroyed) {
        const inf = this.applyCamObj(this.mainCam, dt); ortho = inf.ortho; orthoSize = inf.size;
      } else if (!this.defaultCamSet) {
        this.defaultCamSet = true;
        if (this.twoD) { cam.position.set(0, 3, 30); cam.lookAt(0, 3, 0); ortho = true; } else { cam.position.set(8, 7, 12); cam.lookAt(0, 1, 0); }
      } else if (this.twoD) ortho = true;
      if (this.applyCamOverride(dt) && !this.twoD) ortho = false;
      if (this.shakeT > 0) {
        this.shakeT -= dt;
        const k = this.shakeAmt * Math.max(0, this.shakeT / this.shakeDur);
        cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; cam.position.z += (Math.random() - 0.5) * k;
      }
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      this.useOrtho = ortho;
      if (ortho) {
        if (!this.ocam) this.ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 2000);
        const oc = this.ocam, hh = Math.max(0.5, orthoSize) / 2, asp = cam.aspect || 1;
        oc.left = -hh * asp; oc.right = hh * asp; oc.top = hh; oc.bottom = -hh;
        oc.position.copy(cam.position); oc.quaternion.copy(cam.quaternion);
        oc.updateProjectionMatrix(); oc.updateMatrixWorld();
      }
    }
    /** Point the camera like a Camera object: fixed, following, orbiting, top-down, side-on, or watching a target. */
    applyCamObj(co, dt) {
      const THREE = this.THREE, cam = this.pcam, cc = co.cam, n = co.node;
      const mode = cc.mode || 'fixed';
      const tgt = cc.target ? (/^player$/i.test(cc.target) ? this.player : this.findByName(cc.target)) : (mode !== 'fixed' ? this.player : null);
      const tpos = tgt && !tgt.destroyed ? tgt.node.getWorldPosition(new THREE.Vector3()) : null;
      const pos = new THREE.Vector3(); n.getWorldPosition(pos);
      if (mode !== 'fixed' && tpos) {
        const off = cc.offset || [0, 4, -8];
        const O = new THREE.Vector3(+off[0] || 0, +off[1] || 0, +off[2] || 0);
        let want = null;
        if (mode === 'follow') want = tpos.clone().add(O);
        else if (mode === 'behind') { const f = this.forwardOf(tgt); want = tpos.clone().add(O.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(f.x, f.z))); }
        else if (mode === 'topdown') want = tpos.clone().add(new THREE.Vector3(0, Math.max(3, Math.abs(O.y) || 12), 0.001));
        else if (mode === 'side') want = tpos.clone().add(new THREE.Vector3(0, O.y || 1, Math.abs(O.z) || 12));
        else if (mode === 'orbit') { co.orbitA = (co.orbitA || 0) + dt * 0.35; const r = Math.hypot(O.x, O.z) || 8; want = tpos.clone().add(new THREE.Vector3(Math.sin(co.orbitA) * r, O.y || 4, Math.cos(co.orbitA) * r)); }
        if (want) {
          const sm = Math.max(0, +cc.smooth || 0);
          const k = sm > 0 && dt > 0 && co.camPos ? 1 - Math.exp(-dt / sm) : 1;
          co.camPos = co.camPos ? co.camPos.lerp(want, k) : want.clone();
          pos.copy(co.camPos);
          if (n.parent === this.scene) n.position.copy(pos);
        }
        cam.position.copy(pos);
        if (mode === 'side') cam.lookAt(new THREE.Vector3(tpos.x, pos.y - (O.y || 1) * 0.5, tpos.z)); else if (mode === 'topdown') { cam.up.set(0, 0, -1); cam.lookAt(tpos); cam.up.set(0, 1, 0); } else cam.lookAt(tpos);
      } else {
        const q = new THREE.Quaternion(); n.getWorldQuaternion(q);
        cam.position.copy(pos);
        cam.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      }
      cam.fov = +cc.fov || 60;
      return { ortho: !!cc.ortho || this.twoD, size: +cc.size || 10 };
    }
    /** Cutscenes, hiding, cars, chess, seats, camera zones and useCamera can take over the camera (with smooth blends). */
    applyCamOverride(dt) {
      const cam = this.pcam;
      const pose = Fizz.Kit && this.kit && Fizz.Kit.cameraPose ? Fizz.Kit.cameraPose(this, dt) : null;
      const key = pose ? (pose.key || 'pose') : 'base';
      if (key !== this.camKey) {
        let blend = pose ? (+pose.blend || 0) : (+this.lastPoseBlendBack || 0);
        if (this.camKey === undefined) blend = 0;
        this.camBlend = blend > 0 && this.lastCam ? { pos: this.lastCam.pos.clone(), quat: this.lastCam.quat.clone(), fov: this.lastCam.fov, t: 0, dur: blend } : null;
        this.camKey = key;
      }
      if (pose) {
        this.lastPoseBlendBack = pose.blendBack !== undefined ? +pose.blendBack : (+pose.blend || 0);
        cam.position.copy(pose.pos); cam.quaternion.copy(pose.quat); if (pose.fov) cam.fov = pose.fov;
      }
      if (this.camBlend && dt > 0) {
        const b = this.camBlend; b.t += dt;
        const k = smooth(Math.min(1, b.t / b.dur));
        const tp = cam.position.clone(), tq = cam.quaternion.clone();
        cam.position.lerpVectors(b.pos, tp, k); cam.quaternion.slerpQuaternions(b.quat, tq, k); cam.fov = b.fov + (cam.fov - b.fov) * k;
        if (k >= 1) this.camBlend = null;
      }
      this.lastCam = { pos: cam.position.clone(), quat: cam.quaternion.clone(), fov: cam.fov };
      return !!pose;
    }

    /* ---------- behaviors & tweens ---------- */
    steer(o, dx, dz, speed, target) {
      const CANNON = this.CANNON;
      const p = this.posOf(o);
      const info = o.shapeInfo;
      const rad = info ? Math.max(info.half.x, info.half.z, info.radius || 0) : 0.5;
      const look = rad + 0.5 + speed * 0.25;
      const climb = (o.climb || o.climbSteep) && (o.dynamic || o.aiClimb), minNy = o.climbSteep ? 0.03 : 0.3;
      // climbers look ahead from knee height and walk over ramps and low steps
      const y = climb && info && info.half ? p.y - info.half.y + 0.7 : p.y + (info && info.half ? -info.half.y * 0.4 : 0);
      const res = new CANNON.RaycastResult();
      const own = o.body;
      for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
        const ca = Math.cos(a), sa = Math.sin(a);
        const rx = dx * ca - dz * sa, rz = dx * sa + dz * ca;
        const from = new CANNON.Vec3(p.x + rx * rad * 1.05, y, p.z + rz * rad * 1.05);
        const to = new CANNON.Vec3(p.x + rx * look, y, p.z + rz * look);
        res.reset();
        this.world.raycastClosest(from, to, { skipBackfaces: true }, res);
        if (!res.hasHit || res.body === own || (target && target.body && res.body === target.body) || (res.body && res.body.type === 1 && res.body.mass < 3) || (climb && res.hitNormalWorld.y > minNy)) return [rx, rz];
      }
      return null;
    }
    /** opt-in (me.climbSlopes = yes): help a walking Rigidbody up ramps and steps in front of it */
    climbHelp(o, vx, vz) {
      const info = o.shapeInfo; if (!info || !info.half) return;
      const sp = Math.hypot(vx, vz); if (sp < 0.05) return;
      const CANNON = this.CANNON, p = this.posOf(o), dx = vx / sp, dz = vz / sp, feet = p.y - info.half.y;
      const rad = Math.max(info.half.x, info.half.z, info.radius || 0);
      const res = new CANNON.RaycastResult(), own = o.body;
      const hit = h => { res.reset(); this.world.raycastClosest(new CANNON.Vec3(p.x, feet + h, p.z), new CANNON.Vec3(p.x + dx * (rad + 0.45), feet + h, p.z + dz * (rad + 0.45)), { skipBackfaces: true }, res); return res.hasHit && res.body !== own && !(res.body && res.body.type === 1 && res.body.mass < 3); };
      if (!hit(0.08)) return;
      const ny = res.hitNormalWorld.y;
      const minNy = o.climbSteep ? 0.03 : 0.3, cap = o.climbSteep ? 12 : 9;
      if (ny > minNy) { const up = sp * Math.sqrt(1 - ny * ny) / Math.max(minNy, ny); if (own.velocity.y < up) own.velocity.y = Math.min(up, cap); }
      else if (!hit(0.55)) { if (own.velocity.y < 4) own.velocity.y = 4; }
    }
    moveFlat(o, vx, vz, dt) {
      if (o.dynamic) {
        if (!o.slippery) { o.slippery = true; o.body.material = this.getMaterial(0, 0, true); }
        o.body.velocity.x = vx; o.body.velocity.z = vz; o.body.wakeUp();
        if (o.climb || o.climbSteep) this.climbHelp(o, vx, vz);
      }
      else { const p = this.posOf(o); this.setWorldPos(o, new L.Vec(p.x + vx * dt, p.y, p.z + vz * dt)); }
      if (Math.abs(vx) + Math.abs(vz) > 0.01) this.setYaw(o, Math.atan2(vx, vz), 1 - Math.exp(-10 * dt));
    }
    faceOffset(o) {
      if (o._faceOff !== undefined) return o._faceOff;
      const mr = (o.data.components || []).find(c => c.type === 'MeshRenderer');
      const f = mr && mr.front; return (o._faceOff = f === 'back' ? Math.PI : f === 'right' ? -Math.PI / 2 : f === 'left' ? Math.PI / 2 : 0);
    }
    setYaw(o, yaw, t) {
      yaw += this.faceOffset(o);
      const e = o.node.rotation;
      const y = t === undefined ? yaw : angleLerp(e.y, yaw, t);
      o.node.rotation.set(0, y, 0, 'YXZ');
      if (o.dynamic && !o.isPlayer) { const q = o.node.quaternion; o.body.quaternion.set(q.x, q.y, q.z, q.w); o.body.interpolatedQuaternion.copy(o.body.quaternion); o.body.previousQuaternion.copy(o.body.quaternion); }
    }
    updateBehaviors(dt) {
      for (const o of this.objects) {
        const bh = o.beh;
        if (o.destroyed || !o.visible) continue;
        if (bh.spin) {
          const ax = bh.spin.axis;
          const a = bh.spin.speed * D2R * dt;
          if (o.dynamic && !o.body.fixedRotation) { o.body.angularVelocity[ax] = bh.spin.speed * D2R; o.body.wakeUp(); }
          else {
            if (ax === 'x') o.node.rotateX(a); else if (ax === 'z') o.node.rotateZ(a); else o.node.rotation.y += a;
            if (o.dynamic) { const q = o.node.quaternion; o.body.quaternion.set(q.x, q.y, q.z, q.w); }
          }
        }
        if (bh.float && !o.dynamic) {
          bh.float.t += dt;
          o.node.position.y = bh.float.base + Math.sin(bh.float.t * Math.PI * bh.float.speed) * bh.float.h;
        }
        if (bh.chase) {
          const t = bh.chase.target;
          if (t && L.isObj(t) && t.destroyed) { delete bh.chase; continue; }
          const tp = L.isObj(t) ? this.posOf(t) : t;
          const p = this.posOf(o);
          let dx = tp.x - p.x, dz = tp.z - p.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.15) { this.moveFlat(o, 0, 0, dt); continue; }
          dx /= d; dz /= d;
          const s = bh.chase.speed;
          const dir = this.steer(o, dx, dz, s, L.isObj(t) ? t : null) || [0, 0];
          this.moveFlat(o, dir[0] * s, dir[1] * s, dt);
        }
        if (bh.wander) {
          const w = bh.wander;
          w.t -= dt;
          if (w.t <= 0) { w.a = Math.random() * Math.PI * 2; w.t = 2 + Math.random() * 3; w.pause = Math.random() < 0.25; }
          if (w.pause) { this.moveFlat(o, 0, 0, dt); continue; }
          let dx = Math.sin(w.a), dz = Math.cos(w.a);
          const dir = this.steer(o, dx, dz, w.speed, null);
          if (!dir) { w.a += Math.PI * (0.5 + Math.random()); continue; }
          if (w.home) { const p = this.posOf(o); if (Math.hypot(p.x - w.home.x, p.z - w.home.z) > w.radius) w.a = Math.atan2(w.home.x - p.x, w.home.z - p.z); }
          this.moveFlat(o, dir[0] * w.speed, dir[1] * w.speed, dt);
        }
      }
    }
    addTween(o, kind, to, secs, extra) {
      this.tweens = this.tweens.filter(t => !(t.o === o && t.kind === kind));
      const tw = Object.assign({ o, kind, to, dur: Math.max(0.001, secs), t: 0, done: false }, extra || {});
      if (kind === 'pos') tw.from = this.posOf(o);
      if (kind === 'scale') tw.from = new L.Vec(o.node.scale.x, o.node.scale.y, o.node.scale.z);
      if (kind === 'opacity') tw.from = o.opacity;
      if (kind === 'hop') tw.from = o.node.position.y;
      this.tweens.push(tw);
      return tw;
    }
    updateTweens(dt) {
      for (const tw of this.tweens) {
        const o = tw.o;
        if (o.destroyed) { tw.done = true; continue; }
        tw.t += dt;
        const k = Math.min(1, tw.t / tw.dur), e = smooth(k);
        if (tw.kind === 'pos') {
          const f = tw.from, to = tw.to;
          this.setWorldPos(o, new L.Vec(f.x + (to.x - f.x) * e, f.y + (to.y - f.y) * e, f.z + (to.z - f.z) * e), true);
        } else if (tw.kind === 'scale') {
          const f = tw.from, to = tw.to;
          o.node.scale.set(f.x + (to.x - f.x) * e, f.y + (to.y - f.y) * e, f.z + (to.z - f.z) * e);
          if (o.dynamic || o.isTrigger) o.needsShape = true;
        } else if (tw.kind === 'opacity') {
          this.setOpacity(o, tw.from + (tw.to - tw.from) * e);
        } else if (tw.kind === 'hop') {
          o.node.position.y = tw.from + Math.sin(k * Math.PI) * tw.to;
        }
        if (k >= 1) tw.done = true;
      }
      for (const o of this.objects) if (o.needsShape && !o.destroyed) { o.needsShape = false; this.rebuildShapes(o); }
      if (this.tweens.length) this.tweens = this.tweens.filter(t => !t.done);
    }

    /* ---------- touching ---------- */
    updateOBB(o) {
      const THREE = this.THREE, info = o.shapeInfo;
      if (!o.obb) { o.obb = new Fizz.libs.OBB(); o.aabb = new THREE.Box3(); o.center = new THREE.Vector3(); }
      if (o.isTrigger && !o.lastScaleCheck) o.lastScaleCheck = 0;
      // frozen still things (see mergeStatics) sitting straight in the scene can't have moved: skip the matrix work
      if (o.node.matrixAutoUpdate || !o._obbM || o.node.parent !== this.scene) o.node.updateWorldMatrix(true, false);
      const m = o.node.matrixWorld;
      // nothing moved since last time? keep the old box (big worlds have thousands of still objects)
      if (!o.isPlayer && o._obbM && o._obbInfo === info) { const a = o._obbM, b = m.elements; let same = true; for (let i = 0; i < 16; i++) if (a[i] !== b[i]) { same = false; break; } if (same) return; }
      if (!o.isPlayer) { if (!o._obbM) o._obbM = new Float64Array(16); o._obbM.set(m.elements); o._obbInfo = info; }
      if (o.isPlayer && o.body) {
        const p = o.body.interpolatedPosition;
        o.center.set(p.x, p.y, p.z);
        o.obb.center.copy(o.center); o.obb.halfSize.copy(info.half); o.obb.rotation.identity();
      } else {
        o.center.copy(info.offset).applyMatrix4(m);
        o.obb.center.copy(o.center);
        if (info.kind === 'sphere') o.obb.halfSize.set(info.radius, info.radius, info.radius);
        else if (info.kind === 'cylinder' || info.kind === 'cone' || info.kind === 'capsule') o.obb.halfSize.set(info.radius, (info.height || 1) / 2, info.radius);
        else o.obb.halfSize.copy(info.half);
        o.obb.rotation.setFromMatrix4(m);
        const e = o.obb.rotation.elements;
        for (let c = 0; c < 3; c++) { const l = Math.hypot(e[c * 3], e[c * 3 + 1], e[c * 3 + 2]) || 1; e[c * 3] /= l; e[c * 3 + 1] /= l; e[c * 3 + 2] /= l; }
      }
      const r = o.obb.rotation.elements, h = o.obb.halfSize;
      const ex = Math.abs(r[0]) * h.x + Math.abs(r[3]) * h.y + Math.abs(r[6]) * h.z;
      const ey = Math.abs(r[1]) * h.x + Math.abs(r[4]) * h.y + Math.abs(r[7]) * h.z;
      const ez = Math.abs(r[2]) * h.x + Math.abs(r[5]) * h.y + Math.abs(r[8]) * h.z;
      const M = 0.06;
      o.aabb.min.set(o.center.x - ex - M, o.center.y - ey - M, o.center.z - ez - M);
      o.aabb.max.set(o.center.x + ex + M, o.center.y + ey + M, o.center.z + ez + M);
    }
    overlaps(a, b) {
      const THREE = this.THREE;
      const M = 0.05;
      const sa = a.shapeInfo.kind === 'sphere', sb = b.shapeInfo.kind === 'sphere';
      if (sa && sb) return a.center.distanceTo(b.center) <= a.shapeInfo.radius + b.shapeInfo.radius + M;
      if (sa || sb) {
        const s = sa ? a : b, box = sa ? b : a;
        const cp = box.obb.clampPoint(s.center, new THREE.Vector3());
        return cp.distanceTo(s.center) <= s.shapeInfo.radius + M;
      }
      const A = this._tmpA || (this._tmpA = new Fizz.libs.OBB()), B = this._tmpB || (this._tmpB = new Fizz.libs.OBB());
      A.copy(a.obb); B.copy(b.obb);
      A.halfSize.addScalar(M); B.halfSize.addScalar(M);
      return A.intersectsOBB(B);
    }
    related(a, b) { let p = a.parent; while (p) { if (p === b) return true; p = p.parent; } p = b.parent; while (p) { if (p === a) return true; p = p.parent; } return false; }
    touchCandidates() {
      const out = [];
      for (const o of this.objects) if (!o.destroyed && o.shapeInfo && o.visible) { this.updateOBB(o); out.push(o); }
      return out;
    }
    computeTouches(L1, cands) {
      const now = new Set();
      if (L1.visible && L1.shapeInfo && !L1.destroyed) {
        for (const O of cands) {
          if (O === L1 || this.related(L1, O)) continue;
          if (!L1.aabb.intersectsBox(O.aabb)) continue;
          if (this.overlaps(L1, O)) now.add(O);
        }
      }
      return now;
    }
    /** Big worlds: sort objects into 8 m squares so each listener only checks things near it. */
    touchGrid(cands) {
      const C = 8, cells = new Map(), big = [];
      for (const O of cands) {
        const a = O.aabb, x0 = Math.floor(a.min.x / C), x1 = Math.floor(a.max.x / C), z0 = Math.floor(a.min.z / C), z1 = Math.floor(a.max.z / C);
        if ((x1 - x0 + 1) * (z1 - z0 + 1) > 36 || !Number.isFinite(x0 + x1 + z0 + z1)) { big.push(O); continue; }
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 1e6 + z; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(O); }
      }
      return { C, cells, big, stamp: (this._tStamp = (this._tStamp || 0) + 1) };
    }
    nearTouch(g, L1) {
      if (!L1.aabb) this.updateOBB(L1);
      const a = L1.aabb, C = g.C, x0 = Math.floor(a.min.x / C), x1 = Math.floor(a.max.x / C), z0 = Math.floor(a.min.z / C), z1 = Math.floor(a.max.z / C);
      if (!Number.isFinite(x0 + x1 + z0 + z1) || (x1 - x0 + 1) * (z1 - z0 + 1) > 400) return [...g.cells.values()].flat().concat(g.big);
      const out = g.big.slice(), st = ++this._tStamp;
      for (const O of g.big) O._tSeen = st;
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const l = g.cells.get(x * 1e6 + z); if (l) for (const O of l) if (O._tSeen !== st) { O._tSeen = st; out.push(O); } }
      return out;
    }
    updateTouches() {
      let any = false;
      for (const o of this.objects) if ((o.listens || o.wantsTouching) && !o.destroyed) { any = true; break; }
      if (!any) return;
      const cands = this.touchCandidates();
      const grid = cands.length > 150 ? this.touchGrid(cands) : null;
      for (const L1 of this.objects) {
        if (!(L1.listens || L1.wantsTouching) || L1.destroyed) continue;
        const now = this.computeTouches(L1, grid && L1.shapeInfo ? this.nearTouch(grid, L1) : cands);
        const before = L1.touching;
        L1.touching = now;
        if (!L1.listens) continue;
        for (const O of now) if (!before.has(O)) this.fireObj(L1, 'touch', { other: O });
        for (const O of before) if (!now.has(O) && !L1.destroyed) this.fireObj(L1, 'leave', { other: O });
      }
    }
    fireObj(o, ev, info) { for (const inst of o.scripts) if (inst.started) this.vm.fire(inst, ev, info); }
    fireAll(ev, info) { for (const inst of this.vm.instances.slice()) if (inst.alive && inst.started) this.vm.fire(inst, ev, info); }

    /* ---------- the frame ---------- */
    update(dt) {
      if (!this.world) return;
      dt = Math.min(Math.max(dt, 0), 0.1);
      if (this.timeScale && this.timeScale !== 1) dt *= this.timeScale; // mod menu slow-motion / fast-forward
      if (this.pendingLoad) {
        const pl = this.pendingLoad;
        const tr = pl.transition || (this.settings && this.settings.transition) || 'fade';
        if (tr === 'none' || this.opts.noTransitions) { this.doPendingLoad(); return; }
        if (!pl.coverAt) { pl.coverAt = performance.now(); this.transitionIn(tr); }
        if (performance.now() - pl.coverAt >= 430) { this.doPendingLoad(); this.transitionOut(); }
        return;
      }
      if (this.paused && !this.stepOnce) {
        // a controller can still work the pause menu
        if (this.input && this.input.poll) { try { this.input.poll(); } catch (e) { /* */ } const q = this.queue; this.queue = []; for (const ev of q) { if (ev.t === 'kd' && Fizz.Kit && this.kit) Fizz.Kit.onKey(this, ev.k); else if (ev.t !== 'kd' && ev.t !== 'ku') this.queue.push(ev); } }
        this.updateOverlay(); return;
      }
      this.stepOnce = false;
      this.dt = dt || 1 / 60;
      if (!this.ended) {
        this.time += dt;
        this.processInput();
        this.vm.update(dt);
        if (this.vm.savedNames && (this._saveT = (this._saveT || 0) + dt) > 1) { this._saveT = 0; this.saveSaved(); }
        this.runJS('update', dt);
        if (this.pendingLoad) return;
        this.updateBehaviors(dt);
        if (Fizz.Kit) Fizz.Kit.pre(this, dt);
        if (this.pendingLoad) return;
        this.updateTweens(dt);
        this.updatePlayer(dt);
        if (Fizz.Kit && Fizz.Kit.hooks.move) for (const fn of Fizz.Kit.hooks.move) { try { fn(this, dt); } catch (e) { console.error(e); } }
        this.syncKinematic(dt);
        // 120+ physics steps a second are lovely when the game is fast; when frames are slow, catching up with up to 8 steps
        // a frame makes the next frame slower still. Then it steps 60 times a second for the same time (looks the same).
        this._dtAvg = this._dtAvg ? this._dtAvg * 0.9 + dt * 0.1 : dt;
        const hz = this.physHz || 60, behind = hz > 60 && this._dtAvg > 1 / 45, stepHz = behind ? 60 : hz;
        try { this.world.step(1 / stepHz, dt, Math.ceil(stepHz / 15)); } catch (e) { console.error(e); }
        this.afterStepKinematic();
        this.syncDynamic();
        this.watchdog(dt);
        this.updateTouches();
        if (Fizz.Kit) Fizz.Kit.post(this, dt);
        if (this.objects.some(o => o.destroyed)) {
          this.objects = this.objects.filter(o => !o.destroyed);
          this.dynamics = this.dynamics.filter(o => !o.destroyed);
          this.statics = this.statics.filter(o => !o.destroyed);
        }
      } else this.queue.length = 0;
      for (const m of this.mixers) m.update(dt);
      this.updateParticles(dt);
      this.updateCamera(dt);
      this.cameraWatchdog();
      this.updateOverlay();
      this.pressedNow.clear(); this.releasedNow.clear();
      this.mouse.dx = 0; this.mouse.dy = 0;
    }
    /** Safety net: if physics breaks (NaN) or something is flung into space, put it back and say so. */
    watchdog(dt) {
      const ok = v => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
      this._wdT = (this._wdT || 0) + dt; const snap = this._wdT > 0.25; if (snap) this._wdT = 0;
      for (const o of this.dynamics) {
        const b = o.body; if (!b || o.destroyed) continue;
        const bad = !ok(b.position) || !ok(b.velocity) || !Number.isFinite(b.quaternion.w) || !ok(b.angularVelocity);
        const far = Math.abs(b.position.x) > 20000 || Math.abs(b.position.z) > 20000 || b.position.y > 4000;
        const fast = o.isPlayer ? b.velocity.length() > 140 : b.velocity.length() > 400;
        if (bad || far) {
          const g = o._good; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.force.set(0, 0, 0); b.torque.set(0, 0, 0);
          if (g) { b.position.set(g.x, g.y + (o.isPlayer ? 0.3 : 0), g.z); b.quaternion.set(g.qx, g.qy, g.qz, g.qw); } else { b.position.set(0, 3, 0); b.quaternion.set(0, 0, 0, 1); }
          b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.interpolatedQuaternion.copy(b.quaternion);
          o.node.position.set(b.position.x, b.position.y, b.position.z); if (!o.isPlayer) o.node.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
          o._wdN = (o._wdN || 0) + 1;
          if (o._wdN <= 3) this.log(`⚠️ "${o.name}" ${bad ? 'broke (its physics turned into nonsense numbers)' : 'flew away into space'}, so Fizz put it back.${o._wdN === 3 ? ' (This keeps happening: check its Joint, Water, Rigidbody mass, or anything that pushes it.)' : ''}`, 'warn');
          continue;
        }
        if (o.isPlayer && b.position.y < this.killHeight() && (o.ctrl && o.ctrl.pc ? o.ctrl.pc.fallRespawn !== false : true)) {
          const cp = this.k5 && this.k5.checkpoint; if (cp && Fizz.Kit5) { Fizz.Kit5.respawn(this); this.vm && this.vm.broadcast('player fell'); continue; }
          const g = o._good || this._startPos; b.velocity.set(0, 0, 0);
          if (g) b.position.set(g.x, g.y + 0.5, g.z); else b.position.set(0, 3, 0);
          b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
          this.vm && this.vm.broadcast('player fell');
          if (!this._fellTold) { this._fellTold = true; this.log('🕳️ The player fell out of the world, so Fizz put them back on the last solid ground. (Your scripts can react with: when message "player fell")'); }
          if (this.transitionIn) { try { this.transitionIn('fade'); setTimeout(() => this.transitionOut && this.transitionOut(), 250); } catch (e) { /* */ } }
          continue;
        }
        if (fast) { const k = (o.isPlayer ? 40 : 120) / b.velocity.length(); b.velocity.scale(k, b.velocity); if (!o._wdFast) { o._wdFast = true; this.log(`⚠️ "${o.name}" was going crazy fast, so Fizz slowed it down.`, 'warn'); } }
        if (snap && (!o.isPlayer || (o.ctrl && o.ctrl.grounded))) o._good = { x: b.position.x, y: b.position.y, z: b.position.z, qx: b.quaternion.x, qy: b.quaternion.y, qz: b.quaternion.z, qw: b.quaternion.w };
      }
    }
    /** How far down the player can fall before Fizz brings them back: well below the lowest solid thing. */
    killHeight() {
      if (this._killY !== undefined && this.time - (this._killT || 0) < 5) return this._killY;
      let lo = Infinity;
      for (const o of this.objects) { const b = o.body; if (!b || o.isPlayer || o.destroyed || o.isBot) continue; if (b.aabbNeedsUpdate) b.updateAABB(); const y = b.aabb.lowerBound.y; if (Number.isFinite(y) && y < lo) lo = y; }
      if (this.kit && this.kit.entries && this.kit.entries.some(e => e.c.type === 'InfiniteWorld')) lo = Math.min(lo, -40);
      this._killT = this.time;
      return (this._killY = Number.isFinite(lo) ? Math.min(lo - 40, -40) : -80);
    }
    cameraWatchdog() {
      const cam = this.pcam; if (!cam) return;
      // a broken shape (aspect) makes every object vanish and leaves only the sky
      if (!Number.isFinite(cam.aspect) || cam.aspect <= 0 || !Number.isFinite(cam.fov) || !Number.isFinite(cam.projectionMatrix.elements[0]) || !Number.isFinite(cam.projectionMatrix.elements[5])) {
        if (!Number.isFinite(cam.fov) || cam.fov <= 0) cam.fov = 60;
        this.resize();
        if (!this._aspWarned) { this._aspWarned = true; this.log('⚠️ The camera\'s shape broke (only the sky would show), so Fizz fixed it.', 'warn'); }
      }
      const p = cam.position, q = cam.quaternion;
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && Number.isFinite(q.w) && Number.isFinite(q.x)) { this._camGood = { p: p.clone(), q: q.clone() }; return; }
      if (this._camGood) { p.copy(this._camGood.p); q.copy(this._camGood.q); } else { p.set(0, 5, 10); q.set(0, 0, 0, 1); }
      this.camFollow = null; cam.updateMatrixWorld(true);
      if (!this._camWarned) { this._camWarned = true; this.log('⚠️ The camera got lost (nonsense numbers), so Fizz put it back. If you see only sky, this was it.', 'warn'); }
    }
    render(camera) {
      const THREE = this.THREE, cam = camera || this.camera;
      if (!(Number.isFinite(cam.position.x) && Number.isFinite(cam.position.y) && Number.isFinite(cam.quaternion.w)) && this._camGood) { cam.position.copy(this._camGood.p); cam.quaternion.copy(this._camGood.q); cam.updateMatrixWorld(true); }
      Fizz.Sky.follow(this.sky, cam, this.scene);
      const focus = new THREE.Vector3();
      if (this.player && !this.player.destroyed) this.player.node.getWorldPosition(focus);
      else { cam.getWorldDirection(focus); focus.multiplyScalar(12).add(cam.position); }
      Fizz.Build.frameUpdate(this.scene, cam, focus);
      Fizz.Build.lightBudget(this.scene, cam);
      // under 60 fps, the sun's shadow map is redrawn every other frame: still things look identical and a moving
      // shadow one frame late can't be seen. Back to every frame when the game is fast.
      { const sm = this.renderer.shadowMap, now = performance.now(), fdt = this._rl ? now - this._rl : 16; this._rl = now; this._ft = this._ft ? this._ft * 0.9 + fdt * 0.1 : fdt;
        if (this._ft < 17.5 || fdt > 250) sm.autoUpdate = true; else { sm.autoUpdate = false; this._sf = ((this._sf || 0) + 1) % 2; if (this._sf === 0) sm.needsUpdate = true; } }
      if (!(this.renderOverride && this.renderOverride(cam)) && !(Fizz.Pro && Fizz.Pro.render(this, cam))) Fizz.Build.renderCulled(this.renderer, this.scene, cam);
      if (Fizz.Kit && this.kit) Fizz.Kit.render(this);
    }
    resize(w, h) {
      // called with no size (e.g. after a quality change): measure the canvas ourselves
      if (!(w > 0) || !(h > 0)) { const cv = this.canvas || (this.renderer && this.renderer.domElement); w = (cv && (cv.clientWidth || cv.width)) || window.innerWidth; h = (cv && (cv.clientHeight || cv.height)) || window.innerHeight; }
      if (this.pcam && w > 0 && h > 0) { this.pcam.aspect = w / h; this.pcam.updateProjectionMatrix(); }
      if (Fizz.Pro && w > 0 && h > 0) Fizz.Pro.resize(this, w, h);
    }
    transitionIn(kind) {
      if (this.transEl) this.transEl.remove();
      const KINDS = ['fade', 'white', 'slide', 'circle', 'blinds', 'diamond', 'wipe', 'zoom', 'curtain', 'pixels', 'star', 'heart'];
      if (kind === 'random') kind = KINDS[Math.floor(Math.random() * KINDS.length)];
      const t = document.createElement('div'); t.className = 'fz-trans t-' + (KINDS.includes(kind) ? kind : 'fade');
      if (kind === 'blinds') for (let i = 0; i < 10; i++) { const b = document.createElement('i'); b.style.animationDelay = (i * 0.02) + 's'; t.appendChild(b); }
      if (kind === 'curtain') t.append(document.createElement('i'), document.createElement('i'));
      if (kind === 'pixels') for (let i = 0; i < 96; i++) { const b = document.createElement('i'); b.style.animationDelay = (Math.random() * 0.34) + 's'; t.appendChild(b); }
      this.container.appendChild(t); this.transEl = t;
    }
    transitionOut() {
      const t = this.transEl; if (!t) return;
      t.classList.add('out'); setTimeout(() => { t.remove(); if (this.transEl === t) this.transEl = null; }, 500);
    }

    processInput() {
      if (this.input && this.input.poll) { try { this.input.poll(); } catch (e) { /* a controller glitch must never stop the game */ } }
      const q = this.queue; this.queue = [];
      for (const ev of q) {
        if (ev.t === 'kd') {
          if (Fizz.Kit && this.kit && Fizz.Kit.onKey(this, ev.k)) continue;
          this.pressedNow.add(ev.k);
          this.fireAll('keypressed', { key: ev.k });
          if (ev.k === 'mouse') this.fireAll('mousepressed', {});
        } else if (ev.t === 'ku') {
          this.releasedNow.add(ev.k);
          this.fireAll('keyreleased', { key: ev.k });
          if (ev.k === 'mouse') this.fireAll('mousereleased', {});
        } else if (ev.t === 'click') {
          if (Fizz.Kit && this.kit && Fizz.Kit.onPointer(this, { x: ev.nx, y: ev.ny })) continue;
          const hit = this.pick(ev.nx, ev.ny, 200);
          if (hit) this.fireObj(hit, 'clicked', { other: null });
        }
      }
    }
    pick(nx, ny, maxDist, exclude) {
      const THREE = this.THREE;
      this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
      this.raycaster.far = maxDist || 200;
      const meshes = [];
      for (const o of this.objects) {
        if (o.destroyed || !o.visible || o === exclude || o === this.player) continue;
        const m = o.node.userData.mesh;
        if (m) meshes.push(m);
      }
      const hits = this.raycaster.intersectObjects(meshes, true);
      for (const h of hits) {
        let n = h.object;
        while (n && !(n.userData && n.userData.rto)) n = n.parent;
        if (n && n.userData.rto && !n.userData.rto.destroyed) return n.userData.rto;
      }
      return null;
    }

    /* ---------- input ---------- */
    on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push([target, type, fn, opts]); }
    active() { return this.opts.isActive ? this.opts.isActive() : true; }
    setupInput() {
      const el = this.canvas;
      const gameKeys = new Set(['space', 'up', 'down', 'left', 'right', 'tab']);
      this.on(window, 'keydown', e => {
        if (isTyping(e) || !this.active() || e.ctrlKey || e.metaKey) return;
        const k = keyName(e);
        if (!k) return;
        if (gameKeys.has(k)) e.preventDefault();
        if (!this.keys.has(k)) { this.keys.add(k); this.queue.push({ t: 'kd', k }); }
      });
      this.on(window, 'keyup', e => {
        const k = keyName(e);
        if (this.keys.has(k)) { this.keys.delete(k); this.queue.push({ t: 'ku', k }); }
      });
      this.on(window, 'blur', () => { for (const k of this.keys) this.queue.push({ t: 'ku', k }); this.keys.clear(); });
      this.on(el, 'pointerdown', e => {
        if (!this.active()) return;
        const k = e.button === 2 ? 'rightmouse' : 'mouse';
        if (!this.keys.has(k)) { this.keys.add(k); this.queue.push({ t: 'kd', k }); }
        const r = el.getBoundingClientRect();
        const locked = document.pointerLockElement === el;
        const nx = locked ? 0 : ((e.clientX - r.left) / r.width) * 2 - 1, ny = locked ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1;
        this.queue.push({ t: 'click', nx, ny });
        this.mouse.dragging = true; this.mouse.lx = e.clientX; this.mouse.ly = e.clientY;
        if (!locked) this.tryLock();
      });
      this.on(window, 'pointerup', e => {
        const k = e.button === 2 ? 'rightmouse' : 'mouse';
        if (this.keys.has(k)) { this.keys.delete(k); this.queue.push({ t: 'ku', k }); }
        this.mouse.dragging = false;
      });
      this.on(window, 'pointermove', e => {
        const r = el.getBoundingClientRect();
        if (document.pointerLockElement === el) { const mx = e.movementX || 0, my = e.movementY || 0; if (Math.abs(mx) < 250 && Math.abs(my) < 250) { this.mouse.dx += mx; this.mouse.dy += my; } return; }
        this.mouse.x = U.clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
        this.mouse.y = U.clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1);
        if (this.mouse.dragging && this.player && this.active() && (this.lockFailed || !this.wantsLock() && this.kit && (this.kit.camHide || this.kit.seated))) { this.mouse.dx += e.clientX - this.mouse.lx; this.mouse.dy += e.clientY - this.mouse.ly; }
        this.mouse.lx = e.clientX; this.mouse.ly = e.clientY;
      });
      this.on(el, 'contextmenu', e => e.preventDefault());
      this.on(document, 'pointerlockerror', () => { this.lockFails = (this.lockFails || 0) + 1; if (this.lockFails >= 4) this.lockFailed = true; });
      this.on(document, 'pointerlockchange', () => { if (document.pointerLockElement === el) { this.lockFails = 0; this.lockFailed = false; this.lockSoon = false; } else this.lockLostAt = performance.now(); });
      // any click in the game (closing a dialogue, Resume, a UI button…) hides the mouse again if the game needs it
      if (this.container) this.on(this.container, 'click', () => { if (!this.active() || document.pointerLockElement === el) return; setTimeout(() => this.tryLock(), 30); }, true);
    }

    /* ---------- overlay: UI, bubbles, messages ---------- */
    createUI(o) {
      const u = o.ui, kind = Runtime.uiKind(o.data);
      const el = Runtime.buildUIEl(o.data, { text: t => this.uiFill(t) });
      if (kind === 'button') el.addEventListener('pointerdown', ev => { ev.stopPropagation(); Fizz.Audio.play('click', 0.6); this.fireObj(o, 'clicked', { other: null }); this.uiAction(u); });
      this.overlay.appendChild(el);
      o.uiEl = el; this.cornerShift(o);
      if ((kind === 'text' || kind === 'button') && /\{[^}]+\}/.test(u.text || '') || kind === 'bar') { this.uiLive = this.uiLive || []; this.uiLive.push(o); }
    }
    /** The pause button lives in the top-right corner, so UI placed there moves down to make room. */
    cornerShift(o) {
      const u = o.ui; if (!o.uiEl || !u || (u.anchor || '') !== 'top-right') return;
      const pz = ((this.project.game || {}).pause || {}); if (pz.enabled === false) return;
      if ((+u.offsetY || 0) < 56) o.uiEl.style.top = ((+u.offsetY || 0) + 54) + 'px';
    }
    /** "Coins: {coins}" shows the value of the global variable coins */
    uiFill(t) {
      return String(t == null ? '' : t).replace(/\{\s*([A-Za-z_][\w]*)\s*\}/g, (m, n) => { const g = this.vm && this.vm.globals; if (g && g.has(n)) { const v = g.get(n); return typeof v === 'number' ? String(Math.round(v * 100) / 100) : L.toText(v); } return m; });
    }
    uiAction(u) {
      const v = u.actionValue || '';
      try {
        switch (u.action) {
          case 'scene': if (v) this.requestLoad(v, null, 'fade'); break;
          case 'restart': this.requestRestart(null); break;
          case 'message': if (v) this.vm.broadcast(v); break;
          case 'toggle': case 'show': case 'hide': { const t = this.findByName(v); if (t) this.setVisible(t, u.action === 'toggle' ? !t.visibleFlag : u.action === 'show'); break; }
          case 'win': this.endGame(true, v || 'You win!'); break;
          case 'lose': this.endGame(false, v || 'Game over'); break;
          case 'pause': if (Fizz.Kit3 && Fizz.Kit3.pause) Fizz.Kit3.pause(this, !this.paused); else this.paused = !this.paused; break;
          case 'link': if (/^https:\/\//.test(v)) window.open(v, '_blank', 'noopener'); break;
        }
      } catch (e) { this.log(String(e.message || e), 'warn'); }
    }
    updateLiveUI() {
      if (!this.uiLive) return;
      for (const o of this.uiLive) {
        if (o.destroyed || !o.uiEl) continue; const u = o.ui;
        if (o.uiBar) Runtime.fillBar(o.uiEl, u, n => { const g = this.vm && this.vm.globals; return g && g.has(n) ? +g.get(n) : NaN; });
        else { const t = this.uiFill(u.text); const tn = o.uiEl.querySelector('.fz-uitxt') || o.uiEl; if (tn.textContent !== t) tn.textContent = t; }
      }
    }
    static uiKind(data) { const C = t => U.comp(data, t); return C('UIButton') ? 'button' : C('UIText') ? 'text' : C('UIImage') ? 'image' : C('UIBar') ? 'bar' : C('UIPanel') ? 'panel' : null; }
    /** Build the element for any UI piece. Used by the game and by the editor's UI preview. */
    static buildUIEl(data, opts) {
      opts = opts || {}; const kind = Runtime.uiKind(data); const u = U.comp(data, { button: 'UIButton', text: 'UIText', image: 'UIImage', bar: 'UIBar', panel: 'UIPanel' }[kind]);
      const fill = opts.text || (t => t);
      const el = document.createElement(kind === 'button' ? 'button' : 'div');
      if (kind === 'text' || kind === 'button') {
        el.className = 'fz-ui ' + (kind === 'button' ? 'fz-btn' : '') + ' f-' + (u.font || 'bubbly') + (kind === 'text' && u.background ? ' bg' : '');
        el.textContent = fill(u.text); el.style.fontSize = (+u.fontSize || 24) + 'px'; el.style.color = u.color || '#fff';
        if (kind === 'button') el.style.background = u.background || '#ff4f5a';
        if (+u.width) { el.style.width = (+u.width) + 'px'; el.style.boxSizing = 'border-box'; }
      } else if (kind === 'image') {
        el.className = 'fz-ui fz-uiimg';
        const src = u.picture ? (String(u.picture).startsWith('builtin:') ? (Fizz.Library ? Fizz.Library.spriteURL(u.picture.slice(8)) : '') : ((Fizz.Assets.find(u.picture) || {}).data || '')) : '';
        Object.assign(el.style, { width: (+u.width || 120) + 'px', height: (+u.height || 120) + 'px', backgroundImage: src ? `url(${src})` : '', backgroundSize: u.fit === 'cover' ? 'cover' : u.fit === 'stretch' ? '100% 100%' : 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center', borderRadius: (+u.round || 0) + 'px', opacity: u.opacity === undefined ? 1 : +u.opacity });
        if (!src && opts.editor) { el.style.background = 'repeating-linear-gradient(45deg,#ffffff22 0 8px,#ffffff11 8px 16px)'; el.style.outline = '1px dashed #fff8'; el.textContent = '🖼'; el.style.display = 'grid'; el.style.placeItems = 'center'; el.style.fontSize = '28px'; }
      } else if (kind === 'bar') {
        el.className = 'fz-ui fz-uibar';
        Object.assign(el.style, { width: (+u.width || 220) + 'px', height: (+u.height || 22) + 'px', background: u.back || 'rgba(0,0,0,.45)', borderRadius: (+u.height || 22) / 2 + 'px', overflow: 'hidden', border: '2px solid rgba(255,255,255,.75)', boxSizing: 'border-box', textAlign: 'center' });
        const f = document.createElement('div'); f.className = 'fz-barfill'; Object.assign(f.style, { position: 'absolute', left: 0, top: 0, bottom: 0, width: '60%', background: u.color || '#7ed957', transition: 'width .15s' }); el.appendChild(f);
        const lb = document.createElement('div'); lb.className = 'fz-uitxt f-bubbly'; Object.assign(lb.style, { position: 'relative', fontSize: Math.max(10, (+u.height || 22) * 0.62) + 'px', lineHeight: ((+u.height || 22) - 4) + 'px', color: '#fff', fontFamily: '"Lilita One","Nunito",sans-serif', whiteSpace: 'nowrap' }); el.appendChild(lb);
        Runtime.fillBar(el, u, () => NaN);
      } else if (kind === 'panel') {
        el.className = 'fz-ui fz-uipanel';
        Object.assign(el.style, { width: (+u.width || 300) + 'px', height: (+u.height || 200) + 'px', background: u.color || '#140c14', opacity: u.opacity === undefined ? 0.8 : +u.opacity, borderRadius: (+u.round === 0 ? 0 : (+u.round || 18)) + 'px', border: u.border ? `3px solid ${u.border}` : 'none', boxSizing: 'border-box', pointerEvents: 'none' });
      }
      Runtime.placeUI(el, u);
      if (kind === 'bar' || kind === 'panel' || kind === 'image') el.style.textAlign = '';
      return el;
    }
    static fillBar(el, u, getVar) {
      let val = u.variable ? getVar(u.variable) : NaN; if (!Number.isFinite(val)) val = +u.value || 0;
      let max = Number.isFinite(+u.max) && String(u.max).trim() !== '' ? +u.max : getVar(String(u.max || '')); if (!Number.isFinite(max) || max <= 0) max = 100;
      const pct = Math.max(0, Math.min(1, val / max));
      const f = el.querySelector('.fz-barfill'); if (f) { f.style.width = (pct * 100).toFixed(1) + '%'; if (u.lowColor && pct < 0.3) f.style.background = u.lowColor; else f.style.background = u.color || '#7ed957'; }
      const lb = el.querySelector('.fz-uitxt'); if (lb) { const t = u.label === undefined ? '' : String(u.label).replace('{value}', Math.round(val)).replace('{max}', Math.round(max)); if (lb.textContent !== t) lb.textContent = t; }
    }
    static placeUI(el, u) {
      const a = u.anchor || 'top-left', ox = (+u.offsetX || 0) + 'px', oy = (+u.offsetY || 0) + 'px';
      const s = el.style; s.left = s.right = s.top = s.bottom = ''; let tx = '0', ty = '0';
      if (a.includes('left')) s.left = ox; else if (a.includes('right')) s.right = ox; else { s.left = `calc(50% + ${ox})`; tx = '-50%'; }
      if (a.startsWith('top')) s.top = oy; else if (a.startsWith('bottom')) s.bottom = oy; else { s.top = `calc(50% + ${oy})`; ty = '-50%'; }
      s.transform = `translate(${tx}, ${ty})`;
      s.textAlign = a.includes('left') ? 'left' : a.includes('right') ? 'right' : 'center';
    }
    say(o, text, secs) {
      let b = this.bubbles.get(o);
      if (text === null || text === undefined || text === '') { if (b) { b.el.remove(); this.bubbles.delete(o); } return; }
      if (!b) { const el = document.createElement('div'); el.className = 'fz-bubble'; this.overlay.appendChild(el); b = { el }; this.bubbles.set(o, b); }
      b.el.textContent = L.toText(text);
      b.until = this.time + (secs || Math.max(2.2, L.toText(text).length * 0.07));
    }
    showMessage(text, secs) {
      if (this.msgEl) this.msgEl.remove();
      const el = document.createElement('div'); el.className = 'fz-msg'; el.textContent = L.toText(text);
      this.overlay.appendChild(el); this.msgEl = el;
      clearTimeout(this.msgTimer);
      this.msgTimer = setTimeout(() => { if (this.msgEl === el) { el.remove(); this.msgEl = null; } }, (secs || 2.5) * 1000);
    }
    endGame(won, text) {
      if (this.ended) return;
      this.ended = true;
      if (this.kit) this.kit.ui.classList.add('fzk-cine');
      if (document.pointerLockElement) document.exitPointerLock();
      Fizz.Audio.play(won ? 'win' : 'lose');
      if (won) this.burst(this.player ? this.posOf(this.player) : new L.Vec(0, 2, 0), 'confetti');
      const wrap = document.createElement('div'); wrap.className = 'fz-end';
      const card = document.createElement('div'); card.className = 'fz-card ' + (won ? 'win' : 'lose');
      const h = document.createElement('h2'); h.textContent = won ? 'You win!' : 'Game over';
      const p = document.createElement('p'); p.textContent = text ? L.toText(text) : (won ? 'Nice one!' : 'Better luck next time.');
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Play again';
      b.addEventListener('click', ev => { ev.stopPropagation(); this.requestRestart(); });
      card.append(h, p, b);
      if (this.opts.isEditor) { const sm = document.createElement('small'); sm.textContent = 'Press Stop to go back to editing.'; card.appendChild(sm); }
      wrap.appendChild(card);
      wrap.addEventListener('pointerdown', ev => ev.stopPropagation());
      this.overlay.appendChild(wrap);
      if (this.opts.onEnd) this.opts.onEnd(won, text);
    }
    updateOverlay() {
      const THREE = this.THREE;
      this.updateLiveUI();
      const r = this.canvas.getBoundingClientRect(), W = r.width, H = r.height;
      const v = new THREE.Vector3();
      for (const [o, b] of this.bubbles) {
        if (o.destroyed || this.time > b.until || !o.visible) { b.el.remove(); this.bubbles.delete(o); continue; }
        o.node.getWorldPosition(v);
        const top = o.shapeInfo ? (o.isPlayer ? o.shapeInfo.half.y : o.aabb ? (o.aabb.max.y - o.center.y) : o.shapeInfo.half.y) : 0.6;
        v.y += top + 0.45;
        v.project(this.camera);
        if (v.z > 1 || v.z < -1) { b.el.style.display = 'none'; continue; }
        b.el.style.display = '';
        b.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      }
      const locked = document.pointerLockElement === this.canvas;
      const fp = this.player && this.player.ctrl && this.player.ctrl.view === 'first';
      const busy = this.kit && (this.kit.cine || this.kit.modal || this.kit.camHide || this.kit.driving || this.kit.chess);
      if (this.cross) this.cross.hidden = !(fp && (locked || this.lockFailed)) || this.ended || !!busy;
      if (this.hint) {
        let t = '';
        const touchUI = !!(this.kit && this.kit.ui && this.kit.ui.querySelector('[class*=joy],[class*=stick]'));
        if (touchUI) { this.hint.style.bottom = '190px'; this.hint.style.whiteSpace = 'normal'; this.hint.style.maxWidth = '86%'; this.hint.style.textAlign = 'center'; }
        if (this.player && !this.ended && !busy && touchUI) t = this.time < 6 ? 'Use the stick to move  ·  tap the buttons to jump and use things' : '';
        else if (this.player && !this.ended && !busy) {
          if (!this.wantsLock()) t = this.time < 6 && this.player.ctrl ? ({ topdown: 'WASD or arrow keys to move  ·  Space to jump', side: 'A/D to move  ·  Space or W to jump', fixedcam: 'WASD to move  ·  Space to jump' }[this.player.ctrl.view] || '') : '';
          else if (!locked && !this.lockFailed && this.lockSoon) t = 'Click again to keep playing';
          else if (!locked && !this.lockFailed && this.time > 3) t = 'Click the game to keep playing';
          else if (!locked && !this.lockFailed) t = 'Click the game to play  ·  WASD to move  ·  mouse to look  ·  Space to jump  ·  Shift to run';
          else if (this.lockFailed && this.time < 6) t = 'Drag with the mouse to look around  ·  WASD to move  ·  Space to jump';
          else if (locked && this.time < 4 && !this.lockHintDone) t = 'Press Esc to free your mouse';
        }
        if (locked && this.time >= 4) this.lockHintDone = true;
        this.hint.textContent = t; this.hint.style.opacity = t ? '1' : '0';
      }
    }

    /* ---------- particles ---------- */
    burst(pos, kind) {
      const THREE = this.THREE;
      const P = BURSTS[String(kind || 'sparkle').toLowerCase()] || BURSTS.sparkle;
      const n = P.count, posA = new Float32Array(n * 3), colA = new Float32Array(n * 3), vel = new Float32Array(n * 3);
      const col = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const sp = P.speed[0] + Math.random() * (P.speed[1] - P.speed[0]);
        const th = Math.random() * Math.PI * 2, phi = Math.acos(1 - Math.random() * Math.min(2, P.cone));
        vel[i * 3] = Math.sin(phi) * Math.cos(th) * sp; vel[i * 3 + 1] = Math.cos(phi) * sp; vel[i * 3 + 2] = Math.sin(phi) * Math.sin(th) * sp;
        col.set(P.colors[i % P.colors.length]);
        colA[i * 3] = col.r; colA[i * 3 + 1] = col.g; colA[i * 3 + 2] = col.b;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(posA, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
      const m = new THREE.PointsMaterial({ size: P.size, vertexColors: true, map: spriteTex(P.sprite), transparent: true, depthWrite: false, alphaTest: 0.02 });
      const pts = new THREE.Points(g, m);
      pts.position.set(pos.x, pos.y, pos.z); pts.frustumCulled = false;
      this.scene.add(pts);
      this.particles.push({ pts, vel, P, t: 0 });
    }
    updateParticles(dt) {
      if (!this.particles.length) return;
      for (const p of this.particles) {
        p.t += dt;
        const a = p.pts.geometry.attributes.position, arr = a.array, v = p.vel;
        const drag = Math.max(0, 1 - p.P.drag * dt);
        for (let i = 0; i < arr.length; i += 3) {
          v[i + 1] += p.P.gravity * dt;
          v[i] *= drag; v[i + 1] *= drag; v[i + 2] *= drag;
          arr[i] += v[i] * dt; arr[i + 1] += v[i + 1] * dt; arr[i + 2] += v[i + 2] * dt;
        }
        a.needsUpdate = true;
        const k = p.t / p.P.life;
        p.pts.material.opacity = Math.max(0, 1 - k * k);
        if (k >= 1) { this.scene.remove(p.pts); p.pts.geometry.dispose(); p.pts.material.dispose(); p.dead = true; }
      }
      this.particles = this.particles.filter(p => !p.dead);
    }

    /* ---------- objects: helpers used by commands ---------- */
    posOf(o) {
      if (o.isCamera) return new L.Vec(this.camera.position.x, this.camera.position.y, this.camera.position.z);
      const v = new this.THREE.Vector3();
      if (o.body && o.dynamic) { const p = o.body.interpolatedPosition; return new L.Vec(p.x, p.y, p.z); }
      o.node.getWorldPosition(v);
      return new L.Vec(v.x, v.y, v.z);
    }
    setWorldPos(o, v, keepVel) {
      const THREE = this.THREE;
      if (o.isCamera) { this.pcam.position.set(v.x, v.y, v.z); return; }
      const p = new THREE.Vector3(v.x, v.y, v.z);
      const par = o.node.parent;
      if (par && par !== this.scene) { par.updateWorldMatrix(true, false); par.worldToLocal(p); }
      o.node.position.copy(p);
      if (!o.node.matrixAutoUpdate) o.node.matrixAutoUpdate = true; // a frozen (still) object is moving after all
      o.node.updateMatrixWorld(true);
      if (o.body && o.dynamic) {
        const b = o.body;
        b.position.set(v.x, v.y, v.z); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position);
        if (!keepVel && o.isPlayer) { }
        b.wakeUp();
      }
      if (o.beh.float) o.beh.float.base = o.node.position.y - Math.sin(o.beh.float.t * Math.PI * o.beh.float.speed) * o.beh.float.h;
    }
    forwardOf(o) {
      const THREE = this.THREE;
      if (o.isCamera) { const d = new THREE.Vector3(); this.camera.getWorldDirection(d); return new L.Vec(d.x, d.y, d.z); }
      if (o.isPlayer && o.ctrl) { const c = o.ctrl; return o.ctrl.view === 'first' ? new L.Vec(-Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), -Math.cos(c.yaw) * Math.cos(c.pitch)) : (() => { const q = new THREE.Quaternion(); o.node.getWorldQuaternion(q); const d = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return new L.Vec(d.x, d.y, d.z); })(); }
      const q = new THREE.Quaternion(); o.node.getWorldQuaternion(q);
      const d = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize();
      return new L.Vec(d.x, d.y, d.z);
    }
    rightOf(o) { const f = this.forwardOf(o); const v = new L.Vec(-f.z, 0, f.x); return v.length > 1e-6 ? v.normalized() : new L.Vec(1, 0, 0); }
    syncBodyRotation(o) { if (o.body && o.dynamic && !o.isPlayer) { const q = new this.THREE.Quaternion(); o.node.getWorldQuaternion(q); o.body.quaternion.set(q.x, q.y, q.z, q.w); o.body.interpolatedQuaternion.copy(o.body.quaternion); o.body.previousQuaternion.copy(o.body.quaternion); o.body.wakeUp(); } }
    faceTo(o, pos, upright) {
      const THREE = this.THREE;
      if (o.isPlayer && o.ctrl) { const p = this.posOf(o); o.ctrl.yaw = Math.atan2(-(pos.x - p.x), -(pos.z - p.z)); return; }
      if (upright) { const p = this.posOf(o); if (Math.abs(pos.x - p.x) + Math.abs(pos.z - p.z) < 1e-6) return; this.setYaw(o, Math.atan2(pos.x - p.x, pos.z - p.z)); return; }
      o.node.lookAt(new THREE.Vector3(pos.x, pos.y, pos.z));
      this.syncBodyRotation(o);
    }
    setColor(o, color) {
      const c = L.toText(color);
      if (!o.mr) return;
      o.mr.color = c;
      const m = o.node.userData.mesh;
      if (!m) return;
      if (o.mr.shape === 'model') { Fizz.Build.rebuildVisual(o.node, o.data, {}); this.reapplyLayer(o); return; }
      if (m.material) {
        if (o.mr.pattern && o.mr.pattern !== 'none') { m.material.map = Fizz.Patterns.get(o.mr.pattern, c); m.material.needsUpdate = true; }
        else m.material.color.set(c);
        if (m.material.emissive && o.mr.style === 'glow') m.material.emissive.set(c);
      }
    }
    reapplyLayer(o) { if (o.isPlayer && o.ctrl && o.ctrl.view === 'first') o.node.traverse(c => { if (c.isMesh) c.layers.set(1); }); }
    setOpacity(o, a) { o.opacity = U.clamp(+a, 0, 1); const m = o.node.userData.mesh; if (m) Fizz.Build.setOpacityDeep(m, o.opacity); }
    setVisible(o, v) {
      o.visibleFlag = !!v;
      this.applyVisibility(o);
      if (o.visible && !o.started) this.startObject(o);
    }
    applyVisibility(o) {
      const vis = o.visible;
      o.node.visible = o.visibleFlag;
      if (o.body) {
        if (vis && !o.bodyInWorld) {
          const THREE = this.THREE, p = new THREE.Vector3(), q = new THREE.Quaternion();
          this.scene.updateMatrixWorld(); o.node.getWorldPosition(p); o.node.getWorldQuaternion(q);
          o.body.position.set(p.x, p.y, p.z); o.body.previousPosition.copy(o.body.position); o.body.interpolatedPosition.copy(o.body.position);
          if (!o.isPlayer) o.body.quaternion.set(q.x, q.y, q.z, q.w);
          o.lastMatrix = o.node.matrixWorld.clone();
          this.world.addBody(o.body); o.bodyInWorld = true;
        } else if (!vis && o.bodyInWorld) { this.world.removeBody(o.body); o.bodyInWorld = false; }
      }
      if (o.uiEl) o.uiEl.style.display = vis ? '' : 'none';
      if (!vis) o.touching = new Set();
      for (const c of o.children) this.applyVisibility(c);
    }
    destroyObj(o) {
      if (!o || o.destroyed || o.isCamera) return;
      if (o.pooled && this.pools) { const pl = this.pools.get(String(o.cloneOf || o.data._cloneOf || o.name).toLowerCase()); if (pl && !(o.parent && o.parent.pooled)) { this.parkObj(o); pl.free.push(o); return; } }
      for (const c of o.children.slice()) this.destroyObj(c);
      o.destroyed = true;
      for (const inst of o.scripts) this.vm.removeInstance(inst);
      if (o.body && o.bodyInWorld) this.world.removeBody(o.body);
      o.bodyInWorld = false;
      if (o.node.parent) o.node.parent.remove(o.node);
      if (o.uiEl) o.uiEl.remove();
      const b = this.bubbles.get(o); if (b) { b.el.remove(); this.bubbles.delete(o); }
      if (o.parent) o.parent.children = o.parent.children.filter(c => c !== o);
      if (o === this.player) this.player = null;
      if (o.mixer) this.mixers = this.mixers.filter(m => m !== o.mixer);
      this.tweens = this.tweens.filter(t => t.o !== o);
    }
    spawn(name, pos, nodeForErr) {
      const pl = this.pools && this.pools.get(String(name).toLowerCase());
      if (pl && pl.free.length && !this._poolFill) { const o = pl.free.pop(); if (!pos) { const tpl = this.objects.find(x => x.data && L.sameText(x.data.name, pl.name) && !x.pooled); if (tpl) pos = this.posOf(tpl); } return this.unparkObj(o, pos); }
      const sd = this.sceneData;
      let src = (sd.objects || []).find(d => L.sameText(d.name, name)) || (sd.objects || []).find(d => L.sameText(baseName(d.name), name));
      let pool = sd.objects || [];
      if (!src) {
        const pf = (this.project.prefabs || []).find(p => L.sameText(p.name, name));
        if (pf && pf.objects && pf.objects.length) { pool = pf.objects; src = pf.objects.find(o => !o.parent || !pf.objects.some(x => x.id === o.parent)) || pf.objects[0]; }
      }
      if (!src) {
        const names = (sd.objects || []).map(d => d.name).concat((this.project.prefabs || []).map(p => p.name));
        const s = L.suggest(String(name), names);
        throw new L.FizzError(`There is nothing called "${name}" to spawn.`, nodeForErr && nodeForErr.line, nodeForErr && nodeForErr.col, s ? `Did you mean "${s}"?` : 'Make an object with that name first. It can be hidden (untick it in the Inspector) so only the copies show up.');
      }
      const list = [src];
      for (let i = 0; i < list.length; i++) for (const d of pool) if (d.parent === list[i].id) list.push(d);
      const ids = new Map(list.map(d => [d.id, U.id('o')]));
      const copies = list.map(d => {
        const c = U.clone(d); c.id = ids.get(d.id); c.parent = d === src ? null : ids.get(d.parent);
        if (d === src) c.active = true;
        return c;
      });
      if (!pos) {
        // keep the template's world position
        const tpl = this.objects.find(o => o.id === src.id);
        if (tpl) pos = this.posOf(tpl);
      }
      copies[0]._cloneOf = src.name; // marked before its scripts start, so `when start` already sees me.isClone
      const made = this.instantiate(copies, pos, false);
      if (made[0]) made[0].cloneOf = src.name;
      return made[0];
    }
    /** spawned copies that are still around (of one thing, or of everything) */
    clonesOf(name) { return this.objects.filter(o => { const c = !o.destroyed && (o.cloneOf || (o.data && o.data._cloneOf)); return c && (name === undefined || name === null || L.sameText(c, name) || L.sameText(baseName(c), name)); }); }
    findByName(name, identOnly) {
      const n = String(name);
      let hit = null;
      for (const o of this.objects) if (!o.destroyed && o.name === n) { if (o.visible) return o; hit = hit || o; }
      if (hit) return hit;
      const low = n.toLowerCase(), squash = s => s.toLowerCase().replace(/\s+/g, '');
      for (const o of this.objects) if (!o.destroyed && (o.name.toLowerCase() === low || squash(o.name) === squash(n))) { if (o.visible) return o; hit = hit || o; }
      if (hit) return hit;
      if (identOnly) return null;
      for (const o of this.objects) if (!o.destroyed && o.visible && matches(o, n)) return o;
      return null;
    }
    findAll(f) { return this.objects.filter(o => !o.destroyed && o.visible && matches(o, f)); }
    requestRestart(transition) { if (!this.pendingLoad) this.pendingLoad = { sceneId: this.sceneId, keep: false, transition: transition || 'fade' }; }
    requestLoad(name, node, transition) {
      const sc = this.project.scenes.find(s => L.sameText(s.name, name));
      if (!sc) { const sg = L.suggest(String(name), this.project.scenes.map(s => s.name)); throw new L.FizzError(`There is no scene called "${name}".`, node && node.line, node && node.col, sg ? `Did you mean "${sg}"?` : 'Scenes are listed in the Project panel.'); }
      this.pendingLoad = { sceneId: sc.id, keep: true, transition: transition || null };
    }
    doPendingLoad() {
      const pl = this.pendingLoad; this.pendingLoad = null;
      const g = pl.keep ? this.vm.globals : null;
      this.teardown();
      this.sceneId = pl.sceneId;
      this.buildWorld(g);
      this.start();
      if (this.opts.onReload) this.opts.onReload(this.sceneId);
    }
    playAnimation(o, name, quiet) {
      const THREE = this.THREE;
      let mesh = o.node.userData.mesh;
      const clips = mesh && mesh.animations;
      if (!clips || !clips.length) { if (!quiet) throw new L.FizzError(`"${o.name}" has no animations.`, 0, 0, 'Only imported 3D models with animations can use playAnimation.'); return; }
      const want = String(name).toLowerCase();
      const clip = clips.find(c => c.name.toLowerCase() === want) || clips.find(c => c.name.toLowerCase().includes(want));
      if (!clip) { if (!quiet) throw new L.FizzError(`"${o.name}" has no animation called "${name}".`, 0, 0, 'It has: ' + clips.map(c => c.name).join(', ')); return; }
      if (!o.mixer) { o.mixer = new THREE.AnimationMixer(mesh); this.mixers.push(o.mixer); }
      const act = o.mixer.clipAction(clip);
      if (o.action && o.action !== act) o.action.fadeOut(0.25);
      act.reset().fadeIn(0.25).play();
      o.action = act;
    }
    makeCameraObj() {
      return { __fizzObj: true, isCamera: true, name: 'camera', tag: '', scripts: [], destroyed: false, beh: {}, children: [] };
    }

    /* ---------- the bridge between Fizz code and the game ---------- */
    makeEnv() {
      const rt = this;
      return {
        commands: this.commands,
        scriptsOf: o => o.scripts || [],
        findByName: (n, ident) => rt.findByName(n, ident),
        objectNames: () => rt.objects.filter(o => !o.destroyed).map(o => o.name),
        matches,
        reportError: (e, inst) => rt.reportError(e, inst),
        loadSaved: name => { const st = rt.savedStore(); return Object.prototype.hasOwnProperty.call(st, name) ? st[name] : undefined; },
        onExpect: (ok, msg, line, inst) => { rt.expects = rt.expects || { pass: 0, fail: 0, seen: new Set() }; const key = (inst && inst.scriptId) + ':' + line; if (ok) { rt.expects.pass++; if (!rt.expects.seen.has(key)) { rt.expects.seen.add(key); rt.log('✅ Expect passed: ' + msg + ' (line ' + line + ')', 'tip', inst); } } else { rt.expects.fail++; rt.log('❌ Expect FAILED: ' + msg + ' (line ' + line + ')', 'error', inst); } },
        onBreak: info => { rt.paused = true; rt.dbgPaused = info; if (Fizz.onDebugBreak) Fizz.onDebugBreak(rt, info); },
        builtinValue(n) {
          switch (n) {
            case 'delta': case 'deltaTime': case 'dt': return rt.dt;
            case 'time': return rt.time;
            case 'player': return rt.player || null;
            case 'camera': return rt.cameraObj;
            case 'mouseX': return rt.mouse.x;
            case 'mouseY': return rt.mouse.y;
            case 'fps': return Math.round(1 / Math.max(rt.dt, 1e-3));
            default: return NF;
          }
        },
        getMember: (o, name) => rt.getMember(o, name),
        setMember: (o, name, v, ctx, node) => rt.setMember(o, name, v, node),
        memberNames: () => ['name', 'tag', 'position', 'x', 'y', 'z', 'rotation', 'scale', 'color', 'opacity', 'visible', 'velocity', 'forward', 'right', 'grounded', 'text', 'walkSpeed', 'runSpeed', 'jumpHeight', 'canMove', 'crawling', 'hiding', 'driving', 'health']
      };
    }
    getMember(o, name) {
      const n = name.toLowerCase();
      if (o.isCamera) {
        if (n === 'position') return this.posOf(o);
        if (n === 'forward') return this.forwardOf(o);
        if (n === 'x' || n === 'y' || n === 'z') return this.camera.position[n];
        if (n === 'name') return 'camera';
        if (n === 'fov') return this.pcam.fov;
        return NF;
      }
      switch (n) {
        case 'name': return o.name;
        case 'tag': return o.tag;
        case 'position': return this.posOf(o);
        case 'x': case 'y': case 'z': return this.posOf(o)[n];
        case 'rotation': { const e = o.node.rotation; return new L.Vec(e.x * R2D, e.y * R2D, e.z * R2D); }
        case 'scale': case 'size': return new L.Vec(o.node.scale.x, o.node.scale.y, o.node.scale.z);
        case 'color': case 'colour': return o.mr ? o.mr.color : (o.ui ? o.ui.color : '#ffffff');
        case 'opacity': return o.opacity;
        case 'visible': case 'active': return o.visibleFlag;
        case 'velocity': return o.body ? new L.Vec(o.body.velocity.x, o.body.velocity.y, o.body.velocity.z) : new L.Vec(0, 0, 0);
        case 'forward': return this.forwardOf(o);
        case 'right': return this.rightOf(o);
        case 'up': return new L.Vec(0, 1, 0);
        case 'grounded': case 'onground':
          if (o.ctrl) return o.ctrl.grounded;
          return this.isGrounded(o);
        case 'crawling': return o.ctrl ? o.ctrl.crawling : false;
        case 'hiding': return !!(o.isPlayer && this.kit && this.kit.hiding);
        case 'driving': return !!(o.isPlayer && this.kit && this.kit.driving);
        case 'health': case 'hp': return Fizz.Kit ? Fizz.Kit.hp(this, o) : NF;
        case 'text': return o.ui ? o.ui.text : NF;
        case 'walkspeed': return o.ctrl ? o.ctrl.walkSpeed : NF;
        case 'runspeed': return o.ctrl ? o.ctrl.runSpeed : NF;
        case 'jumpheight': return o.ctrl ? o.ctrl.jumpHeight : NF;
        case 'canmove': return o.ctrl ? o.ctrl.canMove : NF;
        case 'isclone': return !!(o.cloneOf || (o.data && o.data._cloneOf));
        case 'climbslopes': case 'climbs': return !!o.climb;
        case 'climbsteep': return !!o.climbSteep;
        case 'speed': return o.beh.chase ? o.beh.chase.speed : (o.ctrl ? o.ctrl.walkSpeed : NF);
        case 'mass': return o.body ? o.body.mass : 0;
        default: if (o.objVars && o.objVars.has(n)) return o.objVars.get(n).v; return NF;
      }
    }
    isGrounded(o) {
      if (!o.body || !o.shapeInfo) return false;
      const CANNON = this.CANNON, p = o.body.position, hh = (o.shapeInfo.kind === 'sphere' ? o.shapeInfo.radius : o.shapeInfo.half.y);
      const res = new CANNON.RaycastResult();
      this.world.raycastClosest(new CANNON.Vec3(p.x, p.y - hh + 0.05, p.z), new CANNON.Vec3(p.x, p.y - hh - 0.15, p.z), { skipBackfaces: true }, res);
      return res.hasHit && res.body !== o.body;
    }
    needVec(v, what, node) {
      if (v instanceof L.Vec) return v;
      if (L.isObj(v)) return this.posOf(v);
      if (typeof v === 'number') return new L.Vec(v, v, v);
      throw new L.FizzError(`${what} needs a position like (0, 5, 0), but got ${L.typeName(v)}.`, node && node.line, node && node.col);
    }
    setMember(o, name, v, node) {
      const n = name.toLowerCase();
      const num = (what) => L.argNum([v], 0, name, what, node);
      if (o.isCamera) {
        if (n === 'position') { this.setWorldPos(o, this.needVec(v, 'camera.position', node)); return true; }
        if (n === 'fov') { this.pcam.fov = num('a number'); return true; }
        return false;
      }
      switch (n) {
        case 'position': {
          if (typeof v === 'number') throw new L.FizzError('position needs three numbers, like (0, 5, 0).', node && node.line, node && node.col, 'To change just the height, write position.y = 5');
          this.setWorldPos(o, this.needVec(v, 'position', node)); return true;
        }
        case 'x': case 'y': case 'z': { const p = this.posOf(o); p[n] = num('a number'); this.setWorldPos(o, p); return true; }
        case 'rotation': {
          const r = this.needVec(v, 'rotation', node);
          o.node.rotation.set(r.x * D2R, r.y * D2R, r.z * D2R, 'YXZ');
          if (o.isPlayer && o.ctrl) o.ctrl.yaw = r.y * D2R + Math.PI;
          this.syncBodyRotation(o); return true;
        }
        case 'scale': case 'size': { const s = this.needVec(v, 'scale', node); o.node.scale.set(s.x, s.y, s.z); if (o.dynamic || o.isTrigger) o.needsShape = true; return true; }
        case 'color': case 'colour': if (o.ui && o.uiEl) { o.ui.color = L.toText(v); o.uiEl.style.color = o.ui.color; } else this.setColor(o, v); return true;
        case 'opacity': this.setOpacity(o, num('a number from 0 to 1')); return true;
        case 'visible': case 'active': this.setVisible(o, L.truthy(v)); return true;
        case 'velocity': {
          const vv = this.needVec(v, 'velocity', node);
          if (!o.body || !o.dynamic) throw new L.FizzError(`"${o.name}" needs a Rigidbody before it can have a velocity.`, node && node.line, node && node.col, 'Select it, click Add Component, and pick Rigidbody.');
          o.body.velocity.set(vv.x, vv.y, vv.z); o.body.wakeUp(); return true;
        }
        case 'name': o.name = L.toText(v); o.node.name = o.name; return true;
        case 'tag': o.tag = L.toText(v); return true;
        case 'text':
          if (!o.ui) throw new L.FizzError(`"${o.name}" isn't a UI Text or UI Button, so it has no text.`, node && node.line, node && node.col, 'Add a UI Text from the + menu.');
          o.ui.text = L.toText(v); if (o.uiEl) { const tn = o.uiEl.querySelector('.fz-uitxt') || o.uiEl; tn.textContent = this.uiFill(o.ui.text); } return true;
        case 'value': if (o.uiBar) { o.uiBar.value = num('a number'); if (o.uiEl) Runtime.fillBar(o.uiEl, o.uiBar, n => { const g = this.vm && this.vm.globals; return g && g.has(n) ? +g.get(n) : NaN; }); return true; } return false;
        case 'max': if (o.uiBar) { o.uiBar.max = num('a number'); return true; } return false;
        case 'climbslopes': case 'climbs': o.climb = L.truthy(v); return true;
        case 'climbsteep': o.climbSteep = L.truthy(v); return true;
        case 'walkspeed': if (!o.ctrl) return false; o.ctrl.walkSpeed = num('a number'); return true;
        case 'runspeed': if (!o.ctrl) return false; o.ctrl.runSpeed = num('a number'); return true;
        case 'jumpheight': if (!o.ctrl) return false; o.ctrl.jumpHeight = num('a number'); return true;
        case 'canmove': if (!o.ctrl) return false; o.ctrl.canMove = L.truthy(v); return true;
        case 'speed': if (o.beh.chase) { o.beh.chase.speed = num('a number'); return true; } if (o.ctrl) { o.ctrl.walkSpeed = num('a number'); return true; } return false;
        case 'crawling': if (!o.ctrl) return false; this.setCrawl(o, L.truthy(v)); return true;
        default: if (o.objVars && o.objVars.has(n)) { o.objVars.get(n).v = v; return true; } return false;
      }
    }

    teardown() {
      if (Fizz.Kit && this.kit) { Fizz.Kit.dispose(this); if (this.kit.flash) { this.scene.remove(this.kit.flash); this.scene.remove(this.kit.flash.target); } this.kit = null; }
      if (document.pointerLockElement === this.canvas && this.pendingLoad) { /* keep the lock across scenes */ }
      if (this.vm) this.vm.stop();
      if (this.scene) this.scene.traverse(o => { if (o.isMesh || o.isPoints) { const mats = Array.isArray(o.material) ? o.material : [o.material]; mats.forEach(m => m && m.userData && m.userData.fizzOwned && m.dispose()); } if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); });
      clearTimeout(this.msgTimer); this.msgEl = null;
      this.overlay.innerHTML = '';
      this.world = null; this.objects = []; this.particles = []; this.tweens = []; this.mixers = [];
      Fizz.Audio.stopMusic();
    }
    dispose() {
      try { this.saveSaved(true); } catch (e) { /* nothing to save */ }
      this.teardown();
      if (this.k6p && Fizz.Kit6 && Fizz.Kit6.shutdown) { try { Fizz.Kit6.shutdown(this); } catch (e) { /* */ } }
      if (this.net) { try { this.net.close(); } catch (e) { /* */ } this.net = null; }
      if (this.transEl) { this.transEl.remove(); this.transEl = null; }
      for (const [t, type, fn, o] of this.listeners) t.removeEventListener(type, fn, o);
      this.listeners = [];
      if (document.pointerLockElement === this.canvas) document.exitPointerLock();
      this.overlay.remove();
    }
  }

  /* ======================================================================
   * Commands — every world command in Fizz. `t` is the object it acts on.
   * ====================================================================== */
  function makeCommands(rt) {
    const cmds = Object.create(null);
    const def = (names, fn, extra) => { const list = names.split(','); for (const n of list) cmds[n.trim().toLowerCase()] = Object.assign({ name: list[0].trim(), fn }, extra || {}); };
    const num = (a, i, c, w, n, d) => L.argNum(a, i, c, w, n, d);
    const E = (msg, n, hint) => new L.FizzError(msg, n && n.line, n && n.col, hint);
    const posArg = (a, i, c, n, defZero) => {
      const x = a[i];
      if (x instanceof L.Vec) return { v: x, next: i + 1 };
      if (L.isObj(x)) return { v: rt.posOf(x), next: i + 1 };
      if (typeof x === 'number') return { v: new L.Vec(x, num(a, i + 1, c, 'a y number', n, defZero ? 0 : undefined), num(a, i + 2, c, 'a z number', n, defZero ? 0 : undefined)), next: i + 3 };
      if (x === null || x === undefined) throw E(`\`${c}\` needs a position like (0, 5, 0) or an object.`, n, L.isObj(x) ? '' : 'Example: ' + c + ' (0, 5, 0)');
      throw E(`\`${c}\` needs a position like (0, 5, 0) or an object, but got ${L.typeName(x)}.`, n);
    };
    const needBody = (t, c, n) => { if (!t.body || !t.dynamic) throw E(`\`${c}\` needs physics, but "${t.name}" has no Rigidbody.`, n, 'Select it, click Add Component, and pick Rigidbody.'); };
    const notCam = (t, c, n) => { if (t.isCamera) throw E(`The camera can't ${c}.`, n); };
    const wait = (secs) => new L.WaitRequest('time', { seconds: secs });

    // movement
    def('move', (ctx, t, a, n) => { notCam(t, 'move', n); const { v } = posArg(a, 0, 'move', n, true); const p = rt.posOf(t); rt.setWorldPos(t, p.add(v)); });
    const along = (sign, which) => (ctx, t, a, n) => {
      notCam(t, 'move', n);
      const d = num(a, 0, which, 'a distance', n) * sign;
      const dir = which.includes('Up') || which.includes('Down') ? new L.Vec(0, 1, 0) : which.includes('Right') || which.includes('Left') ? rt.rightOf(t) : (() => { const f = rt.forwardOf(t); return t.isPlayer ? new L.Vec(f.x, 0, f.z).normalized() : f; })();
      rt.setWorldPos(t, rt.posOf(t).add(dir.mul(d)));
    };
    def('moveForward', along(1, 'moveForward')); def('moveBack,moveBackward,moveBackwards', along(-1, 'moveBack'));
    def('moveRight', along(1, 'moveRight')); def('moveLeft', along(-1, 'moveLeft'));
    def('moveUp', along(1, 'moveUp')); def('moveDown', along(-1, 'moveDown'));
    def('turn,turnRight', (ctx, t, a, n) => {
      notCam(t, 'turn', n);
      const d = num(a, 0, 'turn', 'some degrees', n);
      if (t.isPlayer && t.ctrl) { t.ctrl.yaw -= d * D2R; return; }
      t.node.rotation.y -= d * D2R; rt.syncBodyRotation(t);
    });
    def('turnLeft', (ctx, t, a, n) => { const d = num(a, 0, 'turnLeft', 'some degrees', n); if (t.isPlayer && t.ctrl) { t.ctrl.yaw += d * D2R; return; } t.node.rotation.y += d * D2R; rt.syncBodyRotation(t); });
    def('face,faceTowards,turnTo', (ctx, t, a, n) => { notCam(t, 'face', n); rt.faceTo(t, posArg(a, 0, 'face', n).v, true); });
    def('lookAt,pointAt', (ctx, t, a, n) => {
      const p = posArg(a, 0, 'lookAt', n).v;
      if (t.isCamera) { rt.camera.lookAt(p.x, p.y, p.z); return; }
      rt.faceTo(t, p, false);
    });
    def('goTo,teleport,goto', (ctx, t, a, n) => {
      const { v } = posArg(a, 0, 'goTo', n);
      rt.setWorldPos(t, v);
      if (t.body && t.dynamic) { t.body.velocity.set(0, 0, 0); t.body.angularVelocity.set(0, 0, 0); }
    });
    def('glideTo,slideTo', (ctx, t, a, n) => {
      notCam(t, 'glide', n);
      const { v, next } = posArg(a, 0, 'glideTo', n);
      const secs = num(a, next, 'glideTo', 'a number of seconds', n, 1);
      const tw = rt.addTween(t, 'pos', v, secs);
      if (t.dynamic) t.body.velocity.set(0, 0, 0);
      return new L.WaitRequest('until', { done: () => tw.done });
    });
    def('glideBy', (ctx, t, a, n) => {
      const { v, next } = posArg(a, 0, 'glideBy', n, true);
      const secs = num(a, next, 'glideBy', 'a number of seconds', n, 1);
      const tw = rt.addTween(t, 'pos', rt.posOf(t).add(v), secs);
      return new L.WaitRequest('until', { done: () => tw.done });
    });
    def('chase,follow', (ctx, t, a, n) => {
      notCam(t, 'chase', n);
      if (a[0] === null || a[0] === undefined) { delete t.beh.chase; return; }
      const target = L.isObj(a[0]) ? a[0] : posArg(a, 0, 'chase', n).v;
      const speed = num(a, L.isObj(a[0]) || a[0] instanceof L.Vec ? 1 : 3, 'chase', 'a speed', n, 3);
      if (target === t) throw E('Something can\'t chase itself.', n);
      t.beh.chase = { target, speed };
      delete t.beh.wander;
    });
    def('stopChasing,stopFollowing', (ctx, t) => { delete t.beh.chase; if (t.dynamic) { t.body.velocity.x = 0; t.body.velocity.z = 0; } });
    def('wander', (ctx, t, a, n) => {
      notCam(t, 'wander', n);
      const speed = num(a, 0, 'wander', 'a speed', n, 1.5);
      const radius = num(a, 1, 'wander', 'a distance', n, 12);
      if (speed <= 0) { delete t.beh.wander; return; }
      t.beh.wander = { speed, t: 0, a: Math.random() * Math.PI * 2, home: rt.posOf(t), radius };
      delete t.beh.chase;
    });
    def('spin,rotate', (ctx, t, a, n) => {
      notCam(t, 'spin', n);
      const s = num(a, 0, 'spin', 'a speed in degrees per second', n, 90);
      const ax = a[1] !== undefined ? L.toText(a[1]).toLowerCase() : 'y';
      if (!s) { delete t.beh.spin; if (t.dynamic) t.body.angularVelocity.set(0, 0, 0); return; }
      t.beh.spin = { speed: -s, axis: ['x', 'y', 'z'].includes(ax) ? ax : 'y' };
    });
    def('float,bob', (ctx, t, a, n) => {
      notCam(t, 'float', n);
      const h = num(a, 0, 'float', 'a height', n, 0.3);
      const speed = num(a, 1, 'float', 'a speed', n, 1);
      if (!h) { if (t.beh.float) { t.node.position.y = t.beh.float.base; delete t.beh.float; } return; }
      t.beh.float = { h, speed, t: 0, base: t.beh.float ? t.beh.float.base : t.node.position.y };
    });
    def('stopMoving,stop,freeze', (ctx, t) => {
      t.beh = {};
      if (t.body && t.dynamic) { t.body.velocity.set(0, 0, 0); t.body.angularVelocity.set(0, 0, 0); }
      rt.tweens = rt.tweens.filter(tw => tw.o !== t);
    });
    // physics
    def('push,addForce', (ctx, t, a, n) => { needBody(t, 'push', n); const { v } = posArg(a, 0, 'push', n, true); const b = t.body.velocity; b.set(b.x + v.x, b.y + v.y, b.z + v.z); t.body.wakeUp(); });
    def('pushForward', (ctx, t, a, n) => { needBody(t, 'pushForward', n); const s = num(a, 0, 'pushForward', 'a strength', n); const f = rt.forwardOf(t).mul(s); const b = t.body.velocity; b.set(b.x + f.x, b.y + f.y, b.z + f.z); t.body.wakeUp(); });
    def('jump', (ctx, t, a, n) => {
      notCam(t, 'jump', n);
      const g = Math.abs(rt.world.gravity.y) || 18;
      if (t.isPlayer && t.ctrl) {
        const h = num(a, 0, 'jump', 'a height', n, t.ctrl.jumpHeight);
        if (t.ctrl.grounded || rt.time - t.ctrl.lastGrounded < 0.12) { t.body.velocity.y = Math.sqrt(2 * g * Math.max(0.05, h)); t.ctrl.jumping = true; t.ctrl.jumpCut = true; t.ctrl.lastGrounded = -1; }
        return;
      }
      const h = num(a, 0, 'jump', 'a height', n, 1.5);
      if (t.dynamic) { if (rt.isGrounded(t)) { t.body.velocity.y = Math.sqrt(2 * g * Math.max(0.05, h)); t.body.wakeUp(); } return; }
      if (!rt.tweens.some(tw => tw.o === t && tw.kind === 'hop')) rt.addTween(t, 'hop', h, 0.45);
    });
    def('setGravity', (ctx, t, a, n) => { rt.world.gravity.y = num(a, 0, 'setGravity', 'a number (normal is -18)', n); rt.world.frictionGravity.set(0, Math.max(0.5, Math.abs(rt.world.gravity.y)) / (rt.physHz || 60), 0); for (const o of rt.dynamics) if (o.body) o.body.wakeUp(); }, { global: true });
    // looks
    def('setColor,setColour,color,colour', (ctx, t, a, n) => { notCam(t, 'change color', n); rt.setMember(t, 'color', L.argText(a, 0, 'setColor', 'a color, like "red"', n), n); });
    def('show', (ctx, t) => { if (!t.isCamera) rt.setVisible(t, true); });
    def('hide', (ctx, t) => { if (!t.isCamera) rt.setVisible(t, false); });
    def('say,think', (ctx, t, a, n) => {
      notCam(t, 'talk', n);
      const text = a.length ? a[0] : '';
      const secs = a[1] !== undefined ? num(a, 1, 'say', 'a number of seconds', n) : 0;
      rt.say(t, text === null ? '' : L.toText(text), secs);
      if (secs > 0) return wait(secs);
    });
    def('growTo,scaleTo,resize', (ctx, t, a, n) => {
      notCam(t, 'grow', n);
      const s = a[0] instanceof L.Vec ? a[0] : (() => { const k = num(a, 0, 'growTo', 'a size', n); return new L.Vec(k, k, k); })();
      const secs = num(a, 1, 'growTo', 'a number of seconds', n, 0.5);
      const tw = rt.addTween(t, 'scale', s, secs);
      return new L.WaitRequest('until', { done: () => tw.done });
    });
    def('fadeTo', (ctx, t, a, n) => {
      notCam(t, 'fade', n);
      const to = U.clamp(num(a, 0, 'fadeTo', 'an amount from 0 to 1', n), 0, 1);
      const tw = rt.addTween(t, 'opacity', to, num(a, 1, 'fadeTo', 'a number of seconds', n, 0.5));
      return new L.WaitRequest('until', { done: () => tw.done });
    });
    def('burst,effect,particles', (ctx, t, a, n) => {
      const kind = L.argText(a, 0, 'burst', 'an effect name', n, 'sparkle').toLowerCase();
      if (!BURSTS[kind]) { const s = L.suggest(kind, Object.keys(BURSTS)); throw E(`There's no effect called "${kind}".`, n, (s ? `Did you mean "${s}"? ` : '') + 'Effects: ' + Object.keys(BURSTS).join(', ')); }
      rt.burst(a[1] !== undefined ? posArg(a, 1, 'burst', n).v : rt.posOf(t), kind);
    });
    def('playAnimation,animate', (ctx, t, a, n) => { notCam(t, 'animate', n); try { rt.playAnimation(t, L.argText(a, 0, 'playAnimation', 'an animation name', n)); } catch (e) { if (e.fizz) { e.line = n.line; e.col = n.col; } throw e; } });
    def('setSky', (ctx, t, a, n) => {
      const s = L.argText(a, 0, 'setSky', 'a sky style', n).toLowerCase();
      if (Fizz.Sky.presets[s]) rt.settings.sky = s; else { rt.settings.sky = 'color'; rt.settings.skyColor = s; }
      Fizz.Sky.apply(rt.sky, rt.scene, rt.settings, rt.hemi);
    }, { global: true });
    // objects
    def('spawn,clone,create', (ctx, t, a, n) => {
      const what = a[0];
      const name = L.isObj(what) ? what.name : L.argText(a, 0, 'spawn', 'the name of something to copy', n);
      const pos = a.length > 1 ? posArg(a, 1, 'spawn', n).v : null;
      return rt.spawn(name, pos, n);
    }, { global: true });
    def('destroy,remove,delete', (ctx, t, a, n) => {
      let target = a.length ? a[0] : t;
      if (typeof target === 'string') target = rt.findByName(target) || rt.findAll(target)[0] || null;
      if (target === null || target === undefined) return;
      if (!L.isObj(target)) throw E('`destroy` needs an object.', n, 'Example: destroy other');
      rt.destroyObj(target);
    });
    def('destroyClones,removeClones,deleteClones', (ctx, t, a) => { const w = a.length ? (L.isObj(a[0]) ? (a[0].cloneOf || a[0].name) : L.toText(a[0])) : null; const list = rt.clonesOf(w); for (const o of list) rt.destroyObj(o); return list.length; }, { global: true });
    def('countClones,clonesOf', (ctx, t, a) => rt.clonesOf(a.length ? (L.isObj(a[0]) ? (a[0].cloneOf || a[0].name) : L.toText(a[0])) : null).length, { global: true });
    def('find', (ctx, t, a, n) => rt.findByName(L.argText(a, 0, 'find', 'a name in quotes', n)), { global: true });
    def('findAll', (ctx, t, a, n) => rt.findAll(L.argText(a, 0, 'findAll', 'a name or tag in quotes', n)), { global: true });
    def('count', (ctx, t, a, n) => rt.findAll(L.argText(a, 0, 'count', 'a name or tag in quotes', n)).length, { global: true });
    def('closest,nearest', (ctx, t, a, n) => {
      const list = rt.findAll(L.argText(a, 0, 'closest', 'a name or tag in quotes', n)).filter(o => o !== t);
      const p = rt.posOf(t); let best = null, bd = Infinity;
      for (const o of list) { const d = rt.posOf(o).sub(p).length; if (d < bd) { bd = d; best = o; } }
      return best;
    });
    def('exists', (ctx, t, a) => !!(a[0] && L.isObj(a[0]) && !a[0].destroyed), { global: true });
    def('distanceTo', (ctx, t, a, n) => { const v = posArg(a, 0, 'distanceTo', n).v; return rt.posOf(t).sub(v).length; });
    def('distance', (ctx, t, a, n) => { const p1 = posArg(a, 0, 'distance', n); const p2 = posArg(a, p1.next, 'distance', n); return p1.v.sub(p2.v).length; }, { global: true });
    def('touching,isTouching', (ctx, t, a) => {
      if (t.isCamera) return false;
      if (!t.wantsTouching && !t.listens) { t.wantsTouching = true; t.touching = rt.computeTouches(t, rt.touchCandidates()); }
      const f = a.length ? a[0] : null;
      for (const o of t.touching) { if (o.destroyed) continue; if (f === null || (L.isObj(f) ? o === f : matches(o, L.toText(f)))) return true; }
      return false;
    });
    def('lookingAt', (ctx, t, a, n) => rt.pick(0, 0, num(a, 0, 'lookingAt', 'a distance', n, 6), t.isCamera ? null : null), { global: true });
    // sound
    def('playSound,sound,play', (ctx, t, a, n) => {
      const name = L.argText(a, 0, 'playSound', 'a sound name, like "coin"', n);
      const ok = Fizz.Audio.play(name, a[1] !== undefined ? num(a, 1, 'playSound', 'a volume', n) : 1);
      if (ok === false) {
        const names = Fizz.Audio.builtins.concat((rt.project.assets || []).filter(x => x.type === 'sound').map(x => x.name.replace(/\.[a-z0-9]+$/i, '')));
        const s = L.suggest(name, names);
        throw E(`I can't find a sound called "${name}".`, n, s ? `Did you mean "${s}"?` : 'Built-in sounds: ' + Fizz.Audio.builtins.join(', '));
      }
    }, { global: true });
    def('playMusic,music', (ctx, t, a, n) => {
      const name = L.argText(a, 0, 'playMusic', 'a song name, like "happy"', n);
      if (Fizz.Audio.playMusic(name, a[1] !== undefined ? num(a, 1, 'playMusic', 'a volume', n) : 1) === false) throw E(`I can't find music called "${name}".`, n, 'Built-in songs: ' + Object.keys(Fizz.Audio.songs).join(', '));
    }, { global: true });
    def('stopMusic', () => { Fizz.Audio.stopMusic(); }, { global: true });
    // game
    def('wait,sleep,pause', (ctx, t, a, n) => wait(Math.max(0, num(a, 0, 'wait', 'a number of seconds', n, 1))), { global: true });
    def('broadcast,send,shout', (ctx, t, a, n) => { rt.vm.broadcast(L.argText(a, 0, 'broadcast', 'a message in quotes', n), a.length > 2 ? a.slice(1) : a[1]); }, { global: true });
    // ♻️ pooling
    def('pool,makePool', (ctx, t, a, n) => { const name = L.isObj(a[0]) ? a[0].name : L.argText(a, 0, 'pool', 'the name of something to copy', n); return rt.makePool(name, Math.max(1, Math.min(500, Math.round(+a[1] || 10)))); }, { global: true });
    // 💾 saved globals
    def('resetSaved,clearSaved', () => { rt._saved = {}; try { localStorage.removeItem(rt.savedKey()); } catch (e) { /* blocked */ } }, { global: true });
    def('saveNow', () => { rt.saveSaved(true); }, { global: true });
    // 📋 data tables
    const needTable = (a, n, cmd) => { const nm = L.argText(a, 0, cmd, 'the name of a table in quotes', n); const rows = rt.tableRows(nm); if (!rows) { const s2 = L.suggest(nm, (rt.project.tables || []).map(x => x.name)); throw E(`There's no table called "${nm}".`, n, s2 ? `Did you mean "${s2}"?` : 'Make one in Edit › Data tables.'); } return rows; };
    def('table', (ctx, t, a, n) => needTable(a, n, 'table'), { global: true });
    def('tableRow', (ctx, t, a, n) => { const rows = needTable(a, n, 'tableRow'); const key = L.toText(a[1]).toLowerCase(); return rows.find(r => L.toText(Object.values(r)[0]).toLowerCase() === key) || null; }, { global: true });
    def('tableValue', (ctx, t, a, n) => { const rows = needTable(a, n, 'tableValue'); const key = L.toText(a[1]).toLowerCase(); const r = rows.find(x => L.toText(Object.values(x)[0]).toLowerCase() === key); if (!r) return null; const col = Object.keys(r).find(k => L.sameText(k, L.toText(a[2]))); return col ? r[col] : null; }, { global: true });
    def('tableNames', () => (rt.project.tables || []).map(x => x.name), { global: true });
    def('showMessage,message,announce', (ctx, t, a, n) => { rt.showMessage(L.argText(a, 0, 'showMessage', 'some text', n, ''), a[1] !== undefined ? num(a, 1, 'showMessage', 'a number of seconds', n) : 2.5); }, { global: true });
    def('win,youWin', (ctx, t, a) => { rt.endGame(true, a.length ? L.toText(a[0]) : ''); return new L.WaitRequest('until', { done: () => false }); }, { global: true });
    def('lose,gameOver,youLose', (ctx, t, a) => { rt.endGame(false, a.length ? L.toText(a[0]) : ''); return new L.WaitRequest('until', { done: () => false }); }, { global: true });
    def('restart,restartLevel', (ctx, t, a) => { rt.requestRestart(a[0] !== undefined ? L.toText(a[0]).toLowerCase() : null); return new L.WaitRequest('until', { done: () => false }); }, { global: true });
    def('loadScene,goToScene,loadLevel', (ctx, t, a, n) => { rt.requestLoad(L.argText(a, 0, 'loadScene', 'a scene name', n), n, a[1] !== undefined ? L.toText(a[1]).toLowerCase() : null); return new L.WaitRequest('until', { done: () => false }); }, { global: true });
    def('crawl', (ctx, t, a) => { if (t.ctrl) rt.setCrawl(t, a[0] === undefined ? !t.ctrl.crawling : L.truthy(a[0])); });
    def('setView,cameraView', (ctx, t, a, n) => { const p = rt.player; if (!p || !p.ctrl) throw E('There is no Player Controller to change the view of.', n); const v = L.argText(a, 0, 'setView', '"first", "third", "topdown", "side" or "fixedcam"', n).toLowerCase(); if (!['first', 'third', 'topdown', 'side', 'fixedcam'].includes(v)) throw E(`"${v}" isn't a camera view.`, n, 'Views: first, third, topdown, side, fixedcam'); p.ctrl.view = v; rt.camFollow = null; p.node.traverse(m => { if (m.isMesh) m.layers.set(v === 'first' ? 1 : 0); }); if (v !== 'first' && v !== 'third' && document.pointerLockElement) document.exitPointerLock(); }, { global: true });
    def('fullscreen,goFullscreen', () => { const el = rt.container; try { if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); } catch (e) { /* */ } }, { global: true });
    def('shake,shakeCamera', (ctx, t, a, n) => { rt.shakeAmt = num(a, 0, 'shake', 'a strength', n, 0.4); rt.shakeDur = rt.shakeT = num(a, 1, 'shake', 'a number of seconds', n, 0.4); }, { global: true });
    def('print,log,debug', (ctx, t, a) => { rt.log(a.map(L.toText).join(' '), 'log', ctx.inst); }, { global: true });
    // input
    def('holding,isHolding,keyDown', (ctx, t, a, n) => rt.keys.has(L.normalizeKey(L.argText(a, 0, 'holding', 'a key name, like "w"', n))), { global: true });
    def('pressed,keyPressed', (ctx, t, a, n) => rt.pressedNow.has(L.normalizeKey(L.argText(a, 0, 'pressed', 'a key name, like "space"', n))), { global: true });
    def('released,keyReleased', (ctx, t, a, n) => rt.releasedNow.has(L.normalizeKey(L.argText(a, 0, 'released', 'a key name, like "e"', n))), { global: true });
    return cmds;
  }

  /* ======================================================================
   * Stand-alone player (used by exported games)
   * ====================================================================== */
  Fizz.Runtime = Runtime;
  Fizz.Player = {
    async boot(container, project, bootOpts) {
      bootOpts = bootOpts || {};
      const THREE = Fizz.libs.THREE;
      container.style.position = 'fixed'; container.style.inset = '0';
      const renderer = Fizz.configureRenderer(new THREE.WebGLRenderer({ antialias: !Fizz.softwareGL() }));
      renderer.setPixelRatio(Math.min(Fizz.sharpCap ? Fizz.sharpCap() : 2, window.devicePixelRatio || 1));
      container.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      const size = () => { const w = container.clientWidth, h = container.clientHeight; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; if (rt) rt.resize(w, h); };
      let rt = null, started = false;
      rt = new Runtime({ project, renderer, container, canvas: renderer.domElement, isActive: () => started, onLog: bootOpts.onLog, onError: bootOpts.onError });
      size(); window.addEventListener('resize', size);
      await rt.load();
      const cover = document.createElement('div');
      cover.className = 'fz-end';
      cover.innerHTML = '<div class="fz-card win"><h2></h2><p>Made with Fizz Studio</p><button type="button">Play</button></div>';
      cover.querySelector('h2').textContent = project.name || 'My Game';
      container.appendChild(cover);
      cover.querySelector('button').addEventListener('click', () => { Fizz.Audio.ensure(); cover.remove(); started = true; rt.start(); });
      if (bootOpts.autostart) { cover.remove(); started = true; rt.start(); }
      const full = document.createElement('button'); full.className = 'fz-full'; full.type = 'button'; full.title = 'Full screen'; full.textContent = '⛶';
      full.addEventListener('pointerdown', e => e.stopPropagation());
      full.addEventListener('click', e => { e.stopPropagation(); try { if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen || function () {}).call(document.documentElement); } catch (err) { /* */ } });
      container.appendChild(full); if (container.querySelector('.fz3-pbtn')) full.style.right = '58px';
      let last = performance.now(), stopped = false;
      const loop = now => {
        if (stopped) return;
        const dt = (now - last) / 1000; last = now;
        if (started) rt.update(dt);
        rt.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      rt.stopPlayer = () => { stopped = true; window.removeEventListener('resize', size); try { rt.dispose(); } catch (e) { /* */ } try { renderer.dispose(); } catch (e) { /* */ } container.innerHTML = ''; };
      return rt;
    }
  };

  /* ======================================================================
   * Export a game as one HTML file that runs anywhere
   * ====================================================================== */
  Fizz.Export = {
    html(project, opts) {
      opts = opts || {};
      const keep = ['lang', 'docs', 'engine', 'runtime', 'library', 'maker', 'kit', 'kit2', 'kit3', 'kit4', 'kit5', 'kit6', 'kit7', 'kit8', 'kit9', 'kit10', 'kit11', 'kit12j', 'kit12c', 'kit12w', 'kit12x', 'kit13', 'kit14a', 'kit14b', 'kit15', 'kit16', 'kit17', 'kit18', 'kit19', 'arduino', 'speedcheck'];
      const mods = (Fizz.__modules || []).filter(m => keep.includes(m.name));
      const seen = new Set();
      const code = mods.filter(m => !seen.has(m.name) && seen.add(m.name)).map(m => '(' + m.fn.toString() + ')(window.Fizz = window.Fizz || {});').join('\n\n');
      const fmts = new Set((project.assets || []).map(a => a.format));
      const imports = ['import * as THREE from "three";', 'import * as CANNON from "cannon-es";', 'import { OBB } from "three/addons/math/OBB.js";'];
      const libs = ['THREE', 'CANNON', 'OBB'];
      if (fmts.has('glb') || fmts.has('gltf')) { imports.push('import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";'); libs.push('GLTFLoader'); }
      if (fmts.has('fbx')) { imports.push('import { FBXLoader } from "three/addons/loaders/FBXLoader.js";'); libs.push('FBXLoader'); }
      if (fmts.has('obj')) { imports.push('import { OBJLoader } from "three/addons/loaders/OBJLoader.js";'); libs.push('OBJLoader'); }
      if (fmts.has('tga')) { imports.push('import { TGALoader } from "three/addons/loaders/TGALoader.js";'); libs.push('TGALoader'); }
      if ((project.assets || []).some(a => a.type === 'model')) { imports.push('import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";'); libs.push('SkeletonUtils'); }
      const S = '<' + '/script>';
      const json = JSON.stringify(project).replace(/</g, '\\u003c');
      const title = U.escapeHTML(project.name || 'My Fizz Game');
      return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + title + '</title>\n' +
        '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;700;800&family=Press+Start+2P&display=swap">\n' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700&family=Patrick+Hand&display=swap">\n' +
        '<style>html,body{margin:0;height:100%;background:#120c0a;overflow:hidden}#game{position:fixed;inset:0}#fz-load{position:fixed;inset:0;display:grid;place-items:center;color:#fbf1e3;font:700 18px Nunito,system-ui,sans-serif}</style>\n' +
        '<script type="importmap">' + JSON.stringify({ imports: { three: Fizz.CDN.three, 'three/addons/': Fizz.CDN.addons, 'cannon-es': Fizz.CDN.cannon } }) + S + '\n</head>\n<body>\n<div id="fz-load">Loading ' + title + '…</div>\n<div id="game"></div>\n' +
        '<script>\n' + code + '\n' + S + '\n' +
        '<script>window.FIZZ_PROJECT = ' + json + ';' + (opts.debug ? 'window.FIZZ_DEBUG = true;' : '') + S + '\n' +
        '<script type="module">\n' + imports.join('\n') + '\nwindow.Fizz.setLibs({ ' + libs.join(', ') + ' });\n' + S + '\n' +
        '<script>\nsetTimeout(function(){ if (!window.Fizz.libs) document.getElementById("fz-load").textContent = "Could not load Three.js from the internet. Check your connection and reload."; }, 15000);\n' +
        'window.Fizz.whenLibsReady(function(){ document.getElementById("fz-load").remove(); window.Fizz.Player.boot(document.getElementById("game"), window.FIZZ_PROJECT); });\n' + S + '\n</body>\n</html>\n';
    }
  };
  return Fizz;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'runtime', fn: FizzRuntimeModule });
FizzRuntimeModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
