// Two-way sync with the Claude Business Hub, through Bonni's own Google Drive (work account).
//
// Admin site -> hub: every change made on this site is noted in an outbox. Each sync uploads the outbox as
//   one file, "bbb-admin-to-hub-<time>.json", into the Drive folder "BBB Sync (admin site)" that this site
//   makes itself (Google's drive.file permission: it can only see and change files it made).
// Hub -> admin site: a scheduled Claude task (twice a day) reads the hub, applies the admin files to it, then
//   writes "bbb-hub-to-admin-<time>.json" with what changed in the hub. This site reads those files
//   (Drive read only) and applies them.
// When both sides changed the same thing, the newer change wins.
// No passwords or keys here: Google access is the refresh token kept in Netlify Blobs.
import { db, files, assets, readCol, writeCol, okId } from './common.mjs';
import { accessToken } from './google.mjs';

const OUTBOX = 'sync/outbox';   // { "<list>/<id>": { list, id, doc|null, at } } changes not sent yet
const LOCAL = 'sync/local';     // { "<list>/<id>": at } when each thing was last changed here (kept 30 days)
const STATE = 'sync/state';
const FOLDER_NAME = 'BBB Sync (admin site)';
const okList = (s) => /^[A-Za-z0-9_-]+$/.test(s);

const getJ = async (k, d) => (await db().get(k, { type: 'json' })) || d;
const setJ = (k, v) => db().setJSON(k, v);

// Called by the store after every change made on this site (not by imports or by the sync itself).
export async function noteChange(col, id, doc) {
  const list = col.split('/')[2];
  if (!list || !okList(list) || !okId(id)) return;
  const key = `${list}/${id}`; const at = new Date().toISOString();
  const out = await getJ(OUTBOX, {}); out[key] = { list, id, doc: doc ?? null, at }; await setJ(OUTBOX, out);
  const loc = await getJ(LOCAL, {}); loc[key] = at; await setJ(LOCAL, loc);
}

async function g(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { authorization: `Bearer ${await accessToken()}`, ...(opts.headers || {}) } });
  if (r.status === 204) return null;
  const ct = r.headers.get('content-type') || '';
  const body = ct.includes('json') ? await r.json() : await r.text();
  if (!r.ok) {
    const m = (body && body.error && (body.error.message || body.error)) || `Google said ${r.status}`;
    throw Object.assign(new Error(String(m)), { status: r.status });
  }
  return body;
}
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const q = (s) => encodeURIComponent(s);

async function folderId(state) {
  if (state.folderId) {
    try { const f = await g(`${DRIVE}/${state.folderId}?fields=id,trashed`); if (f && !f.trashed) return f.id; } catch {}
  }
  const f = await g(DRIVE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }) });
  state.folderId = f.id; return f.id;
}

async function upload(parent, name, obj) {
  const b = 'bbbsync' + Date.now();
  const body = `--${b}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [parent], mimeType: 'application/json' })}\r\n--${b}\r\ncontent-type: application/json\r\n\r\n${JSON.stringify(obj)}\r\n--${b}--`;
  return g('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,createdTime', { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${b}` }, body });
}

// Apply one file from the hub. Returns how many things changed here.
export async function applyHub(file, out, loc, notes = []) {
  if (!file || file.kind !== 'bbb-sync' || file.from !== 'hub') return 0;
  let n = 0;
  const byList = new Map();
  const col = async (list) => { if (!byList.has(list)) byList.set(list, await readCol(`data/bbb/${list}`)); return byList.get(list); };
  for (const c of Array.isArray(file.changes) ? file.changes : []) {
    if (!c || !okList(String(c.list || '')) || !okId(String(c.id || ''))) continue;
    const key = `${c.list}/${c.id}`; const at = String(c.at || file.at || '');
    if (out[key] && out[key].at > at) continue;          // changed here more recently: this side's change goes to the hub
    if (loc[key] && loc[key] > at) continue;
    delete out[key];
    const cl = await col(c.list);
    if (c.doc && typeof c.doc === 'object') { const { id: _x, ...rest } = c.doc; cl[c.id] = rest; } else delete cl[c.id];
    n++;
  }
  // Removed in the hub: anything here that the hub no longer has, unless it was added or changed here since
  for (const [list, ids] of Object.entries(file.ids && typeof file.ids === 'object' ? file.ids : {})) {
    if (!okList(list) || !Array.isArray(ids)) continue;
    const cl = await col(list); const have = new Set(ids.map(String));
    const mine = Object.keys(cl);
    if (!ids.length) continue;                              // an empty list from the hub could be a failed read: leave it
    for (const id of mine) {
      if (have.has(id)) continue;
      const key = `${list}/${id}`;
      if (out[key] || (loc[key] && loc[key] > String(file.at || ''))) continue;
      delete cl[id]; n++;
    }
  }
  for (const [list, cl] of byList) await writeCol(`data/bbb/${list}`, cl);
  notes.push(`file ${file.at}: ${Object.keys(file.assets || {}).length} pictures listed`);
  // Pictures and PDFs: each one is its own Drive file, copied in once under the hub's own id
  for (const [id, a] of Object.entries(file.assets && typeof file.assets === 'object' ? file.assets : {})) {
    if (!/^[A-Za-z0-9_-]{8,120}$/.test(id) || !a || !/^[A-Za-z0-9_-]{10,}$/.test(String(a.drive || ''))) { notes.push(`asset ${id}: bad entry`); continue; }
    const have = await assets().getWithMetadata(id, { type: 'arrayBuffer' }).catch(() => null);
    if (have && have.data && have.data.byteLength) { notes.push(`asset ${id}: already here`); continue; }
    const r = await fetch(`${DRIVE}/${a.drive}?alt=media`, { headers: { authorization: `Bearer ${await accessToken()}` } });
    if (!r.ok) { notes.push(`asset ${id}: Drive said ${r.status} ${(await r.text()).slice(0, 160)}`); continue; }
    const buf = await r.arrayBuffer(); if (buf.byteLength > 20e6) { notes.push(`asset ${id}: too big`); continue; }
    await assets().set(id, buf, { metadata: { type: String(a.type || r.headers.get('content-type') || 'application/octet-stream') } }); n++; notes.push(`asset ${id}: copied ${buf.byteLength} bytes`);
  }
  for (const [id, rows] of Object.entries(file.files && typeof file.files === 'object' ? file.files : {})) {
    if (/^[A-Za-z0-9_.-]{1,120}$/.test(id)) { await files().set('file/' + id, JSON.stringify(rows), { metadata: { at: file.at || '' } }); n++; }
  }
  return n;
}

export async function syncStatus() {
  const state = await getJ(STATE, {}); const out = await getJ(OUTBOX, {});
  return { ...state, waiting: Object.keys(out).length };
}

export async function runSync({ canWrite = true } = {}) {
  const state = await getJ(STATE, {});
  const res = { at: new Date().toISOString(), fromHub: 0, hubFiles: 0, toHub: 0 };
  try {
    // 1. the hub's files, oldest first
    // A brand-new copy of the site (e.g. after moving host) starts from now, so old hub files can't overwrite a fresh import
    if (!state.lastHubFile) state.lastHubFile = res.at;
    const since = state.lastHubFile;
    const list = await g(`${DRIVE}?q=${q(`name contains 'bbb-hub-to-admin' and trashed = false and createdTime > '${since}'`)}&orderBy=createdTime&pageSize=20&fields=files(id,name,createdTime)`);
    for (const f of (list && list.files) || []) {
      const out = await getJ(OUTBOX, {}); const loc = await getJ(LOCAL, {});
      const body = await g(`${DRIVE}/${f.id}?alt=media`);
      const data = typeof body === 'string' ? JSON.parse(body) : body;
      res.notes = res.notes || []; res.fromHub += await applyHub(data, out, loc, res.notes);
      await setJ(OUTBOX, out);
      state.lastHubFile = f.createdTime; res.hubFiles++;
    }
    // 2. what changed here, to the hub
    const out = await getJ(OUTBOX, {});
    const sent = Object.values(out);
    if (sent.length && canWrite) {
      const parent = await folderId(state);
      await upload(parent, `bbb-admin-to-hub-${res.at.replace(/[:.]/g, '-')}.json`, { kind: 'bbb-sync', from: 'admin', v: 1, at: res.at, changes: sent });
      const now = await getJ(OUTBOX, {});
      for (const c of sent) { const k = `${c.list}/${c.id}`; if (now[k] && now[k].at === c.at) delete now[k]; }
      await setJ(OUTBOX, now); res.toHub = sent.length;
    }
    // 3. tidy: this site's own files after 14 days, and change times after 30
    if (state.folderId && canWrite) {
      const old = new Date(Date.now() - 14 * 864e5).toISOString();
      const mine = await g(`${DRIVE}?q=${q(`'${state.folderId}' in parents and trashed = false and createdTime < '${old}'`)}&pageSize=50&fields=files(id)`).catch(() => null);
      for (const f of (mine && mine.files) || []) await g(`${DRIVE}/${f.id}`, { method: 'DELETE' }).catch(() => {});
    }
    const loc = await getJ(LOCAL, {}); const cut = new Date(Date.now() - 30 * 864e5).toISOString();
    let pruned = false; for (const [k, v] of Object.entries(loc)) if (v < cut) { delete loc[k]; pruned = true; }
    if (pruned) await setJ(LOCAL, loc);
    state.error = canWrite ? null : 'Changes made here wait until you tap Connect Google again on Setup.';
  } catch (e) {
    state.error = /insufficient|scope|permission/i.test(e.message) ? 'Google needs one more permission: open Setup and tap Connect Google again.' : e.message;
  }
  state.lastRun = res.at; state.last = res;
  await setJ(STATE, state);
  return { ...res, error: state.error };
}
