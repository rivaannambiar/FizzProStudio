/*!
 * Fizz Studio — starter projects, part 7: four bigger games, with all their rules in scripts you can read and change.
 *  - Angry Neighbour: sneak into the grumpy neighbour's house and find out what's in his basement
 *  - Demo Day: wreck a whole city with explosives, cannons and wobbly hands, for a demolition company
 *  - Clone Protocol: a 3D action-adventure in the sewers: slash, dash, wall-jump, record clones of yourself, beat the Original
 *  - Perspective: grab things and they change size depending on how far away you hold them
 * Original names, characters and levels. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates;
if (!TP || !Fizz.Kit14) return;
const Lib = () => Fizz.Library;
const project = name => ({ fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} });
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
const script = (p, name, code) => { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; };
const scr = sc => ({ type: 'Script', script: sc.id, vars: {} });
const MR = (shape, color, x) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, x || {});
const COL = x => Object.assign({ type: 'Collider', shape: 'auto' }, x || {});
const RB = (mass, x) => Object.assign({ type: 'Rigidbody', mass }, x || {});
const THEME = (accent, panel) => ({ theme: { font: 'Nunito', titleFont: 'Lilita One', accent, panel, text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '⏸ Paused', key: 'p', restart: true, settings: true, saves: false }, save: { enabled: false, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true, crawl: true, flashlight: false, buttons: '' } });
/** a little toolbox for building a scene */
function builder(s) {
  const B = {};
  B.obj = (name, comps, t, parent) => { const o = Fizz.newObject(name, comps, t || {}); if (parent) o.parent = parent.id; s.objects.push(o); return o; };
  B.box = (name, pos, size, color, extra, x) => B.obj(name, [MR((x && x.shape) || 'cube', color, x && x.mr)].concat(x && x.noCol ? [] : [COL(x && x.col)]).concat(extra || []), { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] });
  B.light = (name, pos, kind, color, brightness, range, x) => B.obj(name, [Object.assign({ type: 'Light', kind, color, brightness, range, shadows: kind === 'sun' }, x || {})], { position: pos, rotation: (x && x.rot) || [50, 35, 0] });
  B.ui = (name, text, anchor, x) => B.obj(name, [Object.assign({ type: 'UIText', text, anchor, offsetX: 24, offsetY: 24, fontSize: 24, color: '#ffffff', font: 'bubbly' }, x || {})]);
  /** a wall along X (from x1 to x2) or Z, with door and window holes: [{ c: centre, w: width, h: height, b: bottom }] */
  B.wall = (name, axis, a1, a2, k, y0, h, t, color, holes, x) => {
    const parts = []; let cur = a1; holes = (holes || []).slice().sort((p, q) => p.c - q.c);
    const piece = (from, to, yb, yt) => { if (to - from < 0.02 || yt - yb < 0.02) return; const cx = (from + to) / 2, cy = (yb + yt) / 2, len = to - from; parts.push(B.box(name, axis === 'x' ? [cx, cy, k] : [k, cy, cx], axis === 'x' ? [len, yt - yb, t] : [t, yt - yb, len], color, null, x)); };
    for (const hl of holes) { const l = hl.c - hl.w / 2, r = hl.c + hl.w / 2; piece(cur, l, y0, y0 + h); if (hl.b > 0) piece(l, r, y0, y0 + hl.b); piece(l, r, y0 + hl.b + hl.h, y0 + h); cur = r; }
    piece(cur, a2, y0, y0 + h); return parts;
  };
  B.char = (id, opts, pos, rotY) => { const list = Lib().characterObjects(id, opts); list[0].transform.position = pos; if (rotY) list[0].transform.rotation = [0, rotY, 0]; for (const o of list) s.objects.push(o); return list[0]; };
  return B;
}

/* =====================================================================
 * 1. ANGRY NEIGHBOUR
 * ===================================================================== */
const NB_STORY = `# 📜 STORY: objectives, being caught, and what the neighbour learns.
# Every line here is yours to change. Messages come from items you pick up,
# keypads, the fuse box, trigger zones and the neighbour ("Neighbour brain").

global caught = 0
global step = 1
global power = no
global lastCaught = -10
global sideUses = 0

function objective(text)
    Objective.text = "🎯 " + text
end

when start
    title "ANGRY NEIGHBOUR", 3, "What is Mr. Grimsby hiding in his basement?"
    objective("Check your mailbox (by the street, in front of your house)")
    wait 4
    showMessage "WASD move · Shift run · C crouch · E use · click throw · 4 bag slots", 5
end

when message "read mailbox"
    if step == 1
        step = 2
        objective("Get into the neighbour's house. Look around his yard…")
    end
end

when message "got crowbar"
    step = max(step, 3)
    objective("Pry the boards off his side window… or throw a box through a window!")
end

when message "inside"
    if step < 4
        step = 4
        objective("Explore quietly. Find a way upstairs. The bedroom is locked…")
        showMessage "You're in. Shhh…", 3
    end
end

when message "got bedroom key"
    objective("Unlock the bedroom on the first floor")
end

when message "got fuse"
    step = max(step, 5)
    objective("Put the fuse in the fuse box in the red garage")
end

when message "power on"
    power = yes
    step = max(step, 6)
    objective("The electric gate is open! Go up to the purple top floor")
    showMessage "⚡ BZZZT! The whole house hums. Upstairs, a gate slides open…", 4
    shake 0.2, 0.4
end

when message "got attic hook"
    step = max(step, 7)
    objective("Use the hook on the attic hatch in the ceiling (top floor)")
end

when message "ladder down"
    AtticLadder.goTo LadderSpot.position
    objective("Climb the ladder into the yellow tower!")
    showMessage "A ladder slides down from the ceiling…", 3
end

when message "got red key"
    step = 8
    objective("Take the RED KEY all the way down to the red basement door!")
    showMessage "🔑 The red key! The basement door is on the ground floor, by the stairs.", 4
end

when message "got balcony key"
    showMessage "🗝️ The balcony key! Now you can use the outside stairs as a shortcut.", 4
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
        showMessage "😠 “STAY OUT OF MY HOUSE!” He threw you back on your lawn. You keep your items.", 4
    elif caught == 3
        showMessage "He's learning… he puts bear traps where he caught you.", 4
    else
        showMessage "Caught " + caught + " times. Hide in a wardrobe or the shower (E) when he chases you!", 3
    end
end

# 🧠 he learns your favourite way in: use the side window 3 times and he puts a camera there
when message "used side window"
    sideUses = sideUses + 1
    if sideUses == 3
        SideCamera.goTo SideCamSpot.position
        showMessage "📷 Uh oh, he noticed you keep using that window. There's a camera on it now!", 4
    end
end

# 🔨 he boards up windows you smash (after a little while)
when message "window 1 broke"
    wait 25
    Board1.goTo BoardSpot1.position
    showMessage "🔨 Bang bang! He boarded up the window you broke.", 3
end
when message "window 2 broke"
    wait 25
    Board2.goTo BoardSpot2.position
    showMessage "🔨 Bang bang! Another window boarded up.", 3
end
when message "window 3 broke"
    wait 25
    Board3.goTo BoardSpot3.position
    showMessage "🔨 He boarded up the back window too!", 3
end

when message "trapped"
    showMessage "🪤 A bear trap! It's LOUD…", 2
end

when message "camera spotted you"
    showMessage "📷 A camera saw you! He's coming!", 2
end
`;
const NB_BRAIN = `# 🧠 NEIGHBOUR BRAIN: what Mr. Grimsby does, on top of his AI Brain part.
# His AI Brain (in the Inspector) has three steps: Patrol, Chase and Search.
# He hears noises (thrown boxes, broken glass, traps), sees you, and
# gets better at seeing you every time he catches you.

when start
    wear "mustache"
    wear "glasses"
    wear "cap", "#3b5b2a"
    say "Hmph. Nobody touches my lawn.", 3
end

when message "caught"
    aiState "Patrol"
    goTo NeighbourHome.position
    setComponent me, "AIBrain", "sight", component(me, "AIBrain", "sight") + 1
end

when message "camera spotted you"
    aiState "Chase"
end

when message "window 1 broke"
    say "WHAT WAS THAT?!", 2
    aiState "Search"
end
when message "window 2 broke"
    say "My window!!", 2
    aiState "Search"
end
when message "window 3 broke"
    say "Not again!", 2
    aiState "Search"
end

when message "power on"
    say "Huh? Who turned the power on?!", 3
    aiState "Search"
end

every 25 seconds
    if chance(40)
        say pick(["Where did I put my glasses…", "Darn kids.", "Did I lock the shed?", "Hmmm…", "Time to feed the… nothing. Nothing!"]), 3
    end
end
`;
const NB_SAFE = `# 🔐 The safe in the study only works when the power is on.
# Its keypad (code 0719) sends "safe code" when you type the right code.

when message "safe code"
    if power == yes
        open SafeDoor
        playSound "powerup"
        showMessage "Click! The safe swings open.", 2
    else
        showMessage "The keypad is dead. There's no power…", 3
    end
end
`;
const NB_END = `# 🏁 THE ENDING: step on the glowing rug in the basement.
when touch "Player"
    burst "confetti"
    playSound "win"
    title "HE WAS HIDING… PUPPIES!", 4, "Mr. Grimsby rescues lost puppies. He's grumpy because they chew EVERYTHING."
    wait 4.5
    win "You found the secret! Caught " + caught + " times."
end
`;
const NB_HINTS = `# 💡 HINTS: press H for a hint about what to do next.
when key pressed "h"
    if step == 1
        showMessage "Hint: your mailbox is by the street, in front of YOUR house.", 4
    elif step == 2
        showMessage "Hint: the shed out back needs a 4-number code. People throw notes in the trash…", 4
    elif step == 3
        showMessage "Hint: the boarded window is on the LEFT side of his house. Or throw a box at a window!", 4
    elif step == 4
        showMessage "Hint: kitchen cupboards (bedroom key), then the bedroom upstairs. The living room has a shortcut key.", 4
    elif step == 5
        showMessage "Hint: the red garage is on the right of the house. Go through the ground-floor side door.", 4
    elif step == 6
        showMessage "Hint: the study on the top floor has a safe. A photo in the bedroom has a date on the back…", 4
    elif step == 7
        showMessage "Hint: look up! The attic hatch is in the ceiling in the middle of the top floor.", 4
    else
        showMessage "Hint: the red basement door is on the ground floor, right next to the stairs.", 4
    end
end
`;
function angryNeighbour() {
  const p = project('Angry Neighbour');
  const s = scene(p, 'Street', { sky: 'sunset', fog: true, fogDensity: 0.008, ambient: 0.95, gravity: -18, music: 'mystery' });
  const B = builder(s), story = script(p, 'Story', NB_STORY), brain = script(p, 'Neighbour brain', NB_BRAIN), safe = script(p, 'Safe', NB_SAFE), end = script(p, 'Ending', NB_END), hints = script(p, 'Hints', NB_HINTS);
  const once = script(p, 'Trigger zone', '# Sends this zone\'s "message" var when the player walks in (change it in the Inspector).\nmessage = "inside"\nwhen touch "Player"\n    broadcast message\nend\n');
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), { type: 'Script', script: once.id, vars: { message: msg } }], { position: pos, scale: size });
  B.light('Sun', [0, 60, 0], 'sun', '#ffd2a6', 1.1, 12, { rot: [35, 40, 0] });
  B.obj('Game Rules', [scr(story), scr(hints)]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 22 });
  B.ui('Help', 'H = hint', 'bottom-left', { fontSize: 16, color: '#ffe8c2' });
  // ---------- the street ----------
  B.box('Ground', [0, -0.5, 0], [180, 1, 180], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 36 } });
  B.box('Street', [0, 0.02, 4], [180, 0.05, 10], '#4a4c57', null, { mr: { pattern: 'none' } });
  for (let x = -80; x <= 80; x += 8) B.box('Street Line', [x, 0.06, 4], [3, 0.01, 0.25], '#f2f2f2', null, { noCol: true });
  B.box('Pavement Near', [0, 0.1, 11], [180, 0.2, 4], '#c9c9c9');
  B.box('Pavement Far', [0, 0.1, -3], [180, 0.2, 4], '#c9c9c9');
  for (const x of [-30, -10, 10, 30]) { B.box('Lamp Post', [x, 2.6, -5], [0.15, 5.2, 0.15], '#333333'); B.box('Lamp Head', [x, 5.2, -5], [0.5, 0.3, 0.5], '#ffe7a8', null, { noCol: true, mr: { style: 'unlit' } }); B.light('Lamp', [x, 5, -5], 'point', '#ffd9a0', 1.5, 14); }
  for (let x = -60; x <= 60; x += 3) if (Math.abs(x) > 1) B.box('Power Line Pole', [x, 3.5, -6.2], [0.06, 0.06, 0.06], '#333', null, { noCol: true });
  // YOUR house across the street
  B.box('Your House', [0, 3, 28], [14, 6, 10], '#cfe6ff');
  B.box('Your Roof', [0, 6.8, 28], [15, 1.6, 11], '#4d5d80');
  B.box('Your Door', [0, 1.2, 22.95], [1.4, 2.4, 0.1], '#7a4a2a', null, { noCol: true });
  for (const x of [-4.5, 4.5]) B.box('Your Window', [x, 2.6, 22.95], [2, 1.4, 0.05], '#bfe6ff', null, { noCol: true });
  B.box('Your Path', [0, 0.04, 17.5], [2, 0.06, 7], '#b9a98f', null, { noCol: true });
  for (let x = -8; x <= 8; x += 2) if (Math.abs(x) > 1) B.box('Your Fence', [x, 0.5, 13.6], [1.9, 1, 0.1], '#ffffff');
  B.box('Mailbox Post', [3.2, 0.6, 14.4], [0.15, 1.2, 0.15], '#5a3b22');
  B.obj('Mailbox', [MR('cube', '#2f8cff'), COL(), { type: 'Popup', title: 'A note in your mailbox', text: 'Hi neighbour!\n\nMr. Grimsby across the street is acting SO strange. He nailed boards on his windows, he builds new floors on his house every summer, and at night he carries big boxes down to his BASEMENT.\n\nHe keeps the basement key somewhere high up. His tools are in the shed out back.\n\nBe careful… he hates visitors.\n— A worried friend', style: 'paper', prompt: 'Open mailbox', message: 'read mailbox' }], { position: [3.2, 1.35, 14.4], scale: [0.6, 0.45, 0.9] });
  B.obj('CaughtSpot', [], { position: [0, 1.5, 17] });
  const pl = B.obj('Player', [{ type: 'PlayerController', view: 'first', walkSpeed: 4.2, runSpeed: 7, jumpHeight: 1.3, canCrawl: true, crawlSpeed: 1.8, crawlKey: 'c', headBob: true }, { type: 'Inventory', slots: 4, show: true }], { position: [0, 1.5, 17], rotation: [0, 180, 0] });
  pl.tag = 'Player';
  for (const [x, z, c] of [[-36, 28, '#ffd6a5'], [36, 28, '#caffbf'], [-40, -24, '#e4c1f9'], [42, -26, '#fde2e4']]) { B.box('Other House', [x, 3, z], [12, 6, 10], c); B.box('Other Roof', [x, 6.8, z], [13, 1.6, 11], '#7a5a4a'); }
  for (const [x, z] of [[-26, -14], [-28, -44], [27, -40], [24, 24], [-24, 24], [32, -8], [-18, 36], [16, 40]]) { B.box('Tree Trunk', [x, 1.8, z], [0.8, 3.6, 0.8], '#7a5230', null, { shape: 'cylinder' }); B.box('Tree Top', [x, 5.2, z], [5, 4.6, 5], '#3c8a35', null, { shape: 'sphere', noCol: true }); }
  // ---------- the neighbour's yard ----------
  const FX = 23, FZ0 = -8, FZ1 = -54;
  for (let x = -FX; x <= FX; x += 2) if (Math.abs(x) > 2) B.box('Picket Fence', [x, 0.55, FZ0], [1.9, 1.1, 0.1], '#f4efe6');
  for (let z = FZ0; z >= FZ1; z -= 2) { B.box('Picket Fence', [-FX, 0.55, z], [0.1, 1.1, 1.9], '#f4efe6'); B.box('Picket Fence', [FX, 0.55, z], [0.1, 1.1, 1.9], '#f4efe6'); }
  for (let x = -FX; x <= FX; x += 2) B.box('Picket Fence', [x, 0.55, FZ1], [1.9, 1.1, 0.1], '#f4efe6');
  B.box('Front Path', [0, 0.04, -11], [2.2, 0.06, 6], '#b9a98f', null, { noCol: true });
  B.box('Driveway', [16, 0.04, -12], [7, 0.06, 8], '#9a9a9a', null, { noCol: true });
  B.obj('Trash Can', [MR('cylinder', '#3d6e3a'), COL(), { type: 'Popup', title: 'A crumpled note in the trash', text: 'Grocery list: milk, DOG FOOD (lots!!), chew toys, batteries.\n\nShed code: 4 0 7 2\nDON\'T FORGET IT AGAIN, GERALD.', style: 'paper', prompt: 'Look in the trash' }], { position: [-5, 0.55, -10], scale: [0.7, 1.1, 0.7] });
  B.box('Flower Bed', [-8, 0.2, -12.6], [6, 0.4, 1], '#6b4226');
  for (let i = 0; i < 6; i++) B.box('Flower', [-10.5 + i, 0.55, -12.6], [0.3, 0.3, 0.3], ['#ff5a8a', '#ffd23f', '#ffffff'][i % 3], null, { shape: 'sphere', noCol: true });
  for (let i = 0; i < 4; i++) B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 14, hold: 1.7, noisy: true }], { position: [-16 + i * 0.9, 0.4, -12], scale: [0.7, 0.7, 0.7] });
  B.obj('Garden Gnome', [MR('cone', '#ff4f5a'), COL(), RB(2), { type: 'Carryable', throwForce: 14, hold: 1.5, noisy: true }], { position: [6, 0.4, -12], scale: [0.4, 0.7, 0.4] });
  // ---------- THE HOUSE: a wonky stack of floors ----------
  // ground floor (brick), x -12..12, z -14..-32
  const X0 = -12, X1 = 12, Z0 = -14, Z1 = -32, H = 3.4, T = 0.25, IN = '#efe3cf';
  const C0 = '#d9825b', C1 = '#76b39d', C2 = '#9d86d6', C3 = '#f0b84a';
  B.box('House Floor', [-3.075, 0.1, -23], [17.85, 0.2, 18], '#a07850', null, { mr: { pattern: 'planks', tiling: 6 } });
  B.box('House Floor', [9.575, 0.1, -23], [4.85, 0.2, 18], '#a07850', null, { mr: { pattern: 'planks', tiling: 3 } });
  B.box('House Floor', [6.5, 0.1, -18.7], [1.3, 0.2, 9.4], '#a07850'); B.box('House Floor', [6.5, 0.1, -31.4], [1.3, 0.2, 1.2], '#a07850');
  for (const x of [5.75, 7.25]) B.box('Basement Stair Wall', [x, 1.3, -27.1], [0.12, 2.4, 7.4], IN);
  B.box('Basement Stair Wall', [6.5, 1.3, -30.85], [1.6, 2.4, 0.12], IN);
  B.wall('Brick Front', 'x', X0, X1, Z0, 0, H, T, C0, [{ c: 0, w: 1.4, h: 2.3, b: 0 }, { c: -7, w: 2, h: 1.2, b: 1 }, { c: 7, w: 2, h: 1.2, b: 1 }], { mr: { pattern: 'bricks', tiling: 6 } });
  B.wall('Brick Back', 'x', X0, X1, Z1, 0, H, T, C0, [{ c: 6, w: 1.6, h: 1.3, b: 0.95 }], { mr: { pattern: 'bricks', tiling: 6 } });
  B.wall('Brick Left', 'z', Z1, Z0, X0, 0, H, T, C0, [{ c: -20, w: 1.6, h: 1.4, b: 0.6 }], { mr: { pattern: 'bricks', tiling: 5 } });
  B.wall('Brick Right', 'z', Z1, Z0, X1, 0, H, T, C0, [{ c: -26, w: 1.4, h: 2.3, b: 0 }], { mr: { pattern: 'bricks', tiling: 5 } });
  B.box('Porch', [0, 0.15, -12.6], [5, 0.3, 2.6], '#8a6338');
  B.box('Porch Roof', [0, 2.9, -12.8], [5, 0.15, 2.4], '#6e3b2f');
  B.box('Front Door', [0.7, 1.15, Z0], [1.4, 2.3, 0.1], '#6b3d1f', [{ type: 'Door', kind: 'swing', locked: true, key: 'Front Door Key', lockedText: 'Locked tight. And a camera is watching the porch… try another way.', hinge: 'left' }]);
  B.obj('Porch Camera', [MR('cube', '#222222'), { type: 'SecurityCamera', range: 9, angle: 35, sweep: 50, speed: 0.6, loud: 4, message: 'camera spotted you' }], { position: [-1.6, 2.6, -13.6], scale: [0.3, 0.25, 0.4], rotation: [25, 180, 0] });
  // breakable windows (throw something at them) + boards he nails on later
  const win = (n, pos, size) => { B.obj('Window Glass ' + n, [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL(), { type: 'Breakable', strength: 5, pieces: 10, sound: 'crackle', loud: 3, message: 'window ' + n + ' broke' }], { position: pos, scale: size }); B.obj('BoardSpot' + n, [], { position: pos }); B.box('Board' + n, [pos[0], -60 - n * 3, pos[2]], [size[0] + 0.2, size[1] + 0.2, 0.12], '#8a6338', null, { mr: { pattern: 'planks' } }); };
  win(1, [-7, 1.6, Z0], [2, 1.2, 0.05]); win(2, [7, 1.6, Z0], [2, 1.2, 0.05]); win(3, [6, 1.6, Z1], [1.6, 1.3, 0.05]);
  B.obj('Window Boards', [MR('cube', '#8a6338', { pattern: 'planks' }), COL(), { type: 'ItemLock', item: 'Crowbar', prompt: 'Pry off the boards', need: 'Boarded up tight. You need something to pry them off…', message: 'boards off', remove: true, sound: 'creak', noise: 2 }], { position: [X0 - 0.13, 1.3, -20], scale: [0.1, 1.5, 1.8] });
  zone('used side window', [X0 + 0.8, 1.2, -20], [0.6, 2, 1.6]);
  B.obj('SideCamSpot', [], { position: [X0 + 0.6, 3.0, -17.5] });
  B.obj('SideCamera', [MR('cube', '#222222'), { type: 'SecurityCamera', range: 8, angle: 40, sweep: 30, speed: 0.5, loud: 4, message: 'camera spotted you' }], { position: [0, -70, 0], scale: [0.3, 0.25, 0.4], rotation: [25, 200, 0] });
  zone('inside', [0, 1.5, -23], [22, 2.5, 16]);
  // first floor (green wood), juts out 1.5 m at the front, with a balcony door on the right
  const F1 = H, Z0b = -12.5;
  B.box('Floor 1 Slab', [-1.9, F1 - 0.1, (Z0b + Z1) / 2], [20.2, 0.2, Z0b - Z1], '#a07850', null, { mr: { pattern: 'planks', tiling: 6 } });
  B.box('Floor 1 Slab', [10.1, F1 - 0.1, -17.25], [3.8, 0.2, 9.5], '#a07850');
  B.box('Floor 1 Slab', [10.1, F1 - 0.1, -30.5], [3.8, 0.2, 3], '#a07850');
  B.box('Floor 1 Slab', [11.4, F1 - 0.1, -25.5], [1.2, 0.2, 7], '#a07850');
  B.wall('Wood Front', 'x', X0, X1, Z0b, F1, H, T, C1, [{ c: -6, w: 1.8, h: 1.2, b: 1 }, { c: 0, w: 1.4, h: 1.2, b: 1 }, { c: 6, w: 1.8, h: 1.2, b: 1 }], { mr: { pattern: 'planks', tiling: 6 } });
  B.wall('Wood Back', 'x', X0, X1, Z1, F1, H, T, C1, [{ c: -5, w: 1.6, h: 1.2, b: 1 }], { mr: { pattern: 'planks', tiling: 6 } });
  B.wall('Wood Left', 'z', Z1, Z0b, X0, F1, H, T, C1, [{ c: -24, w: 1.6, h: 1.2, b: 1 }], { mr: { pattern: 'planks', tiling: 5 } });
  B.wall('Wood Right', 'z', Z1, Z0b, X1, F1, H, T, C1, [{ c: -15, w: 1.4, h: 2.3, b: 0 }], { mr: { pattern: 'planks', tiling: 5 } });
  B.box('Overhang Under', [0, F1 - 0.15, -13.25], [24, 0.1, 1.5], '#5d3a1a', null, { noCol: true });
  // balcony + outside stairs (a shortcut once you have the balcony key)
  B.box('Balcony', [15, F1 - 0.1, -15.2], [6, 0.2, 5.4], '#8a6338', null, { mr: { pattern: 'planks' } });
  B.box('Balcony Rail', [18, F1 + 0.5, -15.2], [0.1, 1, 5.4], '#f4efe6'); B.box('Balcony Rail', [15, F1 + 0.5, -17.9], [6, 1, 0.1], '#f4efe6');
  B.box('Outside Stairs', [15, F1 / 2, -8.3], [2, F1, 8.6], '#8a6338', null, { shape: 'ramp', rot: [0, 180, 0], mr: { pattern: 'planks' } });
  B.box('Stair Rail', [16.05, F1 / 2 + 0.5, -8.3], [0.08, F1, 8.6], '#f4efe6', null, { noCol: true });
  B.box('Balcony Door', [X1, F1 + 1.15, -15.7], [0.1, 2.3, 1.4], '#6b3d1f', [{ type: 'Door', kind: 'swing', locked: true, key: 'Balcony Key', lockedText: 'Locked from the inside. The key must be somewhere in the house…', hinge: 'left' }]);
  // top floor (purple), x -9..9, z -16..-30
  const F2 = H * 2, A0 = -9, A1 = 9, B0 = -16, B1 = -30;
  B.box('Roof Slab', [-10.5, F2 - 0.1, (Z0b + Z1) / 2], [3, 0.2, Z0b - Z1], '#7c4333');
  B.box('Roof Slab', [10.5, F2 - 0.1, (Z0b + Z1) / 2], [3, 0.2, Z0b - Z1], '#7c4333');
  B.box('Roof Slab', [0, F2 - 0.1, -14.25], [18, 0.2, 3.5], '#7c4333');
  B.box('Roof Slab', [0, F2 - 0.1, -31], [18, 0.2, 2], '#7c4333');
  B.box('Floor 2 Slab', [-3, F2 - 0.1, -23], [12, 0.2, 14], '#8d6b4a', null, { mr: { pattern: 'planks', tiling: 5 } });
  B.box('Floor 2 Slab', [7.1, F2 - 0.1, -23], [3.8, 0.2, 14], '#8d6b4a');
  B.box('Floor 2 Slab', [4.1, F2 - 0.1, -19.5], [2.2, 0.2, 7], '#8d6b4a');
  B.wall('Tin Front', 'x', A0, A1, B0, F2, H, T, C2, [{ c: -4, w: 1.6, h: 1.2, b: 1 }, { c: 4, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Tin Back', 'x', A0, A1, B1, F2, H, T, C2, [{ c: 0, w: 2, h: 1.2, b: 1 }]);
  B.wall('Tin Left', 'z', B1, B0, A0, F2, H, T, C2, []);
  B.wall('Tin Right', 'z', B1, B0, A1, F2, H, T, C2, [{ c: -23, w: 1.6, h: 1.2, b: 1 }]);
  // tower (yellow) on top, x -3.5..3.5, z -19..-27, with an attic hatch
  const F3 = H * 3;
  B.box('Tower Floor', [-2.25, F3 - 0.1, -23], [2.5, 0.2, 8], '#8d6b4a'); B.box('Tower Floor', [2.25, F3 - 0.1, -23], [2.5, 0.2, 8], '#8d6b4a');
  B.box('Tower Floor', [0, F3 - 0.1, -20.25], [2, 0.2, 2.5], '#8d6b4a'); B.box('Tower Floor', [0, F3 - 0.1, -25.75], [2, 0.2, 2.5], '#8d6b4a');
  B.box('Top Roof', [-6.25, F3 - 0.1, -23], [5.5, 0.2, 14], '#6e3b2f'); B.box('Top Roof', [6.25, F3 - 0.1, -23], [5.5, 0.2, 14], '#6e3b2f');
  B.box('Top Roof', [0, F3 - 0.1, -17.5], [7, 0.2, 3], '#6e3b2f'); B.box('Top Roof', [0, F3 - 0.1, -28.5], [7, 0.2, 3], '#6e3b2f');
  B.wall('Tower Front', 'x', -3.5, 3.5, -19, F3, 3, T, C3, [{ c: 0, w: 1.2, h: 1, b: 1 }]);
  B.wall('Tower Back', 'x', -3.5, 3.5, -27, F3, 3, T, C3, []);
  B.wall('Tower Left', 'z', -27, -19, -3.5, F3, 3, T, C3, [{ c: -23, w: 1, h: 1, b: 1.2 }]);
  B.wall('Tower Right', 'z', -27, -19, 3.5, F3, 3, T, C3, [{ c: -23, w: 1, h: 1, b: 1.2 }]);
  B.box('Tower Roof', [0, F3 + 3.1, -23], [7.6, 0.2, 8.6], '#7c4333');
  B.box('Tower Spire', [0, F3 + 4.6, -23], [5.5, 2.8, 5.5], '#7c4333', null, { shape: 'cone', noCol: true });
  B.box('Weather Vane', [0, F3 + 6.4, -23], [0.08, 1, 0.08], '#333', null, { noCol: true });
  B.box('Vane Arrow', [0, F3 + 6.8, -23], [1.2, 0.08, 0.08], '#333', null, { noCol: true });
  B.box('Chimney', [-9.5, F2 + 1.4, -28], [1.2, 2.8, 1.2], '#a8574a', null, { mr: { pattern: 'bricks' } });
  // ---------- stairs ----------
  B.box('Stairs Up', [9.5, F1 / 2, -25.5], [2.6, F1, 7], '#8a6338', null, { shape: 'ramp', rot: [0, 180, 0], mr: { pattern: 'planks' } });
  B.box('Stair Wall', [8.1, F1 / 2 + 0.2, -25.5], [0.15, F1, 7], IN);
  B.box('Stairs To Top', [4.1, F1 + F1 / 2, -26.5], [2.2, F1, 7], '#8a6338', null, { shape: 'ramp', rot: [0, 0, 0], mr: { pattern: 'planks' } });
  for (const x of [2.9, 5.3]) B.box('Stair Wall', [x, F1 + F1 / 2 + 0.2, -26.5], [0.15, F1, 7], IN);
  B.box('Electric Gate', [4.1, F1 + 1.2, -30.15], [2.2, 2.4, 0.15], '#ffd23f', [{ type: 'Door', kind: 'lift', openBy: 'message', message: 'power on', slide: 2.6, seconds: 1.2, sound: 'powerup', lockedText: 'An electric gate. It has no power…' }], { mr: { pattern: 'stripes', style: 'shiny' } });
  // ---------- ground floor rooms ----------
  B.wall('Kitchen Wall', 'x', X0, -1, -23, 0.2, H - 0.2, 0.15, IN, [{ c: -4, w: 1.4, h: 2.3, b: 0 }]);
  B.wall('Hall Wall', 'z', Z1, -23, -1, 0.2, H - 0.2, 0.15, IN, [{ c: -27, w: 1.3, h: 2.3, b: 0 }]);
  B.box('Kitchen Counter', [-10.9, 0.65, -27.5], [1.6, 1.1, 7], '#e7e2d8');
  B.box('Fridge', [-10.9, 1.1, -31], [1.4, 2, 1.2], '#f5f7fa');
  B.obj('Fridge Drawing', [MR('cube', '#ffffff'), { type: 'Popup', title: 'A drawing on the fridge', text: 'A crayon drawing of a man with a mustache and lots of little dogs.\n\n"TO GRUMPY GRAMPS — FROM THE PUPS" (signed with a paw print)', style: 'paper', prompt: 'Look' }], { position: [-10.15, 1.4, -31], scale: [0.05, 0.5, 0.4] });
  B.box('Kitchen Table', [-6, 0.8, -28], [2.4, 0.12, 1.6], '#9a6a3c');
  for (const x of [-7, -5]) B.box('Chair', [x, 0.5, -28], [0.6, 0.8, 0.6], '#7a4a2a');
  B.box('Dog Bowls', [-3, 0.25, -31], [1.2, 0.15, 0.5], '#ff4f5a', null, { noCol: true });
  B.obj('Cupboard', [MR('cube', '#c9a27a'), COL(), { type: 'Popup', title: 'Kitchen cupboard', text: 'Cans of dog food. A LOT of dog food… and a little key on a hook labelled "BEDROOM".', style: 'paper', prompt: 'Open cupboard' }], { position: [-11.2, 2.3, -25], scale: [1, 0.9, 1.6] });
  B.obj('Bedroom Key', [MR('cylinder', '#ffd23f', { style: 'shiny' }), { type: 'Item', name: 'Bedroom Key', pickup: 'interact', goes: 'inventory', desc: 'Opens the bedroom on the first floor', message: 'got bedroom key', sound: 'coin' }], { position: [-10.6, 1.3, -25], scale: [0.12, 0.25, 0.12], rotation: [0, 0, 90] });
  B.box('Sofa', [-6, 0.55, -15.6], [3.6, 0.9, 1.1], '#c0392b'); B.box('Sofa Back', [-6, 1.1, -15.1], [3.6, 0.9, 0.3], '#a5281c');
  B.box('TV Stand', [-6, 0.45, -21.6], [2.4, 0.7, 0.6], '#3b2a20'); B.box('TV', [-6, 1.3, -21.7], [2, 1.1, 0.12], '#111111');
  B.box('Rug', [-6, 0.22, -18.5], [4, 0.02, 3], '#8e44ad', null, { noCol: true });
  B.obj('Balcony Key', [MR('cylinder', '#4fc3f7', { style: 'shiny' }), { type: 'Item', name: 'Balcony Key', pickup: 'interact', goes: 'inventory', desc: 'Opens the balcony door (a shortcut from the outside stairs)', message: 'got balcony key', sound: 'coin' }], { position: [-5, 0.88, -21.6], scale: [0.1, 0.22, 0.1], rotation: [0, 0, 90] });
  B.obj('Wardrobe', [MR('cube', '#6d4c33'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide', heartbeat: true }], { position: [3, 1.2, -15], scale: [1.6, 2.4, 0.9] });
  B.box('Bookcase', [-1.5, 1.3, -15.2], [1.6, 2.6, 0.5], '#5d3a1a');
  B.box('BasementDoor', [6.5, 1.15, -23.3], [1.3, 2.3, 0.1], '#c0392b', [{ type: 'Door', kind: 'swing', locked: true, key: 'Red Key', lockedText: 'A big red door with a heavy lock. "KEEP OUT!" is painted on it. The red key is somewhere HIGH up…', hinge: 'left', sound: 'creak' }]);
  B.box('Basement Frame', [6.5, 2.45, -23.3], [1.6, 0.3, 0.2], '#3b2a20', null, { noCol: true });
  B.light('Hall Light', [3, 3, -20], 'point', '#ffe1b0', 1.2, 12); B.light('Kitchen Light', [-6, 3, -28], 'point', '#ffe1b0', 1.2, 10);
  // ---------- first floor rooms ----------
  B.wall('Bedroom Wall', 'x', X0, 6, -21, F1, H, 0.15, IN, [{ c: -3, w: 1.4, h: 2.3, b: 0 }]);
  B.box('Bedroom Door', [-3, F1 + 1.15, -21], [1.4, 2.3, 0.1], '#6b3d1f', [{ type: 'Door', kind: 'swing', locked: true, key: 'Bedroom Key', lockedText: 'The bedroom is locked. The key must be somewhere downstairs…', hinge: 'left', sound: 'creak' }]);
  B.box('Bed', [-9, F1 + 0.4, -16], [2.4, 0.6, 3.6], '#5b7bd5'); B.box('Pillow', [-9, F1 + 0.8, -14.6], [1.6, 0.25, 0.7], '#ffffff');
  B.box('Night Table', [-6, F1 + 0.4, -14], [0.8, 0.6, 0.6], '#7a4a2a');
  B.obj('Photo', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'An old photo', text: 'Mr. Grimsby and a lady, smiling at the beach.\n\nOn the back: "Our wedding day — 07/19. Love, Mavis"', style: 'paper', prompt: 'Look at photo' }], { position: [-6, F1 + 0.9, -14], scale: [0.5, 0.4, 0.05] });
  B.obj('Fuse', [MR('cylinder', '#ffb347', { style: 'shiny' }), { type: 'Item', name: 'Fuse', pickup: 'interact', goes: 'inventory', desc: 'A big fuse. The fuse box is in the garage.', message: 'got fuse', sound: 'coin' }], { position: [-9, F1 + 0.85, -17.5], scale: [0.15, 0.3, 0.15] });
  B.obj('Bedroom Wardrobe', [MR('cube', '#6d4c33'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [0, F1 + 1.2, -14], scale: [1.6, 2.4, 0.8] });
  B.wall('Bathroom Wall', 'z', Z1, -24, -1, F1, H, 0.15, IN, [{ c: -27, w: 1.3, h: 2.3, b: 0 }]);
  B.wall('Bathroom Front', 'x', X0, -1, -24, F1, H, 0.15, IN, []);
  B.box('Bathtub', [-10.5, F1 + 0.4, -28], [2, 0.8, 3.4], '#ffffff');
  B.obj('Shower Curtain', [MR('cube', '#7fd1ff', { opacity: 0.8 }), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the shower' }], { position: [-9.4, F1 + 1.3, -28], scale: [0.08, 2.2, 3.4] });
  B.box('Sink', [-5, F1 + 0.8, -31.4], [1, 0.3, 0.6], '#ffffff');
  B.obj('Hall Camera', [MR('cube', '#222222'), { type: 'SecurityCamera', range: 10, angle: 40, sweep: 60, speed: 0.5, loud: 4, message: 'camera spotted you' }], { position: [6, F1 + 2.9, -22], scale: [0.3, 0.25, 0.4], rotation: [20, 120, 0] });
  B.obj('Toy Note', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'A note on the wall', text: 'POWER OUT AGAIN! The puppies chewed the fuse.\nSpare fuse is in my bedroom.\nTop floor gate only works with power.\n— G.', style: 'paper', prompt: 'Read' }], { position: [4, F1 + 1.5, -31.8], scale: [0.6, 0.45, 0.05] });
  B.light('Floor 1 Light', [0, F1 + 3, -22], 'point', '#ffe1b0', 1.1, 14);
  // ---------- top floor: study with the safe, attic hatch ----------
  B.wall('Study Wall', 'z', B1, B0, -2.5, F2, H, 0.15, IN, [{ c: -18.5, w: 1.3, h: 2.3, b: 0 }]);
  B.box('Desk', [-5, F2 + 0.75, -28.8], [2.6, 0.1, 1.2], '#7a4a2a');
  B.box('Desk Lamp', [-4, F2 + 1.05, -28.8], [0.25, 0.5, 0.25], '#ffd23f', null, { noCol: true });
  B.box('Safe', [-7, F2 + 0.7, -29.4], [1.2, 1.2, 0.8], '#5f6b77', null, { mr: { style: 'shiny' } });
  B.box('SafeDoor', [-7, F2 + 0.7, -28.98], [1, 1, 0.06], '#77838f', [{ type: 'Door', kind: 'swing', openBy: 'message', message: 'never by itself', hinge: 'left', sound: 'creak' }], { mr: { style: 'shiny' } });
  B.obj('Safe Keypad', [MR('cube', '#2a2a2a'), COL(), { type: 'Keypad', code: '0719', style: 'modern', title: 'Safe code (a date…)', success: 'message', target: '', message: 'safe code', failText: 'Wrong code', prompt: 'Use keypad' }, scr(safe)], { position: [-6.2, F2 + 1.45, -29], scale: [0.3, 0.4, 0.08] });
  B.obj('Attic Hook', [MR('cube', '#c0c0c0', { style: 'shiny' }), { type: 'Item', name: 'Attic Hook', pickup: 'interact', goes: 'inventory', desc: 'A long pole with a hook. For pulling down an attic ladder!', message: 'got attic hook', sound: 'coin' }], { position: [-7, F2 + 0.55, -29.5], scale: [0.6, 0.05, 0.05] });
  B.box('Bookshelf', [-8.6, F2 + 1.4, -23], [0.6, 2.6, 3], '#5d3a1a');
  B.obj('Study Diary', [MR('cube', '#8e44ad'), COL(), { type: 'Popup', title: 'Grimsby\'s diary', text: 'Day 40: Found three more puppies by the highway. Nobody wants them.\nDay 41: The neighbour kid keeps snooping. If anyone finds out, they\'ll take the pups away!\nDay 42: Hid the basement key up in the tower. Nobody climbs up there.', style: 'paper', prompt: 'Read diary' }], { position: [-3.8, F2 + 0.85, -28.6], scale: [0.4, 0.08, 0.5] });
  B.box('Old Couch', [7, F2 + 0.5, -17.2], [3, 0.9, 1], '#6c5ce7');
  for (let i = 0; i < 3; i++) B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.7, noisy: true }], { position: [6 + i * 0.9, F2 + 0.4, -20], scale: [0.7, 0.7, 0.7] });
  B.obj('Attic Hatch', [MR('cube', '#5d3a1a'), COL(), { type: 'ItemLock', item: 'Attic Hook', prompt: 'Pull the hatch down', need: 'An attic hatch in the ceiling. Way too high… you need something long with a hook.', message: 'ladder down', consume: true, remove: true, sound: 'creak', noise: 1 }], { position: [0, F3 - 0.12, -23], scale: [2, 0.1, 3] });
  B.obj('LadderSpot', [], { position: [0, F2 + 1.9, -24.3] });
  B.obj('AtticLadder', [MR('cube', '#b07a3c', { pattern: 'stripes' }), COL(), { type: 'Ladder', speed: 3, autoGrab: true }], { position: [0, -80, 0], scale: [1, 3.8, 0.2], rotation: [-12, 0, 0] });
  B.light('Floor 2 Light', [0, F2 + 3, -21], 'point', '#e0d4ff', 1.1, 14);
  // ---------- the tower: the red key ----------
  B.box('Tower Table', [0, F3 + 0.5, -26], [1.6, 0.1, 0.8], '#7a4a2a');
  B.obj('Red Key', [MR('cylinder', '#ff4f5a', { style: 'shiny' }), { type: 'Item', name: 'Red Key', pickup: 'interact', goes: 'inventory', desc: 'Opens the basement', message: 'got red key', sound: 'coin' }], { position: [0, F3 + 0.65, -26], scale: [0.14, 0.28, 0.14], rotation: [0, 0, 90] });
  B.box('Telescope', [-2.5, F3 + 0.9, -20], [0.25, 1.4, 0.25], '#333', null, { rot: [30, 0, 0] });
  B.light('Tower Light', [0, F3 + 2.2, -23], 'point', '#ffcf6a', 1.4, 8);
  // ---------- garage (red) with the fuse box ----------
  B.box('Garage Floor', [16, 0.08, -24], [8, 0.16, 12], '#8d8d8d');
  B.wall('Garage Back', 'x', 12, 20, -30, 0, 3, T, '#c0392b', []);
  B.wall('Garage Right', 'z', -30, -18, 20, 0, 3, T, '#c0392b', []);
  B.wall('Garage Front', 'x', 12, 20, -18, 0, 3, T, '#c0392b', [{ c: 16, w: 4, h: 2.4, b: 0 }]);
  B.box('Garage Door Top', [16, 2.6, -18], [4, 0.4, 0.15], '#f4efe6');
  B.box('Garage Roof', [16, 3.1, -24], [8.4, 0.2, 12.4], '#7c4333');
  B.box('Car', [16, 0.8, -25], [2.2, 1.2, 4.2], '#2e86de', null, { mr: { style: 'shiny' } });
  B.box('Car Top', [16, 1.7, -25.3], [1.9, 0.7, 2.2], '#2e86de', null, { mr: { style: 'shiny' } });
  B.box('Tool Wall', [12.2, 1.6, -24], [0.05, 1.4, 3], '#8a6338', null, { noCol: true });
  B.obj('Fuse Box', [MR('cube', '#9aa3ad'), COL(), { type: 'ItemLock', item: 'Fuse', prompt: 'Put the fuse in', need: 'The fuse box has an empty slot. A fuse is missing…', message: 'power on', consume: true, remove: false, sound: 'powerup', noise: 1 }], { position: [19.7, 1.6, -27], scale: [0.2, 0.9, 0.7] });
  for (let i = 0; i < 3; i++) B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.7, noisy: true }], { position: [13.5 + i * 0.8, 0.5, -20.5], scale: [0.7, 0.7, 0.7] });
  // ---------- basement: ramp down, the secret ----------
  B.box('Basement Floor', [3.5, -3.4, -27.5], [12, 0.2, 8], '#5b5b5b');
  B.box('Basement Ramp', [6.5, -1.7, -27.3], [1.3, 3.4, 7], '#5d3a1a', null, { shape: 'ramp', rot: [0, 0, 0] });
  B.box('Basement Wall', [3.5, -1.7, -31.6], [12, 3.4, 0.2], '#6b6b6b'); B.box('Basement Wall', [3.5, -1.7, -23.4], [12, 3.4, 0.2], '#6b6b6b');
  B.box('Basement Wall', [-2.5, -1.7, -27.5], [0.2, 3.4, 8], '#6b6b6b'); B.box('Basement Wall', [9.5, -1.7, -27.5], [0.2, 3.4, 8], '#6b6b6b');
  B.light('Basement Light', [2, -0.6, -27.5], 'point', '#ffcf8a', 2.5, 10);
  B.box('Dog Beds', [1, -3.2, -30.6], [6, 0.2, 1.4], '#ff9ec8', null, { noCol: true });
  for (let i = 0; i < 5; i++) { const d = B.char('dog', { name: 'Puppy', color: ['#f5d6a0', '#8b5a2b', '#ffffff', '#3b3b3b', '#d9a066'][i] }, [-1.5 + i * 1.1, -3.1, -29.5], 20 * i - 40); d.components.push({ type: 'Accessory', kind: ['partyhat', 'bowtie', 'crown', 'beanie', 'flower'][i], color: ['#ff4f5a', '#2f8cff', '#ffd23f', '#3ddc84', '#ff9ec8'][i], size: 0.6 }); }
  B.obj('Ending', [MR('cylinder', '#ffd23f', { opacity: 0.6 }), COL({ isTrigger: true }), scr(end)], { position: [2, -3.25, -27], scale: [3, 0.1, 3] });
  // the house floor has a hole over the basement ramp
  // ---------- shed (back yard): keypad, crowbar ----------
  B.box('Shed Floor', [-14, 0.08, -44], [5, 0.16, 5], '#8a6338');
  B.wall('Shed Back', 'x', -16.5, -11.5, -46.5, 0, 2.6, 0.15, '#7a8f5a', []);
  B.wall('Shed Left', 'z', -46.5, -41.5, -16.5, 0, 2.6, 0.15, '#7a8f5a', []);
  B.wall('Shed Right', 'z', -46.5, -41.5, -11.5, 0, 2.6, 0.15, '#7a8f5a', []);
  B.wall('Shed Front', 'x', -16.5, -11.5, -41.5, 0, 2.6, 0.15, '#7a8f5a', [{ c: -14, w: 1.3, h: 2.1, b: 0 }]);
  B.box('Shed Roof', [-14, 2.7, -44], [5.6, 0.2, 5.6], '#4f5d3a');
  B.box('ShedDoor', [-14, 1.05, -41.5], [1.3, 2.1, 0.08], '#5b4a2a', [{ type: 'Door', kind: 'swing', locked: true, key: '', lockedText: 'A keypad lock. 4 numbers…', hinge: 'left' }]);
  B.obj('Shed Keypad', [MR('cube', '#2a2a2a'), COL(), { type: 'Keypad', code: '4072', style: 'modern', title: 'Shed lock', success: 'unlock door', target: 'ShedDoor', message: 'shed open', failText: 'Wrong code', prompt: 'Use keypad' }], { position: [-13.1, 1.3, -41.42], scale: [0.25, 0.35, 0.06] });
  B.box('Workbench', [-14, 0.6, -45.8], [3, 0.1, 1], '#7a4a2a');
  B.obj('Crowbar', [MR('cube', '#ff4f5a', { style: 'shiny' }), { type: 'Item', name: 'Crowbar', pickup: 'interact', goes: 'inventory', desc: 'Good for prying boards off windows', message: 'got crowbar', sound: 'coin' }], { position: [-14, 0.72, -45.8], scale: [1, 0.08, 0.08], rotation: [0, 30, 0] });
  // back yard: doghouse, garden, a hiding bush
  B.box('Doghouse', [12, 0.7, -42], [2, 1.4, 2], '#c0392b'); B.box('Doghouse Roof', [12, 1.6, -42], [2.3, 0.4, 2.3], '#7c4333');
  B.box('Garden Bed', [0, 0.25, -46], [10, 0.5, 2], '#6b4226');
  B.box('Swing Frame', [4, 1.5, -38], [3, 0.12, 0.12], '#7a4a2a', null, { noCol: true });
  for (const x of [2.5, 5.5]) B.box('Swing Leg', [x, 0.75, -38], [0.12, 1.5, 0.12], '#7a4a2a');
  B.obj('Big Bush', [MR('sphere', '#2f7a30'), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the bush' }], { position: [-6, 0.9, -38], scale: [2.4, 1.8, 2.4] });
  // traps he places where he catches you (copied by "Learns your moves")
  B.obj('Bear Trap', [MR('cylinder', '#7f8c8d', { style: 'shiny' }), { type: 'Trap', radius: 0.8, seconds: 2.5, loud: 3, message: 'trapped', rearm: 10 }], { position: [0, -50, 0], scale: [0.9, 0.12, 0.9] });
  // ---------- THE NEIGHBOUR ----------
  B.obj('NeighbourHome', [], { position: [-4, 0.3, -19] });
  const nb = B.char('janitor', { as: 'monster', name: 'Neighbour', color: '#5b7bd5' }, [-4, 0.4, -19], 180);
  nb.tag = 'Enemy';
  const brainC = nb.components.find(c => c.type === 'AIBrain');
  Object.assign(brainC, { start: 'Patrol', smart: true, turnSpeed: 9, sight: 13, fov: 110, hearing: 12, eyeHeight: 0.6, states: [
    { name: 'Patrol', action: 'wander', target: '', speed: 2.2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.4, anim: 'auto', text: 'HEY! GET OUT OF MY HOUSE!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: 'Who\'s there?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 9, then: 'goto', to: 'Patrol' }] }
  ] });
  nb.components.push({ type: 'LearningEnemy', copy: 'Bear Trap', most: 5, cell: 3, remember: 0.75, hint: 'He remembers where he caught you…' }, scr(brain));
  p.game = THEME('#ff7a1a', '#2a1a40');
  return p;
}

/* =====================================================================
 * 2. DEMO DAY: wreck a city
 * ===================================================================== */
const DD_BOSS = `# 🏗️ DEMO DAY: three demolition contracts. The rules are all here.
# Damage score comes from every Destructible you smash (destructionScore()).

global contract = 1
global goals = [6000, 18000, 40000]
global names = ["The Old Factory", "Main Street", "Mega Tower"]
global timeLeft = 240

when start
    title "DEMO DAY", 3, "Wrecking & Co. — no building too big!"
    showMessage "B: throw TNT  ·  N: MEGA BOMB (every 20 s)  ·  click: punch  ·  E: grab  ·  hold the cannons with E", 6
    startContract()
    wait 1.5
    resetDestructionScore
end

function startContract()
    timeLeft = 240
    bigTitle "CONTRACT " + contract, names[contract]
end

every 1 second
    timeLeft = timeLeft - 1
    if timeLeft <= 0
        lose "Out of time! The client is not happy."
    end
end

when update
    d = destructionScore()
    goal = goals[min(contract, 3)]
    if contract <= 3
        Score.text = "💥 Damage: $" + d + "  /  $" + goal
    end
    Clock.text = "⏱️ " + timeLeft + " s   ·   Contract " + min(contract, 3) + ": " + names[min(contract, 3)]
    if contract <= 3 and d >= goal
        contract = contract + 1
        playSound "win"
        burst "confetti"
        if contract > 3
            title "ALL CONTRACTS DONE!", 4, "Total damage: $" + d
            wait 4
            win "Best demolition crew in town!"
        else
            showMessage "✅ Contract done! Next job: " + names[contract], 3
            startContract()
        end
    end
end

when message "destroyed"
    if chance(25)
        comicPop pick(["NICE!", "WOW!", "CRUNCH!", "TIMBER!"])
    end
end
`;
const DD_TOOLS = `# 🧨 TOOLS: throwing TNT and the mega bomb. Change the power, or add your own!
global megaReady = yes

when key pressed "b"
    tnt = spawn("TNT", camera.position + camera.forward * 2)
    tnt.velocity = camera.forward * 18 + (0, 5, 0)
    playSound "whoosh"
end

when key pressed "n"
    if megaReady
        megaReady = no
        spot = camera.position + camera.forward * 14
        comicPop "INCOMING!", spot
        wait 1
        bigExplosion spot
        wait 20
        megaReady = yes
        showMessage "💣 Mega bomb ready!", 2
    else
        showMessage "Mega bomb is recharging…", 1
    end
end
`;
function demoDay() {
  const p = project('Demo Day');
  const s = scene(p, 'City', { sky: 'day', fog: true, fogDensity: 0.006, ambient: 1.1, gravity: -18, music: 'chase' });
  const B = builder(s), boss = script(p, 'Contracts', DD_BOSS), tools = script(p, 'Tools', DD_TOOLS);
  B.light('Sun', [0, 80, 0], 'sun', '#fff2dd', 1.3, 12, { rot: [50, 30, 0] });
  B.obj('Game Rules', [scr(boss), scr(tools)]);
  B.obj('Starter World', [{ type: 'StarterWorld' }]);
  B.ui('Score', '💥 Damage: $0', 'top-left', { fontSize: 26 }); B.ui('Clock', '⏱️', 'top-left', { offsetY: 60, fontSize: 18 });
  B.box('Ground', [0, -0.5, 0], [400, 1, 400], '#7fbf55', null, { mr: { pattern: 'grass', tiling: 50 } });
  for (const z of [-40, 0, 40]) B.box('Road', [0, 0.02, z], [300, 0.05, 10], '#4a4c57');
  for (const x of [-60, -20, 20, 60]) B.box('Road', [x, 0.03, 0], [10, 0.05, 300], '#4a4c57');
  const pl = B.obj('Player', [{ type: 'PlayerController', view: 'third', walkSpeed: 6, runSpeed: 10.5, jumpHeight: 1.5 }, { type: 'IsleCourier', title: 'Demo Day', drop: false, start: false }, { type: 'Accessory', kind: 'cap', color: '#ffd23f' }], { position: [0, 1.5, 20], rotation: [0, 180, 0], scale: [0.9, 0.8, 0.9] });
  pl.tag = 'Player';
  // a building = floors you can knock out one by one (each floor crumbles separately)
  const building = (name, x, z, w, d, floors, color, score) => { for (let f = 0; f < floors; f++) B.obj(name + ' ' + (f + 1), [MR('cube', color, { pattern: 'bricks', tiling: 2 }), COL(), { type: 'Destructible', pieces: Math.min(4, 2 + Math.floor(w / 6)), strength: 7, score: score || 400, comic: true, debrisLife: 12 }], { position: [x, f * 3.2 + 1.6, z], scale: [w, 3.1, d] }); };
  // contract 1: the old factory (east)
  building('Factory', 40, -20, 14, 10, 3, '#a8574a', 500); building('Factory Wing', 52, -22, 8, 8, 2, '#8e4b40', 450);
  B.obj('Chimney', [MR('cylinder', '#7a3b30'), COL(), { type: 'Destructible', pieces: 3, strength: 6, score: 1200 }], { position: [44, 9, -16], scale: [2, 18, 2] });
  // contract 2: main street (shops along the middle road)
  const shopC = ['#ffd6a5', '#caffbf', '#9bf6ff', '#ffadad', '#bdb2ff', '#fdffb6'];
  for (let i = 0; i < 10; i++) { const x = -50 + i * 11; building('Shop', x, 9.5, 8, 6, 1 + (i % 3), shopC[i % 6], 650); building('Shop', x, -9.5, 8, 6, 1 + ((i + 1) % 3), shopC[(i + 2) % 6], 650); }
  // contract 3: the mega tower (west)
  building('Mega Tower', -40, -60, 10, 10, 12, '#5d6d7e', 900);
  // things that go boom, things to throw
  B.obj('TNT', [MR('cube', '#d63031', { pattern: 'stripes' }), COL(), RB(3), { type: 'Boom', when: 'hit', radius: 7, power: 18, seconds: 3, respawn: 0 }], { position: [6, 0.4, 24], scale: [0.7, 0.7, 0.7] });
  for (let i = 0; i < 14; i++) B.obj('Boom Barrel', [MR('cylinder', '#e8323c', { style: 'shiny' }), COL(), RB(5), { type: 'Boom', when: 'hit', radius: 8, power: 18, seconds: 3, respawn: 0 }], { position: [-55 + i * 8.5, 0.7, (i % 2 ? 4 : -4)], scale: [0.9, 1.3, 0.9] });
  for (let i = 0; i < 3; i++) B.obj('Cannon', [MR('cylinder', '#2d3436', { style: 'shiny' }), COL(), { type: 'IsleCannon' }], { position: [-10 + i * 10, 0.6, 30], scale: [1.4, 1.2, 1.4] });
  B.obj('Giant Ball', [MR('sphere', '#6c5ce7', { style: 'shiny' }), COL(), RB(40)], { position: [-24, 2.5, 22], scale: [5, 5, 5] });
  for (let i = 0; i < 4; i++) B.obj('Car', [MR('cube', ['#e17055', '#0984e3', '#00b894', '#fdcb6e'][i], { style: 'shiny' }), COL(), RB(30), { type: 'Vehicle' }], { position: [-30 + i * 18, 0.8, 40], scale: [2.2, 1.3, 4.2] });
  // people who flop around (bystanders with wobbly bodies)
  for (let i = 0; i < 8; i++) B.char(['villager', 'kid', 'office', 'teacher'][i % 4], { as: 'wander', name: 'Bystander' }, [-45 + i * 12, 0.5, (i % 2 ? 14 : -14)]);
  for (const [x, z] of [[-80, 30], [80, 40], [70, -70], [-90, -30]]) { B.box('Tree Trunk', [x, 1.6, z], [0.7, 3.2, 0.7], '#7a5230', null, { shape: 'cylinder' }); B.box('Tree Top', [x, 4.4, z], [4, 3.6, 4], '#3c8a35', null, { shape: 'sphere', noCol: true }); }
  B.obj('Performance', [{ type: 'PerformanceBoost', drawDistance: 220, instancing: true }]);
  p.game = THEME('#ffb347', '#2d3436');
  return p;
}

/* =====================================================================
 * 3. CLONE PROTOCOL: 3D action-adventure in the sewers
 * ===================================================================== */
const CP_STORY = `# 🧬 CLONE PROTOCOL: story, areas and dying.
# You are Clone 47. Escape the sewer labs and beat The Original.
# Areas are touch triggers that call bigTitle. Benches (E) heal you and save your spot.

when start
    bigTitle "CLONE PROTOCOL", "Clone 47 is awake"
    wait 3
    showMessage "WASD move · Space jump · F (or click) slash · hold S + slash in the air to pogo", 6
end

when message "player died"
    fadeOut 0.5
    respawnAtBench
    wait 0.5
    fadeIn 0.6
    showMessage "Clone 47 reconstituted at the last bench.", 3
end

when message "unlocked"
    playSound "win"
end

when message "plates done"
    open GateB
    showMessage "The gate grinds open…", 2
end

when message "boss defeated"
    title "THE ORIGINAL FALLS", 4, "Clone 47 is free."
    wait 4
    win "You escaped the sewers!"
end
`;
const CP_PLATES = `# 🟢 Two pressure plates must be pressed at the same time.
# Record yourself standing on one (G), make a clone (H), then stand on the other.
global plateA = no
global plateB = no

when message "plate A on"
    plateA = yes
    check()
end
when message "plate A off"
    plateA = no
end
when message "plate B on"
    plateB = yes
    check()
end
when message "plate B off"
    plateB = no
end

function check()
    if plateA and plateB
        broadcast "plates done"
    end
end
`;
const CP_AREA = `# Shows the area's name when you walk in (change the words in the Inspector's script vars, or here).
global seen = []
when touch "Player"
    if not seen.has(me.name)
        seen.add(me.name)
        bigTitle me.name, "Sewer Labs"
    end
end
`;
function cloneProtocol() {
  const p = project('Clone Protocol');
  const s = scene(p, 'Sewers', { sky: 'color', skyColor: '#0d1a14', fog: true, fogDensity: 0.03, ambient: 0.55, gravity: -22, music: 'mystery' });
  const B = builder(s), story = script(p, 'Story', CP_STORY), plates = script(p, 'Plates puzzle', CP_PLATES), areaScr = script(p, 'Area names', CP_AREA);
  B.obj('Game Rules', [scr(story), scr(plates)]);
  B.ui('Help', 'G record · H clone · Q dash (once you have it)', 'bottom-left', { fontSize: 15, color: '#9bf6c8' });
  const WALL = '#3d5246', FLOOR = '#2c3a33', PIPE = '#6b7c73';
  const pl = B.char('kid', { as: 'player', name: 'Player', color: '#2a9d8f' }, [0, 1.5, 0], 90);
  Object.assign(pl.components.find(c => c.type === 'PlayerController') || {}, { view: 'third', walkSpeed: 6.5, runSpeed: 9, jumpHeight: 2.2, canCrawl: false, cameraDistance: 7 });
  pl.components.push({ type: 'Health', max: 5, start: 5, bar: false, onDeath: 'message', message: 'player died', regen: 0, sound: 'hurt' }, { type: 'MeleeAttack', damage: 34, range: 2.6, knockback: 9, pogo: true, color: '#9bf6ff' }, { type: 'Dash', needsAbility: true, speed: 22 }, { type: 'ParkourMoves', vault: true, wallRun: false, wallJump: false, ledgeGrab: true, slide: false }, { type: 'CloneRecorder', needsAbility: true, seconds: 10, max: 1 }, { type: 'Accessory', kind: 'goggles', color: '#5cf2ff' });
  pl.tag = 'Player';
  B.ui('Masks', '', 'top-left', { fontSize: 30 });
  B.obj('Mask Display', [scr(script(p, 'Masks', '# Shows your health as masks in the top-left corner.\nwhen update\n    h = health(Player)\n    m = ""\n    repeat h\n        m = m + "🛡️"\n    end\n    Masks.text = m\nend\n'))]);
  // a corridor piece: floor, two walls, ceiling, a light
  const tunnel = (x0, x1, z, w, y, light) => { const cx = (x0 + x1) / 2, len = x1 - x0; B.box('Floor', [cx, y - 0.25, z], [len, 0.5, w], FLOOR, null, { mr: { pattern: 'bricks', tiling: len / 4 } }); B.box('Wall', [cx, y + 3, z - w / 2], [len, 6, 0.4], WALL, null, { mr: { pattern: 'bricks', tiling: len / 3 } }); B.box('Wall', [cx, y + 3, z + w / 2], [len, 6, 0.4], WALL, null, { mr: { pattern: 'bricks', tiling: len / 3 } }); B.box('Ceiling', [cx, y + 6.2, z], [len, 0.4, w], '#22302a'); if (light) for (let x = x0 + 6; x < x1; x += 12) B.light('Lamp', [x, y + 5, z], 'point', '#9bf6c8', 1.4, 12); B.box('Pipe', [cx, y + 5.3, z - w / 2 + 0.5], [len, 0.5, 0.5], PIPE, null, { shape: 'cylinder', rot: [0, 0, 90], noCol: true }); };
  const area = (name, x, z, w) => B.obj(name, [COL({ isTrigger: true }), scr(areaScr)], { position: [x, 2, z], scale: [2, 4, w || 6] });
  // AREA 1: the clone pods
  tunnel(-12, 30, 0, 8, 0, true);
  for (let i = 0; i < 5; i++) { B.box('Clone Pod', [-8 + i * 3, 1.5, -3.2], [1.4, 3, 1.4], '#5cf2ff', null, { shape: 'cylinder', mr: { opacity: 0.45, style: 'shiny' } }); }
  B.obj('Lab Note', [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title: 'Lab log, day 312', text: 'Clones 1 to 46 failed. They keep waking up and running off into the pipes.\n\nThe Original says Clone 47 will be "the one". He says the clones must never reach the outside.\n\nI think he is afraid of them.', style: 'paper', prompt: 'Read' }], { position: [4, 1, 3.4], scale: [0.6, 0.5, 0.06] });
  area('Clone Hatchery', 8, 0);
  for (let i = 0; i < 3; i++) B.obj('Crawler', [MR('sphere', '#7bd389'), COL(), RB(3, { freezeRotation: [true, true, true] }), { type: 'Crawler', speed: 2.2, damage: 1, chase: 5 }, { type: 'Health', max: 60, start: 60, bar: true, onDeath: 'destroy', sound: 'hit' }], { position: [14 + i * 5, 0.7, (i - 1) * 2], scale: [1, 0.8, 1.3] });
  B.obj('Bench', [MR('cube', '#8a6338'), COL(), { type: 'Bench' }], { position: [26, 0.5, 2.8], scale: [2, 0.5, 0.8] });
  // AREA 2: pipe gallery with flyers and the dash shrine; a pit you need to dash over
  tunnel(30, 70, 0, 10, 0, true);
  for (let x = 34; x < 70; x += 6) B.box('Big Pipe', [x, 2, 4], [1.2, 4, 1.2], PIPE, null, { shape: 'cylinder' });
  for (let i = 0; i < 3; i++) B.obj('Flyer', [MR('sphere', '#c58bff'), COL(), RB(1, { freezeRotation: [true, true, true], useGravity: true }), { type: 'FlyerEnemy', speed: 4, range: 9, damage: 1 }, { type: 'Health', max: 40, start: 40, bar: true, onDeath: 'destroy' }], { position: [40 + i * 8, 3.5, -2], scale: [0.9, 0.9, 0.9] });
  area('Pipe Gallery', 32, 0);
  B.obj('Dash Shrine', [MR('sphere', '#ffd23f', { style: 'shiny' }), { type: 'AbilityPickup', ability: 'dash', title: 'SHADOW DASH', text: 'Press Q to dash, even in the air' }], { position: [52, 1.4, -3], scale: [0.7, 0.7, 0.7] });
  // the pit (no floor between 70 and 78): fall = hurt + back to bench via deathzone script
  tunnel(81, 120, 0, 10, 0, true);
  B.box('Pit Floor', [75.5, -8, 0], [11, 0.5, 10], '#1b2a22');
  B.obj('Acid', [MR('cube', '#7dff6a', { opacity: 0.7 }), COL({ isTrigger: true }), scr(script(p, 'Acid', '# Falling in the acid hurts and sends you back to the last bench.\nwhen touch "Player"\n    damage Player, 1\n    respawnAtBench\nend\n'))], { position: [75.5, -7.5, 0], scale: [11, 0.4, 10] });
  B.box('Pit Wall', [75.5, -1, -5], [11, 14, 0.4], WALL); B.box('Pit Wall', [75.5, -1, 5], [11, 14, 0.4], WALL); B.box('Pit Ceiling', [75.5, 6.2, 0], [11, 0.4, 10], '#22302a');
  area('Acid Drop', 83, 0);
  B.obj('Bench', [MR('cube', '#8a6338'), COL(), { type: 'Bench' }], { position: [84, 0.5, 3.8], scale: [2, 0.5, 0.8] });
  // AREA 3: the clone chamber: ability + two plates + gate
  B.obj('Clone Shrine', [MR('sphere', '#5cf2ff', { style: 'shiny' }), { type: 'AbilityPickup', ability: 'clone', title: 'ECHO PROTOCOL', text: 'G: record yourself  ·  H: make a clone that repeats it' }], { position: [92, 1.4, -3], scale: [0.7, 0.7, 0.7] });
  B.obj('Plate A', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', who: 'player', message: 'plate A on', offMessage: 'plate A off' }], { position: [100, 0.08, -3], scale: [2, 0.16, 2] });
  B.obj('Plate B', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', who: 'player', message: 'plate B on', offMessage: 'plate B off' }], { position: [100, 0.08, 3], scale: [2, 0.16, 2] });
  B.box('GateB', [110, 3, 0], [0.6, 6, 10], '#8a99a6', [{ type: 'Door', kind: 'lift', openBy: 'message', message: 'never by itself', slide: 6, seconds: 1.2, sound: 'creak' }], { mr: { style: 'shiny' } });
  area('Echo Chamber', 90, 0);
  // AREA 4: the wall-jump shaft (climb up between two walls)
  B.obj('Wall Jump Shrine', [MR('sphere', '#ff9d2e', { style: 'shiny' }), { type: 'AbilityPickup', ability: 'wallJump', title: 'MANTIS GRIP', text: 'Jump at a wall, then jump again to bounce off it' }], { position: [116, 1.4, 3], scale: [0.7, 0.7, 0.7] });
  B.wall('Shaft Wall', 'z', -5, 5, 121, 0, 24, 0.5, WALL, [{ c: 0, w: 3, h: 3.4, b: 0 }]);
  B.box('Shaft Wall', [125, 12, 0], [0.5, 24, 10], WALL, null, { mr: { pattern: 'bricks', tiling: 6 } });
  B.box('Shaft Back', [123, 12, -5], [4, 24, 0.4], WALL); B.box('Shaft Front', [123, 12, 5], [4, 24, 0.4], WALL);
  B.box('Shaft Floor', [123, -0.25, 0], [4, 0.5, 10], FLOOR);
  B.box('Shaft Opening', [120, 3, 0], [0.1, 0.1, 0.1], WALL, null, { noCol: true });
  for (let y = 3, i = 0; y < 23; y += 3, i++) B.box('Ledge', [i % 2 ? 124.4 : 121.6, y, 0], [0.8, 0.3, 3], '#556b5d');
  area('The Long Climb', 118, 0);
  // AREA 5: the boss arena on top
  B.box('Arena Floor', [140, 23.75, 0], [30, 0.5, 30], '#26332c', null, { mr: { pattern: 'bricks', tiling: 6 } });
  B.box('Arena Bridge', [129, 23.75, 0], [8, 0.5, 4], FLOOR);
  for (const [x, z] of [[125, -15], [155, -15], [125, 15], [155, 15]]) B.box('Arena Pillar', [x, 30, z], [2, 12, 2], WALL);
  B.light('Arena Light', [140, 34, 0], 'point', '#ff6b6b', 3, 40);
  B.obj('Bench', [MR('cube', '#8a6338'), COL(), { type: 'Bench' }], { position: [129, 24.25, 1.6], scale: [2, 0.5, 0.8] });
  area('Throne of the Original', 132, 0, 4);
  const boss = B.char('robot', { as: 'still', name: 'The Original', color: '#ff4f5a' }, [145, 24.2, 0], -90);
  boss.components.push({ type: 'Boss', title: 'THE ORIGINAL', health: 600, speed: 3.2, touchDamage: 1, range: 30, winOnDefeat: false }, { type: 'Accessory', kind: 'crown', color: '#ffd23f', size: 1.2 });
  boss.transform.scale = [1.8, 1.8, 1.8];
  p.game = THEME('#5cf2ff', '#10221a');
  return p;
}

/* =====================================================================
 * 4. PERSPECTIVE: things change size by how far away you hold them
 * ===================================================================== */
const PS_ROOMS = `# 👁️ PERSPECTIVE: each room's door opens when its pressure plate is pressed.
# Grab things with E (or click). Hold them far away and let go: they get HUGE.
# Hold them close to your face: they shrink.

when start
    title "PERSPECTIVE", 3, "Nothing is the size it seems."
    wait 3
    showMessage "E (or click) to grab and let go. Look far away, then let go…", 5
end

when message "room1"
    open Door1
    showMessage "Room 1 done! Big things press big buttons.", 3
end
when message "room2"
    open Door2
    showMessage "Room 2 done!", 2
end
when message "room3"
    open Door3
    showMessage "Room 3 done!", 2
end
when message "room4"
    open Door4
    showMessage "One more…", 2
end
when message "room5"
    title "YOU WOKE UP", 4, "…or did you?"
    playSound "win"
    burst "confetti"
    wait 4
    win "You saw it differently."
end
`;
const PS_TALK = `# Signs that talk to you when you walk in. Change the words!
when touch "Player"
    showMessage me.name, 4
    destroy
end
`;
function perspective() {
  const p = project('Perspective');
  const s = scene(p, 'Dream', { sky: 'color', skyColor: '#1d1b3a', fog: true, fogDensity: 0.012, ambient: 1.05, gravity: -18, music: 'lullaby' });
  const B = builder(s), rooms = script(p, 'Rooms', PS_ROOMS), talk = script(p, 'Talking signs', PS_TALK);
  B.light('Moon', [0, 60, 0], 'sun', '#cfd8ff', 0.9, 12, { rot: [60, 20, 0] });
  B.obj('Game Rules', [scr(rooms)]);
  const pl = B.obj('Player', [{ type: 'PlayerController', view: 'first', walkSpeed: 4.5, runSpeed: 7, jumpHeight: 1.2, canCrawl: false }, { type: 'PerspectiveGrab', key: 'e', mouse: true, range: 45, reach: 8 }], { position: [0, 1.5, 6], rotation: [0, 180, 0] });
  pl.tag = 'Player';
  const W = '#f3e9ff', FLR = '#cdb4db', PL = ['#ffadad', '#ffd6a5', '#caffbf', '#9bf6ff', '#bdb2ff'];
  // rooms in a line going -z, 16 m apart; each with a door at its far end
  const room = (i, z, len, extraH, gap) => {
    const h = 6 + (extraH || 0), zc = z - len / 2;
    if (gap) { const a = gap[0], b = gap[1]; B.box('Floor', [0, -0.25, z - a / 2], [14, 0.5, a], FLR); B.box('Floor', [0, -0.25, z - (b + len) / 2], [14, 0.5, len - b], FLR); }
    else B.box('Floor', [0, -0.25, zc], [14, 0.5, len], FLR, null, { mr: { pattern: 'none' } });
    B.box('Wall', [-7, h / 2, zc], [0.4, h, len], W); B.box('Wall', [7, h / 2, zc], [0.4, h, len], W);
    B.box('Ceiling', [0, h, zc], [14, 0.3, len], '#e6dcff');
    B.wall('End Wall', 'x', -7, 7, z - len, 0, h, 0.4, W, [{ c: 0, w: 2.4, h: 3, b: 0 }]);
    B.box('Door' + i, [0, 1.5, z - len], [2.4, 3, 0.3], PL[(i - 1) % 5], [{ type: 'Door', kind: 'lift', openBy: 'message', message: 'never by itself', slide: 3.2, seconds: 1, sound: 'powerup' }]);
    B.light('Room Light', [0, h - 0.6, zc], 'point', '#fff1e6', 1.6, 22);
    return zc;
  };
  B.box('Start Floor', [0, -0.25, 6], [14, 0.5, 8], FLR); B.box('Start Wall', [0, 3, 10], [14, 6, 0.4], W); B.box('Wall', [-7, 3, 6], [0.4, 6, 8], W); B.box('Wall', [7, 3, 6], [0.4, 6, 8], W); B.box('Ceiling', [0, 6, 6], [14, 0.3, 8], '#e6dcff');
  const grab = (name, shape, color, pos, size, mass) => B.obj(name, [MR(shape, color, { style: 'shiny' }), COL(), RB(mass || 2), { type: 'Grabbable', minScale: 0.1, maxScale: 25 }], { position: pos, scale: size });
  const plate = (msg, pos, min) => B.obj('Plate', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', minSize: min, who: 'objects', message: msg, offMessage: '' }], { position: pos, scale: [3, 0.16, 3] });
  const sign = (text, pos) => B.obj(text, [COL({ isTrigger: true }), scr(talk)], { position: pos, scale: [12, 4, 1] });
  // ROOM 1: a tiny chess piece and a big plate
  let z = 2; let zc = room(1, z, 16);
  B.box('Table', [-3, 0.5, zc + 3], [2, 1, 1.2], '#8d6e63'); grab('Chess Piece', 'cylinder', '#ffffff', [-3, 1.25, zc + 3], [0.25, 0.5, 0.25], 1);
  plate('room1', [3, 0.08, zc - 4], 2);
  sign('This plate only works for something BIG. That chess piece looks small… from here.', [0, 2, z - 1.5]);
  // ROOM 2: a wall too high to climb: grow a box into a step
  z -= 16; zc = room(2, z, 18);
  B.box('High Ledge', [0, 1.8, z - 14], [14, 3.6, 8], '#d0bdf4'); B.box('Ledge Stair Guard', [0, 3.7, z - 10], [14, 0.2, 0.1], '#d0bdf4', null, { noCol: true });
  grab('Little Cube', 'cube', PL[1], [3, 0.2, zc + 4], [0.4, 0.4, 0.4], 2);
  plate('room2', [-4, 3.68, z - 15], 0.3);
  grab('Button Weight', 'sphere', PL[3], [4, 4, z - 15], [0.5, 0.5, 0.5], 2);
  sign('Too high to jump. Maybe that little cube could be a big step?', [0, 2, z - 1.5]);
  // ROOM 3: a gap: make a bridge out of a domino
  z -= 18; zc = room(3, z, 20, 0, [6, 14]);
  B.box('Abyss', [0, -12, zc], [14, 1, 8], '#120f26');
  B.obj('Fall Reset', [COL({ isTrigger: true }), scr(script(p, 'Fall reset', '# Fell in? Back to the start of this room.\nwhen touch "Player"\n    Player.goTo Respawn3.position\nend\n'))], { position: [0, -10, zc], scale: [14, 2, 8] });
  B.obj('Respawn3', [], { position: [0, 1.5, z - 2] });
  grab('Domino', 'cube', '#2d3436', [-4, 0.3, z - 3], [0.25, 0.5, 0.1], 2);
  plate('room3', [0, 0.08, z - 18], 0.2);
  grab('Cheese', 'cylinder', '#ffd23f', [3, 0.3, z - 3], [0.4, 0.3, 0.4], 1);
  sign('A gap! Lay something long across it. Then put anything on the far plate.', [0, 2, z - 1.5]);
  // floor pieces either side of the gap (the room floor with a hole)
  // ROOM 4: a huge block blocks the doorway: shrink it by holding it close
  z -= 20; zc = room(4, z, 16);
  grab('Giant Block', 'cube', PL[4], [0, 2.5, z - 12.5], [5, 5, 5], 60);
  plate('room4', [4.5, 0.08, z - 15], 0.5);
  grab('Tiny Ball', 'sphere', PL[0], [-4, 0.2, zc + 2], [0.3, 0.3, 0.3], 1);
  sign('That block is in the way. Hold big things close to your eyes and they become small…', [0, 2, z - 1.5]);
  // ROOM 5: three objects, one giant plate; the moon
  z -= 16; zc = room(5, z, 22, 8);
  B.obj('Final Plate', [MR('cube', '#ffd23f'), COL(), { type: 'PressurePlate', minSize: 6, who: 'objects', message: 'room5', offMessage: '' }], { position: [0, 0.08, zc - 5], scale: [8, 0.16, 8] });
  B.box('Pedestal', [0, 0.6, zc + 7], [1.2, 1.2, 1.2], '#e6dcff'); grab('Moon', 'sphere', '#fdfdfd', [0, 1.75, zc + 7], [1, 1, 1], 20);
  grab('Star', 'cone', '#ffd23f', [-5, 0.4, zc + 6], [0.5, 0.6, 0.5], 1);
  sign('The last plate is enormous. Is the moon really that far away?', [0, 2, z - 1.5]);
  // floating dream decorations outside the walls
  for (let i = 0; i < 24; i++) B.box('Dream Cloud', [(i % 2 ? -1 : 1) * (14 + (i % 5) * 3), 4 + (i % 7), -i * 4], [3 + (i % 3), 1.2, 2], '#ffffff', null, { shape: 'sphere', noCol: true, mr: { opacity: 0.85 } });
  p.game = THEME('#bdb2ff', '#2b2350');
  return p;
}

TP.list.push(
  { id: 'angryneighbour', name: 'Angry Neighbour', tag: 'Stealth · Puzzle', blurb: 'Sneak into grumpy Mr. Grimsby\'s huge, wonky 4-storey house and find out what he hides in the basement. He hears noises, chases you, sets bear traps where he caught you, puts cameras on your favourite window and boards up windows you smash. Shed code, crowbar, keys, fuse, electric gate, safe, attic tower, red key. All the story is in scripts you can change.', build: angryNeighbour },
  { id: 'demoday', name: 'Demo Day', tag: 'Destruction', blurb: 'You run a demolition company. Smash the Old Factory, Main Street and the Mega Tower before time runs out: throw TNT (B), call a mega bomb (N), fire cannons, punch walls, roll a giant ball. Buildings crumble floor by floor with comic BOOMs. The contracts are all in scripts.', build: demoDay },
  { id: 'cloneprotocol', name: 'Clone Protocol', tag: '3D Action-adventure', blurb: 'Clone 47 wakes up in the sewer labs. Slash crawlers and flyers, pogo off enemies, find abilities (Shadow Dash, Echo Protocol clones, Mantis wall-jump), rest at benches, solve the two-plate clone puzzle and beat The Original. Story, areas and puzzles are scripts.', build: cloneProtocol },
  { id: 'perspective', name: 'Perspective', tag: 'Puzzle', blurb: 'Grab things and they keep their size on screen: hold them far away and let go, they become HUGE; hold them close, they shrink. Five dream rooms: grow a chess piece, build a step, bridge a gap, shrink a wall, and bring down the moon.', build: perspective }
);
})();
