#!/usr/bin/env node
/**
 * PBKDF2-HMAC-SHA256 local benchmark.
 *
 * Purpose: measure the CPU cost of the password-hash iteration counts
 * considered in docs/security/2026-12-19-auth-hardening-design.md §5.
 * This measures THIS machine only (Node/OpenSSL pbkdf2Sync). It is not a
 * Cloudflare Workers measurement; Workers numbers must come from a preview
 * deployment's Workers Logs (see the design doc's measure-on-preview step).
 *
 * Usage: node apps/ai-institute/scripts/pbkdf2-benchmark.mjs [runs]
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import os from "node:os";

const COUNTS = [100_000, 210_000, 310_000, 600_000];
const RUNS = Math.max(1, Number(process.argv[2]) || 15);
// Benchmark input only — not a credential.
const PASSWORD = "benchmark-password-not-a-credential";

console.log(
  JSON.stringify({
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: os.cpus()[0]?.model,
    cpus: os.cpus().length,
    runs: RUNS,
  }),
);

for (const iterations of COUNTS) {
  // Warmup so first-run JIT/module costs do not pollute the sample.
  pbkdf2Sync(PASSWORD, randomBytes(16), iterations, 32, "sha256");
  const times = [];
  for (let i = 0; i < RUNS; i += 1) {
    const salt = randomBytes(16);
    const start = process.hrtime.bigint();
    pbkdf2Sync(PASSWORD, salt, iterations, 32, "sha256");
    times.push(Number(process.hrtime.bigint() - start) / 1e6);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)];
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  console.log(
    JSON.stringify({
      iterations,
      min_ms: +times[0].toFixed(2),
      median_ms: +median.toFixed(2),
      mean_ms: +mean.toFixed(2),
      max_ms: +times.at(-1).toFixed(2),
      all_ms: times.map((t) => +t.toFixed(1)),
    }),
  );
}
