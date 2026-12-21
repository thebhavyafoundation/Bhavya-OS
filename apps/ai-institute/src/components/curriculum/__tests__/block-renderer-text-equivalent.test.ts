import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { BlockRenderer } from "@/components/curriculum/BlockRenderer";
import { BlockRenderer as BlocksBlockRenderer } from "@/components/curriculum/blocks/BlockRenderer";
import { DiagramRenderer } from "@/components/curriculum/diagram/DiagramRenderer";
import { diagramTextEquivalent } from "@/components/curriculum/diagram/describe-diagram";
import type { DiagramSpec } from "@/data/curriculum";

/**
 * Salvaged from the superseded editorial lesson shell: the two behaviours
 * master did not already have.
 *
 * 1. A diagram's text equivalent is visible supporting prose — derived from
 *    the diagram's structure when the author supplied no textAlternative —
 *    never only a collapsed disclosure or screen-reader-only text.
 * 2. An unknown lesson block kind fails visibly instead of silently
 *    vanishing (both BlockRenderers returned undefined for it).
 */

const FLOW: DiagramSpec = {
  kind: "flow",
  title: "How a model learns",
  steps: ["Collect data", "Train", "Evaluate"],
};

describe("diagram text equivalent", () => {
  it("derives a readable equivalent from the diagram structure", () => {
    expect(diagramTextEquivalent(FLOW)).toBe(
      "A left-to-right sequence: Collect data, then Train, then Evaluate.",
    );
    expect(
      diagramTextEquivalent({
        kind: "cycle",
        title: "Loop",
        steps: ["Observe", "Act"],
      }),
    ).toContain("then back to the first");
    expect(
      diagramTextEquivalent({
        kind: "bar-chart",
        title: "Scores",
        bars: [{ label: "Before", value: 3 }],
      }),
    ).toBe("A bar chart: Before: 3.");
    expect(
      diagramTextEquivalent({
        kind: "nested",
        title: "Layers",
        steps: ["AI", "ML", "DL"],
      }),
    ).toBe("Nested layers, outermost first: AI, inside ML, inside DL.");
  });

  it("prefers the author's textAlternative over the derived one", () => {
    expect(
      diagramTextEquivalent({
        ...FLOW,
        textAlternative: "Authored explanation.",
      }),
    ).toBe("Authored explanation.");
  });

  it("falls back to the title when there is no structure to describe", () => {
    expect(
      diagramTextEquivalent({ kind: "flow", title: "Empty", steps: [] }),
    ).toBe("Empty");
  });

  it("renders the equivalent as visible prose, not a collapsed disclosure", () => {
    const markup = renderToStaticMarkup(
      createElement(DiagramRenderer, { spec: FLOW }),
    );

    expect(markup).toContain('class="ai-diagram-text-equivalent"');
    expect(markup).toContain(
      "A left-to-right sequence: Collect data, then Train, then Evaluate.",
    );
    expect(markup).not.toContain("<details");
    // The same equivalent is the SVG description for assistive technology.
    expect(markup).toMatch(/<desc id="[^"]+-desc">A left-to-right sequence:/);
    expect(markup).toMatch(/aria-describedby="[^"]+-desc"/);
  });

  it("renders an authored textAlternative visibly too", () => {
    const markup = renderToStaticMarkup(
      createElement(DiagramRenderer, {
        spec: { ...FLOW, textAlternative: "Authored explanation." },
      }),
    );

    expect(markup).toContain('class="ai-diagram-text-equivalent"');
    expect(markup).toContain("Authored explanation.");
    expect(markup).not.toContain("<details");
  });
});

describe("unsupported lesson blocks", () => {
  it("renders a visible fallback for an unknown block kind", () => {
    const markup = renderToStaticMarkup(
      createElement(BlockRenderer, {
        block: { kind: "from-a-newer-build" } as never,
      }),
    );

    expect(markup).toContain("ai-block-unsupported");
    expect(markup).toContain("could not be displayed");
  });

  it("renders the same fallback in the blocks renderer", () => {
    const markup = renderToStaticMarkup(
      createElement(BlocksBlockRenderer, {
        blocks: [{ kind: "from-a-newer-build" } as never],
        moduleId: "test-module",
      }),
    );

    expect(markup).toContain("ai-block-unsupported");
    expect(markup).toContain("could not be displayed");
  });

  it("still renders known blocks, diagrams with their text equivalent", () => {
    const markup = renderToStaticMarkup(
      createElement(BlockRenderer, {
        block: { kind: "visual", diagram: FLOW } as never,
      }),
    );

    expect(markup).toContain("ai-diagram-text-equivalent");
    expect(markup).not.toContain("ai-block-unsupported");
  });
});
