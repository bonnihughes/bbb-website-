(function () {
  // Carousels: arrows move one card; the supplier logos drift on their own until touched
  function nudge(rail, dir) {
    var kids = rail.children;
    var pitch = kids.length > 1 ? kids[1].offsetLeft - kids[0].offsetLeft : Math.round(rail.clientWidth * 0.85);
    if (!pitch) return;
    var i = Math.max(0, Math.min(Math.round(rail.scrollLeft / pitch) + dir, kids.length - 1));
    rail.scrollTo({ left: Math.min(i * pitch, rail.scrollWidth - rail.clientWidth), behavior: 'smooth' });
  }
  var map = { suppliers: 'logos', reviews: 'reviews', destinations: 'dest' };
  document.querySelectorAll('button[aria-label^="Previous "], button[aria-label^="Next "]').forEach(function (b) {
    var parts = b.getAttribute('aria-label').split(' ');
    var rail = document.querySelector('[data-rail="' + (map[parts[1]] || parts[1]) + '"]');
    if (!rail) return;
    b.addEventListener('click', function () { if (rail.dataset.rail === 'logos') rail._paused = true; nudge(rail, parts[0] === 'Next' ? 1 : -1); });
  });
  var logos = document.querySelector('[data-rail="logos"]');
  if (logos && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ['mouseenter', 'focusin'].forEach(function (e) { logos.addEventListener(e, function () { logos._hover = true; }); });
    ['mouseleave', 'focusout'].forEach(function (e) { logos.addEventListener(e, function () { logos._hover = false; }); });
    setInterval(function () {
      if (logos._paused || logos._hover) return;
      var max = logos.scrollWidth - logos.clientWidth;
      if (max <= 0) return;
      if (logos.scrollLeft >= max - 4) logos.scrollTo({ left: 0, behavior: 'smooth' }); else nudge(logos, 1);
    }, 2600);
  }

  // Reviews: "Read full review" opens the whole review
  document.querySelectorAll('button').forEach(function (b) {
    if (b.textContent.trim() !== 'Read full review') return;
    var q = b.previousElementSibling;
    if (!q) return;
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      q.style.webkitLineClamp = open ? 'unset' : '6';
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'Show less' : 'Read full review';
    });
  });

  // Contact form: saved to the enquiries sheet and emailed to Bonni
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzxk20ZLNc5Lh917xKybLf5Fpfs3Pzspuq06SJgSARLaR4BpmheypUKJoEDUeRAVsbRTg/exec';
  document.querySelectorAll('form[data-bbb-form]').forEach(function (form) {
    var note = Array.prototype.find.call(form.querySelectorAll('p, span'), function (el) { return /working days/.test(el.textContent); });
    var button = form.querySelector('button[type="submit"], button:not([type])');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new URLSearchParams();
      data.append('enquiry_type', form.getAttribute('data-bbb-form'));
      new FormData(form).forEach(function (v, k) { if (v) data.append(k, v); });
      var first = data.get('firstName') || '', last = data.get('lastName') || '';
      if (first || last) data.append('name', (first + ' ' + last).trim());
      if (data.get('message')) data.append('notes', data.get('message'));
      if (button) { button.disabled = true; button.dataset.label = button.textContent; button.textContent = 'Sending…'; }
      fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: data }).then(function () {
        form.reset();
        if (note) note.textContent = "Thanks for your message, I'll get back to you real soon!";
        if (button) { button.textContent = 'Sent'; }
      }, function () {
        if (note) note.textContent = "That didn't send. Please try again, or email bonnihughes@thegood.co.uk.";
        if (button) { button.disabled = false; button.textContent = button.dataset.label; }
      });
    });
  });
})();
