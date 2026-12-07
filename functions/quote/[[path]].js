// /quote/<id>/... shows the client's quote page from the quotes site (same as Netlify's 200 rewrite).
import { fromQuotes } from '../../cf-lib/quotes.js';
export const onRequest = ({ request, params }) => fromQuotes(request, [].concat(params.path || []).join('/') + (new URL(request.url).pathname.endsWith('/') ? '/' : ''));
