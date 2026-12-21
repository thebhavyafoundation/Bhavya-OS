import Link from "next/link";
import type { CSSProperties } from "react";
import { requirePolicy } from "@/lib/require-role";
import {
  buildOsOverview,
  countLessonsPendingReview,
} from "@/lib/os-overview";
import { MISSION_PROFILES } from "@/data/mission-profiles";
import { courses } from "@/data/academy-courses";
import { lessonContents } from "@/data/academy-lessons";
import { getTotalModules } from "@/data/curriculum";
import { LESSONS } from "@/data/curriculum/lesson-registry";
import { getModuleLessonCounts } from "@/lib/curriculum/lessons";
import {
  FileText,
  TreePine,
  Landmark,
  Users,
  FlaskConical,
  Target,
  Globe,
  BarChart3,
  Brain,
  AlertTriangle,
  Ban,
} from "lucide-react";

export const dynamic = "force-dynamic";

/* Navigation only — these cards carry no status or metric claims. */
const workspaces = [
  { id: "foundation", label: "Foundation", desc: "Governance workspace", icon: Landmark, href: "/os/governance", color: "var(--color-accent-gold)" },
  { id: "programs", label: "Programs", desc: "Programs page", icon: Target, href: "/programs", color: "var(--color-accent-green)" },
  { id: "forest", label: "Forest", desc: "Forest workspace", icon: TreePine, href: "/os/forest", color: "var(--color-accent-green)" },
  { id: "knowledge", label: "Knowledge", desc: "Knowledge workspace", icon: Brain, href: "/os/knowledge", color: "var(--color-accent-green)" },
  { id: "heritage", label: "Heritage", desc: "Heritage mission page", icon: Landmark, href: "/missions/heritage", color: "var(--color-accent-gold)" },
  { id: "community", label: "Community", desc: "Community mission page", icon: Users, href: "/missions/community", color: "var(--color-accent-green)" },
  { id: "impact", label: "Impact", desc: "Impact page", icon: BarChart3, href: "/impact", color: "var(--color-accent-green)" },
  { id: "media", label: "Media", desc: "Social workspace", icon: Globe, href: "/os/social", color: "var(--color-accent-gold)" },
  { id: "ai-lab", label: "AI Lab", desc: "AI knowledge page", icon: FlaskConical, href: "/knowledge/ai", color: "var(--color-accent-green)" },
  { id: "github", label: "GitHub", desc: "GitHub workspace (live read-only when token configured)", icon: FileText, href: "/os/github", color: "var(--color-accent-gold)" },
];

const cardStyle: CSSProperties = {
  padding: "var(--space-5)",
  borderRadius: "var(--radius-lg)",
  background: "rgba(247, 244, 236, 0.03)",
  border: "1px solid rgba(247, 244, 236, 0.06)",
};

const mutedStyle: CSSProperties = {
  fontSize: "10px",
  color: "rgba(247, 244, 236, 0.4)",
  lineHeight: 1.5,
};

function SectionHeading({ title, note }: { title: string; note: string }) {
  return (
    <div style={{ marginBottom: "var(--space-4)" }}>
      <h3 style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>{title}</h3>
      <p style={{ ...mutedStyle, fontSize: "var(--text-xs)", marginTop: "var(--space-1)" }}>
        {note}
      </p>
    </div>
  );
}

export default async function OSPage() {
  await requirePolicy("/os");

  const overview = buildOsOverview({
    missions: MISSION_PROFILES.map((m) => ({
      id: m.id,
      name: m.name,
      status: m.status,
      statusLabel: m.statusLabel,
    })),
    courses: courses.map((c) => ({
      id: c.id,
      title: c.title,
      status: c.status,
      lessonIds: c.modules.flatMap((mod) =>
        mod.lessons
          .filter((l) => l.source !== "external-experience-ai")
          .map((l) => l.id),
      ),
    })),
    authoredLessonIds: Object.keys(lessonContents),
    curriculum: {
      totalModules: getTotalModules(),
      modulesWithLessons: getModuleLessonCounts().size,
      publishedLessons: LESSONS.length,
      lessonsPendingReview: countLessonsPendingReview(LESSONS),
    },
    // Presence only; the token value is never read into the overview.
    githubTokenConfigured: Boolean(process.env.GITHUB_READONLY_TOKEN),
  });

  return (
    <div className="min-h-screen" style={{ background: "var(--color-forest-950)" }}>
      <div
        style={{
          padding: "var(--space-8) var(--space-8) var(--space-6)",
          borderBottom: "1px solid rgba(247, 244, 236, 0.08)",
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "var(--space-6)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "var(--radius-md)",
                  background:
                    "linear-gradient(135deg, var(--color-brand-gold), var(--color-brand-earth))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span style={{ color: "white", fontWeight: 700, fontSize: "11px", letterSpacing: "0.05em" }}>
                  OS
                </span>
              </div>
              <div>
                <h1 style={{ fontSize: "var(--text-lg)", fontWeight: 700, letterSpacing: "-0.02em" }}>
                  Bhavya OS — Founder Overview
                </h1>
                <p
                  style={{
                    fontSize: "10px",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: "rgba(247, 244, 236, 0.4)",
                  }}
                >
                  Sourced state only
                </p>
              </div>
            </div>
            <Link
              href="/"
              style={{ fontSize: "var(--text-xs)", color: "rgba(247, 244, 236, 0.5)", textDecoration: "none" }}
            >
              Back to Bhavya
            </Link>
          </div>
          <p style={{ fontSize: "var(--text-sm)", color: "rgba(247, 244, 236, 0.5)", maxWidth: "640px" }}>
            Every figure below is computed from a named registry in this build
            and labelled with its source. Anything without a real source is
            marked unavailable — no decorative, simulated or stale numbers.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ====== SOURCED METRICS ====== */}
        <div style={{ marginBottom: "var(--space-10)" }}>
          <SectionHeading
            title="SOURCED STATE"
            note="Counted at render time from the registries named on each card. A zero is a real zero."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ gap: "var(--space-3)" }}>
            {overview.metrics.map((metric) => (
              <div key={metric.id} style={cardStyle}>
                <div style={{ fontSize: "var(--text-xs)", color: "rgba(247, 244, 236, 0.5)", marginBottom: "var(--space-3)" }}>
                  {metric.label}
                </div>
                <div style={{ fontSize: "var(--text-3xl)", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                  {metric.value === null ? "Unavailable" : metric.value}
                </div>
                <div style={{ ...mutedStyle, marginTop: "var(--space-1)" }}>{metric.detail}</div>
                <div style={{ ...mutedStyle, marginTop: "var(--space-2)", fontFamily: "var(--font-mono)" }}>
                  Source: {metric.source}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ====== MISSIONS ====== */}
        <div style={{ marginBottom: "var(--space-10)" }}>
          <SectionHeading
            title="MISSIONS"
            note="Status as recorded in src/data/mission-profiles.ts — the constitutional source of truth for mission state."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ gap: "var(--space-3)" }}>
            {overview.missions.map((mission) => (
              <Link
                key={mission.id}
                href={`/missions/${mission.id}`}
                style={{ ...cardStyle, padding: "var(--space-4)", textDecoration: "none", display: "block" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                  <div
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background:
                        mission.status === "active"
                          ? "var(--color-accent-green)"
                          : "rgba(247, 244, 236, 0.3)",
                    }}
                  />
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>{mission.name}</span>
                </div>
                <div style={mutedStyle}>{mission.statusLabel}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* ====== CONTENT STATUS + ATTENTION ====== */}
        <div className="grid grid-cols-1 lg:grid-cols-2" style={{ gap: "var(--space-6)", marginBottom: "var(--space-10)" }}>
          <div style={cardStyle}>
            <SectionHeading
              title="CONTENT STATUS"
              note={`Course status counts from ${overview.contentStatus.source}.`}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
              {Object.entries(overview.contentStatus.coursesByStatus).map(([status, count]) => (
                <span
                  key={status}
                  style={{
                    padding: "var(--space-1) var(--space-3)",
                    borderRadius: "var(--radius-md)",
                    background: "rgba(247, 244, 236, 0.05)",
                    fontSize: "var(--text-xs)",
                  }}
                >
                  {status}: {count}
                </span>
              ))}
            </div>
            {overview.contentStatus.draftCourseTitles.length > 0 && (
              <p style={{ ...mutedStyle, fontSize: "var(--text-xs)", marginTop: "var(--space-3)" }}>
                Draft: {overview.contentStatus.draftCourseTitles.join(", ")}
              </p>
            )}
          </div>

          <div style={cardStyle}>
            <SectionHeading
              title="ATTENTION (DERIVED)"
              note="Derived from the registry states above only. This is not a blocker register — see unavailable items below."
            />
            {overview.attention.length > 0 ? (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "var(--space-3)" }}>
                {overview.attention.map((item) => (
                  <li key={item.id} style={{ display: "flex", gap: "var(--space-2)" }}>
                    <AlertTriangle size={14} style={{ color: "var(--color-accent-gold)", flexShrink: 0, marginTop: "2px" }} />
                    <div>
                      <div style={{ fontSize: "var(--text-sm)", fontWeight: 500 }}>{item.label}</div>
                      <div style={mutedStyle}>{item.detail}</div>
                      <div style={{ ...mutedStyle, fontFamily: "var(--font-mono)" }}>{item.source}</div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: "var(--text-sm)", color: "rgba(247, 244, 236, 0.4)" }}>
                No derived attention items from current registry states.
              </p>
            )}
          </div>
        </div>

        {/* ====== UNAVAILABLE / SIMULATED ====== */}
        <div style={{ marginBottom: "var(--space-10)" }}>
          <SectionHeading
            title="UNAVAILABLE — NOT SHOWN AS DATA"
            note="These have no live source connected to this overview yet. They are listed so their absence is explicit, not filled with placeholders that look real."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: "var(--space-3)" }}>
            {overview.unavailable.map((item) => (
              <div key={item.id} style={cardStyle}>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                  <Ban size={14} style={{ color: "rgba(247, 244, 236, 0.4)" }} />
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>{item.label}</span>
                </div>
                <p style={{ ...mutedStyle, fontSize: "var(--text-xs)" }}>{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ====== WORKSPACE NAVIGATION ====== */}
        <div style={{ marginBottom: "var(--space-10)" }}>
          <SectionHeading title="WORKSPACES" note="Navigation only. A card here does not imply the workspace behind it is active or complete." />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" style={{ gap: "var(--space-3)" }}>
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={ws.href}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "var(--space-2)",
                  padding: "var(--space-5) var(--space-3)",
                  borderRadius: "var(--radius-lg)",
                  background: "rgba(247, 244, 236, 0.03)",
                  border: "1px solid rgba(247, 244, 236, 0.06)",
                  textDecoration: "none",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "var(--radius-md)",
                    background: "rgba(247, 244, 236, 0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: ws.color,
                  }}
                >
                  <ws.icon size={20} />
                </div>
                <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>{ws.label}</span>
                <span style={mutedStyle}>{ws.desc}</span>
              </Link>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: "var(--space-6) 0",
            borderTop: "1px solid rgba(247, 244, 236, 0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "var(--text-xs)",
            color: "rgba(247, 244, 236, 0.3)",
          }}
        >
          <span>Bhavya OS · Bhavya Foundation</span>
          <span style={{ fontFamily: "var(--font-mono)" }}>Sourced or labelled unavailable</span>
        </div>
      </div>
    </div>
  );
}
