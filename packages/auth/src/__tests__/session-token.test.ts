import { describe, it, expect } from "vitest";
import {
  hashSessionToken,
  SESSION_TOKEN_HASH_PREFIX,
} from "../session-token";

// Mirrors apps/ai-institute/src/lib/__tests__/session-token.test.ts.
// The known-vector assertion is intentionally identical in both
// packages: @bhavya/auth's copy of session-token.ts must produce
// byte-identical stored values to the canonical writer (#96), and
// this shared vector is what stops the copies drifting.
describe("session-token hashing at rest", () => {
  it("stores a prefixed SHA-256 digest, never the token itself", async () => {
    const token = "a".repeat(96);
    const stored = await hashSessionToken(token);
    expect(stored.startsWith(SESSION_TOKEN_HASH_PREFIX)).toBe(true);
    expect(stored).not.toContain(token);
    expect(stored.slice(SESSION_TOKEN_HASH_PREFIX.length)).toMatch(
      /^[0-9a-f]{64}$/,
    );
  });

  it("matches the known SHA-256 vector (shared with ai-institute)", async () => {
    // SHA-256("abc"), the standard test vector.
    await expect(hashSessionToken("abc")).resolves.toBe(
      "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("is deterministic per token and distinct across tokens", async () => {
    const a1 = await hashSessionToken("token-a");
    const a2 = await hashSessionToken("token-a");
    const b = await hashSessionToken("token-b");
    expect(a1).toBe(a2);
    expect(a1).not.toBe(b);
    // Presenting the stored digest as a cookie must not reproduce it:
    // lookup hashes the presented value, so a leaked row is unusable.
    await expect(hashSessionToken(a1)).resolves.not.toBe(a1);
  });
});
