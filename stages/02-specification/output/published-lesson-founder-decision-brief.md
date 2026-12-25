---
type: founder-decision-brief
status: draft — pending founder decision
owner: Manohar (Founder, sole approver); drafted by Muse
date: 2026-12-19
spec-ref: stages/02-specification/output/published-lesson-pipeline-reasons-canvas.md (draft PR #104, branch docs/stage02-spec-option-a)
baseline: master 25b4b55
---

# Founder Decision Brief: Published-Lesson Pipeline (Stage 02, Option A)

**Decision needed from Manohar.** This brief distils the 785-line REASONS
canvas in draft PR #104 into the choices only the founder can make. Nothing
here is approved or implemented. Labels follow the canvas:
[VERIFIED] inspected in repo · [RECOMMENDATION] proposed · [BLOCKED]
founder-only input · [UNVERIFIED] live state not checked.

## The bottleneck in one line

[VERIFIED] 86 curriculum modules are catalogued, 5 lessons are published,
and three different mechanisms all call their output a "published lesson"
with three different gates. There is no single gated path from catalogued
module to published, reviewed lesson. That path — not more content, not a
new platform — is what Option A defines.

## The three published-lesson mechanisms today

| # | Mechanism | Publish act today | Gate | Counted where |
| --- | --- | --- | --- | --- |
| 1 | **Curriculum (static)** — `catalog.generated.ts` + `junior.ts` (86 modules) → `lesson-content.ts` (10 entries) → `lesson-registry.ts:MODULE_LESSON_MAP` (5 lessons in 3 modules) | Edit registry + merge PR | Founder merge; CI. Review state recorded per lesson (all 5: content/subject "pending", accessibility "reviewed" 2026-11-12) | `data/curriculum/index.ts` getters — but the homepage derives counts from a *different* registry (`ai-module-registry.ts` + `lib/curriculum/lessons.ts`), so two sources can drift |
| 2 | **Academy (static)** — `academy-courses.ts` / `academy-lessons.ts`, 10 courses / 87 authored lessons, integrity-tested | Edit data + merge PR | Founder merge; CI | `/courses`, `/knowledge/academy`. A separate taxonomy from the 86-module curriculum — real content, different corpus |
| 3 | **Studio (database)** — `studio_lessons` table, status `draft\|ready\|published`; `POST /api/studio/lessons/[id]/publish` (`CONTENT_MANAGEMENT_ROLES`), public read via `GET /api/academy/published` with assessment/teacher-guide/workbook stripped by `public-projection.ts` | Authenticated API call at runtime | Role check only — **no review gate, no module mapping, no registry entry** | Academy surface (30s client cache); not curriculum counts. Live contents [UNVERIFIED] |

The risk is conflation: a Studio-published or Academy lesson counted as a
curriculum lesson inflates the one number the homepage uses to stay honest
(catalogued ≠ published ≠ reviewed).

## Canonical workflow proposed (Option A) [RECOMMENDATION]

One pipeline, reusing what exists, ₹0, no new app/package/service/API:

```text
catalogued ──► authored ──► in-review ──► published ──► reviewed
(registry)     (LessonContent   (human      (MODULE_LESSON_MAP   (review.content
                in a PR)         reviewer)   entry + founder-     + subject +
                                             approved merge +     accessibility all
                                             Cloudflare deploy)   "reviewed" + date)
```

- **Curriculum publication lives in git.** The `MODULE_LESSON_MAP` edit in
  a founder-approved PR is the publish act; git history is the audit log
  for publish / unpublish / review sign-off. No app role — including
  admin — can publish a curriculum lesson at runtime; no DB edit, seed
  script, or dashboard toggle counts.
- **One count source.** Homepage, `/curriculum`, module pages, and any
  `/os` overview derive catalogued/published/reviewed from the same
  functions; an integrity test fails if surfaces disagree.
- **Academy stays Academy** — counted as Academy lessons, never added to
  curriculum counts, labelled by corpus wherever shown.
- **Studio stays a draft/authoring tool.** A Studio lesson becomes a
  curriculum lesson only by being authored into `lesson-content.ts` +
  registry through a PR. Its existing website-publish (Academy
  projection) is unchanged but must never be labelled "curriculum".
- **Review honesty.** Publishing with review "pending" is allowed only if
  visibly labelled; "reviewed" is a separate count. An agent never sets
  its own work to reviewed; AI assistance is disclosed in the PR; every
  citation must resolve to a source the human reviewer checked.
- **Content OS joins by reference, never copy** (draft PR #99, if merged):
  `curriculumRef` links a post to a lesson; Content OS "posted" (platform
  URL exists) is never conflated with curriculum "published lesson".
  Posting remains founder-approved external communication, every time.

Phasing: Phase 0 founder gates (this decision, "gate set", login test) →
Phase 1 pipeline contract (one count source, gates T1–T8/T10, canonical
route + redirects, review labelling; **no new lessons yet**) → Phase 2
authoring loop (one lesson PR at a time; ≥1 new lesson end-to-end) →
Phase 3 consolidation only under separate decisions (Academy↔curriculum
unification, Studio export-to-PR, second-registry retirement, Option B
domain ownership).

## Migration risks

| Risk | Why it bites | Mitigation in the spec |
| --- | --- | --- |
| Catalogue mistaken for curriculum (86 vs 5) | The central honesty risk; homepage already fights it | Binary definitions (§1.2 canvas), separate reviewed count, review-pending labelling, claims/no-fake-numbers tests extended to lesson copy |
| Count drift | Two count sources today [VERIFIED] | Phase 1 single derivation + test T4 asserting equal values across surfaces |
| "Pending review" becomes permanent | All 5 published lessons are content/subject review-pending; no reviewer pipeline verified | Reviewed count shown separately; agent never self-reviews; founder decision Q4 below |
| Studio/Academy miscounted as curriculum | Three meanings of "published" | §4.2 boundaries + UI corpus labelling; Studio output never labelled curriculum |
| Merge = production deploy; deploy does not wait for CI | A lesson merge is a live deploy [VERIFIED workflow] | Merge only all-green, one PR at a time, smoke homepage/`/curriculum`/one lesson, revert on degradation, stop after two reverts; no lesson merges before "gate set" |
| Auth surfaces assumed settled | Admin-bootstrap endpoint + self-assignable OS roles on master; production state [UNVERIFIED] | Security fix (draft PR #96) before any `/os` pipeline visibility; founder login test as evidence; no pipeline status on tools-gated surfaces until then |
| Silent-zero stats mislead | `/api/knowledge/stats` returns all-zero on error; `academy-published.ts` returns `[]` on failure [VERIFIED] | Failed read = explicit unknown, never 0; fence `knowledge/stats` from pipeline counts in Phase 1 |
| Route duplication | Two curriculum route trees exist (`/curriculum/levels/...` and `/curriculum/modules/...`) | One canonical tree + redirects (founder pick Q3); no published lesson 404s (T8) |
| AI-fabricated citations/content | Authoring will be agent-assisted | Disclosure in PR, human reviewer owns accuracy, unverifiable citation is deleted not softened |
| Scope creep into Option B/C | Architecture consolidation is tempting inventory | Explicit exclusions; Phase 3 each needs its own Stage 01/02 pass and founder authorisation |
| Rollback asymmetry | Worker rollback does not roll back Turso | Phase 1 touches no DB; unpublish = registry-entry removal PR + redirect; future migrations additive with old-code compatibility |

Cost: Phase 1 is ₹0 — static registry, existing GitHub Actions CI,
existing Cloudflare Worker, existing Turso/libSQL. No new dependency, env
var, or account. Page weight is treated as a budget for low-bandwidth
learners (text-first, diagram text alternatives, no required 3D assets).

## Acceptance criteria (binary)

From canvas §1.2 and §11 (T1–T10). Phase 1 is done only when all hold:

- [ ] "Published" ⟺ reachable at the canonical route, in the single
      registry, with the full reading frame (outcome, attributed sources,
      review state, next step). "Reviewed" ⟺ all three review fields
      "reviewed" with a real `reviewedOn` date.
- [ ] Homepage / `/curriculum` / module pages / `/os` show identical
      catalogued/published/reviewed numbers from one derivation (T4).
- [ ] Publishing needs nothing outside: author → CI gates → founder PR
      merge → deploy. Registry integrity, reading-frame completeness,
      review honesty, visual text alternatives, and quiz feedback are
      asserted by tests T1–T6; claims/no-fake-numbers cover lesson copy
      (T7); canonical route resolves for every published lesson (T8);
      Studio auth matrix 401/403/allowed (T9, depends on #96);
      lint + typecheck + full tests + OpenNext build green (T10).
- [ ] The 5 current lessons either complete content+subject review or
      stay visibly review-pending wherever counts show (Q4).
- [ ] Manual founder check once per phase: open a newly published lesson
      on a phone on a slow connection; outcome/sources/review/next-step
      visible, diagram readable as text, homepage counts match.
- [ ] Zero new recurring cost, zero new dependencies.

## Decision needed [BLOCKED — founder only]

Bundled so it can be answered in one reply. Recommendation first:

1. **Q1 — Approve Option A** as the Stage 02 output, amend specific
   dimensions, or redirect to Option B (domain-ownership restructure) /
   C (whole-mission spec)? *[RECOMMENDATION: approve A; B/C are inventory
   until the pipeline proves itself with real lessons.]*
2. **Q2 — Single count source:** `data/curriculum/index.ts` catalogue
   survives and `ai-module-registry.ts` is frozen/labelled, or the
   reverse? *[RECOMMENDATION: `index.ts` — it owns the publish act.]*
3. **Q3 — Canonical route tree:** `/curriculum/levels/[level]/[module]/…`
   or `/curriculum/modules/[moduleId]/…` (other redirects)? Academy entry
   stays `/knowledge/academy` + `/courses`, or create `/academy`?
4. **Q4 — Review gate:** must the 5 published lessons complete
   content+subject review before more publish, or publish-with-visible-
   pending? Who is the subject reviewer? *[RECOMMENDATION:
   publish-with-visible-pending; blocking stalls the bottleneck, silent
   publishing is the honesty failure.]*
5. **Q5 — Target:** any numeric published-lesson target/date, or is the
   loop itself the commitment? Which modules are authored next?
   *[RECOMMENDATION: no invented number; next modules by prerequisites
   already satisfied.]*
6. **Q6 — Founder login test** (landing URL + role + error text only) —
   settles bootstrap live-vs-latent and whether Studio has live content.
7. **Q7 — Claims wording** (registered trust / 80G / WCAG / Digital
   Library status) — blocks public copy changes beyond count labelling,
   not the pipeline mechanics.

Also still gating everything: **"gate set"** (master CI branch protection
+ production-environment reviewers). No merges — lesson or otherwise —
before it, because merge to `master` is a production deploy.

## What happens on approval

Phase 1 implementation PRs (small, green, one gate at a time) in the
existing merge sequence — this brief and the canvas do not jump the
#85–#104 queue. On rejection/redirect, the canvas is amended or replaced;
no code has been written against it, so the cost of saying no is zero.
