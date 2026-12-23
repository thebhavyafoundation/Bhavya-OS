"use client";

/**
 * Classroom shelf — Clief Notes pattern: single column of course cards,
 * cover + title + two-line promise + progress bar with % inside the
 * card, whole card taps through to the course menu. Bhavya deviation:
 * a Continue/resume line ("Wahin se shuru karo: 1.3") so learners on
 * shared devices do not have to scan checks to resume.
 */

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import type { Course } from "@/data/academy-courses";
import {
  accessTierLabel,
  courseCover,
  courseProgress,
} from "@/lib/course-navigation";

const levelColors: Record<string, string> = {
  foundation: "bg-emerald-100 text-emerald-800",
  beginner: "bg-accent-gold/10 text-accent-gold",
  intermediate: "bg-amber-100 text-amber-800",
  advanced: "bg-rose-100 text-rose-800",
  expert: "bg-forest/10 text-forest",
};

export function CourseShelf({ courses }: { courses: Course[] }) {
  const { student, isAuthenticated } = useAuth();
  const completed = student?.lessonsCompleted ?? [];

  return (
    <div className="flex flex-col gap-5">
      {courses.map((course) => {
        const cover = courseCover(course.id);
        const progress = courseProgress(course, completed);
        const resume = progress.resume;
        return (
          <article
            key={course.id}
            className="group relative overflow-hidden rounded-xl border border-border-primary bg-white shadow-sm transition hover:shadow-md"
          >
            {/* Whole card taps to the course menu (stretched link). */}
            <Link
              href={`/courses/${course.id}`}
              aria-label={`${course.title} — saare lessons dekho`}
              className="absolute inset-0 z-0"
            />
            <div className="pointer-events-none relative flex flex-col sm:flex-row">
              <img
                src={cover.src}
                alt={cover.alt}
                loading="lazy"
                className="h-44 w-full object-cover sm:h-auto sm:w-56 sm:shrink-0"
              />
              <div className="min-w-0 flex-1 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${levelColors[course.level] ?? ""}`}
                  >
                    {course.level}
                  </span>
                  <span className="rounded-full border border-border-primary px-2.5 py-0.5 text-xs text-text-secondary">
                    {accessTierLabel(course.level)}
                  </span>
                </div>

                <h2 className="mt-3 text-xl font-semibold text-text-primary transition-colors group-hover:text-accent-gold">
                  {course.title}
                </h2>
                <p className="mt-1 text-sm text-text-primary/60 line-clamp-2">
                  {course.description}
                </p>

                <div className="mt-3 flex items-center gap-4 text-xs text-text-primary/50">
                  <span>{course.modules.length} modules</span>
                  <span>{progress.total} lessons</span>
                  <span>
                    {Math.round(course.estimatedDuration / 60)}h total
                  </span>
                </div>

                {/* Progress bar with % inside the card. */}
                <div
                  className="mt-4 h-6 overflow-hidden rounded-full bg-bg-secondary"
                  role="progressbar"
                  aria-valuenow={progress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${course.title} progress`}
                >
                  <div
                    className="flex h-full min-w-12 items-center rounded-full bg-emerald-600 px-2 text-xs font-semibold text-white transition-all"
                    style={{ width: `${Math.max(progress.percent, 8)}%` }}
                  >
                    {isAuthenticated ? `${progress.percent}%` : "0%"}
                  </div>
                </div>

                <div className="pointer-events-auto relative z-10 mt-3 flex min-h-12 flex-wrap items-center gap-3">
                  {isAuthenticated && resume ? (
                    <Link
                      href={`/courses/${course.id}/lessons/${resume.id}`}
                      className="inline-flex min-h-12 items-center rounded-lg bg-accent-gold px-4 py-2 text-sm font-medium text-text-primary transition hover:bg-accent-gold/90"
                    >
                      {progress.done > 0
                        ? `Wahin se shuru karo: ${resume.address} ${resume.title} →`
                        : `Shuru karo: ${resume.address} ${resume.title} →`}
                    </Link>
                  ) : isAuthenticated && !resume ? (
                    <span className="text-sm font-medium text-emerald-700">
                      Course poora ho gaya ✓
                    </span>
                  ) : (
                    <span className="text-sm text-text-primary/60">
                      Sign in karke progress yahin dikhega — tap karke saare
                      lessons dekho.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
