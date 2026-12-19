import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-auth";
import {
  canEditContentRegister,
  isContentPlatform,
  isValidPublishedUrl,
} from "@/lib/content-register";
import { upsertContentVariant } from "@/lib/content-register-repository";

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
      { error: "publishedUrl must be a valid http(s) URL or empty" },
      { status: 400 },
    );
  }
  const item = await upsertContentVariant(
    id,
    {
      platform: body.platform,
      title: str(body.title),
      caption: str(body.caption),
      body: str(body.body),
      publishedUrl: publishedUrl?.trim(),
    },
    user.email,
  );
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(item);
}
