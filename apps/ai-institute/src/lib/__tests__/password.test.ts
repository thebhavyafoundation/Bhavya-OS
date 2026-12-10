import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, PBKDF2_ITERATIONS } from "../password";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function pbkdf2Hash(
  password: string,
  iterations: number,
): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return `pbkdf2$sha256$${iterations}$${toBase64(salt)}$${toBase64(
    new Uint8Array(bits),
  )}`;
}

describe("password.ts", () => {
  it("stores the documented PBKDF2 format", async () => {
    const hash = await hashPassword("correct horse battery staple");
    const parts = hash.split("$");
    expect(parts).toHaveLength(5);
    expect(parts[0]).toBe("pbkdf2");
    expect(parts[1]).toBe("sha256");
    expect(Number(parts[2])).toBe(PBKDF2_ITERATIONS);
    expect(atob(parts[3])).toHaveLength(16);
    expect(atob(parts[4])).toHaveLength(32);
  });

  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("s3cret-passphrase");
    await expect(verifyPassword("s3cret-passphrase", hash)).resolves.toEqual({
      valid: true,
      needsRehash: false,
    });
    await expect(verifyPassword("s3cret-passphras", hash)).resolves.toEqual({
      valid: false,
      needsRehash: false,
    });
  });

  it("uses a fresh salt for every hash", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a).not.toBe(b);
    expect(a.split("$")[3]).not.toBe(b.split("$")[3]);
  });

  it("accepts a legacy bcrypt hash and asks for a rehash", async () => {
    const { default: bcrypt } = await import("bcryptjs");
    const legacy = await bcrypt.hash("legacy-password", 10);
    await expect(verifyPassword("legacy-password", legacy)).resolves.toEqual({
      valid: true,
      needsRehash: true,
    });
    await expect(verifyPassword("wrong", legacy)).resolves.toEqual({
      valid: false,
      needsRehash: false,
    });
  });

  it("accepts a bare SHA-256 hex hash and asks for a rehash", async () => {
    const digest = new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode("hex-password"),
      ),
    );
    let hex = "";
    for (let i = 0; i < digest.length; i += 1) {
      hex += digest[i].toString(16).padStart(2, "0");
    }
    await expect(verifyPassword("hex-password", hex)).resolves.toEqual({
      valid: true,
      needsRehash: true,
    });
  });

  it("asks for a rehash when stored iterations are below target", async () => {
    const stored = await pbkdf2Hash("upgrade-me", 1_000);
    await expect(verifyPassword("upgrade-me", stored)).resolves.toEqual({
      valid: true,
      needsRehash: true,
    });
  });

  it("rejects malformed or unrecognised hashes without throwing", async () => {
    const malformed = [
      "",
      "plaintext",
      "pbkdf2$sha256$not-a-number$c2FsdA==$aGFzaA==",
      "pbkdf2$sha256$0$c2FsdA==$aGFzaA==",
      "pbkdf2$sha256$2000000$c2FsdA==$aGFzaA==",
      "pbkdf2$sha512$1000$c2FsdA==$aGFzaA==",
      "pbkdf2$sha256$1000$not-base64!$aGFzaA==",
      "pbkdf2$sha256$1000$c2FsdA==",
      "pbkdf2$sha256$1000$c2FsdA==$dG9vLXNob3J0",
      "pbkdf2$sha256$1000$c2FsdA==$!!!",
    ];
    for (const stored of malformed) {
      await expect(
        verifyPassword("anything", stored),
        `stored value: ${stored}`,
      ).resolves.toEqual({ valid: false, needsRehash: false });
    }
  });
});
