import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import { createAuthClient } from 'better-auth/vue';

/**
 * The site's own auth client, used only by the /authorize pages that AI apps send you to.
 * Its OAuth plugin carries the app's signed request through sign-in and consent.
 */
export const authClient = createAuthClient({ plugins: [oauthProviderClient()] });
