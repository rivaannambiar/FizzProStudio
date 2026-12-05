/*!
 * Fizz Studio — "Download as app": pick Windows, Mac, Linux or Android and get your game as a real app file.
 * The making happens in the desktop app (it puts your game inside a ready-made player app, so it only takes seconds).
 * On the website, or in an older desktop app, this window explains what to do instead.
 * Used by the editor and the desktop Hub: Fizz.AppExport.open(project)
 */
(function () {
  'use strict';
  const Fizz = window.Fizz = window.Fizz || {};
  const N = window.fizzNative;
  const RELEASES = 'https://github.com/rivaannambiar/FizzProStudio/releases';
  const KINDS = [
    { id: 'windows', icon: '🪟', name: 'Windows', file: '.exe', blurb: 'One file. Double-click to play.' },
    { id: 'mac', icon: '🍎', name: 'Mac', file: (N && N.platform === 'darwin') ? '.dmg' : '.zip', blurb: (N && N.platform === 'darwin') ? 'Drag it to Applications.' : 'Make it on a Mac to get a .dmg.' },
    { id: 'linux', icon: '🐧', name: 'Linux', file: '.AppImage', blurb: 'One file. Double-click to play.' },
    { id: 'android', icon: '🤖', name: 'Android', file: '.apk', blurb: 'Send it to a phone and tap it.' }
  ];
  const TIPS = {
    windows: 'Windows may show a blue box the first time ("Windows protected your PC"). Click <b>More info</b> → <b>Run anyway</b>. It does that for every new app that isn’t paid-for signed.',
    mac: (N && N.platform === 'darwin') ? 'Open the .dmg and drag the game to Applications. On another Mac, right-click the game → <b>Open</b> the first time.' : 'Unzip it on the Mac, then right-click the game → <b>Open</b>. A note inside the zip says what to do if the Mac complains.',
    linux: 'If double-clicking does nothing, right-click it → Properties → tick <b>Allow executing as a program</b>.',
    android: 'Send the .apk to the phone (Google Drive, a cable, Bluetooth…) and tap it. The phone will ask to <b>allow installing apps</b> from there: say yes. Play Protect may warn about an unknown app: tap <b>Install anyway</b>.'
  };
  const CSS = `
.fzx-scrim{position:fixed;inset:0;z-index:100000;background:#0009;display:grid;place-items:center;font:600 14px/1.45 Nunito,system-ui,sans-serif;color:#f4f5f8}
.fzx{width:min(560px,94vw);max-height:92vh;overflow:auto;background:#1f2127;border:1px solid #343844;border-radius:20px;padding:20px 22px;box-shadow:0 20px 60px #0008}
.fzx h2{margin:0 0 2px;font:400 28px 'Lilita One',Nunito,sans-serif}.fzx p{margin:6px 0;color:#b9bdc8}.fzx b{color:#fff}
.fzx-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
.fzx-k{display:flex;gap:10px;align-items:center;text-align:left;border:2px solid #343844;background:#272a32;border-radius:14px;padding:12px;cursor:pointer;color:inherit;font:inherit}
.fzx-k:hover{border-color:#2f8cff;background:#2a3140}.fzx-k:disabled{opacity:.5;cursor:default}
.fzx-k .i{font-size:30px;line-height:1}.fzx-k b{display:block;font:400 19px 'Lilita One',Nunito,sans-serif}.fzx-k small{color:#9aa0ad}
.fzx-bar{height:12px;border-radius:99px;background:#30343e;overflow:hidden;margin:12px 0 4px}.fzx-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2f8cff,#4cc38a);transition:width .2s}
.fzx-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}
.fzx-btn{border:0;border-radius:999px;padding:9px 16px;font:800 14px Nunito,sans-serif;cursor:pointer;background:#30343e;color:#fff}.fzx-btn.go{background:#2f8cff}.fzx-btn:hover{filter:brightness(1.15)}
.fzx-tip{background:#272a32;border-radius:12px;padding:10px 12px;margin-top:10px;color:#c9ccd5}
.fzx-ok{font-size:44px;text-align:center}.fzx-err{background:#3a1f24;border:1px solid #6b2d36;border-radius:12px;padding:10px 12px;color:#ffd2d7}`;
  let styled = false;
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } for (const c of kids.flat()) if (c != null) e.append(c); return e; };
  function shell() {
    if (!styled) { document.head.append(el('style', { text: CSS })); styled = true; }
    const box = el('div', { class: 'fzx' }), scrim = el('div', { class: 'fzx-scrim' }, box);
    scrim.addEventListener('mousedown', e => { if (e.target === scrim && !scrim.busy) scrim.remove(); });
    document.body.append(scrim);
    return { scrim, box, close: () => scrim.remove() };
  }
  const can = () => !!(N && typeof N.exportApp === 'function');
  function openLink(u) { if (N && N.openExternal) N.openExternal(u); else window.open(u, '_blank', 'noopener'); }

  function open(project, opts) {
    opts = opts || {};
    const { scrim, box, close } = shell();
    const name = (project && project.name) || 'My Game';
    if (!can()) {
      // the website, or a desktop app from before this feature
      box.append(el('h2', { text: '📦 Download as an app' }),
        el('p', { html: N ? 'Making apps needs the <b>newest Fizz Studio desktop app</b>. Download it again from the Downloads page and install it over this one (your projects stay).' : 'Turning your game into a <b>Windows .exe, Mac .dmg, Linux .AppImage or Android .apk</b> happens in the free <b>Fizz Studio desktop app</b>. Get it from the Downloads page, open your game there, and choose <b>Download as app</b>.' }),
        el('div', { class: 'fzx-tip', html: 'Your games come with you: in the website use <b>File › Download project</b>, then open that file in the desktop app.' }),
        el('div', { class: 'fzx-row' },
          opts.html ? el('button', { class: 'fzx-btn', text: 'Download as a web page instead', onclick: () => { close(); opts.html(); } }) : null,
          el('button', { class: 'fzx-btn', text: 'Close', onclick: close }),
          el('button', { class: 'fzx-btn go', text: '⬇️ Get the desktop app', onclick: () => openLink(RELEASES + '/latest') })));
      return;
    }
    const pick = () => {
      box.innerHTML = '';
      box.append(el('h2', { text: '📦 Download as an app' }),
        el('p', { html: 'Turn <b></b> into an app you can share. Pick which kind:' }),
        el('div', { class: 'fzx-grid' }, KINDS.map(k => el('button', { class: 'fzx-k', onclick: () => make(k) }, el('span', { class: 'i', text: k.icon }), el('span', null, el('b', { text: k.name + ' ' }), el('small', { text: k.file + ' · ' + k.blurb }))))),
        el('p', { html: 'The first time, Fizz downloads the app maker for that kind (about 70–200 MB). After that it only takes a few seconds.' }),
        el('div', { class: 'fzx-row' }, el('button', { class: 'fzx-btn', text: 'Close', onclick: close })));
      box.querySelector('p b').textContent = name;
    };
    async function make(k) {
      let html;
      try { html = Fizz.Export.html(project); } catch (e) { fail(k, 'Could not get the game ready: ' + e.message); return; }
      box.innerHTML = '';
      const bar = el('i'), status = el('p', { text: 'Choose where to save it…' });
      box.append(el('h2', { text: k.icon + ' Making your ' + k.name + ' app' }), el('div', { class: 'fzx-bar' }, bar), status);
      scrim.busy = true;
      const off = N.onExportProgress ? N.onExportProgress(d => {
        if (d.got < 0) { bar.style.width = '90%'; status.textContent = 'Putting your game inside…'; return; }
        const pc = d.total ? Math.round(d.got / d.total * 100) : 0; bar.style.width = Math.max(3, pc * 0.85) + '%';
        status.textContent = 'Downloading the ' + k.name + ' app maker (only the first time): ' + (d.got / 1048576).toFixed(0) + ' / ' + (d.total / 1048576).toFixed(0) + ' MB';
      }) : null;
      status.textContent = 'Getting the app maker ready…';
      let r;
      try { r = await N.exportApp({ platform: k.id, html, name, id: project.id || name }); } catch (e) { r = { error: e.message }; }
      if (off) off(); scrim.busy = false;
      if (r && r.canceled) { pick(); return; }
      if (!r || r.error) { fail(k, r ? r.error : 'Unknown problem'); return; }
      bar.style.width = '100%';
      box.innerHTML = '';
      box.append(el('div', { class: 'fzx-ok', text: '🎉' }), el('h2', { text: 'Your ' + k.name + ' app is ready!', style: 'text-align:center' }),
        el('p', { style: 'text-align:center', text: r.file }),
        el('div', { class: 'fzx-tip', html: '<b>Tip:</b> ' + TIPS[k.id] }),
        el('div', { class: 'fzx-row' }, el('button', { class: 'fzx-btn', text: 'Make another kind', onclick: pick }), el('button', { class: 'fzx-btn', text: 'Close', onclick: close }), el('button', { class: 'fzx-btn go', text: '📂 Show the file', onclick: () => N.revealExport(r.path) })));
    }
    function fail(k, msg) {
      box.innerHTML = ''; scrim.busy = false;
      box.append(el('h2', { text: '😕 That didn’t work' }), el('div', { class: 'fzx-err', text: msg }),
        el('p', { text: 'Check you are online (the first time needs the internet), then try again.' }),
        el('div', { class: 'fzx-row' }, el('button', { class: 'fzx-btn', text: 'Back', onclick: pick }), el('button', { class: 'fzx-btn go', text: 'Try again', onclick: () => make(k) })));
    }
    pick();
  }
  /** play a game in its own window (desktop) or a new tab (website) */
  function play(project, opts) {
    const html = Fizz.Export.html(project, opts || {});
    if (N && typeof N.playGame === 'function') { N.playGame(html, project.name); return true; }
    return false;
  }
  Fizz.AppExport = { open, play, available: can };
})();
