/* Projects page — edit the PROJECTS list below with your real projects.
   img:    path to the photo (relative to the page). Put your own photos in /images/projects/
   status: "ongoing" | "completed" | "upcoming"
   wide:   true makes the tile twice as wide in the grid
   progress (ongoing only): 0-100                                                          */
(function () {
  'use strict';

  var PROJECTS = [
    { id:'p01', status:'ongoing',   wide:false, img:'../images/p01.svg', title:'Chaulani Academy',  type:'Sports Academy',   location:'Dhangadhi',  size:'42,000 sq ft', timeline:'2025 – 2027', progress:72,
      desc:'A modern sports academy designed to nurture athletic talent, featuring dedicated training facilities, professional coaching spaces, and dynamic recreational areas that inspire performance, discipline, and teamwork.', tags:['Swimming Pool','Footsal','Cricket'] },
    { id:'p03', status:'upcoming', wide:false, img:'../images/p03.svg', title:'Sathi Hotel',       type:'Hospitality',         location:'Dhangadhi',    size:'38,000 sq ft', timeline:'2027 – 2029', launch:'2029',
      desc:'A contemporary hotel designed to deliver a refined hospitality experience, featuring elegant interiors, thoughtfully planned spaces, and premium amenities that blend comfort, luxury, and timeless architectural appeal.', tags:['Hospitality','Hotel','Commercial'] },
    { id:'p04', status:'ongoing',   wide:false, img:'../images/p02.svg', title:'Home',    type:'Private Residence',       location:'Dhungebazar',   size:'1200 sq ft',    timeline:'2025 – 2026', progress:80,
      desc:'A contemporary private residence designed with thoughtful architecture, spacious interiors, and elegant detailing, creating a perfect balance of comfort, functionality, and timeless living.', tags:['3 storey','Parking','Landscape'] },
    { id:'p05', status:'completed', wide:true,  img:'../images/p05.svg', title:'Courtyard Residences',type:'Gated Community',     location:'Bhaktapur',  size:'2.5 acres',    timeline:'2021 – 2023', handover:'2023',
      desc:'Low-rise homes grouped around shared courtyards and mature trees, planned for community living.', tags:['Residential','Community','Landscape'] },
    { id:'p06', status:'upcoming',  wide:true,  img:'../images/p06.svg', title:'Cafe',       type:'Cafe and Resturant',  location:'Kathmandu',  size:'28,00 sq ft', timeline:'Launching 2027', launch:'2027',
      desc:'A contemporary café designed with a warm and inviting atmosphere, featuring thoughtfully curated interiors, comfortable seating, and elegant details that create a welcoming space for connection and relaxation. Currently in design and approvals.', tags:['Coffee','Food','Parking'] },
    { id:'p07', status:'completed', wide:false, img:'../images/p07.svg', title:'Central Offices',     type:'Office Building',     location:'Kathmandu',  size:'31,000 sq ft', timeline:'2022 – 2023', handover:'2023',
      desc:'Efficient, light-filled workspaces behind a calm, gridded façade.', tags:['Commercial','Offices'] },
    

  ];

  var LABEL = { ongoing:'Ongoing', completed:'Completed', upcoming:'Upcoming' };
  var grid = document.getElementById('pjGrid');
  if (!grid) return;
  var filterBox = document.querySelector('.pj-filter');
  var bar = filterBox.querySelector('.pj-bar');
  var modal = document.getElementById('pjModal');
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 'all', openIdx = -1, lastFocus = null, tiles = [];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }

  /* ---- build tiles ---- */
  grid.innerHTML = PROJECTS.map(function (p, i) {
    return '<button type="button" class="pj-tile' + (p.wide ? ' w' : '') + '" data-i="' + i + '" data-s="' + p.status + '" aria-label="' + esc(p.title + ', ' + LABEL[p.status] + ' project. View details') + '">' +
      '<img src="' + p.img + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async">' +
      '<span class="pj-dot ' + p.status + '">' + LABEL[p.status] + '</span>' +
      '<span class="pj-cap"><b>' + esc(p.title) + '</b><i>|</i><span>' + esc(p.type) + '</span><em>View details</em></span></button>';
  }).join('');
  tiles = [].slice.call(grid.querySelectorAll('.pj-tile'));

  /* ---- counts ---- */
  ['all', 'ongoing', 'completed', 'upcoming'].forEach(function (k) {
    var n = k === 'all' ? PROJECTS.length : PROJECTS.filter(function (p) { return p.status === k; }).length;
    var el = filterBox.querySelector('[data-count="' + k + '"]'); if (el) el.textContent = n;
  });

  /* ---- reveal on scroll ---- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12 }) : null;
  function reveal(list) {
    list.forEach(function (t, i) {
      t.classList.remove('in', 'out'); void t.offsetWidth;
      t.style.setProperty('--d', (i % 4) * 0.08 + 's');
      if (io) io.observe(t); else t.classList.add('in');
    });
  }
  reveal(tiles);

  /* ---- filtering ---- */
  function moveBar(btn) {
    if (!btn) return;
    bar.style.height = btn.offsetHeight + 'px';
    bar.style.transform = 'translateY(' + btn.offsetTop + 'px)';
  }
  function visible() { return tiles.filter(function (t) { return !t.hidden; }); }

  function setFilter(f, push) {
    if (f === current && push !== 'init') return;
    current = f;
    [].forEach.call(filterBox.querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-f') === f; b.classList.toggle('on', on);
      if (on) moveBar(b);
    });
    if (push === true && history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname + location.search : '#' + f);
    var old = grid.querySelector('.pj-empty'); if (old) old.remove();
    tiles.forEach(function (t) { if (!t.hidden) { t.classList.remove('in'); t.classList.add('out'); } });
    setTimeout(function () {
      tiles.forEach(function (t) { t.hidden = !(f === 'all' || t.getAttribute('data-s') === f); t.style.display = t.hidden ? 'none' : ''; });
      reveal(visible());
    }, push === 'init' || reduce ? 0 : 280);
  }
  filterBox.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]'); if (b) setFilter(b.getAttribute('data-f'), true);
  });

  /* ---- detail window ---- */
  function fact(k, v) { return '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>'; }

  function fill(i, swap) {
    var p = PROJECTS[i]; openIdx = i;
    var img = $('pjmImg');
    if (swap) { img.classList.remove('swap'); void img.offsetWidth; img.classList.add('swap'); }
    img.src = p.img; img.alt = p.title;
    $('pjmPill').textContent = LABEL[p.status];
    $('pjmKicker').textContent = p.type + ' · ' + p.location;
    $('pjmTitle').textContent = p.title;
    $('pjmDesc').textContent = p.desc;
    var prog = $('pjmProg');
    if (p.status === 'ongoing') {
      prog.hidden = false; $('pjmProgLabel').textContent = 'Construction progress'; $('pjmProgVal').textContent = p.progress + '%';
      $('pjmBar').style.width = '0';
      requestAnimationFrame(function () { requestAnimationFrame(function () { $('pjmBar').style.width = p.progress + '%'; }); });
    } else prog.hidden = true;
    var f = fact('Location', p.location) + fact('Type', p.type) + fact('Size', p.size) + fact('Timeline', p.timeline);
    if (p.status === 'completed') f += fact('Handed over', p.handover);
    if (p.status === 'upcoming') f += fact('Expected launch', p.launch);
    $('pjmFacts').innerHTML = f;
    $('pjmTags').innerHTML = p.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }

  function openModal(i, trigger) {
    lastFocus = trigger || document.activeElement;
    fill(i, false);
    modal.hidden = false; document.body.classList.add('pj-lock');
    void modal.offsetWidth; modal.classList.add('open');
    modal.querySelector('.pj-x').focus();
  }
  function closeModal() {
    modal.classList.remove('open'); document.body.classList.remove('pj-lock');
    setTimeout(function () { modal.hidden = true; }, reduce ? 0 : 450);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function step(d) {
    var vis = visible().map(function (t) { return +t.getAttribute('data-i'); });
    if (!vis.length) return;
    var pos = vis.indexOf(openIdx); pos = (pos + d + vis.length) % vis.length;
    fill(vis[pos], true);
  }

  grid.addEventListener('click', function (e) {
    var t = e.target.closest('.pj-tile'); if (t) openModal(+t.getAttribute('data-i'), t);
  });
  modal.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeModal(); });
  modal.querySelector('.pj-prev').addEventListener('click', function () { step(-1); });
  modal.querySelector('.pj-next').addEventListener('click', function () { step(1); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') { /* keep focus inside the window */
      var f = [].slice.call(modal.querySelectorAll('button')).filter(function (b) { return b.offsetParent !== null; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* start on #ongoing / #completed / #upcoming if the link has it */
  var h = (location.hash || '').replace('#', '');
  var start = LABEL[h] ? h : 'all';
  current = '__none__'; setFilter(start, 'init');
  window.addEventListener('load', function () { moveBar(filterBox.querySelector('.on')); });
  window.addEventListener('resize', function () { moveBar(filterBox.querySelector('.on')); });
})();
