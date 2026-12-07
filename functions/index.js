// The home page address. On bio.bibbidibobbidibonni.co.uk it shows the link-in-bio page instead.
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.hostname.startsWith('bio.')) return env.ASSETS.fetch(new Request(new URL('/bio/', url), request));
  return next();
}
