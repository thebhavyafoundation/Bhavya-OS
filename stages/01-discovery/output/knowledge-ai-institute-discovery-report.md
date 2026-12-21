---
topic: knowledge-ai-institute
stage: 01-discovery
date: 2026-12-18T22:00:09+05:30
request: Stage 01 discovery for the Knowledge mission as served by the canonical ai-institute app, from repository evidence at master 25b4b55; no code, claims, or deployment changes
---

# Knowledge / ai-institute — Stage 01 Discovery Report

**Checkpoint: PENDING FOUNDER REVIEW.** Stage 01's own contract
(`stages/01-discovery/CONTEXT.md`) defines no explicit checkpoint, but ICM
conventions 2 and 11 (`_config/icm-conventions.md`: stage handoffs are
human-editable before the next stage; creative stages pause for human
steering) and the handoff protocol in `CONTEXT.md` require a human gate
before Stage 02 consumes this artifact. This report is not approved, and
Stage 02 must not start from it until the founder reviews/edits it.

**Labels:** [VERIFIED] = present in this clone at master `25b4b55` ·
[UNVERIFIED] = runtime/live state not checked in this local prep ·
[BLOCKED] = founder-only decision. No students, enrollment, impact,
partnership, lab, or funding figures are claimed anywhere in this report,
because none were verified in the evidence below.

## Problem Statement

[VERIFIED] Knowledge is the only active mission and ai-institute is the
canonical host, yet the work exists outside the ICM pipeline: before this
report, `stages/01-discovery/output/` contained only `.gitkeep` and a
`check.md` reading "fail: stage not yet executed". There is therefore no
discovery artifact, and no per-mission acceptance criteria, against which a
Stage 02 specification for Knowledge could be written or judged. This report
records what actually exists, what is only catalogued/planned, and what is
contradictory, so the founder can decide what Stage 02 should specify first.

## Scope

**IN:**

- The Knowledge mission as implemented in `apps/ai-institute` (academy,
  curriculum, library, research, AI Institute hub routes).
- Canonical sources, domain ownership, and route ownership for Knowledge,
  per the Stage 01 Inputs table.
- Gaps, contradictions, and open questions that Stage 02 must resolve.

**OUT:**

- Forest, Heritage, and Community missions (planning status; separate
  discovery topics).
- Any code, content, route, or deployment change; this is a discovery
  artifact only.
- Public-claims wording and the admin-bootstrap endpoint — noted below as
  blockers only, not investigated or fixed here.
- Physical AI Labs and the Digital Library as institutions: both are
  roadmap items (Next/Later), not existing facilities.
- Student, enrollment, completion, or impact measurement: no verified
  source was found, so none is reported.

## Current State

### Mission status

- [VERIFIED] `apps/ai-institute/src/data/mission-profiles.ts` defines four
  missions; Knowledge is the only one with `status: "active"` ("The academy
  and open curriculum are running now"). Forest, Heritage, and Community are
  `status: "planning"`.
- [VERIFIED] Knowledge roadmap in the same file: Now = "Run the open AI
  curriculum"; Next = "Establish Bhavya AI Labs"; Later = "Build the Bhavya
  Digital Library". AI Labs and the Digital Library therefore do not exist
  yet as institutions, whatever routes exist.
- [VERIFIED] `apps/ai-institute/CONTEXT.md`: ai-institute serves "the ONE
  Bhavya Foundation web experience (`/`, `/app`, `/os`)"; AI Institute is
  one pillar (Knowledge) within the Foundation, never a replacement
  identity.

### Canonical sources (per `docs/architecture/REPOSITORY_SOURCE_OF_TRUTH.md`)

- [VERIFIED] That document names `apps/ai-institute/src/data/` (static
  knowledge objects, courses, lessons), `apps/ai-institute/src/lib/studio/db.ts`
  (SQLite persistence), `apps/ai-institute/src/lib/academy-*.ts`, and
  `apps/ai-institute/src/lib/studio/runtime-client.ts` as the canonical
  Knowledge/Learning sources, and ai-institute as the canonical host app.
- [VERIFIED] Caution: parts of that document are stale — it lists archived
  apps (`apps/knowledge/`, `apps/library/`, `apps/bhavya-ai-lab/`, etc.)
  that are not present under `apps/` on master (actual apps: admin,
  ai-institute, bhavya-intelligence-network, design-system, docs, github-os,
  ioc, social-os). Its Knowledge/Learning table matches the tree; its app
  inventory does not.

### Curriculum: catalogued vs published

- [VERIFIED] 86 modules are catalogued. `apps/ai-institute/src/data/curriculum/__tests__/registry.test.ts`
  asserts `getTotalModules() === 86` with track counts 6 / 6 / 38 / 36
  (jr-a / jr-b / core / advanced); `catalog.test.ts` asserts 74 generated
  catalog modules (L0 = 2, L1–L12 = 6 each), the remainder being junior
  modules. "Catalogued" means outcomes/prerequisites recorded — not that
  lessons are readable.
- [VERIFIED] 5 lessons are published. `MODULE_LESSON_MAP` in
  `apps/ai-institute/src/data/curriculum/lesson-registry.ts` maps exactly
  five legacy lesson ids into three modules: `defining-ai`,
  `history-of-ai`, `types-of-ai-systems` (l0-m1), `the-ai-workflow`
  (l4-m1), `ethics-in-ai` (l0-m7). `lesson-content.ts` holds 10 lesson
  entries; the other five are not in the published map and are not counted.
- [VERIFIED] The homepage states this distinction itself:
  `apps/ai-institute/src/components/home/WhereWeStand.tsx` defines
  catalogued / published / reviewed and derives its numbers from the live
  registries at render time ("86 modules" and "5 lessons" are different
  things).
- [VERIFIED] Review state of the five published lessons, as recorded in
  `lesson-content.ts`: content review "pending", subject review "pending",
  accessibility "reviewed" (2026-11-12). [UNVERIFIED] Those review records
  were not independently re-checked in this prep.

### Routes (per `docs/architecture/CANONICAL_ROUTE_MAP.md`, checked against the tree)

- [VERIFIED] Present as `page.tsx` routes: `/knowledge`,
  `/knowledge/academy`, `/knowledge/library`, `/knowledge/research`,
  `/ai-institute`, `/ai-institute/experiments`, `/curriculum`, `/courses`,
  `/library`, `/missions/knowledge`, `/app/knowledge`, `/os/knowledge`.
- [VERIFIED] Absent: `/academy` has no `page.tsx`, although
  `docs/architecture/DOMAIN_OWNERSHIP.md` names `/academy` as the Academy
  domain's canonical UI route. Academy is reached via
  `/knowledge/academy` and `/courses` instead. Which route is canonical is
  an open question for Stage 02, not resolved here.

### Domain ownership (per `docs/architecture/DOMAIN_OWNERSHIP.md`) — gap

- [VERIFIED] That document assigns Knowledge → `packages/knowledge`,
  Curriculum → `packages/curriculum`, Academy → `packages/academy`.
  **None of those three packages exists on master.** Actual related
  packages are `packages/knowledge-engine`, `packages/knowledge-graph`,
  `packages/knowledge-extraction`, and `packages/learning-runtime`; the
  only matching contract is `contracts/knowledge-graph/CONTRACT.md`.
  In practice the domain logic lives inside `apps/ai-institute/src/data/`
  and `apps/ai-institute/src/lib/`. The Stage 01 audit condition "each
  domain maps to one package" therefore cannot pass as written; the mapping
  is recorded here as a gap, not papered over.

### App and deployment

- [VERIFIED] Whole-app scale (not Knowledge-only): 171 `page.tsx` routes,
  48 API `route.ts` files, 46 test files under `apps/ai-institute`.
- [VERIFIED] Cloudflare/OpenNext is the deployment path in-repo:
  `apps/ai-institute/wrangler.json`, `apps/ai-institute/open-next.config.ts`,
  `.github/workflows/deploy-cloudflare.yml`, and `build:cloudflare` /
  `deploy` scripts in `apps/ai-institute/package.json`.
  [UNVERIFIED] Live production state was not re-checked in this local prep.
- [VERIFIED] `apps/ai-institute/src/app/api/knowledge/stats/route.ts`
  documents `totalKos` as counting KO JSON files under a `bhavya-ai-lab/`
  path and returns all-zero counts on any error, so a failure is
  indistinguishable from genuinely zero activity. [UNVERIFIED] What it
  returns in production.

### Specs, RFCs, skills (Stage 01 Inputs)

- [VERIFIED] `specs/missions.md` is four mission names and nothing else.
  No RFC covers Knowledge: `rfcs/` holds RFC-0001 (Volunteer), RFC-0002
  (Forest GIS), RFC-0003 (AI Gateway), RFC-0014 (ICM adoption).
- [VERIFIED] **No per-mission acceptance criteria exist.** The nearest
  material is the generic user-journey acceptance text in
  `docs/architecture/CANONICAL_PRODUCT_ARCHITECTURE.md` (Foundation →
  Mission → Learn → Academy → Course → Lesson … "without ever feeling they
  left Bhavya Foundation") — a design intent, not measurable criteria for
  the Knowledge mission. Who writes and approves Knowledge acceptance
  criteria, and against what, is an open question below.
- [VERIFIED] The Stage 01 Inputs table points at
  `skills/bhavya-architecture/SKILL.md` and
  `skills/bhavya-reasons-canvas/SKILL.md`; there is no `skills/` directory
  on master. The skills exist at `.opencode/skills/bhavya-architecture/`
  and `.opencode/skills/bhavya-reasons-canvas/`. The contract's paths are
  stale; the skills themselves exist.

### Status contradictions (recorded, not fixed)

- [VERIFIED] `apps/ai-institute/src/app/initiatives/page.tsx` marks
  "Digital Library" as `status: "available"` and "AI Labs" as
  `status: "in-development"`, while `mission-profiles.ts` places the
  Digital Library at Later and AI Labs at Next. Both cannot be the honest
  status. [BLOCKED] Correcting public status wording is claims work,
  outside this report's scope and pending founder wording approval.

## Constraints

| Type       | Constraint | Source |
| ---------- | ---------- | ------ |
| Technical  | One canonical host: Knowledge ships inside ai-institute (`/`, `/app`, `/os`); other apps migrate into it, not the reverse | `apps/ai-institute/CONTEXT.md`; `docs/architecture/REPOSITORY_SOURCE_OF_TRUTH.md` |
| Technical  | One concept → one canonical route; one domain → one owner package (currently unmet for Knowledge/Curriculum/Academy — see gap above) | `docs/architecture/CANONICAL_ROUTE_MAP.md`; `docs/architecture/DOMAIN_OWNERSHIP.md` |
| Technical  | Six-layer architecture, downward dependencies only; no layer depends on a layer above it | `docs/constitution/02-BHAVYA-OS-CONSTITUTION.md` Art. 2–3; `docs/constitution/08-ARCHITECTURE.md` Art. 1–2 |
| Technical  | Cloudflare/OpenNext deployment; zero budget — no paid service for core function | `apps/ai-institute/wrangler.json`, `open-next.config.ts`; founder zero-budget rule for this task |
| Design     | Build with `@bhavya/platform-ui` components/tokens only; human check that routes feel institutional/editorial on desktop and mobile | `apps/ai-institute/CONTEXT.md`; `docs/constitution/01-BRAND-CONSTITUTION.md`; `docs/constitution/05-DESIGN-SYSTEM.md` |
| Governance | Knowledge is the center; one publishing pipeline, one source of truth; no duplicated curriculum | `docs/constitution/03-KNOWLEDGE-OS-CONSTITUTION.md` §1–2 |
| Governance | Curriculum decisions need documented rationale + evidence; capabilities over tools; experiential over theoretical | `docs/constitution/03-KNOWLEDGE-OS-CONSTITUTION.md` §6 |
| Governance | Institutional cycle Research → Knowledge Package → Proposal → Review → Approval → Publication; no skipping stages; human approval, never automated | `docs/constitution/02-BHAVYA-OS-CONSTITUTION.md` Art. 4 |
| Governance | Conflicting authorities: stop → record → human gate; human authorization for constitutional/brand/auth/commit-push-deploy/destructive/architecture-consolidation changes | `_config/project-governance.md` |
| Governance | Truthfulness: catalogued ≠ published ≠ reviewed; planned labs/library/impact must never be presented as existing | `apps/ai-institute/src/components/home/WhereWeStand.tsx`; `mission-profiles.ts` status model |

## Risks

- **Catalogue mistaken for curriculum.** 86 catalogued modules vs 5
  published lessons is the central honesty risk; any Stage 02 spec or
  public copy that blurs it misleads learners.
- **No acceptance criteria.** Without founder-approved criteria for
  Knowledge, Stage 02 cannot define done, and Stage 04 cannot verify it.
- **Ownership fiction.** `DOMAIN_OWNERSHIP.md` assigns three packages that
  do not exist; building to that map would create duplicate logic inside
  ai-institute or phantom packages.
- **Route ambiguity.** `/academy` (documented canonical) vs
  `/knowledge/academy` + `/courses` (actual) invites duplicate experiences,
  against the route map's own rule.
- **Silent-zero stats.** The knowledge stats API returns zeros on error
  and depends on a `bhavya-ai-lab/` path; public numbers derived from it
  could be wrong without any visible failure. [UNVERIFIED] in production.
- **Unreviewed published content.** Content and subject review are
  recorded "pending" for all five published lessons.
- **Status contradictions on public pages** (Digital Library "available"
  vs Later; AI Labs "in-development" vs Next). [BLOCKED] on claims-wording
  approval; out of scope here.
- **Admin-bootstrap endpoint** remains a separately tracked production
  risk. [BLOCKED] Out of scope here; noted only so Stage 02 does not
  assume authenticated surfaces are settled.
- **Stale authority docs** (source-of-truth app inventory, Stage 01 skill
  paths) will mislead any agent that follows them literally.

## Recommendations

- **Option A — Specify the published-lesson pipeline first (recommended).**
  Stage 02 REASONS Canvas scoped to: how a catalogued module becomes a
  published, reviewed lesson (review gates, registry entry, route,
  counts). Trade-off: narrow, but it attacks the real bottleneck
  (5 of 86) and produces the first measurable acceptance criteria.
- **Option B — Specify Knowledge domain ownership first.** Decide whether
  `packages/knowledge|curriculum|academy` get created, or
  `DOMAIN_OWNERSHIP.md` is corrected to name ai-institute internals /
  existing packages. Trade-off: removes the ownership fiction before more
  code lands, but ships nothing learner-visible and touches architecture
  consolidation, which needs explicit human authorization
  (`_config/project-governance.md`).
- **Option C — Specify the whole Knowledge mission at once.** One canvas
  covering academy, library, labs, research. Trade-off: matches the
  mission's breadth, but with no acceptance criteria and two of its
  institutions not yet existing, it would specify intentions, not
  verifiable work. Not recommended.
- Whichever option: Stage 02 must include founder-approved, measurable
  acceptance criteria for Knowledge (e.g. published-lesson count and
  review state, route canonicality, stats-API correctness) — their absence
  is the main finding of this discovery.

### Open questions for the founder

1. Acceptance criteria: who writes/approves them for Knowledge, and is
   Option A/B/C above the right Stage 02 scope?
2. Domain ownership: create the three documented packages, or correct
   `DOMAIN_OWNERSHIP.md` to reality?
3. Canonical academy route: `/academy`, `/knowledge/academy`, or `/courses`?
4. Should the five published lessons complete content/subject review before
   more lessons are published?
5. [BLOCKED] Public status wording for Digital Library / AI Labs, and the
   admin-bootstrap fix — both pending founder decisions outside this stage.

## Next Steps

→ Stage 02: Specification (REASONS Canvas), **only after founder review of
this report** (checkpoint above). Stage 02 reads this file from
`stages/01-discovery/output/knowledge-ai-institute-discovery-report.md`
per the handoff protocol in `CONTEXT.md`.

### Stage 01 audit self-check (`stages/01-discovery/CONTEXT.md` Audits)

| Check | Result |
| --- | --- |
| Canonical sources identified | Pass — `REPOSITORY_SOURCE_OF_TRUTH.md` cited for Knowledge/Learning, with its stale app inventory flagged |
| Domain ownership clear | **Fail in the repo, recorded** — documented owner packages do not exist; gap documented above, not resolved |
| Routes mapped | Pass with one conflict — routes listed with ownership; `/academy` absence recorded |
| Constitutions cited | Pass — 02 and 08, plus 01/05 (design) and 03 (Knowledge OS) |
| No fabricated data | Pass — every number traces to a named file/test; live state labelled [UNVERIFIED] |
| Placeholders resolved | Pass — no template placeholders remain |
