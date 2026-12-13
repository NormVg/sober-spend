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

/** The AI connector's address: tokens AI apps get are bound to it (and only work there). */
export const MCP_RESOURCE = `${(process.env.BETTER_AUTH_URL ?? 'http://localhost:3100').replace(/\/$/, '')}/mcp`;
/** What an AI app may ask for. Read covers balances and history; write adds, settles, deletes. */
export const LEDGER_SCOPES = ['ledger:read', 'ledger:write'] as const;

/**
 * Sign-in is Google only. The app opens Google in the system browser (expo-web-browser);
 * Better Auth handles the callback at /api/auth/callback/google and hands the session back
 * to the app through its deep link (soberspend://).
 */
export const auth = betterAuth({
  appName: 'Sober Spend',
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            prompt: 'select_account',
          },
        }
      : {},
  // Signs the access tokens AI apps get. Its own /token route and header stay off: session
  // JWTs would share the signing key with access tokens (Better Auth's MCP guidance).
  disabledPaths: ['/token'],
  plugins: [
    expo(),
    jwt({ disableSettingJwtHeader: true }),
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
      clientRegistrationDefaultScopes: ['openid', 'profile', 'offline_access', ...LEDGER_SCOPES],
      // A stolen refresh token can't be replayed inside a grace window.
      refreshTokenReuseInterval: 0,
      // Only a person signing in can grant access: no client-credentials tokens with nobody behind them.
      grantTypes: ['authorization_code', 'refresh_token'],
    }),
    // Current MCP clients identify themselves by a metadata document at an https URL.
    cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
  ],
  trustedOrigins: ['soberspend://'],
  session: {
    expiresIn: 60 * 60 * 24 * 60, // 60 days: a phone app shouldn't ask you to sign in often
    updateAge: 60 * 60 * 24, // refreshed at most once a day
  },
  user: {
    additionalFields: {
      /** Public friend code (U-…), encoded in the user's QR. Assigned by the server. */
      code: { type: 'string', required: false, input: false, unique: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({ data: { ...user, code: shareCode('U') } }),
      },
    },
  },
  rateLimit: { enabled: true, window: 60, max: 100 },
});

export const googleEnabled = !!(googleClientId && googleClientSecret);
