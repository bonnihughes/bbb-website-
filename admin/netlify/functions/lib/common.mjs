// Shared helpers for the BBB admin functions: storage, sign-in and replies.
// No passwords or keys live in this file. ADMIN_PASSWORD, GOOGLE_CLIENT_ID,
// GOOGLE_CLIENT_SECRET and WINDSOR_API_KEY are set in Netlify's environment
// variables. The session secret and Google sign-in token are kept in Netlify Blobs.
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const db = () => getStore({ name: 'bbb-db', consistency: 'strong' });
export const files = () => getStore({ name: 'bbb-files', consistency: 'strong' });
export const assets = () => getStore({ name: 'bbb-assets', consistency: 'strong' });
export const secrets = () => getStore({ name: 'bbb-secrets', consistency: 'strong' });

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (message, status = 400) => json({ error: message }, status);

const COOKIE = 'bbb_admin';
const HOURS = 12;

async function sessionSecret() {
  const s = secrets();
  let v = await s.get('session-secret');
  if (!v) { v = crypto.randomBytes(32).toString('hex'); await s.set('session-secret', v); }
  return v;
}
const sign = (body, key) => crypto.createHmac('sha256', key).update(body).digest('base64url');

export async function makeSessionCookie() {
  const exp = Date.now() + HOURS * 3600e3;
  const body = Buffer.from(JSON.stringify({ exp, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  const tok = `${body}.${sign(body, await sessionSecret())}`;
  return `${COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${HOURS * 3600}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export async function signedIn(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [body, mac] = m[1].split('.');
  if (!body || !mac) return false;
  const good = sign(body, await sessionSecret());
  if (good.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(mac))) return false;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

// Every data route calls this first. Same-site only, so other websites can't use her session.
export async function guard(req) {
  if (!(await signedIn(req))) return fail('Please sign in', 401);
  if (req.method !== 'GET') {
    const site = req.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin') return fail('Not allowed', 403);
  }
  return null;
}

export function checkPassword(given) {
  const want = process.env.ADMIN_PASSWORD || '';
  if (!want) return null; // not set up yet
  const a = crypto.createHash('sha256').update(String(given || '')).digest();
  const b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}

// Saved lists ("collections") are kept one JSON object per list: { id: doc }.
const colKey = (path) => 'col/' + path.replace(/^\/+|\/+$/g, '');
export async function readCol(path) { return (await db().get(colKey(path), { type: 'json' })) || {}; }
export async function writeCol(path, obj) { await db().setJSON(colKey(path), obj); }
export const okPath = (p) => /^data\/bbb\/[A-Za-z0-9_-]+$/.test(p);
export const okId = (id) => /^[A-Za-z0-9_.~:@+-]{1,160}$/.test(id);
export const newId = () => Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
