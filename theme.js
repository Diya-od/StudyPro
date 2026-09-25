/* ============================================
   THEME.JS - Dark/Light Mode Toggle
   ============================================ */

const ThemeManager = {
  init() {
    const saved = localStorage.getItem('sd_theme');
    if (saved === 'light') {
      document.body.classList.add('light-mode');
    }
    this.updateIcons();
    this.bindToggle();
  },

  toggle() {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('sd_theme', isLight ? 'light' : 'dark');
    this.updateIcons();
  },

  updateIcons() {
    const isLight = document.body.classList.contains('light-mode');
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      const moon = btn.querySelector('.icon-moon');
      const sun  = btn.querySelector('.icon-sun');
      if (moon) moon.style.opacity = isLight ? '0' : '1';
      if (sun)  sun.style.opacity  = isLight ? '1' : '0';
    });
  },

  bindToggle() {
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
    });
  }
};

document.addEventListener('DOMContentLoaded', () => ThemeManager.init());
window.ThemeManager = ThemeManager;
