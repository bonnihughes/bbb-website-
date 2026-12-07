// Shared helpers for the BBB admin functions: storage and replies.
// No passwords or keys live in this code. The whole site sits behind Netlify's own
// password protection (Project configuration > General > Visitor access), which Bonni
// sets in Netlify, so nothing reaches these functions without it.
// GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and WINDSOR_API_KEY are Netlify environment
// variables. The Google sign-in token is kept in Netlify Blobs.
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const db = () => getStore({ name: 'bbb-db', consistency: 'strong' });
export const files = () => getStore({ name: 'bbb-files', consistency: 'strong' });
export const assets = () => getStore({ name: 'bbb-assets', consistency: 'strong' });
export const secrets = () => getStore({ name: 'bbb-secrets', consistency: 'strong' });

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const fail = (message, status = 400) => json({ error: message }, status);

// Every data route calls this first. Changes are only accepted from the admin site's own pages,
// so another website can't use her browser to change anything.
export async function guard(req) {
  if (req.method !== 'GET') {
    const site = req.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin') return fail('Not allowed', 403);
  }
  return null;
}

// Saved lists ("collections") are kept one JSON object per list: { id: doc }.
const colKey = (path) => 'col/' + path.replace(/^\/+|\/+$/g, '');
export async function readCol(path) { return (await db().get(colKey(path), { type: 'json' })) || {}; }
export async function writeCol(path, obj) { await db().setJSON(colKey(path), obj); }
export const okPath = (p) => /^data\/bbb\/[A-Za-z0-9_-]+$/.test(p);
export const okId = (id) => /^[A-Za-z0-9_.~:@+-]{1,160}$/.test(id);
export const newId = () => Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
