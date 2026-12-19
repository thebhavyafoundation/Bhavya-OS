import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  canEditContentItem,
  canEditContentRegister,
  isContentPlatform,
  isValidPublishedUrl,
} from "@/lib/content-register";
import {
  getContentItem,
  upsertContentVariant,
} from "@/lib/content-register-repository";

/**
 * Upsert the single variant for (item, platform): title/caption/body and
 * the manually-entered published URL. No posting API is called — the
 * URL is recorded after a human posts on the platform.
 */

export async function PUT(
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
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!isContentPlatform(body.platform)) {
    return NextResponse.json(
      { error: "Body must include a valid platform" },
      { status: 400 },
    );
  }
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const publishedUrl = str(body.publishedUrl);
  if (publishedUrl && !isValidPublishedUrl(publishedUrl.trim())) {
    return NextResponse.json(
      { error: "publishedUrl must be a valid https URL or empty" },
      { status: 400 },
    );
  }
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
  const result = await upsertContentVariant(
    id,
    existing.state,
    {
      platform: body.platform,
      title: str(body.title),
      caption: str(body.caption),
      body: str(body.body),
      publishedUrl: publishedUrl?.trim(),
    },
    user.email,
  );
  if (result.status === "not_found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (result.status === "conflict") {
    return NextResponse.json(
      { error: "Item changed since it was loaded; reload and retry" },
      { status: 409 },
    );
  }
  return NextResponse.json(result.item);
}
