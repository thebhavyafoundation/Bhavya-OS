import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
describe("homepage chapters removed (founder 2026-12-24)", () => {
  it("no chapter story portion on homepage, hero intact", () => {
    const src = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(src).not.toContain("<PublicStoryShell");
    expect(src).toContain("<ReferenceHero />");
    expect(src).toContain("<FourPillars />");
  });
});
