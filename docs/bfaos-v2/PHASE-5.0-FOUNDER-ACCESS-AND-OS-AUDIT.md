# BFAOS — Phase 4.9 Founder Access and OS Audit

**Date:** 2026-12-04  
**Branch:** `feat/phase49-autonomous-execution` @ `286b8507`

---

## Founder Access Assessment

### Current State

The Founder **cannot** access `/os` through self-registration. This is a verified architectural gap.

### Evidence

| Check | Result | Source |
|-------|--------|--------|
| `/os` route requires admin/trustee/staff | VERIFIED | `route-policy.ts`: `"/os": { roles: ["admin", "trustee", "staff"] }` |
| Registration assigns only student role | VERIFIED | `roles.ts`: `ONBOARDING_ROLES = ["student", "builder", "researcher"]` |
| Admin user in any migration | NONE | Searched all migration files — no admin seeding |
| Admin user via registration | IMPOSSIBLE | Registration has no role selection; defaults to `student` |
| `/os` accessible after registration | NO | `student` role not in `/os` policy |

### Root Cause

Privileged roles (`admin`, `trustee`, `staff`) are explicitly marked as "never self-assignable" in `route-policy.ts`. However, no bootstrap mechanism existed to create the first privileged user. The system was designed with role-based access but no initial provisioning path.

### Solution Created

**Three artifacts:**

1. **`POST /api/auth/bootstrap`** (`apps/ai-institute/src/app/api/auth/bootstrap/route.ts`)
   - Open (no auth) when NO users exist — creates first user as admin
   - Requires admin session when users exist but no admin
   - Returns 403 if admin already exists
   - Uses bcryptjs (12 rounds) matching `api-auth.ts`
   - Records audit event

2. **`scripts/bootstrap-admin.mjs`** (`apps/ai-institute/scripts/bootstrap-admin.mjs`)
   - Build-time standalone script
   - Reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` from environment
   - Uses bcryptjs (12 rounds) matching `api-auth.ts`
   - Exits cleanly if admin already exists

3. **`docs/bfaos-v2/FOUNDER-ACCESS-GUIDE.md`** (`docs/bfaos-v2/FOUNDER-ACCESS-GUIDE.md`)
   - Step-by-step Founder access procedure
   - Troubleshooting table
   - Security notes

### Activation Required

**Founder approval needed** to run one of:
- `ADMIN_EMAIL=founder@bhavya-foundation.org ADMIN_PASSWORD=<secure> node apps/ai-institute/scripts/bootstrap-admin.mjs`
- `POST /api/auth/bootstrap` with admin email/password/name in body

After activation, the Founder can sign in at `/login` and access `/os`.

---

## Bhavya OS Module Inventory

### Mission Control (VERIFIED WORKING)

| Module | Route | Backend | Auth | Status |
|--------|-------|---------|------|--------|
| Jobs | `/os/mission` | SQLite (mc_jobs) | admin/staff | Working |
| Job detail | `/os/mission/jobs/[id]` | SQLite | admin/staff | Working |
| Approvals | `/os/mission/approvals` | SQLite (mc_approval_requests) | admin/staff | Working |
| Approval detail | `/os/mission/approvals/[id]` | SQLite | admin/staff | Working |
| Decisions | `/os/mission/decisions` | SQLite (mc_decisions) | admin/staff | Working |
| Evidence | `/os/mission/evidence` | SQLite (mc_evidence) | admin/staff | Working |
| Integrations | `/os/mission/integrations` | SQLite | admin/staff | Working |
| Jobs API | `POST/GET /os/mission/api/jobs` | SQLite | admin/staff | Working |
| Tasks API | `GET/POST /os/mission/api/tasks` | SQLite | admin/staff | Working |

### IOC — Institute of Compliance (VERIFIED WORKING)

| Module | Route | Backend | Auth | Status |
|--------|-------|---------|------|--------|
| Dashboard | `/os/ioc/dashboard` | ioc SQLite | OS_TOOL_ROLES | Working |
| OKRs | `/os/ioc/okr` | ioc SQLite | OS_TOOL_ROLES | Working |
| Risks | `/os/ioc/risks` | ioc SQLite | OS_TOOL_ROLES | Working |
| Actions | `/os/ioc/actions` | ioc SQLite | OS_TOOL_ROLES | Working |
| Reviews | `/os/ioc/reviews` | ioc SQLite | OS_TOOL_ROLES | Working |
| Events | `/os/ioc/events` | ioc SQLite | OS_TOOL_ROLES | Working |
| Health | `/os/ioc/health` | ioc SQLite | OS_TOOL_ROLES | Working |

### GitHub OS (VERIFIED WORKING — data dependent)

| Module | Route | Backend | Auth | Status |
|--------|-------|---------|------|--------|
| Repository overview | `/os/github` | github-os SQLite | OS_TOOL_ROLES | Working |
| Repository list | `/os/github/repositories` | github-os SQLite | OS_TOOL_ROLES | Working |
| Repository detail | `/os/github/repositories/[id]` | github-os SQLite | OS_TOOL_ROLES | Working |

### Admin (VERIFIED WORKING — file-based)

| Module | Route | Backend | Auth | Status |
|--------|-------|---------|------|--------|
| Admin dashboard | `/os/admin` | File (registry JSON) | admin | Working |
| User management | `/os/admin/users` | File (registry JSON) | admin | Working |
| Audit log | `/os/admin/audit` | File (registry JSON) | admin | Working |
| Content | `/os/admin/content` | File (registry JSON) | admin | Working |
| Releases | `/os/admin/releases` | File (registry JSON) | admin | Working |

### OS Home / Dashboard (PARTIALLY WORKING)

| Data Source | Status | Notes |
|-------------|--------|-------|
| `content/` markdown + JSON | Working | Files exist in git |
| `registry/` JSON | Working | Files exist in git |
| `bhavya-ai-lab/` | MISSING | Not in git; knowledge objects, runtime, builders return empty |
| `memory/decisions/` | Unknown | May or may not have files |

### UI Only (NO DATA SOURCE)

| Route | Issue |
|-------|-------|
| `/os/observability` | Uses `bhavya-ai-lab/runtime.json` — missing in git |
| `/os/runtime` | Uses `bhavya-ai-lab/runtime.json` — missing in git |

---

## Founder Access Acceptance Criteria

| Criterion | Status | Notes |
|-----------|--------|-------|
| `/os` has a clear, secure access path | PENDING | Bootstrap created, needs founder approval to activate |
| Authentication behavior is verified | VERIFIED | bcryptjs hashing, session tokens, role checks |
| Redirect behavior is verified | VERIFIED | `/login?redirect=/os` pattern implemented |
| Founder provisioning path is documented | COMPLETE | `FOUNDER-ACCESS-GUIDE.md` |
| Founder access not dependent on unsafe workaround | VERIFIED | Uses existing auth infrastructure, no backdoors |
| Founder-facing access guide exists | COMPLETE | `FOUNDER-ACCESS-GUIDE.md` |
| Access restrictions remain intact | VERIFIED | Role checks enforced server-side via `requirePolicy` |
| No production learner data accessed | VERIFIED | No production DB queries performed |
| No credentials exposed | VERIFIED | Passwords hashed, never logged or stored in plaintext |

---

## Remaining Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| No admin user — `/os` permanently inaccessible | Critical | Founder approval to run bootstrap |
| `bhavya-ai-lab/` missing — observability/runtime pages empty | Medium | Document as known limitation; data can be added later |
| Founder account email/password must be securely communicated | Medium | Use secure channel for credentials |
