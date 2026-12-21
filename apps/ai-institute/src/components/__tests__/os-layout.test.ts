import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// OsSidebar reads the current path for active-link highlighting; the app
// router is not mounted under renderToStaticMarkup.
vi.mock("next/navigation", () => ({
  usePathname: () => "/os",
}));

import OsLayout from "@/app/os/layout";
import { OsSidebar } from "@/components/OsSidebar";

/**
 * Regression: a signed-in admin saw "You don't have access to Bhavya OS."
 * on /os.
 *
 * OsSidebar reads the AuthProvider from components/AuthProvider, but the
 * root AppProviders tree supplies a *different* auth context (its own
 * AuthContext backed by localStorage). Unless the /os layout mounts the
 * provider itself, useAuth() degrades to its safe default — user: null,
 * isLoading: false — so the sidebar renders the denial message for every
 * visitor, including authenticated admins, and never fetches
 * /api/auth/me at all.
 *
 * The layout must therefore provide that context, and while the session is
 * still resolving the sidebar must not claim "no access".
 */
describe("os layout auth", () => {
  it("does not claim 'no access' while the session is still loading", () => {
    const markup = renderToStaticMarkup(
      createElement(OsLayout, null, createElement("p", null, "page-content")),
    );

    // With the provider mounted, the initial (SSR) render happens while
    // isLoading is true — the denial message must not appear.
    expect(markup).not.toContain("have access to Bhavya OS.");
    // The sidebar shell still renders; only the nav payload is gated.
    expect(markup).toContain("<aside");
    // Children pass through the layout untouched.
    expect(markup).toContain("page-content");
  });

  it("still shows the denial message when there is genuinely no session", () => {
    // Without a provider the context degrades to isLoading: false and
    // user: null — the honest signed-out state must keep the denial.
    const markup = renderToStaticMarkup(createElement(OsSidebar));
    expect(markup).toContain("have access to Bhavya OS.");
  });
});

/**
 * Regression: founder feedback 2026-12-21 (iPhone screenshot) — the mobile
 * OS nav drawer stayed open as a translucent overlay over the destination
 * page after tapping an option, and the skip link stuck over the header.
 *
 * The OS layout persists across navigation, so drawer state survives a
 * route change unless something closes it. These assertions pin the three
 * close paths (link tap, route change, backdrop tap), the opaque drawer
 * background, and keyboard-only skip-link reveal. They read the component
 * source because the suite runs in a node environment with no DOM
 * renderer; behaviour is additionally verified live at mobile viewport.
 */
describe("mobile OS drawer closes on navigation", () => {
  it("closes on link tap, route change and backdrop tap, with opaque background", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const sidebar = readFileSync(
      join(process.cwd(), "src/components/OsSidebar.tsx"),
      "utf8",
    );
    // Every sidebar link (brand, nav items, back-to-site) closes the drawer.
    expect(sidebar.match(/onClick=\{closeMobile\}/g)?.length).toBe(3);
    // Route change closes it even if navigation came from elsewhere.
    expect(sidebar).toContain("useEffect(() => {");
    expect(sidebar).toContain("setMobileOpen(false);");
    expect(sidebar).toContain("}, [pathname]);");
    // Backdrop tap closes it.
    expect(sidebar).toContain("onClick={() => setMobileOpen(false)}");
    // Drawer is opaque, not a translucent overlay over page content.
    expect(sidebar).toContain('background: "rgb(10, 31, 26)"');
    expect(sidebar).not.toContain("rgba(10, 31, 26, 0.95)");
    // Closed drawer is not visible/focusable over the page.
    expect(sidebar).toContain('visibility: mobileOpen ? "visible" : "hidden"');
  });

  it("skip link reveals only for keyboard focus, not touch tap", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".skip-link:focus:not(:focus-visible)");
  });
});
