# Fizz Studio Desktop

The desktop edition of Fizz Studio, built with Electron. The website (`index.html` and `js/` in the folder above) stays exactly the same; this folder wraps it in an app.

**What the desktop app adds**
- **Hub window.** A Unity Hub-style home with Projects, Templates, Learn, Community and Settings. The editor opens in its own window, one per project.
- **Real project folders.** Projects live in `Documents/Fizz Projects/<name>/` as a `.fizz` file with a thumbnail, plus a `Backups` folder that keeps the last 10 hourly copies. Ctrl+S saves right away, and projects also save automatically and when you close the window.
- **Pro graphics.** Ambient occlusion, bloom, HDR with 4× anti-aliasing, 4096 px sun shadows over a wider area, sky lighting on every surface and twice the view distance. If a computer can't keep up, Fizz turns effects off one at a time.
- **Pro physics.** 120 or 240 physics steps a second and a stronger solver, with the same movement and jump feel as the website.
- **Fast and offline.** Three.js, cannon-es, CodeMirror and the fonts are built into the app, it uses the strong graphics card, and there's an optional unlimited frame rate.

**Building the installers (no software needed)**
- **From the Actions tab:** on GitHub, open **Actions → Build desktop app → Run workflow**. When it finishes (about 10 minutes), download the installers from the bottom of the run page.
- **From a release:** go to **Releases → Draft a new release**, make a tag like `v1.0.0` and publish it. The installers are attached to the release automatically.

Windows and Mac will warn that the app is "from an unknown developer" because it isn't code-signed (signing costs money). On Windows, click **More info → Run anyway**. On Mac, right-click the app and choose **Open**.
