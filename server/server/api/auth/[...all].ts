import { auth } from '../../lib/auth';

/** Every step of an AI app's sign-in. */
const OAUTH_FLOW = /^\/api\/auth\/oauth2\//;
/** OAuth endpoints AI apps call directly; their errors must be OAuth JSON (RFC 6749 §5.2). */
const OAUTH_ENDPOINTS = /^\/api\/auth\/oauth2\/(token|register|introspect|revoke)$/;

/** One line per step of an AI app's sign-in, so a stalled connection shows where it stopped. */
async function logOAuthStep(path: string, request: Request, res: Response) {
  const url = new URL(request.url);
  const client = url.searchParams.get('client_id') ?? '';
  // Where the redirect goes, without the code or state.
  const location = res.headers.get('location');
  const to = location ? location.replace(/[?#].*$/, '') : '';
  const error = location ? (new URL(location, url).searchParams.get('error') ?? '') : '';
  const body =
    res.status >= 400 ? (await res.clone().text()).slice(0, 300).replace(/\s+/g, ' ') : '';
  console.info(
    '[oauth] %s %s → %d %s%s%s · ua=%s',
    request.method,
    path,
    res.status,
    client ? `client=${client} ` : '',
    to ? `to=${to} ` : '',
    error ? `error=${error} ` : body,
    request.headers.get('user-agent')?.slice(0, 80) ?? '-',
  );
}

/**
 * Better Auth: Google sign-in, sessions, and the OAuth provider behind the AI connector.
 * https://better-auth.com/docs
 *
 * A server failure on an OAuth endpoint comes back from Better Auth as a bare 500. AI apps
 * parse every error body as JSON, so they'd show "Unexpected EOF" instead of a reason:
 * give them the standard `server_error` and keep the cause in the log.
 */
export default defineEventHandler(async (event) => {
  const request = toWebRequest(event);
  const path = event.path.split('?')[0] ?? '';
  const res = await auth.handler(request.clone());
  if (OAUTH_FLOW.test(path)) await logOAuthStep(path, request, res);
  if (res.status < 500 || !OAUTH_ENDPOINTS.test(path)) return res;
  const body = await res.text();
  if (body.trim().startsWith('{')) return new Response(body, res);
  console.error('[oauth] %s failed with %d', path, res.status);
  return Response.json(
    {
      error: 'server_error',
      error_description: 'Sober Spend could not finish signing in. Try again.',
    },
    { status: 500, headers: { 'cache-control': 'no-store' } },
  );
});
