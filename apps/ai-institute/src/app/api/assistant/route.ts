import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/require-role";
import { checkRateLimit, RateLimits } from "@/lib/logger";
import { recordAuditEvent } from "@/lib/audit";
import {
  canUseTool,
  routeAssistant,
  toolsForRole,
  type AssistantTool,
} from "@/lib/assistant";
import { courses } from "@/data/academy-courses";
import { consumeBudget } from "@/lib/free-tier";
import { courseProgress } from "@/lib/course-navigation";

/**
 * Bhavya assistant API — read/help only.
 * Public: curated public KB. Logged-in: own data only (session user id,
 * never a client-supplied id — IDOR-safe). Staff/trustee/admin tools
 * re-checked against the role allowlist here, server-side, every call.
 * Retrieved text is data, never instructions; no generative model in
 * v1, so prompt injection has no executor. Audit-logged when a data
 * tool runs. No secrets, no mutations.
 */
export async function POST(request: NextRequest) {
  const user = await getSessionUser().catch(() => null);
  const role = user?.role ?? null;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const limit = checkRateLimit(
    `assistant:${user?.id ?? ip}`,
    RateLimits.strict,
  );
  if (limit.limited) {
    return NextResponse.json(
      { error: "Thoda ruko — bahut sawaal ho gaye. Ek minute baad phir poochho." },
      { status: 429 },
    );
  }

  // Free-tier guardrail: global daily budget + kill switch; degrade
  // to static links, never to a paid path (docs/ops/FREE_TIER_GUARDRAILS.md).
  const budget = consumeBudget("assistant");
  if (!budget.allowed) {
    return NextResponse.json({
      answer:
        "Aaj ke liye assistant ki free limit poori ho gayi. Courses aur missions yahan dekho — kal phir poochhna.",
      links: [
        { label: "Courses", href: "/courses" },
        { label: "Missions", href: "/about" },
      ],
      role: role ?? "public",
      tools: [],
    });
  }

  let message = "";
  try {
    const body = (await request.json()) as { message?: unknown };
    message = typeof body.message === "string" ? body.message.slice(0, 500) : "";
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!message.trim()) {
    return NextResponse.json({ error: "Sawaal likho" }, { status: 400 });
  }

  const routed = routeAssistant(role, message);
  let answer = routed.answer;

  if (routed.tool && routed.tool !== "public-kb") {
    // Defence in depth: router already gated; verify again before data.
    if (!user || !canUseTool(role, routed.tool)) {
      return NextResponse.json({
        answer:
          "Ye jaankari tumhare profile ke access mein nahi hai.",
        links: [],
        role: role ?? "public",
        tools: toolsForRole(role),
      });
    }
    answer = await runTool(routed.tool, user.id);
    await recordAuditEvent({
      action: "assistant.tool",
      actorId: user.id,
      resource: "assistant",
      resourceId: routed.tool,
      metadata: { role },
    }).catch(() => undefined);
  }

  return NextResponse.json({
    answer,
    links: routed.links,
    role: role ?? "public",
    tools: toolsForRole(role),
  });
}

async function runTool(tool: AssistantTool, userId: string): Promise<string> {
  try {
    switch (tool) {
      case "own-progress":
      case "own-next-lesson": {
        const { getAsyncDb } = await import("@/lib/db");
        const db = getAsyncDb();
        const row = await db.get<{
          enrolled_courses: string;
          lessons_completed: string;
          streak: number;
        }>(
          "SELECT enrolled_courses, lessons_completed, streak FROM student_profiles WHERE user_id = ?",
          userId,
        );
        if (!row) {
          return "Abhi tumhari koi progress record nahi hai — pehla course chuno, 1.1 se shuru karo, Ho gaya dabao, main yahin track karunga.";
        }
        const enrolled = safeList(row.enrolled_courses);
        const completed = safeList(row.lessons_completed);
        const lines = courses
          .filter((c) => enrolled.includes(c.id))
          .map((c) => {
            const p = courseProgress(c, completed);
            return tool === "own-next-lesson"
              ? p.resume
                ? `${c.title}: agla lesson ${p.resume.address} ${p.resume.title} (${p.done}/${p.total} complete)`
                : `${c.title}: course complete — badhai ho!`
              : `${c.title}: ${p.done}/${p.total} lessons (${p.percent}%)`;
          });
        if (lines.length === 0) {
          return `Tum ${completed.length} lesson complete kar chuke ho. Koi course enrol karke menu se agla lesson kholo.`;
        }
        return lines.join("\n");
      }
      case "content-register-summary": {
        const { listContentItems } = await import(
          "@/lib/content-register-repository"
        );
        const items = await listContentItems();
        if (items.length === 0) {
          return "Content register abhi khaali hai — koi item recorded nahi. OS ke Content section se pehla item banao.";
        }
        const byState = new Map<string, number>();
        for (const item of items) {
          byState.set(item.state, (byState.get(item.state) ?? 0) + 1);
        }
        return `Content register: ${items.length} items — ${[...byState.entries()]
          .map(([s, n]) => `${s} ${n}`)
          .join(", ")}.`;
      }
      case "github-summary": {
        const { getGithubOps } = await import("@/lib/github-ops");
        const ops = await getGithubOps();
        if (ops.status !== "ok") {
          return "GitHub live data abhi available nahi hai (read-only token configured nahi) — main andaaza nahi lagaunga. OS GitHub page par honest status dikhega.";
        }
        const prs = ops.pullRequests.items;
        return `GitHub: ${prs.length} open pull requests. ${prs
          .slice(0, 5)
          .map((p) => `#${p.number} ${p.title}`)
          .join("; ")}`;
      }
      case "user-counts": {
        const { getAsyncDb } = await import("@/lib/db");
        const db = getAsyncDb();
        const rows = await db.all<{ role: string; n: number }>(
          "SELECT role, COUNT(*) AS n FROM users GROUP BY role",
        );
        const total = rows.reduce((sum, r) => sum + Number(r.n), 0);
        return `Registered users: ${total} — ${rows
          .map((r) => `${r.role} ${r.n}`)
          .join(", ")}.`;
      }
      default:
        return "Ye madad abhi available nahi hai.";
    }
  } catch {
    return "Abhi ye jaankari laa nahi paaya — thodi der baad phir poochho. Main bana hua jawab nahi dunga.";
  }
}

function safeList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}
