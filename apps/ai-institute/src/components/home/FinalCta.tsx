import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

/**
 * Final CTA — ivory closer. One clear invitation.
 */
export function FinalCta() {
  return (
    <section
      aria-label="Join the journey"
      style={{
        backgroundImage:
          "linear-gradient(rgba(7,28,22,0.62), rgba(7,28,22,0.72)), url(/brand/imagery/seedling.svg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div
        className="container"
        style={{
          paddingTop: "var(--space-24)",
          paddingBottom: "var(--space-24)",
        }}
      >
        <ScrollReveal>
          <div className="home-final">
            <span className="editorial-label">Invitation</span>
            <h2 className="home-final-title" style={{ color: "var(--color-brand-ivory)" }}>
              A kinder, more resilient India is possible.
            </h2>
            <p
              className="editorial-lead"
              style={{ maxWidth: "560px", margin: "0 auto", color: "rgba(247,244,236,0.88)" }}
            >
              Volunteer, partner, research, or support the work — there is a
              place for you in what lasts.
            </p>
            <Link href="/get-involved" className="btn btn-gold">
              Join the journey <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
