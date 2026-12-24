"use client";

import { BhavyaLogo } from "./BhavyaLogo";
import { getFooterColumns } from "@/lib/useNavigation";

export function SiteFooter() {
  // Read footer columns from canonical registry
  const footerColumns = getFooterColumns();

  return (
    <footer
      style={{
        background: "var(--color-forest-950)",
        color: "var(--color-text-inverse)",
        padding: "var(--space-16) 0 var(--space-8)",
      }}
    >
      <div className="container">
        {/* Top section — logo + tagline */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "var(--space-12)",
            paddingBottom: "var(--space-8)",
            borderBottom: "1px solid rgba(247, 244, 236, 0.08)",
            flexWrap: "wrap",
            gap: "var(--space-8)",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-block",
                background: "var(--color-bg-primary)",
                padding: "var(--space-3) var(--space-4)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <BhavyaLogo size="lg" />
            </div>
            <p
              style={{
                marginTop: "var(--space-4)",
                fontSize: "var(--text-sm)",
                color: "rgba(247, 244, 236, 0.5)",
                maxWidth: "300px",
                lineHeight: 1.7,
              }}
            >
              A living institution connecting nature, knowledge, heritage, and
              community. Constitution bound. Community governed.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-2)",
              fontSize: "var(--text-xs)",
              color: "rgba(247, 244, 236, 0.35)",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.02em",
            }}
          >
            <div
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "var(--radius-full)",
                background: "var(--color-accent-green)",
                animation: "pulse-soft 2s ease-in-out infinite",
              }}
            />
            Building in the open
          </div>
        </div>

        {/* Columns grid — from registry */}
        <div
          className="footer-grid"
          style={{
            gap: "var(--space-8)",
            marginBottom: "var(--space-12)",
          }}
        >
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h4
                style={{
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                  color: "rgba(247, 244, 236, 0.4)",
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  marginBottom: "var(--space-4)",
                }}
              >
                {column.title}
              </h4>
              <nav>
                {column.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    style={{
                      display: "block",
                      fontSize: "var(--text-sm)",
                      color: "rgba(247, 244, 236, 0.5)",
                      textDecoration: "none",
                      padding: "var(--space-1) 0",
                      transition: "color var(--duration-fast) ease",
                    }}
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: "var(--space-6)",
            borderTop: "1px solid rgba(247, 244, 236, 0.08)",
            fontSize: "var(--text-xs)",
            color: "rgba(247, 244, 236, 0.35)",
            flexWrap: "wrap",
            gap: "var(--space-4)",
          }}
        >
          <p>
            &copy;{" "}
            <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
            Bhavya Foundation. Building for Generations.
            <span style={{ display: "block", marginTop: "var(--space-2)" }}>
              A public mission in formation — formal registration is pending.
            </span>
          </p>
          <div style={{ display: "flex", gap: "var(--space-4)" }}>
            <a
              href="/privacy"
              style={{
                color: "rgba(247, 244, 236, 0.35)",
                textDecoration: "none",
                transition: "color var(--duration-fast) ease",
              }}
            >
              Privacy
            </a>
            <a
              href="/terms"
              style={{
                color: "rgba(247, 244, 236, 0.35)",
                textDecoration: "none",
                transition: "color var(--duration-fast) ease",
              }}
            >
              Terms
            </a>
            <a
              href="/accessibility"
              style={{
                color: "rgba(247, 244, 236, 0.35)",
                textDecoration: "none",
                transition: "color var(--duration-fast) ease",
              }}
            >
              Accessibility
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
