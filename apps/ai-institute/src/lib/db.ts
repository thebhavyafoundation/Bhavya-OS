/**
 * AI Institute — Database Initialization
 *
 * Handles both local (better-sqlite3 via @bhavya/database) and
 * production (Turso/libSQL) databases.
 *
 * IMPORTANT: This file imports from @bhavya/database/async-adapter
 * (not the barrel @bhavya/database) to avoid loading better-sqlite3
 * on Cloudflare Workers where native C++ addons are not supported.
 */

import {
  initAsyncAdapter,
  type AsyncDatabase,
} from "@bhavya/database/async-adapter";
import { ensureMigrations } from "@bhavya/database/production-migrate";
import { isProduction } from "./sqlite";

let initialized = false;
let _asyncDb: AsyncDatabase | null = null;

// Cache for dynamically imported local-mode functions
let _getAdaptedDatabase:
  typeof import("@bhavya/database/registry").getAdaptedDatabase | null = null;

/**
 * Baseline schema SQL — applied to Turso on first init.
 *
 * This is the minimal auth/session core needed before the first request can
 * be served. It is deliberately *not* a copy of the migration set: the
 * comment that used to claim it was "kept in sync with 001 through 006" was
 * false — it never contained `student_profiles`, and it contained nothing of
 * the mission-control, IOC, github-os or social-os domains. That mismatch is
 * how production drifted. Completeness is now guaranteed by
 * `ensureMigrations()` in `initDatabase()`, which applies the real
 * migrations from packages/database/migrations (with a persisted revision
 * stamp so a verified database skips the work on cold starts).
 *
 * Exported so the production bootstrap sequence (baseline, then the static
 * manifest) can be reproduced exactly in tests.
 */
export const BASELINE_SCHEMA = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  avatar TEXT,
  role TEXT NOT NULL DEFAULT 'student',
  provider TEXT NOT NULL DEFAULT 'email',
  interests TEXT NOT NULL DEFAULT '[]',
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Audit events table (append-only)
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_email TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  resource TEXT NOT NULL DEFAULT '',
  resource_id TEXT NOT NULL DEFAULT '',
  result TEXT NOT NULL DEFAULT 'success',
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_events_actor ON audit_events(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_action ON audit_events(action);
CREATE INDEX IF NOT EXISTS idx_audit_events_created ON audit_events(created_at);

-- _migrations table (tracks applied migrations)
CREATE TABLE IF NOT EXISTS _migrations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  checksum TEXT NOT NULL,
  applied_at TEXT DEFAULT (datetime('now'))
);

-- Curriculum module progress
CREATE TABLE IF NOT EXISTS module_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  module_id TEXT NOT NULL,
  lessons_completed TEXT NOT NULL DEFAULT '[]',
  quiz_score INTEGER,
  completed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, module_id)
);
CREATE INDEX IF NOT EXISTS idx_module_progress_user ON module_progress(user_id);
`;

/**
 * Load local-mode dependencies (better-sqlite3).
 * Cached after first call — only imported in non-production.
 */
async function loadLocalDeps() {
  if (!_getAdaptedDatabase) {
    const registry = await import("@bhavya/database/registry");
    _getAdaptedDatabase = registry.getAdaptedDatabase;
  }
}

/**
 * Initialize database. Safe to call multiple times (idempotent).
 * - Local: opens via @bhavya/database (resolves path by name)
 * - Production: initializes remote Turso connection, applies schema
 */
export async function initDatabase(): Promise<void> {
  if (initialized) return;

  if (isProduction()) {
    // Production: use Turso. Dynamically import to avoid loading better-sqlite3.
    _asyncDb = await initAsyncAdapter("ai-institute", () => {
      throw new Error("getLocalDb should not be called in production");
    });

    // Baseline schema plus the full migration set, guarded by a persisted
    // manifest revision (see ensureMigrations). Workers has no filesystem, so
    // `migrate()` cannot discover migrations here — production previously ran
    // only BASELINE_SCHEMA and silently drifted: `student_profiles`, every
    // `mc_*` mission-control table, and all IOC / github-os / social-os
    // tables never existed on Turso, which caused the 500s on /api/student and
    // /os/mission/api/jobs. The static manifest carries those migrations into
    // the bundle instead.
    //
    // Cold-start cost matters on Workers' CPU budget: once a database has been
    // verified against this exact manifest revision, ensureMigrations costs a
    // single small SELECT instead of the baseline exec plus fourteen checksum
    // digests. Any migration change invalidates the stamp and re-runs the full
    // verification (including the edited-migration guard).
    await ensureMigrations(_asyncDb, BASELINE_SCHEMA);
  } else {
    // Local: dynamically import better-sqlite3-dependent functions
    await loadLocalDeps();

    _asyncDb = await initAsyncAdapter("ai-institute", () => {
      return _getAdaptedDatabase!("ai-institute");
    });

    // Apply the exact same migration set, in the same order, as production.
    //
    // This used to be `migrate("ai-institute")`, which discovered only one
    // domain's files from disk against a database all four domains share.
    // A fresh local database therefore never received the github-os, ioc or
    // social-os tables and silently diverged from Turso. The static manifest
    // carries all of them, and `github-os/001` runs before `ai-institute/007`
    // so `repositories` keeps the schema the application actually queries.
    await ensureMigrations(_asyncDb, BASELINE_SCHEMA);
  }

  initialized = true;
}

/**
 * Get the async database adapter.
 * Works in both local and production modes.
 * Use this for all new code — it's compatible with Vercel serverless.
 */
export function getAsyncDb(): AsyncDatabase {
  if (!_asyncDb) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return _asyncDb;
}

/**
 * Synchronous database access (for legacy code in request handlers after init).
 * Returns a better-sqlite3 connection via @bhavya/database.
 * Only valid for local mode — remote mode requires async access.
 *
 * @deprecated Use getAsyncDb() for new code. This method will not work
 * in Vercel serverless environments.
 */
export function getDb() {
  if (!_getAdaptedDatabase) {
    throw new Error("Local database not loaded. Call initDatabase() first.");
  }
  return _getAdaptedDatabase("ai-institute");
}
