import { requireMcpAuth } from '@better-auth/mcp';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createInsufficientScopeError } from 'better-auth/oauth2';

import { auth, MCP_RESOURCE } from '../lib/auth';
import { ledgerServer, WRITE_TOOLS } from '../lib/mcp-tools';

/**
 * The AI connector: Sober Spend over the Model Context Protocol. AI apps (Claude, ChatGPT,
 * Cursor…) sign you in through our OAuth pages, then call this with a token bound to /mcp.
 * Stateless: every request builds the tools for the person behind its token. Serves the
 * 2026-07-28 protocol and, statelessly, the 2025 one older clients still speak.
 */
const handler = createMcpHandler(
  ({ authInfo }) => {
    const me = authInfo?.extra?.userId;
    if (typeof me !== 'string') throw new Error('MCP request without a verified user');
    return ledgerServer(me);
  },
  // No change streams: on Vercel a held-open `subscriptions/listen` ran until the 300s limit.
  // Every answer is one complete reply, so each request ends when it's answered.
  { maxSubscriptions: 0 },
);

type Claims = { sub?: unknown; scope?: unknown; azp?: unknown; client_id?: unknown; exp?: unknown };

/** The tools a JSON-RPC body asks to call (a body may be a batch). */
async function calledTools(request: Request): Promise<string[]> {
  if (request.method !== 'POST') return [];
  const body: unknown = await request
    .clone()
    .json()
    .catch(() => null);
  const messages = Array.isArray(body) ? body : [body];
  return messages.flatMap((m) => {
    const msg = m as { method?: unknown; params?: { name?: unknown } } | null;
    return msg?.method === 'tools/call' && typeof msg.params?.name === 'string'
      ? [msg.params.name]
      : [];
  });
}

const protectedHandler = requireMcpAuth(
  auth,
  async (request, claims: Claims) => {
    const scopes = typeof claims.scope === 'string' ? claims.scope.split(' ') : [];
    // Writing needs ledger:write; a read-only grant is asked to step up, not refused outright.
    if (
      !scopes.includes('ledger:write') &&
      (await calledTools(request)).some((t) => WRITE_TOOLS.has(t))
    )
      throw createInsufficientScopeError(['ledger:write']);
    if (!scopes.includes('ledger:read') && !scopes.includes('ledger:write'))
      throw createInsufficientScopeError(['ledger:read']);
    return handler.fetch(request, {
      authInfo: {
        token: request.headers.get('authorization')?.replace(/^\S+\s+/, '') ?? '',
        clientId: String(claims.azp ?? claims.client_id ?? ''),
        scopes,
        expiresAt: typeof claims.exp === 'number' ? claims.exp : undefined,
        resource: new URL(MCP_RESOURCE),
        extra: { userId: claims.sub },
      },
    });
  },
  { resource: MCP_RESOURCE, challengeScopes: ['ledger:read', 'ledger:write'] },
);

/** What a refused call looked like, for the log: never the token, only its shape and the reason. */
async function logRefusal(request: Request, res: Response) {
  const body: unknown = await request
    .clone()
    .json()
    .catch(() => null);
  const first = (Array.isArray(body) ? body[0] : body) as { method?: unknown } | null;
  console.warn(
    '[mcp] %d %s %s · auth=%s dpop=%s · ua=%s · %s',
    res.status,
    request.url,
    typeof first?.method === 'string' ? first.method : request.method,
    request.headers.get('authorization')?.split(' ')[0] ?? 'none',
    request.headers.has('dpop') ? 'yes' : 'no',
    request.headers.get('user-agent')?.slice(0, 80) ?? '-',
    res.headers.get('www-authenticate') ?? '',
  );
}

export default defineEventHandler(async (event) => {
  const request = toWebRequest(event);
  const res = await protectedHandler(request.clone());
  if (res.status === 401 || res.status === 403) await logRefusal(request, res);
  return res;
});
