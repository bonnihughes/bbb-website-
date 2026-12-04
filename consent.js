/* Cookie choice banner for Bibbidi Bobbidi Bonni.
   Analytics (Google Analytics via Tag Manager) stays off until the visitor accepts.
   Any link to #cookie-settings reopens the banner. */
(function () {
  var KEY = 'bbb-consent';
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function gtag() { (window.dataLayer = window.dataLayer || []).push(arguments); }

  function choose(v) {
    store(v);
    gtag('consent', 'update', { analytics_storage: v === 'granted' ? 'granted' : 'denied' });
    var b = document.getElementById('bbb-consent');
    if (b) b.remove();
  }

  function show() {
    if (document.getElementById('bbb-consent')) return;
    var b = document.createElement('div');
    b.id = 'bbb-consent';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Cookie choices');
    b.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;' +
      'background:#1d1338;color:#f4fafc;border:1px solid rgba(233,196,144,.45);border-radius:14px;padding:18px 20px;' +
      'font-family:Poppins,system-ui,sans-serif;font-size:14px;line-height:1.5;box-shadow:0 10px 30px rgba(29,19,56,.35)';
    b.innerHTML =
      '<p style="margin:0 0 14px">I use cookies to see which pages families find helpful, so I can make the site better. ' +
      'They are only switched on if you say yes. <a href="/privacy#cookies-h" style="color:#e9c490;text-decoration:underline">Privacy policy</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" data-v="granted" style="flex:1 1 140px;cursor:pointer;font:inherit;font-weight:600;padding:10px 16px;border-radius:999px;border:1px solid #e9c490;background:#e9c490;color:#1d1338">Accept cookies</button>' +
      '<button type="button" data-v="denied" style="flex:1 1 140px;cursor:pointer;font:inherit;font-weight:600;padding:10px 16px;border-radius:999px;border:1px solid #e9c490;background:transparent;color:#f4fafc">Reject cookies</button>' +
      '</div>';
    b.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute('data-v');
      if (v) choose(v);
    });
    document.body.appendChild(b);
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href$="#cookie-settings"]');
    if (a) { e.preventDefault(); show(); }
  });

  function init() {
    if (read()) return;
    if (document.getElementById('bbb-intro') && !window.bbbIntroDone) {
      window.addEventListener('bbb-intro-done', function () { setTimeout(show, 600); }, { once: true });
    } else show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
