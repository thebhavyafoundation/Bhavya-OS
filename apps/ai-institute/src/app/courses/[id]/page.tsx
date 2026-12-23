import Link from "next/link";
import { notFound } from "next/navigation";
import {
  loadPublishedCourseById,
  loadPublishedCourses,
  getTotalLessonsAsync,
  getFirstLessonId,
} from "@/lib/studio/courses";
import { accessTierLabel, flattenLessons } from "@/lib/course-navigation";
import { EnrollButton } from "./enroll-button";
import { CourseMenu } from "./course-menu";

const levelColors: Record<string, string> = {
  foundation: "bg-emerald-100 text-emerald-800",
  beginner: "bg-accent-gold/10 text-accent-gold",
  intermediate: "bg-amber-100 text-amber-800",
  advanced: "bg-rose-100 text-rose-800",
  expert: "bg-accent-gold/10 text-accent-gold",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await loadPublishedCourseById(id);
  if (!course) return { title: "Course Not Found" };
  return {
    title: `${course.title} | Bhavya Foundation`,
    description: course.description,
  };
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const course = await loadPublishedCourseById(id);
  if (!course) notFound();

  const totalLessons = await getTotalLessonsAsync(course.id);
  const firstLessonId = await getFirstLessonId(course.id);
  const allCourses = await loadPublishedCourses();
  const otherCourses = allCourses
    .filter((c) => c.id !== course.id)
    .map((c) => ({ id: c.id, title: c.title, level: c.level }));

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Link
          href="/courses"
          className="inline-flex min-h-12 items-center text-sm font-medium text-accent-gold hover:underline"
        >
          ← Saare courses
        </Link>

        <header className="mt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${levelColors[course.level]}`}
            >
              {course.level}
            </span>
            <span className="rounded-full border border-border-primary px-2.5 py-0.5 text-xs text-text-secondary">
              {accessTierLabel(course.level)}
            </span>
            <span className="text-xs text-text-primary/50">
              Grade {course.grade} · {course.domain}
            </span>
          </div>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-text-primary">
            {course.title}
          </h1>

          <p className="mt-4 text-lg text-text-primary/70 max-w-2xl">
            {course.description}
          </p>
        </header>

        <div className="mt-6 flex flex-wrap gap-6 text-sm text-text-tertiary/60">
          <div>
            <span className="font-semibold text-text-primary">
              {course.modules.length}
            </span>{" "}
            modules
          </div>
          <div>
            <span className="font-semibold text-text-primary">
              {totalLessons}
            </span>{" "}
            lessons
          </div>
          <div>
            <span className="font-semibold text-text-primary">
              {Math.round(course.estimatedDuration / 60)}
            </span>{" "}
            hours
          </div>
        </div>

        {firstLessonId && (
          <div className="mt-8">
            <EnrollButton
              courseId={course.id}
              firstLessonId={firstLessonId}
              lessons={flattenLessons(course)}
            />
            <p className="mt-3 text-sm text-text-tertiary/60">
              Free for signed-in learners — tapping any lesson below opens it
              and enrols you automatically.
            </p>
          </div>
        )}

        <CourseMenu course={course} otherCourses={otherCourses} />

        {course.prerequisites.length > 0 && (
          <div className="mt-12 rounded-xl border border-border-primary bg-white p-6">
            <h2 className="text-lg font-semibold text-text-primary">
              Prerequisites — pehle ye karo
            </h2>
            <p className="mt-2 text-sm text-text-tertiary/60">
              Before taking this course, complete:
            </p>
            <ul className="mt-3 space-y-2">
              {course.prerequisites.map((preqId: string) => (
                <li key={preqId}>
                  <Link
                    href={`/courses/${preqId}`}
                    className="inline-flex min-h-12 items-center text-sm font-medium text-accent-gold hover:underline"
                  >
                    {preqId
                      .split("-")
                      .map(
                        (w: string) => w.charAt(0).toUpperCase() + w.slice(1),
                      )
                      .join(" ")}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
