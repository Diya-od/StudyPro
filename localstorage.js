/* ============================================
   LOCALSTORAGE.JS - Centralized Storage Helpers
   ============================================ */

const SD = {
  KEYS: {
    TIMETABLE:       'sd_timetable',
    ASSIGNMENTS:     'sd_assignments',
    ATTENDANCE:      'sd_attendance',
    EXAMS:           'sd_exams',
    CGPA:            'sd_cgpa',
    NOTES:           'sd_notes',
    HABITS:          'sd_habits',
    GOALS_DAILY:     'sd_goals_daily',
    GOALS_WEEKLY:    'sd_goals_weekly',
    SAVINGS:         'sd_savings',
    POMODORO:        'sd_pomodoro_sessions',
    CODING:          'sd_coding',
    CALENDAR:        'sd_calendar_events',
    PROFILE:         'sd_profile',
    THEME:           'sd_theme',
    STREAK:          'sd_streak',
    STUDY_HOURS:     'sd_study_hours',
    PRODUCTIVITY:    'sd_productivity',
    LAST_VISIT:      'sd_last_visit',
  },

  get(key) {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    } catch (e) {
      console.error('SD.get error:', e);
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('SD.set error:', e);
      return false;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  },

  clear() {
    try {
      const keys = Object.values(this.KEYS);
      keys.forEach(k => localStorage.removeItem(k));
      return true;
    } catch (e) {
      return false;
    }
  },

  exportAll() {
    const data = {};
    Object.entries(this.KEYS).forEach(([name, key]) => {
      const val = localStorage.getItem(key);
      if (val) data[key] = JSON.parse(val);
    });
    return data;
  },

  importAll(data) {
    try {
      Object.entries(data).forEach(([key, val]) => {
        localStorage.setItem(key, JSON.stringify(val));
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  // Helper: get array or return empty array
  getArray(key) {
    const val = this.get(key);
    return Array.isArray(val) ? val : [];
  },

  // Helper: push to array stored at key
  pushTo(key, item) {
    const arr = this.getArray(key);
    arr.push(item);
    this.set(key, arr);
    return arr;
  },

  // Helper: update item in array by id
  updateIn(key, id, updater) {
    const arr = this.getArray(key);
    const idx = arr.findIndex(x => x.id === id);
    if (idx !== -1) {
      arr[idx] = typeof updater === 'function' ? updater(arr[idx]) : { ...arr[idx], ...updater };
      this.set(key, arr);
    }
    return arr;
  },

  // Helper: remove item from array by id
  removeFrom(key, id) {
    const arr = this.getArray(key).filter(x => x.id !== id);
    this.set(key, arr);
    return arr;
  },

  // Generate unique ID
  genId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  },

  // Today's date string YYYY-MM-DD
  today() {
    return new Date().toISOString().split('T')[0];
  },

  // Update streak logic
  updateStreak() {
    const streak = this.get(this.KEYS.STREAK) || { count: 0, lastDate: null };
    const today = this.today();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = yesterday.toISOString().split('T')[0];

    if (streak.lastDate === today) {
      return streak.count;
    } else if (streak.lastDate === yStr) {
      streak.count += 1;
    } else {
      streak.count = 1;
    }
    streak.lastDate = today;
    this.set(this.KEYS.STREAK, streak);
    return streak.count;
  },

  getStreak() {
    const streak = this.get(this.KEYS.STREAK) || { count: 0, lastDate: null };
    return streak.count;
  }
};

// Make globally available
window.SD = SD;
