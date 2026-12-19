import { describe, expect, it } from "vitest";
import { resolveCreateAdminConfig } from "../create-admin-config";

const FULL = {
  TURSO_DATABASE_URL: "libsql://example.invalid",
  TURSO_AUTH_TOKEN: "dummy-token",
  ADMIN_EMAIL: "founder@example.invalid",
  ADMIN_PASSWORD: "dummy-password-for-test",
};

describe("resolveCreateAdminConfig", () => {
  it("fails closed when credentials are missing, naming variables only", () => {
    const result = resolveCreateAdminConfig({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.missing).toEqual([
        "TURSO_DATABASE_URL",
        "TURSO_AUTH_TOKEN",
        "ADMIN_EMAIL",
        "ADMIN_PASSWORD",
      ]);
    }
  });

  it("fails closed when only the admin password is missing", () => {
    const { ADMIN_PASSWORD: _omit, ...rest } = FULL;
    const result = resolveCreateAdminConfig(rest);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.missing).toEqual(["ADMIN_PASSWORD"]);
  });

  it("treats blank values as missing", () => {
    const result = resolveCreateAdminConfig({ ...FULL, ADMIN_EMAIL: "  " });
    expect(result.ok).toBe(false);
  });

  it("accepts a fully configured environment (legitimate provisioning)", () => {
    const result = resolveCreateAdminConfig({ ...FULL, ADMIN_NAME: "Founder" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.email).toBe(FULL.ADMIN_EMAIL);
      expect(result.config.name).toBe("Founder");
    }
  });
});
