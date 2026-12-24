"use client";

import {
  TreePine,
  Droplets,
  Leaf,
  MapPin,
  ArrowRight,
  Globe,
  Sprout,
  Bird,
} from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { MissionHero, FOREST_FOCUS } from "@/components/reference/ReferenceSections";

const focusAreas = [
  {
    icon: TreePine,
    title: "Ecosystem Restoration",
    desc: "Restoring degraded forests across India through community-led plantation drives and scientific monitoring.",
  },
  {
    icon: Droplets,
    title: "Water Security",
    desc: "Protecting watersheds and river basins through forest cover restoration and sustainable water management.",
  },
  {
    icon: Leaf,
    title: "Biodiversity Conservation",
    desc: "Documenting and protecting native species through field surveys and habitat restoration programs.",
  },
  {
    icon: MapPin,
    title: "GIS Monitoring",
    desc: "Real-time satellite monitoring of forest cover, plantation growth, and ecosystem health.",
  },
];

const initiatives = [
  {
    icon: Sprout,
    title: "Community Plantation Drives",
    desc: "Engaging local communities in large-scale tree planting across degraded landscapes.",
  },
  {
    icon: Globe,
    title: "Watershed Protection",
    desc: "Restoring forest cover in critical watershed areas to ensure water security for downstream communities.",
  },
  {
    icon: Bird,
    title: "Wildlife Habitat Corridors",
    desc: "Creating connected habitats for wildlife through strategic reforestation of migration routes.",
  },
];

export default function ForestPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Hero */}
      <MissionHero
        title="Forest"
        headline="Restoring ecosystems. Securing the future."
        sub="We protect, restore and regenerate forests, watersheds and biodiversity for generations to come — community-led, honestly reported, first sites planned."
        photo="/photography/founder/forest-deodar-stream.svg"
        photoAlt="Illustrative image of a stream through a deodar forest"
        ctaLabel="Explore Forest Mission"
        ctaHref="/missions/forest"
        focusTitle="Our Focus Areas"
        focus={FOREST_FOCUS}
      />

      {/* Focus Areas */}
      <section style={{ padding: "var(--space-24) 0" }}>
        <div className="container">
          <span className="editorial-label">What We Do</span>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 400,
              marginTop: "var(--space-4)",
            }}
          >
            Our Forest Initiatives
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "var(--space-6)",
              marginTop: "var(--space-12)",
            }}
          >
            {focusAreas.map((area, i) => (
              <Reveal
                key={area.title}
                variant="slide-up"
                delay={i * 0.1}
                distance={30}
              >
                <div
                  className="bg-bg-secondary border border-border-primary rounded-xl"
                  style={{
                    padding: "var(--space-8)",
                    borderRadius: "var(--radius-lg)",
                  }}
                >
                  <area.icon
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
                    {area.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-secondary)",
                      lineHeight: 1.7,
                    }}
                  >
                    {area.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Active Initiatives */}
      <section
        style={{
          padding: "var(--space-24) 0",
          background: "var(--color-ivory-200)",
        }}
      >
        <div className="container">
          <span className="editorial-label">Active Initiatives</span>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 400,
              marginTop: "var(--space-4)",
            }}
          >
            On the Ground
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "var(--space-6)",
              marginTop: "var(--space-12)",
            }}
          >
            {initiatives.map((init, i) => (
              <Reveal
                key={init.title}
                variant="slide-up"
                delay={i * 0.1}
                distance={30}
              >
                <div
                  style={{
                    background: "var(--color-bg-primary)",
                    borderRadius: "var(--radius-lg)",
                    padding: "var(--space-8)",
                    border: "1px solid var(--color-border-primary)",
                  }}
                >
                  <init.icon
                    size={28}
                    style={{
                      color: "var(--color-brand-forest)",
                      marginBottom: "var(--space-4)",
                    }}
                  />
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "var(--text-lg)",
                      fontWeight: 400,
                      marginBottom: "var(--space-3)",
                    }}
                  >
                    {init.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "var(--text-sm)",
                      color: "var(--color-text-secondary)",
                      lineHeight: 1.7,
                    }}
                  >
                    {init.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        style={{
          padding: "var(--space-24) 0",
          background:
            "linear-gradient(160deg, var(--color-forest-950) 0%, var(--color-forest-800) 100%)",
          textAlign: "center",
          color: "var(--color-text-inverse)",
        }}
      >
        <div className="container">
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 400,
              marginBottom: "var(--space-6)",
            }}
          >
            Join the Forest Mission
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
            Volunteer for plantation drives, monitor forest health, or support
            ecosystem restoration.
          </p>
          <a href="/app" className="btn btn-gold">
            Get Involved
            <ArrowRight size={16} />
          </a>
        </div>
      </section>
    </div>
  );
}
