-- Signing keys move to RS256: OpenID Connect requires it and ChatGPT rejects anything else.
-- Retire every other key now rather than delete it: Better Auth mints an RS256 key on the next
-- sign-in and keeps publishing the retired one for its grace period (30 days), so tokens AI
-- apps already hold keep verifying until they refresh.
UPDATE "jwks" SET "expires_at" = now() WHERE "alg" <> 'RS256' AND ("expires_at" IS NULL OR "expires_at" > now());
