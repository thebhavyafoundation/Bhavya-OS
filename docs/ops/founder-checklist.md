# Founder Checklist — founder-only items
Updated: 2026-12-21 · Master Execution Order: full autonomy, self-gating.
Cancelled by founder 2026-12-21: GitHub environments, required reviewers,
branch-protection confirmation, GATE SET. Do not wait for them.
Everything else proceeds autonomously; only these need the Founder.
Never send passwords, tokens or secrets in chat/WhatsApp.

1. **Rotate the historical admin fallback account** — log in to Bhavya OS
   as admin, change the admin password to a new strong one only you know,
   and invalidate existing admin sessions (Turso). Treat the old committed
   fallback as compromised. Reply "done".
2. **Cloudflare secret for GitHub Intelligence** — create a fine-grained
   GitHub token (read-only, only Bhavya-OS), then Cloudflare → Workers →
   bhavya-foundation → Settings → Variables and Secrets → add secret
   `GITHUB_READONLY_TOKEN`. Never send the token to Jarvis. Reply "done".
   Until then /os/github shows its honest unavailable state.
3. **Workflows write permission (only if still 403)** — GitHub Settings →
   Applications / GitHub Apps → Muse → Repository permissions →
   Workflows: Read and write → Save. Lets Jarvis fix deploy workflow files
   (deploy build-retry, #35 annotation, #89 enforcement). Reply "done".
4. **Manifesto approval** — Week 1 Knowledge content stays unposted until
   you approve the manifesto wording.
5. **Root LICENSE choice** — licence for Bhavya's own code (vendored MIT
   notice stays beside the vendored skill; not the root licence).
6. **Claims wording / trustee consent / contact domain** — approve
   replacement wording for registered-trust/80G/donation/WCAG claims,
   confirm named trustees consented, confirm correct contact domain.
   No live claims change until approved.
7. **Founder login test** — open /os, sign in if you have an account,
   report only landing URL + role shown + error text. Never share
   password/OTP.
