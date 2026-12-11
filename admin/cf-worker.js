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
// content calendar: the bonnicalendar worker, reached through the service binding CALENDAR
const CALENDAR = 'https://bonnicalendar.internal';

// Checks Cloudflare Access's signed sign-in token, so the email can't be faked by anyone who reaches
// the worker another way. Needs two Cloudflare settings (Variables): CF_ACCESS_TEAM (e.g. bbb, from
// bbb.cloudflareaccess.com) and CF_ACCESS_AUD (the Application Audience tag in Zero Trust > Access > Applications).
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
let jwks = null;
async function accessEmail(request, env) {
  const token = request.headers.get('cf-access-jwt-assertion') || '';
  const [h, p, sig] = token.split('.');
  if (!h || !p || !sig) return '';
  const head = JSON.parse(new TextDecoder().decode(b64u(h)));
  const body = JSON.parse(new TextDecoder().decode(b64u(p)));
  const issuer = `https://${env.CF_ACCESS_TEAM}.cloudflareaccess.com`;
  if (!jwks || jwks.at < Date.now() - 3600e3) jwks = { at: Date.now(), keys: (await (await fetch(issuer + '/cdn-cgi/access/certs')).json()).keys || [] };
  const jwk = jwks.keys.find((k) => k.kid === head.kid);
  if (!jwk || head.alg !== 'RS256') return '';
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sig), new TextEncoder().encode(h + '.' + p));
  const aud = [].concat(body.aud || []);
  if (!ok || body.iss !== issuer || !aud.includes(env.CF_ACCESS_AUD) || !(body.exp * 1000 > Date.now())) return '';
  return String(body.email || '').toLowerCase();
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const fn = match(url.pathname);
    const isCal = url.pathname === '/calendar' || url.pathname.startsWith('/calendar/');
    if (!fn && !isCal) return env.ASSETS.fetch(request);
    const allowed = String(env.ALLOWED_EMAIL || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
    // the testing switch only works on this computer, never on the real address
    const local = env.LOCAL_TEST && /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
    let who = '';
    if (env.CF_ACCESS_TEAM && env.CF_ACCESS_AUD) { try { who = await accessEmail(request, env); } catch { who = ''; } }
    else who = String(request.headers.get('cf-access-authenticated-user-email') || '').toLowerCase();
    if (!local && (!who || !allowed.includes(who))) return new Response(JSON.stringify({ error: 'Not signed in' }), { status: 403, headers: { 'content-type': 'application/json' } });
    // Content calendar, shown here only to the signed-in emails above
    if (isCal) {
      const t = new URL(url.pathname.replace(/^\/calendar\/?/, '/') + url.search, CALENDAR);
      const r = await env.CALENDAR.fetch(new Request(t, { headers: { 'user-agent': request.headers.get('user-agent') || '' } }));
      const res = new Response(r.body, r); res.headers.set('cache-control', 'no-store'); return res;
    }
    try { return await fn(request, { env, ctx }); }
    catch (e) { console.error('[admin]', url.pathname, e && e.name); return new Response(JSON.stringify({ error: 'Something went wrong' }), { status: 500, headers: { 'content-type': 'application/json' } }); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(syncHourly(new Request('https://admin.bibbidibobbidibonni.co.uk/'), { env, ctx })); },
};
