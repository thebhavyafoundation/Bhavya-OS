import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { hashSessionToken } from "../session-token";
import type { SessionRow, SessionStore } from "../db";

// ─── Test doubles ────────────────────────────────────────────────────────────
//
// Local adapter: @bhavya/database is mocked with a Map-backed fake whose
// prepare() dispatches on the exact SQL strings db.ts issues (and throws
// on anything else, pinning the SQL). Remote adapter: the /http entry
// point is substituted with the real @libsql/client Node entry against
// an in-memory database, so the identical SQL executes for real.

const hoisted = vi.hoisted(() => ({
  sessions: new Map<string, SessionRow>(),
  users: new Map<
    string,
    { id: string; email: string; name: string; role: string }
  >(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  remoteClient: null as any,
}));

vi.mock("@bhavya/database", () => ({
  getAdaptedDatabase: () => ({
    prepare(sql: string) {
      return {
        get(arg: string) {
          if (sql === "SELECT user_id, expires_at FROM sessions WHERE token = ?") {
            const row = hoisted.sessions.get(arg);
            return row ? { ...row } : undefined;
          }
          if (sql === "SELECT id, email, name, role FROM users WHERE id = ?") {
            const row = hoisted.users.get(arg);
            return row ? { ...row } : undefined;
          }
          throw new Error(`Unexpected SQL in fake local db: ${sql}`);
        },
        run(...args: string[]) {
          if (sql === "DELETE FROM sessions WHERE token = ? OR token = ?") {
            hoisted.sessions.delete(args[0]);
            hoisted.sessions.delete(args[1]);
            return;
          }
          if (sql === "UPDATE sessions SET token = ? WHERE token = ?") {
            const row = hoisted.sessions.get(args[1]);
            if (row) {
              if (hoisted.sessions.has(args[0])) {
                throw new Error("UNIQUE constraint failed: sessions.token");
              }
              hoisted.sessions.delete(args[1]);
              hoisted.sessions.set(args[0], row);
            }
            return;
          }
          throw new Error(`Unexpected SQL in fake local db: ${sql}`);
        },
      };
    },
  }),
}));

vi.mock("@libsql/client/http", async () => {
  const actual =
    await vi.importActual<typeof import("@libsql/client")>("@libsql/client");
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createClient: (config: any) => {
      const client = actual.createClient(config);
      hoisted.remoteClient = client;
      return client;
    },
  };
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const FUTURE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST = new Date(Date.now() - 60 * 1000).toISOString();
const TOKEN = "f".repeat(96); // shape of a real cookie token (48 bytes hex)

const ENV_KEYS = [
  "AUTH_DATABASE_URL",
  "AUTH_DATABASE_TOKEN",
  "TURSO_DATABASE_URL",
  "TURSO_AUTH_TOKEN",
] as const;
const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  hoisted.sessions.clear();
  hoisted.users.clear();
  hoisted.remoteClient = null;
  vi.resetModules();
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
});

function fakeStore(seed: Record<string, SessionRow>) {
  const rows = new Map(Object.entries(seed));
  const getCalls: string[] = [];
  const store: SessionStore = {
    async getSession(storedValue) {
      getCalls.push(storedValue);
      const row = rows.get(storedValue);
      return row ? { ...row } : undefined;
    },
    async deleteSessionBoth(hashed, presented) {
      rows.delete(hashed);
      rows.delete(presented);
    },
    async upgradeSession(plaintext, hashed) {
      const row = rows.get(plaintext);
      if (row) {
        if (rows.has(hashed)) throw new Error("UNIQUE constraint failed");
        rows.delete(plaintext);
        rows.set(hashed, row);
      }
    },
  };
  return { store, rows, getCalls };
}

// ─── Core dual-read logic ────────────────────────────────────────────────────

describe("findSessionWithStore (dual-read core)", () => {
  it("finds a hashed row by cookie token and never exposes the stored value", async () => {
    const { findSessionWithStore } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    const { store } = fakeStore({
      [hashed]: { user_id: "u1", expires_at: FUTURE },
    });

    const session = await findSessionWithStore(store, TOKEN);
    expect(session).toEqual({ user_id: "u1", expires_at: FUTURE });
    expect(session).not.toHaveProperty("token");
  });

  it("accepts a legacy plaintext row, upgrades it, and hits the digest next time", async () => {
    const { findSessionWithStore } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    const { store, rows } = fakeStore({
      [TOKEN]: { user_id: "u1", expires_at: FUTURE },
    });

    await expect(findSessionWithStore(store, TOKEN)).resolves.toEqual({
      user_id: "u1",
      expires_at: FUTURE,
    });
    expect(rows.has(TOKEN)).toBe(false);
    expect(rows.get(hashed)).toEqual({ user_id: "u1", expires_at: FUTURE });

    // Second lookup resolves via the digest form.
    await expect(findSessionWithStore(store, TOKEN)).resolves.toEqual({
      user_id: "u1",
      expires_at: FUTURE,
    });
  });

  it("rejects the stored digest presented as a cookie (replay guard)", async () => {
    const { findSessionWithStore } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    const { store, getCalls } = fakeStore({
      [hashed]: { user_id: "u1", expires_at: FUTURE },
    });

    await expect(findSessionWithStore(store, hashed)).resolves.toBeNull();
    // The guard must not even attempt a plaintext lookup of the digest.
    expect(getCalls).not.toContain(hashed);
  });

  it("rejects the digest as cookie after a legacy upgrade too", async () => {
    const { findSessionWithStore } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    const { store } = fakeStore({
      [TOKEN]: { user_id: "u1", expires_at: FUTURE },
    });

    await findSessionWithStore(store, TOKEN); // upgrades
    await expect(findSessionWithStore(store, hashed)).resolves.toBeNull();
  });

  it("deletes both forms of an expired session and rejects it", async () => {
    const { findSessionWithStore } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    const { store, rows } = fakeStore({
      [hashed]: { user_id: "u1", expires_at: PAST },
      [TOKEN]: { user_id: "u1", expires_at: PAST },
    });

    await expect(findSessionWithStore(store, TOKEN)).resolves.toBeNull();
    expect(rows.size).toBe(0);
  });

  it("deletes an expired legacy-only row and rejects it", async () => {
    const { findSessionWithStore } = await import("../db");
    const { store, rows } = fakeStore({
      [TOKEN]: { user_id: "u1", expires_at: PAST },
    });

    await expect(findSessionWithStore(store, TOKEN)).resolves.toBeNull();
    expect(rows.size).toBe(0);
  });

  it("still returns the session when the upgrade write fails", async () => {
    const { findSessionWithStore } = await import("../db");
    const { store, rows } = fakeStore({
      [TOKEN]: { user_id: "u1", expires_at: FUTURE },
    });
    store.upgradeSession = async () => {
      throw new Error("database is locked");
    };

    await expect(findSessionWithStore(store, TOKEN)).resolves.toEqual({
      user_id: "u1",
      expires_at: FUTURE,
    });
    // Row stays legacy; the next request retries the upgrade.
    expect(rows.has(TOKEN)).toBe(true);
  });

  it("returns null for unknown tokens", async () => {
    const { findSessionWithStore } = await import("../db");
    const { store } = fakeStore({});
    await expect(findSessionWithStore(store, TOKEN)).resolves.toBeNull();
    await expect(
      findSessionWithStore(store, "sha256:" + "0".repeat(64)),
    ).resolves.toBeNull();
  });
});

// ─── Local adapter (better-sqlite3 shape, mocked @bhavya/database) ──────────

describe("findSession / validateSession (local adapter)", () => {
  it("finds hashed rows, upgrades legacy rows, rejects digest replay", async () => {
    const { findSession } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    hoisted.sessions.set(hashed, { user_id: "u1", expires_at: FUTURE });
    await expect(findSession(TOKEN)).resolves.toEqual({
      user_id: "u1",
      expires_at: FUTURE,
    });
    await expect(findSession(hashed)).resolves.toBeNull();

    hoisted.sessions.clear();
    hoisted.sessions.set(TOKEN, { user_id: "u2", expires_at: FUTURE });
    await expect(findSession(TOKEN)).resolves.toEqual({
      user_id: "u2",
      expires_at: FUTURE,
    });
    expect(hoisted.sessions.has(TOKEN)).toBe(false);
    expect(hoisted.sessions.has(hashed)).toBe(true);
  });

  it("deletes both forms on expiry", async () => {
    const { findSession } = await import("../db");
    const hashed = await hashSessionToken(TOKEN);
    hoisted.sessions.set(hashed, { user_id: "u1", expires_at: PAST });
    hoisted.sessions.set(TOKEN, { user_id: "u1", expires_at: PAST });

    await expect(findSession(TOKEN)).resolves.toBeNull();
    expect(hoisted.sessions.size).toBe(0);
  });

  it("validateSession resolves a legacy cookie to the user, fails closed otherwise", async () => {
    const { validateSession } = await import("../validate-session");
    hoisted.users.set("u1", {
      id: "u1",
      email: "learner@example.test",
      name: "Learner",
      role: "learner",
    });
    hoisted.sessions.set(TOKEN, { user_id: "u1", expires_at: FUTURE });

    const requestWith = (value?: string) =>
      ({
        cookies: {
          get: () => (value === undefined ? undefined : { value }),
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      }) as any;

    await expect(validateSession(requestWith(TOKEN))).resolves.toEqual({
      id: "u1",
      email: "learner@example.test",
      name: "Learner",
      role: "learner",
    });
    // Stored digest replayed as cookie, and missing cookie: both null.
    const hashed = await hashSessionToken(TOKEN);
    await expect(validateSession(requestWith(hashed))).resolves.toBeNull();
    await expect(validateSession(requestWith())).resolves.toBeNull();
  });
});

// ─── Remote adapter (real SQL via in-memory libSQL) ─────────────────────────

describe("findSession (remote adapter, in-memory libSQL)", () => {
  it("dual-reads, upgrades, guards replay, and cleans expiry in real SQL", async () => {
    process.env.AUTH_DATABASE_URL = ":memory:";
    const { findSession } = await import("../db");

    // First call creates (and captures) the client; it rejects because
    // the schema is not seeded yet (validateSession is the fail-closed
    // layer). Then seed schema through the captured client.
    await expect(findSession("warmup")).rejects.toThrow();
    const client = hoisted.remoteClient;
    expect(client).not.toBeNull();
    await client.execute(
      "CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id TEXT, expires_at TEXT)",
    );
    await client.execute(
      "CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, name TEXT, role TEXT)",
    );

    const hashed = await hashSessionToken(TOKEN);
    const legacyToken = "e".repeat(96);
    const legacyHashed = await hashSessionToken(legacyToken);
    const expiredToken = "d".repeat(96);
    await client.execute({
      sql: "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?)",
      args: [
        hashed, "u1", FUTURE,
        legacyToken, "u2", FUTURE,
        expiredToken, "u3", PAST,
      ],
    });

    // Hashed row (as written by ai-institute since #96) is visible.
    await expect(findSession(TOKEN)).resolves.toEqual({
      user_id: "u1",
      expires_at: FUTURE,
    });
    // Digest replay is rejected.
    await expect(findSession(hashed)).resolves.toBeNull();

    // Legacy row accepted and upgraded in place.
    await expect(findSession(legacyToken)).resolves.toEqual({
      user_id: "u2",
      expires_at: FUTURE,
    });
    const upgraded = await client.execute({
      sql: "SELECT token FROM sessions WHERE user_id = ?",
      args: ["u2"],
    });
    expect(upgraded.rows[0].token).toBe(legacyHashed);
    await expect(findSession(legacyHashed)).resolves.toBeNull();

    // Expired legacy row rejected and deleted.
    await expect(findSession(expiredToken)).resolves.toBeNull();
    const remaining = await client.execute(
      "SELECT COUNT(*) AS n FROM sessions WHERE user_id = 'u3'",
    );
    expect(Number(remaining.rows[0].n)).toBe(0);
  });
});
