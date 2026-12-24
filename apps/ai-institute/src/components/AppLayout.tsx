"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import { getNavItems } from "@/lib/useNavigation";
import { OS_ROLES, type Role } from "@/lib/roles";
import { BhavyaIcon, type BhavyaIconName } from "./reference/BhavyaIcons";
import { LogOut, Terminal, X } from "lucide-react";

/* Sheet app-nav icons render through BhavyaIcon (thin line, one style);
   OS Terminal has no sheet equivalent and stays a plain Lucide glyph. */
const sheetIconMap: Record<string, BhavyaIconName> = {
  Home: "home",
  BookOpen: "learn",
  Users: "community",
  Compass: "missions",
  User: "profile",
  TreePine: "forest",
  FlaskConical: "research",
  Award: "excellence",
  Heart: "service",
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = () => setMobileOpen(false);

  // The /app layout persists across navigation, so without this the mobile
  // drawer stays open over the destination page after tapping an option
  // (founder feedback 2026-12-23; same bug class as the /os drawer fixed
  // in #111). Close on every route change; link onClick handlers below
  // close it immediately on tap as well.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Rotating/resizing to desktop must not leave the mobile drawer or
  // backdrop stuck over the desktop rail (shell audit 2026-12-23).
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // Escape closes the drawer and body scroll locks while it is open, so
  // the page behind cannot scroll and the drawer can always be dismissed
  // (founder feedback 2026-12-23: drawers sometimes do not disappear).
  // Scroll lock is released on close and on unmount.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Get nav items from canonical registry
  const userRoles = user ? [user.role as Role] : undefined;
  const appNavItems = getNavItems("app", userRoles);

  // Add OS link for users with OS access roles
  const userRole = user ? (user.role as Role) : undefined;
  const hasOsAccess = userRole ? OS_ROLES.includes(userRole) : false;
  const navItems = [
    ...appNavItems.map((item) => ({
      ...item,
      icon: sheetIconMap[item.icon] || ("home" as BhavyaIconName),
    })),
    ...(hasOsAccess
      ? [{ id: "os", label: "OS", href: "/os", icon: null }]
      : []),
  ];

  const sidebarContent = (
    <>
        <Link
          href="/"
          onClick={closeMobile}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-3)",
            padding: "0 var(--space-6)",
            marginBottom: "var(--space-8)",
            textDecoration: "none",
          }}
        >
          <img
            src="/brand/icon.svg"
            alt=""
            width="28"
            height="28"
            aria-hidden="true"
          />
          <span
            style={{
              fontSize: "var(--text-lg)",
              fontWeight: 800,
              color: "var(--color-text-primary)",
              letterSpacing: "-0.02em",
            }}
          >
            My Bhavya
          </span>
        </Link>

        <nav style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobile}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-3)",
                  padding: "var(--space-3) var(--space-6)",
                  color: isActive ? "var(--color-brand-forest)" : "var(--color-text-secondary)",
                  background: isActive ? "var(--color-accent-green-glow)" : "transparent",
                  textDecoration: "none",
                  fontSize: "var(--text-sm)",
                  fontWeight: isActive ? 600 : 400,
                  borderLeft: isActive ? "3px solid var(--color-brand-forest)" : "3px solid transparent",
                  transition: "all 0.15s ease",
                }}
              >
                {item.icon ? (
                  <BhavyaIcon name={item.icon} size={18} />
                ) : (
                  <Terminal size={18} aria-hidden="true" />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: "0 var(--space-6)", borderTop: "1px solid var(--color-border-primary)", paddingTop: "var(--space-4)" }}>
          <button
            type="button"
            onClick={() => {
              closeMobile();
              logout();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-3)",
              padding: "var(--space-3) 0",
              color: "var(--color-text-tertiary)",
              textDecoration: "none",
              fontSize: "var(--text-sm)",
              background: "none",
              border: "none",
              cursor: "pointer",
              width: "100%",
            }}
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
    </>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", overflowX: "clip" }}>
      {/* Mobile top bar: the only way to open the drawer on a phone. The
          drawer itself is hidden by default so page content is full-width
          (founder feedback 2026-12-23: the fixed 240px sidebar covered
          ~60% of the phone screen permanently). */}
      <div
        className="lg:hidden"
        style={{
          position: "fixed",
          top: "calc(var(--header-h) + var(--space-3))",
          left: "var(--space-3)",
          zIndex: 45,
        }}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle app navigation"
          aria-expanded={mobileOpen}
          aria-controls="app-mobile-nav"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
            minHeight: 44,
            padding: "var(--space-2) var(--space-3)",
            borderRadius: "var(--radius-md)",
            background: "var(--color-bg-elevated)",
            border: "1px solid var(--color-border-primary)",
            color: "var(--color-text-primary)",
            cursor: "pointer",
            fontSize: "var(--text-sm)",
            fontWeight: 600,
          }}
        >
          {mobileOpen ? <X size={20} /> : <BhavyaIcon name="menu" size={20} />}
          My Bhavya
        </button>
      </div>

      {/* Mobile backdrop: tap outside the drawer to close it. */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          className="lg:hidden"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 40,
            background: "rgba(0, 0, 0, 0.5)",
          }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer: off-canvas and hidden until opened. */}
      <aside
        id="app-mobile-nav"
        aria-hidden={!mobileOpen}
        className="flex lg:hidden"
        style={{
          width: "min(280px, 85vw)",
          background: "var(--color-bg-elevated)",
          borderRight: "1px solid var(--color-border-primary)",
          padding: "var(--space-6) 0",
          flexDirection: "column",
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 41,
          transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
          visibility: mobileOpen ? "visible" : "hidden",
          transition: "transform 200ms ease, visibility 200ms ease",
          overflowY: "auto",
        }}
      >
        {sidebarContent}
      </aside>

      {/* Desktop sidebar: unchanged fixed rail on large screens only. */}
      <aside
        className="hidden lg:flex"
        style={{
          width: 240,
          background: "var(--color-bg-elevated)",
          borderRight: "1px solid var(--color-border-primary)",
          padding: "var(--space-6) 0",
          flexDirection: "column",
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 40,
        }}
      >
        {sidebarContent}
      </aside>

      {/* Content is full-width on phones; the 240px offset applies only
          where the desktop rail exists. minWidth 0 stops wide children
          forcing horizontal scroll. */}
      <main className="pt-[92px] lg:ml-[240px] lg:pt-6" style={{ flex: 1, minWidth: 0, width: "100%" }}>
        {children}
      </main>
    </div>
  );
}
