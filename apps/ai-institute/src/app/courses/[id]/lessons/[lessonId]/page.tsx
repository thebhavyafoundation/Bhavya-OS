import Link from "next/link";
import { notFound } from "next/navigation";
import { courses, getLessonById } from "@/data/academy-courses";
import {
  accessTierLabel,
  flattenLessons,
  nextAddressedLesson,
  previousAddressedLesson,
} from "@/lib/course-navigation";
import { LessonNav } from "./lesson-nav";
import {
  getLessonContent,
  getPublishedLessonContent,
} from "@/data/academy-lessons";
import { requireSessionUser } from "@/lib/require-role";
import { ensureEnrolledInCourse } from "@/lib/student-store";
import { getRelationshipsForLesson } from "@/data/source-relationships";
import { sourceBPacks } from "@/data/source-b-registry.generated";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  const { id, lessonId } = await params;
  const result = getLessonById(id, lessonId);
  if (!result) return { title: "Lesson Not Found" };
  const lessonTitle = result.module.lessons[result.lessonIndex].title;
  return {
    title: `${lessonTitle} | ${result.course.title}`,
    description: `Lesson ${result.module.lessons[result.lessonIndex].order} in ${result.module.title}`,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  const { id, lessonId } = await params;

  const user = await requireSessionUser(`/courses/${id}/lessons/${lessonId}`);

  const result = getLessonById(id, lessonId);
  if (!result) notFound();

  // Opening a listed lesson enrols the learner (any authenticated role)
  // and renders the lesson. Previously a non-enrolled tap silently
  // redirected back to the course page, and non-student roles could
  // never enrol at all, so lessons bounced forever (founder feedback
  // 2026-12-23). Enrolment failure must not bounce either: the content
  // is free academy material, enrolment is progress tracking.
  try {
    await ensureEnrolledInCourse(user, id);
  } catch (error) {
    console.error("Auto-enrol failed for lesson open", error);
  }

  const { course, module: mod, lessonIndex } = result;
  const lesson = mod.lessons[lessonIndex];
  const content =
    (await getPublishedLessonContent(lessonId)) || getLessonContent(lessonId);

  // One-way travel (Clief pattern): Menu or Next, no Previous button.
  // Previous is only cross-referenced by number; review goes through
  // the menu. Next crosses module boundaries seamlessly.
  const next = nextAddressedLesson(course, lessonId);
  const prev = previousAddressedLesson(course, lessonId);
  const address = `${mod.order}.${lesson.order}`;
  const crossesModule = next !== null && next.moduleOrder !== mod.order;
  const otherCourses = courses.filter((c) => c.id !== course.id);
  const totalLessons = flattenLessons(course).length;

  const externalRefs = getRelationshipsForLesson(lessonId)
    .map((rel) => ({
      rel,
      pack: sourceBPacks.find((p) => p.slug === rel.packSlug),
    }))
    .filter(
      (e): e is { rel: typeof e.rel; pack: (typeof sourceBPacks)[number] } =>
        Boolean(e.pack),
    );

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="mx-auto max-w-4xl px-6 pt-16 pb-32">
        {/* One-way control row: Saare lessons (menu) | Agla (next).
            No breadcrumb, no Previous — Clief pattern. */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/courses/${course.id}`}
            className="inline-flex min-h-12 items-center text-sm font-medium text-accent-gold hover:underline"
          >
            ← Saare lessons
          </Link>
          {next && (
            <Link
              href={`/courses/${course.id}/lessons/${next.id}`}
              className="inline-flex min-h-12 items-center text-right text-sm font-medium text-accent-gold hover:underline"
            >
              Agla: {next.address} {next.title} →
            </Link>
          )}
        </div>

        {/* Module context */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-text-tertiary/60">
          <span className="rounded-lg bg-bg-tertiary/5 px-4 py-2">
            Module {mod.order}: {mod.title} · Lesson {lesson.order} of{" "}
            {mod.lessons.length}
          </span>
          <span className="rounded-full border border-border-primary px-2.5 py-1">
            {accessTierLabel(course.level)}
          </span>
        </div>

        {/* Lesson title */}
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-text-primary">
          {address} {lesson.title}
        </h1>
        <p className="mt-2 text-sm text-text-primary/50">
          {lesson.duration} minutes · {course.title}
        </p>
        {prev && (
          <p className="mt-2 text-sm text-text-primary/60">
            Pehle wala tha {prev.address} {prev.title} — wapas dekhna ho to
            Saare lessons se chuno. Aage badhna hai to neeche Agla dabao.
          </p>
        )}

        {/* Content */}
        {content ? (
          <article className="mt-10 prose prose-stone max-w-none">
            {/* Reading */}
            <div
              className="lesson-content"
              dangerouslySetInnerHTML={{
                __html: markdownToHtml(content.reading),
              }}
            />

            {/* Key Concepts */}
            {content.keyConcepts.length > 0 && (
              <section className="mt-12">
                <h2 className="text-2xl font-bold text-text-primary">
                  Key Concepts
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {content.keyConcepts.map((concept) => (
                    <div
                      key={concept.term}
                      className="rounded-xl border border-border-primary bg-white p-4"
                    >
                      <h3 className="font-semibold text-text-primary">
                        {concept.term}
                      </h3>
                      <p className="mt-1 text-sm text-text-tertiary/60">
                        {concept.definition}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Examples */}
            {content.examples.length > 0 && (
              <section className="mt-12">
                <h2 className="text-2xl font-bold text-text-primary">
                  Examples
                </h2>
                {content.examples.map((ex) => (
                  <div
                    key={ex.title}
                    className="mt-4 rounded-xl border border-border-primary bg-white p-6"
                  >
                    <h3 className="font-semibold text-text-primary">
                      {ex.title}
                    </h3>
                    {ex.code && (
                      <pre className="mt-3 rounded-lg bg-bg-tertiary/5 p-4 text-sm overflow-x-auto">
                        <code>{ex.code}</code>
                      </pre>
                    )}
                    <p className="mt-3 text-sm text-text-primary/70">
                      {ex.explanation}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {/* Exercises */}
            {content.exercises.length > 0 && (
              <section id="homework" className="mt-12 scroll-mt-24">
                <h2 className="text-2xl font-bold text-text-primary">
                  Homework — karke dekho ({address} ka homework)
                </h2>
                <p className="mt-2 text-sm text-text-primary/60">
                  Khatam karke neeche “Ho gaya ✓” dabao. Check-in thread abhi
                  nahi hai — homework apne paas photo/notes mein rakho.
                </p>
                <div className="mt-4 space-y-4">
                  {content.exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-accent-gold/30 bg-accent-gold/5 p-6"
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-accent-gold/20 px-2.5 py-0.5 text-xs font-medium text-text-tertiary">
                          {ex.type}
                        </span>
                        <h3 className="font-semibold text-text-primary">
                          {ex.title}
                        </h3>
                      </div>
                      <p className="mt-2 text-sm text-text-primary/70">
                        {ex.instructions}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Reflection */}
            <section className="mt-12 rounded-xl border border-border-primary bg-white p-6">
              <h2 className="text-2xl font-bold text-text-primary">Reflect</h2>
              <p className="mt-3 text-text-primary/70">
                {content.reflection.prompt}
              </p>
              {content.reflection.followUp.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {content.reflection.followUp.map((q: string, i: number) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-text-tertiary/60"
                    >
                      <span className="mt-0.5 text-accent-gold">→</span>
                      {q}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </article>
        ) : (
          <div className="mt-10 rounded-xl border border-border-primary bg-white p-8 text-center">
            <p className="text-text-tertiary/60">
              Lesson content is being prepared. Check back soon.
            </p>
          </div>
        )}

        {/* Recommended external resources (Source B references) */}
        {externalRefs.length > 0 && (
          <section className="mt-12 rounded-xl border border-border-primary bg-white p-6">
            <h2 className="text-2xl font-bold text-text-primary">
              Recommended external resources
            </h2>
            <div className="mt-4 space-y-3">
              {externalRefs.map(({ rel, pack }) => (
                <div key={rel.id} className="text-sm">
                  <div className="font-semibold text-text-primary">
                    {pack.title}
                    <span className="ml-2 rounded-full border border-border-primary px-2 py-0.5 text-xs font-normal text-text-secondary">
                      External · {pack.provider}
                    </span>
                  </div>
                  <p className="mt-1 text-text-primary/70">{rel.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-text-secondary">
              Provided by the Raspberry Pi Foundation (“Experience AI”, CC
              BY-NC-ND 4.0). Listed as references — lesson content remains with
              the provider. See the Library for the full collection.
            </p>
          </section>
        )}

        {/* Authored in-text Next: names destination + benefit.
            Course end becomes a routing hub. No Previous button. */}
        {next ? (
          <section className="mt-16 rounded-xl border border-accent-gold/40 bg-accent-gold/5 p-6">
            <h2 className="text-xl font-bold text-text-primary">
              Agla lesson: {next.address} {next.title}
            </h2>
            <p className="mt-2 text-sm text-text-primary/70">
              {crossesModule
                ? `Module ${next.moduleOrder} shuru hota hai — ${next.moduleTitle}. `
                : ""}
              {next.moduleDescription} ({next.duration} min)
            </p>
            {crossesModule && (
              <p className="mt-2 text-sm text-text-primary/70">
                Apni zaroorat se chuno: seedha {next.address} par jaao, ya{" "}
                <Link
                  href={`/courses/${course.id}`}
                  className="font-medium text-accent-gold hover:underline"
                >
                  Saare lessons
                </Link>{" "}
                se koi aur lesson pehle karo.
              </p>
            )}
            <Link
              href={`/courses/${course.id}/lessons/${next.id}`}
              className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-accent-gold px-6 py-3 text-sm font-semibold text-text-primary transition hover:bg-accent-gold/90"
            >
              Agla: {next.address} {next.title} →
            </Link>
          </section>
        ) : (
          <section className="mt-16 rounded-xl border border-emerald-600/30 bg-emerald-50 p-6">
            <h2 className="text-xl font-bold text-text-primary">
              Course khatam — {totalLessons} lessons poore ✓
            </h2>
            <p className="mt-2 text-sm text-text-primary/70">
              Aage kahan jaayein? Apne goal ke hisaab se agla course chuno:
            </p>
            <div className="mt-4 space-y-1">
              {otherCourses.map((other) => (
                <Link
                  key={other.id}
                  href={`/courses/${other.id}`}
                  className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 transition hover:bg-white"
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
            <Link
              href={`/courses/${course.id}`}
              className="mt-4 inline-flex min-h-12 items-center rounded-lg border border-border-primary bg-white px-6 py-3 text-sm font-medium text-text-primary transition hover:bg-bg-secondary"
            >
              ← Saare lessons
            </Link>
          </section>
        )}
      </div>
      <LessonNav courseId={course.id} lessonId={lessonId} next={next} />
    </div>
  );
}

// Simple markdown to HTML converter with XSS protection
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function markdownToHtml(md: string): string {
  return md
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";

      if (trimmed.startsWith("## "))
        return `<h2>${escapeHtml(trimmed.slice(3))}</h2>`;
      if (trimmed.startsWith("### "))
        return `<h3>${escapeHtml(trimmed.slice(4))}</h3>`;

      if (trimmed.startsWith("```")) {
        const code = trimmed.slice(3, -3).replace(/^\w+\n/, "");
        return `<pre><code>${escapeHtml(code)}</code></pre>`;
      }

      if (trimmed.startsWith("- ")) {
        const items = trimmed
          .split("\n")
          .map(
            (l) =>
              `<li>${escapeHtml(l.slice(2)).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}</li>`,
          )
          .join("");
        return `<ul>${items}</ul>`;
      }

      if (/^\d+\./.test(trimmed)) {
        const items = trimmed
          .split("\n")
          .map((l) => {
            const text = escapeHtml(l.replace(/^\d+\.\s*/, "")).replace(
              /\*\*(.*?)\*\*/g,
              "<strong>$1</strong>",
            );
            return `<li>${text}</li>`;
          })
          .join("");
        return `<ol>${items}</ol>`;
      }

      if (trimmed.includes("|") && trimmed.includes("---")) {
        const rows = trimmed.split("\n").filter((r) => !r.match(/^\|[\s-]+\|/));
        if (rows.length > 0) {
          const header = rows[0];
          const body = rows.slice(1);
          const headerCells = header
            .split("|")
            .filter(Boolean)
            .map((c) => `<th>${escapeHtml(c.trim())}</th>`)
            .join("");
          const bodyRows = body
            .map((r) => {
              const cells = r
                .split("|")
                .filter(Boolean)
                .map((c) => `<td>${escapeHtml(c.trim())}</td>`)
                .join("");
              return `<tr>${cells}</tr>`;
            })
            .join("");
          return `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
        }
      }

      return `<p>${escapeHtml(trimmed)
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br/>")}</p>`;
    })
    .join("\n");
}
