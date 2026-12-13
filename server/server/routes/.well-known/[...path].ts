import { auth } from '../../lib/auth';

/**
 * OAuth discovery at the site root, where AI apps look for it: the protected-resource document
 * for /mcp (RFC 9728) and the authorization server's metadata (RFC 8414, OpenID). Better Auth
 * answers these from its request hook; anything else here is a 404.
 *
 * The protected-resource document also carries `resource_name`, so an AI app shows the
 * connector as "Sober Spend" rather than a name it makes up from the domain.
 */
export default defineEventHandler(async (event) => {
  const res = await auth.handler(toWebRequest(event));
  if (!event.path.startsWith('/.well-known/oauth-protected-resource') || !res.ok) return res;
  const metadata = (await res.json()) as Record<string, unknown>;
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  return new Response(JSON.stringify({ ...metadata, resource_name: 'Sober Spend' }), {
    status: res.status,
    headers,
  });
});
