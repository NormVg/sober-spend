-- Signing keys move to RS256: OpenID Connect requires it, and ChatGPT reads the published key
-- set before sign-in and gives up when it holds anything else. Remove the other keys outright
-- (keeping them published for a grace period would still show them to ChatGPT). Better Auth
-- mints an RS256 key on the next request for the key set. Access tokens signed with a removed
-- key stop verifying; AI apps renew them with their refresh token, which isn't a JWT.
DELETE FROM "jwks" WHERE "alg" <> 'RS256';
