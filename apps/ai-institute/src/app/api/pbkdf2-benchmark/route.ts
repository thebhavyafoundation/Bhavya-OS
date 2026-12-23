// TEMPORARY preview-only measurement route for the 2026-12-23 PBKDF2
// iteration decision (docs/security/2026-12-19-auth-hardening-design.md §5).
// Removed before merge; never ships to production.
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ALLOWED = new Set([1_000, 100_000, 130_000, 160_000, 180_000, 210_000, 600_000, 700_000]);

export async function GET(request: Request) {
  const iterations = Number(new URL(request.url).searchParams.get("iterations"));
  if (!ALLOWED.has(iterations)) {
    return NextResponse.json({ error: "iterations not allowed" }, { status: 400 });
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("benchmark-password-not-a-credential"),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const start = performance.now();
  await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as unknown as BufferSource, iterations },
    key,
    256,
  );
  const deriveMs = performance.now() - start;
  return NextResponse.json(
    { iterations, derive_ms: Math.round(deriveMs * 100) / 100 },
    { headers: { "cache-control": "no-store" } },
  );
}
