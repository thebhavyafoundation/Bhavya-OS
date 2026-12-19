/**
 * Content OS register — pure domain logic (no DB, no Next imports).
 *
 * Slice 1 of the Content OS spec (draft PR #95): a read-mostly register of
 * content items inside canonical ai-institute `/os/content`. One idea moves
 * through a state machine, holds one variant per platform, and records the
 * final published URL per variant. There is deliberately no scheduler and
 * no posting API — publishing happens manually on each platform, then the
 * URL is entered here. Honest counts only: an item is PUBLISHED only when
 * at least one variant carries a real published URL.
 *
 * Persistence lives in `content-register-repository.ts` (tables from
 * migration `ai-institute/008_content_register`). This module is the single
 * source of truth for states, transitions, platforms and permissions so
 * the API, the page and the tests all enforce the same rules.
 */

import type { Role } from "./roles";

// ─── States ────────────────────────────────────────────────────────────────

export const CONTENT_STATES = [
  "IDEA",
  "RESEARCH",
  "DRAFT",
  "REVIEW",
  "APPROVED",
  "PUBLISHED",
] as const;

export type ContentState = (typeof CONTENT_STATES)[number];

export function isContentState(value: unknown): value is ContentState {
  return (
    typeof value === "string" &&
    (CONTENT_STATES as readonly string[]).includes(value)
  );
}

/**
 * Allowed transitions. Forward along the pipeline, plus one-step returns
 * so work can be sent back without skipping states:
 *   RESEARCH→IDEA, DRAFT→RESEARCH, REVIEW→DRAFT,
 *   APPROVED→REVIEW, PUBLISHED→APPROVED (unpublish / correct).
 * No skipping (IDEA→DRAFT is invalid) and no self-transitions.
 */
export const CONTENT_TRANSITIONS: Record<ContentState, ContentState[]> = {
  IDEA: ["RESEARCH"],
  RESEARCH: ["DRAFT", "IDEA"],
  DRAFT: ["REVIEW", "RESEARCH"],
  REVIEW: ["APPROVED", "DRAFT"],
  APPROVED: ["PUBLISHED", "REVIEW"],
  PUBLISHED: ["APPROVED"],
};

export function allowedTransitions(from: ContentState): ContentState[] {
  return CONTENT_TRANSITIONS[from];
}

export interface TransitionContext {
  /** True when at least one platform variant has a published URL. */
  hasPublishedUrl: boolean;
}

export type TransitionResult =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * Validate a state change. Entering PUBLISHED additionally requires a
 * recorded published URL on some variant — the register never claims
 * something is published without evidence of where.
 */
export function validateTransition(
  from: ContentState,
  to: ContentState,
  context: TransitionContext,
): TransitionResult {
  if (from === to) {
    return { ok: false, reason: `Item is already ${from}.` };
  }
  if (!CONTENT_TRANSITIONS[from].includes(to)) {
    return {
      ok: false,
      reason: `Cannot move ${from} → ${to}. Allowed: ${CONTENT_TRANSITIONS[from].join(", ")}.`,
    };
  }
  if (to === "PUBLISHED" && !context.hasPublishedUrl) {
    return {
      ok: false,
      reason:
        "Cannot mark PUBLISHED without a published URL on at least one platform variant.",
    };
  }
  return { ok: true };
}

// ─── Platforms & variants ──────────────────────────────────────────────────

export const CONTENT_PLATFORMS = [
  "youtube",
  "instagram",
  "facebook",
  "linkedin",
  "reddit",
  "whatsapp",
] as const;

export type ContentPlatform = (typeof CONTENT_PLATFORMS)[number];

export function isContentPlatform(value: unknown): value is ContentPlatform {
  return (
    typeof value === "string" &&
    (CONTENT_PLATFORMS as readonly string[]).includes(value)
  );
}

export interface ContentVariant {
  id: string;
  itemId: string;
  platform: ContentPlatform;
  title: string;
  caption: string;
  body: string;
  /** Empty string until the post actually exists on the platform. */
  publishedUrl: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A variant counts as published only with a real https URL recorded (no embedded credentials). */
export function isValidPublishedUrl(value: string): boolean {
  // No surrounding/internal whitespace: the stored value must be the URL
  // itself, not something the URL parser silently trimmed into shape.
  if (!value || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

// ─── Items & history ───────────────────────────────────────────────────────

export interface ContentItem {
  id: string;
  title: string;
  idea: string;
  state: ContentState;
  /** Optional link to a curriculum module/lesson slug; free text in slice 1. */
  curriculumRef: string;
  /** Homework prompt / call-to-action carried by every variant. */
  homeworkCta: string;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  variants: ContentVariant[];
}

export interface ContentHistoryEntry {
  id: string;
  itemId: string;
  actorEmail: string;
  action: string;
  fromState: string;
  toState: string;
  detail: string;
  createdAt: string;
}

export function itemHasPublishedUrl(item: ContentItem): boolean {
  return item.variants.some((v) => isValidPublishedUrl(v.publishedUrl));
}

// ─── Permissions ───────────────────────────────────────────────────────────
//
// Spec acceptance criterion 5: role-gated (admin/trustee/staff), enforced
// server-side. Approval and publishing are founder-level gates, so they
// are narrower than ordinary editing: staff can move work up to REVIEW,
// only admin/trustee can approve or mark published. Returning an item
// from APPROVED/PUBLISHED is also a gate action (it undoes an approval).

export const CONTENT_VIEW_ROLES: Role[] = ["admin", "trustee", "staff"];
export const CONTENT_EDIT_ROLES: Role[] = ["admin", "trustee", "staff"];
export const CONTENT_APPROVE_ROLES: Role[] = ["admin", "trustee"];

export function canViewContentRegister(role: string): boolean {
  return (CONTENT_VIEW_ROLES as string[]).includes(role);
}

export function canEditContentRegister(role: string): boolean {
  return (CONTENT_EDIT_ROLES as string[]).includes(role);
}

export function canApproveContent(role: string): boolean {
  return (CONTENT_APPROVE_ROLES as string[]).includes(role);
}

/**
 * May this role perform this transition? Ordinary moves need edit rights;
 * entering APPROVED or PUBLISHED, or leaving them backwards, needs
 * approve rights.
 */
export function canTransition(
  role: string,
  from: ContentState,
  to: ContentState,
): boolean {
  if (!canEditContentRegister(role)) return false;
  const gateStates: ContentState[] = ["APPROVED", "PUBLISHED"];
  if (gateStates.includes(to) || gateStates.includes(from)) {
    return canApproveContent(role);
  }
  return true;
}

// ─── Search / filter ───────────────────────────────────────────────────────

export interface ContentFilter {
  query?: string;
  state?: ContentState | "";
  platform?: ContentPlatform | "";
}

/** Pure search/filter over loaded items (title, idea, CTA, variant text). */
export function filterContentItems(
  items: ContentItem[],
  filter: ContentFilter,
): ContentItem[] {
  const q = (filter.query ?? "").trim().toLowerCase();
  return items.filter((item) => {
    if (filter.state && item.state !== filter.state) return false;
    if (
      filter.platform &&
      !item.variants.some((v) => v.platform === filter.platform)
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.title,
      item.idea,
      item.homeworkCta,
      item.curriculumRef,
      item.notes,
      ...item.variants.flatMap((v) => [
        v.platform,
        v.title,
        v.caption,
        v.publishedUrl,
      ]),
    ]
      .join("\n")
      .toLowerCase();
    return haystack.includes(q);
  });
}

// ─── Week 1 seed (descriptor) ──────────────────────────────────────────────
//
// The rows themselves are seeded by migration 008 with fixed ids
// (INSERT OR IGNORE, so re-runs and later founder edits are never
// overwritten). This descriptor mirrors that seed so tests can assert the
// honesty invariants: one idea, DRAFT state, every variant unpublished
// with no URL, manifesto explicitly unapproved. Nothing here claims the
// content exists publicly — it does not.

export const WEEK1_SEED = {
  itemId: "content-week1-sahi-sawal",
  title: "Week 1 — AI seekhna sahi sawal se shuru hota hai",
  idea: "AI seekhna tool se nahi, sahi sawal se shuru hota hai (Context → Task → Format → Check).",
  state: "DRAFT" as ContentState,
  homeworkCta:
    "Homework: apne ek real kaam ke liye Context → Task → Format → Check likh kar comment/reply mein bhejo.",
  notes:
    "Draft / unpublished. Manifesto wording is NOT founder-approved yet; nothing may be posted until approval. Seeded from the Week 1 content pack.",
  platforms: [...CONTENT_PLATFORMS] as ContentPlatform[],
} as const;

/**
 * May this role edit an item in this state? Once APPROVED/PUBLISHED, the
 * approval attests to specific text and URLs — ordinary editors (staff)
 * must not silently change them. Gate-state edits need approve rights.
 */
export function canEditContentItem(role: string, state: ContentState): boolean {
  if (!canEditContentRegister(role)) return false;
  if (state === "APPROVED" || state === "PUBLISHED") {
    return canApproveContent(role);
  }
  return true;
}
