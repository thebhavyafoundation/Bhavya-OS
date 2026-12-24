"use client";

/**
 * Reference design lock (founder directive 2026-12-23 17:00 IST).
 * Image 1 is the main reference — hero and mission sections follow it
 * exactly; do not drift. See docs BHAVYA_REFERENCE_DESIGN_LOCK.md.
 *
 * Truth overrides vs the reference artwork: no invented impact stats
 * (hectares / trees / water bodies), commitment tense for planned work,
 * Support Us routes to the honest support page (not yet registered).
 * Images persist after arrival: no reveal/parallax fade to invisible.
 */
import { useEffect, useRef } from "react";
import Link from "next/link";
import styles from "./ReferenceSections.module.css";
import { BhavyaIcon, type BhavyaIconName } from "./BhavyaIcons";

/* Subtle parallax on the background only; copy never moves or fades.
   Reduced-motion: fully static. */
function useParallax<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, el.offsetHeight);
        el.style.setProperty("--parallax", `${(y * 0.14).toFixed(1)}px`);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--mx", x.toFixed(3));
      el.style.setProperty("--my", y.toFixed(3));
    };
    el.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(raf);
    };
  }, []);
  return ref;
}

const PILLARS: {
  icon: BhavyaIconName;
  name: string;
  line: string;
  href: string;
}[] = [
  {
    icon: "forest",
    name: "FOREST",
    line: "Restoring ecosystems for a living future",
    href: "/forest",
  },
  {
    icon: "knowledge",
    name: "KNOWLEDGE",
    line: "Advancing education and research",
    href: "/knowledge",
  },
  {
    icon: "heritage",
    name: "HERITAGE",
    line: "Preserving traditions and culture",
    href: "/heritage",
  },
  {
    icon: "community",
    name: "COMMUNITY",
    line: "Empowering people and partnerships",
    href: "/community",
  },
];

/** Homepage hero — Image 1 top-left panel, exactly. */
export function ReferenceHero() {
  const ref = useParallax<HTMLElement>();
  return (
    <section ref={ref} className={styles.hero} aria-labelledby="hero-heading">
      <img
        src="/photography/hero/hero-sunset-peak.svg"
        alt=""
        aria-hidden="true"
        width={1600}
        height={900}
        className={styles.heroBg}
        fetchPriority="high"
      />
      <div className={styles.heroScrim} aria-hidden="true" />
      <div className={styles.sunGlow} aria-hidden="true" />
      <div className={styles.sunRays} aria-hidden="true" />
      <div className={styles.mist} aria-hidden="true" />
      <div className={styles.mistFar} aria-hidden="true" />
      <div className={styles.birds} aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <div className={styles.leaves} aria-hidden="true">
        <span /><span /><span /><span /><span /><span /><span /><span />
      </div>
      <svg className={styles.ridgeFar} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,220 L0,150 L180,90 L340,140 L520,70 L700,130 L880,60 L1060,120 L1240,80 L1440,140 L1440,220 Z" fill="currentColor" />
      </svg>
      <svg className={styles.ridgeNear} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,220 L0,180 L220,120 L430,170 L650,105 L870,165 L1090,115 L1280,160 L1440,125 L1440,220 Z" fill="currentColor" />
      </svg>
      <div className={styles.logo3d} role="img" aria-label="Bhavya Foundation — Nature. Knowledge. Heritage.">
        <img src="/brand/logo-official.svg" alt="" aria-hidden="true" width={240} height={235} className={styles.logoDepth} />
        <img src="/brand/logo-official.svg" alt="" aria-hidden="true" width={240} height={235} className={styles.logoDepth2} />
        <img src="/brand/logo-official.svg" alt="" aria-hidden="true" width={240} height={235} className={styles.logoFace} />
      </div>
      <div className={styles.heroInner}>
        <h1 id="hero-heading" className={styles.heroTitle}>
          Building for
          <br />
          <em>Generations.</em>
        </h1>
        <p className={styles.heroSub}>
          Bhavya Foundation is building an ecosystem where nature thrives,
          knowledge is accessible, heritage is preserved, and communities
          flourish together.
        </p>
        <p className={styles.heroTruth}>Not yet registered — stated plainly.</p>
        <div className={styles.heroCtas}>
          <Link href="#missions" prefetch={false} className={styles.goldButton}>
            Explore Bhavya
          </Link>
          <Link href="/knowledge" prefetch={false} className={styles.outlineButton}>
            Enter Knowledge
          </Link>
        </div>
      </div>
      <nav className={styles.pillarBar} aria-label="Our four pillars">
        {PILLARS.map((p) => (
          <Link key={p.name} href={p.href} prefetch={false} className={styles.pillar}>
            <BhavyaIcon name={p.icon} size={26} />
            <span className={styles.pillarName}>{p.name}</span>
            <span className={styles.pillarLine}>{p.line}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

export interface MissionHeroProps {
  title: string;
  headline: string;
  sub: string;
  photo: string;
  photoAlt: string;
  ctaLabel: string;
  ctaHref: string;
  focusTitle: string;
  focus: readonly { icon: BhavyaIconName; label: string }[];
}

/** Mission page hero — Image 1 pillar panels, exactly. */
export function MissionHero(props: MissionHeroProps) {
  const ref = useParallax<HTMLElement>();
  return (
    <>
      <section
        ref={ref}
        className={`mission-hero ${styles.missionHero}`}
        aria-labelledby="mission-heading"
      >
        <img
          src={props.photo}
          alt=""
          aria-hidden="true"
          width={1600}
          height={1000}
          className={styles.missionBg}
          fetchPriority="high"
        />
        <div className={styles.missionScrim} aria-hidden="true" />
        <div className={styles.mist} aria-hidden="true" />
        <div className={styles.missionInner}>
          <span
            className={styles.kicker}
            style={{ color: "var(--color-gold-200)" }}
          >
            OUR PILLAR
          </span>
          <h1 id="mission-heading" className={styles.missionTitle}>
            {props.title}
          </h1>
          <p className={styles.missionHeadline}>{props.headline}</p>
          <p className={styles.missionSub}>{props.sub}</p>
          <Link href={props.ctaHref} prefetch={false} className={styles.goldButton}>
            {props.ctaLabel}
          </Link>
        </div>
      </section>
      <section className={styles.focusBand} aria-label={props.focusTitle}>
        <svg
          className={styles.tornEdge}
          viewBox="0 0 1440 42"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,42 L0,26 L90,18 L190,28 L300,14 L420,24 L540,12 L660,22 L780,10 L900,20 L1020,12 L1140,24 L1260,14 L1360,22 L1440,16 L1440,42 Z"
            fill="currentColor"
          />
        </svg>
        <h2 className={styles.focusTitle}>{props.focusTitle}</h2>
        <ul className={styles.focusRow}>
          {props.focus.map((f, i) => (
            <li key={f.label} className={styles.focusItem} style={{ animationDelay: `${i * 90}ms` }}>
              <BhavyaIcon name={f.icon} size={24} />
              <span>{f.label}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export const FOREST_FOCUS = [
  { icon: "agriculture", label: "Reforestation" },
  { icon: "water", label: "Water Security" },
  { icon: "stewardship", label: "Wildlife Protection" },
  { icon: "stewardship", label: "Sustainable Living" },
  { icon: "mountains", label: "Climate Action" },
] as const;

export const KNOWLEDGE_FOCUS = [
  { icon: "education", label: "Academy" },
  { icon: "aiLab", label: "AI Institute" },
  { icon: "library", label: "Library" },
  { icon: "research", label: "Research" },
  { icon: "learn", label: "Courses" },
] as const;

export const HERITAGE_FOCUS = [
  { icon: "temple", label: "Monuments" },
  { icon: "innovation", label: "Arts & Culture" },
  { icon: "library", label: "Archives" },
  { icon: "mountains", label: "Living Traditions" },
  { icon: "education", label: "Cultural Education" },
] as const;

export const COMMUNITY_FOCUS = [
  { icon: "volunteers", label: "Volunteers" },
  { icon: "community", label: "Community Projects" },
  { icon: "youth", label: "Youth Programs" },
  { icon: "service", label: "Partnerships" },
  { icon: "community", label: "Events" },
] as const;
