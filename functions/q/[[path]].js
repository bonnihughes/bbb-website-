// /q/<id>/... (short form of /quote/<id>/...)
import { fromQuotes } from '../../cf-lib/quotes.js';
export const onRequest = ({ request, params }) => fromQuotes(request, [].concat(params.path || []).join('/') + (new URL(request.url).pathname.endsWith('/') ? '/' : ''));
