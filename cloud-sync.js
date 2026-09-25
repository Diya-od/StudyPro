/* ============================================
   CLOUD-SYNC.JS — transparent localStorage <-> backend sync
   ============================================
   Bridges the existing SD (localStorage) layer to the StudyPro API so
   every module keeps working unchanged while data persists per-user in
   MongoDB and follows the user across devices.

   How it works:
   1. On load (when authenticated) it pulls the user's whole data blob
      from GET /api/store and writes each key into localStorage BEFORE
      the page modules render (they read SD during DOMContentLoaded).
   2. It wraps SD.set / SD.remove so any write is mirrored to the backend
      via a debounced PUT /api/store (full snapshot of all SD keys).
   3. If the backend is unreachable, everything still works offline via
      localStorage; the next successful write re-syncs. No data is lost.

   Requires: localstorage.js (SD) and api.js (API) loaded first.
   ============================================ */
(function () {
  if (!window.SD || !window.API) return; // nothing to bridge

  const SYNCED_KEYS = Object.values(SD.KEYS).concat([
    'sd_tt_attendance',        // timetable daily attendance
    'sd_coding_hub_profiles',  // coding hub connected profiles
    'sd_quick_note',           // notes quick-note draft
  ]);

  const state = {
    hydrated: false,
    pushTimer: null,
    lastPush: 0,
    online: true,
  };

  function snapshot() {
    const data = {};
    SYNCED_KEYS.forEach((k) => {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        try { data[k] = JSON.parse(raw); } catch { data[k] = raw; }
      }
    });
    return data;
  }

  function applyBlob(blob) {
    if (!blob || typeof blob !== 'object') return;
    Object.entries(blob).forEach(([k, v]) => {
      try {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      } catch {}
    });
  }

  // ── Pull the server blob into localStorage ──
  async function hydrate() {
    if (!API.isAuthed()) return false;
    try {
      const res = await API.get('/store');
      if (res && res.success && res.data) applyBlob(res.data);
      state.hydrated = true;
      state.online = true;
      window.dispatchEvent(new CustomEvent('studypro:hydrated'));
      return true;
    } catch (err) {
      state.online = !err.isNetwork ? true : false;
      // Not fatal — page runs on whatever is already in localStorage.
      return false;
    }
  }

  // ── Debounced push of the whole snapshot ──
  function schedulePush() {
    if (!API.isAuthed()) return;
    clearTimeout(state.pushTimer);
    state.pushTimer = setTimeout(pushNow, 800);
  }

  async function pushNow() {
    if (!API.isAuthed()) return;
    try {
      await API.put('/store', { data: snapshot() });
      state.online = true;
      state.lastPush = Date.now();
    } catch (err) {
      state.online = !err.isNetwork;
      // Keep the local copy; retry on next write or page load.
    }
  }

  // ── Wrap SD.set / SD.remove / SD.clear to mirror writes ──
  const _set = SD.set.bind(SD);
  SD.set = function (key, value) {
    const ok = _set(key, value);
    if (SYNCED_KEYS.includes(key)) schedulePush();
    return ok;
  };

  const _remove = SD.remove.bind(SD);
  SD.remove = function (key) {
    const ok = _remove(key);
    if (SYNCED_KEYS.includes(key)) schedulePush();
    return ok;
  };

  const _clear = SD.clear.bind(SD);
  SD.clear = function () {
    const ok = _clear();
    schedulePush();
    return ok;
  };

  // Also mirror raw localStorage writes for the few non-SD keys
  // (sd_tt_attendance, sd_coding_hub_profiles, sd_quick_note).
  const _rawSet = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function (key, value) {
    _rawSet(key, value);
    if (SYNCED_KEYS.includes(key) && state.hydrated) schedulePush();
  };

  // Flush pending changes before the page unloads.
  window.addEventListener('beforeunload', () => {
    if (!API.isAuthed() || !state.pushTimer) return;
    try {
      const token = API.token.get();
      if (navigator.sendBeacon && token) {
        // sendBeacon can't set Authorization headers, so fall back to a
        // synchronous keepalive fetch for reliability.
        fetch(API.URL + '/store', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ data: snapshot() }),
          keepalive: true,
        });
      }
    } catch {}
  });

  // Expose a small control surface.
  window.CloudSync = {
    hydrate,
    push: pushNow,
    snapshot,
    isOnline: () => state.online,
    isHydrated: () => state.hydrated,
  };

  // After hydration, re-run whichever module render function this page
  // defines so it reflects the freshly-pulled server data. This keeps the
  // existing modules untouched while still updating on async hydrate.
  const RE_RENDER_FNS = [
    'renderTimetable', 'renderAttendancePanel', 'renderAttendance',
    'renderExams', 'renderNotes', 'renderCGPA', 'renderAssignments',
    'loadLCProgress', 'renderDSATopics', 'renderContests', 'renderProjects',
    'renderCompanies', 'renderResumeChecklist', 'populateSubjectFilter',
  ];
  window.addEventListener('studypro:hydrated', () => {
    RE_RENDER_FNS.forEach((name) => {
      try { if (typeof window[name] === 'function') window[name](); } catch {}
    });
    // FullCalendar (calendar page) needs its events refreshed explicitly.
    try {
      if (window.calendar && typeof getAllEvents === 'function') {
        window.calendar.removeAllEvents();
        getAllEvents().forEach((ev) => window.calendar.addEvent(ev));
      }
    } catch {}
  });

  // Kick off hydration immediately if we already have a token.
  // We block nothing — modules still render from localStorage; when the
  // server data arrives we notify via 'studypro:hydrated' so pages can
  // re-render if they choose to listen.
  if (API.isAuthed()) hydrate();
})();
