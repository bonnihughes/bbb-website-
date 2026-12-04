/* Adds a Menu button to the site header on phones (CSS shows it under 760px) */
(function () {
  function setup() {
    var nav = document.querySelector('header nav[aria-label="Primary"]');
    if (!nav || nav.dataset.bbbMenu) return !!nav;
    nav.dataset.bbbMenu = '1';
    var header = nav.closest('header');
    if (!nav.id) nav.id = 'bbb-primary-nav';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bbb-menu-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', nav.id);
    btn.innerHTML = '<span aria-hidden="true"></span><b class="bbb-sr">Menu</b>';
    btn.addEventListener('click', function () {
      var open = header.classList.toggle('bbb-menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { header.classList.remove('bbb-menu-open'); btn.setAttribute('aria-expanded', 'false'); }
    });
    nav.parentNode.insertBefore(btn, nav);
    return true;
  }
  function start() {
    if (setup()) return;
    // the enquiry page draws its header a moment after loading
    var mo = new MutationObserver(function () { if (setup()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 10000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
