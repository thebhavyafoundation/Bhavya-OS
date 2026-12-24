"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  X,
  TreePine,
  Brain,
  Landmark,
  HeartHandshake,
  Target,
  BookOpen,
  FlaskConical,
  Library,
  Download,
  Users,
  GraduationCap,
  Handshake,
  Heart,
  Eye,
  Scale,
  FileText,
  BarChart3,
  Mail,
  ArrowRight,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { BhavyaLogo } from "./BhavyaLogo";
import { BhavyaIcon } from "./reference/BhavyaIcons";
import { getPublicNavGroups } from "@/lib/useNavigation";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  TreePine,
  Brain,
  Landmark,
  HeartHandshake,
  Target,
  BookOpen,
  FlaskConical,
  Library,
  Download,
  Users,
  GraduationCap,
  Handshake,
  Heart,
  Eye,
  Scale,
  FileText,
  BarChart3,
  Mail,
};

interface SiteHeaderProps {
  activePillar?: string;
  variant?: "default" | "dark";
}

export function SiteHeader({
  activePillar,
  variant = "default",
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Read navigation groups from canonical registry
  const navGroups = getPublicNavGroups();

  // Header persists across navigation: close the mobile menu and any
  // dropdown on every route change so neither can stick over the
  // destination page (founder feedback 2026-12-21 and 2026-12-23).
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Escape closes the mobile menu and body scroll locks while it is
  // open, matching the /app and /os drawers (founder feedback
  // 2026-12-23). Scroll lock is released on close and on unmount.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  const prefersReducedMotion = useReducedMotion();
  const dropdownTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.15, ease: "easeOut" as const };

  const isDark = variant === "dark";

  return (
    <>
      <nav
        className={`site-nav ${scrolled ? "scrolled" : ""}`}
        style={
          isDark
            ? {
                background: "rgba(14, 56, 46, 0.85)",
                borderBottomColor: "rgba(247, 244, 236, 0.1)",
              }
            : undefined
        }
        aria-label="Primary navigation"
      >
        <div className="site-nav-inner">
          <BhavyaLogo size="sm" variant={isDark ? "dark" : "light"} />

          {/* Desktop Navigation — reference lock Image 1: flat, no drift */}
          <div className="nav-links">
            {[
              { label: "Mission", href: "/missions" },
              { label: "Forest", href: "/forest" },
              { label: "Knowledge", href: "/knowledge" },
              { label: "Heritage", href: "/heritage" },
              { label: "Community", href: "/community" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={pathname === item.href ? "page" : undefined}
                style={
                  isDark ? { color: "rgba(247, 244, 236, 0.85)" } : undefined
                }
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="nav-actions">
            <button
              className="nav-search"
              style={
                isDark
                  ? {
                      background: "rgba(247, 244, 236, 0.1)",
                      borderColor: "rgba(247, 244, 236, 0.15)",
                      color: "rgba(247, 244, 236, 0.7)",
                    }
                  : undefined
              }
              aria-label="Search"
            >
              <BhavyaIcon name="search" size={16} />
              <span className="nav-search-label">Search</span>
            </button>
            <a
              href="/app"
              className="nav-cta nav-cta-my"
              aria-label="My Bhavya"
            >
              <BhavyaIcon name="profile" size={16} /> My Bhavya
            </a>
            <a
              href="/donate"
              className="nav-cta nav-cta-support"
              aria-label="Support Bhavya Foundation"
            >
              Support Us
            </a>
            <button
              className="nav-mobile-trigger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <BhavyaIcon name="menu" size={24} />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              className="mobile-menu-overlay"
              data-open={mobileMenuOpen}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={dropdownTransition}
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              className="mobile-menu-drawer"
              data-open={mobileMenuOpen}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="mobile-menu-header">
                <BhavyaLogo size="sm" />
                <button
                  className="mobile-menu-close"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mobile-menu-nav">
                {navGroups.map((group) => (
                  <div key={group.id} className="mobile-menu-group">
                    <div className="mobile-menu-group-label">{group.label}</div>
                    {group.items.map((item) => {
                      const ItemIcon = iconMap[item.icon] || Target;
                      return (
                        <a
                          key={item.id}
                          href={item.href}
                          className="mobile-menu-link"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <ItemIcon className="w-4 h-4 text-text-muted" />
                          {item.label}
                        </a>
                      );
                    })}
                  </div>
                ))}

                <div className="mobile-menu-divider" />

                <a
                  href="/donate"
                  className="mobile-menu-link mobile-menu-cta"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    color: "var(--color-accent-gold)",
                  }}
                >
                  Support Us
                  <ArrowRight size={14} />
                </a>
                <a
                  href="/os"
                  className="mobile-menu-link mobile-menu-cta"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                  }}
                >
                  Bhavya OS
                  <ArrowRight size={14} />
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
