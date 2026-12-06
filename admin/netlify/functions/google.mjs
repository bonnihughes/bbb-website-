// Connect Google: /api/google/start sends her to Google, /api/google/callback keeps the refresh token in Netlify Blobs.
import crypto from 'node:crypto';
import { guard, fail, secrets, signedIn } from './lib/common.mjs';
import { SCOPES, redirectUri } from './lib/google.mjs';

export default async (req) => {
  const url = new URL(req.url);
  const step = url.pathname.split('/').pop();
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return fail('Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Netlify first.', 503);
  if (step === 'start') {
    const bad = await guard(req); if (bad) return Response.redirect(new URL('/', req.url), 302);
    const state = crypto.randomBytes(16).toString('hex');
    await secrets().setJSON('google-state', { state, at: Date.now() });
    const q = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri(req), response_type: 'code', scope: SCOPES.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state, login_hint: 'bonnihughes@thegood.co.uk' });
    return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, 302);
  }
  if (step === 'callback') {
    if (!(await signedIn(req))) return Response.redirect(new URL('/?google=signin', req.url), 302);
    const saved = await secrets().get('google-state', { type: 'json' });
    if (!saved || saved.state !== url.searchParams.get('state') || Date.now() - saved.at > 15 * 60e3) return Response.redirect(new URL('/?google=expired#setup', req.url), 302);
    await secrets().delete('google-state');
    const code = url.searchParams.get('code');
    if (!code) return Response.redirect(new URL('/?google=cancelled#setup', req.url), 302);
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri(req), grant_type: 'authorization_code' }),
    });
    const j = await r.json();
    if (!r.ok || !j.refresh_token) return Response.redirect(new URL('/?google=failed#setup', req.url), 302);
    await secrets().set('google-refresh', j.refresh_token);
    return Response.redirect(new URL('/?google=connected#setup', req.url), 302);
  }
  return fail('Not found', 404);
};
export const config = { path: ['/api/google/start', '/api/google/callback'] };
