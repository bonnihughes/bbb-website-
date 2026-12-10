// Gives the tool pages the same claude.use() the hub has: saved data goes in the admin store
// (data/bbb/<prefix><collection>/<id>), pictures in the admin blob store, downloads straight to the device.
(function () {
  const prefix = (document.currentScript && document.currentScript.dataset.prefix) || 'tool-';
  const enc = (s) => s.split('/').map(encodeURIComponent).join('/');
  const colPath = (c) => 'data/bbb/' + prefix + c.replace(/[^A-Za-z0-9_-]/g, '');
  const docPath = (p) => { const [c, id] = p.split('/'); return colPath(c) + '/' + id; };
  const call = async (method, path, body, tries = 4) => {
    for (let i = 0; ; i++) {
      const r = await fetch('/api/store/' + enc(path), { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
      if (r.status === 429 && i < tries) { await new Promise((ok) => setTimeout(ok, 1200 * (i + 1))); continue; }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Not saved');
      return j;
    }
  };
  const strip = (d) => { const { id, ...rest } = d || {}; return rest; };
  const db = {
    doc: (p) => ({
      get: async () => { const r = await fetch('/api/store/' + enc(docPath(p)), { credentials: 'same-origin' }); if (!r.ok) return { exists: false, data: () => null }; const d = strip(await r.json()); return { exists: true, id: p.split('/')[1], data: () => d }; },
      set: (d) => call('PUT', docPath(p), d),
      update: (d) => call('PATCH', docPath(p), { ...d, __mustExist: true }),
      delete: () => call('DELETE', docPath(p)),
    }),
    collection: (c) => ({
      get: async () => { const r = await fetch('/api/store/' + enc(colPath(c)), { credentials: 'same-origin' }); const list = r.ok ? await r.json() : []; return { docs: list.map((x) => ({ id: x.id, data: () => strip(x) })) }; },
      add: (d) => call('POST', colPath(c), d),
    }),
  };
  const assets = {
    upload: async (file) => { const r = await fetch('/api/blob/new', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Upload failed'); return { id: j.id, url: '/_blob/' + j.id }; },
    delete: async (id) => { await fetch('/api/blob/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin' }); },
  };
  const downloads = {
    save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename || 'download'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); },
  };
  window.claude = { use: async (name) => ({ db, assets, downloads })[name] || null };
})();
