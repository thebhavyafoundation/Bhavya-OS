import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { AIModule, AIStandard } from "@/types/curriculum";

interface AIModuleRowProps {
  module: AIModule;
  /** Published lessons for this module; 0 = honestly in development. */
  lessonCount?: number;
  completed: boolean;
  expanded: boolean;
  standards: readonly AIStandard[];
  prerequisites: readonly AIModule[];
  onToggleComplete: () => void;
  onToggleExpand: () => void;
}

export function AIModuleRow({
  module,
  lessonCount = 0,
  completed,
  expanded,
  standards,
  prerequisites,
  onToggleComplete,
  onToggleExpand,
}: AIModuleRowProps) {
  const panelId = `ai-module-panel-${module.id}`;

  return (
    <li className="ai-module">
      <div className="ai-module-row">
        <input
          type="checkbox"
          className="ai-module-check"
          checked={completed}
          disabled={lessonCount === 0}
          onChange={onToggleComplete}
          aria-label={
            lessonCount === 0
              ? `${module.title} lessons are in development`
              : `Mark ${module.title} complete`
          }
        />
        <Link
          href={`/curriculum/modules/${module.id}`}
          className="ai-module-name"
          data-complete={completed}
        >
          {module.title}
          {lessonCount === 0 ? (
            <span style={{ fontSize: "0.85em", opacity: 0.75 }}>
              {" "}
              · Lessons in development
            </span>
          ) : null}
        </Link>
        <button
          type="button"
          className="ai-module-toggle"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggleExpand}
          aria-label={`${expanded ? "Collapse" : "Expand"} details for ${module.title}`}
        >
          <span className="ai-module-level">{module.level}</span>
          <span className="ai-module-hours">{module.estimatedHours} h</span>
          <ChevronDown
            size={14}
            className="ai-module-chevron"
            data-open={expanded}
            aria-hidden="true"
          />
        </button>
      </div>
      <div id={panelId} className="ai-module-panel" hidden={!expanded}>
        <p className="ai-module-desc">{module.description}</p>
        <div className="ai-chip-row">
          {module.topics.map((topic) => (
            <span key={topic} className="ai-chip">
              {topic}
            </span>
          ))}
        </div>
        <div className="ai-chip-row">
          {standards.map((standard) => (
            <span
              key={standard.id}
              className="ai-chip"
              title={`${standard.source} · ${standard.gradeBand}`}
            >
              {standard.concept}
            </span>
          ))}
        </div>
        <p className="ai-module-prereq">
          {prerequisites.length > 0
            ? `Builds on: ${prerequisites.map((pre) => pre.title).join(", ")}`
            : "No prerequisites"}
        </p>
      </div>
    </li>
  );
}
