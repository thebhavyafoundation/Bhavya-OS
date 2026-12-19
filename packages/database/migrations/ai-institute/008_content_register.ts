import type { Migration } from "../../src/migrate";

/**
 * Content OS slice 1 — content register (draft PR #95 spec).
 *
 * One content item (an idea) moves through
 * IDEA → RESEARCH → DRAFT → REVIEW → APPROVED → PUBLISHED, holds one
 * variant per platform, and records the final published URL per variant.
 * `content_history` is the append-only audit trail for the register
 * (who moved/edited what, when). No scheduler, no posting API: posts are
 * made manually, then the URL is entered here.
 *
 * Week 1 seed: one idea with platform variants, seeded DRAFT and
 * unpublished (no URLs) because the manifesto wording is not yet
 * founder-approved and nothing has been posted. INSERT OR IGNORE with
 * fixed ids makes the seed idempotent and ensures later founder edits
 * are never overwritten by a re-run.
 */
export const migration: Migration = {
  id: "008_content_register",
  name: "Content OS register — content_items, content_variants, content_history + Week 1 draft seed",
  up: `
CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  idea TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'IDEA'
    CHECK (state IN ('IDEA', 'RESEARCH', 'DRAFT', 'REVIEW', 'APPROVED', 'PUBLISHED')),
  curriculum_ref TEXT NOT NULL DEFAULT '',
  homework_cta TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_content_items_state ON content_items(state);
CREATE INDEX IF NOT EXISTS idx_content_items_updated ON content_items(updated_at);

CREATE TABLE IF NOT EXISTS content_variants (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  platform TEXT NOT NULL
    CHECK (platform IN ('youtube', 'instagram', 'facebook', 'linkedin', 'reddit', 'whatsapp')),
  title TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  published_url TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (item_id) REFERENCES content_items(id) ON DELETE CASCADE,
  UNIQUE (item_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_content_variants_item ON content_variants(item_id);
CREATE INDEX IF NOT EXISTS idx_content_variants_platform ON content_variants(platform);

-- Append-only audit history for the register; never updated or deleted
-- by application code.
CREATE TABLE IF NOT EXISTS content_history (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  from_state TEXT NOT NULL DEFAULT '',
  to_state TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (item_id) REFERENCES content_items(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_content_history_item ON content_history(item_id);
CREATE INDEX IF NOT EXISTS idx_content_history_created ON content_history(created_at);

-- Week 1 seed: DRAFT / unpublished, manifesto NOT founder-approved.
INSERT OR IGNORE INTO content_items
  (id, title, idea, state, curriculum_ref, homework_cta, notes, created_by)
VALUES (
  'content-week1-sahi-sawal',
  'Week 1 — AI seekhna sahi sawal se shuru hota hai',
  'AI seekhna tool se nahi, sahi sawal se shuru hota hai (Context → Task → Format → Check).',
  'DRAFT',
  '',
  'Homework: apne ek real kaam ke liye Context → Task → Format → Check likh kar comment/reply mein bhejo.',
  'Draft / unpublished. Manifesto wording is NOT founder-approved yet; nothing may be posted until approval. Seeded from the Week 1 content pack.',
  'seed:week1'
);

INSERT OR IGNORE INTO content_variants (id, item_id, platform, title, caption, body, published_url)
VALUES
  ('content-week1-sahi-sawal-youtube',   'content-week1-sahi-sawal', 'youtube',   'AI seekhna sahi sawal se shuru hota hai', '', 'Anchor video cut — draft, unpublished.', ''),
  ('content-week1-sahi-sawal-instagram', 'content-week1-sahi-sawal', 'instagram', 'AI seekhna sahi sawal se shuru hota hai', '', 'Reel cut — draft, unpublished.', ''),
  ('content-week1-sahi-sawal-facebook',  'content-week1-sahi-sawal', 'facebook',  'AI seekhna sahi sawal se shuru hota hai', '', 'Facebook cut — draft, unpublished.', ''),
  ('content-week1-sahi-sawal-linkedin',  'content-week1-sahi-sawal', 'linkedin',  'AI seekhna sahi sawal se shuru hota hai', '', 'LinkedIn cut — draft, unpublished.', ''),
  ('content-week1-sahi-sawal-reddit',    'content-week1-sahi-sawal', 'reddit',    'AI seekhna sahi sawal se shuru hota hai', '', 'Reddit cut — draft, unpublished.', ''),
  ('content-week1-sahi-sawal-whatsapp',  'content-week1-sahi-sawal', 'whatsapp',  'AI seekhna sahi sawal se shuru hota hai', '', 'WhatsApp opt-in message — draft, unpublished.', '');

INSERT OR IGNORE INTO content_history (id, item_id, actor_email, action, from_state, to_state, detail)
VALUES (
  'content-week1-sahi-sawal-seed',
  'content-week1-sahi-sawal',
  'seed:week1',
  'seeded',
  '',
  'DRAFT',
  'Seeded from Week 1 content pack. Draft/unpublished; manifesto unapproved.'
);
`,
  down: `
DROP TABLE IF EXISTS content_history;
DROP TABLE IF EXISTS content_variants;
DROP TABLE IF EXISTS content_items;
`,
};
