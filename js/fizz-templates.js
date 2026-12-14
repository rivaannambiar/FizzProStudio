/*!
 * Fizz Studio — starter projects
 * Each template builds a complete project (scenes, objects, scripts) in code.
 */
(function (root) {
'use strict';
function FizzTemplatesModule(Fizz) {
  'use strict';
  const U = Fizz.Util;

  function project(name) {
    return { fizz: 1, id: U.id('p'), name, created: Date.now(), scenes: [], startScene: null, scripts: [], assets: [], prefabs: [] };
  }
  function scene(p, name, settings) {
    const s = { id: U.id('s'), name, settings: Object.assign(Fizz.defaultSceneSettings(), settings || {}), objects: [] };
    p.scenes.push(s); if (!p.startScene) p.startScene = s.id;
    return s;
  }
  function script(p, name, code) { const s = { id: U.id('sc'), name, code, lang: 'fizz' }; p.scripts.push(s); return s; }
  function add(s, obj) { s.objects.push(obj); return obj; }
  function obj(s, name, comps, t, extra) { return add(s, Object.assign(Fizz.newObject(name, comps, t), extra || {})); }
  const mr = (shape, color, o) => Object.assign({ type: 'MeshRenderer', shape, color }, o || {});
  const col = (o) => Object.assign({ type: 'Collider' }, o || {});
  const scr = (sc, vars) => ({ type: 'Script', script: sc.id, vars: vars || {} });
  function solid(s, name, shape, pos, scale, color, o) {
    o = o || {};
    const comps = [mr(shape, color, { pattern: o.pattern || 'none', style: o.style || 'standard', tiling: o.tiling || 1, opacity: o.opacity === undefined ? 1 : o.opacity })];
    if (o.collider !== false) comps.push(col(o.trigger ? { isTrigger: true } : {}));
    if (o.rb) comps.push(Object.assign({ type: 'Rigidbody' }, o.rb));
    if (o.script) comps.push(scr(o.script, o.vars));
    return obj(s, name, comps, { position: pos, scale, rotation: o.rot || [0, 0, 0] }, { tag: o.tag || '', parent: o.parent || null, active: o.active !== false });
  }
  function group(s, name, pos, extra) { return obj(s, name, [], { position: pos || [0, 0, 0] }, extra); }
  function sun(s, rot) { return obj(s, 'Sun', [{ type: 'Light', kind: 'sun', color: '#fff1dc', brightness: 1, shadows: true }], { position: [0, 20, 0], rotation: rot || [50, 35, 0] }); }
  function player(s, pos, view, rotY, extra) {
    const p = obj(s, 'Player', [mr('capsule', '#ff4f5a', { style: 'toon' }), { type: 'PlayerController', view: view || 'first' }], { position: pos, rotation: [0, rotY || 0, 0] }, { tag: 'Player' });
    // a friendly face so you can tell which way it looks
    solid(s, 'Eye L', 'sphere', [-0.2, 0.55, 0.42], [0.18, 0.22, 0.12], '#ffffff', { collider: false, parent: p.id });
    solid(s, 'Eye R', 'sphere', [0.2, 0.55, 0.42], [0.18, 0.22, 0.12], '#ffffff', { collider: false, parent: p.id });
    solid(s, 'Pupil L', 'sphere', [-0.2, 0.55, 0.48], [0.08, 0.1, 0.05], '#1c1020', { collider: false, parent: p.id });
    solid(s, 'Pupil R', 'sphere', [0.2, 0.55, 0.48], [0.08, 0.1, 0.05], '#1c1020', { collider: false, parent: p.id });
    if (extra) Object.assign(p, extra);
    return p;
  }
  function ui(s, name, text, anchor, ox, oy, size, extra) {
    return obj(s, name, [Object.assign({ type: 'UIText', text, anchor, offsetX: ox, offsetY: oy, fontSize: size || 26, color: '#ffffff', font: 'bubbly', background: true }, extra || {})]);
  }
  function tree(s, x, z, h) {
    h = h || 4;
    const t = group(s, 'Tree', [x, 0, z]);
    solid(s, 'Trunk', 'cylinder', [0, h * 0.35, 0], [0.5, h * 0.7, 0.5], '#8a5a3c', { parent: t.id, pattern: 'planks' });
    solid(s, 'Leaves', 'sphere', [0, h * 0.8, 0], [h * 0.75, h * 0.65, h * 0.75], '#4fb84a', { parent: t.id, style: 'toon', collider: false });
    solid(s, 'Leaves Top', 'sphere', [0.3, h * 1.08, -0.2], [h * 0.5, h * 0.45, h * 0.5], '#62cc55', { parent: t.id, style: 'toon', collider: false });
    return t;
  }

  const T = Fizz.Templates = { list: [] };
  function def(id, name, blurb, tag, build) { T.list.push({ id, name, blurb, tag, build }); }

  /* ---------------- Empty ---------------- */
  def('empty', 'Empty 3D', 'A ground, a sun, a camera and one cube. Start from scratch.', 'Blank', () => {
    const p = project('My Game');
    const s = scene(p, 'Main');
    sun(s);
    obj(s, 'Main Camera', [{ type: 'Camera', fov: 60, main: true }], { position: [0, 4, -9], rotation: [15, 0, 0] });
    solid(s, 'Ground', 'plane', [0, 0, 0], [40, 1, 40], '#8fcf6b', { pattern: 'grid', tiling: 0.5 });
    solid(s, 'Cube', 'cube', [0, 0.5, 0], [1, 1, 1], '#ff9d2e');
    return p;
  });

  /* ---------------- Coin Rush ---------------- */
  def('coins', 'Coin Rush', 'Grab 10 coins before the timer runs out. The easiest way to learn the basics.', 'Beginner', () => {
    const p = project('Coin Rush');
    const s = scene(p, 'Main', { sky: 'day' });
    const coin = script(p, 'Coin', '# A coin. Spins, floats, and gets collected.\n\nwhen start\n    spin 140\n    float 0.25\nend\n\nwhen touch "Player"\n    playSound "coin"\n    burst "sparkle"\n    broadcast "coin"\n    destroy\nend\n');
    const game = script(p, 'Game Manager', '# Counts coins and runs the timer.\nglobal coins = 0\ngoal = 10\ntimeLeft = 60\n\nwhen start\n    playMusic "happy", 0.5\n    showMessage "Grab {goal} coins!", 2.5\nend\n\nwhen message "coin"\n    coins = coins + 1\n    ScoreText.text = "Coins: {coins} / {goal}"\n    if coins >= goal\n        win "You got every coin with {timeLeft} seconds left!"\n    end\nend\n\nevery 1 second\n    timeLeft = timeLeft - 1\n    TimerText.text = "Time: {timeLeft}"\n    if timeLeft <= 0\n        lose "Out of time! You found {coins} coins."\n    end\nend\n');
    const reset = script(p, 'Fall Reset', '# Falling off the edge puts you back at the start.\nwhen update\n    if position.y < -10\n        playSound "hurt"\n        goTo (0, 2, 0)\n    end\nend\n');
    sun(s);
    solid(s, 'Ground', 'plane', [0, 0, 0], [50, 1, 50], '#7cc35a', { pattern: 'grass', tiling: 0.25 });
    const hero = player(s, [0, 1, 0], 'third', 0);
    hero.components.push(scr(reset));
    const spots = [[6, 1, 6], [-7, 1, 4], [10, 1, -8], [-12, 1, -10], [0, 4.2, 14], [14, 1, 12], [-15, 1, 13], [3, 1, -15], [-4, 3.2, -4], [18, 1, 0]];
    spots.forEach((pos, i) => solid(s, 'Coin', 'cylinder', pos, [0.8, 0.12, 0.8], '#ffd23f', { style: 'shiny', rot: [90, 0, 0], tag: 'Coin', trigger: true, script: coin }));
    solid(s, 'Tower', 'cube', [0, 1.5, 14], [4, 3, 4], '#ff9d2e', { pattern: 'bricks' });
    solid(s, 'Tower Ramp', 'ramp', [0, 1.5, 8.5], [4, 3, 7], '#e0c9a6', { pattern: 'planks' });
    solid(s, 'Crate', 'cube', [-4, 1, -4], [2, 2, 2], '#c58b4e', { pattern: 'planks' });
    solid(s, 'Crate Step', 'cube', [-6.5, 0.5, -4], [1.5, 1, 1.5], '#c58b4e', { pattern: 'planks' });
    solid(s, 'Rock', 'sphere', [9, 0.6, 4], [3, 2, 3], '#9a9390', { pattern: 'stone' });
    [[-20, -20], [20, -18], [-18, 18], [21, 20], [-22, 2], [8, -22]].forEach(([x, z]) => tree(s, x, z, 4 + Math.random() * 2));
    obj(s, 'Game Manager', [scr(game)], { position: [0, 0, 0] });
    ui(s, 'ScoreText', 'Coins: 0 / 10', 'top-left', 22, 20, 30);
    ui(s, 'TimerText', 'Time: 60', 'top-right', 22, 20, 30);
    return p;
  });

  /* ---------------- Schoolyard Scramble ---------------- */
  def('school', 'Schoolyard Scramble', 'Recess is over and your homework is scattered around school. Find all 5 pages and escape before the janitor catches you!', 'Full game', () => {
    const p = project('Schoolyard Scramble');
    const s = scene(p, 'School', { sky: 'day', fogDistance: 160 });
    const gm = script(p, 'Game Manager', '# Keeps track of the homework pages and opens the gate.\nglobal pages = 0\ntotal = 5\n\nwhen start\n    playSound "bell"\n    playMusic "happy", 0.45\n    showMessage "RECESS IS OVER!", 2.5\n    wait 2.5\n    showMessage "Find your 5 homework pages!", 3\nend\n\nwhen message "page collected"\n    pages = pages + 1\n    PagesText.text = "Homework: {pages} / {total}"\n    if pages == 1\n        playMusic "chase", 0.4\n    end\n    if pages >= total\n        broadcast "open gate"\n        GoalText.text = "RUN to the front gate!"\n        showMessage "All pages found! Get to the gate!", 3\n    end\nend\n');
    const page = script(p, 'Homework Page', '# A homework page. Spins, floats, and gets picked up.\n\nwhen start\n    spin 110\n    float 0.2\nend\n\nwhen touch "Player"\n    playSound "coin"\n    burst "sparkle"\n    broadcast "page collected"\n    destroy\nend\n');
    const jan = script(p, 'Janitor', '# The janitor wanders around until you grab a page.\n# Then he chases you, a little faster for every page!\nspeed = 3.2\ncatchLine = "Gotcha! DETENTION!"\nchasing = false\n\nwhen start\n    wander 1.5\nend\n\nwhen message "page collected"\n    speed = speed + 0.5\n    chase Player, speed\n    if not chasing\n        chasing = true\n        say "Hey! Who\'s out of class?!" for 2 seconds\n    end\nend\n\nevery 6 seconds\n    if chasing and distanceTo(Player) < 14\n        say pick(["No running in the halls!", "Get back here!", "I just mopped that!"]) for 2 seconds\n    end\nend\n\nwhen touch "Player"\n    stopMoving\n    say catchLine\n    lose "The janitor caught you! Detention for a week."\nend\n');
    const gate = script(p, 'Gate', '# The front gate slides down when every page is found.\n\nwhen message "open gate"\n    playSound "powerup"\n    shake 0.3\n    glideTo position + (0, -3.6, 0), 2\nend\n');
    const exit = script(p, 'Exit Zone', '# Reaching this zone wins the game.\n\nwhen touch "Player"\n    burst "confetti"\n    win "You escaped with all your homework!"\nend\n');
    const student = script(p, 'Student', '# Students wander around and chat.\nspeed = 1.3\n\nwhen start\n    wander speed, 9\nend\n\nevery 5 seconds\n    if distanceTo(Player) < 5\n        say pick(["Did you do the homework?", "The janitor is SO grumpy today.", "I lost my pencil!", "Recess is way too short."]) for 2.5 seconds\n    end\nend\n');

    sun(s, [52, 30, 0]);
    solid(s, 'Ground', 'plane', [0, 0, 0], [110, 1, 110], '#6fbf4f', { pattern: 'grass', tiling: 0.2 });
    // paths
    solid(s, 'Main Path', 'cube', [0, 0.02, -15], [6, 0.04, 50], '#d9d2c5', { pattern: 'tiles', tiling: 0.5, collider: false });
    solid(s, 'Cross Path', 'cube', [0, 0.02, -2], [64, 0.04, 5], '#d9d2c5', { pattern: 'tiles', tiling: 0.5, collider: false });

    // fence with a gate at the front (south)
    const fence = group(s, 'Fence', [0, 0, 0]);
    const F = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#3e6b4a', { pattern: 'grid', tiling: 1, parent: fence.id });
    F('Fence North', [0, 1.3, 40], [80, 2.6, 0.3]);
    F('Fence West', [-40, 1.3, 0], [0.3, 2.6, 80]);
    F('Fence East', [40, 1.3, 0], [0.3, 2.6, 80]);
    F('Fence South L', [-21.5, 1.3, -40], [37, 2.6, 0.3]);
    F('Fence South R', [21.5, 1.3, -40], [37, 2.6, 0.3]);
    solid(s, 'Gate Post L', 'cube', [-3.4, 1.7, -40], [0.8, 3.4, 0.8], '#b9b1a5', { pattern: 'stone' });
    solid(s, 'Gate Post R', 'cube', [3.4, 1.7, -40], [0.8, 3.4, 0.8], '#b9b1a5', { pattern: 'stone' });
    solid(s, 'Gate', 'cube', [0, 1.6, -40], [6, 3.2, 0.4], '#ffb23e', { pattern: 'stripes', script: gate, tag: 'Gate' });
    solid(s, 'Exit Zone', 'cube', [0, 0.05, -45], [7, 0.1, 5], '#7dff8a', { style: 'glow', opacity: 0.7, trigger: true, script: exit });
    solid(s, 'Exit Path', 'cube', [0, 0.02, -46], [6, 0.04, 9], '#d9d2c5', { pattern: 'tiles', tiling: 0.5, collider: false });

    // main school building (north)
    const sch = group(s, 'School Building', [0, 0, 0]);
    const W = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#c9573f', { pattern: 'bricks', tiling: 0.8, parent: sch.id });
    const H = 6;
    W('Back Wall', [0, H / 2, 26], [40, H, 0.6]);
    W('Left Wall', [-20, H / 2, 18], [0.6, H, 16]);
    W('Right Wall', [20, H / 2, 18], [0.6, H, 16]);
    W('Front Wall A', [-15, H / 2, 10], [10, H, 0.6]);
    W('Front Wall B', [0, H / 2, 10], [12, H, 0.6]);
    W('Front Wall C', [15, H / 2, 10], [10, H, 0.6]);
    W('Front Wall Top L', [-8, H - 1, 10], [4, 2, 0.6]);
    W('Front Wall Top R', [8, H - 1, 10], [4, 2, 0.6]);
    const IW = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#f1e6cf', { pattern: 'none', parent: sch.id });
    IW('Hall Wall A', [-16.5, H / 2, 17], [7, H, 0.4]);
    IW('Hall Wall B', [0, H / 2, 17], [20, H, 0.4]);
    IW('Hall Wall C', [16.5, H / 2, 17], [7, H, 0.4]);
    IW('Class Divider', [0, H / 2, 21.5], [0.4, H, 9]);
    solid(s, 'Roof', 'cube', [0, H + 0.25, 18], [41.5, 0.5, 17.5], '#5b4a5f', { pattern: 'tiles', parent: sch.id });
    solid(s, 'Hall Floor', 'cube', [0, 0.03, 18], [39, 0.06, 15.4], '#e8dcc0', { pattern: 'tiles', tiling: 0.6, parent: sch.id, collider: false });
    solid(s, 'School Sign', 'cube', [0, H + 1.3, 9.6], [12, 1.6, 0.3], '#2f5aa8', { parent: sch.id, collider: false });
    for (let i = 0; i < 10; i++) solid(s, 'Locker', 'cube', [-7 + i * 1.1 + (i > 4 ? 2.6 : 0), 1.1, 16.4], [1, 2.2, 0.8], i % 2 ? '#3f7fd9' : '#4a8ae6', { pattern: 'stripes', tiling: 0.6, parent: sch.id });
    // classrooms
    [-10, 10].forEach((cx, k) => {
      const room = group(s, k ? 'Classroom East' : 'Classroom West', [cx, 0, 21.5], { parent: sch.id });
      solid(s, 'Chalkboard', 'cube', [0, 2.4, 4.15], [7, 2.2, 0.15], '#2d5a3f', { parent: room.id });
      solid(s, 'Teacher Desk', 'cube', [0, 0.5, 2.8], [3, 1, 1.2], '#9a6a44', { pattern: 'planks', parent: room.id });
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) solid(s, 'Desk', 'cube', [-4.5 + c * 4.5, 0.4, -2.2 + r * 2.6], [1.8, 0.8, 1], '#c89a6a', { pattern: 'planks', parent: room.id });
      obj(s, 'Ceiling Lamp', [{ type: 'Light', kind: 'point', color: '#fff2d6', brightness: 1.1, range: 14, shadows: false }], { position: [0, 5, 0] }, { parent: room.id });
    });
    obj(s, 'Hall Lamp', [{ type: 'Light', kind: 'point', color: '#fff2d6', brightness: 1, range: 16, shadows: false }], { position: [0, 5, 13.5] }, { parent: sch.id });

    // gym (west)
    const gym = group(s, 'Gym', [-30, 0, -2]);
    const G = (n, pos, scale) => solid(s, n, 'cube', pos, scale, '#d8a24a', { pattern: 'bricks', tiling: 0.8, parent: gym.id });
    G('Gym Back', [-6, 3.5, 0], [0.6, 7, 16]);
    G('Gym North', [0, 3.5, 8], [12, 7, 0.6]);
    G('Gym South', [0, 3.5, -8], [12, 7, 0.6]);
    G('Gym Front A', [6, 3.5, 5], [0.6, 7, 6]);
    G('Gym Front B', [6, 3.5, -5], [0.6, 7, 6]);
    G('Gym Front Top', [6, 6, 0], [0.6, 2, 4]);
    solid(s, 'Gym Roof', 'cube', [0, 7.25, 0], [12.8, 0.5, 16.8], '#7a3b3b', { parent: gym.id });
    solid(s, 'Gym Floor', 'cube', [0, 0.03, 0], [11.4, 0.06, 15.4], '#e0a85a', { pattern: 'planks', tiling: 0.5, parent: gym.id, collider: false });
    solid(s, 'Mat', 'cube', [-2, 0.15, 3], [3, 0.3, 4], '#3a6fd1', { parent: gym.id });
    solid(s, 'Crate', 'cube', [-3, 0.6, -4.5], [1.2, 1.2, 1.2], '#a0774f', { pattern: 'planks', parent: gym.id, rb: { mass: 2 } });
    obj(s, 'Gym Lamp', [{ type: 'Light', kind: 'point', color: '#ffe8c4', brightness: 1.2, range: 15, shadows: false }], { position: [0, 6, 0] }, { parent: gym.id });

    // playground (east)
    const pg = group(s, 'Playground', [24, 0, -2]);
    solid(s, 'Sandbox', 'cube', [-4, 0.15, 2], [5, 0.3, 5], '#f3dc9b', { parent: pg.id });
    solid(s, 'Tower', 'cube', [4, 1.5, 3], [3, 3, 3], '#ff6b6b', { pattern: 'dots', parent: pg.id });
    solid(s, 'Slide', 'ramp', [4, 1.5, -1.5], [2, 3, 6], '#ffd23f', { style: 'shiny', rot: [0, 180, 0], parent: pg.id });
    solid(s, 'Climb Ramp', 'ramp', [4, 1.5, 7.5], [2.4, 3, 6], '#5cc8ff', { rot: [0, 180, 0], parent: pg.id, pattern: 'stripes' });
    // basketball court
    solid(s, 'Court', 'cube', [24, 0.03, -24], [16, 0.06, 18], '#e9814a', { pattern: 'grid', tiling: 0.25, collider: false });
    [[-8.5], [8.5]].forEach(([dx], k) => {
      const hp = group(s, 'Hoop', [24 + dx, 0, -24]);
      solid(s, 'Pole', 'cylinder', [0, 1.8, 0], [0.25, 3.6, 0.25], '#cfd6dd', { style: 'metal', parent: hp.id });
      solid(s, 'Backboard', 'cube', [k ? -0.3 : 0.3, 3.6, 0], [0.12, 1.4, 2], '#ffffff', { parent: hp.id });
      solid(s, 'Rim', 'torus', [k ? -0.8 : 0.8, 3.2, 0], [1.1, 1.1, 1.1], '#ff5a1f', { rot: [90, 0, 0], parent: hp.id, collider: false });
    });
    solid(s, 'Basketball', 'sphere', [22, 0.4, -22], [0.7, 0.7, 0.7], '#e86a1e', { rb: { mass: 0.5, bounciness: 0.75, friction: 0.6 } });
    // courtyard details
    solid(s, 'Flagpole', 'cylinder', [-6, 4, -34], [0.2, 8, 0.2], '#d0d6dc', { style: 'metal' });
    solid(s, 'Flag', 'cube', [-5.1, 7.3, -34], [1.6, 1, 0.05], '#ff4f5a', { collider: false });
    [[-10, -12], [10, -12], [-10, 2.5], [10, 2.5]].forEach(([x, z]) => solid(s, 'Bench', 'cube', [x, 0.35, z], [3, 0.2, 0.9], '#a8744a', { pattern: 'planks' }));
    solid(s, 'Trash Bin', 'cylinder', [12, 0.7, 30], [1, 1.4, 1], '#4b6f8f', { style: 'shiny' });
    solid(s, 'Trash Bin 2', 'cylinder', [14, 0.7, 30], [1, 1.4, 1], '#4b8f5f', { style: 'shiny' });
    solid(s, 'Dumpster', 'cube', [-12, 1, 31], [5, 2, 2.6], '#3d6e4a', { style: 'shiny' });
    [[-34, -34], [-26, -36], [34, -34], [34, 14], [-34, 22], [30, 34], [-30, 34], [-14, -30], [14, -30], [-24, 26], [26, 26]].forEach(([x, z], i) => tree(s, x, z, 4 + (i % 3)));

    // homework pages
    [[-10, 1.2, 19.3], [6, 1.2, 14], [28, 3.6, 1], [-31, 1.2, -6], [-12, 1.2, 33.5]].forEach((pos, i) =>
      solid(s, 'Homework Page', 'cube', pos, [0.7, 0.9, 0.06], '#ffffff', { style: 'glow', tag: 'Page', trigger: true, script: page }));

    // characters
    player(s, [0, 1, -30], 'first', 0);
    const j = obj(s, 'Janitor', [mr('capsule', '#7a5fb5', { style: 'toon' }), col({ shape: 'capsule' }), { type: 'Rigidbody', mass: 3, friction: 0, freezeRotation: [true, true, true], drag: 0 }, scr(jan)], { position: [-22, 1, 6], scale: [1.1, 1.1, 1.1] }, { tag: 'Enemy' });
    solid(s, 'Cap', 'cylinder', [0, 1.05, 0], [0.9, 0.25, 0.9], '#3a3550', { parent: j.id, collider: false });
    solid(s, 'Cap Brim', 'cube', [0, 0.95, 0.42], [0.8, 0.06, 0.4], '#3a3550', { parent: j.id, collider: false });
    solid(s, 'Eye L', 'sphere', [-0.2, 0.55, 0.42], [0.2, 0.2, 0.12], '#fff7c2', { parent: j.id, collider: false, style: 'glow' });
    solid(s, 'Eye R', 'sphere', [0.2, 0.55, 0.42], [0.2, 0.2, 0.12], '#fff7c2', { parent: j.id, collider: false, style: 'glow' });
    solid(s, 'Mop Stick', 'cylinder', [0.6, 0.2, 0.25], [0.08, 2.2, 0.08], '#b08a5a', { parent: j.id, collider: false, rot: [20, 0, 0] });
    solid(s, 'Mop Head', 'cube', [0.6, -0.85, 0.62], [0.5, 0.25, 0.4], '#e8e2d0', { parent: j.id, collider: false });
    const sColors = ['#5cc8ff', '#9be564', '#ff9d2e'];
    [[-6, -6], [8, -20], [18, 4]].forEach(([x, z], i) => {
      const st = obj(s, 'Student', [mr('capsule', sColors[i], { style: 'toon' }), col({ shape: 'capsule' }), scr(student)], { position: [x, 0.9, z], scale: [0.85, 0.9, 0.85] }, { tag: 'Student' });
      solid(s, 'Backpack', 'cube', [0, 0.25, -0.5], [0.7, 0.8, 0.35], '#3a3a6a', { parent: st.id, collider: false });
    });
    obj(s, 'Game Manager', [scr(gm)]);
    ui(s, 'PagesText', 'Homework: 0 / 5', 'top-left', 22, 20, 30);
    ui(s, 'GoalText', 'Find 5 homework pages, then escape through the front gate!', 'bottom', 0, 64, 18, { font: 'clean' });
    return p;
  });

  /* ---------------- Obstacle course ---------------- */
  def('sky', 'Sky Hop', 'A third-person obstacle course over lava with moving platforms, spinners and checkpoints.', 'Platformer', () => {
    const p = project('Sky Hop');
    const s = scene(p, 'Course', { sky: 'sunset', fogDistance: 180 });
    const lava = script(p, 'Lava', '# Touching lava sends you back to the last checkpoint.\n\nwhen touch "Player"\n    playSound "hurt"\n    shake 0.4\n    Player.goTo respawn\nend\n');
    const cp = script(p, 'Checkpoint', '# Reach this to save your spot.\nglobal respawn = (0, 3, 0)\nreached = false\n\nwhen touch "Player"\n    if not reached\n        reached = true\n        respawn = position + (0, 2, 0)\n        playSound "powerup"\n        burst "sparkle"\n        setColor "#7CFF6B"\n        showMessage "Checkpoint!", 1.5\n    end\nend\n');
    const mover = script(p, 'Moving Platform', '# Slides back and forth. You ride along.\nmoveBy = (6, 0, 0)\nseconds = 2\n\nwhen start\n    home = position\n    forever\n        glideTo home + moveBy, seconds\n        wait 0.4\n        glideTo home, seconds\n        wait 0.4\n    end\nend\n');
    const spinner = script(p, 'Spinner', '# Spins around. Jump over it!\nspeed = 90\n\nwhen start\n    spin speed\nend\n');
    const goal = script(p, 'Finish Line', '# Reach this to win!\n\nwhen touch "Player"\n    burst "confetti"\n    win "You hopped the whole course in {round(time)} seconds!"\nend\n');
    const timer = script(p, 'Timer', '# Shows how long you have been playing.\nwhen update\n    TimeText.text = "Time: {round(time)}"\nend\n');
    sun(s, [35, 60, 0]);
    solid(s, 'Lava', 'cube', [0, -3, 40], [220, 1, 220], '#ff5a1f', { style: 'glow', trigger: true, script: lava, pattern: 'none' });
    const plat = (n, pos, scale, color, o) => solid(s, n, 'cube', pos, scale, color, Object.assign({ pattern: 'grid', tiling: 0.5 }, o || {}));
    plat('Start', [0, 0, 0], [8, 1, 8], '#5cc8ff');
    player(s, [0, 1.6, -1], 'third', 0);
    plat('Hop 1', [0, 0, 8], [3, 1, 3], '#ffd23f');
    plat('Hop 2', [3, 0.6, 12.5], [3, 1, 3], '#ffd23f');
    plat('Hop 3', [-1, 1.2, 17], [3, 1, 3], '#ffd23f');
    plat('Bridge', [-1, 1.2, 24], [2, 1, 9], '#c58bff');
    solid(s, 'Checkpoint 1', 'cylinder', [-1, 1.9, 29.5], [2.4, 0.3, 2.4], '#ffffff', { trigger: true, script: cp, style: 'shiny' });
    plat('Platform A', [-1, 1.2, 31], [6, 1, 5], '#9be564');
    plat('Mover', [-6, 1.2, 37], [3.5, 0.6, 3.5], '#ff9d2e', { script: mover, vars: { moveBy: [12, 0, 0] } });
    plat('Platform B', [10, 1.2, 43], [6, 1, 6], '#9be564');
    plat('Spin Base', [10, 1.2, 53], [12, 1, 12], '#5cc8ff');
    const sp = solid(s, 'Spin Bar', 'cube', [10, 2.2, 53], [11, 0.5, 0.6], '#ff4f5a', { script: spinner, style: 'shiny' });
    solid(s, 'Spin Hub', 'cylinder', [10, 2.2, 53], [1, 1.2, 1], '#ffffff', {});
    solid(s, 'Checkpoint 2', 'cylinder', [10, 1.9, 58.2], [2.4, 0.3, 2.4], '#ffffff', { trigger: true, script: cp, style: 'shiny' });
    solid(s, 'Ramp Up', 'ramp', [10, 3.2, 63], [4, 3, 6], '#ffd23f', { pattern: 'stripes' });
    plat('High Ground', [10, 4.2, 69], [6, 1, 6], '#c58bff');
    plat('Step 1', [5, 5, 74], [2.5, 1, 2.5], '#ffd23f');
    plat('Step 2', [0, 6, 77], [2.5, 1, 2.5], '#ffd23f');
    plat('Step 3', [-5, 7, 80], [2.5, 1, 2.5], '#ffd23f');
    plat('Finish Platform', [-5, 7, 88], [8, 1, 8], '#ffffff', { pattern: 'checker', tiling: 1 });
    solid(s, 'Finish Line', 'cube', [-5, 8.6, 90], [5, 2.2, 0.6], '#ffd23f', { style: 'glow', trigger: true, script: goal });
    solid(s, 'Finish Pole L', 'cylinder', [-7.8, 9, 90], [0.3, 4, 0.3], '#ffffff', {});
    solid(s, 'Finish Pole R', 'cylinder', [-2.2, 9, 90], [0.3, 4, 0.3], '#ffffff', {});
    obj(s, 'Timer', [scr(timer)]);
    ui(s, 'TimeText', 'Time: 0', 'top-right', 22, 20, 30);
    ui(s, 'HelpText', 'Reach the golden finish line. Lava sends you back to the last checkpoint.', 'top-left', 22, 20, 18, { font: 'clean' });
    return p;
  });

  /* ---------------- Physics playground ---------------- */
  def('physics', 'Physics Playground', 'Click to launch balls at towers of boxes, bowling pins and a domino line.', 'Physics', () => {
    const p = project('Physics Playground');
    const s = scene(p, 'Playground', { sky: 'day' });
    const shooter = script(p, 'Ball Shooter', '# Click to shoot copies of the hidden "Ball" object.\npower = 26\n\nwhen mouse pressed\n    ball = spawn("Ball", camera.position + camera.forward * 1.5)\n    ball.velocity = camera.forward * power\n    playSound "pop"\nend\n\nwhen key pressed "r"\n    restart\nend\n');
    const ballScript = script(p, 'Ball', '# Each ball disappears after a while so the game stays fast.\nwhen start\n    wait 12\n    fadeTo 0, 0.5\n    destroy\nend\n');
    sun(s, [55, -30, 0]);
    solid(s, 'Ground', 'plane', [0, 0, 0], [80, 1, 80], '#cfc6b8', { pattern: 'checker', tiling: 0.5 });
    const pl = player(s, [0, 1, -12], 'first', 0);
    pl.components.push(scr(shooter));
    solid(s, 'Ball', 'sphere', [0, -20, 0], [0.6, 0.6, 0.6], '#ff4f5a', { style: 'shiny', active: false, rb: { mass: 3, bounciness: 0.5, friction: 0.4 }, script: ballScript });
    const colors = ['#ffd23f', '#5cc8ff', '#9be564', '#ff9d2e', '#c58bff'];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5 - y; x++) solid(s, 'Box', 'cube', [-6 + x * 1.02 + y * 0.51, 0.5 + y * 1.0, 6], [1, 1, 1], colors[(x + y) % 5], { pattern: 'planks', rb: { mass: 1, friction: 0.6 } });
    for (let y = 0; y < 8; y++) solid(s, 'Tower Block', 'cube', [6, 0.5 + y, 6], [1.2, 1, 1.2], y % 2 ? '#ff6b6b' : '#ffffff', { rb: { mass: 0.8, friction: 0.7 } });
    // bowling
    solid(s, 'Lane', 'cube', [12, 0.05, 2], [3, 0.1, 18], '#e7c38f', { pattern: 'planks' });
    [[0, 0], [-0.4, 0.7], [0.4, 0.7], [-0.8, 1.4], [0, 1.4], [0.8, 1.4]].forEach(([dx, dz]) => solid(s, 'Pin', 'cylinder', [12 + dx, 0.75, 9 + dz], [0.35, 1.3, 0.35], '#ffffff', { style: 'shiny', rb: { mass: 0.6, friction: 0.5 } }));
    // dominoes
    for (let i = 0; i < 14; i++) solid(s, 'Domino', 'cube', [-14, 0.8, -4 + i * 1.1], [1.2, 1.6, 0.25], colors[i % 5], { rb: { mass: 0.5, friction: 0.6 } });
    solid(s, 'Ramp', 'ramp', [-4, 1, -2], [4, 2, 5], '#9a9390', { pattern: 'stone' });
    solid(s, 'Big Ball', 'sphere', [-4, 3, -2], [1.6, 1.6, 1.6], '#5cc8ff', { style: 'shiny', rb: { mass: 4, bounciness: 0.3 } });
    ui(s, 'HelpText', 'Click to shoot balls · R to reset', 'top-left', 22, 20, 22);
    return p;
  });

  T.get = id => T.list.find(t => t.id === id) || null;
  T.build = id => { const t = T.get(id) || T.list[0]; return t.build(); };
  return T;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'templates', fn: FizzTemplatesModule });
FizzTemplatesModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
