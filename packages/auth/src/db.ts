/**
 * @bhavya/auth — Database Adapter
 *
 * Connects to the canonical Bhavya Foundation database for session validation.
 * Local: better-sqlite3 via @bhavya/database (file-based)
 * Production: @libsql/client (Turso/libSQL) — kept separate due to async API
 *
 * The canonical database path is resolved via:
 *   1. AUTH_DATABASE_URL env var (production Turso)
 *   2. @bhavya/database registry (ai-institute → bhavya.db)
 *
 * Sessions are stored as SHA-256 digests of the cookie token, never as
 * the token itself (see session-token.ts; canonical writer is
 * apps/ai-institute, #96). Rows written before that change hold
 * plaintext tokens; findSession dual-reads them and upgrades each to
 * the hashed form on first use, so the migration invalidates no live
 * session — existing sessions are accepted, no forced logout, and the
 * legacy tail drains within the 7-day session TTL. No schema change.
 *
 * Rollback: reverting to the previous plaintext-only lookup would make
 * hashed rows invisible to satellite apps (401s — the status quo ante
 * this change); no data needs undoing, rows are never rewritten back
 * to plaintext, and un-upgraded legacy rows keep working. Canonical
 * ai-institute auth is unaffected either way, so fix forward rather
 * than reverting #96.
 *
 * TODO(after ≥7 days live): remove the legacy plaintext branch; every
 * pre-#96 row will have expired or been upgraded by then.
 */

import { getAdaptedDatabase } from "@bhavya/database";
import {
  hashSessionToken,
  SESSION_TOKEN_HASH_PREFIX,
} from "./session-token";

// ─── Types ───────────────────────────────────────────────────────────────────

/**
 * A validated session. The stored token/digest is deliberately not
 * exposed: callers need the user and expiry, and returning the stored
 * value would leak a credential-shaped string into satellite code.
 */
export interface SessionRow {
  user_id: string;
  expires_at: string;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
}

// ─── SQL (shared by both adapters so they cannot drift) ─────────────────────

const SELECT_SESSION_SQL =
  "SELECT user_id, expires_at FROM sessions WHERE token = ?";
const DELETE_SESSION_BOTH_SQL =
  "DELETE FROM sessions WHERE token = ? OR token = ?";
const UPGRADE_SESSION_SQL = "UPDATE sessions SET token = ? WHERE token = ?";
const SELECT_USER_SQL = "SELECT id, email, name, role FROM users WHERE id = ?";

// ─── Session store abstraction ───────────────────────────────────────────────

/**
 * Minimal store the dual-read logic runs against. Both adapters
 * implement it over their transport; keeping the logic in one place
 * guarantees local and remote behave identically.
 *
 * @internal Exported for tests; not part of the package's public API
 * (index.ts does not re-export it).
 */
export interface SessionStore {
  /** Look up a session by its exact stored value (digest or legacy plaintext). */
  getSession(storedValue: string): Promise<SessionRow | undefined>;
  /** Delete both the hashed and plaintext forms of a presented token. */
  deleteSessionBoth(hashed: string, presented: string): Promise<void>;
  /** Rewrite a legacy plaintext row to its hashed form, in place. */
  upgradeSession(plaintext: string, hashed: string): Promise<void>;
}

/**
 * Dual-read session lookup, mirroring the canonical repository in
 * apps/ai-institute (sqlite-session-repository.ts):
 *
 * 1. Hash the presented token and look up the digest.
 * 2. On a miss, fall back to a legacy plaintext lookup — but only for
 *    plaintext-shaped tokens. A presented `sha256:` value is a stored
 *    digest, never a cookie token (real tokens are 96 hex chars);
 *    matching it directly would let a leaked row be replayed as a
 *    session. This is the digest-replay guard.
 * 3. Expired rows are deleted in both forms and rejected.
 * 4. A legacy hit is upgraded in place, best-effort: a failed rewrite
 *    must not reject an otherwise valid session; the next request
 *    retries. The WHERE clause makes concurrent upgrades (e.g. the
 *    canonical app upgrading the same row) idempotent.
 *
 * @internal Exported for tests; not part of the package's public API.
 */
export async function findSessionWithStore(
  store: SessionStore,
  token: string,
): Promise<SessionRow | null> {
  const hashed = await hashSessionToken(token);
  let row = await store.getSession(hashed);
  let legacyPlaintext = false;

  if (!row && !token.startsWith(SESSION_TOKEN_HASH_PREFIX)) {
    row = await store.getSession(token);
    legacyPlaintext = row != null;
  }

  if (!row) return null;

  if (new Date(row.expires_at) < new Date()) {
    // Clean up the expired session in both forms, so a not-yet-upgraded
    // duplicate of the same session cannot outlive its expiry.
    await store.deleteSessionBoth(hashed, token);
    return null;
  }

  if (legacyPlaintext) {
    try {
      await store.upgradeSession(token, hashed);
    } catch {
      // Session remains valid in legacy form until a later upgrade.
    }
  }

  return row;
}

// ─── Local Adapter (better-sqlite3 via @bhavya/database) ────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _localDb: any = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getLocalDb(): any {
  if (_localDb) return _localDb;

  // Always use the canonical adapter (WAL, FK enforcement, busy_timeout
  // are configured by the registry — no duplicate pragma setup needed).
  _localDb = getAdaptedDatabase("ai-institute");
  return _localDb;
}

function localSessionStore(): SessionStore {
  const db = getLocalDb();
  return {
    async getSession(storedValue) {
      return db.prepare(SELECT_SESSION_SQL).get(storedValue) as
        | SessionRow
        | undefined;
    },
    async deleteSessionBoth(hashed, presented) {
      db.prepare(DELETE_SESSION_BOTH_SQL).run(hashed, presented);
    },
    async upgradeSession(plaintext, hashed) {
      db.prepare(UPGRADE_SESSION_SQL).run(hashed, plaintext);
    },
  };
}

// ─── Production Adapter (Turso) ──────────────────────────────────────────────

type RemoteDb = {
  execute: (params: {
    sql: string;
    args: unknown[];
  }) => Promise<{ rows: unknown[] }>;
};

let _remoteDb: RemoteDb | null = null;

async function getRemoteDb(): Promise<RemoteDb> {
  if (_remoteDb) return _remoteDb;

  const url = process.env.AUTH_DATABASE_URL || process.env.TURSO_DATABASE_URL;
  const authToken =
    process.env.AUTH_DATABASE_TOKEN || process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    throw new Error(
      "No database URL configured. Set AUTH_DATABASE_URL or TURSO_DATABASE_URL.",
    );
  }

  // Dynamic import — only loaded when remote URL is set.
  // /http avoids the native libsql addon, which cannot load on Workers.
  const { createClient } = await import("@libsql/client/http");
  _remoteDb = createClient({ url, authToken }) as unknown as RemoteDb;
  return _remoteDb;
}

async function remoteSessionStore(): Promise<SessionStore> {
  const db = await getRemoteDb();
  return {
    async getSession(storedValue) {
      const result = await db.execute({
        sql: SELECT_SESSION_SQL,
        args: [storedValue],
      });
      // libSQL returns rows as arrays of objects
      const rows = result.rows as unknown as Record<string, unknown>[];
      if (!rows || rows.length === 0) return undefined;
      const row = rows[0];
      return {
        user_id: String(row.user_id),
        expires_at: String(row.expires_at),
      };
    },
    async deleteSessionBoth(hashed, presented) {
      await db.execute({
        sql: DELETE_SESSION_BOTH_SQL,
        args: [hashed, presented],
      });
    },
    async upgradeSession(plaintext, hashed) {
      await db.execute({
        sql: UPGRADE_SESSION_SQL,
        args: [hashed, plaintext],
      });
    },
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

function isProduction(): boolean {
  return !!(process.env.AUTH_DATABASE_URL || process.env.TURSO_DATABASE_URL);
}

/**
 * Find a session by cookie token. Returns null if not found or expired.
 * Accepts both hashed rows (written by ai-institute since #96) and
 * legacy plaintext rows (upgraded in place on first use).
 * Handles both local SQLite and remote Turso.
 */
export async function findSession(token: string): Promise<SessionRow | null> {
  const store = isProduction()
    ? await remoteSessionStore()
    : localSessionStore();
  return findSessionWithStore(store, token);
}

/**
 * Find a user by ID. Returns null if not found.
 */
export async function findUser(userId: string): Promise<UserRow | null> {
  if (isProduction()) {
    return findUserRemote(userId);
  }
  return findUserLocal(userId);
}

// ─── User lookups ────────────────────────────────────────────────────────────

function findUserLocal(userId: string): UserRow | null {
  const db = getLocalDb();
  const row = db.prepare(SELECT_USER_SQL).get(userId) as UserRow | undefined;

  return row ?? null;
}

async function findUserRemote(userId: string): Promise<UserRow | null> {
  const db = await getRemoteDb();
  const result = await db.execute({
    sql: SELECT_USER_SQL,
    args: [userId],
  });

  const rows = result.rows as unknown as Record<string, unknown>[];
  if (!rows || rows.length === 0) return null;

  const row = rows[0];
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
  };
}
