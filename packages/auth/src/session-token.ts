/**
 * Session tokens at rest.
 *
 * The cookie carries a 384-bit random token; the database stores only
 * `sha256:<hex digest>` of it. A leaked sessions table therefore yields
 * no usable session — the digest cannot be presented as a cookie,
 * because lookup hashes whatever is presented before comparing.
 * A fast hash is correct here (unlike passwords): the token itself is
 * high-entropy random, so there is nothing to brute-force.
 *
 * This is a deliberate copy of the canonical implementation in
 * apps/ai-institute/src/lib/session-token.ts (merged in #96), so the
 * satellite apps that validate sessions through @bhavya/auth read the
 * same stored form the canonical app writes. The two copies must never
 * drift: both test suites assert the same known SHA-256 vector.
 * Consolidating into one shared package is the cleaner end state, but
 * deferred — it would add a canonical→satellite-package dependency edge.
 *
 * Legacy rows written before #96 hold the plaintext token. db.ts
 * dual-reads them and upgrades each row to the hashed form on first
 * use, so no live session is invalidated by the migration and no
 * schema change is needed (same TEXT primary key).
 */

export const SESSION_TOKEN_HASH_PREFIX = "sha256:";

export async function hashSessionToken(token: string): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
  );
  let hex = "";
  for (let i = 0; i < digest.length; i += 1) {
    hex += digest[i].toString(16).padStart(2, "0");
  }
  return `${SESSION_TOKEN_HASH_PREFIX}${hex}`;
}
