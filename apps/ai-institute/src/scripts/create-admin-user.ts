/**
 * AI Institute — Create Admin User Script
 *
 * Usage: npx tsx src/scripts/create-admin-user.ts
 *
 * Requires environment variables (no fallbacks — fails closed if unset):
 * - TURSO_DATABASE_URL, TURSO_AUTH_TOKEN
 * - ADMIN_EMAIL, ADMIN_PASSWORD (ADMIN_NAME optional)
 *
 * Creates/promotes that admin user in the configured Turso database.
 * Credentials are never printed. If a previous hardcoded fallback was
 * ever used against a real database, rotate that password.
 */

import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

import { createClient } from "@libsql/client";
import { hashPassword } from "../lib/password";
import { resolveCreateAdminConfig } from "../lib/create-admin-config";

function generateId(): string {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

async function main() {
  const resolved = resolveCreateAdminConfig(process.env);
  if (!resolved.ok) {
    console.error(
      `Error: missing required environment variables: ${resolved.missing.join(", ")}`,
    );
    console.error("Set them in .env.local or the shell; there are no defaults.");
    process.exit(1);
  }
  const { dbUrl, authToken, email, name, password } = resolved.config;
  const role = "admin";

  console.log(`Creating admin user: ${name} (${email}) with role: ${role}`);

  const client = createClient({
    url: dbUrl,
    authToken: authToken,
  });

  try {
    // Check if user already exists
    const existing = await client.execute({
      sql: "SELECT id, email, name, role FROM users WHERE email = ?",
      args: [email],
    });

    if (existing.rows.length > 0) {
      console.log(
        `User already exists: ${existing.rows[0].email} (role: ${existing.rows[0].role})`,
      );

      // Update role to admin if not already
      if (existing.rows[0].role !== "admin") {
        await client.execute({
          sql: "UPDATE users SET role = ?, updated_at = ? WHERE email = ?",
          args: [role, new Date().toISOString(), email],
        });
        console.log(`Updated role to: ${role}`);
      }
      return;
    }

    // Hash password (PBKDF2-HMAC-SHA256, same format as the auth layer)
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const id = generateId();

    // Insert admin user
    await client.execute({
      sql: `INSERT INTO users (id, email, name, role, provider, interests, onboarding_complete, password_hash, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'email', '[]', 1, ?, ?, ?)`,
      args: [id, email, name, role, passwordHash, now, now],
    });

    console.log(`✓ Created admin user: ${name} (${email})`);
    console.log(`  ID: ${id}`);
    console.log(`  Role: ${role}`);
    console.log(`  Email: ${email} (password as configured, not printed)`);
  } catch (error) {
    console.error("Failed to create admin user:", error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

main().catch((e) => {
  console.error("Script failed:", e);
  process.exit(1);
});
