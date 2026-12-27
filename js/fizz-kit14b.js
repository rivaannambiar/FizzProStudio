/*!
 * Fizz Studio — kit 14 (part B): more new game systems, every one controllable from code.
 *  - Action-adventure combat: melee combo with pogo, dash, ability pick-ups, crawling and flying enemies, benches
 *  - Clones: record yourself, then a clone repeats what you did (and holds down pressure plates)
 *  - Survival: trees and rocks to harvest, crafting recipes, a crafting bench
 *  - Bumper Bots: customisable robots that punch, dash, teleport, roll, shield and ground-pound (online too), and an arena
 *  - Seekers that hunt for hiders, and a camouflage score (for painting yourself to hide)
 *  - Neighbour helpers: item locks (crowbar on boards), noises from code
 *  - Performance boost for huge worlds: draw distance and automatic instancing of repeated objects
 */
(function (root) {
'use strict';
function FizzKit14bModule(Fizz) {
  'use strict';
  const K = Fizz.Kit, L = Fizz.Lang, K14 = Fizz.Kit14; if (!K || !K.def || !K14) return;
  const { T, C, clamp, lerp, play, pick, S, wpos, Cm, Fn } = K14;
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const flat = v => { const n = Math.hypot(v.x, v.z) || 1; return { x: v.x / n, z: v.z / n }; };
  const playerFacing = rt => { const THREE = T(); if (rt.player && rt.player.pc && rt.player.pc.view === 'first' && rt.camera) { const d = rt.camera.getWorldDirection(new THREE.Vector3()); return flat({ x: d.x, z: d.z }); } const f = rt.forwardOf(rt.player); return flat({ x: f.x, z: f.z }); };
  const castDown = (rt, x, y, z, len, skip) => { const CANNON = C(), r = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(x, y, z), new CANNON.Vec3(x, y - len, z), { skipBackfaces: true }, r); return r.hasHit && r.body !== skip ? r : null; };
  const castTo = (rt, a, b, skip) => { const CANNON = C(), r = new CANNON.RaycastResult(); rt.world.raycastClosest(new CANNON.Vec3(a.x, a.y, a.z), new CANNON.Vec3(b.x, b.y, b.z), { skipBackfaces: true }, r); return r.hasHit && r.body !== skip ? r : null; };
  const toast = (rt, t) => { try { K.toast(rt, t); } catch (e) { rt.showMessage(t, 2); } };

  /* =====================================================================
   * HURTING THE PLAYER (with a moment of safety after each hit)
   * ===================================================================== */
  K14.hurtPlayer = function (rt, dmg, from, push) {
    const pl = rt.player, s = S(rt); if (!pl || pl.destroyed || rt.ended) return;
    if (s.safeT && rt.time < s.safeT) return; s.safeT = rt.time + 0.9;
    if (K.entry(pl, 'Health')) try { K.damage(rt, pl, dmg); } catch (e) { /* */ } else rt.vm.broadcast('player hurt', dmg);
    if (from) { const q = wpos(pl), d = flat({ x: q.x - from.x, z: q.z - from.z }), p = push === undefined ? 9 : push; K14.knock(rt, d.x * p, p * 0.7, d.z * p, 0.3); }
    rt.shakeAmt = Math.max(rt.shakeAmt || 0, 0.35); rt.shakeDur = rt.shakeT = 0.25; play('hurt');
    const m = pl.node.userData.mesh; if (m) { let n = 0; const iv = setInterval(() => { if (pl.destroyed) { clearInterval(iv); return; } m.visible = !m.visible; if (++n > 8) { m.visible = true; clearInterval(iv); } }, 90); }
  };
  const touchingPlayer = (rt, o, extra) => { if (!rt.player || rt.player.destroyed) return false; const THREE = T(), a = new THREE.Box3().setFromObject(o.node).expandByScalar(extra || 0.1), b = new THREE.Box3().setFromObject(rt.player.node); return a.intersectsBox(b); };

  /* =====================================================================
   * HITTING THINGS (melee, punches): Health, Destructible, Breakable, Harvestable, bots
   * ===================================================================== */
  K14.hitObject = function (rt, o, dmg, dir, power) {
    let hit = false;
    if (K.entry(o, 'Health')) { try { K.damage(rt, o, dmg); } catch (e) { /* */ } hit = true; }
    if (K.entry(o, 'Harvestable')) { K14.harvestHit(rt, o); hit = true; }
    const de = K.entry(o, 'Destructible'); if (de && !de.st.broken) { de.st.hp = (de.st.hp === undefined ? 3 : de.st.hp) - 1; if (de.st.hp <= 0) { const q = wpos(o); K14.shatter(rt, o, null, { x: q.x - dir.x, y: q.y, z: q.z - dir.z, p: 8 }); } hit = true; }
    if (K.entry(o, 'Breakable') && Fizz.Kit7 && Fizz.Kit7.smash) { Fizz.Kit7.smash(rt, o); hit = true; }
    const bb = K.entry(o, 'BumperBot'); if (bb) { K14.botKnock(rt, o, bb, dir.x * power, power * 0.45, dir.z * power, rt.player); hit = true; }
    if (o.netId && rt.net) { K.netSend(rt, '__k14bump', { to: o.netId, x: dir.x * power, y: power * 0.45, z: dir.z * power, from: rt.net.id }); hit = true; }
    if (o.body && o.body.type === C().Body.DYNAMIC && !bb) { const m = o.body.mass || 1; o.body.wakeUp && o.body.wakeUp(); o.body.applyImpulse(new (C().Vec3)(dir.x * power * m * 0.6, power * 0.3 * m, dir.z * power * m * 0.6), o.body.position); hit = true; }
    if (hit) rt.vm.broadcast('hit', o.name);
    return hit;
  };
  function targetsInFront(rt, from, dir, range, arc, skip) {
    const out = [], cosA = Math.cos((arc || 120) * Math.PI / 360);
    for (const o of rt.objects) {
      if (o.destroyed || o === skip || o === rt.player || o.visible === false) continue;
      if (!(K.entry(o, 'Health') || K.entry(o, 'Harvestable') || K.entry(o, 'Destructible') || K.entry(o, 'Breakable') || K.entry(o, 'BumperBot') || o.netId || (o.body && o.body.type === C().Body.DYNAMIC))) continue;
      const THREE = T(), box = new THREE.Box3().setFromObject(o.node), c2 = box.getCenter(new THREE.Vector3()); const cp = box.clampPoint(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3());
      const dx = c2.x - from.x, dz = c2.z - from.z, d = cp.distanceTo(new THREE.Vector3(from.x, from.y, from.z)); if (d > range) continue;
      const n = Math.hypot(dx, dz) || 1; if ((dx * dir.x + dz * dir.z) / n < cosA && d > 0.6) continue;
      out.push(o);
    }
    return out;
  }
  function slashFx(rt, pos, dir, flip, color) {
    const THREE = T(), m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 24, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color: color || '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
    m.position.set(pos.x + dir.x * 0.9, pos.y, pos.z + dir.z * 0.9); m.rotation.set(Math.PI / 2 + (flip ? 0.5 : -0.5), 0, -Math.atan2(dir.z, dir.x) + Math.PI * 0.05); m.raycast = () => {}; rt.scene.add(m);
    let t = 0; const step = () => { t += 1 / 60; m.scale.setScalar(1 + t * 3); m.material.opacity = Math.max(0, 0.9 - t * 6); m.rotation.z += 0.25 * (flip ? -1 : 1); if (t < 0.16 && !rt.ended) requestAnimationFrame(step); else { rt.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }; step();
  }

  /* =====================================================================
   * ABILITIES (unlock with pick-ups or code)
   * ===================================================================== */
  const ABILITIES = ['dash', 'doubleJump', 'wallJump', 'wallRun', 'ledgeGrab', 'slide', 'superJump', 'pogo', 'clone'];
  K14.unlock = function (rt, ab, quiet) {
    const s = S(rt), a = ABILITIES.find(x => norm(x) === norm(ab)) || String(ab); s.abilities.add(norm(a));
    const pl = rt.player;
    if (pl) {
      if (norm(a) === 'doublejump' && pl.pc) pl.pc.doubleJump = true;
      if (norm(a) === 'superjump' && pl.ctrl) pl.ctrl.jumpHeight = (pl.ctrl.jumpHeight || 1.5) * 1.6;
      const pk = K.entry(pl, 'ParkourMoves'); if (pk) { const key = { walljump: 'wallJump', wallrun: 'wallRun', ledgegrab: 'ledgeGrab', slide: 'slide' }[norm(a)]; if (key) pk.c[key] = true; }
    }
    if (!quiet) rt.vm.broadcast('unlocked', a);
  };
  K14.has = (rt, ab) => S(rt).abilities.has(norm(ab));
  /** Variables: your own values on any object. Scripts read and change them with Name.value (or me.value). */
  K14.parseVars = function (text) {
    const out = new Map();
    for (const raw of String(text || '').split('\n')) {
      const line = raw.replace(/#.*$/, '').trim(); if (!line) continue;
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|:)?\s*(.*)$/); if (!m) continue;
      let v = m[2].trim();
      if (v === '') v = 0;
      else if (/^-?\d+(\.\d+)?$/.test(v)) v = +v;
      else if (/^(yes|true|on)$/i.test(v)) v = true;
      else if (/^(no|false|off)$/i.test(v)) v = false;
      else if (/^\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)$/.test(v)) { const n = v.slice(1, -1).split(',').map(Number); v = new L.Vec(n[0], n[1], n[2]); }
      else if (/^".*"$|^'.*'$/.test(v)) v = v.slice(1, -1);
      out.set(m[1].toLowerCase(), { name: m[1], v });
    }
    return out;
  };
  K.def('Variables', {
    label: 'Variables', cat: 'Logic', icon: '🔢', color: '#5cc8ff',
    desc: 'Your own values on this object, one per line, like  health = 100  or  name = "Bob"  or  open = no. Any script can read and change them: Door.open = yes, or me.health from this object\'s own scripts. Other parts can use them too: type {gold} or {Chest.gold} in a text box, like a Keypad code.',
    defaults: { list: 'health = 100\nspeed = 3\nnickname = "Bob"\nfriendly = yes' },
    fields: [{ k: 'list', label: 'Variables (one per line)', type: 'textarea' }],
    always: true,
    init(rt, o, c) { const m = K14.parseVars(c.list); if (!o.objVars) o.objVars = new Map(); for (const [k, v] of m) o.objVars.set(k, v); }
  });

  K.def('AbilityPickup', {
    label: 'Ability pick-up', cat: 'Combat', icon: '✨', color: '#ffd23f',
    desc: 'Touch it to learn a new move: dash, double jump, wall jump, wall run, ledge grab, slide, super jump, pogo or clone. Shows a title, then disappears. Sends the message "unlocked".',
    defaults: { ability: 'dash', title: 'Shadow Dash', text: 'Press Q to dash, even in the air.', spin: true },
    fields: [{ k: 'ability', label: 'Ability', type: 'select', options: () => ABILITIES.map(a => [a, a]) }, { k: 'title', label: 'Title', type: 'text' }, { k: 'text', label: 'How to use it', type: 'text' }, { k: 'spin', label: 'Spin and bob', type: 'bool' }],
    init(rt, o, c, st) { st.y0 = o.node.position.y; st.t = Math.random() * 6; },
    update(rt, o, c, st, dt) {
      st.t += dt; if (c.spin !== false) { o.node.rotation.y += dt * 1.6; o.node.position.y = st.y0 + Math.sin(st.t * 2) * 0.15; }
      if (!st.got && touchingPlayer(rt, o, 0.3)) { st.got = true; K14.unlock(rt, c.ability); play('powerup'); try { rt.burst(rt.posOf(o), 'magic'); } catch (e) { /* */ } bigTitle(rt, c.title || c.ability, c.text || ''); rt.destroyObj(o); }
    }
  });
  function bigTitle(rt, title, sub) {
    const s = S(rt); if (!s.ui) { s.ui = document.createElement('div'); s.ui.className = 'k14-ui'; rt.kit.ui.appendChild(s.ui); css(); }
    const d = document.createElement('div'); d.className = 'k14-title'; const b = document.createElement('b'); b.textContent = title; const sm = document.createElement('small'); sm.textContent = sub; d.append(b, sm); s.ui.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3300);
  }
  let cssDone = false;
  function css() { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = `
.k14-ui{position:absolute;inset:0;pointer-events:none;font-family:Nunito,system-ui,sans-serif}
.k14-title{position:absolute;left:50%;top:28%;transform:translate(-50%,-50%);text-align:center;color:#fff;text-shadow:0 4px 0 #0008;animation:k14in .5s}
.k14-title b{display:block;font:400 54px 'Lilita One',sans-serif;letter-spacing:1px}.k14-title small{font:800 18px Nunito,sans-serif;opacity:.9}
.k14-title.out{opacity:0;transition:opacity .7s}@keyframes k14in{from{opacity:0;transform:translate(-50%,-40%) scale(.9)}}
.k14-board{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:8px;pointer-events:none}
.k14-chip{background:#1b1340dd;border:3px solid #fff3;border-radius:14px;padding:4px 10px;color:#fff;font:800 13px Nunito,sans-serif;text-align:center;min-width:70px}.k14-chip b{display:block;font:400 22px 'Lilita One',sans-serif}.k14-chip.out{opacity:.35}
.k14-modal{position:absolute;inset:0;display:grid;place-items:center;background:#0008;pointer-events:auto}
.k14-card{background:#fff8ec;color:#2a1a40;border:5px solid #2a1a40;border-radius:22px;padding:16px 20px;min-width:300px;max-width:min(520px,92vw);max-height:80vh;overflow:auto;box-shadow:0 10px 0 #2a1a40}
.k14-card h3{margin:0 0 8px;font:400 28px 'Lilita One',sans-serif}.k14-rec{display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:2px dashed #ccc;padding:8px 0}
.k14-rec button,.k14-card>button{border:3px solid #2a1a40;border-radius:12px;background:#3ddc84;font:400 18px 'Lilita One',sans-serif;padding:4px 14px;cursor:pointer;color:#2a1a40}.k14-rec button:disabled{background:#ddd;cursor:default}
.k14-camo{position:absolute;left:14px;bottom:14px;background:#1b1340dd;color:#fff;border-radius:14px;padding:6px 12px;font:800 14px Nunito,sans-serif}.k14-camo i{display:block;height:8px;border-radius:9px;background:linear-gradient(90deg,#ff4f5a,#ffd23f,#3ddc84);margin-top:4px}`; document.head.appendChild(st); }
  K14.bigTitle = bigTitle; K14.css = css;

  /* =====================================================================
   * MELEE (slash combo, pogo) and DASH
   * ===================================================================== */
  K.def('MeleeAttack', {
    label: 'Melee attack (player)', cat: 'Combat', icon: '⚔️', color: '#ff4f5a',
    desc: 'Press F (or click) to slash in front of you: hurts Health, smashes Destructibles and Breakables, chops Harvestables, knocks things back. Hold S and slash in the air to bounce off enemies below (pogo). Sends "hit".',
    defaults: { key: 'f', mouse: true, damage: 25, range: 2.4, arc: 140, knockback: 9, cooldown: 0.32, pogo: true, color: '#ffffff' },
    fields: [{ k: 'key', label: 'Key', type: 'key' }, { k: 'mouse', label: 'Click also slashes', type: 'bool' }, { k: 'damage', label: 'Damage', type: 'number', step: 1, min: 0 }, { k: 'range', label: 'Reach (m)', type: 'number', step: 0.1, min: 0.5 }, { k: 'arc', label: 'Swing width (°)', type: 'number', step: 5, min: 20 }, { k: 'knockback', label: 'Knock back', type: 'number', step: 1, min: 0 }, { k: 'cooldown', label: 'Time between slashes', type: 'number', step: 0.02, min: 0.05 }, { k: 'pogo', label: 'Pogo (S + slash in the air)', type: 'bool' }, { k: 'color', label: 'Slash colour', type: 'color' }],
    init(rt, o, c, st) { st.cool = 0; st.flip = false; },
    update(rt, o, c, st, dt) {
      st.cool -= dt; if (o !== rt.player || rt.ended || (rt.inputBlocked && rt.inputBlocked())) return;
      const key = L.normalizeKey(c.key || 'f');
      if (!(rt.pressedNow.has(key) || (c.mouse !== false && rt.pressedNow.has('mouse') && (document.pointerLockElement || rt.player.pc && rt.player.pc.view !== 'first'))) || st.cool > 0) return;
      st.cool = +c.cooldown || 0.32; st.flip = !st.flip; play('whoosh', 0.6);
      const p = wpos(o), down = rt.keys.has('s') && o.ctrl && !o.ctrl.grounded && c.pogo !== false;
      const dir = playerFacing(rt), at = { x: p.x, y: p.y, z: p.z };
      if (down) {
        slashFx(rt, { x: p.x, y: p.y - 0.8, z: p.z }, { x: 0, z: 0.01 }, st.flip, c.color);
        const below = targetsInFront(rt, { x: p.x, y: p.y - 1.2, z: p.z }, { x: 0, z: 1 }, (+c.range || 2.4) * 0.8, 360, o);
        let any = false; for (const t of below) if (wpos(t).y < p.y) { any = K14.hitObject(rt, t, +c.damage || 25, { x: 0, z: 0 }, 3) || any; }
        if (any || castDown(rt, p.x, p.y - 0.5, p.z, 1.6, o.body)) { if (any) { o.body.velocity.y = Math.sqrt(2 * Math.abs(rt.world.gravity.y || 18) * 2.2); play('jump', 0.7); } }
        return;
      }
      slashFx(rt, at, dir, st.flip, c.color);
      for (const t of targetsInFront(rt, at, dir, +c.range || 2.4, +c.arc || 140, o)) K14.hitObject(rt, t, +c.damage || 25, dir, +c.knockback || 9);
    }
  });
  K.def('Dash', {
    label: 'Dash (player)', cat: 'Combat', icon: '💨', color: '#5cc8ff',
    desc: 'Press Q to dash forward, even in the air. Can need the "dash" ability first (from an Ability pick-up).',
    defaults: { key: 'q', speed: 22, time: 0.18, cooldown: 0.55, airDashes: 1, needsAbility: false },
    fields: [{ k: 'key', label: 'Key', type: 'key' }, { k: 'speed', label: 'Speed', type: 'number', step: 1, min: 1 }, { k: 'time', label: 'Length (s)', type: 'number', step: 0.02, min: 0.05 }, { k: 'cooldown', label: 'Cooldown (s)', type: 'number', step: 0.05, min: 0 }, { k: 'airDashes', label: 'Dashes in the air', type: 'number', step: 1, min: 0 }, { k: 'needsAbility', label: 'Needs the "dash" ability', type: 'bool' }],
    init(rt, o, c, st) { st.cool = 0; st.air = 0; },
    update(rt, o, c, st, dt) {
      st.cool -= dt; if (o !== rt.player || !o.ctrl || rt.ended || (rt.inputBlocked && rt.inputBlocked())) return;
      if (o.ctrl.grounded) st.air = 0;
      if (!rt.pressedNow.has(L.normalizeKey(c.key || 'q')) || st.cool > 0) return;
      if (c.needsAbility && !K14.has(rt, 'dash')) return;
      if (!o.ctrl.grounded) { if (st.air >= (+c.airDashes || 0)) return; st.air++; }
      st.cool = +c.cooldown || 0.55; const d = o.ctrl.idle ? playerFacing(rt) : flat({ x: o.body.velocity.x, z: o.body.velocity.z });
      K14.knock(rt, d.x * (+c.speed || 22), 0, d.z * (+c.speed || 22), +c.time || 0.18, { keep: true, noGravity: true }); o.body.velocity.y = 0.5;
      play('whoosh'); try { rt.burst(wpos(o), 'dust'); } catch (e) { /* */ } rt.vm.broadcast('dash');
    }
  });

  /* =====================================================================
   * ENEMIES: crawlers turn at walls and edges; flyers hover and swoop
   * ===================================================================== */
  K.def('Crawler', {
    label: 'Crawler enemy', cat: 'Combat', icon: '🐛', color: '#ff4f5a',
    desc: 'Walks forward and turns round at walls and edges. Hurts the player on touch. Give it a Rigidbody and Health so you can beat it.',
    defaults: { speed: 2.2, damage: 20, chase: 0, push: 9 },
    fields: [{ k: 'speed', label: 'Speed', type: 'number', step: 0.1, min: 0 }, { k: 'damage', label: 'Damage on touch', type: 'number', step: 1, min: 0 }, { k: 'chase', label: 'Chases when closer than (m, 0 = never)', type: 'number', step: 0.5, min: 0 }, { k: 'push', label: 'Pushes the player', type: 'number', step: 1, min: 0 }],
    init(rt, o, c, st) { const f = rt.forwardOf(o); st.dir = flat({ x: f.x, z: f.z }); st.turnT = 0; if (o.body) { o.body.fixedRotation = true; o.body.updateMassProperties(); } },
    update(rt, o, c, st, dt) {
      if (!o.body || rt.ended) return; st.turnT -= dt;
      const p = o.body.position, THREE = T(), box = new THREE.Box3().setFromObject(o.node), half = Math.max(0.3, (box.max.x - box.min.x) * 0.5), mid = (box.min.y + box.max.y) / 2;
      if (+c.chase && rt.player) { const q = wpos(rt.player), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < +c.chase && Math.abs(q.y - p.y) < 2) st.dir = flat({ x: q.x - p.x, z: q.z - p.z }); }
      const ahead = { x: p.x + st.dir.x * (half + 0.25), y: mid, z: p.z + st.dir.z * (half + 0.25) };
      const wall = castTo(rt, { x: p.x, y: mid, z: p.z }, ahead, o.body), ground = castDown(rt, ahead.x, mid, ahead.z, (mid - box.min.y) + 0.6, o.body);
      if ((wall || !ground) && st.turnT <= 0) { st.dir = { x: -st.dir.x, z: -st.dir.z }; st.turnT = 0.4; }
      o.body.velocity.x = st.dir.x * (+c.speed || 2.2); o.body.velocity.z = st.dir.z * (+c.speed || 2.2);
      o.node.rotation.y = Math.atan2(st.dir.x, st.dir.z); o.body.quaternion.copy(o.node.quaternion);
      if (+c.damage && touchingPlayer(rt, o, 0.08)) K14.hurtPlayer(rt, +c.damage, wpos(o), +c.push);
    }
  });
  K.def('FlyerEnemy', {
    label: 'Flying enemy', cat: 'Combat', icon: '🦇', color: '#ff4f5a',
    desc: 'Hovers in the air, swoops at the player when close, flies home when far. Hurts on touch. Give it a Rigidbody and Health.',
    defaults: { speed: 4, range: 9, damage: 20, bob: 0.4, push: 8 },
    fields: [{ k: 'speed', label: 'Speed', type: 'number', step: 0.1, min: 0 }, { k: 'range', label: 'Notices you from (m)', type: 'number', step: 0.5, min: 1 }, { k: 'damage', label: 'Damage on touch', type: 'number', step: 1, min: 0 }, { k: 'bob', label: 'Bob up and down', type: 'number', step: 0.1, min: 0 }, { k: 'push', label: 'Pushes the player', type: 'number', step: 1, min: 0 }],
    init(rt, o, c, st) { st.home = wpos(o); st.t = Math.random() * 9; if (o.body) { o.body.fixedRotation = true; o.body.updateMassProperties(); o.body.linearDamping = 0.6; } },
    update(rt, o, c, st, dt) {
      if (!o.body || rt.ended) return; st.t += dt; const p = o.body.position, m = o.body.mass, g = rt.world.gravity;
      o.body.force.x -= g.x * m; o.body.force.y -= g.y * m; o.body.force.z -= g.z * m;
      let tx = st.home.x, ty = st.home.y + Math.sin(st.t * 2) * (+c.bob || 0), tz = st.home.z;
      if (rt.player && !rt.player.destroyed) { const q = wpos(rt.player); if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < (+c.range || 9)) { tx = q.x; ty = q.y + 0.6; tz = q.z; } }
      const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz) || 1, sp = Math.min(+c.speed || 4, d * 2);
      o.body.velocity.set(lerp(o.body.velocity.x, dx / d * sp, dt * 3), lerp(o.body.velocity.y, dy / d * sp, dt * 3), lerp(o.body.velocity.z, dz / d * sp, dt * 3));
      if (Math.hypot(dx, dz) > 0.2) { o.node.rotation.y = Math.atan2(dx, dz); o.body.quaternion.copy(o.node.quaternion); }
      if (+c.damage && touchingPlayer(rt, o, 0.08)) K14.hurtPlayer(rt, +c.damage, wpos(o), +c.push);
    }
  });
  K.def('Bench', {
    label: 'Bench (rest & save)', cat: 'Combat', icon: '🪑', color: '#3ddc84',
    desc: 'Press E to rest: heals the player fully and becomes the place you come back to. Sends "rested". In code: respawnAtBench.',
    defaults: { prompt: 'Rest', heal: true, message: 'rested' },
    fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'heal', label: 'Heal fully', type: 'bool' }, { k: 'message', label: 'Send message', type: 'text' }],
    prompt: (rt, o, c) => c.prompt || 'Rest', range: 2.4,
    interact(rt, o, c) {
      const s = S(rt), q = wpos(o); s.bench = { x: q.x, y: q.y + 1.2, z: q.z };
      if (c.heal !== false && rt.player && K.entry(rt.player, 'Health')) try { K.heal(rt, rt.player, 99999); } catch (e) { /* */ }
      play('powerup'); try { rt.burst(q, 'magic'); } catch (e) { /* */ } toast(rt, '🪑 Rested. You\'ll come back here.'); if (c.message) rt.vm.broadcast(c.message);
    }
  });
  K14.respawn = function (rt) {
    const s = S(rt), pl = rt.player; if (!pl) return;
    const at = s.bench || s.start || (s.start = (() => { const q = wpos(pl); return { x: q.x, y: q.y, z: q.z }; })());
    rt.setWorldPos(pl, new L.Vec(at.x, at.y, at.z)); if (pl.body) pl.body.velocity.set(0, 0, 0);
    if (K.entry(pl, 'Health')) try { K.heal(rt, pl, 99999); } catch (e) { /* */ }
  };
  K.hook('post', rt => { const s = rt.k14 || S(rt); if (!s.start && rt.player && rt.time > 0.2) { const q = wpos(rt.player); s.start = { x: q.x, y: q.y, z: q.z }; } });

  /* =====================================================================
   * CLONES: record yourself, then a clone repeats it (and holds plates down)
   * ===================================================================== */
  function ghostMesh(rt) {
    const THREE = T(), src = rt.player && (rt.player.node.userData.mesh || rt.player.node);
    let m; try { m = src.clone(true); } catch (e) { m = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1, 4, 8)); }
    const mat = new THREE.MeshStandardMaterial({ color: '#5cf2ff', emissive: '#1aa3c8', emissiveIntensity: 0.6, transparent: true, opacity: 0.55, depthWrite: false });
    m.traverse(n => { if (n.isMesh) { n.material = mat; n.castShadow = false; } n.raycast = () => {}; });
    const g = new THREE.Group(); g.add(m); if (src !== rt.player.node) m.position.set(0, 0, 0); rt.scene.add(g); return g;
  }
  K14.startRecording = function (rt) { const s = S(rt); s.rec = { t: 0, frames: [] }; rt.vm.broadcast('recording'); };
  K14.stopRecording = function (rt) { const s = S(rt); if (!s.rec) return false; s.lastRec = s.rec.frames; s.rec = null; rt.vm.broadcast('recorded'); return true; };
  K14.spawnClone = function (rt, max) {
    const s = S(rt); if (s.rec) K14.stopRecording(rt); if (!s.lastRec || s.lastRec.length < 2) return false;
    while (s.ghosts.length >= (max || 3)) { const g = s.ghosts.shift(); rt.scene.remove(g.mesh); }
    const g = { mesh: ghostMesh(rt), frames: s.lastRec, t: 0 }; s.ghosts.push(g); play('powerup'); rt.vm.broadcast('clone'); return true;
  };
  K14.clearClones = rt => { const s = S(rt); for (const g of s.ghosts) rt.scene.remove(g.mesh); s.ghosts = []; };
  K.hook('post', (rt, dt) => {
    const s = rt.k14; if (!s) return;
    if (s.rec && rt.player) { s.rec.t += dt; const q = wpos(rt.player); s.rec.frames.push({ t: s.rec.t, x: q.x, y: q.y, z: q.z, r: rt.player.node.rotation.y }); if (s.rec.t > (s.recMax || 10)) K14.stopRecording(rt); }
    for (const g of s.ghosts) { g.t += dt; const f = g.frames; let i = 0; while (i < f.length - 1 && f[i + 1].t < g.t) i++; const a = f[i], b = f[Math.min(f.length - 1, i + 1)], k = b.t > a.t ? clamp((g.t - a.t) / (b.t - a.t), 0, 1) : 0; g.mesh.position.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)); g.mesh.rotation.y = lerp(a.r, b.r, k); }
  });
  K.def('CloneRecorder', {
    label: 'Clone recorder (player)', cat: 'Puzzles', icon: '👥', color: '#5cf2ff',
    desc: 'Press G to start recording yourself, G again to stop. Press H and a see-through clone repeats what you did, then waits there (it can hold down pressure plates). Can need the "clone" ability.',
    defaults: { recordKey: 'g', cloneKey: 'h', seconds: 10, max: 2, needsAbility: false },
    fields: [{ k: 'recordKey', label: 'Record key', type: 'key' }, { k: 'cloneKey', label: 'Clone key', type: 'key' }, { k: 'seconds', label: 'Longest recording (s)', type: 'number', step: 1, min: 1 }, { k: 'max', label: 'Clones at once', type: 'number', step: 1, min: 1 }, { k: 'needsAbility', label: 'Needs the "clone" ability', type: 'bool' }],
    update(rt, o, c) {
      if (o !== rt.player || rt.ended || (rt.inputBlocked && rt.inputBlocked())) return; const s = S(rt); s.recMax = +c.seconds || 10;
      if (c.needsAbility && !K14.has(rt, 'clone')) return;
      if (rt.pressedNow.has(L.normalizeKey(c.recordKey || 'g'))) { if (s.rec) { K14.stopRecording(rt); toast(rt, '⏹️ Recorded! Press ' + (c.cloneKey || 'h').toUpperCase() + ' for a clone.'); } else { K14.startRecording(rt); toast(rt, '⏺️ Recording… press ' + (c.recordKey || 'g').toUpperCase() + ' to stop'); } }
      if (rt.pressedNow.has(L.normalizeKey(c.cloneKey || 'h'))) { if (!K14.spawnClone(rt, +c.max || 2)) toast(rt, 'Record yourself first (' + (c.recordKey || 'g').toUpperCase() + ')'); }
    }
  });

  /* =====================================================================
   * SURVIVAL: harvest, recipes, crafting bench
   * ===================================================================== */
  K14.harvestHit = function (rt, o) {
    const e = K.entry(o, 'Harvestable'); if (!e || e.st.gone) return;
    const c = e.c, st = e.st;
    if (c.tool && K.count(rt, c.tool) <= 0) { toast(rt, 'You need a ' + c.tool + '.'); return; }
    st.hits = (st.hits || 0) + 1; play(c.sound || 'hit', 0.7); try { rt.burst(rt.posOf(o), c.effect || 'leaves'); } catch (er) { /* */ }
    st.shake = 0.25;
    if (st.hits >= (+c.hits || 3)) {
      st.hits = 0; st.gone = true; st.backAt = rt.time + (+c.respawn || 0);
      try { K.give(rt, c.item || 'Wood', +c.amount || 1); } catch (er) { /* */ }
      toast(rt, '+' + (+c.amount || 1) + ' ' + (c.item || 'Wood')); rt.vm.broadcast('harvested', c.item || 'Wood');
      rt.setVisible(o, false); if (o.body) { try { rt.world.removeBody(o.body); o.bodyOut = true; } catch (er) { /* */ } }
      if (!(+c.respawn > 0)) setTimeout(() => { if (!o.destroyed) rt.destroyObj(o); }, 0);
    }
  };
  K.def('Harvestable', {
    label: 'Harvestable (tree, rock…)', cat: 'Items & interaction', icon: '🌲', color: '#3ddc84',
    desc: 'Press E (or hit it with Melee) a few times to get items: wood from trees, stone from rocks, berries from bushes. Can need a tool. Grows back after a while. Needs an Inventory on the player.',
    defaults: { item: 'Wood', amount: 3, hits: 3, tool: '', respawn: 40, verb: 'Chop', effect: 'leaves', sound: 'hit' },
    fields: [{ k: 'item', label: 'Gives item', type: 'text' }, { k: 'amount', label: 'How many', type: 'number', step: 1, min: 1 }, { k: 'hits', label: 'Hits needed', type: 'number', step: 1, min: 1 }, { k: 'tool', label: 'Needs tool (blank = none)', type: 'text' }, { k: 'respawn', label: 'Grows back after (s, 0 = never)', type: 'number', step: 5, min: 0 }, { k: 'verb', label: 'Prompt word', type: 'text' }, { k: 'effect', label: 'Effect', type: 'select', options: () => ['leaves', 'dust', 'sparks', 'splash', 'confetti'].map(x => [x, x]) }, { k: 'sound', label: 'Sound', type: 'sound' }],
    prompt: (rt, o, c, st) => st.gone ? null : (c.verb || 'Chop') + ' (' + (c.item || 'Wood') + ')', range: 2.6,
    canInteract: ent => !ent.st.gone,
    interact(rt, o) { K14.harvestHit(rt, o); },
    init(rt, o, c, st) { st.rot = o.node.rotation.clone(); },
    update(rt, o, c, st, dt) {
      if (st.shake > 0) { st.shake -= dt; o.node.rotation.z = st.rot.z + Math.sin(st.shake * 60) * 0.06 * (st.shake / 0.25); if (st.shake <= 0) o.node.rotation.z = st.rot.z; }
      if (st.gone && +c.respawn > 0 && rt.time > st.backAt) { st.gone = false; rt.setVisible(o, true); if (o.body && o.bodyOut) { rt.world.addBody(o.body); o.bodyOut = false; } try { rt.burst(rt.posOf(o), 'sparkle'); } catch (e) { /* */ } }
    }
  });
  const parseItems = s => String(s || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean).map(x => { const m = /^(.*?)\s*[x×*]?\s*(\d+)$/i.exec(x); return m ? { item: m[1].trim(), n: +m[2] } : { item: x, n: 1 }; });
  K14.addRecipe = (rt, name, needs, makes) => { const s = S(rt); s.recipes = s.recipes.filter(r => !L.sameText(r.name, name)); s.recipes.push({ name: String(name), needs: parseItems(needs), makes: Math.max(1, +makes || 1) }); };
  K14.canCraft = (rt, name) => { const r = S(rt).recipes.find(x => L.sameText(x.name, name)); return !!r && r.needs.every(n => K.count(rt, n.item) >= n.n); };
  K14.craft = function (rt, name) {
    const r = S(rt).recipes.find(x => L.sameText(x.name, name)); if (!r) return false;
    if (!K14.canCraft(rt, name)) { toast(rt, 'Not enough for ' + r.name + ': needs ' + r.needs.map(n => n.n + ' ' + n.item).join(', ')); return false; }
    for (const n of r.needs) K.take(rt, n.item, n.n); K.give(rt, r.name, r.makes); play('powerup'); toast(rt, '🔨 Made ' + r.name + '!'); rt.vm.broadcast('crafted', r.name); return true;
  };
  K.def('CraftingBench', {
    label: 'Crafting bench', cat: 'Items & interaction', icon: '🔨', color: '#ff9d2e',
    desc: 'Press E to open a crafting menu. Recipes come from this list (one per line, like "Axe = Wood 3, Stone 2") and from addRecipe in code.',
    defaults: { prompt: 'Craft', recipes: 'Axe = Wood 3, Stone 2\nPickaxe = Wood 2, Stone 3\nRaft = Wood 10, Rope 2\nRope = Fibre 3\nTorch = Wood 1, Coal 1' },
    fields: [{ k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'recipes', label: 'Recipes', type: 'textarea' }],
    prompt: (rt, o, c) => c.prompt || 'Craft', range: 2.6,
    init(rt, o, c) { for (const line of String(c.recipes || '').split('\n')) { const m = /^\s*(.+?)\s*=\s*(.+)$/.exec(line); if (m) K14.addRecipe(rt, m[1], m[2]); } },
    interact(rt) { K14.openCrafting(rt); }
  });
  K14.openCrafting = function (rt) {
    css(); const s = S(rt); if (s.craftUI) return;
    const wrap = document.createElement('div'); wrap.className = 'k14-modal'; const card = document.createElement('div'); card.className = 'k14-card'; wrap.appendChild(card);
    rt.kit.ui.appendChild(wrap); rt.kit.modal++; s.craftUI = wrap; if (document.pointerLockElement) document.exitPointerLock();
    const close = () => { wrap.remove(); rt.kit.modal = Math.max(0, rt.kit.modal - 1); s.craftUI = null; };
    const draw = () => {
      card.innerHTML = ''; const h = document.createElement('h3'); h.textContent = '🔨 Crafting'; card.appendChild(h);
      if (!s.recipes.length) { const p = document.createElement('p'); p.textContent = 'No recipes yet.'; card.appendChild(p); }
      for (const r of s.recipes) { const row = document.createElement('div'); row.className = 'k14-rec'; const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = r.name; const sm = document.createElement('div'); sm.textContent = r.needs.map(n => K.count(rt, n.item) + '/' + n.n + ' ' + n.item).join(' · '); t.append(b, sm); const btn = document.createElement('button'); btn.textContent = 'Make'; btn.disabled = !K14.canCraft(rt, r.name); btn.onclick = () => { K14.craft(rt, r.name); draw(); }; row.append(t, btn); card.appendChild(row); }
      const x = document.createElement('button'); x.textContent = 'Close'; x.style.marginTop = '10px'; x.style.background = '#eee'; x.onclick = close; card.appendChild(x);
    };
    draw(); wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    const esc = e => { if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') { close(); removeEventListener('keydown', esc, true); } }; setTimeout(() => addEventListener('keydown', esc, true), 50);
  };

  /* =====================================================================
   * BUMPER BOTS: robots you build, that punch, dash, teleport, roll, shield, ground-pound
   * ===================================================================== */
  const BOT_BODIES = ['round', 'box', 'tall', 'wedge'], BOT_FEET = ['wheels', 'hover', 'legs', 'treads'], BOT_EYES = ['visor', 'two', 'one'], BOT_ARMS = ['gloves', 'claws', 'hammers', 'none'];
  function buildBot(rt, o, c) {
    const THREE = T(), g = new THREE.Group(), M = (col, x) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.4, metalness: 0.35 }, x || {}));
    const main = M(c.color || '#ff4f5a'), acc = M(c.accent || '#2a1a40'), glow = M('#9bf6ff', { emissive: '#4cc9f0', emissiveIntensity: 1.2 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m; };
    const body = c.body === 'box' ? add(new THREE.BoxGeometry(0.95, 0.85, 0.95), main, 0, 0.55) : c.body === 'tall' ? add(new THREE.CapsuleGeometry(0.4, 0.7, 6, 14), main, 0, 0.75) : c.body === 'wedge' ? add(new THREE.ConeGeometry(0.62, 1.1, 4), main, 0, 0.6) : add(new THREE.SphereGeometry(0.55, 22, 16), main, 0, 0.6);
    if (c.body === 'wedge') body.rotation.y = Math.PI / 4;
    if (c.eyes === 'two') { for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.11, 12, 10), glow, sx * 0.18, 0.75, 0.47); }
    else if (c.eyes === 'one') add(new THREE.SphereGeometry(0.17, 14, 12), glow, 0, 0.75, 0.46);
    else add(new THREE.BoxGeometry(0.62, 0.16, 0.12), glow, 0, 0.75, 0.47);
    const feet = c.feet || 'wheels';
    if (feet === 'wheels') for (const sx of [-1, 1]) { const w = add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16), acc, sx * 0.48, 0.22, 0); w.rotation.z = Math.PI / 2; w.userData.wheel = true; }
    else if (feet === 'hover') { const r = add(new THREE.TorusGeometry(0.42, 0.07, 8, 24), glow, 0, 0.08); r.rotation.x = Math.PI / 2; }
    else if (feet === 'legs') for (const sx of [-1, 1]) { const l = add(new THREE.BoxGeometry(0.14, 0.32, 0.14), acc, sx * 0.22, 0.12, 0); l.userData.leg = sx; }
    else for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.2, 0.26, 0.9), acc, sx * 0.45, 0.13, 0);
    const arms = [];
    if (c.arms !== 'none') for (const sx of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sx * 0.62, 0.6, 0.1); g.add(arm);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), acc); stick.rotation.x = Math.PI / 2; stick.position.z = 0.12; arm.add(stick);
      const fist = new THREE.Mesh(c.arms === 'claws' ? new THREE.ConeGeometry(0.13, 0.3, 6) : c.arms === 'hammers' ? new THREE.BoxGeometry(0.3, 0.22, 0.22) : new THREE.SphereGeometry(0.17, 14, 12), c.arms === 'gloves' ? M('#ff2d55') : acc);
      if (c.arms === 'claws') fist.rotation.x = Math.PI / 2; fist.position.z = 0.32; fist.castShadow = true; arm.add(fist); arms.push(arm);
    }
    const shield = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), new THREE.MeshBasicMaterial({ color: '#79d6ff', transparent: true, opacity: 0.25, depthWrite: false })); shield.position.y = 0.6; shield.visible = false; g.add(shield);
    g.traverse(m => { m.raycast = () => {}; });
    const mesh0 = o.node.userData.mesh; if (mesh0) mesh0.visible = false;
    // put the bot's feet where the object's bottom is
    o.node.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o.node); const lift = bb.isEmpty() ? 0 : wpos(o).y - bb.min.y;
    const ws = o.node.getWorldScale(new THREE.Vector3()); g.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); g.position.y = -lift / ws.y;
    o.node.add(g);
    if (c.hat && c.hat !== 'none') setTimeout(() => K14.wear(rt, o, c.hat, c.accent), 0);
    return { g, arms, shield, body };
  }
  function label(rt, text) { const THREE = T(), cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(1.6, 0.6, 1); sp.renderOrder = 998; sp.raycast = () => {}; sp.userData.cv = cv; setLabel(sp, text); return sp; }
  function setLabel(sp, text, color) { const cv = sp.userData.cv, g = cv.getContext('2d'); g.clearRect(0, 0, 256, 96); g.font = '400 64px "Lilita One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#1b1022'; g.strokeText(text, 128, 50); g.fillStyle = color || '#ffffff'; g.fillText(text, 128, 50); sp.material.map.needsUpdate = true; }
  const bots = rt => rt.objects.filter(o => !o.destroyed && K.entry(o, 'BumperBot'));
  K14.botKnock = function (rt, o, e, vx, vy, vz, by) {
    const st = e.st; if (st.shieldT > 0) { play('click', 0.6); return; }
    const mult = 1 + (st.dmg || 0) / 80; st.dmg = Math.min(999, (st.dmg || 0) + 7 + Math.random() * 8); if (by) st.lastHit = by;
    if (st.tag) setLabel(st.tag, Math.round(st.dmg) + '%', st.dmg > 120 ? '#ff4f5a' : st.dmg > 60 ? '#ffd23f' : '#ffffff');
    if (o === rt.player) K14.knock(rt, vx * mult, vy * mult * 0.8 + 3, vz * mult, 0.5);
    else if (o.body) { o.body.wakeUp && o.body.wakeUp(); o.body.velocity.set(o.body.velocity.x + vx * mult, Math.max(o.body.velocity.y, vy * mult * 0.8 + 3), o.body.velocity.z + vz * mult); st.stun = 0.5; }
    play('hit'); K14.comicPop(rt, pick(['BONK!', 'POW!', 'WHAM!', 'BOINK!']), wpos(o).x, wpos(o).y + 1.8, wpos(o).z, 0.6);
    rt.vm.broadcast('bumped', o.name);
  };
  K.hook('message', (rt, name, data) => { if (name !== '__k14bump' || !rt.net || !data || data.to !== rt.net.id || !rt.player) return; const e = K.entry(rt.player, 'BumperBot'); if (e) K14.botKnock(rt, rt.player, e, +data.x || 0, +data.y || 0, +data.z || 0); else K14.knock(rt, +data.x || 0, (+data.y || 0) + 3, +data.z || 0, 0.5); });
  function botAct(rt, o, c, st, act) {
    const p = wpos(o), dir = o === rt.player ? playerFacing(rt) : flat({ x: Math.sin(o.node.rotation.y), z: Math.cos(o.node.rotation.y) });
    if (act === 'punch' && st.cool.punch <= 0) {
      st.cool.punch = 0.45; st.punchT = 0.18; play('whoosh', 0.6);
      for (const t of rt.objects) { if (t === o || t.destroyed) continue; const tb = K.entry(t, 'BumperBot'); if (!tb && !t.netId && t !== rt.player) continue; const q = wpos(t), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 2.4 || (dx * dir.x + dz * dir.z) / (d || 1) < 0.25 || Math.abs(q.y - p.y) > 1.6) continue; const pw = +c.punch || 10; if (tb) K14.botKnock(rt, t, tb, dir.x * pw, pw * 0.5, dir.z * pw, o); else if (t.netId && rt.net) K.netSend(rt, '__k14bump', { to: t.netId, x: dir.x * pw, y: pw * 0.5, z: dir.z * pw }); }
    }
    if (act === 'dash' && st.cool.dash <= 0) { st.cool.dash = 1.2; const sp = +c.dash || 16; if (o === rt.player) K14.knock(rt, dir.x * sp, 0, dir.z * sp, 0.22, { keep: true }); else if (o.body) o.body.velocity.set(dir.x * sp, o.body.velocity.y, dir.z * sp); play('whoosh'); st.rammingT = 0.3; }
    if (act === 'teleport' && st.cool.teleport <= 0) { st.cool.teleport = 3; const dist = +c.teleport || 6, from = { x: p.x, y: p.y + 0.6, z: p.z }; const hit = castTo(rt, from, { x: p.x + dir.x * dist, y: p.y + 0.6, z: p.z + dir.z * dist }, o.body); const k = hit ? Math.max(0, hit.distance - 0.8) : dist; try { rt.burst(p, 'magic'); } catch (e) { /* */ } rt.setWorldPos(o, new L.Vec(p.x + dir.x * k, p.y + 0.2, p.z + dir.z * k), true); try { rt.burst(wpos(o), 'magic'); } catch (e) { /* */ } play('powerup', 0.6); }
    if (act === 'roll' && st.cool.roll <= 0) { st.cool.roll = 2.5; st.rollT = 1.1; play('whoosh'); }
    if (act === 'shield' && st.cool.shield <= 0) { st.cool.shield = 4; st.shieldT = 1.2; play('powerup', 0.5); }
    if (act === 'pound' && st.cool.pound <= 0 && !(o === rt.player ? o.ctrl && o.ctrl.grounded : st.grounded)) { st.cool.pound = 1.5; st.pounding = true; if (o.body) o.body.velocity.set(0, -26, 0); }
    if (act === 'jump' && o !== rt.player && st.grounded && o.body) { o.body.velocity.y = 8; }
  }
  K.def('BumperBot', {
    label: 'Bumper bot', cat: 'Gameplay', icon: '🤖', color: '#ff4f5a',
    desc: 'A robot you build (body, feet, eyes, arms, hat, colours) that punches, dashes, teleports, rolls, shields and ground-pounds. Hits push harder the more damage (%) a bot has. Put it on the player (with a Player controller) or tick "Computer controls it". Works online.',
    defaults: { ai: false, name: '', body: 'round', feet: 'wheels', eyes: 'visor', arms: 'gloves', hat: 'antenna', color: '#ff4f5a', accent: '#2a1a40', punchKey: 'f', dashKey: 'q', teleportKey: 't', rollKey: 'x', shieldKey: 'z', poundKey: 'c', punch: 10, dash: 16, teleport: 6, aiSpeed: 5.5, aiSkill: 0.6 },
    fields: [{ k: 'ai', label: 'Computer controls it', type: 'bool' }, { k: 'name', label: 'Name', type: 'text' }, { k: 'body', label: 'Body', type: 'select', options: () => BOT_BODIES.map(x => [x, x]) }, { k: 'feet', label: 'Feet', type: 'select', options: () => BOT_FEET.map(x => [x, x]) }, { k: 'eyes', label: 'Eyes', type: 'select', options: () => BOT_EYES.map(x => [x, x]) }, { k: 'arms', label: 'Arms', type: 'select', options: () => BOT_ARMS.map(x => [x, x]) }, { k: 'hat', label: 'Hat', type: 'select', options: () => [['none', 'none']].concat(K14.ACCESSORIES.map(x => [x, x])) }, { k: 'color', label: 'Colour', type: 'color' }, { k: 'accent', label: 'Second colour', type: 'color' }, { k: 'punchKey', label: 'Punch key', type: 'key' }, { k: 'dashKey', label: 'Dash key', type: 'key' }, { k: 'teleportKey', label: 'Teleport key', type: 'key' }, { k: 'rollKey', label: 'Roll key', type: 'key' }, { k: 'shieldKey', label: 'Shield key', type: 'key' }, { k: 'poundKey', label: 'Ground pound key (in the air)', type: 'key' }, { k: 'punch', label: 'Punch power', type: 'number', step: 1, min: 0 }, { k: 'dash', label: 'Dash power', type: 'number', step: 1, min: 0 }, { k: 'teleport', label: 'Teleport distance', type: 'number', step: 0.5, min: 0 }, { k: 'aiSpeed', label: 'Computer speed', type: 'number', step: 0.5, min: 0 }, { k: 'aiSkill', label: 'Computer skill (0–1)', type: 'number', step: 0.1, min: 0, max: 1 }],
    init(rt, o, c, st) {
      st.parts = buildBot(rt, o, c); st.cool = { punch: 0, dash: 0, teleport: 0, roll: 0, shield: 0, pound: 0 }; st.dmg = 0; st.think = 0; st.wheel = 0;
      st.tag = label(rt, '0%'); st.tag.position.y = 2.1 / Math.max(0.01, o.node.getWorldScale(new (T().Vector3)()).y); o.node.add(st.tag);
      if (o.body && c.ai) { o.body.fixedRotation = true; o.body.updateMassProperties(); o.body.linearDamping = 0.15; }
      st.home = wpos(o);
    },
    update(rt, o, c, st, dt) {
      for (const k in st.cool) st.cool[k] -= dt; st.shieldT = (st.shieldT || 0) - dt; st.rollT = (st.rollT || 0) - dt; st.punchT = (st.punchT || 0) - dt; st.stun = (st.stun || 0) - dt; st.rammingT = (st.rammingT || 0) - dt;
      const P = st.parts, p = wpos(o);
      P.shield.visible = st.shieldT > 0; P.arms.forEach((a, i) => { a.position.z = 0.1 + (st.punchT > 0 && i === (st.flip ? 0 : 1) ? 0.45 : 0); });
      if (st.punchT > 0 && st.punchT > 0.17) st.flip = !st.flip;
      P.body.rotation.x = st.rollT > 0 ? P.body.rotation.x + dt * 18 : lerp(P.body.rotation.x, 0, dt * 8);
      const sp = o.body ? Math.hypot(o.body.velocity.x, o.body.velocity.z) : 0; st.wheel += sp * dt * 3; P.g.traverse(m => { if (m.userData.wheel) m.rotation.x = st.wheel; if (m.userData.leg) m.position.z = Math.sin(st.wheel * 2) * 0.12 * m.userData.leg; });
      st.grounded = !!castDown(rt, p.x, p.y + 0.3, p.z, 0.75, o.body);
      // landing from a ground pound: shockwave
      if (st.pounding && st.grounded) { st.pounding = false; rt.shakeAmt = 0.5; rt.shakeDur = rt.shakeT = 0.3; try { rt.burst(p, 'dust'); } catch (e) { /* */ } K14.comicPop(rt, 'SLAM!', p.x, p.y + 1.5, p.z, 0.8); for (const t of bots(rt)) { if (t === o) continue; const q = wpos(t), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 4.5) { const n = flat({ x: q.x - p.x, z: q.z - p.z }); K14.botKnock(rt, t, K.entry(t, 'BumperBot'), n.x * 12 * (1 - d / 5), 9, n.z * 12 * (1 - d / 5), o); } } }
      // rolling or dashing into someone knocks them
      if (st.rollT > 0 || st.rammingT > 0) for (const t of bots(rt)) { if (t === o) continue; const q = wpos(t), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 1.3 && Math.abs(q.y - p.y) < 1.2 && !(st.hitList && st.hitList.has(t))) { (st.hitList = st.hitList || new Set()).add(t); setTimeout(() => st.hitList && st.hitList.delete(t), 500); const n = flat({ x: q.x - p.x, z: q.z - p.z }); K14.botKnock(rt, t, K.entry(t, 'BumperBot'), n.x * 13, 6, n.z * 13, o); } }
      if (o === rt.player && !c.ai) {
        if (rt.ended || (rt.inputBlocked && rt.inputBlocked())) return;
        const K2 = k => rt.pressedNow.has(L.normalizeKey(k));
        if (K2(c.punchKey || 'f') || (rt.pressedNow.has('mouse') && document.pointerLockElement)) botAct(rt, o, c, st, 'punch');
        if (K2(c.dashKey || 'q')) botAct(rt, o, c, st, 'dash'); if (K2(c.teleportKey || 't')) botAct(rt, o, c, st, 'teleport'); if (K2(c.rollKey || 'x')) botAct(rt, o, c, st, 'roll'); if (K2(c.shieldKey || 'z')) botAct(rt, o, c, st, 'shield'); if (K2(c.poundKey || 'c')) botAct(rt, o, c, st, 'pound');
        if (st.rollT > 0) { const d = playerFacing(rt); K14.knock(rt, d.x * 13, 0, d.z * 13, 0.05, { keep: true }); }
        return;
      }
      if (!c.ai || !o.body || rt.ended) return;
      // the computer's turn: pick someone, chase, punch, dash, and stay away from edges
      st.think -= dt; const skill = clamp(+c.aiSkill || 0.6, 0, 1);
      if (st.think <= 0) { st.think = 0.3 + Math.random() * 0.3; let best = null, bd = 1e9; for (const t of bots(rt).concat(rt.player && !K.entry(rt.player, 'BumperBot') ? [rt.player] : [])) { if (t === o) continue; const q = wpos(t), d = Math.hypot(q.x - p.x, q.z - p.z) + (t === rt.player ? -2 : 0); if (d < bd && q.y > p.y - 4) { bd = d; best = t; } } st.target = best; }
      if (st.stun > 0) return;
      const arena = rt.objects.find(x => K.entry(x, 'BumperArena')), mid = arena ? wpos(arena) : st.home;
      let goal = st.target ? wpos(st.target) : mid;
      const dirTo = flat({ x: goal.x - p.x, z: goal.z - p.z }), look = { x: p.x + dirTo.x * 1.6, z: p.z + dirTo.z * 1.6 };
      if (!castDown(rt, look.x, p.y + 0.5, look.z, 4, o.body)) goal = mid; // edge ahead: back to the middle
      const d2 = flat({ x: goal.x - p.x, z: goal.z - p.z }), spd = (+c.aiSpeed || 5.5) * (st.rollT > 0 ? 2 : 1);
      if (st.grounded || c.feet === 'hover') { o.body.velocity.x = lerp(o.body.velocity.x, d2.x * spd, dt * 4); o.body.velocity.z = lerp(o.body.velocity.z, d2.z * spd, dt * 4); }
      o.node.rotation.y = Math.atan2(d2.x, d2.z); o.body.quaternion.copy(o.node.quaternion);
      if (st.target) { const q = wpos(st.target), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 2.1 && Math.random() < dt * (1.2 + skill * 3)) botAct(rt, o, c, st, 'punch'); if (d > 3.5 && d < 8 && Math.random() < dt * skill * 0.7) botAct(rt, o, c, st, Math.random() < 0.7 ? 'dash' : 'roll'); if (Math.random() < dt * skill * 0.15) botAct(rt, o, c, st, 'shield'); }
    }
  });
  K.def('BumperArena', {
    label: 'Bumper arena (rules)', cat: 'Gameplay', icon: '🏟️', color: '#ff4f5a',
    desc: 'Rules for Bumper bots: fall off and you lose a life and come back from the sky. Last bot standing wins. Shows a scoreboard. Sends "ko" when someone falls.',
    defaults: { fallY: -6, lives: 3, respawnHeight: 8, board: true },
    fields: [{ k: 'fallY', label: 'Out below height', type: 'number', step: 1 }, { k: 'lives', label: 'Lives', type: 'number', step: 1, min: 1 }, { k: 'respawnHeight', label: 'Come back from height', type: 'number', step: 1, min: 1 }, { k: 'board', label: 'Show scoreboard', type: 'bool' }],
    init(rt, o, c, st) { st.lives = new Map(); st.t = 0; css(); if (c.board !== false) { st.board = document.createElement('div'); st.board.className = 'k14-board'; rt.kit.ui.appendChild(st.board); } },
    update(rt, o, c, st, dt) {
      if (rt.ended) return; st.t += dt; const mid = wpos(o), all = bots(rt);
      for (const b of all) {
        if (!st.lives.has(b)) st.lives.set(b, +c.lives || 3);
        const q = wpos(b); if (q.y > (+c.fallY || -6)) continue;
        const e = K.entry(b, 'BumperBot'), left = st.lives.get(b) - 1; st.lives.set(b, left);
        const by = e.st.lastHit; rt.vm.broadcast('ko', { name: b.name, by: by ? by.name : '' }); play('lose', 0.5);
        toast(rt, '💥 ' + (e.c.name || b.name) + ' is out!' + (by ? ' (by ' + (K.entry(by, 'BumperBot') ? K.entry(by, 'BumperBot').c.name || by.name : by.name) + ')' : ''));
        if (left <= 0) { if (b === rt.player) { rt.endGame(false, 'Knocked out!'); return; } rt.destroyObj(b); continue; }
        const spawns = rt.objects.filter(x => /^spawn/i.test(x.name)); const sp = spawns.length ? wpos(pick(spawns)) : { x: mid.x + (Math.random() - 0.5) * 6, y: mid.y, z: mid.z + (Math.random() - 0.5) * 6 };
        rt.setWorldPos(b, new L.Vec(sp.x, sp.y + (+c.respawnHeight || 8), sp.z)); if (b.body) b.body.velocity.set(0, 0, 0); e.st.dmg = 0; if (e.st.tag) setLabel(e.st.tag, '0%'); e.st.lastHit = null;
      }
      const alive = bots(rt).filter(b => (st.lives.get(b) || 0) > 0);
      if (alive.length === 1 && all.length >= 1 && st.t > 2 && rt.player && alive[0] === rt.player) { rt.endGame(true, 'Last bot standing!'); return; }
      if (st.board && (st.bt = (st.bt || 0) - dt) <= 0) { st.bt = 0.25; st.board.innerHTML = ''; for (const b of all) { const e = K.entry(b, 'BumperBot'), ch = document.createElement('div'); ch.className = 'k14-chip' + ((st.lives.get(b) || 0) <= 0 ? ' out' : ''); ch.style.borderColor = e.c.color; const nb = document.createElement('div'); nb.textContent = (e.c.name || b.name) + (b === rt.player ? ' (you)' : ''); const pc = document.createElement('b'); pc.textContent = Math.round(e.st.dmg || 0) + '%'; const lv = document.createElement('div'); lv.textContent = '❤️'.repeat(Math.max(0, st.lives.get(b) || 0)); ch.append(nb, pc, lv); st.board.appendChild(ch); } }
    },
    dispose(rt, o, c, st) { if (st.board) st.board.remove(); }
  });

  /* =====================================================================
   * HIDE & SEEK: camouflage score and seekers that hunt for you
   * ===================================================================== */
  function avgColorOf(o) {
    const THREE = T(), acc = new THREE.Color(0, 0, 0); let n = 0;
    o.node.traverse(m => { if (!m.isMesh || !m.visible) return; for (const mat of [].concat(m.material)) { if (!mat) continue; const d = mat.userData && mat.userData.fz7; if (d && d.cv) { try { const sm = document.createElement('canvas'); sm.width = sm.height = 4; const g = sm.getContext('2d'); g.drawImage(d.cv, 0, 0, 4, 4); const px = g.getImageData(0, 0, 4, 4).data; for (let i = 0; i < px.length; i += 4) { acc.r += px[i] / 255; acc.g += px[i + 1] / 255; acc.b += px[i + 2] / 255; n++; } } catch (e) { /* */ } } else if (mat.color) { acc.r += mat.color.r; acc.g += mat.color.g; acc.b += mat.color.b; n++; } } });
    return n ? acc.multiplyScalar(1 / n) : new THREE.Color(0.5, 0.5, 0.5);
  }
  K14.camouflage = function (rt, eye, target) {
    const THREE = T(); target = target || rt.player; if (!target) return 0;
    const tp = new THREE.Box3().setFromObject(target.node).getCenter(new THREE.Vector3()); eye = eye || rt.camera.getWorldPosition(new THREE.Vector3());
    const dir = tp.clone().sub(eye).normalize(), rc = new THREE.Raycaster(tp.clone().addScaledVector(dir, 0.6), dir, 0, 30);
    const list = rt.objects.filter(o => o !== target && !o.destroyed && o.visible !== false && !K.entry(o, 'SeekerBot')).map(o => o.node);
    const hit = rc.intersectObjects(list, true).find(h => h.object.isMesh && h.object.material);
    let bg = rt.scene && rt.scene.background && rt.scene.background.isColor ? rt.scene.background.clone() : new THREE.Color(0.55, 0.75, 0.95);
    if (hit) { const mat = [].concat(hit.object.material)[hit.face && hit.face.materialIndex || 0] || [].concat(hit.object.material)[0]; if (mat && mat.color) bg = mat.color.clone(); if (mat && mat.userData && mat.userData.fz7) bg = avgColorOf({ node: hit.object }); }
    const me = avgColorOf(target), d = Math.sqrt((me.r - bg.r) ** 2 + (me.g - bg.g) ** 2 + (me.b - bg.b) ** 2) / Math.sqrt(3);
    let camo = clamp(1 - d * 2.4, 0, 1);
    if (target.body && Math.hypot(target.body.velocity.x, target.body.velocity.z) > 1) camo *= 0.35;
    return camo;
  };
  K.def('SeekerBot', {
    label: 'Seeker (hunts hiders)', cat: 'AI & movement', icon: '🔦', color: '#ff4f5a',
    desc: 'Wanders around looking for the player. Notices you faster when you stand out (colours that don\'t match what\'s behind you, or moving). Shows ? when unsure and ! when it spots you, then runs at you. Sends a message when it finds you.',
    defaults: { speed: 2.6, sight: 18, fov: 110, notice: 1.6, catchRange: 1.6, onFind: 'message', message: 'found you', roam: 14 },
    fields: [{ k: 'speed', label: 'Speed', type: 'number', step: 0.1, min: 0 }, { k: 'sight', label: 'Sees (m)', type: 'number', step: 1, min: 1 }, { k: 'fov', label: 'View angle', type: 'number', step: 5, min: 10 }, { k: 'notice', label: 'Seconds to be sure', type: 'number', step: 0.1, min: 0.1 }, { k: 'catchRange', label: 'Catches from (m)', type: 'number', step: 0.1, min: 0.5 }, { k: 'onFind', label: 'When it finds you', type: 'select', options: () => [['message', 'Send message'], ['lose', 'Player loses'], ['restart', 'Restart']] }, { k: 'message', label: 'Message', type: 'text' }, { k: 'roam', label: 'Roams this far from home (m)', type: 'number', step: 1, min: 1 }],
    init(rt, o, c, st) { st.home = wpos(o); st.sus = 0; st.goal = null; st.tick = 0; st.mark = label(rt, ''); st.mark.position.y = 2.4 / Math.max(0.01, o.node.getWorldScale(new (T().Vector3)()).y); o.node.add(st.mark); },
    update(rt, o, c, st, dt) {
      if (rt.ended) return; const THREE = T(), p = wpos(o), pl = rt.player;
      st.tick -= dt;
      if (st.tick <= 0 && pl && !pl.destroyed) {
        st.tick = 0.12; const q = wpos(pl), d = p.distanceTo(q), eye = p.clone(); eye.y += 1.4;
        const f = new THREE.Vector3(Math.sin(o.node.rotation.y), 0, Math.cos(o.node.rotation.y)), to = q.clone().sub(p).setY(0).normalize();
        let vis = 0;
        if (d < (+c.sight || 18) && f.dot(to) > Math.cos((+c.fov || 110) * Math.PI / 360) && !(rt.kit && (rt.kit.hiding || rt.kit.invisible))) {
          const rc = new THREE.Raycaster(eye, q.clone().setY(q.y + 0.6).sub(eye).normalize(), 0.1, d), blockers = rt.objects.filter(x => x !== pl && x !== o && !x.destroyed && x.visible !== false).map(x => x.node);
          const block = rc.intersectObjects(blockers, true).find(h => h.object.isMesh && h.distance < d - 0.6);
          if (!block) vis = (1 - K14.camouflage(rt, eye, pl)) * (1.25 - d / (+c.sight || 18));
        }
        st.sus = clamp(st.sus + (vis > 0.08 ? vis * 0.12 / (+c.notice || 1.6) * 1.6 : -0.04), 0, 1.2);
        if (st.sus >= 1 && !st.chasing) { st.chasing = true; play('ding'); rt.vm.broadcast('seeker spotted', o.name); }
        if (st.sus <= 0.2) st.chasing = false;
        setLabel(st.mark, st.chasing ? '!' : st.sus > 0.25 ? '?' : '', st.chasing ? '#ff4f5a' : '#ffd23f');
        if (st.chasing && d < (+c.catchRange || 1.6)) { st.chasing = false; st.sus = 0; play('lose', 0.6); if (c.onFind === 'lose') rt.endGame(false, 'Found you!'); else if (c.onFind === 'restart') rt.requestRestart(); else rt.vm.broadcast(c.message || 'found you', o.name); }
      }
      // walk: towards the player when chasing, otherwise wander around home
      if (st.chasing && pl) st.goal = wpos(pl);
      else if (!st.goal || p.distanceTo(st.goal) < 1.2 || (st.stuck = (st.stuck || 0) + dt) > 6) { st.stuck = 0; const r = +c.roam || 14; st.goal = new THREE.Vector3(st.home.x + (Math.random() - 0.5) * 2 * r, p.y, st.home.z + (Math.random() - 0.5) * 2 * r); }
      const dx = st.goal.x - p.x, dz = st.goal.z - p.z, n = Math.hypot(dx, dz) || 1, spd = (+c.speed || 2.6) * (st.chasing ? 1.8 : 1);
      try { K.agentVel(rt, o, dx / n * spd, dz / n * spd, dt); } catch (e) { if (o.body) { o.body.velocity.x = dx / n * spd; o.body.velocity.z = dz / n * spd; } }
    }
  });

  /* =====================================================================
   * NEIGHBOUR HELPERS: use an item on something (crowbar on boards, key on a padlock)
   * ===================================================================== */
  K.def('ItemLock', {
    label: 'Needs an item (crowbar, fuse…)', cat: 'Doors & puzzles', icon: '🔧', color: 'var(--berry)',
    desc: 'Press E with the right item in your inventory to use it here: pry boards off with a crowbar, put a fuse in a fuse box, cut a chain with cutters. Sends a message, and can disappear.',
    defaults: { item: 'Crowbar', prompt: 'Pry off the boards', need: 'You need something to pry these off…', message: 'boards off', consume: false, remove: true, sound: 'creak', noise: 1.5 },
    fields: [{ k: 'item', label: 'Item needed', type: 'text' }, { k: 'prompt', label: 'Prompt', type: 'text' }, { k: 'need', label: 'Text without the item', type: 'text' }, { k: 'message', label: 'Send message', type: 'text' }, { k: 'consume', label: 'Uses up the item', type: 'bool' }, { k: 'remove', label: 'Disappears after', type: 'bool' }, { k: 'sound', label: 'Sound', type: 'sound' }, { k: 'noise', label: 'Noise enemies hear (0 = silent)', type: 'number', step: 0.5, min: 0 }],
    prompt: (rt, o, c, st) => st.done ? null : (K.count(rt, c.item) > 0 ? c.prompt || 'Use' : c.prompt || 'Use') , range: 2.4,
    canInteract: ent => !ent.st.done,
    interact(rt, o, c, st) {
      if (K.count(rt, c.item) <= 0) { toast(rt, c.need || 'You need a ' + c.item); play('click', 0.5); return; }
      st.done = true; if (c.consume) K.take(rt, c.item, 1); play(c.sound || 'creak');
      if (+c.noise && Fizz.Kit7 && Fizz.Kit7.noise) Fizz.Kit7.noise(rt, rt.posOf(o), +c.noise);
      try { rt.burst(rt.posOf(o), 'dust'); } catch (e) { /* */ }
      if (c.message) rt.vm.broadcast(c.message, o.name);
      if (c.remove !== false) rt.destroyObj(o);
    }
  });

  /* =====================================================================
   * PERFORMANCE for huge worlds: draw distance + automatic instancing
   * ===================================================================== */
  K.def('PerformanceBoost', {
    label: 'Performance boost (big worlds)', cat: 'World', icon: '⚡', color: '#ffd23f',
    desc: 'For huge games: hides things far away (draw distance), draws hundreds of identical objects (trees, crates, fences) as one, and skips shadows far away. Put one in the scene.',
    defaults: { drawDistance: 180, instancing: true, minCopies: 8, shadowDistance: 70, maxPixelRatio: 1.5, maxLights: 0 },
    fields: [{ k: 'maxLights', label: 'Lamps lit at once (0 = all)', type: 'number', step: 1, min: 0 }, { k: 'drawDistance', label: 'Draw distance (m, 0 = all)', type: 'number', step: 10, min: 0 }, { k: 'instancing', label: 'Draw copies as one', type: 'bool' }, { k: 'minCopies', label: '…when there are at least', type: 'number', step: 1, min: 2 }, { k: 'shadowDistance', label: 'Shadows up to (m)', type: 'number', step: 10, min: 0 }, { k: 'maxPixelRatio', label: 'Max sharpness (pixel ratio)', type: 'number', step: 0.25, min: 0.5 }],
    init(rt, o, c, st) { st.t = 0; st.list = null; st.done = false; try { if (rt.renderer && +c.maxPixelRatio) rt.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, +c.maxPixelRatio)); } catch (e) { /* */ } },
    update(rt, o, c, st, dt) {
      const THREE = T();
      if (!st.done && rt.time > 0.3) { st.done = true; if (c.instancing !== false) st.inst = instanceCopies(rt, +c.minCopies || 8); }
      if (+c.maxLights > 0) rt.scene.userData.maxLights = Math.round(+c.maxLights);
      st.t -= dt; if (st.t > 0 || !rt.camera) return; st.t = 0.3;
      const cp = rt.camera.getWorldPosition(new THREE.Vector3()), dd = +c.drawDistance || 0, sd = +c.shadowDistance || 0;
      for (const x of rt.objects) {
        if (x.destroyed || x === rt.player || x.instanced || !x.node.userData.mesh || x.node.userData.mesh.userData.fzMergedAway) continue; // merged into scenery: must stay hidden (it used to be drawn twice)
        // distance to the object's nearest edge, not its middle (a 200 m floor must not vanish when you stand at one end)
        if (x.k14rad === undefined) { try { const b = new THREE.Box3().setFromObject(x.node.userData.mesh), sz = b.getSize(new THREE.Vector3()); x.k14rad = isFinite(sz.x) ? sz.length() / 2 : 0; } catch (e) { x.k14rad = 0; } }
        const d = Math.max(0, x.node.getWorldPosition(new THREE.Vector3()).distanceTo(cp) - (x.dynamic ? 0 : x.k14rad));
        const far = dd > 0 && d > dd; if (dd > 0 && x.k14far !== far) { x.k14far = far; x.node.userData.mesh.visible = !far; }
        if (sd > 0) { const m = x.node.userData.mesh, cast = d < sd; if (m.k14cast !== cast) { m.k14cast = cast; m.traverse(n => { if (n.isMesh) { if (n.userData.k14cast0 === undefined) n.userData.k14cast0 = n.castShadow; n.castShadow = cast && n.userData.k14cast0 !== false; } }); } }
      }
    }
  });
  /**
   * Light budget: every lamp costs time for every pixel on screen, so 30+ lamps make games crawl.
   * Only the N lamps nearest the camera really shine (a fixed set of N lights that move to them); far ones wait their turn.
   */
  function lightBudget(rt, st, max, cp) {
    const THREE = T(), lb = st.lb || (st.lb = { pool: [], src: [], scan: 0, slot: new Map(), v: new THREE.Vector3() });
    if (--lb.scan <= 0) {
      lb.scan = 60;
      const known = new Set(lb.src);
      rt.scene.traverse(n => { if (n.isPointLight && !n.userData.k14pool && !known.has(n)) { lb.src.push(n); n.userData.k14want = n.visible; } });
      lb.src = lb.src.filter(n => n.parent);
      while (lb.pool.length < max) { const L = new THREE.PointLight(0xffffff, 0, 10, 2); L.userData.k14pool = true; L.castShadow = false; rt.scene.add(L); lb.pool.push(L); }
    }
    const cand = [];
    for (const n of lb.src) {
      if (n.visible) { n.userData.k14want = true; n.visible = false; } // turned on (by the game or a script): we light it through the pool instead
      if (!n.userData.k14want || !n.parent) continue;
      let p = n.parent, on = true; while (p) { if (!p.visible) { on = false; break; } p = p.parent; }
      if (!on || !(n.intensity > 0)) continue;
      const w = n.getWorldPosition(lb.v);
      cand.push({ n, d: w.distanceTo(cp) - (n.distance || 0) * 0.5, x: w.x, y: w.y, z: w.z });
    }
    cand.sort((a, b) => a.d - b.d);
    const pick = cand.slice(0, max), chosen = new Set(pick.map(c => c.n)), used = new Set();
    for (const [n, i] of lb.slot) { if (!chosen.has(n)) lb.slot.delete(n); else used.add(i); }
    for (const c of pick) if (!lb.slot.has(c.n)) { let i = 0; while (used.has(i)) i++; lb.slot.set(c.n, i); used.add(i); }
    for (const L of lb.pool) L.intensity = 0;
    for (const c of pick) { const L = lb.pool[lb.slot.get(c.n)]; if (!L) continue; L.position.set(c.x, c.y, c.z); L.color.copy(c.n.color); L.intensity = c.n.intensity; L.distance = c.n.distance; L.decay = c.n.decay; }
  }
  function instanceCopies(rt, min) {
    const THREE = T(), groups = new Map();
    for (const o of rt.objects) {
      if (o.destroyed || o === rt.player || !o.node.userData.mesh || (o.scripts && o.scripts.length) || (o.kitEntries && o.kitEntries.length) || o.children && o.children.length) continue;
      if (o.body && o.body.type === C().Body.DYNAMIC) continue;
      const m = o.node.userData.mesh; if (!m.isMesh || !m.geometry || Array.isArray(m.material)) continue;
      const key = m.geometry.uuid + '|' + m.material.uuid; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(o);
    }
    let n = 0;
    for (const list of groups.values()) {
      if (list.length < min) continue; const m0 = list[0].node.userData.mesh;
      const im = new THREE.InstancedMesh(m0.geometry, m0.material, list.length); im.castShadow = m0.castShadow; im.receiveShadow = m0.receiveShadow;
      list.forEach((o, i) => { o.node.updateMatrixWorld(true); im.setMatrixAt(i, o.node.userData.mesh.matrixWorld); o.node.userData.mesh.visible = false; o.instanced = true; });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; rt.scene.add(im); n += list.length;
    }
    return n;
  }

  /* =====================================================================
   * COMMANDS
   * ===================================================================== */
  K.command((rt, def, H) => {
    const { num, txt, E, obj } = H;
    def('unlockAbility,learnAbility', (ctx, t, a, n) => K14.unlock(rt, txt(a, 0, 'unlockAbility', 'an ability, like "dash"', n)), { global: true });
    def('hasAbility', (ctx, t, a, n) => K14.has(rt, txt(a, 0, 'hasAbility', 'an ability name', n)), { global: true });
    def('hurtPlayer,damagePlayer', (ctx, t, a, n) => { const q = t ? rt.posOf(t) : null; K14.hurtPlayer(rt, num(a, 0, 'hurtPlayer', 'an amount', n, 10), q); }, { global: true, member: true });
    def('respawnAtBench,respawnPlayer', () => K14.respawn(rt), { global: true });
    def('setBench', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'setBench', n) : t; const q = rt.posOf(o); S(rt).bench = { x: q.x, y: q.y + 1.2, z: q.z }; }, { global: true, member: true });
    def('bigTitle,areaTitle', (ctx, t, a, n) => bigTitle(rt, txt(a, 0, 'bigTitle', 'a title', n), a[1] === undefined ? '' : L.toText(a[1])), { global: true });
    def('recordClone,startRecording', () => K14.startRecording(rt), { global: true });
    def('stopRecording', () => K14.stopRecording(rt), { global: true });
    def('spawnClone', (ctx, t, a) => K14.spawnClone(rt, a[0] === undefined ? 3 : +a[0]), { global: true });
    def('clearClones', () => K14.clearClones(rt), { global: true });
    def('cloneCount', () => S(rt).ghosts.length, { global: true });
    def('addRecipe', (ctx, t, a, n) => K14.addRecipe(rt, txt(a, 0, 'addRecipe', 'what it makes', n), txt(a, 1, 'addRecipe', 'what it needs, like "Wood 3, Stone 2"', n), a[2]), { global: true });
    def('craft', (ctx, t, a, n) => K14.craft(rt, txt(a, 0, 'craft', 'a recipe name', n)), { global: true });
    def('canCraft', (ctx, t, a, n) => K14.canCraft(rt, txt(a, 0, 'canCraft', 'a recipe name', n)), { global: true });
    def('openCrafting', () => K14.openCrafting(rt), { global: true });
    def('harvest', (ctx, t, a, n) => K14.harvestHit(rt, a[0] !== undefined ? obj(a[0], 'harvest', n) : t), { global: true, member: true });
    def('hitObject,strike', (ctx, t, a, n) => { const o = obj(a[0], 'hitObject', n); const pp = rt.player ? wpos(rt.player) : wpos(o), q = wpos(o); return K14.hitObject(rt, o, a[1] === undefined ? 25 : +a[1], flat({ x: q.x - pp.x, z: q.z - pp.z }), a[2] === undefined ? 8 : +a[2]); }, { global: true });
    def('botAction,botDo', (ctx, t, a, n) => { const o = a.length > 1 ? obj(a[0], 'botAction', n) : t; const e = K.entry(o, 'BumperBot'); if (!e) throw E(`"${o.name}" is not a Bumper bot.`, n); botAct(rt, o, e.c, e.st, norm(txt(a, a.length > 1 ? 1 : 0, 'botAction', 'punch, dash, teleport, roll, shield, pound or jump', n))); }, { global: true, member: true });
    def('botDamage', (ctx, t, a, n) => { const o = a[0] !== undefined ? obj(a[0], 'botDamage', n) : t; const e = K.entry(o, 'BumperBot'); return e ? Math.round(e.st.dmg || 0) : 0; }, { global: true, member: true });
    def('botColor,paintBot', (ctx, t, a, n) => { const o = obj(a[0], 'botColor', n), e = K.entry(o, 'BumperBot'); if (!e) throw E('That is not a Bumper bot.', n); const col = txt(a, 1, 'botColor', 'a colour', n); e.st.parts.body.material.color.set(col); e.c.color = col; }, { global: true });
    def('camouflage', () => Math.round(K14.camouflage(rt) * 100), { global: true });
    // opt-in: enemies (AI Brain, seekers, cameras) can't see, hear or catch you while this is on
    // switch parts (components) on and off: Lamp.disable "Light", enable "Spinner", isEnabled("Script name")
    const part = (ctx, t, a, n, on) => { const o = t || (ctx.inst && ctx.inst.obj); if (!o || !o.data) return; const what = a[0] === undefined ? '' : L.toText(a[0]); const c = rt.findPart(o, what, a[1] !== undefined ? +a[1] : 1); if (!c) { rt.log(`"${o.name}" has no part called "${what}". Use the name shown in the Inspector, like "Light" or "Point Light", or a script's name.`, 'warn'); return; } rt.setPartOn(o, c, on); };
    def('enable,enablePart,enableComponent,turnOnPart', (ctx, t, a, n) => part(ctx, t, a, n, true), { global: true, member: true });
    def('disable,disablePart,disableComponent,turnOffPart', (ctx, t, a, n) => part(ctx, t, a, n, false), { global: true, member: true });
    def('isEnabled,partOn', (ctx, t, a) => { const o = t || (ctx.inst && ctx.inst.obj); if (!o || !o.data) return false; const c = rt.findPart(o, a[0] === undefined ? '' : L.toText(a[0]), a[1] !== undefined ? +a[1] : 1); return !!(c && c.enabled !== false); }, { global: true, member: true });
    def('invisible,setInvisible', (ctx, t, a) => { const on = a[0] === undefined ? true : L.truthy(a[0]); rt.kit.invisible = on; let b = rt.kit.invisEl; if (on && !b) { b = rt.kit.invisEl = document.createElement('div'); b.textContent = '👻 Invisible'; b.style.cssText = 'position:absolute;left:50%;bottom:86px;transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(20,10,40,.7);color:#d9c9ff;font:800 15px Nunito,sans-serif;pointer-events:none;box-shadow:0 0 18px #8a6cff'; rt.kit.ui.appendChild(b); } if (b) b.style.display = on && !/quiet|hide|silent/i.test(String(a[1] || '')) ? '' : 'none'; }, { global: true });
    def('isInvisible', () => !!rt.kit.invisible, { global: true });
    def('noiseAt', (ctx, t, a) => { const v = K14.vecArgs(a, 0); const p = v || rt.posOf(t || rt.player); const loud = v ? (a[v.used] === undefined ? 2 : +a[v.used]) : (a[0] === undefined ? 2 : +a[0]); if (Fizz.Kit7 && Fizz.Kit7.noise) Fizz.Kit7.noise(rt, p, loud); }, { global: true, member: true });
  });
  K14.docs({ id: 'k14combat', title: 'Combat, abilities & clones', blurb: 'Action-adventure moves: slash, dash, unlock abilities, rest at benches, and record clones of yourself.', items: [
    Cm('unlockAbility', 'unlockAbility "dash"', 'Gives the player an ability: ' + ABILITIES.join(', ') + '. Sends "unlocked".', 'when message "boss beaten"\n    unlockAbility "doubleJump"\n    bigTitle "Monarch Wings", "Jump again in the air"\nend'),
    Fn('hasAbility', 'hasAbility("dash")', 'Has the player got that ability?', 'if hasAbility("dash")\n    say "Whoosh!"\nend', 'yes/no'),
    Cm('hurtPlayer', 'hurtPlayer 20', 'Hurts the player (takes Health) with a knock-back and a short moment of safety.', 'when touch "Player"\n    hurtPlayer 25\nend'),
    Cm('respawnAtBench', 'respawnAtBench', 'Sends the player back to the last bench they rested at (or the start), healed.', 'when message "player died"\n    respawnAtBench\nend'),
    Cm('setBench', 'setBench Statue', 'Makes this place where the player comes back to.', 'setBench Checkpoint3'),
    Cm('bigTitle', 'bigTitle "The Sewers", "Area 2"', 'A big title across the screen, like entering a new area.', 'when touch "Player"\n    bigTitle "Forgotten Pipes", "Area 3"\nend'),
    Cm('recordClone', 'recordClone', 'Starts recording the player\'s moves.', 'recordClone'),
    Cm('stopRecording', 'stopRecording', 'Stops recording.', 'stopRecording'),
    Cm('spawnClone', 'spawnClone', 'A see-through clone repeats the recording, then waits (it can hold pressure plates).', 'when key pressed "h"\n    spawnClone\nend'),
    Cm('clearClones', 'clearClones', 'Removes all clones.', 'clearClones'),
    Fn('cloneCount', 'cloneCount()', 'How many clones there are.', 'say cloneCount()', 'number'),
    Cm('hitObject', 'hitObject Enemy, damage, knockback', 'Hits something like a melee attack does.', 'hitObject Crate, 50, 10'),
    Cm('disable', 'disable "Light"', 'Switches a part (component) of this object off, like the switch on the part in the Inspector. Use the part\'s name or a script\'s name. On another object: Lamp.disable "Light".', 'when interact\n    Lamp.disable "Light"\nend'),
    Cm('enable', 'enable "Light"', 'Switches a part (component) back on. Parts switched off in the Inspector start when you enable them.', 'when message "power on"\n    enable "Spinner"\nend'),
    Fn('isEnabled', 'isEnabled("Light")', 'Is that part switched on?', 'if Lamp.isEnabled("Light")\n    say "The lamp is on"\nend', 'yes/no'),
    Cm('invisible', 'invisible yes', 'Enemies (AI Brain, seekers, security cameras) can\'t see, hear or catch the player until you say invisible no. Shows a little 👻 badge.', 'when message "started crawling"\n    invisible yes\nend\nwhen message "stopped crawling"\n    invisible no\nend'),
    Fn('isInvisible', 'isInvisible()', 'Is the player invisible right now?', 'if isInvisible()\n    say "Where did you go?"\nend', 'yes/no')
  ] });
  K14.docs({ id: 'k14survive', title: 'Survival & crafting', blurb: 'Chop trees, mine rocks, craft tools. Put an Inventory on the player.', items: [
    Cm('addRecipe', 'addRecipe "Axe", "Wood 3, Stone 2"', 'A new crafting recipe.', 'when start\n    addRecipe "Boat", "Wood 12, Rope 3"\nend'),
    Cm('craft', 'craft "Axe"', 'Makes something if you have what it needs. Sends "crafted".', 'when key pressed "1"\n    craft "Axe"\nend'),
    Fn('canCraft', 'canCraft("Axe")', 'Have you got enough to make it?', 'if canCraft("Raft")\n    say "I can build a raft!"\nend', 'yes/no'),
    Cm('openCrafting', 'openCrafting', 'Opens the crafting menu.', 'when key pressed "c"\n    openCrafting\nend'),
    Cm('harvest', 'harvest Tree', 'One hit on a Harvestable (wood, stone, berries…). Sends "harvested".', 'harvest Tree')
  ] });
  K14.docs({ id: 'k14bots', title: 'Bumper bots, seekers & neighbours', blurb: 'Robot brawls, hide and seek, and sneaking around a neighbour.', items: [
    Cm('botAction', 'botAction Bot, "punch"', 'Makes a Bumper bot punch, dash, teleport, roll, shield, pound or jump.', 'every 2 seconds\n    botAction Robo, "dash"\nend'),
    Fn('botDamage', 'botDamage(Bot)', 'A bot\'s damage %. The higher it is, the further it flies.', 'say botDamage(Player) + "%"', 'number'),
    Cm('botColor', 'botColor Bot, "#5cc8ff"', 'Repaints a Bumper bot.', 'botColor Player, "gold"'),
    Fn('camouflage', 'camouflage()', 'How well the player blends in with what\'s behind them, 0 to 100.', 'when update\n    c = camouflage()\n    CamoText.text = "Hidden: {c}%"\nend', 'number'),
    Cm('noiseAt', 'noiseAt x, y, z, loudness', 'A noise at a spot that enemies with an AI Brain hear (and come to check). makeNoise does the same where this object is.', 'when message "alarm"\n    noiseAt 0, 1, 12, 6\nend')
  ] });
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'kit14b', fn: FizzKit14bModule });
FizzKit14bModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
