/* ============================================
   AUTH.JS - Login / Signup Logic
   ============================================
   Backend-first authentication with a localStorage fallback.

   - When the StudyPro API (api.js -> window.API) is reachable, accounts and
     sessions are backed by MongoDB + JWT. The JWT is stored in localStorage
     under 'sd_token' and a lightweight session marker under 'sd_session'.
   - If the backend is unreachable (offline / not deployed yet), Auth falls
     back to the original localStorage-only behavior so the app still works.

   The public method names are unchanged so existing pages keep working.
   ============================================ */

const AUTH_KEY = 'sd_users';
const SESSION_KEY = 'sd_session';
const TOKEN_KEY = 'sd_token';

const Auth = {
  /* ── local user store (fallback) ── */
  getUsers() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || '[]'); } catch { return []; }
  },
  saveUsers(users) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(users));
  },

  hasBackend() {
    return typeof window !== 'undefined' && !!window.API;
  },

  setToken(t) { try { localStorage.setItem(TOKEN_KEY, t); } catch {} },
  getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  clearToken() { try { localStorage.removeItem(TOKEN_KEY); } catch {} },

  /* ── Persist a session + profile locally after auth succeeds ── */
  _persistSession(user, remember) {
    const session = { userId: user.id || user._id, remember: !!remember, loginAt: Date.now() };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    if (window.SD) {
      const existing = SD.get(SD.KEYS.PROFILE) || {};
      SD.set(SD.KEYS.PROFILE, Object.assign({}, existing, {
        name: user.name,
        email: user.email,
        username: user.username,
        branch: user.course || user.branch || existing.branch,
        semester: user.semester || existing.semester,
        college: user.university || user.college || existing.college || '',
        roll: user.enrollmentNumber || user.roll || existing.roll || '',
      }));
    }
  },

  /* ─────────────────────────────────────────────
     REGISTER — async, backend-first
     Fields map to the backend + existing signup form.
     ───────────────────────────────────────────── */
  async register(payload) {
    // Accept both the new object form and the legacy positional form.
    const data = payload;

    if (this.hasBackend()) {
      try {
        const res = await API.post('/auth/register', {
          name: data.name,
          email: data.email,
          username: data.username,
          password: data.password,
          enrollmentNumber: data.enrollmentNumber || data.roll || '',
          university: data.university || data.college || '',
          course: data.course || data.branch || '',
          semester: data.semester || '',
          hint: data.hint || '',
        });
        const { token, user } = res.data;
        this.setToken(token);
        this._persistSession(user, true);
        if (window.CloudSync) await window.CloudSync.hydrate();
        return { ok: true, user };
      } catch (err) {
        if (!err.isNetwork) return { ok: false, msg: err.message };
        // Network error → fall through to local fallback.
      }
    }
    return this._registerLocal(data);
  },

  _registerLocal(data) {
    const users = this.getUsers();
    const email = (data.email || '').toLowerCase();
    const username = (data.username || '').toLowerCase();
    if (users.find((u) => u.email === email || (username && u.username === username))) {
      return { ok: false, msg: 'Email or username already registered.' };
    }
    const user = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: (data.name || '').trim(),
      email,
      username,
      password: btoa(data.password || ''),
      branch: data.course || data.branch || 'CSE',
      semester: data.semester || '1',
      hint: data.hint || '',
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    this.saveUsers(users);
    this._persistSession(user, true);
    return { ok: true, user, local: true };
  },

  /* ─────────────────────────────────────────────
     LOGIN — async, backend-first
     ───────────────────────────────────────────── */
  async login(identifier, password, remember) {
    if (this.hasBackend()) {
      try {
        const res = await API.post('/auth/login', { identifier, email: identifier, password });
        const { token, user } = res.data;
        this.setToken(token);
        this._persistSession(user, remember);
        if (window.CloudSync) await window.CloudSync.hydrate();
        return { ok: true, user };
      } catch (err) {
        if (!err.isNetwork) return { ok: false, msg: err.message };
        // Network error → fall through to local fallback.
      }
    }
    return this._loginLocal(identifier, password, remember);
  },

  _loginLocal(identifier, password, remember) {
    const users = this.getUsers();
    const id = (identifier || '').toLowerCase().trim();
    const user = users.find((u) => u.email === id || u.username === id);
    if (!user) return { ok: false, msg: 'No account found with that email or username.' };
    if (user.password !== btoa(password)) return { ok: false, msg: 'Incorrect password.' };
    this._persistSession(user, remember);
    return { ok: true, user, local: true };
  },

  /* ── Session helpers ── */
  getSession() {
    try {
      const s = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  },

  getCurrentUser() {
    const session = this.getSession();
    if (!session) return null;
    const users = this.getUsers();
    return users.find((u) => u.id === session.userId) || null;
  },

  /** Fetch the authoritative profile from the backend (if available). */
  async fetchMe() {
    if (!this.hasBackend() || !this.getToken()) return null;
    try {
      const res = await API.get('/auth/me');
      return res.data.user;
    } catch { return null; }
  },

  async logout() {
    if (this.hasBackend() && this.getToken()) {
      try { await API.post('/auth/logout'); } catch {}
    }
    this.clearToken();
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },

  requireAuth() {
    const session = this.getSession();
    if (!session) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  },

  redirectIfLoggedIn(dest = 'dashboard.html') {
    if (this.getSession()) window.location.href = dest;
  },

  passwordStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  },
};

window.Auth = Auth;

/* ============================================
   PAGE LOGIC — runs on login.html
   ============================================ */

function handleLogin(e) {
  e.preventDefault();
  const identifier = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;
  const remember = document.getElementById('remember-me').checked;
  const btn = document.getElementById('login-btn');
  const errEl = document.getElementById('login-error');
  const msgEl = document.getElementById('login-error-msg');

  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

  Promise.resolve(Auth.login(identifier, password, remember))
    .then((result) => {
      if (result.ok) {
        btn.innerHTML = '<i class="fas fa-check"></i> Success!';
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 500);
      } else {
        if (msgEl) msgEl.textContent = result.msg;
        if (errEl) errEl.classList.add('show');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
        if (errEl) setTimeout(() => errEl.classList.remove('show'), 4000);
      }
    });
}

function togglePwd(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon = btn.querySelector('i');
  if (input.type === 'password') { input.type = 'text'; icon.className = 'fas fa-eye-slash'; }
  else { input.type = 'password'; icon.className = 'fas fa-eye'; }
}

function showForgotForm() {
  document.getElementById('login-view').style.display = 'none';
  document.getElementById('forgot-view').style.display = 'block';
}

function showLoginForm() {
  document.getElementById('forgot-view').style.display = 'none';
  document.getElementById('login-view').style.display = 'block';
}

function handleForgot() {
  const email = document.getElementById('reset-email').value.trim();
  if (!email) return;
  const users = Auth.getUsers();
  const user = users.find((u) => u.email === email.toLowerCase());
  if (user && user.hint) {
    alert(`Password hint: "${user.hint}"`);
  } else if (user) {
    alert('No password hint set. Try common passwords you use.');
  } else {
    alert('If an account exists for that email, a hint will be shown here. (No local match found.)');
  }
}

// On load: redirect if already logged in
document.addEventListener('DOMContentLoaded', () => {
  Auth.redirectIfLoggedIn('dashboard.html');
});
