import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Regression guard (Slice E): canned, in-browser replies must never be
// presented as a live AI model/mentor/tutor, and labs must not claim
// cloud execution that does not exist. Source scan, like
// no-fake-numbers.test.ts, because these are client components whose
// copy is the claim.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("knowledge honesty — simulated AI and labs are labelled", () => {
  it("playground has no fake model picker and labels replies simulated", () => {
    const src = read("src/components/playground/index.tsx");
    expect(src).not.toMatch(/gpt-4|gpt-3\.5|claude-3|llama-3|gemini/i);
    expect(src).not.toMatch(/Model Selection|config\.model/);
    expect(src).toMatch(/Simulated preview/);
    expect(src).toMatch(/No live AI model is called/);
    expect(src).toMatch(/Simulated reply — not a live model/);
  });

  it("tutor labels its canned replies as a simulated preview", () => {
    const src = read("src/components/tutor/index.tsx");
    expect(src).toMatch(/Simulated preview/);
    expect(src).toMatch(/No live AI tutor reads or answers/);
    expect(src).not.toMatch(/I'm your AI tutor/);
  });

  it("mentor has no live-presence cues and labels replies pre-written", () => {
    const src = read("src/app/mentor/page.tsx");
    expect(src).not.toMatch(/>\s*Available\s*</);
    expect(src).not.toMatch(/is thinking/);
    expect(src).toMatch(/Simulated preview/);
    expect(src).toMatch(/No live AI model reads or answers/);
  });

  it("faq does not claim cloud labs, in-browser execution, or GPU access", () => {
    const src = read("src/app/faq/page.tsx");
    expect(src).not.toMatch(/labs run in the cloud/i);
    expect(src).not.toMatch(/GPU access is provided/i);
    expect(src).not.toMatch(/cloud-based development environments/i);
    expect(src).toMatch(/do not yet offer in-browser code execution/);
    expect(src).toMatch(/AI Labs are in development/);
  });

  it("curriculum lab lists say there is no in-browser execution yet", () => {
    const src = read("src/app/curriculum/levels/[level]/[module]/page.tsx");
    expect(src).toMatch(
      /does\s+not\s+yet provide in-browser code execution or cloud labs/,
    );
  });
});
