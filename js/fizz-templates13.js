/*!
 * Fizz Studio: starter projects, part 13.
 *  - Mire Island: a survival roguelite. Every game is a brand-new island from a seed. Chop, mine, craft better
 *    tools, buy power-ups from chests with gold, build a base, and survive the nights: more monsters every
 *    night and a boss every third one. How many days can you last?
 * Original game, names and characters. Built from Fizz parts (World generator, Clock, Placer, Building mode,
 * Armour, Crafting bench…), so every rule is a part or a script you can change. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const U = Fizz && Fizz.Util, TP = Fizz && Fizz.Templates;
if (!TP || !Fizz.newObject) return;
const Lib = () => Fizz.Library;

const project = name => ({ fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [], cutscenes: [], dialogues: [], multiplayer: {}, api: {} });
function scene(p, name, settings) { const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] }; p.scenes.push(s); if (!p.startScene) p.startScene = s.id; return s; }
const script = (p, name, code) => { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; };
const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
const MR = (shape, color, x) => Object.assign({ type: 'MeshRenderer', shape, color, style: 'toon' }, x || {});
const COL = x => Object.assign({ type: 'Collider', shape: 'auto' }, x || {});
function builder(s) {
  const B = {};
  B.obj = (name, comps, t, parent) => { const o = Fizz.newObject(name, comps, t || {}); if (parent) o.parent = parent.id; s.objects.push(o); return o; };
  B.box = (name, pos, size, color, extra, x) => B.obj(name, [MR((x && x.shape) || 'cube', color, x && x.mr)].concat(x && x.noCol ? [] : [COL(x && x.col)]).concat(extra || []), { position: pos, scale: size, rotation: (x && x.rot) || [0, 0, 0] }, x && x.parent);
  B.ui = (name, text, anchor, x) => B.obj(name, [Object.assign({ type: 'UIText', text, anchor, offsetX: 24, offsetY: 24, fontSize: 24, color: '#ffffff', font: 'bubbly' }, x || {})]);
  B.char = (id, opts, pos, rotY) => { const list = Lib().characterObjects(id, opts); list[0].transform.position = pos; if (rotY) list[0].transform.rotation = [0, rotY, 0]; for (const o of list) s.objects.push(o); return list[0]; };
  return B;
}
const brainOf = o => { let b = o.components.find(c => c.type === 'AIBrain'); if (!b) { b = Fizz.makeComponent ? Fizz.makeComponent('AIBrain') : { type: 'AIBrain' }; o.components.push(b); } return b; };

/* ===================================================================== the scripts */
const RULES = `# 🏝 MIRE ISLAND: the rules of the whole game.
# Days and nights come from the Clock part. Monsters only come out at night,
# more every night, and a BOSS comes every 3rd night. Gold buys power-ups from chests.
global day = 1
global alive = 0
global dmgBonus = 1
global regen = 0
global luck = 0
night = no
dead = no
hpMax = 100
staminaMax = 100

when start
    playMusic "rpg", 0.3
    defineItem "Gold", "🪙", "none", 0
    defineItem "Raw Meat", "🥩", "none", 0
    defineItem "Birch Wood", "🪵", "none", 0
    defineItem "Iron Ore", "🪨", "none", 0
    defineItem "Iron Bar", "🔩", "none", 0
    defineItem "Mithril Ore", "💎", "none", 0
    defineItem "Wood Axe", "🪓", "none", 0
    defineItem "Stone Axe", "🪓", "none", 0
    defineItem "Iron Axe", "🪓", "none", 0
    defineItem "Wood Pickaxe", "⛏️", "none", 0
    defineItem "Stone Pickaxe", "⛏️", "none", 0
    defineItem "Iron Pickaxe", "⛏️", "none", 0
    defineItem "Wood Sword", "🗡️", "none", 0
    defineItem "Stone Sword", "🗡️", "none", 0
    defineItem "Iron Sword", "⚔️", "none", 0
    defineItem "Mithril Sword", "⚔️", "none", 0
    showMessage "🏝 Mire Island! Punch trees for Wood (click or E). Press B to build a Workbench. Survive the nights!", 7
    wait 1.5
    # a few cows to start with (they give Raw Meat: cook it on a campfire)
    for i in range(1, 8)
        spawnNear("Cow", 15, 60)
    end
end

# puts a copy of "kind" on dry land somewhere around you
function spawnNear(kind, near, far)
    for tries in range(1, 12)
        a = random(0, 359)
        r = random(near, far)
        x = Player.x + cos(a) * r
        z = Player.z + sin(a) * r
        h = terrainHeight(x, z)
        if h > 7.4
            spawn kind, (x, h + 1.2, z)
            return true
        end
    end
    return false
end

when message "evening"
    night = yes
    playMusic "battle", 0.35
    if day % 3 == 0
        showMessage "💀 NIGHT {day}: the ground is shaking… a BOSS is coming!", 5
        playSound "growl"
        wait 6
        spawnNear("Big Chunk", 24, 32)
    else
        showMessage "🌙 Night {day}… the monsters are waking up. Stay close to your base!", 4
    end
end

when message "morning"
    if night
        night = no
        showMessage "☀️ You survived night {day}!", 4
        day = day + 1
        playMusic "rpg", 0.3
        for i in range(1, 3)
            spawnNear("Cow", 20, 70)
        end
    end
end

# night waves: more monsters every night, wolves from night 2, skeletons from night 4
every 2.5 seconds
    if night and not dead and alive < 2 + day * 3
        kind = "Goblin"
        if day >= 2 and chance(35)
            kind = "Wolf"
        end
        if day >= 4 and chance(25)
            kind = "Skeleton Brute"
        end
        if spawnNear(kind, 24, 36)
            alive = alive + 1
        end
    end
end

when message "Goblin died"
    alive = alive - 1
    bonusGold()
end
when message "Wolf died"
    alive = alive - 1
    bonusGold()
end
when message "Skeleton Brute died"
    alive = alive - 1
    bonusGold()
end
when message "Big Chunk died"
    showMessage "🏆 You beat Big Chunk! Grab the gold!", 4
    playSound "win"
end

function bonusGold()
    if luck > 0
        give "Gold", luck
    end
end

# your damage depends on the best sword in your bag (and on power-ups)
every 0.5 seconds
    d = 10
    if has("Wood Sword")
        d = 18
    end
    if has("Stone Sword")
        d = 26
    end
    if has("Iron Sword")
        d = 40
    end
    if has("Mithril Sword")
        d = 62
    end
    setComponent Player, "Weapon", "damage", d * dmgBonus
end

every 5 seconds
    if regen > 0 and not dead
        addStat "Health", regen
    end
end

# out of health = the end. How many days did you last?
every 0.25 seconds
    if not dead and stat("Health") <= 0
        dead = yes
        lose "💀 You survived {day} days on Mire Island"
    end
end
`;

const POWER_CHEST = `# 🎁 A power-up chest. Costs gold; gives a random power-up. Every chest you open makes the next one cost more.
global chestPrice = 4
global hpMaxNow = 100
global staminaNow = 100
opened = no

when interact
    if opened
        return
    end
    g = itemCount("Gold")
    if g < chestPrice
        showMessage "🪙 This chest costs {chestPrice} gold (you have {g}). Monsters drop gold!", 2.5
        playSound "buzz"
        return
    end
    take "Gold", chestPrice
    chestPrice = chestPrice + 2
    opened = yes
    playSound "powerup"
    burst "confetti"
    p = random(1, 9)
    if p == 1
        Player.walkSpeed = Player.walkSpeed * 1.12
        Player.runSpeed = Player.runSpeed * 1.12
        showMessage "👟 SNEAKERS: you run faster!", 3
    elif p == 2
        Player.jumpHeight = Player.jumpHeight + 0.35
        showMessage "🦘 SPRING SOCKS: you jump higher!", 3
    elif p == 3
        hpMaxNow = hpMaxNow + 25
        setStatMax "Health", hpMaxNow
        addStat "Health", 25
        showMessage "❤️ BIG HEART: +25 max health!", 3
    elif p == 4
        dmgBonus = dmgBonus * 1.25
        showMessage "🗡 SHARP ROCK: +25% damage!", 3
    elif p == 5
        regen = regen + 2
        showMessage "🩹 BANDAGE: you slowly heal over time!", 3
    elif p == 6
        luck = luck + 1
        showMessage "🍀 LUCKY COIN: monsters drop extra gold!", 3
    elif p == 7
        staminaNow = staminaNow + 40
        setStatMax "Stamina", staminaNow
        addStat "Stamina", 40
        showMessage "💨 BIG LUNGS: more stamina for running!", 3
    elif p == 8
        give "Cooked Meat", 5
        showMessage "🍖 SNACK PACK: 5 cooked meat!", 3
    else
        give "Iron Bar", 3
        showMessage "🔩 METAL BOX: 3 iron bars!", 3
    end
    me.color = "#6b5a3a"
    say "Empty!", 1.5
end
`;

const CAMPFIRE = `# 🔥 A campfire: press E to cook raw meat.
when interact
    if has("Raw Meat")
        n = itemCount("Raw Meat")
        take "Raw Meat", n
        give "Cooked Meat", n
        playSound "crackle"
        showMessage "🍖 Cooked {n} meat! Right-click it in your hotbar to eat.", 2.5
    else
        showMessage "Bring Raw Meat to cook (cows have it).", 2
    end
end
`;

const HINTS = `# H = a hint for what to do next
when key pressed "h"
    if not has("Wood") and not has("Wood Axe")
        showMessage "Click a tree (or press E next to it) to get Wood.", 3
    elif not has("Wood Pickaxe") and not has("Stone Pickaxe")
        showMessage "Press B and place a Workbench (10 Wood). Press E on it to craft a Wood Pickaxe.", 4
    elif not has("Stone Sword")
        showMessage "Mine grey rocks for Stone, then craft a Stone Sword and a Stone Pickaxe.", 4
    else
        showMessage "Big dark boulders have Iron Ore (Stone Pickaxe). Turn it into Iron Bars at the Workbench. Spend gold on chests!", 5
    end
end
`;

const RECIPES = [
  'Wood Axe = Wood 5', 'Wood Pickaxe = Wood 5', 'Wood Sword = Wood 7',
  'Stone Axe = Wood 3, Stone 5', 'Stone Pickaxe = Wood 3, Stone 5', 'Stone Sword = Wood 2, Stone 7',
  'Iron Bar = Iron Ore 1, Wood 2', 'Iron Axe = Birch Wood 2, Iron Bar 4', 'Iron Pickaxe = Birch Wood 2, Iron Bar 4', 'Iron Sword = Birch Wood 2, Iron Bar 6',
  'Mithril Sword = Iron Bar 2, Mithril Ore 6',
  'Wood Helmet = Wood 6', 'Wood Chestplate = Wood 10', 'Wood Leggings = Wood 8', 'Wood Boots = Wood 4',
  'Iron Helmet = Iron Bar 4', 'Iron Chestplate = Iron Bar 7', 'Iron Leggings = Iron Bar 5', 'Iron Boots = Iron Bar 3',
  'Bread = Berries 6'
].join('\n');

/* ===================================================================== the game */
function mireIsland() {
  const p = project('Mire Island');
  const s = scene(p, 'Mire Island', { sky: 'day', fog: true, fogDensity: 0.006, fogColor: '#cfe7ff', ambient: 0.85, gravity: -20 });
  const B = builder(s);
  const rules = script(p, 'Game rules', RULES), chestS = script(p, 'Power-up chest', POWER_CHEST), fireS = script(p, 'Campfire', CAMPFIRE), hints = script(p, 'Hints', HINTS);

  B.obj('Sun', [{ type: 'Light', kind: 'sun', color: '#fff1d6', brightness: 1.15, range: 12, shadows: true }], { position: [0, 80, 0], rotation: [45, 30, 0] });
  B.obj('Day And Night', [{ type: 'DayNight', minutes: 6, start: 8, stars: true, darkness: 0.8 }]);
  B.obj('Clock', [{ type: 'Clock', minutes: 6, start: 8, startDay: 1, show: 'sun', corner: 'top-right', twelve: false, hourly: true, pauseInCutscenes: true }]);
  B.obj('Game Rules', [scr(rules), scr(hints)]);

  // the island: a new one every game (type a word in "Seed" to keep the same island)
  const R = (what, count, x) => Object.assign({ what, object: '', count, minH: 0.25, maxH: 0.8, maxSlope: 38, biome: 'any', cluster: 0.4, spacing: 2.2, scaleMin: 0.85, scaleMax: 1.35, align: false, harvest: true, gives: '', when: '', message: '' }, x || {});
  B.obj('World', [{ type: 'WorldGen', seed: '', size: 260, res: 128, height: 30, scale: 60, octaves: 5, roughness: 0.5, shape: 'islands', water: true, waterLevel: 0.24, waterColor: '#3aa0e8',
    biomes: true, biomeSize: 3, sand: '#f0dc9c', grass: '#62b84a', rock: '#8a8f96', snow: '#f4f7fb', desert: '#e8c27a', snowLine: 0.85, rockSlope: 40, lowPoly: true, collide: true,
    grassOn: true, grassCount: 40000, grassHeight: 0.6, grassBase: '#2f6b23', grassTip: '#b4e05a', wind: 1, gen: 'start', message: 'generate world', centre: true, gatherKey: 'both', toolPower: true,
    rules: [
      R('tree:oak', 170, { biome: 'forest', gives: 'Wood' }), R('tree:pine', 90, { minH: 0.45, gives: 'Wood' }), R('tree:birch', 70, { biome: 'forest', cluster: 0.75, gives: 'Birch Wood' }),
      R('tree:palm', 30, { minH: 0.25, maxH: 0.33, cluster: 0.2, gives: 'Wood' }), R('tree:dead', 15, { biome: 'desert', gives: 'Wood' }),
      R('rock', 150, { maxSlope: 60, scaleMin: 0.6, scaleMax: 1.5, gives: 'Stone' }), R('boulder', 45, { maxSlope: 60, minH: 0.35, gives: 'Iron Ore' }), R('crystal', 22, { minH: 0.55, maxSlope: 70, gives: 'Mithril Ore' }),
      R('berrybush', 45, { maxH: 0.6, gives: 'Berries' }), R('mushroom', 35, { maxH: 0.6, gives: 'Mushroom', spacing: 1.5 }), R('cactus', 30, { biome: 'desert', gives: 'Cactus' }),
      R('bush', 110, { harvest: false, maxH: 0.65 }), R('flowers', 240, { harvest: false, cluster: 0.8, spacing: 1, maxH: 0.6 }),
      R('object', 28, { object: 'Power Chest', harvest: false, spacing: 12, cluster: 0, maxSlope: 25 })
    ] }], { position: [0, 0, 0] });

  // ===== things the game copies (hidden far below) =====
  const HIDE = [0, -300, 0];
  // the power-up chest
  const chest = B.obj('Power Chest', [MR('cube', '#c8902e', { pattern: 'planks', style: 'toon' }), COL(), { type: 'Interactable', prompt: 'Open (costs gold)', range: 2.6 }, scr(chestS)], { position: HIDE, scale: [1, 0.7, 0.7] });
  chest.active = false;
  B.box('Lid', [0, 0.62, 0], [1.06, 0.3, 1.06], '#9c6b22', null, { noCol: true, parent: chest });
  B.box('Lock', [0, 0.2, 0.52], [0.18, 0.28, 0.06], '#ffd166', null, { noCol: true, parent: chest, mr: { style: 'shiny' } });
  B.box('Glow', [0, 0.9, 0], [0.4, 0.4, 0.4], '#ffe066', null, { noCol: true, parent: chest, shape: 'sphere', mr: { style: 'glow', opacity: 0.6 } });
  // the workbench (placed from the B menu)
  const bench = B.obj('Workbench', [MR('cube', '#8b5a2b', { pattern: 'planks' }), COL(), { type: 'CraftingBench', prompt: 'Craft', recipes: RECIPES }], { position: HIDE, scale: [1.8, 0.9, 0.9] });
  bench.active = false;
  B.box('Bench Top', [0, 0.55, 0], [1.08, 0.12, 1.15], '#c08a4e', null, { noCol: true, parent: bench });
  B.box('Saw', [0.25, 0.68, 0], [0.3, 0.05, 0.25], '#adb5bd', null, { noCol: true, parent: bench, mr: { style: 'metal' } });
  // the campfire (placed from the B menu)
  const fire = B.obj('Campfire', [MR('cylinder', '#5c544c'), COL(), { type: 'Interactable', prompt: 'Cook', range: 2.6 }, scr(fireS), { type: 'Light', kind: 'point', color: '#ff9e40', brightness: 1.4, range: 12, shadows: false }], { position: HIDE, scale: [1.2, 0.25, 1.2] });
  fire.active = false;
  B.box('Flame', [0, 2.2, 0], [0.5, 2.8, 0.5], '#ff7b00', null, { noCol: true, parent: fire, shape: 'cone', mr: { style: 'glow' } });
  B.box('Log', [0, 0.8, 0], [0.9, 0.5, 0.12], '#5a3a22', null, { noCol: true, parent: fire });
  // monsters and animals
  const mob = (id, name, color, hp, speed, dmg, gold, extra) => {
    const o = B.char(id, { as: 'monster', name, color }, HIDE); o.active = false; o.tag = 'Enemy';
    Object.assign(brainOf(o), { start: 'Hunt', sight: 70, fov: 360, hearing: 30, smart: true, unstick: true, states: [{ name: 'Hunt', action: 'chase', target: 'Player', speed, anim: 'auto', text: '', rules: [] }] });
    o.components = o.components.filter(c => c.type !== 'Health' && c.type !== 'Damage');
    o.components.push({ type: 'Health', max: hp, start: hp, bar: true, onDeath: 'destroy', message: '', regen: 0, sound: 'hit', invincible: 0.15, flash: '#ffffff', numbers: true, knockback: 7, hitFx: 'dust', deathFx: 'shrink', deathSound: 'pop', drop: 'Gold', dropAmount: gold }, { type: 'Damage', amount: dmg, hits: 'Player', perSecond: false, onHit: 'keep', knockback: 8 });
    if (extra) extra(o);
    return o;
  };
  mob('zombie', 'Goblin', '#3a7d44', 40, 3.4, 9, 2, o => { o.transform.scale = [0.8, 0.8, 0.8]; });
  mob('dog', 'Wolf', '#5c5c66', 30, 5.6, 7, 1);
  mob('skeleton', 'Skeleton Brute', '#e8e2d0', 90, 3, 16, 4, o => { o.transform.scale = [1.25, 1.25, 1.25]; });
  mob('monster', 'Big Chunk', '#6b3e26', 900, 3.6, 30, 30, o => { o.transform.scale = [3, 3, 3]; const h = o.components.find(c => c.type === 'Health'); Object.assign(h, { barStyle: 'boss', bossName: '💀 Big Chunk', barColor: '#ff3b3b', deathFx: 'launch', knockback: 0, invincible: 0.1 }); });
  const cow = B.char('dog', { as: 'monster', name: 'Cow', color: '#f5f5f0' }, HIDE); cow.active = false;
  Object.assign(brainOf(cow), { start: 'Graze', sight: 8, fov: 120, hearing: 6, states: [{ name: 'Graze', action: 'wander', target: '', speed: 1.2, anim: 'auto', text: '', rules: [] }] });
  cow.components = cow.components.filter(c => c.type !== 'Health' && c.type !== 'Damage');
  cow.components.push({ type: 'Health', max: 30, start: 30, bar: true, onDeath: 'destroy', sound: 'hit', flash: '#ffffff', numbers: true, knockback: 6, deathFx: 'shrink', deathSound: 'pop', drop: 'Raw Meat', dropAmount: 2 });
  cow.transform.scale = [1.4, 1.2, 1.6];

  // ===== you =====
  B.obj('Player', [
    { type: 'PlayerController', view: 'first', walkSpeed: 5.2, runSpeed: 8.6, jumpHeight: 1.5, headBob: true, canCrawl: true, crawlKey: 'c', crawlSpeed: 2 },
    { type: 'SurvivalStats', anchor: 'top-left', show: true, stats: [
      { name: 'Health', max: 100, start: 100, drain: 0, regen: 0, runDrain: 0, color: '#ff4f5a', icon: '❤️', empty: 'nothing' },
      { name: 'Hunger', max: 100, start: 100, drain: 0.35, regen: 0, runDrain: 0, color: '#ff9d2e', icon: '🍗', empty: 'hurt' },
      { name: 'Stamina', max: 100, start: 100, drain: 0, regen: 12, runDrain: 16, color: '#ffd23f', icon: '💨', empty: 'slow' }] },
    { type: 'Inventory', slots: 8, show: true, useKey: 'rightmouse', dropKey: 'g', openKey: 'tab', start: [{ item: 'Apple', amount: 2 }], keep: 'scenes', anim: 'whoosh' },
    { type: 'Weapon', kind: 'melee', damage: 10, rate: 2.6, sound: 'punch', crosshair: true, hits: '' },
    { type: 'Armor', formula: 'percent', hud: true, key: 'k' },
    { type: 'Placer', key: 'b', grid: 0.5, reach: 6, things: [
      { thing: 'object', object: 'Workbench', cost: 'Wood', amount: 10 }, { thing: 'object', object: 'Campfire', cost: 'Wood', amount: 6 },
      { thing: 'chest', cost: 'Wood', amount: 8 }, { thing: 'torch', cost: 'Wood', amount: 2 }, { thing: 'fence', cost: 'Wood', amount: 3 },
      { thing: 'crate', cost: 'Wood', amount: 4 }, { thing: 'bed', cost: 'Wood', amount: 15 }, { thing: 'door', cost: 'Wood', amount: 6 }] },
    { type: 'BuildMode', key: 'x', grid: 4, height: 3.5, wallKey: 'z', floorKey: 'c', stairsKey: 'v', roofKey: 'f', matKey: 't', materials: [
      { name: 'Wood', color: '#b07a43', pattern: 'planks', hp: 200, cost: 'Wood', amount: 2 },
      { name: 'Birch', color: '#e8dcc0', pattern: 'planks', hp: 280, cost: 'Birch Wood', amount: 2 },
      { name: 'Stone', color: '#8d9096', pattern: 'stone', hp: 450, cost: 'Stone', amount: 3 }] }
  ], { position: [0, 40, 0] }).tag = 'Player';

  B.ui('Help', 'Click = hit / chop · E = gather & use · B = build menu · X = build walls · Tab = bag · K = armour · H = hint', 'bottom', { fontSize: 14, font: 'clean', offsetY: 92, color: '#ffffffcc' });

  p.game = { theme: { font: 'Nunito', titleFont: 'Lilita One', accent: '#62b84a', panel: '#1d3b2a', text: '#ffffff', radius: 16, button: 'pill' }, pause: { enabled: true, title: '⏸ Paused', key: 'p', restart: true, settings: true, saves: false }, mobile: { mode: 'auto', look: true, run: true } };
  p.notes = 'Mire Island: a survival roguelite on a new island every game. Days and nights come from the Clock part; the night waves, the boss every 3rd night and the power-up chests are scripts (Game rules, Power-up chest). Recipes are on the Workbench part. Type a word in the World part\'s Seed to keep the same island.';
  p.shot = { pos: [0, 50, 40], look: [0, 10, 0] };
  return p;
}

TP.list.push({ id: 'mireisland', name: 'Mire Island', tag: 'Survival · Roguelite', blurb: 'A brand-new island every game. Punch trees, mine rocks, craft better tools, buy power-ups with gold, build a base… and survive the nights. More monsters every night, a boss every third one. How many days can you last?', build: mireIsland });
})();
