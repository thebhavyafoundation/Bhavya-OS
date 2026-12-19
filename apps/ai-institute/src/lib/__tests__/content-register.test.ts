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
    expect(filterContentItems(items, { query: "sawal" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterContentItems(items, { query: "youtube.com" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterContentItems(items, { query: "homework" })).toHaveLength(2);
    expect(filterContentItems(items, { query: "nonexistent" })).toHaveLength(0);
  });

  it("filters by state and platform", () => {
    expect(filterContentItems(items, { state: "PUBLISHED" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterContentItems(items, { platform: "youtube" }).map((i) => i.id)).toEqual(["b"]);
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
