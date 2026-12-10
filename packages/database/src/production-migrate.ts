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
 * - **Statement-level execution.** `migrate()` hands the whole `up` script to
 *   `db.exec()` inside a transaction. Turso's HTTP endpoint auto-commits, so a
 *   script that fails partway leaves the schema half-applied and unrecorded.
 *   Running one statement at a time lets a retry resume safely, because every
 *   statement in the set is idempotent — except four `ALTER TABLE ADD COLUMN`
 *   statements, which are tolerated on replay (see `isTolerated`).
 * - **Checksums match `migrate()` exactly**, so a database can be moved
 *   between the local and production runners without tripping the
 *   "modified after being applied" guard.
 */

import type { Migration } from "./migrate";
import {
  MIGRATION_MANIFEST,
  prefixedId,
  type ManifestEntry,
} from "./migration-manifest";

const MIGRATIONS_TABLE = "_migrations";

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

    for (const statement of splitSqlStatements(entry.migration.up)) {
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
