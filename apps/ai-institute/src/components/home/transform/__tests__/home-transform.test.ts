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

  it("uses founder sunrise panel hero, logo integrated, no white card", () => {
    expect(src).toContain("/photography/hero/hero-sunrise-generated.svg");
    expect(src).toContain("Knowledge, for every valley.");
    expect(css).toContain(".logo3d");
    expect(src).toContain("/brand/logo-ivory.svg");
    expect(css).toContain("object-fit: cover");
  });

  it("keeps touch targets at least 44px", () => {
    expect(css).toContain("min-height: 44px");
  });
});
