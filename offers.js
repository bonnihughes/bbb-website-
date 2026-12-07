/* Home page offers pop-up for Bibbidi Bobbidi Bonni.
   Shows once per visit, after the "Your Fairytale Awaits" intro has finished.
   To change the offers, edit the OFFERS list below. */
(function () {
  var KEY = 'bbb-offers-seen';
  var LAST_DAY = '2027-03-31'; // hide the pop-up automatically after this date

  var OFFERS = [
    {
      kind: 'advent',
      eyebrow: 'Open today’s door',
      title: 'The Travel Fairy Godmother’s Advent Calendar',
      text: 'A new door every day until Christmas Eve, with a little game, real holiday deals and a Golden Ticket waiting for you every day.',
      cta: 'Open the calendar',
      href: '/christmas',
      until: '2026-12-24'
    },
    {
      kind: 'image',
      img: '/images/bbb-wdw-2027-offer.jpg',
      alt: 'Walt Disney World 2027: up to 25% off Disney hotels, plus up to 20% off 14-day tickets. Book by 31 March.',
      eyebrow: 'Walt Disney World 2027',
      title: 'Up to 25% off Disney hotels',
      text: 'Plus up to 20% off 14-day tickets. Book by 31 March 2027.',
      small: 'Selected 2027 travel dates, resorts and rooms. Combined offer available for 19 July to 11 September 2027 travel. Conditions apply.',
      cta: 'Get my Walt Disney World quote',
      href: '/enquiry',
      until: '2027-03-31'
    }
  ];

  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  if (today() > LAST_DAY) return;
  var live = OFFERS.filter(function (o) { return !o.until || today() <= o.until; });
  if (!live.length) return;

  var css =
    '#bbb-offers{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(18,11,38,.62);opacity:0;transition:opacity .35s}' +
    '#bbb-offers.show{opacity:1}' +
    '#bbb-offers .box{position:relative;width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#fff;border-radius:18px;padding:26px 22px 20px;font-family:Poppins,system-ui,sans-serif;color:#4a4266;transform:translateY(16px);transition:transform .4s cubic-bezier(.2,.9,.25,1.1);box-shadow:0 20px 60px rgba(18,11,38,.35)}' +
    '#bbb-offers.show .box{transform:none}' +
    '#bbb-offers .x{position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:999px;border:1.5px solid #1d1338;background:#fff;color:#1d1338;font-size:20px;line-height:1;cursor:pointer}' +
    '#bbb-offers .x:hover{background:#e9c490;border-color:#e9c490}' +
    '#bbb-offers .hd{font-family:"Playfair Display SC",Georgia,serif;font-weight:700;font-size:14px;letter-spacing:.05em;color:#1d1338;margin:0 48px 4px 0}' +
    '#bbb-offers h2{margin:0 48px 16px 0;font-size:clamp(22px,5vw,28px);line-height:1.15;font-weight:600;letter-spacing:-.02em;color:#1d1338}' +
    '#bbb-offers .card{display:grid;grid-template-columns:118px 1fr;gap:14px;align-items:start;border:1px solid #e6e3ef;border-radius:16px;padding:12px;margin-bottom:12px;background:#fff}' +
    '@media(min-width:520px){#bbb-offers .card{grid-template-columns:150px 1fr;gap:18px}}' +
    '#bbb-offers .vis{width:100%;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#1d1338;display:block}' +
    '#bbb-offers .vis img{width:100%;height:100%;object-fit:cover;display:block}' +
    '#bbb-offers .ey{font-family:"Playfair Display SC",Georgia,serif;font-weight:700;font-size:12.5px;letter-spacing:.05em;color:#46349a;margin:2px 0 4px}' +
    '#bbb-offers h3{margin:0 0 6px;font-size:17px;line-height:1.3;font-weight:600;color:#1d1338}' +
    '#bbb-offers p.t{margin:0 0 10px;font-size:14.5px;line-height:1.55}' +
    '#bbb-offers p.s{margin:0 0 10px;font-size:11.5px;line-height:1.45;color:#6f6590}' +
    '#bbb-offers .go{display:inline-flex;align-items:center;justify-content:center;background:#1d1338;color:#fff;border-radius:999px;padding:11px 18px;font-weight:600;font-size:14px;text-decoration:none;transition:background .2s,color .2s}' +
    '#bbb-offers .go:hover{background:#e9c490;color:#1d1338}' +
    '#bbb-offers .card.advent{background:#f4fafc}' +
    '#bbb-offers .later{display:block;margin:6px auto 0;background:none;border:0;color:#1d1338;font:600 14px Poppins,system-ui,sans-serif;cursor:pointer;border-bottom:2px solid #e9c490;padding:2px 0}' +
    '@media(max-width:519px){#bbb-offers{padding:12px}#bbb-offers .box{padding:18px 14px 12px}#bbb-offers h2{font-size:21px;margin-bottom:12px}#bbb-offers .card{grid-template-columns:76px 1fr;gap:12px;padding:10px;margin-bottom:10px}#bbb-offers .vis{border-radius:10px}#bbb-offers .ey{font-size:11.5px;margin:0 0 2px}#bbb-offers h3{font-size:15px;margin-bottom:4px}#bbb-offers p.t{font-size:13px;line-height:1.45;margin-bottom:8px}#bbb-offers p.s{font-size:10.5px;margin-bottom:8px}#bbb-offers .go{padding:9px 14px;font-size:13px}#bbb-offers .x{width:36px;height:36px;right:10px;top:10px}}' +
    '@media (prefers-reduced-motion:reduce){#bbb-offers,#bbb-offers .box{transition:none}}';

  var adventArt =
    '<svg viewBox="0 0 150 150" width="100%" height="100%" aria-hidden="true">' +
    '<rect width="150" height="150" fill="#1d1338"/>' +
    '<g fill="#fff" opacity=".8"><circle cx="20" cy="22" r="1.4"/><circle cx="58" cy="14" r="1"/><circle cx="128" cy="30" r="1.3"/><circle cx="104" cy="12" r="1"/><circle cx="36" cy="48" r="1"/><circle cx="138" cy="60" r="1"/></g>' +
    '<circle cx="118" cy="34" r="12" fill="#fbf3dd"/>' +
    '<path d="M0 112 Q40 98 80 108 T150 104 V150 H0Z" fill="#2c2350"/>' +
    '<rect x="48" y="58" width="54" height="72" rx="27" ry="27" fill="#ffd3ea"/><rect x="48" y="84" width="54" height="46" fill="#ffd3ea"/>' +
    '<text x="75" y="102" text-anchor="middle" font-family="Playfair Display SC,Georgia,serif" font-size="28" fill="#1d1338">24</text>' +
    '<circle cx="93" cy="106" r="2.6" fill="#e9c490"/>' +
    '<path d="M75 40 l3.5 7.5 8.2 1-6 5.6 1.6 8.1L75 58.3l-7.3 3.9 1.6-8.1-6-5.6 8.2-1z" fill="#e9c490"/>' +
    '<path d="M0 132 Q50 124 100 132 T150 130 V150 H0Z" fill="#fff"/></svg>';

  function card(o) {
    var vis = o.kind === 'advent' ? '<a class="vis" href="' + o.href + '" tabindex="-1" aria-hidden="true">' + adventArt + '</a>'
      : '<a class="vis" href="' + o.href + '" tabindex="-1"><img src="' + o.img + '" alt="' + o.alt + '" width="150" height="150"></a>';
    return '<div class="card ' + o.kind + '">' + vis + '<div>' +
      '<p class="ey">' + o.eyebrow + '</p><h3>' + o.title + '</h3><p class="t">' + o.text + '</p>' +
      (o.small ? '<p class="s">' + o.small + '</p>' : '') +
      '<a class="go" href="' + o.href + '">' + o.cta + '</a></div></div>';
  }

  function show() {
    if (document.getElementById('bbb-offers')) return;
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var w = document.createElement('div');
    w.id = 'bbb-offers'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'bbb-offers-h');
    w.innerHTML = '<div class="box"><button class="x" type="button" aria-label="Close">×</button>' +
      '<p class="hd">Bibbidi Bobbidi Bonni</p><h2 id="bbb-offers-h">This month’s magic</h2>' +
      live.map(card).join('') +
      '<button class="later" type="button">Maybe later</button></div>';
    document.body.appendChild(w);
    var prev = document.activeElement;
    function close() { w.classList.remove('show'); document.removeEventListener('keydown', esc); setTimeout(function () { w.remove(); }, 350); try { prev && prev.focus && prev.focus(); } catch (e) {} }
    function esc(e) { if (e.key === 'Escape') close(); }
    w.querySelector('.x').onclick = close;
    w.querySelector('.later').onclick = close;
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    document.addEventListener('keydown', esc);
    requestAnimationFrame(function () { w.classList.add('show'); w.querySelector('.x').focus(); });
  }

  // Wait until the book intro has finished (or was skipped / already seen), then show after a short pause.
  function introDone() {
    var i = document.getElementById('bbb-intro');
    return !i || i.classList.contains('done') || document.documentElement.classList.contains('bbb-seen') || getComputedStyle(i).display === 'none';
  }
  function start() {
    var tries = 0;
    (function wait() {
      if (introDone()) return setTimeout(show, 1200);
      if (++tries < 600) setTimeout(wait, 250);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
