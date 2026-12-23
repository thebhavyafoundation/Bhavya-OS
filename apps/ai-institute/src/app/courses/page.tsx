import Link from "next/link";
import { loadPublishedCourses } from "@/lib/studio/courses";
import { CourseShelf } from "./course-shelf";

export const metadata = {
  title: "Courses | Bhavya Foundation",
  description:
    "Explore our AI curriculum — from foundations to advanced topics. Learn by building real projects.",
};

export default async function CoursesPage() {
  // Load from SQLite first, fall back to static data
  const courses = await loadPublishedCourses();

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <header className="mb-12">
          <p className="text-sm font-medium tracking-widest text-accent-gold uppercase">
            Curriculum
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-text-primary">
            Courses — Yahan Se Shuru Karo
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-text-primary/70">
            Learn AI from the ground up. Har course ke lessons numbered hain —
            1.1, 1.2, 1.3 — ek ke baad ek, bina bhatke. Card par tap karo, saare
            lessons ka map khul jayega.
          </p>
        </header>

        <CourseShelf courses={courses} />

        <div className="mt-16 rounded-xl border border-border-primary bg-white p-8">
          <h2 className="text-2xl font-bold text-text-primary">
            Learning Path
          </h2>
          <p className="mt-2 text-text-primary/60">
            Follow the recommended sequence for the best learning experience.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {courses.map((course, i) => (
              <div key={course.id} className="flex items-center gap-3">
                <Link
                  href={`/courses/${course.id}`}
                  className="inline-flex min-h-12 items-center rounded-lg bg-bg-tertiary px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-tertiary/80 transition"
                >
                  {course.title}
                </Link>
                {i < courses.length - 1 && (
                  <span className="text-text-primary/30">→</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
