// Hub sync: GET shows how it's going, POST runs it now (from the Setup page's Sync now button).
import { guard, json, secrets } from './lib/common.mjs';
import { runSync, syncStatus } from './lib/sync.mjs';

export default async (req) => {
  const bad = await guard(req); if (bad) return bad;
  const scope = String((await secrets().get('google-scope')) || '');
  const canWrite = scope.includes('auth/drive.file');
  if (req.method === 'POST') {
    if (!canWrite) return json({ error: 'Google needs one more permission: tap Connect Google again.', canWrite });
    return json({ ...(await runSync()), canWrite });
  }
  return json({ ...(await syncStatus()), canWrite });
};
export const config = { path: '/api/sync' };
