import { fileURLToPath } from 'node:url';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  // The app's pure domain logic (types, splits, balances) — one source of truth for both sides.
  alias: { '#domain': fileURLToPath(new URL('../src/domain', import.meta.url)) },
  nitro: {
    alias: { '#domain': fileURLToPath(new URL('../src/domain', import.meta.url)) },
  },
});
