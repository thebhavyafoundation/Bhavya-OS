import { describe, expect, it, vi, beforeEach } from "vitest";

import {
  clearGithubOpsCache,
  getGithubOps,
  mapCommit,
  mapIssue,
  mapPullRequest,
  GITHUB_TOKEN_ENV,
} from "@/lib/github-ops";

/**
 * GitHub ops guards: the /os/github page must show real GitHub data or an
 * honest absence — never seeded numbers, never a fake success, and never
 * the token anywhere a client could see it.
 */

const TOKEN = "test-token-must-never-leak";
const ENV = { [GITHUB_TOKEN_ENV]: TOKEN };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const PR = {
  number: 85,
  title: "ICM inventory",
  html_url: "https://github.com/thebhavyafoundation/Bhavya-OS/pull/85",
  draft: true,
  user: { login: "thebhavyafoundation" },
  head: { ref: "ops/icm-inventory" },
  base: { ref: "master" },
  updated_at: "2026-12-18T10:00:00Z",
};
const COMMIT = {
  sha: "25b4b55abcdef0123456789",
  html_url: "https://github.com/thebhavyafoundation/Bhavya-OS/commit/25b4b55",
  author: { login: "thebhavyafoundation" },
  commit: {
    message: "docs: anchor\n\nbody",
    author: { name: "Manohar", date: "2026-12-19T09:00:00Z" },
  },
};
const ISSUE = {
  number: 7,
  title: "Claims wording",
  html_url: "https://github.com/thebhavyafoundation/Bhavya-OS/issues/7",
  user: { login: "thebhavyafoundation" },
  labels: [{ name: "truth" }],
  updated_at: "2026-12-19T08:00:00Z",
};

function happyFetch() {
  return vi.fn(async (url: string | URL | Request) => {
    const path = String(url);
    if (path.includes("/pulls")) return jsonResponse([PR]);
    if (path.includes("/check-runs"))
      return jsonResponse({
        check_runs: [
          {
            name: "CI",
            status: "completed",
            conclusion: "success",
            html_url: "https://example.invalid/check",
            started_at: "2026-12-19T09:01:00Z",
          },
        ],
      });
    if (path.includes("/commits")) return jsonResponse([COMMIT]);
    if (path.includes("/actions/runs"))
      return jsonResponse({
        workflow_runs: [
          {
            id: 1,
            name: "CI",
            head_branch: "master",
            event: "push",
            status: "completed",
            conclusion: "failure",
            html_url: "https://example.invalid/run",
            created_at: "2026-12-19T09:00:00Z",
          },
        ],
      });
    if (path.includes("/issues"))
      // GitHub mixes PRs into the issues list; they must be filtered out.
      return jsonResponse([ISSUE, { ...ISSUE, number: 85, pull_request: {} }]);
    return jsonResponse({}, 404);
  }) as unknown as typeof fetch;
}

beforeEach(() => clearGithubOpsCache());

describe("getGithubOps", () => {
  it("reports missing-token without calling GitHub", async () => {
    const fetchFn = vi.fn() as unknown as typeof fetch;
    const result = await getGithubOps({ env: {}, fetchFn });
    expect(result.status).toBe("missing-token");
    if (result.status === "missing-token") {
      expect(result.tokenEnv).toBe(GITHUB_TOKEN_ENV);
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("treats a blank token as missing", async () => {
    const result = await getGithubOps({
      env: { [GITHUB_TOKEN_ENV]: "   " },
      fetchFn: vi.fn() as unknown as typeof fetch,
    });
    expect(result.status).toBe("missing-token");
  });

  it("maps live data, including draft PRs and PR-filtered issues", async () => {
    const result = await getGithubOps({ env: ENV, fetchFn: happyFetch() });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.pullRequests.items).toEqual([
      expect.objectContaining({ number: 85, draft: true, headBranch: "ops/icm-inventory" }),
    ]);
    expect(result.issues.items.map((i) => i.number)).toEqual([7]);
    expect(result.checks.items[0]).toMatchObject({ name: "CI", conclusion: "success" });
    expect(result.checks.commitSha).toBe("25b4b55");
    expect(result.workflowRuns.items[0]).toMatchObject({ conclusion: "failure" });
    expect(result.commits.items[0]).toMatchObject({
      shortSha: "25b4b55",
      message: "docs: anchor",
    });
  });

  it("sends the token only in the Authorization header, never in the result", async () => {
    const fetchFn = happyFetch();
    const result = await getGithubOps({ env: ENV, fetchFn });
    expect(JSON.stringify(result)).not.toContain(TOKEN);
    for (const call of (fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls) {
      const init = call[1] as RequestInit;
      expect(init.method).toBe("GET");
      expect((init.headers as Record<string, string>).Authorization).toBe(
        `Bearer ${TOKEN}`,
      );
      expect(String(call[0])).not.toContain(TOKEN);
    }
  });

  it("total API failure is an error state, not empty success", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ message: "Bad credentials" }, 401),
    ) as unknown as typeof fetch;
    const result = await getGithubOps({ env: ENV, fetchFn });
    expect(result.status).toBe("error");
    if (result.status === "error") {
      expect(result.message).toContain("401");
      expect(result.message).not.toContain(TOKEN);
    }
  });

  it("network failure is an error state, not empty success", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("socket hang up");
    }) as unknown as typeof fetch;
    const result = await getGithubOps({ env: ENV, fetchFn });
    expect(result.status).toBe("error");
  });

  it("one failing section errors honestly while others still render", async () => {
    const inner = happyFetch();
    const fetchFn = vi.fn(async (url: string | URL | Request, init?: RequestInit) =>
      String(url).includes("/issues")
        ? jsonResponse({}, 500)
        : inner(url as never, init),
    ) as unknown as typeof fetch;
    const result = await getGithubOps({ env: ENV, fetchFn });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.issues.error).toContain("500");
    expect(result.issues.items).toEqual([]);
    expect(result.pullRequests.items).toHaveLength(1);
  });

  it("empty repository data is ok with empty sections, distinct from error", async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) =>
      String(url).includes("/actions/runs")
        ? jsonResponse({ workflow_runs: [] })
        : jsonResponse([]),
    ) as unknown as typeof fetch;
    const result = await getGithubOps({ env: ENV, fetchFn });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.pullRequests.items).toEqual([]);
    expect(result.pullRequests.error).toBeUndefined();
    expect(result.checks.error).toContain("No commits");
  });

  it("caches successful results for the TTL and refetches after", async () => {
    const fetchFn = happyFetch();
    let now = 1_000_000;
    const opts = { env: ENV, fetchFn, now: () => now };
    await getGithubOps(opts);
    const callsAfterFirst = (fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    await getGithubOps(opts);
    expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      callsAfterFirst,
    );
    now += 11 * 60 * 1000;
    await getGithubOps(opts);
    expect(
      (fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length,
    ).toBeGreaterThan(callsAfterFirst);
  });

  it("does not cache errors, so a fixed token works on next load", async () => {
    const failing = vi.fn(async () => jsonResponse({}, 401)) as unknown as typeof fetch;
    expect((await getGithubOps({ env: ENV, fetchFn: failing })).status).toBe("error");
    expect((await getGithubOps({ env: ENV, fetchFn: happyFetch() })).status).toBe("ok");
  });
});

describe("mappers tolerate malformed payloads", () => {
  it("falls back instead of throwing", () => {
    expect(mapPullRequest(null).title).toBe("(untitled)");
    expect(mapCommit({}).shortSha).toBe("");
    expect(mapIssue({ labels: "nope" }).labels).toEqual([]);
  });
});
