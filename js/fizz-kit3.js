/*!
 * Fizz Studio — gameplay kit, part 3
 * Pause menu, save & load, custom fonts and UI themes, mobile controls,
 * particle systems, ragdolls, endless worlds, UI layouts from the UI editor,
 * live tweaking while playing, and Chaos Monkeys (50 test bots).
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit3Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, U = Fizz.Util, K = Fizz.Kit, el = K.el;
  const T = () => Fizz.libs.THREE;
  const K3 = Fizz.Kit3 = {};
  K3.settingsExtra = [];
  K3.mainExtra = [];
  const D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K3.FONTS = ['Nunito', 'Lilita One', 'Fredoka', 'Baloo 2', 'Bangers', 'Luckiest Guy', 'Chewy', 'Press Start 2P', 'Pixelify Sans', 'Silkscreen', 'VT323', 'Creepster', 'Special Elite', 'Permanent Marker', 'Patrick Hand', 'Orbitron', 'Rubik Mono One', 'Cinzel', 'Comic Neue', 'Caveat'];
  const game = rt => { const p = rt.project || {}; return p.game || {}; };
  K3.defaults = () => ({
    theme: { font: 'Nunito', titleFont: 'Lilita One', fontData: '', fontName: '', accent: '#ff4f5a', panel: '#1c1420', text: '#ffffff', radius: 14, button: 'pill' },
    pause: { enabled: true, title: 'Paused', key: 'p', restart: true, settings: true, saves: true },
    save: { enabled: true, slots: 3, autosave: false },
    mobile: { mode: 'auto', look: true, run: true, crawl: false, flashlight: false, buttons: '' },
    fps: false
  });
  const cfg = rt => { const d = K3.defaults(), g = game(rt); return { theme: Object.assign(d.theme, g.theme), pause: Object.assign(d.pause, g.pause), save: Object.assign(d.save, g.save), mobile: Object.assign(d.mobile, g.mobile), fps: !!g.fps }; };
  const loadedFonts = new Set();
  K3.loadFont = function (name, data) {
    if (!name || loadedFonts.has(name)) return;
    loadedFonts.add(name);
    if (data) { try { const ff = new FontFace(name, `url(${data})`); ff.load().then(f => document.fonts.add(f)).catch(() => {}); } catch (e) { /* ignore */ } return; }
    if (name === 'Nunito' || name === 'Lilita One') return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + '&display=swap'; document.head.appendChild(l);
  };
  function css() {
    if (document.getElementById('fzk3-css')) return;
    const s = document.createElement('style'); s.id = 'fzk3-css';
    s.textContent = `
.fz3-themed .fzk, .fz3-themed .fzk *, .fz3-themed .fz-end, .fz3-themed .fz-end *, .fz3-themed .fz-hud, .fz3-themed .fz-msg{font-family:var(--fz3-font),Nunito,sans-serif!important}
.fz3-themed .fz-end h2, .fz3-themed .fz3-title, .fz3-themed .fzk-title{font-family:var(--fz3-title),'Lilita One',sans-serif!important}
.fz3-themed .fz-end button, .fz3-btn{background:var(--fz3-accent)!important;color:#fff!important;border-radius:var(--fz3-radius)!important}
.fz3-pause{position:absolute;inset:0;background:rgba(10,6,14,.62);backdrop-filter:blur(6px);display:grid;place-items:center;z-index:60;pointer-events:auto}
.fz3-card{background:var(--fz3-panel,#1c1420);color:var(--fz3-text,#fff);border-radius:calc(var(--fz3-radius,14px) + 6px);padding:26px 26px 20px;min-width:min(330px,86vw);max-width:92vw;box-shadow:0 20px 60px #0009;text-align:center;border:2px solid rgba(255,255,255,.08)}
.fz3-card h2{margin:0 0 16px;font-size:34px;font-family:var(--fz3-title),'Lilita One',sans-serif;letter-spacing:.5px}
.fz3-btn{display:block;width:100%;border:0;padding:12px 18px;margin:8px 0;font-size:17px;font-weight:800;cursor:pointer;font-family:var(--fz3-font),Nunito,sans-serif;transition:transform .1s,filter .15s}
.fz3-btn:hover{filter:brightness(1.1);transform:translateY(-1px)}
.fz3-btn.ghost{background:rgba(255,255,255,.1)!important}
.fz3-b-square .fz3-btn{border-radius:6px!important}.fz3-b-pixel .fz3-btn{border-radius:0!important;box-shadow:0 4px 0 #0008;font-family:'Press Start 2P',monospace!important;font-size:12px}.fz3-b-outline .fz3-btn{background:transparent!important;border:3px solid var(--fz3-accent)!important}
.fz3-row{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:10px 0;font-weight:700;text-align:left}
.fz3-row input[type=range]{width:150px;accent-color:var(--fz3-accent)}
.fz3-pbtn{position:absolute;top:10px;right:10px;width:42px;height:42px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:18px;z-index:40;pointer-events:auto;cursor:pointer}
.fz3-fps{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.5);color:#7ed957;font:700 12px monospace;padding:3px 7px;border-radius:6px;z-index:40}
.fz3-mob{position:absolute;inset:0;z-index:35;pointer-events:none;touch-action:none}
.fz3-look{position:absolute;right:0;top:0;bottom:0;width:58%;pointer-events:auto;touch-action:none}
.fz3-joy{position:absolute;left:22px;bottom:26px;width:136px;height:136px;border-radius:50%;background:rgba(255,255,255,.14);border:3px solid rgba(255,255,255,.35);pointer-events:auto;touch-action:none}
.fz3-knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 4px 14px #0006}
.fz3-mbtns{position:absolute;right:18px;bottom:22px;display:grid;grid-template-columns:repeat(2,64px);gap:10px;pointer-events:auto}
.fz3-mb{width:64px;height:64px;border-radius:50%;border:3px solid rgba(255,255,255,.45);background:rgba(0,0,0,.35);color:#fff;font:800 13px Nunito,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.fz3-mb.on{background:rgba(255,79,90,.7)}
.fz3-ui{position:absolute;inset:0;pointer-events:none;z-index:30}
.fz3-ui>*{position:absolute;box-sizing:border-box;pointer-events:auto}
.fz3-ui .t{pointer-events:none;white-space:pre-wrap}
.fz3-ui .b{cursor:pointer;border:0;font-weight:800;transition:transform .1s,filter .15s}
.fz3-ui .b:hover{filter:brightness(1.12);transform:scale(1.03)}
.fz3-ui .bar{overflow:hidden;pointer-events:none}.fz3-ui .bar i{display:block;height:100%;transition:width .2s}
.fz3-tweak{position:absolute;left:10px;top:60px;width:250px;max-height:70%;overflow:auto;background:rgba(20,14,24,.92);color:#fff;border-radius:14px;padding:12px;z-index:70;pointer-events:auto;font:13px Nunito,sans-serif;box-shadow:0 10px 30px #0008}
.fz3-tweak h4{margin:0 0 6px;font-size:15px}.fz3-tweak label{display:grid;grid-template-columns:70px 1fr 44px;gap:6px;align-items:center;margin:4px 0}.fz3-tweak input[type=range]{width:100%}
.fz3-chaos{position:absolute;right:10px;top:60px;width:290px;background:rgba(14,10,18,.93);color:#fff;border-radius:14px;padding:12px;z-index:70;pointer-events:auto;font:12.5px Nunito,sans-serif;box-shadow:0 10px 30px #0008}
.fz3-chaos h4{margin:0 0 6px;font-size:16px;font-family:'Lilita One',sans-serif;font-weight:400}.fz3-chaos canvas{width:100%;border-radius:10px;background:#0a070c;display:block}
.fz3-chaos .log{height:120px;overflow:auto;font:11.5px monospace;margin-top:8px;color:#d9cbd5}.fz3-chaos .st{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:8px 0}
.fz3-chaos button{background:#ff4f5a;color:#fff;border:0;border-radius:99px;padding:5px 10px;font-weight:800;cursor:pointer;margin:2px}
`;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------ theme, fps, pause button */
  const ensure = rt => rt.k3 || (rt.k3 = { bots: [], systems: [], ragdolls: [], worlds: [], ui: null, layouts: new Map(), fpsT: 0, frames: 0 });
  K.hook('attach', rt => {
    // the screen is cleared on every scene change, so build these again for each new scene
    if (!rt.kit || rt.kit._k3ui) return; rt.kit._k3ui = true;
    ensure(rt).ready = true;
    css();
    const c = cfg(rt), th = c.theme, ov = rt.overlay;
    ov.classList.add('fz3-themed', 'fz3-b-' + (th.button || 'pill'));
    if (th.fontData && th.fontName) K3.loadFont(th.fontName, th.fontData);
    K3.loadFont(th.font); K3.loadFont(th.titleFont);
    const font = th.fontData && th.fontName ? `'${th.fontName}'` : `'${th.font}'`;
    ov.style.setProperty('--fz3-font', font); ov.style.setProperty('--fz3-title', `'${th.titleFont}'`);
    ov.style.setProperty('--fz3-accent', th.accent); ov.style.setProperty('--fz3-panel', th.panel); ov.style.setProperty('--fz3-text', th.text); ov.style.setProperty('--fz3-radius', (+th.radius || 0) + 'px');
    if (c.fps) { rt.k3.fpsEl = el('div', 'fz3-fps', '-- fps'); rt.kit.ui.appendChild(rt.k3.fpsEl); }
    if (c.pause.enabled) { const b = el('button', 'fz3-pbtn', '⏸'); b.title = 'Pause'; b.addEventListener('pointerdown', e => { e.stopPropagation(); }); b.addEventListener('click', e => { e.stopPropagation(); K3.pause(rt, !rt.paused); }); rt.kit.ui.appendChild(b); { const fl = (rt.container || document).querySelector('.fz-full'); if (fl) fl.style.right = '58px'; } rt.k3.pbtn = b; }
    setupMobile(rt, c);
    if (rt.on && !rt._k3keys) rt._k3keys = true, rt.on(window, 'keydown', e => { if (rt.paused && rt.k3 && rt.k3.pauseEl && (e.key === 'Escape' || e.key.toLowerCase() === (c.pause.key || 'p'))) { e.preventDefault(); K3.pause(rt, false); } });
    buildLayouts(rt);
    if (typeof window !== 'undefined' && window.FizzStudio && !rt.opts.exported) setupTweak(rt);
    if (typeof window !== 'undefined' && (window.FIZZ_DEBUG || (window.FizzStudio && !rt.opts.exported))) setupChaosButton(rt);
  });
  K.hook('key', (rt, key) => {
    const c = cfg(rt);
    if (c.pause.enabled && (key === (c.pause.key || 'p') || key === 'escape') && !rt.ended && !(rt.kit.modals && rt.kit.modals.length) && !rt.kit.cine && !rt.kit.dlg) { K3.pause(rt, !rt.paused); return true; }
  });
  K.hook('post', (rt, dt) => {
    const k = rt.k3; if (!k) return;
    if (k.fpsEl) { k.frames++; k.fpsT += dt; if (k.fpsT > 0.5) { k.fpsEl.textContent = Math.round(k.frames / k.fpsT) + ' fps'; k.frames = 0; k.fpsT = 0; } }
    updateSystems(rt, dt); updateRagdolls(rt, dt); updateWorlds(rt, dt); updateLayouts(rt, dt); updateBots(rt, dt);
  });
  K.hook('dispose', rt => { const k = rt.k3; if (!k) return; for (const s of k.systems) s.dispose(); for (const w of k.worlds) w.dispose(); for (const r of k.ragdolls) r.dispose(); if (k.chaosPanel) k.chaosPanel.remove(); });

  /* ------------------------------------------------ pause menu */
  K3.pause = function (rt, on) {
    const k = rt.k3; if (!k) return;
    if (k.pauseEl) { k.pauseEl.remove(); k.pauseEl = null; }
    rt.paused = !!on;
    if (!on) { try { Fizz.Audio.ctx && Fizz.Audio.ctx.resume(); } catch (e) { /* */ } if (rt.tryLock) rt.tryLock(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    const c = cfg(rt), wrap = el('div', 'fz3-pause'), card = el('div', 'fz3-card');
    const btn = (t, fn, ghost) => { const b = el('button', 'fz3-btn' + (ghost ? ' ghost' : ''), t); b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
    const page = which => {
      card.innerHTML = '';
      if (which === 'main') {
        card.append(el('h2', '', c.pause.title || 'Paused'), btn('▶ Resume', () => K3.pause(rt, false)));
        if (c.save.enabled && c.pause.saves) card.append(btn('💾 Save game', () => page('save')), btn('📂 Load game', () => page('load')));
        if (Fizz.Kit5 && (rt.kit.entries || []).some(e => e.c.type === 'PlayerLook')) card.append(btn('👕 My look', () => { K3.pause(rt, false); Fizz.Kit5.customize(rt); }, true));
        if (Fizz.Kit5 && (rt.kit.entries || []).some(e => e.c.type === 'Achievements')) card.append(btn('🏆 Achievements', () => { K3.pause(rt, false); Fizz.Kit5.showAchievements(rt); }, true));
        if (Fizz.Kit5 && (rt.project.game || {}).photoMode !== false) card.append(btn('📷 Photo mode', () => { K3.pause(rt, false); setTimeout(() => Fizz.Kit5.photoMode(rt, true), 50); }, true));
        for (const f of K3.mainExtra) { try { f(rt, card, btn); } catch (e) { console.error(e); } }
        if (c.pause.settings) card.append(btn('⚙️ Settings', () => page('settings'), true));
        if (c.pause.restart) card.append(btn('↺ Restart', () => { K3.pause(rt, false); rt.requestRestart(); }, true));
        if (rt.project && rt.project.game && rt.project.game.menuScene) card.append(btn('🏠 Main menu', () => { K3.pause(rt, false); rt.requestLoad(rt.project.game.menuScene); }, true));
      } else if (which === 'settings') {
        const pc = rt.player && rt.player.ctrl;
        const row = (label, input) => { const r = el('div', 'fz3-row'); r.append(el('span', '', label), input); return r; };
        const range = (min, max, step, val, fn) => { const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val; i.addEventListener('input', () => fn(+i.value)); return i; };
        card.append(el('h2', '', 'Settings'));
        card.append(row('🔊 Volume', range(0, 1, 0.05, K3.volume, v => { K3.volume = v; try { if (Fizz.Audio.master) Fizz.Audio.master.gain.value = 0.55 * v; localStorage.setItem('fizz:volume', v); } catch (e) { /* */ } })));
        if (pc) card.append(row('🖱️ Look speed', range(0.2, 3, 0.1, pc.sensitivity, v => { pc.sensitivity = v; try { localStorage.setItem('fizz:sens', v); } catch (e) { /* */ } })));
        card.append(row('✨ Quality', range(0.5, 2, 0.25, rt.renderer ? rt.renderer.getPixelRatio() : 1, v => { if (rt.renderer) { rt.renderer.setPixelRatio(v); try { rt.resize && rt.resize(); } catch (e) { /* */ } } })));
        for (const f of K3.settingsExtra) { try { f(rt, card, row); } catch (e) { console.error(e); } }
        const fpsBox = document.createElement('input'); fpsBox.type = 'checkbox'; fpsBox.checked = !!rt.k3.fpsEl; fpsBox.addEventListener('change', () => { if (fpsBox.checked && !rt.k3.fpsEl) { rt.k3.fpsEl = el('div', 'fz3-fps', '-- fps'); rt.kit.ui.appendChild(rt.k3.fpsEl); } else if (!fpsBox.checked && rt.k3.fpsEl) { rt.k3.fpsEl.remove(); rt.k3.fpsEl = null; } });
        card.append(row('📈 Show FPS', fpsBox), btn('⛶ Full screen', () => { const t = rt.container.closest('.fz-player') || rt.container; if (document.fullscreenElement) document.exitFullscreen(); else if (t.requestFullscreen) t.requestFullscreen().catch(() => {}); }, true), btn('← Back', () => page('main'), true));
      } else {
        card.append(el('h2', '', which === 'save' ? 'Save game' : 'Load game'));
        for (let i = 1; i <= (+c.save.slots || 3); i++) {
          const info = K3.saveInfo(rt, 'slot' + i);
          const label = `Slot ${i}: ` + (info ? `${info.scene} · ${new Date(info.when).toLocaleString()}` : 'empty');
          card.append(btn(label, () => { if (which === 'save') { K3.save(rt, 'slot' + i); K.toast(rt, 'Saved in slot ' + i); page('main'); } else if (info) { K3.pause(rt, false); K3.load(rt, 'slot' + i); } }, !info && which === 'load'));
        }
        card.append(btn('← Back', () => page('main'), true));
      }
    };
    page('main'); wrap.appendChild(card); wrap.addEventListener('pointerdown', e => e.stopPropagation());
    rt.kit.ui.appendChild(wrap); k.pauseEl = wrap;
  };
  try { K3.volume = +(localStorage.getItem('fizz:volume') || 1); } catch (e) { K3.volume = 1; }
  K.hook('start', rt => { try { const v = localStorage.getItem('fizz:volume'); if (v !== null && Fizz.Audio.master) Fizz.Audio.master.gain.value = 0.55 * +v; const s = localStorage.getItem('fizz:sens'); if (s && rt.player && rt.player.ctrl) rt.player.ctrl.sensitivity = +s; } catch (e) { /* */ } });

  /* ------------------------------------------------ save & load */
  const gameKey = rt => 'fizz:save:' + ((rt.project && (rt.project.id || rt.project.name)) || 'game') + ':';
  function toPlain(v, depth) {
    if (depth > 6) return null;
    if (v === null || v === undefined || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
    if (v instanceof L.Vec) return { __vec: [v.x, v.y, v.z] };
    if (Array.isArray(v)) return v.map(x => toPlain(x, depth + 1));
    if (L.isObj && L.isObj(v)) return { __obj: v.name };
    if (v instanceof Map) { const o = { __map: [] }; for (const [a, b] of v) o.__map.push([a, toPlain(b, depth + 1)]); return o; }
    if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = toPlain(v[k], depth + 1); return o; }
    return null;
  }
  function fromPlain(rt, v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => fromPlain(rt, x));
    if (v.__vec) return new L.Vec(v.__vec[0], v.__vec[1], v.__vec[2]);
    if (v.__obj !== undefined) return rt.findByName(v.__obj) || null;
    if (v.__map) return new Map(v.__map.map(([a, b]) => [a, fromPlain(rt, b)]));
    const o = {}; for (const k of Object.keys(v)) o[k] = fromPlain(rt, v[k]); return o;
  }
  K3.save = function (rt, slot) {
    const globals = {};
    for (const [k, v] of rt.vm.globals) { const p = toPlain(v, 0); if (p !== undefined) globals[k] = p; }
    const sc = (rt.project.scenes || []).find(s => s.id === rt.sceneId);
    const data = { v: 1, when: Date.now(), scene: sc ? sc.name : '', sceneId: rt.sceneId, globals };
    if (rt.player) { const p = rt.posOf(rt.player); data.player = { pos: [p.x, p.y, p.z], yaw: rt.player.ctrl ? rt.player.ctrl.yaw : 0 }; }
    try { localStorage.setItem(gameKey(rt) + (slot || 'auto'), JSON.stringify(data)); return true; } catch (e) { K.toast(rt, 'Could not save: ' + e.message); return false; }
  };
  K3.saveInfo = (rt, slot) => { try { const s = localStorage.getItem(gameKey(rt) + (slot || 'auto')); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  K3.load = function (rt, slot) {
    const d = K3.saveInfo(rt, slot); if (!d) return false;
    for (const k of Object.keys(d.globals || {})) rt.vm.globals.set(k, fromPlain(rt, d.globals[k]));
    K3.pending = d;
    rt.pendingLoad = { sceneId: d.sceneId || rt.sceneId, keep: true, transition: 'fade' };
    return true;
  };
  K.hook('start', rt => {
    const d = K3.pending; if (!d) return; K3.pending = null;
    if (d.player && rt.player) { rt.setWorldPos(rt.player, new L.Vec(d.player.pos[0], d.player.pos[1], d.player.pos[2])); if (rt.player.ctrl) rt.player.ctrl.yaw = d.player.yaw || 0; }
    for (const k of Object.keys(d.globals || {})) rt.vm.globals.set(k, fromPlain(rt, d.globals[k]));
    K.toast(rt, 'Game loaded');
  });
  K.hook('start', rt => { const c = cfg(rt); if (c.save.enabled && c.save.autosave) setTimeout(() => { if (!rt.ended && rt.vm) K3.save(rt, 'auto'); }, 1500); });

  /* ------------------------------------------------ mobile controls */
  const isTouch = () => typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function setupMobile(rt, c) {
    const m = c.mobile; if (m.mode === 'off' || (m.mode !== 'on' && !isTouch())) return;
    const twoD = !!rt.twoD, wrap = el('div', 'fz3-mob'); rt.k3.mobile = wrap;
    const press = (k, on) => { if (on) { if (!rt.keys.has(k)) { rt.keys.add(k); rt.queue.push({ t: 'kd', k }); } } else if (rt.keys.has(k)) { rt.keys.delete(k); rt.queue.push({ t: 'ku', k }); } };
    if (m.look && !twoD) {
      const look = el('div', 'fz3-look'); let id = null, lx = 0, ly = 0, sx = 0, sy = 0, t0 = 0;
      look.addEventListener('pointerdown', e => { id = e.pointerId; lx = sx = e.clientX; ly = sy = e.clientY; t0 = performance.now(); look.setPointerCapture(id); });
      look.addEventListener('pointermove', e => { if (e.pointerId !== id) return; rt.mouse.dx += (e.clientX - lx) * 1.6; rt.mouse.dy += (e.clientY - ly) * 1.6; lx = e.clientX; ly = e.clientY; });
      const up = e => { if (e.pointerId !== id) return; id = null; if (Math.hypot(e.clientX - sx, e.clientY - sy) < 10 && performance.now() - t0 < 300) { press('mouse', true); setTimeout(() => press('mouse', false), 90); } };
      look.addEventListener('pointerup', up); look.addEventListener('pointercancel', up); wrap.appendChild(look);
    }
    const joy = el('div', 'fz3-joy'), knob = el('div', 'fz3-knob'); joy.appendChild(knob); let jid = null;
    const setJoy = (x, y) => { knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; if (rt.input) rt.input.touch = { x, y: twoD ? 0 : y }; rt.kit.touchUI = true; const keys = { w: y < -0.35, s: y > 0.35, a: x < -0.35, d: x > 0.35 }; if (twoD) { keys.w = false; keys.s = false; } for (const k of Object.keys(keys)) press(k, keys[k]); if (m.run) press('shift', Math.hypot(x, y) > 0.92 && !twoD); };
    const jm = e => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setJoy(x, y); };
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); jm(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); });
    const jup = e => { if (e.pointerId !== jid) return; jid = null; setJoy(0, 0); };
    joy.addEventListener('pointerup', jup); joy.addEventListener('pointercancel', jup);
    wrap.appendChild(joy);
    const btns = el('div', 'fz3-mbtns');
    const list = [['Jump', 'space'], ['Use', 'e']];
    if (m.crawl) list.push(['Crawl', 'c']); if (m.flashlight) list.push(['Light', 'f']);
    for (const part of String(m.buttons || '').split(',')) { const [label, key] = part.split('=').map(s => (s || '').trim()); if (label && key) list.push([label, key.toLowerCase()]); }
    if (!twoD) list.push(['Shoot', 'mouse']);
    for (const [label, key] of list) {
      const b = el('button', 'fz3-mb', label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(key, true); });
      const off = e => { b.classList.remove('on'); press(key, false); };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
      btns.appendChild(b);
    }
    wrap.appendChild(btns); rt.kit.ui.appendChild(wrap);
  }
  K3.isTouch = isTouch;

  /* ------------------------------------------------ particles */
  const PRESETS = {
    fire: { rate: 60, life: 0.9, speed: 1.6, spread: 18, gravity: 2.2, size: 0.5, sizeEnd: 0.05, color: '#ffd166', colorEnd: '#ff4f5a', blend: 'add', texture: 'soft', radius: 0.25 },
    smoke: { rate: 18, life: 2.6, speed: 0.9, spread: 20, gravity: 0.6, size: 0.6, sizeEnd: 1.8, color: '#9aa0a6', colorEnd: '#2b2d31', opacity: 0.55, blend: 'normal', texture: 'soft', radius: 0.2 },
    sparks: { rate: 40, life: 0.6, speed: 5, spread: 70, gravity: -9, size: 0.12, sizeEnd: 0.02, color: '#fff3b0', colorEnd: '#ff8c42', blend: 'add', texture: 'dot' },
    magic: { rate: 35, life: 1.4, speed: 0.8, spread: 180, gravity: 0.3, size: 0.25, sizeEnd: 0, color: '#b38cff', colorEnd: '#5cc8ff', blend: 'add', texture: 'star', radius: 0.6 },
    rain: { rate: 400, life: 1.2, speed: 14, spread: 4, gravity: -6, size: 0.09, sizeEnd: 0.09, color: '#a8d8ff', colorEnd: '#a8d8ff', opacity: 0.7, blend: 'normal', texture: 'dot', shape: 'box', box: [30, 0.1, 30], dir: -1, height: 14 },
    snow: { rate: 120, life: 6, speed: 1.2, spread: 25, gravity: -0.4, size: 0.16, sizeEnd: 0.14, color: '#ffffff', colorEnd: '#dfefff', blend: 'normal', texture: 'soft', shape: 'box', box: [30, 0.1, 30], dir: -1, height: 12 },
    confetti: { rate: 0, burst: 120, life: 2.5, speed: 7, spread: 50, gravity: -7, size: 0.18, sizeEnd: 0.16, color: 'rainbow', colorEnd: 'rainbow', blend: 'normal', texture: 'square' },
    bubbles: { rate: 12, life: 3, speed: 0.9, spread: 25, gravity: 0.5, size: 0.2, sizeEnd: 0.35, color: '#bfefff', colorEnd: '#ffffff', opacity: 0.6, blend: 'normal', texture: 'ring' },
    dust: { rate: 10, life: 4, speed: 0.15, spread: 180, gravity: 0, size: 0.06, sizeEnd: 0.06, color: '#fff1d6', colorEnd: '#fff1d6', opacity: 0.5, blend: 'add', texture: 'soft', shape: 'box', box: [8, 3, 8] },
    explosion: { rate: 0, burst: 160, life: 0.9, speed: 9, spread: 180, gravity: -3, size: 0.9, sizeEnd: 0.1, color: '#fff3b0', colorEnd: '#ff4f5a', blend: 'add', texture: 'soft' },
    hearts: { rate: 6, life: 1.8, speed: 1, spread: 30, gravity: 0.6, size: 0.35, sizeEnd: 0.2, color: '#ff6b8b', colorEnd: '#ff4f5a', blend: 'normal', texture: 'heart' },
    blood: { rate: 0, burst: 60, life: 0.8, speed: 4, spread: 60, gravity: -12, size: 0.14, sizeEnd: 0.05, color: '#b0122b', colorEnd: '#5a0712', blend: 'normal', texture: 'dot' },
    leaves: { rate: 8, life: 5, speed: 0.6, spread: 60, gravity: -0.6, size: 0.25, sizeEnd: 0.22, color: '#7ed957', colorEnd: '#ffb347', blend: 'normal', texture: 'square', shape: 'box', box: [10, 0.5, 10], height: 6 },
    portal: { rate: 80, life: 1.1, speed: 0.4, spread: 180, gravity: 0, size: 0.18, sizeEnd: 0, color: '#5cc8ff', colorEnd: '#b38cff', blend: 'add', texture: 'star', shape: 'ring', radius: 1.2 },
    stars: { rate: 0, burst: 30, life: 1, speed: 3, spread: 180, gravity: -2, size: 0.3, sizeEnd: 0, color: '#ffd166', colorEnd: '#ffffff', blend: 'add', texture: 'star' }
  };
  K3.PARTICLE_PRESETS = Object.keys(PRESETS);
  const texCache = {};
  function particleTexture(kind) {
    if (texCache[kind]) return texCache[kind];
    const THREE = T(), c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    if (kind === 'soft') { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    else if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 30, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); }
    else if (kind === 'square') g.fillRect(14, 14, 36, 36);
    else if (kind === 'ring') { g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); }
    else if (kind === 'heart') { g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(-4, 30, 14, 2, 32, 20); g.bezierCurveTo(50, 2, 68, 30, 32, 54); g.fill(); }
    else { g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); texCache[kind] = t; return t;
  }
  const RAINBOW = ['#ff4f5a', '#ffd166', '#7ed957', '#5cc8ff', '#b38cff', '#ff8c42'];
  class System {
    constructor(rt, opts, anchor) {
      const THREE = T(); this.rt = rt; this.o = Object.assign({ rate: 20, burst: 0, life: 1.5, speed: 2, spread: 30, gravity: 0, size: 0.25, sizeEnd: 0, color: '#ffffff', colorEnd: '#ffffff', opacity: 1, blend: 'normal', texture: 'soft', shape: 'point', radius: 0.2, box: [1, 1, 1], max: 600, playing: true, loop: true, dir: 1, height: 0 }, opts);
      this.anchor = anchor; this.max = clamp(+this.o.max || 600, 10, 5000); this.n = 0; this.acc = 0; this.t = 0;
      this.pos = new Float32Array(this.max * 3); this.vel = new Float32Array(this.max * 3); this.age = new Float32Array(this.max); this.lifeA = new Float32Array(this.max); this.seed = new Float32Array(this.max);
      const geo = new THREE.BufferGeometry(); this.geo = geo;
      this.aPos = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3); this.aCol = new THREE.BufferAttribute(new Float32Array(this.max * 4), 4); this.aSize = new THREE.BufferAttribute(new Float32Array(this.max), 1);
      geo.setAttribute('position', this.aPos); geo.setAttribute('color', this.aCol); geo.setAttribute('size', this.aSize); geo.setDrawRange(0, 0);
      this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: particleTexture(this.o.texture) }, scale: { value: 420 } }, transparent: true, depthWrite: false, blending: this.o.blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: 'attribute float size; attribute vec4 color; varying vec4 vC; uniform float scale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); if (gl_FragColor.a < 0.01) discard; }' });
      this.points = new THREE.Points(geo, this.mat); this.points.frustumCulled = false; rt.scene.add(this.points);
      this.c0 = new THREE.Color(this.o.color === 'rainbow' ? '#ffffff' : this.o.color); this.c1 = new THREE.Color(this.o.colorEnd === 'rainbow' ? '#ffffff' : this.o.colorEnd);
      if (this.o.burst > 0) this.emit(this.o.burst);
    }
    origin() { const THREE = T(); if (this.anchor && this.anchor.node) return this.anchor.node.getWorldPosition(new THREE.Vector3()); return this.at || new THREE.Vector3(); }
    emit(count) {
      const THREE = T(), o = this.o, base = this.origin();
      for (let k = 0; k < count; k++) {
        let i = this.n; if (i >= this.max) { i = Math.floor(Math.random() * this.max); } else this.n++;
        let x = base.x, y = base.y + (+o.height || 0), z = base.z;
        if (o.shape === 'sphere') { const v = new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * o.radius); x += v.x; y += v.y; z += v.z; }
        else if (o.shape === 'box') { const b = o.box || [1, 1, 1]; x += (Math.random() - 0.5) * b[0]; y += (Math.random() - 0.5) * b[1]; z += (Math.random() - 0.5) * b[2]; }
        else if (o.shape === 'ring') { const a = Math.random() * Math.PI * 2; x += Math.cos(a) * o.radius; y += Math.sin(a) * o.radius; }
        else if (o.radius) { x += (Math.random() - 0.5) * o.radius; z += (Math.random() - 0.5) * o.radius; }
        const sp = o.spread * D2R, th = Math.random() * Math.PI * 2, ph = Math.acos(1 - Math.random() * (1 - Math.cos(sp)));
        const s = o.speed * (0.6 + Math.random() * 0.8) * (o.dir < 0 ? -1 : 1);
        this.pos.set([x, y, z], i * 3); this.vel.set([Math.sin(ph) * Math.cos(th) * s, Math.cos(ph) * s, Math.sin(ph) * Math.sin(th) * s], i * 3);
        this.age[i] = 0; this.lifeA[i] = o.life * (0.7 + Math.random() * 0.6); this.seed[i] = Math.random();
      }
    }
    update(dt) {
      const o = this.o;
      if (this.o.playing && o.rate > 0) { this.acc += o.rate * dt; const k = Math.floor(this.acc); this.acc -= k; if (k) this.emit(Math.min(k, 200)); }
      let w = 0; const P = this.aPos.array, C = this.aCol.array, S = this.aSize.array, g = +o.gravity || 0;
      for (let i = 0; i < this.n; i++) {
        this.age[i] += dt; if (this.age[i] >= this.lifeA[i]) continue;
        const t = this.age[i] / this.lifeA[i];
        this.vel[i * 3 + 1] += g * dt; this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
        P[w * 3] = this.pos[i * 3]; P[w * 3 + 1] = this.pos[i * 3 + 1]; P[w * 3 + 2] = this.pos[i * 3 + 2];
        let r, gg, b;
        if (o.color === 'rainbow') { const c = new (T().Color)(RAINBOW[Math.floor(this.seed[i] * RAINBOW.length)]); r = c.r; gg = c.g; b = c.b; }
        else { r = this.c0.r + (this.c1.r - this.c0.r) * t; gg = this.c0.g + (this.c1.g - this.c0.g) * t; b = this.c0.b + (this.c1.b - this.c0.b) * t; }
        C[w * 4] = r; C[w * 4 + 1] = gg; C[w * 4 + 2] = b; C[w * 4 + 3] = (o.opacity ?? 1) * Math.min(1, (1 - t) * 3) * Math.min(1, t * 12 + 0.2);
        S[w] = o.size + (o.sizeEnd - o.size) * t; w++;
      }
      // compact: keep live particles packed at the front
      let j = 0; for (let i = 0; i < this.n; i++) if (this.age[i] < this.lifeA[i]) { if (i !== j) { this.pos.copyWithin(j * 3, i * 3, i * 3 + 3); this.vel.copyWithin(j * 3, i * 3, i * 3 + 3); this.age[j] = this.age[i]; this.lifeA[j] = this.lifeA[i]; this.seed[j] = this.seed[i]; } j++; }
      this.n = j;
      this.geo.setDrawRange(0, w); this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = true;
      this.t += dt;
      return this.o.loop || this.n > 0 || (this.o.rate > 0 && this.o.playing);
    }
    dispose() { if (this.points.parent) this.points.parent.remove(this.points); this.geo.dispose(); this.mat.dispose(); }
  }
  K3.System = System;
  K3.effect = function (rt, preset, at, extra) {
    const THREE = T(), P = PRESETS[preset] || PRESETS.sparks, count = (extra && extra.burst) || P.burst || 40;
    // make it with no particles first, put it in the right place, THEN fire (it used to fire at the world's centre)
    const s = new System(rt, Object.assign({}, P, { loop: false, rate: 0 }, extra || {}, { burst: 0 }));
    if (at) s.at = at.node ? at.node.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(at.x, at.y, at.z);
    s.emit(count); if (!PRESETS[preset] || !PRESETS[preset].burst) s.emit(40);
    s.oneShot = true; s.o.playing = false; ensure(rt).systems.push(s); return s;
  };
  function updateSystems(rt, dt) { const k = rt.k3; for (let i = k.systems.length - 1; i >= 0; i--) { const s = k.systems[i]; const alive = s.update(dt); if (!alive && s.oneShot && s.t > 0.2) { s.dispose(); k.systems.splice(i, 1); } } }
  K.def('Particles', {
    label: 'Particle System', cat: 'Effects', icon: '✨', color: '#ffd166', desc: 'Fire, smoke, sparks, rain, snow, magic, confetti and more. Pick a preset, then change anything.',
    defaults: { preset: 'magic', playOnStart: true, rate: 0, burst: 0, life: 0, speed: 0, spread: 0, gravity: 0, size: 0, sizeEnd: -1, color: '', colorEnd: '', opacity: 1, blend: 'preset', shape: 'preset', radius: 0, max: 600 },
    fields: [
      { k: 'preset', label: 'Preset', type: 'select', options: Object.keys(PRESETS) },
      { k: 'playOnStart', label: 'Play at start', type: 'bool' },
      { k: 'rate', label: 'Per second (0 = preset)', type: 'number' }, { k: 'burst', label: 'Burst at start', type: 'number' },
      { k: 'life', label: 'Life (s, 0 = preset)', type: 'number' }, { k: 'speed', label: 'Speed (0 = preset)', type: 'number' },
      { k: 'spread', label: 'Spread angle', type: 'number' }, { k: 'gravity', label: 'Gravity', type: 'number' },
      { k: 'size', label: 'Size (0 = preset)', type: 'number' }, { k: 'sizeEnd', label: 'End size (-1 = preset)', type: 'number' },
      { k: 'color', label: 'Start color', type: 'color' }, { k: 'colorEnd', label: 'End color', type: 'color' },
      { k: 'opacity', label: 'Opacity', type: 'number' }, { k: 'blend', label: 'Blend', type: 'select', options: ['preset', 'normal', 'add'] },
      { k: 'shape', label: 'Shape', type: 'select', options: ['preset', 'point', 'sphere', 'box', 'ring'] }, { k: 'radius', label: 'Shape size', type: 'number' }, { k: 'max', label: 'Max particles', type: 'number' }
    ],
    init(rt, o, c, st) {
      const p = Object.assign({}, PRESETS[c.preset] || PRESETS.magic);
      for (const k of ['rate', 'burst', 'life', 'speed', 'size', 'radius']) if (+c[k]) p[k] = +c[k];
      if (+c.spread) p.spread = +c.spread; if (+c.gravity) p.gravity = +c.gravity; if (+c.sizeEnd >= 0 && c.sizeEnd !== undefined && c.sizeEnd !== -1) p.sizeEnd = +c.sizeEnd;
      if (c.color) p.color = c.color; if (c.colorEnd) p.colorEnd = c.colorEnd; if (c.opacity !== undefined && +c.opacity !== 1) p.opacity = +c.opacity;
      if (c.blend && c.blend !== 'preset') p.blend = c.blend; if (c.shape && c.shape !== 'preset') p.shape = c.shape; p.max = +c.max || 600; p.playing = c.playOnStart !== false;
      if (!p.playing) p.burst = 0;
      st.sys = new System(rt, p, o); ensure(rt).systems.push(st.sys);
    },
    dispose(rt, o, c, st) { if (st.sys) { st.sys.dispose(); const i = rt.k3.systems.indexOf(st.sys); if (i >= 0) rt.k3.systems.splice(i, 1); } }
  });

  /* ------------------------------------------------ ragdoll */
  K3.ragdoll = function (rt, o, push) {
    const THREE = T(), CANNON = Fizz.libs.CANNON; if (!o || o.destroyed || o.ragdolled || !rt.world) return false;
    o.ragdolled = true;
    const parts = []; o.node.updateMatrixWorld(true);
    const meshes = []; o.node.traverse(n => { if (n.isMesh) meshes.push(n); });
    if (!meshes.length) return false;
    for (const e of (o.kitEntries || [])) if (e.c.type === 'AIBrain' || e.c.type === 'Rig') e.st.off = true;
    if (o.body) { o.body.type = CANNON.Body.KINEMATIC; o.body.collisionResponse = false; }
    if (o.isPlayer && o.ctrl) o.ctrl.canMove = false;
    const dir = push || new THREE.Vector3((Math.random() - 0.5) * 2, 3, (Math.random() - 0.5) * 2);
    for (const m of meshes) {
      const box = new THREE.Box3().setFromObject(m); if (box.isEmpty()) continue;
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      if (size.length() < 0.02) continue;
      const wq = m.getWorldQuaternion(new THREE.Quaternion()), ws = m.getWorldScale(new THREE.Vector3());
      rt.scene.attach(m);
      const body = new CANNON.Body({ mass: Math.max(0.2, size.x * size.y * size.z * 8), linearDamping: 0.2, angularDamping: 0.3 });
      body.addShape(new CANNON.Box(new CANNON.Vec3(Math.max(0.03, size.x / 2), Math.max(0.03, size.y / 2), Math.max(0.03, size.z / 2))));
      body.position.set(c.x, c.y, c.z); body.velocity.set(dir.x * (0.6 + Math.random() * 0.8), dir.y * (0.6 + Math.random() * 0.6), dir.z * (0.6 + Math.random() * 0.8));
      body.angularVelocity.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      rt.world.addBody(body);
      const off = new THREE.Vector3().subVectors(m.getWorldPosition(new THREE.Vector3()), c);
      parts.push({ m, body, off, q0: wq, s: ws });
    }
    // loosely tie limbs to the body so it falls like one character
    const torso = parts.find(p => /body|torso|chest/i.test(p.m.parent ? p.m.name + (p.m.userData.name || '') : '')) || parts[0];
    for (const p of parts) if (p !== torso && torso) { const c = new CANNON.DistanceConstraint(p.body, torso.body, p.body.position.distanceTo(torso.body.position) * 1.05); rt.world.addConstraint(c); p.c = c; }
    const rd = { parts, dispose() { for (const p of parts) { if (rt.world) { rt.world.removeBody(p.body); if (p.c) rt.world.removeConstraint(p.c); } } } };
    ensure(rt).ragdolls.push(rd);
    return true;
  };
  function updateRagdolls(rt) {
    const THREE = T();
    for (const rd of rt.k3.ragdolls) for (const p of rd.parts) {
      const b = p.body, q = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
      p.m.quaternion.copy(q.clone().multiply(p.q0));
      p.m.position.set(b.position.x, b.position.y, b.position.z).add(p.off.clone().applyQuaternion(q));
    }
  }

  /* ------------------------------------------------ endless world */
  function noise2(seed) {
    const perm = new Uint8Array(512); let s = seed >>> 0 || 1; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const grad = (h, x, y) => { const g = h & 3; return (g & 1 ? -x : x) + (g & 2 ? -y : y); };
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const n = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y); const u = fade(x), v = fade(y), a = perm[X] + Y, b = perm[X + 1] + Y; return (1 - v) * ((1 - u) * grad(perm[a], x, y) + u * grad(perm[b], x - 1, y)) + v * ((1 - u) * grad(perm[a + 1], x, y - 1) + u * grad(perm[b + 1], x - 1, y - 1)); };
    return (x, y, oct) => { let a = 0, f = 1, amp = 1, tot = 0; for (let i = 0; i < (oct || 4); i++) { a += n(x * f, y * f) * amp; tot += amp; f *= 2; amp *= 0.5; } return a / tot; };
  }
  const BIOMES = {
    meadow: { low: '#7ed957', high: '#4caf50', peak: '#e8f5e9', sand: '#f1e3a4', water: '#5cc8ff', tree: ['#2e7d32', '#43a047', '#66bb6a'], trunk: '#8d5524' },
    desert: { low: '#f1d27a', high: '#e0a85a', peak: '#c7804a', sand: '#f5e2a8', water: '#4fc3f7', tree: ['#7cb342', '#9ccc65'], trunk: '#6d4c41', cactus: true },
    snow: { low: '#e3f2fd', high: '#ffffff', peak: '#ffffff', sand: '#cfd8dc', water: '#81d4fa', tree: ['#1b5e20', '#2e7d32'], trunk: '#5d4037' },
    alien: { low: '#b38cff', high: '#7b2cbf', peak: '#5cc8ff', sand: '#ff7ab0', water: '#7ed957', tree: ['#ff4f5a', '#ffd166', '#5cc8ff'], trunk: '#3d2b56' },
    autumn: { low: '#c5a35a', high: '#9c7a3c', peak: '#efe6d2', sand: '#e6d39a', water: '#4fa3c7', tree: ['#e76f51', '#f4a261', '#e9c46a'], trunk: '#6d4c41' },
    spooky: { low: '#3a4a3f', high: '#2b2d31', peak: '#6d6875', sand: '#4b3f35', water: '#1b263b', tree: ['#3d2b56', '#1b1b1b'], trunk: '#1b1b1b' },
    jungle: { low: '#3f9b3a', high: '#2a6e2a', peak: '#6f8a5a', sand: '#d9c98a', water: '#2bb3a3', tree: ['#1f7a2b', '#2f9e3a', '#5fbf3f'], trunk: '#5d4037' },
    volcano: { low: '#4a3b36', high: '#2b2220', peak: '#ff5a1f', sand: '#3a2a26', water: '#ff4a00', tree: ['#3b3b3b', '#5a4a3a'], trunk: '#1b1b1b' },
    candy: { low: '#ffb3d9', high: '#ff7ab0', peak: '#ffffff', sand: '#fff1a8', water: '#9be7ff', tree: ['#ff4f5a', '#7ed957', '#ffd166', '#b38cff'], trunk: '#ffffff' }
  };
  K3.BIOMES = Object.keys(BIOMES);
  function landmark(kind, r) {
    if (kind === 'towers') { const h = 6 + r() * 8; return [[0, h / 2, 0, 2.4, h, 2.4], [0, h + 0.6, 0, 3.2, 1.2, 3.2], [0, h + 2.2, 0, 3.4, 2, 3.4, true]]; }
    if (kind === 'houses') { const w = 3 + r() * 2, d = 3 + r() * 2; return [[0, 1.3, 0, w, 2.6, d], [0, 3.4, 0, w * 1.1, 1.8, d * 1.1, true]]; }
    const out = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, h = 1 + r() * 3.5; out.push([Math.cos(a) * 4, h / 2, Math.sin(a) * 4, 0.9, h, 0.9]); } out.push([0, 0.2, 0, 7, 0.4, 7]); return out;
  }
  class World {
    constructor(rt, o, c) {
      this.rt = rt; this.o = o; this.c = c; this.chunks = new Map(); this.noise = noise2(+c.seed || 1); this.size = clamp(+c.chunkSize || 32, 8, 96); this.res = clamp(Math.round(this.size / 2), 8, 48);
      this.b = BIOMES[c.biome] || BIOMES.meadow; this.mixList = [c.biome || 'meadow'].concat(String(c.mix || '').split(',').map(x => x.trim().toLowerCase()).filter(x => BIOMES[x] && x !== c.biome)); this.group = new (T().Group)(); rt.scene.add(this.group); this.coins = []; this.t = 0;
      const THREE = T();
      this.leafGeo = new THREE.IcosahedronGeometry(1, 0); this.trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 1, 6); this.rockGeo = new THREE.DodecahedronGeometry(0.6, 0); this.coinGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16).rotateX(Math.PI / 2);
      this.mats = { ground: new THREE.MeshToonMaterial({ vertexColors: true }), leaf: this.b.tree.map(cl => new THREE.MeshToonMaterial({ color: cl })), trunk: new THREE.MeshToonMaterial({ color: this.b.trunk }), rock: new THREE.MeshToonMaterial({ color: '#9aa0a6' }), coin: new THREE.MeshToonMaterial({ color: '#ffd166', emissive: '#7a5a00' }), water: new THREE.MeshStandardMaterial({ color: this.b.water, transparent: true, opacity: 0.75, roughness: 0.2 }) };
      if (+c.water > -999 && c.showWater !== false) { this.water = new THREE.Mesh(new THREE.PlaneGeometry(this.size * 14, this.size * 14).rotateX(-Math.PI / 2), this.mats.water); this.water.position.y = +c.water || 0; this.group.add(this.water); }
    }
    height(x, z) {
      const c = this.c, s = 1 / Math.max(4, +c.scale || 40), H = +c.height || 8; const n = this.noise(x * s, z * s, 5); const m = this.noise(x * s * 0.25 + 100, z * s * 0.25 + 100, 2);
      switch (c.shape) {
        case 'flat': return 0;
        case 'plains': return n * H * 0.3;
        case 'mountains': { const r = 1 - Math.abs(this.noise(x * s * 0.6 + 50, z * s * 0.6 + 50, 5) * 2 - 1); return Math.pow(r, 2) * H * 3.2 + n * H * 0.4 - H * 0.3; }
        case 'islands': return (this.noise(x * s * 0.7, z * s * 0.7, 5) - 0.42) * H * 2.4;
        case 'canyons': { const t = this.noise(x * s * 0.8 + 9, z * s * 0.8 + 9, 4); return t > 0.48 ? H * 1.6 + n * H * 0.15 : n * H * 0.25; }
        case 'terraces': { const v = n * H * (1 + m) * 1.4; const st = Math.max(1, H / 4); return Math.floor(v / st) * st + Math.max(0, (v % st) - st * 0.85) * 6; }
        default: return n * H * (1 + m);
      }
    }
    biomeAt(x, z) { if (this.mixList.length < 2) return this.b; const s = 1 / Math.max(4, +this.c.scale || 40) * 0.12; const v = this.noise(x * s + 300, z * s + 300, 2); return BIOMES[this.mixList[Math.min(this.mixList.length - 1, Math.floor(v * this.mixList.length * 1.1))]] || this.b; }
    color(y, x, z) { const b = x === undefined ? this.b : this.biomeAt(x, z), w = +this.c.water || 0, THREE = T(); if (y < w + 0.6) return new THREE.Color(b.sand); const t = clamp((y - w) / Math.max(1, (+this.c.height || 8) * 1.2), 0, 1); return t > 0.85 ? new THREE.Color(b.peak) : new THREE.Color(b.low).lerp(new THREE.Color(b.high), t); }
    build(cx, cz) {
      const THREE = T(), CANNON = Fizz.libs.CANNON, S = this.size, R = this.res, key = cx + ',' + cz;
      const geo = new THREE.PlaneGeometry(S, S, R, R); geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + cx * S, z = pos.getZ(i) + cz * S, y = this.height(x, z); pos.setY(i, y); const col = this.color(y, x, z); cols[i * 3] = col.r; cols[i * 3 + 1] = col.g; cols[i * 3 + 2] = col.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.mats.ground); mesh.position.set(cx * S, 0, cz * S); mesh.receiveShadow = true; this.group.add(mesh);
      const data = []; for (let i = 0; i <= R; i++) { data.push([]); for (let j = 0; j <= R; j++) data[i].push(this.height(cx * S - S / 2 + i * S / R, cz * S + S / 2 - j * S / R)); }
      const hf = new CANNON.Heightfield(data, { elementSize: S / R }); const body = new CANNON.Body({ mass: 0 }); body.addShape(hf); body.position.set(cx * S - S / 2, 0, cz * S + S / 2); body.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.rt.world.addBody(body);
      // scatter
      let s = (cx * 73856093 ^ cz * 19349663 ^ (+this.c.seed || 1)) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      const trees = Math.round(clamp(+this.c.trees || 0, 0, 1) * 40), rocks = Math.round(clamp(+this.c.rocks || 0, 0, 1) * 20), coinN = Math.round(clamp(+this.c.coins || 0, 0, 1) * 8);
      const w = +this.c.water || 0, bodies = [body], extra = [];
      const pick = n => { const out = []; for (let i = 0; i < n; i++) { const x = cx * S + (r() - 0.5) * S, z = cz * S + (r() - 0.5) * S, y = this.height(x, z); if (y > w + 0.5) out.push([x, y, z, r()]); } return out; };
      const tl = pick(trees);
      if (tl.length) {
        const trunk = new THREE.InstancedMesh(this.trunkGeo, this.mats.trunk, tl.length), leafSets = this.mats.leaf.map(m => new THREE.InstancedMesh(this.leafGeo, m, tl.length)); const counts = leafSets.map(() => 0);
        const M = new THREE.Matrix4();
        tl.forEach(([x, y, z, k], i) => { const h = 1.6 + k * 2.2; M.compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)); trunk.setMatrixAt(i, M); const li = Math.floor(k * leafSets.length) % leafSets.length; const ls = 1 + k * 1.3; M.compose(new THREE.Vector3(x, y + h + ls * 0.6, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k * 6, 0)), new THREE.Vector3(ls, ls * (this.b.cactus ? 1.6 : 1.1), ls)); leafSets[li].setMatrixAt(counts[li]++, M); const tb = new CANNON.Body({ mass: 0 }); tb.addShape(new CANNON.Cylinder(0.3, 0.3, h, 6)); tb.position.set(x, y + h / 2, z); this.rt.world.addBody(tb); bodies.push(tb); });
        leafSets.forEach((m, i) => { m.count = counts[i]; this.group.add(m); extra.push(m); }); this.group.add(trunk); extra.push(trunk);
      }
      const rl = pick(rocks);
      if (rl.length) { const rk = new THREE.InstancedMesh(this.rockGeo, this.mats.rock, rl.length), M = new THREE.Matrix4(); rl.forEach(([x, y, z, k], i) => { const sc = 0.5 + k * 1.4; M.compose(new THREE.Vector3(x, y + sc * 0.3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(k, k * 3, 0)), new THREE.Vector3(sc, sc * 0.8, sc)); rk.setMatrixAt(i, M); }); this.group.add(rk); extra.push(rk); }
      const coins = pick(coinN).map(([x, y, z]) => { const m = new THREE.Mesh(this.coinGeo, this.mats.coin); m.position.set(x, y + 1, z); this.group.add(m); extra.push(m); return m; });
      // landmarks: a few simple buildings now and then
      const lm = this.c.landmarks || 'none'; const lr = r();
      if (lm !== 'none' && lr < 0.22) { const kinds = lm === 'all' ? ['towers', 'ruins', 'houses'] : [lm]; const kind = kinds[Math.floor(r() * kinds.length)]; const x = cx * S + (r() - 0.5) * S * 0.6, z = cz * S + (r() - 0.5) * S * 0.6, y = this.height(x, z);
        if (y > w + 0.6) { const parts = landmark(kind, r); const M = new THREE.MeshToonMaterial({ color: kind === 'houses' ? '#e9d8a6' : '#a59d94' }), roof = new THREE.MeshToonMaterial({ color: '#b5452e' });
          for (const [px, py, pz, sx, sy, sz, isRoof] of parts) { const g = isRoof ? new THREE.ConeGeometry(Math.max(sx, sz) * 0.75, sy, 4).rotateY(Math.PI / 4) : new THREE.BoxGeometry(sx, sy, sz); const mm = new THREE.Mesh(g, isRoof ? roof : M); mm.position.set(x + px, y + py, z + pz); mm.castShadow = true; mm.receiveShadow = true; this.group.add(mm); extra.push(mm);
            if (!isRoof) { const bb = new CANNON.Body({ mass: 0 }); bb.addShape(new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2))); bb.position.set(x + px, y + py, z + pz); this.rt.world.addBody(bb); bodies.push(bb); } } } }
      // your own objects
      const spawned = [];
      for (const it of this.c.scatter || []) { if (!it || !it.object) continue; const n = Math.round(clamp(+it.density || 0, 0, 1) * 10 + (r() < ((+it.density || 0) * 10) % 1 ? 1 : 0)); for (const [x, y, z] of pick(n)) { try { const o2 = this.rt.spawn(it.object, new L.Vec(x, y + 0.6, z)); if (o2) spawned.push(o2); } catch (e) { /* missing object */ } } }
      this.chunks.set(key, { mesh, bodies, extra, coins, spawned });
    }
    drop(key) { const ch = this.chunks.get(key); if (!ch) return; this.group.remove(ch.mesh); ch.mesh.geometry.dispose(); for (const b of ch.bodies) this.rt.world.removeBody(b); for (const m of ch.extra) this.group.remove(m); for (const o2 of ch.spawned || []) if (!o2.destroyed && !o2.isPlayer) this.rt.destroyObj(o2); this.chunks.delete(key); }
    update(dt) {
      const rt = this.rt, THREE = T(); this.t += dt;
      const focus = rt.player ? rt.posOf(rt.player) : { x: 0, z: 0 };
      const cx = Math.round(focus.x / this.size), cz = Math.round(focus.z / this.size), v = clamp(+this.c.view || 3, 1, 6);
      let built = 0;
      for (let r = 0; r <= v && built < 2; r++) for (let i = -r; i <= r && built < 2; i++) for (let j = -r; j <= r && built < 2; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = (cx + i) + ',' + (cz + j); if (!this.chunks.has(k)) { this.build(cx + i, cz + j); built++; } }
      for (const k of [...this.chunks.keys()]) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - cx) > v + 1 || Math.abs(b - cz) > v + 1) this.drop(k); }
      if (this.water) this.water.position.set(cx * this.size, +this.c.water || 0, cz * this.size);
      for (const ch of this.chunks.values()) for (let i = ch.coins.length - 1; i >= 0; i--) { const m = ch.coins[i]; m.rotation.y += dt * 3; if (rt.player && m.visible && m.position.distanceTo(new THREE.Vector3(focus.x, focus.y, focus.z)) < 1.4) { m.visible = false; K.addMoney(rt, 1); try { Fizz.Audio.play('coin'); } catch (e) { /* */ } rt.vm.broadcast('coin'); } }
    }
    dispose() { for (const k of [...this.chunks.keys()]) this.drop(k); if (this.group.parent) this.group.parent.remove(this.group); }
  }
  K.def('InfiniteWorld', {
    label: 'Endless World', cat: 'World', icon: '🌍', color: '#7ed957', desc: 'Makes land forever in every direction as you walk: hills, water, trees, rocks and coins. Change the seed for a new world.',
    defaults: { seed: 7, biome: 'meadow', height: 8, scale: 40, water: 0, trees: 0.5, rocks: 0.3, coins: 0.3, chunkSize: 32, view: 3, shape: 'hills', mix: '', landmarks: 'none', scatter: [], spawnOnLand: true },
    fields: [{ k: 'seed', label: 'Seed', type: 'number' }, { k: 'biome', label: 'Biome', type: 'select', options: Object.keys(BIOMES) }, { k: 'shape', label: 'Land shape', type: 'select', options: () => [['hills', 'Rolling hills'], ['mountains', 'Mountains'], ['plains', 'Plains'], ['islands', 'Islands'], ['canyons', 'Canyons'], ['terraces', 'Terraces (steps)'], ['flat', 'Flat']] }, { k: 'mix', label: 'Mix in biomes', type: 'text', hint: 'Like: desert, snow. The world changes biome as you travel.' }, { k: 'landmarks', label: 'Landmarks', type: 'select', options: () => [['none', 'None'], ['towers', 'Towers'], ['ruins', 'Ruins'], ['houses', 'Little houses'], ['all', 'All of them']] }, { k: 'scatter', label: 'Also scatter your objects', type: 'list', item: { object: '', density: 0.2 }, itemFields: [{ k: 'object', label: 'Object or prefab name', type: 'object' }, { k: 'density', label: 'How many (0-1)', type: 'number' }] }, { k: 'spawnOnLand', label: 'Start on dry land', type: 'bool' }, { k: 'height', label: 'Hill height', type: 'number' }, { k: 'scale', label: 'Hill width', type: 'number' }, { k: 'water', label: 'Water level', type: 'number' }, { k: 'trees', label: 'Trees (0-1)', type: 'number' }, { k: 'rocks', label: 'Rocks (0-1)', type: 'number' }, { k: 'coins', label: 'Coins (0-1)', type: 'number' }, { k: 'chunkSize', label: 'Chunk size', type: 'number' }, { k: 'view', label: 'View distance', type: 'number' }],
    init(rt, o, c, st) { st.w = new World(rt, o, c); ensure(rt).worlds.push(st.w); st.w.update(0); st.w.update(0); st.w.update(0); if (rt.player) { let p = rt.posOf(rt.player); const wl = +c.water || 0;
      if (c.spawnOnLand !== false && st.w.height(p.x, p.z) < wl + 0.8) { let best = null; for (let r = 4; r < 400 && !best; r += 4) for (let a = 0; a < 16 && !best; a++) { const x = p.x + Math.cos(a / 16 * Math.PI * 2) * r, z = p.z + Math.sin(a / 16 * Math.PI * 2) * r; if (st.w.height(x, z) > wl + 1.2) best = [x, z]; } if (best) { p = new L.Vec(best[0], p.y, best[1]); for (let i = 0; i < 4; i++) st.w.update(0); } }
      const y = st.w.height(p.x, p.z); rt.setWorldPos(rt.player, new L.Vec(p.x, Math.max(p.y, y + 2), p.z)); } },
    dispose(rt, o, c, st) { if (st.w) st.w.dispose(); }
  });
  function updateWorlds(rt, dt) { for (const w of rt.k3.worlds) w.update(dt); }
  K3.heightAt = (rt, x, z) => { const w = rt.k3 && rt.k3.worlds[0]; return w ? w.height(x, z) : 0; };

  /* ------------------------------------------------ UI layouts (made in the UI editor) */
  function buildLayouts(rt) {
    const list = (rt.project.ui && rt.project.ui.layouts) || []; if (!list.length) return;
    const root = el('div', 'fz3-ui'); rt.kit.ui.appendChild(root); rt.k3.ui = root;
    for (const lay of list) {
      if (lay.scene && lay.scene !== 'all' && lay.scene !== rt.sceneId) continue;
      const box = el('div', ''); box.style.cssText = 'position:absolute;inset:0;pointer-events:none'; box.dataset.layout = lay.name; if (lay.hidden) box.style.display = 'none';
      for (const e of lay.elements || []) box.appendChild(makeEl(rt, e));
      root.appendChild(box); rt.k3.layouts.set(L.toText(lay.name).toLowerCase(), box);
    }
  }
  function asset(rt, id) { const a = (rt.project.assets || []).find(x => x.id === id || x.name === id); return a ? (Fizz.Assets.url ? Fizz.Assets.url(a) : a.data) : ''; }
  function fill(rt, text) { return String(text || '').replace(/\{([A-Za-z_][\w]*)\}/g, (m, n) => { const v = rt.vm.globals.get(n) !== undefined ? rt.vm.globals.get(n) : n === 'money' ? K.money(rt) : undefined; return v === undefined ? '0' : L.toText(v); }); }
  function makeEl(rt, e) {
    const d = el(e.type === 'button' ? 'button' : 'div', e.type === 'text' ? 't' : e.type === 'button' ? 'b' : e.type === 'bar' ? 'bar' : '');
    const s = d.style; s.left = e.x + '%'; s.top = e.y + '%'; s.width = e.w + '%'; s.height = e.h + '%';
    s.color = e.color || '#fff'; s.fontSize = (e.size || 18) + 'px'; s.textAlign = e.align || 'center'; s.borderRadius = (e.radius || 0) + 'px'; if (e.font) { K3.loadFont(e.font); s.fontFamily = `'${e.font}'`; }
    if (e.bg && e.type !== 'bar') s.background = e.bg; if (e.border) s.border = `3px solid ${e.border}`;
    s.display = 'flex'; s.alignItems = 'center'; s.justifyContent = e.align === 'left' ? 'flex-start' : e.align === 'right' ? 'flex-end' : 'center'; s.padding = '0 8px'; if (e.shadow) s.textShadow = '0 3px 0 rgba(0,0,0,.45)';
    if (e.type === 'image') { s.background = `center/contain no-repeat url("${asset(rt, e.image)}")`; s.pointerEvents = 'none'; }
    if (e.type === 'bar') { s.background = e.bg || 'rgba(0,0,0,.45)'; s.padding = '0'; const i = el('i'); i.style.background = e.color || '#7ed957'; d.appendChild(i); d._bar = i; }
    if (e.type === 'text' || e.type === 'button') d.textContent = fill(rt, e.text);
    if (e.type === 'panel') s.pointerEvents = 'none';
    d._e = e; d.dataset.name = e.name || '';
    if (e.type === 'button') {
      d.addEventListener('pointerdown', ev => ev.stopPropagation());
      d.addEventListener('click', ev => { ev.stopPropagation(); const a = e.action || 'message', v = e.value || e.text; try { Fizz.Audio.play('click'); } catch (x) { /* */ }
        if (a === 'message') rt.vm.broadcast(v); else if (a === 'scene') rt.requestLoad(v); else if (a === 'pause') K3.pause(rt, true); else if (a === 'restart') rt.requestRestart(); else if (a === 'hide') { const box = d.parentElement; if (box) box.style.display = 'none'; } else if (a === 'url' && /^https?:\/\//.test(v)) window.open(v, '_blank'); else if (a === 'fullscreen') { const t = rt.container; if (t.requestFullscreen) t.requestFullscreen().catch(() => {}); } });
    }
    return d;
  }
  function updateLayouts(rt, dt) {
    const k = rt.k3; if (!k.ui) return; k.uiT = (k.uiT || 0) + dt; if (k.uiT < 0.15) return; k.uiT = 0;
    for (const d of k.ui.querySelectorAll('.t,.b,.bar')) { const e = d._e; if (!e) continue; if (e.type === 'bar') { const v = +rt.vm.globals.get(e.var) || (e.var === 'money' ? K.money(rt) : 0), mx = +e.max || 100; d._bar.style.width = clamp(v / mx * 100, 0, 100) + '%'; } else if (e.text && e.text.includes('{') && !d._custom) d.textContent = fill(rt, e.text); }
  }

  /* ------------------------------------------------ Chaos Monkeys button (studio, full screen and test tabs) */
  function setupChaosButton(rt) {
    const b = el('button', 'fz3-pbtn', '🐒'); b.style.right = (window.FizzStudio && !rt.opts.exported ? 106 : 106) + 'px'; b.title = 'Chaos Monkeys: let test bots loose';
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => {
      e.stopPropagation(); if (document.pointerLockElement) document.exitPointerLock();
      const k = rt.k3;
      if ((k.bots && k.bots.some(x => !x.o.destroyed)) || k.pilot || k.chaosLog) { if (k.chaosPanel) { k.chaosPanel.remove(); k.chaosPanel = null; } else chaosPanel(rt); return; }
      const old = rt.kit.ui.querySelector('.fz3-chaospick'); if (old) { old.remove(); return; }
      const m = el('div', 'fz3-chaos fz3-chaospick'); m.addEventListener('pointerdown', ev => ev.stopPropagation()); m.addEventListener('click', ev => ev.stopPropagation());
      m.appendChild(el('h4', '', '🐒 Chaos Monkeys'));
      m.appendChild(el('div', '', 'Let test bots loose in your game. They run around, open doors, grab items and press E on things, and report anything that breaks.'));
      const row = el('div'); row.style.marginTop = '8px';
      { const nb = el('button', '', '🐒 Just the Test Monkey'); nb.title = 'No crowd: one Test Monkey that tries to beat (or lose) your game, or follows your orders'; nb.style.background = '#5a3dff'; nb.addEventListener('click', () => { m.remove(); K3.chaos(rt, 0); }); row.appendChild(nb); }
      for (const n of [10, 25, 50]) { const nb = el('button', '', n + ' bots'); nb.addEventListener('click', () => { m.remove(); K3.chaos(rt, n); }); row.appendChild(nb); }
      const cancel = el('button', '', 'Cancel'); cancel.style.background = '#555'; cancel.addEventListener('click', () => m.remove()); row.appendChild(cancel);
      m.appendChild(row); rt.kit.ui.appendChild(m);
    });
    rt.kit.ui.appendChild(b);
  }

  /* ------------------------------------------------ live tweak (inside the studio only) */
  function setupTweak(rt) {
    const b = el('button', 'fz3-pbtn', '🎛'); b.style.right = '58px'; b.title = 'Live tweak: click an object in the game to change it while playing';
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => { e.stopPropagation(); rt.k3.tweakOn = !rt.k3.tweakOn; b.style.background = rt.k3.tweakOn ? '#ff4f5a' : ''; if (document.pointerLockElement) document.exitPointerLock(); if (!rt.k3.tweakOn && rt.k3.tweakEl) { rt.k3.tweakEl.remove(); rt.k3.tweakEl = null; } else K.toast(rt, 'Live tweak: click any object in the game'); });
    rt.kit.ui.appendChild(b);
    rt.canvas.addEventListener('click', e => {
      if (!rt.k3 || !rt.k3.tweakOn) return;
      const THREE = T(), r = rt.canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), rt.camera);
      const hits = ray.intersectObjects(rt.scene.children, true);
      for (const h of hits) { let n = h.object; while (n && !n.userData.rto) n = n.parent; const o = n && n.userData.rto; if (o && !o.isPlayer) { tweakPanel(rt, o); return; } if (o && o.isPlayer && hits.length === 1) { tweakPanel(rt, o); return; } }
    });
  }
  function tweakPanel(rt, o) {
    if (rt.k3.tweakEl) rt.k3.tweakEl.remove();
    const p = el('div', 'fz3-tweak'); p.addEventListener('pointerdown', e => e.stopPropagation()); p.addEventListener('click', e => e.stopPropagation());
    p.appendChild(el('h4', '', '🎛 ' + o.name));
    const n = o.node;
    const slider = (label, get, set, min, max, step) => { const l = el('label'); const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = get(); const v = el('span', '', (+get()).toFixed(2)); i.addEventListener('input', () => { set(+i.value); v.textContent = (+i.value).toFixed(2); }); l.append(el('span', '', label), i, v); p.appendChild(l); };
    const P = rt.posOf(o);
    for (const ax of ['x', 'y', 'z']) slider('Pos ' + ax, () => rt.posOf(o)[ax], v => { const q = rt.posOf(o); q[ax] = v; rt.setWorldPos(o, new L.Vec(q.x, q.y, q.z)); }, P[ax] - 20, P[ax] + 20, 0.05);
    slider('Turn', () => n.rotation.y / D2R, v => { n.rotation.y = v * D2R; if (rt.syncBodyRotation) rt.syncBodyRotation(o); }, -180, 180, 1);
    const s0 = n.scale.x; slider('Size', () => n.scale.x, v => { n.scale.setScalar(v); }, Math.max(0.05, s0 / 4), s0 * 4, 0.01);
    let mesh = null; n.traverse(m => { if (!mesh && m.isMesh && m.material && m.material.color) mesh = m; });
    if (mesh) { const l = el('label'); const c = document.createElement('input'); c.type = 'color'; c.value = '#' + mesh.material.color.getHexString(); c.addEventListener('input', () => { const mats = []; n.traverse(m => { if (m.isMesh && m.material && m.material.color && !mats.includes(m.material)) mats.push(m.material); }); if (mats[0]) mats[0].color.set(c.value); }); l.append(el('span', '', 'Color'), c, el('span')); p.appendChild(l); }
    let light = null; n.traverse(m => { if (!light && m.isLight) light = m; }); if (light) slider('Light', () => light.intensity, v => { light.intensity = v; }, 0, Math.max(5, light.intensity * 4), 0.05);
    if (o.isPlayer && o.pc) { slider('Speed', () => +o.pc.speed || 5, v => { o.pc.speed = v; }, 0.5, 20, 0.1); slider('Jump', () => +o.pc.jump || 6, v => { o.pc.jump = v; }, 0, 25, 0.1); }
    const row = el('div'); row.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap';
    const keep = el('button', 'fz3-btn', '💾 Keep these changes'); keep.style.cssText = 'font-size:12px;padding:6px 10px;margin:0';
    keep.addEventListener('click', () => { try { const ed = window.FizzStudio && window.FizzStudio.ed; const d = ed && ed.byId(o.id); if (!d) return K.toast(rt, 'Only objects from the scene can be kept.'); const q = rt.posOf(o); const parentWorld = n.parent; d.transform.position = [+q.x.toFixed(3), +q.y.toFixed(3), +q.z.toFixed(3)]; d.transform.rotation[1] = +(n.rotation.y / D2R).toFixed(1); d.transform.scale = [+n.scale.x.toFixed(3), +n.scale.y.toFixed(3), +n.scale.z.toFixed(3)]; if (mesh) { const mr = d.components.find(c => c.type === 'MeshRenderer'); if (mr) mr.color = '#' + mesh.material.color.getHexString(); } ed.commit && ed.commit(); K.toast(rt, 'Kept! These changes stay after you stop.'); void parentWorld; } catch (e) { K.toast(rt, 'Could not keep: ' + e.message); } });
    const close = el('button', 'fz3-btn ghost', 'Close'); close.style.cssText = 'font-size:12px;padding:6px 10px;margin:0;width:auto'; close.addEventListener('click', () => { p.remove(); rt.k3.tweakEl = null; });
    row.append(keep, close); p.appendChild(row);
    p.appendChild(el('div', '', 'Changes go away when you stop, unless you press Keep.')).style.cssText = 'opacity:.7;font-size:11.5px;margin-top:6px';
    rt.kit.ui.appendChild(p); rt.k3.tweakEl = p;
  }

  /* ------------------------------------------------ Chaos Monkeys */
  K3.chaos = function (rt, count) {
    const THREE = T(); count = count === 0 ? 0 : clamp(+count || 50, 1, 100);
    const k = rt.k3; if (!k || !Fizz.Maker) return;
    for (const b of k.bots) if (!b.o.destroyed) rt.destroyObj(b.o);
    k.bots = []; k.chaosLog = []; k.chaosStats = { actions: 0, jumps: 0, doors: 0, items: 0, stuck: 0, errors: 0, falls: 0, t: 0 }; k.visited = new Set();
    const box = new THREE.Box3(); for (const o of rt.objects) if (o.node && !o.isPlayer) box.expandByObject(o.node);
    if (box.isEmpty()) box.set(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 4, 20));
    box.min.x = Math.max(box.min.x, -150); box.max.x = Math.min(box.max.x, 150); box.min.z = Math.max(box.min.z, -150); box.max.z = Math.min(box.max.z, 150);
    k.chaosBox = box;
    const spawnAt = rt.player ? rt.posOf(rt.player) : new L.Vec(0, 2, 0);
    for (let i = 0; i < count; i++) {
      const p = K3.monkeyLook(1000 + i * 7919);
      const list = Fizz.Maker.objects(p, { name: 'Monkey ' + (i + 1), tag: 'Bot' });
      const a = i / count * Math.PI * 2, r = 2 + (i % 5) * 1.2;
      const made = rt.instantiate(list, new L.Vec(spawnAt.x + Math.cos(a) * r, spawnAt.y + 1, spawnAt.z + Math.sin(a) * r), false);
      const o = made && made[0]; if (!o) continue;
      const col = '#' + new THREE.Color().setHSL(i / count, 0.8, 0.6).getHexString();
      k.bots.push({ o, id: i + 1, col, st: {}, target: null, t: Math.random() * 2, last: null, still: 0, did: 0, role: ROLES[i % ROLES.length] });
    }
    const errs = []; const onErr = e => { k.chaosStats.errors++; errs.push(String(e.message || e)); log(rt, '❌ Error: ' + String(e.message || e).slice(0, 80)); };
    window.addEventListener('error', onErr); k.chaosOff = () => window.removeEventListener('error', onErr);
    const origLog = rt.log; if (origLog && !rt._chaosWrapped) { rt._chaosWrapped = true; rt.log = function (m) { if (m && (m.kind === 'error' || m.type === 'error')) { k.chaosStats.errors++; log(rt, '❌ ' + (m.text || m.message || 'script error')); } return origLog.apply(this, arguments); }; }
    chaosPanel(rt);
    if (k.bots.length) log(rt, `🐒 ${k.bots.length} Chaos Monkeys let loose! Jobs: explorers, finishers, breakers and button-tappers.`); else log(rt, '🐒 Ready. Send the Test Monkey in, drive a monkey, or type an order.');
    return k.bots.length;
  };
  K3.log = (rt, t) => log(rt, t);
  function log(rt, t) { const k = rt.k3; if (!k.chaosLog) return; const s = Math.floor((k.chaosStats ? k.chaosStats.t : 0)); k.chaosLog.push(`[${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}] ${t}`); if (k.chaosLog.length > 300) k.chaosLog.shift(); k.logDirty = true; }
  function chaosPanel(rt) {
    const k = rt.k3; if (k.chaosPanel) k.chaosPanel.remove();
    const p = el('div', 'fz3-chaos'); p.addEventListener('pointerdown', e => e.stopPropagation()); p.addEventListener('click', e => e.stopPropagation());
    const head = el('h4', '', '🐒 Chaos Monkeys');
    const x = el('button', '', '✕'); x.title = 'Close this window (the bots keep going; press 🐒 to open it again)';
    Object.assign(x.style, { float: 'right', background: '#444', padding: '2px 9px', margin: '0' });
    x.addEventListener('click', () => { p.remove(); k.chaosPanel = null; });
    head.prepend(x); p.appendChild(head);
    const cv = document.createElement('canvas'); cv.width = 260; cv.height = 180; p.appendChild(cv);
    const stats = el('div', 'st'); p.appendChild(stats);
    const ctl = el('div'); const follow = el('button', '', '🎥 Watch next monkey'), stop = el('button', '', '⏹ Stop all'), copy = el('button', '', '📋 Copy report');
    follow.addEventListener('click', () => { const live = k.bots.filter(b => !b.o.destroyed); if (!live.length) return; const i = k.follow ? (live.indexOf(k.follow) + 1) % (live.length + 1) : 0; k.follow = i < live.length ? live[i] : null; follow.textContent = k.follow ? `🎥 Watching Monkey ${k.follow.id} (next)` : '🎥 Watch next monkey'; });
    stop.addEventListener('click', () => { K3.pilot(rt, null); K3.drive(rt, null); for (const b of k.bots) if (!b.o.destroyed) rt.destroyObj(b.o); k.bots = []; k.follow = null; if (k.chaosOff) k.chaosOff(); k.chaosOff = null; p.remove(); k.chaosPanel = null; k.chaosLog = null; k.pilot = null; /* forget the old run, so the 🐒 button offers new monkeys again */ });
    copy.addEventListener('click', () => { const s = k.chaosStats; const txt = `Chaos Monkeys report\nBots: ${k.bots.length}\nTime: ${Math.round(s.t)} s\nActions: ${s.actions}\nDoors used: ${s.doors}\nItems grabbed: ${s.items}\nJumps: ${s.jumps}\nFell out of the world: ${s.falls}\nGot stuck: ${s.stuck}\nErrors: ${s.errors}\nExplored: ${k.visited.size} areas\n\n` + k.chaosLog.join('\n'); try { navigator.clipboard.writeText(txt); K.toast(rt, 'Report copied'); } catch (e) { /* */ } });
    ctl.append(follow, stop, copy); p.appendChild(ctl);
    const pil = el('div'); const pst = el('div', 'pst'); Object.assign(pst.style, { font: '700 12px Nunito,sans-serif', color: '#ffd166', margin: '4px 2px', minHeight: '15px' });
    const pb = (t, tip, fn) => { const b = el('button', '', t); b.title = tip; b.style.background = '#5a3dff'; b.addEventListener('click', fn); pil.appendChild(b); };
    pb('🏁 Monkey: beat it', 'Sends the Test Monkey in to win: it dodges danger, runs from enemies, jumps gaps, grabs items, opens doors, taps buttons and heads for the exit', () => K3.pilot(rt, 'win'));
    pb('💀 Monkey: lose', 'The Test Monkey runs into enemies, hazards and off edges, to check that losing works', () => K3.pilot(rt, 'lose'));
    pb('🧭 Monkey: explore', 'The Test Monkey walks everywhere it can reach', () => K3.pilot(rt, 'explore'));
    pb('👁 Spectate', 'Watch the Test Monkey play with your own camera: chase cam, drone (drag to turn), top-down, side, or cinematic. Starts the monkey if it isn\'t playing yet.', () => { if (!K3.spectate) return; if (k.spec) { K3.spectate(rt, null); return; } if (!k.pilot) K3.pilot(rt, 'win'); K3.spectate(rt, 'chase'); });
    pb('🎮 Drive a monkey', 'Control a monkey yourself with WASD, Space, Shift and E. Your own player waits where it is.', () => { if (k.drive) { K3.drive(rt, null); return; } const live = k.bots.filter(b => !b.o.destroyed); if (!live.length) { const n = K3.chaos(rt, 1); void n; } const pick = (k.follow && !k.follow.o.destroyed) ? k.follow : k.bots.filter(b => !b.o.destroyed)[0]; if (pick) K3.drive(rt, pick); });
    if (K3.goals) for (const g of K3.goals(rt)) pb('🎯 ' + g, 'Your own monkey goal, from a  when monkey "' + g + '"  block in your code', () => K3.runGoal(rt, g));
    p.appendChild(pil); p.appendChild(pst);
    const ord = el('div'); Object.assign(ord.style, { display: 'flex', gap: '4px', marginTop: '4px' });
    const who = document.createElement('select'); for (const [v, t] of [['test', 'Test Monkey'], ['all', 'All monkeys'], ['watched', 'Watched monkey']]) { const op = document.createElement('option'); op.value = v; op.textContent = t; who.appendChild(op); }
    const inp = document.createElement('input'); inp.placeholder = 'Tell it: go to Door, pick up Key, tap Button, jump, follow me, stop…';
    for (const e2 of [who, inp]) Object.assign(e2.style, { background: '#241b2b', color: '#fff', border: '1px solid #4a3a55', borderRadius: '8px', padding: '4px 6px', font: '600 12px Nunito,sans-serif', minWidth: 0 });
    inp.style.flex = '1';
    const send = () => { const t = inp.value.trim(); if (!t) return; const w = who.value === 'watched' ? (k.follow ? 'bot ' + k.follow.id : 'all') : who.value; log(rt, '🗣 You: ' + t + (w === 'test' ? ' (to the Test Monkey)' : ` (to ${w.replace('bot', 'monkey')})`)); const r = K3.order(rt, t, w); if (r) log(rt, r); inp.value = ''; };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(); });
    inp.addEventListener('keyup', e => e.stopPropagation());
    ord.append(who, inp); p.appendChild(ord);
    k.pilotEl = pst;
    const lg = el('div', 'log'); p.appendChild(lg);
    rt.kit.ui.appendChild(p); k.chaosPanel = p; k.chaosCv = cv; k.chaosStatsEl = stats; k.chaosLogEl = lg;
  }
  const origPose = K.cameraPose;
  K.cameraPose = function (rt, dt) {
    const k = rt.k3; if (k && k.follow && !k.follow.o.destroyed) { const THREE = T(), b = k.follow.o.node.getWorldPosition(new THREE.Vector3()); const pos = b.clone().add(new THREE.Vector3(0, 3.2, 5.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), k.follow.o.node.rotation.y)); const m = new THREE.Matrix4().lookAt(pos, b.clone().add(new THREE.Vector3(0, 1, 0)), new THREE.Vector3(0, 1, 0)); return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m), fov: 60, key: 'chaos' + k.follow.id, blend: 0.15, blendBack: 0.3 }; }
    return origPose(rt, dt);
  };
  const ROLES = ['explorer', 'finisher', 'breaker', 'presser'];
  const SKIP_USE = new Set(['Elevator', 'Vehicle', 'Seat', 'ChessBoard', 'HidingSpot']);
  const GOAL_RX = /\b(goal|exit|finish|flag|win|escape|portal|trophy|end ?zone|victory)\b/i, HAZ_RX = /\b(lava|spikes?|enemy|monster|hazard|kill|death|acid|saw|trap|zombie|ghost|void)\b/i;
  function tagsOf(o) { const d = o.data || {}; return [d.tag, ...(d.tags || [])].filter(Boolean).join(' '); }
  function visibleObj(o) { return o && !o.destroyed && o.node && o.node.visible !== false && o.visibleFlag !== false; }
  /** What's in the world that a tester might care about. Cached for half a second. */
  K3.world = rt => world(rt);
  function world(rt) {
    const k = rt.k3; if (k.worldCache && rt.time - k.worldCache.t < 0.5) return k.worldCache;
    const bots = new Set((k.bots || []).map(b => b.o));
    const W = { t: rt.time, doors: [], items: [], inter: [], goals: [], hazards: [], triggers: [], chasers: [], clicks: [] };
    for (const e of rt.kit.entries) { if (!visibleObj(e.o) || bots.has(e.o)) continue; const ty = e.c.type; if (ty === 'Door') W.doors.push(e); else if (ty === 'Item') W.items.push(e); else if (e.spec.interact && !SKIP_USE.has(ty)) W.inter.push(e); if (/^(Damage|Hazard|Enemy|Chaser|AIBrain|Patrol|Killzone)$/.test(ty)) { W.hazards.push(e.o); if (/^(Enemy|Chaser|AIBrain)$/.test(ty)) W.chasers.push(e.o); } }
    for (const o of rt.objects) { if (!visibleObj(o) || o.isPlayer || bots.has(o)) continue; const n = (o.name || '') + ' ' + tagsOf(o); if (GOAL_RX.test(n)) W.goals.push(o); if (HAZ_RX.test(n) && !W.hazards.includes(o)) W.hazards.push(o); if ((o.data.components || []).some(c => c.type === 'Collider' && c.isTrigger)) W.triggers.push(o); if (clickable(rt, o)) W.clicks.push(o); }
    if (K3.dangers) { try { const D = K3.dangers(rt); for (const o of D.all) if (!W.hazards.includes(o)) W.hazards.push(o); for (const o of D.chasers) if (!W.chasers.includes(o)) W.chasers.push(o); } catch (e) { /* keep going */ } }
    k.worldCache = W; return W;
  }
  function clickable(rt, o) { for (const c of o.data.components || []) { if (c.type !== 'Script') continue; const sc = (rt.project.scripts || []).find(x => x.id === c.script); if (sc && /^\s*when\s+(am\s+)?(clicked|tapped|click|tap)\b/m.test(sc.code)) return true; } return false; }
  function areaBox(rt) { const k = rt.k3; if (k.chaosBox) return k.chaosBox; const THREE = T(); const box = new THREE.Box3(); for (const o of rt.objects) if (o.node && !o.isPlayer) box.expandByObject(o.node); if (box.isEmpty()) box.set(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 4, 20)); for (const a of ['x', 'z']) { box.min[a] = Math.max(box.min[a], -150); box.max[a] = Math.min(box.max[a], 150); } return (k.chaosBox = box); }
  function edgePoint(rt, p) { const bx = areaBox(rt), side = Math.floor(Math.random() * 4), r = Math.random(); const x = side === 0 ? bx.min.x - 4 : side === 1 ? bx.max.x + 4 : bx.min.x + r * (bx.max.x - bx.min.x), z = side === 2 ? bx.min.z - 4 : side === 3 ? bx.max.z + 4 : bx.min.z + r * (bx.max.z - bx.min.z); return new L.Vec(x, p.y, z); }
  function unvisited(rt, p) { const k = rt.k3, bx = areaBox(rt); k.visited = k.visited || new Set(); let best = null; for (let i = 0; i < 10; i++) { const x = bx.min.x + Math.random() * (bx.max.x - bx.min.x), z = bx.min.z + Math.random() * (bx.max.z - bx.min.z); best = new L.Vec(x, p.y, z); if (!k.visited.has(Math.round(x / 4) + ',' + Math.round(z / 4))) break; } return best; }
  function findNamed(rt, name, from) {
    const n = String(name || '').trim().toLowerCase().replace(/^the\s+/, ''); if (!n) return null;
    const bots = new Set((rt.k3.bots || []).map(b => b.o)); const pool = rt.objects.filter(o => visibleObj(o) && !o.isPlayer && !bots.has(o));
    const tiers = [o => (o.name || '').toLowerCase() === n, o => (o.name || '').toLowerCase().startsWith(n), o => (o.name || '').toLowerCase().includes(n), o => tagsOf(o).toLowerCase().includes(n)];
    for (const f of tiers) { const hits = pool.filter(f); if (hits.length) { if (!from) return hits[0]; let best = hits[0], bd = Infinity; for (const o of hits) { const q = rt.posOf(o); const d = Math.hypot(q.x - from.x, q.z - from.z); if (d < bd) { bd = d; best = o; } } return best; } }
    return null;
  }
  function sizeOf(o) { if (!o || !o.node) return 1; const THREE = T(); const b = new THREE.Box3().setFromObject(o.node); if (b.isEmpty()) return 1; const v = b.getSize(new THREE.Vector3()); return Math.max(v.x, v.z); }
  function useObj(rt, o) {
    const ents = (o.kitEntries || []).filter(e => e.spec.interact && !SKIP_USE.has(e.c.type) && (!e.spec.canInteract || e.spec.canInteract(e)));
    // press E like a player does: the part's own action AND the object's  when interact  script
    if (!ents.length) { const any = (o.kitEntries || []).find(e => e.spec.scriptOnly || e.c.type === 'Interactable'); if (any && K.doInteract) { K.doInteract(rt, any); return any.c.type; } const hasScript = o.data && (o.data.components || []).some(c => c.type === 'Script'); if (hasScript) { rt.fireObj(o, 'interact', {}); return 'script'; } return false; }
    const e = ents[0]; if (K.doInteract) K.doInteract(rt, e); else { e.spec.interact(rt, e.o, e.c, e.st); rt.fireObj(o, 'interact', {}); } return e.c.type;
  }
  /** Press through dialogues, popups and choices so the autopilot isn't stuck behind them. */
  function pressUI(rt, mode) {
    const k = rt.kit, m = k.modals && k.modals[k.modals.length - 1]; if (!m || !m.el) return false;
    const P = rt.k3 && rt.k3.pilot, k3 = rt.k3 || {};
    const fill = t => String(t).replace(/\{(\w+)\}/g, (x, n) => { const g = rt.vm.globals; return g.has(n) ? L.toText(g.get(n)) : x; });
    const ownCode = k3.typeNext != null, code = ownCode ? String(k3.typeNext) : P && P.code ? fill(P.code) : null;
    if ((mode === 'win' || mode === 'order') && code && m.onKey && !(P && P.codeTyped)) { if (P) P.codeTyped = true; k3.typeNext = null; const inp0 = m.el.querySelector('input'); if (inp0) { inp0.value = code; inp0.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } else { for (const ch of code) m.onKey(ch.toLowerCase()); m.onKey('enter'); } log(rt, `🔢 Test Monkey typed ${code}${ownCode ? '' : ' (it read the code from the game)'}`); return true; }
    const btns = [...m.el.querySelectorAll('button')].filter(b => b.offsetParent !== null && !b.disabled);
    if (k3.chooseNext != null) { const want = String(k3.chooseNext).toLowerCase(), b = btns.find(x => (x.textContent || '').toLowerCase().includes(want)); if (b) { k3.chooseNext = null; b.click(); log(rt, `💬 Test Monkey picked "${(b.textContent || '').trim().slice(0, 40)}"`); return true; } }
    if (btns.length) { const b = mode === 'win' ? btns[0] : btns[Math.floor(Math.random() * btns.length)]; b.click(); log(rt, `💬 Autopilot picked "${(b.textContent || '').trim().slice(0, 40)}"`); return true; }
    const inp = m.el.querySelector('input'); if (inp) { inp.value = mode === 'win' ? '1234' : 'banana'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }
    if (m.onKey) m.onKey('space'); return true;
  }
  /* ---------- monkeys look like monkeys */
  K3.monkeyLook = function (seed) {
    const R = (n => () => { n = (n * 16807) % 2147483647; return n / 2147483647; })((seed % 2147483646) + 1), pick = a => a[Math.floor(R() * a.length)];
    const p = Fizz.Maker.random(seed, { species: 'animal', style: 'cartoon' });
    return Object.assign(p, { skin: pick(['#8b5a2b', '#a0522d', '#6f4e37', '#c68642', '#7b4a24']), ears: 'round', tail: 'long', nose: 'button', mouth: pick(['grin', 'smile', 'open', 'smirk']), hair: 'bald', horns: 'none', wings: 'none', spikes: 'none', tentacles: 0, extraArms: 0, antenna: false, eyeCount: '2', pattern: 'none', top: pick(['tshirt', 'hoodie', 'tank', 'none']), topColor: pick(['#ff4f5a', '#ffd166', '#5cc8ff', '#7ed957', '#b38cff', '#ff8c42']) });
  };
  /* ---------- the Test Monkey: it takes the player's place, so the game's rules count what it does */
  function costumeOn(rt) {
    const k = rt.k3, pl = rt.player; if (!pl || k.costume) return;
    const list = Fizz.Maker.objects(K3.monkeyLook(4242), { name: '🐒 Test Monkey', tag: 'TestMonkey' });
    const made = rt.instantiate(list, rt.posOf(pl), false); const m = made && made[0]; if (!m) return;
    if (m.body && m.bodyInWorld !== false) { try { rt.world.removeBody(m.body); } catch (e) { /* */ } m.bodyInWorld = false; }
    for (const x of made) if (x.body && x.bodyInWorld !== false) { try { rt.world.removeBody(x.body); } catch (e) { /* */ } x.bodyInWorld = false; }
    const hidden = []; pl.node.traverse(n => { if (n.isMesh && n.visible) { n.visible = false; hidden.push(n); } });
    k.costume = { o: m, hidden };
    rt.testRun = true;
  }
  function costumeOff(rt) {
    const k = rt.k3, C = k.costume; if (!C) return;
    for (const n of C.hidden) n.visible = true;
    if (!C.o.destroyed) rt.destroyObj(C.o);
    k.costume = null; rt.testRun = false;
  }
  function costumeFollow(rt, moving, running) {
    const C = rt.k3.costume, pl = rt.player; if (!C || C.o.destroyed || !pl) return;
    const p = rt.posOf(pl), h = pl.ctrl ? pl.ctrl.height / 2 : 1;
    C.o.node.position.set(p.x, p.y - h, p.z); C.o.node.rotation.set(0, pl.node.rotation.y, 0, 'YXZ');
    const want = moving ? (running ? 'run' : 'walk') : 'idle'; if (C.anim !== want && K.setAnim) { C.anim = want; try { K.setAnim(rt, C.o, want); } catch (e) { /* */ } }
  }
  /** Send the Test Monkey: 'win', 'lose', 'explore', or 'order' with {goal, target}. null stops it. */
  K3.pilot = function (rt, mode, order) {
    const k = rt.k3; if (!k) return;
    if (!mode) { if (k.pilot) log(rt, '🛑 The Test Monkey stopped. Your player is back.'); k.pilot = null; rt.autoMove = null; costumeOff(rt); return; }
    if (!rt.player) { log(rt, '⚠️ There is no player in this scene for the Test Monkey to stand in for.'); return; }
    if (k.drive) K3.drive(rt, null);
    if (!k.chaosLog) { k.bots = k.bots || []; k.chaosLog = []; k.chaosStats = { actions: 0, jumps: 0, doors: 0, items: 0, stuck: 0, errors: 0, falls: 0, t: 0 }; k.visited = new Set(); areaBox(rt); }
    if (!k.chaosPanel) chaosPanel(rt);
    const fresh = !k.pilot;
    costumeOn(rt);
    k.pilot = { mode, order: order || null, target: null, goal: null, st: {}, tried: new Map(), t: 0, still: 0, last: null, startT: fresh || !k.pilot ? rt.time : k.pilot.startT, uiT: 0, stuckN: 0, flee: 0, jumps: 0, dodges: 0 };
    if (fresh) log(rt, '🐒 The Test Monkey takes your player\'s place (the game only counts the player), so nothing it does is saved: no scores, no best times.');
    log(rt, { win: '🏁 Test Monkey: trying to BEAT the game…', lose: '💀 Test Monkey: trying to LOSE…', explore: '🧭 Test Monkey: exploring…', order: '🫡 Test Monkey: on it!' }[mode] || '🐒 Test Monkey on');
    if (!rt._pilotWrapped) { rt._pilotWrapped = true; const orig = rt.endGame.bind(rt); rt.endGame = function (won, text) { const P = rt.k3 && rt.k3.pilot; if (P && !P.reported) { P.reported = true; const secs = Math.round(rt.time - P.startT); log(rt, `${won ? '🏆 Test Monkey WON' : '☠️ Test Monkey LOST'} after ${secs} s${text ? ': "' + text + '"' : ''}${P.mode === 'lose' && !won ? ' ✔ losing works' : ''}${P.mode === 'win' && won ? ' ✔ the game can be beaten' : ''} · dodged ${P.dodges} dangers, ${P.jumps} jumps`); rt.autoMove = null; text = '🐒 Test Monkey: ' + (text || (won ? 'won!' : 'lost')); } return orig(won, text); }; }
  };
  /* ---------- drive a monkey yourself */
  K3.drive = function (rt, bot) {
    const k = rt.k3; if (!k) return;
    if (!bot) { if (k.drive) log(rt, `🎮 You let go of Monkey ${k.drive.id}.`); k.drive = null; k.follow = null; return; }
    if (k.pilot) K3.pilot(rt, null);
    k.drive = bot; k.follow = bot; bot.order = null; bot.target = null;
    log(rt, `🎮 You're driving Monkey ${bot.id}: WASD to move, Space to jump, Shift to run, E to use things. Press 🎮 again to stop.`);
    if (!rt._driveWrapped) { rt._driveWrapped = true; const ib = rt.inputBlocked; rt.inputBlocked = () => !!(rt.k3 && rt.k3.drive) || (ib ? ib() : false); }
  };
  function groundBelow(rt, x, y, z, depth, skip) {
    const C = rt.CANNON, res = new C.RaycastResult();
    rt.world.raycastClosest(new C.Vec3(x, y, z), new C.Vec3(x, y - depth, z), { collisionFilterMask: ~2, skipBackfaces: true }, res);
    if (!res.hasHit || (skip && res.body === skip)) return null;
    const rto = res.body.rto; if (rto && HAZ_RX.test((rto.name || '') + ' ' + tagsOf(rto))) return { y: res.hitPointWorld.y, hazard: true, o: rto };
    return { y: res.hitPointWorld.y, hazard: false, o: rto };
  }
  function updateDrive(rt, dt) {
    const k = rt.k3, b = k.drive; if (!b) return; if (b.o.destroyed) { K3.drive(rt, null); return; }
    const o = b.o, keys = rt.keys; let ix = 0, iz = 0;
    if (keys.has('w') || keys.has('up')) iz += 1; if (keys.has('s') || keys.has('down')) iz -= 1; if (keys.has('d') || keys.has('right')) ix += 1; if (keys.has('a') || keys.has('left')) ix -= 1;
    const yaw = o.node.rotation.y; const THREE = T(); const f = new THREE.Vector3(); rt.camera.getWorldDirection(f); f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    let mx = f.x * iz - f.z * ix, mz = f.z * iz + f.x * ix; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const sp = keys.has('shift') ? 7 : 4;
    K.agentVel(rt, o, mx * sp, mz * sp, dt, 12);
    const p = rt.posOf(o);
    if (rt.pressedNow.has('space') && o.body && Math.abs(o.body.velocity.y) < 1.5 && groundBelow(rt, p.x, new (T().Box3)().setFromObject(o.node).min.y + 0.15, p.z, 0.5, o.body)) { o.body.velocity.y = 7.5; k.chaosStats.jumps++; }
    if (rt.pressedNow.has('e')) { const W = world(rt); let best = null, bd = 2.6; for (const e of W.inter.concat(W.doors, W.items)) { const q = rt.posOf(e.o); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = e.o; } } if (best) { try { useObj(rt, best); log(rt, `👆 You (as Monkey ${b.id}) used "${best.name}"`); } catch (e) { log(rt, `❌ "${best.name}" broke: ${e.message}`); } } }
    if (K.setAnim) { const want = ml > 0.05 ? (sp > 5 ? 'run' : 'walk') : 'idle'; if (b.anim !== want) { b.anim = want; try { K.setAnim(rt, o, want); } catch (e) { /* */ } } }
    void yaw;
  }
  function pilotPick(rt, P, p) {
    const W = world(rt), now = rt.time, fresh = o => !P.tried.has(o) || now - P.tried.get(o) > 25;
    const nearest = (list, f) => { let best = null, bd = Infinity; for (const it of list) { const o = it.o || it; if (!fresh(o) || (f && !f(o))) continue; const q = rt.posOf(o); const d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 2; if (d < bd) { bd = d; best = o; } } return best; };
    if (P.mode === 'order') { const O = P.order; return O ? { o: O.target, goal: O.goal } : null; }
    if (P.mode === 'lose' && K3.planPick) { try { const pp = K3.planPick(rt, P, p, 'lose'); if (pp) return pp; } catch (e) { console.warn('monkey plan', e); } }
    if (P.mode === 'lose') { const h = nearest(W.hazards); if (h) return { o: h, goal: 'hazard' }; return { o: edgePoint(rt, p), goal: 'edge' }; }
    if (P.mode === 'explore') return { o: unvisited(rt, p), goal: 'walk' };
    let o;
    if (P.mode === 'win' && K3.planPick) { try { const pp = K3.planPick(rt, P, p, 'win'); if (pp) return pp; } catch (e) { console.warn('monkey plan', e); if (!P.planErr) { P.planErr = true; log(rt, '⚠️ Test Monkey brain error: ' + (e && e.message) + ' (tell Claude!)'); } } }
    if ((o = nearest(W.items))) return { o, goal: 'item' };
    if ((o = nearest(W.doors, d => { const e = K.entry(d, 'Door'); return !e || !e.st || e.st.target !== 1; }))) return { o, goal: 'door' };
    if ((o = nearest(W.inter))) return { o, goal: 'use' };
    if ((o = nearest(W.clicks))) return { o, goal: 'tap' };
    if ((o = nearest(W.goals))) return { o, goal: 'goal' };
    if ((o = nearest(W.triggers))) return { o, goal: 'trigger' };
    return { o: unvisited(rt, p), goal: 'walk' };
  }
  function updatePilot(rt, dt) {
    const k = rt.k3, P = k.pilot; if (!P) return;
    const pl = rt.player; if (!pl || pl.destroyed || rt.ended) { rt.autoMove = null; return; }
    // 🧠 think first: make the whole plan before moving
    if ((P.mode === 'win' || P.mode === 'lose') && !P.thought) { P.thought = true; P.thinkUntil = rt.time + 1.5; if (K3.think) try { K3.think(rt, P); } catch (e) { /* keep going */ } }
    if (P.thinkUntil && rt.time < P.thinkUntil) { rt.autoMove = { x: 0, z: 0 }; return; }
    const c = pl.ctrl; const p = rt.posOf(pl); const feet = p.y - (c ? c.height / 2 : 1);
    costumeFollow(rt, !!(rt.autoMove && (rt.autoMove.x || rt.autoMove.z)), !!(rt.autoMove && rt.autoMove.run));
    if (rt.inputBlocked && rt.inputBlocked()) { rt.autoMove = null; P.uiT -= dt; if (P.uiT <= 0) { P.uiT = 0.8; if (rt.kit.modal > 0) pressUI(rt, P.mode); } return; }
    P.t -= dt;
    if (P.order && P.order.goal === 'jump') { rt.autoMove = { x: 0, z: 0, jump: true }; log(rt, '🦘 Test Monkey jumped!'); K3.pilot(rt, null); return; }
    if (!P.target || (L.isObj(P.target) && !visibleObj(P.target)) || P.t <= 0) {
      if (P.target && L.isObj(P.target) && P.t <= 0) { P.tried.set(P.target, rt.time); log(rt, `🤷 Couldn't reach "${P.target.name}", trying something else`); }
      const pk = pilotPick(rt, P, p); if (!pk || !pk.o) { log(rt, '✅ Done!'); K3.pilot(rt, null); return; }
      P.target = pk.o; P.goal = pk.goal; P.t = P.goal === 'walk' || P.goal === 'edge' ? 10 : P.goal === 'plate' ? 95 : pk.step ? 40 : 25; P.st = {}; P.code = pk.code || null; P.codeTyped = false; P.step = pk.step || null; P.pk = null;
      if (L.isObj(P.target)) log(rt, `🧭 Test Monkey → ${{ item: 'grab', door: 'open', use: 'use', tap: 'tap', hazard: 'run into' }[P.goal] || 'go to'} "${P.target.name}"`);
    }
    const tgt = P.target; const tp = L.isObj(tgt) ? rt.posOf(tgt) : tgt;
    const touchGoal = P.goal === 'hazard' || P.goal === 'edge' || P.goal === 'trigger' || P.goal === 'goal';
    const stopAt = P.goal === 'plate' ? -1 : touchGoal ? 0.15 : Math.max(1.9, sizeOf(tgt) / 2 + 0.9);
    if (P.goal === 'plate' && K3.plateMove) { const pr = K3.plateMove(rt, P, p, feet, tp, pl.ctrl); if (pr === 'done' || pr === 'fail') { (P.tried.set(tgt, rt.time), K3.noteTry && K3.noteTry(rt, tgt, P)); if (pr === 'done' && P.step && K3.markDone) K3.markDone(rt, P.step); P.target = null; P.plateSt = null; return; } P.plateR = pr; } else P.plateR = null;
    const dist = Math.hypot(tp.x - p.x, tp.z - p.z);
    // not getting any closer for 12 s (and not busy escaping or climbing)? give up on it for now
    const d3 = dist + Math.abs(tp.y - p.y);
    if (P.bestTgt !== tgt) { P.bestTgt = tgt; P.bestD = d3; P.bestT = rt.time; }
    else if (d3 < P.bestD - 0.8) { P.bestD = d3; P.bestT = rt.time; }
    else if (rt.time - P.bestT > 12 && P.mode !== 'order' && !(P.pk && P.pk.box) && P.goal !== 'plate') { P.t = 0; P.bestTgt = null; }
    // close enough to press E but can't get any closer (a safe, a counter in the way)? press it from here
    const closeStuck = !touchGoal && P.goal !== 'plate' && dist < 2.8 && P.bestTgt === tgt && rt.time - P.bestT > 2.5;
    if ((dist < stopAt || closeStuck) && Math.abs(tp.y - p.y) < 2.5) {
      rt.autoMove = { x: 0, z: 0 };
      if (L.isObj(tgt)) {
        (P.tried.set(tgt, rt.time), K3.noteTry && K3.noteTry(rt, tgt, P)); if (P.step && K3.markDone) K3.markDone(rt, P.step);
        if (P.goal === 'item' || P.goal === 'door' || P.goal === 'use') { try { const r = useObj(rt, tgt); if (r) { log(rt, `👆 Test Monkey used "${tgt.name}"`); if (P.goal === 'door') k.chaosStats.doors++; if (P.goal === 'item') k.chaosStats.items++; } } catch (e) { k.chaosStats.errors++; log(rt, `❌ "${tgt.name}" broke when used: ${e.message}`); } }
        if (P.goal === 'tap') { try { rt.fireObj(tgt, 'clicked', { other: null }); log(rt, `👆 Test Monkey tapped "${tgt.name}"`); } catch (e) { log(rt, `❌ "${tgt.name}" broke when tapped: ${e.message}`); } }
        if (P.goal === 'goal') log(rt, `🏁 Test Monkey reached "${tgt.name}"`);
      }
      P.target = null;
      if (P.mode === 'order') { log(rt, '✅ Done!'); K3.pilot(rt, null); }
      return;
    }
    // path around walls
    P.st.pathT = (P.st.pathT || 0) - dt;
    const pkr = P.plateR ? P.plateR : P.mode !== 'lose' && K3.parkour ? K3.parkour(rt, P, p, feet, tp, c) : null, aim = pkr ? pkr.wp : tp;
    if (pkr && !P.st.pk) { P.st.pk = true; P.st.pathT = 0; }
    // don't start a climb with an enemy close by: come back to it later
    if (pkr && P.mode !== 'lose' && L.isObj(tgt) && tp.y > feet + 1.2 && c && c.grounded) { for (const h of world(rt).chasers) { if (h.destroyed) continue; const q = rt.posOf(h); const ae = K.entry(h, 'AIBrain'), chasing = !ae || !ae.st || !ae.st.state || /chase|attack|hunt|catch/i.test((ae.st.state.name || '') + (ae.st.state.action || '')); if (chasing && Math.hypot(q.x - p.x, q.z - p.z) < 8 && Math.abs(q.y - p.y) < 2) { (P.tried.set(tgt, rt.time), K3.noteTry && K3.noteTry(rt, tgt, P)); log(rt, `⏳ Too risky to climb up to "${tgt.name}" with "${h.name}" nearby: doing something else first`); P.target = null; P.pk = null; return; } } }
    // walking over to stairs/ladders: go around walls if the straight line is blocked
    if (pkr && pkr.near && pkr.walk) { try { const g = K.nav(rt, Math.abs(feet) < 1 ? undefined : Math.round(feet), true), a = g.nearestFree(g.idx(p.x, p.z)), b = g.idx(aim.x, aim.z); if (a >= 0 && b >= 0 && !g.line(a, b)) pkr.near = false; } catch (e) { /* no grid */ } }
    if (pkr && pkr.near) P.st.path = null; else if (!P.st.path || P.st.pathT <= 0) { try { P.st.path = K.nav(rt, Math.abs(feet) < 1 ? undefined : Math.round(feet), true).find(p, aim); } catch (e) { P.st.path = null; } P.st.pathT = 0.5; }
    // open unlocked doors on the way (the path goes through them)
    P.doorT = (P.doorT || 0) - dt;
    if (P.doorT <= 0 && K.doorSet) { P.doorT = 0.25; for (const e of world(rt).doors) { const ds = e.st || {}; if (ds.open || ds.locked || ds.target === 1) continue; const q = rt.posOf(e.o); if (Math.hypot(q.x - p.x, q.z - p.z) < 2.2 + sizeOf(e.o) / 2 && Math.abs(q.y - p.y) < 2.5) { try { K.doorSet(rt, e, true); log(rt, `🚪 Test Monkey opened "${e.o.name}"`); } catch (er) { /* door without anim */ } } } }
    if (!pkr && !P.st.path && dist > 3 && Math.abs(tp.y - p.y) < 1.5 && L.isObj(tgt) && P.mode !== 'order') { P.noPath = (P.noPath || 0) + dt; if (P.noPath > 2) { P.noPath = 0; log(rt, `🧱 No way to "${tgt.name}" yet (walls in the way): doing something else first, back later`); (P.tried.set(tgt, rt.time), K3.noteTry && K3.noteTry(rt, tgt, P)); P.target = null; return; } } else P.noPath = 0;
    let wp = aim; if (P.st.path && P.st.path.length) { while (P.st.path.length > 1 && Math.hypot(P.st.path[0].x - p.x, P.st.path[0].z - p.z) < 0.6) P.st.path.shift(); wp = P.st.path[0]; }
    let dx = wp.x - p.x, dz = wp.z - p.z; let d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    // hurry: a speedrunner sprints everywhere (it slows down for parkour, edges and the last step)
    let jump = false, run = P.mode === 'explore' ? dist > 9 : true, speed = 1;
    // 🏃 is something really coming for us? then run to the best open spot (not into a wall)
    let esc = P.mode !== 'lose' && K3.escape ? K3.escape(rt, P, p, tp, dist, world(rt).chasers) : null;
    // stick with an escape spot for a moment (picking a new one every frame made it shake its head like crazy)
    if (esc && P.escKeep && rt.time - P.escKeep.t < 0.9 && Math.hypot(P.escKeep.x - p.x, P.escKeep.z - p.z) > 1.2 && P.escKeep.threat === esc.threat) esc = Object.assign({}, esc, { x: P.escKeep.x, z: P.escKeep.z });
    else if (esc) P.escKeep = { x: esc.x, z: esc.z, t: rt.time, threat: esc.threat };
    if (!esc) { P.escKeep = null; P.escDir = null; }
    if (esc) {
      let fx = esc.x - p.x, fz = esc.z - p.z; const fl = Math.hypot(fx, fz) || 1; dx = fx / fl; dz = fz / fl; run = true;
      // turn smoothly instead of snapping
      if (P.escDir) { const bx = P.escDir.x * 0.75 + dx * 0.25, bz = P.escDir.z * 0.75 + dz * 0.25, bl = Math.hypot(bx, bz); if (bl > 0.2) { dx = bx / bl; dz = bz / bl; } }
      P.escDir = { x: dx, z: dz };
      if (!P.fleeLog || rt.time - P.fleeLog > 4) { P.fleeLog = rt.time; P.dodges++; log(rt, `🏃 Test Monkey: "${esc.threat.name}" is after it (${esc.d.toFixed(1)} m), escaping`); }
      P.t += dt; // running away doesn't use up the time for this goal
    }
    // avoid danger: hazards push it away, enemies and chasers make it run
    // mid-parkour, high up, or about to grab the goal: don't let dodging push it off a ledge
    if (!esc && P.mode !== 'lose' && !(pkr && pkr.near) && !(dist < 3 && Math.abs(tp.y - p.y) < 2.5) && !(c && feet > 1.2 && (!P.pk || P.pk.route))) {
      const W = world(rt); let ax = 0, az = 0, threat = null;
      for (const h of W.hazards) { if (h === tgt) continue; const q = rt.posOf(h); const hx = p.x - q.x, hz = p.z - q.z; const hd = Math.hypot(hx, hz) - sizeOf(h) / 2; const R = W.chasers.includes(h) ? 3.5 : 3.2; if (hd < R && Math.abs(q.y - p.y) < 3) { const wgt = (R - Math.max(0, hd)) / R * (W.chasers.includes(h) ? 3 : 2); ax += hx / (Math.hypot(hx, hz) || 1) * wgt; az += hz / (Math.hypot(hx, hz) || 1) * wgt; if (W.chasers.includes(h) && hd < 6) threat = h; } }
      for (const b of k.bots) { if (b.role !== 'breaker' || b.o.destroyed) continue; const q = rt.posOf(b.o); const hx = p.x - q.x, hz = p.z - q.z, hd = Math.hypot(hx, hz); if (hd < 2.2) { ax += hx / (hd || 1) * 1.2; az += hz / (hd || 1) * 1.2; } }
      if (ax || az) { dx += ax; dz += az; d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; if (!P.avoiding) { P.avoiding = true; P.dodges++; } } else P.avoiding = false;
      if (threat) { run = true; if (!P.fleeLog || rt.time - P.fleeLog > 4) { P.fleeLog = rt.time; log(rt, `🏃 Test Monkey is running away from "${threat.name}"`); } }
    }
    // look ahead: gaps and hazards on the floor mean jump; edges mean slow down
    if (c && c.grounded && !(pkr && pkr.near)) {
      const ahead = (m) => groundBelow(rt, p.x + dx * m, feet + 0.6, p.z + dz * m, 4, pl.body);
      const g1 = ahead(0.9), g2 = ahead(2.2), g3 = ahead(3.5);
      const drop = g => !g || g.y < feet - 1.6;
      if (P.mode !== 'lose') {
        if ((drop(g1) || (g1 && g1.hazard)) && ((g2 && !g2.hazard && !drop(g2)) || (g3 && !g3.hazard && !drop(g3)))) { jump = true; run = true; }
        else if (drop(g1) && !(tp.y < feet - 1)) { speed = 0.35; if (!P.edgeLog || rt.time - P.edgeLog > 5) { P.edgeLog = rt.time; log(rt, '🧗 Test Monkey is being careful near an edge'); } }
        else if (g1 && g1.hazard) jump = true;
      }
    }
    if (P.last) { const moved = Math.hypot(p.x - P.last.x, p.z - P.last.z); P.still = moved < 0.6 * dt ? P.still + dt : Math.max(0, P.still - dt); if (P.still > 0.5) { jump = true; P.still = 0; P.stuckN++; if (P.stuckN > 6) { P.t = 0; P.stuckN = 0; } } }
    // something chasing nearby? sprint (unless it's mid-parkour)
    if (pkr && pkr.near && !esc) { if (pkr.jump) jump = true; run = !!pkr.run; if (pkr.slow) speed = 0.4; }
    else if (tp.y - feet > 1 && dist < 4) jump = true;
    if (dist < 2.2 && !touchGoal && !esc) run = false;
    if (jump && c && c.grounded) P.jumps++;
    P.last = { x: p.x, z: p.z };
    if (K3.crawl && !(pkr && pkr.near)) { try { K3.crawl(rt, P, p, feet, dx, dz); } catch (e) { /* no physics raycast */ } }
    if (pl.ctrl && pl.ctrl.crawling) { run = false; jump = false; }
    if (K3.gapJump && !(pkr && pkr.near) && P.mode !== 'lose') { try { const gj = K3.gapJump(rt, P, p, feet, dx, dz); if (gj) { run = false; jump = gj === 'jump'; speed = Math.max(speed, 1); } } catch (e) { /* no physics raycast */ } }
    rt.autoMove = { x: dx * speed, z: dz * speed, jump, run, climb: !!(pkr && pkr.climb) };
    if (c && (c.view === 'first' || c.view === 'third')) { const want = Math.atan2(-dx, -dz); let dd = want - c.yaw; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; const mx = (esc ? 2.6 : 5) * dt; c.yaw += Math.max(-mx, Math.min(mx, dd * Math.min(1, dt * 4))); }
    if (k.pilotEl) k.pilotEl.textContent = `🐒 ${{ win: 'Beating the game', lose: 'Trying to lose', explore: 'Exploring', order: 'Following orders' }[P.mode]} · ${L.isObj(tgt) ? P.goal + ' "' + tgt.name + '"' : P.goal} · ${dist.toFixed(1)} m${run ? ' · 🏃' : ''}${speed < 1 ? ' · careful' : ''} · ${Math.round(rt.time - P.startT)} s`;
  }
  /** Typed orders for the monkeys: "go to Door", "pick up Key", "use Lever", "jump", "follow me", "beat the game", "stop"… */
  K3.order = function (rt, text, who) {
    if (K3.goals) { const tt = String(text || '').trim().toLowerCase(), g = K3.goals(rt).find(x => x.toLowerCase() === tt) || K3.goals(rt).find(x => tt && (x.toLowerCase().includes(tt) || tt.includes(x.toLowerCase()))); if (g) { K3.runGoal(rt, g); return null; } }
    const k = rt.k3; let t = String(text || '').trim().replace(/[.!?]+$/, ''); who = !who || who === 'player' || who === 'me' ? 'test' : who;
    const mb = t.match(/^(?:(?:bot|monkey)\s*(\d+)|all (?:bots|monkeys)|bots|monkeys|everyone|test monkey|tester)\s*[,:]?\s+(.+)$/i);
    if (mb) { who = mb[1] ? 'bot ' + mb[1] : /^test/i.test(t) ? 'test' : 'all'; t = mb[2]; }
    const lc = t.toLowerCase();
    let goal = null, name = null;
    if (/^(stop|halt|freeze|cancel|stay)\b/.test(lc)) goal = 'stop';
    else if (/\b(beat|win|finish|complete)\b/.test(lc)) goal = 'win';
    else if (/\b(lose|die|fail)\b/.test(lc)) goal = 'lose';
    else if (/^(explore|wander|look around)/.test(lc)) goal = 'explore';
    else if (/^(follow me|come here|come to me|follow)/.test(lc)) goal = 'follow';
    else if (/^jump/.test(lc)) goal = 'jump';
    else { const m = lc.match(/^(go to|walk to|run to|move to|goto|touch|find|visit|pick up|grab|get|collect|take|use|press|open|click|tap|interact with|talk to|pull|flip|hit|attack|break|run into)\s+(.+)$/); if (m) { name = t.slice(m[1].length).trim(); goal = /^(pick up|grab|get|collect|take)$/.test(m[1]) ? 'item' : /^(use|press|open|interact with|talk to|pull|flip)$/.test(m[1]) ? 'use' : /^(click|tap)$/.test(m[1]) ? 'tap' : /^(hit|attack|break|run into)$/.test(m[1]) ? 'hazard' : 'goto'; } }
    if (!goal) return '🤔 I don\'t understand. Try: go to Door, pick up Key, use Lever, tap Button, jump, follow me, explore, beat the game, try to lose, stop.';
    if (who === 'drive') return k.drive ? '🎮 You are driving that monkey yourself! Pick another one, or stop driving first.' : '🎮 You are not driving a monkey. Press 🎮 Drive a monkey.';
    const bots = who === 'all' ? k.bots.filter(b => !b.o.destroyed && b !== k.drive) : /^bot /.test(who) ? k.bots.filter(b => b.id === +who.split(' ')[1] && !b.o.destroyed) : [];
    if (who !== 'test' && !bots.length) return '⚠️ There are no monkeys like that. Let some loose first, or send the order to the Test Monkey.';
    let target = null;
    if (name) { const from = who === 'test' ? (rt.player ? rt.posOf(rt.player) : null) : rt.posOf(bots[0].o); target = findNamed(rt, name, from); if (!target) return `🔍 I can't find anything called "${name}".`; }
    if (who === 'test') {
      if (goal === 'stop') { K3.pilot(rt, null); return null; }
      if (goal === 'win' || goal === 'lose' || goal === 'explore') { K3.pilot(rt, goal); return null; }
      if (goal === 'follow') return '🙂 The Test Monkey is standing in for your player. Send "follow me" to the other monkeys instead.';
      K3.pilot(rt, 'order', { goal: goal === 'goto' ? 'goal' : goal, target }); return null;
    }
    for (const b of bots) {
      if (goal === 'stop') { b.order = { goal: 'follow', target: b.o }; b.target = null; continue; }
      if (goal === 'jump') { if (b.o.body) b.o.body.velocity.y = 7; continue; }
      if (goal === 'win') { b.role = 'finisher'; b.order = null; b.target = null; continue; }
      if (goal === 'lose') { b.role = 'breaker'; b.order = null; b.target = null; continue; }
      if (goal === 'explore') { b.role = 'explorer'; b.order = null; b.target = null; continue; }
      b.order = { goal: goal === 'follow' ? 'follow' : goal === 'goto' ? 'goto' : goal === 'hazard' ? 'hazard' : goal === 'item' ? 'item' : goal === 'tap' ? 'tap' : 'use', target: goal === 'follow' ? 'player' : target }; b.target = null; b.t = 0;
    }
    return `🫡 ${bots.length === 1 ? 'Monkey ' + bots[0].id : bots.length + ' monkeys'}: ${goal === 'stop' ? 'stopping' : goal}${target ? ' "' + target.name + '"' : ''}`;
  };
  function updateBots(rt, dt) {
    const k = rt.k3; updatePilot(rt, dt); updateDrive(rt, dt); if (!k.chaosStats) return;
    const THREE = T(), s = k.chaosStats; s.t += dt;
    const W = world(rt), doors = W.doors, items = W.items, inter = W.inter;
    for (const b of k.bots) {
      const o = b.o; if (o.destroyed || b === k.drive) continue;
      const p = rt.posOf(o); b.t -= dt;
      if (p.y < -30) { s.falls++; log(rt, `🕳️ Monkey ${b.id} fell out of the world at (${Math.round(p.x)}, ${Math.round(p.z)})`); rt.setWorldPos(o, new L.Vec(k.chaosBox.getCenter(new THREE.Vector3()).x, k.chaosBox.max.y + 3, k.chaosBox.getCenter(new THREE.Vector3()).z)); continue; }
      k.visited.add(Math.round(p.x / 4) + ',' + Math.round(p.z / 4));
      if (b.t <= 0 && (!b.target || !b.order || b.goal !== 'follow')) {
        b.t = 2 + Math.random() * 4; s.actions++;
        const pick = a => a[Math.floor(Math.random() * a.length)], near = a => { let best = null, bd = Infinity; for (const e of a) { const o2 = e.o || e; const q = rt.posOf(o2); const d = Math.hypot(q.x - p.x, q.z - p.z) * (0.6 + Math.random() * 0.8); if (d < bd) { bd = d; best = o2; } } return best; };
        const roll = Math.random(); b.goal = 'walk'; b.target = null; b.done = false;
        if (b.order) { b.target = b.order.target === 'player' ? rt.player : b.order.target; b.goal = b.order.goal; b.t = 30; }
        else if (b.role === 'finisher') { if (items.length && roll < 0.6) { b.target = near(items); b.goal = 'item'; } else if (doors.length && roll < 0.8) { b.target = near(doors); b.goal = 'door'; } else if (W.goals.length) { b.target = near(W.goals); b.goal = 'goal'; } }
        else if (b.role === 'breaker') { if (W.hazards.length && roll < 0.45) { b.target = pick(W.hazards); b.goal = 'hazard'; } else if (rt.dynamics && rt.dynamics.length && roll < 0.75) { const d = pick(rt.dynamics); if (d && !d.isPlayer && !k.bots.some(x => x.o === d)) { b.target = d; b.goal = 'shove'; } } else { b.target = edgePoint(rt, p); b.goal = 'edge'; } }
        else if (b.role === 'presser') { const all = inter.concat(doors, W.triggers.map(o2 => ({ o: o2 })), W.clicks.map(o2 => ({ o: o2, tap: true }))); if (all.length && roll < 0.85) { const e = pick(all); b.target = e.o; b.goal = e.tap ? 'tap' : e.c && e.c.type === 'Door' ? 'door' : e.c ? 'use' : 'trigger'; } }
        if (!b.target) { b.target = unvisited(rt, p); b.goal = 'walk'; }
      }
      const tgt = b.target && b.target.destroyed ? null : b.target;
      if (!tgt) { b.target = null; b.t = Math.min(b.t, 0); continue; }
      const arrived = K.moveAgent(rt, o, b.st, tgt, 3.2 + (b.id % 3), { stopAt: b.goal === 'hazard' || b.goal === 'shove' || b.goal === 'trigger' ? 0.2 : b.goal === 'follow' ? 2.2 : 1.2 });
      if (b.role === 'breaker' && Math.random() < 0.02 && o.body) { o.body.velocity.y = 6; s.jumps++; }
      if (o.kitEntries) { const rig = K.entry(o, 'Rig'); if (rig && !o.ragdolled) K.setAnim(rt, o, arrived ? 'idle' : 'walk'); }
      if (Math.random() < 0.004 && o.body) { o.body.velocity.y = 6; s.jumps++; }
      if (arrived && b.goal !== 'walk' && !b.done) {
        b.done = true; b.t = Math.min(b.t, 0.8 + Math.random());
        const hands = !(k.pilot && k.pilot.mode !== 'lose');
        try {
          if (!hands && /^(door|item|use)$/.test(b.goal)) { if (b.lastChk !== tgt) log(rt, `👀 Monkey ${b.id} checked "${tgt.name}" (hands off while the Test Monkey plays)`); b.lastChk = tgt; throw 0; }
          if (b.goal === 'door') { const d = K.entry(tgt, 'Door'); if (d && d.spec.interact) { d.spec.interact(rt, d.o, d.c, d.st); s.doors++; log(rt, `🚪 Monkey ${b.id} used "${tgt.name}"`); } }
          else if (b.goal === 'item') { s.items++; log(rt, `🎒 Monkey ${b.id} reached item "${tgt.name}"`); }
          else if (b.goal === 'tap') { rt.fireObj(tgt, 'clicked', { other: null }); log(rt, `👆 Monkey ${b.id} tapped "${tgt.name}"`); }
          else if (b.goal === 'goal') { log(rt, `🏁 Monkey ${b.id} reached "${tgt.name}"`); }
          else if (b.goal === 'follow' || b.goal === 'goto') { if (b.goal === 'goto') { log(rt, `✅ Monkey ${b.id} got to "${tgt.name || 'the spot'}"`); b.order = null; } }
          else if (b.goal === 'use') { const it = tgt.kitEntries && tgt.kitEntries.find(e => e.spec.interact); if (it && it.c.type !== 'Elevator' && it.c.type !== 'Vehicle' && it.c.type !== 'Seat' && it.c.type !== 'ChessBoard' && it.c.type !== 'HidingSpot') { it.spec.interact(rt, it.o, it.c, it.st); log(rt, `👆 Monkey ${b.id} pressed E on "${tgt.name}"`); } }
        } catch (e) { if (e !== 0) { s.errors++; log(rt, `❌ Monkey ${b.id} broke "${tgt.name}": ${e.message}`); } }
        if (b.order && b.goal !== 'follow') b.order = null;
        if (b.goal !== 'follow') b.target = null;
      }
      if (b.last) { const moved = Math.hypot(p.x - b.last.x, p.z - b.last.z); b.still = moved < 0.01 && !arrived ? b.still + dt : 0; if (b.still > 6) { s.stuck++; log(rt, `🧱 Monkey ${b.id} got stuck near (${Math.round(p.x)}, ${Math.round(p.z)}), maybe a wall with no way around`); b.still = 0; b.target = null; } }
      b.last = { x: p.x, z: p.z };
    }
    k.drawT = (k.drawT || 0) + dt; if (k.drawT < 0.1 || !k.chaosCv) return; k.drawT = 0;
    const cv = k.chaosCv, g = cv.getContext('2d'), bx = k.chaosBox, CW = cv.width, CH = cv.height;
    const sx = x => (x - bx.min.x) / Math.max(1, bx.max.x - bx.min.x) * (CW - 16) + 8, sz = z => (z - bx.min.z) / Math.max(1, bx.max.z - bx.min.z) * (CH - 16) + 8;
    g.fillStyle = '#0a070c'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = 'rgba(255,255,255,0.07)'; for (const v of k.visited) { const [a, c] = v.split(',').map(Number); g.fillRect(sx(a * 4) - 2, sz(c * 4) - 2, 5, 5); }
    for (const e of doors) { const q = rt.posOf(e.o); g.fillStyle = '#ffd166'; g.fillRect(sx(q.x) - 2, sz(q.z) - 2, 4, 4); }
    for (const b of k.bots) { if (b.o.destroyed) continue; const q = rt.posOf(b.o); g.fillStyle = b.col; g.beginPath(); g.arc(sx(q.x), sz(q.z), b === k.follow ? 5 : 3, 0, 7); g.fill(); }
    if (rt.player) { const q = rt.posOf(rt.player); g.fillStyle = '#fff'; g.fillRect(sx(q.x) - 3, sz(q.z) - 3, 6, 6); }
    k.chaosStatsEl.innerHTML = '';
    for (const [a, v] of [['⏱ Time', Math.round(s.t) + ' s'], ['🤖 Bots', k.bots.filter(b => !b.o.destroyed).length], ['⚡ Actions', s.actions], ['🚪 Doors', s.doors], ['🎒 Items', s.items], ['🦘 Jumps', s.jumps], ['🧱 Stuck', s.stuck], ['🕳️ Falls', s.falls], ['❌ Errors', s.errors], ['🗺 Explored', k.visited.size + ' areas']]) k.chaosStatsEl.appendChild(el('div', '', a + ': ' + v));
    if (k.logDirty && k.chaosLog && k.chaosLogEl) { k.logDirty = false; k.chaosLogEl.textContent = k.chaosLog.slice(-60).join('\n'); k.chaosLogEl.style.whiteSpace = 'pre-wrap'; k.chaosLogEl.scrollTop = 1e9; }
  }

  /* ------------------------------------------------ commands */
  K.command((rt, def, H) => {
    const { num, txt, E, obj } = H;
    def('save,saveGame', (ctx, t, a) => K3.save(rt, a[0] !== undefined ? L.toText(a[0]) : 'auto'), { global: true });
    def('load,loadGame', (ctx, t, a) => { const ok = K3.load(rt, a[0] !== undefined ? L.toText(a[0]) : 'auto'); return ok; }, { global: true });
    def('hasSave,saveExists', (ctx, t, a) => !!K3.saveInfo(rt, a[0] !== undefined ? L.toText(a[0]) : 'auto'), { global: true });
    def('deleteSave', (ctx, t, a) => { try { localStorage.removeItem(gameKey(rt) + (a[0] !== undefined ? L.toText(a[0]) : 'auto')); } catch (e) { /* */ } }, { global: true });
    def('saveValue,remember', (ctx, t, a, n) => { const key = txt(a, 0, 'saveValue', 'a name in quotes', n); try { localStorage.setItem(gameKey(rt) + 'v:' + key, JSON.stringify(toPlain(a[1], 0))); } catch (e) { /* */ } }, { global: true });
    def('loadValue,recall', (ctx, t, a, n) => { const key = txt(a, 0, 'loadValue', 'a name in quotes', n); try { const s = localStorage.getItem(gameKey(rt) + 'v:' + key); return s === null ? (a[1] === undefined ? 0 : a[1]) : fromPlain(rt, JSON.parse(s)); } catch (e) { return a[1] === undefined ? 0 : a[1]; } }, { global: true });
    def('pause,pauseGame', () => K3.pause(rt, true), { global: true });
    def('resume,unpause', () => K3.pause(rt, false), { global: true });
    const oldEffect = rt.commands['effect'];
    def('effect,burst', (ctx, t, a, n) => { const name = (a[0] === undefined ? 'sparkle' : txt(a, 0, 'effect', 'an effect name like "explosion"', n)).toLowerCase(); if (!PRESETS[name]) { if (oldEffect) return oldEffect.fn(ctx, t, a, n); throw E(`There's no effect called "${name}".`, n, 'Try: ' + Object.keys(PRESETS).join(', ')); } const at = a[1] === undefined ? t : (typeof a[1] === 'string' ? obj(a[1], 'effect', n) : a[1]); K3.effect(rt, name, at && (at.node || at instanceof L.Vec) ? (at.node ? at : at) : null); }, { global: true });
    def('emit', (ctx, t, a, n) => { const o = typeof a[0] === 'string' ? obj(a[0], 'emit', n) : t; const e = K.entry(o, 'Particles'); if (!e || !e.st.sys) throw E(`"${o.name}" has no Particle System.`, n); e.st.sys.emit(a[1] === undefined ? 30 : num(a, 1, 'emit', 'a number', n)); }, { global: true });
    def('startParticles', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'startParticles', n) : t; const e = K.entry(o, 'Particles'); if (e && e.st.sys) e.st.sys.o.playing = true; }, { global: true });
    def('stopParticles', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'stopParticles', n) : t; const e = K.entry(o, 'Particles'); if (e && e.st.sys) e.st.sys.o.playing = false; }, { global: true });
    def('ragdoll', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'ragdoll', n) : t; return K3.ragdoll(rt, o); }, { global: true });
    def('showUI', (ctx, t, a, n) => { const b = rt.k3.layouts.get(txt(a, 0, 'showUI', 'a UI name', n).toLowerCase()); if (b) b.style.display = ''; else throw E(`There's no UI called "${L.toText(a[0])}".`, n, 'Make one in Tools › UI editor.'); }, { global: true });
    def('hideUI', (ctx, t, a, n) => { const b = rt.k3.layouts.get(txt(a, 0, 'hideUI', 'a UI name', n).toLowerCase()); if (b) b.style.display = 'none'; }, { global: true });
    def('setUIText,setText', (ctx, t, a, n) => { const name = txt(a, 0, 'setUIText', 'the name of a text in your UI', n); const d = rt.k3.ui && [...rt.k3.ui.querySelectorAll('[data-name]')].find(x => L.sameText(x.dataset.name, name)); if (!d) throw E(`No UI part is called "${name}".`, n); d.textContent = L.toText(a[1]); d._custom = true; }, { global: true });
    def('setFont', (ctx, t, a, n) => { const f = txt(a, 0, 'setFont', 'a font name', n); K3.loadFont(f); rt.overlay.style.setProperty('--fz3-font', `'${f}'`); }, { global: true });
    def('setAccent', (ctx, t, a, n) => rt.overlay.style.setProperty('--fz3-accent', txt(a, 0, 'setAccent', 'a color', n)), { global: true });
    def('vibrate', (ctx, t, a) => { try { navigator.vibrate && navigator.vibrate(a[0] === undefined ? 80 : +a[0]); } catch (e) { /* */ } }, { global: true });
    def('isMobile', () => isTouch(), { global: true });
    def('groundHeight', (ctx, t, a, n) => K3.heightAt(rt, num(a, 0, 'groundHeight', 'an x', n), num(a, 1, 'groundHeight', 'a z', n)), { global: true });
    def('chaosMonkeys', (ctx, t, a) => K3.chaos(rt, a[0] === undefined ? 50 : +a[0]), { global: true });
    def('randomCharacter', (ctx, t, a) => { const p = rt.player ? rt.posOf(rt.player) : new L.Vec(0, 1, 0); const list = Fizz.Maker.objects(Fizz.Maker.random(a[0] === undefined ? null : +a[0]), { name: 'Stranger', as: 'wander' }); const m = rt.instantiate(list, a[1] instanceof L.Vec ? a[1] : new L.Vec(p.x + 2, p.y + 1, p.z + 2), false); return m && m[0]; }, { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit3', fn: FizzKit3Module });
FizzKit3Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
