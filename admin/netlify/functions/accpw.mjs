// Second lock for the Accounting tab on the admin site.
// No password is written in code. The first time, Bonni chooses one on the page; only a salted
// scrypt hash is kept, in Netlify Blobs (store bbb-secrets, key acc-pass). To reset a forgotten
// password, delete that key in Netlify (Blobs) and choose a new one.
import crypto from 'node:crypto';
import { json, fail, guard, secrets } from './lib/common.mjs';

const KEY = 'acc-pass';
const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');

export default async (req) => {
  const bad = await guard(req); if (bad) return bad;
  const s = secrets();
  const saved = await s.get(KEY, { type: 'json' });
  if (req.method === 'GET') return json({ set: !!saved });
  if (req.method !== 'POST') return fail('Not allowed', 405);
  let body = {};
  try { body = await req.json(); } catch {}
  const pw = String(body.password || '');
  if (body.action === 'set') {
    if (saved) return fail('An Accounting password is already set.', 409);
    if (pw.length < 4) return fail('Choose a password of at least 4 characters.');
    const salt = crypto.randomBytes(16).toString('hex');
    await s.setJSON(KEY, { salt, hash: hash(pw, salt), at: new Date().toISOString() });
    return json({ ok: true });
  }
  if (body.action === 'check') {
    if (!saved) return fail('No Accounting password set yet.', 409);
    // slow down guessing: at most 8 wrong tries in 15 minutes
    const now = Date.now();
    const tries = ((await s.get('acc-tries', { type: 'json' })) || []).filter((t) => now - t < 15 * 60e3);
    if (tries.length >= 8) return fail('Too many tries. Wait 15 minutes and try again.', 429);
    const a = Buffer.from(hash(pw, saved.salt), 'hex'), b = Buffer.from(saved.hash, 'hex');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) { await s.setJSON('acc-tries', []); return json({ ok: true }); }
    tries.push(now); await s.setJSON('acc-tries', tries);
    return fail("That password isn't right. Try again.", 403);
  }
  return fail('Bad request');
};
export const config = { path: '/api/accpw' };
