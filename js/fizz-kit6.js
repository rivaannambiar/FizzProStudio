/*!
 * Fizz Studio — gameplay kit, part 6: co-op party games
 * Lobbies with room codes, player roles with different senses (can't see, can't hear, can't talk),
 * voice chat, shared emotes/pointing/slaps, and a bomb-defusal kit with puzzle modules and a manual.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit6Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit, el = K.el;
  const T = () => Fizz.libs.THREE;
  const K6 = Fizz.Kit6 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const btn = (text, fn, cls) => { const b = mk('button', 'fz6-b' + (cls ? ' ' + cls : ''), text); b.addEventListener('click', e => { e.stopPropagation(); fn(e); }); return b; };
  const names = s => String(s || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const now = () => performance.now();

  const CSS = `
.fz6-keep{filter:none!important}
.fz6-noread .fz3-ui .t,.fz6-noread .fz3-ui .b,.fz6-noread .fz5-toast,.fz6-noread .fz-ui,.fz6-noread .fzk-prompt,.fz6-noread .fzk-tag,.fz6-noread .fzk-say,.fz6-noread .fzk-bubble,.fz6-noread .fzk-chat,.fz6-noread .fzk-popup,.fz6-noread .fzk-dlg,.fz6-noread .fz6-manual .pg{filter:blur(6px) grayscale(1)}
.fz6-lobby{position:absolute;inset:0;z-index:95;background:radial-gradient(1200px 600px at 50% -10%,#3b2a63,#140f1f 60%);display:grid;place-items:center;pointer-events:auto;font:700 15px "Nunito",system-ui,sans-serif;color:#fff;overflow:auto}
.fz6-lobby .card{width:min(760px,94%);background:#1d1629ee;border:1px solid #ffffff1a;border-radius:22px;padding:22px 26px;box-shadow:0 30px 80px #000a;margin:20px 0}
.fz6-lobby h1{font:400 40px "Lilita One","Nunito",sans-serif;margin:0 0 4px;text-align:center;letter-spacing:.5px}
.fz6-lobby .sub{text-align:center;opacity:.7;margin-bottom:18px}
.fz6-lobby .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0}
.fz6-lobby input{height:42px;border-radius:12px;border:2px solid #ffffff22;background:#0f0b16;color:#fff;font:800 16px "Nunito",sans-serif;padding:0 12px;outline:none;min-width:0}
.fz6-lobby input:focus{border-color:#ffd166}
.fz6-lobby .code{width:120px;text-transform:uppercase;letter-spacing:4px;text-align:center}
.fz6-b{height:42px;padding:0 16px;border-radius:12px;border:0;background:#ffffff1a;color:#fff;font:800 15px "Nunito",sans-serif;cursor:pointer;transition:transform .08s,background .15s}
.fz6-b:hover{background:#ffffff2a}.fz6-b:active{transform:scale(.97)}.fz6-b:disabled{opacity:.4;pointer-events:none}
.fz6-b.go{background:#ffd166;color:#2a1a00}.fz6-b.go:hover{background:#ffe08f}.fz6-b.blue{background:#4ea1ff}.fz6-b.red{background:#ff4f5a}
.fz6-lobby h3{margin:18px 0 8px;font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.6}
.fz6-rooms{display:grid;gap:6px;max-height:220px;overflow:auto}
.fz6-rooms .r{display:flex;align-items:center;gap:10px;background:#ffffff0d;border-radius:12px;padding:8px 12px}.fz6-rooms .r b{flex:1}.fz6-rooms .r small{opacity:.6}
.fz6-big{font:400 54px "Lilita One","Nunito",sans-serif;letter-spacing:10px;text-align:center;color:#ffd166;margin:4px 0 0}
.fz6-pl{display:grid;gap:8px;margin:10px 0}
.fz6-pl .p{display:flex;align-items:center;gap:10px;background:#ffffff0d;border-radius:14px;padding:10px 14px}.fz6-pl .p b{flex:1}
.fz6-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:13px;background:#ffffff1a}
.fz6-roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.fz6-role{text-align:left;border-radius:16px;border:2px solid #ffffff1a;background:#ffffff0a;color:#fff;padding:12px;cursor:pointer;font:700 13px "Nunito",sans-serif}
.fz6-role .i{font-size:30px}.fz6-role b{display:block;font-size:16px;margin:2px 0}.fz6-role small{opacity:.75}
.fz6-role.on{border-color:#ffd166;background:#ffd16622}.fz6-role.taken{opacity:.4;pointer-events:none}
.fz6-count{position:absolute;inset:0;display:grid;place-items:center;z-index:96;font:400 120px "Lilita One","Nunito",sans-serif;color:#fff;text-shadow:0 8px 0 #0008;pointer-events:none;background:#0006}
.fz6-hud{position:absolute;left:12px;bottom:12px;z-index:46;display:flex;gap:8px;align-items:center;pointer-events:none}
.fz6-hud .rc{display:flex;align-items:center;gap:8px;background:rgba(10,8,14,.75);border-radius:14px;padding:6px 12px 6px 8px;font:800 14px "Nunito",sans-serif;color:#fff}
.fz6-hud .rc i{font-style:normal;font-size:24px}
.fz6-mic{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(10,8,14,.75);font-size:22px;border:3px solid transparent;transition:border-color .1s}
.fz6-mic.on{border-color:#4cd964}.fz6-mic.off{opacity:.5}
.fzk-tag.fz6-talk::after{content:" 🔊"}
.fz6-hand{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) translate(18px,18px);font-size:26px;z-index:44;pointer-events:none;filter:drop-shadow(0 2px 0 #000)}
.fz6-flash{position:absolute;inset:0;z-index:90;pointer-events:none;animation:fz6flash 1.6s ease-out forwards}
@keyframes fz6flash{0%{background:#fff}15%{background:#ffb347}100%{background:transparent}}
.fz6-red{position:absolute;inset:0;z-index:89;pointer-events:none;box-shadow:inset 0 0 120px 30px #ff2d3a;animation:fz6red .6s ease-out forwards}
@keyframes fz6red{to{opacity:0}}
.fz6-noise{position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:60;background:#2a0b0b;border:3px solid #ff4f5a;color:#fff;border-radius:16px;padding:10px 18px;font:800 18px "Nunito",sans-serif;pointer-events:none;animation:fz6shake .15s infinite}
@keyframes fz6shake{50%{transform:translateX(-50%) rotate(1.5deg)}}
.fz6-timer{position:absolute;right:14px;top:14px;z-index:46;background:#120808e6;border:2px solid #ff4f5a;border-radius:12px;padding:4px 12px;font:700 28px "JetBrains Mono",monospace;color:#ff5d5d;pointer-events:none}
.fz6-timer small{display:block;font-size:12px;color:#ffb3b3;text-align:center}
.fz6-manual{position:absolute;inset:0;z-index:92;display:grid;place-items:center;background:#0009;pointer-events:auto}
.fz6-manual .book{width:min(860px,calc(100% - 24px));height:min(560px,calc(100% - 24px));display:grid;grid-template-rows:1fr auto;background:#f3ead7;color:#2a2116;border-radius:10px;box-shadow:0 30px 80px #000c, inset 0 0 0 10px #e4d6b8;font:600 15px Georgia,"Times New Roman",serif;overflow:hidden}
.fz6-manual .pg{padding:26px 34px;overflow:auto}
.fz6-manual h2{font:400 30px "Lilita One","Nunito",sans-serif;margin:0 0 6px;color:#7a2a1a}.fz6-manual h3{margin:14px 0 6px;color:#7a2a1a}
.fz6-manual table{border-collapse:collapse;margin:8px 0;font:700 14px "Nunito",sans-serif}.fz6-manual td,.fz6-manual th{border:2px solid #2a211633;padding:5px 9px;text-align:center}.fz6-manual th{background:#2a21160f}
.fz6-manual .nav{display:flex;align-items:center;gap:10px;padding:10px 16px;background:#e4d6b8;font:800 14px "Nunito",sans-serif}
.fz6-manual .nav .fz6-b{background:#2a211622;color:#2a2116}.fz6-manual .nav span{flex:1;text-align:center}
.fz6-dot{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #2a2116;margin:1px;vertical-align:middle}.fz6-dot.on{background:#2a2116}
.fz6-bc{display:inline-grid;grid-template-columns:repeat(2,18px);gap:2px;padding:4px;border:2px solid #2a211633;border-radius:6px;margin:3px}
.fz6-sym{font-size:22px}
.fz6-sw{display:inline-block;padding:1px 6px;border-radius:4px;color:#fff;font:800 12px "Nunito",sans-serif}`;
  function css() {
    if (document.getElementById('fz6css')) return;
    const st = document.createElement('style'); st.id = 'fz6css'; st.textContent = CSS; document.head.appendChild(st);
    // colour-blind helpers (they shift colours so red/green differences become visible)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="fz6cb-protan"><feColorMatrix type="matrix" values="1 0 0 0 0  -0.2549 1.2549 0 0 0  0.3031 -0.5451 1.242 0 0  0 0 0 1 0"/></filter>' +
      '<filter id="fz6cb-deutan"><feColorMatrix type="matrix" values="1 0 0 0 0  -0.4375 1.4375 0 0 0  0.2625 -0.5625 1.3 0 0  0 0 0 1 0"/></filter>';
    document.body.appendChild(svg);
  }

  /* ---------------- state: some lives only for one scene, some for the whole game ---------------- */
  const P = rt => rt.k6p || (rt.k6p = { roles: null, roleName: null, seed: 0, started: false, startAt: 0, noiseUntil: 0, voice: null, cb: '', inRoom: false });
  const S = rt => rt.k6 || (rt.k6 = { parts: [], bombs: [], mods: [], vision: 'normal', lines: new Map(), hint: 0 });
  const myId = rt => rt.net ? rt.net.id : 'me';
  K6.now = rt => K.netNow ? K.netNow(rt) : Date.now();

  /* ---------------- shared random numbers (everyone in a room gets the same ones) ---------------- */
  function hash() { let h = 2166136261; for (const a of arguments) { const s = String(a); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x9e37; } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
  const shuffle = (R, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  K6.hash = hash; K6.rng = rng;
  K6.seed = rt => { const p = P(rt); if (!p.seed) p.seed = (Math.random() * 1e9) >>> 0; return p.seed; };
  K6.random = (rt, a, b) => { const p = P(rt); if (!p.shared) p.shared = rng(hash(K6.seed(rt), 'shared')); const r = p.shared(); return a === undefined ? r : Math.floor(a + r * (b - a + 1)); };

  /* =====================================================================
   * ROLES: each player can be missing a sense
   * ===================================================================== */
  const DEFAULT_ROLES = [
    { name: 'Blind', icon: '🙈', color: '#ffd166', vision: 'outline', readText: false, hearing: 'all', speak: true, touch: true, desc: 'Sees only outlines. The only one who can touch things.' },
    { name: 'Deaf', icon: '🙉', color: '#4ea1ff', vision: 'normal', readText: true, hearing: 'none', speak: true, touch: false, desc: 'Sees everything clearly, but hears nothing.' },
    { name: 'Mute', icon: '🙊', color: '#ff6fb5', vision: 'normal', readText: true, hearing: 'all', speak: false, touch: false, desc: 'Can see and hear, but can\'t talk. Has the manual.' }
  ];
  K6.DEFAULT_ROLES = DEFAULT_ROLES;
  K.def('Roles', {
    label: 'Player roles', cat: 'Multiplayer', icon: 'users', color: '#c58bff',
    desc: 'Give each player a role with different senses: see only outlines, hear nothing, can\'t talk, can\'t touch things. Players pick roles in the Lobby.',
    defaults: { roles: JSON.parse(JSON.stringify(DEFAULT_ROLES)), testRole: '' },
    fields: [
      { k: 'roles', label: 'Roles', type: 'list', item: { name: 'New role', icon: '🙂', color: '#ffffff', vision: 'normal', readText: true, hearing: 'all', speak: true, touch: true, desc: '' },
        itemFields: [{ k: 'icon', label: 'Icon', type: 'text' }, { k: 'name', label: 'Name', type: 'text' }, { k: 'color', label: 'Colour', type: 'color' },
          { k: 'vision', label: 'Sees', type: 'select', options: () => [['normal', 'Everything'], ['outline', 'Only outlines (no colours, no writing)'], ['blurry', 'Very blurry'], ['grey', 'No colours'], ['dark', 'Almost nothing (dark)']] },
          { k: 'readText', label: 'Writing', type: 'bool', text: 'Can read writing on screen' },
          { k: 'hearing', label: 'Hears', type: 'select', options: () => [['all', 'Everything'], ['muffled', 'Muffled sounds'], ['none', 'Nothing (no game sounds, no voices)']] },
          { k: 'speak', label: 'Voice', type: 'bool', text: 'Can talk in voice chat and text chat' },
          { k: 'touch', label: 'Hands', type: 'bool', text: 'Can touch and use things' },
          { k: 'desc', label: 'Description', type: 'text' }] },
      { k: 'testRole', label: 'When testing alone, play as', type: 'text' }
    ],
    init(rt, o, c) { const p = P(rt); p.roles = (c.roles || []).filter(r => r && r.name); if (!p.roleName && !hasLobby(rt)) { const want = (c.testRole || '').trim().toLowerCase(); const r = p.roles.find(x => x.name.toLowerCase() === want) || p.roles[0]; if (r) K6.setRole(rt, r.name, true); } }
  });
  const hasLobby = rt => rt.kit && rt.kit.entries.some(e => e.c.type === 'Lobby');
  K6.roles = rt => P(rt).roles || [];
  K6.role = rt => { const p = P(rt); return p.roleName ? (K6.roles(rt).find(r => r.name === p.roleName) || null) : null; };
  K6.can = (rt, what) => {
    const r = K6.role(rt); if (!r) return true;
    if (what === 'touch') return r.touch !== false;
    if (what === 'speak') return r.speak !== false && !(P(rt).noiseUntil > Date.now());
    if (what === 'read') return r.readText !== false;
    if (what === 'hear') return r.hearing !== 'none';
    if (what === 'see') return r.vision !== 'dark';
    return true;
  };
  K6.setRole = function (rt, name, quiet) {
    const p = P(rt), r = K6.roles(rt).find(x => x.name.toLowerCase() === String(name).toLowerCase());
    p.roleName = r ? r.name : null;
    if (rt.net) rt.net.meta = Object.assign({}, rt.net.meta, { role: p.roleName });
    applyRole(rt);
    if (!quiet && r) K.toast(rt, `${r.icon || ''} You are ${r.name}`);
    if (rt.vm) rt.vm.broadcast('role changed', p.roleName || '');
  };
  K6.roleOf = function (rt, who) {
    const n = rt.net; if (!n) return P(rt).roleName;
    if (!who || who === n.name || who === n.id) return P(rt).roleName;
    for (const [pid, ps] of Object.entries(n.tree.players || {})) if (ps && (pid === who || ps.name === who)) return (ps.m && ps.m.role) || null;
    return null;
  };

  // who may use an object: a RoleOnly or Manual list wins; otherwise the role's hands decide
  K.canUse = function (rt, o) {
    const p = rt.k6p; if (!p || !p.roleName) return true;
    let x = o;
    while (x) {
      const ro = K.entry(x, 'RoleOnly'); if (ro && names(ro.c.useRoles).length) return names(ro.c.useRoles).includes(p.roleName.toLowerCase());
      const mn = K.entry(x, 'Manual'); if (mn && names(mn.c.roles).length) return names(mn.c.roles).includes(p.roleName.toLowerCase());
      x = x.parent;
    }
    return K6.can(rt, 'touch');
  };

  K.def('RoleOnly', {
    label: 'Only for some roles', cat: 'Multiplayer', icon: 'eye', color: '#c58bff',
    desc: 'Choose which roles can see this object, and which can use it. Leave a box empty for "everyone".',
    defaults: { seeRoles: '', useRoles: '' },
    fields: [{ k: 'seeRoles', label: 'Who can see it (role names, comma between)', type: 'text' }, { k: 'useRoles', label: 'Who can use it (role names, comma between)', type: 'text' }],
    init(rt) { S(rt).roleOnlyDirty = true; }
  });
  function applyRoleOnly(rt) {
    const role = P(rt).roleName;
    for (const e of rt.kit.entries) {
      if (e.c.type !== 'RoleOnly' || e.o.destroyed) continue;
      const see = names(e.c.seeRoles);
      const ok = !see.length || !role || see.includes(role.toLowerCase());
      if (e.st.shown !== ok) { e.st.shown = ok; rt.setVisible(e.o, ok); }
    }
    for (const m of S(rt).mods) if (m.st.dots) m.st.dots.visible = K6.can(rt, 'touch');
  }
  function applyRole(rt) { if (!rt.kit) return; S(rt).roleOnlyDirty = true; S(rt).roleHud = null; }

  /* ---------------- how a role sees ---------------- */
  function canvasFilter(rt) {
    const r = K6.role(rt), v = r ? r.vision : 'normal', f = [];
    if (v === 'blurry') f.push('blur(9px) saturate(.35)');
    if (v === 'grey') f.push('grayscale(1)');
    if (v === 'dark') f.push('brightness(.12) contrast(1.4)');
    const cb = P(rt).cb || readCB(); if (cb && v !== 'outline') f.push(`url(#fz6cb-${cb})`);
    return f.join(' ');
  }
  function readCB() { try { return localStorage.getItem('fizz:colourblind') || ''; } catch (e) { return ''; } }
  function visionTick(rt) {
    const s = S(rt), r = K6.role(rt), v = r ? r.vision : 'normal';
    const f = canvasFilter(rt);
    if (rt.canvas && rt.canvas.style.filter !== f) rt.canvas.style.filter = f;
    if (rt.overlay) rt.overlay.classList.toggle('fz6-noread', !!(r && r.readText === false));
    if (v !== s.vision) { s.vision = v; rt.renderOverride = v === 'outline' ? cam => outlineRender(rt, cam) : null; }
  }
  // "only outlines": draw the edges of every shape, with no colours, pictures or writing
  function outlineRender(rt, cam) {
    const THREE = T(), R = rt.renderer; if (!R) return false;
    const s = S(rt);
    const sz = R.getDrawingBufferSize(new THREE.Vector2());
    let O = s.outline;
    if (!O || O.w !== sz.x || O.h !== sz.y) {
      if (O) O.target.dispose();
      const target = new THREE.WebGLRenderTarget(sz.x, sz.y, { depthTexture: new THREE.DepthTexture(sz.x, sz.y) });
      const mat = O ? O.quad.material : new THREE.ShaderMaterial({
        uniforms: { tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 0.05 }, far: { value: 1500 }, line: { value: new THREE.Color('#eaf2ff') }, bg: { value: new THREE.Color('#05070c') } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tN; uniform sampler2D tD; uniform vec2 px; uniform float near; uniform float far; uniform vec3 line; uniform vec3 bg; varying vec2 vUv;
          float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
          vec3 nrm(vec2 u){ return texture2D(tN, u).rgb; }
          void main(){
            float d0 = lin(texture2D(tD, vUv).x);
            vec3 n0 = nrm(vUv);
            float e = 0.0;
            for (int i = 0; i < 4; i++) {
              vec2 o = i == 0 ? vec2(px.x, 0.0) : i == 1 ? vec2(-px.x, 0.0) : i == 2 ? vec2(0.0, px.y) : vec2(0.0, -px.y);
              float d1 = lin(texture2D(tD, vUv + o).x);
              e = max(e, smoothstep(0.02, 0.06, abs(d1 - d0) / max(d0, 0.1)));
              e = max(e, smoothstep(0.18, 0.42, length(nrm(vUv + o) - n0)));
            }
            float sky = step(0.9999, texture2D(tD, vUv).x);
            float fade = clamp(1.0 - d0 / 40.0, 0.25, 1.0);
            float fill = (1.0 - sky) * 0.05;
            vec3 col = mix(bg + fill, line, e * fade);
            gl_FragColor = vec4(col, 1.0);
          }`,
        depthTest: false, depthWrite: false
      });
      const quad = O ? O.quad : new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
      const sc = O ? O.scene : new THREE.Scene(); if (!O) sc.add(quad);
      O = s.outline = { target, quad, scene: sc, cam: O ? O.cam : new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat: O ? O.mat : new THREE.MeshNormalMaterial(), w: sz.x, h: sz.y };
    }
    const sc = rt.scene, keep = { o: sc.overrideMaterial, bg: sc.background, fog: sc.fog, sky: rt.sky ? rt.sky.visible : null };
    if (rt.sky) rt.sky.visible = false;
    sc.overrideMaterial = O.mat; sc.background = null; sc.fog = null;
    const hidden = [];
    sc.traverse(n => { if (n.visible && (n.isSprite || n.isPoints || n.isLine)) { n.visible = false; hidden.push(n); } });
    R.setRenderTarget(O.target); R.setClearColor(0x000000, 1); R.clear(); R.render(sc, cam);
    R.setRenderTarget(null);
    for (const n of hidden) n.visible = true;
    sc.overrideMaterial = keep.o; sc.background = keep.bg; sc.fog = keep.fog; if (rt.sky) rt.sky.visible = keep.sky;
    const u = O.quad.material.uniforms;
    u.tN.value = O.target.texture; u.tD.value = O.target.depthTexture; u.px.value.set(1.2 / sz.x, 1.2 / sz.y); u.near.value = cam.near; u.far.value = cam.far;
    R.render(O.scene, O.cam);
    return true;
  }
  K6.outlineRender = outlineRender;

  /* ---------------- how a role hears ---------------- */
  function hearTick(rt) {
    const AU = Fizz.Audio; if (!AU || !AU.ctx || !AU.master) return;
    if (!AU._fz6) {
      try { const f = AU.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; const g = AU.ctx.createGain(); AU.master.disconnect(); AU.master.connect(f); f.connect(g); g.connect(AU.ctx.destination); AU._fz6 = { f, g }; } catch (e) { AU._fz6 = { f: null, g: null }; return; }
    }
    const r = K6.role(rt), h = r ? r.hearing : 'all', X = AU._fz6; if (!X.g) return;
    const g = h === 'none' ? 0 : 1, fq = h === 'muffled' ? 450 : 20000;
    if (X.g.gain.value !== g) X.g.gain.value = g;
    if (X.f.frequency.value !== fq) X.f.frequency.value = fq;
  }
  function hearReset() { const X = Fizz.Audio && Fizz.Audio._fz6; if (X && X.g) { X.g.gain.value = 1; X.f.frequency.value = 20000; } }

  /* ---------------- the role badge in the corner ---------------- */
  function hudTick(rt) {
    const s = S(rt), r = K6.role(rt);
    if (!s.hud) { s.hud = mk('div', 'fz6-hud fz6-keep'); rt.kit.ui.appendChild(s.hud); }
    const key = (r ? r.name : '') + '|' + (P(rt).voice ? 'v' : '');
    if (s.roleHud === key) return;
    s.roleHud = key; s.hud.innerHTML = '';
    if (r) { const rc = mk('div', 'rc', mk('i', '', r.icon || '🙂'), r.name); rc.style.boxShadow = `inset 0 0 0 2px ${r.color || '#fff'}`; s.hud.append(rc); }
    s.mic = null;
    if (P(rt).voice) { s.mic = mk('div', 'fz6-mic', '🎙️'); s.hud.append(s.mic); }
  }

  // colour-blind choice in the pause menu settings
  function addSettings() {
    const K3 = Fizz.Kit3; if (!K3 || !K3.settingsExtra || K3._fz6) return; K3._fz6 = true;
    K3.settingsExtra.push((rt, card, row) => {
      const sel = document.createElement('select');
      for (const [v, t] of [['', 'Off'], ['protan', 'Red-weak (protan)'], ['deutan', 'Green-weak (deutan)']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); }
      sel.value = readCB();
      sel.addEventListener('change', () => { try { localStorage.setItem('fizz:colourblind', sel.value); } catch (e) { /* */ } P(rt).cb = sel.value; });
      card.append(row('🎨 Colour-blind', sel));
      const V = P(rt).voice;
      if (V) { const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 2; i.step = 0.1; i.value = V.volume; i.addEventListener('input', () => { V.volume = +i.value; }); card.append(row('🎙️ Voice volume', i)); }
    });
  }

  /* =====================================================================
   * LOBBY: room codes, a list of public rooms, ready up, pick roles
   * ===================================================================== */
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  K.def('Lobby', {
    label: 'Lobby (rooms and roles)', cat: 'Multiplayer', icon: 'users', color: '#c58bff',
    desc: 'A lobby screen before the game: make a room with a code, see public rooms, wait for players, pick roles, ready up. Needs Multiplayer turned on in Project settings.',
    defaults: { title: 'Bomb Squad', minPlayers: 3, maxPlayers: 3, roleMode: 'pick', uniqueRoles: true, startMessage: 'game start', autoStart: false },
    fields: [
      { k: 'title', label: 'Title', type: 'text' },
      { k: 'minPlayers', label: 'Players needed to start', type: 'number', step: 1, min: 1 },
      { k: 'maxPlayers', label: 'Most players in a room', type: 'number', step: 1, min: 1 },
      { k: 'roleMode', label: 'Roles', type: 'select', options: () => [['pick', 'Players pick their role'], ['random', 'Give out roles randomly'], ['none', 'No roles']] },
      { k: 'uniqueRoles', label: 'One of each', type: 'bool', text: 'Two players can\'t have the same role' },
      { k: 'autoStart', label: 'Start', type: 'bool', text: 'Start by itself when everyone is ready' },
      { k: 'startMessage', label: 'Message when the game starts', type: 'text' }
    ],
    init(rt, o, c, st) {
      const p = P(rt);
      if (p.restarting) { p.restarting = false; p.started = false; }
      if (p.started) return;
      setTimeout(() => { if (rt.kit && !rt.ended) openLobby(rt, c); }, 30);
    },
    dispose(rt, o, c, st) { closeLobby(rt, true); }
  });

  function lobbyBase(rt) { const cfg = K.netConfig && K.netConfig(rt.project); return cfg ? cfg.url + '/' + cfg.game + '/__rooms' : null; }
  function openLobby(rt, c) {
    css();
    const s = S(rt), k = rt.kit;
    if (s.lobby) return;
    const box = mk('div', 'fz6-lobby fz6-keep'), card = mk('div', 'card');
    box.append(card); box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('keydown', e => e.stopPropagation());
    k.ui.appendChild(box); k.modal++;
    const entry = { el: box, close: () => {}, onKey: () => true };
    k.modals.push(entry);
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* */ }
    s.lobby = { box, card, c, entry, view: '' };
    if (!lobbyBase(rt)) offlineView(rt); else if (P(rt).inRoom && rt.net) roomView(rt); else homeView(rt);
  }
  function closeLobby(rt, gone) {
    const s = rt.k6; if (!s || !s.lobby) return;
    const L2 = s.lobby; s.lobby = null; clearInterval(L2.timer);
    L2.box.remove();
    if (!gone && rt.kit) { rt.kit.modal = Math.max(0, rt.kit.modal - 1); rt.kit.modals = rt.kit.modals.filter(x => x !== L2.entry); }
  }
  function head(card, c, sub) { card.innerHTML = ''; card.append(mk('h1', '', c.title || 'Lobby'), mk('div', 'sub', sub)); }
  function roleCards(rt, c, taken, onPick, mine) {
    const wrap = mk('div', 'fz6-roles');
    for (const r of K6.roles(rt)) {
      const b = mk('button', 'fz6-role' + (mine === r.name ? ' on' : '') + (taken.has(r.name) && mine !== r.name ? ' taken' : ''), mk('div', 'i', r.icon || '🙂'), mk('b', '', r.name), mk('small', '', r.desc || ''));
      b.style.borderColor = mine === r.name ? (r.color || '#ffd166') : '';
      b.addEventListener('click', e => { e.stopPropagation(); onPick(r.name); });
      wrap.append(b);
    }
    return wrap;
  }
  // no online database set up: let the maker test each role on this computer
  function offlineView(rt) {
    const L2 = S(rt).lobby, c = L2.c; head(L2.card, c, 'Online play isn\'t set up for this game yet');
    L2.card.append(mk('p', '', 'To play with friends, add a Firebase database in Project settings › Multiplayer. For now you can try each role on this computer:'));
    if (K6.roles(rt).length && c.roleMode !== 'none') L2.card.append(roleCards(rt, c, new Set(), name => { K6.setRole(rt, name); beginGame(rt, c, { seed: (Math.random() * 1e9) >>> 0, at: K6.now(rt) }); }, null));
    else L2.card.append(mk('div', 'row', btn('▶ Play', () => beginGame(rt, c, { seed: (Math.random() * 1e9) >>> 0, at: K6.now(rt) }), 'go')));
    L2.card.append(mk('div', 'row', btn('🧪 Practice alone with every sense', () => { P(rt).roleName = null; applyRole(rt); beginGame(rt, c, { seed: (Math.random() * 1e9) >>> 0, at: K6.now(rt) }); })));
  }
  function homeView(rt) {
    const L2 = S(rt).lobby, c = L2.c; L2.view = 'home'; head(L2.card, c, `A game for ${c.minPlayers === c.maxPlayers ? c.minPlayers : c.minPlayers + '–' + c.maxPlayers} players`);
    const name = mk('input'); name.placeholder = 'Your name'; name.maxLength = 18;
    try { name.value = localStorage.getItem('fizz-net-name') || ''; } catch (e) { /* */ }
    const saveName = () => { const v = name.value.trim().slice(0, 18); if (!v) return false; try { localStorage.setItem('fizz-net-name', v); } catch (e) { /* */ } if (rt.net) rt.net.name = v; return true; };
    const code = mk('input', 'code'); code.placeholder = 'CODE'; code.maxLength = 4;
    const need = () => { if (saveName()) return true; name.focus(); name.style.borderColor = '#ff4f5a'; return false; };
    code.addEventListener('keydown', e => { if (e.key === 'Enter' && need()) joinRoom(rt, code.value); });
    L2.card.append(mk('div', 'row', mk('b', '', 'Name'), name),
      mk('div', 'row', btn('✨ New public room', () => need() && createRoom(rt, true), 'go'), btn('🔒 New private room', () => need() && createRoom(rt, false)), mk('span', '', '  or join: '), code, btn('Join', () => need() && joinRoom(rt, code.value), 'blue')),
      mk('div', 'row', btn('🧪 Practice alone', () => { P(rt).roleName = null; applyRole(rt); beginGame(rt, c, { seed: (Math.random() * 1e9) >>> 0, at: K6.now(rt) }); })),
      mk('h3', '', 'Public rooms'));
    const list = mk('div', 'fz6-rooms', mk('small', '', 'Looking for rooms…')); L2.card.append(list);
    const refresh = async () => {
      let rooms = {};
      try { rooms = await (await fetch(lobbyBase(rt) + '.json')).json() || {}; } catch (e) { list.innerHTML = ''; list.append(mk('small', '', 'Couldn\'t reach the game server.')); return; }
      // a room is alive while its "still here" time keeps changing. Watched with this computer's own clock, so
      // players whose computer clocks disagree (even by minutes) still see each other's rooms
      const seen = S(rt).roomSeen || (S(rt).roomSeen = {}), t = K6.now(rt), lt = Date.now();
      const alive = (cd, r) => { const v = seen[cd]; if (!v || v.t !== r.t) { const first = !v; seen[cd] = { t: r.t, at: lt }; return first ? Math.abs(t - (r.t || 0)) < 120000 : true; } return lt - v.at < 9000; };
      const open = Object.entries(rooms).filter(([cd, r]) => r && r.pub && !r.started && alive(cd, r) && (r.n || 0) < (r.max || 99));
      list.innerHTML = '';
      if (!open.length) list.append(mk('small', '', 'No public rooms right now. Make one!'));
      for (const [cd, r] of open) list.append(mk('div', 'r', mk('b', '', r.name || 'Room'), mk('small', '', `${r.n || 1}/${r.max} players`), btn('Join', () => need() && joinRoom(rt, cd), 'blue')));
    };
    refresh(); clearInterval(L2.timer); L2.timer = setInterval(() => { if (S(rt).lobby === L2 && L2.view === 'home') refresh(); }, 2500);
  }
  function createRoom(rt, pub) {
    let code = ''; for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    enterRoom(rt, code, { pub, host: true });
  }
  async function joinRoom(rt, code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
    const L2 = S(rt).lobby; if (code.length !== 4) { K.toast(rt, 'Room codes have 4 letters'); return; }
    let info = null; try { info = await (await fetch(lobbyBase(rt) + '/' + code + '.json')).json(); } catch (e) { /* */ }
    if (!info) { K.toast(rt, 'No room called ' + code); return; }
    if (info.started) { K.toast(rt, 'That game has already started'); return; }
    if ((info.n || 0) >= (info.max || 99)) { K.toast(rt, 'That room is full'); return; }
    if (L2) enterRoom(rt, code, { pub: !!info.pub, host: false });
  }
  function enterRoom(rt, code, o) {
    const p = P(rt), c = S(rt).lobby.c;
    const n = K.netJoin(rt, 'room-' + code); if (!n) return;
    p.inRoom = true; p.room = code; p.pub = o.pub; p.handledStart = null;
    n.meta = { j: K6.now(rt), ready: false, role: null };
    try { const v = localStorage.getItem('fizz-net-name'); if (v) n.name = v; } catch (e) { /* */ }
    if (o.host) fetch(lobbyBase(rt) + '/' + code + '.json', { method: 'PUT', body: JSON.stringify({ name: n.name + '\'s room', pub: !!o.pub, max: c.maxPlayers, n: 1, started: false, t: { '.sv': 'timestamp' } }) }).catch(() => {});
    roomView(rt);
  }
  function leaveRoom(rt) {
    const p = P(rt); p.inRoom = false; p.room = null; p.roleName = null;
    K.netJoin(rt, null); if (rt.net) rt.net.meta = {};
    homeView(rt);
  }
  function roomPlayers(rt) {
    const n = rt.net; if (!n) return [];
    const t = Date.now(), out = [{ id: n.id, name: n.name, m: n.meta || {}, me: true }];
    for (const [pid, ps] of Object.entries(n.tree.players || {})) if (pid !== n.id && ps && t - (ps.t || 0) < 12000) out.push({ id: pid, name: ps.name, m: ps.m || {} });
    out.sort((a, b) => (a.m.j || 0) - (b.m.j || 0) || (a.id < b.id ? -1 : 1));
    return out;
  }
  function roomView(rt) {
    const L2 = S(rt).lobby, c = L2.c, p = P(rt); L2.view = 'room';
    clearInterval(L2.timer);
    const draw = () => {
      if (S(rt).lobby !== L2) return;
      const n = rt.net, pl = roomPlayers(rt), host = pl[0] && pl[0].me;
      head(L2.card, c, p.pub ? 'Public room · share the code with friends' : 'Private room · share the code with friends');
      L2.card.append(mk('div', 'fz6-big fz6-keep', p.room));
      const list = mk('div', 'fz6-pl');
      for (const x of pl) {
        const r = K6.roles(rt).find(y => y.name === x.m.role);
        list.append(mk('div', 'p', mk('b', '', (x.me ? '⭐ ' : '') + x.name + (x === pl[0] ? ' (host)' : '')), r ? mk('span', 'fz6-chip', r.icon + ' ' + r.name) : null, mk('span', 'fz6-chip', x.m.ready ? '✅ Ready' : '⏳ Not ready')));
      }
      for (let i = pl.length; i < c.maxPlayers; i++) list.append(mk('div', 'p', mk('b', '', '…waiting for a player'), null));
      L2.card.append(list);
      if (c.roleMode === 'pick' && K6.roles(rt).length) {
        const taken = new Set(c.uniqueRoles ? pl.filter(x => !x.me && x.m.role).map(x => x.m.role) : []);
        L2.card.append(mk('h3', '', 'Pick your role'), roleCards(rt, c, taken, name => { if (n) n.meta = Object.assign({}, n.meta, { role: name, ready: false }); p.roleName = name; draw(); }, n && n.meta.role));
      }
      const ready = !!(n && n.meta.ready);
      const need = Math.max(0, c.minPlayers - pl.length);
      const why = startProblem(rt, c, pl);
      const row = mk('div', 'row',
        btn('← Leave', () => leaveRoom(rt)),
        mk('span', '', ''),
        btn(ready ? '✋ Not ready' : '✅ Ready', () => { if (!n) return; if (!ready && c.roleMode === 'pick' && K6.roles(rt).length && !n.meta.role) { K.toast(rt, 'Pick a role first'); return; } n.meta = Object.assign({}, n.meta, { ready: !ready }); draw(); }, ready ? '' : 'go'));
      if (host) { const go = btn('▶ Start the game', () => hostStart(rt, c), 'blue'); go.disabled = !!why; row.append(go); }
      L2.card.append(row, mk('div', 'sub', need ? `Waiting for ${need} more player${need > 1 ? 's' : ''}…` : why || (host ? 'Everyone is ready: press Start!' : 'Waiting for the host to start…')));
      if (host && !why && c.autoStart) hostStart(rt, c);
    };
    L2.redraw = draw; L2.sig = '';
    draw();
    L2.timer = setInterval(() => {
      if (S(rt).lobby !== L2 || L2.view !== 'room' || !rt.net) return;
      const pl = roomPlayers(rt), sig = JSON.stringify(pl.map(x => [x.id, x.name, x.m.role, x.m.ready]));
      if (sig !== L2.sig) { L2.sig = sig; draw(); }
      // everyone in the room keeps it alive (not only the first player: their window may be in the background)
      L2.beat = (L2.beat || 0) + 1; if (pl[0] && pl[0].me || L2.beat % 3 === 0) fetch(lobbyBase(rt) + '/' + p.room + '.json', { method: 'PATCH', body: JSON.stringify({ n: pl.length, t: { '.sv': 'timestamp' } }) }).catch(() => {});
    }, 700);
  }
  function startProblem(rt, c, pl) {
    if (pl.length < c.minPlayers) return 'Not enough players yet';
    if (pl.length > c.maxPlayers) return 'Too many players';
    if (pl.some(x => !x.m.ready)) return 'Waiting for everyone to be ready';
    if (c.roleMode === 'pick' && K6.roles(rt).length) {
      if (pl.some(x => !x.m.role)) return 'Everyone needs a role';
      if (c.uniqueRoles && new Set(pl.map(x => x.m.role)).size < pl.length) return 'Two players picked the same role';
    }
    return '';
  }
  function hostStart(rt, c) {
    const p = P(rt); if (p.hostStarting) return; p.hostStarting = true; setTimeout(() => { p.hostStarting = false; }, 3000);
    const pl = roomPlayers(rt), roles = {};
    if (c.roleMode === 'random') { const R = shuffle(Math.random, K6.roles(rt).map(r => r.name)); pl.forEach((x, i) => { roles[x.id] = R[i % Math.max(1, R.length)] || null; }); }
    else for (const x of pl) roles[x.id] = x.m.role || null;
    K.netSet(rt, '__start', { at: K6.now(rt) + 3500, seed: (Math.random() * 1e9) >>> 0, roles, n: Date.now() });
    fetch(lobbyBase(rt) + '/' + p.room + '.json', { method: 'PATCH', body: JSON.stringify({ started: true }) }).catch(() => {});
  }
  // everyone (host included) notices the start signal and counts down together
  function lobbyTick(rt) {
    const s = S(rt), p = P(rt); if (!s.lobby || !rt.net || !p.inRoom || !rt.net.ok) return;
    let st = K.netGet(rt, '__start');
    // is this start signal new? Watched here (not by comparing clocks): a signal that was already in the room when we
    // came in is an old game, unless its time says it's happening right now
    const room = p.room || '';
    if (p.startRoom !== room) { p.startRoom = room; p.prevStartN = st && typeof st === 'object' ? st.n : null; if (st && typeof st === 'object' && Math.abs(K6.now(rt) - st.at) > 20000) p.handledStart = st.n; }
    if (!st || typeof st !== 'object' || p.handledStart === st.n) return;
    p.handledStart = st.n;
    // the shared start time looks far off on this computer (a wrong clock): just count down from now
    if (Math.abs(st.at - K6.now(rt)) > 8000) st = Object.assign({}, st, { at: K6.now(rt) + 3000 });
    if (st.roles && st.roles[rt.net.id] !== undefined) K6.setRole(rt, st.roles[rt.net.id], true);
    countdown(rt, s.lobby.c, st);
  }
  function countdown(rt, c, st) {
    const big = mk('div', 'fz6-count fz6-keep', '3'); rt.kit.ui.appendChild(big);
    const tick = () => {
      const left = Math.ceil((st.at - K6.now(rt)) / 1000);
      if (left > 0) { big.textContent = String(left); Fizz.Audio.play('beep', 0.5); setTimeout(tick, Math.min(1000, st.at - K6.now(rt) - (left - 1) * 1000 + 5)); return; }
      big.textContent = 'GO!'; Fizz.Audio.play('ding'); setTimeout(() => big.remove(), 700);
      beginGame(rt, c, st);
    };
    tick();
  }
  function beginGame(rt, c, st) {
    const p = P(rt);
    p.seed = st.seed >>> 0; p.shared = null; p.started = true; p.startAt = st.at || K6.now(rt);
    closeLobby(rt);
    const r = K6.role(rt); if (r) K.toast(rt, `${r.icon || ''} You are ${r.name}: ${r.desc || ''}`);
    if (rt.vm) rt.vm.broadcast(c.startMessage || 'game start', p.roleName || '');
  }
  K6.openLobby = rt => { const e = rt.kit.entries.find(x => x.c.type === 'Lobby'); if (e) { P(rt).started = false; openLobby(rt, e.c); } };

  /* =====================================================================
   * VOICE CHAT: talk to the other players (peer to peer, set up through the game's database)
   * ===================================================================== */
  K.def('VoiceChat', {
    label: 'Voice chat', cat: 'Multiplayer', icon: 'mic', color: '#c58bff',
    desc: 'Players can talk to each other with a microphone. Roles that can\'t talk are muted, roles that can\'t hear hear nothing. Mouths move when people talk.',
    defaults: { mode: 'push', key: 'v', proximity: 0, volume: 1 },
    fields: [
      { k: 'mode', label: 'Talking', type: 'select', options: () => [['push', 'Hold a key to talk'], ['open', 'Always on (open mic)']] },
      { k: 'key', label: 'Talk key', type: 'text', when: c => c.mode !== 'open' },
      { k: 'proximity', label: 'Hear people within (0 = everyone)', type: 'number', step: 1, min: 0 },
      { k: 'volume', label: 'Volume', type: 'number', step: 0.1, min: 0 }
    ],
    init(rt, o, c) { startVoice(rt, c); }
  });
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  function startVoice(rt, c) {
    const p = P(rt);
    if (p.voice) { p.voice.c = c; return; }
    if (typeof RTCPeerConnection === 'undefined') return;
    const V = p.voice = { c, peers: new Map(), seen: new Set(), track: null, stream: null, ctx: null, level: 0, volume: +c.volume || 1, asked: false, err: '' };
    try { V.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* */ }
    const wake = () => { if (V.ctx && V.ctx.state === 'suspended') V.ctx.resume().catch(() => {}); if (!V.asked) askMic(rt, V); };
    window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true);
    V.unwake = () => { window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true); };
    S(rt).roleHud = null;
  }
  async function askMic(rt, V) {
    V.asked = true;
    try {
      V.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      V.track = V.stream.getAudioTracks()[0]; V.track.enabled = false;
      for (const P2 of V.peers.values()) if (P2.tr) try { P2.tr.sender.replaceTrack(V.track); } catch (e) { /* */ }
      if (V.ctx) { const src = V.ctx.createMediaStreamSource(V.stream); V.myAn = V.ctx.createAnalyser(); V.myAn.fftSize = 512; src.connect(V.myAn); }
    } catch (e) { V.err = 'mic'; K.toast(rt, '🎙️ No microphone, so you can listen but not talk'); }
  }
  function sendSig(rt, to, msg) { const n = rt.net; if (n) n.post('signal/' + to, Object.assign({ from: n.id, t: Date.now() }, msg)); }
  function makePeer(rt, V, pid) {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const P2 = { pc, pid, gain: null, an: null, level: 0, queue: [], tr: null };
    pc.onicecandidate = e => { if (e.candidate) sendSig(rt, pid, { type: 'ice', c: e.candidate.toJSON() }); };
    pc.ontrack = e => listen(V, P2, e.streams[0] || new MediaStream([e.track]));
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { closePeer(V, pid); } };
    V.peers.set(pid, P2);
    return P2;
  }
  function listen(V, P2, stream) {
    const a = new Audio(); a.srcObject = stream; a.muted = true; a.play().catch(() => {}); P2.el = a; // Chrome only plays far-away voices through Web Audio if an element holds them too
    if (!V.ctx) { a.muted = false; return; }
    const src = V.ctx.createMediaStreamSource(stream); P2.an = V.ctx.createAnalyser(); P2.an.fftSize = 512; P2.gain = V.ctx.createGain();
    src.connect(P2.an); src.connect(P2.gain); P2.gain.connect(V.ctx.destination);
  }
  async function call(rt, V, pid) {
    const P2 = makePeer(rt, V, pid);
    P2.tr = P2.pc.addTransceiver('audio', { direction: 'sendrecv' });
    if (V.track) P2.tr.sender.replaceTrack(V.track);
    const off = await P2.pc.createOffer(); await P2.pc.setLocalDescription(off);
    sendSig(rt, pid, { type: 'offer', sdp: off.sdp });
  }
  async function onSignal(rt, V, m) {
    if (!m || !m.from) return;
    let P2 = V.peers.get(m.from);
    try {
      if (m.type === 'offer') {
        if (P2) closePeer(V, m.from);
        P2 = makePeer(rt, V, m.from);
        await P2.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        P2.tr = P2.pc.getTransceivers()[0]; if (P2.tr) { P2.tr.direction = 'sendrecv'; if (V.track) await P2.tr.sender.replaceTrack(V.track); }
        const ans = await P2.pc.createAnswer(); await P2.pc.setLocalDescription(ans);
        sendSig(rt, m.from, { type: 'answer', sdp: ans.sdp });
        for (const c of P2.queue) await P2.pc.addIceCandidate(c).catch(() => {}); P2.queue = [];
      } else if (m.type === 'answer' && P2) {
        await P2.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
        for (const c of P2.queue) await P2.pc.addIceCandidate(c).catch(() => {}); P2.queue = [];
      } else if (m.type === 'ice' && P2) {
        if (P2.pc.remoteDescription) await P2.pc.addIceCandidate(m.c).catch(() => {}); else P2.queue.push(m.c);
      }
    } catch (e) { console.warn('voice', e); }
  }
  function closePeer(V, pid) { const P2 = V.peers.get(pid); if (!P2) return; try { P2.pc.close(); } catch (e) { /* */ } if (P2.el) P2.el.srcObject = null; if (P2.gain) try { P2.gain.disconnect(); } catch (e) { /* */ } V.peers.delete(pid); }
  const rms = an => { if (!an) return 0; const b = new Uint8Array(an.fftSize); an.getByteTimeDomainData(b); let s = 0; for (const v of b) { const x = (v - 128) / 128; s += x * x; } return Math.sqrt(s / b.length); };
  function voiceTick(rt, dt) {
    const p = P(rt), V = p.voice, n = rt.net; if (!V) return;
    const s = S(rt);
    if (n && !n.closed) {
      const players = n.tree.players || {}, t = Date.now();
      // call everyone with a "later" id than mine (so two people never call each other at once)
      for (const [pid, ps] of Object.entries(players)) if (pid !== n.id && ps && t - (ps.t || 0) < 12000 && !V.peers.has(pid) && n.id < pid && !(V.wait && V.wait[pid] > t)) { (V.wait = V.wait || {})[pid] = t + 5000; call(rt, V, pid).catch(e => console.warn(e)); }
      for (const pid of [...V.peers.keys()]) if (!players[pid]) closePeer(V, pid);
      const box = (n.tree.signal || {})[n.id] || {};
      for (const [k, m] of Object.entries(box)) { if (V.seen.has(k)) continue; V.seen.add(k); n.put('signal/' + n.id + '/' + k, null); onSignal(rt, V, m); }
    }
    // my microphone: on only when my role may talk (and I'm holding the key, if push-to-talk)
    const key = String(V.c.key || 'v').toLowerCase();
    const want = !!V.track && K6.can(rt, 'speak') && !rt.ended && (V.c.mode === 'open' || (rt.keys && rt.keys.has(key) && !(rt.kit && rt.kit.chatInput)));
    if (V.track && V.track.enabled !== want) V.track.enabled = want;
    V.level = want ? rms(V.myAn) : 0;
    if (s.mic) {
      s.mic.classList.toggle('on', want && V.level > 0.02);
      s.mic.classList.toggle('off', !V.track || !K6.can(rt, 'speak'));
      s.mic.textContent = !K6.can(rt, 'speak') ? '🤐' : !V.track ? '🎙️' : '🎙️';
      s.mic.title = !K6.can(rt, 'speak') ? 'Your role can\'t talk' : !V.track ? 'No microphone' : V.c.mode === 'open' ? 'Your mic is on' : `Hold ${key.toUpperCase()} to talk`;
    }
    // what I hear
    const hear = K6.can(rt, 'hear') && !(p.noiseUntil > Date.now());
    const me = rt.player ? rt.posOf(rt.player) : null, range = +V.c.proximity || 0;
    for (const [pid, P2] of V.peers) {
      P2.level = rms(P2.an);
      if (!P2.gain) continue;
      let g = hear ? V.volume : 0;
      const av = n && n.avatars.get(pid);
      if (g && range > 0 && me && av) { const d = Math.hypot(av.cur.x - me.x, av.cur.z - me.z); g *= clamp(1 - d / range, 0, 1); }
      P2.gain.gain.value = g;
      // everyone can SEE someone talking: name tag icon and a moving mouth
      if (av) { av.tag.classList.toggle('fz6-talk', P2.level > 0.02); mouth(rt, av, P2.level); }
    }
    if (rt.player) mouth(rt, { o: rt.player }, V.level);
  }
  function mouth(rt, av, level) {
    if (av.mouth === undefined) { av.mouth = null; const all = rt.objects.filter(o => o.name === 'Mouth' && !o.destroyed); for (const o of all) { let x = o.parent; while (x) { if (x === av.o) { av.mouth = o; break; } x = x.parent; } if (av.mouth) break; } if (av.mouth) av.mouthY = av.mouth.node.scale.y; }
    if (!av.mouth || av.mouth.destroyed) return;
    const want = av.mouthY * (1 + clamp(level * 18, 0, 3.2));
    av.mouth.node.scale.y += (want - av.mouth.node.scale.y) * 0.5;
  }
  // a loud noise drowns out every voice for a few seconds
  K6.noise = function (rt, secs, quiet) {
    const p = P(rt); secs = clamp(+secs || 4, 0.5, 60);
    p.noiseUntil = Date.now() + secs * 1000;
    if (!quiet && rt.net) K.netSend(rt, '__fz6 noise', { from: myId(rt), secs });
    if (K6.can(rt, 'hear')) Fizz.Audio.play('static', 0.6);
    const b = mk('div', 'fz6-noise fz6-keep', '📢 It\'s too loud to hear anyone!'); rt.kit.ui.appendChild(b); setTimeout(() => b.remove(), secs * 1000);
    if (rt.vm) rt.vm.broadcast('noise', secs);
  };

  /* =====================================================================
   * SHARED GESTURES: emotes, pointing and slapping that everyone sees
   * ===================================================================== */
  function wrapEmote() {
    const K5 = Fizz.Kit5; if (!K5 || K5._fz6) return; K5._fz6 = true;
    const base = K5.emote;
    K5.emote = function (rt, which) { base(rt, which); if (rt.net) K.netSend(rt, '__fz6 emote', { from: rt.net.id, e: String(which) }); };
  }
  function showRemoteEmote(rt, pid, which) {
    const n = rt.net, av = n && n.avatars.get(pid), K5 = Fizz.Kit5; if (!av || !K5) return;
    const e = K5.EMOTES.find(x => x[1].toLowerCase() === which.toLowerCase() || x[2] === which || x[0] === which) || K5.EMOTES[0];
    try { K.setAnim(rt, av.o, e[2]); setTimeout(() => { try { K.setAnim(rt, av.o, 'idle'); } catch (er) { /* */ } }, 3000); } catch (er) { /* no rig */ }
    const b = mk('div', 'fz5-emo', e[0]); rt.kit.ui.appendChild(b);
    const s = S(rt); (s.bubbles = s.bubbles || []).push({ b, av, until: now() + 3000 });
  }
  function bubbleTick(rt) {
    const s = S(rt); if (!s.bubbles || !s.bubbles.length) return;
    const THREE = T(), r = rt.canvas.getBoundingClientRect();
    s.bubbles = s.bubbles.filter(x => { if (now() > x.until || x.av.o.destroyed) { x.b.remove(); return false; } const v = x.av.cur.clone(); v.y += 2.2; v.project(rt.camera); x.b.style.left = ((v.x + 1) / 2 * r.width) + 'px'; x.b.style.top = ((1 - v.y) / 2 * r.height) + 'px'; x.b.style.display = v.z > 1 ? 'none' : ''; return true; });
  }
  // hold X to point: everyone sees a beam from your head to what you point at
  function pointTick(rt) {
    const s = S(rt), n = rt.net, THREE = T();
    const holding = !!(rt.keys && rt.keys.has('x')) && !rt.kit.modal && !rt.ended;
    let at = null;
    if (holding) {
      const locked = !!document.pointerLockElement, m = rt.mouse || { x: 0.5, y: 0.5 };
      const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(locked ? 0 : m.x * 2 - 1, locked ? 0 : -(m.y * 2 - 1)), rt.camera); rc.far = 40;
      const hits = rc.intersectObjects(rt.scene.children, true).filter(h => h.object.visible && !h.object.userData.fz6beam && !(rt.player && isPartOf(h.object, rt.player.node)) && h.object !== (rt.sky || null));
      if (hits[0]) at = hits[0].point;
    }
    if (n) { const pt = at ? [+at.x.toFixed(2), +at.y.toFixed(2), +at.z.toFixed(2)] : null; if (JSON.stringify(pt) !== JSON.stringify(n.meta.pt || null)) n.meta = Object.assign({}, n.meta, { pt }); }
    // draw: mine (a dot) and everyone else's (beam + dot)
    const want = new Map();
    if (at) want.set('me', { from: null, to: at, color: (n && n.color) || '#ffd166' });
    if (n) for (const [pid, ps] of Object.entries(n.tree.players || {})) { if (pid === n.id || !ps || !ps.m || !ps.m.pt || !K.sameNetScene(rt, ps.s, ps.sk)) continue; const av = n.avatars.get(pid); if (!av) continue; want.set(pid, { from: av.cur.clone().add(new THREE.Vector3(0, 1.5 - (av.foot || 0), 0)), to: new THREE.Vector3().fromArray(ps.m.pt), color: ps.c || '#ffd166' }); }
    for (const [k, L3] of s.lines) if (!want.has(k)) { rt.scene.remove(L3.g); L3.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); s.lines.delete(k); }
    for (const [k, w] of want) {
      let L3 = s.lines.get(k);
      if (!L3) {
        const g = new THREE.Group(); g.userData.fz6beam = true;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ color: w.color, depthTest: false, transparent: true, opacity: 0.95 })); dot.renderOrder = 999; dot.userData.fz6beam = true;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.6 })); beam.userData.fz6beam = true;
        g.add(dot, beam); rt.scene.add(g); L3 = { g, dot, beam }; s.lines.set(k, L3);
      }
      L3.dot.position.copy(w.to); L3.dot.scale.setScalar(1 + Math.sin(now() / 120) * 0.2);
      L3.beam.visible = !!w.from;
      if (w.from) { const d = w.to.clone().sub(w.from), len = d.length(); L3.beam.position.copy(w.from).addScaledVector(d, 0.5); L3.beam.scale.set(1, len, 1); L3.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
    }
  }
  const isPartOf = (obj, root) => { let x = obj; while (x) { if (x === root) return true; x = x.parent; } return false; };
  // press F next to someone to slap them (they feel it: a shake and a little push)
  function slap(rt) {
    const n = rt.net, THREE = T(); if (!n || !rt.player) return false;
    const me = rt.posOf(rt.player), dir = new THREE.Vector3(); rt.camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
    let best = null, bd = 2.4;
    for (const [pid, av] of n.avatars) { if (!av.o.visible) continue; const d = new THREE.Vector3(av.cur.x - me.x, 0, av.cur.z - me.z); const dist = d.length(); if (dist < bd && (dist < 0.8 || d.normalize().dot(dir) > 0.55)) { bd = dist; best = pid; } }
    if (!best) return false;
    K.netSend(rt, '__fz6 slap', { from: n.id, to: best, name: n.name, dx: +dir.x.toFixed(2), dz: +dir.z.toFixed(2) });
    Fizz.Audio.play('punch', 0.8);
    try { K.setAnim(rt, rt.player, 'attack'); } catch (e) { /* */ }
    return true;
  }
  function gotSlapped(rt, d) {
    Fizz.Audio.play('punch', 0.9);
    rt.shakeAmt = 0.35; rt.shakeDur = rt.shakeT = 0.35;
    const b = rt.player && rt.player.body; if (b) { b.velocity.x += (+d.dx || 0) * 5; b.velocity.z += (+d.dz || 0) * 5; b.velocity.y += 2; }
    K.toast(rt, `👋 ${d.name || 'Someone'} slapped you!`);
    const red = mk('div', 'fz6-red'); rt.kit.ui.appendChild(red); setTimeout(() => red.remove(), 700);
    if (rt.vm) rt.vm.broadcast('slapped', d.name || '');
  }

  /* =====================================================================
   * BOMB KIT: a bomb with a timer and a mistake limit, puzzle modules, and a manual
   * Everyone in the room gets the same puzzles (shared seed) and sees every move.
   * ===================================================================== */
  const COLORS = { red: '#e8323c', blue: '#2f6fe8', yellow: '#ffd23f', green: '#2fbf4a', white: '#f2f2f2', black: '#1e1e22' };
  const LEDS = ['red', 'blue', 'yellow', 'green'];
  const SYMS = [['circle', '●'], ['triangle', '▲'], ['square', '■'], ['star', '★'], ['heart', '♥'], ['cross', '✚'], ['moon', '☾'], ['diamond', '◆']];
  const BRAILLE = { 1: [1], 2: [1, 2], 3: [1, 4], 4: [1, 4, 5], 5: [1, 5], 6: [1, 2, 4], 7: [1, 2, 4, 5], 8: [1, 2, 5], 9: [2, 4] };
  const MOD_TYPES = ['WiresModule', 'SwitchesModule', 'KeypadModule', 'SliderModule', 'BrailleModule'];
  const isMod = t => MOD_TYPES.includes(t);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const sw = c => `<span class="fz6-sw" style="background:${COLORS[c]};${c === 'white' || c === 'yellow' ? 'color:#222' : ''}">${cap(c)}</span>`;

  // the manual's rules: the same for everyone, changed only by the bomb's "manual version"
  const rulesCache = new Map();
  function rules(ver) {
    ver = +ver || 7; if (rulesCache.has(ver)) return rulesCache.get(ver);
    const R = rng(hash('manual', ver)), wc = Object.keys(COLORS);
    const r = {
      wires: { 3: {}, 4: {}, 5: {} },
      switches: [],
      keypad: shuffle(R, SYMS.map(s => s[0])),
      slider: {},
      braille: {}
    };
    for (const led of LEDS) { r.wires[3][led] = pick(R, wc); r.wires[4][led] = 1 + Math.floor(R() * 4); r.wires[5][led] = 1 + Math.floor(R() * 5); }
    const pats = new Set(); while (r.switches.length < 5) { const p = [0, 1, 2, 3].map(() => R() < 0.5 ? 1 : 0); const k = p.join(''); if (pats.has(k) || k === '0000') continue; pats.add(k); r.switches.push(p); }
    for (const c of LEDS) r.slider[c] = [0, 1, 2].map(() => 1 + Math.floor(R() * 5));
    for (let d = 1; d <= 9; d++) r.braille[d] = {}, LEDS.forEach(c => { r.braille[d][c] = 1 + Math.floor(R() * 4); });
    rulesCache.set(ver, r); return r;
  }
  K6.rules = rules;

  /* ---------------- Bomb ---------------- */
  K.def('Bomb', {
    label: 'Bomb', cat: 'Puzzles', icon: 'warn', color: '#ff4f5a',
    desc: 'A bomb with a countdown. Put puzzle modules (Wires, Switches, Keypad, Slider, Braille) on it as children. Solve them all before the time runs out. Too many mistakes and it explodes.',
    defaults: { time: 180, mistakes: 2, startOn: 'game start', onDefuse: 'win', winText: 'Bomb defused! 🎉', loseText: '💥 BOOM!', hudTimer: false, speedUp: 0.85, manual: 7, firstModules: 0, moreEachBomb: 1, bombsToWin: 0 },
    fields: [
      { k: 'time', label: 'Seconds on the timer', type: 'number', step: 5, min: 5 },
      { k: 'mistakes', label: 'Mistakes allowed', type: 'number', step: 1, min: 0 },
      { k: 'startOn', label: 'Starts on message (empty = right away)', type: 'text' },
      { k: 'onDefuse', label: 'When defused', type: 'select', options: () => [['win', 'Win the game'], ['next', 'Next bomb, a bit faster (endless)'], ['message', 'Just send "bomb defused"']] },
      { k: 'speedUp', label: 'Each new bomb\'s time ×', type: 'number', step: 0.05, min: 0.2, when: c => c.onDefuse === 'next' },
      { k: 'firstModules', label: 'Modules on the first bomb (0 = all)', type: 'number', step: 1, min: 0 },
      { k: 'moreEachBomb', label: 'Extra modules on each new bomb', type: 'number', step: 1, min: 0, when: c => c.onDefuse === 'next' },
      { k: 'bombsToWin', label: 'Bombs to defuse to win (0 = endless)', type: 'number', step: 1, min: 0, when: c => c.onDefuse === 'next' },
      { k: 'winText', label: 'Win text', type: 'text' }, { k: 'loseText', label: 'Explosion text', type: 'text' },
      { k: 'hudTimer', label: 'Timer on screen', type: 'bool', text: 'Also show the time on screen (for roles that can read)' },
      { k: 'manual', label: 'Manual version (a different number = new rules)', type: 'number', step: 1 }
    ],
    init(rt, o, c, st) { st.armed = false; st.round = 0; st.strikes = 0; st.time = +c.time || 180; S(rt).bombs.push({ o, c, st }); makeDisplay(rt, o, c, st); },
    dispose(rt, o, c, st) { if (st.hud) st.hud.remove(); }
  });
  const bombs = rt => S(rt).bombs.filter(b => !b.o.destroyed);
  function bombOf(rt, mod) {
    let x = mod.o.parent; while (x) { if (K.entry(x, 'Bomb')) { const b = bombs(rt).find(y => y.o === x); if (b) return b; } x = x.parent; }
    return bombs(rt)[0] || null;
  }
  const modsOf = (rt, b) => S(rt).mods.filter(m => !m.o.destroyed && bombOf(rt, m) === b);
  K6.arm = function (rt, b, opts) {
    opts = opts || {};
    const st = b.st, p = P(rt);
    st.armed = true; st.done = false; st.strikes = 0; st.round = (opts.round || st.round + 1); st.lastSec = -1;
    if (opts.time) st.time = opts.time;
    st.startAt = opts.at || K6.now(rt);
    const seed = hash(K6.seed(rt), b.o.name, st.round);
    const all = modsOf(rt, b), first = +b.c.firstModules || 0, want = first ? Math.min(all.length, first + (st.round - 1) * (+b.c.moreEachBomb || 0)) : all.length;
    all.forEach((m, i) => { m.st.R = rng(hash(seed, m.o.name)); if (i < want) { m.st.solved = false; m.st.off = false; gen(rt, m, b); } else { clearParts(rt, m); m.st.solved = true; m.st.off = true; if (m.st.status) m.st.status.material.color.set('#555'); const THREE = T(); const lid = new THREE.Mesh(new THREE.BoxGeometry(m.st.W * 0.9, m.st.H * 0.9, 0.03), mat(['#ffd166', '#4ecdc4', '#a98bff', '#ff8fb8'][i % 4], { roughness: 0.35 })); lid.position.z = 0.02; m.st.parts.add(lid); const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), mat('#ffffff', { metalness: 0.6 })); bolt.rotation.x = Math.PI / 2; bolt.position.z = 0.045; m.st.parts.add(bolt); } });
    if (rt.vm) rt.vm.globals.set('bombNumber', st.round);
    if (rt.vm) rt.vm.broadcast('bomb armed', st.round);
  };
  function timeLeft(rt, b) { return b.st.armed ? Math.max(0, b.st.time - (K6.now(rt) - b.st.startAt) / 1000) : b.st.time; }
  K6.timeLeft = (rt) => { const b = bombs(rt)[0]; return b ? timeLeft(rt, b) : 0; };
  function makeDisplay(rt, o, c, st) {
    const THREE = T();
    const timer = rt.objects.find(x => x.name === 'Timer' && !x.destroyed && isUnder(x, o));
    const target = timer || o;
    const f = face(target, timer ? 1 : 0.45);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const w = timer ? f.W * 0.92 : Math.min(f.W * 0.5, 0.36), h = w / 2;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    plane.position.set(0, timer ? 0 : f.H * 0.5 - h * 0.7, 0.002);
    f.group.add(plane);
    st.disp = { cv, tex, plane };
    drawTimer(st, st.time, 0, +c.mistakes || 0);
  }
  const isUnder = (x, root) => { let y = x.parent; while (y) { if (y === root) return true; y = y.parent; } return false; };
  function drawTimer(st, secs, strikes, allowed) {
    const d = st.disp; if (!d) return;
    const g = d.cv.getContext('2d');
    g.fillStyle = '#0b0606'; g.fillRect(0, 0, 256, 128);
    const s = Math.ceil(secs), txt = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    g.font = 'bold 76px "JetBrains Mono", Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2a0c0c'; g.fillText('88:88', 128, 52);
    g.fillStyle = secs <= 10 ? '#ff2d2d' : '#ff5a4a'; g.shadowColor = '#ff2d2d'; g.shadowBlur = 14; g.fillText(txt, 128, 52); g.shadowBlur = 0;
    g.font = 'bold 26px "Nunito", sans-serif';
    let marks = ''; for (let i = 0; i < Math.max(allowed, strikes); i++) marks += i < strikes ? '✕ ' : '○ ';
    g.fillStyle = '#ff8a7a'; g.fillText(marks.trim() || ' ', 128, 108);
    d.tex.needsUpdate = true;
  }
  function bombTick(rt) {
    for (const b of bombs(rt)) {
      const st = b.st; if (!st.armed || st.done) continue;
      const left = timeLeft(rt, b), sec = Math.ceil(left);
      if (sec !== st.lastSec) {
        st.lastSec = sec; drawTimer(st, left, st.strikes, +b.c.mistakes || 0);
        if (sec > 0) Fizz.Audio.play(sec <= 10 ? 'beep' : 'blip', sec <= 10 ? 0.35 : 0.12);
      }
      if (b.c.hudTimer && K6.can(rt, 'read')) {
        if (!st.hud) { st.hud = mk('div', 'fz6-timer'); rt.kit.ui.appendChild(st.hud); }
        st.hud.innerHTML = ''; st.hud.append(String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'), mk('small', '', '✕'.repeat(st.strikes) + '○'.repeat(Math.max(0, (+b.c.mistakes || 0) - st.strikes))));
      }
      if (left <= 0) explode(rt, b);
    }
  }
  function strike(rt, b, m) {
    const st = b.st; st.strikes++;
    Fizz.Audio.play('buzz', 0.8);
    rt.shakeAmt = 0.12; rt.shakeDur = rt.shakeT = 0.25;
    if (m && m.st.status) { m.st.status.material.emissive.set('#ff2020'); setTimeout(() => { if (!m.st.solved && m.st.status) m.st.status.material.emissive.set('#000000'); }, 700); }
    const red = mk('div', 'fz6-red'); rt.kit.ui.appendChild(red); setTimeout(() => red.remove(), 700);
    drawTimer(st, timeLeft(rt, b), st.strikes, +b.c.mistakes || 0);
    if (rt.vm) rt.vm.broadcast('mistake', st.strikes);
    if (st.strikes > (+b.c.mistakes || 0)) explode(rt, b);
  }
  function solved(rt, m) {
    m.st.solved = true; Fizz.Audio.play('ding', 0.7);
    if (m.st.status) { m.st.status.material.color.set('#2fdc5a'); m.st.status.material.emissive.set('#2fdc5a'); m.st.status.material.emissiveIntensity = 2; }
    const b = bombOf(rt, m); if (rt.vm) rt.vm.broadcast('module solved', m.o.name);
    if (b && modsOf(rt, b).every(x => x.st.solved)) defused(rt, b);
  }
  function defused(rt, b) {
    const st = b.st; if (st.done) return; st.done = true;
    Fizz.Audio.play('win');
    drawTimer(st, timeLeft(rt, b), st.strikes, +b.c.mistakes || 0);
    if (rt.vm) rt.vm.broadcast('bomb defused', st.round);
    if (b.c.onDefuse === 'win') setTimeout(() => { if (!rt.ended) rt.endGame(true, b.c.winText || 'Bomb defused!'); }, 1200);
    else if (b.c.onDefuse === 'next' && +b.c.bombsToWin > 0 && st.round >= +b.c.bombsToWin) setTimeout(() => { if (!rt.ended) rt.endGame(true, b.c.winText || 'All bombs defused!'); }, 1200);
    else if (b.c.onDefuse === 'next') {
      K.toast(rt, `✅ Bomb ${st.round} defused! Here comes the next one…`);
      const next = Math.max(15, Math.round(st.time * (+b.c.speedUp || 0.85)));
      setTimeout(() => { if (!rt.ended && !b.o.destroyed) { K6.arm(rt, b, { time: next }); if (rt.vm) rt.vm.broadcast('next bomb', st.round); } }, 3000);
    }
  }
  function explode(rt, b) {
    const st = b.st; if (st.done) return; st.done = true;
    Fizz.Audio.play('boom', 1);
    rt.shakeAmt = 1.1; rt.shakeDur = rt.shakeT = 1.2;
    try { rt.burst(rt.posOf(b.o), 'boom'); rt.burst(rt.posOf(b.o), 'smoke'); } catch (e) { /* */ }
    const f = mk('div', 'fz6-flash'); rt.kit.ui.appendChild(f); setTimeout(() => f.remove(), 1700);
    drawTimer(st, 0, st.strikes, +b.c.mistakes || 0);
    if (rt.vm) rt.vm.broadcast('bomb exploded', st.round);
    setTimeout(() => { if (!rt.ended) rt.endGame(false, b.c.loseText || '💥 BOOM!'); }, 1500);
  }

  /* ---------------- shared building blocks for modules ---------------- */
  // a group stuck to the object's front (+Z) face, measured in metres
  function face(o, frac) {
    const THREE = T(); o.node.updateMatrixWorld(true);
    const mesh = o.node.userData.mesh, lb = new THREE.Box3();
    if (mesh && mesh.geometry) { mesh.geometry.computeBoundingBox(); lb.copy(mesh.geometry.boundingBox); } else lb.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
    const ws = o.node.getWorldScale(new THREE.Vector3());
    const g = new THREE.Group();
    g.position.set((lb.min.x + lb.max.x) / 2, (lb.min.y + lb.max.y) / 2, lb.max.z + 0.001);
    g.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
    o.node.add(g);
    return { group: g, W: (lb.max.x - lb.min.x) * ws.x * (frac || 1), H: (lb.max.y - lb.min.y) * ws.y * (frac || 1) };
  }
  const mat = (color, o) => { const THREE = T(); return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.15 }, o || {})); };
  function modInit(rt, o, c, st) {
    S(rt).mods.push({ o, c, st, type: c.type });
    const f = face(o); st.root = f.group; st.W = f.W; st.H = f.H;
    st.shell = new (T().Group)(); st.root.add(st.shell);
    const THREE = T();
    const back = new THREE.Mesh(new THREE.BoxGeometry(f.W * 0.94, f.H * 0.94, 0.006), mat('#2b2e33', { metalness: 0.5, roughness: 0.6 })); back.position.z = 0.003; st.shell.add(back);
    st.status = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), mat('#3a3a3a', { emissive: '#000000', emissiveIntensity: 1.5 }));
    st.status.position.set(-f.W * 0.4, f.H * 0.4, 0.012); st.shell.add(st.status);
    st.parts = new THREE.Group(); st.root.add(st.parts);
  }
  function clearParts(rt, m) {
    const st = m.st; S(rt).parts = S(rt).parts.filter(p => p.m !== m);
    if (st.parts) { st.parts.traverse(n => { if (n.geometry) n.geometry.dispose(); }); st.parts.clear(); }
    st.dots = null;
    if (st.status) { st.status.material.color.set('#3a3a3a'); st.status.material.emissive.set('#000000'); }
  }
  function part(rt, m, mesh, name, i, hitSize) {
    const THREE = T();
    m.st.parts.add(mesh);
    let hit = mesh;
    if (hitSize) { hit = new THREE.Mesh(new THREE.BoxGeometry(hitSize[0], hitSize[1], hitSize[2]), new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.copy(mesh.position); m.st.parts.add(hit); }
    S(rt).parts.push({ mesh: hit, m, name, i });
    return mesh;
  }
  function gen(rt, m, b) {
    clearParts(rt, m);
    const R = m.st.R, r = rules(b ? b.c.manual : 7);
    MODS[m.type].gen(rt, m, R, r);
  }
  // a move: done here, then sent to everyone else
  K6.act = function (rt, m, a, v) {
    const b = bombOf(rt, m); if (!b || !b.st.armed || b.st.done || m.st.solved) return;
    if (rt.net) { const p = P(rt); p.seq = (p.seq || 0) + 1; K.netSend(rt, '__fz6 act', { from: rt.net.id, q: p.seq, r: b.st.round, m: m.o.name, a, v }); }
    applyAct(rt, m, b, a, v);
  };
  function applyAct(rt, m, b, a, v) {
    if (!b.st.armed || b.st.done || m.st.solved) return;
    const res = MODS[m.type].act(rt, m, a, v, rules(b.c.manual));
    if (res === 'solved') solved(rt, m); else if (res === 'wrong') strike(rt, b, m);
  }
  function partHit(rt, ndc) {
    const THREE = T(), parts = S(rt).parts; if (!parts.length) return null;
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), rt.camera); rc.far = 4.2;
    const hit = rc.intersectObjects(parts.map(p => p.mesh), false)[0];
    if (!hit) return null;
    // something solid in front of it (a wall, another player) blocks the hand
    return parts.find(p => p.mesh === hit.object) || null;
  }
  function partClick(rt, ndc) {
    const p = partHit(rt, ndc); if (!p) return false;
    if (!K6.can(rt, 'touch')) { const s = S(rt); if (now() - s.hint > 1500) { s.hint = now(); K.toast(rt, '🙅 You can\'t touch the bomb. Tell the others what to do!'); Fizz.Audio.play('locked', 0.5); } return true; }
    Fizz.Audio.play('click', 0.6);
    MODS[p.m.type].press(rt, p.m, p.name, p.i);
    return true;
  }
  function hoverTick(rt) {
    const s = S(rt);
    const p = document.pointerLockElement && !rt.kit.modal ? partHit(rt, { x: 0, y: 0 }) : null;
    const want = p ? (K6.can(rt, 'touch') ? '✋' : '🚫') : '';
    if (!s.hand) { s.hand = mk('div', 'fz6-hand fz6-keep'); rt.kit.ui.appendChild(s.hand); }
    if (s.hand.textContent !== want) s.hand.textContent = want;
  }

  /* ---------------- the five puzzle modules ---------------- */
  const MODS = {};
  const modFields = extra => extra || [];
  function defMod(type, label, desc, spec, defaults, fields) {
    MODS[type] = spec;
    K.def(type, { label, cat: 'Puzzles', icon: 'puzzle', color: '#ff9d2e', desc: desc + ' Put it on a flat box (about 0.4 × 0.4 × 0.06) that is a child of the Bomb; the puzzle appears on its front (+Z) face.', defaults: defaults || {}, fields: modFields(fields), init: modInit, dispose(rt, o, c, st) { S(rt).mods = S(rt).mods.filter(m => m.o !== o); } });
  }

  // WIRES: cut the right wire. The manual says which, from the number of wires and the light's colour.
  defMod('WiresModule', 'Bomb module: Wires', 'Several coloured wires and a coloured light. Cut the right wire (the manual says which). Wires count from the top.', {
    gen(rt, m, R, r) {
      const THREE = T(), st = m.st, W = st.W, H = st.H;
      const n = m.c.wires === 'random' || !m.c.wires ? 3 + Math.floor(R() * 3) : clamp(+m.c.wires, 3, 5);
      const led = pick(R, LEDS), cols = [], wc = Object.keys(COLORS);
      for (let i = 0; i < n; i++) cols.push(pick(R, wc));
      let ans;
      if (n === 3) { const want = r.wires[3][led]; let at = cols.indexOf(want); if (at < 0) { at = Math.floor(R() * n); cols[at] = want; } ans = cols.indexOf(want); }
      else ans = r.wires[n][led] - 1;
      st.w = { n, led, cols, ans, cut: [] };
      const ledM = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), mat(COLORS[led], { emissive: COLORS[led], emissiveIntensity: 1.6 })); ledM.position.set(W * 0.36, H * 0.38, 0.02); st.parts.add(ledM);
      const len = W * 0.6;
      st.w.meshes = [];
      for (let i = 0; i < n; i++) {
        const y = H * 0.26 - i * (H * 0.6 / (n - 1));
        for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), mat('#9aa0a8', { metalness: 0.8, roughness: 0.3 })); t.position.set(sx * (len / 2 + 0.01), y, 0.02); st.parts.add(t); }
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 10), mat(COLORS[cols[i]], { roughness: 0.4 }));
        wire.rotation.z = Math.PI / 2; wire.position.set(0, y, 0.026);
        part(rt, m, wire, 'wire', i, [len, 0.05, 0.05]);
        const stubs = new THREE.Group();
        for (const sx of [-1, 1]) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len * 0.18, 10), wire.material); s2.rotation.z = Math.PI / 2 + sx * 0.35; s2.position.set(sx * len * 0.38, y - 0.01, 0.026); stubs.add(s2); }
        stubs.visible = false; st.parts.add(stubs);
        st.w.meshes.push({ wire, stubs });
      }
    },
    press(rt, m, name, i) { if (name === 'wire' && !m.st.w.cut.includes(i)) K6.act(rt, m, 'cut', i); },
    act(rt, m, a, i) {
      const w = m.st.w; if (a !== 'cut' || w.cut.includes(i) || !w.meshes[i]) return;
      w.cut.push(i); w.meshes[i].wire.visible = false; w.meshes[i].stubs.visible = true; Fizz.Audio.play('switch', 0.7);
      return i === w.ans ? 'solved' : 'wrong';
    },
    manual(r) {
      let h = '<h2>✂️ Wires</h2><p>Count the wires <b>from the top</b>. Look at the colour of the light. Cut exactly one wire.</p>';
      h += '<h3>3 wires</h3><table><tr><th>Light</th>' + LEDS.map(c => `<td>${sw(c)}</td>`).join('') + '</tr><tr><th>Cut the…</th>' + LEDS.map(c => `<td>${sw(r.wires[3][c])} wire</td>`).join('') + '</tr></table><p><small>If there are two wires of that colour, cut the higher one.</small></p>';
      for (const n of [4, 5]) h += `<h3>${n} wires</h3><table><tr><th>Light</th>` + LEDS.map(c => `<td>${sw(c)}</td>`).join('') + '</tr><tr><th>Cut wire number</th>' + LEDS.map(c => `<td><b>${r.wires[n][c]}</b></td>`).join('') + '</tr></table>';
      return h;
    }
  }, { wires: 'random' }, [{ k: 'wires', label: 'How many wires', type: 'select', options: () => [['random', 'Random (3 to 5)'], ['3', '3'], ['4', '4'], ['5', '5']] }]);

  // SWITCHES: count the lit lamps, set four switches to the pattern in the manual, press the button
  defMod('SwitchesModule', 'Bomb module: Switches', 'Four lamps and four switches. Count the lit lamps, set the switches to the manual\'s pattern, then press the red button.', {
    gen(rt, m, R, r) {
      const THREE = T(), st = m.st, W = st.W, H = st.H;
      const lit = [0, 1, 2, 3].map(() => R() < 0.5);
      const ans = r.switches[lit.filter(Boolean).length];
      let pos = [0, 1, 2, 3].map(() => R() < 0.5 ? 1 : 0); if (pos.join('') === ans.join('')) pos[0] = 1 - pos[0];
      st.s = { lit, ans, pos, levers: [] };
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * W * 0.2;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), lit[i] ? mat('#fff3b0', { emissive: '#ffd84a', emissiveIntensity: 2.2 }) : mat('#4a4a4a')); lamp.position.set(x, H * 0.27, 0.02); st.parts.add(lamp);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.02), mat('#15171a')); base.position.set(x, -H * 0.03, 0.012); st.parts.add(base);
        const g = new THREE.BoxGeometry(0.016, 0.06, 0.016); g.translate(0, 0.03, 0);
        const lever = new THREE.Mesh(g, mat('#d9dde3', { metalness: 0.7, roughness: 0.25 })); lever.position.set(x, -H * 0.03, 0.022);
        lever.rotation.x = pos[i] ? 0.55 : Math.PI - 0.55;
        part(rt, m, lever, 'switch', i, [0.06, 0.12, 0.08]);
        st.s.levers.push(lever);
      }
      const go = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24), mat('#d8262f')); go.rotation.x = Math.PI / 2; go.position.set(0, -H * 0.31, 0.02);
      part(rt, m, go, 'submit', 0);
    },
    press(rt, m, name, i) { K6.act(rt, m, name === 'submit' ? 'submit' : 'flip', i); },
    act(rt, m, a, i) {
      const s = m.st.s;
      if (a === 'flip' && s.levers[i]) { s.pos[i] = 1 - s.pos[i]; s.levers[i].rotation.x = s.pos[i] ? 0.55 : Math.PI - 0.55; Fizz.Audio.play('switch', 0.6); return; }
      if (a === 'submit') return s.pos.join('') === s.ans.join('') ? 'solved' : 'wrong';
    },
    manual(r) {
      return '<h2>🎚️ Switches</h2><p>Count how many of the four lamps are <b>lit</b>. Set the switches (left to right) like this, then press the <b>red button</b>.</p><table><tr><th>Lit lamps</th><th>Switches</th></tr>' +
        r.switches.map((p, k) => `<tr><td><b>${k}</b></td><td style="font-size:20px">${p.map(v => v ? '⬆️' : '⬇️').join(' ')}</td></tr>`).join('') + '</table>';
    }
  });

  // KEYPAD: four buttons with raised shapes; press them in the manual's order
  function symShape(name, s) {
    const THREE = T(), sh = new THREE.Shape();
    if (name === 'circle') sh.absarc(0, 0, s, 0, Math.PI * 2, false);
    else if (name === 'triangle') { sh.moveTo(0, s); sh.lineTo(s * 0.95, -s * 0.75); sh.lineTo(-s * 0.95, -s * 0.75); sh.closePath(); }
    else if (name === 'square') { sh.moveTo(-s * 0.8, -s * 0.8); sh.lineTo(s * 0.8, -s * 0.8); sh.lineTo(s * 0.8, s * 0.8); sh.lineTo(-s * 0.8, s * 0.8); sh.closePath(); }
    else if (name === 'star') { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.42 : s; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); } sh.closePath(); }
    else if (name === 'heart') { sh.moveTo(0, -s * 0.9); sh.bezierCurveTo(s * 1.3, -s * 0.1, s * 0.7, s * 1.1, 0, s * 0.45); sh.bezierCurveTo(-s * 0.7, s * 1.1, -s * 1.3, -s * 0.1, 0, -s * 0.9); }
    else if (name === 'cross') { const a = s * 0.32; sh.moveTo(-a, s); sh.lineTo(a, s); sh.lineTo(a, a); sh.lineTo(s, a); sh.lineTo(s, -a); sh.lineTo(a, -a); sh.lineTo(a, -s); sh.lineTo(-a, -s); sh.lineTo(-a, -a); sh.lineTo(-s, -a); sh.lineTo(-s, a); sh.lineTo(-a, a); sh.closePath(); }
    else if (name === 'moon') { sh.absarc(0, 0, s, Math.PI * 0.35, Math.PI * 1.65, false); sh.absarc(s * 0.45, 0, s * 0.78, Math.PI * 1.45, Math.PI * 0.55, true); }
    else { sh.moveTo(0, s); sh.lineTo(s * 0.75, 0); sh.lineTo(0, -s); sh.lineTo(-s * 0.75, 0); sh.closePath(); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false, curveSegments: 16 }); return g;
  }
  defMod('KeypadModule', 'Bomb module: Keypad', 'Four buttons with raised shapes (people who see only outlines can feel them). Press them in the order the manual lists.', {
    gen(rt, m, R, r) {
      const THREE = T(), st = m.st, W = st.W, H = st.H;
      const syms = shuffle(R, SYMS.map(s => s[0])).slice(0, 4);
      const order = r.keypad.filter(s => syms.includes(s));
      st.k = { syms, order, step: 0, keys: [] };
      syms.forEach((sy, i) => {
        const x = (i % 2 ? 1 : -1) * W * 0.18, y = (i < 2 ? 1 : -1) * H * 0.17 - H * 0.02;
        const key = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, H * 0.3, 0.024), mat('#e9e4d8', { roughness: 0.8 })); key.position.set(x, y, 0.015);
        const sym = new THREE.Mesh(symShape(sy, Math.min(W, H) * 0.08), mat('#20232a')); sym.position.set(0, 0, 0.012); key.add(sym);
        part(rt, m, key, 'key', i);
        st.k.keys.push(key);
      });
    },
    press(rt, m, name, i) { K6.act(rt, m, 'press', i); },
    act(rt, m, a, i) {
      const k = m.st.k, key = k.keys[i]; if (!key || key.userData.done) return;
      key.position.z = 0.009; setTimeout(() => { if (!key.userData.done) key.position.z = 0.015; }, 160);
      if (k.syms[i] === k.order[k.step]) { k.step++; key.userData.done = true; key.material = key.material.clone(); key.material.emissive.set('#2fdc5a'); key.material.emissiveIntensity = 0.5; return k.step >= 4 ? 'solved' : undefined; }
      k.step = 0; for (const kk of k.keys) { kk.userData.done = false; kk.position.z = 0.015; if (kk.material.emissive) kk.material.emissive.set('#000000'); }
      return 'wrong';
    },
    manual(r) {
      return '<h2>🔣 Keypad</h2><p>Find the four shapes on the keypad in this list. Press them in the order they appear here (skip the ones that aren\'t on the keypad).</p><p class="fz6-sym">' +
        r.keypad.map((s, i) => `<b>${i + 1}.</b> ${SYMS.find(x => x[0] === s)[1]} <small>${s}</small>`).join('&nbsp;&nbsp; ') + '</p><p><small>A mistake resets the keypad.</small></p>';
    }
  });

  // SLIDER: a coloured screen with a number; move the knob to the right notch, then lock it
  defMod('SliderModule', 'Bomb module: Slider', 'A coloured screen with a number, and a slider with 5 notches. Use the arrows to move the knob to the manual\'s notch, then press the lock button.', {
    gen(rt, m, R, r) {
      const THREE = T(), st = m.st, W = st.W, H = st.H;
      const col = pick(R, LEDS), num = 1 + Math.floor(R() * 9), ans = r.slider[col][Math.floor((num - 1) / 3)];
      let pos = 1 + Math.floor(R() * 5);
      st.sl = { col, num, ans, pos };
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
      g.fillStyle = COLORS[col]; g.fillRect(0, 0, 256, 128); g.fillStyle = col === 'yellow' ? '#222' : '#fff'; g.font = 'bold 96px "Nunito", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), 128, 70);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.6, H * 0.3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(0, H * 0.24, 0.012); st.parts.add(screen);
      const tw = W * 0.56;
      const track = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.014, 0.01), mat('#111')); track.position.set(0, -H * 0.06, 0.012); st.parts.add(track);
      for (let i = 0; i < 5; i++) { const tick = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.04, 0.006), mat('#888')); tick.position.set(-tw / 2 + i * tw / 4, -H * 0.06 - 0.035, 0.012); st.parts.add(tick); }
      st.sl.tw = tw;
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.065, 0.03), mat('#e0e3e8', { metalness: 0.6, roughness: 0.3 })); knob.position.set(-tw / 2 + (pos - 1) * tw / 4, -H * 0.06, 0.025); st.parts.add(knob); st.sl.knob = knob;
      for (const d of [-1, 1]) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 3), mat('#ffb020')); ar.rotation.z = -d * Math.PI / 2; ar.position.set(d * W * 0.38, -H * 0.06, 0.02); part(rt, m, ar, 'arrow', d, [0.07, 0.07, 0.06]); }
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 24), mat('#2a7bff')); lock.rotation.x = Math.PI / 2; lock.position.set(0, -H * 0.32, 0.02); part(rt, m, lock, 'lock', 0);
    },
    press(rt, m, name, i) { K6.act(rt, m, name === 'lock' ? 'lock' : 'move', i); },
    act(rt, m, a, d) {
      const s = m.st.sl;
      if (a === 'move') { s.pos = clamp(s.pos + (d > 0 ? 1 : -1), 1, 5); s.knob.position.x = -s.tw / 2 + (s.pos - 1) * s.tw / 4; Fizz.Audio.play('click', 0.5); return; }
      if (a === 'lock') return s.pos === s.ans ? 'solved' : 'wrong';
    },
    manual(r) {
      return '<h2>🎛️ Slider</h2><p>Look at the screen\'s <b>colour</b> and <b>number</b>. Move the knob to the notch below (notches count <b>from the left</b>, 1 to 5), then press the <b>blue lock</b>.</p><table><tr><th>Screen</th><th>1–3</th><th>4–6</th><th>7–9</th></tr>' +
        LEDS.map(c => `<tr><td>${sw(c)}</td>${r.slider[c].map(v => `<td><b>${v}</b></td>`).join('')}</tr>`).join('') + '</table>';
    }
  });

  // BRAILLE: raised dots only touchers can feel, a coloured light, four buttons
  defMod('BrailleModule', 'Bomb module: Braille', 'A number written in raised Braille dots. Only roles that can touch can feel the dots. With the light\'s colour, the manual says which of the four buttons to press.', {
    gen(rt, m, R, r) {
      const THREE = T(), st = m.st, W = st.W, H = st.H;
      const d = 1 + Math.floor(R() * 9), led = pick(R, LEDS), ans = r.braille[d][led];
      st.br = { d, led, ans };
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.01), mat('#c9c2b3', { roughness: 0.9 })); plate.position.set(-W * 0.18, H * 0.12, 0.012); st.parts.add(plate);
      const dots = new THREE.Group(); dots.position.copy(plate.position); dots.position.z += 0.006;
      for (const k of BRAILLE[d]) { const col = k <= 3 ? 0 : 1, row = (k - 1) % 3; const dot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#c9c2b3', { roughness: 0.9 })); dot.rotation.x = Math.PI / 2; dot.position.set((col - 0.5) * 0.035, (1 - row) * 0.035, 0); dots.add(dot); }
      st.parts.add(dots); st.dots = dots; dots.visible = K6.can(rt, 'touch');
      const ledM = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), mat(COLORS[led], { emissive: COLORS[led], emissiveIntensity: 1.6 })); ledM.position.set(W * 0.2, H * 0.14, 0.02); st.parts.add(ledM);
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 20), mat('#d7d9de', { metalness: 0.4 })); b.rotation.x = Math.PI / 2; b.position.set((i - 1.5) * W * 0.2, -H * 0.28, 0.018); part(rt, m, b, 'button', i); }
    },
    press(rt, m, name, i) { K6.act(rt, m, 'press', i); },
    act(rt, m, a, i) { if (a === 'press') return i + 1 === m.st.br.ans ? 'solved' : 'wrong'; },
    manual(r) {
      const cell = n => '<span class="fz6-bc">' + [1, 4, 2, 5, 3, 6].map(k => `<i class="fz6-dot${BRAILLE[n].includes(k) ? ' on' : ''}"></i>`).join('') + '</span>';
      let h = '<h2>⠿ Braille</h2><p>Only someone with hands on the bomb can feel the dots. Match the dots to a number:</p><p>' + Object.keys(BRAILLE).map(n => `<span style="display:inline-block;text-align:center;margin:2px 6px">${cell(+n)}<br><b>${n}</b></span>`).join('') + '</p>';
      h += '<p>Then press this button (counting <b>from the left</b>):</p><table><tr><th>Number</th>' + LEDS.map(c => `<th>${sw(c)} light</th>`).join('') + '</tr>' + Object.keys(BRAILLE).map(n => `<tr><td><b>${n}</b></td>${LEDS.map(c => `<td>${r.braille[n][c]}</td>`).join('')}</tr>`).join('') + '</table>';
      return h;
    }
  });

  /* ---------------- the manual ---------------- */
  K.def('Manual', {
    label: 'Bomb manual', cat: 'Puzzles', icon: 'book', color: '#ff9d2e',
    desc: 'A book that explains how to solve every bomb module in the scene. It writes itself from the bomb\'s rules. Choose who is allowed to read it.',
    defaults: { title: 'Bomb Defusal Manual', roles: '', key: 'h' },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'roles', label: 'Who can read it (role names, comma between; empty = everyone)', type: 'text' }, { k: 'key', label: 'Key to open it from anywhere', type: 'text' }],
    interact(rt, o, c, st) { openManual(rt, o, c); },
    prompt: () => 'Read the manual'
  });
  function openManual(rt, o, c) {
    css();
    if (!K.canUse(rt, o)) { K.toast(rt, `📕 Only ${(c.roles || 'someone else').split(',').join(' or ')} can read the manual`); return; }
    const k = rt.kit; if (S(rt).manual) return;
    const b = bombs(rt)[0], r = rules(b ? b.c.manual : 7);
    const present = MOD_TYPES.filter(t => S(rt).mods.some(m => m.type === t));
    const pages = ['<h2>📕 ' + esc(c.title || 'Manual') + '</h2><p>Stay calm. One instruction at a time. Say it back before anyone cuts, presses or flips.</p><h3>On this bomb</h3><ul>' + present.map(t => '<li>' + K.specs[t].label.replace('Bomb module: ', '') + '</li>').join('') + '</ul><p><small>Use ← → (or A / D) to turn pages.</small></p>'].concat(present.map(t => MODS[t].manual(r)));
    let i = 0;
    const box = mk('div', 'fz6-manual'), book = mk('div', 'book'), pg = mk('div', 'pg'), lab = mk('span');
    const show = () => { pg.innerHTML = pages[i]; lab.textContent = `Page ${i + 1} of ${pages.length}`; Fizz.Audio.play('whoosh', 0.25); };
    const close = () => { box.remove(); S(rt).manual = null; k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== entry); };
    const go = d => { i = clamp(i + d, 0, pages.length - 1); show(); };
    book.append(pg, mk('div', 'nav', btn('← Back', () => go(-1)), lab, btn('Next →', () => go(1)), btn('✕ Close', close)));
    box.append(book); box.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === box) close(); });
    const entry = { el: box, close, onKey: key => { if (key === 'arrowleft' || key === 'left' || key === 'a') { go(-1); return true; } if (key === 'arrowright' || key === 'right' || key === 'd') { go(1); return true; } if (key === 'escape' || key === String(c.key || 'h').toLowerCase()) { close(); return true; } return true; } };
    k.ui.appendChild(box); k.modal++; k.modals.push(entry); S(rt).manual = entry;
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* */ }
    show();
  }
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[ch]));
  // moves from each player are numbered, so everyone applies them in the same order even if the internet shuffles them
  function inOrder(rt, d) {
    const p = P(rt), from = String(d.from), seen = (p.lastSeq = p.lastSeq || {}), wait = (p.waiting = p.waiting || {});
    const q = +d.q || 0;
    if (!q) { runAct(rt, d); return; }
    if (seen[from] === undefined) seen[from] = q - 1;
    if (q <= seen[from]) return;
    (wait[from] = wait[from] || []).push(Object.assign({ at: now() }, d));
    flush(rt, from);
    if (wait[from].length) setTimeout(() => flush(rt, from, true), 2200);
  }
  function flush(rt, from, force) {
    const p = P(rt), seen = p.lastSeq, list = (p.waiting[from] || []).sort((a, b) => a.q - b.q);
    while (list.length && (list[0].q === seen[from] + 1 || (force && now() - list[0].at > 2000))) { const d = list.shift(); seen[from] = d.q; runAct(rt, d); }
  }
  function runAct(rt, d) {
    const mod = S(rt).mods.find(x => x.o.name === d.m && !x.o.destroyed); if (!mod) return;
    const b = bombOf(rt, mod); if (b && b.st.round === d.r) applyAct(rt, mod, b, d.a, d.v);
  }
  K6.state = rt => S(rt);
  K6.openManual = rt => { const e = rt.kit.entries.find(x => x.c.type === 'Manual'); if (e) openManual(rt, e.o, e.c); };

  /* =====================================================================
   * wiring it all into the game loop
   * ===================================================================== */
  K.hook('attach', rt => {
    css(); wrapEmote(); addSettings();
    if (!rt._k6r && rt.requestRestart) { rt._k6r = true; const orig = rt.requestRestart.bind(rt); rt.requestRestart = function () { const p = P(rt); p.restarting = true; if (rt.net && rt.net.meta) rt.net.meta = Object.assign({}, rt.net.meta, { ready: false }); return orig.apply(rt, arguments); }; }
  });
  K.hook('start', rt => {
    const p = P(rt);
    // a game without a lobby starts right away; after the lobby, later scenes start right away too
    for (const b of bombs(rt)) {
      const startNow = !String(b.c.startOn || '').trim() || !hasLobby(rt) || (p.started && !p.restarting);
      if (startNow) K6.arm(rt, b, { at: p.started && p.startAt && K6.now(rt) - p.startAt < 5000 ? p.startAt : K6.now(rt) });
    }
    S(rt).roleOnlyDirty = true;
  });
  K.hook('pre', (rt, dt) => {
    if (!rt.kit) return;
    lobbyTick(rt);
    voiceTick(rt, dt);
  });
  K.hook('post', (rt, dt) => {
    if (!rt.kit) return;
    const s = S(rt);
    visionTick(rt); hearTick(rt);
    if (s.roleOnlyDirty) { s.roleOnlyDirty = false; applyRoleOnly(rt); }
    if (K6.roles(rt).length || P(rt).voice) hudTick(rt);
    if (s.bombs.length) bombTick(rt);
    if (s.parts.length) hoverTick(rt);
    pointTick(rt); bubbleTick(rt);
  });
  K.hook('pointer', (rt, ndc) => partClick(rt, ndc));
  K.hook('key', (rt, key) => {
    const k = rt.kit; if (!k || k.modal || k.chatInput || rt.ended) return false;
    if (key === 'e' && document.pointerLockElement && partClick(rt, { x: 0, y: 0 })) return true;
    if (key === 'g' && rt.net && slap(rt)) return true;
    const man = k.entries.find(e => e.c.type === 'Manual' && String(e.c.key || '').toLowerCase() === key);
    if (man) { openManual(rt, man.o, man.c); return true; }
    return false;
  });
  K.hook('message', (rt, m, data) => {
    if (typeof m !== 'string') return;
    if (rt.k6 && !m.startsWith('__fz6 ')) for (const b of bombs(rt)) if (!b.st.armed && String(b.c.startOn || '').trim() && L.sameText(m, String(b.c.startOn).trim())) K6.arm(rt, b, { at: P(rt).startAt || K6.now(rt) });
    if (!m.startsWith('__fz6 ') || !data || typeof data !== 'object') return;
    if (data.from === myId(rt)) return;
    if (m === '__fz6 act') inOrder(rt, data); else if (m === '__fz6 emote') showRemoteEmote(rt, data.from, String(data.e || 'wave'));
    else if (m === '__fz6 slap') { if (rt.net && data.to === rt.net.id) gotSlapped(rt, data); else Fizz.Audio.play('punch', 0.4); }
    else if (m === '__fz6 noise') K6.noise(rt, data.secs, true);
  });
  K.hook('dispose', rt => {
    const s = rt.k6;
    if (s) {
      closeLobby(rt, true);
      if (s.hud) s.hud.remove(); if (s.hand) s.hand.remove();
      for (const x of s.bubbles || []) x.b.remove();
      for (const L3 of s.lines.values()) { try { rt.scene.remove(L3.g); } catch (e) { /* */ } }
      if (s.outline) s.outline.target.dispose();
      for (const b of s.bombs) if (b.st.hud) b.st.hud.remove();
    }
    rt.k6 = null; rt.renderOverride = null;
    if (rt.canvas) rt.canvas.style.filter = '';
    if (rt.overlay) rt.overlay.classList.remove('fz6-noread');
  });
  // the game stopped for good: hang up the voice calls and switch off the microphone
  K6.shutdown = function (rt) {
    const p = rt.k6p; if (!p) return;
    const V = p.voice;
    if (V) { for (const pid of [...V.peers.keys()]) closePeer(V, pid); if (V.stream) V.stream.getTracks().forEach(t => t.stop()); if (V.ctx) V.ctx.close().catch(() => {}); if (V.unwake) V.unwake(); }
    hearReset();
    rt.k6p = null;
  };

  /* =====================================================================
   * commands for scripts
   * ===================================================================== */
  K.command((rt, def) => {
    const txt = a => a === undefined || a === null ? '' : L.toText(a);
    def('myRole', () => P(rt).roleName || '', { global: true });
    def('setRole', (ctx, t, a) => { K6.setRole(rt, txt(a[0])); }, { global: true });
    def('roleOf', (ctx, t, a) => K6.roleOf(rt, txt(a[0])) || '', { global: true });
    def('canTouch', () => K6.can(rt, 'touch'), { global: true });
    def('canTalk', () => K6.can(rt, 'speak'), { global: true });
    def('canHear', () => K6.can(rt, 'hear'), { global: true });
    def('canRead', () => K6.can(rt, 'read'), { global: true });
    def('sharedRandom', (ctx, t, a) => K6.random(rt, Math.round(+a[0] || 1), Math.round(+(a[1] === undefined ? 10 : a[1]))), { global: true });
    def('roomCode', () => P(rt).room || '', { global: true });
    def('openLobby', () => { K6.openLobby(rt); }, { global: true });
    def('loudNoise', (ctx, t, a) => { K6.noise(rt, a[0] === undefined ? 4 : +a[0]); }, { global: true });
    def('openManual', () => { K6.openManual(rt); }, { global: true });
    def('armBomb', (ctx, t, a) => { const b = bombs(rt)[0]; if (b) K6.arm(rt, b, a[0] !== undefined ? { time: +a[0] } : {}); }, { global: true });
    def('bombTimeLeft', () => Math.ceil(K6.timeLeft(rt)), { global: true });
    def('bombMistakes', () => { const b = bombs(rt)[0]; return b ? b.st.strikes : 0; }, { global: true });
    def('addBombTime', (ctx, t, a) => { const b = bombs(rt)[0]; if (b) b.st.time += +a[0] || 0; }, { global: true });
    def('explodeBomb', () => { const b = bombs(rt)[0]; if (b) explode(rt, b); }, { global: true });
    def('defuseBomb', () => { const b = bombs(rt)[0]; if (b) defused(rt, b); }, { global: true });
    def('slap', () => { slap(rt); }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit6', fn: FizzKit6Module });
FizzKit6Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
