import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { join } from "path";
import { existsSync, unlinkSync, mkdirSync } from "fs";
import { getAdaptedDatabase } from "@bhavya/database";
import { SqliteUserRepository } from "../repositories/sqlite-user-repository";
import { SqliteSessionRepository } from "../repositories/sqlite-session-repository";
import { hashSessionToken } from "../session-token";
import { initDatabase } from "../db";

const TEST_DB_DIR = join(process.cwd(), "bhavya-ai-lab", "test");
const TEST_DB_PATH = join(TEST_DB_DIR, "test-repos.db");

beforeAll(async () => {
  if (!existsSync(TEST_DB_DIR)) mkdirSync(TEST_DB_DIR, { recursive: true });
  await initDatabase();
});

afterAll(() => {
  try {
    const db = getAdaptedDatabase("ai-institute");
    db.close?.();
  } catch {
    /* ignore */
  }
  try {
    if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);
  } catch {
    /* ignore */
  }
});

describe("SqliteUserRepository", () => {
  it("should create and find a user", async () => {
    const repo = new SqliteUserRepository();
    const user = await repo.create({
      email: `repo-test-${Date.now()}@test.com`,
      name: "Repo Test",
      passwordHash: "hashed",
      role: "student",
    });

    expect(user.id).toBeDefined();
    expect(user.email).toContain("repo-test");

    const found = await repo.findById(user.id);
    expect(found).not.toBeNull();
    expect(found!.name).toBe("Repo Test");

    const db = getAdaptedDatabase("ai-institute");
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  });

  it("should find user by email", async () => {
    const email = `email-test-${Date.now()}@test.com`;
    const repo = new SqliteUserRepository();
    const user = await repo.create({
      email,
      name: "Email Test",
      passwordHash: "hashed",
    });

    const found = await repo.findByEmail(email);
    expect(found).not.toBeNull();
    expect(found!.id).toBe(user.id);

    const db = getAdaptedDatabase("ai-institute");
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  });
});

describe("SqliteSessionRepository", () => {
  it("should create and find a session", async () => {
    const userRepo = new SqliteUserRepository();
    const sessionRepo = new SqliteSessionRepository();

    const user = await userRepo.create({
      email: `session-test-${Date.now()}@test.com`,
      name: "Session Test",
      passwordHash: "hashed",
    });

    const session = await sessionRepo.create(user.id);
    expect(session.token).toBeDefined();
    expect(session.expiresAt).toBeDefined();

    const found = await sessionRepo.findByToken(session.token);
    expect(found).not.toBeNull();
    expect(found!.userId).toBe(user.id);

    const db = getAdaptedDatabase("ai-institute");
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  });

  it("stores only the token digest, never the plaintext token", async () => {
    const userRepo = new SqliteUserRepository();
    const sessionRepo = new SqliteSessionRepository();
    const user = await userRepo.create({
      email: `session-hash-${Date.now()}@test.com`,
      name: "Session Hash",
      passwordHash: "hashed",
    });

    const session = await sessionRepo.create(user.id);
    const db = getAdaptedDatabase("ai-institute");
    const row = db
      .prepare("SELECT token FROM sessions WHERE user_id = ?")
      .get(user.id) as { token: string };
    expect(row.token).toBe(await hashSessionToken(session.token));
    expect(row.token).not.toBe(session.token);

    // The stored digest itself is not a usable session token.
    expect(await sessionRepo.findByToken(row.token)).toBeNull();

    await sessionRepo.delete(session.token);
    expect(await sessionRepo.findByToken(session.token)).toBeNull();
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  });

  it("dual-reads a legacy plaintext row and upgrades it on use", async () => {
    const userRepo = new SqliteUserRepository();
    const sessionRepo = new SqliteSessionRepository();
    const user = await userRepo.create({
      email: `session-legacy-${Date.now()}@test.com`,
      name: "Session Legacy",
      passwordHash: "hashed",
    });

    const legacyToken = "f".repeat(96);
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const db = getAdaptedDatabase("ai-institute");
    db.prepare(
      "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)",
    ).run(legacyToken, user.id, expiresAt);

    const found = await sessionRepo.findByToken(legacyToken);
    expect(found).not.toBeNull();
    expect(found!.userId).toBe(user.id);

    const row = db
      .prepare("SELECT token FROM sessions WHERE user_id = ?")
      .get(user.id) as { token: string };
    expect(row.token).toBe(await hashSessionToken(legacyToken));

    await sessionRepo.delete(legacyToken);
    expect(await sessionRepo.findByToken(legacyToken)).toBeNull();
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  });
});
