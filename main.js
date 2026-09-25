/* ============================================
   MAIN.JS - App Init, Sidebar, Navigation
   ============================================ */

const App = {
  init() {
    this.initSidebar();
    this.setActivePage();
    this.initNavbar();
    this.updateGreeting();
    this.updateProfileDisplay();
    SD.updateStreak();
  },

  initSidebar() {
    const sidebar     = document.getElementById('sidebar');
    const toggleBtn   = document.getElementById('sidebar-toggle');
    const mainContent = document.querySelector('.main-content');
    if (!sidebar) return;

    // Create overlay for mobile if not present
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
    }

    const isMobile = () => window.innerWidth <= 768;

    const openSidebar = () => {
      sidebar.classList.add('mobile-open');
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden'; // prevent scroll behind
    };

    const closeSidebar = () => {
      sidebar.classList.remove('mobile-open');
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    };

    const toggleSidebar = () => {
      if (isMobile()) {
        sidebar.classList.contains('mobile-open') ? closeSidebar() : openSidebar();
      } else {
        sidebar.classList.toggle('collapsed');
        if (mainContent) mainContent.classList.toggle('sidebar-collapsed');
        const navbar = document.getElementById('navbar');
        if (navbar) {
          navbar.style.left = sidebar.classList.contains('collapsed')
            ? 'var(--sidebar-collapsed)'
            : 'var(--sidebar-width)';
        }
      }
    };

    if (toggleBtn) toggleBtn.addEventListener('click', toggleSidebar);

    // Close when tapping overlay
    overlay.addEventListener('click', closeSidebar);

    // Close when a nav link is tapped on mobile
    sidebar.querySelectorAll('.sidebar-nav-item a').forEach(link => {
      link.addEventListener('click', () => {
        if (isMobile()) closeSidebar();
      });
    });

    // On resize to desktop, remove mobile classes
    window.addEventListener('resize', () => {
      if (!isMobile()) {
        closeSidebar();
      }
    });
  },

  setActivePage() {
    const path = window.location.pathname;
    const filename = path.split('/').pop() || 'index.html';
    document.querySelectorAll('.sidebar-nav-item').forEach(item => {
      const link = item.querySelector('a');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      const hrefFile = href.split('/').pop();
      if (hrefFile === filename || (filename === '' && hrefFile === 'index.html')) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  },

  initNavbar() {
    const toggleBtn    = document.getElementById('sidebar-toggle');
    const navbarToggle = document.querySelector('.sidebar-toggle-btn');

    if (navbarToggle && navbarToggle !== toggleBtn) {
      navbarToggle.addEventListener('click', () => toggleBtn?.click());
    }

    this.initNotifications();
    this.initProfileDropdown();
  },

  // ---- Profile Dropdown ----
  initProfileDropdown() {
    const avatar      = document.querySelector('.navbar-avatar');
    const sidebarUser = document.querySelector('.sidebar-user');

    if (!avatar && !sidebarUser) return;

    // Create the dropdown panel once
    if (!document.getElementById('profile-dropdown')) {
      const panel = document.createElement('div');
      panel.id        = 'profile-dropdown';
      panel.className = 'profile-dropdown';
      panel.innerHTML = `
        <div class="profile-dropdown-header">
          <div class="profile-dropdown-avatar" id="pd-avatar">S</div>
          <div class="profile-dropdown-info">
            <div class="profile-dropdown-name"  id="pd-name">Student</div>
            <div class="profile-dropdown-email" id="pd-email">No email set</div>
            <div class="profile-dropdown-role"  id="pd-role">CSE Student</div>
          </div>
        </div>
        <div class="profile-dropdown-divider"></div>
        <a href="settings.html" class="profile-dropdown-item">
          <i class="fas fa-user-cog"></i> Edit Profile
        </a>
        <a href="settings.html" class="profile-dropdown-item">
          <i class="fas fa-cog"></i> Settings
        </a>
        <a href="analytics.html" class="profile-dropdown-item">
          <i class="fas fa-chart-bar"></i> My Analytics
        </a>
        <div class="profile-dropdown-divider"></div>
        <button class="profile-dropdown-item profile-dropdown-logout" onclick="App.logout()">
          <i class="fas fa-sign-out-alt"></i> Logout
        </button>`;
      document.body.appendChild(panel);
    }

    // Populate with live data
    this.updateProfileDropdown();

    // Helper: open dropdown anchored to a reference element
    const openDropdown = (refEl) => {
      const panel = document.getElementById('profile-dropdown');
      // Close notification panel if open
      document.getElementById('notification-panel')?.classList.remove('open');
      this.updateProfileDropdown();

      const rect = refEl.getBoundingClientRect();
      // Position to the right of sidebar user, or below navbar avatar
      if (refEl.closest('#sidebar')) {
        // Sidebar: open to the right of the sidebar footer
        panel.style.top    = 'auto';
        panel.style.bottom = '80px';
        panel.style.left   = (rect.right + 12) + 'px';
        panel.style.right  = 'auto';
      } else {
        // Navbar avatar: open below
        panel.style.top    = (rect.bottom + 8) + 'px';
        panel.style.right  = (window.innerWidth - rect.right) + 'px';
        panel.style.left   = 'auto';
        panel.style.bottom = 'auto';
      }
      panel.classList.add('open');
    };

    const toggleDropdown = (refEl, e) => {
      e.stopPropagation();
      const panel  = document.getElementById('profile-dropdown');
      const isOpen = panel.classList.contains('open');
      if (isOpen) { panel.classList.remove('open'); } else { openDropdown(refEl); }
    };

    // Wire navbar avatar
    if (avatar) {
      avatar.style.cursor = 'pointer';
      avatar.addEventListener('click', (e) => toggleDropdown(avatar, e));
    }

    // Wire sidebar user section
    if (sidebarUser) {
      sidebarUser.style.cursor = 'pointer';
      sidebarUser.title        = 'View profile';
      sidebarUser.addEventListener('click', (e) => toggleDropdown(sidebarUser, e));
    }

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      const panel = document.getElementById('profile-dropdown');
      if (!panel) return;
      const clickedInside = panel.contains(e.target)
        || avatar?.contains(e.target)
        || sidebarUser?.contains(e.target);
      if (!clickedInside) panel.classList.remove('open');
    });
  },

  updateProfileDropdown() {
    const profile  = SD.get(SD.KEYS.PROFILE) || {};
    const name     = profile.name     || 'Student';
    const email    = profile.email    || 'No email set';
    const branch   = profile.branch   || '';
    const semester = profile.semester || '';
    const role     = branch ? `${branch} | Sem ${semester}` : 'CSE Student';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'S';

    const pdAvatar = document.getElementById('pd-avatar');
    const pdName   = document.getElementById('pd-name');
    const pdEmail  = document.getElementById('pd-email');
    const pdRole   = document.getElementById('pd-role');
    if (pdAvatar) pdAvatar.textContent = initials;
    if (pdName)   pdName.textContent   = name;
    if (pdEmail)  pdEmail.textContent  = email;
    if (pdRole)   pdRole.textContent   = role;
  },

  logout() {
    // Best-effort: flush any pending cloud changes, then clear session + JWT.
    var done = function () {
      try {
        localStorage.removeItem('sd_session');
        sessionStorage.removeItem('sd_session');
        localStorage.removeItem('sd_token');
      } catch (e) {}
      window.location.replace('login.html');
    };
    try {
      if (window.CloudSync && window.API && window.API.isAuthed()) {
        Promise.resolve(window.CloudSync.push()).finally(done);
        return;
      }
    } catch (e) {}
    done();
  },

  // ---- Notification Panel ----
  initNotifications() {
    const btn = document.querySelector('.notification-btn');
    if (!btn) return;

    // Create panel if it doesn't exist
    if (!document.getElementById('notification-panel')) {
      const panel = document.createElement('div');
      panel.id = 'notification-panel';
      panel.className = 'notification-panel';
      panel.innerHTML = `
        <div class="notif-header">
          <span class="notif-title"><i class="fas fa-bell"></i> Notifications</span>
          <button class="notif-clear-btn" onclick="App.clearNotifications()" title="Mark all as read">
            <i class="fas fa-check-double"></i>
          </button>
        </div>
        <div class="notif-list" id="notif-list"></div>
        <div class="notif-footer">
          <a href="settings.html" class="notif-footer-link">
            <i class="fas fa-cog"></i> Notification Settings
          </a>
        </div>`;
      document.body.appendChild(panel);
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const panel = document.getElementById('notification-panel');
      const isOpen = panel.classList.contains('open');
      panel.classList.toggle('open', !isOpen);
      if (!isOpen) {
        this.renderNotifications();
        // Position panel below button
        const rect = btn.getBoundingClientRect();
        panel.style.top  = (rect.bottom + 8) + 'px';
        panel.style.right = (window.innerWidth - rect.right) + 'px';
        // Remove dot when opened
        const dot = btn.querySelector('.notification-dot');
        if (dot) dot.style.display = 'none';
      }
    });

    // Close panel when clicking outside
    document.addEventListener('click', (e) => {
      const panel = document.getElementById('notification-panel');
      if (panel && !panel.contains(e.target) && !btn.contains(e.target)) {
        panel.classList.remove('open');
      }
    });

    this.updateNotificationDot();
  },

  // Build notifications from stored data
  buildNotifications() {
    const notes = [];
    const today = new Date();

    // Check pending assignments
    const assignments = SD.getArray(SD.KEYS.ASSIGNMENTS);
    const pending = assignments.filter(a => !a.completed);
    const overdue  = pending.filter(a => a.dueDate && new Date(a.dueDate) < today);
    const dueSoon  = pending.filter(a => {
      if (!a.dueDate) return false;
      const d = (new Date(a.dueDate) - today) / 86400000;
      return d >= 0 && d <= 2;
    });

    overdue.forEach(a => {
      notes.push({ type: 'danger', icon: 'fa-exclamation-circle', title: 'Overdue Assignment', body: `"${a.title}" (${a.subject || 'General'}) was due on ${a.dueDate}`, time: 'Past due', link: 'assignments.html' });
    });
    dueSoon.forEach(a => {
      const d = Math.ceil((new Date(a.dueDate) - today) / 86400000);
      notes.push({ type: 'warning', icon: 'fa-clock', title: 'Assignment Due Soon', body: `"${a.title}" due in ${d === 0 ? 'today' : d + ' day(s)'}`, time: a.dueDate, link: 'assignments.html' });
    });

    // Check exams coming up
    const exams = SD.getArray(SD.KEYS.EXAMS);
    const upcomingExams = exams.filter(e => !e.completed && e.date && new Date(e.date) > today);
    upcomingExams.slice(0, 2).forEach(ex => {
      const d = Math.ceil((new Date(ex.date) - today) / 86400000);
      if (d <= 7) {
        notes.push({ type: d <= 2 ? 'danger' : 'primary', icon: 'fa-file-alt', title: 'Exam Coming Up', body: `${ex.name || ex.subject} in ${d} day(s)`, time: ex.date, link: 'exams.html' });
      }
    });

    // Attendance warnings
    const attendance = SD.getArray(SD.KEYS.ATTENDANCE);
    const lowAtt = attendance.filter(s => {
      if (!s.total || s.total === 0) return false;
      return (s.attended / s.total) < 0.75;
    });
    lowAtt.forEach(s => {
      const pct = Math.round((s.attended / s.total) * 100);
      notes.push({ type: 'warning', icon: 'fa-user-times', title: 'Low Attendance', body: `${s.subject || 'A subject'} is at ${pct}% — below 75%`, time: 'Attendance alert', link: 'attendance.html' });
    });

    // Streak reminder
    const streak = SD.getStreak();
    if (streak > 0) {
      notes.push({ type: 'success', icon: 'fa-fire', title: `🔥 ${streak}-Day Streak!`, body: 'Keep opening the app daily to maintain your streak.', time: 'Today', link: 'dashboard.html' });
    }

    // Default welcome if nothing else
    if (notes.length === 0) {
      notes.push({ type: 'info', icon: 'fa-info-circle', title: 'All caught up!', body: 'No new notifications. Keep up the great work!', time: 'Now', link: null });
    }

    return notes;
  },

  renderNotifications() {
    const list = document.getElementById('notif-list');
    if (!list) return;
    const notes = this.buildNotifications();
    list.innerHTML = notes.map(n => `
      <div class="notif-item notif-${n.type}" ${n.link ? `onclick="window.location='${n.link}'"` : ''} style="${n.link ? 'cursor:pointer;' : ''}">
        <div class="notif-icon notif-icon-${n.type}"><i class="fas ${n.icon}"></i></div>
        <div class="notif-content">
          <div class="notif-item-title">${n.title}</div>
          <div class="notif-item-body">${n.body}</div>
          <div class="notif-item-time">${n.time}</div>
        </div>
      </div>`).join('');
  },

  clearNotifications() {
    const list = document.getElementById('notif-list');
    if (list) {
      list.innerHTML = `<div class="notif-item notif-info">
        <div class="notif-icon notif-icon-success"><i class="fas fa-check-double"></i></div>
        <div class="notif-content"><div class="notif-item-title">All cleared</div><div class="notif-item-body">No pending notifications.</div></div>
      </div>`;
    }
  },

  updateNotificationDot() {
    const notes = this.buildNotifications();
    const hasImportant = notes.some(n => n.type === 'danger' || n.type === 'warning');
    const dot = document.querySelector('.notification-dot');
    if (dot) dot.style.display = hasImportant ? '' : 'none';
  },

  updateGreeting() {
    const el = document.getElementById('greeting-text');
    if (!el) return;
    const h = new Date().getHours();
    let g = h < 12 ? '☀️ Good Morning' : h < 17 ? '🌤️ Good Afternoon' : '🌙 Good Evening';
    const profile = SD.get(SD.KEYS.PROFILE);
    const name = profile?.name || 'Student';
    el.innerHTML = `${g}, <span>${name}</span>!`;
  },

  updateProfileDisplay() {
    const profile = SD.get(SD.KEYS.PROFILE);
    const name = profile?.name || 'Student';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

    document.querySelectorAll('.navbar-avatar, .sidebar-avatar').forEach(el => {
      if (!el.querySelector('img')) el.textContent = initials;
    });

    document.querySelectorAll('.sidebar-user-name').forEach(el => {
      el.textContent = name;
    });

    document.querySelectorAll('.sidebar-user-role').forEach(el => {
      el.textContent = profile?.branch ? `${profile.branch} | Sem ${profile.semester || '?'}` : 'CSE Student';
    });
  },

  // Toast notification system
  toast(message, type = 'info', duration = 3000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-circle', info: 'fa-info-circle' };
    const colors = { success: '#10B981', error: '#EF4444', warning: '#F59E0B', info: '#3B82F6' };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}" style="color:${colors[type]}"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  // Confirm dialog
  confirm(message, title = 'Are you sure?', onConfirm) {
    let dialog = document.getElementById('confirm-dialog');
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = 'confirm-dialog';
      dialog.className = 'confirm-dialog';
      dialog.innerHTML = `
        <div class="confirm-box">
          <h4 id="confirm-title"></h4>
          <p id="confirm-message"></p>
          <div class="confirm-actions">
            <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
            <button class="btn btn-danger" id="confirm-ok">Delete</button>
          </div>
        </div>`;
      document.body.appendChild(dialog);
    }

    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    dialog.classList.add('active');

    const ok = document.getElementById('confirm-ok');
    const cancel = document.getElementById('confirm-cancel');

    const close = () => dialog.classList.remove('active');
    const handler = () => { onConfirm(); close(); ok.removeEventListener('click', handler); };

    ok.addEventListener('click', handler);
    cancel.addEventListener('click', close);
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  },

  // Counter animation
  animateCounter(el, target, duration = 1500, suffix = '') {
    const start = 0;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    };
    let startTime = null;
    requestAnimationFrame(step);
  }
};

// Modal helpers
function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('active');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('active');
}

function initModals() {
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  });
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay')?.classList.remove('active');
    });
  });
}

// Tabs
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      const container = btn.closest('.tab-container') || document;
      container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      container.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const content = container.querySelector(`[data-tab-content="${target}"]`);
      if (content) content.classList.add('active');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  App.init();
  initModals();
  initTabs();
});

window.App = App;
window.openModal = openModal;
window.closeModal = closeModal;
