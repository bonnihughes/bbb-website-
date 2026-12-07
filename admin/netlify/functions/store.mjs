// Saved lists (enquiries, quotes, income, ticks, notes...), the same paths the hub used: data/bbb/<list>/<id>.
import { guard, json, fail, readCol, writeCol, okPath, okId, newId } from './lib/common.mjs';
import { noteChange } from './lib/sync.mjs';

const merge = (a, b) => {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) {
    if (v && typeof v === 'object' && v.__delete__ === true) delete out[k];
    else if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = merge(out[k], v);
    else out[k] = v;
  }
  return out;
};

export default async (req) => {
  const bad = await guard(req); if (bad) return bad;
  const parts = new URL(req.url).pathname.replace(/^\/api\/store\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  // data/bbb/<list>[/<id>]
  const col = parts.slice(0, 3).join('/');
  const id = parts[3];
  if (!okPath(col) || parts.length > 4 || (id && !okId(id))) return fail('Bad path');
  if (req.method === 'GET' && !id) {
    const c = await readCol(col);
    return json(Object.entries(c).map(([k, v]) => ({ ...v, id: k })));
  }
  if (req.method === 'GET') { const c = await readCol(col); return c[id] ? json({ ...c[id], id }) : fail('Not found', 404); }
  let body = null;
  if (req.method !== 'DELETE') { try { body = await req.json(); } catch { return fail('Bad JSON'); } if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('Bad data'); }
  const c = await readCol(col);
  // import: replace a whole list at once with { id: doc }
  if (req.method === 'PUT' && !id) { const obj = {}; for (const [k, v] of Object.entries(body)) if (okId(k) && v && typeof v === 'object') { const { id: _drop, ...rest } = v; obj[k] = rest; } await writeCol(col, obj); return json({ count: Object.keys(obj).length }); }
  // every change below is also noted for the hub sync (imports above are not)
  if (req.method === 'POST' && !id) { const nid = newId(); c[nid] = body; await writeCol(col, c); await noteChange(col, nid, body); return json({ id: nid }); }
  if (req.method === 'PUT' && id) { c[id] = body; await writeCol(col, c); await noteChange(col, id, body); return json({ id }); }
  if (req.method === 'PATCH' && id) { if (!c[id] && body.__mustExist) return fail('Not found', 404); const { __mustExist, ...rest } = body; c[id] = merge(c[id], rest); await writeCol(col, c); await noteChange(col, id, c[id]); return json({ id }); }
  if (req.method === 'DELETE' && id) { const had = id in c; delete c[id]; await writeCol(col, c); if (had) await noteChange(col, id, null); return json({ id }); }
  return fail('Not allowed', 405);
};
export const config = { path: '/api/store/*' };
