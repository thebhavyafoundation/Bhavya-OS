import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(__dirname, "../../../..");

// The bare specifier resolves to lib-cjs/node.js, which requires the native
// libsql addon and throws "Neon: unsupported Linux architecture" on Workers.
const BARE = 'require("@libsql/client")';

// Every production site that opens a remote Turso connection.
const REMOTE_CLIENT_SOURCES = [
  "packages/database/src/async-adapter.ts",
  "packages/auth/src/db.ts",
  "apps/ai-institute/src/lib/sqlite.ts",
];

describe("@libsql/client entry points", () => {
  it("loads the http entry without pulling in the native libsql addon", () => {
    require("@libsql/client/http");

    const native = Object.keys(require.cache).filter((p) =>
      /[\\/]node_modules[\\/]libsql[\\/]/.test(p),
    );
    assert.deepEqual(
      native,
      [],
      "the http entry must not load the native libsql addon",
    );
  });

  it("keeps every remote client site off the bare specifier", () => {
    for (const rel of REMOTE_CLIENT_SOURCES) {
      const abs = resolve(REPO, rel);
      assert.ok(existsSync(abs), `expected ${rel} to exist`);

      const source = readFileSync(abs, "utf8");
      const usesBare = source
        .split("\n")
        .some((line) => line.includes(BARE) && !line.trimStart().startsWith("*"));

      assert.equal(
        usesBare,
        false,
        `${rel} requires the bare @libsql/client entry, which breaks on Workers`,
      );
    }
  });
});
