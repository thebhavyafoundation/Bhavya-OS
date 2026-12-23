import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { courses, getCourseById } from "@/data/academy-courses";
import {
  accessTierLabel,
  courseProgress,
  flattenLessons,
  nextAddressedLesson,
} from "@/lib/course-navigation";

const srcRoot = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(srcRoot, p), "utf8");

/**
 * Clief Notes navigation pattern (adopted 2026-12-23): shelf cards with
 * progress, menu as map, Module.Lesson numbering as address, one-way
 * travel (Saare lessons / Agla, no Previous, no breadcrumb), labelled
 * manual completion "Ho gaya ✓" wired to the existing backend.
 */
describe("course navigation helpers", () => {
  it("numbers every academy lesson Module.Lesson across all 10 courses", () => {
    expect(courses).toHaveLength(10);
    let total = 0;
    for (const course of courses) {
      const lessons = flattenLessons(course);
      total += lessons.length;
      for (const lesson of lessons) {
        expect(lesson.address).toBe(
          `${lesson.moduleOrder}.${lesson.lessonOrder}`,
        );
      }
    }
    expect(total).toBe(87);
  });

  it("next crosses the module boundary seamlessly with address + title", () => {
    const course = getCourseById("ai-foundations")!;
    const lessons = flattenLessons(course);
    const lastOfModule1 = lessons.find((l) => l.address === "1.3")!;
    const next = nextAddressedLesson(course, lastOfModule1.id);
    expect(next?.address).toBe("2.1");
    expect(next?.title).toBeTruthy();
  });

  it("final lesson has no next (course-end routing hub instead)", () => {
    const course = getCourseById("ai-foundations")!;
    const lessons = flattenLessons(course);
    expect(
      nextAddressedLesson(course, lessons[lessons.length - 1].id),
    ).toBeNull();
  });

  it("progress percent and resume point at first incomplete", () => {
    const course = getCourseById("ai-foundations")!;
    const lessons = flattenLessons(course);
    const progress = courseProgress(course, [lessons[0].id, lessons[2].id]);
    expect(progress.done).toBe(2);
    expect(progress.percent).toBe(Math.round((2 / lessons.length) * 100));
    expect(progress.resume?.address).toBe("1.2");
    const all = courseProgress(
      course,
      lessons.map((l) => l.id),
    );
    expect(all.percent).toBe(100);
    expect(all.resume).toBeNull();
  });

  it("tier labels are honest: no fake lock while subscription is gated", () => {
    expect(accessTierLabel("advanced")).toContain("abhi free account");
    expect(accessTierLabel("expert")).toContain("subscription baad mein");
    expect(accessTierLabel("foundation")).toContain("Free account");
  });
});

describe("Clief pattern surfaces (source guards)", () => {
  it("lesson page: no Previous, no breadcrumb, Saare lessons + Agla + Ho gaya wiring", () => {
    const page = read("app/courses/[id]/lessons/[lessonId]/page.tsx");
    expect(page).not.toContain("Previous Lesson");
    expect(page).not.toContain("Breadcrumb");
    expect(page).toContain("Saare lessons");
    expect(page).toContain("Agla lesson:");
    expect(page).toContain("Aage kahan jaayein");
    expect(page).toContain("pb-32"); // sticky bar never covers last line
    const nav = read("app/courses/[id]/lessons/[lessonId]/lesson-nav.tsx");
    expect(nav).toContain("Ho gaya ✓");
    expect(nav).toContain("completeLesson(lessonId)");
    expect(nav).toContain("min-h-12");
    expect(nav).not.toContain("Previous Lesson");
  });

  it("shelf: single column, progress bar, resume line", () => {
    const shelf = read("app/courses/course-shelf.tsx");
    expect(shelf).toContain("flex flex-col");
    expect(shelf).toContain('role="progressbar"');
    expect(shelf).toContain("Wahin se shuru karo:");
    expect(shelf).toContain("line-clamp-2");
  });

  it("menu: chevron collapse, numbered rows, green check, routing section", () => {
    const menu = read("app/courses/[id]/course-menu.tsx");
    expect(menu).toContain("<details");
    expect(menu).toContain("ChevronDown");
    expect(menu).toContain("{mod.order}.{lesson.order}");
    expect(menu).toContain("CheckCircle2");
    expect(menu).toContain("Where to go next");
    expect(menu).toContain("min-h-12");
  });

  it("completeLesson is open to canonical roles, other writes stay student-only", () => {
    const route = read("app/api/student/progress/route.ts");
    expect(route).toContain("SELF_PROGRESS_ROLES");
    expect(route).toContain('action === "completeLesson"');
    expect(route).toContain('"admin"');
  });
});
