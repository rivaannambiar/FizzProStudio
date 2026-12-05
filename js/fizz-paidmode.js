/*!
 * Fizz Studio — 😂 PAID MODE (a meme). Desktop app only. NO REAL MONEY, EVER.
 * When it's on, Fizz pretends almost everything costs "Fizz Bucks" (pretend money): adding objects, templates,
 * components (one-time purchases), playing, exporting, opening a new tab, and sometimes even clicking or pressing keys.
 * Fake plans, a fake wallet, fake card screens (nothing can be typed into them), fake transactions and notifications.
 * Sponsor codes give a discount for a while; the dev panel (password) makes new codes.
 * Turn it on/off: Tools › Paid Mode (meme). When it's off it stays off, apart from a rare "pls 🥺" that you can silence forever.
 */
(function () {
  'use strict';
  const N = window.fizzNative;
  if (!N || !N.isDesktop) return; // desktop only
  const Fizz = window.Fizz = window.Fizz || {};
  const KEY = 'fizz:paidmode';
  const DEV_HASH = '5591ce995fa32af7a0efe572b5f077f8763f7510532f56127517a8c2e49f9663';
  const DEV_EMAIL = 'ronaldbiliusweaslbee@gmail.com';
  const CODE_SALT = 'fizz-sponsor-v1:bubble-post';
  const PLANS = {
    free: { name: 'Free (lol)', price: 0, rank: 0, perks: ['Looking at the editor', 'Breathing'] },
    plus: { name: 'Fizz Plus', price: 99, rank: 1, perks: ['Add objects', 'Choose templates', 'Press Play'] },
    pro: { name: 'Fizz Pro Max', price: 299, rank: 2, perks: ['Everything in Plus', 'Export games', 'All components', 'Open in a new tab'] },
    ultra: { name: 'Fizz ULTRA Deluxe Gold', price: 999, rank: 3, perks: ['Everything in Pro Max', 'No click tax', 'No keyboard tax', 'Fewer begging pop-ups (maybe)'] }
  };
  const ONE_TIME = { component: 49, newtab: 199, template: 29 };
  /* ---------------- saved state ---------------- */
  const blank = () => ({ on: false, plan: 'free', renewAt: 0, bucks: 1000, owned: {}, tx: [], code: null, neverBeg: false, devCodes: [], dev: false });
  let S = blank();
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* */ } };
  addEventListener('storage', e => { if (e.key === KEY) { try { S = Object.assign(blank(), JSON.parse(e.newValue || '{}')); } catch (er) { /* */ } } });
  const rank = () => (PLANS[S.plan] || PLANS.free).rank;
  const discount = () => (S.code && S.code.until > Date.now()) ? S.code.pct : 0;
  const price = p => Math.max(0, Math.round(p * (100 - discount()) / 100));
  const fb = n => n.toLocaleString() + ' FB';
  function charge(amount, what) {
    amount = price(amount);
    if (S.bucks < amount) return false;
    S.bucks -= amount; S.tx.unshift({ t: Date.now(), what, amount: -amount }); S.tx = S.tx.slice(0, 60); save();
    notify('💸 Payment successful', what + ': -' + fb(amount) + ' (pretend money)');
    return true;
  }
  function earn(amount, what) { S.bucks += amount; S.tx.unshift({ t: Date.now(), what, amount }); S.tx = S.tx.slice(0, 60); save(); }

  /* ---------------- looks ---------------- */
  const CSS = `
.pm-scrim{position:fixed;inset:0;z-index:200000;background:#0b0610cc;display:grid;place-items:center;font:700 14px/1.45 Nunito,system-ui,sans-serif;color:#2a1a40;animation:pmIn .2s}
@keyframes pmIn{from{opacity:0}}@keyframes pmPop{from{transform:scale(.7) rotate(-3deg)}}@keyframes pmWig{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}}
.pm{width:min(560px,94vw);max-height:92vh;overflow:auto;background:linear-gradient(160deg,#fff8e7,#ffe3f1);border:5px solid #2a1a40;border-radius:26px;padding:18px 22px;box-shadow:0 12px 0 #2a1a40,0 30px 80px #000a;animation:pmPop .3s cubic-bezier(.2,1.6,.4,1)}
.pm h2{margin:0;font:400 32px 'Lilita One',Nunito,sans-serif;color:#e8365d;line-height:1.1}.pm p{margin:8px 0}
.pm .meme{display:inline-block;background:#2a1a40;color:#ffd23f;border-radius:99px;padding:2px 10px;font-size:11px;letter-spacing:.5px}
.pm-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:12px}
.pm-b{border:3px solid #2a1a40;border-radius:14px;padding:8px 14px;font:400 18px 'Lilita One',Nunito,sans-serif;cursor:pointer;background:#fff;color:#2a1a40;box-shadow:0 4px 0 #2a1a40}.pm-b:active{transform:translateY(3px);box-shadow:0 1px 0 #2a1a40}
.pm-b.go{background:#3ddc84}.pm-b.gold{background:#ffd23f;animation:pmWig 1.2s infinite}.pm-b.sm{font-size:14px;padding:5px 10px}.pm-b.no{background:#eee;font-size:13px}
.pm-plans{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0}
.pm-plan{background:#fff;border:3px solid #2a1a40;border-radius:16px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit}.pm-plan:hover{background:#fff4c2}
.pm-plan b{display:block;font:400 20px 'Lilita One',sans-serif}.pm-plan .pr{color:#e8365d;font:400 22px 'Lilita One',sans-serif}.pm-plan ul{margin:4px 0 0;padding-left:18px;font-size:12.5px}.pm-plan.cur{outline:4px solid #3ddc84}
.pm-card{width:300px;height:180px;margin:10px auto;border-radius:18px;background:linear-gradient(135deg,#7b5cff,#ff5a8a);color:#fff;padding:16px;position:relative;box-shadow:0 8px 20px #0005;font:800 15px 'JetBrains Mono',monospace}
.pm-card .chip{width:42px;height:30px;border-radius:6px;background:#ffd23f;margin:8px 0 18px}.pm-card .no{font-size:19px;letter-spacing:2px}.pm-card .nm{position:absolute;left:16px;bottom:14px;font-size:12px}.pm-card .bk{position:absolute;right:16px;top:14px;font:400 18px 'Lilita One',sans-serif}
.pm-field{display:block;width:100%;border:3px solid #2a1a40;border-radius:12px;padding:8px 10px;font:800 15px Nunito,sans-serif;background:#fff;color:#2a1a40;margin:6px 0}
.pm-tx{max-height:180px;overflow:auto;background:#fff;border:3px solid #2a1a40;border-radius:14px;padding:6px 10px;font-size:13px}.pm-tx div{display:flex;justify-content:space-between;border-bottom:1px dashed #ccc;padding:3px 0}
.pm-bar{height:14px;border:3px solid #2a1a40;border-radius:99px;background:#fff;overflow:hidden;margin:10px 0}.pm-bar i{display:block;height:100%;width:0;background:#3ddc84;transition:width .3s}
.pm-wallet{position:fixed;right:14px;bottom:14px;z-index:199999;border:3px solid #2a1a40;border-radius:999px;background:#ffd23f;padding:6px 14px;font:400 18px 'Lilita One',Nunito,sans-serif;color:#2a1a40;cursor:pointer;box-shadow:0 4px 0 #2a1a40}
.pm-notes{position:fixed;right:14px;top:60px;z-index:200001;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.pm-note{width:290px;background:#fff;border:3px solid #2a1a40;border-radius:14px;padding:8px 12px;font:700 13px Nunito,sans-serif;color:#2a1a40;box-shadow:0 5px 0 #2a1a40;animation:pmPop .3s}.pm-note b{display:block;font:400 16px 'Lilita One',sans-serif;color:#e8365d}`;
  let styled = false;
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v); } for (const c of kids.flat()) if (c != null && c !== false) e.append(c); return e; };
  function style() { if (!styled) { document.head.append(el('style', { text: CSS })); styled = true; } }
  let open = null;
  function modal(build) {
    style(); if (open) open.remove();
    const box = el('div', { class: 'pm' }), sc = el('div', { class: 'pm-scrim', 'data-pm': '1' }, box);
    const close = () => { sc.remove(); if (open === sc) open = null; };
    document.body.append(sc); open = sc; build(box, close); return close;
  }
  let notes = null;
  function notify(title, text) {
    style(); if (!notes) { notes = el('div', { class: 'pm-notes' }); document.body.append(notes); }
    const n = el('div', { class: 'pm-note' }, el('b', { text: title }), text); notes.append(n); setTimeout(() => n.remove(), 4200);
    try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(title, { body: text }); } catch (e) { /* */ }
  }
  const tag = () => el('span', { class: 'meme', text: 'MEME · PRETEND MONEY · NOTHING IS REAL' });

  /* ---------------- screens ---------------- */
  function paywall(reason, opts) {
    opts = opts || {};
    modal((box, close) => {
      const lines = ['This feature is for paying customers only 😔', 'Your free trial ended 0 seconds ago.', 'Imagine not having Fizz Pro Max 💀', 'Upgrade now and get 0% off!', 'Our servers need snacks 🍕'];
      box.append(tag(), el('h2', { text: '🔒 ' + reason }), el('p', { text: lines[Math.floor(Math.random() * lines.length)] }),
        el('p', { text: 'Wallet: ' + fb(S.bucks) + (discount() ? ' · sponsor discount ' + discount() + '% off!' : '') }));
      const row = el('div', { class: 'pm-row' });
      if (opts.oneTime) row.append(el('button', { class: 'pm-b go', text: 'Buy once: ' + fb(price(opts.oneTime)), onclick: () => { if (charge(opts.oneTime, 'One-time: ' + reason)) { S.owned[opts.id] = true; save(); close(); celebrate('Unlocked! Click it again 😎'); } else broke(); } }));
      row.append(el('button', { class: 'pm-b gold', text: '⭐ See plans', onclick: plans }), el('button', { class: 'pm-b no', text: 'Cry 😭', onclick: close }));
      box.append(row);
    });
  }
  function celebrate(msg) { modal((box, close) => { box.append(tag(), el('h2', { text: '🎉 ' + msg }), el('div', { class: 'pm-row' }, el('button', { class: 'pm-b go', text: 'Yay', onclick: close }))); setTimeout(close, 2200); }); }
  function broke() { modal((box, close) => { box.append(tag(), el('h2', { text: '📉 Not enough Fizz Bucks' }), el('p', { text: 'You have ' + fb(S.bucks) + '. Skill issue.' }), el('div', { class: 'pm-row' }, el('button', { class: 'pm-b', text: '📺 Watch an ad (+100)', onclick: ad }), el('button', { class: 'pm-b go', text: '💳 Add funds', onclick: card }), el('button', { class: 'pm-b no', text: 'Close', onclick: close }))); }); }
  function plans() {
    modal((box, close) => {
      box.append(tag(), el('h2', { text: '⭐ Choose your plan' }), el('p', { text: 'Billed every 3 minutes, because why not.' + (discount() ? ' Sponsor code: ' + discount() + '% off!' : '') }));
      const g = el('div', { class: 'pm-plans' });
      for (const [id, p] of Object.entries(PLANS)) g.append(el('button', { class: 'pm-plan' + (S.plan === id ? ' cur' : ''), onclick: () => { if (id === 'free') { S.plan = 'free'; save(); close(); notify('😢 Plan cancelled', 'You are now on Free (lol).'); return; } if (charge(p.price, 'Subscribed to ' + p.name)) { S.plan = id; S.renewAt = Date.now() + 180000; save(); close(); celebrate('Welcome to ' + p.name + '!'); } else broke(); } },
        el('b', { text: p.name }), el('span', { class: 'pr', text: p.price ? fb(price(p.price)) + ' / 3 min' : 'FREE' }), el('ul', null, p.perks.map(x => el('li', { text: x })))));
      box.append(g, el('div', { class: 'pm-row' }, el('button', { class: 'pm-b sm', text: '🌐 Compare plans online', onclick: () => web('plans') }), el('button', { class: 'pm-b sm', text: '👛 Wallet', onclick: wallet }), el('button', { class: 'pm-b no', text: 'Close', onclick: close })));
    });
  }
  function ad() {
    modal((box, close) => {
      const ads = ['🧃 DRINK JUICE. It is wet.', '🦷 Brush your teeth. 4 out of 5 teeth agree.', '🛏️ Beds: now with sleeping included.', '🐸 Frogs: they jump, just like your games.', '🍕 Pizza. You know you want it.'];
      const bar = el('i'), skip = el('button', { class: 'pm-b sm', text: 'Skip ad in 5…', disabled: 'true' });
      box.append(tag(), el('h2', { text: '📺 AD' }), el('p', { style: 'font:400 26px Lilita One,sans-serif;text-align:center;padding:20px 0', text: ads[Math.floor(Math.random() * ads.length)] }), el('div', { class: 'pm-bar' }, bar), el('div', { class: 'pm-row' }, skip));
      let t = 0; const iv = setInterval(() => { t++; bar.style.width = (t * 20) + '%'; skip.textContent = t < 5 ? 'Skip ad in ' + (5 - t) + '…' : 'Collect 100 FB'; if (t >= 5) { clearInterval(iv); skip.removeAttribute('disabled'); skip.className = 'pm-b go'; skip.onclick = () => { earn(100, 'Watched an ad'); close(); notify('🤑 +100 FB', 'Thanks for watching!'); }; } }, 1000);
    });
  }
  /** the pretend card screen: nothing can be typed, it's a joke card */
  function card() {
    modal((box, close) => {
      const packs = [[500, 'Snack pack'], [2000, 'Big pack'], [99999, 'Whale pack 🐋']];
      let pick = packs[0];
      const sel = el('select', { class: 'pm-field' }, packs.map(([n, t]) => el('option', { value: n, text: t + ': ' + fb(n) })));
      sel.onchange = () => { pick = packs.find(p => p[0] === +sel.value); };
      box.append(tag(), el('h2', { text: '💳 Add Fizz Bucks' }),
        el('div', { class: 'pm-card' }, el('div', { class: 'bk', text: 'FIZZ BANK' }), el('div', { class: 'chip' }), el('div', { class: 'no', text: '1234 5678 NOPE 0000' }), el('div', { class: 'nm', text: 'PRETEND MCPRETENDFACE · 99/99' })),
        el('p', { style: 'text-align:center;font-size:12px', text: '⚠️ This is a joke card. Never type a real card number into anything without a grown-up.' }), sel,
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b sm', text: '🌐 Pay in browser', onclick: () => web('checkout', pick[0]) }), el('button', { class: 'pm-b no', text: 'Cancel', onclick: close }), el('button', { class: 'pm-b go', text: 'Pay', onclick: () => processing(pick, close) })));
    });
  }
  function processing(pick) {
    modal((box, close) => {
      const bar = el('i'), msg = el('p', { text: 'Contacting the bank…' });
      box.append(tag(), el('h2', { text: '⏳ Processing payment' }), el('div', { class: 'pm-bar' }, bar), msg);
      const steps = ['Contacting the bank…', 'Asking the bank nicely…', 'Bank is thinking 🤔', 'Counting pretend coins…', 'Almost there…'];
      let i = 0; const iv = setInterval(() => { i++; bar.style.width = (i * 20) + '%'; msg.textContent = steps[Math.min(i, steps.length - 1)]; if (i >= 5) { clearInterval(iv); done(); } }, 700);
      function done() {
        const fails = ['Card declined: it is made of cardboard 📦', 'Declined: the bank is on lunch break 🥪', 'Declined: too much money, even for us 💀'];
        box.innerHTML = '';
        if (Math.random() < 0.35) box.append(tag(), el('h2', { text: '❌ Payment failed' }), el('p', { text: fails[Math.floor(Math.random() * fails.length)] }), el('div', { class: 'pm-row' }, el('button', { class: 'pm-b', text: 'Try again', onclick: () => processing(pick) }), el('button', { class: 'pm-b no', text: 'Give up', onclick: close })));
        else { earn(pick[0], 'Added funds (' + pick[1] + ')'); box.append(tag(), el('h2', { text: '✅ +' + fb(pick[0]) }), el('p', { text: 'Receipt #' + Math.floor(Math.random() * 1e9) + ' · Paid with: imagination' }), el('div', { class: 'pm-row' }, el('button', { class: 'pm-b go', text: 'Nice', onclick: close }))); notify('🏦 Fizz Bank', 'Pretend payment received: +' + fb(pick[0])); }
      }
    });
  }
  async function web(page, amount) {
    try { const info = await N.info(); N.openExternal(info.site + 'paid-mode.html#' + page + (amount ? '-' + amount : '')); } catch (e) { /* */ }
  }
  function wallet() {
    modal((box, close) => {
      const tx = el('div', { class: 'pm-tx' }, S.tx.length ? S.tx.map(t => el('div', null, el('span', { text: new Date(t.t).toLocaleTimeString() + ' · ' + t.what }), el('b', { style: 'color:' + (t.amount < 0 ? '#e8365d' : '#1c9a55'), text: (t.amount > 0 ? '+' : '') + t.amount }))) : el('div', { text: 'No transactions yet. Suspicious.' }));
      const code = el('input', { class: 'pm-field', placeholder: 'Sponsor code, like PIZZA-50-7D-ABC123', autocomplete: 'off', spellcheck: 'false' });
      const out = el('p', { text: S.code && S.code.until > Date.now() ? '🎟️ ' + S.code.name + ': ' + S.code.pct + '% off until ' + new Date(S.code.until).toLocaleString() : '' });
      box.append(tag(), el('h2', { text: '👛 Wallet: ' + fb(S.bucks) }), el('p', { text: 'Plan: ' + PLANS[S.plan].name }), tx,
        el('p', { text: 'Have a sponsor code?' }), code, out,
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b sm', text: '🛠️ Dev', onclick: dev }), el('button', { class: 'pm-b sm', text: '🎟️ Use code', onclick: async () => { const r = await redeem(code.value); out.textContent = r; } }), el('button', { class: 'pm-b sm', text: '📺 Ad', onclick: ad }), el('button', { class: 'pm-b sm go', text: '💳 Add funds', onclick: card }), el('button', { class: 'pm-b sm', text: '⭐ Plans', onclick: plans }), el('button', { class: 'pm-b no', text: 'Close', onclick: close })));
    });
  }
  /* ---------------- sponsor codes: NAME-PERCENT-TIME-CHECK, e.g. PIZZA-50-7D-1A2B3C ---------------- */
  async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function makeCode(name, pct, dur) { name = String(name).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || 'SPONSOR'; pct = Math.max(1, Math.min(100, pct | 0)); return `${name}-${pct}-${dur}-${(await sha(CODE_SALT + '|' + name + '|' + pct + '|' + dur)).slice(0, 6).toUpperCase()}`; }
  const durMs = d => { const m = /^(\d{1,4})([MHD])$/.exec(d); return m ? +m[1] * { M: 60000, H: 3600000, D: 86400000 }[m[2]] : 0; };
  async function redeem(text) {
    const m = /^([A-Z0-9]{1,16})-(\d{1,3})-(\d{1,4}[MHD])-([0-9A-F]{6})$/.exec(String(text).trim().toUpperCase());
    if (!m || (await makeCode(m[1], +m[2], m[3])) !== m[0]) return '❌ That code is fake (and not the funny kind).';
    if ((S.usedCodes || []).includes(m[0])) return '⏰ You already used that code.';
    S.code = { name: m[1], pct: +m[2], until: Date.now() + durMs(m[3]) }; S.usedCodes = (S.usedCodes || []).concat(m[0]); save();
    notify('🎟️ Sponsor code!', m[2] + '% off everything for ' + m[3].replace('M', ' minutes').replace('H', ' hours').replace('D', ' days'));
    return '✅ ' + m[1] + ': ' + m[2] + '% off until ' + new Date(S.code.until).toLocaleString();
  }
  /** a new dev password for this computer (only its fingerprint is kept, never the password itself) */
  function changePw() {
    modal((box, close) => {
      const a = el('input', { class: 'pm-field', type: 'password', placeholder: 'New password (8+ letters)', autocomplete: 'new-password' }), b = el('input', { class: 'pm-field', type: 'password', placeholder: 'Type it again', autocomplete: 'new-password' }), out = el('p');
      box.append(tag(), el('h2', { text: '🔑 New dev password' }), el('p', { text: 'This changes the password on this computer. Write it down somewhere safe!' }), a, b, out,
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b no', text: 'Cancel', onclick: dev }), el('button', { class: 'pm-b go', text: 'Save', onclick: async () => {
          if (a.value.length < 8) { out.textContent = '❌ Make it at least 8 letters long.'; return; }
          if (a.value !== b.value) { out.textContent = '❌ The two passwords are different.'; return; }
          S.devHash = await sha(a.value.trim()); save(); notify('🔑 Password changed', 'Use the new one next time.'); dev();
        } })));
    });
  }
  function dev() {
    modal((box, close) => {
      if (!S.dev) {
        const pw = el('input', { class: 'pm-field', type: 'password', placeholder: 'Dev password', autocomplete: 'off' }), out = el('p');
        box.append(tag(), el('h2', { text: '🛠️ Dev panel' }), el('p', { text: 'Want to make sponsor codes? Email ' + DEV_EMAIL + ' and ask for the dev password.' }), pw, out,
          el('div', { class: 'pm-row' }, el('button', { class: 'pm-b no', text: 'Close', onclick: close }), el('button', { class: 'pm-b go', text: 'Unlock', onclick: async () => { if (await sha(pw.value.trim()) === (S.devHash || DEV_HASH)) { S.dev = true; save(); dev(); } else out.textContent = '❌ Wrong password. Nice try 😏'; } })));
        return;
      }
      const name = el('input', { class: 'pm-field', placeholder: 'Code name, like PIZZA', autocomplete: 'off' }), pct = el('input', { class: 'pm-field', type: 'number', min: '1', max: '100', value: '50' });
      const n = el('input', { class: 'pm-field', type: 'number', min: '1', max: '9999', value: '7' }), unit = el('select', { class: 'pm-field' }, el('option', { value: 'D', text: 'days' }), el('option', { value: 'H', text: 'hours' }), el('option', { value: 'M', text: 'minutes' }));
      const list = el('div', { class: 'pm-tx' }); const draw = () => { list.innerHTML = ''; if (!S.devCodes.length) list.append(el('div', { text: 'No codes yet.' })); for (const c of S.devCodes) list.append(el('div', null, el('b', { text: c.code }), el('button', { class: 'pm-b sm', text: 'Copy', onclick: () => navigator.clipboard && navigator.clipboard.writeText(c.code) }))); };
      draw();
      box.append(tag(), el('h2', { text: '🛠️ Dev panel' }), el('p', { text: 'Make a sponsor code. Anyone who types it gets the discount for the time you choose (from when they use it).' }),
        name, el('p', { text: '% off' }), pct, el('p', { text: 'Lasts for' }), el('div', { style: 'display:flex;gap:6px' }, n, unit),
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b go', text: '➕ Make code', onclick: async () => { const c = await makeCode(name.value, +pct.value, Math.max(1, Math.min(9999, +n.value | 0)) + unit.value); S.devCodes.unshift({ code: c, at: Date.now() }); save(); draw(); } })),
        el('p', { text: 'Your codes:' }), list,
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b sm', text: '🤑 +1,000,000 FB', onclick: () => { earn(1000000, 'Dev money printer'); notify('🖨️ Brrr', '+1,000,000 FB'); } }), el('button', { class: 'pm-b sm', text: '🔑 Change password', onclick: changePw }), el('button', { class: 'pm-b sm', text: '🔒 Lock dev panel', onclick: () => { S.dev = false; save(); close(); } }), el('button', { class: 'pm-b no', text: 'Close', onclick: close })));
    });
  }

  /* ---------------- the paywalls ---------------- */
  const has = (need, id) => rank() >= need || (id && S.owned[id]);
  const text = b => ((b.querySelector('span:not(.i)') || b).childNodes[0] || {}).textContent || b.textContent || '';
  function rule(target) {
    if (target.closest('[data-pm]') || target.closest('.pm-wallet')) return null;
    const mi = target.closest('.menu .mi');
    if (mi) {
      const menu = mi.closest('.menu'), label = text(mi).trim();
      if (menu.querySelector('.search input[placeholder="Search components"]')) { const id = 'comp:' + label; return has(2, id) ? null : { reason: 'Adding the "' + label + '" component', oneTime: ONE_TIME.component, id }; }
      if ([...menu.querySelectorAll('.mhead')].some(h => h.textContent === 'Shapes')) return has(1) ? null : { reason: 'Adding objects' };
      if (label === 'Play in a new tab') return has(2, 'newtab') ? null : { reason: 'Opening in a new tab', oneTime: ONE_TIME.newtab, id: 'newtab' };
      if (label === 'Export game' || label === 'Download as app') return has(2) ? null : { reason: 'Exporting games' };
      return null;
    }
    const b = target.closest('button'); if (!b) return null;
    if (b.title === 'Play in a new tab') return has(2, 'newtab') ? null : { reason: 'Opening in a new tab', oneTime: ONE_TIME.newtab, id: 'newtab' };
    if (b.id === 'play-btn' && /Play/.test(b.textContent)) return has(1) ? null : { reason: 'Playing games' };
    if (b.classList.contains('tpl') || /^Create project$/.test(b.textContent.trim())) return has(1, 'templates') ? null : { reason: 'Choosing a template', oneTime: ONE_TIME.template, id: 'templates' };
    return null;
  }
  function onClick(e) {
    if (!S.on || !e.isTrusted) return;
    const r = rule(e.target);
    if (r) { e.preventDefault(); e.stopImmediatePropagation(); paywall(r.reason, r); return; }
    // the click tax
    if (rank() < 3 && !e.target.closest('[data-pm]') && Math.random() < 0.02) { e.preventDefault(); e.stopImmediatePropagation(); paywall('That click', { oneTime: 1, id: 'click-' + Date.now() }); }
  }
  addEventListener('click', onClick, true);
  addEventListener('keydown', e => {
    if (!S.on || !e.isTrusted || rank() >= 3 || open || e.key === 'Escape' || e.repeat || Math.random() > 0.03) return;
    e.preventDefault(); e.stopImmediatePropagation();
    paywall('Pressing "' + (e.key.length === 1 ? e.key.toUpperCase() : e.key) + '"', { oneTime: 2, id: 'key-' + Date.now() });
  }, true);

  /* ---------------- the wallet button, bills, notifications and begging ---------------- */
  let walletBtn = null;
  function drawWallet() { if (!S.on) { if (walletBtn) walletBtn.remove(); walletBtn = null; return; } style(); if (!walletBtn) { walletBtn = el('button', { class: 'pm-wallet', onclick: wallet }); document.body.append(walletBtn); } walletBtn.textContent = '💸 ' + fb(S.bucks) + (discount() ? ' · ' + discount() + '% off' : ''); }
  const FAKE = [['🎉 Someone in Ohio', 'just bought Fizz ULTRA Deluxe Gold'], ['📈 Fizz Bucks', 'are up 420% today'], ['🧾 Reminder', 'Your free trial of breathing ends soon'], ['👀 Limited offer', 'Fizz Pro Max is 0% off for the next 5 seconds'], ['🐋 A whale', 'bought 99,999 FB. Be like the whale.']];
  setInterval(() => {
    drawWallet();
    if (!S.on) return;
    if (S.plan !== 'free' && S.renewAt && Date.now() > S.renewAt) {
      const p = PLANS[S.plan]; if (charge(p.price, 'Renewed ' + p.name)) S.renewAt = Date.now() + 180000; else { notify('😱 Subscription cancelled', 'Not enough Fizz Bucks for ' + p.name); S.plan = 'free'; } save();
    }
    if (Math.random() < 0.015) { const f = FAKE[Math.floor(Math.random() * FAKE.length)]; notify(f[0], f[1]); }
    if (S.plan !== 'ultra' && !open && Math.random() < 0.002) plans();
    // "bug me constantly": a begging pop-up every 20 seconds (only if you switched it on)
    if (S.nag && !open && Date.now() - lastNag > 20000) { lastNag = Date.now(); beg(); }
  }, 2000);
  let lastNag = Date.now();
  function beg() {
    const asks = [['🥺 pls subscribe', 'Just one tiny subscription. For me. Please.'], ['😭 we are so broke', 'Our pretend servers are running on 2 potatoes.'], ['💸 UPGRADE NOW', 'Fizz ULTRA Deluxe Gold: now with 0% more gold!'], ['👀 still on Free?', 'Your friends all have Fizz Pro Max (not really).'], ['📢 LIMITED OFFER', 'Ends in 20 seconds. Then starts again in 20 seconds.']];
    const a = asks[Math.floor(Math.random() * asks.length)];
    modal((box, close) => box.append(tag(), el('h2', { text: a[0] }), el('p', { text: a[1] }),
      el('div', { class: 'pm-row' }, el('button', { class: 'pm-b no', text: 'Stop bugging me', onclick: () => { S.nag = false; save(); close(); notify('😌 Okay okay', 'No more pop-ups every 20 seconds.'); } }), el('button', { class: 'pm-b', text: 'No 😤', onclick: close }), el('button', { class: 'pm-b gold', text: '⭐ Plans', onclick: plans }))));
  }
  function setNag(on) { S.nag = !!on; save(); lastNag = Date.now(); }
  // when it's OFF: once in a while (not often), it asks to be turned on. "Never ask again" really stops it.
  if (!S.on && !S.neverBeg) setTimeout(() => {
    if (S.on || S.neverBeg || open || Math.random() > 0.5) return;
    modal((box, close) => {
      box.append(tag(), el('h2', { text: '🥺 pls turn on Paid Mode' }), el('p', { text: 'Our pretend shareholders are pretend crying. Just one little subscription? For the memes?' }),
        el('div', { class: 'pm-row' }, el('button', { class: 'pm-b no', text: 'Never ask again', onclick: () => { S.neverBeg = true; save(); close(); } }), el('button', { class: 'pm-b', text: 'No 😤', onclick: close }), el('button', { class: 'pm-b gold', text: 'Turn it on 🤑', onclick: () => { close(); toggle(true); } })));
    });
  }, (15 + Math.random() * 30) * 60000);
  function toggle(on) {
    S.on = on === undefined ? !S.on : !!on; save(); drawWallet();
    if (S.on) { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* */ } celebrate('Paid Mode is ON 💸 (it\'s a meme, nothing is real)'); }
    else notify('😌 Paid Mode is off', 'Everything is free again.');
  }
  drawWallet();
  // turned on and off in the Hub: Settings › Paid Mode (meme)
  Fizz.PaidMode = { toggle, wallet, plans, setNag, get nag() { return !!S.nag; }, get on() { return S.on; }, _makeCode: makeCode, _redeem: redeem };
})();
