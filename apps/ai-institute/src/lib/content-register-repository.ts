/**
 * Content OS register — database repository (server-only).
 *
 * Tables: content_items / content_variants / content_history
 * (migration ai-institute/008_content_register, applied locally and on
 * Turso through the static manifest in @bhavya/database).
 *
 * Every mutation appends a content_history row (the register's audit
 * trail) and mirrors a summary event into audit_events via
 * recordAuditEvent, matching the studio publish pattern. State rules and
 * permissions are NOT re-implemented here — callers validate with the
 * pure functions in ./content-register before calling.
 *
 * Never import from client components.
 */

import { initDatabase, getAsyncDb } from "./db";
import { recordAuditEvent } from "./audit-repository";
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

async function appendHistory(
  itemId: string,
  actorEmail: string,
  action: string,
  fromState: string,
  toState: string,
  detail: string,
): Promise<void> {
  const db = getAsyncDb();
  await db.run(
    `INSERT INTO content_history (id, item_id, actor_email, action, from_state, to_state, detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    generateId("ch"),
    itemId,
    actorEmail,
    action,
    fromState,
    toState,
    detail,
    new Date().toISOString(),
  );
  await recordAuditEvent({
    actorEmail,
    action: `content.${action}`,
    resource: "content_item",
    resourceId: itemId,
    metadata: { fromState, toState, detail },
  });
}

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

export async function getContentItem(
  id: string,
): Promise<ContentItem | null> {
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

export interface CreateContentItemInput {
  title: string;
  idea?: string;
  curriculumRef?: string;
  homeworkCta?: string;
  notes?: string;
}

export async function createContentItem(
  input: CreateContentItemInput,
  actorEmail: string,
): Promise<ContentItem> {
  await initDatabase();
  const db = getAsyncDb();
  const id = generateId("content");
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO content_items (id, title, idea, state, curriculum_ref, homework_cta, notes, created_by, created_at, updated_at)
     VALUES (?, ?, ?, 'IDEA', ?, ?, ?, ?, ?, ?)`,
    id,
    input.title,
    input.idea ?? "",
    input.curriculumRef ?? "",
    input.homeworkCta ?? "",
    input.notes ?? "",
    actorEmail,
    now,
    now,
  );
  await appendHistory(id, actorEmail, "created", "", "IDEA", input.title);
  const item = await getContentItem(id);
  if (!item) throw new Error("Content item vanished after insert");
  return item;
}

export interface UpdateContentItemInput {
  title?: string;
  idea?: string;
  curriculumRef?: string;
  homeworkCta?: string;
  notes?: string;
}

export async function updateContentItem(
  id: string,
  input: UpdateContentItemInput,
  actorEmail: string,
): Promise<ContentItem | null> {
  const existing = await getContentItem(id);
  if (!existing) return null;
  const db = getAsyncDb();
  await db.run(
    `UPDATE content_items
     SET title = ?, idea = ?, curriculum_ref = ?, homework_cta = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    input.title ?? existing.title,
    input.idea ?? existing.idea,
    input.curriculumRef ?? existing.curriculumRef,
    input.homeworkCta ?? existing.homeworkCta,
    input.notes ?? existing.notes,
    new Date().toISOString(),
    id,
  );
  await appendHistory(
    id,
    actorEmail,
    "updated",
    existing.state,
    existing.state,
    Object.keys(input).join(", "),
  );
  return getContentItem(id);
}

/**
 * Apply a state transition. Caller must have validated it with
 * validateTransition + canTransition from ./content-register.
 */
export async function transitionContentItem(
  id: string,
  to: ContentState,
  actorEmail: string,
): Promise<ContentItem | null> {
  const existing = await getContentItem(id);
  if (!existing) return null;
  const db = getAsyncDb();
  await db.run(
    `UPDATE content_items SET state = ?, updated_at = ? WHERE id = ?`,
    to,
    new Date().toISOString(),
    id,
  );
  await appendHistory(id, actorEmail, "transition", existing.state, to, "");
  return getContentItem(id);
}

export interface UpsertVariantInput {
  platform: ContentPlatform;
  title?: string;
  caption?: string;
  body?: string;
  publishedUrl?: string;
}

/** Create or update the single variant for (item, platform). */
export async function upsertContentVariant(
  itemId: string,
  input: UpsertVariantInput,
  actorEmail: string,
): Promise<ContentItem | null> {
  const existing = await getContentItem(itemId);
  if (!existing) return null;
  const db = getAsyncDb();
  const now = new Date().toISOString();
  const current = existing.variants.find((v) => v.platform === input.platform);
  const publishedUrl = input.publishedUrl ?? current?.publishedUrl ?? "";
  // published_at is set when a URL first appears and cleared if it is removed.
  const publishedAt = publishedUrl
    ? (current?.publishedAt ?? now)
    : null;
  if (current) {
    await db.run(
      `UPDATE content_variants
       SET title = ?, caption = ?, body = ?, published_url = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
      input.title ?? current.title,
      input.caption ?? current.caption,
      input.body ?? current.body,
      publishedUrl,
      publishedAt,
      now,
      current.id,
    );
  } else {
    await db.run(
      `INSERT INTO content_variants (id, item_id, platform, title, caption, body, published_url, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      generateId("cv"),
      itemId,
      input.platform,
      input.title ?? "",
      input.caption ?? "",
      input.body ?? "",
      publishedUrl,
      publishedAt,
      now,
      now,
    );
  }
  await db.run(
    `UPDATE content_items SET updated_at = ? WHERE id = ?`,
    now,
    itemId,
  );
  await appendHistory(
    itemId,
    actorEmail,
    "variant_updated",
    existing.state,
    existing.state,
    publishedUrl
      ? `${input.platform}: ${publishedUrl}`
      : `${input.platform} (unpublished)`,
  );
  return getContentItem(itemId);
}
