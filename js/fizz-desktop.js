/*!
 * Fizz Studio — desktop app bridge.
 * Only runs inside the Fizz Studio desktop app. On the website it does nothing at all.
 */
(function () {
  'use strict';
  const N = window.fizzNative;
  if (!N || !N.isDesktop) return;
  const q = new URLSearchParams(location.search);
  let file = q.get('file') || '';
  let projectId = null, lastThumb = 0, thumbBusy = false;
  const html = document.documentElement;
  html.classList.add('fz-desktop', 'fz-os-' + N.platform);

  /* ---------- Pro look: calm Unity-style greys with a blue accent ---------- */
  const css = `
  html.fz-desktop{--bg:#17181b;--panel:#202226;--panel-2:#26282d;--raise:#2e3137;--raise-2:#373a41;--line:#0f1012;--line-2:#3a3d44;--text:#e6e8ec;--dim:#aeb3bd;--faint:#7c818b;
    --berry:#4ea1ff;--sel:rgba(47,140,255,.18);--sel-line:rgba(47,140,255,.65);--r:6px;
    --font-ui:"Segoe UI Variable Text","Segoe UI",-apple-system,BlinkMacSystemFont,"Inter","Nunito",system-ui,sans-serif}
  html.fz-desktop body{font-weight:500;letter-spacing:.1px}
  html.fz-desktop #app{grid-template-rows:44px 1fr;padding:0 4px 4px;gap:4px}
  html.fz-desktop .topbar{-webkit-app-region:drag;padding-top:4px;background:linear-gradient(#141518,#141518) top/100% 40px no-repeat;margin:0 -4px;padding-left:8px;padding-right:8px}
  html.fz-desktop .topbar button,html.fz-desktop .topbar a,html.fz-desktop .topbar select,html.fz-desktop .topbar input,html.fz-desktop .topbar .chip{-webkit-app-region:no-drag}
  html.fz-desktop.fz-os-win32 .topbar,html.fz-desktop.fz-os-linux .topbar{padding-right:146px}
  html.fz-desktop.fz-os-darwin .topbar{padding-left:84px}
  html.fz-desktop .panel{border-color:#0d0e10;box-shadow:0 1px 0 rgba(255,255,255,.03) inset}
  html.fz-desktop .ph{background:#2a2c31;height:30px;font-size:12px;letter-spacing:.3px}
  html.fz-desktop .play-btn{background:#2f8cff;border-color:#2f8cff}
  html.fz-desktop .tbtn.on{background:#2f8cff;color:#fff}
  html.fz-desktop .fzd-hub{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:6px;border:1px solid var(--line-2);background:var(--raise);color:var(--text);font:600 12px var(--font-ui);cursor:pointer}
  html.fz-desktop .fzd-hub:hover{background:var(--raise-2)}
  html.fz-desktop .fzd-pro{font:800 10px var(--font-ui);letter-spacing:.8px;color:#9cc8ff;border:1px solid #2f5f9a;border-radius:4px;padding:2px 5px;margin-left:6px}
  `;
  const st = document.createElement('style'); st.id = 'fizz-desktop-css'; st.textContent = css; document.head.appendChild(st);

  const F = () => window.FizzStudio;
  const toast = (m, bad) => { try { F().ed.toast(m, bad); } catch (e) { /* */ } };
  const chip = (k, t) => { try { F().ed.setSaveChip(k, t); } catch (e) { /* */ } };
  function title() { const p = F() && F().S.project; const t = (p ? p.name + ' — ' : '') + 'Fizz Studio'; document.title = t; N.setTitle(t); }

  async function thumb(p, force) {
    if (thumbBusy || !file || (!force && Date.now() - lastThumb < 90000)) return;
    thumbBusy = true; lastThumb = Date.now();
    try { const url = F().ed.snapTemplate(p); if (url) await N.writeThumb(file, url); } catch (e) { console.warn('thumbnail', e); }
    thumbBusy = false;
  }

  window.FizzDesktop = {
    file: () => file,
    async boot() {
      const Studio = F();
      try {
        if (q.get('new')) {
          const T = Fizz.Templates.list.find(t => t.id === q.get('new')) || Fizz.Templates.list.find(t => t.id === 'empty') || Fizz.Templates.list[0];
          const p = T.build(); p.name = q.get('name') || p.name;
          Studio.loadProject(p); projectId = Studio.S.project.id;
          history.replaceState(null, '', location.pathname + '?' + new URLSearchParams({ desktop: '1', file }).toString());
          await Studio.autosave(); thumb(Studio.S.project, true);
        } else {
          const p = JSON.parse(await N.readProject(file));
          if (!p || !Array.isArray(p.scenes)) throw new Error('not a project');
          Studio.loadProject(p); projectId = Studio.S.project.id;
          if (!lastThumb) setTimeout(() => thumb(Studio.S.project, true), 1500);
        }
      } catch (e) {
        console.error(e);
        toast('Couldn\'t open that project file. It may be damaged; try a copy from its Backups folder.', true);
        N.openHub(); return false;
      }
      document.getElementById('hub').hidden = true;
      title(); chip('', 'Saved to disk');
      addButtons();
      return true;
    },
    async saved(p) {
      if (!file) return;
      try {
        // the File › Open command loaded a different project into this window: give it its own folder
        if (projectId && p.id !== projectId) { file = await N.saveAsNew(p.name); projectId = p.id; history.replaceState(null, '', location.pathname + '?' + new URLSearchParams({ desktop: '1', file }).toString()); lastThumb = 0; }
        await N.writeProject(file, JSON.stringify(p), p.name);
        chip('', 'Saved to disk'); title(); thumb(p);
      } catch (e) { chip('warn', 'Could not save to disk'); console.error(e); }
    },
    showHub() { N.openHub(); }
  };

  function addButtons() {
    const bar = document.querySelector('.topbar'); if (!bar || bar.querySelector('.fzd-hub')) return;
    const b = document.createElement('button'); b.className = 'fzd-hub'; b.title = 'Back to the Hub (Ctrl+Shift+H)'; b.textContent = '⌂ Hub';
    b.onclick = () => N.openHub();
    const brand = bar.querySelector('.brand'); if (brand) { brand.after(b); const pro = document.createElement('span'); pro.className = 'fzd-pro'; pro.textContent = 'PRO'; pro.title = 'Desktop edition: Pro graphics and physics are on'; brand.appendChild(pro); }
  }

  // Ctrl+S saves right now (it also saves by itself)
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); e.stopPropagation(); F() && F().autosave().then(() => toast('Saved')); }
  }, true);
  // save before the window closes
  N.onFlush(async () => { const S = F(); if (S && S.S.project) { if (S.S.playing) S.stopPlay(); await S.autosave(); await thumb(S.S.project, true); } });
})();
