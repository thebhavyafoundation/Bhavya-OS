import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

/**
 * #122 inspection: About heading washed out over a light overlay, and
 * Forest/Heritage first screens were image-only because hero copy sat
 * inside scroll-reveal wrappers that start at opacity 0. Hero headings
 * must be readable in the first screen without any animation running.
 */
describe("hero first screen (2026-12-23)", () => {
  it("about hero uses a dark scrim under inverse text", () => {
    const about = read("app/about/page.tsx");
    expect(about).toContain('overlayColor="var(--color-forest-950)"');
    expect(about).toContain("overlayOpacity={0.72}");
  });

  it("mission heroes use the first-screen layout, copy not reveal-wrapped", () => {
    for (const page of ["forest", "heritage", "community", "knowledge"]) {
      const src = read(`app/${page}/page.tsx`);
      expect(src).toContain("<MissionHero");
      expect(src).not.toContain("Our Impact sidebar");
    }
    const ref = read("components/reference/ReferenceSections.tsx");
    expect(ref).toContain('className={`mission-hero');
    expect(ref).not.toContain("<Reveal");
    expect(ref).not.toContain("<TextReveal");
    expect(ref).toContain("var(--color-gold-200)");
  });

  it("phone mission hero aligns to top under the header", () => {
    const css = read("app/globals.css");
    expect(css).toContain(".mission-hero {");
    expect(css).toMatch(
      /@media \(max-width: 640px\) \{[\s\S]*?\.mission-hero \{\s*align-items: flex-start;/,
    );
  });

  it("photo hero scrim is dark enough for AA over light skies", () => {
    const bg = read("components/HeroBackground.tsx");
    expect(bg).toContain("var(--color-forest-950)");
    expect(bg).toContain("overlayOpacity * 100 + 38");
  });

  it("reveal failsafe matches opacity exactly 0, never 0.x scrims", () => {
    const css = read("app/globals.css");
    expect(css).not.toContain('[style*="opacity:0"]');
    expect(css).not.toContain('[style*="opacity: 0"]');
    expect(css).toContain('[style*="opacity:0;"]');
    expect(css).toContain('[style$="opacity:0"]');
  });

  it("skip link is visibility-hidden until keyboard focus", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/\.skip-link \{[^}]*visibility: hidden;/);
    expect(css).toMatch(/\.skip-link:focus-visible \{[^}]*visibility: visible;/);
  });
});
