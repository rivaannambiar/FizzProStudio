/*!
 * Fizz Studio: starter projects, part 8. The rest of the Angry Neighbour story, as four more scenes:
 *  - Chapter 3: Locked In        (escape the walled-in yard with a trampoline)
 *  - Chapter 4: Grown Up         (20 years later: back to Maple Street)
 *  - Chapter 5: The Dream House  (a giant dream house, three Fear Rooms, the basement)
 *  - Chapter 6: The Giant        (the white dream world, the giant neighbour, protect your younger self)
 * Each chapter is its own scene, so only one is loaded at a time. Every rule is in a script you can read and change.
 * Original story, names and levels. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const TP = Fizz && Fizz.Templates;
if (!TP || !TP._t7) return;
const { scene, script, scr, MR, COL, RB, builder } = TP._t7;
const Lib = () => Fizz.Library;
const D = 180 / Math.PI;

/** helpers shared by every chapter */
function kit(p, s) {
  const B = builder(s), S = (n, c) => script(p, n, c);
  const H = { B, S };
  H.zoneS = S('Zone (' + s.name + ')', ZONE);
  H.zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: msg } }], { position: pos, scale: size });
  H.item = (name, shape, color, pos, size, msg, desc, rot, x) => { const o = B.obj(name, [MR(shape, color, { style: 'shiny' }), { type: 'Item', name: name.replace(/([a-z])([A-Z])/g, '$1 $2'), pickup: 'interact', goes: 'inventory', desc: desc || '', message: msg || '', sound: 'coin' }], { position: pos, scale: size, rotation: rot || [0, 0, 0] }); if (x && x.tag) o.tag = x.tag; return o; };
  H.key = (name, color, pos, msg, desc, x) => H.item(name, 'cylinder', color, pos, [0.13, 0.28, 0.13], msg, desc, [0, 0, 90], x);
  H.door = (name, pos, size, comp, x) => B.box(name, pos, size, (x && x.color) || '#6b3d1f', [Object.assign({ type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }, comp)], x);
  H.sideDoor = (name, pos, w, comp, x) => H.door(name, pos, [w, 2.4, 0.1], comp, Object.assign({ rot: [0, 90, 0] }, x || {}));
  H.box = (pos, sz, name, color) => B.obj(name || 'Box', [MR('cube', color || '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [sz || 0.9, sz || 0.9, sz || 0.9] });
  H.ball = (name, pos, color) => { const o = B.obj(name, [MR('sphere', color, { style: 'shiny' }), COL(), RB(1, { bounciness: 0.4 }), { type: 'Carryable', throwForce: 16, hold: 1.4, noisy: true }], { position: pos, scale: [0.55, 0.55, 0.55] }); o.tag = 'Ball'; return o; };
  H.note = (name, title, text, pos, size, rot) => B.obj(name, [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title, text, style: 'paper', prompt: 'Read' }], { position: pos, scale: size || [0.6, 0.45, 0.05], rotation: rot || [0, 0, 0] });
  H.lamp = (pos, color, b, r) => B.light('Lamp', pos, 'point', color || '#ffe1b0', b || 1.2, r || 12);
  H.spot = (name, pos) => B.obj(name, [], { position: pos });
  H.use = (name, pos, size, color, prompt, sc, vars, x) => B.obj(name, [MR((x && x.shape) || 'cube', color, x && x.mr), COL(x && x.col), { type: 'Interactable', prompt, range: (x && x.range) || 2.6 }, { type: 'Script', script: sc.id, vars: vars || {} }], { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  /** a floor with rectangular holes: holes are [x0, x1, z0, z1] */
  H.slab = (name, y, x0, x1, z0, z1, holes, color, th, x) => {
    th = th || 0.2; const zA = Math.min(z0, z1), zB = Math.max(z0, z1);
    const cx = v => Math.max(x0, Math.min(x1, v)), cz = v => Math.max(zA, Math.min(zB, v));
    const xs = [...new Set([x0, x1].concat(...holes.map(h => [cx(h[0]), cx(h[1])])))].sort((a, b) => a - b);
    const zs = [...new Set([zA, zB].concat(...holes.map(h => [cz(h[2]), cz(h[3])])))].sort((a, b) => a - b);
    const inHole = (px, pz) => holes.some(h => px > Math.min(h[0], h[1]) && px < Math.max(h[0], h[1]) && pz > Math.min(h[2], h[3]) && pz < Math.max(h[2], h[3]));
    for (let j = 0; j < zs.length - 1; j++) { let i = 0; while (i < xs.length - 1) { const mz = (zs[j] + zs[j + 1]) / 2; if (inHole((xs[i] + xs[i + 1]) / 2, mz)) { i++; continue; } let k = i; while (k + 1 < xs.length - 1 && !inHole((xs[k + 1] + xs[k + 2]) / 2, mz)) k++; const a = xs[i], b = xs[k + 1]; if (b - a > 0.01 && zs[j + 1] - zs[j] > 0.01) B.box(name, [(a + b) / 2, y - th / 2, mz], [b - a, th, zs[j + 1] - zs[j]], color, null, x); i = k + 1; } }
  };
  /** a closed room: floor, 4 walls (with holes), optional ceiling */
  H.room = (name, x0, x1, z0, z1, y, h, color, holes, x) => {
    holes = holes || {}; const t = (x && x.t) || 0.25;
    B.wall(name, 'x', x0, x1, z1, y, h, t, color, holes.n || [], x && x.wall); B.wall(name, 'x', x0, x1, z0, y, h, t, color, holes.s || [], x && x.wall);
    B.wall(name, 'z', z0, z1, x0, y, h, t, color, holes.w || [], x && x.wall); B.wall(name, 'z', z0, z1, x1, y, h, t, color, holes.e || [], x && x.wall);
    if (!(x && x.noFloor)) B.box(name + ' Floor', [(x0 + x1) / 2, y - 0.08, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], (x && x.floor) || '#8a6a4a', null, x && x.floorX);
    if (x && x.ceil) B.box(name + ' Ceiling', [(x0 + x1) / 2, y + h + 0.1, (z0 + z1) / 2], [x1 - x0 + 0.3, 0.2, z1 - z0 + 0.3], x.ceil);
  };
  /** a straight beam between two points (train tracks, pipes) */
  H.beam = (name, a, b, w, h, color, x) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || 1;
    const yaw = Math.atan2(dx, dz), pitch = -Math.asin(dy / len), cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
    const rot = [Math.atan2(sx, cy * cx) * D, Math.asin(Math.max(-1, Math.min(1, sy * cx))) * D, Math.atan2(-sy * sx, cy) * D];
    return B.box(name, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, h, len], color, null, Object.assign({ rot }, x || {}));
  };
  /** a character that only moves when a script tells it to */
  H.actor = (id, name, color, pos, rotY, x) => {
    const list = Lib().characterObjects(id, { name, color, physics: false });
    const r = list[0]; r.transform.position = pos; r.transform.rotation = [0, rotY || 0, 0];
    if (x && x.scale) r.transform.scale = [x.scale, x.scale, x.scale];
    if (x && x.noCol) r.components = r.components.filter(c => c.type !== 'Collider');
    if (x && x.tag) r.tag = x.tag;
    for (const o of list) s.objects.push(o);
    return r;
  };
  /** a faceless cream mannequin; with states it walks around and hunts you (AI Brain) */
  H.manne = (name, pos, rotY, scale, ai, kind) => {
    const list = Lib().characterObjects(kind || 'office', ai ? { as: 'monster', name } : { name, physics: false });
    const drop = new Set(list.filter(o => /eye|mouth|pupil|brow|hair|tie|nose|backpack|glasses/i.test(o.name)).map(o => o.id));
    let grew = true; while (grew) { grew = false; for (const o of list) if (o.parent && drop.has(o.parent) && !drop.has(o.id)) { drop.add(o.id); grew = true; } }
    const keep = list.filter(o => !drop.has(o.id));
    for (const o of keep) for (const c of o.components) if (c.type === 'MeshRenderer') { c.color = '#efe6da'; c.style = 'shiny'; c.pattern = 'none'; }
    const r = keep[0]; r.name = name; r.transform.position = [pos[0], pos[1] + 1.0, pos[2]]; r.transform.rotation = [0, rotY || 0, 0];
    if (scale) r.transform.scale = [scale, scale, scale];
    if (ai) { r.tag = ai.tag || 'Mannequin'; Object.assign(r.components.find(c => c.type === 'AIBrain'), { start: 'Off', smart: true, turnSpeed: 6, sight: ai.sight || 10, fov: ai.fov || 100, hearing: ai.hearing || 5, eyeHeight: 0.6, states: ai.states }); if (ai.script) r.components.push(ai.script); }
    for (const o of keep) s.objects.push(o);
    return r;
  };
  H.player = (pos, rotY, x) => { const o = B.obj('Player', [Object.assign({ type: 'PlayerController', view: 'first', walkSpeed: 4.2, runSpeed: 7, jumpHeight: 1.3, canCrawl: true, crawlSpeed: 1.8, crawlKey: 'c', headBob: true }, x || {}), { type: 'Inventory', slots: 8, show: true, dropKey: 'g' }], { position: pos, rotation: [0, rotY || 0, 0] }); o.tag = 'Player'; return o; };
  H.wayOut = (pos, size, sc) => H.use('Way Out', pos, size, '#3ddc84', 'Give up (back to the Fear Wing)', sc, {}, { mr: { style: 'glow' } });
  H.rules = (...scripts) => B.obj('Game Rules', scripts.map(scr));
  H.basics = (sun) => {
    if (sun !== false) B.light('Sun', [0, 60, 0], 'sun', sun || '#ffd2a6', 1, 12, { rot: [35, 40, 0] });
    B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 4, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
    B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
    B.obj('Park', [], { position: [0, -80, 0] });
  };
  /** a grumpy neighbour with an AI Brain: patrols a path, chases you, and sends "caught" */
  H.grimsby = (name, pos, rotY, route, brainS, x) => {
    const nb = B.char('janitor', { as: 'monster', name, color: (x && x.color) || '#5b7bd5' }, pos, rotY);
    nb.tag = 'Enemy';
    Object.assign(nb.components.find(c => c.type === 'AIBrain'), { start: (x && x.start) || 'Patrol', smart: true, turnSpeed: 9, sight: (x && x.sight) || 13, fov: 110, hearing: 11, eyeHeight: 0.6, states: [
      { name: 'Patrol', action: 'patrol', target: route, speed: 2.3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
      { name: 'Chase', action: 'chase', target: 'Player', speed: (x && x.chase) || 4.5, anim: 'auto', text: (x && x.shout) || 'HEY! GET BACK HERE!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: (x && x.caught) || 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }] },
      { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: 'Who\'s there?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 8, then: 'goto', to: 'Patrol' }] },
      { name: 'Stunned', action: 'idle', target: '', speed: 0, anim: 'fall', text: 'OOF!', rules: [{ when: 'timer', value: 3, then: 'goto', to: 'Chase' }] },
      { name: 'Wait', action: 'face', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
      { name: 'Calm', action: 'face', target: '', speed: 0, anim: 'auto', text: '', rules: [] }
    ] });
    nb.components.push(scr(brainS));
    return nb;
  };
  return H;
}

const ZONE = `# Sends this zone's "message" each time you walk in (change the words in the Inspector).
message = "zone"
when touch "Player"
    broadcast message
end
`;

/* =====================================================================
 * CHAPTER 3: LOCKED IN
 * ===================================================================== */
const C3_STORY = `# 📜 CHAPTER 3: LOCKED IN
# Mr. Grimsby was scared you'd tell everyone about Bolt, so he locked you in his basement
# and built a GIANT wall around his yard. Bolt sneaks you out… now get over that wall!

global caught = 0
global c3step = 0
global levers = 0
global boilerOn = no
global pipesOK = no
global fountainOn = no
global escaped = no
global boltHelped = no
global done3 = no
global c3last = -10
global v1 = no
global v2 = yes
global v3 = no
global leak = yes

function objective(text)
    Objective.text = "🎯 " + text
end

function onOff(b)
    if b
        return "✅"
    end
    return "❌"
end

function goal()
    if c3step == 0
        objective("You're locked in! Look around… try the door")
    elif c3step == 1
        objective("Sneak out: find the low vent with the RED light (C to crawl)")
    elif escaped
        objective("RUN HOME! Your house is across the street. Don't let him catch you!")
    elif fountainOn
        objective("The cage is open! Climb onto the TRAMPOLINE and bounce over the wall!")
    else
        objective("Get over the wall! Yellow levers " + levers + "/3 · Boiler " + onOff(boilerOn) + " · Water pipes " + onOff(pipesOK))
    end
end

function checkMachine()
    if fountainOn
        return
    end
    if levers >= 3 and boilerOn and pipesOK
        fountainOn = yes
        broadcast "fountain"
    end
    goal()
end

when start
    c3step = 0
    levers = 0
    boilerOn = no
    pipesOK = no
    fountainOn = no
    escaped = no
    boltHelped = no
    done3 = no
    v1 = no
    v2 = yes
    v3 = no
    leak = yes
    title "CHAPTER 3", 3, "Locked In"
    goal()
    wait 3.5
    showMessage "You wake up on a cold floor. This isn't your room… it's HIS basement!", 5
    wait 14
    broadcast "bolt unlocks"
end

when message "bolt unlocks"
    if c3step == 0
        c3step = 1
        playSound "unlock"
        unlock CellDoor
        wait 1
        showMessage "🤖 (whispering through the door) Psst! Friend! It's me, BOLT! I unlocked it.", 5
        wait 5
        showMessage "🤖 Grandpa thinks you'll tell everyone about me. He built a GIANT WALL around the yard overnight!", 6
        wait 6
        showMessage "🤖 Crawl through the vent with the red light (press C). I'll keep watch. Good luck!", 6
        goal()
    end
end

when message "outside"
    if c3step < 2
        c3step = 2
        title "THE YARD", 3, "…he built a WALL?!"
        wait 3
        showMessage "Way too tall to climb. There's a TRAMPOLINE locked in a cage in the corner… and a funny whale fountain in the pool.", 6
        wait 6
        showMessage "A sign on the cage says: CAGE OPENS WHEN THE WHALE SPLASHES. Press H for hints!", 5
        goal()
    end
end

when message "lever pulled"
    levers = levers + 1
    if levers == 3
        showMessage "⚡ All three yellow levers are down! The pool machine has power.", 4
    else
        showMessage "⚡ Yellow lever " + levers + " of 3.", 3
    end
    checkMachine()
end

when message "boiler on"
    boilerOn = yes
    showMessage "🔥 The boiler roars to life! Hot water for the whale.", 4
    checkMachine()
end

when message "valves changed"
    if v1 and v2 and v3 and not leak
        if not pipesOK
            pipesOK = yes
            playSound "splash"
            showMessage "💧 Water rushes through the pipes towards the pool!", 4
            for p in findAll("Pipe")
                p.setColor "#4fb3ff"
            end
        end
    else
        if pipesOK
            for p in findAll("Pipe")
                p.setColor "#8d9aa6"
            end
        end
        pipesOK = no
        if v1 and v2 and v3 and leak
            showMessage "💦 The water sprays out of the LEAKY pipe into the garden! Close that one.", 4
            burst "bubbles", LeakEnd.position
        end
    end
    checkMachine()
end

when message "fountain"
    title "SPLASH!", 2.5, "The Whale Fountain works!"
    playSound "powerup"
    TrampolineCage.glideTo CageDownSpot.position, 3
    wait 3
    showMessage "The cage around the trampoline sank into the ground!", 4
    goal()
end

when message "over the wall"
    if not escaped
        escaped = yes
        title "YOU'RE OUT!", 2, ""
        broadcast "chase home"
        goal()
    end
end

when message "halfway"
    if escaped and not boltHelped
        boltHelped = yes
        broadcast "bolt distracts"
    end
end

when message "made it home"
    if escaped and not done3
        done3 = yes
        broadcast "safe at home"
        letterbox yes
        Player.goTo PorchSpot.position
        wait 0.6
        subtitle "You turn around on the porch, out of breath…", 3
        wait 3.5
        subtitle "Mr. Grimsby is standing in the street. He doesn't shout. He just… looks sad.", 4
        wait 4.5
        playSound "slam"
        fadeOut 1
        wait 1.5
        title "CHAPTER 3 COMPLETE", 4, "You never went near that house again… for a long, long time."
        wait 5
        letterbox no
        loadScene "Chapter 4: Grown Up"
    end
end

when message "caught"
    if time - c3last < 2
        return
    end
    c3last = time
    caught = caught + 1
    fadeOut 0.4
    if escaped
        Player.goTo LandingSpot.position
    else
        Player.goTo CellSpot.position
    end
    wait 0.6
    fadeIn 0.6
    if escaped
        showMessage "He grabbed you! You wriggled free… RUN!", 3
    else
        showMessage "😠 “Back in the basement!” (The door is still unlocked, thanks to Bolt.)", 4
    end
end
`;
const C3_HINTS = `# 💡 HINTS: press H.
when key pressed "h"
    if c3step == 0
        showMessage "Hint: just wait a little… someone is coming to help.", 4
    elif c3step == 1
        showMessage "Hint: at the end of the dark corridor, a grate glows red near the floor. Press E on it, then C to crawl.", 5
    elif escaped
        showMessage "Hint: your house is across the street, south of the big wall.", 4
    elif fountainOn
        showMessage "Hint: the trampoline is in the corner by the gate. Climb the little ladder, bounce, and steer over the wall!", 5
    elif levers < 3
        showMessage "Hint: yellow levers are on the SHED ROOF (stack boxes), inside the POOL HUT (crawl in), and UPSTAIRS in his house (unbolt the stairs with a wrench from the garage).", 7
    elif not pipesOK
        showMessage "Hint: follow the pipe from the house to the pool. A handle ALONG the pipe is open; ACROSS is closed. The leaky side pipe must be CLOSED.", 7
    elif not boilerOn
        showMessage "Hint: the boiler is in his kitchen. The kitchen door is locked, but its back window isn't strong…", 5
    end
end
`;
const C3_GRIMSBY = `# 🧠 MR. GRIMSBY in Chapter 3. He walks around his new wall, and chases you if he sees you.
when start
    wear "mustache"
end

when message "caught"
    aiState "Patrol"
    goTo GrimsbyHome.position
end

when message "chase home"
    goTo GateOutside.position
    aiState "Chase"
    say "HEY!! HOW DID YOU GET OUT?!", 3
end

when message "bolt distracts"
    aiState "Wait"
    say "BOLT?! What are you doing up there?! Get away from that window!", 4
    wait 4.5
    aiState "Chase"
end

when message "safe at home"
    aiState "Calm"
    goTo GrimsbyStreetSpot.position
end

every 25 seconds
    if chance(45)
        say pick(["Nobody takes my Bolt.", "Stupid kids… telling everyone…", "This wall will keep them OUT.", "Where did that wrench go…"]), 3
    end
end
`;
const C3_BOLT = `# 🤖 BOLT watches from the upstairs window, and helps you one more time.
when start
    animate "wave"
end

when message "bolt distracts"
    playSound "crackle"
    burst "sparks"
    animate "celebrate"
    say "OVER HERE, GRANDPA! LOOK AT ME!", 4
    wait 4
    say "Run, friend! RUN!", 3
end
`;
const C3_VENT = `# The vent grate with the red light behind it.
off = no
when interact
    if not off
        off = yes
        playSound "creak"
        goTo Park.position
        showMessage "The grate came off! Press C to crawl inside.", 4
    end
end
`;
const C3_LEVER = `# A yellow lever. Pull it once.
pulled = no
when interact
    if pulled
        showMessage "Already pulled.", 2
        return
    end
    pulled = yes
    playSound "switch"
    turn 0, 0, 60
    broadcast "lever pulled"
end
`;
const C3_VALVE = `# 🔧 A valve: E turns it a quarter turn.
# Handle ALONG the pipe = open. ACROSS the pipe = closed.
# "which" says which valve this is (1, 2, 3, or 4 = the leaky side pipe).
global v1 = no
global v2 = yes
global v3 = no
global leak = yes
which = 1
isOpen = no

when interact
    isOpen = not isOpen
    playSound "creak"
    turn 0, 90, 0
    if which == 1
        v1 = isOpen
    elif which == 2
        v2 = isOpen
    elif which == 3
        v3 = isOpen
    else
        leak = isOpen
    end
    if isOpen
        showMessage "Valve OPEN (handle along the pipe)", 2
    else
        showMessage "Valve CLOSED (handle across the pipe)", 2
    end
    broadcast "valves changed"
end
`;
const C3_BOILER = `# 🔥 The boiler. It needs power from the 3 yellow levers.
on = no
when interact
    if on
        showMessage "It's already roaring.", 2
    elif levers < 3
        playSound "buzz"
        showMessage "Click… click… nothing. A label: NEEDS POWER (3 YELLOW LEVERS).", 4
    else
        on = yes
        playSound "powerup"
        burst "smoke"
        broadcast "boiler on"
    end
end
`;
const C3_WHALE = `# 🐋 The Whale Fountain: splashes when it has power, hot water and full pipes.
when message "fountain"
    startParticles Spout
    playSound "splash"
    repeat 3 times
        burst "bubbles"
        wait 0.6
    end
end
`;

function chapter3(p) {
  const s = scene(p, 'Chapter 3: Locked In', { sky: 'sunset', fog: true, fogDistance: 120, ambient: 0.8, gravity: -18, music: 'mystery' });
  const H = kit(p, s), B = H.B, S = H.S;
  const story = S('Ch3 Story', C3_STORY), hints = S('Ch3 Hints', C3_HINTS), brain = S('Ch3 Grimsby', C3_GRIMSBY), boltS = S('Ch3 Bolt', C3_BOLT);
  const ventS = S('Ch3 Vent', C3_VENT), leverS = S('Ch3 Yellow lever', C3_LEVER), valveS = S('Ch3 Valve', C3_VALVE), boilerS = S('Ch3 Boiler', C3_BOILER), whaleS = S('Ch3 Whale', C3_WHALE);
  H.basics(); H.rules(story, hints);
  B.ui('Help', 'H = hint · E = use · C = crawl · click = throw', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });
  // ===== ground (one hole: the trapdoor shaft in the shed) =====
  H.slab('Ground', 0, -60, 60, -50, 80, [[-1.5, -0.3, 5.2, 6.4]], '#6fbf4a', 1, { mr: { pattern: 'grass', tiling: 30 } });
  B.box('Street', [0, 0.02, 41], [120, 0.05, 9], '#4a4c57');
  for (let x = -56; x <= 56; x += 8) B.box('Street Line', [x, 0.06, 41], [3, 0.01, 0.25], '#f2f2f2', null, { noCol: true });
  // ===== THE WALL: 7 m of planks and barbed wire round the whole yard =====
  const WH = 7, WC = '#7a5230', plk = { mr: { pattern: 'planks', tiling: 6 } };
  B.wall('Giant Wall', 'x', -30, 30, -32, 0, WH, 0.6, WC, [], plk);
  B.wall('Giant Wall', 'x', -30, 30, 30, 0, WH, 0.6, WC, [{ c: 0, w: 4, h: 3.5, b: 0 }], plk);
  B.wall('Giant Wall', 'z', -32, 30, -30, 0, WH, 0.6, WC, [], plk);
  B.wall('Giant Wall', 'z', -32, 30, 30, 0, WH, 0.6, WC, [], plk);
  for (const [a, b, k, ax] of [[-30, 30, -32, 'x'], [-30, 30, 30, 'x'], [-32, 30, -30, 'z'], [-32, 30, 30, 'z']]) for (const dy of [0.25, 0.6]) B.box('Barbed Wire', ax === 'x' ? [(a + b) / 2, WH + dy, k] : [k, WH + dy, (a + b) / 2], ax === 'x' ? [b - a, 0.05, 0.05] : [0.05, 0.05, b - a], '#2b2b2b', null, { noCol: true });
  for (let i = -28; i <= 28; i += 4) for (const [x, z] of [[i, -32], [i, 30], [-30, i], [30, i]]) B.box('Wire Post', [x, WH + 0.4, z], [0.08, 0.8, 0.08], '#2b2b2b', null, { noCol: true });
  B.box('Gate', [0, 1.75, 30], [4, 3.5, 0.3], '#5b3a22', [{ type: 'Door', kind: 'swing', hinge: 'left', locked: true, key: 'Nothing opens this', lockedText: 'A huge RED padlock. Mr. Grimsby keeps that key on his belt, day and night.' }], { mr: { pattern: 'planks' } });
  B.box('Red Padlock', [0.6, 1.6, 29.75], [0.45, 0.5, 0.2], '#e03131', null, { noCol: true, mr: { style: 'shiny' } });
  H.note('Wall Sign', 'A sign on the wall', 'KEEP OUT\nNO VISITORS\nNO KIDS\nNO REPORTERS\nNOBODY TAKES MY BOLT', [10, 1.8, 29.6], [1.6, 1.1, 0.05], [0, 180, 0]);
  // ===== the house (x -14..6, z -26..-10), boarded up and bigger than you remember =====
  const HH = 3.6, HC = '#c06c84', HI = '#efe3cf';
  B.box('House Floor', [-4, 0.1, -18], [20, 0.2, 16], '#a07850', null, { mr: { pattern: 'planks', tiling: 5 } });
  B.wall('House Front', 'x', -14, 6, -10, 0, HH, 0.25, HC, [{ c: 0, w: 2, h: 2.6, b: 0 }, { c: -10, w: 1.8, h: 1.2, b: 1 }, { c: 3.5, w: 1.6, h: 1.2, b: 1 }], { mr: { pattern: 'bricks', tiling: 4 } });
  B.wall('House Back', 'x', -14, 6, -26, 0, HH, 0.25, HC, [{ c: -10, w: 1.6, h: 2.2, b: 0.5 }], { mr: { pattern: 'bricks', tiling: 4 } });
  B.wall('House Left', 'z', -26, -10, -14, 0, HH, 0.25, HC, [], { mr: { pattern: 'bricks', tiling: 4 } });
  B.wall('House Right', 'z', -26, -10, 6, 0, HH, 0.25, HC, [], { mr: { pattern: 'bricks', tiling: 4 } });
  B.wall('Kitchen Wall', 'x', -14, -6, -18, 0.2, HH - 0.2, 0.15, HI, [{ c: -8, w: 1.4, h: 2.4, b: 0 }]);
  B.wall('Kitchen Wall', 'z', -26, -18, -6, 0.2, HH - 0.2, 0.15, HI, []);
  H.door('Kitchen Door', [-8, 1.2, -18], [1.4, 2.4, 0.1], { locked: true, key: 'Nothing opens this', lockedText: 'Locked from the KITCHEN side. Maybe there\'s another way in… from outside?' });
  B.obj('Kitchen Window Glass', [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL(), { type: 'Breakable', strength: 4, pieces: 10, sound: 'crackle', loud: 3, message: 'window broke' }], { position: [-10, 1.6, -26], scale: [1.6, 2.2, 0.05] });
  for (const x of [-11.2, -8.8]) B.box('Board', [x, 1.6, -26.2], [0.15, 2.4, 0.08], '#8a6338', null, { noCol: true });
  H.box([-9, 0.45, -28.5]); H.box([-11, 0.45, -29]);
  H.use('Boiler', [-12.8, 1.1, -24.8], [1.2, 2.2, 1.2], '#c0392b', 'Switch on the boiler', boilerS, {}, { shape: 'cylinder', mr: { style: 'shiny' } });
  B.box('Kitchen Counter', [-6.9, 0.5, -21.6], [0.8, 1, 3], '#ffffff'); B.box('Old Fridge', [-6.8, 1, -24.6], [1, 2, 0.9], '#dfe6e9');
  // boarded windows everywhere
  for (const [x, z] of [[-10, -9.85], [3.5, -9.85]]) for (const dy of [-0.3, 0.3]) B.box('Board', [x, 1.6 + dy, z], [2, 0.18, 0.08], '#8a6338', null, { noCol: true, rot: [0, 0, dy * 20] });
  // the hall stairs: bolted hatch (wrench) → the loft
  B.box('House Stairs', [4.4, HH / 2, -18], [2.4, HH, 8], '#8a6338', null, { shape: 'ramp', rot: [0, 180, 0], mr: { pattern: 'planks' } });
  B.obj('Stair Hatch', [MR('cube', '#7f8c8d', { pattern: 'grid', style: 'shiny' }), COL(), { type: 'ItemLock', item: 'Wrench', prompt: 'Unbolt the stair gate', need: 'A metal gate bolted over the stairs. You need a WRENCH… is there a garage?', message: 'stairs open', remove: true, sound: 'unlock' }], { position: [4.4, 1.3, -13.6], scale: [2.6, 2.6, 0.12] });
  H.slab('Loft Floor', HH, -14, 6, -26, -10, [[3.1, 5.8, -22, -14]], '#a07850', 0.2, { mr: { pattern: 'planks', tiling: 5 } });
  B.wall('Loft Front', 'x', -14, 6, -10, HH, HH, 0.25, '#7d5fa6', [{ c: -8, w: 1.6, h: 1.3, b: 0.8 }, { c: 2, w: 1.6, h: 1.3, b: 0.8 }]);
  B.wall('Loft Back', 'x', -14, 6, -26, HH, HH, 0.25, '#7d5fa6', []);
  B.wall('Loft Left', 'z', -26, -10, -14, HH, HH, 0.25, '#7d5fa6', []); B.wall('Loft Right', 'z', -26, -10, 6, HH, HH, 0.25, '#7d5fa6', []);
  B.box('Loft Ceiling', [-4, HH * 2 + 0.1, -18], [20.4, 0.2, 16.4], '#5a3d6e');
  for (const [sx, ry] of [[-1, 90], [1, -90]]) B.box('Roof', [-4 + sx * 5.1, HH * 2 + 1.3, -18], [16.4, 2.4, 10.2], '#a5281c', null, { shape: 'ramp', rot: [0, ry, 0] });
  H.use('Loft Lever', [-12, HH + 1.1, -24], [0.15, 1, 0.15], '#ffd23f', 'Pull the yellow lever', leverS, {}, { mr: { style: 'shiny' } });
  B.box('Lever Base', [-12, HH + 0.5, -24], [0.6, 0.3, 0.6], '#555555');
  H.lamp([-4, HH + 2.6, -18], '#ffd9a0', 0.9, 10); H.lamp([-4, 2.6, -18], '#ffd9a0', 0.9, 10); H.lamp([-10, 2.6, -22], '#ffb070', 0.8, 7);
  B.box('Old Couch', [-10, 0.5, -13], [3, 0.8, 1.1], '#6c5ce7'); B.box('Loft Boxes', [0, HH + 0.5, -24.5], [1.4, 1, 1], '#c79a5a', null, { mr: { pattern: 'planks' } });
  B.obj('Loft Wardrobe', [MR('cube', '#8d6e63'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [-13.3, HH + 1.2, -14], scale: [0.8, 2.4, 1.4] });
  H.actor('robot', 'Bolt', '#3d8bfd', [-8, HH + 0.9, -11], 180).components.push(scr(boltS));
  // ===== the basement cell, the corridor, the vent and the crawl tunnel (under the yard) =====
  H.room('Cell', -4, 2, -22, -16, -4, 3, '#5d5a55', { n: [{ c: -1, w: 1.4, h: 2.3, b: 0 }], s: [{ c: -1, w: 1.2, h: 0.4, b: 2.3 }] }, { floor: '#4a4640' });
  for (const dy of [-0.08, 0.08]) B.box('Board', [-1, -1.5 + dy, -22.15], [1.4, 0.1, 0.06], '#8a6338', null, { noCol: true });
  H.lamp([-1, -1.6, -21], '#ffcf8a', 0.5, 6);
  B.box('Cell Mattress', [0.8, -3.85, -20.5], [1.6, 0.3, 2.4], '#b8c2cc'); B.box('Cell Bucket', [-3.3, -3.7, -16.8], [0.5, 0.6, 0.5], '#7f8c8d', null, { shape: 'cylinder' });
  H.door('CellDoor', [-1, -2.85, -16], [1.4, 2.3, 0.1], { locked: true, key: 'Nothing opens this', lockedText: 'Locked. You peek through the keyhole: a dark corridor… and a red glow far away at the end.' }, { color: '#4a4f55', mr: { style: 'shiny' } });
  H.spot('CellSpot', [0.5, -2.8, -19.5]);
  B.box('Cell Ceiling', [-1, -1.06, -19], [6.2, 0.1, 6.2], '#3e3a36', null, { noCol: true }); B.box('Corridor Ceiling', [-1, -1.06, -8], [2.2, 0.1, 16], '#3e3a36', null, { noCol: true });
  H.room('Corridor', -2, 0, -16, 0, -4, 3, '#4a4744', { s: [{ c: -1, w: 1.4, h: 2.3, b: 0 }], n: [{ c: -0.9, w: 1.2, h: 1.1, b: 0 }] }, { floor: '#3a3632' });
  H.lamp([-1, -1.6, -10], '#8a9bb0', 0.35, 6);
  B.obj('Vent Grate', [MR('cube', '#7f8c8d', { pattern: 'grid', style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull off the grate', range: 2.2 }, scr(ventS)], { position: [-0.9, -3.45, -0.05], scale: [1.3, 1.15, 0.08] });
  B.light('Red Vent Light', [-1, -3.6, 1.2], 'point', '#ff2b2b', 2, 7);
  // crawl tunnel (1 m tall) from the corridor to the shed trapdoor
  B.box('Tunnel Floor', [-0.9, -4.08, 3], [1.4, 0.2, 7], '#3a3632');
  B.box('Tunnel Ceiling', [-0.9, -2.8, 2.4], [1.4, 0.1, 5.6], '#3a3632');
  for (const x of [-1.65, -0.15]) B.box('Tunnel Wall', [x, -3.4, 3], [0.1, 1.4, 7], '#4a4744');
  B.box('Tunnel End', [-0.9, -2, 6.5], [1.4, 4, 0.1], '#4a4744');
  for (const x of [-1.6, -0.2]) B.box('Shaft Wall', [x, -1.5, 5.8], [0.1, 3, 1.3], '#4a4744');
  B.obj('Shaft Ladder', [MR('cube', '#8a6338', { pattern: 'stripes' }), { type: 'Ladder', speed: 3.5, autoGrab: true }], { position: [-0.9, -1.7, 6.35], scale: [0.9, 4.6, 0.12] });
  H.lamp([-0.9, -3.3, 3.5], '#ff6b6b', 0.6, 4);
  // ===== the shed (the trapdoor comes up in here); lever on its roof =====
  B.wall('Shed', 'x', -3.4, 1.6, 3.6, 0, 2.6, 0.2, '#7a8f5a', []);
  B.wall('Shed', 'x', -3.4, 1.6, 8.4, 0, 2.6, 0.2, '#7a8f5a', [{ c: -0.9, w: 1.4, h: 2.2, b: 0 }]);
  B.wall('Shed', 'z', 3.6, 8.4, -3.4, 0, 2.6, 0.2, '#7a8f5a', []); B.wall('Shed', 'z', 3.6, 8.4, 1.6, 0, 2.6, 0.2, '#7a8f5a', []);
  B.box('Shed Roof', [-0.9, 2.7, 6], [5.4, 0.2, 5.2], '#4f5d3a');
  H.zone('outside', [-0.9, 1, 7.6], [1.6, 1.6, 1]);
  H.use('Shed Lever', [0.6, 3.3, 5], [0.15, 1, 0.15], '#ffd23f', 'Pull the yellow lever', leverS, {}, { mr: { style: 'shiny' } });
  B.box('Lever Base', [0.6, 2.95, 5], [0.6, 0.3, 0.6], '#555555');
  for (let i = 0; i < 3; i++) H.box([4 + i * 1.2, 0.45, 9 + i * 0.4]);
  // ===== the garage and the smashed-up car; the wrench =====
  B.wall('Garage', 'x', 12, 24, -26, 0, 3.4, 0.25, '#b2bec3', []);
  B.wall('Garage', 'z', -26, -14, 12, 0, 3.4, 0.25, '#b2bec3', []); B.wall('Garage', 'z', -26, -14, 24, 0, 3.4, 0.25, '#b2bec3', []);
  B.box('Garage Roof', [18, 3.5, -20], [12.4, 0.2, 12.4], '#636e72');
  B.box('Car Body', [17, 0.75, -20], [2.2, 1, 4.4], '#3d8bfd', null, { rot: [0, 8, -6], mr: { style: 'shiny' } });
  B.box('Car Top', [17, 1.55, -20.3], [1.9, 0.7, 2.2], '#3d8bfd', null, { rot: [0, 8, -6], mr: { style: 'shiny' } });
  B.box('Smashed Windshield', [17.1, 1.5, -18.9], [1.7, 0.6, 0.05], '#bfe6ff', null, { noCol: true, rot: [-30, 8, -6], mr: { opacity: 0.4 } });
  for (const [x, z, f] of [[16, -18.4, 1], [18.1, -18.6, 0], [15.8, -21.6, 0], [17.9, -21.8, 1]]) B.box('Tire', [x, f ? 0.22 : 0.35, z], [0.3, f ? 0.44 : 0.7, 0.7], '#222222', null, { shape: 'cylinder', rot: [0, 8, 90] });
  B.box('Workbench', [22.6, 0.5, -24], [2.4, 1, 1], '#8d6e63');
  H.item('Wrench', 'cube', '#95a5a6', [22.6, 1.08, -24], [0.12, 0.08, 0.6], 'got wrench', 'Unbolts things');
  H.lamp([18, 3, -20], '#ffe1b0', 0.8, 9);
  // ===== the pool, the Whale Fountain, the pump hut (crawl in) =====
  B.wall('Pool Wall', 'x', -24, -12, 2, 0, 1.2, 0.3, '#dfe6e9', []); B.wall('Pool Wall', 'x', -24, -12, 14, 0, 1.2, 0.3, '#dfe6e9', []);
  B.wall('Pool Wall', 'z', 2, 14, -24, 0, 1.2, 0.3, '#dfe6e9', []); B.wall('Pool Wall', 'z', 2, 14, -12, 0, 1.2, 0.3, '#dfe6e9', []);
  B.box('Pool Water', [-18, 0.9, 8], [11.7, 0.1, 11.7], '#4fb3ff', null, { noCol: true, mr: { pattern: 'water', opacity: 0.75 } });
  B.box('Pool Bottom', [-18, 0.05, 8], [11.7, 0.1, 11.7], '#74c0fc', null, { mr: { pattern: 'tiles', tiling: 4 } });
  const whale = B.obj('Whale', [MR('sphere', '#2f6fd8', { style: 'shiny' }), COL(), scr(whaleS)], { position: [-18, 1.6, 8], scale: [3.2, 2.2, 4.4] });
  void whale;
  B.box('Whale Tail', [-18, 2.4, 10.6], [2.2, 0.2, 1.2], '#2f6fd8', null, { shape: 'cone', rot: [70, 0, 0] });
  for (const x of [-18.7, -17.3]) B.box('Whale Eye', [x, 2.1, 5.9], [0.35, 0.35, 0.2], '#ffffff', null, { shape: 'sphere', noCol: true });
  B.obj('Spout', [{ type: 'Particles', preset: 'bubbles', playOnStart: false, rate: 90, speed: 9, spread: 0.25, gravity: -9, size: 0.35, color: '#bfe6ff', colorEnd: '#4fb3ff', life: 1.6 }], { position: [-18, 2.9, 7.6] });
  B.wall('Pool Hut', 'x', -29.6, -25, 16, 0, 2.4, 0.2, '#e17055', []);
  B.wall('Pool Hut', 'x', -29.6, -25, 20.5, 0, 2.4, 0.2, '#e17055', [{ c: -27.3, w: 1.4, h: 1.1, b: 0 }]);
  B.wall('Pool Hut', 'z', 16, 20.5, -25, 0, 2.4, 0.2, '#e17055', []);
  B.box('Pool Hut Roof', [-27.3, 2.5, 18.25], [4.8, 0.2, 4.7], '#7c4333');
  H.note('Hut Sign', 'Sign', 'POOL PUMP. DO NOT ENTER.\n(the door is so small, only a kid could crawl in…)', [-26.3, 1.5, 20.65], [0.9, 0.5, 0.05]);
  H.use('Hut Lever', [-28.6, 1.1, 17], [0.15, 1, 0.15], '#ffd23f', 'Pull the yellow lever', leverS, {}, { mr: { style: 'shiny' } });
  B.box('Lever Base', [-28.6, 0.5, 17], [0.6, 0.3, 0.6], '#555555'); H.lamp([-27.3, 2, 18], '#ffd9a0', 0.5, 5);
  // ===== pipes from the house to the pool, 3 valves + a leaky side pipe =====
  const PC = '#8d9aa6';
  H.beam('Pipe', [-14.3, 0.4, -22], [-18, 0.4, -22], 0.35, 0.35, PC);
  H.beam('Pipe', [-18, 0.4, -22], [-18, 0.4, 2], 0.35, 0.35, PC);
  H.beam('Pipe', [-18, 0.4, -11], [-26, 0.4, -11], 0.3, 0.3, PC);
  H.spot('LeakEnd', [-26, 0.6, -11]);
  const valve = (which, pos, open, alongX) => {
    B.box('Valve Body', pos, [0.6, 0.6, 0.6], '#c0392b', null, { shape: 'sphere' });
    const r = alongX ? (open ? 90 : 0) : (open ? 0 : 90);
    B.obj('Valve ' + which, [MR('cube', '#e74c3c', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Turn the valve', range: 2.4 }, { type: 'Script', script: valveS.id, vars: { which, isOpen: open } }], { position: [pos[0], pos[1] + 0.45, pos[2]], scale: [0.14, 0.14, 1.1], rotation: [0, r, 0] });
  };
  valve(1, [-18, 0.4, -16], false); valve(2, [-18, 0.4, -6], true); valve(3, [-18, 0.4, -1], false); valve(4, [-22, 0.4, -11], true, true);
  H.note('Pipe Tag', 'A tag on the pipe', 'PIPE TO THE WHALE.\nHandle ALONG the pipe = OPEN.\nHandle ACROSS the pipe = CLOSED.\n\nDON\'T leave the side pipe open or the garden floods!', [-17.6, 1.1, -19], [0.5, 0.35, 0.05], [0, 90, 0]);
  // ===== the trampoline in its cage, in the corner by the gate =====
  B.box('Trampoline Frame', [24, 0.8, 24], [3.4, 1.6, 3.4], '#2d3436');
  B.obj('Trampoline', [MR('cube', '#6c5ce7'), COL(), { type: 'Bouncy', power: 22 }], { position: [24, 1.65, 24], scale: [3, 0.1, 3] });
  B.obj('Step Ladder', [MR('cube', '#8a6338', { pattern: 'stripes' }), { type: 'Ladder', speed: 3, autoGrab: true }], { position: [22.1, 1, 24], scale: [0.12, 2, 0.9] });
  B.obj('TrampolineCage', [MR('cube', '#7f8c8d', { pattern: 'grid', opacity: 0.6, style: 'shiny', tiling: 3 }), COL()], { position: [24, 1.8, 24], scale: [4.6, 3.6, 4.6] });
  H.spot('CageDownSpot', [24, -2.2, 24]);
  H.note('Cage Sign', 'Sign on the cage', 'CAGE OPENS WHEN THE WHALE SPLASHES.\n(The whale needs: power from 3 yellow levers, the boiler ON, and full water pipes.)', [21.6, 1.3, 24], [0.05, 0.6, 0.9]);
  // ===== outside the wall: run home! =====
  H.zone('over the wall', [45, 2, 0], [28, 6, 70]);
  H.zone('over the wall', [0, 2, 33], [60, 6, 5]);
  H.spot('LandingSpot', [34, 1.5, 24]);
  H.zone('halfway', [10, 1.5, 41], [80, 3, 8]);
  // your house across the street
  B.wall('Your House', 'x', -6, 6, 52, 0, 6, 0.25, '#cfe6ff', [{ c: 0, w: 1.6, h: 2.4, b: 0 }, { c: -3.5, w: 1.8, h: 1.2, b: 1 }, { c: 3.5, w: 1.8, h: 1.2, b: 1 }]);
  B.wall('Your House', 'x', -6, 6, 62, 0, 6, 0.25, '#cfe6ff', []); B.wall('Your House', 'z', 52, 62, -6, 0, 6, 0.25, '#cfe6ff', []); B.wall('Your House', 'z', 52, 62, 6, 0, 6, 0.25, '#cfe6ff', []);
  for (const [sx, ry] of [[-1, 90], [1, -90]]) B.box('Your Roof', [sx * 3.3, 7, 57], [11, 2, 6.6], '#4d5d80', null, { shape: 'ramp', rot: [0, ry, 0] });
  B.box('Your Porch', [0, 0.15, 50.6], [5, 0.3, 2.6], '#8a6338');
  H.zone('made it home', [0, 1.4, 51], [3, 2.4, 2]);
  H.spot('PorchSpot', [0, 1.6, 51.5]);
  H.spot('GateOutside', [0, 0.5, 33]); H.spot('GrimsbyStreetSpot', [0, 0.5, 42.5]);
  for (const [x, z] of [[-40, 44], [-20, 50], [20, 50], [40, 46]]) { B.box('Tree Trunk', [x, 1.8, z], [0.8, 3.6, 0.8], '#7a5230', null, { shape: 'cylinder' }); B.box('Tree Top', [x, 5.2, z], [5, 4.6, 5], '#3c8a35', null, { shape: 'sphere', noCol: true }); }
  // hiding spots in the yard
  B.obj('Big Bush', [MR('sphere', '#2f7a30'), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the bush' }], { position: [8, 0.9, 10], scale: [2.4, 1.8, 2.4] });
  B.obj('Big Bush', [MR('sphere', '#2f7a30'), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the bush' }], { position: [-22, 0.9, 24], scale: [2.4, 1.8, 2.4] });
  B.obj('Rain Barrel', [MR('cylinder', '#3d6e3a'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the barrel' }], { position: [8, 0.8, -28], scale: [1.4, 1.6, 1.4] });
  H.lamp([0, 6, 0], '#ffd9a0', 1, 22); H.lamp([20, 5, 15], '#ffd9a0', 1, 18); H.lamp([-18, 5, 8], '#a5d8ff', 1, 16);
  // ===== Mr. Grimsby =====
  H.spot('GrimsbyHome', [0, 0.4, -6]);
  B.obj('GrimsbyRoute', [{ type: 'Path', points: [[0, 0.4, -6], [10, 0.4, -5], [20, 0.4, 2], [20, 0.4, 18], [8, 0.4, 24], [-8, 0.4, 25], [-10, 0.4, -2], [-4, 0.4, -6], [0, 0.4, -14], [0, 0.4, -6], [-15.5, 0.4, -6], [-15.5, 0.4, -28.5], [10, 0.4, -29], [10, 0.4, -12]], smooth: false, closed: true, show: false }]);
  H.grimsby('Neighbour', [0, 0.4, -6], 0, 'GrimsbyRoute', brain, { sight: 14 });
  H.player([0.5, -2.8, -19.5], 180);
}

/* =====================================================================
 * CHAPTER 4: GROWN UP
 * ===================================================================== */
const C4_STORY = `# 📜 CHAPTER 4: GROWN UP. 20 years later, you have to move back to Maple Street.
global caught = 0
global c4step = 0
global scared = no
global answered = no
global ringing = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    c4step = 0
    scared = no
    answered = no
    ringing = no
    title "CHAPTER 4", 3, "Grown Up"
    wait 3.5
    title "20 YEARS LATER", 3, "A tiny apartment in the big city"
    objective("Good morning! Look around your apartment")
    wait 5
    playSound "thud"
    Letter.goTo LetterSpot.position
    showMessage "Something just slid under your front door…", 4
    objective("Read the letter by the door")
end

when message "letter read"
    if c4step == 0
        c4step = 1
        objective("Pack your SUITCASE (next to the bed)")
    end
end

when message "packed"
    if c4step == 1
        c4step = 2
        fadeOut 1
        wait 1.2
        title "THE LONG DRIVE HOME", 3, "Back to Maple Street…"
        Player.goTo CarSpot.position
        wait 3
        fadeIn 1.5
        objective("Your old house… and across the street… what HAPPENED to Mr. Grimsby's house?")
    end
end

when message "at ruin"
    if c4step == 2
        c4step = 3
        showMessage "Burned down. Nothing left but black walls and ash… Where did Mr. Grimsby go? And Bolt?", 5
        wait 5
        Gloom.goTo GloomSpot.position
        playSound "growl"
        shake 0.3, 0.6
        showMessage "…something MOVED in the ashes.", 3
        wait 1.2
        scared = yes
        Gloom.chase Player, 2.4
        objective("RUN HOME! (your house, across the street)")
    end
end

when update
    if scared and Gloom.distanceTo(Player) < 1.6
        scared = no
        Gloom.stopChasing
        jumpscare
        wait 1.3
        Player.goTo PorchSpot.position
        scared = yes
        Gloom.goTo GloomSpot.position
        Gloom.chase Player, 2.4
    end
end

when message "home"
    if c4step == 3
        c4step = 4
        scared = no
        Gloom.stopChasing
        Gloom.goTo GloomWindowSpot.position
        playSound "slam"
        showMessage "You slam the door. Your heart is POUNDING. It's quiet in here… just like you remember.", 5
        objective("Look around your old home (photos!)")
        wait 6
        ringing = yes
        objective("The PHONE is ringing!")
        repeat until not ringing
            playSound "beep"
            wait 0.25
            playSound "beep"
            wait 1.6
        end
    end
end

when message "answered"
    if ringing
        ringing = no
        answered = yes
        subtitle "…bzzzt… f-friend…? Is that… you…? …bzzt…", 5
        wait 5.5
        subtitle "…the house… it REMEMBERS… …come… find… …bzzzzt…", 5
        wait 5.5
        playSound "static"
        showMessage "The line goes dead. You look out the window… something is standing in the ruins, watching your house.", 6
        objective("You're SO tired. Lie down on the COUCH")
    end
end

when message "sleep"
    if answered
        fadeOut 2
        wait 2.2
        title "zzz…", 3, "You fall into a deep, deep sleep"
        wait 3.5
        loadScene "Chapter 5: The Dream House"
    else
        showMessage "Not now. Maybe look around first…", 3
    end
end
`;
const C4_USE = `# Sends this object's message when you press E on it (only once if "once" is yes).
message = "used"
once = yes
used = no
when interact
    if once and used
        return
    end
    used = yes
    broadcast message
end
`;
const C4_LETTER = `# ✉️ The letter under the door.
when interact
    popup "Dear tenant,\\n\\nThis building will be knocked down next week to make room for a GIANT car park.\\n\\nPlease pack your things and leave by Friday.\\n\\nSorry!\\nThe Landlord\\n\\nP.S. Your old family house on MAPLE STREET is still empty, isn't it?", "EVICTION NOTICE"
    broadcast "letter read"
end
`;

function chapter4(p) {
  const s = scene(p, 'Chapter 4: Grown Up', { sky: 'sunset', fog: true, fogDistance: 110, ambient: 0.75, gravity: -18, music: 'mystery' });
  const H = kit(p, s), B = H.B, S = H.S;
  const story = S('Ch4 Story', C4_STORY), useS = S('Ch4 Use', C4_USE), letterS = S('Ch4 Letter', C4_LETTER);
  H.basics(); H.rules(story);
  // ===== the city apartment, far away from Maple Street =====
  B.box('City Ground', [205, -0.5, 0], [60, 1, 40], '#555a66');
  H.room('Apartment', 198, 208, -4, 4, 0, 3, '#e8e1d5', { n: [{ c: 205.5, w: 1.4, h: 2.3, b: 0 }], e: [{ c: 0, w: 2.6, h: 1.4, b: 0.9 }] }, { floor: '#9c7a54', floorX: { mr: { pattern: 'wood', tiling: 3 } }, ceil: '#f4efe6' });
  B.box('Apartment Door', [205.5, 1.15, 4], [1.4, 2.3, 0.1], '#6b3d1f');
  B.box('Bed', [199.6, 0.35, -2], [2, 0.5, 3], '#74b9ff'); B.box('Pillow', [199.6, 0.7, -3.1], [1.4, 0.2, 0.6], '#ffffff', null, { noCol: true });
  B.box('Desk', [206.6, 0.75, -2.8], [2, 0.08, 1], '#8d6e63'); B.box('Laptop', [206.6, 0.85, -2.8], [0.6, 0.04, 0.4], '#2d3436');
  B.box('Pizza Box', [203, 0.1, 1.5], [0.6, 0.08, 0.6], '#f7d794', null, { noCol: true });
  H.use('Suitcase', [201, 0.4, 0.4], [1, 0.7, 0.4], '#e17055', 'Pack your things', useS, { message: 'packed' });
  B.obj('Letter', [MR('cube', '#ffffff'), COL(), { type: 'Interactable', prompt: 'Read the letter', range: 2.4 }, scr(letterS)], { position: [205.5, -60, 3.2], scale: [0.5, 0.03, 0.35] });
  H.spot('LetterSpot', [205.5, 0.05, 3.3]);
  for (let i = 0; i < 12; i++) B.box('City Tower', [214 + (i % 4) * 9, 6 + (i % 3) * 5, -18 + Math.floor(i / 4) * 14], [6, 12 + (i % 3) * 10, 6], ['#636e72', '#2d3436', '#74828f'][i % 3], null, { noCol: true, mr: { pattern: 'grid', tiling: 3 } });
  H.lamp([203, 2.6, 0], '#ffe1b0', 1, 9);
  H.player([202, 1.5, -2], 0, { flashlight: 'toggle' });
  // ===== Maple Street, 20 years later =====
  B.box('Ground', [0, -0.5, 5], [130, 1, 120], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 30 } });
  B.box('Street', [0, 0.02, 4], [130, 0.05, 10], '#4a4c57');
  for (let x = -60; x <= 60; x += 8) B.box('Street Line', [x, 0.06, 4], [3, 0.01, 0.25], '#f2f2f2', null, { noCol: true });
  B.box('Pavement', [0, 0.1, 11], [130, 0.2, 4], '#c9c9c9'); B.box('Pavement', [0, 0.1, -3], [130, 0.2, 4], '#c9c9c9');
  B.box('Your Car', [7, 0.8, 7.5], [2, 1.1, 4.2], '#c0392b', null, { mr: { style: 'shiny' } }); B.box('Car Top', [7, 1.6, 7.2], [1.8, 0.6, 2.2], '#c0392b', null, { mr: { style: 'shiny' } });
  H.spot('CarSpot', [4.5, 1.5, 7.5]);
  for (const x of [-30, -10, 10, 30]) { B.box('Lamp Post', [x, 2.6, -5], [0.15, 5.2, 0.15], '#333333'); H.lamp([x, 5, -5], '#ffd9a0', 1.3, 14); }
  // your childhood house: bigger now (or are you bigger?)
  const YC = '#cfe6ff';
  B.box('Your Floor', [0, 0.1, 25], [12, 0.2, 10], '#b08a5a', null, { mr: { pattern: 'planks', tiling: 4 } });
  B.wall('Your Front', 'x', -6, 6, 20, 0, 3.2, 0.25, YC, [{ c: 0, w: 1.6, h: 2.4, b: 0 }, { c: -3.5, w: 1.8, h: 1.2, b: 1 }, { c: 3.5, w: 1.8, h: 1.2, b: 1 }]);
  B.wall('Your Back', 'x', -6, 6, 30, 0, 3.2, 0.25, YC, []); B.wall('Your Left', 'z', 20, 30, -6, 0, 3.2, 0.25, YC, []); B.wall('Your Right', 'z', 20, 30, 6, 0, 3.2, 0.25, YC, []);
  B.box('Your Ceiling', [0, 3.3, 25], [12.4, 0.2, 10.4], '#4d5d80');
  for (const [sx, ry] of [[-1, 90], [1, -90]]) B.box('Your Roof', [sx * 3.3, 4.4, 25], [11, 2, 6.6], '#4d5d80', null, { shape: 'ramp', rot: [0, ry, 0] });
  B.box('Your Porch', [0, 0.15, 18.6], [5, 0.3, 2.6], '#8a6338'); H.spot('PorchSpot', [0, 1.5, 22]);
  H.zone('home', [0, 1.2, 25.5], [10, 2, 8]);
  H.use('Couch', [-2.5, 0.45, 27], [3, 0.7, 1], '#e17055', 'Lie down', useS, { message: 'sleep', once: false });
  B.box('Couch Back', [-2.5, 0.9, 27.6], [3, 0.8, 0.25], '#d35d43');
  B.box('Side Table', [1.2, 0.4, 27.2], [0.8, 0.8, 0.8], '#6b4a2f');
  H.use('Phone', [1.2, 0.9, 27.2], [0.35, 0.15, 0.25], '#2d3436', 'Answer the phone', useS, { message: 'answered', once: false });
  B.obj('Old Photo', [MR('cube', '#ffd23f'), COL(), { type: 'Popup', title: 'An old photo', text: 'You, age 9, on this very porch, holding a red ball.\n\nIn the corner of the photo, in an upstairs window across the street… a little blue robot, waving.', style: 'paper', prompt: 'Look at the photo' }], { position: [-5.85, 1.7, 24], scale: [0.05, 0.6, 0.8] });
  B.obj('Moving Boxes', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), { type: 'Popup', title: 'Your old toy box', text: 'A red ball. A flashlight. A drawing of a robot named BOLT.\n\nAnd a note in your own messy handwriting: "Never go back there. NEVER."', style: 'paper', prompt: 'Open the box' }], { position: [3.5, 0.45, 22], scale: [1, 0.7, 0.8] });
  H.lamp([0, 2.8, 25], '#ffe1b0', 1, 9);
  // Mr. Grimsby's house: a burned-out ruin
  B.box('Ash', [0, 0.05, -26], [32, 0.1, 24], '#3a3530', null, { mr: { pattern: 'stone', tiling: 6 } });
  const ruin = [[-16, -14, 'x', 16, 2.2], [-16, -38, 'x', 10, 4.5], [8, -38, 'x', 8, 1.2], [-16, -38, 'z', 24, 3.2], [16, -30, 'z', 16, 5.5], [-3, -24, 'z', 10, 2.8], [4, -14, 'x', 12, 1.4], [-8, -26, 'x', 9, 3.6]];
  for (const [x, z, ax, len, h] of ruin) B.box('Burned Wall', ax === 'x' ? [x + len / 2, h / 2, z] : [x, h / 2, z + len / 2], ax === 'x' ? [len, h, 0.35] : [0.35, h, len], '#2b2622', null, { mr: { pattern: 'bricks', tiling: 3 } });
  for (let i = 0; i < 9; i++) B.box('Fallen Beam', [-12 + i * 3, 0.4 + (i % 3) * 0.3, -18 - (i * 7) % 18], [0.4, 0.4, 5], '#1e1a17', null, { rot: [(i % 3) * 8, i * 37, (i % 2) * 20] });
  B.box('Burned Tower', [-4.75, 4, -17.75], [5.5, 8, 5.5], '#2b2622', null, { mr: { pattern: 'bricks', tiling: 3 } });
  for (const [x, z] of [[-6, -22], [8, -30], [-10, -32]]) B.obj('Smoke', [{ type: 'Particles', preset: 'smoke', playOnStart: true, rate: 6 }], { position: [x, 0.5, z] });
  for (let x = -16; x <= 16; x += 4) B.box('Caution Tape', [x, 0.9, -9], [3.8, 0.12, 0.02], '#ffd23f', null, { noCol: true });
  B.obj('Sign', [MR('cube', '#ffffff'), COL(), { type: 'Popup', title: 'A rusty sign', text: 'DANGER - FIRE DAMAGE - KEEP OUT\n\nUnderneath, someone scratched: "WHERE IS BOLT?"', style: 'paper', prompt: 'Read' }], { position: [-6, 1.1, -9.2], scale: [1.2, 0.8, 0.05] });
  H.zone('at ruin', [0, 1.4, -11], [34, 2.6, 4]);
  const gloom = H.actor('monster', 'Gloom', '#0b0b14', [0, -60, -22], 0, { tag: 'Gloom' });
  void gloom;
  H.spot('GloomSpot', [0, 0.4, -22]); H.spot('GloomWindowSpot', [0, 0.4, -12]);
  for (const [x, z, c] of [[-40, 28, '#ffd6a5'], [40, 28, '#caffbf'], [-44, -24, '#e4c1f9'], [46, -26, '#fde2e4']]) { B.box('Other House', [x, 3, z], [12, 6, 10], c); B.box('Other Roof', [x, 6.8, z], [13, 1.6, 11], '#7a5a4a'); }
  for (const [x, z] of [[-28, -14], [24, 22], [-24, 22], [34, -8]]) { B.box('Tree Trunk', [x, 1.8, z], [0.8, 3.6, 0.8], '#7a5230', null, { shape: 'cylinder' }); B.box('Tree Top', [x, 5.2, z], [5, 4.6, 5], '#3c8a35', null, { shape: 'sphere', noCol: true }); }
}

/* =====================================================================
 * CHAPTER 5: THE DREAM HOUSE
 * ===================================================================== */
const C5_STORY = `# 📜 CHAPTER 5: THE DREAM HOUSE. A huge, wobbly dream version of Mr. Grimsby's house.
# Find a way into the BASEMENT: it needs a crowbar (the planks) and a keycard.
# On the way: beat the 3 FEAR ROOMS to learn 3 powers:
#   Fear Store  → crouch to turn INVISIBLE
#   Fear Dark   → DOUBLE JUMP
#   Fear School → SHOVE (V)

global caught = 0
global c5start = no
global hasMagnet = no
global hasBlue = no
global hasCrowbar = no
global hasRecord = no
global trainOn = no
global hasKeycard = no
global globeOn = no
global targets = 0
global hasRed = no
global m1 = no
global m2 = no
global m3 = no
global recordOut = no
global plants = 0
global storeDone = no
global darkDone = no
global schoolDone = no
global sneak = no
global shove = no
global c5last = -10
global inBasement = no

function objective(text)
    Objective.text = "🎯 " + text
end

function powers()
    t = ""
    if sneak
        t = t + "👻 Sneak (crouch) "
    end
    if darkDone
        t = t + "🦘 Double jump "
    end
    if shove
        t = t + "✋ Shove (V)"
    end
    if t == ""
        t = "(none yet: beat the Fear Rooms!)"
    end
    Powers.text = "Powers: " + t
end

function goal()
    powers()
    if inBasement
        objective("Get through the basement… don't let anything catch you")
    elif not hasMagnet
        objective("Explore the dream house. Something useful is in a glass case in the PARTY room")
    elif not hasBlue
        objective("Pick the magnet in your bag and press Q at something METAL. The BLUE KEY is high up in the train hall")
    elif not hasCrowbar
        objective("The blue key opens the CROWBAR ROOM (through the kitchen). Then cool the crowbar down…")
    elif not hasRecord
        objective("The music room's gramophone needs a RECORD. Tidy the CHILDREN'S BEDROOM (upstairs)")
    elif not trainOn
        objective("Play the record on the green GRAMOPHONE in the music room")
    elif not hasKeycard
        objective("Ride the TRAIN up to the generator room. Turn it OFF to grab the keycard")
    elif not hasRed
        objective("Find the RED KEY: grow the plants upstairs, bring the GLOBE to the music room, hit the 3 targets")
    elif not (storeDone and darkDone and schoolDone)
        objective("The Fear Wing (front yard) is open! Beat all 3 fears. Done: " + fearsDone() + "/3")
    else
        objective("You're ready. Open the BASEMENT (hall): planks + keycard")
    end
end

function fearsDone()
    n = 0
    if storeDone
        n = n + 1
    end
    if darkDone
        n = n + 1
    end
    if schoolDone
        n = n + 1
    end
    return n
end

when start
    goal()
    hasMagnet = no
    hasBlue = no
    hasCrowbar = no
    hasRecord = no
    trainOn = no
    hasKeycard = no
    globeOn = no
    targets = 0
    hasRed = no
    m1 = no
    m2 = no
    m3 = no
    recordOut = no
    plants = 0
    storeDone = no
    darkDone = no
    schoolDone = no
    sneak = no
    shove = no
    inBasement = no
    title "CHAPTER 5", 3, "The Dream House"
    wait 3
    showMessage "This is Mr. Grimsby's house… but HUGE, crooked, and full of things from your childhood.", 5
    wait 5
    showMessage "He's here too. Sneak around him, hide in wardrobes, and find the way down to the BASEMENT. (H = hint)", 6
    goal()
end

# ----- items -----
when message "got magnet"
    hasMagnet = yes
    showMessage "🧲 An ELECTROMAGNET! Pick it in your bag (1-8), point at something metal, press Q.", 6
    goal()
end
when message "got blue key"
    hasBlue = yes
    goal()
end
when message "got hot crowbar"
    showMessage "🔥 OUCH! The crowbar is glowing HOT. Way too hot to use… cool it down somewhere COLD.", 5
end
when message "got crowbar"
    hasCrowbar = yes
    goal()
end
when message "got record"
    hasRecord = yes
    goal()
end
when message "got keycard"
    hasKeycard = yes
    showMessage "💳 The KEYCARD! It says BASEMENT on it.", 4
    goal()
end
when message "got red key"
    hasRed = yes
    showMessage "🔴 The RED KEY! It opens the FEAR WING, the crooked tower in the front yard.", 5
    goal()
end
when message "got watering can"
    showMessage "🚿 A watering can! The seedlings upstairs look thirsty.", 4
end

# ----- the electromagnet (Q) -----
when key pressed "q"
    if selectedItem() == "Electromagnet"
        t = lookingAt(25)
        # pointing at the shelf next to a key counts too
        if t != nothing and t.tag != "Metal"
            m = t.closest("Metal")
            if m != nothing and t.distanceTo(m) < 2.5
                t = m
            end
        end
        if t == nothing
            showMessage "🧲 Point the magnet at something first.", 2
        elif t.tag == "Metal"
            playSound "magic"
            t.glideTo camera.position + camera.forward * 1.6, 0.9
            showMessage "🧲 KLANK! It flew right to you! Press E to grab it.", 3
        else
            playSound "buzz"
            showMessage "🧲 Nothing happens. It only pulls METAL things.", 2
        end
    end
end

# ----- the children's bedroom: three toys on three mats -----
function checkMats()
    if m1 and m2 and m3 and not recordOut
        recordOut = yes
        playSound "magic"
        burst "confetti", RecordSpot.position
        Record.goTo RecordSpot.position
        WardrobeDoor.glideBy (0, 0, 1.3), 0.6
        showMessage "✨ The room is tidy! The wardrobe creaks open… there's a RECORD inside.", 5
    end
end
when message "mat 1 on"
    m1 = yes
    checkMats()
end
when message "mat 1 off"
    m1 = no
end
when message "mat 2 on"
    m2 = yes
    checkMats()
end
when message "mat 2 off"
    m2 = no
end
when message "mat 3 on"
    m3 = yes
    checkMats()
end
when message "mat 3 off"
    m3 = no
end

# ----- the gramophone wakes the train -----
when message "train on"
    trainOn = yes
    flickerLights 1.5
    title "♪ ♫ ♪", 2, "The whole house starts to hum…"
    wait 2
    showMessage "🚂 TOOT TOOT! The toy train in the train hall woke up! Step on it and press E.", 5
    goal()
end

# ----- the generator -----
when message "generator off"
    flickerLights 2
    EnergyField.goTo Park.position
    Keycard.goTo KeycardSpot.position
    showMessage "⚡ The generator rattles to a stop. The glowing force field is gone!", 4
end

# ----- plants, globe and targets -----
when message "plant grew"
    plants = plants + 1
    if plants == 3
        showMessage "🌱 All three plants are GIANT now! Their leaves make stairs up to the high shelf.", 5
    else
        showMessage "🌱 Whoa! It grew HUGE! (" + plants + "/3)", 3
    end
end
when message "globe placed"
    if not globeOn
        globeOn = yes
        playSound "powerup"
        for i from 1 to 3
            find("Target" + i).goTo find("TargetSpot" + i).position
            find("Ball" + i).goTo find("BallSpot" + i).position
        end
        showMessage "🌍 The globe spins! Three TARGETS pop out of the walls, and balls roll out. Throw a ball at each target (E, then click)!", 7
    end
end
when message "target hit"
    targets = targets + 1
    if targets == 3
        showMessage "🎯 All three targets! The lever by the globe clicked free.", 4
    else
        showMessage "🎯 " + targets + " of 3!", 2
    end
end

# ----- the Fear Rooms -----
when message "store done"
    storeDone = yes
    sneak = yes
    title "FEAR CONQUERED", 3, "THE STORE"
    showMessage "👻 New power: SNEAK. While you crouch (C), nothing can see you!", 6
    goal()
end
when message "dark done"
    darkDone = yes
    unlockAbility "doubleJump"
    title "FEAR CONQUERED", 3, "THE DARK"
    showMessage "🦘 New power: DOUBLE JUMP. Press Space again in the air!", 6
    goal()
end
when message "school done"
    schoolDone = yes
    shove = yes
    title "FEAR CONQUERED", 3, "THE SCHOOL"
    showMessage "✋ New power: SHOVE. Press V when someone grabs at you!", 6
    goal()
end

# ----- powers -----
when message "started crawling"
    if sneak
        invisible yes
    end
end
when message "stopped crawling"
    invisible no
end

when key pressed "v"
    if not shove
        return
    end
    e = Player.closest("Enemy")
    if e != nothing and Player.distanceTo(e) < 3.2
        d = e.position - Player.position
        playSound "punch"
        shake 0.25, 0.25
        e.aiState "Stunned"
        e.glideBy (d.x * 1.6, 0, d.z * 1.6), 0.35
        broadcast "shoved"
    end
end

# ----- caught -----
when message "caught"
    if time - c5last < 2
        return
    end
    c5last = time
    caught = caught + 1
    fadeOut 0.4
    if inBasement
        Player.goTo AfterFenceSpot.position
    else
        Player.goTo DreamStart.position
    end
    wait 0.6
    fadeIn 0.6
    showMessage "😠 He threw you out! (You keep everything you found.)", 3
end

when message "go basement"
    if inBasement
        return
    end
    if not (storeDone and darkDone and schoolDone)
        showMessage "Something in the dark down there is WAITING for you. You're not ready… beat the 3 fears first.", 5
        Player.goTo HallSpot.position
        return
    end
    inBasement = yes
    fadeOut 0.8
    Player.goTo BasementStart.position
    wait 1
    fadeIn 1
    title "THE BASEMENT", 3, "…it looks like the one from when you were little"
    goal()
end
`;
const C5_HINTS = `# 💡 HINTS: press H.
when key pressed "h"
    if inBasement
        showMessage "Hint: crouch (C) to turn invisible near the shadow. Double jump the fence. Press V to shove him!", 6
    elif not hasMagnet
        showMessage "Hint: the presents in the party room have numbers. Type them on the glass case, BIGGEST present first.", 6
    elif not hasBlue
        showMessage "Hint: the blue key sits on a ledge high on the back wall of the train hall (behind the music room).", 5
    elif not hasCrowbar
        showMessage "Hint: the hot crowbar is in the crowbar room. Put it in the giant FREEZER in the kitchen and wait.", 5
    elif not hasRecord
        showMessage "Hint: children's bedroom = upstairs, up the ramp in the party room. Put the 3 toys on the 3 coloured mats.", 6
    elif not trainOn
        showMessage "Hint: the green gramophone is in the music room, the middle room downstairs.", 4
    elif not hasKeycard
        showMessage "Hint: stand on the train at its station in the train hall and press E. At the top, cross the bridge.", 5
    elif not hasRed
        showMessage "Hint: watering can = kitchen. Plant room = upstairs, up the ramp in the kitchen. Then carry the globe down to the music room stand.", 7
    elif not (storeDone and darkDone and schoolDone)
        showMessage "Hint: the Fear Wing is the crooked tower in the front yard. Red key!", 4
    else
        showMessage "Hint: the basement door is in the back of the entrance hall.", 4
    end
end
`;
const C5_BRAIN = `# 🧠 Mr. Grimsby in the dream house.
when start
    wear "mustache"
end
when message "caught"
    aiState "Patrol"
    goTo DreamGrimsbyHome.position
end
every 30 seconds
    if chance(40)
        say pick(["This house remembers EVERYTHING.", "Where are you, kid?", "Bolt…? Is that you?", "I can hear you breathing…"]), 3
    end
end
`;
const C5_KEYPAD = `# The glass case: the right code opens it (keypad part sends "case open").
when message "case open"
    playSound "unlock"
    CaseGlass.goTo Park.position
    Electromagnet.goTo MagnetSpot.position
    showMessage "The glass slides away!", 3
end
`;
const C5_FREEZER = `# ❄️ The giant freezer cools down the hot crowbar.
cooling = no
ready = no
when interact
    if ready
        ready = no
        give "Crowbar"
        playSound "coin"
        showMessage "❄️ An ICE-COLD crowbar! Perfect for prying planks.", 4
        broadcast "got crowbar"
    elif cooling
        showMessage "Still cooling… brrr.", 2
    elif has("Hot Crowbar")
        take "Hot Crowbar"
        cooling = yes
        playSound "whoosh"
        showMessage "You put the glowing crowbar in the freezer. TSSSSS! Give it 20 seconds…", 4
        wait 20
        cooling = no
        ready = yes
        playSound "ding"
        showMessage "🔔 DING! The crowbar is cool. Take it out of the freezer!", 4
    else
        showMessage "A freezer as big as a car, full of ice cubes the size of chairs.", 3
    end
end
`;
const C5_GRAMO = `# 🎵 The green gramophone. Put a record on it!
playing = no
when interact
    if playing
        showMessage "♪ La la la… ♪", 2
    elif has("Record")
        take "Record"
        playing = yes
        playMusic "lullaby"
        spin 40
        broadcast "train on"
    else
        showMessage "A big green gramophone. No record on it…", 3
    end
end
`;
const C5_TRAIN = `# 🚂 The toy train: press E while it's at a station to ride to the other one.
global riding = no
up = no
when interact
    if not trainOn
        showMessage "The train is asleep. Maybe some music would wake it up?", 3
        return
    end
    if riding
        return
    end
    riding = yes
    playSound "whoosh"
    if up
        for i from 6 to 1
            glideTo find("TrainP" + i).position, 1.3
        end
        glideTo StationA.position, 1.3
        up = no
        Player.goTo StationAStop.position
    else
        for i from 1 to 6
            glideTo find("TrainP" + i).position, 1.3
        end
        glideTo StationB.position, 1.3
        up = yes
        Player.goTo StationBStop.position
    end
    Player.velocity = (0, 0, 0)
    riding = no
end
when update
    if riding
        Player.goTo me.position + (0, 1.6, 0)
        Player.velocity = (0, 0, 0)
    end
end
`;
const C5_SWITCH = `# The generator switch.
off = no
when interact
    if not off
        off = yes
        playSound "switch"
        turn 0, 0, -70
        broadcast "generator off"
    end
end
`;
const C5_SEED = `# 🌱 A thirsty seedling. Water it with the watering can!
n = 1
grown = no
when interact
    if grown
        showMessage "It's ENORMOUS now.", 2
    elif has("Watering Can")
        grown = yes
        playSound "magic"
        burst "leaves"
        find("Stalk" + n).goTo find("StalkSpot" + n).position
        find("Leaf" + n + "a").goTo find("LeafSpot" + n + "a").position
        find("Leaf" + n + "b").goTo find("LeafSpot" + n + "b").position
        broadcast "plant grew"
    else
        showMessage "A tiny seedling. Its soil is dry as dust.", 3
    end
end
`;
const C5_TARGET = `# 🎯 A target: hit it with a ball!
hit = no
when touch "Ball"
    if not hit
        hit = yes
        playSound "ding"
        setColor "#3ddc84"
        burst "stars"
        broadcast "target hit"
    end
end
`;
const C5_STANDLEVER = `# The lever on the globe stand.
pulled = no
when interact
    if pulled
        return
    end
    if targets < 3
        showMessage "It won't budge. Something has to happen first…", 3
        return
    end
    pulled = yes
    playSound "switch"
    turn 0, 0, 60
    RedKey.goTo RedKeySpot.position
    showMessage "A little cage pops open in the floor: the RED KEY!", 4
end
`;
const C5_FEARDOOR = `# A painted door in the Fear Wing. Takes you into a Fear Room.
dest = "StoreStart"
msg = "enter store"
done = "storeDone"
when interact
    if (done == "storeDone" and storeDone) or (done == "darkDone" and darkDone) or (done == "schoolDone" and schoolDone)
        showMessage "✅ You already beat this fear.", 2
        return
    end
    fadeOut 0.6
    Player.goTo find(dest).position
    wait 0.8
    fadeIn 0.8
    broadcast msg
end
`;
const C5_STORE = `# 🛒 FEAR STORE: a dark supermarket full of mannequin shoppers.
# Collect the 5 things on the list, then bring them to the checkout.
# Get caught and you start again at the door (you keep what you have).
global storeCaught = -10
when message "enter store"
    title "FEAR STORE", 3, "Don't let them see you"
    for m in findAll("Shopper")
        m.aiState "Shop"
    end
    wait 3
    popup "SHOPPING LIST\\n\\n🥛 Milk\\n🍞 Bread\\n🥣 Cereal\\n🍎 Apples\\n🧀 Cheese\\n\\nBring everything to the CHECKOUT.\\nThe shoppers are mannequins… they only move when they see you.", "Mum's list"
end
when message "store caught"
    if time - storeCaught < 2
        return
    end
    storeCaught = time
    caught = caught + 1
    fadeOut 0.3
    Player.goTo StoreStart.position
    wait 0.5
    fadeIn 0.5
    showMessage "A cold plastic hand on your shoulder… you're back at the door. (You keep your shopping.)", 4
end
when message "checkout"
    missing = []
    for thing in ["Milk", "Bread", "Cereal", "Apples", "Cheese"]
        if not has(thing)
            missing.add(thing)
        end
    end
    if missing.length > 0
        Manager.say "Still missing: " + join(missing, ", "), 4
        return
    end
    for thing in ["Milk", "Bread", "Cereal", "Apples", "Cheese"]
        take thing
    end
    Manager.say "Everything on the list. Well done.", 3
    playSound "cash"
    for m in findAll("Shopper")
        m.aiState "Off"
    end
    wait 3
    fadeOut 0.6
    Player.goTo FearWingSpot.position
    wait 0.8
    fadeIn 0.8
    broadcast "store done"
end
`;
const C5_DARK = `# 🌑 FEAR DARK: a GIANT dark closet. Climb all the way up to the light switch.
when message "enter dark"
    title "FEAR DARK", 3, "It's just a closet… a really, really big one"
    wait 3
    showMessage "Press F for your flashlight. Climb the boxes, shoes and shelves to the LIGHT SWITCH at the very top!", 6
end
when message "fell down"
    showMessage "Oof! Back to the bottom… try again!", 2
end
when message "light on"
    for l in findAll("Closet Light")
        l.setBrightness 2.5
    end
    playSound "powerup"
    title "CLICK!", 2, "The lights come on… it's just old coats and shoes."
    wait 3.5
    fadeOut 0.6
    Player.goTo FearWingSpot.position
    wait 0.8
    fadeIn 0.8
    broadcast "dark done"
end
`;
const C5_SCHOOL = `# 🏫 FEAR SCHOOL: when the bell rings, the STUDENTS or the TEACHERS wake up.
# Hide in lockers (E) when they're awake. Get to the end of the hall!
global studentsAwake = yes
global inSchool = no
global schoolCaught = -10

when start
    inSchool = no
end

function wake()
    for m in findAll("Student")
        if studentsAwake
            m.aiState "Watch"
        else
            m.aiState "Off"
        end
    end
    for m in findAll("Teacher")
        if studentsAwake
            m.aiState "Off"
        else
            m.aiState "Watch"
        end
    end
    if studentsAwake
        BellText.text = "🔔 The STUDENTS are awake!"
    else
        BellText.text = "🔔 The TEACHERS are awake! (they're faster…)"
    end
end

when message "enter school"
    inSchool = yes
    studentsAwake = yes
    title "FEAR SCHOOL", 3, "No running in the halls!"
    wake()
    wait 3
    showMessage "When the bell rings, a different group wakes up. Hide in a LOCKER (E) if they see you!", 6
end

every 15 seconds
    if inSchool
        studentsAwake = not studentsAwake
        playSound "bell"
        wake()
    end
end

when message "school caught"
    if time - schoolCaught < 2
        return
    end
    schoolCaught = time
    caught = caught + 1
    fadeOut 0.3
    Player.goTo SchoolStart.position
    wait 0.5
    fadeIn 0.5
    showMessage "“DETENTION!” …back to the start of the hall.", 3
end

when message "school boss"
    if inSchool
        for m in findAll("Student")
            m.aiState "Off"
        end
        for m in findAll("Teacher")
            m.aiState "Off"
        end
        BellText.text = ""
        inSchool = no
        Principal.wakeUp()
    end
end

when key pressed "v"
    if Principal.distanceTo(Player) < 3.4
        Principal.pushed()
    end
end
`;
const C5_PRINCIPAL = `# 🧍 The giant mannequin at the end of the school hall. It shoves you… shove it back (V)!
hp = 3
active = no
function wakeUp()
    if active or hp <= 0
        return
    end
    active = yes
    say "…NO… RUNNING… IN… THE… HALLS…", 3
    chase Player, 1.3
    showMessage "It's pushing you back! Get close and press V to PUSH BACK!", 5
end
function pushed()
    if not active or hp <= 0
        return
    end
    hp = hp - 1
    playSound "punch"
    shake 0.3, 0.3
    d = me.position - Player.position
    glideBy (d.x * 1.2, 0, d.z * 1.2), 0.3
    if hp <= 0
        active = no
        stopChasing
        animate "dead"
        playSound "thud"
        showMessage "It toppled over! You pushed back… and it worked.", 4
        wait 3
        fadeOut 0.6
        Player.goTo FearWingSpot.position
        wait 0.8
        fadeIn 0.8
        broadcast "school done"
    else
        say "…!", 1
    end
end
every 1 seconds
    if active and distanceTo(Player) < 2.3
        knockPlayer ((Player.x - me.x) * 4, 3, (Player.z - me.z) * 4)
        playSound "thud"
    end
end
`;
const C5_BASEBRAIN = `# 🧠 Mr. Grimsby in the basement: waits behind the fence, then won't let you pass.
when start
    wear "mustache"
end
when message "caught"
    if not gateOpen
        aiState "Wait"
        goTo GrimsbyBaseSpot.position
        wait 2
        aiState "Chase"
    end
end
`;
const C5_BASE = `# 🕳️ THE BASEMENT: the shadow, the fence, and Mr. Grimsby.
global gloomLast = -10
global gateOpen = no
global grimsbyOut = no

when start
    gateOpen = no
    grimsbyOut = no
end
when message "gloom caught"
    if time - gloomLast < 2
        return
    end
    gloomLast = time
    caught = caught + 1
    jumpscare
    wait 1.2
    Player.goTo BasementStart.position
    showMessage "The shadow got you… Crouch (C) to turn invisible when it's near!", 4
end
when message "past fence"
    if not grimsbyOut
        grimsbyOut = yes
        BasementGrimsby.aiState "Chase"
        BasementGrimsby.say "YOU! You can't go down there!", 3
        showMessage "He's here! When he grabs at you, press V to SHOVE him!", 5
    end
end
when message "shoved"
    if grimsbyOut and not gateOpen and BasementGrimsby.distanceTo(Player) < 6
        gateOpen = yes
        wait 0.4
        BasementGrimsby.aiState "Calm"
        BasementGrimsby.animate "sit"
        open BasementGate
        showMessage "He fell down! GO, through the gate!", 3
    end
end
when message "gate shut"
    if gateOpen
        close BasementGate
        lock BasementGate
        playSound "slam"
        shake 0.3, 0.4
        wait 1.5
        BasementGrimsby.say "…I just wanted… to keep him SAFE… *sniff*", 5
        showMessage "He's crying on the other side of the door. The long hallway ahead looks… familiar.", 5
    end
end
when message "last door"
    for l in findAll("Padlock")
        l.glideBy (0, -2, 0), 0.8
    end
    playSound "unlock"
    showMessage "The door with THREE LOCKS… the one he caught you at, all those years ago. The locks fall off on their own.", 6
end
when message "through door"
    fadeOut 1.5
    wait 1.8
    loadScene "Chapter 6: The Giant"
end
`;

function chapter5(p) {
  const s = scene(p, 'Chapter 5: The Dream House', { sky: 'night', fog: true, fogDistance: 120, ambient: 0.95, gravity: -18, music: 'mystery' });
  const H = kit(p, s), B = H.B, S = H.S;
  const story = S('Ch5 Story', C5_STORY), hints = S('Ch5 Hints', C5_HINTS), brain = S('Ch5 Grimsby', C5_BRAIN), keypadS = S('Ch5 Glass case', C5_KEYPAD);
  const freezerS = S('Ch5 Freezer', C5_FREEZER), gramoS = S('Ch5 Gramophone', C5_GRAMO), trainS = S('Ch5 Train', C5_TRAIN), switchS = S('Ch5 Generator switch', C5_SWITCH);
  const seedS = S('Ch5 Seedling', C5_SEED), targetS = S('Ch5 Target', C5_TARGET), standS = S('Ch5 Stand lever', C5_STANDLEVER), fearDoorS = S('Ch5 Fear door', C5_FEARDOOR);
  const storeS = S('Ch5 Fear Store', C5_STORE), darkS = S('Ch5 Fear Dark', C5_DARK), schoolS = S('Ch5 Fear School', C5_SCHOOL), princS = S('Ch5 Principal', C5_PRINCIPAL), baseS = S('Ch5 Basement', C5_BASE);
  H.basics('#c8b6ff'); H.rules(story, hints, storeS, darkS, schoolS, baseS);
  B.ui('Powers', 'Powers: (none yet)', 'bottom-right', { fontSize: 16, color: '#d9c9ff' });
  B.ui('BellText', '', 'top-right', { fontSize: 20, color: '#ffd23f' });
  B.ui('Help', 'H = hint · E = use · Q = magnet · C = crouch · V = shove', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });
  const GR = '#5b4a8a';
  H.slab('Dream Ground', 0, -40, 175, -40, 145, [], GR, 1, { mr: { pattern: 'grass', tiling: 40 } });
  // ===== the dream house: x -24..24, z -24..24. Ground floor rooms 6 m tall; the train hall at the back is 18 m tall =====
  const G = 6, WL = 0.3;
  const pastel = ['#ff9aa2', '#ffdac1', '#b5ead7', '#c7ceea', '#e2f0cb', '#f6c6ea'];
  B.wall('Dream Front', 'x', -24, 24, 24, 0, 12, WL, '#e17055', [{ c: 0, w: 3.2, h: 4.4, b: 0 }, { c: -16, w: 3, h: 2, b: 2 }, { c: 16, w: 3, h: 2, b: 2 }, { c: -16, w: 3, h: 2, b: 8 }, { c: 0, w: 3, h: 2, b: 8 }], { mr: { pattern: 'bricks', tiling: 6 } });
  B.wall('Dream Back', 'x', -24, 24, -24, 0, 18, WL, '#6c5ce7', [{ c: -12, w: 3, h: 3, b: 12 }, { c: 12, w: 3, h: 3, b: 12 }], { mr: { pattern: 'bricks', tiling: 6 } });
  for (const x of [-24, 24]) { B.wall('Dream Side', 'z', -24, 0, x, 0, 18, WL, '#6c5ce7', [], { mr: { pattern: 'bricks', tiling: 6 } }); B.wall('Dream Side', 'z', 0, 24, x, 0, x > 0 ? 20 : 12, WL, '#e17055', [{ c: 18, w: 3, h: 2, b: 2 }], { mr: { pattern: 'bricks', tiling: 6 } }); }
  B.box('Dream Floor', [0, 0.05, 0], [48, 0.1, 48], '#a07850', null, { mr: { pattern: 'planks', tiling: 10 } });
  // ground floor walls
  B.wall('Hall Wall', 'z', 12, 24, -8, 0, G, 0.2, pastel[0], [{ c: 18, w: 2.4, h: 3.2, b: 0 }]);
  B.wall('Hall Wall', 'z', 12, 24, 8, 0, G, 0.2, pastel[1], [{ c: 18, w: 2.4, h: 3.2, b: 0 }]);
  B.wall('Hall Back', 'x', -8, 8, 12, 0, G, 0.2, pastel[2], [{ c: 0, w: 1.8, h: 2.6, b: 0 }]);
  B.wall('Vestibule', 'z', 9, 12, -1.6, 0, G, 0.2, '#3a3a46', []); B.wall('Vestibule', 'z', 9, 12, 1.6, 0, G, 0.2, '#3a3a46', []); B.wall('Vestibule', 'x', -1.6, 1.6, 9, 0, G, 0.2, '#3a3a46', []);
  B.wall('Party|Music', 'z', 0, 12, -8, 0, G, 0.2, pastel[3], [{ c: 6, w: 2.4, h: 3.2, b: 0 }]);
  B.wall('Kitchen|Crowbar', 'x', 8, 24, 12, 0, G, 0.2, pastel[4], [{ c: 16, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Music|Crowbar', 'z', 0, 12, 8, 0, G, 0.2, pastel[5], []);
  B.wall('Front|Train', 'x', -24, 24, 0, 0, 12, 0.3, '#a29bfe', [{ c: 0, w: 2.4, h: 3.2, b: 0 }, { c: -16, w: 4, h: 2, b: 8 }, { c: 16, w: 4, h: 2, b: 8 }]);
  // upper floor (y 6) over the front half: children's bedroom (west), gallery (middle), plant room (east, tall glass roof)
  H.slab('Upper Floor', G, -24, 24, 0, 24, [[-23.6, -20.4, 2, 12], [20.4, 23.6, 13, 23]], '#8a6a4a', 0.2, { mr: { pattern: 'planks', tiling: 8 } });
  B.box('Party Ramp', [-22, G / 2, 7], [3, G, 10], '#b5838d', null, { shape: 'ramp', mr: { pattern: 'stripes' } });
  B.box('Kitchen Ramp', [22, G / 2, 18], [3, G, 10], '#b5838d', null, { shape: 'ramp', rot: [0, 180, 0], mr: { pattern: 'stripes' } });
  B.wall('Bedroom|Gallery', 'z', 0, 24, -8, G, G, 0.2, '#f6c6ea', [{ c: 12, w: 2.4, h: 3, b: 0 }]);
  B.wall('Gallery|Plants', 'z', 0, 24, 8, G, G, 0.2, '#b5ead7', [{ c: 12, w: 2.4, h: 3, b: 0 }]);
  B.box('Upper Ceiling', [-8, 12.1, 12], [32, 0.2, 24], '#4a3f6b');
  B.box('Plant Glass Roof', [16, 20.1, 12], [16, 0.2, 24], '#c9f2ff', null, { mr: { opacity: 0.35 } });
  B.wall('Plant Wall', 'x', 8, 24, 0, 12, 8, 0.3, '#b5ead7', []); B.wall('Plant Wall', 'x', 8, 24, 24, 12, 8, 0.3, '#b5ead7', []); B.wall('Plant Wall', 'z', 0, 24, 8, 12, 8, 0.3, '#b5ead7', []);
  for (const [sx, ry] of [[-1, 90], [1, -90]]) B.box('Dream Roof', [-8 + sx * 8, 14.2, 12], [24.6, 4, 16], '#a5281c', null, { shape: 'ramp', rot: [0, ry, 0] });
  B.box('Train Hall Roof', [0, 18.1, -12], [48.6, 0.2, 24.6], '#4a3f6b');
  // ===== front yard, front door, hedges round the dream =====
  H.spot('DreamStart', [0, 1.5, 34]); H.spot('HallSpot', [0, 1.5, 16]);
  B.box('Dream Path', [0, 0.04, 33], [3, 0.06, 18], '#e2c2a0', null, { noCol: true });
  B.box('Giant Front Door', [3.4, 2.4, 25.4], [3.2, 4.6, 0.25], '#6b3d1f', null, { rot: [0, -40, 8] });
  for (const [x0, x1, z0, z1] of [[-40, 30, 46, 47], [-40, -39, -40, 47], [30, 31, -40, 47], [-40, 30, -40, -39]]) B.box('Dream Hedge', [(x0 + x1) / 2, 2.5, (z0 + z1) / 2], [x1 - x0, 5, z1 - z0], '#2f7a30', null, { mr: { pattern: 'leaves' } });
  for (let i = 0; i < 14; i++) B.box('Floating Thing', [-30 + (i % 7) * 10, 22 + (i % 4) * 3, -30 + Math.floor(i / 7) * 60], [1.5 + (i % 3), 1.5, 1.5], pastel[i % 6], null, { noCol: true, rot: [i * 23, i * 41, i * 17] });
  for (const [x, z] of [[-30, 30], [20, 40], [-34, 10], [26, -34]]) { B.box('Tree Trunk', [x, 2.4, z], [0.9, 4.8, 0.9], '#7a5230', null, { shape: 'cylinder', rot: [0, 0, 8] }); B.box('Tree Top', [x + 0.6, 6.6, z], [5, 4.6, 5], '#8e44ad', null, { shape: 'sphere', noCol: true }); }
  H.lamp([0, 5, 30], '#ffd9a0', 1.2, 18);
  // ===== the entrance hall =====
  H.lamp([0, 5, 18], '#ffe1b0', 1.1, 14);
  B.box('Hall Rug', [0, 0.11, 18], [6, 0.02, 8], '#c0392b', null, { noCol: true, mr: { pattern: 'plaid' } });
  B.obj('Hall Wardrobe', [MR('cube', '#8d6e63'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [-7.2, 1.3, 22], scale: [1, 2.6, 1.6] });
  B.box('Crooked Clock', [5, 2.2, 23.3], [1.2, 4.4, 0.8], '#8a6338', null, { rot: [0, 0, 12] });
  for (let i = 0; i < 4; i++) B.box('Crooked Painting', [-4 + i * 2.6, 3.4, 12.25], [1.6, 1.2, 0.05], pastel[(i + 2) % 6], null, { noCol: true, rot: [0, 0, (i % 2 ? 1 : -1) * 15] });
  // the basement door: planks (crowbar) + keycard. Behind it: the stairs down (a zone that takes you to the basement)
  B.obj('Basement Planks', [MR('cube', '#8a6338', { pattern: 'planks' }), COL(), { type: 'ItemLock', item: 'Crowbar', prompt: 'Pry off the planks', need: 'Planks are nailed over the basement door. You need a crowbar (a COOL one)…', message: 'planks off', remove: true }], { position: [0, 1.3, 12.35], scale: [2, 2.4, 0.12] });
  H.door('Basement Door', [0, 1.3, 12], [1.8, 2.6, 0.1], { locked: true, key: 'Keycard', consumeKey: false, lockedText: 'A heavy door with a KEYCARD reader. It says: BASEMENT.' }, { color: '#2d3436', mr: { style: 'shiny' } });
  B.box('Card Reader', [1.2, 1.4, 12.2], [0.2, 0.3, 0.06], '#e03131', null, { noCol: true });
  B.box('Stairs Down', [0, 0.06, 10.3], [3, 0.02, 2.4], '#111111', null, { noCol: true });
  H.zone('go basement', [0, 1.2, 10], [2.8, 2, 1.4]);
  // ===== the party room (west): presents, cake, the glass case with the electromagnet =====
  H.lamp([-16, 5, 12], '#ffb3d9', 1.1, 16);
  B.box('Party Table', [-16, 0.5, 16], [4, 1, 2], '#ffffff'); B.box('Giant Cake', [-16, 1.6, 16], [1.6, 1.2, 1.6], '#ff9aa2', null, { shape: 'cylinder' });
  B.box('Candle', [-16, 2.5, 16], [0.12, 0.6, 0.12], '#ffd23f', null, { noCol: true }); B.obj('Candle Flame', [{ type: 'Particles', preset: 'fire', playOnStart: true, rate: 8, size: 0.3 }], { position: [-16, 2.9, 16] });
  for (let i = 0; i < 10; i++) B.box('Balloon', [-22 + (i % 5) * 3, 4 + (i % 3) * 0.6, 3 + Math.floor(i / 5) * 18], [0.8, 1, 0.8], pastel[i % 6], null, { shape: 'sphere', noCol: true, mr: { style: 'shiny' } });
  B.box('Party Banner', [-16, 4.6, 23.6], [8, 0.8, 0.05], '#ffd23f', null, { noCol: true });
  // presents: big 9, middle 1, small 5 → code 915
  for (const [n, x, sz, c] of [['1', -20, 1.1, '#74b9ff'], ['5', -18.3, 0.7, '#55efc4'], ['9', -13, 1.6, '#ff7675']]) B.obj('Present ' + n, [MR('cube', c, { pattern: 'stripes' }), COL(), { type: 'Popup', title: 'A present', text: 'A tag on the present says: ' + n, style: 'paper', prompt: 'Read the tag' }], { position: [x, sz / 2, 9], scale: [sz, sz, sz] });
  H.note('Party Note', 'A birthday card', 'HAPPY BIRTHDAY!\n\nThe magic code is hiding on the presents.\nRead them from the BIGGEST to the smallest.', [-11, 1.2, 16], [0.5, 0.35, 0.05], [0, 0, 0]);
  B.box('Display Case Base', [-21, 0.6, 20], [1.6, 1.2, 1.6], '#8d6e63');
  B.obj('CaseGlass', [MR('cube', '#c9f2ff', { opacity: 0.35 }), COL()], { position: [-21, 1.9, 20], scale: [1.5, 1.4, 1.5] });
  B.obj('Case Keypad', [MR('cube', '#2d3436'), COL(), { type: 'Keypad', code: '915', style: 'modern', title: 'The glass case code', success: 'message', target: '', message: 'case open', prompt: 'Type a code' }, scr(keypadS)], { position: [-19.9, 1.1, 20], scale: [0.08, 0.5, 0.4] });
  H.item('Electromagnet', 'cylinder', '#e03131', [-21, -60, 20], [0.3, 0.5, 0.3], 'got magnet', 'Pick it, point at metal, press Q');
  H.spot('MagnetSpot', [-21, 1.6, 20]);
  B.obj('Party Wardrobe', [MR('cube', '#a29bfe'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [-23.2, 1.3, 23], scale: [1, 2.6, 1.4] });
  // ===== the kitchen (east): the freezer, the watering can =====
  H.lamp([16, 5, 18], '#d6f5ff', 1.1, 14);
  H.use('Freezer', [21.2, 2.2, 13.4], [4, 4.4, 2], '#dfe6e9', 'Use the freezer', freezerS, {}, { mr: { style: 'shiny' }, range: 3.2 });
  B.box('Freezer Frost', [21.2, 4.6, 13.4], [4.1, 0.3, 2.1], '#ffffff', null, { noCol: true });
  B.box('Giant Table', [14, 1.4, 19], [5, 0.2, 3], '#8d6e63', null, { rot: [0, 0, 6] });
  for (const [x, z] of [[11.8, 17.8], [16.2, 17.8], [11.8, 20.2], [16.2, 20.2]]) B.box('Table Leg', [x, 0.7, z], [0.25, 1.4, 0.25], '#6b4a2f');
  B.box('Kitchen Counter', [10, 0.6, 23], [4, 1.2, 1.4], '#ffffff');
  H.item('WateringCan', 'cylinder', '#3ddc84', [10, 1.45, 23], [0.4, 0.5, 0.4], 'got watering can', 'Waters thirsty plants');
  H.door('Crowbar Door', [16, 1.2, 12], [1.6, 2.4, 0.1], { locked: true, key: 'Blue Key', consumeKey: true, lockedText: 'A BLUE lock. Behind the door: a warm red glow…' }, { color: '#2f6fd8' });
  // ===== the crowbar room =====
  B.light('Hot Glow', [16, 2, 5], 'point', '#ff5a1f', 2, 10);
  B.box('Anvil', [16, 0.6, 5], [1.6, 1.2, 1], '#2d3436', null, { mr: { style: 'shiny' } });
  H.item('HotCrowbar', 'cube', '#ff3b1f', [16, 1.3, 5], [0.12, 0.1, 1.1], 'got hot crowbar', 'Way too hot! Cool it down first', null);
  B.obj('Crowbar Heat', [{ type: 'Particles', preset: 'fire', playOnStart: true, rate: 10, size: 0.25 }], { position: [16, 1.4, 5] });
  // ===== the music room (middle): gramophone, globe stand, targets =====
  H.lamp([0, 5, 5], '#c8b6ff', 1, 12);
  H.use('Gramophone', [-5.5, 1, 2], [0.9, 0.8, 0.9], '#2ecc71', 'Use the gramophone', gramoS, {}, { mr: { style: 'shiny' } });
  B.box('Gramophone Horn', [-5.5, 1.9, 2], [0.9, 1.2, 0.9], '#f1c40f', null, { shape: 'cone', noCol: true, rot: [-30, 0, 0] });
  B.box('Giant Piano', [5, 0.9, 9], [3, 1.8, 1.6], '#111111', null, { mr: { style: 'shiny' } });
  B.obj('GlobeStand', [MR('cylinder', '#ffd23f'), COL(), { type: 'PressurePlate', minSize: 0.5, who: 'objects', message: 'globe placed', offMessage: '', color: '#ffd23f', onColor: '#3ddc84' }], { position: [2, 0.6, 4], scale: [1.2, 1.2, 1.2] });
  H.use('Stand Lever', [3.2, 0.9, 4], [0.15, 1, 0.15], '#e03131', 'Pull the lever', standS, {}, { mr: { style: 'shiny' } });
  for (let i = 1; i <= 3; i++) {
    B.obj('Target' + i, [MR('cylinder', '#ff4f5a', { pattern: 'dots' }), COL(), scr(targetS)], { position: [0, -60 - i * 3, 0], scale: [2, 0.15, 2], rotation: [90, 0, 0] });
    H.ball('Ball' + i, [i * 2, -70, 0], ['#ff7675', '#74b9ff', '#55efc4'][i - 1]);
    H.spot('BallSpot' + i, [-3 + i * 1.5, 0.6, 7]);
  }
  H.spot('TargetSpot1', [-5, 3.6, 11.85]); H.spot('TargetSpot2', [5, 3.6, 11.85]); H.spot('TargetSpot3', [-5, 3.6, 0.2]);
  H.key('RedKey', '#e03131', [2, -60, 6], 'got red key', 'Opens the Fear Wing');
  H.spot('RedKeySpot', [2, 0.4, 6]);
  // ===== the train hall (back, 18 m tall): stations, tracks, the blue key ledge =====
  H.lamp([0, 10, -12], '#ffd9a0', 1.3, 26); H.lamp([-14, 4, -14], '#ffb070', 1, 14);
  B.box('Station A', [-18, 0.3, -6], [4, 0.6, 4], '#e17055');
  B.box('Blue Key Ledge', [-14, 9, -23.4], [2, 0.3, 1], '#8d6e63');
  H.key('BlueKey', '#2f6fd8', [-14, 9.3, -23.2], 'got blue key', 'Opens the crowbar room', { tag: 'Metal' });
  H.note('Ledge Sign', 'Sign', 'TOO HIGH? Some keys come when you call them… if you have the right MAGNET.', [-14, 1.8, -23.7], [0.8, 0.5, 0.05]);
  const tp = [[-18, 0.9, -16], [-10, 3.8, -21.5], [2, 6.8, -21.5], [13, 9.4, -21], [19, 11.4, -17], [17, 12.3, -13]];
  const trainStart = [-18, 0.9, -6], trainEnd = [14.5, 12.3, -13];
  [trainStart].concat(tp).concat([trainEnd]).reduce((a, b) => { H.beam('Train Track', [a[0], a[1] - 0.45, a[2]], [b[0], b[1] - 0.45, b[2]], 1.2, 0.12, '#636e72', { noCol: true }); B.box('Track Post', [b[0], (b[1] - 0.5) / 2, b[2]], [0.25, Math.max(0.1, b[1] - 0.5), 0.25], '#4b4b4b', null, { noCol: true }); return b; });
  tp.forEach((q, i) => H.spot('TrainP' + (i + 1), q));
  H.spot('StationA', trainStart); H.spot('StationB', trainEnd); H.spot('StationAStop', [-18, 1.8, -3.4]); H.spot('StationBStop', [12, 13.6, -13]);
  B.obj('Train', [MR('cube', '#e03131', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the train', range: 3 }, scr(trainS)], { position: trainStart, scale: [1.6, 1, 2.6] });
  B.box('Station B', [13.5, 11.8, -13], [5, 0.4, 4], '#e17055');
  B.box('Bridge', [8.5, 11.8, -13], [5, 0.3, 2.4], '#8a6338', null, { mr: { pattern: 'planks' } });
  for (const z of [-14.2, -11.8]) B.box('Bridge Rail', [8.5, 12.4, z], [5, 0.8, 0.08], '#ffffff', null, { noCol: true });
  // ===== the generator room (floating at y 12) =====
  H.room('Generator Room', -6, 6, -20, -8, 12, 4, '#4b6584', { e: [{ c: -13, w: 2, h: 2.6, b: 0 }] }, { floor: '#3d3d3d', ceil: '#2d3436' });
  B.box('Generator', [-3, 13.4, -16], [3, 2.8, 2.4], '#f7b731', null, { mr: { pattern: 'stripes' } });
  H.use('Generator Switch', [-1.2, 13.5, -14.6], [0.15, 1, 0.15], '#e03131', 'Switch the generator OFF', switchS, {}, { mr: { style: 'shiny' } });
  B.box('Keycard Pedestal', [3, 12.6, -17], [0.8, 1.2, 0.8], '#8d6e63');
  B.obj('EnergyField', [MR('cube', '#5cc8ff', { style: 'glow', opacity: 0.4 }), COL()], { position: [3, 13.6, -17], scale: [1.6, 3, 1.6] });
  H.item('Keycard', 'cube', '#e03131', [3, -60, -17], [0.35, 0.03, 0.22], 'got keycard', 'Opens the basement door');
  H.spot('KeycardSpot', [3, 13.3, -17]);
  H.lamp([0, 15, -14], '#5cc8ff', 1, 10);
  // ===== the children's bedroom (upstairs, west): three toys on three mats → the record =====
  H.lamp([-16, 10.5, 12], '#ffd6a5', 1, 14);
  B.box('Bunk Bed', [-20, G + 0.6, 20], [2, 1.2, 3.6], '#74b9ff'); B.box('Bunk Bed Top', [-20, G + 2.4, 20], [2, 0.4, 3.6], '#74b9ff');
  for (let i = 0; i < 6; i++) B.box('Giant Block', [-14 + (i % 3) * 1.6, G + 0.6 + Math.floor(i / 3) * 1.2, 22.6], [1.2, 1.2, 1.2], pastel[i], null, { rot: [0, i * 13, 0] });
  const toyMat = (n, x, c) => B.obj('Toy Mat ' + n, [MR('cube', c), COL(), { type: 'PressurePlate', minSize: 0.35, who: 'objects', message: 'mat ' + n + ' on', offMessage: 'mat ' + n + ' off', color: c, onColor: '#3ddc84' }], { position: [x, G + 0.04, 3.5], scale: [1.6, 0.08, 1.6] });
  toyMat(1, -18, '#ff7675'); toyMat(2, -15, '#74b9ff'); toyMat(3, -12, '#fdcb6e');
  H.note('Mat Sign', 'A note on the wall', 'TOYS GO ON THEIR MATS BEFORE BEDTIME!\n(pick them up with E, put them down with E)', [-15, G + 2, 0.25], [1.2, 0.7, 0.05]);
  const toy = (name, shape, color, pos, sz) => B.obj(name, [MR(shape, color, { style: 'shiny' }), COL(), RB(1), { type: 'Carryable', throwForce: 10, hold: 1.4, noisy: true }], { position: pos, scale: sz });
  toy('Teddy', 'sphere', '#c58b4e', [-21, G + 0.6, 14], [0.7, 0.8, 0.7]); toy('Toy Rocket', 'cone', '#ff4f5a', [-11, G + 0.6, 20], [0.5, 0.9, 0.5]); toy('Toy Robot', 'cube', '#3d8bfd', [-13, G + 0.6, 9], [0.55, 0.7, 0.45]);
  B.box('Toy Wardrobe', [-23.2, G + 1.4, 8], [1.2, 2.8, 2.4], '#8d6e63');
  B.obj('WardrobeDoor', [MR('cube', '#a1887f'), COL()], { position: [-22.55, G + 1.4, 8], scale: [0.1, 2.7, 2.3] });
  H.item('Record', 'cylinder', '#111111', [-23, -60, 8], [0.6, 0.03, 0.6], 'got record', 'Plays on a gramophone');
  H.spot('RecordSpot', [-22, G + 1.1, 8]);
  // ===== the gallery (upstairs, middle) =====
  H.lamp([0, 10.5, 12], '#ffe1b0', 0.9, 14);
  for (let i = 0; i < 5; i++) B.box('Gallery Painting', [-7.8, G + 2.6, 3 + i * 4], [0.05, 1.6, 2.2], pastel[i], null, { noCol: true, rot: [(i % 2 ? 8 : -8), 0, 0] });
  B.obj('Gallery Wardrobe', [MR('cube', '#6d4c41'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [6.8, G + 1.3, 21], scale: [1, 2.6, 1.6] });
  // ===== the plant room (upstairs, east, glass roof): seedlings → giant leaves → the globe =====
  H.lamp([16, 16, 12], '#c9ffd5', 1.2, 18);
  const seeds = [[11, 5], [16, 9], [11, 15]];
  seeds.forEach(([x, z], i) => {
    const n = i + 1;
    H.use('Seedling ' + n, [x, G + 0.4, z], [0.8, 0.8, 0.8], '#8d6e63', 'Water the seedling', seedS, { n }, { shape: 'cylinder' });
    B.box('Sprout', [x, G + 1, z], [0.3, 0.4, 0.3], '#2ecc71', null, { shape: 'cone', noCol: true });
    B.box('Stalk' + n, [x, -50 - n * 10, z], [0.6, 8, 0.6], '#27ae60', null, { shape: 'cylinder', noCol: true });
    H.spot('StalkSpot' + n, [x, G + 4.8, z]);
  });
  const leaves = [[1, 'a', 12.5, 6.9, 6], [1, 'b', 14.5, 8, 7.5], [2, 'a', 16.5, 9.1, 9.5], [2, 'b', 16.5, 10.2, 12], [3, 'a', 16.5, 11.3, 14.5], [3, 'b', 17.5, 12.4, 17]];
  for (const [n, ab, x, y, z] of leaves) { B.box('Leaf' + n + ab, [x, -60 - y, z], [2.2, 0.2, 1.8], '#2ecc71', null, { mr: { pattern: 'leaves' } }); H.spot('LeafSpot' + n + ab, [x, y, z]); }
  B.box('High Shelf', [19.6, 13.35, 19.8], [3, 0.3, 3], '#8d6e63');
  B.obj('Globe', [MR('sphere', '#4fb3ff', { pattern: 'hex', style: 'shiny' }), COL(), RB(1.5), { type: 'Carryable', throwForce: 9, hold: 1.5, noisy: true }], { position: [19.6, 14, 19.8], scale: [0.9, 0.9, 0.9] });
  H.note('Shelf Sign', 'Sign', 'THE WORLD IS UP HERE.\n(a globe that only spins in the MUSIC room)', [16.5, G + 1.6, 23.7], [0.8, 0.5, 0.05]);
  // ===== the Fear Wing: a crooked tower in the front yard (red key) =====
  H.room('Fear Wing', -20, -12, 30, 38, 0, 7, '#2d3436', { e: [{ c: 34, w: 1.6, h: 2.4, b: 0 }] }, { floor: '#1e1e24', ceil: '#111111' });
  B.box('Fear Wing Spire', [-16, 9, 34], [7, 4, 7], '#111111', null, { shape: 'cone', noCol: true, rot: [0, 0, 6] });
  H.sideDoor('Fear Wing Door', [-12, 1.2, 34], 1.6, { locked: true, key: 'Red Key', consumeKey: false, lockedText: 'A RED lock. Something inside is whispering your name…' }, { color: '#e03131' });
  H.spot('FearWingSpot', [-16, 1.5, 34]);
  H.lamp([-16, 5.5, 34], '#ff6b6b', 1, 9);
  const fearDoor = (label, pos, size, color, dest, msg, done) => H.use(label, pos, size, color, 'Enter: ' + label, fearDoorS, { dest, msg, done }, { mr: { pattern: 'stripes' } });
  fearDoor('Fear Store', [-16, 1.3, 37.8], [1.6, 2.6, 0.12], '#2ecc71', 'StoreStart', 'enter store', 'storeDone');
  fearDoor('Fear Dark', [-19.8, 1.3, 34], [0.12, 2.6, 1.6], '#111111', 'DarkStart', 'enter dark', 'darkDone');
  fearDoor('Fear School', [-16, 1.3, 30.2], [1.6, 2.6, 0.12], '#f39c12', 'SchoolStart', 'enter school', 'schoolDone');
  // ===== FEAR STORE: x 60..90, z -25..15 =====
  H.room('Fear Store', 60, 90, -25, 15, 0, 6, '#3b4a3f', {}, { floor: '#c8c8c0', floorX: { mr: { pattern: 'tiles', tiling: 10 } }, ceil: '#222822' });
  H.spot('StoreStart', [75, 1.5, 12.5]);
  for (const x of [64.5, 70.5, 76.5, 82.5]) for (const z of [-15, -3]) { B.box('Store Shelf', [x + 1.5, 1.6, z], [1.2, 3.2, 10], '#e8e8e0'); for (let k = 0; k < 4; k++) B.box('Groceries', [x + 1.5, 0.6 + k * 0.8, z], [1.3, 0.5, 9.6], pastel[(k + Math.round(x)) % 6], null, { noCol: true, mr: { pattern: 'stripes', tiling: 6 } }); }
  for (const [x, z] of [[66, -10], [78, -8], [84, 2], [72, -20]]) H.lamp([x, 5, z], '#9be5aa', 0.7, 10);
  B.box('Checkout', [65, 0.6, 9], [3, 1.2, 1.2], '#e17055');
  H.use('Till', [64.2, 1.45, 9], [0.6, 0.5, 0.6], '#2d3436', 'Pay at the checkout', S('Ch5 Till', 'when interact\n    broadcast "checkout"\nend\n'), {});
  H.manne('Manager', [65, 0, 7.4], 0, 1.4);
  const outS = S('Ch5 Way out', 'global inSchool = no\nwhen interact\n    fadeOut 0.5\n    for m in findAll("Shopper")\n        m.aiState "Off"\n    end\n    inSchool = no\n    Player.goTo FearWingSpot.position\n    wait 0.6\n    fadeIn 0.6\n    showMessage "You ran out. Come back when you\'re ready!", 3\nend\n');
  H.wayOut([75, 1.3, 14.85], [1.4, 2.4, 0.1], outS);
  const groceries = [['Milk', 'cylinder', '#ffffff', [66.85, 1.7, -17]], ['Bread', 'cube', '#e1b382', [71.15, 1.2, -5]], ['Cereal', 'cube', '#f39c12', [78.85, 2, -12]], ['Apples', 'sphere', '#e74c3c', [83.15, 1, 0]], ['Cheese', 'cube', '#fdcb6e', [62.25, 1.4, -14]]];
  for (const [n, sh, c, pos] of groceries) H.item(n, sh, c, pos, sh === 'cylinder' ? [0.3, 0.5, 0.3] : [0.5, 0.4, 0.35], 'got ' + n.toLowerCase(), 'On the shopping list');
  for (const z of [-15, -3]) for (const x of [61.5, 88.5]) B.box('Wall Shelf', [x, 1.6, z], [1, 3.2, 8], '#e8e8e0');
  const shopStates = (path) => [
    { name: 'Off', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Shop', action: 'patrol', target: path, speed: 1.3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Stare' }] },
    { name: 'Stare', action: 'chase', target: 'Player', speed: 2.7, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'store caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Shop' }, { when: 'lost', value: 3, then: 'goto', to: 'Shop' }] }
  ];
  const aisles = [[[63, 0.4, -21], [63, 0.4, 3]], [[69, 0.4, 2], [69, 0.4, -22]], [[75, 0.4, -21], [75, 0.4, 4]], [[81, 0.4, 3], [81, 0.4, -22]], [[87, 0.4, -20], [87, 0.4, 4]], [[63, 0.4, -9], [88, 0.4, -9]]];
  aisles.forEach((pts, i) => { B.obj('ShopPath' + i, [{ type: 'Path', points: pts, smooth: false, closed: false, show: false }]); H.manne('Shopper', pts[0], 0, 1, { tag: 'Shopper', sight: 9, fov: 90, states: shopStates('ShopPath' + i) }); });
  // ===== FEAR DARK: a giant dark closet, x 60..74, z 30..44, 34 m tall =====
  H.room('Fear Dark', 60, 74, 30, 44, 0, 34, '#141320', {}, { floor: '#0c0b12', ceil: '#0c0b12' });
  H.spot('DarkStart', [61.5, 1.5, 43]);
  H.wayOut([60.15, 1.3, 42.5], [0.1, 2.4, 1.2], outS);
  const cx = 67, cz = 37;
  let y = 0.9;
  for (let i = 0; i < 27; i++) {
    const a = i * 0.68, r = 4.4, px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r, big = i % 4 === 0;
    const kind = ['Shoebox', 'Giant Shoe', 'Hat Box', 'Folded Sweater'][i % 4];
    B.box(kind, [px, y, pz], big ? [2.4, 0.5, 2.4] : [2, 0.5, 1.8], i % 3 === 0 ? '#3d3a5c' : '#2b2940', null, { rot: [0, -a * D, 0], mr: i % 5 === 0 ? { style: 'glow' } : { pattern: 'stripes' } });
    y += 1.12;
  }
  B.box('Top Shelf', [cx + Math.cos(27 * 0.68) * 4.4, y, cz + Math.sin(27 * 0.68) * 4.4], [3, 0.5, 3], '#3d3a5c');
  H.use('Light Switch', [cx + Math.cos(27 * 0.68) * 4.4, y + 1.2, cz + Math.sin(27 * 0.68) * 4.4], [0.3, 0.5, 0.15], '#ffd23f', 'Flip the light switch', S('Ch5 Light switch', 'on = no\nwhen interact\n    if not on\n        on = yes\n        playSound "switch"\n        broadcast "light on"\n    end\nend\n'), {}, { mr: { style: 'glow' } });
  for (let i = 0; i < 8; i++) B.box('Hanging Coat', [cx + (i % 2 ? 2 : -2), 30 - i * 3.2, cz + (i % 3 - 1) * 2], [1.4, 2.6, 0.3], ['#2c2c54', '#40407a', '#474787'][i % 3], null, { noCol: true });
  for (let i = 0; i < 4; i++) B.light('Closet Light', [cx, 6 + i * 8, cz], 'point', '#ffeaa7', 0.15, 14);
  // ===== FEAR SCHOOL: x 100..170, z -6..6 =====
  H.room('Fear School', 100, 170, -6, 6, 0, 4.2, '#d8d1b8', {}, { floor: '#8d8d80', floorX: { mr: { pattern: 'tiles', tiling: 12 } }, ceil: '#ece6d0' });
  H.spot('SchoolStart', [102.5, 1.5, 0]);
  H.wayOut([100.15, 1.3, 0], [0.1, 2.4, 1.4], outS);
  for (let x = 106; x <= 158; x += 5) for (const z of [-5.4, 5.4]) B.obj('Locker', [MR('cube', '#2f6fd8', { pattern: 'stripes' }), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the locker' }], { position: [x, 1.2, z], scale: [1.2, 2.4, 0.8] });
  for (let x = 110; x <= 160; x += 12) { B.box('Classroom Door', [x, 1.2, -5.95], [1.4, 2.4, 0.1], '#8a6338', null, { noCol: true }); B.box('Notice Board', [x + 4, 2, 5.9], [2, 1.2, 0.06], '#c79a5a', null, { noCol: true }); }
  for (let x = 104; x <= 166; x += 10) H.lamp([x, 3.8, 0], '#fff5cc', 0.8, 9);
  const watch = (speed, sight) => [
    { name: 'Off', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Watch', action: 'lookaround', target: '', speed: 0, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'school caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Watch' }, { when: 'lost', value: 3, then: 'goto', to: 'Watch' }] }
  ];
  [[112, 2.5], [122, -2.5], [131, 2.5], [140, -2.5], [148, 2.5], [156, -2.5]].forEach(([x, z], i) => H.manne('Student', [x, 0, z], i * 70, 0.85, { tag: 'Student', sight: 10, fov: 100, states: watch(2.8, 10) }, 'kid'));
  [[118, 0], [136, 0], [152, 0]].forEach(([x, z], i) => H.manne('Teacher', [x, 0, z], i * 120, 1.1, { tag: 'Teacher', sight: 13, fov: 110, states: watch(3.6, 13) }, 'teacher'));
  const pr = H.manne('Principal', [164, 0, 0], -90, 2.1);
  pr.components.push(scr(princS));
  H.zone('school boss', [161, 1.5, 0], [2, 3, 11]);
  B.box('School Exit', [169.8, 1.5, 0], [0.1, 3, 2.4], '#3ddc84', null, { noCol: true, mr: { style: 'glow' } });
  // ===== THE BASEMENT: x -12..12, z 50..140, everything low and dark =====
  const BW = '#3a3632', BF = '#2a2622';
  H.room('Basement Start', -4, 4, 50, 56, 0, 5, BW, { n: [{ c: 0, w: 5, h: 5, b: 0 }] }, { floor: BF, ceil: '#1e1b18' });
  H.spot('BasementStart', [0, 1.5, 52]);
  B.wall('Gloom Corridor', 'z', 56, 90, -2.5, 0, 5, 0.3, BW, []);
  B.wall('Gloom Corridor', 'z', 56, 90, 2.5, 0, 5, 0.3, BW, []);
  B.box('Corridor Floor', [0, 0.05, 73], [5, 0.1, 34], BF); B.box('Corridor Ceiling', [0, 5.1, 73], [5.6, 0.2, 34], '#1e1b18');
  for (const z of [62, 72, 82]) for (const x of [-2.1, 2.1]) B.box('Crate', [x, 0.4, z], [0.7, 0.8, 0.7], '#5b4636', null, { mr: { pattern: 'planks' } });
  B.obj('GloomRoute', [{ type: 'Path', points: [[0, 0.4, 58], [0, 0.4, 88]], smooth: false, closed: false, show: false }]);
  const gl = B.char('monster', { as: 'monster', name: 'Gloom', color: '#0b0b14' }, [0, 0.4, 86], 180);
  gl.tag = 'Gloom';
  Object.assign(gl.components.find(c => c.type === 'AIBrain'), { start: 'Patrol', smart: true, turnSpeed: 7, sight: 14, fov: 120, hearing: 6, eyeHeight: 0.8, states: [
    { name: 'Patrol', action: 'patrol', target: 'GloomRoute', speed: 2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Hunt' }, { when: 'hears', value: 0, then: 'goto', to: 'Hunt' }] },
    { name: 'Hunt', action: 'chase', target: 'Player', speed: 5, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'gloom caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Patrol' }, { when: 'lost', value: 2, then: 'goto', to: 'Patrol' }] }
  ] });
  for (const z of [60, 70, 80]) B.light('Red Bulb', [0, 4.6, z], 'point', '#ff3b3b', 0.7, 8);
  B.box('Tall Fence', [0, 1, 90.5], [5, 2, 0.25], '#7f8c8d', null, { mr: { pattern: 'grid', style: 'shiny' } });
  B.box('Fence Top', [0, 2.3, 90.5], [5, 0.6, 0.05], '#7f8c8d', null, { noCol: true, mr: { pattern: 'grid', opacity: 0.6 } });
  H.note('Fence Sign', 'Sign', 'TOO HIGH TO CLIMB.\n(…unless you can jump TWICE)', [1.6, 1.4, 90.3], [0.8, 0.5, 0.05], [0, 180, 0]);
  H.room('Grimsby Room', -6, 6, 90, 104, 0, 5, BW, { s: [{ c: 0, w: 5, h: 5, b: 0 }], n: [{ c: 0, w: 1.8, h: 2.6, b: 0 }] }, { floor: BF, ceil: '#1e1b18' });
  H.spot('AfterFenceSpot', [0, 1.5, 92]);
  H.zone('past fence', [0, 1.4, 93.5], [11, 2.4, 1.5]);
  H.lamp([0, 3, 97], '#ffb070', 0.8, 10);
  H.spot('GrimsbyBaseSpot', [0, 0.4, 101]);
  H.door('BasementGate', [0, 1.3, 104], [1.8, 2.6, 0.12], { locked: true, key: 'Nothing opens this', lockedText: 'Locked tight. You\'ll have to get past HIM first.' }, { color: '#4a4f55', mr: { style: 'shiny' } });
  H.grimsby('BasementGrimsby', [0, 0.4, 101], 180, 'GrimsbyRoute5', S('Ch5 Basement Grimsby', C5_BASEBRAIN), { start: 'Wait', chase: 5.4, caught: 'caught', shout: 'You can\'t go down there!' });
  H.room('Long Hallway', -1.5, 1.5, 104, 140, 0, 3, '#4a4038', { s: [{ c: 0, w: 1.8, h: 2.6, b: 0 }] }, { floor: BF, ceil: '#1e1b18' });
  H.zone('gate shut', [0, 1.4, 108], [2.8, 2.4, 1]);
  for (let z = 110; z <= 136; z += 8) H.lamp([0, 2.6, z], '#ffe1b0', 0.5, 7);
  H.zone('last door', [0, 1.4, 134], [2.8, 2.4, 1]);
  B.box('Three Lock Door', [0, 1.3, 139.8], [2.2, 2.6, 0.15], '#6b3d1f', null, { mr: { pattern: 'planks' } });
  for (let i = 0; i < 3; i++) B.box('Padlock', [0.7, 0.7 + i * 0.6, 139.6], [0.35, 0.4, 0.15], '#ffd23f', null, { noCol: true, mr: { style: 'shiny' } });
  H.use('Through The Door', [0, 1.3, 139.6], [1.8, 2.4, 0.1], '#6b3d1f', 'Open the door', S('Ch5 Last door', 'when interact\n    broadcast "through door"\nend\n'), {}, { mr: { opacity: 0 } });
  // ===== Mr. Grimsby, the dream version =====
  H.spot('DreamGrimsbyHome', [0, 0.4, 18]);
  B.obj('GrimsbyRoute5', [{ type: 'Path', points: [[16, 0.4, 18], [8, 0.4, 18], [0, 0.4, 18], [-8, 0.4, 18], [-16, 0.4, 15], [-16, 0.4, 6], [-8, 0.4, 6], [0, 0.4, 6], [0, 0.4, -1], [0, 0.4, -8], [-12, 0.4, -12], [12, 0.4, -14]], smooth: false, closed: false, show: false }]);
  H.grimsby('Neighbour', [0, 0.4, 18], 180, 'GrimsbyRoute5', brain, { sight: 12 });
  H.player([0, 1.5, 34], 180, { flashlight: 'toggle' });
}

/* =====================================================================
 * CHAPTER 6: THE GIANT
 * ===================================================================== */
const C6_STORY = `# 📜 CHAPTER 6: THE GIANT. The last dream. Face him… and protect the kid you used to be.
global caught = 0
global c6step = 0
global rnd = 0
global protecting = no
global saved = 0

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    c6step = 0
    rnd = 0
    protecting = no
    saved = 0
    title "CHAPTER 6", 3, "The Giant"
    objective("Where… are you?")
    wait 4
    showMessage "An empty room. Outside the window: nothing. Just white, forever.", 4
    wait 5
    broadcast "giant rise"
    wait 2.6
    playSound "growl"
    shake 0.6, 1.5
    Giant.say "ROOOOAAAR!", 3
    broadcast "walls fly"
    playSound "boom"
    wait 1.5
    title "THE GIANT", 3, "Mr. Grimsby… as big as a mountain, with his house on his back"
    c6step = 1
    objective("Throw a ball at the big RED switch on the GREEN wall!")
end

when message "switch hit"
    if c6step == 1
        c6step = 2
        objective("Watch out!")
        playSound "powerup"
        showMessage "The roller coaster rattles to life!", 3
        for i from 1 to 5
            Coaster.glideTo find("CoasterP" + i).position, 1.1
        end
        burst "explosion", GiantHouse.position
        playSound "boom"
        shake 0.8, 1.2
        Giant.say "OOOOF!", 2
        broadcast "giant kneel"
        Coaster.goTo Park.position
        wait 2.2
        for i from 1 to 7
            find("Giant Book " + i).goTo find("BookSpot" + i).position
            wait 0.12
        end
        objective("He's down on his knees! Climb the giant books up to his HOUSE")
    end
end

when message "into house"
    if c6step == 2
        c6step = 3
        fadeOut 0.8
        Player.goTo CorridorStart.position
        wait 1
        fadeIn 1
        objective("Follow the corridor…")
    end
end

when message "corridor shadow"
    playSound "ghost"
end

when message "little you"
    if c6step == 3
        c6step = 4
        letterbox yes
        Kid.say "…who are you?", 2.5
        wait 0.5
        GloomWindow.goTo GloomWindowSpot.position
        playSound "growl"
        Kid.say "AAAH! IT'S BACK!", 2
        GloomWindow.goTo Park.position
        letterbox no
        title "PROTECT HIM", 3, "Get to the little kid before the shadow does!"
        objective("Protect the little kid: stand next to him before the shadow reaches him (0/5)")
        startRound()
    end
end

function startRound()
    rnd = rnd + 1
    Kid.say "HELP!", 2
    Kid.glideTo find("KidSpot" + rnd).position, 2.2
    Gloom.goTo find("GloomSpot" + rnd).position
    Gloom.chase Kid, 2.2
    protecting = yes
end

when update
    if protecting
        if Player.distanceTo(Kid) < 2.6
            protecting = no
            Gloom.stopChasing
            burst "smoke", Gloom.position
            Gloom.goTo Park.position
            saved = saved + 1
            playSound "magic"
            objective("Protect the little kid (" + saved + "/5)")
            if saved >= 5
                broadcast "fear gone"
            else
                Kid.say pick(["You came back!", "It's still out there…", "Don't leave me!", "Thank you…"]), 2.5
                startRound()
            end
        elif Gloom.distanceTo(Kid) < 1.5
            protecting = no
            Gloom.stopChasing
            fadeOut 0.4
            Gloom.goTo Park.position
            rnd = rnd - 1
            Player.goTo MazeStart.position
            wait 0.6
            fadeIn 0.6
            showMessage "The shadow got to him first… try again! (Run, and take the stairs, ladders and gaps!)", 4
            startRound()
        end
    end
end

when message "fear gone"
    letterbox yes
    Kid.say "It's… gone?", 2.5
    wait 0.5
    Kid.say "You always come back for me. I'm not scared anymore.", 4
    wait 0.5
    fadeOut 1.5
    wait 1.6
    Player.goTo WhiteSpot.position
    letterbox no
    fadeIn 1.5
    title "…", 2, "Everything is quiet now"
    objective("Walk through the GREEN door")
end

when message "green door"
    if c6step == 4
        c6step = 5
        fadeOut 2
        wait 2.2
        Player.goTo WakeSpot.position
        title "MAPLE STREET", 3, "The next morning. You wake up on the couch."
        wait 1
        fadeIn 2
        objective("Go outside and unpack the CAR")
    end
end

when message "unpack"
    if c6step == 5
        c6step = 6
        Suitcase.glideTo SuitcaseSpot.position, 0.5
        playSound "thud"
        shake 0.2, 0.3
        SuitcaseLid.glideTo LidSpot.position, 0.5
        showMessage "Oops! The suitcase fell out and popped open…", 3
        wait 1.5
        MiniBolt.glideTo MiniBoltSpot.position, 1.5
        playSound "powerup"
        burst "sparks", MiniBoltSpot.position
        wait 1.6
        MiniBolt.say "…bzzt… SYSTEMS ONLINE!", 3
        MiniBolt.say "Hello again, FRIEND! I hid in your suitcase. Grandpa said you would come back.", 5
        wait 0.5
        MiniBolt.say "He moved to the seaside. He says sorry. And… do you still like cookies?", 5
        wait 0.5
        burst "confetti"
        playSound "win"
        title "THE END", 4, "You faced every fear… and found an old friend."
        wait 5
        title "ANGRY NEIGHBOUR", 3, "A Fizz Studio game"
        wait 3.5
        title "THANK YOU FOR PLAYING!", 3, "Change anything you like: it's all in the scripts."
        wait 3.5
        win "You faced every fear! Caught " + caught + " times."
    end
end
`;
const C6_GIANT = `# The giant and his house: they rise up together, and kneel together.
riseSpot = "GiantSpot"
when message "giant rise"
    glideTo find(riseSpot).position, 2.5
end
when message "giant kneel"
    glideBy (0, -7, 0), 2
end
`;
const C6_FLY = `# The walls of the little room fly away when the giant roars.
when message "walls fly"
    glideBy (me.x * 6, 8, me.z * 6), 1.2
end
`;
const C6_SWITCH = `# The big red switch: hit it with a ball!
hit = no
when touch "Ball"
    if not hit
        hit = yes
        playSound "ding"
        setColor "#3ddc84"
        broadcast "switch hit"
    end
end
`;

function chapter6(p) {
  const s = scene(p, 'Chapter 6: The Giant', { sky: 'color', skyColor: '#f4f4f6', fog: true, fogDistance: 260, ambient: 1.25, gravity: -18, music: 'horror' });
  const H = kit(p, s), B = H.B, S = H.S;
  const story = S('Ch6 Story', C6_STORY), switchS = S('Ch6 Switch', C6_SWITCH), useS = S('Ch6 Use', C4_USE);
  H.basics('#ffffff'); H.rules(story);
  B.ui('Help', 'E = use · click = throw · Space = jump (twice!) · C = crouch', 'bottom-left', { fontSize: 15, color: '#636e72' });
  B.box('White Ground', [270, -0.5, -40], [760, 1, 260], '#f7f7f7');
  // ===== the empty room; its walls blow away =====
  B.box('Room Floor', [0, 0.06, 0], [8, 0.1, 8], '#b08a5a', null, { mr: { pattern: 'planks' } });
  const flyS = S('Ch6 Fly away', C6_FLY), giantS = S('Ch6 Rise and kneel', C6_GIANT);
  const walls = [].concat(B.wall('Room Wall', 'x', -4, 4, -4, 0, 3.2, 0.2, '#dfe6e9', [{ c: 0, w: 2.4, h: 1.4, b: 1 }]), B.wall('Room Wall', 'x', -4, 4, 4, 0, 3.2, 0.2, '#dfe6e9', []),
    B.wall('Room Wall', 'z', -4, 4, -4, 0, 3.2, 0.2, '#dfe6e9', []), B.wall('Room Wall', 'z', -4, 4, 4, 0, 3.2, 0.2, '#dfe6e9', []), [B.box('Room Wall', [0, 3.3, 0], [8.4, 0.2, 8.4], '#dfe6e9')]);
  for (const w of walls) w.components.push(scr(flyS));
  B.box('Lonely Chair', [1.5, 0.5, 1.5], [0.8, 1, 0.8], '#8d6e63');
  H.lamp([0, 2.8, 0], '#ffe1b0', 0.8, 8);
  // ===== the giant, and his house =====
  const giant = H.actor('janitor', 'Giant', '#5b7bd5', [0, -60, -92], 180, { scale: 9, noCol: true });
  giant.components.push({ type: 'Script', script: S('Ch6 Giant', 'when start\n    wear "mustache"\nend\n').id, vars: {} }, { type: 'Script', script: giantS.id, vars: { riseSpot: 'GiantSpot' } });
  H.spot('GiantSpot', [0, 0, -92]);
  const house = B.obj('GiantHouse', [MR('cube', '#c0392b', { pattern: 'bricks', tiling: 3 }), COL(), { type: 'Script', script: giantS.id, vars: { riseSpot: 'GiantHouseSpot' } }], { position: [0, -40, -82], scale: [10, 7, 8] });
  void house;
  H.spot('GiantHouseSpot', [0, 17, -82]);
  
  // ===== the green wall and the red switch; balls to throw =====
  B.box('Green Wall', [-26, 6, -34], [16, 12, 1], '#2ecc71');
  B.obj('Red Switch', [MR('cylinder', '#e03131', { style: 'shiny' }), COL(), scr(switchS)], { position: [-26, 3.4, -33.3], scale: [3, 0.3, 3], rotation: [90, 0, 0] });
  for (let i = 0; i < 5; i++) H.ball('Ball', [-18 + i * 1.2, 0.6, -14], ['#ff7675', '#74b9ff', '#55efc4', '#fdcb6e', '#a29bfe'][i]);
  // giant everyday things, floating dream stuff
  B.box('Giant Chair Seat', [24, 6, -20], [10, 1.2, 10], '#8d6e63'); for (const [x, z] of [[20, -16], [28, -16], [20, -24], [28, -24]]) B.box('Giant Chair Leg', [x, 3, z], [1, 6, 1], '#6b4a2f');
  B.box('Giant Chair Back', [24, 12, -24.5], [10, 12, 1], '#8d6e63');
  B.box('Giant Cup', [-40, 5, -60], [8, 10, 8], '#ffffff', null, { shape: 'cylinder' });
  for (let i = 0; i < 16; i++) B.box('Dream Block', [-60 + (i % 8) * 17, 3 + (i % 5) * 6, -120 + Math.floor(i / 8) * 150], [4, 4, 4], ['#ff9aa2', '#b5ead7', '#c7ceea', '#ffdac1'][i % 4], null, { noCol: true, rot: [i * 31, i * 17, i * 7] });
  // ===== the roller coaster =====
  const cp = [[30, 6.5, -2], [26, 9, -20], [16, 12, -45], [8, 15, -62], [0, 17, -76]];
  const cs = [30, 6.5, 6];
  [cs].concat(cp).reduce((a, b) => { H.beam('Coaster Track', [a[0], a[1] - 0.6, a[2]], [b[0], b[1] - 0.6, b[2]], 1.6, 0.15, '#e17055', { noCol: true }); B.box('Coaster Post', [b[0], (b[1] - 0.7) / 2, b[2]], [0.4, Math.max(0.1, b[1] - 0.7), 0.4], '#b2bec3', null, { noCol: true }); return b; });
  B.box('Coaster Start', [30, 3, 6], [3, 6, 3], '#b2bec3');
  B.obj('Coaster', [MR('cube', '#ffd23f', { style: 'shiny' }), COL()], { position: cs, scale: [1.6, 1.2, 2.4] });
  cp.forEach((q, i) => H.spot('CoasterP' + (i + 1), q));
  // ===== the giant book stairs (they appear after he kneels) =====
  for (let i = 1; i <= 7; i++) {
    B.box('Giant Book ' + i, [i * 4, -60 - i * 2, 0], [5, 1, 3.4], ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c'][i % 5], null, { mr: { pattern: 'stripes' } });
    H.spot('BookSpot' + i, [(i % 2 ? 1.2 : -1.2), i - 0.5, -64 - (i - 1) * 2]);
  }
  B.box('House Door', [0, -50, -77.9], [2, 3, 0.1], '#2d3436', null, { noCol: true });
  H.zone('into house', [0, 8.2, -77.2], [10, 5, 2]);
  // ===== the memory corridor (x 200) =====
  H.room('Memory Corridor', 198, 202, -40, 0, 0, 3.2, '#c7ceea', { s: [{ c: 200, w: 2, h: 2.6, b: 0 }] }, { floor: '#a29bfe', ceil: '#ffdac1' });
  H.spot('CorridorStart', [200, 1.5, -2]);
  for (let i = 0; i < 4; i++) { B.box('Memory Photo', [198.15, 1.8, -6 - i * 9], [0.05, 1, 1.4], ['#ffd23f', '#74b9ff', '#ff7675', '#55efc4'][i], null, { noCol: true }); H.zone('corridor shadow', [200, 1.5, -10 - i * 8], [4, 2.5, 1]); }
  for (let i = 0; i < 4; i++) H.actor('monster', 'Shadow Shape', '#0b0b14', [201.2, 0.4, -13 - i * 8], -90, { noCol: true, tag: 'Gloom' });
  H.lamp([200, 2.8, -10], '#ffe1b0', 0.7, 10); H.lamp([200, 2.8, -30], '#ffe1b0', 0.7, 10);
  // the end room: the little kid
  H.room('Kid Room', 194, 206, -52, -40, 0, 3.4, '#ffdac1', { n: [{ c: 200, w: 2, h: 2.6, b: 0 }], s: [{ c: 200, w: 2.6, h: 2.6, b: 0 }, { c: 203, w: 2, h: 1.2, b: 1 }] }, { floor: '#e2f0cb', ceil: '#ffffff' });
  H.zone('little you', [200, 1.5, -44], [10, 2.5, 2]);
  const kid = H.actor('kid', 'Kid', '#ff4f5a', [200, 0.4, -49], 180, { scale: 0.85, noCol: true });
  kid.components.push({ type: 'Script', script: S('Ch6 Kid', 'when start\n    animate "sit"\nend\nwhen message "little you"\n    animate "scared"\nend\n').id, vars: {} });
  H.actor('monster', 'GloomWindow', '#0b0b14', [0, -70, 0], 0, { noCol: true, tag: 'Gloom' });
  H.spot('GloomWindowSpot', [203, 0.4, -54]);
  H.lamp([200, 3, -46], '#ffd6a5', 0.9, 10);
  // the memory maze: floors at 0, 4, 8 and a roof at 12, with ramps, a gap and a ladder
  const MZ = '#b5ead7';
  H.spot('MazeStart', [200, 1.5, -56]);
  H.slab('Maze Floor 2', 4, 180, 220, -95, -55, [[180.5, 184.5, -80, -70], [194, 206, -86, -83]], '#c7ceea', 0.3);
  B.box('Maze Ramp A', [182.5, 2, -75], [3.6, 4, 10], '#ffdac1', null, { shape: 'ramp', mr: { pattern: 'stripes' } });
  H.slab('Maze Floor 3', 8, 180, 200, -95, -80, [[196, 199, -92, -82]], '#ffdac1', 0.3);
  B.obj('Maze Ladder', [MR('cube', '#8a6338', { pattern: 'stripes' }), { type: 'Ladder', speed: 3.5, autoGrab: true }], { position: [190, 6.2, -79.75], scale: [1, 4.4, 0.15] });
  B.box('Maze Ramp B', [197.5, 10, -87], [3, 4, 10], '#ff9aa2', null, { shape: 'ramp', mr: { pattern: 'stripes' } });
  B.box('Maze Roof', [203, 11.85, -74], [18, 0.3, 16], '#ff9aa2');
  for (const [x, z, ax, len, h, y0] of [[180, -55, 'z', -40, 4, 0], [220, -55, 'z', -40, 4, 0], [180, -95, 'x', 40, 4, 0], [190, -65, 'x', 12, 2.6, 0], [208, -70, 'z', -14, 3, 0], [200, -60, 'x', 8, 2, 4], [215, -78, 'z', 10, 3, 4], [186, -88, 'x', 10, 2.4, 8]]) {
    const L = Math.abs(len), c = ax === 'x' ? [x + L / 2, y0 + h / 2, z] : [x, y0 + h / 2, z - L / 2];
    B.box('Broken Wall', c, ax === 'x' ? [L, h, 0.3] : [0.3, h, L], MZ, null, { mr: { pattern: 'bricks' } });
  }
  const kidSpots = [[186, 0.4, -62], [214, 4.4, -62], [200, 4.4, -91], [186, 8.4, -90], [206, 12.4, -72]];
  const gloomSpots = [[214, 0.4, -92], [186, 4.4, -92], [212, 8, -62], [214, 0.4, -60], [180, 20, -60]];
  kidSpots.forEach((q, i) => H.spot('KidSpot' + (i + 1), q)); gloomSpots.forEach((q, i) => H.spot('GloomSpot' + (i + 1), q));
  H.actor('monster', 'Gloom', '#0b0b14', [0, -75, 0], 0, { noCol: true, tag: 'Gloom' });
  H.lamp([200, 7, -75], '#ffffff', 1, 30);
  // ===== the white space: the green door and the little shack =====
  for (const x of [398.9, 401.1]) B.box('Green Door Post', [x, 1.4, -10], [0.3, 2.8, 0.3], '#1e8449');
  B.box('Green Door Top', [400, 2.9, -10], [2.5, 0.3, 0.3], '#1e8449');
  B.box('Green Door', [400, 1.2, -9.8], [1.6, 2.4, 0.12], '#2ecc71', null, { noCol: true, mr: { style: 'glow' } });
  H.zone('green door', [400, 1.3, -10], [1.6, 2.4, 0.6]);
  H.spot('WhiteSpot', [400, 1.5, 8]);
  H.room('Shack', 408, 414, -4, 2, 0, 2.6, '#8a6338', { s: [{ c: 411, w: 1.6, h: 1, b: 1 }] }, { floor: '#6b4a2f', ceil: '#5b3a22' });
  H.actor('janitor', 'Sad Grimsby', '#5b7bd5', [410, 0.4, 0.4], 180).components.push({ type: 'Script', script: S('Ch6 Sad', 'when start\n    animate "sit"\n    wear "mustache"\nend\n').id, vars: {} });
  H.actor('monster', 'Small Gloom', '#0b0b14', [412.4, 0.4, 0.6], 180, { scale: 0.55 }).components.push({ type: 'Script', script: S('Ch6 Small gloom', 'when start\n    animate "sit"\nend\n').id, vars: {} });
  B.obj('Shack Window', [MR('cube', '#c9f2ff', { opacity: 0.2 }), COL(), { type: 'Popup', title: 'Through the window', text: 'Mr. Grimsby and the little shadow sit side by side.\n\nThey don\'t look scary anymore. Just… sad. And small.\n\nMaybe that\'s all fears ever were.', style: 'paper', prompt: 'Look through the window' }], { position: [411, 1.5, -4.05], scale: [1.6, 1, 0.05] });
  // ===== waking up: your living room, your car, the suitcase =====
  H.room('Living Room', 596, 606, 0, 8, 0, 3, '#cfe6ff', { s: [{ c: 601, w: 1.6, h: 2.4, b: 0 }] }, { floor: '#b08a5a', ceil: '#f4efe6' });
  B.box('Couch', [598.5, 0.45, 6], [3, 0.7, 1], '#e17055'); H.spot('WakeSpot', [598.5, 1.6, 4.5]);
  H.lamp([601, 2.6, 4], '#fff1c1', 1, 9);
  B.box('Morning Street', [601, 0.02, -10], [40, 0.05, 8], '#4a4c57');
  B.box('Car Body', [606, 0.8, -6], [2, 1.1, 4.2], '#c0392b', null, { mr: { style: 'shiny' } });
  H.use('Car Trunk', [606, 1, -3.7], [1.9, 0.8, 0.3], '#a93226', 'Unpack the car', useS, { message: 'unpack' });
  B.obj('Suitcase', [MR('cube', '#e17055')], { position: [606, 1.55, -4.6], scale: [1, 0.4, 0.7] });
  B.obj('SuitcaseLid', [MR('cube', '#d35d43')], { position: [606, 1.79, -4.6], scale: [1, 0.08, 0.7] });
  H.spot('SuitcaseSpot', [605, 0.22, -1.6]); H.spot('LidSpot', [605, 0.7, -2.2]);
  const mini = H.actor('robot', 'MiniBolt', '#3d8bfd', [605, -60, -1.6], 180, { scale: 0.45 });
  mini.components.push({ type: 'Script', script: S('Ch6 Mini Bolt', 'when start\n    animate "wave"\nend\n').id, vars: {} });
  H.spot('MiniBoltSpot', [605, 0.4, -1.5]);
  H.player([0, 1.5, 1.5], 180, { flashlight: 'toggle', doubleJump: true });
}

TP.nbChapters = function (p) { chapter3(p); chapter4(p); chapter5(p); chapter6(p); };
// shared building helpers, used by later starter projects (Sleepover Sneak)
TP._t8 = { kit };
})();
