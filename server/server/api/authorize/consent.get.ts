import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';

import { auth } from '../../lib/auth';
import { apiError } from '../../lib/errors';

/** What each scope lets an app do, in the words the consent page shows. */
const SCOPE_WORDS: Record<string, string> = {
  'ledger:read': 'See your balances, expenses, friends and groups',
  'ledger:write': 'Add expenses, record settle-ups, and delete expenses you added',
  profile: 'See your name',
  email: 'See your email address',
  offline_access: 'Stay connected until you disconnect it',
};

const hostOf = (uri: string | null) => {
  if (!uri) return null;
  try {
    const url = new URL(uri);
    // A native app's private scheme (com.example.app:/callback) has no host: show it whole.
    return url.host || uri;
  } catch {
    return uri;
  }
};
const httpsOnly = (uri: unknown) =>
  typeof uri === 'string' && uri.startsWith('https:') ? uri : null;

/**
 * GET /api/authorize/consent?<signed query> — who is asking and for what, for the consent page.
 * The query is the one Better Auth signed when it sent you here; anything changed fails. The
 * app's name and links are what it says about itself, so the page labels them that way.
 */
export default defineEventHandler(async (event) => {
  const params = new URL(toWebRequest(event).url).searchParams;
  const signed = new Set(['sig', 'ba_param', ...params.getAll('ba_param')]);
  const query = new URLSearchParams([...params].filter(([key]) => signed.has(key)));
  const { secret } = await auth.$context;
  if (!(await verifyOAuthQueryParams(query.toString(), secret)))
    throw apiError(
      'invalid',
      'This request expired or was changed. Go back to the app and try again.',
    );

  const session = await auth.api.getSession({ headers: event.headers });
  if (!session) throw apiError('unauthorized', 'Sign in to continue.');

  const clientId = query.get('client_id') ?? '';
  const client = await auth.api
    .getOAuthClientPublic({ query: { client_id: clientId }, headers: event.headers })
    .catch(() => null);
  if (!client) throw apiError('not_found', 'That app isn’t registered here any more.');

  const scopes = (query.get('scope') ?? '').split(' ').filter(Boolean);
  return {
    you: { name: session.user.name, email: session.user.email },
    app: {
      name: client.client_name?.trim() || null,
      site: httpsOnly(client.client_uri),
      // Where the answer goes: the one thing the app can't fake.
      redirectHost: hostOf(query.get('redirect_uri')),
      // CIMD apps are identified by an https URL: its host says who runs it.
      idHost: clientId.startsWith('https://') ? hostOf(clientId) : null,
      policy: httpsOnly(client.policy_uri),
      terms: httpsOnly(client.tos_uri),
    },
    can: scopes.filter((s) => SCOPE_WORDS[s]).map((s) => ({ scope: s, words: SCOPE_WORDS[s] })),
    scopes,
  };
});
