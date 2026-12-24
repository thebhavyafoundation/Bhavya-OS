import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

describe("founder imagery placement (2026-12-23, Himachal pillar scenes 2026-12-24)", () => {
  it("places each mission image on its own pillar card", () => {
    const src = read("components/home/FourPillars.tsx");
    for (const img of ["forest-himachal", "knowledge-student", "heritage-himachal", "community-himachal"]) {
      expect(src).toContain(`/brand/imagery/${img}.svg`);
      expect(existsSync(join(srcRoot, "..", "public", "brand", "imagery", `${img}.svg`))).toBe(true);
    }
  });
  it("pillar cards carry no foreign-stock scenes (founder 2026-12-24)", () => {
    const src = read("components/home/FourPillars.tsx");
    for (const img of ["children-planting", "forest-canopy", "temple.svg"]) {
      expect(src).not.toContain(img);
    }
    expect(src).toContain("Illustrative image");
  });
  it("seedling closes the homepage, robot presents Meet Bhavya", () => {
    expect(read("components/home/FinalCta.tsx")).toContain("seedling.svg");
    expect(read("components/home/transform/HomeTransform.tsx")).toContain("robot-bhavya.svg");
  });
  it("about uses mission figure hero and banyan roots panel, no broken path", () => {
    const about = read("app/about/page.tsx");
    expect(about).toContain("mission-figure.svg");
    expect(about).toContain("banyan.svg");
    expect(about).not.toContain("/images/about-hero.svg");
  });
  it("mission heroes carry their scenes", () => {
    expect(read("app/forest/page.tsx")).toContain("forest-deodar-stream.svg");
    expect(read("app/knowledge/page.tsx")).toContain("knowledge-library-reading.svg");
    expect(read("app/heritage/page.tsx")).toContain("heritage-temple-golden-hour.svg");
    expect(read("app/community/page.tsx")).toContain("community-learning-circle.svg");
  });
});
