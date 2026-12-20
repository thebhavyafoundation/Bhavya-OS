# Content OS + GitHub Intelligence — inventory & spec prep

Date: 2026-12-19. Status: prep only, docs only. No code changed.
Founder sequence [VERIFIED, founder directive 2026-12-19]: finish Bhavya OS
core → Content OS → GitHub Intelligence System.
Tags: [VERIFIED] inspected in repo at master `25b4b55` · [UNVERIFIED] not
tested live · [RECOMMENDATION] proposal, not founder-approved.

## Where Bhavya OS core stands (dependency context)

- [VERIFIED] Draft PRs #85–#94 prepared, fresh CI green at last check,
  no merges: merge gate pending founder "gate set" (master CI protection +
  production-environment reviewers).
- [VERIFIED] Workflows write permission not yet visible (403 on single test);
  blocks #35 annotation, deploy build-retry, #89 glob-check enforcement.
- [UNVERIFIED] Founder production login (`/os` role) still untested; settles
  admin existence and whether OS surfaces render real data for the founder.
- [RECOMMENDATION] Neither system below starts building until: gate set →
  merge sequence done → Stage 02 scope pick (#92, recommendation A:
  published-lesson pipeline) → founder login test passed. Spec prep (this
  doc) is the only work that should run ahead of the gate.

---

## 1. Content OS

### What exists today [VERIFIED]

- Studio authoring in canonical app: `apps/ai-institute/src/app/studio/`
  (courses, lessons, knowledge pages) with APIs
  `src/app/api/studio/{courses,lessons,knowledge}/route.ts`,
  `lessons/[id]/{publish,assessment,guide,workbook}/route.ts`.
  Lesson publish exists; public projection strips teacher/assessment/
  workbook fields [VERIFIED in Phase 0 audit].
- Academy/curriculum publishing: `src/lib/academy-published.ts`,
  `src/lib/curriculum/`, `src/app/api/academy/published/route.ts`;
  86 modules catalogued, 5 lessons published (homepage-derived counts).
- `packages/content-core`: document pipeline (`src/pipeline.ts`,
  `src/publish.ts`, `src/validate.ts`, lifecycle/search/graph + tests).
  It is a filesystem/JSON document pipeline for institutional documents
  (field reports, policies), not a social-content pipeline; `publish.ts`
  writes JSON via `src/io.ts` — filesystem assumptions do not fit Workers
  runtime [VERIFIED code shape; UNVERIFIED at runtime].
- `apps/social-os` satellite: campaigns/calendar/publications/integrations
  APIs (`src/app/api/{campaigns,calendar,publications,integrations,loop,
  pulse,feedback,health}/route.ts`) and a Postiz provider
  (`src/providers/postiz.ts`) that activates only if `POSTIZ_API_URL` +
  `POSTIZ_API_KEY` are set. No deployment found [VERIFIED Phase A];
  Postiz self-hosting would need a server — zero-budget risk
  [RECOMMENDATION: do not adopt without a free-tier proof].
- Week 1 content workflow exists outside the repo: content pack + shoot
  sheet prepared locally (one idea → platform-native cuts for
  YouTube/Instagram/Facebook/LinkedIn/Reddit + WhatsApp opt-in, homework
  CTA). Founder decision 2026-12-19: Week 1 as drafted, no Demo Day
  screenshot line yet [VERIFIED founder message].

### Gaps vs founder content pipeline

Pipeline: idea → script → shoot → platform variants → schedule →
homework/proof → archive.

| Stage | Exists | Gap |
|---|---|---|
| Idea | docs/local packs | no in-OS idea register tied to curriculum module |
| Script | local markdown | no script state (draft/approved/shot) in OS |
| Shoot | shoot sheet (local) | no take tracking, no asset register |
| Variants | manual cuts planned | no variant records per platform, no caption/title store |
| Schedule | social-os calendar API (satellite, undeployed) | no canonical schedule; no posting integration approved |
| Homework/proof | homework CTA in pack | no submission intake, no proof ledger (Demo Day v0 deferred by founder) |
| Archive | content-core document pipeline | no published-post archive with URLs/timestamps |

- [VERIFIED] No canonical surface connects a published lesson (Studio) to
  a content item (script/variant/post) to homework responses. That join is
  the product.
- [RECOMMENDATION] Content OS lives inside canonical ai-institute `/os`
  (e.g. `/os/content`), not in social-os satellite. Satellite stays frozen;
  salvage only its data shapes (campaign/calendar/publication) if useful.

### Acceptance criteria draft [RECOMMENDATION — founder to approve]

1. Founder can create a content item linked to a curriculum module/lesson,
   with state machine idea→scripted→shot→cut→scheduled→published→archived.
2. Each item holds platform variants (YouTube/Instagram/Facebook/LinkedIn/
   Reddit/WhatsApp) with caption/title/description and final published URL.
3. Homework prompt is a field on the item; responses are recorded manually
   first (no learner PII beyond what founder enters; consent note required).
4. Honest counts only: published = URL present; no invented reach/students.
5. Role-gated (admin/trustee/staff), server-side; zero recurring cost
   (existing Turso free tier, no new service).
6. Real test: state-transition + variant CRUD test; OpenNext build green;
   deployed route smoke-checked after merge.

### Smallest first slice [RECOMMENDATION]

Read-mostly register seeded from Week 1 pack: one table
(`content_items`, `content_variants`), `/os/content` list + detail,
manual state changes, published-URL entry. No scheduler, no posting API,
no media upload. Proves the join lesson↔content↔homework at ₹0; scheduling
integration is slice 2 only if manual posting becomes the bottleneck.

---

## 2. GitHub Intelligence System

### What exists today [VERIFIED]

- Canonical `/os/github` (`apps/ai-institute/src/app/os/github/page.tsx`,
  role-gated via `requirePolicy`) renders `getGitHubData()`
  (`src/lib/os-data.ts:457`) from a foreign SQLite DB ("github-os"):
  seeded repository-intelligence rows with health/Bhavya scores, tech
  radar, recommendations. Empty state when DB absent. This is not
  own-account data.
- `apps/github-os` satellite: 27 pages, 41 API routes, real GitHub API
  calls for public-repo discovery (`src/lib/intelligence-engine.ts`,
  `daily-intelligence-engine.ts` → `api.github.com`), plus a 3,193-line
  invented seed (`src/lib/seed.ts`), `ignoreBuildErrors: true`
  (`next.config`), unauthenticated `/api/health` data exposure and no
  role checks on write/run APIs [VERIFIED Phase 0]. No deployment.
- `packages/github-intelligence`: 199 lines total; tracker stubs return
  `[]` on any error, hard-coded `starsToday: 0`
  (`src/tracker.ts:39-119`); not imported by canonical app [VERIFIED].

### Target [RECOMMENDATION]

Real own-account, read-only view inside canonical ai-institute
`/os/github`, replacing seeded data: repositories, open PRs + CI state,
recent workflow runs/failures, deployments (Cloudflare deploy workflow
runs), issues. Founder question it must answer in one screen: "what is
red, what is waiting on me, what shipped last?"

Explicitly do not revive `apps/github-os` satellite as product
[VERIFIED standing direction]; freeze it, salvage nothing by default.

### Token & security rules [RECOMMENDATION — non-negotiable]

- Fine-grained PAT or GitHub App installation token, read-only scopes
  (contents/metadata/pull-requests/actions read), single repo
  `thebhavyafoundation/Bhavya-OS` first.
- Server-side only: env secret in Cloudflare, never `NEXT_PUBLIC_*`,
  never sent to client, never logged, never in repo.
- Route stays behind existing `requirePolicy("/os/github")`; fix
  self-assignable builder/researcher OS access before exposing richer
  data (Phase 0 finding — separate founder-approved fix, out of scope here).
- Graceful degradation: no token / API down → honest empty state with
  reason, never seeded or invented rows.

### Caching / free-tier [RECOMMENDATION]

- GitHub REST free limits: 60 req/hr unauthenticated, 5,000/hr with token
  [UNVERIFIED — recheck docs before building].
- Cache server-side 5–15 min (in-isolate + Cache API); one aggregated
  fetch per view, ETag/`If-None-Match` where supported. Founder-only
  traffic keeps this far inside free tiers; ₹0.

### Acceptance criteria draft [RECOMMENDATION — founder to approve]

1. `/os/github` shows real Bhavya-OS PRs with CI conclusion, latest
   master workflow runs incl. deploy, open issues — each row links to
   GitHub. Zero seeded/invented data anywhere on the page.
2. Token absent → honest "not configured" state; API failure → error
   state with retry, stale-cache timestamp shown when serving cache.
3. No token or secret in client bundle (build-output grep test).
4. Real test: API-response mapping unit tests with recorded fixtures;
   OpenNext build green; deployed route smoke-checked after merge.
5. Read-only: no write actions (merge/close/comment) in v1.

### Smallest first slice [RECOMMENDATION]

One server module `src/lib/github-ops.ts` (fetch + cache + map), replace
`getGitHubData()` seed path on `/os/github` with: open PRs + checks,
last 10 workflow runs, deploy status. Delete/retire seed display in same
PR. Everything else (multi-repo, radar, scores) is deleted scope until
founder asks with a named use.

---

## 3. Sequence plan

1. **Gate set** (founder) → merge #85→#86→#90→#91→#87/#88→#89→#92→#93→#94,
   one at a time, deploy watched; close #42 after #93.
2. **Workflows permission** (founder) → push #35 annotation, deploy
   build-retry, #89 enforcement (on #89 branch).
3. **Stage 02 pick** (founder, #92) + **founder login test** → Stage 02
   spec for Knowledge/ai-institute (recommendation A: published-lesson
   pipeline — this is also Content OS's lesson join).
4. **Content OS slice 1** (register) — after Stage 02 spec; Week 1 manual
   workflow is the requirements source, do not build ahead of it shipping.
5. **GitHub Intelligence slice 1** — independent of Content OS; can swap
   with 4 if founder visibility becomes the bottleneck. Depends only on
   gate + token provisioning (founder creates token, enters in Cloudflare
   secret store, never in chat).
6. Satellite freeze decision (social-os, github-os, admin, ioc) recorded
   once slices land; no satellite revival.

Blockers are founder-only: gate, Workflows permission, Stage 02 pick,
login test, token creation. Everything else is prep that can proceed.
