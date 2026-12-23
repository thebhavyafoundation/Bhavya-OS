import { describe, expect, it } from "vitest";
import {
  FREE_TIER_BUDGETS,
  budgetState,
  consumeBudget,
  isKillSwitchOn,
} from "./free-tier";

describe("free-tier guardrails", () => {
  it("every budget has a kill switch and Class A fallback", () => {
    for (const b of FREE_TIER_BUDGETS) {
      expect(b.killSwitch).toMatch(/^BHAVYA_/);
      expect(b.fallback.length).toBeGreaterThan(0);
    }
  });

  it("alerts at 50/80/95 and exceeded at cap", () => {
    expect(budgetState(49, 100)).toBe("ok");
    expect(budgetState(50, 100)).toBe("alert-50");
    expect(budgetState(80, 100)).toBe("alert-80");
    expect(budgetState(95, 100)).toBe("alert-95");
    expect(budgetState(100, 100)).toBe("exceeded");
    expect(budgetState(9999, null)).toBe("ok");
  });

  it("kill switch degrades instead of allowing", () => {
    const assistant = FREE_TIER_BUDGETS.find((b) => b.id === "assistant")!;
    expect(isKillSwitchOn(assistant, { BHAVYA_DISABLE_ASSISTANT: "1" })).toBe(true);
    const d = consumeBudget("assistant", { BHAVYA_DISABLE_ASSISTANT: "true" });
    expect(d.allowed).toBe(false);
    expect(d.state).toBe("disabled");
    expect(d.fallback.length).toBeGreaterThan(0);
  });

  it("budget consumption counts and resets next day", () => {
    const day1 = new Date("2026-12-23T10:00:00Z");
    const day2 = new Date("2026-12-24T10:00:00Z");
    const a = consumeBudget("social-posting", {}, day1);
    const b = consumeBudget("social-posting", {}, day1);
    const c = consumeBudget("social-posting", {}, day1);
    expect(a.allowed && b.allowed).toBe(true);
    expect(c.allowed).toBe(false); // cap 2/day/platform
    expect(c.state).toBe("exceeded");
    expect(consumeBudget("social-posting", {}, day2).allowed).toBe(true);
  });
});
