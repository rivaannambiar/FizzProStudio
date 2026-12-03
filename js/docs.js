/* Fizz Studio docs: navigation, code coloring, copy buttons, and the command reference. */
(function () {
  'use strict';
  const PAGES = [
    ['Learn', [['index.html', 'Start here'], ['language.html', 'The Fizz language'], ['physics.html', 'Physics & movement'], ['school-game.html', 'Tutorial: the school game'], ['tutorial.html', 'The complete tutorial']]],
    ['Look up', [['reference.html', 'Every command']]],
    ['Go further', [['gameplay-kit.html', 'Gameplay kit (no code)'], ['tools.html', 'Studio tools'], ['multiplayer.html', 'Multiplayer & web APIs'], ['threejs.html', 'Using Three.js'], ['assets.html', 'Models, Unity packages & publishing']]]
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const logo = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="16" fill="#ff4f5a"/><path d="M22 46V18h21v6H29v6h12v6H29v10z" fill="#fff7ec"/><circle cx="47" cy="44" r="5" fill="#ffd23f"/><circle cx="52" cy="33" r="3" fill="#5cc8ff"/><circle cx="44" cy="53" r="2.5" fill="#9be564"/></svg>';

  // top bar
  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `<div class="topbar-in"><a class="logo" href="index.html">${logo}Fizz<span>Studio</span><small>Docs</small></a><span class="sp"></span><button class="theme-btn" type="button" id="theme-btn">Light / dark</button><a class="open-btn" href="../community.html" style="background:#7b5cff;box-shadow:0 3px 0 #4a36a8">Community</a><a class="open-btn" href="../index.html">Open the studio</a></div>`;
  document.body.prepend(bar);
  const tb = document.getElementById('theme-btn');
  try { const t = localStorage.getItem('fizz-docs-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* storage blocked */ }
  tb.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('fizz-docs-theme', document.documentElement.dataset.theme); } catch (e) { /* storage blocked */ }
  });

  // side nav
  const side = document.querySelector('.side');
  if (side) {
    const nav = document.createElement('nav');
    for (const [grp, list] of PAGES) {
      const g = document.createElement('div'); g.className = 'grp'; g.textContent = grp; nav.appendChild(g);
      for (const [href, label] of list) { const a = document.createElement('a'); a.href = href; a.textContent = label; if (href === here) a.className = 'on'; nav.appendChild(a); }
    }
    side.appendChild(nav);
  }
  // prev / next
  const flat = PAGES.flatMap(p => p[1]);
  const idx = flat.findIndex(p => p[0] === here);
  const art = document.querySelector('article');
  if (art && idx >= 0) {
    const nx = document.createElement('div'); nx.className = 'next';
    if (idx > 0) nx.innerHTML += `<a href="${flat[idx - 1][0]}"><small>Previous</small>${flat[idx - 1][1]}</a>`;
    if (idx < flat.length - 1) nx.innerHTML += `<a class="n" href="${flat[idx + 1][0]}"><small>Next</small>${flat[idx + 1][1]}</a>`;
    art.appendChild(nx);
    const ft = document.createElement('footer'); ft.textContent = 'Fizz Studio is free and open source. Built on Three.js and cannon-es.'; art.appendChild(ft);
  }

  // code coloring
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const FIZZ_KW = new Set('when end if else elif while repeat forever for each in function return break continue and or not is global every then until times from to step seconds second'.split(' '));
  const FIZZ_ATOM = new Set('true false yes no nothing'.split(' '));
  const FIZZ_VAL = new Set('me other delta time player camera pi key mouseX mouseY'.split(' '));
  const FIZZ_EV = new Set('start update clicked touch leave key pressed released mouse message interact'.split(' '));
  let builtins = new Set();
  if (window.Fizz && Fizz.Docs) builtins = new Set(Fizz.Docs.commandNames().map(n => n.toLowerCase()).concat(Object.keys((Fizz.Lang && Fizz.Lang.FUNCS) || {})));
  function hlFizz(src) {
    return src.split('\n').map(line => {
      let out = '', i = 0, afterWhen = false;
      while (i < line.length) {
        const rest = line.slice(i);
        let m;
        if ((m = rest.match(/^(#|\/\/).*/))) { out += `<span class="t-c">${esc(m[0])}</span>`; break; }
        if ((m = rest.match(/^("([^"\\]|\\.)*"?|'([^'\\]|\\.)*'?)/))) {
          out += '<span class="t-s">' + esc(m[0]).replace(/\{[^}]*\}/g, x => `<span class="t-i">${x}</span>`) + '</span>'; i += m[0].length; continue;
        }
        if ((m = rest.match(/^\d+(\.\d+)?/))) { out += `<span class="t-n">${m[0]}</span>`; i += m[0].length; continue; }
        if ((m = rest.match(/^[A-Za-z_]\w*/))) {
          const w = m[0], lw = w.toLowerCase();
          let cls = '';
          if (lw === 'when') { cls = 't-k'; afterWhen = true; }
          else if (afterWhen && FIZZ_EV.has(lw)) cls = 't-e';
          else if (FIZZ_KW.has(lw)) cls = 't-k';
          else if (FIZZ_ATOM.has(lw)) cls = 't-a';
          else if (FIZZ_VAL.has(w)) cls = 't-v';
          else if (builtins.has(lw)) cls = 't-b';
          out += cls ? `<span class="${cls}">${w}</span>` : w;
          i += w.length; continue;
        }
        out += esc(line[i]); i++;
      }
      return out;
    }).join('\n');
  }
  const JS_KW = new Set('import from export const let var function return new if else for while of in class extends this true false null undefined async await typeof'.split(' '));
  function hlJS(src) {
    let out = '', i = 0;
    while (i < src.length) {
      const rest = src.slice(i);
      let m;
      if ((m = rest.match(/^\/\/.*/)) || (m = rest.match(/^\/\*[\s\S]*?\*\//)) || (m = rest.match(/^<!--[\s\S]*?-->/))) { out += `<span class="t-c">${esc(m[0])}</span>`; i += m[0].length; continue; }
      if ((m = rest.match(/^("([^"\\\n]|\\.)*"|'([^'\\\n]|\\.)*'|`([^`\\]|\\.)*`)/))) { out += `<span class="t-s">${esc(m[0])}</span>`; i += m[0].length; continue; }
      if ((m = rest.match(/^<\/?[a-zA-Z][\w-]*/))) { out += `<span class="t-k">${esc(m[0])}</span>`; i += m[0].length; continue; }
      if ((m = rest.match(/^\d+(\.\d+)?/))) { out += `<span class="t-n">${m[0]}</span>`; i += m[0].length; continue; }
      if ((m = rest.match(/^[A-Za-z_$][\w$]*/))) { const w = m[0]; out += JS_KW.has(w) ? `<span class="t-k">${w}</span>` : (w === 'THREE' ? `<span class="t-b">${w}</span>` : w); i += w.length; continue; }
      out += esc(src[i]); i++;
    }
    return out;
  }
  function colorAll(root) {
    for (const code of (root || document).querySelectorAll('pre > code')) {
      if (code.dataset.done) continue;
      code.dataset.done = '1';
      const lang = code.className.includes('js') || code.className.includes('html') ? 'js' : (code.className.includes('plain') ? 'plain' : 'fizz');
      const src = code.textContent.replace(/^\n/, '');
      if (lang === 'fizz') code.innerHTML = hlFizz(src); else if (lang === 'js') code.innerHTML = hlJS(src); else code.textContent = src;
      const pre = code.parentElement;
      const b = document.createElement('button'); b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
      b.addEventListener('click', () => {
        const done = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1400); };
        if (navigator.clipboard) navigator.clipboard.writeText(src).then(done).catch(() => { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
      });
      pre.appendChild(b);
    }
  }

  // on-this-page
  const toc = document.querySelector('.toc');
  if (toc && art) {
    const hs = art.querySelectorAll('h2');
    if (hs.length) {
      toc.innerHTML = '<b>On this page</b>';
      hs.forEach((h2, i) => { if (!h2.id) h2.id = h2.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 's' + i; const a = document.createElement('a'); a.href = '#' + h2.id; a.textContent = h2.textContent; toc.appendChild(a); });
    }
  }

  // command reference
  const refRoot = document.getElementById('reference-root');
  if (refRoot && window.Fizz && Fizz.Docs) {
    const D = Fizz.Docs;
    const search = document.getElementById('ref-search');
    const kindLabel = { command: 'command', function: 'gives an answer', value: 'value', property: 'property', keyword: 'keyword' };
    const render = () => {
      const q = (search && search.value || '').trim().toLowerCase();
      refRoot.innerHTML = '';
      const block = (title, blurb, items) => {
        const list = items.filter(it => !q || (it.name + ' ' + it.syntax + ' ' + (it.desc || '')).toLowerCase().includes(q));
        if (!list.length) return;
        const sec = document.createElement('section');
        const h2 = document.createElement('h2'); h2.textContent = title; h2.id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-'); sec.appendChild(h2);
        if (blurb && !q) { const p = document.createElement('p'); p.innerHTML = blurb.replace(/`([^`]+)`/g, '<code>$1</code>'); sec.appendChild(p); }
        for (const it of list) {
          const d = document.createElement('div'); d.className = 'ref-item';
          const h3 = document.createElement('h3'); h3.textContent = it.syntax || it.name;
          if (it.kind && kindLabel[it.kind]) { const sm = document.createElement('small'); sm.textContent = kindLabel[it.kind] + (it.returns ? ': ' + it.returns : ''); h3.appendChild(sm); }
          const p = document.createElement('p'); p.innerHTML = (it.desc || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/`([^`]+)`/g, '<code>$1</code>');
          d.append(h3, p);
          if (it.example) { const pre = document.createElement('pre'); const c = document.createElement('code'); c.textContent = it.example; pre.appendChild(c); d.appendChild(pre); }
          sec.appendChild(d);
        }
        refRoot.appendChild(sec);
      };
      block('Events', 'Events start a block of code when something happens. Every event block ends with `end`.', D.events);
      for (const c of D.categories) block(c.title, c.blurb, c.items);
      block('Keywords', 'The words that shape your code.', D.keywords);
      if (!q) {
        const extra = document.createElement('section');
        extra.innerHTML = '<h2 id="names">Names you can use</h2><h3>Built-in sounds</h3><div class="chips">' + D.sounds.map(s => '<code>' + s + '</code>').join('') + '</div><h3>Built-in music</h3><div class="chips">' + D.music.map(s => '<code>' + s + '</code>').join('') + '</div><h3>Particle effects for burst</h3><div class="chips">' + D.effects.map(s => '<code>' + s + '</code>').join('') + '</div><h3>Skies for setSky</h3><div class="chips">' + D.skies.map(s => '<code>' + s + '</code>').join('') + '</div><h3>Key names</h3><div class="chips">' + D.keyNames.map(s => '<code>' + s + '</code>').join('') + '</div><h3>Colors</h3><p>Use any web color name like <code>"red"</code>, <code>"gold"</code>, <code>"hotpink"</code>, <code>"skyblue"</code>, or a code like <code>"#ff8800"</code>.</p>';
        refRoot.appendChild(extra);
      }
      if (!refRoot.children.length) refRoot.innerHTML = '<p>Nothing matches. Try a shorter word.</p>';
      colorAll(refRoot);
    };
    if (search) search.addEventListener('input', render);
    render();
  }
  colorAll(document);
})();
