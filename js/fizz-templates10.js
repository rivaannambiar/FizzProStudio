/*!
 * Fizz Studio: starter projects, part 10.
 *  - Lost on the Coral Queen: you fell asleep in the Kids Club of a GIANT cruise ship and your family is gone.
 *    Explore 3 decks, talk to 100+ passengers and crew, follow the clues and find them.
 * Every rule is a script you can change. Original story, names and level. Free and open source (MIT).
 */
(function () {
'use strict';
const Fizz = window.Fizz;
const TP = Fizz && Fizz.Templates;
if (!TP || !TP._t7 || !TP._t8) return;
const { project, scene, scr, MR, COL, THEME } = TP._t7;
const { kit } = TP._t8;

/* ================================================================ scripts */
const RULES = `# 🚢 LOST ON THE CORAL QUEEN: the story.
# You fell asleep in the Kids Club… and now your family is GONE.
# Follow the clues across all 3 decks, talk to everyone, and find them!
# "step" is how far into the story you are. Each clue-giver moves it on.

global step = 0
global ducks = 0
global teddyDone = no
global iceDone = no
global photoDone = no
global dunkDone = no
global slideDone = no
global clawPrize = no
found = no

function objective()
    if step == 0
        Objective.text = "🎯 Talk to Coach Tina (the Kids Club)"
    elif step == 1
        Objective.text = "🎯 Find the BUFFET (Deck 2, back of the ship)"
    elif step == 2
        Objective.text = "🎯 Go to MINI GOLF (Deck 3, back of the ship)"
    elif step == 3
        Objective.text = "🎯 Find Maya's phone by hole 9 of the mini golf"
    elif step == 4
        Objective.text = "🎯 Go to the THEATRE (Deck 1, front of the ship)"
    elif step == 5
        Objective.text = "🎯 Go to GUEST SERVICES (Deck 1, the big lobby)"
    elif step == 6
        Objective.text = "🎯 Go to your cabin: 2124 (Deck 2, cabin hallway)"
    elif step == 7
        Objective.text = "🎯 Ask the CAPTAIN for a pass (pool bar, Deck 3)"
    elif step == 8
        Objective.text = "🎯 Go to the BRIDGE (Deck 3, the very front)"
    else
        Objective.text = "🎉 Found them!"
    end
    Ducks.text = "🦆 Ducks: " + ducks + " / 10"
end

when start
    objective()
    playMusic "happy", 0.3
    showMessage "🚢 You wake up on a beanbag in the Kids Club of the CORAL QUEEN…", 3.5
    wait 3.5
    showMessage "…and your family is nowhere to be seen. Talk to Coach Tina! (E to talk)", 4
end

# every clue-giver sets "step" and sends "story"
when message "story"
    objective()
    playSound "powerup"
end

# which deck am I on?
every 0.5 seconds
    if Player.y < 5
        DeckText.text = "📍 Deck 1 · Lobby, Shops, Theatre"
    elif Player.y < 11
        DeckText.text = "📍 Deck 2 · Buffet, Kids Club, Cabins"
    else
        DeckText.text = "📍 Deck 3 · Pool, Golf, Bridge"
    end
end

when message "duck"
    ducks = ducks + 1
    objective()
    if ducks >= 10
        burst "confetti"
        showMessage "🦆 ALL 10 RUBBER DUCKS! You're the official Duck Hunter!", 3
    else
        showMessage "🦆 A rubber duck! (" + ducks + " / 10 hidden around the ship)", 2
    end
end

when message "phone found"
    step = 4
    objective()
    playSound "beep"
    showMessage "📱 Maya's phone has a message: “MOM: Magic show at the THEATRE! Meet us there!”", 4.5
end

splashT = -10
when message "splash"
    if time - splashT > 6
        splashT = time
        playSound "splash"
        showMessage "💦 SPLASH! The pool is lovely!", 1.5
    end
end

when message "overboard"
    fadeOut 0.3
    Player.goTo SafeSpot.position
    fadeIn 0.6
    showMessage "🛟 SPLASH! A lifeguard fished you out. Stay behind the railings!", 3
end

# 🎉 the bridge
when message "reunion"
    if step < 8 or found
        return
    end
    found = yes
    step = 9
    objective()
    playSound "win"
    burst "confetti"
    showMessage "👨‍👩‍👧 MOM, DAD and MAYA: “THERE YOU ARE!!!”", 3
    wait 3
    Captain.say "Attention passengers: the missing kid has been FOUND! *HOOOONK*", 3
    playSound "whoosh"
    wait 3
    badges = []
    if ducks >= 10
        badges.add("🦆 Duck Hunter")
    end
    if teddyDone
        badges.add("🧸 Teddy Hero")
    end
    if iceDone
        badges.add("🍦 Ice Cream Delivery")
    end
    if photoDone
        badges.add("📸 Say Cheese")
    end
    if dunkDone
        badges.add("🏀 Slam Dunk")
    end
    if slideDone
        badges.add("🛝 Slide Rider")
    end
    if clawPrize
        badges.add("🦈 Claw Master")
    end
    if time < 600
        badges.add("⚡ Speedy Sailor (under 10 min)")
    end
    if len(badges) == 0
        badges.add("none yet… explore more next time!")
    end
    win "Reunited after " + floor(time / 60) + " min " + floor(time % 60) + " s! Ducks: " + ducks + "/10. Badges: " + badges.join(", ")
end
`;

// --- the clue-givers (each one is a person you press E on)
const TINA = `# 👩‍🏫 COACH TINA runs the Kids Club. She's your first clue.
when interact
    if step == 0
        say "Oh! You're awake! Your family dropped you off at 2… they said they'd be back at 4." for 3.5 seconds
        say "It's almost 6! Your dad said something about getting PIZZA at the buffet." for 3.5 seconds
        give "Kids Club Wristband"
        step = 1
        broadcast "story"
        showMessage "📝 CLUE: Dad went to the BUFFET (Deck 2, back of the ship). You got your Kids Club Wristband.", 4.5
    else
        say pick(["Good luck! You'll find them!", "Don't run by the pool!", "Come back for craft time later!"]) for 2.5 seconds
    end
end
`;
const MARCO = `# 👨‍🍳 CHEF MARCO runs the buffet.
when interact
    if step == 1
        say "Your dad? Big sunglasses, LOUD flowery shirt? Ha! He took THREE pizzas." for 3.5 seconds
        say "He asked me the way to MINI GOLF. That's up on the top deck, at the back." for 3.5 seconds
        step = 2
        broadcast "story"
        showMessage "📝 CLUE: Dad went to MINI GOLF (Deck 3, back of the ship). Stairs and elevators are in the middle and ends of the ship.", 4.5
    elif step < 1
        say "Hungry, little one? Everything's free! Try the chocolate fountain!" for 3 seconds
    else
        say pick(["Mamma mia, so many hungry people today!", "Try the pizza. It's the best on the ocean!", "Keep looking! You'll find them!"]) for 2.5 seconds
    end
end
`;
const DEV = `# ⛳ DEV looks after the mini golf.
when interact
    if step == 2
        say "A family with a girl in purple headphones? They were here! The girl was SO upset." for 3.5 seconds
        say "She dropped her phone somewhere near hole 9, then they all ran off. Can you find it?" for 3.5 seconds
        MayaPhone.goTo PhoneSpot.position
        step = 3
        broadcast "story"
    elif step == 3
        say "Hole 9 is right at the very back corner of the course!" for 3 seconds
    else
        say pick(["Hole 6 is IMPOSSIBLE. Nobody gets a hole-in-one.", "Keep your eye on the ball!", "Fore!"]) for 2.5 seconds
    end
end
`;
const ZIPPO = `# 🎩 THE GREAT ZIPPO, magician of the Starlight Theatre.
when interact
    if step == 4
        say "Your family? They were my volunteers! Then I made them… DISAPPEAR!" for 3.5 seconds
        say "…just kidding! Ha! They noticed you were missing and ran to GUEST SERVICES in the big lobby." for 4 seconds
        burst "sparkle"
        step = 5
        broadcast "story"
        showMessage "📝 CLUE: They went to GUEST SERVICES (Deck 1, the big lobby in the middle of the ship).", 4.5
    else
        say pick(["Is THIS your card?", "Abracadabra!", "Every magician needs a rabbit. Mine is on vacation.", "The show starts at 7! Find a seat!"]) for 2.5 seconds
        burst "sparkle"
    end
end
`;
const ADEYEMI = `# 🛎 MS. ADEYEMI at Guest Services knows where everyone's cabin is.
when interact
    if step == 5
        if not has("Kids Club Wristband")
            say "I need to see your Kids Club wristband first, sweetie." for 3 seconds
            return
        end
        say "Your wristband says… cabin 2124! Your family went back there to wait for you." for 3.5 seconds
        say "Here's a new key card. Cabins are on Deck 2, in the long hallway at the front." for 3.5 seconds
        give "Cabin Key Card"
        step = 6
        broadcast "story"
        showMessage "📝 CLUE: Go to CABIN 2124 (Deck 2, the cabin hallway at the front). You got a key card!", 4.5
    elif step < 5
        say pick(["Welcome aboard the Coral Queen! How can I help?", "Lost something? Check the lost and found!", "Dinner is at 8 in the Grand Dining Room."]) for 3 seconds
    else
        say "Cabin 2124, Deck 2! You can do it!" for 2.5 seconds
    end
end
`;
const NOTE = `# 📝 A note on the bed in cabin 2124.
when interact
    if step == 6
        step = 7
        broadcast "story"
    end
    showMessage "📝 “We went to the BRIDGE to ask the Captain to make an announcement! STAY HERE!!! Love, Mom” …but the bridge is crew-only. Maybe the CAPTAIN can help? (She's at the pool bar, Deck 3.)", 6
end
`;
const CAPTAIN = `# 👩‍✈️ CAPTAIN RUIZ is taking a lemonade break at the pool bar.
when interact
    if step == 7
        say "You're the missing kid?! The whole crew is looking for you!" for 3 seconds
        say "Here, take my Captain's Pass. Show it at the bridge, at the very FRONT of this deck." for 3.5 seconds
        give "Captain's Pass"
        step = 8
        broadcast "story"
        showMessage "📝 CLUE: Go to the BRIDGE (Deck 3, the very front of the ship). You got the Captain's Pass!", 4.5
    elif step < 7
        say pick(["Ahoy! Lovely day for sailing!", "Even captains need lemonade breaks.", "We'll be in port tomorrow morning!"]) for 2.5 seconds
    else
        say "The bridge is at the very front. Go, go, go!" for 2.5 seconds
    end
end
`;
const BROOKS = `# 👮 OFFICER BROOKS guards the bridge door.
when interact
    if has("Captain's Pass")
        say "The Captain's own pass?! Go right in. Someone's waiting for you…" for 3 seconds
    else
        say pick(["Sorry, kid. The bridge is CREW ONLY.", "Only the Captain can let you in here.", "Nice try! Crew only."]) for 2.5 seconds
    end
end
`;
// --- side quests
const LEO = `# 🧸 LEO lost his teddy, Mr. Buttons. (side quest)
when interact
    if teddyDone
        say "Mr. Buttons says THANK YOU!" for 2 seconds
    elif has("Mr. Buttons")
        take "Mr. Buttons"
        teddyDone = yes
        burst "sparkle"
        playSound "powerup"
        say "MR. BUTTONS!!! You found him! You're my HERO!" for 3 seconds
    else
        say "*sniff* I lost Mr. Buttons… I was playing in the ARCADE (Deck 1, front half)…" for 3.5 seconds
    end
end
`;
const GRANDPA = `# 👴 GRANDPA JOE would LOVE an ice cream. (side quest)
when interact
    if iceDone
        say "Best. Ice cream. EVER." for 2 seconds
    elif has("Ice Cream Cone")
        take "Ice Cream Cone"
        iceDone = yes
        burst "sparkle"
        playSound "eat"
        say "For me?! Mmm… chocolate chip! You're a good kid." for 3 seconds
    else
        say "Back in my day ice cream was a nickel… Could you bring me one? The ice cream bar is on the top deck." for 4 seconds
    end
end
`;
const ICECREAM = `# 🍦 Free ice cream!
when interact
    if has("Ice Cream Cone")
        showMessage "You already have one! (Don't eat it, someone might want it…)", 2.5
        return
    end
    give "Ice Cream Cone"
    playSound "pop"
    showMessage "🍦 One chocolate chip ice cream cone!", 2
end
`;
const PHOTO = `# 📸 SNAP the ship photographer.
when interact
    playSound "blip"
    burst "sparkle"
    photoDone = yes
    say pick(["Say CHEESE! *FLASH* Beautiful!", "Big smile! *FLASH* That's a keeper!", "Strike a pose! *FLASH* Magnificent!"]) for 2.5 seconds
end
`;
const HOOP = `# 🏀 The hoop: get the basketball through it! (It's a trigger zone inside the rim.)
when touch "Basketball"
    if not dunkDone
        dunkDone = yes
        burst "confetti"
        playSound "win"
        showMessage "🏀 SWISH! Nothing but net!", 2.5
    else
        playSound "coin"
        showMessage "🏀 Another one!", 1.5
    end
end
`;
const SLIDE = `# 🛝 The top of the water slide.
when interact
    fadeOut 0.3
    playSound "whoosh"
    showMessage "🛝 WHEEEEEEEEEEE!", 2
    wait 0.5
    Player.goTo SlideEnd.position
    fadeIn 0.4
    playSound "splash"
    slideDone = yes
end
`;
const CLAW = `# 🦈 The claw machine. Will you win the shark?
when interact
    playSound "blip"
    showMessage "🕹 The claw goes down… grabs… lifts…", 1.5
    wait 1.5
    if chance(30)
        clawPrize = yes
        give "Plush Shark"
        burst "confetti"
        showMessage "🦈 YOU WON A PLUSH SHARK!!", 2.5
    else
        showMessage "…and drops it. Argh! Try again!", 2
    end
end
`;
const LIFT = `# 🛗 Elevator: pick a deck. "side" is which end of the ship this elevator is at.
side = "Mid"
when interact
    d = choose("🛗 Which deck?", ["Deck 1 · Lobby, Shops, Theatre, Arcade", "Deck 2 · Buffet, Kids Club, Library, Cabins", "Deck 3 · Pool, Mini Golf, Basketball, Bridge"])
    if d == nothing
        return
    end
    n = 1
    if d == "Deck 2 · Buffet, Kids Club, Library, Cabins"
        n = 2
    elif d == "Deck 3 · Pool, Mini Golf, Basketball, Bridge"
        n = 3
    end
    playSound "beep"
    fadeOut 0.3
    Player.goTo find("Lift" + side + n).position
    wait 0.3
    fadeIn 0.4
    showMessage "🛎 *ding* Deck " + n, 1.5
end
`;
const DIRECTORY = `# 🗺 A "You are here" ship map.
when interact
    showMessage "🗺 CORAL QUEEN · DECK 3 (top): Bridge at the FRONT · Running track · Ice cream · Pool & slide · Basketball · Mini golf at the BACK", 5
    wait 5
    showMessage "🗺 DECK 2: Cabins at the FRONT · Spa · Library & Art · Kids Club · Buffet at the BACK", 4
    wait 4
    showMessage "🗺 DECK 1: Theatre at the FRONT · Arcade & Photos · Lobby & Guest Services · Shops · Dining room at the BACK", 4
end
`;

/* ================================================================ the ship */
function cruiseShip() {
  const p = project('Lost on the Coral Queen');
  const s = scene(p, 'The Coral Queen', { sky: 'sunset', fog: false, ambient: 0.8, gravity: -18, music: 'happy' });
  const H = kit(p, s), B = H.B, S = H.S;
  const S1 = (n, c) => S(n, c);
  const rules = S1('Story', RULES);
  const tinaS = S1('Coach Tina', TINA), marcoS = S1('Chef Marco', MARCO), devS = S1('Dev (mini golf)', DEV), zippoS = S1('The Great Zippo', ZIPPO), adeS = S1('Ms. Adeyemi', ADEYEMI), noteS = S1('Note on the bed', NOTE), capS = S1('Captain Ruiz', CAPTAIN), brooksS = S1('Officer Brooks', BROOKS);
  const leoS = S1('Leo', LEO), joeS = S1('Grandpa Joe', GRANDPA), iceS = S1('Ice cream bar', ICECREAM), photoS = S1('Photographer', PHOTO), hoopS = S1('Hoop', HOOP), slideS = S1('Water slide', SLIDE), clawS = S1('Claw machine', CLAW), liftS = S1('Elevator', LIFT), dirS = S1('Ship map', DIRECTORY);
  const deco = (name, pos, size, color, x) => B.box(name, pos, size, color, null, Object.assign({ noCol: true }, x || {}));
  const glass = (name, pos, size) => B.box(name, pos, size, '#bfe6ff', null, { mr: { opacity: 0.28, style: 'shiny' } });
  // a tiny repeatable random so the ship is the same every time
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];
  const D1 = 0, D2 = 6, D3 = 12, HW = 18, L = 110;

  /* ---------- sea, hull, decks */
  B.light('Sun', [0, 80, 0], 'sun', '#ffd6a8', 1.15, 12, { rot: [28, -40, 0] });
  B.obj('Performance', [{ type: 'PerformanceBoost', maxLights: 4, drawDistance: 75, instancing: true, shadowDistance: 60, maxPixelRatio: 0 }]);
  B.obj('Park', [], { position: [0, -80, 0] });
  deco('Ocean', [0, -3, 0], [1600, 0.2, 1600], '#1d6fa5', { mr: { style: 'shiny' } });
  B.obj('Overboard', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'overboard' } }], { position: [0, -2.5, 0], scale: [1500, 1, 1500] });
  H.spot('SafeSpot', [0, D3 + 1, 30]);
  for (const [x, z, w] of [[-260, 300, 70], [320, -200, 50], [180, 420, 40]]) { deco('Island', [x, -2, z], [w, 10, w], '#3f8f4f', { shape: 'sphere' }); deco('Palm', [x, 6, z], [2, 6, 2], '#2f6b3a', { shape: 'cone' }); }
  B.box('Hull', [0, -2.6, 0], [HW * 2 + 0.6, 5.2, L * 2 + 0.6], '#f4f4f4');
  deco('Hull Stripe', [0, -1.2, 0], [HW * 2 + 0.7, 0.6, L * 2 + 0.7], '#1f3a8a');
  deco('Hull Bottom', [0, -4.4, 0], [HW * 2 + 0.7, 1.6, L * 2 + 0.7], '#c0392b');
  deco('Bow', [0, -1, L + 8], [25, 9.9, 25], '#f4f4f4', { rot: [0, 45, 0] });
  deco('Stern', [0, -1, -L - 2], [HW * 2 + 0.6, 9.9, 4], '#f4f4f4');
  // slab with one stair hole
  const slab = (y, name, color, hole) => {
    const [x1, x2, z1, z2] = hole, t = 0.3, cy = y - t / 2;
    B.box(name, [(-HW + x1) / 2, cy, 0], [x1 + HW, t, L * 2], color);
    B.box(name, [(x2 + HW) / 2, cy, 0], [HW - x2, t, L * 2], color);
    B.box(name, [(x1 + x2) / 2, cy, (-L + z1) / 2], [x2 - x1, t, z1 + L], color);
    B.box(name, [(x1 + x2) / 2, cy, (z2 + L) / 2], [x2 - x1, t, L - z2], color);
  };
  slab(D2, 'Deck 2 Floor', '#d8cbb5', [10, 13, -8, 4]);
  slab(D3, 'Deck 3 Floor', '#c9a77c', [-13, -10, -8, 4]);
  // outer walls with windows for decks 1 and 2
  for (const y0 of [D1, D2]) {
    const wins = []; for (let z = -104; z <= 104; z += 8) wins.push({ c: z, w: 3.2, b: 1.4, h: 2.2 });
    for (const sx of [-1, 1]) { B.wall('Hull Wall', 'z', -L, L, sx * HW, y0, 6, 0.4, '#f4f4f4', wins); for (const w of wins) glass('Window', [sx * HW, y0 + 2.5, w.c], [0.06, 2.2, 3.2]); }
    B.wall('Hull Wall', 'x', -HW, HW, -L, y0, 6, 0.4, '#f4f4f4', [{ c: -9, w: 4, b: 1.4, h: 2.2 }, { c: 9, w: 4, b: 1.4, h: 2.2 }]);
    B.wall('Hull Wall', 'x', -HW, HW, L, y0, 6, 0.4, '#f4f4f4', [{ c: -9, w: 4, b: 1.4, h: 2.2 }, { c: 9, w: 4, b: 1.4, h: 2.2 }]);
    for (const x of [-9, 9]) { glass('Window', [x, y0 + 2.5, -L], [4, 2.2, 0.06]); glass('Window', [x, y0 + 2.5, L], [4, 2.2, 0.06]); }
  }
  // deck 3 railings (glass, tall enough that you can't jump over)
  for (const sx of [-1, 1]) { glass('Railing', [sx * (HW - 0.1), D3 + 0.9, 0], [0.08, 1.8, L * 2]); deco('Railing Top', [sx * (HW - 0.1), D3 + 1.82, 0], [0.14, 0.06, L * 2], '#c9c9c9'); }
  glass('Railing', [0, D3 + 0.9, -L + 0.1], [HW * 2, 1.8, 0.08]); glass('Railing', [0, D3 + 0.9, L - 0.1], [HW * 2, 1.8, 0.08]);

  /* ---------- stairs (ramps) + elevators */
  const stairs = (x1, x2, y0, z1, z2, color) => {
    const len = z2 - z1;
    B.box('Grand Stairs', [(x1 + x2) / 2, y0 + 3, (z1 + z2) / 2], [x2 - x1, 6, len], color, null, { shape: 'ramp', mr: { pattern: 'fabric' } });
    for (let i = 1; i < 12; i++) deco('Step Line', [(x1 + x2) / 2, y0 + 6 * i / 12 + 0.02, z1 + len * i / 12], [x2 - x1, 0.03, 0.06], '#ffffff');
  };
  stairs(10, 13, D1, -8, 4, '#b03a48');
  stairs(-13, -10, D2, -8, 4, '#3a6ab0');
  // railings around the stair holes
  for (const [x1, x2, y] of [[10, 13, D2], [-13, -10, D3]]) { glass('Stair Railing', [x1 - 0.05, y + 0.6, -2], [0.08, 1.2, 12]); glass('Stair Railing', [x2 + 0.05, y + 0.6, -2], [0.08, 1.2, 12]); glass('Stair Railing', [(x1 + x2) / 2, y + 0.6, -8.05], [x2 - x1, 1.2, 0.08]); }
  const lifts = [['Aft', 15.5, -73], ['Mid', -15.5, 15], ['Fore', 15.5, 17]];
  for (const [side, x, z] of lifts) for (const [n, y] of [[1, D1], [2, D2], [3, D3]]) {
    B.obj('Elevator', [MR('cube', '#c9d6e3', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🛗 Elevator (' + side.toLowerCase() + ')', range: 2.6 }, { type: 'Script', script: liftS.id, vars: { side } }], { position: [x + (x > 0 ? 1.6 : -1.6), y + 1.5, z], scale: [0.4, 3, 2.4] });
    deco('Elevator Light', [x + (x > 0 ? 1.38 : -1.38), y + 2.6, z], [0.05, 0.2, 0.6], '#ffd23f', { mr: { style: 'glow' } });
    H.spot('Lift' + side + n, [x - (x > 0 ? 0.6 : -0.6), y + 1.1, z]);
    B.obj('Ship Map', [MR('cube', '#1f3a8a'), COL(), { type: 'Interactable', prompt: '🗺 Ship map', range: 2.4 }, scr(dirS)], { position: [x + (x > 0 ? 1.75 : -1.75), y + 1.6, z + 2.2], scale: [0.1, 1.2, 1.4] });
  }

  /* ---------- capsule people */
  const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0662f'], HAIR = ['#2b1b12', '#5a3825', '#d8b25a', '#1b1b1b', '#b5542b', '#9aa0a6', '#ffffff'];
  const CLOTHES = ['#ff4f5a', '#5cc8ff', '#ffd23f', '#3ddc84', '#ff9d2e', '#b38cff', '#ff6fb5', '#2ec4b6', '#ffffff', '#1f3a8a', '#e76f51', '#8ecae6'];
  const NAMES = ['Sandra', 'Raj', 'Mei', 'Carlos', 'Fatima', 'Olu', 'Hannah', 'Kenji', 'Priya', 'Tom', 'Aisha', 'Lars', 'Rosa', 'Diego', 'Yuki', 'Ben', 'Amara', 'Ivan', 'Nora', 'Sam', 'Leila', 'Marco', 'Ana', 'Felix', 'Zara', 'Omar', 'Greta', 'Hugo', 'Isla', 'Jamal', 'Kofi', 'Lucia', 'Mateo', 'Nina', 'Oscar', 'Pia', 'Quinn', 'Ravi', 'Sofia', 'Theo'];
  let npcCount = 0;
  const person = (name, pos, o) => {
    o = o || {}; npcCount++;
    const h = o.kid ? 0.62 : (o.h || 0.88 + rnd() * 0.16), color = o.color || pick(CLOTHES);
    const comps = [MR('capsule', color, { style: 'toon' }), COL({ shape: 'capsule' })];
    if (o.script) comps.push({ type: 'Interactable', prompt: o.prompt || ('Talk to ' + name), range: 3 }, scr(o.script));
    else comps.push({ type: 'Talker', mode: 'lines', lines: (o.lines || ['Hi!']).join('\n'), order: 'random', face: true, prompt: 'Talk to ' + name, voice: true });
    if (o.wander) comps.push({ type: 'AIBrain', start: 'Wander', smart: false, turnSpeed: 5, sight: 0, fov: 10, hearing: 0, eyeHeight: 0, states: [{ name: 'Wander', action: 'wander', target: '', speed: o.speed || 1.1, anim: 'auto', text: '', rules: [] }] });
    const lie = o.lie;
    const r = B.obj(name, comps, { position: [pos[0], pos[1] + (lie ? 0.55 : h), pos[2]], scale: [0.8, h, 0.8], rotation: lie ? [-90, o.yaw || 0, 0] : [0, o.yaw === undefined ? rnd() * 360 : o.yaw, 0] });
    r.tag = o.tag || 'Person';
    B.obj('Eye', [MR('sphere', '#ffffff', { style: 'toon' })], { position: [-0.2, 0.55, 0.42], scale: [0.2, 0.22, 0.12] }, r);
    B.obj('Eye', [MR('sphere', '#ffffff', { style: 'toon' })], { position: [0.2, 0.55, 0.42], scale: [0.2, 0.22, 0.12] }, r);
    B.obj('Pupil', [MR('sphere', '#1b1b1b')], { position: [-0.2, 0.53, 0.48], scale: [0.09, 0.1, 0.06] }, r);
    B.obj('Pupil', [MR('sphere', '#1b1b1b')], { position: [0.2, 0.53, 0.48], scale: [0.09, 0.1, 0.06] }, r);
    const hat = o.hat;
    if (hat === 'chef') B.obj('Chef Hat', [MR('cylinder', '#ffffff')], { position: [0, 1.05, 0], scale: [0.8, 0.45, 0.8] }, r);
    else if (hat === 'captain') { B.obj('Captain Hat', [MR('sphere', '#f4f4f4')], { position: [0, 0.8, 0], scale: [1.04, 0.45, 1.04] }, r); B.obj('Hat Badge', [MR('cube', '#ffd23f', { style: 'glow' })], { position: [0, 0.86, 0.48], scale: [0.2, 0.12, 0.05] }, r); B.obj('Hat Brim', [MR('cube', '#1b1b1b')], { position: [0, 0.8, 0.42], scale: [0.7, 0.05, 0.35] }, r); }
    else if (hat === 'crew') B.obj('Crew Cap', [MR('sphere', '#1f3a8a')], { position: [0, 0.8, 0], scale: [1.04, 0.45, 1.04] }, r);
    else if (hat === 'tophat') { B.obj('Top Hat', [MR('cylinder', '#1b1b1b')], { position: [0, 1.15, 0], scale: [0.6, 0.5, 0.6] }, r); B.obj('Hat Brim', [MR('cylinder', '#1b1b1b')], { position: [0, 0.92, 0], scale: [0.95, 0.04, 0.95] }, r); }
    else if (hat === 'sun') { B.obj('Sun Hat', [MR('cylinder', '#f4e1a1')], { position: [0, 0.88, 0], scale: [1.4, 0.06, 1.4] }, r); B.obj('Sun Hat Top', [MR('sphere', '#f4e1a1')], { position: [0, 0.9, 0], scale: [0.9, 0.35, 0.9] }, r); }
    else if (hat === 'headphones') { B.obj('Hair', [MR('sphere', o.hair || '#2b1b12')], { position: [0, 0.78, -0.02], scale: [1.02, 0.42, 1.02] }, r); B.obj('Headphones', [MR('torus', '#b38cff')], { position: [0, 0.7, 0], scale: [0.62, 0.62, 0.3], rotation: [0, 90, 0] }, r); }
    else if (rnd() < 0.75) B.obj('Hair', [MR('sphere', o.hair || pick(HAIR))], { position: [0, 0.78, -0.02], scale: [1.02, 0.42, 1.02] }, r);
    if (o.extra === 'glasses' || (!o.script && rnd() < 0.18)) B.obj('Sunglasses', [MR('cube', '#111111')], { position: [0, 0.56, 0.47], scale: [0.72, 0.16, 0.05] }, r);
    if (o.extra === 'tie') B.obj('Tie', [MR('cube', '#c0392b')], { position: [0, -0.05, 0.47], scale: [0.12, 0.5, 0.04] }, r);
    if (o.extra === 'lei') B.obj('Flower Necklace', [MR('torus', '#ff6fb5')], { position: [0, 0.22, 0], scale: [0.62, 0.62, 0.3], rotation: [90, 0, 0] }, r);
    return r;
  };
  const crowd = (n, area, y, lines, o) => { for (let i = 0; i < n; i++) person(pick(NAMES), [area[0] + rnd() * (area[1] - area[0]), y, area[2] + rnd() * (area[3] - area[2])], Object.assign({ lines: [pick(lines), pick(lines), pick(lines), pick(HINTS)] }, o || {})); };
  const HINTS = ['Guest Services? That\'s the big lobby in the middle of Deck 1.', 'The pool is up on Deck 3. Best place on the ship!', 'The Kids Club is on Deck 2, toward the back.', 'Lost? The ship maps by the elevators help a LOT.', 'The Captain likes her lemonade at the pool bar, Deck 3.', 'The theatre is at the very FRONT of Deck 1.', 'The buffet is at the very BACK of Deck 2. Yum!', 'Mini golf is at the back of the top deck.', 'There\'s a magic show in the theatre tonight!', 'The stairs in the big lobby go all the way up!', 'I keep finding rubber ducks EVERYWHERE on this ship. Weird.', 'The cabins are in the long hallway at the front of Deck 2.'];

  /* ================= DECK 1: dining · shops · lobby · arcade/gallery · theatre ================= */
  const dividerX = (z, y0, color, gaps) => B.wall('Wall', 'x', -HW, HW, z, y0, 6, 0.3, color, gaps || [{ c: 0, w: 8, b: 0, h: 4 }]);
  dividerX(-70, D1, '#e9dcc4'); dividerX(-20, D1, '#e9dcc4', [{ c: 0, w: 12, b: 0, h: 4.5 }]); dividerX(20, D1, '#e9dcc4', [{ c: -9, w: 6, b: 0, h: 4 }, { c: 9, w: 6, b: 0, h: 4 }]); dividerX(60, D1, '#4a2b3a', [{ c: 0, w: 8, b: 0, h: 4 }]);
  // Grand Dining Room
  deco('Dining Carpet', [0, 0.01, -90], [35, 0.02, 39], '#7a2335', { mr: { pattern: 'fabric' } });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -12 + i * 8, z = -104 + j * 7.5; B.box('Dining Table', [x, 0.4, z], [1.8, 0.8, 1.8], '#ffffff', null, { shape: 'cylinder' }); for (const [dx, dz] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) deco('Chair', [x + dx, 0.45, z + dz], [0.5, 0.9, 0.5], '#b8860b'); deco('Candle', [x, 0.95, z], [0.1, 0.25, 0.1], '#ffd23f', { shape: 'cylinder', mr: { style: 'glow' } }); }
  for (const z of [-100, -85]) deco('Chandelier', [0, 5.2, z], [1.6, 0.8, 1.6], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } });
  B.light('Dining Light', [0, 4.5, -90], 'point', '#ffd9a0', 1.0, 22);
  const DINE = ['This lobster is HUGE.', 'Have you tried the chocolate cake?', 'Third dessert. Don\'t judge me.', 'Waiter! More breadsticks please!', 'I love dressing up for dinner.', 'The soup is a bit salty, darling.', 'We\'re celebrating our anniversary! 30 years!', 'Is it rude to take pizza back to my cabin?'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) for (const [dx, dz, yaw] of [[1.4, 0, -90], [-1.4, 0, 90], [0, 1.4, 180], [0, -1.4, 0]]) if (rnd() < 0.3) person(pick(NAMES), [-12 + i * 8 + dx, 0.15, -104 + j * 7.5 + dz], { yaw, lines: [pick(DINE), pick(DINE), pick(HINTS)] });
  for (let k = 0; k < 4; k++) person('Waiter', [-8 + k * 5, D1, -80 - k * 6], { wander: true, speed: 1.3, color: '#111111', extra: 'tie', lines: ['More water, madam?', 'Tonight\'s special: lobster!', 'Excuse me, coming through with soup!'] });
  // Royal Promenade (shops)
  deco('Promenade Floor', [0, 0.01, -45], [16, 0.02, 49], '#d9c9a8', { mr: { pattern: 'tiles' } });
  B.wall('Shop Front', 'z', -70, -20, -8, D1, 6, 0.25, '#ffe8c2', [{ c: -61, w: 5, b: 0, h: 3.4 }, { c: -44.5, w: 5, b: 0, h: 3.4 }, { c: -28, w: 5, b: 0, h: 3.4 }]);
  B.wall('Shop Front', 'z', -70, -20, 8, D1, 6, 0.25, '#ffe8c2', [{ c: -61, w: 5, b: 0, h: 3.4 }, { c: -44.5, w: 5, b: 0, h: 3.4 }, { c: -28, w: 5, b: 0, h: 3.4 }]);
  for (const sx of [-1, 1]) for (const z of [-53, -36]) B.wall('Shop Wall', 'x', sx < 0 ? -HW : 8, sx < 0 ? -8 : HW, z, D1, 6, 0.25, '#ffe8c2');
  const shops = [[-1, -61, 'Candy Shop', '#ff6fb5', ['Rainbow lollipops! Bigger than your HEAD!', 'Gummy sharks are buy one get one!', 'Careful, the sour ones are REALLY sour.']], [-1, -44.5, 'Souvenir Shop', '#5cc8ff', ['Coral Queen T-shirts! Only 20 coins!', 'Snow globes with a tiny ship inside!', 'Postcards! Send one home!']], [-1, -28, 'Surf Shop', '#2ec4b6', ['Sunscreen! You\'ll need it on Deck 3.', 'Flip-flops in every color!', 'Goggles for the pool? Good idea.']], [1, -61, 'Pizza Corner', '#ff9d2e', ['Slice of pepperoni? Fresh from the oven!', 'Your dad? Hmm, lots of dads come here…', 'The BUFFET upstairs has even MORE pizza.']], [1, -44.5, 'Pharmacy', '#3ddc84', ['Seasick? Try a ginger candy.', 'Band-aids, sunscreen, everything!', 'Feeling OK, kiddo?']], [1, -28, 'Jewelry Shop', '#ffd23f', ['Diamonds! Pearls! Don\'t touch the glass, please.', 'This necklace costs more than the ship. Kidding! Mostly.', 'Sparkle sparkle!']]];
  for (const [sx, z, name, color, lines] of shops) {
    const x = sx * 13;
    deco(name + ' Floor', [x, 0.015, z], [9.5, 0.02, 15], color, { mr: { pattern: 'tiles' } });
    deco(name + ' Sign', [sx * 8.15, 4.3, z], [0.1, 0.8, 4.5], color, { mr: { style: 'glow' } });
    B.box('Counter', [x + sx * 3, 0.55, z], [1, 1.1, 5], '#8a5a36');
    for (let k = 0; k < 3; k++) B.box('Shelf', [sx * 17.4, 1.2, z - 5 + k * 5], [0.6, 2.4, 3.6], '#c8b79c');
    for (let k = 0; k < 8; k++) deco('Goods', [sx * 17.0, 0.6 + (k % 3) * 0.7, z - 6 + k * 1.6], [0.3, 0.3, 0.3], pick(CLOTHES), { shape: k % 2 ? 'sphere' : 'cube' });
    person('Shopkeeper', [x + sx * 4.2, D1, z], { yaw: sx < 0 ? 90 : -90, lines: lines.concat([pick(HINTS)]), extra: 'tie' });
    crowd(2, [x - 3, x + 2, z - 5, z + 5], D1, ['Ooh, so many things to buy!', 'I\'m just looking.', 'Do you think this matches my sunglasses?', 'Honey, we do NOT need another snow globe.']);
  }
  for (let z = -66; z <= -24; z += 10) { B.box('Bench', [-5.5, 0.25, z], [0.8, 0.5, 2.4], '#8a5a36'); B.box('Planter', [5.5, 0.5, z], [1.2, 1.0, 1.2], '#6b4a2e'); deco('Plant', [5.5, 1.6, z], [1.4, 1.4, 1.4], '#2f8f4f', { shape: 'sphere' }); deco('Lamp Post', [-6.8, 2, z + 5], [0.15, 4, 0.15], '#333333', { shape: 'cylinder' }); deco('Lamp', [-6.8, 4.1, z + 5], [0.5, 0.5, 0.5], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } }); }
  B.light('Promenade Light', [0, 5, -45], 'point', '#fff2d6', 0.9, 28);
  crowd(14, [-6, 6, -68, -22], D1, ['What a beautiful ship!', 'Have you seen the pool? It\'s on the TOP deck!', 'I\'ve walked 10,000 steps today and I haven\'t left the ship.', 'Where is my husband? Oh well. Shopping time!', 'I won a teddy at the arcade yesterday!', 'Do you know what time the show starts?', 'Ice cream first, dinner later. That\'s the rule.', 'This ship is like a whole city on the ocean!'], { wander: true });
  person('Leo', [3, D1, -40], { kid: true, color: '#9be564', script: leoS, prompt: 'Talk to Leo (he looks sad)', yaw: 200, tag: 'Kid' });
  // Atrium Lobby + Guest Services
  deco('Lobby Floor', [0, 0.012, 0], [35, 0.02, 39], '#f0e6d2', { mr: { pattern: 'tiles' } });
  B.box('Guest Services Desk', [-13, 0.6, 0], [1.2, 1.2, 10], '#1f3a8a');
  deco('Guest Services Sign', [-17.7, 3.6, 0], [0.1, 0.9, 6], '#ffd23f', { mr: { style: 'glow' } });
  person('Ms. Adeyemi', [-15.5, D1, -1.5], { yaw: 90, script: adeS, color: '#1f3a8a', extra: 'tie', hair: '#1b1b1b' });
  person('Desk Clerk', [-15.5, D1, 2.5], { yaw: 90, color: '#1f3a8a', extra: 'tie', lines: ['Welcome aboard! Ms. Adeyemi can help with lost things.', 'Your room key isn\'t working? Hmm.', 'Have a wonderful cruise!'] });
  B.box('Fountain', [0, 0.4, -10], [5, 0.8, 5], '#e8e2d6', null, { shape: 'cylinder' });
  deco('Fountain Water', [0, 0.82, -10], [4.4, 0.04, 4.4], '#7fd3ff', { shape: 'cylinder', mr: { style: 'glow' } });
  deco('Fountain Spray', [0, 1.6, -10], [0.6, 1.6, 0.6], '#bfe6ff', { shape: 'cylinder', mr: { opacity: 0.5 } });
  B.box('Grand Piano', [-4, 0.5, 12], [2.2, 1.0, 1.6], '#111111', null, { mr: { style: 'shiny' } });
  person('Pianist', [-4, D1, 13.6], { yaw: 180, color: '#111111', extra: 'tie', lines: ['♪ La la laaa ♪ Any requests?', 'I only know 3 songs. This is all of them at once.', '♪ Under the seaaa ♪… oops, wrong song.'] });
  deco('Atrium Chandelier', [0, 5.1, 0], [3, 1.2, 3], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } });
  B.light('Lobby Light', [0, 4.5, 0], 'point', '#fff2d6', 1.0, 26);
  crowd(10, [-9, 8, -18, 18], D1, ['This lobby is fancier than my house!', 'I\'m waiting for my wife. She\'s been "almost ready" for an hour.', 'The fountain is so pretty!', 'Did you hear the piano? Lovely!', 'We\'re going snorkeling tomorrow!'], { wander: true });
  // Arcade (x 0..18) and Photo Gallery (x -18..0), z 20..60
  B.wall('Wall', 'z', 20, 60, 0, D1, 6, 0.3, '#2b2440', [{ c: 40, w: 4, b: 0, h: 3.4 }]);
  deco('Arcade Floor', [9, 0.015, 40], [17.6, 0.02, 39], '#2b2440', { mr: { pattern: 'stripes' } });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const x = 4 + i * 5, z = 24 + j * 5; B.box('Arcade Game', [x, 1.0, z], [1.2, 2.0, 1.0], pick(['#ff4f5a', '#5cc8ff', '#ffd23f', '#b38cff']), null, { mr: { style: 'shiny' } }); deco('Arcade Screen', [x, 1.35, z + 0.51], [0.9, 0.6, 0.02], pick(['#3ddc84', '#ff6fb5', '#5cc8ff']), { mr: { style: 'glow' } }); }
  B.obj('Claw Machine', [MR('cube', '#ff6fb5', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🕹 Play the claw machine', range: 2.6 }, scr(clawS)], { position: [16.5, 1.1, 57], scale: [1.6, 2.2, 1.6] });
  H.item('Mr. Buttons', 'sphere', '#a0662f', [14, 0.25, 41.2], [0.4, 0.45, 0.35], '', 'A worn little teddy bear. Someone must really miss him.');
  B.light('Arcade Glow', [9, 4, 40], 'point', '#b38cff', 1.2, 22);
  crowd(10, [2, 17, 22, 58], D1, ['NEW HIGH SCORE!!!', 'I\'ve spent all my tokens on the claw machine…', 'Bet you can\'t beat me at air hockey!', 'This game is RIGGED.', 'One more go. Just one more.'], { kid: true });
  deco('Gallery Floor', [-9, 0.015, 40], [17.6, 0.02, 39], '#efe7da', { mr: { pattern: 'planks' } });
  for (let j = 0; j < 7; j++) for (const x of [-17.7, -0.3]) deco('Photo Frame', [x, 2.6, 23 + j * 5.5], [0.06, 1.6, 2.2], pick(CLOTHES));
  person('Snap', [-9, D1, 30], { yaw: 0, script: photoS, prompt: '📸 Get your photo taken', color: '#ff9d2e', hat: 'crew' });
  crowd(6, [-16, -2, 22, 58], D1, ['Look, that\'s us at the waterfall!', 'Ugh, my eyes were closed in that one.', 'Photos cost 10 coins each?! Robbery!'], { wander: true });
  person('Grandpa Joe', [-14, D1, 52], { yaw: 90, script: joeS, prompt: 'Talk to Grandpa Joe', color: '#8ecae6', hair: '#ffffff', extra: 'glasses' });
  // Starlight Theatre
  deco('Theatre Carpet', [0, 0.012, 85], [35, 0.02, 49], '#5a1f3a', { mr: { pattern: 'fabric' } });
  for (let r = 0; r < 9; r++) for (const sx of [-1, 1]) B.box('Theatre Seats', [sx * 8, 0.45, 64 + r * 3.2], [12, 0.9, 1.0], '#b5172f', null, { mr: { pattern: 'fabric' } });
  B.box('Stage', [0, 0.6, 102], [30, 1.2, 14], '#3a2a1e', null, { mr: { pattern: 'planks' } });
  B.box('Stage Steps', [0, 0.3, 94.4], [4, 0.6, 1.2], '#3a2a1e');
  deco('Curtain', [-11, 3.6, 108.8], [12, 4.8, 0.3], '#b5172f', { mr: { pattern: 'fabric' } }); deco('Curtain', [11, 3.6, 108.8], [12, 4.8, 0.3], '#b5172f', { mr: { pattern: 'fabric' } });
  B.light('Spotlight', [0, 5, 100], 'point', '#ffe9a8', 1.5, 18);
  person('The Great Zippo', [0, 1.2, 101], { yaw: 180, script: zippoS, prompt: 'Talk to The Great Zippo', color: '#6c3ea8', hat: 'tophat' });
  const SHOW = ['When does the show start?!', 'I hope he saws someone in half!', 'Shh! The magician is coming out!', 'Last night he pulled a FISH out of a hat.', 'Can you see? I can\'t see.', 'Popcorn? In a theatre on a SHIP? Amazing.'];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) if (rnd() < 0.4) { const sx = c < 3 ? -1 : 1; person(pick(NAMES), [sx * (3 + (c % 3) * 4.2 + rnd()), 0.35, 64 + r * 3.2], { yaw: 180, lines: [pick(SHOW), pick(SHOW), pick(HINTS)] }); }

  /* ================= DECK 2: buffet · kids club · library/art · spa · cabins ================= */
  dividerX(-70, D2, '#ffe0b2'); dividerX(-40, D2, '#ffd6ff', [{ c: 0, w: 6, b: 0, h: 4 }]); dividerX(-20, D2, '#e3f3f7', [{ c: -9, w: 5, b: 0, h: 4 }, { c: 9, w: 5, b: 0, h: 4 }]); dividerX(20, D2, '#d8cbb5', [{ c: 0, w: 4, b: 0, h: 3.4 }]);
  // Windjammer Buffet
  deco('Buffet Floor', [0, D2 + 0.012, -90], [35, 0.02, 39], '#e0c9a6', { mr: { pattern: 'tiles' } });
  for (const z of [-106, -101]) { B.box('Food Counter', [0, D2 + 0.5, z], [22, 1.0, 1.6], '#c0c0c8', null, { mr: { style: 'shiny' } }); for (let k = 0; k < 14; k++) deco('Food', [-10 + k * 1.55, D2 + 1.12, z], [0.9, 0.22, 0.9], pick(['#ff9d2e', '#ffd23f', '#3ddc84', '#ff4f5a', '#a0662f', '#ffffff']), { shape: 'cylinder' }); }
  deco('Chocolate Fountain', [12, D2 + 1.4, -104], [0.8, 1.4, 0.8], '#5a2d14', { shape: 'cylinder' });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -12 + i * 8, z = -94 + j * 7; B.box('Buffet Table', [x, D2 + 0.4, z], [2.6, 0.8, 1.4], '#ffffff'); }
  person('Chef Marco', [0, D2, -108.4], { yaw: 0, script: marcoS, prompt: 'Talk to Chef Marco', color: '#ffffff', hat: 'chef' });
  crowd(16, [-14, 14, -98, -74], D2, ['Is that a CHOCOLATE FOUNTAIN?!', 'I\'ve had 4 plates. Going for 5.', 'Pizza AND sushi AND tacos? Best. Buffet. Ever.', 'Kids, one dessert each! …OK, two.', 'They have 9 kinds of ice cream here.', 'I saw a man with THREE pizzas earlier. Legend.']);
  B.light('Buffet Light', [0, D2 + 4.5, -90], 'point', '#fff2d6', 1.0, 24);
  // Kids Club (you start here)
  deco('Kids Club Floor', [0, D2 + 0.012, -55], [35, 0.02, 29], '#7ec8ff', { mr: { pattern: 'tiles' } });
  B.box('Ball Pit Wall', [-11, D2 + 0.4, -63], [6, 0.8, 0.3], '#ffd23f'); B.box('Ball Pit Wall', [-11, D2 + 0.4, -57], [6, 0.8, 0.3], '#ffd23f'); B.box('Ball Pit Wall', [-14, D2 + 0.4, -60], [0.3, 0.8, 6], '#ffd23f'); B.box('Ball Pit Wall', [-8, D2 + 0.4, -60], [0.3, 0.8, 6], '#ffd23f');
  for (let k = 0; k < 40; k++) deco('Ball', [-13.4 + (k % 8) * 0.7, D2 + 0.25 + Math.floor(k / 32) * 0.3, -62.4 + Math.floor((k % 32) / 8) * 1.4 + (k % 2) * 0.5], [0.4, 0.4, 0.4], pick(['#ff4f5a', '#5cc8ff', '#ffd23f', '#3ddc84']), { shape: 'sphere' });
  B.box('Play Slide', [12, D2 + 1, -60], [1.4, 2, 5], '#ff6fb5', null, { shape: 'ramp', rot: [0, 180, 0] });
  B.box('Craft Table', [3, D2 + 0.35, -48], [3, 0.7, 1.4], '#ffffff');
  for (let k = 0; k < 6; k++) deco('Toy Block', [8 + (k % 3) * 0.7, D2 + 0.25 + Math.floor(k / 3) * 0.5, -46], [0.5, 0.5, 0.5], pick(['#ff4f5a', '#5cc8ff', '#ffd23f']));
  deco('Beanbag', [-2, D2 + 0.3, -52], [1.4, 0.6, 1.4], '#ff9d2e', { shape: 'sphere' });
  deco('Kids Club Sign', [0, D2 + 4.6, -40.4], [7, 1, 0.1], '#ff6fb5', { mr: { style: 'glow' } });
  person('Coach Tina', [2.5, D2, -54], { yaw: 200, script: tinaS, prompt: 'Talk to Coach Tina', color: '#ff6fb5', hat: 'crew' });
  crowd(8, [-14, 14, -68, -42], D2, ['Wanna play tag? You\'re IT!', 'I\'m building the tallest tower EVER.', 'My mom said I can stay up till 10!', 'The ball pit ate my shoe.', 'Coach Tina is the BEST.', 'I made a pirate hat out of paper!'], { kid: true, wander: true, speed: 1.6 });
  B.light('Kids Light', [0, D2 + 4.5, -55], 'point', '#fff2d6', 1.0, 22);
  // Library + Art Gallery
  B.wall('Wall', 'z', -40, -20, 0, D2, 6, 0.3, '#d8cbb5', [{ c: -30, w: 3, b: 0, h: 3.2 }]);
  deco('Library Floor', [-9, D2 + 0.012, -30], [17.6, 0.02, 19.6], '#7a4a2e', { mr: { pattern: 'planks' } });
  for (let k = 0; k < 4; k++) B.box('Bookshelf', [-17.5, D2 + 1.3, -37 + k * 4.5], [0.6, 2.6, 3.6], '#5a3d26');
  for (let k = 0; k < 3; k++) B.box('Reading Chair', [-9, D2 + 0.4, -36 + k * 6], [1.2, 0.8, 1.2], '#8a2d3c', null, { mr: { pattern: 'fabric' } });
  crowd(5, [-16, -2, -38, -22], D2, ['Shh! This is a library.', 'I\'m reading about the Titanic. Probably a bad idea.', 'This book has a treasure map in it! …oh, it\'s a menu.'], { yaw: 90 });
  deco('Art Floor', [9, D2 + 0.012, -30], [17.6, 0.02, 19.6], '#f4f4f4');
  for (let k = 0; k < 4; k++) deco('Painting', [17.7, D2 + 2.6, -37 + k * 4.5], [0.06, 1.8, 2.6], pick(CLOTHES));
  for (let k = 0; k < 3; k++) B.box('Statue', [8, D2 + 1, -36 + k * 6], [0.8, 2, 0.8], '#e8e2d6', null, { shape: k === 1 ? 'sphere' : 'cylinder' });
  crowd(5, [3, 16, -38, -22], D2, ['Is it art if a dolphin painted it?', 'I could paint that. Probably.', 'This one is called "Blue Square #4". Very deep.'], { wander: true });
  // Spa + upper atrium
  deco('Spa Floor', [-12, D2 + 0.012, 14], [11.6, 0.02, 11.6], '#cfeee8', { mr: { pattern: 'tiles' } });
  for (let k = 0; k < 3; k++) B.box('Massage Table', [-15.5, D2 + 0.4, 10 + k * 3.5], [2, 0.8, 1], '#ffffff');
  for (let k = 0; k < 3; k++) person('Spa Guest', [-15.5, D2 + 0.25, 10 + k * 3.5], { lie: true, yaw: 90, lines: ['Ahhhh… so… relaxing…', 'Zzz… five more minutes…', 'Please don\'t talk to me, I\'m being pampered.'] });
  person('Spa Host', [-9, D2, 14], { color: '#2ec4b6', lines: ['Welcome to the Sea Breeze Spa. Shhh…', 'Cucumber water? It\'s free!', 'The massage room is fully booked, sorry!'] });
  crowd(8, [-8, 9, -18, 18], D2, ['These stairs go up to the POOL!', 'I\'m taking the elevator. My legs hurt.', 'Have you seen the art gallery? Fancy!', 'We\'re in cabin 2131! Nice view!'], { wander: true });
  // Cabin hallway (z 20..110): 2 rows of cabins, yours is 2124
  deco('Cabin Hall Carpet', [0, D2 + 0.012, 65], [4, 0.02, 90], '#1f3a8a', { mr: { pattern: 'fabric' } });
  const cab = 4.5, myIndex = 11;
  const doorsL = [], doorsR = [];
  for (let i = 0; i < 19; i++) { const zc = 22.5 + i * cab + cab / 2 - 0.25; doorsL.push({ c: zc, w: 1.3, b: 0, h: 2.4 }); doorsR.push({ c: zc, w: 1.3, b: 0, h: 2.4 }); }
  B.wall('Cabin Wall', 'z', 20, L, -2, D2, 6, 0.25, '#efe3cf', doorsL);
  B.wall('Cabin Wall', 'z', 20, L, 2, D2, 6, 0.25, '#efe3cf', doorsR);
  for (let i = 0; i < 19; i++) {
    const z0 = 22.5 + i * cab, zc = z0 + cab / 2 - 0.25;
    for (const sx of [-1, 1]) {
      B.wall('Cabin Divider', 'x', sx < 0 ? -HW : 2, sx < 0 ? -2 : HW, z0, D2, 6, 0.2, '#efe3cf');
      const num = 2100 + i * 2 + (sx > 0 ? 2 : 1);
      if (num === 2124) continue;
      B.obj('Cabin ' + num, [MR('cube', '#8a5a36', { pattern: 'planks' }), COL(), { type: 'Interactable', prompt: '🚪 Cabin ' + num + ' (not yours)', range: 2.4 }], { position: [sx * 2, D2 + 1.2, zc], scale: [0.12, 2.4, 1.3] });
      deco('Door Number', [sx * 1.9, D2 + 2.0, zc], [0.04, 0.2, 0.4], '#ffd23f', { mr: { style: 'glow' } });
    }
  }
  // your cabin (2124): right side, cabin 11
  const myZ = 22.5 + myIndex * cab, myC = myZ + cab / 2 - 0.25;
  B.obj('Cabin 2124 Door', [MR('cube', '#ffd23f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'sink', slide: 2.6, seconds: 0.7, locked: true, key: 'Cabin Key Card', consumeKey: false, lockedText: 'Cabin 2124. YOUR cabin! But it\'s locked… (Guest Services can make a new key card)', sound: 'unlock' }], { position: [2, D2 + 1.2, myC], scale: [0.12, 2.4, 1.3] });
  deco('Door Number', [1.9, D2 + 2.0, myC], [0.04, 0.2, 0.4], '#3ddc84', { mr: { style: 'glow' } });
  B.box('Bed', [12, D2 + 0.35, myC], [3, 0.7, 2.2], '#ffffff', null, { mr: { pattern: 'fabric' } });
  B.box('Suitcase', [6, D2 + 0.35, myZ + 0.6], [0.9, 0.7, 0.5], '#ff4f5a');
  B.obj('Note', [MR('cube', '#fff6e0'), COL(), { type: 'Interactable', prompt: '📝 Read the note', range: 2.6 }, scr(noteS)], { position: [11, D2 + 0.74, myC], scale: [0.4, 0.03, 0.3] });
  B.light('Cabin Lamp', [12, D2 + 2.5, myC], 'point', '#ffe3a1', 0.8, 8);
  crowd(7, [-1.4, 1.4, 24, 106], D2, ['Room service! Pardon me!', 'Which way is 2117? I always get lost.', 'Our cabin has a balcony! Fancy!', 'Have you seen my sunglasses? They\'re on my head? Oh.', 'Late night snacks: the best part of cruising.'], { wander: true, speed: 0.9 });
  B.light('Hall Light', [0, D2 + 4.5, 60], 'point', '#fff2d6', 0.9, 30);

  /* ================= DECK 3 (outside): golf · basketball · pool · ice cream · track · bridge ================= */
  deco('Deck 3 Boards', [0, D3 + 0.01, 0], [35.6, 0.02, 219], '#c9a77c', { mr: { pattern: 'planks' } });
  // mini golf
  deco('Golf Turf', [0, D3 + 0.02, -95], [34, 0.03, 28], '#3a9d4a', { mr: { pattern: 'grass' } });
  for (let k = 0; k < 9; k++) {
    const x = -13 + (k % 3) * 13, z = -105 + Math.floor(k / 3) * 9;
    deco('Golf Hole ' + (k + 1), [x, D3 + 0.04, z], [0.3, 0.02, 0.3], '#111111', { shape: 'cylinder' });
    deco('Flag Pole', [x, D3 + 0.8, z], [0.05, 1.6, 0.05], '#ffffff', { shape: 'cylinder' });
    deco('Flag', [x + 0.25, D3 + 1.45, z], [0.5, 0.3, 0.02], pick(['#ff4f5a', '#ffd23f', '#5cc8ff']));
    B.box('Golf Bumper', [x - 2.5, D3 + 0.15, z], [0.2, 0.3, 4], '#ffffff'); B.box('Golf Bumper', [x + 2.5, D3 + 0.15, z], [0.2, 0.3, 4], '#ffffff');
    if (k === 5) B.box('Windmill', [x, D3 + 1.5, z - 1.5], [1.4, 3, 1.4], '#ff4f5a');
  }
  H.spot('PhoneSpot', [13, D3 + 0.25, -86.5]);
  H.item('MayaPhone', 'cube', '#b38cff', [0, -80, 0], [0.32, 0.05, 0.6], 'phone found', 'Maya\'s phone, with purple sparkly case.');
  person('Dev', [-16, D3, -82], { yaw: 120, script: devS, prompt: 'Talk to Dev (mini golf)', color: '#3ddc84', hat: 'crew' });
  crowd(7, [-15, 15, -108, -84], D3, ['HOLE IN ONE!!! …no wait, it bounced out.', 'This windmill hole is IMPOSSIBLE.', 'I\'m winning! Don\'t tell my dad.', 'Who knew mini golf on a SHIP was a thing?'], { wander: true, speed: 0.8 });
  // basketball
  deco('Court', [0, D3 + 0.02, -68], [22, 0.03, 16], '#e07a3f', { mr: { pattern: 'planks' } });
  for (const sx of [-1, 1]) { glass('Court Fence', [sx * 11.2, D3 + 1.6, -68], [0.08, 3.2, 16]); }
  for (const sz of [-1, 1]) { const z = -68 + sz * 7.2; deco('Hoop Pole', [0, D3 + 1.7, z + sz * 0.6], [0.15, 3.4, 0.15], '#333333', { shape: 'cylinder' }); B.box('Backboard', [0, D3 + 3.3, z + sz * 0.3], [1.8, 1.1, 0.08], '#ffffff'); deco('Rim', [0, D3 + 3.0, z - sz * 0.05], [0.7, 0.05, 0.7], '#ff4f00', { shape: 'torus' }); B.obj('Hoop Zone', [COL({ isTrigger: true }), scr(hoopS)], { position: [0, D3 + 2.85, z - sz * 0.05], scale: [0.6, 0.3, 0.6] }); }
  B.obj('Basketball', [MR('sphere', '#e8691f'), COL({ shape: 'sphere' }), { type: 'Rigidbody', mass: 0.6, bounciness: 0.7, friction: 0.5 }, { type: 'Carryable', throwForce: 11, hold: 1.4 }], { position: [2, D3 + 0.4, -66], scale: [0.5, 0.5, 0.5] });
  crowd(4, [-9, 9, -74, -62], D3, ['Pass it! PASS IT!', 'I\'ve got mad skills, kid.', 'Wanna shoot some hoops? Grab the ball!'], { wander: true, speed: 1.6 });
  // pool zone
  B.box('Pool Edge', [0, D3 + 0.3, -42], [17, 0.6, 0.6], '#ffffff'); B.box('Pool Edge', [0, D3 + 0.3, -18], [17, 0.6, 0.6], '#ffffff');
  B.box('Pool Edge', [-8.2, D3 + 0.3, -30], [0.6, 0.6, 24], '#ffffff'); B.box('Pool Edge', [8.2, D3 + 0.3, -30], [0.6, 0.6, 24], '#ffffff');
  deco('Pool Water', [0, D3 + 0.45, -30], [15.8, 0.04, 23.4], '#38b6ff', { mr: { style: 'glow', opacity: 0.75 } });
  B.obj('Splash Zone', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'splash' } }], { position: [0, D3 + 0.8, -30], scale: [15.6, 1.4, 23] });
  for (const [x, z] of [[-13, -38], [13, -38]]) { B.box('Hot Tub', [x, D3 + 0.35, z], [3.4, 0.7, 3.4], '#ffffff', null, { shape: 'cylinder' }); deco('Hot Tub Water', [x, D3 + 0.72, z], [3, 0.04, 3], '#7fe0ff', { shape: 'cylinder', mr: { style: 'glow' } }); person('Hot Tub Guest', [x + 0.8, D3 - 0.3, z], { lines: ['Ahhh. This is the life.', 'Bubbles! So many bubbles!', 'I\'m never getting out.'] }); }
  for (let k = 0; k < 7; k++) for (const sx of [-1, 1]) { const x = sx * 12.5, z = -30 + k * 3.6 - 2; B.box('Lounger', [x, D3 + 0.25, z], [2.2, 0.5, 0.9], '#ffffff'); }
  for (let k = 0; k < 7; k++) { const sx = k % 2 ? -1 : 1, z = -30 + k * 3.6 - 2; person('Sunbather', [sx * 12.5, D3 + 0.25, z], { lie: true, yaw: sx * 90, extra: 'glasses', lines: ['Zzz… perfect tan…', 'Could you move? You\'re blocking my sun.', 'I\'ve been lying here since breakfast.', 'Sunscreen? Never heard of it. OUCH.'] }); }
  crowd(10, [-6, 6, -40, -20], D3 - 0.6, ['Cannonball!!!', 'The water is SO warm!', 'Marco! …Polo!', 'Can\'t catch me!', 'Last one to the slide is a rotten egg!'], { kid: true, wander: true, speed: 1.4 });
  person('Lifeguard Sam', [-8.9, D3, -30], { yaw: 90, color: '#ff4f5a', hat: 'crew', lines: ['No running by the pool!', 'Walk, don\'t run!', 'The slide is over there. Wheee!', 'Splash someone and you\'re out of the pool! …OK, ONE splash.'] });
  // water slide tower
  B.box('Slide Tower', [-15, D3 + 3, -48], [3, 6, 3], '#2ec4b6');
  B.box('Slide Tower Stairs', [-15, D3 + 3, -55.5], [2.4, 6, 12], '#ffd23f', null, { shape: 'ramp' });
  deco('Slide Tube', [-11, D3 + 3.2, -44], [1.2, 1.2, 12], '#ff9d2e', { shape: 'cylinder', rot: [60, 45, 0] });
  B.obj('Slide Start', [MR('cube', '#ff6fb5', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🛝 Ride the slide!', range: 2.4 }, scr(slideS)], { position: [-14.2, D3 + 6.4, -46.7], scale: [1.2, 0.8, 0.4] });
  H.spot('SlideEnd', [-5, D3 + 1.2, -38]);
  // pool bar with the Captain
  B.box('Pool Bar', [15, D3 + 0.6, -6], [2, 1.2, 8], '#8a5a36', null, { mr: { pattern: 'planks' } });
  deco('Bar Roof', [15, D3 + 3.4, -6], [4, 0.2, 10], '#ffd23f');
  person('Bartender', [17, D3, -4], { yaw: -90, color: '#ffffff', extra: 'tie', lines: ['Lemonade? Smoothie? Coconut with a tiny umbrella?', 'The Captain only drinks pink lemonade. Fun fact!', 'Tips are appreciated! …it\'s a joke, you\'re 10.'] });
  person('Captain', [12.6, D3, -7], { yaw: 90, script: capS, prompt: 'Talk to Captain Ruiz', color: '#ffffff', hat: 'captain' });
  crowd(5, [9, 13, -12, 2], D3, ['This smoothie is AMAZING.', 'Is that really the Captain over there?!', 'Two more days at sea. I could live here.'], { yaw: -90 });
  // ice cream bar + funnel + sun deck
  B.obj('Ice Cream Bar', [MR('cube', '#ffb3d1', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🍦 Get a free ice cream', range: 2.8 }, scr(iceS)], { position: [-14, D3 + 0.6, 22], scale: [2, 1.2, 6] });
  deco('Ice Cream Roof', [-14, D3 + 3.4, 22], [4, 0.2, 8], '#ff6fb5');
  deco('Giant Cone', [-14, D3 + 4.8, 22], [1, 2.2, 1], '#e8b26a', { shape: 'cone', rot: [180, 0, 0] }); deco('Giant Scoop', [-14, D3 + 6.2, 22], [1.4, 1.4, 1.4], '#ffb3d1', { shape: 'sphere' });
  person('Ice Cream Server', [-16.5, D3, 22], { yaw: 90, color: '#ffb3d1', lines: ['Chocolate chip is today\'s special!', 'Free ice cream! Best job ever!', 'Brain freeze warning!'] });
  B.box('Funnel', [0, D3 + 6, 32], [7, 12, 7], '#c0392b', null, { shape: 'cylinder' });
  deco('Funnel Stripe', [0, D3 + 10, 32], [7.1, 1.2, 7.1], '#ffffff', { shape: 'cylinder' });
  deco('Funnel Top', [0, D3 + 12.2, 32], [7.2, 0.4, 7.2], '#111111', { shape: 'cylinder' });
  crowd(12, [-10, 16, 10, 46], D3, ['Look! DOLPHINS! …oh, it\'s a wave.', 'The sunset is beautiful from up here.', 'That funnel is taller than my house!', 'Is the ice cream really free? FREE?!', 'I saw a whale this morning! Swear!', 'Best. Vacation. EVER.'], { wander: true, extra: 'lei' });
  // running track + park
  deco('Track', [0, D3 + 0.03, 62], [30, 0.02, 30], '#c0392b');
  deco('Track Grass', [0, D3 + 0.04, 62], [24, 0.02, 24], '#3a9d4a', { mr: { pattern: 'grass' } });
  for (let k = 0; k < 6; k++) { const x = -8 + (k % 3) * 8, z = 55 + Math.floor(k / 3) * 12; B.box('Planter', [x, D3 + 0.5, z], [1.4, 1.0, 1.4], '#6b4a2e'); deco('Tree', [x, D3 + 2.4, z], [2.4, 2.8, 2.4], '#2f8f4f', { shape: 'sphere' }); }
  for (let k = 0; k < 6; k++) person('Jogger', [-13 + rnd() * 2, D3, 50 + k * 4], { wander: true, speed: 2.4, lines: ['*huff* *puff* Lap 12!', 'Can\'t stop! Burning off the buffet!', 'Morning jogs at sea are the BEST.'] });
  crowd(5, [-10, 10, 50, 74], D3, ['What a view!', 'Is that an island over there?', 'I could stay up here all day.'], { hat: 'sun' });
  // the bridge (front)
  deco('Bridge Floor', [0, D3 + 0.02, 96], [35, 0.03, 28], '#2b3a55');
  B.wall('Bridge Wall', 'x', -HW, HW, 82, D3, 4, 0.3, '#ffffff', [{ c: 0, w: 2.4, b: 0, h: 2.8 }, { c: -10, w: 6, b: 1.1, h: 2 }, { c: 10, w: 6, b: 1.1, h: 2 }]);
  glass('Bridge Window', [-10, D3 + 2.1, 82], [6, 2, 0.06]); glass('Bridge Window', [10, D3 + 2.1, 82], [6, 2, 0.06]);
  B.box('Bridge Roof', [0, D3 + 4.15, 96], [36, 0.3, 28.4], '#ffffff');
  B.obj('Bridge Door', [MR('cube', '#1f3a8a', { style: 'shiny' }), COL(), { type: 'Door', kind: 'sink', slide: 3, seconds: 0.8, locked: true, key: 'Captain\'s Pass', consumeKey: false, lockedText: '🔒 BRIDGE · CREW ONLY. (Only the Captain can let you in.)', sound: 'unlock' }], { position: [0, D3 + 1.4, 82], scale: [2.4, 2.8, 0.15] });
  person('Officer Brooks', [2.2, D3, 80.6], { yaw: 180, script: brooksS, prompt: 'Talk to Officer Brooks', color: '#1f3a8a', hat: 'crew', extra: 'glasses' });
  B.box('Ship Wheel Stand', [0, D3 + 0.6, 104], [1, 1.2, 0.6], '#5a3d26'); deco('Ship Wheel', [0, D3 + 1.5, 103.6], [1.4, 1.4, 0.15], '#8a5a36', { shape: 'torus' });
  for (let k = 0; k < 4; k++) { B.box('Control Panel', [-12 + k * 8, D3 + 0.6, 106], [5, 1.2, 1.2], '#2b2b30'); deco('Panel Lights', [-12 + k * 8, D3 + 1.22, 106], [4.4, 0.04, 1], pick(['#3ddc84', '#5cc8ff', '#ff4f5a']), { mr: { style: 'glow' } }); }
  glass('Bridge Front Window', [0, D3 + 2.6, 109.4], [34, 2.4, 0.06]);
  person('Mom', [-2, D3, 98], { yaw: 180, color: '#b38cff', hair: '#5a3825', lines: ['We\'ve been looking EVERYWHERE for you!'] });
  person('Dad', [0, D3, 99], { yaw: 180, color: '#ff9d2e', extra: 'glasses', hair: '#2b1b12', lines: ['There\'s our little sailor!'] });
  person('Maya', [2, D3, 98], { yaw: 180, color: '#5cc8ff', hat: 'headphones', hair: '#2b1b12', h: 0.8, lines: ['FINALLY! Do you have my phone?!'] });
  person('First Officer', [8, D3, 104], { yaw: 0, color: '#ffffff', hat: 'crew', lines: ['Steady as she goes!', 'All systems normal, Captain!'] });
  B.obj('Reunion Zone', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'reunion' } }], { position: [0, D3 + 1, 92], scale: [30, 3, 18] });
  B.light('Bridge Light', [0, D3 + 3.5, 96], 'point', '#e8f4ff', 1.0, 20);

  /* ---------- 10 hidden rubber ducks */
  [[-16.5, D1 + 0.2, -108], [16.8, D1 + 1.25, -44], [0, D1 + 1.55, -10], [-17, D1 + 0.2, 58], [13, D1 + 1.42, 106],
    [-13, D2 + 0.9, -60], [-17.3, D2 + 2.75, -28], [0.8, D2 + 0.2, 109.2], [-16, D3 + 6.2, -48], [8, D3 + 1.15, 67]]
    .forEach(q => H.item('Rubber Duck', 'sphere', '#ffd23f', q, [0.32, 0.3, 0.32], 'duck', 'A little yellow rubber duck. Somebody hides these all over the ship!'));

  /* ---------- HUD, rules, player */
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.ui('DeckText', '📍 Deck 2', 'top', { fontSize: 20 });
  B.ui('Ducks', '🦆 Ducks: 0 / 10', 'top-right', { fontSize: 18, offsetY: 62 });
  B.ui('Help', 'WASD walk · Shift run · Space jump · E talk / use · Elevators & stairs connect the decks', 'bottom-left', { fontSize: 15, color: '#d9e6ff' });
  H.rules(rules);
  H.player([0, D2 + 1.1, -52], 180, { walkSpeed: 4.4, runSpeed: 8, jumpHeight: 1.2 });
  p.game = THEME('#2ec4b6', '#0f2a3a');
  p.notes = 'People on board: ' + npcCount;
  return p;
}

TP.list.push({ id: 'cruise', name: 'Lost on the Coral Queen', tag: 'Adventure · Mystery', blurb: 'You fall asleep in the Kids Club of a GIANT cruise ship… and wake up with your family gone. Explore 3 huge decks (shops, theatre, arcade, buffet, cabins, pool, water slide, mini golf, basketball, the bridge), talk to 100+ passengers and crew, follow 8 clues and find them. Side quests, 10 hidden rubber ducks and badges. Every rule is a script.', build: cruiseShip });
})();
