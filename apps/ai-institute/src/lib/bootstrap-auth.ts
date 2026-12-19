/**
 * Bootstrap credential check — fail-closed.
 *
 * POST /api/auth/bootstrap creates/promotes the first admin. It may only
 * proceed when the caller presents exactly the operator-configured
 * ADMIN_EMAIL / ADMIN_PASSWORD environment values. If either variable is
 * unset, empty, or malformed, every attempt is denied: an unconfigured
 * deployment must never be claimable by the first unauthenticated caller
 * who finds the endpoint while no admin exists yet.
 *
 * Comparison is constant-time: both sides are reduced to fixed-length
 * SHA-256 digests first (so length and prefix leak nothing), both fields
 * are always compared (no short-circuit revealing which field was wrong),
 * and the digest work happens even when the environment is unconfigured.
 *
 * Email matching is trim + case-insensitive (the route creates/promotes
 * the account under the configured ADMIN_EMAIL, never the supplied
 * spelling). Password matching is exact — no trimming, no case folding.
 */

import { constantTimeEqual } from "./password";

export interface BootstrapCredentials {
  email: unknown;
  password: unknown;
}

export interface BootstrapEnvironment {
  adminEmail: string | undefined;
  adminPassword: string | undefined;
}

const MIN_ADMIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

/**
 * True only when the environment is fully configured AND the supplied
 * credentials match it. Never throws for malformed input.
 */
export async function verifyBootstrapCredentials(
  supplied: BootstrapCredentials,
  env: BootstrapEnvironment,
): Promise<boolean> {
  const configuredEmail = normalizeEmail(env.adminEmail);
  const configuredPassword =
    typeof env.adminPassword === "string" ? env.adminPassword : "";
  const suppliedEmail = normalizeEmail(supplied.email);
  const suppliedPassword =
    typeof supplied.password === "string" ? supplied.password : "";

  const [
    suppliedEmailDigest,
    configuredEmailDigest,
    suppliedPasswordDigest,
    configuredPasswordDigest,
  ] = await Promise.all([
    digest(suppliedEmail),
    digest(configuredEmail),
    digest(suppliedPassword),
    digest(configuredPassword),
  ]);

  // Both comparisons always run, whichever field is wrong.
  const emailMatches = constantTimeEqual(
    suppliedEmailDigest,
    configuredEmailDigest,
  );
  const passwordMatches = constantTimeEqual(
    suppliedPasswordDigest,
    configuredPasswordDigest,
  );

  const configured =
    EMAIL_PATTERN.test(configuredEmail) &&
    configuredPassword.length >= MIN_ADMIN_PASSWORD_LENGTH;

  return configured && emailMatches && passwordMatches;
}
