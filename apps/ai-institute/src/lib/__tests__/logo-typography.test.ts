import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
describe("hero logo typography (founder feedback 2026-12-24)", () => {
  it("hero uses one crisp official lockup, no offset ghost layers", () => {
    const src = read("src/components/home/transform/HomeTransform.tsx");
    expect(src).toContain("/brand/logo-hero.svg");
    expect(src).not.toContain("logo-ivory");
    expect(src).not.toContain("logoLayerBack");
    expect(src).not.toContain("logoLayerMid");
    expect(existsSync(join(process.cwd(), "public/brand/logo-hero.svg"))).toBe(true);
  });
  it("mission heroes use the same single lockup", () => {
    const src = read("src/components/reference/ReferenceSections.tsx");
    expect(src).toContain("/brand/logo-hero.svg");
    expect(src).not.toContain("logoDepth");
  });
});
