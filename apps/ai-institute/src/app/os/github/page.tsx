import type { ReactNode } from "react";
import { requirePolicy } from "@/lib/require-role";
import {
  getGithubOps,
  type GithubOpsResult,
  type GithubSection,
} from "@/lib/github-ops";
import { getLocalRepoState } from "@/lib/local-repo-state";
import {
  GitBranch,
  GitPullRequest,
  CircleDot,
  Workflow,
  GitCommitHorizontal,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

export const metadata = {
  title: "GitHub Intelligence | Bhavya Foundation",
  description: "Live read-only view of the Bhavya-OS repository on GitHub",
};

// Live operational data behind the route policy; never prerendered.
export const dynamic = "force-dynamic";

function when(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString("en-IN");
}

function conclusionBadge(status: string, conclusion: string | null) {
  const label = conclusion ?? status;
  const tone =
    conclusion === "success"
      ? "bg-green-500/10 text-green-400"
      : conclusion === "failure" || conclusion === "cancelled"
        ? "bg-red-500/10 text-red-400"
        : "bg-accent-gold/10 text-accent-gold";
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ${tone}`}>
      {label}
    </span>
  );
}

function Section<T>({
  title,
  icon,
  section,
  emptyText,
  children,
}: {
  title: string;
  icon: ReactNode;
  section: GithubSection<T>;
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-bg-secondary border border-border-primary rounded-xl overflow-hidden">
      <div className="px-4 py-3.5 border-b border-border-primary flex items-center gap-2">
        {icon}
        <span className="text-sm font-semibold text-text-primary">{title}</span>
        {!section.error && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-bg-primary text-text-tertiary">
            {section.items.length}
          </span>
        )}
      </div>
      {section.error ? (
        <div className="p-4 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-text-muted">{section.error}</p>
        </div>
      ) : section.items.length === 0 ? (
        <p className="p-4 text-xs text-text-muted">{emptyText}</p>
      ) : (
        <div className="divide-y divide-border-primary">{children}</div>
      )}
    </div>
  );
}

function OpsView({ data }: { data: Extract<GithubOpsResult, { status: "ok" }> }) {
  const drafts = data.pullRequests.items.filter((pr) => pr.draft).length;
  const failingChecks = data.checks.items.filter(
    (check) => check.conclusion === "failure",
  ).length;
  const cards = [
    { label: "Open pull requests (first 30 shown)", value: data.pullRequests },
    { label: "Draft pull requests (within first 30)", value: { items: Array(drafts) } },
    { label: "Open issues (first 30 shown)", value: data.issues },
    { label: "Failing checks (latest commit)", value: { items: Array(failingChecks) } },
  ];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="glass rounded-xl p-4">
            <div className="text-xs text-text-tertiary mb-2">{card.label}</div>
            <div className="text-2xl font-bold text-text-primary">
              {"error" in card.value && card.value.error
                ? "—"
                : card.value.items.length}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section
          title="Open pull requests"
          icon={<GitPullRequest className="w-4 h-4 text-accent-gold" />}
          section={data.pullRequests}
          emptyText="No open pull requests."
        >
          {data.pullRequests.items.map((pr) => (
            <a
              key={pr.number}
              href={pr.url}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-3 hover:bg-bg-primary/50 transition-colors block"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-text-primary truncate">
                  #{pr.number} {pr.title}
                </span>
                {pr.draft && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-text-muted/10 text-text-muted flex-shrink-0">
                    draft
                  </span>
                )}
                <ExternalLink className="w-3 h-3 text-text-muted flex-shrink-0" />
              </div>
              <p className="text-[11px] text-text-muted mt-0.5">
                {pr.author} · {pr.headBranch} → {pr.baseBranch} · updated{" "}
                {when(pr.updatedAt)}
              </p>
            </a>
          ))}
        </Section>

        <Section
          title={`CI checks${data.checks.commitSha ? ` · ${data.checks.commitSha}` : ""}`}
          icon={<ShieldCheck className="w-4 h-4 text-accent-gold" />}
          section={data.checks}
          emptyText="No checks reported for the latest commit."
        >
          {data.checks.items.map((check) => (
            <a
              key={check.name}
              href={check.url}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 hover:bg-bg-primary/50 transition-colors flex items-center justify-between gap-3"
            >
              <span className="text-sm text-text-primary truncate">{check.name}</span>
              {conclusionBadge(check.status, check.conclusion)}
            </a>
          ))}
        </Section>

        <Section
          title="Workflow runs"
          icon={<Workflow className="w-4 h-4 text-accent-gold" />}
          section={data.workflowRuns}
          emptyText="No workflow runs yet."
        >
          {data.workflowRuns.items.map((run) => (
            <a
              key={run.id}
              href={run.url}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 hover:bg-bg-primary/50 transition-colors block"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-text-primary truncate">{run.name}</span>
                {conclusionBadge(run.status, run.conclusion)}
              </div>
              <p className="text-[11px] text-text-muted mt-0.5">
                {run.branch} · {run.event} · {when(run.createdAt)}
              </p>
            </a>
          ))}
        </Section>

        <Section
          title="Open issues"
          icon={<CircleDot className="w-4 h-4 text-accent-gold" />}
          section={data.issues}
          emptyText="No open issues."
        >
          {data.issues.items.map((issue) => (
            <a
              key={issue.number}
              href={issue.url}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 hover:bg-bg-primary/50 transition-colors block"
            >
              <span className="text-sm text-text-primary">
                #{issue.number} {issue.title}
              </span>
              <p className="text-[11px] text-text-muted mt-0.5">
                {issue.author}
                {issue.labels.length > 0 ? ` · ${issue.labels.join(", ")}` : ""} ·
                updated {when(issue.updatedAt)}
              </p>
            </a>
          ))}
        </Section>
      </div>

      <div className="mt-6">
        <Section
          title="Recent commits"
          icon={<GitCommitHorizontal className="w-4 h-4 text-accent-gold" />}
          section={data.commits}
          emptyText="No commits found."
        >
          {data.commits.items.map((commit) => (
            <a
              key={commit.sha}
              href={commit.url}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 hover:bg-bg-primary/50 transition-colors flex items-center gap-3"
            >
              <span className="font-mono text-xs text-accent-gold flex-shrink-0">
                {commit.shortSha}
              </span>
              <span className="text-sm text-text-primary truncate flex-1">
                {commit.message}
              </span>
              <span className="text-[11px] text-text-muted flex-shrink-0">
                {commit.author} · {when(commit.committedAt)}
              </span>
            </a>
          ))}
        </Section>
      </div>

      <p className="text-[11px] text-text-muted mt-4">
        Live from GitHub · {data.repo} · fetched {when(data.fetchedAt)} · cached
        up to 10 minutes · read-only
      </p>
    </>
  );
}

export default async function GitHubPage() {
  await requirePolicy("/os/github");
  const [data, localRepo] = [await getGithubOps(), getLocalRepoState()];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary tracking-tight">
          GitHub Intelligence
        </h1>
        <p className="text-sm text-text-tertiary mt-2">
          Live read-only view of {data.repo} — pull requests, CI, workflow
          runs, commits and issues.
        </p>
      </div>

      {data.status === "missing-token" && (
        <div className="bg-bg-secondary border border-border-primary rounded-xl p-6 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-text-primary">
                Not connected to GitHub yet
              </p>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                No data is shown because the server has no GitHub token. The
                founder provisions a fine-grained, read-only token scoped to{" "}
                {data.repo} as the Cloudflare secret{" "}
                <span className="font-mono text-text-primary">{data.tokenEnv}</span>
                . Until then this page stays empty rather than showing seeded
                numbers.
              </p>
            </div>
          </div>
        </div>
      )}

      {data.status === "error" && (
        <div className="bg-bg-secondary border border-border-primary rounded-xl p-6 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-text-primary">
                GitHub data unavailable
              </p>
              <p className="text-xs text-text-muted mt-1">{data.message}</p>
            </div>
          </div>
        </div>
      )}

      {data.status === "ok" && <OpsView data={data} />}

      {/* This repository — live local checkout state */}
      <div className="mt-6 bg-bg-secondary border border-border-primary rounded-xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-border-primary flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-accent-gold" />
          <span className="text-sm font-semibold text-text-primary">
            This repository
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-gold/10 text-accent-gold">
            live local state
          </span>
        </div>
        <div className="px-4 py-3.5">
          {localRepo.available ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-text-tertiary">
              <span>
                branch{" "}
                <span className="font-semibold text-text-primary">
                  {localRepo.branch}
                </span>
              </span>
              <span title={localRepo.headSubject}>
                HEAD{" "}
                <span className="font-mono text-text-primary">
                  {localRepo.headSha}
                </span>
              </span>
              <span>
                working tree{" "}
                <span className="font-semibold text-text-primary">
                  {localRepo.clean ? "clean" : "modified"}
                </span>
              </span>
              {localRepo.ahead !== undefined && localRepo.behind !== undefined && (
                <span>
                  vs upstream{" "}
                  <span className="font-semibold text-text-primary">
                    +{localRepo.ahead}/-{localRepo.behind}
                  </span>
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              Git state unavailable in this runtime
              {localRepo.reason ? ` — ${localRepo.reason}` : ""}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
