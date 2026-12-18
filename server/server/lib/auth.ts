import { cimd } from '@better-auth/cimd';
import { fetchClientMetadataResource } from '@better-auth/cimd/node';
import { expo } from '@better-auth/expo';
import { mcp } from '@better-auth/mcp';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { jwt } from 'better-auth/plugins';

import { db } from '../db/client';
import * as schema from '../db/schema';
import { shareCode } from './codes';

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

/**
 * Secrets, newest first, for rotation without breaking anything encrypted by an older one
 * (signing keys, tokens). BETTER_AUTH_SECRETS="2:new,1:old" when rotating; otherwise
 * BETTER_AUTH_SECRET alone is used. Each environment has its own secret and its own database:
 * a database shared by two secrets can't open the other's signing key.
 */
const rotatingSecrets = process.env.BETTER_AUTH_SECRETS?.split(',')
  .map((entry) => entry.trim().match(/^(\d+):(.+)$/))
  .filter((m): m is RegExpMatchArray => m !== null)
  .map((m) => ({ version: Number(m[1]), value: m[2]! }));

/** The AI connector's address: tokens AI apps get are bound to it (and only work there). */
export const MCP_RESOURCE = `${(process.env.BETTER_AUTH_URL ?? 'http://localhost:3100').replace(/\/$/, '')}/mcp`;

/**
 * Where a signed-in person may be sent back to.
 * - `soberspend://` — the app itself, in a development build or from the stores.
 * - `exp://…` — Expo Go, which runs the app from a packager on the local network. Its callback
 *   URL carries that address, so only private ranges are trusted: a public host would let a
 *   crafted sign-in link hand the session cookie to somewhere else. 172.16/12 is listed in full
 *   because its range is not a single prefix.
 */
const CALLBACK_ORIGINS = [
  'soberspend://',
  'exp://localhost:*',
  'exp://127.0.0.1:*',
  'exp://192.168.*:*',
  'exp://10.*:*',
  ...Array.from({ length: 16 }, (_, i) => `exp://172.${16 + i}.*:*`),
];
/** What an AI app may ask for. Read covers balances and history; write adds, settles, deletes. */
export const LEDGER_SCOPES = ['ledger:read', 'ledger:write'] as const;

/**
 * Sign-in is Google only. The app opens Google in the system browser (expo-web-browser);
 * Better Auth handles the callback at /api/auth/callback/google and hands the session back
 * to the app through its deep link (soberspend://).
 */
export const auth = betterAuth({
  appName: 'Sober Spend',
  ...(rotatingSecrets?.length ? { secrets: rotatingSecrets } : {}),
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            prompt: 'select_account',
            // Each sign-in brings the current Google photo; the name stays the one chosen in the
            // app (the user update hook below drops it).
            overrideUserInfoOnSignIn: true,
          },
        }
      : {},
  // Signs the access tokens AI apps get. Its own /token route and header stay off: session
  // JWTs would share the signing key with access tokens (Better Auth's MCP guidance).
  disabledPaths: ['/token'],
  plugins: [
    expo(),
    jwt({
      disableSettingJwtHeader: true,
      jwks: {
        // RS256: OpenID Connect requires it (Discovery §3), and ChatGPT refuses a provider
        // whose ID tokens are signed with anything else.
        keyPairConfig: { alg: 'RS256', modulusLength: 2048 },
        // A fresh signing key every 90 days; the old one still verifies for the 30 days after.
        rotationInterval: 60 * 60 * 24 * 90,
        gracePeriod: 60 * 60 * 24 * 30,
      },
    }),
    // Sober Spend as an OAuth provider for AI apps (MCP clients): they send you to our sign-in
    // and consent pages, then call /mcp with a token bound to it.
    mcp({
      resource: MCP_RESOURCE,
      loginPage: '/authorize/sign-in',
      consentPage: '/authorize/consent',
      scopes: ['openid', 'profile', 'email', 'offline_access', ...LEDGER_SCOPES],
      // Apps that still register themselves (RFC 7591) instead of using a metadata document.
      // Anyone can register, under any name, so consent shows where the answer goes, not the name.
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: 'infer',
      // Clients that don't name their scopes (ChatGPT's metadata document doesn't) get every scope
      // we advertise: ChatGPT asks for openid, profile and email by default, and refuses to connect
      // if any is turned down.
      clientRegistrationDefaultScopes: [
        'openid',
        'profile',
        'email',
        'offline_access',
        ...LEDGER_SCOPES,
      ],
      // A stolen refresh token can't be replayed inside a grace window.
      refreshTokenReuseInterval: 0,
      // Only a person signing in can grant access: no client-credentials tokens with nobody behind them.
      grantTypes: ['authorization_code', 'refresh_token'],
    }),
    // Current MCP clients identify themselves by a metadata document at an https URL.
    cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
  ],
  trustedOrigins: CALLBACK_ORIGINS,
  session: {
    expiresIn: 60 * 60 * 24 * 60, // 60 days: a phone app shouldn't ask you to sign in often
    updateAge: 60 * 60 * 24, // refreshed at most once a day
  },
  user: {
    additionalFields: {
      /** Public friend code (U-…), encoded in the user's QR. Assigned by the server. */
      code: { type: 'string', required: false, input: false, unique: true },
      /** UPI ID friends pay you at. Optional; set in the app (PATCH /api/me), never at sign-in. */
      upiId: { type: 'string', required: false, input: false },
      /** Monthly budget in minor units. Optional; set in the app (PATCH /api/me), only for you. */
      monthlyBudgetMinor: { type: 'number', required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({ data: { ...user, code: shareCode('U') } }),
      },
      // Better Auth only updates a user when Google sign-in refreshes the profile. Keep the photo
      // and email current from Google, never the name: that's edited in the app (PATCH /api/me).
      update: {
        before: async (data) => {
          const { name: _fromGoogle, ...rest } = data;
          return { data: rest };
        },
      },
    },
  },
  // In Postgres, not memory: serverless instances come and go and would each count alone.
  rateLimit: { enabled: true, window: 60, max: 100, storage: 'database' },
});

export const googleEnabled = !!(googleClientId && googleClientSecret);
