/*!
 * Fizz Studio: starter projects, part 10.
 *  - Lost on the Coral Queen: you fell asleep in the Kids Club of a GIANT cruise ship and your family is gone.
 *    Escape the Kids Club, dodge the security guards, win mini-games and solve puzzles to find them.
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
# You fell asleep in the Kids Club… and your family is GONE.
# Kids aren't allowed to wander the ship alone, so dodge the SECURITY GUARDS
# (hide, or run!), win the mini-games and follow the clues to find your family.
# "step" is how far into the story you are.

global step = 0
global ducks = 0
global caught = 0
global teddyDone = no
global iceDone = no
global slideDone = no
global clawPrize = no
global busy = no
global pickedBox = 0
found = no

function objective()
    if step == 0
        Objective.text = "🎯 Escape the Kids Club! (the door code is hidden in the kids' drawings)"
    elif step == 1
        Objective.text = "🎯 The sign-out sheet says: BUFFET. Go to the back of this deck"
    elif step == 2
        Objective.text = "🎯 Catch Captain Whiskers the cat! (run into her)"
    elif step == 3
        Objective.text = "🎯 Go to the POOL DECK (Deck 3) and talk to Lifeguard Sam"
    elif step == 4
        Objective.text = "🏁 RACE! Beat Zoom to the finish flag on the running track!"
    elif step == 5
        Objective.text = "🎯 Go to the THEATRE (Deck 1, front of the ship)"
    elif step == 6
        Objective.text = "🎯 Guest Services (Deck 1 lobby). You'll need a PHOTO ID from the photographer"
    elif step == 7
        Objective.text = "🎯 Go to your cabin, 2124 (Deck 2, the cabin hallway)"
    elif step == 8
        Objective.text = "🎯 Find the CAPTAIN at the basketball court (Deck 3) and win her challenge"
    elif step == 9
        Objective.text = "🎯 Go to the BRIDGE (Deck 3, the very front)"
    else
        Objective.text = "🎉 Found them!"
    end
    Ducks.text = "🦆 Ducks: " + ducks + " / 10     👮 Caught: " + caught
end

when start
    objective()
    playMusic "mystery", 0.3
    showMessage "🚢 You wake up on a beanbag in the Kids Club of the CORAL QUEEN…", 3.5
    wait 3.5
    showMessage "…your family is GONE, Coach Tina is snoring, and the door is LOCKED.", 4
    wait 4
    showMessage "Look around! Press E on things. Kids' drawings might hide the door code…", 4
end

# every puzzle sets "step" and sends "story"
when message "story"
    objective()
    playSound "powerup"
end

# 👮 a guard caught you: back to the Kids Club!
lastCaught = -10
when message "caught"
    if time - lastCaught < 3 or found or busy
        return
    end
    lastCaught = time
    caught = caught + 1
    objective()
    fadeOut 0.4
    Player.goTo KidsClubSpot.position
    broadcast "guards reset"
    wait 0.5
    fadeIn 0.6
    playMusic "mystery", 0.3
    showMessage "👮 “No kids wandering around alone! Back to the Kids Club, young sailor!”", 3.5
end

when message "spotted"
    if not busy
        playMusic "chase", 0.35
        showMessage "👮 A GUARD SAW YOU! Run, or hide! (bins, plants, curtains, laundry carts…)", 2.5
    end
end
when message "guards calm"
    playMusic "mystery", 0.3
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

splashT = -10
when message "splash"
    if time - splashT > 6
        splashT = time
        playSound "splash"
        showMessage "💦 SPLASH!", 1.2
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
    if step < 9 or found
        return
    end
    found = yes
    step = 10
    objective()
    broadcast "guards off"
    playSound "win"
    playMusic "happy", 0.4
    burst "confetti"
    showMessage "👨‍👩‍👧 MOM, DAD and MAYA: “THERE YOU ARE!!!”", 3
    wait 3
    showMessage "📢 Captain: “Attention passengers: the missing kid has been FOUND!” *HOOOONK*", 3.5
    playSound "whoosh"
    wait 3.5
    badges = []
    if caught == 0
        badges.add("👻 Ghost (never caught)")
    end
    if ducks >= 10
        badges.add("🦆 Duck Hunter")
    end
    if teddyDone
        badges.add("🧸 Teddy Hero")
    end
    if iceDone
        badges.add("🍦 Ice Cream Delivery")
    end
    if slideDone
        badges.add("🛝 Slide Rider")
    end
    if clawPrize
        badges.add("🦈 Claw Master")
    end
    if time < 900
        badges.add("⚡ Speedy Sailor (under 15 min)")
    end
    if len(badges) == 0
        badges.add("none yet… explore more next time!")
    end
    win "Reunited after " + floor(time / 60) + " min! Caught " + caught + " time(s). Ducks: " + ducks + "/10. Badges: " + badges.join(", ")
end
`;

// 👮 every guard runs this: calm down during mini-games, go back to patrolling after
const GUARD = `# 👮 SECURITY GUARD: kids alone get sent back to the Kids Club.
# His AI Brain does the patrolling and chasing; this script just switches him on and off.
when message "guards relax"
    me.aiState "Relaxed"
end
when message "guards alert"
    me.aiState "Patrol"
end
when message "guards reset"
    me.goTo find(me.name + " Post").position
    me.aiState "Patrol"
end
when message "guards off"
    me.aiState "Relaxed"
end
`;

const TINA = `# 😴 COACH TINA fell asleep. She mumbles hints.
when interact
    if step == 0
        say "Zzz… door code… colours of the rainbow… RED, then GREEN, then BLUE… zzz…" for 4 seconds
    else
        say pick(["Zzz… five more minutes…", "Zzz… no running by the pool… zzz…", "*SNORE*"]) for 2.5 seconds
    end
end
`;
const KIDSDOOR = `# 🔐 The Kids Club doors open when the keypad gets the right code (red, green, blue drawings).
when message "kids code"
    if step == 0
        open KidsClubDoorA
        open KidsClubDoorB
        step = 1
        broadcast "story"
        showMessage "🔓 You're out! The SIGN-OUT SHEET by the door says your family went to the BUFFET. Watch out for SECURITY GUARDS!", 5
    end
end
`;
const CHEF = `# 👨‍🍳 CHEF MARCO and his runaway cat.
when interact
    if step == 1
        say "Your dad? Big flowery shirt? I'll tell you where he went… but first, HELP!" for 3.5 seconds
        say "Captain Whiskers, the ship's cat, stole my BEST fish! Catch her! (Just run into her)" for 3.5 seconds
        step = 2
        broadcast "story"
        broadcast "guards relax"
        busy = yes
        Whiskers.aiState "Flee"
    elif step == 2
        say "Go go go! She's fast!" for 2 seconds
    elif step == 3
        say "Your dad took three pizzas up to the POOL DECK. Deck 3! The stairs are in the big lobby." for 3.5 seconds
    else
        say pick(["Mamma mia, what a day!", "Try the pizza, best on the ocean!", "That cat… one day I'll catch her myself."]) for 2.5 seconds
    end
end

when message "cat caught"
    if step == 2
        Whiskers.aiState "Sit"
        busy = no
        broadcast "guards alert"
        burst "confetti"
        step = 3
        broadcast "story"
        showMessage "🐱 GOT HER! Chef Marco: “Grazie! Your dad took three pizzas up to the POOL DECK (Deck 3)!”", 5
    end
end
`;
const RACE = `# 🏁 LIFEGUARD SAM runs the big race against ZOOM. Win it to get Maya's phone back.
raceOn = no

when interact
    if step == 3
        say "Your sister Maya bet her PHONE that she could beat Zoom in a race… and lost!" for 3.5 seconds
        say "Beat Zoom to the finish flag on the running track and I'll give it back. Ready?" for 3.5 seconds
        startRace()
    elif step == 4 and not raceOn
        startRace()
    elif step < 3
        say pick(["No running by the pool!", "Walk, don't run!", "Splash someone and you're out! …OK, ONE splash."]) for 2.5 seconds
    else
        say "Nice race, champ!" for 2 seconds
    end
end

function startRace()
    step = 4
    busy = yes
    broadcast "story"
    broadcast "guards relax"
    Player.goTo RaceStartYou.position
    Zoom.goTo RaceStartZoom.position
    Zoom.aiState "Wait"
    showMessage "🏁 3…", 1
    wait 1
    showMessage "🏁 2…", 1
    wait 1
    showMessage "🏁 1…", 1
    wait 1
    showMessage "🏁 GO!!! (hold SHIFT to sprint)", 1.5
    playSound "beep"
    Zoom.aiState "Race"
    raceOn = yes
end

when message "race finish"
    if raceOn
        raceOn = no
        busy = no
        Zoom.aiState "Wait"
        broadcast "guards alert"
        burst "confetti"
        playSound "win"
        give "Maya's Phone"
        step = 5
        broadcast "story"
        showMessage "🏆 YOU WON! Maya's phone has a message: “MOM: Meet at the THEATRE, magic show!”", 5
    end
end

when message "zoom finished"
    if raceOn
        raceOn = no
        busy = no
        broadcast "guards alert"
        showMessage "😩 Zoom wins! Go back to Lifeguard Sam at the pool to try again.", 3.5
        wait 2
        Zoom.goTo RaceStartZoom.position
    end
end
`;
const ZIPPO = `# 🎩 THE GREAT ZIPPO's shell game: watch the GOLD box, then pick the one hiding the coin!
coinBox = 1
picking = no
shuffling = no

when interact
    if step == 5 and not shuffling
        if not picking
            say "Your family? Win my trick and I'll tell you where they went!" for 3 seconds
        end
        play()
    elif step < 5
        say pick(["Is THIS your card?", "Abracadabra!", "The show starts at 7!"]) for 2.5 seconds
        burst "sparkle"
    elif step > 5
        say "They went to Guest Services, in the big lobby! Bring a photo ID!" for 3 seconds
    end
end

function swapBoxes(a, b)
    A = find("Box" + a)
    Bx = find("Box" + b)
    pa = A.position
    pb = Bx.position
    A.glideTo pa + (0, 0.9, 0), 0.12
    A.glideTo pb + (0, 0.9, 0), 0.22
    Bx.glideTo pa, 0.22
    A.glideTo pb, 0.12
end

function play()
    shuffling = yes
    picking = no
    coinBox = pick([1, 2, 3])
    showMessage "🪙 Watch the GOLD box: the coin is under it!", 2
    find("Box" + coinBox).color = "#ffd23f"
    wait 1.8
    find("Box" + coinBox).color = "#c0392b"
    for i in range(1, 7)
        a = pick([1, 2, 3])
        b = pick([1, 2, 3])
        if a != b
            swapBoxes(a, b)
        end
    end
    shuffling = no
    picking = yes
    showMessage "🎩 Which box has the coin? Press E on it!", 3
end

when message "pick box"
    if not picking
        return
    end
    picking = no
    if pickedBox == coinBox
        burst "sparkle"
        playSound "win"
        say "INCREDIBLE! Fine, fine: your family ran to GUEST SERVICES. Bring a photo ID!" for 3.5 seconds
        step = 6
        broadcast "story"
    else
        find("Box" + coinBox).color = "#ffd23f"
        say "Ha! Wrong box! Talk to me to try again." for 2.5 seconds
        find("Box" + coinBox).color = "#c0392b"
    end
end
`;
const BOX = `# 🎁 One of Zippo's boxes. "n" is which box this is.
n = 1
when interact
    pickedBox = n
    broadcast "pick box"
end
`;
const PHOTO = `# 📸 SNAP the ship photographer. He can make you a PHOTO ID.
when interact
    playSound "blip"
    burst "sparkle"
    if step >= 6 and not has("Photo ID")
        say "A photo ID? Coming right up! Say CHEESE! *FLASH*" for 3 seconds
        give "Photo ID"
        showMessage "🪪 You got a PHOTO ID! Show it at Guest Services.", 3
    else
        say pick(["Say CHEESE! *FLASH* Beautiful!", "Big smile! *FLASH* That's a keeper!"]) for 2.5 seconds
    end
end
`;
const ADEYEMI = `# 🛎 MS. ADEYEMI at Guest Services.
when interact
    if step == 6
        if not has("Photo ID")
            say "Your family was here! But I can't give out cabin keys without a PHOTO ID, sweetie." for 3.5 seconds
            say "Snap the photographer can make you one. He's in the photo gallery, next to the arcade." for 3.5 seconds
            return
        end
        say "Photo ID… yes, that's you! Your family is in cabin 2124. Here's a key card." for 3.5 seconds
        give "Cabin Key Card"
        step = 7
        broadcast "story"
        showMessage "🔑 Cabin Key Card! Cabin 2124 is on Deck 2, in the long hallway at the front.", 4
    else
        say pick(["Welcome aboard the Coral Queen!", "Lost something? We'll find it!", "Dinner is at 8 in the Grand Dining Room."]) for 3 seconds
    end
end
`;
const NOTE = `# 📝 A note on the bed in cabin 2124.
when interact
    if step == 7
        step = 8
        broadcast "story"
    end
    showMessage "📝 “We've gone to the BRIDGE to ask for an announcement! STAY HERE!!! – Mom”  The bridge is crew-only… the CAPTAIN could let you in. She's at the basketball court (Deck 3)!", 6
end
`;
const CAPTAIN = `# 👩‍✈️ CAPTAIN RUIZ challenges you: score 3 hoops in 45 seconds to win her pass.
hoops = 0
left = 0
on = no

when interact
    if step == 8 and not on
        say "You're the missing kid?! Ha! Beat my challenge and you get my Captain's Pass." for 3.5 seconds
        say "3 hoops in 45 seconds! Pick up the ball (E), aim, and click to throw!" for 3 seconds
        hoops = 0
        left = 45
        on = yes
        busy = yes
        broadcast "guards relax"
        Basketball.goTo BallSpot.position
        showMessage "🏀 GO! 3 hoops in 45 seconds!", 2
    elif step < 8
        say pick(["Ahoy! Fancy a game?", "Even captains need a break.", "We'll be in port tomorrow!"]) for 2.5 seconds
    elif step > 8
        say "The bridge is at the very FRONT of this deck. Go!" for 2.5 seconds
    end
end

every 1 seconds
    if on
        left = left - 1
        Objective.text = "🏀 Hoops: " + hoops + " / 3   ⏱ " + left
        if left <= 0
            on = no
            busy = no
            broadcast "guards alert"
            broadcast "story"
            showMessage "⏱ Time's up! Talk to the Captain to try again.", 3
        end
    end
    # bring the ball back if it rolls away
    if Basketball.distanceTo(BallSpot.position) > 16 or Basketball.y < 10
        Basketball.goTo BallSpot.position
    end
end

when message "hoop"
    if on
        hoops = hoops + 1
        playSound "coin"
        burst "confetti"
        if hoops >= 3
            on = no
            busy = no
            broadcast "guards alert"
            give "Captain's Pass"
            step = 9
            broadcast "story"
            showMessage "🏆 3 HOOPS! The Captain hands you her CAPTAIN'S PASS. Go to the BRIDGE (front of Deck 3)!", 5
        else
            showMessage "🏀 SWISH! " + hoops + " / 3", 1.5
        end
        wait 0.6
        Basketball.goTo BallSpot.position
    else
        showMessage "🏀 SWISH!", 1.5
    end
end
`;
const HOOP = `# 🏀 Trigger zone inside a rim.
when touch "Basketball"
    broadcast "hoop"
end
`;
const BROOKS = `# 👮 OFFICER BROOKS guards the bridge door (he never chases anyone).
when interact
    if has("Captain's Pass")
        say "The Captain's own pass?! Go right in. Someone's waiting for you…" for 3 seconds
    else
        say pick(["Sorry, kid. The bridge is CREW ONLY.", "Only the Captain can let you in here."]) for 2.5 seconds
    end
end
`;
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
        say "*sniff* I lost Mr. Buttons… I was playing in the ARCADE…" for 3 seconds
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
        say "Could you bring an old man an ice cream? The ice cream bar is on the top deck." for 3.5 seconds
    end
end
`;
const ICECREAM = `# 🍦 Free ice cream!
when interact
    if has("Ice Cream Cone")
        showMessage "You already have one! (Someone might want it…)", 2.5
        return
    end
    give "Ice Cream Cone"
    playSound "pop"
    showMessage "🍦 One chocolate chip ice cream cone!", 2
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
    showMessage "🗺 DECK 3 (top): Bridge at the FRONT · Running track · Ice cream · Pool & slide · Basketball · Mini golf at the BACK", 5
    wait 5
    showMessage "🗺 DECK 2: Cabins at the FRONT · Spa · Library & Art · Kids Club · Buffet at the BACK", 4
    wait 4
    showMessage "🗺 DECK 1: Theatre at the FRONT · Arcade & Photos · Lobby & Guest Services · Shops · Dining room at the BACK", 4
end
`;

/* ================================================================ the ship */
function cruiseShip() {
  const p = project('Lost on the Coral Queen');
  const s = scene(p, 'The Coral Queen', { sky: 'sunset', fog: false, ambient: 0.8, gravity: -18, music: 'mystery' });
  const H = kit(p, s), B = H.B, S = H.S;
  const rules = S('Story', RULES), guardS = S('Security guard', GUARD);
  const tinaS = S('Coach Tina', TINA), kdoorS = S('Kids Club doors', KIDSDOOR), chefS = S('Chef Marco + cat', CHEF), raceS = S('Lifeguard Sam (race)', RACE), zippoS = S('The Great Zippo (shell game)', ZIPPO), boxS = S('Shell game box', BOX), photoS = S('Photographer', PHOTO), adeS = S('Ms. Adeyemi', ADEYEMI), noteS = S('Note on the bed', NOTE), capS = S('Captain Ruiz (basketball)', CAPTAIN), hoopS = S('Hoop', HOOP), brooksS = S('Officer Brooks', BROOKS);
  const leoS = S('Leo', LEO), joeS = S('Grandpa Joe', GRANDPA), iceS = S('Ice cream bar', ICECREAM), slideS = S('Water slide', SLIDE), clawS = S('Claw machine', CLAW), liftS = S('Elevator', LIFT), dirS = S('Ship map', DIRECTORY);
  const deco = (name, pos, size, color, x) => B.box(name, pos, size, color, null, Object.assign({ noCol: true }, x || {}));
  const glass = (name, pos, size) => B.box(name, pos, size, '#bfe6ff', null, { mr: { opacity: 0.28, style: 'shiny' } });
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];
  const D1 = 0, D2 = 6, D3 = 12, HW = 18, L = 110;
  const slim = o => { const c = o.components.find(c => c.type === 'Collider'); if (c && c.size) c.size = [0.5, c.size[1], 0.5]; return o; };

  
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

  
  /* ---------- people (real characters) */
  const KINDS = ['office', 'villager', 'teacher', 'principal'], KIDS = ['kid', 'girl'];
  const CLOTHES = ['#ff4f5a', '#5cc8ff', '#ffd23f', '#3ddc84', '#ff9d2e', '#b38cff', '#ff6fb5', '#2ec4b6', '#ffffff', '#e76f51', '#8ecae6', '#f4a261'];
  const NAMES = ['Sandra', 'Raj', 'Mei', 'Carlos', 'Fatima', 'Olu', 'Hannah', 'Kenji', 'Priya', 'Tom', 'Aisha', 'Lars', 'Rosa', 'Diego', 'Yuki', 'Ben', 'Amara', 'Ivan', 'Nora', 'Sam', 'Leila', 'Ana', 'Felix', 'Zara', 'Omar', 'Greta', 'Hugo', 'Isla', 'Jamal', 'Kofi', 'Lucia', 'Mateo', 'Nina', 'Oscar', 'Pia', 'Ravi', 'Sofia', 'Theo'];
  const HINTS = ['Guest Services? That\'s the big lobby in the middle of Deck 1.', 'The pool is up on Deck 3. Best place on the ship!', 'Careful, the security guards send kids back to the Kids Club!', 'Lost? The ship maps by the elevators help a LOT.', 'The theatre is at the very FRONT of Deck 1.', 'The buffet is at the very BACK of Deck 2. Yum!', 'The big stairs in the lobby go all the way up!', 'I keep finding rubber ducks EVERYWHERE on this ship. Weird.', 'The cabins are in the long hallway at the front of Deck 2.', 'If a guard spots you, hide in a towel bin or behind a big plant!'];
  let people = 0;
  const person = (name, pos, o) => {
    o = o || {}; people++;
    const kid = !!o.kid, id = o.id || (kid ? pick(KIDS) : pick(KINDS));
    const r = H.actor(id, name, o.color || pick(CLOTHES), [pos[0], pos[1] + (o.lie ? 0.3 : (kid ? 0.68 : 0.9)) + (o.sink || 0), pos[2]], o.yaw === undefined ? rnd() * 360 : o.yaw, kid ? { scale: 0.75 } : null);
    if (o.lie) r.transform.rotation = [-90, o.yaw || 0, 0];
    if (o.script) r.components.push({ type: 'Interactable', prompt: o.prompt || ('Talk to ' + name), range: 3 }, scr(o.script));
    else r.components.push({ type: 'Talker', mode: 'lines', lines: (o.lines || ['Hi!']).join('\n'), order: 'random', face: !o.lie, prompt: 'Talk', voice: true });
    if (o.wander) r.components.push({ type: 'AIBrain', start: 'Wander', smart: false, turnSpeed: 5, sight: 0, fov: 10, hearing: 0, eyeHeight: 0, states: [{ name: 'Wander', action: 'wander', target: '', speed: o.speed || 1.1, anim: 'auto', text: '', rules: [] }] });
    r.tag = o.tag || 'Person';
    return r;
  };
  const crowd = (n, area, y, lines, o) => { for (let i = 0; i < n; i++) person(pick(NAMES), [area[0] + rnd() * (area[1] - area[0]), y, area[2] + rnd() * (area[3] - area[2])], Object.assign({ lines: [pick(lines), pick(lines), pick(lines), pick(HINTS)] }, o || {})); };
  // hiding spots (guards can't see you inside)
  const hide = (name, pos, size, color, prompt, shape) => B.obj(name, [MR(shape || 'cube', color, { style: 'toon' }), COL(), { type: 'HidingSpot', style: 'closet', view: [0, 0.3, 0], exit: [0, 0, size[2] / 2 + 0.9], prompt: prompt || 'Hide', heartbeat: true }], { position: pos, scale: size });

  /* ---------- 👮 security guards: one per deck, with "Many floors" so they find their way upstairs too */
  const guard = (name, pos, route) => {
    const g = B.char('office', { as: 'monster', name, color: '#1f3a8a' }, pos, 0);
    slim(g); g.tag = 'Guard';
    Object.assign(g.components.find(c => c.type === 'AIBrain'), { start: 'Patrol', smart: true, unstick: true, floors: true, turnSpeed: 8, sight: 11, fov: 100, hearing: 5, eyeHeight: 0.6, states: [
      { name: 'Patrol', action: 'patrol', target: route, speed: 1.9, anim: 'auto', text: '', rules: [{ when: 'sees', value: 0, then: 'broadcast', to: 'spotted' }, { when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'hears', value: 0, then: 'goto', to: 'Search' }] },
      { name: 'Chase', action: 'chase', target: 'Player', speed: 4.9, anim: 'auto', text: 'HEY! Kids can\'t wander around alone!', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'caught' }, { when: 'hidden', value: 0, then: 'goto', to: 'Search' }, { when: 'lost', value: 4, then: 'goto', to: 'Search' }] },
      { name: 'Search', action: 'investigate', target: '', speed: 2.4, anim: 'auto', text: 'Hmm… where did that kid go?', rules: [{ when: 'sees', value: 0, then: 'goto', to: 'Chase' }, { when: 'timer', value: 7, then: 'broadcast', to: 'guards calm' }, { when: 'timer', value: 7, then: 'goto', to: 'Patrol' }] },
      { name: 'Relaxed', action: 'patrol', target: route, speed: 1.6, anim: 'auto', text: '', rules: [] }
    ] });
    g.components.push(scr(guardS));
    H.spot(name + ' Post', pos);
    return g;
  };
  const path = (name, pts) => B.obj(name, [{ type: 'Path', points: pts, smooth: false, closed: true, show: false }]);
  path('Deck1Route', [[0, D1 + 1, -64], [0, D1 + 1, -24], [5, D1 + 1, -15], [5, D1 + 1, 14], [-7, D1 + 1, 14], [-7, D1 + 1, -15], [0, D1 + 1, -24]]);
  path('Deck2Route', [[-4, D2 + 1, -16], [6, D2 + 1, -14], [6, D2 + 1, 14], [0, D2 + 1, 18], [0, D2 + 1, 60], [0, D2 + 1, 100], [0, D2 + 1, 60], [0, D2 + 1, 18], [-5, D2 + 1, 6]]);
  path('Deck3Route', [[11, D3 + 1, -46], [11, D3 + 1, 8], [0, D3 + 1, 14], [-7, D3 + 1, 40], [6, D3 + 1, 74], [10, D3 + 1, 40], [11, D3 + 1, 8]]);
  guard('Guard Gus', [0, D1 + 1.2, -60], 'Deck1Route');
  guard('Guard Gail', [0, D2 + 1.2, 30], 'Deck2Route');
  guard('Guard Gordo', [11, D3 + 1.2, -30], 'Deck3Route');

  /* ================= DECK 1: dining · shops · lobby · arcade/gallery · theatre ================= */
  const dividerX = (z, y0, color, gaps) => B.wall('Wall', 'x', -HW, HW, z, y0, 6, 0.3, color, gaps || [{ c: 0, w: 8, b: 0, h: 4 }]);
  const neon = (name, pos, size, color) => { deco(name, pos, size, color, { mr: { style: 'glow' } }); };
  dividerX(-70, D1, '#e9dcc4'); dividerX(-20, D1, '#e9dcc4', [{ c: 0, w: 12, b: 0, h: 4.5 }]); dividerX(20, D1, '#e9dcc4', [{ c: -9, w: 6, b: 0, h: 4 }, { c: 9, w: 6, b: 0, h: 4 }]); dividerX(60, D1, '#4a2b3a', [{ c: 0, w: 8, b: 0, h: 4 }]);
  // Grand Dining Room
  deco('Dining Carpet', [0, 0.01, -90], [35, 0.02, 39], '#7a2335', { mr: { pattern: 'fabric' } });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -12 + i * 8, z = -104 + j * 9; B.box('Dining Table', [x, 0.4, z], [2, 0.8, 2], '#ffffff', null, { shape: 'cylinder' }); for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) deco('Chair', [x + dx, 0.45, z + dz], [0.5, 0.9, 0.5], '#b8860b'); deco('Candle', [x, 0.95, z], [0.1, 0.25, 0.1], '#ffd23f', { shape: 'cylinder', mr: { style: 'glow' } }); }
  for (const z of [-100, -82]) deco('Chandelier', [0, 5.2, z], [1.8, 0.9, 1.8], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } });
  B.light('Dining Light', [0, 4.5, -90], 'point', '#ffd9a0', 1.0, 22);
  neon('Dining Sign', [0, 4.6, -70.3], [8, 0.8, 0.1], '#ffd23f');
  const DINE = ['This lobster is HUGE.', 'Have you tried the chocolate cake?', 'Third dessert. Don\'t judge me.', 'Waiter! More breadsticks!', 'We\'re celebrating our anniversary! 30 years!'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (rnd() < 0.55) person(pick(NAMES), [-12 + i * 8 + 1.5, -0.35, -104 + j * 9], { yaw: -90, lines: [pick(DINE), pick(DINE), pick(HINTS)] });
  person('Waiter', [-4, D1, -84], { wander: true, speed: 1.3, color: '#111111', lines: ['More water, madam?', 'Tonight\'s special: lobster!', 'Excuse me, coming through with soup!'] });
  // Royal Promenade (shops)
  deco('Promenade Floor', [0, 0.01, -45], [16, 0.02, 49], '#d9c9a8', { mr: { pattern: 'tiles' } });
  B.wall('Shop Front', 'z', -70, -20, -8, D1, 6, 0.25, '#ffe8c2', [{ c: -61, w: 5, b: 0, h: 3.4 }, { c: -44.5, w: 5, b: 0, h: 3.4 }, { c: -28, w: 5, b: 0, h: 3.4 }]);
  B.wall('Shop Front', 'z', -70, -20, 8, D1, 6, 0.25, '#ffe8c2', [{ c: -61, w: 5, b: 0, h: 3.4 }, { c: -44.5, w: 5, b: 0, h: 3.4 }, { c: -28, w: 5, b: 0, h: 3.4 }]);
  for (const sx of [-1, 1]) for (const z of [-53, -36]) B.wall('Shop Wall', 'x', sx < 0 ? -HW : 8, sx < 0 ? -8 : HW, z, D1, 6, 0.25, '#ffe8c2');
  const shops = [[-1, -61, 'Candy Shop', '#ff6fb5', ['Rainbow lollipops! Bigger than your HEAD!', 'Gummy sharks: buy one get one!']], [-1, -44.5, 'Souvenir Shop', '#5cc8ff', ['Coral Queen T-shirts! Only 20 coins!', 'Snow globes with a tiny ship inside!']], [-1, -28, 'Surf Shop', '#2ec4b6', ['Sunscreen! You\'ll need it on Deck 3.', 'Flip-flops in every color!']], [1, -61, 'Pizza Corner', '#ff9d2e', ['Slice of pepperoni? Fresh from the oven!', 'The BUFFET upstairs has even MORE pizza.']], [1, -44.5, 'Pharmacy', '#3ddc84', ['Seasick? Try a ginger candy.', 'Feeling OK, kiddo?']], [1, -28, 'Jewelry Shop', '#ffd23f', ['Diamonds! Pearls! Don\'t touch the glass, please.', 'Sparkle sparkle!']]];
  for (const [sx, z, name, color, lines] of shops) {
    const x = sx * 13;
    deco(name + ' Floor', [x, 0.015, z], [9.5, 0.02, 15], color, { mr: { pattern: 'tiles' } });
    neon(name + ' Sign', [sx * 8.15, 4.3, z], [0.1, 0.8, 4.5], color);
    deco(name + ' Awning', [sx * 7.4, 3.7, z], [1.4, 0.1, 5.4], color, { mr: { pattern: 'stripes' }, rot: [0, 0, sx * -15] });
    B.box('Counter', [x + sx * 3, 0.55, z], [1, 1.1, 5], '#8a5a36');
    for (let k = 0; k < 3; k++) B.box('Shelf', [sx * 17.4, 1.2, z - 5 + k * 5], [0.6, 2.4, 3.6], '#c8b79c');
    for (let k = 0; k < 8; k++) deco('Goods', [sx * 17.0, 0.6 + (k % 3) * 0.7, z - 6 + k * 1.6], [0.3, 0.3, 0.3], pick(CLOTHES), { shape: k % 2 ? 'sphere' : 'cube' });
    person('Shopkeeper', [x + sx * 4.2, D1, z], { yaw: sx < 0 ? 90 : -90, lines: lines.concat([pick(HINTS)]), id: 'office' });
  }
  for (let z = -66; z <= -24; z += 10) { B.box('Bench', [-5.5, 0.25, z], [0.8, 0.5, 2.4], '#8a5a36'); hide('Big Plant', [5.5, 0.9, z], [1.4, 1.8, 1.4], '#2f8f4f', 'Hide behind the big plant', 'sphere'); deco('Planter', [5.5, 0.3, z], [1.2, 0.6, 1.2], '#6b4a2e'); deco('Lamp Post', [-6.8, 2, z + 5], [0.15, 4, 0.15], '#333333', { shape: 'cylinder' }); deco('Lamp', [-6.8, 4.1, z + 5], [0.5, 0.5, 0.5], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } }); }
  B.light('Promenade Light', [0, 5, -45], 'point', '#fff2d6', 0.9, 28);
  crowd(8, [-6, 6, -68, -22], D1, ['What a beautiful ship!', 'I\'ve walked 10,000 steps and I haven\'t left the ship.', 'Ice cream first, dinner later. That\'s the rule.', 'This ship is like a whole city on the ocean!', 'Do you know when the magic show starts?'], { wander: true });
  person('Leo', [3, D1, -40], { kid: true, color: '#9be564', script: leoS, prompt: 'Talk to Leo (he looks sad)', yaw: 200, tag: 'Kid' });
  // Atrium Lobby + Guest Services
  deco('Lobby Floor', [0, 0.012, 0], [35, 0.02, 39], '#f0e6d2', { mr: { pattern: 'tiles' } });
  B.box('Guest Services Desk', [-13, 0.6, 0], [1.2, 1.2, 10], '#1f3a8a', null, { mr: { style: 'shiny' } });
  neon('Guest Services Sign', [-17.7, 3.6, 0], [0.1, 0.9, 6], '#ffd23f');
  person('Ms. Adeyemi', [-15.5, D1, -1.5], { yaw: 90, script: adeS, color: '#1f3a8a', id: 'teacher' });
  person('Desk Clerk', [-15.5, D1, 2.5], { yaw: 90, color: '#1f3a8a', id: 'office', lines: ['Welcome aboard! Ms. Adeyemi can help with lost families.', 'Have a wonderful cruise!'] });
  B.box('Fountain', [0, 0.4, -10], [5, 0.8, 5], '#e8e2d6', null, { shape: 'cylinder' });
  deco('Fountain Water', [0, 0.82, -10], [4.4, 0.04, 4.4], '#7fd3ff', { shape: 'cylinder', mr: { style: 'glow' } });
  deco('Fountain Spray', [0, 1.6, -10], [0.6, 1.6, 0.6], '#bfe6ff', { shape: 'cylinder', mr: { opacity: 0.5 } });
  B.box('Grand Piano', [-4, 0.5, 12], [2.2, 1.0, 1.6], '#111111', null, { mr: { style: 'shiny' } });
  person('Pianist', [-4, D1, 13.6], { yaw: 180, color: '#111111', id: 'office', lines: ['♪ La la laaa ♪ Any requests?', 'I only know 3 songs. This is all of them at once.'] });
  for (const [x, z] of [[-8, -16], [8, -16], [-8, 16], [8, 16]]) { hide('Lobby Palm Pot', [x, 0.5, z], [1.3, 1.0, 1.3], '#c8b79c', 'Hide behind the palm', 'cylinder'); deco('Palm Trunk', [x, 2, z], [0.3, 2.4, 0.3], '#8a5a36', { shape: 'cylinder' }); deco('Palm Leaves', [x, 3.4, z], [2.6, 0.8, 2.6], '#2f8f4f', { shape: 'sphere' }); }
  deco('Atrium Chandelier', [0, 5.1, 0], [3, 1.2, 3], '#fff2c4', { shape: 'sphere', mr: { style: 'glow' } });
  B.light('Lobby Light', [0, 4.5, 0], 'point', '#fff2d6', 1.0, 26);
  crowd(5, [-9, 8, -18, 18], D1, ['This lobby is fancier than my house!', 'The fountain is so pretty!', 'We\'re going snorkeling tomorrow!'], { wander: true });
  // Arcade (x 0..18) and Photo Gallery (x -18..0), z 20..60
  B.wall('Wall', 'z', 20, 60, 0, D1, 6, 0.3, '#2b2440', [{ c: 40, w: 4, b: 0, h: 3.4 }]);
  deco('Arcade Floor', [9, 0.015, 40], [17.6, 0.02, 39], '#2b2440', { mr: { pattern: 'stripes' } });
  neon('Arcade Sign', [9, 4.6, 20.3], [7, 0.9, 0.1], '#b38cff');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const x = 4 + i * 5, z = 25 + j * 5.5; B.box('Arcade Game', [x, 1.0, z], [1.2, 2.0, 1.0], pick(['#ff4f5a', '#5cc8ff', '#ffd23f', '#b38cff']), null, { mr: { style: 'shiny' } }); deco('Arcade Screen', [x, 1.35, z + 0.51], [0.9, 0.6, 0.02], pick(['#3ddc84', '#ff6fb5', '#5cc8ff']), { mr: { style: 'glow' } }); }
  B.obj('Claw Machine', [MR('cube', '#ff6fb5', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🕹 Play the claw machine', range: 2.6 }, scr(clawS)], { position: [16.5, 1.1, 57], scale: [1.6, 2.2, 1.6] });
  H.item('Mr. Buttons', 'sphere', '#a0662f', [14, 0.25, 41.5], [0.4, 0.45, 0.35], '', 'A worn little teddy bear. Someone must really miss him.');
  B.light('Arcade Glow', [9, 4, 40], 'point', '#b38cff', 1.2, 22);
  crowd(5, [2, 17, 22, 58], D1, ['NEW HIGH SCORE!!!', 'I\'ve spent ALL my tokens on the claw machine…', 'This game is RIGGED.', 'One more go. Just one more.'], { kid: true });
  deco('Gallery Floor', [-9, 0.015, 40], [17.6, 0.02, 39], '#efe7da', { mr: { pattern: 'planks' } });
  for (let j = 0; j < 7; j++) for (const x of [-17.7, -0.3]) deco('Photo Frame', [x, 2.6, 23 + j * 5.5], [0.06, 1.6, 2.2], pick(CLOTHES));
  person('Snap', [-9, D1, 30], { yaw: 0, script: photoS, prompt: '📸 Talk to Snap the photographer', color: '#ff9d2e', id: 'villager' });
  person('Grandpa Joe', [-14, D1, 52], { yaw: 90, script: joeS, prompt: 'Talk to Grandpa Joe', color: '#8ecae6', id: 'principal' });
  crowd(3, [-16, -2, 22, 58], D1, ['Look, that\'s us at the waterfall!', 'Ugh, my eyes were closed in that one.'], { wander: true });
  // Starlight Theatre + the shell game
  deco('Theatre Carpet', [0, 0.012, 85], [35, 0.02, 49], '#5a1f3a', { mr: { pattern: 'fabric' } });
  for (let r = 0; r < 9; r++) for (const sx of [-1, 1]) B.box('Theatre Seats', [sx * 8, 0.45, 64 + r * 3.2], [12, 0.9, 1.0], '#b5172f', null, { mr: { pattern: 'fabric' } });
  B.box('Stage', [0, 0.6, 102], [30, 1.2, 14], '#3a2a1e', null, { mr: { pattern: 'planks' } });
  B.box('Stage Steps', [0, 0.3, 94.4], [4, 0.6, 1.2], '#3a2a1e');
  hide('Stage Curtain', [-11, 3.0, 108.6], [12, 6, 0.6], '#b5172f', 'Hide behind the curtain');
  deco('Curtain', [11, 3.6, 108.8], [12, 4.8, 0.3], '#b5172f', { mr: { pattern: 'fabric' } });
  neon('Theatre Sign', [0, 4.6, 60.3], [8, 0.9, 0.1], '#ff6fb5');
  B.light('Spotlight', [0, 5, 100], 'point', '#ffe9a8', 1.5, 18);
  person('The Great Zippo', [0, 1.2, 103.5], { yaw: 180, script: zippoS, prompt: 'Talk to The Great Zippo', color: '#6c3ea8', id: 'principal' });
  B.box('Magic Table', [0, 1.6, 100.2], [5, 0.8, 1.4], '#2b1b3a');
  for (let k = 1; k <= 3; k++) B.obj('Box' + k, [MR('cube', '#c0392b', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🎁 Pick box ' + k, range: 3 }, { type: 'Script', script: boxS.id, vars: { n: k } }], { position: [-2.4 + (k - 1) * 2.4, 2.35, 100.2], scale: [0.8, 0.7, 0.8] });
  const SHOW = ['When does the show start?!', 'I hope he saws someone in half!', 'Shh! The magician is coming out!', 'Last night he pulled a FISH out of a hat.'];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) if (rnd() < 0.2) { const sx = c < 3 ? -1 : 1; person(pick(NAMES), [sx * (3 + (c % 3) * 4.2 + rnd()), -0.25, 64 + r * 3.2], { yaw: 180, lines: [pick(SHOW), pick(SHOW), pick(HINTS)] }); }

  /* ================= DECK 2: buffet · kids club · library/art · spa · cabins ================= */
  // Kids Club has locking doors at both ends
  B.wall('Wall', 'x', -HW, HW, -70, D2, 6, 0.3, '#ffe0b2', [{ c: 0, w: 3, b: 0, h: 3 }]);
  B.wall('Wall', 'x', -HW, HW, -40, D2, 6, 0.3, '#ffd6ff', [{ c: 0, w: 3, b: 0, h: 3 }]);
  dividerX(-20, D2, '#e3f3f7', [{ c: -9, w: 5, b: 0, h: 4 }, { c: 9, w: 5, b: 0, h: 4 }]); dividerX(20, D2, '#d8cbb5', [{ c: 0, w: 4, b: 0, h: 3.4 }]);
  const kdoor = (name, z) => B.obj(name, [MR('cube', '#ff6fb5', { style: 'shiny' }), COL(), { type: 'Door', kind: 'sink', slide: 3.2, seconds: 0.8, locked: true, key: '', lockedText: '🔒 Locked! Kids can\'t leave the Kids Club alone. (There\'s a keypad on the wall…)', sound: 'unlock' }], { position: [0, D2 + 1.5, z], scale: [3, 3, 0.15] });
  kdoor('KidsClubDoorA', -40); kdoor('KidsClubDoorB', -70);
  B.obj('Kids Club Keypad', [MR('cube', '#2b2b30', { style: 'shiny' }), COL(), { type: 'Keypad', code: '385', style: 'modern', title: 'Kids Club door', success: 'message', target: '', message: 'kids code', attempts: 0, failText: 'Wrong code! (Look at the kids\' drawings…)', prompt: '🔢 Type the door code' }, scr(kdoorS)], { position: [2.3, D2 + 1.5, -40.3], scale: [0.5, 0.7, 0.1] });
  // Windjammer Buffet + Captain Whiskers the cat
  deco('Buffet Floor', [0, D2 + 0.012, -90], [35, 0.02, 39], '#e0c9a6', { mr: { pattern: 'tiles' } });
  neon('Buffet Sign', [0, D2 + 4.6, -70.4], [8, 0.8, 0.1], '#ff9d2e');
  for (const z of [-106, -101]) { B.box('Food Counter', [0, D2 + 0.5, z], [22, 1.0, 1.6], '#c0c0c8', null, { mr: { style: 'shiny' } }); for (let k = 0; k < 14; k++) deco('Food', [-10 + k * 1.55, D2 + 1.12, z], [0.9, 0.22, 0.9], pick(['#ff9d2e', '#ffd23f', '#3ddc84', '#ff4f5a', '#a0662f', '#ffffff']), { shape: 'cylinder' }); }
  deco('Chocolate Fountain', [12, D2 + 1.4, -104], [0.8, 1.4, 0.8], '#5a2d14', { shape: 'cylinder' });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -12 + i * 8, z = -94 + j * 7; B.box('Buffet Table', [x, D2 + 0.4, z], [2.6, 0.8, 1.4], '#ffffff'); }
  person('Chef Marco', [0, D2, -108.4], { yaw: 0, script: chefS, prompt: 'Talk to Chef Marco', color: '#ffffff', id: 'villager' });
  crowd(7, [-14, 14, -98, -74], D2, ['Is that a CHOCOLATE FOUNTAIN?!', 'I\'ve had 4 plates. Going for 5.', 'They have 9 kinds of ice cream here.', 'I saw a man with THREE pizzas earlier. Legend.']);
  B.light('Buffet Light', [0, D2 + 4.5, -90], 'point', '#fff2d6', 1.0, 24);
  const cat = B.char('cat', { as: 'monster', name: 'Whiskers', color: '#ff9d2e' }, [6, D2 + 0.6, -92], 0);
  cat.tag = 'Cat';
  Object.assign(cat.components.find(c => c.type === 'AIBrain'), { start: 'Nap', smart: true, unstick: true, floors: true, turnSpeed: 10, sight: 0, fov: 10, hearing: 0, eyeHeight: 0.2, states: [
    { name: 'Nap', action: 'idle', target: '', speed: 0, anim: 'auto', text: '', rules: [] },
    { name: 'Flee', action: 'flee', target: '', speed: 5.6, anim: 'auto', text: 'MEOW! 🐟', rules: [{ when: 'touching', value: 0, then: 'broadcast', to: 'cat caught' }] },
    { name: 'Sit', action: 'idle', target: '', speed: 0, anim: 'auto', text: 'purrrr…', rules: [] }] });
  // Kids Club (you start here)
  deco('Kids Club Floor', [0, D2 + 0.012, -55], [35, 0.02, 29], '#7ec8ff', { mr: { pattern: 'tiles' } });
  neon('Kids Club Sign', [0, D2 + 4.6, -40.4], [7, 1, 0.1], '#ff6fb5');
  B.box('Ball Pit Wall', [-11, D2 + 0.4, -63], [6, 0.8, 0.3], '#ffd23f'); B.box('Ball Pit Wall', [-11, D2 + 0.4, -57], [6, 0.8, 0.3], '#ffd23f'); B.box('Ball Pit Wall', [-14, D2 + 0.4, -60], [0.3, 0.8, 6], '#ffd23f'); B.box('Ball Pit Wall', [-8, D2 + 0.4, -60], [0.3, 0.8, 6], '#ffd23f');
  for (let k = 0; k < 32; k++) deco('Ball', [-13.4 + (k % 8) * 0.7, D2 + 0.25, -62.4 + Math.floor(k / 8) * 1.4 + (k % 2) * 0.5], [0.4, 0.4, 0.4], pick(['#ff4f5a', '#5cc8ff', '#ffd23f', '#3ddc84']), { shape: 'sphere' });
  B.box('Play Slide', [12, D2 + 1, -60], [1.4, 2, 5], '#ff6fb5', null, { shape: 'ramp' });
  B.box('Craft Table', [3, D2 + 0.35, -48], [3, 0.7, 1.4], '#ffffff');
  deco('Beanbag', [-2, D2 + 0.3, -52], [1.4, 0.6, 1.4], '#ff9d2e', { shape: 'sphere' });
  // the three drawings hide the code (red, green, blue → 3 8 5)
  const drawing = (name, pos, color, text) => B.obj(name, [MR('cube', color), COL(), { type: 'Popup', title: '🖍 ' + name, text, style: 'paper', prompt: 'Look at the drawing' }], { position: pos, scale: [0.05, 0.9, 1.2] });
  drawing('Red Drawing', [-17.7, D2 + 2, -46], '#ff4f5a', 'A RED boat with 3 sails. ⛵⛵⛵\n"by Ollie, age 6"');
  drawing('Blue Drawing', [17.7, D2 + 2, -50], '#5cc8ff', 'A BLUE fish blowing 5 bubbles. 🫧🫧🫧🫧🫧\n"by Priya, age 7"');
  drawing('Green Drawing', [-17.7, D2 + 2, -64], '#3ddc84', 'A GREEN turtle with 8 spots on its shell. 🐢\n"by Max, age 5"');
  B.obj('Rainbow Poster', [MR('cube', '#ffd23f'), COL(), { type: 'Popup', title: '🌈 Kids Club Rules', text: '1. Share the toys!\n2. No running!\n3. The door code goes in RAINBOW ORDER: 🔴 then 🟢 then 🔵\n4. Have FUN!', style: 'paper', prompt: 'Read the poster' }], { position: [-3, D2 + 2.2, -40.4], scale: [2.2, 1.4, 0.05] });
  B.obj('Sign-out Sheet', [MR('cube', '#ffffff'), COL(), { type: 'Popup', title: '📋 Kids Club sign-out sheet', text: '2:00 PM  Dropped off by Mom & Dad (cabin 2124)\nNote from Dad: “Back by 4! We\'re going to get pizza at the BUFFET!”', style: 'paper', prompt: 'Read the sign-out sheet' }], { position: [-2.3, D2 + 1.2, -40.6], scale: [0.6, 0.8, 0.05] });
  person('Coach Tina', [2.5, D2 + 0.15, -54], { lie: true, yaw: 0, script: tinaS, prompt: 'Wake up Coach Tina?', color: '#ff6fb5', id: 'teacher' });
  deco('Tina Mat', [2.5, D2 + 0.05, -54], [1.2, 0.1, 2.2], '#3ddc84');
  crowd(5, [-14, 14, -66, -44], D2, ['Wanna play tag? You\'re IT!', 'I\'m building the tallest tower EVER.', 'The ball pit ate my shoe.', 'Coach Tina is SNORING. Hehe.', 'The code? Something about a rainbow…'], { kid: true, wander: true, speed: 1.4 });
  B.light('Kids Light', [0, D2 + 4.5, -55], 'point', '#fff2d6', 1.0, 22);
  H.spot('KidsClubSpot', [-4, D2 + 1.1, -48]);
  // Library + Art Gallery
  B.wall('Wall', 'z', -40, -20, 0, D2, 6, 0.3, '#d8cbb5', [{ c: -30, w: 3, b: 0, h: 3.2 }]);
  deco('Library Floor', [-9, D2 + 0.012, -30], [17.6, 0.02, 19.6], '#7a4a2e', { mr: { pattern: 'planks' } });
  for (let k = 0; k < 4; k++) B.box('Bookshelf', [-17.5, D2 + 1.3, -37 + k * 4.5], [0.6, 2.6, 3.6], '#5a3d26');
  for (let k = 0; k < 3; k++) B.box('Reading Chair', [-9, D2 + 0.4, -36 + k * 6], [1.2, 0.8, 1.2], '#8a2d3c', null, { mr: { pattern: 'fabric' } });
  crowd(2, [-16, -2, -38, -22], D2, ['Shh! This is a library.', 'I\'m reading about the Titanic. Probably a bad idea.'], { yaw: 90 });
  deco('Art Floor', [9, D2 + 0.012, -30], [17.6, 0.02, 19.6], '#f4f4f4');
  for (let k = 0; k < 4; k++) deco('Painting', [17.7, D2 + 2.6, -37 + k * 4.5], [0.06, 1.8, 2.6], pick(CLOTHES));
  for (let k = 0; k < 3; k++) B.box('Statue', [8, D2 + 1, -36 + k * 6], [0.8, 2, 0.8], '#e8e2d6', null, { shape: k === 1 ? 'sphere' : 'cylinder' });
  crowd(2, [3, 16, -38, -22], D2, ['Is it art if a dolphin painted it?', 'This one is called "Blue Square #4". Very deep.'], { wander: true });
  // Spa + upper atrium
  deco('Spa Floor', [-12, D2 + 0.012, 14], [11.6, 0.02, 11.6], '#cfeee8', { mr: { pattern: 'tiles' } });
  for (let k = 0; k < 2; k++) { B.box('Massage Table', [-15.5, D2 + 0.4, 10 + k * 3.5], [2, 0.8, 1], '#ffffff'); person('Spa Guest', [-15.5, D2 + 0.5, 10 + k * 3.5], { lie: true, yaw: 90, lines: ['Ahhhh… so… relaxing…', 'Zzz… five more minutes…'] }); }
  person('Spa Host', [-9, D2, 14], { color: '#2ec4b6', lines: ['Welcome to the Sea Breeze Spa. Shhh…', 'Cucumber water? It\'s free!'] });
  crowd(3, [-8, 9, -18, 18], D2, ['These stairs go up to the POOL!', 'I\'m taking the elevator. My legs hurt.'], { wander: true });
  // Cabin hallway (z 20..110): yours is 2124
  deco('Cabin Hall Carpet', [0, D2 + 0.012, 65], [4, 0.02, 90], '#1f3a8a', { mr: { pattern: 'fabric' } });
  const cab = 4.5, myIndex = 11, doorsL = [], doorsR = [];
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
  for (const z of [40, 75, 98]) hide('Laundry Cart', [-1.2, D2 + 0.6, z], [0.9, 1.2, 1.6], '#ffffff', 'Hide in the laundry cart');
  const myZ = 22.5 + myIndex * cab, myC = myZ + cab / 2 - 0.25;
  B.obj('Cabin 2124 Door', [MR('cube', '#ffd23f', { pattern: 'planks' }), COL(), { type: 'Door', kind: 'sink', slide: 2.6, seconds: 0.7, locked: true, key: 'Cabin Key Card', consumeKey: false, lockedText: 'Cabin 2124. YOUR cabin! But it\'s locked… (Guest Services can make a new key card)', sound: 'unlock' }], { position: [2, D2 + 1.2, myC], scale: [0.12, 2.4, 1.3] });
  deco('Door Number', [1.9, D2 + 2.0, myC], [0.04, 0.2, 0.4], '#3ddc84', { mr: { style: 'glow' } });
  B.box('Bed', [12, D2 + 0.35, myC], [3, 0.7, 2.2], '#ffffff', null, { mr: { pattern: 'fabric' } });
  B.box('Suitcase', [6, D2 + 0.35, myZ + 0.6], [0.9, 0.7, 0.5], '#ff4f5a');
  B.obj('Note', [MR('cube', '#fff6e0'), COL(), { type: 'Interactable', prompt: '📝 Read the note', range: 2.6 }, scr(noteS)], { position: [11, D2 + 0.74, myC], scale: [0.4, 0.03, 0.3] });
  B.light('Cabin Lamp', [12, D2 + 2.5, myC], 'point', '#ffe3a1', 0.8, 8);
  crowd(3, [-1.4, 1.4, 24, 106], D2, ['Room service! Pardon me!', 'Which way is 2117? I always get lost.', 'Our cabin has a balcony! Fancy!'], { wander: true, speed: 0.9 });
  B.light('Hall Light', [0, D2 + 4.5, 60], 'point', '#fff2d6', 0.9, 30);

  /* ================= DECK 3 (outside): golf · basketball · pool · ice cream · track · bridge ================= */
  deco('Deck 3 Boards', [0, D3 + 0.01, 0], [35.6, 0.02, 219], '#c9a77c', { mr: { pattern: 'planks' } });
  // lifeboats hanging over the sides, life rings on the railings
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const z = -90 + k * 30; deco('Lifeboat', [sx * 20.2, D3 - 1.6, z], [2.2, 1.4, 7], '#ff7a1a', { shape: 'capsule', rot: [90, 0, 0] }); deco('Lifeboat Cover', [sx * 20.2, D3 - 0.9, z], [1.9, 0.3, 6], '#f4f4f4'); deco('Davit', [sx * 18.9, D3 + 0.5, z], [0.15, 3, 0.15], '#ffffff', { shape: 'cylinder' }); deco('Life Ring', [sx * 17.8, D3 + 1.1, z + 15], [0.8, 0.8, 0.8], '#ff4f5a', { shape: 'torus', rot: [0, 90, 0] }); }
  // mini golf
  deco('Golf Turf', [0, D3 + 0.02, -95], [34, 0.03, 28], '#3a9d4a', { mr: { pattern: 'grass' } });
  for (let k = 0; k < 9; k++) {
    const x = -13 + (k % 3) * 13, z = -105 + Math.floor(k / 3) * 9;
    deco('Golf Hole', [x, D3 + 0.04, z], [0.3, 0.02, 0.3], '#111111', { shape: 'cylinder' });
    deco('Flag Pole', [x, D3 + 0.8, z], [0.05, 1.6, 0.05], '#ffffff', { shape: 'cylinder' });
    deco('Flag', [x + 0.25, D3 + 1.45, z], [0.5, 0.3, 0.02], pick(['#ff4f5a', '#ffd23f', '#5cc8ff']));
    B.box('Golf Bumper', [x - 2.5, D3 + 0.15, z], [0.2, 0.3, 4], '#ffffff'); B.box('Golf Bumper', [x + 2.5, D3 + 0.15, z], [0.2, 0.3, 4], '#ffffff');
    if (k === 5) { B.box('Windmill', [x, D3 + 1.5, z - 1.5], [1.4, 3, 1.4], '#ff4f5a'); deco('Windmill Blades', [x, D3 + 3, z - 0.7], [3, 0.3, 0.1], '#ffffff', { rot: [0, 0, 45] }); }
  }
  crowd(4, [-15, 15, -108, -84], D3, ['HOLE IN ONE!!! …no wait, it bounced out.', 'This windmill hole is IMPOSSIBLE.', 'Who knew mini golf on a SHIP was a thing?'], { wander: true, speed: 0.8 });
  // basketball court + the Captain's challenge
  deco('Court', [0, D3 + 0.02, -68], [22, 0.03, 16], '#e07a3f', { mr: { pattern: 'planks' } });
  deco('Court Line', [0, D3 + 0.04, -68], [22, 0.01, 0.1], '#ffffff');
  for (const sx of [-1, 1]) glass('Court Fence', [sx * 11.2, D3 + 1.6, -68], [0.08, 3.2, 16]);
  for (const sz of [-1, 1]) { const z = -68 + sz * 7.2; deco('Hoop Pole', [0, D3 + 1.5, z + sz * 0.6], [0.15, 3, 0.15], '#333333', { shape: 'cylinder' }); B.box('Backboard', [0, D3 + 3.0, z + sz * 0.3], [1.8, 1.1, 0.08], '#ffffff'); deco('Rim', [0, D3 + 2.6, z - sz * 0.15], [0.8, 0.06, 0.8], '#ff4f00', { shape: 'torus' }); B.obj('Hoop Zone', [COL({ isTrigger: true }), scr(hoopS)], { position: [0, D3 + 2.45, z - sz * 0.15], scale: [0.9, 0.4, 0.9] }); }
  B.obj('Basketball', [MR('sphere', '#e8691f'), COL({ shape: 'sphere' }), { type: 'Rigidbody', mass: 0.6, bounciness: 0.7, friction: 0.5 }, { type: 'Carryable', throwForce: 10, hold: 1.4 }], { position: [0, D3 + 0.4, -66], scale: [0.5, 0.5, 0.5] });
  H.spot('BallSpot', [0, D3 + 0.5, -64]);
  person('Captain', [9, D3, -64], { yaw: -90, script: capS, prompt: 'Talk to Captain Ruiz', color: '#ffffff', id: 'principal' });
  // pool zone
  B.box('Pool Edge', [0, D3 + 0.3, -42], [17, 0.6, 0.6], '#ffffff'); B.box('Pool Edge', [0, D3 + 0.3, -18], [17, 0.6, 0.6], '#ffffff');
  B.box('Pool Edge', [-8.2, D3 + 0.3, -30], [0.6, 0.6, 24], '#ffffff'); B.box('Pool Edge', [8.2, D3 + 0.3, -30], [0.6, 0.6, 24], '#ffffff');
  deco('Pool Water', [0, D3 + 0.45, -30], [15.8, 0.04, 23.4], '#38b6ff', { mr: { style: 'glow', opacity: 0.75 } });
  B.obj('Splash Zone', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'splash' } }], { position: [0, D3 + 0.8, -30], scale: [15.6, 1.4, 23] });
  for (let k = 0; k < 9; k++) for (const z of [-42.5, -17.5]) deco('String Light', [-8 + k * 2, D3 + 4 - Math.abs(k - 4) * 0.15, z], [0.22, 0.22, 0.22], ['#ffd23f', '#ff6fb5', '#5cc8ff'][k % 3], { shape: 'sphere', mr: { style: 'glow' } });
  for (const [x, z] of [[-8.2, -42], [8.2, -42], [-8.2, -18], [8.2, -18]]) deco('Light Pole', [x, D3 + 2, z], [0.12, 4, 0.12], '#ffffff', { shape: 'cylinder' });
  for (const [x, z] of [[-13, -38], [13, -38]]) { B.box('Hot Tub', [x, D3 + 0.35, z], [3.4, 0.7, 3.4], '#ffffff', null, { shape: 'cylinder' }); deco('Hot Tub Water', [x, D3 + 0.72, z], [3, 0.04, 3], '#7fe0ff', { shape: 'cylinder', mr: { style: 'glow' } }); person('Hot Tub Guest', [x + 0.8, D3 - 0.6, z], { lines: ['Ahhh. This is the life.', 'Bubbles! So many bubbles!'] }); }
  for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) { const x = sx * 12.5, z = -30 + k * 3.6 - 2; B.box('Lounger', [x, D3 + 0.25, z], [2.2, 0.5, 0.9], '#ffffff'); if (k % 2 === 0) { deco('Umbrella Pole', [sx * 14.2, D3 + 1.2, z + 1.8], [0.08, 2.4, 0.08], '#ffffff', { shape: 'cylinder' }); deco('Umbrella', [sx * 14.2, D3 + 2.5, z + 1.8], [2.6, 0.6, 2.6], sx < 0 ? '#ff4f5a' : '#5cc8ff', { shape: 'cone' }); } }
  for (let k = 0; k < 4; k++) { const sx = k % 2 ? -1 : 1, z = -30 + k * 3.6 - 2; person('Sunbather', [sx * 12.5, D3 + 0.5, z], { lie: true, yaw: sx * 90, lines: ['Zzz… perfect tan…', 'Could you move? You\'re blocking my sun.', 'Sunscreen? Never heard of it. OUCH.'] }); }
  for (const [x, z] of [[-10.5, -16], [10.5, -44]]) hide('Towel Bin', [x, D3 + 0.7, z], [1.4, 1.4, 1.4], '#2ec4b6', 'Hide in the towel bin', 'cylinder');
  crowd(4, [-6, 6, -40, -20], D3 - 0.75, ['Cannonball!!!', 'The water is SO warm!', 'Marco! …Polo!'], { kid: true, wander: true, speed: 1.3 });
  // the race: Lifeguard Sam and Zoom
  person('Lifeguard Sam', [-8.9, D3, -14], { yaw: 180, script: raceS, prompt: 'Talk to Lifeguard Sam', color: '#ff4f5a', id: 'villager' });
  const zoom = B.char('kid', { as: 'monster', name: 'Zoom', color: '#ffd23f' }, [-4.5, D3 + 1.0, -12], 0);
  zoom.transform.scale = [0.8, 0.8, 0.8]; slim(zoom); zoom.tag = 'Kid';
  Object.assign(zoom.components.find(c => c.type === 'AIBrain'), { start: 'Wait', smart: true, unstick: true, floors: true, turnSpeed: 10, sight: 0, fov: 10, hearing: 0, eyeHeight: 0.4, states: [
    { name: 'Wait', action: 'idle', target: '', speed: 0, anim: 'auto', text: 'Bet you can\'t beat me!', rules: [] },
    { name: 'Race', action: 'goto', target: 'RaceFinish', speed: 6.4, anim: 'auto', text: 'NYOOOOM!', rules: [{ when: 'arrived', value: 0, then: 'broadcast', to: 'zoom finished' }] }] });
  H.spot('RaceStartYou', [-7.5, D3 + 1.1, -12]); H.spot('RaceStartZoom', [-4.5, D3 + 1.1, -12]); H.spot('RaceFinish', [-6, D3 + 1, 64]);
  B.obj('Finish Line', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'race finish' } }], { position: [-6, D3 + 1, 64], scale: [8, 2.5, 1.2] });
  deco('Finish Banner', [-6, D3 + 3, 64], [8, 0.6, 0.1], '#ffffff', { mr: { pattern: 'checker' } }); deco('Finish Pole', [-10, D3 + 1.6, 64], [0.12, 3.2, 0.12], '#333333', { shape: 'cylinder' }); deco('Finish Pole', [-2, D3 + 1.6, 64], [0.12, 3.2, 0.12], '#333333', { shape: 'cylinder' });
  deco('Start Line', [-6, D3 + 0.04, -11], [6, 0.01, 0.2], '#ffffff');
  // water slide
  B.box('Slide Tower', [-15, D3 + 3, -48], [3, 6, 3], '#2ec4b6');
  B.box('Slide Tower Stairs', [-15, D3 + 3, -55.5], [2.4, 6, 12], '#ffd23f', null, { shape: 'ramp' });
  deco('Slide Tube', [-11, D3 + 3.2, -44], [1.2, 1.2, 12], '#ff9d2e', { shape: 'cylinder', rot: [60, 45, 0] });
  B.obj('Slide Start', [MR('cube', '#ff6fb5', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🛝 Ride the slide!', range: 2.4 }, scr(slideS)], { position: [-14.2, D3 + 6.4, -46.7], scale: [1.2, 0.8, 0.4] });
  H.spot('SlideEnd', [-5, D3 + 1.2, -38]);
  // pool bar
  B.box('Pool Bar', [15, D3 + 0.6, -6], [2, 1.2, 8], '#8a5a36', null, { mr: { pattern: 'planks' } });
  deco('Bar Roof', [15, D3 + 3.4, -6], [4, 0.2, 10], '#ffd23f', { mr: { pattern: 'stripes' } });
  person('Bartender', [17, D3, -4], { yaw: -90, color: '#ffffff', id: 'office', lines: ['Lemonade? Smoothie? Coconut with a tiny umbrella?', 'The Captain loves basketball. She\'s always at the court!'] });
  crowd(3, [9, 13, -12, 2], D3, ['This smoothie is AMAZING.', 'Two more days at sea. I could live here.'], { yaw: -90 });
  // ice cream bar + funnel + sun deck
  B.obj('Ice Cream Bar', [MR('cube', '#ffb3d1', { style: 'shiny' }), COL(), { type: 'Interactable', prompt: '🍦 Get a free ice cream', range: 2.8 }, scr(iceS)], { position: [-14, D3 + 0.6, 22], scale: [2, 1.2, 6] });
  deco('Ice Cream Roof', [-14, D3 + 3.4, 22], [4, 0.2, 8], '#ff6fb5', { mr: { pattern: 'stripes' } });
  deco('Giant Cone', [-14, D3 + 4.8, 22], [1, 2.2, 1], '#e8b26a', { shape: 'cone', rot: [180, 0, 0] }); deco('Giant Scoop', [-14, D3 + 6.2, 22], [1.4, 1.4, 1.4], '#ffb3d1', { shape: 'sphere' });
  person('Ice Cream Server', [-16.5, D3, 22], { yaw: 90, color: '#ffb3d1', id: 'villager', lines: ['Chocolate chip is today\'s special!', 'Free ice cream! Best job ever!'] });
  B.box('Funnel', [0, D3 + 6, 32], [7, 12, 7], '#c0392b', null, { shape: 'cylinder' });
  deco('Funnel Stripe', [0, D3 + 10, 32], [7.1, 1.2, 7.1], '#ffffff', { shape: 'cylinder' });
  deco('Funnel Top', [0, D3 + 12.2, 32], [7.2, 0.4, 7.2], '#111111', { shape: 'cylinder' });
  deco('Mast', [0, D3 + 9, 78], [0.3, 18, 0.3], '#ffffff', { shape: 'cylinder' });
  for (let k = 0; k < 8; k++) deco('Flag', [0, D3 + 17 - k * 1.8, 78 - (k + 1) * 3.2], [0.6, 0.6, 0.04], ['#ff4f5a', '#ffd23f', '#3ddc84', '#5cc8ff'][k % 4], { rot: [0, 0, 45] });
  crowd(6, [-10, 16, 8, 46], D3, ['Look! DOLPHINS! …oh, it\'s a wave.', 'The sunset is beautiful from up here.', 'That funnel is taller than my house!', 'I saw a whale this morning! Swear!', 'Best. Vacation. EVER.'], { wander: true });
  // running track + park
  deco('Track', [0, D3 + 0.03, 62], [30, 0.02, 30], '#c0392b');
  deco('Track Grass', [0, D3 + 0.04, 62], [24, 0.02, 24], '#3a9d4a', { mr: { pattern: 'grass' } });
  for (let k = 0; k < 4; k++) { const x = k % 2 ? 8 : 2, z = 54 + Math.floor(k / 2) * 14; B.box('Planter', [x, D3 + 0.5, z], [1.4, 1.0, 1.4], '#6b4a2e'); deco('Tree', [x, D3 + 2.4, z], [2.4, 2.8, 2.4], '#2f8f4f', { shape: 'sphere' }); }
  for (let k = 0; k < 3; k++) person('Jogger', [10 + rnd() * 2, D3, 50 + k * 6], { wander: true, speed: 2.2, lines: ['*huff* *puff* Lap 12!', 'Burning off the buffet!'] });
  // the bridge (front)
  deco('Bridge Floor', [0, D3 + 0.02, 96], [35, 0.03, 28], '#2b3a55');
  B.wall('Bridge Wall', 'x', -HW, HW, 82, D3, 4, 0.3, '#ffffff', [{ c: 0, w: 2.4, b: 0, h: 2.8 }, { c: -10, w: 6, b: 1.1, h: 2 }, { c: 10, w: 6, b: 1.1, h: 2 }]);
  glass('Bridge Window', [-10, D3 + 2.1, 82], [6, 2, 0.06]); glass('Bridge Window', [10, D3 + 2.1, 82], [6, 2, 0.06]);
  B.box('Bridge Roof', [0, D3 + 4.15, 96], [36, 0.3, 28.4], '#ffffff');
  B.obj('Bridge Door', [MR('cube', '#1f3a8a', { style: 'shiny' }), COL(), { type: 'Door', kind: 'sink', slide: 3, seconds: 0.8, locked: true, key: 'Captain\'s Pass', consumeKey: false, lockedText: '🔒 BRIDGE · CREW ONLY. (Only the Captain can let you in.)', sound: 'unlock' }], { position: [0, D3 + 1.4, 82], scale: [2.4, 2.8, 0.15] });
  person('Officer Brooks', [2.2, D3, 80.6], { yaw: 180, script: brooksS, prompt: 'Talk to Officer Brooks', color: '#1f3a8a', id: 'office' });
  B.box('Ship Wheel Stand', [0, D3 + 0.6, 104], [1, 1.2, 0.6], '#5a3d26'); deco('Ship Wheel', [0, D3 + 1.5, 103.6], [1.4, 1.4, 0.15], '#8a5a36', { shape: 'torus' });
  for (let k = 0; k < 4; k++) { B.box('Control Panel', [-12 + k * 8, D3 + 0.6, 106], [5, 1.2, 1.2], '#2b2b30'); deco('Panel Lights', [-12 + k * 8, D3 + 1.22, 106], [4.4, 0.04, 1], pick(['#3ddc84', '#5cc8ff', '#ff4f5a']), { mr: { style: 'glow' } }); }
  glass('Bridge Front Window', [0, D3 + 2.6, 109.4], [34, 2.4, 0.06]);
  person('Mom', [-2, D3, 98], { yaw: 180, color: '#b38cff', id: 'teacher', lines: ['We\'ve been looking EVERYWHERE for you!'] });
  person('Dad', [0, D3, 99], { yaw: 180, color: '#ff9d2e', id: 'office', lines: ['There\'s our little sailor!'] });
  person('Maya', [2, D3, 98], { yaw: 180, color: '#5cc8ff', id: 'girl', lines: ['FINALLY! …did you get my phone back?!'] });
  person('First Officer', [8, D3, 104], { yaw: 0, color: '#ffffff', id: 'office', lines: ['Steady as she goes!'] });
  B.obj('Reunion Zone', [COL({ isTrigger: true }), { type: 'Script', script: H.zoneS.id, vars: { message: 'reunion' } }], { position: [0, D3 + 1, 92], scale: [30, 3, 18] });
  B.light('Bridge Light', [0, D3 + 3.5, 96], 'point', '#e8f4ff', 1.0, 20);

  /* ---------- 10 hidden rubber ducks */
  [[-16.5, D1 + 0.2, -108], [16.8, D1 + 1.25, -44], [0, D1 + 1.55, -10], [-17, D1 + 0.2, 58], [13, D1 + 1.42, 106],
    [-13, D2 + 0.9, -60], [-17.3, D2 + 2.75, -28], [0.8, D2 + 0.2, 109.2], [-16, D3 + 6.2, -48], [8, D3 + 1.15, 68]]
    .forEach(q => H.item('Rubber Duck', 'sphere', '#ffd23f', q, [0.32, 0.3, 0.32], 'duck', 'A little yellow rubber duck. Somebody hides these all over the ship!'));

  /* ---------- HUD, rules, player */
  B.ui('Objective', '🎯 …', 'top-left', { fontSize: 19 });
  B.ui('DeckText', '📍 Deck 2', 'top', { fontSize: 20 });
  B.ui('Ducks', '🦆 Ducks: 0 / 10', 'top-right', { fontSize: 17, offsetY: 62 });
  B.ui('Help', 'WASD walk · Shift run · Space jump · E talk / use / hide · Click: throw · Elevators & stairs connect the decks', 'bottom-left', { fontSize: 15, color: '#d9e6ff' });
  H.rules(rules);
  H.player([-4, D2 + 1.1, -52], 180, { walkSpeed: 4.4, runSpeed: 8, jumpHeight: 1.2 });
  p.game = THEME('#2ec4b6', '#0f2a3a');
  p.notes = 'People on board: ' + people;
  return p;
}

TP.list.push({ id: 'cruise', name: 'Lost on the Coral Queen', tag: 'Adventure · Stealth', blurb: 'You fall asleep in the Kids Club of a GIANT cruise ship… and wake up with your family gone. Crack the Kids Club door code, dodge the security guards on every deck (hide in towel bins and laundry carts!), catch the ship\'s runaway cat, win a race, beat a magician\'s shell game and the Captain\'s basketball challenge, and follow the clues to find your family. Shops, theatre, arcade, buffet, pool, water slide, mini golf, 10 hidden rubber ducks and badges. Every rule is a script.', build: cruiseShip });
})();
