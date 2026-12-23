import { describe, expect, it, vi, beforeEach } from "vitest";

/**
 * Regression: founder feedback 2026-12-23 — tapping any academy lesson
 * bounced straight back to the course page ("AI Foundations").
 *
 * Root cause: the lesson page silently redirected non-enrolled users to
 * the course page, the enroll button sat below the lesson list, and the
 * enroll API rejected every non-student role — so founder/admin, builder
 * and researcher accounts could never enrol and every lesson tap bounced
 * forever. Opening a listed lesson now auto-enrols any authenticated
 * user and renders the lesson.
 */

const profiles = new Map<string, Record<string, unknown>>();

vi.mock("../db", () => ({
  initDatabase: vi.fn(async () => undefined),
}));

vi.mock("../repositories", () => ({
  getStudentRepository: () => ({
    findByUserId: async (userId: string) => profiles.get(userId) ?? null,
    create: async (data: Record<string, unknown>) => {
      const profile = {
        id: data.userId,
        userId: data.userId,
        name: data.name,
        email: data.email,
        role: data.role,
        interests: [],
        enrolledCourses: [] as string[],
      };
      profiles.set(data.userId as string, profile);
      return profile;
    },
    update: async (userId: string, data: Record<string, unknown>) => {
      const existing = profiles.get(userId);
      if (!existing) return null;
      const updated = { ...existing, ...data };
      profiles.set(userId, updated);
      return updated;
    },
  }),
  getProgressRepository: () => ({}),
}));

import { ensureEnrolledInCourse } from "../student-store";

describe("ensureEnrolledInCourse", () => {
  beforeEach(() => profiles.clear());

  it("enrols a first-time admin/founder account instead of bouncing", async () => {
    const profile = await ensureEnrolledInCourse(
      { id: "admin-1", email: "founder@example.org", name: "Founder" },
      "ai-foundations",
    );
    expect(profile.enrolledCourses).toContain("ai-foundations");
  });

  it("is idempotent and appends new courses", async () => {
    const user = { id: "u1", email: "u@example.org", name: "U" };
    await ensureEnrolledInCourse(user, "ai-foundations");
    const again = await ensureEnrolledInCourse(user, "ai-foundations");
    expect(again.enrolledCourses).toEqual(["ai-foundations"]);
    const second = await ensureEnrolledInCourse(user, "python-for-ai");
    expect(second.enrolledCourses).toEqual(["ai-foundations", "python-for-ai"]);
  });
});

describe("lesson page no longer bounces non-enrolled learners", () => {
  it("auto-enrols and renders; enroll API allows any authenticated role", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const lesson = readFileSync(
      join(
        process.cwd(),
        "src/app/courses/[id]/lessons/[lessonId]/page.tsx",
      ),
      "utf8",
    );
    expect(lesson).toContain("ensureEnrolledInCourse(user, id)");
    expect(lesson).not.toContain("redirect(`/courses/${id}`)");

    const progress = readFileSync(
      join(process.cwd(), "src/app/api/student/progress/route.ts"),
      "utf8",
    );
    expect(progress).toContain('action !== "enroll"');

    const course = readFileSync(
      join(process.cwd(), "src/app/courses/[id]/page.tsx"),
      "utf8",
    );
    // Enroll/start control sits above the lesson map, not below it.
    // (Clief pattern: the map is CourseMenu, headed "Saare lessons".)
    expect(course.indexOf("<EnrollButton")).toBeLessThan(
      course.indexOf("<CourseMenu"),
    );
    expect(course).toContain("enrols you automatically");

    const button = readFileSync(
      join(process.cwd(), "src/app/courses/[id]/enroll-button.tsx"),
      "utf8",
    );
    expect(button).toContain('role="alert"');
  });
});
