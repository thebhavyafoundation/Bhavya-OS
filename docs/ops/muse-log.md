# Muse Log — Bhavya-OS
## 2026-12-18 Phase A (summary; full report in workspace BHAVYA_MUSE_LOG.md)
Master 25b4b55, production live. Deploy does not wait for CI. 6 PRs conflict-dirty. Inherited build failure already fixed on master. #35 annotation + #37 glob guard need fixing extraction. Publishing report blocked: GitHub App 403 read-only (create_branch + issue_write, both approved at card, both rejected). Prepared local branch ops/phase-b-prepared 55379a9.
## 2026-12-18 Directive 2 Step 1 ICM inventory
Wrote docs/ops/icm-inventory.md + founder-checklist.md on local branch ops/icm-inventory. Retested write once: create_branch ops/icm-inventory -> 403 Resource not accessible by integration. Recorded blocker, no retry/workaround. No building/merging. Awaiting founder report review + write grant + branch protection/environment confirmation before any merge.
## 2026-12-18 evening Phase B execution (founder re-authorised 21:29 IST; merges prep-only until branch protection + production reviewers confirmed)
- CI [VERIFIED]: #85 7/7 check runs success (sole failure status = stale pre-kill Vercel); #86 11/11 success, Vercel status success "Canceled by Ignored Build Step".
- Closed proven-superseded with evidence comments: #27, #45, #49, #48, #46, #29 (superseded by #86), #51, #52 (content identical on master).
- New draft PRs, all fresh CI green: #87 split31 diagram 11/11, #88 split31 build-risk doc 7/7, #89 extract37 incident+fixed glob guard 11/11, #90 recreate26 UX-0 docs 7/7, #91 recreate60 icm-architect 7/7. Originals #26/#60/#31/#37 closed linking replacements.
- #53 ECC: no named use found in repo/docs; provenance lacks upstream commit pin. Recommendation: leave unmerged; founder disposition needed.
- #42: superseded by master canonical LessonShell/DiagramRenderer/registry; salvage draft prepared (FigureBlock text equivalent + default case). #42 remains draft, founder disposition needed.
- BLOCKED [VERIFIED 403]: workflow-file edits (extract35 ::error annotation; deploy-cloudflare build-retry) — Workflows write permission not granted to Muse GitHub App. Prepared locally: ops/extract-35-annotation dc1e4e1. #35 stays open until extract lands.
- Directive 2: Stage 01 discovery artifact for Knowledge/ai-institute prepared as draft PR.
- No merges performed. Merge gate: founder confirmation of branch protection + production-environment required reviewers.

## 2026-12-18 spot-check evidence: #51/#52 byte-identical on master [VERIFIED]
Claim: every file in #51 (8 files) and #52 (3 files) already exists on master with identical git blob hash, landed via #54 commit [2104a2e](https://github.com/thebhavyafoundation/Bhavya-OS/commit/2104a2e7439c88e05f94a6f3420dc6a106256748) (ancestor of master 25b4b55). Method: blob SHA of each PR-head file vs master file; all 11 match.
- #51: `.opencode/skills/bhavya-ponytail/SKILL.md` eb9e2835; `docs/tools/ponytail/INSTALLATION.md` 43692d5a; `LICENSE-REVIEW.md` d30ea813; `SECURITY-REVIEW.md` 585f8859; `UNINSTALL-PROCEDURE.md` 7271f12d; `UPDATE-PROCEDURE.md` 7a05f61d; `UPSTREAM-AUDIT.md` 983f7f29; `UPSTREAM-PIN.md` fd07c993. PR: https://github.com/thebhavyafoundation/Bhavya-OS/pull/51
- #52: `.husky/pre-push` 2fb85722; `docs/tools/ponytail/PRE-PUSH-GATE.md` 51c6a5cc; `scripts/pre-push-gate.mjs` 0bf50a28. PR: https://github.com/thebhavyafoundation/Bhavya-OS/pull/52
- Example file at master: https://github.com/thebhavyafoundation/Bhavya-OS/blob/25b4b55f3ff3f8a8bd7dadaf714c9d20ee2ad432/scripts/pre-push-gate.mjs
## 2026-12-18 founder decisions executed (no merges; gate pending)
- #53 closed with comment (no named use, no upstream pin). #91 root LICENSE removed (vendored MIT stays at .opencode/skills/icm-architect/LICENSE, pinned 8bc2f561); root LICENSE pending founder decision. #94 draft fixes AGENTS.md skills-lock.json false claim. #92 Stage 02 options A/B/C + recommendation A posted for founder pick. #42 kept draft until #93 merges, then close as superseded.

## 2026-12-19 Master Directive slices A-E (draft PRs, no merges - gate pending)
Baseline master 25b4b55, prod /, /os, /login 200.
- #96 security: fail-closed bootstrap, builder/researcher removed from OS_TOOL_ROLES, hashed session tokens. CI initially red (digest replay via legacy dual-read) - fixed, CI 11/11.
- #97 truthful /os overview sourced metrics, honest unavailable. CI 11/11.
- #98 GitHub Intelligence slice 1 server-only read-only, GITHUB_READONLY_TOKEN founder-provisioned. CI 11/11.
- #99 Content OS register migration 008, state machine, Week1 seed draft. CI initially red (test regex + migration count) - fixed, CI 11/11.
- #100 Knowledge honesty labels, fake model picker removed. CI 11/11.
All IMPLEMENTED - PRODUCTION UNVERIFIED. Blockers: gate set, workflows permission, Stage02 pick, login test, claims wording, GitHub token provisioning.

## 2026-12-19 post-review security + release readiness (no merge/deploy)
- Verified #96-#104 remote heads/diffs/CI: #96 6a79bbf, #97 265d77c, #98 71429ac, #99 9718971 pre-fix, #100 0f1e2a2, #101 6a34bed, #102 d685501, #103 18087c4, #104 15a9301; CI 11/11 #96-#103, 7/7 #104. Reported fixes/tests present in diffs.
- #99 TOCTOU/audit fix pushed on feat/content-os-register 7548fbc: AsyncDatabase.batch() (libSQL write batch prod, sqlite transaction local, fail-closed), atomic guarded history+mutation+audit, conflict 409, whitespace URL rejected. Tests content-register 19/19, production-migrate 19/19, tsc clean; CI 11/11. Residual: libSQL batch on Turso/Workers production-unverified.
- Draft PR #105 docs/auth-hardening-design 21fa1b3: historical admin fallback execution UNCERTAIN, rotation NECESSARY (treat committed fallback compromised; founder checks/rotates/invalidates sessions); packages/auth plaintext session audit + dual-read migration design (land before/with #96 or satellites fail-closed); PBKDF2 local medians 100k 24.7ms, 210k 52.8ms, 310k 80.0ms, 600k 149.0ms, recommendation measure-on-preview toward OWASP 600k else 210k interim. Benchmark script included.
- Draft PR #106 fix/mission-control-truthful 8805dbc CI 11/11: Mission Control seeded GitHub picker/evaluations removed, API 503 fail-closed, historical seeded disclaimer, guard test. Zero overlap #98/#102.
- Draft PR #107 docs/stage02-founder-decision-brief ff4dd5b CI 7/7 + comment on #104: three published-lesson mechanisms, canonical Option A workflow, migration risks, T1-T10 acceptance, Q1-Q7 founder decisions.
- #101-#103 regression check: CI 11/11 each, no broken references (stale doc mentions only in historical plans; .env.example ADMIN_* doc gap noted).
- Approvals still required: gate set + explicit merge approval, Workflows permission, Stage 02 checkpoint/Q1-Q7, login test, claims/trustee/domain, GITHUB_READONLY_TOKEN, admin rotation check, manifesto. Production untouched, master 25b4b55.

## Phase B entry (from #86)
# Muse Log — Bhavya-OS Autonomous Mission

Owner: Muse (builder) · Approver: Founder · Started: 2026-12-18 · Budget: zero (free tiers/open source only)
Scope: thebhavyafoundation/Bhavya-OS only. Claims wording + bootstrap-endpoint fixes are out of scope (pending founder decisions, Phase 0).

## Phase A — Inspection report (2026-12-18)

Master HEAD [VERIFIED]: `25b4b55` docs(bfaos-v2): tie D-11 evidence to its deployment version (#84). Production homepage [VERIFIED live] at bhavya-foundation.thebhavyafoundation.workers.dev.
Branch protection / production-environment reviewers: [UNVERIFIED] — no read tool exposes them; in-repo evidence (2026-10-16) recorded no protection/rulesets then. Founder: check Settings → Environments → production required reviewers.
Push to master triggers exactly two workflows [VERIFIED]: CI (lint/typecheck, secret-scan, platform-contract, test, build, component-fixture) and Deploy to Cloudflare Workers (OpenNext build+verify → deploy under `environment: production`). Deploy does NOT wait for CI; OpenNext build is the only gate. Every merge incl. docs-only attempts a production deploy.

### Ranked findings (risk / effort / cost)
1. [VERIFIED] Deploy gate gap: merge→production with only OpenNext build; environment reviewers [UNVERIFIED]. Effort: settings check (founder). Cost: zero.
2. [VERIFIED] Legacy Vercel GitHub App status fails on all 15 PRs (sole combined-status context); deploy.yml/pages.yml target nonexistent `main`, dormant but latent (creating `main` = unapproved Vercel prod deploy; pages dispatchable). Vercel dashboard connection [UNVERIFIED — founder check]. Fix: #29 intent (fresh PR, #29 itself is conflict-dirty).
3. [VERIFIED] Inherited build failure root-caused and already fixed on master: EditorialDiagram missing "use client" (fixed abd4803, #27 superseded) and OpenNext libsql bundling (fixed via materialise-conditional-exports + /http client 4f68a44). Master buildable: #82 11/11 checks 2026-12-10 incl. OpenNext+preview deploy. Residual flake: deploy build has no Google-Fonts retry while CI/gate do (fb7a981 deploy failed, CI passed) — fix by reusing build-with-retry in deploy-cloudflare.yml.
4. [VERIFIED] PR queue: 15 open, 6 conflict-dirty (#60 #42 #37 #35 #31 #29), 9 unstable (mergeable, failing status), only #42 draft, #48/#49 stacked on #46. All CI evidence is Oct 2026 against stale bases — rebase/update + fresh CI required before any merge.
5. [VERIFIED] Superseded: #27 fully (patch-identical on master). #35 core (pipefail+prod args) on master; its ::error annotation step NOT on master — extract, then close. #45 premise wrong (config already existed); unique install-packages mechanism + upload_source_maps not on master and not needed (master solved differently); close with explanation. #37 DB fixes equivalent-or-better on master (/http vs /web; only unused TursoAdapter export absent); incident doc + glob guard + annotations NOT on master, but glob guard as written false-passes on current patterns (regex/cwd mismatch) — extract fixed version + updated incident doc, then close #37. #46/#48/#49 diagnostics "do not merge" — close in order #49,#48,#46.
6. [VERIFIED] False-pass surface: Turbo skips packages without scripts (13/72 lint, 21/72 test); --passWithNoTests in 7 zero-test packages; github-os ignoreBuildErrors; assets workflows continue-on-error on size report; secret-grep narrow (gitleaks is real control). No committed secrets at HEAD [VERIFIED scan, 5 false positives]; one .env.example only.
7. [VERIFIED] Free-tier risks: no worker bundle-size gate (biggest unmeasured risk); observability head_sampling_rate 1; preview+prod share Cloudflare token [UNVERIFIED scope]; Turso remote HTTP per query; @vercel/blob dead code dependency; public/ 7.76MB healthy; no paid-AI env refs in canonical app. outputFileTracingIncludes patterns correctly rooted, match lockfile versions; post-install match [UNVERIFIED] until CI build (existing verify steps are safety net).
8. [UNVERIFIED] Mission Phase 1-3 goals not found as such in repo docs; inferred from README/AGENTS.md: canonical ai-institute, ICM stages, Cloudflare deploy. Flagged per mission.

### Phase B plan (one merge at a time, rebase/update + green Actions CI, watch deploy)
Deploy-retry fix + #29-intent fresh PR → #26 update → #60 (conflict: recreate/rebase) → #51 → #52 → #37 extract (fixed glob guard + annotations + incident doc updated) → close #37 #27 #35 #45 #49 #48 #46 → agent-tooling policy → split #31 → trim #53 → #42 draft build+tests (never undraft).
Legacy Vercel status failure = expected noise only once #29-intent is in flight; GitHub Actions checks must be green. Note: Vercel App status may persist until founder disconnects it in dashboard.

## Action log
- 2026-12-18 Phase A inspection complete (3 slices + coordinator). No repo changes yet. This file published as draft PR per mission.


## Content/GitHub spec entry (from #95)
# Muse operations log

## 2026-12-19 — Content OS + GitHub Intelligence spec prep

- Action: read-only inventory of Content OS and GitHub Intelligence
  surfaces at master `25b4b55`; wrote
  `docs/ops/content-github-intelligence-spec.md` (exists/gaps/acceptance
  criteria draft/smallest slice/sequence). Docs only, no code, no merges
  (gate pending), zero budget.
- Evidence: file paths cited inline in the spec; studio/social-os/
  content-core and /os/github/github-os/github-intelligence inspected
  directly.
- Blockers: founder gate set, Workflows permission, Stage 02 pick,
  founder login test. Note: this muse-log file also exists on PR #85
  branch — reconcile on rebase after #85 merges (append, do not overwrite
  Phase A/B entries).

## 2026-12-21 Master Execution Order — 5a resolve #97 deploy
- Founder decision [VERIFIED, WhatsApp 2026-12-21]: no GitHub environments / required reviewers / GATE SET; steps 1-2 cancelled. Full autonomy, self-gating only (all Actions green on exact head after rebase, one PR at a time, deploy must succeed + live smoke, revert on failure). Founder checks live product + WhatsApp feedback only.
- #97 explanation [VERIFIED]: merged 2026-12-20 23:16 IST (17:46Z) by Jarvis via GitHub connector under account thebhavyafoundation, merge commit bd284e0, under founder's 2026-12-20 19:47 IST "authorised to merge and deploy" instruction. The GATE SET lock was imposed next morning 2026-12-21 08:35 IST and cancelled ~08:50 IST, so #97 did not merge under a lock. Since 25b4b55, 13 PRs merged 2026-12-20: #85 #86 #90 #91 #87 #88 #108 #92 #93 #109 #95 #96 #97. #42/#94 closed superseded.
- Deploy failure [VERIFIED]: GitHub notification 2026-12-20 23:17 IST — Deploy to Cloudflare Workers run for master bd284e0 failed, job "Build and verify OpenNext bundle" failed in 40 seconds, deploy job skipped. #97 is merged, NOT live. Live site serving previous version (/, /os, /login 200 on 2026-12-21 morning check; homepage contains #93 diagram text equivalent).
- Diagnosis [VERIFIED workflow diff; root cause UNVERIFIED until run log/retry]: PR #97 head f4ae567 passed 11/11 checks incl. OpenNext build (no deploy) and Deploy preview. Production deploy workflow differs from the gate workflow in two ways: (1) its Next.js build step runs `pnpm --filter ai-institute run build` with NO retry, while opennext-build-verify.yml runs `sh scripts/build-with-retry.sh` because next/font/google downloads font CSS at build time and that request fails intermittently on runners (documented in scripts/build-with-retry.sh; same flake previously failed a deploy on fb7a981 while CI passed); (2) deploy uses `npx opennextjs-cloudflare` vs gate `pnpm exec opennextjs-cloudflare`. A 40-second job failure fits an early Next.js build failure (fonts fetch) rather than the full ~3.5-minute OpenNext build. Connector exposes no Actions run-log tool, so the exact failing step log is [UNVERIFIED].
- Action: this docs PR (log + founder checklist) merged to master triggers a fresh production deploy of current master incl. #97 — the smallest legitimate redeploy path, since workflow-file edits need Workflows write permission (previously 403; one test push allowed under 5d). If this deploy also fails, stop other merges, get run annotations, and fix forward (build-retry in deploy workflow) or revert #97. Do not call #97 live until deploy succeeds and live smoke passes.

## 2026-12-21 5a resolved + founder feedback: mobile OS drawer
- 5a [VERIFIED]: PR #110 (log + founder checklist) merged fd30cc8, checks 7/7, triggered fresh production deploy of master incl. #97. No deploy-failure notification in the 12+ minutes after merge (failure email for bd284e0 arrived ~1 minute after that failure); live /, /os, /login all 200 before and after. Homepage chunk fingerprint unchanged — expected for a server-side /os change + docs; /os is login-gated so no public #97 fingerprint exists. #97 is now deployed as part of master fd30cc8. Root cause remains [UNVERIFIED exact step] transient build failure, most likely Google Fonts fetch, exposed by missing build-retry in deploy workflow; fix-forward = add retry to deploy-cloudflare.yml (needs Workflows write permission, 5d test).
- Founder feedback [VERIFIED screenshot 09:25 IST]: mobile OS nav drawer stayed open as translucent overlay after tapping an option; skip link stuck over header. Fix PR: close drawer on link tap + route change + backdrop tap, opaque drawer background, closed drawer hidden, toggle aria-expanded, skip link reveals only on keyboard focus. Regression test added.

- #111 checks: 10/11 green; Remote Playwright verification failed once (run 50724692554), preview deploy itself succeeded and preview /, /os return 200. Re-running checks with this log commit to distinguish flake from regression; do not merge red.

## 2026-12-21 fonts build-fetch removal (deploy reliability)
- Workflows permission test [VERIFIED]: snapshot push of deploy-cloudflare.yml retry fix -> 403 Resource not accessible by integration. Founder-only step remains (checklist item 3); prepared workflow diff kept in workspace pr-deploy-retry.
- Code fix instead: remove next/font/google build-time fetch (root cause of 40s/43s deploy failures); load Inter + Playfair Display at runtime via stylesheet link, --font-sans/--font-display defined in globals.css with system fallbacks. Build no longer needs fonts.googleapis.com. Merging triggers deploy carrying #101 live. Rollback: revert PR.

- #112 checks: 10/11, Remote Playwright failed once (preview deploy succeeded, preview font stylesheet link verified in HTML). Re-running; do not merge red.
- #112 runtime Google Fonts stylesheet failed Remote Playwright twice (preview deploy ok); switched to system font stacks (Georgia serif display, system sans) — no external font fetch at build or runtime. Self-hosted Playfair/Inter via Fontsource is the follow-up if founder wants exact typefaces back.
- #105/#104 merged+deployed (e4c2eab/fbf80c9, health 200, no deploy-failure notification). packages/auth session-hashing implementation PR opened next (dual-read, no forced logout, rollback in db.ts header; satellites stay undeployed until it lands).

## 2026-12-22 UI-library transformation slice 1 (canonical app)
- Founder directive: implement the reel's 10 UI libraries transformation in the real project, canonical app apps/ai-institute (not only the Space prototype).
- Slice: Antigravity-calm hero (particle dash field, one headline, two paths, beUI hold-to-begin, 8 KB SVG logo instead of 816 KB PNG in hero), EvilCharts-style animated cited counts (server-computed from academy-courses + curriculum registry + lesson registry), Bencho swap course cards, Transitions.dev method accordion, BoardUI OS preview cards, UIArc robot Bhavya guide dialog/toast. Adaptive scene-accent tokens, reduced motion, 44px targets.
- Licences: patterns from free/MIT beUI, EvilCharts, UIArc, Transitions.dev core, Bencho free blocks, BoardUI free tier; MotionSites/HorizonX/Kobra paid = inspiration only, no paid code copied, no new dependency (React + existing tokens), zero budget.
- Truth: not-yet-registered stated in hero, first lab planned not built, counts source-cited, no invented impact. SplitHero's unverified "public charitable trust" line no longer on homepage (other pages unchanged, claims wording still founder-pending).
- Rollback: revert PR.
- ui-ux-pro-max (founder-approved, MIT, pinned 1752d28) checklist applied: contrast/focus/44px/reduced-motion/semantic tokens/SVG-no-emoji/150-300ms transitions; its generic generated look rejected, founder Antigravity/Renaissance + adaptive colour govern.
- #114 Remote Playwright failed once on a65fd0f (preview deploy succeeded); re-running checks to distinguish flake from regression.

## 2026-12-23 founder feedback: mobile /app sidebar permanently open
- Founder feedback [VERIFIED screen recording 09:31 IST]: opening /app/profile on his phone to change his admin password, the learner-app sidebar stayed permanently open covering ~60% of the screen, content squeezed beside it with overlapping/ghosted text while tapping Home/Community/Knowledge/Profile; skip-link pill over header.
- Root cause [VERIFIED code]: AppLayout rendered a fixed 240px sidebar at every viewport width with a permanent marginLeft:240 content offset and no mobile drawer — same bug class as the /os drawer fixed in #111, different shell. Sweep: live shells are SiteHeader (root), AppLayout (/app), OsSidebar (/os); AppShell is only reachable via unused LayoutShell.
- Fix: /app sidebar becomes an off-canvas mobile drawer hidden by default (toggle button, closes on link tap + route change + backdrop tap, opaque, aria-expanded/controls), desktop rail large-screen only, content full-width on phones with the 240px offset only at lg, no horizontal overflow. SiteHeader mobile menu now also closes on route change. Skip-link keyboard-only reveal already in globals.css, pinned by test.
- Regression test: app-layout.test.ts (closed-by-default markup on /app/profile, full-width content, three close paths, SiteHeader route-change close, skip-link). Rollback: revert PR.

## 2026-12-23 founder feedback: /app menu fixed live; lesson bounce root cause
- #115 merged 1e52956, checks 11/11, deploy fingerprint changed on /, /os, /login (202s), health 200, no deploy-failure notification. /app mobile drawer live.
- Lesson bounce [VERIFIED code]: academy lesson page silently redirected non-enrolled users to the course page; enroll button below the lesson list; enroll API rejected every non-student role, so founder/admin, builder and researcher accounts could never enrol and every lesson tap bounced forever.
- Fix: opening a listed lesson auto-enrols any authenticated user (profile created if needed) and renders; enroll action allowed for all authenticated roles (other progress writes stay student-only); Start Course moved above modules with honest auto-enrol note; enroll failures surface visibly. Regression test lesson-access.test.ts. Rollback: revert PR.

## 2026-12-23 founder feedback: profile reckless on phone; drawers
- Founder feedback [12:08 IST]: checked founder profile on phone, "reckless"; drawers sometimes do not disappear; ordered smoke test of every page with screenshots (browser lane separate).
- Profile root causes [VERIFIED code on master 2a9a76c]: fixed `1fr 2fr` inline grid with no mobile collapse (identity column ~97px at 375px, 120px avatar overflowing, cards ~198px); styled with CSS variables that do not exist in the design system (--bg/--text/--forest/--border/--bg-raised/--text-secondary; search_code: --forest and --bg-raised defined nowhere, --bg only in archive/) so cards/avatar/role chip rendered transparent; 48px top padding under the fixed 72px site header + floating mobile drawer toggle.
- Fix: single column on phones, two columns from md, real --color-* tokens, top padding clears header + toggle, 44px targets, email/name wrap, avatar 80/96px. Change-password form: 16px inputs (no iOS zoom), 48px targets, full-width submit on phones, role=alert/status messages.
- Drawers: SiteHeader/AppLayout/OsSidebar all closed on tap + route change + backdrop already (#111/#115 verified on master); none closed on Escape or locked body scroll. Added both to all three shells, scroll lock released on close/unmount; header menu trigger/close 40px -> 44px.
- Regression test profile-responsive.test.ts. Rollback: revert PR. Authenticated profile visual proof still needs founder phone check after deploy.

## 2026-12-23 live smoke test P0s: OS drawer stuck, invisible headings, skip pill
- Browser smoke (phone, founder signed in): /os drawer stuck open covering ~65% despite #111, duplicate sidebars; headings invisible above fold (/privacy /terms /about /curriculum /app/learn /register /forest /heritage /community blob heroes); skip-to-content pill permanently visible; learner pill overlaps H1s.
- Root causes [VERIFIED code]: OsSidebar desktop aside had inline display:flex defeating Tailwind `hidden` (256px rail always open on phones; mobile drawer was the duplicate); .dark redefines --color-text-inverse to dark forest so OS active item/brand text was dark-on-dark; Reveal useInView margin -80px + framer SSR opacity:0 with no failsafe; skip-link top:-100% unreliable; /app pages use undefined legacy tokens (--bg etc, 13 files).
- Fix: remove inline display from OS desktop rail, OS toggle below fixed header 44px, brand-ivory text in OS shell; AppLayout main top padding clears header+toggle for every /app page; OS main padding likewise; skip-link transform hide, focus-visible only; legacy token aliases in globals (:root + .dark); Reveal margin 0 + 1.2s force-visible failsafe; CSS reveal-failsafe for any inline opacity:0 element after 2.5s.
- Guard tests extended in profile-responsive.test.ts. Rollback: revert PR.

## 2026-12-23 founder hero: sunrise panel from his logo image
- Founder supplied logo/slide images; directive: extract images only, ignore slide text, hero resembling first image bottom (full-bleed Himalayan sunrise, white B logo integrated, BHAVYA serif, gold FOUNDATION, Nature/Knowledge/Heritage).
- Extracted images only from uploads (slide text ignored): sunrise panel, logo, seedling, mission figure, banyan, forest/temple/planting, grid panels, robot — contact sheet in deliverables. Founder then approved generated imagery + 3D: generated 2048px sunrise ridges scene (no logo/text) from panel reference, official lockup composited undistorted as 3D layered logo (ivory derivation of official PNG; repo logo.svg is a broken redraw, not used), Ken Burns + sun glow + pointer tilt + scroll parallax, reduced-motion static, real-HTML headline/CTAs, chapters/counts/method/OS preserved, not-yet-registered plain. Header/footer/auth logo 815KB PNG -> 35KB official. Logo placement rules in DESIGN.md. Phone/desktop screenshot QA. Rollback: revert PR.

## 2026-12-23 founder imagery placed where it belongs
- Directive: put extracted images properly where they should be. Placement: mission images photo-top on FourPillars cards (canopy/student/temple/planting), seedling FinalCta closing background with scrim, mission figure /about hero (fixes broken /images/about-hero.webp), banyan /about mission panel, generated same-language forest/heritage/community hero scenes from founder panels, robot portrait in Meet Bhavya dialog. Images only, no slide claims; chapters keep credited photography; logo per distilled system. Guard test imagery-placement.test.ts. Rollback: revert PR.

## 2026-12-23 #122 inspection: hero contrast + first-screen headings
- Inspection: About hero heading washed out (light ivory overlay under ivory text); Forest/Heritage phone first screens image-only (hero copy inside Reveal wrappers starting opacity 0, centred taller-than-viewport block); skip pill visible in headless capture.
- Fix: About dark forest-950 scrim 0.72 + gold-200 label; HeroBackground photo scrim darkened (forest-950 68/76/88% over light skies, AA for ivory/gold-200); mission-hero layout aligns phone content to top under header, buttons stack 48px; hero copy no longer reveal-wrapped (forest/heritage/community), ParallaxHero content fade removed; skip-link visibility/clip hidden until focus-visible. Imagery placement #122 and sunrise hero #120 preserved. Guard test hero-first-screen.test.ts. Rollback: revert PR.

## 2026-12-23 Clief Notes lesson navigation across academy
- Founder: make all modules/lessons like Clief Notes. Implemented pattern (not content) across 10 academy courses / 87 lessons: single-column shelf cards (cover, 2-line promise, progress % in card, whole-card tap to menu, Wahin se shuru karo resume), course menu map (chevron collapse expanded default, Module.Lesson numbered rows, green check complete, progress bar, collapsed Where-to-go-next routing), lesson one-way travel (Saare lessons / Agla named destination top row + sticky bottom bar, no Previous, no breadcrumb, in-text Agla with benefit, seamless module boundary, course-end routing hub, homework anchor).
- Bottleneck found+fixed: completion backend existed but no UI called it, and progress API authenticated via Supabase while live login is custom session — every progress write failed for real learners. Route now uses getSessionUser; completeLesson open to canonical roles (own progress only), other writes student-only.
- Tier labels honest only: advanced/expert show subscription-later/abhi-free; no payment/locking built (registration legal gate). No per-lesson check-in thread exists — homework anchored, gap stated in UI. Public curriculum registry (86 modules) untouched, honesty #119 separate.
- Guard test course-navigation.test.ts. Rollback: revert PR.

## 2026-12-24 queue resume (founder present to tap)
- #119 closed as superseded by #131 (merged 4d2f6bd, live fingerprint verified 2026-12-23); evidence comment already on #119.
- #102 recreated on current master: seeded /os/github/repositories and [id] pages (test-seed rows, invented health/Bhavya scores) replaced with redirect to real read-only /os/github; guard test github-seeded-subpages.test.ts. Rollback: revert PR.

- 2026-12-24 founder feedback: hero logo blur root cause = 3 offset ivory ghost layers; founder picked F Golden Hour Official from sunrise options; single crisp official lockup + centred sun glow + masked shine sweep; founder Himalayan sunrise full hero background (watermark cropped out) animated above; founder images placed Forest stream/Heritage temple/Knowledge library/Community learning circle, illustrative alt text, night-moon image excluded per founder.

- 2026-12-24 founder copy directive: transparent, never over-explained. Removed not-yet-registered repetition from hero/header/assistant; one formal-status line in footer; support page rewritten confident with no registered/80G/donation claim (false registered-trust 80G copy removed); module empty state confident. Guard test copy-confidence.test.ts.

- 2026-12-24 founder feedback: Community pillar card foreign-stock children planting replaced with rural Himachal learning circle (Gemini asset 2026-12-23, watermark cropped, AI-generated illustrative alt, never a claimed real Bhavya event). Audit: Heritage gopuram (not Himachal) -> Himachal stone-slate temple; Forest generic canopy -> Himachal deodar stream; Knowledge student already Indian/Himalayan, kept. Same three scenes replace course covers reusing them. Guard test imagery-placement.test.ts. Rollback: revert PR.

## 2026-12-24 icon system completion (founder audit)

9/27 icons defined-only, decorative categories missing. Wired all icons to real surfaces + BhavyaDecor dividers/patterns/spots/loading + guard test. Notifications defined-only (no system, no fake bell).

- 2026-12-24 founder feedback: Chapter 1/2/3 PublicStoryShell portion removed from homepage (hero/pillars intact); guard test homepage-no-chapters.

- 2026-12-24 founder feedback follow-up: Chapter I-IV kickers removed from homepage sections (sections kept, plain kickers).
