// BBB admin site on Cloudflare. The same functions as on Netlify (netlify/functions/*.mjs) run here
// unchanged: '@netlify/blobs' is swapped for cf/blobs.js (Cloudflare KV), and process.env holds the
// Cloudflare secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and WINDSOR_API_KEY (never in code).
// Who can get in is decided by Cloudflare Access (Google sign-in) on admin.bibbidibobbidibonni.co.uk;
// as a second check, data routes also need Access's signed-in email to be in ALLOWED_EMAIL (comma list).
import accpw, { config as accpwC } from './netlify/functions/accpw.mjs';
import blob, { config as blobC } from './netlify/functions/blob.mjs';
import google, { config as googleC } from './netlify/functions/google.mjs';
import mm, { config as mmC } from './netlify/functions/mm.mjs';
import source, { config as sourceC } from './netlify/functions/source.mjs';
import status, { config as statusC } from './netlify/functions/status.mjs';
import store, { config as storeC } from './netlify/functions/store.mjs';
import sync, { config as syncC } from './netlify/functions/sync.mjs';
import syncHourly from './netlify/functions/sync-hourly.mjs';

const routes = [[accpw, accpwC], [blob, blobC], [google, googleC], [mm, mmC], [source, sourceC], [status, statusC], [store, storeC], [sync, syncC]]
  .flatMap(([fn, c]) => [].concat(c.path).map((p) => [p.endsWith('/*') ? { prefix: p.slice(0, -1) } : { exact: p }, fn]));
const match = (path) => { for (const [m, fn] of routes) if (m.exact ? path === m.exact : path.startsWith(m.prefix)) return fn; return null; };
const CALENDAR = 'https://bonnicalendar.netlify.app';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Content calendar, shown here behind the admin site's sign-in (as Netlify did)
    if (url.pathname === '/calendar' || url.pathname.startsWith('/calendar/')) {
      const t = new URL(url.pathname.replace(/^\/calendar\/?/, '/') + url.search, CALENDAR);
      const r = await fetch(t, { headers: { 'user-agent': request.headers.get('user-agent') || '' } });
      return new Response(r.body, r);
    }
    const fn = match(url.pathname);
    if (!fn) return env.ASSETS.fetch(request);
    const allowed = String(env.ALLOWED_EMAIL || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
    const who = String(request.headers.get('cf-access-authenticated-user-email') || '').toLowerCase();
    if (!env.LOCAL_TEST && (!who || !allowed.includes(who))) return new Response(JSON.stringify({ error: 'Not signed in' }), { status: 403, headers: { 'content-type': 'application/json' } });
    try { return await fn(request, { env, ctx }); }
    catch (e) { return new Response(JSON.stringify({ error: e.message || 'Something went wrong' }), { status: 500, headers: { 'content-type': 'application/json' } }); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(syncHourly(new Request('https://admin.bibbidibobbidibonni.co.uk/'), { env, ctx })); },
};
