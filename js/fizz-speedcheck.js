/*!
 * Fizz Studio — Speed check (press F8 while playing).
 * Shows frames per second, the graphics chip, and where each frame's time goes: game code, physics,
 * getting things ready to draw, and the graphics card itself (measured on the card when the browser allows it).
 * "Run speed test" switches each costly thing off for a moment, measures the difference, and puts it back.
 * "Copy report" copies everything as text to paste in a message.
 * While the panel is closed it does nothing at all.
 */
(function (root) {
'use strict';
function FizzSpeedModule(Fizz) {
  const R = Fizz.Runtime;
  if (!R || R.prototype.__speedcheck) return;
  R.prototype.__speedcheck = true;
  const baseUpdate = R.prototype.update, baseRender = R.prototype.render;

  R.prototype.update = function (dt) {
    const sc = this.__sc;
    if (!sc || !sc.open) return baseUpdate.call(this, dt);
    if (this.world && !this.world.__scWrap) {
      const step = this.world.step.bind(this.world), self = this; this.world.__scWrap = true;
      this.world.step = function () { const s = performance.now(); try { return step.apply(null, arguments); } finally { if (self.__sc) self.__sc.phys += performance.now() - s; } };
    }
    const t = performance.now(); const r = baseUpdate.call(this, dt); sc.upd += performance.now() - t; return r;
  };
  R.prototype.render = function (cam) {
    Fizz.__lastRuntime = this;
    const sc = this.__sc;
    if (!sc || !sc.open) { slowHint(this); return baseRender.call(this, cam); }
    gpuBegin(this, sc);
    const t = performance.now(); const r = baseRender.call(this, cam); sc.draw += performance.now() - t;
    gpuEnd(this, sc); sc.frames++;
    return r;
  };

  /* ---------- the graphics card's own timer ---------- */
  function gpuBegin(rt, sc) {
    try {
      const gl = rt.renderer.getContext();
      if (sc.ext === undefined) sc.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') || null;
      if (!sc.ext || !gl.createQuery || sc.q) return;
      sc.q = gl.createQuery(); gl.beginQuery(sc.ext.TIME_ELAPSED_EXT, sc.q);
    } catch (e) { sc.ext = null; }
  }
  function gpuEnd(rt, sc) {
    if (!sc.ext || !sc.q) return;
    try {
      const gl = rt.renderer.getContext(); gl.endQuery(sc.ext.TIME_ELAPSED_EXT); sc.pending.push(sc.q); sc.q = null;
      const disjoint = gl.getParameter(sc.ext.GPU_DISJOINT_EXT);
      while (sc.pending.length && gl.getQueryParameter(sc.pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = sc.pending.shift();
        if (!disjoint) { sc.gpu += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; sc.gpuN++; }
        gl.deleteQuery(q);
      }
      if (sc.pending.length > 30) { sc.pending.splice(0, 10).forEach(q => gl.deleteQuery(q)); }
    } catch (e) { sc.ext = null; }
  }

  /* ---------- facts about this computer and this game ---------- */
  function facts(rt) {
    const r = rt.renderer, P = Fizz.Pro, Q = P && P.settings, canvas = r.domElement;
    let lamps = 0, lit = 0, shadowSize = 0, shadows = false;
    rt.scene.traverse(n => { if (n.isPointLight || n.isSpotLight) { if (n.userData.k14pool || n.userData.fzPool) { if (n.intensity > 0) lit++; } else { lamps++; if (n.visible) lit++; } } if (n.isLight && n.castShadow) { shadows = true; shadowSize = Math.max(shadowSize, n.shadow.mapSize.x); } });
    const proOn = !!(rt._pro && rt._pro.comp);
    return {
      chip: Fizz.glName || (() => { try { const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { return '?'; } })(),
      software: !!(Fizz.softwareGL && Fizz.softwareGL()),
      w: canvas.width, h: canvas.height, sharp: +r.getPixelRatio().toFixed(2),
      desktop: !!P, quality: P ? P.quality : 'website', ao: proOn && !!rt._pro.ao, bloom: proOn && !!rt._pro.bloom, msaa: P && proOn ? (Q.msaa || 0) : 0,
      shadows, shadowSize, lamps, lit, physHz: rt.physHz || 60, bodies: rt.world ? rt.world.bodies.length : 0, objects: rt.objects.length,
      calls: r.info.render.calls, tris: r.info.render.triangles, keep: !!(Fizz.keepQuality && Fizz.keepQuality())
    };
  }
  function sample(sc) {
    const now = performance.now(), secs = (now - sc.t0) / 1000, n = Math.max(1, sc.frames);
    const out = { fps: sc.frames / Math.max(secs, 0.001), frame: secs * 1000 / n, upd: sc.upd / n, phys: sc.phys / n, draw: sc.draw / n, gpu: sc.gpuN ? sc.gpu / sc.gpuN : null };
    sc.t0 = now; sc.frames = 0; sc.upd = 0; sc.phys = 0; sc.draw = 0; sc.gpu = 0; sc.gpuN = 0;
    return out;
  }
  const f1 = v => (v == null ? '?' : (Math.round(v * 10) / 10).toString());
  function verdict(s, f) {
    if (f.software) return '🐢 Your computer is drawing WITHOUT its graphics card. That is why everything is slow.';
    const cpu = s.upd + s.draw, gpu = s.gpu;
    if (gpu != null && gpu > cpu * 1.2 && gpu > 12) return '🎨 The GRAPHICS CARD is the slow part (' + f1(gpu) + ' ms a frame). Run the speed test to see which effect costs the most.';
    if (s.phys > 8 && s.phys > s.upd * 0.5) return '🧱 PHYSICS is the slow part (' + f1(s.phys) + ' ms). Lots of moving things, or 120 steps a second.';
    if (s.upd > 12) return '🧠 GAME CODE is the slow part (' + f1(s.upd) + ' ms): scripts, AI or physics.';
    if (s.draw > 12) return '📦 Getting things ready to draw is slow (' + f1(s.draw) + ' ms): lots of separate objects.';
    if (s.fps > 50) return '✅ Running smoothly.';
    return 'Mixed: run the speed test for a clear answer.';
  }

  /* ---------- the panel ---------- */
  const CSS = '.fz-speed{position:absolute;right:10px;top:54px;z-index:60;width:min(430px,92%);background:rgba(16,12,28,.93);color:#fff;border-radius:14px;padding:12px 14px;font:600 12.5px/1.45 Nunito,system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5);pointer-events:auto}' +
    '.fz-speed h4{margin:0 0 6px;font:800 15px Nunito,sans-serif;display:flex;justify-content:space-between}.fz-speed .big{font:800 26px Nunito,sans-serif}.fz-speed .row{display:flex;justify-content:space-between;gap:10px}.fz-speed .dim{opacity:.7}' +
    '.fz-speed .v{margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(255,210,63,.13)}.fz-speed button{font:800 12px Nunito,sans-serif;border:0;border-radius:999px;padding:7px 12px;margin:8px 6px 0 0;cursor:pointer;background:#ffd23f;color:#2a1a40}.fz-speed button.b{background:#3a2d5c;color:#fff}' +
    '.fz-speed table{width:100%;border-collapse:collapse;margin-top:6px}.fz-speed td{padding:2px 4px}.fz-speed td:last-child{text-align:right}.fz-speed .good{color:#7dff9b}';
  function css() { if (document.getElementById('fz-speed-css')) return; const s = document.createElement('style'); s.id = 'fz-speed-css'; s.textContent = CSS; document.head.appendChild(s); }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function toggle(rt) {
    if (!rt || !rt.container) return;
    if (rt.__sc && rt.__sc.open) { close(rt); return; }
    css();
    const sc = rt.__sc = { open: true, t0: performance.now(), frames: 0, upd: 0, phys: 0, draw: 0, gpu: 0, gpuN: 0, pending: [], q: null, results: null };
    const box = sc.box = el('div', 'fz-speed');
    box.addEventListener('mousedown', e => e.stopPropagation()); box.addEventListener('click', e => e.stopPropagation());
    rt.container.appendChild(box);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* */ }
    sc.timer = setInterval(() => { if (!rt.world || !box.isConnected) { close(rt); return; } draw(rt); }, 700);
    draw(rt, true);
  }
  function close(rt) { const sc = rt.__sc; if (!sc) return; sc.open = false; clearInterval(sc.timer); if (sc.box) sc.box.remove(); }
  function draw(rt, first) {
    const sc = rt.__sc, box = sc.box; if (!box) return;
    const s = first ? { fps: 0, frame: 0, upd: 0, phys: 0, draw: 0, gpu: null } : sample(sc), f = facts(rt);
    sc.last = { s, f }; if (!first && s.fps > 0.5 && !sc.testing) sc.good = sc.last;
    box.innerHTML = '';
    const h = el('h4'); h.append(el('span', '', '⚡ Speed check'), el('span', 'dim', 'F8 to close')); box.appendChild(h);
    const top = el('div', 'row'); top.append(el('span', 'big', first ? '…' : Math.round(s.fps) + ' FPS'), el('span', 'dim', first ? 'measuring…' : f1(s.frame) + ' ms a frame')); box.appendChild(top);
    const lines = [
      ['Graphics card', s.gpu == null ? (sc.ext === null ? 'can\'t measure here' : 'measuring…') : f1(s.gpu) + ' ms'],
      ['Game code (scripts, AI, physics)', f1(s.upd) + ' ms'], ['  ↳ physics', f1(s.phys) + ' ms (' + f.physHz + ' steps/s, ' + f.bodies + ' bodies)'],
      ['Getting ready to draw', f1(s.draw) + ' ms (' + f.calls + ' draw calls)'],
      ['Screen', f.w + '×' + f.h + ' pixels (sharpness ' + f.sharp + ')'],
      ['Quality', (f.desktop ? f.quality : 'website') + (f.desktop ? ' · corner shading ' + (f.ao ? 'on' : 'off') + ' · glow ' + (f.bloom ? 'on' : 'off') + ' · smoothing ' + (f.msaa ? f.msaa + '×' : 'off') : '')],
      ['Shadows · lamps', (f.shadows ? 'on (' + f.shadowSize + ')' : 'off') + ' · ' + f.lit + ' lit of ' + f.lamps],
      ['Graphics chip', f.chip]
    ];
    for (const [a, b] of lines) { const r = el('div', 'row'); r.append(el('span', 'dim', a), el('span', '', b)); box.appendChild(r); }
    if (!first) box.appendChild(el('div', 'v', verdict(s, f)));
    if (sc.results) {
      const t = el('table'), base = sc.results[0] ? sc.results[0].fps : 0;
      for (const x of sc.results) { const tr = el('tr'), gain = base ? Math.round((x.fps / base - 1) * 100) : 0; tr.append(el('td', '', x.label), el('td', x !== sc.results[0] && gain > 15 ? 'good' : '', Math.round(x.fps) + ' FPS' + (x === sc.results[0] ? '' : '  (' + (gain >= 0 ? '+' : '') + gain + '%)'))); t.appendChild(tr); }
      box.appendChild(t);
    }
    const run = el('button', '', sc.testing ? 'Testing… ' + sc.testing : 'Run speed test'); run.disabled = !!sc.testing; run.onclick = () => speedTest(rt);
    const copy = el('button', 'b', 'Copy report'); copy.onclick = () => { const txt = report(rt); try { navigator.clipboard.writeText(txt); copy.textContent = 'Copied! Paste it in a message'; } catch (e) { prompt('Copy this:', txt); } };
    box.append(run, copy);
  }
  function report(rt) {
    const sc = rt.__sc, L = sc.good || sc.last || {}, s = L.s || {}, f = L.f || facts(rt);
    const out = ['Fizz speed check — ' + (rt.project && rt.project.name), 'FPS ' + Math.round(s.fps || 0) + ' (' + f1(s.frame) + ' ms)  graphics card ' + (s.gpu == null ? '?' : f1(s.gpu) + ' ms') + '  game code ' + f1(s.upd) + ' ms (physics ' + f1(s.phys) + ')  draw prep ' + f1(s.draw) + ' ms',
      'chip: ' + f.chip + (f.software ? ' [SOFTWARE]' : ''), 'screen ' + f.w + 'x' + f.h + ' sharpness ' + f.sharp + ' · ' + (f.desktop ? 'desktop ' + f.quality + ' ao ' + f.ao + ' bloom ' + f.bloom + ' msaa ' + f.msaa : 'website') + ' · keep graphics ' + f.keep,
      'shadows ' + f.shadows + ' ' + f.shadowSize + ' · lamps ' + f.lit + '/' + f.lamps + ' · physics ' + f.physHz + '/s ' + f.bodies + ' bodies · ' + f.objects + ' objects · ' + f.calls + ' draw calls · ' + f.tris + ' triangles'];
    if (sc.results) out.push('speed test: ' + sc.results.map(x => x.label + ' ' + Math.round(x.fps)).join(' | '));
    return out.join('\n');
  }

  /* ---------- the speed test: switch one thing off at a time, measure, put it back ---------- */
  async function speedTest(rt) {
    const sc = rt.__sc; if (!sc || sc.testing) return;
    const P = Fizz.Pro, Q = P && P.settings, r = rt.renderer, k4 = rt.k4 && rt.k4.perf;
    const save = { noAuto: P && P.noAuto, manual: k4 && k4.manual, pr: r.getPixelRatio(), hz: rt.physHz, Q: Q ? Object.assign({}, Q) : null };
    if (P) P.noAuto = true; if (k4) k4.manual = true;
    const rebuild = () => { if (rt._pro) { try { rt._pro.comp.passes.forEach(p => p.dispose && p.dispose()); } catch (e) { /* */ } rt._pro = null; } };
    const casters = []; rt.scene.traverse(n => { if (n.isLight && n.castShadow) casters.push(n); });
    const setShadows = on => { for (const l of casters) l.castShadow = on; r.shadowMap.needsUpdate = true; };
    const setPR = v => { r.setPixelRatio(v); try { rt.resize && rt.resize(); } catch (e) { /* */ } };
    const tests = [{ label: 'As it is now', on() {}, off() {} }];
    if (P && Q && rt._pro && rt._pro.ao) tests.push({ label: 'Without corner shading', on() { Q.ao = false; rebuild(); }, off() { Q.ao = save.Q.ao; rebuild(); } });
    if (P && Q && rt._pro && rt._pro.bloom) tests.push({ label: 'Without glow', on() { Q.bloom = false; rebuild(); }, off() { Q.bloom = save.Q.bloom; rebuild(); } });
    if (P && Q && Q.msaa) tests.push({ label: 'Without 4× smoothing', on() { Q.msaa = 0; rebuild(); }, off() { Q.msaa = save.Q.msaa; rebuild(); } });
    if (casters.length) tests.push({ label: 'Without shadows', on() { setShadows(false); }, off() { setShadows(true); } });
    tests.push({ label: 'At half sharpness', on() { setPR(save.pr * 0.5); }, off() { setPR(save.pr); } });
    if ((rt.physHz || 60) > 60) tests.push({ label: 'Physics 60 steps (looks the same)', on() { rt.physHz = 60; }, off() { rt.physHz = save.hz; } });
    sc.results = [];
    const wait = ms => new Promise(res => setTimeout(res, ms));
    try {
      for (const t of tests) {
        sc.testing = t.label; t.on(); await wait(1500); sample(sc); await wait(2500);
        const s = sample(sc); sc.results.push({ label: t.label, fps: s.fps, gpu: s.gpu }); t.off(); draw(rt); await wait(400);
      }
    } finally {
      sc.testing = null;
      if (P) P.noAuto = save.noAuto; if (k4) k4.manual = save.manual;
      if (Q && save.Q) Object.assign(Q, save.Q);
      draw(rt);
    }
  }

  /* ---------- F8 anywhere, and a gentle hint when a game is very slow ---------- */
  if (typeof window !== 'undefined' && !window.__fzSpeedKey) {
    window.__fzSpeedKey = true;
    window.addEventListener('keydown', e => { if (e.code === 'F8') { e.preventDefault(); toggle(Fizz.__lastRuntime); } });
  }
  function slowHint(rt) {
    const now = performance.now(), h = rt.__slowH || (rt.__slowH = { last: now, slow: 0 });
    const dt = now - h.last; h.last = now; if (Fizz.__speedHinted || dt > 500 || !rt.time || rt.time < 3) return;
    h.slow = dt > 50 ? h.slow + dt : Math.max(0, h.slow - dt);
    if (h.slow > 6000) { Fizz.__speedHinted = true; try { if (Fizz.Kit && Fizz.Kit.toast) Fizz.Kit.toast(rt, '🐌 Running slowly? Press F8 for a speed check: it shows what is slow on this computer.'); } catch (e) { /* */ } }
  }
  Fizz.SpeedCheck = { toggle: rt => toggle(rt || Fizz.__lastRuntime), report: rt => report(rt || Fizz.__lastRuntime), test: rt => speedTest(rt || Fizz.__lastRuntime) };
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'speedcheck', fn: FizzSpeedModule });
FizzSpeedModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
