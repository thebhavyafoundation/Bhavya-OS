import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(
  join(__dirname, "..", "HomeTransform.tsx"),
  "utf8",
);
const css = readFileSync(
  join(__dirname, "..", "HomeTransform.module.css"),
  "utf8",
);

describe("home UI-library transformation", () => {
  it("states honest status and cites counts", () => {
    expect(src).toContain("Not yet registered");
    expect(src).toContain("planned, not built");
    expect(src).toContain("Bhavya OS catalogue");
  });

  it("credits free/MIT pattern sources, no paid code", () => {
    expect(src).toContain("beUI");
    expect(src).toContain("EvilCharts");
    expect(src).toContain("No paid code copied");
  });

  it("uses adaptive scene tokens and reduced motion", () => {
    expect(css).toContain("--scene-accent");
    expect(css).toContain("prefers-reduced-motion");
  });

  it("homepage hero follows reference lock Image 1 (supersedes centre-logo hero)", () => {
    const ref = readFileSync(
      join(__dirname, "..", "..", "..", "reference", "ReferenceSections.tsx"),
      "utf8",
    );
    expect(ref).toContain("/photography/founder/hero-sunrise-himalaya.svg");
    expect(ref).toContain("Building for");
    expect(ref).toContain("Generations.");
    expect(ref).not.toContain("logo-ivory");
  });

  it("keeps touch targets at least 44px", () => {
    expect(css).toContain("min-height: 44px");
  });
});
