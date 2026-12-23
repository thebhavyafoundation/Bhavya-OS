# Auth hardening design — admin fallback provenance, `packages/auth` sessions, PBKDF2 cost

Status: **design / evidence only.** No code, production, secret, or credential
change is made by this document. Credential values are deliberately never
quoted here. Labels: [VERIFIED] = checked in this repo/history on 2026-12-19;
[UNVERIFIED] = cannot be established from the repo; [RECOMMENDATION] = proposal
awaiting founder approval.

Scope: (3) was the historical hardcoded admin fallback in
`apps/ai-institute/src/scripts/create-admin-user.ts` ever executed?
(4) `packages/auth` plaintext session lookup — audit + migration design.
(5) PBKDF2 iteration benchmark + target recommendation.

---

## 3. Historical admin fallback: execution uncertain, rotation necessary

### Verdict

- [UNVERIFIED] **Whether the fallback was ever executed cannot be proved or
  disproved from repository evidence.** No production database was accessed.
- [RECOMMENDATION] **Treat the committed fallback credential as compromised
  and rotate the founder admin password** (founder action; not done here),
  unless the founder can positively attest that the current production admin
  password was set through an environment variable / bootstrap flow, differs
  from the committed fallback, and the fallback value was never used anywhere
  else. Even then, check whether an account exists under the fallback email
  (see "Founder checks" below) before closing this.

Reasoning in one line: a production-targeting script with a silent hardcoded
fallback sat in git history for ~2 months, a production admin account exists
whose creation path is not recorded, and absence of an execution record is not
evidence of non-execution.

### Evidence chain

| # | Fact | Evidence |
|---|------|----------|
| 1 | [VERIFIED] The fallback (literal fallback email, name, and password when `ADMIN_EMAIL`/`ADMIN_NAME`/`ADMIN_PASSWORD` are unset) is present on `master` (`25b4b55`) today. Removal exists only in the unmerged draft branch `sec/create-admin-env-required` (`6c4f144`, PR #101). | `apps/ai-institute/src/scripts/create-admin-user.ts` on master vs `6c4f144` |
| 2 | [VERIFIED] The fallback predates the visible history of the file. It is already present in `5c82055` (2026-10-16), an orphan/root import commit whose message is about an unrelated CI fix; the true introduction commit is not in this repo's history. It was still present, unchanged in that respect, in `6a648b5` (2026-12-10, PR #82), which only switched its hashing from bcrypt-12 to PBKDF2. | `git log --follow` on the file: only `5c82055`, `6a648b5`, `6c4f144` touch it |
| 3 | [VERIFIED] The script targets production by design: its header says it creates the admin "in the production Turso database", requires `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN`, and on creation prints the password to stdout. If the user already exists it only promotes the role — it does **not** reset the password. | script header + body on master |
| 4 | [VERIFIED] It is wired as a package script: `db:create-admin` in `apps/ai-institute/package.json`. | `package.json:16` |
| 5 | [VERIFIED] No CI workflow references it: none of the 9 workflows in `.github/workflows/` mention `create-admin`, `db:create-admin`, or `bootstrap-admin`. So CI never ran it. | grep over `.github/` on master |
| 6 | [VERIFIED] No runbook instructs running it. `docs/bfaos-v2/FOUNDER-ACCESS-GUIDE.md` and `.ai/tasks/contracts/TASK-009.json` point only at the env-required `scripts/bootstrap-admin.mjs` and the bootstrap API endpoint. The sole doc mention of `create-admin-user.ts` is a Dec 10 execution-log table row noting it "Writes PBKDF2 via the shared hasher" — a code change record, not an execution record. | grep over `docs/`, `.ai/` on master |
| 7 | [VERIFIED] On 2026-12-04 the Phase 4.9 investigation recorded "no admin user" / "no bootstrap mechanism exists" and the founder approved creating the first admin via `bootstrap-admin.mjs` with env vars. That script is env-required (exits if unset) and writes only to the local SQLite database via `@bhavya/database` registry — it cannot by itself create the production Turso admin. The Dec 4 authors appear to have been unaware of `create-admin-user.ts`, which weakens "we would have recorded it" as an argument. | `docs/bfaos-v2/PHASE-5.0-AUTONOMOUS-EXECUTION-LOG.md` Dec 4 entries; `scripts/bootstrap-admin.mjs` |
| 8 | [VERIFIED] By 2026-12-10 production had exactly 2 users (`admin: 1`, `student: 1`), founder login verified, and the admin's stored hash was legacy bcrypt (first post-#82 login: 485 ms CPU, "Password hash upgraded"). | execution log Dec 10 M5 + D-11 entries |
| 9 | [UNVERIFIED] Which path created that production admin is **not recorded**. A legacy bcrypt hash is consistent with at least three paths: the bootstrap API endpoint (bcrypt at the time), `create-admin-user.ts` before PR #82 (bcrypt-12), or registration followed by promotion. Repository evidence cannot distinguish them, and cannot show whether `ADMIN_PASSWORD` was set in the environment if the script was the path used. | inference from 2, 7, 8 |
| 10 | [VERIFIED] No commit message records executing the script; the only commits touching it are the import, the PBKDF2 switch, and the #101 removal. | `git log --all --grep=admin`, file history |

### What this does and does not establish

- Established: the credential was committed (anyone with repo read access since
  at least 2026-10-16 could read it; repo visibility was not verified here),
  the script was runnable against production with one package command, and the
  fallback applied silently — no warning — if env vars were missing.
- Not established: that it ran, that it ran env-less, or that the current
  production password equals the fallback. Equally, not established that it
  never ran.
- Deleting the literal in PR #101 does not purge it from git history; rotation
  is the control that makes the historical value useless. History rewriting
  is not recommended as a substitute (it breaks every clone/PR base and still
  cannot un-disclose the value).

### Founder checks (production, founder-only, not done here)

1. Does a `users` row exist under the fallback email literal from the script?
   If yes: that account's password must be rotated or the account disabled,
   regardless of any other attestation.
2. Is the current founder admin password identical to, or derived from, the
   committed fallback? If yes or unsure: rotate.
3. After rotation: invalidate existing sessions for the admin account
   (delete its `sessions` rows) so a possibly-known password cannot be
   combined with a live session, then sign in fresh and confirm `/os` access.
4. Record the outcome (date + which checks ran, never values) in the ops log
   so this question never has to be re-litigated from archaeology.

Adjacent note [VERIFIED]: `apps/ai-institute/src/scripts/db-seed.ts` also
contains hardcoded demo-account passwords, but it refuses to run when
`NODE_ENV=production` and seeds the local database only. It is a lesser,
separate cleanup; do not conflate it with the production-targeting script
above.

---

## 4. `packages/auth` plaintext session lookup — audit + migration design

### Audit [VERIFIED on master `25b4b55`]

- `packages/auth/src/db.ts` looks sessions up by **plaintext token** in both
  adapters: local SQLite (`SELECT token, user_id, expires_at FROM sessions
  WHERE token = ?`, line 112) and remote Turso/libSQL (same SQL, line 143).
  Expiry cleanup deletes by plaintext token. `SessionRow` returns the stored
  token value to callers.
- `packages/auth/src/validate-session.ts` reads the `session-token` cookie and
  passes it straight to `findSession`. There is no hashing anywhere in the
  package, and the package has no tests.
- Consumers: five satellite apps depend on `@bhavya/auth` and wrap
  `requireAuth` — `apps/admin`, `apps/bhavya-intelligence-network`,
  `apps/github-os`, `apps/ioc`, `apps/social-os`. The canonical
  `apps/ai-institute` does **not** depend on it; it has its own session
  repository. No consumer uses `findSession`/`SessionRow` directly (only
  `requireAuth`/`AuthUser`), so narrowing `SessionRow` is low-risk.
- Interaction with draft PR #96 (`sec/bootstrap-roles`): ai-institute will
  store only `sha256:<hex digest>` of the cookie token, dual-read legacy
  plaintext rows, upgrade them on first use, and refuse a presented
  `sha256:` value as a cookie (digest-replay guard, `2638dc6`). The moment
  #96 merges, **every new or upgraded session becomes invisible to
  `packages/auth`** — satellite-app auth fails closed (401) for those
  sessions. That is an availability break, not a security hole, but it means
  #96 and this migration should land together or in immediate sequence, and
  no satellite should be deployed against production sessions until both are
  in.
- Residual exposure until migrated: any legacy plaintext row still in
  `sessions` is a live, replayable credential if the table leaks. Session
  TTL is 7 days (`SESSION_DURATION_MS` in ai-institute), which bounds the
  legacy tail.

### Migration design [RECOMMENDATION — design only, no code in this PR]

Mirror #96 exactly; do not invent a second format.

1. **Shared format, duplicated helper (minimal slice).** Add
   `packages/auth/src/session-token.ts` implementing the identical
   `sha256:` + hex(SHA-256(token)) scheme via `crypto.subtle`, cross-referenced
   to `apps/ai-institute/src/lib/session-token.ts`, with a shared test vector
   (fixed input token → fixed digest) asserted in both packages so the two
   copies cannot silently drift. Consolidating into one package that
   ai-institute also imports is the cleaner end state, but it adds a new
   dependency edge from the canonical app to a satellite-facing package;
   defer that to its own reviewed change.
2. **Dual-read lookup (both adapters).** Hash the presented token first;
   look up `sha256:<digest>`. Only if that misses **and** the presented value
   does not start with `sha256:` (digest-replay guard, same as #96), fall
   back to the plaintext lookup. A presented digest must never match a stored
   digest directly.
3. **Opportunistic upgrade.** On a legacy hit that is unexpired, best-effort
   `UPDATE sessions SET token = ? WHERE token = ?` (digest, plaintext).
   Failure must not reject the session; the next request retries. The
   `WHERE token = <plaintext>` clause makes concurrent upgrades idempotent —
   the loser updates zero rows.
4. **Expiry + deletion cover both forms.** Expired-row cleanup deletes by
   digest OR plaintext, so logout/expiry cannot leave a legacy twin behind
   (same rule as #96's `delete`).
5. **Stop returning the stored value.** `SessionRow` drops `token` (keep
   `user_id`, `expires_at`); `validateSession` already ignores it. This
   prevents future callers from logging or echoing a stored digest/plaintext.
6. **Invalidation policy.** Default: **no forced logout** — dual-read +
   upgrade + 7-day TTL drains legacy rows naturally. Exception: if §3's
   founder checks find the fallback account exists, or any table leak is
   suspected, hard-invalidate instead (delete all `sessions` rows; everyone
   signs in again) — that is a founder-approved production action, not part
   of the code change. After ≥7 days in production with the dual-read live,
   a follow-up removes the plaintext branch entirely; until then the branch
   is the documented, time-boxed exception.
7. **Sequencing.** Land this package change before or with #96's merge; if
   #96 lands first, satellite apps must stay undeployed until this lands.
   No schema change either way (same TEXT primary key).

### Tests to add with the implementation

- Vector: known token → known `sha256:` digest (parity with ai-institute).
- Hashed row found by cookie token; stored digest presented as cookie → null.
- Legacy plaintext row found, upgraded in place, second lookup hits digest.
- Legacy row presented after upgrade via digest-as-cookie → null.
- Expired hashed and expired legacy rows → null and row deleted.
- Upgrade write failure (simulated) still returns the session.
- Both adapters (local SQLite temp DB; remote adapter against a mocked
  libSQL client) — the package currently has zero tests, so this also
  establishes its test harness; wire it into CI like other packages.
- Consumer smoke: one satellite app's existing auth test still passes
  (they mock `@bhavya/auth` today, so add at least one unmocked
  validate-session test in the package itself).

### Rollback

Revert the package change: hashed rows become invisible to the old plaintext
lookup (affected satellite users sign in again via ai-institute, which mints
a fresh hashed session — still invisible to reverted `packages/auth`, so
rollback only restores legacy-row access). No data migration to undo; rows
are never rewritten back to plaintext. If rollback is needed after #96 is
live, the correct fix is forward (re-land dual-read), not reverting #96.

---

## 5. PBKDF2 benchmark + iteration target

### Current implementation [VERIFIED]

- `apps/ai-institute/src/lib/password.ts`: PBKDF2-HMAC-SHA256 via WebCrypto
  `crypto.subtle.deriveBits`, **100,000 iterations**, 16-byte random salt,
  256-bit derived key, stored as `pbkdf2$sha256$<iterations>$<salt>$<key>`.
  The count travels with the hash; `verifyPassword` re-derives at the stored
  count and reports `needsRehash` below target, so raising the constant
  upgrades each account on next successful login. `MAX_ACCEPTED_ITERATIONS`
  is 1,000,000, so 600k needs no format change.
- Two script copies hardcode the same 100,000 and must move in lockstep or
  they will mint below-target hashes: `scripts/bootstrap-admin.mjs` and
  `src/scripts/db-seed.ts` (seed is local-only). `create-admin-user.ts` uses
  the shared hasher.
- Production baseline [VERIFIED, execution log Dec 10]: at 100k, full login
  requests measured **33–45 ms CPU** on Workers; legacy bcrypt logins
  measured 364–485 ms and one request was terminated at 259 ms
  (`exceededCpu`, error 1102). Workers Free nominal budget is **10 ms CPU
  per request** — current login already runs on overrun slack, it does not
  fit the nominal budget.

### Local benchmark [VERIFIED — this machine, 2026-12-19]

Script: `apps/ai-institute/scripts/pbkdf2-benchmark.mjs` (added with this
doc; Node `crypto.pbkdf2Sync`, SHA-256, 16-byte salt, 32-byte key, 15 runs
per count after warmup, two passes). Environment: Node v24.22.1, linux x64,
AMD EPYC 9D25 (shared VM, 4 vCPU visible).

| Iterations | Pass 1 median | Pass 2 median | Min (both) | Max (both) |
|-----------:|--------------:|--------------:|-----------:|-----------:|
| 100,000 | 24.7 ms | 24.6 ms | 24.2 ms | 35.3 ms |
| 210,000 | 52.8 ms | 54.3 ms | 50.7 ms | 77.3 ms |
| 310,000 | 80.0 ms | 76.8 ms | 74.8 ms | 109.6 ms |
| 600,000 | 149.0 ms | 148.8 ms | 145.1 ms | 173.3 ms |

Cost is linear in iterations (~0.25 ms per 1,000 locally), as expected.

### Extrapolation to Workers [UNVERIFIED — labelled estimate, not a measurement]

Local ≠ Workers: different CPU, Node/OpenSSL `pbkdf2Sync` vs Workers
WebCrypto native code, isolate cold-start, DB round-trips, and slack policy
all differ. The only anchor is production: 100k ⇒ 33–45 ms **total** login
CPU, of which PBKDF2 is the dominant but not sole part. Assuming PBKDF2
scales linearly and other login cost stays roughly constant:

- 210k ⇒ roughly 55–75 ms total. Comfortably below the observed 259 ms
  termination point; still 5–7× the nominal 10 ms budget (slack-dependent,
  as today).
- 310k ⇒ roughly 80–105 ms total.
- 600k ⇒ roughly 150–190 ms total — below where bcrypt was terminated, but
  with far less headroom for cold isolates, noisy neighbours, or a tighter
  slack policy. Intermittent 1102s on login (founder lockout risk) are a
  realistic failure mode, and the one-time upgrade login pays verify-at-old
  + hash-at-new (100k + 600k ≈ 700k-equivalent) exactly once per account.

OWASP Password Storage Cheat Sheet recommends **600,000 iterations for
PBKDF2-HMAC-SHA256** (checked 2026-12-19:
<https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>).
Current 100k is 1/6 of that; each doubling doubles offline-guessing cost
after a hash-table leak. Login is rate-limited (5 attempts / 15 min per the
Dec 10 log), which bounds online guessing but does nothing for a leaked
hash — iteration count is the leaked-hash control.

### Recommendation

1. **End-state target: 600,000** (OWASP), reached only on measured Workers
   evidence, not on the local numbers above.
2. **Measure-on-preview step (required before any raise):** deploy a preview
   build with the constant set successively to 210k / 310k / 600k; run ≥20
   scripted logins per level including cold isolates; record Workers Logs
   CPU p50/p95/max and `exceededCpu` count per level, plus one
   upgrade-login (old hash → new) per level. Adopt the highest level with
   zero `exceededCpu` and p95 total login CPU ≤ ~120 ms (leaving ≥2×
   headroom under the observed 259 ms termination). If 600k fails that bar,
   adopt **210,000 as the interim target** (2.1× current attacker cost,
   modest CPU increase) and record the residual gap to OWASP as an accepted,
   dated risk tied to the Free-plan CPU ceiling — revisit if the plan or
   platform budget ever changes. Do not jump straight to 600k in production.
3. Whichever level is chosen, change all three constants together
   (`password.ts`, `bootstrap-admin.mjs`, `db-seed.ts`), update the founder
   guide's stated count, and note that existing hashes upgrade lazily via
   `needsRehash` — no forced password reset is needed for the raise itself
   (separate from §3's rotation, which is about a possibly-known password).
4. Re-run `pbkdf2-benchmark.mjs` on any future hardware/plan change and
   append results here rather than re-deriving from memory.

### Rollback (for the eventual iteration change)

Lowering the constant back is safe: verification honours the stored count,
so hashes minted at the higher count keep verifying (at that higher cost —
rollback does not make those logins cheaper; only a password change or
rehash-on-login at the lower target would, and `needsRehash` only fires
below target). Choose the level on preview evidence precisely because
rollback is only partial.

---

## Summary of decisions needed from the founder

1. §3: run the production checks and rotate the admin password (or attest
   with evidence why not). [BLOCKED on founder — production/credential action]
2. §4: approve implementing the `packages/auth` dual-read migration,
   sequenced with PR #96. [Design ready]
3. §5: preview measurement done 2026-12-23 — see §5.1. Neither 600k nor
   210k is safe on the current Free plan; 100k retained, dated accepted risk.


---

## 5.1 Preview measurement and decision — 2026-12-23 [VERIFIED]

Founder approved the measurement step on 2026-12-23. A temporary benchmark
route (allowlisted iteration counts, benchmark input only, removed before
merge) was deployed to the preview worker
(`bhavya-foundation-preview`, same OpenNext build path as production, no
runtime secrets) via PR #130 and measured 2026-12-23 ~14:09–14:31 UTC.
Workers timers do not advance during native `deriveBits`, so the evidence is
success/termination per count plus local timings, not a server-side ms figure.

Preview results (20 requests per count, then 5-request confirmation):

| Iterations | Preview outcome |
|-----------:|-----------------|
| 1,000 | 200 |
| 100,000 (current) | 200, consistently (19/20 + 5/5; one 404 was the shared preview worker being replaced by another PR) |
| 130,000 | 500 empty body (CPU termination), 4/5 + earlier 20/20 pattern at higher counts |
| 160,000 | 500, 5/5 |
| 210,000 | 500, 20/20 and 5/5 |
| 600,000 | 500, 20/20 and 5/5 |
| 700,000 (upgrade-login equivalent) | 500, 20/20 |

Local timings same day (Node v24.22.1, linux x64, AMD EPYC 9D25 shared VM;
WebCrypto `deriveBits`, 15 runs): 100k median 24.8 ms, 210k median 51.3 ms,
600k median 147.4 ms, 700k median 172.9 ms. Local `pbkdf2Sync` benchmark
minima agreed (24.1 / 50.9 / 145.8 ms).

**Decision 2026-12-23: keep 100,000. Do not raise to 210,000 or 600,000 on
the current Cloudflare Free plan.** The §5 bar (zero `exceededCpu`, p95 total
login CPU ≤ ~120 ms) fails at 130k already in the preview route; raising the
constant would risk intermittent login termination and founder lockout.
Residual gap to the OWASP 600k recommendation is an **accepted risk dated
2026-12-23**, tied to the Free-plan CPU ceiling and the zero-budget rule.
Mitigations already in place: login rate limiting, per-hash salt, session
hashing, lazy rehash path ready (`needsRehash`) the moment a higher count is
safe. Revisit triggers: Workers plan/budget change, platform CPU policy
change, or a measured-safe alternative KDF. No production constant changed;
existing hashes unaffected. Cost ₹0.
