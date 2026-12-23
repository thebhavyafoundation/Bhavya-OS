"use client";

/**
 * Course menu — the map. Clief Notes pattern: full page, sections with
 * chevron collapse in place (expanded by default, final routing
 * section collapsed), lessons indented and numbered Module.Lesson in
 * the title, green check on the right when complete, blank when not.
 * Bhavya deviations: progress bar with %, Hinglish labels, 48px rows.
 */

import Link from "next/link";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import type { Course } from "@/data/academy-courses";
import { accessTierLabel, courseProgress } from "@/lib/course-navigation";

export function CourseMenu({
  course,
  otherCourses,
}: {
  course: Course;
  otherCourses: { id: string; title: string; level: Course["level"] }[];
}) {
  const { student, isAuthenticated } = useAuth();
  const completed = new Set(student?.lessonsCompleted ?? []);
  const progress = courseProgress(course, student?.lessonsCompleted ?? []);

  return (
    <div>
      {/* Thin progress bar with % */}
      <div className="mt-8">
        <div className="flex items-center justify-between text-sm text-text-primary/60">
          <span>
            {isAuthenticated
              ? `${progress.done} / ${progress.total} lessons ho gaye`
              : "Sign in karke apna progress dekho"}
          </span>
          <span className="font-semibold text-text-primary">
            {isAuthenticated ? `${progress.percent}%` : "0%"}
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-bg-secondary"
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${course.title} progress`}
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-2xl font-bold text-text-primary">Saare lessons</h2>
        <div className="mt-6 space-y-4">
          {course.modules.map((mod) => (
            <details
              key={mod.id}
              open
              className="group rounded-xl border border-border-primary bg-white"
            >
              <summary className="flex min-h-12 cursor-pointer list-none items-start gap-2 p-5 [&::-webkit-details-marker]:hidden">
                <ChevronDown
                  aria-hidden
                  className="mt-1 h-5 w-5 shrink-0 text-accent-gold transition-transform group-open:rotate-180"
                />
                <span>
                  <span className="block text-xs font-medium text-accent-gold">
                    Module {mod.order}
                  </span>
                  <span className="mt-1 block text-lg font-semibold text-text-primary">
                    {mod.title}
                  </span>
                  <span className="mt-1 block text-sm text-text-tertiary/60">
                    {mod.description}
                  </span>
                </span>
              </summary>

              <div className="space-y-1 px-3 pb-4">
                {mod.lessons.map((lesson) => {
                  const done = completed.has(lesson.id);
                  return (
                    <Link
                      key={lesson.id}
                      href={`/courses/${course.id}/lessons/${lesson.id}`}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-lg px-3 py-2 transition hover:bg-bg-primary"
                    >
                      <span className="text-sm font-medium text-text-primary">
                        {mod.order}.{lesson.order} {lesson.title}
                        <span className="ml-2 text-xs font-normal text-text-primary/40">
                          {lesson.duration} min
                        </span>
                      </span>
                      {done ? (
                        <CheckCircle2
                          aria-label="Ho gaya"
                          className="h-6 w-6 shrink-0 text-emerald-600"
                        />
                      ) : (
                        <span aria-hidden className="h-6 w-6 shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </details>
          ))}

          {/* Final routing section — collapsed by default. */}
          <details className="group rounded-xl border border-border-primary bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 p-5 [&::-webkit-details-marker]:hidden">
              <ChevronDown
                aria-hidden
                className="h-5 w-5 shrink-0 text-accent-gold transition-transform group-open:rotate-180"
              />
              <span className="text-lg font-semibold text-text-primary">
                Aage kahan jaayein? — Where to go next
              </span>
            </summary>
            <div className="space-y-1 px-3 pb-4">
              <p className="px-3 pb-2 text-sm text-text-primary/60">
                Ye course khatam karke, apne goal ke hisaab se agla course
                chuno:
              </p>
              {otherCourses.map((other) => (
                <Link
                  key={other.id}
                  href={`/courses/${other.id}`}
                  className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 transition hover:bg-bg-primary"
                >
                  <span className="text-sm font-medium text-text-primary">
                    {other.title}
                    <span className="ml-2 text-xs font-normal text-text-primary/40">
                      {other.level}
                    </span>
                  </span>
                  <span className="text-xs text-text-secondary">
                    {accessTierLabel(other.level)}
                  </span>
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
