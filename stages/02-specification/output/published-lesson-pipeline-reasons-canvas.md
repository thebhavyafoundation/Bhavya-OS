---
type: reasons-canvas
status: draft
owner: Manohar (Founder, sole approver); drafted by Muse
date: 2026-12-19
task-id: stage-02-option-a-published-lesson-pipeline
spec-ref: stages/02-specification/output/published-lesson-pipeline-reasons-canvas.md
rfc-ref: none — no Knowledge RFC exists in rfcs/ (0001 Volunteer, 0002 Forest GIS, 0003 AI Gateway, 0014 ICM)
input: stages/01-discovery/output/knowledge-ai-institute-discovery-report.md (branch ops/icm-stage01-knowledge, draft PR #92, checkpoint pending founder review)
baseline: master 25b4b55
---

# Stage 02 Specification (Option A): Published-Lesson Pipeline — REASONS Canvas

**Checkpoint: PENDING FOUNDER REVIEW.** Per `stages/02-specification/CONTEXT.md`,
this canvas is presented after drafting; the founder approves, requests changes
to specific dimensions, or rejects/redirects. Nothing here is approved,
implemented, or merged. Draft PR only; founder checkpoint pending, nothing approved or merged.

**Labels:** [VERIFIED] inspected in repo at master `25b4b55` (or named unmerged
branch) · [DOCS-ONLY] claimed in docs · [UNVERIFIED] runtime/live state not
checked here · [RECOMMENDATION] proposed by this spec · [BLOCKED] founder-only
input. No students, enrolment, impact, partnership, lab, or funding figures are
claimed; none were verified.

**REASONS mapping** (`_templates/reasons-canvas.md`,
`stages/02-specification/references/reasons-canvas-guide.md`): §1–3 = R
Requirements · §4 = E Entities + A Approach · §5–7 = S Structure + O Operations ·
§8–9 = N Norms + S Safeguards · §10–15 = operations/verification/deployment
detail the Stage 02 contract requires to be verifiable. Anti-slop Tier 2 check is
in §8.4.

**The bottleneck in one line:** [VERIFIED] 86 curriculum modules are catalogued
and 5 lessons are published (Stage 01 report; `registry.test.ts` asserts 86,
`MODULE_LESSON_MAP` maps 5). There is no defined, gated path by which a
catalogued module becomes a published, reviewed lesson — and two disconnected
publishing mechanisms already exist (static registry vs Studio DB, §4.1). This
spec defines that path and nothing else.

---

## 1. Objectives and success criteria

### 1.1 Objectives

1. Define one canonical, auditable pipeline: **catalogued → authored →
   in-review → published → reviewed**, with explicit gates at each transition,
   so "published" and "reviewed" are never blurred with "catalogued"
   (vocabulary already on the homepage, `WhereWeStand.tsx`).
2. Make every public count (catalogued / published / reviewed) derive from one
   registry at render/build time, with a test that fails if any surface
   disagrees. [VERIFIED] Today at least two count sources exist:
   `src/data/curriculum/index.ts` (`getTotalModules()`, `LESSONS`) and
   `WhereWeStand.tsx`, which imports `aiModules` from
   `src/data/curriculum/ai-module-registry.ts` plus `getModuleLessonCounts()`
   from `src/lib/curriculum/lessons.ts`.
3. Grow published lessons beyond 5 by a repeatable, low-cost authoring loop a
   single founder (plus agents) can run — no new infrastructure, no paid
   service, no new app.
4. Produce the first founder-approved, measurable acceptance criteria for the
   Knowledge mission (absent today [VERIFIED], Stage 01).

### 1.2 Success criteria (binary, measurable)

- [ ] A lesson counts as **published** iff it is reachable at a canonical
      curriculum route, appears in the single published-lesson registry, and
      carries the full reading frame (`LessonDetail`: outcome, sources with
      attribution, review state, next step — `src/data/curriculum/types.ts`).
- [ ] A lesson counts as **reviewed** iff `review.content`,
      `review.subject`, and `review.accessibility` are all `"reviewed"` with a
      `reviewedOn` date recorded when the review actually happened
      (`LessonReview` in `types.ts`). `"pending"` remains the honest default.
- [ ] Homepage, `/curriculum`, module pages, and any `/os` overview show
      identical catalogued/published/reviewed numbers, all derived from the
      same functions; an integrity test asserts this (extends existing
      `src/lib/__tests__/curriculum-integrity.test.ts` /
      `no-fake-numbers.test.ts` patterns).
- [ ] Publishing a lesson requires no step outside: author content → pass the
      §11 gates in CI → founder-approved PR merge to `master` → Cloudflare
      deploy (§12). No manual DB edit, no seed script, no dashboard toggle can
      make a curriculum lesson "published".
- [ ] The 5 currently published lessons either complete content+subject review
      or remain visibly labelled review-pending wherever counts are shown
      (founder decision, §15 Q4). [VERIFIED] All 5 currently record content
      "pending", subject "pending", accessibility "reviewed" (2026-11-12) in
      `src/data/lesson-content.ts` per Stage 01.
- [ ] Zero new recurring cost and zero new dependencies (§13); CI
      (`.github/workflows/ci.yml`) and OpenNext build verification stay green.

Non-goals are §3.2. A numeric target for published lessons (e.g. "N by date")
is a founder decision (§15), not asserted here — inventing one would repeat the
catalogue-as-curriculum error.

---

## 2. User journeys (learner, author/reviewer, founder)

Personas are limited to roles that exist in `src/lib/roles.ts` (`student`,
`builder`, `researcher`, `volunteer`, `donor`, `mentor`, `educator`, `admin`,
`instructor`, `trustee`, `staff`). No learner counts are claimed.

### 2.1 Learner (public / `student`) — [VERIFIED surfaces, proposed guarantees]

1. Lands on `/` and sees honest counts with definitions (catalogued ≠
   published ≠ reviewed) — `src/components/home/WhereWeStand.tsx`.
2. Browses `/curriculum` → `/curriculum/levels/[level]` →
   `/curriculum/levels/[level]/[module]`; a catalogued-but-unpublished module
   shows outcomes/prerequisites and an explicit "lessons not yet published"
   state, never a dead link or placeholder lesson. (A parallel
   `/curriculum/modules/[moduleId]/...` route tree also exists [VERIFIED];
   canonicalising one tree is §4.3/§15.)
3. Opens a published lesson at
   `/curriculum/levels/[level]/[module]/lessons/[lessonId]`: outcome first,
   blocks (prose / visual with text alternative / interactive / quiz /
   guided-example / experiment / project per `LessonBlock` in `types.ts`),
   sources with attribution, review state, next step.
4. On a low-bandwidth phone the lesson is readable without heavy assets:
   diagrams have visible text equivalents (`DiagramSpec.textAlternative`,
   rendered as `<desc>` + "Read this diagram as text"); no lesson requires a
   `.glb`/3D asset to be understood. [VERIFIED] The second 86-module registry
   references `[to-be-downloaded].glb` assets (roadmap report §3) — such
   assets must never gate a published lesson.

### 2.2 Author / reviewer (`educator` / `instructor`, agent-assisted)

1. Picks a catalogued module from the registry
   (`src/data/curriculum/catalog.generated.ts` + `junior.ts`, via
   `index.ts:getAllModules()`); prerequisites and objectives are already
   recorded there.
2. Authors a `LessonContent` entry (`src/data/lesson-content.ts` shape:
   objectives, visualExplanation, optional visual/guidedExample, codeExample,
   lab, quiz with wrong-answer feedback, assignment, miniProject,
   researchReferences, misconceptions, revisionSummary) in a branch/PR.
   AI assistance, if used, follows §9 attribution rules.
3. Registers it in `MODULE_LESSON_MAP`
   (`src/data/curriculum/lesson-registry.ts`) — this single edit is the
   publish act, reviewable in the PR diff.
4. Reviewer (human) checks content, subject accuracy, accessibility; only
   then are `review.*` fields set to `"reviewed"` with `reviewedOn`. An agent
   must never set its own work to reviewed (§8).
5. CI gates (§11) pass; founder merges; deploy publishes; counts update
   everywhere automatically because they are derived.

### 2.3 Founder (Manohar, `admin`, sole approver)

1. Approves/rejects this canvas at the Stage 02 checkpoint; picks the §15
   decisions (canonical route tree, review-before-more-publishing, numeric
   target if any).
2. Reviews lesson PRs as the human approval gate (institutional cycle:
   Research → Knowledge Package → Proposal → Review → Approval → Publication,
   no skipping, never automated — `docs/constitution/02-BHAVYA-OS-CONSTITUTION.md`
   Art. 4, cited in Stage 01).
3. Sees pipeline state without asking an agent: published/reviewed counts and
   per-module gaps derived from the registry (existing `/os/knowledge` route,
   roles admin/trustee/staff/educator in `src/lib/route-policy.ts`; the
   truthful-overview work on unmerged branch `feat/os-truthful-overview` /
   PR #97 is the pattern — [UNVERIFIED] until merged).
4. Unpublishes by reverting the registry entry in a PR (§12.3) — same gate,
   same audit trail (git history), no DB surgery.

---

## 3. Scope and exclusions

### 3.1 IN scope

- The definition, gates, registry contract, and count derivation for
  curriculum published lessons in canonical `apps/ai-institute`.
- Reconciling the two existing count sources into one (§4.3) and naming the
  canonical curriculum route tree.
- The relationship (not merger) between curriculum lessons, Academy courses
  (`src/data/academy-courses.ts`, `academy-lessons.ts` — [VERIFIED] 10
  courses / 87 authored lessons per roadmap report), and Studio-published
  lessons (§4.1), so each is counted only as what it is.
- Review-state semantics and who may set them; source attribution (§9).
- Tests/CI gates that make the above enforceable (§11).

### 3.2 OUT of scope (explicit exclusions)

- Forest, Heritage, Community missions (planning status,
  `src/data/mission-profiles.ts`); physical AI Labs and Digital Library as
  institutions (Next/Later in the same file — routes existing does not make
  them exist).
- Domain-ownership restructure (Stage 01 Option B): creating
  `packages/knowledge|curriculum|academy` (documented in
  `docs/architecture/DOMAIN_OWNERSHIP.md`, absent on master [VERIFIED]) or
  rewriting that doc. This spec works inside `apps/ai-institute/src/data/` +
  `src/lib/` where the logic actually lives; Option B remains a separate
  founder-authorised architecture decision.
- Whole-mission specification (Option C), satellite apps (`apps/github-os`,
  `admin`, `docs`, `ioc`, `social-os`, `design-system`,
  `bhavya-intelligence-network` — undeployed [VERIFIED]), and the ~30
  unimported packages.
- New LMS features: enrolment, certificates, progress model unification
  ([VERIFIED] progress is split localStorage×2 + backend), coding-lab
  execution runtime (6 labs are dead data), simulations, mentor/tutor AI.
- Public-claims wording (registered trust / 80G / WCAG / Digital Library
  "available" vs Later) and the admin-bootstrap endpoint — separately tracked,
  founder-gated; this spec only must not assume them settled (§6, §15).
- Content OS posting/scheduling and GitHub write automation (§7, §8 define
  boundaries only).
- Any deletion of the second registry, Academy data, or Studio code in this
  stage; freeze/label first, delete in small green PRs with founder approval
  (roadmap report §7 rule).

---

## 4. Architecture and boundaries

### 4.1 Current state [VERIFIED at master 25b4b55]

| Path | Mechanism | Publish act | Counted where |
| --- | --- | --- | --- |
| Curriculum (static) | `catalog.generated.ts` + `junior.ts` (86 modules) → `lesson-content.ts` (10 entries) → `lesson-registry.ts:MODULE_LESSON_MAP` (5 lessons, 3 modules: `l0-m1`×3, `l4-m1`, `l0-m7`) → `LESSONS` | Edit registry + merge | `index.ts` getters; homepage via a *different* registry (`ai-module-registry.ts` + `lib/curriculum/lessons.ts`) |
| Academy (static) | `academy-courses.ts` / `academy-lessons.ts` (10 courses, 87 lessons, all published, integrity-tested) | Edit data + merge | `/courses`, `/knowledge/academy` (no `/academy` page exists [VERIFIED]) |
| Studio (DB) | `studio_lessons` table (`src/lib/studio/db.ts`), status `draft\|ready\|published` (`src/lib/studio/types.ts`); `POST /api/studio/lessons/[id]/publish` with `target: "website"\|"draft"`; public read via `GET /api/academy/published` → `projectLessons()` stripping assessment/teacherGuide/workbook (`src/lib/public-projection.ts`) | Authenticated API call, `CONTENT_MANAGEMENT_ROLES` | Academy surface via `src/lib/academy-published.ts` (30s client cache); **not** curriculum counts |

Boundary problem: three things called "published lesson" with three gates.
Studio publish has no review gate, no module mapping, and no registry entry;
Academy lessons are real authored content but a separate taxonomy from the
86-module curriculum; curriculum counts have two sources. Any spec that
ignores this invents a fourth system.

### 4.2 Target architecture [RECOMMENDATION]

One canonical pipeline, reusing what exists; no new package, app, or service:

```text
Catalogue (existing)          Authoring (existing shape)        Gate (new contract, §11)
catalog.generated.ts    ──►   lesson-content.ts entry     ──►   CI integrity + review-state
junior.ts (86 modules)        + LessonDetail reading frame      + attribution + a11y checks
        │                               │                                │
        └──────────────►  MODULE_LESSON_MAP entry  ◄─────────────────────┘
                          (lesson-registry.ts — the publish act)
                                        │
                     founder-approved PR merge to master (§7)
                                        │
                     deploy-cloudflare.yml → Cloudflare Worker (§12)
                                        │
        derived counts (one module) ──► homepage / curriculum / module / os
```

- **Canonical source of truth for curriculum publication:**
  `apps/ai-institute/src/data/curriculum/` (`index.ts` getters over
  `catalog.generated.ts`, `junior.ts`, `lesson-registry.ts`). Git history is
  the audit log for publish/unpublish/review transitions.
- **Academy stays Academy.** Its 87 lessons are counted as Academy lessons,
  never added to curriculum published counts. Unifying taxonomies is a later
  phase (§14 Phase 3) requiring its own founder decision; until then both
  surfaces label which corpus they count.
- **Studio stays a draft/authoring tool**, not a curriculum publisher. A
  Studio lesson becomes a curriculum lesson only by being authored into
  `lesson-content.ts` + registry through a PR. Studio's existing
  website-publish path (Academy projection) is unchanged by this spec, but
  its output must not be labelled "curriculum" anywhere. [RECOMMENDATION]
  Long-term, Studio could export a PR-ready `LessonContent` draft; that is
  Phase 3, not assumed here.
- **Entities** (E dimension; all types exist unless marked proposed):

```mermaid
classDiagram
    class CatalogModule { +id +level +title +objectives +prerequisites }
    class LessonContent { +id +title +objectives +quiz +lab +researchReferences +review? }
    class Lesson { +id +moduleId +band +blocks +detail }
    class LessonDetail { +outcome +sources +review +nextStep }
    class LessonReview { +content +subject +accessibility +reviewedOn? }
    class LessonSource { +citation +attribution }
    class AcademyCourse { +id +status +modules }
    class StudioLesson { +id +status +courseId }
    CatalogModule "1" --> "0..*" Lesson : MODULE_LESSON_MAP
    LessonContent --> Lesson : toLesson() in lesson-registry.ts
    Lesson --> LessonDetail
    LessonDetail --> LessonReview
    LessonDetail --> "1..*" LessonSource
    StudioLesson ..> LessonContent : promotion via PR only (proposed)
```

| Entity | Purpose | Key fields | Source file |
| --- | --- | --- | --- |
| `CatalogModule` / `CurriculumModule` | Catalogued module (outcomes recorded, lessons may not exist) | id, level, objectives, prerequisites, difficulty, duration | `data/curriculum/types.ts`, `catalog.generated.ts`, `junior.ts` |
| `LessonContent` | Authored lesson body before registration | id, objectives, visualExplanation, quiz, lab, assignment, researchReferences, review? | `data/lesson-content.ts` |
| `Lesson` + `LessonBlock[]` | Renderable published lesson | id (`<moduleId>-l<n>`), moduleId, band, blocks, detail | `data/curriculum/types.ts`, built by `lesson-registry.ts:toLesson()` |
| `LessonDetail` / `LessonReview` / `LessonSource` | Reading frame: outcome, sources+attribution, review state, next step | see §1.2 | `data/curriculum/types.ts` |
| `ConceptVisualEntry` | Visual provenance/medium/review per concept | — | `data/curriculum/visual-inventory.ts` (extends schema; `lessonContent.visual` stays runtime source) |
| Academy `Course` | Separate static corpus | status draft\|ready\|published, modules | `data/academy-courses.ts` |
| Studio `Lesson` | DB draft authoring | status draft\|ready\|published, courseId, sections | `lib/studio/types.ts`, `lib/studio/db.ts` |

### 4.3 Decisions this spec makes (trade-offs, ≥2 options each)

| Decision | Chosen [RECOMMENDATION] | Rejected | Reason |
| --- | --- | --- | --- |
| Where publication lives | Static registry in git (`lesson-registry.ts`) | DB flag via Studio/API as curriculum publish | Git gives review, diff, revert, CI gates, ₹0; DB publish today has no review gate or module mapping and is [UNVERIFIED] live |
| Count source | One derivation module consumed by homepage + curriculum + OS | Keep `ai-module-registry.ts` counts on homepage, `index.ts` elsewhere | Two sources for one number will drift; Stage 01/roadmap flag three parallel taxonomies. Which registry survives is §15 Q2 — spec requires one, founder picks |
| Canonical lesson route | One of `/curriculum/levels/[level]/[module]/lessons/[lessonId]` vs `/curriculum/modules/[moduleId]/lessons/[lessonId]`; other redirects | Keep both trees | One concept → one route (`CANONICAL_ROUTE_MAP.md`); duplicates split SEO/progress. Founder pick §15 Q3 |
| Review gate timing | Publish allowed with review "pending" **if visibly labelled**; "reviewed" count separate | Block all publishing until subject review exists; or publish silently | Blocking stalls the bottleneck (no reviewer pipeline verified); silent publishing is the honesty failure. Founder may tighten (§15 Q4) |
| New package for pipeline | None; logic in `apps/ai-institute/src/data/curriculum/` + `src/lib/curriculum/` | Create `packages/curriculum` now | That is Option B (architecture consolidation, needs explicit human authorisation); smallest viable change (anti-slop R-A1/R-A4) |

Architecture impact: packages affected — none created; `apps/ai-institute`
only. Routes affected — curriculum tree canonicalisation + redirects.
Contracts affected — none in `contracts/` (only `contracts/knowledge-graph/`
exists nearby [VERIFIED]). Database changes — none in Phase 1 (§5.2).

---

## 5. API and database

### 5.1 API surface

Phase 1 adds **no new API route** [RECOMMENDATION]. Published curriculum
lessons are static data rendered by existing page routes; counts are derived
in-process. Existing relevant routes, unchanged except as noted:

| Route | Today [VERIFIED] | This spec |
| --- | --- | --- |
| `GET /api/academy/published` | Public; `dbListLessons({status:"published"})` → `projectLessons()` strips assessment/teacherGuide/workbook; on error returns `[]` with 500 | Keep projection guarantee; error must stay distinguishable from "zero published" (500 + empty is the current contract — do not degrade to 200/[]) |
| `POST /api/studio/lessons/[id]/publish` | Auth + `CONTENT_MANAGEMENT_ROLES`; `target:"website"` sets status/publishedAt, records evidence (`institutional-evidence.ts`, idempotency key), metrics, audit event; `target:"draft"` reverts | Unchanged; explicitly **not** a curriculum publish (§4.2). Audit asymmetry noted: draft-revert records evidence but no audit event — fix opportunistically in Phase 2, with test |
| `GET /api/knowledge/stats` | [VERIFIED] `totalKos` counts KO JSON under a `bhavya-ai-lab/` path; returns all-zero on any error | Must not feed any published-lesson count; silent-zero is a named risk (Stage 01). Fix or fence before any OS overview consumes it (§10) |
| Studio CRUD `/api/studio/{courses,lessons,knowledge}` (+ `[id]`, `assessment`, `guide`, `workbook`) | Real CRUD over `studio_*` tables | Unchanged |

If a later phase needs a machine-readable pipeline status (e.g. for
`/os/knowledge`), it must be a read-only projection of the same derivation
functions — never a second store. Interface (proposed, Phase 2):

```typescript
// Proposed: src/lib/curriculum/pipeline-status.ts (pure, no DB, no Next imports —
// pattern follows unmerged content-register.ts domain-module style)
export interface PipelineStatus {
  cataloguedModules: number;
  publishedLessons: number;
  publishedModules: number;
  reviewedLessons: number; // all three review fields "reviewed"
  reviewPendingLessons: number;
  perModule: Array<{ moduleId: string; level: string; publishedLessonIds: string[] }>;
}
export function getPipelineStatus(): PipelineStatus; // derives from registry only
```

### 5.2 Database

- [VERIFIED] Production DB is Turso/libSQL via `@libsql/client/http`, local
  better-sqlite3; entry `src/lib/db.ts` (imports `@bhavya/database/async-adapter`,
  `ensureMigrations()` from `packages/database/src/production-migrate.ts`,
  baseline schema + migration manifest). Studio tables are created by
  `ensureStudioDb()` in `src/lib/studio/db.ts` (`studio_courses`,
  `studio_lessons`), outside the numbered migration set — recorded as-is, not
  endorsed.
- Phase 1: **no schema change, no migration.** Publication state is in git.
- Any future table (e.g. review sign-off ledger, Content OS link §8) goes
  through `packages/database` migrations + manifest (pattern: unmerged
  `008_content_register` on `feat/content-os-register`), never ad-hoc
  `CREATE TABLE` in app code, and must be additive/reversible (§12.3).
- [UNVERIFIED] Production DB contents (whether Studio lessons exist live,
  whether an admin exists) — founder login test settles this (§15); this spec
  assumes nothing about live rows.

---

## 6. Authentication and roles

[VERIFIED] Custom session cookie auth; PBKDF2-HMAC-SHA256 password hashing
(`src/lib/password.ts`); rate-limit + audit; route policy in
`src/lib/route-policy.ts` (`canAccess()` — unknown paths are *not* denied
there; middleware + API checks govern); roles in `src/lib/roles.ts` with
`CONTENT_MANAGEMENT_ROLES = [admin, instructor, educator]`,
`AUTHOR_ROLES = [educator, researcher, builder, instructor]`,
`ONBOARDING_ROLES = [student, builder, researcher]` (self-selectable),
`/studio` gated to `[admin, educator, instructor]`, `/os/knowledge` to
`[admin, trustee, staff, educator]`.

Pipeline rules [RECOMMENDATION, grounded in the above]:

1. **Curriculum publish/unpublish/review-sign-off are git operations**, gated
   by GitHub branch protection + founder merge (§7), not by app roles. No app
   role — including `admin` — can publish a curriculum lesson at runtime.
2. Studio authoring keeps `CONTENT_MANAGEMENT_ROLES` on every mutating
   `/api/studio/*` route (`requireAuth` → 401, role check → 403, as in the
   publish route). New routes must follow the same two-step pattern; a route
   with auth-but-no-role-check is a defect (the satellite `apps/github-os`
   pattern must not be copied).
3. Self-assignable onboarding roles (`builder`, `researcher`) must not grant
   OS tool or content-management access. [VERIFIED] On master they are in
   `OS_TOOL_ROLES`; removal is prepared on unmerged branch
   `sec/bootstrap-roles` (PR #96) with an authorization-matrix test.
   **Dependency:** this spec's `/os` visibility (§2.3) is safe only after
   #96 (or equivalent) merges. Until then, pipeline status must not be
   exposed on a `tools()`-gated surface.
4. The admin-bootstrap endpoint risk (never checks documented
   `ADMIN_EMAIL`/`ADMIN_PASSWORD` on master; critical if no production admin
   exists, latent if one does — production state [UNVERIFIED]) is out of
   scope here but blocks any claim that authenticated surfaces are settled.
   Fix is likewise on `sec/bootstrap-roles`; founder login test is the
   evidence (§15).
5. Reviewer identity: `reviewedOn` + git commit author/committer is the
   sign-off record in Phase 1. No new account type, no credential handling in
   chat, ever (standing founder rule).

---

## 7. GitHub integration and workflows

[VERIFIED] Repo `thebhavyafoundation/Bhavya-OS`, canonical branch `master`
(Stage 05's `main`+Vercel prescription is stale). Workflows on master:
`ci.yml` (push/PR to master + manual dispatch; lint/typecheck, antislop,
gitleaks secret-scan, platform-contract check), `opennext-build-verify.yml`,
`deploy-cloudflare.yml` (master push; build job holds no production secret,
deploy job gated on `production` environment + concurrency group),
plus dormant `deploy.yml`/`pages.yml` and asset workflows. Known gap
[VERIFIED, roadmap §2]: deploy does not wait for CI.

Pipeline workflow [RECOMMENDATION]:

1. One lesson (or one module's lessons) per PR, branch naming following
   existing convention (e.g. `feat/curriculum-<moduleId>-<lesson-slug>` —
   proposed, not existing convention). PR body states: module id, sources,
   review state claimed, AI assistance used (§9), counts before/after.
2. Required checks before merge: full `ci.yml` green + OpenNext build verify.
   Merge only on all-green; never merge red, never skip hooks (standing
   mission rule). Branch protection requiring CI + production-environment
   reviewers is the founder's "gate set" — [BLOCKED] until confirmed; this
   pipeline must not start merging lessons before it, because merge =
   production deploy.
3. Lesson PRs are content PRs: diff must be confined to
   `src/data/lesson-content.ts`, `src/data/curriculum/lesson-registry.ts`,
   `visual-inventory.ts` (if a visual is added), and tests. A lesson PR that
   touches auth, workflows, or deployment config is out of scope and split.
4. `.github/workflows/*` changes are not part of this spec; the three
   prepared workflow items (annotation extract, deploy build-retry, glob
   enforcement) remain blocked on Workflows write permission, separately
   tracked.
5. GitHub Intelligence (`/os/github`): [VERIFIED] on master it renders seeded
   SQLite (`getGitHubData()`, `src/lib/os-data.ts`) with invented scores;
   real read-only replacement exists on unmerged `feat/github-ops-readonly`
   (PR #98): server-only `src/lib/github-ops.ts`, fine-grained read-only
   token from `GITHUB_READONLY_TOKEN` Cloudflare secret (founder-created,
   never in chat/client/logs), 10-minute cache, honest empty/error states.
   This spec depends on it only for founder visibility of lesson PRs/CI; the
   pipeline itself must work (via GitHub UI) if #98 never merges. No GitHub
   **write** automation (auto-merge, auto-publish, bot comments) is specified
   or permitted in any phase without a new founder decision.

---

## 8. Content OS lifecycle and safeguards

[VERIFIED] Content OS slice 1 exists only on unmerged branch
`feat/content-os-register` (PR #99): `/os/content` register, pure domain
module `src/lib/content-register.ts` with state machine
`IDEA → RESEARCH → DRAFT → REVIEW → APPROVED → PUBLISHED` (one-step returns,
no skipping, no self-transitions), one variant per platform
(youtube/instagram/facebook/linkedin/reddit/whatsapp), `PUBLISHED` requires a
real published URL on ≥1 variant, `curriculumRef` free-text link to a
module/lesson slug, homework CTA, audit history, migration
`008_content_register`. No scheduler, no posting API — publishing is manual,
URL recorded after.

Lifecycle join [RECOMMENDATION]:

```text
Curriculum lesson (this spec)                Content OS item (PR #99, if merged)
catalogued → authored → in-review     ──►    IDEA → RESEARCH → DRAFT → REVIEW
→ published (registry + merge)               → APPROVED → PUBLISHED (URL recorded)
        ▲                                            │
        └── curriculumRef = moduleId/lessonId ───────┘  (link, never a copy)
```

Safeguards:

1. A Content OS item may reference a lesson via `curriculumRef`; it must
   never duplicate lesson body text as a second source of truth, and its
   `PUBLISHED` state (platform URL exists) must never be conflated with
   curriculum `published` (lesson readable on site). Different words in UI:
   "posted" vs "published lesson" [RECOMMENDATION].
2. Week 1 content (one idea, Context → Task → Format → Check; pack + shoot
   sheet prepared, nothing posted [VERIFIED files]) enters the register as
   DRAFT/unpublished exactly as #99 seeds it; manifesto approval + founder
   homework-reply commitment remain [BLOCKED] founder inputs before posting.
3. Homework/proof: manual log only in slice 1; Demo Day v0 screenshot line
   was explicitly deferred by the founder (2026-12-19) — do not re-add.
4. No auto-posting, scheduling, or platform API keys in this spec (zero-budget
   + external-communication approval boundary). Posting is founder-approved
   external communication, every time, until he changes that rule.
5. Anti-slop Tier 2 (Stage 02 audit requirement), applied to every
   implementation PR under this spec: R-A1 smallest viable change (one lesson
   / one gate per PR) · R-A2 existing patterns reused (registry, integrity
   tests, domain-module style) · R-A3 no unjustified deps (none added) ·
   R-A4 no invented architecture (canonical app + registry, per
   `REPOSITORY_SOURCE_OF_TRUTH.md` Knowledge table) · R-A5 errors investigated
   (no silent-zero, §10) · R-A6 types not weakened (no `any` without
   justification; note existing `as unknown as DataLesson[]` casts in
   `index.ts` are pre-existing debt, not a pattern to extend) · R-A7 diff
   inspected before output.

---

## 9. AI use and truthful attribution

[VERIFIED] Current state: fake model picker + canned mentor/public-agents
responses exist on master (roadmap §3); honest-labelling fix is on unmerged
`fix/knowledge-honesty-labels` (PR #100). Lesson sources already carry
attribution: `LessonSource { citation, attribution }`, and
`lesson-registry.ts:attributionOf()` derives the short form from the citation
itself so attribution is never invented separately. `visual-inventory.ts`
records provenance/medium/review for concept visuals.

Rules [RECOMMENDATION]:

1. **No simulated AI presented as AI.** Any canned/scripted response in a
   lesson or adjacent surface is labelled as such (PR #100 pattern); no model
   picker unless a real, replaceable provider is wired; no promise of
   unlimited free inference (zero-budget rule, §13).
2. **AI-assisted authoring is disclosed in the PR**, and the human reviewer
   owns accuracy. AI output never sets `review.* = "reviewed"`, never
   fabricates a citation, and every `researchReferences` / `LessonSource`
   entry must resolve to a real source the reviewer checked. A citation that
   cannot be verified is deleted, not softened.
3. **Attribution is preserved end-to-end:** citation + attribution render in
   the lesson's reference list; external curriculum source
   (`source: "external-experience-ai"` in `academy-courses.ts`) stays labelled
   as external wherever Academy content is shown; vendored/third-party
   material keeps licence + provenance pin beside the files (pattern set by
   PR #91 for icm-architect).
4. **No invented institutional facts in lesson or marketing copy:** no
   students/impact/labs/partnerships/funding/registration claims; catalogued
   modules described as catalogued. Claims tests
   (`src/lib/__tests__/claims.test.ts`, `no-fake-numbers.test.ts`) are the
   enforcement pattern; extend them to lesson copy in Phase 1.
5. Learner-facing AI (tutor/mentor) is out of scope (§3.2). If a future phase
   adds it: provider replaceable, free-tier with documented fallback, honest
   failure state, no learner data sent to a provider without a founder
   decision on privacy/consent.

---

## 10. Observability, audit, and error handling

[VERIFIED] Existing: structured logger with sensitive-key redaction
(`src/lib/logger.ts` — never logs passwords/tokens/secrets); append-only
audit repository (`src/lib/audit-repository.ts`, read via
`GET /os/admin/api/audit`, admin-only); institutional evidence with
idempotency keys (`src/lib/institutional-evidence.ts`); Cloudflare
observability enabled in `wrangler.json` (logs, head sampling 1); build
identity (`src/lib/build-identity.ts`, `/api/build-identity`).

Spec requirements:

1. **Publish audit = git.** Who published/reviewed/unpublished which lesson,
   when, is answerable from `git log` on `lesson-registry.ts` +
   `lesson-content.ts`. No parallel audit table for curriculum lessons.
2. **Studio publish audit stays**, and the draft-revert path gains the same
   `recordAuditEvent` the publish path has (Phase 2 fix, §5.1) so reverting
   is as visible as publishing.
3. **Errors are never silent-zero.** [VERIFIED] offenders: `/api/knowledge/stats`
   (all-zero on error, `bhavya-ai-lab/` path dependency) and
   `academy-published.ts:getPublishedLessons()` (returns `[]` on any failure,
   indistinguishable from none published). Rule: a failed read renders an
   explicit error/unknown state; a count derived from a failed read is shown
   as unknown, never 0. Fixing `academy-published.ts` error propagation is
   Phase 2; fencing `knowledge/stats` from pipeline counts is Phase 1.
4. **Count integrity is observable in CI**, not just runtime: integrity test
   failure names the disagreeing surfaces and values (§11).
5. Secrets never appear in logs, client bundles, or PR bodies (gitleaks +
   platform-contract CI jobs already enforce parts of this; `github-ops.ts`
   server-only throw is the pattern for any future token use).
6. Health/readiness surfaces (`/api/health`, `/os/admin/api/health|ready`)
   are unchanged; this spec adds no new monitoring service (zero budget).

---

## 11. Testing and acceptance

[VERIFIED] Existing: Vitest (`pnpm --filter ai-institute test`), curriculum
tests `registry.test.ts` (86 modules, track counts 6/6/38/36),
`catalog.test.ts` (74 generated), `junior.test.ts`, `standards.test.ts`;
lib tests incl. `curriculum-integrity`, `course-pipeline`, `claims`,
`no-fake-numbers`, `public-projection`, `authorization-matrix`,
`production-migrate`. CI: lint + typecheck + antislop + gitleaks +
platform-contract; OpenNext build verify separate.

Acceptance gates for Phase 1 implementation (each a failing-then-passing
test, not a manual promise):

| # | Gate | Pass condition |
| --- | --- | --- |
| T1 | Registry integrity | Every `MODULE_LESSON_MAP` legacy id resolves to a `lessonContent` entry; every published lesson's `moduleId` exists in the catalogue; no duplicate lesson ids |
| T2 | Reading frame complete | Every published lesson has non-empty `detail.outcome`, ≥1 `detail.sources` with citation+attribution, `detail.review` present, non-empty `detail.nextStep` |
| T3 | Review honesty | `reviewedOn` present iff any field is `"reviewed"`; reviewed count = lessons with all three `"reviewed"`; no test fixture or seed sets reviewed |
| T4 | One count source | Homepage/curriculum/OS derivations import the same pipeline-status functions; test asserts equal catalogued/published/reviewed values across surfaces |
| T5 | Visual accessibility | Every `visual` diagram in a published lesson has non-empty `textAlternative`; unsupported block kinds render the fallback, not a crash (pattern: PR #93 salvage) |
| T6 | Quiz quality | Every published lesson quiz question has `feedbackWrong` or the derived fallback; `correctIndex` in range (existing `toLesson()` behaviour, now asserted) |
| T7 | No fake numbers / claims | `no-fake-numbers` + `claims` tests cover lesson copy and count labels; grep gate finds no registered-trust/80G/WCAG-conformance claim in built output (claims wording itself remains founder-gated) |
| T8 | Route canonicality | Canonical lesson route resolves for every published lesson; non-canonical tree redirects (once §15 Q3 is picked); no published lesson 404s |
| T9 | Auth matrix | Studio mutating routes: unauthenticated 401, wrong role 403, `CONTENT_MANAGEMENT_ROLES` allowed; self-assignable roles denied OS tools (depends on PR #96) |
| T10 | Build | `pnpm lint`, `pnpm typecheck`, full test suite, `build:cloudflare` (OpenNext) green in CI on the PR |

Manual acceptance (founder, once per phase): open one newly published lesson
on a phone on a slow connection; confirm outcome/sources/review-state/next-step
visible, diagram readable as text, counts on homepage match the lesson just
published. Recorded in the PR, not in chat alone.

---

## 12. Deployment, rollback, and recovery

### 12.1 Deployment [VERIFIED path]

Merge to `master` → `.github/workflows/deploy-cloudflare.yml`: build job
(Next build → materialise conditional exports → OpenNext build → bundle
verify → upload artifact; no production secrets) → deploy job
(`production` environment gate, `deploy-production` concurrency, Cloudflare
secrets only on the upload step) → Worker `bhavya-foundation`
(`apps/ai-institute/wrangler.json`, OpenNext, `nodejs_compat`). Runtime
secrets (Turso) are set manually via wrangler, never in repo. Vercel is not
production (builds skip-gated, Git link dormant [VERIFIED]) and must not be
used for this pipeline. Stage 05 docs prescribing `main`+Vercel are stale;
rewriting them is roadmap §5.1 item 5, not this spec.

Rules: one PR merged at a time; watch deploy + smoke homepage/`/curriculum`/
one lesson after each; revert on degradation; stop after two consecutive
reverts (standing mission stop rule). Known gap — deploy does not wait for
CI — is mitigated procedurally (merge only all-green) until a workflow fix is
founder-approved.

### 12.2 What a lesson deploy can break

Static content only: a malformed lesson can break the build (caught in CI /
OpenNext verify) or render wrong (caught by T1–T8 + smoke). It cannot corrupt
the DB, sessions, or Studio data — that isolation is the point of the static
registry choice (§4.3).

### 12.3 Rollback and recovery

- **Unpublish a lesson:** PR removing its `MODULE_LESSON_MAP` entry (content
  may stay in `lesson-content.ts` as authored-unpublished, like the current 5
  unmapped entries), merge, deploy. Counts drop automatically; URL 404s or
  redirects to the module page [RECOMMENDATION: redirect, so shared links
  degrade honestly].
- **Bad deploy:** revert the merge commit on `master`, redeploy via the same
  workflow; Cloudflare Worker version rollback is the faster lever if the
  founder has dashboard access [UNVERIFIED — not checked here].
- **DB:** untouched by Phase 1, so no DB rollback. Future additive migrations
  (§5.2) must ship with a down/ignore strategy: old code must run against the
  new schema, because Worker rollback does not roll back Turso.
- **Recovery evidence:** `git log` + Actions run + deploy smoke result per
  merge, logged in `docs/ops/muse-log.md` per mission convention.

---

## 13. Zero-budget constraints

Standing founder rule: production-critical architecture is Class A (zero
recurring cost) or carefully selected Class B (free-tier with documented
fallback); no paid service, payment card, or paid upgrade for core function
without free alternative + founder approval; check quotas/licensing/terms
before adopting dependencies; AI providers replaceable; never promise
unlimited free inference.

Applied here:

- Phase 1 cost: ₹0. Static registry + existing GitHub Actions CI + existing
  Cloudflare Worker + existing Turso/libSQL. No new dependency (R-A3), no new
  env var, no new account.
- Class B dependencies already in the path (GitHub Actions minutes,
  Cloudflare Workers free tier, Turso free tier) are pre-existing, not
  introduced by this spec; if a quota is hit, the fallback is fewer/smaller
  PRs and manual deploy from a local machine (`pnpm --filter ai-institute
  deploy`), not a paid upgrade.
- Explicitly rejected on cost grounds: hosted CMS/LMS, paid AI inference for
  authoring or tutoring, Postiz/social scheduling (social-os satellite),
  paid analytics/monitoring, video hosting beyond free platform-native posts
  recorded in Content OS.
- Page-weight is a budget too: published lessons must stay light for
  low-bandwidth learners (text-first blocks, SVG over large PNG, no required
  3D assets — §2.1). A CI page-weight budget is roadmap §5.1 item 6
  [RECOMMENDATION there]; this spec adopts it as a Phase 2 gate, threshold
  set from measured current lesson weight, not invented here.

---

## 14. Phased roadmap

Order respects the founder sequence (Bhavya OS core → Content OS → GitHub
Intelligence → Knowledge scale) and merge queue reality: draft PRs #85–#100
prepared, nothing merged, "gate set" is the bottleneck [VERIFIED roadmap
report + memory]. This spec does not jump that queue.

**Phase 0 — Founder gates (no code).** Approve/reject this canvas; confirm
"gate set"; founder login test; pick §15 decisions Q1–Q4. Exit: canvas
approved, decisions recorded in the canvas file.

**Phase 1 — Pipeline contract (smallest slice).** One count source
(`pipeline-status` derivation, §5.1) consumed by homepage + curriculum;
gates T1–T8, T10; fence `knowledge/stats` from counts; canonical route tree
+ redirects (per Q3); review-state labelling wherever counts show. No new
lessons yet. Exit: counts identical everywhere, tests green, deployed,
smoke-checked.

**Phase 2 — Authoring loop.** Publish the next lessons one PR at a time
through the §2.2 loop (candidate order = prerequisites already satisfied by
published modules; exact list is a founder/content decision, not asserted
here); complete or explicitly defer review of the current 5 (Q4);
`academy-published.ts` error honesty; Studio revert-audit fix; page-weight
gate. Content OS register (PR #99) and GitHub read-only view (PR #98) merge
in their own sequence and join via `curriculumRef` (§8) — helpful, not
blocking. Exit: ≥1 new lesson published end-to-end through the pipeline with
review state honestly recorded, counts updated with zero manual edits.

**Phase 3 — Consolidation (separate decisions, not pre-approved).**
Academy↔curriculum taxonomy unification or explicit permanent separation;
Studio export-to-PR authoring; second-registry retirement; Option B domain
ownership. Each needs its own Stage 01/02 pass and founder authorisation.
Exit criteria defined then, not now.

Explicitly not phased here: physical lab, Digital Library product, labs
execution runtime, certificates, Forest/Heritage/Community build-out — earned
later, after proven demand (founder sequence).

---

## 15. Risks, dependencies, and unresolved founder decisions

### 15.1 Risks

| Risk | Evidence | Mitigation in this spec |
| --- | --- | --- |
| Catalogue mistaken for curriculum (86 vs 5) | Stage 01 central risk; homepage already fights it | §1.2 definitions, T4/T7, review-pending labelling |
| Count drift across surfaces | Two count sources [VERIFIED] §4.1 | Phase 1 single derivation + T4 |
| Publishing without review becomes permanent | All 5 published lessons review-pending [VERIFIED] | Separate reviewed count; Q4 decision; agent never self-reviews |
| Studio/Academy lessons miscounted as curriculum | Three "published" meanings [VERIFIED] | §4.2 boundaries, UI labelling |
| Auth surfaces assumed settled | Bootstrap endpoint + self-assignable OS roles on master; prod state [UNVERIFIED] | §6 dependency on PR #96 + login test; no pipeline status on `tools()` surfaces until then |
| Silent-zero stats mislead founder | `knowledge/stats`, `academy-published.ts` [VERIFIED] | §10.3 error-honesty rule |
| Merge = production deploy, deploy doesn't wait for CI | `deploy-cloudflare.yml` [VERIFIED] | Merge only all-green, one at a time, smoke + revert rule (§12) |
| Stale authority docs mislead implementers | `DOMAIN_OWNERSHIP.md` phantom packages; source-of-truth app inventory; Stage 05 main+Vercel; Stage 01 skill paths [VERIFIED] | This spec cites code paths, not doc claims; doc fixes are separate PRs |
| Scope creep into Option B/C | Stage 01 options | §3.2 exclusions; Phase 3 gated |
| AI-fabricated citations/content | General authoring risk; attribution machinery exists | §9 rules, T2, human reviewer owns accuracy |

### 15.2 Dependencies (in order)

1. [BLOCKED] Founder "gate set" (master CI branch protection +
   production-environment reviewers) — unlocks all merges incl. #85–#100.
2. [BLOCKED] Founder review of Stage 01 report (PR #92) and of this canvas;
   Stage 02 must not consume Stage 01 before its checkpoint (ICM conventions
   2 and 11, per Stage 01 header).
3. Security merge (PR #96 / `sec/bootstrap-roles`) before any `/os` pipeline
   visibility; claims wording approval before any public copy change beyond
   count labelling.
4. Optional, non-blocking: PR #98 (GitHub read-only, needs founder-created
   `GITHUB_READONLY_TOKEN` Cloudflare secret), PR #99 (Content OS register),
   PR #97 (truthful OS overview), PR #100 (honesty labels).
5. Workflows write permission — only for the three separately prepared
   workflow items; this pipeline needs no workflow change.

### 15.3 Unresolved founder decisions [BLOCKED]

- **Q1.** Approve this canvas as the Stage 02 output (Option A), amend
  specific dimensions, or redirect to Option B/C?
- **Q2.** Which registry survives as the single count source —
  `data/curriculum/index.ts` catalogue or `ai-module-registry.ts` — and is
  the other frozen/labelled or retired?
- **Q3.** Canonical curriculum route tree: `/curriculum/levels/...` or
  `/curriculum/modules/...`? (And academy entry: `/knowledge/academy` vs
  `/courses` vs creating `/academy` — Stage 01 Q3.)
- **Q4.** Must the 5 published lessons complete content+subject review before
  more lessons publish, or publish-with-visible-pending (§4.3 recommendation)?
  Who is the subject reviewer?
- **Q5.** Any numeric published-lesson target/date, or is the loop itself the
  commitment? Which modules are authored next?
- **Q6.** Founder login test result (landing URL + role + error only) —
  settles bootstrap live-vs-latent and whether Studio has live content.
- **Q7.** Claims wording + Digital Library/AI Labs status wording approval
  (blocks public copy, not the pipeline mechanics).

### Stage 02 audit self-check (`stages/02-specification/CONTEXT.md` Audits)

| Check | Result |
| --- | --- |
| All 7 REASONS dimensions filled | Pass — mapped in header; R §1–3, E §4.2, A §4.3, S §4–5, O §2/§7/§14, N §8–9/§13, S §8/§15 |
| Requirements traceable | Pass — constraints cite Stage 01, constitutions, code paths, roadmap report |
| Entities match discovery | Pass — entities are the Stage 01 curriculum/academy/studio objects, with ownership gap recorded not papered over |
| Approach has trade-offs | Pass — §4.3, ≥2 options per decision |
| Structure has interfaces | Pass — §5.1 proposed interface; existing types cited by file |
| Operations sequential | Pass — §14 phases with dependencies; §7 PR loop |
| Safeguards concrete | Pass — §8, §11 binary gates |
| Anti-slop Tier 2 | Pass — §8.4 R-A1…R-A7 |
| No placeholders | Pass — unresolved items are named founder questions (§15.3), not template placeholders |
| Frontmatter valid | Pass — type/status/owner/date/task-id/spec-ref/rfc-ref present; rfc-ref honestly "none" |
