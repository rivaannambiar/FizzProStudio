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
  ai.ladders = true; ai.vault = true;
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
    if not actTipShown
        actTipShown = yes
        wait 6
        showMessage "🎬 Press J any time to jump to a different act", 4
    end
end

# 🎬 ACT SWITCHER: press J to jump to any act
global actTipShown = no
global step = 0
global gotRedKey = no
global upstairs = no
global power = yes
global gateB = no
global chaseOn = no
global breakerOn = yes
global genOn = no
global bricksOpen = no
global cellOpen = no
global levers = 0
global drained = no
global escaped = no
global packed = no
global sawGloom = no
global answered = no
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
global finalDone = no

function abilities(on)
    hasCrouchHide = on
    hasDoubleJump = on
    hasShove = on
    hasGlide = on
end

function dreamFlags(on)
    martDone = on
    pantryDone = on
    classDone = on
    boardsOff = on
    cardIn = on
    magnetOff = on
    freezerOff = on
    iceMelted = on
    dreamSpawn = ""
end

when key pressed "j"
    pick = choose("🎬 Jump to which act?", ["Act 1: Maple Street", "Act 1: The Basement", "Act 2: Locked In", "Act 3: Years Later", "Act 3: The Dream House", "Act 3: Dream Basement", "Finale: The Giant", "🌐 Online: Grimsby vs Kids", "Keep playing"])
    if pick == "Keep playing"
        return
    end
    if pick == "Act 1: Maple Street"
        step = 0
        gotRedKey = no
        upstairs = no
        abilities(no)
        go = "Maple Street"
    elif pick == "Act 1: The Basement"
        breakerOn = yes
        genOn = no
        bricksOpen = no
        chaseOn = no
        abilities(no)
        go = "The Basement"
    elif pick == "Act 2: Locked In"
        cellOpen = no
        levers = 0
        drained = no
        escaped = no
        abilities(no)
        go = "Locked In"
    elif pick == "Act 3: Years Later"
        packed = no
        sawGloom = no
        answered = no
        abilities(no)
        go = "Years Later"
    elif pick == "Act 3: The Dream House"
        abilities(no)
        dreamFlags(no)
        go = "The Dream House"
    elif pick == "Act 3: Dream Basement"
        abilities(yes)
        dreamFlags(yes)
        go = "Dream Basement"
    elif pick == "Finale: The Giant"
        abilities(yes)
        dreamFlags(yes)
        finalDone = no
        go = "The Giant"
    else
        abilities(no)
        go = "Online: Maple Street"
    end
    stopCutscene
    fadeOut 0.5
    wait 0.6
    loadScene go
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
# The messages come from trigger zones, items, doors and the other scripts.
global step = 0
global caught = 0
global lastCaught = -10
global gotRedKey = no
global upstairs = no
global c1 = 4
global c2 = 7
global c3 = 2

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    # a new secret code every game
    c1 = random(1, 9)
    c2 = random(0, 9)
    c3 = random(0, 9)
    setComponent GlowWriting, "Popup", "text", "Numbers painted in glow-in-the-dark paint: {c1} … {c2} … {c3}. Who would hide numbers in a kid's room?"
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
        objective("Sneak onto his porch and peek through the big living room window")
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
        objective("Get into his house! The doors are locked… try the kitchen window at the back, or the porch roof")
        showMessage "Boxes are in your garage and his backyard. E picks one up, E puts it down, click throws it.", 6
    end
end

when message "on roof"
    if step == 3 and not upstairs
        objective("Break the window above the porch: throw something hard at it (the old TV in your living room!)")
    end
end

when message "upstairs window broke"
    showMessage "CRASH! That was loud…", 2
end

when message "entered house"
    if step == 3
        step = 4
        objective("You're in! The stairs are boarded up. Find something to pry the boards off… or get upstairs another way")
    end
end

when message "got shed key"
    objective("A SHED KEY! The shed is in his backyard")
end

when message "got crowbar"
    objective("A CROWBAR! Pry the boards off the stairs (E)")
end

when message "boards off"
    objective("The stairs are open. Look around upstairs")
end

when message "upstairs"
    if not upstairs
        upstairs = yes
        step = 5
        objective("Upstairs! There's a key box in the storage room… but what's the code?")
    end
end

when message "kids lights off"
    if not gotRedKey
        showMessage "In the dark, something on the wall is GLOWING…", 3
    end
end

when message "got red key"
    gotRedKey = yes
    objective("The RED KEY! The red door is downstairs, in the hall")
end

when message "red door open"
    objective("Stairs down… what is he hiding down there?")
end

when message "washer moved"
    showMessage "The washing machine was a secret door!", 3
    objective("Go through the secret door")
end

when message "fake window broke"
    showMessage "That window is just a PAINTING… and there's a hole behind it!", 3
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
        showMessage "Hint: walk up onto his porch, right up to the big window.", 4
    elif step == 3
        showMessage "Hint: put a box under the kitchen window at the back and jump in. Or climb the yellow shelf by the porch with a box and jump onto the porch roof.", 6
    elif step == 4
        showMessage "Hint: check the drawers in his bedroom for a key. Something in his shed could pry boards off.", 5
    elif not gotRedKey
        showMessage "Hint: turn OFF the light in the kids' room and look at the walls. Then set the 3 dials under the key box.", 6
    else
        showMessage "Hint: the red door is in the hall downstairs, next to the stairs.", 4
    end
end
`;
const A1_BRAIN = `# 🧠 Mr. Grimsby, Act 1. His AI Brain does the walking, seeing and chasing:
# this script adds what he says and where he goes after big moments.
# He never leaves his side of the street ("Stays inside: Grimsby Side" on his AI Brain).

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
    say "WHAT WAS THAT?! My window!", 2.5
end

when message "boards off"
    say "Who's been messing with my stairs?!", 2.5
end

every 35 seconds
    if chance(40)
        say pick(["Nobody goes in the basement. NOBODY.", "Where did I put that key…", "Darn kids.", "Quiet… too quiet.", "That boy saw too much."]), 3
    end
end
`;
const A1_DIAL = `# 🔢 A dial under the key box: E turns it to the next number. Its name ("Dial 1", "Dial 2", "Dial 3") says which one it is.
global dial1 = 0
global dial2 = 0
global dial3 = 0
when interact
    d = 0
    if me.name == "Dial 1"
        dial1 = (dial1 + 1) % 10
        d = dial1
    elif me.name == "Dial 2"
        dial2 = (dial2 + 1) % 10
        d = dial2
    else
        dial3 = (dial3 + 1) % 10
        d = dial3
    end
    turn 0, 0, 36
    playSound "click"
    say "{d}", 0.8
end
`;
const A1_KEYBOX = `# 🔒 The key box: opens when the three dials show the secret code.
opened = no
when interact
    if opened
        return
    end
    if dial1 == c1 and dial2 == c2 and dial3 == c3
        opened = yes
        playSound "unlock"
        KeyBoxDoor.goTo KeyBoxOpen.position
        RedKey.goTo RedKeySpot.position
        showMessage "CLICK! The key box opened!", 2
    else
        playSound "buzz"
        showMessage "🔒 {dial1} {dial2} {dial3}… wrong code.", 2
    end
end
`;
const A1_LIGHT = `# 💡 The kids' room light switch. In the dark, the glowing numbers show.
on = yes
when interact
    on = not on
    playSound "switch"
    turn 0, 0, 180
    if on
        setComponent KidsLamp, "Light", "brightness", 1.1
        GlowWriting.goTo GlowHidden.position
        broadcast "kids lights on"
    else
        setComponent KidsLamp, "Light", "brightness", 0
        GlowWriting.goTo GlowSpot.position
        broadcast "kids lights off"
    end
end
`;
const A1_BOARDS = `# 🪵 Boards nailed over the stairs. A crowbar pries them off.
done = no
when interact
    if done
        return
    end
    if has("Crowbar")
        done = yes
        playSound "crackle"
        shake 0.15, 0.3
        glideTo BoardsGone.position, 0.4
        broadcast "boards off"
    else
        showMessage "Nailed shut. You need something to pry the boards off.", 2.5
    end
end
`;
const A1_DRAWER = `# 🗄 His chest of drawers.
searched = no
when interact
    if searched
        showMessage "Just socks.", 1.5
        return
    end
    searched = yes
    playSound "click"
    give "Shed Key", 1
    showMessage "🗝 A little key with a tag: SHED.", 2.5
    broadcast "got shed key"
end
`;
const A1_HATCH = `# 🪜 The attic hatch: pull the cord and the ladder comes down.
open = no
when interact
    if open
        return
    end
    open = yes
    playSound "creak"
    AtticHatch.goTo AtticHatchOpen.position
    AtticLadder.goTo AtticLadderSpot.position
    broadcast "attic open"
end
`;
const A1_WINDOW = `# 🪟 Peek through the living room window (walk up to it).
when touch "Player"
    broadcast "peek"
end
`;

/* =====================================================================
 * SCENE 1: MAPLE STREET (prologue + Act 1)
 * Big lots, a wide street, and two proper houses. Mr. Grimsby's house:
 *   ground floor: hall (boarded stairs + red door), living room, kitchen, bedroom, bathroom
 *   upstairs: kids' room (light switch + glowing code), storage room (key box + attic hatch), study, junk room
 *   attic, porch with a roof you can climb onto, backyard with a tool shed
 *   under it all: the utility room, the washing machine, the hidden room, the FAKE window
 * ===================================================================== */
/* ---------------- 🌐 ONLINE: one player is Mr. Grimsby, the others are kids ---------------- */
const ON_RULES = `# 🌐 ONLINE MODE: one player is MR. GRIMSBY, everyone else is a KID.
# Kids: find the RED KEY in his house and open the RED DOOR. Grimsby: catch them!
# Grimsby's keys: E catch · Q place a camera · V look through cameras · click throw a tomato
#                 Z exercise (run faster) · X sleep · T watch TV (see your cameras)
global meGrimsby = no
global gameOn = no
global catches = 0
global cams = []
global camView = 0
global timeLeft = 480
global sleeping = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    spot = []
    playMusic "mystery", 0.3
    objective("Make a room (or join one with a code). One of you is MR. GRIMSBY!")
end

when message "game start"
    gameOn = yes
    c1 = sharedRandom(1, 9)
    c2 = sharedRandom(0, 9)
    c3 = sharedRandom(0, 9)
    setComponent GlowWriting, "Popup", "text", "Numbers painted in glow-in-the-dark paint: {c1} … {c2} … {c3}."
    if myRole() == "Mr. Grimsby"
        meGrimsby = yes
        setMyLook "janitor", "#5b6b8c", 1.25
        Player.goTo NeighbourHome.position
        playCutscene "You Are Grimsby"
        objective("You are MR. GRIMSBY! E = catch a kid · Q = camera · V = view cameras · click = tomato · Z exercise · X sleep · T TV")
    else
        setMyLook "kid"
        Player.goTo KidStart.position
        playCutscene "You Are A Kid"
        objective("You're a KID! Get the RED KEY from his house and open the RED DOOR. Don't get caught!")
    end
end

# ---------- the clock: 8 minutes of REAL time from the start (a paused window catches up by itself) ----------
global endAt = 0
when message "game start"
    endAt = realSeconds() + 480
end
every 1 seconds
    if gameOn
        t = floor(endAt - realSeconds())
        if t <= 0
            t = 0
            if meGrimsby
                gameOn = no
                sendOnline "grimsby wins", 0
                win "Time's up! The kids never got through the red door."
            end
        end
        if t >= 0
            mins = floor(t / 60)
            secs = t - mins * 60
            pad = ""
            if secs < 10
                pad = "0"
            end
            Timer.text = "⏱ " + mins + ":" + pad + secs
        end
    end
end

# ---------- Grimsby: catch ----------
when key pressed "e"
    if meGrimsby and gameOn and not sleeping
        who = nearestOnlinePlayer(2.6)
        if who != ""
            catches = catches + 1
            sendOnline "caught", who
            playSound "gotcha"
            playCutscene "Got One"
            showMessage "😠 GOTCHA, " + who + "! (" + catches + " catches)", 3
            if catches >= 8
                gameOn = no
                sendOnline "grimsby wins", 0
                win "You caught them 8 times! Nobody gets into YOUR basement."
            end
        end
    end
end

when message "caught" with who
    if who == myName()
        playSound "grab"
        playCutscene "Caught!"
    elif not meGrimsby
        showMessage "😱 " + who + " got caught!", 2.5
    end
end

# ---------- Grimsby: cameras ----------
when key pressed "q"
    if meGrimsby and gameOn
        if cams.length >= 4
            showMessage "📷 You already placed 4 cameras.", 2
            return
        end
        p = Player.position
        c = spawn("Spy Camera", (p.x, p.y + 1.1, p.z))
        cams.add(c)
        sendOnline "camera placed", [p.x, p.y + 1.1, p.z]
        playSound "click"
        showMessage "📷 Camera " + cams.length + " placed. Press V (or T at the TV) to look through it.", 3
    end
end

when message "camera placed" with spot
    at = spot
    if not meGrimsby
        spawn("Spy Camera", (at[1], at[2], at[3]))
        showMessage "📷 Grimsby put up a camera somewhere…", 2.5
    end
end

function nextCamera()
    if cams.length == 0
        showMessage "📷 No cameras yet. Press Q to place one.", 2
        return
    end
    camView = camView + 1
    if camView > cams.length
        camView = 0
        playerCamera
        showMessage "Back to your own eyes.", 1.5
    else
        useCamera cams[camView], 0, yes
        showMessage "📷 Camera " + camView + " of " + cams.length + " (V = next)", 2
    end
end

when key pressed "v"
    if meGrimsby and gameOn
        nextCamera()
    end
end

# ---------- Grimsby: tomatoes ----------
when mouse pressed
    if meGrimsby and gameOn and not sleeping
        throwOnline "Tomato", 17
        playSound "whoosh"
    end
end

# ---------- Grimsby: exercise, sleep, watch TV ----------
when key pressed "z"
    if meGrimsby and gameOn and not sleeping
        sendOnline "emote", "💪 Mr. Grimsby is doing his exercises… he'll be FAST for a bit!"
        showMessage "💪 One, two! One, two! You feel FAST (15 s).", 3
        setComponent Player, "PlayerController", "walkSpeed", 6.4
        setComponent Player, "PlayerController", "runSpeed", 9.5
        wait 15
        setComponent Player, "PlayerController", "walkSpeed", 4.2
        setComponent Player, "PlayerController", "runSpeed", 7
        showMessage "Phew. Back to normal speed.", 2
    end
end

when key pressed "x"
    if meGrimsby and gameOn and not sleeping
        sleeping = yes
        sendOnline "emote", "💤 Mr. Grimsby fell asleep! Sneak in NOW (10 s)!"
        fadeOut 1
        showMessage "💤 Zzz… a little nap… (10 s)", 3
        wait 10
        fadeIn 1
        sleeping = no
        sendOnline "emote", "⏰ Mr. Grimsby woke up!"
        showMessage "⏰ You wake up. Did anyone sneak in?", 2
    end
end

when key pressed "t"
    if meGrimsby and gameOn and not sleeping
        if distance(Player, GrimsbyTV) < 6
            sendOnline "emote", "📺 Mr. Grimsby is watching TV…"
            nextCamera()
        else
            showMessage "📺 Go to the TV in your living room first.", 2
        end
    end
end

when message "emote" with text
    if not meGrimsby
        showMessage text, 3
    end
end

# ---------- the end ----------
when message "red door open"
    if gameOn and not meGrimsby
        gameOn = no
        sendOnline "kids win", myName()
        win "YOU opened the red door! The kids win! 🎉"
    end
end

when message "kids win" with who
    gameOn = no
    if meGrimsby
        lose who + " got through your red door! The kids win."
    else
        win who + " opened the red door! The kids win! 🎉"
    end
end

when message "grimsby wins"
    gameOn = no
    if not meGrimsby
        lose "Mr. Grimsby kept you out. He wins this time!"
    end
end
`;
const ON_TOMATO = `# 🍅 A tomato: splats on whoever it hits.
when start
    wait 6
    destroy me
end
when touch "Player"
    if not meGrimsby
        playSound "splash"
        shake 0.3, 0.3
        showMessage "🍅 SPLAT! A tomato right in the face!", 2
    end
    destroy me
end
`;

function buildAct1(p, S, common, online) {
  const s = scene(p, online ? 'Online: Maple Street' : 'Maple Street', { sky: 'day', fog: true, fogDensity: 0.0045, ambient: 0.9, gravity: -18, music: '' });
  const B = builder(s);
  const story = S('Act 1 story', A1_STORY), hints = S('Act 1 hints', A1_HINTS), brain = S('Grimsby (Act 1)', A1_BRAIN), peek = S('Peek window', A1_WINDOW);
  const dialS = S('Key box dial', A1_DIAL), keybox = S('Key box', A1_KEYBOX), lightS = S('Kids room light', A1_LIGHT), boardsS = S('Stair boards', A1_BOARDS), drawerS = S('His drawers', A1_DRAWER), hatchS = S('Attic hatch', A1_HATCH);
  const zone = (msg, pos, size, once) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: once !== false })], { position: pos, scale: size });
  const box = (pos, sz, name) => B.obj(name || 'Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [sz || 0.9, sz || 0.9, sz || 0.9] });
  const deco = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true }, x || {}));
  const GW = '#4a78b5', TEAL = '#2d8f8f', DIA = { mr: { pattern: 'diamonds', tiling: 0.5 } }, PL = { mr: { pattern: 'planks', tiling: 0.6 } }, WHITE = '#ffffff';
  B.light('Sun', [0, 60, 0], 'sun', '#fff1d6', 1.15, 12, { rot: [40, 35, 0] });
  if (online) {
    const ROLE = (name, icon, color, desc) => ({ name, icon, color, vision: 'normal', readText: true, hearing: 'all', speak: true, touch: true, desc });
    B.obj('Game Rules', [scr(S('Online rules', ON_RULES)), scr(common.keeper),
      { type: 'OnlineSync', rate: 6, after: 6 }, { type: 'Lobby', title: 'Angry Neighbour 2: ONLINE', minPlayers: 2, maxPlayers: 5, roleMode: 'pick', uniqueRoles: true, startMessage: 'game start', autoStart: false },
      { type: 'Roles', roles: [ROLE('Mr. Grimsby', '😠', '#5b6b8c', 'Catch the kids! Cameras, tomatoes, naps and TV.'), ROLE('Kid (Red)', '🔴', '#ff4f5a', 'Sneak in and open the red door.'), ROLE('Kid (Blue)', '🔵', '#5cc8ff', 'Sneak in and open the red door.'), ROLE('Kid (Green)', '🟢', '#9be564', 'Sneak in and open the red door.'), ROLE('Kid (Yellow)', '🟡', '#ffd23f', 'Sneak in and open the red door.')], testRole: '' }]);
    B.ui('Timer', '⏱ 8:00', 'top-right', { fontSize: 20 });
    B.obj('Spy Camera', [MR('cube', '#212529', { style: 'metal' }), { type: 'Light', kind: 'point', color: '#ff2020', brightness: 0.3, range: 2 }], { position: [0, -30, 0], scale: [0.35, 0.25, 0.45] }).active = false;
    B.obj('Tomato', [MR('sphere', '#e63946', { style: 'shiny' }), COL({ shape: 'sphere' }), RB(0.4), scr(S('Tomato', ON_TOMATO))], { position: [0, -32, 0], scale: [0.3, 0.3, 0.3] }).active = false;
    B.spot('KidStart', [-24, 1.5, 9]);
  } else B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });

  // ===== GRIMSBY'S HOUSE: sizes =====
  const X0 = -12, X1 = 12, ZF = -18, ZB = -36, H0 = 0.1, FH = 4.2, H1 = 4.3, H2 = 8.5, HB = -4;
  // the ground, with a hole for the stairs down to his basement (x -11.5..-3.5, z -23.2..-20.8)
  const G = (n, x0, x1, z0, z1) => B.box(n, [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], [x1 - x0, 1, z1 - z0], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 0.08 } });
  G('Ground', -160, 160, -20.8, 160); G('Ground', -160, 160, -160, -23.2); G('Ground', -160, -11.5, -23.2, -20.8); G('Ground', -3.5, 160, -23.2, -20.8);

  // ===== THE STREET: wide road, sidewalks, curbs, lamps, telephone poles =====
  B.box('Street', [0, 0.02, 0], [320, 0.06, 14], '#44464f', null, { mr: { pattern: 'concrete', tiling: 0.1 } });
  for (let x = -150; x <= 150; x += 9) B.box('Street Line', [x, 0.06, 0], [4, 0.02, 0.25], '#f2d36b', null, { noCol: true });
  for (const z of [8.6, -8.6]) { B.box('Sidewalk', [0, 0.1, z], [320, 0.14, 3.2], '#cfc8bb', null, { mr: { pattern: 'tiles', tiling: 0.3 } }); B.box('Curb', [0, 0.12, z - Math.sign(z) * 1.65], [320, 0.24, 0.2], '#a8a29a', null, { noCol: true }); }
  for (let x = -140; x <= 140; x += 28) for (const z of [10.6, -10.6]) { if (Math.abs(x) < 15) continue; B.box('Street Lamp', [x, 2.6, z], [0.16, 5.2, 0.16], '#3a3a3a', null, { shape: 'cylinder' }); deco('Lamp Head', [x, 5.25, z - Math.sign(z) * 0.5], [0.6, 0.25, 1.1], '#fff3b0', { mr: { style: 'glow' } }); }
  for (let x = -150; x <= 150; x += 30) { B.box('Telephone Pole', [x + 14, 4.5, 12.6], [0.3, 9, 0.3], '#7a5230', null, { shape: 'cylinder' }); deco('Pole Bar', [x + 14, 8.4, 12.6], [2, 0.15, 0.15], '#7a5230'); deco('Wire', [x + 29, 8.2, 12.6], [30, 0.04, 0.04], '#222'); deco('Wire', [x + 29, 7.9, 12.6], [30, 0.04, 0.04], '#222'); }
  // trees along the street, with MISSING posters
  const POSTERS = [['MISSING: Daisy Park, age 9', 'Last seen near Maple Street park, wearing a yellow raincoat. Please call if you have seen her.'], ['MISSING: Leo Varga, age 11', 'Last seen riding his blue bike on Maple Street. Reward for any information.'], ['MISSING: Have you seen me?', 'Owen Fisk, age 10. Last seen walking home from school on Maple Street.']];
  [[-18, 11.8], [-6, 11.8], [16, -11.8], [22, 11.8], [-26, -11.8], [34, -11.8], [44, 11.8], [-40, 11.8], [60, -11.8], [-62, -11.8]].forEach(([x, z], i) => {
    B.tree([x, 0, z], 6 + (i % 3));
    if (i < 3) B.obj('Missing Poster', [MR('cube', '#fffdf2'), COL(), { type: 'Popup', title: POSTERS[i][0], text: POSTERS[i][1], style: 'paper', prompt: 'Read' }], { position: [x, 1.7, z - Math.sign(z) * 0.3], scale: [0.55, 0.7, 0.04] });
  });
  zone('missing poster', [-18, 1, 10], [3.5, 2, 3.5]);
  // parked cars
  const car = (x, z, c, rot) => { B.box('Car', [x, 0.75, z], [4.4, 1.1, 2], c, null, { rot: [0, rot || 0, 0], mr: { style: 'shiny' } }); B.box('Car Top', [x, 1.6, z], [2.4, 0.65, 1.8], c, null, { rot: [0, rot || 0, 0], mr: { style: 'shiny' } }); deco('Car Windows', [x, 1.62, z], [2.42, 0.45, 1.82], '#cfe8ff', { rot: [0, rot || 0, 0], mr: { opacity: 0.6 } }); };
  car(-30, 5, '#e63946'); car(26, -5, '#f4a261'); car(52, 5, '#457b9d');
  // the other houses: big two-storey homes on their own lots
  const house = (x, z, w, d, color, roof) => {
    const f = Math.sign(z), front = z - f * (d / 2);
    B.box('House', [x, 3.6, z], [w, 7.2, d], color, null, PL);
    deco('Roof', [x, 9.2, z], [w + 1, 4, d + 1], roof, { shape: 'gable', mr: { pattern: 'tiles', tiling: 0.4 } });
    deco('Door', [x - w * 0.2, 1.3, front - f * 0.03], [1.4, 2.6, 0.08], '#5a3b22');
    deco('Door Overhang', [x - w * 0.2, 2.9, front - f * 0.5], [2.2, 0.14, 1], WHITE);
    for (const dx of [0.12, 0.33]) for (const y of [2.1, 5.4]) deco('Window', [x + w * dx, y, front - f * 0.03], [1.5, 1.4, 0.06], '#cfe8ff');
    deco('Window', [x - w * 0.36, 5.4, front - f * 0.03], [1.5, 1.4, 0.06], '#cfe8ff');
    deco('Trim', [x, 7.25, front - f * 0.05], [w + 0.1, 0.2, 0.12], WHITE); deco('Trim', [x, 3.6, front - f * 0.05], [w + 0.1, 0.16, 0.12], WHITE);
    deco('Driveway', [x + w / 2 + 2.2, 0.04, (front + f * 10.2) / 2], [3.4, 0.06, Math.abs(front - f * 10.2)], '#bdb6ab');
    deco('Path', [x - w * 0.2, 0.04, (front + f * 10.2) / 2], [1.4, 0.05, Math.abs(front - f * 10.2)], '#c2a77c');
    B.box('Front Fence', [x - 2, 0.5, f * 12.4], [w + 2, 1, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  };
  house(-45, 24, 15, 13, '#e9c46a', '#8a3b2b'); house(-75, 24, 14, 13, '#a8dadc', '#3d405b'); house(42, 24, 15, 13, '#f4a6a6', '#6d4c41'); house(72, 24, 14, 13, '#cdb4db', '#5a3d6b');
  house(-45, -28, 15, 13, '#f1faee', '#457b9d'); house(45, -28, 15, 13, '#ffe8c2', '#a0522d'); house(75, -28, 14, 13, '#b7e4c7', '#2d6a4f');

  // ===== YOUR HOUSE: a big two-storey cyan house with a red roof (front faces the street at z = 14) =====
  const CY = '#4fc3d9', RED = '#c0392b', YZ0 = 14, YZ1 = 30, Y1 = 4.3;
  const yw = (ax, a, b, k, y0, holes, col, x) => B.wall('Your House Wall', ax, a, b, k, y0, FH, 0.3, col || CY, holes, x || PL);
  yw('x', -12, 12, YZ0, H0, [{ c: -6, w: 1.5, h: 1.4, b: 1.2 }, { c: 0, w: 1.6, h: 2.7, b: 0 }, { c: 6, w: 3.4, h: 1.8, b: 0.9 }]);
  yw('x', -12, 12, YZ1, H0, [{ c: -7, w: 1.4, h: 1.2, b: 1.3 }, { c: 6, w: 1.6, h: 1.3, b: 1.3 }]);
  yw('z', YZ0, YZ1, -12, H0, [{ c: 27.5, w: 1.2, h: 1, b: 1.4 }]); yw('z', YZ0, YZ1, 12, H0, [{ c: 18, w: 1.4, h: 2.6, b: 0 }, { c: 26, w: 1.4, h: 1.2, b: 1.2 }]);
  yw('x', -12, 12, YZ0, Y1, [{ c: -6, w: 1.5, h: 1.4, b: 1 }, { c: 6, w: 1.6, h: 1.5, b: 1 }]); yw('x', -12, 12, YZ1, Y1, [{ c: 0, w: 1.4, h: 1.2, b: 1.2 }]);
  yw('z', YZ0, YZ1, -12, Y1, [{ c: 22, w: 1.2, h: 1.2, b: 1.1 }]); yw('z', YZ0, YZ1, 12, Y1, [{ c: 18, w: 1.4, h: 1.3, b: 1.1 }, { c: 26, w: 1.4, h: 1.3, b: 1.1 }]);
  B.box('Your Floor', [0, 0.04, 22], [24, 0.12, 16], '#b08a5a', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  // upstairs floor with a hole for the stairs (x -11..-9, z 16..24)
  const yslab = (x0, x1, z0, z1) => B.box('Upstairs Floor', [(x0 + x1) / 2, Y1 - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], '#b08a5a', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  yslab(-12, -11, YZ0, YZ1); yslab(-9, 12, YZ0, YZ1); yslab(-11, -9, YZ0, 16); yslab(-11, -9, 24, YZ1);
  B.box('Your Ceiling', [0, Y1 + FH + 0.1, 22], [24.3, 0.2, 16.3], '#f6efe2');
  B.box('Your Roof', [0, Y1 + FH + 2.6, 22], [26, 5, 18], RED, null, { shape: 'pyramid', noCol: true, mr: { pattern: 'tiles', tiling: 0.4 } });
  deco('Antenna', [3, Y1 + FH + 5.6, 22], [0.07, 2, 0.07], '#adb5bd'); deco('Antenna Bar', [3, Y1 + FH + 6.4, 22], [1.4, 0.06, 0.06], '#adb5bd');
  for (const [x, z] of [[-12, YZ0], [12, YZ0], [-12, YZ1], [12, YZ1]]) deco('Trim', [x, FH, z], [0.4, 2 * FH + 0.2, 0.4], WHITE);
  deco('Trim', [0, Y1, YZ0 - 0.18], [24.4, 0.22, 0.1], WHITE);
  // porch, front door, path
  B.box('Your Porch', [0, 0.3, 12.6], [9, 0.4, 2.8], '#a0692e', null, { mr: { pattern: 'planks' } }); B.box('Porch Step', [0, 0.1, 10.8], [3, 0.2, 0.9], '#a8a29a');
  deco('Porch Roof', [0, 3.6, 12.6], [9.4, 0.2, 3.2], WHITE); for (const x of [-4.3, 4.3]) deco('Porch Post', [x, 1.9, 11.3], [0.2, 3.4, 0.2], WHITE);
  B.obj('Front Door', [MR('cube', '#7a3e1d'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }], { position: [0, 1.45, YZ0], scale: [1.6, 2.7, 0.1] });
  B.obj('Living Room Window', [MR('cube', '#cfe8ff', { opacity: 0.35 }), COL()], { position: [6, 1.8, YZ0], scale: [3.4, 1.8, 0.05] });
  deco('Dirt Path', [0, 0.04, 10.4], [1.6, 0.05, 1.4], '#9c7a54');
  // inside: hall with the stairs (west), living room (front east), kitchen (back east), bathroom (back west)
  B.wall('Inner Wall', 'z', YZ0, YZ1, -7.5, H0, FH, 0.15, '#f6efe2', [{ c: 15.5, w: 1.6, h: 2.6, b: 0 }, { c: 24.8, w: 1.4, h: 2.6, b: 0 }]);
  B.wall('Inner Wall', 'x', -7.5, 12, 22.5, H0, FH, 0.15, '#f6efe2', [{ c: -4, w: 1.6, h: 2.6, b: 0 }, { c: 5, w: 2.4, h: 2.8, b: 0 }]);
  B.wall('Inner Wall', 'x', -12, -7.5, 26.5, H0, FH, 0.15, '#dfeef0', [{ c: -10, w: 1.3, h: 2.5, b: 0 }]);
  B.stairs('Your Stairs', -10, H0, 16.2, Y1, 24, 2, '#8a5a3c');
  B.box('Storeroom Shelf', [-8.3, 0.9, 19.5], [0.6, 1.8, 3], '#8a5a3c'); box([-8.5, 0.5, 22]);
  // living room: blue rug, couch, coffee table, TV, the OLD TV you can throw
  deco('Blue Rug', [4, 0.06, 18.4], [6, 0.02, 4.2], '#3a6fd8', { mr: { pattern: 'rug', tiling: 1 } });
  B.box('Couch', [4, 0.5, 21.4], [3.6, 0.7, 1.1], '#3d5a80'); B.box('Couch Back', [4, 1.1, 21.9], [3.6, 0.9, 0.3], '#3d5a80'); for (const x of [2.3, 5.7]) B.box('Couch Arm', [x, 0.8, 21.4], [0.3, 0.6, 1.1], '#f28f3b');
  B.box('Coffee Table', [4, 0.42, 18.6], [2, 0.1, 1], '#7a4a2a'); B.box('Footstool', [1.4, 0.25, 18.4], [0.7, 0.45, 0.7], '#52b788', null, { shape: 'cylinder' });
  B.box('TV Cabinet', [11.4, 0.4, 18], [0.8, 0.8, 2.2], '#8a5a3c');
  B.obj('Old TV', [MR('cube', '#2b2d42', { style: 'shiny' }), COL(), RB(5), { type: 'Carryable', throwForce: 15, hold: 1.4, noisy: true }], { position: [11.35, 1.2, 18], scale: [0.65, 0.75, 0.95] });
  deco('TV Screen', [11.0, 1.22, 18], [0.02, 0.55, 0.8], '#8ecae6', { mr: { style: 'glow' } });
  B.box('Bookshelf', [11.5, 1.4, 21], [0.5, 2.8, 1.8], '#8a5a3c', null, { mr: { pattern: 'stripes' } });
  B.obj('Red Radio', [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Popup', title: 'The radio', text: '*crackle* …and in local news, another child reported missing near Maple Street… police are asking… *bzzzt*', style: 'paper', prompt: 'Listen' }], { position: [11.4, 2.9, 21], scale: [0.4, 0.28, 0.6] });
  B.box('Phone Table', [-6.6, 0.45, 15.2], [0.6, 0.9, 0.6], '#8a5a3c'); B.obj('Blue Telephone', [MR('cube', '#3a86ff', { style: 'shiny' }), COL(), { type: 'Popup', title: 'The telephone', text: 'A dial tone. Nobody to call yet. You only moved in yesterday.', style: 'paper', prompt: 'Pick up' }], { position: [-6.6, 1, 15.2], scale: [0.35, 0.15, 0.25] });
  B.obj('Family Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'Moving day', text: 'You and Mum in front of the new house on Maple Street. The house across the street already looked… strange.', style: 'paper', prompt: 'Look' }], { position: [-7.35, 1.8, 19], scale: [0.05, 0.45, 0.6] });
  B.light('Home Lamp', [4, 3.6, 18], 'point', '#ffe8c2', 1, 12);
  // kitchen: teal counters, fridge, table
  B.box('Kitchen Counter', [4, 0.5, 29.4], [14, 1, 0.9], '#3fb8af'); deco('Counter Top', [4, 1.03, 29.4], [14.1, 0.06, 1], '#e9e2d6');
  B.box('Fridge', [11.3, 1.15, 27.5], [1.1, 2.3, 1], '#f8f9fa', null, { mr: { style: 'shiny' } }); B.box('Stove', [-1.5, 0.5, 29.4], [1, 1, 0.9], '#495057', null, { mr: { style: 'metal' } });
  B.box('Kitchen Table', [4, 0.78, 26], [2, 0.08, 1.2], '#a0692e'); B.box('Table Leg', [4, 0.38, 26], [0.16, 0.76, 0.16], '#7a4f22');
  // bathroom
  B.box('Bathtub', [-10.2, 0.38, 28.6], [2.6, 0.75, 1.2], '#ffffff', null, { mr: { style: 'shiny' } }); B.box('Toilet', [-8.3, 0.38, 29.3], [0.6, 0.75, 0.7], '#ffffff'); deco('Bath Tiles', [-9.75, 0.06, 28.25], [4.4, 0.02, 3.4], '#cde4e8', { mr: { pattern: 'tiles', tiling: 0.6 } });
  // upstairs: your room (front) and your parents' room (back)
  B.wall('Upstairs Inner', 'z', YZ0, YZ1, -7.5, Y1, FH, 0.15, '#f6efe2', [{ c: 18, w: 1.4, h: 2.6, b: 0 }, { c: 26, w: 1.4, h: 2.6, b: 0 }]);
  B.wall('Upstairs Inner', 'x', -7.5, 12, 22, Y1, FH, 0.15, '#f6efe2');
  B.box('Your Bed', [9.5, Y1 + 0.38, 17], [2, 0.55, 2.8], '#ffb4a2'); deco('Pillow', [9.5, Y1 + 0.75, 15.9], [1.5, 0.22, 0.55], WHITE);
  B.box('Desk', [1, Y1 + 0.8, 14.8], [2, 0.08, 0.9], '#a0692e'); B.box('Toy Box', [-5.5, Y1 + 0.4, 20.6], [1.2, 0.8, 0.7], '#ffd166'); deco('Rug', [3, Y1 + 0.03, 18.2], [3, 0.02, 2.4], '#9b5de5', { mr: { pattern: 'dots' } });
  B.box('Big Bed', [7.5, Y1 + 0.38, 26.5], [2.6, 0.55, 2.8], '#457b9d'); B.box('Wardrobe', [11.2, Y1 + 1.2, 23.6], [0.9, 2.4, 1.8], '#6b4a2f');
  B.light('Upstairs Lamp', [2, Y1 + 3.4, 22], 'point', '#ffe8c2', 0.8, 12);
  // the yard: picket fence, mailbox, bins, leaning streetlight, the garage with the boxes
  for (const [x, w] of [[-8, 10], [8, 10]]) B.box('Picket Fence', [x, 0.5, 12.4 - 0.05], [w, 1, 0.08], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  for (const x of [-13, 21]) B.box('Picket Fence', [x, 0.5, 24], [0.08, 1, 23.2], '#f4f1ea', null, { mr: { pattern: 'planks', tiling: 2 } });
  B.box('Mailbox Post', [-3, 0.6, 11.2], [0.12, 1.2, 0.12], '#5a3b22'); B.box('Mailbox', [-3, 1.3, 11.2], [0.38, 0.38, 0.65], '#3d5a80', null, { mr: { style: 'shiny' } });
  B.box('Trash Bin', [3.5, 0.55, 11.4], [0.7, 1.1, 0.7], '#2d6a4f'); B.box('Trash Bin', [4.4, 0.55, 11.4], [0.7, 1.1, 0.7], '#495057');
  B.box('Leaning Streetlight', [9, 2.6, 11.3], [0.16, 5.2, 0.16], '#3a3a3a', null, { shape: 'cylinder', rot: [0, 0, -12] }); deco('Lamp Head', [9.55, 5.15, 10.9], [0.55, 0.25, 1], '#fff3b0', { mr: { style: 'glow' }, rot: [0, 0, -12] });
  B.box('Garage', [16.5, 4.1, 23], [8.6, 0.25, 15.6], '#a0aab3'); for (const z of [30.5]) B.box('Garage Wall', [16.5, 2, z], [8.6, 4, 0.3], CY, null, PL);
  B.box('Garage Wall', [20.6, 2, 23], [0.3, 4, 15.6], CY, null, PL); deco('Garage Floor', [16.5, 0.04, 23], [8.4, 0.05, 15.4], '#bdb6ab');
  box([15, 0.5, 27]); box([16.2, 0.5, 27.4]); box([15.6, 1.4, 27.2], 0.8); box([18.5, 0.5, 26]);
  B.box('Bike', [18.6, 0.6, 20], [0.15, 1.1, 1.7], '#e63946');
  B.spot('CaughtSpot', [0, 1.5, 10.6]); B.spot('WakeSpot', [0, 1.5, 10.8]);

  // ===== MR. GRIMSBY'S HOUSE: big, blue, three levels =====
  const gw = (ax, a, b, k, y0, holes) => B.wall('Grimsby Wall', ax, a, b, k, y0, FH, 0.3, GW, holes, PL);
  // ground floor outside walls: front door (x 0), the living room window (x 7, the peek window), red-door room window
  gw('x', X0, X1, ZF, H0, [{ c: -7, w: 1.6, h: 1.4, b: 1.3 }, { c: 0, w: 1.7, h: 2.8, b: 0 }, { c: 7, w: 3.2, h: 1.9, b: 1 }]);
  // back: back door (x 0), the OPEN kitchen window (x 7, high up: you need a box), bedroom window
  gw('x', X0, X1, ZB, H0, [{ c: -7, w: 1.4, h: 1.2, b: 1.5 }, { c: 0, w: 1.7, h: 2.8, b: 0 }, { c: 7, w: 2, h: 2.3, b: 1.6 }]);
  gw('z', ZB, ZF, X0, H0, [{ c: -33, w: 1.2, h: 1, b: 1.6 }]); gw('z', ZB, ZF, X1, H0, [{ c: -22.5, w: 1.8, h: 1.5, b: 1.1 }, { c: -31.5, w: 1.5, h: 1.2, b: 1.5 }]);
  // upstairs outside walls: the kids' room window above the porch (x 7, breakable), the RED window, more windows
  gw('x', X0, X1, ZF, H1, [{ c: -7, w: 1.5, h: 1.4, b: 1.1 }, { c: 7, w: 1.9, h: 2.4, b: 0.55 }]);
  gw('x', X0, X1, ZB, H1, [{ c: -7, w: 1.4, h: 1.2, b: 1.2 }, { c: 7, w: 1.4, h: 1.2, b: 1.2 }]);
  gw('z', ZB, ZF, X0, H1, [{ c: -22, w: 1.4, h: 1.3, b: 1.1 }]); gw('z', ZB, ZF, X1, H1, [{ c: -31.5, w: 1.4, h: 1.3, b: 1.1 }]);
  // floors: ground (with the basement stairs hole), upstairs (with the stairs hole x 0.4..2.4, z -32..-24), attic floor
  const fl = (n, x0, x1, z0, z1, y, col) => B.box(n, [(x0 + x1) / 2, y, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], col || '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  fl('Grimsby Floor', X0, X1, ZB, -23.2, 0); fl('Grimsby Floor', X0, X1, -20.8, ZF, 0); fl('Grimsby Floor', X0, -11.5, -23.2, -20.8, 0); fl('Grimsby Floor', -3.5, X1, -23.2, -20.8, 0);
  fl('Upstairs Floor', X0, 0.4, ZB, ZF, H1 - 0.1); fl('Upstairs Floor', 2.4, X1, ZB, ZF, H1 - 0.1); fl('Upstairs Floor', 0.4, 2.4, ZB, -32, H1 - 0.1); fl('Upstairs Floor', 0.4, 2.4, -24, ZF, H1 - 0.1);
  fl('Attic Floor', X0, -6.8, ZB, ZF, H2 - 0.1, '#6b4a2f'); fl('Attic Floor', -5.2, X1, ZB, ZF, H2 - 0.1, '#6b4a2f'); fl('Attic Floor', -6.8, -5.2, ZB, -22.3, H2 - 0.1, '#6b4a2f'); fl('Attic Floor', -6.8, -5.2, -20.7, ZF, H2 - 0.1, '#6b4a2f');
  // the roof: two big sloping sides (you can walk in the attic under them) and the gable ends
  const RH = 5.2, ang = Math.atan2(RH, (ZF - ZB) / 2) * 180 / Math.PI, half = Math.hypot(RH, (ZF - ZB) / 2) + 0.6;
  B.box('Roof Front', [0, H2 + RH / 2, (ZF + (ZF + ZB) / 2) / 2 + 0.25], [X1 - X0 + 1.4, 0.3, half], '#6d4c41', null, { rot: [ang, 0, 0], mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Roof Back', [0, H2 + RH / 2, (ZB + (ZF + ZB) / 2) / 2 - 0.25], [X1 - X0 + 1.4, 0.3, half], '#6d4c41', null, { rot: [-ang, 0, 0], mr: { pattern: 'tiles', tiling: 0.4 } });
  for (const x of [X0, X1]) B.box('Gable End', [x, H2 + RH / 2 - 0.05, (ZF + ZB) / 2], [0.3, RH, ZF - ZB], GW, null, { shape: 'gable', mr: { pattern: 'planks', tiling: 0.6 } });
  B.box('Chimney', [-6, H2 + RH, -30], [1.4, 4, 1.4], '#9c4a3a', null, { noCol: true, mr: { pattern: 'bricks' } });
  // wallpaper on the inside of the outside walls, room by room (the window holes stay open)
  const line = (ax, a, b, k, dir, y0, holes, col, pat) => B.wall('Wallpaper', ax, a, b, k + dir * 0.17, y0, FH, 0.03, col, (holes || []).filter(h => h.c - h.w / 2 >= a && h.c + h.w / 2 <= b), { noCol: true, mr: { pattern: pat, tiling: pat === 'dots' || pat === 'stripes' ? 1.6 : 0.5 } });
  const BED = '#7b4b8c', KIT = '#f1e3c8', BATH = '#cde4e8', PLK = '#6b4a2f', KID = '#a4161a', STO = '#3a5a9c', STU = '#2a6f4f', JNK = '#8d99ae';
  const F0 = [{ c: -7, w: 1.6, h: 1.4, b: 1.3 }, { c: 0, w: 1.7, h: 2.8, b: 0 }, { c: 7, w: 3.2, h: 1.9, b: 1 }], B0 = [{ c: -7, w: 1.4, h: 1.2, b: 1.5 }, { c: 0, w: 1.7, h: 2.8, b: 0 }, { c: 7, w: 2, h: 2.3, b: 1.6 }];
  const W0 = [{ c: -33, w: 1.2, h: 1, b: 1.6 }], E0 = [{ c: -22.5, w: 1.8, h: 1.5, b: 1.1 }, { c: -31.5, w: 1.5, h: 1.2, b: 1.5 }];
  const F1 = [{ c: -7, w: 1.5, h: 1.4, b: 1.1 }, { c: 7, w: 1.9, h: 2.4, b: 0.55 }], B1 = [{ c: -7, w: 1.4, h: 1.2, b: 1.2 }, { c: 7, w: 1.4, h: 1.2, b: 1.2 }], W1 = [{ c: -22, w: 1.4, h: 1.3, b: 1.1 }], E1 = [{ c: -31.5, w: 1.4, h: 1.3, b: 1.1 }];
  [[X0, -2.5, PLK, 'planks'], [-2.5, 2.5, TEAL, 'diamonds'], [2.5, X1, TEAL, 'diamonds']].forEach(([a, b, c, pt]) => line('x', a, b, ZF, -1, H0, F0, c, pt));
  [[X0, -2.5, BATH, 'tiles'], [-2.5, 2.5, TEAL, 'diamonds'], [2.5, X1, KIT, 'tiles']].forEach(([a, b, c, pt]) => line('x', a, b, ZB, 1, H0, B0, c, pt));
  [[ZB, -30, BATH, 'tiles'], [-30, -24, BED, 'diamonds'], [-24, ZF, PLK, 'planks']].forEach(([a, b, c, pt]) => line('z', a, b, X0, 1, H0, W0, c, pt));
  [[ZB, -27, KIT, 'tiles'], [-27, ZF, TEAL, 'diamonds']].forEach(([a, b, c, pt]) => line('z', a, b, X1, -1, H0, E0, c, pt));
  [[X0, -2.5, STO, 'stripes'], [-2.5, 2.5, TEAL, 'diamonds'], [2.5, X1, KID, 'dots']].forEach(([a, b, c, pt]) => line('x', a, b, ZF, -1, H1, F1, c, pt));
  [[X0, -2.5, JNK, 'planks'], [-2.5, 2.5, TEAL, 'diamonds'], [2.5, X1, STU, 'diamonds']].forEach(([a, b, c, pt]) => line('x', a, b, ZB, 1, H1, B1, c, pt));
  [[ZB, -27, JNK, 'planks'], [-27, ZF, STO, 'stripes']].forEach(([a, b, c, pt]) => line('z', a, b, X0, 1, H1, W1, c, pt));
  [[ZB, -27, STU, 'diamonds'], [-27, ZF, KID, 'dots']].forEach(([a, b, c, pt]) => line('z', a, b, X1, -1, H1, E1, c, pt));
  // and the same in your house
  const YF0 = [{ c: -6, w: 1.5, h: 1.4, b: 1.2 }, { c: 0, w: 1.6, h: 2.7, b: 0 }, { c: 6, w: 3.4, h: 1.8, b: 0.9 }], YB0 = [{ c: -7, w: 1.4, h: 1.2, b: 1.3 }, { c: 6, w: 1.6, h: 1.3, b: 1.3 }];
  const YF1 = [{ c: -6, w: 1.5, h: 1.4, b: 1 }, { c: 6, w: 1.6, h: 1.5, b: 1 }], YB1 = [{ c: 0, w: 1.4, h: 1.2, b: 1.2 }];
  const LIV = '#a8dadc', HAL = '#f6efe2', YRM = '#ffd6a5', PAR = '#cdb4db';
  [[-12, -7.5, HAL, 'stripes'], [-7.5, 12, LIV, 'stripes']].forEach(([a, b, c, pt]) => line('x', a, b, YZ0, 1, H0, YF0, c, pt));
  [[-12, -7.5, BATH, 'tiles'], [-7.5, 12, KIT, 'tiles']].forEach(([a, b, c, pt]) => line('x', a, b, YZ1, -1, H0, YB0, c, pt));
  [[YZ0, 26.5, HAL, 'stripes'], [26.5, YZ1, BATH, 'tiles']].forEach(([a, b, c, pt]) => line('z', a, b, -12, 1, H0, [{ c: 27.5, w: 1.2, h: 1, b: 1.4 }], c, pt));
  [[YZ0, 22.5, LIV, 'stripes'], [22.5, YZ1, KIT, 'tiles']].forEach(([a, b, c, pt]) => line('z', a, b, 12, -1, H0, [{ c: 18, w: 1.4, h: 2.6, b: 0 }, { c: 26, w: 1.4, h: 1.2, b: 1.2 }], c, pt));
  [[-12, -7.5, HAL, 'stripes'], [-7.5, 12, YRM, 'dots']].forEach(([a, b, c, pt]) => line('x', a, b, YZ0, 1, Y1, YF1, c, pt));
  [[-12, -7.5, HAL, 'stripes'], [-7.5, 12, PAR, 'stripes']].forEach(([a, b, c, pt]) => line('x', a, b, YZ1, -1, Y1, YB1, c, pt));
  line('z', YZ0, YZ1, -12, 1, Y1, [{ c: 22, w: 1.2, h: 1.2, b: 1.1 }], HAL, 'stripes');
  [[YZ0, 22, YRM, 'dots'], [22, YZ1, PAR, 'stripes']].forEach(([a, b, c, pt]) => line('z', a, b, 12, -1, Y1, [{ c: 18, w: 1.4, h: 1.3, b: 1.1 }, { c: 26, w: 1.4, h: 1.3, b: 1.1 }], c, pt));
  // outside trim, the red window, the round attic window
  for (const [x, z] of [[X0, ZF], [X1, ZF], [X0, ZB], [X1, ZB]]) deco('Grimsby Trim', [x, H2 / 2, z], [0.42, H2, 0.42], WHITE);
  for (const y of [H1, H2]) deco('Grimsby Trim', [0, y, ZF - 0.18], [24.5, 0.24, 0.12], WHITE);
  deco('Red Window Frame', [-7, H1 + 1.8, ZF - 0.2], [1.8, 1.7, 0.1], '#d62828', { mr: { style: 'shiny' } }); deco('Red Window Glass', [-7, H1 + 1.8, ZF - 0.16], [1.35, 1.25, 0.04], '#3b1d2a');
  deco('Round Window', [X0 - 0.2, H2 + 1.8, (ZF + ZB) / 2], [0.1, 1.3, 1.3], WHITE, { shape: 'cylinder', rot: [0, 0, 90] });
  // the porch on the right (x 3..12): deck, posts, railings, and a roof you can stand on
  B.box('Porch Deck', [7.5, 0.3, -15.9], [9.4, 0.4, 4.2], '#a0692e', null, { mr: { pattern: 'planks' } }); B.box('Porch Steps', [3.4, 0.15, -15.9], [1.2, 0.3, 2.4], '#8a5a3c');
  for (const x of [3, 7.5, 12]) B.box('Porch Post', [x, 2.2, -14], [0.24, 3.8, 0.24], WHITE);
  B.box('Porch Railing', [9.75, 0.9, -14], [4.5, 0.1, 0.1], WHITE); B.box('Porch Railing', [12, 0.9, -15.9], [0.1, 0.1, 3.8], WHITE);
  B.box('Porch Roof', [7.6, 4.1, -15.9], [9.8, 0.25, 4.6], WHITE);
  zone('on roof', [7.6, 4.9, -15.9], [9.4, 1.2, 4.2]);
  // the yellow shelf beside the porch: climb it (it's a ladder), put a box on top, jump onto the porch roof
  B.obj('Yellow Shelf', [MR('cube', '#ffd166', { pattern: 'stripes' }), COL(), { type: 'Ladder' }], { position: [13.2, 1.2, -16.4], scale: [1, 2.4, 1.2] });
  // peek window: the living room window, from the porch
  B.obj('Peek Glass', [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL()], { position: [7, 1.95, ZF], scale: [3.2, 1.9, 0.06] });
  B.obj('Peek Zone', [COL({ isTrigger: true }), scr(peek)], { position: [7, 1.2, -16.6], scale: [3.4, 2, 1.6] });
  B.spot('Board Spot', [7, 1.95, ZF + 0.12]);
  B.obj('Front Board', [MR('cube', '#a0774f', { pattern: 'planks' }), COL()], { position: [7, -30, ZF], scale: [3.5, 2.1, 0.12] });
  B.obj('Upstairs Window', [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL(), { type: 'Breakable', strength: 4, pieces: 14, sound: 'glassbreak', loud: 3, message: 'upstairs window broke' }], { position: [7, H1 + 1.75, ZF], scale: [1.9, 2.4, 0.06] });
  // the front and back doors (locked: he locks them after the prologue)
  B.obj('His Front Door', [MR('cube', '#6b3d1f'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, lockedText: 'Locked. He always locks the front door.', sound: 'creak' }], { position: [0, 1.5, ZF], scale: [1.7, 2.8, 0.1] });
  B.obj('His Back Door', [MR('cube', '#6b3d1f'), COL(), { type: 'Door', kind: 'swing', hinge: 'right', away: true, locked: true, lockedText: 'Locked from the inside.', sound: 'creak' }], { position: [0, 1.5, ZB], scale: [1.7, 2.8, 0.1] });
  zone('entered house', [0, 2, -27], [23.4, 3.6, 17.4]);
  zone('upstairs', [0, H1 + 1.6, -27], [23.4, 2.8, 17.4]);

  // ----- ground floor rooms -----
  const iw = (ax, a, b, k, holes, col, x) => B.wall('Inner Wall', ax, a, b, k, H0, FH, 0.2, col || TEAL, holes, x || DIA);
  iw('z', ZB, ZF, -2.5, [{ c: -22, w: 1.6, h: 2.7, b: 0 }, { c: -27, w: 1.4, h: 2.6, b: 0 }, { c: -33, w: 1.3, h: 2.6, b: 0 }]);
  iw('z', ZB, ZF, 2.5, [{ c: -20, w: 2.6, h: 2.9, b: 0 }, { c: -31, w: 1.6, h: 2.7, b: 0 }]);
  iw('x', 2.5, X1, -27, [{ c: 9.5, w: 1.6, h: 2.7, b: 0 }], '#e9d8a6', { mr: { pattern: 'stripes', tiling: 0.5 } });
  iw('x', X0, -2.5, -24, [], '#6b4a2f', PL); iw('x', X0, -2.5, -30, [{ c: -5, w: 1.3, h: 2.6, b: 0 }], '#cde4e8', { mr: { pattern: 'tiles', tiling: 0.5 } });
  deco('Hall Rug', [-1, 0.13, -24], [2.6, 0.02, 9], '#2f7d4f', { mr: { pattern: 'rug', tiling: 1 } });
  // the hall: the boarded-up stairs up, the RED DOOR
  B.stairs('Grimsby Stairs', 1.4, H0, -24, H1, -32, 2, '#8a5a3c');
  B.box('Stair Wall', [0.32, 2.2, -28], [0.15, 4.2, 8], '#6b4a2f', null, PL);
  B.obj('Stair Boards', [MR('cube', '#a0774f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pry off the boards', range: 2.8 }, scr(boardsS)], { position: [1.4, 1.4, -23.7], scale: [2.1, 2.6, 0.15] });
  for (const r of [25, -25]) deco('Board X', [1.4, 1.4, -23.6], [2.6, 0.22, 0.06], '#8a6a4a', { rot: [0, 0, r] });
  B.spot('BoardsGone', [1.4, -40, -23.7]);
  B.obj('Red Door', [MR('cube', '#c1121f'), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, key: 'Red Key', lockedText: 'A big RED lock. You need the red key.', sound: 'creak', message: 'red door open' }], { position: [-2.5, 1.4, -22], scale: [0.12, 2.6, 1.6] });
  deco('Red Padlock', [-2.32, 1.3, -22.4], [0.12, 0.34, 0.28], '#d62828', { mr: { style: 'shiny' } });
  B.spot('PadlockSpot', [-1.2, 1.3, -22]); B.spot('WindowInside', [7, 1.3, -19]);
  B.box('Hall Table', [-1.8, 0.5, -30], [0.6, 1, 1.4], '#8a5a3c'); B.box('Coat Rack', [-1.9, 1.2, -19], [0.1, 2.4, 0.1], '#6b4a2f', null, { shape: 'cylinder' });
  // living room: couch, TV, armchair, the red-and-yellow wardrobe (hide in it!)
  deco('Living Rug', [7.5, 0.13, -22.6], [5, 0.02, 3.4], '#3a6fd8', { mr: { pattern: 'rug', tiling: 1 } });
  B.box('His Couch', [7.5, 0.55, -25.9], [3.6, 0.8, 1.1], '#3a86ff'); B.box('His Couch Back', [7.5, 1.2, -26.45], [3.6, 0.9, 0.3], '#3a86ff');
  B.box('His TV', [11.5, 1.3, -22.5], [0.3, 1.1, 1.8], '#222'); B.box('TV Stand', [11.5, 0.4, -22.5], [0.7, 0.8, 2], '#6b4a2f'); B.box('Armchair', [4, 0.55, -21], [1.1, 0.9, 1.1], '#e76f51');
  B.obj('Living Wardrobe', [MR('cube', '#d62828'), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [3.3, 1.3, -26.2], scale: [1.4, 2.6, 1] });
  deco('Wardrobe Trim', [3.3, 1.3, -25.68], [1.2, 2.3, 0.04], '#ffd166');
  B.light('Living Lamp', [7, 3.6, -22.5], 'point', '#ffd8a8', 0.9, 11);
  // kitchen: counters under the open window, fridge, table
  B.box('His Counter', [7, 0.5, -35.4], [8, 1, 0.9], '#e9e2d6'); deco('His Counter Top', [7, 1.03, -35.4], [8.1, 0.06, 1], '#adb5bd');
  B.box('His Fridge', [11.3, 1.15, -28.4], [1.1, 2.3, 1], '#f8f9fa', null, { mr: { style: 'shiny' } }); B.box('His Stove', [3.5, 0.5, -35.4], [1, 1, 0.9], '#495057', null, { mr: { style: 'metal' } });
  B.box('His Table', [7, 0.8, -31.2], [2, 0.08, 1.2], '#a0692e'); B.box('Table Leg', [7, 0.4, -31.2], [0.16, 0.8, 0.16], '#7a4f22');
  for (const [x, z] of [[5.7, -31.2], [8.3, -31.2]]) B.box('Red Chair', [x, 0.5, z], [0.55, 1, 0.55], '#c1121f');
  deco('Kitchen Floor', [7.25, 0.12, -31.5], [9.4, 0.02, 8.8], '#e9e2d6', { mr: { pattern: 'checker', tiling: 0.4 } });
  // bedroom: patterned wallpaper, bed, drawers (the shed key!), a wardrobe
  B.box('His Bed', [-9.5, 0.45, -27.2], [2.4, 0.6, 2.8], '#6b705c'); deco('His Pillow', [-9.5, 0.85, -28.3], [1.9, 0.22, 0.5], '#e9e2d6');
  B.obj('Chest Of Drawers', [MR('cube', '#ffd166'), COL(), { type: 'Interactable', prompt: 'Search the drawers', range: 2.4 }, scr(drawerS)], { position: [-5, 0.65, -24.6], scale: [1.6, 1.3, 0.7] });
  B.obj('Bedroom Wardrobe', [MR('cube', '#5c3a21'), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [-11.4, 1.3, -25], scale: [0.9, 2.6, 1.4] });
  B.box('Bedside Table', [-7.6, 0.35, -28.9], [0.6, 0.7, 0.6], '#8a5a3c');
  // bathroom: tiles, tub, toilet, sink
  deco('Bath Floor', [-7.25, 0.12, -33], [9.4, 0.02, 5.8], '#f1e3c8', { mr: { pattern: 'tiles', tiling: 0.6 } });
  B.box('His Bathtub', [-10.3, 0.4, -34.6], [2.6, 0.8, 1.2], '#f8f9fa', null, { mr: { style: 'shiny' } }); B.box('His Toilet', [-6.5, 0.38, -35.3], [0.6, 0.75, 0.7], '#f8f9fa'); B.box('His Sink', [-4, 0.9, -35.5], [0.6, 0.2, 0.5], '#f8f9fa');

  // ----- upstairs rooms -----
  const uw = (ax, a, b, k, holes, col, x) => B.wall('Upstairs Wall', ax, a, b, k, H1, FH, 0.2, col || TEAL, holes, x || DIA);
  uw('z', ZB, ZF, -2.5, [{ c: -22, w: 1.4, h: 2.6, b: 0 }, { c: -33, w: 1.4, h: 2.6, b: 0 }], '#3a5a9c', { mr: { pattern: 'stripes', tiling: 1.6 } });
  uw('z', ZB, ZF, 2.5, [{ c: -22, w: 1.4, h: 2.6, b: 0 }, { c: -34, w: 1.3, h: 2.6, b: 0 }], '#a4161a', { mr: { pattern: 'dots', tiling: 1.6 } });
  uw('x', 2.5, X1, -27, [], '#a4161a', { mr: { pattern: 'dots', tiling: 1.6 } }); uw('x', X0, -2.5, -27, [], '#3a5a9c', { mr: { pattern: 'stripes', tiling: 1.6 } });
  B.box('Stair Railing', [0.32, H1 + 0.5, -28], [0.1, 1, 8], WHITE);
  deco('Upstairs Rug', [-1, H1 + 0.03, -27], [2.4, 0.02, 14], '#2f7d4f', { mr: { pattern: 'rug', tiling: 1 } });
  B.light('Upstairs Hall Lamp', [-1, H1 + 3.4, -27], 'point', '#ffe8c2', 0.7, 10);
  // the kids' room (front right): red wallpaper, the light switch, the glowing numbers
  B.box('Little Bed', [10.4, H1 + 0.35, -24.5], [1.6, 0.45, 2.6], '#f4a261'); deco('Little Pillow', [10.4, H1 + 0.7, -25.5], [1.2, 0.18, 0.45], WHITE);
  B.box('Toy Chest', [4.2, H1 + 0.4, -25.9], [1.4, 0.8, 0.8], '#3a86ff'); B.box('Flower Pot', [11.4, H1 + 0.45, -19.2], [0.5, 0.6, 0.5], '#d62828', null, { shape: 'cylinder' }); deco('Flower', [11.4, H1 + 1.1, -19.2], [0.35, 0.35, 0.35], '#fffdf2', { shape: 'sphere' });
  B.box('Rocking Horse', [5, H1 + 0.5, -20.5], [0.35, 0.9, 1.1], '#b5651d'); deco('Kids Rug', [7.5, H1 + 0.03, -22.5], [3.4, 0.02, 2.6], '#ffd166', { mr: { pattern: 'dots' } });
  B.obj('Light Switch', [MR('cube', '#fffdf2'), COL(), { type: 'Interactable', prompt: 'Light switch', range: 2.2 }, scr(lightS)], { position: [2.75, H1 + 1.4, -20.6], scale: [0.06, 0.3, 0.2] });
  B.light('KidsLamp', [7.5, H1 + 3.4, -22.5], 'point', '#ffe8c2', 1.1, 10);
  B.obj('GlowWriting', [MR('cube', '#7cff6b', { style: 'glow' }), COL(), { type: 'Popup', title: 'Glowing numbers', text: '…', style: 'paper', prompt: 'Read the glowing paint' }], { position: [11.85, -40, -22.5], scale: [0.05, 0.9, 1.8] });
  B.spot('GlowSpot', [11.85, H1 + 2, -22.5]); B.spot('GlowHidden', [11.85, -40, -22.5]);
  B.obj('Toby Drawing', [MR('cube', WHITE), COL(), { type: 'Popup', title: 'A crayon drawing', text: 'A stick man with a mustache holding the hand of a little stick boy. Wobbly letters: ME AND DAD. Someone has scribbled over the boy in black crayon.', style: 'paper', prompt: 'Look' }], { position: [8, H1 + 1.8, -26.85], scale: [0.8, 0.6, 0.03] });
  // the storage room (front left): blue walls, shelves, the KEY BOX with its 3 dials, the attic hatch
  for (const z of [-20, -25.5]) { B.box('Storage Shelf', [-11.5, H1 + 1.3, z], [0.7, 2.6, 2.2], '#8a5a3c', null, { mr: { pattern: 'stripes' } }); box([-11.4, H1 + 2.9, z], 0.6); }
  box([-6, H1 + 0.5, -25.6]); box([-7, H1 + 0.5, -26]); B.box('Old Chair', [-4, H1 + 0.5, -19.5], [0.6, 1, 0.6], '#6b4a2f');
  B.obj('Key Box', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Open the key box', range: 2.6 }, scr(keybox)], { position: [-7, H1 + 1.9, -26.85], scale: [1, 0.8, 0.25] });
  B.obj('KeyBoxDoor', [MR('cube', '#6c757d', { style: 'metal' })], { position: [-7, H1 + 1.9, -26.68], scale: [0.9, 0.7, 0.05] }); B.spot('KeyBoxOpen', [-6.1, H1 + 1.9, -26.4]);
  [-7.5, -7, -6.5].forEach((x, i) => B.obj('Dial ' + (i + 1), [MR('cylinder', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Turn dial ' + (i + 1), range: 2.4 }, scr(dialS)], { position: [x, H1 + 1.25, -26.8], scale: [0.3, 0.1, 0.3], rotation: [90, 0, 0] }));
  B.obj('RedKey', [MR('cube', '#d62828', { style: 'shiny' }), COL({ isTrigger: true }), { type: 'Item', name: 'Red Key', pickup: 'interact', goes: 'inventory', icon: '🔑', message: 'got red key', sound: 'coin', desc: 'Opens the red door', leaveBehind: true }], { position: [-7, -40, -26.6], scale: [0.35, 0.12, 0.12] });
  B.spot('RedKeySpot', [-7, H1 + 1.9, -26.55]);
  B.obj('AtticHatch', [MR('cube', '#6b4a2f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pull the cord', range: 3.4 }, scr(hatchS)], { position: [-6, H2 - 0.1, -21.5], scale: [1.6, 0.22, 1.6] });
  B.spot('AtticHatchOpen', [-6, -40, -21.5]); deco('Hatch Cord', [-6, H2 - 0.8, -21.5], [0.03, 1.2, 0.03], '#e9e2d6');
  B.obj('AtticLadder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }], { position: [-6, -40, -20.9], scale: [0.9, FH + 0.4, 0.15] }); B.spot('AtticLadderSpot', [-6, H1 + FH / 2 + 0.1, -20.75]);
  // the study (back right): his desk, newspaper clippings about the missing kids
  B.box('Study Desk', [7, H1 + 0.8, -35.2], [2.6, 0.1, 1.1], '#6b4a2f'); B.box('Desk Leg', [7, H1 + 0.4, -35.2], [2.4, 0.8, 0.9], '#5c3a21');
  B.obj('Newspaper Clippings', [MR('cube', '#fffdf2'), COL(), { type: 'Popup', title: 'Clippings on the wall', text: 'RAVEN… no, MAPLE STREET GIRL STILL MISSING. LOCAL BOY VANISHES. Every article has the same circle drawn on the map: this street. Under one, in his handwriting: “Not my boy. Never again.”', style: 'paper', prompt: 'Read' }], { position: [7, H1 + 2.1, -35.85], scale: [2, 1.2, 0.03] });
  B.obj('Study Wardrobe', [MR('cube', '#5c3a21'), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [11.4, H1 + 1.3, -29], scale: [0.9, 2.6, 1.4] });
  // the junk room (back left): piles of old furniture
  B.box('Old Sofa', [-8, H1 + 0.45, -34.8], [3, 0.8, 1.1], '#7f5539'); box([-11, H1 + 0.5, -30.5]); box([-11, H1 + 1.4, -30.5], 0.8); B.box('Old Lamp', [-4, H1 + 0.8, -35], [0.4, 1.6, 0.4], '#adb5bd', null, { shape: 'cylinder' });
  // the attic: under the roof, dusty, his secrets
  B.light('Attic Bulb', [0, H2 + 2.5, -27], 'point', '#ffd8a8', 0.6, 9);
  B.obj('Old Photo', [MR('cube', '#e9c46a'), COL(), { type: 'Popup', title: 'An old photo', text: 'Mr. Grimsby, smiling, with a woman and a boy on his shoulders. Written on the back: “Toby’s 6th birthday. Before everything.”', style: 'paper', prompt: 'Look' }], { position: [4, H2 + 0.6, -27], scale: [0.45, 0.06, 0.35] });
  box([2, H2 + 0.5, -30]); box([-3, H2 + 0.5, -24]); B.box('Old Trunk', [6, H2 + 0.4, -24], [1.4, 0.8, 0.8], '#7f5539'); B.box('Rocking Chair', [-6, H2 + 0.6, -30], [0.7, 1.2, 0.9], '#6b4a2f');

  // ===== the backyard: fence, shed (crowbar!), boxes, garden =====
  for (const [x, z, w, d] of [[-14, -11.2, 12, 0.1], [14, -11.2, 12, 0.1], [-22, -38, 0.1, 54], [22, -38, 0.1, 54], [0, -65, 44, 0.1]]) B.box('Fence', [x, 0.75, z], [w, 1.5, d || 0.1], '#e9e2d6', null, { mr: { pattern: 'planks', tiling: 1.5 } });
  deco('His Path', [0, 0.04, -14.6], [1.6, 0.05, 6.8], '#c2a77c');
  box([9, 0.5, -40]); box([10.3, 0.5, -40.6]); box([9.6, 1.4, -40.3], 0.8);
  B.box('Shed Wall', [-14, 1.6, -50], [6, 3.2, 0.2], '#8a5a3c', null, { mr: { pattern: 'planks' } }); B.box('Shed Wall', [-17, 1.6, -47.5], [0.2, 3.2, 5], '#8a5a3c', null, { mr: { pattern: 'planks' } }); B.box('Shed Wall', [-11, 1.6, -47.5], [0.2, 3.2, 5], '#8a5a3c', null, { mr: { pattern: 'planks' } });
  B.wall('Shed Front', 'x', -17, -11, -45, H0, 3.1, 0.2, '#8a5a3c', [{ c: -14, w: 1.5, h: 2.4, b: 0 }], { mr: { pattern: 'planks' } });
  B.box('Shed Roof', [-14, 3.4, -47.5], [6.6, 0.25, 5.8], '#6d4c41', null, { rot: [8, 0, 0] });
  B.obj('Shed Door', [MR('cube', '#6b3d1f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, key: 'Shed Key', lockedText: 'A padlock. The key must be in the house somewhere.', sound: 'creak' }], { position: [-14, 1.3, -45], scale: [1.5, 2.4, 0.1] });
  deco('Pegboard', [-14, 1.7, -49.85], [3, 1.4, 0.05], '#c79a5a', { mr: { pattern: 'dots' } });
  B.obj('Crowbar', [MR('cube', '#c1121f', { style: 'metal' }), COL({ isTrigger: true }), { type: 'Item', name: 'Crowbar', pickup: 'interact', goes: 'inventory', icon: '🪛', message: 'got crowbar', sound: 'coin', desc: 'Pries things open' }], { position: [-14, 1.7, -49.7], scale: [0.08, 1, 0.08], rotation: [0, 0, 30] });
  B.box('Shed Bench', [-16.2, 0.5, -48], [1, 1, 3], '#8a5a3c'); box([-12, 0.5, -48.8]);
  B.light('Shed Bulb', [-14, 2.9, -47.5], 'point', '#ffd8a8', 0.7, 7);
  // garden things: a dog house, a lawnmower, a washing line, flowerbeds
  B.box('Dog House', [12, 0.8, -55], [2, 1.6, 2.2], '#c1121f', null, { mr: { pattern: 'planks' } }); deco('Dog House Roof', [12, 1.9, -55], [2.4, 0.8, 2.6], '#6d4c41', { shape: 'gable' });
  B.box('Lawnmower', [4, 0.4, -46], [0.8, 0.6, 1.1], '#e63946');
  for (const x of [-4, 4]) B.box('Line Post', [x, 1.2, -58], [0.12, 2.4, 0.12], '#adb5bd'); deco('Washing Line', [0, 2.3, -58], [8, 0.03, 0.03], '#fffdf2'); for (const [x, c] of [[-2, '#ffb4a2'], [0.5, '#a8dadc'], [2.5, '#ffd166']]) deco('Washing', [x, 1.8, -58], [1, 0.9, 0.04], c);
  for (const x of [-18, 18]) deco('Flowerbed', [x, 0.1, -30], [2.4, 0.2, 10], '#6d4c41');
  B.obj('Fuse Box', [MR('cube', '#cfd8dc', { style: 'metal' }), COL(), { type: 'Popup', title: 'The fuse box', text: 'DANGER! HIGH VOLTAGE. Wires lead from it down into the ground… to the basement?', style: 'paper', prompt: 'Look' }], { position: [X0 - 0.2, 1.6, -29], scale: [0.2, 0.9, 0.7] });
  // the ball and the trigger zones of the prologue
  B.obj('Zone: reached ball', [COL({ isTrigger: true }), scr(common.zone, { message: 'reached ball', once: true })], { position: [5, 1, -9], scale: [5, 2, 4] });
  B.obj('Ball', [MR('sphere', '#ff4f5a', { style: 'shiny', pattern: 'stripes' }), COL({ shape: 'sphere' })], { position: [-20, 0.4, 7], scale: [0.6, 0.6, 0.6] });
  B.spot('BallStop', [5.5, 0.45, -9.5]);

  // ===== UNDER THE HOUSE: utility room (stairs come down from the red door), the washing machine, the hidden room, the FAKE window =====
  B.stairsX('Basement Stairs', -22, H0, -3.8, HB, -11.2, 2.2, '#6b4a2f');
  B.room('Utility Room', X0, -2.5, -30, ZF + 0.3, HB, 2.85, '#9aa5b1', { s: [{ c: -8, w: 1.2, h: 1.3, b: 0 }] }, { floor: '#6c757d', floorPattern: 'tiles', noCeil: true });
  deco('Utility Ceiling', [-7.25, -1.05, -26.6], [9.5, 0.1, 6.8], '#555');
  for (let i = 0; i < 4; i++) deco('Pipe', [-11.6, HB + 0.9 + i * 0.45, -24], [0.15, 0.15, 11], i % 2 ? '#b08968' : '#868e96', { shape: 'cylinder', rot: [90, 0, 0], mr: { style: 'metal' } });
  B.box('Boiler', [-3.6, HB + 1, -28.8], [1.2, 2, 1.2], '#adb5bd', null, { shape: 'cylinder', mr: { style: 'metal' } });
  B.obj('Washing Machine', [MR('cube', '#f8f9fa', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Look at the washing machine', range: 2.4 }, scr(common.aside, { message: 'washer moved', to: 'Washer Aside' })], { position: [-8, HB + 0.7, -29.4], scale: [1.2, 1.4, 1] });
  deco('Washer Door', [-8, HB + 0.75, -28.88], [0.7, 0.7, 0.04], '#4dabf7', { shape: 'cylinder', rot: [90, 0, 0] });
  B.spot('Washer Aside', [-10.3, HB + 0.7, -29.2]);
  B.box('Utility Shelf', [-3.2, HB + 1.1, -24], [0.8, 2.2, 3], '#6b4a2f', null, { mr: { pattern: 'planks' } });
  for (let i = 0; i < 3; i++) deco('Paint Can', [-3.2, HB + 1.45, -25 + i * 0.9], [0.3, 0.35, 0.3], ['#e63946', '#ffd166', '#4361ee'][i], { shape: 'cylinder' });
  for (const [x, z, k] of [[-10.5, -23.6, 0], [-10.4, -24.6, 0], [-10.45, -24.1, 1]]) B.box('Cardboard Box', [x, HB + 0.3 + k * 0.6, z], [0.8, 0.6, 0.8], '#c79a5a', null, { mr: { pattern: 'planks' } });
  B.light('Utility Bulb', [-7, HB + 2.5, -25], 'point', '#e0f0ff', 0.9, 9);
  B.room('Hidden Room', -11.5, -4.5, ZB + 0.5, -30, HB, 2.6, '#e9d8a6', { n: [{ c: -8, w: 1.2, h: 1.3, b: 0 }], s: [{ c: -9.5, w: 1.4, h: 1.2, b: 0.8 }, { c: -6.5, w: 1.4, h: 1.2, b: 0.8 }] }, { floor: '#a68a64' });
  B.box('Air Mattress', [-10, HB + 0.15, -32.6], [1.4, 0.3, 2.2], '#4361ee'); deco('Soda Cans', [-5.4, HB + 0.15, -31], [0.6, 0.3, 0.4], '#e63946'); B.box('Food Boxes', [-5.4, HB + 0.3, -34], [0.8, 0.6, 0.6], '#f4a261');
  B.obj('Comic Book', [MR('cube', '#ffd166'), COL(), { type: 'Popup', title: 'A comic book', text: 'Someone has been living down here… The name on the cover says TOBY G. Who is Toby?', style: 'paper', prompt: 'Read' }], { position: [-8.6, HB + 0.35, -31.4], scale: [0.4, 0.04, 0.55] });
  deco('Painted Sky', [-6.5, HB + 1.4, ZB + 0.25], [1.4, 1.2, 0.05], '#8ecae6', { mr: { style: 'glow' } }); deco('Painted Grass', [-6.5, HB + 0.95, ZB + 0.27], [1.4, 0.3, 0.04], '#52b788');
  for (const x of [-9.5, -6.5]) { deco('Window Frame', [x, HB + 2.05, ZB + 0.62], [1.6, 0.1, 0.08], '#fffdf2'); deco('Window Frame', [x, HB + 0.75, ZB + 0.62], [1.6, 0.1, 0.08], '#fffdf2'); }
  deco('Takeaway Box', [-5.6, HB + 0.2, -31.8], [0.3, 0.35, 0.3], '#fffdf2'); deco('Takeaway Box', [-5.2, HB + 0.2, -32.2], [0.3, 0.35, 0.3], '#fffdf2'); deco('Takeaway Logo', [-5.6, HB + 0.25, -31.64], [0.15, 0.12, 0.01], '#e63946');
  for (let i = 0; i < 5; i++) deco('Soda Can', [-11 + i * 0.35, HB + 0.1, -34 + (i % 2) * 0.4], [0.1, 0.2, 0.1], ['#e63946', '#4361ee', '#2dc653'][i % 3], { shape: 'cylinder', rot: [i === 3 ? 90 : 0, 0, 0] });
  deco('Pillow', [-10, HB + 0.38, -33.4], [0.9, 0.15, 0.4], '#fffdf2'); deco('Blanket', [-10, HB + 0.32, -32.3], [1.3, 0.05, 1.3], '#e76f51', { rot: [0, 12, 0] });
  B.obj('Window Painting', [MR('cube', '#8ecae6', { style: 'glow', pattern: 'stripes' }), COL(), { type: 'Interactable', prompt: 'Look at the window', range: 2.4 }, scr(common.aside, { message: 'fake window broke', to: 'Painting Aside' })], { position: [-9.5, HB + 1.4, ZB + 0.55], scale: [1.4, 1.2, 0.06] });
  B.spot('Painting Aside', [-11, HB + 0.65, ZB + 1.2]);
  B.obj('Glass Breaker Can', [MR('cylinder', '#adb5bd', { style: 'metal' }), COL(), RB(1), { type: 'Carryable', throwForce: 14, hold: 1.2, noisy: true }], { position: [-5.6, HB + 0.5, -32.6], scale: [0.25, 0.35, 0.25] });
  B.light('Hidden Lamp', [-8, HB + 2.2, -33], 'point', '#ffe8c2', 0.8, 6);

  // ===== MR. GRIMSBY =====
  B.spot('NeighbourHome', [0, 1.3, -27]);
  B.obj('NeighbourRoute', [{ type: 'Path', points: [[-1, 0.4, -20], [-1, 0.4, -31], [5, 0.4, -31], [9.5, 0.4, -29.5], [9.5, 0.4, -24], [5, 0.4, -21], [-1, 0.4, -20], [-1, 0.4, -27], [-6, 0.4, -27], [-5, 0.4, -28.6], [-5, 0.4, -31.5], [-7, 0.4, -33.5], [-1, 0.4, -33]], smooth: false, closed: true, show: false }]);
  // his side of the street: he never leaves it (the middle of the road is z = 0), and can't see or hear you on your side
  B.obj('Grimsby Side', [], { position: [0, 10, -80], scale: [320, 100, 160] });
  if (!online) { const nb = grimsby(B, [-1.2, 1.3, -22], -90, { route: 'NeighbourRoute', start: 'Calm', floors: true, stayIn: 'Grimsby Side' }); nb.components.push(scr(brain)); }
  // ===== prologue cutscene =====
  B.shot('Shot Window', [8.2, 1.95, -16.4]); B.shot('Shot Close', [7.2, 1.8, -17.2]); B.shot('Shot Keybox', [-4.5, H1 + 2, -23]); B.spot('KeyboxSpot', [-6.6, H1 + 1.3, -25.4]);
  if (online) {
    B.shot('Shot Grimsby House', [14, 6, -6]); B.shot('Shot Street', [-10, 3, 6]);
    cutscene(p, 'You Are Grimsby', [
      { type: 'camera', move: 'cut', camera: 'Shot Grimsby House', target: 'Red Door', seconds: 0 }, { type: 'sound', name: 'growl' },
      { type: 'title', small: 'YOU ARE', text: 'MR. GRIMSBY', seconds: 2.4 },
      { type: 'say', speaker: 'Neighbour', text: 'Kids. Sneaking around MY house again. Not today.', seconds: 2.6 },
      { type: 'say', speaker: '', text: 'E catch · Q camera · V view cameras · click tomato · Z exercise · X sleep · T watch TV', seconds: 3.4 },
      { type: 'camera', move: 'player', seconds: 0.8 }
    ], { skippable: true });
    cutscene(p, 'You Are A Kid', [
      { type: 'camera', move: 'cut', camera: 'Shot Street', target: 'Red Door', seconds: 0 }, { type: 'sound', name: 'scream' },
      { type: 'title', small: 'YOU ARE', text: 'A KID ON MAPLE STREET', seconds: 2.4 },
      { type: 'say', speaker: '', text: 'Someone is locked behind that RED DOOR. Find the red key… and don\'t let Mr. Grimsby catch you!', seconds: 3.2 },
      { type: 'camera', move: 'player', seconds: 0.8 }
    ], { skippable: true });
    cutscene(p, 'Got One', [{ type: 'shake', strength: 0.4, seconds: 0.4 }, { type: 'say', speaker: 'Neighbour', text: 'GOTCHA! And STAY OUT!', seconds: 1.6 }]);
    cutscene(p, 'Caught!', [
      { type: 'sound', name: 'gotcha' }, { type: 'shake', strength: 0.6, seconds: 0.5 }, { type: 'fade', to: 'black', seconds: 0.4 },
      { type: 'move', object: 'Player', to: 'CaughtSpot', mode: 'teleport' }, { type: 'camera', move: 'player', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.8 },
      { type: 'say', speaker: 'Neighbour', text: 'STAY AWAY FROM MY HOUSE!', seconds: 2 }
    ]);
  } else {
    cutscene(p, 'The Red Padlock', [
      { type: 'camera', move: 'cut', camera: 'Shot Window', target: 'Red Door', seconds: 0 },
      { type: 'sound', name: 'scream' }, { type: 'shake', strength: 0.12, seconds: 0.5 },
      { type: 'say', speaker: '', text: '???: LET ME OUT! Dad, PLEASE, let me out!', seconds: 2.2 },
      { type: 'say', speaker: 'Neighbour', text: 'Quiet in there. Nobody can know you exist. Nobody.', seconds: 2.4 },
      { type: 'sound', name: 'locked' }, { type: 'camera', move: 'glide', camera: 'Shot Window', target: 'Neighbour', seconds: 1.2, ease: 'smooth' },
      { type: 'rotate', object: 'Neighbour', faceTo: 'Shot Window', seconds: 0.5 },
      { type: 'sound', name: 'growl' }, { type: 'say', speaker: 'Neighbour', text: 'YOU! What did you SEE?!', seconds: 1.4 },
      { type: 'music', name: 'chase' },
      { type: 'move', object: 'Neighbour', to: 'WindowInside', mode: 'glide', seconds: 0.9, ease: 'ease in' },
      { type: 'hide', object: 'Peek Glass' }, { type: 'sound', name: 'glassbreak' }, { type: 'shake', strength: 0.6, seconds: 0.6, together: true },
      { type: 'camera', move: 'glide', camera: 'Shot Close', target: 'Neighbour', seconds: 0.35, ease: 'ease out' },
      { type: 'sound', name: 'grab' }, { type: 'fade', to: 'black', seconds: 0.35 },
      { type: 'music', name: 'spooky' }, { type: 'wait', seconds: 0.8 },
      { type: 'move', object: 'Neighbour', to: 'KeyboxSpot', mode: 'teleport' }, { type: 'camera', move: 'cut', camera: 'Shot Keybox', target: 'Key Box', seconds: 0 },
      { type: 'title', small: 'LATER THAT DAY', text: 'Upstairs…', seconds: 2.4, together: true },
      { type: 'fade', to: 'clear', seconds: 1 },
      { type: 'say', speaker: 'Neighbour', text: 'The red key stays locked in here. Only I know the numbers.', seconds: 2.8 },
      { type: 'fade', to: 'black', seconds: 0.8 },
      { type: 'move', object: 'Front Board', to: 'Board Spot', mode: 'teleport' }, { type: 'move', object: 'Neighbour', to: 'NeighbourHome', mode: 'teleport' }, { type: 'move', object: 'Player', to: 'WakeSpot', mode: 'teleport' },
      { type: 'camera', move: 'player', seconds: 0 }, { type: 'wait', seconds: 0.4 }, { type: 'fade', to: 'clear', seconds: 1 },
      { type: 'say', speaker: '', text: 'He threw you out on the street. But who was screaming behind that red door?', seconds: 3 }
    ]);  }

  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [-24, 1.5, 9], rotation: [0, 90, 0] }).tag = 'Player';
  if (online) B.obj('GrimsbyTV', [], { position: [11.5, 1.3, -22.5] });
  return s;
}

/* ---------------- ACT 1, PART 2: THE BASEMENT ---------------- */
const BS_STORY = `# 📜 THE BASEMENT: a big maze under Mr. Grimsby's house.
# Switches open grates, chairs block doors, the BREAKER turns off the sparks, the GENERATOR powers the EXIT.
global breakerOn = yes
global genOn = no
global chaseOn = no
global caught = 0
global bricksOpen = no

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "spooky", 0.35
    title "THE BASEMENT", 3, "It goes on and on…"
    objective("Behind the painting… a whole maze! Look around (F = flashlight)")
    keepItem "Flashlight", yes
end

when message "grate a open"
    showMessage "CLANK! A metal grate opened somewhere near the start.", 3
    objective("A grate opened. Find it and keep going")
end

when message "red room"
    showMessage "A red light bulb… and a wooden puppet, watching the grate.", 3
    objective("There's a switch near the puppet")
end

when message "grate b open"
    showMessage "The grate lifts. Behind it: a big FENCED room… with a GENERATOR.", 4
    objective("Get to the generator")
end

when message "at fence"
    objective("The fence is too tall. Find another way in… try the door at the end")
end

when message "door 1 free"
    showMessage "The door is free. Now there's a shortcut back to the start!", 3
end

when message "door 2 free"
    objective("Go through the door")
end

when message "brick room"
    if not bricksOpen
        objective("Those BLACK BRICKS on the wall look different… throw something at them!")
    end
end

when message "bricks broke"
    bricksOpen = yes
    showMessage "CRASH! A hole into the generator room!", 3
    if breakerOn
        objective("The generator controls are behind the SPARKING wires. Don't touch them!")
    else
        objective("Start the generator (the red lever)")
    end
end

when message "zapped"
    objective("Turn off the electricity first: there was a BREAKER near the start")
end

when message "breaker off"
    showMessage "🔌 Click. Every light flickers… the sparks have stopped!", 3
    if not genOn
        objective("The sparks are off. Go back and start the generator (the red lever)")
    end
end

when message "breaker on"
    showMessage "⚡ The power is back on. The wires are sparking again.", 3
end

when message "generator on"
    genOn = yes
    shake 0.2, 1
    showMessage "🟢 The generator ROARS! The EXIT sign lights up.", 4
    ExitSignLit.goTo ExitSignSpot.position
    objective("Find the green EXIT door in the brick room and flip the switch")
end

when message "exit open"
    objective("Through the EXIT…")
end

when message "chase start"
    if not chaseOn
        chaseOn = yes
        broadcast "hunt"
        playSound "growl"
        showMessage "😱 HE'S BEHIND YOU! RUN!", 3
        objective("RUN to the end of the corridor!")
    end
end

when message "basement caught"
    caught = caught + 1
    fadeOut 0.4
    Player.goTo CorridorStart.position
    wait 0.7
    fadeIn 0.6
    showMessage "He dragged you back… RUN, don't stop!", 3
end

when message "at exit door"
    playCutscene "End of Act 1"
end
`;
const BS_HINTS = `when key pressed "h"
    if Grate_A_shut()
        showMessage "Hint: there's a switch in the storage room off the long hall (left side of the start).", 5
    elif not genOn and not bricksOpen
        showMessage "Hint: red room → puppet switch → fenced room → move the chair from the door at the end → throw a box at the BLACK BRICKS.", 7
    elif not genOn and breakerOn
        showMessage "Hint: the BREAKER is on the wall of the start room. The blocked door in the south hall: pull the chair from the other side for a shortcut.", 7
    elif not genOn
        showMessage "Hint: go back through the black brick hole and pull the red generator lever.", 5
    else
        showMessage "Hint: the EXIT door is in the brick room. Flip the green switch next to it, then RUN.", 5
    end
end
function Grate_A_shut()
    return find("Grate A").y < 2.5
end
`;
const BS_LEVER = `# A switch: press E to pull it. Sends its message once.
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
const BS_BREAKER = `# 🔌 THE MAIN BREAKER: turns ALL the electricity down here on or off.
when interact
    breakerOn = not breakerOn
    playSound "switch"
    flickerLights 0.6
    if breakerOn
        broadcast "breaker on"
    else
        broadcast "breaker off"
    end
end
`;
const BS_SPARKS = `# ⚡ Sparking wires: they zap you while the breaker is on.
when message "breaker off"
    goTo SparksOff.position
end
when message "breaker on"
    goTo SparksOn.position
end
every 1.5 seconds
    if breakerOn and distanceTo(Player) < 10
        playSound "sparks", 0.4
    end
end
when touch "Player"
    if breakerOn
        playSound "sparks"
        shake 0.3, 0.3
        Player.goTo SparkBack.position
        showMessage "⚡ ZAP! The wires are live!", 2
        broadcast "zapped"
    end
end
`;
const BS_GENLEVER = `# 🟥 The generator lever: powers the EXIT.
when interact
    if genOn
        say "It's running.", 1.5
    else
        playSound "switch"
        turn 0, 0, -60
        playSound "buzz"
        broadcast "generator on"
    end
end
`;
const BS_EXITSW = `# 🟩 The EXIT switch: only works when the generator is running.
done = no
when interact
    if done
        return
    end
    if genOn
        done = yes
        playSound "beep"
        broadcast "exit open"
    else
        playSound "click"
        say "Click… nothing. No power to the EXIT.", 2.5
    end
end
`;
const BS_BLOCKED = `# 🪑 This door is blocked by a chair on the OTHER side.
free = no
when message "door 1 free"
    free = yes
end
when interact
    if not free
        playSound "locked"
        say "It won't budge… something is pushed against it from the other side.", 3
    end
end
`;
const BS_BRAIN = `# 🧠 Mr. Grimsby in the basement: waits in the dark until you reach the long corridor…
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
    objective("A wrench! The grate over the stairs in the hall is bolted shut…")
end
when message "hatch open"
    objective("The stairs are open! Find the 3 YELLOW levers: in the yard, on a balcony, and high up in the house (" + levers + "/3)")
end
when message "yellow lever"
    levers = levers + 1
    if levers < 3
        showMessage "💛 Yellow lever " + levers + " of 3. The pipes groan…", 3
        objective("Find the 3 YELLOW levers (" + levers + "/3)")
    else
        playSound "boom"
        shake 0.2, 0.6
        showMessage "💥 BANG! A valve pops off the pipes out in the yard!", 4
        Valve.glideTo ValveDrop.position, 1
        objective("Grab the VALVE and fit it on the tap by the POOL, right at the top of the house")
    end
end
when message "pool drained"
    drained = yes
    showMessage "🌀 GLUG GLUG… the pool drains. The Croc-o-Matic grinds to a stop.", 4
    objective("The pool is empty! Climb down into it: there's something at the bottom…")
end
when message "got shovel"
    objective("A shovel. There's a patch of fresh dirt in the yard, by the west wall…")
end
when message "got model key"
    objective("A tiny key! It fits the MODEL HOUSE in Toby's room (level 2)")
end
when message "model open"
    objective("The model house is a copy of the real house! Its tiny bathroom has an empty bathtub…")
end
when message "got crowbar"
    objective("A CROWBAR! Pry the boards off the back gate (west wall)")
end
when message "got blue key"
    objective("A BLUE KEY! It opens the gate to the trampoline deck by the west wall. Bounce… and steer over the wall!")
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
        showMessage "Hint: yellow levers: the metal pump shed in the yard, the balcony on level 2, and the storage room on level 3 (climb the ladder in Toby's room).", 6
    elif not drained
        showMessage "Hint: take the valve from the yard pipes up to the pool room at the very top (ladder in the level 3 bathroom) and use the tap.", 6
    else
        showMessage "Hint: BLUE KEY at the bottom of the pool → trampoline deck gate → bounce and steer over the wall. Or: shovel → dig → tiny key → model house → duck → crowbar → back gate.", 7
    end
end
`;
const A2_HATCH = `# 🔩 The bolted grate in front of the stairs: needs a wrench.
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
        objective("Evicted?! No rent money… time to go home")
        wait 1.5
        broadcast "packed"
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
  const story = S('Basement story', BS_STORY), hints = S('Basement hints', BS_HINTS), lever = S('Switch', BS_LEVER), breaker = S('Breaker', BS_BREAKER), sparks = S('Sparking wires', BS_SPARKS), genLever = S('Generator lever', BS_GENLEVER), exitSw = S('Exit switch', BS_EXITSW), blocked = S('Blocked door', BS_BLOCKED), brain = S('Grimsby (basement)', BS_BRAIN);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  const CON = '#5c5f66', FL = '#3b3d42';
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.light('Moon', [0, 40, 0], 'sun', '#7d8cff', 0.12, 12, { rot: [60, 20, 0] });
  const H = 3.2;
  const bulb = (pos, c, b) => B.light('Bulb', pos, 'point', c || '#ffd08a', b || 0.9, 9);
  const dk = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true }, x || {}));
  const box = (pos, sz) => B.obj('Cardboard Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(2), { type: 'Carryable', throwForce: 13, hold: 1.4, noisy: true }], { position: pos, scale: sz || [0.7, 0.6, 0.7] });
  // ---- the maze is painted on a 1 m grid; walls are made where floor meets no-floor ----
  const GX0 = -10, GW = 72, GD = 98, grid = new Uint8Array(GW * GD);
  const cell = (x, j) => (x - GX0 >= 0 && x - GX0 < GW && j >= 0 && j < GD) ? grid[j * GW + (x - GX0)] : 0;
  const RECTS = [
    ['Start Room', 0, 12, 0, -8, '#5c5f66'], ['Long Hall', 1, 4, -8, -30], ['Storage Door', 4, 5, -14, -17], ['Storage', 5, 12, -12, -20, '#6b5e4f'],
    ['Boiler Door', 0, 1, -22, -25], ['Boiler Room', -8, 0, -20, -26, '#4a4e57'], ['South Hall', 1, 22, -27, -30], ['Junk Door', 14, 17, -22, -27], ['Junk Room', 13, 20, -14, -22, '#57504a'],
    ['South Hall East', 22, 29, -27, -30], ['East Hall', 12, 30, -2, -5], ['Pipe Hall', 26, 29, -5, -27], ['Chair Room', 20, 26, -8, -13, '#4f4a57'],
    ['Red Room', 30, 40, 0, -10, '#4a2f33'], ['Puppet Hall', 40, 52, -4, -7], ['Workshop', 52, 60, 0, -10, '#5a4a3a'], ['Grate Hall', 33, 36, -10, -16],
    ['Fence Front', 30, 49, -16, -20, '#4a4e57'], ['Generator Room', 30, 49, -20, -32, '#3d4148'], ['Side Hall', 49, 52, -16, -20], ['Brick Room', 50, 58, -20, -32, '#4f4640'],
    ['Brick Hole', 49, 50, -24, -27], ['Exit Corridor', 53, 56, -32, -96, '#8d939a']
  ];
  for (const [n, x0, x1, za, zb, wc] of RECTS) {
    for (let j = -za; j < -zb; j++) for (let x = x0; x < x1; x++) grid[j * GW + (x - GX0)] = 1;
    B.box('Floor', [(x0 + x1) / 2, -0.1, (za + zb) / 2], [x1 - x0, 0.2, za - zb], n === 'Exit Corridor' ? '#6c737a' : '#3b3d42', null, { mr: { pattern: 'tiles', tiling: 0.4 } });
    dk('Ceiling', [(x0 + x1) / 2, H + 0.1, (za + zb) / 2], [x1 - x0, 0.2, za - zb], '#24262b');
  }
  const wallCol = (x, z) => { for (const [n, x0, x1, za, zb, wc] of RECTS) if (wc && x >= x0 - 0.6 && x <= x1 + 0.6 && z <= za + 0.6 && z >= zb - 0.6) return wc; return '#5c5f66'; };
  const wall = (cx, cz, sx, sz) => B.box('Wall', [cx, H / 2, cz], [sx, H, sz], wallCol(cx, cz), null, { mr: { pattern: 'bricks', tiling: 1.8 } });
  for (let j = 0; j <= GD; j++) { let run = -1; for (let x = GX0; x <= GX0 + GW; x++) { const edge = x < GX0 + GW && cell(x, j - 1) !== cell(x, j); if (edge && run < 0) run = x; if (!edge && run >= 0) { wall((run + x) / 2, -j, x - run + 0.3, 0.3); run = -1; } } }
  for (let x = GX0; x <= GX0 + GW; x++) { let run = -1; for (let j = 0; j <= GD; j++) { const edge = j < GD && cell(x - 1, j) !== cell(x, j); if (edge && run < 0) run = j; if (!edge && run >= 0) { wall(x, -(run + j) / 2, 0.3, j - run + 0.3); run = -1; } } }
  const pipes = (x0, x1, z) => { for (let i = 0; i < 2; i++) dk('Pipe', [(x0 + x1) / 2, H - 0.3 - i * 0.3, z], [x1 - x0, 0.14, 0.14], i ? '#b08968' : '#868e96', { shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'metal' } }); };
  const pipesZ = (z0, z1, x) => { for (let i = 0; i < 2; i++) dk('Pipe', [x, H - 0.3 - i * 0.3, (z0 + z1) / 2], [0.14, 0.14, Math.abs(z1 - z0)], i ? '#b08968' : '#868e96', { shape: 'cylinder', rot: [90, 0, 0], mr: { style: 'metal' } }); };
  // ===== START ROOM: you climb in through the hole behind the painting =====
  dk('Painting Hole', [6, 1.3, -0.12], [1.6, 1.4, 0.05], '#0b0b0f'); dk('Hole Frame', [6, 2.05, -0.14], [1.9, 0.15, 0.06], '#6b4a2f');
  B.obj('Breaker', [MR('cube', '#adb5bd', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Flip the main breaker', range: 2.2 }, scr(breaker)], { position: [0.2, 1.5, -4], scale: [0.25, 0.8, 0.6] });
  dk('Breaker Sign', [0.17, 2.2, -4], [0.04, 0.3, 0.9], '#ffd60a'); dk('Breaker Lamp', [0.15, 1.95, -3.75], [0.1, 0.1, 0.1], '#2dc653', { shape: 'sphere', mr: { style: 'glow' } });
  pipesZ(0, -8, 0.4); B.box('Shelf', [11.4, 1.2, -6], [1, 2.4, 3], '#6b4a2f', null, { mr: { pattern: 'planks' } });
  box([10, 0.3, -1.2]); box([10.8, 0.3, -1.4]); box([10.4, 0.9, -1.3], [0.6, 0.5, 0.6]);
  B.obj('Old Note', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'Scratched on the wall', text: 'The BREAKER turns off ALL the power down here. Keep it on. — T', style: 'paper', prompt: 'Read' }], { position: [0.17, 1.5, -6.5], scale: [0.04, 0.5, 0.6] });
  bulb([6, 2.8, -4], '#ffb36b', 0.8);
  // ===== GRATE A (opened by the switch in the storage room) =====
  B.obj('Grate A', [MR('cube', '#868e96', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Door', kind: 'lift', openBy: 'message', message: 'grate a open', slide: 3, seconds: 1.5, sound: 'creak' }], { position: [13, 1.6, -3.5], scale: [0.15, 3.2, 3] });
  // ===== LONG HALL + side rooms =====
  pipesZ(-8, -30, 1.4); bulb([2.5, 2.8, -15], '#ffd08a', 0.6); bulb([2.5, 2.8, -26], '#ffd08a', 0.5);
  for (const z of [-11, -19.5]) B.box('Old Chair', [3.4, 0.45, z], [0.6, 0.9, 0.6], '#6d4c41');
  B.box('Storage Shelf', [8.5, 1.4, -12.6], [6, 2.8, 0.9], '#6b4a2f', null, { mr: { pattern: 'planks' } }); B.box('Storage Shelf', [8.5, 1.4, -19.4], [6, 2.8, 0.9], '#6b4a2f', null, { mr: { pattern: 'planks' } });
  for (let i = 0; i < 4; i++) dk('Jars', [6.5 + i * 1.3, 1.9, -12.6], [0.5, 0.5, 0.5], ['#e9c46a', '#e76f51', '#2a9d8f', '#f4a261'][i], { shape: 'cylinder' });
  box([7, 0.3, -16]); box([9.5, 0.3, -17.2]); box([8, 0.3, -15], [0.5, 0.5, 0.5]);
  B.obj('Switch 1', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the switch', range: 2 }, scr(lever, { message: 'grate a open' })], { position: [11.8, 1.4, -16], scale: [0.1, 0.6, 0.1] });
  dk('Switch Plate', [11.85, 1.4, -16], [0.05, 0.8, 0.5], '#495057'); bulb([8.5, 2.8, -16], '#ffe8c2', 0.7);
  B.box('Boiler', [-6.5, 1.2, -23], [1.6, 2.4, 1.6], '#adb5bd', null, { shape: 'cylinder', mr: { style: 'metal' } }); B.box('Boiler', [-3.5, 1, -24.6], [1.2, 2, 1.2], '#868e96', null, { shape: 'cylinder', mr: { style: 'metal' } });
  pipes(-8, 0, -20.4); bulb([-4, 2.6, -23], '#ff9e5e', 0.6);
  for (let i = 0; i < 6; i++) B.box('Junk', [14 + (i % 3) * 2.2, 0.4 + Math.floor(i / 3) * 0.8, -15.5 - (i % 2) * 1.5], [1.4, 0.8, 1], ['#6c757d', '#7f5539', '#495057'][i % 3]);
  B.box('Broken TV', [18.5, 0.45, -20.5], [1.1, 0.9, 0.8], '#343a40'); dk('TV Screen', [18.5, 0.5, -20.08], [0.8, 0.6, 0.02], '#4cc9f0', { mr: { style: 'glow' } });
  box([15, 0.3, -21]); bulb([16.5, 2.8, -18], '#ffd08a', 0.5);
  // the first chair-door: blocked from the OTHER side
  B.obj('Blocked Door', [MR('cube', '#7f5539', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', openBy: 'message', message: 'door 1 free', angle: 90, seconds: 0.9, sound: 'creak' }], { position: [22, 1.6, -28.5], scale: [3, 3.2, 0.15], rotation: [0, 90, 0] });
  B.obj('Door Handle', [MR('cube', '#ced4da', { style: 'metal' }), { type: 'Interactable', prompt: 'Open the door', range: 2 }, scr(blocked)], { position: [21.85, 1.2, -29.6], scale: [0.08, 0.08, 0.3] });
  B.obj('Chair 1', [MR('cube', '#6d4c41'), COL(), { type: 'Interactable', prompt: 'Pull the chair away', range: 2.2 }, scr(common.aside, { message: 'door 1 free', to: 'Chair 1 Aside' })], { position: [22.6, 0.6, -28.5], scale: [0.7, 1.2, 0.7], rotation: [0, 0, 20] });
  B.spot('Chair 1 Aside', [25, 0.6, -27.6]); bulb([25, 2.8, -28.5], '#ffd08a', 0.5);
  // ===== EAST HALL + PIPE HALL + chair room =====
  pipes(12, 30, -2.4); bulb([20, 2.8, -3.5], '#ffd08a', 0.6); pipesZ(-5, -27, 28.6); bulb([27.5, 2.8, -16], '#9be7ff', 0.5);
  for (let i = 0; i < 7; i++) B.box('Stacked Chairs', [21 + (i % 3) * 1.6, 0.45 + Math.floor(i / 3) * 0.9, -11.5 + (i % 2)], [0.7, 0.9, 0.7], '#6d4c41', null, { rot: [0, i * 25, i % 2 ? 90 : 0] });
  box([24.5, 0.3, -9]);
  // ===== RED ROOM: the red bulb and the puppet =====
  B.light('Red Bulb', [35, 2.7, -5], 'point', '#ff2d2d', 1.3, 12); dk('Red Bulb Glass', [35, 2.85, -5], [0.3, 0.3, 0.3], '#ff4d4d', { shape: 'sphere', mr: { style: 'glow' } }); dk('Bulb Wire', [35, 3.05, -5], [0.03, 0.3, 0.03], '#111');
  const mp = [37.5, 0, -8.8], WOOD = '#d8b27a';
  dk('Puppet Head', [mp[0], 1.95, mp[2]], [0.42, 0.42, 0.42], WOOD, { shape: 'sphere' }); dk('Puppet Eyes', [mp[0], 2, mp[2] + 0.2], [0.26, 0.06, 0.02], '#111');
  dk('Puppet Body', [mp[0], 1.35, mp[2]], [0.45, 0.7, 0.25], '#9d0208'); for (const s of [-1, 1]) { dk('Puppet Arm', [mp[0] + s * 0.32, 1.35, mp[2]], [0.1, 0.6, 0.1], WOOD, { rot: [0, 0, s * 18] }); dk('Puppet Leg', [mp[0] + s * 0.12, 0.7, mp[2]], [0.12, 0.65, 0.12], WOOD); dk('Puppet String', [mp[0] + s * 0.32, 2.5, mp[2]], [0.01, 1.4, 0.01], '#ddd'); }
  dk('Puppet Bar', [mp[0], 3.15, mp[2]], [0.9, 0.06, 0.06], '#6b4a2f'); B.box('Puppet Stand', [mp[0], 0.2, mp[2] - 0.1], [0.8, 0.4, 0.6], '#3d2b1f');
  zone('red room', [33, 1, -3.5], [2, 2, 3]);
  B.obj('Switch 2', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the switch', range: 2 }, scr(lever, { message: 'grate b open' })], { position: [39.8, 1.4, -9], scale: [0.1, 0.6, 0.1] });
  dk('Switch Plate', [39.85, 1.4, -9], [0.05, 0.8, 0.5], '#495057');
  B.obj('Grate B', [MR('cube', '#868e96', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Door', kind: 'lift', openBy: 'message', message: 'grate b open', slide: 3, seconds: 1.5, sound: 'creak' }], { position: [34.5, 1.6, -10.4], scale: [3, 3.2, 0.15] });
  // puppet workshop (a dead end, but creepy)
  pipes(40, 52, -4.4); bulb([46, 2.8, -5.5], '#ffd08a', 0.4);
  B.box('Workbench', [56, 0.5, -9.2], [5, 1, 1.2], '#6b4a2f', null, { mr: { pattern: 'planks' } });
  for (let i = 0; i < 4; i++) { const x = 53.5 + i * 1.7; dk('Hanging Puppet', [x, 2.2, -3], [0.3, 0.8, 0.2], ['#9d0208', '#3a0ca3', '#2a9d8f', '#e9c46a'][i]); dk('Hanging Head', [x, 2.75, -3], [0.28, 0.28, 0.28], WOOD, { shape: 'sphere' }); dk('Hanging String', [x, 3.0, -3], [0.01, 0.4, 0.01], '#ddd'); }
  box([58, 0.3, -1.5]); bulb([56, 2.8, -5], '#ff9e5e', 0.6);
  // ===== THE FENCED GENERATOR ROOM =====
  zone('at fence', [39.5, 1, -18], [18, 2, 2.5]);
  B.box('Tall Fence', [39.5, 1.6, -20], [19, 3.2, 0.12], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal', opacity: 0.55 } });
  B.box('Cage Fence', [34, 1.6, -26], [8, 3.2, 0.12], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal', opacity: 0.55 } });
  B.obj('Generator', [MR('cube', '#2a9d8f', { style: 'metal' }), COL()], { position: [33.5, 0.9, -30.5], scale: [2, 1.8, 2.2] });
  B.box('Generator Lamp', [33.5, 1.95, -30.5], [0.25, 0.25, 0.25], '#ff4f5a', null, { noCol: true, shape: 'sphere', mr: { style: 'glow' } });
  B.obj('Generator Lever', [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Start the generator', range: 2.2 }, scr(genLever)], { position: [31, 1.3, -27.8], scale: [0.1, 0.7, 0.1] });
  dk('Lever Box', [30.25, 1.3, -27.8], [0.4, 1, 0.8], '#495057');
  B.obj('Sparking Wires', [MR('cube', '#7df9ff', { style: 'glow', opacity: 0.35, pattern: 'grid' }), COL({ isTrigger: true }), scr(sparks)], { position: [38, 1.6, -29], scale: [0.5, 3.2, 6] });
  B.spot('SparksOn', [38, 1.6, -29]); B.spot('SparksOff', [38, -20, -29]); B.spot('SparkBack', [41, 1.3, -29]);
  for (let i = 0; i < 6; i++) dk('Live Wire', [38, 0.4 + i * 0.5, -26.5 - i * 0.9], [0.06, 0.06, 3], '#ffd60a', { rot: [i * 30, 0, 0], mr: { style: 'glow' } });
  B.light('Spark Light', [38, 2, -29], 'point', '#7df9ff', 1.2, 8);
  for (let i = 0; i < 5; i++) dk('Cable', [36 + i * 2.5, 0.06, -23.5 + (i % 2)], [3, 0.08, 0.08], '#111', { rot: [0, i * 20, 0] });
  B.box('Electric Cabinet', [47.8, 1.2, -30.8], [1.6, 2.4, 0.8], '#495057', null, { mr: { style: 'metal' } });
  bulb([40, 2.8, -18], '#9be7ff', 0.6); bulb([43, 2.8, -27], '#9be7ff', 0.5);
  // the second chair-door: the chair is on YOUR side this time
  B.obj('Side Door', [MR('cube', '#7f5539', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', openBy: 'message', message: 'door 2 free', angle: 90, seconds: 0.9, away: true, sound: 'creak' }], { position: [49.1, 1.6, -18], scale: [4, 3.2, 0.15], rotation: [0, 90, 0] });
  B.obj('Chair 2', [MR('cube', '#6d4c41'), COL(), { type: 'Interactable', prompt: 'Pull the chair away', range: 2.2 }, scr(common.aside, { message: 'door 2 free', to: 'Chair 2 Aside' })], { position: [48.4, 0.6, -18], scale: [0.7, 1.2, 0.7], rotation: [0, 0, -20] });
  B.spot('Chair 2 Aside', [46.5, 0.6, -16.8]);
  // ===== BRICK ROOM: the black bricks, and the EXIT =====
  zone('brick room', [51.5, 1, -22], [2, 2, 2]);
  B.obj('Black Bricks', [MR('cube', '#1b1b1f', { pattern: 'bricks' }), COL(), { type: 'Breakable', strength: 2, pieces: 14, sound: 'boom', loud: 2, message: 'bricks broke' }], { position: [49.5, 1.6, -25.5], scale: [1, 3.2, 3] });
  for (let i = 0; i < 5; i++) box([54 + (i % 3) * 1.3, 0.3, -27 - Math.floor(i / 3) * 1.4]);
  B.box('Crate Stack', [57, 0.6, -21.5], [1.6, 1.2, 1.6], '#8d6e63', null, { mr: { pattern: 'planks' } });
  bulb([54, 2.8, -24], '#ffd08a', 0.7);
  B.obj('Exit Door', [MR('cube', '#2b2d42', { style: 'metal' }), COL(), { type: 'Door', kind: 'slide', openBy: 'message', message: 'exit open', slide: 3, seconds: 1.5, sound: 'creak' }], { position: [54.5, 1.6, -32], scale: [3, 3.2, 0.15] });
  dk('EXIT Sign', [54.5, 2.95, -31.8], [1.4, 0.35, 0.05], '#3a3a3a');
  B.obj('ExitSignLit', [MR('cube', '#2dc653', { style: 'glow' })], { position: [54.5, -20, -31.75], scale: [1.42, 0.37, 0.05] }); B.spot('ExitSignSpot', [54.5, 2.95, -31.75]);
  B.obj('Exit Switch', [MR('cube', '#2dc653', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Flip the EXIT switch', range: 2.2 }, scr(exitSw)], { position: [57.8, 1.4, -30.5], scale: [0.1, 0.5, 0.25] });
  // ===== THE LONG CORRIDOR to the white door =====
  for (let z = -40; z > -94; z -= 9) { bulb([54.5, 2.9, z], '#f1faee', 0.55); dk('EXIT Arrow', [53.15, 2.4, z], [0.05, 0.35, 1.2], '#2dc653', { mr: { style: 'glow' } }); }
  pipesZ(-32, -96, 55.6);
  zone('chase start', [54.5, 1, -42], [3, 2, 1]);
  B.spot('HuntSpot', [54.5, 1.3, -34]); B.spot('CorridorStart', [54.5, 1.3, -39]);
  B.box('Big Door', [54.5, 1.6, -95.8], [3, 3.2, 0.3], '#f8f9fa', null, { mr: { pattern: 'planks' } });
  [['#e63946', 2.2], ['#4361ee', 1.6], ['#2dc653', 1.0]].forEach(([c, y]) => B.box('Padlock', [55.4, y, -95.6], [0.35, 0.4, 0.15], c, null, { noCol: true, mr: { style: 'shiny' } }));
  B.light('Door Lamp', [54.5, 2.9, -93], 'point', '#ff6b6b', 1, 7);
  zone('at exit door', [54.5, 1, -93], [3, 2, 1.4]);
  B.spot('GrabSpot', [54.5, 1.3, -91]); B.shot('Shot Exit', [55.6, 1.9, -92.2]);
  const nb = grimsby(B, [70, 1.3, -60], 0, { start: 'Calm', caughtMsg: 'basement caught', speed: 5, style: 'lift', shout: 'NOBODY COMES DOWN HERE!' });
  nb.components.push(scr(brain));
  B.box('Hidden Pocket', [70, -0.1, -60], [3, 0.2, 3], '#3b3d42');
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
  B.obj('Player', [PLAYER({ flashlight: 'toggle' }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [6, 1.3, -1.6], rotation: [0, 180, 0] }).tag = 'Player';
  return s;
}

/* =====================================================================
 * SCENE 3: LOCKED IN (Act 2)
 * ===================================================================== */
function buildAct2(p, S, common) {
  const s = scene(p, 'Locked In', { sky: 'sunset', fog: true, fogDensity: 0.006, ambient: 0.75, gravity: -18 });
  const B = builder(s);
  const story = S('Act 2 story', A2_STORY), hints = S('Act 2 hints', A2_HINTS), hatch = S('Bolted grate', A2_HATCH), fridge = S('Fridge', A2_FRIDGE), tap = S('Pool tap', A2_TAP), croc = S('Croc-o-Matic', A2_CROC), poolZ = S('Pool zone', A2_POOLZONE), dig = S('Dirt patch', A2_DIG), model = S('Model house', A2_MODEL), gate = S('Back gate', A2_GATE), brain = S('Grimsby (Act 2)', A2_BRAIN), toby = S('Toby', A2_TOBY), lever = S('Lever', BS_LEVER);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: true })], { position: pos, scale: size });
  const item = (name, shape, color, pos, size, msg, desc, x) => B.obj(name.replace(/ /g, ''), [MR(shape, color, { style: 'shiny' }), { type: 'Item', name, icon: (x && x.icon) || '', pickup: 'interact', goes: 'inventory', desc: desc || '', message: msg || '', sound: 'coin', leaveBehind: true }], { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  const box = (pos) => B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [0.9, 0.9, 0.9] });
  const deco = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true }, x || {}));
  const PL = { mr: { pattern: 'planks', tiling: 0.6 } };
  B.light('Sun', [0, 60, 0], 'sun', '#ffcf9e', 1.05, 12, { rot: [38, 50, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });
  const Y = -4; // the cells are under the yard
  // ===== the cell =====
  B.room('Cell', -2, 2, -2, 2, Y, 2.8, '#8d99ae', { n: [{ c: 0, w: 1.2, h: 2.3, b: 0 }] }, { floor: '#5c5f66', floorPattern: 'tiles' });
  B.box('Cot', [-1.2, Y + 0.3, -0.5], [1, 0.4, 2], '#6c757d'); B.box('Bucket', [1.4, Y + 0.25, -1.4], [0.4, 0.5, 0.4], '#adb5bd', null, { shape: 'cylinder' });
  B.box('Old TV', [1.3, Y + 0.45, 0.8], [0.7, 0.6, 0.6], '#2b2d42', null, { mr: { style: 'shiny' } }); deco('TV Glow', [1.3, Y + 0.48, 0.48], [0.5, 0.4, 0.02], '#8ecae6', { mr: { style: 'glow' } });
  deco('Boarded Window', [0, Y + 2, -1.95], [1, 0.5, 0.05], '#a0774f', { mr: { pattern: 'planks' } });
  B.obj('Cell Door', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'interact', lockedText: 'Locked from the outside.', sound: 'creak' }], { position: [0, Y + 1.15, 2], scale: [1.2, 2.3, 0.1] });
  B.obj('Keyhole', [MR('cube', '#212529'), COL(), { type: 'Interactable', prompt: 'Look through the keyhole', range: 2.2 }, scr(common.press, { message: 'keyhole' })], { position: [0.4, Y + 1.1, 1.9], scale: [0.08, 0.12, 0.05] });
  B.light('Cell Bulb', [0, Y + 2.5, 0], 'point', '#8ecae6', 0.7, 6);
  // ===== the corridor and the vent =====
  B.room('Corridor', -7, 6, 2, 5, Y, 2.8, '#8d99ae', { s: [{ c: 0, w: 1.2, h: 2.3, b: 0 }], w: [{ c: 3.5, w: 1, h: 1, b: 0 }] }, { floor: '#5c5f66', floorPattern: 'tiles' });
  B.obj('Vent Grate', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Interactable', prompt: 'Pull off the grate', range: 2 }, scr(common.aside, { message: 'grate off', to: 'Grate Aside' })], { position: [-6.85, Y + 0.5, 3.5], scale: [0.08, 1, 1] });
  B.spot('Grate Aside', [-6.3, Y + 0.1, 4.6]);
  B.light('Vent Red Light', [-6.5, Y + 0.6, 3.5], 'point', '#ff2b3a', 1, 4);
  B.spot('CaughtSpot2', [3, Y + 1.2, 3.5]); B.spot('TobySpot', [0.6, Y + 1.1, 3.2]); B.spot('TobyGone', [5.4, Y + 1.1, 3.5]); B.shot('Shot Keyhole', [0.4, Y + 1.15, 1.6]);
  const tb = B.char('kid', { name: 'Toby', color: TOBY_COLOR, physics: false }, [5.4, Y + 1.1, 3.5], -90); tb.components.push(scr(toby));
  B.box('Duct Floor', [-11, Y - 0.05, 3.5], [8, 0.1, 1.1], '#868e96', null, { mr: { style: 'metal' } }); B.box('Duct Top', [-11, Y + 1.05, 3.5], [8, 0.1, 1.1], '#868e96', null, { mr: { style: 'metal' } });
  B.box('Duct Side', [-11, Y + 0.5, 2.95], [8, 1, 0.1], '#868e96', null, { mr: { style: 'metal' } }); B.box('Duct Side', [-11, Y + 0.5, 4.05], [8, 1, 0.1], '#868e96', null, { mr: { style: 'metal' } });
  B.room('Vent Room', -17, -15, 2, 5, Y, 4, '#6c757d', { e: [{ c: 3.5, w: 1, h: 1, b: 0 }] }, { noCeil: true, floor: '#5c5f66' });
  B.obj('Vent Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), COL(), { type: 'Ladder' }], { position: [-16.7, Y + 2.2, 3.5], scale: [0.15, 4.6, 0.8] });

  // ===== THE YARD: big, with tall red walls, chain-link and barbed wire =====
  const W = 40, D = 40, WH = 11;
  const G = (x0, x1, z0, z1) => B.box('Ground', [(x0 + x1) / 2, -0.5, (z0 + z1) / 2], [x1 - x0, 1, z1 - z0], '#6a994e', null, { mr: { pattern: 'grass', tiling: 0.1 } });
  G(-100, 100, 5.5, 100); G(-100, 100, -100, 1.5); G(-100, -17.5, 1.5, 5.5); G(-14.5, 100, 1.5, 5.5);
  zone('in yard', [-16, 1, 3.5], [3, 2, 3]);
  const wl = (pos, size) => B.box('Yard Wall', pos, size, '#a0412d', null, { mr: { pattern: 'planks', tiling: 0.4 } });
  wl([0, WH / 2, D], [2 * W, WH, 0.5]); wl([0, WH / 2, -D], [2 * W, WH, 0.5]); wl([W, WH / 2, 0], [0.5, WH, 2 * D]);
  wl([-W, WH / 2, 14.6], [0.5, WH, 50.8]); wl([-W, WH / 2, -26.4], [0.5, WH, 27.2]); wl([-W, 8, -11.6], [0.5, 6, 2.4]);
  for (const [x, z, w, d] of [[0, D, 2 * W, 0.1], [0, -D, 2 * W, 0.1], [W, 0, 0.1, 2 * D], [-W, 0, 0.1, 2 * D]]) { deco('Chain Link', [x, WH + 0.75, z], [w || 0.1, 1.5, d || 0.1], '#adb5bd', { mr: { pattern: 'grid', style: 'metal', opacity: 0.55 } }); deco('Barbed Wire', [x, WH + 1.6, z], [w || 0.1, 0.25, d || 0.1], '#495057', { mr: { pattern: 'grid', style: 'metal' } }); }
  for (let i = -36; i <= 36; i += 8) for (const [x, z] of [[i, D - 0.4], [i, -D + 0.4], [W - 0.4, i], [-W + 0.4, i]]) deco('Wall Post', [x, WH / 2, z], [0.35, WH + 0.3, 0.35], '#7a2f22');
  // the back gate (boarded) in the west wall
  B.obj('BackGate', [MR('cube', '#5d4037', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'none', lockedText: 'Boarded up.', sound: 'creak' }], { position: [-W, 2.5, -11.6], scale: [0.2, 5, 2.4] });
  B.obj('Boards', [MR('cube', '#a0774f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pry off the boards', range: 2.6 }, scr(gate)], { position: [-W + 0.25, 2.2, -11.6], scale: [0.15, 3.8, 2.8] });
  B.spot('BoardsDown', [-W + 1.2, 0.1, -10]);
  zone('escaped', [-W - 2.5, 1.5, -11.6], [2, 3, 3]); zone('escaped', [-W - 3, WH, 18], [4, 16, 24]);
  B.box('Outside Ground', [-W - 6, -0.5, -10], [12, 1, 60], '#6a994e');
  // the shed (the vent ladder comes up inside it)
  B.room('Shed', -19.5, -13, 0.5, 6.5, 0, 3, '#a1887f', { s: [{ c: -16, w: 1.6, h: 2.4, b: 0 }] }, { noFloor: true, wallX: { mr: { pattern: 'planks' } } });
  B.box('Shed Floor', [-18.5, 0.05, 3.5], [2, 0.1, 6], '#7a5230'); B.box('Shed Floor', [-14, 0.05, 3.5], [2, 0.1, 6], '#7a5230'); B.box('Shed Floor', [-16.25, 0.05, 1.25], [2.5, 0.1, 1.5], '#7a5230'); B.box('Shed Floor', [-16.25, 0.05, 5.75], [2.5, 0.1, 1.5], '#7a5230');
  B.box('Shed Roof', [-16.25, 3.1, 3.5], [7, 0.2, 7], '#6d4c41');
  // the trampoline deck by the west wall: the gate up to it needs the BLUE key
  B.box('Trampoline Deck', [-37.6, 1.5, 18], [4, 3, 4], '#8d6e63', null, { mr: { pattern: 'planks' } });
  for (const [x, z, w, d] of [[-37.6, 15.9, 4, 0.12], [-37.6, 20.1, 4, 0.12], [-39.7, 18, 0.12, 4.3]]) B.box('Deck Rail', [x, 3.6, z], [w, 1.2, d], '#ffffff');
  B.box('Deck Rail', [-35.5, 3.6, 19.25], [0.12, 1.2, 1.7], '#ffffff'); B.box('Deck Rail', [-35.5, 3.6, 16.6], [0.12, 1.2, 1.2], '#ffffff');
  B.stairsX('Deck Stairs', 17.6, 0.1, -31, 3, -35.6, 1.3, '#6b4a2f');
  B.obj('Deck Gate', [MR('cube', '#2f6fd8', { style: 'metal' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, key: 'Blue Key', lockedText: 'A BLUE padlock. The key must be somewhere in the house…', sound: 'unlock' }], { position: [-35.5, 3.75, 17.6], scale: [0.1, 1.5, 1.4] });
  B.obj('Trampoline', [MR('cylinder', '#2b2d42'), COL(), { type: 'Bouncy', power: 22 }], { position: [-37.9, 3.1, 18], scale: [2.8, 0.2, 2.8] });
  deco('Trampoline Mat', [-37.9, 3.22, 18], [2.5, 0.04, 2.5], '#d62828', { shape: 'cylinder', mr: { pattern: 'dots' } });
  box([-28, 0.5, 26]); box([-30, 0.5, 12]); box([22, 0.5, -22]); box([28, 0.5, 26]);

  // ===== THE HOUSE: four levels, stacked and patched together =====
  const HX0 = -14, HX1 = 14, HZ0 = 10, HZ1 = 30, L = [0.1, 4.1, 8.1, 12.1], FH = 4;
  const ow = (ax, a, b, k, lv, holes, col) => B.wall('House Wall', ax, a, b, k, L[lv], FH, 0.3, col, holes, PL);
  const fl = (x0, x1, z0, z1, y, col) => B.box('Floor', [(x0 + x1) / 2, y - 0.1, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], col || '#7a5230', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  const iw = (ax, a, b, k, lv, holes, col, pat) => B.wall('Inner Wall', ax, a, b, k, L[lv], FH, 0.18, col, holes, { mr: { pattern: pat || 'diamonds', tiling: 0.5 } });
  // --- ground floor: blue. Living room, storeroom, hall (stairs behind a bolted grate), kitchen, bathroom, boiler room
  const BLUE = '#4a78b5';
  ow('x', HX0, HX1, HZ0, 0, [{ c: -9, w: 1.8, h: 1.5, b: 1.1 }, { c: 0, w: 2, h: 3, b: 0 }, { c: 9, w: 1.8, h: 1.5, b: 1.1 }], BLUE);
  ow('x', HX0, HX1, HZ1, 0, [{ c: -9, w: 1.5, h: 1.3, b: 1.3 }, { c: 0, w: 2, h: 3, b: 0 }, { c: 9, w: 1.5, h: 1.3, b: 1.3 }], BLUE);
  ow('z', HZ0, HZ1, HX0, 0, [{ c: 15, w: 1.6, h: 1.4, b: 1.2 }, { c: 25, w: 1.4, h: 1.3, b: 1.3 }], BLUE); ow('z', HZ0, HZ1, HX1, 0, [{ c: 15, w: 1.6, h: 1.4, b: 1.2 }], BLUE);
  fl(HX0, HX1, HZ0, HZ1, 0.15);
  iw('z', HZ0, HZ1, -4, 0, [{ c: 15, w: 1.6, h: 2.7, b: 0 }, { c: 25, w: 1.4, h: 2.6, b: 0 }], '#2d8f8f');
  iw('z', HZ0, HZ1, 4, 0, [{ c: 15, w: 1.6, h: 2.7, b: 0 }, { c: 22.5, w: 1.3, h: 2.6, b: 0 }, { c: 27.5, w: 1.3, h: 2.6, b: 0 }], '#2d8f8f');
  iw('x', HX0, -4, 20, 0, [], '#8d6e63', 'planks'); iw('x', 4, HX1, 20, 0, [], '#f1e3c8', 'tiles'); iw('x', 4, HX1, 25, 0, [], '#cde4e8', 'tiles');
  deco('Hall Rug', [-1.4, 0.17, 20], [2.4, 0.02, 16], '#2f7d4f', { mr: { pattern: 'rug', tiling: 1 } });
  B.stairs('House Stairs', 2.6, 0.1, 14, L[1], 22, 2.4, '#6b4a2f');
  B.box('Stair Wall', [1.3, 2.1, 18], [0.15, 4, 8], '#6b4a2f', null, PL);
  B.obj('Bolted Grate', [MR('cube', '#495057', { style: 'metal', pattern: 'grid' }), COL(), { type: 'Interactable', prompt: 'Look at the grate', range: 3 }, scr(hatch)], { position: [2.6, 1.5, 13.7], scale: [2.5, 2.9, 0.15] });
  B.spot('HatchAside', [2.6, -30, 13.7]);
  // living room: boarded window, couch, TV, armchair
  B.box('Couch', [-9, 0.55, 18.6], [3.6, 0.8, 1.1], '#3a86ff'); B.box('TV', [-9, 1.2, 11], [1.8, 1.1, 0.3], '#222'); B.box('Armchair', [-12.5, 0.55, 14], [1.1, 0.9, 1.1], '#e76f51');
  for (const r of [18, -18]) deco('Boards', [-9, 1.85, HZ0 - 0.2], [2.2, 0.24, 0.06], '#a0774f', { rot: [0, 0, r], mr: { pattern: 'planks' } });
  // storeroom: shelves and boxes (boxes are handy in the yard)
  for (const z of [22, 28]) B.box('Store Shelf', [-13.3, 1.3, z], [0.8, 2.6, 2.4], '#8a5a3c', null, { mr: { pattern: 'stripes' } });
  box([-8, 0.6, 26]); box([-9, 0.6, 27.2]); box([-8.5, 1.5, 26.6]);
  // kitchen: the fridge (with the wrench), counters, table
  B.box('Fridge', [12.8, 1.2, 11.4], [1.2, 2.2, 1.2], '#e8e8e8', [{ type: 'Interactable', prompt: 'Open the fridge', range: 2.4 }, scr(fridge)], { mr: { style: 'shiny' } });
  B.obj('FridgeDoor', [MR('cube', '#dee2e6', { style: 'shiny' })], { position: [12.15, 1.2, 11.4], scale: [0.08, 2.2, 1.2] });
  B.box('Counter', [9, 0.55, 19.4], [8, 1, 1], '#d4c4a8'); B.box('Kitchen Table', [8.5, 0.8, 15], [2, 0.08, 1.2], '#a0692e'); B.box('Table Leg', [8.5, 0.4, 15], [0.16, 0.8, 0.16], '#7a4f22');
  deco('Kitchen Floor', [9, 0.17, 15], [9.6, 0.02, 9.6], '#e9e2d6', { mr: { pattern: 'checker', tiling: 0.4 } });
  item('Wrench', 'cube', '#e9b949', [12.8, -20, 11.4], [0.12, 0.6, 0.06], 'got wrench', 'Opens bolted things', { icon: '🔧' });
  B.spot('WrenchSpot', [11.6, 1.3, 11.4]);
  // bathroom and boiler room
  B.box('Toilet', [12.8, 0.4, 22.5], [0.6, 0.75, 0.7], '#f8f9fa'); B.box('Sink', [9, 0.9, 20.7], [0.6, 0.2, 0.5], '#f8f9fa');
  B.box('Boiler', [11.5, 1.5, 27.5], [1.6, 3, 1.6], '#adb5bd', null, { shape: 'cylinder', mr: { style: 'metal' } });
  for (let i = 0; i < 3; i++) deco('Pipe', [6 + i * 1.5, 3.4, 27.5], [0.25, 0.25, 4.6], i % 2 ? '#b08968' : '#2a9d8f', { shape: 'cylinder', rot: [90, 0, 0], mr: { style: 'metal' } });
  B.light('House Lamp', [0, 3.4, 20], 'point', '#ffd8a8', 1, 12); B.light('Kitchen Lamp', [9, 3.4, 15], 'point', '#ffd8a8', 0.8, 10);
  // --- level 2: yellow. Toby's room (dollhouse + a ladder up), the attic, his old bedroom with the balcony, a second boiler room
  const YEL = '#e9c46a';
  ow('x', HX0, HX1, HZ0, 1, [{ c: -9, w: 1.6, h: 1.4, b: 1.1 }, { c: 9, w: 1.6, h: 2.6, b: 0 }], YEL);
  ow('x', HX0, HX1, HZ1, 1, [{ c: -9, w: 1.4, h: 1.2, b: 1.2 }, { c: 9, w: 1.4, h: 1.2, b: 1.2 }], YEL);
  ow('z', HZ0, HZ1, HX0, 1, [{ c: 16, w: 1.5, h: 1.3, b: 1.1 }], YEL); ow('z', HZ0, HZ1, HX1, 1, [{ c: 26, w: 1.4, h: 1.3, b: 1.1 }], YEL);
  fl(HX0, 1.4, HZ0, HZ1, L[1]); fl(3.8, HX1, HZ0, HZ1, L[1]); fl(1.4, 3.8, HZ0, 14, L[1]); fl(1.4, 3.8, 22, HZ1, L[1]);
  B.box('Stair Railing', [1.3, L[1] + 0.5, 18], [0.1, 1, 8], '#ffffff');
  iw('z', HZ0, HZ1, -4, 1, [{ c: 16, w: 1.4, h: 2.6, b: 0 }, { c: 26, w: 1.4, h: 2.6, b: 0 }], '#a4161a', 'dots');
  iw('z', HZ0, HZ1, 4, 1, [{ c: 16, w: 1.4, h: 2.6, b: 0 }, { c: 26, w: 1.4, h: 2.6, b: 0 }], '#2a6f4f');
  iw('x', HX0, -4, 22, 1, [], '#8d6e63', 'planks'); iw('x', 4, HX1, 22, 1, [], '#495057', 'metal');
  // Toby's room: the model house of THIS house, a little bed, the ladder up
  B.box('Kids Bed', [-12.2, L[1] + 0.35, 12.5], [1.6, 0.5, 2.6], '#90e0ef'); deco('Kids Rug', [-9, L[1] + 0.03, 16], [3.4, 0.02, 2.6], '#ffd166', { mr: { pattern: 'dots' } });
  B.box('Model Table', [-7, L[1] + 0.8, 20.6], [2.6, 0.1, 1.6], '#8a5a3c'); B.box('Model Table Legs', [-7, L[1] + 0.4, 20.6], [2.4, 0.8, 1.4], '#6b4a2f');
  B.box('Model House', [-7, L[1] + 1.35, 20.7], [1.6, 1, 1.1], '#4a78b5', [{ type: 'Interactable', prompt: 'Look at the model house', range: 2.4 }, scr(model)], { mr: { pattern: 'planks' } });
  deco('Model Roof', [-7, L[1] + 2.1, 20.7], [1.8, 0.5, 1.2], '#9b2226', { shape: 'gable' });
  B.obj('ModelFront', [MR('cube', '#ffd166')], { position: [-7, L[1] + 1.35, 20.1], scale: [1.6, 1, 0.05] }); B.spot('ModelFrontOpen', [-7, L[1] + 0.85, 19.5]);
  B.obj('Kids Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }], { position: [-12.5, L[1] + FH / 2 + 0.1, 21.2], scale: [0.9, FH + 0.4, 0.15] });
  // the attic and the old bedroom (balcony door)
  box([-9, L[1] + 0.5, 26]); B.box('Old Trunk', [-12, L[1] + 0.4, 28], [1.4, 0.8, 0.8], '#7f5539'); B.box('Old Bed', [11.5, L[1] + 0.4, 15], [2.2, 0.6, 2.6], '#6b705c');
  B.box('Balcony', [9, L[1] - 0.1, 8.6], [4, 0.2, 2.8], '#7a5230'); B.box('Balcony Rail', [9, L[1] + 0.5, 7.25], [4, 1, 0.1], '#ffffff');
  B.obj('Yellow Lever 2', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [10.6, L[1] + 0.8, 7.5], scale: [0.1, 0.6, 0.1] });
  B.box('Boiler 2', [11.5, L[1] + 1.4, 27], [1.4, 2.8, 1.4], '#adb5bd', null, { shape: 'cylinder', mr: { style: 'metal' } });
  B.light('Level 2 Lamp', [0, L[1] + 3.4, 20], 'point', '#ffd8a8', 0.9, 12);
  // --- level 3: burgundy. Storage (lever 3), the bathroom (duck + cabinet with the crowbar), the sealed flooded room under the pool
  const BUR = '#7b2d3b';
  ow('x', HX0, HX1, HZ0, 2, [{ c: -9, w: 1.4, h: 1.3, b: 1.1 }, { c: 10, w: 1.4, h: 1.3, b: 1.1 }], BUR);
  ow('x', HX0, HX1, HZ1, 2, [{ c: -9, w: 1.4, h: 1.2, b: 1.2 }], BUR);
  ow('z', HZ0, HZ1, HX0, 2, [], BUR); ow('z', HZ0, HZ1, HX1, 2, [{ c: 20, w: 1.4, h: 1.3, b: 1.1 }], BUR);
  fl(HX0, -13.3, HZ0, HZ1, L[2]); fl(-11.7, HX1, HZ0, HZ1, L[2]); fl(-13.3, -11.7, HZ0, 20.6, L[2]); fl(-13.3, -11.7, 21.8, HZ1, L[2]);
  for (const [ax, a, b, k] of [['x', -4.2, 6.2, 13.8], ['x', -4.2, 6.2, 26.2], ['z', 13.8, 26.2, -4.2], ['z', 13.8, 26.2, 6.2]]) B.wall('Flooded Room Wall', ax, a, b, k, L[2], FH, 0.2, '#495057', ax === 'x' && k === 13.8 ? [{ c: 1, w: 1.6, h: 1, b: 0.8 }] : [], { mr: { pattern: 'metal' } });
  deco('Flooded Window Water', [1, L[2] + 1.3, 14.1], [1.6, 1, 0.05], '#0096c7', { mr: { style: 'water', opacity: 0.85 } });
  B.obj('Flooded Sign', [MR('cube', '#fffdf2'), COL(), { type: 'Popup', title: 'A little window', text: 'Water. Right up to the ceiling. Old chairs and shelves float in it. The pool on the roof must leak into this room.', style: 'paper', prompt: 'Look' }], { position: [1, L[2] + 1.3, 13.6], scale: [1.7, 1.1, 0.04] });
  B.obj('Yellow Lever 3', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [-13.6, L[2] + 1.3, 15], scale: [0.1, 0.6, 0.1] });
  box([-8, L[2] + 0.5, 28]); B.box('Junk Shelf', [-9, L[2] + 1.2, 29.4], [3, 2.4, 0.6], '#8a5a3c');
  B.box('Bathtub', [11.5, L[2] + 0.4, 12.6], [2.4, 0.75, 1.2], '#ffffff', null, { mr: { style: 'shiny' } });
  item('Rubber Duck', 'sphere', '#ffd60a', [11.5, L[2] + 0.95, 12.6], [0.35, 0.3, 0.35], '', 'Squeak!', { icon: '🦆' });
  B.box('Cabinet', [13.4, L[2] + 1.6, 17], [0.6, 1.4, 1.2], '#e9ecef'); B.obj('CabinetDoor', [MR('cube', '#ced4da')], { position: [13.05, L[2] + 1.6, 17], scale: [0.06, 1.4, 1.2] });
  item('Crowbar', 'cube', '#c1121f', [13.4, -20, 17], [0.1, 0.1, 0.9], 'got crowbar', 'Pries boards off', { icon: '🛠' }); B.spot('CrowbarSpot', [12.8, L[2] + 1.5, 17]);
  deco('Bath Floor', [10.1, L[2] + 0.03, 15], [7.6, 0.02, 9.6], '#cde4e8', { mr: { pattern: 'tiles', tiling: 0.6 } });
  B.obj('Pool Ladder Up', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }], { position: [12.6, L[2] + FH / 2 + 0.1, 24.1], scale: [0.9, FH + 0.4, 0.15] });
  B.light('Level 3 Lamp', [-9, L[2] + 3.4, 20], 'point', '#ffd8a8', 0.8, 10); B.light('Bath Lamp', [10, L[2] + 3.4, 15], 'point', '#e0f0ff', 0.8, 9);
  // --- the top: the POOL ROOM with the Croc-o-Matic. Its floor is the roof of level 3
  fl(HX0, -4, HZ0, HZ1, L[3]); fl(6, 11.8, HZ0, HZ1, L[3]); fl(13.4, HX1, HZ0, HZ1, L[3]); fl(11.8, 13.4, HZ0, 24, L[3]); fl(11.8, 13.4, 26, HZ1, L[3]); fl(-4, 6, HZ0, 14, L[3]); fl(-4, 6, 26, HZ1, L[3]);
  const TQ = '#2a9d8f';
  ow('x', -6, HX1, 12, 3, [{ c: 0, w: 1.6, h: 2.6, b: 0 }, { c: 9, w: 2, h: 1.4, b: 1.2 }], TQ); ow('x', -6, HX1, 28, 3, [{ c: 1, w: 2, h: 1.4, b: 1.2 }], TQ);
  ow('z', 12, 28, -6, 3, [{ c: 20, w: 2, h: 1.4, b: 1.2 }], TQ); ow('z', 12, 28, HX1, 3, [{ c: 20, w: 2, h: 1.4, b: 1.2 }], TQ);
  B.box('Pool Room Roof', [4, L[3] + FH + 0.1, 20], [20.4, 0.2, 16.4], '#6d4c41'); deco('Pool Room Gable', [4, L[3] + FH + 1.6, 20], [21, 3, 17], '#9b2226', { shape: 'gable', mr: { pattern: 'tiles', tiling: 0.4 } });
  B.box('Roof Rail', [-14, L[3] + 0.5, 20], [0.1, 1, 20], '#ffffff'); B.box('Roof Rail', [-10, L[3] + 0.5, 10], [8, 1, 0.1], '#ffffff'); B.box('Roof Rail', [-10, L[3] + 0.5, 30], [8, 1, 0.1], '#ffffff');
  const PB = L[3] - 2.2;
  B.box('Pool Floor', [1, PB - 0.1, 20], [10, 0.2, 12], '#48cae4', null, { mr: { pattern: 'tiles' } });
  for (const [x, z, w, d] of [[-4, 20, 0.2, 12], [6, 20, 0.2, 12], [1, 14, 10, 0.2], [1, 26, 10, 0.2]]) B.box('Pool Wall', [x, PB + 1.1, z], [w, 2.2, d], '#90e0ef', null, { mr: { pattern: 'tiles' } });
  B.box('Pool Ladder', [-3.75, PB + 1.1, 20], [0.3, 2.4, 0.8], '#adb5bd', [{ type: 'Ladder' }], { mr: { style: 'metal' } });
  B.obj('PoolWater', [MR('cube', '#0096c7', { style: 'water', opacity: 0.8 })], { position: [1, L[3] - 0.3, 20], scale: [9.8, 0.2, 11.8] }); B.spot('PoolEmpty', [1, PB + 0.05, 20]);
  B.obj('Pool Zone', [COL({ isTrigger: true }), scr(poolZ)], { position: [1, PB + 1.1, 20], scale: [9.6, 2, 11.6] });
  B.box('Croc Body', [1, PB + 1, 20], [3, 1.4, 1.4], '#2d6a4f', [scr(croc)], { mr: { style: 'shiny' } });
  deco('Croc Jaw', [2.9, PB + 1.3, 20], [1.6, 0.4, 1.2], '#40916c'); for (const z of [19.6, 20.4]) deco('Croc Eye', [2, PB + 1.9, z], [0.3, 0.3, 0.3], '#ffd60a', { shape: 'sphere', mr: { style: 'glow' } });
  item('Shovel', 'cube', '#6c757d', [-1.5, PB + 0.2, 16], [0.15, 0.1, 1.2], 'got shovel', 'Dig, dig, dig', { icon: '🪏' });
  item('Blue Key', 'cube', '#2f6fd8', [3.5, PB + 0.15, 24], [0.35, 0.12, 0.12], 'got blue key', 'A blue padlock key', { icon: '🔑' });
  B.spot('PoolSafe', [9, L[3] + 1, 17]);
  B.box('Tap Pipe', [8, L[3] + 0.6, 20], [0.2, 1.2, 0.2], '#adb5bd', [{ type: 'Interactable', prompt: 'Use the tap', range: 2.2 }, scr(tap)], { shape: 'cylinder', mr: { style: 'metal' } });
  B.obj('ValveOnTap', [MR('torus', '#e63946', { style: 'shiny' })], { position: [8, -20, 20], scale: [0.4, 0.4, 0.4] }); B.spot('TapSpot', [8, L[3] + 1.25, 20]);
  B.light('Pool Lamp', [1, L[3] + 3.4, 20], 'point', '#e0f0ff', 1, 13);
  // the outside of the house: white trim, pipes running everywhere, a ladder on the side
  for (const [x, z] of [[HX0, HZ0], [HX1, HZ0], [HX0, HZ1], [HX1, HZ1]]) deco('House Trim', [x, L[3] / 2, z], [0.4, L[3], 0.4], '#ffffff');
  for (const lv of [1, 2, 3]) deco('House Trim', [0, L[lv], HZ0 - 0.18], [28.4, 0.22, 0.1], '#ffffff');
  for (const [x, z] of [[HX0 - 0.3, 11], [HX1 + 0.3, 11], [HX0 - 0.3, 29]]) deco('Pipe', [x, 8.5, z], [0.3, 17, 0.3], '#b08968', { shape: 'cylinder', mr: { style: 'metal' } });
  deco('Pipe', [0, 7.9, HZ0 - 0.4], [28.6, 0.3, 0.3], '#2a9d8f', { shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'metal' } }); deco('Pipe', [HX1 + 0.4, 12.6, 20], [0.3, 0.3, 20], '#b08968', { shape: 'cylinder', rot: [90, 0, 0], mr: { style: 'metal' } });
  for (let i = 0; i < 14; i++) deco('Side Ladder', [HX0 - 0.35, 0.6 + i * 0.6, 17], [0.08, 0.08, 0.9], '#8a5a3c'); for (const dz of [-0.45, 0.45]) deco('Side Ladder', [HX0 - 0.35, 4.3, 17 + dz], [0.08, 8.6, 0.08], '#8a5a3c');
  // pipes and the valve, out in the yard
  for (let i = 0; i < 3; i++) deco('Yard Pipe', [24 + i * 0.4, 1.4, -6 + i * 3], [0.3, 0.3, 12], '#b08968', { shape: 'cylinder', rot: [90, 0, 0], mr: { style: 'metal' } });
  item('Valve', 'torus', '#e63946', [24.4, 3.2, -3], [0.4, 0.4, 0.4], '', 'Fits a tap', { icon: '⭕' }); B.spot('ValveDrop', [22.5, 0.4, -4]);
  // yellow lever 1: the pump shed
  B.box('Pump Shed', [28, 1.5, -24], [4, 3, 4], '#adb5bd', null, { mr: { style: 'metal' } });
  B.obj('Yellow Lever 1', [MR('cube', '#ffd60a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the yellow lever', range: 2 }, scr(lever, { message: 'yellow lever' })], { position: [25.9, 1.3, -24], scale: [0.1, 0.6, 0.1] });
  // the dirt patch with the buried box
  B.box('Dirt Patch', [-30, 0.03, -2], [2.4, 0.06, 2], '#7f5539', [{ type: 'Interactable', prompt: 'Look at the dirt', range: 2.4 }, scr(dig)], { col: { isTrigger: true } });
  B.obj('TinyBox', [MR('cube', '#4a3020')], { position: [-30, -1, -2], scale: [0.6, 0.3, 0.35] }); B.spot('TinyBoxUp', [-30, 0.3, -2]);
  item('Model House Key', 'cylinder', '#ffd166', [-30, -1, -1.5], [0.08, 0.15, 0.08], 'got model key', 'A tiny key', { icon: '🗝', rot: [0, 0, 90] }); B.spot('TinyKeyUp', [-30, 0.55, -2]);
  // the smashed car, a swing set, trees
  B.box('Smashed Car', [-24, 0.7, -26], [4.2, 1, 2], '#6c757d', null, { rot: [0, 25, 4], mr: { style: 'shiny' } }); B.box('Smashed Car Top', [-24.3, 1.35, -26.1], [2.2, 0.45, 1.7], '#5c636a', null, { rot: [8, 25, -6] });
  deco('Broken Windscreen', [-23.2, 1.4, -25.6], [0.05, 0.5, 1.5], '#cfe8ff', { rot: [0, 25, 30], mr: { opacity: 0.4 } });
  for (const x of [8, 12]) B.box('Swing Post', [x, 1.5, -30], [0.15, 3, 0.15], '#e63946'); deco('Swing Bar', [10, 3, -30], [4.2, 0.15, 0.15], '#e63946'); deco('Swing Seat', [10, 0.7, -30], [0.8, 0.08, 0.4], '#ffd166');
  for (const pos of [[-28, 0, 30], [30, 0, 32], [-30, 0, -32], [34, 0, 4], [-6, 0, -34]]) B.tree(pos, 6);
  // Mr. Grimsby walks the yard and the ground floor
  B.spot('YardHome', [0, 1.3, 4]);
  B.obj('YardRoute', [{ type: 'Path', points: [[0, 0.4, 4], [0, 0.4, 12], [-1.5, 0.4, 20], [-1.5, 0.4, 28], [0, 0.4, 33], [20, 0.4, 34], [30, 0.4, 10], [26, 0.4, -18], [0, 0.4, -30], [-24, 0.4, -20], [-32, 0.4, 0], [-22, 0.4, 8]], smooth: false, closed: true, show: false }]);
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
  B.obj('Player', [PLAYER(), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [0.5, Y + 1.2, 0], rotation: [0, 0, 0] }).tag = 'Player';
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
  const deco = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true }, x || {}));
  // ===== THE CITY APARTMENT: small, cramped, lived-in. Brick building, blinds down, nothing to see outside =====
  const AX = -300, AY = 0.1, AH = 3;
  B.box('Apartment Base', [AX, -0.5, 0], [40, 1, 30], '#3d405b');
  B.box('Apartment Floor', [AX, AY - 0.05, 0], [14, 0.1, 10], '#8a5a3c', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  B.box('Apartment Ceiling', [AX, AY + AH + 0.1, 0], [14.4, 0.2, 10.4], '#e9d8c4');
  const aw = (ax, a, b, k, holes, col, pat) => B.wall('Apartment Wall', ax, a, b, k, AY, AH, 0.25, col || '#c46a4a', holes || [], { mr: { pattern: pat || 'stripes', tiling: 1.6 } });
  aw('x', AX - 7, AX + 7, -5, [{ c: AX - 2, w: 2, h: 1.3, b: 1 }]); aw('x', AX - 7, AX + 7, 5, []); aw('z', -5, 5, AX - 7, [{ c: 2.5, w: 1.1, h: 2.2, b: 0 }]); aw('z', -5, 5, AX + 7, [], '#dfe7ea', 'tiles');
  aw('z', -5, 5, AX + 3, [{ c: -2.4, w: 1.8, h: 2.3, b: 0 }, { c: 3.2, w: 0.9, h: 2.1, b: 0 }], '#e9d8a6', 'tiles'); aw('x', AX + 3, AX + 7, 1.2, [], '#dfe7ea', 'tiles');
  // the building outside is all brick (and the window looks at the next building's brick wall)
  B.box('Brick Building', [AX, 4, 0], [16, 8.2, 12], '#8d3b2f', null, { noCol: true, mr: { pattern: 'bricks', tiling: 1.2 } });
  B.box('Next Building', [AX - 2, 2, -7.2], [8, 4, 0.4], '#7a3328', null, { mr: { pattern: 'bricks', tiling: 1.6 } });
  B.light('Alley Light', [AX - 2, 2.4, -6.3], 'point', '#ff9e5e', 0.8, 4);
  for (let i = 0; i < 6; i++) deco('Blind', [AX - 2, AY + 1.1 + i * 0.2, -4.82], [2, 0.08, 0.03], '#f4d3a2');
  deco('Window Sill', [AX - 2, AY + 0.95, -4.75], [2.3, 0.08, 0.3], '#f1faee'); deco('Binoculars', [AX - 2.5, AY + 1.03, -4.72], [0.3, 0.12, 0.15], '#212529');
  // the front door (the letter comes under it)
  B.box('Front Door', [AX - 6.9, AY + 1.1, 2.5], [0.08, 2.2, 1.05], '#6d4c41', null, { mr: { pattern: 'planks' } }); deco('Door Knob', [AX - 6.83, AY + 1.05, 2.1], [0.06, 0.08, 0.08], '#c9a227');
  deco('Door Mat', [AX - 6.2, AY + 0.02, 2.5], [1, 0.02, 1.4], '#6b705c');
  // main room: couch (that's where you sleep), TV, end table, wardrobe, bookshelves, dining table
  B.box('Couch', [AX - 3, AY + 0.35, 1.3], [3, 0.6, 1.1], '#6b8f71'); B.box('Couch Back', [AX - 3, AY + 0.8, 1.85], [3, 0.9, 0.25], '#6b8f71');
  deco('Couch Pillow', [AX - 4.1, AY + 0.75, 1.3], [0.6, 0.2, 0.5], '#f1faee'); deco('Couch Blanket', [AX - 2.6, AY + 0.68, 1.2], [1.6, 0.05, 1], '#e76f51');
  B.box('TV Stand', [AX - 3, AY + 0.3, -3.8], [2, 0.6, 0.6], '#5c4033'); B.box('TV', [AX - 3, AY + 0.95, -3.8], [1.3, 0.7, 0.15], '#212529'); deco('TV Glow', [AX - 3, AY + 0.95, -3.71], [1.15, 0.58, 0.02], '#4cc9f0', { mr: { style: 'glow' } });
  B.box('Coffee Table', [AX - 3, AY + 0.25, -1], [1.4, 0.4, 0.7], '#8a5a3c'); deco('Mug', [AX - 3.3, AY + 0.52, -1], [0.12, 0.14, 0.12], '#f1faee', { shape: 'cylinder' }); deco('Soda Can', [AX - 2.7, AY + 0.53, -0.9], [0.08, 0.16, 0.08], '#e63946', { shape: 'cylinder' });
  B.box('End Table', [AX - 5.1, AY + 0.3, 1.4], [0.6, 0.6, 0.6], '#5c4033'); B.box('Table Lamp', [AX - 5.1, AY + 0.8, 1.4], [0.35, 0.45, 0.35], '#ffd166', null, { shape: 'cone', noCol: true, mr: { style: 'glow' } });
  deco('Old Phone', [AX - 5.2, AY + 0.63, 1.15], [0.22, 0.08, 0.16], '#e63946');
  B.box('Fabric Wardrobe', [AX + 1.9, AY + 0.9, 4.3], [1.4, 1.8, 0.8], '#9fa8a3'); deco('Wardrobe Zip', [AX + 1.9, AY + 0.9, 3.88], [0.03, 1.6, 0.02], '#495057');
  for (const z of [-3.6, -1.6]) { B.box('Bookshelf', [AX - 6.6, AY + 1, z], [0.5, 2, 1.6], '#6b4a2f', null, { mr: { pattern: 'planks' } }); for (let r = 0; r < 3; r++) deco('Books', [AX - 6.45, AY + 0.45 + r * 0.6, z], [0.25, 0.4, 1.4], ['#e76f51', '#2a9d8f', '#e9c46a'][r], { mr: { pattern: 'stripes' } }); }
  B.box('Dining Table', [AX + 1.3, AY + 0.75, -3], [1.4, 0.08, 1], '#8a5a3c'); B.box('Table Leg', [AX + 1.3, AY + 0.37, -3], [0.15, 0.74, 0.15], '#5c4033'); B.box('Chair', [AX + 1.3, AY + 0.45, -2.1], [0.5, 0.9, 0.5], '#5c4033');
  deco('Apples', [AX + 1.1, AY + 0.85, -3.1], [0.25, 0.12, 0.25], '#c1121f', { shape: 'sphere' }); deco('Banana', [AX + 1.55, AY + 0.82, -2.9], [0.3, 0.06, 0.08], '#ffd60a', { rot: [0, 30, 0] });
  B.box('Radio', [AX + 2.6, AY + 0.5, -4.6], [0.6, 0.35, 0.25], '#7f5539'); deco('Cassette Player', [AX + 1.7, AY + 0.82, -3.3], [0.3, 0.06, 0.2], '#343a40');
  deco('Wall Clock', [AX - 6.85, AY + 2.2, 0], [0.05, 0.5, 0.5], '#f1faee', { shape: 'cylinder', rot: [0, 0, 90] });
  for (const [x, c] of [[AX - 4.5, '#e9c46a'], [AX - 1.5, '#457b9d']]) deco('Painting', [x, AY + 1.9, 4.85], [1, 0.7, 0.04], c, { mr: { pattern: 'stripes' } });
  deco('Rug', [AX - 3, AY + 0.02, -1], [3.4, 0.02, 2.4], '#9d0208', { mr: { pattern: 'rug' } });
  B.obj('Suitcase', [MR('cube', '#9d0208', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pack your things', range: 2.2 }, scr(suit)], { position: [AX + 0.3, AY + 0.3, 4.2], scale: [0.8, 0.6, 0.3] });
  B.box('Toy Box', [AX - 0.8, AY + 0.3, 4.4], [0.9, 0.6, 0.6], '#ffd166'); deco('Red Ball', [AX - 0.8, AY + 0.72, 4.4], [0.35, 0.35, 0.35], '#ff4f5a', { shape: 'sphere', mr: { style: 'shiny', pattern: 'stripes' } });
  // kitchen: fridge, stove, sink, kettle, pan, cutting board, milk, flour, garbage bag
  B.box('Fridge', [AX + 6.4, AY + 0.95, -4.3], [0.9, 1.9, 0.8], '#f1faee', null, { mr: { style: 'shiny' } });
  B.box('Kitchen Counter', [AX + 6.5, AY + 0.45, -1.8], [0.8, 0.9, 3.2], '#d4c4a8'); deco('Sink', [AX + 6.5, AY + 0.92, -1.2], [0.55, 0.04, 0.7], '#adb5bd', { mr: { style: 'metal' } });
  B.box('Stove', [AX + 4.6, AY + 0.45, -4.5], [0.9, 0.9, 0.8], '#495057', null, { mr: { style: 'metal' } }); deco('Kettle', [AX + 4.4, AY + 1, -4.5], [0.25, 0.25, 0.25], '#adb5bd', { shape: 'sphere', mr: { style: 'metal' } }); deco('Frying Pan', [AX + 4.85, AY + 0.93, -4.45], [0.35, 0.04, 0.35], '#212529', { shape: 'cylinder' });
  deco('Cutting Board', [AX + 6.5, AY + 0.92, -2.4], [0.4, 0.03, 0.55], '#c79a5a'); deco('Milk', [AX + 6.55, AY + 1.03, -0.6], [0.14, 0.24, 0.14], '#ffffff'); deco('Flour', [AX + 6.45, AY + 1.03, -0.3], [0.2, 0.25, 0.14], '#e9d8a6');
  B.box('Garbage Bag', [AX + 3.6, AY + 0.35, 0.6], [0.6, 0.7, 0.6], '#1b1b1f', null, { shape: 'sphere' });
  // bathroom: bathtub with a shower, toilet, bucket and mop
  B.box('Bathtub', [AX + 5.3, AY + 0.3, 4.2], [2.6, 0.6, 1.1], '#f8f9fa', null, { mr: { style: 'shiny' } }); deco('Shower Head', [AX + 6.7, AY + 2.1, 4.2], [0.2, 0.1, 0.2], '#adb5bd', { mr: { style: 'metal' } });
  B.box('Toilet', [AX + 6.5, AY + 0.35, 2], [0.5, 0.7, 0.6], '#f8f9fa'); B.box('Bucket', [AX + 3.5, AY + 0.2, 4.4], [0.35, 0.4, 0.35], '#4361ee', null, { shape: 'cylinder' }); deco('Mop', [AX + 3.4, AY + 0.8, 4.75], [0.05, 1.6, 0.05], '#c79a5a', { rot: [8, 0, 0] });
  B.light('Bathroom Light', [AX + 5, AY + 2.7, 3], 'point', '#e0f0ff', 0.6, 5);
  // the letter (red, white and blue border) slides in under the door
  B.obj('Letter', [MR('cube', '#ffffff', { pattern: 'stripes' }), COL(), { type: 'Popup', title: '🟥⬜🟦 EVICTION NOTICE 🟦⬜🟥', text: 'Dear tenant: your rent has not been paid. You must leave this apartment within ONE WEEK. — The Landlord', style: 'paper', prompt: 'Read the letter' }, scr(S('Letter', `when message "Popup closed"\n    broadcast "read letter"\nend\nwhen interact\n    broadcast "read letter"\nend\n`))], { position: [AX - 7.6, AY + 0.03, 2.5], scale: [0.35, 0.02, 0.25] });
  B.spot('LetterIn', [AX - 6.2, AY + 0.05, 2.5]); B.shot('Shot Door', [AX - 3.6, AY + 1.6, 1.2]);
  B.light('Apartment Lamp', [AX - 3, AY + 2.6, 0], 'point', '#ffb38a', 1, 10); B.light('Kitchen Light', [AX + 5, AY + 2.7, -2], 'point', '#fff3e0', 0.7, 7);
  // ===== MAPLE STREET, years later: the same street, overgrown and quiet =====
  const X = 120, CY = '#7fb5b0', FH = 4.2;
  B.box('Old Ground', [X, -0.5, 0], [200, 1, 200], '#7a8b5a', null, { mr: { pattern: 'grass', tiling: 0.08 } });
  B.box('Old Street', [X, 0.02, 0], [200, 0.06, 14], '#3d3f46', null, { mr: { pattern: 'concrete', tiling: 0.1 } });
  for (let x = X - 95; x <= X + 95; x += 9) if ((x * 7) % 3) deco('Faded Line', [x, 0.06, 0], [4, 0.02, 0.25], '#b5a66b');
  for (const z of [8.6, -8.6]) B.box('Old Sidewalk', [X, 0.1, z], [200, 0.14, 3.2], '#a8a29a', null, { mr: { pattern: 'tiles', tiling: 0.3 } });
  for (let i = 0; i < 40; i++) { const x = X - 90 + (i * 37) % 180, z = (i % 2 ? 1 : -1) * (7 + (i * 13) % 4); deco('Weeds', [x, 0.2, z], [0.8 + (i % 3) * 0.3, 0.4, 0.6], '#4f772d', { mr: { pattern: 'grass' } }); }
  for (let x = X - 90; x <= X + 90; x += 28) if (Math.abs(x - X) > 14) B.box('Old Lamp', [x, 2.6, 10.6], [0.16, 5.2, 0.16], '#3a3a3a', null, { shape: 'cylinder', rot: [0, 0, (x % 3) * 4] });
  for (let x = X - 90; x <= X + 90; x += 30) { B.box('Old Pole', [x + 14, 4.5, 12.6], [0.3, 9, 0.3], '#5c4430', null, { shape: 'cylinder', rot: [0, 0, 3] }); deco('Saggy Wire', [x + 29, 7.6, 12.6], [30, 0.04, 0.04], '#222'); }
  for (const [x, z] of [[X - 18, 11.8], [X + 22, 11.8], [X + 16, -11.8], [X - 26, -11.8], [X - 40, 11.8]]) { B.box('Dead Tree', [x, 2.5, z], [0.5, 5, 0.5], '#4a3b30', null, { shape: 'cylinder' }); deco('Dead Branch', [x + 0.5, 4.5, z], [0.15, 2, 0.15], '#4a3b30', { rot: [0, 0, 40] }); }
  B.box('Your Car', [X + 8, 0.6, 5], [4.4, 0.9, 2], '#3a5a9c', null, { mr: { style: 'shiny' } }); B.box('Car Top', [X + 7.7, 1.35, 5], [2.4, 0.65, 1.8], '#3a5a9c', null, { mr: { style: 'shiny' } });
  for (const [dx, dz] of [[1.4, 0.95], [-1.4, 0.95], [1.4, -0.95], [-1.4, -0.95]]) deco('Wheel', [X + 8 + dx, 0.35, 5 + dz], [0.6, 0.6, 0.2], '#111', { shape: 'cylinder', rot: [90, 0, 0] });
  for (const [x, z, c] of [[X - 45, 24, '#b9a77a'], [X + 42, 24, '#a98e8e'], [X - 45, -28, '#c2c0b6'], [X + 45, -28, '#b4a48a']]) { B.box('Old House', [x, 3.6, z], [15, 7.2, 13], c, null, { mr: { pattern: 'planks', tiling: 0.6 } }); deco('Old House Roof', [x, 9.2, z], [16, 4, 14], '#5c4a42', { shape: 'gable' }); deco('Boarded Window', [x + 3, 2.1, z - Math.sign(z) * 6.55], [1.6, 1.4, 0.06], '#7d6b57', { mr: { pattern: 'planks' } }); deco('FOR SALE', [x - 4, 1, z - Math.sign(z) * 7.5], [1, 0.6, 0.05], '#e63946'); }
  // ----- YOUR OLD HOUSE: the same big turquoise house, faded, dusty, boarded up -----
  const yw = (ax, a, b, k, y0, holes) => B.wall('Old House Wall', ax, a, b, k, y0, FH, 0.3, CY, holes, { mr: { pattern: 'planks', tiling: 0.6 } });
  const ipw = (ax, a, b, k, holes) => B.wall('Old Inner Wall', ax, a, b, k, 0.1, FH, 0.15, '#e2dccd', holes || [], { mr: { pattern: 'stripes', tiling: 1.6 } });
  yw('x', X - 12, X + 12, 14, 0.1, [{ c: X - 6, w: 1.5, h: 1.4, b: 1.2 }, { c: X, w: 1.6, h: 2.7, b: 0 }, { c: X + 6, w: 3.4, h: 1.8, b: 0.9 }]); yw('x', X - 12, X + 12, 30, 0.1, [{ c: X + 6, w: 1.4, h: 1.2, b: 1.4 }]);
  yw('z', 14, 30, X - 12, 0.1, []); yw('z', 14, 30, X + 12, 0.1, [{ c: 26, w: 1.4, h: 1.2, b: 1.2 }]);
  yw('x', X - 12, X + 12, 14, 4.3, [{ c: X - 6, w: 1.5, h: 1.4, b: 1 }, { c: X + 6, w: 1.6, h: 1.5, b: 1 }]); yw('x', X - 12, X + 12, 30, 4.3, []); yw('z', 14, 30, X - 12, 4.3, []); yw('z', 14, 30, X + 12, 4.3, []);
  for (const x of [X - 12, X + 12]) for (const z of [14, 30]) deco('White Corner', [x, 4.2, z], [0.4, 8.4, 0.4], '#e9e4d8');
  deco('White Trim', [X, 4.2, 13.8], [24.5, 0.2, 0.1], '#e9e4d8');
  B.box('Old Floor', [X, 0.04, 22], [24, 0.12, 16], '#9c7c58', null, { mr: { pattern: 'planks', tiling: 0.5 } }); B.box('Old Ceiling', [X, 4.25, 22], [24.3, 0.2, 16.3], '#d9cfbf'); B.box('Old Top', [X, 8.6, 22], [24.3, 0.2, 16.3], '#d9cfbf');
  B.box('Old Roof', [X, 11.1, 22], [26, 5, 18], '#8e4a43', null, { shape: 'pyramid', noCol: true, mr: { pattern: 'tiles', tiling: 0.4 } });
  deco('Broken Antenna', [X + 3, 14, 22], [0.07, 2, 0.07], '#868e96', { rot: [0, 0, 35] }); deco('Missing Tiles', [X - 5, 10.6, 17.5], [3, 0.1, 2], '#3a2a24', { rot: [-28, 0, 0] });
  // inside: hall + stairs (west), living room (front), kitchen (back), bathroom (back west)
  ipw('z', 14, 30, X - 7.5, [{ c: 18, w: 1.4, h: 2.4, b: 0 }]); ipw('x', X - 7.5, X + 12, 23, [{ c: X + 4, w: 1.4, h: 2.4, b: 0 }]); ipw('x', X - 12, X - 7.5, 26.5, [{ c: X - 9.75, w: 1, h: 2.2, b: 0 }]);
  B.stairs('Old Stairs', X - 9.75, 0.1, 16.5, 4.3, 25.5, 2.4, '#8a6a4a');
  B.box('Blocking Wardrobe', [X - 9.8, 1.2, 17.3], [2.4, 2.4, 0.9], '#5c4033', null, { mr: { pattern: 'planks' } }); B.box('Blocking Wardrobe', [X - 9.4, 2.6, 18.6], [1.8, 2, 0.8], '#6d4c41', null, { rot: [0, 0, 12], mr: { pattern: 'planks' } });
  B.box('Blocking Chair', [X - 10.2, 0.45, 16.2], [0.6, 0.9, 0.6], '#6d4c41', null, { rot: [0, 30, 0] });
  for (const r of [20, -20]) deco('Boards', [X - 6, 1.9, 13.8], [1.9, 0.2, 0.06], '#7d6b57', { rot: [0, 0, r], mr: { pattern: 'planks' } });
  for (const y of [1.2, 1.6, 2.0, 2.4]) deco('Boards', [X + 6, y, 13.8], [3.6, 0.22, 0.06], '#7d6b57', { rot: [0, 0, (y * 10) % 6 - 3], mr: { pattern: 'planks' } });
  for (const r of [15, -15]) deco('Boards', [X + 6, 5.8, 13.8], [2, 0.2, 0.06], '#7d6b57', { rot: [0, 0, r], mr: { pattern: 'planks' } });
  // living room: the couch in the middle, the coffee table with your old photo, the dresser with the phone
  B.obj('Old Couch', [MR('cube', '#6b8f71'), COL(), { type: 'Interactable', prompt: 'Lie down', range: 2.6 }, scr(couch)], { position: [X + 2.5, 0.45, 20.6], scale: [3.4, 0.7, 1.1] });
  B.box('Old Couch Back', [X + 2.5, 1.05, 21.2], [3.4, 0.9, 0.3], '#6b8f71'); for (const s2 of [-1, 1]) B.box('Couch Arm', [X + 2.5 + s2 * 1.8, 0.75, 20.6], [0.3, 0.7, 1.1], '#5a7a60');
  B.box('Coffee Table', [X + 2.5, 0.3, 18.6], [1.6, 0.45, 0.8], '#7f5539');
  B.obj('Old Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'An old photo', text: 'You, age 13, holding a red ball, in front of this house. Across the street, small in the corner, a boy in a cap is waving from a window.', style: 'paper', prompt: 'Look' }], { position: [X + 2.2, 0.56, 18.5], scale: [0.4, 0.03, 0.3] });
  deco('Dusty Rug', [X + 2.5, 0.11, 19.5], [5.4, 0.02, 3.6], '#7f8fa6', { mr: { pattern: 'rug', tiling: 1 } });
  B.box('Dresser', [X - 5.6, 0.6, 15], [1.6, 1.2, 0.6], '#8a5a3c', null, { mr: { pattern: 'planks' } });
  B.obj('Phone', [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Answer the phone', range: 2.2 }, scr(phone)], { position: [X - 5.6, 1.27, 15], scale: [0.4, 0.15, 0.25] });
  deco('Dust Sheet', [X + 10.6, 0.7, 17], [1.2, 1.4, 2.4], '#e9e2d6'); deco('Dust Sheet', [X - 4.5, 0.6, 21.8], [1.6, 1.2, 1.2], '#e9e2d6');
  B.box('Old TV', [X + 2.5, 0.45, 15], [1.2, 0.9, 0.7], '#495057'); deco('Cobweb', [X + 11.6, 3.9, 14.4], [0.05, 0.8, 0.8], '#f1faee', { mr: { opacity: 0.5, pattern: 'grid' } });
  B.light('Old Lamp', [X + 2, 3.6, 18], 'point', '#ffd08a', 0.8, 12);
  // the kitchen: nearly empty. Boxes, a shelf, a radiator
  for (const [x, z, k] of [[X + 9, 28.5, 0], [X + 10, 28.6, 0], [X + 9.5, 28.5, 1], [X - 4, 28.8, 0]]) B.box('Moving Box', [x, 0.4 + k * 0.7, z], [0.9, 0.7, 0.9], '#c79a5a', null, { mr: { pattern: 'planks' } });
  B.box('Empty Shelf', [X + 1, 1.2, 29.6], [3, 2.2, 0.5], '#8a6a4a', null, { mr: { pattern: 'planks' } }); B.box('Radiator', [X + 11.7, 0.6, 25], [0.25, 0.8, 1.6], '#ced4da', null, { mr: { pattern: 'stripes', style: 'metal' } });
  deco('Stain', [X + 6, 0.11, 26.5], [1.4, 0.01, 1], '#6f5a44');
  // bathroom
  B.box('Old Bathtub', [X - 10.3, 0.35, 28.6], [2.4, 0.6, 1.2], '#e9ecef'); B.box('Old Toilet', [X - 8.3, 0.35, 29.3], [0.5, 0.7, 0.6], '#e9ecef');
  // front porch, mailbox, weeds
  B.box('Old Porch', [X, 0.3, 12.6], [9, 0.4, 2.8], '#7d6b57', null, { mr: { pattern: 'planks' } }); deco('Porch Roof', [X, 3.6, 12.6], [9.4, 0.2, 3.2], '#cfc6b0', { rot: [0, 0, 3] });
  for (const [x, r] of [[X - 9, 30], [X - 5, -55], [X + 6, 70], [X + 10, 20]]) deco('Fallen Fence', [x, 0.15, 12.2], [3, 0.12, 0.9], '#cfc8b8', { rot: [0, r, 0], mr: { pattern: 'planks', tiling: 2 } });
  deco('Overgrown Grass', [X, 0.25, 11.2], [24, 0.5, 2], '#4f772d', { mr: { pattern: 'grass' } });
  B.box('Rusty Mailbox', [X - 3, 1.1, 11.2], [0.38, 0.38, 0.65], '#7f5539', null, { rot: [0, 0, 15] });
  zone('home again', [X, 1, 12.6], [2.4, 2, 2]);
  B.spot('HomeSpot', [X + 5, 1.3, 7]);
  // ----- THE BURNT RUIN across the street: Mr. Grimsby's big house, black and broken -----
  const R = '#2b2522', R2 = '#3b2e28', R3 = '#1b1715';
  const rw = (n, pos, size, col, rot) => B.box(n, pos, size, col, null, { rot: rot || [0, 0, 0], mr: { pattern: 'planks', tiling: 0.6 } });
  rw('Burnt Wall', [X - 8, 2.1, -18], [8, 4.2, 0.3], R); rw('Burnt Wall', [X + 7, 1.3, -18], [10, 2.6, 0.3], R2); rw('Burnt Wall', [X + 4.5, 3.4, -18], [3, 1.6, 0.3], R2, [0, 0, 12]);
  rw('Burnt Wall', [X - 12, 3, -27], [0.3, 6, 18], R); rw('Burnt Wall', [X + 12, 2, -31], [0.3, 4, 10], R); rw('Burnt Wall', [X + 12, 4.5, -22], [0.3, 2.4, 6], R2, [8, 0, 0]);
  rw('Burnt Wall', [X - 4, 4, -36], [16, 8, 0.3], R); rw('Burnt Wall', [X + 8, 2.5, -36], [8, 5, 0.3], R2);
  for (const x of [X - 7, X + 7]) { deco('Empty Window', [x, 2.2, -17.8], [1.6, 1.4, 0.05], '#0b0908'); }
  rw('Burnt Floor', [X - 6, 4.3, -29], [12, 0.3, 12], R3, [0, 0, -6]); rw('Hanging Floor', [X + 5, 3, -25], [6, 0.3, 5], R3, [25, 0, 10]);
  B.box('Ruin Chimney', [X - 6, 5, -30], [1.6, 10, 1.6], '#4a2c25', null, { mr: { pattern: 'bricks' } });
  for (const [x, z, r] of [[X, -24, 25], [X - 5, -30, -35], [X + 6, -27, 15], [X + 2, -33, 70]]) deco('Burnt Beam', [x, 4 + (r > 0 ? 1 : 0), z], [12, 0.35, 0.35], R3, { rot: [0, r, 18] });
  B.box('Fallen Roof', [X + 3, 1.6, -30], [10, 0.3, 7], R3, null, { rot: [22, 10, -8] });
  deco('Ashes', [X, 0.05, -27], [24, 0.1, 18], '#3a3330');
  for (let i = 0; i < 10; i++) B.box('Rubble', [X - 10 + (i * 7) % 20, 0.3, -20 - (i * 11) % 14], [1 + (i % 3) * 0.4, 0.5, 0.8], i % 2 ? R3 : '#4a3f3a', null, { rot: [0, i * 30, i % 2 ? 8 : -6] });
  B.box('Burnt Stairs', [X + 1.4, 1.5, -27], [2, 0.2, 7], R3, null, { rot: [-30, 0, 0] });
  B.box('Burnt Fridge', [X + 8, 0.9, -33], [1, 1.8, 0.9], '#3d3a36'); B.box('Burnt Bed', [X - 8, 4.7, -32], [2, 0.4, 3], '#2b2522', null, { rot: [0, 0, -6] });
  B.box('Red Door Frame', [X - 2.4, 1.4, -22], [0.15, 2.6, 1.6], '#5c1010', null, { mr: { pattern: 'planks' } }); deco('Red Padlock', [X - 2.25, 1.3, -22.4], [0.12, 0.34, 0.28], '#9d0208', { mr: { style: 'shiny' } });
  deco('Burnt Porch', [X + 7.5, 0.3, -15.9], [9.4, 0.4, 4.2], '#2b2522'); for (const x of [X + 3, X + 12]) deco('Burnt Post', [x, 1.5, -14], [0.24, 3, 0.24], R3, { rot: [0, 0, x > X + 5 ? 12 : -8] });
  for (const [x, w] of [[X - 14, 12], [X + 14, 12]]) deco('Burnt Fence', [x, 0.5, -11.2], [w, 1, 0.08], '#3b2e28', { rot: [0, 0, 4] });
  deco('Police Tape', [X, 1.1, -11.4], [16, 0.12, 0.02], '#ffd60a'); deco('KEEP OUT', [X + 2, 1.2, -11.3], [1.4, 0.6, 0.05], '#ffd60a');
  zone('at ruin', [X, 1, -12.5], [12, 2, 3]);
  const gl = gloom(B, [X, -20, -30], 0); gl.name = 'Gloom';
  B.spot('GloomRuin', [X - 1, 1.6, -26]); B.spot('GloomHidden', [X, -20, -30]); B.spot('GloomStreet', [X - 1, 1.6, -6]);
  B.shot('Shot Window Out', [X + 6, 1.9, 14.8]);
  cutscene(p, 'Knock Knock', [
    { type: 'sound', name: 'thud' }, { type: 'wait', seconds: 0.25 }, { type: 'sound', name: 'thud' }, { type: 'wait', seconds: 0.25 }, { type: 'sound', name: 'thud' },
    { type: 'camera', move: 'cut', camera: 'Shot Door', target: 'LetterIn', seconds: 0 },
    { type: 'move', object: 'Letter', to: 'LetterIn', mode: 'glide', seconds: 1.4 },
    { type: 'say', speaker: '', text: 'Footsteps hurry away down the hall.', seconds: 2 },
    { type: 'camera', move: 'player', seconds: 0.6 }
  ], { skippable: true });
  cutscene(p, 'Going Home', [
    { type: 'fade', to: 'black', seconds: 1 }, { type: 'music', name: 'lullaby' },
    { type: 'say', speaker: '', text: 'No money for rent… there\'s only one place left to go. Home.', seconds: 3 },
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
  B.obj('Player', [PLAYER({ walkSpeed: 4.4 }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [AX - 3, AY + 1.3, -0.2], rotation: [0, 180, 0] }).tag = 'Player';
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
        title "THE DREAM HOUSE", 3.2, "His house… the way you remember it"
        wait 3.4
        showMessage "It's his house… but it keeps going UP. Explore! (H for hints)", 4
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
    for name in ["Stuck Pan", "Stuck Kettle", "Stuck Bin"]
        thing = find(name)
        if thing != nothing
            p = thing.position
            thing.glideTo (p.x, 0.35, p.z + 0.6), 1
        end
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
        showMessage "Hint: first floor: move the BIG PAINTING in the purple room → secret passage → tall room. Climb the stool, drawers, shelf and books to the WARDROBE.", 6
    elif not martDone
        showMessage "Hint: the BLUE DOOR is high up in the tall room. Throw a box at the BLUE target on the wall and a ladder comes down.", 6
    elif not has("Red Key") and not pantryDone
        showMessage "Hint: the red key is behind a little door in the tall room. Throw a box (or the old shoe) at the RED TARGET high on the back wall.", 6
    elif not pantryDone
        showMessage "Hint: top floor, train room → ride the train to the ROOF. Climb the ladders up the stacked floors, then GLIDE (hold Space) to the red tower behind the house.", 7
    elif not classDone and not magnetOff
        showMessage "Hint: green key: stuck to the MAGNET (ground floor, back). Its cables come out of a hatch on the ROOF, under tomato plants. Shrink them with the RED phonograph (flood room, top floor: freeze the water with a frozen GLOBE first).", 8
    elif not classDone
        showMessage "Hint: the green door is in the hall, next to the stairs.", 4
    elif not iceMelted
        showMessage "Hint: the KEYCARD is frozen in the kitchen freezer. Turn off the generator in the kids' bedroom (first floor): put the toys where the painting shows.", 6
    else
        showMessage "Hint: the yellow basement door is in the hall, under the EXIT sign: crowbar for the boards, keycard for the reader.", 5
    end
end
`;
const DH_LADDER = `# 🪜 The ladder to the blue door: it only comes down when you hit the BLUE target.
when message "mart ladder"
    playSound "thud"
    glideTo MartLadderDown.position, 0.8
    showMessage "A ladder slides down to the ledge with the BLUE DOOR!", 3
end
`;
const DH_PARTY = `# 🎂 THE BIRTHDAY ROOM: put 4 cakes on the 4 plates and the giant present opens.
global cakes = 0
global partyDone = no
when message "cake on"
    cakes = cakes + 1
    if cakes < 4 and not partyDone
        showMessage "🎂 A cake on a plate… " + cakes + " of 4", 2
    end
    if cakes >= 4 and not partyDone
        partyDone = yes
        playSound "win"
        showMessage "🎉 All 4 cakes! The giant present is coming down…", 3
        PartyPresent.glideTo PresentDown.position, 2
        wait 2.2
        playSound "pop"
        PartyPresent.hide
        Party_Crown.goTo CrownSpot.position
        showMessage "🎁 Inside the present: a golden PARTY CROWN!", 3
    end
end
when message "cake off"
    cakes = cakes - 1
end
when message "got crown"
    showMessage "👑 You found the Birthday Room secret!", 3
end
`;
const DH_EYES = `# 👀 Something under the blanket on the top bunk…
every 3.2 seconds
    hide
    wait 0.15
    show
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
            find(name).growTo (1.6, 3.6, 1.6), 3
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
  const s = scene(p, 'The Dream House', { sky: 'day', fog: true, fogDensity: 0.004, ambient: 0.95, gravity: -18 });
  const B = builder(s);
  const story = S('Dream story', DH_STORY), hints = S('Dream hints', DH_HINTS), door = S('Nightmare door', DH_DOOR), crow = S('Hot crowbar', DH_CROWBAR), phono = S('Phonograph', DH_PHONO), glever = S('Garden lever', DH_GLEVER), pitch = S('Pitching machine', DH_PITCH), fridge = S('Giant fridge', DH_FRIDGE), holder = S('Globe holder', DH_HOLDER), water = S('Flood water', DH_WATER), hatch = S('Roof hatch', DH_HATCH), gen = S('Freezer generator', DH_GEN), boards = S('Basement boards', DH_BOARDS), reader = S('Card reader', DH_READER), train = S('Train control', DH_TRAIN), umb = S('Umbrella', DH_UMBRELLA);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), scr(common.zone, { message: msg, once: false })], { position: pos, scale: size });
  const item = (objName, name, shape, color, pos, size, msg, icon, x) => B.obj(objName, [MR(shape, color, { style: 'shiny' }), { type: 'Item', name, icon: icon || '', pickup: 'interact', goes: 'inventory', desc: '', message: msg || '', sound: 'coin', leaveBehind: !(x && x.keep) }], { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  const box = (pos, sz) => B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 14, hold: 1.8, noisy: true }], { position: pos, scale: [sz || 1, sz || 1, sz || 1] });
  const WP = '#5a3d7a', WP2 = '#7b4fa0';
  B.light('Sun', [0, 80, 0], 'sun', '#fff4e0', 1.2, 12, { rot: [45, 40, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(common.keeper)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 6, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 15, color: '#e0d4ff' });
  const ndoor = (name, pos, rotY, color, vars) => { B.obj(name, [MR('cube', color, { style: 'glow' }), COL(), { type: 'Interactable', prompt: 'Open the ' + name, range: 3 }, scr(door, vars)], { position: pos, scale: [2.4, 3.6, 0.3], rotation: [0, rotY, 0] }); };
  B.box('Dream Ground', [0, -0.5, 10], [240, 1, 240], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 0.05 } });
  const dk = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true }, x || {}));
  // ===== MR. GRIMSBY'S HOUSE… as you remember it, but it keeps going UP =====
  const X0 = -12, X1 = 12, ZF = 9, ZB = -9, L0 = 0.1, L1 = 4.3, L2 = 8.5, L3 = 12.7, FH = 4.2, GW = '#4a78b5';
  const PL = { mr: { pattern: 'planks', tiling: 0.6 } };
  const FLOOR_COL = { [L0]: ['#3f8f96', 'planks'], [L1]: ['#e07a2f', 'planks'], [L2]: ['#b5452f', 'planks'] };
  const ow = (ax, a, b, k, y0, holes) => B.wall('Dream Wall', ax, a, b, k, y0, FH, 0.3, (FLOOR_COL[y0] || [GW])[0], holes, { mr: { pattern: (FLOOR_COL[y0] || [0, 'planks'])[1], tiling: 0.6 } });
  const iw = (ax, a, b, k, y0, holes, col) => B.wall('Inner Wall', ax, a, b, k, y0, FH, 0.18, col || '#d9cfbf', holes, { mr: { pattern: 'planks', tiling: 0.8 } });
  const paper = (ax, a, b, k, dir, y0, col, pat, holes) => B.wall('Wallpaper', ax, a, b, k + dir * 0.17, y0, FH, 0.03, col, (holes || []).filter(h => h.c - h.w / 2 >= a && h.c + h.w / 2 <= b), { noCol: true, mr: { pattern: pat, tiling: pat === 'dots' || pat === 'stripes' ? 1.6 : 0.5 } });
  const slab = (n, x0, x1, z0, z1, y, col, pat) => B.box(n, [(x0 + x1) / 2, y, (z0 + z1) / 2], [x1 - x0, 0.2, z1 - z0], col || '#8a5a3c', null, { mr: { pattern: pat || 'planks', tiling: 0.4 } });
  // outside walls, floor by floor
  const F0 = [{ c: -7, w: 1.6, h: 1.4, b: 1.2 }, { c: 0, w: 1.8, h: 2.8, b: 0 }, { c: 7, w: 2, h: 1.6, b: 1.1 }], B0 = [{ c: -6, w: 1.4, h: 1.2, b: 1.6 }, { c: 7, w: 1.4, h: 1.2, b: 1.6 }], W0 = [{ c: 5, w: 1.4, h: 1.2, b: 1.4 }], E0 = [{ c: -4, w: 1.6, h: 1.4, b: 1.2 }];
  const F1 = [{ c: -7, w: 1.5, h: 1.4, b: 1.1 }, { c: 7, w: 1.5, h: 1.4, b: 1.1 }], B1 = [{ c: -7, w: 1.4, h: 1.3, b: 1.4 }, { c: 7, w: 1.4, h: 1.3, b: 1.1 }], W1 = [{ c: -4, w: 1.4, h: 1.2, b: 1.5 }, { c: 6, w: 1.2, h: 1.2, b: 1.2 }], E1 = [{ c: -4, w: 1.5, h: 1.3, b: 1.1 }];
  const F2 = [{ c: -7, w: 1.5, h: 1.4, b: 1.1 }, { c: 7, w: 1.5, h: 1.4, b: 1.1 }], B2 = [{ c: -7, w: 1.4, h: 1.3, b: 1.4 }, { c: 5, w: 1.4, h: 1.3, b: 1.4 }], W2 = [{ c: 5, w: 2, h: 1.8, b: 0.8 }, { c: -4, w: 1.4, h: 1.2, b: 1.4 }], E2 = [{ c: -4, w: 1.4, h: 1.2, b: 1.4 }, { c: 5, w: 7.6, h: 4.2, b: 0 }];
  [[L0, F0, B0, W0, E0], [L1, F1, B1, W1, E1], [L2, F2, B2, W2, E2]].forEach(([y, f, b, w, e]) => { ow('x', X0, X1, ZF, y, f); ow('x', X0, X1, ZB, y, b); ow('z', ZB, ZF, X0, y, w); ow('z', ZB, ZF, X1, y, e); dk('Trim', [0, y + FH - 0.05, ZF + 0.2], [24.6, 0.18, 0.12], '#f1faee'); dk('Trim', [0, y + FH - 0.05, ZB - 0.2], [24.6, 0.18, 0.12], '#f1faee'); });
  for (const [x, z] of [[X0, ZF], [X1, ZF], [X0, ZB], [X1, ZB]]) dk('Corner Board', [x, 6.4, z], [0.4, 12.6, 0.4], '#f1faee');
  for (const h of [...F0, ...F1.map(o => Object.assign({ y: L1 }, o)), ...F2.map(o => Object.assign({ y: L2 }, o))]) if (h.b > 0) { const y = (h.y || L0) + h.b; dk('Window Frame', [h.c, y + h.h + 0.06, ZF + 0.2], [h.w + 0.3, 0.12, 0.1], '#f1faee'); dk('Window Frame', [h.c, y - 0.06, ZF + 0.2], [h.w + 0.3, 0.12, 0.1], '#f1faee'); }
  // floors (holes for the two staircases and the tall crowbar room)
  slab('Floor', X0, X1, ZB, ZF, 0, '#8a5a3c');
  for (const r of [[X0, X1, ZB, 1.3], [X0, X1, 3.5, ZF], [X0, 3.5, 1.3, 3.5], [11, X1, 1.3, 3.5]]) slab('Floor 2', r[0], r[1], r[2], r[3], L1 - 0.1, '#7a5230');
  for (const r of [[-3, X1, ZB, 6.5], [X0, -3, 0, ZF], [-3, X1, 8.7, ZF], [-3, -2, 6.5, 8.7], [5.5, X1, 6.5, 8.7]]) slab('Floor 3', r[0], r[1], r[2], r[3], L2 - 0.1, '#7a5230');
  slab('Roof Terrace', X0 - 0.3, X1 + 0.3, ZB - 0.3, ZF + 0.3, L3 - 0.1, '#7c4333');
  for (const [x, z, w, d] of [[0, ZF + 0.2, 24.6, 0.25], [0, ZB - 0.2, 24.6, 0.25], [X0 - 0.2, 0, 0.25, 18.6], [X1 + 0.2, 0, 0.25, 18.6]]) B.box('Roof Rail', [x, L3 + 0.45, z], [w, 0.7, d], '#4e342e');
  // the stairs
  B.stairsX('Stairs', 2.4, L0, 11, L1, 3.5, 2.2, '#6b4a2f'); B.box('Stair Rail', [7.25, L1 + 0.5, 3.6], [7.5, 1, 0.1], '#3e2723');
  B.stairsX('Stairs Up', 7.6, L1, -2, L2, 5.5, 2.2, '#6b4a2f'); B.box('Stair Rail', [1.75, L2 + 0.5, 6.4], [7.5, 1, 0.1], '#3e2723');
  // ---------- GROUND FLOOR ----------
  iw('x', X0, X1, 1, L0, [{ c: -7, w: 1.2, h: 2.4, b: 0 }, { c: 0.5, w: 2, h: 3, b: 0 }, { c: 2.75, w: 1.1, h: 2.4, b: 0 }]);
  iw('z', 1, ZF, -3, L0, [{ c: 5, w: 1.2, h: 2.4, b: 0 }]); iw('z', ZB, 1, 2, L0, []);
  iw('z', -3, 1, -1, L0, [], '#3a3a3a'); iw('x', -1, 2, -3, L0, [], '#3a3a3a');
  paper('x', -3, X1, ZF, -1, L0, '#2d8f8f', 'diamonds', F0); paper('z', 1, ZF, X1, -1, L0, '#2d8f8f', 'diamonds');
  paper('x', X0, -3, ZF, -1, L0, '#f1e3c8', 'tiles', F0); paper('z', 1, ZF, X0, 1, L0, '#f1e3c8', 'tiles', W0);
  paper('x', X0, 2, ZB, 1, L0, '#8d99ae', 'stripes', B0); paper('z', ZB, 1, X0, 1, L0, '#8d99ae', 'stripes');
  paper('x', 2, X1, ZB, 1, L0, '#2d6a4f', 'grid', B0); paper('z', ZB, 1, X1, -1, L0, '#2d6a4f', 'grid', E0);
  // hall: the green door next to the stairs, the boarded basement door
  B.box('Hall Rug', [5, 0.12, 6], [5, 0.02, 3], '#9d0208', null, { noCol: true, mr: { pattern: 'rug' } });
  B.box('Coat Stand', [-2, 1, 8.2], [0.2, 2, 0.2], '#3e2723', null, { shape: 'cylinder' }); B.box('Hall Table', [-2, 0.45, 4], [0.6, 0.9, 1.4], '#6d4c41');
  B.light('Hall Light', [4, 3.6, 5.5], 'point', '#ffd8a8', 1, 14);
  // kitchen: the fridge, the freezer chest (with the frozen keycard)
  B.box('Giant Fridge', [-11.3, 1.15, 3], [1.2, 2.2, 1.1], '#f1faee', [{ type: 'Interactable', prompt: 'Open the fridge', range: 2.4 }, scr(fridge)], { mr: { style: 'shiny' } });
  dk('Fridge Handle', [-10.66, 1.4, 2.6], [0.06, 0.8, 0.08], '#adb5bd');
  B.box('Freezer Chest', [-8, 0.5, 1.7], [1.6, 0.9, 0.9], '#dee2e6', null, { mr: { style: 'shiny' } });
  B.obj('IceBlock', [MR('cube', '#bde0fe', { style: 'glass', opacity: 0.8 }), COL()], { position: [-8, 1.25, 1.7], scale: [0.7, 0.6, 0.6] });
  item('Keycard', 'Keycard', 'cube', '#f8f9fa', [-8, -20, 1.7], [0.4, 0.04, 0.26], 'got keycard', '💳');
  B.spot('KeycardSpot', [-8, 1.0, 1.7]);
  B.box('Counter', [-11.4, 0.5, 6.5], [1, 1, 4], '#d4c4a8'); B.box('Stove', [-11.4, 0.5, 8.1], [1, 1, 1], '#495057', null, { mr: { style: 'metal' } }); dk('Sink', [-11.4, 1.02, 5.6], [0.7, 0.05, 0.9], '#adb5bd', { mr: { style: 'metal' } });
  B.box('Kitchen Table', [-6.5, 0.75, 5.5], [2, 0.1, 1.2], '#8a5a3c'); for (const [x, z] of [[-7.3, 5], [-5.7, 6]]) B.box('Kitchen Chair', [x, 0.45, z + (z > 5.5 ? 0.9 : -0.9)], [0.5, 0.9, 0.5], '#6d4c41');
  B.light('Kitchen Lamp', [-7.5, 3.6, 5], 'point', '#fff3e0', 0.9, 12);
  // the coil room: a giant magnet with metal things stuck to it (and the GREEN KEY)
  for (const x of [-8.2, -4.8]) { B.box('Magnet Pillar', [x, 1.6, -7.4], [1.2, 3, 1.2], '#d62828', null, { mr: { style: 'shiny' } }); B.box('Magnet Tip', [x, 0.5, -7.4], [1.25, 0.8, 1.25], '#ced4da', null, { mr: { style: 'metal' } }); }
  B.box('Magnet Top', [-6.5, 3.4, -7.4], [4.6, 0.8, 1.2], '#d62828', null, { mr: { style: 'shiny' } });
  for (let i = 0; i < 6; i++) dk('Coil Wire', [-6.5, 2.6 - i * 0.35, -7.4], [2.2, 0.08, 1.05], '#c9a227', { mr: { style: 'metal' } });
  dk('Stuck Pan', [-8.2, 2.6, -6.75], [0.7, 0.08, 0.7], '#495057', { shape: 'cylinder', rot: [90, 0, 0] }); dk('Stuck Kettle', [-4.8, 2.3, -6.6], [0.5, 0.5, 0.5], '#adb5bd', { shape: 'sphere', mr: { style: 'metal' } });
  dk('Stuck Bin', [-4.8, 1.2, -6.6], [0.5, 0.7, 0.5], '#868e96', { shape: 'cylinder', mr: { style: 'metal' } });
  B.box('StuckKey', [-6.5, 3.0, -6.75], [0.08, 0.4, 0.08], '#2dc653', null, { noCol: true, shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'shiny' } });
  item('GreenKey', 'Green Key', 'cylinder', '#2dc653', [0, -20, -15], [0.1, 0.35, 0.1], 'got green key', '🗝', { rot: [0, 0, 90] });
  B.spot('GreenKeyDrop', [-6.5, 0.3, -5.8]);
  dk('Magnet Cable', [-6.5, 3.95, -7.9], [0.15, 0.5, 0.15], '#111');
  B.light('Coil Lamp', [-6.5, 3.6, -3], 'point', '#ffd6a5', 0.8, 12);
  for (let i = 0; i < 3; i++) B.box('Old Crate', [-11, 0.4 + i * 0.8, -1 - (i % 2) * 0.3], [1, 0.8, 1], '#8d6e63', null, { mr: { pattern: 'planks' } });
  // the basement door (boarded, with a card reader), and the dark stairwell behind it
  B.obj('BasementDoor', [MR('cube', '#c9a227', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, openBy: 'none', sound: 'creak', lockedText: 'Boarded up and locked. Pull the boards off with the CROWBAR (it cools down after 2 Nightmare rooms), then use the KEYCARD on the reader.' }], { position: [0.5, 1.5, 1], scale: [2, 3, 0.2] });
  dk('Silver Handle', [1.2, 1.4, 1.14], [0.25, 0.08, 0.06], '#ced4da', { mr: { style: 'metal' } }); dk('EXIT Sign', [0.5, 3.4, 1.12], [1.2, 0.35, 0.05], '#2dc653', { mr: { style: 'glow' } });
  B.obj('Basement Boards', [MR('cube', '#a0774f', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: 'Pry off the boards', range: 2.6 }, scr(boards)], { position: [0.5, 1.6, 1.25], scale: [2.4, 2.6, 0.12] });
  B.spot('BoardsGone', [-1.4, 0.2, 2.6]); B.box('Blocking Chair', [0.5, 0.45, 2], [0.6, 0.9, 0.6], '#6d4c41', null, { noCol: true, rot: [0, 0, 15] });
  B.obj('Card Reader', [MR('cube', '#212529', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Use the card reader', range: 2.2 }, scr(reader)], { position: [1.85, 1.5, 1.14], scale: [0.25, 0.4, 0.08] });
  B.obj('ReaderLight', [MR('sphere', '#e63946', { style: 'glow' })], { position: [1.85, 1.8, 1.2], scale: [0.08, 0.08, 0.08] });
  B.box('Stairwell Floor', [0.5, 0.12, -1], [3, 0.04, 4], '#1b1b1f', null, { noCol: true }); zone('to basement', [0.5, 1, -1.8], [2, 2, 1.6]);
  // the garden room: apple pitching machines, tomato plants, the green phonograph, the globe in a cage
  B.box('Garden Soil', [7.5, 0.13, -3.5], [8.8, 0.06, 7], '#5c4033', null, { noCol: true });
  for (const z of [-5.5, -1.5]) {
    B.box('Pitching Machine', [11.2, 0.8, z], [1.2, 1.6, 1.2], '#adb5bd', [scr(pitch)], { mr: { style: 'metal' } });
    dk('Machine Barrel', [10.4, 1.2, z], [0.8, 0.4, 0.4], '#495057', { shape: 'cylinder', rot: [0, 0, 90] });
    B.box('Lever Post', [5.5, 0.6, z], [0.3, 1.2, 0.3], '#495057');
    B.obj('Garden Lever ' + (z < -3 ? 1 : 2), [MR('cube', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the lever', range: 2.2 }, scr(glever)], { position: [5.5, 1.45, z], scale: [0.1, 0.55, 0.1] });
  }
  B.obj('Tomato Plant 1', [MR('cylinder', '#386641'), COL()], { position: [8.3, 0.5, -5.5], scale: [0.4, 0.8, 0.4] });
  B.obj('Tomato Plant 2', [MR('cylinder', '#386641'), COL()], { position: [8.3, 0.5, -1.5], scale: [0.4, 0.8, 0.4] });
  B.obj('Green Phonograph', [MR('cube', '#2dc653', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Play the green phonograph', range: 2.4 }, scr(phono, { kind: 'grow' })], { position: [10.8, 0.45, 0.2], scale: [0.8, 0.8, 0.8] });
  dk('Phonograph Horn', [10.8, 1.25, 0.2], [0.8, 0.9, 0.8], '#c9a227', { shape: 'cone', mr: { style: 'shiny' } });
  B.obj('GlobeGate', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid', opacity: 0.8 }), COL(), { type: 'Door', kind: 'lift', openBy: 'none', locked: true, slide: 2.6, seconds: 1.4, sound: 'creak' }], { position: [3.5, 1.2, -6.6], scale: [2.4, 2.4, 0.12] });
  for (const x of [2.3, 4.7]) B.box('Globe Cage', [x, 1.2, -7.8], [0.12, 2.4, 2.4], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal' } });
  item('Globe', 'Globe', 'sphere', '#4cc9f0', [3.5, 0.95, -8], [0.5, 0.5, 0.5], '', '🌍');
  B.box('Globe Stand', [3.5, 0.35, -8], [0.4, 0.5, 0.4], '#6d4c41', null, { shape: 'cylinder' });
  B.light('Garden Lamp', [7, 3.6, -3.5], 'point', '#d8f3dc', 0.9, 12);
  // ---------- FIRST FLOOR ----------
  iw('z', ZB, ZF, -3, L1, [{ c: 5, w: 1.2, h: 2.4, b: 0 }]); iw('x', -3, X1, 1, L1, [{ c: 0, w: 1.2, h: 2.4, b: 0 }]);
  iw('x', X0, -3, 0, L1, [{ c: -7, w: 1.2, h: 2.4, b: 0 }]); iw('x', X0, -3, 2.5, L1, [{ c: -7, w: 1.2, h: 2, b: 0.2 }]);
  paper('x', -3, X1, ZF, -1, L1, '#f6efe2', 'stripes', F1); paper('z', 1, ZF, X1, -1, L1, '#f6efe2', 'stripes');
  paper('x', -3, X1, ZB, 1, L1, '#457b9d', 'dots', B1); paper('z', ZB, 1, X1, -1, L1, '#457b9d', 'dots', E1);
  paper('x', X0, -3, ZF, -1, L1, '#cdb4db', 'stripes', F1); paper('z', 2.5, ZF, X0, 1, L1, '#cdb4db', 'stripes', W1);
  B.light('Landing Light', [4, L1 + 3.6, 6], 'point', '#ffe8c2', 0.8, 12);
  // the picture room: a BIG painting hides a passage
  B.obj('Big Painting', [MR('cube', '#6a4c93', { style: 'shiny', pattern: 'stripes' }), COL(), { type: 'Interactable', prompt: 'Move the painting', range: 2.4 }, scr(common.aside, { message: 'painting moved', to: 'Painting Aside' })], { position: [-7, L1 + 1.3, 2.68], scale: [1.7, 2.1, 0.1] });
  B.spot('Painting Aside', [-9.2, L1 + 1.3, 2.75]);
  B.box('Armchair', [-10.5, L1 + 0.45, 7.5], [1.2, 0.9, 1.1], '#2a9d8f'); B.box('Armchair Back', [-10.5, L1 + 1.1, 8.1], [1.2, 0.8, 0.25], '#2a9d8f');
  B.box('Floor Lamp', [-11.3, L1 + 0.8, 3.4], [0.15, 1.6, 0.15], '#adb5bd', null, { shape: 'cylinder' }); dk('Lamp Shade', [-11.3, L1 + 1.7, 3.4], [0.6, 0.45, 0.6], '#ffd166', { shape: 'cone', mr: { style: 'glow' } });
  dk('Picture Rug', [-7, L1 + 0.12, 6], [4, 0.02, 3], '#e76f51', { mr: { pattern: 'rug' } });
  // the secret passage
  for (let i = 0; i < 4; i++) B.box('Dusty Crate', [-11 + i * 2.6, L1 + 0.4, 1.2 + (i % 2) * 0.3], [0.9, 0.8, 0.9], '#8d6e63', null, { mr: { pattern: 'planks' } });
  B.light('Passage Bulb', [-7, L1 + 3.4, 1.2], 'point', '#ff9e5e', 0.6, 7);
  // the tall crowbar room (two floors high): hot crowbar, the wardrobe climb, the red target, the ladder to the BLUE DOOR
  paper('x', X0, -3, ZB, 1, L1, '#4a3a6a', 'stripes', B1); paper('x', X0, -3, ZB, 1, L2, '#4a3a6a', 'stripes', B2);
  B.box('Hot Table', [-5, L1 + 0.85, -3.5], [1.6, 0.1, 0.9], '#6d4c41');
  dk('Fuse Box', [-5, L1 + 1.6, -4.3], [1, 1.2, 0.3], '#495057', { mr: { style: 'metal' } }); dk('Fuse Spark', [-4.7, L1 + 1.9, -4.12], [0.15, 0.15, 0.05], '#ffd60a', { mr: { style: 'glow' } });
  for (const [x, z, w, d] of [[-5, -2.4, 2.4, 0.08], [-6.25, -3.3, 0.08, 1.8], [-3.75, -3.3, 0.08, 1.8]]) B.box('Crowbar Fence', [x, L1 + 0.5, z], [w, 1, d], '#adb5bd', null, { mr: { pattern: 'grid', style: 'metal' } }); B.box('Table Leg', [-5, L1 + 0.4, -3.5], [0.2, 0.8, 0.2], '#4e342e');
  B.obj('Hot Crowbar', [MR('cube', '#ff4d00', { style: 'glow' }), COL(), { type: 'Interactable', prompt: 'Pick up the crowbar', range: 2.2 }, scr(crow)], { position: [-5, L1 + 0.95, -3.5], scale: [0.1, 0.08, 1] });
  B.light('Crowbar Glow', [-5, L1 + 1.6, -3.5], 'point', '#ff6b35', 0.8, 5);
  [[-4.6, 0.6], [-5.9, 1.2], [-7.2, 1.8], [-8.5, 2.4]].forEach(([x, h], i) => B.box(['Stool', 'Drawers', 'Shelf', 'Book Pile'][i], [x, L1 + h / 2, -7.6], [1.2, h, 1.2], ['#8d6e63', '#6d4c41', '#a1887f', '#e76f51'][i], null, { mr: { pattern: i === 1 ? 'planks' : 'none' } }));
  B.box('Tall Wardrobe', [-10.9, L1 + 1.8, -7.6], [2, 3.6, 2.4], '#3e2723', null, { mr: { pattern: 'planks' } });
  B.obj('Umbrella', [MR('cone', '#e63946', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Take the umbrella', range: 2.2 }, scr(umb)], { position: [-10.9, L1 + 3.95, -7.6], scale: [0.8, 0.4, 0.8] });
  B.obj('Red Target', [MR('cylinder', '#e63946', { style: 'glow' }), COL(), { type: 'Breakable', strength: 2, pieces: 8, sound: 'switch', loud: 1, message: 'lever target' }], { position: [-5, L1 + 5.6, -8.75], scale: [0.9, 0.1, 0.9], rotation: [90, 0, 0] });
  dk('Target Ring', [-5, L1 + 5.6, -8.8], [1.2, 0.06, 1.2], '#ffffff', { shape: 'cylinder', rot: [90, 0, 0] });
  B.box('Key Shelf', [-3.5, L1 + 1.6, -8.5], [1, 0.1, 0.5], '#6d4c41');
  item('Red Key', 'Red Key', 'cylinder', '#e63946', [-3.5, L1 + 1.75, -8.5], [0.1, 0.25, 0.1], 'got red key', '🔑', { rot: [0, 0, 90] });
  B.obj('RedCompartment', [MR('cube', '#4a3a6a')], { position: [-3.5, L1 + 1.9, -8.2], scale: [1.2, 0.8, 0.12] });
  B.spot('RedCompartmentOpen', [-3.5, L1 + 3.1, -8.2]);
  B.obj('Old Shoe', [MR('cube', '#5c4033'), COL(), RB(1), { type: 'Carryable', throwForce: 14, hold: 1.1, noisy: true }], { position: [-6.5, L1 + 0.2, -2], scale: [0.3, 0.25, 0.6] });
  box([-8, L1 + 0.5, -3.5], 0.7); box([-6, L1 + 0.5, -5.5], 0.7);
  // the BLUE DOOR on a ledge high up; its ladder only comes down when you hit the blue target
  B.box('Blue Ledge', [-10.8, L2 - 0.1, -1.6], [2.4, 0.2, 3], '#7a5230');
  B.obj('Blue Target', [MR('cylinder', '#3a86ff', { style: 'glow' }), COL(), { type: 'Breakable', strength: 2, pieces: 8, sound: 'switch', loud: 1, message: 'mart ladder' }], { position: [-3.25, L1 + 5.8, -5.5], scale: [0.9, 0.1, 0.9], rotation: [0, 0, 90] });
  dk('Target Ring', [-3.3, L1 + 5.8, -5.5], [0.06, 1.2, 1.2], '#ffffff', { shape: 'cylinder', rot: [0, 0, 90] });
  B.obj('Mart Ladder', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }, scr(S('Mart ladder', DH_LADDER))], { position: [-9.5, L1 + 5.9, -1.6], scale: [0.15, 4.4, 1.1] });
  B.spot('MartLadderDown', [-9.5, L1 + 2.2, -1.6]);
  B.light('West Room Lamp', [-7.5, L2 + 3, -4.5], 'point', '#c8b6ff', 0.9, 14);
  // the kids' bedroom: put the toys where the painting shows → the cage opens → switch off the generator
  B.obj('Arrangement Painting', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'A painting of this room', text: 'In the painting: the TEDDY sits on the BED. The ROCKET stands on the DESK. The BALL is in the TOY BOX. Everything in its place.', style: 'paper', prompt: 'Look at the painting' }], { position: [2.5, L1 + 2.2, -8.75], scale: [1.6, 1.2, 0.06] });
  B.box('Kid Bed', [9.5, L1 + 0.4, -6.6], [2, 0.6, 3.2], '#ffafcc');
  for (const [x, z] of [[8.6, -5.1], [10.4, -5.1], [8.6, -8.1], [10.4, -8.1]]) B.box('Bunk Post', [x, L1 + 1.4, z], [0.12, 2.6, 0.12], '#8a5a3c');
  B.box('Top Bunk', [9.5, L1 + 2.0, -6.6], [2, 0.25, 3.2], '#8a5a3c'); dk('Top Blanket', [9.5, L1 + 2.25, -6.6], [1.9, 0.25, 2.6], '#3a86ff');
  B.obj('Eyes Under Blanket', [MR('cube', '#ffffff', { style: 'glow' }), scr(S('Blinking eyes', DH_EYES))], { position: [9.5, L1 + 2.33, -5.35], scale: [0.5, 0.06, 0.05] });
  B.obj('Skateboard', [MR('cube', '#e76f51', { pattern: 'stripes' }), COL(), RB(1), { type: 'Carryable', throwForce: 12, hold: 1.2, noisy: true }], { position: [3, L1 + 0.15, -1.5], scale: [0.3, 0.08, 1] });
  for (const r of [18, -14]) dk('Window Boards', [11.82, L1 + 1.7, -4], [0.06, 0.22, 1.9], '#8a6338', { rot: [r, 0, 0], mr: { pattern: 'planks' } }); dk('Kid Pillow', [9.5, L1 + 0.8, -7.8], [1.4, 0.2, 0.5], '#ffffff');
  B.box('Kid Desk', [-1, L1 + 0.8, -7.5], [2, 0.1, 1.2], '#8a5a3c'); B.box('Desk Leg', [-1, L1 + 0.4, -7.5], [0.2, 0.8, 0.2], '#6d4c41');
  B.box('Toy Box', [10, L1 + 0.4, -0.8], [1.6, 0.6, 1.6], '#ffbe0b', null, { mr: { pattern: 'stripes' } });
  const plate = (pos) => B.obj('Toy Spot', [MR('cylinder', '#ffffff', { opacity: 0.5 }), COL(), { type: 'PressurePlate', minSize: 0.3, who: 'objects', message: 'toy on', offMessage: 'toy off', color: '#ffffff', onColor: '#3ddc84' }], { position: pos, scale: [0.8, 0.04, 0.8] });
  plate([9.5, L1 + 0.72, -6.4]); plate([-1, L1 + 0.87, -7.5]); plate([10, L1 + 0.72, -0.8]);
  const toy = (name, shape, color, pos, sc) => B.obj(name, [MR(shape, color, { style: 'shiny' }), COL(), RB(1), { type: 'Carryable', throwForce: 8, hold: 1.2, noisy: false }], { position: pos, scale: sc });
  toy('Teddy', 'sphere', '#b08968', [2, L1 + 0.4, -2], [0.5, 0.6, 0.45]); toy('Rocket', 'cone', '#e63946', [6, L1 + 0.45, -4.5], [0.35, 0.7, 0.35]); toy('Ball', 'sphere', '#3a86ff', [-1.5, L1 + 0.3, -3], [0.45, 0.45, 0.45]);
  B.obj('Cage', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid', opacity: 0.7 }), COL()], { position: [6, L1 + 1.25, -7.9], scale: [2, 2.4, 1.6] });
  B.spot('CageUp', [3.4, L1 + 1.25, -7.9]);
  B.obj('Freezer Generator', [MR('cube', '#2a9d8f', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Switch off the generator', range: 2.4 }, scr(gen)], { position: [6, L1 + 0.6, -7.9], scale: [1.1, 1.1, 1.1] });
  dk('Generator Cable', [6, L1 + 0.05, -4], [0.1, 0.06, 6.6], '#111');
  dk('Kids Rug', [4, L1 + 0.12, -4], [4, 0.02, 3], '#ffd166', { mr: { pattern: 'dots' } });
  B.light('Bedroom Lamp', [4, L1 + 3.6, -4], 'point', '#ffe8c2', 0.9, 13);
  // ---------- SECOND FLOOR ----------
  iw('z', ZB, ZF, -3, L2, [{ c: 4, w: 1.2, h: 2.4, b: 0 }]); iw('x', -3, X1, 1, L2, [{ c: 8, w: 1.4, h: 3.4, b: 0 }]); iw('x', X0, -3, 0, L2, []);
  paper('x', -3, X1, ZF, -1, L2, '#a8dadc', 'stripes', F2); paper('z', 1, ZF, X1, -1, L2, '#a8dadc', 'stripes');
  paper('x', X0, -3, ZF, -1, L2, '#ffd6a5', 'dots', F2); paper('z', 0, ZF, X0, 1, L2, '#ffd6a5', 'dots', W2);
  paper('x', -3, X1, ZB, 1, L2, '#264653', 'tiles', B2); paper('z', ZB, 1, X1, -1, L2, '#264653', 'tiles', E2);
  B.light('Top Hall Light', [6, L2 + 3.6, 5], 'point', '#ffe8c2', 0.8, 12);
  // the flood room: icy water, the red phonograph on the far shelf, the globe holder by the door
  B.box('Door Step', [8, L2 + 0.35, 1.9], [1.6, 0.7, 1.2], '#7a5230');
  B.obj('FloodWater', [MR('cube', '#1d4e89', { style: 'water', opacity: 0.85 })], { position: [4.5, L2 + 0.7, -4], scale: [14.7, 1.3, 9.8] });
  B.obj('Flood Zone', [COL({ isTrigger: true }), scr(water)], { position: [4.5, L2 + 0.6, -4.3], scale: [14.7, 1.1, 9.2] });
  B.obj('FloodIce', [MR('cube', '#caf0f8', { style: 'ice' }), COL()], { position: [4.5, -30, -4], scale: [14.7, 0.3, 9.8] });
  B.spot('FloodIceSpot', [4.5, L2 + 0.95, -4]); B.spot('FloodGone', [4.5, -40, -4]); B.spot('FloodDoorSpot', [8, L2 + 1.5, 3]);
  B.box('Phonograph Shelf', [-1.6, L2 + 1.9, -6], [2.4, 0.2, 3], '#7a5230');
  B.obj('Red Phonograph', [MR('cube', '#d62828', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Play the red phonograph', range: 2.4 }, scr(phono, { kind: 'shrink' })], { position: [-2.2, L2 + 2.4, -6], scale: [0.8, 0.8, 0.8] });
  dk('Phonograph Horn', [-2.2, L2 + 3.2, -6], [0.8, 0.9, 0.8], '#c9a227', { shape: 'cone', mr: { style: 'shiny' } });
  B.obj('Globe Holder', [MR('cylinder', '#c9a227', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Place something in the holder', range: 2.4 }, scr(holder)], { position: [10, L2 + 0.6, 1.8], scale: [0.6, 1, 0.6] });
  B.light('Flood Lamp', [4, L2 + 3.4, -4], 'point', '#90e0ef', 1, 14);
  // the train room: the control panel, and the train waiting outside the window
  B.box('Ticket Desk', [-6, L2 + 0.5, 8.2], [3, 1, 0.8], '#6d4c41'); dk('Train Map', [-7.5, L2 + 2, 0.2], [2.4, 1.4, 0.04], '#ffe8c2');
  B.obj('Train Control', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the train', range: 2.4 }, scr(train, { to: 'roof' })], { position: [-10.8, L2 + 0.7, 7.2], scale: [0.6, 1.4, 0.6] });
  B.light('Train Room Lamp', [-7.5, L2 + 3.5, 4.5], 'point', '#ffe8c2', 0.8, 12);
  // ---------- THE TRAIN TRACK all the way round, on wooden poles ----------
  const TY = L2 - 0.1;
  for (const [x, z, w, d] of [[0, -11.5, 29, 0.3], [0, 11.5, 29, 0.3], [-14.5, 0, 0.3, 23], [14.5, 0, 0.3, 23]]) for (const o of [-0.5, 0.5]) dk('Track', [x + (d > 1 ? o : 0), TY + 0.2, z + (w > 1 ? o : 0)], [w, 0.14, d], '#495057', { mr: { style: 'metal' } });
  for (const [x, z, w, d] of [[0, -11.5, 29, 1.6], [0, 11.5, 29, 1.6], [-14.5, 0, 1.6, 23], [14.5, 0, 1.6, 23]]) dk('Track Bed', [x, TY, z], [w, 0.15, d], '#5d4037', { mr: { pattern: 'planks', tiling: 1 } });
  for (let i = -14; i <= 14; i += 7) for (const [x, z] of [[i, -11.5], [i, 11.5], [-14.5, i * 0.8], [14.5, i * 0.8]]) dk('Track Pole', [x, TY / 2, z], [0.3, TY, 0.3], '#6b4a2f');
  const car = B.obj('TrainCar', [], { position: [-14.5, L2 + 0.9, 5] });
  const cp = (n, pos, size, col, x) => B.box(n, pos, size, col, null, Object.assign({ noCol: true, parent: car }, x || {}));
  cp('Train Body', [0, -0.2, 0], [2, 1, 3.6], '#8ecae6', { mr: { style: 'shiny' } }); cp('Train Windows', [0, 0.55, 0.3], [2.02, 0.5, 2.6], '#caf0f8', { mr: { opacity: 0.6 } });
  cp('Train Roof', [0, 0.9, 0], [2.1, 0.12, 3.7], '#ffffff'); cp('Train Cab', [0, 0.3, -1.45], [2, 1.2, 0.7], '#5fa8d3', { mr: { style: 'shiny' } });
  cp('Train Light', [0, 0.1, -1.82], [0.4, 0.3, 0.05], '#fff3b0', { mr: { style: 'glow' } }); cp('Train Bench', [0, 0.05, 0.7], [1.6, 0.2, 0.5], '#ffd166');
  cp('Train Lever', [0.5, 0.25, -1.2], [0.06, 0.4, 0.06], '#e63946', { rot: [25, 0, 0] });
  for (const z of [-1.2, 1.2]) for (const x of [-1.02, 1.02]) cp('Train Wheel', [x, -0.75, z], [0.5, 0.12, 0.5], '#212529', { shape: 'cylinder', rot: [0, 0, 90] });
  B.spot('TrainHall', [-14.5, L2 + 0.9, 5]); B.spot('HallStation', [-9.8, L2 + 1.3, 5]);
  B.spot('TrainMid', [-14.5, L2 + 0.9, 11.5]); B.spot('TrainRoof', [-9.5, L3 + 1, 6.6]); B.spot('RoofStation', [-7, L3 + 1.2, 4.5]);
  const sign = (txt, pos, rotY, col) => { dk('Station Sign', pos, [2.6, 0.6, 0.08], col, { rot: [0, rotY, 0] }); dk('Station Post', [pos[0], pos[1] - 0.9, pos[2]], [0.1, 1.2, 0.1], '#333', {}); };
  sign('SLEEPY DEPOT', [-16, L2 + 2.4, 8], 90, '#3a86ff'); sign('WINDMILL STOP', [-11.8, L3 + 2.4, 8.6], 0, '#f0b84a'); sign('WATER TOWER', [16, L2 + 2.4, 3], 90, '#2dc653');
  for (const [x, z] of [[16, 3], [-16, 8]]) dk('Platform Edge', [x + (x > 0 ? -0.9 : 0.9), L2 - 0.05, z], [0.25, 0.12, 4], '#ffd23f');
  for (const [x, z, r] of [[14.5, -9, 0], [6, 11.5, 90], [-14.5, -6, 0]]) dk('Track Barrier', [x, L2 + 0.6, z], [1.8, 0.5, 0.12], '#e63946', { rot: [0, r, 0], mr: { pattern: 'stripes' } });
  dk('Button Box', [-10.1, L2 + 1.1, 7.2], [0.4, 0.3, 0.4], '#495057'); dk('Red Button', [-10.1, L2 + 1.3, 7.2], [0.2, 0.1, 0.2], '#e63946', { shape: 'cylinder', mr: { style: 'glow' } }); dk('Button Cover', [-10.1, L2 + 1.45, 7.1], [0.34, 0.04, 0.34], '#caf0f8', { rot: [-50, 0, 0], mr: { opacity: 0.5 } });
  dk('Control Lever', [-11.4, L2 + 1.3, 7.2], [0.08, 0.6, 0.08], '#e63946', { rot: [0, 0, 25] });
  B.shot('Shot Train', [-24, 12, 14]); B.shot('Shot Roof', [-20, 19, 16]);
  // ---------- THE ROOF: terraces, trees, tomato plants over the hatch, stacked floors, a windmill ----------
  B.box('Roof Station', [-9.5, L3 + 0.15, 6.2], [4.4, 0.3, 4.6], '#6c757d');
  B.obj('Roof Train Control', [MR('cube', '#ffd166', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the train down', range: 2.4 }, scr(train, { to: 'hall' })], { position: [-11.2, L3 + 1, 4.3], scale: [0.6, 1.4, 0.6] });
  B.obj('Roof Hatch', [MR('cube', '#495057', { style: 'metal' }), COL(), { type: 'Interactable', prompt: 'Yank the cables', range: 2.4 }, scr(hatch)], { position: [8.5, L3 + 0.15, -6.5], scale: [1.4, 0.3, 1.4] });
  [[7, -6.5], [10, -6.5], [8.5, -8]].forEach(([x, z], i) => B.obj('Roof Plant ' + (i + 1), [MR('cylinder', '#386641'), COL()], { position: [x, L3 + 1.5, z], scale: [1.4, 3, 1.4] }));
  for (const [x, z] of [[-1, -7.5], [3, -8]]) dk('Roof Tomato', [x, L3 + 0.4, z], [0.8, 0.8, 0.8], '#386641', { shape: 'sphere' });
  B.tree([9, L3, 6], 4); B.tree([-10.5, L3, -7], 3.5); B.tree([10, L3, 1.5], 3);
  // ---------- THE TOP: wonky stacked floors in Angry Neighbour colours (teal, yellow, a red tower with a spire) ----------
  const stack = (n, pos, size, col, rot, pat) => B.box(n, pos, size, col, null, { rot, mr: { pattern: pat || 'planks', tiling: 0.5 } });
  // ---------- 🎂 THE BIRTHDAY ROOM (inside the teal floor on the roof) ----------
  B.room('Birthday Room', -6, 6, -7, 3, L3, 4.2, '#3f7f86', { w: [{ c: -2, w: 1.5, h: 2.5, b: 0 }], n: [{ c: -3, w: 1.3, h: 1.3, b: 1.2 }, { c: 3, w: 1.3, h: 1.3, b: 1.2 }] }, { noFloor: true, wallX: { mr: { pattern: 'planks', tiling: 0.5 } } });
  for (const [ax, a, b2, k, dir] of [['x', -6, 6, -7, 1], ['x', -6, 6, 3, -1], ['z', -7, 3, 6, -1]]) B.wall('Party Paper', ax, a, b2, k + dir * 0.2, L3, 4.2, 0.03, '#ffc8dd', [], { noCol: true, mr: { pattern: 'dots', tiling: 1.6 } });
  B.box('Party Table', [0, L3 + 0.75, -2], [4.4, 0.1, 2], '#ffffff'); for (const [x, z] of [[-2, -2.8], [2, -2.8], [-2, -1.2], [2, -1.2]]) B.box('Table Leg', [x, L3 + 0.37, z], [0.12, 0.74, 0.12], '#adb5bd');
  const cakePlate = pos => B.obj('Cake Plate', [MR('cylinder', '#ffffff', { opacity: 0.9 }), COL(), { type: 'PressurePlate', minSize: 0.25, who: 'objects', message: 'cake on', offMessage: 'cake off', color: '#ffffff', onColor: '#ffd23f' }], { position: pos, scale: [0.7, 0.04, 0.7] });
  [[-1.5, -2.5], [1.5, -2.5], [-1.5, -1.5], [1.5, -1.5]].forEach(([x, z]) => cakePlate([x, L3 + 0.82, z]));
  const cake = (pos) => B.obj('Cake', [MR('cylinder', '#ff8fab', { style: 'shiny' }), COL(), RB(1), { type: 'Carryable', throwForce: 6, hold: 1.2, noisy: false }], { position: pos, scale: [0.5, 0.35, 0.5] });
  cake([-1.5, L3 + 1.05, -2.5]); cake([11, 0.4, -8.2]); cake([-6, L2 + 1.25, 8.2]); cake([16.2, L2 + 0.5, -6]);
  for (const [x, z, r] of [[-3.2, -2, 90], [3.2, -2, -90], [0, -4, 0], [0, 0.2, 180]]) { B.box('Party Chair', [x, L3 + 0.45, z], [0.55, 0.9, 0.55], '#f0b84a', null, { rot: [0, r, 0] }); }
  for (const [x, z] of [[-4.8, -6], [4.8, -6], [-4.8, 2], [4.8, 2]]) { dk('Mannequin', [x, L3 + 1.1, z], [0.45, 1.5, 0.35], '#efe6da', { mr: { style: 'shiny' } }); dk('Mannequin Head', [x, L3 + 2.05, z], [0.38, 0.42, 0.38], '#efe6da', { shape: 'sphere', mr: { style: 'shiny' } }); dk('Party Hat', [x, L3 + 2.45, z], [0.3, 0.4, 0.3], '#e63946', { shape: 'cone', mr: { pattern: 'stripes' } }); }
  for (let i = 0; i < 6; i++) dk('Bunting', [-5 + i * 2, L3 + 3.9, -2], [0.5, 0.5, 0.05], ['#e63946', '#ffd23f', '#3a86ff', '#2dc653', '#ff8fab', '#9d86d6'][i], { shape: 'cone', rot: [180, 0, 0] });
  const pres = B.obj('PartyPresent', [MR('cube', '#e63946', { style: 'shiny' })], { position: [0, L3 + 3.3, -2], scale: [1.6, 1.2, 1.6] });
  B.box('Ribbon', [0, 0, 0], [1.05, 1.05, 0.15], '#ffd23f', null, { noCol: true, parent: pres }); B.box('Ribbon', [0, 0, 0], [0.15, 1.05, 1.05], '#ffd23f', null, { noCol: true, parent: pres });
  dk('Present Rope', [0, L3 + 4.0, -2], [0.04, 0.3, 0.04], '#6b4a2f');
  B.spot('PresentDown', [0, L3 + 1.5, -2]); B.spot('CrownSpot', [0, L3 + 1.1, -2]);
  item('Party_Crown', 'Party Crown', 'cone', '#ffd23f', [0, -25, -2], [0.45, 0.35, 0.45], 'got crown', '👑');
  B.obj('Party Rules', [scr(S('Birthday room', DH_PARTY))]);
  B.light('Party Light', [0, L3 + 3.2, -4.5], 'point', '#ffd6e0', 1, 10);
  for (const [x, z] of [[-4.5, 2.2], [3.5, -6.2]]) dk('Floor Party Hat', [x, L3 + 0.2, z], [0.3, 0.4, 0.3], '#3a86ff', { shape: 'cone', rot: [0, 0, 70] });
  // a party hat by the pitching machines and in the train room: hints that a cake is near
  dk('Floor Party Hat', [10.2, 0.2, -7.6], [0.3, 0.4, 0.3], '#e63946', { shape: 'cone', rot: [0, 0, 70] });
  // ---------- 🖼️ THE SECRET PHOTO ROOM stuck on the east side: break the window, glide in ----------
  for (const x of [-3, 3]) for (const r of [16, -12]) dk('Boarded Window', [x, L3 + 1.85, 3.2], [1.6, 0.2, 0.06], '#8a6338', { rot: [0, 0, r], mr: { pattern: 'planks' } });
  B.room('Photo Room', 14.3, 18.1, -7.3, -2.7, L2, 3.4, '#e9c46a', { n: [{ c: 16.2, w: 1.6, h: 1.6, b: 0.8 }] }, { floor: '#7a5230', wallX: { mr: { pattern: 'planks', tiling: 0.5 } } });
  B.obj('Photo Room Window', [MR('cube', '#9fd8ff', { opacity: 0.4 }), COL(), { type: 'Breakable', strength: 2, pieces: 10, sound: 'glassbreak', loud: 1 }], { position: [16.2, L2 + 1.6, -2.7], scale: [1.6, 1.6, 0.05] });
  dk('Photo Room Roof', [16.2, L2 + 3.9, -5], [4.6, 1.2, 5.2], '#7c4333', { shape: 'gable' });
  dk('Wooden Beam', [16.2, L2 / 2, -5], [0.35, L2, 0.35], '#6b4a2f'); dk('Wooden Beam', [13.3, L2 - 1.4, -5], [3.4, 0.3, 0.3], '#6b4a2f', { rot: [0, 0, 35] });
  B.obj('Family Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'A family photo', text: 'Mr. Grimsby, much younger, with his wife, a little girl and a little boy in a cap. Everyone is smiling. On the back: "Our best summer."', style: 'paper', prompt: 'Look' }], { position: [17.9, L2 + 1.7, -5], scale: [0.05, 0.6, 0.8] });
  B.light('Photo Room Lamp', [16.2, L2 + 2.8, -5], 'point', '#ffe1b0', 0.7, 6);
  stack('Yellow Floor', [0.5, L3 + 6.3, -2.6], [8, 4.2, 7], '#f0b84a', [0, -6, 0]);
  for (const [x, y, z, r, c] of [[-3, L3 + 2.4, 3.05, 4, '#e17055'], [3, L3 + 2.4, 3.1, 4, '#e17055'], [-1.5, L3 + 6.6, 0.95, -6, '#2d6a4f'], [2.5, L3 + 6.6, 0.85, -6, '#2d6a4f']]) {
    dk('Stacked Window', [x, y, z], [1.3, 1.3, 0.06], '#9fd8ff', { rot: [0, r, 0], mr: { opacity: 0.6 } });
    for (const dx of [-0.95, 0.95]) dk('Shutter', [x + dx * Math.cos(r * Math.PI / 180), y, z - dx * Math.sin(r * Math.PI / 180) + 0.04], [0.45, 1.3, 0.06], c, { rot: [0, r, 0], mr: { pattern: 'planks' } });
  }
  B.obj('Stack Ladder 1', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }], { position: [4.6, L3 + 2.2, 3.35], scale: [1.1, 4.4, 0.15] });
  B.obj('Stack Ladder 2', [MR('cube', '#8a5a3c', { pattern: 'planks' }), { type: 'Ladder' }], { position: [2, L3 + 6.4, 1.15], scale: [1.1, 4.4, 0.15], rotation: [0, -5, 0] });
  // the leaning front tower (like the one on his old house), a crooked chimney, a satellite dish
  B.box('Leaning Tower', [-8.5, L3 + 2.4, 5.6], [4, 4.8, 4], '#e17055', null, { rot: [0, 8, -5], mr: { pattern: 'planks', tiling: 0.5 } });
  dk('Leaning Spire', [-8.75, L3 + 6.4, 5.6], [4.4, 3.4, 4.4], '#a5281c', { shape: 'cone', rot: [0, 8, -7] }); dk('Tower Flag', [-8.6, L3 + 8.7, 5.6], [0.7, 0.4, 0.03], '#ffd23f', { rot: [0, 0, -7] });
  dk('Tower Window', [-8.4, L3 + 2.8, 7.62], [1.2, 1.3, 0.06], '#9fd8ff', { rot: [0, 8, -5], mr: { opacity: 0.6 } });
  for (const [x, z, h] of [[12.35, 6, 12.6], [-12.35, -7.5, 12.6], [7, -9.35, 8.5]]) dk('Outside Pipe', [x, h / 2, z], [0.3, h, 0.3], '#868e96', { shape: 'cylinder', mr: { style: 'metal' } });
  B.box('Crooked Chimney', [9.5, L3 + 1.6, -6.8], [1.2, 3.2, 1.2], '#a8574a', null, { rot: [0, 0, 9], mr: { pattern: 'bricks' } });
  dk('Satellite Dish', [-10.8, L3 + 0.9, -3], [1.4, 1.4, 0.25], '#dfe6e9', { shape: 'sphere', rot: [30, 40, 0] });
  // the windmill on top
  // rooms that stick out of the sides at funny angles, held up by beams and scaffolding
  dk('Stuck-On Room', [-16, L3 + 1.9, -4], [4, 3.4, 5], '#9d86d6', { rot: [0, -8, 6], mr: { pattern: 'planks', tiling: 0.5 } }); dk('Stuck-On Roof', [-16.2, L3 + 4.1, -4], [4.6, 1.2, 5.6], '#7c4333', { shape: 'gable', rot: [0, -8, 6] });
  for (const z of [-6, -2]) dk('Wooden Beam', [-14, L3 - 0.6, z], [4.4, 0.3, 0.3], '#6b4a2f', { rot: [0, 0, -35] });
  const scaf = (x0, z0, x1, z1, h) => { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) dk('Scaffold Pole', [x, h / 2, z], [0.15, h, 0.15], '#adb5bd', { mr: { style: 'metal' } }); for (let y = 2; y < h; y += 2.2) { dk('Scaffold Plank', [(x0 + x1) / 2, y, (z0 + z1) / 2], [Math.abs(x1 - x0) + 0.3, 0.1, Math.abs(z1 - z0) + 0.3], '#c79a5a', { mr: { pattern: 'planks' } }); dk('Scaffold Brace', [x1, y - 1.1, (z0 + z1) / 2], [0.08, 0.08, Math.hypot(z1 - z0, 2.2)], '#adb5bd', { rot: [Math.atan2(2.2, z1 - z0) * 57.3, 0, 0] }); } };
  scaf(14.6, 2, 17.6, 6, 12); scaf(-17.8, 3, -15.2, 7, 8.4);
  dk('Plank Bridge', [-14.2, L3 + 0.1, 0.5], [4.6, 0.12, 1.2], '#c79a5a', { rot: [0, 0, 8], mr: { pattern: 'planks' } });
  // 🌀 THE GIANT FAN on the side of the house
  dk('Fan Housing', [-12.75, 5, -4], [5.4, 0.5, 5.4], '#495057', { shape: 'cylinder', rot: [0, 0, 90], mr: { style: 'metal' } });
  const fan = B.obj('Giant Fan', [MR('cylinder', '#ced4da', { style: 'metal' }), { type: 'Spinner', speed: 220 }], { position: [-13.15, 5, -4], rotation: [0, 0, 90], scale: [0.9, 0.3, 0.9] });
  for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; B.box('Fan Blade', [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [2.2, 0.08, 0.9], '#e63946', null, { noCol: true, parent: fan, rot: [0, -i * 72, 12] }); }
  for (let i = 0; i < 6; i++) dk('Fan Grill', [-13.5, 5, -4], [0.04, 5.2 - i * 0.8, 0.04 + (5.2 - i * 0.8)], '#adb5bd', { shape: 'cylinder', rot: [0, 0, 90], mr: { opacity: 0.25, pattern: 'grid' } });
  // 🎢 THE ROLLERCOASTERS: a big wobbly loop round the whole house, and a loop-the-loop on the side
  const segBox = (n, a, b, w, h, col, up) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || 1, d = [dx / len, dy / len, dz / len];
    let u = up || [0, 1, 0]; if (Math.abs(d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) > 0.95) u = [1, 0, 0];
    const xa = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], xl = Math.hypot(...xa); xa[0] /= xl; xa[1] /= xl; xa[2] /= xl;
    const ya = [d[1] * xa[2] - d[2] * xa[1], d[2] * xa[0] - d[0] * xa[2], d[0] * xa[1] - d[1] * xa[0]];
    const m13 = d[0], ry = Math.asin(Math.max(-1, Math.min(1, m13))), rx = Math.atan2(-d[1], d[2]), rz = Math.atan2(-ya[0], xa[0]);
    dk(n, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, h, len + 0.05], col, { rot: [rx * 57.2958, ry * 57.2958, rz * 57.2958], mr: { style: 'metal' } });
    return xa;
  };
  const CO = [], N = 64;
  for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; CO.push([20 * Math.cos(t), Math.max(5.5, 11 + 5 * Math.sin(2 * t) + 3 * Math.sin(3 * t + 0.6)), 1.5 + 15.5 * Math.sin(t)]); }
  for (let i = 0; i < N; i++) {
    const a = CO[i], b = CO[(i + 1) % N];
    const xa = segBox('Coaster Rail', a, b, 0.12, 0.12, '#868e96');
    for (const s of [-1, 1]) { const o = [xa[0] * 0.55 * s, xa[1] * 0.55 * s, xa[2] * 0.55 * s]; segBox('Coaster Rail', [a[0] + o[0], a[1] + o[1], a[2] + o[2]], [b[0] + o[0], b[1] + o[1], b[2] + o[2]], 0.1, 0.1, '#f1faee'); }
    if (i % 2 === 0) dk('Coaster Tie', [a[0], a[1] - 0.08, a[2]], [1.4, 0.08, 0.25], '#6b4a2f', { rot: [0, Math.atan2(b[0] - a[0], b[2] - a[2]) * 57.2958 + 90, 0] });
    if (i % 4 === 0 && !(Math.abs(a[0]) < 3 && a[2] > 9)) dk('Coaster Support', [a[0], a[1] / 2, a[2]], [0.3, a[1], 0.3], '#adb5bd', { mr: { style: 'metal' } });
  }
  B.obj('CoasterPath', [{ type: 'Path', points: CO.map(q => [q[0], q[1] + 0.55, q[2]]), smooth: true, closed: true, show: false }]);
  for (const [k, col] of [[0, '#3a86ff'], [1, '#ffd23f'], [2, '#2dc653']]) B.obj('Coaster Car', [MR('cube', col, { style: 'shiny' }), { type: 'Mover', motion: 'path', path: 'CoasterPath', speed: 9, ease: 'linear', loop: 'loop', wait: 0, face: true }], { position: [CO[k * 2][0], CO[k * 2][1] + 0.55, CO[k * 2][2]], scale: [1.2, 0.7, 1.6] });
  // the loop-the-loop, standing on the east side
  const LP = [], M = 28, LC = [21.5, 9, -3], LR = 5;
  for (let i = 0; i <= M; i++) { const t = i / M * Math.PI * 2; LP.push([LC[0] + i / M * 1.6, LC[1] - LR * Math.cos(t), LC[2] + LR * Math.sin(t)]); }
  for (let i = 0; i < M; i++) { segBox('Loop Rail', LP[i], LP[i + 1], 0.14, 0.14, '#3a86ff', [1, 0, 0]); segBox('Loop Rail', [LP[i][0] + 1.1, LP[i][1], LP[i][2]], [LP[i + 1][0] + 1.1, LP[i + 1][1], LP[i + 1][2]], 0.14, 0.14, '#3a86ff', [1, 0, 0]); }
  for (const z of [-8.5, 2.5]) dk('Loop Leg', [22.3, 2, z], [0.3, 4, 0.3], '#adb5bd', { mr: { style: 'metal' } });
  dk('Loop Base', [22.3, 0.15, -3], [3, 0.3, 12], '#6c757d');
  // ---------- 🌬️ THE GIANT WINDMILL on a rooftop garden, like a tall rusty farm windmill ----------
  const WB = L3 + 8.4, WX = 0.5, WZ = -3.5, WT = WB + 21;
  B.box('Windmill Base', [WX, WB + 1.6, WZ], [1.8, 3.2, 1.8], '#b23a2e', null, { shape: 'cylinder', mr: { pattern: 'stripes', tiling: 0.4 } });
  dk('Windmill Pole', [WX, (WB + 3.2 + WT) / 2, WZ], [0.55, WT - WB - 3.2, 0.55], '#adb5bd', { shape: 'cylinder', mr: { style: 'metal' } });
  for (const y of [WB + 6, WB + 11]) { dk('Pole Ring', [WX, y, WZ], [0.9, 0.3, 0.9], '#6c757d', { shape: 'cylinder', mr: { style: 'metal' } }); }
  dk('Pole Ladder', [WX + 0.42, (WB + WT) / 2 + 1, WZ], [0.06, WT - WB - 4, 0.5], '#ced4da', { mr: { pattern: 'grid' } });
  dk('Windmill Platform', [WX, WB + 8, WZ], [3.2, 0.15, 3.2], '#8a6338', { shape: 'cylinder', mr: { pattern: 'planks' } });
  dk('Platform Rail', [WX, WB + 8.55, WZ], [3.2, 0.9, 3.2], '#6b4a2f', { shape: 'cylinder', mr: { opacity: 0.25, pattern: 'grid' } });
  dk('Side Platform', [WX - 2.6, WB + 13, WZ], [5, 0.15, 1.2], '#8a6338', { mr: { pattern: 'planks' } }); dk('Side Rail', [WX - 4.9, WB + 13.5, WZ], [0.08, 1, 1.2], '#6b4a2f');
  dk('Windmill Head', [WX, WT, WZ - 0.6], [1.4, 1.4, 1.8], '#7f5539', { mr: { style: 'metal' } });
  dk('Windmill Tail', [WX, WT, WZ - 3], [0.1, 1.6, 2.6], '#a0522d', { mr: { style: 'metal' } });
  const whub = B.obj('Windmill Hub', [MR('sphere', '#343a40', { style: 'metal' }), { type: 'Spinner', speed: 35 }], { position: [WX, WT, WZ + 0.5], rotation: [90, 0, 0], scale: [0.9, 0.9, 0.9] });
  for (let i = 0; i < 6; i++) { const a = i * 60 * Math.PI / 180; B.box('Windmill Blade', [Math.cos(a) * 4.2 / 0.9, 0, Math.sin(a) * 4.2 / 0.9], [5.6 / 0.9, 0.08, 2 / 0.9], i % 2 ? '#9c4a22' : '#a85a2a', null, { noCol: true, parent: whub, rot: [0, -i * 60, 14], mr: { style: 'metal' } }); }
  for (let i = 0; i < 24; i++) { const a = i * 15 * Math.PI / 180; B.box('Blade Ring', [Math.cos(a) * 7.4, 0, Math.sin(a) * 7.4], [0.05, 0.05, 2.1], '#343a40', null, { noCol: true, parent: whub, rot: [0, -i * 15, 0] }); }
  for (const [x0, z0] of [[-3.4, -6], [4.2, -6], [-3.4, 0.6]]) segBox('Wooden Brace', [x0, WB, z0], [WX + (x0 < 0 ? -0.3 : 0.3), WB + 10, WZ], 0.18, 0.18, '#8a6338');
  // rooftop garden round the windmill
  for (const [x, z, sz] of [[-2.8, -5.6, 1], [3.6, -5.5, 1.1], [-3, -1, 0.9], [3.8, 0.2, 1], [-1.2, 0.4, 0.8]]) dk('Roof Bush', [x, WB + sz * 0.5, z], [sz * 1.4, sz, sz * 1.4], '#7cb342', { shape: 'sphere' });
  for (const [x, z, w, d] of [[WX, -6.05, 8, 0.08], [WX - 3.95, -2.6, 0.08, 7], [WX + 3.95, -2.6, 0.08, 7]]) dk('Garden Fence', [x, WB + 0.5, z], [w, 1, d], '#e9c46a', { mr: { pattern: 'planks' } });
  dk('Tire Swing', [WX - 4.4, WB + 11.2, WZ], [0.9, 0.25, 0.9], '#212529', { shape: 'cylinder', rot: [80, 0, 20] }); dk('Swing Rope', [WX - 4.4, WB + 12.2, WZ], [0.04, 1.6, 0.04], '#c9a227');
  // 💨 silver ducts and smoking chimney pipes
  for (const [x, y, z, h] of [[-10.5, L3, -2, 4.5], [5.2, WB, 0.2, 3.2], [11.4, L3, 6.5, 3]]) { dk('Chimney Pipe', [x, y + h / 2, z], [0.4, h, 0.4], '#ced4da', { shape: 'cylinder', mr: { style: 'metal' } }); dk('Pipe Bend', [x + 0.25, y + h, z], [0.7, 0.4, 0.4], '#ced4da', { mr: { style: 'metal' } }); B.obj('Chimney Smoke', [{ type: 'Particles', preset: 'smoke', playOnStart: true, rate: 5 }], { position: [x + 0.5, y + h + 0.3, z] }); }
  const DU = [[4.6, WB - 1.5, -3], [7.5, WB - 1.2, -3.5], [10, WB - 2.4, -4.2], [12.6, WB - 4.5, -4.8], [14.6, L2 + 4.3, -5]];
  for (let i = 0; i < DU.length - 1; i++) segBox('Silver Duct', DU[i], DU[i + 1], 0.55, 0.55, '#ced4da');
  // the white rails zig-zag up the front of the house
  const ZZ = [[9, 0.4, 12.2], [-2, 4.6, 11.6], [-9.5, 6.6, 11.2], [-13.5, 9.4, 8]];
  for (let i = 0; i < ZZ.length - 1; i++) { const a = ZZ[i], b = ZZ[i + 1], xa = segBox('Front Track', a, b, 0.05, 0.05, '#f1faee'); for (const s2 of [-1, 1]) segBox('Front Track', [a[0] + xa[0] * 0.5 * s2, a[1] + xa[1] * 0.5 * s2, a[2] + xa[2] * 0.5 * s2], [b[0] + xa[0] * 0.5 * s2, b[1] + xa[1] * 0.5 * s2, b[2] + xa[2] * 0.5 * s2], 0.1, 0.1, '#f1faee'); const n2 = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.7); for (let k = 0; k < n2; k++) { const t = k / n2; dk('Track Tie', [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.06, a[2] + (b[2] - a[2]) * t], [1.3, 0.06, 0.2], '#6b4a2f', { rot: [0, Math.atan2(b[0] - a[0], b[2] - a[2]) * 57.2958 + 90, 0] }); } }
  for (const [x, z] of [[4, 12], [-6, 11.4]]) dk('Track Stilt', [x, 2.5, z], [0.15, 5, 0.15], '#8a6338');
  // ---------- THE LITTLE RED TOWER behind the house (glide there from the top of the stacked floors!) ----------
  B.box('Red Tower', [0, 10.5, -22], [7, 5, 7], '#9d0208', null, { mr: { pattern: 'planks', tiling: 0.6 } });
  for (const x of [-3, 3]) { dk('Hanging Beam', [x, 10.6, -14.2], [0.35, 0.35, 10.6], '#6b4a2f', { rot: [-20, 0, 0] }); dk('Hanging Chain', [x, 12, -22], [0.08, 2, 0.08], '#495057'); }
  dk('Hanging Beam', [0, 13.4, -15.4], [0.35, 0.35, 12.5], '#6b4a2f', { rot: [8, 0, 0] });
  B.box('Tower Top', [0, 13.1, -22], [7.6, 0.2, 7.6], '#6d4c41');
  B.box('Tower Hut', [0, 15, -24.3], [3.6, 3.8, 2.6], '#6d4c41', null, { mr: { pattern: 'planks' } }); dk('Hut Roof', [0, 17.4, -24.3], [4, 1.2, 3], '#3e2723', { shape: 'gable' });
  ndoor('Red Door', [0, 14.9, -22.95], 0, '#e63946', { which: 'pantry', need: 'Red Key', scene: 'Nightmare Pantry', spawn: 'PantryReturn' });
  B.spot('PantryReturn', [3, 1.5, -15]);
  B.light('Tower Lamp', [0, 16, -20], 'point', '#ff8fa3', 1, 12);
  // the nightmare doors
  ndoor('Blue Door', [-11.8, L2 + 1.8, -1.6], 90, '#3a86ff', { which: 'mart', need: '', scene: 'Nightmare Mart', spawn: 'MartReturn' });
  ndoor('Green Door', [11.8, 1.8, 6], 90, '#2dc653', { which: 'class', need: 'Green Key', scene: 'Nightmare Classroom', spawn: 'ClassReturn' });
  B.spot('MartReturn', [-10.6, L2 + 1.3, -1.6]); B.spot('ClassReturn', [10, 1.5, 6]);
  cutscene(p, 'Train Up', [
    { type: 'fade', to: 'black', seconds: 0.3 }, { type: 'camera', move: 'cut', camera: 'Shot Train', target: 'TrainCar', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.3 },
    { type: 'sound', name: 'bell' }, { type: 'move', object: 'TrainCar', to: 'TrainMid', mode: 'glide', seconds: 1.6, ease: 'smooth' },
    { type: 'camera', move: 'cut', camera: 'Shot Roof', target: 'TrainRoof', seconds: 0 }, { type: 'move', object: 'TrainCar', to: 'TrainRoof', mode: 'arc', height: 3, seconds: 1.8 },
    { type: 'move', object: 'Player', to: 'RoofStation', mode: 'teleport' }, { type: 'camera', move: 'player', seconds: 0.8 },
    { type: 'say', speaker: '', text: 'The roof! Climb the stacked floors… from the very top you could GLIDE to the little red tower behind the house.', seconds: 3.4 }
  ]);
  cutscene(p, 'Train Down', [
    { type: 'fade', to: 'black', seconds: 0.3 }, { type: 'move', object: 'TrainCar', to: 'TrainHall', mode: 'teleport' }, { type: 'move', object: 'Player', to: 'HallStation', mode: 'teleport' },
    { type: 'camera', move: 'player', seconds: 0 }, { type: 'fade', to: 'clear', seconds: 0.5 }
  ]);
  // ---------- the yellow corner turret with a diamond window ----------
  B.box('Corner Turret', [13.9, 4.2, 7.9], [3.4, 8.4, 3.4], '#e9c46a', null, { mr: { pattern: 'planks', tiling: 0.5 } });
  dk('Turret Roof', [13.9, 9.6, 7.9], [4.2, 2.4, 4.2], '#6d4c41', { shape: 'pyramid', mr: { pattern: 'tiles', tiling: 0.5 } });
  dk('Diamond Window', [13.9, 6.6, 9.62], [0.9, 0.9, 0.05], '#9fd8ff', { rot: [0, 0, 45], mr: { opacity: 0.7 } }); dk('Diamond Frame', [13.9, 6.6, 9.6], [1.15, 1.15, 0.04], '#f1faee', { rot: [0, 0, 45] });
  for (const y of [1.8, 4.8]) { dk('Turret Window', [13.9, y, 9.62], [1, 1.3, 0.05], '#9fd8ff', { mr: { opacity: 0.7 } }); dk('Turret Frame', [13.9, y, 9.6], [1.25, 1.55, 0.04], '#f1faee'); }
  for (const y of [4.2, 8.4]) dk('Turret Trim', [13.9, y, 7.9], [3.6, 0.15, 3.6], '#f1faee');
  // shingle roof skirts between the floors, like a pile of separate houses
  for (const y of [L1, L2, L3]) { dk('Shingle Skirt', [0, y + 0.15, ZF + 0.75], [25.2, 0.18, 1.6], '#6d4c41', { rot: [28, 0, 0], mr: { pattern: 'tiles', tiling: 0.6 } }); dk('Shingle Skirt', [X0 - 0.75, y + 0.15, 0], [1.6, 0.18, 18.6], '#6d4c41', { rot: [0, 0, -28], mr: { pattern: 'tiles', tiling: 0.6 } }); }
  dk('Yellow Roof', [0.5, WB + 0.9, -0.2], [8.6, 1.8, 2.6], '#6d4c41', { shape: 'gable', rot: [0, -6, 0], mr: { pattern: 'tiles', tiling: 0.5 } });
  // the red porch railing
  for (const [x, w] of [[-3, 3.4], [3, 3.4]]) B.box('Porch Rail', [x, 0.6, ZF + 1.55], [w, 0.9, 0.1], '#c1121f');
  // telephone poles, an orange car, a big red tree
  for (const x of [-36, -12, 12, 36]) { dk('Telephone Pole', [x, 5, 21.8], [0.3, 10, 0.3], '#6b4a2f', { shape: 'cylinder' }); dk('Pole Arm', [x, 9.4, 21.8], [1.6, 0.15, 0.15], '#6b4a2f'); dk('Pole Top', [x, 10.2, 21.8], [0.5, 0.6, 0.3], '#e76f51'); }
  for (const x of [-24, 0, 24]) dk('Phone Wire', [x, 9.3, 21.8], [24, 0.04, 0.04], '#222');
  B.box('Orange Car', [6.5, 0.6, 27], [2, 0.9, 4.2], '#e76f51', null, { mr: { style: 'shiny' } }); dk('Car Top', [6.5, 1.35, 27.3], [1.8, 0.65, 2.2], '#e76f51', { mr: { style: 'shiny' } });
  for (const [dx, dz] of [[0.95, 1.4], [-0.95, 1.4], [0.95, -1.4], [-0.95, -1.4]]) dk('Wheel', [6.5 + dx, 0.32, 27 + dz], [0.6, 0.2, 0.6], '#111', { shape: 'cylinder', rot: [0, 0, 90] });
  B.box('Red Tree Trunk', [20, 3.5, 14], [0.5, 7, 0.5], '#6b4a2f', null, { shape: 'cylinder' });
  for (const [dx, dy, dz, s3] of [[0, 8.2, 0, 4.6], [1.8, 9.4, 0.6, 2.4], [-1.5, 7.2, -0.8, 2.6]]) dk('Red Tree Top', [20 + dx, dy, 14 + dz], [s3, s3 * 0.8, s3], '#c1121f', { shape: 'sphere' });
  // ---------- MAPLE STREET, the way you remember it (you start here) ----------
  B.box('Dream Street', [0, 0.03, 30], [240, 0.06, 10], '#4a4c57');
  for (let x = -100; x <= 100; x += 8) dk('Street Line', [x, 0.07, 30], [3, 0.01, 0.25], '#f2f2f2');
  for (const z of [23.6, 36.4]) B.box('Dream Sidewalk', [0, 0.1, z], [240, 0.14, 3], '#c9c9c9', null, { mr: { pattern: 'tiles', tiling: 0.3 } });
  B.box('Dream Path', [0, 0.08, 16.3], [2.4, 0.08, 12.6], '#b9a98f', null, { mr: { pattern: 'tiles', tiling: 0.4 } });
  for (let x = -60; x <= 60; x += 20) { B.box('Lamp Post', [x, 2.6, 22.4], [0.15, 5.2, 0.15], '#333333'); dk('Lamp Head', [x, 5.2, 22.4], [0.5, 0.3, 0.5], '#ffe7a8', { mr: { style: 'glow' } }); }
  B.light('Street Lamp', [0, 5, 22], 'point', '#ffd9a0', 1.2, 16);
  for (const [x, z] of [[-22, 20], [18, 20], [-16, 40], [26, 40], [-40, 40], [40, 20]]) B.tree([x, 0, z], 6);
  for (let x = -14; x <= 14; x += 2) if (Math.abs(x) > 1.5) B.box('Picket Fence', [x, 0.5, 21], [1.9, 1, 0.1], '#ffffff');
  B.box('Dream Mailbox', [2.2, 0.6, 21.6], [0.15, 1.2, 0.15], '#5a3b22'); dk('Mailbox Top', [2.2, 1.35, 21.6], [0.45, 0.4, 0.7], '#2f8cff');
  for (const [x, z, c] of [[-34, 4, '#ffd6a5'], [34, 4, '#caffbf'], [-30, 50, '#e4c1f9'], [28, 50, '#fde2e4']]) { B.box('House Next Door', [x, 3, z], [12, 6, 10], c, null, { mr: { pattern: 'planks', tiling: 0.5 } }); B.box('Next Door Roof', [x, 6.8, z], [13, 1.6, 11], '#7a5a4a', null, { noCol: true }); }
  // the green front door, with shutters on every floor (each floor its own colour, like his old house)
  for (const x of [-1.05, 1.05]) dk('Door Frame', [x, 1.5, ZF + 0.22], [0.2, 3, 0.12], '#2d6a4f');
  dk('Door Frame', [0, 2.95, ZF + 0.22], [2.3, 0.2, 0.12], '#2d6a4f');
  const shutters = (hs, y0, col) => { for (const h of hs) if (h.b > 0) for (const dx of [-1, 1]) dk('Shutter', [h.c + dx * (h.w / 2 + 0.28), y0 + h.b + h.h / 2, ZF + 0.22], [0.45, h.h, 0.06], col, { mr: { pattern: 'planks' } }); };
  shutters(F0, L0, '#f1faee'); shutters(F1, L1, '#c1121f'); shutters(F2, L2, '#f1faee');
  B.box('Front Steps', [0, 0.15, ZF + 0.9], [3, 0.3, 1.6], '#8a6338');
  B.box('Porch Roof', [0, 3.4, ZF + 1.3], [4, 0.15, 2.4], '#6e3b2f', null, { noCol: true });
  B.box('Balcony', [6.5, L1 - 0.1, ZF + 1.3], [6, 0.2, 2.6], '#8a6338', null, { noCol: true, rot: [0, 0, 3], mr: { pattern: 'planks' } }); dk('Balcony Rail', [6.5, L1 + 0.5, ZF + 2.55], [6, 1, 0.08], '#f4efe6', { rot: [0, 0, 3] });
  for (const x of [3.8, 9.2]) dk('Balcony Post', [x, L1 / 2, ZF + 2.5], [0.2, L1, 0.2], '#8a6338');
  B.light('Stack Light', [10, L3 + 9, 12], 'point', '#ffd2a6', 1.1, 30); B.light('House Front Light', [0, 9, 20], 'point', '#ffe1b0', 0.9, 26);
  B.obj('Player', [PLAYER({ walkSpeed: 4.6, runSpeed: 7.5 }), { type: 'Inventory', slots: 8, show: true, dropKey: 'g', heldView: true }], { position: [4, 1.5, 32], rotation: [0, 180, 0] }).tag = 'Player';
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
global fighting = no
global hearts = 3

function bossBar()
    bar = "😠 GIANT "
    for i in range(3 - hits)
        bar = bar + "🟥"
    end
    for i in range(hits)
        bar = bar + "⬛"
    end
    bar = bar + "     YOU "
    for i in range(hearts)
        bar = bar + "💚"
    end
    BossBar.text = bar
end

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    playMusic "battle", 0.3
    playCutscene "The Giant Wakes"
end
when message "The Giant Wakes finished"
    fighting = yes
    bossBar()
    objective("He's HUGE. Jump onto the giant TOASTER: it pops you up to the green platforms!")
    showMessage "⚠️ He throws crates! Watch for the RED CIRCLE and keep moving!", 4
end

# 📦 the Giant throws crates at you: a red circle shows where it will land
every 3.2 seconds
    if fighting and hits < 3
        p = Player.position
        DropWarning.goTo (p.x, p.y - 0.95, p.z)
        say "HRRRAAH!", 1
        wait 0.5
        spawn("Falling Crate", (p.x, p.y + 11, p.z))
        wait 1.4
        DropWarning.goTo WarnAway.position
    end
end
when message "crushed"
    if fighting
        hearts = hearts - 1
        playSound "hurt"
        shake 0.5, 0.5
        if hearts <= 0
            hearts = 3
            fadeOut 0.4
            wait 0.5
            Player.goTo ArenaStart.position
            fadeIn 0.6
            showMessage "Knocked out! Back to the start. (The machines you used stay done.)", 3.5
        else
            showMessage "OUCH! A crate got you! Keep moving!", 2
        end
        bossBar()
    end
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
    bossBar()
    if hits >= 3
        fighting = no
        DropWarning.goTo WarnAway.position
        GlideRing1.goTo GlideSpot1.position
        GlideRing2.goTo GlideSpot2.position
        GlideRing3.goTo GlideSpot3.position
        showMessage "💥 He's down! Follow the glowing rings: GLIDE (hold Space) to the little house on his back!", 5
        objective("He's down on one knee! Jump off the top and GLIDE to the little house on his back!")
    else
        objective("Hit him with the machines up top (" + hits + "/3)")
    end
end
when message "in back house"
    BossBar.text = ""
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
    wait 1.2
    Gloom.glideTo find("Young" + round).position, 9
    for i in range(9)
        if token != mine or protected
            return
        end
        BossBar.text = "👻 The Gloom reaches him in " + (10 - i) + "…  stand on the GLOWING SPOT!"
        wait 1
    end
    BossBar.text = ""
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
        BossBar.text = ""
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
const GI_CRATE = `# 📦 A crate the Giant threw.
when start
    wait 4
    destroy me
end
when touch "Player"
    broadcast "crushed"
    destroy me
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
  B.room('Mart', -24, 24, -30, 30, 0.1, 14, '#2b2d42', { s: [{ c: 0, w: 4, h: 4, b: 0 }], n: [{ c: -22, w: 3, h: 3.6, b: 0 }] }, { floor: '#e9ecef', floorPattern: 'tiles', ceil: '#14141f', wallX: { mr: { pattern: 'grid', tiling: 0.2 } } });
  // giant shelves (aisles)
  const SHELF = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#e9c46a'];
  for (let i = 0; i < 5; i++) { const x = -18 + i * 9; B.box('Giant Shelf', [x, 5, 2], [2.4, 10, 34], '#6c757d', null, { mr: { style: 'metal' } }); for (let k = 0; k < 4; k++) B.box('Boxes', [x, 1.6 + k * 2.4, 2], [2.6, 1.6, 33], SHELF[(i + k) % 5], null, { noCol: true, mr: { pattern: 'stripes', tiling: 0.4 } }); }
  // the cart track (just to look at) and a cart that rolls along it
  B.box('Cart Track', [0, 0.06, -24], [44, 0.04, 1.4], '#495057', null, { noCol: true });
  B.obj('CartPath', [{ type: 'Path', points: [[-20, 0.6, -24], [20, 0.6, -24]], smooth: false, closed: false, show: false }]);
  B.obj('Rolling Cart', [MR('cube', '#adb5bd', { style: 'metal', pattern: 'grid' }), { type: 'Mover', motion: 'path', path: 'CartPath', speed: 2.4, loop: 'pingpong', wait: 1.5 }], { position: [-20, 0.6, -24], scale: [1.4, 1, 2] });
  // the 5 items (some high up: climb the crates!)
  const it = (name, color, pos, shape) => B.obj(name, [MR(shape || 'cube', color, { style: 'glow' }), { type: 'Item', name, icon: '🛍', pickup: 'interact', goes: 'inventory', desc: 'On the shopping list', sound: 'coin', leaveBehind: true }, scr(itemS)], { position: pos, scale: [0.5, 0.6, 0.4] });
  it('Glow Milk', '#caf0f8', [-13.5, 0.4, 12]); it('Sad Cereal', '#adb5bd', [-4.5, 0.4, -10]); it('Square Egg', '#fefae0', [4.5, 2.9, 16], 'cube'); it('Midnight Soup', '#3a0ca3', [13.5, 0.4, -14], 'cylinder'); it('Pickled Moon', '#ffd60a', [21, 3.4, 20], 'sphere'); B.light('Moon Glow', [21, 4.6, 20], 'point', '#ffd60a', 1, 7);
  B.box('Crate', [5.5, 0.6, 16], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('High Shelf', [4.5, 2.6, 16], [1.2, 0.2, 1.4], '#6c757d');
  B.box('Crate', [21, 0.6, 17], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('Crate', [21, 1.8, 18.4], [1.2, 1.2, 1.2], '#c79a5a', null, { mr: { pattern: 'planks' } }); B.box('Top Shelf', [21, 3.1, 19.9], [1.6, 0.2, 1.8], '#6c757d');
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
  B.ui('BossBar', '', 'top-right', { fontSize: 22 });
  B.box('White Floor', [0, -0.5, -20], [400, 1, 400], '#f8f9fa');
  B.obj('Falling Crate', [MR('cube', '#8d6e63', { pattern: 'planks' }), COL(), RB(5), scr(S('Thrown crate', GI_CRATE))], { position: [0, -40, 0], scale: [1.6, 1.6, 1.6] }).active = false;
  B.obj('DropWarning', [MR('cylinder', '#ff1744', { style: 'glow', opacity: 0.7 })], { position: [0, -30, 0], scale: [2.4, 0.05, 2.4] });
  B.spot('WarnAway', [0, -30, 0]); B.spot('ArenaStart', [0, 1.3, -18]);
  for (let i = 1; i <= 3; i++) { B.obj('GlideRing' + i, [MR('cylinder', '#ffd60a', { style: 'glow', opacity: 0.55 })], { position: [0, -35 - i, 0], scale: [3, 0.15, 3], rotation: [90, 0, 0] }); B.spot('GlideSpot' + i, [0, 17.5 - i * 1.6, -50 - i * 4]); }
  B.obj('Toaster Sign', [MR('cube', '#ffd60a', { style: 'glow' })], { position: [0, 5.4, -25.4], scale: [2.6, 0.7, 0.08] });
  // the little room you start in (its walls get torn away)
  const walls = [['Room Wall N', [0, 1.6, -3], [6, 3.2, 0.3]], ['Room Wall E', [3, 1.6, 0], [0.3, 3.2, 6]], ['Room Wall W', [-3, 1.6, 0], [0.3, 3.2, 6]], ['Room Wall S', [0, 1.6, 3], [6, 3.2, 0.3]], ['Room Roof', [0, 3.3, 0], [6.4, 0.2, 6.4]]];
  walls.forEach(([n, pos, sc], i) => { B.obj(n, [MR('cube', '#cdb4db', { pattern: 'stripes' }), COL()], { position: pos, scale: sc }); B.spot(n + ' Gone', [pos[0] * 30 + (i - 2) * 20, 60 + i * 10, pos[2] * 30 - 40]); });
  B.box('Room Window', [0, 1.8, -2.84], [1.6, 1.2, 0.05], '#9fd8ff', null, { noCol: true, mr: { opacity: 0.5 } });
  // THE GIANT, and the little house on his back
  const G = B.char('janitor', { name: 'Giant', color: GRIMSBY_COLOR, physics: false }, [0, 13.5, -70], 0);
  G.transform.scale = [12, 12, 12]; G.components.push({ type: 'Accessory', kind: 'mustache', color: '#3d2b1f' }, scr(lower, { spot: 'GiantLow', talk: true }), { type: 'Mover', motion: 'pendulum', angle: 5, axis: 'z', speed: 0.6 });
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
  B.box('White Space Floor', [W, -0.5, 0], [90, 1, 90], '#ffffff');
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
  const cache = {}, S = (n, c) => cache[n + '\u0000' + c] || (cache[n + '\u0000' + c] = script(p, n, c));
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
  buildAct1(p, S, common, true);
  p.multiplayer = { enabled: true, databaseURL: 'https://customrpg-b5289-default-rtdb.firebaseio.com', room: 'maple', gameKey: 'angry-neighbour-2', avatar: 'kid', playerName: 'Kid', chat: true, showPlayers: true, rate: 10, scenes: ['Online: Maple Street'] };
  p.game = THEME('#e63946', '#2a1a40');
  p.notes = 'Angry Neighbour 2: The Red Door. Press J in the game to jump to any act, or to the ONLINE mode (one player is Mr. Grimsby, the others are kids). 10 story scenes: Maple Street → The Basement → Locked In → Years Later → The Dream House (+ Nightmare Mart, Nightmare Pantry, Nightmare Classroom) → Dream Basement → The Giant. Jump straight to a scene with the scene list to test it. New in Fizz: AI Brain chase music, caught sounds and caught styles; abilities glide, crouchHide and shove; items that stay behind when the scene changes.';
  p.shot = { pos: [12, 4, 4], look: [0, 3, -20] };
  return p;
}

TP.list.push({ id: 'angryneighbour2', name: 'Angry Neighbour 2: The Red Door', tag: 'Full game · Stealth · 10 scenes', blurb: 'A scream across Maple Street. A red padlock. A neighbour with a secret. Break into Mr. Grimsby\'s house with stacked boxes and a fan puzzle, escape his walled yard past the Croc-o-Matic, then come back years later to a Dream House full of Nightmares… and a giant. Four acts, ten scenes, every rule a script.', build: angryNeighbour2 });
})();
