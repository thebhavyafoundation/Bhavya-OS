import { describe, it, expect } from "vitest";
import {
  buildOsOverview,
  countByStatus,
  countLessonsPendingReview,
  type OsOverviewInput,
} from "@/lib/os-overview";
import { MISSION_PROFILES } from "@/data/mission-profiles";
import { courses } from "@/data/academy-courses";
import { lessonContents } from "@/data/academy-lessons";
import { getTotalModules } from "@/data/curriculum";
import { getModuleLessonCounts } from "@/lib/curriculum/lessons";
import { LESSONS } from "@/data/curriculum/lesson-registry";

const baseInput: OsOverviewInput = {
  missions: [
    { id: "knowledge", name: "Knowledge Mission", status: "active", statusLabel: "Active" },
    { id: "forest", name: "Forest Mission", status: "planning", statusLabel: "Not started — in planning" },
  ],
  courses: [
    { id: "c1", title: "Published Course", status: "published", lessonIds: ["l1", "l2"] },
    { id: "c2", title: "Draft Course", status: "draft", lessonIds: ["l3"] },
  ],
  authoredLessonIds: ["l1", "l3"],
  curriculum: {
    totalModules: 10,
    modulesWithLessons: 3,
    publishedLessons: 5,
    lessonsPendingReview: 2,
  },
  githubTokenConfigured: false,
};

describe("countByStatus", () => {
  it("counts by status and buckets missing status as unknown", () => {
    expect(
      countByStatus([{ status: "published" }, { status: "published" }, { status: "" }]),
    ).toEqual({ published: 2, unknown: 1 });
  });
});

describe("countLessonsPendingReview", () => {
  it("treats missing or partial review as pending, full sign-off as reviewed", () => {
    expect(
      countLessonsPendingReview([
        {},
        { detail: {} },
        {
          detail: {
            review: { content: "reviewed", subject: "pending", accessibility: "reviewed" },
          },
        },
        {
          detail: {
            review: { content: "reviewed", subject: "reviewed", accessibility: "reviewed" },
          },
        },
      ]),
    ).toBe(3);
  });
});

describe("buildOsOverview", () => {
  it("labels every metric with its source and keeps real zeros as zero", () => {
    const overview = buildOsOverview({
      ...baseInput,
      missions: baseInput.missions.filter((m) => m.status === "planning"),
    });
    const active = overview.metrics.find((m) => m.id === "missions-active");
    expect(active?.value).toBe(0);
    expect(active?.availability).toBe("sourced");
    for (const metric of overview.metrics) {
      expect(metric.source.length).toBeGreaterThan(0);
      expect(metric.value).not.toBeNull();
    }
  });

  it("counts authored lessons only where the course graph and registry agree", () => {
    const overview = buildOsOverview(baseInput);
    const authored = overview.metrics.find(
      (m) => m.id === "academy-lessons-authored",
    );
    expect(authored?.value).toBe(2);
    expect(authored?.detail).toContain("3 lesson slots");
    expect(
      overview.attention.some((a) => a.id === "lessons-missing-content"),
    ).toBe(true);
  });

  it("derives attention only from registry states that are present", () => {
    const overview = buildOsOverview({
      ...baseInput,
      missions: [baseInput.missions[0]],
      courses: [baseInput.courses[0]],
      authoredLessonIds: ["l1", "l2"],
      curriculum: {
        totalModules: 3,
        modulesWithLessons: 3,
        publishedLessons: 5,
        lessonsPendingReview: 0,
      },
    });
    expect(overview.attention).toEqual([]);
  });

  it("reports PR/CI as unavailable without a token, and still unavailable (not invented) with one", () => {
    const without = buildOsOverview(baseInput).unavailable.find(
      (u) => u.id === "github-pr-ci",
    );
    expect(without?.detail).toContain("No GitHub token");
    const withToken = buildOsOverview({
      ...baseInput,
      githubTokenConfigured: true,
    }).unavailable.find((u) => u.id === "github-pr-ci");
    expect(withToken?.detail).toContain("not wired");
  });

  it("always labels blockers and simulated data instead of fabricating them", () => {
    const ids = buildOsOverview(baseInput).unavailable.map((u) => u.id);
    expect(ids).toContain("blockers");
    expect(ids).toContain("simulated-excluded");
  });

  it("matches the real registries the /os page feeds it", () => {
    const moduleCounts = getModuleLessonCounts();
    const overview = buildOsOverview({
      missions: MISSION_PROFILES.map((m) => ({
        id: m.id,
        name: m.name,
        status: m.status,
        statusLabel: m.statusLabel,
      })),
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
        lessonIds: c.modules.flatMap((mod) =>
          mod.lessons
            .filter((l) => l.source !== "external-experience-ai")
            .map((l) => l.id),
        ),
      })),
      authoredLessonIds: Object.keys(lessonContents),
      curriculum: {
        totalModules: getTotalModules(),
        modulesWithLessons: moduleCounts.size,
        publishedLessons: LESSONS.length,
        lessonsPendingReview: countLessonsPendingReview(LESSONS),
      },
      githubTokenConfigured: false,
    });

    const active = overview.metrics.find((m) => m.id === "missions-active");
    expect(active?.value).toBe(
      MISSION_PROFILES.filter((m) => m.status === "active").length,
    );
    const published = overview.metrics.find(
      (m) => m.id === "courses-published",
    );
    expect(published?.value).toBe(
      courses.filter((c) => c.status === "published").length,
    );
    const authored = overview.metrics.find(
      (m) => m.id === "academy-lessons-authored",
    );
    expect(authored?.value).toBeLessThanOrEqual(
      Object.keys(lessonContents).length,
    );
  });
});
