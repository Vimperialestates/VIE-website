/* =====================================================================
   ABOUT US — everything you will ever edit is the two lists below.

   LEADERS  → big "message" blocks (CEO now; add CFO, COO later)
   TEAM     → employee cards

   TO ADD A CFO OR COO: copy the CEO block, paste it under it (add a comma
   between blocks), then change the name, role, photo and message.
   The page lays it out automatically (sides alternate).

   PHOTOS (3 easy ways, for every person):
     1. Just the file name:   img:'rajesh.jpg'      (file lives in /images/team/)
     2. A full path:          img:'../images/team/rajesh.jpg'
     3. Nothing at all:       leave img out, and name the file after the person,
                              e.g. 'Rajesh Shrestha' -> /images/team/rajesh-shrestha.jpg
                              (.webp, .jpg, .jpeg and .png are all tried)
   Tip: portrait photos, about 800 x 1000 px (4:5). If a photo is missing, a
   placeholder silhouette shows instead, so the page never breaks.
   ===================================================================== */
(function () {
  'use strict';

  var LEADERS = [
    {
      name:  'Vishal Chand',
      role:  'Chief Executive Officer',
      short: 'CEO',                                 // used in "Message from the CEO"
      img:   'Vishal.png',
      message: [                                    // one string per paragraph
        'At V.IMPERIAL ESTATE, our vision is to build beyond expectations, create meaningful experiences, and shape spaces that inspire generations. Through excellence, integrity, and innovation, we strive to leave a lasting legacy.',
        'Together, we build the future.'
      ]
    }
    /* ---- ADD MORE LEADERS HERE, e.g. (remove the comment marks) ----
    ,{
      name:  'CFO Name',
      role:  'Chief Financial Officer',
      short: 'CFO',
      img:   'leader2.svg',
      message: ['Message from the CFO...']
    }
    ,{
      name:  'COO Name',
      role:  'Chief Operating Officer',
      short: 'COO',
      img:   'leader3.svg',
      message: ['Message from the COO...']
    }
    ------------------------------------------------------------------ */
  ];

  var TEAM = [
    { name:'Smriti Rai', role:'Marketing Officer',    dept:'Marketing',  img:'smriti.png' },
    { name:'Nirmal Bohora', role:'Site Supervisor',   dept:'Projects',    img:'Nirmal.png' },
    { name:'Sanam Rai', role:'Marketing Associate',      dept:'Marketing',  img:'Sanam.png' },
    { name:'Team Member 04', role:'Project Manager',  dept:'Projects',    img:'m4.svg' },
    { name:'Team Member 05', role:'Project Manager',      dept:'Projects',  img:'m5.svg' },
    { name:'Team Member 06', role:'Accounts Officer',   dept:'Business',  img:'m6.svg' }
    /* add people here:  ,{ name:'Full Name', role:'Position', dept:'Design', img:'file.jpg' } */
  ];

  var FOLDER = '../images/team/';
  var PLACEHOLDER = FOLDER + 'placeholder.svg';
  var EXTS = ['webp', 'jpg', 'jpeg', 'png'];

  function slug(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  /* first photo to try for a person */
  function photo(p) {
    if (p.img) return /[\/]/.test(p.img) ? p.img : FOLDER + p.img;
    return FOLDER + slug(p.name) + '.' + EXTS[0];
  }

  /* ------------------------------------------------------------------ */
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }

  var SIGN = '<svg class="ab-sign" viewBox="0 0 220 60" aria-hidden="true"><path pathLength="1" d="M6 40C20 8 30 8 28 30S20 52 36 34s18-22 24-6-8 22 6 10 14-24 24-12-4 18 8 8 18-16 26-6 6 12 14 4 20-18 30-8 8 10 18 2 22-4 28-6"/></svg>';
  var QUOTE = '<svg class="ab-q" viewBox="0 0 64 48" aria-hidden="true"><path d="M0 48V28C0 12 8 2 24 0l2 8C16 11 13 17 13 24h13v24H0Zm36 0V28C36 12 44 2 60 0l2 8C52 11 49 17 49 24h13v24H36Z"/></svg>';

  /* ---- leaders ---- */
  var L = $('abLeaders');
  L.innerHTML = LEADERS.map(function (p, i) {
    var paras = (p.message || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    var kicker = p.message && p.message.length ? 'Message from the ' + esc(p.short || p.role) : esc(p.role);
    return '<article class="ab-leader ' + (i % 2 ? 'rev ' : '') + (i % 2 ? 'alt' : '') + '">' +
      '<figure class="ab-portrait"><div class="arch"><img src="' + esc(photo(p)) + '" data-slug="' + slug(p.name) + '" data-auto="' + (p.img ? '' : '1') + '" alt="' + esc(p.name + ', ' + p.role) + '" width="800" height="1000" loading="' + (i ? 'lazy' : 'eager') + '" decoding="async"></div>' +
      '<span class="ring" aria-hidden="true"></span></figure>' +
      '<div class="ab-msg"><p class="ab-kicker">' + kicker + '</p>' + QUOTE +
      '<div class="ab-text">' + paras + '</div>' + SIGN +
      '<p class="ab-name"><b>' + esc(p.name) + '</b><span>' + esc(p.role) + '</span></p></div></article>';
  }).join('');

  /* ---- team ---- */
  var G = $('abGrid');
  G.innerHTML = TEAM.map(function (p, i) {
    return '<article class="ab-card" data-dept="' + esc(p.dept || '') + '" style="--i:' + (i % 4) + '">' +
      '<div class="ph"><img src="' + esc(photo(p)) + '" data-slug="' + slug(p.name) + '" data-auto="' + (p.img ? '' : '1') + '" alt="' + esc(p.name) + '" width="800" height="1000" loading="lazy" decoding="async">' +
      '<span class="bar" aria-hidden="true"></span></div>' +
      '<h3>' + esc(p.name) + '</h3><p>' + esc(p.role) + '</p></article>';
  }).join('');

  /* ---- department chips (only shown if there is more than one department) ---- */
  var depts = [];
  TEAM.forEach(function (p) { if (p.dept && depts.indexOf(p.dept) < 0) depts.push(p.dept); });
  var chips = $('abChips');
  if (depts.length > 1) {
    chips.innerHTML = ['All'].concat(depts).map(function (d, i) {
      return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" class="' + (i === 0 ? 'on' : '') + '" data-d="' + (i === 0 ? '' : esc(d)) + '">' + esc(d) + '</button>';
    }).join('');
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(chips.children, function (c) { var on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-selected', on); });
      var d = b.getAttribute('data-d'), n = 0;
      [].forEach.call(G.children, function (card) {
        var show = !d || card.getAttribute('data-dept') === d;
        card.hidden = !show;
        if (show) { card.classList.remove('in'); void card.offsetWidth; card.style.setProperty('--i', n++ % 4); card.classList.add('in'); }
      });
    });
  } else chips.hidden = true;

  /* ---- missing photo → placeholder ---- */
  [].forEach.call(document.querySelectorAll('.ab-page img'), function (img) {
    var tries = 1;                                       /* extensions already tried when no img was given */
    img.addEventListener('error', function () {
      if (img.getAttribute('data-auto') === '1' && tries < EXTS.length) {
        img.src = FOLDER + img.getAttribute('data-slug') + '.' + EXTS[tries++];
      } else if (img.src.indexOf('placeholder.svg') < 0) img.src = PLACEHOLDER;
    });
  });

  /* ---- reveal on scroll ---- */
  var targets = [].slice.call(document.querySelectorAll('.ab-leader, .ab-card, .ab-team-head'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .18 });
    targets.forEach(function (t) { io.observe(t); });
  } else targets.forEach(function (t) { t.classList.add('in'); });

  /* ---- gentle parallax on leader portraits (desktop) ---- */
  var ports = [].slice.call(document.querySelectorAll('.ab-portrait'));
  if (!reduce && matchMedia('(min-width:901px)').matches && ports.length) {
    var tick = false;
    function par() {
      tick = false; var vh = innerHeight;
      ports.forEach(function (p) {
        var r = p.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var k = (r.top + r.height / 2 - vh / 2) / vh;      // -1 .. 1
        p.style.setProperty('--py', (k * -28).toFixed(1) + 'px');
      });
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(par); } }, { passive: true });
    par();
  }
})();
