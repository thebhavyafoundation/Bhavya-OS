import { NextRequest, NextResponse } from "next/server";
import { requireAuth, stripSensitive } from "@/lib/api-auth";
import { getStudentByUserId } from "@/lib/student-store";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // The student profile is optional and lives outside the auth tables, so
    // it can be unavailable on a deployment whose schema has not caught up.
    // Losing it must not take down the user payload: AuthProvider treats a
    // non-OK response as "signed out", which locks the UI out of /os.
    const student = await getStudentByUserId(user.id).catch((err: unknown) => {
      console.error("[api/auth/me] student profile unavailable", err);
      return null;
    });

    return NextResponse.json({
      user: stripSensitive(user),
      student,
    });
  } catch (err) {
    console.error("[api/auth/me] failed", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
