import { auth } from '../../lib/auth';

/** OAuth endpoints AI apps call directly; their errors must be OAuth JSON (RFC 6749 §5.2). */
const OAUTH_ENDPOINTS = /^\/api\/auth\/oauth2\/(token|register|introspect|revoke)$/;

/**
 * Better Auth: Google sign-in, sessions, and the OAuth provider behind the AI connector.
 * https://better-auth.com/docs
 *
 * A server failure on an OAuth endpoint comes back from Better Auth as a bare 500. AI apps
 * parse every error body as JSON, so they'd show "Unexpected EOF" instead of a reason:
 * give them the standard `server_error` and keep the cause in the log.
 */
export default defineEventHandler(async (event) => {
  const res = await auth.handler(toWebRequest(event));
  if (res.status < 500 || !OAUTH_ENDPOINTS.test(event.path.split('?')[0] ?? '')) return res;
  const body = await res.text();
  if (body.trim().startsWith('{')) return new Response(body, res);
  console.error('[oauth] %s failed with %d', event.path, res.status);
  return Response.json(
    {
      error: 'server_error',
      error_description: 'Sober Spend could not finish signing in. Try again.',
    },
    { status: 500, headers: { 'cache-control': 'no-store' } },
  );
});
