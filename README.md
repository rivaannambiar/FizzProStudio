# Fizz Studio

A free, beginner-friendly 3D game engine that runs entirely in the web browser. It works like Unity (Hierarchy, Inspector, Scene and Game views, components, prefabs, scenes, play mode), with its own simple programming language, **Fizz**.

```
when touch "Player"
    playSound "coin"
    burst "sparkle"
    destroy
end
```

## Run it

- **On your computer:** open this folder and double-click `index.html`. (Open the folder in VS Code to read or change the code.) You need an internet connection the first time, because Three.js, cannon-es and CodeMirror load from the free jsDelivr CDN.
- **On the web, for free:** upload this whole folder to a public GitHub repository and turn on **Settings › Pages › Deploy from a branch** (`main`, `/ (root)`). Your studio will be at `https://your-name.github.io/your-repo/`.

## What's inside

| File | What it does |
| --- | --- |
| `index.html` | The studio |
| `js/fizz-lang.js` | The Fizz language: lexer, parser and interpreter (with `wait` support and friendly errors) |
| `js/fizz-engine.js` | Shapes, materials, procedural patterns, sky, model loading, built-in sounds and music |
| `js/fizz-runtime.js` | The running game: physics, player controller, touch events, UI, particles, every command, game export |
| `js/fizz-editor.js` | The editor: panels, gizmos, code editor, importing (incl. `.unitypackage`), saving |
| `js/fizz-docs-data.js` | Reference data for every command (autocomplete, cheat sheet, docs) |
| `js/fizz-library.js` | Built-in pictures (drawn in code), characters with animation rigs, items and 80+ prefabs |
| `js/fizz-kit.js` | Gameplay kit part 1: Character Rig animations, AI Brain + pathfinding, Path/Mover, inventory, items, doors, keypads, combination locks, popups, inspecting, hiding, survival stats, money, health |
| `js/fizz-kit2.js` | Gameplay kit part 2: flickering lights, flashlight, fire, TVs, elevators, jumpscares, camera zones, vehicles, whiteboards, seats, talkers, dialogue, cutscenes, spawners, weapons, shops, chess, Firebase multiplayer + proximity chat, web APIs and AI |
| `js/fizz-tools.js` | Studio tools: Cutscene editor, Dialogue editor, Paint, Workshop (buildings and shapes), Sound Lab |
| `js/fizz-templates.js`, `js/fizz-templates2.js` | 13 starter games: Grinner's School (horror), Island Survival, Village Quest (RPG), Office Hours, Robot Rumble (shooter), Chess Club (online), Flappy Fizz (2D), Kart Park, Schoolyard Scramble, Coin Rush, Sky Hop, Physics Playground, Empty 3D |
| `docs/` | Beginner docs: first game, the Fizz language, physics, the gameplay kit, studio tools, multiplayer & web APIs, Three.js, models & publishing, and every command |

## New in version 3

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

| Page | What it is |
| --- | --- |
| `play.html` | Plays a published game from its link |
| `community.html` | Games, game jams, profiles and chat. Paste your database URL into `DATABASE_URL` at the top so everyone shares one community |
| `assets.html` | Free asset finder (Kenney, Quaternius, Poly Pizza, Sketchfab, itch.io, OpenGameArt, Poly Haven, ambientCG, Mixamo, Freesound…) and a Unity package opener that turns packs into GLB models |

### Firebase (for publishing, co-op and the community)

1. Go to console.firebase.google.com, make a free project, then **Build › Realtime Database › Create database**.
2. Copy its address (it ends in `firebaseio.com` or `firebasedatabase.app`).
3. Paste it when Fizz asks, or into `DATABASE_URL` at the top of `community.html`.
4. Rules: for a small hobby project you can start with `{ "rules": { "fizz": { ".read": true, ".write": true } } }`. Anyone can write to that, so don't store anything private there.

## New in version 2

- **Gameplay kit**: 30+ no-code components (Add Component), with everything optional and customizable
- **Characters** that walk, run, crawl, jump, dance, wave, jumpscare and move their mouths while talking, on any model you rig
- **AI Brain**: build chasing and patrolling step by step, with smart pathfinding or legacy movement
- **Cutscenes, branching dialogue, TVs with subtitles, elevators, keypads, combination locks, hiding, jumpscares, fire, cars, chess**
- **2D games**, pictures that face you (with background removal), pictures turned into 3D, video screens, scene transitions, full screen
- **Backpack**: objects you keep for every project (like Scratch)
- **Multiplayer** (free Firebase, plug and play) with proximity chat, and **web APIs / AI** with project API keys
- **Tools**: Paint, Workshop (buildings and shapes) and Sound Lab

## Made with

- [Three.js](https://threejs.org) 0.170 (MIT) for 3D graphics
- [cannon-es](https://github.com/pmndrs/cannon-es) 0.20 (MIT) for physics
- [CodeMirror 5](https://codemirror.net/5/) (MIT) for the code editor
- Fonts from Google Fonts: Lilita One, Nunito, JetBrains Mono, Press Start 2P (SIL Open Font License)

## License

MIT. Free to use, change and share.
