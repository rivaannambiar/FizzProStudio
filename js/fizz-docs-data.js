/*!
 * Fizz Studio — reference data for the Fizz language.
 * One list of every event, command, function and property. The code editor's
 * autocomplete, the in-studio cheat sheet and the docs pages are all built from it.
 */
(function (root) {
'use strict';
function FizzDocsModule(Fizz) {
  'use strict';
  const C = (name, syntax, desc, example, extra) => Object.assign({ name, syntax, desc, example, kind: 'command' }, extra || {});
  const F = (name, syntax, desc, example, returns, extra) => Object.assign({ name, syntax, desc, example, kind: 'function', returns }, extra || {});
  const V = (name, desc, example, extra) => Object.assign({ name, syntax: name, desc, example, kind: 'value' }, extra || {});
  const P = (name, desc, example, extra) => Object.assign({ name, syntax: 'thing.' + name, desc, example, kind: 'property' }, extra || {});

  const events = [
    { name: 'start', syntax: 'when start', desc: 'Runs once, when the game starts (or when this object is spawned).', example: 'when start\n    say "Hello!"\nend' },
    { name: 'update', syntax: 'when update', desc: 'Runs every frame, about 60 times a second. Great for things that keep happening. Use `delta` to make speeds per second.', example: 'when update\n    if holding("e")\n        turn 90 * delta\n    end\nend' },
    { name: 'clicked', syntax: 'when clicked', desc: 'Runs when the player clicks this object (or this button, for UI buttons).', example: 'when clicked\n    setColor "red"\nend' },
    { name: 'touch', syntax: 'when touch "Name"', desc: 'Runs when this object starts touching something. Put a name or a tag in quotes to only react to those things, or leave it out to react to anything. `other` is the thing you touched.', example: 'when touch "Player"\n    playSound "coin"\n    destroy\nend' },
    { name: 'leave', syntax: 'when leave "Name"', desc: 'Runs when this object stops touching something. `other` is the thing you stopped touching.', example: 'when leave "Player"\n    say "Bye!"\nend' },
    { name: 'key pressed', syntax: 'when key pressed "space"', desc: 'Runs when a key goes down. Also: `when key released "e"`. See the list of key names below.', example: 'when key pressed "e"\n    say "You pressed E"\nend' },
    { name: 'mouse pressed', syntax: 'when mouse pressed', desc: 'Runs when the mouse button is pressed anywhere in the game. Also: `when mouse released`.', example: 'when mouse pressed\n    playSound "laser"\nend' },
    { name: 'message', syntax: 'when message "door open"', desc: 'Runs when any object uses `broadcast` with the same message. This is how objects talk to each other.', example: 'when message "door open"\n    glideTo position + (0, 4, 0), 1\nend' },
    { name: 'interact', syntax: 'when interact', desc: 'Runs when the player walks up to this object and presses E. The object shows a "Press E" prompt by itself.', example: 'when interact\n    say "You found a secret!"\nend' },
    { name: 'every', syntax: 'every 2 seconds', desc: 'Runs again and again, waiting that many seconds in between.', example: 'every 3 seconds\n    spawn "Coin", (random(-10, 10), 1, random(-10, 10))\nend' }
  ];

  const categories = [
    { id: 'movement', title: 'Movement', blurb: 'Move, turn and slide things around. Commands work on the object the script is on, or on another object: `Door.moveUp 2`.', items: [
      C('move', 'move x, y, z', 'Moves by that much, right now. x is left/right, y is up/down, z is forward/back in the world.', 'move 0, 1, 0'),
      C('moveForward', 'moveForward distance', 'Moves in the direction this object is facing. Use a minus number to go backwards.', 'moveForward 2'),
      C('moveBack', 'moveBack distance', 'Moves backwards, away from where it is facing.', 'moveBack 1'),
      C('moveRight', 'moveRight distance', 'Moves to its own right side. Use a minus number to go left.', 'moveRight 1'),
      C('moveLeft', 'moveLeft distance', 'Moves to its own left side.', 'moveLeft 1'),
      C('moveUp', 'moveUp distance', 'Moves straight up. Use a minus number to go down.', 'moveUp 3'),
      C('moveDown', 'moveDown distance', 'Moves straight down.', 'moveDown 1'),
      C('turn', 'turn degrees', 'Turns right by that many degrees. Use a minus number to turn left.', 'turn 90'),
      C('face', 'face target', 'Turns to face something (an object or a position) while staying upright.', 'face Player'),
      C('lookAt', 'lookAt target', 'Points straight at something, tilting up or down if needed.', 'lookAt (0, 10, 0)'),
      C('goTo', 'goTo x, y, z', 'Jumps straight to a position or to another object. Also called `teleport`.', 'goTo Checkpoint'),
      C('glideTo', 'glideTo target, seconds', 'Slides smoothly to a position or object over some seconds. The script waits until it arrives.', 'glideTo (0, 5, 0), 2'),
      C('chase', 'chase target, speed', 'Keeps walking toward something at that speed (units per second) until you use `stopChasing`. Walls slow it down.', 'chase Player, 3'),
      C('stopChasing', 'stopChasing', 'Stops chasing.', 'stopChasing'),
      C('wander', 'wander speed', 'Walks around in random directions at that speed. Use `stopMoving` to stop.', 'wander 2'),
      C('spin', 'spin speed', 'Keeps spinning around, in degrees per second. `spin 0` stops it.', 'spin 90'),
      C('float', 'float height', 'Keeps bobbing up and down by that height. `float 0` stops it.', 'float 0.3'),
      C('stopMoving', 'stopMoving', 'Stops chasing, wandering, spinning, floating and any physics speed.', 'stopMoving'),
    ] },
    { id: 'physics', title: 'Physics', blurb: 'Give an object a Rigidbody in the Inspector and it falls, bounces and gets pushed around. These commands work with physics.', items: [
      C('push', 'push x, y, z', 'Gives a shove. Adds that much speed in each direction. Needs a Rigidbody or a Player Controller.', 'push 0, 8, 0'),
      C('pushForward', 'pushForward strength', 'Shoves it in the direction it is facing.', 'pushForward 10'),
      C('jump', 'jump height', 'Jumps up if it is standing on something. The player uses its own jump height when you leave the number out.', 'jump 2'),
      C('setGravity', 'setGravity amount', 'Changes gravity for the whole game. Normal is -18. Try -4 for the moon.', 'setGravity -4'),
    ] },
    { id: 'looks', title: 'Looks', blurb: 'Change how things look.', items: [
      C('setColor', 'setColor color', 'Changes the color. Use a name like "red" or a code like "#ff8800".', 'setColor "gold"'),
      C('show', 'show', 'Makes it visible and solid again.', 'show'),
      C('hide', 'hide', 'Makes it invisible. Hidden things can\'t be touched.', 'hide'),
      C('say', 'say text, seconds', 'Shows a speech bubble above it. The seconds are optional.', 'say "Hi there!" for 2 seconds'),
      C('growTo', 'growTo size, seconds', 'Smoothly changes its size. Size can be one number or (x, y, z). Waits until done.', 'growTo 2, 0.5'),
      C('fadeTo', 'fadeTo amount, seconds', 'Smoothly changes how see-through it is. 0 is invisible and 1 is solid. Waits until done.', 'fadeTo 0, 1'),
      C('burst', 'burst effect', 'Makes a burst of particles. Effects: "confetti", "sparkle", "smoke", "boom", "hearts".', 'burst "confetti"'),
      C('playAnimation', 'playAnimation name', 'Plays an animation from an imported 3D model, like "Walk" or "Run".', 'playAnimation "Run"'),
      C('setSky', 'setSky style', 'Changes the sky. Styles: "day", "sunset", "night", "space", or a color.', 'setSky "night"'),
    ] },
    { id: 'objects', title: 'Objects', blurb: 'Create, find and remove things in your game.', items: [
      C('spawn', 'spawn name, position', 'Makes a copy of an object or prefab. The position is optional. Use brackets to keep the copy: `ball = spawn("Ball", position)`.', 'spawn "Coin", (0, 1, 5)', { returns: 'the new object' }),
      C('destroy', 'destroy thing', 'Removes something from the game. Leave the thing out to remove this object.', 'destroy other'),
      C('destroyClones', 'destroyClones "name"', 'Removes every copy made with spawn of that thing, but keeps the original. Leave the name out to remove all spawned copies.', 'destroyClones "Cafe Student O"'),
      F('countClones', 'countClones("name")', 'How many spawned copies of that thing are still in the game.', 'if countClones("Cafe Student O") > 5', 'a number'),
      P('isClone', 'yes if this object was made with spawn.', 'if me.isClone'),
      F('find', 'find("name")', 'Finds the object with that name or tag.', 'door = find("Door")', 'an object, or nothing'),
      F('findAll', 'findAll("name")', 'Finds every object with that name or tag.', 'for each c in findAll("Coin")\n    c.setColor "gold"\nend', 'a list'),
      F('closest', 'closest("name")', 'Finds the nearest object with that name or tag.', 'target = closest("Enemy")', 'an object, or nothing'),
      F('count', 'count("name")', 'Counts the objects with that name or tag.', 'if count("Coin") == 0\n    win "All coins!"\nend', 'a number'),
      F('exists', 'exists(thing)', 'True if the thing is still in the game.', 'if exists(target)\n    chase target, 3\nend', 'true/false'),
      F('distanceTo', 'distanceTo(target)', 'How far this object is from something.', 'if distanceTo(Player) < 3\n    say "Boo!"\nend', 'a number'),
      F('distance', 'distance(a, b)', 'How far apart two things or positions are.', 'd = distance(Player, Goal)', 'a number'),
      F('touching', 'touching("name")', 'True while this object is touching something with that name or tag.', 'if touching("Water")\n    say "Splash!"\nend', 'true/false'),
      F('lookingAt', 'lookingAt()', 'The object in the middle of the screen, if it is close (within 6 units). Great for "press E to open".', 'when key pressed "e"\n    thing = lookingAt()\n    if thing is "Door"\n        thing.glideTo thing.position + (0, 4, 0), 1\n    end\nend', 'an object, or nothing'),
    ] },
    { id: 'sound', title: 'Sound', blurb: 'Built-in sounds work with no files. Imported sounds use their name from the Project panel.', items: [
      C('playSound', 'playSound name, volume', 'Plays a sound once. Volume is optional (0 to 1). Built-in sounds: coin, jump, hit, hurt, win, lose, click, powerup, boom, laser, bell, pop, step.', 'playSound "coin"'),
      C('playMusic', 'playMusic name, volume', 'Plays music on repeat. Built-in songs: "happy", "spooky", "chase". Or use an imported sound.', 'playMusic "happy", 0.4'),
      C('stopMusic', 'stopMusic', 'Stops the music.', 'stopMusic'),
    ] },
    { id: 'game', title: 'Game', blurb: 'Messages, timing, winning and losing.', items: [
      C('wait', 'wait seconds', 'Pauses this script for some seconds. The rest of the game keeps going.', 'wait 2'),
      C('broadcast', 'broadcast message', 'Sends a message to every object. Objects react with `when message`.', 'broadcast "door open"'),
      C('showMessage', 'showMessage text, seconds', 'Shows big text in the middle of the screen. Seconds are optional.', 'showMessage "Level 2!", 3'),
      C('win', 'win text', 'Ends the game with a happy "you win" screen.', 'win "You escaped!"'),
      C('lose', 'lose text', 'Ends the game with a "game over" screen.', 'lose "The janitor caught you!"'),
      C('restart', 'restart', 'Starts this scene again from the beginning.', 'restart'),
      C('loadScene', 'loadScene name', 'Goes to another scene. Global variables keep their values.', 'loadScene "Level 2"'),
      C('shake', 'shake strength, seconds', 'Shakes the camera. Both numbers are optional.', 'shake 0.5'),
      C('print', 'print value', 'Writes something in the Console panel. Handy for checking values while you build.', 'print "score is {score}"'),
    ] },
    { id: 'input', title: 'Keys & mouse', blurb: 'Check what the player is pressing. Use these inside `if`.', items: [
      F('holding', 'holding("key")', 'True while the key is held down. Use "mouse" for the mouse button.', 'if holding("shift")\n    say "Running!"\nend', 'true/false'),
      F('pressed', 'pressed("key")', 'True only in the moment the key goes down.', 'if pressed("space")\n    jump\nend', 'true/false'),
      F('released', 'released("key")', 'True only in the moment the key comes back up.', 'if released("e")\n    say "Let go"\nend', 'true/false'),
      V('mouseX', 'Where the mouse is across the game view, from 0 (left) to 1 (right).', 'print mouseX'),
      V('mouseY', 'Where the mouse is down the game view, from 0 (top) to 1 (bottom).', 'print mouseY'),
    ] },
    { id: 'math', title: 'Numbers & math', blurb: 'Functions give back an answer, so you use them with brackets.', items: [
      F('random', 'random(low, high)', 'A random number between low and high. Whole numbers give whole answers.', 'dice = random(1, 6)', 'a number'),
      F('pick', 'pick(list)', 'Picks a random item from a list.', 'say pick(["Hi!", "Hello!", "Yo!"])', 'an item'),
      F('chance', 'chance(percent)', 'True some percent of the time.', 'if chance(25)\n    say "Lucky!"\nend', 'true/false'),
      F('round', 'round(number)', 'Rounds to the nearest whole number. `round(x, 2)` keeps 2 decimals.', 'print round(3.7)', 'a number'),
      F('floor', 'floor(number)', 'Rounds down.', 'print floor(3.7)', 'a number'),
      F('ceil', 'ceil(number)', 'Rounds up.', 'print ceil(3.2)', 'a number'),
      F('abs', 'abs(number)', 'Removes the minus sign.', 'print abs(-5)', 'a number'),
      F('min', 'min(a, b)', 'The smallest of the numbers.', 'print min(3, 8)', 'a number'),
      F('max', 'max(a, b)', 'The biggest of the numbers.', 'print max(3, 8)', 'a number'),
      F('clamp', 'clamp(number, low, high)', 'Keeps a number between low and high.', 'health = clamp(health, 0, 100)', 'a number'),
      F('lerp', 'lerp(a, b, amount)', 'A value part of the way from a to b. 0.5 is halfway.', 'print lerp(0, 10, 0.5)', 'a number'),
      F('sqrt', 'sqrt(number)', 'The square root.', 'print sqrt(16)', 'a number'),
      F('sin', 'sin(degrees)', 'Sine of an angle in degrees. Good for waves and bobbing.', 'y = sin(time * 90)', 'a number'),
      F('cos', 'cos(degrees)', 'Cosine of an angle in degrees.', 'x = cos(time * 90)', 'a number'),
      F('vec', 'vec(x, y, z)', 'Makes a position. Same as writing (x, y, z).', 'spot = vec(0, 2, 0)', 'a position'),
      F('length', 'length(thing)', 'How many items in a list, letters in text, or how long a position arrow is.', 'print length(items)', 'a number'),
      F('text', 'text(value)', 'Turns anything into text.', 'label = text(42)', 'text'),
      F('number', 'number(text)', 'Turns text like "12" into the number 12.', 'n = number("12")', 'a number'),
      F('join', 'join(list, between)', 'Joins a list into one piece of text.', 'print join(names, " and ")', 'text'),
      F('upper', 'upper(text)', 'Text in CAPITAL letters.', 'say upper("boo")', 'text'),
      F('lower', 'lower(text)', 'Text in small letters.', 'print lower("HI")', 'text'),
      F('range', 'range(from, to)', 'A list of whole numbers from one number to another.', 'for each n in range(1, 5)\n    print n\nend', 'a list'),
    ] },
    { id: 'values', title: 'Built-in values', blurb: 'Names that always mean something.', items: [
      V('me', 'The object this script is on.', 'print me.name'),
      V('other', 'Inside `when touch`, `when leave` and `when clicked`: the other object.', 'when touch\n    print other.name\nend'),
      V('delta', 'Seconds since the last frame (about 0.016). Multiply speeds by it in `when update`.', 'moveForward 5 * delta'),
      V('time', 'Seconds since the game started.', 'if time > 60\n    lose "Out of time!"\nend'),
      V('player', 'The object with the Player Controller.', 'chase player, 2'),
      V('camera', 'The game camera. Has position and forward.', 'ball = spawn("Ball", camera.position)'),
      V('key', 'Inside `when key pressed`: the name of the key.', 'print key'),
      V('pi', 'The number 3.14159…', 'print pi'),
      V('nothing', 'No value at all. `find` gives back nothing when it can\'t find a thing.', 'if find("Boss") is nothing\n    win "Boss gone!"\nend'),
    ] },
    { id: 'properties', title: 'Object properties', blurb: 'Every object has these. Read them or change them: `Door.position.y = 4`. On the object a script belongs to you can leave out `me.` for position, rotation, scale, color, visible, velocity, opacity, grounded and forward.', items: [
      P('name', 'The object\'s name, shown in the Hierarchy.', 'print other.name'),
      P('tag', 'A group name, like "Coin" or "Enemy". Set it in the Inspector.', 'if other.tag is "Enemy"\n    lose\nend'),
      P('position', 'Where it is, as (x, y, z).', 'position = (0, 10, 0)'),
      P('x', 'Shortcut for position.x. Also y and z.', 'if Player.y < -10\n    restart\nend'),
      P('rotation', 'Which way it is turned, in degrees around each axis.', 'rotation = (0, 180, 0)'),
      P('scale', 'Its size on each axis.', 'scale = (2, 2, 2)'),
      P('color', 'Its color.', 'color = "hotpink"'),
      P('opacity', 'How solid it looks, from 0 (invisible) to 1 (solid).', 'opacity = 0.5'),
      P('visible', 'Whether it can be seen and touched.', 'visible = false'),
      P('velocity', 'Its physics speed as (x, y, z). Needs a Rigidbody or Player Controller.', 'velocity = (0, 10, 0)'),
      P('forward', 'The direction it is facing, as an arrow one unit long.', 'ball.velocity = camera.forward * 20'),
      P('right', 'The direction to its right.', 'move right * 2'),
      P('grounded', 'True if it is standing on something.', 'if grounded\n    jump 2\nend'),
      P('text', 'For UI Text and UI Button objects: the words shown.', 'ScoreText.text = "Score: {score}"'),
      P('walkSpeed', 'For the player: how fast it walks. Also runSpeed and jumpHeight.', 'player.walkSpeed = 8'),
      P('climbSlopes', 'Set to yes on something with a Rigidbody that uses chase, follow or wander, so it walks up ramps and stairs (up to about 70°) instead of going around them.', 'me.climbSlopes = yes'),
      P('climbSteep', 'Like climbSlopes, but it also walks up very steep slopes, almost straight up (like a spider).', 'me.climbSteep = yes'),
      P('canMove', 'For the player: set to false to freeze the controls.', 'player.canMove = false'),
    ] },
    { id: 'lists', title: 'Lists & text', blurb: 'Lists hold many things: `bag = ["key", "map"]`. Lists start counting at 1, so bag[1] is "key".', items: [
      C('add', 'list.add(item)', 'Puts an item at the end of the list.', 'bag.add("coin")', { method: true }),
      C('remove', 'list.remove(item)', 'Takes an item out of the list.', 'bag.remove("key")', { method: true }),
      F('has', 'list.has(item)', 'True if the item is in the list. Text has it too: "hello".has("ell").', 'if bag.has("key")\n    say "Door unlocked"\nend', 'true/false', { method: true }),
      P('length', 'How many items are in a list (or letters in text).', 'print bag.length', { method: true }),
      P('first', 'The first item. Also `last`.', 'print bag.first', { method: true }),
      C('clear', 'list.clear()', 'Empties the list.', 'bag.clear()', { method: true }),
      C('shuffle', 'list.shuffle()', 'Mixes the list into a random order.', 'cards.shuffle()', { method: true }),
      F('split', 'text.split(" ")', 'Cuts text into a list of pieces.', 'words = "a b c".split(" ")', 'a list', { method: true }),
    ] },
    { id: 'animation', title: 'Animation & characters', blurb: 'Anything with a Character Rig can walk, run, crawl, dance, wave, jumpscare and talk. Built-in characters (Add › Characters) already have one. Animations: idle, walk, run, sneak, crawl, jump, fall, dance, disco, wave, celebrate, clap, point, attack, jumpscare, scared, sit, sleep, dead, spin, wobble, hop, float, lookaround, talk, swim, squash.', items: [
      C('animate', 'animate "dance"', 'Plays an animation. Moves like wave and attack play once; dance, sit and sleep keep going until you stop them.', 'when clicked\n    animate "dance"\nend'),
      C('stopAnimation', 'stopAnimation', 'Goes back to automatic walking, running and standing.', 'stopAnimation'),
      C('rotateTo', 'rotateTo (0, 90, 0), seconds', 'Turns smoothly to a rotation, then the script carries on.', 'rotateTo (0, 180, 0), 1'),
      C('faceSmooth', 'faceSmooth target, seconds', 'Turns smoothly to face something.', 'faceSmooth Player, 0.5'),
      C('crawl', 'crawl', 'The player crawls (or stands up). Players can also press C.', 'Player.crawl true'),
      C('aiState', 'aiState "Chase"', 'Switches an AI Brain to one of its steps.', 'Grinner.aiState "Search"')
    ] },
    { id: 'paths', title: 'Paths & trajectories', blurb: 'Smooth movement without physics: curves, arcs and orbits. Or add a Path and a Mover component for no-code moving platforms.', items: [
      C('followPath', 'followPath PathObject, speed, "loop"', 'Moves smoothly along a Path object. Repeat can be "loop", "pingpong" or "once".', 'followPath Route, 3, "loop"'),
      C('stopPath', 'stopPath', 'Stops following the path.', 'stopPath'),
      C('orbit', 'orbit target, radius, speed', 'Circles around something, like a moon.', 'orbit Sun, 6, 2'),
      C('arcTo', 'arcTo target, height, seconds', 'Flies to a place in a curved jump, then the script carries on.', 'arcTo Basket, 3, 1'),
      C('launchAt', 'launchAt target, height', 'Throws a physics object so it lands on the target (it works out the trajectory for you).', 'Ball.launchAt Goal, 4')
    ] },
    { id: 'items', title: 'Items, stats & money', blurb: 'Add an Inventory, Survival stats and Money to the player in the Inspector. Items are things with an Item component, or names you make up.', items: [
      C('give', 'give "Key", amount', 'Puts items in the inventory.', 'give "Apple", 3'),
      C('take', 'take "Key", amount', 'Removes items. Gives back true if you had enough.', 'if take("Coin", 5)\n    say "Thanks!"\nend'),
      F('has', 'has("Key", amount)', 'True if the player has that many of an item.', 'if has("Key")\n    open Door\nend', 'true/false'),
      F('itemCount', 'itemCount("Wood")', 'How many of an item the player has.', 'wood = itemCount("Wood")', 'a number'),
      F('selectedItem', 'selectedItem()', 'The name of the item picked in the hotbar.', 'print selectedItem()', 'text'),
      C('useItem', 'useItem "Apple"', 'Uses an item: eats it, drinks it, heals...', 'useItem "Medkit"'),
      C('addStat', 'addStat "Hunger", amount', 'Fills (or drains, with a minus number) a survival bar.', 'addStat "Water", 30'),
      C('setStat', 'setStat "Energy", value', 'Sets a survival bar.', 'setStat "Health", 100'),
      F('stat', 'stat("Hunger")', 'How full a survival bar is.', 'if stat("Energy") < 20\n    say "So tired..."\nend', 'a number'),
      C('addMoney', 'addMoney amount', 'Gives money.', 'addMoney 10'),
      F('spend', 'spend(amount)', 'Pays money if you have enough. Gives back true or false.', 'if spend(5)\n    give "Soda"\nend', 'true/false'),
      F('money', 'money()', 'How much money you have.', 'MoneyText.text = "Cash: {money()}"', 'a number'),
      C('damage', 'damage target, amount', 'Hurts something with Health (or the player).', 'damage Player, 10'),
      C('heal', 'heal target, amount', 'Heals.', 'heal Player, 25'),
      F('health', 'health()', 'How much health this object (or another) has.', 'if health() < 30\n    say "Ouch"\nend', 'a number')
    ] },
    { id: 'doors', title: 'Doors, puzzles & popups', blurb: 'Doors, keypads, combination locks, notes and inspecting work as components. These commands control them from code.', items: [
      C('open', 'open Door', 'Unlocks and opens a door.', 'when message "button pressed"\n    open BigDoor\nend'),
      C('close', 'close Door', 'Closes a door.', 'close Door'),
      C('lock', 'lock Door', 'Closes and locks a door.', 'lock Door'),
      C('unlock', 'unlock Door', 'Unlocks a door without opening it.', 'unlock Door'),
      C('popup', 'popup "text", "title", "paper"', 'Shows a 2D popup (styles: paper, sticky, letter, poster, dark). Waits until it is closed.', 'popup "Meet me at midnight", "A note"'),
      C('showPicture', 'showPicture "name", seconds', 'Shows a picture big on the screen.', 'showPicture "map"'),
      C('closePopup', 'closePopup', 'Closes popups, shops and menus.', 'closePopup'),
      C('inspect', 'inspect thing, "title", "text"', 'Picks something up to look at it closely (drag to turn it).', 'inspect me, "Old key", "It has a 7 on it"'),
      C('writeOnBoard', 'writeOnBoard Board, "text"', 'Writes on a Whiteboard.', 'writeOnBoard Whiteboard, "Test on Friday"'),
      C('clearBoard', 'clearBoard Board', 'Wipes a Whiteboard clean.', 'clearBoard Whiteboard')
    ] },
    { id: 'story', title: 'Cutscenes, dialogue & screens', blurb: 'Make cutscenes and dialogues in Tools › Cutscene editor and Tools › Dialogue editor, then play them from code or with a Cutscene trigger / Talker component.', items: [
      C('playCutscene', 'playCutscene "Intro"', 'Plays a cutscene and waits until it ends.', 'when start\n    playCutscene "Intro"\nend'),
      C('stopCutscene', 'stopCutscene', 'Skips the cutscene that is playing.', 'stopCutscene'),
      C('startDialogue', 'startDialogue "Shop talk"', 'Starts a dialogue with choices and waits until it ends. Add a line name to start somewhere else.', 'startDialogue "Elder", "reward"'),
      C('endDialogue', 'endDialogue', 'Closes the dialogue box.', 'endDialogue'),
      C('title', 'title "Chapter 1", seconds, "small text"', 'A big title card in the middle of the screen.', 'title "THE END", 3'),
      C('subtitle', 'subtitle "text", seconds', 'A subtitle at the bottom of the screen.', 'subtitle "Teacher: Sit down!", 2'),
      C('letterbox', 'letterbox true', 'Shows or hides black movie bars.', 'letterbox true'),
      C('fadeOut', 'fadeOut seconds, color', 'Fades the screen to black (or a color).', 'fadeOut 1\nloadScene "Night"'),
      C('fadeIn', 'fadeIn seconds', 'Fades back in.', 'fadeIn 1'),
      C('tvShow', 'tvShow TV, "text", "HELLO"', 'Shows something on a TV: "text", "picture", "video", "static", "colorbars" or "face".', 'tvShow OldTV, "text", "I SEE YOU"'),
      C('tvPlay', 'tvPlay TV, "Show name"', 'Plays one of the TV\'s shows.', 'tvPlay TV, "News"'),
      C('tvOn', 'tvOn TV', 'Switches a TV on. Also tvOff.', 'tvOff TV'),
      F('ask', 'ask("question")', 'Asks the player to type an answer.', 'name = ask("What is your name?")\nsay "Hi {name}!"', 'text'),
      F('choose', 'choose("question", ["A", "B"])', 'Asks the player to pick one of the options.', 'door = choose("Which door?", ["Red", "Blue"])', 'the option')
    ] },
    { id: 'camera', title: 'Camera, lights & effects', blurb: 'Switch cameras, flicker lights and make things scary.', items: [
      C('useCamera', 'useCamera CameraObject, blendSeconds', 'Looks through another Camera object. Blend 0 cuts, more glides.', 'useCamera SecurityCam, 1'),
      C('playerCamera', 'playerCamera seconds', 'Goes back to the normal game camera.', 'playerCamera 0.5'),
      C('setView', 'setView "topdown"', 'Changes the player camera: "first", "third", "topdown", "side" or "fixedcam".', 'setView "third"'),
      C('flicker', 'flicker seconds, "scary"', 'Flickers this light (styles: scary, broken, strobe, candle, pulse, dying).', 'Lamp.flicker 2'),
      C('flickerLights', 'flickerLights seconds', 'Flickers every light. Very spooky.', 'flickerLights 3'),
      C('lightOn', 'lightOn', 'Turns a light on. Also lightOff.', 'HallLight.lightOff'),
      C('setBrightness', 'setBrightness amount', 'Changes how bright a light is (1 is normal).', 'setBrightness 0.3'),
      C('flashlight', 'flashlight true', 'Turns the player\'s flashlight on or off.', 'flashlight false'),
      C('jumpscare', 'jumpscare "picture", "scream", "lose"', 'A scary face fills the screen. The last part can be "nothing", "lose" or "restart".', 'when touch "Player"\n    jumpscare\nend'),
      C('fullscreen', 'fullscreen', 'Switches full screen on or off.', 'when key pressed "f11"\n    fullscreen\nend')
    ] },
    { id: 'vehicles', title: 'Vehicles & seats', blurb: 'Cars use the Vehicle component; chairs use Seat.', items: [
      C('drive', 'drive Car', 'Puts the player in a car.', 'when start\n    drive Kart\nend'),
      C('getOut', 'getOut', 'Gets out of the car.', 'getOut'),
      C('standUp', 'standUp', 'Stands up from a Seat.', 'standUp'),
      C('newChessGame', 'newChessGame Board', 'Starts a fresh game on a Chess board.', 'newChessGame Board')
    ] },
    { id: 'online', title: 'Multiplayer & the web', blurb: 'Turn on Multiplayer in Project settings and paste your free Firebase database. Messages sent with netSend reach every player (they arrive as normal `when message` events). Web and AI need the game outside this preview.', items: [
      C('netSend', 'netSend "message", data', 'Sends a message to every player in the room.', 'netSend "door opened"'),
      C('netSet', 'netSet "name", value', 'Saves a value everyone shares.', 'netSet "highscore", score'),
      F('netGet', 'netGet("name")', 'Reads a shared value.', 'best = netGet("highscore")', 'a value'),
      F('playersOnline', 'playersOnline()', 'How many players are in the room (including you).', 'print playersOnline()', 'a number'),
      F('myName', 'myName()', 'Your player name online.', 'say myName()', 'text'),
      C('setMyName', 'setMyName "Sam"', 'Changes your online name.', 'name = ask("Your name?")\nsetMyName name'),
      F('isOnline', 'isOnline()', 'True when connected to Firebase.', 'if isOnline()\n    say "Connected!"\nend', 'true/false'),
      C('chat', 'chat "Hello!"', 'Sends a chat message (players can also press Enter).', 'chat "GG!"'),
      F('getJSON', 'getJSON("https://...")', 'Downloads data from a web API. Read it with dots: data.main.temp. Put the name of a saved API key in < > inside the address.', 'w = getJSON("https://api.example.com/weather?key=<Weather>")\nsay w.main.temp', 'a record or text'),
      F('postJSON', 'postJSON("https://...", data)', 'Sends data to a web API and gives back its answer.', 'r = postJSON("https://example.com/score", score)', 'a record or text'),
      F('askAI', 'askAI("question")', 'Asks an AI (set it up in Project settings › Web & AI) and gives back its answer.', 'answer = askAI("Tell me a riddle")\nsay answer for 5 seconds', 'text'),
      F('apiKey', 'apiKey("Name")', 'One of your saved API keys.', 'k = apiKey("Weather")', 'text')
    ] },
  ];

  const keywords = [
    { name: 'when', syntax: 'when start … end', desc: 'Starts an event block. The code inside runs when the event happens.' },
    { name: 'end', syntax: 'end', desc: 'Finishes a block (when, if, repeat, forever, for, while, function, every).' },
    { name: 'if', syntax: 'if score > 10 … end', desc: 'Runs the code inside only if the check is true. Add `else if` and `else` for other cases.' },
    { name: 'else', syntax: 'else', desc: 'The code to run when the `if` check is false.' },
    { name: 'repeat', syntax: 'repeat 5 times … end', desc: 'Runs the code inside a number of times. Also `repeat until lives == 0`.' },
    { name: 'forever', syntax: 'forever … end', desc: 'Runs the code inside again and again, once every frame, forever.' },
    { name: 'while', syntax: 'while health > 0 … end', desc: 'Keeps running the code inside while the check is true.' },
    { name: 'for', syntax: 'for each coin in findAll("Coin") … end', desc: 'Goes through each item in a list. Or counts: `for i from 1 to 10`.' },
    { name: 'function', syntax: 'function name(inputs) … end', desc: 'Makes your own command. Use `return` to give back an answer.' },
    { name: 'return', syntax: 'return value', desc: 'Leaves a function, giving back a value.' },
    { name: 'break', syntax: 'break', desc: 'Leaves the loop you are in.' },
    { name: 'global', syntax: 'global score = 0', desc: 'Makes a variable that every object in the game shares.' },
    { name: 'every', syntax: 'every 2 seconds … end', desc: 'Runs the code inside again and again with a pause in between.' },
    { name: 'and', syntax: 'if a and b', desc: 'True only when both sides are true.' },
    { name: 'or', syntax: 'if a or b', desc: 'True when either side is true.' },
    { name: 'not', syntax: 'if not grounded', desc: 'Flips true into false and false into true.' },
    { name: 'is', syntax: 'if other is "Player"', desc: 'Checks if two things are the same. Same as ==. `is not` means !=.' },
    { name: 'true', syntax: 'true / false', desc: 'Yes and no values. You can also write yes and no.' },
    { name: 'nothing', syntax: 'nothing', desc: 'No value at all.' },
  ];

  const sounds = ['coin', 'jump', 'hit', 'hurt', 'win', 'lose', 'click', 'powerup', 'boom', 'laser', 'bell', 'pop', 'step'];
  const music = ['happy', 'spooky', 'chase'];
  const effects = ['confetti', 'sparkle', 'smoke', 'boom', 'hearts'];
  const skies = ['day', 'sunset', 'night', 'space'];
  const keyNames = ['a – z', '0 – 9', 'space', 'enter', 'shift', 'ctrl', 'alt', 'tab', 'escape', 'backspace', 'up', 'down', 'left', 'right', 'mouse', 'rightmouse'];

  const snippets = [
    { title: 'Collect when touched', code: 'when touch "Player"\n    playSound "coin"\n    burst "sparkle"\n    destroy\nend' },
    { title: 'Spin forever', code: 'when start\n    spin 90\nend' },
    { title: 'Chase the player', code: 'when start\n    chase Player, 3\nend\n\nwhen touch "Player"\n    lose "You got caught!"\nend' },
    { title: 'Key press', code: 'when key pressed "e"\n    say "You pressed E!"\nend' },
    { title: 'Move with arrow keys', code: 'speed = 5\n\nwhen update\n    if holding("up")\n        moveForward speed * delta\n    end\n    if holding("left")\n        turn -120 * delta\n    end\n    if holding("right")\n        turn 120 * delta\n    end\nend' },
    { title: 'Score counter', code: 'global score = 0\n\nwhen message "point"\n    score = score + 1\n    ScoreText.text = "Score: {score}"\nend' },
    { title: 'Countdown timer', code: 'timeLeft = 60\n\nevery 1 second\n    timeLeft = timeLeft - 1\n    TimerText.text = "Time: {timeLeft}"\n    if timeLeft <= 0\n        lose "Out of time!"\n    end\nend' },
    { title: 'Door that opens', code: 'when message "open door"\n    playSound "powerup"\n    glideTo position + (0, 4, 0), 1.5\nend' },
    { title: 'Moving platform', code: 'distance = 6\nseconds = 2\n\nwhen start\n    home = position\n    forever\n        glideTo home + (distance, 0, 0), seconds\n        glideTo home, seconds\n    end\nend' },
    { title: 'Lava: back to start', code: 'when touch "Player"\n    playSound "hurt"\n    shake 0.4\n    Player.goTo (0, 2, 0)\nend' },
    { title: 'Finish line', code: 'when touch "Player"\n    burst "confetti"\n    win "You made it!"\nend' },
    { title: 'Shoot balls', code: 'when mouse pressed\n    ball = spawn("Ball", camera.position + camera.forward * 1.5)\n    ball.velocity = camera.forward * 25\n    playSound "pop"\nend' },
    { title: 'Talk when close', code: 'when update\n    if distanceTo(Player) < 3\n        say "Hey! No running in the halls!"\n    end\nend' },
    { title: 'Spawn every few seconds', code: 'every 3 seconds\n    spawn "Coin", (random(-10, 10), 1, random(-10, 10))\nend' },
    { title: 'Use a list', code: 'when start\n    bag = []\n    bag.add("key")\n    if bag.has("key")\n        say "I have the key!"\n    end\nend' },
    { title: 'Your own function', code: 'function celebrate(times)\n    repeat times\n        jump 1\n        wait 0.5\n    end\nend\n\nwhen clicked\n    celebrate(3)\nend' },
  ];

  /* Ready-made scripts. "New Script → From the library" copies one of these. */
  const library = [
    { name: 'Spinner', desc: 'Spins around forever.', code: '# Spins this object around.\nspeed = 90   # degrees per second\n\nwhen start\n    spin speed\nend\n' },
    { name: 'Floater', desc: 'Bobs up and down.', code: '# Bobs gently up and down.\nheight = 0.3\n\nwhen start\n    float height\nend\n' },
    { name: 'Collectible', desc: 'Spins, floats, and gets collected by the player.', code: '# A thing the player can pick up.\n# The Game Manager listens for the "collected" message.\n\nwhen start\n    spin 120\n    float 0.25\nend\n\nwhen touch "Player"\n    playSound "coin"\n    burst "sparkle"\n    broadcast "collected"\n    destroy\nend\n' },
    { name: 'Chaser', desc: 'Chases the player and ends the game on contact.', code: '# Chases the player. Touching the player ends the game.\nspeed = 3\n\nwhen start\n    wait 1\n    chase Player, speed\nend\n\nwhen touch "Player"\n    lose "You got caught!"\nend\n' },
    { name: 'Wanderer', desc: 'Walks around randomly and says hi.', code: '# Walks around randomly, like a student at recess.\nspeed = 1.5\n\nwhen start\n    wander speed\nend\n\nevery 5 seconds\n    if distanceTo(Player) < 6\n        say pick(["Hi!", "Nice day!", "Did you do the homework?"]) for 2 seconds\n    end\nend\n' },
    { name: 'Patrol', desc: 'Walks back and forth between two spots.', code: '# Walks back and forth.\ndistance = 8\nseconds = 3\n\nwhen start\n    home = position\n    forever\n        face home + (distance, 0, 0)\n        glideTo home + (distance, 0, 0), seconds\n        face home\n        glideTo home, seconds\n    end\nend\n' },
    { name: 'Moving Platform', desc: 'Slides back and forth. The player rides along.', code: '# A platform that slides back and forth.\nmoveBy = (6, 0, 0)\nseconds = 2\n\nwhen start\n    home = position\n    forever\n        glideTo home + moveBy, seconds\n        wait 0.5\n        glideTo home, seconds\n        wait 0.5\n    end\nend\n' },
    { name: 'Door', desc: 'Slides open when it gets a message.', code: '# Opens when something broadcasts "open door".\nopenBy = (0, 4, 0)\n\nwhen message "open door"\n    playSound "powerup"\n    glideTo position + openBy, 1.5\nend\n' },
    { name: 'Lava', desc: 'Sends the player back to the start.', code: '# Touching this sends the player back to the start.\nrespawnAt = (0, 2, 0)\n\nwhen touch "Player"\n    playSound "hurt"\n    shake 0.4\n    Player.goTo respawnAt\nend\n' },
    { name: 'Finish Line', desc: 'Wins the game when the player reaches it.', code: '# Reach this to win!\n\nwhen touch "Player"\n    burst "confetti"\n    playSound "win"\n    win "You made it!"\nend\n' },
    { name: 'Ball Shooter', desc: 'Click to shoot balls (needs an object called Ball).', code: '# Put this on the player. Make a hidden object called "Ball"\n# with a Rigidbody, then click to shoot copies of it.\npower = 25\n\nwhen mouse pressed\n    ball = spawn("Ball", camera.position + camera.forward * 1.5)\n    ball.velocity = camera.forward * power\n    playSound "pop"\nend\n' },
    { name: 'Talker', desc: 'Says something when the player comes close.', code: '# Says something when the player comes near.\nline = "Hello there!"\n\nwhen update\n    if distanceTo(Player) < 3\n        say line\n    end\nend\n' },
    { name: 'Game Manager', desc: 'Counts collected things and shows the score.', code: '# Keeps score. Needs a UI Text object called ScoreText.\nglobal score = 0\ngoal = 5\n\nwhen start\n    ScoreText.text = "Collected: 0 / {goal}"\nend\n\nwhen message "collected"\n    score = score + 1\n    ScoreText.text = "Collected: {score} / {goal}"\n    if score >= goal\n        win "You collected everything!"\n    end\nend\n' },
    { name: 'Timer', desc: 'Counts down and ends the game at zero.', code: '# A countdown. Needs a UI Text object called TimerText.\nseconds = 60\n\nevery 1 second\n    seconds = seconds - 1\n    TimerText.text = "Time: {seconds}"\n    if seconds <= 0\n        lose "Out of time!"\n    end\nend\n' },
    { name: 'Fall Reset', desc: 'Restarts if the player falls off the world.', code: '# Put this on the player. Falling too far restarts the level.\nlowest = -15\n\nwhen update\n    if position.y < lowest\n        restart\n    end\nend\n' },
  ];

  const index = new Map();
  for (const cat of categories) for (const it of cat.items) { it.category = cat.title; if (!index.has(it.name.toLowerCase())) index.set(it.name.toLowerCase(), it); }
  for (const e of events) index.set('when ' + e.name, e);
  for (const k of keywords) if (!index.has(k.name)) index.set(k.name, Object.assign({ kind: 'keyword' }, k));
  const aliases = { teleport: 'goto', scaleto: 'growto', untouch: 'leave', log: 'print', message: 'showmessage', gameover: 'lose', setcolour: 'setcolor', vector: 'vec' };

  Fizz.Docs = {
    events, categories, keywords, sounds, music, effects, skies, keyNames, snippets, library,
    lookup(name) {
      if (!name) return null;
      const k = String(name).toLowerCase();
      return index.get(k) || index.get(aliases[k]) || null;
    },
    /** Names of everything you can call, for autocomplete and code checks. */
    commandNames() {
      const out = [];
      for (const cat of categories) for (const it of cat.items) if (!it.method && (it.kind === 'command' || it.kind === 'function')) out.push(it.name);
      return out.concat(['teleport', 'scaleTo', 'gameOver', 'stop']);
    },
    valueNames() { return ['me', 'other', 'delta', 'time', 'player', 'camera', 'key', 'pi', 'mouseX', 'mouseY', 'data', 'fps']; },
    /** add a whole group of commands (used by newer kits, so their commands show in help and autocomplete) */
    addCategory(cat) {
      if (!cat || !cat.items) return;
      const old = categories.findIndex(c => c.id && c.id === cat.id); if (old >= 0) categories.splice(old, 1);
      categories.push(cat);
      for (const it of cat.items) { it.category = cat.title; index.set(it.name.toLowerCase(), it); }
    }
  };
  return Fizz.Docs;
}
root.Fizz = root.Fizz || {};
(root.Fizz.__modules = root.Fizz.__modules || []).push({ name: 'docs', fn: FizzDocsModule });
FizzDocsModule(root.Fizz);
})(typeof window !== 'undefined' ? window : globalThis);
