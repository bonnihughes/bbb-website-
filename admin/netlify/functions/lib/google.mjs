// Google sign-in for Calendar, Gmail (read only) and Drive (read only, plus files this site makes itself
// for the hub sync), with Bonni's own account.
import { secrets } from './common.mjs';

export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  // delete a client reminder when Bonni ticks it off in Magic Morning Catch-up
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  // only the sync files this site creates itself (it can't change any other file)
  'https://www.googleapis.com/auth/drive.file',
];
export const redirectUri = (req) => new URL('/api/google/callback', req.url).toString();

let cached = null;
export async function accessToken() {
  if (cached && cached.exp > Date.now() + 60e3) return cached.token;
  const refresh = await secrets().get('google-refresh');
  if (!refresh) throw Object.assign(new Error('Google is not connected yet. Open Setup and tap Connect Google.'), { code: 'connect' });
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, refresh_token: refresh, grant_type: 'refresh_token' }),
  });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error('Google sign-in has expired. Open Setup and tap Connect Google again.'), { code: 'connect', detail: j.error });
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3000) * 1000 };
  return cached.token;
}
export async function gget(url) {
  const r = await fetch(url, { headers: { authorization: `Bearer ${await accessToken()}` } });
  const ct = r.headers.get('content-type') || '';
  const body = ct.includes('json') ? await r.json() : await r.text();
  if (!r.ok) throw new Error((body && body.error && (body.error.message || body.error)) || `Google said ${r.status}`);
  return body;
}
