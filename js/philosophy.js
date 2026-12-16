

/* ---------- Scroll reveal ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ---------- Gentle statue parallax ---------- */
const statue = document.querySelector('.ph-statue');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (statue && !reduceMotion) {
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = Math.min(window.scrollY, 700);
      statue.style.translate = '0 ' + (y * 0.12) + 'px';
      ticking = false;
    });
  }, { passive: true });
}
