import { missingEnv, VERSION } from '../lib/env';

/**
 * Says at startup, in one line, which settings are missing and what that breaks. It doesn't
 * stop the server: the landing and legal pages work without them, and the build prerenders
 * those pages with no secrets at all.
 */
export default defineNitroPlugin(() => {
  if (import.meta.prerender) return;
  const missing = missingEnv();
  if (missing.length)
    console.error('[env] %s is missing: %s. See .env.example.', VERSION, missing.join('; '));
});
