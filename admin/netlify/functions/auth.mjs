// Sign in, sign out and "am I signed in?" for the admin site.
import { json, fail, checkPassword, makeSessionCookie, clearCookie, signedIn, secrets } from './lib/common.mjs';

export default async (req) => {
  const action = new URL(req.url).pathname.split('/').pop();
  if (action === 'me') {
    const google = !!(await secrets().get('google-refresh'));
    return json({ signedIn: await signedIn(req), passwordSet: !!process.env.ADMIN_PASSWORD, google, windsor: !!process.env.WINDSOR_API_KEY, googleApp: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
  }
  if (action === 'logout') return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
  if (action === 'login' && req.method === 'POST') {
    const site = req.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin') return fail('Not allowed', 403);
    // slow down guessing: at most 8 tries in 15 minutes
    const s = secrets();
    const now = Date.now();
    const tries = ((await s.get('login-tries', { type: 'json' })) || []).filter((t) => now - t < 15 * 60e3);
    if (tries.length >= 8) return fail('Too many tries. Wait 15 minutes and try again.', 429);
    let body = {};
    try { body = await req.json(); } catch {}
    const ok = checkPassword(body.password);
    if (ok === null) return fail('No password is set yet. Add ADMIN_PASSWORD in Netlify first.', 503);
    if (!ok) { tries.push(now); await s.setJSON('login-tries', tries); return fail("That password isn't right.", 401); }
    await s.setJSON('login-tries', []);
    return json({ ok: true }, 200, { 'set-cookie': await makeSessionCookie() });
  }
  return fail('Not found', 404);
};
export const config = { path: ['/api/auth/me', '/api/auth/login', '/api/auth/logout'] };
