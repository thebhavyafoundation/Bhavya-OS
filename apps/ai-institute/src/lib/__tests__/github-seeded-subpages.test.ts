import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("seeded GitHub subpages are gone", () => {
  it.each([
    "src/app/os/github/repositories/page.tsx",
    "src/app/os/github/repositories/[id]/page.tsx",
  ])("%s redirects to /os/github and reads no seed data", (rel) => {
    const src = read(rel);
    expect(src).toMatch(/redirect\("\/os\/github"\)/);
    expect(src).not.toMatch(/getGitHubData|getGitHubRepository|os-data/);
    expect(src).not.toMatch(/avgHealthScore|avgBhavyaScore|healthScore/);
  });
});
