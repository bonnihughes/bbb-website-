// Runs the hub sync every hour (Netlify scheduled function). See lib/sync.mjs.
import { secrets } from './lib/common.mjs';
import { runSync } from './lib/sync.mjs';

export default async () => {
  const scope = String((await secrets().get('google-scope')) || '');
  if (!scope.includes('auth/drive.file')) return new Response('Waiting for Google permission');
  const r = await runSync();
  return new Response(JSON.stringify(r));
};
export const config = { schedule: '@hourly' };
