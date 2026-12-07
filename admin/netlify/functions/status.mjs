// What's connected, for the Setup page. Sign-in itself is Netlify's site password, not this code.
import { json, secrets } from './lib/common.mjs';

export default async () => {
  const google = !!(await secrets().get('google-refresh'));
  return json({ google, windsor: !!process.env.WINDSOR_API_KEY, googleApp: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
};
export const config = { path: '/api/status' };
