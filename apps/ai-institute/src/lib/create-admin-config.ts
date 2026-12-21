/**
 * Configuration for the create-admin-user provisioning script.
 *
 * Fail-closed: every credential must come from the environment. There are
 * deliberately no fallback values — a hardcoded admin credential in source
 * is a published credential. Error messages name the missing variables
 * only, never their values.
 */

export interface CreateAdminConfig {
  dbUrl: string;
  authToken: string;
  email: string;
  name: string;
  password: string;
}

export type CreateAdminConfigResult =
  | { ok: true; config: CreateAdminConfig }
  | { ok: false; missing: string[] };

const REQUIRED = [
  "TURSO_DATABASE_URL",
  "TURSO_AUTH_TOKEN",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
] as const;

export function resolveCreateAdminConfig(
  env: Record<string, string | undefined>,
): CreateAdminConfigResult {
  const missing = REQUIRED.filter((key) => !env[key]?.trim());
  if (missing.length > 0) {
    return { ok: false, missing: [...missing] };
  }
  return {
    ok: true,
    config: {
      dbUrl: env.TURSO_DATABASE_URL!.trim(),
      authToken: env.TURSO_AUTH_TOKEN!.trim(),
      email: env.ADMIN_EMAIL!.trim(),
      name: env.ADMIN_NAME?.trim() || "Admin",
      password: env.ADMIN_PASSWORD!,
    },
  };
}
