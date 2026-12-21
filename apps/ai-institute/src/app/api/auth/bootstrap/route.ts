import { NextRequest, NextResponse } from "next/server";
import {
  findUserByEmail,
  createUser,
  hashPassword,
  deleteAllSessionsForUser,
  stripSensitive,
} from "@/lib/api-auth";
import { verifyBootstrapCredentials } from "@/lib/bootstrap-auth";
import { getAsyncDb } from "@/lib/db";
import { getUserRepository } from "@/lib/repositories";
import { checkRateLimit, RateLimits } from "@/lib/rate-limit";
import { createLogger, extractCorrelationId } from "@/lib/logger";
import { recordAuditEvent } from "@/lib/audit-repository";

/**
 * POST /api/auth/bootstrap
 *
 * Creates the first admin (founder) account if no admin exists.
 *
 * Security model — fail-closed:
 * - The caller must present exactly the operator-configured ADMIN_EMAIL /
 *   ADMIN_PASSWORD environment values, compared in constant time
 *   (lib/bootstrap-auth.ts). Wrong credentials, and any attempt while
 *   either variable is unset or malformed, get the same generic 403.
 *   The endpoint is never open merely because no admin exists yet:
 *   that window is precisely when an unauthenticated caller must not be
 *   able to claim the first admin account.
 * - Attempts are rate-limited per client IP before any credential check.
 * - If an admin (or trustee/staff) already exists, even correct
 *   credentials get the same generic 403 — the endpoint is dead once the
 *   first admin exists, and probing it reveals neither that fact nor
 *   whether the environment is configured.
 * - On success the account is created under the configured ADMIN_EMAIL
 *   (never a caller-chosen spelling), or, if that email was already
 *   registered before bootstrap (registration can run first), that
 *   account is promoted to admin and its password set to ADMIN_PASSWORD
 *   so the operator can sign in with it. scripts/bootstrap-admin.mjs
 *   applies the same rule offline.
 *
 * Environment variables:
 * - ADMIN_EMAIL: email for the admin user (required)
 * - ADMIN_PASSWORD: password (required, min 8 chars)
 * - ADMIN_NAME: display name (optional, defaults to "Founder")
 *
 * This endpoint is designed to be called ONCE during initial deployment.
 */
export async function POST(request: NextRequest) {
  const correlationId = extractCorrelationId(request);
  const log = createLogger("auth:bootstrap", correlationId);
  const forbidden = () =>
    NextResponse.json(
      { error: "Bootstrap not allowed." },
      { status: 403, headers: { "X-Correlation-Id": correlationId } },
    );

  try {
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = checkRateLimit(`bootstrap:${ip}`, RateLimits.bootstrap);
    if (rateLimit.limited) {
      log.warn("Bootstrap rate limit exceeded", { ip });
      return NextResponse.json(
        { error: "Too many bootstrap attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.ceil((rateLimit.resetAt - Date.now()) / 1000),
            ),
            "X-Correlation-Id": correlationId,
          },
        },
      );
    }

    let body: { email?: unknown; password?: unknown; name?: unknown } = {};
    try {
      const parsed: unknown = await request.json();
      if (parsed && typeof parsed === "object") {
        body = parsed as typeof body;
      }
    } catch {
      // Malformed JSON is just another failed credential presentation.
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const permitted = await verifyBootstrapCredentials(
      { email: body.email, password: body.password },
      { adminEmail, adminPassword },
    );

    if (!permitted || !adminEmail || !adminPassword) {
      log.warn("Bootstrap denied — credential check failed", { ip });
      await recordAuditEvent({
        action: "admin_bootstrap",
        resource: "user",
        result: "failure",
        metadata: { reason: "credential_check_failed" },
      });
      return forbidden();
    }

    // Credentials match the operator configuration. Only now does the
    // existing-admin state matter, and it still answers with the same
    // generic 403.
    const db = getAsyncDb();
    const existingAdmin = await db.get<{ id: string } | null>(
      "SELECT id FROM users WHERE role IN ('admin', 'trustee', 'staff') LIMIT 1",
    );

    if (existingAdmin) {
      log.warn("Bootstrap denied — admin already exists", { ip });
      await recordAuditEvent({
        action: "admin_bootstrap",
        resource: "user",
        result: "failure",
        metadata: { reason: "admin_already_exists" },
      });
      return forbidden();
    }

    const passwordHash = await hashPassword(adminPassword);

    // This email may already exist: registration can run before bootstrap,
    // and the first admin must still be obtainable. Promote that account
    // instead of rejecting it, and set the configured password so the
    // operator can sign in with the credentials they just presented.
    // Lookup tries the configured spelling first, then the supplied one,
    // because email matching above is case-insensitive while the users
    // table lookup is exact.
    const suppliedEmail =
      typeof body.email === "string" ? body.email.trim() : adminEmail;
    const existing =
      (await findUserByEmail(adminEmail)) ??
      (suppliedEmail !== adminEmail
        ? await findUserByEmail(suppliedEmail)
        : null);
    if (existing) {
      const users = getUserRepository();
      await users.updateRole(existing.id, "admin");
      const promoted = await users.updatePassword(existing.id, passwordHash);
      await deleteAllSessionsForUser(existing.id);

      await recordAuditEvent({
        actorId: existing.id,
        actorEmail: existing.email,
        action: "admin_bootstrap",
        resource: "user",
        resourceId: existing.id,
        result: "success",
      });

      log.info("Existing account promoted to admin", { userId: existing.id });

      return NextResponse.json(
        {
          success: true,
          promoted: true,
          user: stripSensitive(promoted ?? { ...existing, role: "admin" }),
          message: "Existing account promoted to admin.",
        },
        { status: 200, headers: { "X-Correlation-Id": correlationId } },
      );
    }

    const name =
      process.env.ADMIN_NAME?.trim() ||
      (typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : "Founder");
    const user = await createUser({
      email: adminEmail,
      name,
      passwordHash,
      role: "admin",
      provider: "email",
    });

    await recordAuditEvent({
      actorId: user.id,
      actorEmail: user.email,
      action: "admin_bootstrap",
      resource: "user",
      result: "success",
    });

    return NextResponse.json(
      {
        success: true,
        user: stripSensitive(user),
        message: "Admin user created. Please save the password securely.",
      },
      { status: 201, headers: { "X-Correlation-Id": correlationId } },
    );
  } catch (err) {
    log.error(
      "Bootstrap failed",
      err instanceof Error ? err : new Error(String(err)),
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: { "X-Correlation-Id": correlationId } },
    );
  }
}
