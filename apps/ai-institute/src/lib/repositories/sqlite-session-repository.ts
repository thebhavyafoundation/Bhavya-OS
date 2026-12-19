import { getAsyncDb } from "../db";
import {
  hashSessionToken,
  SESSION_TOKEN_HASH_PREFIX,
} from "../session-token";
import type { SessionRepository } from "./types";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function generateToken(): string {
  const array = new Uint8Array(48);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Sessions are stored as SHA-256 digests of the cookie token, never as
 * the token itself (see lib/session-token.ts). Rows written before that
 * change hold plaintext tokens; findByToken dual-reads them and upgrades
 * each to the hashed form on first use, so the migration invalidates no
 * live session. Rollback to the previous code would simply not find
 * hashed rows — affected users sign in again; un-upgraded legacy rows
 * keep working. No schema change either way.
 */
export class SqliteSessionRepository implements SessionRepository {
  async create(userId: string): Promise<{ token: string; expiresAt: string }> {
    const db = getAsyncDb();
    const token = generateToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

    await db.run(
      `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`,
      await hashSessionToken(token),
      userId,
      expiresAt,
    );

    return { token, expiresAt };
  }

  async findByToken(
    token: string,
  ): Promise<{ userId: string; expiresAt: string } | null> {
    const db = getAsyncDb();
    const hashed = await hashSessionToken(token);
    let row = await db.get<{ user_id: string; expires_at: string }>(
      "SELECT * FROM sessions WHERE token = ?",
      hashed,
    );
    let legacyPlaintext = false;

    // Legacy dual-read only for plaintext-shaped tokens. A presented
    // `sha256:` value is a stored digest, never a cookie token; matching
    // it directly would let a leaked row be replayed as a session.
    if (!row && !token.startsWith(SESSION_TOKEN_HASH_PREFIX)) {
      row = await db.get<{ user_id: string; expires_at: string }>(
        "SELECT * FROM sessions WHERE token = ?",
        token,
      );
      legacyPlaintext = row != null;
    }

    if (!row) return null;

    if (new Date(row.expires_at) < new Date()) {
      await this.delete(token);
      return null;
    }

    if (legacyPlaintext) {
      // Opportunistic upgrade. Best-effort: a failed rewrite must not
      // reject an otherwise valid session; the next request retries.
      try {
        await db.run(
          "UPDATE sessions SET token = ? WHERE token = ?",
          hashed,
          token,
        );
      } catch {
        // Session remains valid in legacy form until a later upgrade.
      }
    }

    return { userId: row.user_id, expiresAt: row.expires_at };
  }

  async delete(token: string): Promise<void> {
    const db = getAsyncDb();
    // Remove both forms so logout also kills a not-yet-upgraded row.
    await db.run(
      "DELETE FROM sessions WHERE token = ? OR token = ?",
      await hashSessionToken(token),
      token,
    );
  }

  async deleteAllForUser(userId: string): Promise<void> {
    const db = getAsyncDb();
    await db.run("DELETE FROM sessions WHERE user_id = ?", userId);
  }
}
