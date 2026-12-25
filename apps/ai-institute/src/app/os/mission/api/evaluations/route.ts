import { NextRequest, NextResponse } from "next/server";
import { requireMissionOperator } from "../_auth";

/**
 * POST /os/mission/api/evaluations — currently unavailable (503).
 *
 * This endpoint used to create Mission Control evaluation jobs from rows
 * in the local github-os database. That dataset is seeded
 * (apps/github-os seed) with invented stars and health/technology/Bhavya
 * scores and carries no provenance, so presenting it — or persisting it
 * into jobs/artifacts/evidence — as real repository data was untruthful.
 *
 * Evaluation intake returns only when wired to the authenticated,
 * read-only GitHub source behind /os/github. Until then this fails
 * closed: no job, session, artifact, or evidence is created, and no
 * seeded score is echoed back. Authentication/authorization still run
 * first so the unavailable state is not an information leak to
 * unauthenticated callers.
 */
export async function POST(req: NextRequest) {
  const gate = await requireMissionOperator(req);
  if ("error" in gate) return gate.error;
  return NextResponse.json(
    {
      error:
        "Repository evaluation is unavailable: Mission Control has no authenticated GitHub data source yet, and seeded github-os rows are not real repository data. See /os/github for live GitHub data.",
      status: "unavailable",
    },
    { status: 503 },
  );
}
