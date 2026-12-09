# BFAOS — Phase 4.9 GitHub OS Audit

**Date:** 2026-12-04  
**Branch:** `feat/phase49-autonomous-execution` @ `286b8507`

---

## GitHub OS Discovery

### Location
- **Route:** `/os/github` (and sub-routes `/os/github/repositories`, `/os/github/repositories/[id]`)
- **Policy:** OS_TOOL_ROLES (`educator`, `researcher`, `builder`, plus admin)
- **Component:** `apps/ai-institute/src/app/os/github/page.tsx`
- **Data source:** `getGitHubData()` from `apps/ai-institute/src/lib/os-data.ts`
- **Database:** `github-os` SQLite database (migrations 001-002)

### Architecture

GitHub OS reads from a dedicated SQLite database (`github-os`). The `getGitHubData()` function queries:

| Query | Table | Fields |
|-------|-------|--------|
| Repositories | `repositories` | id, name, slug, description, language, stars, forks, license, health_score, technology_score, bhavya_score, engineering_maturity, architecture_summary, why_bhavya_cares, learning_difficulty, recommendation_type, tech_stack, topics |
| Activity events | `activity_events` | id, type, entity_type, entity_id, title, description, created_at |
| Tech radar | `tech_radar` | (various fields) |
| Recommendations | `recommendations` | (various fields) |

Falls back to empty arrays if database is unavailable.

### Sub-routes

| Route | Purpose | Status |
|-------|---------|--------|
| `/os/github` | Repository overview with summary cards, tech radar, recent activity | Wired |
| `/os/github/repositories` | Repository list | Wired |
| `/os/github/repositories/[id]` | Individual repository detail | Wired |

### Local Repository State

The page also calls `getLocalRepoState()` from `apps/ai-institute/src/lib/local-repo-state.ts` to show:
- Working tree status (clean/modified)
- Commits ahead/behind vs upstream

---

## GitHub OS Capability Matrix

| Capability | UI | Backend | Integration | Tested | Status |
|------------|----|---------|-------------|--------|--------|
| Repository overview | ✅ | ✅ | github-os DB | No | PARTIALLY WORKING |
| Repository list | ✅ | ✅ | github-os DB | No | PARTIALLY WORKING |
| Repository detail | ✅ | ✅ | github-os DB | No | PARTIALLY WORKING |
| Branches | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Commits | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Issues | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Pull requests | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| CI checks | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Actions | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Deployments | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Mission integration | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Agent integration | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Evidence tracking | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Notifications | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Safe issue creation | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Safe task creation | ❌ | ❌ | — | No | NOT IMPLEMENTED |
| Repository search | ❌ | ❌ | — | No | NOT IMPLEMENTED |

---

## Integration Assessment

### How GitHub OS interacts with other systems

| System | Integration | Status |
|--------|-------------|--------|
| Bhavya-OS repository | Local repo state (working tree, ahead/behind) | Working |
| GitHub Actions | None | Not implemented |
| OpenCode | None | Not implemented |
| Mission Control | None | Not implemented |
| Kernel | None | Not implemented |
| Agents | None | Not implemented |
| Cloudflare | None | Not implemented |

### Gaps

1. **No GitHub API integration** — Data comes from a local SQLite database, not from the GitHub API. No real-time repository, PR, issue, or CI data.
2. **No write capabilities** — Cannot create issues, PRs, or tasks from GitHub OS.
3. **No Mission Control linkage** — Cannot link GitHub work to missions or tasks.
4. **No agent integration** — Cannot view or trigger agent work from GitHub OS.

---

## Recommendations (Highest Impact MVP)

### Phase 1: Connect to GitHub API (requires founder approval for token)

- Add GitHub App or Personal Access Token for read-only access
- Sync repositories, branches, commits, issues, PRs from thebhavyafoundation/Bhavya-OS
- Display CI status from GitHub Actions

### Phase 2: Mission Control Linkage

- Link repositories to Mission Control jobs
- Create Mission Control tasks from GitHub issues
- Track PR review status in Mission Control

### Phase 3: Safe Write Capabilities

- Safe issue creation (with templates)
- Safe task creation linked to Mission Control
- PR metadata display with review status

---

## Evidence

| Item | Evidence |
|------|----------|
| Route exists | `apps/ai-institute/src/app/os/github/page.tsx` |
| Policy defined | `route-policy.ts`: OS_TOOL_ROLES for `/os/github` |
| Data source | `os-data.ts`: `getGitHubData()` queries github-os DB |
| Migrations | `packages/database/migrations/github-os/001_baseline_schema.ts`, `002_add_fk_indexes.ts`, `002_daily_intelligence_loop.ts` |
| No GitHub API | Confirmed — no octokit or github API client found in codebase |
