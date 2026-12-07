// Client quote pages live on the quotes site. Until that site moves to Cloudflare, fetch them from Netlify.
export const QUOTES_ORIGIN = 'https://bbb-quotes.netlify.app';
export async function fromQuotes(request, path) {
  const url = new URL(request.url);
  const target = new URL('/q/' + path.replace(/^\/+/, ''), QUOTES_ORIGIN);
  target.search = url.search;
  const r = await fetch(target.toString(), { headers: { 'user-agent': request.headers.get('user-agent') || '' }, redirect: 'manual' });
  // keep the visitor on bibbidibobbidibonni.co.uk if the quotes site redirects
  if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
    const loc = new URL(r.headers.get('location'), target);
    if (loc.origin === QUOTES_ORIGIN) return Response.redirect(url.origin + loc.pathname.replace(/^\/q\//, '/quote/') + loc.search, r.status);
  }
  return new Response(r.body, r);
}
