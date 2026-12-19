import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  canEditContentRegister,
  canViewContentRegister,
  filterContentItems,
  isContentPlatform,
  isContentState,
} from "@/lib/content-register";
import {
  createContentItem,
  listContentItems,
} from "@/lib/content-register-repository";

/**
 * Content OS register API. Role-gated server-side (admin/trustee/staff);
 * no posting integration — published URLs are entered manually after
 * posting on each platform.
 */

export async function GET(request: NextRequest) {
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
  try {
    const { searchParams } = new URL(request.url);
    const state = searchParams.get("state") ?? "";
    const platform = searchParams.get("platform") ?? "";
    const items = await listContentItems();
    return NextResponse.json(
      filterContentItems(items, {
        query: searchParams.get("q") ?? "",
        state: isContentState(state) ? state : "",
        platform: isContentPlatform(platform) ? platform : "",
      }),
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to list content items" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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
  try {
    const body = await request.json();
    if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    const item = await createContentItem(
      {
        title: body.title.trim(),
        idea: typeof body.idea === "string" ? body.idea : "",
        curriculumRef:
          typeof body.curriculumRef === "string" ? body.curriculumRef : "",
        homeworkCta:
          typeof body.homeworkCta === "string" ? body.homeworkCta : "",
        notes: typeof body.notes === "string" ? body.notes : "",
      },
      user.email,
    );
    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create content item" },
      { status: 500 },
    );
  }
}
