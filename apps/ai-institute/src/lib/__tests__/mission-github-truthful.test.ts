import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Mission Control must never present the seeded local github-os dataset
 * (invented stars / health / technology / Bhavya scores, no provenance)
 * as live or real GitHub data, and must not create evaluation jobs from
 * it. The /os/github surfaces are covered separately by the
 * authenticated read-only view (#98) and seeded-subpage removal (#102);
 * this test pins the Mission Control surfaces only, so it stays valid
 * whether or not those have merged.
 */
const read = (...parts: string[]) =>
  readFileSync(join(process.cwd(), ...parts), "utf8");

const missionPage = read("src/app/os/mission/page.tsx");
const jobPage = read("src/app/os/mission/jobs/[id]/page.tsx");
const evaluationsRoute = read("src/app/os/mission/api/evaluations/route.ts");
const evaluationForm = read("src/app/os/mission/components/evaluation.tsx");
const osData = read("src/lib/os-data.ts");

describe("Mission Control GitHub truthfulness", () => {
  it("Mission Control pages and API do not consume seeded github-os data", () => {
    for (const src of [missionPage, jobPage, evaluationsRoute]) {
      expect(src).not.toContain("getGitHubData");
      expect(src).not.toContain("os-data");
    }
  });

  it("no seeded score is rendered or persisted from Mission Control surfaces", () => {
    for (const src of [missionPage, jobPage, evaluationsRoute, evaluationForm]) {
      expect(src).not.toMatch(/health_score|bhavya_score|technology_score/);
      expect(src).not.toMatch(/healthScore|bhavyaScore|technologyScore/);
      expect(src).not.toContain("createJobFromEvaluation");
    }
  });

  it("seeded data is never labelled real or live", () => {
    for (const src of [missionPage, jobPage, evaluationsRoute, evaluationForm]) {
      expect(src).not.toMatch(/REAL github-os|facts \(live reference|Seed GitHub OS first/);
    }
  });

  it("evaluation intake fails closed with an honest unavailable state", () => {
    expect(evaluationsRoute).toContain("503");
    expect(evaluationsRoute).toMatch(/unavailable/i);
    expect(missionPage).toMatch(/Unavailable/);
    expect(missionPage).toContain("/os/github");
  });

  it("historical seeded references carry a disclaimer, not facts", () => {
    expect(jobPage).toMatch(/Seeded GitHub OS reference \(not live data\)/);
    expect(jobPage).not.toMatch(/FACT:|RECOMMENDATION \(heuristic/);
  });

  it("the seeded accessor is deprecated with its provenance stated", () => {
    expect(osData).toMatch(/@deprecated Seeded-data accessor/);
    expect(osData).toMatch(/Never\s*\n?\s*\*?\s*present these values as live/);
  });
});
