// Statement PDFs and pictures (the hub's /_blob/<id> files), plus the hub's code and copied files.
import { guard, json, fail, assets, files, newId } from './lib/common.mjs';

const okName = (s) => /^[A-Za-z0-9_.-]{1,120}$/.test(s);
// Only pictures and PDFs can be uploaded, and they are served so a browser can't run them as a page
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const SAFE = { 'x-content-type-options': 'nosniff' };
export default async (req) => {
  const bad = await guard(req); if (bad) return bad;
  // /_blob/<id> (the hub's own picture addresses) and /api/blob/<id> are the same thing
  const [kind, name] = new URL(req.url).pathname.replace(/^\/_blob\//, '/api/blob/').replace(/^\/api\//, '').split('/').map(decodeURIComponent);
  if (kind === 'blob') {
    if (req.method === 'GET') {
      if (!okName(name || '')) return fail('Bad id');
      const r = await assets().getWithMetadata(name, { type: 'arrayBuffer' });
      if (!r) return fail('Not found', 404);
      const t = (r.metadata && r.metadata.type) || '';
      const type = OK_TYPES.includes(t) ? t : 'application/octet-stream';
      return new Response(r.data, { headers: { 'content-type': type, 'cache-control': 'private, max-age=3600', ...SAFE, ...(type === 'application/octet-stream' ? { 'content-disposition': 'attachment' } : {}) } });
    }
    if (req.method === 'POST') {
      const type = String(req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!OK_TYPES.includes(type)) return fail('Only pictures (JPG, PNG, WebP, GIF) and PDFs can be uploaded');
      const buf = await req.arrayBuffer();
      if (buf.byteLength > 5.5e6) return fail('That file is too big (5 MB at most)');
      const id = name && okName(name) ? name : newId();
      await assets().set(id, buf, { metadata: { type } });
      return json({ id });
    }
    if (req.method === 'DELETE' && okName(name || '')) { await assets().delete(name); return json({ ok: true }); }
  }
  if (kind === 'code' || kind === 'file') {
    const key = `${kind}/${name}`;
    if (!okName(name || '')) return fail('Bad name');
    if (req.method === 'GET') {
      const v = await files().get(key);
      if (v == null) return fail('Not found', 404);
      return new Response(v, { headers: { 'content-type': kind === 'code' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
    }
    if (req.method === 'PUT') { const t = await req.text(); await files().set(key, t, { metadata: { at: new Date().toISOString() } }); return json({ ok: true, bytes: t.length }); }
  }
  return fail('Not found', 404);
};
export const config = { path: ['/_blob/*', '/api/blob/*', '/api/code/*', '/api/file/*'] };
