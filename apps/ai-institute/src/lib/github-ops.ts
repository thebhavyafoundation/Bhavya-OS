/**
 * GitHub operations — read-only, server-only.
 *
 * Live view of the foundation's own repository (open/draft PRs, CI checks
 * on the latest commit, workflow runs, recent commits, open issues) from
 * the GitHub REST API. Replaces the seeded github-os display on
 * /os/github: every number here comes from GitHub or is honestly absent.
 *
 * Secret handling:
 * - The token is read from the server environment variable named by
 *   GITHUB_TOKEN_ENV (provisioned by the founder as a Cloudflare secret;
 *   a fine-grained read-only token scoped to this one repository is
 *   sufficient). It is never requested from, logged for, or returned to
 *   the client: it appears only in the outbound Authorization header.
 * - No NEXT_PUBLIC_* variant exists, so the value cannot be inlined into
 *   a client bundle. Importing this module from a client component
 *   throws at runtime.
 *
 * Honest states: missing token, API failure and empty results are
 * distinct. A failed request never degrades into fabricated or
 * zero-looking data; a section that failed carries its own error while
 * sections that succeeded still render.
 *
 * @module github-ops
 */

if (typeof window !== "undefined") {
  throw new Error("github-ops is server-only and must not run in the browser");
}

/** Name of the server env var holding the read-only GitHub token. */
export const GITHUB_TOKEN_ENV = "GITHUB_READONLY_TOKEN";
/** Optional env var overriding the repository ("owner/name"). */
export const GITHUB_REPO_ENV = "GITHUB_OPS_REPO";
export const DEFAULT_GITHUB_REPO = "thebhavyafoundation/Bhavya-OS";

/** Successful responses are cached in-process for this long (10 min). */
export const GITHUB_OPS_CACHE_TTL_MS = 10 * 60 * 1000;

const API_BASE = "https://api.github.com";
const REQUEST_TIMEOUT_MS = 8_000;

export interface GithubPullRequest {
  number: number;
  title: string;
  url: string;
  draft: boolean;
  author: string;
  headBranch: string;
  baseBranch: string;
  updatedAt: string;
}

export interface GithubCheckRun {
  name: string;
  status: string;
  conclusion: string | null;
  url: string;
  startedAt: string | null;
}

export interface GithubWorkflowRun {
  id: number;
  name: string;
  branch: string;
  event: string;
  status: string;
  conclusion: string | null;
  url: string;
  createdAt: string;
}

export interface GithubCommit {
  sha: string;
  shortSha: string;
  message: string;
  author: string;
  url: string;
  committedAt: string;
}

export interface GithubIssue {
  number: number;
  title: string;
  url: string;
  author: string;
  labels: string[];
  updatedAt: string;
}

/** One section of the view: real items, or an error explaining absence. */
export interface GithubSection<T> {
  items: T[];
  error?: string;
}

export type GithubOpsResult =
  | { status: "missing-token"; repo: string; tokenEnv: string }
  | { status: "error"; repo: string; message: string; httpStatus?: number }
  | {
      status: "ok";
      repo: string;
      fetchedAt: string;
      pullRequests: GithubSection<GithubPullRequest>;
      /** CI checks for the most recent commit on the default branch. */
      checks: GithubSection<GithubCheckRun> & { commitSha?: string };
      workflowRuns: GithubSection<GithubWorkflowRun>;
      commits: GithubSection<GithubCommit>;
      issues: GithubSection<GithubIssue>;
    };

export interface GithubOpsOptions {
  /** Injectable for tests; defaults to global fetch. */
  fetchFn?: typeof fetch;
  /** Injectable clock for cache tests. */
  now?: () => number;
  env?: Record<string, string | undefined>;
}

// ---------------------------------------------------------------- mapping

type Json = Record<string, unknown>;

function asRecord(value: unknown): Json {
  return value !== null && typeof value === "object" ? (value as Json) : {};
}
function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}
function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function mapPullRequest(raw: unknown): GithubPullRequest {
  const pr = asRecord(raw);
  return {
    number: num(pr.number),
    title: str(pr.title, "(untitled)"),
    url: str(pr.html_url),
    draft: pr.draft === true,
    author: str(asRecord(pr.user).login, "unknown"),
    headBranch: str(asRecord(pr.head).ref),
    baseBranch: str(asRecord(pr.base).ref),
    updatedAt: str(pr.updated_at),
  };
}

export function mapCheckRun(raw: unknown): GithubCheckRun {
  const run = asRecord(raw);
  return {
    name: str(run.name, "(unnamed check)"),
    status: str(run.status, "unknown"),
    conclusion: typeof run.conclusion === "string" ? run.conclusion : null,
    url: str(run.html_url),
    startedAt: typeof run.started_at === "string" ? run.started_at : null,
  };
}

export function mapWorkflowRun(raw: unknown): GithubWorkflowRun {
  const run = asRecord(raw);
  return {
    id: num(run.id),
    name: str(run.name, "(unnamed workflow)"),
    branch: str(run.head_branch),
    event: str(run.event),
    status: str(run.status, "unknown"),
    conclusion: typeof run.conclusion === "string" ? run.conclusion : null,
    url: str(run.html_url),
    createdAt: str(run.created_at),
  };
}

export function mapCommit(raw: unknown): GithubCommit {
  const commit = asRecord(raw);
  const inner = asRecord(commit.commit);
  const sha = str(commit.sha);
  const message = str(inner.message).split("\n")[0].trim();
  return {
    sha,
    shortSha: sha.slice(0, 7),
    message: message || "(no message)",
    author:
      str(asRecord(commit.author).login) ||
      str(asRecord(inner.author).name, "unknown"),
    url: str(commit.html_url),
    committedAt: str(asRecord(inner.author).date),
  };
}

export function mapIssue(raw: unknown): GithubIssue {
  const issue = asRecord(raw);
  return {
    number: num(issue.number),
    title: str(issue.title, "(untitled)"),
    url: str(issue.html_url),
    author: str(asRecord(issue.user).login, "unknown"),
    labels: asArray(issue.labels)
      .map((label) => str(asRecord(label).name))
      .filter(Boolean),
    updatedAt: str(issue.updated_at),
  };
}

/** The issues endpoint also returns PRs; those belong in the PR section. */
export function isPullRequest(raw: unknown): boolean {
  return "pull_request" in asRecord(raw);
}

// ---------------------------------------------------------------- fetching

class GithubApiError extends Error {
  constructor(
    message: string,
    readonly httpStatus?: number,
  ) {
    super(message);
  }
}

function describeHttpStatus(status: number): string {
  switch (status) {
    case 401:
      return "GitHub rejected the token (401). It may be expired or revoked.";
    case 403:
      return "GitHub denied access (403). The token may lack read access to this repository, or the rate limit is exhausted.";
    case 404:
      return "Repository not found (404). Check the repository name and that the token can see it.";
    case 429:
      return "GitHub rate limit reached (429). Try again later.";
    default:
      return `GitHub API request failed (HTTP ${status}).`;
  }
}

async function getJson(
  fetchFn: typeof fetch,
  token: string,
  path: string,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchFn(`${API_BASE}${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "bhavya-os-github-ops",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // Deliberately generic: transport errors can embed request details.
    throw new GithubApiError("Could not reach the GitHub API (network error or timeout).");
  }
  if (!response.ok) {
    // Response body is not echoed: status alone is enough to act on.
    throw new GithubApiError(describeHttpStatus(response.status), response.status);
  }
  return response.json();
}

async function section<T>(
  load: () => Promise<T[]>,
): Promise<GithubSection<T>> {
  try {
    return { items: await load() };
  } catch (error) {
    return {
      items: [],
      error:
        error instanceof GithubApiError
          ? error.message
          : "GitHub API request failed.",
    };
  }
}

// ---------------------------------------------------------------- cache

let cache: { repo: string; expiresAt: number; result: GithubOpsResult } | null =
  null;

/** Test hook: drop the in-process cache. */
export function clearGithubOpsCache(): void {
  cache = null;
}

function resolveRepo(env: Record<string, string | undefined>): string {
  const configured = env[GITHUB_REPO_ENV]?.trim();
  // Only accept a plain owner/name; anything else falls back to default
  // rather than letting env content shape arbitrary API paths.
  if (configured && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(configured)) {
    return configured;
  }
  return DEFAULT_GITHUB_REPO;
}

export async function getGithubOps(
  options: GithubOpsOptions = {},
): Promise<GithubOpsResult> {
  const env = options.env ?? process.env;
  const repo = resolveRepo(env);
  const token = env[GITHUB_TOKEN_ENV]?.trim();
  if (!token) {
    return { status: "missing-token", repo, tokenEnv: GITHUB_TOKEN_ENV };
  }

  const now = options.now ?? Date.now;
  if (cache && cache.repo === repo && cache.expiresAt > now()) {
    return cache.result;
  }

  const fetchFn = options.fetchFn ?? fetch;
  const base = `/repos/${repo}`;

  const [pullRequests, commits, workflowRuns, issues] = await Promise.all([
    section(async () =>
      asArray(
        await getJson(fetchFn, token, `${base}/pulls?state=open&per_page=30&sort=updated&direction=desc`),
      ).map(mapPullRequest),
    ),
    section(async () =>
      asArray(await getJson(fetchFn, token, `${base}/commits?per_page=15`)).map(
        mapCommit,
      ),
    ),
    section(async () =>
      asArray(
        asRecord(await getJson(fetchFn, token, `${base}/actions/runs?per_page=15`))
          .workflow_runs,
      ).map(mapWorkflowRun),
    ),
    section(async () =>
      asArray(
        await getJson(fetchFn, token, `${base}/issues?state=open&per_page=30&sort=updated&direction=desc`),
      )
        .filter((raw) => !isPullRequest(raw))
        .map(mapIssue),
    ),
  ]);

  // CI checks need a commit SHA; use the newest commit just fetched.
  const headSha = commits.items[0]?.sha;
  const checks: GithubSection<GithubCheckRun> & { commitSha?: string } = headSha
    ? {
        ...(await section(async () =>
          asArray(
            asRecord(
              await getJson(fetchFn, token, `${base}/commits/${headSha}/check-runs?per_page=30`),
            ).check_runs,
          ).map(mapCheckRun),
        )),
        commitSha: headSha.slice(0, 7),
      }
    : {
        items: [],
        error: commits.error
          ? "Checks unavailable because the latest commit could not be loaded."
          : "No commits found, so there are no checks to show.",
      };

  const sections = [pullRequests, commits, workflowRuns, issues, checks];
  if (sections.every((s) => s.error)) {
    // Total failure is an error state, never an all-empty "success".
    // Not cached, so fixing the token takes effect on the next load.
    return {
      status: "error",
      repo,
      message: pullRequests.error ?? "GitHub API request failed.",
    };
  }

  const result: GithubOpsResult = {
    status: "ok",
    repo,
    fetchedAt: new Date(now()).toISOString(),
    pullRequests,
    checks,
    workflowRuns,
    commits,
    issues,
  };
  cache = { repo, expiresAt: now() + GITHUB_OPS_CACHE_TTL_MS, result };
  return result;
}
