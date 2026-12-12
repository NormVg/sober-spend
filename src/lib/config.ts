/**
 * Where the Sober Spend server lives. Set per build: `.env.local` for development,
 * `eas.json` → build profile → `env` for EAS builds. Baked in at build time.
 */
const url = process.env.EXPO_PUBLIC_API_URL;
if (!url) throw new Error('EXPO_PUBLIC_API_URL is not set. See README → "Running the app".');

export const API_URL = url.replace(/\/+$/, '');
