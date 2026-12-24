/**
 * Clief Notes navigation pattern, Bhavya adaptation (adopted 2026-12-23).
 * Pure helpers shared by the course shelf, course menu and lesson page.
 * Spec: BHAVYA_LESSON_NAVIGATION_PATTERN.md (workspace docs).
 *
 * Numbering is the address: every lesson is "Module.Lesson" (e.g. 1.2),
 * quotable in check-ins and WhatsApp homework replies.
 */

import type { Course, CourseLevel } from "@/data/academy-courses";

export interface AddressedLesson {
  id: string;
  title: string;
  duration: number;
  moduleOrder: number;
  moduleTitle: string;
  moduleDescription: string;
  lessonOrder: number;
  /** "1.2" — Module.Lesson address. */
  address: string;
}

export function flattenLessons(course: Course): AddressedLesson[] {
  return course.modules.flatMap((mod) =>
    mod.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      duration: lesson.duration,
      moduleOrder: mod.order,
      moduleTitle: mod.title,
      moduleDescription: mod.description,
      lessonOrder: lesson.order,
      address: `${mod.order}.${lesson.order}`,
    })),
  );
}

export interface CourseProgress {
  done: number;
  total: number;
  percent: number;
  /** First incomplete lesson — the resume target. Null when all done. */
  resume: AddressedLesson | null;
}

export function courseProgress(
  course: Course,
  lessonsCompleted: readonly string[],
): CourseProgress {
  const lessons = flattenLessons(course);
  const completed = new Set(lessonsCompleted);
  const done = lessons.filter((l) => completed.has(l.id)).length;
  return {
    done,
    total: lessons.length,
    percent:
      lessons.length === 0 ? 0 : Math.round((done / lessons.length) * 100),
    resume: lessons.find((l) => !completed.has(l.id)) ?? null,
  };
}

/** Next lesson in one-way travel; crosses module boundaries seamlessly. */
export function nextAddressedLesson(
  course: Course,
  lessonId: string,
): AddressedLesson | null {
  const lessons = flattenLessons(course);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx === -1 || idx === lessons.length - 1) return null;
  return lessons[idx + 1];
}

export function previousAddressedLesson(
  course: Course,
  lessonId: string,
): AddressedLesson | null {
  const lessons = flattenLessons(course);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return null;
  return lessons[idx - 1];
}

/**
 * Access-tier label shown on cards/menus/lessons. Labels only — no
 * payment or locking is built: the foundation is not yet registered,
 * so Advanced subscription is a legal-gated future tier and every
 * academy course is currently free behind sign-in. The label says
 * exactly that instead of faking a lock.
 */
export function accessTierLabel(level: CourseLevel): string {
  if (level === "advanced" || level === "expert") {
    return "Advanced — abhi free account se khula, subscription baad mein";
  }
  return "Free account — sign in karke seekho";
}

/** Cover imagery per course. Himachal scenes are AI-generated
 * illustrative images, not photographs of real Bhavya events. */
const COVERS: Record<string, { src: string; alt: string }> = {
  "ai-foundations": {
    src: "/brand/imagery/knowledge-student.svg",
    alt: "A student learning on a laptop in warm light",
  },
  "python-for-ai": {
    src: "/brand/imagery/seedling.svg",
    alt: "A young seedling growing from dark soil",
  },
  "machine-learning": {
    src: "/brand/imagery/banyan.svg",
    alt: "A great banyan tree with deep roots",
  },
  "deep-learning": {
    src: "/brand/imagery/forest-himachal.svg",
    alt: "Illustrative image: a stream through deodar forest in Himachal Pradesh",
  },
  "mathematics-for-ai": {
    src: "/brand/imagery/heritage-himachal.svg",
    alt: "Illustrative image: a stone-and-slate Himachal temple in the hills",
  },
  "ai-safety": {
    src: "/brand/imagery/community-himachal.svg",
    alt: "Illustrative image: a teacher and children learning together in a rural Himachal village",
  },
  transformers: {
    src: "/brand/imagery/forest-hero.svg",
    alt: "Himalayan forest ridges in morning light",
  },
  "llm-mastery": {
    src: "/brand/imagery/heritage-hero.svg",
    alt: "Heritage architecture in the hills",
  },
  "llm-engineering": {
    src: "/brand/imagery/community-hero.svg",
    alt: "A Himalayan village community",
  },
  "ai-agents": {
    src: "/brand/imagery/robot-bhavya.svg",
    alt: "Bhavya, the robot presenter",
  },
};

export function courseCover(courseId: string): { src: string; alt: string } {
  return (
    COVERS[courseId] ?? {
      src: "/brand/imagery/knowledge-student.svg",
      alt: "A student learning on a laptop in warm light",
    }
  );
}
