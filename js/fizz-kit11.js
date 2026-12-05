/*!
 * Fizz Studio — gameplay kit, part 11: Bubble Post extras
 * The wardrobe (spend coins on costumes, hats, faces and markers), the black market, power-ups,
 * a speedrun timer, a silly story mode with cutscenes, and planes, rockets and hot-air balloons.
 * Free and open source (MIT).
 */
(function (root) {
'use strict';
function FizzKit11Module(Fizz) {
  'use strict';
  const L = Fizz.Lang, K = Fizz.Kit;
  const T = () => Fizz.libs.THREE, C = () => Fizz.libs.CANNON;
  const K8 = Fizz.Kit8 || {}, K9 = Fizz.Kit9 || {}, K10 = Fizz.Kit10 || {};
  const K11 = Fizz.Kit11 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k !== null && k !== undefined && k !== false) e.append(k); return e; };
  const sfx = (rt, n, v, at) => K9.sfx ? K9.sfx(rt, n, v, at) : Fizz.Audio.play(n, v);
  const toast = (rt, t, s) => K9.toast && K9.toast(rt, t, s);
  const banner = (rt, t, s) => K9.banner && K9.banner(rt, t, s);
  const store = K9.store || { get: (k, d) => d, set() {} };
  const S11 = rt => rt.k11 || (rt.k11 = { pickups: [], peels: [] });
  const V3 = (x, y, z) => new (T().Vector3)(x, y, z);
  const ppos = rt => rt.player && !rt.player.destroyed ? rt.player.node.getWorldPosition(new (T().Vector3)()) : new (T().Vector3)();
  const CSS = `
.k11-panel{position:absolute;inset:0;z-index:92;display:flex;align-items:flex-end;justify-content:flex-start;pointer-events:none}
.k11-panel .box{pointer-events:auto;margin:14px;width:min(470px,94vw);max-height:calc(100% - 28px);overflow:auto;background:#fff8ec;border-radius:22px;padding:14px 16px;box-shadow:0 10px 0 #0006;font:700 14px Nunito,sans-serif;color:#2a1a40}
.k11-panel h2{margin:0 0 6px;font:400 30px "Lilita One",Nunito,sans-serif;color:#ff5a8a}
.k11-tabs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}.k11-tabs button{height:32px;padding:0 10px;border-radius:10px;border:2px solid #2a1a40;background:#fff;font:800 12px Nunito,sans-serif;cursor:pointer}.k11-tabs button.on{background:#2a1a40;color:#fff}
.k11-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.k11-grid button{min-height:52px;border-radius:12px;border:3px solid #2a1a40;background:#fff;font:800 12px Nunito,sans-serif;cursor:pointer;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#2a1a40}
.k11-grid button.on{background:#ffd166}.k11-grid button.locked{opacity:.85;background:#f1ece4}.k11-grid button small{font:800 11px Nunito,sans-serif;color:#1f9e5a}.k11-grid .sw{width:30px;height:22px;border-radius:8px;border:2px solid #2a1a40}
.k11-row{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:8px}.k11-row button{height:40px;padding:0 14px;border-radius:12px;border:3px solid #2a1a40;background:#7bd389;font:900 14px Nunito,sans-serif;cursor:pointer}
.k11-dlg{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);z-index:93;width:min(760px,94vw);background:#fff8ec;border:4px solid #2a1a40;border-radius:20px;padding:12px 18px 14px;font:700 17px Nunito,sans-serif;color:#2a1a40;box-shadow:0 8px 0 #0006;pointer-events:auto;cursor:pointer}
.k11-dlg b{display:block;font:400 22px "Lilita One",Nunito,sans-serif;color:#ff5a8a}.k11-dlg small{position:absolute;right:16px;bottom:8px;color:#7a6a90;font-size:12px}
.k11-bars:before,.k11-bars:after{content:'';position:absolute;left:0;right:0;height:11%;background:#000;z-index:91;pointer-events:none}.k11-bars:before{top:0}.k11-bars:after{bottom:0}
.k11-skip{position:absolute;right:16px;top:16px;z-index:94;height:38px;padding:0 14px;border-radius:12px;border:3px solid #fff;background:#2a1a40;color:#fff;font:800 13px Nunito,sans-serif;cursor:pointer;pointer-events:auto}
.k11-timer{font-variant-numeric:tabular-nums}
.k11-story{position:absolute;inset:0;z-index:92;display:grid;place-items:center;background:#0009;pointer-events:auto}.k11-story .box{width:min(620px,94vw);max-height:90%;overflow:auto;background:#fff8ec;border-radius:22px;padding:16px 20px;font:700 14px Nunito,sans-serif;color:#2a1a40;box-shadow:0 10px 0 #0006}
.k11-story .ch{display:flex;gap:10px;align-items:center;padding:8px 10px;margin:6px 0;border-radius:14px;border:3px solid #2a1a40;background:#fff;cursor:pointer}.k11-story .ch.lock{opacity:.5;cursor:default}.k11-story .ch i{font-style:normal;font-size:28px}.k11-story .ch div{flex:1}.k11-story .ch small{display:block;color:#7a6a90}`;
  let cssDone = false; function css() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

  /* =====================================================================
   * THE WARDROBE: spend coins on looking ridiculous
   * ===================================================================== */
  const ICONS = { hat: { none: '🚫', cap: '🧢', tophat: '🎩', cowboy: '🤠', crown: '👑', chef: '👨‍🍳', hardhat: '⛑️', propeller: '🌀', cone: '🚧', viking: '🪖', party: '🥳', beanie: '🧶', pirate: '🏴‍☠️', wizard: '🧙', flowers: '🌸', bubble: '🫧', fish: '🐟', straw: '👒', bunny: '🐰', antlers: '🦌', halo: '😇', cake: '🎂', bucket: '🪣', afro: '🌀', mohawk: '🦔', chicken: '🐔', police: '👮', toilet: '🪠' },
    costume: { none: '🫧', hotdog: '🌭', banana: '🍌', pizza: '🍕', shark: '🦈', dino: '🦖', chicken: '🐔', box: '📦', astronaut: '👩‍🚀', knight: '🛡️', ghost: '👻', carrot: '🥕', burger: '🍔', taco: '🌮', duck: '🦆', robot: '🤖', bee: '🐝', frog: '🐸', pumpkin: '🎃', avocado: '🥑', icecream: '🍦', suit: '🤵', hoodie: '🧥', tutu: '🩰', overalls: '👖', hero: '🦸', police: '👮', doctor: '🩺', chef: '🧑‍🍳', courier: '📮' },
    eyes: { normal: '👀', sleepy: '😪', angry: '😠', googly: '🤪', hearts: '😍', stars: '🤩', cyclops: '👁️', tiny: '•_•', sparkle: '✨', swirl: '😵‍💫' }, mouth: { smile: '🙂', grin: '😁', o: '😮', tongue: '😛', mustache: '🥸', beard: '🧔', teeth: '🦷', frown: '🙁', lips: '💋' },
    face: { none: '🚫', glasses: '👓', shades: '🕶️', monocle: '🧐', clown: '🤡', eyepatch: '🏴‍☠️', snorkel: '🤿', '3d': '🎞️', bandit: '🦝', blush: '😊', nerd: '🤓', band: '🩹' },
    back: { none: '🚫', bag: '👜', backpack: '🎒', cape: '🦸', wings: '👼', batwings: '🦇', jetpack: '🚀', shell: '🐢', balloon: '🎈', guitar: '🎸', surfboard: '🏄', flag: '🚩', sword: '🗡️', fish: '🐟' },
    feet: { normal: '🫧', boots: '🥾', flippers: '🐸', clown: '🤡', skates: '🛼', sneakers: '👟', bunny: '🐰' }, size: { normal: '⚪', tall: '📏', chubby: '🍩', tiny: '🐜', long: '🍝' } };
  const TABS = [['color', '🎨 Colour'], ['size', '📏 Shape'], ['eyes', '👀 Eyes'], ['mouth', '👄 Mouth'], ['hat', '🎩 Hats'], ['face', '🕶️ Face'], ['costume', '🌭 Costumes'], ['back', '🎒 Back'], ['feet', '👟 Feet'], ['mIcon', '📍 Marker'], ['mColor', '🖍️ Marker colour'], ['mShape', '⭐ Marker shape']];
  const owned = () => new Set(store.get('owned', []));
  const own = key => { const o = owned(); o.add(key); store.set('owned', [...o]); };
  function priceOf(tab, i) { const W = K9.WARDROBE; if (tab === 'mIcon' || tab === 'mColor' || tab === 'mShape') return i < 4 ? 0 : 25; const it = W[tab][i]; return it ? it.price : 0; }
  function applyOutfit(rt, o) {
    const s9 = rt.k9; if (!s9 || !s9.ch) return; s9.outfit = Object.assign({}, o); store.set('outfit', K9.encodeOutfit(s9.outfit));
    const old = s9.ch, st = old.st; K9.disposeChar(old); s9.ch = K9.buildChar(s9.outfit); s9.ch.st = st; rt.scene.add(s9.ch.g);
  }
  K11.applyOutfit = applyOutfit;
  function wardrobe(rt) {
    css(); const s = S11(rt), s9 = rt.k9; if (!s9 || !s9.ch) return; if (s.wardrobe) { closeWardrobe(rt); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    let tab = 'costume'; const draft = Object.assign({}, s9.outfit), original = Object.assign({}, s9.outfit);
    const box = mk('div', 'box'), tabs = mk('div', 'k11-tabs'), grid = mk('div', 'k11-grid'), coins = mk('b', '', ''), info = mk('div', '', '');
    const render = () => {
      tabs.innerHTML = ''; for (const [k, label] of TABS) { const b = mk('button', k === tab ? 'on' : '', label); b.addEventListener('click', e => { e.stopPropagation(); tab = k; render(); }); tabs.append(b); }
      grid.innerHTML = ''; const W = K9.WARDROBE, list = tab === 'color' ? K9.COLORS : tab === 'mIcon' ? W.mIcon : tab === 'mColor' ? W.mColor : tab === 'mShape' ? W.mShape.map(x => x[1]) : W[tab].map(x => x.id), o = owned();
      list.forEach((it, i) => {
        const key = tab + ':' + i, price = tab === 'color' ? (i < 8 ? 0 : 40) : priceOf(tab, i), have = price === 0 || o.has(key), sel = draft[tab] === i;
        const label = tab === 'color' || tab === 'mColor' ? mk('span', 'sw') : tab === 'mIcon' ? mk('span', '', it) : mk('span', '', (ICONS[tab] && ICONS[tab][it]) || '•');
        if (tab === 'color' || tab === 'mColor') label.style.background = it;
        const name = tab === 'color' || tab === 'mColor' || tab === 'mIcon' ? '' : tab === 'mShape' ? it : W[tab][i].name;
        const b = mk('button', (sel ? 'on ' : '') + (have ? '' : 'locked'), label, name ? mk('span', '', name) : null, have ? null : mk('small', '', '🪙' + price));
        b.addEventListener('click', e => { e.stopPropagation(); if (!have) { if (K.money(rt) < price) { toast(rt, 'Not enough coins! Deliver more packages 📦', 2); sfx(rt, 'sadTrombone', 0.5); return; } K.addMoney(rt, -price); own(key); sfx(rt, 'chaching'); toast(rt, 'Bought! 🛍️', 1.2); } draft[tab] = i; applyOutfit(rt, draft); sfx(rt, 'pop', 0.6); render(); });
        grid.append(b);
      });
      coins.textContent = '🪙 ' + K.money(rt);
    };
    const done = mk('button', '', '✅ Looking good!'); done.addEventListener('click', e => { e.stopPropagation(); closeWardrobe(rt); });
    const rnd = mk('button', '', '🎲 Random'); rnd.style.background = '#a9e4ff'; rnd.addEventListener('click', e => { e.stopPropagation(); const o = owned(), W = K9.WARDROBE; for (const [k] of TABS) { const n = k === 'color' ? K9.COLORS.length : k === 'mIcon' ? W.mIcon.length : k === 'mColor' ? W.mColor.length : k === 'mShape' ? W.mShape.length : W[k].length; const okk = []; for (let i = 0; i < n; i++) { const p = k === 'color' ? (i < 8 ? 0 : 40) : priceOf(k, i); if (p === 0 || o.has(k + ':' + i)) okk.push(i); } draft[k] = okk[Math.floor(Math.random() * okk.length)]; } applyOutfit(rt, draft); render(); sfx(rt, 'magic'); });
    const undo = mk('button', '', '↩ Undo'); undo.style.background = '#ffd1e8'; undo.addEventListener('click', e => { e.stopPropagation(); Object.assign(draft, original); applyOutfit(rt, draft); render(); });
    box.append(mk('h2', '', '👕 Bubble Boutique'), info, tabs, grid, mk('div', 'k11-row', coins, undo, rnd, done));
    info.textContent = 'Dress up your bubble! Locked things cost coins from deliveries. Your marker is what friends see over your head.';
    s.wardrobe = mk('div', 'k11-panel', box); box.addEventListener('keydown', e => e.stopPropagation()); rt.kit.ui.appendChild(s.wardrobe); render();
    s.wcam = 0; sfx(rt, 'pop');
  }
  function closeWardrobe(rt) { const s = S11(rt); if (s.wardrobe) { s.wardrobe.remove(); s.wardrobe = null; } if (rt.k9) rt.k9.cut = null; sfx(rt, 'pop'); }
  K11.wardrobe = wardrobe;

  /* =====================================================================
   * POWER-UPS and the BLACK MARKET
   * ===================================================================== */
  const POWERS = {
    rocket: { name: 'Rocket Shoes', icon: '👟', secs: 20, price: 60, tip: 'Super speed!' }, moon: { name: 'Moon Boots', icon: '🌙', secs: 20, price: 60, tip: 'Giant jumps!' }, jetpack: { name: 'Jetpack', icon: '🚀', secs: 15, price: 120, tip: 'Hold Space to fly!' },
    balloon: { name: 'Balloon Pack', icon: '🎈', secs: 12, price: 50, tip: 'You float!' }, giant: { name: 'Giant Mode', icon: '🦖', secs: 20, price: 150, tip: 'You are HUGE!' }, tiny: { name: 'Tiny Mode', icon: '🐜', secs: 20, price: 40, tip: 'You are tiny!' },
    sticky: { name: 'Sticky Gloves', icon: '🧤', secs: 40, price: 80, tip: 'Never lose your grip, packages can\'t break!' }, slap: { name: 'Super Slap', icon: '👋', secs: 25, price: 90, tip: 'Q punches send people flying!' }, invisible: { name: 'Invisibility', icon: '👻', secs: 20, price: 140, tip: 'Police and thieves can\'t see you!' },
    shield: { name: 'Bubble Shield', icon: '🫧', secs: 25, price: 90, tip: 'Nothing knocks you over!' }, banana: { name: 'Banana Peels', icon: '🍌', secs: 30, price: 40, tip: 'Press G to drop a banana peel!' }, magnet: { name: 'Package Magnet', icon: '🧲', secs: 15, price: 70, tip: 'Your package flies to you!' }, freeze: { name: 'Time Turtle', icon: '🐢', secs: 25, price: 100, tip: 'Delivery timer is frozen!' }
  };
  K11.POWERS = POWERS;
  function givePower(rt, id) { const s9 = rt.k9, p = POWERS[id]; if (!s9 || !p) return; s9.power = { id, until: rt.time + p.secs, icon: p.icon }; banner(rt, p.icon + ' ' + p.name.toUpperCase(), 1.6); toast(rt, p.tip, 2.5); sfx(rt, 'magic'); }
  K11.givePower = givePower;
  K9.usePower = rt => { const s9 = rt.k9; if (!s9 || !s9.power || s9.power.until < rt.time) return false; if (s9.power.id === 'banana') { dropPeel(rt); return true; } return false; };
  function dropPeel(rt) { const s = S11(rt), p = ppos(rt), THREE = T(); const m = new THREE.Group(); for (let i = 0; i < 3; i++) K9.part(m, 's', '#ffe066', [Math.cos(i * 2.1) * 0.25, 0.05, Math.sin(i * 2.1) * 0.25], [0.3, 0.05, 0.12], [0, i * 2.1, 0]); m.position.set(p.x, p.y - 0.78, p.z); rt.scene.add(m); s.peels.push({ m, at: rt.time + 0.8, until: rt.time + 60 }); sfx(rt, 'squeak'); }
  function powersTick(rt, dt, me) {
    const s = S11(rt), s9 = rt.k9, s8 = K8.state ? K8.state(rt) : {}, pw = s9 && s9.power && s9.power.until > rt.time ? s9.power.id : '';
    // floating power-up pickups all over the world
    for (const pk of s.pickups) { if (!pk.m) continue; pk.m.rotation.y += dt * 2; pk.m.position.y = pk.y + 1.4 + Math.sin(rt.time * 3 + pk.x) * 0.2; pk.m.visible = rt.time > pk.back && Math.abs(me.x - pk.x) < 160 && Math.abs(me.z - pk.z) < 160; if (pk.m.visible && Math.hypot(me.x - pk.x, me.z - pk.z) < 1.8 && Math.abs(me.y - pk.m.position.y) < 2.5) { pk.back = rt.time + 60; givePower(rt, pk.id); rt.burst(pk.m.position.clone(), 'sparks'); } }
    // banana peels: people (and you) slip
    s.peels = s.peels.filter(b => { if (rt.time > b.until) { rt.scene.remove(b.m); return false; } if (rt.time < b.at) return true; const w = rt.k10 && rt.k10.w; if (w) for (const e of w.near) if (e.kind === 'person' && e.fl <= 0 && e.pos.distanceTo(b.m.position) < 0.8 && K10.knockEnt) { K10.knockEnt(rt, w, e, V3(Math.sin(e.yaw) * 6, 8, Math.cos(e.yaw) * 6), false); sfx(rt, 'slideUp', 0.6, e.pos); rt.scene.remove(b.m); return false; } if (me.distanceTo(b.m.position) < 0.8 && rt.player && rt.player.body && K9.startRagdoll && !rt.kit.driving) { const v = rt.player.body.velocity; K9.startRagdoll(rt, 1.8, v.x * 0.6, 7, v.z * 0.6, { self: true }); sfx(rt, 'slideUp'); rt.scene.remove(b.m); return false; } return true; });
    // magnet and time turtle work on the current delivery
    const j = s8.job; if (j && j.o && !j.o.destroyed) {
      if (pw === 'magnet' && !j.carried && !j.stowed && j.o.body && !j.thief) { const b = j.o.body, d = V3(me.x - b.position.x, me.y + 0.5 - b.position.y, me.z - b.position.z); if (d.length() > 1.2) { d.setLength(Math.min(14, d.length() * 2)); b.velocity.set(d.x, d.y, d.z); b.wakeUp && b.wakeUp(); } }
      if (pw === 'freeze' && j.started) j.left += dt;
      if (pw === 'sticky') j.hp = Math.max(j.hp, s.hpLock !== undefined ? s.hpLock : j.hp); s.hpLock = pw === 'sticky' ? j.hp : undefined;
    }
  }
  const SHOP_ITEMS = () => [...Object.entries(POWERS).map(([id, p]) => ({ id, label: p.icon + ' ' + p.name, sub: p.tip + ' (' + p.secs + 's)', price: p.price, buy: rt => givePower(rt, id) })),
    { id: 'mystery', label: '🎁 Mystery Box', sub: 'Could be anything. No refunds.', price: 75, buy: rt => { const r = Math.random(); if (r < 0.5) { const ids = Object.keys(POWERS); givePower(rt, ids[Math.floor(Math.random() * ids.length)]); } else if (r < 0.7) { K.addMoney(rt, 150); banner(rt, '💰 JACKPOT! +150', 2); sfx(rt, 'chaching'); } else if (r < 0.85) { banner(rt, '🧦 It\'s a sock.', 2); sfx(rt, 'sadTrombone'); } else { banner(rt, '💥 IT WAS A BOMB', 1.6); const p = ppos(rt); if (K8.boom) K8.boom(rt, p.x, p.y, p.z, 6, false); } } },
    { id: 'costume', label: '🕶️ "Totally Real" Costume', sub: 'Unlocks a random costume you don\'t own', price: 160, buy: rt => { const W = K9.WARDROBE, o = owned(), opts = W.costume.map((c, i) => i).filter(i => W.costume[i].price > 0 && !o.has('costume:' + i)); if (!opts.length) { toast(rt, 'You already own every costume. Show-off.', 2); K.addMoney(rt, 160); return; } const i = opts[Math.floor(Math.random() * opts.length)]; own('costume:' + i); banner(rt, (ICONS.costume[W.costume[i].id] || '') + ' ' + W.costume[i].name.toUpperCase() + ' UNLOCKED', 2.2); sfx(rt, 'tada'); } }];
  function openShop(rt, kind) {
    css(); const s = S11(rt); if (s.shop) { s.shop.remove(); s.shop = null; return; } if (document.pointerLockElement) document.exitPointerLock();
    const box = mk('div', 'box'), list = mk('div', ''), coins = mk('b', '', '🪙 ' + K.money(rt));
    for (const it of SHOP_ITEMS()) { const row = mk('div', 'ch', mk('i', '', it.label.split(' ')[0]), mk('div', '', mk('b', '', it.label.slice(it.label.indexOf(' ') + 1)), mk('small', '', it.sub)), mk('b', '', '🪙' + it.price)); row.addEventListener('click', e => { e.stopPropagation(); if (K.money(rt) < it.price) { toast(rt, 'Not enough coins, pal.', 1.6); sfx(rt, 'sadTrombone', 0.5); return; } K.addMoney(rt, -it.price); sfx(rt, 'chaching'); it.buy(rt); coins.textContent = '🪙 ' + K.money(rt); }); list.append(row); }
    const close = mk('button', '', 'Leave'); close.style.cssText = 'height:40px;padding:0 16px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:900 14px Nunito,sans-serif;cursor:pointer';
    close.addEventListener('click', e => { e.stopPropagation(); s.shop.remove(); s.shop = null; });
    box.append(mk('h2', '', kind === 'black' ? '🕶️ The Black Market' : '🛍️ Shop'), mk('div', '', kind === 'black' ? '"Psst. Everything here fell off a truck. Totally legit."' : ''), list, mk('div', 'k11-row', coins, close));
    s.shop = mk('div', 'k11-story', box); s.shop.addEventListener('click', e => { if (e.target === s.shop) { s.shop.remove(); s.shop = null; } }); rt.kit.ui.appendChild(s.shop);
    if (K9.babble) K9.babble(0.8, 5, 0.06, 'happy');
  }
  K11.openShop = openShop; K10.openShop = openShop;

  /* =====================================================================
   * SPEEDRUN TIMER
   * ===================================================================== */
  const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
  function timerTick(rt) {
    const s = S11(rt), w = rt.k10 && rt.k10.w; if (!w || !w.topEl) return;
    if (!s.timerEl) { s.timerEl = mk('span', 'pill k11-timer', ''); s.timerEl.title = 'Speedrun timer (Y to show/hide)'; w.topEl.prepend(s.timerEl); s.timerOn = store.get('timer', true); }
    s.timerEl.style.display = s.timerOn ? '' : 'none'; if (!s.timerOn) return;
    const st = s.story && s.story.runStart !== undefined ? rt.time - s.story.runStart : rt.time - (s.worldStart || 0);
    s.timerEl.textContent = '⏱ ' + fmt(Math.max(0, st)) + (s.story && s.story.runStart !== undefined ? ' 📖' : '');
  }
  K8.onJobEnd = (rt, j, ok) => {
    if (!rt.k9 || !rt.k9.me) return; const s = S11(rt); if (ok && j && j.born !== undefined) { const t = rt.time - j.born, key = 'best:' + j.from.name + '>' + j.to.name, best = store.get(key, 0); if (!best || t < best) store.set(key, t); toast(rt, '⏱ Delivered in ' + fmt(t) + (best ? ' (best ' + fmt(Math.min(best, t)) + ')' : ' — new best!'), 3); }
    if (s.story && s.story.active && s.story.job === j) storyJobDone(rt, ok);
  };

  /* =====================================================================
   * STORY MODE: ten silly chapters with cutscenes
   * ===================================================================== */
  const BOSS = { name: 'Mr. Wobbleton', icon: '🎩', outfit: { color: 6, hat: 2, mouth: 4, costume: 21, face: 3, size: 2 } };
  const SLICK = { name: 'Slick Snailsworth', icon: '🐌', outfit: { color: 4, hat: 11, costume: 22, face: 2, mouth: 1, eyes: 2 } };
  const GRAN = { name: 'Granny Gertie', icon: '👵', outfit: { color: 13, hat: 14, costume: 0, face: 1, mouth: 0, eyes: 1, size: 3 } };
  const CHAPTERS = [
    { title: 'First Day!', icon: '📮', at: 'Bubble Post HQ', cast: [BOSS], lines: [[BOSS, 'Welcome to Bubble Post, rookie! I\'m Mr. Wobbleton, the boss.'], [BOSS, 'Here, we deliver packages. Usually in one piece. Sometimes in several.'], [BOSS, 'Take this parcel to the Town Hall. Use your hands — hold the mouse buttons to grab things!'], [BOSS, 'And try not to fall over. …Oh, you already did. Off you go!']], job: { type: 0, from: 'Bubble Post HQ', to: 'Town Hall', time: 120 }, win: [[BOSS, 'You did it! The mayor got his… parcel. Good job, rookie!']], reward: 60 },
    { title: 'Granny\'s Vase', icon: '🏺', at: '7 Jellybean Lane', cast: [GRAN], lines: [[GRAN, 'Oh hello dearie! My antique vase is at the Museum of Odd Things.'], [GRAN, 'It\'s 400 years old and VERY fragile. Like me!'], [GRAN, 'Bring it home without a single crack, and I\'ll bake you a pie. Probably.']], job: { type: 1, from: 'Museum of Odd Things', to: '7 Jellybean Lane', time: 150, fragile: 3.2 }, win: [[GRAN, 'Not a scratch! You\'re a darling. The pie is in the oven. It\'s on fire, but it\'s in there.']], reward: 120 },
    { title: 'Hot Pizza Panic', icon: '🍕', at: 'Leaning Tower of Pizza', cast: [{ name: 'Chef Luigi-ish', icon: '👨‍🍳', outfit: { color: 8, hat: 5, costume: 28, mouth: 4 } }], lines: [[null, 'The firefighters at Fire Station 9¾ are STARVING.'], [{ name: 'Chef', icon: '👨‍🍳' }, 'This pizza must be HOT when it arrives! Go go go!']], job: { type: 2, from: 'Leaning Tower of Pizza', to: 'Fire Station 9¾', time: 75 }, win: [[{ name: 'Firefighter Flo', icon: '🧑‍🚒' }, 'Pizza! The only fire we never put out. Thanks, courier!']], reward: 110 },
    { title: 'The Rival', icon: '🐌', at: 'Bubble Post HQ', cast: [SLICK, BOSS], lines: [[SLICK, 'Well well well. Bubble Post\'s new "courier". Adorable.'], [SLICK, 'I\'m Slick Snailsworth of Speedy Snail Couriers. We\'re the fastest in town.'], [BOSS, 'You\'re literally called SNAIL couriers.'], [SLICK, 'Prove you\'re faster: take this trophy up to the Peak Observatory. Bet you can\'t.']], job: { type: 9, from: 'Bubble Post HQ', to: 'Peak Observatory', time: 260 }, win: [[SLICK, 'WHAT?! Impossible! This isn\'t over, bubble!']], reward: 200 },
    { title: 'Thief Trouble', icon: '🦹', at: 'Police HQ', cast: [{ name: 'Officer Dot', icon: '👮', outfit: { color: 2, hat: 26, costume: 26 } }], lines: [[{ name: 'Officer Dot', icon: '👮' }, 'A shiny diamond must go from Worst Buy to the Police HQ vault.'], [{ name: 'Officer Dot', icon: '👮' }, 'Thieves are EVERYWHERE today. If one grabs it, tackle him! Dive with C or punch with Q!']], job: { type: { k: 'diamond', name: 'Shiny diamond', icon: '💎', color: '#74b9ff', size: [0.5, 0.5, 0.5], mass: 2, pay: 2, fragile: 1 }, from: 'Worst Buy', to: 'Police HQ', time: 180, thieves: 3 }, win: [[{ name: 'Officer Dot', icon: '👮' }, 'Safe and sound! You\'d make a great cop. Please don\'t, though.']], reward: 180 },
    { title: 'Party Balloons', icon: '🎈', at: 'Giggle Park Gates', cast: [{ name: 'Captain Bones', icon: '🏴‍☠️', outfit: { color: 8, hat: 12, face: 5, mouth: 4 } }], lines: [[null, 'Captain Bones is having a birthday party on Treasure Island!'], [{ name: 'Captain Bones', icon: '🏴‍☠️' }, 'Arr! Bring me balloons, matey! Don\'t let \'em float away — they\'re sneaky!'], [null, 'Tip: use a boat or a helicopter. Balloons in a vehicle ride on the roof.']], job: { type: 4, from: 'Giggle Park Gates', to: 'Treasure Island', time: 260 }, win: [[{ name: 'Captain Bones', icon: '🏴‍☠️' }, 'Balloons! Best birthday in 300 years! Yo ho ho!']], reward: 220 },
    { title: 'The Hungry Yeti', icon: '❄️', at: 'Snowcap Ski Lodge', cast: [{ name: 'The Yeti', icon: '❄️', outfit: { color: 8, size: 2, eyes: 2, hat: 0 } }], lines: [[null, 'Deep in the mountains, someone is very, very hungry.'], [{ name: 'The Yeti', icon: '❄️' }, 'ROAR. …Hello. I would like an ice cream cake please. From Burger Bonanza.'], [{ name: 'The Yeti', icon: '❄️' }, 'Hurry before it melts. Or I will be… mildly upset.']], job: { type: 7, from: 'Burger Bonanza', to: 'Yeti Cave', time: 300 }, win: [[{ name: 'The Yeti', icon: '❄️' }, 'NOM. …Thank you. You may keep your head. (That was a joke.)']], reward: 260 },
    { title: 'Rocket Mail', icon: '🚀', at: 'Space Centre', cast: [{ name: 'Dr. Fizzbang', icon: '🧪', outfit: { color: 8, costume: 27, face: 10, hat: 0, mouth: 5 } }], lines: [[{ name: 'Dr. Fizzbang', icon: '🧪' }, 'An alien crashed in the desert and wants to send a postcard home!'], [{ name: 'Dr. Fizzbang', icon: '🧪' }, 'Take this postcard from the Space Centre to the UFO Crash Site. Our rocket is… available. Ish.']], job: { type: { k: 'postcard', name: 'Alien postcard', icon: '💌', color: '#ff9ff3', size: [0.6, 0.1, 0.4], mass: 1, pay: 2 }, from: 'Space Centre', to: 'UFO Crash Site', time: 200 }, win: [[{ name: 'Zorp the Alien', icon: '👽' }, 'Beep boop! Mom will be so happy. Here, have some space money.']], reward: 250 },
    { title: 'The Mega Package', icon: '🧨', at: 'Bubble Post HQ', cast: [SLICK], lines: [[SLICK, 'Heh heh heh. I sent Bubble Post a special package. It\'s ticking.'], [null, 'IT\'S A GIANT FIREWORK BOMB! Get it far away — to the Volcano Island Summit!'], [SLICK, 'Don\'t drop it. Or do. I\'d love to see that.']], job: { type: 5, from: 'Bubble Post HQ', to: 'Volcano Island Summit', time: 320 }, win: [[null, 'You threw it into the volcano. BOOM. The volcano is now slightly bigger. Nice!'], [SLICK, 'Curses! Foiled by a bubble!']], reward: 400 },
    { title: 'Employee of the Month', icon: '🏆', at: 'Burger Bonanza', cast: [BOSS], lines: [[BOSS, 'Rookie… I mean, COURIER. The whole town is throwing a party at HQ.'], [BOSS, 'One last delivery: the Golden Cake, from Burger Bonanza to Bubble Post HQ. It\'s the guest of honour!']], job: { type: { k: 'goldcake', name: 'Golden Cake', icon: '🎂', color: '#ffd32a', size: [0.9, 0.7, 0.9], mass: 4, pay: 3, fragile: 1.6 }, from: 'Burger Bonanza', to: 'Bubble Post HQ', time: 160 }, win: [[BOSS, 'EMPLOYEE OF THE MONTH! You wobbled, you fell, you exploded a bit… and you delivered!'], [BOSS, 'Here: a golden crown. Wear it with pride. And maybe a helmet.']], reward: 1000, finale: true }
  ];
  K11.CHAPTERS = CHAPTERS;
  const place = name => (K8.PLACES || []).find(p => p.name === name) || (K8.PLACES || [])[0];
  K8.holdJobs = rt => { if (!rt.k9 || !rt.k9.me) return false; const s = rt.k11; return !!(s && s.story && s.story.active); };
  function storyMenu(rt) {
    css(); const s = S11(rt); if (s.storyEl) { s.storyEl.remove(); s.storyEl = null; return; } if (document.pointerLockElement) document.exitPointerLock();
    const done = store.get('story', 0), box = mk('div', 'box', mk('h2', '', '📖 Story: The Great Delivery'), mk('div', '', 'Ten silly chapters. Your best full-story time: ' + (store.get('storyBest', 0) ? fmt(store.get('storyBest', 0)) : '—')));
    CHAPTERS.forEach((ch, i) => { const lock = i > done; const row = mk('div', 'ch' + (lock ? ' lock' : ''), mk('i', '', lock ? '🔒' : ch.icon), mk('div', '', mk('b', '', 'Chapter ' + (i + 1) + ': ' + ch.title), mk('small', '', i < done ? '✅ Done (play again any time)' : lock ? 'Finish the chapter before' : 'Next up!')), mk('b', '', '🪙' + ch.reward)); if (!lock) row.addEventListener('click', e => { e.stopPropagation(); s.storyEl.remove(); s.storyEl = null; startChapter(rt, i, i === 0); }); box.append(row); });
    const close = mk('button', '', 'Close'); close.style.cssText = 'height:40px;padding:0 16px;border-radius:12px;border:3px solid #2a1a40;background:#ffd166;font:900 14px Nunito,sans-serif;cursor:pointer;margin-top:6px'; close.addEventListener('click', e => { e.stopPropagation(); s.storyEl.remove(); s.storyEl = null; }); box.append(close);
    s.storyEl = mk('div', 'k11-story', box); s.storyEl.addEventListener('click', e => { if (e.target === s.storyEl) { s.storyEl.remove(); s.storyEl = null; } }); rt.kit.ui.appendChild(s.storyEl);
  }
  K11.storyMenu = storyMenu;
  function startChapter(rt, i, fresh) {
    const s = S11(rt), ch = CHAPTERS[i]; if (!ch) return;
    if (K8.cancelJob) K8.cancelJob(rt);
    if (rt.kit.driving) K.exitCar(rt); if (K10.endRide) K10.endRide(rt);
    s.story = Object.assign(s.story || {}, { active: true, i, job: null });
    if (fresh || s.story.runStart === undefined) s.story.runStart = rt.time;
    const at = place(ch.at);
    if (rt.player) { rt.setWorldPos(rt.player, new L.Vec(at.x + 3, (K8.heightAt ? K8.heightAt(at.x, at.z) : 0) + 2, at.z + 3)); rt.player.body && rt.player.body.velocity.set(0, 0, 0); }
    cutscene(rt, { title: 'Chapter ' + (i + 1) + ': ' + ch.title, at, cast: ch.cast, lines: ch.lines }, () => {
      const jt = typeof ch.job.type === 'number' ? K8.TYPES[ch.job.type] : Object.assign({}, ch.job.type), from = place(ch.job.from), to = place(ch.job.to);
      if (ch.job.fragile) jt.fragile = ch.job.fragile;
      const d = Math.hypot(from.x - to.x, from.z - to.z);
      K8.startJob(rt, { type: jt, from, to, dist: d, pay: Math.round(30 + d * 0.2), time: ch.job.time });
      const s8 = K8.state(rt); s.story.job = s8.job; banner(rt, ch.icon + ' ' + ch.title.toUpperCase(), 2);
      if (ch.job.thieves && rt.k10 && rt.k10.w) { const w = rt.k10.w; let n = 0; for (const e of w.ents) if (e.thief && n < ch.job.thieves) { e.pos.set(from.x + (Math.random() - 0.5) * 50, 0, from.z + (Math.random() - 0.5) * 50); e.home = e.pos.clone(); e.thief.state = 'lurk'; e.thief.cool = 0; n++; } }
    });
  }
  function storyJobDone(rt, ok) {
    const s = S11(rt), st = s.story, ch = CHAPTERS[st.i]; st.job = null;
    if (!ok) { setTimeout(() => { banner(rt, '📖 Try again!', 1.6); startChapter(rt, st.i, false); }, 2600); return; }
    const done = store.get('story', 0); if (st.i + 1 > done) store.set('story', st.i + 1);
    setTimeout(() => cutscene(rt, { title: '✅ ' + ch.title, at: ppos(rt), cast: ch.cast, lines: ch.win, party: ch.finale }, () => {
      K.addMoney(rt, ch.reward); sfx(rt, 'chaching'); banner(rt, '+🪙' + ch.reward, 2);
      if (ch.finale) { const W = K9.WARDROBE; own('hat:' + W.hat.findIndex(h => h.id === 'crown')); const total = rt.time - st.runStart, best = store.get('storyBest', 0); if (!best || total < best) store.set('storyBest', total); toast(rt, '👑 Crown unlocked! Story time: ' + fmt(total) + (best && best < total ? ' (best ' + fmt(best) + ')' : ' — NEW BEST!'), 6); st.active = false; st.runStart = undefined; if (K8.nextJob) setTimeout(() => K8.nextJob(rt), 3000); return; }
      st.active = false; const next = CHAPTERS[st.i + 1];
      if (next) setTimeout(() => { toast(rt, '📖 Next chapter: ' + next.title + ' — press J to continue the story', 4); if (K8.nextJob) K8.nextJob(rt); }, 1200);
    }), 2300);
  }
  /** a cutscene: camera shots around the scene, characters, and a dialogue box */
  function cutscene(rt, sc, done) {
    css(); const s = S11(rt), s9 = rt.k9, THREE = T(); if (!s9) { done(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    const at = V3(sc.at.x, (K8.heightAt ? K8.heightAt(sc.at.x, sc.at.z) : 0), sc.at.z), cast = [];
    (sc.cast || []).forEach((c, i) => { if (!c.outfit) return; const chr = K9.buildChar(Object.assign({}, K9.DEFAULT_OUTFIT, c.outfit)); rt.scene.add(chr.g); cast.push({ c, chr, pos: at.clone().add(V3(-2 + i * 3, 0, -3)) }); });
    const ui = rt.kit.ui; ui.classList.add('k11-bars');
    const dlg = mk('div', 'k11-dlg', mk('b', '', ''), mk('span', '', ''), mk('small', '', 'Click or Space ▶')), skip = mk('button', 'k11-skip', 'Skip ⏭'); ui.append(dlg, skip);
    const lines = sc.lines || []; let li = -1, typed = 0, t0 = rt.time, fin = false;
    const next = () => { if (fin) return; if (li >= 0 && typed < (lines[li] ? lines[li][1].length : 0)) { typed = 999; return; } li++; typed = 0; if (li >= lines.length) finish(); else { const [who] = lines[li]; dlg.firstChild.textContent = who ? (who.icon || '') + ' ' + who.name : '📮 Narrator'; if (K9.babble) K9.babble(who === SLICK ? 0.8 : who === GRAN ? 1.4 : 1, 5, 0.06, 'happy'); } };
    const finish = () => { if (fin) return; fin = true; ui.classList.remove('k11-bars'); dlg.remove(); skip.remove(); for (const c of cast) K9.disposeChar(c.chr); s9.cut = null; s.cutKey = null; done && done(); };
    dlg.addEventListener('click', e => { e.stopPropagation(); next(); }); skip.addEventListener('click', e => { e.stopPropagation(); li = lines.length; typed = 999; finish(); });
    s.cutKey = k => { if (k === 'space' || k === 'enter' || k === 'e') next(); if (k === 'escape') { li = lines.length; finish(); } return true; };
    if (sc.title) banner(rt, sc.title, 2.2);
    if (sc.party) { for (let i = 0; i < 6; i++) setTimeout(() => { if (K9.comicBoom) { const p = at.clone().add(V3((Math.random() - 0.5) * 40, 40 + Math.random() * 20, (Math.random() - 0.5) * 40)); rt.burst(p, 'confetti'); sfx(rt, 'pop'); } }, i * 500); sfx(rt, 'cheer'); }
    next();
    s.cutTick = dt => {
      if (fin) return; const tt = rt.time - t0, line = lines[li];
      if (line) { typed += dt * 45; dlg.children[1].textContent = line[1].slice(0, Math.floor(typed)); }
      const speaker = line && line[0] ? cast.find(c => c.c === line[0]) : null;
      for (const c of cast) { K9.poseStanding(c.chr, { feet: c.pos, yaw: Math.atan2(at.x - c.pos.x + 3, at.z - c.pos.z + 6), vel: V3(), grounded: true, dt, emote: c === speaker ? (Math.floor(tt) % 2 ? 'wave' : null) : null, targets: [null, null] }); }
      const focus = speaker ? speaker.pos : at, ang = tt * 0.15 + (li % 2) * 1.2, dist = 7, cpos = focus.clone().add(V3(Math.sin(ang) * dist, 3.2, Math.cos(ang) * dist + 2));
      s9.cut = { pose: { pos: cpos, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cpos, focus.clone().add(V3(0, 1.3, 0)), V3(0, 1, 0))), fov: 55, key: 'k11cut', blend: 0.6, blendBack: 0.6 } };
    };
  }
  K11.cutscene = cutscene;

  /* =====================================================================
   * MORE THINGS TO RIDE: planes, a real rocket, hot-air balloons
   * ===================================================================== */
  function enter(rt, o, c, st, type) { const p = rt.player; if (!p || rt.kit.driving) return; if (rt.k9 && rt.k9.rag && K9.endRagdoll) K9.endRagdoll(rt, true); if (p.body && p.bodyInWorld) { rt.world.removeBody(p.body); p.bodyInWorld = false; } p.node.visible = false; rt.kit.driving = { o, c, st, hud: null, ent: { o, c, st, spec: K.specs[type] } }; sfx(rt, 'pop'); }
  function measure(o, st) { const THREE = T(), box = new THREE.Box3().setFromObject(o.node), wp = o.node.getWorldPosition(new THREE.Vector3()); st.bottom = wp.y - box.min.y; st.halfW = (box.max.x - box.min.x) / 2; }
  const keys = rt => ({ f: rt.keys.has('w'), b: rt.keys.has('s'), l: rt.keys.has('a'), r: rt.keys.has('d'), up: rt.keys.has('space'), dn: rt.keys.has('shift') });
  const gh = (x, z) => K8.heightAt ? K8.heightAt(x, z) : 0;
  function setPlayerTo(rt, p) { if (rt.player) rt.setWorldPos(rt.player, new L.Vec(p.x, p.y + 0.6, p.z)); }
  K.def('Plane', {
    label: 'Plane (flyable)', cat: 'Vehicles', icon: '✈️', color: '#74b9ff',
    desc: 'Press E to get in. W = throttle up, S = throttle down, A/D = turn, Space = nose up, Shift = nose down. Go fast on the runway to take off. Land gently… or don\'t.',
    defaults: { speed: 55, prompt: 'Fly the plane' },
    fields: [{ k: 'speed', label: 'Top speed', type: 'number', step: 1 }, { k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.speed = 0; st.pitch = 0; st.vy = 0; measure(o, st); st.home = o.node.position.clone(); st.homeRot = o.node.rotation.y; },
    update(rt, o, c, st, dt) {
      const THREE = T(), d = rt.kit.driving, me = d && d.o === o, k = me ? keys(rt) : {}, n = o.node, p = n.getWorldPosition(new THREE.Vector3());
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; n.visible = true; st.speed = 0; n.rotation.set(0, st.homeRot, 0); rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y, st.home.z), true); } return; }
      const ground = gh(p.x, p.z) + st.bottom, air = p.y > ground + 0.5;
      if (!me && !air) return;
      st.speed = clamp(st.speed + ((k.f ? 1 : 0) - (k.b ? 1.4 : 0)) * 14 * dt - (me ? 0 : 6 * dt), 0, +c.speed || 55);
      const lift = clamp((st.speed - 24) / 20, 0, 1);
      st.pitch = lerp(st.pitch, ((k.up ? 1 : 0) - (k.dn ? 1 : 0)) * 0.5 * lift, dt * 2);
      n.rotation.order = 'YXZ'; n.rotation.y += ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * dt * (air ? 0.8 : 0.5); n.rotation.z = lerp(n.rotation.z, ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * -0.5 * lift, dt * 3); n.rotation.x = -st.pitch;
      const f = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      st.vy = air ? lerp(st.vy, st.speed * Math.sin(st.pitch) * 0.9 - (1 - lift) * 9, dt * 2) : Math.max(0, st.speed * Math.sin(st.pitch));
      p.addScaledVector(f, st.speed * dt); p.y += st.vy * dt;
      if (p.y < ground) { if (st.vy < -9 || (st.speed > 20 && Math.abs(n.rotation.z) > 0.4)) { crash(rt, o, st, p, me); return; } p.y = ground; st.vy = 0; }
      p.y = Math.min(p.y, 420);
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
      for (const ch of n.children) if (ch.userData && ch.userData.rto && /^prop$/i.test(ch.userData.rto.name)) ch.rotation.y += (st.speed + (me ? 8 : 0)) * dt;
    },
    always: true,
    interact(rt, o, c, st) { if (st.dead) return; if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); if (o.node.position.y > gh(o.node.position.x, o.node.position.z) + 6) { st.speed *= 0.8; banner(rt, '✈️ Uh oh, the plane has nobody in it…', 2); } } else enter(rt, o, c, st, 'Plane'); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Fly the plane')
  });
  function crash(rt, o, st, p, me) { if (K8.boom) K8.boom(rt, p.x, p.y, p.z, 9, false); o.node.visible = false; st.dead = 25; if (me) { K.exitCar(rt); if (K9.startRagdoll) K9.startRagdoll(rt, 3, 0, 18, 0, { explosion: true }); } }
  K.def('RocketRide', {
    label: 'Rocket (ride to space… almost)', cat: 'Vehicles', icon: '🚀', color: '#e74c3c',
    desc: 'Press E to board. 3… 2… 1… LIFT OFF! A/D/W/S steer a little. It runs out of fuel high up and goes KABOOM, and you sky-dive back down with your umbrella.',
    defaults: { prompt: 'Board the rocket', height: 420 },
    fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'height', label: 'How high it goes', type: 'number', step: 10 }],
    init(rt, o, c, st) { st.home = o.node.position.clone(); st.t = -1; st.speed = 0; },
    update(rt, o, c, st, dt) {
      const d = rt.kit.driving, me = d && d.o === o, n = o.node, p = n.getWorldPosition(new (T().Vector3)());
      if (st.dead) { st.dead -= dt; if (st.dead <= 0) { st.dead = 0; n.visible = true; n.rotation.set(0, 0, 0); rt.setWorldPos(o, new L.Vec(st.home.x, st.home.y, st.home.z), true); } return; }
      if (st.t < 0) return; st.t += dt;
      if (st.t < 3) { if (Math.floor(st.t) !== Math.floor(st.t - dt)) { banner(rt, String(3 - Math.floor(st.t)), 0.8); sfx(rt, 'blip'); } if (me) setPlayerTo(rt, p); return; }
      if (!st.lift) { st.lift = true; banner(rt, '🚀 LIFT OFF!', 1.5); sfx(rt, 'boom'); sfx(rt, 'wahoo'); }
      st.speed = Math.min(60, st.speed + 18 * dt); const k = me ? keys(rt) : {};
      n.rotation.z = lerp(n.rotation.z, ((k.l ? 1 : 0) - (k.r ? 1 : 0)) * 0.3, dt * 2); n.rotation.x = lerp(n.rotation.x, ((k.f ? 1 : 0) - (k.b ? 1 : 0)) * 0.3, dt * 2);
      p.y += st.speed * dt; p.x -= n.rotation.z * st.speed * dt * 0.5; p.z += n.rotation.x * st.speed * dt * 0.5;
      if (Math.random() < dt * 25) rt.burst(p.clone().add(new (T().Vector3)(0, -2, 0)), 'smoke'); if (Math.random() < dt * 30) rt.burst(p.clone().add(new (T().Vector3)(0, -2, 0)), 'sparks');
      rt.shakeAmt = 0.15; rt.shakeDur = rt.shakeT = 0.1;
      rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
      if (p.y > st.home.y + (+c.height || 420) || st.t > 16) { if (K9.comicBoom) K9.comicBoom(rt, p.clone(), 14); n.visible = false; st.t = -1; st.lift = false; st.speed = 0; st.dead = 30; if (me) { K.exitCar(rt); if (K9.startDrop) K9.startDrop(rt, p.x, p.z, p.y); banner(rt, '💥 OUT OF FUEL! 🪂', 2); } }
    },
    always: true,
    interact(rt, o, c, st) { if (st.dead || st.t >= 0) { if (rt.kit.driving && rt.kit.driving.o === o && st.t < 3) { K.exitCar(rt); st.t = -1; } return; } enter(rt, o, c, st, 'RocketRide'); st.t = 0; },
    prompt: (rt, o, c, st) => rt.kit.driving ? 'Bail out' : (c.prompt || 'Board the rocket')
  });
  K.def('HotAirBalloon', {
    label: 'Hot-air balloon', cat: 'Vehicles', icon: '🎈', color: '#ff7a1a',
    desc: 'Press E to climb into the basket. Space = burner (go up), Shift = let air out (go down), WASD = drift. Slow, peaceful… until you jump out.',
    defaults: { prompt: 'Climb into the basket' }, fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }],
    init(rt, o, c, st) { st.vel = new (T().Vector3)(); measure(o, st); st.speed = 0; },
    update(rt, o, c, st, dt) {
      const d = rt.kit.driving, me = d && d.o === o, k = me ? keys(rt) : {}, n = o.node, p = n.getWorldPosition(new (T().Vector3)()), ground = gh(p.x, p.z) + st.bottom;
      if (!me && p.y <= ground + 0.3) return;
      const yaw = rt.player && rt.player.ctrl ? rt.player.ctrl.yaw : 0, fw = new (T().Vector3)(-Math.sin(yaw), 0, -Math.cos(yaw)), rg = new (T().Vector3)(-fw.z, 0, fw.x);
      const want = fw.multiplyScalar(((k.f ? 1 : 0) - (k.b ? 1 : 0)) * 6).addScaledVector(rg, ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * 6); want.y = me ? (k.up ? 4 : k.dn ? -4 : -0.6) : -2;
      st.vel.lerp(want, Math.min(1, dt * 0.6)); p.addScaledVector(st.vel, dt); if (p.y < ground) { p.y = ground; st.vel.y = 0; } p.y = Math.min(p.y, 300); st.speed = st.vel.length();
      if (k.up && Math.random() < dt * 20) rt.burst(p.clone().add(new (T().Vector3)(0, 3, 0)), 'sparks');
      n.rotation.z = Math.sin(performance.now() / 900) * 0.04; rt.setWorldPos(o, new L.Vec(p.x, p.y, p.z), true); if (me) setPlayerTo(rt, p);
    },
    always: true,
    interact(rt, o, c, st) { if (rt.kit.driving && rt.kit.driving.o === o) { K.exitCar(rt); } else enter(rt, o, c, st, 'HotAirBalloon'); },
    prompt: (rt, o, c) => rt.kit.driving ? 'Jump out' : (c.prompt || 'Climb into the basket')
  });

  /* ---------------- silly horns (H while driving) ---------------- */
  const HORNS = new Set(['honk', 'clown', 'kazoo', 'airhorn', 'quack', 'moo', 'fart', 'bell', 'boing', 'dolphin', 'cluck', 'bark', 'waah', 'wahoo', 'slideUp', 'yay', 'tada', 'squeak', 'ding', 'scratch']);
  K8.onHorn = (rt, d) => { if (!rt.k9 || !rt.k9.me) return false; const h = d && d.c && d.c.horn; if (!h || !HORNS.has(h)) return false; sfx(rt, h, 1); return true; };

  /* ---------------- wiring it all up ---------------- */
  K9.menuExtras = K9.menuExtras || [];
  K9.menuExtras.push({ label: '👕 Customise', sub: 'Hot dogs, bananas, crowns…', color: '#ffd1e8', fn: rt => wardrobe(rt) }, { label: '📖 Story mode', sub: 'Pick a world, then press J', color: '#c9f1ee', fn: rt => { toast(rt, 'Pick a world first, then press J for the story!', 3); } });
  K.hook('key', (rt, key) => {
    const s = rt.k11; if (s && s.cutKey) return s.cutKey(key);
    if (!rt.k9 || !rt.k9.me || !rt.kit || rt.kit.chatInput || rt.ended) return false;
    if (rt.k9.menu) { return false; }
    if (s && s.wardrobe) { if (key === 'escape' || key === 'k') { closeWardrobe(rt); return true; } return true; }
    if (s && (s.shop || s.storyEl)) { if (key === 'escape') { if (s.shop) { s.shop.remove(); s.shop = null; } if (s.storyEl) { s.storyEl.remove(); s.storyEl = null; } return true; } return true; }
    if (rt.kit.modal) return false;
    if (key === 'k') { wardrobe(rt); return true; }
    if (key === 'j') { storyMenu(rt); return true; }
    if (key === 'y') { const s2 = S11(rt); s2.timerOn = !s2.timerOn; store.set('timer', s2.timerOn); return true; }
    return false;
  });
  K.hook('post', (rt, dt) => {
    const s = rt.k11; if (!rt.k9 || !rt.k9.me) return; const s2 = S11(rt);
    try {
      if (s2.worldStart === undefined) s2.worldStart = rt.time;
      if (!s2.pickInit && rt.k10 && rt.k10.w) { s2.pickInit = true; spawnPickups(rt, s2); }
      powersTick(rt, dt, ppos(rt)); timerTick(rt);
      if (s2.cutTick) s2.cutTick(dt);
      if (s2.wardrobe && rt.k9.ch) { s2.wcam += dt; const THREE = T(), ch = rt.k9.ch, f = ch.torso.position.clone(), yaw = ch.st ? ch.st.yaw : 0, a = yaw + 0.5 + Math.sin(s2.wcam * 0.4) * 0.3, cp = f.clone().add(V3(Math.sin(a) * 3.6, 0.9, Math.cos(a) * 3.6)); rt.k9.cut = { pose: { pos: cp, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cp, f.clone().add(V3(-Math.cos(a) * 0.9, 0.3, Math.sin(a) * 0.9)), V3(0, 1, 0))), fov: 50, key: 'k11ward', blend: 0.5, blendBack: 0.5 } }; }
    } catch (e) { console.error(e); }
    void s;
  });
  function spawnPickups(rt, s) {
    const THREE = T(), ids = Object.keys(POWERS), R = K10.rng ? K10.rng(4242) : Math.random, places = (K8.PLACES || []).slice(1);
    const spots = places.map(p => [p.x + (R() - 0.5) * 16, p.z + (R() - 0.5) * 16]);
    for (let i = 0; i < 30; i++) spots.push([(R() - 0.5) * 1500, (R() - 0.5) * 1500]);
    spots.forEach(([x, z], i) => { const y = K10.groundAt ? K10.groundAt(x, z) : gh(x, z); if (y < -0.2 && x < 1200) return; const id = ids[i % ids.length], m = new THREE.Group(); const icon = K10.signTex ? null : null; void icon; K9.part(m, 's', '#ffffff', [0, 0, 0], 0.55, null, 'glass'); K9.part(m, 'ring', '#ffd166', [0, 0, 0], 0.62, [Math.PI / 2, 0, 0], 'glow'); const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.font = '96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(POWERS[id].icon, 64, 70); const tx = new THREE.CanvasTexture(cv); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx })); sp.scale.set(0.8, 0.8, 1); m.add(sp); m.position.set(x, y + 1.4, z); rt.scene.add(m); s.pickups.push({ id, x, z, y, m, back: 0 }); });
  }
  K.hook('dispose', rt => { const s = rt.k11; if (!s) return; for (const el of [s.wardrobe, s.shop, s.storyEl, s.timerEl]) if (el) el.remove(); if (rt.kit && rt.kit.ui) rt.kit.ui.classList.remove('k11-bars'); rt.k11 = null; });
  K.command((rt, def) => {
    def('givePowerUp', (ctx, t, a) => givePower(rt, String(a[0] || 'rocket')), { global: true });
    def('openWardrobe', () => wardrobe(rt), { global: true });
    def('storyChapter', (ctx, t, a) => startChapter(rt, Math.max(0, (+a[0] || 1) - 1), true), { global: true });
  });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit11', fn: FizzKit11Module });
FizzKit11Module(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
