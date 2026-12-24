import type { Metadata } from "next";
import Link from "next/link";
import { TreePine, GraduationCap, Landmark, HeartHandshake } from "lucide-react";

export const metadata: Metadata = {
  title: "Support — Bhavya Foundation",
  description:
    "Support Bhavya Foundation: learn with us, volunteer, and help build nature, knowledge, heritage and community for generations.",
};

const ways = [
  {
    icon: GraduationCap,
    title: "Learn",
    description:
      "Start with the AI Institute. Every learner who builds real skill carries the mission forward.",
    href: "/knowledge",
    cta: "Enter Knowledge",
  },
  {
    icon: HeartHandshake,
    title: "Volunteer",
    description:
      "Mentors, builders and community champions — your time and craft build the institution.",
    href: "/volunteer",
    cta: "Volunteer with Bhavya",
  },
  {
    icon: TreePine,
    title: "Restore",
    description:
      "Join the Forest mission: native trees, living ecosystems, and communities that protect them.",
    href: "/forest",
    cta: "Explore Forest",
  },
  {
    icon: Landmark,
    title: "Preserve",
    description:
      "Help document and honour the heritage of the Himalayas for the generations who inherit it.",
    href: "/heritage",
    cta: "Explore Heritage",
  },
];

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-bg-primary">
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold text-accent-gold uppercase tracking-wider mb-3">
            Support Our Mission
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary mb-4">
            Build Bhavya with us
          </h1>
          <p className="text-base text-text-secondary max-w-2xl mx-auto leading-relaxed">
            Bhavya Foundation connects nature, knowledge, heritage and
            community into one living institution. The strongest support
            today is participation — learn, volunteer, and spread the word.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-16">
          {ways.map((item) => (
            <div
              key={item.title}
              className="bg-bg-secondary border border-border-primary rounded-xl p-6 flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-lg bg-accent-gold/10 flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5 text-accent-gold" />
              </div>
              <div>
                <div className="text-lg font-bold text-text-primary">
                  {item.title}
                </div>
                <p className="text-sm text-text-secondary mt-0.5 mb-3">
                  {item.description}
                </p>
                <Link
                  href={item.href}
                  className="text-sm font-semibold text-accent-gold"
                >
                  {item.cta} →
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-bg-secondary border border-accent-gold/20 rounded-xl p-8 text-center">
          <h2 className="text-xl font-bold text-text-primary mb-3">
            Financial support
          </h2>
          <p className="text-sm text-text-secondary mb-6 max-w-lg mx-auto">
            Bhavya Foundation&apos;s formal registration is pending, so we are
            not accepting donations and no tax benefit is available at this
            stage. When the institution is ready to receive contributions,
            this page will say so clearly.
          </p>
          <Link
            href="/volunteer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent-gold text-text-inverse font-semibold text-sm hover:bg-accent-gold-hover transition-colors"
          >
            <HeartHandshake className="w-4 h-4" />
            Volunteer with Bhavya
          </Link>
        </div>
      </section>
    </div>
  );
}
