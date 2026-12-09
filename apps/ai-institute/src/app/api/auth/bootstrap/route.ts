import { NextRequest, NextResponse } from "next/server";
import {
  findUserByEmail,
  createUser,
  hashPassword,
  deleteAllSessionsForUser,
  stripSensitive,
} from "@/lib/api-auth";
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
 * Security model:
 * - If an admin (or trustee/staff) already exists: returns 403. This is the
 *   only terminal state — the endpoint is dead once the first admin exists.
 * - Otherwise the database is in its bootstrap window, so the endpoint is open
 *   without authentication. It creates the first admin, or, if that email was
 *   already registered before bootstrap (registration can run first), promotes
 *   that account to admin and sets the supplied password so the operator can
 *   sign in with it.
 *
 * The window must not require an admin session: no admin exists yet, so
 * requiring one would deadlock and make a first admin impossible whenever any
 * user pre-exists. scripts/bootstrap-admin.mjs applies the same rule.
 *
 * Environment variables:
 * - ADMIN_EMAIL: email for the admin user (required)
 * - ADMIN_PASSWORD: password (required, min 8 chars)
 * - ADMIN_NAME: display name (optional, defaults to "Founder")
 *
 * This endpoint is designed to be called ONCE during initial deployment.
 * Subsequent calls are no-ops unless no admin exists.
 */
export async function POST(request: NextRequest) {
  const correlationId = extractCorrelationId(request);
  const log = createLogger("auth:bootstrap", correlationId);

  try {
    // Check if any admin already exists
    const db = getAsyncDb();
    const existingAdmin = await db.get<{ id: string } | null>(
      "SELECT id FROM users WHERE role IN ('admin', 'trustee', 'staff') LIMIT 1",
    );

    if (existingAdmin) {
      return NextResponse.json(
        { error: "Admin user already exists. Bootstrap not allowed." },
        { status: 403, headers: { "X-Correlation-Id": correlationId } },
      );
    }

    const body = await request.json();
    const { email, password, name } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        {
          status: 400,
          headers: { "X-Correlation-Id": correlationId },
        },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        {
          status: 400,
          headers: { "X-Correlation-Id": correlationId },
        },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        {
          status: 400,
          headers: { "X-Correlation-Id": correlationId },
        },
      );
    }

    const passwordHash = await hashPassword(password);

    // This email may already exist: registration can run before bootstrap, and
    // the first admin must still be obtainable. Promote that account instead
    // of rejecting it, and set the supplied password so the operator can sign
    // in with the credentials they just presented.
    const existing = await findUserByEmail(email);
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

    const user = await createUser({
      email,
      name: name || "Founder",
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
