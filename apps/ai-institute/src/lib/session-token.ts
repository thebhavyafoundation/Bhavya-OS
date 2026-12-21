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
 * Legacy rows written before this change hold the plaintext token. The
 * session repository dual-reads them and upgrades each row to the
 * hashed form on first use, so no live session is invalidated by the
 * migration and no schema change is needed (same TEXT primary key).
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
