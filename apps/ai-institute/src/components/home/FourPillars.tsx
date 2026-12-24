"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BhavyaIcon, type BhavyaIconName } from "@/components/reference/BhavyaIcons";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { TextReveal } from "@/components/motion/TextReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { PILLARS } from "@/data/home-v2";

const LazyMistScene = dynamic(() => import("@/components/three/MistScene"), {
  ssr: false,
  loading: () => null,
});

/* Founder sheet mission icons: tree / brain / temple / people. */
const iconMap: Record<string, BhavyaIconName> = {
  forest: "forest",
  knowledge: "knowledge",
  heritage: "heritage",
  community: "community",
};

/* Himachal imagery, placed by meaning (founder feedback 2026-12-24):
   AI-generated illustrative scenes of rural Himachal Pradesh — not
   photographs of real Bhavya events or learners. */
const pillarPhoto: Record<string, { src: string; alt: string }> = {
  forest: { src: "/brand/imagery/forest-himachal.svg", alt: "Illustrative image: a stream through deodar forest in Himachal Pradesh" },
  knowledge: { src: "/brand/imagery/knowledge-student.svg", alt: "A student learning on a laptop in warm light" },
  heritage: { src: "/brand/imagery/heritage-himachal.svg", alt: "Illustrative image: a stone-and-slate Himachal temple in the hills" },
  community: { src: "/brand/imagery/community-himachal.svg", alt: "Illustrative image: a teacher and children learning together in a rural Himachal village" },
};

const accentVar: Record<string, string> = {
  forest: "var(--color-forest-500)",
  knowledge: "var(--color-accent-gold)",
  heritage: "var(--color-accent-earth)",
  community: "var(--color-brand-sage)",
};

/**
 * Four pillars — dark mission grid. The `data-mist-slot` div is filled
 * by the lazy MistScene in T8 (D8); inert until then.
 */
export function FourPillars() {
  // TiltCard renders motion.div when motion is enabled but a plain div
  // under prefers-reduced-motion — swapping only after hydration keeps
  // SSR and the first client render identical (avoids React #418).
  const [tiltReady, setTiltReady] = useState(false);
  useEffect(() => setTiltReady(true), []);

  return (
    <section
      className="scene scene-dark home-pillars"
      id="pillars"
      aria-label="Our four missions"
    >
      <div className="home-mist-slot" data-mist-slot aria-hidden="true">
        <LazyMistScene />
      </div>
      <div className="container">
        <TextReveal>
          <div style={{ textAlign: "center" }}>
            <span className="dark-label">Our missions</span>
            <h2
              className="dark-heading"
              style={{ marginTop: "var(--space-4)" }}
            >
              Four pillars. A lasting tomorrow.
            </h2>
            <p
              className="dark-desc"
              style={{
                marginTop: "var(--space-4)",
                maxWidth: "640px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            >
              Different paths. A shared purpose.
            </p>
          </div>
        </TextReveal>

        <div className="home-pillar-grid">
          {PILLARS.map((p, i) => {
            const iconName = iconMap[p.id];
            const card = (
              <a href={p.href} className="home-pillar-card">
                <img
                  src={pillarPhoto[p.id].src}
                  alt={pillarPhoto[p.id].alt}
                  className="home-pillar-photo"
                  loading="lazy"
                />
                <span
                  className="home-pillar-icon"
                  style={{
                    background: `color-mix(in srgb, ${accentVar[p.accent]} 22%, transparent)`,
                    color: accentVar[p.accent],
                  }}
                  aria-hidden="true"
                >
                  <BhavyaIcon name={iconName} size={22} />
                </span>
                <span className="home-pillar-name">{p.name}</span>
                <span className="home-pillar-blurb">{p.blurb}</span>
                <span className="home-pillar-cta">
                  Explore <ArrowRight size={13} aria-hidden="true" />
                </span>
              </a>
            );
            return (
              <ScrollReveal key={p.id} direction="up" delay={i * 0.08}>
                {tiltReady ? (
                  <TiltCard intensity={6} className="home-pillar-tilt">
                    {card}
                  </TiltCard>
                ) : (
                  <div className="home-pillar-tilt">{card}</div>
                )}
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
