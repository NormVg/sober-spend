import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import { db } from '../db/client';
import * as schema from '../db/schema';
import { shareCode } from './codes';

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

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
  plugins: [expo()],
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
