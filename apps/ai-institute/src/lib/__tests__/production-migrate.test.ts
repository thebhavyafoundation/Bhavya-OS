/**
 * Static migration manifest + production runner.
 *
 * These tests are the dry run for applying the migration set to Turso. They
 * reproduce, against SQLite, the exact sequence production runs on a Cloudflare
 * cold start (`BASELINE_SCHEMA`, then `runStaticMigrations`), prove the set is
 * idempotent, and replay it against a copy of the tracked seed database — the
 * only real database in the repository that is already partially migrated,
 * which is the same situation Turso is in.
 *
 * Nothing here writes to the tracked seed database; it is copied first.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  readdirSync,
  statSync,
  existsSync,
  copyFileSync,
  rmSync,
  mkdirSync,
} from "fs";
import { join, resolve, basename, dirname } from "path";
import Database from "better-sqlite3";

import {
  MIGRATION_MANIFEST,
  MIGRATION_SET_REVISION,
  prefixedId,
} from "@bhavya/database/migration-manifest";
import {
  runStaticMigrations,
  ensureMigrations,
  pendingStaticMigrations,
  splitSqlStatements,
  computeChecksum,
  type MigrationTarget,
} from "@bhavya/database/production-migrate";
import { computeChecksum as migrateComputeChecksum } from "@bhavya/database/migrate";
import { BASELINE_SCHEMA } from "@/lib/db";

type Sqlite = InstanceType<typeof Database>;

const REPO_ROOT = resolve(process.cwd(), "../..");
const MIGRATIONS_DIR = join(REPO_ROOT, "packages", "database", "migrations");
const SEED_DB_PATH = join(
  REPO_ROOT,
  "packages",
  "database",
  "data",
  "bhavya.db",
);
const TMP_DIR = join(
  resolve(process.env.TMPDIR ?? resolve(process.cwd(), "../../..")),
  "bfaos-static-migrate-test",
);
const SEED_COPY_PATH = join(TMP_DIR, "seed-copy.db");

/** Structural shim so the runner can drive better-sqlite3 in tests. */
function asTarget(db: Sqlite): MigrationTarget {
  return {
    async exec(sql: string): Promise<void> {
      db.exec(sql);
    },
    async all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      return db.prepare(sql).all(...params) as T[];
    },
    async get<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      const row = db.prepare(sql).get(...params);
      return (row ?? null) as T | null;
    },
    async run(
      sql: string,
      ...params: unknown[]
    ): Promise<{ rowsAffected: number }> {
      const result = db.prepare(sql).run(...params);
      return { rowsAffected: result.changes ?? 0 };
    },
  };
}

function tableNames(db: Sqlite): string[] {
  return (
    db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
      name: string;
    }[]
  ).map((r) => r.name);
}

function columnsOf(db: Sqlite, table: string): string[] {
  return (
    db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
  ).map((c) => c.name);
}

function listMigrationFiles(dir: string): { domain: string; id: string }[] {
  const found: { domain: string; id: string }[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      found.push(...listMigrationFiles(full));
    } else if (name.endsWith(".ts")) {
      found.push({
        domain: basename(dirname(full)),
        id: basename(name, ".ts"),
      });
    }
  }
  return found;
}

const manifestKeys = MIGRATION_MANIFEST.map(
  (entry) => `${entry.db}/${entry.migration.id}`,
);

describe("migration manifest", () => {
  it("covers every migration file on disk, with matching ids", () => {
    const onDisk = listMigrationFiles(MIGRATIONS_DIR);
    const diskKeys = onDisk.map((f) => `${f.domain}/${f.id}`);

    // No file left out, and nothing listed that does not exist.
    expect(new Set(manifestKeys)).toEqual(new Set(diskKeys));
    expect(manifestKeys).toHaveLength(diskKeys.length);
    expect(new Set(manifestKeys).size).toBe(manifestKeys.length);
  });

  it("applies github-os/001 before ai-institute/007", () => {
    // repositories / knowledge_packages / learning_paths are declared by both
    // domains with incompatible schemas; github-os must own them because the
    // application reads repositories.slug and repositories.bhavya_score.
    expect(manifestKeys.indexOf("github-os/001_baseline_schema")).toBeLessThan(
      manifestKeys.indexOf("ai-institute/007_content_os_core_entities"),
    );
  });

  it("computes checksums identical to migrate.ts", async () => {
    // The two runners share one _migrations table, so a mismatch here would
    // make migrate() reject every migration as "modified after being applied".
    for (const entry of MIGRATION_MANIFEST) {
      const mine = await computeChecksum(entry.migration);
      const theirs = migrateComputeChecksum(entry.migration);
      expect(mine, prefixedId(entry)).toBe(theirs);
      expect(mine).toMatch(/^[0-9a-f]{16}$/);
    }
  });

  it("MIGRATION_SET_REVISION matches the manifest contents", async () => {
    // The revision is the production fast-path stamp: if a migration is added,
    // removed, reordered or edited without updating it, a verified database
    // would skip the checksum guard. This test makes that fail loudly in CI.
    const parts: string[] = [];
    for (const entry of MIGRATION_MANIFEST) {
      parts.push(
        `${prefixedId(entry)}@${await computeChecksum(entry.migration)}`,
      );
    }
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(parts.join("|")),
    );
    const expected = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .slice(0, 16);
    expect(MIGRATION_SET_REVISION).toBe(expected);
  });
});

describe("splitSqlStatements", () => {
  it("does not split on semicolons inside literals or comments", () => {
    const sql = `
      CREATE TABLE t (
        a TEXT DEFAULT '{}',
        b TEXT CHECK (x IN ('p;q', 'r')),
        c TEXT DEFAULT "weird;name"
      );
      -- a comment with a ; semicolon
      /* block; comment */
      CREATE INDEX i ON t(a);
    `;
    const statements = splitSqlStatements(sql);
    expect(statements).toHaveLength(2);
    expect(statements[0]).toContain("DEFAULT '{}'");
    expect(statements[1]).toContain("CREATE INDEX");
  });

  it("returns nothing for an empty script", () => {
    expect(splitSqlStatements("")).toEqual([]);
    expect(splitSqlStatements("   \n  -- only a comment\n")).toEqual([]);
  });
});

describe("production bootstrap sequence (BASELINE_SCHEMA then manifest)", () => {
  let db: Sqlite;

  beforeAll(() => {
    db = new Database(":memory:");
    // Exactly what initDatabase() does in production.
    db.exec(BASELINE_SCHEMA);
  });

  afterAll(() => {
    db.close();
  });

  it("applies the whole migration set to a database that only had the baseline", async () => {
    const result = await runStaticMigrations(asTarget(db));
    expect(result.applied).toHaveLength(MIGRATION_MANIFEST.length);
    expect(result.skipped).toHaveLength(0);

    const applied = db
      .prepare("SELECT id FROM _migrations ORDER BY id")
      .all() as { id: string }[];
    expect(applied.map((r) => r.id).sort()).toEqual([...manifestKeys].sort());
  });

  it("creates the tables whose absence caused the production 500s", () => {
    const names = new Set(tableNames(db));

    // /api/student -> student_profiles
    expect(names.has("student_profiles")).toBe(true);
    expect(columnsOf(db, "student_profiles")).toContain("user_id");

    // /os/mission/api/jobs -> mc_jobs
    expect(names.has("mc_jobs")).toBe(true);
    expect(names.has("mc_artifacts")).toBe(true);
    expect(columnsOf(db, "mc_artifacts")).toContain("destination");
    expect(names.has("mc_decisions")).toBe(true);

    // IOC
    expect(names.has("objectives")).toBe(true);
    expect(names.has("risks")).toBe(true);
    expect(names.has("weekly_reviews")).toBe(true);

    // github-os must own repositories, with the columns the app queries.
    expect(columnsOf(db, "repositories")).toContain("slug");
    expect(columnsOf(db, "repositories")).toContain("bhavya_score");

    // ai-institute/007 content OS payload (minus the four shared tables:
    // learning_paths, repositories, knowledge_packages and certificates —
    // certificates is owned by the retired 006_certificates migration).
    expect(names.has("certificates")).toBe(false);
    expect(names.has("courses")).toBe(true);

    // Baseline
    expect(names.has("module_progress")).toBe(true);
    expect(names.has("users")).toBe(true);
  });

  it("is idempotent: a second run applies nothing", async () => {
    const second = await runStaticMigrations(asTarget(db));
    expect(second.applied).toEqual([]);
    expect(second.skipped).toHaveLength(MIGRATION_MANIFEST.length);

    expect(await pendingStaticMigrations(asTarget(db))).toEqual([]);

    const count = db.prepare("SELECT COUNT(*) AS n FROM _migrations").get() as {
      n: number;
    };
    expect(count.n).toBe(MIGRATION_MANIFEST.length);
  });
});

describe("replay against a copy of the tracked seed database", () => {
  let db: Sqlite;

  beforeAll(() => {
    expect(existsSync(SEED_DB_PATH), `missing ${SEED_DB_PATH}`).toBe(true);
    mkdirSync(TMP_DIR, { recursive: true });
    copyFileSync(SEED_DB_PATH, SEED_COPY_PATH);
    db = new Database(SEED_COPY_PATH);
  });

  afterAll(() => {
    db.close();
    try {
      rmSync(SEED_COPY_PATH, { force: true });
    } catch {
      /* best effort */
    }
  });

  it("is partially migrated, like Turso", async () => {
    // The seed database recorded exactly four migrations — one baseline per
    // domain. So the 001 tables exist (student_profiles, repositories,
    // objectives) but nothing after 001 was ever applied.
    const applied = db
      .prepare("SELECT id FROM _migrations ORDER BY id")
      .all() as { id: string }[];
    expect(applied).toHaveLength(4);

    const names = tableNames(db);
    expect(names).toContain("student_profiles");
    expect(names).toContain("repositories");
    expect(names).toContain("objectives");

    // Everything from 002 onward is missing — the backlog this PR applies.
    expect(names).not.toContain("mc_jobs");
    expect(names).not.toContain("module_progress");
    expect(names).not.toContain("certificates");
    expect(names).not.toContain("knowledge_objects");
  });

  it("applies the remaining migrations without touching existing tables", async () => {
    const before = columnsOf(db, "repositories");

    const result = await runStaticMigrations(asTarget(db));

    // 15 total (incl. 008_content_register), 4 already recorded.
    expect(result.applied).toHaveLength(11);
    expect(result.skipped).toHaveLength(4);

    // The four pre-existing records passed checksum verification rather than
    // being rejected as modified, and repositories kept its github-os shape.
    expect(columnsOf(db, "repositories")).toEqual(before);
    expect(columnsOf(db, "repositories")).toContain("bhavya_score");

    const count = db.prepare("SELECT COUNT(*) AS n FROM _migrations").get() as {
      n: number;
    };
    expect(count.n).toBe(MIGRATION_MANIFEST.length);

    const names = new Set(tableNames(db));
    expect(names.has("student_profiles")).toBe(true);
    expect(names.has("mc_jobs")).toBe(true);
    expect(names.has("module_progress")).toBe(true);
    // certificates stays absent: the name belongs to the retired
    // 006_certificates migration and this set must not claim it.
    expect(names.has("certificates")).toBe(false);
  });

  it("replays idempotently", async () => {
    const again = await runStaticMigrations(asTarget(db));
    expect(again.applied).toEqual([]);
    expect(again.skipped).toHaveLength(MIGRATION_MANIFEST.length);
  });
});

describe("legacy certificate table (retired 006_certificates) on Turso", () => {
  // Production regression: Turso still carries the certificates table created
  // by the retired 006_certificates migration (credential records keyed by
  // user_id, no student_id). 007 used to declare the same name with a
  // student_id shape; CREATE TABLE IF NOT EXISTS no-opped and the
  // idx_certificates_student index failed with "no such column: student_id",
  // taking login/register down. These tests pin coexistence: the full set
  // applies cleanly and the legacy table, its schema and its rows survive.
  let db: Sqlite;

  const LEGACY_CERTIFICATES = `
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  credential_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_type TEXT NOT NULL DEFAULT 'academy-course',
  holder_name TEXT NOT NULL,
  subject_title TEXT NOT NULL,
  subject_level TEXT NOT NULL DEFAULT '',
  issued_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, subject_id)
);
CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_subject ON certificates(subject_id);
CREATE INDEX IF NOT EXISTS idx_certificates_issued ON certificates(issued_at);
`;

  beforeAll(() => {
    db = new Database(":memory:");
    db.exec(BASELINE_SCHEMA);
    db.exec(LEGACY_CERTIFICATES);
    db.prepare(
      "INSERT INTO certificates (id, credential_id, user_id, subject_id, holder_name, subject_title, issued_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(
      "cert-legacy-1",
      "cred-legacy-abc",
      "user-1",
      "mod-1",
      "Ada Lovelace",
      "Module One",
      "2026-10-01T00:00:00Z",
    );
  });

  afterAll(() => {
    db.close();
  });

  it("applies the whole set without touching the legacy table", async () => {
    const before = columnsOf(db, "certificates");

    const result = await runStaticMigrations(asTarget(db));
    expect(result.applied).toHaveLength(MIGRATION_MANIFEST.length);

    // Schema untouched — no student_id column was grafted on, no rename.
    expect(columnsOf(db, "certificates")).toEqual(before);
    expect(columnsOf(db, "certificates")).not.toContain("student_id");

    // Existing credential rows survive.
    const row = db
      .prepare("SELECT credential_id FROM certificates WHERE id = ?")
      .get("cert-legacy-1") as { credential_id: string };
    expect(row.credential_id).toBe("cred-legacy-abc");
  });
});

describe("ensureMigrations (persisted manifest revision fast path)", () => {
  // Production regression: every cold isolate re-ran the baseline exec and
  // fourteen SHA-256 digests on the login request path, which intermittently
  // produced 503 "Worker exceeded CPU time limit". The fix stamps a manifest
  // fingerprint after a successful full verification and trusts it only while
  // the manifest is byte-identical. These tests pin both sides: the fast path
  // does no work, and any change falls back to the full guard.

  it("verifies a fresh database, then skips work while the revision matches", async () => {
    const db = new Database(":memory:");

    const first = await ensureMigrations(asTarget(db), BASELINE_SCHEMA);
    expect(first.status).toBe("verified");
    expect(first.applied).toHaveLength(MIGRATION_MANIFEST.length);

    const stamp = db
      .prepare("SELECT value FROM _migration_meta WHERE key = ?")
      .get("manifest_revision") as { value: string } | undefined;
    expect(stamp?.value).toBe(MIGRATION_SET_REVISION);

    // A baseline that would throw proves the fast path never executes it.
    const second = await ensureMigrations(
      asTarget(db),
      "THIS IS NOT SQL; IT MUST NEVER RUN",
    );
    expect(second.status).toBe("current");
    expect(second.applied).toEqual([]);
    expect(second.skipped).toHaveLength(MIGRATION_MANIFEST.length);

    db.close();
  });

  it("re-runs verification when the revision differs and catches edits", async () => {
    const db = new Database(":memory:");
    await ensureMigrations(asTarget(db), BASELINE_SCHEMA);

    // Simulate deploying an edited copy of an already-applied migration: the
    // entry id stays the same but up/down differ, so the fingerprint changes.
    const entries = MIGRATION_MANIFEST.map((entry) => entry);
    const editedIndex = entries.findIndex(
      (e) => prefixedId(e) === "ai-institute/001_baseline_schema",
    );
    const edited = {
      ...entries[editedIndex],
      migration: {
        ...entries[editedIndex].migration,
        up: entries[editedIndex].migration.up + "\n-- edited after apply\n",
      },
    };
    const editedManifest = entries.map((e, i) =>
      i === editedIndex ? edited : e,
    );

    await expect(
      ensureMigrations(
        asTarget(db),
        BASELINE_SCHEMA,
        editedManifest,
        "0000deadbeef0000",
      ),
    ).rejects.toThrow(/modified after being applied/);

    // The failed attempt must not overwrite the valid stamp.
    const stamp = db
      .prepare("SELECT value FROM _migration_meta WHERE key = ?")
      .get("manifest_revision") as { value: string } | undefined;
    expect(stamp?.value).toBe(MIGRATION_SET_REVISION);

    db.close();
  });

  it("applies only a newly added migration when the revision changes", async () => {
    const db = new Database(":memory:");
    await ensureMigrations(asTarget(db), BASELINE_SCHEMA);

    const extra = {
      db: "ai-institute" as const,
      migration: {
        id: "999_test_only_entity",
        name: "Test-only entity",
        up: "CREATE TABLE IF NOT EXISTS test_only_entity (id TEXT PRIMARY KEY);",
        down: "DROP TABLE IF EXISTS test_only_entity;",
      },
    };
    const nextManifest = [...MIGRATION_MANIFEST, extra];

    const result = await ensureMigrations(
      asTarget(db),
      BASELINE_SCHEMA,
      nextManifest,
      "1111feedface1111",
    );
    expect(result.status).toBe("verified");
    expect(result.applied).toEqual(["ai-institute/999_test_only_entity"]);
    expect(result.skipped).toHaveLength(MIGRATION_MANIFEST.length);

    const stamp = db
      .prepare("SELECT value FROM _migration_meta WHERE key = ?")
      .get("manifest_revision") as { value: string } | undefined;
    expect(stamp?.value).toBe("1111feedface1111");

    db.close();
  });
});

describe("subrequest budget (Workers caps HTTP requests per invocation)", () => {
  // Production regression: the runner used to exec one statement at a time.
  // Each exec is one HTTP request to Turso, and Workers allows 50 subrequests
  // per invocation — the set is 400+ statements, so production died with
  // "Too many subrequests by single Worker invocation" partway through
  // github-os/001 and took login/register down with it. These tests pin the
  // round-trip count so the per-statement pattern cannot come back.
  let db: Sqlite;

  beforeAll(() => {
    db = new Database(":memory:");
    db.exec(BASELINE_SCHEMA);
  });

  afterAll(() => {
    db.close();
  });

  it("applies the full set in one exec per migration, not per statement", async () => {
    const base = asTarget(db);
    const counts = { exec: 0, all: 0, get: 0, run: 0 };
    const target: MigrationTarget = {
      async exec(sql: string): Promise<void> {
        counts.exec++;
        return base.exec(sql);
      },
      async all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
        counts.all++;
        return base.all<T>(sql, ...params);
      },
      async get<T>(sql: string, ...params: unknown[]): Promise<T | null> {
        counts.get++;
        return base.get<T>(sql, ...params);
      },
      async run(
        sql: string,
        ...params: unknown[]
      ): Promise<{ rowsAffected: number }> {
        counts.run++;
        return base.run(sql, ...params);
      },
    };

    const result = await runStaticMigrations(target);
    expect(result.applied).toHaveLength(MIGRATION_MANIFEST.length);

    // One exec for readApplied(), one per migration — never one per statement
    // (the set contains 400+ statements).
    expect(counts.exec).toBe(1 + MIGRATION_MANIFEST.length);

    // Every call is a subrequest on Turso: 15 exec + 14 record inserts + 1
    // select = 30, leaving headroom under the 50-subrequest cap for the
    // request's own queries.
    const total = counts.exec + counts.all + counts.get + counts.run;
    expect(total).toBeLessThanOrEqual(35);

    const count = db.prepare("SELECT COUNT(*) AS n FROM _migrations").get() as {
      n: number;
    };
    expect(count.n).toBe(MIGRATION_MANIFEST.length);
  });

  it("steps past a tolerated whole-script error and still finishes", async () => {
    // Simulates replaying a half-applied migration: the whole-script attempt
    // dies on a statement that already took effect, so the runner must fall
    // back to statement-by-statement execution and complete the rest.
    const local = new Database(":memory:");
    local.exec(BASELINE_SCHEMA);
    const base = asTarget(local);
    const firstScript = MIGRATION_MANIFEST[0].migration.up;
    let intercepted = false;

    const target: MigrationTarget = {
      ...base,
      async exec(sql: string): Promise<void> {
        if (!intercepted && sql === firstScript) {
          intercepted = true;
          throw new Error("duplicate column name: probe");
        }
        return base.exec(sql);
      },
    };

    const result = await runStaticMigrations(target);

    expect(intercepted, "whole-script attempt should have been made").toBe(
      true,
    );
    expect(result.applied).toHaveLength(MIGRATION_MANIFEST.length);
    const names = new Set(tableNames(local));
    expect(names.has("student_profiles")).toBe(true);
    expect(names.has("mc_jobs")).toBe(true);
    local.close();
  });

  it("names the failing migration when a script fails", async () => {
    const local = new Database(":memory:");
    local.exec(BASELINE_SCHEMA);
    const base = asTarget(local);
    const secondScript = MIGRATION_MANIFEST[1].migration.up;

    const target: MigrationTarget = {
      ...base,
      async exec(sql: string): Promise<void> {
        if (sql === secondScript) {
          throw new Error("no such table: boom");
        }
        return base.exec(sql);
      },
    };

    await expect(runStaticMigrations(target)).rejects.toThrow(
      `Migration "${prefixedId(MIGRATION_MANIFEST[1])}" failed: no such table: boom`,
    );

    // The migration before the failure was recorded, so a retry resumes there.
    const recorded = local.prepare("SELECT id FROM _migrations").all() as {
      id: string;
    }[];
    expect(recorded.map((r) => r.id)).toContain(
      prefixedId(MIGRATION_MANIFEST[0]),
    );
    expect(recorded.map((r) => r.id)).not.toContain(
      prefixedId(MIGRATION_MANIFEST[1]),
    );
    local.close();
  });
});
