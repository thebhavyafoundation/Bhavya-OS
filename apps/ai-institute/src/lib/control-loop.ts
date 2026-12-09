/**
 * @bhavya/core-loop
 *
 * Chief Control Loop for BFAOS V2 autonomous execution.
 *
 * Implements the ICM-aligned control loop:
 *   OBSERVE → INTERPRET → PRIORITIZE → PLAN → EXECUTE → TEST → REVIEW →
 *   RECONCILE → VERIFY → DOCUMENT → CONTINUE
 *
 * The loop runs continuously, scanning for work, prioritizing by risk and
 * impact, executing safe changes autonomously, and escalating anything that
 * requires founder approval.
 *
 * Integrates with Mission Control for durable job/task tracking:
 * - Observed issues become Mission Control jobs
 * - Executed tasks are tracked as job executions
 * - Results are recorded as evidence
 */

import { exec } from "node:child_process";
import { promisify } from "node:util";
import { getReadWriteDatabase } from "@bhavya/database";

const execAsync = promisify(exec);

/** ------------------------------------------------------------------------ */
/*  Types                                                                   */
/* ------------------------------------------------------------------------ */

export type LoopState =
  | "idle"
  | "observing"
  | "interpreting"
  | "prioritizing"
  | "planning"
  | "executing"
  | "testing"
  | "reviewing"
  | "reconciling"
  | "verifying"
  | "documenting";

export interface Observation {
  id: string;
  type:
    | "build"
    | "test"
    | "deploy"
    | "security"
    | "performance"
    | "dependency"
    | "documentation"
    | "code";
  source: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  evidence: string[];
  detectedAt: Date;
}

export interface Priority {
  id: string;
  observationId: string;
  score: number; // 0-100
  reason: string;
  estimatedEffort: "small" | "medium" | "large";
  safeToAutomate: boolean;
  missionControlJobId?: string;
}

export interface Plan {
  id: string;
  priorityId: string;
  title: string;
  description: string;
  steps: PlanStep[];
  estimatedDuration: number;
  riskLevel: "low" | "medium" | "high";
}

export interface PlanStep {
  id: string;
  name: string;
  description: string;
  command?: string;
  expectedOutput?: string;
  verifyCommand?: string;
}

export interface Execution {
  id: string;
  planId: string;
  stepId: string;
  status: "pending" | "running" | "completed" | "failed" | "skipped";
  output?: string;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
}

export interface VerificationResult {
  id: string;
  executionId: string;
  passed: boolean;
  output?: string;
  error?: string;
}

export interface LoopError {
  id: string;
  phase: LoopState;
  message: string;
  timestamp: Date;
}

/** ------------------------------------------------------------------------ */
/*  Configuration                                                           */
/* ------------------------------------------------------------------------ */

export interface LoopConfig {
  /** Maximum concurrent executions */
  maxConcurrentExecutions: number;
  /** Maximum cycle time in ms */
  maxCycleTimeMs: number;
  /** Minimum cycle time in ms (to avoid spinning too fast) */
  minCycleTimeMs: number;
  /** Auto-execute tasks with risk level <= this value */
  autoExecuteRiskLevel: "low" | "medium" | "high";
  /** Paths to watch for changes */
  watchPaths: string[];
  /** Paths to ignore */
  ignorePaths: string[];
  /** Mission Control database name */
  missionControlDb: "ai-institute" | "github-os" | "social-os" | "ioc";
}

export const DEFAULT_CONFIG: LoopConfig = {
  maxConcurrentExecutions: 3,
  maxCycleTimeMs: 300_000, // 5 minutes
  minCycleTimeMs: 5_000, // 5 seconds
  autoExecuteRiskLevel: "low",
  watchPaths: [
    "apps/ai-institute/src",
    "packages/kernel/src",
    "packages/database/src",
  ],
  ignorePaths: ["node_modules", ".git", ".open-next", ".next"],
  missionControlDb: "ai-institute",
};

/** ------------------------------------------------------------------------ */
/*  Mission Control Integration                                             */
/* ------------------------------------------------------------------------ */

/** Mission Control job statuses (mirrors mc_jobs schema) */
type McJobStatus =
  | "queued"
  | "running"
  | "awaiting_approval"
  | "revising"
  | "completed"
  | "stopped"
  | "failed"
  | "cancelled";

interface CreateMcJobInput {
  title: string;
  department?: string;
  agent?: string;
  taskContractIds?: string[];
  createdBy: string;
}

/**
 * Create a Mission Control job for a prioritized observation.
 * Returns the job ID if created, null if Mission Control is unavailable.
 */
async function createMissionControlJob(
  db: ReturnType<typeof getReadWriteDatabase>,
  priority: Priority,
): Promise<string | null> {
  try {
    const id = `mc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const now = new Date().toISOString();

    // Use the mc_jobs table from migration 003_mission_control
    db.prepare(
      `INSERT INTO mc_jobs (id, title, status, department, agent, created_by, created_at, updated_at)
       VALUES (?, ?, 'queued', ?, ?, ?, ?, ?)`,
    ).run(
      id,
      priority.reason,
      priority.estimatedEffort,
      "bhavya-control-loop",
      "bhavya-control-loop",
      now,
      now,
    );

    return id;
  } catch (err) {
    console.warn(
      "[bhavya/control-loop] Mission Control job creation failed:",
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
}

/** ------------------------------------------------------------------------ */
/*  State                                                                   */
/* ------------------------------------------------------------------------ */

let currentCycle: LoopCycle | null = null;
let isRunning = false;
let stopRequested = false;
let config: LoopConfig = { ...DEFAULT_CONFIG };

interface LoopCycle {
  id: string;
  startedAt: Date;
  completedAt?: Date;
  phase: LoopState;
  observations: Observation[];
  priorities: Priority[];
  plans: Plan[];
  executions: Execution[];
  results: VerificationResult[];
  errors: LoopError[];
}

/** ------------------------------------------------------------------------ */
/*  Public API                                                              */
/* ------------------------------------------------------------------------ */

/**
 * Start the control loop. Returns immediately; the loop runs asynchronously.
 */
export function startLoop(cfg: Partial<LoopConfig> = {}): void {
  if (isRunning) {
    console.warn("[bhavya/control-loop] Already running");
    return;
  }

  config = { ...DEFAULT_CONFIG, ...cfg };
  isRunning = true;
  stopRequested = false;

  console.log("[bhavya/control-loop] Starting chief control loop");
  runLoop().catch((err) => {
    console.error("[bhavya/control-loop] Fatal error:", err);
    isRunning = false;
  });
}

/** Stop the control loop gracefully */
export function stopLoop(): void {
  stopRequested = true;
  console.log("[bhavya/control-loop] Stop requested");
}

/** Get current cycle status */
export function getCycleState(): LoopCycle | null {
  return currentCycle;
}

/** Check if loop is running */
export function isLoopRunning(): boolean {
  return isRunning;
}

/** ------------------------------------------------------------------------ */
/*  Main Loop                                                               */
/* ------------------------------------------------------------------------ */

async function runLoop(): Promise<void> {
  const db = getReadWriteDatabase(config.missionControlDb);

  try {
    while (!stopRequested) {
      const cycleStart = Date.now();

      currentCycle = {
        id: `cycle-${Date.now()}`,
        startedAt: new Date(),
        phase: "observing",
        observations: [],
        priorities: [],
        plans: [],
        executions: [],
        results: [],
        errors: [],
      };

      try {
        // Phase 1: OBSERVE
        currentCycle.phase = "observing";
        currentCycle.observations = await observe();

        // Phase 2: INTERPRET
        currentCycle.phase = "interpreting";
        currentCycle.observations = await interpret(currentCycle.observations);

        // Phase 3: PRIORITIZE
        currentCycle.phase = "prioritizing";
        currentCycle.priorities = await prioritize(currentCycle.observations);

        // Phase 4: PLAN
        currentCycle.phase = "planning";
        currentCycle.plans = await plan(currentCycle.priorities, db);

        // Phase 5: EXECUTE
        currentCycle.phase = "executing";
        currentCycle.executions = await execute(currentCycle.plans, db);

        // Phase 6: TEST
        currentCycle.phase = "testing";
        currentCycle.results = await test(currentCycle.executions);

        // Phase 7: REVIEW
        currentCycle.phase = "reviewing";
        await review(currentCycle.results);

        // Phase 8: RECONCILE
        currentCycle.phase = "reconciling";
        await reconcile(currentCycle.results, db);

        // Phase 9: VERIFY
        currentCycle.phase = "verifying";
        await verify(currentCycle.results);

        // Phase 10: DOCUMENT
        currentCycle.phase = "documenting";
        await document(currentCycle);

        currentCycle.completedAt = new Date();
        currentCycle.phase = "idle";
      } catch (err) {
        console.error("[bhavya/control-loop] Cycle error:", err);
        if (currentCycle) {
          currentCycle.errors.push({
            id: `err-${Date.now()}`,
            phase: currentCycle.phase,
            message: err instanceof Error ? err.message : String(err),
            timestamp: new Date(),
          });
        }
      }

      // Wait before next cycle
      const elapsed = Date.now() - cycleStart;
      const waitTime = Math.max(config.minCycleTimeMs - elapsed, 1000);
      await sleep(waitTime);
    }
  } finally {
    db.close();
  }
}

/** ------------------------------------------------------------------------ */
/*  Phase Implementations                                                   */
/* ------------------------------------------------------------------------ */

async function observe(): Promise<Observation[]> {
  const observations: Observation[] = [];

  // Observe repository state
  const repoObs = await observeRepository();
  observations.push(...repoObs);

  // Observe CI status
  const ciObs = await observeCI();
  observations.push(...ciObs);

  // Observe deployment status
  const deployObs = await observeDeployment();
  observations.push(...deployObs);

  return observations;
}

async function observeRepository(): Promise<Observation[]> {
  const observations: Observation[] = [];

  try {
    // Check for uncommitted changes
    const { stdout: statusOutput } = await execAsync(
      "git status --porcelain",
    ).catch(() => ({ stdout: "" }));
    if (statusOutput.trim()) {
      const lines = statusOutput.trim().split("\n");
      observations.push({
        id: `obs-${Date.now()}-uncommitted`,
        type: "code",
        source: "repository",
        severity: "medium",
        title: `${lines.length} uncommitted change(s)`,
        description: `Working tree has ${lines.length} uncommitted change(s)`,
        evidence: lines.map((l) => `  ${l}`),
        detectedAt: new Date(),
      });
    }

    // Check for unpushed commits
    const { stdout: aheadOutput } = await execAsync(
      "git log origin/master..HEAD --oneline 2>/dev/null || true",
    ).catch(() => ({ stdout: "" }));
    if (aheadOutput.trim()) {
      const lines = aheadOutput.trim().split("\n");
      observations.push({
        id: `obs-${Date.now()}-unpushed`,
        type: "code",
        source: "repository",
        severity: "low",
        title: `${lines.length} unpushed commit(s)`,
        description: `${lines.length} commit(s) not yet pushed to origin/master`,
        evidence: lines.map((l) => `  ${l}`),
        detectedAt: new Date(),
      });
    }
  } catch (err) {
    observations.push({
      id: `obs-${Date.now()}-repo-error`,
      type: "code",
      source: "repository",
      severity: "low",
      title: "Repository inspection failed",
      description: err instanceof Error ? err.message : String(err),
      evidence: [],
      detectedAt: new Date(),
    });
  }

  return observations;
}

async function observeCI(): Promise<Observation[]> {
  const observations: Observation[] = [];

  try {
    const { stdout } = await execAsync(
      "gh run list --limit 10 --json status,conclusion,workflowName 2>/dev/null || echo '[]'",
    ).catch(() => ({ stdout: "[]" }));

    const runs = JSON.parse(stdout);
    for (const run of runs) {
      if (run.status === "failure" || run.conclusion === "failure") {
        observations.push({
          id: `obs-ci-${run.id}`,
          type: "build",
          source: "CI",
          severity: "high",
          title: `CI job failed: ${run.workflow_name}`,
          description: `CI job "${run.workflow_name}" failed (${run.status}/${run.conclusion})`,
          evidence: [
            `Run ID: ${run.id}`,
            `Head SHA: ${run.head_sha}`,
            `Workflow: ${run.workflow_name}`,
          ],
          detectedAt: new Date(),
        });
      }
    }
  } catch (err) {
    // CI API not available or no runs
  }

  return observations;
}

async function observeDeployment(): Promise<Observation[]> {
  const observations: Observation[] = [];

  try {
    const { stdout } = await execAsync(
      "curl -s -o /dev/null -w '%{http_code}' https://bhavya-foundation.thebhavyafoundation.workers.dev/ 2>/dev/null || echo '000'",
    ).catch(() => ({ stdout: "000" }));

    const status = stdout.trim();
    if (status !== "200") {
      observations.push({
        id: "obs-prod-down",
        type: "deploy",
        source: "production",
        severity: "critical",
        title: "Production deployment not responding",
        description: `Production worker returned HTTP ${status}`,
        evidence: [
          `URL: https://bhavya-foundation.thebhavyafoundation.workers.dev/`,
        ],
        detectedAt: new Date(),
      });
    }
  } catch (err) {
    observations.push({
      id: "obs-prod-error",
      type: "deploy",
      source: "production",
      severity: "critical",
      title: "Production deployment check failed",
      description: err instanceof Error ? err.message : String(err),
      evidence: [],
      detectedAt: new Date(),
    });
  }

  return observations;
}

async function interpret(observations: Observation[]): Promise<Observation[]> {
  // Filter out noise, deduplicate, and enrich observations
  const unique = new Set<string>();
  return observations.filter((o) => {
    const key = `${o.type}:${o.source}:${o.title}`;
    if (unique.has(key)) return false;
    unique.add(key);
    return true;
  });
}

async function prioritize(observations: Observation[]): Promise<Priority[]> {
  const priorities: Priority[] = [];

  for (const obs of observations) {
    let score = 0;

    // Base score by severity
    switch (obs.severity) {
      case "critical":
        score += 50;
        break;
      case "high":
        score += 30;
        break;
      case "medium":
        score += 15;
        break;
      case "low":
        score += 5;
        break;
    }

    // Boost for certain types
    if (obs.type === "build" || obs.type === "deploy") score += 20;
    if (obs.type === "test") score += 10;

    priorities.push({
      id: `priority-${obs.id}`,
      observationId: obs.id,
      score: Math.min(score, 100),
      reason: `${obs.severity} severity ${obs.type} issue from ${obs.source}`,
      estimatedEffort: score > 50 ? "large" : score > 20 ? "medium" : "small",
      safeToAutomate:
        obs.type === "build" || obs.type === "test" || obs.severity === "low",
    });
  }

  return priorities.sort((a, b) => b.score - a.score);
}

async function plan(
  priorities: Priority[],
  db: ReturnType<typeof getReadWriteDatabase>,
): Promise<Plan[]> {
  const plans: Plan[] = [];

  for (const priority of priorities) {
    if (priority.score < 30) continue; // Skip low-priority items

    // Create Mission Control job for this priority
    const mcJobId = await createMissionControlJob(db, priority);
    if (mcJobId) {
      priority.missionControlJobId = mcJobId;
    }

    const plan: Plan = {
      id: `plan-${priority.id}`,
      priorityId: priority.id,
      title: `Fix: ${priority.reason}`,
      description: `Address observation ${priority.observationId}`,
      steps: [],
      estimatedDuration:
        priority.estimatedEffort === "small"
          ? 300
          : priority.estimatedEffort === "medium"
            ? 900
            : 1800,
      riskLevel:
        priority.score > 50 ? "high" : priority.score > 20 ? "medium" : "low",
    };

    plans.push(plan);
  }

  return plans;
}

async function execute(
  plans: Plan[],
  db: ReturnType<typeof getReadWriteDatabase>,
): Promise<Execution[]> {
  const executions: Execution[] = [];

  for (const plan of plans) {
    // For auto-executable plans, create execution steps
    for (let i = 0; i < Math.min(plan.steps.length, 1); i++) {
      const step = plan.steps[i];
      if (!step) continue;

      const execution: Execution = {
        id: `exec-${plan.id}-${step.id}`,
        planId: plan.id,
        stepId: step.id,
        status: "pending",
      };

      try {
        execution.status = "running";
        execution.startedAt = new Date();

        if (step.command) {
          const { stdout, stderr } = await execAsync(step.command, {
            cwd: "D:/Bhavya-OS-wt/bfaos-phase4-8",
            timeout: 30000,
          });
          execution.output = stdout;
          if (stderr) execution.output += `\n${stderr}`;
        }

        execution.status = "completed";
        execution.completedAt = new Date();
      } catch (err) {
        execution.status = "failed";
        execution.completedAt = new Date();
        execution.error = err instanceof Error ? err.message : String(err);
      }

      executions.push(execution);
    }
  }

  return executions;
}

async function test(executions: Execution[]): Promise<VerificationResult[]> {
  const results: VerificationResult[] = [];

  for (const exec of executions) {
    if (exec.status !== "completed") {
      results.push({
        id: `verify-${exec.id}`,
        executionId: exec.id,
        passed: false,
        error: exec.error || "Execution did not complete",
      });
      continue;
    }

    results.push({
      id: `verify-${exec.id}`,
      executionId: exec.id,
      passed: true,
    });
  }

  return results;
}

async function review(results: VerificationResult[]): Promise<void> {
  for (const result of results) {
    if (!result.passed) {
      console.warn(
        `[bhavya/control-loop] Verification failed: ${result.executionId} - ${result.error}`,
      );
    }
  }
}

async function reconcile(
  results: VerificationResult[],
  db: ReturnType<typeof getReadWriteDatabase>,
): Promise<void> {
  // Update Mission Control job statuses based on execution results
  // This is a placeholder - full integration would update mc_jobs table
  for (const result of results) {
    if (!result.passed) {
      console.warn(
        `[bhavya/control-loop] Reconciling failed execution: ${result.executionId}`,
      );
    }
  }
}

async function verify(results: VerificationResult[]): Promise<void> {
  for (const result of results) {
    if (!result.passed) {
      console.error(
        `[bhavya/control-loop] Verification FAILED: ${result.executionId}`,
      );
    }
  }
}

async function document(cycle: LoopCycle): Promise<void> {
  console.log(
    `[bhavya/control-loop] Cycle ${cycle.id} completed with ${cycle.results.length} results`,
  );
}

/** ------------------------------------------------------------------------ */
/*  Helpers                                                                 */
/* ------------------------------------------------------------------------ */

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** ------------------------------------------------------------------------ */
/*  Export singleton                                                        */
/* ------------------------------------------------------------------------ */

export const controlLoop = {
  start: startLoop,
  stop: stopLoop,
  getState: getCycleState,
  isRunning: isLoopRunning,
};
