"use client";

import { useRef } from "react";
import Link from "next/link";
import { gsap } from "@/components/motion/GsapProvider";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { TextReveal } from "@/components/motion/TextReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { ParallaxHero } from "@/components/motion/ParallaxHero";

const values = [
  {
    title: "Excellence",
    description:
      "We pursue the highest standards in education, research, and mentorship. Every course, every lesson, every interaction reflects our commitment to quality.",
    icon: "✦",
  },
  {
    title: "Accessibility",
    description:
      "Education should be available to everyone, regardless of background, location, or financial means. We design for inclusion from the ground up.",
    icon: "◇",
  },
  {
    title: "Integrity",
    description:
      "We act with honesty, transparency, and ethical responsibility. Our governance ensures that institutional value always takes precedence over short-term gains.",
    icon: "△",
  },
  {
    title: "Innovation",
    description:
      "We push the boundaries of what education can be. From interactive labs to AI mentors, we pioneer new approaches to learning.",
    icon: "◈",
  },
];

export default function AboutPage() {
  const heroRef = useRef<HTMLElement>(null);
  const missionRef = useRef<HTMLElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const valuesRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLElement>(null);

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* ====== HERO ====== */}
      <ParallaxHero
        backgroundImage="/brand/imagery/mission-figure.svg"
        overlayColor="var(--color-forest-950)"
        overlayOpacity={0.72}
        height="88svh"
        speed={0.2}
      >
        <p className="editorial-label" style={{ color: "var(--color-gold-200)" }}>
          About Us
        </p>
        <h1
          className="editorial-heading"
          style={{
            fontSize: "clamp(2.5rem, 5vw, 3.75rem)",
            marginTop: "var(--space-4)",
            marginBottom: "var(--space-6)",
            color: "var(--color-text-inverse)",
          }}
        >
          About Bhavya Foundation
        </h1>
        <p
          className="editorial-lead"
          style={{ maxWidth: "640px", margin: "0 auto", color: "var(--color-text-inverse)" }}
        >
          A multi-decade mission to build one of the world&apos;s most
          trusted public institutions. Not another platform. A lasting
          institution.
        </p>
      </ParallaxHero>

      {/* ====== MISSION ====== */}
      <section ref={missionRef} className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <TextReveal>
                <p className="editorial-label">Our Mission</p>
                <h2
                  className="editorial-heading"
                  style={{
                    fontSize: "var(--text-3xl)",
                    marginTop: "var(--space-4)",
                    marginBottom: "var(--space-6)",
                  }}
                >
                  Restore Nature. Advance Knowledge. Preserve Heritage.
                </h2>
              </TextReveal>
              <ScrollReveal direction="up" delay={0.1}>
                <p
                  style={{
                    color: "var(--color-text-secondary)",
                    lineHeight: 1.7,
                    marginBottom: "var(--space-4)",
                  }}
                >
                  Our mission is to build an institution that restores
                  ecosystems, advances open knowledge, preserves cultural
                  heritage, and empowers communities — guided by a constitution
                  that binds us to long-term impact.
                </p>
              </ScrollReveal>
              <ScrollReveal direction="up" delay={0.2}>
                <p
                  style={{
                    color: "var(--color-text-secondary)",
                    lineHeight: 1.7,
                  }}
                >
                  Through forest restoration, open education, heritage
                  documentation, and community programs, we work for decades —
                  not quarters — to create lasting institutional value.
                </p>
              </ScrollReveal>
            </div>
            <ScrollReveal direction="up" delay={0.15}>
              <div className="relative">
                <div
                  style={{
                    aspectRatio: "4/3",
                    borderRadius: "var(--radius-2xl)",
                    overflow: "hidden",
                    border: "1px solid var(--color-border-primary)",
                    backgroundImage: "url(/brand/imagery/banyan.svg)",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    position: "relative",
                    transformStyle: "preserve-3d",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `linear-gradient(
                      145deg,
                      var(--color-forest-900) 0%,
                      var(--color-brand-forest) 55%,
                      var(--color-forest-700) 100%
                    )`,
                    }}
                    aria-hidden="true"
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(to top, rgba(14, 56, 46, 0.6) 0%, transparent 50%)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "var(--space-6)",
                      left: "var(--space-6)",
                      right: "var(--space-6)",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "var(--text-5xl)",
                        fontWeight: 400,
                        color: "var(--color-accent-gold)",
                        lineHeight: 1,
                        marginBottom: "var(--space-1)",
                      }}
                    >
                      4
                    </div>
                    <div
                      style={{
                        fontSize: "var(--text-xs)",
                        color: "rgba(247, 244, 236, 0.8)",
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        fontWeight: 500,
                      }}
                    >
                      Missions. One Purpose.
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ====== STORY ====== */}
      <section
        ref={storyRef}
        className="py-20 px-6 section-ivory"
      >
        <div className="max-w-5xl mx-auto">
          <TextReveal>
            <p className="editorial-label">Our Story</p>
            <h2
              className="editorial-heading"
              style={{
                fontSize: "var(--text-3xl)",
                marginTop: "var(--space-4)",
                marginBottom: "var(--space-8)",
              }}
            >
              The Founding Story
            </h2>
          </TextReveal>
          <div className="grid md:grid-cols-2 gap-12">
            <ScrollReveal direction="up" delay={0.1}>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                  marginBottom: "var(--space-4)",
                }}
              >
                Bhavya Foundation was born from a simple observation: the
                world&apos;s most important work — restoring forests, preserving
                heritage, advancing knowledge — was being done in fragments,
                without an institution to unify and sustain it.
              </p>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                }}
              >
                In 2026, the Bhavya Foundation set out to change that. We
                envisioned an institution that would produce not just
                individual projects, but lasting institutional value — guided
                by a constitution that binds us to decades of impact.
              </p>
            </ScrollReveal>
            <ScrollReveal direction="up" delay={0.2}>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                  marginBottom: "var(--space-4)",
                }}
              >
                Every decision we make is guided by one principle: build
                institutional value that compounds over decades. Our forest
                restoration work, our open curriculum, our heritage
                documentation — all of it compounds.
              </p>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                }}
              >
                This is not a startup. This is an institution — built to last,
                built to lead, and built for generations to come.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ====== VALUES ====== */}
      <section ref={valuesRef} className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <TextReveal>
            <div className="text-center mb-16">
              <p className="editorial-label">Core Values</p>
              <h2
                className="editorial-heading"
                style={{
                  fontSize: "var(--text-3xl)",
                  marginTop: "var(--space-4)",
                }}
              >
                What We Stand For
              </h2>
            </div>
          </TextReveal>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, i) => (
              <ScrollReveal key={value.title} direction="up" delay={i * 0.1}>
                <TiltCard intensity={8} className="h-full">
                  <div
                    style={{
                      padding: "var(--space-6)",
                      borderRadius: "var(--radius-lg)",
                      border: "1px solid var(--color-border-primary)",
                      background: "var(--color-surface)",
                      height: "100%",
                      transition: "all var(--duration-normal) var(--ease-out)",
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: "var(--radius-md)",
                        background: "var(--color-surface-forest-light)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--color-accent-gold)",
                        fontSize: "var(--text-xl)",
                        marginBottom: "var(--space-4)",
                      }}
                    >
                      {value.icon}
                    </div>
                    <h3
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "var(--text-xl)",
                        fontWeight: 400,
                        color: "var(--color-text-primary)",
                        marginBottom: "var(--space-3)",
                      }}
                    >
                      {value.title}
                    </h3>
                    <p
                      style={{
                        fontSize: "var(--text-sm)",
                        color: "var(--color-text-secondary)",
                        lineHeight: 1.7,
                      }}
                    >
                      {value.description}
                    </p>
                  </div>
                </TiltCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ====== CTA ====== */}
      <section ref={ctaRef} className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <TextReveal>
            <h2
              className="editorial-heading"
              style={{
                fontSize: "var(--text-4xl)",
                marginBottom: "var(--space-6)",
              }}
            >
              Join Our Community
            </h2>
            <p
              style={{
                color: "var(--color-text-secondary)",
                marginBottom: "var(--space-10)",
                fontSize: "var(--text-lg)",
              }}
            >
              A community of learners, researchers, and practitioners building
              the future together.
            </p>
            <div
              style={{
                display: "flex",
                gap: "var(--space-4)",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <Link href="/register" className="btn btn-gold">
                Begin Your Journey
              </Link>
              <Link href="/missions" className="btn btn-secondary">
                Explore Missions
              </Link>
            </div>
          </TextReveal>
        </div>
      </section>
    </div>
  );
}
