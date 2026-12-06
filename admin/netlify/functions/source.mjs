// Live data for the admin site: Google Calendar, Gmail, Google Drive and Windsor.ai.
// Only the reads listed here can run. Answers come back in the same shape the hub's connectors gave,
// so the hub's own code reads them unchanged.
import { guard, json } from './lib/common.mjs';
import { gget } from './lib/google.mjs';

const CAL = {
  bookings: 'c_a69910fbd09a4e4772a16bad66b18fc472776f8121fb74104a982cd9408c8d6b@group.calendar.google.com',
  pre: 'c_0ab35a9de23c63891975bb06ecd604ad420f47cf62079d4e4b7cb9760b989d65@group.calendar.google.com',
  post: 'c_efaf0e0c8f48b50273e500d285440ed8ec0b581f60b5431699ee964ef2ebbca8@group.calendar.google.com',
  bday: 'c_8400c1fa91554ff54fef23bdc41415ef67db423566bf9dae19ab946a45204bb1@group.calendar.google.com',
  meet: 'c_fff7520750e509efafd47222cac1023231382211e75427b4e38a2531f3c3d139@group.calendar.google.com',
  todo: 'c_fd6ca4dc1c81ff85b6f5fdb648fa18b9b398a68fe5a2e2f4c3afab7cf73a7e20@group.calendar.google.com',
  tgta: 'bonnihughes@thegood.co.uk',
};
// dataset id -> what to read. {end} names which window parameter ends it.
const SOURCES = {
  bookings: { cal: CAL.bookings, end: 'end', max: 250 },
  next90: { cal: CAL.bookings, end: 'end90', max: 250 },
  touch_pre: { cal: CAL.pre, end: 'end14', max: 250 },
  touch_post: { cal: CAL.post, end: 'end14', max: 250 },
  bday_cal: { cal: CAL.bday, end: 'end7', max: 100 },
  week_meet: { cal: CAL.meet, end: 'end14', max: 100 },
  week_todo: { cal: CAL.todo, end: 'end7', max: 100 },
  week_tgta: { cal: CAL.tgta, end: 'end7', max: 100 },
  inbox: { gmail: 'in:inbox is:unread category:primary newer_than:2d -from:me', max: 25 },
  mm_today: { gmail: 'from:me subject:"Magic Morning" after:{{gday}}', max: 10 },
  content_today: { gmail: 'from:me subject:"Content for the day" after:{{gday}}', max: 10 },
  quote_open_emails: { gmail: 'subject:"Quote opened" newer_than:1d', max: 12 },
  web_enquiries: { drive: '1GiX9WPe1RZwQqPwHkPODIM7VS1kB6jIpP7gvMmVGJZ8' },
  quote_opens: { drive: '1F8CO9al7QEkkXQU8_VQvPY9_D8tnRXz84iNOZlcnGlA' },
  reviews: { windsor: 'google_my_business', fields: ['review_id', 'review_create_time', 'review_reviewer', 'review_star_rating', 'review_comment', 'review_total_count', 'review_average_rating_total'] },
  fb_page: { windsor: 'facebook_organic', fields: ['date', 'page_fans', 'page_daily_follows_unique', 'page_daily_unfollows_unique', 'page_impressions_unique', 'page_post_engagements', 'page_views_total'] },
  ig_daily: { windsor: 'instagram', fields: ['date', 'reach', 'follower_count', 'views', 'accounts_engaged', 'total_interactions'] },
  ig_profile: { windsor: 'instagram', fields: ['followers_count', 'media_count', 'username'] },
};

const STAMP = /^\d{4}-[01]\d-[0-3]\dT\d\d:\d\d:\d\d$/;
const GDAY = /^\d{4}\/[01]\d\/[0-3]\d$/;

async function calendar(s, p) {
  const start = STAMP.test(p.start || '') ? p.start : new Date().toISOString().slice(0, 10) + 'T00:00:00';
  const end = STAMP.test(p[s.end] || '') ? p[s.end] : null;
  const q = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: String(s.max), timeMin: start + 'Z' });
  if (end) q.set('timeMax', end + 'Z');
  const r = await gget(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(s.cal)}/events?${q}`);
  const events = (r.items || []).map((e) => ({ id: e.id, status: e.status, summary: e.summary, description: e.description, start: e.start, end: e.end, created: e.created, updated: e.updated, htmlLink: e.htmlLink }));
  return { events, nextPageToken: r.nextPageToken || null };
}

async function gmail(s, p) {
  let query = s.gmail;
  if (query.includes('{{gday}}')) query = query.replace('{{gday}}', GDAY.test(p.gday || '') ? p.gday : new Date().toISOString().slice(0, 10).replace(/-/g, '/'));
  const list = await gget(`https://gmail.googleapis.com/gmail/v1/users/me/threads?${new URLSearchParams({ q: query, maxResults: String(s.max) })}`);
  const threads = await Promise.all((list.threads || []).map(async (t) => {
    const full = await gget(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`);
    const messages = (full.messages || []).map((m) => {
      const h = Object.fromEntries((m.payload && m.payload.headers || []).map((x) => [x.name.toLowerCase(), x.value]));
      return { id: m.id, subject: h.subject || '', sender: h.from || '', date: h.date || '', snippet: m.snippet || '' };
    });
    return { id: t.id, snippet: t.snippet || '', messages };
  }));
  return { threads, nextPageToken: list.nextPageToken || null };
}

async function drive(s) {
  const text = await gget(`https://www.googleapis.com/drive/v3/files/${s.drive}/export?mimeType=text%2Fcsv`);
  return { content: text, mimeType: 'text/csv' };
}

async function windsor(s) {
  const key = process.env.WINDSOR_API_KEY;
  if (!key) throw Object.assign(new Error('Add WINDSOR_API_KEY in Netlify to see this.'), { code: 'connect' });
  const q = new URLSearchParams({ api_key: key, date_preset: 'this_monthT', fields: s.fields.join(',') });
  const r = await fetch(`https://connectors.windsor.ai/${s.windsor}?${q}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j && (j.error || j.message)) || `Windsor.ai said ${r.status}`);
  return { data: j.data || [] };
}

export default async (req) => {
  const bad = await guard(req); if (bad) return bad;
  const url = new URL(req.url);
  const id = url.pathname.split('/').pop();
  const s = SOURCES[id];
  if (!s) return json({ error: 'Unknown source' }, 404);
  const p = Object.fromEntries(url.searchParams);
  try {
    const answer = s.cal ? await calendar(s, p) : s.gmail ? await gmail(s, p) : s.drive ? await drive(s) : await windsor(s);
    return json(answer);
  } catch (e) {
    return json({ error: e.message || 'That source failed', code: e.code || 'error' }, e.code === 'connect' ? 424 : 502);
  }
};
export const config = { path: '/api/source/*' };
