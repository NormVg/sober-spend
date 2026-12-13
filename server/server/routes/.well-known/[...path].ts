import { auth } from '../../lib/auth';

/**
 * OAuth discovery at the site root, where AI apps look for it: the protected-resource document
 * for /mcp (RFC 9728) and the authorization server's metadata (RFC 8414, OpenID). Better Auth
 * answers these from its request hook; anything else here is a 404.
 */
export default defineEventHandler((event) => auth.handler(toWebRequest(event)));
