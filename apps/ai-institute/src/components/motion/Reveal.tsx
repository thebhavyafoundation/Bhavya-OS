"use client";

import { useRef, useState, useEffect, useMemo, type ReactNode } from "react";
import { motion, useInView, type Variant } from "framer-motion";

interface RevealProps {
  children: ReactNode;
  variant?:
    | "fade"
    | "slide-up"
    | "slide-down"
    | "slide-left"
    | "slide-right"
    | "scale"
    | "blur";
  delay?: number;
  duration?: number;
  distance?: number;
  once?: boolean;
  className?: string;
}

const variants: Record<string, { hidden: Variant; visible: Variant }> = {
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  "slide-up": {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0 },
  },
  "slide-down": {
    hidden: { opacity: 0, y: -60 },
    visible: { opacity: 1, y: 0 },
  },
  "slide-left": {
    hidden: { opacity: 0, x: 60 },
    visible: { opacity: 1, x: 0 },
  },
  "slide-right": {
    hidden: { opacity: 0, x: -60 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1 },
  },
  blur: {
    hidden: { opacity: 0, filter: "blur(8px)" },
    visible: { opacity: 1, filter: "blur(0px)" },
  },
};

function getPrefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Reveal({
  children,
  variant = "slide-up",
  delay = 0,
  duration = 0.6,
  distance,
  once = true,
  className,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, margin: "0px" });
  const [mounted, setMounted] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const [failsafeVisible, setFailsafeVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    setPrefersReducedMotion(getPrefersReducedMotion());
    // Failsafe (founder smoke test 2026-12-23): headings above the fold
    // stayed invisible when the reveal never fired. Content must never
    // depend on an animation completing — force visible after 1.2s.
    const timer = setTimeout(() => setFailsafeVisible(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const selected = variants[variant];

  const hidden = useMemo(() => {
    const h = { ...selected.hidden };
    if (distance !== undefined) {
      if ("y" in h) h.y = distance;
      if ("x" in h) h.x = distance;
    }
    return h;
  }, [selected, distance]);

  const visible = useMemo(() => {
    return { ...selected.visible };
  }, [selected]);

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial={hidden}
      animate={failsafeVisible || (mounted && isInView) ? visible : hidden}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
