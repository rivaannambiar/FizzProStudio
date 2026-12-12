/*!
 * Fizz Studio — Pro graphics and physics (desktop app only).
 * Ambient occlusion, bloom, HDR with 4x anti-aliasing, sharper and wider sun shadows,
 * sky lighting on every surface, longer view distance and a faster, steadier physics step.
 * On the website this file does nothing, so games there look and play exactly as before.
 */
(function () {
  'use strict';
  const N = window.fizzNative;
  if (!N || !N.isDesktop || !window.Fizz) return;
  const Fizz = window.Fizz;
  const S = N.settings() || {};
  const PRESETS = {
    ultra: { ao: true, bloom: true, msaa: 4, shadow: 4096, extent: 46, env: 0.38, far: 3000 },
    high: { ao: false, bloom: true, msaa: 4, shadow: 4096, extent: 40, env: 0.32, far: 2600 },
    balanced: { ao: false, bloom: false, msaa: 0, shadow: 2048, extent: 34, env: 0.22, far: 2000 }
  };
  const Q = Object.assign({}, PRESETS[S.quality] || PRESETS.ultra);
  const hz = [60, 120, 240].includes(+S.physicsHz) ? +S.physicsHz : 120;
  let A = null; // the post-processing add-ons, once loaded
  const T = () => Fizz.libs.THREE;

  const Pro = Fizz.Pro = {
    quality: S.quality || 'ultra', hz, iterations: hz >= 120 ? 20 : 14, far: Q.far, settings: Q,
    render(rt, cam) {
      if (!Q.ao && !Q.bloom && !Q.msaa) { upgrade(rt.scene, rt); return false; }
      if (!A || !rt.renderer || (rt.settings && rt.settings.twoD)) { upgrade(rt.scene, rt); return false; }
      const P = composer(rt, cam);
      if (!P) return false;
      upgrade(rt.scene, rt);
      watch(rt);
      shadowPace(rt, P);
      P.comp.render();
      return true;
    },
    resize(rt) { if (rt._pro) rt._pro.size = ''; }
  };

  // renderers everywhere (editor view, game, thumbnails) get the better shadows and lighting
  const base = Fizz.configureRenderer;
  Fizz.configureRenderer = function (r) {
    base(r);
    r.shadowMap.type = Fizz.softwareGL && Fizz.softwareGL() ? T().PCFShadowMap : T().PCFSoftShadowMap;
    r.toneMappingExposure = 1.08;
    return r;
  };

  Fizz.whenLibsReady && Fizz.whenLibsReady(async () => {
    try {
      const [ec, rp, gt, ub, op] = await Promise.all([
        import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
        import('three/addons/postprocessing/GTAOPass.js'), import('three/addons/postprocessing/UnrealBloomPass.js'),
        import('three/addons/postprocessing/OutputPass.js')]);
      A = { EffectComposer: ec.EffectComposer, RenderPass: rp.RenderPass, GTAOPass: gt.GTAOPass, UnrealBloomPass: ub.UnrealBloomPass, OutputPass: op.OutputPass };
    } catch (e) { console.warn('Pro graphics add-ons could not load; using normal rendering.', e); }
    // the editor view gets the same light and shadows as the game
    setInterval(() => { try { const V = window.FizzStudio && window.FizzStudio.V; if (V && V.scene && V.renderer) upgrade(V.scene, { renderer: V.renderer, settings: {} }); } catch (e) { /* */ } }, 1200);
  });

  /* ---------- the post-processing chain, one per game ---------- */
  function composer(rt, cam) {
    const THREE = T(), R = rt.renderer;
    let P = rt._pro;
    if (P && (P.scene !== rt.scene || P.dead)) { dispose(P); P = rt._pro = null; }
    const sz = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio(), key = sz.x + 'x' + sz.y + '@' + pr;
    if (!(sz.x > 0 && sz.y > 0)) return null;
    if (!P) {
      try {
        const target = new THREE.WebGLRenderTarget(Math.round(sz.x * pr), Math.round(sz.y * pr), { type: THREE.HalfFloatType, samples: Q.msaa || 0 });
        const comp = new A.EffectComposer(R, target);
        const render = new A.RenderPass(rt.scene, cam);
        comp.addPass(render);
        let ao = null, bloom = null;
        if (Q.ao) {
          ao = new A.GTAOPass(rt.scene, cam, sz.x, sz.y);
          ao.blendIntensity = 0.9;
          try { ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); } catch (e) { /* older add-on */ }
          // ambient occlusion is soft shading: working it out at half size and blending it onto the sharp picture looks the same, for a quarter of the work
          const aoSize = ao.setSize.bind(ao); ao.setSize = (w, h) => aoSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
          comp.addPass(ao);
        }
        if (Q.bloom) { bloom = new A.UnrealBloomPass(new THREE.Vector2(sz.x, sz.y), 0.32, 0.45, 0.88); const bs = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => bs(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2))); comp.addPass(bloom); } // glow is blurry anyway: half size
        comp.addPass(new A.OutputPass());
        P = rt._pro = { comp, render, ao, bloom, scene: rt.scene, size: '' };
      } catch (e) { console.warn('Pro graphics are off for this game:', e); Q.ao = Q.bloom = false; Q.msaa = 0; return null; }
    }
    // effects on extra-sharp screens: past 1.5x the extra pixels can't be seen but cost a lot (AO, bloom and 4x smoothing on each)
    if (P.size !== key) { P.comp.setPixelRatio(Math.min(pr, 1.5)); P.comp.setSize(sz.x, sz.y); P.size = key; }
    if (P.render.camera !== cam) { P.render.camera = cam; if (P.ao) P.ao.camera = cam; }
    return P;
  }
  /** When the game is struggling, the big sun shadow map is redrawn every other frame instead of every frame:
   *  still things look identical, and a moving shadow trailing by one frame can't be seen. Full speed again when fast. */
  function shadowPace(rt, P) {
    const sm = rt.renderer.shadowMap, now = performance.now(), dt = P.pl ? now - P.pl : 16; P.pl = now;
    P.ft = P.ft ? P.ft * 0.9 + dt * 0.1 : dt;
    if (P.ft < 20 || dt > 250) { sm.autoUpdate = true; return; }
    sm.autoUpdate = false; P.sf = ((P.sf || 0) + 1) % 2; if (P.sf === 0) sm.needsUpdate = true;
  }
  function dispose(P) { try { P.comp.passes.forEach(p => p.dispose && p.dispose()); P.comp.renderTarget1.dispose(); P.comp.renderTarget2.dispose(); } catch (e) { /* */ } }

  /* ---------- if the computer struggles, step down quietly instead of stuttering ---------- */
  function watch(rt) {
    const P = rt._pro, now = performance.now();
    if (Pro.noAuto || (Fizz.keepQuality && Fizz.keepQuality())) return;
    if (!P.last) { P.last = now; P.slow = 0; return; }
    const dt = now - P.last; P.last = now;
    if (dt > 250) return; // a hitch (loading, tab switch), not slowness
    P.slow = dt > 27 ? P.slow + dt : Math.max(0, P.slow - dt * 0.5);
    if (P.slow < 4000) return;
    P.slow = 0;
    if (P.ao) { P.comp.removePass(P.ao); P.ao.dispose(); P.ao = null; Q.ao = false; note(rt, 'ambient occlusion'); }
    else if (P.bloom) { P.comp.removePass(P.bloom); P.bloom.dispose(); P.bloom = null; Q.bloom = false; note(rt, 'bloom'); }
  }
  function note(rt, what) { try { rt.log && rt.log(`⚡ This computer was struggling, so Fizz turned off ${what} to keep the game smooth. (Change graphics quality in the Hub › Settings.)`, 'warn'); } catch (e) { /* */ } }

  /* ---------- sharper, wider sun shadows and sky light on every surface ---------- */
  const envCache = new Map();
  function upgrade(scene, rt) {
    if (!scene) return;
    const now = performance.now();
    if (scene.userData._proAt && now - scene.userData._proAt < 1500) return;
    scene.userData._proAt = now;
    scene.traverse(o => {
      if (!o.isLight || !o.castShadow || !o.shadow || o.userData._pro) return;
      o.userData._pro = true;
      const sh = o.shadow, want = o.isDirectionalLight ? Q.shadow : Math.min(2048, Q.shadow / 2);
      if (sh.mapSize.x < want) { sh.mapSize.set(want, want); if (sh.map) { sh.map.dispose(); sh.map = null; } }
      if (o.isDirectionalLight && o.userData.isSun) {
        const e = Q.extent; sh.camera.left = -e; sh.camera.right = e; sh.camera.top = e; sh.camera.bottom = -e; sh.camera.far = 240;
        sh.normalBias = 0.025; sh.bias = -0.0003; sh.camera.updateProjectionMatrix();
      }
    });
    if (Q.env > 0 && !scene.environment && rt && rt.renderer && !(rt.settings && rt.settings.twoD)) {
      const st = (rt.sceneData && rt.sceneData.settings) || rt.settings || {};
      const tex = skyEnv(rt.renderer, st);
      if (tex) { scene.environment = tex; scene.environmentIntensity = Q.env; }
    }
  }
  function skyEnv(R, st) {
    try {
      const THREE = T(), col = Fizz.Sky.colors(st || {});
      const key = [col.top, col.horizon, col.bottom].join('|');
      if (envCache.has(key)) return envCache.get(key);
      const env = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16);
      const top = new THREE.Color(col.top || '#6fb7ff'), hor = new THREE.Color(col.horizon || '#cfe9ff'), bot = new THREE.Color(col.bottom || '#6b5a4a');
      const cols = [], pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10; const c = y > 0 ? hor.clone().lerp(top, Math.min(1, y * 1.6)) : hor.clone().lerp(bot, Math.min(1, -y * 2.5)); cols.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 4) })); sun.position.set(5, 7, 3); env.add(sun);
      const pm = new THREE.PMREMGenerator(R); const tex = pm.fromScene(env, 0.04).texture; pm.dispose(); g.dispose();
      envCache.set(key, tex);
      return tex;
    } catch (e) { return null; }
  }
})();
