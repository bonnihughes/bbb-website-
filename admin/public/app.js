// BBB admin site: sign-in, setup, import, and a small stand-in for the hub's dashboard engine,
// so the hub's own page and scripts run here unchanged against Netlify instead of Claude.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const show = (id) => { for (const v of ['setup', 'app', 'boot']) { const el = document.getElementById(v); if (el) el.hidden = v !== id; } document.body.dataset.view = id; };
  const api = async (path, opts = {}) => {
    const r = await fetch(path, { credentials: 'same-origin', ...opts });
    if (r.status === 401) { location.reload(); throw new Error('signed out'); }
    return r;
  };

  // ---------- where each of the hub's data sources lives now ----------
  // The hub's PIN and Accounting password are not here: Netlify's site password protects everything.
  const STORES = { audits: 'audits', card_looks: 'card_looks', cc_notes: 'cc_notes', cc_ok: 'cc_ok', cc_posted: 'cc_posted', cc_statements: 'statements', comm_flags: 'comm_flags', comm_paid: 'comm_paid', delu_score: 'delu_score', enquiries: 'enquiries', eq_settings: 'eq_settings', expenses: 'expenses', forecast: 'forecast', goals: 'goals', income: 'income', jobs_done: 'done', manual_reviews: 'reviews', page_deletes: 'page_deletes', post_images: 'post_images', promos: 'promos', quote_posts: 'quote_posts', quotes: 'quotes', replied: 'replied', saved_bookings: 'bookings' };
  const FILES = ['all_links', 'automations', 'birthdays', 'content_feed', 'delusion', 'fb_reviews', 'findings', 'vcrm'];
  const LIVE = ['bookings', 'next90', 'touch_pre', 'touch_post', 'bday_cal', 'week_meet', 'week_todo', 'week_tgta', 'inbox', 'mm_today', 'content_today', 'quote_open_emails', 'web_enquiries', 'quote_opens', 'reviews', 'fb_page', 'ig_daily', 'ig_profile'];
  const kindOf = (id) => (STORES[id] ? 'store' : FILES.includes(id) ? 'file' : LIVE.includes(id) ? 'live' : null);

  // ---------- the dashboard engine ----------
  const S = {}; // id -> {status, data, columns, message, truncated}
  const loaders = {}, calcs = {}, calcCache = {}, draws = {}, made = new Map(), onDataFns = [];
  let params = {}, paramsVer = 0, root = null, queued = false, rendering = false, watcher = null;
  const rowsOf = (a) => (Array.isArray(a) ? a : a && Array.isArray(a.rows) ? a.rows : a && Array.isArray(a.data) ? a.data : a && Array.isArray(a.results) ? a.results : a);

  const liveFetch = async (id) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v != null && typeof v !== 'object') q.set(k, String(v));
    const r = await api(`/api/source/${id}?${q}`);
    const j = await r.json().catch(() => ({ error: 'Bad answer' }));
    if (!r.ok) throw Object.assign(new Error(j.error || 'That source failed'), { code: j.code });
    return j;
  };
  async function load(id) {
    const kind = kindOf(id);
    try {
      let rows, columns, truncated = false;
      if (kind === 'store') {
        const r = await api(`/api/store/data/bbb/${STORES[id]}`); if (!r.ok) throw new Error('Could not read your saved list');
        rows = await r.json();
      } else if (kind === 'file') {
        const r = await api(`/api/file/${id}`);
        if (r.status === 404) rows = []; else { if (!r.ok) throw new Error('Could not read this file'); rows = rowsOf(await r.json()); }
      } else {
        const answer = await liveFetch(id);
        if (loaders[id]) {
          const out = await loaders[id].fn({ answer, args: {}, call: async () => liveFetch(id) });
          rows = out && out.rows ? out.rows : rowsOf(out); columns = out && out.columns; truncated = !!(out && out.truncated);
        } else rows = rowsOf(answer);
      }
      S[id] = { status: 'ok', data: rows == null ? [] : rows, columns: columns || (Array.isArray(rows) && rows[0] ? Object.keys(rows[0]) : []), truncated };
    } catch (e) {
      if (e.message === 'signed out') return;
      S[id] = { status: 'error', data: [], message: e.message };
      console.warn(`[admin] ${id}:`, e.message);
    }
    schedule();
  }
  const view = (s) => ({ status: s.status, data: s.data, columns: s.columns || [], message: s.message || '', refreshing: false, truncated: !!s.truncated, meta: null });
  function calcData(id) {
    const c = calcs[id];
    const ins = c.inputs.map((i) => data(i));
    if (ins.some((d) => d.status === 'error' || d.status === 'missing')) return { status: 'error', data: null, columns: [], message: 'An input failed', refreshing: false, truncated: false, meta: null };
    if (ins.some((d) => d.status === 'connect')) return { status: 'connect', data: null, columns: [], message: '', refreshing: false, truncated: false, meta: null };
    if (ins.some((d) => d.status !== 'ok')) return { status: 'loading', data: null, columns: [], message: '', refreshing: false, truncated: false, meta: null };
    const refs = ins.map((d) => d.data);
    const cache = calcCache[id];
    if (cache && cache.ver === paramsVer && cache.refs.length === refs.length && cache.refs.every((r, i) => r === refs[i])) return cache.out;
    let out;
    try { const v = c.fn(...refs); out = { status: 'ok', data: v, columns: Array.isArray(v) && v[0] && typeof v[0] === 'object' ? Object.keys(v[0]) : [], message: '', refreshing: false, truncated: ins.some((d) => d.truncated), meta: null }; }
    catch (e) { console.error(`[admin] calc ${id}:`, e); out = { status: 'error', data: null, columns: [], message: e.message, refreshing: false, truncated: false, meta: null }; }
    calcCache[id] = { ver: paramsVer, refs, out };
    return out;
  }
  function data(id) {
    if (calcs[id]) return calcData(id);
    if (!S[id]) {
      if (!kindOf(id)) return { status: 'missing', data: [], columns: [], message: 'No such source', refreshing: false, truncated: false, meta: null };
      S[id] = { status: 'loading', data: [] }; load(id);
    }
    return view(S[id]);
  }
  const visible = (el) => root && root.contains(el) && !el.closest('[hidden]');
  function runDraw(name) {
    const d = draws[name]; if (!d) return;
    root.querySelectorAll(`[data-draw="${CSS.escape(name)}"]`).forEach((el) => {
      if (!visible(el)) return;
      try {
        if (typeof d === 'function') d(el);
        else {
          let m = made.get(el);
          if (!m || m.name !== name) { el.replaceChildren(); m = { name, v: d.mount ? d.mount(el) : undefined }; made.set(el, m); }
          if (d.update) d.update(el, m.v);
        }
      } catch (e) { console.error(`[admin] drawing ${name}:`, e); made.delete(el); }
    });
  }
  function render() {
    queued = false; if (!root) return; rendering = true;
    for (const fn of onDataFns) { try { fn(); } catch (e) { console.error('[admin] onData:', e); } }
    for (const name of Object.keys(draws)) runDraw(name);
    // changes the drawing itself made are not a reason to draw again (that looped non-stop)
    if (watcher) watcher.takeRecords();
    rendering = false;
  }
  // redraw on the next frame, or after 300ms if the tab is in the background (frames pause there)
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); setTimeout(() => { if (queued) render(); }, 300); } }

  const dash = {
    data, loader: (id, def) => { loaders[id] = def; },
    calc: (id, def) => { calcs[id] = def; },
    draw: (name, fn) => { if (fn === undefined) { if (root) runDraw(name); return; } draws[name] = fn; if (root && !rendering) schedule(); },
    onData: (fn) => { onDataFns.push(fn); try { fn(); } catch (e) { console.error('[admin] onData:', e); } },
    params: () => ({ ...params }),
    setParams: (o) => { params = { ...params, ...o }; for (const k of Object.keys(params)) if (params[k] === null) delete params[k]; paramsVer++; schedule(); },
    resetParams: () => { params = {}; paramsVer++; schedule(); },
    refresh: (id) => { if (calcs[id]) return; delete S[id]; schedule(); },
    setLink: (name) => { try { history.replaceState(null, '', '#' + name); } catch {} },
    colors: ['#46349A', '#E9C490', '#1D1338', '#B9A8DE', '#0e7490', '#be185d', '#b45309', '#2f7d4f'],
  };
  window.dash = dash;

  // ---------- what the hub's scripts get from claude.use() ----------
  const refreshPath = (path) => { const col = path.split('/').slice(0, 3).join('/'); for (const [id, p] of Object.entries(STORES)) if ('data/bbb/' + p === col) dash.refresh(id); };
  const send = async (method, path, body) => {
    const r = await api('/api/store/' + path.split('/').map(encodeURIComponent).join('/'), { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Not saved');
    refreshPath(path); return j;
  };
  const dbApi = {
    doc: (path) => ({
      set: (d) => send('PUT', path, d),
      update: (d) => send('PATCH', path, { ...d, __mustExist: true }),
      delete: () => send('DELETE', path),
      get: async () => { const r = await api('/api/store/' + path); if (!r.ok) return { exists: false, data: null }; const d = await r.json(); return { exists: true, data: d }; },
    }),
    collection: (path) => ({ add: (d) => send('POST', path, d) }),
  };
  const assetsApi = {
    upload: async (file) => { const r = await api('/api/blob/new', { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Upload failed'); return { id: j.id, url: '/_blob/' + j.id }; },
    delete: async (id) => { await api('/api/blob/' + encodeURIComponent(id), { method: 'DELETE' }); },
  };
  const downloadsApi = {
    save: async ({ filename, data: blob }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob instanceof Blob ? blob : new Blob([blob])); a.download = filename || 'download'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); },
  };
  window.claude = { use: async (name) => ({ db: dbApi, assets: assetsApi, downloads: downloadsApi, user: { name: 'Bonni' } })[name] || null };

  // ---------- start the hub page ----------
  const wrap = (code, name) => `(function(){\n${code}\n}).call(window);\n//# sourceURL=hub/${name}`;
  async function startHub() {
    show('boot'); $('#boot-msg').textContent = 'Opening your hub…';
    const r = await api('/api/code/index.html');
    if (r.status === 404) { openSetup('Import your hub first: it has nothing to show yet.'); return; }
    const page = await r.text();
    root = document.getElementById('dash-root');
    const tpl = document.createElement('template'); tpl.innerHTML = page;
    // the hub's own stylesheets (look.css) come from the import too
    // fetch every stylesheet and script at once (they used to load one after another), then run them in order
    const getCode = (n) => api('/api/code/' + n).then(async (c) => (c.ok ? c.text() : null)).catch(() => null);
    const pre = {};
    for (const s of tpl.content.querySelectorAll('script[src]')) { const n = (s.getAttribute('src') || '').replace(/[^A-Za-z0-9_.-]/g, ''); if (n && !pre[n]) pre[n] = getCode(n); }
    const links = [...tpl.content.querySelectorAll('link[rel="stylesheet"]')].filter((l) => /^[A-Za-z0-9_.-]+\.css$/.test(l.getAttribute('href') || ''));
    const css = await Promise.all(links.map((l) => getCode(l.getAttribute('href'))));
    links.forEach((l, i) => { const st = document.createElement('style'); st.textContent = css[i] || ''; l.replaceWith(st); });
    // Netlify's site password already guards this page, so the hub's own locks stay open here
    window.BBB_ADMIN = true;
    const scripts = [...tpl.content.querySelectorAll('script')];
    const list = scripts.map((s) => ({ src: s.getAttribute('src'), text: s.textContent }));
    scripts.forEach((s) => s.remove());
    root.replaceChildren(tpl.content);
    show('app');
    for (const s of list) {
      let code = s.text, name = 'inline';
      if (s.src) {
        name = s.src.replace(/[^A-Za-z0-9_.-]/g, '');
        code = await (pre[name] || getCode(name));
        if (code == null) { console.warn('[admin] missing code file', name); continue; }
      }
      const el = document.createElement('script'); el.textContent = wrap(code, name);
      document.body.append(el);
    }
    // Netlify's site password replaces the hub's PIN lock
    const hub = root.querySelector('.hub');
    if (hub) {
      hub.classList.remove('locked');
      new MutationObserver(() => { if (hub.classList.contains('locked')) hub.classList.remove('locked'); }).observe(hub, { attributes: true, attributeFilter: ['class'] });
    }
    root.querySelectorAll('#lock, #lk-lock').forEach((el) => el.remove());
    accLock();
    // Fairy Godmother HQ look (shell.js)
    try { if (window.FGQ) window.FGQ.start(root); } catch (e) { console.warn('[admin] look', e); }
    // content calendar: open this site's own /calendar/ page, and show it in the side menu even before the next re-import
    root.querySelectorAll('a[href^="https://bonnicalendar.netlify.app"]').forEach((a) => { a.href = '/calendar/' + (a.hash || ''); a.removeAttribute('target'); });
    if (!root.querySelector('.side .cal-link')) {
      const v = root.querySelector('.side [data-tab="vouchers"]');
      if (v) { const a = document.createElement('a'); a.className = 'sidelink cal-link'; a.href = '/calendar/'; a.textContent = 'Content calendar'; if (!getComputedStyle(v).borderRadius || getComputedStyle(v).borderRadius === '0px') a.style.cssText = 'display:block;padding:10px 16px;color:#1D1338;text-decoration:none;font:500 15px Poppins,sans-serif'; v.after(a); }
    }
    watcher = new MutationObserver(() => { if (!rendering) schedule(); });
    watcher.observe(root, { attributes: true, subtree: true, attributeFilter: ['hidden', 'open', 'class'] });
    addEventListener('resize', schedule);
    render();
  }


  // ---------- second lock on the Accounting tab ----------
  // Checked by the server (/api/accpw). Only a salted, scrambled copy of the password is kept, in Netlify Blobs.
  function accLock() {
    // One password guards every page in the Money group: Income, Recon, Accounting, Stats & reports
    const MONEY = ['income', 'recon', 'accounting', 'reports'];
    const main = root.querySelector('.hub-main') || root.querySelector('.hub'); if (!main) return;
    const st = document.createElement('style');
    st.textContent = MONEY.map((t) => `body.money-locked [data-pane="${t}"]`).join(',') + '{display:none!important}'
      + '.acc-gate{order:-2;max-width:26rem;margin:16px auto;text-align:center;display:none;gap:10px;background:#1d1338;border-radius:20px;border:2px solid #e9c490;box-shadow:0 5px 0 #b8945a;padding:22px;font-family:Poppins,sans-serif}'
      + 'body.money-locked.on-money .acc-gate{display:grid}.acc-gate b{color:#fff;font-size:20px}.acc-gate p{margin:0;color:#ffd3ea;font-size:14px}.acc-gate p.bad{color:#ffb3c7;font-weight:600}'
      + '.acc-gate input{font:inherit;font-size:1.2rem;letter-spacing:.12em;text-align:center;padding:10px;border-radius:12px;border:2px solid #e9c490;color:#1d1338}'
      + '.acc-gate button{font:inherit;font-weight:600;background:#e9c490;color:#1d1338;border:0;border-radius:999px;padding:10px 18px;cursor:pointer;min-height:44px}'
      + '.acc-relock{order:-2;display:none;font:600 13px Poppins,sans-serif;background:#fff;color:#1d1338;border:2px solid #1d1338;border-radius:999px;padding:6px 16px;cursor:pointer;justify-self:start;align-self:flex-start;min-height:40px;margin:4px 0 8px}'
      + 'body.on-money:not(.money-locked) .acc-relock{display:inline-block}';
    document.head.append(st);
    const gate = document.createElement('div'); gate.className = 'acc-gate';
    const title = document.createElement('b'); title.textContent = 'Money pages are locked';
    const hint = document.createElement('p');
    const inp = document.createElement('input'); inp.type = 'password'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Money password');
    const go = document.createElement('button'); go.type = 'button'; go.textContent = 'Unlock';
    const msg = document.createElement('p'); msg.className = 'bad'; msg.setAttribute('role', 'status');
    gate.append(title, hint, inp, go, msg);
    const relock = document.createElement('button'); relock.type = 'button'; relock.className = 'acc-relock'; relock.textContent = 'Lock money pages';
    main.prepend(gate, relock);
    const current = () => { const b = root.querySelector('nav.side .tabbtn.on, .tabbtn[aria-selected="true"]'); return b ? b.dataset.tab : (location.hash || '#home').slice(1); };
    const mark = () => { const on = MONEY.includes(current()); document.body.classList.toggle('on-money', on); return on; };
    let isSet = null, first = '';
    const setHint = () => { hint.textContent = isSet == null ? 'Checking…' : isSet ? 'Type your password to see Income, Recon, Accounting and Stats. Capitals count.' : first ? 'Type the same password again to confirm it.' : 'Choose a password of at least 4 characters for your money pages. Capitals count.'; };
    const lock = () => { document.body.classList.add('money-locked'); inp.value = ''; msg.textContent = ''; first = ''; setHint(); };
    const open = () => { document.body.classList.remove('money-locked'); inp.value = ''; msg.textContent = ''; schedule(); };
    const post = async (body) => { const r = await api('/api/accpw', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); return { ok: r.ok, error: j.error }; };
    const tryOpen = async () => {
      const v = inp.value; msg.textContent = '';
      if (isSet == null) { msg.textContent = 'Checking… try again in a moment.'; return; }
      go.disabled = true;
      try {
        if (isSet) { const r = await post({ action: 'check', password: v }); if (r.ok) open(); else { msg.textContent = r.error || "That didn't work."; inp.value = ''; } }
        else if (v.length < 4) msg.textContent = 'Choose a password of at least 4 characters.';
        else if (!first) { first = v; inp.value = ''; setHint(); }
        else if (v !== first) { first = ''; inp.value = ''; setHint(); msg.textContent = "Those didn't match. Choose your password again."; }
        else { const r = await post({ action: 'set', password: v }); first = ''; if (r.ok) { isSet = true; setHint(); open(); } else { inp.value = ''; setHint(); msg.textContent = r.error || "That wasn't saved. Please try again."; } }
      } catch { msg.textContent = "That didn't work. Check you're online and try again."; }
      go.disabled = false;
    };
    go.addEventListener('click', tryOpen);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tryOpen(); } });
    relock.addEventListener('click', lock);
    // lock again on leaving the money pages, or after 10 minutes away
    const after = () => setTimeout(() => { if (!mark()) lock(); else if (document.body.classList.contains('money-locked')) setTimeout(() => inp.focus(), 50); }, 0);
    root.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.tabbtn, .fgq-tile')) after(); }, true);
    addEventListener('hashchange', after);
    let away = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 10 * 60e3) lock(); });
    lock(); mark();
    api('/api/accpw').then((r) => r.json()).then((j) => { isSet = !!j.set; setHint(); }).catch(() => { msg.textContent = "Couldn't check your password. Refresh to try again."; });
  }

  // ---------- top bar ----------
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.go; if (g === 'setup') openSetup(); else if (g === 'hub') location.href = '/'; }));

  // ---------- setup and import ----------
  let me = {};
  async function openSetup(note) {
    show('setup');
    $('#setup-note').textContent = note || '';
    const tick = (el, on, yes, no) => { el.textContent = on ? yes : no; el.className = 'st ' + (on ? 'ok' : 'todo'); };
    tick($('#st-google'), me.google, 'Connected', me.googleApp ? 'Not connected yet' : 'Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Netlify');
    tick($('#st-windsor'), me.windsor, 'Connected', 'Needs WINDSOR_API_KEY in Netlify');
    $('#google-go').hidden = !me.googleApp;
    $('#google-go').textContent = me.google ? 'Connect Google again' : 'Connect Google';
    const r = await api('/api/code/index.html');
    tick($('#st-hub'), r.ok, 'Imported', 'Not imported yet');
    syncShow();
    const g = new URLSearchParams(location.search).get('google');
    if (g) $('#setup-note').textContent = { connected: 'Google is connected.', failed: "Google didn't connect. Try again.", cancelled: 'Google wasn\'t connected.', expired: 'That took too long. Try Connect Google again.' }[g] || '';
  }
  $('#google-go').addEventListener('click', () => { location.href = '/api/google/start'; });
  // ---------- hub sync (see netlify/functions/lib/sync.mjs) ----------
  const when = (iso) => { if (!iso) return 'not yet'; const d = new Date(iso); return d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  async function syncShow(s) {
    const el = $('#st-sync'), info = $('#sync-info'), go = $('#sync-go');
    try { if (!s) { const r = await api('/api/sync'); s = await r.json(); } } catch { el.textContent = 'Couldn\'t check'; el.className = 'st todo'; return; }
    go.hidden = false;
    if (!s.canWrite) { el.textContent = 'Half on'; el.className = 'st todo'; info.textContent = `Changes from the hub arrive here (last checked ${when(s.lastRun)}). Tap Connect Google again above once so changes made here can go back to the hub${s.waiting ? ` (${s.waiting} waiting)` : ''}.`; return; }
    el.textContent = s.error ? 'Problem' : 'On'; el.className = 'st ' + (s.error ? 'todo' : 'ok');
    const last = s.last || {};
    info.textContent = s.error ? s.error : `Last checked ${when(s.lastRun)}${last.fromHub ? `, ${last.fromHub} changes from the hub` : ''}${last.toHub ? `, ${last.toHub} sent to the hub` : ''}. ${s.waiting ? `${s.waiting} change${s.waiting === 1 ? '' : 's'} made here waiting to go.` : 'Nothing waiting to go.'} The hub picks changes up at about 6:30am and 5:30pm.`;
  }
  $('#sync-go').addEventListener('click', async () => {
    const go = $('#sync-go'); go.disabled = true; go.textContent = 'Syncing…';
    try { const r = await api('/api/sync', { method: 'POST' }); const s = await r.json(); if (s.error && !s.lastRun) $('#sync-info').textContent = s.error; else await syncShow(); if (!s.error && s.fromHub) setTimeout(() => location.reload(), 800); }
    catch { $('#sync-info').textContent = 'That didn\'t work. Try again in a minute.'; }
    go.disabled = false; go.textContent = 'Sync now';
  });
  const b64ToBytes = (b64) => { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
  // Saves a hub export (from a file, or handed over by the old admin site) into this site
  async function importExport(ex, say) {
    if (!ex || ex.kind !== 'bbb-hub-export') throw new Error("That isn't a hub export file.");
    const put = async (url, body, type) => { const r = await api(url, { method: 'PUT', headers: { 'content-type': type }, body }); if (!r.ok) throw new Error(`Couldn't save ${url}`); };
    let n = 0; const held = [];
    // No passwords in code: any code file holding something that looks like a password, key or password hash is left out
    const SECRET = [/\b[0-9a-f]{64}\b/i, /\b(password|passcode|passwd|pin|api[_-]?key|secret|token)\s*[:=]\s*['"`][^'"`\s]{4,}['"`]/i, /\b(sk|pk|rk)_(live|test)_[A-Za-z0-9]{8,}/, /AIza[0-9A-Za-z_-]{30,}/];
    for (const [name, text] of Object.entries(ex.code || {})) {
      if (SECRET.some((re) => re.test(String(text)))) { held.push(name); continue; }
      say(`Code: ${name}`); await put('/api/code/' + encodeURIComponent(name), text, 'text/plain'); n++;
    }
    for (const [id, rows] of Object.entries(ex.files || {})) { say(`File: ${id}`); await put('/api/file/' + encodeURIComponent(id), JSON.stringify(rows), 'application/json'); n++; }
    for (const [path, rows] of Object.entries(ex.stores || {})) {
      say(`List: ${path}`);
      const obj = {}; for (const r of rows || []) if (r && r.id != null) obj[String(r.id)] = r;
      await put('/api/store/data/bbb/' + encodeURIComponent(path), JSON.stringify(obj), 'application/json'); n++;
    }
    for (const [id, a] of Object.entries(ex.assets || {})) { say(`Picture or PDF ${id}`); const r = await api('/api/blob/' + encodeURIComponent(id), { method: 'POST', headers: { 'content-type': a.type || 'application/octet-stream' }, body: a.bytes || b64ToBytes(a.b64) }); if (!r.ok) throw new Error(`Couldn't save ${id}`); n++; }
    return { n, held };
  }
  $('#import-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const log = $('#import-log'); const say = (t) => { log.textContent = t; };
    try {
      const ex = JSON.parse(await f.text());
      const { n, held } = await importExport(ex, say);
      say(`Done: ${n} things imported from the export of ${String(ex.at || '').slice(0, 10)}.${ex.code && ex.code['index.html'] ? '' : ' The hub page itself was not in this file, so ask Claude to add it.'}${held.length ? ` Left out because they look like they hold a password or key: ${held.join(', ')}. Ask Claude to take it out of the hub's code, then export again.` : ''}`);
      openSetup();
    } catch (err) { say(err.message === 'signed out' ? '' : `That didn't work: ${err.message}`); }
    e.target.value = '';
  });

  // One-off move from the old Netlify admin: that page opens this one with ?receive and hands its data over
  const OLD_ADMIN = 'https://bbb-admin-3ujr.netlify.app';
  if (new URLSearchParams(location.search).has('receive') && window.opener) {
    let busy = false;
    const tell = (t) => { try { window.opener.postMessage({ bbbMove: 'log', text: t }, OLD_ADMIN); } catch {} document.title = t.slice(0, 60); };
    window.addEventListener('message', async (ev) => {
      if (ev.origin !== OLD_ADMIN || !ev.data || ev.data.bbbMove !== 'data' || busy) return;
      busy = true;
      try { const { n, held } = await importExport(ev.data.ex, tell); window.opener.postMessage({ bbbMove: 'done', n, held }, OLD_ADMIN); document.title = `Moved ${n} things`; }
      catch (err) { window.opener.postMessage({ bbbMove: 'error', text: err.message }, OLD_ADMIN); document.title = 'Move failed'; }
    });
    window.opener.postMessage({ bbbMove: 'ready' }, OLD_ADMIN);
  }

  async function boot() {
    me = await (await fetch('/api/status')).json().catch(() => ({}));
    if (location.hash === '#setup' || new URLSearchParams(location.search).get('google')) { openSetup(); return; }
    startHub().catch((e) => { console.error(e); openSetup("The hub didn't open: " + e.message); });
  }
  boot();
})();
