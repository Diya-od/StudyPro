/* ============================================================
   NOTIFICATIONS.JS  — Web Push Notifications for StudyPro
   Requests permission on first load, then sends smart alerts
   about assignments, exams, attendance, streaks, and more.
   ============================================================ */

const StudyNotif = (() => {

  const NOTIF_KEY    = 'sd_notif_state';
  const ICON         = 'https://cdn-icons-png.flaticon.com/512/1995/1995539.png';
  const BADGE_ICON   = 'https://cdn-icons-png.flaticon.com/512/1995/1995539.png';
  const APP_NAME     = 'StudyPro';
  const CHECK_INTERVAL = 60 * 60 * 1000;  // check every 1 hour

  /* ---- Internal state ---- */
  function getState() {
    try { return JSON.parse(localStorage.getItem(NOTIF_KEY) || '{}'); } catch { return {}; }
  }
  function saveState(s) { localStorage.setItem(NOTIF_KEY, JSON.stringify(s)); }

  /* ---- Permission request ---- */
  function requestPermission() {
    if (!('Notification' in window)) return Promise.resolve('denied');
    if (Notification.permission === 'granted')  return Promise.resolve('granted');
    if (Notification.permission === 'denied')   return Promise.resolve('denied');
    return Notification.requestPermission();
  }

  /* ── Core send function ── */
  function send(title, body, url, options = {}) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, {
        body,
        icon:  ICON,
        badge: BADGE_ICON,
        tag:   options.tag || title.replace(/\W+/g,'_'),
        silent: false,
        requireInteraction: options.important || false,
        ...options
      });
      if (url) {
        n.onclick = () => { window.focus(); window.location.href = url; n.close(); };
      }
      // Log it
      const state = getState();
      if (!state.sent) state.sent = [];
      state.sent.unshift({ title, body, time: Date.now() });
      state.sent = state.sent.slice(0, 50); // keep last 50
      saveState(state);
    } catch (e) { /* Notification blocked */ }
  }

  /* ════════════════════════════════════════
     SMART NOTIFICATION CHECKS
     ════════════════════════════════════════ */

  function checkAll() {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const state   = getState();
    const now     = Date.now();
    const today   = new Date().toISOString().split('T')[0];
    const lastRun = state.lastCheck || 0;

    // Don't re-check more than once per hour
    if (now - lastRun < CHECK_INTERVAL) return;
    state.lastCheck = now;
    saveState(state);

    checkAssignments();
    checkExams();
    checkAttendance();
    checkStreak();
    checkDailyReminder();
  }

  /* 1. Overdue + due-soon assignments */
  function checkAssignments() {
    if (!window.SD) return;
    const assignments = SD.getArray(SD.KEYS.ASSIGNMENTS);
    const today = new Date();
    today.setHours(0,0,0,0);

    const overdue = assignments.filter(a => !a.completed && a.dueDate && new Date(a.dueDate) < today);
    const dueTomorrow = assignments.filter(a => {
      if (!a.dueDate || a.completed) return false;
      const d = new Date(a.dueDate); d.setHours(0,0,0,0);
      const diff = (d - today) / 86400000;
      return diff >= 0 && diff <= 1;
    });
    const dueThisWeek = assignments.filter(a => {
      if (!a.dueDate || a.completed) return false;
      const d = new Date(a.dueDate); d.setHours(0,0,0,0);
      const diff = (d - today) / 86400000;
      return diff > 1 && diff <= 3;
    });

    if (overdue.length > 0) {
      send(
        `⚠️ ${overdue.length} Overdue Assignment${overdue.length>1?'s':''}!`,
        overdue.slice(0,2).map(a => `• ${a.title} (${a.subject||'General'})`).join('\n')
          + (overdue.length > 2 ? `\n…and ${overdue.length-2} more` : ''),
        'assignments.html',
        { tag: 'overdue_assignments', important: true }
      );
    }

    if (dueTomorrow.length > 0) {
      send(
        `📅 Due Tomorrow: ${dueTomorrow.length} Assignment${dueTomorrow.length>1?'s':''}`,
        dueTomorrow.map(a => `• ${a.title}`).join('\n'),
        'assignments.html',
        { tag: 'due_tomorrow' }
      );
    }

    if (dueThisWeek.length > 0 && overdue.length === 0) {
      send(
        `📝 ${dueThisWeek.length} Assignment${dueThisWeek.length>1?'s':''} due in 2–3 days`,
        dueThisWeek.map(a => `• ${a.title} — ${a.dueDate}`).join('\n'),
        'assignments.html',
        { tag: 'due_week' }
      );
    }
  }

  /* 2. Upcoming exams */
  function checkExams() {
    if (!window.SD) return;
    const exams = SD.getArray(SD.KEYS.EXAMS);
    const today = new Date(); today.setHours(0,0,0,0);

    const urgent  = exams.filter(e => !e.completed && e.date && (() => { const d=new Date(e.date);d.setHours(0,0,0,0); return (d-today)/86400000<=2 && (d-today)/86400000>=0; })());
    const soon    = exams.filter(e => !e.completed && e.date && (() => { const d=new Date(e.date);d.setHours(0,0,0,0); return (d-today)/86400000>2 && (d-today)/86400000<=7; })());
    const upcoming= exams.filter(e => !e.completed && e.date && (() => { const d=new Date(e.date);d.setHours(0,0,0,0); return (d-today)/86400000>7 && (d-today)/86400000<=14; })());

    if (urgent.length > 0) {
      urgent.forEach(e => {
        const d = Math.ceil((new Date(e.date) - today) / 86400000);
        send(
          `🚨 Exam Alert: ${e.name || e.subject}`,
          d === 0 ? 'Your exam is TODAY! All the best! 💪'
                  : `Exam in ${d} day${d>1?'s':''}! Start your revision now.`,
          'exams.html',
          { tag: 'exam_' + e.id, important: true }
        );
      });
    }

    if (soon.length > 0 && urgent.length === 0) {
      send(
        `📖 ${soon.length} Exam${soon.length>1?'s':''} this week`,
        soon.map(e => `• ${e.name||e.subject} — ${e.date}`).join('\n'),
        'exams.html',
        { tag: 'exams_week' }
      );
    }

    if (upcoming.length > 0 && soon.length === 0 && urgent.length === 0) {
      send(
        `📅 Upcoming: ${upcoming[0].name||upcoming[0].subject}`,
        `Exam in ${Math.ceil((new Date(upcoming[0].date)-today)/86400000)} days — time to start preparing!`,
        'exams.html',
        { tag: 'exam_upcoming' }
      );
    }
  }

  /* 3. Low attendance warning */
  function checkAttendance() {
    if (!window.SD) return;
    const records = SD.getArray(SD.KEYS.ATTENDANCE);
    const lowAtt = records.filter(r => r.total > 5 && (r.attended / r.total) < 0.75);
    if (lowAtt.length > 0) {
      send(
        `📉 Low Attendance Warning`,
        lowAtt.slice(0,3).map(r => `• ${r.name||r.subject}: ${Math.round((r.attended/r.total)*100)}%`).join('\n')
          + (lowAtt.length > 3 ? `\n…and ${lowAtt.length-3} more subjects` : ''),
        'attendance.html',
        { tag: 'low_attendance', important: true }
      );
    }
  }

  /* 4. Streak notification */
  function checkStreak() {
    if (!window.SD) return;
    const streak = SD.getStreak();
    if (streak >= 7 && streak % 7 === 0) {
      send(
        `🔥 ${streak}-Day Study Streak!`,
        `Incredible! You've been consistent for ${streak} days straight. Keep it going!`,
        'dashboard.html',
        { tag: 'streak_' + streak }
      );
    } else if (streak === 1) {
      send(
        '🌱 Streak Started!',
        'Day 1 of your study streak. Come back tomorrow to keep it alive!',
        'dashboard.html',
        { tag: 'streak_1' }
      );
    }
  }

  /* 5. Daily study reminder */
  function checkDailyReminder() {
    const state = getState();
    const todayStr = new Date().toISOString().split('T')[0];
    if (state.lastDailyReminder === todayStr) return;

    const hour = new Date().getHours();
    // Only send morning reminder
    if (hour >= 7 && hour <= 10) {
      state.lastDailyReminder = todayStr;
      saveState(state);

      const profile = window.SD ? SD.get(SD.KEYS.PROFILE) : null;
      const name = profile?.name?.split(' ')[0] || 'Student';

      send(
        `☀️ Good Morning, ${name}!`,
        'StudyPro is ready. Check today\'s timetable, pending assignments, and plan your study session.',
        'dashboard.html',
        { tag: 'daily_morning' }
      );
    }

    // Evening recap
    if (hour >= 19 && hour <= 21) {
      if (state.lastEveningReminder === todayStr) return;
      state.lastEveningReminder = todayStr;
      saveState(state);

      if (window.SD) {
        const pending = SD.getArray(SD.KEYS.ASSIGNMENTS).filter(a => !a.completed).length;
        if (pending > 0) {
          send(
            `🌙 Evening Check-in`,
            `You have ${pending} pending assignment${pending>1?'s':''}. Great time to wrap up before tomorrow!`,
            'assignments.html',
            { tag: 'evening_recap' }
          );
        } else {
          send(
            '🌙 Great Job Today!',
            'All assignments done. Don\'t forget to log your attendance and update your progress.',
            'dashboard.html',
            { tag: 'evening_clear' }
          );
        }
      }
    }
  }

  /* ════════════════════════════════════════
     INIT — called on every page load
     ════════════════════════════════════════ */
  function init() {
    if (!('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      // Already granted — just run checks, no prompts
      setTimeout(checkAll, 3000);
      setInterval(checkAll, CHECK_INTERVAL);
      return;
    }

    if (Notification.permission === 'denied') {
      // User explicitly denied — never ask again
      return;
    }

    // permission === 'default' — only ask ONCE across all page loads
    const state = getState();
    if (state.permAsked) {
      // We already asked before and the user dismissed without answering.
      // Don't ask again on every page. Show the bell button if present.
      return;
    }

    // First time ever — ask once, on the dashboard page only
    // (avoids the prompt appearing on every sub-page navigation)
    const isMainPage = window.location.pathname.includes('dashboard') ||
                       window.location.pathname.endsWith('/') ||
                       window.location.pathname.endsWith('index.html');
    if (!isMainPage) return;

    // Mark as asked so we never prompt again automatically
    state.permAsked = true;
    saveState(state);

    setTimeout(() => {
      requestPermission().then(perm => {
        if (perm === 'granted') {
          send(
            '🎓 StudyPro Notifications Enabled',
            "You'll now receive smart reminders for exams, assignments and attendance!",
            'dashboard.html',
            { tag: 'welcome_notif' }
          );
          setTimeout(checkAll, 2000);
          setInterval(checkAll, CHECK_INTERVAL);
        }
        // Whether granted or denied — hide the bell button
        const btn = document.getElementById('notif-perm-btn');
        if (btn) btn.style.display = 'none';
      });
    }, 3000);
  }

  /* Public API */
  return { init, send, requestPermission, checkAll, getState };

})();

// Auto-init when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => StudyNotif.init());
} else {
  StudyNotif.init();
}

window.StudyNotif = StudyNotif;
