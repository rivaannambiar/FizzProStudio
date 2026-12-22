/*!
 * Fizz Studio: starter projects, part 11.
 *  - Zoo Breakout: a storm opened every gate at Sunny Paws Zoo and 7 animals escaped.
 *    Solve little puzzles to win each animal over and lead it home. Simple like Schoolyard Scramble,
 *    with LOTS of room to build on (an empty pen, a Reptile House waiting to be built, ideas in the TODO list).
 * Every rule is a script you can change. Original story, names and level. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const TP = Fizz && Fizz.Templates;
if (!TP || !Fizz.newObject) return;
const U = Fizz.Util;

/* ---------- the same little helpers Schoolyard Scramble uses */
function project(name) { return { fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [] }; }
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
function script(p, name, code) { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; }
function obj(s, name, comps, t, extra) { const o = Object.assign(Fizz.newObject(name, comps, t), extra || {}); s.objects.push(o); return o; }
const mr = (shape, color, o) => Object.assign({ type: 'MeshRenderer', shape, color }, o || {});
const col = (o) => Object.assign({ type: 'Collider' }, o || {});
const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
function solid(s, name, shape, pos, scale, color, o) {
  o = o || {};
  const comps = [mr(shape, color, { pattern: o.pattern || 'none', style: o.style || 'standard', tiling: o.tiling || 1, opacity: o.opacity === undefined ? 1 : o.opacity })];
  if (o.collider !== false) comps.push(col(o.trigger ? { isTrigger: true } : {}));
  if (o.rb) comps.push(Object.assign({ type: 'Rigidbody' }, o.rb));
  if (o.script) comps.push(scr(o.script, o.vars));
  if (o.extra) comps.push(...o.extra);
  return obj(s, name, comps, { position: pos, scale, rotation: o.rot || [0, 0, 0] }, { tag: o.tag || '', parent: o.parent || null, active: o.active !== false });
}
function group(s, name, pos, extra) { return obj(s, name, [], { position: pos || [0, 0, 0] }, extra); }
function ui(s, name, text, anchor, ox, oy, size, extra) { return obj(s, name, [Object.assign({ type: 'UIText', text, anchor, offsetX: ox, offsetY: oy, fontSize: size || 26, color: '#ffffff', font: 'bubbly', background: true }, extra || {})]); }
function tree(s, x, z, h, parent) {
  h = h || 4; const t = group(s, 'Tree', [x, 0, z], parent ? { parent } : undefined);
  solid(s, 'Trunk', 'cylinder', [0, h * 0.35, 0], [0.5, h * 0.7, 0.5], '#8a5a3c', { parent: t.id, pattern: 'planks' });
  solid(s, 'Leaves', 'sphere', [0, h * 0.8, 0], [h * 0.75, h * 0.65, h * 0.75], '#4fb84a', { parent: t.id, style: 'toon', collider: false });
  solid(s, 'Leaves Top', 'sphere', [0.3, h * 1.08, -0.2], [h * 0.5, h * 0.45, h * 0.5], '#62cc55', { parent: t.id, style: 'toon', collider: false });
  return t;
}

/* ================================================================ scripts */
const GM = `# 🦁 ZOO BREAKOUT: the story
# Last night a huge storm knocked out the power at Sunny Paws Zoo.
# Every gate swung open… and 7 animals escaped!
# The zoo opens in the morning. Win each animal over and lead it back to its pen.
# Zookeeper Mo at the entrance gives hints (press E to talk to him).
global rescued = 0
total = 7

# TODO a timer: the zoo opens at 9:00, can you beat the clock?
# IDEA a crocodile for the empty pen next to the pond (see the sticky notes!)
# IDEA build the Reptile House: snakes, lizards, a frog that jumps away
# IDEA a zoo train that drives around the big loop path
# IDEA feeding time: a mini-game where you throw fish to the penguins
# IDEA visitors who walk around once the zoo opens

when start
    playMusic "happy", 0.45
    showMessage "🌩 The storm opened every gate at Sunny Paws Zoo!", 3
    wait 3
    showMessage "Bring all {total} animals home before the zoo opens!", 3
end

when message "animal home"
    rescued = rescued + 1
    AnimalsText.text = "🐾 Animals home: {rescued} / {total}"
    playSound "coin"
    if rescued == 1
        broadcast "inspector arrives"
    end
    if rescued >= total
        GoalText.text = "Every animal is home! 🎉"
        wait 1.5
        burst "confetti"
        win "Every animal is safe at home. Sunny Paws Zoo can open! 🎉"
    end
end
`;

const ANIMAL = `# 🐾 An escaped animal.
# EVERY animal uses this same script. Each one just has different variables:
# look at them in the Inspector when you click an animal.
#   wants  = the item it needs before it follows you ("" = nothing)
#   home   = the name of its pen
# 🆕 Want a new animal? Duplicate one, change its variables, and make a pen for it!
wants = "Fish"
home = "Penguin Pool"
speed = 3
roam = 1.2
hungryLine = "I'm hungry…"
happyLine = "Yum! I'll follow you!"
homeLine = "Home sweet home!"
following = no
returned = no

when start
    if roam > 0
        wander roam, 5
    end
end

when interact
    if returned
        say pick(["😊", "Thanks for bringing me home!", homeLine]) for 2 seconds
    elif following
        say "I'm right behind you!" for 1.5 seconds
    elif wants == "" or has(wants)
        if wants != ""
            take wants
        end
        following = yes
        playSound "powerup"
        burst "sparkle"
        chase Player, speed
        say happyLine for 2.5 seconds
    else
        say hungryLine for 3 seconds
    end
end

# close enough to its pen? then it's home!
every 0.25 seconds
    if following and distanceTo(find(home)) < 5
        following = no
        returned = yes
        burst "confetti"
        broadcast "animal home"
        chase find(home), 2
        say homeLine for 2 seconds
        wander 0.8, 3
    end
end
`;

const PARROT = `# 🦜 Kiki the parrot repeats everything she hears…
# like the code for the Food Shed! Change the code here AND on the Shed Keypad.
code = "7-2-5"

every 4 seconds
    if distanceTo(Player) < 10
        say pick(["Squawk! Shed code {code}!", "{code}! {code}!", "Kiki wants a cracker… {code}!"]) for 2.5 seconds
    end
end
`;

const KEEPER = `# 🧑‍🌾 Zookeeper Mo gives hints. Press E to talk to him.
# Add your own hints to the list!
hints = ["Kiki the parrot is on the Gift Shop roof. There's a ladder round the back!", "Kiki keeps shouting the Food Shed code. Listen to her!", "Penguins love fish and monkeys love bananas. Both are in the Food Shed.", "Ellie the elephant is thirsty. Fill a bucket at the water pump by the pond.", "Gigi only eats the fresh leaves on top of the Lookout Tower.", "Tank the tortoise wants lettuce. The Snack Kiosk sells it for 3 Zoo Tokens.", "Leo the lion cub fell asleep in the Café. A music box might wake him up!", "Lead each animal back to its own pen. Watch out for Inspector Snoot!"]
next = 1

when start
    say "Help! The animals escaped! Talk to me (E) for hints." for 4 seconds
end

when interact
    say hints[next] for 5 seconds
    next = next + 1
    if next > hints.length
        next = 1
    end
end
`;

const INSPECTOR = `# 🕵️ Inspector Snoot checks the zoo. If he catches you while animals are loose,
# he'll close the zoo for good! He shows up after your first rescue,
# and gets a bit faster for every animal you bring home.
speed = 3
seeDistance = 13
arrived = no
chasing = no

when message "inspector arrives"
    arrived = yes
    goTo (0, 1, -46)
    playSound "whoosh"
    showMessage "🕵️ Inspector Snoot is here! Don't let him catch you!", 3
    wander 1.6, 22
    say "Inspector Snoot! Why are there ANIMALS on the path?!" for 3 seconds
end

when message "animal home"
    speed = speed + 0.3
end

every 0.5 seconds
    if arrived
        if distanceTo(Player) < seeDistance
            chase Player, speed
            if not chasing
                chasing = yes
                say pick(["Hey! You there!", "Stop right there!", "This zoo is a MESS!"]) for 2 seconds
            end
        elif chasing
            chasing = no
            wander 1.6, 22
        end
    end
end

when touch "Player"
    if arrived
        stopMoving
        say "Gotcha! This zoo is CLOSED!"
        lose "Inspector Snoot caught you! The zoo is closed until further notice."
    end
end
`;

const PUMP = `# 💧 The water pump. Turns an Empty Bucket into a Water Bucket.
when interact
    if has("Empty Bucket")
        take "Empty Bucket"
        give "Water Bucket"
        playSound "splash"
        burst "splash"
        say "Glug glug! The bucket is full 💧" for 2.5 seconds
    elif has("Water Bucket")
        say "Your bucket is already full!" for 2 seconds
    else
        say "You need a bucket. There's one by the pond." for 2.5 seconds
    end
end
`;

const KIOSK = `# 🥬 The Snack Kiosk swaps Zoo Tokens for lettuce.
price = 3

when interact
    if has("Zoo Token", price)
        take "Zoo Token", price
        give "Lettuce"
        playSound "coin"
        say "One fresh lettuce! 🥬" for 2.5 seconds
    else
        say "Lettuce costs {price} Zoo Tokens. You have {itemCount("Zoo Token")}." for 3 seconds
    end
end
`;

const FOUNTAIN = `# ⛲ The fountain in the pond. Just for looks: change it however you like!
when start
    spin 25
end
`;

/* ================================================================ the zoo */
function zooBreakout() {
  const p = project('Zoo Breakout');
  const s = scene(p, 'Zoo', { sky: 'day', fogDistance: 170 });
  const gm = script(p, 'Game Manager', GM), animal = script(p, 'Animal', ANIMAL), parrot = script(p, 'Parrot Code', PARROT);
  const keeper = script(p, 'Zookeeper Mo', KEEPER), insp = script(p, 'Inspector Snoot', INSPECTOR), pump = script(p, 'Water Pump', PUMP), kiosk = script(p, 'Snack Kiosk', KIOSK), fount = script(p, 'Fountain', FOUNTAIN);

  obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#fff1dc', brightness: 1, shadows: true }], { position: [0, 20, 0], rotation: [52, 30, 0] });
  solid(s, 'Ground', 'plane', [0, 0, 0], [130, 1, 130], '#6fbf4f', { pattern: 'grass', tiling: 0.2 });

  /* ---------- paths: the big loop, the entrance path and paths out to the buildings */
  const paths = group(s, 'Paths', [0, 0, 0]);
  const P = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#e2cfa8', { pattern: 'tiles', tiling: 0.5, collider: false, parent: paths.id });
  P('Loop North', [0, 0.02, 22], [50, 0.04, 5]); P('Loop South', [0, 0.02, -22], [50, 0.04, 5]);
  P('Loop West', [-22, 0.02, 0], [5, 0.04, 49]); P('Loop East', [22, 0.02, 0], [5, 0.04, 49]);
  P('Entrance Path', [0, 0.02, -36], [6, 0.04, 26]);
  P('Shed Path', [-18, 0.02, 32], [4, 0.04, 16]); P('Shop Path', [18, 0.02, 32], [4, 0.04, 16]);
  P('Cafe Path', [-11, 0.02, -40], [16, 0.04, 4]); P('Kiosk Path', [8, 0.02, -38], [6, 0.04, 4]);

  /* ---------- outer fence with the entrance at the south */
  const fence = group(s, 'Zoo Fence', [0, 0, 0]);
  const F = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#2f6b3f', { pattern: 'grid', parent: fence.id });
  F('Fence North', [0, 1.5, 52], [104, 3, 0.4]); F('Fence West', [-52, 1.5, 0], [0.4, 3, 104]); F('Fence East', [52, 1.5, 0], [0.4, 3, 104]);
  F('Fence South L', [-28.5, 1.5, -52], [47, 3, 0.4]); F('Fence South R', [28.5, 1.5, -52], [47, 3, 0.4]);
  const gate = group(s, 'Entrance Arch', [0, 0, -52]);
  solid(s, 'Arch Post L', 'cube', [-5, 2.5, 0], [1, 5, 1], '#f4a259', { pattern: 'bricks', parent: gate.id });
  solid(s, 'Arch Post R', 'cube', [5, 2.5, 0], [1, 5, 1], '#f4a259', { pattern: 'bricks', parent: gate.id });
  solid(s, 'Arch Top', 'cube', [0, 5.4, 0], [11, 1, 1], '#e76f51', { parent: gate.id });
  solid(s, 'Zoo Sign', 'cube', [0, 6.6, 0], [8, 1.4, 0.3], '#264653', { parent: gate.id, collider: false });
  solid(s, 'Sign Sun', 'sphere', [0, 6.6, -0.25], [1, 1, 0.2], '#ffd166', { style: 'glow', parent: gate.id, collider: false });
  solid(s, 'Ticket Booth', 'cube', [-8, 1.5, -48], [3, 3, 3], '#e9c46a', { pattern: 'planks' });
  solid(s, 'Ticket Roof', 'cube', [-8, 3.15, -48], [3.6, 0.3, 3.6], '#e76f51');

  /* ---------- the pond in the middle */
  const pond = group(s, 'Pond', [0, 0, 0]);
  solid(s, 'Pond Edge', 'cylinder', [0, 0.25, 0], [17, 0.5, 17], '#b7a99a', { pattern: 'stone', parent: pond.id });
  solid(s, 'Pond Water', 'cylinder', [0, 0.52, 0], [15.5, 0.06, 15.5], '#2f8fd8', { style: 'water', parent: pond.id, collider: false });
  solid(s, 'Fountain Base', 'cylinder', [0, 1, 0], [2.4, 1.2, 2.4], '#d9d2c5', { pattern: 'marble', parent: pond.id });
  solid(s, 'Fountain Top', 'cone', [0, 2.2, 0], [1.2, 1.4, 1.2], '#d9d2c5', { pattern: 'marble', parent: pond.id, script: fount });
  solid(s, 'Fountain Spray', 'sphere', [0, 3.2, 0], [1.4, 0.8, 1.4], '#9fd8ff', { style: 'glass', opacity: 0.5, parent: pond.id, collider: false });
  solid(s, 'Water Pump', 'cube', [9.5, 0.9, -7], [0.8, 1.8, 0.8], '#3a86ff', { style: 'metal', script: pump, extra: [{ type: 'Interactable', prompt: 'Use pump', range: 2.6 }] });
  solid(s, 'Pump Handle', 'cube', [9.5, 1.9, -6.5], [0.15, 0.15, 1.2], '#264653', { style: 'metal', collider: false });
  solid(s, 'Empty Bucket', 'cylinder', [-10, 0.35, -8], [0.6, 0.7, 0.6], '#9aa5b1', { style: 'metal', extra: [{ type: 'Item', name: 'Empty Bucket', icon: '🪣', desc: 'Fill it at the water pump', use: 'none' }] });

  /* ---------- pens: each has a name the animals look for ("home") and a gap to walk in */
  function pen(name, cx, cz, w, d, floor, fenceColor, gap) {
    const g = group(s, name, [cx, 0, cz]);
    solid(s, name + ' Floor', 'cube', [0, 0.03, 0], [w, 0.06, d], floor[0], { pattern: floor[1], tiling: 0.4, collider: false, parent: g.id });
    const H = 1.3, t = 0.3, gw = 3.4;
    const wall = (n, pos, sc) => solid(s, n, 'cube', pos, sc, fenceColor, { pattern: 'planks', parent: g.id });
    const side = (key, horiz, off, len) => {
      if (key !== gap) { wall(name + ' Fence ' + key, horiz ? [0, H / 2, off] : [off, H / 2, 0], horiz ? [len, H, t] : [t, H, len]); return; }
      const part = (len - gw) / 2;
      wall(name + ' Fence ' + key + ' A', horiz ? [-(gw + part) / 2, H / 2, off] : [off, H / 2, -(gw + part) / 2], horiz ? [part, H, t] : [t, H, part]);
      wall(name + ' Fence ' + key + ' B', horiz ? [(gw + part) / 2, H / 2, off] : [off, H / 2, (gw + part) / 2], horiz ? [part, H, t] : [t, H, part]);
    };
    side('N', true, d / 2, w); side('S', true, -d / 2, w); side('W', false, -w / 2, d); side('E', false, w / 2, d);
    solid(s, name + ' Sign', 'cube', [0, 2, 0], [0.1, 0.1, 0.1], '#ffffff', { collider: false, parent: g.id, active: false });
    return g;
  }
  const penPool = pen('Penguin Pool', -36, 26, 14, 12, ['#d9f1ff', 'tiles'], '#7fb7d9', 'E');
  solid(s, 'Penguin Water', 'cube', [-2, 0.08, 2], [6, 0.06, 4], '#2f8fd8', { style: 'water', collider: false, parent: penPool.id });
  solid(s, 'Ice Rock', 'cube', [4, 0.6, -3], [2.4, 1.2, 2], '#eaf6ff', { style: 'ice', parent: penPool.id });
  const penMonkey = pen('Monkey Island', 0, 40, 16, 12, ['#5aa845', 'grass'], '#8a5a3c', 'S');
  tree(s, -4, 2, 5, penMonkey.id); tree(s, 4, 1, 4.5, penMonkey.id);
  solid(s, 'Climbing Frame', 'cube', [0, 1.5, 3], [4, 0.2, 0.2], '#8a5a3c', { parent: penMonkey.id });
  solid(s, 'Tyre Swing', 'torus', [0, 0.9, 3], [0.8, 0.8, 0.8], '#222222', { parent: penMonkey.id, collider: false, rot: [90, 0, 0] });
  const penGiraffe = pen('Giraffe Yard', 36, 26, 14, 12, ['#e9d29a', 'sand'], '#c08a52', 'W');
  solid(s, 'Leaf Feeder Pole', 'cylinder', [3, 2.5, 2], [0.3, 5, 0.3], '#8a5a3c', { parent: penGiraffe.id });
  solid(s, 'Leaf Feeder', 'cube', [3, 4.8, 2], [1.4, 0.6, 1.4], '#4fb84a', { parent: penGiraffe.id, collider: false });
  const penEle = pen('Elephant House', 39, -4, 16, 14, ['#b59b7a', 'sand'], '#7d6f62', 'W');
  solid(s, 'Elephant Roof', 'cube', [2, 4.5, 0], [10, 0.4, 12], '#6d6875', { parent: penEle.id, collider: false });
  solid(s, 'Roof Post 1', 'cylinder', [-2.8, 2.25, -5.5], [0.4, 4.5, 0.4], '#6d6875', { parent: penEle.id });
  solid(s, 'Roof Post 2', 'cylinder', [-2.8, 2.25, 5.5], [0.4, 4.5, 0.4], '#6d6875', { parent: penEle.id });
  solid(s, 'Elephant Bath', 'cylinder', [-3, 0.1, 0], [4, 0.1, 4], '#2f8fd8', { style: 'water', parent: penEle.id, collider: false });
  const penTort = pen('Tortoise Garden', 32, -36, 12, 10, ['#7cc35a', 'grass'], '#b5835a', 'N');
  solid(s, 'Lettuce Patch', 'cube', [2, 0.1, -2], [3, 0.2, 2], '#3d8b37', { pattern: 'dots', parent: penTort.id, collider: false });
  const penLion = pen('Lion Den', -39, -4, 14, 14, ['#d4a373', 'sand'], '#9c6644', 'E');
  solid(s, 'Pride Rock', 'ramp', [-2, 1, 2], [4, 2, 5], '#a68a64', { pattern: 'stone', parent: penLion.id, rot: [0, 90, 0] });
  const penBird = pen('Bird Aviary', -32, -36, 12, 10, ['#cfe8c8', 'grass'], '#cfd6dd', 'N');
  solid(s, 'Aviary Dome', 'sphere', [0, 1.5, 0], [12, 7, 10], '#cfeaff', { style: 'glass', opacity: 0.18, parent: penBird.id, collider: false });
  solid(s, 'Perch', 'cylinder', [0, 2.2, 0], [0.15, 3, 0.15], '#8a5a3c', { parent: penBird.id, rot: [0, 0, 90] });

  /* ---------- 🆕 room to build: an empty pen and a Reptile House */
  const empty = pen('Empty Pen', 11, 10, 8, 8, ['#c2b280', 'sand'], '#999999', 'W');
  solid(s, 'Coming Soon Board', 'cube', [0, 1.6, 3.6], [3, 1.2, 0.15], '#ffd166', { parent: empty.id });
  const rep = group(s, 'Reptile House (build me!)', [-40, 0, 43]);
  const RW = (n, pos, sc) => solid(s, n, 'cube', pos, sc, '#588157', { pattern: 'stone', parent: rep.id });
  RW('Reptile Back', [0, 2, 4], [12, 4, 0.5]); RW('Reptile Left', [-6, 2, 0], [0.5, 4, 8]); RW('Reptile Right', [6, 2, 0], [0.5, 4, 8]);
  RW('Reptile Front L', [-4, 2, -4], [4, 4, 0.5]); RW('Reptile Front R', [4, 2, -4], [4, 4, 0.5]);
  solid(s, 'Reptile Roof', 'cube', [0, 4.2, 0], [12.6, 0.4, 8.6], '#344e41', { parent: rep.id });
  solid(s, 'Boards', 'cube', [0, 1.4, -4.1], [4, 2.8, 0.2], '#a0774f', { pattern: 'planks', parent: rep.id });

  /* ---------- buildings */
  // Food Shed (locked with a keypad: Kiki knows the code)
  const shed = group(s, 'Food Shed', [-18, 0, 44]);
  const SW = (n, pos, sc) => solid(s, n, 'cube', pos, sc, '#bc6c25', { pattern: 'planks', parent: shed.id });
  SW('Shed Back', [0, 1.75, 3], [8, 3.5, 0.3]); SW('Shed Left', [-4, 1.75, 0], [0.3, 3.5, 6]); SW('Shed Right', [4, 1.75, 0], [0.3, 3.5, 6]);
  SW('Shed Front L', [-2.5, 1.75, -3], [3, 3.5, 0.3]); SW('Shed Front R', [2.5, 1.75, -3], [3, 3.5, 0.3]); SW('Shed Front Top', [0, 3.1, -3], [2, 0.8, 0.3]);
  solid(s, 'Shed Roof', 'cube', [0, 3.65, 0], [8.6, 0.3, 6.6], '#6f1d1b', { parent: shed.id });
  solid(s, 'Shed Door', 'cube', [0, 1.35, -3], [1.9, 2.7, 0.15], '#dda15e', { pattern: 'planks', parent: shed.id, extra: [{ type: 'Door', kind: 'swing', openBy: 'message', message: 'shed open', away: true, hinge: 'left' }] });
  solid(s, 'Shed Keypad', 'cube', [1.6, 1.4, -3.25], [0.4, 0.55, 0.1], '#264653', { parent: shed.id, extra: [{ type: 'Keypad', code: '725', title: 'Food Shed', success: 'message', message: 'shed open', prompt: 'Type the code', failText: 'Wrong code! Maybe someone knows it…' }] });
  solid(s, 'Shelf', 'cube', [0, 1, 2.4], [6, 0.15, 0.8], '#8a5a3c', { parent: shed.id });
  solid(s, 'Fish Bucket', 'cylinder', [-1.8, 1.4, 2.4], [0.7, 0.7, 0.7], '#5fa8d3', { style: 'shiny', parent: shed.id, extra: [{ type: 'Item', name: 'Fish', icon: '🐟', desc: 'Penguins LOVE fish', use: 'none' }] });
  solid(s, 'Banana Bunch', 'cylinder', [1.8, 1.3, 2.4], [0.5, 0.5, 0.5], '#ffd23f', { parent: shed.id, extra: [{ type: 'Item', name: 'Banana', icon: '🍌', desc: 'A monkey\'s favourite', use: 'none' }] });
  solid(s, 'Hay Bale', 'cube', [-2.5, 0.5, 0], [1.6, 1, 1], '#e9c46a', { pattern: 'stripes', parent: shed.id });
  // Gift Shop (Kiki is on the roof, the ladder is round the back, the music box is inside)
  const shop = group(s, 'Gift Shop', [18, 0, 44]);
  const GW = (n, pos, sc) => solid(s, n, 'cube', pos, sc, '#ff8fab', { pattern: 'bricks', tiling: 0.8, parent: shop.id });
  GW('Shop Back', [0, 2, 3.5], [10, 4, 0.4]); GW('Shop Left', [-5, 2, 0], [0.4, 4, 7]); GW('Shop Right', [5, 2, 0], [0.4, 4, 7]);
  GW('Shop Front L', [-3.3, 2, -3.5], [3.4, 4, 0.4]); GW('Shop Front R', [3.3, 2, -3.5], [3.4, 4, 0.4]); GW('Shop Front Top', [0, 3.5, -3.5], [3.2, 1, 0.4]);
  solid(s, 'Shop Roof', 'cube', [0, 4.2, 0], [10.6, 0.4, 7.6], '#c9184a', { parent: shop.id });
  solid(s, 'Roof Ladder', 'cube', [3.5, 2.2, 3.9], [0.9, 4.4, 0.2], '#8a5a3c', { pattern: 'planks', parent: shop.id, extra: [{ type: 'Ladder' }] });
  solid(s, 'Shop Counter', 'cube', [0, 0.55, 1.5], [5, 1.1, 1], '#ffc8dd', { parent: shop.id });
  solid(s, 'Plush Lion', 'sphere', [-3.5, 0.5, 2], [0.9, 0.9, 0.9], '#f4a259', { parent: shop.id });
  solid(s, 'Plush Penguin', 'capsule', [-3.5, 0.6, 0.5], [0.5, 0.6, 0.5], '#1d1d2b', { parent: shop.id });
  solid(s, 'Music Box', 'cube', [1.5, 1.3, 1.5], [0.5, 0.4, 0.4], '#9b5de5', { style: 'shiny', parent: shop.id, extra: [{ type: 'Item', name: 'Music Box', icon: '🎵', desc: 'Plays a happy tune. Wakes up sleepy animals!', use: 'none' }] });
  // Café (Leo the lion cub is asleep in here)
  const cafe = group(s, 'Café', [-24, 0, -40]);
  const CW = (n, pos, sc) => solid(s, n, 'cube', pos, sc, '#ffe8d6', { parent: cafe.id });
  CW('Cafe Back', [-5, 2, 0], [0.4, 4, 10]); CW('Cafe North', [0, 2, 5], [10, 4, 0.4]); CW('Cafe South', [0, 2, -5], [10, 4, 0.4]);
  CW('Cafe Front N', [5, 2, 3.2], [0.4, 4, 3.6]); CW('Cafe Front S', [5, 2, -3.2], [0.4, 4, 3.6]); CW('Cafe Front Top', [5, 3.5, 0], [0.4, 1, 2.8]);
  solid(s, 'Cafe Roof', 'cube', [0, 4.2, 0], [10.6, 0.4, 10.6], '#ddbea9', { pattern: 'stripes', parent: cafe.id });
  solid(s, 'Cafe Counter', 'cube', [-3, 0.55, 0], [1, 1.1, 5], '#a5a58d', { parent: cafe.id });
  [[0, 2.5], [0, -2.5], [2.5, 0]].forEach(([x, z]) => { solid(s, 'Cafe Table', 'cylinder', [x, 0.75, z], [1.4, 0.1, 1.4], '#ffffff', { parent: cafe.id }); solid(s, 'Table Leg', 'cylinder', [x, 0.37, z], [0.15, 0.75, 0.15], '#888888', { parent: cafe.id }); });
  obj(s, 'Cafe Lamp', [{ type: 'Light', kind: 'point', color: '#fff2d6', brightness: 1, range: 12, shadows: false }], { position: [0, 3.6, 0] }, { parent: cafe.id });
  // Snack Kiosk (3 Zoo Tokens = 1 lettuce)
  const kio = group(s, 'Snack Kiosk', [12, 0, -38]);
  solid(s, 'Kiosk Booth', 'cube', [0, 1.2, 1], [3.5, 2.4, 2.4], '#90be6d', { pattern: 'stripes', parent: kio.id, script: kiosk, extra: [{ type: 'Interactable', prompt: 'Buy lettuce', range: 3 }] });
  solid(s, 'Kiosk Roof', 'cone', [0, 3.1, 1], [3.2, 1.4, 3.2], '#f94144', { parent: kio.id });
  solid(s, 'Kiosk Lettuce', 'sphere', [0, 2.5, -0.25], [0.6, 0.5, 0.6], '#3d8b37', { parent: kio.id, collider: false });
  // Lookout Tower (Gigi's leaves are on top: climb the crates)
  const tow = group(s, 'Lookout Tower', [44, 0, 42]);
  [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].forEach(([x, z]) => solid(s, 'Tower Leg', 'cylinder', [x, 3, z], [0.4, 6, 0.4], '#8a5a3c', { parent: tow.id }));
  solid(s, 'Tower Deck', 'cube', [0, 6.1, 0], [4.4, 0.3, 4.4], '#bc6c25', { pattern: 'planks', parent: tow.id });
  solid(s, 'Tower Roof', 'cone', [0, 8.2, 0], [5, 1.6, 5], '#2a9d8f', { parent: tow.id, collider: false });
  [[-4.8, 0.5, -3, 1.6], [-4.8, 1.5, -0.6, 1.6], [-3.6, 2.5, 1.8, 1.6], [-3.6, 3.6, 4.2, 1.6], [-1.2, 4.7, 4.2, 1.6], [0.6, 5.7, 3.4, 1.3]].forEach(([x, h, z, sz], i) => solid(s, 'Climb Crate ' + (i + 1), 'cube', [x, h / 2, z], [sz, h, sz], '#c58b4e', { pattern: 'planks', parent: tow.id }));
  solid(s, 'Acacia Leaves', 'sphere', [0, 6.7, 0], [0.9, 0.6, 0.9], '#38b000', { parent: tow.id, extra: [{ type: 'Item', name: 'Acacia Leaves', icon: '🌿', desc: 'Fresh leaves from the very top. Giraffes love them!', use: 'none' }] });

  /* ---------- Zoo Tokens (you need 3 for the lettuce, there are 5) */
  [[8, 0.6, 30], [47, 0.6, -6], [-10, 0.6, -24], [24, 0.6, 2], [-46, 0.6, 30]].forEach(pos =>
    solid(s, 'Zoo Token', 'cylinder', pos, [0.7, 0.12, 0.7], '#ffd166', { style: 'shiny', rot: [90, 0, 0], trigger: true, extra: [{ type: 'Item', name: 'Zoo Token', icon: '🪙', desc: 'Spend 3 at the Snack Kiosk', pickup: 'touch', sound: 'coin', use: 'none' }] }));

  /* ---------- decoration: trees, benches, lamps */
  [[-48, -48], [48, -48], [-48, 12], [48, 14], [-14, 14], [-14, -12], [14, -12], [-30, 10], [30, 10], [-8, 48], [8, 48], [30, 48], [-30, 48], [-48, -20], [48, -22]].forEach(([x, z], i) => tree(s, x, z, 4 + (i % 3)));
  [[-26, -8], [26, 8], [-6, -26], [6, 26], [-26, 14], [26, -14]].forEach(([x, z], i) => solid(s, 'Bench', 'cube', [x, 0.35, z], i % 2 ? [0.9, 0.2, 3] : [3, 0.2, 0.9], '#a8744a', { pattern: 'planks' }));
  [[-19, -19], [19, -19], [-19, 19], [19, 19]].forEach(([x, z]) => { solid(s, 'Lamp Post', 'cylinder', [x, 2, z], [0.2, 4, 0.2], '#333333', { style: 'metal' }); solid(s, 'Lamp', 'sphere', [x, 4.1, z], [0.6, 0.6, 0.6], '#fff3b0', { style: 'glow', collider: false }); });
  solid(s, 'Trash Bin', 'cylinder', [3.5, 0.6, -30], [0.9, 1.2, 0.9], '#2a9d8f', { style: 'shiny' });

  /* ---------- 🐾 the 7 escaped animals: same script, different variables */
  const eyes = (id, y, z, sp, sc) => { sc = sc || 0.16; solid(s, 'Eye L', 'sphere', [-sp, y, z], [sc, sc * 1.2, sc * 0.7], '#ffffff', { collider: false, parent: id }); solid(s, 'Eye R', 'sphere', [sp, y, z], [sc, sc * 1.2, sc * 0.7], '#ffffff', { collider: false, parent: id }); solid(s, 'Pupil L', 'sphere', [-sp, y, z + sc * 0.3], [sc * 0.5, sc * 0.6, sc * 0.4], '#1c1020', { collider: false, parent: id }); solid(s, 'Pupil R', 'sphere', [sp, y, z + sc * 0.3], [sc * 0.5, sc * 0.6, sc * 0.4], '#1c1020', { collider: false, parent: id }); };
  function beast(name, pos, color, scale, mass, vars, prompt, o) {
    o = o || {};
    return obj(s, name, [mr(o.shape || 'capsule', color, { style: 'toon', pattern: o.pattern || 'none', tiling: o.tiling || 1 }), col({ shape: 'capsule' }), { type: 'Rigidbody', mass, friction: 0, freezeRotation: [true, true, true], drag: 0 }, { type: 'Interactable', prompt, range: 3 }, scr(animal, vars), ...(o.more || [])], { position: pos, scale: [scale, scale, scale], rotation: [0, o.rotY || 0, 0] }, { tag: 'Animal' });
  }
  // 🦜 Kiki the parrot: on the Gift Shop roof, follows you right away (and knows the shed code)
  const kiki = beast('Kiki the Parrot', [18, 4.9, 43], '#e63946', 0.45, 0.5, { wants: '', home: 'Bird Aviary', speed: 4.2, roam: 0, hungryLine: 'Squawk!', happyLine: 'Squawk! Kiki follows you! Take Kiki home!', homeLine: 'Kiki home! Kiki home!' }, 'Talk to Kiki', { more: [scr(parrot)] });
  solid(s, 'Beak', 'cone', [0, 0.55, 0.55], [0.3, 0.4, 0.3], '#ffd166', { collider: false, parent: kiki.id, rot: [90, 0, 0] });
  solid(s, 'Wing L', 'sphere', [-0.5, 0, 0], [0.25, 1.2, 0.7], '#1d3557', { collider: false, parent: kiki.id });
  solid(s, 'Wing R', 'sphere', [0.5, 0, 0], [0.25, 1.2, 0.7], '#1d3557', { collider: false, parent: kiki.id });
  solid(s, 'Tail', 'cube', [0, -0.6, -0.5], [0.4, 0.9, 0.12], '#457b9d', { collider: false, parent: kiki.id, rot: [-30, 0, 0] });
  eyes(kiki.id, 0.45, 0.4, 0.2, 0.2);
  // 🐧 Pip the penguin: wants a fish
  const pip = beast('Pip the Penguin', [-14, 0.8, 6], '#1d1d2b', 0.6, 1, { wants: 'Fish', home: 'Penguin Pool', speed: 3.4, roam: 1.2, hungryLine: 'Squawk… so hungry… do you have a FISH? 🐟', happyLine: 'FISH! 🐟 Pip will follow you anywhere!', homeLine: 'Splash! Back in the pool!' }, 'Help Pip');
  solid(s, 'Belly', 'sphere', [0, -0.1, 0.25], [0.8, 1.5, 0.6], '#ffffff', { collider: false, parent: pip.id });
  solid(s, 'Beak', 'cone', [0, 0.5, 0.6], [0.25, 0.4, 0.25], '#ff9f1c', { collider: false, parent: pip.id, rot: [90, 0, 0] });
  solid(s, 'Foot L', 'cube', [-0.2, -1, 0.2], [0.3, 0.1, 0.4], '#ff9f1c', { collider: false, parent: pip.id });
  solid(s, 'Foot R', 'cube', [0.2, -1, 0.2], [0.3, 0.1, 0.4], '#ff9f1c', { collider: false, parent: pip.id });
  eyes(pip.id, 0.65, 0.42, 0.2);
  // 🐒 Momo the monkey: wants a banana
  const momo = beast('Momo the Monkey', [-28, 0.8, -20], '#8d5524', 0.6, 1, { wants: 'Banana', home: 'Monkey Island', speed: 4, roam: 2, hungryLine: 'Ooh ooh! Aah aah! (Momo wants a BANANA 🍌)', happyLine: 'BANANA! 🍌 Ooh ooh, follow follow!', homeLine: 'Ooh ooh! Back to my trees!' }, 'Help Momo');
  solid(s, 'Head', 'sphere', [0, 1.15, 0], [1.1, 1, 1], '#8d5524', { collider: false, parent: momo.id });
  solid(s, 'Face', 'sphere', [0, 1.05, 0.38], [0.75, 0.6, 0.4], '#e0ac69', { collider: false, parent: momo.id });
  solid(s, 'Ear L', 'sphere', [-0.6, 1.2, 0], [0.4, 0.4, 0.2], '#e0ac69', { collider: false, parent: momo.id });
  solid(s, 'Ear R', 'sphere', [0.6, 1.2, 0], [0.4, 0.4, 0.2], '#e0ac69', { collider: false, parent: momo.id });
  solid(s, 'Monkey Tail', 'cylinder', [0, -0.3, -0.7], [0.12, 1.4, 0.12], '#8d5524', { collider: false, parent: momo.id, rot: [-50, 0, 0] });
  eyes(momo.id, 1.2, 0.55, 0.18);
  // 🦒 Gigi the giraffe: wants the acacia leaves from the top of the Lookout Tower
  const gigi = beast('Gigi the Giraffe', [16, 1.2, 4], '#f2c14e', 1.1, 2, { wants: 'Acacia Leaves', home: 'Giraffe Yard', speed: 3.6, roam: 1, hungryLine: 'Mmm… I only eat the FRESHEST leaves. From up high. Very high. 🌿', happyLine: 'Ooh, fresh acacia! 🌿 Lead the way!', homeLine: 'Ahh, my yard. Thank you!' }, 'Help Gigi', { pattern: 'dots', tiling: 2 });
  solid(s, 'Neck', 'cylinder', [0, 1.9, 0.3], [0.35, 2.4, 0.35], '#f2c14e', { collider: false, parent: gigi.id, pattern: 'dots', rot: [12, 0, 0] });
  solid(s, 'Head', 'sphere', [0, 3.1, 0.6], [0.55, 0.5, 0.85], '#f2c14e', { collider: false, parent: gigi.id });
  solid(s, 'Horn L', 'cylinder', [-0.15, 3.45, 0.5], [0.08, 0.35, 0.08], '#8a5a3c', { collider: false, parent: gigi.id });
  solid(s, 'Horn R', 'cylinder', [0.15, 3.45, 0.5], [0.08, 0.35, 0.08], '#8a5a3c', { collider: false, parent: gigi.id });
  eyes(gigi.id, 3.2, 0.95, 0.2, 0.13);
  // 🐘 Ellie the elephant: wants a water bucket
  const ellie = beast('Ellie the Elephant', [-3, 1.5, -18], '#9e9ea7', 1.5, 6, { wants: 'Water Bucket', home: 'Elephant House', speed: 2.8, roam: 0.8, hungryLine: 'Hrrrmm… so THIRSTY. A bucket of water would be lovely. 💧', happyLine: 'SPLASH! 💧 Thank you! I\'ll follow you!', homeLine: 'Toot toot! Home at last!' }, 'Help Ellie');
  solid(s, 'Ear L', 'sphere', [-0.65, 0.5, 0.1], [0.15, 1, 0.9], '#b8b8c2', { collider: false, parent: ellie.id });
  solid(s, 'Ear R', 'sphere', [0.65, 0.5, 0.1], [0.15, 1, 0.9], '#b8b8c2', { collider: false, parent: ellie.id });
  solid(s, 'Trunk', 'cylinder', [0, 0, 0.6], [0.22, 1.2, 0.22], '#9e9ea7', { collider: false, parent: ellie.id, rot: [20, 0, 0] });
  eyes(ellie.id, 0.55, 0.42, 0.22, 0.14);
  // 🐢 Tank the tortoise: wants lettuce (3 Zoo Tokens at the Snack Kiosk)
  const tank = beast('Tank the Tortoise', [44, 0.6, 10], '#6a994e', 0.55, 1.5, { wants: 'Lettuce', home: 'Tortoise Garden', speed: 2.4, roam: 0.6, hungryLine: 'Hello… there… young… one. Is that… lettuce? No? Oh. 🥬', happyLine: 'Lettuce! 🥬 I\'ll follow you… at top speed!', homeLine: 'Home… already? That was… fast!' }, 'Help Tank');
  solid(s, 'Shell', 'sphere', [0, 0.2, 0], [1.9, 1.3, 2.1], '#386641', { collider: false, parent: tank.id, pattern: 'hex', tiling: 2 });
  solid(s, 'Head', 'sphere', [0, 0.1, 1.1], [0.6, 0.55, 0.7], '#a7c957', { collider: false, parent: tank.id });
  eyes(tank.id, 0.25, 1.35, 0.17, 0.14);
  // 🦁 Leo the lion cub: asleep in the Café, the music box wakes him up
  const leo = beast('Leo the Lion Cub', [-22, 0.8, -40], '#f4a259', 0.6, 1, { wants: 'Music Box', home: 'Lion Den', speed: 3.8, roam: 0, hungryLine: 'Zzz… 💤 (Leo is fast asleep. Some music might wake him up!)', happyLine: '🎵 *yawn* …I\'m awake! Let\'s go home!', homeLine: 'Rawr! (a tiny, happy rawr)' }, 'Wake Leo');
  solid(s, 'Mane', 'sphere', [0, 0.6, 0.05], [1.4, 1.3, 1], '#9c6644', { collider: false, parent: leo.id });
  solid(s, 'Face', 'sphere', [0, 0.6, 0.35], [0.9, 0.85, 0.6], '#f4a259', { collider: false, parent: leo.id });
  solid(s, 'Nose', 'sphere', [0, 0.5, 0.68], [0.22, 0.15, 0.1], '#3d2b1f', { collider: false, parent: leo.id });
  eyes(leo.id, 0.75, 0.62, 0.2, 0.14);

  /* ---------- people */
  const mo = obj(s, 'Zookeeper Mo', [mr('capsule', '#2a9d8f', { style: 'toon' }), col({ shape: 'capsule' }), { type: 'Interactable', prompt: 'Talk to Mo', range: 3 }, scr(keeper)], { position: [4, 1, -44], rotation: [0, 200, 0] }, { tag: 'NPC' });
  solid(s, 'Hat', 'cylinder', [0, 1.05, 0], [1.1, 0.12, 1.1], '#e9c46a', { parent: mo.id, collider: false });
  solid(s, 'Hat Top', 'cylinder', [0, 1.25, 0], [0.7, 0.35, 0.7], '#e9c46a', { parent: mo.id, collider: false });
  eyes(mo.id, 0.55, 0.42, 0.2, 0.18);
  const sn = obj(s, 'Inspector Snoot', [mr('capsule', '#3d405b', { style: 'toon' }), col({ shape: 'capsule' }), { type: 'Rigidbody', mass: 3, friction: 0, freezeRotation: [true, true, true], drag: 0 }, scr(insp)], { position: [0, 1, -59], scale: [1.1, 1.1, 1.1] }, { tag: 'Enemy' });
  solid(s, 'Bowler Hat', 'cylinder', [0, 1.1, 0], [0.8, 0.4, 0.8], '#14213d', { parent: sn.id, collider: false });
  solid(s, 'Hat Brim', 'cylinder', [0, 0.92, 0], [1.2, 0.06, 1.2], '#14213d', { parent: sn.id, collider: false });
  solid(s, 'Clipboard', 'cube', [0.55, 0.1, 0.4], [0.5, 0.7, 0.06], '#ffffff', { parent: sn.id, collider: false, rot: [-20, 0, 0] });
  solid(s, 'Monocle', 'torus', [0.2, 0.55, 0.47], [0.25, 0.25, 0.25], '#ffd166', { parent: sn.id, collider: false, style: 'gold' });
  eyes(sn.id, 0.55, 0.42, 0.2, 0.18);

  /* ---------- player, HUD, game manager */
  const pl = obj(s, 'Player', [mr('capsule', '#ff4f5a', { style: 'toon' }), { type: 'PlayerController', view: 'first', walkSpeed: 4.4, runSpeed: 7.8, jumpHeight: 1.3 }, { type: 'Inventory' }], { position: [0, 1, -46], rotation: [0, 0, 0] }, { tag: 'Player' });
  eyes(pl.id, 0.55, 0.42, 0.2, 0.18);
  obj(s, 'Game Manager', [scr(gm), { type: 'Minimap', corner: 'bottom-right', size: 160 }, { type: 'Achievements', list: [
    { name: 'First rescue', desc: 'Bring an animal home', icon: '🐾', when: 'animal home' },
    { name: 'Code cracker', desc: 'Open the Food Shed', icon: '🔢', when: 'shed open' },
    { name: 'Zoo hero', desc: 'Bring every animal home', icon: '🏆', when: 'won' }] }]);
  ui(s, 'AnimalsText', '🐾 Animals home: 0 / 7', 'top-left', 22, 20, 28);
  ui(s, 'GoalText', 'Win over the 7 escaped animals and lead them home! Talk to Zookeeper Mo (E) for hints.', 'bottom', 0, 64, 17, { font: 'clean' });

  /* ---------- sticky notes for you (only in the editor, players never see them) */
  s.notes = [
    { p: [11, 2.5, 10], text: '🐊 Empty pen! Make a new animal here: duplicate any animal, change its "wants" and "home" variables, and rename this pen.', color: '#ffe066' },
    { p: [-40, 5, 40], text: '🦎 The Reptile House is waiting for you: remove the Boards, add tanks, snakes, a frog that hops away…', color: '#b2f2bb' },
    { p: [0, 3, -42], text: '💡 Zookeeper Mo\'s hints are a list in his script. Add one for every animal you make!', color: '#a5d8ff' },
    { p: [0, 4, 0], text: '🚂 Idea: a zoo train that drives around the big loop path (try the Vehicle part).', color: '#ffc9c9' }
  ];
  p.notes = 'Zoo Breakout ideas: a crocodile in the empty pen, the Reptile House, a timer until the zoo opens, a zoo train, feeding time mini-games, visitors after you win. Every animal uses the same "Animal" script: change its variables to make a new one.';
  p.game = { theme: { font: 'Baloo 2', titleFont: 'Bangers', accent: '#2a9d8f', panel: '#1b4332', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '🍦 Snack break', key: 'p', restart: true, settings: true, saves: true }, save: { enabled: true, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true } };
  return p;
}

TP.list.push({ id: 'zoo', name: 'Zoo Breakout', tag: 'Full game · Puzzles', blurb: 'A storm opened every gate at Sunny Paws Zoo and 7 animals escaped! Win each one over (a fish for the penguin, a banana for the monkey, music to wake the lion cub…), crack the Food Shed code and lead them home before Inspector Snoot closes the zoo. Simple like Schoolyard Scramble, with LOTS of room to build on: an empty pen, a Reptile House to finish, and one Animal script every animal shares.', build: zooBreakout });
})();
