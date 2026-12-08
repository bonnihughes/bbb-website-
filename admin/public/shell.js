// Fairy Godmother HQ look (Dec 2026): navy and gold menu (slide-out on phones), HQ sticker home header,
// big tiles, outlined cards, and money figures hidden until you slide the switch.
(function () {
  const CSS = `
body.fgq{background:#FAF7F2}
body.fgq > header.topbar,.fgq .hub #topbar,.fgq .hub .banner{display:none!important}
.fgq .hub{background:#FAF7F2}
.fgq .hub-body{align-items:flex-start}
.fgq nav.side{background:#1D1338!important;border-right:3px solid #E9C490;padding:18px 12px 24px!important;box-sizing:border-box;display:flex!important;flex-direction:column!important;gap:2px!important;flex:0 0 250px!important;width:250px!important;min-height:100vh;overflow:visible!important;flex-wrap:nowrap!important}
.fgq nav.side .fgq-side-logo{width:160px;align-self:center;margin:0 0 10px;display:block}
.fgq nav.side .grpl{display:block!important;color:#E9C490!important;font:700 11px Poppins,sans-serif!important;letter-spacing:.12em!important;text-transform:uppercase;margin:14px 12px 4px!important;padding:0!important;background:none!important}
.fgq nav.side .tabbtn,.fgq nav.side .sidelink,.fgq nav.side .fgq-setup{display:flex!important;align-items:center;justify-content:space-between;width:100%;min-height:42px;box-sizing:border-box;text-align:left;padding:8px 12px!important;border-radius:12px!important;border:2px solid transparent!important;background:transparent!important;color:#fff!important;font:500 15px Poppins,sans-serif!important;text-decoration:none!important;cursor:pointer;white-space:nowrap}
.fgq nav.side .tabbtn:hover,.fgq nav.side .sidelink:hover,.fgq nav.side .fgq-setup:hover{border-color:rgba(233,196,144,.5)!important}
.fgq nav.side .tabbtn.on,.fgq nav.side .tabbtn[aria-selected=true]{background:#E9C490!important;color:#1D1338!important;font-weight:700!important;border-color:#E9C490!important}
.fgq nav.side .fgq-setup{margin-top:4px;color:#C9B8F0!important}
.fgq nav.side .fgq-side-sw{margin:16px 12px 0;color:#E9C490;font-size:13px}
.fgq nav.side .fgq-side-sw .fgq-track{border-color:#E9C490;background:#2C2152}
.fgq nav.side .fgq-side-sw .fgq-track i{border-color:#E9C490}
.fgq .fgq-bar .fgq-switch{min-height:44px;padding:0;background:none;border:0}
.fgq .fgq-bar .fgq-track{border-color:#E9C490;background:#2C2152}
.fgq .fgq-bar .fgq-track i{border-color:#E9C490}
.fgq .fgq-switch[aria-checked=true] .fgq-track{background:#E9C490}
.fgq .fgq-bar{display:none}
.fgq .hub .card{border:2px solid #1D1338!important;border-radius:18px!important;box-shadow:0 4px 0 #E9C490!important}
.fgq .hub .kpis .card:nth-child(3n+2){box-shadow:0 4px 0 #C9B8F0!important}
.fgq .hub .kpis .card:nth-child(3n+3){box-shadow:0 4px 0 #FFD3EA!important}
.fgq-hero{order:-1!important;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;margin:4px 0 18px;font-family:Poppins,sans-serif;color:#1D1338}
.fgq-hero img{width:300px;max-width:70%;display:block;margin-bottom:6px}
.fgq-hero h1{margin:0;font:700 38px/1.1 'Playfair Display',Georgia,serif;color:#1D1338}
.fgq-hero p{margin:0;font-size:15px;color:#5E5680;max-width:44rem}
.fgq-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;width:100%;margin-top:16px}
.fgq-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:20px 12px;border-radius:22px;background:#1D1338;color:#fff;border:2px solid #E9C490;box-shadow:0 5px 0 #B8945A;font:700 18px Poppins,sans-serif;cursor:pointer;text-decoration:none;min-height:76px;box-sizing:border-box}
.fgq-tile span{font-size:13px;font-weight:500;color:#E9C490}
.fgq-tile.lilac{border-color:#C9B8F0;box-shadow:0 5px 0 #9C86D8}.fgq-tile.lilac span{color:#C9B8F0}
.fgq-tile.pink{border-color:#FFD3EA;box-shadow:0 5px 0 #E8A9C8}.fgq-tile.pink span{color:#FFD3EA}
.fgq-money-row{display:flex;justify-content:center;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap}
.fgq-pill{background:#E9C490;border:2px solid #1D1338;border-radius:999px;padding:4px 14px;font:700 12px Poppins,sans-serif;letter-spacing:.1em}
.fgq-switch{display:flex;align-items:center;gap:10px;background:none;border:0;padding:0;font:600 14px Poppins,sans-serif;color:#46349A;cursor:pointer;min-height:44px}
.fgq-track{width:56px;height:32px;border-radius:999px;border:2px solid #1D1338;background:#F1E6CF;display:flex;align-items:center;padding:0 3px;box-sizing:border-box;justify-content:flex-start}
.fgq-track i{width:22px;height:22px;border-radius:999px;background:#fff;border:2px solid #1D1338;box-sizing:border-box}
.fgq-switch[aria-checked=true] .fgq-track{background:#1D1338;justify-content:flex-end}
.fgq .hub .links > a{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;background:#1D1338!important;border:2px solid #E9C490!important;box-shadow:0 4px 0 #B8945A!important;border-radius:16px!important;padding:10px 12px!important;min-height:64px;box-sizing:border-box;text-decoration:none!important;transition:transform .12s ease,box-shadow .12s ease}
.fgq .hub .links > a:nth-child(3n+2){border-color:#C9B8F0!important;box-shadow:0 4px 0 #9C86D8!important}
.fgq .hub .links > a:nth-child(3n+3){border-color:#FFD3EA!important;box-shadow:0 4px 0 #E8A9C8!important}
.fgq .hub .links > a:hover{transform:translateY(-2px)}
.fgq .hub .links > a:active{transform:translateY(3px)}
.fgq .hub .links > a b{color:#fff!important;font:700 15px Poppins,sans-serif!important}
.fgq .hub .links > a b::before{content:"\\2726  ";color:#E9C490}
.fgq .hub .links > a:nth-child(3n+2) b::before{color:#C9B8F0}
.fgq .hub .links > a:nth-child(3n+3) b::before{color:#FFD3EA}
.fgq .hub .links > a span{color:#E9C490!important;font:500 12.5px Poppins,sans-serif!important}
.fgq .hub .links > a:nth-child(3n+2) span{color:#C9B8F0!important}
.fgq .hub .links > a:nth-child(3n+3) span{color:#FFD3EA!important}
.fgq .hub .links > a span::after{content:"  \\2192";font-weight:700}
.fgq .hub .links{gap:12px!important;grid-template-columns:repeat(auto-fill,minmax(180px,1fr))!important}
.fgq #promo-card .links > a{padding:22px 20px!important;margin:8px 0 18px!important}
.fgq #promo-card .links > a b{font-size:22px!important}
.fgq .hub .serif,.fgq .hub h1,.fgq .hub h2,.fgq .hub h3,.fgq-hero h1{font-family:'Playfair Display',Georgia,serif!important}
.fgq .hub .sec-h{font-weight:700!important}
body.fgq-hide-money .fgq-money{filter:blur(9px);user-select:none}
.fgq-backdrop{display:none}
@media (max-width:899px){
 .fgq .fgq-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#1D1338;padding:10px 14px;border-bottom:3px solid #E9C490;position:relative;z-index:5}
 .fgq .fgq-bar button{display:flex;align-items:center;gap:8px;min-height:44px;border-radius:999px;padding:8px 16px;font:700 14px Poppins,sans-serif;cursor:pointer}
 .fgq .fgq-bar .menu{background:#E9C490;color:#1D1338;border:2px solid #E9C490}
 .fgq .fgq-bar .setup{background:transparent;color:#E9C490;border:2px solid #E9C490}
 .fgq nav.side{position:fixed!important;top:0;left:0;bottom:0;z-index:60;width:290px!important;min-height:0;overflow-y:auto!important;transform:translateX(-105%);transition:transform .2s ease}
 body.fgq-menu-open nav.side{transform:none}
 body.fgq-menu-open .fgq-backdrop{display:block;position:fixed;inset:0;background:rgba(29,19,56,.55);z-index:55}
 .fgq .hub-body{display:block!important}
 .fgq-hero img{width:210px}
 .fgq-hero h1{font-size:26px}
 .fgq-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 .fgq-tile{font-size:16px;padding:14px 10px;min-height:72px}
}`;

  const LABELS = { Main: 'Everyday', Admin: 'Behind the scenes' };

  function tagMoney(root) {
    const re = /£\s?-?[\d,]+/;
    root.querySelectorAll('.v, td, b, strong, .num, .amt, span, div').forEach((el) => {
      if (el.classList.contains('fgq-money') || el.closest('.fgq-hero')) return;
      if (el.children.length) return; // leaf text only
      if (re.test(el.textContent || '')) el.classList.add('fgq-money');
    });
  }

  function start(root) {
    if (!root || document.body.classList.contains('fgq')) return;
    const hub = root.querySelector('.hub'); const side = root.querySelector('nav.side');
    if (!hub || !side) return;
    const st = document.createElement('style'); st.id = 'fgq-css'; st.textContent = CSS; document.head.append(st);
    document.body.classList.add('fgq');
    // money hidden by default, remembered for this visit
    let shown = sessionStorage.getItem('fgq-money') === 'shown';
    document.body.classList.toggle('fgq-hide-money', !shown);

    // menu: logo, friendlier group names, Setup at the bottom
    const logo = document.createElement('img'); logo.className = 'fgq-side-logo'; logo.alt = 'Bibbidi Bobbidi Bonni';
    logo.src = '/bbb-sticker.png';
    side.prepend(logo);
    side.querySelectorAll('.grpl').forEach((p) => { const t = p.textContent.trim(); if (LABELS[t]) p.textContent = LABELS[t]; });
    const setup = document.createElement('button'); setup.type = 'button'; setup.className = 'fgq-setup'; setup.textContent = 'Setup';
    setup.addEventListener('click', () => { const b = document.querySelector('header.topbar [data-go="setup"]'); if (b) b.click(); });
    const sideSw = document.createElement('button'); sideSw.type = 'button'; sideSw.className = 'fgq-switch fgq-side-sw'; sideSw.setAttribute('role', 'switch'); sideSw.innerHTML = '<span class="lab"></span><span class="fgq-track"><i></i></span>';
    side.append(sideSw, setup);

    // phone top bar + slide-out
    const bar = document.createElement('div'); bar.className = 'fgq-bar';
    bar.innerHTML = '<button type="button" class="menu" aria-expanded="false" aria-controls="fgq-side"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1D1338" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menu</button><span style="display:flex;gap:8px;align-items:center"><button type="button" class="fgq-switch fgq-bar-sw" role="switch" aria-label="Show money figures"><span class="fgq-track"><i></i></span></button><button type="button" class="setup">Setup</button></span>';
    hub.prepend(bar);
    side.id = side.id || 'fgq-side';
    const back = document.createElement('div'); back.className = 'fgq-backdrop'; document.body.append(back);
    const menuBtn = bar.querySelector('.menu');
    const setOpen = (o) => { document.body.classList.toggle('fgq-menu-open', o); menuBtn.setAttribute('aria-expanded', String(o)); };
    menuBtn.addEventListener('click', () => setOpen(!document.body.classList.contains('fgq-menu-open')));
    back.addEventListener('click', () => setOpen(false));
    bar.querySelector('.setup').addEventListener('click', () => setup.click());
    side.addEventListener('click', (e) => { if (e.target.closest('button, a')) setOpen(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    // Home header: HQ sticker, greeting, tiles, money switch
    const first = root.querySelector('#today') || root.querySelector('[data-pane="home"]');
    if (first) {
      const banner = root.querySelector('.hub .banner');
      const hero = document.createElement('div'); hero.className = 'fgq-hero'; hero.dataset.pane = 'home';
      hero.innerHTML = '<img src="/hq-sticker.png" alt="Bibbidi Bobbidi Bonni HQ"><h1></h1><p></p>'
        + '<div class="fgq-tiles">'
        + '<button type="button" class="fgq-tile" data-to="quotes">Enquiries<span>Enquiries &amp; quotes</span></button>'
        + '<button type="button" class="fgq-tile lilac" data-to="bookings">Bookings<span>Every trip</span></button>'
        + '<button type="button" class="fgq-tile pink" data-to="income">Income<span>This month</span></button>'
        + '<a class="fgq-tile" href="/calendar/">Content<span>Today\'s posts</span></a>'
        + '</div><div class="fgq-money-row"><span class="fgq-pill">MONEY</span><button type="button" class="fgq-switch" role="switch"><span class="lab"></span><span class="fgq-track"><i></i></span></button></div>';
      first.before(hero);
      const copy = () => { if (!banner) return; const h = banner.querySelector('h1'); const l = banner.querySelector('.lede'); hero.querySelector('h1').textContent = h ? h.textContent : 'Hello, Bonni'; hero.querySelector('p').textContent = l ? l.textContent : ''; };
      copy(); if (banner) new MutationObserver(copy).observe(banner, { childList: true, subtree: true, characterData: true });
      hero.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => { const t = side.querySelector(`[data-tab="${b.dataset.to}"]`); if (t) { t.click(); scrollTo(0, 0); } }));
    }
    const paint = () => {
      document.body.classList.toggle('fgq-hide-money', !shown);
      document.querySelectorAll('.fgq-switch').forEach((sw) => { sw.setAttribute('aria-checked', String(shown)); const l = sw.querySelector('.lab'); if (l) l.textContent = shown ? 'Hide figures' : 'Slide to show figures'; });
    };
    document.querySelectorAll('.fgq-switch').forEach((sw) => sw.addEventListener('click', (e) => { e.stopPropagation(); shown = !shown; sessionStorage.setItem('fgq-money', shown ? 'shown' : 'hidden'); paint(); }));
    paint();
    tagMoney(root);
    let t = null; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => tagMoney(root), 250); }).observe(root, { childList: true, subtree: true, characterData: true });
  }
  window.FGQ = { start };
})();
