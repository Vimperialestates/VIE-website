/* Contact page — "Copy number" button. Everything else is plain links (edit them in contact.html). */
(function () {
  'use strict';
  var btn = document.getElementById('ctCopy');
  if (!btn) return;
  var label = btn.textContent;
  btn.addEventListener('click', function () {
    var text = btn.getAttribute('data-copy') || '';
    function done() {
      btn.textContent = 'Copied ✓'; btn.classList.add('done');
      setTimeout(function () { btn.textContent = label; btn.classList.remove('done'); }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  });
})();
