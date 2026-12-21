/**
 * Content OS register — database repository (server-only).
 *
 * Tables: content_items / content_variants / content_history
 * (migration ai-institute/008_content_register, applied locally and on
 * Turso through the static manifest in @bhavya/database).
 *
 * Concurrency & audit consistency: every mutation is ONE atomic batch
 * (AsyncDatabase.batch — libSQL write transaction in production, sqlite
 * transaction locally) containing, in order:
 *   1. the content_history row, inserted only if a guard still holds
 *      (item still in the expected state; for PUBLISHED, a variant still
 *      carries an https URL),
 *   2. the mutation itself, conditional on that history row existing,
 *   3. the audit_events mirror row, conditional on the same history row.
 * Because the batch is a single write transaction, no other writer can
 * interleave between the guard check and the mutation (no TOCTOU), and
 * either state + history + audit all commit or none does — a failed audit
 * insert rolls the state change back instead of leaving it unaudited.
 * If the guard fails (someone else moved/edited the item first, or the
 * published URL was cleared), every statement is a no-op and the caller
 * gets "conflict" instead of silently overwriting.
 *
 * State rules and permissions are NOT re-implemented here — callers
 * validate with the pure functions in ./content-register before calling,
 * and pass the state they validated against as the expected state.
 *
 * Never import from client components.
 */

import { initDatabase, getAsyncDb } from "./db";
import type { BatchStatement } from "@bhavya/database/async-adapter";
import {
  isContentPlatform,
  isContentState,
  type ContentHistoryEntry,
  type ContentItem,
  type ContentPlatform,
  type ContentState,
  type ContentVariant,
} from "./content-register";

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

type Row = Record<string, unknown>;

function rowToVariant(row: Row): ContentVariant {
  const platform = row.platform as string;
  return {
    id: row.id as string,
    itemId: row.item_id as string,
    platform: isContentPlatform(platform) ? platform : "youtube",
    title: (row.title as string) ?? "",
    caption: (row.caption as string) ?? "",
    body: (row.body as string) ?? "",
    publishedUrl: (row.published_url as string) ?? "",
    publishedAt: (row.published_at as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function rowToItem(row: Row, variants: ContentVariant[]): ContentItem {
  const state = row.state as string;
  return {
    id: row.id as string,
    title: row.title as string,
    idea: (row.idea as string) ?? "",
    state: isContentState(state) ? state : "IDEA",
    curriculumRef: (row.curriculum_ref as string) ?? "",
    homeworkCta: (row.homework_cta as string) ?? "",
    notes: (row.notes as string) ?? "",
    createdBy: (row.created_by as string) ?? "",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    variants,
  };
}

// ─── Atomic guarded-mutation statement builders ────────────────────────────
//
// Exported (with caller-supplied ids/timestamp) so tests can execute the
// exact production statements against an in-memory sqlite database and
// simulate concurrent writers and audit-insert failures.

export interface MutationIds {
  historyId: string;
  auditId: string;
  now: string;
}

function freshIds(): MutationIds {
  return {
    historyId: generateId("ch"),
    auditId: generateId("a"),
    now: new Date().toISOString(),
  };
}

/** History row, inserted only while `guardSql` holds. Always statement 0. */
function historyStatement(
  ids: MutationIds,
  itemId: string,
  actorEmail: string,
  action: string,
  fromState: string,
  toState: string,
  detail: string,
  guardSql: string,
  guardParams: unknown[],
): BatchStatement {
  return {
    sql: `INSERT INTO content_history (id, item_id, actor_email, action, from_state, to_state, detail, created_at)
          SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ${guardSql}`,
    params: [
      ids.historyId,
      itemId,
      actorEmail,
      action,
      fromState,
      toState,
      detail,
      ids.now,
      ...guardParams,
    ],
  };
}

/** audit_events mirror, inserted only if the history row was inserted. */
function auditStatement(
  ids: MutationIds,
  itemId: string,
  actorEmail: string,
  action: string,
  fromState: string,
  toState: string,
  detail: string,
): BatchStatement {
  return {
    sql: `INSERT INTO audit_events (id, actor_id, actor_email, action, resource, resource_id, result, metadata, created_at)
          SELECT ?, NULL, ?, ?, 'content_item', ?, 'success', ?, ?
          WHERE EXISTS (SELECT 1 FROM content_history WHERE id = ?)`,
    params: [
      ids.auditId,
      actorEmail,
      `content.${action}`,
      itemId,
      JSON.stringify({ fromState, toState, detail }),
      ids.now,
      ids.historyId,
    ],
  };
}

const historyExists = `EXISTS (SELECT 1 FROM content_history WHERE id = ?)`;

export function buildTransitionStatements(
  ids: MutationIds,
  itemId: string,
  from: ContentState,
  to: ContentState,
  actorEmail: string,
): BatchStatement[] {
  // Entering PUBLISHED re-checks the URL evidence inside the transaction:
  // a variant URL cleared after the route validated must block the move.
  // (Full URL validation stays in isValidPublishedUrl at write time; this
  // is the in-transaction existence re-check, https + no credentials.)
  const publishGuard =
    to === "PUBLISHED"
      ? ` AND EXISTS (SELECT 1 FROM content_variants
                     WHERE item_id = ? AND published_url LIKE 'https://%'
                       AND published_url NOT LIKE 'https://%@%')`
      : "";
  return [
    historyStatement(
      ids,
      itemId,
      actorEmail,
      "transition",
      from,
      to,
      "",
      `EXISTS (SELECT 1 FROM content_items WHERE id = ? AND state = ?${publishGuard})`,
      publishGuard ? [itemId, from, itemId] : [itemId, from],
    ),
    {
      sql: `UPDATE content_items SET state = ?, updated_at = ?
            WHERE id = ? AND state = ? AND ${historyExists}`,
      params: [to, ids.now, itemId, from, ids.historyId],
    },
    auditStatement(ids, itemId, actorEmail, "transition", from, to, ""),
  ];
}

export interface UpdateContentItemInput {
  title?: string;
  idea?: string;
  curriculumRef?: string;
  homeworkCta?: string;
  notes?: string;
}

export function buildUpdateItemStatements(
  ids: MutationIds,
  existing: ContentItem,
  input: UpdateContentItemInput,
  actorEmail: string,
): BatchStatement[] {
  return [
    historyStatement(
      ids,
      existing.id,
      actorEmail,
      "updated",
      existing.state,
      existing.state,
      Object.keys(input).join(", "),
      `EXISTS (SELECT 1 FROM content_items WHERE id = ? AND state = ?)`,
      [existing.id, existing.state],
    ),
    {
      sql: `UPDATE content_items
            SET title = ?, idea = ?, curriculum_ref = ?, homework_cta = ?, notes = ?, updated_at = ?
            WHERE id = ? AND state = ? AND ${historyExists}`,
      params: [
        input.title ?? existing.title,
        input.idea ?? existing.idea,
        input.curriculumRef ?? existing.curriculumRef,
        input.homeworkCta ?? existing.homeworkCta,
        input.notes ?? existing.notes,
        ids.now,
        existing.id,
        existing.state,
        ids.historyId,
      ],
    },
    auditStatement(
      ids,
      existing.id,
      actorEmail,
      "updated",
      existing.state,
      existing.state,
      Object.keys(input).join(", "),
    ),
  ];
}

export interface UpsertVariantInput {
  platform: ContentPlatform;
  title?: string;
  caption?: string;
  body?: string;
  publishedUrl?: string;
}

export function buildUpsertVariantStatements(
  ids: MutationIds,
  existing: ContentItem,
  input: UpsertVariantInput,
  actorEmail: string,
  newVariantId: string,
): BatchStatement[] {
  const current = existing.variants.find((v) => v.platform === input.platform);
  const publishedUrl = input.publishedUrl ?? current?.publishedUrl ?? "";
  // published_at is set when a URL first appears and cleared if it is removed.
  const publishedAt = publishedUrl ? (current?.publishedAt ?? ids.now) : null;
  const detail = publishedUrl
    ? `${input.platform}: ${publishedUrl}`
    : `${input.platform} (unpublished)`;
  const variantStatement: BatchStatement = current
    ? {
        sql: `UPDATE content_variants
              SET title = ?, caption = ?, body = ?, published_url = ?, published_at = ?, updated_at = ?
              WHERE id = ? AND ${historyExists}`,
        params: [
          input.title ?? current.title,
          input.caption ?? current.caption,
          input.body ?? current.body,
          publishedUrl,
          publishedAt,
          ids.now,
          current.id,
          ids.historyId,
        ],
      }
    : {
        sql: `INSERT INTO content_variants (id, item_id, platform, title, caption, body, published_url, published_at, created_at, updated_at)
              SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${historyExists}`,
        params: [
          newVariantId,
          existing.id,
          input.platform,
          input.title ?? "",
          input.caption ?? "",
          input.body ?? "",
          publishedUrl,
          publishedAt,
          ids.now,
          ids.now,
          ids.historyId,
        ],
      };
  return [
    historyStatement(
      ids,
      existing.id,
      actorEmail,
      "variant_updated",
      existing.state,
      existing.state,
      detail,
      `EXISTS (SELECT 1 FROM content_items WHERE id = ? AND state = ?)`,
      [existing.id, existing.state],
    ),
    variantStatement,
    {
      sql: `UPDATE content_items SET updated_at = ?
            WHERE id = ? AND state = ? AND ${historyExists}`,
      params: [ids.now, existing.id, existing.state, ids.historyId],
    },
    auditStatement(
      ids,
      existing.id,
      actorEmail,
      "variant_updated",
      existing.state,
      existing.state,
      detail,
    ),
  ];
}

export interface CreateContentItemInput {
  title: string;
  idea?: string;
  curriculumRef?: string;
  homeworkCta?: string;
  notes?: string;
}

export function buildCreateItemStatements(
  ids: MutationIds,
  itemId: string,
  input: CreateContentItemInput,
  actorEmail: string,
): BatchStatement[] {
  return [
    {
      sql: `INSERT INTO content_items (id, title, idea, state, curriculum_ref, homework_cta, notes, created_by, created_at, updated_at)
            VALUES (?, ?, ?, 'IDEA', ?, ?, ?, ?, ?, ?)`,
      params: [
        itemId,
        input.title,
        input.idea ?? "",
        input.curriculumRef ?? "",
        input.homeworkCta ?? "",
        input.notes ?? "",
        actorEmail,
        ids.now,
        ids.now,
      ],
    },
    historyStatement(
      ids,
      itemId,
      actorEmail,
      "created",
      "",
      "IDEA",
      input.title,
      `EXISTS (SELECT 1 FROM content_items WHERE id = ?)`,
      [itemId],
    ),
    auditStatement(ids, itemId, actorEmail, "created", "", "IDEA", input.title),
  ];
}

// ─── Reads ─────────────────────────────────────────────────────────────────

export async function listContentItems(): Promise<ContentItem[]> {
  await initDatabase();
  const db = getAsyncDb();
  const items = await db.all<Row>(
    `SELECT * FROM content_items ORDER BY updated_at DESC`,
  );
  if (items.length === 0) return [];
  const variants = await db.all<Row>(
    `SELECT * FROM content_variants ORDER BY platform ASC`,
  );
  const byItem = new Map<string, ContentVariant[]>();
  for (const row of variants) {
    const variant = rowToVariant(row);
    const list = byItem.get(variant.itemId) ?? [];
    list.push(variant);
    byItem.set(variant.itemId, list);
  }
  return items.map((row) => rowToItem(row, byItem.get(row.id as string) ?? []));
}

export async function getContentItem(id: string): Promise<ContentItem | null> {
  await initDatabase();
  const db = getAsyncDb();
  const row = await db.get<Row>(`SELECT * FROM content_items WHERE id = ?`, id);
  if (!row) return null;
  const variants = await db.all<Row>(
    `SELECT * FROM content_variants WHERE item_id = ? ORDER BY platform ASC`,
    id,
  );
  return rowToItem(row, variants.map(rowToVariant));
}

export async function listContentHistory(
  itemId: string,
): Promise<ContentHistoryEntry[]> {
  await initDatabase();
  const db = getAsyncDb();
  const rows = await db.all<Row>(
    `SELECT * FROM content_history WHERE item_id = ? ORDER BY created_at DESC, id DESC`,
    itemId,
  );
  return rows.map((row) => ({
    id: row.id as string,
    itemId: row.item_id as string,
    actorEmail: (row.actor_email as string) ?? "",
    action: row.action as string,
    fromState: (row.from_state as string) ?? "",
    toState: (row.to_state as string) ?? "",
    detail: (row.detail as string) ?? "",
    createdAt: row.created_at as string,
  }));
}

// ─── Mutations ─────────────────────────────────────────────────────────────

/**
 * ok: committed. not_found: no such item. conflict: the item's state (or,
 * for PUBLISHED, its URL evidence) changed after the caller validated —
 * nothing was written; reload and re-validate.
 */
export type ContentMutationResult =
  | { status: "ok"; item: ContentItem }
  | { status: "not_found" }
  | { status: "conflict" };

async function runGuardedBatch(
  statements: BatchStatement[],
  itemId: string,
): Promise<ContentMutationResult> {
  const db = getAsyncDb();
  const results = await db.batch(statements);
  // Statement 0 is the guarded history insert: 0 rows means the guard
  // failed inside the transaction and every later statement was a no-op.
  if (results[0].rowsAffected === 0) return { status: "conflict" };
  const item = await getContentItem(itemId);
  if (!item) throw new Error("Content item vanished after mutation");
  return { status: "ok", item };
}

export async function createContentItem(
  input: CreateContentItemInput,
  actorEmail: string,
): Promise<ContentItem> {
  await initDatabase();
  const db = getAsyncDb();
  const id = generateId("content");
  await db.batch(buildCreateItemStatements(freshIds(), id, input, actorEmail));
  const item = await getContentItem(id);
  if (!item) throw new Error("Content item vanished after insert");
  return item;
}

/**
 * Edit register fields. `expectedState` is the state the caller authorised
 * the edit against (gate-state edits need approver rights); if the item
 * has since moved — e.g. staff editing while an approver approves — the
 * edit is refused as a conflict instead of landing on the approved item.
 */
export async function updateContentItem(
  id: string,
  expectedState: ContentState,
  input: UpdateContentItemInput,
  actorEmail: string,
): Promise<ContentMutationResult> {
  const existing = await getContentItem(id);
  if (!existing) return { status: "not_found" };
  if (existing.state !== expectedState) return { status: "conflict" };
  return runGuardedBatch(
    buildUpdateItemStatements(freshIds(), existing, input, actorEmail),
    id,
  );
}

/**
 * Apply a state transition. Caller must have validated it with
 * validateTransition + canTransition from ./content-register against
 * `from`; the batch re-checks `from` (and URL evidence for PUBLISHED)
 * inside the transaction.
 */
export async function transitionContentItem(
  id: string,
  from: ContentState,
  to: ContentState,
  actorEmail: string,
): Promise<ContentMutationResult> {
  const existing = await getContentItem(id);
  if (!existing) return { status: "not_found" };
  if (existing.state !== from) return { status: "conflict" };
  return runGuardedBatch(
    buildTransitionStatements(freshIds(), id, from, to, actorEmail),
    id,
  );
}

/** Create or update the single variant for (item, platform), guarded like updateContentItem. */
export async function upsertContentVariant(
  itemId: string,
  expectedState: ContentState,
  input: UpsertVariantInput,
  actorEmail: string,
): Promise<ContentMutationResult> {
  const existing = await getContentItem(itemId);
  if (!existing) return { status: "not_found" };
  if (existing.state !== expectedState) return { status: "conflict" };
  return runGuardedBatch(
    buildUpsertVariantStatements(
      freshIds(),
      existing,
      input,
      actorEmail,
      generateId("cv"),
    ),
    itemId,
  );
}
