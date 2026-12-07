// Stand-in for Netlify Blobs on Cloudflare: the same getStore() calls the admin functions already make,
// kept in one Cloudflare KV namespace (binding BBB) as "<store>/<key>". Metadata (small) goes in KV metadata.
import { env } from 'cloudflare:workers';

const kv = () => { if (!env.BBB) throw new Error('KV binding BBB is missing'); return env.BBB; };
const kvType = (t) => (t === 'json' ? 'json' : t === 'arrayBuffer' ? 'arrayBuffer' : t === 'stream' ? 'stream' : 'text');

export function getStore(opts) {
  const name = typeof opts === 'string' ? opts : opts.name;
  const k = (key) => `${name}/${key}`;
  return {
    async get(key, o = {}) { return kv().get(k(key), { type: kvType(o.type) }); },
    async getWithMetadata(key, o = {}) {
      const r = await kv().getWithMetadata(k(key), { type: kvType(o.type) });
      return r && r.value !== null ? { data: r.value, metadata: r.metadata || {} } : null;
    },
    async getMetadata(key) {
      const r = await kv().getWithMetadata(k(key), { type: 'stream' });
      if (!r || r.value === null) return null;
      try { await r.value.cancel(); } catch {}
      return { metadata: r.metadata || {} };
    },
    async set(key, value, o = {}) {
      const v = value instanceof ArrayBuffer || ArrayBuffer.isView(value) || typeof value === 'string' ? value : String(value);
      await kv().put(k(key), v, o.metadata ? { metadata: o.metadata } : undefined);
    },
    async setJSON(key, obj, o = {}) { await kv().put(k(key), JSON.stringify(obj), o.metadata ? { metadata: o.metadata } : undefined); },
    async delete(key) { await kv().delete(k(key)); },
  };
}
