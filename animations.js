/* ============================================
   ANIMATIONS.JS - AOS, GSAP, Entrance Effects
   ============================================ */

const Animations = {
  init() {
    this.initAOS();
    this.initGSAP();
    this.initHoverEffects();
  },

  initAOS() {
    if (typeof AOS !== 'undefined') {
      AOS.init({
        duration: 700,
        easing: 'ease-out-cubic',
        once: true,
        offset: 60,
        delay: 50
      });
    }
  },

  initGSAP() {
    if (typeof gsap === 'undefined') return;

    // Animate stat cards with stagger
    const statCards = document.querySelectorAll('.stat-card');
    if (statCards.length) {
      gsap.fromTo(statCards,
        { opacity: 0, y: 40, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.1, ease: 'power3.out', delay: 0.3 }
      );
    }

    // Page hero animation
    const hero = document.querySelector('.page-hero');
    if (hero) {
      gsap.fromTo(hero,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }
      );
    }

    // Cards
    const cards = document.querySelectorAll('.card:not(.stat-card)');
    if (cards.length) {
      gsap.fromTo(cards,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out', delay: 0.5 }
      );
    }
  },

  initHoverEffects() {
    // Add ripple effect to primary buttons
    document.querySelectorAll('.btn-primary, .hero-btn-primary').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const ripple = document.createElement('span');
        ripple.style.cssText = `
          position: absolute;
          width: 20px;
          height: 20px;
          background: rgba(255,255,255,0.4);
          border-radius: 50%;
          left: ${x - 10}px;
          top: ${y - 10}px;
          animation: ripple 0.6s ease forwards;
          pointer-events: none;
        `;
        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
      });
    });
  },

  // Counter animation for numbers
  countUp(el, target, duration = 1500, suffix = '') {
    if (!el) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = Math.floor(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },

  // Animate number when in viewport
  initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.dataset.count);
          const suffix = el.dataset.suffix || '';
          this.countUp(el, target, 1800, suffix);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(el => observer.observe(el));
  }
};

document.addEventListener('DOMContentLoaded', () => {
  Animations.init();
  Animations.initCounters();
});

window.Animations = Animations;
