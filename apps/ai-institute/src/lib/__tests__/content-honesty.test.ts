import { describe, expect, it } from "vitest";
import { getAllLessons, getModuleLessonCounts } from "../curriculum/lessons";
import { getModuleById } from "../curriculum/ai-registry";

/**
 * Regression: founder feedback 2026-12-23 — "make sure all the content
 * and everything in all the modules and lessons are available."
 *
 * Audit truth at the time: the curriculum has two rival 86-module
 * taxonomies on one page. Only 5 authored curriculum lessons exist
 * (3 AI-registry modules); the other modules are honestly labelled
 * in development. The academy taxonomy separately has 87 authored
 * lessons behind sign-in (see lesson-access.test.ts).
 *
 * These tests pin honesty, not a frozen count: every published-lesson
 * module must resolve in the AI registry (the taxonomy the timeline
 * and module pages use), and the surfaces must not promise things
 * that do not exist yet.
 */

function readSource(relative: string): Promise<string> {
  return (async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    return readFileSync(join(process.cwd(), relative), "utf8");
  })();
}

describe("published curriculum lessons resolve in one taxonomy", () => {
  it("every module with lessons exists in the AI module registry", () => {
    const counts = getModuleLessonCounts();
    expect(counts.size).toBeGreaterThan(0);
    let total = 0;
    for (const [moduleId, count] of counts) {
      expect(count).toBeGreaterThan(0);
      const registryModule = getModuleById(moduleId);
      expect(registryModule, `module ${moduleId} missing from AI registry`).toBeDefined();
      total += count;
    }
    expect(total).toBe(getAllLessons().length);
  });
});

describe("content surfaces stay honest", () => {
  it("certificate promise only appears when a module has lessons", async () => {
    const page = await readSource(
      "src/app/curriculum/levels/[level]/[module]/page.tsx",
    );
    expect(page).toContain("lessons.length > 0 ? (");
    expect(page).toContain("A certificate of completion is available");
    expect(page).toContain("Lessons for this module are being prepared.");
  });

  it("placeholder visuals render nothing, never 'Asset pending download'", async () => {
    const visual = await readSource(
      "src/components/curriculum/VisualComponent.tsx",
    );
    expect(visual).not.toContain("Asset pending download");
    expect(visual).toContain('assetUrl.includes("[to-be-downloaded]")');
    expect(visual).toContain("return null;");
  });

  it("timeline labels lesson-less modules and disables mark-complete", async () => {
    const row = await readSource(
      "src/components/curriculum/AIModuleRow.tsx",
    );
    expect(row).toContain("Lessons in development");
    expect(row).toContain("disabled={lessonCount === 0}");

    const timeline = await readSource(
      "src/components/curriculum/AICurriculumTimeline.tsx",
    );
    expect(timeline).toContain("lessonCount={lessonCounts[module.id] ?? 0}");
  });

  it("published section resolves titles from the AI registry it links to", async () => {
    const page = await readSource("src/app/curriculum/page.tsx");
    expect(page).toContain("getModuleById(moduleId)");
    expect(page).toContain(
      "<AICurriculumTimeline lessonCounts={Object.fromEntries(lessonCounts)} />",
    );
  });
});
