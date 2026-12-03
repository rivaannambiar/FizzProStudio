<div align="center">

<img src="readme-assets/banner.svg" alt="Fizz Studio: make 3D and 2D games in your browser" width="100%">

<br>

<a href="#-run-it-in-two-minutes"><img src="https://img.shields.io/badge/price-free%20forever-ff4f5a?style=for-the-badge" alt="Free forever"></a>
<img src="https://img.shields.io/badge/installs-none-ffb347?style=for-the-badge" alt="No installs">
<a href="https://threejs.org"><img src="https://img.shields.io/badge/Three.js-0.170-5cc8ff?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js 0.170"></a>
<a href="https://github.com/pmndrs/cannon-es"><img src="https://img.shields.io/badge/physics-cannon--es-9be564?style=for-the-badge" alt="cannon-es physics"></a>
<a href="https://firebase.google.com"><img src="https://img.shields.io/badge/multiplayer-Firebase-ffca28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase multiplayer"></a>
<img src="https://img.shields.io/badge/build%20step-none-b38cff?style=for-the-badge" alt="No build step">

### [Open the studio](https://YOUR-NAME.github.io/YOUR-REPO/) &nbsp;·&nbsp; [Read the docs](docs/index.html) &nbsp;·&nbsp; [Build your first game](docs/school-game.html)

<sub>A game engine that works like Unity, but simple enough for someone who has never coded. It has its own beginner language, Fizz.</sub>

</div>

<br>

<p align="center">
  <img src="readme-assets/studio.png" alt="The Fizz Studio editor: Hierarchy, Scene view with a house selected, Inspector and Project panel" width="100%">
</p>

---

## ✦ It feels like Unity. It reads like English.

Hierarchy, Inspector, Scene and Game views, move/rotate/scale gizmos, prefabs, scenes and a Play button: everything sits where a Unity user would look for it. The code, though, is **Fizz**: plain words, no semicolons, no brackets to balance.

```ruby
# A monster that chases you and scares you when it catches you
when start
    chase Player, 4
end

when touch "Player"
    jumpscare "Gotcha!"
    wait 1
    lose "The Grinner got you!"
end
```

Every block starts with a line like `when start` and ends with `end`. Mistakes come back as friendly messages that say which line and what to try.

## ✦ Characters that come alive

Drop in any of the 16 built-in characters, or rig your own model by telling Fizz which part is the head, arms, legs and mouth. Then it can do 27 animations, Mixamo-style, and its mouth moves when it talks.

<p align="center">
  <img src="readme-assets/party.gif" alt="Nine characters dancing, waving, running, clapping and jumpscaring" width="100%">
</p>

<sub align="center">dance · disco · wave · run · jumpscare · celebrate · clap · hop · talk · walk · sneak · crawl · jump · sit · sleep · swim · spin · float · and more</sub>

## ✦ Monsters you build step by step

The **AI Brain** builds chasing without code: a list of steps like _Wander (walk)_ → _when it sees the player_ → _Run to player (run)_ → _when touching_ → _Jumpscare_. It finds its way around walls, or you can switch to legacy straight-line movement.

<table>
  <tr>
    <td width="58%" valign="top">
      <img src="readme-assets/chase.gif" alt="Walking down a dark school hallway with a flashlight until the Grinner catches you" width="100%">
    </td>
    <td width="42%" valign="top">

```mermaid
stateDiagram-v2
    [*] --> Wander
    Wander --> Chase: sees the player
    Chase --> Search: lost them for 4s
    Search --> Chase: sees the player
    Search --> Wander: gives up
    Chase --> Jumpscare: touching
    Wander --> Wander: player is hiding
    Jumpscare --> [*]: Game over
```

  </td>
  </tr>
</table>

## ✦ 16 games to start from

Open one, press Play, then change anything.

<table>
  <tr>
    <td align="center"><img src="readme-assets/hub.png" alt="The start screen with starter games" width="100%"></td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%" align="center"><img src="readme-assets/survival.png" alt="Island Survival"><br><b>Island Survival</b><br><sub>Chop, craft, eat, survive the days</sub></td>
    <td width="33%" align="center"><img src="readme-assets/rpg.png" alt="Village Quest"><br><b>Village Quest</b><br><sub>Talk to villagers, choose answers, find the cat</sub></td>
    <td width="33%" align="center"><img src="readme-assets/office.png" alt="Office Hours"><br><b>Office Hours</b><br><sub>Coffee, energy bar, an elevator between floors</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="readme-assets/shooter.png" alt="Robot Rumble"><br><b>Robot Rumble</b><br><sub>Waves of robots, ammo, medkits</sub></td>
    <td align="center"><img src="readme-assets/chess.png" alt="Chess Club"><br><b>Chess Club</b><br><sub>Top-down chess vs the computer, a friend or online</sub></td>
    <td align="center"><img src="readme-assets/flappy.png" alt="Flappy Fizz"><br><b>Flappy Fizz</b><br><sub>A real 2D game, side view, no depth</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="readme-assets/kart.png" alt="Kart Park"><br><b>Kart Park</b><br><sub>Three laps against two AI karts</sub></td>
    <td colspan="2" valign="middle">
      <b>Also:</b> Grinner's School (school horror) · Endless Island · Jump Quest · Monster Party · Schoolyard Scramble · Coin Rush · Sky Hop · Physics Playground · Empty 3D
    </td>
  </tr>
</table>

## ✦ The gameplay kit: no code needed

Add Component › pick one › fill in the boxes. Every one is optional, and nearly every setting can be changed.

|                                                                                                        |                                                                                                                |                                                                                                      |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 🚪 **Doors, keys & locks**<br><sub>keypads, combination wheels (clean, rusted, brass), passcodes</sub> | 🎬 **Cutscenes**<br><sub>camera cuts, glides, orbits, movie bars, titles, sound</sub>                          | 💬 **Dialogue with choices**<br><sub>branching answers, needs, actions, money checks</sub>           |
| 🎒 **Inventory & items**<br><sub>hotbar, food, drinks, medkits, batteries</sub>                        | ❤️ **Health, hunger, water, energy**<br><sub>your own bars, icons and colors</sub>                             | 🪙 **Money & shops**<br><sub>any currency name and symbol</sub>                                      |
| 😱 **Horror**<br><sub>jumpscares, hiding spots, flickering lights, flashlight</sub>                    | 🔥 **Fire, TVs, elevators**<br><sub>old glitchy TVs with subtitles, lifts that malfunction and fall</sub>      | 🚗 **Cars, seats, whiteboards**<br><sub>drive, sit down, draw with a marker</sub>                    |
| 🎯 **Weapons & spawners**<br><sub>blasters, ammo, reload, enemy waves</sub>                            | 🖼️ **The 2D Object Protocol**<br><sub>drop in a picture, the background disappears, it turns to face you</sub> | 🌐 **Multiplayer & AI**<br><sub>Firebase rooms, proximity chat, web APIs, AI with your own key</sub> |

<details>
<summary><b>See all 31 components</b></summary>

<br>

**Characters:** Character Rig · AI Brain · Path · Mover · Talker
**Gameplay:** Interactable · Inventory · Item · Door · Keypad · Combination Lock · Popup · Inspectable · Shop · Spawner
**Survival & money:** Survival Stats · Money
**Combat:** Health · Damage · Weapon
**Horror:** Hiding Spot · Jumpscare · flickering Light · Fire
**World:** TV · Elevator · Camera Zone · Vehicle · Whiteboard · Seat · Chess Board · Cutscene Trigger

</details>

## ✦ Tools built into the studio

<table>
  <tr>
    <td width="50%" valign="top"><img src="readme-assets/tool-cutscene.png" alt="Cutscene editor" width="100%"><h4>🎬 Cutscene editor</h4>Steps from top to bottom. Tick "with next" to run two at once, like a camera glide while a character walks.</td>
    <td width="50%" valign="top"><img src="readme-assets/tool-dialogue.png" alt="Dialogue editor" width="100%"><h4>💬 Dialogue editor</h4>Lines, choices that jump to other lines, conditions like <code>questStarted = false</code>, and actions.</td>
  </tr>
  <tr>
    <td valign="top"><img src="readme-assets/tool-paint.png" alt="Paint tool" width="100%"><h4>🎨 Paint</h4>A tiny GIMP for flat 2D game art: pixel pencil, fill, outline, background remover, then "Use as 2D object".</td>
    <td valign="top"><img src="readme-assets/tool-workshop.png" alt="Workshop tool" width="100%"><h4>🏫 Workshop</h4>Basic Blender for school buildings and simple shapes: buildings with floors, windows and doors, rooms, extrude and spin.</td>
  </tr>
</table>

Plus **Sound Lab** for recording and trimming voice lines, the **Asset Library** with 80+ ready-made objects, and the **Backpack**, where objects you keep show up in every project, like Scratch.

<p align="center"><img src="readme-assets/library.png" alt="The Asset Library" width="80%"></p>

## ✦ New in version 3

- **Character & Monster Maker** (Tools menu): 60 options and 8 art styles (cartoon, pixel, low poly, horror, human, chibi, complex, robot), 9 kinds (human, monster, alien, robot, animal, ghost, slime, skeleton, zombie), 16 presets and a 🎲 button. Add the result in 3D with a Character Rig (all 27 animations) or as a 2D picture that turns to face you. Save PNGs and talking sprite sheets.
- **Game settings** (click empty space, then the Game card): your own font (pick from 20 or upload one), colors, button style, a pause menu (P or Esc) with settings and save slots, autosave, and phone controls (joystick, look-drag, buttons, plus your own like `Map=m`).
- **UI editor**: drag text, buttons, pictures, bars and panels onto the screen. Write `{score}` to show a variable live. Ready-made Main menu, HUD, Game over and Dialogue box.
- **Level painter (2D)**: paint ground, bricks, ice, platforms, coins, spikes, lava, jump pads, enemies, moving platforms and a goal flag, then press Build.
- **Particle System** component with 15 presets (fire, smoke, sparks, magic, rain, snow, confetti, bubbles, dust, explosion, hearts, blood, leaves, portal, stars).
- **Endless World** component: hills, water, trees, rocks and coins that go on forever, with 6 biomes and a seed.
- **Ragdolls**, **live tweaking** while playing (🎛 button, with Keep), and **Chaos Monkeys**: up to 50 bots with random looks that test your game while a live map and report show what broke or got stuck.
- **Publish online** (a link that keeps working), **co-op editing**, and a **Community** page with games, likes, game jams with voting, profiles and chat (all with a free Firebase database).
- **Guided tour** with a ghost cursor that walks through every part of the studio.
- **Three new starters**: Endless Island, Jump Quest (3-level 2D platformer) and Monster Party. Every starter now has its own fonts, colors and buttons (Schoolyard Scramble is unchanged).
- **Fixes**: health bars hide on Game over and in cutscenes, enemy bars disappear when they die, you can die with any health setup, healing no longer blocks Game over, melee hits nearby enemies (this broke the RPG), and Grinner's School is tagged "School".

New code commands: `save`, `load`, `hasSave`, `deleteSave`, `saveValue`, `loadValue`, `pause`, `resume`, `effect "explosion", Player`, `emit`, `startParticles`, `stopParticles`, `ragdoll`, `showUI`, `hideUI`, `setUIText`, `setFont`, `setAccent`, `vibrate`, `isMobile`, `groundHeight`, `randomCharacter`, `chaosMonkeys`.

### The extra pages

| Page             | What it is                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `play.html`      | Plays a published game from its link                                                                                                                                                       |
| `community.html` | Games, game jams, profiles and chat. Paste your database URL into `DATABASE_URL` at the top so everyone shares one community                                                               |
| `assets.html`    | Free asset finder (Kenney, Quaternius, Poly Pizza, Sketchfab, itch.io, OpenGameArt, Poly Haven, ambientCG, Mixamo, Freesound…) and a Unity package opener that turns packs into GLB models |

### Firebase (for publishing, co-op and the community)

1. Go to console.firebase.google.com, make a free project, then **Build › Realtime Database › Create database**.
2. Copy its address (it ends in `firebaseio.com` or `firebasedatabase.app`).
3. Paste it when Fizz asks, or into `DATABASE_URL` at the top of `community.html`.
4. Rules: for a small hobby project you can start with `{ "rules": { "fizz": { ".read": true, ".write": true } } }`. Anyone can write to that, so don't store anything private there.

## ✦ How it fits together

```mermaid
flowchart LR
    You([You]) -->|click, drag, type| Studio[🛠️ Studio<br/>Hierarchy · Inspector · Tools]
    Studio -->|project file| Runtime[🎮 Runtime]
    Code[📝 Fizz code] -->|compiled| VM[Fizz interpreter]
    VM --> Runtime
    Kit[🧰 Gameplay kit] --> Runtime
    Runtime --> Three[Three.js<br/>graphics]
    Runtime --> Cannon[cannon-es<br/>physics]
    Runtime -.->|optional| Firebase[(Firebase<br/>multiplayer)]
    Studio -->|Export| HTML[📄 One HTML file<br/>you can share]
```

```mermaid
pie showData title Where the code lives (lines)
    "Language (Fizz)" : 2192
    "Engine & runtime" : 3040
    "Gameplay kit" : 4253
    "Studio & tools" : 3885
    "Starter games" : 1008
    "Docs" : 1582
```

## ✦ Run it in two minutes

**On your computer:** download this repo, unzip it, double-click `index.html`. That's it. The first time, you need the internet, because Three.js, cannon-es and CodeMirror load from the free jsDelivr CDN.

**On the web, for free, with GitHub Pages:**

1. Put this folder in a public GitHub repository.
2. Go to **Settings › Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and press **Save**.
4. After a minute your studio is live at `https://YOUR-NAME.github.io/YOUR-REPO/`.

Your projects save in your browser. Use **File › Download project** to keep a copy or move it to another computer, and **File › Export game** to get one HTML file anyone can play.

<details>
<summary><b>⌨️ Keyboard shortcuts</b></summary>

<br>

| In the studio       |                           | In a game |                       |
| ------------------- | ------------------------- | --------- | --------------------- |
| `W` `E` `R`         | Move · rotate · scale     | `WASD`    | Move                  |
| `F`                 | Focus the selected object | Mouse     | Look around           |
| `Ctrl` + `D`        | Duplicate                 | `Space`   | Jump                  |
| `Delete`            | Delete                    | `Shift`   | Run                   |
| `Ctrl` + `Z` / `Y`  | Undo / redo               | `C`       | Crawl                 |
| `Ctrl` + `S`        | Save                      | `E`       | Use, talk, hide, open |
| `Ctrl` + `P`        | Play / stop               | `F`       | Flashlight            |
| Right-drag + `WASD` | Fly the scene camera      | `1`–`9`   | Pick a hotbar slot    |

</details>

<details>
<summary><b>🗂️ What's in each file</b></summary>

<br>

| File                                            | What it does                                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `index.html`                                    | The studio                                                                             |
| `js/fizz-lang.js`                               | The Fizz language: reads your code and runs it, with `wait` and friendly errors        |
| `js/fizz-engine.js`                             | Shapes, materials, patterns, sky, model loading, built-in sounds and music             |
| `js/fizz-runtime.js`                            | The running game: physics, player, touch events, UI, particles, export                 |
| `js/fizz-editor.js`                             | The editor: panels, gizmos, code editor, importing (including `.unitypackage`), saving |
| `js/fizz-library.js`                            | Built-in pictures, characters and 80+ prefabs                                          |
| `js/fizz-kit.js`, `js/fizz-kit2.js`             | The gameplay kit                                                                       |
| `js/fizz-tools.js`                              | Cutscene editor, Dialogue editor, Paint, Workshop, Sound Lab                           |
| `js/fizz-templates.js`, `js/fizz-templates2.js` | The 13 starter games                                                                   |
| `docs/`                                         | Beginner docs and the full command reference                                           |

</details>

<details>
<summary><b>🌐 Multiplayer, web APIs and AI</b></summary>

<br>

Multiplayer is plug and play: make a free Firebase project, add a **Realtime Database**, and paste its config into **Scene settings › Multiplayer**. Players in the same room see each other move and can chat, and with proximity chat only nearby players see messages. Then use `netSend`, `netSet` and `when message` to choose what gets shared.

For web APIs and AI, add your keys in **Scene settings › Web & AI** and use `getJSON`, `postJSON` and `askAI`. Put `<KeyName>` inside a URL to insert a key.

> ⚠️ Anything inside a game file can be read by players, including API keys. Only use free or spending-limited keys.

</details>

<details>
<summary><b>❓ FAQ</b></summary>

<br>

**Is it really free?** Yes. No accounts, no paid services, no limits. Firebase's free plan is enough for small multiplayer games.

**Can I use Unity Asset Store models?** Yes. Import `.glb`, `.gltf`, `.fbx`, `.obj` or a `.unitypackage`, and Fizz pulls out the models and textures it can use.

**Do I need to know Three.js?** No. If you want to, the docs show how to add your own JavaScript and use Three.js directly.

**Why doesn't multiplayer work inside some previews?** Some sites block connections from embedded pages. It works when you open the studio from GitHub Pages or your own computer.

</details>

## ✦ Made with

[Three.js](https://threejs.org) (MIT) · [cannon-es](https://github.com/pmndrs/cannon-es) (MIT) · [CodeMirror 5](https://codemirror.net/5/) (MIT) · Google Fonts: Lilita One, Nunito, JetBrains Mono, Press Start 2P (OFL) Hint: { "rules": { "fizz": { ".read": true, ".write": true } } }

<div align="center">

<br>

**MIT licensed. Free to use, change and share.**

<sub>Made with 🍌 and a lot of Fizz.</sub>

</div>
