/* Accessibility options panel, and on long guides a reading bar, time to read, summary and jump links */
(function () {
  var root = document.documentElement, KEY = 'bbb-a11y';
  var OPTIONS = [
    ['bbb-calm', 'Calm mode', 'No sparkles, wand or movement'],
    ['bbb-big', 'Larger text', 'Makes everything a bit bigger'],
    ['bbb-font', 'Easy-read font', 'A plainer font, good for dyslexia'],
    ['bbb-space', 'More spacing', 'Extra space between lines'],
    ['bbb-contrast', 'Stronger contrast', 'Sharper text and colours'],
    ['bbb-links', 'Underline links', 'Makes links easy to spot'],
    ['bbb-guide-on', 'Reading guide', 'A band that follows your place']
  ];
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; if (localStorage.getItem('bbb-calm') === '1') saved['bbb-calm'] = 1; } catch (e) {}
  OPTIONS.forEach(function (o) { if (saved[o[0]]) root.classList.add(o[0]); });
  function save() {
    var s = {}; OPTIONS.forEach(function (o) { if (root.classList.contains(o[0])) s[o[0]] = 1; });
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  // Short summaries for long guides, written by Bonni
  var SUMMARIES = {
    "/travel-guides/bargain-disney-merch": ["Park merch is lovely but pricey, so buy most of it before you go.", "Ears, bubble wands and character clothes cost a fraction at Primark, Etsy, Amazon and B&M.", "Make your own autograph book, and pack thick Sharpies for gloved characters.", "Find popcorn buckets second-hand on Vinted, eBay or Facebook Marketplace."],
    "/travel-guides/disneyland-paris-visa-perks": ["Visa cardholders can claim up to four priority tickets for Mickey and the Magician at City Hall. Go early!", "Visa Premier, Platinum, Gold and Infinite cards get free shopping delivery to your Disney hotel or World of Disney.", "Priority seating at Stitch Live! is nice, but rarely needed.", "Take your Visa card and ID, and check the perks before you travel, as they can change."],
    "/travel-guides/first-disney-cruise": ["Disney ships have kids’ clubs, adult-only spaces, nightly shows and characters on board.", "Rotational dining means a new themed restaurant each night, with the same serving team.", "Eight ships sail the Caribbean and Bahamas, Europe, Alaska and across the Atlantic.", "Book early, arrive the day before you sail and pack a day bag for embarkation day."],
    "/travel-guides/skiptax": ["UK residents can claim back French VAT on Disneyland Paris shopping with the SkipTax app.", "You need to spend over €100 in one shop and keep everything unused until you leave France.", "Upload receipts on the day, then validate at a PABLO machine before you leave France. Miss this and there’s no refund.", "Use my code P97W2NDM for an extra 1% on your refund."],
    "/travel-guides/under-3s": ["Disney goes by age, not height, so go before your little one turns 3.", "Under-3s get free park tickets, free stays in your Disney hotel room and free buffet food.", "Under-2s can fly as a lap infant for a fraction of the price of a seat.", "Disney cruises are different and do charge for little ones."],
    "/travel-guides/walt-disney-world-first-trip": ["Fly direct to Orlando (around 9 to 10 hours) and apply for your ESTA in good time.", "Two weeks gives you time for jet lag, pool days and maybe Universal Orlando too.", "There are four theme parks: Magic Kingdom, EPCOT, Hollywood Studios and Animal Kingdom.", "Book dining early, start your days early, rest in the afternoon heat and don’t try to do it all."],
    '/travel-guides/disneyland-paris-meal-plans': [
      'Until 31 March 2027 you choose from Standard, Plus or Premium.',
      'From 1 April 2027 there are four new plans: Essential, Extra, Signature and Royal.',
      'Book your table-service restaurants as early as you can, the popular ones go first.',
      'Not sure which plan suits your family? I will match one to you for free.'
    ]
  };

  function a11yPanel() {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'bbb-a11y-btn';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'bbb-a11y-panel');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="#e9c490" stroke-width="1.5"/><circle cx="12" cy="6.3" r="1.7" fill="#e9c490"/><path d="M6.5 9.3l5.5 1.2 5.5-1.2M12 10.5v4.2m0 0l-2.6 4.6M12 14.7l2.6 4.6" fill="none" stroke="#e9c490" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Accessibility';
    var p = document.createElement('div');
    p.className = 'bbb-a11y-panel'; p.id = 'bbb-a11y-panel'; p.hidden = true;
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Accessibility options');
    var h = '<h2>Accessibility</h2><p>Make the site work your way. Your choices are remembered.</p>';
    OPTIONS.forEach(function (o) {
      h += '<label><span>' + o[1] + '<small>' + o[2] + '</small></span><input type="checkbox" data-opt="' + o[0] + '"' + (root.classList.contains(o[0]) ? ' checked' : '') + '></label>';
    });
    p.innerHTML = h + '<div class="row"><button type="button" class="reset">Reset all</button><button type="button" class="done">Done</button></div>';
    p.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-opt'); if (!k) return;
      root.classList.toggle(k, e.target.checked); save();
    });
    function close() { p.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    p.querySelector('.reset').addEventListener('click', function () {
      OPTIONS.forEach(function (o) { root.classList.remove(o[0]); });
      [].forEach.call(p.querySelectorAll('input'), function (i) { i.checked = false; }); save();
    });
    p.querySelector('.done').addEventListener('click', function () { close(); btn.focus(); });
    btn.addEventListener('click', function () {
      p.hidden = !p.hidden; btn.setAttribute('aria-expanded', p.hidden ? 'false' : 'true');
      if (!p.hidden) p.querySelector('input').focus();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { close(); btn.focus(); } });
    document.body.appendChild(p); document.body.appendChild(btn);

    var g = document.createElement('div'); g.className = 'bbb-guide'; g.setAttribute('aria-hidden', 'true');
    document.body.appendChild(g);
    function moveGuide(y) { g.style.top = y + 'px'; }
    document.addEventListener('pointermove', function (e) { moveGuide(e.clientY); }, { passive: true });
    document.addEventListener('touchmove', function (e) { if (e.touches[0]) moveGuide(e.touches[0].clientY); }, { passive: true });
    moveGuide(innerHeight / 2);
  }

  function slug(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function guideTools() {
    var art = document.querySelector('article');
    if (!art) return;
    var heads = [].filter.call(art.querySelectorAll('h2'), function (h) { return !h.closest('aside,nav,section[aria-label]') && h.textContent.trim().length > 3; });
    if (heads.length < 3) return;
    var words = (art.innerText || '').split(/\s+/).length, mins = Math.max(1, Math.round(words / 220));
    var canon = document.querySelector('link[rel=canonical]'), path = location.pathname;
    try { if (canon) path = new URL(canon.href).pathname; } catch (e) {}
    path = path.replace(/\.html$/, '').replace(/\/$/, '');
    var sum = SUMMARIES[path];
    var box = document.createElement('div'); box.className = 'bbb-glance';
    var html = '<div class="meta"><span>' + mins + ' minute read</span><span>' + heads.length + ' sections</span></div>';
    if (sum) html += '<h2>In a nutshell</h2><ul>' + sum.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>';
    html += '<nav aria-label="On this page"><p>Jump to a section</p><ol>';
    heads.forEach(function (h) {
      if (!h.id) h.id = slug(h.textContent);
      html += '<li><a href="#' + h.id + '">' + h.textContent.trim() + '</a></li>';
    });
    box.innerHTML = html + '</ol></nav>';
    var first = art.querySelector('div > p');
    var col = first ? first.parentNode : art;
    col.insertBefore(box, col.firstChild);

    var bar = document.createElement('div'); bar.className = 'bbb-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var top = document.createElement('button'); top.type = 'button'; top.className = 'bbb-top'; top.setAttribute('aria-label', 'Back to the top'); top.textContent = '↑';
    top.addEventListener('click', function () { window.scrollTo(0, 0); });
    document.body.appendChild(top);
    function onScroll() {
      var r = art.getBoundingClientRect(), total = art.offsetHeight - innerHeight;
      bar.style.width = Math.min(100, Math.max(0, (-r.top / Math.max(1, total)) * 100)) + '%';
      top.classList.toggle('show', scrollY > 900);
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  function start() { a11yPanel(); guideTools(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
