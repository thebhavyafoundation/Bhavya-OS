import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// AppLayout reads the current path for active-link highlighting and to
// close the mobile drawer on route change; the app router is not mounted
// under renderToStaticMarkup.
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/profile",
}));

import { AppLayout } from "@/components/AppLayout";

/**
 * Regression: founder feedback 2026-12-23 (WhatsApp screen recording) —
 * opening /app/profile on his phone to change his admin password, the
 * learner-app sidebar (Home/Community/Knowledge/Credentials/
 * Contributions/Profile/Sign Out) stayed permanently open covering ~60%
 * of the screen, with page content squeezed beside it and ghosted text
 * overlapping as he tapped options.
 *
 * Root cause: AppLayout rendered a fixed 240px sidebar at every viewport
 * width and offset the content by a permanent marginLeft: 240, with no
 * mobile drawer at all. #111 fixed the same bug class in the /os shell;
 * this pins the /app shell and the root SiteHeader so it cannot recur a
 * third time.
 *
 * The suite runs in a node environment with no DOM renderer, so — like
 * os-layout.test.ts — behaviour is pinned by rendered markup for the
 * closed-by-default state plus source assertions for the three close
 * paths, and verified live at mobile viewport after deploy.
 */
describe("mobile /app drawer", () => {
  it("renders closed by default with full-width content on /app/profile", () => {
    const markup = renderToStaticMarkup(
      createElement(AppLayout, null, createElement("p", null, "profile-content")),
    );

    // Destination content is present and not offset by a permanent
    // 240px margin (the old marginLeft squeezed it beside the sidebar).
    expect(markup).toContain("profile-content");
    expect(markup).not.toContain("margin-left:240px");
    // The 240px offset exists only at desktop width.
    expect(markup).toContain("lg:ml-[240px]");
    // Mobile drawer starts hidden and off-canvas, not covering the page.
    expect(markup).toContain('id="app-mobile-nav"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain("translateX(-100%)");
    expect(markup).toContain("visibility:hidden");
    // A labelled toggle is the way to open it on a phone.
    expect(markup).toContain('aria-label="Toggle app navigation"');
    expect(markup).toContain('aria-expanded="false"');
    // Desktop rail is large-screen only.
    expect(markup).toContain("hidden lg:flex");
  });

  it("closes on link tap, route change and backdrop tap", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const layout = readFileSync(
      join(process.cwd(), "src/components/AppLayout.tsx"),
      "utf8",
    );
    // Brand link and every nav item close the drawer on tap.
    expect(layout.match(/onClick=\{closeMobile\}/g)?.length).toBe(2);
    // Route change closes it even if navigation came from elsewhere.
    expect(layout).toContain("useEffect(() => {");
    expect(layout).toContain("setMobileOpen(false);");
    expect(layout).toContain("}, [pathname]);");
    // Backdrop tap closes it.
    expect(layout).toContain("onClick={() => setMobileOpen(false)}");
    // No permanent content offset or always-open fixed sidebar remains.
    expect(layout).not.toContain("marginLeft: 240");
    expect(layout).toContain('visibility: mobileOpen ? "visible" : "hidden"');
    // Content cannot force horizontal scroll on a phone.
    expect(layout).toContain('overflowX: "clip"');
    expect(layout).toContain("minWidth: 0");
  });

  it("root SiteHeader mobile menu also closes on route change", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const header = readFileSync(
      join(process.cwd(), "src/components/SiteHeader.tsx"),
      "utf8",
    );
    expect(header).toContain("usePathname");
    expect(header).toContain("setMobileMenuOpen(false);");
    expect(header).toContain("}, [pathname]);");
  });

  it("skip link reveals only for keyboard focus, not touch tap", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".skip-link:focus:not(:focus-visible)");
  });
});
