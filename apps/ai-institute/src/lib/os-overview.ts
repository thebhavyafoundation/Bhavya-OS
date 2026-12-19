/**
 * Founder overview (/os) — truthful data shaping.
 *
 * Every number shown on /os is computed here from a named, bundled
 * registry passed in by the page, and carries its source label with it.
 * Anything without a real source is reported as `unavailable` with the
 * reason, never as a decorative or simulated figure:
 *
 * - Pull requests / CI: unavailable until a GitHub token is configured
 *   for this runtime AND a live fetch is wired. This module only ever
 *   receives a boolean for token presence, never the token itself.
 * - Blockers: there is no blocker register in the app, so founder
 *   blockers are unavailable. `attention` items are derived only from
 *   registry states below and are labelled as derived.
 * - Test-seed records committed under `content/` (e.g. forest missions
 *   with `provenance: "test-seed"`) and seeded GitHub/social databases
 *   are excluded, not presented as institutional activity.
 *
 * Import-free on purpose: the page adapts the real registries
 * (mission-profiles, academy-courses, curriculum) into these inputs,
 * which keeps this shaping logic unit-testable in isolation.
 *
 * @module os-overview
 */

export type Availability = "sourced" | "unavailable";

export interface OverviewMission {
  id: string;
  name: string;
  status: string;
  statusLabel: string;
}

export interface OverviewCourse {
  id: string;
  title: string;
  status: string;
  /** Internal lesson ids referenced by the course graph (external refs excluded by caller). */
  lessonIds: readonly string[];
}

export interface OverviewLessonReview {
  detail?: {
    review?: {
      content: string;
      subject: string;
      accessibility: string;
    };
  };
}

export interface OsOverviewInput {
  missions: readonly OverviewMission[];
  courses: readonly OverviewCourse[];
  /** Ids that have authored lesson content (academy-lessons registry keys). */
  authoredLessonIds: readonly string[];
  curriculum: {
    totalModules: number;
    modulesWithLessons: number;
    publishedLessons: number;
    lessonsPendingReview: number;
  };
  /** Presence only — never pass the token value. */
  githubTokenConfigured: boolean;
}

export interface OverviewMetric {
  id: string;
  label: string;
  /** Null only when unavailable; a real zero stays zero. */
  value: number | null;
  detail: string;
  source: string;
  availability: Availability;
}

export interface OverviewAttention {
  id: string;
  label: string;
  detail: string;
  source: string;
}

export interface OverviewUnavailable {
  id: string;
  label: string;
  detail: string;
}

export interface OsOverview {
  missions: readonly OverviewMission[];
  metrics: OverviewMetric[];
  contentStatus: {
    coursesByStatus: Record<string, number>;
    draftCourseTitles: string[];
    source: string;
  };
  /** Derived from registry states only; not a blocker register. */
  attention: OverviewAttention[];
  unavailable: OverviewUnavailable[];
}

export function countByStatus(
  items: readonly { status: string }[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const status = item.status?.trim() ? item.status : "unknown";
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return counts;
}

/**
 * A lesson counts as pending review unless all three review axes are
 * explicitly "reviewed". Missing review state is pending — the honest
 * default documented on LessonReview in types/curriculum.
 */
export function countLessonsPendingReview(
  lessons: readonly OverviewLessonReview[],
): number {
  return lessons.filter((lesson) => {
    const review = lesson.detail?.review;
    return !(
      review &&
      review.content === "reviewed" &&
      review.subject === "reviewed" &&
      review.accessibility === "reviewed"
    );
  }).length;
}

export function buildOsOverview(input: OsOverviewInput): OsOverview {
  const { missions, courses, curriculum } = input;

  const activeMissions = missions.filter((m) => m.status === "active").length;
  const planningMissions = missions.filter(
    (m) => m.status === "planning",
  ).length;

  const coursesByStatus = countByStatus(courses);
  const publishedCourses = coursesByStatus["published"] ?? 0;
  const draftCourses = courses.filter((c) => c.status === "draft");

  const authored = new Set(input.authoredLessonIds);
  const referencedLessonIds = courses.flatMap((c) => c.lessonIds);
  const authoredReferenced = referencedLessonIds.filter((id) =>
    authored.has(id),
  ).length;
  const missingAuthored = referencedLessonIds.length - authoredReferenced;

  const modulesWithoutLessons = Math.max(
    0,
    curriculum.totalModules - curriculum.modulesWithLessons,
  );

  const metrics: OverviewMetric[] = [
    {
      id: "missions-active",
      label: "Missions active",
      value: activeMissions,
      detail: `${planningMissions} of ${missions.length} missions not started — in planning`,
      source: "src/data/mission-profiles.ts",
      availability: "sourced",
    },
    {
      id: "courses-published",
      label: "Academy courses published",
      value: publishedCourses,
      detail: `${courses.length} courses in registry, ${draftCourses.length} draft`,
      source: "src/data/academy-courses.ts (status field)",
      availability: "sourced",
    },
    {
      id: "academy-lessons-authored",
      label: "Academy lessons with authored content",
      value: authoredReferenced,
      detail: `${referencedLessonIds.length} lesson slots in the course graph`,
      source: "academy-courses graph ∩ academy-lessons registry",
      availability: "sourced",
    },
    {
      id: "curriculum-lessons-published",
      label: "Curriculum lessons published",
      value: curriculum.publishedLessons,
      detail: `Across ${curriculum.modulesWithLessons} of ${curriculum.totalModules} curriculum modules`,
      source: "src/data/curriculum/lesson-registry.ts + catalog",
      availability: "sourced",
    },
  ];

  const attention: OverviewAttention[] = [];
  if (planningMissions > 0) {
    attention.push({
      id: "missions-planning",
      label: `${planningMissions} mission${planningMissions === 1 ? "" : "s"} not started`,
      detail: missions
        .filter((m) => m.status === "planning")
        .map((m) => m.name)
        .join(", "),
      source: "Derived from mission-profiles status",
    });
  }
  if (draftCourses.length > 0) {
    attention.push({
      id: "courses-draft",
      label: `${draftCourses.length} draft course${draftCourses.length === 1 ? "" : "s"}`,
      detail: draftCourses.map((c) => c.title).join(", "),
      source: "Derived from academy-courses status",
    });
  }
  if (missingAuthored > 0) {
    attention.push({
      id: "lessons-missing-content",
      label: `${missingAuthored} course lesson slot${missingAuthored === 1 ? "" : "s"} without authored content`,
      detail: "Referenced by a course but absent from the lessons registry",
      source: "Derived from academy-courses ∩ academy-lessons",
    });
  }
  if (modulesWithoutLessons > 0) {
    attention.push({
      id: "modules-without-lessons",
      label: `${modulesWithoutLessons} curriculum modules have no published lesson yet`,
      detail: `${curriculum.modulesWithLessons} of ${curriculum.totalModules} modules have at least one`,
      source: "Derived from curriculum catalog + lesson registry",
    });
  }
  if (curriculum.lessonsPendingReview > 0) {
    attention.push({
      id: "lessons-pending-review",
      label: `${curriculum.lessonsPendingReview} published lesson${curriculum.lessonsPendingReview === 1 ? "" : "s"} pending review`,
      detail: "Content, subject or accessibility review not yet signed off",
      source: "Derived from lesson review state (pending is the default)",
    });
  }

  const unavailable: OverviewUnavailable[] = [
    {
      id: "github-pr-ci",
      label: "Pull requests & CI — unavailable",
      detail: input.githubTokenConfigured
        ? "A GitHub token is configured, but live PR/CI fetching is not wired into this overview yet. No PR or CI state is shown rather than a stale or invented one."
        : "No GitHub token is configured for this runtime, so live pull-request and CI state cannot be read. Nothing is shown in its place.",
    },
    {
      id: "blockers",
      label: "Founder blockers — unavailable",
      detail:
        "No blocker register is connected to Bhavya OS. The attention list above is derived from registry states only and is not a substitute for founder-tracked blockers.",
    },
    {
      id: "publishing",
      label: "External publishing status — unavailable",
      detail:
        "No content-publishing register is connected to this overview, so social/external post status is not shown. Course and lesson status above is the sourced content state.",
    },
    {
      id: "simulated-excluded",
      label: "Simulated / test-seed data — excluded",
      detail:
        "Test-seed records committed in the repo (e.g. content/forest missions marked provenance: test-seed) and seeded GitHub/social data are deliberately not counted as institutional activity here.",
    },
  ];

  return {
    missions,
    metrics,
    contentStatus: {
      coursesByStatus,
      draftCourseTitles: draftCourses.map((c) => c.title),
      source: "src/data/academy-courses.ts (status field)",
    },
    attention,
    unavailable,
  };
}
