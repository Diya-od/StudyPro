/* ============================================
   API.JS — StudyPro backend API client
   ============================================
   Single reusable Fetch wrapper for all pages.
   - Resolves the API base URL (override with window.STUDYPRO_API_URL
     or a <meta name="studypro-api"> tag, else sensible defaults).
   - Attaches the JWT from localStorage automatically.
   - Normalizes responses to { success, data, message }.
   Exposed globally as window.API.
   ============================================ */
(function () {
  const TOKEN_KEY = 'sd_token';

  // Resolve the backend base URL.
  function resolveBaseUrl() {
    if (window.STUDYPRO_API_URL) return String(window.STUDYPRO_API_URL).replace(/\/$/, '');
    const meta = document.querySelector('meta[name="studypro-api"]');
    if (meta && meta.content) return meta.content.replace(/\/$/, '');

    // Local development: talk to the Node API on port 5000.
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '') {
      return 'http://localhost:5000/api';
    }
    // Production default. CHANGE this to your deployed backend URL,
    // or set window.STUDYPRO_API_URL before api.js loads.
    return 'https://studypro-backend.onrender.com/api';
  }

  const API_URL = resolveBaseUrl();

  const Token = {
    get() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
    set(t) { try { localStorage.setItem(TOKEN_KEY, t); } catch {} },
    clear() { try { localStorage.removeItem(TOKEN_KEY); } catch {} },
  };

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Token.get();
    if (token) headers.Authorization = 'Bearer ' + token;

    let res;
    try {
      res = await fetch(API_URL + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (networkErr) {
      // Network / CORS / server-down.
      const err = new Error('Network error — could not reach the server.');
      err.isNetwork = true;
      err.cause = networkErr;
      throw err;
    }

    let payload = null;
    const text = await res.text();
    if (text) {
      try { payload = JSON.parse(text); } catch { payload = { message: text }; }
    }

    if (!res.ok) {
      const err = new Error((payload && payload.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.payload = payload;
      // On auth failure, drop the stale token so guards can react.
      if (res.status === 401) Token.clear();
      throw err;
    }

    return payload;
  }

  window.API = {
    URL: API_URL,
    token: Token,
    isAuthed() { return !!Token.get(); },
    get(path) { return request('GET', path); },
    post(path, body) { return request('POST', path, body); },
    put(path, body) { return request('PUT', path, body); },
    patch(path, body) { return request('PATCH', path, body); },
    del(path) { return request('DELETE', path); },
    /** Best-effort health check; resolves true/false, never throws. */
    async ping() {
      try { const r = await request('GET', '/health'); return !!(r && r.success); }
      catch { return false; }
    },
  };
})();
