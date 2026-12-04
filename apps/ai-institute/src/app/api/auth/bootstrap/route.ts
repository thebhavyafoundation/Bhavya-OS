import { NextRequest, NextResponse } from "next/server";
import {
  findUserByEmail,
  createUser,
  hashPassword,
  requireAuth,
  stripSensitive,
} from "@/lib/api-auth";
import { getAsyncDb } from "@/lib/db";
import { checkRateLimit, RateLimits } from "@/lib/rate-limit";
import { createLogger, extractCorrelationId } from "@/lib/logger";
import { recordAuditEvent } from "@/lib/audit-repository";

/**
 * POST /api/auth/bootstrap
 *
 * Creates the first admin (founder) account if no admin exists.
 *
 * Security model:
 * - If NO users exist: creates the first user as admin (bootstrap mode).
 *   This is the only time the endpoint is open without authentication.
 * - If users exist but NO admin exists: requires an existing admin session
 *   cookie to create another admin.
 * - If users exist AND an admin already exists: returns 403 (no-op).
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

    // Check if ANY user exists
    const anyUser = await db.get<{ id: string } | null>(
      "SELECT id FROM users LIMIT 1",
    );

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

    // If users exist but no admin, require admin authentication
    if (anyUser) {
      const user = await requireAuth(request);
      if (!user) {
        return NextResponse.json(
          { error: "Authentication required to create admin user" },
          {
            status: 401,
            headers: { "X-Correlation-Id": correlationId },
          },
        );
      }

      if (!["admin", "trustee", "staff"].includes(user.role)) {
        return NextResponse.json(
          { error: "Admin privileges required" },
          {
            status: 403,
            headers: { "X-Correlation-Id": correlationId },
          },
        );
      }
    }

    // Check if this specific email already exists
    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        {
          status: 409,
          headers: { "X-Correlation-Id": correlationId },
        },
      );
    }

    const passwordHash = await hashPassword(password);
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
