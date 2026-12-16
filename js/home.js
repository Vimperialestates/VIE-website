
(function () {
  'use strict';
  var hero = document.getElementById('hmHero');
  if (!hero || !window.matchMedia) return;
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var raf = 0, x = 0, y = 0;
  hero.addEventListener('mousemove', function (e) {
    var r = hero.getBoundingClientRect();
    x = (e.clientX - r.left) / r.width - .5; y = (e.clientY - r.top) / r.height - .5;
    if (!raf) raf = requestAnimationFrame(function () {
      raf = 0; hero.style.setProperty('--mx', x.toFixed(3)); hero.style.setProperty('--my', y.toFixed(3));
    });
  });
  hero.addEventListener('mouseleave', function () { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });
})();

