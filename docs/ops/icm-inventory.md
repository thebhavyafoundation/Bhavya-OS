# ICM Inventory — Bhavya-OS
Owner: Muse (builder) / Founder approver · Date: 2026-12-18 · Master: 25b4b55 · Status: Directive 2 Step 1, report before building. Nothing built/merged in this step.
Labels: [VERIFIED] present in clone/code · [DOCS-ONLY] claimed in docs · [UNVERIFIED] runtime/live not checked · [BLOCKED] founder-only.

## 1. ICM stage definitions [VERIFIED]
Layers (`AGENTS.md`): L0 `AGENTS.md` identity/router · L1 `CONTEXT.md` routing · L2 `stages/01-05/` stage contracts · L3 `_config/`+`shared/` stable references · L4 `stages/*/output/` working artifacts. Handoff: stage N writes `output/[topic]-[artifact].md`, stage N+1 reads it, human may edit between (`CONTEXT.md`). 15 binding conventions in `_config/icm-conventions.md` (stage contracts, handoffs, one-way refs, selective section routing, canonical sources, CONTEXT=routing only, tool prerequisites, questionnaire, bundled skills, specs-as-contracts, checkpoints, stage audits, value validation, docs-over-outputs, shared constants).
Governance (`_config/project-governance.md`): constitution > AGENTS > CONTEXT chain > contracts/standards > skills > code; conflict = stop→record→human gate; human authorization for constitutional/brand/auth/commit-push-deploy-rollback/destructive/architecture-consolidation. Verification order (`_config/verification-order.md`): inspect→authority→plan→implement→static review→typecheck→lint→test→build→gates→diff-check→report with evidence; "Unverified 'done' is not done."

| Stage | Purpose / output | Checkpoint | Audit pass conditions (quoted, abridged) | Current output |
|---|---|---|---|---|
| 01 Discovery `stages/01-discovery/CONTEXT.md` | "Understand the problem, gather context, produce a discovery report" → `output/[topic]-discovery-report.md` | none defined | references source-of-truth; one package per domain; routes with ownership; "All claims traceable to existing files"; no placeholders | [VERIFIED] only check.md: "fail: stage not yet executed" |
| 02 Specification | REASONS Canvas → `output/[topic]-reasons-canvas.md` | human Approve/Request changes/Reject | R/E/A/S/O/N/S present; constraints cite source; ≥2 options/decision; TS signatures; safeguards verifiable; no placeholders | fail: not executed |
| 03 Implementation | Code per canvas; output form contradictory (dir vs .md) | core done; all gates pass | confirm canvas `approved` not draft; no `any`; tests for new code; antislop/tokens 0 violations | fail: not executed |
| 04 Verification | Gates + prod readiness → verification report | approve deploy / return / investigate flaky | every gate run+reported; FAIL has remediation; safeguards checked; PASS/FAIL unambiguous | fail: partial (one Oct triage doc, no gate table) |
| 05 Deployment | Deploy+monitor+record; input must be PASS | post-deploy confirm/rollback | PASS gate; visual/smoke/error/perf executed; ID/URL/SHA/time captured. **Stale: prescribes merge to `main` + Vercel** vs canonical master+Cloudflare | fail: not executed |

[VERIFIED] The ICM pipeline has never run end-to-end on master: no stage has produced its contract output. Vendored `icm-architect` skill is **absent** on master (20 other skills in `.opencode/skills/`); templates/tools claim provenance from it; it exists only in PR #60 [DOCS-ONLY until merged]. `skills/` path and `skills-lock.json` referenced as canonical do not exist. ICM workspace canvas (`specs/icm-workspace-implementation-reasons-canvas.md`) still `status: draft`, success checklist unchecked — by Stage 03's own rule it was implemented without an approved canvas. Most `specs/*.md` are title-only stubs; `specs/missions.md` is 4 names.

## 2. Missions
Canonical status source [RECOMMENDATION]: `apps/ai-institute/src/data/mission-profiles.ts` + its test (exactly 4 missions, only Knowledge active, no digits in status copy). **No per-mission acceptance criteria exist anywhere** [VERIFIED absence]; nearest are constitutional mandates and `docs/constitution/09-ROADMAP.md` phase exits. ICM stage for every mission: pre-Stage-01 (no discovery artifact); code/content exist outside the pipeline.

| Mission | Intended / mandate | Exists [VERIFIED] | Missing / contradiction |
|---|---|---|---|
| Forest (Nature) | "Restore ecosystems, protect biodiversity, conserve water"; flagship environmental initiative (legacy Doc 12) | Routes `/missions/forest /forest /initiatives/forest-mission /app/forest /os/forest`; real forest API with provenance filtering; content-core forest CRUD+test | Status planning/not started; all 108 content JSON are test-seed; RFC-0002 Forest GIS published not implemented. `/forest`+`/initiatives` claim active/available; Brand Art.10 "8+ Hectares restored" [UNVERIFIED] contradicts profile |
| Knowledge | "AI labs, digital libraries, research, open education as public good" | Only active mission; academy/curriculum running (86 modules catalogued, 5 lessons published per live homepage); knowledge routes+stats API | AI Labs = Next, Digital Library = Later, yet `/initiatives` marks library available; Brand "10K+ Students" [UNVERIFIED]; stats API depends on paused bhavya-ai-lab path [DOCS-ONLY] |
| Heritage | Document/safeguard traditional knowledge, temples, history; lawfully with custodians | Routes; content-core heritage CRUD model | Planning/not started; no content/heritage data; API stub returns []; `/initiatives`+heritage.mdx claim active scanning projects |
| Community (+Volunteer) | Youth/women/schools/villages; volunteers as essential partners; self-sustaining in 3 years (00-VISION) | Routes incl. volunteer/get-involved/school-outreach; content-core volunteer model+test | Planning/not started; API stub []; RFC-0001 published only; initiatives claim available; Brand "50+ Communities" [UNVERIFIED] |

Contradictions: 3 pillars vs 4 missions (legacy §13.1 vs Brand Ch.6; 00-VISION Art.2 titled Three Pillars listing four); mission sets of 4/5/7/2/3 across constitutions, /app/missions, /mission; BAR claims production-ready while its applications are proposed/not-started; history/ five empty files. RFCs: 0001 Volunteer published, 0002 Forest GIS published, 0003 AI Gateway accepted (third status shape), 0014 ICM draft; 0004-0013 missing.

## 3. Apps
`apps/CONTEXT.md` [VERIFIED]: 8 apps, ai-institute CANONICAL HOST (`/`+`/app`+`/os`), admin/docs/github-os/ioc/social-os MIGRATING into it, design-system KEEP, intelligence-network EXTRACTING. Only ai-institute has CONTEXT.md; other 7 have no CONTEXT/README/description and **no acceptance criteria** — ICM gap. ICM stage: all pre-Stage-01 by artifact evidence, regardless of code maturity.

| App | Intended | Exists [VERIFIED] | Missing / risk |
|---|---|---|---|
| ai-institute 3030 | "serve the ONE web experience"; verify typecheck/lint/build, no 404/placeholder; human check institutional/editorial (`apps/ai-institute/CONTEXT.md`); APP-001 WCAG/CWV targets [UNVERIFIED, spec stale] | 171 pages, 48 API routes, 46 test files, Cloudflare/OpenNext + wrangler, Turso/SQLite, live production | `--passWithNoTests` flag; dual Vercel config; mixed real/static data; acceptance criteria thin |
| admin 3003 MIGRATING→/os/admin | Founder/ops dashboard; APP-003 unchecked | 5 pages/3 APIs, mirrored in /os/admin, 1 test, vercel.json | Hardcoded audit/health/roles, placeholder auth note, version drift |
| github-os 3070 MIGRATING→/os/github | GitHub intelligence; capability matrix claims 14/14 pipeline [UNVERIFIED] | 27 pages/41 APIs, real GitHub API + SQLite, 2 tests | 3,193-line seed invented scores; ignoreBuildErrors+ignoreDuringBuilds (only app); no deployment |
| docs 3002 MIGRATING→/os/docs | Governance/knowledge; knowledge-platform success criteria don't match app | 8 pages/1 API, mirrored 8/8, filesystem-real read-only, 2 tests | No upload/classify/audit; version drift |
| design-system 3010 KEEP | Showcase → /design-system | 8 pages, 1 test, static tokens | vercel.json builds wrong package `@bhavya/design-system`; no canonical route |
| ioc 3090 MIGRATING→/os/ioc | Compliance/OKR/risks | 10 pages/8 APIs, real SQLite CRUD, 6 tests (best ratio) | No deployment; stray package-lock; hardcoded health |
| social-os 3080 MIGRATING→/os/social | Communication ops | 3 pages/8 APIs, SQLite, Postiz if configured [UNVERIFIED], 1 test | passWithNoTests; no deployment |
| intelligence-network 3050 EXTRACTING | Orchestration engine, "package only (no routes)" | 1 page/3 APIs (contradicts target), GitHub fetch, in-memory state, 1 test | No persistence/deployment; unscoped name; 15 package deps |
| packages | platform-ui canonical UI, shared canonical types, kernel core (`packages/CONTEXT.md`) | 67 dirs/64 with package.json; 11 contracts | Context claims 62 + lists nonexistent bdx, omits 23; stubs github-os/ioc/social-os |

APP-001..010 product specs don't map 1:1 to apps; APP-005..010 (volunteer/donation/research/media/community/mobile) have no app. Registry stale (2026-09-17), migrating internal apps marked public.

## 4. Open questions (no guesses)
1. Canonical mission set and pillar count: 3 or 4? Is Community a mission or subordinate? Research/Education/Agriculture/Climate in or out?
2. Per-mission and per-app acceptance criteria: who writes/approves them (Stage 02 canvas per mission/app)?
3. Stage 05 rewrite to master+Cloudflare with pre-deploy human gate — approve?
4. Canvas promotion path: Stage 02 output vs `specs/[topic]-reasons-canvas.md` read by 03-05 — which is canonical?
5. check.md format/owner/pass definition? Topic-slug uniqueness, output retention, concurrent runs?
6. Satellite apps: freeze now (Phase B prepared branch) or complete migration mirrors first? design-system KEEP as separate deploy or route?
7. Brand Art.10 statistics and /initiatives availability labels: correct to profile status (claims PR, pending wording approval)?
8. Agent-tooling cluster (#53/#60/#51/#52/#31 parts, ~8,400 vendored lines): adopt which, under what policy?

## 5. Blockers
[BLOCKED] GitHub App write access: create_branch ops/icm-inventory retested 2026-12-18 evening, still 403 Resource not accessible by integration. Inventory prepared locally on branch ops/icm-inventory; cannot publish PR/issue, merge, or close anything until founder grants write (see founder-checklist.md). Branch protection + production environment reviewers [UNVERIFIED] — Directive 2 safety rail: prep-only until confirmed. Claims wording, bootstrap fix, login test remain pending founder decisions (out of this step).
