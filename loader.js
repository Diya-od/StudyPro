/* ============================================
   LOADER.JS - Page Loading Animation
   ============================================ */

const Loader = {
  init() {
    const loader = document.getElementById('page-loader');
    if (!loader) return;

    let done = false;

    const hide = () => {
      if (done) return;
      done = true;
      // Clear emergency kill timer if it exists
      if (window.__loaderKill) clearTimeout(window.__loaderKill);
      // Use CSS class for smooth fade
      loader.classList.add('hidden');
      // Forcibly remove from DOM after fade completes
      setTimeout(() => {
        loader.style.display = 'none';
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      }, 520);
    };

    // Try window load event
    if (document.readyState === 'complete') {
      // Already loaded — hide after brief delay
      setTimeout(hide, 300);
    } else {
      window.addEventListener('load', () => setTimeout(hide, 300));
    }

    // HARD FALLBACK: always hide within 1.5s, no matter what
    // This fixes file:// protocol + slow/offline CDN scripts
    setTimeout(hide, 1500);
  }
};

document.addEventListener('DOMContentLoaded', () => Loader.init());
window.Loader = Loader;
