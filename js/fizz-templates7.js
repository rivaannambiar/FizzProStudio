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
const NB_STORY = `# 📜 STORY: objectives, acts, and what happens when he catches you.
# Every line here is yours to change. The messages come from items you pick up,
# locks you open, trigger zones, and other scripts (Neighbour brain, Bolt, Lift…).

global step = 1
global act = 1
global caught = 0
global lastCaught = -10
global gotCrowbar = no
global boardsOff = no
global hasGold = no
global hasSilver = no
global hasHammer = no
global gotFlash = no
global valves = 0
global waterFound = no
global safeOpen = no
global workshopOpen = no
global boltAwake = no
global liftFixed = no

function objective(text)
    Objective.text = "🎯 " + text
end

function act1Goal()
    if not gotCrowbar
        objective("Explore his house. Check the GARAGE for something useful (crawl under the door!)")
    elif not boardsOff
        objective("Find the BASEMENT door (ground floor, end of the hallway) and pry off the planks")
    elif not hasGold
        objective("The basement has a GOLD lock. Something shiny is high up in the tall SHAFT…")
    elif not hasHammer and not hasSilver
        objective("Find a hammer! The hammer room needs a SILVER key. Search his BEDROOM")
    elif not hasHammer
        objective("Unlock the hammer room (hallway) with the silver key")
    else
        objective("Open the basement with the gold key and smash the brick wall!")
    end
end

function act2Goal()
    if not gotFlash
        objective("It's pitch black behind the wall. Get a FLASHLIGHT (your house, upstairs!)")
    elif valves < 3
        objective("The tunnel is flooded! Turn the 3 valves (" + valves + "/3). Valve wheels: tunnel, garage, kitchen")
    elif not waterFound
        objective("The water drained away! Climb the ladder in the pump room")
    elif not safeOpen
        objective("Find the crate with the code (3rd floor, elevator room) and open the safe")
    elif not workshopOpen
        objective("Something is POUNDING behind the boarded door on the 3rd floor… pry it open!")
    elif not boltAwake
        objective("Put the memory chip into the robot")
    elif not liftFixed
        objective("Fix the elevator with the elevator key (3rd floor)")
    else
        objective("Ride the elevator to the very top and switch on the BEACON!")
    end
end

function goal()
    if act == 2
        act2Goal()
    elif step >= 5
        act1Goal()
    end
end

when start
    title "ANGRY NEIGHBOUR", 3, "Your first day on Maple Street…"
    objective("Find your HOUSE KEY. It's somewhere in your front yard")
    wait 4
    showMessage "WASD move · Shift run · C crouch · E use · Tab bag · G drop · H hint", 6
end

when message "got house key"
    if step < 2
        step = 2
        objective("Unlock your front door and go inside")
    end
end

when message "home"
    if step == 2
        step = 3
        objective("Look around your new home… then get some rest in your BED")
    end
end

when message "rested"
    if step <= 3
        step = 4
        objective("Something strange is going on across the street. Sneak into Mr. Grimsby's house!")
    end
end

when message "at neighbour"
    if step == 4
        step = 5
        showMessage "Shhh… he walks around, and sometimes sits down to watch TV. Keep track of where he is!", 5
        goal()
    end
end

when message "got crowbar"
    gotCrowbar = yes
    showMessage "🔧 A crowbar! Good for prying off planks… here AND at home.", 4
    goal()
end
when message "basement boards off"
    boardsOff = yes
    showMessage "Behind the planks: a door with a big GOLD lock!", 4
    goal()
end
when message "got gold key"
    hasGold = yes
    goal()
end
when message "got silver key"
    hasSilver = yes
    goal()
end
when message "got hammer"
    hasHammer = yes
    goal()
end
when message "in basement"
    if act == 1
        showMessage "A brick wall… and something behind it. Hear that hum?", 4
    end
end

when message "wall broken"
    act = 2
    shake 0.4, 0.6
    title "ACT 2", 3, "What's behind the wall?"
    wait 3
    goal()
end

when message "got flashlight"
    gotFlash = yes
    setComponent Player, "PlayerController", "flashlight", "toggle"
    showMessage "🔦 Flashlight! Press F to switch it on and off.", 4
    goal()
end

when message "got wheel"
    showMessage "A valve wheel! There are 3 valves in the tunnel.", 3
end
when message "valve turned"
    valves = valves + 1
    if valves == 3
        showMessage "💧 GLUG GLUG GLUG… the water is draining!", 4
        playSound "splash"
        FloodWater.glideTo (-14, -9, -41), 4
    else
        showMessage "Valve " + valves + " of 3 turned.", 2
    end
    goal()
end
when message "water room found"
    if not waterFound
        waterFound = yes
        setComponent WaterDoor, "Door", "locked", no
        title "THE WATER ROOM", 3, "So THAT's what the bubbling was…"
        goal()
    end
end
when message "safe open"
    safeOpen = yes
    goal()
end
when message "workshop open"
    workshopOpen = yes
    goal()
end
when message "bolt awake"
    boltAwake = yes
    goal()
end
when message "elevator fixed"
    liftFixed = yes
    showMessage "⚙️ The elevator hums to life! Press the button inside to ride.", 4
    goal()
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
        showMessage "😠 “STAY OFF MY PROPERTY!” He carried you home. You still have your items.", 4
    elif caught == 3
        showMessage "He's learning… he sets bear traps where he caught you.", 4
    else
        showMessage "Caught " + caught + " times. Hide in a wardrobe (E) when he chases you!", 3
    end
end

when message "trapped"
    showMessage "🪤 A bear trap! It's LOUD…", 2
end
when message "camera spotted you"
    showMessage "📷 A camera saw you! He's coming!", 2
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
`;
const NB_BRAIN = `# 🧠 NEIGHBOUR BRAIN: Mr. Grimsby's day, on top of his AI Brain part.
# AI Brain steps: Patrol (walks his rounds), GoTV, WatchTV (sits down), Chase, Search, Calm.
# He hears noises (thrown boxes, smashed glass, traps) and sees you.

when start
    wear "mustache"
end

when message "caught"
    aiState "Patrol"
    goTo NeighbourHome.position
    setComponent me, "AIBrain", "sight", component(me, "AIBrain", "sight") + 0.5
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

when message "basement boards off"
    say "Did someone touch my basement?!", 3
    aiState "Search"
end

when message "act 2"
    say "My WALL! Who broke my wall?!", 3
    setComponent me, "AIBrain", "sight", 18
end

when message "bolt awake"
    say "What's that noise upstairs…? It can't be…", 4
end

when message "finale"
    aiState "Calm"
    goTo GrimsbyTopSpot.position
    wait 2
    say "Bolt…? BOLT! You're… working!", 4
    wait 4.5
    say "I locked you away after the storm fried your chip. I was so scared someone would take you.", 5
    wait 5.5
    say "Kid… I'm sorry I was so grumpy. Thank you. Come for cookies any time.", 5
end

when message "twist"
    say "…wait. You'll TELL everyone about Bolt, won't you?", 4
    wait 4.5
    say "Then they'll come and TAKE him. I can't let that happen. Sorry, kid.", 5
end

every 30 seconds
    if chance(40)
        say pick(["Where did I put my glasses…", "Darn kids.", "Hmmm… quiet. TOO quiet.", "Time for my show!", "Those mannequins give me the creeps too."]), 3
    end
end
`;
const NB_RGB = `# 🟥🟩🟦 MAGIC CUBES: find them, pick one in your bag (1–8 or scroll), press Q.
#   Red Cube   → a block right in front of you
#   Green Cube → a step at your feet (keep pressing Q to build stairs!)
#   Blue Cube  → a block far away (bridges!)
# Up to 20 blocks; after that the oldest one moves to the new spot.
global made = []
global madeCount = 0

function makeBlock(kind, pos)
    if madeCount < 20
        made.add(spawn(kind + " Block", pos))
    else
        b = made[(madeCount % 20) + 1]
        b.goTo pos
    end
    madeCount = madeCount + 1
    playSound "magic"
end

when key pressed "q"
    s = selectedItem()
    f = camera.forward
    if s == "Red Cube"
        makeBlock("Red", camera.position + f * 2.5)
    elif s == "Green Cube"
        makeBlock("Green", (Player.x + f.x * 1.3, Player.y - 0.45, Player.z + f.z * 1.3))
    elif s == "Blue Cube"
        makeBlock("Blue", camera.position + f * 9)
    end
end

when message "got red cube"
    showMessage "🟥 RED CUBE! Pick it in your bag and press Q: a block appears in front of you.", 5
end
when message "got green cube"
    showMessage "🟩 GREEN CUBE! Press Q to make a step at your feet. Jump on it and press Q again: stairs!", 5
end
when message "got blue cube"
    showMessage "🟦 BLUE CUBE! Press Q to make a block far away. Great for bridges.", 5
end
`;
const NB_HINTS = `# 💡 HINTS: press H for a hint about what to do next.
when key pressed "h"
    if step == 1
        showMessage "Hint: look on the little garden table in your front yard.", 4
    elif step <= 3
        showMessage "Hint: your bed is in the corner of your living room. Press E on it.", 4
    elif step == 4
        showMessage "Hint: his front door isn't locked. Sneak in while he's busy!", 4
    elif act == 1 and not gotCrowbar
        showMessage "Hint: the garage door is stuck half open. Crouch (C) to crawl under it. The crowbar hangs on the wall… mind the camera!", 5
    elif act == 1 and not hasGold
        showMessage "Hint: in the tall shaft, carry a box from the storage room (2nd floor) onto the button on the balcony. Then pull the lever at the top!", 6
    elif act == 1 and not hasSilver and not hasHammer
        showMessage "Hint: his bedroom (front right, ground floor) has a dresser with a drawer.", 4
    elif act == 1
        showMessage "Hint: the hammer room is in the hallway. The basement door is at the end of it.", 4
    elif not gotFlash
        showMessage "Hint: your own 2nd floor! Planks (crowbar) and a door (red key, hidden in your living room).", 5
    elif valves < 3
        showMessage "Hint: valve wheels are in the dark tunnel, on the garage shelf, and under the kitchen sink.", 5
    elif not safeOpen
        showMessage "Hint: the hatch ladder in the 2nd floor hallway goes up to the 3rd floor. The crate says 6-1-2.", 5
    else
        showMessage "Hint: follow the pounding… then the elevator in the elevator room goes to the very top.", 4
    end
end
`;
const NB_ZONE = `# Sends this zone's "message" once each time you walk in (change the words in the Inspector).
message = "home"
when touch "Player"
    broadcast message
end
`;
const NB_BED = `# 🛏️ Your bed: rest until the next morning.
when interact
    fadeOut 1
    playSound "magic"
    wait 1.5
    title "THE NEXT MORNING", 2.5, "…was that a scream from across the street?"
    fadeIn 1
    broadcast "rested"
end
`;
const NB_DRAWER = `# 🗄️ The dresser drawer: open it to find the silver key.
opened = no
when interact
    if opened
        showMessage "Just old socks now.", 2
    else
        opened = yes
        playSound "creak"
        DrawerFront.glideBy (0, 0, 0.45), 0.4
        SilverKey.goTo DrawerSpot.position
        showMessage "Something shiny in the drawer!", 3
    end
end
`;
const NB_SHAFT = `# 🧗 THE SHAFT PUZZLE
# 1. Put something heavy (a box!) on the button on the shaft balcony → the climbing platforms slide out.
# 2. Climb to the top and pull the lever → the gate to the key room opens.
global shaftOut = no

when message "shaft plate"
    if not shaftOut
        shaftOut = yes
        playSound "powerup"
        showMessage "⚙️ CLUNK! Platforms slide out of the walls above you!", 4
        Up1.glideTo Up1Spot.position, 1
        Up2.glideTo Up2Spot.position, 1
        Up3.glideTo Up3Spot.position, 1
    end
end
`;
const NB_LEVER = `# The lever at the top of the shaft opens the key room gate.
pulled = no
when interact
    if not pulled
        pulled = yes
        playSound "switch"
        turn 0, 0, 60
        broadcast "key gate open"
        showMessage "The gate rumbles open!", 3
    end
end
`;
const NB_LIFT = `# 🛗 THE ELEVATOR (it never worked… until now)
global liftUp = no
global riding = no

function ride()
    if not liftFixed
        showMessage "The button is dead. The control panel needs a key…", 3
        return
    end
    if riding
        return
    end
    riding = yes
    playSound "whoosh"
    if liftUp
        Lift.glideTo LiftDown.position, 5
        liftUp = no
    else
        Lift.glideTo LiftUp.position, 5
        liftUp = yes
        if Player.y < 13
            Player.goTo TopSpot.position
        end
        broadcast "at top"
    end
    riding = no
end

when interact
    ride()
end
`;
const NB_BEACON = `# 🔆 THE BEACON at the very top. Light it once Bolt is awake for the ending!
done = no
when interact
    if done
        return
    end
    if not boltAwake
        showMessage "A big old lamp, pointing at the sky. A sticker on it says: BOLT'S STAR LAMP.", 4
        return
    end
    done = yes
    playSound "powerup"
    burst "sparkle"
    Bolt.goTo BoltTopSpot.position
    broadcast "finale"
    title "THE STAR LAMP SHINES", 3, ""
    wait 15
    burst "confetti"
    playSound "win"
    title "THE END…?", 4, "Mr. Grimsby, Bolt, and their new friend: you."
    wait 5
    broadcast "twist"
    wait 10
    fadeOut 1.5
    wait 2
    # the story goes on in the next scene (Project panel › Scenes)
    loadScene "Chapter 3: Locked In"
end
`;
const NB_BOLT = `# 🤖 BOLT: Mr. Grimsby's robot. Asleep until he gets his memory chip back.
when start
    animate "sit"
end

when message "workshop open"
    animate "sit"
    say "…bzzt… mem…ory… chip… …bzzt…", 4
end

when message "bolt awake"
    playSound "powerup"
    burst "sparks"
    animate "celebrate"
    wait 1
    say "SYSTEMS ONLINE! Hello, friend! I am BOLT!", 4
    wait 4.5
    say "Grandpa Grimsby built me. A storm fried my chip, so he hid me up here.", 5
    wait 5.5
    say "The mannequins are my old practice bodies. That whispering? Their radios still pick up my dreams!", 5
    wait 5.5
    say "Please: ride the elevator to the top and light my STAR LAMP. Then Grandpa will know I'm fixed!", 6
    for m in findAll("Mannequin")
        m.animate "wave"
    end
end

when message "finale"
    animate "dance"
    wait 4
    say "GRANDPA!!", 3
end
`;
const NB_NEAR = `# Plays a sound and a line of text while you're near (whispers, water, pounding…).
# Change "snd", "words" and "gap" (seconds) in the Inspector.
snd = "ghost"
words = "*whisper… whisper…*"
gap = 4
stopOn = ""
near = no
stopped = no
t = 99
when touch "Player"
    near = yes
end
when leave "Player"
    near = no
end
when message "bolt awake"
    if stopOn == "bolt awake"
        stopped = yes
    end
end
when message "water room found"
    if stopOn == "water room found"
        stopped = yes
    end
end
when message "workshop open"
    if stopOn == "workshop open"
        stopped = yes
    end
end
when update
    t = t + dt
    if near and not stopped and t > gap
        t = 0
        playSound snd, 0.5
        showMessage words, 2
    end
end
`;
const NB_TRAP = `# ☠️ THE TRAP HALLWAY: walk to the end and the floor drops away!
when touch "Player"
    playSound "scream"
    shake 0.3, 0.4
    showMessage "The floor gives way!", 2
    fadeOut 0.5
    Player.goTo CaughtSpot.position
    wait 0.6
    fadeIn 0.8
    showMessage "You landed in a bush outside. Better not try THAT hallway again…", 4
end
`;
const NB_DARK = `# 🌑 Too dark to go on without a flashlight.
when touch "Player"
    if not gotFlash
        Player.goTo BasementSpot.position
        showMessage "It's PITCH BLACK in there! You need a flashlight… maybe at your house, upstairs?", 4
    end
end
`;
const NB_BOOK = `# 📖 CHAPTER BOOK: jump straight to any chapter (handy for testing your changes!).
# Every chapter is its own scene. See them in the Project panel › Scenes.
when interact
    c = choose("Jump to a chapter?", ["Stay here", "Chapter 3: Locked In", "Chapter 4: Grown Up", "Chapter 5: The Dream House", "Chapter 6: The Giant"])
    if c != "Stay here" and c != nothing
        fadeOut 0.6
        loadScene c
    end
end
`;
const NB_SAFE = `# 🔐 The safe with the code from the strange crate (6-1-2).
when message "safe612"
    open SafeDoor
    playSound "unlock"
    MemoryChip.goTo ChipSpot.position
    ElevatorKey.goTo LiftKeySpot.position
    showMessage "Inside: a glowing MEMORY CHIP and an ELEVATOR KEY!", 4
    broadcast "safe open"
end
`;
function angryNeighbour() {
  const p = project('Angry Neighbour');
  const s = scene(p, 'Maple Street', { sky: 'sunset', fog: true, fogDensity: 0.007, ambient: 0.85, gravity: -18, music: 'mystery' });
  const B = builder(s), S = (n, c) => script(p, n, c);
  const story = S('Story', NB_STORY), brain = S('Neighbour brain', NB_BRAIN), rgb = S('Magic cubes', NB_RGB), hints = S('Hints', NB_HINTS);
  const zoneS = S('Trigger zone', NB_ZONE), bedS = S('Bed', NB_BED), drawerS = S('Drawer', NB_DRAWER), shaftS = S('Shaft puzzle', NB_SHAFT), leverS = S('Lever', NB_LEVER);
  const liftS = S('Elevator', NB_LIFT), beaconS = S('Beacon', NB_BEACON), boltS = S('Bolt', NB_BOLT), nearS = S('Sound zone', NB_NEAR), trapS = S('Trap hallway', NB_TRAP), darkS = S('Dark tunnel', NB_DARK), safeS = S('Safe', NB_SAFE), bookS = S('Chapter book', NB_BOOK);
  const zone = (msg, pos, size) => B.obj('Zone: ' + msg, [COL({ isTrigger: true }), { type: 'Script', script: zoneS.id, vars: { message: msg } }], { position: pos, scale: size });
  const nearZone = (name, pos, size, vars) => B.obj(name, [COL({ isTrigger: true }), { type: 'Script', script: nearS.id, vars }], { position: pos, scale: size });
  const item = (name, shape, color, pos, size, msg, desc, rot) => B.obj(name, [MR(shape, color, { style: 'shiny' }), { type: 'Item', name: name.replace(/([a-z])([A-Z])/g, '$1 $2'), pickup: 'interact', goes: 'inventory', desc: desc || '', message: msg || '', sound: 'coin' }], { position: pos, scale: size, rotation: rot || [0, 0, 0] });
  const key = (name, color, pos, msg, desc) => item(name, 'cylinder', color, pos, [0.13, 0.28, 0.13], msg, desc, [0, 0, 90]);
  // doors: width along their own left-right (side-wall doors are turned 90°), and they always swing away from you
  const door = (name, pos, size, comp, x) => B.box(name, pos, size, (x && x.color) || '#6b3d1f', [Object.assign({ type: 'Door', kind: 'swing', hinge: 'left', away: true, sound: 'creak' }, comp)], x);
  const sideDoor = (name, pos, w, comp, x) => door(name, pos, [w, 2.4, 0.1], comp, Object.assign({ rot: [0, 90, 0] }, x || {}));
  const box = (pos, sz) => B.obj('Box', [MR('cube', '#c79a5a', { pattern: 'planks' }), COL(), RB(4), { type: 'Carryable', throwForce: 13, hold: 1.6, noisy: true }], { position: pos, scale: [sz || 0.9, sz || 0.9, sz || 0.9] });
  const note = (name, title, text, pos, size, rot) => B.obj(name, [MR('cube', '#ffe8c2'), COL(), { type: 'Popup', title, text, style: 'paper', prompt: 'Read' }], { position: pos, scale: size || [0.6, 0.45, 0.05], rotation: rot || [0, 0, 0] });
  const lamp = (pos, color, b, r) => B.light('Lamp', pos, 'point', color || '#ffe1b0', b || 1.2, r || 12);
  // mannequins: pos[1] is the floor they stand on
  const manne = (pos, rotY, scale) => {
    // a plain cream figure: no face, no hair, one colour all over
    const list = Lib().characterObjects('office', { name: 'Mannequin', physics: false });
    const drop = new Set(list.filter(o => /eye|mouth|pupil|brow|hair|tie|nose/i.test(o.name)).map(o => o.id));
    let grew = true; while (grew) { grew = false; for (const o of list) if (o.parent && drop.has(o.parent) && !drop.has(o.id)) { drop.add(o.id); grew = true; } }
    const keep = list.filter(o => !drop.has(o.id));
    for (const o of keep) for (const c of o.components) if (c.type === 'MeshRenderer') { c.color = '#efe6da'; c.style = 'shiny'; c.pattern = 'none'; }
    keep[0].transform.position = [pos[0], pos[1] + 1.0, pos[2]]; keep[0].transform.rotation = [0, rotY || 0, 0];
    if (scale) keep[0].transform.scale = [scale, scale, scale];
    for (const o of keep) s.objects.push(o);
    return keep[0];
  };
  /** a floor with rectangular holes: holes are [x0, x1, z0, z1] */
  const slab = (name, y, x0, x1, z0, z1, holes, color, th, x) => {
    th = th || 0.2; const zA = Math.min(z0, z1), zB = Math.max(z0, z1);
    const cx = v => Math.max(x0, Math.min(x1, v)), cz = v => Math.max(zA, Math.min(zB, v));
    const xs = [...new Set([x0, x1].concat(...holes.map(h => [cx(h[0]), cx(h[1])])))].sort((a, b) => a - b);
    const zs = [...new Set([zA, zB].concat(...holes.map(h => [cz(h[2]), cz(h[3])])))].sort((a, b) => a - b);
    const inHole = (px, pz) => holes.some(h => px > Math.min(h[0], h[1]) && px < Math.max(h[0], h[1]) && pz > Math.min(h[2], h[3]) && pz < Math.max(h[2], h[3]));
    for (let j = 0; j < zs.length - 1; j++) { let i = 0; while (i < xs.length - 1) { const mz = (zs[j] + zs[j + 1]) / 2; if (inHole((xs[i] + xs[i + 1]) / 2, mz)) { i++; continue; } let k = i; while (k + 1 < xs.length - 1 && !inHole((xs[k + 1] + xs[k + 2]) / 2, mz)) k++; const a = xs[i], b = xs[k + 1]; if (b - a > 0.01 && zs[j + 1] - zs[j] > 0.01) B.box(name, [(a + b) / 2, y - th / 2, mz], [b - a, th, zs[j + 1] - zs[j]], color, null, x); i = k + 1; } }
  };
  B.light('Sun', [0, 60, 0], 'sun', '#ffd2a6', 1.1, 12, { rot: [35, 40, 0] });
  B.obj('Game Rules', [scr(story), scr(hints), scr(rgb)]);
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 4, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 21 });
  B.ui('Help', 'H = hint · Q = use magic cube', 'bottom-left', { fontSize: 15, color: '#ffe8c2' });
  // ===== THE STREET =====
  slab('Ground', 0, -100, 100, 100, -100, [[-16, 16, -14, -48]], '#6fbf4a', 1, { mr: { pattern: 'grass', tiling: 40 } });
  B.box('Backyard Grass', [0, -0.1, -43], [32, 0.2, 10], '#6fbf4a', null, { mr: { pattern: 'grass', tiling: 8 } });
  B.box('Street', [0, 0.02, 4], [200, 0.05, 10], '#4a4c57', null, { mr: { pattern: 'none' } });
  for (let x = -90; x <= 90; x += 8) B.box('Street Line', [x, 0.06, 4], [3, 0.01, 0.25], '#f2f2f2', null, { noCol: true });
  B.box('Pavement Near', [0, 0.1, 11], [200, 0.2, 4], '#c9c9c9'); B.box('Pavement Far', [0, 0.1, -3], [200, 0.2, 4], '#c9c9c9');
  for (const x of [-30, -10, 10, 30]) { B.box('Lamp Post', [x, 2.6, -5], [0.15, 5.2, 0.15], '#333333'); B.box('Lamp Head', [x, 5.2, -5], [0.5, 0.3, 0.5], '#ffe7a8', null, { noCol: true }); lamp([x, 5, -5], '#ffd9a0', 1.4, 14); }
  for (const [x, z, c] of [[-40, 28, '#ffd6a5'], [40, 28, '#caffbf'], [-44, -24, '#e4c1f9'], [46, -26, '#fde2e4']]) { B.box('Other House', [x, 3, z], [12, 6, 10], c); B.box('Other Roof', [x, 6.8, z], [13, 1.6, 11], '#7a5a4a'); }
  for (const [x, z] of [[-28, -14], [-30, -50], [30, -52], [24, 22], [-24, 22], [34, -8], [-18, 40], [16, 42]]) { B.box('Tree Trunk', [x, 1.8, z], [0.8, 3.6, 0.8], '#7a5230', null, { shape: 'cylinder' }); B.box('Tree Top', [x, 5.2, z], [5, 4.6, 5], '#3c8a35', null, { shape: 'sphere', noCol: true }); }
  // ===== YOUR HOUSE (small): x -6..6, z 20..30, two floors =====
  const YH = 3.2, YC = '#cfe6ff', YIN = '#f6efe2';
  B.box('Your Floor', [0, 0.1, 25], [12, 0.2, 10], '#b08a5a', null, { mr: { pattern: 'planks', tiling: 4 } });
  B.wall('Your Front', 'x', -6, 6, 20, 0, YH, 0.25, YC, [{ c: 0, w: 1.4, h: 2.3, b: 0 }, { c: -3.5, w: 1.8, h: 1.2, b: 1 }, { c: 3.5, w: 1.8, h: 1.2, b: 1 }]);
  B.wall('Your Back', 'x', -6, 6, 30, 0, YH, 0.25, YC, [{ c: -3, w: 1.8, h: 1.2, b: 1 }]);
  B.wall('Your Left', 'z', 20, 30, -6, 0, YH, 0.25, YC, [{ c: 25, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Your Right', 'z', 20, 30, 6, 0, YH, 0.25, YC, []);
  slab('Your Upstairs Floor', YH, -6, 6, 20, 30, [[3.8, 5.8, 21.5, 28.5]], '#b08a5a', 0.2, { mr: { pattern: 'planks', tiling: 4 } });
  B.wall('Your Front Up', 'x', -6, 6, 20, YH, YH, 0.25, YC, [{ c: -3, w: 1.6, h: 1.2, b: 1 }, { c: 2, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Your Back Up', 'x', -6, 6, 30, YH, YH, 0.25, YC, [{ c: 2, w: 1.4, h: 1.6, b: 0.4 }]);
  B.wall('Your Left Up', 'z', 20, 30, -6, YH, YH, 0.25, YC, []); B.wall('Your Right Up', 'z', 20, 30, 6, YH, YH, 0.25, YC, []);
  B.box('Your Ceiling', [0, YH * 2 + 0.1, 25], [12.4, 0.2, 10.4], '#4d5d80');
  for (const [sx, ry] of [[-1, 90], [1, -90]]) B.box('Your Roof', [sx * 3.3, YH * 2 + 1.1, 25], [11, 2, 6.6], '#4d5d80', null, { shape: 'ramp', rot: [0, ry, 0] });
  B.box('Your Back Roof', [0, YH - 0.1, 32], [12, 0.2, 4], '#6e7f9e'); // flat roof of the back porch, out the upstairs window
  for (const x of [-5.8, 5.8]) B.box('Porch Post', [x, YH / 2, 33.8], [0.2, YH, 0.2], '#f4efe6');
  door('Your Front Door', [0, 1.15, 20], [1.4, 2.3, 0.1], { locked: true, key: 'House Key', consumeKey: true, lockedText: 'Locked. Where did you put your house key…?' }, { color: '#2f6fb0' });
  B.box('Your Path', [0, 0.04, 17], [2, 0.06, 6], '#b9a98f', null, { noCol: true });
  for (let x = -8; x <= 8; x += 2) if (Math.abs(x) > 1) B.box('Your Fence', [x, 0.5, 13.6], [1.9, 1, 0.1], '#ffffff');
  B.box('Garden Table', [3.5, 0.7, 16], [1.2, 0.08, 1.2], '#ffffff'); B.box('Garden Table Leg', [3.5, 0.35, 16], [0.12, 0.7, 0.12], '#ffffff');
  key('House Key', '#ffd23f', [3.5, 0.82, 16], 'got house key', 'Opens your front door');
  B.box('Book Stand', [-2.2, 0.45, 15.4], [0.5, 0.9, 0.5], '#6b4a2f');
  B.obj('Chapter Book', [MR('cube', '#6c5ce7', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '📖 Chapters', range: 2.4 }, scr(bookS)], { position: [-2.2, 0.98, 15.4], scale: [0.55, 0.12, 0.42], rotation: [-15, 0, 0] });
  B.box('Mailbox Post', [-3.2, 0.6, 14.4], [0.15, 1.2, 0.15], '#5a3b22');
  B.obj('Mailbox', [MR('cube', '#2f8cff'), COL(), { type: 'Popup', title: 'Welcome to Maple Street!', text: 'Welcome, new neighbour!\n\nA tip from your friendly mail carrier: stay away from the big crooked house across the street. Mr. Grimsby used to be the town\'s famous toymaker. Since the big storm three years ago he never comes out, and at night you can hear POUNDING up there.\n\nHave a lovely day!', style: 'paper', prompt: 'Open mailbox' }], { position: [-3.2, 1.35, 14.4], scale: [0.6, 0.45, 0.9] });
  zone('home', [0, 1.2, 25], [11, 2, 9]);
  // your living room: couch, TV, bed, the red key
  B.box('Your Couch', [-2.5, 0.45, 26], [3, 0.7, 1], '#e17055'); B.box('Your Couch Back', [-2.5, 0.9, 25.6], [3, 0.8, 0.25], '#d35d43');
  B.obj('Your TV', [MR('cube', '#111111'), COL(), { type: 'TV', style: 'modern', glitch: 0.05, power: 'on', range: 8, shows: [{ name: 'News', when: 'start', value: '', kind: 'text', text: 'NEWS: Toymaker\'s robot BOLT\nmissing for 3 years!', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [-2.5, 1.3, 29.5], scale: [2, 1.1, 0.12], rotation: [0, 180, 0] });
  B.box('TV Table', [-2.5, 0.4, 29.5], [2.4, 0.6, 0.6], '#6b4a2f');
  key('Red Key', '#ff4f5a', [-1.2, 0.2, 25.2], 'got red key', 'Opens the door to your upstairs');
  B.obj('Your Bed', [MR('cube', '#74b9ff'), COL(), { type: 'Interactable', prompt: 'Sleep', range: 2.5 }, scr(bedS)], { position: [-4.4, 0.4, 22], scale: [2, 0.6, 3] });
  B.box('Your Pillow', [-4.4, 0.8, 21], [1.4, 0.2, 0.6], '#ffffff', null, { noCol: true });
  B.obj('Your Wardrobe', [MR('cube', '#8d6e63'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [0.5, 1.2, 29.4], scale: [1.4, 2.4, 0.8] });
  // stairs to your 2nd floor: planks (crowbar), then a door (red key)
  B.box('Your Stairs', [4.9, YH / 2, 25], [1.8, YH, 7], '#8a6338', null, { shape: 'ramp', mr: { pattern: 'planks' } });
  B.box('Your Stair Wall', [3.7, YH / 2 + 0.1, 25], [0.15, YH, 7], YIN);
  B.box('Your Stair Header', [4.8, 2.75, 21.4], [2.1, 0.9, 0.15], YIN);
  door('Upstairs Door', [4.8, 1.15, 21.4], [2, 2.3, 0.1], { locked: true, key: 'Red Key', consumeKey: true, lockedText: 'Your upstairs door is locked. The red key is somewhere in your living room…', hinge: 'left', angle: 88 });
  B.obj('Your Planks', [MR('cube', '#8a6338', { pattern: 'planks' }), COL(), { type: 'ItemLock', item: 'Crowbar', prompt: 'Pry off the planks', need: 'Planks are nailed over your upstairs door. You need a crowbar…', message: 'home boards off', remove: true }], { position: [4.8, 1.2, 21.2], scale: [2.1, 2.2, 0.12] });
  // your 2nd floor: poster, flashlight, window out to the porch roof (red cube)
  B.box('Your Desk', [-3, YH + 0.75, 28.6], [2, 0.08, 1], '#8d6e63');
  item('Flashlight', 'cylinder', '#ffd23f', [-3, YH + 0.9, 28.6], [0.12, 0.35, 0.12], 'got flashlight', 'Press F to switch it on', [0, 0, 90]);
  B.obj('Poster', [MR('cube', '#ffffff'), COL(), { type: 'Popup', title: 'A strange poster', text: 'A drawing of Mr. Grimsby\'s crooked house. Little figures stand on the roof and in the upper windows, with arrows: "WATCHING?"\n\nUnder it, in a kid\'s handwriting: "The mannequins whisper at night. And somebody keeps pounding up on the 3rd floor. -Previous kid who lived here"', style: 'paper', prompt: 'Look at poster' }], { position: [-5.85, YH + 1.7, 25], scale: [0.05, 1.2, 0.9] });
  B.box('Kid Bed', [-4.3, YH + 0.35, 22], [1.8, 0.5, 2.6], '#a29bfe');
  item('Red Cube', 'cube', '#ff4f5a', [2, YH + 0.45, 32.6], [0.5, 0.5, 0.5], 'got red cube', 'Select it and press Q: a block in front of you');
  B.box('Your Rug', [-2.5, 0.21, 27.5], [3.6, 0.02, 2.6], '#6c5ce7', null, { noCol: true, mr: { pattern: 'dots' } });
  B.box('Your Bookshelf', [-5.7, 1.1, 27.5], [0.5, 2, 2], '#8d6e63', null, { mr: { pattern: 'stripes' } });
  B.box('Plant Pot', [1.6, 0.45, 21], [0.5, 0.5, 0.5], '#e17055', null, { shape: 'cylinder' }); B.box('Plant', [1.6, 1.1, 21], [0.9, 0.9, 0.9], '#2ecc71', null, { shape: 'sphere', noCol: true });
  for (const [x, c] of [[-1, '#ffd23f'], [1.2, '#74b9ff']]) B.box('Picture', [x, 2, 20.15], [0.8, 0.6, 0.04], c, null, { noCol: true });
  B.box('Moving Boxes', [2.5, 0.45, 28.8], [1, 0.7, 0.8], '#c79a5a', null, { mr: { pattern: 'planks' } });
  B.box('Moving Boxes', [2.5, 1.1, 28.8], [0.8, 0.6, 0.7], '#d1a970', null, { mr: { pattern: 'planks' } });
  B.light('Your Lamp', [0, 2.9, 25], 'point', '#ffe1b0', 1.1, 9); B.light('Your Lamp Up', [0, YH + 2.8, 25], 'point', '#ffe1b0', 1, 9);
  B.obj('CaughtSpot', [], { position: [0, 1.5, 16] });
  const pl = B.obj('Player', [{ type: 'PlayerController', view: 'first', walkSpeed: 4.2, runSpeed: 7, jumpHeight: 1.3, canCrawl: true, crawlSpeed: 1.8, crawlKey: 'c', headBob: true }, { type: 'Inventory', slots: 8, show: true, dropKey: 'g' }], { position: [0, 1.5, 16], rotation: [0, 180, 0] });
  pl.tag = 'Player';
  // magic cube block templates (copied by the Magic cubes script)
  for (const [n, c] of [['Red Block', '#ff4f5a'], ['Green Block', '#3ddc84'], ['Blue Block', '#2f8cff']]) B.obj(n, [MR('cube', c, { style: 'shiny', opacity: 0.9 }), COL()], { position: [n.length * 3, -95, 0], scale: [1, 1, 1] });
  // ===== THE NEIGHBOUR'S YARD =====
  const FX = 26, FZ0 = -8, FZ1 = -60;
  for (let x = -FX; x <= FX; x += 2) if (Math.abs(x) > 2 && Math.abs(x - 21) > 4) B.box('Picket Fence', [x, 0.55, FZ0], [1.9, 1.1, 0.1], '#f4efe6');
  for (let z = FZ0; z >= FZ1; z -= 2) { B.box('Picket Fence', [-FX, 0.55, z], [0.1, 1.1, 1.9], '#f4efe6'); B.box('Picket Fence', [FX, 0.55, z], [0.1, 1.1, 1.9], '#f4efe6'); }
  for (let x = -FX; x <= FX; x += 2) B.box('Picket Fence', [x, 0.55, FZ1], [1.9, 1.1, 0.1], '#f4efe6');
  B.box('Front Path', [0, 0.04, -11], [2.2, 0.06, 6], '#b9a98f', null, { noCol: true });
  B.box('Driveway', [21, 0.04, -11], [7, 0.06, 6], '#9a9a9a', null, { noCol: true });
  B.obj('Trash Can', [MR('cylinder', '#3d6e3a'), COL(), { type: 'Popup', title: 'In the trash', text: 'An invoice: "GRIMSBY TOYS - 1 x ROBOT MEMORY CHIP (repair) - CANCELLED: shop closed".\n\nAnd a drawing of a smiling robot with the name BOLT.', style: 'paper', prompt: 'Look in the trash' }], { position: [-5, 0.55, -10], scale: [0.7, 1.1, 0.7] });
  for (let i = 0; i < 3; i++) box([-14 + i * 1, 0.45, -11]);
  B.obj('Garden Gnome', [MR('cone', '#ff4f5a'), COL(), RB(2), { type: 'Carryable', throwForce: 14, hold: 1.5, noisy: true }], { position: [6, 0.4, -11.5], scale: [0.4, 0.7, 0.4] });
  B.obj('Shovel', [MR('cube', '#7f8c8d', { style: 'shiny' }), COL(), RB(2), { type: 'Carryable', throwForce: 12, hold: 1.4, noisy: true }], { position: [-9, 0.1, -46], scale: [0.15, 0.08, 1.4] });
  B.obj('Big Bush', [MR('sphere', '#2f7a30'), { type: 'HidingSpot', style: 'closet', prompt: 'Hide in the bush' }], { position: [10, 0.9, -11], scale: [2.4, 1.8, 2.4] });
  // ===== THE NEIGHBOUR'S HOUSE: x -16..16, z -14..-38, 5 storeys tall =====
  const H = 3.6, L1 = H, L2 = H * 2, L3 = H * 3, L4 = H * 4, T = 0.25, IN = '#efe3cf', IN2 = '#e3e8d8';
  const C0 = '#d9825b', C1 = '#76b39d', C2 = '#9d86d6', C3 = '#5ec4d8', C4 = '#f0b84a';
  const brick = { mr: { pattern: 'bricks', tiling: 5 } }, plank = { mr: { pattern: 'planks', tiling: 5 } };
  // --- ground floor (brick) ---
  slab('House Floor', 0.2, -16, 16, -14, -38, [[4, 12, -33.3, -35.7], [-15.5, -13.5, -36, -38]], '#a07850', 0.4, { mr: { pattern: 'planks', tiling: 5 } });
  B.wall('Brick Front', 'x', -16, 16, -14, 0, H, T, C0, [{ c: 0, w: 1.4, h: 2.4, b: 0 }, { c: -9.5, w: 2, h: 1.2, b: 1 }, { c: 9.5, w: 2, h: 1.2, b: 1 }], brick);
  B.wall('Brick Back', 'x', -16, 16, -38, 0, H, T, C0, [{ c: -5.5, w: 1.6, h: 1.2, b: 1.1 }], brick);
  B.wall('Brick Left', 'z', -38, -14, -16, 0, H, T, C0, [{ c: -20, w: 1.6, h: 1.2, b: 1 }], brick);
  B.wall('Brick Right', 'z', -38, -14, 16, 0, H, T, C0, [{ c: -18, w: 1.4, h: 2.4, b: 0 }, { c: -34.5, w: 1.4, h: 1.2, b: 1 }], brick);
  door('Front Door', [0, 1.2, -14], [1.4, 2.4, 0.1], { locked: false });
  B.box('Porch', [0, 0.15, -12.6], [5, 0.3, 2.6], '#8a6338'); B.box('Porch Roof', [0, 2.95, -12.8], [5, 0.15, 2.4], '#6e3b2f');
  const win = (n, pos, size) => { B.obj('Window Glass ' + n, [MR('cube', '#9fd8ff', { opacity: 0.35 }), COL(), { type: 'Breakable', strength: 5, pieces: 10, sound: 'crackle', loud: 3, message: 'window ' + n + ' broke' }], { position: pos, scale: size }); B.obj('BoardSpot' + n, [], { position: pos }); B.box('Board' + n, [pos[0], -60 - n * 3, pos[2]], [size[0] + 0.2, size[1] + 0.2, 0.12], '#8a6338', null, { mr: { pattern: 'planks' } }); };
  win(1, [-9.5, 1.6, -14], [2, 1.2, 0.05]); win(2, [9.5, 1.6, -14], [2, 1.2, 0.05]);
  zone('at neighbour', [0, 1.5, -26], [30, 2.5, 22]);
  // ground floor walls
  B.wall('Hall Wall L', 'z', -38, -14, -3, 0.2, H - 0.2, 0.15, IN, [{ c: -19, w: 1.6, h: 2.4, b: 0 }, { c: -34.5, w: 1.8, h: 2.6, b: 0 }]);
  B.wall('Living|Kitchen', 'x', -16, -3, -24, 0.2, H - 0.2, 0.15, IN, [{ c: -9, w: 1.4, h: 2.4, b: 0 }]);
  B.wall('Kitchen|Back', 'x', -16, -3, -31, 0.2, H - 0.2, 0.15, IN, [{ c: -12, w: 1.4, h: 2.4, b: 0 }]);
  B.wall('Furnace|Mannequins', 'z', -38, -31, -8, 0.2, H - 0.2, 0.15, IN, []);
  B.wall('Hall Wall R', 'z', -38, -14, 3, 0.2, H - 0.2, 0.15, IN, [{ c: -18, w: 1.4, h: 2.4, b: 0 }, { c: -25, w: 1.6, h: 2.4, b: 0 }, { c: -29.5, w: 1.6, h: 2.4, b: 0 }, { c: -34.5, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Bedroom|Back', 'x', 3, 16, -22, 0.2, H - 0.2, 0.15, IN, []);
  B.wall('Hammer|Corridor', 'x', 3, 9, -28, 0.2, H - 0.2, 0.15, IN, []);
  B.wall('Shaft Wall W', 'z', -31, -22, 9, 0.2, H * 3 - 0.2, 0.2, '#8d9b8f', [{ c: -29.5, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Shaft Wall S', 'x', 9, 16, -31, 0.2, H * 2 - 0.2, 0.2, '#8d9b8f', []);
  B.wall('Corridor|Basement', 'x', 3, 9, -31, 0.2, H - 0.2, 0.15, IN, []);
  // pipe chase in the furnace room (the big pipe up to the Water Room)
  B.wall('Pipe Chase', 'z', -38, -35, -13, 0.2, H - 0.2, 0.2, '#6d4c41', []); B.wall('Pipe Chase', 'x', -16, -13, -35, 0.2, H - 0.2, 0.2, '#6d4c41', []);
  // doors
  sideDoor('Bedroom Door', [3, 1.2, -18], 1.4, { locked: false });
  sideDoor('Hammer Room Door', [3, 1.2, -25], 1.6, { locked: true, key: 'Silver Key', consumeKey: true, lockedText: 'A heavy door with a SILVER lock. A sign says: "TOOLS. KEEP OUT."' }, { color: '#95a5a6', mr: { style: 'shiny' } });
  sideDoor('Garage Inner Door', [16, 1.2, -18], 1.4, { locked: false });
  sideDoor('BasementDoor', [3.05, 1.2, -34.5], 1.6, { locked: true, key: 'Gold Key', consumeKey: true, lockedText: 'The basement door has a big GOLD lock.' }, { color: '#7a4a2a' });
  B.box('Gold Lock', [2.95, 1.2, -34], [0.12, 0.3, 0.2], '#ffd23f', null, { noCol: true, mr: { style: 'shiny' } });
  B.obj('Basement Planks', [MR('cube', '#8a6338', { pattern: 'planks' }), COL(), { type: 'ItemLock', item: 'Crowbar', prompt: 'Pry off the planks', need: 'Thick planks are nailed over a door. You need something to pry them off…', message: 'basement boards off', remove: true, sound: 'creak', noise: 3 }], { position: [2.8, 1.2, -34.5], scale: [0.12, 2.4, 1.9] });
  // living room: TV + his armchair
  B.obj('Neighbour TV', [MR('cube', '#111111'), COL(), { type: 'TV', style: 'old', glitch: 0.2, power: 'on', range: 9, shows: [{ name: 'Show', when: 'start', value: '', kind: 'text', text: 'THE ROBOT HOUR\nwith Professor Gears', picture: '', video: '', sound: '', subs: '', seconds: 0, dialogue: '' }] }], { position: [-15.6, 1.3, -19], scale: [2, 1.2, 0.12], rotation: [0, 90, 0] });
  B.box('TV Stand', [-15.5, 0.45, -19], [0.6, 0.7, 2.4], '#3b2a20');
  B.box('Armchair', [-11, 0.5, -19], [1.2, 0.9, 1.2], '#8e44ad', null, { noCol: true }); B.box('Armchair Back', [-10.4, 1.1, -19], [0.25, 1.2, 1.2], '#7d3c98', null, { noCol: true });
  B.obj('TVSpot', [], { position: [-11, 0.3, -19] });
  B.box('Sofa', [-9, 0.55, -15.1], [3.6, 0.9, 1.1], '#c0392b');
  B.box('Rug', [-10, 0.42, -19], [5, 0.02, 4], '#b33771', null, { noCol: true });
  B.box('Coffee Table', [-12.8, 0.6, -19], [1, 0.08, 1.6], '#7a4a2a');
  B.box('Bookcase', [-15.6, 1.3, -15.5], [0.6, 2.4, 2.4], '#5d3a1a', null, { mr: { pattern: 'stripes' } });
  B.box('Floor Lamp', [-14.5, 1, -22.5], [0.15, 2, 0.15], '#333333'); B.box('Lamp Shade', [-14.5, 2.1, -22.5], [0.6, 0.4, 0.6], '#ffeaa7', null, { shape: 'cone', noCol: true });
  for (const [z, c] of [[-16.5, '#e17055'], [-21.5, '#00b894']]) B.box('Painting', [-15.85, 2, z], [0.04, 0.8, 1.1], c, null, { noCol: true });
  B.obj('Living Wardrobe', [MR('cube', '#6d4c33'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide', heartbeat: true }], { position: [-5, 1.2, -23.3], scale: [1.6, 2.4, 0.9] });
  note('Family Photo', 'A family photo', 'Mr. Grimsby, much younger and SMILING, next to a shiny blue robot. Kids from the whole street are around them.\n\nWritten on it: "Grimsby Toys - Bolt\'s first birthday!"', [-3.2, 1.6, -16], [0.05, 0.45, 0.6]);
  // kitchen: sink with a valve wheel
  B.box('Kitchen Counter', [-15.1, 0.65, -27.5], [1.6, 1.1, 6], '#e7e2d8');
  B.box('Fridge', [-12, 1.1, -30.3], [1.4, 2.2, 1.2], '#f5f7fa');
  B.box('Kitchen Table', [-8, 0.8, -27.5], [2.4, 0.12, 1.6], '#9a6a3c');
  for (const x of [-9, -7]) B.box('Chair', [x, 0.5, -27.5], [0.6, 0.8, 0.6], '#7a4a2a');
  B.obj('Sink Cupboard', [MR('cube', '#c9a27a'), COL(), { type: 'Popup', title: 'Under the sink', text: 'Pipes, a bucket, sponges… and a red VALVE WHEEL that came off a pipe.', style: 'paper', prompt: 'Look under the sink' }], { position: [-15.1, 0.5, -25.3], scale: [1.4, 0.9, 1.2] });
  item('Valve Wheel', 'cylinder', '#e74c3c', [-14.2, 0.35, -25.3], [0.5, 0.08, 0.5], 'got wheel', 'For the valves in the tunnel');
  B.box('Water Jug', [-15.1, 1.4, -29], [0.3, 0.5, 0.3], '#74b9ff', null, { shape: 'cylinder' });
  lamp([-9, 3.2, -27.5]); lamp([-10, 3.2, -19]);
  // furnace room
  B.box('Furnace', [-11, 1.2, -36.6], [2.4, 2.4, 2], '#4a4a4a', null, { mr: { style: 'shiny' } });
  B.box('Furnace Fire', [-11, 0.8, -35.58], [1.2, 0.6, 0.05], '#ff7a1a', null, { noCol: true, mr: { glow: 2 } });
  B.light('Furnace Glow', [-11, 1, -34.8], 'point', '#ff7a1a', 2, 7);
  B.box('Smoke Pipe', [-16.7, 9, -35], [0.8, 18, 0.8], '#5d4037', null, { shape: 'cylinder' });
  B.obj('Smoke', [scr(script(p, 'Smoke', '# Puffs of smoke out of the big pipe.\nevery 1.5 seconds\n    burst "smoke", (-16.7, 18.3, -35)\nend\n'))], { position: [-16.7, 18.3, -35] });
  // mannequin room (no door!) with whispers
  for (const [x, z, r] of [[-7, -32.5, 200], [-4, -33, 150], [-6.5, -35.5, 120], [-4.2, -36.8, 210], [-5.5, -34.3, 180]]) manne([x, 0.2, z], r);
  nearZone('Whisper Zone', [-5.5, 1.5, -34.5], [5, 3, 7], { snd: 'ghost', words: '*whisper… whisper…* (the mannequins…?)', gap: 4, stopOn: 'bolt awake' });
  B.light('Mannequin Light', [-5.5, 3, -34.5], 'point', '#b8c6ff', 0.9, 7);
  // bedroom: dresser + drawer with the silver key
  B.box('His Bed', [13.5, 0.6, -16.5], [2.6, 0.7, 3.6], '#5b7bd5'); B.box('His Pillow', [13.5, 1.05, -15], [1.8, 0.25, 0.7], '#ffffff', null, { noCol: true });
  B.box('Dresser', [7, 0.7, -14.6], [2.4, 1.2, 0.8], '#6d4c33');
  B.obj('DrawerFront', [MR('cube', '#8d6e63'), COL(), { type: 'Interactable', prompt: 'Open the drawer', range: 2.4 }, scr(drawerS)], { position: [7, 0.9, -15.03], scale: [1.4, 0.3, 0.08] });
  B.obj('DrawerSpot', [], { position: [7, 1.4, -14.6] });
  key('SilverKey', '#dfe6e9', [7, -88, -14.6], 'got silver key', 'Opens the hammer room');
  B.obj('Bedroom Wardrobe', [MR('cube', '#6d4c33'), COL(), { type: 'HidingSpot', style: 'closet', prompt: 'Hide' }], { position: [15.3, 1.2, -20.5], scale: [0.8, 2.4, 1.6] });
  lamp([10, 3.2, -18]);
  // hammer room
  B.box('Workbench', [6, 0.9, -27.4], [5, 0.12, 1], '#7a4a2a');
  item('Hammer', 'cube', '#e17055', [6, 1.05, -27.4], [0.9, 0.12, 0.12], 'got hammer', 'Strong enough to smash bricks');
  B.box('Tool Rack', [8.85, 1.8, -25], [0.1, 1.6, 4], '#8a6338', null, { noCol: true });
  B.obj('Spare Trap', [MR('cylinder', '#7f8c8d', { style: 'shiny' }), { type: 'Trap', radius: 0.7, seconds: 2, loud: 3, message: 'trapped', rearm: 8 }], { position: [5, 0.48, -24], scale: [0.8, 0.12, 0.8] });
  lamp([6, 3.2, -25], '#ffe1b0', 1, 8);
  // garage (x 16..26, z -14..-24): half-open door you crawl under, crowbar on the wall
  B.box('Garage Floor', [21, 0.08, -19], [10, 0.16, 10], '#8d8d8d');
  B.wall('Garage Back', 'x', 16, 26, -24, 0, 3.2, T, '#c0392b', []); B.wall('Garage Right', 'z', -24, -14, 26, 0, 3.2, T, '#c0392b', []);
  B.wall('Garage Front', 'x', 16, 26, -14, 0, 3.2, T, '#c0392b', [{ c: 21, w: 6, h: 3, b: 0 }]);
  B.box('Garage Door', [21, 2.05, -14], [6, 1.9, 0.15], '#f4efe6', null, { mr: { pattern: 'stripes' } });
  B.box('Garage Roof', [21, 3.3, -19], [10.4, 0.2, 10.4], '#7c4333');
  B.box('Car', [20, 0.8, -19.5], [2.2, 1.2, 4.2], '#2e86de', null, { mr: { style: 'shiny' } }); B.box('Car Top', [20, 1.7, -19.8], [1.9, 0.7, 2.2], '#2e86de', null, { mr: { style: 'shiny' } });
  B.box('Pegboard', [25.85, 1.7, -19], [0.05, 1.6, 3], '#8a6338', null, { noCol: true });
  item('Crowbar', 'cube', '#ff4f5a', [25.7, 1.7, -19], [0.08, 1, 0.08], 'got crowbar', 'Pries off planks and boards', [0, 0, 15]);
  B.box('Garage Shelf', [23.5, 2.2, -23.6], [3, 0.08, 0.6], '#8a6338');
  item('Valve Wheel', 'cylinder', '#e74c3c', [23.5, 2.3, -23.6], [0.5, 0.08, 0.5], 'got wheel', 'For the valves in the tunnel');
  B.obj('Garage Trap', [MR('cylinder', '#7f8c8d', { style: 'shiny' }), { type: 'Trap', radius: 0.8, seconds: 2.5, loud: 3, message: 'trapped', rearm: 10 }], { position: [22, 0.22, -16], scale: [0.9, 0.12, 0.9] });
  B.obj('Garage Locker', [MR('cube', '#7f8c8d', { style: 'shiny' }), COL(), { type: 'HidingSpot', style: 'locker', prompt: 'Hide' }], { position: [17, 1.1, -23.4], scale: [0.9, 2.2, 0.7] });
  lamp([21, 3, -19], '#fff2cc', 1, 10);
  B.obj('Garage Camera', [MR('cube', '#2d3436'), { type: 'SecurityCamera', range: 9, angle: 40, sweep: 45, speed: 0.5, loud: 4, message: 'camera spotted you' }], { position: [16.6, 2.8, -23.4], scale: [0.3, 0.25, 0.4], rotation: [20, 135, 0] });
  // stairs to the 2nd floor (left side of the hallway)
  B.box('Stairs Up', [-1.7, H / 2, -26], [2.2, H, 8], '#8a6338', null, { shape: 'ramp', rot: [0, 180, 0], mr: { pattern: 'planks' } });
  B.box('Stair Wall', [-0.5, H / 2 + 0.2, -26], [0.15, H, 8], IN);
  lamp([1, 3.2, -20]); lamp([1, 3.2, -33]);
  // basement stairs + basement + brick wall
  B.box('Basement Stairs', [8, -H / 2, -34.5], [2.4, H, 8], '#5d3a1a', null, { shape: 'ramp', rot: [0, -90, 0] });
  for (const z of [-33.2, -35.8]) B.box('Stair Rail', [8, 0.5, z], [8, 1, 0.1], '#5d3a1a');
  B.box('Stair Rail', [12.05, 0.5, -34.5], [0.1, 1, 2.6], '#5d3a1a');
  B.box('Basement Room Shelf', [14, 1.2, -37.5], [3, 2.4, 0.6], '#6d4c33');
  // ===== UNDERGROUND: basement, tunnel, pump room =====
  const UG = -H, ROCK = '#6b6b6b', DIRT = '#5d4a3a';
  B.box('Underground Floor', [0, UG - 0.2, -39.5], [32, 0.4, 17], '#555a5f', null, { mr: { pattern: 'tiles', tiling: 8 } });
  B.wall('Basement W', 'z', -44, -31, 3, UG, H, 0.3, ROCK, [], brick); B.wall('Basement E', 'z', -48, -31, 16, UG, H, 0.3, ROCK, [], brick); B.wall('Basement N', 'x', 3, 16, -31, UG, H, 0.3, ROCK, [], brick);
  zone('in basement', [9.5, -2, -38], [11, 2.5, 4]);
  B.obj('BasementSpot', [], { position: [9.5, -2.4, -40] });
  lamp([9.5, -0.8, -38], '#ffcf8a', 1.6, 10);
  B.box('Old Crates', [14.5, -3, -33], [1.6, 1.2, 1.2], '#8a6338', null, { mr: { pattern: 'planks' } });
  B.obj('Brick Wall', [MR('cube', '#a8574a', { pattern: 'bricks', tiling: 4 }), COL(), { type: 'ItemLock', item: 'Hammer', prompt: 'Smash the wall', need: 'A brick wall. Something hums behind it… you need something to smash it with.', message: 'wall broken', consume: true, remove: true, sound: 'boom', noise: 6 }], { position: [9.5, UG + H / 2, -44], scale: [13, H, 0.4] });
  B.obj('Dark Gate', [COL({ isTrigger: true }), scr(darkS)], { position: [9.5, -2, -45.3], scale: [12, 3, 1] });
  // tunnel z -44..-48 from x 16 to -16, then north to the pump room
  B.wall('Tunnel S', 'x', -16, 16, -48, UG, H, 0.3, DIRT, []);
  B.wall('Tunnel N', 'x', -12, 3, -44, UG, H, 0.3, DIRT, []);
  B.wall('Tunnel W', 'z', -48, -31, -16, UG, H, 0.3, DIRT, []);
  B.wall('Corridor E', 'z', -44, -38, -12, UG, H, 0.3, DIRT, []);
  B.wall('Pump N', 'x', -16, -8, -31, UG, H, 0.3, ROCK, []); B.wall('Pump E', 'z', -38, -31, -8, UG, H, 0.3, ROCK, []); B.wall('Pump S', 'x', -12, -8, -38, UG, H, 0.3, ROCK, []);
  for (const x of [12, 4, -4, -12]) lamp([x, -1, -46], '#ff6b4a', 0.7, 6);
  item('Valve Wheel', 'cylinder', '#e74c3c', [13.5, -3.3, -47.2], [0.5, 0.08, 0.5], 'got wheel', 'For the valves in the tunnel');
  note('Tunnel Note', 'Grimsby\'s note', 'Workshop tunnel. Pump room is at the end, under the furnace.\nIf the pump room floods again: put the 3 valve wheels back on and turn them!\n(I keep losing those wheels… one is in the garage, one under the sink.)', [8, -2, -47.8], [0.6, 0.45, 0.05]);
  for (const x of [-2, -6, -10]) B.obj('Valve', [MR('cylinder', '#95a5a6', { style: 'shiny' }), COL(), { type: 'ItemLock', item: 'Valve Wheel', prompt: 'Put on the wheel and turn it', need: 'A valve… with its wheel missing! Find a VALVE WHEEL.', message: 'valve turned', consume: true, remove: false, sound: 'creak', noise: 1 }], { position: [x, -2.2, -47.7], scale: [0.5, 0.3, 0.5], rotation: [90, 0, 0] });
  B.box('Pipe', [-6, -1.2, -47.7], [10, 0.3, 0.3], '#7f8c8d', null, { shape: 'cylinder', rot: [0, 0, 90], noCol: true });
  B.obj('FloodWater', [MR('cube', '#2f8cff', { opacity: 0.55 }), COL()], { position: [-14, UG + H / 2, -41], scale: [3.9, H, 5.9] });
  // pump room (under the furnace room): machines and the ladder up to the Water Room
  B.box('Pump Machine', [-10, -2.6, -34], [2.4, 2, 2.4], '#2d3436', null, { mr: { style: 'shiny' } });
  lamp([-12, -1, -34.5], '#74b9ff', 1.2, 8);
  B.obj('Pipe Ladder', [MR('cube', '#b07a3c', { pattern: 'stripes' }), COL(), { type: 'Ladder', speed: 3.5, autoGrab: true }], { position: [-14.5, 0, -37.7], scale: [1.2, 7.4, 0.15] });
  // ===== 2nd FLOOR (green) =====
  slab('Floor 2', L1, -16, 16, -14, -38, [[-2.8, -0.6, -22, -30], [9, 16, -22, -31], [-15.5, -13.5, -36, -38]], '#a07850', 0.2, plank);
  B.wall('Green Front', 'x', -16, 16, -14, L1, H, T, C1, [{ c: -10, w: 1.8, h: 1.2, b: 1 }, { c: -4, w: 1.4, h: 1.2, b: 1 }, { c: 6, w: 1.4, h: 2.4, b: 0 }, { c: 12.5, w: 1.8, h: 1.2, b: 1 }], plank);
  B.wall('Green Back', 'x', -16, 16, -38, L1, H, T, C1, [{ c: -9, w: 1.6, h: 1.2, b: 1 }], plank);
  B.wall('Green Left', 'z', -38, -14, -16, L1, H, T, C1, [{ c: -20, w: 1.6, h: 1.2, b: 1 }], plank);
  B.wall('Green Right', 'z', -38, -14, 16, L1, H, T, C1, [{ c: -18, w: 1.6, h: 1.2, b: 1 }], plank);
  B.wall('Hall2 L', 'z', -38, -14, -3, L1, H, 0.15, IN2, [{ c: -19, w: 1.6, h: 2.4, b: 0 }, { c: -32, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Sofas|Water', 'x', -16, -3, -26, L1, H, 0.15, IN2, []);
  B.wall('Hall2 R', 'z', -38, -14, 3, L1, H, 0.15, IN2, [{ c: -18, w: 1.4, h: 2.4, b: 0 }, { c: -26.5, w: 1.4, h: 2.4, b: 0 }]);
  B.wall('Radio|Storage', 'z', -22, -14, 9, L1, H, 0.15, IN2, [{ c: -18, w: 1.4, h: 2.4, b: 0 }]);
  B.wall('Radio|Toys', 'x', 3, 9, -22, L1, H, 0.15, IN2, []);
  B.wall('Storage|Shaft', 'x', 9, 16, -22, L1, H, 0.2, '#8d9b8f', [{ c: 12.5, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Toys|Back', 'x', 3, 9, -31, L1, H, 0.15, IN2, []);
  B.box('Stair Rail 2', [-0.5, L1 + 0.5, -26], [0.1, 1, 8], '#8a6338'); B.box('Stair Rail 2', [-1.7, L1 + 0.5, -21.95], [2.3, 1, 0.1], '#8a6338');
  lamp([0, L1 + 3.2, -20]); lamp([0, L1 + 3.2, -33]);
  // the room with two sofas (green cube behind a couch) + boxes
  B.box('Sofa A', [-12, L1 + 0.5, -15.2], [4, 0.9, 1.1], '#00b894'); B.box('Sofa A Back', [-12, L1 + 1, -14.7], [4, 0.9, 0.25], '#019875');
  B.box('Sofa B', [-12, L1 + 0.5, -24.6], [4, 0.9, 1.1], '#00b894'); B.box('Sofa B Back', [-12, L1 + 1, -25.1], [4, 0.9, 0.25], '#019875');
  item('Green Cube', 'cube', '#3ddc84', [-12, L1 + 0.3, -25.6], [0.5, 0.5, 0.5], 'got green cube', 'Select it and press Q: a step at your feet');
  B.box('Radio Table', [-6, L1 + 0.5, -20], [1.4, 0.08, 0.8], '#7a4a2a');
  B.obj('Radio', [MR('cube', '#c0392b'), COL(), { type: 'Popup', title: 'The radio', text: '*crackle* …lightning storm hit Maple Street last night… power out… *crackle* …Grimsby Toys closed until further notice… *bzzzt*', style: 'paper', prompt: 'Listen' }], { position: [-6, L1 + 0.75, -20], scale: [0.6, 0.4, 0.3] });
  // the Water Room: locked door, water sounds; solved in act 2 from below
  B.box('WaterDoor', [-3.05, L1 + 1.2, -32], [1.6, 2.4, 0.1], '#2f8cff', [{ type: 'Door', kind: 'swing', hinge: 'left', away: true, locked: true, key: 'Nothing opens this', lockedText: 'The door is ice-cold and won\'t budge. Behind it: rushing water… and BUBBLES?', sound: 'splash' }], { mr: { pattern: 'water', style: 'shiny' }, rot: [0, 90, 0] });
  nearZone('Water Sounds', [-1.5, L1 + 1.5, -32], [3, 3, 4], { snd: 'splash', words: '*glug… glug…* Something underwater…?', gap: 5, stopOn: 'water room found' });
  B.box('Water Tank', [-9, L1 + 1.6, -32], [6, 3, 4], '#4fc3f7', null, { mr: { opacity: 0.45, style: 'shiny' } });
  B.box('Tank Core', [-9, L1 + 1.4, -32], [1, 1, 1], '#00e5ff', null, { noCol: true, mr: { glow: 2, style: 'shiny' } });
  B.box('Cooling Pipes', [-15.3, L1 + 1.8, -30], [0.4, 3.4, 0.4], '#795548', null, { shape: 'cylinder' });
  manne([-5, L1, -36.5], 30).components.push({ type: 'Accessory', kind: 'goggles', color: '#2f8cff', size: 1.3 });
  zone('water room found', [-12, L1 + 1.2, -36], [7, 2, 3.5]);
  note('Water Room Note', 'Grimsby\'s note (soggy)', 'This tank cools Bolt\'s power core. Never let it run dry!\n\nBolt\'s new memory chip came the day after the storm. It\'s in the SAFE in the elevator room upstairs. Olga wrote the code on the crate, in Russian like always.\n\nI just can\'t face him if it doesn\'t work. What if I break him for good?', [-11, L1 + 1.4, -37.85], [0.6, 0.45, 0.05]);
  lamp([-9, L1 + 3, -32], '#4fc3f7', 1.2, 10);
  // radio room, storage (boxes for the shaft), toy room
  B.obj('Toy Shelf', [MR('cube', '#6d4c33'), COL(), { type: 'Popup', title: 'Toy shelf', text: 'Wind-up robots, tin rockets, a little blue robot dog. Every toy has a stamp: GRIMSBY TOYS.', style: 'paper', prompt: 'Look' }], { position: [6, L1 + 1.2, -30.5], scale: [4, 2.4, 0.6] });
  for (let i = 0; i < 3; i++) box([11 + i * 1.6, L1 + 0.55, -17]);
  note('Storage Note', 'A sticky note', 'Shaft button needs something HEAVY. The platforms only come out when it\'s pressed!', [9.2, L1 + 1.5, -15], [0.05, 0.35, 0.4]);
  // ===== THE SHAFT (x 9..16, z -22..-31) =====
  B.box('Shaft Balcony', [12.5, L1 - 0.15, -23.25], [7, 0.3, 2.5], '#8d9b8f');
  B.box('Balcony Rail', [12.5, L1 + 0.5, -24.45], [7, 1, 0.08], '#5d6d63', null, { noCol: true });
  B.obj('Shaft Button', [MR('cube', '#ff4f5a'), COL(), { type: 'PressurePlate', minSize: 0.5, who: 'objects', message: 'shaft plate', offMessage: '' }, scr(shaftS)], { position: [14.5, L1 + 0.08, -23], scale: [1.6, 0.16, 1.6] });
  for (const [n, pos] of [['P1', [14.5, 1.0, -29.6]], ['P2', [14.5, 2.0, -26.6]], ['P3', [12, 3.0, -26.6]]]) B.box('Platform ' + n, pos, [2, 0.3, 2], '#ff9d2e');
  [['Up1', [15, 4.5, -25.6]], ['Up2', [11, 5.5, -27.5]], ['Up3', [14.5, 6.5, -27.5]]].forEach(([n, pos], i) => { B.obj(n + 'Spot', [], { position: pos }); B.box(n, [pos[0], -70 - i * 3, pos[2]], [2, 0.3, 2], '#ff9d2e'); });
  B.box('Shaft Ledge', [12.5, L2 - 0.15, -29.75], [7, 0.3, 2.5], '#8d9b8f');
  B.obj('Shaft Lever', [MR('cube', '#ffd23f', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Pull the lever', range: 2.4 }, scr(leverS)], { position: [9.4, L2 + 1.2, -30], scale: [0.15, 0.8, 0.15] });
  lamp([12.5, 2.5, -26.5], '#fff2cc', 1, 10); lamp([12.5, L2 + 2.5, -26.5], '#fff2cc', 1, 10);
  note('Shaft Sign', 'Sign', 'SHAFT. Platforms move by themselves. DO NOT CLIMB.\n(…unless you\'re me, Gerald.)', [9.15, 1.6, -27], [0.05, 0.45, 0.6]);
  // ===== 3rd FLOOR (purple) =====
  slab('Floor 3', L2, -16, 16, -14, -38, [[9, 16, -22, -31], [0, 2, -34, -36]], '#8d6b4a', 0.2, plank);
  B.wall('Purple Front', 'x', -16, 16, -14, L2, H, T, C2, [{ c: -12, w: 1.6, h: 1.2, b: 1 }, { c: -3, w: 1.6, h: 1.2, b: 1 }, { c: 5, w: 1.6, h: 1.2, b: 1 }, { c: 12, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Purple Back', 'x', -16, 16, -38, L2, H, T, C2, [{ c: 0, w: 2, h: 1.2, b: 1 }, { c: 12.5, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Purple Left', 'z', -38, -14, -16, L2, H, T, C2, [{ c: -27.25, w: 1.2, h: 2, b: 0.2 }]);
  B.wall('Purple Right', 'z', -38, -14, 16, L2, H, T, C2, []);
  B.wall('Workshop Back', 'x', -16, 3, -26, L2, H, 0.15, IN, [{ c: 0, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Workshop W', 'z', -26, -14, -9, L2, H, 0.15, IN, []);
  B.wall('Hall3 R', 'z', -38, -14, 3, L2, H, 0.15, IN, [{ c: -32.5, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Hall3 L', 'z', -38, -26, -3, L2, H, 0.15, IN, [{ c: -27.25, w: 1.6, h: 2.4, b: 0 }]);
  B.wall('Trap Hall S', 'x', -16, -3, -28.5, L2, H, 0.15, IN, []);
  B.wall('Closed 3F', 'x', 3, 16, -22, L2, H, 0.15, IN, []);
  B.wall('Shaft|Lift', 'z', -38, -22, 9, L2, H, 0.2, '#8d9b8f', []);
  B.wall('Key Gate Wall', 'x', 9, 16, -31, L2, H, 0.2, '#8d9b8f', [{ c: 12.5, w: 1.8, h: 2.6, b: 0 }]);
  B.wall('Lift Room N', 'x', 3, 9, -31, L2, H, 0.15, IN, []);
  B.obj('Hatch Ladder', [MR('cube', '#b07a3c', { pattern: 'stripes' }), COL(), { type: 'Ladder', speed: 3.5, autoGrab: true }], { position: [1, L1 + 1.9, -35.95], scale: [1.2, 3.9, 0.15] });
  note('Hatch Sign', 'Sign on the ladder', 'ATTIC HATCH. Mind your head!', [2.9, L1 + 1.6, -35], [0.05, 0.35, 0.5]);
  lamp([0, L2 + 3.2, -32]);
  // the trap hallway
  B.obj('Trap Floor', [COL({ isTrigger: true }), scr(trapS)], { position: [-13, L2 + 1, -27.25], scale: [3, 2, 2.4] });
  B.box('Trap Door', [-15.85, L2 + 1.2, -27.25], [0.1, 2.4, 1.4], '#2d3436', null, { noCol: true });
  B.box('Trap Floor Crack', [-13, L2 + 0.02, -27.25], [2.6, 0.02, 2.2], '#3b2a20', null, { noCol: true });
  lamp([-9, L2 + 3, -27.25], '#ff6b6b', 0.8, 8);
  // the key room behind the gate (gold key on a high loft: stack boxes!)
  B.box('KeyGate', [12.5, L2 + 1.3, -31], [1.8, 2.6, 0.15], '#ffd23f', [{ type: 'Door', kind: 'lift', openBy: 'message', message: 'key gate open', slide: 2.6, seconds: 1.2, sound: 'powerup' }], { mr: { pattern: 'stripes', style: 'shiny' } });
  B.box('Key Loft', [14.5, L2 + 1.3, -36.75], [3, 2.6, 2.5], '#6d4c33', null, { mr: { pattern: 'planks' } });
  key('Gold Key', '#ffd23f', [15.4, L2 + 2.75, -37.5], 'got gold key', 'Opens the basement');
  box([10.5, L2 + 0.5, -33]); box([11.5, L2 + 0.5, -36.5]);
  note('Key Room Note', 'Scribbled note', 'Hid the basement key way up on the loft. Nobody can climb THAT high. (Unless they stack two boxes. Hmm.)', [9.15, L2 + 1.5, -34], [0.05, 0.45, 0.6]);
  lamp([12.5, L2 + 3, -34.5], '#ffe1b0', 1.1, 9);
  // the elevator room: the strange crate (612), the safe, the never-finished elevator
  B.obj('Strange Crate', [MR('cube', '#a1887f', { pattern: 'planks' }), COL(), { type: 'Popup', title: 'A crate with strange writing', text: 'ДЛЯ СЕЙФА: 6 – 1 – 2\nНе забудь! Это для Болта.\n— О.\n\n(You can\'t read it all, but the numbers 6 1 2 are clear… and "Болт" looks a lot like "Bolt".)', style: 'paper', prompt: 'Read the crate' }], { position: [4.2, L2 + 0.5, -37.2], scale: [1.2, 1, 1] });
  B.box('Safe', [4.2, L2 + 0.7, -31.6], [1.2, 1.2, 0.8], '#5f6b77', null, { mr: { style: 'shiny' } });
  B.box('SafeDoor', [4.2, L2 + 0.7, -32.02], [1, 1, 0.06], '#77838f', [{ type: 'Door', kind: 'swing', openBy: 'message', message: 'never by itself', hinge: 'left', sound: 'creak' }], { mr: { style: 'shiny' } });
  B.obj('Safe Keypad', [MR('cube', '#2a2a2a'), COL(), { type: 'Keypad', code: '612', style: 'modern', title: 'Safe code', success: 'message', target: '', message: 'safe612', failText: 'Wrong code', prompt: 'Use keypad' }, scr(safeS)], { position: [5, L2 + 1.45, -32], scale: [0.3, 0.4, 0.08] });
  B.obj('ChipSpot', [], { position: [3.9, L2 + 1.45, -31.6] }); B.obj('LiftKeySpot', [], { position: [4.5, L2 + 1.45, -31.6] });
  item('MemoryChip', 'cube', '#00e5ff', [3.9, -85, -31.6], [0.3, 0.06, 0.3], 'got chip', 'Bolt\'s new memory chip');
  item('ElevatorKey', 'cylinder', '#a29bfe', [4.5, -86, -31.6], [0.13, 0.28, 0.13], 'got elevator key', 'Starts the elevator', [0, 0, 90]);
  B.wall('Lift Shaft N', 'x', 6, 8.6, -34, L2, H * 2, 0.15, '#7f8c8d', []); B.wall('Lift Shaft S', 'x', 6, 8.6, -37, L2, H * 2, 0.15, '#7f8c8d', []); B.wall('Lift Shaft E', 'z', -37, -34, 8.6, L2, H * 2, 0.15, '#7f8c8d', []);
  B.wall('Lift Shaft W', 'z', -37, -34, 6, L3, H, 0.15, '#7f8c8d', []);
  B.box('Lift', [7.3, L2 + 0.15, -35.5], [2.5, 0.3, 2.9], '#b2bec3', null, { mr: { pattern: 'grid', style: 'shiny' } });
  B.obj('LiftDown', [], { position: [7.3, L2 + 0.15, -35.5] }); B.obj('LiftUp', [], { position: [7.3, L4 + 0.15, -35.5] });
  B.obj('Lift Button', [MR('cube', '#ff4f5a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the elevator', range: 2.6 }, scr(liftS)], { position: [7.3, L2 + 1.4, -36.9], scale: [0.3, 0.3, 0.1] });
  B.obj('Top Button', [MR('cube', '#ff4f5a', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Ride the elevator down', range: 2.6 }, scr(liftS)], { position: [8.45, L4 + 1.4, -32.5], scale: [0.1, 0.3, 0.3] });
  B.obj('Elevator Panel', [MR('cube', '#636e72'), COL(), { type: 'ItemLock', item: 'Elevator Key', prompt: 'Turn the elevator key', need: 'An elevator control panel with a keyhole. It\'s dead…', message: 'elevator fixed', consume: true, remove: false, sound: 'powerup', noise: 1 }], { position: [5.8, L2 + 1.3, -33.6], scale: [0.4, 0.6, 0.15] });
  for (const [x, z] of [[5.3, -37.2], [3.8, -35], [5.5, -34.6]]) box([x, L2 + 0.5, z], 0.8);
  lamp([5, L2 + 3, -34.5], '#ffe1b0', 1.1, 9);
  // the boarded workshop: Bolt pounds on the door
  B.obj('Workshop Boards', [MR('cube', '#8a6338', { pattern: 'planks' }), COL(), { type: 'ItemLock', item: 'Crowbar', prompt: 'Pry off the boards', need: 'A boarded-up door. Something BIG is pounding on the other side… you need a crowbar.', message: 'workshop open', remove: true, sound: 'creak', noise: 2 }], { position: [0, L2 + 1.2, -25.85], scale: [1.8, 2.4, 0.12] });
  nearZone('Pounding', [0, L2 + 1.5, -28], [5, 3, 4], { snd: 'thud', words: '*BOOM… BOOM… BOOM…* from behind the boards!', gap: 2.5, stopOn: 'workshop open' });
  B.box('Workbench 3F', [-5, L2 + 0.9, -15], [5, 0.12, 1.2], '#7a4a2a');
  B.box('Robot Parts', [-6, L2 + 1.2, -15], [1, 0.5, 0.6], '#b2bec3', null, { noCol: true, mr: { style: 'shiny' } });
  note('Blueprint', 'Blueprint', 'BOLT - helper robot.\nCooling tank: Water Room.\nMemory chip: REPLACE (fried by lightning).\nFavourite thing: looking at the stars from the very top of the house with his star lamp.', [-8.85, L2 + 1.6, -20], [0.05, 0.6, 0.8]);
  const bolt = B.char('robot', { name: 'Bolt', color: '#3d8bfd', physics: false }, [-2, L2 + 1.0, -19], 160);
  bolt.components.push(scr(boltS), { type: 'ItemLock', item: 'Memory Chip', prompt: 'Put the memory chip in', need: 'A big blue robot, switched off. There\'s an empty slot on its chest… for a chip?', message: 'bolt awake', consume: true, remove: false, sound: 'powerup', noise: 0 });
  lamp([-3, L2 + 3, -20], '#b8e1ff', 1.2, 10);
  // ===== 4th FLOOR (teal) and the attic with the blue cube =====
  slab('Floor 4', L3, -16, 16, -14, -38, [[-2, 0, -30, -32], [6, 8.6, -34, -37]], '#7c4333', 0.2);
  B.wall('Teal Front', 'x', -9, 9, -14.5, L3, H, T, C3, [{ c: -6, w: 1.4, h: 1.4, b: 0.9 }, { c: -1, w: 1.4, h: 1.4, b: 0.9 }, { c: 5, w: 1.4, h: 1.4, b: 0.9 }]);
  B.wall('Teal Back', 'x', -9, 9, -38, L3, H, T, C3, [{ c: -4, w: 1.4, h: 1.2, b: 1 }]);
  B.wall('Teal Left', 'z', -38, -14.5, -9, L3, H, T, C3, [{ c: -30, w: 1.4, h: 1.2, b: 1 }, { c: -19, w: 1.4, h: 1.2, b: 1 }]);
  B.wall('Teal Right', 'z', -38, -14.5, 9, L3, H, T, C3, [{ c: -25, w: 1.4, h: 1.2, b: 1 }, { c: -18, w: 1.4, h: 1.2, b: 1 }]);
  B.wall('Attic N', 'x', -6, 2, -26, L3, H, 0.15, IN, []); B.wall('Attic S', 'x', -6, 2, -34, L3, H, 0.15, IN, []);
  B.wall('Attic W', 'z', -34, -26, -6, L3, H, 0.15, IN, []); B.wall('Attic E', 'z', -34, -26, 2, L3, H, 0.15, IN, []);
  item('Blue Cube', 'cube', '#2f8cff', [-4, L3 + 0.3, -28], [0.5, 0.5, 0.5], 'got blue cube', 'Select it and press Q: a block far away');
  note('Attic Note', 'Note in the attic', 'Clever! You found the attic. The magic cubes are Bolt\'s inventions: red, green and blue. Have fun with them.', [1.85, L3 + 1.4, -30], [0.05, 0.45, 0.6]);
  lamp([-2, L3 + 3, -30], '#b8e1ff', 1, 8);
  for (const [x, z, r] of [[12.5, -15.5, 180], [-12.5, -15.5, 160], [13, -36, 0], [-13, -35, 30]]) manne([x, L3, z], r);
  for (const [x, z, r] of [[-6, -15.3, 180], [-1, -15.3, 180], [5, -15.3, 180]]) manne([x, L3, z], r);
  // ===== 5th FLOOR: the little top room (yellow) with the beacon =====
  slab('Roof 4', L4, -9, 9, -14.5, -38, [[6, 8.6, -34, -37]], '#7c4333', 0.2);
  B.wall('Top Front', 'x', 1, 9, -31, L4, 3, T, C4, [{ c: 3, w: 1.4, h: 1.2, b: 1 }]);
  B.wall('Top Back', 'x', 1, 9, -38, L4, 3, T, C4, [{ c: 4, w: 1.6, h: 1.2, b: 1 }]);
  B.wall('Top Left', 'z', -38, -31, 1, L4, 3, T, C4, [{ c: -34.5, w: 1.4, h: 1.2, b: 1 }]);
  B.wall('Top Right', 'z', -38, -31, 9, L4, 3, T, C4, []);
  B.box('Top Roof', [5, L4 + 3.1, -34.5], [8.6, 0.2, 7.6], '#7c4333');
  B.box('Top Spire', [5, L4 + 4.6, -34.5], [6, 2.8, 6], '#7c4333', null, { shape: 'cone', noCol: true });
  B.box('Weather Vane', [5, L4 + 6.4, -34.5], [0.08, 1, 0.08], '#333', null, { noCol: true });
  B.obj('TopSpot', [], { position: [3.5, L4 + 1.2, -33.5] }); B.obj('BoltTopSpot', [], { position: [2.4, L4 + 0.3, -36.8] }); B.obj('GrimsbyTopSpot', [], { position: [4.2, L4 + 0.4, -32.2] });
  B.obj('Star Lamp', [MR('cylinder', '#ffd23f', { style: 'shiny', glow: 1 }), COL(), { type: 'Interactable', prompt: 'Switch on the star lamp', range: 2.6 }, scr(beaconS)], { position: [2.5, L4 + 0.8, -34.5], scale: [1, 1.6, 1] });
  B.light('Top Light', [4, L4 + 2.4, -34.5], 'point', '#ffcf6a', 1.4, 9);
  B.box('Chimney', [-12.5, L3 + 1, -20], [1.2, 2, 1.2], '#a8574a', null, { mr: { pattern: 'bricks' } });
  // ----- facade dressing: a little front tower, a balcony with outside stairs, shutters, roofs -----
  B.wall('Tower Front', 'x', -7.5, -2, -15, L4, H, T, '#e17055', [{ c: -4.75, w: 1.2, h: 1.4, b: 1 }]);
  B.wall('Tower Back', 'x', -7.5, -2, -20.5, L4, H, T, '#e17055', []);
  B.wall('Tower Left', 'z', -20.5, -15, -7.5, L4, H, T, '#e17055', [{ c: -17.75, w: 1, h: 1.2, b: 1.1 }]);
  B.wall('Tower Right', 'z', -20.5, -15, -2, L4, H, T, '#e17055', [{ c: -17.75, w: 1, h: 1.2, b: 1.1 }]);
  B.box('Tower Floor', [-4.75, L4 + 0.1, -17.75], [5.5, 0.2, 5.5], '#7c4333');
  B.box('Tower Roof', [-4.75, L4 + H + 0.1, -17.75], [6.1, 0.2, 6.1], '#7c4333');
  B.box('Tower Spire', [-4.75, L4 + H + 1.9, -17.75], [5, 3.4, 5], '#a5281c', null, { shape: 'cone', noCol: true });
  B.box('Tower Flag Pole', [-4.75, L4 + H + 4.4, -17.75], [0.06, 1.6, 0.06], '#333333', null, { noCol: true });
  B.box('Tower Flag', [-4.4, L4 + H + 4.9, -17.75], [0.7, 0.4, 0.03], '#ffd23f', null, { noCol: true });
  manne([-4.75, L4 + 0.2, -16.2], 180);
  B.box('Balcony', [6, L1 - 0.1, -12.8], [6.6, 0.2, 2.6], '#8a6338', null, { mr: { pattern: 'planks' } });
  B.box('Balcony Rail', [6, L1 + 0.5, -11.55], [6.6, 1, 0.08], '#f4efe6'); B.box('Balcony Rail', [2.75, L1 + 0.5, -12.8], [0.08, 1, 2.6], '#f4efe6');
  for (const x of [3.2, 8.8]) B.box('Balcony Post', [x, L1 / 2, -11.6], [0.2, L1, 0.2], '#8a6338');
  B.box('Outside Stairs', [12.4, L1 / 2, -12.4], [1.8, L1, 7], '#8a6338', null, { shape: 'ramp', rot: [0, -90, 0], mr: { pattern: 'planks' } });
  B.box('Balcony Door', [6, L1 + 1.2, -14], [1.4, 2.4, 0.1], '#2d6a4f', [{ type: 'Door', kind: 'swing', hinge: 'left', locked: true, key: 'Nothing opens this', lockedText: 'Rusted shut. Nobody has opened this door in years.' }]);
  const shutter = (x, y, z, h, c) => { for (const dx of [-1.25, 1.25]) B.box('Shutter', [x + dx, y, z + 0.18], [0.45, h, 0.06], c, null, { noCol: true, mr: { pattern: 'planks' } }); };
  shutter(-9.5, 1.6, -14, 1.3, '#2d6a4f'); shutter(9.5, 1.6, -14, 1.3, '#2d6a4f');
  for (const x of [-10, -4, 12.5]) shutter(x, L1 + 1.6, -14, 1.3, '#b33771');
  for (const x of [-12, -3, 5, 12]) shutter(x, L2 + 1.6, -14, 1.3, '#f0b84a');
  for (const x of [-6, -1, 5]) shutter(x, L3 + 1.6, -14.5, 1.5, '#e17055');
  B.box('Satellite Dish', [11, L3 + 0.8, -20], [1.2, 1.2, 0.2], '#dfe6e9', null, { shape: 'sphere', noCol: true, rot: [30, 0, 0] });
  B.box('Antenna', [-12, L3 + 1.5, -24], [0.06, 3, 0.06], '#333333', null, { noCol: true });
  const gable = (name, cx, cz, w, d, y, h, color) => { B.box(name, [cx - w / 4, y + h / 2, cz], [d, h, w / 2], color, null, { shape: 'ramp', rot: [0, 90, 0] }); B.box(name, [cx + w / 4, y + h / 2, cz], [d, h, w / 2], color, null, { shape: 'ramp', rot: [0, -90, 0] }); };
  gable('Garage Gable', 21, -19, 10.6, 10.6, 3.4, 1.8, '#a5281c');
  gable('Porch Gable', 0, -12.8, 5.2, 2.6, 3.02, 0.9, '#6e3b2f');
  // ===== backyard: shed, doghouse =====
  B.box('Shed', [-18, 1.3, -54], [5, 2.6, 4], '#7a8f5a'); B.box('Shed Roof', [-18, 2.75, -54], [5.6, 0.3, 4.6], '#4f5d3a');
  B.box('Doghouse', [15, 0.7, -54], [2, 1.4, 2], '#3d8bfd'); B.box('Doghouse Roof', [15, 1.6, -54], [2.3, 0.4, 2.3], '#7c4333');
  note('Doghouse Sign', 'Sign', 'BOLT\'S CHARGING STATION\n(he insisted it look like a doghouse)', [15, 1.1, -52.95], [0.8, 0.4, 0.05]);
  B.box('Swing Frame', [5, 1.5, -52], [3, 0.12, 0.12], '#7a4a2a', null, { noCol: true });
  for (const x of [3.5, 6.5]) B.box('Swing Leg', [x, 0.75, -52], [0.12, 1.5, 0.12], '#7a4a2a');
  // traps he copies where he catches you
  B.obj('Bear Trap', [MR('cylinder', '#7f8c8d', { style: 'shiny' }), { type: 'Trap', radius: 0.8, seconds: 2.5, loud: 3, message: 'trapped', rearm: 10 }], { position: [0, -50, 0], scale: [0.9, 0.12, 0.9] });
  // ===== MR. GRIMSBY =====
  B.obj('NeighbourHome', [], { position: [-11, 0.4, -19] });
  B.obj('NeighbourRoute', [{ type: 'Path', points: [[-10, 0.4, -17], [0, 0.4, -18], [1.5, 0.4, -33], [-5.5, 0.4, -34.5], [1.5, 0.4, -33], [1.5, 0.4, -20], [0, 0.4, -15], [0, 0.4, -10], [8, 0.4, -10], [0, 0.4, -10], [0, 0.4, -15], [-9, 0.4, -22], [-9, 0.4, -27.5], [-9, 0.4, -22]], smooth: false, closed: true, show: false }]);
  const nb = B.char('janitor', { as: 'monster', name: 'Neighbour', color: '#5b7bd5' }, [-11, 0.4, -19], 90);
  nb.tag = 'Enemy';
  Object.assign(nb.components.find(c => c.type === 'AIBrain'), { start: 'WatchTV', smart: true, turnSpeed: 9, sight: 13, fov: 110, hearing: 12, eyeHeight: 0.6, states: [
    { name: 'Patrol', action: 'patrol', target: 'NeighbourRoute', speed: 2.2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }, { when: 'timer', value: 45, then: 'goto', to: 'GoTV' }] },
    { name: 'GoTV', action: 'goto', target: 'TVSpot', speed: 2.4, anim: 'auto', text: 'Time for my show…', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'arrived', value: 0, then: 'goto', to: 'WatchTV' }, { when: 'timer', value: 25, then: 'goto', to: 'WatchTV' }] },
    { name: 'WatchTV', action: 'idle', target: '', speed: 0, anim: 'sit', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }, { when: 'timer', value: 30, then: 'goto', to: 'Patrol' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.4, anim: 'auto', text: 'HEY! GET OUT OF MY HOUSE!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3, anim: 'auto', text: 'Who\'s there?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 9, then: 'goto', to: 'Patrol' }] },
    { name: 'Calm', action: 'face', target: '', speed: 0, anim: 'auto', text: '', rules: [] }
  ] });
  nb.components.push({ type: 'LearningEnemy', copy: 'Bear Trap', most: 5, cell: 3, remember: 0.75, hint: 'He remembers where he caught you…' }, scr(brain));
  p.game = THEME('#ff7a1a', '#2a1a40');
  // chapters 3-6 (fizz-templates8.js): each one is its own scene
  if (TP.nbChapters) TP.nbChapters(p);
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

TP._t7 = { project, scene, script, scr, MR, COL, RB, builder, THEME };
TP.list.push(
  { id: 'angryneighbour', name: 'Angry Neighbour', tag: 'Stealth · Puzzle', blurb: 'Your first day on Maple Street. Across the road: a huge, crooked 5-storey house and grumpy Mr. Grimsby, who watches TV, walks his rounds and chases you. Crowbar, planks, a parkour shaft, gold and silver keys, the hammer room, the brick wall… then ACT 2: a flooded tunnel, the Water Room, the 612 safe, the pounding behind the boards, an elevator, and the truth about Bolt. Plus mannequins, a trap hallway and red, green and blue magic cubes. Then 4 more chapters (each its own scene): LOCKED IN behind a giant wall, GROWN UP 20 years later, THE DREAM HOUSE with three Fear Rooms (store, dark closet, school), and THE GIANT. The 📖 book by your gate jumps to any chapter. Every rule is a script you can change.', build: angryNeighbour },
  { id: 'demoday', name: 'Demo Day', tag: 'Destruction', blurb: 'You run a demolition company. Smash the Old Factory, Main Street and the Mega Tower before time runs out: throw TNT (B), call a mega bomb (N), fire cannons, punch walls, roll a giant ball. Buildings crumble floor by floor with comic BOOMs. The contracts are all in scripts.', build: demoDay },
  { id: 'cloneprotocol', name: 'Clone Protocol', tag: '3D Action-adventure', blurb: 'Clone 47 wakes up in the sewer labs. Slash crawlers and flyers, pogo off enemies, find abilities (Shadow Dash, Echo Protocol clones, Mantis wall-jump), rest at benches, solve the two-plate clone puzzle and beat The Original. Story, areas and puzzles are scripts.', build: cloneProtocol },
  { id: 'perspective', name: 'Perspective', tag: 'Puzzle', blurb: 'Grab things and they keep their size on screen: hold them far away and let go, they become HUGE; hold them close, they shrink. Five dream rooms: grow a chess piece, build a step, bridge a gap, shrink a wall, and bring down the moon.', build: perspective }
);
})();
