import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SkipLink } from "@/components/SkipLink";
import { AppProviders } from "@/lib/providers/AppProviders";
import { siteMetadata } from "@/lib/seo/site-metadata";

// Fonts load at runtime via the stylesheet link in <head>, NOT next/font/google.
// next/font/google downloads font CSS from fonts.googleapis.com at build time;
// that request fails intermittently on CI runners and cost two production
// deploys (#97 bd284e0 build job 40s, #101 3c6aefc 43s) because the deploy
// workflow is the only build path without scripts/build-with-retry.sh, and
// workflow-file edits need a Workflows permission the GitHub App does not
// have (403 verified 2026-12-21). Runtime loading removes the build-time
// network dependency entirely; --font-sans/--font-display are defined in
// globals.css with system fallbacks for offline/low-bandwidth use.

export const metadata: Metadata = siteMetadata;

// Public content pages are prerendered with no per-request data, so sharing
// them at the edge is correct. They opt into incremental static regeneration
// with a five-minute window: long enough to serve from the CDN, short
// enough that a content correction is live within minutes rather than a
// year (risk R-15, approved 2026-11-13).
//
// Authenticated, personalized and administrative surfaces are unaffected:
// those routes are dynamic (cookies or force-dynamic) or redirect at the
// middleware before rendering, and the fail-closed cache policy in
// src/lib/http/cache-policy.ts governs them.
//
// Descendants may set a stricter static level (for example 0) but not a
// weaker one; Next.js makes such a combination fail the build.
export const revalidate = 300;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        style={{
          background: "var(--color-bg-primary)",
          fontFamily: "var(--font-sans)",
        }}
      >
        <AppProviders>
          {/* The skip link must be the first focusable element on the page,
              before the header's navigation, so that a keyboard user can
              bypass it in one keystroke. */}
          <SkipLink />
          <SiteHeader variant="default" />
          <main id="main-content">{children}</main>
          <SiteFooter />
        </AppProviders>
      </body>
    </html>
  );
}
