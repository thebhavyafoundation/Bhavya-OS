import { requirePolicy } from "@/lib/require-role";
import { FREE_TIER_BUDGETS, budgetUsage } from "@/lib/free-tier";

export const metadata = {
  title: "Free-Tier Guardrails | Bhavya Foundation",
  description: "Every free-tier dependency, our hard cap, kill switch and fallback",
};

export const dynamic = "force-dynamic";

/**
 * Free-tier checklist (founder 2026-12-23: nothing exceeds free tiers).
 * Live usage only where a real source exists; otherwise honest
 * "usage unavailable" — never invented numbers.
 */
export default async function FreeTierPage() {
  await requirePolicy("/os/free-tier");
  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-semibold text-text-primary">
        Free-Tier Guardrails
      </h1>
      <p className="text-sm text-text-muted mt-1">
        ₹0 spend. No card on file anywhere, so overage is a hard stop, not
        a bill. Our caps sit below provider quotas; over budget degrades
        to the fallback, never to a paid path. Full policy:
        docs/ops/FREE_TIER_GUARDRAILS.md
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border-primary">
        <table className="w-full text-left text-xs">
          <thead className="bg-bg-secondary text-text-muted">
            <tr>
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">Provider free quota</th>
              <th className="px-3 py-2">Our hard cap</th>
              <th className="px-3 py-2">Usage today</th>
              <th className="px-3 py-2">Kill switch</th>
              <th className="px-3 py-2">Fallback</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-primary">
            {FREE_TIER_BUDGETS.map((b) => (
              <tr key={b.id} className="text-text-primary">
                <td className="px-3 py-2 font-medium">{b.service}</td>
                <td className="px-3 py-2">{b.providerQuota}</td>
                <td className="px-3 py-2">
                  {b.dailyCap === null ? "—" : `${b.dailyCap} ${b.unit}`}
                </td>
                <td className="px-3 py-2">
                  {b.usageSource
                    ? `${budgetUsage(b.id)} (${b.usageSource})`
                    : "Usage unavailable — check provider dashboard"}
                </td>
                <td className="px-3 py-2 font-mono">{b.killSwitch}</td>
                <td className="px-3 py-2">{b.fallback}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-muted mt-3">
        Alerts at 50/80/95% where usage is readable. Founder monthly
        check: Cloudflare requests, Turso rows/storage, GitHub Actions
        minutes. Any billing email = stop and tell Jarvis.
      </p>
    </div>
  );
}
