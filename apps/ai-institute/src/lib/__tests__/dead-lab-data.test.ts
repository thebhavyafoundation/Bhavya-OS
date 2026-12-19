import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// lab-exercises.ts (6 coding labs, no importer, no execution runtime) was
// dead data implying labs that do not exist. Guard against its return
// without a real lab surface; simulations must stay labelled (see #100).
describe("dead lab data stays removed", () => {
  it("lab-exercises data file does not exist", () => {
    expect(existsSync(join(process.cwd(), "src/data/lab-exercises.ts"))).toBe(false);
  });
});
