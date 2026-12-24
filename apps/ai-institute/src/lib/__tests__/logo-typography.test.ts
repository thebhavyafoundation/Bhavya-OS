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
  it("founder sunrise hero + mission images placed, night image excluded", () => {
    const ref = read("src/components/reference/ReferenceSections.tsx");
    expect(ref).toContain("/photography/founder/hero-sunrise-himalaya.svg");
    expect(read("src/app/forest/page.tsx")).toContain("forest-deodar-stream.svg");
    expect(read("src/app/heritage/page.tsx")).toContain("heritage-temple-golden-hour.svg");
    expect(read("src/app/knowledge/page.tsx")).toContain("knowledge-library-reading.svg");
    expect(read("src/app/community/page.tsx")).toContain("community-learning-circle.svg");
    for (const f of ["hero-sunrise-himalaya.svg","forest-deodar-stream.svg","heritage-temple-golden-hour.svg","knowledge-library-reading.svg","community-learning-circle.svg"]) {
      expect(existsSync(join(process.cwd(), "public/photography/founder", f))).toBe(true);
    }
  });
});
