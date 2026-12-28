/*!
 * Fizz Studio — gameplay kit, part 2
 * Lights that flicker, flashlights, fire, TVs, elevators, jumpscares, camera zones,
 * cars, whiteboards, seats, talking NPCs, branching dialogue, cutscenes, spawners,
 * weapons, shops, chess, multiplayer (Firebase) with proximity chat, and web/AI APIs.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit2Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, U = Fizz.Util, K = Fizz.Kit, el = K.el;
  const D2R = Math.PI / 180;
  const T = () => Fizz.libs.THREE;
  const byName = (list, name) => (list || []).find(x => x.id === name) || (list || []).find(x => L.sameText(x.name, name)) || null;
  const vec = a => new L.Vec(+a[0] || 0, +a[1] || 0, +a[2] || 0);
  const pcam = rt => rt.pcam || rt.camera;

  K.css2 = `
.fzk-dlg{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);width:min(760px,92%);pointer-events:auto}
.fzk-dlg .box{background:rgba(22,14,12,.92);border:2px solid rgba(255,255,255,.12);border-radius:18px;padding:18px 22px 16px;box-shadow:0 10px 30px rgba(0,0,0,.45);position:relative;min-height:84px}
.fzk-dlg .who{position:absolute;left:18px;top:-15px;background:#ff4f5a;color:#fff;font:400 18px "Lilita One",sans-serif;padding:3px 14px;border-radius:999px;box-shadow:0 3px 0 rgba(0,0,0,.3)}
.fzk-dlg .txt{font:700 19px/1.45 "Nunito",sans-serif;color:#fbf1e3;white-space:pre-wrap;min-height:28px}
.fzk-dlg .more{position:absolute;right:16px;bottom:8px;font-size:14px;color:#ffd23f;animation:fzkbob .8s infinite alternate}
@keyframes fzkbob{to{transform:translateY(4px)}}
.fzk-dlg .choices{display:grid;gap:7px;margin-top:12px}
.fzk-dlg .choices button{all:unset;cursor:pointer;background:#fff7ec;color:#2a1a12;border-radius:12px;padding:9px 14px;font:800 16px "Nunito",sans-serif;box-shadow:0 3px 0 rgba(0,0,0,.3);display:flex;gap:10px;align-items:center}
.fzk-dlg .choices button:hover{background:#ffd23f}
.fzk-dlg .choices button b{background:#2a1a12;color:#fff;border-radius:7px;min-width:22px;text-align:center;font:700 13px "JetBrains Mono",monospace;padding:2px 4px}
.fzk-dlg .choices button[disabled]{opacity:.45;cursor:not-allowed}
.fzk-subs{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);max-width:80%;background:rgba(0,0,0,.68);color:#fff;padding:7px 14px;border-radius:8px;font:700 18px/1.35 "Nunito",sans-serif;text-align:center;white-space:pre-wrap}
.fzk-subs i{font-style:normal;color:#ffd23f}
.fzk-bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s ease;z-index:2}
.fzk-bar.t{top:0}.fzk-bar.b{bottom:0}
.fzk-bar.on{height:11%}
.fzk-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3}
.fzk-title{position:absolute;left:0;right:0;top:40%;text-align:center;font:400 clamp(30px,6vw,64px)/1.05 "Lilita One",sans-serif;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.45);animation:fzktitle 3s forwards;z-index:4;white-space:pre-wrap}
.fzk-title small{display:block;font:800 15px "Nunito",sans-serif;letter-spacing:.3em;text-transform:uppercase;opacity:.8;margin-bottom:8px}
@keyframes fzktitle{0%{opacity:0;transform:translateY(12px)}12%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}
.fzk-skip{position:absolute;right:58px;top:20px;font:800 12px "Nunito",sans-serif;opacity:.6;z-index:4}
.fzk-cine .fzk-hotbar,.fzk-cine .fzk-stats,.fzk-cine .fzk-money,.fzk-cine .fzk-prompt,.fzk-cine .fzk-hp,.fzk-cine .fzk-ammo,.fzk-cine .fzk-chat{opacity:0!important}
.fz-hotbar .fz-hint{bottom:128px}.fz-hotbar .fzk-prompt{bottom:80px}.fz-hotbar .fzk-subs{bottom:172px}
.fz-cine .fz-ui,.fz-cine .fz-hint,.fz-cine .fz-cross{opacity:0!important}
.fzk-scare{position:absolute;inset:0;display:grid;place-items:center;background:#000;z-index:6;overflow:hidden}
.fzk-scare img{width:92%;height:92%;object-fit:contain;animation:fzkscare .12s infinite alternate}
@keyframes fzkscare{from{transform:scale(1.25) translate(-1.5%,1%) rotate(-2deg)}to{transform:scale(1.4) translate(1.5%,-1%) rotate(2deg)}}
.fzk-scare b{position:absolute;bottom:12%;left:0;right:0;text-align:center;font:400 44px "Lilita One",sans-serif;color:#ff4f5a;text-shadow:0 3px 0 #000}
.fzk-panel{border-radius:18px;padding:16px;min-width:220px;box-shadow:0 12px 30px rgba(0,0,0,.6);text-align:center}
.fzk-panel h4{margin:0 0 4px;font:400 22px "Lilita One",sans-serif}
.fzk-panel .disp{font:700 26px "JetBrains Mono",monospace;margin:4px auto 12px;padding:4px 10px;border-radius:8px;display:inline-block;min-width:80px}
.fzk-panel .btns{display:grid;gap:8px}
.fzk-panel button{border:0;border-radius:999px;padding:10px 14px;font:800 15px "Nunito",sans-serif;cursor:pointer}
.e-modern{background:linear-gradient(#e7ebef,#b9c1c9);color:#1b2330}.e-modern .disp{background:#111;color:#ff6b3d}.e-modern button{background:#fff;box-shadow:0 3px 0 #7d8894}
.e-old{background:linear-gradient(#cdb48a,#9c7f52);color:#2a1a0a}.e-old .disp{background:#2a1a0a;color:#ffc65a}.e-old button{background:#f4e2bd;box-shadow:0 3px 0 #6b5230;font-family:"Lilita One",sans-serif}
.e-rusted{background:linear-gradient(#7a4a2a,#3e2414);color:#f3c99a}.e-rusted .disp{background:#140a04;color:#ff4f3a}.e-rusted button{background:#9a6a44;color:#1a0d04;box-shadow:0 3px 0 #2a1608}
.fzk-shop{background:#fff7ec;color:#2a1a12;border-radius:20px;padding:20px;width:min(520px,92%);box-shadow:0 10px 0 rgba(0,0,0,.25)}
.fzk-shop h2{margin:0 0 4px;font:400 28px "Lilita One",sans-serif}
.fzk-shop .row{display:flex;align-items:center;gap:10px;background:#efe2cf;border-radius:12px;padding:8px 12px;margin-top:8px}
.fzk-shop .row .ic{font-size:26px;width:34px;text-align:center}
.fzk-shop .row .nm{flex:1;font-weight:800}
.fzk-shop .row button{border:0;border-radius:999px;padding:7px 14px;background:#ff4f5a;color:#fff;font:400 16px "Lilita One",sans-serif;cursor:pointer}
.fzk-shop .row button[disabled]{background:#b9a48f;cursor:not-allowed}
.fzk-shop .wallet{font:800 15px "Nunito",sans-serif;color:#6b5446}
.fzk-ask{background:#fff7ec;color:#2a1a12;border-radius:20px;padding:22px;width:min(440px,92%);box-shadow:0 10px 0 rgba(0,0,0,.25);text-align:center}
.fzk-ask h3{margin:0 0 12px;font:400 26px "Lilita One",sans-serif}
.fzk-ask input{width:100%;font:700 18px "Nunito",sans-serif;padding:10px 14px;border-radius:12px;border:2px solid #d9c6ad;outline:none;box-sizing:border-box}
.fzk-ask .opts{display:grid;gap:8px}
.fzk-ask button{border:0;border-radius:999px;padding:10px 18px;background:#ff4f5a;color:#fff;font:400 18px "Lilita One",sans-serif;cursor:pointer;margin-top:10px}
.fzk-ask .opts button{margin:0;background:#2a1a12}
.fzk-chat{position:absolute;left:14px;bottom:84px;width:min(360px,60%);display:grid;gap:4px;pointer-events:none}
.fzk-chat .m{background:rgba(10,6,5,.6);padding:5px 10px;border-radius:10px;font:700 14px "Nunito",sans-serif;transition:opacity 1s;word-wrap:break-word}
.fzk-chat .m b{color:#ffd23f}
.fzk-chat input{pointer-events:auto;font:700 15px "Nunito",sans-serif;padding:8px 12px;border-radius:10px;border:2px solid #ffd23f;background:rgba(10,6,5,.85);color:#fff;outline:none}
.fzk-tag{position:absolute;left:0;top:0;font:800 13px "Nunito",sans-serif;background:rgba(10,6,5,.65);padding:2px 9px;border-radius:999px;white-space:nowrap}
.fzk-ammo{position:absolute;right:20px;bottom:20px;font:400 30px "Lilita One",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.fzk-ammo small{font-size:16px;opacity:.7}
.fzk-hit{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;pointer-events:none;opacity:0;transition:opacity .15s}
.fzk-hit:before,.fzk-hit:after{content:"";position:absolute;left:50%;top:0;width:2px;height:100%;background:#fff;transform:rotate(45deg)}
.fzk-hit:after{transform:rotate(-45deg)}
.fzk-chess{position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:rgba(10,6,5,.75);padding:7px 10px 7px 16px;border-radius:999px;pointer-events:auto;font:800 15px "Nunito",sans-serif}
.fzk-chess button{border:0;border-radius:999px;padding:6px 12px;background:#fbf1e3;color:#2a1a12;font:800 13px "Nunito",sans-serif;cursor:pointer}
.fzk-speed{position:absolute;right:22px;bottom:22px;font:400 34px "Lilita One",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.5)}
.fzk-speed small{font-size:15px}
`;

  /* =================================================================
   * Camera helpers and who controls the camera this frame
   * ================================================================= */
  function objCamPose(rt, o) {
    const THREE = T();
    const pos = o.node.getWorldPosition(new THREE.Vector3());
    const quat = o.node.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
    const cc = U.comp(o.data, 'Camera');
    return { pos, quat, fov: cc ? (+cc.fov || 60) : 60 };
  }
  function lookQuat(from, to) {
    const THREE = T();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0)));
  }
  function centerOf(o) {
    const THREE = T();
    const b = new THREE.Box3().setFromObject(o.node);
    return b.isEmpty() ? o.node.getWorldPosition(new THREE.Vector3()) : b.getCenter(new THREE.Vector3());
  }
  function headOf(o) {
    const THREE = T();
    const b = new THREE.Box3().setFromObject(o.node);
    if (b.isEmpty()) return o.node.getWorldPosition(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    c.y = b.max.y - Math.min(0.35, (b.max.y - b.min.y) * 0.15);
    return c;
  }
  K.objCamPose = objCamPose; K.lookQuat = lookQuat; K.headOf = headOf;
  /** The runtime asks this every frame. Returns a camera pose, or null for the normal game camera. */
  K.cameraPose = function (rt, dt) {
    const k = rt.kit;
    if (!k) return null;
    if (k.camScare) return k.camScare;
    if (k.cine && k.cine.pose) return k.cine.pose;
    if (k.camHide) {
      const THREE = T(), h = k.camHide;
      h.yaw = U.clamp((h.yaw || 0) - rt.mouse.dx * 0.002, -0.7, 0.7);
      h.pitch = U.clamp((h.pitch || 0) - rt.mouse.dy * 0.002, -0.45, 0.45);
      const q = h.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(h.pitch, h.yaw, 0, 'YXZ')));
      return { pos: h.pos, quat: q, fov: 62, key: 'hide', blend: 0.25, blendBack: 0.25 };
    }
    if (k.chess && k.chess.pose) return k.chess.pose;
    if (k.seated && k.seated.pose) return k.seated.pose;
    if (k.driving && k.driving.pose) return k.driving.pose;
    const camFor = (z, key) => {
      if (!z || !z.o || z.o.destroyed) return null;
      const p = objCamPose(rt, z.o);
      if (z.look && rt.player) { const tp = rt.player.node.getWorldPosition(new (T().Vector3)()); tp.y += 0.5; p.quat = lookQuat(p.pos, tp); }
      p.key = key + z.o.id; p.blend = z.blend || 0; p.blendBack = z.blend || 0;
      return p;
    };
    return camFor(k.zoneCam, 'zone:') || camFor(k.useCam, 'use:') || null;
  };

  /* =================================================================
   * Flickering lights and the flashlight
   * ================================================================= */
  function noise(t) { return Math.sin(t * 1.7) * 0.5 + Math.sin(t * 3.3 + 1.3) * 0.3 + Math.sin(t * 7.1 + 2.1) * 0.2; }
  K.hook('attach', (rt, created) => {
    for (const o of created) {
      const lc = U.comp(o.data, 'Light');
      const l = o.node.userData.light;
      if (!lc || !l) continue;
      o.lightBase = l.intensity;
      if (lc.flicker && lc.flicker !== 'none') (rt.kit.flickers = rt.kit.flickers || []).push({ o, mode: lc.flicker, speed: +lc.flickerSpeed || 1, t: Math.random() * 10 });
    }
  });
  function flickerValue(mode, f, dt) {
    f.t += dt * f.speed;
    const t = f.t;
    switch (mode) {
      case 'candle': return 0.82 + 0.18 * noise(t * 4);
      case 'broken': { f.cd = (f.cd || 0) - dt; if (f.cd <= 0) { f.off = Math.random() < 0.35; f.cd = f.off ? 0.04 + Math.random() * 0.12 : 0.2 + Math.random() * 2.5; } return f.off ? 0.05 : 1; }
      case 'strobe': return Math.floor(t * 10) % 2 ? 1 : 0;
      case 'pulse': return 0.55 + 0.45 * Math.sin(t * 3);
      case 'dying': { f.cd = (f.cd || 0) - dt; if (f.cd <= 0) { f.off = Math.random() < 0.6; f.cd = f.off ? 0.05 + Math.random() * 0.4 : 0.05 + Math.random() * 0.6; } return f.off ? 0 : 0.4 + Math.random() * 0.2; }
      case 'scary': default: {
        f.cd = (f.cd || 0) - dt;
        if (f.cd <= 0) { f.phase = (f.phase + 1 || 1) % 3; f.cd = f.phase === 0 ? 2 + Math.random() * 4 : f.phase === 1 ? 0.6 + Math.random() * 0.8 : 0.4 + Math.random() * 1.2; }
        if (f.phase === 1) return Math.random() < 0.5 ? 0 : 1;
        if (f.phase === 2) return 0.02;
        return 1;
      }
    }
  }
  K.hook('pre', (rt, dt) => {
    const k = rt.kit;
    if (k.flickers && k.flickers.length) {
      for (const f of k.flickers) {
        if (f.o.destroyed) { f.dead = true; continue; }
        const l = f.o.node.userData.light; if (!l) continue;
        if (f.until !== undefined) { f.until -= dt; if (f.until <= 0) { l.intensity = f.o.lightBase * (f.o.lightOff ? 0 : 1); f.dead = true; continue; } }
        l.intensity = f.o.lightOff ? 0 : f.o.lightBase * flickerValue(f.mode, f, dt);
        const m = f.o.node.userData.mesh;
        if (m && m.material && m.material.emissive && f.o.mr && f.o.mr.style === 'glow') m.material.emissiveIntensity = l.intensity / Math.max(0.001, f.o.lightBase);
      }
      k.flickers = k.flickers.filter(f => !f.dead);
    }
    flashlight(rt, dt);
  });
  K.flickerLight = function (rt, o, secs, mode) {
    if (!o.node.userData.light) return false;
    if (o.lightBase === undefined) o.lightBase = o.node.userData.light.intensity;
    const k = rt.kit; k.flickers = k.flickers || [];
    k.flickers = k.flickers.filter(f => !(f.o === o && f.until !== undefined));
    k.flickers.push({ o, mode: mode || 'scary', speed: 1, t: 0, until: secs || 2, phase: 0, cd: 0 });
    return true;
  };
  K.setLight = function (rt, o, on) {
    const l = o.node.userData.light; if (!l) return false;
    if (o.lightBase === undefined) o.lightBase = l.intensity;
    o.lightOff = !on; l.intensity = on ? o.lightBase : 0;
    return true;
  };
  function flashlight(rt, dt) {
    const p = rt.player;
    const k = rt.kit;
    if (!p || p.destroyed || !p.pc || !p.pc.flashlight || p.pc.flashlight === 'none') { if (k.flash) k.flash.visible = false; return; }
    const THREE = T();
    if (!k.flash) {
      const s = new THREE.SpotLight(p.pc.flashColor || '#fff4d6', 60 * (+p.pc.flashBrightness || 1.2), 28, 0.5, 0.55, 1.6);
      s.castShadow = true; s.shadow.mapSize.set(512, 512); s.shadow.bias = -0.002;
      rt.scene.add(s); rt.scene.add(s.target);
      k.flash = s; k.flashOn = p.pc.flashlight !== 'toggle';
      k.flashLag = new THREE.Quaternion();
    }
    const s = k.flash, cam = pcam(rt);
    let on = k.flashOn && !k.camHide;
    const bat = rt.kit.statsComp && (rt.kit.statsComp.stats || []).find(x => /^battery$/i.test(x.name));
    if (bat && on) { K.addStat(rt, bat.name, -dt * 1.5); if (K.getStat(rt, bat.name) <= 0) on = false; }
    s.visible = on;
    if (!on) return;
    k.flashLag.slerp(cam.quaternion, 1 - Math.exp(-14 * dt));
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(k.flashLag);
    s.position.copy(cam.position).add(new THREE.Vector3(0.18, -0.2, 0).applyQuaternion(cam.quaternion));
    s.target.position.copy(s.position).addScaledVector(dir, 10);
  }
  K.toggleFlashlight = function (rt) { if (!rt.kit.flash) { if (rt.player && rt.player.pc && rt.player.pc.flashlight === 'none') rt.player.pc.flashlight = 'toggle'; flashlight(rt, 0); } rt.kit.flashOn = !rt.kit.flashOn; Fizz.Audio.play('switch', 0.6); };
  K.hook('key', (rt, key) => {
    const p = rt.player;
    if (key === 'f' && p && p.pc && p.pc.flashlight === 'toggle' && !rt.kit.modal) { K.toggleFlashlight(rt); return false; }
    return false;
  });

  /* =================================================================
   * Fire
   * ================================================================= */
  let softTexture = null;
  function softTex() {
    if (softTexture) return softTexture;
    const THREE = T();
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    softTexture = new THREE.CanvasTexture(c);
    return softTexture;
  }
  function particleMaterial(additive) {
    const THREE = T();
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: softTex() }, scale: { value: 300 } },
      vertexShader: 'attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float scale; void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / max(0.2, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); }',
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
  }
  const FIRE_COLORS = { orange: ['#fff6c8', '#ffc247', '#ff6a1f', '#a8170a'], blue: ['#eef8ff', '#8fdcff', '#2f7dff', '#14237a'], green: ['#f2ffe4', '#a8ff70', '#33d150', '#0d5e22'], purple: ['#fff0ff', '#e690ff', '#9a3cff', '#3d0b78'], white: ['#ffffff', '#e9f1ff', '#9fb4d6', '#55607a'] };
  function makeSystem(n, additive) {
    const THREE = T();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('rgba', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    const pts = new THREE.Points(g, particleMaterial(additive));
    pts.frustumCulled = false;
    return { pts, n, vel: new Float32Array(n * 3), age: new Float32Array(n).map(() => Math.random()), life: new Float32Array(n).map(() => 0.5 + Math.random() * 0.6), kind: new Uint8Array(n) };
  }
  K.def('Fire', {
    label: 'Fire', cat: 'Effects', icon: 'sparkle', color: 'var(--orange)',
    desc: 'Flickering flames with glowing embers, smoke and a warm light. Can hurt the player.',
    defaults: { size: 1, color: 'orange', smoke: true, light: true, brightness: 1, sound: true, hurts: 0, startOn: true, message: '' },
    fields: [
      { k: 'size', label: 'Size', type: 'number', step: 0.1, min: 0.1 },
      { k: 'color', label: 'Color', type: 'select', options: () => [['orange', 'Normal (orange)'], ['blue', 'Blue (gas)'], ['green', 'Green (magic)'], ['purple', 'Purple (spooky)'], ['white', 'White (ghost)']] },
      { k: 'smoke', label: 'Smoke', type: 'bool', text: 'Show smoke' }, { k: 'light', label: 'Light', type: 'bool', text: 'Glows and lights up things' },
      { k: 'brightness', label: 'Brightness', type: 'number', step: 0.1, min: 0 }, { k: 'sound', label: 'Crackle', type: 'bool', text: 'Crackling sound nearby' },
      { k: 'hurts', label: 'Hurts / second', type: 'number', step: 5, min: 0 },
      { k: 'startOn', label: 'Burning', type: 'bool', text: 'Burning at the start' }, { k: 'message', label: 'Toggle message', type: 'text', hint: 'This message turns it on or off' }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      const s = Math.max(0.1, +c.size || 1);
      st.flames = makeSystem(Math.round(80 * Math.min(3, s)), true);
      st.flames.pts.renderOrder = 3;
      o.node.add(st.flames.pts);
      if (c.smoke !== false) { st.smoke = makeSystem(Math.round(26 * Math.min(3, s)), false); st.smoke.pts.renderOrder = 2; o.node.add(st.smoke.pts); }
      if (c.light !== false) {
        const pal = FIRE_COLORS[c.color] || FIRE_COLORS.orange;
        st.light = new THREE.PointLight(pal[1], 26 * s * (+c.brightness || 1), 9 * s, 1.6);
        st.light.position.set(0, 0.6 * s, 0);
        o.node.add(st.light);
      }
      st.cols = (FIRE_COLORS[c.color] || FIRE_COLORS.orange).map(h => new THREE.Color(h));
      st.on = c.startOn !== false; st.amt = st.on ? 1 : 0; st.s = s; st.snd = 0;
      const ws = o.node.getWorldScale(new THREE.Vector3());
      st.inv = [1 / (ws.x || 1), 1 / (ws.y || 1), 1 / (ws.z || 1)];
      st.flames.pts.scale.set(st.inv[0], st.inv[1], st.inv[2]);
      if (st.smoke) st.smoke.pts.scale.set(st.inv[0], st.inv[1], st.inv[2]);
    },
    update(rt, o, c, st, dt) {
      st.amt += ((st.on ? 1 : 0) - st.amt) * Math.min(1, dt * 3);
      const s = st.s, cols = st.cols, scaleU = (rt.canvas.clientHeight || 600) * 0.5;
      const F = st.flames, P = F.pts.geometry.attributes.position.array, C = F.pts.geometry.attributes.rgba.array, Z = F.pts.geometry.attributes.size.array;
      F.pts.material.uniforms.scale.value = scaleU;
      const col = new (T().Color)();
      for (let i = 0; i < F.n; i++) {
        F.age[i] += dt / F.life[i];
        if (F.age[i] >= 1) {
          F.age[i] = 0;
          const ember = Math.random() < 0.1;
          F.kind[i] = ember ? 1 : 0;
          F.life[i] = ember ? 1.2 + Math.random() : 0.45 + Math.random() * 0.5;
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.28 * s;
          P[i * 3] = Math.cos(a) * r; P[i * 3 + 1] = Math.random() * 0.1 * s; P[i * 3 + 2] = Math.sin(a) * r;
          F.vel[i * 3] = -P[i * 3] * 0.9 + (Math.random() - 0.5) * (ember ? 1.2 : 0.2); F.vel[i * 3 + 1] = (ember ? 1.8 : 1.1 + Math.random() * 1.1) * Math.sqrt(s); F.vel[i * 3 + 2] = -P[i * 3 + 2] * 0.9 + (Math.random() - 0.5) * (ember ? 1.2 : 0.2);
        }
        const k = F.age[i];
        const sway = Math.sin(rt.time * 3 + i) * 0.15 * dt;
        P[i * 3] += (F.vel[i * 3] + sway) * dt; P[i * 3 + 1] += F.vel[i * 3 + 1] * dt; P[i * 3 + 2] += F.vel[i * 3 + 2] * dt;
        if (F.kind[i]) {
          col.copy(cols[1]); C[i * 4 + 3] = (1 - k) * st.amt; Z[i] = 0.05 * s;
        } else {
          const ci = Math.min(2.999, k * 3), j = Math.floor(ci);
          col.copy(cols[j]).lerp(cols[j + 1], ci - j);
          C[i * 4 + 3] = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.75 * st.amt;
          Z[i] = (0.55 - k * 0.35) * s;
        }
        C[i * 4] = col.r; C[i * 4 + 1] = col.g; C[i * 4 + 2] = col.b;
      }
      F.pts.geometry.attributes.position.needsUpdate = true; F.pts.geometry.attributes.rgba.needsUpdate = true; F.pts.geometry.attributes.size.needsUpdate = true;
      if (st.smoke) {
        const S2 = st.smoke, SP = S2.pts.geometry.attributes.position.array, SC = S2.pts.geometry.attributes.rgba.array, SZ = S2.pts.geometry.attributes.size.array;
        S2.pts.material.uniforms.scale.value = scaleU;
        for (let i = 0; i < S2.n; i++) {
          S2.age[i] += dt / (S2.life[i] * 3);
          if (S2.age[i] >= 1) { S2.age[i] = 0; SP[i * 3] = (Math.random() - 0.5) * 0.3 * s; SP[i * 3 + 1] = 0.7 * s; SP[i * 3 + 2] = (Math.random() - 0.5) * 0.3 * s; S2.vel[i * 3] = (Math.random() - 0.5) * 0.3; S2.vel[i * 3 + 1] = 0.7 + Math.random() * 0.5; S2.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3; }
          const k = S2.age[i];
          SP[i * 3] += S2.vel[i * 3] * dt; SP[i * 3 + 1] += S2.vel[i * 3 + 1] * dt * Math.sqrt(s); SP[i * 3 + 2] += S2.vel[i * 3 + 2] * dt;
          const g = 0.22 + k * 0.15; SC[i * 4] = g; SC[i * 4 + 1] = g; SC[i * 4 + 2] = g; SC[i * 4 + 3] = Math.sin(k * Math.PI) * 0.32 * st.amt;
          SZ[i] = (0.6 + k * 1.6) * s;
        }
        S2.pts.geometry.attributes.position.needsUpdate = true; S2.pts.geometry.attributes.rgba.needsUpdate = true; S2.pts.geometry.attributes.size.needsUpdate = true;
      }
      if (st.light) st.light.intensity = 26 * s * (+c.brightness || 1) * st.amt * (0.8 + 0.2 * noise(rt.time * 9));
      if (st.on && rt.player) {
        const d = K.distToPlayer(rt, o);
        if (+c.hurts > 0 && d < 0.9 * s + 0.4) K.damage(rt, rt.player, +c.hurts * dt);
        if (c.sound !== false && d < 7) { st.snd -= dt; if (st.snd <= 0) { st.snd = 0.35 + Math.random() * 0.6; Fizz.Audio.play('crackle', Math.max(0.05, 0.6 * (1 - d / 7))); } }
      }
    }
  });
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Fire' && ent.c.message && L.sameText(ent.c.message, m)) ent.st.on = !ent.st.on; });

  /* =================================================================
   * TV / screen
   * ================================================================= */
  const TV_STYLES = [['old', 'Old CRT (scanlines, curved)'], ['modern', 'Modern flat screen'], ['security', 'Security monitor (green)'], ['hologram', 'Hologram (see-through)'], ['arcade', 'Retro arcade']];
  K.def('TV', {
    label: 'TV / screen', cat: 'Story & screens', icon: 'grid', color: 'var(--berry)',
    desc: 'Shows text, a picture, a video, static or a talking face on the front of this object. Add shows that start at the beginning, after some time, on a message, when you press E or when you come close. Sounds get subtitles.',
    defaults: { style: 'old', glitch: 0.25, power: 'on', range: 9, subtitles: true, glow: true, shows: [{ name: 'Morning news', when: 'start', value: '', kind: 'text', text: 'GOOD MORNING\nSTUDENTS', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] },
    fields: [
      { k: 'style', label: 'Style', type: 'select', options: () => TV_STYLES },
      { k: 'glitch', label: 'Glitchy', type: 'range', min: 0, max: 1, step: 0.05 },
      { k: 'power', label: 'Power', type: 'select', options: () => [['on', 'Always on'], ['interact', 'Press E to switch on/off'], ['off', 'Off until a show starts']] },
      { k: 'range', label: 'Hear from (m)', type: 'number', step: 1, min: 1 },
      { k: 'subtitles', label: 'Subtitles', type: 'bool', text: 'Show subtitles on screen' }, { k: 'glow', label: 'Glow', type: 'bool', text: 'The screen lights up the room' },
      { k: 'shows', label: 'Shows', type: 'list', item: 'tvShow', add: () => ({ name: 'Show', when: 'interact', value: '', kind: 'text', text: 'HELLO', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }) }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      o.node.updateMatrixWorld(true);
      const mesh = o.node.userData.mesh;
      const lb = new THREE.Box3();
      if (mesh && mesh.geometry) { mesh.geometry.computeBoundingBox(); lb.copy(mesh.geometry.boundingBox); } else lb.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
      const ws = o.node.getWorldScale(new THREE.Vector3());
      const w = (lb.max.x - lb.min.x) * ws.x, h = (lb.max.y - lb.min.y) * ws.y;
      const fw = w * 0.84, fh = h * 0.8;
      const cw = 512, ch = Math.max(128, Math.min(512, Math.round(512 * fh / Math.max(0.01, fw))));
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      st.cv = cv; st.g = cv.getContext('2d');
      st.tex = new THREE.CanvasTexture(cv); st.tex.colorSpace = THREE.SRGBColorSpace;
      const holo = c.style === 'hologram';
      const mat = new THREE.MeshBasicMaterial({ map: st.tex, toneMapped: false, transparent: holo, opacity: holo ? 0.85 : 1, blending: holo ? THREE.AdditiveBlending : THREE.NormalBlending, side: holo ? THREE.DoubleSide : THREE.FrontSide });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), mat);
      const holder = new THREE.Group();
      holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      holder.position.set((lb.min.x + lb.max.x) / 2, (lb.min.y + lb.max.y) / 2 + (lb.max.y - lb.min.y) * 0.03, lb.max.z + 0.002);
      holder.add(scr); o.node.add(holder);
      st.screen = scr;
      if (c.glow !== false) { st.light = new THREE.PointLight('#9fd6ff', 0, Math.max(3, fw * 3), 2); st.light.position.set(0, 0, 0.6); holder.add(st.light); }
      st.on = c.power !== 'off';
      st.t = 0; st.show = null; st.queue = []; st.lastShow = -1;
      st.scan = makeScanlines(cw, ch);
      const shows = c.shows || [];
      shows.forEach((s, i) => { if (s.when === 'start') play(rt, o, c, st, i); });
      draw(rt, o, c, st, 0);
    },
    update(rt, o, c, st, dt) {
      st.t += dt;
      const shows = c.shows || [];
      st.ttime = (st.ttime || 0) + dt;
      st.fired = st.fired || new Set();
      shows.forEach((s, i) => {
        if (st.fired.has(i)) return;
        if (s.when === 'after' && st.ttime >= (+s.value || 0)) { st.fired.add(i); play(rt, o, c, st, i); }
        else if (s.when === 'near' && rt.player && K.distToPlayer(rt, o) < (+s.value || 4)) { st.fired.add(i); play(rt, o, c, st, i); }
      });
      if (st.show) {
        st.showT += dt;
        const S = st.show;
        if (+S.seconds > 0 && st.showT >= +S.seconds) {
          const next = shows.findIndex((s, i) => i > st.showIdx && s.when === 'next');
          if (next >= 0) play(rt, o, c, st, next); else { st.show = null; if (c.power === 'off') st.on = false; }
        }
      }
      const d = rt.player ? K.distToPlayer(rt, o) : 0;
      if (st.video) st.video.volume = U.clamp(1 - d / (+c.range || 9), 0, 1);
      if (d < 40 || !rt.player) draw(rt, o, c, st, dt);
      subtitles(rt, o, c, st, d);
    },
    interact(rt, o, c, st) {
      const shows = c.shows || [];
      const ch = shows.map((s, i) => [s, i]).filter(([s]) => s.when === 'interact');
      if (c.power === 'interact' && (!ch.length || !st.on)) { st.on = !st.on; Fizz.Audio.play('switch'); if (st.on && ch.length) play(rt, o, c, st, ch[0][1]); else if (!st.on) stopShow(st); return; }
      if (ch.length) { const cur = ch.findIndex(([, i]) => i === st.showIdx); const nx = ch[(cur + 1) % ch.length][1]; Fizz.Audio.play('static', 0.4); play(rt, o, c, st, nx); }
    },
    canInteract: ent => ent.c.power === 'interact' || (ent.c.shows || []).some(s => s.when === 'interact'),
    prompt: (rt, o, c, st) => c.power === 'interact' && !st.on ? 'Turn on' : ((c.shows || []).filter(s => s.when === 'interact').length > 1 ? 'Change channel' : (c.power === 'interact' ? 'Turn off' : 'Watch')),
    dispose(rt, o, c, st) { stopShow(st); if (st.subEl) st.subEl.remove(); }
  });
  function makeScanlines(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    return c;
  }
  function stopShow(st) { if (st.video) { try { st.video.pause(); } catch (e) { /* */ } st.video = null; } st.show = null; }
  function parseSubs(text, total) {
    const lines = String(text || '').split('\n').map(s => s.trim()).filter(Boolean);
    const out = []; let t = 0;
    for (const ln of lines) {
      const m = ln.match(/^(\d+(?:\.\d+)?)\s*[:\-–]\s*(.*)$/);
      if (m) out.push({ t: +m[1], text: m[2] }); else { out.push({ t, text: ln }); t += Math.max(1.8, ln.length * 0.07); }
    }
    return out;
  }
  function play(rt, o, c, st, i) {
    const S = (c.shows || [])[i]; if (!S) return;
    stopShow(st);
    st.on = true; st.show = S; st.showIdx = i; st.showT = 0;
    st.subs = parseSubs(S.subs);
    st.img = null;
    if (S.kind === 'picture' && S.picture) { const tex = Fizz.Assets.getTexture(S.picture); if (tex) { st.imgTex = tex; } }
    if (S.kind === 'video' && S.video) { try { st.video = Fizz.Assets.getVideo(S.video); if (st.video) { st.video.loop = !(+S.seconds > 0); const p = st.video.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { rt.log('Could not play the video on ' + o.name + ': ' + e.message, 'warn'); } }
    if (S.sound) Fizz.Audio.play(S.sound, rt.player ? U.clamp(1.2 - K.distToPlayer(rt, o) / (+c.range || 9), 0.1, 1) : 1);
    if (S.kind === 'dialogue' && S.dialogue && K.startDialogue) K.startDialogue(rt, S.dialogue, { speaker: o });
    rt.vm.broadcast('tv ' + (S.name || 'show'));
  }
  K.tvPlay = (rt, o, name) => { const ent = K.entry(o, 'TV'); if (!ent) return false; const i = (ent.c.shows || []).findIndex(s => L.sameText(s.name, name)); if (i < 0) return false; play(rt, o, ent.c, ent.st, i); return true; };
  K.tvShow = (rt, o, kind, value) => { const ent = K.entry(o, 'TV'); if (!ent) return false; const S = { name: 'script', kind, text: kind === 'text' ? value : '', picture: kind === 'picture' ? value : '', video: kind === 'video' ? value : '', sound: '', subs: '', seconds: 0 }; ent.c.shows = (ent.c.shows || []).filter(s => s.name !== 'script').concat([Object.assign({ when: 'none' }, S)]); play(rt, o, ent.c, ent.st, ent.c.shows.length - 1); return true; };
  K.tvPower = (rt, o, on) => { const ent = K.entry(o, 'TV'); if (!ent) return false; ent.st.on = on; if (!on) stopShow(ent.st); return true; };
  function draw(rt, o, c, st, dt) {
    const g = st.g, W = st.cv.width, H = st.cv.height, S = st.show;
    const style = c.style || 'old';
    const fg = style === 'security' ? '#7dff8a' : style === 'hologram' ? '#7fe9ff' : style === 'arcade' ? '#ffd23f' : '#ffffff';
    st.offT = st.on ? 0 : (st.offT || 0) + dt;
    if (!st.on) {
      g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
      if (st.offT < 0.35) { const k = 1 - st.offT / 0.35; g.fillStyle = `rgba(255,255,255,${k})`; g.fillRect(W * (0.5 - 0.5 * k), H / 2 - 2, W * k, 4); }
      if (st.light) st.light.intensity = 0;
      st.tex.needsUpdate = st.offT < 0.5 || st.tex.needsUpdate;
      return;
    }
    g.save();
    g.fillStyle = style === 'security' ? '#04140a' : style === 'hologram' ? '#000' : '#0a0a12'; g.fillRect(0, 0, W, H);
    const kind = S ? S.kind : 'static';
    const t = st.showT || 0;
    if (kind === 'text') {
      const lines = String(S.text || '').split('\n');
      const fs = Math.min(H / (lines.length + 1.2), W / Math.max(4, Math.max(...lines.map(l => l.length)) * 0.62));
      g.font = `${Math.floor(fs)}px "Press Start 2P", "JetBrains Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = fg; g.shadowColor = fg; g.shadowBlur = style === 'modern' ? 0 : 12;
      lines.forEach((ln, i) => g.fillText(ln, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.25));
      g.shadowBlur = 0;
    } else if (kind === 'picture') {
      const img = st.imgTex && st.imgTex.image;
      if (img && (img.width || img.naturalWidth)) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(W / iw, H / ih); g.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); }
    } else if (kind === 'video') {
      const v = st.video;
      if (v && v.readyState >= 2) { const iw = v.videoWidth, ih = v.videoHeight, k = Math.min(W / iw, H / ih); g.drawImage(v, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); }
      else { g.fillStyle = fg; g.font = '20px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText('LOADING…', W / 2, H / 2); }
    } else if (kind === 'colorbars') {
      const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
      cols.forEach((cl, i) => { g.fillStyle = cl; g.fillRect(i * W / 7, 0, W / 7 + 1, H * 0.72); });
      g.fillStyle = '#101010'; g.fillRect(0, H * 0.72, W, H); g.fillStyle = '#fff'; g.fillRect(W * 0.62, H * 0.78, W * 0.12, H * 0.16);
      g.fillStyle = '#fff'; g.font = `${Math.floor(H * 0.07)}px "JetBrains Mono", monospace`; g.textAlign = 'left'; g.fillText('PLEASE STAND BY', W * 0.06, H * 0.88);
    } else if (kind === 'face') {
      const talking = st.subs.some(s => t >= s.t && t < s.t + 2.2) || (st.showT < 2 && S.sound);
      const cx = W / 2, cy = H / 2;
      g.fillStyle = fg; g.shadowColor = fg; g.shadowBlur = 14;
      const blink = Math.sin(rt.time * 1.3) > 0.97;
      g.fillRect(cx - W * 0.2, cy - H * 0.22, W * 0.09, blink ? H * 0.02 : H * 0.15);
      g.fillRect(cx + W * 0.11, cy - H * 0.22, W * 0.09, blink ? H * 0.02 : H * 0.15);
      const mo = talking ? (0.03 + 0.12 * Math.abs(Math.sin(rt.time * 13))) : 0.02;
      g.fillRect(cx - W * 0.18, cy + H * 0.12, W * 0.36, H * mo + 4);
      g.shadowBlur = 0;
    } else if (kind === 'character' && Fizz.Maker) {
      // a Character Maker person on the screen: blinks, and moves its mouth while it talks
      const talking = !!o._talking || st.subs.some(s => t >= s.t && t < s.t + 2.2) || (st.showT < 2 && !!S.sound);
      const mouthOpen = talking && Math.sin(rt.time * 14) > -0.1;
      const blink = Math.sin(rt.time * 1.1 + 1) > 0.985;
      const key = (mouthOpen ? 1 : 0) + (blink ? 2 : 0);
      if (!st.charCv || st.charKey !== key || st.charShow !== S) {
        st.charCv = st.charCv || document.createElement('canvas');
        let params = S.character;
        if (!params || typeof params !== 'object') { const pr = (Fizz.Maker.presets || []).find(x => L.sameText(x[0], S.preset || '')) || (Fizz.Maker.presets || [])[1]; params = pr ? pr[1] : {}; }
        st.charCv.width = st.charCv.height = 256; Fizz.Maker.draw(st.charCv, params, { size: 256, mouthOpen, blink });
        st.charKey = key; st.charShow = S;
      }
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, S.bg || '#3a5f8f'); bg.addColorStop(1, '#0d1626');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const k = (H * 1.55) / 256, bob = talking ? Math.sin(rt.time * 7) * H * 0.008 : 0;
      g.drawImage(st.charCv, W / 2 - 128 * k, H * 0.02 + bob, 256 * k, 256 * k);
      if (S.text) { g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, H * 0.84, W, H * 0.16); g.fillStyle = '#ffd23f'; g.font = `bold ${Math.floor(H * 0.08)}px "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(S.text).split('\n')[0], W / 2, H * 0.92); }
    } else if (kind === 'off') {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    }
    if (kind === 'static' || kind === 'dialogue' && !S.text) staticNoise(g, W, H, 1);
    // glitches
    const gl = +c.glitch || 0;
    if (gl > 0 && kind !== 'off') {
      if (Math.random() < gl * 0.25) { const y = Math.random() * H, hh = 4 + Math.random() * H * 0.12 * gl, dx = (Math.random() - 0.5) * W * 0.18 * gl; g.drawImage(st.cv, 0, y, W, hh, dx, y, W, hh); }
      if (Math.random() < gl * 0.035) staticNoise(g, W, H, 0.8);
      const by = ((rt.time * 0.25) % 1.3) * H - H * 0.15;
      g.fillStyle = `rgba(255,255,255,${0.05 * gl})`; g.fillRect(0, by, W, H * 0.12);
      if (Math.random() < gl * 0.1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 * gl; g.drawImage(st.cv, 3 + gl * 4, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (gl > 0.2) staticNoise(g, W, H, gl * 0.18);
    }
    if (style === 'old' || style === 'security' || style === 'arcade' || style === 'hologram') g.drawImage(st.scan, 0, 0);
    g.restore();
    st.tex.needsUpdate = true;
    if (st.light) st.light.intensity = (kind === 'off' ? 0 : 1.6) * (0.85 + Math.random() * 0.15 * (1 + gl * 3));
  }
  let noiseCv = null;
  function staticNoise(g, W, H, alpha) {
    if (!noiseCv) { noiseCv = document.createElement('canvas'); noiseCv.width = 160; noiseCv.height = 120; }
    const ng = noiseCv.getContext('2d'), id = ng.createImageData(160, 120), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    ng.putImageData(id, 0, 0);
    g.globalAlpha = alpha; g.imageSmoothingEnabled = false; g.drawImage(noiseCv, 0, 0, W, H); g.globalAlpha = 1; g.imageSmoothingEnabled = true;
  }
  function subtitles(rt, o, c, st, d) {
    let text = '';
    if (st.show && c.subtitles !== false && st.subs.length && d < (+c.range || 9)) {
      const t = st.showT;
      for (let i = st.subs.length - 1; i >= 0; i--) { const s = st.subs[i]; const end = st.subs[i + 1] ? st.subs[i + 1].t : s.t + Math.max(2.2, s.text.length * 0.08); if (t >= s.t && t < end) { text = s.text; break; } }
    }
    if (text !== st.subText) {
      st.subText = text;
      if (!st.subEl) { st.subEl = el('div', 'fzk-subs'); rt.kit.ui.appendChild(st.subEl); }
      st.subEl.style.display = text ? '' : 'none';
      st.subEl.textContent = '';
      if (text) { const m = text.match(/^([^:]{1,24}):\s+(.*)$/); if (m) { const i = el('i', '', m[1] + ': '); st.subEl.append(i, document.createTextNode(m[2])); } else st.subEl.textContent = text; }
    }
  }
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'TV') (ent.c.shows || []).forEach((s, i) => { if (s.when === 'message' && L.sameText(s.value, m)) play(rt, ent.o, ent.c, ent.st, i); }); });

  /* =================================================================
   * Elevator / lift
   * ================================================================= */
  K.def('Elevator', {
    label: 'Elevator / lift', cat: 'Doors & puzzles', icon: 'move', color: 'var(--berry)',
    desc: 'Step inside and press E to pick a floor. It can move up and down in this scene, or take you to another scene. Add flashing lights, door trouble, sparks, or a scary drop.',
    defaults: { mode: 'move', floors: [{ name: 'Ground', height: 0, scene: '' }, { name: 'Floor 2', height: 4, scene: '' }], speed: 2, travelTime: 3, doorL: 'Door L', doorR: 'Door R', doorSlide: 0.75, music: true, shake: 0.02, flashing: 'moving', malfunction: 'none', chance: 50, panel: 'modern', startFloor: 1 },
    fields: [
      { k: 'mode', label: 'Goes', type: 'select', options: () => [['move', 'Up and down in this scene'], ['scene', 'To another scene']] },
      { k: 'floors', label: 'Floors', type: 'list', item: 'floor', add: () => ({ name: 'Floor', height: 8, scene: '' }) },
      { k: 'startFloor', label: 'Starts at floor #', type: 'number', step: 1, min: 1 },
      { k: 'speed', label: 'Speed (m/s)', type: 'number', step: 0.5, min: 0.1, when: c => c.mode === 'move' },
      { k: 'travelTime', label: 'Ride time (s)', type: 'number', step: 0.5, min: 0.5, when: c => c.mode === 'scene' },
      { k: 'doorL', label: 'Left door', type: 'child' }, { k: 'doorR', label: 'Right door', type: 'child' },
      { k: 'doorSlide', label: 'Door slide (m)', type: 'number', step: 0.05, min: 0 },
      { k: 'panel', label: 'Button panel', type: 'select', options: () => [['modern', 'Modern steel'], ['old', 'Old brass'], ['rusted', 'Rusted']] },
      { k: 'music', label: 'Music', type: 'bool', text: 'Elevator music while riding' },
      { k: 'shake', label: 'Shake', type: 'number', step: 0.01, min: 0 },
      { k: 'flashing', label: 'Lights', type: 'select', options: () => [['none', 'Normal'], ['moving', 'Flicker while moving'], ['scary', 'Scary flashing'], ['always', 'Always flickering']] },
      { k: 'malfunction', label: 'Trouble', type: 'select', options: () => [['none', 'None'], ['doors', 'Doors get stuck'], ['stop', 'Stops between floors'], ['lights', 'Lights go out'], ['drop', 'Cable snaps, it drops (you die)'], ['random', 'Something random']] },
      { k: 'chance', label: 'Trouble chance %', type: 'number', step: 5, min: 0, when: c => c.malfunction !== 'none' }
    ],
    init(rt, o, c, st) {
      const THREE = T();
      const floors = c.floors || [];
      st.floor = U.clamp((+c.startFloor || 1) - 1, 0, Math.max(0, floors.length - 1));
      st.base = o.node.position.y - (floors[st.floor] ? +floors[st.floor].height || 0 : 0);
      st.state = 'idle'; st.door = 1; st.doorTarget = 1;
      const find = n => n ? (o.children.find(x => L.sameText(x.name, n)) || null) : null;
      st.dl = find(c.doorL); st.dr = find(c.doorR);
      st.dl0 = st.dl ? st.dl.node.position.clone() : null; st.dr0 = st.dr ? st.dr.node.position.clone() : null;
      st.lights = []; o.node.traverse(n => { if (n.isLight) st.lights.push({ l: n, base: n.intensity }); });
      o.node.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(o.node);
      st.local = box.clone().applyMatrix4(o.node.matrixWorld.clone().invert());
      const arrive = rt.vm.globals.get('__elevArrive');
      if (arrive && c.mode === 'scene') { rt.vm.globals.delete('__elevArrive'); st.door = 0; st.doorTarget = 0; st.state = 'arrive'; st.t = 0; if (rt.player) { const ctr = box.getCenter(new THREE.Vector3()); rt.setWorldPos(rt.player, new L.Vec(ctr.x, box.min.y + 1.1, ctr.z)); } }
      applyDoors(st, c);
    },
    update(rt, o, c, st, dt) {
      const floors = c.floors || [];
      st.t = (st.t || 0) + dt;
      const inside = playerInside(rt, o, st);
      st.inside = inside;
      // doors
      if (st.door !== st.doorTarget) { const sp = dt / 0.8; st.door = st.doorTarget > st.door ? Math.min(st.doorTarget, st.door + sp) : Math.max(st.doorTarget, st.door - sp); applyDoors(st, c); }
      const lightsMode = c.flashing;
      const moving = st.state === 'moving' || st.state === 'falling' || st.state === 'stuck';
      let lightK = 1;
      if (lightsMode === 'always' || (lightsMode === 'moving' && moving) || st.trouble === 'lights') lightK = flickerValue('broken', st.fl = st.fl || { t: 0, speed: 1 }, dt);
      if (lightsMode === 'scary' && moving) lightK = flickerValue('scary', st.fl = st.fl || { t: 0, speed: 1 }, dt);
      if (st.trouble === 'lights' && moving) lightK *= 0.15;
      if (st.state === 'falling') lightK = Math.random() < 0.5 ? 0 : 1;
      for (const L1 of st.lights) { L1.l.intensity = L1.base * lightK; if (st.state === 'falling' || st.red) L1.l.color.set('#ff3030'); }
      switch (st.state) {
        case 'arrive': if (st.t > 0.6) { st.doorTarget = 1; Fizz.Audio.play('ding'); st.state = 'idle'; } break;
        case 'closing':
          if (st.door <= 0) {
            st.state = 'moving'; st.t = 0; st.trouble = null;
            if (c.malfunction !== 'none' && Math.random() * 100 < (+c.chance || 0)) st.trouble = c.malfunction === 'random' ? ['doors', 'stop', 'lights', 'drop'][Math.floor(Math.random() * 4)] : c.malfunction;
            if (st.trouble === 'doors') { st.state = 'stuckDoors'; st.t = 0; }
            if (c.music !== false) Fizz.Audio.playMusic('elevator', 0.5);
            rt.vm.broadcast('elevator moving');
          }
          break;
        case 'stuckDoors':
          st.door = 0.25 + Math.abs(Math.sin(st.t * 9)) * 0.2; applyDoors(st, c);
          if (Math.random() < dt * 4) { rt.burst(rt.posOf(o).add(new L.Vec(0, 2.2, 0)), 'sparks'); Fizz.Audio.play('sparks', 0.6); }
          if (st.t > 2.5) { st.door = 0; applyDoors(st, c); st.state = 'moving'; st.t = 0; st.trouble = null; }
          break;
        case 'moving': {
          if (rt.player && inside && +c.shake) { rt.shakeAmt = +c.shake; rt.shakeDur = rt.shakeT = 0.1; }
          if (st.trouble === 'drop' && st.t > 1.2) { st.state = 'falling'; st.t = 0; st.vy = 0; Fizz.Audio.play('slam'); Fizz.Audio.play('sparks'); rt.burst(rt.posOf(o).add(new L.Vec(0, 2.5, 0)), 'sparks'); rt.burst(rt.posOf(o).add(new L.Vec(0, 2.5, 0)), 'sparks'); Fizz.Audio.stopMusic(); Fizz.Audio.play('scream', 0.6); break; }
          if (st.trouble === 'stop' && st.t > 1 && !st.stopped) { st.stopped = true; st.state = 'stuck'; st.t = 0; Fizz.Audio.stopMusic(); Fizz.Audio.play('thud'); Fizz.Audio.play('buzz', 0.5); break; }
          if (c.mode === 'move') {
            const target = st.base + (+floors[st.target].height || 0);
            const y = o.node.position.y, dy = Math.sign(target - y) * Math.min(Math.abs(target - y), (+c.speed || 2) * dt);
            moveBy(rt, o, st, dy);
            if (Math.abs(target - o.node.position.y) < 1e-3) arrive(rt, o, c, st);
          } else if (st.t >= (+c.travelTime || 3)) {
            const fl = floors[st.target];
            if (fl && fl.scene) { rt.vm.globals.set('__elevArrive', true); Fizz.Audio.stopMusic(); try { rt.requestLoad(fl.scene, null, 'fade'); } catch (e) { rt.log(e.message, 'warn'); arrive(rt, o, c, st); } st.state = 'leaving'; }
            else arrive(rt, o, c, st);
          }
          break;
        }
        case 'stuck': if (rt.player && inside) { rt.shakeAmt = 0.01; rt.shakeDur = rt.shakeT = 0.1; } if (st.t > 3.5) { st.state = 'moving'; st.t = 1.01; if (c.music !== false) Fizz.Audio.playMusic('elevator', 0.5); } break;
        case 'falling': {
          st.vy -= 22 * dt;
          if (c.mode === 'move') moveBy(rt, o, st, st.vy * dt);
          if (rt.player && inside) { rt.shakeAmt = 0.25; rt.shakeDur = rt.shakeT = 0.1; }
          if (st.t > 1.6 && !st.dead) { st.dead = true; Fizz.Audio.play('boom'); K.flash(rt, 'rgba(0,0,0,1)', 1.5); if (rt.player && inside) setTimeout(() => rt.endGame(false, 'The elevator cable snapped…'), 300); else rt.vm.broadcast('elevator crashed'); }
          if (st.t > 2.5) st.vy = 0;
          break;
        }
      }
    },
    interact(rt, o, c, st) { if (st.state !== 'idle') { K.toast(rt, 'Please wait…'); return; } openPanel(rt, o, c, st); },
    canInteract: ent => ent.st.state === 'idle',
    prompt: (rt, o, c, st) => st.state === 'idle' ? (st.inside ? 'Choose a floor' : 'Call elevator') : null,
    range: 3.2
  });
  function playerInside(rt, o, st) {
    if (!rt.player || rt.player.destroyed) return false;
    const THREE = T();
    const p = rt.player.node.getWorldPosition(new THREE.Vector3());
    o.node.updateMatrixWorld(true);
    const lp = o.node.worldToLocal(p.clone());
    const b = st.local;
    return lp.x > b.min.x && lp.x < b.max.x && lp.z > b.min.z && lp.z < b.max.z && lp.y > b.min.y - 1 && lp.y < b.max.y + 0.5;
  }
  function applyDoors(st, c) {
    const k = K.EASE.smooth(st.door), d = (+c.doorSlide || 0.75) * k;
    if (st.dl) { st.dl.node.position.copy(st.dl0); st.dl.node.position.x -= d; }
    if (st.dr) { st.dr.node.position.copy(st.dr0); st.dr.node.position.x += d; }
  }
  function moveBy(rt, o, st, dy) {
    o.node.position.y += dy;
    o.node.updateMatrixWorld(true);
    if (rt.player && st.inside && rt.player.body) { const p = rt.posOf(rt.player); rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + dy, p.z), true); if (dy > 0) rt.player.body.velocity.y = Math.max(rt.player.body.velocity.y, 0); }
  }
  function arrive(rt, o, c, st) { st.floor = st.target; st.state = 'arrive'; st.t = 0; Fizz.Audio.stopMusic(); const fl = (c.floors || [])[st.floor]; rt.vm.broadcast('elevator arrived'); if (fl) rt.vm.broadcast('floor ' + fl.name); }
  function openPanel(rt, o, c, st) {
    const floors = c.floors || [];
    const box = el('div', 'fzk-panel e-' + (c.panel || 'modern'));
    box.appendChild(el('h4', '', 'Elevator'));
    box.appendChild(el('div', 'disp', floors[st.floor] ? floors[st.floor].name : '—'));
    const btns = el('div', 'btns');
    floors.forEach((f, i) => {
      const b = el('button', '', (i === st.floor ? '● ' : '') + f.name); b.type = 'button';
      b.addEventListener('click', () => { m.close(); Fizz.Audio.play('beep', 0.6); go(rt, o, c, st, i); });
      btns.appendChild(b);
    });
    const od = el('button', '', st.doorTarget ? '▶◀ Close doors' : '◀▶ Open doors'); od.type = 'button';
    od.addEventListener('click', () => { m.close(); st.doorTarget = st.doorTarget ? 0 : 1; Fizz.Audio.play('beep', 0.5); });
    btns.appendChild(od);
    box.appendChild(btns);
    const m = K.openModal(rt, box, { onKey: k => { if (/^[1-9]$/.test(k) && floors[+k - 1]) { m.close(); go(rt, o, c, st, +k - 1); return true; } if (k === 'e') { m.close(); return true; } return false; } });
  }
  function go(rt, o, c, st, i) {
    if (c.mode === 'scene' && !st.inside) { st.doorTarget = 1; K.toast(rt, 'Step inside the elevator first'); return; }
    if (i === st.floor) { st.doorTarget = 1; return; }
    if (!st.inside && c.mode === 'move') {
      // calling the elevator from outside: bring it to the closest floor
      const p = K.playerPos(rt); const floors = c.floors || [];
      let best = 0, bd = Infinity; floors.forEach((f, j) => { const d = Math.abs(st.base + (+f.height || 0) - p.y); if (d < bd) { bd = d; best = j; } });
      i = best;
      if (i === st.floor) { st.doorTarget = 1; return; }
    }
    st.target = i; st.state = 'closing'; st.doorTarget = 0; st.stopped = false;
  }
  K.elevatorTo = (rt, o, floorName) => { const ent = K.entry(o, 'Elevator'); if (!ent) return false; const i = (ent.c.floors || []).findIndex(f => L.sameText(f.name, floorName)); const idx = i >= 0 ? i : (+floorName || 1) - 1; if (!(ent.c.floors || [])[idx]) return false; ent.st.target = idx; ent.st.state = 'closing'; ent.st.doorTarget = 0; return true; };

  /* =================================================================
   * Jumpscares
   * ================================================================= */
  K.jumpscare = function (rt, opts) {
    const k = rt.kit;
    if (k.scaring) return;
    k.scaring = true;
    opts = opts || {};
    const THREE = T();
    const secs = +opts.seconds || 1.3;
    Fizz.Audio.play(opts.sound || 'scream');
    rt.shakeAmt = 0.3; rt.shakeDur = rt.shakeT = secs;
    let pic = opts.picture;
    const o = opts.from;
    if (!pic && o && o.mr && ['sprite', 'image', 'pixel3d'].includes(o.mr.shape) && o.mr.texture) pic = o.mr.texture;
    let ov = null;
    if (pic || !o) {
      ov = el('div', 'fzk-scare');
      const img = document.createElement('img');
      const src = pic || 'builtin:monster';
      img.src = src.startsWith('builtin:') ? Fizz.Library.spriteURL(src.slice(8)) : ((Fizz.Assets.find(src) || Fizz.Assets.findByName(src, 'texture') || {}).data || '');
      ov.appendChild(img);
      if (opts.text) ov.appendChild(el('b', '', opts.text));
      k.ui.appendChild(ov);
    } else {
      const head = headOf(o);
      const f = rt.forwardOf(o);
      const pos = head.clone().add(new THREE.Vector3(f.x, 0, f.z).normalize().multiplyScalar(1.05));
      pos.y = head.y + 0.05;
      k.camScare = { pos, quat: lookQuat(pos, head), fov: 50, key: 'scare', blend: 0.08 };
      K.setAnim(rt, o, 'jumpscare');
    }
    K.flash(rt, 'rgba(255,0,0,.5)', 0.4);
    if (document.pointerLockElement) document.exitPointerLock();
    rt.vm.broadcast('jumpscare');
    setTimeout(() => {
      if (ov) ov.remove();
      k.scaring = false; k.camScare = null;
      const then = opts.then || 'nothing';
      if (then === 'lose') rt.endGame(false, opts.text || 'You got caught!');
      else if (then === 'restart') rt.requestRestart();
      else if (then === 'scene' && opts.scene) { try { rt.requestLoad(opts.scene); } catch (e) { /* */ } }
    }, secs * 1000);
  };
  K.def('Jumpscare', {
    label: 'Jumpscare', cat: 'Horror', icon: 'eye', color: 'var(--grape)',
    desc: 'A scary face fills the screen with a scream and a shake. Triggers when you get close, look at it, press E, or on a message.',
    defaults: { trigger: 'near', range: 3, message: '', picture: 'builtin:monster', sound: 'scream', seconds: 1.2, text: '', then: 'nothing', once: true, chance: 100 },
    fields: [
      { k: 'trigger', label: 'Happens when', type: 'select', options: () => [['near', 'The player gets close'], ['look', 'The player looks at it'], ['interact', 'The player presses E'], ['message', 'A message is sent'], ['random', 'At a random moment']] },
      { k: 'range', label: 'Range (m)', type: 'number', step: 0.5, min: 0.5, when: c => c.trigger === 'near' || c.trigger === 'look' },
      { k: 'message', label: 'Message', type: 'text', when: c => c.trigger === 'message' },
      { k: 'picture', label: 'Scary picture', type: 'picture' }, { k: 'sound', label: 'Sound', type: 'sound' },
      { k: 'seconds', label: 'Length (s)', type: 'number', step: 0.1, min: 0.2 }, { k: 'text', label: 'Text', type: 'text' },
      { k: 'then', label: 'Then', type: 'select', options: () => [['nothing', 'Keep playing'], ['lose', 'Game over'], ['restart', 'Restart the level']] },
      { k: 'once', label: 'Once', type: 'bool', text: 'Only scares one time' }, { k: 'chance', label: 'Chance %', type: 'number', step: 5, min: 0 }
    ],
    update(rt, o, c, st, dt) {
      if (st.done || !rt.player) return;
      const d = K.distToPlayer(rt, o);
      if (c.trigger === 'near' && d < (+c.range || 3)) fireScare(rt, o, c, st);
      else if (c.trigger === 'look' && d < (+c.range || 3) * 3) {
        const THREE = T(), cam = pcam(rt), dir = new THREE.Vector3(); cam.getWorldDirection(dir);
        const to = centerOf(o).sub(cam.position).normalize();
        if (dir.dot(to) > 0.94 && d < (+c.range || 3) * 3) fireScare(rt, o, c, st);
      } else if (c.trigger === 'random') { st.t = (st.t || 0) + dt; if (st.t > 8 && Math.random() < dt * 0.05) fireScare(rt, o, c, st); }
    },
    interact(rt, o, c, st) { fireScare(rt, o, c, st); },
    canInteract: ent => ent.c.trigger === 'interact' && !ent.st.done,
    prompt: () => 'Look closer'
  });
  function fireScare(rt, o, c, st) {
    if (st.done) return;
    if (c.once !== false) st.done = true; else { st.cool = rt.time + 4; if (st.coolUntil && rt.time < st.coolUntil) return; st.coolUntil = rt.time + 5; }
    if (Math.random() * 100 >= (c.chance === undefined ? 100 : +c.chance)) return;
    K.jumpscare(rt, { picture: c.picture || null, from: c.picture ? null : o, sound: c.sound, seconds: c.seconds, text: c.text, then: c.then });
  }
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Jumpscare' && ent.c.trigger === 'message' && L.sameText(ent.c.message, m)) fireScare(rt, ent.o, ent.c, ent.st); });

  /* =================================================================
   * Camera zones (switch camera when the player walks in)
   * ================================================================= */
  K.def('CameraZone', {
    label: 'Camera zone', cat: 'Camera', icon: 'camera', color: 'var(--berry)',
    desc: 'While the player is inside this box, the game uses another camera. Great for fixed horror angles and security cams.',
    defaults: { camera: '', blend: 0.6, lookAtPlayer: false, hideBox: true },
    fields: [{ k: 'camera', label: 'Camera', type: 'object', filter: 'Camera' }, { k: 'blend', label: 'Blend (s)', type: 'number', step: 0.1, min: 0, hint: '0 = instant cut' }, { k: 'lookAtPlayer', label: 'Follow', type: 'bool', text: 'Camera turns to watch the player' }, { k: 'hideBox', label: 'Hide box', type: 'bool', text: 'The zone is invisible in the game' }],
    init(rt, o, c) { if (c.hideBox !== false && o.node.userData.mesh) o.node.userData.mesh.visible = false; },
    update(rt, o, c, st) {
      const k = rt.kit; if (!rt.player) return;
      const THREE = T();
      const p = rt.player.node.getWorldPosition(new THREE.Vector3());
      const lp = o.node.worldToLocal(p.clone());
      const inside = Math.abs(lp.x) <= 0.5 && Math.abs(lp.y) <= 0.5 + 1 / Math.max(0.1, o.node.scale.y) && Math.abs(lp.z) <= 0.5;
      if (inside && (!k.zoneCam || k.zoneCam.zone !== o)) { const cam = c.camera && rt.findByName(c.camera); if (cam) k.zoneCam = { o: cam, blend: +c.blend || 0, look: !!c.lookAtPlayer, zone: o }; }
      else if (!inside && k.zoneCam && k.zoneCam.zone === o) k.zoneCam = null;
    }
  });

  /* =================================================================
   * Vehicles
   * ================================================================= */
  K.def('Vehicle', {
    label: 'Vehicle (drivable)', cat: 'Vehicles', icon: 'move', color: 'var(--orange)',
    desc: 'Press E to get in. W/S to drive, A/D to steer, Space to brake, H for the horn, E to get out. Wheels (children named "Wheel…") spin by themselves.',
    defaults: { maxSpeed: 16, accel: 9, turn: 2, brake: 22, camDistance: 7, camHeight: 2.6, exitSide: 'left', horn: 'beep', prompt: 'Drive', showSpeed: true, suspension: true },
    fields: [{ k: 'suspension', label: 'Wheels', type: 'bool', text: 'Suspension: tilts on slopes and bumps' }, { k: 'maxSpeed', label: 'Top speed', type: 'number', step: 1, min: 1 }, { k: 'accel', label: 'Acceleration', type: 'number', step: 1, min: 0.5 }, { k: 'turn', label: 'Steering', type: 'number', step: 0.1, min: 0.1 }, { k: 'brake', label: 'Brakes', type: 'number', step: 1, min: 1 }, { k: 'camDistance', label: 'Cam distance', type: 'number', step: 0.5, min: 2 }, { k: 'camHeight', label: 'Cam height', type: 'number', step: 0.1 }, { k: 'exitSide', label: 'Get out on', type: 'select', options: () => [['left', 'Left side'], ['right', 'Right side']] }, { k: 'horn', label: 'Horn', type: 'sound' }, { k: 'showSpeed', label: 'Speedometer', type: 'bool', text: 'Show the speed' }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) {
      const THREE = T();
      st.speed = 0; st.steer = 0;
      const box = new THREE.Box3().setFromObject(o.node), wp = o.node.getWorldPosition(new THREE.Vector3());
      st.bottom = wp.y - box.min.y; st.halfLen = (box.max.z - box.min.z) / 2; st.halfW = (box.max.x - box.min.x) / 2;
      st.wheels = []; o.node.traverse(n => { const ro = n.userData && n.userData.rto; if (ro && ro !== o && /wheel/i.test(ro.name)) st.wheels.push({ n, front: n.position.z > 0 || /front/i.test(ro.name), r0: n.rotation.clone() }); });
      st.spin = 0;
    },
    update(rt, o, c, st, dt) {
      const k = rt.kit;
      const driving = k.driving && k.driving.o === o;
      const THREE = T();
      let thr = 0, steer = 0, brake = false;
      if (driving && !k.modal && !rt.ended) {
        if (rt.keys.has('w') || rt.keys.has('up')) thr += 1;
        if (rt.keys.has('s') || rt.keys.has('down')) thr -= 1;
        if (rt.keys.has('a') || rt.keys.has('left')) steer += 1;
        if (rt.keys.has('d') || rt.keys.has('right')) steer -= 1;
        brake = rt.keys.has('space');
      }
      const max = +c.maxSpeed || 16;
      if (thr) st.speed += thr * (+c.accel || 9) * dt * (Math.sign(thr) !== Math.sign(st.speed) && Math.abs(st.speed) > 0.5 ? 1.8 : 1);
      else st.speed *= Math.max(0, 1 - dt * 0.8);
      if (brake) st.speed = Math.sign(st.speed) * Math.max(0, Math.abs(st.speed) - (+c.brake || 22) * dt);
      st.speed = U.clamp(st.speed, -max * 0.4, max);
      st.steer += (steer - st.steer) * Math.min(1, dt * 6);
      if (Math.abs(st.speed) < 0.02 && !thr) { st.speed = 0; if (!driving) return; }
      const grip = Math.min(1, Math.abs(st.speed) / 4);
      o.node.rotation.y += st.steer * (+c.turn || 2) * dt * grip * Math.sign(st.speed) * (brake ? 1.4 : 1);
      const f = new THREE.Vector3(Math.sin(o.node.rotation.y), 0, Math.cos(o.node.rotation.y));
      const p = o.node.getWorldPosition(new THREE.Vector3());
      const step = st.speed * dt;
      // walls
      const CANNON = rt.CANNON, res = new CANNON.RaycastResult();
      const from = new CANNON.Vec3(p.x, p.y - st.bottom + 0.5, p.z), dir = Math.sign(step) || 1;
      const to = new CANNON.Vec3(p.x + f.x * (st.halfLen + Math.abs(step) + 0.1) * dir, from.y, p.z + f.z * (st.halfLen + Math.abs(step) + 0.1) * dir);
      const wall = rayNotSelf(rt, from, to, o);
      if (wall) { res.hasHit = true; res.body = wall.body; } else res.hasHit = false;
      let blocked = false;
      if (res.hasHit) {
        if (res.body.type === 1 && res.body.mass < 50) { res.body.velocity.x += f.x * st.speed * 0.6; res.body.velocity.z += f.z * st.speed * 0.6; res.body.velocity.y += Math.abs(st.speed) * 0.2; res.body.wakeUp(); }
        else { blocked = true; if (Math.abs(st.speed) > 6) { Fizz.Audio.play('thud', 0.7); rt.shakeAmt = 0.2; rt.shakeDur = rt.shakeT = 0.2; } st.speed = -st.speed * 0.25; }
      }
      if (!blocked) p.addScaledVector(f, step);
      // ground
      // ground: look down from a little above the wheels (so it can climb kerbs and slopes)
      const gfrom = new CANNON.Vec3(p.x, p.y - st.bottom + 1.2, p.z), gto = new CANNON.Vec3(p.x, p.y - st.bottom - 6, p.z);
      const gh = rayNotSelf(rt, gfrom, gto, o);
      if (gh) { const gy = gh.point.y + st.bottom; p.y += (gy - p.y) * Math.min(1, dt * 14); if (p.y < gy - 0.05) p.y = gy - 0.05; }
      else p.y -= 9 * dt;
      // wheel suspension: feel the ground under each corner, then tilt to match slopes and bumps
      if (c.suspension !== false) {
        const yaw = o.node.rotation.y, cs = Math.cos(yaw), sn = Math.sin(yaw);
        const hw = st.halfW * 0.8, hl = st.halfLen * 0.75, base = p.y - st.bottom;
        const feel = (lx, lz) => { const wx = p.x + lx * cs + lz * sn, wz = p.z - lx * sn + lz * cs; const h2 = rayNotSelf(rt, new CANNON.Vec3(wx, base + 1.2, wz), new CANNON.Vec3(wx, base - 3, wz), o); return h2 ? h2.point.y : base - 0.3; };
        const fl = feel(-hw, hl), fr = feel(hw, hl), bl = feel(-hw, -hl), br = feel(hw, -hl);
        const pitch = Math.atan2(((bl + br) - (fl + fr)) / 2, hl * 2), roll = Math.atan2(((fl + bl) - (fr + br)) / 2, hw * 2);
        st.pitch = (st.pitch || 0) + (U.clamp(pitch, -0.6, 0.6) - (st.pitch || 0)) * Math.min(1, dt * 8);
        st.roll = (st.roll || 0) + (U.clamp(roll, -0.5, 0.5) - (st.roll || 0)) * Math.min(1, dt * 8);
        // a little body bounce from the springs
        const lean = U.clamp(-thr * 0.04 + (brake ? 0.05 * Math.sign(st.speed) : 0), -0.08, 0.08);
        st.lean = (st.lean || 0) + (lean - (st.lean || 0)) * Math.min(1, dt * 5);
        o.node.rotation.set(st.pitch + st.lean, yaw, st.roll + st.steer * Math.min(1, Math.abs(st.speed) / max) * 0.06, 'YXZ');
      }
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true);
      st.spin += st.speed * dt / 0.35;
      for (const w of st.wheels) { w.n.rotation.set(w.r0.x + st.spin, w.r0.y + (w.front ? st.steer * 0.45 : 0), w.r0.z, 'YXZ'); }
      if (driving) {
        const back = f.clone().multiplyScalar(-(+c.camDistance || 7));
        const want = p.clone().add(back).add(new THREE.Vector3(0, +c.camHeight || 2.6, 0));
        k.driving.cpos = k.driving.cpos ? k.driving.cpos.lerp(want, 1 - Math.exp(-6 * dt)) : want;
        const look = p.clone().add(new THREE.Vector3(0, 1, 0)).addScaledVector(f, 3);
        k.driving.pose = { pos: k.driving.cpos.clone(), quat: lookQuat(k.driving.cpos, look), fov: 62 + Math.abs(st.speed) * 0.5, key: 'drive', blend: 0.5, blendBack: 0.4 };
        if (k.driving.hud) k.driving.hud.firstChild.textContent = Math.round(Math.abs(st.speed) * 3.6) + ' ';
        if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.5, p.z));
      }
    },
    interact(rt, o, c, st) { if (rt.kit.driving && rt.kit.driving.o === o) exitCar(rt); else enterCar(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Get out' : (c.prompt || 'Drive')
  });
  function related(a, b) { let p = a.parent; while (p) { if (p === b) return true; p = p.parent; } return false; }
  /** The nearest hit along a line that isn't the car itself (or the player), or null. */
  function rayNotSelf(rt, from, to, self) {
    let best = null, bestD = Infinity;
    rt.world.raycastAll(from, to, { skipBackfaces: true }, r => {
      const ro = r.body && r.body.rto;
      if (ro && (ro === self || related(ro, self) || ro.isPlayer)) return;
      if (r.body && r.body.collisionResponse === false) return;
      if (r.distance < bestD) { bestD = r.distance; best = { point: r.hitPointWorld.clone(), body: r.body }; }
    });
    return best;
  }
  function enterCar(rt, o, c, st) {
    const p = rt.player; if (!p) return;
    if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; }
    p.node.visible = false;
    const hud = c.showSpeed !== false ? el('div', 'fzk-speed') : null;
    if (hud) { hud.append(document.createTextNode('0 '), el('small', '', 'km/h')); rt.kit.ui.appendChild(hud); }
    rt.kit.driving = { o, c, st, hud, ent: { o, c, st, spec: K.specs.Vehicle } };
    Fizz.Audio.play('switch', 0.6);
    rt.vm.broadcast('got in ' + o.name);
  }
  function exitCar(rt) {
    const d = rt.kit.driving; if (!d) return;
    const THREE = T(), o = d.o, p = rt.player;
    const side = d.c.exitSide === 'right' ? -1 : 1;
    const r = new THREE.Vector3(Math.cos(o.node.rotation.y), 0, -Math.sin(o.node.rotation.y)).multiplyScalar(-side * (d.st.halfW + 0.9));
    const centre = o.node.getWorldPosition(new THREE.Vector3());
    let pos = centre.clone().add(r);
    const CANNON = rt.CANNON;
    const clear = q => !rayNotSelf(rt, new CANNON.Vec3(centre.x, centre.y + 0.3, centre.z), new CANNON.Vec3(q.x, centre.y + 0.3, q.z), o);
    if (!clear(pos)) { const other = centre.clone().sub(r); if (clear(other)) pos = other; else pos = centre.clone().add(new THREE.Vector3(0, d.st.bottom + 1.2, 0)); }
    const half = p && p.ctrl ? p.ctrl.height / 2 : 1;
    const g = rayNotSelf(rt, new CANNON.Vec3(pos.x, pos.y + 3, pos.z), new CANNON.Vec3(pos.x, pos.y - 10, pos.z), o);
    const standY = g ? g.point.y + half + 0.05 : pos.y + 0.6;
    if (d.hud) d.hud.remove();
    rt.kit.driving = null;
    d.st.speed *= 0.3;
    if (p) {
      p.node.visible = p.visibleFlag;
      rt.setWorldPos(p, new L.Vec(pos.x, standY, pos.z));
      if (p.body && !p.bodyInWorld) { rt.world.addBody(p.body); p.bodyInWorld = true; p.body.velocity.set(0, 0, 0); }
    }
    rt.vm.broadcast('got out ' + o.name);
  }
  K.enterCar = (rt, o) => { const ent = K.entry(o, 'Vehicle'); if (ent && !rt.kit.driving) enterCar(rt, o, ent.c, ent.st); };
  K.exitCar = exitCar;

  /* =================================================================
   * Whiteboard and markers
   * ================================================================= */
  K.def('Whiteboard', {
    label: 'Whiteboard', cat: 'Office & school', icon: 'text', color: 'var(--lemon)',
    desc: 'Draw on its front with the mouse when you are close. Picks up the color of a Marker you are holding. Right mouse erases.',
    defaults: { board: '#f8f8f4', pen: '#1b2330', size: 6, text: 'Math test on Friday!', textColor: '#d0343c', range: 3.5, chalk: false },
    fields: [{ k: 'board', label: 'Board color', type: 'color' }, { k: 'pen', label: 'Pen color', type: 'color' }, { k: 'size', label: 'Pen size', type: 'number', step: 1, min: 1 }, { k: 'text', label: 'Written on it', type: 'textarea' }, { k: 'textColor', label: 'Text color', type: 'color' }, { k: 'range', label: 'Reach (m)', type: 'number', step: 0.5, min: 1 }, { k: 'chalk', label: 'Chalkboard', type: 'bool', text: 'Chalky look' }],
    init(rt, o, c, st) {
      const THREE = T();
      const mesh = o.node.userData.mesh;
      const lb = new THREE.Box3();
      if (mesh && mesh.geometry) { mesh.geometry.computeBoundingBox(); lb.copy(mesh.geometry.boundingBox); } else lb.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
      const ws = o.node.getWorldScale(new THREE.Vector3());
      const w = (lb.max.x - lb.min.x) * ws.x * 0.94, h = (lb.max.y - lb.min.y) * ws.y * 0.9;
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(128, Math.min(1024, Math.round(1024 * h / Math.max(0.01, w))));
      st.cv = cv; st.g = cv.getContext('2d');
      st.tex = new THREE.CanvasTexture(cv); st.tex.colorSpace = THREE.SRGBColorSpace;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: st.tex, roughness: c.chalk ? 0.95 : 0.35 }));
      const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      holder.position.set((lb.min.x + lb.max.x) / 2, (lb.min.y + lb.max.y) / 2, lb.max.z + 0.003);
      holder.add(plane); o.node.add(holder);
      st.plane = plane;
      K.boardClear(st, c);
      if (c.text) K.boardWrite(st, c, c.text);
      st.wrote = c.text;
    },
    update(rt, o, c, st) {
      // text with {variables}: rewrite the board when a variable changes
      if (c.__live && (st.chk = (st.chk || 0) + 1) % 15 === 0 && c.text !== st.wrote) { st.wrote = c.text; K.boardClear(st, c); if (c.text) K.boardWrite(st, c, c.text); }
      const drawing = rt.keys.has('mouse') || rt.keys.has('rightmouse');
      if (!drawing || rt.kit.modal || rt.kit.cine) { st.last = null; return; }
      if (rt.player && K.distToPlayer(rt, o) > (+c.range || 3.5) + 1.5) { st.last = null; return; }
      const THREE = T(), rc = new THREE.Raycaster();
      const center = document.pointerLockElement === rt.canvas;
      const nx = center ? 0 : rt.mouse.x * 2 - 1, ny = center ? 0 : -(rt.mouse.y * 2 - 1);
      rc.setFromCamera(new THREE.Vector2(nx, ny), rt.camera); rc.far = (+c.range || 3.5) + 3;
      const hit = rc.intersectObject(st.plane, false)[0];
      if (!hit || !hit.uv) { st.last = null; return; }
      const x = hit.uv.x * st.cv.width, y = (1 - hit.uv.y) * st.cv.height;
      const erase = rt.keys.has('rightmouse');
      let color = c.pen || '#1b2330';
      const inv = rt.vm.globals.get('__inv');
      if (inv && inv.items[inv.sel] && /marker|chalk|pen/i.test(inv.items[inv.sel].name)) { const d = K.itemDef(rt, inv.items[inv.sel].name); if (d.color) color = d.color; }
      const g = st.g;
      g.strokeStyle = erase ? (c.board || '#f8f8f4') : color; g.lineWidth = (erase ? 5 : 1) * (+c.size || 6); g.lineCap = 'round'; g.lineJoin = 'round';
      g.globalAlpha = c.chalk && !erase ? 0.85 : 1;
      g.beginPath(); if (st.last) g.moveTo(st.last[0], st.last[1]); else g.moveTo(x, y); g.lineTo(x + 0.01, y + 0.01); g.stroke();
      g.globalAlpha = 1;
      st.last = [x, y]; st.tex.needsUpdate = true;
      if (!st.drew) { st.drew = true; rt.vm.broadcast('drew on ' + o.name); }
    }
  });
  K.boardClear = function (st, c) { const g = st.g; g.fillStyle = c.board || '#f8f8f4'; g.fillRect(0, 0, st.cv.width, st.cv.height); if (!c.chalk) { g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 8; g.strokeRect(4, 4, st.cv.width - 8, st.cv.height - 8); } st.tex.needsUpdate = true; st.lineY = 0; };
  K.boardWrite = function (st, c, text) {
    const g = st.g, H = st.cv.height;
    g.fillStyle = c.textColor || '#d0343c'; g.font = `${Math.round(H / 9)}px "Patrick Hand", "Comic Sans MS", "Nunito", cursive`; g.textAlign = 'left'; g.textBaseline = 'top';
    for (const ln of String(text).split('\n')) { st.lineY = (st.lineY || 0) + 1; g.fillText(ln, 40, 20 + (st.lineY - 1) * H / 7.5); }
    st.tex.needsUpdate = true;
  };

  /* =================================================================
   * Seats
   * ================================================================= */
  K.def('Seat', {
    label: 'Seat', cat: 'Office & school', icon: 'player', color: 'var(--lime)',
    desc: 'Press E to sit down here. Look around with the mouse; press E again to stand up.',
    defaults: { eye: [0, 1.05, 0], prompt: 'Sit', freeMouse: false },
    fields: [{ k: 'eye', label: 'Eye spot', type: 'vec3' }, { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'freeMouse', label: 'Free mouse', type: 'bool', text: 'Show the cursor while sitting (to click things)' }],
    interact(rt, o, c, st) {
      const k = rt.kit, p = rt.player; if (!p) return;
      if (k.seated && k.seated.o === o) { standUp(rt); return; }
      const THREE = T();
      const q = o.node.getWorldQuaternion(new THREE.Quaternion());
      const e = c.eye || [0, 1.05, 0];
      const eye = o.node.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(+e[0] || 0, +e[1] || 0, +e[2] || 0).applyQuaternion(q));
      if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; }
      p.node.visible = false;
      const yaw0 = new THREE.Euler().setFromQuaternion(q, 'YXZ').y + Math.PI;
      k.seated = { o, c, eye, yaw: yaw0, pitch: 0, back: p.node.getWorldPosition(new THREE.Vector3()), ent: { o, c, st, spec: K.specs.Seat } };
      if (c.freeMouse && document.pointerLockElement) document.exitPointerLock();
      rt.vm.broadcast('sat on ' + o.name);
    },
    prompt: (rt, o, c) => rt.kit.seated ? 'Stand up' : (c.prompt || 'Sit')
  });
  function standUp(rt) {
    const s = rt.kit.seated, p = rt.player; if (!s) return;
    rt.kit.seated = null;
    if (p) { p.node.visible = p.visibleFlag; rt.setWorldPos(p, new L.Vec(s.back.x, s.back.y + 0.2, s.back.z)); if (p.body && !p.bodyInWorld) { rt.world.addBody(p.body); p.bodyInWorld = true; p.body.velocity.set(0, 0, 0); } if (p.ctrl) p.ctrl.yaw = s.yaw; }
    rt.vm.broadcast('stood up');
  }
  K.standUp = standUp;
  K.hook('pre', rt => {
    const s = rt.kit.seated; if (!s) return;
    const THREE = T();
    if (!s.c.freeMouse || document.pointerLockElement) { s.yaw -= rt.mouse.dx * 0.0024; s.pitch = U.clamp(s.pitch - rt.mouse.dy * 0.0024, -1.2, 1.2); }
    s.pose = { pos: s.eye, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch, s.yaw, 0, 'YXZ')), fov: 70, key: 'seat', blend: 0.3, blendBack: 0.3 };
  });

  /* =================================================================
   * Talkers (NPCs) and the dialogue player
   * ================================================================= */
  K.def('Talker', {
    label: 'Talker (NPC)', cat: 'Story & screens', icon: 'text', color: 'var(--cherry)',
    desc: 'Press E to talk. Says lines in a speech bubble, or starts a dialogue with choices. Turns to face you; a Character Rig makes its mouth move.',
    defaults: { mode: 'lines', dialogue: '', lines: 'Hi there!\nHave you seen my dog?', order: 'in order', face: true, prompt: 'Talk', voice: true },
    fields: [
      { k: 'mode', label: 'Says', type: 'select', options: () => [['lines', 'Lines in a bubble'], ['dialogue', 'A dialogue (with choices)']] },
      { k: 'dialogue', label: 'Dialogue', type: 'dialogue', when: c => c.mode === 'dialogue' },
      { k: 'lines', label: 'Lines', type: 'textarea', when: c => c.mode !== 'dialogue', hint: 'One line per row' },
      { k: 'order', label: 'Order', type: 'select', options: () => [['in order', 'In order'], ['random', 'Random'], ['once', 'In order, then the last one']], when: c => c.mode !== 'dialogue' },
      { k: 'face', label: 'Face you', type: 'bool', text: 'Turns to look at you' }, { k: 'voice', label: 'Voice', type: 'bool', text: 'Little blips while talking' }, { k: 'prompt', label: 'Prompt', type: 'text' }
    ],
    interact(rt, o, c, st) {
      if (c.face !== false && rt.player) st.faceT = 1.2;
      if (c.mode === 'dialogue' && c.dialogue) { K.startDialogue(rt, c.dialogue, { speaker: o }); return; }
      const lines = String(c.lines || '').split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) return;
      st.i = st.i || 0;
      let line;
      if (c.order === 'random') line = lines[Math.floor(Math.random() * lines.length)];
      else { line = lines[Math.min(st.i, lines.length - 1)]; st.i = c.order === 'once' ? Math.min(st.i + 1, lines.length - 1) : (st.i + 1) % lines.length; }
      rt.say(o, line, Math.max(2, line.length * 0.07));
      if (c.voice !== false) Fizz.Audio.play('blip', 0.4);
      rt.vm.broadcast('talked to ' + o.name);
    },
    update(rt, o, c, st, dt) { if (st.faceT > 0 && rt.player) { st.faceT -= dt; const p = rt.posOf(o), q = rt.posOf(rt.player); rt.setYaw(o, Math.atan2(q.x - p.x, q.z - p.z), 1 - Math.exp(-8 * dt)); } },
    prompt: (rt, o, c) => (c.prompt || 'Talk') + ' to ' + o.name
  });
  function fillText(rt, s) {
    return String(s || '').replace(/\{([a-zA-Z_][\w ]*)\}/g, (m, name) => {
      const n = name.trim();
      if (/^money$/i.test(n)) return L.fmtNum(K.money(rt));
      if (/^playername$/i.test(n) && rt.net) return rt.net.name;
      const g = rt.vm.globals;
      for (const k of g.keys()) if (k.toLowerCase() === n.toLowerCase()) return L.toText(g.get(k));
      return m;
    });
  }
  function needOK(rt, ch) {
    const v = String(ch.needValue || '').trim();
    switch (ch.need) {
      case 'item': return K.count(rt, v.split(',')[0].trim()) >= (+(v.split(',')[1] || 1) || 1);
      case 'noitem': return K.count(rt, v) <= 0;
      case 'holding': { const h = K.heldThing(rt); return !!h && nameFits(h.name, v); }
      case 'money': return K.money(rt) >= (+v || 0);
      case 'variable': { const m = v.match(/^\s*([\w ]+?)\s*(==|=|!=|>=|<=|>|<)\s*(.+)$/); if (!m) { const g = getVar(rt, v); return L.truthy(g); } const a = getVar(rt, m[1]); const raw = m[3].trim(); const b = /^(true|yes)$/i.test(raw) ? true : /^(false|no)$/i.test(raw) ? false : /^nothing$/i.test(raw) ? null : isNaN(+raw) ? raw.replace(/^"|"$/g, '') : +raw; switch (m[2]) { case '!=': return !L.equals(a, b); case '>': return a > b; case '<': return a < b; case '>=': return a >= b; case '<=': return a <= b; default: return L.equals(a, b); } }
      default: return true;
    }
  }
  function getVar(rt, name) { const g = rt.vm.globals; for (const k of g.keys()) if (k.toLowerCase() === String(name).trim().toLowerCase()) return g.get(k); return null; }
  function setVar(rt, text) {
    const m = String(text).match(/^\s*([\w ]+?)\s*(=|\+=|-=)\s*(.+)$/); if (!m) return;
    const g = rt.vm.globals; let key = m[1].trim(); for (const k of g.keys()) if (k.toLowerCase() === key.toLowerCase()) key = k;
    let v = m[3].trim(); v = /^-?\d+(\.\d+)?$/.test(v) ? +v : v === 'true' ? true : v === 'false' ? false : v.replace(/^"|"$/g, '');
    if (m[2] === '+=') v = (+g.get(key) || 0) + (+v || 0); if (m[2] === '-=') v = (+g.get(key) || 0) - (+v || 0);
    g.set(key, v);
  }
  /** what the player is holding right now: a carried object (Carryable / Grabbable), else the item picked in the bag */
  K.heldThing = function (rt) {
    const c = rt.k7 && rt.k7.carry; if (c && c.o && !c.o.destroyed) return { o: c.o, name: c.o.name };
    const g = rt.k14 && rt.k14.held; if (g && g.o && !g.o.destroyed) return { o: g.o, name: g.o.name };
    const inv = K.inv(rt), it = inv.items[inv.sel]; return it ? { item: it.name, name: it.name } : null;
  };
  const nameFits = (have, want) => { if (!want) return true; const a = String(have || '').toLowerCase().trim(), b = String(want).toLowerCase().trim(); return a === b || a.replace(/\s*\(\d+\)$/, '') === b || a.startsWith(b + ' '); };
  function takeHeld(rt, want) {
    const h = K.heldThing(rt); if (!h || !nameFits(h.name, want)) return false;
    if (h.item) { K.take(rt, h.item, 1); }
    else {
      if (rt.k7 && rt.k7.carry && rt.k7.carry.o === h.o) { if (h.o.body) h.o.body.angularDamping = rt.k7.carry.damp || 0.01; rt.k7.carry = null; }
      if (rt.k14 && rt.k14.held && rt.k14.held.o === h.o) rt.k14.held = null;
      rt.destroyObj(h.o);
    }
    K.toast(rt, '-1 ' + String(h.name).replace(/\s*\(\d+\)$/, ''));
    return true;
  }
  function spawnThing(rt, v) {
    const [name, where] = v.split(',').map(x => x.trim()); if (!name) return;
    let pos = null;
    const at = where && rt.findByName(where);
    if (at) pos = rt.posOf(at);
    else if (rt.player) { const p = rt.posOf(rt.player), d = new (T().Vector3)(); rt.camera.getWorldDirection(d); d.y = 0; if (d.lengthSq() < 1e-4) d.set(0, 0, -1); d.normalize(); pos = new L.Vec(p.x + d.x * 1.6, p.y + 0.4, p.z + d.z * 1.6); }
    try { rt.spawn(name, pos); } catch (e) { rt.log(e.message, 'warn'); }
  }
  K.doAction = function (rt, action, value) {
    const v = String(value === undefined || value === null ? '' : value).trim();
    switch (action) {
      case 'give': { const [n, a] = v.split(','); if (n) { K.give(rt, n.trim(), +a || 1); K.toast(rt, '+' + (+a || 1) + ' ' + n.trim()); } break; }
      case 'take': { const [n, a] = v.split(','); if (n) K.take(rt, n.trim(), +a || 1); break; }
      case 'money': K.addMoney(rt, +v || 0); if (+v) Fizz.Audio.play('cash'); break;
      case 'spend': K.addMoney(rt, -(+v || 0)); break;
      case 'set': setVar(rt, v); break;
      case 'add': { const [n, a] = v.split(','); if (n && n.trim()) { const amt = a === undefined || a.trim() === '' ? 1 : +a; setVar(rt, n.trim() + ' += ' + (isNaN(amt) ? 1 : amt)); } break; }
      case 'spawn': spawnThing(rt, v); break;
      case 'takeheld': takeHeld(rt, v); break;
      case 'message': if (v) rt.vm.broadcast(v); break;
      case 'cutscene': if (v) K.playCutscene(rt, v); break;
      case 'dialogue': if (v) setTimeout(() => K.startDialogue(rt, v), 0); break;
      case 'scene': if (v) { try { rt.requestLoad(v); } catch (e) { rt.log(e.message, 'warn'); } } break;
      case 'sound': if (v) Fizz.Audio.play(v); break;
      case 'win': rt.endGame(true, v); break;
      case 'lose': rt.endGame(false, v); break;
      case 'heal': K.heal(rt, rt.player, +v || 25); break;
      default: break;
    }
  };
  K.startDialogue = function (rt, name, opts) {
    opts = opts || {};
    const d = typeof name === 'object' ? name : byName(rt.project.dialogues, name);
    if (!d) { rt.log(`There is no dialogue called "${name}". Make one in Tools › Dialogue editor.`, 'warn'); return null; }
    if (rt.kit.dlg) rt.kit.dlg.end(true);
    const nodes = d.nodes || [];
    const run = { d, done: false };
    const wrap = el('div', 'fzk-dlg'); const box = el('div', 'box'); const who = el('div', 'who'); const txt = el('div', 'txt'); const more = el('div', 'more', '▼'); const chs = el('div', 'choices');
    box.append(who, txt, more, chs); wrap.appendChild(box);
    let node = null, shown = 0, full = '', typing = false, speaker = null, blipT = 0, choicesShown = false;
    const findNode = id => nodes.find(n => n.id === id) || nodes.find(n => L.sameText(n.id, id)) || null;
    const speakerObj = n => { const s = n && n.speaker; if (!s) return opts.speaker || null; if (opts.speaker && L.sameText(opts.speaker.name, s)) return opts.speaker; return rt.findByName(s) || null; };
    const setTalking = on => { if (speaker) speaker._talking = on; };
    const show = n => {
      setTalking(false);
      node = n; if (!n) { run.end(); return; }
      speaker = speakerObj(n);
      who.textContent = fillText(rt, n.speaker || (opts.speaker ? opts.speaker.name : '')); who.style.display = who.textContent ? '' : 'none';
      if (n.color) who.style.background = n.color;
      full = fillText(rt, n.text); shown = 0; typing = true; txt.textContent = ''; chs.innerHTML = ''; more.style.display = 'none'; choicesShown = false;
      setTalking(true);
      if (K.onDialogueLine) { try { K.onDialogueLine(rt, box, speaker, n); } catch (e) { /* */ } }
      if (n.sound) Fizz.Audio.play(n.sound);
      if (n.anim && speaker) K.setAnim(rt, speaker, n.anim);
    };
    const finishTyping = () => {
      typing = false; shown = full.length; txt.textContent = full; setTalking(false);
      const choices = (node.choices || []).filter(ch => ch.text && (needOK(rt, ch) || ch.showLocked));
      if (choices.length) {
        choicesShown = true;
        choices.forEach((ch, i) => {
          const ok = needOK(rt, ch);
          const b = el('button'); b.type = 'button'; b.append(el('b', '', String(i + 1)), document.createTextNode((ok ? '' : '🔒 ') + fillText(rt, ch.text)));
          if (!ok) b.disabled = true;
          b.addEventListener('click', ev => { ev.stopPropagation(); pick(ch); });
          chs.appendChild(b);
        });
      } else more.style.display = '';
    };
    const pick = ch => {
      if (!needOK(rt, ch)) return;
      Fizz.Audio.play('click', 0.5);
      K.doAction(rt, ch.action, ch.actionValue);
      rt.vm.broadcast('chose ' + ch.text);
      if (rt.ended || run.done) return;
      const g = (ch.goto || '').trim();
      if (!g || /^end$/i.test(g)) run.end(); else show(findNode(g));
    };
    const advance = () => {
      if (typing) { finishTyping(); return; }
      if (choicesShown) return;
      K.doAction(rt, node.action, node.actionValue);
      if (rt.ended || run.done) return;
      const nx = (node.next || '').trim();
      if (/^end$/i.test(nx)) { run.end(); return; }
      if (nx) { show(findNode(nx)); return; }
      const i = nodes.indexOf(node);
      show(nodes[i + 1] || null);
    };
    run.end = quiet => {
      if (run.done) return;
      run.done = true; setTalking(false);
      m.close();
      if (rt.kit.dlg === run) rt.kit.dlg = null;
      if (!quiet) { rt.vm.broadcast((d.name || 'dialogue') + ' finished'); rt.vm.broadcast('dialogue finished'); }
    };
    run.tick = dt => {
      if (!typing) return;
      shown += dt * (+d.speed || 45);
      const n = Math.min(full.length, Math.floor(shown));
      if (n !== txt.textContent.length) { txt.textContent = full.slice(0, n); blipT -= 1; if (blipT <= 0 && d.voice !== false) { blipT = 3; Fizz.Audio.play('blip', 0.18); } }
      if (n >= full.length) finishTyping();
    };
    const m = K.openModal(rt, wrap, { clear: true, closeOnBack: false, onKey: k => {
      if (/^[1-9]$/.test(k) && choicesShown) { const btn = chs.children[+k - 1]; if (btn && !btn.disabled) btn.click(); return true; }
      if (k === 'space' || k === 'enter' || k === 'e' || k === 'mouse') { advance(); return true; }
      if (k === 'escape' && d.skippable !== false && !choicesShown) { run.end(); return true; }
      return true;
    } });
    m.el.addEventListener('pointerdown', () => advance());
    rt.kit.dlg = run;
    show(opts.node ? findNode(opts.node) : nodes[0]);
    return run;
  };
  K.hook('pre', (rt, dt) => { if (rt.kit.dlg) rt.kit.dlg.tick(dt); });

  /* =================================================================
   * Cutscenes
   * ================================================================= */
  K.playCutscene = function (rt, name) {
    const cs = typeof name === 'object' ? name : byName(rt.project.cutscenes, name);
    if (!cs) { rt.log(`There is no cutscene called "${name}". Make one in Tools › Cutscene editor.`, 'warn'); return null; }
    if (rt.kit.cine) K.stopCutscene(rt, true);
    const THREE = T(), cam = pcam(rt);
    const run = { cs, i: -1, jobs: [], done: false, pose: { pos: cam.position.clone(), quat: cam.quaternion.clone(), fov: cam.fov, key: 'cine', blend: 0 }, t: 0 };
    rt.kit.cine = run;
    rt.kit.ui.classList.add('fzk-cine'); rt.overlay.classList.add('fz-cine');
    const bt = el('div', 'fzk-bar t'), bb = el('div', 'fzk-bar b');
    rt.kit.ui.append(bt, bb); run.bars = [bt, bb];
    if (cs.bars !== false) requestAnimationFrame(() => { bt.classList.add('on'); bb.classList.add('on'); });
    run.fade = el('div', 'fzk-fade'); rt.kit.ui.appendChild(run.fade);
    if (cs.skippable !== false) { run.skip = el('div', 'fzk-skip', 'Esc to skip'); rt.kit.ui.appendChild(run.skip); }
    if (document.pointerLockElement) document.exitPointerLock();
    rt.vm.broadcast((cs.name || 'cutscene') + ' started');
    void THREE;
    return run;
  };
  K.stopCutscene = function (rt, quiet, skipped) {
    const run = rt.kit.cine; if (!run) return;
    if (skipped) {
      for (const j of run.jobs) if (j.finish) j.finish();
      const steps = run.cs.steps || [];
      for (let i = run.i + 1; i < steps.length; i++) { const s = steps[i]; if (['move', 'rotate', 'show', 'hide', 'message', 'music'].includes(s.type)) { const j = startStep(rt, run, s); if (j && j.finish) j.finish(); } }
    }
    run.done = true;
    run.bars.forEach(b => b.classList.remove('on'));
    setTimeout(() => run.bars.forEach(b => b.remove()), 600);
    run.fade.remove(); if (run.skip) run.skip.remove();
    if (run.say) run.say.remove();
    if (run.title) run.title.remove();
    rt.kit.ui.classList.remove('fzk-cine'); rt.overlay.classList.remove('fz-cine');
    run.pose = null; rt.kit.cine = null;
    rt.lastPoseBlendBack = +run.cs.blendBack || 0.6;
    if (!quiet) {
      rt.vm.broadcast((run.cs.name || 'cutscene') + ' finished'); rt.vm.broadcast('cutscene finished');
      const then = run.cs.then || 'continue';
      if (then === 'win') rt.endGame(true, run.cs.thenValue || '');
      else if (then === 'lose') rt.endGame(false, run.cs.thenValue || '');
      else if (then === 'scene' && run.cs.thenValue) { try { rt.requestLoad(run.cs.thenValue); } catch (e) { rt.log(e.message, 'warn'); } }
    }
  };
  function targetObj(rt, name) { if (!name) return null; if (/^player$/i.test(name)) return rt.player; return rt.findByName(name); }
  function shotPose(rt, step, run) {
    const o = targetObj(rt, step.camera);
    let pose = o ? objCamPose(rt, o) : { pos: run.pose.pos.clone(), quat: run.pose.quat.clone(), fov: run.pose.fov };
    const t = targetObj(rt, step.target);
    if (t) pose.quat = lookQuat(pose.pos, centerOf(t));
    if (+step.fov) pose.fov = +step.fov;
    return pose;
  }
  function startStep(rt, run, s) {
    const THREE = T();
    const ease = K.EASE[s.ease] || K.EASE.smooth;
    const secs = Math.max(0, +s.seconds || 0);
    const timed = (fn, fin) => { let t = 0; const j = { done: false, update(dt) { t += dt; const k = secs > 0 ? Math.min(1, t / secs) : 1; fn(ease(k), k, dt); if (k >= 1) j.done = true; }, finish() { fn(1, 1, 0); j.done = true; if (fin) fin(); } }; return j; };
    const P = run.pose;
    switch (s.type) {
      case 'camera': {
        const mv = s.move || 'cut';
        if (mv === 'cut') { const tp = shotPose(rt, s, run); P.pos.copy(tp.pos); P.quat.copy(tp.quat); P.fov = tp.fov; return secs ? timed(() => {}) : null; }
        if (mv === 'glide') { const a = { pos: P.pos.clone(), quat: P.quat.clone(), fov: P.fov }; const tp = shotPose(rt, s, run); return timed(k => { P.pos.lerpVectors(a.pos, tp.pos, k); P.quat.slerpQuaternions(a.quat, tp.quat, k); P.fov = a.fov + (tp.fov - a.fov) * k; }); }
        if (mv === 'orbit' || mv === 'follow' || mv === 'pan') {
          const t = targetObj(rt, s.target);
          if (!t) { rt.log(`Cutscene: "${s.target}" was not found for the ${mv} shot.`, 'warn'); return null; }
          const c0 = centerOf(t), a0 = Math.atan2(P.pos.x - c0.x, P.pos.z - c0.z), r = Math.max(1, +s.radius || Math.hypot(P.pos.x - c0.x, P.pos.z - c0.z) || 5), h = s.height === undefined || s.height === '' ? P.pos.y - c0.y : +s.height;
          const q0 = P.quat.clone(), off = s.offset ? new THREE.Vector3(+s.offset[0] || 0, +s.offset[1] || 3, +s.offset[2] || -6) : new THREE.Vector3(0, 3, -6);
          return timed((k, raw) => {
            const c = centerOf(t);
            if (mv === 'orbit') { const a = a0 + (+s.degrees || 180) * D2R * k; P.pos.set(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r); P.quat.copy(lookQuat(P.pos, c)); }
            else if (mv === 'follow') { const f = rt.forwardOf(t); const yaw = Math.atan2(f.x, f.z); const o2 = off.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); const want = c.clone().add(o2); P.pos.lerp(want, raw === 0 ? 1 : 0.15); P.quat.copy(lookQuat(P.pos, c)); }
            else { P.quat.slerpQuaternions(q0, lookQuat(P.pos, c), k); }
          });
        }
        if (mv === 'player') { run.endBlend = secs; return null; }
        return null;
      }
      case 'say': {
        const who = targetObj(rt, s.speaker);
        if (!run.say) { run.say = el('div', 'fzk-dlg'); const b = el('div', 'box'); b.append(el('div', 'who'), el('div', 'txt'), el('div', 'more', '▼')); run.say.appendChild(b); rt.kit.ui.appendChild(run.say); run.say.addEventListener('pointerdown', ev => { ev.stopPropagation(); const j = run.jobs.find(x => x.wantsClick); if (j) j.click(); }); }
        const b = run.say.firstChild; b.children[0].textContent = s.speaker || ''; b.children[0].style.display = s.speaker ? '' : 'none';
        const full = fillText(rt, s.text); b.children[1].textContent = ''; b.children[2].style.display = 'none';
        run.say.style.display = '';
        let shown = 0, t = 0, clicked = false, blip = 0;
        if (who) who._talking = true;
        if (s.sound) Fizz.Audio.play(s.sound);
        const j = { done: false, wantsClick: true, click() { if (shown < full.length) shown = full.length; else clicked = true; }, update(dt) {
          t += dt; shown = Math.min(full.length, shown + dt * 45);
          const n = Math.floor(shown);
          if (b.children[1].textContent.length !== n) { b.children[1].textContent = full.slice(0, n); if (--blip <= 0) { blip = 3; Fizz.Audio.play('blip', 0.15); } }
          if (n >= full.length) { if (who) who._talking = false; b.children[2].style.display = secs ? 'none' : ''; }
          if ((secs && t >= secs + full.length / 45) || (!secs && clicked)) { j.done = true; run.say.style.display = 'none'; if (who) who._talking = false; }
        }, finish() { j.done = true; if (run.say) run.say.style.display = 'none'; if (who) who._talking = false; } };
        return j;
      }
      case 'dialogue': { const d = K.startDialogue(rt, s.name); if (!d) return null; return { done: false, update() { if (d.done) this.done = true; }, finish() { d.end(true); this.done = true; } }; }
      case 'move': {
        const o = targetObj(rt, s.object); if (!o) { rt.log(`Cutscene: there is nothing called "${s.object}" to move.`, 'warn'); return null; }
        const dest = targetObj(rt, s.to);
        const to = dest ? rt.posOf(dest) : (Array.isArray(s.toPos) ? vec(s.toPos) : null);
        if (!to) { rt.log(`Cutscene: "${s.to}" was not found as a place to move to.`, 'warn'); return null; }
        const from = rt.posOf(o), h = +s.height || 0;
        if ((s.mode || 'glide') === 'teleport' || !secs) { rt.setWorldPos(o, to); if (o.body) o.body.velocity.set(0, 0, 0); return null; }
        return timed((k) => {
          const p = from.add(to.sub(from).mul(k)); if (s.mode === 'arc' || h) p.y += (h || 2) * 4 * k * (1 - k);
          const prev = rt.posOf(o);
          rt.setWorldPos(o, p, true); if (o.body && o.dynamic) o.body.velocity.set(0, 0, 0);
          if (s.face !== false && Math.abs(p.x - prev.x) + Math.abs(p.z - prev.z) > 1e-4) rt.setYaw(o, Math.atan2(p.x - prev.x, p.z - prev.z), 0.25);
          if (o.isPlayer && o.ctrl && s.face !== false && Math.abs(p.x - prev.x) + Math.abs(p.z - prev.z) > 1e-4) o.ctrl.yaw = Math.atan2(-(p.x - prev.x), -(p.z - prev.z));
        });
      }
      case 'rotate': {
        const o = targetObj(rt, s.object); if (!o) return null;
        const from = o.node.quaternion.clone();
        const face = targetObj(rt, s.faceTo);
        let to;
        if (face) { const p = rt.posOf(o), q = rt.posOf(face); to = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(q.x - p.x, q.z - p.z), 0, 'YXZ')); }
        else { const r = s.rotation || [0, 0, 0]; to = new THREE.Quaternion().setFromEuler(new THREE.Euler((+r[0] || 0) * D2R, (+r[1] || 0) * D2R, (+r[2] || 0) * D2R, 'YXZ')); }
        return timed(k => { o.node.quaternion.copy(from).slerp(to, k); rt.syncBodyRotation(o); });
      }
      case 'animate': { const o = targetObj(rt, s.object); const an = String(s.animation || '');
        // an animation you made in Tools › Animation editor
        if (an.startsWith('clip:')) { if (o && Fizz.Kit5 && Fizz.Kit5.playClip) Fizz.Kit5.playClip(rt, o, an.slice(5)); return secs ? timed(() => {}) : null; }
        if (o && !K.setAnim(rt, o, s.animation)) { try { rt.playAnimation(o, s.animation, true); } catch (e) { /* */ } } return secs ? timed(() => {}) : null; }
      case 'show': case 'hide': { const o = targetObj(rt, s.object); if (o) rt.setVisible(o, s.type === 'show'); return null; }
      case 'sound': if (s.name) Fizz.Audio.play(s.name); return secs ? timed(() => {}) : null;
      case 'music': if (s.name) Fizz.Audio.playMusic(s.name); else Fizz.Audio.stopMusic(); return null;
      case 'wait': return timed(() => {});
      case 'fade': { const f = run.fade; const a0 = +f.style.opacity || 0, a1 = s.to === 'clear' ? 0 : 1; f.style.background = s.to === 'white' ? '#fff' : '#000'; return timed(k => { f.style.opacity = String(a0 + (a1 - a0) * k); }); }
      case 'title': {
        if (run.title) run.title.remove();
        const tl = el('div', 'fzk-title'); if (s.small) tl.appendChild(el('small', '', s.small)); tl.appendChild(document.createTextNode(fillText(rt, s.text)));
        tl.style.animationDuration = Math.max(1, secs || 3) + 's'; rt.kit.ui.appendChild(tl); run.title = tl;
        return timed(() => {}, () => tl.remove());
      }
      case 'shake': rt.shakeAmt = +s.strength || 0.4; rt.shakeDur = rt.shakeT = secs || 0.5; return null;
      case 'bars': run.bars.forEach(b => b.classList.toggle('on', s.on !== false && s.on !== 'false')); return null;
      case 'message': if (s.text) rt.vm.broadcast(s.text); return null;
      case 'scene': if (s.name) { try { rt.requestLoad(s.name, null, s.transition); } catch (e) { rt.log(e.message, 'warn'); } } return null;
      default: return K.cutsceneStepExtra && K.cutsceneStepExtra[s.type] ? K.cutsceneStepExtra[s.type](rt, run, s, timed) : null;
    }
  }
  K.hook('pre', (rt, dt) => {
    const run = rt.kit.cine; if (!run || run.done) return;
    for (const j of run.jobs) if (!j.done) j.update(dt);
    run.jobs = run.jobs.filter(j => !j.done);
    const steps = run.cs.steps || [];
    let guard = 0;
    while (!run.jobs.some(j => j.blocking) && guard++ < 200) {
      run.i++;
      if (run.i >= steps.length) { if (!run.jobs.length) K.stopCutscene(rt); break; }
      const s = steps[run.i];
      const j = startStep(rt, run, s);
      if (j) { j.blocking = !(s.together === true || s.together === 'true'); j.update(0); if (!j.done) run.jobs.push(j); }
      if (rt.kit.cine !== run) return;
    }
  });
  K.hook('key', (rt, key) => {
    const run = rt.kit.cine; if (!run || rt.kit.dlg) return false;
    if (key === 'escape' && run.cs.skippable !== false) { K.stopCutscene(rt, false, true); return true; }
    if (key === 'space' || key === 'enter' || key === 'e' || key === 'mouse') { const j = run.jobs.find(x => x.wantsClick); if (j) j.click(); return true; }
    return true;
  });
  K.def('CutsceneTrigger', {
    label: 'Cutscene trigger', cat: 'Story & screens', icon: 'camera', color: 'var(--cherry)',
    desc: 'Plays a cutscene when the game starts, when the player walks into this, presses E on it, or a message is sent.',
    defaults: { cutscene: '', trigger: 'touch', message: '', once: true, prompt: 'Look', hideBox: true },
    fields: [{ k: 'cutscene', label: 'Cutscene', type: 'cutscene' }, { k: 'trigger', label: 'Plays when', type: 'select', options: () => [['start', 'The game starts'], ['touch', 'The player walks in'], ['interact', 'The player presses E'], ['message', 'A message is sent']] }, { k: 'message', label: 'Message', type: 'text', when: c => c.trigger === 'message' }, { k: 'once', label: 'Once', type: 'bool', text: 'Only plays one time' }, { k: 'hideBox', label: 'Hide box', type: 'bool', text: 'Invisible in the game' }],
    init(rt, o, c, st) { if (c.hideBox !== false && c.trigger === 'touch' && o.node.userData.mesh) o.node.userData.mesh.visible = false; if (c.trigger === 'start') setTimeout(() => { if (rt.kit && !st.done) { st.done = true; K.playCutscene(rt, c.cutscene); } }, 30); },
    update(rt, o, c, st) {
      if (c.trigger !== 'touch' || !rt.player || (st.done && c.once !== false)) return;
      const THREE = T(); const p = rt.player.node.getWorldPosition(new THREE.Vector3()); const lp = o.node.worldToLocal(p);
      const inside = Math.abs(lp.x) <= 0.5 && Math.abs(lp.z) <= 0.5 && lp.y > -0.5 - 1.5 / Math.max(0.1, o.node.scale.y) && lp.y < 0.5 + 1.5 / Math.max(0.1, o.node.scale.y);
      if (inside && !st.inside && !rt.kit.cine) { st.done = true; K.playCutscene(rt, c.cutscene); }
      st.inside = inside;
    },
    interact(rt, o, c, st) { st.done = true; K.playCutscene(rt, c.cutscene); },
    canInteract: ent => ent.c.trigger === 'interact' && !(ent.st.done && ent.c.once !== false),
    prompt: (rt, o, c) => c.prompt || 'Look'
  });
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'CutsceneTrigger' && ent.c.trigger === 'message' && L.sameText(ent.c.message, m) && !(ent.st.done && ent.c.once !== false)) { ent.st.done = true; K.playCutscene(rt, ent.c.cutscene); } });

  /* =================================================================
   * Spawner, weapon, shop
   * ================================================================= */
  K.def('Spawner', {
    label: 'Spawner', cat: 'AI & movement', icon: 'plus', color: 'var(--lime)',
    desc: 'Makes copies of an object (or prefab) every few seconds near here. Great for enemies, coins, pipes and falling things.',
    defaults: { what: '', every: 3, max: 5, count: 1, radius: 3, start: 'start', message: '', lifetime: 0, randomTurn: true },
    fields: [{ k: 'what', label: 'Copies of', type: 'object', prefabs: true }, { k: 'every', label: 'Every (s)', type: 'number', step: 0.5, min: 0.1 }, { k: 'count', label: 'How many', type: 'number', step: 1, min: 1 }, { k: 'max', label: 'Max alive', type: 'number', step: 1, min: 1 }, { k: 'radius', label: 'Spread (m)', type: 'number', step: 0.5, min: 0 }, { k: 'lifetime', label: 'Disappear after (s)', type: 'number', step: 1, min: 0, hint: '0 = stays' }, { k: 'randomTurn', label: 'Random turn', type: 'bool', text: 'Face a random way' }, { k: 'start', label: 'Starts', type: 'select', options: () => [['start', 'When the game starts'], ['message', 'On a message']] }, { k: 'message', label: 'Message', type: 'text', when: c => c.start === 'message' }],
    init(rt, o, c, st) { st.on = c.start !== 'message'; st.t = 0; st.made = []; if (o.node.userData.mesh && U.comp(o.data, 'MeshRenderer') && !U.comp(o.data, 'Collider')) o.node.userData.mesh.visible = false; },
    update(rt, o, c, st, dt) {
      if (!st.on || !c.what) return;
      st.t += dt;
      st.made = st.made.filter(x => !x.o.destroyed);
      for (const x of st.made) if (+c.lifetime > 0 && rt.time - x.t > +c.lifetime) rt.destroyObj(x.o);
      if (st.t < (+c.every || 3)) return;
      st.t = 0;
      for (let i = 0; i < (+c.count || 1) && st.made.length < (+c.max || 5); i++) {
        const p = rt.posOf(o), a = Math.random() * Math.PI * 2, r = Math.random() * (+c.radius || 0);
        try {
          const n = rt.spawn(c.what, new L.Vec(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r));
          if (n) { if (c.randomTurn !== false) rt.setYaw(n, Math.random() * Math.PI * 2); st.made.push({ o: n, t: rt.time }); }
        } catch (e) { if (!st.warned) { st.warned = true; rt.log('Spawner on ' + o.name + ': ' + e.message, 'warn'); } st.on = false; }
      }
    }
  });
  K.hook('message', (rt, m) => { for (const ent of rt.kit.entries) if (ent.c.type === 'Spawner' && ent.c.start === 'message' && L.sameText(ent.c.message, m)) ent.st.on = !ent.st.on; });

  K.def('Weapon', {
    label: 'Weapon', cat: 'Combat', icon: 'error', color: 'var(--cherry)',
    desc: 'Put it on the player. Click to shoot or swing. Hits things with Health. R reloads.',
    defaults: { kind: 'blaster', damage: 25, rate: 4, auto: false, ammo: 12, spare: 60, reload: 1.2, speed: 40, range: 60, color: '#ffd23f', sound: 'pew', hits: '', crosshair: true },
    fields: [{ k: 'kind', label: 'Type', type: 'select', options: () => [['blaster', 'Blaster (flying bolts)'], ['laser', 'Laser (instant hit)'], ['melee', 'Melee (swing up close)']] }, { k: 'damage', label: 'Damage', type: 'number', step: 5, min: 0 }, { k: 'rate', label: 'Shots / second', type: 'number', step: 0.5, min: 0.2 }, { k: 'auto', label: 'Automatic', type: 'bool', text: 'Hold the mouse to keep shooting' }, { k: 'ammo', label: 'Magazine', type: 'number', step: 1, min: 0, hint: '0 = never runs out', when: c => c.kind !== 'melee' }, { k: 'spare', label: 'Spare ammo', type: 'number', step: 10, min: 0, when: c => c.kind !== 'melee' && +c.ammo > 0 }, { k: 'reload', label: 'Reload (s)', type: 'number', step: 0.1, min: 0, when: c => c.kind !== 'melee' && +c.ammo > 0 }, { k: 'speed', label: 'Bolt speed', type: 'number', step: 5, min: 1, when: c => c.kind === 'blaster' }, { k: 'range', label: 'Range (m)', type: 'number', step: 5, min: 1 }, { k: 'color', label: 'Color', type: 'color' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'hits', label: 'Only hits', type: 'text', hint: 'A name or tag, or empty for anything' }, { k: 'crosshair', label: 'Crosshair', type: 'bool', text: 'Show a hit marker' }],
    init(rt, o, c, st) {
      st.mag = +c.ammo || 0; st.spare = +c.spare || 0; st.cool = 0; st.reloading = 0; st.bolts = [];
      if (+c.ammo > 0 && c.kind !== 'melee') { st.hud = el('div', 'fzk-ammo'); rt.kit.ui.appendChild(st.hud); }
      st.hit = el('div', 'fzk-hit'); rt.kit.ui.appendChild(st.hit);
    },
    update(rt, o, c, st, dt) {
      st.cool -= dt;
      if (st.reloading > 0) { st.reloading -= dt; if (st.reloading <= 0) { const need = (+c.ammo) - st.mag, got = Math.min(need, st.spare); st.mag += got; st.spare -= got; } }
      if (st.hud) st.hud.innerHTML = st.reloading > 0 ? 'Reloading…' : `${st.mag}<small> / ${st.spare}</small>`;
      const blocked = rt.inputBlocked && rt.inputBlocked();
      const want = !blocked && !rt.ended && (c.auto ? rt.keys.has('mouse') : rt.pressedNow.has('mouse'));
      if (want && st.cool <= 0 && st.reloading <= 0) {
        if (+c.ammo > 0 && c.kind !== 'melee' && st.mag <= 0) { if (st.spare > 0) { st.reloading = +c.reload || 1.2; Fizz.Audio.play('reload'); } else Fizz.Audio.play('click'); st.cool = 0.3; }
        else { shoot(rt, o, c, st); st.cool = 1 / Math.max(0.2, +c.rate || 4); if (+c.ammo > 0 && c.kind !== 'melee') st.mag--; }
      }
      if (rt.pressedNow.has('r') && +c.ammo > 0 && st.mag < +c.ammo && st.spare > 0 && st.reloading <= 0) { st.reloading = +c.reload || 1.2; Fizz.Audio.play('reload'); }
      updateBolts(rt, o, c, st, dt);
    },
    dispose(rt, o, c, st) { for (const b of st.bolts || []) rt.scene.remove(b.mesh); }
  });
  function canHit(c, t) { if (!t || t.destroyed) return false; if (c.hits && !(L.sameText(t.name, c.hits) || L.sameText(t.tag, c.hits))) return false; return true; }
  function hitThing(rt, c, st, t, point) {
    let x = t; while (x && !K.entry(x, 'Health') && x.parent) x = x.parent;
    if (x && K.entry(x, 'Health') && canHit(c, x)) { K.damage(rt, x, +c.damage || 0); st.hit.style.opacity = '1'; setTimeout(() => { st.hit.style.opacity = '0'; }, 120); Fizz.Audio.play('hit', 0.5); }
    if (t && t.body && t.dynamic && !t.isPlayer) { const f = pcam(rt).getWorldDirection(new (T().Vector3)()); t.body.velocity.x += f.x * 4; t.body.velocity.y += 2; t.body.velocity.z += f.z * 4; t.body.wakeUp(); }
    if (point) rt.burst(new L.Vec(point.x, point.y, point.z), 'sparkle');
    rt.vm.broadcast('hit ' + (x || t).name);
  }
  function shoot(rt, o, c, st) {
    const THREE = T(), cam = pcam(rt);
    if (c.sound) Fizz.Audio.play(c.sound, 0.6);
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    const fp = rt.player && rt.player.ctrl && rt.player.ctrl.view === 'first';
    let origin = cam.position.clone();
    if (!fp && rt.player) { origin = rt.player.node.getWorldPosition(new THREE.Vector3()); origin.y += 0.4; const f = rt.forwardOf(rt.player); const v = rt.player.ctrl && rt.player.ctrl.view; if (!(document.pointerLockElement) || c.kind === 'melee' || v === 'topdown' || v === 'side') dir.set(f.x, 0, f.z).normalize(); }
    if (c.kind === 'melee') {
      if (rt.player) K.setAnim(rt, rt.player, 'attack');
      Fizz.Audio.play('whoosh', 0.5);
      const pp = rt.player ? rt.posOf(rt.player) : new L.Vec(origin.x, origin.y, origin.z);
      const reach = +c.range > 6 ? 3 : +c.range || 3, front = [], near = [];
      for (const t of rt.objects) {
        if (t === o || t.isPlayer || t.destroyed || !t.visible || !K.entry(t, 'Health')) continue;
        const d = rt.posOf(t).sub(pp); const flat = Math.hypot(d.x, d.z);
        if (flat > reach || Math.abs(d.y) > 2.5) continue;
        if (flat < 1 || (d.x * dir.x + d.z * dir.z) / Math.max(0.01, flat) > 0.2) front.push(t); else near.push([flat, t, d]);
      }
      if (!front.length && near.length) { near.sort((a, b) => a[0] - b[0]); const [, t, d] = near[0]; front.push(t); if (rt.player && rt.player.ctrl && rt.player.ctrl.view !== 'first') rt.player.ctrl.yaw = Math.atan2(-d.x, -d.z); }
      for (const t of front) hitThing(rt, c, st, t, null);
      return;
    }
    if (c.kind === 'laser') {
      const rc = new THREE.Raycaster(origin, dir, 0.1, +c.range || 60);
      const meshes = rt.objects.filter(t => !t.destroyed && t.visible && !t.isPlayer && t.node.userData.mesh).map(t => t.node.userData.mesh);
      const h = rc.intersectObjects(meshes, true)[0];
      const end = h ? h.point : origin.clone().addScaledVector(dir, +c.range || 60);
      const g = new THREE.BufferGeometry().setFromPoints([origin.clone().addScaledVector(dir, 0.3).add(new THREE.Vector3(0, -0.12, 0)), end]);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c.color || '#ff4f5a' }));
      rt.scene.add(line); setTimeout(() => { rt.scene.remove(line); g.dispose(); }, 70);
      if (h) { let n = h.object; while (n && !(n.userData && n.userData.rto)) n = n.parent; if (n) hitThing(rt, c, st, n.userData.rto, h.point); }
      return;
    }
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: c.color || '#ffd23f', toneMapped: false }));
    mesh.position.copy(origin).addScaledVector(dir, 0.6).add(new THREE.Vector3(0, -0.1, 0));
    rt.scene.add(mesh);
    st.bolts.push({ mesh, vel: dir.clone().multiplyScalar(+c.speed || 40), life: (+c.range || 60) / (+c.speed || 40) });
  }
  function updateBolts(rt, o, c, st, dt) {
    if (!st.bolts.length) return;
    const CANNON = rt.CANNON, res = new CANNON.RaycastResult();
    for (const b of st.bolts) {
      b.life -= dt;
      const p = b.mesh.position, n = p.clone().addScaledVector(b.vel, dt);
      res.reset();
      rt.world.raycastClosest(new CANNON.Vec3(p.x, p.y, p.z), new CANNON.Vec3(n.x, n.y, n.z), { skipBackfaces: true, collisionFilterMask: ~2 }, res);
      let hit = res.hasHit ? res.body.rto : null;
      if (!hit) for (const t of rt.objects) { if (t.isPlayer || t.destroyed || !t.visible || !K.entry(t, 'Health') || t.body) continue; if (rt.posOf(t).sub(new L.Vec(n.x, n.y, n.z)).length < 0.8) { hit = t; break; } }
      if (res.hasHit || hit) { if (hit) hitThing(rt, c, st, hit, res.hasHit ? res.hitPointWorld : n); else rt.burst(new L.Vec(n.x, n.y, n.z), 'sparkle'); b.life = 0; }
      p.copy(n);
      if (b.life <= 0) { rt.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.dead = true; }
    }
    st.bolts = st.bolts.filter(b => !b.dead);
  }

  K.def('Shop', {
    label: 'Shop', cat: 'Survival & money', icon: 'folder', color: 'var(--lemon)',
    desc: 'Press E to open a shop. Buy items with your Money.',
    defaults: { title: 'Snack machine', items: [{ item: 'Apple', price: 2 }, { item: 'Soda', price: 3 }, { item: 'Battery', price: 5 }], prompt: 'Shop' },
    fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'items', label: 'For sale', type: 'list', item: 'shopItem', add: () => ({ item: 'Apple', price: 1 }) }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    interact(rt, o, c) { openShop(rt, c); },
    prompt: (rt, o, c) => c.prompt || 'Shop'
  });
  function openShop(rt, c) {
    const box = el('div', 'fzk-shop');
    const mc = rt.kit.moneyComp || { symbol: '🪙' };
    box.appendChild(el('h2', '', c.title || 'Shop'));
    const wallet = el('div', 'wallet', 'You have ' + (mc.symbol || '') + ' ' + L.fmtNum(K.money(rt)));
    box.appendChild(wallet);
    for (const it of c.items || []) {
      const d = K.itemDef(rt, it.item);
      const row = el('div', 'row'); row.append(el('div', 'ic', d.icon || '📦'), el('div', 'nm', it.item));
      const b = el('button', '', (mc.symbol || '') + ' ' + it.price); b.type = 'button';
      if (K.money(rt) < +it.price) b.disabled = true;
      b.addEventListener('click', () => { if (K.money(rt) >= +it.price) { K.addMoney(rt, -it.price); K.give(rt, it.item, 1); Fizz.Audio.play('cash'); rt.vm.broadcast('bought ' + it.item); m.close(); openShop(rt, c); } });
      row.appendChild(b); box.appendChild(row);
    }
    const m = K.openModal(rt, box, { onKey: k => { if (k === 'e') { m.close(); return true; } return false; } });
  }

  /* =================================================================
   * Chess (full rules, a computer player, and online play)
   * ================================================================= */
  const CH = (() => {
    const N = 'pnbrqk';
    const VAL = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };
    const start = () => {
      const b = new Array(64).fill(null), back = 'rnbqkbnr';
      for (let f = 0; f < 8; f++) { b[f] = 'w' + back[f]; b[8 + f] = 'wp'; b[48 + f] = 'bp'; b[56 + f] = 'b' + back[f]; }
      return { b, turn: 'w', castle: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1, history: [] };
    };
    const at = (s, f, r) => (f < 0 || f > 7 || r < 0 || r > 7) ? undefined : s.b[r * 8 + f];
    function attacked(s, sq, by) {
      const f = sq % 8, r = sq >> 3;
      const pd = by === 'w' ? -1 : 1;
      for (const df of [-1, 1]) if (at(s, f + df, r + pd) === by + 'p') return true;
      for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) if (at(s, f + a, r + b) === by + 'n') return true;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && at(s, f + a, r + b) === by + 'k') return true;
      const ray = (dirs, kinds) => { for (const [a, b] of dirs) { let x = f + a, y = r + b; while (true) { const p = at(s, x, y); if (p === undefined) break; if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break; } x += a; y += b; } } return false; };
      return ray([[1, 0], [-1, 0], [0, 1], [0, -1]], 'rq') || ray([[1, 1], [1, -1], [-1, 1], [-1, -1]], 'bq');
    }
    function pseudo(s) {
      const out = [], me = s.turn, op = me === 'w' ? 'b' : 'w';
      for (let sq = 0; sq < 64; sq++) {
        const p = s.b[sq]; if (!p || p[0] !== me) continue;
        const f = sq % 8, r = sq >> 3, k = p[1];
        const add = (tf, tr, extra) => { const t = tr * 8 + tf; out.push(Object.assign({ from: sq, to: t }, extra || {})); };
        if (k === 'p') {
          const d = me === 'w' ? 1 : -1, sr = me === 'w' ? 1 : 6, last = me === 'w' ? 7 : 0;
          if (at(s, f, r + d) === null) { add(f, r + d, r + d === last ? { promo: 'q' } : null); if (r === sr && at(s, f, r + 2 * d) === null) add(f, r + 2 * d, { double: true }); }
          for (const df of [-1, 1]) { const t = at(s, f + df, r + d); if (t && t[0] === op) add(f + df, r + d, r + d === last ? { promo: 'q' } : null); if ((r + d) * 8 + f + df === s.ep && f + df >= 0 && f + df < 8) add(f + df, r + d, { enpassant: true }); }
        } else if (k === 'n' || k === 'k') {
          const steps = k === 'n' ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
          for (const [a, b] of steps) { const t = at(s, f + a, r + b); if (t === undefined) continue; if (!t || t[0] === op) add(f + a, r + b); }
          if (k === 'k') {
            const rr = me === 'w' ? 0 : 7;
            if (sq === rr * 8 + 4 && !attacked(s, sq, op)) {
              if (s.castle[me + 'K'] && !s.b[rr * 8 + 5] && !s.b[rr * 8 + 6] && s.b[rr * 8 + 7] === me + 'r' && !attacked(s, rr * 8 + 5, op) && !attacked(s, rr * 8 + 6, op)) add(6, rr, { castle: 'K' });
              if (s.castle[me + 'Q'] && !s.b[rr * 8 + 3] && !s.b[rr * 8 + 2] && !s.b[rr * 8 + 1] && s.b[rr * 8] === me + 'r' && !attacked(s, rr * 8 + 3, op) && !attacked(s, rr * 8 + 2, op)) add(2, rr, { castle: 'Q' });
            }
          }
        } else {
          const dirs = k === 'r' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : k === 'b' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
          for (const [a, b] of dirs) { let x = f + a, y = r + b; while (true) { const t = at(s, x, y); if (t === undefined) break; if (!t) add(x, y); else { if (t[0] === op) add(x, y); break; } x += a; y += b; } }
        }
      }
      return out;
    }
    function make(s, m) {
      const u = { m, cap: s.b[m.to], castle: Object.assign({}, s.castle), ep: s.ep, moved: s.b[m.from] };
      const p = s.b[m.from], me = p[0];
      if (m.enpassant) { const cs = m.to + (me === 'w' ? -8 : 8); u.cap = s.b[cs]; u.capSq = cs; s.b[cs] = null; }
      s.b[m.to] = m.promo ? me + m.promo : p; s.b[m.from] = null;
      if (m.castle) { const rr = me === 'w' ? 0 : 7; if (m.castle === 'K') { s.b[rr * 8 + 5] = s.b[rr * 8 + 7]; s.b[rr * 8 + 7] = null; } else { s.b[rr * 8 + 3] = s.b[rr * 8]; s.b[rr * 8] = null; } }
      if (p[1] === 'k') { s.castle[me + 'K'] = false; s.castle[me + 'Q'] = false; }
      for (const [sq, key] of [[0, 'wQ'], [7, 'wK'], [56, 'bQ'], [63, 'bK']]) if (m.from === sq || m.to === sq) s.castle[key] = false;
      s.ep = m.double ? (m.from + m.to) / 2 : -1;
      s.turn = me === 'w' ? 'b' : 'w';
      s.history.push(u);
      return u;
    }
    function undo(s) {
      const u = s.history.pop(); if (!u) return;
      const m = u.m, me = u.moved[0];
      s.b[m.from] = u.moved; s.b[m.to] = m.enpassant ? null : u.cap;
      if (m.enpassant) s.b[u.capSq] = u.cap;
      if (m.castle) { const rr = me === 'w' ? 0 : 7; if (m.castle === 'K') { s.b[rr * 8 + 7] = s.b[rr * 8 + 5]; s.b[rr * 8 + 5] = null; } else { s.b[rr * 8] = s.b[rr * 8 + 3]; s.b[rr * 8 + 3] = null; } }
      s.castle = u.castle; s.ep = u.ep; s.turn = me;
    }
    const kingSq = (s, c) => s.b.indexOf(c + 'k');
    function legal(s) { const me = s.turn, op = me === 'w' ? 'b' : 'w'; return pseudo(s).filter(m => { make(s, m); const ok = !attacked(s, kingSq(s, me), op); undo(s); return ok; }); }
    function status(s) { const ms = legal(s); const inCheck = attacked(s, kingSq(s, s.turn), s.turn === 'w' ? 'b' : 'w'); if (!ms.length) return inCheck ? 'mate' : 'stalemate'; return inCheck ? 'check' : 'play'; }
    const CENTER = [0, 1, 2, 3, 3, 2, 1, 0];
    function evaluate(s) {
      let v = 0;
      for (let sq = 0; sq < 64; sq++) {
        const p = s.b[sq]; if (!p) continue;
        const f = sq % 8, r = sq >> 3;
        let x = VAL[p[1]] + (p[1] === 'k' ? 0 : (CENTER[f] + CENTER[r]) * (p[1] === 'n' || p[1] === 'b' ? 6 : 3));
        if (p[1] === 'p') x += (p[0] === 'w' ? r : 7 - r) * 8;
        v += p[0] === 'w' ? x : -x;
      }
      return v;
    }
    function search(s, depth, a, b) {
      if (depth === 0) return (s.turn === 'w' ? 1 : -1) * evaluate(s);
      const ms = legal(s);
      if (!ms.length) return attacked(s, kingSq(s, s.turn), s.turn === 'w' ? 'b' : 'w') ? -99999 - depth : 0;
      ms.sort((x, y) => (s.b[y.to] ? VAL[s.b[y.to][1]] : 0) - (s.b[x.to] ? VAL[s.b[x.to][1]] : 0));
      for (const m of ms) { make(s, m); const v = -search(s, depth - 1, -b, -a); undo(s); if (v >= b) return b; if (v > a) a = v; }
      return a;
    }
    function best(s, level) {
      const ms = legal(s); if (!ms.length) return null;
      const depth = level >= 3 ? 3 : level === 2 ? 2 : 1;
      let bestM = null, bestV = -Infinity;
      for (const m of ms.sort(() => Math.random() - 0.5)) { make(s, m); const v = -search(s, depth - 1, -Infinity, Infinity) + (level <= 1 ? Math.random() * 60 : Math.random() * 6); undo(s); if (v > bestV) { bestV = v; bestM = m; } }
      return bestM;
    }
    return { start, legal, make, undo, status, best, N };
  })();
  K.Chess = CH;
  const CHESS_STYLES = { classic: ['#f0d9b5', '#b58863', '#fbf1e3', '#2a1a12'], wood: ['#e3c08d', '#8a5a2b', '#f6e7c8', '#3a2010'], marble: ['#eeeeee', '#8c96a3', '#ffffff', '#20242b'], neon: ['#1d2740', '#0d1222', '#7fe9ff', '#ff4fd8'], school: ['#ffe9a8', '#3f8f5a', '#ffffff', '#24324a'] };
  function lathe(kind) {
    const THREE = T();
    const prof = { p: [[0, 0], [0.36, 0], [0.36, 0.08], [0.2, 0.16], [0.13, 0.42], [0.2, 0.5], [0.0, 0.72]], r: [[0, 0], [0.4, 0], [0.4, 0.1], [0.26, 0.2], [0.24, 0.62], [0.34, 0.7], [0.34, 0.9], [0, 0.9]], b: [[0, 0], [0.4, 0], [0.4, 0.1], [0.22, 0.2], [0.14, 0.7], [0.24, 0.82], [0.1, 1.08], [0, 1.16]], q: [[0, 0], [0.44, 0], [0.44, 0.1], [0.24, 0.22], [0.15, 0.96], [0.32, 1.08], [0.2, 1.22], [0, 1.3]], k: [[0, 0], [0.44, 0], [0.44, 0.1], [0.25, 0.22], [0.16, 1.0], [0.3, 1.12], [0.22, 1.28], [0, 1.3]], n: [[0, 0], [0.4, 0], [0.4, 0.1], [0.24, 0.2], [0.22, 0.42], [0, 0.42]] }[kind];
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 18);
    const parts = [g];
    if (kind === 'p') { const h = new THREE.SphereGeometry(0.17, 14, 10); h.translate(0, 0.72, 0); parts.push(h); }
    if (kind === 'k') { const a = new THREE.BoxGeometry(0.07, 0.3, 0.07); a.translate(0, 1.42, 0); const b2 = new THREE.BoxGeometry(0.22, 0.07, 0.07); b2.translate(0, 1.45, 0); parts.push(a, b2); }
    if (kind === 'q') { const h = new THREE.SphereGeometry(0.09, 10, 8); h.translate(0, 1.36, 0); parts.push(h); }
    if (kind === 'n') { const h = new THREE.BoxGeometry(0.26, 0.62, 0.46); h.translate(0, 0.72, 0.05); const s2 = new THREE.BoxGeometry(0.24, 0.22, 0.32); s2.translate(0, 0.86, -0.22); parts.push(h, s2); }
    return parts;
  }
  K.def('ChessBoard', {
    label: 'Chess board', cat: 'Games', icon: 'grid', color: 'var(--lemon)',
    desc: 'A real chess game on top of this object. Press E to play from a top-down camera; click a piece, then a square. Play a friend on the same computer, the computer, or people online.',
    defaults: { vs: 'computer', level: 2, side: 'white', style: 'classic', showMoves: true, prompt: 'Play chess' },
    fields: [{ k: 'vs', label: 'Opponent', type: 'select', options: () => [['computer', 'The computer'], ['local', 'A friend (same computer)'], ['online', 'People online (multiplayer)']] }, { k: 'level', label: 'Computer level', type: 'select', options: () => [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], num: true, when: c => c.vs === 'computer' }, { k: 'side', label: 'You play', type: 'select', options: () => [['white', 'White'], ['black', 'Black'], ['random', 'Random']], when: c => c.vs === 'computer' }, { k: 'style', label: 'Style', type: 'select', options: () => Object.keys(CHESS_STYLES).map(k => [k, k]) }, { k: 'showMoves', label: 'Hints', type: 'bool', text: 'Show where a piece can go' }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) {
      const THREE = T();
      const mesh = o.node.userData.mesh;
      const lb = new THREE.Box3();
      if (mesh && mesh.geometry) { mesh.geometry.computeBoundingBox(); lb.copy(mesh.geometry.boundingBox); } else lb.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
      const ws = o.node.getWorldScale(new THREE.Vector3());
      const size = Math.min((lb.max.x - lb.min.x) * ws.x, (lb.max.z - lb.min.z) * ws.z) * 0.92;
      const sty = CHESS_STYLES[c.style] || CHESS_STYLES.classic;
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d');
      g.fillStyle = sty[3]; g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { g.fillStyle = (r + f) % 2 ? sty[0] : sty[1]; g.fillRect(16 + f * 60, 16 + (7 - r) * 60, 60, 60); }
      g.fillStyle = sty[2]; g.font = '700 11px "JetBrains Mono", monospace'; g.textAlign = 'center';
      for (let f = 0; f < 8; f++) { g.fillText('abcdefgh'[f], 46 + f * 60, 509); g.fillText(String(f + 1), 8, 50 + (7 - f) * 60); }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const holder = new THREE.Group(); holder.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      holder.position.set((lb.min.x + lb.max.x) / 2, lb.max.y + 0.002, (lb.min.z + lb.max.z) / 2);
      o.node.add(holder);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
      plane.rotation.x = -Math.PI / 2; plane.receiveShadow = true; holder.add(plane);
      st.holder = holder; st.plane = plane; st.size = size; st.cell = size * (60 / 512); st.sty = sty;
      st.pieces = new THREE.Group(); holder.add(st.pieces);
      st.marks = new THREE.Group(); holder.add(st.marks);
      st.geo = {}; for (const k of 'pnbrqk') { const parts = lathe(k); st.geo[k] = parts; }
      st.mat = { w: new THREE.MeshStandardMaterial({ color: sty[2], roughness: 0.35, metalness: 0.05 }), b: new THREE.MeshStandardMaterial({ color: sty[3], roughness: 0.35, metalness: 0.05 }) };
      if (c.style === 'neon') { st.mat.w.emissive = new THREE.Color(sty[2]); st.mat.w.emissiveIntensity = 0.5; st.mat.b.emissive = new THREE.Color(sty[3]); st.mat.b.emissiveIntensity = 0.5; }
      newGame(rt, o, c, st);
    },
    update(rt, o, c, st, dt) {
      if (st.aiT > 0) { st.aiT -= dt; if (st.aiT <= 0) aiMove(rt, o, c, st); }
      for (const m of st.pieces.children) { if (m.userData.to) { m.position.lerp(m.userData.to, 1 - Math.exp(-14 * dt)); } }
      const k = rt.kit;
      if (k.chess && k.chess.o === o) {
        const THREE = T();
        const center = st.holder.getWorldPosition(new THREE.Vector3());
        const flip = st.mySide === 'b' ? -1 : 1;
        const q = o.node.getWorldQuaternion(new THREE.Quaternion());
        const back = new THREE.Vector3(0, 0, 1).applyQuaternion(q).multiplyScalar(st.size * 0.62 * flip);
        const pos = center.clone().add(back).add(new THREE.Vector3(0, st.size * 1.45, 0));
        k.chess.pose = { pos, quat: lookQuat(pos, center.clone().add(back.clone().multiplyScalar(-0.08))), fov: 50, key: 'chess', blend: 0.6, blendBack: 0.5 };
      }
    },
    interact(rt, o, c, st) { if (rt.kit.chess) leaveChess(rt); else joinChess(rt, o, c, st); },
    prompt: (rt, o, c) => rt.kit.chess ? 'Leave the board' : (c.prompt || 'Play chess'),
    range: 3
  });
  function sqPos(st, sq) { const THREE = T(); const f = sq % 8, r = sq >> 3; return new THREE.Vector3((f - 3.5) * st.cell, 0, -(r - 3.5) * st.cell); }
  function renderPieces(st) {
    const THREE = T();
    const old = new Map(); for (const m of st.pieces.children) old.set(m.userData.key, m);
    const keep = new Set();
    st.s.b.forEach((p, sq) => {
      if (!p) return;
      const key = p + '@' + sq;
      let m = st.byId && st.byId[sq] && st.byId[sq].userData.code === p ? st.byId[sq] : null;
      if (!m) {
        m = new THREE.Group();
        for (const g of st.geo[p[1]]) { const mm = new THREE.Mesh(g, st.mat[p[0]]); mm.castShadow = true; m.add(mm); }
        const sc = st.cell * 0.85; m.scale.set(sc, sc, sc);
        if (p[1] === 'n') m.rotation.y = p[0] === 'w' ? 0 : Math.PI;
        m.userData.code = p; st.pieces.add(m);
        m.position.copy(sqPos(st, sq));
      }
      m.userData.key = key; m.userData.sq = sq; m.userData.to = sqPos(st, sq);
      keep.add(m);
    });
    for (const m of st.pieces.children.slice()) if (!keep.has(m)) st.pieces.remove(m);
    st.byId = {}; for (const m of st.pieces.children) st.byId[m.userData.sq] = m;
    void old;
  }
  function relink(st, mv) { const me = st.s.b[mv.from] ? st.s.b[mv.from][0] : 'w'; if (st.byId && st.byId[mv.from]) { const m = st.byId[mv.from]; delete st.byId[mv.from]; if (st.byId[mv.to] && st.byId[mv.to] !== m) st.pieces.remove(st.byId[mv.to]); st.byId[mv.to] = m; if (mv.promo) { st.pieces.remove(m); delete st.byId[mv.to]; } } if (mv.enpassant && st.byId) { const cs = mv.to + (me === 'w' ? -8 : 8); if (st.byId[cs]) { st.pieces.remove(st.byId[cs]); delete st.byId[cs]; } } if (mv.castle && st.byId) { const rr = mv.from >> 3; const [a, b] = mv.castle === 'K' ? [rr * 8 + 7, rr * 8 + 5] : [rr * 8, rr * 8 + 3]; if (st.byId[a]) { st.byId[b] = st.byId[a]; delete st.byId[a]; } } }
  function marks(st, list, sel) {
    const THREE = T();
    while (st.marks.children.length) st.marks.remove(st.marks.children[0]);
    const add = (sq, color, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(st.cell * r, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(sqPos(st, sq)); m.position.y = 0.003; st.marks.add(m); };
    if (sel !== undefined && sel >= 0) add(sel, '#ffd23f', 0.48);
    for (const m of list) add(m.to, st.s.b[m.to] ? '#ff4f5a' : '#9be564', st.s.b[m.to] ? 0.45 : 0.18);
    if (st.last) { add(st.last.from, '#5cc8ff', 0.2); add(st.last.to, '#5cc8ff', 0.2); }
  }
  function newGame(rt, o, c, st) {
    st.s = CH.start(); st.sel = -1; st.last = null; st.over = false;
    st.mySide = c.vs === 'computer' ? (c.side === 'black' ? 'b' : c.side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : 'w') : 'w';
    st.byId = null; while (st.pieces.children.length) st.pieces.remove(st.pieces.children[0]);
    renderPieces(st); marks(st, []);
    if (c.vs === 'computer' && st.mySide === 'b') st.aiT = 0.8;
    chessStatus(rt, o, c, st);
  }
  function doMove(rt, o, c, st, mv, remote) {
    relink(st, mv);
    CH.make(st.s, mv); st.last = mv; st.sel = -1;
    renderPieces(st); marks(st, []);
    Fizz.Audio.play(mv.castle || mv.promo ? 'magic' : 'thud', 0.6);
    if (c.vs === 'online' && !remote && rt.net) K.netSend(rt, 'chess move', { board: o.name, from: mv.from, to: mv.to });
    const s = CH.status(st.s);
    if (s === 'mate' || s === 'stalemate') { st.over = true; const winner = st.s.turn === 'w' ? 'Black' : 'White'; rt.vm.broadcast(s === 'mate' ? winner + ' wins' : 'stalemate'); if (s === 'mate') Fizz.Audio.play(((winner === 'White') === (st.mySide === 'w')) ? 'win' : 'lose'); }
    else if (s === 'check') Fizz.Audio.play('ding', 0.5);
    chessStatus(rt, o, c, st);
    if (!st.over && c.vs === 'computer' && st.s.turn !== st.mySide) st.aiT = 0.45;
  }
  function aiMove(rt, o, c, st) { if (st.over) return; const mv = CH.best(st.s, +c.level || 2); if (mv) doMove(rt, o, c, st, mv); }
  function chessStatus(rt, o, c, st) {
    const k = rt.kit; if (!k.chess || k.chess.o !== o || !k.chess.bar) return;
    const s = CH.status(st.s), side = st.s.turn === 'w' ? 'White' : 'Black';
    let t = s === 'mate' ? `Checkmate! ${st.s.turn === 'w' ? 'Black' : 'White'} wins` : s === 'stalemate' ? 'Stalemate — a draw' : (s === 'check' ? 'Check! ' : '') + side + ' to move';
    if (c.vs === 'computer' && !st.over) t += st.s.turn === st.mySide ? ' (you)' : ' (thinking…)';
    if (c.vs === 'online') t += ' · you are ' + (st.mySide === 'w' ? 'White' : st.mySide === 'b' ? 'Black' : 'watching');
    k.chess.bar.firstChild.textContent = t;
  }
  function joinChess(rt, o, c, st) {
    const k = rt.kit;
    const bar = el('div', 'fzk-chess'); bar.appendChild(el('span', '', ''));
    const nb = el('button', '', 'New game'); nb.type = 'button'; nb.addEventListener('click', ev => { ev.stopPropagation(); newGame(rt, o, c, st); if (c.vs === 'online' && rt.net) K.netSend(rt, 'chess new', { board: o.name }); });
    const ub = el('button', '', 'Undo'); ub.type = 'button'; ub.addEventListener('click', ev => { ev.stopPropagation(); if (c.vs === 'online') return; CH.undo(st.s); if (c.vs === 'computer' && st.s.turn !== st.mySide) CH.undo(st.s); st.byId = null; while (st.pieces.children.length) st.pieces.remove(st.pieces.children[0]); st.over = false; st.last = null; renderPieces(st); marks(st, []); chessStatus(rt, o, c, st); });
    const lb = el('button', '', 'Leave (E)'); lb.type = 'button'; lb.addEventListener('click', ev => { ev.stopPropagation(); leaveChess(rt); });
    bar.append(nb); if (c.vs !== 'online') bar.append(ub); bar.append(lb);
    k.ui.appendChild(bar);
    k.chess = { o, c, st, bar, ent: { o, c, st, spec: K.specs.ChessBoard } };
    if (c.vs === 'online') {
      const seat = K.netGet(rt, 'chess ' + o.name + ' white');
      const me = rt.net ? rt.net.id : 'me';
      if (!seat || seat === me) { st.mySide = 'w'; K.netSet(rt, 'chess ' + o.name + ' white', me); }
      else { const sb = K.netGet(rt, 'chess ' + o.name + ' black'); if (!sb || sb === me) { st.mySide = 'b'; K.netSet(rt, 'chess ' + o.name + ' black', me); } else st.mySide = 'watch'; }
      if (!rt.net || !rt.net.ok) K.toast(rt, 'Not connected: playing on this computer');
    }
    if (document.pointerLockElement) document.exitPointerLock();
    chessStatus(rt, o, c, st);
    rt.vm.broadcast('started chess');
  }
  function leaveChess(rt) {
    const k = rt.kit; if (!k.chess) return;
    const { o, st } = k.chess;
    if (k.chess.c.vs === 'online' && rt.net) { const me = rt.net.id; for (const s of ['white', 'black']) if (K.netGet(rt, 'chess ' + o.name + ' ' + s) === me) K.netSet(rt, 'chess ' + o.name + ' ' + s, null); }
    k.chess.bar.remove(); k.chess = null; st.sel = -1; marks(st, []);
  }
  K.hook('pointer', (rt, ndc) => {
    const k = rt.kit; if (!k.chess) return false;
    const { o, c, st } = k.chess;
    const THREE = T(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), rt.camera);
    const hit = rc.intersectObject(st.plane, false)[0];
    if (!hit) return true;
    const lp = st.holder.worldToLocal(hit.point.clone());
    const f = Math.floor(lp.x / st.cell + 4), r = Math.floor(-lp.z / st.cell + 4);
    if (f < 0 || f > 7 || r < 0 || r > 7 || st.over) return true;
    const sq = r * 8 + f;
    const myTurn = c.vs === 'local' || st.s.turn === st.mySide;
    if (!myTurn) { K.toast(rt, c.vs === 'online' && st.mySide === 'watch' ? 'You are watching this game' : 'Not your turn'); return true; }
    const moves = CH.legal(st.s);
    if (st.sel >= 0) { const mv = moves.find(m => m.from === st.sel && m.to === sq); if (mv) { doMove(rt, o, c, st, mv); return true; } }
    const p = st.s.b[sq];
    if (p && p[0] === st.s.turn) { st.sel = sq; Fizz.Audio.play('click', 0.4); marks(st, c.showMoves !== false ? moves.filter(m => m.from === sq) : [], sq); }
    else { st.sel = -1; marks(st, []); }
    return true;
  });
  K.hook('message', (rt, m, data) => {
    if (m !== 'chess move' && m !== 'chess new') return;
    if (!data || typeof data !== 'object') return;
    for (const ent of rt.kit.entries) {
      if (ent.c.type !== 'ChessBoard' || !L.sameText(ent.o.name, data.board)) continue;
      if (m === 'chess new') { newGame(rt, ent.o, ent.c, ent.st); continue; }
      const mv = CH.legal(ent.st.s).find(x => x.from === +data.from && x.to === +data.to);
      if (mv) doMove(rt, ent.o, ent.c, ent.st, mv, true);
    }
  });

  /* =================================================================
   * Multiplayer: Firebase Realtime Database over plain HTTPS (no SDK)
   * ================================================================= */
  K.netConfig = function (project, roomOverride) {
    const mp = project.multiplayer || {};
    let url = (mp.databaseURL || '').trim();
    if (!url && mp.config) { const m = String(mp.config).match(/databaseURL["']?\s*:\s*["']([^"']+)["']/); if (m) url = m[1]; }
    if (!url) return null;
    url = url.replace(/\/+$/, '');
    if (!/^https:\/\//.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) return null; // a local test database is fine too
    const gameId = String(mp.gameKey || project.id || project.name || 'game').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    return { url, game: 'fizz/' + gameId, path: 'fizz/' + gameId + '/' + String(roomOverride || mp.room || 'lobby').replace(/[.#$\[\]\/]/g, '_'), mp };
  };
  K.hook('start', rt => {
    const mp = rt.project.multiplayer;
    if (!mp || !mp.enabled) return;
    if (Array.isArray(mp.scenes) && mp.scenes.length) {
      const sc = (rt.project.scenes || []).find(x => x.id === rt.sceneId), nm = sc ? sc.name : '';
      if (!mp.scenes.some(x => L.sameText(x, nm))) { if (rt.net) { const old = rt.net; old.close(); for (const av of old.avatars.values()) { try { rt.destroyObj(av.o); } catch (e) { /* */ } if (av.tag) av.tag.remove(); } rt.net = null; } return; }
    }
    if (!rt.net) {
      const cfg = K.netConfig(rt.project);
      if (!cfg) { rt.log('Multiplayer is on, but there is no Firebase database URL. Add it in Project settings › Multiplayer.', 'warn'); return; }
      rt.net = makeNet(rt, cfg);
    }
    rt.net.scene = rt.sceneId;
    rt.net.avatars.clear();
    if (mp.chat !== false) setupChat(rt);
  });
  function makeNet(rt, cfg, keep) {
    const mp = cfg.mp;
    const id = keep ? keep.id : 'p' + Math.random().toString(36).slice(2, 9);
    const net = { id, name: (mp.playerName || 'Player') + ' ' + Math.floor(100 + Math.random() * 900), cfg, ok: false, tree: {}, seen: new Map(), avatars: new Map(), joined: Date.now(), sendT: 0, color: ['#ff4f5a', '#5cc8ff', '#9be564', '#ffd23f', '#c58bff', '#ff9d2e'][Math.floor(Math.random() * 6)], lastEvents: new Set(), chatSeen: new Set() };
    try { const saved = localStorage.getItem('fizz-net-name'); if (saved) net.name = saved; } catch (e) { /* */ }
    net.meta = keep ? keep.meta : {}; net.offset = keep ? keep.offset : 0; if (keep) { net.name = keep.name; net.color = keep.color; }
    net.room = cfg.path.split('/').pop();
    const base = cfg.url + '/' + cfg.path;
    // one write per path at a time; while one is on its way, only the NEWEST value waits behind it (older ones are skipped).
    // Before, every position update queued up, so on a slow connection (or two game windows on one computer) players
    // saw each other further and further behind, up to half a minute
    const busy = new Map();
    const send = (path, val) => fetch(base + '/' + path + '.json', { method: val === null ? 'DELETE' : 'PUT', body: val === null ? undefined : JSON.stringify(val), keepalive: val === null }).catch(() => fail());
    net.put = (path, val) => {
      if (val === null) { busy.delete(path); return send(path, null); }
      const slot = busy.get(path);
      if (slot) { slot.next = val; slot.has = true; return Promise.resolve(); }
      const run = v => { const sl = { has: false, next: null }; busy.set(path, sl); return send(path, v).finally(() => { if (busy.get(path) !== sl) return; busy.delete(path); if (sl.has) run(sl.next); }); };
      return run(val);
    };
    net.post = (path, val) => fetch(base + '/' + path + '.json', { method: 'POST', body: JSON.stringify(val) }).catch(() => fail());
    const fail = () => { if (!net.warned) { net.warned = true; rt.log('Multiplayer could not reach Firebase. If you are inside a preview, export the game or open Fizz Studio from your computer. Also check the database URL and that its rules allow reading and writing.', 'warn'); } };
    try {
      const es = new EventSource(base + '.json');
      net.es = es;
      es.addEventListener('put', e => { net.ok = true; const d = JSON.parse(e.data); apply(net, d.path, d.data, false); });
      es.addEventListener('patch', e => { net.ok = true; const d = JSON.parse(e.data); apply(net, d.path, d.data, true); });
      es.onerror = () => { if (!net.ok) fail(); };
    } catch (e) { fail(); }
    window.addEventListener('beforeunload', () => net.put('players/' + id, null));
    net.close = () => { net.closed = true; try { net.es && net.es.close(); } catch (e) { /* */ } net.put('players/' + id, null); };
    // the server's clock, so everyone's timers agree even if their computers' clocks don't
    if (!keep) fetch(base + '/__clock/' + id + '.json', { method: 'PUT', body: '{".sv":"timestamp"}' }).then(r => r.json()).then(v => { if (typeof v === 'number') net.offset = v - Date.now(); fetch(base + '/__clock/' + id + '.json', { method: 'DELETE' }).catch(() => {}); }).catch(() => {});
    return net;
  }
  function apply(net, path, data, patch) {
    const parts = path.split('/').filter(Boolean);
    if (!parts.length) { if (patch) Object.assign(net.tree, data || {}); else net.tree = data || {}; return; }
    let o = net.tree;
    for (let i = 0; i < parts.length - 1; i++) { if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {}; o = o[parts[i]]; }
    const last = parts[parts.length - 1];
    if (patch) { o[last] = Object.assign(o[last] && typeof o[last] === 'object' ? o[last] : {}, data); }
    else if (data === null) delete o[last]; else o[last] = data;
  }
  K.netNow = rt => Date.now() + ((rt.net && rt.net.offset) || 0);
  /** which scene a player is in, written so that two copies of the same game agree (scene ids are random per copy, so a game made
   *  from a starter on the website and the same starter in the desktop app used to put friends in "different scenes") */
  K.netScene = rt => { const sc = (rt.project && rt.project.scenes) || [], i = sc.findIndex(x => x.id === rt.sceneId); return i < 0 ? String(rt.sceneId) : i + ':' + String(sc[i].name || '').slice(0, 30); };
  K.sameNetScene = (rt, s, sk) => s === rt.sceneId || (!!sk && sk === K.netScene(rt));
  /** move to another room (for lobbies): same player, new place */
  K.netJoin = function (rt, room) {
    const old = rt.net, cfg = K.netConfig(rt.project, room); if (!cfg) return null;
    if (old) { old.close(); for (const av of old.avatars.values()) { try { rt.destroyObj(av.o); } catch (e) { /* */ } if (av.tag) av.tag.remove(); } }
    rt.net = makeNet(rt, cfg, old); rt.net.scene = rt.sceneId; rt.net.closed = false;
    return rt.net;
  };
  function throwCopy(rt, d) { try { const o = rt.spawn(String(d[0]), new L.Vec(d[1], d[2], d[3])); if (o && o.body) { o.body.velocity.set(d[4], d[5], d[6]); o.body.wakeUp && o.body.wakeUp(); } return o; } catch (e) { return null; } }
  K.hook('message', (rt, m, d) => { if (m === '__throwOnline' && Array.isArray(d) && !(rt.net && d[7] === rt.net.id)) throwCopy(rt, d); });
  K.netSend = function (rt, name, data) { const n = rt.net; if (!n) { rt.vm.broadcast(name, data); return; } n.post('events', { from: n.id, name: String(name), data: data === undefined ? null : data, t: Date.now() }); };
  K.netSet = function (rt, key, v) { const n = rt.net; const k2 = String(key).replace(/[.#$\[\]\/]/g, '_'); if (!n) { (rt.netLocal = rt.netLocal || {})[k2] = v; return; } n.tree.vars = n.tree.vars || {}; if (v === null) delete n.tree.vars[k2]; else n.tree.vars[k2] = v; n.put('vars/' + k2, v === undefined ? null : v); };
  K.netGet = function (rt, key) { const k2 = String(key).replace(/[.#$\[\]\/]/g, '_'); const n = rt.net; if (!n) return (rt.netLocal || {})[k2] === undefined ? null : rt.netLocal[k2]; const v = (n.tree.vars || {})[k2]; return v === undefined ? null : v; };
  K.hook('pre', (rt, dt) => {
    const n = rt.net; if (!n) return;
    const mp = rt.project.multiplayer || {};
    const THREE = T();
    // send my state
    n.sendT -= dt;
    if (n.sendT <= 0) {
      n.sendT = 1 / U.clamp(+mp.rate || 8, 1, 20);
      const has = rt.player && !rt.player.destroyed;
      const p = has ? rt.player.node.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
      const yaw = !has ? 0 : rt.player.ctrl ? rt.player.ctrl.yaw + Math.PI : rt.player.node.rotation.y;
      const half = has && rt.player.ctrl && rt.player.ctrl.height ? rt.player.ctrl.height / 2 : has ? rt.worldScale(rt.player).y : 1;
      const st = { name: n.name, x: +p.x.toFixed(2), y: +p.y.toFixed(2), f: +(p.y - half).toFixed(2), z: +p.z.toFixed(2), r: +yaw.toFixed(2), s: rt.sceneId, sk: K.netScene(rt), c: n.color, t: Date.now(), m: n.meta || {} };
      const key = JSON.stringify([st.x, st.y, st.z, st.r, st.s, st.m, st.name]);
      if (key !== n.lastKey || Date.now() - (n.lastSent || 0) > 2500) { n.lastKey = key; n.lastSent = Date.now(); n.put('players/' + n.id, st); }
    }
    // events from others. What was already there when we connected is old news; this doesn't compare clocks
    // (computers whose clocks are 30 s apart used to throw each other's messages away)
    if (n.ok && !n.evPrimed) { n.evPrimed = true; for (const k of Object.keys(n.tree.events || {})) n.lastEvents.add(k); n.chatSeen = n.chatSeen || new Set(); for (const k of Object.keys(n.tree.chat || {})) n.chatSeen.add(k); }
    if (!n.evPrimed) return;
    const evs = n.tree.events || {};
    for (const k of Object.keys(evs)) {
      if (n.lastEvents.has(k)) continue;
      n.lastEvents.add(k);
      const ev = evs[k];
      if (!ev || ev.from === n.id) continue;
      rt.vm.broadcast(ev.name, ev.data);
    }
    // other players
    const players = n.tree.players || {};
    const now = performance.now();
    for (const [pid, ps] of Object.entries(players)) {
      if (pid === n.id || !ps) continue;
      const rec = n.seen.get(pid);
      const sig = ps.x + ',' + ps.y + ',' + ps.z + ',' + ps.r + ',' + ps.t;
      if (!rec) { n.seen.set(pid, { sig, at: now, name: ps.name }); if (Date.now() - (ps.t || 0) < 15000) rt.vm.broadcast('player joined', ps.name); }
      else if (rec.sig !== sig) { rec.sig = sig; rec.at = now; }
    }
    for (const [pid, rec] of n.seen) {
      const ps = players[pid];
      const stale = !ps || now - rec.at > 8000 && Date.now() - (ps.t || 0) > 8000;
      if (stale) { n.seen.delete(pid); const av = n.avatars.get(pid); if (av) { rt.destroyObj(av.o); if (av.tag) av.tag.remove(); n.avatars.delete(pid); } rt.vm.broadcast('player left', rec.name); continue; }
      if (mp.showPlayers === false) continue;
      let av = n.avatars.get(pid);
      if (!K.sameNetScene(rt, ps.s, ps.sk)) { if (av) { rt.setVisible(av.o, false); } continue; }
      const wantLook = (ps.m && ps.m.avatar) || mp.avatar || 'kid';
      if (av && av.look !== wantLook) { try { rt.destroyObj(av.o); } catch (e) { /* */ } if (av.tag) av.tag.remove(); n.avatars.delete(pid); av = null; }
      if (!av) {
        const look = wantLook;
        const datas = Fizz.Library && Fizz.Library.characterObjects ? Fizz.Library.characterObjects(look, { color: (ps.m && ps.m.color) || ps.c, name: 'Net ' + (ps.name || pid) }) : [Fizz.newObject('Net ' + pid, [{ type: 'MeshRenderer', shape: 'capsule', color: ps.c || '#5cc8ff', style: 'toon' }])];
        for (const d of datas) d.components = d.components.filter(cc => cc.type !== 'Collider' && cc.type !== 'Rigidbody' && cc.type !== 'Script' && cc.type !== 'PlayerController');
        const feet0 = ps.f !== undefined ? ps.f : ps.y - 1;
        const made = rt.instantiate(datas, new L.Vec(ps.x, feet0, ps.z), false);
        if (ps.m && +ps.m.scale > 0 && +ps.m.scale !== 1) made[0].node.scale.multiplyScalar(Math.min(4, +ps.m.scale));
        // the character's main object sits at its hips: measure how far above its feet that is
        made[0].node.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(made[0].node);
        const foot = bb.isEmpty() ? 0 : Math.max(0, made[0].node.getWorldPosition(new THREE.Vector3()).y - bb.min.y);
        av = { o: made[0], foot, tag: el('div', 'fzk-tag', ps.name || 'Player'), cur: new THREE.Vector3(ps.x, feet0 + foot, ps.z), yaw: ps.r || 0 };
        av.o.netId = pid; av.o.tag = 'NetPlayer'; av.look = look;
        rt.kit.ui.appendChild(av.tag);
        n.avatars.set(pid, av);
      }
      if (!av.o.visibleFlag) rt.setVisible(av.o, true);
      const target = new THREE.Vector3(ps.x, (ps.f !== undefined ? ps.f : ps.y - 1) + av.foot, ps.z);
      av.cur.lerp(target, 1 - Math.exp(-10 * dt));
      rt.setWorldPos(av.o, new L.Vec(av.cur.x, av.cur.y, av.cur.z));
      rt.setYaw(av.o, ps.r || 0, 1 - Math.exp(-10 * dt));
      av.tag.textContent = ps.name || 'Player';
      av.name = ps.name;
    }
    // name tags
    const r = rt.canvas.getBoundingClientRect();
    for (const av of n.avatars.values()) {
      if (!av.o.visible) { av.tag.style.display = 'none'; continue; }
      const v = av.cur.clone(); v.y += 2.3 - (av.foot || 0); v.project(rt.camera);
      if (v.z > 1) { av.tag.style.display = 'none'; continue; }
      av.tag.style.display = '';
      av.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * r.width}px, ${(-v.y * 0.5 + 0.5) * r.height}px) translate(-50%, -100%)`;
    }
    chatTick(rt);
  });
  K.hook('dispose', rt => { /* the connection lives across scene loads; closed with the runtime */ });
  K.hook('post', rt => {
    const k = rt.kit;
    rt.overlay.classList.toggle('fz-cine', !!(k.cine || k.chess || k.scaring || k.dlg));
    rt.kit.ui.classList.toggle('fzk-cine', !!(k.cine || k.chess || k.scaring || k.dlg || (k.fadeEl && k.fadeEl.style.opacity === '1')));
    rt.overlay.classList.toggle('fz-hotbar', !!(k.hotbar && k.hotbar.isConnected));
  });
  K.playersOnline = rt => rt.net ? 1 + [...rt.net.seen.keys()].length : 1;
  function setupChat(rt) {
    const k = rt.kit;
    const box = el('div', 'fzk-chat'); k.ui.appendChild(box); k.chatBox = box; k.chatMsgs = [];
  }
  K.chat = function (rt, text) {
    const n = rt.net; text = String(text).slice(0, 200).trim(); if (!text) return;
    const p = rt.player ? rt.posOf(rt.player) : new L.Vec(0, 0, 0);
    const msg = { from: n ? n.id : 'me', name: n ? n.name : 'You', text, x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), s: rt.sceneId, sk: K.netScene(rt), t: Date.now() };
    if (n) n.post('chat', msg);
    showChat(rt, msg, true);
    rt.vm.broadcast('chat', text);
  };
  function showChat(rt, msg, mine) {
    const k = rt.kit; if (!k.chatBox) return;
    const mp = rt.project.multiplayer || {};
    const range = +mp.chatRange || 0;
    if (!mine && range > 0) {
      if (!K.sameNetScene(rt, msg.s, msg.sk) || !rt.player) return;
      const p = rt.posOf(rt.player); if (Math.hypot(p.x - msg.x, p.y - msg.y, p.z - msg.z) > range) return;
    }
    const m = el('div', 'm'); m.append(el('b', '', msg.name + ': '), document.createTextNode(msg.text));
    k.chatBox.insertBefore(m, k.chatInput || null);
    k.chatMsgs.push({ m, t: performance.now() });
    while (k.chatMsgs.length > 7) k.chatMsgs.shift().m.remove();
    if (!mine && rt.net) { for (const av of rt.net.avatars.values()) if (av.name === msg.name) rt.say(av.o, msg.text, 4); }
    Fizz.Audio.play('blip', 0.3);
  }
  function chatTick(rt) {
    const k = rt.kit, n = rt.net; if (!k.chatBox || !n) return;
    const chat = n.tree.chat || {};
    for (const key of Object.keys(chat)) { if (n.chatSeen.has(key)) continue; n.chatSeen.add(key); const msg = chat[key]; if (!msg || msg.from === n.id) continue; showChat(rt, msg, false); }
    const now = performance.now();
    for (const x of k.chatMsgs) x.m.style.opacity = now - x.t > 12000 && !k.chatInput ? '0' : '1';
  }
  K.hook('key', (rt, key) => {
    const k = rt.kit;
    if (!k.chatBox || k.modal || k.chatInput) return false;
    if (key !== 'enter' && key !== 't') return false;
    const inp = document.createElement('input'); inp.placeholder = 'Say something… (Enter to send, Esc to cancel)'; inp.maxLength = 200;
    k.chatBox.appendChild(inp); k.chatInput = inp;
    if (document.pointerLockElement) document.exitPointerLock();
    const m = { close() { inp.remove(); k.chatInput = null; k.modal = Math.max(0, k.modal - 1); k.modals = k.modals.filter(x => x !== m); }, onKey: () => true };
    k.modal++; k.modals.push(m);
    setTimeout(() => inp.focus(), 0);
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const t = inp.value; m.close(); K.chat(rt, t); } else if (e.key === 'Escape') m.close(); });
    inp.addEventListener('blur', () => setTimeout(() => { if (k.chatInput === inp) m.close(); }, 100));
    return true;
  });

  /* =================================================================
   * Web APIs and AI, plus ask/choose popups
   * ================================================================= */
  /** Puts saved API keys into a web address: write <Name> (or <key:Name>) where the key goes. */
  function withKeys(rt, s) { return String(s).replace(/<(?:key:)?([^<>]+)>/g, (m, n) => { const k = K.apiKey(rt, n.trim()); return k === null ? m : encodeURIComponent(k); }); }
  K.apiKey = function (rt, name) { const keys = (rt.project.api && rt.project.api.keys) || []; const k = keys.find(x => L.sameText(x.name, name)); return k ? k.value : null; };
  function netError(e) { return /Failed to fetch|NetworkError|Content Security|blocked/i.test(String(e && e.message || e)) ? 'The internet is blocked here. Export the game or open Fizz Studio from your own computer to use web APIs.' : String(e && e.message || e); }
  function waitFor(rt, promise, n, what) {
    const w = new L.WaitRequest('until', { done: () => w.finished });
    promise.then(v => { w.result = v; w.finished = true; }, e => { rt.log(what + ': ' + netError(e), 'warn'); w.result = null; w.finished = true; });
    return w;
  }
  function toFizz(v) { if (Array.isArray(v)) return v.map(toFizz); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = toFizz(v[k]); return o; } return v; }
  K.askAI = async function (rt, prompt, system) {
    const api = rt.project.api || {};
    const provider = api.provider || 'anthropic';
    const key = K.apiKey(rt, api.aiKey || 'AI') || '';
    if (!key && provider !== 'custom') throw new Error('No AI key yet. Add one in Project settings › Web & AI (name it "' + (api.aiKey || 'AI') + '").');
    const sys = system || api.system || 'You are a character in a video game. Answer in one or two short sentences.';
    if (provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: api.model || 'claude-haiku-5-5', max_tokens: 300, system: sys, messages: [{ role: 'user', content: String(prompt) }] }) });
      const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
      return (j.content || []).map(c => c.text || '').join('').trim();
    }
    if (provider === 'gemini') {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${api.model || 'gemini-2.0-flash'}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: String(prompt) }] }] }) });
      const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
      return ((j.candidates || [])[0] && j.candidates[0].content.parts.map(p => p.text).join('') || '').trim();
    }
    const url = provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : withKeys(rt, api.url || '');
    const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, key ? { authorization: 'Bearer ' + key } : {}), body: JSON.stringify({ model: api.model || 'gpt-4o-mini', messages: [{ role: 'system', content: sys }, { role: 'user', content: String(prompt) }] }) });
    const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
    return ((j.choices || [])[0] && j.choices[0].message.content || '').trim();
  };
  K.ask = function (rt, question, options) {
    return new Promise(resolve => {
      const box = el('div', 'fzk-ask'); box.appendChild(el('h3', '', question));
      let m;
      if (options && options.length) {
        const opts = el('div', 'opts');
        options.forEach((o, i) => { const b = el('button', '', (i + 1) + '. ' + L.toText(o)); b.type = 'button'; b.addEventListener('click', () => { m.close(); resolve(o); }); opts.appendChild(b); });
        box.appendChild(opts);
        m = K.openModal(rt, box, { closeOnBack: false, onKey: k => { if (/^[1-9]$/.test(k) && options[+k - 1] !== undefined) { m.close(); resolve(options[+k - 1]); } return true; } });
      } else {
        const inp = document.createElement('input'); inp.maxLength = 120; box.appendChild(inp);
        const ok = el('button', '', 'OK'); ok.type = 'button'; box.appendChild(ok);
        const done = () => { m.close(); resolve(inp.value.trim()); };
        ok.addEventListener('click', done);
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') done(); });
        m = K.openModal(rt, box, { closeOnBack: false, onKey: () => true });
        setTimeout(() => inp.focus(), 30);
      }
    });
  };

  /* ---------------- commands for part 2 ---------------- */
  K.command((rt, def, H) => {
    const { num, txt, E, obj, until } = H;
    const objOr = (a, t) => (a[0] !== undefined && (L.isObj(a[0]) || typeof a[0] === 'string') ? (L.isObj(a[0]) ? a[0] : rt.findByName(a[0])) : t);
    def('playCutscene,cutscene', (ctx, t, a, n) => { const name = txt(a, 0, 'playCutscene', 'a cutscene name', n); const run = K.playCutscene(rt, name); if (!run) throw E(`There's no cutscene called "${name}".`, n, 'Make one in Tools › Cutscene editor.'); return until(() => run.done); }, { global: true });
    def('stopCutscene,skipCutscene', () => { K.stopCutscene(rt, false, true); }, { global: true });
    def('startDialogue,dialogue,talk', (ctx, t, a, n) => { const name = txt(a, 0, 'startDialogue', 'a dialogue name', n); const run = K.startDialogue(rt, name, { node: a[1] !== undefined ? L.toText(a[1]) : null, speaker: t && !t.isCamera ? t : null }); if (!run) throw E(`There's no dialogue called "${name}".`, n, 'Make one in Tools › Dialogue editor.'); return until(() => run.done); }, { global: true });
    def('endDialogue', () => { if (rt.kit.dlg) rt.kit.dlg.end(); }, { global: true });
    def('jumpscare,scare', (ctx, t, a) => { K.jumpscare(rt, { picture: a[0] !== undefined ? L.toText(a[0]) : null, sound: a[1] !== undefined ? L.toText(a[1]) : 'scream', then: a[2] !== undefined ? L.toText(a[2]) : 'nothing', from: a[0] === undefined && t && !t.isCamera && !t.isPlayer && (t.mr || (t.node && t.node.children.length > 0)) ? t : null }); return new L.WaitRequest('time', { seconds: 1.3 }); }, { global: true, member: true });
    def('flicker,flash', (ctx, t, a, n) => { const o = L.isObj(a[0]) ? a[0] : t; const secs = num(a, L.isObj(a[0]) ? 1 : 0, 'flicker', 'seconds', n, 2); if (!K.flickerLight(rt, o, secs, a[L.isObj(a[0]) ? 2 : 1] !== undefined ? L.toText(a[L.isObj(a[0]) ? 2 : 1]) : 'scary')) throw E(`"${o.name}" has no Light.`, n, 'Use flickerLights to flicker every light.'); });
    def('flickerLights,flickerAll', (ctx, t, a, n) => { const secs = num(a, 0, 'flickerLights', 'seconds', n, 2); for (const o of rt.objects) if (o.node.userData.light && (U.comp(o.data, 'Light') || {}).kind !== 'sun') K.flickerLight(rt, o, secs, 'scary'); }, { global: true });
    def('lightOn,turnOn', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; if (!K.setLight(rt, o, true)) K.tvPower(rt, o, true); });
    def('lightOff,turnOff', (ctx, t, a) => { const o = L.isObj(a[0]) ? a[0] : t; if (!K.setLight(rt, o, false)) K.tvPower(rt, o, false); });
    def('setBrightness', (ctx, t, a, n) => { const o = L.isObj(a[0]) ? a[0] : t; const v = num(a, L.isObj(a[0]) ? 1 : 0, 'setBrightness', 'a brightness', n); const l = o.node.userData.light; if (!l) throw E(`"${o.name}" has no Light.`, n); const lc = U.comp(o.data, 'Light'); o.lightBase = (lc && lc.kind === 'sun' ? 2.6 : lc && lc.kind === 'spot' ? 70 : 40) * v; l.intensity = o.lightOff ? 0 : o.lightBase; });
    def('flashlight', (ctx, t, a) => { if (a[0] === undefined) K.toggleFlashlight(rt); else { if (!rt.kit.flash) K.toggleFlashlight(rt); rt.kit.flashOn = L.truthy(a[0]); } }, { global: true });
    def('useCamera,switchCamera', (ctx, t, a, n) => {
      if (a[0] === null || a[0] === undefined || (typeof a[0] === 'string' && /^player$/i.test(a[0]))) { if (rt.kit.useCam) rt.lastPoseBlendBack = a[1] !== undefined ? num(a, 1, 'useCamera', 'seconds', n) : rt.kit.useCam.blend; rt.kit.useCam = null; return; }
      const o = obj(a[0], 'useCamera', n);
      rt.kit.useCam = { o, blend: a[1] !== undefined ? num(a, 1, 'useCamera', 'seconds', n) : 0, look: a[2] !== undefined ? L.truthy(a[2]) : false };
    }, { global: true });
    def('playerCamera', (ctx, t, a, n) => { if (rt.kit.useCam) rt.lastPoseBlendBack = a[0] !== undefined ? num(a, 0, 'playerCamera', 'seconds', n) : rt.kit.useCam.blend; rt.kit.useCam = null; }, { global: true });
    def('tvShow,showOnTV', (ctx, t, a, n) => { const o = obj(a[0], 'tvShow', n); const kind = txt(a, 1, 'tvShow', 'what to show: "text", "picture", "video", "static", "colorbars" or "face"', n); if (!K.tvShow(rt, o, kind.toLowerCase(), a[2] !== undefined ? L.toText(a[2]) : '')) throw E(`"${o.name}" has no TV component.`, n); }, { global: true });
    def('tvPlay', (ctx, t, a, n) => { const o = obj(a[0], 'tvPlay', n); if (!K.tvPlay(rt, o, txt(a, 1, 'tvPlay', 'a show name', n))) throw E(`"${o.name}" has no show called "${a[1]}".`, n); }, { global: true });
    def('tvOff', (ctx, t, a) => { const o = objOr(a, t); if (o) K.tvPower(rt, o, false); });
    def('tvOn', (ctx, t, a) => { const o = objOr(a, t); if (o) K.tvPower(rt, o, true); });
    def('elevatorTo,liftTo', (ctx, t, a, n) => { const o = obj(a[0], 'elevatorTo', n); if (!K.elevatorTo(rt, o, L.toText(a[1]))) throw E(`"${o.name}" has no floor called "${a[1]}".`, n); }, { global: true });
    def('drive,getIn', (ctx, t, a, n) => { K.enterCar(rt, obj(a[0], 'drive', n)); }, { global: true });
    def('getOut,exitCar', () => { K.exitCar(rt); }, { global: true });
    def('standUp', () => { K.standUp(rt); }, { global: true });
    def('writeOnBoard,boardWrite', (ctx, t, a, n) => { const o = obj(a[0], 'writeOnBoard', n); const ent = K.entry(o, 'Whiteboard'); if (!ent) throw E(`"${o.name}" isn't a Whiteboard.`, n); K.boardWrite(ent.st, ent.c, txt(a, 1, 'writeOnBoard', 'some text', n)); }, { global: true });
    def('clearBoard', (ctx, t, a, n) => { const o = obj(a[0], 'clearBoard', n); const ent = K.entry(o, 'Whiteboard'); if (ent) K.boardClear(ent.st, ent.c); }, { global: true });
    def('fadeOut', (ctx, t, a, n) => { const secs = num(a, 0, 'fadeOut', 'seconds', n, 1); const f = rt.kit.fadeEl || (rt.kit.fadeEl = el('div', 'fzk-fade')); f.style.background = a[1] !== undefined ? L.toText(a[1]) : '#000'; rt.kit.ui.appendChild(f); f.style.transition = `opacity ${secs}s`; requestAnimationFrame(() => { f.style.opacity = '1'; }); return new L.WaitRequest('time', { seconds: secs }); }, { global: true });
    def('fadeIn', (ctx, t, a, n) => { const secs = num(a, 0, 'fadeIn', 'seconds', n, 1); const f = rt.kit.fadeEl; if (!f) return; f.style.transition = `opacity ${secs}s`; f.style.opacity = '0'; return new L.WaitRequest('time', { seconds: secs }); }, { global: true });
    def('title,showTitle', (ctx, t, a, n) => { const secs = num(a, 1, 'title', 'seconds', n, 3); const tl = el('div', 'fzk-title'); if (a[2] !== undefined) tl.appendChild(el('small', '', L.toText(a[2]))); tl.appendChild(document.createTextNode(txt(a, 0, 'title', 'some text', n))); tl.style.animationDuration = secs + 's'; rt.kit.ui.appendChild(tl); setTimeout(() => tl.remove(), secs * 1000); }, { global: true });
    def('subtitle', (ctx, t, a, n) => { const text = txt(a, 0, 'subtitle', 'some text', n); const secs = num(a, 1, 'subtitle', 'seconds', n, Math.max(2, text.length * 0.07)); if (rt.kit.subEl) rt.kit.subEl.remove(); const s = el('div', 'fzk-subs', text); rt.kit.ui.appendChild(s); rt.kit.subEl = s; setTimeout(() => { s.remove(); }, secs * 1000); return new L.WaitRequest('time', { seconds: secs }); }, { global: true });
    def('letterbox,cinemaBars', (ctx, t, a) => { const on = a[0] === undefined ? true : L.truthy(a[0]); if (!rt.kit.lbars) { rt.kit.lbars = [el('div', 'fzk-bar t'), el('div', 'fzk-bar b')]; rt.kit.ui.append(...rt.kit.lbars); } requestAnimationFrame(() => rt.kit.lbars.forEach(b => b.classList.toggle('on', on))); }, { global: true });
    def('netSend,sendOnline', (ctx, t, a, n) => { K.netSend(rt, txt(a, 0, 'netSend', 'a message name', n), a[1]); }, { global: true });
    def('netSet,setOnline', (ctx, t, a, n) => { K.netSet(rt, txt(a, 0, 'netSet', 'a name', n), a[1] === undefined ? null : (L.isObj(a[1]) ? a[1].name : a[1] instanceof L.Vec ? [a[1].x, a[1].y, a[1].z] : a[1])); }, { global: true });
    def('netGet,getOnline', (ctx, t, a, n) => toFizz(K.netGet(rt, txt(a, 0, 'netGet', 'a name', n))), { global: true });
    def('playersOnline', () => K.playersOnline(rt), { global: true });
    def('myName,playerName', () => rt.net ? rt.net.name : 'Player', { global: true });
    def('setMyName', (ctx, t, a, n) => { const v = txt(a, 0, 'setMyName', 'a name', n).slice(0, 24); if (rt.net) rt.net.name = v; try { localStorage.setItem('fizz-net-name', v); } catch (e) { /* */ } }, { global: true });
    def('isOnline,connected', () => !!(rt.net && rt.net.ok), { global: true });
    // ⏰ the real clock in seconds (keeps going even while the game window is paused or hidden)
    def('realSeconds,clockSeconds', () => Date.now() / 1000, { global: true });
    // 🎭 how others see me online: a character look ("kid", "janitor"…), a color and a size
    def('setMyLook', (ctx, t, a) => { if (!rt.net) return; rt.net.meta = rt.net.meta || {}; rt.net.meta.avatar = a[0] === undefined ? '' : L.toText(a[0]); if (a[1] !== undefined) rt.net.meta.color = L.toText(a[1]); if (a[2] !== undefined) rt.net.meta.scale = +a[2] || 1; rt.net.lastKey = ''; }, { global: true });
    // 👋 the name of the closest other player (in this scene), if they're within the distance; "" if nobody
    def('nearestOnlinePlayer,closestOnlinePlayer', (ctx, t, a) => { const n = rt.net; if (!n || !rt.player) return ''; const max = a[0] === undefined ? 3 : +a[0]; const me = rt.posOf(rt.player); let best = '', bd = max; for (const [pid, av] of n.avatars) { if (!av.o || av.o.destroyed || !av.o.node.visible) continue; const q = av.o.node.position; const d = Math.hypot(q.x - me.x, q.z - me.z) + Math.max(0, Math.abs(q.y - me.y) - 1.5); const ps = (n.tree.players || {})[pid]; if (ps && d < bd) { bd = d; best = ps.name || ''; } } return best; }, { global: true });
    // 🍅 throw a copy of an object where you look; everyone online sees it fly
    def('throwOnline', (ctx, t, a, n) => { const name = txt(a, 0, 'throwOnline', 'the name of something to throw', n); const sp = a[1] === undefined ? 14 : +a[1]; const THREE = T(), cam = rt.camera; if (!cam) return null; const d = new THREE.Vector3(); cam.getWorldDirection(d); const p = cam.getWorldPosition(new THREE.Vector3()).addScaledVector(d, 0.9); const data = [name, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +(d.x * sp).toFixed(2), +(d.y * sp + 2).toFixed(2), +(d.z * sp).toFixed(2), rt.net ? rt.net.id : '']; const o = throwCopy(rt, data); if (rt.net) K.netSend(rt, '__throwOnline', data); return o; }, { global: true });
    def('chat', (ctx, t, a, n) => { K.chat(rt, txt(a, 0, 'chat', 'a message', n)); }, { global: true });
    def('getJSON,fetchJSON,getWeb', (ctx, t, a, n) => { const url = withKeys(rt, txt(a, 0, 'getJSON', 'a web address', n)); return waitFor(rt, fetch(url).then(r => { if (!r.ok) throw new Error(r.status + ' ' + r.statusText); return r.text(); }).then(s => { try { return toFizz(JSON.parse(s)); } catch (e) { return s; } }), n, 'getJSON'); }, { global: true });
    def('postJSON,sendJSON', (ctx, t, a, n) => { const url = withKeys(rt, txt(a, 0, 'postJSON', 'a web address', n)); const body = a[1] instanceof L.Vec ? [a[1].x, a[1].y, a[1].z] : a[1]; return waitFor(rt, fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body === undefined ? {} : body) }).then(r => r.text()).then(s => { try { return toFizz(JSON.parse(s)); } catch (e) { return s; } }), n, 'postJSON'); }, { global: true });
    def('askAI,ai', (ctx, t, a, n) => waitFor(rt, K.askAI(rt, txt(a, 0, 'askAI', 'a question', n), a[1] !== undefined ? L.toText(a[1]) : null), n, 'askAI'), { global: true });
    def('apiKey', (ctx, t, a, n) => K.apiKey(rt, txt(a, 0, 'apiKey', 'a key name', n)), { global: true });
    def('ask,askPlayer,input', (ctx, t, a, n) => waitFor(rt, K.ask(rt, txt(a, 0, 'ask', 'a question', n)), n, 'ask'), { global: true });
    def('choose,choice,menu', (ctx, t, a, n) => { const q = txt(a, 0, 'choose', 'a question', n); const opts = Array.isArray(a[1]) ? a[1] : a.slice(1); if (!opts.length) throw E('`choose` needs some options.', n, 'Example: pick = choose("Which door?", ["Red", "Blue"])'); return waitFor(rt, K.ask(rt, q, opts), n, 'choose'); }, { global: true });
    def('newChessGame', (ctx, t, a, n) => { const o = obj(a[0], 'newChessGame', n); const ent = K.entry(o, 'ChessBoard'); if (ent) newGame(rt, o, ent.c, ent.st); }, { global: true });
  });

  return K;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit2', fn: FizzKit2Module });
FizzKit2Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
