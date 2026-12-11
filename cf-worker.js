// Cloudflare Worker for the main website (bibbidibobbidibonni.co.uk). Pages are served from dist/ as
// static files (with _redirects and _headers); this script only handles the two things files can't:
// - bio.bibbidibobbidibonni.co.uk/ shows the link-in-bio page
// - /quote/<id>/ and /q/<id>/ show client quote pages from the bbb-quotes worker (service binding QUOTES)
const QUOTES_ORIGIN = 'https://bbb-quotes.internal';

async function fromQuotes(request, rest, env) {
  const url = new URL(request.url);
  const target = new URL('/q/' + rest, QUOTES_ORIGIN); target.search = url.search;
  const r = await env.QUOTES.fetch(new Request(target.toString(), { headers: { 'user-agent': request.headers.get('user-agent') || '' }, redirect: 'manual' }));
  if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
    const loc = new URL(r.headers.get('location'), target);
    if (loc.origin === QUOTES_ORIGIN) return Response.redirect(url.origin + loc.pathname.replace(/^\/q\//, '/quote/') + loc.search, r.status);
  }
  return new Response(r.body, r);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' && url.hostname.startsWith('bio.')) return env.ASSETS.fetch(new Request(new URL('/bio/', url), request));
    const m = url.pathname.match(/^\/(?:quote|q)\/(.+)$/);
    if (m) return fromQuotes(request, m[1], env);
    return env.ASSETS.fetch(request);
  },
};
