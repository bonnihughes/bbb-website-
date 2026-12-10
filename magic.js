/* Magical touches: sparkles on buttons, night sky on the home page, sparkle when an enquiry is sent */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function burst(x, y, n, spread) {
    if (reduce) return;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'bbb-sparkle' + (i % 3 === 0 ? ' star' : '');
      var a = Math.random() * Math.PI * 2, d = spread * (0.4 + Math.random() * 0.6);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--x', Math.cos(a) * d + 'px');
      s.style.setProperty('--y', Math.sin(a) * d + 'px');
      s.style.animationDelay = (Math.random() * 0.12) + 's';
      document.body.appendChild(s);
      setTimeout(function (el) { el.remove(); }.bind(null, s), 1100);
    }
  }
  window.bbbBurst = burst;

  // sparkle when a button or link is tapped or clicked
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest('a,button,[role="button"]');
    if (!t || t.closest('#bbb-intro')) return;
    burst(e.clientX, e.clientY, 16, 70);
  }, { passive: true });

  // let the burst be seen before a link opens the next page
  document.addEventListener('click', function (e) {
    if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.closest('#bbb-intro')) return;
    var url; try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    setTimeout(function () { location.href = url.href; }, 260);
  });

  // twinkling stars on round buttons
  function twinkle() {
    var els = document.querySelectorAll('a[style*="999px"],button[style*="999px"]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest('#bbb-intro,#bbb-consent,header nav') || el.classList.contains('bbb-twinkle')) continue;
      if (getComputedStyle(el).position === 'static') el.classList.add('bbb-twinkle');
      else el.classList.add('bbb-twinkle');
    }
  }

  // a soft sparkle trail behind the mouse (computers only)
  var lastT = 0;
  document.addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType !== 'mouse') return;
    var now = Date.now(); if (now - lastT < 30) return; lastT = now;
    var s = document.createElement('span'); s.className = 'bbb-trail' + (Math.random() < .45 ? ' star' : '');
    s.style.left = (e.clientX + (Math.random() * 16 - 8)) + 'px'; s.style.top = (e.clientY + (Math.random() * 16 - 8)) + 'px';
    document.body.appendChild(s); setTimeout(function () { s.remove(); }, 950);
  }, { passive: true });

  // a gentle sparkle when the mouse moves onto a round button (computers only)
  var last = 0;
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var t = e.target.closest && e.target.closest('a[style*="999px"],button[style*="999px"]');
    if (!t || t.contains(e.relatedTarget)) return;
    var now = Date.now(); if (now - last < 350) return; last = now;
    var r = t.getBoundingClientRect();
    burst(r.right - 12, r.top + 6, 5, 26);
  });

  function sky() {
    var h1 = document.querySelector('main section h1');
    if (!h1) return;
    var sec = h1.closest('section');
    if (!sec || sec.hasAttribute('data-bbb-hero') || sec.querySelector('.bbb-sky')) return;
    var home = location.pathname.replace(/index\.html$/, '') === '/';
    if (!home) {
      // every other page: twinkling stars in its navy opening section
      var st = (sec.getAttribute('style') || '').replace(/\s/g, '').toLowerCase();
      if (!/rgb\(29,19,56\)|#1d1338/.test(st) && !sec.classList.contains('rv-hero')) return;
      sec.classList.add('bbb-starry');
    } else sec.setAttribute('data-bbb-hero', '');
    var html = '';
    for (var i = 0; i < 60; i++) {
      var s = (Math.random() * 2 + 1).toFixed(1);
      html += '<i class="' + (i % 6 === 0 ? 'g' : '') + '" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) +
        '%;width:' + s + 'px;height:' + s + 'px;animation-delay:' + (Math.random() * 3.4).toFixed(2) + 's"></i>';
    }
    var skyEl = document.createElement('div'); skyEl.className = 'bbb-sky'; skyEl.setAttribute('aria-hidden', 'true'); skyEl.innerHTML = html;
    var glow = document.createElement('div'); glow.className = 'bbb-glow'; glow.setAttribute('aria-hidden', 'true');
    if (home) sec.insertBefore(glow, sec.firstChild);
    sec.insertBefore(skyEl, sec.firstChild);
  }

  // enquiry sent: a burst of sparkles over the thank-you message
  function watchThanks() {
    if (!/enquiry/.test(location.pathname)) return;
    var done = false;
    var mo = new MutationObserver(function () {
      if (done) return;
      var hs = document.querySelectorAll('h2');
      for (var i = 0; i < hs.length; i++) {
        if (/your story has begun/i.test(hs[i].textContent) && hs[i].getBoundingClientRect().height) {
          done = true; mo.disconnect();
          var r = hs[i].getBoundingClientRect();
          var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          burst(cx, cy, 36, 170);
          setTimeout(function () { burst(cx, cy, 24, 120); }, 350);
          return;
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }


  // Storybook chapters: the four steps turn in like pages as you scroll
  function chapters() {
    var pages = document.querySelectorAll('#how ol > li');
    if (!pages.length || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('bbb-js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, i = [].indexOf.call(pages, el);
        setTimeout(function () { el.classList.add('turned'); }, i * 220);
        io.unobserve(el);
      });
    }, { threshold: 0.25 });
    [].forEach.call(pages, function (p) { p.classList.add('bbb-page'); io.observe(p); });
  }

  // Seasonal magic: gentle snow through December
  function snow() {
    if (reduce || new Date().getMonth() !== 11) return;
    var box = document.createElement('div'); box.className = 'bbb-snow'; box.setAttribute('aria-hidden', 'true');
    var n = innerWidth < 760 ? 22 : 40, h = '';
    for (var i = 0; i < n; i++) {
      var s = (Math.random() * 4 + 3).toFixed(1);
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s + 'px;height:' + s + 'px;--sx:' + (Math.random() * 120 - 60).toFixed(0) + 'px;animation-duration:' + (9 + Math.random() * 10).toFixed(1) + 's;animation-delay:-' + (Math.random() * 18).toFixed(1) + 's"></i>';
    }
    box.innerHTML = h; document.body.appendChild(box);
  }

  // Seasonal magic: after dark, a moon and shooting stars in the home opening section
  function night() {
    var hr = new Date().getHours();
    if (hr >= 6 && hr < 18) return;
    var hero = document.querySelector('[data-bbb-hero]'); if (!hero) return;
    var m = document.createElement('div'); m.className = 'bbb-moon'; m.setAttribute('aria-hidden', 'true'); hero.appendChild(m);
    if (reduce) return;
    for (var i = 0; i < 2; i++) {
      var s = document.createElement('div'); s.className = 'bbb-shoot'; s.setAttribute('aria-hidden', 'true');
      s.style.top = (8 + i * 22) + '%'; s.style.left = (55 + i * 25) + '%'; s.style.animationDelay = (i * 4.5) + 's';
      hero.appendChild(s);
    }
  }
  function start() { sky(); watchThanks(); twinkle(); setTimeout(twinkle, 1500); chapters(); night(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
