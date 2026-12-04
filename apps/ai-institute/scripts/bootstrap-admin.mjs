#!/usr/bin/env node
/**
 * @bhavya/auth-bootstrap
 *
 * Build-time bootstrap script for creating the initial admin (founder) account.
 *
 * This script is designed to be run ONCE during initial deployment or when no
 * admin user exists yet. It reads the admin credentials from environment
 * variables and creates the first admin user if none exists.
 *
 * SAFETY:
 * - Requires ADMIN_EMAIL and ADMIN_PASSWORD environment variables. If either is
 *   missing, the script exits without making any changes.
 * - If an admin user already exists, the script exits without making changes.
 * - Only creates a single admin user; subsequent runs are no-ops.
 *
 * Usage:
 *   ADMIN_EMAIL=founder@bhavya-foundation.org ADMIN_PASSWORD=<secure> \
 *     node apps/ai-institute/scripts/bootstrap-admin.mjs
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { getReadWriteDatabase } from "../../../packages/database/src/registry";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_NAME = process.env.ADMIN_NAME || "Founder";

const DB_PATH = process.env.DATABASE_PATH || "packages/database/data/bhavya.db";

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    "ERROR: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.",
  );
  console.error(
    "Example: ADMIN_EMAIL=founder@bhavya-foundation.org ADMIN_PASSWORD=<secure> node apps/ai-institute/scripts/bootstrap-admin.mjs",
  );
  process.exit(1);
}

if (ADMIN_PASSWORD.length < 8) {
  console.error(
    "ERROR: ADMIN_PASSWORD must be at least 8 characters long.",
  );
  process.exit(1);
}

async function main() {
  const db = getReadWriteDatabase("ai-institute");

  try {
    // Check if any admin user already exists
    const existingAdmin = db
      .prepare(
        "SELECT id FROM users WHERE role IN ('admin', 'trustee', 'staff') LIMIT 1",
      )
      .get();

    if (existingAdmin) {
      console.log(
        "INFO: An admin user already exists. No action taken.",
      );
      process.exit(0);
    }

    // Check if any user exists at all
    const anyUser = db.prepare("SELECT id FROM users LIMIT 1").get();

    if (!anyUser) {
      // First user ever - create as admin
      console.log(
        "INFO: No users exist. Creating first user as admin.",
      );
      const crypto = await import("node:crypto");
      const passwordHash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(ADMIN_PASSWORD),
      );
      const hashHex = Array.from(new Uint8Array(passwordHash))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      db.prepare(
        `INSERT INTO users (id, email, name, password_hash, role, provider, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      ).run(
        crypto.randomUUID(),
        ADMIN_EMAIL,
        ADMIN_NAME,
        hashHex,
        "admin",
        "email",
      );

      console.log(
        "SUCCESS: Admin user created.",
      );
      console.log("  Email: %s", ADMIN_EMAIL);
      console.log("  Role: admin");
      process.exit(0);
    }

    // Users exist but no admin - create admin
    console.log(
      "INFO: Users exist but no admin found. Creating admin user.",
    );
    const crypto = await import("node:crypto");
    const passwordHash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(ADMIN_PASSWORD),
    );
    const hashHex = Array.from(new Uint8Array(passwordHash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, provider, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
    ).run(
      crypto.randomUUID(),
      ADMIN_EMAIL,
      ADMIN_NAME,
      hashHex,
      "admin",
      "email",
    );

    console.log(
      "SUCCESS: Admin user created.",
    );
    console.log("  Email: %s", ADMIN_EMAIL);
    console.log("  Role: admin");
    process.exit(0);
  } catch (err) {
    console.error("ERROR: Failed to create admin user:", err);
    process.exit(1);
  } finally {
    db.close();
  }
}

main();

