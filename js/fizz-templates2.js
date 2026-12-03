/*!
 * Fizz Studio — more starter projects (v2)
 * School horror, island survival, village RPG, office, robot shooter,
 * chess club, Flappy-style 2D, and a kart race. All original, all free.
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz.Util, TP = Fizz.Templates;
const Lib = () => Fizz.Library;
const building = B => Fizz.Tools.building(B);

function project(name) { return { fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} }; }
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
function script(p, name, code) { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; }
const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
const M = (shape, color, o) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'standard' }, o || {});
function obj(s, name, comps, t, extra) { const o = Object.assign(Fizz.newObject(name, comps, t), extra || {}); s.objects.push(o); return o; }
function solid(s, name, shape, pos, scale, color, o) {
  o = o || {};
  const comps = [M(shape, color, { pattern: o.pattern || 'none', style: o.style || 'standard', tiling: o.tiling || 1, opacity: o.opacity === undefined ? 1 : o.opacity, texture: o.texture || null })];
  if (o.collider !== false) comps.push({ type: 'Collider', isTrigger: !!o.trigger });
  if (o.rb) comps.push(Object.assign({ type: 'Rigidbody' }, o.rb));
  if (o.script) comps.push(scr(o.script, o.vars));
  if (o.comps) comps.push(...o.comps);
  return obj(s, name, comps, { position: pos, scale, rotation: o.rot || [0, 0, 0] }, { tag: o.tag || '', parent: o.parent || null, active: o.active !== false });
}
/** Put a list of library objects into a scene, moving the top ones by (x, y, z). */
function place(s, list, at, opts) {
  opts = opts || {};
  for (const o of list) {
    if (!o.parent) { const p = o.transform.position; o.transform.position = [p[0] + at[0], p[1] + (at[1] || 0), p[2] + at[2]]; if (opts.rotY !== undefined) o.transform.rotation = [o.transform.rotation[0], opts.rotY, o.transform.rotation[2]]; if (opts.name) o.name = opts.name; }
    s.objects.push(o);
  }
  return list[0];
}
const comp = (o, type) => o.components.find(c => c.type === type);
const prefab = id => Lib().prefab(id);
const ch = (id, opts) => Lib().characterObjects(id, opts || {});
function sun(s, rot, color, b) { return obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: color || '#fff1dc', brightness: b === undefined ? 1 : b, shadows: true }], { position: [0, 20, 0], rotation: rot || [50, 35, 0] }); }
function ui(s, name, text, anchor, ox, oy, size, extra) { return obj(s, name, [Object.assign({ type: 'UIText', text, anchor, offsetX: ox, offsetY: oy, fontSize: size || 26, color: '#ffffff', font: 'bubbly', background: true }, extra || {})]); }
function fpPlayer(s, pos, rotY, pc, extra) {
  const p = obj(s, 'Player', [M('capsule', '#ff4f5a', { style: 'toon' }), Object.assign({ type: 'PlayerController', view: 'first' }, pc || {})].concat(extra || []), { position: pos, rotation: [0, rotY || 0, 0] }, { tag: 'Player' });
  return p;
}
function charPlayer(s, id, pos, view, pcOver, extra) {
  const list = ch(id, { as: 'player' });
  const root = list[0];
  Object.assign(comp(root, 'PlayerController'), { view: view || 'third' }, pcOver || {});
  if (extra) root.components.push(...extra);
  place(s, list, pos);
  return root;
}
function shot(s, name, pos) { return obj(s, name, [{ type: 'Camera', main: false, fov: 60 }], { position: pos }); }

/* =================================================================
 * Grinner's School — school horror (the featured starter)
 * ================================================================= */
TP.list.unshift({ id: 'horror', name: "Grinner's School", tag: 'School', blurb: 'Night at school. Collect 8 bananas, hide in lockers, crack the keypad code and escape through Room 13 before the Grinner catches you.', build: () => {
  const p = project("Grinner's School");
  const s = scene(p, 'School', { sky: 'night', fog: true, fogDistance: 40, ambient: 0.38, transition: 'fade' });
  const game = script(p, 'Game', `# Grinner's School: the rules of the game.
global bananas = 0
total = 8

when start
    playMusic "horror", 0.6
    wait 6
    showMessage "Press F for your flashlight", 3
end

when message "picked up Banana"
    bananas = bananas + 1
    BananaText.text = "Bananas: {bananas} / {total}"
    flickerLights 1.2
    if bananas == 4
        playSound "growl"
        showMessage "It heard you...", 2
        Grinner.aiState "Search"
    end
    if bananas >= total
        open ExitDoor
        playMusic "chase", 0.5
        showMessage "ROOM 13 IS OPEN! RUN!", 3
        GoalText.text = "Get to Room 13 (east end)!"
    end
end

when message "player hid"
    GoalText.text = "Shh... wait until it leaves (E to get out)"
end

when message "player came out"
    GoalText.text = "Find all the bananas!"
end
`);
  const exit = script(p, 'Escape Zone', `# Walking in here wins the game.
when touch "Player"
    burst "confetti"
    win "You escaped Grinner's School!"
end
`);
  // the building: a hallway with classrooms on both sides
  const W = 40, D = 16;
  const b = building({ name: 'School', width: W, depth: D, floors: 1, height: 3.2, wall: '#c9d8c2', wallPattern: 'none', floor: '#d8d2c4', floorPattern: 'tiles', roof: 'flat', roofColor: '#3a3a46', windows: false, door: true, rooms: 'school', lights: true });
  let li = 0;
  for (const o of b) {
    if (o.name === 'Locker') {
      if (o.transform.position[2] > 0) o.transform.rotation = [0, 180, 0];
      o.components.push(Fizz.makeComponent('HidingSpot', { style: 'locker' }));
    }
    if (o.name === 'Ceiling Light') { const lc = comp(o, 'Light'); lc.brightness = 0.55; lc.flicker = ['none', 'scary', 'none', 'broken', 'dying'][li++ % 5]; }
    if (o.name === 'Front Door') { Object.assign(comp(o, 'Door'), { locked: true, lockedText: 'The front door is chained shut. Find another way out...' }); o.name = 'Front Door'; }
    if (o.name === 'Roof') o.components[0].color = '#2a2a32';
  }
  s.objects.push(...b);
  const rw = W / 6, door = (side, i) => -W / 2 + (i + 0.5) * rw + side * rw * 0.25, cx = i => -W / 2 + (i + 0.5) * rw;
  // Room 13 (the way out) and the janitor's closet (keypad)
  solid(s, 'ExitDoor', 'cube', [door(1, 5), 1.1, 1.5], [1.2, 2.2, 0.1], '#b0303b', { pattern: 'planks', comps: [Fizz.makeComponent('Door', { locked: true, lockedText: 'ROOM 13. Locked. Collect all 8 bananas!', sound: 'creak' })] });
  solid(s, 'Escape Zone', 'cube', [cx(5), 1, 5.2], [4, 2, 3.5], '#7dff8a', { style: 'glow', opacity: 0.25, trigger: true, script: exit });
  solid(s, 'Closet Door', 'cube', [door(-1, 0), 1.1, -1.5], [1.2, 2.2, 0.1], '#6b6f76', { style: 'metal', comps: [Fizz.makeComponent('Door', { locked: true, kind: 'slide', slide: 1.1, lockedText: 'Locked. There is a keypad next to it.', sound: 'unlock' })] });
  place(s, prefab('keypad'), [door(-1, 0) + 1.05, 0, -1.42], { name: 'Closet Keypad' });
  const kp = s.objects.find(o => o.name === 'Closet Keypad'); Object.assign(comp(kp, 'Keypad'), { code: '4127', target: 'Closet Door', style: 'rusted', title: "Janitor's closet" });
  // the note with the code
  const note = place(s, prefab('note'), [cx(2), 0.92, 7.1], { name: 'Note' });
  Object.assign(comp(note, 'Popup'), { title: 'Crumpled note', text: "I keep the spare bananas in my closet.\nThe code is 4 1 2 7.\nDON'T let IT see you.\n— the janitor", style: 'paper' });
  // bananas
  const spots = [[cx(0) + 0.6, -4.75], [cx(0) - 0.6, -4.2], [cx(0), 4.75], [cx(1), 4.2], [cx(3), 4.75], [cx(2), -4.75], [cx(4), -4.4], [1.5, 0]];
  spots.forEach(([x, z]) => place(s, prefab('banana'), [x, 0, z]));
  // the Grinner: a flat 2D monster that always faces you
  const gr = place(s, prefab('sprite-monster'), [-12, 0, 0], { name: 'Grinner' });
  const brain = comp(gr, 'AIBrain');
  Object.assign(brain, { sight: 16, fov: 140, hearing: 9, turnSpeed: 8, start: 'Patrol', states: [
    { name: 'Patrol', action: 'wander', target: '', speed: 2.2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 5.4, anim: 'auto', text: '', rules: [{ when: 'touching', value: 0, then: 'jumpscare', to: 'The Grinner got you!' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }, { when: 'chance', value: 15, then: 'sound', to: 'growl' }] },
    { name: 'Search', action: 'investigate', target: '', speed: 3.2, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 8, then: 'goto', to: 'Patrol' }] }] });
  // creepy extras
  place(s, prefab('oldtv'), [cx(4), 0, 6.6], { rotY: 180 });
  place(s, prefab('poster'), [-W / 2 + 0.12, 0.1, 0], { rotY: 90 });
  place(s, prefab('candle'), [cx(5) - 1, 0.9, 7.1]);
  // player
  fpPlayer(s, [12, 1, 0], -90, { walkSpeed: 4, runSpeed: 7.5, jumpHeight: 1, flashlight: 'toggle', crawlSpeed: 2 }, [Fizz.makeComponent('Inventory', { slots: 5 })]);
  ui(s, 'BananaText', 'Bananas: 0 / 8', 'top-left', 22, 20, 26);
  ui(s, 'GoalText', 'Find all the bananas!', 'top-right', 22, 22, 18, { font: 'clean' });
  obj(s, 'Game', [scr(game)], { position: [0, 0, 0] });
  // intro cutscene
  shot(s, 'Shot Hall', [6, 2.4, 0.6]);
  shot(s, 'Shot Grinner', [-6.5, 1.8, 0.4]);
  p.cutscenes.push({ id: U.id('c'), name: 'Intro', bars: true, skippable: true, then: 'continue', blendBack: 0.8, steps: [
    { type: 'fade', to: 'black', seconds: 0 }, { type: 'camera', move: 'cut', camera: 'Shot Hall', target: 'Grinner', seconds: 0 },
    { type: 'fade', to: 'clear', seconds: 1.2 },
    { type: 'title', small: '', text: "GRINNER'S SCHOOL", seconds: 3.2, together: true },
    { type: 'camera', move: 'glide', camera: 'Shot Grinner', target: 'Grinner', seconds: 3, ease: 'ease in' },
    { type: 'sound', name: 'growl' }, { type: 'shake', strength: 0.15, seconds: 0.6 },
    { type: 'say', speaker: '', text: 'Collect 8 bananas. Hide in lockers. Don\'t let it catch you.', seconds: 2.5 },
    { type: 'camera', move: 'player', seconds: 1 }] });
  obj(s, 'Intro Trigger', [{ type: 'CutsceneTrigger', cutscene: 'Intro', trigger: 'start' }], { position: [0, 0, 0] });
  p.shot = { pos: [8, 2.2, 0], look: [-10, 1.2, 0] };
  return p;
} });
TP.featured = 'horror';

/* =================================================================
 * Island Survival — a Muck-style game
 * ================================================================= */
TP.list.push({ id: 'survival', name: 'Island Survival', tag: 'Survival', blurb: 'Chop trees, mine rocks, eat, drink, craft at the bench and survive the slimes that come out at night.', build: () => {
  const p = project('Island Survival');
  const s = scene(p, 'Island', { sky: 'day', fogDistance: 120, transition: 'fade' });
  const game = script(p, 'Survival', `# Island Survival: day, night, chopping, mining and crafting.
global day = 1
clock = 0
night = false

when start
    playMusic "rpg", 0.35
    showMessage "Survive! Chop trees (click), eat and drink.", 3
end

every 1 seconds
    clock = clock + 1
    if clock == 70 and not night
        night = true
        setSky "night"
        broadcast "monsters"
        showMessage "Night falls... the slimes are coming!", 3
        playMusic "battle", 0.4
    end
    if clock >= 110
        clock = 0
        night = false
        day = day + 1
        setSky "day"
        broadcast "monsters"
        DayText.text = "Day {day}"
        showMessage "You survived the night! Day {day}", 3
        playMusic "rpg", 0.35
    end
end

when message "Tree died"
    give "Wood", 3
    showMessage "+3 Wood", 1
end

when message "Rock died"
    give "Stone", 2
    showMessage "+2 Stone", 1
end

when message "drink water"
    addStat "Water", 35
    playSound "drink"
end
`);
  const bench = script(p, 'Crafting Bench', `# Press E at the bench to craft.
when interact
    pick = choose("Craft something", ["Campfire (5 Wood)", "Sword (3 Wood + 3 Stone)", "Nothing"])
    if pick == "Campfire (5 Wood)"
        if has("Wood", 5)
            take "Wood", 5
            spawn "Campfire", position + (3, 0, 0)
            showMessage "You built a campfire! Cook mushrooms on it.", 2
        else
            wood = itemCount("Wood")
            showMessage "You need 5 Wood (you have {wood})", 2
        end
    end
    if pick == "Sword (3 Wood + 3 Stone)"
        if has("Wood", 3) and has("Stone", 3)
            take "Wood", 3
            take "Stone", 3
            give "Sword"
            showMessage "You made a sword!", 2
        else
            showMessage "You need 3 Wood and 3 Stone", 2
        end
    end
end
`);
  const cook = script(p, 'Cooking', `# Press E at a campfire to cook a mushroom.
when interact
    if has("Mushroom")
        take "Mushroom"
        give "Cooked Meat"
        playSound "crackle"
        showMessage "Cooked! Right-click it in your hotbar to eat.", 2
    else
        say "Bring a mushroom to cook" for 2 seconds
    end
end
`);
  sun(s, [48, 30, 0]);
  solid(s, 'Ground', 'cylinder', [0, -0.5, 0], [150, 1, 150], '#6fbf4f', { pattern: 'grass', tiling: 0.12 });
  solid(s, 'Sea', 'cylinder', [0, -0.8, 0], [400, 0.2, 400], '#3a8fd8', { pattern: 'water', style: 'shiny', collider: false });
  for (const [x, z, sc] of [[30, 20, 16], [-34, -18, 20], [10, -40, 14]]) place(s, prefab('hill'), [x, 0, z]).transform.scale = [sc, sc * 0.5, sc];
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = rnd(12, 60);
    const t = place(s, prefab(i % 3 ? 'tree' : 'pine'), [Math.cos(a) * r, 0, Math.sin(a) * r]);
    t.name = 'Tree'; t.components.push(Fizz.makeComponent('Health', { max: 40, start: 40, onDeath: 'destroy', bar: true, sound: 'thud' }));
  }
  for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, r = rnd(10, 55); place(s, prefab('rock'), [Math.cos(a) * r, 0, Math.sin(a) * r]); }
  for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, r = rnd(6, 50); const bsh = place(s, prefab('bush'), [Math.cos(a) * r, 0, Math.sin(a) * r]); bsh.components.push({ type: 'Collider', isTrigger: true }, Fizz.makeComponent('Item', { name: 'Berries', amount: 3, icon: '🫐', use: 'eat', value: 8, prompt: 'Pick berries' })); }
  for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, r = rnd(6, 50); obj(s, 'Mushroom', [M('sprite', '#ffffff', { texture: 'builtin:mushroom' }), { type: 'Collider', isTrigger: true }, Fizz.makeComponent('Item', { name: 'Mushroom' })], { position: [Math.cos(a) * r, 0.35, Math.sin(a) * r], scale: [0.6, 0.6, 0.6] }); }
  // camp
  const fire = place(s, prefab('campfire'), [4, 0, 6]); fire.name = 'Campfire'; fire.components.push(scr(cook));
  solid(s, 'Crafting Bench', 'cube', [-4, 0.5, 6], [2, 1, 1], '#a8693a', { pattern: 'planks', script: bench });
  solid(s, 'Bench Top', 'cube', [-4, 1.05, 6], [2.2, 0.1, 1.2], '#c58b4e', { pattern: 'wood' });
  place(s, prefab('pond'), [-14, 0, -6]);
  obj(s, 'Pond Drink', [M('cylinder', '#5cc8ff', { opacity: 0.01 }), { type: 'Collider', isTrigger: true }, Fizz.makeComponent('Interactable', { prompt: 'Drink water', message: 'drink water', range: 3 })], { position: [-14, 0.1, -6], scale: [6, 0.2, 4] });
  // the night slimes (the hidden one is the template the spawners copy)
  const slime = ch('slime', { as: 'monster' });
  const sb = comp(slime[0], 'AIBrain');
  Object.assign(sb, { start: 'Hunt', sight: 30, states: [{ name: 'Hunt', action: 'chase', target: 'Player', speed: 3.4, anim: 'auto', text: '', rules: [] }] });
  slime[0].components.push(Fizz.makeComponent('Health', { max: 30, start: 30, onDeath: 'explode' }), Fizz.makeComponent('Damage', { amount: 8, hits: 'Player', knockback: 6 }));
  slime[0].active = false; slime[0].name = 'Slime';
  place(s, slime, [0, 0, -70]);
  for (const [x, z] of [[40, 0], [-40, 10], [0, 45], [5, -45]]) obj(s, 'Slime Spawner', [{ type: 'Spawner', what: 'Slime', every: 6, max: 3, radius: 4, start: 'message', message: 'monsters', randomTurn: true }], { position: [x, 1, z] });
  // you
  charPlayer(s, 'kid', [0, 0, 0], 'third', { walkSpeed: 5, runSpeed: 8.5 }, [Fizz.makeComponent('SurvivalStats'), Fizz.makeComponent('Inventory', { start: [{ item: 'Apple', amount: 2 }, { item: 'Water', amount: 1 }] }), Fizz.makeComponent('Weapon', { kind: 'melee', damage: 20, rate: 2.5, sound: 'punch', crosshair: false })]);
  ui(s, 'DayText', 'Day 1', 'top-right', 22, 20, 28);
  ui(s, 'HelpText', 'Click to chop/hit · Right-click eats the selected item · E to use · 1-9 pick items', 'top', 0, 18, 14, { font: 'clean' });
  obj(s, 'Survival Rules', [scr(game)], { position: [0, 0, 0] });
  return p;
} });

/* =================================================================
 * Village Quest — a small top-down RPG
 * ================================================================= */
TP.list.push({ id: 'rpg', name: 'Village Quest', tag: 'RPG', blurb: 'Talk to villagers, take a quest, fight slimes, buy potions, open a locked chest and find the lost cat.', build: () => {
  const p = project('Village Quest');
  const s = scene(p, 'Village', { sky: 'day', fogDistance: 150 });
  const game = script(p, 'Quest', `# Village Quest: the quest steps are global variables that the dialogues change.
global questStarted = false
global foundCat = false
global questDone = false

when start
    playMusic "rpg", 0.4
    showMessage "Talk to the Elder (E)", 3
end

when message "found cat"
    foundCat = true
    showMessage "You found Whiskers! Go back to the Elder.", 3
end

when message "chest opened"
    addMoney 50
    give "Gem"
    playSound "powerup"
    showMessage "The chest had 50 coins and a gem!", 3
end

when message "quest done"
    burst "confetti"
    win "You helped the whole village!"
end
`);
  const cat = script(p, 'Lost Cat', `# Whiskers the cat. Press E to pick her up.
found = false

when interact
    if questStarted and not found
        found = true
        say "Meow!" for 2 seconds
        broadcast "found cat"
        follow Player, 4.5
    else
        say "Meow?" for 1.5 seconds
    end
end
`);
  sun(s, [55, 40, 0]);
  solid(s, 'Ground', 'cube', [0, -0.5, 0], [120, 1, 120], '#7fcf6a', { pattern: 'grass', tiling: 0.15 });
  solid(s, 'Path', 'cube', [0, 0.02, 0], [4, 0.04, 70], '#d9c39a', { pattern: 'sand', collider: false });
  solid(s, 'Path 2', 'cube', [0, 0.02, 8], [40, 0.04, 4], '#d9c39a', { pattern: 'sand', collider: false });
  const house = (x, z, color, name) => { const l = building({ name, width: 8, depth: 7, floors: 1, height: 3, wall: color, wallPattern: 'planks', floor: '#b98a5a', floorPattern: 'planks', roof: 'gable', roofColor: '#c56a5a', windows: true, door: true, rooms: 'none', lights: true }); place(s, l, [x, 0, z]); };
  house(-14, 14, '#f0d9b5', 'Elder House'); house(14, 14, '#e3c08d', 'Shop House'); house(-14, -4, '#efe6d2', 'Knight House');
  for (let i = 0; i < 14; i++) place(s, prefab(i % 2 ? 'pine' : 'tree'), [-30 + Math.random() * 60, 0, -22 - Math.random() * 28]);
  for (let i = 0; i < 6; i++) place(s, prefab('flowers'), [-20 + Math.random() * 40, 0, 2 + Math.random() * 20]);
  place(s, prefab('fence'), [20, 0, -2]);
  // villagers
  const elder = place(s, ch('teacher', { name: 'Elder', color: '#8a5a9a' }), [-10, 0, 9]);
  elder.components.push(Fizz.makeComponent('Talker', { mode: 'dialogue', dialogue: 'Elder' }));
  const keeper = place(s, ch('villager', { name: 'Shop Keeper', color: '#ffd23f' }), [10, 0, 9]);
  keeper.components.push(Fizz.makeComponent('Shop', { title: 'Village shop', items: [{ item: 'Apple', price: 2 }, { item: 'Potion', price: 6 }, { item: 'Water', price: 1 }], prompt: 'Shop' }));
  const knight = place(s, ch('knight', { name: 'Knight' }), [-6, 0, -8]);
  knight.components.push(Fizz.makeComponent('Talker', { lines: 'The forest is full of slimes.\nHit them before they hit you!\nI lost my sword out there... no, wait, it\'s on my back.' }));
  const kid = place(s, ch('girl', { name: 'Mia', color: '#ff8fbf', as: 'wander' }), [4, 0, 2]);
  kid.components.push(Fizz.makeComponent('Talker', { lines: 'Have you seen Whiskers?\nThe old chest by the fence only opens with a secret code.' }));
  // the lost cat, deep in the forest
  const catL = ch('cat', { name: 'Whiskers', physics: false }); catL[0].components.push(scr(cat)); place(s, catL, [18, 0, -40]);
  // slimes
  for (const [x, z] of [[-10, -30], [8, -28], [0, -42], [-20, -40]]) {
    const sl = ch('slime', { as: 'monster', color: ['#7ee07a', '#5cc8ff', '#ff8fbf'][Math.floor(Math.random() * 3)] });
    Object.assign(comp(sl[0], 'AIBrain'), { start: 'Bounce', sight: 9, states: [{ name: 'Bounce', action: 'wander', target: '', speed: 1.5, anim: 'auto', text: '', rules: [{ when: 'near', value: 7, then: 'goto', to: 'Attack' }] }, { name: 'Attack', action: 'chase', target: 'Player', speed: 3, anim: 'auto', text: '', rules: [{ when: 'far', value: 12, then: 'goto', to: 'Bounce' }] }] });
    sl[0].components.push(Fizz.makeComponent('Health', { max: 40, start: 40, onDeath: 'explode' }), Fizz.makeComponent('Damage', { amount: 10, hits: 'Player', knockback: 7 }));
    place(s, sl, [x, 0, z]);
  }
  // the chest with a combination lock
  const chest = place(s, prefab('lockbox'), [22, 0, 4], { name: 'Old Chest' });
  Object.assign(comp(chest, 'CombinationLock'), { code: '101', symbols: '01', style: 'brass', success: 'message', message: 'chest opened' });
  for (let i = 0; i < 8; i++) place(s, prefab('coin'), [-25 + Math.random() * 50, 0, -10 - Math.random() * 35]);
  // you
  charPlayer(s, 'villager', [0, 0, 4], 'topdown', { cameraDistance: 9, walkSpeed: 5, runSpeed: 8 }, [Fizz.makeComponent('SurvivalStats', { stats: [{ name: 'Health', max: 100, start: 100, drain: 0, regen: 1, runDrain: 0, color: '#ff4f5a', icon: '❤️', empty: 'lose' }] }), Fizz.makeComponent('Money', { start: 5 }), Fizz.makeComponent('Inventory', { slots: 6 }), Fizz.makeComponent('Weapon', { kind: 'melee', damage: 20, rate: 2.5, sound: 'punch', crosshair: false })]);
  obj(s, 'Quest Book', [scr(game)], { position: [0, 0, 0] });
  ui(s, 'HelpText', 'WASD walk · Click to swing · E talk / use · Right-click uses an item', 'top', 0, 18, 14, { font: 'clean' });
  p.dialogues.push({ id: U.id('d'), name: 'Elder', speed: 45, nodes: [
    { id: 'start', speaker: 'Elder', text: 'Welcome to our little village, traveler.', choices: [
      { text: 'Do you need any help?', goto: 'quest', need: 'variable', needValue: 'questStarted = false', action: 'none' },
      { text: 'I found Whiskers!', goto: 'reward', need: 'variable', needValue: 'foundCat = true', action: 'none' },
      { text: 'Any tips?', goto: 'tips', need: 'none', action: 'none' },
      { text: 'Bye!', goto: 'end', need: 'none', action: 'none' }] },
    { id: 'quest', speaker: 'Elder', text: 'My cat Whiskers ran off into the forest, where the slimes live. Could you bring her home?', choices: [
      { text: 'I\'ll find her!', goto: 'accepted', need: 'none', action: 'set', actionValue: 'questStarted = true' },
      { text: 'Slimes? No thanks.', goto: 'end', need: 'none', action: 'none' }] },
    { id: 'accepted', speaker: 'Elder', text: 'Thank you! Take these coins for a potion. The forest is south of here.', next: 'end', action: 'money', actionValue: '10' },
    { id: 'tips', speaker: 'Elder', text: 'The old chest by the fence opens with the moon song: one, zero, one.', next: 'end' },
    { id: 'reward', speaker: 'Elder', text: 'Whiskers! You brought her back! You are a true hero of the village.', next: 'end', action: 'message', actionValue: 'quest done' }] });
  p.shot = { pos: [0, 22, 26], look: [0, 0, 0] };
  return p;
} });

/* =================================================================
 * Office Hours — tasks, coworkers, coffee and an elevator between floors
 * ================================================================= */
TP.list.push({ id: 'office', name: 'Office Hours', tag: 'Story', blurb: 'Your first day at work: print the report, draw a chart on the whiteboard, keep your energy up with coffee and ride the elevator to the boss.', build: () => {
  const p = project('Office Hours');
  const f1 = scene(p, 'Floor 1', { sky: 'day', ambient: 0.9, transition: 'fade' });
  const f2 = scene(p, 'Floor 2', { sky: 'day', ambient: 0.9, transition: 'fade' });
  const game = script(p, 'Workday', `# Office Hours: your tasks are global, so they stay when you change floors.
global task = 0

when start
    if task == 0
        showMessage "First day! Take the elevator to the boss (Floor 2).", 3
    end
end

when message "drew on Whiteboard"
    if task == 2
        task = 3
        playSound "ding"
        showMessage "Nice chart! Tell the boss.", 2.5
    end
end
`);
  const printer = script(p, 'Printer', `# The printer only prints when you have the task.
when interact
    if task == 1
        playSound "beep"
        wait 0.8
        give "Report"
        showMessage "Printed the quarterly report!", 2
    else
        say "*beep* Nothing to print." for 1.5 seconds
    end
end
`);
  const office = (s, floorName, otherName, startFloor) => {
    sun(s, [50, 30, 0]);
    solid(s, 'Street', 'cube', [0, -0.6, 0], [80, 1, 80], '#8a8f98', { pattern: 'concrete', tiling: 0.3 });
    const b = building({ name: 'Office ' + floorName, width: 24, depth: 16, floors: 1, height: 3.2, wall: '#e9e2d6', wallPattern: 'none', floor: '#7d8894', floorPattern: 'carpet', roof: 'flat', roofColor: '#c0c6ce', windows: true, door: startFloor === 1, rooms: 'office', lights: true });
    s.objects.push(...b);
    const el = place(s, prefab('elevator'), [-10, 0, -6.2], { name: 'Elevator' });
    Object.assign(comp(el, 'Elevator'), { mode: 'scene', floors: [{ name: 'Floor 1', height: 0, scene: 'Floor 1' }, { name: 'Floor 2', height: 0, scene: 'Floor 2' }], startFloor, travelTime: 3, flashing: 'moving', music: true, malfunction: 'stop', chance: 25, panel: 'modern' });
    for (let i = 0; i < 3; i++) place(s, prefab('officedesk'), [-2 + i * 4, 0, 4.5]);
    place(s, prefab('plant'), [10.5, 0, 6.5]); place(s, prefab('plant'), [-10.5, 0, 6.5]);
    place(s, prefab('vending'), [10.8, 0, -6.6], { name: 'Coffee Machine' });
    const vm = s.objects.find(o => o.name === 'Coffee Machine'); comp(vm, 'Shop').title = 'Coffee machine'; comp(vm, 'Shop').items = [{ item: 'Coffee', price: 2 }, { item: 'Soda', price: 1 }, { item: 'Water', price: 1 }]; vm.components[0].color = '#3a3a46';
    fpPlayer(s, startFloor === 1 ? [0, 1, 6.5] : [-10, 1, -3.5], 180, { walkSpeed: 4.5, runSpeed: 7, canJump: true }, [Fizz.makeComponent('Money', { start: 5, symbol: '$', currency: 'dollars' }), Fizz.makeComponent('Inventory', { slots: 5 }), Fizz.makeComponent('SurvivalStats', { stats: [{ name: 'Energy', max: 100, start: 100, drain: 0.8, regen: 0, runDrain: 2, color: '#ffd23f', icon: '☕', empty: 'slow' }] })]);
    obj(s, 'Workday', [scr(game)], { position: [0, 0, 0] });
    ui(s, 'HelpText', floorName + ' · E to use things · drink coffee when you get tired', 'top', 0, 18, 14, { font: 'clean' });
    return s;
  };
  office(f1, 'Floor 1', 'Floor 2', 1);
  office(f2, 'Floor 2', 'Floor 1', 2);
  // floor 1: reception, printer, coworkers
  const rec = place(f1, ch('office', { name: 'Receptionist', color: '#5cc8ff' }), [4, 0, 1.5]);
  rec.components.push(Fizz.makeComponent('Talker', { lines: 'Welcome! The boss is on Floor 2.\nThe elevator is a bit... old. Don\'t worry about it.\nThe printer is in the back room.' }));
  const co = place(f1, ch('office', { name: 'Dave', color: '#9be564', as: 'wander' }), [-4, 0, 0]);
  co.components.push(Fizz.makeComponent('Talker', { lines: 'Ugh, Mondays.\nHave you tried the coffee? It\'s terrible. I love it.' }));
  solid(f1, 'Printer', 'cube', [8, 0.5, -5.5], [1.2, 1, 0.8], '#c0c6ce', { style: 'metal', script: printer });
  // floor 2: the boss and the whiteboard
  const boss = place(f2, ch('principal', { name: 'Boss' }), [6, 0, -5]);
  boss.components.push(Fizz.makeComponent('Talker', { mode: 'dialogue', dialogue: 'Boss' }));
  place(f2, prefab('whiteboard'), [0, 0, -7.7]);
  const wb = f2.objects.find(o => o.name === 'Whiteboard'); comp(wb, 'Whiteboard').text = 'SALES CHART: draw it here!';
  p.dialogues.push({ id: U.id('d'), name: 'Boss', nodes: [
    { id: 'start', speaker: 'Boss', text: 'Ah, the new hire. Busy day today!', choices: [
      { text: 'What should I do?', goto: 'task1', need: 'variable', needValue: 'task = 0', action: 'set', actionValue: 'task = 1' },
      { text: 'Here is the report.', goto: 'got-report', need: 'item', needValue: 'Report', action: 'take', actionValue: 'Report' },
      { text: 'I drew the chart!', goto: 'done', need: 'variable', needValue: 'task = 3', action: 'money', actionValue: '30' },
      { text: 'Just saying hi!', goto: 'end', need: 'none', action: 'none' }] },
    { id: 'task1', speaker: 'Boss', text: 'Print the quarterly report. The printer is on Floor 1, in the back.', next: 'end' },
    { id: 'got-report', speaker: 'Boss', text: 'Excellent! Here is $20. Now draw the sales chart on the whiteboard over there.', next: 'end', action: 'set', actionValue: 'task = 2' },
    { id: 'done', speaker: 'Boss', text: 'Beautiful chart. You are employee of the month!', next: 'end', action: 'win', actionValue: 'Employee of the month!' }] });
  // pay for the report when the boss says so
  const pay = script(p, 'Payday', `# Pays you when the boss is happy.
when message "chose Here is the report."
    addMoney 20
    playSound "cash"
end
`);
  obj(f2, 'Payday', [scr(pay)], { position: [0, 0, 0] });
  p.shot = { pos: [12, 9, 14], look: [0, 0, 0] };
  return p;
} });

/* =================================================================
 * Robot Rumble — a first-person arena shooter
 * ================================================================= */
TP.list.push({ id: 'shooter', name: 'Robot Rumble', tag: 'Shooter', blurb: 'Blast waves of robots in a neon arena. Click to shoot, R to reload, grab medkits to heal.', build: () => {
  const p = project('Robot Rumble');
  const s = scene(p, 'Arena', { sky: 'space', fogDistance: 90, ambient: 1.2 });
  const game = script(p, 'Waves', `# Robot Rumble: start the spawners and count the robots you destroy.
global kills = 0
goal = 20

when start
    playMusic "battle", 0.4
    title "ROBOT RUMBLE", 2.5, "WAVE 1"
    wait 2.5
    broadcast "spawn robots"
end

when message "Robot died"
    kills = kills + 1
    KillText.text = "Robots: {kills} / {goal}"
    playSound "boom", 0.5
    if kills == 10
        title "WAVE 2", 2
    end
    if kills >= goal
        win "The arena is safe. You destroyed {kills} robots!"
    end
end
`);
  sun(s, [60, 20, 0], '#d9e2ff', 1.2);
  solid(s, 'Floor', 'cube', [0, -0.5, 0], [60, 1, 60], '#56607a', { pattern: 'hex', tiling: 0.25, style: 'metal' });
  for (const [x, z, sx, sz] of [[0, 30, 60, 1], [0, -30, 60, 1], [30, 0, 1, 60], [-30, 0, 1, 60]]) solid(s, 'Wall', 'cube', [x, 2, z], [sx, 4, sz], '#3a2c5a', { pattern: 'grid', style: 'standard' });
  for (const [x, z] of [[8, 8], [-8, 8], [8, -8], [-8, -8], [0, 16], [0, -16], [16, 0], [-16, 0]]) solid(s, 'Pillar', 'cube', [x, 2, z], [2, 4, 2], '#5cc8ff', { style: 'glow', opacity: 0.85 });
  for (let i = 0; i < 14; i++) place(s, prefab('crate'), [-20 + Math.random() * 40, 0, -20 + Math.random() * 40]);
  for (let i = 0; i < 4; i++) place(s, prefab('barrel'), [-18 + Math.random() * 36, 0, -18 + Math.random() * 36]);
  for (const [x, z] of [[20, 20], [-20, -20], [20, -20], [-20, 20]]) place(s, prefab('medkit'), [x, 0, z]);
  const bot = ch('robot', { as: 'monster', name: 'Robot', color: '#ff4f5a' });
  Object.assign(comp(bot[0], 'AIBrain'), { start: 'Attack', sight: 60, states: [{ name: 'Attack', action: 'chase', target: 'Player', speed: 3.6, anim: 'auto', text: '', rules: [{ when: 'chance', value: 8, then: 'say', to: 'BEEP BOOP' }] }] });
  bot[0].components.push(Fizz.makeComponent('Health', { max: 50, start: 50, onDeath: 'explode', bar: true }), Fizz.makeComponent('Damage', { amount: 12, hits: 'Player', knockback: 8 }));
  bot[0].active = false;
  place(s, bot, [0, 0, -50]);
  for (const [x, z] of [[24, 24], [-24, 24], [24, -24], [-24, -24]]) obj(s, 'Robot Spawner', [{ type: 'Spawner', what: 'Robot', every: 4, max: 3, radius: 2, start: 'message', message: 'spawn robots' }], { position: [x, 1, z] });
  fpPlayer(s, [0, 1, 0], 0, { walkSpeed: 6, runSpeed: 9.5, jumpHeight: 1.4, doubleJump: true }, [Fizz.makeComponent('Weapon', { kind: 'blaster', damage: 25, rate: 5, auto: true, ammo: 24, spare: 400, color: '#7fe9ff' }), Fizz.makeComponent('SurvivalStats', { stats: [{ name: 'Health', max: 100, start: 100, drain: 0, regen: 1.5, runDrain: 0, color: '#ff4f5a', icon: '❤️', empty: 'lose' }] })]);
  ui(s, 'KillText', 'Robots: 0 / 20', 'top-right', 22, 20, 26);
  obj(s, 'Waves', [scr(game)], { position: [0, 0, 0] });
  return p;
} });

/* =================================================================
 * Chess Club — play the computer, a friend, or people online
 * ================================================================= */
TP.list.push({ id: 'chess', name: 'Chess Club', tag: 'Multiplayer', blurb: 'A cozy club with four chess tables. Play the computer, a friend on the same keyboard, or people online (add your free Firebase).', build: () => {
  const p = project('Chess Club');
  const s = scene(p, 'Club', { sky: 'sunset', ambient: 0.8 });
  p.multiplayer = { enabled: false, room: 'chess-club', chat: true, chatRange: 10, showPlayers: true, avatar: 'kid', playerName: 'Player' };
  sun(s, [35, 60, 0], '#ffd9b0', 0.8);
  solid(s, 'Street', 'cube', [0, -0.6, 0], [60, 1, 60], '#8a8f98', { pattern: 'concrete', tiling: 0.3 });
  const b = building({ name: 'Club House', width: 20, depth: 16, floors: 1, height: 3.4, wall: '#f0d9b5', wallPattern: 'planks', floor: '#8a3a3a', floorPattern: 'carpet', roof: 'flat', roofColor: '#6b4a2a', windows: true, door: true, rooms: 'none', lights: true });
  s.objects.push(...b);
  const tables = [['Easy computer', { vs: 'computer', level: 1 }, [-5, -3]], ['Hard computer', { vs: 'computer', level: 3, style: 'marble' }, [5, -3]], ['Two players', { vs: 'local', style: 'wood' }, [-5, 3.5]], ['Online', { vs: 'online', style: 'neon' }, [5, 3.5]]];
  for (const [label, cfg, [x, z]] of tables) {
    const l = prefab('chess');
    const board = l.find(o => o.name === 'Chess Board');
    Object.assign(comp(board, 'ChessBoard'), cfg, { prompt: 'Play chess (' + label + ')' });
    board.name = 'Board ' + label;
    place(s, l, [x, 0, z]);
  }
  for (const [x, z] of [[-9.4, -7.3], [-6, -7.3], [9.4, 7.2]]) place(s, prefab('bookshelf'), [x, 0, z]);
  place(s, prefab('sofa'), [0, 0, 6.8], { rotY: 180 });
  place(s, prefab('plant'), [9, 0, -7]); place(s, prefab('lamp'), [-9, 0.9, 0]);
  const lead = place(s, ch('teacher', { name: 'Club Leader', color: '#2f6fd8' }), [0, 0, -6]);
  lead.components.push(Fizz.makeComponent('Talker', { lines: 'Welcome to the Chess Club!\nPress E at a table to play. Click a piece, then click where it goes.\nThe online table needs Firebase: Project settings › Multiplayer.\nPress Enter to chat with other players.' }));
  fpPlayer(s, [0, 1, 6], 180, { walkSpeed: 4 });
  ui(s, 'HelpText', 'E at a table to play · Enter to chat (online)', 'top', 0, 18, 14, { font: 'clean' });
  p.shot = { pos: [10, 9, 12], look: [0, 0, 0] };
  return p;
} });

/* =================================================================
 * Flappy Fizz — a 2D game
 * ================================================================= */
TP.list.push({ id: 'flappy', name: 'Flappy Fizz', tag: '2D', blurb: 'A 2D game: tap Space or click to flap through the pipes. Shows the 2D mode, sprites and spawners.', build: () => {
  const p = project('Flappy Fizz');
  const s = scene(p, 'Sky', { sky: 'color', skyColor: '#7fd3ff', fog: false, gravity: -24, twoD: true, ambient: 1.1 });
  const bird = script(p, 'Bird', `# Tap Space or click to flap!
flap = 8
alive = true

when start
    showMessage "Tap SPACE or click to flap!", 2
end

when key pressed "space"
    if alive
        velocity = (0, flap, 0)
        playSound "jump", 0.4
    end
end

when mouse pressed
    if alive
        velocity = (0, flap, 0)
        playSound "jump", 0.4
    end
end

when update
    rotation = (0, 0, clamp(velocity.y * 4, -70, 30))
end

when touch "Pipe"
    if alive
        alive = false
        playSound "hit"
        shake 0.4, 0.3
        wait 0.6
        lose "Bonk! Your score: {score}"
    end
end
`);
  const pipes = script(p, 'Pipes', `# Each pipe pair slides to the left and disappears off screen.
speed = 4.5

when start
    position = (13, random(-3, 3), 0)
end

when update
    move (-speed * delta, 0, 0)
    if x < -16
        destroy
    end
end
`);
  const zone = script(p, 'Score Zone', `# Flying through the gap scores a point.
when touch "Bird"
    broadcast "score"
    destroy
end
`);
  const game = script(p, 'Score', `global score = 0

when message "score"
    score = score + 1
    ScoreText.text = "{score}"
    playSound "coin", 0.6
end
`);
  obj(s, 'Main Camera', [{ type: 'Camera', main: true, ortho: true, size: 16, mode: 'fixed' }], { position: [0, 0, 30], rotation: [0, 180, 0] });
  obj(s, 'Sun', [{ type: 'Light', kind: 'sun', brightness: 0.6, shadows: false }], { position: [0, 10, 10], rotation: [30, 180, 0] });
  const b = place(s, prefab('flappy'), [-4, 2, 0]); b.name = 'Bird'; b.components.push(scr(bird));
  const pp = prefab('pipes'); pp[0].active = false; pp[0].components.push(scr(pipes));
  for (const o of pp) { if (/^Pipe /.test(o.name)) { o.tag = 'Pipe'; o.transform.scale = [4.5, 6, 1]; } if (o.name === 'Score Zone') o.components.push(scr(zone)); }
  place(s, pp, [0, 0, 0]);
  obj(s, 'Pipe Spawner', [{ type: 'Spawner', what: 'Pipes', every: 1.7, max: 8, count: 1, radius: 0, start: 'start', randomTurn: false }], { position: [13, 0, 0] });
  solid(s, 'Ground', 'cube', [0, -8.6, 0], [60, 2, 3], '#6fbf4f', { pattern: 'grass', tag: 'Pipe' });
  solid(s, 'Ceiling', 'cube', [0, 9.2, 0], [60, 1, 3], '#7fd3ff', { opacity: 0, tag: 'Pipe' });
  for (const [x, y, sc] of [[-8, 5, 3], [3, 6.5, 2.4], [10, 4, 3.4], [-1, 2.5, 2]]) obj(s, 'Cloud', [M('image', '#ffffff', { texture: 'builtin:cloud', style: 'unlit' })], { position: [x, y, -5], scale: [sc, sc, 1] });
  ui(s, 'ScoreText', '0', 'top', 0, 30, 54, { background: false });
  obj(s, 'Score', [scr(game)], { position: [0, 0, 0] });
  return p;
} });

/* =================================================================
 * Kart Park — drive a kart against three racers
 * ================================================================= */
TP.list.push({ id: 'kart', name: 'Kart Park', tag: 'Racing', blurb: 'Race three karts around the park. Shows vehicles, paths, movers and a lap counter.', build: () => {
  const p = project('Kart Park');
  const s = scene(p, 'Track', { sky: 'day', fogDistance: 160 });
  const race = script(p, 'Race', `# Kart Park: 3 laps. You must pass the halfway gate before each lap counts.
global lap = 0
laps = 3
halfway = false
started = false

when start
    drive Kart
    title "3", 0.9
    playSound "beep"
    wait 1
    title "2", 0.9
    playSound "beep"
    wait 1
    title "1", 0.9
    playSound "beep"
    wait 1
    title "GO!", 1
    playSound "ding"
    playMusic "happy", 0.35
    broadcast "go"
    started = true
end

when message "halfway"
    halfway = true
end

when message "finish line"
    if started and halfway
        halfway = false
        lap = lap + 1
        shown = min(lap + 1, laps)
        LapText.text = "Lap {shown} / {laps}"
        if lap >= laps
            win "You finished the race!"
        end
    end
end
`);
  const gate = (msg) => script(p, 'Gate ' + msg, `when touch "Player"\n    broadcast "${msg}"\nend\n`);
  sun(s, [50, 40, 0]);
  solid(s, 'Grass', 'cube', [0, -0.5, 0], [180, 1, 180], '#7fcf6a', { pattern: 'grass', tiling: 0.12 });
  const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pts.push([Math.cos(a) * 36, 0, Math.sin(a) * 22 + Math.sin(a * 2) * 4]); }
  const path = obj(s, 'Race Line', [{ type: 'Path', points: pts, smooth: true, closed: true, show: false }], { position: [0, 0.6, 0] });
  // road pieces along the curve
  const curve = Fizz.Kit.sampleCurve(pts.map(q => new Fizz.Lang.Vec(q[0], q[1], q[2])), true, true, 6);
  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i], c = curve[i + 1], dx = c.x - a.x, dz = c.z - a.z, len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz) * 180 / Math.PI;
    solid(s, 'Road', 'cube', [(a.x + c.x) / 2, 0.02, (a.z + c.z) / 2], [9, 0.06, len + 0.6], '#3a3a46', { rot: [0, yaw, 0], collider: false });
    if (i % 2 === 0) for (const side of [-1, 1]) { const nx = dz / len, nz = -dx / len; solid(s, 'Curb', 'cube', [(a.x + c.x) / 2 + nx * side * 4.8, 0.08, (a.z + c.z) / 2 + nz * side * 4.8], [0.6, 0.16, len], i % 4 ? '#ffffff' : '#e8384a', { rot: [0, yaw, 0], collider: false }); }
  }
  const start = curve[0], next = curve[1];
  const startYaw = Math.atan2(next.x - start.x, next.z - start.z) * 180 / Math.PI;
  solid(s, 'Finish Line', 'cube', [start.x, 0.06, start.z], [9, 0.04, 1.2], '#ffffff', { pattern: 'checker', rot: [0, startYaw, 0], collider: false });
  solid(s, 'Finish Gate', 'cube', [start.x, 1.5, start.z], [10, 3, 1], '#ffd23f', { opacity: 0, trigger: true, rot: [0, startYaw, 0], script: gate('finish line') });
  const half = curve[Math.floor(curve.length / 2)];
  solid(s, 'Halfway Gate', 'cube', [half.x, 1.5, half.z], [10, 3, 2], '#5cc8ff', { opacity: 0, trigger: true, rot: [0, startYaw + 180, 0], script: gate('halfway') });
  for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2; const r = Math.random() < 0.5 ? 8 + Math.random() * 10 : 50 + Math.random() * 25; place(s, prefab(i % 3 ? 'tree' : 'pine'), [Math.cos(a) * r, 0, Math.sin(a) * r * 0.7]); }
  const kart = place(s, prefab('kart'), [start.x - 2, 0, start.z - 4], { name: 'Kart' }); kart.transform.rotation = [0, startYaw, 0];
  ['#ff4f5a', '#9be564', '#c58bff'].forEach((color, i) => {
    const k = prefab('kart'); k[0].name = 'Racer ' + (i + 1); k[0].components = k[0].components.filter(c => c.type !== 'Vehicle'); k[0].components[0].color = color;
    k[0].components.push(Fizz.makeComponent('Mover', { motion: 'path', path: 'Race Line', speed: 11 + i * 1.3, ease: 'linear', loop: 'loop', wait: 0, face: true, start: 'message', message: 'go' }));
    place(s, k, [start.x + 2 - (i % 2) * 4, 0, start.z - 7 - i * 3]);
  });
  fpPlayer(s, [start.x - 5, 1, start.z - 4], startYaw);
  ui(s, 'LapText', 'Lap 1 / 3', 'top-left', 22, 20, 28);
  obj(s, 'Race', [scr(race)], { position: [0, 0, 0] });
  void path;
  p.shot = { pos: [0, 45, 50], look: [0, 0, 0] };
  return p;
} });
})();
