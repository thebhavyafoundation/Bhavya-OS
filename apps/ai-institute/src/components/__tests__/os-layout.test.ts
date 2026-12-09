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
