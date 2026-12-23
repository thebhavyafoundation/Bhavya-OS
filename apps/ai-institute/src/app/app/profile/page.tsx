import type { Metadata } from "next";
import Link from "next/link";
import { User, BookOpen, Flame, Award } from "lucide-react";
import { requireSessionUser } from "@/lib/require-role";
import { getStudentByUserId } from "@/lib/student-store";
import { getRoleLabel, type Role } from "@/lib/roles";
import { ChangePasswordForm } from "./components/ChangePasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile — My Bhavya",
  description: "Your institutional profile at Bhavya Foundation.",
};

/**
 * Founder feedback 2026-12-23: profile on his phone was "reckless".
 * Root causes fixed here:
 * - The layout was a fixed `1fr 2fr` inline grid with no mobile collapse,
 *   so on a phone the identity column was ~97px wide (the 120px avatar
 *   overflowed it) and every card was squeezed into ~198px.
 * - It styled itself with CSS variables that do not exist in the design
 *   system (--bg, --text, --forest, --border, --bg-raised,
 *   --text-secondary), so cards, avatar and role chip rendered
 *   transparent with no borders. Real tokens are --color-* (platform-ui).
 * - py-12 (48px) did not clear the fixed 72px site header, let alone the
 *   floating mobile "My Bhavya" drawer toggle below it, so both sat on
 *   top of the Profile title.
 * Layout is now single-column on phones, two columns from md up, with
 * 44px touch targets and email/name wrapping instead of overflowing.
 */
export default async function ProfilePage() {
  // Server-side session: this page never renders another person's data,
  // and never invents a sample user.
  const user = await requireSessionUser("/app/profile");
  const student = await getStudentByUserId(user.id);

  const initials = user.name
    .split(" ")
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const roleLabel = getRoleLabel([user.role as Role]);
  const interests = student?.interests ?? [];
  const enrolledCount = student?.enrolledCourses.length ?? 0;
  const completedCount = student?.lessonsCompleted.length ?? 0;

  const stats = [
    { label: "Enrolled", value: String(enrolledCount), icon: BookOpen },
    { label: "Completed", value: String(completedCount), icon: Award },
    { label: "Streak", value: `${student?.streak ?? 0}d`, icon: Flame },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      <div className="mx-auto w-full max-w-4xl px-4 pb-12 pt-[calc(var(--header-h)+5rem)] sm:px-6 lg:pt-[calc(var(--header-h)+3rem)]">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
              Profile
            </h1>
            <p className="mt-2 text-base text-[var(--color-text-secondary)] sm:text-lg">
              Your institutional identity at Bhavya Foundation.
            </p>
          </div>
          <Link
            href="/app/learn"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-primary)] px-4 text-sm font-semibold text-[var(--color-text-secondary)]"
          >
            My Learning
          </Link>
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_2fr] md:gap-8">
          <section
            aria-label="Identity"
            className="rounded-[var(--radius-lg)] border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-5 sm:p-6"
          >
            <div
              aria-hidden="true"
              className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--color-brand-forest)] sm:h-24 sm:w-24"
            >
              {initials ? (
                <span className="text-2xl font-extrabold text-[var(--color-brand-ivory)] sm:text-3xl">
                  {initials}
                </span>
              ) : (
                <User size={40} className="text-[var(--color-brand-ivory)]" />
              )}
            </div>

            <h2 className="break-words text-xl font-bold text-[var(--color-text-primary)]">
              {user.name}
            </h2>
            <p className="mb-4 break-all text-sm text-[var(--color-text-secondary)]">
              {user.email}
            </p>

            <span className="inline-flex min-h-[32px] items-center rounded-[var(--radius-sm)] bg-[var(--color-brand-forest)] px-3 text-xs font-semibold text-[var(--color-brand-ivory)]">
              {roleLabel}
            </span>
          </section>

          <div className="flex min-w-0 flex-col gap-6">
            <section
              aria-label="Learning record"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-5 sm:p-6"
            >
              <h3 className="mb-4 text-base font-bold text-[var(--color-text-primary)]">
                Learning record
              </h3>

              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0 text-center">
                    <stat.icon
                      size={20}
                      aria-hidden="true"
                      className="mx-auto mb-2 text-[var(--color-brand-forest)]"
                    />
                    <div className="text-2xl font-extrabold text-[var(--color-text-primary)]">
                      {stat.value}
                    </div>
                    <div className="break-words text-sm text-[var(--color-text-secondary)]">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
              {enrolledCount === 0 && (
                <p className="mt-3 text-center text-sm text-[var(--color-text-secondary)]">
                  No enrollments yet.{" "}
                  <Link
                    href="/courses"
                    className="inline-flex min-h-[44px] items-center font-semibold underline"
                  >
                    Browse courses
                  </Link>
                </p>
              )}
            </section>

            <section
              aria-label="Interests"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-5 sm:p-6"
            >
              <h3 className="mb-4 text-base font-bold text-[var(--color-text-primary)]">
                Interests
              </h3>

              {interests.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {interests.map((interest) => (
                    <span
                      key={interest}
                      className="inline-flex min-h-[32px] items-center rounded-[var(--radius-sm)] bg-[var(--color-bg-secondary)] px-3 text-xs font-medium text-[var(--color-text-secondary)]"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--color-text-secondary)]">
                  No interests recorded yet.{" "}
                  <Link
                    href="/onboarding"
                    className="inline-flex min-h-[44px] items-center font-semibold underline"
                  >
                    Complete onboarding
                  </Link>
                </p>
              )}
            </section>

            <section
              aria-label="Security"
              className="rounded-[var(--radius-lg)] border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-5 sm:p-6"
            >
              <h3 className="mb-4 text-base font-bold text-[var(--color-text-primary)]">
                Security
              </h3>
              <ChangePasswordForm />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
