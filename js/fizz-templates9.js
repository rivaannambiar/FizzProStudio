/*!
 * Fizz Studio: starter projects, part 9.
 *  - Sleepover Sneak: it's 2 AM, you and your best friend Milo are STARVING. Sneak 5 snacks back to the
 *    blanket fort before sunrise without waking Mom, Dad, your little sister Pip or Biscuit the dog.
 * Every rule is in a script you can read and change. Original story, names and level. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const TP = Fizz && Fizz.Templates;
if (!TP || !TP._t7 || !TP._t8) return;
const { project, scene, script, scr, MR, COL, THEME } = TP._t7;
const { kit } = TP._t8;

/* ---------------------------------------------------------------- scripts */
const RULES = `# 🌙 SLEEPOVER SNEAK: the rules.
# It's 2 AM. You and Milo are STARVING. Sneak 5 snacks back to the blanket fort
# before 6 AM, without waking Mom, Dad, your little sister Pip or Biscuit the dog.
# Running and jumping are LOUD. Walk, or crouch (C) to be totally silent.

global snacks = ["Cookies", "Chocolate Milk", "Ice Cream", "Popcorn", "Secret Chocolate"]
global fortList = []
global caught = 0
global maxCaught = 3
global minutes = 0
global secsPerMinute = 2
global gameOn = no
global momAwake = no
global dadAwake = no
global momWoke = 0
global dadWoke = 0
global pipBribed = no
global dogHappy = no
global quietPopcorn = no
global lastCaught = -10
tick = 0

function clockText()
    h = 2 + floor(minutes / 60)
    m = minutes % 60
    if m < 10
        return h + ":0" + m + " AM"
    end
    return h + ":" + m + " AM"
end

function hud()
    Clock.text = "🕑 " + clockText()
    Feast.text = "🍽 Feast: " + len(fortList) + " / 5 snacks in the fort"
    Strikes.text = "😬 Caught: " + caught + " / " + maxCaught
    left = []
    for s in snacks
        if not fortList.has(s)
            left.add(s)
        end
    end
    if len(left) == 0
        Objective.text = "🎯 FEAST TIME!"
    else
        Objective.text = "🎯 Snacks to find: " + left.join(", ")
    end
end

when start
    hud()
    level = choose("How sneaky are you?", ["Easy (a long night)", "Normal", "Hard (5 minutes, 2 strikes)"])
    if level == "Easy (a long night)"
        secsPerMinute = 3
        maxCaught = 5
    elif level == "Hard (5 minutes, 2 strikes)"
        secsPerMinute = 1.25
        maxCaught = 2
    end
    hud()
    showMessage "🌙 2:00 AM. The whole house is asleep… and your tummy is RUMBLING.", 3.5
    wait 3.5
    showMessage "📻 Milo: Bring 5 snacks back to our fort before sunrise! Talk to me for hints.", 4
    gameOn = yes
end

# ⏰ the clock: 2:00 AM → 6:00 AM
every 0.25 seconds
    if gameOn
        tick = tick + 0.25
        if tick >= secsPerMinute
            tick = 0
            minutes = minutes + 1
            hud()
            if minutes == 180
                showMessage "📻 Milo: It's 5 AM! The sky's getting lighter… HURRY!", 3
            end
            if minutes >= 240
                gameOn = no
                lose "☀️ 6:00 AM. Mom found you both asleep on the kitchen floor, covered in crumbs. BUSTED!"
            end
        end
    end
end

# 🏕 put snacks into the fort
when message "deliver snacks"
    brought = 0
    for s in snacks
        if has(s) and not fortList.has(s)
            take s
            fortList.add(s)
            brought = brought + 1
            find("Feast: " + s).goTo find("FeastSpot" + len(fortList)).position
        end
    end
    hud()
    if brought == 0
        showMessage "📻 Milo: Our plates are empty! Go find some snacks (talk to me for a hint).", 3
        return
    end
    playSound "coin"
    if len(fortList) >= 5
        broadcast "feast"
    else
        showMessage "🏕 Milo: YESSS! " + len(fortList) + " down, " + (5 - len(fortList)) + " to go!", 3
    end
end

# 😬 a grown-up caught you: back to bed!
when message "caught"
    if time - lastCaught < 3 or not gameOn
        return
    end
    lastCaught = time
    caught = caught + 1
    hud()
    fadeOut 0.4
    Player.goTo SleepingBagSpot.position
    broadcast "everyone to bed"
    wait 0.6
    fadeIn 0.6
    if caught >= maxCaught
        gameOn = no
        lose "😤 GROUNDED! Caught " + caught + " times. No sleepovers for a whole month."
        return
    end
    showMessage pick(["😠 “BACK TO BED. NOW.”", "😤 “Do you know what TIME it is?!”", "🙄 “I'm not telling you again, mister!”"]), 3
    wait 3
    showMessage "You kept your snacks. Get caught " + (maxCaught - caught) + " more time(s) and you're GROUNDED.", 3.5
end

# 🎉 all 5 snacks in the fort
when message "feast"
    gameOn = no
    playSound "eat"
    burst "confetti"
    showMessage "🍪🥛🍦🍿🍫 THE ULTIMATE MIDNIGHT FEAST!", 3
    wait 3
    showMessage "📻 Milo: This is the BEST. SLEEPOVER. EVER.", 3
    wait 3
    badges = []
    if caught == 0
        badges.add("👻 Ghost (never caught)")
    end
    if momWoke + dadWoke == 0
        badges.add("😴 Silent Night (nobody woke up)")
    end
    if quietPopcorn
        badges.add("🍿 Popcorn Ninja")
    end
    if dogHappy
        badges.add("🐶 Good Boy")
    end
    if pipBribed
        badges.add("🧸 Sweet Deal")
    end
    if minutes < 120
        badges.add("⏰ Early Bird (before 4 AM)")
    end
    if len(badges) == 0
        badges.add("none… try again!")
    end
    win "Feast complete at " + clockText() + "! Caught " + caught + " time(s). Badges: " + badges.join(", ")
end
`;

const MILO = `# 🧒 MILO: your best friend. He guards the fort and gives hints (press E).
function hintFor(s)
    if s == "Cookies"
        return "The cookie jar is on the high shelf in the kitchen. Climb onto the counter… quietly!"
    elif s == "Chocolate Milk"
        return "Chocolate milk's in the fridge. Check the photo on it too… it might be useful later."
    elif s == "Ice Cream"
        return "Ice cream is in the GARAGE freezer (through the laundry room). The garage key is by your dad's couch!"
    elif s == "Popcorn"
        return "Popcorn bags are in the pantry. Microwave one… but STOP it before it goes BEEP BEEP!"
    end
    return "Your mom hides chocolate in a locked box in her room. The code is a special date… 3 numbers."
end

when interact
    for s in snacks
        if has(s) and not fortList.has(s)
            say "You've got snacks! Put them on the blanket (E on the pillow pile)." for 3 seconds
            return
        end
    end
    for s in snacks
        if not fortList.has(s)
            if not pipBribed and pick([1, 2, 3]) == 1
                say "Watch out for Pip, she tattles! She'd do ANYTHING for gummy bears… (your backpack!)" for 4 seconds
            elif not dogHappy and pick([1, 2, 3]) == 1
                say "Biscuit barks at everyone in the kitchen… unless you bring a dog treat (laundry room)." for 4 seconds
            else
                say hintFor(s) for 4 seconds
            end
            return
        end
    end
    say "We did it! FEAST!" for 2 seconds
end
`;

const FORT = `# 🏕 The blanket fort: press E here to put your snacks on the feast blanket.
when interact
    broadcast "deliver snacks"
end
`;

const MOM = `# 👩 MOM sleeps in her bed. Her "ears" (Mom Ears) hear running, jumping and loud noises nearby.
# When she wakes up she checks on you two first. Not in your sleeping bag? She SEARCHES the house!
lastWake = -20
bedPos = MomAsleep.position

function toBed()
    Mom.aiState "Off"
    Mom.goTo Park.position
    MomAsleep.goTo bedPos
    momAwake = no
    wait 6
    if not momAwake
        MomEars.aiState "Listen"
    end
end

when message "mom wakes"
    if momAwake or time - lastWake < 4 or not gameOn
        return
    end
    momAwake = yes
    momWoke = momWoke + 1
    lastWake = time
    MomEars.aiState "Deaf"
    MomAsleep.goTo Park.position
    Mom.goTo MomBedSpot.position
    Mom.aiState "BedCheck"
    playSound "creak"
    showMessage "📻 Milo: Uh-oh… your MOM is up! Get back in your sleeping bag, FAST!", 3.5
end

when message "mom at kids door"
    if Player.hiding and Player.distanceTo(SleepingBag.position) < 2.5
        Mom.aiState "Calm"
        Mom.say "Aww… fast asleep. Sweet dreams, you two.", 3
        Mom.aiState "GoBed"
    else
        Mom.aiState "Search"
        showMessage "😠 Mom: “Where IS he?!” She's searching the house! Hide, or sneak back into your sleeping bag.", 4
    end
end

when message "mom sleeps"
    showMessage "😴 Mom went back to bed.", 2
    toBed()
end

when message "everyone to bed"
    if momAwake
        toBed()
    end
end
`;

const DAD = `# 👨 DAD fell asleep on the couch watching TV. Dad Ears hear running, jumping and loud noises.
# Awake, he grumbles, walks around downstairs for a while, then goes back to the couch.
lastWake = -20
couchPos = DadAsleep.position

function toCouch()
    Dad.aiState "Off"
    Dad.goTo Park.position
    DadAsleep.goTo couchPos
    dadAwake = no
    wait 6
    if not dadAwake
        DadEars.aiState "Listen"
    end
end

when message "dad wakes"
    if dadAwake or time - lastWake < 4 or not gameOn
        return
    end
    dadAwake = yes
    dadWoke = dadWoke + 1
    lastWake = time
    DadEars.aiState "Deaf"
    DadAsleep.goTo Park.position
    Dad.goTo DadCouchSpot.position
    Dad.aiState "Grumble"
    showMessage "📻 Milo: DAD's awake! Hide, or stay out of sight downstairs!", 3
end

when message "dad sleeps"
    showMessage "😴 Dad is snoring on the couch again.", 2
    toCouch()
end

when message "everyone to bed"
    if dadAwake
        toCouch()
    end
end
`;

const PIP = `# 👧 PIP, your little sister, can't sleep. She wanders around with her bunny.
# If she sees you she runs to Mom's door yelling "MOOOM!"… unless you give her gummy bears.
when message "pip tattles"
    broadcast "mom wakes"
    Pip.aiState "Back"
end

when message "pip bribed"
    pipBribed = yes
    Pip.aiState "Sleepy"
    showMessage "🧸 Pip: “Gummy bears!! …I didn't see ANYTHING. Goodnight!”", 3
end

when message "pip sleeps"
    Pip.aiState "Off"
    Pip.goTo Park.position
    PipAsleep.goTo PipBed.position + (0, 0.62, 0)
end
`;

const DOG = `# 🐶 BISCUIT sleeps in the kitchen and barks at anyone who comes close…
# unless you give him a Dog Treat (they're in the laundry room).
lastBark = -10

when message "dog sniff"
    if dogHappy or time - lastBark < 4 or not gameOn
        return
    end
    lastBark = time
    Biscuit.say "WOOF! WOOF! WOOF!", 0
    playSound "growl"
    noiseAt Biscuit.x, Biscuit.y, Biscuit.z, 3
    showMessage "🐶 BISCUIT IS BARKING! Someone's going to wake up…", 2.5
    wait 2
    Biscuit.say ""
end

when message "dog treat"
    dogHappy = yes
    Biscuit.say "*happy tail wag*", 0
    showMessage "🐶 Good boy! Biscuit won't bark at you anymore.", 3
    wait 3
    Biscuit.say ""
end
`;

const CREAK = `# 🪵 A creaky floorboard (the lighter plank). Walk on it and… CREEEAK!
# Crouch (C) to tiptoe across without a sound. "loud" is how far the noise carries.
loud = 1.6
words = "🪵 *CREEEEAK*"
lastCreak = -5

when touch "Player"
    if Player.crawling or time - lastCreak < 2 or not gameOn
        return
    end
    lastCreak = time
    makeNoise loud
    playSound "creak"
    showMessage words, 1.2
end
`;

const MICRO = `# 📻 The microwave. Put a popcorn bag in, wait… and STOP it (press E) at 2 seconds or less,
# before it goes BEEP BEEP BEEP and wakes up Dad.
cooking = no
left = 0
done = no

when interact
    if done
        showMessage "You already made the popcorn!", 2
        return
    end
    if cooking
        if left <= 2
            cooking = no
            done = yes
            quietPopcorn = yes
            say ""
            give "Popcorn"
            showMessage "🍿 Stopped at " + left + "… no beep! You got the POPCORN.", 3
        else
            showMessage "Not yet! Most of the kernels haven't popped (" + left + " left).", 1.5
        end
        return
    end
    if not has("Popcorn Bag")
        showMessage "The microwave. You need a bag of popcorn first… (the pantry!)", 2.5
        return
    end
    take "Popcorn Bag"
    cooking = yes
    left = 8
    showMessage "🍿 *whirrrr*… pop… pop… Press E again at 2 or less!", 3
    broadcast "microwave countdown"
end

when message "microwave countdown"
    while cooking and left > 0
        say "⏱ " + left, 0
        wait 1
        if cooking
            left = left - 1
        end
    end
    if cooking
        cooking = no
        done = yes
        give "Popcorn"
        say "BEEP! BEEP! BEEP!", 0
        playSound "beep"
        makeNoise 3
        showMessage "🍿 BEEP BEEP BEEP!! You got the popcorn… but who heard THAT?", 3
        wait 2
        say ""
    end
end
`;

const JAR = `# 🍪 The cookie jar, way up on the high shelf. You have to climb onto the counter to reach it.
done = no
when interact
    if done
        return
    end
    if Player.y < 1.45
        showMessage "🍪 Too high! Jump up onto the counter first (quietly…).", 2.5
        return
    end
    done = yes
    give "Cookies"
    playSound "coin"
    me.goTo Park.position
    showMessage "🍪 Got the COOKIES!", 2
end
`;

const FRIDGE = `# 🥛 The fridge. Open it for the chocolate milk (it hums a little).
done = no
when interact
    if done
        showMessage "Just leftover broccoli. Yuck.", 2
        return
    end
    done = yes
    give "Chocolate Milk"
    playSound "drink"
    makeNoise 0.6
    showMessage "🥛 *the fridge hums*… Got the CHOCOLATE MILK!", 2.5
end
`;

const FREEZER = `# 🍦 The garage freezer. The ice cream is in here!
done = no
when interact
    if done
        showMessage "Only frozen peas left.", 2
        return
    end
    done = yes
    give "Ice Cream"
    playSound "powerup"
    showMessage "🍦 Brrr! Got the ICE CREAM!", 2.5
end
`;

const STASH = `# 🍫 Mom's secret stash box. The keypad on it sends "stash open" when you type the right code.
done = no
when message "stash open"
    if done
        return
    end
    done = yes
    give "Secret Chocolate"
    playSound "unlock"
    showMessage "🍫 Mom's SECRET CHOCOLATE! (She'll never know…)", 3
end
`;

const TOILET = `# 🚽 Flushing is LOUD. Use it as a distraction… or by accident.
lastFlush = -10
when interact
    if time - lastFlush < 6
        return
    end
    lastFlush = time
    playSound "splash"
    makeNoise 2.6
    showMessage "🚽 *FLUUUSHHH* …that was loud.", 2
end
`;

/* ---------------------------------------------------------------- the house */
function sleepoverSneak() {
  const p = project('Sleepover Sneak');
  const s = scene(p, 'Our House at 2 AM', { sky: 'night', fog: false, ambient: 0.6, gravity: -18, music: 'mystery' });
  const H = kit(p, s), B = H.B, S = H.S;
  // slim capsules so grown-ups don't snag on door frames
  const slim = o => { const c = o.components.find(c => c.type === 'Collider'); if (c && c.size) { c.size = [0.5, c.size[1], 0.5]; } return o; };
  const rules = S('Sleepover rules', RULES), miloS = S('Milo', MILO), fortS = S('Fort', FORT), momS = S('Mom', MOM), dadS = S('Dad', DAD), pipS = S('Pip', PIP), dogS = S('Biscuit', DOG);
  const creakS = S('Creaky board', CREAK), microS = S('Microwave', MICRO), jarS = S('Cookie jar', JAR), fridgeS = S('Fridge', FRIDGE), freezerS = S('Freezer', FREEZER), stashS = S('Stash box', STASH), toiletS = S('Toilet', TOILET);
  const WH = 3, T = 0.25, IN = '#efe3cf', OUT = '#d9c7ad';
  const glass = (name, pos, size) => B.box(name, pos, size, '#a9d6ff', null, { mr: { opacity: 0.3, style: 'shiny' } });
  const deco = (name, pos, size, color, x) => B.box(name, pos, size, color, null, Object.assign({ noCol: true }, x || {}));

  // ---------- outside
  B.light('Moon light', [0, 60, 0], 'sun', '#9fb6ff', 0.55, 12, { rot: [38, 30, 0] });
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 5, drawDistance: 0, instancing: false, shadowDistance: 0, maxPixelRatio: 0 }]);
  B.obj('Park', [], { position: [0, -80, 0] });
  B.box('Lawn', [5, -0.2, 0], [80, 0.2, 60], '#2f5d3a', null, { mr: { pattern: 'grass' } });
  deco('Moon', [-60, 45, -90], [9, 9, 9], '#fff6d8', { shape: 'sphere', mr: { style: 'glow' } });
  for (const [x, z] of [[-24, -16], [-26, 6], [30, 10], [-8, -20], [12, -21]]) { B.box('Tree trunk', [x, 1.6, z], [0.6, 3.2, 0.6], '#5a3d26'); deco('Tree leaves', [x, 4.4, z], [3.4, 3.2, 3.4], '#1f4a2c', { shape: 'sphere' }); }

  // ---------- floors
  B.box('Living Room Floor', [-9, -0.2, -5.5], [14, 0.4, 11], '#8a5a36', null, { mr: { pattern: 'planks' } });
  B.box('Kitchen Floor', [4, -0.2, -5.5], [12, 0.4, 11], '#e8e2d6', null, { mr: { pattern: 'tiles' } });
  B.box('Pantry Floor', [13, -0.2, -5.5], [6, 0.4, 11], '#cfc6b6', null, { mr: { pattern: 'tiles' } });
  B.box('Hallway Floor', [0, -0.2, 1.5], [32, 0.4, 3], '#7a4a2e', null, { mr: { pattern: 'planks' } });
  B.box('Your Room Floor', [-11, -0.2, 7], [10, 0.4, 8], '#4a6aa8', null, { mr: { pattern: 'fabric' } });
  B.box('Pip Room Floor', [-2, -0.2, 7], [8, 0.4, 8], '#e7a6c8', null, { mr: { pattern: 'fabric' } });
  B.box('Bathroom Floor', [4.5, -0.2, 7], [5, 0.4, 8], '#cfe7f2', null, { mr: { pattern: 'tiles' } });
  B.box('Mom Room Floor', [11.5, -0.2, 7], [9, 0.4, 8], '#8f7aa8', null, { mr: { pattern: 'fabric' } });
  B.box('Garage Floor', [21, -0.2, -5.5], [10, 0.4, 11], '#8c8c8c', null, { mr: { pattern: 'concrete' } });
  B.box('Ceiling', [0, WH + 0.1, 0], [32.4, 0.2, 22.4], '#d6cdbd');
  B.box('Garage Ceiling', [21, WH + 0.1, -5.5], [10.4, 0.2, 11.4], '#9a9a9a');
  B.box('Roof', [0, WH + 0.6, 0], [33.4, 0.8, 23.4], '#4a3328');
  B.box('Garage Roof', [21, WH + 0.6, -5.5], [11, 0.8, 12], '#4a3328');

  // ---------- walls (outer, with windows)
  const win = (c, w, b, h) => ({ c, w: w || 1.6, b: b === undefined ? 1.0 : b, h: h || 1.2 });
  B.wall('Outer Wall', 'x', -16, 16, 11, 0, WH, 0.3, OUT, [win(-13), win(-2), win(4.5, 1, 1.5, 0.8), win(11.5)]);
  B.wall('Outer Wall', 'x', -16, 16, -11, 0, WH, 0.3, OUT, [win(-12.5), win(-6.5), win(4.5, 1.6, 1.4, 1.0)]);
  B.wall('Outer Wall', 'z', -11, 11, -16, 0, WH, 0.3, OUT, [win(-6), win(1.5, 1.2), win(7)]);
  B.wall('Outer Wall', 'z', -11, 11, 16, 0, WH, 0.3, OUT, [{ c: -3, w: 1.3, b: 0, h: 2.3 }, win(1.5, 1.2), win(7)]);
  for (const [n, pos, size] of [
    ['N1', [-13, 1.6, 11], [1.6, 1.2, 0.06]], ['N2', [-2, 1.6, 11], [1.6, 1.2, 0.06]], ['N3', [4.5, 1.9, 11], [1, 0.8, 0.06]], ['N4', [11.5, 1.6, 11], [1.6, 1.2, 0.06]],
    ['S1', [-12.5, 1.6, -11], [1.6, 1.2, 0.06]], ['S2', [-6.5, 1.6, -11], [1.6, 1.2, 0.06]], ['S3', [4.5, 1.9, -11], [1.6, 1, 0.06]],
    ['W1', [-16, 1.6, -6], [0.06, 1.2, 1.6]], ['W2', [-16, 1.6, 1.5], [0.06, 1.2, 1.2]], ['W3', [-16, 1.6, 7], [0.06, 1.2, 1.6]],
    ['E1', [16, 1.6, 1.5], [0.06, 1.2, 1.2]], ['E2', [16, 1.6, 7], [0.06, 1.2, 1.6]]]) glass('Window ' + n, pos, size);
  // garage
  B.wall('Garage Wall', 'x', 16, 26, -11, 0, WH, 0.3, OUT, []);
  B.wall('Garage Wall', 'x', 16, 26, 0, 0, WH, 0.3, OUT, [win(21)]);
  B.wall('Garage Wall', 'z', -11, 0, 26, 0, WH, 0.3, OUT, []);
  glass('Window Garage', [21, 1.6, 0], [1.6, 1.2, 0.06]);
  deco('Big Garage Door', [25.82, 1.4, -5.5], [0.06, 2.8, 4.6], '#c9c2b4', { mr: { pattern: 'planks' } });

  // ---------- inside walls
  const door = c => ({ c, w: 2.2, b: 0, h: 2.75 });
  B.wall('Hall Wall', 'x', -16, 16, 3, 0, WH, T, IN, [door(-11), door(-2), door(4.5), door(9.5)]);
  B.wall('Hall Wall', 'x', -16, 16, 0, 0, WH, T, IN, [{ c: -10, w: 4, b: 0, h: 2.6 }, { c: 3, w: 2, b: 0, h: 2.4 }, door(13)]);
  B.wall('Bedroom Wall', 'z', 3, 11, -6, 0, WH, T, '#cfe0ff');
  B.wall('Bedroom Wall', 'z', 3, 11, 2, 0, WH, T, '#ffd9ea');
  B.wall('Bedroom Wall', 'z', 3, 11, 7, 0, WH, T, '#e3f3f7');
  B.wall('Kitchen Wall', 'z', -11, 0, -2, 0, WH, T, IN, [{ c: -5, w: 4, b: 0, h: 2.6 }]);
  B.wall('Kitchen Wall', 'z', -11, 0, 10, 0, WH, T, IN, [door(-8.5)]);
  B.wall('Pantry Wall', 'x', 10, 16, -6, 0, WH, T, IN);

  // ---------- 🛏 YOUR ROOM (start) + the blanket fort
  B.box('Your Bed', [-8.2, 0.3, 9.8], [2.0, 0.6, 2.2], '#3d6fd8', null, { mr: { pattern: 'fabric' } });
  deco('Pillow', [-8.2, 0.7, 10.6], [1.2, 0.2, 0.5], '#ffffff');
  B.box('Dresser', [-6.6, 0.6, 4.4], [0.7, 1.2, 1.6], '#9b6b43');
  B.box('Toy Box', [-15.2, 0.3, 6.5], [0.9, 0.6, 1.4], '#ffb347');
  deco('Poster', [-11, 1.9, 10.83], [1.4, 1, 0.03], '#ff4f5a');
  B.box('Backpack', [-15.3, 0.35, 4.3], [0.6, 0.7, 0.35], '#ff7a1a');
  H.item('Gummy Bears', 'sphere', '#ff3b6b', [-15.3, 0.82, 4.3], [0.28, 0.2, 0.28], '', 'A bag of gummy bears. Your little sister LOVES these.');
  // fort: two chairs, a blanket roof and droopy sides
  B.box('Fort Chair', [-14.8, 0.55, 10.2], [0.8, 1.1, 0.8], '#7a5230');
  B.box('Fort Chair', [-11.4, 0.55, 10.2], [0.8, 1.1, 0.8], '#7a5230');
  B.box('Fort Blanket', [-13.1, 2.0, 9.0], [4.2, 0.08, 3.6], '#ff8fc8', null, { mr: { pattern: 'fabric' } });
  deco('Fort Blanket Back', [-13.1, 1.0, 10.8], [4.2, 2.0, 0.05], '#ff8fc8', { mr: { pattern: 'fabric' } });
  deco('Fort Blanket Side', [-15.2, 1.0, 9.0], [0.05, 2.0, 3.6], '#7ec8ff', { mr: { pattern: 'fabric' } });
  deco('Fort Blanket Side', [-11.0, 1.0, 9.6], [0.05, 2.0, 2.4], '#7ec8ff', { mr: { pattern: 'fabric' } });
  for (let i = 0; i < 6; i++) deco('Fairy Light', [-15 + i * 0.75, 1.92, 7.25], [0.09, 0.09, 0.09], ['#ffd23f', '#5cc8ff', '#ff6fb5'][i % 3], { shape: 'sphere', mr: { style: 'glow' } });
  deco('Feast Blanket', [-13.4, 0.02, 9.4], [2.4, 0.03, 1.6], '#ffe8c2', { mr: { pattern: 'fabric' } });
  B.obj('Blanket Fort', [MR('cube', '#fff1e0', { pattern: 'fabric' }), COL(), { type: 'Interactable', prompt: 'Put snacks on the feast blanket', range: 2.6 }, scr(fortS)], { position: [-12.0, 0.25, 8.3], scale: [1.2, 0.5, 0.9] });
  B.light('Fort Glow', [-13.1, 1.2, 9.2], 'point', '#ffcf8a', 1.0, 6);
  B.light('Night Light', [-15.5, 0.6, 3.6], 'point', '#7fb4ff', 0.8, 8);
  const milo = H.actor('kid', 'Milo', '#5cc8ff', [-14.5, 0.9, 8.1], 120);
  milo.components.push({ type: 'Interactable', prompt: 'Talk to Milo', range: 2.8 }, scr(miloS));
  [[-14.0, 9.8], [-13.4, 9.95], [-12.8, 9.8], [-13.7, 9.05], [-13.1, 9.05]].forEach((q, i) => H.spot('FeastSpot' + (i + 1), [q[0], 0.25, q[1]]));
  // what each snack looks like on the feast blanket (parked until you bring it)
  deco('Feast: Cookies', [0, -80, 0], [0.4, 0.15, 0.4], '#b9772f', { shape: 'cylinder' });
  deco('Feast: Chocolate Milk', [0, -80, 0], [0.22, 0.4, 0.22], '#7a4a2a');
  deco('Feast: Ice Cream', [0, -80, 0], [0.35, 0.3, 0.35], '#ffb3d1', { shape: 'cylinder' });
  deco('Feast: Popcorn', [0, -80, 0], [0.4, 0.42, 0.4], '#ff4f5a', { shape: 'cylinder' });
  deco('Feast: Secret Chocolate', [0, -80, 0], [0.42, 0.08, 0.26], '#4a2a17');
  B.obj('SleepingBag', [MR('cube', '#3ddc84', { pattern: 'fabric' }), COL(), { type: 'HidingSpot', style: 'none', view: [0, 0.25, 0], exit: [1.3, 0, 0], prompt: 'Get in your sleeping bag', heartbeat: false }], { position: [-9.6, 0.12, 6.0], scale: [1.0, 0.24, 2.1] });
  H.spot('SleepingBagSpot', [-8.2, 1.0, 6.0]);

  // ---------- 👧 PIP'S ROOM
  const pipBed = B.obj('PipBed', [MR('cube', '#ff9ecb', { pattern: 'fabric' }), COL(), { type: 'HidingSpot', style: 'bed', view: [0, -0.15, 0], exit: [-1.4, 0, 0], prompt: 'Hide under Pip\'s bed', heartbeat: true }], { position: [-0.6, 0.3, 9.6], scale: [1.8, 0.6, 2.2] });
  void pipBed;
  B.box('Tea Table', [-3.8, 0.3, 6.2], [1.0, 0.6, 1.0], '#ffffff');
  B.box('Dollhouse', [-5.3, 0.6, 9.8], [0.9, 1.2, 1.4], '#ffd6e8');
  B.light('Pip Night Light', [-5.5, 0.5, 4.0], 'point', '#ff8fd0', 0.6, 6);
  H.spot('PipBedSpot', [-2.2, 1.0, 8.4]);
  const pipAsleep = H.actor('girl', 'PipAsleep', '#ff9ecb', [0, -80, 0], 0, { scale: 0.72, noCol: true });
  pipAsleep.transform.rotation = [-90, 0, 0];
  const pip = B.char('girl', { as: 'monster', name: 'Pip', color: '#ff9ecb' }, [-3, 1.0, 6.5], 180);
  slim(pip);
  pip.tag = 'Sister'; pip.transform.scale = [0.72, 0.72, 0.72];
  Object.assign(pip.components.find(c => c.type === 'AIBrain'), { start: 'Wander', smart: true, unstick: true, turnSpeed: 7, sight: 7, fov: 100, hearing: 0, eyeHeight: 0.4, states: [
    { name: 'Wander', action: 'patrol', target: 'PipRoute', speed: 1.3, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Spotted' }] },
    { name: 'Spotted', action: 'face', target: '', speed: 0, anim: 'auto', text: 'Hey!! You\'re not supposed to be up!', rules: [{ when: 'timer', value: 1.3, then: 'goto', to: 'Tattle' }] },
    { name: 'Tattle', action: 'goto', target: 'MomDoorSpot', speed: 3.0, anim: 'auto', text: 'MOOOOOM!!', rules: [{ when: 'arrived', value: 0, then: 'broadcast', to: 'pip tattles' }] },
    { name: 'Back', action: 'goto', target: 'PipBedSpot', speed: 1.4, anim: 'auto', text: 'Hehe. Told on you!', rules: [{ when: 'arrived', value: 0, then: 'goto', to: 'Wander' }, { when: 'timer', value: 20, then: 'goto', to: 'Wander' }] },
    { name: 'Sleepy', action: 'goto', target: 'PipBedSpot', speed: 1.4, anim: 'auto', text: 'Gummy bears!! Okay, okay… goodnight!', rules: [{ when: 'arrived', value: 0, then: 'broadcast', to: 'pip sleeps' }] },
    { name: 'Off', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] }
  ] });
  pip.components.push({ type: 'ItemLock', item: 'Gummy Bears', prompt: 'Give Pip the gummy bears', need: 'Pip: “What are YOU doing up? I\'m telling!” (She loves gummy bears…)', message: 'pip bribed', consume: true, remove: false, sound: 'pop', noise: 0 }, scr(pipS));
  B.obj('PipRoute', [{ type: 'Path', points: [[-3, 0.4, 6.5], [-2, 0.4, 3.9], [-2, 0.4, 1.5], [-9, 0.4, 1.5], [-2, 0.4, 1.5], [5, 0.4, 1.5], [-2, 0.4, 1.5], [-2, 0.4, 3.9]], smooth: false, closed: true, show: false }]);

  // ---------- 🛁 BATHROOM
  B.obj('Toilet', [MR('cube', '#ffffff', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Flush (LOUD!)', range: 2.4 }, scr(toiletS)], { position: [3.0, 0.4, 10.2], scale: [0.6, 0.8, 0.7] });
  B.obj('Bathtub', [MR('cube', '#f4f8fb', { style: 'shiny' }), COL(), { type: 'HidingSpot', style: 'closet', view: [0, 0.3, 0], exit: [-1.4, 0, 0], prompt: 'Hide behind the shower curtain', heartbeat: true }], { position: [5.9, 0.35, 8.6], scale: [1.4, 0.7, 3.0] });
  deco('Shower Curtain', [5.15, 1.5, 8.6], [0.04, 1.6, 3.0], '#7ec8ff', { mr: { pattern: 'stripes' } });
  B.box('Sink', [3.0, 0.45, 4.0], [0.8, 0.9, 0.6], '#ffffff');

  // ---------- 👩 MOM'S ROOM
  B.box('Mom Bed', [12.5, 0.3, 9.4], [2.4, 0.6, 2.6], '#8a5bb8', null, { mr: { pattern: 'fabric' } });
  B.box('Headboard', [12.5, 0.9, 10.8], [2.6, 1.2, 0.15], '#5a3d26');
  B.box('Nightstand', [10.8, 0.3, 10.4], [0.6, 0.6, 0.6], '#5a3d26');
  B.box('Dresser', [8.0, 0.5, 10.4], [1.4, 1.0, 0.6], '#6b4a2e');
  B.obj('Stash Box', [MR('cube', '#c0392b', { style: 'shiny' }), COL(), { type: 'Keypad', code: '614', style: 'modern', title: 'Mom\'s secret stash 🍫', success: 'message', target: '', message: 'stash open', attempts: 0, failText: 'Wrong code. (A special date…?)', prompt: 'Open the stash box' }, scr(stashS)], { position: [8.0, 1.13, 10.4], scale: [0.5, 0.26, 0.36] });
  B.obj('Wardrobe', [MR('cube', '#7a5230', { pattern: 'planks' }), COL(), { type: 'HidingSpot', style: 'closet', view: [0, 0.4, 0], exit: [-1.3, 0, 0], prompt: 'Hide in the closet', heartbeat: true }], { position: [15.4, 1.1, 5.4], scale: [1.0, 2.2, 1.8] });
  const momAsleep = H.actor('teacher', 'MomAsleep', '#b07ccf', [12.3, 0.85, 9.5], 0, { noCol: true });
  momAsleep.transform.rotation = [-90, 180, 0];
  H.spot('MomBedSpot', [10.6, 1.2, 8.0]);
  B.obj('MomEars', [{ type: 'AIBrain', start: 'Listen', smart: false, turnSpeed: 1, sight: 0, fov: 10, hearing: 6, eyeHeight: 0, states: [
    { name: 'Listen', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [{ when: 'hears', value: 0, then: 'broadcast', to: 'mom wakes' }] },
    { name: 'Deaf', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] }] }], { position: [12.5, 1, 9.4] });
  const mom = B.char('teacher', { as: 'monster', name: 'Mom', color: '#b07ccf' }, [0, -80, 6], 0);
  slim(mom);
  mom.tag = 'Grown-up';
  Object.assign(mom.components.find(c => c.type === 'AIBrain'), { start: 'Off', smart: true, unstick: true, turnSpeed: 8, sight: 11, fov: 110, hearing: 7, eyeHeight: 0.6, states: [
    { name: 'Off', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'BedCheck', action: 'goto', target: 'KidsDoorSpot', speed: 2.3, anim: 'auto', text: 'Kids…? Are you two asleep?', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'arrived', value: 0, then: 'broadcast', to: 'mom at kids door' }] },
    { name: 'Calm', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Search', action: 'patrol', target: 'MomRoute', speed: 2.5, anim: 'auto', text: 'Young man, where ARE you?!', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Investigate' }, { when: 'timer', value: 45, then: 'goto', to: 'GoBed' }] },
    { name: 'Investigate', action: 'investigate', target: '', speed: 2.7, anim: 'auto', text: 'Who\'s there?', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 7, then: 'goto', to: 'Search' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.2, anim: 'auto', text: 'HEY! You get back to bed RIGHT NOW!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 3, then: 'goto', to: 'Investigate' }] },
    { name: 'GoBed', action: 'goto', target: 'MomBedSpot', speed: 2.3, anim: 'auto', text: '*yaaawn* …kids.', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'arrived', value: 0, then: 'broadcast', to: 'mom sleeps' }] }
  ] });
  mom.components.push(scr(momS));
  B.obj('MomRoute', [{ type: 'Path', points: [[10.6, 0.4, 7], [9.5, 0.4, 1.5], [4.5, 0.4, 1.5], [4.5, 0.4, 6], [4.5, 0.4, 1.5], [-2, 0.4, 1.5], [-2, 0.4, 6], [-2, 0.4, 1.5], [-11, 0.4, 1.5], [-11, 0.4, 6.5], [-11, 0.4, 1.5], [-10, 0.4, -1], [-6, 0.4, -6.5], [0, 0.4, -4], [5, 0.4, -7.6], [3, 0.4, -1.5], [3, 0.4, 1.5], [9.5, 0.4, 1.5]], smooth: false, closed: true, show: false }]);

  // ---------- hallway
  B.box('Hall Rug', [0, 0.01, 1.5], [26, 0.02, 1.4], '#a33b3b', null, { noCol: true, mr: { pattern: 'fabric' } });
  H.spot('KidsDoorSpot', [-10.6, 1.2, 4.4]);
  H.spot('MomDoorSpot', [9.5, 1.2, 2.0]);
  B.light('Hall Night Light', [0, 0.4, 2.8], 'point', '#ffd9a0', 0.55, 7);
  for (const [x, c] of [[-13, '#ffd23f'], [-6.5, '#5cc8ff'], [6.5, '#ff6fb5'], [13.5, '#3ddc84']]) deco('Family Photo', [x, 1.8, 2.86], [0.7, 0.55, 0.03], c);

  // creaky boards (lighter planks) and Pip's squeaky toy
  const board = (pos, loud, words, w) => { deco('Creaky Plank', [pos[0], 0.015, pos[2]], [w || 1.1, 0.02, 0.9], '#c9a27a', { mr: { pattern: 'planks' } }); return B.obj('Creaky Board', [COL({ isTrigger: true }), { type: 'Script', script: creakS.id, vars: Object.assign({ loud: loud || 1.6 }, words ? { words } : {}) }], { position: [pos[0], 0.6, pos[2]], scale: [w || 1.1, 1.2, 0.9] }); };
  board([-4.2, 0, 1.5]); board([0.8, 0, 1.5]); board([7.2, 0, 1.5]); board([12.4, 0, 1.5]); board([9.5, 0, 4.3], 1.8); board([5.6, 0, -8.0], 1.5);
  deco('Squeaky Duck', [3.2, 0.12, 2.2], [0.22, 0.22, 0.22], '#ffd23f', { shape: 'sphere' });
  board([3.2, 0, 2.2], 1.3, '🦆 *SQUEEEAK!* (Pip\'s rubber duck…)', 0.6);

  // ---------- 🛋 LIVING ROOM (Dad on the couch)
  B.box('Couch', [-9, 0.42, -3.0], [3.4, 0.85, 1.1], '#7a4a2a', null, { mr: { pattern: 'fabric' } });
  B.box('Couch Back', [-9, 1.0, -2.45], [3.4, 0.9, 0.25], '#6a3f22');
  B.box('Couch Arm', [-10.85, 0.6, -3.0], [0.3, 0.75, 1.1], '#6a3f22'); B.box('Couch Arm', [-7.15, 0.6, -3.0], [0.3, 0.75, 1.1], '#6a3f22');
  const dadAsleep = H.actor('office', 'DadAsleep', '#6f8fbf', [-9, 1.15, -3.1], 0, { noCol: true });
  dadAsleep.transform.rotation = [-90, 0, 90];
  H.spot('DadCouchSpot', [-9, 1.2, -4.8]);
  B.obj('DadEars', [{ type: 'AIBrain', start: 'Listen', smart: false, turnSpeed: 1, sight: 0, fov: 10, hearing: 5, eyeHeight: 0, states: [
    { name: 'Listen', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [{ when: 'hears', value: 0, then: 'broadcast', to: 'dad wakes' }] },
    { name: 'Deaf', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] }] }], { position: [-9, 1, -3] });
  const dad = B.char('office', { as: 'monster', name: 'Dad', color: '#6f8fbf' }, [0, -80, -6], 0);
  slim(dad);
  dad.tag = 'Grown-up';
  Object.assign(dad.components.find(c => c.type === 'AIBrain'), { start: 'Off', smart: true, unstick: true, turnSpeed: 7, sight: 10, fov: 105, hearing: 6, eyeHeight: 0.6, states: [
    { name: 'Off', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Grumble', action: 'lookaround', target: '', speed: 0, anim: 'auto', text: 'Hrrmph?! Who\'s making that racket?', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 2.5, then: 'goto', to: 'Patrol' }] },
    { name: 'Patrol', action: 'patrol', target: 'DadRoute', speed: 2.1, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Investigate' }, { when: 'timer', value: 32, then: 'goto', to: 'GoCouch' }] },
    { name: 'Investigate', action: 'investigate', target: '', speed: 2.6, anim: 'auto', text: 'Hello…? Biscuit, is that you?', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 7, then: 'goto', to: 'Patrol' }] },
    { name: 'Chase', action: 'chase', target: 'Player', speed: 4.0, anim: 'auto', text: 'HEY! What are you doing up?!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Patrol' }, { when: 'lost', value: 3, then: 'goto', to: 'Investigate' }] },
    { name: 'GoCouch', action: 'goto', target: 'DadCouchSpot', speed: 2.0, anim: 'auto', text: '*yaaawn*… back to my show.', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'arrived', value: 0, then: 'broadcast', to: 'dad sleeps' }] }
  ] });
  dad.components.push(scr(dadS));
  B.obj('DadRoute', [{ type: 'Path', points: [[-9, 0.4, -5], [-13, 0.4, -7.5], [-5, 0.4, -8.5], [0, 0.4, -4.5], [4, 0.4, -7.6], [8, 0.4, -7.2], [5.5, 0.4, -3.2], [3, 0.4, 1.5], [-10, 0.4, 1.5], [-12.8, 0.4, -1.0]], smooth: false, closed: true, show: false }]);
  B.box('TV Stand', [-9, 0.3, -10.5], [2.4, 0.6, 0.5], '#3a2a1e');
  deco('TV', [-9, 1.3, -10.62], [2.2, 1.2, 0.1], '#8fd4ff', { mr: { style: 'glow' } });
  B.light('TV Glow', [-9, 1.4, -9.4], 'point', '#7ab8ff', 1.1, 10, { flicker: true });
  B.box('Coffee Table', [-9, 0.22, -6.3], [1.8, 0.44, 0.9], '#5a3d26');
  B.box('Side Table', [-6.5, 0.35, -2.9], [0.6, 0.7, 0.6], '#5a3d26');
  H.key('Garage Key', '#ffd23f', [-6.5, 0.8, -2.9], '', 'Opens the door to the garage (in the laundry room).');
  B.box('Armchair', [-14.4, 0.45, -8.6], [1.2, 0.9, 1.2], '#8a5a3c', null, { mr: { pattern: 'fabric' } });
  B.box('Bookshelf', [-15.6, 1.1, -1.8], [0.5, 2.2, 2.0], '#5a3d26');
  B.obj('Living Room Curtains', [MR('cube', '#8a2d3c', { pattern: 'fabric' }), COL(), { type: 'HidingSpot', style: 'closet', view: [0, 0.4, 0], exit: [1.3, 0, 0], prompt: 'Hide behind the curtains', heartbeat: true }], { position: [-15.6, 1.2, -6.0], scale: [0.3, 2.4, 2.0] });
  deco('Front Door', [-3.8, 1.15, -10.83], [1.1, 2.3, 0.08], '#5a3d26', { mr: { pattern: 'planks' } });

  // ---------- 🍳 KITCHEN
  B.box('Counter', [4.5, 0.475, -10.4], [9, 0.95, 1.1], '#f4efe6');
  deco('Counter Doors', [4.5, 0.45, -9.84], [8.8, 0.8, 0.03], '#c8b79c', { mr: { pattern: 'planks' } });
  B.box('Upper Cabinet', [2.4, 2.35, -10.72], [3.8, 0.8, 0.45], '#c8b79c');
  B.box('High Shelf', [6.8, 2.25, -10.8], [1.6, 0.07, 0.35], '#8a5a36');
  B.obj('Cookie Jar', [MR('cylinder', '#e8d7b0', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Grab the cookie jar', range: 2.4 }, scr(jarS)], { position: [6.8, 2.47, -10.78], scale: [0.34, 0.38, 0.34] });
  B.obj('Microwave', [MR('cube', '#2b2b30', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Use the microwave', range: 2.4 }, scr(microS)], { position: [1.3, 1.16, -10.55], scale: [0.75, 0.42, 0.5] });
  deco('Microwave Window', [1.2, 1.16, -10.29], [0.45, 0.28, 0.02], '#ffcf6b', { mr: { style: 'glow' } });
  B.obj('Fridge', [MR('cube', '#dfe6ea', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Open the fridge', range: 2.4 }, scr(fridgeS)], { position: [9.35, 1.0, -6.9], scale: [1.1, 2.0, 0.95] });
  B.obj('Fridge Photo', [MR('cube', '#fff6e0'), COL(), { type: 'Popup', title: '📸 Photo on the fridge', text: 'Mom and Dad on their wedding day. ❤️\nWritten on the back: “Happy anniversary! 6 · 14”\n(Mom says it\'s her favourite number EVER.)', style: 'paper', prompt: 'Look at the photo' }], { position: [8.78, 1.45, -6.9], scale: [0.04, 0.34, 0.26] });
  B.box('Kitchen Island', [4.2, 0.475, -5.3], [3, 0.95, 1.3], '#c8b79c');
  B.box('Dining Table', [7.6, 0.38, -2.3], [1.6, 0.76, 1.0], '#8a5a36');
  B.box('Dog Bed', [0.4, 0.08, -8.6], [1.1, 0.16, 0.9], '#a04a4a', null, { mr: { pattern: 'fabric' } });
  const dog = H.actor('dog', 'Biscuit', '#c58b4e', [0.4, 0.45, -8.6], 90);
  dog.components.push({ type: 'ItemLock', item: 'Dog Treat', prompt: 'Give Biscuit a dog treat', need: 'Biscuit sniffs you hopefully… (dog treats are in the laundry room)', message: 'dog treat', consume: true, remove: false, sound: 'eat', noise: 0 }, scr(dogS));
  H.zone('dog sniff', [0.6, 1, -8.0], [5, 2, 5]);

  // ---------- 🥫 PANTRY + 🧺 LAUNDRY
  B.box('Pantry Shelf', [15.6, 1.0, -8.5], [0.6, 2.0, 4.5], '#8a5a36');
  B.box('Pantry Shelf', [13, 1.0, -10.7], [4.8, 2.0, 0.5], '#8a5a36');
  for (let i = 0; i < 6; i++) deco('Cereal Box', [11.3 + i * 0.75, 2.2, -10.7], [0.3, 0.4, 0.15], ['#ff4f5a', '#ffd23f', '#5cc8ff'][i % 3]);
  H.item('Popcorn Bag', 'cube', '#fff6e0', [13.2, 2.18, -10.62], [0.3, 0.34, 0.1], '', 'Microwave popcorn. Microwave it… quietly.');
  B.box('Washer', [11.0, 0.45, -5.4], [0.85, 0.9, 0.8], '#ffffff');
  B.box('Dryer', [12.0, 0.45, -5.4], [0.85, 0.9, 0.8], '#f0f0f0');
  H.item('Dog Treat', 'cube', '#c58b4e', [12.0, 1.02, -5.4], [0.3, 0.14, 0.2], '', 'A crunchy dog treat. Biscuit would do anything for one.');
  B.box('Laundry Basket', [14.6, 0.3, -1.0], [0.8, 0.6, 0.6], '#d9c9a8');
  B.obj('Garage Door', [MR('cube', '#8a5a36', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'sink', slide: 2.4, seconds: 0.8, locked: true, key: 'Garage Key', consumeKey: false, lockedText: 'Locked. The garage key hangs by Dad\'s couch…', sound: 'unlock' }], { position: [16, 1.15, -3], scale: [0.12, 2.3, 1.3] });

  // ---------- 🚗 GARAGE
  B.box('Car', [21.5, 0.75, -6.5], [2.0, 0.9, 4.4], '#c0392b', null, { mr: { style: 'shiny' } });
  B.box('Car Top', [21.5, 1.45, -6.8], [1.8, 0.6, 2.4], '#a93226', null, { mr: { style: 'shiny' } });
  for (const [x, z] of [[20.5, -5], [22.5, -5], [20.5, -8], [22.5, -8]]) deco('Wheel', [x, 0.35, z], [0.7, 0.25, 0.7], '#1b1b1b', { shape: 'cylinder', rot: [0, 0, 90] });
  B.box('Workbench', [25.4, 0.5, -8.5], [0.8, 1.0, 2.5], '#7a5230');
  B.box('Garage Shelf', [25.6, 1.0, -2.8], [0.6, 2.0, 2.0], '#6b6b6b');
  B.obj('Freezer', [MR('cube', '#ffffff', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: 'Open the freezer', range: 2.4 }, scr(freezerS)], { position: [18.4, 0.45, -1.0], scale: [1.6, 0.9, 0.85] });
  B.light('Garage Bulb', [21, 2.7, -5.5], 'point', '#ffe3a1', 0.45, 9);

  // ---------- HUD, rules, player
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.ui('Clock', '🕑 2:00 AM', 'top', { fontSize: 24 });
  B.ui('Feast', '🍽 Feast: 0 / 5', 'top-right', { fontSize: 18, offsetY: 62 });
  B.ui('Strikes', '😬 Caught: 0 / 3', 'top-right', { fontSize: 18, offsetY: 94 });
  B.ui('Help', 'WASD walk · Shift run (LOUD!) · C crouch (silent) · Space jump · E use · F flashlight', 'bottom-left', { fontSize: 15, color: '#d9e6ff' });
  H.rules(rules);
  H.player([-8.2, 1.0, 6.0], 180, { walkSpeed: 3.4, runSpeed: 5.8, crawlSpeed: 1.6, jumpHeight: 1.25, flashlight: 'toggle' });
  p.game = THEME('#7c6cff', '#1d1b3a');
  return p;
}

TP.list.push({ id: 'sleepover', name: 'Sleepover Sneak', tag: 'Stealth · Comedy', blurb: 'It\'s 2 AM and you and Milo are STARVING. Sneak 5 snacks back to your blanket fort before sunrise: climb the counter for cookies, stop the microwave before it BEEPS, steal the garage key from beside snoring Dad, crack Mom\'s secret stash code… without waking anyone. Creaky floorboards, a barking dog, a little sister who tattles, hiding spots and badges. Every rule is a script.', build: sleepoverSneak });
})();
