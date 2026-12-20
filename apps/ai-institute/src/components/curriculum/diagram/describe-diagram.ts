import type { DiagramSpec } from "@/data/curriculum";

/**
 * The plain-language equivalent of a diagram: what it shows, readable
 * without seeing it.
 *
 * An author-supplied `textAlternative` always wins — a human who knows the
 * concept writes a better equivalent than structure alone can. When the
 * author supplied none, the equivalent is derived from the diagram's own
 * structure so the meaning still survives for a learner who never sees the
 * graphic (small screen, screen reader, print, broken image). A diagram
 * with no readable equivalent is decoration, not explanation.
 */
export function diagramTextEquivalent(spec: DiagramSpec): string {
  const authored = spec.textAlternative?.trim();
  if (authored) return authored;

  switch (spec.kind) {
    case "flow":
    case "pipeline":
      return spec.steps.length
        ? `A left-to-right sequence: ${spec.steps.join(", then ")}.`
        : spec.title;
    case "nested":
      return spec.steps.length
        ? `Nested layers, outermost first: ${spec.steps.join(", inside ")}.`
        : spec.title;
    case "cycle":
      return spec.steps.length
        ? `A repeating cycle of ${spec.steps.length} stages: ${spec.steps.join(
            ", then ",
          )}, then back to the first.`
        : spec.title;
    case "timeline":
      return spec.points.length
        ? `A timeline: ${spec.points
            .map((point) =>
              point.note ? `${point.label} (${point.note})` : point.label,
            )
            .join(", then ")}.`
        : spec.title;
    case "compare":
      return `A comparison. ${spec.left.label}: ${spec.left.items.join(
        ", ",
      )}. ${spec.right.label}: ${spec.right.items.join(", ")}.`;
    case "network": {
      if (!spec.nodes.length) return spec.title;
      const connections = spec.edges
        .map(([from, to]) => `${from} connects to ${to}`)
        .join("; ");
      return connections
        ? `A network of ${spec.nodes.length} connected parts: ${spec.nodes.join(
            ", ",
          )}. ${connections}.`
        : `A network of ${spec.nodes.length} parts: ${spec.nodes.join(", ")}.`;
    }
    case "labeled-photo":
      return spec.labels.length
        ? `An annotated image showing ${spec.labels
            .map((label) => label.text)
            .join(", ")}.`
        : spec.title;
    case "bar-chart":
      return spec.bars.length
        ? `A bar chart: ${spec.bars
            .map((bar) => `${bar.label}: ${bar.value}`)
            .join(", ")}.`
        : spec.title;
    default:
      // A diagram kind this build does not know (newer content than code):
      // the title is still better than silence.
      return (spec as { title?: string }).title ?? "Diagram";
  }
}
