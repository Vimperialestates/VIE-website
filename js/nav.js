/* Side nav: opens on hover (desktop, handled in CSS) and on click (mobile).
   Skip this file if your page already loads the nav script from philosophy.js. */
(() => {
  const nav = document.querySelector('.side-nav');
  const hamburger = document.querySelector('.hamburger');
  if (!nav || !hamburger) return;

  window.toggleSideMenu = function () {
    const isOpen = nav.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen);
  };
  function close() {
    nav.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  }
  nav.querySelectorAll('.side-menu a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('click', e => { if (!nav.contains(e.target)) close(); });
})();
