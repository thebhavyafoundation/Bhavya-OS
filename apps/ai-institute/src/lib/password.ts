/**
 * Password hashing — PBKDF2-HMAC-SHA256 via WebCrypto.
 *
 * Why not bcrypt: this application runs on Cloudflare Workers, where the free
 * plan allows 10 ms of CPU per request. bcryptjs is pure JavaScript and costs
 * roughly 400–700 ms of CPU per comparison, which caused intermittent
 * `exceededCpu` (Error 1102) responses on the login path. PBKDF2 through
 * `crypto.subtle` runs in native code, which is dramatically cheaper.
 *
 * Stored format:
 *
 *   pbkdf2$sha256$<iterations>$<salt-base64>$<derived-key-base64>
 *
 * The iteration count travels with the hash, so it can be raised later without
 * invalidating existing passwords; verification re-derives with the stored
 * count and reports `needsRehash` when it is below the current target.
 *
 * Legacy hashes are still accepted and upgraded on the next successful login:
 * - bcrypt (`$2a$`, `$2b$`, `$2y$`) from the previous implementation;
 * - bare 64-character hexadecimal SHA-256 digests, which the original
 *   founder guide claimed were used, in case any such account exists.
 */

const PBKDF2_PREFIX = "pbkdf2";
const PBKDF2_DIGEST = "sha256";

/**
 * 100,000 iterations of PBKDF2-HMAC-SHA256, stored per hash so this constant
 * can be raised later without invalidating existing passwords.
 *
 * Measured decision 2026-12-23 (docs/security/2026-12-19-auth-hardening-design.md
 * §5.1): on the Cloudflare Free plan preview worker, 100k succeeds
 * consistently while 130k/210k/600k terminate (CPU limit). Raising this now
 * would risk login termination and founder lockout, so 100k is retained as a
 * dated accepted risk against the OWASP 600k recommendation until the plan
 * or platform CPU budget changes. Do not raise without re-measuring preview.
 */
export const PBKDF2_ITERATIONS = 100_000;

const SALT_BYTES = 16;
const DERIVED_BITS = 256;
const MAX_ACCEPTED_ITERATIONS = 1_000_000;
const MIN_SALT_BYTES = 8;

export interface PasswordVerification {
  valid: boolean;
  /**
   * True when the stored hash uses a weaker scheme or a lower iteration count
   * than the current target. The caller should re-hash the plaintext and
   * persist it after a successful verification.
   */
  needsRehash: boolean;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveBits(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt as unknown as BufferSource,
      iterations,
    },
    key,
    DERIVED_BITS,
  );
  return new Uint8Array(bits);
}

/**
 * Constant-time comparison. Uses the Workers `timingSafeEqual` extension when
 * present (Cloudflare provides it on `crypto.subtle`) and a constant-time loop
 * otherwise. Lengths are fixed for derived keys, so the length check leaks
 * nothing useful.
 */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (x: BufferSource, y: BufferSource) => boolean;
  };
  if (typeof subtle.timingSafeEqual === "function") {
    return subtle.timingSafeEqual(
      a as unknown as BufferSource,
      b as unknown as BufferSource,
    );
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await deriveBits(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_DIGEST}$${PBKDF2_ITERATIONS}$${bytesToBase64(
    salt,
  )}$${bytesToBase64(derived)}`;
}

async function verifyPbkdf2(
  password: string,
  stored: string,
): Promise<PasswordVerification> {
  const parts = stored.split("$");
  if (
    parts.length !== 5 ||
    parts[0] !== PBKDF2_PREFIX ||
    parts[1] !== PBKDF2_DIGEST
  ) {
    return { valid: false, needsRehash: false };
  }

  const iterations = Number(parts[2]);
  if (
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > MAX_ACCEPTED_ITERATIONS
  ) {
    return { valid: false, needsRehash: false };
  }

  let salt: Uint8Array;
  let expected: Uint8Array;
  try {
    salt = base64ToBytes(parts[3]);
    expected = base64ToBytes(parts[4]);
  } catch {
    return { valid: false, needsRehash: false };
  }

  if (salt.length < MIN_SALT_BYTES || expected.length !== DERIVED_BITS / 8) {
    return { valid: false, needsRehash: false };
  }

  const derived = await deriveBits(password, salt, iterations);
  const valid = constantTimeEqual(derived, expected);
  return { valid, needsRehash: valid && iterations < PBKDF2_ITERATIONS };
}

async function verifyBcrypt(
  password: string,
  stored: string,
): Promise<PasswordVerification> {
  const { default: bcrypt } = await import("bcryptjs");
  const valid = await bcrypt.compare(password, stored);
  return { valid, needsRehash: valid };
}

async function verifyLegacySha256(
  password: string,
  stored: string,
): Promise<PasswordVerification> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password)),
  );
  let hex = "";
  for (let i = 0; i < digest.length; i += 1) {
    hex += digest[i].toString(16).padStart(2, "0");
  }
  const valid = constantTimeEqual(
    new TextEncoder().encode(hex),
    new TextEncoder().encode(stored.toLowerCase()),
  );
  return { valid, needsRehash: valid };
}

/**
 * Verify a password against a stored hash. Never throws for malformed input;
 * an unrecognised hash is simply invalid.
 */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<PasswordVerification> {
  if (stored.startsWith(`${PBKDF2_PREFIX}$`)) {
    return verifyPbkdf2(password, stored);
  }
  if (/^\$2[aby]\$/.test(stored)) {
    return verifyBcrypt(password, stored);
  }
  if (/^[0-9a-f]{64}$/i.test(stored)) {
    return verifyLegacySha256(password, stored);
  }
  return { valid: false, needsRehash: false };
}
