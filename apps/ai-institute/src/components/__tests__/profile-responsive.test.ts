import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Regression: founder feedback 2026-12-23 — /app/profile on his phone
 * was "reckless". The page used a fixed `1fr 2fr` inline grid with no
 * mobile collapse (identity column ~97px, 120px avatar overflowing,
 * cards squeezed to ~198px), styled itself with CSS variables that do
 * not exist in the design system (--bg, --text, --forest, --border,
 * --bg-raised, --text-secondary — cards/avatar/chip rendered
 * transparent), and its 48px top padding did not clear the fixed 72px
 * site header or the floating mobile drawer toggle.
 *
 * Node test environment, no DOM renderer: pin the responsive structure
 * and token usage at source level, like app-layout.test.ts, and verify
 * visually on a phone after deploy.
 */
const page = readFileSync(
  join(process.cwd(), "src/app/app/profile/page.tsx"),
  "utf8",
);
const form = readFileSync(
  join(process.cwd(), "src/app/app/profile/components/ChangePasswordForm.tsx"),
  "utf8",
);

describe("profile page phone layout", () => {
  it("is single-column on phones and two columns only from md up", () => {
    expect(page).toContain("grid grid-cols-1");
    expect(page).toContain("md:grid-cols-[1fr_2fr]");
    // The old non-collapsing inline grid must not come back.
    expect(page).not.toContain('gridTemplateColumns: "1fr 2fr"');
  });

  it("uses only design-system tokens that exist (--color-*)", () => {
    for (const dead of [
      "var(--bg)",
      "var(--bg-raised)",
      "var(--text)",
      "var(--text-secondary)",
      "var(--forest)",
      "var(--border)",
    ]) {
      expect(page).not.toContain(dead);
    }
    expect(page).toContain("var(--color-bg-primary)");
    expect(page).toContain("var(--color-bg-elevated)");
    expect(page).toContain("var(--color-brand-forest)");
  });

  it("shell clears the fixed site header and the mobile drawer toggle", () => {
    const layout = readFileSync(
      join(process.cwd(), "src/components/AppLayout.tsx"),
      "utf8",
    );
    expect(layout).toContain("pt-[92px]");
    expect(page).not.toContain("px-6 py-12");
  });

  it("keeps touch targets at least 44px and wraps long identity text", () => {
    expect(page).toContain("min-h-[44px]");
    expect(page).toContain("break-all"); // email
    expect(page).toContain("break-words"); // name
    expect(page).not.toContain("width: 120"); // oversized fixed avatar
  });

  it("change-password form is usable on a phone", () => {
    // 16px inputs stop iOS Safari zooming on focus; 48px targets.
    expect(form).toContain("text-base");
    expect(form).toContain("min-h-[48px]");
    expect(form).toContain("w-full");
    // Errors and success are announced, not silent 12px text.
    expect(form).toContain('role="alert"');
    expect(form).toContain('role="status"');
  });
});

describe("every shell drawer can always be dismissed", () => {
  // Founder feedback 2026-12-23: "sometime one drawer is disappearing
  // or another one is not". All three live shells (public SiteHeader,
  // /app AppLayout, /os OsSidebar) must close on tap, route change,
  // backdrop and Escape, with body scroll locked only while open.
  const shells: Array<[string, string]> = [
    ["SiteHeader", "src/components/SiteHeader.tsx"],
    ["AppLayout", "src/components/AppLayout.tsx"],
    ["OsSidebar", "src/components/OsSidebar.tsx"],
  ];
  for (const [name, path] of shells) {
    it(`${name} closes on Escape and locks/releases body scroll`, () => {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      expect(source).toContain('event.key === "Escape"');
      expect(source).toContain('document.body.style.overflow = "hidden"');
      expect(source).toContain(
        "document.body.style.overflow = previousOverflow",
      );
      expect(source).toContain("}, [pathname]);");
    });
  }
});

describe("live smoke test 2026-12-23 shell regressions", () => {
  const read = (path: string) =>
    readFileSync(join(process.cwd(), path), "utf8");

  it("OS desktop rail cannot defeat its own hidden class", () => {
    // Root cause of the stuck-open OS drawer: inline display:flex on the
    // desktop aside overrode Tailwind `hidden`, so the 256px rail was
    // permanently open on phones beside the (closed) mobile drawer.
    const os = read("src/components/OsSidebar.tsx");
    const desktop = os.slice(os.indexOf("Desktop sidebar"));
    expect(desktop).toContain('className="hidden lg:flex"');
    expect(desktop).not.toContain('display: "flex",\n          flexDirection');
    // Active item text must not be dark-on-dark via .dark text-inverse.
    expect(os).not.toContain("var(--color-text-inverse)");
    expect(os).toContain("var(--color-brand-ivory)");
  });

  it("skip link is hidden until keyboard focus", () => {
    const css = read("src/app/globals.css");
    expect(css).toContain("transform: translateY(-200%)");
    expect(css).toContain(".skip-link:focus-visible");
  });

  it("legacy short tokens used by /app pages are defined", () => {
    const css = read("src/app/globals.css");
    for (const alias of ["--bg:", "--bg-raised:", "--text:", "--forest:", "--border:"]) {
      expect(css).toContain(alias);
    }
  });

  it("reveal content cannot stay invisible above the fold", () => {
    const reveal = read("src/components/motion/Reveal.tsx");
    expect(reveal).toContain("failsafeVisible");
    expect(reveal).not.toContain('margin: "-80px"');
    const css = read("src/app/globals.css");
    expect(css).toContain("@keyframes reveal-failsafe");
  });
});

describe("drawer resize cannot stick", () => {
  it("mobile drawers close at desktop width and backdrops hide", () => {
    for (const path of [
      "src/components/AppLayout.tsx",
      "src/components/OsSidebar.tsx",
    ]) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      expect(source).toContain('matchMedia("(min-width: 1024px)")');
      expect(source).toContain('className="lg:hidden"');
    }
    const app = readFileSync(
      join(process.cwd(), "src/components/AppLayout.tsx"),
      "utf8",
    );
    // Inline display:flex would defeat lg:hidden (the /os root cause).
    expect(app).toContain('className="flex lg:hidden"');
  });
});
