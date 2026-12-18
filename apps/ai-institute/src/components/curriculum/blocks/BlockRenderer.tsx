import type { LessonBlock } from "@/data/curriculum";
import { Callout } from "@bhavya/platform-ui";
import { DiagramRenderer } from "../diagram/DiagramRenderer";
import { WidgetRenderer } from "../widgets/WidgetRenderer";
import { QuizBlock } from "../QuizBlock";

export function BlockRenderer({
  blocks,
  moduleId,
}: {
  blocks: LessonBlock[];
  moduleId: string;
}) {
  return (
    <div className="lesson-blocks">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "visual":
            return <DiagramRenderer key={i} spec={b.diagram} />;
          case "prose":
            return (
              <p key={i} className="lesson-prose">
                {b.text}
              </p>
            );
          case "interactive":
            return <WidgetRenderer key={i} spec={b.widget} />;
          case "guided-example":
            return (
              <section key={i} className="lesson-card">
                <h3>Guided example — {b.title}</h3>
                <pre className="ai-step-code">
                  <code>{b.code}</code>
                </pre>
                <ol className="ai-steps">
                  {b.walkthrough.map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ol>
              </section>
            );
          case "quiz":
            return (
              <QuizBlock key={i} questions={b.questions} moduleId={moduleId} />
            );
          case "experiment":
            return (
              <section key={i} className="lesson-card">
                <h3>Experiment — {b.title}</h3>
                <p>
                  <strong>Materials:</strong> {b.materials.join(", ")}
                </p>
                <ol>
                  {b.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                {b.safety && (
                  <Callout tone="caution" title="Safety:" className="mt-3">
                    {b.safety}
                  </Callout>
                )}
              </section>
            );
          case "project":
            return (
              <section key={i} className="lesson-card">
                <h3>Project</h3>
                <p>{b.brief}</p>
                <ol>
                  {b.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <p>
                  <strong>Deliverable:</strong> {b.deliverable}
                </p>
              </section>
            );
          default:
            // Content newer than this build (or a kind removed from it)
            // must fail visibly, not silently vanish from the lesson.
            return (
              <p key={i} className="lesson-prose ai-block-unsupported">
                This part of the lesson could not be displayed. The text
                content is still available — please contact the Foundation if
                this persists.
              </p>
            );
        }
      })}
    </div>
  );
}
