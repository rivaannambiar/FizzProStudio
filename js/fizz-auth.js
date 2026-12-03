/*!
 * Fizz Studio — sign-in (Firebase Authentication) shared by the studio,
 * the community page and the play page. Google, email + password, or guest.
 * Uses your own free Firebase project. Free and open source (MIT).
 */
(function (root) {
'use strict';
const VER = '10.12.2';
const A = root.FizzAuth = { user: null, ready: false, cfg: null, listeners: [], _auth: null, _mods: null };
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('fizz:' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('fizz:' + k, JSON.stringify(v)); } catch (e) { /* */ } } };

/** Read the "firebaseConfig = { ... }" snippet from the Firebase console (or an object). */
A.parse = function (text) {
  if (text && typeof text === 'object') return text.apiKey ? text : null;
  const s = String(text || ''); const get = k => { const m = s.match(new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']')); return m ? m[1] : ''; };
  const cfg = { apiKey: get('apiKey'), authDomain: get('authDomain'), projectId: get('projectId'), databaseURL: get('databaseURL'), appId: get('appId') };
  if (!cfg.apiKey) return null; if (!cfg.authDomain && cfg.projectId) cfg.authDomain = cfg.projectId + '.firebaseapp.com';
  return cfg;
};
A.config = () => A.cfg || LS.get('fbconfig');
A.saveConfig = cfg => { A.cfg = cfg; LS.set('fbconfig', cfg); };
A.db = () => { const c = A.config(); return c && c.databaseURL ? c.databaseURL.replace(/\/+$/, '') : ''; };
A.onChange = fn => { A.listeners.push(fn); if (A.ready) fn(A.user); };
function emit() { for (const fn of A.listeners) { try { fn(A.user); } catch (e) { console.error(e); } } }

A.init = async function (cfg) {
  cfg = cfg || A.config(); if (!cfg || !cfg.apiKey) { A.ready = true; emit(); return false; }
  A.cfg = cfg;
  if (A._auth) return true;
  try {
    const appM = await import(`https://www.gstatic.com/firebasejs/${VER}/firebase-app.js`);
    const authM = await import(`https://www.gstatic.com/firebasejs/${VER}/firebase-auth.js`);
    const app = appM.getApps().length ? appM.getApp() : appM.initializeApp(cfg);
    A._auth = authM.getAuth(app); A._mods = authM;
    authM.onAuthStateChanged(A._auth, u => {
      A.user = u ? { uid: u.uid, name: u.displayName || (u.email ? u.email.split('@')[0] : (u.isAnonymous ? 'Guest ' + u.uid.slice(0, 4) : 'Player')), email: u.email || '', photo: u.photoURL || '', guest: !!u.isAnonymous } : null;
      A.ready = true; emit();
    });
    return true;
  } catch (e) { console.warn('Sign-in could not load', e); A.ready = true; emit(); return false; }
};
A.token = async () => { const u = A._auth && A._auth.currentUser; return u ? u.getIdToken() : null; };
/** Database address for a path, with the sign-in pass attached when signed in. */
A.url = async function (path, db) { db = (db || A.db()).replace(/\/+$/, ''); const t = await A.token(); return `${db}/${path}.json${t ? '?auth=' + encodeURIComponent(t) : ''}`; };
A.api = async function (path, method, body, db) {
  const r = await fetch(await A.url(path, db), { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(r.status === 401 ? 'Not allowed (sign in first, or check the database Rules)' : 'The database said ' + r.status);
  return r.json();
};
A.google = async () => { const M = A._mods; return M.signInWithPopup(A._auth, new M.GoogleAuthProvider()); };
A.email = async (email, pass, create) => { const M = A._mods; return create ? M.createUserWithEmailAndPassword(A._auth, email, pass) : M.signInWithEmailAndPassword(A._auth, email, pass); };
A.guest = async () => A._mods.signInAnonymously(A._auth);
A.reset = async email => A._mods.sendPasswordResetEmail(A._auth, email);
A.signOut = async () => A._mods.signOut(A._auth);
A.setName = async name => { const u = A._auth && A._auth.currentUser; if (u) { await A._mods.updateProfile(u, { displayName: name }); A.user.name = name; emit(); } };
A.niceError = e => { const c = (e && e.code) || ''; return ({ 'auth/invalid-email': 'That email address doesn\'t look right.', 'auth/missing-password': 'Type a password.', 'auth/weak-password': 'Use a password with at least 6 characters.', 'auth/email-already-in-use': 'There is already an account with that email. Sign in instead.', 'auth/invalid-credential': 'Wrong email or password.', 'auth/wrong-password': 'Wrong email or password.', 'auth/user-not-found': 'No account with that email. Create one instead.', 'auth/popup-closed-by-user': 'The Google window was closed.', 'auth/unauthorized-domain': 'This website isn\'t allowed yet: in Firebase › Authentication › Settings › Authorized domains, add ' + location.hostname, 'auth/operation-not-allowed': 'That sign-in method is switched off: turn it on in Firebase › Authentication › Sign-in method.', 'auth/admin-restricted-operation': 'Guest sign-in is switched off: turn on "Anonymous" in Firebase › Authentication › Sign-in method.' })[c] || (e && e.message) || String(e); };

/** The database rules that make accounts matter: only owners change their games, one vote each. */
A.RULES = {
  rules: {
    fizz: {
      published: { '.read': true, $id: { '.write': "auth != null && (!data.exists() || data.child('owner').val() === auth.uid)", '.validate': "!newData.exists() || newData.child('owner').val() === auth.uid" } },
      index: { '.read': true, $id: { '.write': "auth != null && (!data.exists() || data.child('owner').val() === auth.uid)", '.validate': "!newData.exists() || newData.child('owner').val() === auth.uid" } },
      votes: { '.read': true, $game: { $uid: { '.write': 'auth != null && auth.uid === $uid', '.validate': '!newData.exists() || newData.val() === 1 || newData.val() === -1' } } },
      plays: { '.read': true, $game: { '.write': true, '.validate': 'newData.isNumber()' } },
      users: { '.read': true, $uid: { '.write': 'auth != null && auth.uid === $uid' } },
      comments: { '.read': true, $game: { $c: { '.write': "auth != null && (!data.exists() || data.child('uid').val() === auth.uid)", '.validate': "!newData.exists() || (newData.child('uid').val() === auth.uid && newData.child('text').isString() && newData.child('text').val().length <= 500)" } } },
      community: { '.read': true, chat: { $m: { '.write': "auth != null && !data.exists()" } }, jams: { '.write': 'auth != null' }, users: { '.write': true } },
      $other: { '.read': true, '.write': true }
    }
  }
};

/* ---------- the sign-in window (works on any page; no other styles needed) */
const CSS = `.fza-back{position:fixed;inset:0;background:rgba(10,6,12,.72);z-index:9999;display:grid;place-items:center;font:600 15px Nunito,system-ui,sans-serif;color:#f7eef4}
.fza{background:#211825;border:1px solid #3a2b40;border-radius:20px;padding:22px;width:min(420px,92vw);max-height:92vh;overflow:auto;box-shadow:0 30px 80px #000c}
.fza h2{font:400 26px 'Lilita One',Nunito,sans-serif;margin:0 0 4px}.fza p{color:#b6a3b1;margin:4px 0 12px;font-size:14px}.fza input,.fza textarea{width:100%;box-sizing:border-box;background:#130d15;border:1px solid #3a2b40;border-radius:10px;padding:10px 12px;color:#fff;font:600 14px Nunito,sans-serif;margin:4px 0}
.fza button{width:100%;border:1px solid #4a3852;background:#2a1f2f;color:#fff;border-radius:999px;padding:10px;font:800 14.5px Nunito,sans-serif;cursor:pointer;margin:5px 0}.fza button.g{background:#fff;color:#222;border-color:#fff}.fza button.p{background:linear-gradient(135deg,#ff4f5a,#ff7a4f);border-color:transparent}
.fza .or{text-align:center;color:#8c7a87;font-size:12px;margin:10px 0}.fza .err{color:#ff8a8a;font-size:13.5px;min-height:18px}.fza .row{display:flex;gap:8px}.fza .row button{flex:1}.fza a{color:#ffb347}.fza pre{background:#130d15;border-radius:10px;padding:10px;font:600 11px "JetBrains Mono",monospace;max-height:160px;overflow:auto;white-space:pre-wrap}.fza ol{padding-left:20px;margin:6px 0;color:#d9c8d4;font-size:13.5px}.fza li{margin:4px 0}`;
function css() { if (document.getElementById('fza-css')) return; const s = document.createElement('style'); s.id = 'fza-css'; s.textContent = CSS; document.head.appendChild(s); }
const mk = (tag, props, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) { if (v == null) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); } for (const c of kids) if (c != null) e.append(c); return e; };

/** Show the sign-in window. Resolves with the user, or null if closed. */
A.dialog = function (opts) {
  opts = opts || {}; css();
  return new Promise(resolve => {
    const back = mk('div', { class: 'fza-back' }); const box = mk('div', { class: 'fza' }); back.append(box); document.body.append(back);
    let done = false; const finish = u => { if (done) return; done = true; back.remove(); resolve(u); };
    back.addEventListener('click', e => { if (e.target === back) finish(A.user); });
    const err = mk('div', { class: 'err' }); const fail = e => { err.textContent = A.niceError(e); };
    const ok = () => { const t = setInterval(() => { if (A.user) { clearInterval(t); finish(A.user); } }, 100); setTimeout(() => clearInterval(t), 8000); };
    const showSetup = () => {
      box.replaceChildren(mk('h2', { text: '🔑 Set up sign-in (once)' }), mk('p', { text: 'Sign-in uses your own free Firebase project. Do this once:' }),
        mk('ol', {}, mk('li', {}, 'Open ', mk('a', { href: 'https://console.firebase.google.com', target: '_blank', text: 'console.firebase.google.com' }), ' and your project (the one with your Realtime Database).'),
          mk('li', { text: 'Build › Authentication › Get started. In "Sign-in method" turn on Google, Email/Password and Anonymous.' }),
          mk('li', { text: 'Authentication › Settings › Authorized domains: add your website (for example yourname.github.io).' }),
          mk('li', { text: 'Project settings (⚙️) › Your apps › Web app (</>) › copy the firebaseConfig = { … } part and paste it below.' }),
          mk('li', { text: 'Realtime Database › Rules: paste the rules below and Publish. They make sure only you can change your games, and everyone votes once.' })),
        mk('textarea', { id: 'fza-cfg', rows: 5, placeholder: 'const firebaseConfig = {\n  apiKey: "…",\n  authDomain: "…",\n  databaseURL: "…",\n  …\n};' }),
        mk('button', { class: 'p', text: 'Save', onclick: async () => { const cfg = A.parse(box.querySelector('#fza-cfg').value); if (!cfg) { err.textContent = 'Paste the whole firebaseConfig block (it has apiKey in it).'; return; } if (!cfg.databaseURL) { err.textContent = 'Your config has no databaseURL: make a Realtime Database first, then copy the config again.'; return; } A.saveConfig(cfg); await A.init(cfg); showMain(); } }),
        err, mk('p', { text: 'Database rules to paste:' }), mk('pre', { text: JSON.stringify(A.RULES, null, 2) }),
        mk('button', { text: 'Copy the rules', onclick: async () => { try { await navigator.clipboard.writeText(JSON.stringify(A.RULES, null, 2)); err.textContent = '✔ Copied!'; } catch (e) { err.textContent = 'Select the text above and copy it.'; } } }),
        mk('button', { text: 'Close', onclick: () => finish(A.user) }));
    };
    const showMain = () => {
      if (!A.config()) return showSetup();
      if (A.user && !opts.force) {
        const nm = mk('input', { value: A.user.name, maxlength: 30 });
        box.replaceChildren(mk('h2', { text: '👋 ' + A.user.name }), mk('p', { text: A.user.guest ? 'You are playing as a guest. Make an account to keep your games and votes forever.' : 'Signed in' + (A.user.email ? ' as ' + A.user.email : '') + '.' }),
          mk('p', { text: 'Your name' }), nm, mk('button', { class: 'p', text: 'Save name', onclick: async () => { try { await A.setName(nm.value.trim().slice(0, 30) || A.user.name); finish(A.user); } catch (e) { fail(e); } } }),
          A.user.guest ? mk('button', { text: 'Make a real account', onclick: () => { opts.force = true; showMain(); } }) : null,
          mk('button', { text: 'Sign out', onclick: async () => { await A.signOut(); finish(null); } }), err, mk('button', { text: 'Close', onclick: () => finish(A.user) }));
        return;
      }
      const em = mk('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' }), pw = mk('input', { type: 'password', placeholder: 'Password (6+ characters)', autocomplete: 'current-password' });
      box.replaceChildren(mk('h2', { text: opts.title || '🔑 Sign in' }), mk('p', { text: opts.why || 'Sign in to publish games, vote, comment and chat.' }),
        mk('button', { class: 'g', text: 'Continue with Google', onclick: async () => { err.textContent = ''; try { await A.google(); ok(); } catch (e) { fail(e); } } }),
        mk('div', { class: 'or', text: 'or with email' }), em, pw,
        mk('div', { class: 'row' }, mk('button', { class: 'p', text: 'Sign in', onclick: async () => { err.textContent = ''; try { await A.email(em.value.trim(), pw.value, false); ok(); } catch (e) { fail(e); } } }), mk('button', { text: 'Create account', onclick: async () => { err.textContent = ''; try { await A.email(em.value.trim(), pw.value, true); ok(); } catch (e) { fail(e); } } })),
        mk('button', { text: 'Forgot password?', onclick: async () => { try { await A.reset(em.value.trim()); err.textContent = '✔ Check your email for a reset link.'; } catch (e) { fail(e); } } }),
        mk('div', { class: 'or', text: 'or' }), mk('button', { text: '🎮 Just play as a guest', onclick: async () => { err.textContent = ''; try { await A.guest(); ok(); } catch (e) { fail(e); } } }),
        err, mk('button', { text: '⚙️ Firebase settings', onclick: showSetup }), mk('button', { text: 'Close', onclick: () => finish(A.user) }));
    };
    showMain();
  });
};
/** Make sure someone is signed in (asks if needed). */
A.need = async function (why) { if (!A._auth) await A.init(); if (A.user) return A.user; return A.dialog({ why }); };
})(typeof window !== 'undefined' ? window : globalThis);
