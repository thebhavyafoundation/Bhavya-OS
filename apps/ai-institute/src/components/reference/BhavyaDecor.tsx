/**
 * Decorative system from the founder design sheet (2026-12-23):
 * section dividers (ridge / sunrise / tree), background patterns
 * (leaf / contour / trees / mountains), spot medallions
 * (books / globe / temple / family) and the sunrise loading mark.
 * Icons and functions only — no statistics from the sheet.
 * All decorative: aria-hidden, reduced-motion static.
 */
import { Globe } from "lucide-react";
import { BhavyaIcon, type BhavyaIconName } from "./BhavyaIcons";
import styles from "./BhavyaDecor.module.css";

export function SectionDivider({
  variant = "ridge",
}: {
  variant?: "ridge" | "sunrise" | "tree";
}) {
  return (
    <div className={styles.divider} data-variant={variant} aria-hidden="true">
      <span className={styles.rule} />
      {variant === "ridge" && (
        <svg viewBox="0 0 220 36" className={styles.dividerArt}>
          <path d="M0 36 L40 14 L75 26 L115 6 L155 24 L185 12 L220 36 Z" fill="currentColor" opacity="0.55" />
          <path d="M0 36 L55 20 L105 30 L150 16 L220 36 Z" fill="currentColor" />
        </svg>
      )}
      {variant === "sunrise" && (
        <svg viewBox="0 0 220 36" className={styles.dividerArt}>
          <circle cx="110" cy="26" r="11" fill="var(--color-accent-gold, #c9a227)" />
          <path d="M20 32 Q55 24 90 32 T160 32 T220 32" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M0 36 Q35 28 70 36 T140 36 T220 36" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
        </svg>
      )}
      {variant === "tree" && (
        <span className={styles.dividerTree}>
          <BhavyaIcon name="forest" size={30} />
        </span>
      )}
      <span className={styles.rule} />
    </div>
  );
}

const PATTERNS = {
  leaf: "M10 30 Q30 5 50 30 Q30 55 10 30 M30 12 L30 48",
  contour: "M0 15 Q25 5 50 15 T100 15 M0 30 Q25 20 50 30 T100 30 M0 45 Q25 35 50 45 T100 45",
  trees: "M25 45 L25 30 M15 32 L25 12 L35 32 M75 45 L75 30 M65 32 L75 12 L85 32",
  mountains: "M0 45 L30 15 L50 32 L70 10 L100 45",
} as const;

export function PatternBand({
  pattern = "contour",
}: {
  pattern?: keyof typeof PATTERNS;
}) {
  return (
    <div className={styles.patternBand} data-pattern={pattern} aria-hidden="true">
      <svg width="100%" height="56" aria-hidden="true">
        <defs>
          <pattern id={`bhavya-pattern-${pattern}`} width="100" height="56" patternUnits="userSpaceOnUse">
            <path d={PATTERNS[pattern]} fill="none" stroke="currentColor" strokeWidth="1.2" />
          </pattern>
        </defs>
        <rect width="100%" height="56" fill={`url(#bhavya-pattern-${pattern})`} />
      </svg>
    </div>
  );
}

const SPOTS: { icon: BhavyaIconName | "globe"; label: string }[] = [
  { icon: "library", label: "Books" },
  { icon: "globe", label: "Globe" },
  { icon: "temple", label: "Temple" },
  { icon: "community", label: "Family" },
];

/** Spot medallions from the sheet, as honest line-icon spots. */
export function SpotMedallions() {
  return (
    <ul className={styles.spots} aria-label="Nature, knowledge, heritage, community">
      {SPOTS.map((s) => (
        <li key={s.label} className={styles.spot}>
          {s.icon === "globe" ? (
            <Globe size={30} strokeWidth={1.4} aria-hidden="true" />
          ) : (
            <BhavyaIcon name={s.icon} size={30} />
          )}
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Sunrise-over-ridges loading mark; waves drift, static if reduced-motion. */
export function BhavyaLoadingMark({ label = "Loading" }: { label?: string }) {
  return (
    <div className={styles.loading} role="status" aria-label={label}>
      <svg viewBox="0 0 220 90" className={styles.loadingArt} aria-hidden="true">
        <circle cx="110" cy="52" r="17" fill="var(--color-accent-gold, #c9a227)" className={styles.loadingSun} />
        <path d="M0 90 L45 52 L85 72 L125 44 L165 68 L220 90 Z" fill="currentColor" opacity="0.75" />
        <path d="M0 90 L60 64 L115 80 L170 60 L220 90 Z" fill="currentColor" />
        <path d="M15 84 Q45 77 75 84 T135 84 T205 84" fill="none" stroke="var(--color-accent-gold, #c9a227)" strokeWidth="1.8" className={styles.loadingWaves} />
      </svg>
      <span className={styles.loadingLabel}>{label}…</span>
    </div>
  );
}
