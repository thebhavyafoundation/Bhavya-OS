"use client";

/**
 * Lesson one-way travel — Clief Notes pattern with Bhavya deviations:
 * sticky bottom bar (fixes Clief's top-only Next gap) with
 * "← Saare lessons", labelled manual completion "Ho gaya ✓", and
 * "Agla: 1.3 Title →" naming the destination. No Previous button;
 * review goes through the menu. Viewing never completes a lesson.
 */

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BhavyaIcon } from "@/components/reference/BhavyaIcons";
import { useAuth } from "@/components/AuthProvider";
import type { AddressedLesson } from "@/lib/course-navigation";

export function LessonNav({
  courseId,
  lessonId,
  next,
}: {
  courseId: string;
  lessonId: string;
  next: AddressedLesson | null;
}) {
  const { student, completeLesson } = useAuth();
  const [marked, setMarked] = useState(false);
  const [saving, setSaving] = useState(false);
  const done =
    marked || (student?.lessonsCompleted.includes(lessonId) ?? false);

  async function handleComplete() {
    if (done || saving) return;
    setSaving(true);
    try {
      await completeLesson(lessonId);
      setMarked(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <nav
      aria-label="Lesson navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-primary bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-4xl items-stretch gap-2 px-3 py-2">
        <Link
          href={`/courses/${courseId}`}
          className="inline-flex min-h-12 shrink-0 items-center rounded-lg border border-border-primary px-3 text-sm font-medium text-text-primary transition hover:bg-bg-secondary"
        >
          ← Saare lessons
        </Link>
        <button
          type="button"
          onClick={handleComplete}
          disabled={done || saving}
          aria-pressed={done}
          className={
            done
              ? "inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-100 px-3 text-sm font-semibold text-emerald-800"
              : "inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-600 px-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
          }
        >
          {done ? (
            <BhavyaIcon name="excellence" size={20} />
          ) : (
            <CheckCircle2 aria-hidden className="h-5 w-5" />
          )}
          {done ? "Ho gaya ✓" : saving ? "Save ho raha hai…" : "Ho gaya ✓"}
        </button>
        {next ? (
          <Link
            href={`/courses/${courseId}/lessons/${next.id}`}
            className="inline-flex min-h-12 min-w-0 flex-1 items-center justify-end rounded-lg bg-accent-gold px-3 text-right text-sm font-semibold text-text-primary transition hover:bg-accent-gold/90"
          >
            <span className="truncate">
              Agla: {next.address} {next.title} →
            </span>
          </Link>
        ) : (
          <Link
            href={`/courses/${courseId}`}
            className="inline-flex min-h-12 min-w-0 flex-1 items-center justify-end rounded-lg bg-emerald-600 px-3 text-right text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <span className="truncate">Course khatam — aage kahan? →</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
