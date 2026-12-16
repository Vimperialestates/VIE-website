/* Services page: scroll stacking, drawing triggers, side rail, parallax */
(() => {
  const root = document.querySelector('.sv-page');
  if (!root) return;

  const panels = [...root.querySelectorAll('.sv-panel')];
  const stack = root.querySelector('.sv-stack');
  const rail = root.querySelector('.sv-rail');
  const railLinks = rail ? [...rail.querySelectorAll('a')] : [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width: 901px)');

  /* Start the drawing / text animation when a panel scrolls into view */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-active'); io.unobserve(e.target); }
    });
  }, { threshold: 0.3 });
  panels.forEach(p => io.observe(p));

  /* Scroll-driven effects: previous card shrinks and dims as the next slides over it */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let ticking = false;

  function frame() {
    ticking = false;
    const vh = window.innerHeight;
    let active = 0;

    panels.forEach((p, i) => {
      const next = panels[i + 1];
      const top = p.getBoundingClientRect().top;
      const covered = (next && desktop.matches) ? clamp(1 - next.getBoundingClientRect().top / vh, 0, 1) : 0;
      p.style.setProperty('--p', covered.toFixed(3));
      p.style.setProperty('--e', clamp(top / vh, 0, 1).toFixed(3));
      if (top <= vh * 0.5) active = i;
    });

    if (rail) {
      const sr = stack.getBoundingClientRect();
      rail.classList.toggle('on', desktop.matches && sr.top < vh * 0.5 && sr.bottom > vh * 0.5);
      rail.dataset.tone = panels[active].dataset.tone || 'dark';
      railLinks.forEach((a, i) => a.classList.toggle('cur', i === active));
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();

  /* Jump links (hero index + side rail). Sticky panels need a computed scroll position */
  function goTo(i) {
    const stackTop = stack.getBoundingClientRect().top + window.scrollY;
    let y;
    if (desktop.matches) {
      y = stackTop;
      for (let k = 0; k < i; k++) y += panels[k].offsetHeight;
    } else {
      y = panels[i].getBoundingClientRect().top + window.scrollY - 40;
    }
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  root.querySelectorAll('[data-go]').forEach(a => {
    a.addEventListener('click', (e) => { e.preventDefault(); goTo(+a.dataset.go); });
  });

  /* Gentle mouse parallax on the illustration and big number */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    panels.forEach(p => {
      p.addEventListener('mousemove', (e) => {
        const r = p.getBoundingClientRect();
        p.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        p.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      p.addEventListener('mouseleave', () => { p.style.setProperty('--mx', 0); p.style.setProperty('--my', 0); });
    });
  }
})();
