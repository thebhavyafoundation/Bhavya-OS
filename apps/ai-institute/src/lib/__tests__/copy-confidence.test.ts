import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

/**
 * Founder directive 2026-12-24: transparent, never over-explained.
 * The public site reads as a complete product. Formal status appears
 * once in the footer and clearly on the support surface; it is not
 * repeated in the hero or navigation, and no registered/80G claim
 * is made anywhere.
 */
describe("confident public copy (founder 2026-12-24)", () => {
  it("hero and header carry no status over-explanation", () => {
    for (const file of [
      "components/reference/ReferenceSections.tsx",
      "components/home/transform/HomeTransform.tsx",
      "components/SiteHeader.tsx",
    ]) {
      const src = read(file);
      expect(src).not.toContain("Not yet registered");
      expect(src).not.toContain("stated plainly");
    }
  });

  it("one transparent status statement lives in the footer", () => {
    const footer = read("components/SiteFooter.tsx");
    expect(footer).toContain("formal registration is pending");
  });

  it("support page makes no registered or tax claim", () => {
    const donate = read("app/donate/page.tsx");
    expect(donate).not.toContain("registered charitable trust");
    expect(donate).not.toContain("tax-deductible");
    expect(donate).toContain("not accepting donations");
    expect(donate).toContain("no tax benefit is available");
  });
});
