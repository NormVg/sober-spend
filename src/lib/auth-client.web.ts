import { createAuthClient } from 'better-auth/react';

import { API_URL } from './config';

/**
 * Better Auth in the browser. The web app is served by the Sober Spend server itself, so the
 * session is an ordinary first-party, HTTP-only cookie: nothing for the app to store.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: { credentials: 'include' },
});
