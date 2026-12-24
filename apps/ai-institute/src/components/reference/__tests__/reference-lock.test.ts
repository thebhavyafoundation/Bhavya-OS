import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcRoot = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

/**
 * Reference design lock (founder 2026-12-23 17:00 IST): Image 1 exactly.
 * These tests pin the layout language so the hero cannot drift back to
 * centre-logo / generic sections, and truth overrides cannot regress.
 */
describe("reference design lock (Image 1)", () => {
  const ref = read("components/reference/ReferenceSections.tsx");

  it("homepage hero is left-aligned Building for Generations with 3D official logo (founder 2026-12-24)", () => {
    expect(ref).toContain("Building for");
    expect(ref).toContain("<em>Generations.</em>");
    expect(ref).toContain("Explore Bhavya");
    expect(ref).toContain("Enter Knowledge");
    expect(ref).toContain("/brand/logo-hero.svg");
    expect(ref).not.toContain("logo-ivory");
    expect(ref).not.toContain("Knowledge, for every valley");
    expect(read("app/page.tsx")).toContain("<ReferenceHero />");
  });

  it("pillar bar carries the four missions with Image 1 lines", () => {
    for (const line of [
      "Restoring ecosystems for a living future",
      "Advancing education and research",
      "Preserving traditions and culture",
      "Empowering people and partnerships",
    ]) {
      expect(ref).toContain(line);
    }
  });

  it("mission heroes use OUR PILLAR + Image 1 headlines, no invented stats", () => {
    expect(ref).toContain("OUR PILLAR");
    const pages: Record<string, string> = {
      forest: "Restoring ecosystems. Securing the future.",
      knowledge: "Learning for all. Innovation for impact.",
      heritage: "Honoring our past. Inspiring our future.",
      community: "People at the heart. Change through togetherness.",
    };
    for (const [page, headline] of Object.entries(pages)) {
      const src = read(`app/${page}/page.tsx`);
      expect(src).toContain("<MissionHero");
      expect(src).toContain(headline);
      expect(src).not.toMatch(/230\+|1\.2M|58\+|hectares restored/i);
    }
  });

  it("focus strips match Image 1 (torn-paper ivory band)", () => {
    for (const label of [
      "Reforestation",
      "Water Security",
      "Wildlife Protection",
      "Academy",
      "AI Institute",
      "Monuments",
      "Living Traditions",
      "Volunteers",
      "Youth Programs",
    ]) {
      expect(ref).toContain(label);
    }
    expect(ref).toContain("tornEdge");
  });

  it("header is flat Image 1 nav with My Bhavya + Support Us", () => {
    const header = read("components/SiteHeader.tsx");
    for (const label of ["Mission", "Forest", "Knowledge", "Heritage", "Community", "My Bhavya", "Support Us"]) {
      expect(header).toContain(label);
    }
    expect(header).toContain('href="/donate"');
  });

  it("images persist: no reveal wrapper, reduced-motion static", () => {
    expect(ref).not.toContain("<Reveal");
    expect(ref).not.toContain("TextReveal");
    expect(ref).toContain("prefers-reduced-motion");
    const css = read("components/reference/ReferenceSections.module.css");
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[^}]*\.heroBg/);
    expect(css).toContain("grid-template-columns: repeat(2, 1fr)");
  });

  it("premium motion layer serves reference, static fallback", () => {
    const css = read("components/reference/ReferenceSections.module.css");
    for (const cls of ["sunGlow", "mistDrift", "ridgeFar", "ridgeNear", "pillarRise", "missionZoom"]) {
      expect(css).toContain(cls);
    }
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[\s\S]*animation: none/);
    expect(ref).toContain("styles.mist");
    expect(ref).toContain("styles.sunGlow");
  });

  it("truth: not-yet-registered stated in hero", () => {
    expect(ref).toContain("Not yet registered — stated plainly.");
  });
});

describe("exact hero scene (founder 2026-12-23 19:29, homepage only)", () => {
  const ref = read("components/reference/ReferenceSections.tsx");
  const css = read("components/reference/ReferenceSections.module.css");
  it("uses exact scene asset, animated layers, truth line separate", () => {
    expect(ref).toContain("hero-sunrise-himalaya.svg");
    for (const cls of ["sunRays", "mistFar", "birds", "leaves", "heroTruth"]) {
      expect(ref).toContain(cls);
      expect(css).toContain(`.${cls}`);
    }
    expect(ref).toContain("Not yet registered — stated plainly.");
  });
  it("pillar bar overlaps lower centre, reduced-motion static", () => {
    expect(css).toContain("width: min(64rem, 66%)");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("raysTurn");
    expect(css).toContain("birdFly");
    expect(css).toContain("leafFall");
  });
});

describe("sunset peak + 3D logo hero (founder 2026-12-24 09:58)", () => {
  const ref = read("components/reference/ReferenceSections.tsx");
  const css = read("components/reference/ReferenceSections.module.css");
  it("exact official logo composited 3D, exact colours, never redrawn/ivory", () => {
    expect(ref).toContain("logo3d");
    expect((ref.match(/logo-hero\.svg/g) || []).length).toBe(1);
    expect(ref).not.toContain("logoDepth");
    expect(ref).not.toContain("20 DECEMBER");
    expect(css).toContain(".logoFace");
    expect(css).toContain("logoFloat");
  });
});
