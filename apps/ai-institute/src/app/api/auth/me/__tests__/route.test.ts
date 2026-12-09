import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const authState = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/api-auth", () => ({
  requireAuth: vi.fn(async () => authState.user),
  stripSensitive: (user: Record<string, unknown>) => {
    const { passwordHash: _passwordHash, ...safe } = user;
    return safe;
  },
}));

const studentState = vi.hoisted(() => ({
  profile: null as Record<string, unknown> | null,
  error: null as Error | null,
}));

vi.mock("@/lib/student-store", () => ({
  getStudentByUserId: vi.fn(async () => {
    if (studentState.error) throw studentState.error;
    return studentState.profile;
  }),
}));

import { GET } from "../route";

function makeRequest(): NextRequest {
  return new NextRequest("http://localhost/api/auth/me");
}

const adminUser = {
  id: "u_test_admin",
  email: "founder@example.com",
  name: "Founder",
  role: "admin",
  provider: "email",
  interests: [],
  onboardingComplete: false,
  passwordHash: "secret-hash",
  createdAt: "2026-12-09T00:00:00.000Z",
  updatedAt: "2026-12-09T00:00:00.000Z",
};

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = null;
    studentState.profile = null;
    studentState.error = null;
  });

  it("returns 401 when there is no session", async () => {
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: "Not authenticated" });
  });

  it("returns the user and student profile when both load", async () => {
    authState.user = adminUser;
    studentState.profile = { id: "s_1", userId: adminUser.id };

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toMatchObject({
      id: adminUser.id,
      role: "admin",
      email: adminUser.email,
    });
    expect(body.user.passwordHash).toBeUndefined();
    expect(body.student).toEqual({ id: "s_1", userId: adminUser.id });
  });

  /**
   * The defect: the student profile lives in a table that a fresh
   * deployment may not have yet. Looking it up must not take down the
   * authentication payload, or every signed-in user loses access to /os.
   */
  it("still returns the user when the student profile lookup fails", async () => {
    authState.user = adminUser;
    studentState.error = new Error("no such table: student_profiles");

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toMatchObject({
      id: adminUser.id,
      role: "admin",
      email: adminUser.email,
    });
    expect(body.student).toBeNull();
  });
});
