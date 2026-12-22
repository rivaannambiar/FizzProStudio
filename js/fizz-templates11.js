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
# Every gate swung open… and 4 animals escaped!
# The zoo opens in the morning. Win each animal over and lead it back to its pen.
# Zookeeper Mo at the entrance gives hints (press E to talk to him).
global rescued = 0
total = 4

# TODO a timer: the zoo opens at 9:00, can you beat the clock?
# IDEA new animals for the empty pens: a giraffe, a lion cub, a tortoise… (see the sticky notes!)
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
    if following and distanceTo(find(home)) < 7.5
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
hints = ["Kiki the parrot is on the Gift Shop roof. There's a ladder round the back!", "Kiki keeps shouting the Food Shed code. Listen to her!", "Penguins love fish and monkeys love bananas. Both are in the Food Shed.", "Ellie the elephant is thirsty. Fill a bucket at the water pump by the pond.", "Lead each animal back to its own pen. Watch out for Inspector Snoot!"]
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
    goTo (0, 1, -72)
    playSound "whoosh"
    showMessage "🕵️ Inspector Snoot is here! Don't let him catch you!", 3
    wander 1.6, 35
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
            wander 1.6, 35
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
  const keeper = script(p, 'Zookeeper Mo', KEEPER), insp = script(p, 'Inspector Snoot', INSPECTOR), pump = script(p, 'Water Pump', PUMP), fount = script(p, 'Fountain', FOUNTAIN);

  obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#fff1dc', brightness: 1, shadows: true }], { position: [0, 20, 0], rotation: [52, 30, 0] });
  solid(s, 'Ground', 'plane', [0, 0, 0], [220, 1, 220], '#6fbf4f', { pattern: 'grass', tiling: 0.2 });

  /* ---------- paths: the big loop, the entrance path and paths out to the buildings */
  const paths = group(s, 'Paths', [0, 0, 0]);
  const P = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#e2cfa8', { pattern: 'tiles', tiling: 0.5, collider: false, parent: paths.id });
  P('Loop North', [0, 0.02, 22], [50, 0.04, 5]); P('Loop South', [0, 0.02, -22], [50, 0.04, 5]);
  P('Loop West', [-22, 0.02, 0], [5, 0.04, 49]); P('Loop East', [22, 0.02, 0], [5, 0.04, 49]);
  P('Entrance Path', [0, 0.02, -36], [6, 0.04, 26]);
  P('Shed Path', [-18, 0.02, 32], [4, 0.04, 16]); P('Shop Path', [18, 0.02, 32], [4, 0.04, 16]);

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
  const penGiraffe = pen('Empty Pen 1', 36, 26, 14, 12, ['#e9d29a', 'sand'], '#c08a52', 'W');
  solid(s, 'Leaf Feeder Pole', 'cylinder', [3, 2.5, 2], [0.3, 5, 0.3], '#8a5a3c', { parent: penGiraffe.id });
  solid(s, 'Leaf Feeder', 'cube', [3, 4.8, 2], [1.4, 0.6, 1.4], '#4fb84a', { parent: penGiraffe.id, collider: false });
  pen('Empty Pen 2', 32, -36, 12, 10, ['#7cc35a', 'grass'], '#b5835a', 'N');
  pen('Empty Pen 3', -39, -4, 14, 14, ['#d4a373', 'sand'], '#9c6644', 'E');
  const penEle = pen('Elephant House', 39, -4, 16, 14, ['#b59b7a', 'sand'], '#7d6f62', 'W');
  solid(s, 'Elephant Roof', 'cube', [2, 4.5, 0], [10, 0.4, 12], '#6d6875', { parent: penEle.id, collider: false });
  solid(s, 'Roof Post 1', 'cylinder', [-2.8, 2.25, -5.5], [0.4, 4.5, 0.4], '#6d6875', { parent: penEle.id });
  solid(s, 'Roof Post 2', 'cylinder', [-2.8, 2.25, 5.5], [0.4, 4.5, 0.4], '#6d6875', { parent: penEle.id });
  solid(s, 'Elephant Bath', 'cylinder', [-3, 0.1, 0], [4, 0.1, 4], '#2f8fd8', { style: 'water', parent: penEle.id, collider: false });
  const penBird = pen('Bird Aviary', -32, -36, 12, 10, ['#cfe8c8', 'grass'], '#cfd6dd', 'N');
  solid(s, 'Aviary Dome', 'sphere', [0, 1.5, 0], [12, 7, 10], '#cfeaff', { style: 'glass', opacity: 0.18, parent: penBird.id, collider: false });
  solid(s, 'Perch', 'cylinder', [0, 2.2, 0], [0.15, 3, 0.15], '#8a5a3c', { parent: penBird.id, rot: [0, 0, 90] });

  /* ---------- 🆕 room to build: empty pens and a Reptile House */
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
  // Gift Shop (Kiki is on the roof, the ladder is round the back)
  const shop = group(s, 'Gift Shop', [18, 0, 44]);
  const GW = (n, pos, sc) => solid(s, n, 'cube', pos, sc, '#ff8fab', { pattern: 'bricks', tiling: 0.8, parent: shop.id });
  GW('Shop Back', [0, 2, 3.5], [10, 4, 0.4]); GW('Shop Left', [-5, 2, 0], [0.4, 4, 7]); GW('Shop Right', [5, 2, 0], [0.4, 4, 7]);
  GW('Shop Front L', [-3.3, 2, -3.5], [3.4, 4, 0.4]); GW('Shop Front R', [3.3, 2, -3.5], [3.4, 4, 0.4]); GW('Shop Front Top', [0, 3.5, -3.5], [3.2, 1, 0.4]);
  solid(s, 'Shop Roof', 'cube', [0, 4.2, 0], [10.6, 0.4, 7.6], '#c9184a', { parent: shop.id });
  solid(s, 'Roof Ladder', 'cube', [3.5, 2.2, 3.9], [0.9, 4.4, 0.2], '#8a5a3c', { pattern: 'planks', parent: shop.id, extra: [{ type: 'Ladder' }] });
  solid(s, 'Shop Counter', 'cube', [0, 0.55, 1.5], [5, 1.1, 1], '#ffc8dd', { parent: shop.id });
  solid(s, 'Plush Lion', 'sphere', [-3.5, 0.5, 2], [0.9, 0.9, 0.9], '#f4a259', { parent: shop.id });
  solid(s, 'Plush Penguin', 'capsule', [-3.5, 0.6, 0.5], [0.5, 0.6, 0.5], '#1d1d2b', { parent: shop.id });
  /* ---------- decoration: trees, benches, lamps */
  [[-48, -48], [48, -48], [-48, 12], [48, 14], [-14, 14], [-14, -12], [14, -12], [-30, 10], [30, 10], [-8, 48], [8, 48], [30, 48], [-30, 48], [-48, -20], [48, -22]].forEach(([x, z], i) => tree(s, x, z, 4 + (i % 3)));
  [[-26, -8], [26, 8], [-6, -26], [6, 26], [-26, 14], [26, -14]].forEach(([x, z], i) => solid(s, 'Bench', 'cube', [x, 0.35, z], i % 2 ? [0.9, 0.2, 3] : [3, 0.2, 0.9], '#a8744a', { pattern: 'planks' }));
  [[-19, -19], [19, -19], [-19, 19], [19, 19]].forEach(([x, z]) => { solid(s, 'Lamp Post', 'cylinder', [x, 2, z], [0.2, 4, 0.2], '#333333', { style: 'metal' }); solid(s, 'Lamp', 'sphere', [x, 4.1, z], [0.6, 0.6, 0.6], '#fff3b0', { style: 'glow', collider: false }); });
  solid(s, 'Trash Bin', 'cylinder', [3.5, 0.6, -30], [0.9, 1.2, 0.9], '#2a9d8f', { style: 'shiny' });

  /* ---------- 🐾 the 4 escaped animals: same script, different variables */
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
  // 🐘 Ellie the elephant: wants a water bucket
  const ellie = beast('Ellie the Elephant', [-3, 1.5, -18], '#9e9ea7', 1.5, 6, { wants: 'Water Bucket', home: 'Elephant House', speed: 2.8, roam: 0.8, hungryLine: 'Hrrrmm… so THIRSTY. A bucket of water would be lovely. 💧', happyLine: 'SPLASH! 💧 Thank you! I\'ll follow you!', homeLine: 'Toot toot! Home at last!' }, 'Help Ellie');
  solid(s, 'Ear L', 'sphere', [-0.65, 0.5, 0.1], [0.15, 1, 0.9], '#b8b8c2', { collider: false, parent: ellie.id });
  solid(s, 'Ear R', 'sphere', [0.65, 0.5, 0.1], [0.15, 1, 0.9], '#b8b8c2', { collider: false, parent: ellie.id });
  solid(s, 'Trunk', 'cylinder', [0, 0, 0.6], [0.22, 1.2, 0.22], '#9e9ea7', { collider: false, parent: ellie.id, rot: [20, 0, 0] });
  eyes(ellie.id, 0.55, 0.42, 0.22, 0.14);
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
  ui(s, 'AnimalsText', '🐾 Animals home: 0 / 4', 'top-left', 22, 20, 28);
  ui(s, 'GoalText', 'Win over the 4 escaped animals and lead them home! Talk to Zookeeper Mo (E) for hints.', 'bottom', 0, 64, 17, { font: 'clean' });

  /* ---------- sticky notes for you (only in the editor, players never see them) */
  s.notes = [
    { p: [36, 2.5, 26], text: '🦒 Empty pen! Make a new animal here: duplicate any animal, change its "wants" and "home" variables, and rename this pen.', color: '#ffe066' },
    { p: [32, 2.5, -36], text: '🐢 Another empty pen. A slow tortoise? A sleepy lion cub? A giraffe that needs leaves from up high?', color: '#ffe066' },
    { p: [-39, 2.5, -4], text: '🦁 Empty pen 3. Rename it to whatever animal you make (the animal\'s "home" must match the name).', color: '#ffe066' },
    { p: [-40, 5, 40], text: '🦎 The Reptile House is waiting for you: remove the Boards, add tanks, snakes, a frog that hops away…', color: '#b2f2bb' },
    { p: [0, 3, -42], text: '💡 Zookeeper Mo\'s hints are a list in his script. Add one for every animal you make!', color: '#a5d8ff' },
    { p: [0, 4, 0], text: '🚂 Idea: a zoo train that drives around the big loop path (try the Vehicle part).', color: '#ffc9c9' }
  ];
  /* ---------- a BIG zoo: spread everything out, leaving lots of open space to build in */
  const BIG = 1.6;
  for (const o of s.objects) {
    if (o.parent || !o.transform) continue;
    const t = o.transform, n = o.name;
    if (n === 'Ground' || n === 'Sun' || n === 'Game Manager' || o.components.some(c => c.type === 'UIText')) continue;
    if (n === 'Paths' || n === 'Zoo Fence' || n === 'Pond') { t.scale = [BIG, 1, BIG]; continue; }
    if (n === 'Entrance Arch') t.scale = [BIG, 1, 1];
    t.position = [t.position[0] * BIG, t.position[1], t.position[2] * BIG];
  }
  for (const nt of s.notes) nt.p = [nt.p[0] * BIG, nt.p[1], nt.p[2] * BIG];

  /* ---------- scenery so the big zoo feels alive (just looks: no scripts, nothing to do) */
  const deco = group(s, 'Scenery', [0, 0, 0]);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // places to keep clear: paths, pens, buildings, the pond (x1, z1, x2, z2)
  const keep = [[-39, -39, 39, -31], [-39, 31, 39, 39], [-39, -39, -31, 39], [31, -39, 39, 39], [-6, -84, 6, -31], [-32, 38, -26, 62], [26, 38, 32, 62],
    [-66, 33, -48, 50], [-10, 56, 10, 72], [48, 33, 67, 50], [52, -14, 72, 2], [43, -65, 60, -50], [-71, -15, -53, 2], [-60, -65, -42, -50],
    [-35, 64, -22, 77], [20, 63, 38, 78], [-72, 60, -55, 77], [-17, -81, -8, -72], [-16, -16, 16, 16], [10, -86, 22, -70], [-30, -60, -14, -44], [12, -60, 30, -44]];
  const free = (x, z, r) => Math.abs(x) < 80 - r && Math.abs(z) < 80 - r && !keep.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
  const spot = (r, tries) => { for (let i = 0; i < (tries || 40); i++) { const x = (rnd() * 2 - 1) * 78, z = (rnd() * 2 - 1) * 78; if (free(x, z, r)) { keep.push([x - r, z - r, x + r, z + r]); return [x, z]; } } return null; };
  const D = (n, shape, pos, sc, color, o) => solid(s, n, shape, pos, sc, color, Object.assign({ parent: deco.id }, o || {}));
  // tree groves
  for (let g = 0; g < 9; g++) { const c = spot(6); if (!c) continue; const n = 3 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) { const x = c[0] + (rnd() * 2 - 1) * 5, z = c[1] + (rnd() * 2 - 1) * 5; tree(s, x, z, 3.5 + rnd() * 3, deco.id); } }
  for (let i = 0; i < 14; i++) { const c = spot(2.5); if (c) tree(s, c[0], c[1], 3.5 + rnd() * 2.5, deco.id); }
  // bushes and rocks
  const bushC = ['#3f9e3f', '#4fb84a', '#2f8a3a', '#5bbf5b'];
  for (let i = 0; i < 40; i++) { const c = spot(1.4); if (!c) continue; const sz = 1 + rnd() * 1.4; D('Bush', 'sphere', [c[0], sz * 0.35, c[1]], [sz * 1.3, sz * 0.9, sz * 1.2], bushC[i % 4], { style: 'toon', collider: false }); if (rnd() < 0.5) D('Bush', 'sphere', [c[0] + sz * 0.7, sz * 0.25, c[1] + 0.3], [sz * 0.9, sz * 0.6, sz * 0.9], bushC[(i + 1) % 4], { style: 'toon', collider: false }); }
  for (let i = 0; i < 16; i++) { const c = spot(1.5); if (!c) continue; const sz = 0.8 + rnd() * 1.6; D('Rock', 'sphere', [c[0], sz * 0.25, c[1]], [sz * 1.4, sz * 0.8, sz * 1.1], '#9a9390', { pattern: 'stone' }); }
  // flower beds at the loop corners and along the paths
  const flowerC = ['#ff6b9a', '#ffd166', '#c77dff', '#ff8c42', '#ffffff'];
  [[-31, -31], [31, -31], [-31, 31], [31, 31]].forEach(([x, z], i) => { D('Flower Bed', 'cylinder', [x - Math.sign(x) * 3, 0.2, z - Math.sign(z) * 3], [4, 0.4, 4], '#6b4f3a', { collider: false }); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; D('Flowers', 'sphere', [x - Math.sign(x) * 3 + Math.cos(a) * 1.2, 0.55, z - Math.sign(z) * 3 + Math.sin(a) * 1.2], [0.6, 0.45, 0.6], flowerC[(k + i) % 5], { style: 'toon', collider: false }); } });
  for (let i = 0; i < 12; i++) { const c = spot(1.6); if (!c) continue; D('Flower Patch', 'cube', [c[0], 0.08, c[1]], [2.6, 0.16, 1.4], '#6b4f3a', { collider: false }); for (let k = 0; k < 4; k++) D('Flowers', 'sphere', [c[0] - 0.9 + k * 0.6, 0.35, c[1] + (k % 2 ? 0.3 : -0.3)], [0.45, 0.35, 0.45], flowerC[(i + k) % 5], { style: 'toon', collider: false }); }
  // hedges along the entrance path, and around the pond plaza
  for (let z = -76; z <= -44; z += 8) [-6.5, 6.5].forEach(x => D('Hedge', 'cube', [x, 0.5, z], [1.2, 1, 6], '#2f8a3a', { pattern: 'grass', style: 'toon' }));
  for (let k = 0; k < 12; k++) { if (k === 9) continue; const a = k / 12 * Math.PI * 2; D('Plaza Hedge', 'cube', [Math.cos(a) * 18, 0.45, Math.sin(a) * 18], [1, 0.9, 5], '#3f9e3f', { style: 'toon', rot: [0, -a * 180 / Math.PI, 0] }); }
  // more lamps along the big loop
  for (let t = -28; t <= 28; t += 14) { [[t, -40], [t, 40], [-40, t], [40, t]].forEach(([x, z]) => { D('Lamp Post', 'cylinder', [x, 2, z], [0.2, 4, 0.2], '#333333', { style: 'metal' }); D('Lamp', 'sphere', [x, 4.1, z], [0.6, 0.6, 0.6], '#fff3b0', { style: 'glow', collider: false }); }); }
  // signposts where the paths meet
  [[-35, -35], [35, -35], [-35, 35], [35, 35], [0, -35]].forEach(([x, z], i) => { const sx = x + (x ? Math.sign(x) * 5.5 : 5.5), sz = z + Math.sign(z) * 5.5; D('Signpost', 'cylinder', [sx, 1.4, sz], [0.18, 2.8, 0.18], '#8a5a3c'); D('Sign Arrow', 'cube', [sx + 0.5, 2.4, sz], [1.3, 0.35, 0.08], ['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#f4a261'][i], { collider: false }); D('Sign Arrow', 'cube', [sx - 0.5, 1.95, sz], [1.3, 0.35, 0.08], ['#2a9d8f', '#e9c46a', '#e76f51', '#f4a261', '#264653'][i], { collider: false, rot: [0, 90, 0] }); });
  // a picnic spot and a bandstand near the entrance
  [[-22, -48], [-17, -54], [-24, -56]].forEach(([x, z]) => { D('Picnic Table', 'cube', [x, 0.75, z], [2.4, 0.12, 1.2], '#b08968', { pattern: 'planks' }); D('Picnic Bench', 'cube', [x, 0.4, z - 1], [2.4, 0.1, 0.4], '#b08968', { pattern: 'planks' }); D('Picnic Bench', 'cube', [x, 0.4, z + 1], [2.4, 0.1, 0.4], '#b08968', { pattern: 'planks' }); D('Table Leg', 'cube', [x, 0.37, z], [0.2, 0.74, 0.8], '#7f5539', { collider: false }); D('Parasol Pole', 'cylinder', [x, 1.6, z], [0.08, 1.8, 0.08], '#dddddd', { collider: false }); D('Parasol', 'cone', [x, 2.6, z], [2.6, 0.6, 2.6], ['#ff6b6b', '#4ecdc4', '#ffe66d'][Math.abs(x + z) % 3], { collider: false }); });
  D('Bandstand Floor', 'cylinder', [21, 0.25, -52], [7, 0.5, 7], '#e9d8a6', { pattern: 'planks' });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; D('Bandstand Post', 'cylinder', [21 + Math.cos(a) * 3.1, 1.75, -52 + Math.sin(a) * 3.1], [0.2, 2.5, 0.2], '#ffffff'); }
  D('Bandstand Roof', 'cone', [21, 3.6, -52], [8, 1.6, 8], '#e76f51', { collider: false });
  // bins and a few extra benches by the paths
  [[-26, -42], [26, 42], [42, -20], [-42, 20], [8, -42]].forEach(([x, z], i) => D('Trash Bin', 'cylinder', [x, 0.6, z], [0.8, 1.2, 0.8], i % 2 ? '#2a9d8f' : '#e76f51', { style: 'shiny' }));
  [[-14, -42], [14, 42], [42, 14], [-42, -14], [14, -42], [-14, 42]].forEach(([x, z]) => D('Bench', 'cube', [x, 0.35, z], Math.abs(x) > 30 ? [0.9, 0.2, 3] : [3, 0.2, 0.9], '#a8744a', { pattern: 'planks' }));
  p.notes = 'Zoo Breakout ideas: new animals for the 3 empty pens, the Reptile House, a timer until the zoo opens, a zoo train, feeding time mini-games, visitors after you win. Every animal uses the same "Animal" script: change its variables to make a new one.';
  p.game = { theme: { font: 'Baloo 2', titleFont: 'Bangers', accent: '#2a9d8f', panel: '#1b4332', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '🍦 Snack break', key: 'p', restart: true, settings: true, saves: true }, save: { enabled: true, slots: 3, autosave: false }, mobile: { mode: 'auto', look: true, run: true } };
  return p;
}

TP.list.push({ id: 'zoo', name: 'Zoo Breakout', tag: 'Full game · Puzzles', blurb: 'A storm opened every gate at Sunny Paws Zoo and 4 animals escaped! Win each one over (a fish for the penguin, a banana for the monkey, water for the elephant), crack the Food Shed code and lead them home before Inspector Snoot closes the zoo. Simple like Schoolyard Scramble, on a BIG map with lots of room to build: 3 empty pens, a Reptile House to finish, and one Animal script every animal shares.', build: zooBreakout });
})();
