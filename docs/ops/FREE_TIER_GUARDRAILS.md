# Free-Tier Guardrails — nothing exceeds free tiers
Owner: Founder/Jarvis · Date: 2026-12-23 · Status: founder directive 19:19
Rule: the system must be kept so nothing exceeds free tiers. ₹0 spend,
no card on file anywhere, no paid upgrade without founder approval +
free alternative. Quotas below checked 2026-12-18/23; re-verify quarterly
(free tiers change). Where a number is unverified it says so.

## Principles
1. **No card, no overage.** A service that can bill requires a card;
   with no card on file, overage becomes a hard stop, not a bill.
   Never add a card to "unlock" a free tier without founder approval.
2. **Hard cap in our code below their cap.** Daily budgets at ≤80% of
   provider quota; degrade gracefully (cache/static/rule-based) instead
   of erroring or paying.
3. **Alerts at 50/80/95%** of each quota where a usage source exists;
   where none exists, the OS checklist says "usage unavailable" honestly
   and the founder checks the provider dashboard monthly.
4. **Kill switches.** Every metered feature has an env/config switch
   (`BHAVYA_DISABLE_*`) that turns it off without a deploy of new code
   paths; flipping it is founder/Jarvis ops, never a purchase.
5. **Class A fallback.** Every Class B (free-tier) dependency has a
   zero-cost local/static fallback documented below.
6. **Billing alerts founder-only.** If any account ever gets billing,
   alerts go to founder; Jarvis never creates/rotates billing or secrets.

## Inventory
| Dependency | Class | Free quota [checked] | Usage source | Hard cap (ours) | Degrade / fallback |
|---|---|---|---|---|---|
| Cloudflare Workers (production) | B | 100k req/day, 10ms CPU/req, 128MB [2026-12-18] | CF dashboard (founder); no API token in app | Static-first pages, cache headers, assistant daily budget | Static fallback; Error 1027 = stop, never upgrade silently |
| Cloudflare Workers AI (images, studio) | B | 10k Neurons/day FLUX schnell [2026-12-23] | CF dashboard | Studio batch ≤50 images/day, cache by prompt hash | Pexels/Pixabay stock, local assets |
| Turso DB | B | 5GB, 500M rows read/mo, 10M written/mo [2026-12-18] | Turso dashboard (founder) | Indexed queries, no N+1, pagination caps, audit-log pruning | SQLite export backup; D1 free as alternative |
| GitHub Actions (private repo) | B | ~2,000 Linux min/mo included [2026-12-18] | Repo Settings→Billing (founder) | Path filters, batched PRs, cancel superseded runs | Local targeted checks |
| GitHub API (OS view) | B | 5,000 req/hr authenticated | Rate-limit headers in response | ETag cache ≥5min, one token, read-only | Honest "unavailable" state in OS |
| Assistant (robot) | A | Rule-based, no model | In-code counters | Per-user strict rate limit + global daily budget + kill switch | Public KB static answers |
| AI providers (future generative) | B/C | Provider-specific; none in production v1 | Provider dashboard | Daily token budget ≤80% quota, cache answers, small model first | Rule-based assistant (current) |
| TTS Google/Azure (studio, optional) | B | 4M/1M chars Google, 0.5M Azure/mo [2026-12-23] | Provider console; billing acct required = founder decision | Quota cap set in console before first use; hero lessons only | Kokoro-82M local (Class A, default) |
| Image stock Pexels/Pixabay/Unsplash | A/B | Licence-based, API rate limits vary | Licence log per asset | Download once, self-host compressed WebP | Generated/local assets |
| Social APIs YT/IG/FB/Threads | B | YT 100 uploads/day; IG 100/24h; Threads 250/24h [2026-12-23] | Platform dashboards | Native scheduling first; ≤2 posts/day/platform | Manual posting ₹0 |
| X / WhatsApp / Reddit APIs | D | Paid/closed [2026-12-23] | — | Never call | Manual/native only |
| Email (Gmail/Muse Mail) | B | Provider sending limits [UNVERIFIED exact] | Provider console | No bulk mail; transactional only, batch digests | In-app/WhatsApp digest |
| Storage (static assets in repo/CF) | A/B | Repo + CF static free/unlimited assets [2026-12-18] | Repo size | WebP ≤200KB/image, no video in repo | External free stock links avoided; compress |
| Vercel (legacy) | B, dormant | Hobby, build step ignored | — | No deploys | Cloudflare only |
| Supabase (referenced, not canonical) | B, avoid | 500MB, pauses after 1wk idle [2026-12-18] | — | Never canonical auth/DB | Turso/custom session |

## Code guardrails (canonical app)
- `src/lib/free-tier.ts`: registry of budgets, `checkBudget()` daily
  counters, alert thresholds 50/80/95, kill-switch env names,
  `degradeDecision()` — over budget returns fallback mode, never throws
  into a paid path.
- Assistant: per-user strict rate limit (existing) + global daily
  budget + `BHAVYA_DISABLE_ASSISTANT` kill switch; over budget →
  honest Hinglish "aaj ke liye limit" + static links.
- OS `/os/free-tier`: checklist table from registry; live usage shown
  only where a real source exists, otherwise "usage unavailable —
  check provider dashboard" (no invented numbers).

## Founder monthly checklist (5 min, phone)
Cloudflare dashboard requests vs 100k/day · Turso rows/storage ·
GitHub Actions minutes · any billing email = stop and tell Jarvis.
No card added anywhere without your explicit approval.

## When a quota is hit
1. Feature degrades to fallback automatically. 2. Alert in morning
digest. 3. Fix by caching/batching/deleting work — never by paying.
4. Paid upgrade only with founder approval + documented free alternative.
