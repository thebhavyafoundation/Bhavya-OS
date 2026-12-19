/**
 * @bhavya/database — Static Migration Manifest
 *
 * `migrate.ts` discovers migrations by reading the filesystem
 * (`readdirSync` + dynamic `import()` of local file URLs). That works in
 * Node but is impossible on Cloudflare Workers, where no migration files
 * exist on disk. Production therefore cannot use `migrate()` at all, which
 * is why Turso only ever received the hand-copied `BASELINE_SCHEMA` and
 * silently drifted from the migration set.
 *
 * This module statically imports every migration so the same apply set is
 * available inside a Workers bundle. It deliberately imports *only*
 * migration modules and `import type` from `migrate` / `registry`: importing
 * either at runtime would drag `better-sqlite3` (a native addon) into the
 * bundle and fail the Workers build.
 *
 * ## Apply order
 *
 * The order below is significant and must not be "fixed" to plain
 * alphabetical sorting:
 *
 * 1. All four `001` baselines run first, `ai-institute` before `github-os`.
 * 2. `github-os/001` **owns** `repositories`, `knowledge_packages` and
 *    `learning_paths`. `ai-institute/007` used to declare the same three
 *    names with incompatible schemas; the application reads
 *    `repositories.slug` and `repositories.bhavya_score`, which only the
 *    github-os definition provides. Because every `CREATE TABLE` here is
 *    `IF NOT EXISTS`, whichever domain runs first silently wins — so
 *    `github-os/001` must run before anything that could claim them, and
 *    `007` no longer declares them (see the note inside that migration).
 * 3. Remaining migrations follow, ordered by domain then id, matching the
 *    alphabetical order `migrate()` uses locally so both environments apply
 *    an identical sequence.
 *
 * Keep this list in sync with `migrations/**`. A test asserts that it does.
 */

import type { Migration } from "./migrate";
import type { DatabaseName } from "./registry";

import { migration as aiInstitute001 } from "../migrations/ai-institute/001_baseline_schema";
import { migration as aiInstitute002 } from "../migrations/ai-institute/002_knowledge_objects_and_evidence";
import { migration as aiInstitute003 } from "../migrations/ai-institute/003_mission_control";
import { migration as aiInstitute004 } from "../migrations/ai-institute/004_mission_control_sessions";
import { migration as aiInstitute005 } from "../migrations/ai-institute/005_mission_control_destinations";
import { migration as aiInstitute006 } from "../migrations/ai-institute/006_module_progress";
import { migration as aiInstitute007 } from "../migrations/ai-institute/007_content_os_core_entities";
import { migration as aiInstitute008 } from "../migrations/ai-institute/008_content_register";
import { migration as githubOs001 } from "../migrations/github-os/001_baseline_schema";
import { migration as githubOs002Indexes } from "../migrations/github-os/002_add_fk_indexes";
import { migration as githubOs002Intelligence } from "../migrations/github-os/002_daily_intelligence_loop";
import { migration as ioc001 } from "../migrations/ioc/001_baseline_schema";
import { migration as ioc002 } from "../migrations/ioc/002_add_fk_indexes";
import { migration as socialOs001 } from "../migrations/social-os/001_baseline_schema";
import { migration as socialOs002 } from "../migrations/social-os/002_add_fk_indexes";

export interface ManifestEntry {
  /** Owning domain. Prefixed onto the migration id for `_migrations`. */
  db: DatabaseName;
  migration: Migration;
}

/**
 * Fingerprint of the whole manifest: SHA-256 over
 * `"<prefixed-id>@<checksum>"` for every entry in order, first 16 hex chars.
 *
 * Production stores it in `_migration_meta` after a full, verified run and
 * compares it on every cold start, so a verified database costs one small
 * SELECT instead of a baseline exec plus fifteen SHA-256 digests on
 * Workers' per-invocation CPU budget. Any change to a migration id, order,
 * `up` or `down` changes the checksum and therefore this value — the full
 * verification (including the "modified after being applied" guard) then
 * runs again and the stamp is only rewritten after it succeeds.
 *
 * Recomputed and enforced by `production-migrate.test.ts`; do not edit by
 * hand without running the tests.
 */
export const MIGRATION_SET_REVISION = "2c3221814a2bd609";

/**
 * Every migration the repository ships, in the order they must be applied
 * to a shared database.
 */
export const MIGRATION_MANIFEST: readonly ManifestEntry[] = [
  // ── Phase 1: baselines, in ownership order ────────────────────────────────
  { db: "ai-institute", migration: aiInstitute001 },
  { db: "github-os", migration: githubOs001 },
  { db: "ioc", migration: ioc001 },
  { db: "social-os", migration: socialOs001 },

  // ── Phase 2: ai-institute backlog (001 above only creates the auth core) ──
  { db: "ai-institute", migration: aiInstitute002 },
  { db: "ai-institute", migration: aiInstitute003 },
  { db: "ai-institute", migration: aiInstitute004 },
  { db: "ai-institute", migration: aiInstitute005 },
  { db: "ai-institute", migration: aiInstitute006 },
  { db: "ai-institute", migration: aiInstitute007 },
  { db: "ai-institute", migration: aiInstitute008 },

  // ── Phase 3: per-domain follow-ups, alphabetical within each domain ──────
  { db: "github-os", migration: githubOs002Indexes },
  { db: "github-os", migration: githubOs002Intelligence },
  { db: "ioc", migration: ioc002 },
  { db: "social-os", migration: socialOs002 },
];

/**
 * The id recorded in `_migrations`, prefixed with its domain exactly the way
 * `migrate.ts` prefixes ids, so local and production runs share one namespace.
 */
export function prefixedId(entry: ManifestEntry): string {
  return `${entry.db}/${entry.migration.id}`;
}
