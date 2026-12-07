// Runs the hub sync every hour (Netlify scheduled function). See lib/sync.mjs.
import { secrets } from './lib/common.mjs';
import { runSync } from './lib/sync.mjs';

export default async () => {
  const scope = String((await secrets().get('google-scope')) || '');
  if (!(await secrets().get('google-refresh'))) return new Response('Google not connected');
  const r = await runSync({ canWrite: scope.includes('auth/drive.file') });
  return new Response(JSON.stringify(r));
};
export const config = { schedule: '@hourly' };
