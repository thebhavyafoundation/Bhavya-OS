/**
 * Content OS register — state machine, permissions, search/filter and
 * Week 1 seed honesty. Pure-logic tests over @/lib/content-register plus
 * a check that migration 008 seeds exactly what the descriptor claims
 * (one DRAFT idea, platform variants, no published URLs).
 */

import { describe, it, expect } from "vitest";
import Database from "better-sqlite3";
import { migration as contentRegisterMigration } from "../../../../../packages/database/migrations/ai-institute/008_content_register";
import {
  buildTransitionStatements,
  buildUpdateItemStatements,
  buildUpsertVariantStatements,
  type MutationIds,
} from "@/lib/content-register-repository";
import {
  CONTENT_PLATFORMS,
  CONTENT_STATES,
  WEEK1_SEED,
  allowedTransitions,
  canApproveContent,
  canEditContentItem,
  isValidPublishedUrl,
  canEditContentRegister,
  canTransition,
  canViewContentRegister,
  filterContentItems,
  validateTransition,
  type ContentItem,
} from "@/lib/content-register";

const withUrl = { hasPublishedUrl: true };
const withoutUrl = { hasPublishedUrl: false };

describe("content state machine", () => {
  it("walks the full forward pipeline", () => {
    const chain = [...CONTENT_STATES];
    for (let i = 0; i < chain.length - 1; i++) {
      expect(
        validateTransition(chain[i], chain[i + 1], withUrl),
        `${chain[i]} → ${chain[i + 1]}`,
      ).toEqual({ ok: true });
    }
  });

  it("allows one-step return transitions", () => {
    expect(validateTransition("RESEARCH", "IDEA", withoutUrl).ok).toBe(true);
    expect(validateTransition("DRAFT", "RESEARCH", withoutUrl).ok).toBe(true);
    expect(validateTransition("REVIEW", "DRAFT", withoutUrl).ok).toBe(true);
    expect(validateTransition("APPROVED", "REVIEW", withoutUrl).ok).toBe(true);
    expect(validateTransition("PUBLISHED", "APPROVED", withUrl).ok).toBe(true);
  });

  it("rejects skipping states and self-transitions", () => {
    expect(validateTransition("IDEA", "DRAFT", withUrl).ok).toBe(false);
    expect(validateTransition("IDEA", "PUBLISHED", withUrl).ok).toBe(false);
    expect(validateTransition("DRAFT", "APPROVED", withUrl).ok).toBe(false);
    expect(validateTransition("REVIEW", "PUBLISHED", withUrl).ok).toBe(false);
    expect(validateTransition("PUBLISHED", "DRAFT", withUrl).ok).toBe(false);
    for (const state of CONTENT_STATES) {
      expect(validateTransition(state, state, withUrl).ok).toBe(false);
      expect(allowedTransitions(state)).not.toContain(state);
    }
  });

  it("refuses PUBLISHED without a recorded published URL", () => {
    const result = validateTransition("APPROVED", "PUBLISHED", withoutUrl);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/published URL/);
    expect(validateTransition("APPROVED", "PUBLISHED", withUrl).ok).toBe(true);
  });
});

describe("content register permissions", () => {
  it("limits view/edit to admin, trustee, staff", () => {
    for (const role of ["admin", "trustee", "staff"]) {
      expect(canViewContentRegister(role), role).toBe(true);
      expect(canEditContentRegister(role), role).toBe(true);
    }
    for (const role of [
      "student",
      "builder",
      "researcher",
      "educator",
      "instructor",
      "volunteer",
      "donor",
      "mentor",
      "",
    ]) {
      expect(canViewContentRegister(role), role).toBe(false);
      expect(canEditContentRegister(role), role).toBe(false);
    }
  });

  it("reserves approve/publish (and undoing them) for admin/trustee", () => {
    expect(canApproveContent("admin")).toBe(true);
    expect(canApproveContent("trustee")).toBe(true);
    expect(canApproveContent("staff")).toBe(false);

    // Staff can move work up to REVIEW and send it back…
    expect(canTransition("staff", "IDEA", "RESEARCH")).toBe(true);
    expect(canTransition("staff", "DRAFT", "REVIEW")).toBe(true);
    expect(canTransition("staff", "REVIEW", "DRAFT")).toBe(true);
    // …but cannot approve, publish, or undo an approval/publication.
    expect(canTransition("staff", "REVIEW", "APPROVED")).toBe(false);
    expect(canTransition("staff", "APPROVED", "PUBLISHED")).toBe(false);
    expect(canTransition("staff", "APPROVED", "REVIEW")).toBe(false);
    expect(canTransition("staff", "PUBLISHED", "APPROVED")).toBe(false);

    expect(canTransition("admin", "REVIEW", "APPROVED")).toBe(true);
    expect(canTransition("trustee", "APPROVED", "PUBLISHED")).toBe(true);
    expect(canTransition("student", "IDEA", "RESEARCH")).toBe(false);
  });
});

function makeItem(overrides: Partial<ContentItem>): ContentItem {
  return {
    id: "item-1",
    title: "Sahi sawal",
    idea: "Context Task Format Check",
    state: "DRAFT",
    curriculumRef: "",
    homeworkCta: "Homework: likh kar bhejo",
    notes: "",
    createdBy: "founder@example.org",
    createdAt: "2026-12-19T00:00:00Z",
    updatedAt: "2026-12-19T00:00:00Z",
    variants: [],
    ...overrides,
  };
}

describe("search and filter", () => {
  const items = [
    makeItem({ id: "a" }),
    makeItem({
      id: "b",
      title: "Forest mission",
      idea: "Ped lagao",
      state: "PUBLISHED",
      variants: [
        {
          id: "v1",
          itemId: "b",
          platform: "youtube",
          title: "Forest",
          caption: "",
          body: "",
          publishedUrl: "https://youtube.com/watch?v=example",
          publishedAt: "2026-12-19T00:00:00Z",
          createdAt: "2026-12-19T00:00:00Z",
          updatedAt: "2026-12-19T00:00:00Z",
        },
      ],
    }),
  ];

  it("searches title, idea, homework and variant URLs", () => {
    expect(
      filterContentItems(items, { query: "sawal" }).map((i) => i.id),
    ).toEqual(["a"]);
    expect(
      filterContentItems(items, { query: "youtube.com" }).map((i) => i.id),
    ).toEqual(["b"]);
    expect(filterContentItems(items, { query: "homework" })).toHaveLength(2);
    expect(filterContentItems(items, { query: "nonexistent" })).toHaveLength(0);
  });

  it("filters by state and platform", () => {
    expect(
      filterContentItems(items, { state: "PUBLISHED" }).map((i) => i.id),
    ).toEqual(["b"]);
    expect(
      filterContentItems(items, { platform: "youtube" }).map((i) => i.id),
    ).toEqual(["b"]);
    expect(filterContentItems(items, { platform: "reddit" })).toHaveLength(0);
    expect(filterContentItems(items, {})).toHaveLength(2);
  });
});

describe("published URL validation", () => {
  it("accepts only real http(s) URLs", () => {
    expect(isValidPublishedUrl("https://youtube.com/watch?v=x")).toBe(true);
    expect(isValidPublishedUrl("http://example.org/post")).toBe(false);
    expect(isValidPublishedUrl("")).toBe(false);
    expect(isValidPublishedUrl("youtube.com/watch")).toBe(false);
    expect(isValidPublishedUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("Week 1 seed honesty (migration 008)", () => {
  it("seeds one DRAFT idea with unpublished platform variants, idempotently", () => {
    const db = new Database(":memory:");
    db.exec(contentRegisterMigration.up);
    // Re-running must not duplicate or overwrite (INSERT OR IGNORE).
    db.exec(contentRegisterMigration.up);

    const items = db.prepare("SELECT * FROM content_items").all() as Array<
      Record<string, unknown>
    >;
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(WEEK1_SEED.itemId);
    expect(items[0].state).toBe("DRAFT");
    expect(items[0].state).not.toBe("PUBLISHED");
    expect(String(items[0].notes)).toMatch(/NOT founder-approved/);
    expect(String(items[0].homework_cta)).toMatch(/Homework/);

    const variants = db
      .prepare("SELECT * FROM content_variants ORDER BY platform")
      .all() as Array<Record<string, unknown>>;
    expect(variants.map((v) => v.platform).sort()).toEqual(
      [...CONTENT_PLATFORMS].sort(),
    );
    for (const variant of variants) {
      // Nothing is claimed published: no URL, no timestamp.
      expect(variant.published_url).toBe("");
      expect(variant.published_at).toBeNull();
    }

    const history = db.prepare("SELECT * FROM content_history").all() as Array<
      Record<string, unknown>
    >;
    expect(history).toHaveLength(1);
    expect(history[0].action).toBe("seeded");
    expect(history[0].to_state).toBe("DRAFT");
    db.close();
  });

  it("descriptor itself is draft/unpublished", () => {
    expect(WEEK1_SEED.state).toBe("DRAFT");
    expect(WEEK1_SEED.notes).toMatch(/not founder-approved/i);
    expect(WEEK1_SEED.platforms).toEqual([...CONTENT_PLATFORMS]);
  });
});

describe("publish-gate edit protection (review H1)", () => {
  it("staff cannot edit APPROVED/PUBLISHED items; approvers can", () => {
    expect(canEditContentItem("staff", "DRAFT")).toBe(true);
    expect(canEditContentItem("staff", "REVIEW")).toBe(true);
    expect(canEditContentItem("staff", "APPROVED")).toBe(false);
    expect(canEditContentItem("staff", "PUBLISHED")).toBe(false);
    expect(canEditContentItem("admin", "PUBLISHED")).toBe(true);
    expect(canEditContentItem("trustee", "APPROVED")).toBe(true);
    expect(canEditContentItem("student", "DRAFT")).toBe(false);
  });
  it("published URL must be https without embedded credentials", () => {
    expect(isValidPublishedUrl("https://youtube.com/watch?v=x")).toBe(true);
    expect(isValidPublishedUrl("http://youtube.com/watch?v=x")).toBe(false);
    expect(isValidPublishedUrl("https://user:pass@example.com/x")).toBe(false);
  });
});

describe("atomic guarded mutations (TOCTOU + audit consistency)", () => {
  // Execute the exact production statement batches against in-memory
  // sqlite, wrapped in one transaction — the same semantics as
  // AsyncDatabase.batch locally (better-sqlite3 transaction) and in
  // production (libSQL batch "write"). Concurrent writers serialise on
  // the write transaction, so running two batches back-to-back with the
  // same expected state simulates the losing writer faithfully.
  function freshDb() {
    const db = new Database(":memory:");
    db.exec(contentRegisterMigration.up);
    db.exec(`CREATE TABLE audit_events (
      id TEXT PRIMARY KEY, actor_id TEXT, actor_email TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL, resource TEXT NOT NULL DEFAULT '',
      resource_id TEXT NOT NULL DEFAULT '', result TEXT NOT NULL DEFAULT 'success',
      metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
    )`);
    return db;
  }
  function runBatch(
    db: InstanceType<typeof Database>,
    statements: Array<{ sql: string; params?: unknown[] }>,
  ): number[] {
    const tx = db.transaction(() =>
      statements.map(
        (s) => db.prepare(s.sql).run(...((s.params ?? []) as never[])).changes,
      ),
    );
    return tx();
  }
  const ids = (n: string): MutationIds => ({
    historyId: `ch-${n}`,
    auditId: `a-${n}`,
    now: "2026-12-19T12:00:00.000Z",
  });
  const stateOf = (db: InstanceType<typeof Database>, id: string) =>
    (
      db.prepare("SELECT state FROM content_items WHERE id = ?").get(id) as {
        state: string;
      }
    ).state;
  const count = (
    db: InstanceType<typeof Database>,
    table: string,
    where = "",
  ) =>
    (
      db.prepare(`SELECT COUNT(*) AS n FROM ${table} ${where}`).get() as {
        n: number;
      }
    ).n;

  it("concurrent transitions from the same state: exactly one wins, one history + one audit row", () => {
    const db = freshDb();
    const id = WEEK1_SEED.itemId; // DRAFT
    const first = runBatch(
      db,
      buildTransitionStatements(
        ids("1"),
        id,
        "DRAFT",
        "REVIEW",
        "staff@example.org",
      ),
    );
    const second = runBatch(
      db,
      buildTransitionStatements(
        ids("2"),
        id,
        "DRAFT",
        "REVIEW",
        "admin@example.org",
      ),
    );
    expect(first).toEqual([1, 1, 1]);
    expect(second).toEqual([0, 0, 0]); // guard failed: no-op, caller gets conflict
    expect(stateOf(db, id)).toBe("REVIEW");
    expect(count(db, "content_history", "WHERE action = 'transition'")).toBe(1);
    expect(count(db, "audit_events")).toBe(1);
    db.close();
  });

  it("PUBLISHED re-checks URL evidence inside the transaction", () => {
    const db = freshDb();
    const id = WEEK1_SEED.itemId;
    db.prepare("UPDATE content_items SET state = 'APPROVED' WHERE id = ?").run(
      id,
    );
    // No URL yet: publish must no-op even though the route may have
    // validated against a URL that was then cleared.
    expect(
      runBatch(
        db,
        buildTransitionStatements(
          ids("p1"),
          id,
          "APPROVED",
          "PUBLISHED",
          "admin@example.org",
        ),
      ),
    ).toEqual([0, 0, 0]);
    expect(stateOf(db, id)).toBe("APPROVED");
    // http / credential-bearing URLs do not satisfy the guard either.
    db.prepare(
      "UPDATE content_variants SET published_url = 'http://example.org/x' WHERE item_id = ? AND platform = 'youtube'",
    ).run(id);
    expect(
      runBatch(
        db,
        buildTransitionStatements(
          ids("p2"),
          id,
          "APPROVED",
          "PUBLISHED",
          "admin@example.org",
        ),
      ),
    ).toEqual([0, 0, 0]);
    db.prepare(
      "UPDATE content_variants SET published_url = 'https://user:pass@example.org/x' WHERE item_id = ? AND platform = 'youtube'",
    ).run(id);
    expect(
      runBatch(
        db,
        buildTransitionStatements(
          ids("p3"),
          id,
          "APPROVED",
          "PUBLISHED",
          "admin@example.org",
        ),
      ),
    ).toEqual([0, 0, 0]);
    // A real https URL satisfies it; state + history + audit commit together.
    db.prepare(
      "UPDATE content_variants SET published_url = 'https://youtube.com/watch?v=x' WHERE item_id = ? AND platform = 'youtube'",
    ).run(id);
    expect(
      runBatch(
        db,
        buildTransitionStatements(
          ids("p4"),
          id,
          "APPROVED",
          "PUBLISHED",
          "admin@example.org",
        ),
      ),
    ).toEqual([1, 1, 1]);
    expect(stateOf(db, id)).toBe("PUBLISHED");
    expect(count(db, "content_history", "WHERE action = 'transition'")).toBe(1);
    expect(count(db, "audit_events")).toBe(1);
    db.close();
  });

  it("audit-insert failure rolls the whole mutation back (no unaudited state change)", () => {
    const db = freshDb();
    const id = WEEK1_SEED.itemId;
    db.exec("DROP TABLE audit_events");
    expect(() =>
      runBatch(
        db,
        buildTransitionStatements(
          ids("f1"),
          id,
          "DRAFT",
          "REVIEW",
          "staff@example.org",
        ),
      ),
    ).toThrow();
    expect(stateOf(db, id)).toBe("DRAFT");
    expect(count(db, "content_history", "WHERE action = 'transition'")).toBe(0);
    db.close();
  });

  it("stale-snapshot edit/variant writes cannot land after approval/publication", () => {
    const db = freshDb();
    const id = WEEK1_SEED.itemId;
    // Staff loaded the item in DRAFT; an approver then approved it.
    const stale = makeItem({ id, state: "DRAFT", title: "Original" });
    db.prepare("UPDATE content_items SET state = 'APPROVED' WHERE id = ?").run(
      id,
    );
    expect(
      runBatch(
        db,
        buildUpdateItemStatements(
          ids("e1"),
          stale,
          { title: "Sneaky" },
          "staff@example.org",
        ),
      ),
    ).toEqual([0, 0, 0]);
    const title = (
      db.prepare("SELECT title FROM content_items WHERE id = ?").get(id) as {
        title: string;
      }
    ).title;
    expect(title).not.toBe("Sneaky");
    // Same for clearing a published URL from a stale snapshot.
    db.prepare("UPDATE content_items SET state = 'PUBLISHED' WHERE id = ?").run(
      id,
    );
    db.prepare(
      "UPDATE content_variants SET published_url = 'https://youtube.com/watch?v=x' WHERE item_id = ? AND platform = 'youtube'",
    ).run(id);
    expect(
      runBatch(
        db,
        buildUpsertVariantStatements(
          ids("e2"),
          stale,
          { platform: "youtube", publishedUrl: "" },
          "staff@example.org",
          "cv-new",
        ),
      ),
    ).toEqual([0, 0, 0, 0]);
    const url = (
      db
        .prepare(
          "SELECT published_url FROM content_variants WHERE item_id = ? AND platform = 'youtube'",
        )
        .get(id) as { published_url: string }
    ).published_url;
    expect(url).toBe("https://youtube.com/watch?v=x");
    expect(count(db, "audit_events")).toBe(0);
    db.close();
  });

  it("variant upsert commits variant + touch + history + audit together", () => {
    const db = freshDb();
    const id = WEEK1_SEED.itemId;
    const item = makeItem({
      id,
      state: "DRAFT",
      variants: [
        {
          id: "content-week1-sahi-sawal-youtube",
          itemId: id,
          platform: "youtube",
          title: "",
          caption: "",
          body: "",
          publishedUrl: "",
          publishedAt: null,
          createdAt: "2026-12-19T00:00:00Z",
          updatedAt: "2026-12-19T00:00:00Z",
        },
      ],
    });
    expect(
      runBatch(
        db,
        buildUpsertVariantStatements(
          ids("v1"),
          item,
          {
            platform: "youtube",
            publishedUrl: "https://youtube.com/watch?v=y",
          },
          "staff@example.org",
          "cv-new",
        ),
      ),
    ).toEqual([1, 1, 1, 1]);
    expect(
      count(db, "content_history", "WHERE action = 'variant_updated'"),
    ).toBe(1);
    expect(count(db, "audit_events")).toBe(1);
    db.close();
  });

  it("published URL validation rejects non-https and credential URLs", () => {
    expect(isValidPublishedUrl("https://example.org/post")).toBe(true);
    expect(isValidPublishedUrl("HTTPS://example.org/post")).toBe(true);
    expect(isValidPublishedUrl("http://example.org/post")).toBe(false);
    expect(isValidPublishedUrl("ftp://example.org/post")).toBe(false);
    expect(isValidPublishedUrl("data:text/html,hi")).toBe(false);
    expect(isValidPublishedUrl("https://user@example.org/post")).toBe(false);
    expect(isValidPublishedUrl("https://user:pass@example.org/post")).toBe(
      false,
    );
    expect(isValidPublishedUrl("https://")).toBe(false);
    expect(isValidPublishedUrl("  https://example.org/post  ")).toBe(false);
  });
});
