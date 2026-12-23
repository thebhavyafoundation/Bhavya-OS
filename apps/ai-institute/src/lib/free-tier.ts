/**
 * Free-tier guardrails — nothing exceeds free tiers (founder 2026-12-23).
 * Hard caps in our code sit below provider quotas (≤80%); over budget
 * degrades to a Class A fallback, never to a paid path. No card on file
 * anywhere, so provider overage is a hard stop, not a bill.
 * Registry + checklist: docs/ops/FREE_TIER_GUARDRAILS.md
 */

export interface FreeTierBudget {
  id: string;
  service: string;
  /** Provider free quota, human readable, with checked date in doc. */
  providerQuota: string;
  /** Our hard cap per day (≤80% of provider quota where numeric). */
  dailyCap: number | null;
  unit: string;
  /** Env var that disables the feature without new code. */
  killSwitch: string;
  fallback: string;
  /** Where usage can honestly be read; null = dashboard-only. */
  usageSource: string | null;
}

export const FREE_TIER_BUDGETS: FreeTierBudget[] = [
  {
    id: "assistant",
    service: "Robot assistant (rule-based)",
    providerQuota: "No model — Class A",
    dailyCap: 5000,
    unit: "questions/day",
    killSwitch: "BHAVYA_DISABLE_ASSISTANT",
    fallback: "Static public links + honest limit message",
    usageSource: "In-code daily counter",
  },
  {
    id: "cloudflare-workers",
    service: "Cloudflare Workers",
    providerQuota: "100,000 requests/day",
    dailyCap: 80000,
    unit: "requests/day",
    killSwitch: "BHAVYA_STATIC_ONLY",
    fallback: "Static pages + cache",
    usageSource: null,
  },
  {
    id: "turso",
    service: "Turso database",
    providerQuota: "500M rows read/mo, 10M written/mo, 5GB",
    dailyCap: null,
    unit: "rows/mo",
    killSwitch: "BHAVYA_READ_ONLY",
    fallback: "SQLite export backup; D1 free alternative",
    usageSource: null,
  },
  {
    id: "github-api",
    service: "GitHub API (OS view)",
    providerQuota: "5,000 requests/hour authenticated",
    dailyCap: 4000,
    unit: "requests/day (cached)",
    killSwitch: "BHAVYA_DISABLE_GITHUB_OS",
    fallback: "Honest unavailable state",
    usageSource: "Rate-limit response headers",
  },
  {
    id: "github-actions",
    service: "GitHub Actions (private repo)",
    providerQuota: "~2,000 Linux minutes/month included",
    dailyCap: null,
    unit: "minutes/mo",
    killSwitch: "BHAVYA_CI_MINIMAL",
    fallback: "Local targeted checks",
    usageSource: null,
  },
  {
    id: "workers-ai-images",
    service: "Cloudflare Workers AI (studio images)",
    providerQuota: "10,000 Neurons/day",
    dailyCap: 50,
    unit: "images/day",
    killSwitch: "BHAVYA_DISABLE_IMAGE_GEN",
    fallback: "Pexels/Pixabay stock, local assets",
    usageSource: null,
  },
  {
    id: "social-posting",
    service: "Social posting APIs (YT/IG/FB/Threads)",
    providerQuota: "YT 100 uploads/day; IG 100/24h; Threads 250/24h",
    dailyCap: 2,
    unit: "posts/day/platform",
    killSwitch: "BHAVYA_DISABLE_SOCIAL_API",
    fallback: "Native scheduling / manual posting",
    usageSource: null,
  },
];

export const ALERT_THRESHOLDS = [0.5, 0.8, 0.95] as const;

export type BudgetState = "ok" | "alert-50" | "alert-80" | "alert-95" | "exceeded" | "disabled";

export function budgetState(used: number, cap: number | null): BudgetState {
  if (cap === null || cap <= 0) return "ok";
  const ratio = used / cap;
  if (ratio >= 1) return "exceeded";
  if (ratio >= 0.95) return "alert-95";
  if (ratio >= 0.8) return "alert-80";
  if (ratio >= 0.5) return "alert-50";
  return "ok";
}

export function isKillSwitchOn(
  budget: FreeTierBudget,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const v = env[budget.killSwitch];
  return v === "1" || v === "true";
}

// In-memory daily counters: per-isolate on Workers, acceptable as a
// guardrail (provider quota is the backstop; no card = no bill).
const counters = new Map<string, { day: string; used: number }>();

function today(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface BudgetDecision {
  allowed: boolean;
  state: BudgetState;
  used: number;
  cap: number | null;
  fallback: string;
}

/** Consume one unit; over cap or kill-switched → degrade, never pay. */
export function consumeBudget(
  id: string,
  env: Record<string, string | undefined> = process.env,
  now = new Date(),
): BudgetDecision {
  const budget = FREE_TIER_BUDGETS.find((b) => b.id === id);
  if (!budget) return { allowed: true, state: "ok", used: 0, cap: null, fallback: "" };
  const day = today(now);
  const entry = counters.get(id);
  const used = entry && entry.day === day ? entry.used : 0;
  if (isKillSwitchOn(budget, env)) {
    return { allowed: false, state: "disabled", used, cap: budget.dailyCap, fallback: budget.fallback };
  }
  if (budget.dailyCap !== null && used >= budget.dailyCap) {
    return { allowed: false, state: "exceeded", used, cap: budget.dailyCap, fallback: budget.fallback };
  }
  counters.set(id, { day, used: used + 1 });
  return {
    allowed: true,
    state: budgetState(used + 1, budget.dailyCap),
    used: used + 1,
    cap: budget.dailyCap,
    fallback: budget.fallback,
  };
}

export function budgetUsage(id: string, now = new Date()): number {
  const entry = counters.get(id);
  return entry && entry.day === today(now) ? entry.used : 0;
}
