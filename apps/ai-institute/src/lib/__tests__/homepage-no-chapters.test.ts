import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
describe("homepage chapters removed (founder 2026-12-24)", () => {
  it("no chapter story portion or chapter labels on homepage, hero intact", () => {
    const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(page).not.toContain("<PublicStoryShell");
    expect(page).toContain("<ReferenceHero />");
    expect(page).toContain("<FourPillars />");
    const transform = readFileSync(
      join(process.cwd(), "src/components/home/transform/HomeTransform.tsx"),
      "utf8",
    );
    expect(transform).not.toContain("Chapter I");
    expect(transform).not.toContain("Chapter II");
    expect(transform).not.toContain("Chapter III");
    expect(transform).not.toContain("Chapter IV");
  });
});
