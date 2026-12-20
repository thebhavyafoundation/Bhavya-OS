# Founder Checklist — structurally founder-only items
Date: 2026-12-18 · Everything else proceeds autonomously; these cannot.

1. **GitHub write grant [BLOCKED — tested again this evening, still 403]**
   Open https://github.com/apps/meta-muse-ai/installations/new → select thebhavyafoundation → ensure Bhavya-OS is selected → approve write permissions (Contents, Issues, Pull requests) / any permission-change request. Reply "done". Without this: no branches, PRs, merges, closes, comments.
2. **Branch protection confirmation** — GitHub repo Settings → Branches: is `master` protected, requiring CI checks before merge? Reply yes/no + which checks. Directive 2: prep-only merges until confirmed.
3. **Production environment reviewers** — Settings → Environments → production: are required reviewers set? Who? Reply yes/no.
4. **Vercel disconnect** — Vercel dashboard: disconnect Bhavya-OS project/Git integration (its App status fails every PR; deleting vercel.json alone won't disconnect it). Also check GitHub Pages settings source.
5. **Founder login test** — open https://bhavya-foundation.thebhavyafoundation.workers.dev/os , sign in if you have an account, report only landing URL + role shown + error text. Never share password/OTP. If no account, reply "no founder account". Settles bootstrap-endpoint exploitability.
6. **Claims wording approval** — approve/edit replacement wording in BHAVYA_CLAIMS_AUDIT.md (registered trust/80G/donate/FAQ/WCAG). No live change until approved.
7. **Trustee-name consent** — confirm each named trustee consented to be named with that role, or names come down in claims PR.
8. **Contact domain** — confirm correct domain/email (bhavyafoundation.org vs bhavya.foundation vs workers.dev) and ownership; code assumes bhavyafoundation.org with no verified binding.
9. **Mission canon decision** — 3 pillars or 4 missions; Community status; Research/Education/Agriculture/Climate in/out (inventory open question 1).
