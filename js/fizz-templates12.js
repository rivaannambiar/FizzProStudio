/*!
 * Fizz Studio: starter projects, part 12.
 *  - Angry Neighbour 2: The Red Door. A whole new story on Maple Street, in four acts:
 *      Act 1  a scream across the street, a red padlock, the fan puzzle, the red key, the basement maze
 *      Act 2  locked in, a secret helper, the walled yard, the Croc-o-Matic pool, three ways to escape
 *      Act 3  years later: the burnt house, the Gloom, the Dream House and its three Nightmare rooms
 *      Finale the giant Mr. Grimsby, the little house on his back, protecting your younger self
 * Original names, characters and levels (Mr. Grimsby is from Angry Neighbour). Every rule is a script you can change.
 * Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz && Fizz.Util, TP = Fizz && Fizz.Templates;
if (!TP || !Fizz.newObject) return;
const Lib = () => Fizz.Library;

/* ---------------- helpers (the same toolbox Angry Neighbour uses) ---------------- */
const project = name => ({ fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} });
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
const script = (p, name, code) => { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; };
const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
const MR = (shape, color, x) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, x || {});
const COL = x => Object.assign({ type: 'Collider', shape: 'auto' }, x || {});
const RB = (mass, x) => Object.assign({ type: 'Rigidbody', mass }, x || {});
function builder(s) {
  const B = {};
  B.obj = (name, comps, t, parent) => { const o = Fizz.newObject(name, comps, t || {}); if (parent) o.parent = parent.id; s.objects.push(o); return o; };
  B.box = (name, pos, size, color, extra, x) => B.obj(name, [MR((x && x.shape) || 'cube', color, x && x.mr)].concat(x && x.noCol ? [] : [COL(x && x.col)]).concat(extra || []), { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] }, x && x.parent);
  B.light = (name, pos, kind, color, brightness, range, x) => B.obj(name, [Object.assign({ type: 'Light', kind, color, brightness, range, shadows: kind === 'sun' }, x || {})], { position: pos, rotation: (x && x.rot) || [0, 0, 0] });
  B.ui = (name, text, anchor, x) => B.obj(name, [Object.assign({ type: 'UIText', text, anchor, offsetX: 24, offsetY: 24, fontSize: 24, color: '#ffffff', font: 'bubbly' }, x || {})]);
  /** a wall along X (from a1 to a2 at z=k) or along Z (at x=k), with holes: [{ c: centre, w: width, h: height, b: bottom }] */
  B.wall = (name, axis, a1, a2, k, y0, h, t, color, holes, x) => {
    const parts = []; let cur = a1; holes = (holes || []).slice().sort((p, q) => p.c - q.c);
    const piece = (from, to, yb, yt) => { if (to - from < 0.02 || yt - yb < 0.02) return; const cx = (from + to) / 2, cy = (yb + yt) / 2, len = to - from; parts.push(B.box(name, axis === 'x' ? [cx, cy, k] : [k, cy, cx], axis === 'x' ? [len, yt - yb, t] : [t, yt - yb, len], color, null, x)); };
    for (const hl of holes) { const l = hl.c - hl.w / 2, r = hl.c + hl.w / 2; piece(cur, l, y0, y0 + h); if (hl.b > 0) piece(l, r, y0, y0 + hl.b); piece(l, r, y0 + hl.b + hl.h, y0 + h); cur = r; }
    piece(cur, a2, y0, y0 + h); return parts;
  };
  /** a room: floor, ceiling and four walls, with holes on each side: { n: [...], s: [...], e: [...], w: [...] } */
  B.room = (name, x0, x1, z0, z1, y0, h, color, holes, x) => {
    holes = holes || {}; const t = (x && x.t) || 0.25;
    if (!(x && x.noFloor)) B.box(name + ' Floor', [(x0 + x1) / 2, y0 - 0.1, (z0 + z1) / 2], [x1 - x0 + t, 0.2, z1 - z0 + t], (x && x.floor) || '#8a6a4a', null, { mr: { pattern: (x && x.floorPattern) || 'planks', tiling: 0.5 } });
    if (!(x && x.noCeil)) B.box(name + ' Ceiling', [(x0 + x1) / 2, y0 + h + 0.1, (z0 + z1) / 2], [x1 - x0 + t, 0.2, z1 - z0 + t], (x && x.ceil) || '#e9e2d6', null);
    B.wall(name + ' Wall', 'x', x0, x1, z1, y0, h, t, color, holes.n, x && x.wallX);
    B.wall(name + ' Wall', 'x', x0, x1, z0, y0, h, t, color, holes.s, x && x.wallX);
    B.wall(name + ' Wall', 'z', z0, z1, x0, y0, h, t, color, holes.w, x && x.wallX);
    B.wall(name + ' Wall', 'z', z0, z1, x1, y0, h, t, color, holes.e, x && x.wallX);
  };
  B.char = (id, opts, pos, rotY) => { const list = Lib().characterObjects(id, opts); list[0].transform.position = pos; if (rotY) list[0].transform.rotation = [0, rotY, 0]; for (const o of list) s.objects.push(o); return list[0]; };
  /** stairs as one sloped plank from (x, y0, z0) up to (x, y1, z1) */
  B.stairs = (name, x, y0, z0, y1, z1, w, color) => { const dz = z1 - z0, dy = y1 - y0, len = Math.hypot(dz, dy), a = Math.atan2(dy, dz) * 180 / Math.PI; return B.box(name, [x, (y0 + y1) / 2, (z0 + z1) / 2], [w, 0.2, len], color || '#8a6a4a', null, { rot: [-a, 0, 0], mr: { pattern: 'planks' } }); };
  B.stairsX = (name, z, y0, x0, y1, x1, w, color) => { const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 180 / Math.PI; return B.box(name, [(x0 + x1) / 2, (y0 + y1) / 2, z], [len, 0.2, w], color || '#8a6a4a', null, { rot: [0, 0, a], mr: { pattern: 'planks' } }); };
  B.shot = (name, pos) => B.obj(name, [{ type: 'Camera', main: false }], { position: pos });
  B.spot = (name, pos) => B.obj(name, [], { position: pos });
  B.tree = (pos, h) => { h = h || 5; B.box('Tree Trunk', [pos[0], h * 0.3, pos[2]], [0.5, h * 0.6, 0.5], '#7a4a2a', null, { shape: 'cylinder', mr: { pattern: 'planks' } }); B.box('Tree Top', [pos[0], h * 0.75, pos[2]], [h * 0.65, h * 0.6, h * 0.65], '#4f9a3a', null, { shape: 'sphere', noCol: true }); };
  return B;
}
const THEME = (accent, panel) => ({ theme: { font: 'Nunito', titleFont: 'Lilita One', accent, panel, text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '⏸ Paused', key: 'p', restart: true, settings: true, saves: true }, save: { enabled: true, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true } });
const PLAYER = (x) => Object.assign({ type: 'PlayerController', view: 'first', walkSpeed: 4.2, runSpeed: 7, jumpHeight: 1.3, canCrawl: true, crawlSpeed: 1.8, crawlKey: 'c', headBob: true }, x || {});
const cutscene = (p, name, steps, x) => p.cutscenes.push(Object.assign({ id: U.id('c'), name, bars: false, skippable: true, then: 'continue', blendBack: 0.8, steps }, x || {}));

/* ---------------- characters ---------------- */
const GRIMSBY_COLOR = '#5b7bd5', TOBY_COLOR = '#f4a261', GLOOM_COLOR = '#14101c';
/** Mr. Grimsby with his AI Brain. states: extra steps; rules for catching come from caughtMsg */
function grimsby(B, pos, rotY, opts) {
  opts = opts || {};
  const nb = B.char('janitor', { as: 'monster', name: opts.name || 'Neighbour', color: GRIMSBY_COLOR }, pos, rotY);
  nb.tag = 'Enemy'; nb.transform.scale = [1.25, 1.25, 1.25];
  const ai = nb.components.find(c => c.type === 'AIBrain');
  if (opts.stayIn) ai.stayIn = opts.stayIn;
  Object.assign(ai, { start: opts.start || 'Patrol', smart: true, unstick: true, doors: true, floors: !!opts.floors, climb: 'slopes', turnSpeed: 9, sight: opts.sight || 13, fov: 110, hearing: 12, eyeHeight: 0.6,
    nearMusic: opts.music === undefined ? 'chase' : opts.music, nearRange: 9, nearWhen: 'sees', caughtSound: 'gotcha', caughtStyle: opts.style || 'grab',
    states: [
      { name: 'Patrol', action: opts.route ? 'patrol' : 'wander', target: opts.route || '', speed: 2.3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
      { name: 'Chase', action: 'chase', target: 'Player', speed: opts.speed || 4.4, anim: 'auto', text: opts.shout || 'HEY! GET OUT OF MY HOUSE!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: opts.caughtMsg || 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }] },
      { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: 'Who\'s there?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 9, then: 'goto', to: 'Patrol' }] },
      { name: 'Calm', action: 'face', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
      { name: 'Hunt', action: 'chase', target: 'Player', speed: opts.speed || 4.4, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: opts.caughtMsg || 'caught' }] }
    ] });
  return nb;
}
/** a plain, faceless shop dummy. pos[1] is the floor it stands on */
function mannequin(s, B, pos, rotY, scale, name, color) {
  const list = Lib().characterObjects('office', { name: name || 'Mannequin', physics: false });
  const drop = new Set(list.filter(o => /eye|mouth|pupil|brow|hair|tie|nose|glasses/i.test(o.name)).map(o => o.id));
  let grew = true; while (grew) { grew = false; for (const o of list) if (o.parent && drop.has(o.parent) && !drop.has(o.id)) { drop.add(o.id); grew = true; } }
  const keep = list.filter(o => !drop.has(o.id));
  for (const o of keep) for (const c of o.components) if (c.type === 'MeshRenderer') { c.color = color || '#efe6da'; c.style = 'shiny'; c.pattern = 'none'; }
  keep[0].transform.position = [pos[0], pos[1] + 1.0 * (scale || 1), pos[2]]; keep[0].transform.rotation = [0, rotY || 0, 0];
  if (scale) keep[0].transform.scale = [scale, scale, scale];
  for (const o of keep) s.objects.push(o);
  return keep[0];
}
/** a moving mannequin with its own AI Brain */
function mannequinAI(s, B, pos, rotY, name, opts) {
  opts = opts || {};
  const m = mannequin(s, B, pos, rotY, opts.scale, name, opts.color);
  m.components.push(RB(3, { friction: 0, freezeRotation: [true, true, true] }), COL({ shape: 'capsule' }));
  m.components.push({ type: 'AIBrain', start: opts.start || 'Patrol', smart: true, unstick: true, turnSpeed: 7, sight: opts.sight || 8, fov: 90, hearing: 3, eyeHeight: 0.6, caughtSound: 'gotcha', caughtStyle: 'turn',
    states: [
      { name: 'Patrol', action: opts.route ? 'patrol' : 'wander', target: opts.route || '', speed: opts.walk || 1.6, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }] },
      { name: 'Chase', action: 'chase', target: 'Player', speed: opts.speed || 3.3, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: opts.caughtMsg || 'mannequin caught' }, { when: 'lost', value: 3, then: 'goto', to: 'Patrol' }, { when: 'hidden', value: 0, then: 'goto', to: 'Patrol' }] },
      { name: 'Frozen', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] }
    ] });
  if (opts.script) m.components.push(scr(opts.script));
  m.tag = 'Enemy';
  return m;
}
/** the Gloom: a tall shadow with glowing eyes */
function gloom(B, pos, rotY, opts) {
  opts = opts || {};
  const g = B.char('monster', { as: opts.ai ? 'monster' : 'still', name: opts.name || 'Gloom', color: GLOOM_COLOR }, pos, rotY);
  g.transform.scale = [1.25, 1.35, 1.25];
  return g;
}

/* =====================================================================
 * SCRIPTS
 * ===================================================================== */
// shared by every scene: re-learns the abilities you earned, and the H hint key
const KEEPER = `# 🧠 Remembers what you've learned between scenes (globals survive scene changes).
global hasCrouchHide = no
global hasDoubleJump = no
global hasShove = no
global hasGlide = no

when start
    if hasCrouchHide
        unlockAbility "crouchHide"
    end
    if hasDoubleJump
        unlockAbility "doubleJump"
    end
    if hasShove
        unlockAbility "shove"
    end
    if hasGlide
        unlockAbility "glide"
    end
end
`;
const ZONE = `# Sends this zone's "message" when you walk in (change the words in the Inspector).
message = "zone"
once = yes
done = no
when touch "Player"
    if not (once and done)
        done = yes
        broadcast message
    end
end
`;
const PRESS = `# Press E on this: sends its message.
message = "pressed"
when interact
    broadcast message
end
`;
const MOVE_ASIDE = `# Press E: slides out of the way and sends a message. Used for the painting and the washing machine.
message = "moved"
to = "Aside"
done = no
when interact
    if not done
        done = yes
        playSound "creak"
        glideTo find(to).position, 1.2
        broadcast message
    end
end
`;

/* ---------------- ACT 1 ---------------- */
const A1_STORY = `# 📜 ACT 1: THE RED DOOR. Every rule of this chapter is here: change anything!
# The messages come from trigger zones, items, plates and the other scripts.
global step = 0
global caught = 0
global lastCaught = -10
global gotRedKey = no
global fanPower = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "happy", 0.35
    title "ANGRY NEIGHBOUR 2", 3.5, "The Red Door"
    objective("Oops, your ball! Chase it down the street")
    wait 3.6
    showMessage "WASD move · Shift run · C crouch · E use / pick up · click throw · Tab bag · H hint", 6
    Ball.glideTo BallStop.position, 3.5
end

when message "missing poster"
    if step == 0
        showMessage "MISSING… that's the third poster on this street.", 3
    end
end

when message "reached ball"
    if step == 0
        step = 1
        stopMusic
        playSound "scream"
        shake 0.25, 0.5
        wait 0.8
        showMessage "😱 A SCREAM! It came from Mr. Grimsby's house!", 4
        objective("Sneak up to Mr. Grimsby's front window and peek inside")
    end
end

when message "peek"
    if step == 1
        step = 2
        playCutscene "The Red Padlock"
    end
end

when message "The Red Padlock finished"
    if step == 2
        step = 3
        playMusic "mystery", 0.3
        objective("Get into his house. He saw you at the front… try the ROOF: stack boxes on the rack beside his porch")
        showMessage "Boxes are in your house and garage. Pick one up with E, put it down with E (or throw with a click).", 6
    end
end

when message "on roof"
    if step == 3
        step = 4
        objective("Break the upstairs window (throw something hard at it: the old TV in your house works!)")
    end
end

when message "upstairs window broke"
    if step <= 4
        step = 5
        objective("You're in! A lever upstairs moves a platform outside. Look behind the big PAINTING")
    end
end

when message "painting moved"
    showMessage "A hole in the wall behind the painting! Crawl through (C).", 4
end

when message "fan powered"
    fanPower = yes
    objective("The fan has power! Put something heavy (the BOWLING BALL in the hall) on the shelf in front of it")
end

when message "platform armed"
    objective("The platform outside the balcony is about to move: JUMP ON IT!")
end

when message "got red key"
    gotRedKey = yes
    objective("The RED KEY! Climb down the attic ladder and find the red door, next to the front door")
end

when message "red door open"
    objective("Stairs down… what's he hiding down there?")
end

when message "washer moved"
    showMessage "The washing machine was a secret door!", 3
    objective("Go through the secret door")
end

when message "fake window broke"
    showMessage "That window was FAKE… there's a real basement behind it!", 3
    wait 2
    loadScene "The Basement"
end

when message "caught"
    if time - lastCaught < 2
        return
    end
    lastCaught = time
    caught = caught + 1
    fadeOut 0.4
    Player.goTo CaughtSpot.position
    wait 0.6
    fadeIn 0.6
    if caught == 1
        showMessage "😠 “STAY AWAY FROM MY HOUSE!” He dragged you back home. You kept your things.", 4
    else
        showMessage "Caught " + caught + " times. Hide in a wardrobe (E) or crouch behind furniture!", 3
    end
end
`;
const A1_HINTS = `# 💡 Press H for a hint about what to do next.
when key pressed "h"
    if step == 0
        showMessage "Hint: your ball rolled across the street. Follow it!", 4
    elif step == 1
        showMessage "Hint: his front window faces the street. Walk right up to it.", 4
    elif step == 3
        showMessage "Hint: bring 2 boxes to the wooden rack right of his porch. One box to climb onto the rack, one ON the rack, then jump to the porch roof.", 6
    elif step == 4
        showMessage "Hint: the old TV is in your living room. Carry it up, then click to throw it at the window.", 5
    elif not fanPower
        showMessage "Hint: the painting in the fan room slides aside (E). The fan's power switch is behind it.", 5
    elif not gotRedKey
        showMessage "Hint: the bowling ball is in the upstairs hall. Drop it on the red plate in front of the fan, then run to the platform on the balcony!", 6
    else
        showMessage "Hint: the red door is on the ground floor, right by the front door.", 4
    end
end
`;
const A1_BRAIN = `# 🧠 Mr. Grimsby, Act 1. His AI Brain does the walking, seeing and chasing:
# this script adds what he says and where he goes after big moments.
# (Click him and look at his AI Brain: Chase music, Caught sound and "When it catches you" are set there.)

when start
    wear "mustache"
end

when message "The Red Padlock finished"
    goTo NeighbourHome.position
    aiState "Patrol"
end

when message "caught"
    aiState "Patrol"
    goTo NeighbourHome.position
end

when message "upstairs window broke"
    aiState "Search"
    say "WHAT WAS THAT?! Upstairs?!", 2.5
end

every 35 seconds
    if chance(40)
        say pick(["Nobody goes in the basement. NOBODY.", "Where did I put that key…", "Darn kids.", "Quiet… too quiet.", "That boy saw too much."]), 3
    end
end
`;
const A1_FAN = `# 🌀 THE FAN PUZZLE
# 1. Move the painting, crawl through, flip the power switch → the fan spins.
# 2. Put something heavy on the red plate in front of the fan.
# 3. WHOOSH: the fan blows it down the shelf into the lever, and the balcony platform rises 3 seconds later.
done = no

when message "fan powered"
    spin 600
    playSound "buzz"
end

when message "fan plate"
    if not fanPower
        showMessage "The fan isn't spinning… it needs power.", 3
        return
    end
    if done
        return
    end
    done = yes
    playSound "whoosh"
    showMessage "💨 WHOOSH!", 2
    if distanceTo(BowlingBall) < 3
        BowlingBall.glideTo LeverHit.position, 1
    end
    wait 1
    playSound "switch"
    LeverArm.turn 0, 0, -70
    broadcast "platform armed"
    showMessage "CLUNK! The platform will move in 3 seconds!", 3
    wait 3
    broadcast "platform go"
end
`;
const A1_SWITCH = `# The fan's power switch (hidden behind the painting).
on = no
when interact
    if not on
        on = yes
        playSound "switch"
        turn 0, 0, 60
        broadcast "fan powered"
    end
end
`;
const A1_LIFT = `# 🛗 The balcony platform: goes up to the attic when the fan lever is hit.
when message "platform go"
    playSound "creak"
    glideTo LiftTop.position, 4
    wait 12
    glideTo LiftBottom.position, 4
end
`;
const A1_WINDOW = `# 🪟 Peek through the front window (walk up to it).
when touch "Player"
    broadcast "peek"
end
`;

/* =====================================================================
 * SCENE 1: MAPLE STREET (prologue + Act 1)
 * ===================================================================== */
function buildAct1(p, S, common) {
  const s = scene(p, 'Maple Street', { sky: 'day', fog: true, fogDensity: 0.006, ambient: 0.9, gravity: -18, music: '' });
  const B = builder(s);
  const story = S('Act 1 story', A1_STORY), hints = S('Act 1 hints', A1_HINTS), brain = S('Grimsby (Act 1)', A1_BRAIN), fan = S('Fan puzzle', A1_FAN), sw = S('Fan switch', A1_SWITCH), lift = S('Balcony platform', A1_LIFT), peek = S('Peek window', A1_WINDOW);
  const zone = (msg, pos, size, once) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: once !== false })], { position: pos, scale: size });
  const box = (pos, sz, name) => B.obj(name || 'Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [sz || 0.9, sz || 0.9, sz || 0.9] });
  const WALL = '#f2e3c6', GW = '#4a78b5', TQ = '#3fb8af', TEAL = '#2d8f8f', DIA = { mr: { pattern: 'diamonds', tiling: 0.5 } };
  B.light('Sun', [0, 60, 0], 'sun', '#fff1d6', 1.15, 12, { rot: [40, 35, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 5, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });

  // ===== the ground, with a hole for the stairs down to Grimsby's basement =====
  const G = (n, x0, x1, z0, z1) => B.box(n, [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], [x1 - x0, 1, z1 - z0], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 0.08 } });
  G('Ground', -120, 120, -14.5, 120); G('Ground', -120, 120, -120, -21); G('Ground', -120, -8, -21, -14.5); G('Ground', -5, 120, -21, -14.5);
  B.box('Street', [0, 0.02, 0], [240, 0.05, 10], '#4a4c57');
  for (let x = -110; x <= 110; x += 8) B.box('Street Line', [x, 0.06, 0], [3, 0.01, 0.25], '#f2f2f2', null, { noCol: true });
  B.box('Sidewalk N', [0, 0.08, 6.5], [240, 0.12, 3], '#cfc8bb', null, { mr: { pattern: 'tiles', tiling: 0.3 } });
  B.box('Sidewalk S', [0, 0.08, -6.5], [240, 0.12, 3], '#cfc8bb', null, { mr: { pattern: 'tiles', tiling: 0.3 } });
  for (let x = -100; x <= 100; x += 20) if (x !== 0) { B.box('Street Lamp', [x, 2.2, 8.3], [0.15, 4.4, 0.15], '#3a3a3a', null, { shape: 'cylinder' }); B.box('Lamp Head', [x, 4.5, 7.9], [0.5, 0.25, 0.9], '#fff3b0', null, { noCol: true, mr: { style: 'glow' } }); }
  // trees along the street, with MISSING posters
  const POSTERS = [['MISSING: Daisy Park, age 9', 'Last seen near Maple Street park, wearing a yellow raincoat. Please call if you have seen her.'], ['MISSING: Leo Varga, age 11', 'Last seen riding his blue bike on Maple Street. Reward for any information.'], ['MISSING: Have you seen me?', 'Owen Fisk, age 10. Last seen walking home from school. The family misses him very much.']];
  [[-12, 8.6], [-4, 8.6], [10, -8.6], [18, 8.6], [-22, -8.6], [28, -8.6], [40, 8.6]].forEach(([x, z], i) => {
    B.tree([x, 0, z], 5 + (i % 3));
    if (i < 3) B.obj('Missing Poster', [MR('cube', '#fffdf2'), COL(), { type: 'Popup', title: POSTERS[i][0], text: POSTERS[i][1], style: 'paper', prompt: 'Read' }], { position: [x, 1.6, z - Math.sign(z) * 0.3], scale: [0.5, 0.65, 0.04] });
  });
  zone('missing poster', [-12, 1, 7], [3, 2, 3]);
  // other houses on the street: each on its own lawn, with a driveway, a little fence and a porch
  const house = (x, z, w, d, color, roof, face) => {
    const f = Math.sign(z), front = z - f * (d / 2);
    B.box('House', [x, 2.6, z], [w, 5.2, d], color, null, { mr: { pattern: 'planks', tiling: 0.6 } });
    B.box('Roof', [x, 6.4, z], [w + 0.8, 2.4, d + 0.8], roof, null, { shape: 'gable', noCol: true, rot: [0, 90, 0] });
    B.box('Door', [x - w * 0.2, 1.1, front - f * 0.03], [1.2, 2.2, 0.08], '#5a3b22');
    B.box('Door Overhang', [x - w * 0.2, 2.45, front - f * 0.45], [1.8, 0.12, 0.9], '#ffffff', null, { noCol: true });
    for (const dx of [0.15, 0.35]) B.box('Window', [x + w * dx, 2.9, front - f * 0.03], [1.2, 1.1, 0.06], '#cfe8ff', null, { noCol: true });
    B.box('Trim', [x, 5.25, front - f * 0.05], [w + 0.1, 0.18, 0.12], '#ffffff', null, { noCol: true });
    B.box('Driveway', [x + w / 2 + 1.8, 0.03, (front + Math.sign(z) * 8.1) / 2], [3, 0.06, Math.abs(front - Math.sign(z) * 8.1)], '#bdb6ab', null, { noCol: true });
    B.box('Front Fence', [x - 1, 0.45, f * 9.7], [w + 1, 0.9, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
    B.box('Path', [x - w * 0.2, 0.03, (front + f * 8.1) / 2], [1.2, 0.05, Math.abs(front - f * 8.1)], '#c2a77c', null, { noCol: true });
  };
  house(-34, 18, 10, 9, '#e9c46a', '#8a3b2b', 0); house(-56, 18, 9, 9, '#a8dadc', '#3d405b', 0); house(28, 18, 11, 9, '#f4a6a6', '#6d4c41', 0); house(50, 18, 10, 9, '#cdb4db', '#5a3d6b', 0);
  house(-34, -22, 10, 9, '#f1faee', '#457b9d', 180); house(30, -22, 11, 9, '#ffe8c2', '#a0522d', 180); house(52, -22, 10, 9, '#b7e4c7', '#2d6a4f', 180);
  for (let x = -90; x <= 90; x += 20) { B.box('Street Lamp', [x + 10, 2.2, -8.3], [0.15, 4.4, 0.15], '#3a3a3a', null, { shape: 'cylinder' }); B.box('Lamp Head', [x + 10, 4.5, -7.9], [0.5, 0.25, 0.9], '#fff3b0', null, { noCol: true, mr: { style: 'glow' } }); }
  [[-20, -3, '#e63946'], [14, 3, '#457b9d'], [36, -3, '#f4a261']].forEach(([x, z, c]) => { B.box('Car', [x, 0.7, z], [4, 1, 1.9], c, null, { mr: { style: 'shiny' } }); B.box('Car Top', [x - 0.3, 1.45, z], [2.2, 0.6, 1.7], c, null, { mr: { style: 'shiny' } }); for (const [dx, dz] of [[-1.3, -0.95], [1.3, -0.95], [-1.3, 0.95], [1.3, 0.95]]) B.box('Wheel', [x + dx, 0.35, z + dz], [0.7, 0.25, 0.7], '#222', null, { shape: 'cylinder', rot: [90, 0, 0], noCol: true }); });

  // ===== YOUR HOUSE: a two-storey cyan house with a red roof and white trim =====
  const CY = '#4fc3d9', TRIM = '#ffffff', RED = '#c0392b', Y1 = 3.3;
  const plank = { mr: { pattern: 'planks', tiling: 0.6 } };
  // ground floor: front faces the street (z = 11). Front door at x = 0, big living room window at x = 3.5
  B.wall('Your House Wall', 'x', -6, 6, 11, 0.1, 3.1, 0.25, CY, [{ c: -4, w: 1, h: 1, b: 1.2 }, { c: 0, w: 1.4, h: 2.3, b: 0 }, { c: 3.5, w: 3, h: 1.5, b: 0.9 }], plank);
  B.wall('Your House Wall', 'x', -6, 6, 23, 0.1, 3.1, 0.25, CY, [{ c: -3, w: 1.2, h: 1, b: 1.2 }, { c: 4, w: 0.8, h: 0.8, b: 1.5 }], plank);
  B.wall('Your House Wall', 'z', 11, 23, -6, 0.1, 3.1, 0.25, CY, [{ c: 15, w: 1.2, h: 2.3, b: 0 }, { c: 20.5, w: 1.2, h: 1, b: 1.2 }], plank);
  B.wall('Your House Wall', 'z', 11, 23, 6, 0.1, 3.1, 0.25, CY, [{ c: 14.5, w: 1.2, h: 1.2, b: 1 }, { c: 20.5, w: 1, h: 1, b: 1.2 }], plank);
  B.box('Your Floor', [0, 0.02, 17], [12, 0.12, 12], '#c9a77c', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  B.obj('Living Room Window', [MR('cube', '#cfe8ff', { opacity: 0.35 }), COL()], { position: [3.5, 1.65, 11], scale: [3, 1.5, 0.05] });
  B.obj('Front Door', [MR('cube', '#7a3e1d'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }], { position: [0, 1.25, 11], scale: [1.4, 2.3, 0.1] });
  B.box('Door Overhang', [0, 2.7, 10.4], [2.2, 0.14, 1.2], TRIM, null, { noCol: true }); for (const x of [-0.95, 0.95]) B.box('Overhang Post', [x, 1.35, 9.9], [0.12, 2.6, 0.12], TRIM, null, { noCol: true });
  B.box('Porch Step', [0, 0.12, 10.4], [2.4, 0.2, 1.1], '#a8a29a');
  // inside: living room (east), the stair hall + storeroom (west), kitchen (back left) and bathroom (back right)
  B.wall('Inner Wall', 'z', 11, 18, -2, 0.1, 3.1, 0.15, '#f6efe2', [{ c: 16.6, w: 1.4, h: 2.3, b: 0 }, { c: 12.4, w: 1.2, h: 2.2, b: 0 }]);
  B.wall('Inner Wall', 'x', -6, 6, 18, 0.1, 3.1, 0.15, '#f6efe2', [{ c: -4.3, w: 1.4, h: 2.3, b: 0 }, { c: 0.2, w: 1.4, h: 2.3, b: 0 }, { c: 4.2, w: 1.2, h: 2.3, b: 0 }]);
  B.wall('Inner Wall', 'z', 18, 23, 2.2, 0.1, 3.1, 0.15, '#dfeef0');
  // living room
  B.box('Couch', [2.6, 0.45, 17.2], [3, 0.6, 1], '#6a994e'); B.box('Couch Back', [2.6, 0.95, 17.65], [3, 0.8, 0.25], '#6a994e'); for (const x of [1.25, 3.95]) B.box('Couch Arm', [x, 0.7, 17.2], [0.3, 0.6, 1], '#f28f3b'); for (const x of [1.95, 3.25]) B.box('Cushion', [x, 0.8, 17.05], [1.1, 0.18, 0.7], '#f28f3b', null, { noCol: true });
  B.box('Coffee Table', [2.6, 0.38, 15.4], [1.8, 0.1, 0.9], '#7a4a2a'); for (const [dx, dz] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) B.box('Table Leg', [2.6 + dx, 0.18, 15.4 + dz], [0.08, 0.36, 0.08], '#5a3b22', null, { noCol: true });
  B.box('Footstool', [0.4, 0.22, 15.2], [0.6, 0.4, 0.6], '#52b788', null, { shape: 'cylinder' });
  B.box('TV Cabinet', [5.55, 0.35, 15], [0.7, 0.7, 1.8], '#8a5a3c');
  B.obj('Old TV', [MR('cube', '#2b2d42', { style: 'shiny' }), COL(), RB(5), { type: 'Carryable', throwForce: 15, hold: 1.4, noisy: true }], { position: [5.5, 1.05, 15], scale: [0.6, 0.7, 0.9] });
  B.box('TV Screen', [5.18, 1.07, 15], [0.02, 0.5, 0.75], '#8ecae6', null, { noCol: true, mr: { style: 'glow' } });
  B.box('Shelves', [5.7, 1.3, 12.6], [0.45, 2.4, 1.6], '#8a5a3c', null, { mr: { pattern: 'stripes' } });
  B.obj('Red Radio', [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Popup', title: 'The radio', text: '*crackle* …and in local news, another child reported missing near Maple Street… police are asking… *bzzzt*', style: 'paper', prompt: 'Listen' }], { position: [5.6, 1.62, 12.6], scale: [0.35, 0.25, 0.55] });
  B.box('Phone Table', [-1.4, 0.45, 13.8], [0.6, 0.9, 0.6], '#8a5a3c'); B.obj('Blue Telephone', [MR('cube', '#3a86ff', { style: 'shiny' }), COL(), { type: 'Popup', title: 'The telephone', text: 'A dial tone. Nobody to call yet. You only moved in yesterday.', style: 'paper', prompt: 'Pick up' }], { position: [-1.4, 1, 13.8], scale: [0.35, 0.15, 0.25] });
  for (const [x, z, rot] of [[5.85, 16.8, 90], [1.2, 17.88, 0]]) B.box('Painting', [x, 1.9, z], [0.9, 0.7, 0.04], ['#e9c46a', '#e76f51'][x > 5 ? 0 : 1], null, { noCol: true, rot: [0, rot, 0], mr: { style: 'shiny' } });
  B.box('Lamp Stand', [4.6, 0.75, 17.3], [0.1, 1.5, 0.1], '#3a3a3a', null, { shape: 'cylinder' }); B.box('Lamp Shade', [4.6, 1.6, 17.3], [0.6, 0.45, 0.6], '#ffe8c2', null, { shape: 'cone', noCol: true, mr: { style: 'glow' } });
  B.obj('Family Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'Moving day', text: 'You and Mum in front of the new house on Maple Street. The house across the street already looked… strange.', style: 'paper', prompt: 'Look' }], { position: [-1.9, 1.6, 15], scale: [0.05, 0.4, 0.55] });
  B.light('Home Lamp', [2, 2.7, 15], 'point', '#ffe8c2', 1, 10);
  // the stairs up, with the storeroom underneath
  B.stairs('Your Stairs', -3.6, 0.1, 12.3, Y1, 17.4, 1.2, '#8a5a3c');
  B.wall('Storeroom Wall', 'z', 13, 17.4, -4.25, 0.1, 1.6, 0.12, '#e9e2d6', [{ c: 16, w: 0.8, h: 1.3, b: 0 }]);
  B.box('Storeroom Shelf', [-5.6, 0.9, 15.5], [0.6, 1.8, 2.5], '#8a5a3c'); box([-5.3, 0.6, 13.2]); box([-4.9, 0.6, 17.4], 0.7);
  // kitchen
  B.box('Kitchen Counter', [-2.2, 0.5, 22.4], [7, 1, 0.9], '#e9e2d6'); B.box('Counter Top', [-2.2, 1.02, 22.4], [7.1, 0.06, 1], '#adb5bd', null, { noCol: true });
  B.box('Fridge', [1.4, 1.1, 22.3], [1, 2.2, 0.9], '#f8f9fa', null, { mr: { style: 'shiny' } }); B.box('Stove', [-4.6, 0.5, 22.4], [0.9, 1, 0.9], '#495057', null, { mr: { style: 'metal' } });
  B.box('Kitchen Table', [-2.4, 0.75, 20], [1.6, 0.08, 1.1], '#a0692e'); B.box('Table Leg', [-2.4, 0.37, 20], [0.15, 0.74, 0.15], '#7a4f22');
  // bathroom
  B.box('Bathtub', [4.6, 0.35, 22.1], [2.2, 0.7, 1.1], '#ffffff', null, { mr: { style: 'shiny' } }); B.box('Toilet', [5.4, 0.35, 19], [0.6, 0.7, 0.7], '#ffffff'); B.box('Sink', [2.8, 0.85, 18.6], [0.6, 0.2, 0.45], '#ffffff'); B.box('Mirror', [2.32, 1.6, 19.6], [0.04, 0.7, 0.6], '#cfe8ff', null, { noCol: true, mr: { style: 'shiny' } });
  // upstairs: smaller than the ground floor; a landing, the kids' bedroom and your parents' bedroom
  const yslab = (x0, x1, z0, z1, col) => B.box('Upstairs Floor', [(x0 + x1) / 2, Y1 - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], col || '#b08a5a', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  yslab(-6, -4.2, 11, 23); yslab(-3, 6, 11, 23); yslab(-4.2, -3, 17.4, 23); yslab(-4.2, -3, 11, 12.3);
  // a white ceiling for downstairs, and red roof tiles on the ledge around the upstairs
  const ceil = (x0, x1, z0, z1) => B.box('Ceiling', [(x0 + x1) / 2, Y1 - 0.215, (z0 + z1) / 2], [x1 - x0, 0.02, z1 - z0], '#fbf7ef', null, { noCol: true });
  ceil(-5.9, -4.2, 11.1, 22.9); ceil(-3, 5.9, 11.1, 22.9); ceil(-4.2, -3, 17.4, 22.9); ceil(-4.2, -3, 11.1, 12.3);
  const ledge = (x0, x1, z0, z1) => B.box('Roof Ledge', [(x0 + x1) / 2, Y1 + 0.02, (z0 + z1) / 2], [x1 - x0, 0.04, z1 - z0], RED, null, { noCol: true, mr: { pattern: 'tiles', tiling: 0.5 } });
  ledge(-6.1, 6.1, 10.9, 12); ledge(-6.1, 6.1, 22.1, 23.1); ledge(-6.1, -4.7, 12, 22.1); ledge(4.7, 6.1, 12, 22.1);
  const UW = (a, b, k, ax, holes) => B.wall('Upstairs Wall', ax, a, b, k, Y1, 2.8, 0.22, CY, holes, plank);
  UW(-4.6, 4.6, 12.1, 'x', [{ c: 2, w: 0.8, h: 0.8, b: 1.2 }]); UW(-4.6, 4.6, 22, 'x', [{ c: -2, w: 1.2, h: 1, b: 1 }]); UW(12.1, 22, -4.6, 'z', [{ c: 19, w: 1, h: 1, b: 1 }]); UW(12.1, 22, 4.6, 'z', [{ c: 17, w: 1.6, h: 1.2, b: 0.9 }]);
  B.wall('Upstairs Inner', 'z', 12.1, 22, -2.4, Y1, 2.8, 0.12, '#f6efe2', [{ c: 18.4, w: 1.1, h: 2.2, b: 0 }, { c: 14, w: 1.1, h: 2.2, b: 0 }]);
  B.wall('Upstairs Inner', 'x', -2.4, 4.6, 17.1, Y1, 2.8, 0.12, '#f6efe2');
  B.box('Upstairs Ceiling', [0, Y1 + 2.9, 17.05], [9.4, 0.2, 10.1], '#f6efe2');
  // the kids' bedroom (back): your room
  B.box('Your Bed', [3.4, Y1 + 0.35, 20.6], [1.6, 0.5, 2.4], '#ffb4a2'); B.box('Pillow', [3.4, Y1 + 0.7, 21.5], [1.2, 0.2, 0.5], '#ffffff', null, { noCol: true });
  B.box('Desk', [-1.3, Y1 + 0.75, 21.4], [1.6, 0.08, 0.8], '#a0692e'); B.box('Toy Box', [0.6, Y1 + 0.35, 17.6], [1, 0.7, 0.6], '#ffd166'); B.box('Rug', [1, Y1 + 0.02, 19.6], [2.4, 0.02, 1.8], '#9b5de5', null, { noCol: true, mr: { pattern: 'dots' } });
  // your parents' bedroom (front), with the little square window
  B.box('Big Bed', [1.8, Y1 + 0.35, 14.7], [2.2, 0.5, 2.4], '#457b9d'); B.box('Pillows', [1.8, Y1 + 0.7, 15.7], [1.9, 0.2, 0.45], '#ffffff', null, { noCol: true });
  B.box('Wardrobe', [4.1, Y1 + 1.1, 13.3], [0.8, 2.2, 1.6], '#6b4a2f'); B.box('Bedside Table', [0.2, Y1 + 0.3, 15.9], [0.5, 0.6, 0.5], '#8a5a3c');
  B.light('Upstairs Lamp', [1, Y1 + 2.5, 17], 'point', '#ffe8c2', 0.7, 9);
  // the roofs: a red pyramid on top, little gabled roofs on the bits that stick out, an antenna
  B.box('Your Roof', [0, Y1 + 2.9 + 2.2, 17.05], [10.2, 4.4, 10.9], RED, null, { shape: 'pyramid', mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Front Bump', [-2.8, Y1 + 1.2, 11.55], [2, 2.4, 0.9], CY, null, plank); B.box('Front Bump Roof', [-2.8, Y1 + 2.8, 11.5], [2.4, 0.9, 1.1], RED, null, { shape: 'gable', noCol: true, rot: [0, 90, 0] });
  B.box('Side Bump', [5.15, Y1 + 1.1, 19.5], [0.9, 2.2, 2.4], CY, null, plank); B.box('Side Bump Roof', [5.2, Y1 + 2.6, 19.5], [1, 0.9, 2.8], RED, null, { shape: 'gable', noCol: true });
  B.box('Antenna', [0.6, Y1 + 7.4, 17], [0.06, 1.6, 0.06], '#adb5bd', null, { noCol: true }); B.box('Antenna Bar', [0.6, Y1 + 8, 17], [1.2, 0.05, 0.05], '#adb5bd', null, { noCol: true }); B.box('Antenna Bar', [0.6, Y1 + 7.7, 17], [0.8, 0.05, 0.05], '#adb5bd', null, { noCol: true });
  // white trim on the corners and along the floors
  for (const [x, z] of [[-6, 11], [6, 11], [-6, 23], [6, 23]]) B.box('Trim', [x, 1.65, z], [0.3, 3.3, 0.3], TRIM, null, { noCol: true });
  B.box('Trim', [0, 3.2, 10.86], [12.3, 0.2, 0.08], TRIM, null, { noCol: true }); B.box('Trim', [0, Y1 + 2.8, 12], [9.5, 0.18, 0.1], TRIM, null, { noCol: true });
  // the yard: an old white picket fence, a dirt path, mailbox, bins and a leaning streetlight
  B.box('Picket Fence', [-5.25, 0.5, 9.6], [7.5, 1, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } }); B.box('Picket Fence', [5.25, 0.5, 9.6], [7.5, 1, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  for (const x of [-9, 9]) B.box('Picket Fence', [x, 0.5, 17.3], [0.08, 1, 15.4], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  B.box('Picket Fence', [0, 0.5, 25], [18, 1, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  [[-6.2, 9.65, 14], [3.4, 9.7, -11], [8.95, 13, 9], [-8.9, 21, -16]].forEach(([x, z, tilt], i) => B.box('Loose Picket', [x, 0.5, z], [0.14, 1.1, 0.05], '#e9e4d8', null, { noCol: true, rot: [i > 1 ? 0 : tilt, i > 1 ? 90 : 0, i > 1 ? tilt : 0] }));
  B.box('Dirt Path', [0, 0.03, 9.2], [1.6, 0.05, 2.4], '#9c7a54', null, { noCol: true });
  B.box('Mailbox Post', [-2.4, 0.55, 8.9], [0.12, 1.1, 0.12], '#5a3b22'); B.box('Mailbox', [-2.4, 1.2, 8.9], [0.35, 0.35, 0.6], '#3d5a80', null, { mr: { style: 'shiny' } });
  B.box('Trash Bin', [2.5, 0.5, 9], [0.65, 1, 0.65], '#2d6a4f'); B.box('Trash Bin', [3.3, 0.5, 9], [0.65, 1, 0.65], '#495057');
  B.box('Leaning Streetlight', [6, 2.2, 8.9], [0.15, 4.4, 0.15], '#3a3a3a', null, { shape: 'cylinder', rot: [0, 0, -12] }); B.box('Lamp Head', [6.5, 4.4, 8.6], [0.5, 0.25, 0.9], '#fff3b0', null, { noCol: true, mr: { style: 'glow' }, rot: [0, 0, -12] });
  // the little wooden porch on the side, up to the electrical box
  B.box('Side Porch', [-7.2, 0.25, 15], [2.2, 0.3, 3], '#a0692e', null, { mr: { pattern: 'planks' } });
  B.obj('Electrical Box', [MR('cube', '#6c757d', { style: 'metal' }), COL(), { type: 'Popup', title: 'Electrical box', text: 'DANGER! HIGH VOLTAGE. Someone has scratched a little drawing on it: a house with a red door.', style: 'paper', prompt: 'Look' }], { position: [-6.2, 1.4, 16.2], scale: [0.25, 0.8, 0.6] });
  // the driveway on the right
  B.box('Driveway', [7.6, 0.03, 15], [2.6, 0.06, 14], '#bdb6ab', null, { noCol: true });
  box([7.6, 0.6, 19]); box([7.4, 0.6, 20.2]); box([7.6, 1.5, 19.6], 0.8);
  B.spot('CaughtSpot', [0, 1.5, 8.6]); B.spot('WakeSpot', [0, 1.5, 8.8]);

  // ===== MR. GRIMSBY'S HOUSE =====
  const H0 = 0.1, H1 = 3.3, H2 = 6.5;
  // ground floor walls: front door at x=-2, peek window at x=4
  B.wall('Grimsby Wall', 'x', -8, 8, -14, H0, 3.2, 0.3, GW, [{ c: -2, w: 1.6, h: 2.4, b: 0 }, { c: 4, w: 2, h: 1.4, b: 1 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall', 'x', -8, 8, -28, H0, 3.2, 0.3, GW, [{ c: 3.5, w: 1.4, h: 2.3, b: 0 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall', 'z', -28, -14, -8, H0, 3.2, 0.3, GW, [], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall', 'z', -28, -14, 8, H0, 3.2, 0.3, GW, [{ c: -24, w: 1.4, h: 1.3, b: 1 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.box('Grimsby Floor', [1.5, 0.05, -21], [13, 0.1, 14], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  B.box('Grimsby Floor', [-6.5, 0.05, -24.5], [3, 0.1, 7], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  B.obj('Peek Glass', [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL()], { position: [4, 1.8, -14], scale: [2, 1.4, 0.06] });
  B.spot('Board Spot', [4, 1.8, -13.85]);
  B.obj('Front Board', [MR('cube', '#a0774f', { pattern: 'planks' }), COL()], { position: [4, -30, -14], scale: [2.3, 1.6, 0.12] });
  B.obj('Front Door', [MR('cube', '#6b3d1f'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }], { position: [-2, 1.3, -14], scale: [1.6, 2.4, 0.1] });
  // the room he locks: the red padlock door (living room, left)
  B.wall('Inner Wall', 'z', -28, -14, -2.5, H0, 3.2, 0.2, TEAL, [{ c: -19, w: 1.4, h: 2.3, b: 0 }, { c: -25.5, w: 1.4, h: 2.3, b: 0 }], DIA);
  B.obj('Padlock Door', [MR('cube', '#4a3020'), COL()], { position: [-2.5, 1.25, -19], scale: [0.12, 2.3, 1.4] });
  B.box('Red Padlock', [-2.35, 1.2, -19.3], [0.12, 0.3, 0.25], '#d62828', null, { noCol: true, mr: { style: 'shiny' } });
  B.spot('PadlockSpot', [-1.4, 1.3, -19]);
  B.spot('WindowInside', [3.6, 1.3, -14.9]);
  // the red door room (basement stairs), just inside the front door on the left
  B.wall('Stair Room Wall', 'z', -21, -14, -5, H0, 3.2, 0.2, TEAL, [{ c: -16, w: 1.4, h: 2.3, b: 0 }], DIA);
  B.wall('Stair Room Wall', 'x', -8, -5, -21, H0, 3.2, 0.2, TEAL, [], DIA);
  B.obj('Red Door', [MR('cube', '#c1121f'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, key: 'Red Key', lockedText: 'A big RED lock. You need the red key.', sound: 'creak' }], { position: [-5, 1.25, -16], scale: [1.4, 2.3, 0.1], rotation: [0, 90, 0] });
  B.stairs('Basement Stairs', -6.5, -3.1, -20.6, 0.05, -15, 2.6, '#6b4a2f');
  zone('red door open', [-6.5, 1, -15.6], [2.6, 2, 1]);
  // furniture downstairs
  B.box('His Couch', [-5.5, 0.55, -26.8], [3, 0.8, 1], '#7f5539'); B.box('His TV', [-5.5, 1, -22], [1.6, 1, 0.3], '#222');
  B.box('Kitchen Counter', [6.9, 0.55, -24], [1.6, 1, 6], '#d4c4a8'); B.box('Fridge', [6.8, 1.1, -27.1], [1.2, 2.1, 1], '#e8e8e8', null, { mr: { style: 'shiny' } });
  B.box('Dining Table', [2.5, 0.8, -22], [2.2, 0.1, 1.4], '#8a5a3c'); B.box('Table Leg', [2.5, 0.4, -22], [0.2, 0.8, 0.2], '#6b3d1f');
  B.obj('Wardrobe', [MR('cube', '#5c3a21'), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [0.5, 1.2, -27.3], scale: [1.4, 2.4, 0.9] });
  B.light('Grimsby Lamp', [1.5, 2.9, -21], 'point', '#ffd8a8', 1, 12);
  // stairs up (back of the house), upstairs floor with a hole for them
  B.stairsX('Stairs Up', -26.6, H0, -1.8, H1, 5.2, 1.6, '#6b4a2f');
  const slab = (n, x0, x1, z0, z1, y) => B.box(n, [(x0 + x1) / 2, y - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  slab('Upstairs Floor', -8, 8, -25.6, -14, H1); slab('Upstairs Floor', -8, -1.8, -28, -25.6, H1); slab('Upstairs Floor', 5.2, 8, -28, -25.6, H1);
  // upstairs walls: front window above the porch (x=-2), east door onto the balcony platform
  B.wall('Grimsby Wall Up', 'x', -8, 8, -14, H1, 3.2, 0.3, GW, [{ c: -2, w: 1.8, h: 2.3, b: 0.15 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall Up', 'x', -8, 8, -28, H1, 3.2, 0.3, GW, [], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall Up', 'z', -28, -14, -8, H1, 3.2, 0.3, GW, [], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Grimsby Wall Up', 'z', -28, -14, 8, H1, 3.2, 0.3, GW, [{ c: -17, w: 1.6, h: 2.4, b: 0 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.obj('Upstairs Window', [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL(), { type: 'Breakable', strength: 4, pieces: 12, sound: 'glassbreak', loud: 3, message: 'upstairs window broke' }], { position: [-2, H1 + 1.3, -14], scale: [1.8, 2.3, 0.06] });
  // fan room (front left): walls
  B.wall('Fan Room Wall', 'x', -8, 2, -20.5, H1, 3.2, 0.2, TEAL, [{ c: 0.5, w: 1.4, h: 2.3, b: 0 }], DIA);
  B.wall('Fan Room Wall', 'z', -20.5, -14, 2, H1, 3.2, 0.2, TEAL, [{ c: -16, w: 1.4, h: 2.3, b: 0 }], DIA);
  // the switch closet behind the painting (west end)
  B.wall('Closet Wall', 'z', -20.5, -14, -5.2, H1, 3.2, 0.2, TEAL, [{ c: -18.6, w: 1.2, h: 1.05, b: 0 }], DIA);
  B.obj('Big Painting', [MR('cube', '#7b2cbf', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Move the painting', range: 2.4 }, scr(common.aside, { message: 'painting moved', to: 'Painting Aside' })], { position: [-5.05, H1 + 0.9, -18.6], scale: [0.08, 1.6, 2] });
  B.box('Painting Frame', [-5.02, H1 + 0.9, -18.6], [0.04, 1.75, 2.15], '#c9a227', null, { noCol: true });
  B.spot('Painting Aside', [-4.95, H1 + 0.9, -16.6]);
  B.obj('Power Switch', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Flip the switch', range: 2 }, scr(sw)], { position: [-7.75, H1 + 1.2, -17.5], scale: [0.12, 0.4, 0.25] });
  B.light('Closet Bulb', [-6.6, H1 + 2.6, -17.2], 'point', '#ffcf6b', 0.8, 5);
  // the fan, the shelf channel, the plate, the lever
  B.box('Fan Shelf', [-1.6, H1 + 1.0, -19.9], [6.6, 0.12, 0.9], '#8a5a3c');
  B.box('Shelf Rail', [-1.6, H1 + 1.18, -20.3], [6.6, 0.25, 0.08], '#6b3d1f', null, { noCol: true });
  B.box('Fan Body', [1.6, H1 + 1.55, -19.9], [0.3, 1.1, 1.1], '#adb5bd', null, { shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'metal' } });
  B.obj('Fan Blades', [MR('cube', '#e9ecef', { style: 'metal' }), scr(fan)], { position: [1.35, H1 + 1.55, -19.9], scale: [0.05, 0.95, 0.18], rotation: [0, 0, 0] });
  B.obj('Fan Plate', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', minSize: 0.35, who: 'objects', message: 'fan plate', offMessage: '' }], { position: [0.7, H1 + 1.08, -19.9], scale: [0.9, 0.05, 0.8] });
  B.spot('LeverHit', [-4.3, H1 + 1.4, -19.9]);
  B.box('Lever Base', [-4.85, H1 + 1.3, -19.9], [0.2, 0.5, 0.5], '#495057', null, { mr: { style: 'metal' } });
  B.obj('LeverArm', [MR('cube', '#e63946', { style: 'shiny' })], { position: [-4.75, H1 + 1.6, -19.9], scale: [0.08, 0.7, 0.08] });
  B.box('Fan Note', [0, H1 + 1.6, -14.25], [0.6, 0.45, 0.04], '#ffe8c2', [{ type: 'Popup', title: 'Note to self', text: 'The fan pushes things into the lever and the lever starts the lift. The lift goes up to the attic. Do NOT forget: the fan switch is behind the painting. — T.G.', style: 'paper', prompt: 'Read' }]);
  // upstairs hall: the bowling ball, a wardrobe to hide in
  B.obj('BowlingBall', [MR('sphere', '#1d3557', { style: 'shiny' }), COL({ shape: 'sphere' }), RB(5), { type: 'Carryable', throwForce: 10, hold: 1.4, noisy: true }], { position: [5, H1 + 0.4, -15.4], scale: [0.55, 0.55, 0.55] });
  B.obj('Upstairs Wardrobe', [MR('cube', '#5c3a21'), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [7.3, H1 + 1.2, -22], scale: [0.9, 2.4, 1.4] });
  B.light('Upstairs Lamp', [3, H1 + 2.9, -20], 'point', '#ffd8a8', 0.9, 10);
  // roof of the upstairs, the attic on top (only reachable with the platform)
  slab('Roof', -8, 2.5, -28, -14, H2 + 0.05); slab('Roof', 4, 8, -28, -14, H2 + 0.05); slab('Roof', 2.5, 4, -28, -16.4, H2 + 0.05); slab('Roof', 2.5, 4, -15, -14, H2 + 0.05); B.box('Roof Ledge', [0, H2 + 0.25, -14], [16.4, 0.3, 0.3], '#5a2e0e');
  B.room('Attic', 2.5, 8, -21, -15, H2 + 0.05, 2.6, '#e8d5b0', { e: [{ c: -17, w: 1.6, h: 2.2, b: 0 }] }, { noFloor: true, wallX: { mr: { pattern: 'stripes', tiling: 0.4 } } });
  // the attic is Toby's old room: beige wallpaper, a little bed, toys
  B.box('Little Bed', [7, H2 + 0.3, -19.9], [1.2, 0.4, 2], '#f4a261'); B.box('Little Pillow', [7, H2 + 0.58, -20.6], [0.9, 0.15, 0.4], '#ffffff', null, { noCol: true });
  B.box('Toy Blocks', [3.2, H2 + 0.2, -20.3], [0.3, 0.3, 0.3], '#e63946'); B.box('Toy Blocks', [3.55, H2 + 0.2, -20.4], [0.3, 0.3, 0.3], '#ffd166'); B.box('Toy Blocks', [3.35, H2 + 0.5, -20.35], [0.3, 0.3, 0.3], '#3a86ff');
  B.box('Toy Train', [6.6, H2 + 0.15, -16.4], [0.8, 0.25, 0.3], '#2a9d8f'); B.box('Rocking Horse', [3.3, H2 + 0.45, -17.9], [0.3, 0.7, 0.9], '#b5651d');
  B.obj('Crayon Drawing', [MR('cube', '#ffffff'), COL(), { type: 'Popup', title: 'A crayon drawing', text: 'A stick man with a mustache, holding the hand of a little stick boy. Written in wobbly letters: ME AND DAD. Someone has scribbled over the boy in black crayon.', style: 'paper', prompt: 'Look' }], { position: [5.5, H2 + 1.5, -20.86], scale: [0.7, 0.5, 0.03] });
  B.box('Attic Outside', [5.25, H2 + 1.35, -21.16], [5.8, 2.7, 0.06], GW, null, { noCol: true, mr: { pattern: 'planks', tiling: 0.6 } }); B.box('Attic Outside', [5.25, H2 + 1.35, -14.84], [5.8, 2.7, 0.06], GW, null, { noCol: true, mr: { pattern: 'planks', tiling: 0.6 } }); B.box('Attic Outside', [2.34, H2 + 1.35, -18], [0.06, 2.7, 6.4], GW, null, { noCol: true, mr: { pattern: 'planks', tiling: 0.6 } });
  B.box('Attic Roof', [5.25, H2 + 3.35, -18], [6.4, 1.5, 7], '#6d4c41', null, { shape: 'gable', noCol: true, rot: [0, 90, 0], mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Attic Table', [4.5, H2 + 0.9, -19.5], [1.6, 0.1, 1], '#8a5a3c'); B.box('Table Leg', [4.5, H2 + 0.45, -19.5], [0.2, 0.9, 0.2], '#6b3d1f');
  B.obj('RedKey', [MR('cylinder', '#e63946', { style: 'shiny' }), { type: 'Item', name: 'Red Key', icon: '🔑', pickup: 'interact', goes: 'inventory', desc: 'Opens the red door', message: 'got red key', sound: 'coin' }], { position: [4.5, H2 + 1.05, -19.5], scale: [0.13, 0.3, 0.13], rotation: [0, 0, 90] });
  B.light('Attic Bulb', [4.5, H2 + 2.3, -18], 'point', '#ffcf6b', 0.9, 7);
  B.box('Attic Hatch Frame', [3.3, H2 + 0.08, -15.8], [1.1, 0.06, 1.1], '#3e2723', null, { noCol: true });
  slab('Attic Floor', 2.5, 8, -21, -16.4, H2 + 0.12); slab('Attic Floor', 4, 8, -16.4, -15, H2 + 0.12);
  B.obj('Attic Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [3.3, H1 + 1.7, -15.3], scale: [0.8, 3.4, 0.15] });
  // the balcony platform (waits outside the upstairs east door)
  B.spot('LiftBottom', [9.3, H1 - 0.1, -17]); B.spot('LiftTop', [9.3, H2 - 0.05, -17]);
  B.obj('Balcony Platform', [MR('cube', '#6c757d', { style: 'metal' }), COL(), scr(lift)], { position: [9.3, H1 - 0.1, -17], scale: [2.4, 0.2, 2.4] });
  for (const dz of [-1.1, 1.1]) B.box('Platform Rail', [10.4, 6, -17 + dz], [0.12, 12, 0.12], '#495057', null, { noCol: true, mr: { style: 'metal' } });
  // porch, porch roof, and the rack beside it
  B.box('Porch', [-2, 0.15, -12.5], [7, 0.3, 3], '#a8a29a');
  for (const x of [-5.3, 1.3]) B.box('Porch Post', [x, 1.6, -11.2], [0.2, 3, 0.2], '#f1faee');
  B.box('Porch Roof', [-2, H1 - 0.12, -12.4], [7.4, 0.24, 3.4], '#5a2e0e');
  zone('on roof', [-2, H1 + 0.8, -12.6], [6, 1.4, 2.6]);
  B.box('Garden Rack', [2.7, 0.85, -12.2], [1.2, 1.7, 1.1], '#8d6e63', null, { mr: { pattern: 'planks' } });
  B.box('Rack Pot', [2.4, 1.85, -12.2], [0.3, 0.3, 0.3], '#d08c60', null, { shape: 'cylinder', noCol: true });
  // the peek window: walk up to it
  B.obj('Peek Zone', [COL({ isTrigger: true }), scr(peek)], { position: [4, 1, -12.6], scale: [2.6, 2, 1.8] });
  B.obj('Zone: reached ball', [COL({ isTrigger: true }), scr(common.zone, { message: 'reached ball', once: true })], { position: [5.5, 1, -4], scale: [4, 2, 4] });
  B.obj('Ball', [MR('sphere', '#ff4f5a', { style: 'shiny', pattern: 'stripes' }), COL({ shape: 'sphere' })], { position: [-14, 0.4, 5], scale: [0.6, 0.6, 0.6] });
  B.spot('BallStop', [5.5, 0.4, -4.5]);
  // the outside of his house: white trim, the red window, the bit upstairs that sticks out, a ladder at the back
  for (const [x, z] of [[-8, -14], [8, -14], [-8, -28], [8, -28]]) B.box('Grimsby Trim', [x, H2 / 2, z], [0.4, H2, 0.4], '#ffffff', null, { noCol: true });
  B.box('Grimsby Trim', [0, H1, -13.82], [16.4, 0.22, 0.1], '#ffffff', null, { noCol: true }); B.box('Grimsby Trim', [0, H2, -13.82], [16.4, 0.22, 0.1], '#ffffff', null, { noCol: true });
  B.box('Red Window Frame', [5, H1 + 1.5, -13.8], [1.4, 1.4, 0.08], '#d62828', null, { noCol: true, mr: { style: 'shiny' } }); B.box('Red Window Glass', [5, H1 + 1.5, -13.75], [1.05, 1.05, 0.04], '#3b1d2a', null, { noCol: true });
  B.box('Window Frame', [-5, H1 + 1.5, -13.8], [1.4, 1.4, 0.08], '#ffffff', null, { noCol: true }); B.box('Window Glass', [-5, H1 + 1.5, -13.75], [1.05, 1.05, 0.04], '#1d3557', null, { noCol: true });
  B.box('Overhang Room', [-8.75, H1 + 1.3, -21], [1.5, 2.6, 6], GW, null, { mr: { pattern: 'planks', tiling: 0.6 } }); B.box('Overhang Roof', [-8.75, H1 + 3, -21], [2, 0.9, 6.6], '#6d4c41', null, { shape: 'gable', noCol: true });
  for (const z of [-23.6, -18.4]) B.box('Overhang Beam', [-9.2, H1 / 2, z], [0.2, H1, 0.2], '#6b4a2f', null, { noCol: true });
  // the back: bedroom, bathroom and workshop (one storey), a ladder to its roof and another up to the main roof
  B.wall('Back Rooms Wall', 'x', -8, 8, -34, H0, 3.2, 0.3, GW, [{ c: -4, w: 1.3, h: 1.1, b: 1 }, { c: 5.5, w: 1.3, h: 1.1, b: 1 }], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Back Rooms Wall', 'z', -34, -28, -8, H0, 3.2, 0.3, GW, [{ c: -31, w: 1.2, h: 1, b: 1.1 }], { mr: { pattern: 'planks', tiling: 0.6 } }); B.wall('Back Rooms Wall', 'z', -34, -28, 8, H0, 3.2, 0.3, GW, [], { mr: { pattern: 'planks', tiling: 0.6 } });
  B.wall('Back Rooms Inner', 'z', -34, -28, 0, H0, 3.2, 0.15, WALL, [{ c: -31, w: 1.2, h: 2.3, b: 0 }]); B.wall('Back Rooms Inner', 'z', -34, -28, 2.8, H0, 3.2, 0.15, '#cde4e8', [{ c: -31, w: 1.1, h: 2.3, b: 0 }]);
  B.box('Back Rooms Floor', [0, 0.05, -31], [16, 0.1, 6], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } }); slab('Back Rooms Roof', -8.15, 8.15, -34.15, -28, H1);
  B.box('His Bed', [-5.5, 0.4, -32.4], [2, 0.5, 2.4], '#6b705c'); B.box('His Pillow', [-5.5, 0.75, -33.3], [1.6, 0.2, 0.45], '#e9e2d6', null, { noCol: true });
  B.box('Chest Of Drawers', [-1.2, 0.6, -33.5], [1.4, 1.2, 0.6], '#6b4a2f'); B.box('Bedside Table', [-7.3, 0.3, -30.7], [0.5, 0.6, 0.5], '#8a5a3c');
  B.box('His Toilet', [1.4, 0.35, -33.5], [0.6, 0.7, 0.7], '#f8f9fa'); B.box('His Sink', [2.3, 0.85, -29], [0.5, 0.2, 0.45], '#f8f9fa'); B.box('His Bathtub', [1.4, 0.35, -29.3], [1.9, 0.7, 0.9], '#f8f9fa');
  B.box('Workbench', [6.4, 0.5, -33.4], [2.6, 1, 0.9], '#8a5a3c'); B.box('Vice', [5.6, 1.12, -33.3], [0.3, 0.25, 0.3], '#495057', null, { mr: { style: 'metal' } });
  B.box('Tool Board', [7.82, 1.7, -31], [0.06, 1.2, 2.2], '#c79a5a', null, { noCol: true }); B.box('Saw', [7.76, 1.8, -31.6], [0.04, 0.2, 0.8], '#adb5bd', null, { noCol: true, mr: { style: 'metal' } }); B.box('Hammer', [7.76, 1.5, -30.5], [0.04, 0.6, 0.12], '#6b4a2f', null, { noCol: true });
  B.box('Paint Cans', [4, 0.25, -33.5], [0.8, 0.5, 0.4], '#e76f51');
  B.light('Back Rooms Bulb', [0, 2.8, -31], 'point', '#ffd8a8', 0.8, 10);
  B.obj('Back Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [-5, H1 / 2, -34.3], scale: [0.8, H1 + 0.2, 0.15] });
  // a pile of junk by the bedroom: handy for climbing
  box([-9.4, 0.5, -31.5]); box([-9.4, 0.5, -32.5]); box([-9.4, 1.4, -32], 0.8); B.box('Old Tyres', [-9.6, 0.3, -29.8], [1, 0.6, 1], '#222', null, { shape: 'cylinder' });
  // his rugs: green with yellow stripes
  B.box('Hall Rug', [0.4, H0 + 0.04, -17.5], [2.2, 0.02, 5], '#2f7d4f', null, { noCol: true, mr: { pattern: 'rug', tiling: 1 } }); B.box('Living Rug', [-5.4, H0 + 0.04, -24.5], [3.6, 0.02, 3], '#2f7d4f', null, { noCol: true, mr: { pattern: 'rug', tiling: 1 } });
  // a big steep roof over the main house (just for looks: you walk on the flat roof under it)
  B.box('Main Roof', [-2.75, H2 + 2.55, -21], [14.8, 4.8, 10.9], '#6d4c41', null, { shape: 'gable', noCol: true, rot: [0, 90, 0], mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Roof Window', [-5, H2 + 1.6, -14.9], [1.2, 1.2, 0.3], '#ffffff', null, { noCol: true }); B.box('Roof Window Glass', [-5, H2 + 1.6, -14.72], [0.9, 0.9, 0.05], '#1d3557', null, { noCol: true });
  // his yard fence
  for (const [x, z, w, d] of [[-13, -11, 10, 0.1], [12, -11, 8, 0.1], [-18, -30, 0.1, 38], [16, -30, 0.1, 38]]) B.box('Fence', [x, 0.6, z], [w, 1.2, d || 0.1], '#e9e2d6', null, { mr: { pattern: 'planks' } });

  // ===== UNDER THE HOUSE: utility room, the washing machine, the hidden room, the FAKE window =====
  const HB = -3.1;
  B.room('Utility Room', -8, -1, -27, -20.6, HB, 3, '#9aa5b1', { n: [{ c: -6.5, w: 2.6, h: 3, b: 0 }], s: [{ c: -4.2, w: 1.1, h: 1.3, b: 0 }] }, { floor: '#6c757d', floorPattern: 'tiles', noCeil: true });
  B.box('Utility Ceiling', [-4.5, -0.05, -23.8], [7.2, 0.1, 6.4], '#555', null, { noCol: true });
  for (let i = 0; i < 4; i++) B.box('Pipe', [-7.6, HB + 1 + i * 0.5, -23.8], [0.15, 0.15, 6], i % 2 ? '#b08968' : '#868e96', null, { shape: 'cylinder', rot: [90, 0, 0], noCol: true, mr: { style: 'metal' } });
  B.box('Boiler', [-2, HB + 1, -24], [1.2, 2, 1.2], '#adb5bd', null, { shape: 'cylinder', mr: { style: 'metal' } });
  B.obj('Washing Machine', [MR('cube', '#f8f9fa', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Look at the washing machine', range: 2.4 }, scr(common.aside, { message: 'washer moved', to: 'Washer Aside' })], { position: [-4.2, HB + 0.7, -26.4], scale: [1.2, 1.4, 1] });
  B.box('Washer Door', [-4.2, HB + 0.75, -25.88], [0.7, 0.7, 0.04], '#4dabf7', null, { noCol: true, shape: 'cylinder', rot: [90, 0, 0], parent: null });
  B.spot('Washer Aside', [-6, HB + 0.7, -26.4]);
  B.light('Utility Bulb', [-4.5, HB + 2.6, -23.5], 'point', '#e0f0ff', 0.9, 8);
  B.room('Hidden Room', -7, -1.4, -32, -27, HB, 2.6, '#e9d8a6', { n: [{ c: -4.2, w: 1.1, h: 1.3, b: 0 }], s: [{ c: -5, w: 1.4, h: 1.2, b: 0.8 }, { c: -2.6, w: 1.4, h: 1.2, b: 0.8 }] }, { floor: '#a68a64' });
  B.box('Air Mattress', [-6, HB + 0.15, -29], [1.4, 0.3, 2.2], '#4361ee');
  B.box('Soda Cans', [-2.4, HB + 0.15, -28], [0.6, 0.3, 0.4], '#e63946', null, { noCol: true });
  B.box('Food Boxes', [-2.2, HB + 0.3, -30.5], [0.8, 0.6, 0.6], '#f4a261');
  B.obj('Comic Book', [MR('cube', '#ffd166'), COL(), { type: 'Popup', title: 'A comic book', text: 'Someone has been living down here… The name on the cover says TOBY G. Who is Toby?', style: 'paper', prompt: 'Read' }], { position: [-5.4, HB + 0.35, -28.2], scale: [0.4, 0.04, 0.55] });
  for (const x of [-5, -2.6]) { B.box('Painted Sky', [x, HB + 1.4, -32.3], [1.4, 1.2, 0.05], '#8ecae6', null, { noCol: true, mr: { style: 'glow' } }); B.box('Painted Grass', [x, HB + 0.95, -32.28], [1.4, 0.3, 0.04], '#52b788', null, { noCol: true }); }
  B.obj('Fake Window', [MR('cube', '#cfe8ff', { opacity: 0.4 }), COL(), { type: 'Breakable', strength: 3, pieces: 12, sound: 'glassbreak', loud: 2, message: 'fake window broke' }], { position: [-5, HB + 1.4, -32.05], scale: [1.4, 1.2, 0.05] });
  B.obj('Glass Breaker Can', [MR('cylinder', '#adb5bd', { style: 'metal' }), COL(), RB(1), { type: 'Carryable', throwForce: 14, hold: 1.2, noisy: true }], { position: [-2.4, HB + 0.5, -29.5], scale: [0.25, 0.35, 0.25] });
  B.light('Hidden Lamp', [-4.2, HB + 2.2, -29.5], 'point', '#ffe8c2', 0.8, 6);

  // ===== MR. GRIMSBY =====
  B.spot('NeighbourHome', [1, 1.3, -21]);
  B.obj('NeighbourRoute', [{ type: 'Path', points: [[1, 0.4, -16], [6, 0.4, -16], [6, 0.4, -26], [1, 0.4, -26], [1, 0.4, -21], [-4, 0.4, -22], [-4, 0.4, -26.5], [-4, 0.4, -22], [1, 0.4, -16], [-2, 0.4, -12], [6, 0.4, -9], [-2, 0.4, -12]], smooth: false, closed: true, show: false }]);
  // his side of the street: he never leaves it (the middle of the road is z = 0), and can't see or hear you on your side
  B.obj('Grimsby Side', [], { position: [0, 10, -60], scale: [240, 100, 120] });
  const nb = grimsby(B, [-1.4, 1.3, -19], -90, { route: 'NeighbourRoute', start: 'Calm', floors: true, stayIn: 'Grimsby Side' });
  nb.components.push(scr(brain));
  // ===== prologue cutscene =====
  B.shot('Shot Window', [4.3, 1.75, -11.6]); B.shot('Shot Close', [4.1, 1.6, -12.8]); B.shot('Shot Attic', [6.8, H2 + 1.9, -16.4]); B.spot('AtticKeySpot', [4.5, H2 + 1.2, -18.3]);
  cutscene(p, 'The Red Padlock', [
    { type: 'camera', move: 'cut', camera: 'Shot Window', target: 'Red Padlock', seconds: 0 },
    { type: 'sound', name: 'scream' }, { type: 'shake', strength: 0.12, seconds: 0.5 },
    { type: 'say', speaker: '', text: '???: LET ME OUT! Dad, PLEASE, let me out!', seconds: 2.2 },
    { type: 'say', speaker: 'Neighbour', text: 'Quiet in there. Nobody can know you exist. Nobody.', seconds: 2.4 },
    { type: 'sound', name: 'locked' }, { type: 'camera', move: 'glide', camera: 'Shot Window', target: 'Neighbour', seconds: 1.2, ease: 'smooth' },
    { type: 'rotate', object: 'Neighbour', faceTo: 'Shot Window', seconds: 0.5 },
    { type: 'sound', name: 'growl' }, { type: 'say', speaker: 'Neighbour', text: 'YOU! What did you SEE?!', seconds: 1.4 },
    { type: 'music', name: 'chase' },
    { type: 'move', object: 'Neighbour', to: 'WindowInside', mode: 'glide', seconds: 0.7, ease: 'ease in' },
    { type: 'hide', object: 'Peek Glass' }, { type: 'sound', name: 'glassbreak' }, { type: 'shake', strength: 0.6, seconds: 0.6, together: true },
    { type: 'camera', move: 'glide', camera: 'Shot Close', target: 'Neighbour', seconds: 0.35, ease: 'ease out' },
    { type: 'sound', name: 'grab' }, { type: 'fade', to: 'black', seconds: 0.35 },
    { type: 'music', name: 'spooky' }, { type: 'wait', seconds: 0.8 },
    { type: 'move', object: 'Neighbour', to: 'AtticKeySpot', mode: 'teleport' }, { type: 'camera', move: 'cut', camera: 'Shot Attic', target: 'RedKey', seconds: 0 },
    { type: 'title', small: 'LATER THAT DAY', text: 'Up in the attic…', seconds: 2.4, together: true },
    { type: 'fade', to: 'clear', seconds: 1 },
    { type: 'say', speaker: 'Neighbour', text: 'The key stays up here. The kid will never get in.', seconds: 2.6 },
    { type: 'fade', to: 'black', seconds: 0.8 },
    { type: 'move', object: 'Front Board', to: 'Board Spot', mode: 'teleport' }, { type: 'move', object: 'Neighbour', to: 'NeighbourHome', mode: 'teleport' }, { type: 'move', object: 'Player', to: 'WakeSpot', mode: 'teleport' },
    { type: 'camera', move: 'player', seconds: 0 }, { type: 'wait', seconds: 0.4 }, { type: 'fade', to: 'clear', seconds: 1 },
    { type: 'say', speaker: '', text: 'He threw you out on the street. But who was screaming behind that red padlock?', seconds: 3 }
  ]);
  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [-17, 1.5, 6.5], scale: [0.7, 0.7, 0.7], rotation: [0, 90, 0] }).tag = 'Player';
  return s;
}

/* ---------------- ACT 1, PART 2: THE BASEMENT ---------------- */
const BS_STORY = `# 📜 THE BASEMENT: a dark maze under Mr. Grimsby's house.
# Levers open gates, the generator powers things (and the electric fence!), and at the end: the door with three locks.
global power = yes
global gateB = no
global chaseOn = no
global caught = 0

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "spooky", 0.35
    title "THE BASEMENT", 3, "It goes on and on…"
    objective("It's dark! Press F for your flashlight. Find a way through")
    keepItem "Flashlight", yes
end

when message "gate 1 open"
    showMessage "Somewhere nearby, a metal gate clanks open.", 3
    objective("The gate is open. Keep going")
end

when message "at fence"
    objective("A fence! Move the big painting over and climb it")
end

when message "at generator"
    objective("The generator powers the electric fence AND the gate button. Use them in the right order…")
end

when message "gate b open"
    gateB = yes
end

when message "chase start"
    if not chaseOn
        chaseOn = yes
        broadcast "hunt"
        playSound "growl"
        showMessage "😱 HE'S IN THE BASEMENT! RUN!", 3
        objective("Follow the EXIT signs. RUN!")
    end
end

when message "basement caught"
    caught = caught + 1
    fadeOut 0.4
    Player.goTo GeneratorSpot.position
    wait 0.7
    fadeIn 0.6
    showMessage "He dragged you back… try again. Crouch (C) behind things and keep running!", 3
end

when message "at exit door"
    playCutscene "End of Act 1"
end
`;
const BS_LEVER = `# A lever: press E to pull it. Sends its message once.
message = "lever"
pulled = no
when interact
    if not pulled
        pulled = yes
        playSound "switch"
        turn 0, 0, -60
        broadcast message
    end
end
`;
const BS_GEN = `# ⚡ THE GENERATOR: press E to switch the power on or off.
# Power ON: the electric fence buzzes (you can't pass) but the gate button works.
# Power OFF: the fence is safe, but the button does nothing.
when interact
    power = not power
    playSound "switch"
    if power
        broadcast "power on"
        showMessage "⚡ Power ON: the electric fence hums again.", 3
    else
        broadcast "power off"
        showMessage "🔌 Power OFF: the electric fence goes quiet.", 3
    end
end
`;
const BS_BUTTON = `# 🔴 The gate button: only works with the power on. The gate stays open after that.
when interact
    if gateB
        say "Already open.", 1.5
    elif power
        playSound "beep"
        broadcast "gate b open"
        showMessage "Far away, a big gate grinds open… and stays open.", 4
    else
        playSound "click"
        showMessage "Click… nothing. No power.", 3
    end
end
`;
const BS_FENCE = `# ⚡ The electric fence: blocks the corridor while the power is on.
when message "power off"
    goTo FenceOff.position
end
when message "power on"
    goTo FenceOn.position
end
when touch "Player"
    playSound "sparks"
    shake 0.3, 0.3
    showMessage "⚡ ZAP! The fence is electric. Turn off the power first.", 2
end
`;
const BS_BRAIN = `# 🧠 Mr. Grimsby in the basement: waits in the dark until you get close to the exit…
when start
    wear "mustache"
end
when message "hunt"
    goTo HuntSpot.position
    aiState "Hunt"
end
when message "basement caught"
    goTo HuntSpot.position
    aiState "Hunt"
end
`;

/* ---------------- ACT 2: LOCKED IN ---------------- */
const A2_STORY = `# 📜 ACT 2: LOCKED IN. You woke up in a locked room under his house. Someone wants to help…
# Three ways out of the walled yard: the trampoline, the crowbar gate, or… find out!
global levers = 0
global drained = no
global escaped = no
global caught2 = 0

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "spooky", 0.3
    title "ACT 2", 3, "Locked In"
    objective("You're locked in. Look around… try the keyhole (E on the door)")
    wait 30
    if not cellOpen
        broadcast "toby comes"
    end
end

global cellOpen = no
when message "keyhole"
    if not cellOpen
        broadcast "toby comes"
    end
end
when message "toby comes"
    if not cellOpen
        cellOpen = yes
        playCutscene "Toby"
    end
end
when message "Toby finished"
    objective("The door is open! A vent with a RED light… remove the grate and crawl through (C)")
end
when message "grate off"
    objective("Crawl through the vent (hold C)")
end
when message "in yard"
    playMusic "mystery", 0.3
    title "THE YARD", 2.5, "Walls everywhere. You have to get OVER them."
    objective("Find a way out of the walled yard. Look around: the pool, the house, the shed…")
end
when message "got wrench"
    objective("A wrench! Something upstairs is bolted shut…")
end
when message "hatch open"
    objective("The stairs are open. Find the 3 YELLOW levers around the yard and house (" + levers + "/3)")
end
when message "yellow lever"
    levers = levers + 1
    if levers < 3
        showMessage "💛 Yellow lever " + levers + " of 3. The pipes groan…", 3
        objective("Find the 3 YELLOW levers (" + levers + "/3)")
    else
        playSound "boom"
        shake 0.2, 0.6
        showMessage "💥 BANG! A valve pops off a pipe by the pool!", 4
        Valve.glideTo ValveDrop.position, 1
        objective("Grab the VALVE and fit it on the pool tap that's missing one")
    end
end
when message "pool drained"
    drained = yes
    showMessage "🌀 GLUG GLUG… the pool drains. The Croc-o-Matic grinds to a stop.", 4
    objective("Escape! Stack boxes to climb the trampoline deck by the west wall… or look in the empty pool")
end
when message "got shovel"
    objective("A shovel. There's a patch of fresh dirt by the west wall…")
end
when message "got model key"
    objective("A tiny key! It fits the MODEL HOUSE in the kids' room upstairs")
end
when message "model open"
    objective("The model house is a copy of the real house! Its tiny bathroom has an empty bathtub…")
end
when message "got crowbar"
    objective("A CROWBAR! Pry the boards off the back gate (west wall)")
end
when message "escaped"
    if not escaped
        escaped = yes
        playCutscene "Run Home"
    end
end
when message "croc"
    playSound "punch"
    shake 0.4, 0.4
    showMessage "🐊 CHOMP! The Croc-o-Matic nearly got you! Drain the pool first.", 3
    Player.goTo PoolSafe.position
end
when message "yard caught"
    caught2 = caught2 + 1
    fadeOut 0.4
    Player.goTo CaughtSpot2.position
    wait 0.7
    fadeIn 0.6
    showMessage "He threw you back into the basement corridor! You still have your things.", 3
end
`;
const A2_HINTS = `when key pressed "h"
    if not cellOpen
        showMessage "Hint: press E on the cell door to look through the keyhole… or just wait.", 4
    elif levers < 3 and not has("Wrench")
        showMessage "Hint: check the FRIDGE in the kitchen (ground floor of the house).", 4
    elif levers < 3
        showMessage "Hint: yellow levers are by the pump shed, behind the house (north-west), and upstairs on the balcony.", 5
    elif not drained
        showMessage "Hint: pick up the valve by the pool and press E on the tap with the missing valve.", 4
    else
        showMessage "Hint: TRAMPOLINE: it's on a tall deck by the west wall. Stack 2 boxes, climb up, bounce and steer over the wall. Or: shovel in the pool → dig → tiny key → model house.", 7
    end
end
`;
const A2_HATCH = `# 🔩 The bolted hatch over the stairs: needs a wrench.
done = no
when interact
    if done
        return
    end
    if has("Wrench")
        done = yes
        playSound "unlock"
        glideTo HatchAside.position, 1
        broadcast "hatch open"
    else
        say "It's bolted shut. You need a wrench.", 2
    end
end
`;
const A2_FRIDGE = `# 🧊 The fridge: open it with E.
open = no
when interact
    if not open
        open = yes
        playSound "creak"
        FridgeDoor.turn 0, -100, 0
        Wrench.goTo WrenchSpot.position
        showMessage "Cold… and a WRENCH behind the milk?!", 3
    end
end
`;
const A2_TAP = `# 🚰 The pool tap with a missing valve.
done = no
when interact
    if done
        return
    end
    if has("Valve")
        done = yes
        take "Valve"
        playSound "switch"
        ValveOnTap.goTo TapSpot.position
        PoolWater.glideTo PoolEmpty.position, 4
        broadcast "pool drained"
    else
        say "The handle is missing. There's a valve somewhere in these pipes…", 3
    end
end
`;
const A2_CROC = `# 🐊 THE CROC-O-MATIC: snaps at anything in the pool (until the water is drained).
when start
    spin 40
end
when message "pool drained"
    spin 0
    say "*whirr… clunk*", 2
end
`;
const A2_POOLZONE = `# Swimming with the Croc-o-Matic is a bad idea.
when touch "Player"
    if not drained
        broadcast "croc"
    end
end
`;
const A2_DIG = `# ⛏ Fresh dirt: dig with a shovel.
done = no
when interact
    if done
        return
    end
    if has("Shovel")
        done = yes
        playSound "thud"
        burst "dust"
        TinyBox.glideTo TinyBoxUp.position, 1
        ModelHouseKey.glideTo TinyKeyUp.position, 1
        showMessage "You dug up a tiny box… with a tiny KEY inside!", 3
    else
        say "Somebody buried something here. You'd need a shovel.", 2.5
    end
end
`;
const A2_MODEL = `# 🏠 The model house: a perfect tiny copy of this house.
open = no
duck = no
when interact
    if not open
        if has("Model House Key")
            open = yes
            playSound "unlock"
            ModelFront.glideTo ModelFrontOpen.position, 1
            broadcast "model open"
        else
            say "A model of THIS house. The front is locked with a tiny lock.", 3
        end
    elif not duck
        if has("Rubber Duck")
            duck = yes
            take "Rubber Duck"
            playSound "magic"
            showMessage "You put the duck in the tiny bathtub… CLICK! Something opened in the REAL bathroom!", 4
            CabinetDoor.turn 0, 100, 0
            Crowbar.goTo CrowbarSpot.position
        else
            say "The tiny bathroom has an empty bathtub. What goes in a bathtub?", 3
        end
    end
end
`;
const A2_GATE = `# 🚪 The boarded-up back gate.
done = no
when interact
    if done
        return
    end
    if has("Crowbar")
        done = yes
        playSound "slam"
        Boards.glideTo BoardsDown.position, 0.6
        open BackGate
        showMessage "CRACK! The boards come off!", 3
    else
        say "Boarded up tight. You'd need something to pry the boards off.", 3
    end
end
`;
const A2_BRAIN = `when start
    wear "mustache"
end
when message "yard caught"
    goTo YardHome.position
    aiState "Patrol"
end
when message "pool drained"
    aiState "Search"
    say "MY POOL! Who touched my pool?!", 3
end
`;
const A2_TOBY = `# 🧒 Toby: the boy from behind the red padlock.
when start
    wear "cap"
end
`;

/* ---------------- ACT 3: YEARS LATER ---------------- */
const A3_STORY = `# 📜 ACT 3: YEARS LATER. You're grown up now…
global packed = no
global sawGloom = no
global answered = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "lullaby", 0.3
    title "ACT 3", 3, "Years later"
    objective("Your little city apartment. It's late…")
    wait 4
    playCutscene "Knock Knock"
end
when message "Knock Knock finished"
    objective("Someone pushed a letter under the door. Read it")
end
when message "read letter"
    if not packed
        objective("Evicted?! Pack your things (the suitcase by the bed)")
    end
end
when message "packed"
    if not packed
        packed = yes
        playCutscene "Going Home"
    end
end
when message "Going Home finished"
    playMusic "mystery", 0.3
    objective("Maple Street. Mr. Grimsby's house… is a burnt ruin. Take a look")
end
when message "at ruin"
    if not sawGloom
        sawGloom = yes
        playSound "ghost"
        Gloom.goTo GloomRuin.position
        shake 0.2, 1
        showMessage "😱 Something is standing in the ashes…", 3
        objective("RUN HOME! (your old turquoise house)")
        wait 4
        Gloom.goTo GloomHidden.position
    end
end
when message "home again"
    objective("Home. It's quiet… the phone is ringing")
end
when message "phone"
    if not answered
        answered = yes
        playCutscene "The Call"
    end
end
when message "The Call finished"
    objective("You must be tired. Lie down on the couch")
end
when message "sleep"
    if answered
        playCutscene "Dreaming"
    else
        say "The phone is still ringing…", 2
    end
end
`;
const A3_PHONE = `# ☎️ The phone.
when start
    wait 1
end
every 3 seconds
    if not answered and distanceTo(Player) < 9
        playSound "bell", 0.5
    end
end
when interact
    broadcast "phone"
end
`;
const A3_SUITCASE = `when interact
    broadcast "packed"
end
`;
const A3_COUCH = `when interact
    broadcast "sleep"
end
`;

/* =====================================================================
 * SCENE 2: THE BASEMENT (end of Act 1)
 * ===================================================================== */
function buildBasement(p, S, common) {
  const s = scene(p, 'The Basement', { sky: 'night', fog: true, fogDensity: 0.05, fogColor: '#05060a', ambient: 0.16, gravity: -18 });
  const B = builder(s);
  const story = S('Basement story', BS_STORY), lever = S('Lever', BS_LEVER), gen = S('Generator', BS_GEN), btn = S('Gate button', BS_BUTTON), fence = S('Electric fence', BS_FENCE), brain = S('Grimsby (basement)', BS_BRAIN);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  const CON = '#5c5f66', FL = '#3b3d42';
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.light('Moon', [0, 40, 0], 'sun', '#7d8cff', 0.12, 12, { rot: [60, 20, 0] });
  // corridors: [x0, x1, z0, z1] floors + ceilings; walls are boxes along the edges
  const H = 3.2;
  const floor = (x0, x1, z0, z1) => { B.box('Floor', [(x0 + x1) / 2, -0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], FL, null, { mr: { pattern: 'tiles', tiling: 0.4 } }); B.box('Ceiling', [(x0 + x1) / 2, H + 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], '#2b2d31', null, { noCol: true }); };
  const wallX = (x0, x1, z) => B.box('Wall', [(x0 + x1) / 2, H / 2, z], [x1 - x0, H, 0.3], CON, null, { mr: { pattern: 'bricks', tiling: 0.5 } });
  const wallZ = (z0, z1, x) => B.box('Wall', [x, H / 2, (z0 + z1) / 2], [0.3, H, z1 - z0], CON, null, { mr: { pattern: 'bricks', tiling: 0.5 } });
  const bulb = (pos, c, b) => B.light('Bulb', pos, 'point', c || '#ffd08a', b || 0.9, 9);
  // start room (behind the fake window)
  floor(-3, 3, 0, 6); wallX(-3, 3, 6); wallZ(0, 6, -3); wallZ(0, 6, 3); wallX(-3, -1.5, 0); wallX(1.5, 3, 0);
  B.box('Broken Glass', [0, 0.02, 5.2], [1.4, 0.02, 0.8], '#cfe8ff', null, { noCol: true, mr: { opacity: 0.5 } });
  bulb([0, 2.8, 3], '#ffb36b', 0.7);
  // corridor A south
  floor(-1.5, 1.5, -13.5, 0); wallZ(-10.5, 0, -1.5); wallZ(-10.5, 0, 1.5);
  // west branch to lever 1
  floor(-14, -1.5, -13.5, -10.5); wallX(-14, -1.5, -10.5); wallX(-14, 6, -13.5); wallZ(-13.5, -10.5, -14);
  B.box('Lever Plate', [-13.8, 1.3, -12], [0.1, 0.6, 0.4], '#495057', null, { mr: { style: 'metal' } });
  B.obj('Lever 1', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the lever', range: 2 }, scr(lever, { message: 'gate 1 open' })], { position: [-13.6, 1.4, -12], scale: [0.1, 0.6, 0.1] });
  bulb([-12, 2.8, -12], '#ff8a5b', 0.6);
  B.obj('Old Note', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'Scribbled on the wall', text: 'POWER ON → press the button. POWER OFF → walk past the fence. Don\'t get it backwards. — T', style: 'paper', prompt: 'Read' }], { position: [-9, 1.5, -10.7], scale: [0.6, 0.5, 0.04] });
  // east: gate 1, then the fence hall
  floor(1.5, 6, -13.5, -10.5); wallX(1.5, 6, -10.5);
  B.obj('Gate 1', [MR('cube', '#868e96', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Door', kind: 'lift', openBy: 'message', message: 'gate 1 open', slide: 3, seconds: 1.5, sound: 'creak' }], { position: [5.8, 1.6, -12], scale: [0.15, 3.2, 3] });
  floor(6, 18, -16, -8); wallX(6, 18, -8); wallX(6, 18, -16); wallZ(-10.5, -8, 6); wallZ(-16, -13.5, 6);
  zone('at fence', [9, 1, -12], [1, 2, 8]);
  B.box('Fence', [12, 1.1, -12], [0.15, 2.2, 8], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal' } });
  B.obj('Big Painting', [MR('cube', '#6a4c93', { style: 'shiny' }), COL(), RB(4), { type: 'Carryable', throwForce: 6, hold: 1.8, noisy: true }], { position: [8, 0.7, -9.5], scale: [1.4, 1.2, 0.45] });
  bulb([9, 2.8, -12]); bulb([15, 2.8, -12], '#ffd08a', 0.6);
  // generator room
  floor(18, 26, -16, -8); wallX(18, 26, -8); wallZ(-16, -8, 26); wallX(18, 21, -16); wallX(23, 26, -16);
  zone('at generator', [19.5, 1, -12], [1, 2, 7]);
  B.obj('Generator', [MR('cube', '#2a9d8f', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Switch the power', range: 2.6 }, scr(gen)], { position: [24.5, 0.9, -10], scale: [1.6, 1.8, 2.2] });
  B.box('Generator Lamp', [24.5, 1.95, -10], [0.25, 0.25, 0.25], '#ff4f5a', null, { noCol: true, shape: 'sphere', mr: { style: 'glow' } });
  B.obj('Gate Button', [MR('cylinder', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Press the gate button', range: 2 }, scr(btn)], { position: [25.8, 1.3, -14], scale: [0.25, 0.1, 0.25], rotation: [0, 0, 90] });
  B.spot('GeneratorSpot', [21, 1.2, -11]);
  bulb([22, 2.8, -12], '#9be7ff', 0.8);
  // corridor C south, with the electric fence
  floor(21, 23, -32, -16); wallZ(-29, -16, 21); wallZ(-29, -16, 23);
  B.spot('FenceOn', [22, 1.6, -20]); B.spot('FenceOff', [22, -20, -20]);
  B.obj('Electric Fence', [MR('cube', '#4cc9f0', { style: 'glow', opacity: 0.55, pattern: 'grid' }), COL(), scr(fence)], { position: [22, 1.6, -20], scale: [2, 3.2, 0.12] });
  B.light('Fence Glow', [22, 2.6, -19.5], 'point', '#4cc9f0', 0.9, 6);
  // turn east: gate B, the exit corridor
  floor(21, 30, -34, -29); wallX(21, 30, -34); wallX(23, 30, -29); wallZ(-34, -29, 21);
  zone('chase start', [34, 1, -31.5], [1, 2, 5]);
  B.obj('Gate B', [MR('cube', '#868e96', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Door', kind: 'lift', openBy: 'message', message: 'gate b open', slide: 3, seconds: 2, sound: 'creak' }], { position: [29.8, 1.6, -31.5], scale: [0.15, 3.2, 5] });
  floor(30, 64, -34, -29); wallX(30, 64, -34); wallX(30, 64, -29);
  for (let x = 34; x < 62; x += 7) { B.box('EXIT Sign', [x, 2.7, -29.2], [1.4, 0.4, 0.05], '#2dc653', null, { noCol: true, mr: { style: 'glow' } }); bulb([x, 2.8, -31.5], '#9effa8', 0.5); }
  B.spot('HuntSpot', [26, 1.3, -31.5]);
  // the door with three locks
  B.box('Big Door', [63.8, 1.6, -31.5], [0.3, 3.2, 4.4], '#3d2b1f', null, { mr: { pattern: 'planks' } });
  [['#e63946', 2.4], ['#4361ee', 1.6], ['#2dc653', 0.8]].forEach(([c, y]) => B.box('Padlock', [63.6, y, -31.5], [0.15, 0.4, 0.35], c, null, { noCol: true, mr: { style: 'shiny' } }));
  B.light('Door Lamp', [62, 2.9, -31.5], 'point', '#ff6b6b', 1, 7);
  zone('at exit door', [61, 1, -31.5], [1.4, 2, 5]);
  // Mr. Grimsby waits out of sight until the chase
  B.spot('GrabSpot', [59.8, 1.3, -31.5]); B.shot('Shot Exit', [62.5, 1.8, -32.6]);
  const nb = grimsby(B, [40, 1.3, -40], 0, { start: 'Calm', caughtMsg: 'basement caught', speed: 4.6, style: 'lift', shout: 'NOBODY COMES DOWN HERE!' });
  nb.components.push(scr(brain));
  B.box('Hidden Pocket', [40, -0.1, -40], [3, 0.2, 3], FL);
  cutscene(p, 'End of Act 1', [
    { type: 'move', object: 'Neighbour', to: 'GrabSpot', mode: 'teleport' },
    { type: 'camera', move: 'cut', camera: 'Shot Exit', target: 'Big Door', seconds: 0 },
    { type: 'say', speaker: '', text: 'Three locks… it\'s not an exit at all.', seconds: 2 },
    { type: 'sound', name: 'gotcha' }, { type: 'camera', move: 'pan', target: 'Neighbour', seconds: 0.5, ease: 'ease out' },
    { type: 'say', speaker: 'Neighbour', text: 'You should NOT have come down here, kid.', seconds: 2.4 },
    { type: 'sound', name: 'grab' }, { type: 'shake', strength: 0.5, seconds: 0.5 }, { type: 'fade', to: 'black', seconds: 0.4 },
    { type: 'title', small: 'END OF', text: 'ACT 1', seconds: 3 },
    { type: 'scene', name: 'Locked In', transition: 'fade' }
  ]);
  B.obj('Player', [PLAYER({ flashlight: 'toggle' }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.3, 4], scale: [0.7, 0.7, 0.7], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* =====================================================================
 * SCENE 3: LOCKED IN (Act 2)
 * ===================================================================== */
function buildAct2(p, S, common) {
  const s = scene(p, 'Locked In', { sky: 'sunset', fog: true, fogDensity: 0.008, ambient: 0.75, gravity: -18 });
  const B = builder(s);
  const story = S('Act 2 story', A2_STORY), hints = S('Act 2 hints', A2_HINTS), hatch = S('Bolted hatch', A2_HATCH), fridge = S('Fridge', A2_FRIDGE), tap = S('Pool tap', A2_TAP), croc = S('Croc-o-Matic', A2_CROC), poolZ = S('Pool zone', A2_POOLZONE), dig = S('Dirt patch', A2_DIG), model = S('Model house', A2_MODEL), gate = S('Back gate', A2_GATE), brain = S('Grimsby (Act 2)', A2_BRAIN), toby = S('Toby', A2_TOBY), lever = S('Lever', BS_LEVER);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  const item = (name, shape, color, pos, size, msg, desc, x) => B.obj(name.replace(/ /g, ''), [MR(shape, color, { style: 'shiny' }), { type: 'Item', name, icon: (x && x.icon) || '', pickup: 'interact', goes: 'inventory', desc: desc || '', message: msg || '', sound: 'coin', leaveBehind: true }], { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  const box = (pos) => B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [0.9, 0.9, 0.9] });
  B.light('Sun', [0, 60, 0], 'sun', '#ffcf9e', 1.05, 12, { rot: [38, 50, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });
  const Y = -4; // the cells are under the yard
  // ===== the cell =====
  B.room('Cell', -2, 2, -2, 2, Y, 2.8, '#8d99ae', { n: [{ c: 0, w: 1.2, h: 2.2, b: 0 }] }, { floor: '#5c5f66', floorPattern: 'tiles' });
  B.box('Cot', [-1.2, Y + 0.3, -0.5], [1, 0.4, 2], '#6c757d'); B.box('Bucket', [1.4, Y + 0.25, -1.4], [0.4, 0.5, 0.4], '#adb5bd', null, { shape: 'cylinder' });
  B.box('Boarded Window', [0, Y + 2, -1.95], [1, 0.5, 0.05], '#a0774f', null, { noCol: true, mr: { pattern: 'planks' } });
  B.obj('Cell Door', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'interact', lockedText: 'Locked from the outside.', sound: 'creak' }], { position: [0, Y + 1.1, 2], scale: [1.2, 2.2, 0.1] });
  B.obj('Keyhole', [MR('cube', '#212529'), COL(), { type: 'Interactable', prompt: 'Look through the keyhole', range: 2.2 }, scr(common.press, { message: 'keyhole' })], { position: [0.4, Y + 1.1, 1.9], scale: [0.08, 0.12, 0.05] });
  B.light('Cell Bulb', [0, Y + 2.5, 0], 'point', '#ffd08a', 0.7, 6);
  // ===== the corridor and the vent =====
  B.room('Corridor', -7, 6, 2, 5, Y, 2.8, '#8d99ae', { s: [{ c: 0, w: 1.2, h: 2.2, b: 0 }], w: [{ c: 3.5, w: 1, h: 1, b: 0 }] }, { floor: '#5c5f66', floorPattern: 'tiles' });
  B.obj('Vent Grate', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Interactable', prompt: 'Pull off the grate', range: 2 }, scr(common.aside, { message: 'grate off', to: 'Grate Aside' })], { position: [-6.85, Y + 0.5, 3.5], scale: [0.08, 1, 1] });
  B.spot('Grate Aside', [-6.3, Y + 0.1, 4.6]);
  B.light('Vent Red Light', [-6.5, Y + 0.6, 3.5], 'point', '#ff2b3a', 1, 4);
  B.spot('CaughtSpot2', [3, Y + 1.2, 3.5]); B.spot('TobySpot', [0.6, Y + 1.1, 3.2]); B.spot('TobyGone', [5.4, Y + 1.1, 3.5]); B.shot('Shot Keyhole', [0.4, Y + 1.15, 1.6]);
  const tb = B.char('kid', { name: 'Toby', color: TOBY_COLOR, physics: false }, [5.4, Y + 1.1, 3.5], -90); tb.components.push(scr(toby));
  // the vent duct (crawl!)
  B.box('Duct Floor', [-11, Y - 0.05, 3.5], [8, 0.1, 1.1], '#868e96', null, { mr: { style: 'metal' } }); B.box('Duct Top', [-11, Y + 1.05, 3.5], [8, 0.1, 1.1], '#868e96', null, { mr: { style: 'metal' } });
  B.box('Duct Side', [-11, Y + 0.5, 2.95], [8, 1, 0.1], '#868e96', null, { mr: { style: 'metal' } }); B.box('Duct Side', [-11, Y + 0.5, 4.05], [8, 1, 0.1], '#868e96', null, { mr: { style: 'metal' } });
  B.room('Vent Room', -17, -15, 2, 5, Y, 4, '#6c757d', { e: [{ c: 3.5, w: 1, h: 1, b: 0 }] }, { noCeil: true, floor: '#5c5f66' });
  B.obj('Vent Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [-16.7, Y + 2.2, 3.5], scale: [0.15, 4.6, 0.8] });
  // ===== THE YARD =====
  const W = 30, D = 26, WH = 9;
  // ground with a hole above the vent room (inside the shed)
  const G = (x0, x1, z0, z1) => B.box('Ground', [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], [x1 - x0, 1, z1 - z0], '#6a994e', null, { mr: { pattern: 'grass', tiling: 0.1 } });
  G(-80, 80, 5.5, 80); G(-80, 80, -80, -12); G(-80, 7, -12, -4); G(17, 80, -12, -4); G(-80, 80, -4, 1.5); G(-80, -17.5, 1.5, 5.5); G(-14.5, 80, 1.5, 5.5);
  B.box('Ground Cover', [-6, -0.5, 3.5], [17, 1, 4], '#6a994e', null, { mr: { pattern: 'grass', tiling: 0.1 } });
  zone('in yard', [-16, 1, 3.5], [3, 2, 3]);
  // the tall wooden walls with barbed wire
  const wl = (pos, size) => B.box('Yard Wall', pos, size, '#a0412d', null, { mr: { pattern: 'planks', tiling: 0.4 } });
  wl([0, WH / 2, D], [2 * W, WH, 0.5]); wl([0, WH / 2, -D], [2 * W, WH, 0.5]); wl([W, WH / 2, 0], [0.5, WH, 2 * D]);
  wl([-W, WH / 2, 9], [0.5, WH, 34]); wl([-W, WH / 2, -18.5], [0.5, WH, 15]); wl([-W, 6.75, -10], [0.5, 4.5, 2.4]);
  for (const [x, z, w, d] of [[0, D, 2 * W, 0.1], [0, -D, 2 * W, 0.1], [W, 0, 0.1, 2 * D], [-W, 0, 0.1, 2 * D]]) { B.box('Chain Link', [x, WH + 0.75, z], [w || 0.1, 1.5, d || 0.1], '#adb5bd', null, { noCol: true, mr: { pattern: 'grid', style: 'metal', opacity: 0.55 } }); B.box('Barbed Wire', [x, WH + 1.6, z], [w || 0.1, 0.25, d || 0.1], '#495057', null, { noCol: true, mr: { pattern: 'grid', style: 'metal' } }); }
  // the back gate (boarded) in the west wall
  B.obj('BackGate', [MR('cube', '#5d4037', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'none', lockedText: 'Boarded up.', sound: 'creak' }], { position: [-W, 2.25, -10], scale: [0.2, 4.5, 2.4] });
  B.obj('Boards', [MR('cube', '#a0774f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pry off the boards', range: 2.6 }, scr(gate)], { position: [-W + 0.25, 2, -10], scale: [0.15, 3.4, 2.8] });
  B.spot('BoardsDown', [-W + 1.2, 0.1, -8.4]);
  zone('escaped', [-W - 2.5, 1.5, -10], [2, 3, 3]); zone('escaped', [-W - 3, WH, 15], [4, 14, 20]);
  B.box('Outside Ground', [-W - 6, -0.5, -10], [12, 1, 12], '#6a994e');
  // the shed (the vent ladder comes up inside it), with the trampoline on its roof
  B.room('Shed', -19.5, -13, 0.5, 6.5, 0, 3, '#a1887f', { s: [{ c: -16, w: 1.6, h: 2.3, b: 0 }] }, { noFloor: true, wallX: { mr: { pattern: 'planks' } } });
  B.box('Shed Floor', [-18.5, 0.05, 3.5], [2, 0.1, 6], '#7a5230'); B.box('Shed Floor', [-14, 0.05, 3.5], [2, 0.1, 6], '#7a5230'); B.box('Shed Floor', [-16.25, 0.05, 1.25], [2.5, 0.1, 1.5], '#7a5230'); B.box('Shed Floor', [-16.25, 0.05, 5.75], [2.5, 0.1, 1.5], '#7a5230');
  B.box('Shed Roof', [-16.25, 3.1, 3.5], [7, 0.2, 7], '#6d4c41');
  // the trampoline deck, right by the west wall: stack boxes to climb it, bounce, steer OVER the wall
  B.box('Trampoline Deck', [-27.6, 1.5, 15], [3.6, 3, 3.6], '#8d6e63', null, { mr: { pattern: 'planks' } });
  B.obj('Trampoline', [MR('cylinder', '#2b2d42'), COL(), { type: 'Bouncy', power: 22 }], { position: [-27.6, 3.1, 15], scale: [2.8, 0.2, 2.8] });
  B.box('Trampoline Mat', [-27.6, 3.22, 15], [2.5, 0.04, 2.5], '#4361ee', null, { shape: 'cylinder', noCol: true });
  box([-24, 0.5, 18]); box([-22, 0.5, 12]); box([-25, 0.5, 21]); box([4, 0.5, -20]); box([18, 0.5, 18]);
  // the house: tall, stacked, odd
  const HX0 = -10, HX1 = 10, HZ0 = 8, HZ1 = 20;
  B.room('House Ground', HX0, HX1, HZ0, HZ1, 0.1, 3.2, '#4a78b5', { s: [{ c: 0, w: 1.8, h: 2.4, b: 0 }, { c: -6, w: 1.6, h: 1.3, b: 1 }, { c: 6, w: 1.6, h: 1.3, b: 1 }] }, { noCeil: true, wallX: { mr: { pattern: 'planks', tiling: 0.6 } } });
  const slab2 = (x0, x1, z0, z1, y) => B.box('Upstairs Floor', [(x0 + x1) / 2, y - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  slab2(HX0, HX1, 8, 16.6, 3.4); slab2(HX0, 2, 16.6, 20, 3.4); slab2(8, HX1, 16.6, 20, 3.4);
  B.stairsX('House Stairs', 18.3, 0.1, 2, 3.3, 8, 3.2, '#6b4a2f');
  B.obj('Bolted Hatch', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Look at the hatch', range: 3 }, scr(hatch)], { position: [5, 1.9, 18.3], scale: [0.2, 3.6, 3.2], rotation: [0, 0, -32] });
  B.spot('HatchAside', [5, -5, 18.3]);
  B.room('House Upper', HX0, HX1, HZ0, HZ1, 3.4, 3.2, '#e9c46a', { s: [{ c: 6, w: 1.6, h: 2.3, b: 0 }, { c: -5, w: 1.6, h: 1.3, b: 1 }] }, { noFloor: true, wallX: { mr: { pattern: 'planks', tiling: 0.6 } } });
  B.box('Inner Wall', [0, 5, 14], [0.2, 3.2, 12], '#ffe8c2');
  // extra weird stories stacked on top (just to look strange and tall)
  B.box('Tower 1', [-4, 9.5, 14], [8, 6, 8], '#4a78b5', null, { mr: { pattern: 'planks', tiling: 0.6 } });
  B.box('Tower 2', [3, 14.5, 12], [5, 4, 6], '#7b2d3b', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  B.box('Tower Roof', [3, 17.3, 12], [6, 1.6, 7], '#9b2226', null, { shape: 'ramp' });
  B.box('Crooked Room', [-7, 13.5, 18], [4, 3, 4], '#c1121f', null, { rot: [0, 0, 8], mr: { pattern: 'planks', tiling: 0.6 } });
  // the outside: white trim, boarded-up windows, pipes everywhere, an extra ladder, his smashed car
  for (const x of [HX0, HX1]) B.box('House Trim', [x, 3.3, HZ0], [0.35, 6.6, 0.35], '#ffffff', null, { noCol: true });
  B.box('House Trim', [0, 3.35, HZ0 - 0.15], [20.4, 0.22, 0.1], '#ffffff', null, { noCol: true });
  for (const [x, y] of [[-6, 1.65], [-5, 5.05]]) for (const r of [18, -18]) B.box('Boards', [x, y, HZ0 - 0.2], [1.9, 0.22, 0.06], '#a0774f', null, { noCol: true, rot: [0, 0, r], mr: { pattern: 'planks' } });
  for (const [x, z] of [[-10.3, 8.2], [10.3, 8.2], [-10.3, 19.8]]) B.box('Pipe', [x, 7, z], [0.3, 14, 0.3], '#b08968', null, { shape: 'cylinder', noCol: true, mr: { style: 'metal' } });
  B.box('Pipe', [0, 6.9, 7.7], [20.6, 0.3, 0.3], '#b08968', null, { shape: 'cylinder', rot: [0, 0, 90], noCol: true, mr: { style: 'metal' } }); B.box('Pipe', [-8.2, 12.6, 9.8], [0.3, 0.3, 4], '#8d99ae', null, { shape: 'cylinder', rot: [90, 0, 0], noCol: true, mr: { style: 'metal' } });
  for (let i = 0; i < 9; i++) B.box('Old Ladder', [-8.6, 7.2 + i * 0.6, 9.9], [0.9, 0.08, 0.08], '#8a5a3c', null, { noCol: true }); for (const dx of [-0.45, 0.45]) B.box('Old Ladder', [-8.6 + dx, 9.6, 9.9], [0.08, 5.4, 0.08], '#8a5a3c', null, { noCol: true });
  B.box('Smashed Car', [-22, 0.7, -20], [4.2, 1, 2], '#6c757d', null, { rot: [0, 25, 4], mr: { style: 'shiny' } }); B.box('Smashed Car Top', [-22.3, 1.35, -20.1], [2.2, 0.45, 1.7], '#5c636a', null, { rot: [8, 25, -6] });
  B.box('Broken Windscreen', [-21.2, 1.4, -19.6], [0.05, 0.5, 1.5], '#cfe8ff', null, { noCol: true, rot: [0, 25, 30], mr: { opacity: 0.4 } }); B.box('Flat Tyre', [-20.5, 0.2, -18.6], [0.75, 0.25, 0.75], '#222', null, { shape: 'cylinder', rot: [90, 25, 0], noCol: true });
  // the balcony upstairs (yellow lever 2)
  B.box('Balcony', [6, 3.3, 6.8], [3, 0.2, 2.4], '#7a5230');
  B.obj('Yellow Lever 2', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [7, 4.1, 6.2], scale: [0.1, 0.6, 0.1] });
  // kitchen: the fridge with the wrench
  B.box('Fridge', [-8.6, 1.15, 18.8], [1.2, 2.1, 1.2], '#e8e8e8', [{ type: 'Interactable', prompt: 'Open the fridge', range: 2.4 }, scr(fridge)], { mr: { style: 'shiny' } });
  B.obj('FridgeDoor', [MR('cube', '#dee2e6', { style: 'shiny' })], { position: [-8.6, 1.15, 18.15], scale: [1.2, 2.1, 0.08] });
  B.box('Counter', [-5.5, 0.55, 19.3], [4, 1, 1], '#d4c4a8');
  item('Wrench', 'cube', '#adb5bd', [-8.6, -20, 18.8], [0.6, 0.08, 0.15], 'got wrench', 'Opens bolted things', { icon: '🔧' });
  B.spot('WrenchSpot', [-8.6, 1.3, 17.6]);
  // the kids' room (upstairs west) with the model house
  B.box('Kids Bed', [-8, 3.75, 10], [1.6, 0.5, 2.4], '#90e0ef');
  B.box('Model Table', [-3, 3.9, 18], [2.6, 0.1, 1.6], '#8a5a3c');
  B.box('Model House', [-3, 4.45, 18.1], [1.6, 1, 1.1], '#f4a261', [{ type: 'Interactable', prompt: 'Look at the model house', range: 2.4 }, scr(model)], { mr: { pattern: 'bricks' } });
  B.box('Model Roof', [-3, 5.2, 18.1], [1.8, 0.5, 1.2], '#9b2226', null, { shape: 'ramp', noCol: true });
  B.obj('ModelFront', [MR('cube', '#ffd166')], { position: [-3, 4.45, 17.5], scale: [1.6, 1, 0.05] });
  B.spot('ModelFrontOpen', [-3, 3.95, 16.9]);
  // bathroom (upstairs east): the rubber duck, the cabinet with the crowbar
  B.box('Bathtub', [8, 3.75, 10], [1.8, 0.7, 1], '#ffffff', null, { mr: { style: 'shiny' } });
  item('Rubber Duck', 'sphere', '#ffd60a', [8, 4.2, 10], [0.35, 0.3, 0.35], '', 'Squeak!', { icon: '🦆' });
  B.box('Cabinet', [9.6, 4.6, 13], [0.6, 1.4, 1.2], '#e9ecef');
  B.obj('CabinetDoor', [MR('cube', '#ced4da')], { position: [9.25, 4.6, 13], scale: [0.06, 1.4, 1.2] });
  item('Crowbar', 'cube', '#c1121f', [9.6, -20, 13], [0.1, 0.1, 0.9], 'got crowbar', 'Pries boards off', { icon: '🛠' });
  B.spot('CrowbarSpot', [9, 4.5, 13]);
  B.light('House Lamp', [0, 2.9, 14], 'point', '#ffd8a8', 1, 12); B.light('Upper Lamp', [0, 6.2, 12], 'point', '#ffd8a8', 0.9, 12);
  // the pool, the Croc-o-Matic, the tap
  B.box('Pool Edge', [12, 0.1, -8], [12, 0.2, 10], '#ced4da', null, { noCol: true });
  B.box('Pool Floor', [12, -2.5, -8], [10, 0.2, 8], '#48cae4', null, { mr: { pattern: 'tiles' } });
  for (const [x, z, w, d] of [[7, -8, 0.2, 8], [17, -8, 0.2, 8], [12, -12, 10, 0.2], [12, -4, 10, 0.2]]) B.box('Pool Wall', [x, -1.25, z], [w, 2.5, d], '#90e0ef', null, { mr: { pattern: 'tiles' } });
  B.box('Pool Ladder', [7.3, -1.2, -8], [0.3, 2.6, 0.8], '#adb5bd', [{ type: 'Ladder' }], { mr: { style: 'metal' } });
  B.obj('PoolWater', [MR('cube', '#0096c7', { style: 'water', opacity: 0.8 })], { position: [12, -0.3, -8], scale: [9.8, 0.2, 7.8] });
  B.spot('PoolEmpty', [12, -2.6, -8]);
  B.obj('Pool Zone', [COL({ isTrigger: true }), scr(poolZ)], { position: [12, -1.2, -8], scale: [9.6, 2, 7.6] });
  // the hole in the ground for the pool
  B.box('Croc Body', [12, -1.2, -8], [3, 1.4, 1.4], '#2d6a4f', [scr(croc)], { mr: { style: 'shiny' } });
  B.box('Croc Jaw', [13.9, -0.9, -8], [1.6, 0.4, 1.2], '#40916c', null, { noCol: true });
  B.box('Croc Eye', [13, -0.3, -8.4], [0.3, 0.3, 0.3], '#ffd60a', null, { noCol: true, shape: 'sphere', mr: { style: 'glow' } });
  B.box('Croc Eye', [13, -0.3, -7.6], [0.3, 0.3, 0.3], '#ffd60a', null, { noCol: true, shape: 'sphere', mr: { style: 'glow' } });
  item('Shovel', 'cube', '#6c757d', [10, -2.2, -6], [0.15, 0.1, 1.2], 'got shovel', 'Dig, dig, dig', { icon: '🪏' });
  B.spot('PoolSafe', [12, 1, -1.5]);
  B.box('Tap Pipe', [18.4, 0.6, -8], [0.2, 1.2, 0.2], '#adb5bd', [{ type: 'Interactable', prompt: 'Use the tap', range: 2.2 }, scr(tap)], { shape: 'cylinder', mr: { style: 'metal' } });
  B.obj('ValveOnTap', [MR('torus', '#e63946', { style: 'shiny' })], { position: [18.4, -20, -8], scale: [0.4, 0.4, 0.4] }); B.spot('TapSpot', [18.4, 1.25, -8]);
  for (let i = 0; i < 3; i++) B.box('Pipe', [22 + i * 0.4, 1.4, -8 + i * 3], [0.3, 0.3, 12], '#b08968', null, { shape: 'cylinder', rot: [90, 0, 0], noCol: true, mr: { style: 'metal' } });
  item('Valve', 'torus', '#e63946', [22.4, 3.2, -5], [0.4, 0.4, 0.4], '', 'Fits a tap', { icon: '⭕' });
  B.spot('ValveDrop', [20.5, 0.4, -6]);
  // yellow levers 1 (pump shed) and 3 (behind the house)
  B.box('Pump Shed', [24, 1.5, -20], [4, 3, 4], '#adb5bd', null, { mr: { style: 'metal' } });
  B.obj('Yellow Lever 1', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [21.9, 1.3, -20], scale: [0.1, 0.6, 0.1] });
  B.obj('Yellow Lever 3', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [-27, 1.3, 23.5], scale: [0.1, 0.6, 0.1] });
  B.box('Lever Post', [-27, 0.6, 23.8], [0.3, 1.2, 0.3], '#495057');
  // the dirt patch with the buried box
  B.box('Dirt Patch', [-25, 0.03, -4], [2.4, 0.06, 2], '#7f5539', [{ type: 'Interactable', prompt: 'Look at the dirt', range: 2.4 }, scr(dig)], { col: { isTrigger: true } });
  B.obj('TinyBox', [MR('cube', '#4a3020')], { position: [-25, -1, -4], scale: [0.6, 0.3, 0.35] }); B.spot('TinyBoxUp', [-25, 0.3, -4]);
  item('Model House Key', 'cylinder', '#ffd166', [-25, -1, -3.5], [0.08, 0.15, 0.08], 'got model key', 'A tiny key', { icon: '🗝', rot: [0, 0, 90] });
  B.spot('TinyKeyUp', [-25, 0.55, -4]);
  for (const pos of [[-22, 0, 16], [22, 0, 20], [-24, 0, -20], [26, 0, 6]]) B.tree(pos, 5);
  // Mr. Grimsby walks the yard
  B.spot('YardHome', [0, 1.3, 4]);
  B.obj('YardRoute', [{ type: 'Path', points: [[0, 0.4, 4], [12, 0.4, 0], [20, 0.4, -14], [8, 0.4, -18], [-8, 0.4, -14], [-20, 0.4, -6], [-12, 0.4, 4], [0, 0.4, 14]], smooth: false, closed: true, show: false }]);
  const nb = grimsby(B, [0, 1.3, 4], 0, { route: 'YardRoute', caughtMsg: 'yard caught', floors: true });
  nb.components.push(scr(brain));
  // the street outside (for the ending)
  const X = 200;
  B.box('Escape Street', [X, 0, 0], [80, 0.2, 10], '#4a4c57'); B.box('Escape Grass', [X, -0.1, 12], [80, 0.2, 20], '#6fbf4a'); B.box('Escape Grass', [X, -0.1, -14], [80, 0.2, 18], '#6fbf4a');
  B.box('Your House', [X + 14, 2.6, 14], [10, 5.2, 8], '#4fc3d9', null, { mr: { pattern: 'planks', tiling: 0.6 } }); B.box('Your Roof', [X + 14, 6.4, 14], [10.6, 2.4, 8.6], '#c0392b', null, { shape: 'pyramid', mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Your Door', [X + 14, 1.15, 9.95], [1.4, 2.3, 0.1], '#ffffff');
  B.box('The Tall House', [X - 10, 9, -16], [14, 18, 10], '#e76f51', null, { mr: { pattern: 'bricks', tiling: 0.4 } });
  B.box('His Window', [X - 6, 6, -10.9], [2, 1.6, 0.1], '#9fd8ff', null, { mr: { opacity: 0.5 } });
  B.spot('RunStart', [X - 10, 1.3, -7]); B.spot('RunMid', [X + 4, 1.3, 2]); B.spot('RunPorch', [X + 14, 1.3, 9]); B.spot('NbChase1', [X - 12, 1.3, -7]); B.spot('NbChase2', [X + 2, 1.3, 1]); B.spot('NbStare', [X + 10, 1.3, 4]);
  B.shot('Shot Street', [X - 2, 4, 8]); B.shot('Shot Porch', [X + 15, 1.8, 7]); B.shot('Shot Toby Window', [X - 3, 4, -6]);
  B.char('kid', { name: 'Toby Window', color: TOBY_COLOR, physics: false }, [X - 6, 5.6, -11.3], 0);
  cutscene(p, 'Toby', [
    { type: 'camera', move: 'cut', camera: 'Shot Keyhole', target: 'TobySpot', seconds: 0 },
    { type: 'sound', name: 'step' }, { type: 'move', object: 'Toby', to: 'TobySpot', mode: 'glide', seconds: 1.4 },
    { type: 'say', speaker: 'Toby', text: 'Shh! I\'m Toby. I\'m the one you heard behind the red lock.', seconds: 2.6 },
    { type: 'say', speaker: 'Toby', text: 'Dad\'s not a bad man… he\'s just scared. Scared of losing me. But you can\'t stay here.', seconds: 3.2 },
    { type: 'sound', name: 'unlock' }, { type: 'say', speaker: 'Toby', text: 'There. The vent with the red light goes up to the yard. GO!', seconds: 2.6 },
    { type: 'move', object: 'Toby', to: 'TobyGone', mode: 'glide', seconds: 1 }, { type: 'hide', object: 'Toby' },
    { type: 'message', text: 'cell unlocked' }, { type: 'camera', move: 'player', seconds: 0.6 }
  ]);
  cutscene(p, 'Run Home', [
    { type: 'fade', to: 'black', seconds: 0.4 }, { type: 'music', name: 'chase' },
    { type: 'move', object: 'Player', to: 'RunStart', mode: 'teleport' }, { type: 'move', object: 'Neighbour', to: 'NbChase1', mode: 'teleport' },
    { type: 'camera', move: 'cut', camera: 'Shot Street', target: 'RunStart', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.5 },
    { type: 'say', speaker: 'Neighbour', text: 'COME BACK HERE!', seconds: 1.2, together: true },
    { type: 'move', object: 'Player', to: 'RunMid', mode: 'glide', seconds: 2, together: true }, { type: 'move', object: 'Neighbour', to: 'NbChase2', mode: 'glide', seconds: 2.1 },
    { type: 'camera', move: 'cut', camera: 'Shot Toby Window', target: 'Toby Window', seconds: 0 }, { type: 'sound', name: 'glassbreak' }, { type: 'shake', strength: 0.3, seconds: 0.4 },
    { type: 'say', speaker: 'Toby Window', text: 'DAD! Over here! Look, I broke the window!', seconds: 2 },
    { type: 'rotate', object: 'Neighbour', faceTo: 'Toby Window', seconds: 0.5 },
    { type: 'camera', move: 'cut', camera: 'Shot Porch', target: 'RunPorch', seconds: 0 },
    { type: 'move', object: 'Player', to: 'RunPorch', mode: 'glide', seconds: 1.4 }, { type: 'sound', name: 'slam' },
    { type: 'move', object: 'Neighbour', to: 'NbStare', mode: 'glide', seconds: 1.2 }, { type: 'rotate', object: 'Neighbour', faceTo: 'Shot Porch', seconds: 0.4 },
    { type: 'say', speaker: '', text: 'You slam the door. Through the glass, Mr. Grimsby just… stands there. Watching.', seconds: 3.4 },
    { type: 'fade', to: 'black', seconds: 1 }, { type: 'title', small: 'END OF', text: 'ACT 2', seconds: 3 },
    { type: 'scene', name: 'Years Later', transition: 'fade' }
  ]);
  // the cell door unlocks when Toby leaves
  B.obj('Cell Unlock', [{ type: 'Script', script: S('Cell door', `when message "cell unlocked"\n    open CellDoor\nend\n`).id, vars: {} }]);
  s.objects.find(o => o.name === 'Cell Door').name = 'CellDoor';
  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0.5, Y + 1.2, 0], scale: [0.7, 0.7, 0.7], rotation: [0, 0, 0] }).tag = 'Player';
  return s;
}

/* =====================================================================
 * SCENE 4: YEARS LATER (start of Act 3)
 * ===================================================================== */
function buildAct3Intro(p, S, common) {
  const s = scene(p, 'Years Later', { sky: 'sunset', fog: true, fogDensity: 0.012, fogColor: '#6d597a', ambient: 0.6, gravity: -18 });
  const B = builder(s);
  const story = S('Act 3 story', A3_STORY), phone = S('Phone', A3_PHONE), suit = S('Suitcase', A3_SUITCASE), couch = S('Couch', A3_COUCH);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  B.light('Sun', [0, 60, 0], 'sun', '#ffb38a', 0.8, 12, { rot: [20, 60, 0] });
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 5, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  // ===== the city apartment (high up) =====
  const AY = 30;
  B.room('Apartment', -4, 4, -3, 3, AY, 2.8, '#cdb4db', { s: [{ c: 0, w: 2.4, h: 1.4, b: 0.9 }], n: [{ c: 2.5, w: 1.2, h: 2.2, b: 0 }] }, { floor: '#a68a64' });
  B.box('City Window Glass', [0, AY + 1.6, -3], [2.4, 1.4, 0.05], '#9fd8ff', null, { mr: { opacity: 0.3 } });
  for (let i = 0; i < 14; i++) { const h = 10 + (i * 7) % 18; B.box('City Tower', [-28 + i * 4.5, AY - 15 + h / 2, -24 - (i % 3) * 6], [3.5, h, 3.5], '#2b2d42', null, { noCol: true, mr: { pattern: 'grid', style: 'glow', tiling: 0.4 } }); }
  B.box('Bed', [-2.6, AY + 0.35, 1.5], [1.4, 0.5, 2.2], '#6d6875'); B.box('Desk', [2.8, AY + 0.75, -1.8], [1.6, 0.1, 0.8], '#8a5a3c');
  B.box('Moving Boxes', [3.2, AY + 0.4, 1.8], [1, 0.8, 1], '#c79a5a', null, { mr: { pattern: 'planks' } });
  B.obj('Suitcase', [MR('cube', '#9d0208', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pack your things', range: 2.4 }, scr(suit)], { position: [-1.2, AY + 0.35, 2.3], scale: [0.8, 0.6, 0.3] });
  B.obj('Letter', [MR('cube', '#ffffff'), COL(), { type: 'Popup', title: '⚠ NOTICE TO VACATE', text: 'Dear tenant: the building is being sold. You must leave your apartment within 7 days. We are sorry for the trouble. — The Landlord', style: 'paper', prompt: 'Read' }, scr(S('Letter', `when message "Popup closed"\n    broadcast "read letter"\nend\nwhen interact\n    broadcast "read letter"\nend\n`))], { position: [2.5, AY + 0.04, 3.6], scale: [0.35, 0.02, 0.25] });
  B.spot('LetterIn', [2.5, AY + 0.04, 2.3]); B.shot('Shot Door', [0, AY + 1.6, -1]);
  B.light('Apartment Lamp', [0, AY + 2.5, 0], 'point', '#ffe8c2', 0.9, 8);
  B.box('Apartment Base', [0, AY - 0.5, 0], [12, 0.6, 10], '#3d405b', null, { noCol: true });
  // ===== Maple Street, years later =====
  const X = 120;
  B.box('Old Ground', [X, -0.5, 0], [140, 1, 140], '#7a8b5a', null, { mr: { pattern: 'grass', tiling: 0.08 } });
  B.box('Old Street', [X, 0.02, 0], [140, 0.05, 10], '#3d3f46');
  for (let x = X - 60; x <= X + 60; x += 20) { B.box('Old Lamp', [x, 2.2, 8.3], [0.15, 4.4, 0.15], '#3a3a3a', null, { shape: 'cylinder' }); }
  B.box('Old Car', [X + 6, 0.8, 4], [4, 1.1, 1.9], '#6c757d'); B.box('Car Top', [X + 5.7, 1.6, 4], [2.2, 0.6, 1.7], '#6c757d');
  // your old house (faded turquoise)
  B.room('Old House', X - 5, X + 5, 12, 22, 0.1, 3, '#7fb5b0', { s: [{ c: X, w: 1.6, h: 2.3, b: 0 }, { c: X + 3, w: 1.6, h: 1.1, b: 1 }] }, { floor: '#a89070' });
  // the same cyan house with the red roof… just old now: faded, boarded, the fence falling down
  B.box('Old Upstairs', [X, 4.4, 17], [9.2, 2.8, 10], '#7fb5b0', null, { mr: { pattern: 'planks', tiling: 0.6 } });
  B.box('Old Roof', [X, 7.2, 17], [10.2, 2.8, 10.9], '#8e4a43', null, { shape: 'pyramid', mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Broken Antenna', [X + 0.6, 9, 17], [0.06, 1.4, 0.06], '#868e96', null, { noCol: true, rot: [0, 0, 35] });
  B.box('Old Roof Ledge', [X, 3.15, 17], [11.2, 0.15, 11.2], '#8e4a43', null, { noCol: true });
  for (const r of [20, -20]) B.box('Boards', [X + 3, 1.65, 11.8], [1.9, 0.2, 0.06], '#7d6b57', null, { noCol: true, rot: [0, 0, r], mr: { pattern: 'planks' } });
  for (const [x, r] of [[X - 7, 30], [X - 4, -55], [X + 5, 70], [X + 7.5, 20]]) B.box('Fallen Fence', [x, 0.15, 10.2], [2.5, 0.12, 0.9], '#cfc8b8', null, { noCol: true, rot: [0, r, 0], mr: { pattern: 'planks', tiling: 2 } });
  B.box('Overgrown Grass', [X, 0.2, 9.5], [14, 0.4, 2], '#4f772d', null, { noCol: true, mr: { pattern: 'grass' } });
  B.box('Rusty Mailbox', [X - 2.4, 1.1, 9.4], [0.35, 0.35, 0.6], '#7f5539', null, { rot: [0, 0, 15] });
  zone('home again', [X, 1, 13.5], [2, 2, 2]);
  B.obj('Old Couch', [MR('cube', '#6b8f71'), COL(), { type: 'Interactable', prompt: 'Lie down', range: 2.6 }, scr(couch)], { position: [X - 3, 0.55, 20.5], scale: [3, 0.8, 1] });
  B.obj('Old Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'An old photo', text: 'You, age 13, holding a red ball, in front of this house. Across the street, small in the corner, a boy in a cap is waving from a window.', style: 'paper', prompt: 'Look' }], { position: [X - 4.75, 1.6, 17], scale: [0.05, 0.4, 0.55] });
  B.obj('Phone', [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Answer the phone', range: 2.2 }, scr(phone)], { position: [X + 3.5, 0.95, 20.8], scale: [0.4, 0.15, 0.25] });
  B.box('Phone Table', [X + 3.5, 0.45, 20.8], [0.8, 0.9, 0.6], '#8a5a3c');
  B.light('Old Lamp', [X, 2.6, 17], 'point', '#ffd08a', 0.8, 9);
  B.spot('HomeSpot', [X + 1, 1.3, 9]);
  // the burnt ruin across the street
  const R = '#2b2522';
  B.box('Ruin Wall', [X - 7, 2, -14], [0.4, 4, 14], R); B.box('Ruin Wall', [X + 7, 1.2, -16], [0.4, 2.4, 10], R); B.box('Ruin Wall', [X - 2, 3, -24], [10, 6, 0.4], R);
  B.box('Ruin Wall', [X + 3, 1, -9.5], [6, 2, 0.4], R); B.box('Burnt Beam', [X, 2.5, -15], [10, 0.4, 0.4], '#1b1715', null, { rot: [0, 30, 20] });
  B.box('Ashes', [X, 0.05, -16], [14, 0.1, 14], '#3a3330', null, { noCol: true });
  B.box('Burnt Stairs', [X - 3, 1.5, -19], [2, 0.2, 5], '#1b1715', null, { rot: [-35, 0, 0] });
  B.box('Red Padlock', [X - 6.7, 1.2, -12], [0.12, 0.3, 0.25], '#9d0208', null, { noCol: true, mr: { style: 'shiny' } });
  zone('at ruin', [X, 1, -11], [10, 2, 3]);
  const gl = gloom(B, [X, -20, -30], 0); gl.name = 'Gloom';
  B.spot('GloomRuin', [X - 1, 1.6, -18]); B.spot('GloomHidden', [X, -20, -30]); B.spot('GloomStreet', [X - 1, 1.6, -6]);
  B.shot('Shot Window Out', [X + 1, 1.7, 12.6]);
  // cutscenes
  cutscene(p, 'Knock Knock', [
    { type: 'sound', name: 'thud' }, { type: 'wait', seconds: 0.25 }, { type: 'sound', name: 'thud' }, { type: 'wait', seconds: 0.25 }, { type: 'sound', name: 'thud' },
    { type: 'camera', move: 'cut', camera: 'Shot Door', target: 'LetterIn', seconds: 0 },
    { type: 'move', object: 'Letter', to: 'LetterIn', mode: 'glide', seconds: 1.4 },
    { type: 'say', speaker: '', text: 'Footsteps hurry away down the hall.', seconds: 2 },
    { type: 'camera', move: 'player', seconds: 0.6 }
  ], { skippable: true });
  cutscene(p, 'Going Home', [
    { type: 'fade', to: 'black', seconds: 1 }, { type: 'music', name: 'lullaby' },
    { type: 'title', small: 'A LONG DRIVE LATER', text: 'Maple Street', seconds: 3 },
    { type: 'move', object: 'Player', to: 'HomeSpot', mode: 'teleport' }, { type: 'camera', move: 'player', seconds: 0 },
    { type: 'fade', to: 'clear', seconds: 1.2 },
    { type: 'say', speaker: '', text: 'Home. Everything is smaller than you remember… and across the street, the big strange house is gone.', seconds: 3.6 }
  ]);
  cutscene(p, 'The Call', [
    { type: 'say', speaker: '', text: '…Hello?', seconds: 1.4 }, { type: 'sound', name: 'static' },
    { type: 'say', speaker: '', text: '(only static… and something breathing)', seconds: 2.2 },
    { type: 'move', object: 'Gloom', to: 'GloomStreet', mode: 'teleport' },
    { type: 'camera', move: 'cut', camera: 'Shot Window Out', target: 'Gloom', seconds: 0 }, { type: 'sound', name: 'ghost' }, { type: 'shake', strength: 0.1, seconds: 1 },
    { type: 'wait', seconds: 1.6 }, { type: 'fade', to: 'black', seconds: 0.3 }, { type: 'move', object: 'Gloom', to: 'GloomHidden', mode: 'teleport' },
    { type: 'camera', move: 'player', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.6 },
    { type: 'say', speaker: '', text: 'Nothing there. You\'re just tired from the drive. That\'s all.', seconds: 2.6 }
  ]);
  cutscene(p, 'Dreaming', [
    { type: 'fade', to: 'black', seconds: 1.5 }, { type: 'music', name: 'mystery' },
    { type: 'title', small: 'YOU FALL ASLEEP…', text: 'and the house comes back.', seconds: 3.2 },
    { type: 'scene', name: 'The Dream House', transition: 'fade' }
  ]);
  B.obj('Player', [PLAYER({ walkSpeed: 4.4 }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [-1.5, AY + 1.3, 0], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* ---------------- ACT 3: THE DREAM HOUSE ---------------- */
const DH_STORY = `# 📜 THE DREAM HOUSE: Mr. Grimsby's house, the way you remember it… only HUGE.
# Three Nightmare doors give you new powers. The crowbar and a keycard open the basement.
global dreamSpawn = ""
global martDone = no
global pantryDone = no
global classDone = no
global boardsOff = no
global cardIn = no
global plantsGrown = no
global plantsShrunk = no
global magnetOff = no
global freezerOff = no
global iceMelted = no
global waterFrozen = no
global gardenLevers = 0
global toys = 0

function objective(text)
    Objective.text = "🎯 " + text
end

function tick(done)
    if done
        return "✅"
    end
    return "⬜"
end

function goal()
    if not hasGlide
        objective("Explore! Something useful is on top of the TALL WARDROBE in the upstairs west room")
    else
        objective("Nightmare doors: " + tick(martDone) + " 🔵 Mart  " + tick(pantryDone) + " 🔴 Pantry  " + tick(classDone) + " 🟢 Classroom  ·  then the BASEMENT")
    end
end

when start
    playMusic "mystery", 0.3
    if dreamSpawn != ""
        Player.goTo find(dreamSpawn).position
        dreamSpawn = ""
    else
        title "THE DREAM HOUSE", 3.2, "Everything is bigger in here…"
        wait 3.4
        showMessage "It's his house… but HUGE. Explore! (H for hints)", 4
    end
    goal()
end

when message "got umbrella"
    hasGlide = yes
    unlockAbility "glide"
    showMessage "🌂 An umbrella! Jump off something high and HOLD SPACE to glide.", 5
    goal()
end
when message "lever target"
    playSound "switch"
    RedCompartment.glideTo RedCompartmentOpen.position, 1
    showMessage "KLONK! A little door opens in the wall: the RED KEY!", 4
end
when message "got red key"
    showMessage "🔴 The red door is on the little tower outside. Glide there from the ROOF!", 4
end
when message "got green key"
    showMessage "🟢 The green door is in the big hall, next to the stairs.", 4
end
when message "toy on"
    toys = toys + 1
    if toys >= 3
        broadcast "toys done"
    end
end
when message "toy off"
    toys = toys - 1
end
when message "toys done"
    playSound "magic"
    Cage.glideTo CageUp.position, 1.5
    showMessage "Everything is where the painting shows it. The cage opens!", 4
end
when message "freezer off"
    if not freezerOff
        freezerOff = yes
        showMessage "🔌 The generator goes quiet. Somewhere downstairs, the freezer stops humming…", 4
        wait 12
        iceMelted = yes
        IceBlock.growTo 0.05, 2
        wait 2
        Keycard.goTo KeycardSpot.position
        showMessage "💧 The ice in the freezer melted! There's a KEYCARD in the kitchen.", 4
    end
end
when message "magnet off"
    magnetOff = yes
    playSound "boom"
    shake 0.3, 0.6
    showMessage "The giant magnet shuts down! Everything stuck to it falls off… including a GREEN KEY.", 5
    StuckKey.hide
    GreenKey.glideTo GreenKeyDrop.position, 1
    for name in ["Stuck Pan", "Stuck Kettle", "Stuck Radio", "Stuck Bin"]
        find(name).glideTo find(name).position - (0, 7.5, 0), 1
    end
end
when message "basement check"
    if boardsOff and cardIn
        playSound "unlock"
        open BasementDoor
        showMessage "The basement door opens. Cold air rushes up the stairs…", 4
        objective("Go down into the basement")
    end
end
when message "to basement"
    loadScene "Dream Basement"
end
`;
const DH_HINTS = `when key pressed "h"
    if not hasGlide
        showMessage "Hint: upstairs west room: climb the drawers, then the lamp, then the wardrobe.", 5
    elif not martDone
        showMessage "Hint: the BLUE door (big hall, by the front door) is open. Go in!", 4
    elif not has("Red Key") and not pantryDone
        showMessage "Hint: the red key is behind a little door upstairs (west room). Throw a box at the RED TARGET above it.", 5
    elif not pantryDone
        showMessage "Hint: ride the train (control panel in the hall) up to the ROOF, then glide to the red door on the tower.", 5
    elif not classDone and not magnetOff
        showMessage "Hint: green key: stuck to the giant magnet (hall, north). The magnet's cables are on the ROOF, under the tomato plants. Shrink them with the RED phonograph (flood room upstairs).", 7
    elif not classDone
        showMessage "Hint: the green door is in the hall next to the stairs.", 4
    elif not iceMelted
        showMessage "Hint: KEYCARD: it's frozen in the freezer. Turn off the generator in the kids' bedroom (put the toys where the painting shows).", 6
    else
        showMessage "Hint: the basement door is in the hall's front wall, right of the front door: crowbar for the boards, keycard for the reader.", 5
    end
end
`;
const DH_DOOR = `# 🚪 A Nightmare door: goes into one of the Nightmare rooms. which = mart / pantry / class
which = "mart"
need = ""
scene = "Nightmare Mart"
spawn = "MartReturn"
when interact
    if (which == "mart" and martDone) or (which == "pantry" and pantryDone) or (which == "class" and classDone)
        say "You already faced this nightmare.", 2
        return
    end
    if need != "" and not has(need)
        say "Locked. It needs the " + need + ".", 2.5
        return
    end
    dreamSpawn = spawn
    playSound "creak"
    fadeOut 0.6
    wait 0.7
    loadScene scene
end
`;
const DH_CROWBAR = `# 🔥 The crowbar: too hot to touch… until you've faced two Nightmares.
when interact
    n = 0
    if martDone
        n = n + 1
    end
    if pantryDone
        n = n + 1
    end
    if classDone
        n = n + 1
    end
    if n >= 2
        give "Crowbar"
        keepItem "Crowbar", no
        playSound "coin"
        showMessage "The crowbar finally cooled down. Got it!", 3
        hide
    else
        playSound "hurt"
        say "OUCH! It's glowing hot. Maybe later…", 2.5
    end
end
`;
const DH_PHONO = `# 🎵 A phonograph. kind = grow (the green one) or shrink (the red one)
kind = "grow"
played = no
when interact
    if played
        say "♪ ♫ ♪", 1.5
        return
    end
    played = yes
    playMusic "lullaby", 0.4
    spin 90
    if kind == "grow"
        plantsGrown = yes
        showMessage "🍅 The tomato plants are GROWING! They block the pitching machines.", 4
        for name in ["Tomato Plant 1", "Tomato Plant 2"]
            find(name).growTo (2.4, 6, 2.4), 3
        end
    else
        plantsShrunk = yes
        showMessage "🍅 Far above, the tomato plants on the roof SHRINK away…", 4
        for name in ["Roof Plant 1", "Roof Plant 2", "Roof Plant 3"]
            find(name).growTo 0.3, 3
        end
    end
end
`;
const DH_GLEVER = `# The garden levers: the pitching machines keep knocking them back with apples… unless the plants block them.
pulled = no
when interact
    if pulled
        return
    end
    playSound "switch"
    turn 0, 0, -60
    if not plantsGrown
        wait 0.8
        playSound "punch"
        showMessage "🍎 THWACK! An apple from the pitching machine knocks the lever back up!", 3
        turn 0, 0, 60
    else
        pulled = yes
        gardenLevers = gardenLevers + 1
        if gardenLevers >= 2
            open GlobeGate
            showMessage "The gate in the garden opens. A shiny GLOBE inside!", 4
        else
            showMessage "One lever down, one to go.", 2
        end
    end
end
`;
const DH_PITCH = `# ⚾ A pitching machine: fires apples at the levers… until a tomato plant is in the way.
every 2.5 seconds
    if not plantsGrown
        playSound "pew", 0.4
    end
end
`;
const DH_FRIDGE = `# 🧊 The giant fridge. Put the globe in to freeze it.
when interact
    if has("Globe")
        take "Globe"
        give "Frozen Globe"
        playSound "magic"
        showMessage "❄️ You leave the globe in the freezer for a moment… it comes out FROZEN SOLID.", 4
    elif has("Frozen Globe")
        say "It's already frozen.", 2
    else
        say "A giant fridge. Freezing cold. The freezer has a block of ice with something inside…", 3
    end
end
`;
const DH_HOLDER = `# The globe holder by the flood room.
done = no
when interact
    if done
        return
    end
    if has("Frozen Globe")
        done = yes
        take "Frozen Globe"
        waterFrozen = yes
        playSound "magic"
        FloodWater.goTo FloodGone.position
        FloodIce.goTo FloodIceSpot.position
        showMessage "❄️ The frozen globe makes the WHOLE flood freeze into ice! Walk across.", 4
    else
        say "A holder shaped like a little globe. The water is far too deep and cold to cross…", 3
    end
end
`;
const DH_WATER = `# The deep, icy flood water: you can't swim in it.
when touch "Player"
    if not waterFrozen
        playSound "splash"
        showMessage "Brrr! Too deep and cold. Freeze it somehow…", 3
        Player.goTo FloodDoorSpot.position
    end
end
`;
const DH_HATCH = `# The roof hatch: the giant magnet's cables run through here.
done = no
when interact
    if done
        return
    end
    if plantsShrunk
        done = yes
        playSound "sparks"
        broadcast "magnet off"
    else
        say "The tomato plants are in the way.", 2
    end
end
`;
const DH_GEN = `# The generator in the cage: it powers the freezer.
when interact
    broadcast "freezer off"
    turn 0, 0, 90
end
`;
const DH_BOARDS = `# The boards on the basement door.
when interact
    if boardsOff
        return
    end
    if has("Crowbar")
        boardsOff = yes
        playSound "slam"
        glideTo BoardsGone.position, 0.5
        showMessage "CRACK! The boards are off. Now the card reader…", 3
        broadcast "basement check"
    else
        say "Nailed shut. You need a crowbar.", 2
    end
end
`;
const DH_READER = `# The card reader on the basement door.
when interact
    if cardIn
        return
    end
    if has("Keycard")
        cardIn = yes
        playSound "beep"
        ReaderLight.color = "#2dc653"
        showMessage "BEEP! Access granted.", 2
        broadcast "basement check"
    else
        playSound "buzz"
        say "ACCESS DENIED. Insert keycard.", 2
    end
end
`;
const DH_TRAIN = `# 🚂 The train: press E on the control panel to ride.
to = "roof"
when interact
    if to == "roof"
        playCutscene "Train Up"
    else
        playCutscene "Train Down"
    end
end
`;
const DH_UMBRELLA = `when interact
    broadcast "got umbrella"
    playSound "powerup"
    hide
end
`;

/* =====================================================================
 * SCENE 5: THE DREAM HOUSE (Act 3)
 * ===================================================================== */
function buildDream(p, S, common) {
  const s = scene(p, 'The Dream House', { sky: 'night', fog: true, fogDensity: 0.008, fogColor: '#2b2140', ambient: 0.7, gravity: -18 });
  const B = builder(s);
  const story = S('Dream story', DH_STORY), hints = S('Dream hints', DH_HINTS), door = S('Nightmare door', DH_DOOR), crow = S('Hot crowbar', DH_CROWBAR), phono = S('Phonograph', DH_PHONO), glever = S('Garden lever', DH_GLEVER), pitch = S('Pitching machine', DH_PITCH), fridge = S('Giant fridge', DH_FRIDGE), holder = S('Globe holder', DH_HOLDER), water = S('Flood water', DH_WATER), hatch = S('Roof hatch', DH_HATCH), gen = S('Freezer generator', DH_GEN), boards = S('Basement boards', DH_BOARDS), reader = S('Card reader', DH_READER), train = S('Train control', DH_TRAIN), umb = S('Umbrella', DH_UMBRELLA);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: false })], { position: pos, scale: size });
  const item = (objName, name, shape, color, pos, size, msg, icon, x) => B.obj(objName, [MR(shape, color, { style: 'shiny' }), { type: 'Item', name, icon: icon || '', pickup: 'interact', goes: 'inventory', desc: '', message: msg || '', sound: 'coin', leaveBehind: !(x && x.keep) }], { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  const box = (pos, sz) => B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 14, hold: 1.8, noisy: true }], { position: pos, scale: [sz || 1, sz || 1, sz || 1] });
  const WP = '#5a3d7a', WP2 = '#7b4fa0';
  B.light('Moon', [0, 80, 0], 'sun', '#b8a7ff', 0.55, 12, { rot: [55, 30, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#e0d4ff' });
  B.box('Dream Ground', [0, -0.5, 30], [220, 1, 220], '#3d3354', null, { mr: { pattern: 'grass', tiling: 0.05 } });
  // ===== THE BIG HALL =====
  const HH = 24;
  B.box('Hall Floor', [0, 0.05, 0], [40, 0.1, 40], '#8a5a3c', null, { mr: { pattern: 'planks', tiling: 0.15 } });
  B.wall('Hall Wall', 'x', -20, 20, 20, 0, HH, 0.6, WP, [{ c: 0, w: 3.4, h: 5, b: 0 }, { c: -12, w: 2.4, h: 3.6, b: 0 }, { c: 10, w: 2.2, h: 3.2, b: 0 }], { mr: { pattern: 'stripes', tiling: 0.2 } });
  B.wall('Hall Wall', 'x', -20, 20, -20, 0, HH, 0.6, WP, [{ c: -12, w: 3, h: 4, b: 10 }, { c: 12, w: 3, h: 4, b: 10 }], { mr: { pattern: 'stripes', tiling: 0.2 } });
  B.wall('Hall Wall', 'z', -20, 20, -20, 0, HH, 0.6, WP2, [{ c: 4, w: 3, h: 4.4, b: 0 }, { c: -16, w: 3, h: 4, b: 10 }], { mr: { pattern: 'stripes', tiling: 0.2 } });
  B.wall('Hall Wall', 'z', -20, 20, 20, 0, HH, 0.6, WP2, [{ c: 2, w: 3, h: 4.4, b: 0 }, { c: 16, w: 2.4, h: 3.6, b: 0 }], { mr: { pattern: 'stripes', tiling: 0.2 } });
  B.box('Hall Ceiling', [0, HH + 0.1, 0], [41, 0.2, 41], '#3c2a52');
  // the balcony upstairs and the giant stairs
  B.box('Balcony', [0, 9.9, -16], [40, 0.4, 8], '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.3 } });
  B.box('Balcony Rail', [-3, 10.7, -11.9], [34, 1.2, 0.2], '#3e2723');
  B.stairs('Giant Stairs', 15.5, 0.1, 16, 10.1, -11.6, 4.4, '#6b4a2f');
  B.box('Stairs Rail', [17.8, 6, 2], [0.2, 1.2, 28], '#3e2723', null, { noCol: true, rot: [-20, 0, 0] });
  // oversized furniture (to look at, and to climb)
  B.box('Giant Rug', [-2, 0.12, 6], [18, 0.04, 12], '#9d0208', null, { noCol: true, mr: { pattern: 'dots', tiling: 0.3 } });
  B.box('Giant Armchair Seat', [-12, 2, 8], [6, 4, 6], '#2a9d8f'); B.box('Giant Armchair Back', [-12, 6, 10.5], [6, 8, 1.2], '#2a9d8f');
  B.box('Giant Lamp Pole', [-17, 7, 0], [0.6, 14, 0.6], '#adb5bd', null, { shape: 'cylinder' }); B.box('Giant Lampshade', [-17, 14.5, 0], [4, 3, 4], '#ffd166', null, { shape: 'cone', noCol: true, mr: { style: 'glow' } });
  B.light('Hall Light', [-17, 13, 0], 'point', '#ffd8a8', 1.2, 30); B.light('Hall Light 2', [6, 18, 4], 'point', '#c8b6ff', 1, 34);
  B.box('Giant Books', [8, 1.5, 14], [6, 3, 4], '#e76f51', null, { mr: { pattern: 'stripes' } }); B.box('Giant Book', [8, 3.6, 14], [5, 1.2, 3.5], '#264653');
  B.box('Giant Clock', [0, 8, 19.4], [4, 6, 0.6], '#6d4c41'); B.box('Clock Face', [0, 8.6, 19.05], [3, 3, 0.1], '#fefae0', null, { noCol: true, shape: 'cylinder', rot: [90, 0, 0] });
  for (const [x, y, c] of [[-8, 14, '#ff006e'], [10, 15, '#3a86ff']]) B.box('Crooked Painting', [x, y, -19.6], [5, 4, 0.2], c, null, { noCol: true, rot: [0, 0, x > 0 ? 8 : -6], mr: { pattern: 'stripes' } });
  // nightmare doors in the hall
  const ndoor = (name, pos, rotY, color, vars) => { B.obj(name, [MR('cube', color, { style: 'glow' }), COL(), { type: 'Interactable', prompt: 'Open the ' + name, range: 3 }, scr(door, vars)], { position: pos, scale: [2.4, 3.6, 0.3], rotation: [0, rotY, 0] }); };
  ndoor('Blue Door', [-12, 1.8, 19.6], 0, '#3a86ff', { which: 'mart', need: '', scene: 'Nightmare Mart', spawn: 'MartReturn' });
  ndoor('Green Door', [19.6, 1.8, 16], 90, '#2dc653', { which: 'class', need: 'Green Key', scene: 'Nightmare Classroom', spawn: 'ClassReturn' });
  B.spot('MartReturn', [-12, 1.5, 16.5]); B.spot('ClassReturn', [16.5, 1.5, 16]);
  // ===== the basement door (front wall, right of the front door) =====
  B.obj('BasementDoor', [MR('cube', '#3d2b1f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'none', sound: 'creak', lockedText: 'Boarded up, with a card reader.' }], { position: [10, 1.5, 19.75], scale: [2, 3, 0.2] });
  B.obj('Basement Boards', [MR('cube', '#a0774f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pry off the boards', range: 3 }, scr(boards)], { position: [10, 1.6, 19.4], scale: [2.6, 2.6, 0.15] });
  B.spot('BoardsGone', [8, 0.2, 18.4]);
  B.obj('Card Reader', [MR('cube', '#212529', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Use the card reader', range: 2.4 }, scr(reader)], { position: [12, 1.6, 19.6], scale: [0.35, 0.5, 0.12] });
  B.obj('ReaderLight', [MR('sphere', '#e63946', { style: 'glow' })], { position: [12, 1.95, 19.5], scale: [0.12, 0.12, 0.12] });
  B.box('Basement Stairwell', [10, -0.05, 22.5], [3, 0.1, 4], '#2b2d31'); zone('to basement', [10, 1, 23], [2, 2, 2]);
  B.box('Stairwell Wall', [8.4, 2, 22.5], [0.2, 4, 4], '#2b2d31'); B.box('Stairwell Wall', [11.6, 2, 22.5], [0.2, 4, 4], '#2b2d31'); B.box('Stairwell Wall', [10, 2, 24.6], [3.4, 4, 0.2], '#2b2d31'); B.box('Stairwell Roof', [10, 4.1, 22.5], [3.4, 0.2, 4.4], '#2b2d31');
  // ===== the giant magnet (hall, north side, under the balcony) =====
  B.box('Magnet Pillar', [-3, 4.5, -17], [2, 9, 2], '#d62828', null, { mr: { style: 'shiny' } }); B.box('Magnet Pillar', [3, 4.5, -17], [2, 9, 2], '#d62828', null, { mr: { style: 'shiny' } });
  B.box('Magnet Tip', [-3, 0.8, -17], [2.1, 1.6, 2.1], '#ced4da', null, { mr: { style: 'metal' } }); B.box('Magnet Tip', [3, 0.8, -17], [2.1, 1.6, 2.1], '#ced4da', null, { mr: { style: 'metal' } });
  B.box('Magnet Top', [0, 8.6, -17], [8, 1.6, 2], '#d62828', null, { mr: { style: 'shiny' } });
  B.box('Stuck Pan', [-1.6, 8, -15.9], [1.2, 0.15, 1.2], '#495057', null, { noCol: true, shape: 'cylinder', rot: [90, 0, 0] });
  B.box('Stuck Kettle', [1.6, 8.1, -15.9], [0.9, 0.9, 0.9], '#adb5bd', null, { noCol: true, shape: 'sphere', mr: { style: 'metal' } });
  B.box('Stuck Radio', [-3, 6, -15.9], [1.2, 0.8, 0.5], '#6c757d', null, { noCol: true });
  B.box('Stuck Bin', [3, 6.2, -15.9], [0.9, 1.2, 0.9], '#868e96', null, { noCol: true, shape: 'cylinder', mr: { style: 'metal' } });
  B.box('StuckKey', [0, 7.4, -15.9], [0.15, 0.6, 0.15], '#2dc653', null, { noCol: true, shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'shiny' } });
  item('GreenKey', 'Green Key', 'cylinder', '#2dc653', [0, -20, -15], [0.15, 0.5, 0.15], 'got green key', '🗝', { rot: [0, 0, 90] });
  B.spot('GreenKeyDrop', [0, 0.4, -14]);
  // ===== the train station (hall, south-west corner) =====
  B.box('Station Platform', [-16, 0.3, 14], [6, 0.6, 8], '#6c757d');
  B.obj('TrainCar', [MR('cube', '#8ecae6', { style: 'shiny' })], { position: [-16, 1.6, 12.5], scale: [3, 2, 5] });
  B.box('Train Rail', [-19.4, 22, 0], [0.4, 0.3, 40], '#495057', null, { noCol: true }); B.box('Train Rail', [0, 22, 19.4], [40, 0.3, 0.4], '#495057', null, { noCol: true });
  B.obj('Train Control', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the train', range: 2.6 }, scr(train, { to: 'roof' })], { position: [-13.4, 1.3, 15.5], scale: [0.6, 1.4, 0.6] });
  B.spot('TrainMid', [-19, 22.6, 0]); B.spot('TrainRoof', [-16, 25.6, 12.5]); B.spot('TrainHall', [-16, 1.6, 12.5]); B.spot('RoofStation', [-13, 25.5, 9]); B.spot('HallStation', [-13, 1.5, 12]);
  B.shot('Shot Train', [-8, 14, 8]); B.shot('Shot Roof', [-6, 29, 4]);
  // ===== upstairs west: the hot crowbar, the umbrella, the red key =====
  B.room('Crowbar Room', -20, -4, -36, -20, 10, 10, '#4a3a6a', { s: [{ c: -12, w: 3, h: 4, b: 0 }] }, { floor: '#6b4a2f', wallX: { mr: { pattern: 'stripes', tiling: 0.3 } } });
  B.box('Hot Table', [-12, 11, -32], [3, 0.2, 1.6], '#6d4c41'); B.box('Table Leg', [-12, 10.5, -32], [0.3, 1, 0.3], '#4e342e');
  B.obj('Hot Crowbar', [MR('cube', '#ff4d00', { style: 'glow' }), COL(), { type: 'Interactable', prompt: 'Pick up the crowbar', range: 2.4 }, scr(crow)], { position: [-12, 11.2, -32], scale: [0.15, 0.12, 1.4] });
  B.light('Crowbar Glow', [-12, 12, -32], 'point', '#ff6b35', 0.8, 5);
  // climb to the wardrobe: stool → drawers → shelf → lamp → books → wardrobe
  [[-6, 11.1 - 10, -34, 1.6], [-8.5, 12.3 - 10, -34.5, 1.6], [-11, 13.5 - 10, -34.6, 1.4], [-13.5, 14.7 - 10, -34.6, 1.4], [-16, 15.9 - 10, -34.4, 1.4]].forEach(([x, h, z, w], i) => B.box(['Stool', 'Drawers', 'Shelf', 'Lamp Base', 'Book Pile'][i], [x, 10 + h / 2, z], [w, h, w], ['#8d6e63', '#6d4c41', '#a1887f', '#ffd166', '#e76f51'][i], null, { mr: { pattern: i === 1 ? 'planks' : 'none' } }));
  B.box('Tall Wardrobe', [-18.4, 10 + 3.55, -33], [2.6, 7.1, 3.4], '#3e2723', null, { mr: { pattern: 'planks' } });
  B.obj('Umbrella', [MR('cone', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Take the umbrella', range: 2.4 }, scr(umb)], { position: [-18.4, 17.6, -33], scale: [1.2, 0.6, 1.2] });
  // the red target + the little compartment with the red key
  B.obj('Red Target', [MR('cylinder', '#e63946', { style: 'glow' }), COL(), { type: 'Breakable', strength: 2, pieces: 8, sound: 'switch', loud: 1, message: 'lever target' }], { position: [-4.4, 17, -28], scale: [1, 0.12, 1], rotation: [0, 0, 90] });
  B.box('Target Ring', [-4.5, 17, -28], [0.08, 1.3, 1.3], '#ffffff', null, { noCol: true, shape: 'cylinder', rot: [0, 0, 90] });
  B.box('Key Shelf', [-4.6, 11.2, -25], [0.6, 0.1, 1], '#6d4c41');
  item('Red Key', 'Red Key', 'cylinder', '#e63946', [-4.6, 11.4, -25], [0.13, 0.3, 0.13], 'got red key', '🔑', { rot: [0, 0, 90] });
  B.obj('RedCompartment', [MR('cube', '#5a3d7a')], { position: [-4.2, 11.6, -25], scale: [0.15, 1.2, 1.4] });
  B.spot('RedCompartmentOpen', [-4.2, 13.2, -25]);
  box([-9, 10.6, -24]); box([-14, 10.6, -24]);
  B.light('West Room Lamp', [-12, 18, -28], 'point', '#c8b6ff', 0.9, 16);
  // ===== upstairs east: the kids' bedroom, the toys, the cage and the generator =====
  B.room('Kids Bedroom', 4, 20, -36, -20, 10, 10, '#457b9d', { s: [{ c: 12, w: 3, h: 4, b: 0 }] }, { floor: '#8a5a3c', wallX: { mr: { pattern: 'dots', tiling: 0.3 } } });
  B.obj('Arrangement Painting', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'A painting of this room', text: 'In the painting: the TEDDY sits on the BED. The ROCKET stands on the DESK. The BALL is in the TOY BOX. Everything in its place.', style: 'paper', prompt: 'Look at the painting' }], { position: [12, 14, -35.6], scale: [4, 3, 0.15] });
  B.box('Kid Bed', [16, 10.6, -32], [4, 1.2, 6], '#ffafcc'); B.box('Kid Desk', [7, 11.2, -33.5], [3, 0.2, 2], '#8a5a3c'); B.box('Desk Leg', [7, 10.6, -33.5], [0.3, 1.2, 0.3], '#6d4c41');
  B.box('Toy Box', [18, 10.5, -24], [2.4, 1, 2.4], '#ffbe0b', null, { mr: { pattern: 'stripes' } });
  const plate = (pos) => B.obj('Toy Spot', [MR('cylinder', '#ffffff', { opacity: 0.5 }), COL(), { type: 'PressurePlate', minSize: 0.3, who: 'objects', message: 'toy on', offMessage: 'toy off', color: '#ffffff', onColor: '#3ddc84' }], { position: pos, scale: [1, 0.05, 1] });
  plate([16, 11.25, -33]); plate([7, 11.35, -33.5]); plate([18, 11.05, -24]);
  const toy = (name, shape, color, pos, sc) => B.obj(name, [MR(shape, color, { style: 'shiny' }), COL(), RB(1), { type: 'Carryable', throwForce: 8, hold: 1.4, noisy: false }], { position: pos, scale: sc });
  toy('Teddy', 'sphere', '#b08968', [9, 10.6, -24], [0.7, 0.8, 0.6]); toy('Rocket', 'cone', '#e63946', [5, 10.8, -28], [0.5, 1, 0.5]); toy('Ball', 'sphere', '#3a86ff', [14, 10.5, -25], [0.6, 0.6, 0.6]);
  B.obj('Cage', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid', opacity: 0.7 }), COL()], { position: [6.5, 11.6, -22.5], scale: [2.6, 3.2, 2.6] });
  B.spot('CageUp', [6.5, 17, -22.5]);
  B.obj('Freezer Generator', [MR('cube', '#2a9d8f', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Switch off the generator', range: 2.6 }, scr(gen)], { position: [6.5, 10.7, -22.5], scale: [1.4, 1.4, 1.4] });
  B.light('Bedroom Lamp', [12, 18, -28], 'point', '#ffe8c2', 0.9, 16);
  // ===== the kitchen (ground, west): giant fridge, the freezer chest with the frozen keycard =====
  B.room('Kitchen', -40, -20, -6, 14, 0.1, 12, '#e9c46a', { e: [{ c: 4, w: 3, h: 4.4, b: 0 }] }, { floor: '#adb5bd', floorPattern: 'tiles', wallX: { mr: { pattern: 'tiles', tiling: 0.3 } } });
  B.box('Giant Fridge', [-37, 4.5, 4], [4, 9, 4], '#f1faee', [{ type: 'Interactable', prompt: 'Open the fridge', range: 3.4 }, scr(fridge)], { mr: { style: 'shiny' } });
  B.box('Fridge Handle', [-34.9, 5, 3], [0.2, 2, 0.3], '#adb5bd', null, { noCol: true });
  B.box('Freezer Chest', [-30, 0.8, 12], [3, 1.6, 2], '#dee2e6', null, { mr: { style: 'shiny' } });
  B.obj('IceBlock', [MR('cube', '#bde0fe', { style: 'glass', opacity: 0.8 }), COL()], { position: [-30, 2.2, 12], scale: [1.2, 1.2, 1.2] });
  item('Keycard', 'Keycard', 'cube', '#f8f9fa', [-30, -20, 12], [0.6, 0.05, 0.4], 'got keycard', '💳');
  B.spot('KeycardSpot', [-30, 1.75, 11.3]);
  B.box('Giant Counter', [-25, 2, -4.4], [8, 4, 2.4], '#d4c4a8');
  B.light('Kitchen Lamp', [-30, 10, 4], 'point', '#fff3e0', 1, 22);
  // ===== the garden hall (ground, east): pitching machines, tomato plants, the green phonograph, the globe =====
  B.room('Garden Hall', 20, 44, -10, 14, 0.1, 12, '#2d6a4f', { w: [{ c: 2, w: 3, h: 4.4, b: 0 }] }, { floor: '#52796f', floorPattern: 'grass', wallX: { mr: { pattern: 'grid', tiling: 0.3 } } });
  for (const z of [-4, 8]) {
    B.box('Pitching Machine', [42, 1.2, z], [2, 2.4, 2], '#adb5bd', [scr(pitch)], { mr: { style: 'metal' } });
    B.box('Machine Barrel', [40.6, 1.8, z], [1.4, 0.6, 0.6], '#495057', null, { shape: 'cylinder', rot: [0, 0, 90], noCol: true });
    B.box('Lever Post', [30, 0.8, z], [0.4, 1.6, 0.4], '#495057');
    B.obj('Garden Lever ' + (z < 0 ? 1 : 2), [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the lever', range: 2.4 }, scr(glever)], { position: [30, 1.9, z], scale: [0.12, 0.7, 0.12] });
  }
  B.obj('Tomato Plant 1', [MR('cylinder', '#386641'), COL()], { position: [36, 0.6, -4], scale: [0.6, 1.2, 0.6] });
  B.obj('Tomato Plant 2', [MR('cylinder', '#386641'), COL()], { position: [36, 0.6, 8], scale: [0.6, 1.2, 0.6] });
  for (const z of [-4, 8]) B.box('Tomato', [36.4, 1.4, z + 0.3], [0.4, 0.4, 0.4], '#e63946', null, { noCol: true, shape: 'sphere' });
  B.obj('Green Phonograph', [MR('cube', '#2dc653', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Play the green phonograph', range: 2.6 }, scr(phono, { kind: 'grow' })], { position: [24, 0.6, 12], scale: [1.2, 1.2, 1.2] });
  B.box('Phonograph Horn', [24, 1.8, 12], [1.2, 1.4, 1.2], '#c9a227', null, { shape: 'cone', noCol: true, mr: { style: 'shiny' } });
  B.obj('GlobeGate', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid', opacity: 0.8 }), COL(), { type: 'Door', kind: 'lift', openBy: 'none', locked: true, slide: 3.5, seconds: 1.4, sound: 'creak' }], { position: [24, 1.6, -6.4], scale: [3.4, 3.2, 0.15] });
  B.box('Globe Cage', [22.3, 1.6, -8], [0.15, 3.2, 3.2], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal' } }); B.box('Globe Cage', [25.7, 1.6, -8], [0.15, 3.2, 3.2], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal' } });
  item('Globe', 'Globe', 'sphere', '#4cc9f0', [24, 1, -8], [0.7, 0.7, 0.7], '', '🌍');
  B.box('Globe Stand', [24, 0.4, -8], [0.5, 0.6, 0.5], '#6d4c41', null, { shape: 'cylinder' });
  B.light('Garden Lamp', [32, 10, 2], 'point', '#d8f3dc', 1, 22);
  // ===== the flood room (west of the balcony): deep icy water, the red phonograph on a ledge =====
  B.room('Flood Room', -40, -20, -24, -8, 0.1, 20, '#264653', { e: [{ c: -16, w: 3, h: 4, b: 10 }] }, { floor: '#1b263b', wallX: { mr: { pattern: 'tiles', tiling: 0.3 } } });
  B.box('Door Ledge', [-21.5, 9.9, -16], [3, 0.4, 4], '#7a5230');
  B.obj('FloodWater', [MR('cube', '#1d4e89', { style: 'water', opacity: 0.85 })], { position: [-30.5, 4.95, -16], scale: [19, 9.7, 15.6] });
  B.obj('Flood Zone', [COL({ isTrigger: true }), scr(water)], { position: [-31.5, 7, -16], scale: [17, 5.6, 15.6] });
  B.obj('FloodIce', [MR('cube', '#caf0f8', { style: 'ice' }), COL()], { position: [-30.5, -30, -16], scale: [19, 0.4, 15.6] });
  B.spot('FloodIceSpot', [-30.5, 9.8, -16]); B.spot('FloodGone', [-30.5, -40, -16]); B.spot('FloodDoorSpot', [-17.5, 11.5, -16]);
  B.box('Phonograph Ledge', [-38, 13.8, -16], [4, 0.4, 8], '#7a5230');
  B.obj('Ledge Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [-35.9, 12, -16], scale: [0.15, 4.4, 1.2] });
  B.obj('Red Phonograph', [MR('cube', '#d62828', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Play the red phonograph', range: 2.6 }, scr(phono, { kind: 'shrink' })], { position: [-38.5, 14.6, -16], scale: [1.2, 1.2, 1.2] });
  B.box('Phonograph Horn', [-38.5, 15.8, -16], [1.2, 1.4, 1.2], '#c9a227', null, { shape: 'cone', noCol: true, mr: { style: 'shiny' } });
  B.obj('Globe Holder', [MR('cylinder', '#c9a227', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Place something in the holder', range: 2.6 }, scr(holder)], { position: [-17.5, 10.6, -13.6], scale: [0.8, 1.2, 0.8] });
  B.light('Flood Lamp', [-30, 16, -16], 'point', '#90e0ef', 1, 22);
  // ===== the roof: tomato plants over the magnet hatch, the second train stop, the glide to the red tower =====
  B.box('Roof', [0, HH + 0.3, 0], [41, 0.4, 41], '#6d4c41', null, { mr: { pattern: 'planks', tiling: 0.2 } });
  for (const [x, z, w, d] of [[0, -20.3, 41, 0.4], [-20.3, 0, 0.4, 41], [20.3, 0, 0.4, 41]]) B.box('Roof Edge', [x, HH + 0.9, z], [w, 0.8, d], '#4e342e');
  B.obj('Roof Hatch', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Yank the cables', range: 2.6 }, scr(hatch)], { position: [8, HH + 0.7, -10], scale: [1.6, 0.4, 1.6] });
  [[6, -10], [10, -10], [8, -12]].forEach(([x, z], i) => B.obj('Roof Plant ' + (i + 1), [MR('cylinder', '#386641'), COL()], { position: [x, HH + 3.5, z], scale: [2.2, 6, 2.2] }));
  B.box('Roof Station', [-16, HH + 0.8, 12.5], [6, 0.6, 8], '#6c757d');
  B.obj('Roof Train Control', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the train down', range: 2.6 }, scr(train, { to: 'hall' })], { position: [-13.4, HH + 1.8, 15.5], scale: [0.6, 1.4, 0.6] });
  B.box('Roof Sign', [0, HH + 1.6, 19.8], [6, 1.2, 0.2], '#ffd60a', null, { noCol: true, mr: { style: 'glow' } });
  // ===== the outside: rooms sticking out on beams, the train track all the way round, a windmill on top =====
  const OUT = (n, pos, size, col) => B.box(n, pos, size, col, null, { noCol: true, mr: { pattern: 'planks', tiling: 0.4 } });
  OUT('Stuck-On Room', [-24, 13, -6], [8, 6, 9], '#4a78b5'); OUT('Stuck-On Roof', [-24, 17, -6], [8.6, 2, 9.6], '#6d4c41');
  OUT('Stuck-On Room', [24.5, 9, 6], [9, 5, 8], '#e9c46a'); OUT('Stuck-On Roof', [24.5, 12.5, 6], [9.6, 2, 8.6], '#9b2226');
  OUT('Stuck-On Room', [23, 19, -12], [6, 4, 6], '#c1121f'); OUT('Hanging Box', [-23, 6, 12], [5, 4, 5], '#7b2d3b');
  for (const [x, z, h] of [[-27, -9.5, 10], [-21, -2.5, 10], [28.5, 3, 6.5], [21, 9, 6.5], [-23, 12, 4]]) B.box('Wooden Pole', [x, h / 2, z], [0.5, h, 0.5], '#6b4a2f', null, { noCol: true });
  for (const [y, z] of [[19, -14], [21, -10]]) B.box('Beam', [21.5, y - 2, z], [4, 0.4, 0.4], '#6b4a2f', null, { noCol: true, rot: [0, 0, 35] });
  // the train track: rails on poles, all the way round the outside
  for (const [x, z, w, d] of [[0, -23, 48, 0.3], [0, 23, 48, 0.3], [-24, 0, 0.3, 46], [24, 0, 0.3, 46]]) { B.box('Track', [x, 18, z], [w, 0.25, d], '#495057', null, { noCol: true, mr: { style: 'metal' } }); B.box('Track Sleepers', [x, 17.8, z], [Math.max(w, 1.6), 0.15, Math.max(d, 1.6)], '#5d4037', null, { noCol: true, mr: { pattern: 'stripes', tiling: 0.3 } }); }
  for (let i = -20; i <= 20; i += 10) for (const [x, z] of [[i, -23], [-24, i], [24, i]]) B.box('Track Pole', [x, 8.9, z], [0.35, 17.8, 0.35], '#6b4a2f', null, { noCol: true });
  // the windmill on the roof
  B.box('Windmill Tower', [-12, HH + 4, -12], [3, 7.5, 3], '#d4a373', null, { noCol: true, mr: { pattern: 'planks', tiling: 0.4 } }); B.box('Windmill Cap', [-12, HH + 8.6, -12], [3.6, 1.8, 3.6], '#9b2226', null, { shape: 'pyramid', noCol: true });
  const hub = B.obj('Windmill Hub', [MR('cylinder', '#6b4a2f'), { type: 'Spinner', speed: 40 }], { position: [-12, HH + 7, -10.2], rotation: [90, 0, 0] });
  for (const [x, z, sx, sz] of [[2, 0, 3.4, 0.7], [-2, 0, 3.4, 0.7], [0, 2, 0.7, 3.4], [0, -2, 0.7, 3.4]]) B.box('Windmill Blade', [x, 0, z], [sx, 0.12, sz], '#f1faee', null, { noCol: true, parent: hub, mr: { pattern: 'grid' } });
  // the little red tower (glide there from the roof!)
  B.box('Red Tower', [0, 7, 33], [9, 14, 9], '#9d0208', null, { mr: { pattern: 'bricks', tiling: 0.4 } });
  B.box('Tower Top', [0, 14.1, 33], [9.6, 0.2, 9.6], '#6d4c41');
  // it hangs off a crane arm, like a box on a rope
  B.box('Crane Arm', [0, HH - 1, 27], [0.6, 0.6, 15], '#6b4a2f', null, { noCol: true }); for (const [x, z] of [[-4.3, 29], [4.3, 29], [-4.3, 37], [4.3, 37]]) B.box('Chain', [x, (14.2 + HH - 1) / 2, z], [0.1, HH - 15.2, 0.1], '#adb5bd', null, { noCol: true, mr: { style: 'metal' } });
  ndoor('Red Door', [0, 15.9, 37.1], 180, '#e63946', { which: 'pantry', need: 'Red Key', scene: 'Nightmare Pantry', spawn: 'PantryReturn' });
  B.spot('PantryReturn', [0, 15.5, 31]);
  B.light('Tower Lamp', [0, 17, 33], 'point', '#ff8fa3', 1, 12);
  cutscene(p, 'Train Up', [
    { type: 'fade', to: 'black', seconds: 0.3 }, { type: 'camera', move: 'cut', camera: 'Shot Train', target: 'TrainCar', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.3 },
    { type: 'sound', name: 'bell' }, { type: 'move', object: 'TrainCar', to: 'TrainMid', mode: 'arc', height: 6, seconds: 2.4, ease: 'smooth' },
    { type: 'camera', move: 'cut', camera: 'Shot Roof', target: 'TrainRoof', seconds: 0 }, { type: 'move', object: 'TrainCar', to: 'TrainRoof', mode: 'glide', seconds: 1.6 },
    { type: 'move', object: 'Player', to: 'RoofStation', mode: 'teleport' }, { type: 'camera', move: 'player', seconds: 0.8 },
    { type: 'say', speaker: '', text: 'The roof! From up here you can see a little red tower… close enough to GLIDE to?', seconds: 3 }
  ]);
  cutscene(p, 'Train Down', [
    { type: 'fade', to: 'black', seconds: 0.3 }, { type: 'move', object: 'TrainCar', to: 'TrainHall', mode: 'teleport' }, { type: 'move', object: 'Player', to: 'HallStation', mode: 'teleport' },
    { type: 'camera', move: 'player', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.5 }
  ]);
  B.obj('Player', [PLAYER({ walkSpeed: 4.6, runSpeed: 7.5 }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.5, 16], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* ---------------- NIGHTMARE ROOMS ---------------- */
const MART_STORY = `# 🛒 NIGHTMARE MART: the fear of being watched while you do something ordinary.
# Find the 5 things on the list, put them in the cart, pay at the checkout. The mannequins move when you're not careful…
# Crouch (C) to hide from them. Beat it and you can hide by crouching EVERYWHERE.
global inCart = 0
items = ["Glow Milk", "Sad Cereal", "Square Egg", "Midnight Soup", "Pickled Moon"]

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "elevator", 0.3
    title "NIGHTMARE MART", 3, "Attention shoppers…"
    objective("Shopping list: Glow Milk, Sad Cereal, Square Egg, Midnight Soup, Pickled Moon. Put them in the CART (" + inCart + "/5)")
    wait 3.2
    showMessage "The mannequins are watching. CROUCH (C) to hide when one comes close!", 5
end

every 0.15 seconds
    setInvisible isCrouching()
end

when message "cart"
    for name in items
        if has(name)
            take name
            inCart = inCart + 1
            playSound "coin"
        end
    end
    if inCart >= 5
        objective("All 5 in the cart! Push on to the CHECKOUT")
    else
        objective("Shopping list: Glow Milk, Sad Cereal, Square Egg, Midnight Soup, Pickled Moon. In the cart: " + inCart + "/5")
    end
end

when message "checkout"
    if inCart >= 5
        open MartExit
        objective("Leave through the EXIT")
        say "Thank… you… for… shopping…", 3
    else
        showMessage "The manager stares at your cart. It isn't full yet (" + inCart + "/5).", 3
    end
end

when message "mart exit"
    setInvisible no
    hasCrouchHide = yes
    martDone = yes
    unlockAbility "crouchHide"
    bigTitle "SHADOW STEP", "Crouch (C) and nothing can see you"
    wait 3.5
    fadeOut 0.8
    wait 0.9
    loadScene "The Dream House"
end

when message "mannequin caught"
    for name in items
        if has(name)
            take name
        end
    end
    fadeOut 0.3
    Player.goTo MartStart.position
    broadcast "reset items"
    wait 0.5
    fadeIn 0.6
    showMessage "A mannequin got you! You dropped what you were holding (the cart keeps its things).", 4
end
`;
const MART_ITEM = `# A shop item: goes back to its shelf when a mannequin catches you.
home = (0, 0, 0)
when start
    home = position
end
when message "reset items"
    goTo home
    show
end
`;
const PANTRY_STORY = `# 🥫 NIGHTMARE PANTRY: the fear of the dark. Climb the shelves all the way up to the light switch.
function objective(text)
    Objective.text = "🎯 " + text
end
when start
    playMusic "spooky", 0.35
    title "NIGHTMARE PANTRY", 3, "Something is watching from the shelves"
    objective("Climb the shelves to the light switch at the very top (F = flashlight)")
end
when message "light on"
    playSound "switch"
    TopLight.goTo TopLightOn.position
    MidLight.goTo MidLightOn.position
    LowLight.goTo LowLightOn.position
    for name in ["Eyes 1", "Eyes 2", "Eyes 3", "Eyes 4", "Eyes 5"]
        find(name).hide
    end
    hasDoubleJump = yes
    pantryDone = yes
    unlockAbility "doubleJump"
    bigTitle "SECOND WIND", "Press SPACE again in the air to jump twice"
    wait 4
    fadeOut 0.8
    wait 0.9
    loadScene "The Dream House"
end
`;
const PANTRY_SWITCH = `when interact
    broadcast "light on"
end
`;
const CLASS_STORY = `# 🏫 NIGHTMARE CLASSROOM: the bell decides who moves. Students on one bell, teachers on the other.
# Hide in lockers (E). Reach the exit… and face the big one.
global bell = "students"
global pushes = 0
global struggling = no
global classCaught = 0

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "spooky", 0.3
    title "NIGHTMARE CLASSROOM", 3, "The bell decides who moves"
    objective("Get to the EXIT at the end of the school. Hide in lockers (E). Listen for the bell!")
    broadcast "bell students"
end

every 9 seconds
    if not struggling
        playSound "bell"
        if bell == "students"
            bell = "teachers"
            broadcast "bell teachers"
            showMessage "🔔 DING! The TEACHERS move now (the big ones)", 2
        else
            bell = "students"
            broadcast "bell students"
            showMessage "🔔 DONG! The STUDENTS move now (the small ones)", 2
        end
    end
end

when message "class caught"
    classCaught = classCaught + 1
    fadeOut 0.3
    Player.goTo ClassStart.position
    wait 0.5
    fadeIn 0.6
    showMessage "Back to the start of class… Hide in a locker when they come!", 3
end

when message "at final door"
    if not struggling
        struggling = yes
        broadcast "bell stop"
        playCutscene "The Big One"
    end
end
when message "The Big One finished"
    objective("PUSH IT AWAY! Mash E on the giant mannequin!")
    BigMannequin.glideTo BigClose.position, 7
end
when message "push"
    if struggling and pushes < 8
        pushes = pushes + 1
        playSound "punch", 0.6
        shake 0.15, 0.15
        if pushes >= 8
            BigMannequin.glideTo BigFallen.position, 0.6
            BigMannequin.turn -80, 0, 0
            playSound "boom"
            hasShove = yes
            classDone = yes
            unlockAbility "shove"
            bigTitle "STAND YOUR GROUND", "When someone grabs you, you SHOVE them away"
            wait 4
            fadeOut 0.8
            wait 0.9
            loadScene "The Dream House"
        end
    end
end
when message "big reached"
    if pushes < 8
        pushes = 0
        showMessage "It pushes you back! Try again, mash E FASTER!", 3
        Player.goTo StruggleSpot.position
        BigMannequin.goTo BigStart.position
        BigMannequin.glideTo BigClose.position, 7
    end
end
`;
const CLASS_STUDENT = `# A student mannequin: only moves on the students' bell.
when message "bell students"
    aiState "Patrol"
end
when message "bell teachers"
    aiState "Frozen"
end
when message "bell stop"
    aiState "Frozen"
end
`;
const CLASS_TEACHER = `# A teacher mannequin: only moves on the teachers' bell.
when message "bell teachers"
    aiState "Patrol"
end
when message "bell students"
    aiState "Frozen"
end
when message "bell stop"
    aiState "Frozen"
end
`;
const CLASS_BIG = `# The giant mannequin at the end: mash E to push it away.
when interact
    broadcast "push"
end
every 0.2 seconds
    if struggling and pushes < 8 and distanceTo(Player) < 1.6
        broadcast "big reached"
    end
end
`;

/* ---------------- THE DREAM BASEMENT ---------------- */
const DB_STORY = `# 📜 THE DREAM BASEMENT: everything you learned, all at once.
# The Gloom can't see you while you crouch. The fence needs a double jump. And at the end… him.
global dbCaught = 0
function objective(text)
    Objective.text = "🎯 " + text
end
when start
    playMusic "horror", 0.3
    title "THE BASEMENT", 3, "It's darker than you remember"
    objective("The Gloom is down here. CROUCH (C) when it's near, it can't see you then")
    keepItem "Flashlight", yes
end
when message "fence near"
    objective("A tall fence: DOUBLE JUMP over it (Space, then Space again in the air)")
end
when message "gloom caught"
    dbCaught = dbCaught + 1
    fadeOut 0.3
    Player.goTo DbStart.position
    wait 0.6
    fadeIn 0.6
    showMessage "The Gloom swallowed you up… you woke at the stairs. Crouch when it's close!", 4
end
when message "final hall"
    objective("Someone is waiting at the end of the hall…")
    broadcast "grimsby wakes"
end
when message "shoved"
    showMessage "💪 You SHOVED him away! Through the door, quick!", 3
    open FinalDoor
    objective("Through the door, down the long hallway")
end
when message "db grabbed"
    if not hasShove
        fadeOut 0.3
        Player.goTo DbFence.position
        wait 0.6
        fadeIn 0.6
        showMessage "He grabbed you and dragged you back. You need to be stronger (the Nightmare Classroom!)", 4
    end
end
when message "three locks"
    playSound "unlock"
    for name in ["Lock Red", "Lock Blue", "Lock Green"]
        find(name).glideTo find(name).position - (0, 3, 0), 1
    end
    wait 1.2
    open ThreeLockDoor
    showMessage "The three locks fall away. The door opens… onto WHITE nothing.", 4
end
when message "into the white"
    fadeOut 1
    wait 1
    loadScene "The Giant"
end
`;
const DB_GRIMSBY = `when start
    wear "mustache"
end
when message "grimsby wakes"
    aiState "Hunt"
    say "Not again, kid. Not AGAIN!", 3
end
when message "shoved"
    say "OOF! …You got strong.", 3
end
`;

/* ---------------- FINALE: THE GIANT ---------------- */
const GI_STORY = `# 📜 FINALE: THE GIANT. Bring him down, get into the little house on his back, and protect your younger self.
global hits = 0
global round = 0
global token = 0
global protected = no
global finalDone = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "battle", 0.3
    playCutscene "The Giant Wakes"
end
when message "The Giant Wakes finished"
    objective("He's HUGE. Jump onto the giant TOASTER: it pops you up to the green platforms!")
end
when message "ladder down"
    playSound "thud"
    GiantLadder.goTo GiantLadderSpot.position
    objective("Climb the ladder to the top platform. Three machines up there can knock him down…")
end
when message "giant hit"
    hits = hits + 1
    playSound "boom"
    shake 0.5, 1
    broadcast "giant lower"
    if hits >= 3
        objective("He's down on one knee! Jump off the top and GLIDE to the little house on his back!")
    else
        objective("Hit him with the machines up top (" + hits + "/3)")
    end
end
when message "in back house"
    fadeOut 0.8
    wait 0.9
    Player.goTo HouseStart.position
    fadeIn 0.8
    objective("A boy is playing in here… it's YOU, when you were little.")
    wait 3
    showMessage "The Gloom is coming for him! Get BETWEEN them (stand on the glowing spot) before it reaches him!", 5
    round = 1
    startRound()
end
function startRound()
    token = token + 1
    mine = token
    protected = no
    Gloom.goTo find("GloomStart" + round).position
    ProtectZone.goTo find("Protect" + round).position
    objective("Protect your younger self! (" + round + "/5)")
    YoungYou.glideTo find("Young" + round).position, 1.2
    Gloom.glideTo find("Young" + round).position, 8
    if token == mine and not protected
        playSound "ghost"
        shake 0.3, 0.5
        showMessage "The Gloom reached him! Try again…", 2.5
        wait 1
        startRound()
    end
end
when message "protected"
    if round >= 1 and not protected and not finalDone
        protected = yes
        token = token + 1
        playSound "magic"
        burst "magic"
        Gloom.glideTo GloomAway.position, 0.05
        if round >= 5
            finalDone = yes
            showMessage "The Gloom shrinks… and fades away.", 3
            wait 3
            fadeOut 1.5
            wait 1.6
            Player.goTo WhiteStart.position
            fadeIn 1.5
            objective("Walk to the GREEN DOOR")
        else
            showMessage "You protected him! (" + round + "/5) He runs off…", 2.5
            round = round + 1
            wait 1.5
            startRound()
        end
    end
end
when message "green door"
    playCutscene "Waking Up"
end
`;
const GI_FIRE = `# 🎆 The firework launcher.
used = no
when interact
    if used
        return
    end
    used = yes
    playSound "whoosh"
    Firework.glideTo GiantFace.position, 1.2
    wait 1.2
    burst "confetti"
    Firework.hide
    broadcast "giant hit"
end
`;
const GI_CART = `# 🎢 The roller-coaster cart: push it down the track.
used = no
when interact
    if used
        return
    end
    used = yes
    playSound "creak"
    glideTo CartEnd.position, 2
    wait 2
    broadcast "giant hit"
end
`;
const GI_PITCH = `# ⚾ The pitching machine: put the big ball on its plate.
used = no
when message "ball loaded"
    if used
        return
    end
    used = yes
    playSound "pew"
    BigBall.glideTo GiantFace.position, 1
    wait 1
    BigBall.hide
    broadcast "giant hit"
end
`;
const GI_LOWER = `# Goes down a bit every time the giant gets hit. spot = GiantLow or HouseLow
spot = "GiantLow"
talk = no
when message "giant lower"
    if talk
        say pick(["RAAARGH!", "OOOF!", "NOOO!"]), 2
    end
end
when message "giant lower"
    glideTo find(spot + hits).position, 1.5
end
`;
const GI_SWITCH = `when interact
    broadcast "ladder down"
    turn 0, 0, 60
end
`;

/* =====================================================================
 * SCENES 6-8: THE NIGHTMARE ROOMS
 * ===================================================================== */
function buildMart(p, S, common) {
  const s = scene(p, 'Nightmare Mart', { sky: 'night', fog: true, fogDensity: 0.03, fogColor: '#1a1a2e', ambient: 0.45, gravity: -18 });
  const B = builder(s);
  const story = S('Mart story', MART_STORY), itemS = S('Mart item', MART_ITEM);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  B.light('Dim', [0, 50, 0], 'sun', '#8d99ae', 0.3, 12, { rot: [70, 20, 0] });
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.room('Mart', -24, 24, -30, 30, 0.1, 14, '#2b2d42', { s: [{ c: 0, w: 4, h: 4, b: 0 }] }, { floor: '#e9ecef', floorPattern: 'tiles', ceil: '#14141f', wallX: { mr: { pattern: 'grid', tiling: 0.2 } } });
  // giant shelves (aisles)
  const SHELF = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#e9c46a'];
  for (let i = 0; i < 5; i++) { const x = -18 + i * 9; B.box('Giant Shelf', [x, 5, 2], [2.4, 10, 34], '#6c757d', null, { mr: { style: 'metal' } }); for (let k = 0; k < 4; k++) B.box('Boxes', [x, 1.6 + k * 2.4, 2], [2.6, 1.6, 33], SHELF[(i + k) % 5], null, { noCol: true, mr: { pattern: 'stripes', tiling: 0.4 } }); }
  // the cart track (just to look at) and a cart that rolls along it
  B.box('Cart Track', [0, 0.06, -24], [44, 0.04, 1.4], '#495057', null, { noCol: true });
  B.obj('CartPath', [{ type: 'Path', points: [[-20, 0.6, -24], [20, 0.6, -24]], smooth: false, closed: false, show: false }]);
  B.obj('Rolling Cart', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid' }), { type: 'Mover', motion: 'path', path: 'CartPath', speed: 2.4, loop: 'pingpong', wait: 1.5 }], { position: [-20, 0.6, -24], scale: [1.4, 1, 2] });
  // the 5 items (some high up: climb the crates!)
  const it = (name, color, pos, shape) => B.obj(name, [MR(shape || 'cube', color, { style: 'glow' }), { type: 'Item', name, icon: '🛍', pickup: 'interact', goes: 'inventory', desc: 'On the shopping list', sound: 'coin', leaveBehind: true }, scr(itemS)], { position: pos, scale: [0.5, 0.6, 0.4] });
  it('Glow Milk', '#caf0f8', [-13.5, 0.4, 12]); it('Sad Cereal', '#adb5bd', [-4.5, 0.4, -10]); it('Square Egg', '#fefae0', [4.5, 2.9, 16], 'cube'); it('Midnight Soup', '#3a0ca3', [13.5, 0.4, -14], 'cylinder'); it('Pickled Moon', '#ffd60a', [21, 3.9, 20], 'sphere');
  B.box('Crate', [5.5, 0.6, 16], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('High Shelf', [4.5, 2.6, 16], [1.2, 0.2, 1.4], '#6c757d');
  B.box('Crate', [21, 0.6, 17], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('Crate', [21, 1.8, 18.4], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('Top Shelf', [21, 3.6, 20], [1.6, 0.2, 1.6], '#6c757d');
  // the cart and the checkout
  B.obj('Shopping Cart', [MR('cube', '#ced4da', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Interactable', prompt: 'Put things in the cart', range: 2.6 }, scr(common.press, { message: 'cart' })], { position: [0, 0.6, 24], scale: [1.2, 1, 1.8] });
  B.box('Checkout', [-16, 0.6, 24], [4, 1.2, 1.6], '#343a40'); B.box('Checkout Light', [-16, 3, 24], [0.4, 0.4, 0.4], '#ff4d6d', null, { noCol: true, shape: 'sphere', mr: { style: 'glow' } });
  const mgr = mannequin(s, B, [-16, 0.1, 25.8], 180, 1.2, 'Manager', '#d8c3a5');
  mgr.components.push(COL({ shape: 'capsule' }), { type: 'Interactable', prompt: 'Pay at the checkout', range: 3 }, scr(common.press, { message: 'checkout' }));
  B.obj('MartExit', [MR('cube', '#2dc653', { style: 'glow' }), COL(), { type: 'Door', kind: 'slide', openBy: 'none', locked: true, slide: 3, sound: 'creak' }], { position: [-22, 1.8, 29.7], scale: [3, 3.6, 0.2] });
  zone('mart exit', [-22, 1.5, 31.5], [3, 3, 2]); B.box('Exit Floor', [-22, 0.05, 31.5], [3.4, 0.1, 3], '#2dc653');
  B.box('EXIT Sign', [-22, 4.2, 29.5], [2, 0.6, 0.1], '#2dc653', null, { noCol: true, mr: { style: 'glow' } });
  // shoppers that aren't
  B.obj('ShopRoute1', [{ type: 'Path', points: [[-13.5, 0.4, -12], [-13.5, 0.4, 16], [-4.5, 0.4, 16], [-4.5, 0.4, -12]], smooth: false, closed: true, show: false }]);
  B.obj('ShopRoute2', [{ type: 'Path', points: [[4.5, 0.4, 18], [4.5, 0.4, -12], [13.5, 0.4, -12], [13.5, 0.4, 18]], smooth: false, closed: true, show: false }]);
  B.obj('ShopRoute3', [{ type: 'Path', points: [[-20, 0.4, -20], [20, 0.4, -20], [20, 0.4, 20], [-20, 0.4, 20]], smooth: false, closed: true, show: false }]);
  mannequinAI(s, B, [-13.5, 0.1, -12], 0, 'Shopper 1', { route: 'ShopRoute1', caughtMsg: 'mannequin caught' });
  mannequinAI(s, B, [13.5, 0.1, 18], 180, 'Shopper 2', { route: 'ShopRoute2', caughtMsg: 'mannequin caught' });
  mannequinAI(s, B, [-20, 0.1, 20], 90, 'Shopper 3', { route: 'ShopRoute3', caughtMsg: 'mannequin caught', walk: 2 });
  gloom(B, [0, 12.4, 0], 0, { name: 'Watcher' });
  B.box('Watcher Ledge', [0, 11, 0], [3, 0.4, 3], '#14141f');
  for (const [x, z] of [[-9, -20], [9, -20], [-9, 20], [9, 20], [0, 0]]) B.light('Flicker Lamp', [x, 12, z], 'point', '#f1faee', 0.7, 16);
  B.spot('MartStart', [0, 1.5, 27]);
  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.5, 27], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}
function buildPantry(p, S, common) {
  const s = scene(p, 'Nightmare Pantry', { sky: 'night', fog: true, fogDensity: 0.04, fogColor: '#050308', ambient: 0.18, gravity: -18 });
  const B = builder(s);
  const story = S('Pantry story', PANTRY_STORY), sw = S('Light switch', PANTRY_SWITCH);
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 5, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.room('Pantry', -8, 8, -8, 8, 0.1, 40, '#3d2b1f', {}, { floor: '#2b2118', wallX: { mr: { pattern: 'planks', tiling: 0.3 } } });
  // a spiral of shelves going up and up (each step: up to 1.1 high, gaps you can jump)
  const cans = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#9b5de5'];
  const steps = []; let ang = 0, y = 0.9;
  for (let i = 0; i < 30; i++) { const r = 5.4; const x = Math.cos(ang) * r, z = Math.sin(ang) * r; steps.push([x, y, z]); ang += 0.52; y += 1.02; }
  steps.forEach(([x, yy, z], i) => {
    B.box('Shelf', [x, yy - 0.1, z], [2.6, 0.2, 2.6], '#6d4c41', null, { mr: { pattern: 'planks' } });
    if (i % 2 === 0) B.box('Cans', [x + 0.6, yy + 0.3, z + 0.6], [0.4, 0.6, 0.4], cans[i % 6], null, { noCol: true, shape: 'cylinder' });
  });
  const top = steps[steps.length - 1];
  B.box('Top Shelf', [top[0] * 0.5, top[1] + 0.9, top[2] * 0.5], [5, 0.2, 5], '#6d4c41', null, { mr: { pattern: 'planks' } });
  B.box('Step Up', [top[0] * 0.75, top[1] + 0.35, top[2] * 0.75], [1.6, 0.2, 1.6], '#6d4c41');
  B.obj('Light Switch', [MR('cube', '#fefae0', { style: 'glow' }), COL(), { type: 'Interactable', prompt: 'Flip the light switch', range: 2.4 }, scr(sw)], { position: [top[0] * 0.5, top[1] + 1.6, top[2] * 0.5], scale: [0.3, 0.5, 0.3] });
  for (let i = 0; i < 5; i++) { const a = i * 1.3; B.obj('Eyes ' + (i + 1), [MR('cube', '#ffea00', { style: 'glow' })], { position: [Math.cos(a) * 7.7, 3 + i * 6.5, Math.sin(a) * 7.7], scale: [0.5, 0.15, 0.1], rotation: [0, -a * 57.3 + 90, 0] }); }
  gloom(B, [2, 0.9, -2], 30, { name: 'Under the shelves' });
  B.light('Candle', [0, 1.5, 0], 'point', '#ff9e00', 0.7, 7);
  B.light('TopLight', [0, -50, 0], 'point', '#fff3b0', 1.4, 40); B.light('MidLight', [0, -50, 0], 'point', '#fff3b0', 1.2, 30); B.light('LowLight', [0, -50, 0], 'point', '#fff3b0', 1.2, 30);
  B.spot('TopLightOn', [0, 34, 0]); B.spot('MidLightOn', [0, 20, 0]); B.spot('LowLightOn', [0, 6, 0]);
  B.obj('Player', [PLAYER({ flashlight: 'toggle' }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [5, 1.5, -3], rotation: [0, 0, 0] }).tag = 'Player';
  return s;
}
function buildClassroom(p, S, common) {
  const s = scene(p, 'Nightmare Classroom', { sky: 'night', fog: true, fogDensity: 0.025, fogColor: '#1b1b2f', ambient: 0.5, gravity: -18 });
  const B = builder(s);
  const story = S('Classroom story', CLASS_STORY), stu = S('Student', CLASS_STUDENT), tea = S('Teacher', CLASS_TEACHER), big = S('Giant mannequin', CLASS_BIG);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  B.light('Dim', [0, 50, 0], 'sun', '#a3b1ff', 0.35, 12, { rot: [65, 20, 0] });
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  // a long school corridor with two big classrooms
  B.room('Corridor', -4, 4, -60, 6, 0.1, 6, '#c9ada7', {}, { floor: '#adb5bd', floorPattern: 'tiles', wallX: { mr: { pattern: 'tiles', tiling: 0.3 } } });
  for (let z = -56; z <= 2; z += 2.2) for (const x of [-3.6, 3.6]) { if ((z > -38 && z < -30) || (z > -16 && z < -8)) continue; B.obj('Locker', [MR('cube', z % 4 ? '#4361ee' : '#3a0ca3', { style: 'metal' }), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide in the locker' }], { position: [x, 1.2, z], scale: [0.8, 2.4, 1.9] }); }
  // classroom 1 (desks piled high) and classroom 2
  B.room('Class 1', 4, 22, -38, -24, 0.1, 6, '#e9c46a', { w: [{ c: -34, w: 2, h: 3, b: 0 }] }, { floor: '#a68a64' });
  B.room('Class 2', -22, -4, -16, -2, 0.1, 6, '#90be6d', { e: [{ c: -12, w: 2, h: 3, b: 0 }] }, { floor: '#a68a64' });
  for (let i = 0; i < 12; i++) { const x = 8 + (i % 4) * 3.5, z = -35 + Math.floor(i / 4) * 4; B.box('Desk', [x, 0.75, z], [1.6, 0.1, 1], '#8a5a3c'); B.box('Desk Legs', [x, 0.37, z], [1.4, 0.74, 0.8], '#6d4c41', null, { mr: { opacity: 0.6 } }); }
  B.box('Desk Pile', [-14, 2, -9], [4, 4, 4], '#8a5a3c', null, { rot: [0, 20, 6], mr: { pattern: 'planks' } });
  B.box('Blackboard', [13, 3, -37.8], [8, 2.4, 0.1], '#1b4332', null, { noCol: true });
  // students (small, fast) and teachers (big, slow)
  B.obj('StuRoute1', [{ type: 'Path', points: [[0, 0.4, -4], [0, 0.4, -26], [0, 0.4, -4]], smooth: false, closed: false, show: false }]);
  B.obj('StuRoute2', [{ type: 'Path', points: [[8, 0.4, -27], [18, 0.4, -27], [18, 0.4, -36], [8, 0.4, -36]], smooth: false, closed: true, show: false }]);
  B.obj('TeaRoute1', [{ type: 'Path', points: [[0, 0.4, -20], [0, 0.4, -50], [0, 0.4, -20]], smooth: false, closed: false, show: false }]);
  B.obj('TeaRoute2', [{ type: 'Path', points: [[-8, 0.4, -5], [-19, 0.4, -5], [-19, 0.4, -14], [-8, 0.4, -14]], smooth: false, closed: true, show: false }]);
  mannequinAI(s, B, [0, 0.1, -10], 0, 'Student 1', { route: 'StuRoute1', caughtMsg: 'class caught', scale: 0.75, speed: 4, script: stu, start: 'Patrol' });
  mannequinAI(s, B, [8, 0.1, -27], 0, 'Student 2', { route: 'StuRoute2', caughtMsg: 'class caught', scale: 0.75, speed: 4, script: stu, start: 'Patrol' });
  mannequinAI(s, B, [0, 0.1, -46], 0, 'Teacher 1', { route: 'TeaRoute1', caughtMsg: 'class caught', scale: 1.3, speed: 3, color: '#ff8fa3', script: tea, start: 'Frozen' });
  mannequinAI(s, B, [-8, 0.1, -5], 0, 'Teacher 2', { route: 'TeaRoute2', caughtMsg: 'class caught', scale: 1.3, speed: 3, color: '#ff8fa3', script: tea, start: 'Frozen' });
  for (let z = -54; z <= 0; z += 9) B.light('Hall Light', [0, 5.5, z], 'point', '#e0e1dd', 0.7, 12);
  // the end of the corridor: the giant mannequin
  zone('at final door', [0, 1.5, -54], [7, 3, 1.5]);
  B.spot('StruggleSpot', [0, 1.3, -55]); B.spot('BigStart', [0, 0.1 + 2.0, -59.5]); B.spot('BigClose', [0, 2.1, -55.4]); B.spot('BigFallen', [0, 0.8, -59]);
  const bigM = mannequin(s, B, [0, 0.1, -59.5], 0, 2, 'BigMannequin', '#ffb4a2');
  bigM.components.push(COL({ shape: 'capsule' }), { type: 'Interactable', prompt: 'PUSH!', range: 3.5 }, scr(big));
  B.shot('Shot Big', [1.5, 2.2, -53]);
  cutscene(p, 'The Big One', [
    { type: 'move', object: 'Player', to: 'StruggleSpot', mode: 'teleport' },
    { type: 'camera', move: 'cut', camera: 'Shot Big', target: 'BigMannequin', seconds: 0 }, { type: 'sound', name: 'slam' }, { type: 'shake', strength: 0.3, seconds: 0.5 },
    { type: 'say', speaker: '', text: 'The biggest one of all blocks the exit. It reaches for you…', seconds: 2.6 },
    { type: 'camera', move: 'player', seconds: 0.5 }
  ]);
  B.spot('ClassStart', [0, 1.3, 3]);
  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.3, 3], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* =====================================================================
 * SCENE 9: THE DREAM BASEMENT
 * ===================================================================== */
function buildDreamBasement(p, S, common) {
  const s = scene(p, 'Dream Basement', { sky: 'night', fog: true, fogDensity: 0.05, fogColor: '#07050c', ambient: 0.2, gravity: -18 });
  const B = builder(s);
  const story = S('Dream basement story', DB_STORY), gb = S('Grimsby (dream)', DB_GRIMSBY);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  B.light('Moon', [0, 40, 0], 'sun', '#6c63ff', 0.12, 12, { rot: [60, 20, 0] });
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  const H = 3.4, FL = '#2b2d31', CON = '#3d3a4b';
  const floor = (x0, x1, z0, z1) => { B.box('Floor', [(x0 + x1) / 2, -0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], FL, null, { mr: { pattern: 'tiles', tiling: 0.4 } }); B.box('Ceiling', [(x0 + x1) / 2, H + 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], '#1b1a22', null, { noCol: true }); };
  const wallX = (x0, x1, z) => B.box('Wall', [(x0 + x1) / 2, H / 2, z], [x1 - x0, H, 0.3], CON, null, { mr: { pattern: 'bricks', tiling: 0.5 } });
  const wallZ = (z0, z1, x) => B.box('Wall', [x, H / 2, (z0 + z1) / 2], [0.3, H, z1 - z0], CON, null, { mr: { pattern: 'bricks', tiling: 0.5 } });
  // the hall where the Gloom roams: wide, with pillars and crates to sneak around
  floor(-10, 10, -30, 4); wallX(-10, -1.5, 4); wallX(1.5, 10, 4); floor(-1.5, 1.5, 4, 11); wallZ(4, 11, -1.5); wallZ(4, 11, 1.5); wallX(-1.5, 1.5, 11); wallZ(-30, 4, -10); wallZ(-30, 4, 10); wallX(-10, -2, -30); wallX(2, 10, -30);
  for (const [x, z] of [[-5, -6], [5, -6], [-5, -18], [5, -18], [0, -12]]) B.box('Pillar', [x, H / 2, z], [1.2, H, 1.2], '#4a4458');
  for (const [x, z] of [[-8, -2], [7.5, -10], [-7.5, -24], [8, -26], [-2, -27]]) B.box('Crate', [x, 0.6, z], [1.4, 1.2, 1.4], '#6d4c41', null, { mr: { pattern: 'planks' } });
  B.obj('GloomRoute', [{ type: 'Path', points: [[-6, 0.4, -8], [6, 0.4, -8], [7, 0.4, -16], [6, 0.4, -26], [-6, 0.4, -26], [-7, 0.4, -16]], smooth: false, closed: true, show: false }]);
  const gl = gloom(B, [6, 1.4, -24], 0, { name: 'Gloom', ai: true });
  Object.assign(gl.components.find(c => c.type === 'AIBrain'), { start: 'Patrol', smart: true, unstick: true, sight: 9, fov: 120, hearing: 4, caughtSound: 'ghost', caughtStyle: 'fade', nearMusic: 'horror', nearRange: 8, states: [
    { name: 'Patrol', action: 'patrol', target: 'GloomRoute', speed: 1.8, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 3.6, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'gloom caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Patrol' }, { when: 'lost', value: 3, then: 'goto', to: 'Patrol' }] }
  ] });
  for (const z of [-4, -16, -26]) B.light('Dim Bulb', [0, 3, z], 'point', '#9d8df1', 0.55, 9);
  // the corridor with the tall fence (double jump)
  floor(-2, 2, -52, -30); wallZ(-52, -30, -2); wallZ(-52, -30, 2);
  zone('fence near', [0, 1, -34], [3.6, 2, 1]);
  B.box('Tall Fence', [0, 1.25, -40], [4, 2.5, 0.2], '#868e96', null, { mr: { pattern: 'grid', style: 'metal' } });
  B.box('Fence Top', [0, 2.55, -40], [4, 0.1, 0.4], '#495057', null, { noCol: true });
  B.spot('DbFence', [0, 1.3, -37]);
  B.light('Fence Bulb', [0, 3, -40], 'point', '#ff6b6b', 0.7, 8);
  // the final room: Mr. Grimsby, the door
  floor(-6, 6, -64, -52); wallX(-6, 6, -64); wallZ(-64, -52, -6); wallZ(-64, -52, 6); wallX(-6, -2, -52); wallX(2, 6, -52);
  zone('final hall', [0, 1, -54], [3.6, 2, 1]);
  const nb = grimsby(B, [0, 1.3, -61], 180, { start: 'Calm', caughtMsg: 'db grabbed', music: 'chase', style: 'turn', shout: 'NOT ANOTHER STEP!' });
  nb.components.push(scr(gb));
  B.obj('FinalDoor', [MR('cube', '#3d2b1f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'slide', openBy: 'none', locked: true, slide: 2.4, sound: 'creak' }], { position: [0, 1.5, -63.8], scale: [2.2, 3, 0.2] });
  B.light('Final Lamp', [0, 3, -58], 'point', '#ffb703', 0.8, 10);
  // the long hallway and the door with three locks (now it opens)
  floor(-2, 2, -110, -64); wallZ(-110, -64, -2); wallZ(-110, -64, 2); wallX(-2, 2, -110.2);
  for (let z = -70; z > -106; z -= 8) B.light('Hall Bulb', [0, 3, z], 'point', '#cdb4db', 0.5, 9);
  zone('three locks', [0, 1, -100], [3.6, 2, 1]);
  B.obj('ThreeLockDoor', [MR('cube', '#3d2b1f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', openBy: 'none', locked: true, sound: 'creak' }], { position: [0, 1.6, -108], scale: [3.6, 3.2, 0.3] });
  [['Lock Red', '#e63946', 2.4], ['Lock Blue', '#4361ee', 1.6], ['Lock Green', '#2dc653', 0.8]].forEach(([n, c, y]) => B.obj(n, [MR('cube', c, { style: 'shiny' })], { position: [0.8, y, -107.8], scale: [0.35, 0.4, 0.15] }));
  B.box('White Beyond', [0, 1.6, -109.6], [3.6, 3.2, 0.1], '#ffffff', null, { noCol: true, mr: { style: 'glow' } });
  zone('into the white', [0, 1, -109], [3, 2, 1.2]);
  B.spot('DbStart', [0, 1.3, 9]);
  B.light('Stair Bulb', [0, 3, 8], 'point', '#9d8df1', 0.5, 7);
  B.obj('Player', [PLAYER({ flashlight: 'toggle' }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.3, 9], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* =====================================================================
 * SCENE 10: THE GIANT (finale)
 * ===================================================================== */
function buildGiant(p, S, common) {
  const s = scene(p, 'The Giant', { sky: 'day', fog: true, fogDensity: 0.0022, fogColor: '#ffffff', ambient: 1.1, gravity: -18 });
  const B = builder(s);
  const lower = S('Giant lowers', GI_LOWER), story = S('Finale story', GI_STORY), fire = S('Firework launcher', GI_FIRE), cart = S('Coaster cart', GI_CART), pitch = S('Giant pitching machine', GI_PITCH), sw = S('Ladder switch', GI_SWITCH);
  const zone = (msg, pos, size, once) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: once !== false })], { position: pos, scale: size });
  B.light('White Sun', [0, 80, 0], 'sun', '#ffffff', 1.1, 12, { rot: [50, 30, 0] });
  B.obj('Game Rules', [scr(story), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 5, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.box('White Floor', [0, -0.5, -20], [400, 1, 400], '#f8f9fa');
  // the little room you start in (its walls get torn away)
  const walls = [['Room Wall N', [0, 1.6, -3], [6, 3.2, 0.3]], ['Room Wall E', [3, 1.6, 0], [0.3, 3.2, 6]], ['Room Wall W', [-3, 1.6, 0], [0.3, 3.2, 6]], ['Room Wall S', [0, 1.6, 3], [6, 3.2, 0.3]], ['Room Roof', [0, 3.3, 0], [6.4, 0.2, 6.4]]];
  walls.forEach(([n, pos, sc], i) => { B.obj(n, [MR('cube', '#cdb4db', { pattern: 'stripes' }), COL()], { position: pos, scale: sc }); B.spot(n + ' Gone', [pos[0] * 30 + (i - 2) * 20, 60 + i * 10, pos[2] * 30 - 40]); });
  B.box('Room Window', [0, 1.8, -2.84], [1.6, 1.2, 0.05], '#9fd8ff', null, { noCol: true, mr: { opacity: 0.5 } });
  // THE GIANT, and the little house on his back
  const G = B.char('janitor', { name: 'Giant', color: GRIMSBY_COLOR, physics: false }, [0, 13.5, -70], 0);
  G.transform.scale = [12, 12, 12]; G.components.push({ type: 'Accessory', kind: 'mustache', color: '#3d2b1f' }, scr(lower, { spot: 'GiantLow', talk: true }));
  for (let i = 1; i <= 3; i++) { B.spot('GiantLow' + i, [0, 13.5 - i * 3.2, -70 + i * 3]); B.spot('HouseLow' + i, [0, 24 - i * 4.6, -78 + i * 4.2]); }
  B.spot('GiantFace', [0, 23, -62]);
  const bh = B.box('BackHouse', [0, 24, -78], [5, 4, 5], '#e9c46a', [scr(lower, { spot: 'HouseLow', talk: false })], { mr: { pattern: 'bricks' } });
  B.box('Back House Roof', [0, 2.6 / 4 + 0.5, 0], [1.1, 0.4, 1.1], '#9b2226', null, { shape: 'ramp', parent: bh, noCol: true });
  B.box('Back House Door', [0, -0.15, 0.51], [0.3, 0.55, 0.02], '#6b3d1f', null, { parent: bh, noCol: true });
  B.obj('House Door Zone', [COL({ isTrigger: true }), scr(common.zone, { message: 'in back house', once: true })], { position: [0, 0, 0.75], scale: [0.8, 1, 0.5] }, bh);
  // the toaster launcher → the green platforms → the switch → the ladder → the top platform with three machines
  B.box('Giant Toaster', [0, 1.6, -27], [4, 3.2, 3], '#adb5bd', null, { mr: { style: 'metal' } });
  B.obj('Toaster Slot', [MR('cube', '#e9c46a'), COL(), { type: 'Bouncy', power: 20 }], { position: [0, 3.25, -27], scale: [2.6, 0.15, 1.2] });
  B.box('Toaster Lever', [2.2, 2, -27], [0.4, 0.3, 0.6], '#212529', null, { noCol: true });
  B.box('Green Platform', [0, 8, -36.5], [12, 0.6, 13], '#2dc653'); B.box('Green Platform', [9, 8, -40], [6, 0.6, 6], '#2dc653');
  B.obj('Ladder Switch', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the switch', range: 2.4 }, scr(sw)], { position: [10.5, 9.2, -41.5], scale: [0.15, 0.8, 0.15] });
  B.obj('GiantLadder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [9, -40, -43], scale: [1.4, 9, 0.2] });
  B.spot('GiantLadderSpot', [9, 12.8, -43.1]);
  B.box('Top Platform', [0, 17, -46], [22, 0.6, 7], '#ff006e');
  // machine 1: fireworks
  B.obj('Firework Launcher', [MR('cube', '#3a0ca3', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Light the firework', range: 2.6 }, scr(fire)], { position: [-8, 18, -46], scale: [1.4, 1.4, 1.4] });
  B.obj('Firework', [MR('cone', '#ff006e', { style: 'glow' })], { position: [-8, 19.4, -46], scale: [0.6, 1.4, 0.6] });
  // machine 2: pitching machine + big ball
  B.box('Pitcher', [0, 18.2, -48], [2, 1.8, 2], '#adb5bd', [scr(pitch)], { mr: { style: 'metal' } });
  B.obj('Ball Plate', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', minSize: 0.6, who: 'objects', message: 'ball loaded', offMessage: '' }], { position: [0, 17.35, -45.8], scale: [1.4, 0.08, 1.4] });
  B.obj('BigBall', [MR('sphere', '#4361ee', { style: 'shiny' }), COL({ shape: 'sphere' }), RB(3), { type: 'Carryable', throwForce: 8, hold: 1.6, noisy: true }], { position: [4, 18, -44], scale: [0.9, 0.9, 0.9] });
  // machine 3: the coaster cart
  B.box('Coaster Rail', [9, 17.4, -55], [0.6, 0.2, 16], '#6c757d', null, { noCol: true });
  B.obj('Coaster Cart', [MR('cube', '#ffbe0b', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Push the cart', range: 2.6 }, scr(cart)], { position: [9, 17.9, -47.5], scale: [1.6, 1, 2] });
  B.spot('CartEnd', [9, 16, -63]);
  B.light('Arena Light', [0, 30, -40], 'point', '#ffffff', 0.6, 60);
  // ===== the memory house: protect your younger self (far away) =====
  const X = 300;
  B.box('Memory Floor', [X, 0.05, 0], [30, 0.1, 30], '#c9a77c', null, { mr: { pattern: 'planks', tiling: 0.4 } });
  for (const [x, z, w, d] of [[X, 15, 30, 0.3], [X, -15, 30, 0.3], [X - 15, 0, 0.3, 30], [X + 15, 0, 0.3, 30]]) B.box('Memory Wall', [x, 2, z], [w, 4, d], '#cdb4db', null, { mr: { pattern: 'dots', tiling: 0.4 } });
  for (const [x, z, w, d] of [[X - 4, 4, 0.3, 14], [X + 5, -5, 14, 0.3], [X + 6, 8, 0.3, 10]]) B.box('Inner Wall', [x, 2, z], [w, 4, d], '#b8a1d9');
  B.box('Toy Pile', [X - 9, 0.6, -8], [3, 1.2, 3], '#ffbe0b'); B.box('Couch', [X + 9, 0.5, 11], [4, 1, 1.6], '#6b8f71'); B.box('Low Gap Wall', [X, 2.6, -10], [6, 2.8, 0.3], '#b8a1d9'); B.box('Ramp', [X + 10, 0.6, -10], [3, 0.2, 5], '#8a5a3c', null, { rot: [-15, 0, 0] });
  B.light('Memory Lamp', [X, 3.6, 0], 'point', '#ffe8c2', 1, 30);
  B.spot('HouseStart', [X - 10, 1.3, 10]);
  const young = B.char('kid', { name: 'YoungYou', color: '#ff4f5a', physics: false }, [X - 10, 0.85, 4], 0); young.transform.scale = [0.75, 0.75, 0.75];
  const spots = [[X - 10, 4, X - 10, -12, X - 10, 0], [X + 2, 10, X + 12, 0, X + 4, 6], [X + 10, -10, X - 2, -13, X + 6, -11], [X - 8, -4, X + 2, 2, X - 3, -1.5], [X + 10, 4, X + 10, 13, X + 10, 8]];
  spots.forEach(([yx, yz, gx, gz, px, pz], i) => { B.spot('Young' + (i + 1), [yx, 0.85, yz]); B.spot('GloomStart' + (i + 1), [gx, 1.4, gz]); B.spot('Protect' + (i + 1), [px, 0.6, pz]); });
  B.obj('ProtectZone', [MR('cylinder', '#ffd60a', { style: 'glow', opacity: 0.6 }), COL({ isTrigger: true }), scr(common.zone, { message: 'protected', once: false })], { position: [X, -20, 0], scale: [2.2, 0.1, 2.2] });
  const gl = gloom(B, [X, -20, 20], 0, { name: 'Gloom' });
  B.spot('GloomAway', [X, -30, 30]);
  // ===== the white space: the shack, the green door =====
  const W = -300;
  B.spot('WhiteStart', [W, 1.3, 20]);
  B.box('Shack', [W + 8, 1.6, 0], [4, 3.2, 4], '#a68a64', null, { mr: { pattern: 'planks' } });
  B.box('Shack Window', [W + 6, 1.8, 0], [0.1, 1, 1.4], '#9fd8ff', null, { noCol: true, mr: { opacity: 0.4 } });
  B.char('janitor', { name: 'Old Grimsby', color: GRIMSBY_COLOR, physics: false }, [W + 7.2, 1.0, -0.6], -90).transform.scale = [0.9, 0.8, 0.9];
  gloom(B, [W + 8.6, 1.2, 0.8], -90, { name: 'Shack Gloom' });
  B.box('Green Door Frame', [W, 2, -8], [3, 4, 0.4], '#2dc653', null, { mr: { style: 'glow' } });
  B.box('Green Door', [W, 1.6, -7.75], [2, 3.2, 0.1], '#1b4332', null, { noCol: true });
  zone('green door', [W, 1.5, -7], [3, 3, 1.5]);
  // waking up on the couch at home
  const Hx = -150;
  B.box('Home Floor', [Hx, 0.05, 0], [12, 0.1, 12], '#a89070'); for (const [x, z, w, d] of [[Hx, 6, 12, 0.3], [Hx, -6, 12, 0.3], [Hx - 6, 0, 0.3, 12], [Hx + 6, 0, 0.3, 12]]) B.box('Home Wall', [x, 1.6, z], [w, 3.2, d], '#7fb5b0');
  B.box('Home Couch', [Hx - 3, 0.55, 3], [3, 0.8, 1], '#6b8f71'); B.box('Suitcase Open', [Hx + 2, 0.15, -2], [1, 0.1, 1.4], '#9d0208'); B.box('Clothes', [Hx + 2.3, 0.3, -2.2], [0.6, 0.2, 0.5], '#ffd166', null, { noCol: true }); B.box('Toy Ball', [Hx + 1.6, 0.3, -1.6], [0.35, 0.35, 0.35], '#ff4f5a', null, { shape: 'sphere', noCol: true });
  B.light('Home Lamp', [Hx, 2.8, 0], 'point', '#ffe8c2', 1, 12);
  B.spot('CouchSpot', [Hx - 3, 1.3, 1.5]); B.shot('Shot Couch', [Hx + 3, 2.2, 4]); B.shot('Shot Suitcase', [Hx + 3.5, 1.6, 0]);
  // cutscenes
  B.shot('Shot Room', [0, 1.6, 1.8]); B.shot('Shot Wide', [14, 10, 12]);
  cutscene(p, 'The Giant Wakes', [
    { type: 'camera', move: 'cut', camera: 'Shot Room', target: 'Room Window', seconds: 0 },
    { type: 'say', speaker: '', text: 'An empty room. A window. And outside… nothing but white.', seconds: 2.6 },
    { type: 'sound', name: 'growl' }, { type: 'shake', strength: 0.4, seconds: 1.4 },
    { type: 'say', speaker: 'Giant', text: 'RRRRAAAAAARGH!', seconds: 1.6 },
    { type: 'sound', name: 'boom' },
    { type: 'move', object: 'Room Wall N', to: 'Room Wall N Gone', mode: 'arc', height: 20, seconds: 1.2, together: true }, { type: 'move', object: 'Room Wall E', to: 'Room Wall E Gone', mode: 'arc', height: 20, seconds: 1.2, together: true },
    { type: 'move', object: 'Room Wall W', to: 'Room Wall W Gone', mode: 'arc', height: 20, seconds: 1.2, together: true }, { type: 'move', object: 'Room Wall S', to: 'Room Wall S Gone', mode: 'arc', height: 20, seconds: 1.2, together: true },
    { type: 'move', object: 'Room Roof', to: 'Room Roof Gone', mode: 'arc', height: 25, seconds: 1.2 },
    { type: 'camera', move: 'glide', camera: 'Shot Wide', target: 'Giant', seconds: 2.5, ease: 'smooth' },
    { type: 'title', small: 'FINALE', text: 'The Giant', seconds: 3 },
    { type: 'say', speaker: '', text: 'He\'s ENORMOUS… and there\'s a little house on his back.', seconds: 2.6 },
    { type: 'camera', move: 'player', seconds: 1 }
  ]);
  cutscene(p, 'Waking Up', [
    { type: 'fade', to: 'white', seconds: 1.5 }, { type: 'music', name: 'lullaby' },
    { type: 'move', object: 'Player', to: 'CouchSpot', mode: 'teleport' },
    { type: 'camera', move: 'cut', camera: 'Shot Couch', target: 'Home Couch', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 2 },
    { type: 'say', speaker: '', text: 'You wake up on the old couch. Morning light. Birds outside.', seconds: 3 },
    { type: 'say', speaker: '', text: 'For the first time in years, the street outside doesn\'t look scary at all.', seconds: 3 },
    { type: 'camera', move: 'glide', camera: 'Shot Suitcase', target: 'Suitcase Open', seconds: 2 },
    { type: 'sound', name: 'thud' }, { type: 'say', speaker: '', text: 'Your suitcase pops open. On top: a little red ball.', seconds: 3 },
    { type: 'fade', to: 'black', seconds: 1.5 },
    { type: 'title', small: 'ANGRY NEIGHBOUR 2', text: 'The Red Door', seconds: 3.5 },
    { type: 'title', small: 'THANKS FOR PLAYING', text: 'Now make it yours: every rule is a script!', seconds: 4 }
  ], { then: 'win', thenValue: 'You faced the Gloom. THE END. 🎉', skippable: true });
  B.obj('Player', [PLAYER({ walkSpeed: 4.8, runSpeed: 8 }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0, 1.3, 0.5], rotation: [0, 180, 0] }).tag = 'Player';
  void gl; void young;
  return s;
}

/* =====================================================================
 * PUTTING IT TOGETHER
 * ===================================================================== */
function angryNeighbour2() {
  const p = project('Angry Neighbour 2: The Red Door');
  const S = (n, c) => script(p, n, c);
  const common = { keeper: S('Abilities keeper', KEEPER), zone: S('Trigger zone', ZONE), aside: S('Slide aside', MOVE_ASIDE), press: S('Press E', PRESS) };
  buildAct1(p, S, common);
  buildBasement(p, S, common);
  buildAct2(p, S, common);
  buildAct3Intro(p, S, common);
  buildDream(p, S, common);
  buildMart(p, S, common);
  buildPantry(p, S, common);
  buildClassroom(p, S, common);
  buildDreamBasement(p, S, common);
  buildGiant(p, S, common);
  p.game = THEME('#e63946', '#2a1a40');
  p.notes = 'Angry Neighbour 2: The Red Door. 10 scenes: Maple Street → The Basement → Locked In → Years Later → The Dream House (+ Nightmare Mart, Nightmare Pantry, Nightmare Classroom) → Dream Basement → The Giant. Jump straight to a scene with the scene list to test it. New in Fizz: AI Brain chase music, caught sounds and caught styles; abilities glide, crouchHide and shove; items that stay behind when the scene changes.';
  p.shot = { pos: [12, 4, 4], look: [0, 3, -20] };
  return p;
}

TP.list.push({ id: 'angryneighbour2', name: 'Angry Neighbour 2: The Red Door', tag: 'Full game · Stealth · 10 scenes', blurb: 'A scream across Maple Street. A red padlock. A neighbour with a secret. Break into Mr. Grimsby\'s house with stacked boxes and a fan puzzle, escape his walled yard past the Croc-o-Matic, then come back years later to a Dream House full of Nightmares… and a giant. Four acts, ten scenes, every rule a script.', build: angryNeighbour2 });
})();
