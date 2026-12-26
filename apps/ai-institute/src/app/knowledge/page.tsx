"use client";

import { useState } from "react";
import {
  Brain,
  BookOpen,
  FlaskConical,
  GraduationCap,
  ArrowRight,
  Library,
  ExternalLink,
} from "lucide-react";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { TextReveal } from "@/components/motion/TextReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { MissionHero, KNOWLEDGE_FOCUS } from "@/components/reference/ReferenceSections";

const knowledgeTabs = [
  {
    id: "academy",
    icon: GraduationCap,
    title: "Academy",
    desc: "Structured learning paths from foundations to advanced research. Free and open.",
    href: "/knowledge/academy",
  },
  {
    id: "ai",
    icon: Brain,
    title: "AI Institute",
    desc: "Artificial intelligence research, education, and ethical deployment.",
    href: "/knowledge/ai",
  },
  {
    id: "library",
    icon: Library,
    title: "Library",
    desc: "Open-access knowledge repository. Curated collections of traditional wisdom and modern research.",
    href: "/knowledge/library",
  },
  {
    id: "research",
    icon: FlaskConical,
    title: "Research",
    desc: "Open research on ecology, heritage, education, and technology. All findings published freely.",
    href: "/knowledge/research",
  },
  {
    id: "courses",
    icon: BookOpen,
    title: "Courses",
    desc: "Free, structured courses across multiple disciplines. No prerequisites. No fees.",
    href: "/knowledge/academy",
  },
  {
    id: "knowledge-graph",
    icon: Brain,
    title: "Knowledge Graph",
    desc: "Interconnected knowledge map linking concepts across disciplines.",
    href: "/knowledge-graph",
  },
];

const ecosystemCards = [
  {
    icon: Brain,
    title: "AI Labs (in development)",
    desc: "Planned hands-on artificial intelligence education. Not yet open — the digital institute comes first.",
    href: "/knowledge/ai",
  },
  {
    icon: BookOpen,
    title: "Digital Libraries",
    desc: "Curated collections of knowledge. Traditional wisdom meets modern research in a searchable, open archive.",
    href: "/knowledge/library",
  },
  {
    icon: FlaskConical,
    title: "Research",
    desc: "Open research on ecology, heritage, education, and technology. All findings published freely.",
    href: "/knowledge/research",
  },
];

export default function KnowledgePage() {
  const [activeTab, setActiveTab] = useState("academy");

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      <MissionHero
        title="Knowledge"
        headline="Learning for all. Innovation for impact."
        sub="We advance education, research and innovation through our academy, library and knowledge platforms — free first, from computer basics to AI."
        photo="/photography/founder/knowledge-library-reading.svg"
        photoAlt="Illustrative image of a girl reading in a library"
        ctaLabel="Explore Knowledge"
        ctaHref="/knowledge/academy"
        focusTitle="Featured Programs"
        focus={KNOWLEDGE_FOCUS}
      />

      <section style={{ padding: "var(--space-16) 0 0" }}>
        <div className="container">
          <div
            role="tablist"
            style={{
              display: "flex",
              gap: "var(--space-2)",
              overflowX: "auto",
              paddingBottom: "var(--space-4)",
              borderBottom: "1px solid var(--color-border-primary)",
            }}
          >
            {knowledgeTabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={tab.id === activeTab}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-2)",
                  padding: "var(--space-3) var(--space-5)",
                  borderRadius: "var(--radius-sm)",
                  background:
                    activeTab === tab.id
                      ? "var(--color-brand-forest)"
                      : "transparent",
                  color:
                    activeTab === tab.id
                      ? "var(--color-text-inverse)"
                      : "var(--color-text-secondary)",
                  border: "none",
                  fontSize: "var(--text-sm)",
                  fontWeight: 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all var(--duration-fast) ease",
                }}
              >
                <tab.icon size={16} />
                {tab.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: "var(--space-16) 0" }}>
        <div className="container">
          {knowledgeTabs
            .filter((tab) => tab.id === activeTab)
            .map((tab) => (
              <div
                key={tab.id}
                role="tabpanel"
                id={`panel-${tab.id}`}
                aria-labelledby={`tab-${tab.id}`}
                className="mission-tab-grid"
                style={{
                  display: "grid",
                }}
              >
                <div>
                  <span className="editorial-label">{tab.title}</span>
                  <h2
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "clamp(1.5rem, 3vw, 2.5rem)",
                      fontWeight: 400,
                      marginTop: "var(--space-4)",
                      marginBottom: "var(--space-6)",
                    }}
                  >
                    {tab.desc}
                  </h2>
                  <a
                    href={tab.href}
                    className="btn btn-primary"
                    style={{ display: "inline-flex" }}
                  >
                    Explore {tab.title}
                    <ExternalLink size={16} />
                  </a>
                </div>
                <div
                  style={{
                    background: "var(--color-ivory-200)",
                    borderRadius: "var(--radius-lg)",
                    padding: "var(--space-12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <tab.icon
                    size={80}
                    style={{
                      color: "var(--color-brand-forest)",
                      opacity: 0.3,
                    }}
                  />
                </div>
              </div>
            ))}
        </div>
      </section>

      <section
        style={{
          padding: "var(--space-24) 0",
          background: "var(--color-ivory-200)",
        }}
      >
        <div className="container">
          <TextReveal>
            <span className="editorial-label">Knowledge Ecosystem</span>
            <h2
              className="editorial-heading"
              style={{
                fontSize: "clamp(2rem, 4vw, 3rem)",
                marginTop: "var(--space-4)",
              }}
            >
              Connected Knowledge.
              <br />
              Infinite Possibilities.
            </h2>
          </TextReveal>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "var(--space-6)",
              marginTop: "var(--space-12)",
            }}
          >
            {ecosystemCards.map((card, i) => (
              <ScrollReveal key={card.title} direction="up" delay={i * 0.1}>
                <TiltCard intensity={6} className="h-full">
                  <a
                    href={card.href}
                    className="bg-bg-secondary border border-border-primary rounded-xl"
                    style={{
                      padding: "var(--space-8)",
                      borderRadius: "var(--radius-lg)",
                      textDecoration: "none",
                      color: "inherit",
                      display: "block",
                      height: "100%",
                      transition: "all var(--duration-normal) var(--ease-out)",
                    }}
                  >
                    <card.icon
                      size={32}
                      style={{
                        color: "var(--color-brand-forest)",
                        marginBottom: "var(--space-4)",
                      }}
                    />
                    <h3
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "var(--text-xl)",
                        fontWeight: 400,
                        marginBottom: "var(--space-3)",
                      }}
                    >
                      {card.title}
                    </h3>
                    <p
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-secondary)",
                        lineHeight: 1.7,
                      }}
                    >
                      {card.desc}
                    </p>
                    <div
                      style={{
                        marginTop: "var(--space-4)",
                        color: "var(--color-brand-forest)",
                        fontSize: "var(--text-sm)",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--space-2)",
                      }}
                    >
                      Explore <ArrowRight size={14} />
                    </div>
                  </a>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section
        style={{
          padding: "var(--space-24) 0",
          background:
            "linear-gradient(160deg, var(--color-forest-950) 0%, var(--color-sage-800) 100%)",
          textAlign: "center",
          color: "var(--color-text-inverse)",
        }}
      >
        <div className="container">
          <TextReveal>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(2rem, 4vw, 3rem)",
                fontWeight: 400,
                marginBottom: "var(--space-6)",
              }}
            >
              Start Learning Today
            </h2>
            <p
              style={{
                fontSize: "var(--text-lg)",
                maxWidth: "600px",
                margin: "0 auto var(--space-8)",
                opacity: 0.9,
                lineHeight: 1.7,
              }}
            >
              Free courses, open knowledge, community research. No
              prerequisites. No fees.
            </p>
            <a href="/knowledge/academy" className="btn btn-gold">
              Explore Academy
              <ArrowRight size={16} />
            </a>
          </TextReveal>
        </div>
      </section>
    </div>
  );
}
