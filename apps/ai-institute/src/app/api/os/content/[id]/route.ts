import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  canEditContentItem,
  canEditContentRegister,
  canViewContentRegister,
} from "@/lib/content-register";
import {
  getContentItem,
  listContentHistory,
  updateContentItem,
} from "@/lib/content-register-repository";

/** Single content item + its audit history; PATCH edits register fields. */

export async function GET(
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
  if (!canViewContentRegister(user.role)) {
    return NextResponse.json(
      { error: "Insufficient permissions" },
      { status: 403 },
    );
  }
  const { id } = await params;
  const item = await getContentItem(id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const history = await listContentHistory(id);
  return NextResponse.json({ item, history });
}

export async function PATCH(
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
  if (!canEditContentRegister(user.role)) {
    return NextResponse.json(
      { error: "Insufficient permissions" },
      { status: 403 },
    );
  }
  const { id } = await params;
  const existing = await getContentItem(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!canEditContentItem(user.role, existing.state)) {
    return NextResponse.json(
      { error: "Approved/published items require approver rights to edit" },
      { status: 403 },
    );
  }
  try {
    const body = await request.json();
    const str = (v: unknown) => (typeof v === "string" ? v : undefined);
    const item = await updateContentItem(
      id,
      {
        title: str(body.title),
        idea: str(body.idea),
        curriculumRef: str(body.curriculumRef),
        homeworkCta: str(body.homeworkCta),
        notes: str(body.notes),
      },
      user.email,
    );
    if (!item) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(item);
  } catch {
    return NextResponse.json(
      { error: "Failed to update content item" },
      { status: 500 },
    );
  }
}
