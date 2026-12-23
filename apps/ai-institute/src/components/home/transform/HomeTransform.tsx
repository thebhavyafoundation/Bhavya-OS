"use client";

/**
 * UI-library transformation, slice 1 (founder directive 2026-12-22).
 *
 * Patterns adapted from free/MIT libraries named in the founder's reel —
 * beUI (micro-interactions), EvilCharts (animated charts), UIArc (dialog /
 * toast), Transitions.dev core (tab/accordion/number-swap motion), Bencho
 * free blocks (swap cards), BoardUI free tier (dashboard cards). No paid
 * code copied (MotionSites / HorizonX / Kobra = inspiration only); no new
 * dependency added — implemented with React + existing tokens.
 *
 * Colour is adaptive, never hardcoded: every surface reads semantic tokens
 * and a per-section `--scene-accent` derived from the section's mission.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./HomeTransform.module.css";

export interface CourseSummary {
  id: string;
  title: string;
  level: string;
  lessons: number;
}

export interface HomeTransformProps {
  courses: CourseSummary[];
  counts: {
    courses: number;
    authoredLessons: number;
    registryModules: number;
    publishedLessons: number;
  };
}

/* ------------------------------------------------------------------ */
/* Bhavya, the robot guide — original code-drawn SVG mascot.           */
/* ------------------------------------------------------------------ */
export function RobotBhavya({ size = 72 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Bhavya, the small robot guide"
      className={styles.robot}
    >
      <line x1="60" y1="8" x2="60" y2="24" stroke="var(--scene-accent, var(--color-brand-gold))" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="8" r="5" fill="var(--color-brand-gold)" />
      <rect x="24" y="24" width="72" height="56" rx="20" fill="var(--color-ivory-50)" stroke="var(--color-forest-700)" strokeWidth="3" />
      <rect x="34" y="36" width="52" height="34" rx="14" fill="var(--color-forest-900)" />
      <circle cx="50" cy="50" r="4.5" fill="var(--scene-accent, var(--color-gold-300))" />
      <circle cx="70" cy="50" r="4.5" fill="var(--scene-accent, var(--color-gold-300))" />
      <path d="M50 62 q10 6 20 0" fill="none" stroke="var(--color-ivory-100)" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 84 h52 l6 22 a6 6 0 0 1 -6 8 h-52 a6 6 0 0 1 -6 -8 z" fill="var(--color-forest-700)" />
      <text x="60" y="104" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--color-brand-gold)">B</text>
      <ellipse cx="60" cy="117" rx="26" ry="3" fill="var(--scene-accent, var(--color-brand-gold))" opacity="0.45" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Sunrise hero: founder panel image, one headline, 2 paths.          */
/* ------------------------------------------------------------------ */
export function CalmHero() {
  const [held, setHeld] = useState(0);
  const timer = useRef<number | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const startHold = () => {
    const began = Date.now();
    timer.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - began) / 900) * 100);
      setHeld(pct);
      if (pct >= 100 && timer.current) {
        window.clearInterval(timer.current);
        window.location.href = "/courses";
      }
    }, 30);
  };
  const endHold = () => {
    if (timer.current) window.clearInterval(timer.current);
    setHeld(0);
  };
  /* Premium depth: pointer tilt on the 3D logo + scroll parallax on the
     ridge background. Disabled for reduced-motion and touch-only devices;
     the static composition is complete without it. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, el.offsetHeight);
        el.style.setProperty("--parallax", `${(y * 0.22).toFixed(1)}px`);
        el.style.setProperty("--parallax-logo", `${(y * -0.08).toFixed(1)}px`);
      });
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--tilt-y", `${(dx * 10).toFixed(2)}deg`);
      el.style.setProperty("--tilt-x", `${(dy * -8).toFixed(2)}deg`);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section ref={heroRef} className={styles.hero} aria-labelledby="hero-heading">
      {/* Generated sunrise ridges from the founder's panel (2026-12-23),
          scene only — official logo lockup composited undistorted above,
          headline/CTAs are real HTML. No white card. */}
      <img
        src="/photography/hero/hero-sunrise-generated.svg"
        alt=""
        aria-hidden="true"
        width={1600}
        height={900}
        className={styles.heroBg}
        fetchPriority="high"
      />
      <div className={styles.heroScrim} aria-hidden="true" />
      <div className={styles.heroGlow} aria-hidden="true" />
      <div className={styles.heroStage}>
        <div className={styles.logo3d} role="img" aria-label="Bhavya Foundation — Nature. Knowledge. Heritage.">
          <img src="/brand/logo-ivory.svg" alt="" aria-hidden="true" width={480} height={470} className={styles.logoLayerBack} />
          <img src="/brand/logo-ivory.svg" alt="" aria-hidden="true" width={480} height={470} className={styles.logoLayerMid} />
          <img src="/brand/logo-ivory.svg" alt="" aria-hidden="true" width={480} height={470} className={styles.logoLayerFront} />
        </div>
      </div>
      <div className={styles.heroInner}>
        <h1 id="hero-heading" className={styles.heroTitle}>
          Knowledge, for every valley.
        </h1>
        <p className={styles.heroSub}>
          Connectivity hai. Kami hai infrastructure ki — devices, labs,
          mentors aur structured learning ki. Bhavya Foundation is building
          that bridge, digitally first. Not yet registered — stated plainly.
        </p>
        <div className={styles.heroCtas}>
          <button
            type="button"
            className={styles.holdButton}
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") window.location.href = "/courses";
            }}
            aria-label="Hold to start learning free, or press Enter"
          >
            <span className={styles.holdFill} style={{ width: `${held}%` }} />
            <span className={styles.holdLabel}>Hold to start learning free</span>
          </button>
          <Link href="#missions" className={styles.outlinePill}>
            Explore the missions
          </Link>
        </div>
        <p className={styles.heroNote}>
          AI seekhna tool se nahi, sahi sawal se shuru hota hai.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* EvilCharts-style animated counts, real + cited.                     */
/* ------------------------------------------------------------------ */
export function AnimatedCounts({ counts }: { counts: HomeTransformProps["counts"] }) {
  const [mode, setMode] = useState<"lessons" | "courses">("lessons");
  const bars =
    mode === "lessons"
      ? [
          { label: "Authored lessons", value: counts.authoredLessons },
          { label: "Registry modules", value: counts.registryModules },
          { label: "Published lessons", value: counts.publishedLessons },
        ]
      : [
          { label: "Academy courses", value: counts.courses },
          { label: "Registry modules", value: counts.registryModules },
          { label: "Published lessons", value: counts.publishedLessons },
        ];
  const max = Math.max(...bars.map((b) => b.value), 1);
  const publishedPct = Math.round(
    (counts.publishedLessons / Math.max(counts.registryModules, 1)) * 100,
  );
  return (
    <section className={styles.section} aria-labelledby="counts-heading" data-scene="knowledge">
      <div className={styles.container}>
        <p className={styles.kicker}>Chapter I · Knowledge — active</p>
        <h2 id="counts-heading" className={styles.heading}>Where we actually stand</h2>
        <div className={styles.chartCard}>
          <div className={styles.tabRow} role="tablist" aria-label="Count view">
            {(["lessons", "courses"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                className={mode === m ? styles.tabActive : styles.tab}
                onClick={() => setMode(m)}
              >
                {m === "lessons" ? "Lessons" : "Courses"}
              </button>
            ))}
          </div>
          <div className={styles.bars}>
            {bars.map((b) => (
              <div key={b.label} className={styles.barRow}>
                <span className={styles.barLabel}>{b.label}</span>
                <span className={styles.barTrack}>
                  <span
                    className={styles.barFill}
                    style={{ width: `${Math.max(4, (b.value / max) * 100)}%` }}
                  />
                </span>
                <span className={styles.barValue} key={`${mode}-${b.label}`}>
                  {b.value}
                </span>
              </div>
            ))}
          </div>
          <p className={styles.source}>
            {counts.publishedLessons} of {counts.registryModules} registry
            modules published ({publishedPct}%). Counts: Bhavya OS catalogue,
            2026. First community lab: planned, not built.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Bencho-style swap cards + Transitions accordion method.             */
/* ------------------------------------------------------------------ */
export function SwapCourses({ courses }: { courses: CourseSummary[] }) {
  const initial = courses.slice(0, 5);
  const [order, setOrder] = useState(initial);
  const [picked, setPicked] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const tap = (index: number) => {
    if (picked === null) {
      setPicked(index);
      return;
    }
    if (picked === index) {
      setPicked(null);
      return;
    }
    const next = [...order];
    const a = next[picked];
    const b = next[index];
    if (!a || !b) return;
    next[picked] = b;
    next[index] = a;
    setOrder(next);
    setToast(`Swapped ${a.title} and ${b.title}`);
    setPicked(null);
  };
  return (
    <section className={styles.section} aria-labelledby="swap-heading" data-scene="knowledge">
      <div className={styles.container}>
        <p className={styles.kicker}>Chapter II · The catalogue</p>
        <h2 id="swap-heading" className={styles.heading}>Arrange your ascent</h2>
        <p className={styles.lede}>
          Tap two course cards to swap them. Real courses, real lesson counts.
        </p>
        <div className={styles.swapRow}>
          {order.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className={picked === i ? styles.swapCardPicked : styles.swapCard}
              onClick={() => tap(i)}
              aria-pressed={picked === i}
            >
              <span className={styles.swapRank}>{i + 1}</span>
              <span className={styles.swapTitle}>{c.title}</span>
              <span className={styles.swapMeta}>
                {c.level} · {c.lessons} lessons
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.resetButton}
          onClick={() => {
            setOrder(initial);
            setPicked(null);
            setToast("Ascent reset");
          }}
        >
          Reset ascent
        </button>
        <p className={styles.toast} role="status" aria-live="polite">{toast}</p>
      </div>
    </section>
  );
}

const METHOD = [
  ["Context", "Pehle samjho: kaam kya hai, kiske liye hai."],
  ["Task", "Phir ek saaf task do — chhota, specific."],
  ["Format", "Output kis shape mein chahiye, pehle batao."],
  ["Check", "Aakhir mein khud check karo. AI galti kar sakta hai."],
] as const;

export function MethodAccordion() {
  const [open, setOpen] = useState(0);
  return (
    <section className={styles.section} aria-labelledby="method-heading" data-scene="ethics">
      <div className={styles.container}>
        <p className={styles.kicker}>Chapter III · The method</p>
        <h2 id="method-heading" className={styles.heading}>
          Context → Task → Format → Check
        </h2>
        <div className={styles.accordion}>
          {METHOD.map(([title, body], i) => (
            <div key={title} className={styles.accItem}>
              <button
                type="button"
                className={styles.accButton}
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <span>{title}</span>
                <span aria-hidden="true">{open === i ? "−" : "+"}</span>
              </button>
              <div className={open === i ? styles.accBodyOpen : styles.accBody}>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* BoardUI-style OS preview + UIArc robot guide dialog.                */
/* ------------------------------------------------------------------ */
const ANSWERS: Record<string, string> = {
  lab: "Pehla lab planned hai, built nahi. Pehle apni community mein, phir panchayat, phir district. Foundation abhi registered bhi nahi hai — sach yahi hai.",
  courses: "Academy mein real courses aur authored lessons hain, registry mein modules catalogued hain, kuch published hain. Numbers upar chart mein source ke saath diye hain.",
  start: "Sahi sawal se shuru karo: Context → Task → Format → Check. Pehla lesson free hai, phone par chalega.",
};

export function OsPreview() {
  const [answer, setAnswer] = useState(
    "Namaste, main Bhavya hoon — chhota robot guide. Kuch poochho.",
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  return (
    <section className={styles.section} aria-labelledby="os-heading" data-scene="os">
      <div className={styles.container}>
        <p className={styles.kicker}>Chapter IV · Inside Bhavya OS</p>
        <h2 id="os-heading" className={styles.heading}>The operating system, honestly</h2>
        <div className={styles.board}>
          <div className={styles.boardCard}>
            <h3>Knowledge</h3>
            <p>Active — digital AI Institute first.</p>
          </div>
          <div className={styles.boardCard}>
            <h3>Forest · Heritage · Community</h3>
            <p>In planning — no field work claimed.</p>
          </div>
          <div className={styles.boardCard}>
            <h3>First community lab</h3>
            <p>Planned, not built. Community first, then panchayats.</p>
          </div>
          <div className={`${styles.boardCard} ${styles.robotCard}`}>
            <RobotBhavya size={64} />
            <p aria-live="polite">{answer}</p>
            <div className={styles.askRow}>
              <button type="button" className={styles.askButton} onClick={() => setAnswer(ANSWERS.lab)}>
                Lab kab khulega?
              </button>
              <button type="button" className={styles.askButton} onClick={() => setAnswer(ANSWERS.courses)}>
                Courses kitne hain?
              </button>
              <button type="button" className={styles.askButton} onClick={() => setAnswer(ANSWERS.start)}>
                Shuru kahan se karun?
              </button>
              <button type="button" className={styles.askButton} onClick={() => setDialogOpen(true)}>
                Meet Bhavya
              </button>
            </div>
          </div>
        </div>
        {dialogOpen && (
          <div className={styles.dialogBackdrop} role="presentation" onClick={() => setDialogOpen(false)}>
            <div
              className={styles.dialog}
              role="dialog"
              aria-modal="true"
              aria-label="Meet Bhavya, the robot guide"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/imagery/robot-bhavya.svg"
                alt="Bhavya, the ivory robot presenter with tree crown and sun halo, at her studio desk"
                style={{ width: "100%", maxHeight: "320px", objectFit: "cover", objectPosition: "top", borderRadius: "16px" }}
                loading="lazy"
              />
              <h3>Meet Bhavya</h3>
              <p>
                A small future robot who presents lessons, points at
                infographics, and always tells the truth about what is built
                and what is planned.
              </p>
              <button type="button" className={styles.resetButton} onClick={() => setDialogOpen(false)} autoFocus>
                Close
              </button>
            </div>
          </div>
        )}
        <p className={styles.source}>
          Interface patterns adapted from free/MIT libraries (beUI,
          EvilCharts, UIArc, Transitions.dev, Bencho, BoardUI); paid
          libraries were inspiration only. No paid code copied.
        </p>
      </div>
    </section>
  );
}
