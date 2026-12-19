import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  canTransition,
  isContentState,
  itemHasPublishedUrl,
  validateTransition,
} from "@/lib/content-register";
import {
  getContentItem,
  transitionContentItem,
} from "@/lib/content-register-repository";

/**
 * State transition for a content item. The state machine and the
 * approve/publish permission gate are enforced here server-side using
 * the pure rules in @/lib/content-register — the UI only mirrors them.
 */

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 },
    );
  }
  const { id } = await params;
  let body: { to?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!isContentState(body.to)) {
    return NextResponse.json(
      { error: "Body must be { to: <content state> }" },
      { status: 400 },
    );
  }
  const item = await getContentItem(id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!canTransition(user.role, item.state, body.to)) {
    return NextResponse.json(
      {
        error:
          "Insufficient permissions for this transition (approve/publish requires admin or trustee)",
      },
      { status: 403 },
    );
  }
  const result = validateTransition(item.state, body.to, {
    hasPublishedUrl: itemHasPublishedUrl(item),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: 409 });
  }
  const mutation = await transitionContentItem(
    id,
    item.state,
    body.to,
    user.email,
  );
  if (mutation.status === "not_found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (mutation.status === "conflict") {
    return NextResponse.json(
      { error: "Item changed since it was loaded; reload and retry" },
      { status: 409 },
    );
  }
  return NextResponse.json(mutation.item);
}
