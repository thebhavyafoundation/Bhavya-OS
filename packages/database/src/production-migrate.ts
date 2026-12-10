/**
 * @bhavya/database — Static Migration Runner
 *
 * Applies `MIGRATION_MANIFEST` through an already-open connection instead of
 * discovering migrations from disk. This is the production counterpart to
 * `migrate()`: Cloudflare Workers has no filesystem, so `migrate()`'s
 * `readdirSync` + dynamic `import()` can never run there, and Turso was left
 * with only the hand-copied `BASELINE_SCHEMA`.
 *
 * Design notes:
 *
 * - **Structural target, not `AsyncDatabase`.** The runner only needs
 *   `exec` / `all` / `get` / `run`, so it works against the Turso adapter in
 *   production and against better-sqlite3 in tests without importing either
 *   (importing `registry` would pull a native addon into the Workers bundle).
 * - **One round trip per migration.** On Workers, every outgoing HTTP request
 *   to Turso counts against the per-invocation subrequest limit (50 by
 *   default). Running one statement at a time burned a subrequest per
 *   statement — 400+ statements across the set — and production died with
 *   "Too many subrequests by single Worker invocation" partway through
 *   `github-os/001`, which took login and register down with it. The whole
 *   `up` script now goes to `db.exec()` in a single call (the adapter maps
 *   it to one `executeMultiple` request), so a full apply costs one
 *   subrequest per migration instead of one per statement.
 * - **Statement-level replay only on the error path.** Turso's HTTP endpoint
 *   auto-commits, so a script that fails partway leaves the schema
 *   half-applied and unrecorded. If a whole-script attempt fails with a
 *   benign replay error (`isTolerated` — the statement already took effect),
 *   the runner falls back to statement-by-statement execution for that
 *   migration so it can step past the tolerated statement and finish the
 *   rest. Every statement in the set is idempotent except four
 *   `ALTER TABLE ADD COLUMN`, which `isTolerated` covers — no `up:` script
 *   contains INSERT/UPDATE/DELETE, so replaying applied statements is safe.
 * - **Checksums match `migrate()` exactly**, so a database can be moved
 *   between the local and production runners without tripping the
 *   "modified after being applied" guard.
 */

import type { Migration } from "./migrate";
import {
  MIGRATION_MANIFEST,
  MIGRATION_SET_REVISION,
  prefixedId,
  type ManifestEntry,
} from "./migration-manifest";

const MIGRATIONS_TABLE = "_migrations";
const MIGRATION_META_TABLE = "_migration_meta";
const MANIFEST_REVISION_KEY = "manifest_revision";

/** The subset of a database connection this runner needs. */
export interface MigrationTarget {
  exec(sql: string): Promise<void>;
  all<T>(sql: string, ...params: unknown[]): Promise<T[]>;
  get<T>(sql: string, ...params: unknown[]): Promise<T | null>;
  run(sql: string, ...params: unknown[]): Promise<{ rowsAffected: number }>;
}

export interface StaticMigrationResult {
  /** Ids applied by this run. */
  applied: string[];
  /** Ids already recorded, left untouched. */
  skipped: string[];
}

// ─── SQL statement splitting ────────────────────────────────────────────────

/**
 * Split a SQL script into individual statements.
 *
 * Semicolons inside string literals, quoted identifiers and comments are not
 * separators, so a naive `sql.split(";")` would corrupt statements such as
 * `DEFAULT '{}'` or `CHECK (status IN ('a','b'))`. Comments are dropped.
 */
export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let i = 0;
  let quote: string | null = null;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (quote !== null) {
      current += ch;
      if (ch === quote) {
        // '' / "" / `` escape: consume both characters and stay in the literal
        if (next === quote) {
          current += next;
          i += 2;
          continue;
        }
        quote = null;
      }
      i++;
      continue;
    }

    if (ch === "-" && next === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      current += "\n";
      continue;
    }

    if (ch === "/" && next === "*") {
      i += 2;
      while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) i++;
      i += 2;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      current += ch;
      i++;
      continue;
    }

    if (ch === ";") {
      statements.push(current);
      current = "";
      i++;
      continue;
    }

    current += ch;
    i++;
  }

  statements.push(current);
  return statements.map((s) => s.trim()).filter((s) => s.length > 0);
}

// ─── Checksum ───────────────────────────────────────────────────────────────

/**
 * SHA-256 of `up + down`, first 16 hex characters — byte-identical to
 * `migrate.ts#computeChecksum`, but async and Web Crypto based so it runs on
 * Workers where `node:crypto` is unavailable.
 */
export async function computeChecksum(migration: Migration): Promise<string> {
  const content = migration.up + migration.down;
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

// ─── Error classification ───────────────────────────────────────────────────

/**
 * Errors that mean "this statement already took effect", which is the
 * expected outcome when resuming a partially-applied migration.
 *
 * Deliberately narrow: `no such column` / `no such table` are *not* tolerated,
 * because they mean the schema does not match the migration and must fail
 * loudly rather than record a migration that did not fully apply.
 */
function isTolerated(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    /duplicate column name/i.test(message) || /already exists/i.test(message)
  );
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function truncate(sql: string, max = 240): string {
  const flat = sql.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

// ─── Runner ─────────────────────────────────────────────────────────────────

/**
 * Apply one migration's `up` script.
 *
 * Fast path: hand the whole script to `exec()` — one round trip, one
 * subrequest on Turso. If that fails with a benign replay error, the script
 * aborted at a statement that already took effect, so the statements after it
 * never ran: fall back to statement-by-statement execution for this
 * migration, which skips the tolerated statement and completes the rest.
 *
 * Any other error is rethrown with the migration id, because a bare driver
 * error does not say which of the fourteen migrations produced it.
 */
async function applyMigration(
  target: MigrationTarget,
  id: string,
  script: string,
): Promise<void> {
  try {
    await target.exec(script);
    return;
  } catch (err) {
    if (!isTolerated(err)) {
      throw new Error(`Migration "${id}" failed: ${describe(err)}`);
    }
    // Benign replay — retry statement by statement below.
  }

  for (const statement of splitSqlStatements(script)) {
    try {
      await target.exec(statement);
    } catch (err) {
      if (!isTolerated(err)) {
        throw new Error(
          `Migration "${id}" failed: ${describe(err)}\n` +
            `While executing: ${truncate(statement)}`,
        );
      }
    }
  }
}

async function readApplied(
  target: MigrationTarget,
): Promise<Map<string, string>> {
  await target.exec(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      checksum TEXT NOT NULL,
      applied_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const rows = await target.all<{ id: string; checksum: string }>(
    `SELECT id, checksum FROM ${MIGRATIONS_TABLE}`,
  );
  return new Map(rows.map((r) => [r.id, r.checksum]));
}

/**
 * Apply every pending migration in `MIGRATION_MANIFEST`.
 *
 * Idempotent: a second call applies nothing. Safe to call on every cold
 * start — once the set is applied it costs one `CREATE IF NOT EXISTS` and one
 * `SELECT`.
 *
 * Throws if a migration's SQL fails with an error that is not a benign
 * replay, or if an already-recorded migration's checksum no longer matches
 * (meaning someone edited an applied migration).
 */
export async function runStaticMigrations(
  target: MigrationTarget,
  manifest: readonly ManifestEntry[] = MIGRATION_MANIFEST,
): Promise<StaticMigrationResult> {
  const applied = await readApplied(target);

  // Guard against edits to migrations that have already run.
  for (const entry of manifest) {
    const id = prefixedId(entry);
    const recorded = applied.get(id);
    if (recorded === undefined) continue;
    const current = await computeChecksum(entry.migration);
    if (current !== recorded) {
      throw new Error(
        `Migration "${id}" has been modified after being applied. ` +
          `Expected checksum ${recorded}, got ${current}. ` +
          `Revert the migration file or create a new migration instead.`,
      );
    }
  }

  const result: StaticMigrationResult = { applied: [], skipped: [] };

  for (const entry of manifest) {
    const id = prefixedId(entry);
    if (applied.has(id)) {
      result.skipped.push(id);
      continue;
    }

    await applyMigration(target, id, entry.migration.up);

    await target.run(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, name, checksum) VALUES (?, ?, ?)`,
      id,
      entry.migration.name,
      await computeChecksum(entry.migration),
    );
    result.applied.push(id);
  }

  return result;
}

/**
 * Migrations in `manifest` that the target has not recorded yet.
 * Useful for reporting without applying anything.
 */
export async function pendingStaticMigrations(
  target: MigrationTarget,
  manifest: readonly ManifestEntry[] = MIGRATION_MANIFEST,
): Promise<string[]> {
  const applied = await readApplied(target);
  return manifest.map(prefixedId).filter((id) => !applied.has(id));
}

// ─── Boot fast path ─────────────────────────────────────────────────────────

export type EnsureMigrationsResult =
  | { status: "current"; applied: []; skipped: string[] }
  | { status: "verified"; applied: string[]; skipped: string[] };

/**
 * Initialize a database for serving, with a persisted fast path.
 *
 * A full cold-start initialization is expensive on Workers: the baseline
 * exec, the `_migrations` probe, and fourteen SHA-256 digests over every
 * migration script. On the Workers CPU budget that is enough to intermittently
 * return 503 "Worker exceeded CPU time limit" on the first request after an
 * isolate spins up (observed on production login).
 *
 * So after a successful full run we persist `MIGRATION_SET_REVISION` in
 * `_migration_meta`. On the next cold start a single indexed SELECT proves the
 * database was fully verified against exactly this migration set, and the
 * whole sequence is skipped.
 *
 * Correctness: the revision is a fingerprint of ids, order and `up + down`
 * checksums. Editing, adding, removing or reordering any migration changes it,
 * which misses the stamp and falls through to the full path below — including
 * the "modified after being applied" guard. The stamp is written only after
 * that full run succeeds. A database with no stamp (fresh, restored, or
 * migrated before this fast path existed) always takes the full path once.
 */
export async function ensureMigrations(
  target: MigrationTarget,
  baselineSql: string,
  manifest: readonly ManifestEntry[] = MIGRATION_MANIFEST,
  revision: string = MIGRATION_SET_REVISION,
): Promise<EnsureMigrationsResult> {
  try {
    const row = await target.get<{ value: string }>(
      `SELECT value FROM ${MIGRATION_META_TABLE} WHERE key = ?`,
      MANIFEST_REVISION_KEY,
    );
    if (row?.value === revision) {
      return {
        status: "current",
        applied: [],
        skipped: manifest.map(prefixedId),
      };
    }
  } catch {
    // `_migration_meta` does not exist yet (fresh database), or the probe is
    // otherwise unreadable. Fall through to full verification, which is the
    // authoritative path.
  }

  await target.exec(baselineSql);
  const result = await runStaticMigrations(target, manifest);

  await target.exec(`
    CREATE TABLE IF NOT EXISTS ${MIGRATION_META_TABLE} (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  await target.run(
    `INSERT INTO ${MIGRATION_META_TABLE} (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    MANIFEST_REVISION_KEY,
    revision,
  );

  return { status: "verified", ...result };
}
