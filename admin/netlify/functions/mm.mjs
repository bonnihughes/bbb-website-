// Magic Morning Catch-up on the admin site: reads the Pre- and Post-Departure calendars, and deletes a
// reminder when Bonni ticks a family off. Only these two calendars can be read or changed here.
import { guard, json, fail } from './lib/common.mjs';
import { accessToken, gget } from './lib/google.mjs';

const CALS = {
  PRE: 'c_0ab35a9de23c63891975bb06ecd604ad420f47cf62079d4e4b7cb9760b989d65@group.calendar.google.com',
  POST: 'c_efaf0e0c8f48b50273e500d285440ed8ec0b581f60b5431699ee964ef2ebbca8@group.calendar.google.com',
};
const DAY = /^\d{4}-[01]\d-[0-3]\d$/;
const okEvent = (id) => /^[A-Za-z0-9_-]{1,200}$/.test(id || '');

export default async (req) => {
  const blocked = await guard(req); if (blocked) return blocked;
  const url = new URL(req.url);
  try {
    if (req.method === 'GET' && url.pathname === '/api/mm/events') {
      const cal = CALS[url.searchParams.get('cal')]; if (!cal) return fail('Unknown calendar');
      const since = url.searchParams.get('since'), to = url.searchParams.get('to');
      if (!DAY.test(since || '') || !DAY.test(to || '')) return fail('Dates needed');
      const q = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: '250', timeMin: since + 'T00:00:00Z', timeMax: to + 'T00:00:00Z' });
      const pt = url.searchParams.get('pageToken'); if (pt) q.set('pageToken', pt);
      const r = await gget(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal)}/events?${q}`);
      const events = (r.items || []).map((e) => ({ id: e.id, status: e.status, summary: e.summary, description: e.description, start: e.start, end: e.end }));
      return json({ events, nextPageToken: r.nextPageToken || null });
    }
    if (req.method === 'POST' && url.pathname === '/api/mm/delete') {
      const b = await req.json().catch(() => ({}));
      const cal = CALS[b.cal]; if (!cal || !okEvent(b.id)) return fail('Unknown reminder');
      const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal)}/events/${encodeURIComponent(b.id)}?sendUpdates=none`,
        { method: 'DELETE', headers: { authorization: `Bearer ${await accessToken()}` } });
      if (r.ok || r.status === 404 || r.status === 410) return json({ ok: true });
      if (r.status === 403) return json({ error: 'Google needs permission to change your calendar. Open Setup and tap Connect Google again.', code: 'connect' }, 403);
      return json({ error: `Google said ${r.status}` }, 502);
    }
    return fail('Not found', 404);
  } catch (e) {
    return json({ error: e.message, code: e.code || '' }, e.code === 'connect' ? 401 : 500);
  }
};
export const config = { path: '/api/mm/*' };
