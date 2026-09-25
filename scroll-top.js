/* ============================================
   SCROLL-TOP.JS - Scroll to Top Button
   ============================================ */

const ScrollTop = {
  init() {
    // Create button if not exists
    let btn = document.getElementById('scroll-top-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'scroll-top-btn';
      btn.setAttribute('aria-label', 'Scroll to top');
      btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
      document.body.appendChild(btn);
    }

    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
};

document.addEventListener('DOMContentLoaded', () => ScrollTop.init());
window.ScrollTop = ScrollTop;
