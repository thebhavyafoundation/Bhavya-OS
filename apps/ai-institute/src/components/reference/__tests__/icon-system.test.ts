import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

/**
 * Founder icon sheet audit (2026-12-24): every defined icon must render
 * on a real surface, not only exist in ICON_MAP. Notifications is the
 * one honest exception — no notification system exists, so no fake bell.
 */
describe("founder icon system actually renders", () => {
  const surfaces = [
    "components/reference/ReferenceSections.tsx",
    "components/reference/BhavyaDecor.tsx",
    "components/SiteHeader.tsx",
    "components/AppLayout.tsx",
    "app/courses/[id]/lessons/[lessonId]/lesson-nav.tsx",
    "app/governance/page.tsx",
  ]
    .map(read)
    .join("\n");

  it("every sheet icon is used outside its definition (except notifications)", () => {
    const icons = [
      "forest", "knowledge", "heritage", "community", "research",
      "education", "innovation", "stewardship", "integrity", "service",
      "library", "aiLab", "volunteers", "water", "energy", "agriculture",
      "mountains", "temple", "youth", "excellence", "home", "learn",
      "missions", "profile", "search", "menu",
    ];
    for (const name of icons) {
      expect(surfaces, `icon ${name} never renders`).toContain(`"${name}"`);
    }
    expect(read("components/reference/BhavyaIcons.tsx")).toContain(
      "no notification system exists yet; no fake bell",
    );
  });

  it("dividers, patterns, spots and loading mark exist and are placed", () => {
    const decor = read("components/reference/BhavyaDecor.tsx");
    for (const piece of [
      "SectionDivider", "PatternBand", "SpotMedallions", "BhavyaLoadingMark",
      '"ridge"', '"sunrise"', '"tree"', "leaf", "contour", "trees", "mountains",
    ]) {
      expect(decor).toContain(piece);
    }
    expect(surfaces).toContain("<SectionDivider");
    expect(surfaces).toContain("<PatternBand");
    expect(surfaces).toContain("<SpotMedallions");
    expect(read("app/courses/loading.tsx")).toContain("BhavyaLoadingMark");
    expect(read("app/app/loading.tsx")).toContain("BhavyaLoadingMark");
  });

  it("no sheet statistics enter through the icon system", () => {
    const all = surfaces + read("components/reference/BhavyaIcons.tsx");
    expect(all).not.toMatch(/230\+|1\.2M|500\+/);
  });
});
