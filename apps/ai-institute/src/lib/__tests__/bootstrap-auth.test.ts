/**
 * Bootstrap credential regression tests.
 *
 * The bootstrap endpoint creates/promotes the first admin, so its
 * credential gate must fail closed: permitted only on an exact match
 * with the operator-configured ADMIN_EMAIL / ADMIN_PASSWORD, denied for
 * wrong credentials and for every unconfigured-environment shape. The
 * route maps every denial here to the same generic 403.
 */

import { describe, it, expect } from "vitest";
import { verifyBootstrapCredentials } from "../bootstrap-auth";

const ENV = {
  adminEmail: "founder@example.org",
  adminPassword: "correct-horse-battery",
};

describe("bootstrap credentials — permitted", () => {
  it("accepts the exact configured email and password", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "correct-horse-battery" },
        ENV,
      ),
    ).resolves.toBe(true);
  });

  it("accepts email case and surrounding whitespace differences", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "  Founder@Example.ORG ", password: "correct-horse-battery" },
        ENV,
      ),
    ).resolves.toBe(true);
  });
});

describe("bootstrap credentials — denied", () => {
  it("rejects a wrong password", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "correct-horse-batter" },
        ENV,
      ),
    ).resolves.toBe(false);
  });

  it("rejects a password differing only in case or whitespace", async () => {
    for (const password of [
      "Correct-horse-battery",
      " correct-horse-battery",
      "correct-horse-battery ",
    ]) {
      await expect(
        verifyBootstrapCredentials(
          { email: "founder@example.org", password },
          ENV,
        ),
      ).resolves.toBe(false);
    }
  });

  it("rejects a wrong email even with the right password", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "attacker@example.org", password: "correct-horse-battery" },
        ENV,
      ),
    ).resolves.toBe(false);
  });

  it("rejects missing and non-string credentials", async () => {
    for (const supplied of [
      { email: undefined, password: undefined },
      { email: null, password: null },
      { email: 42, password: ["correct-horse-battery"] },
      { email: "", password: "" },
      { email: "founder@example.org", password: undefined },
    ]) {
      await expect(verifyBootstrapCredentials(supplied, ENV)).resolves.toBe(
        false,
      );
    }
  });
});

describe("bootstrap credentials — unconfigured environment fails closed", () => {
  it("rejects everything when ADMIN_EMAIL / ADMIN_PASSWORD are unset", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "correct-horse-battery" },
        { adminEmail: undefined, adminPassword: undefined },
      ),
    ).resolves.toBe(false);
  });

  it("rejects empty-string configuration even if the caller sends empties", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "", password: "" },
        { adminEmail: "", adminPassword: "" },
      ),
    ).resolves.toBe(false);
  });

  it("rejects a half-configured environment", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "correct-horse-battery" },
        { adminEmail: "founder@example.org", adminPassword: undefined },
      ),
    ).resolves.toBe(false);
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "correct-horse-battery" },
        { adminEmail: undefined, adminPassword: "correct-horse-battery" },
      ),
    ).resolves.toBe(false);
  });

  it("rejects a too-short configured password even on exact match", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "founder@example.org", password: "short" },
        { adminEmail: "founder@example.org", adminPassword: "short" },
      ),
    ).resolves.toBe(false);
  });

  it("rejects a malformed configured email even on exact match", async () => {
    await expect(
      verifyBootstrapCredentials(
        { email: "not-an-email", password: "correct-horse-battery" },
        { adminEmail: "not-an-email", adminPassword: "correct-horse-battery" },
      ),
    ).resolves.toBe(false);
  });
});
