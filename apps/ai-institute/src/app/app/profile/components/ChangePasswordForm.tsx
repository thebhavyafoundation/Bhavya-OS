"use client";

import { useState } from "react";

/**
 * Change-password form for the authenticated user.
 * Posts current + new password to PUT /api/auth/password, which verifies
 * the current password server-side before rotating the hash.
 *
 * Phone rules (founder feedback 2026-12-23): inputs are 16px so iOS
 * Safari does not zoom the page on focus, every target is at least
 * 44px tall, the submit button is full-width on phones, and error /
 * success messages are announced (role="alert" / role="status") at a
 * readable size instead of 12px text.
 */
export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || "Password change failed");
      } else {
        setMessage("Password changed successfully.");
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setError("Password change failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full min-h-[48px] px-4 py-3 rounded-xl bg-bg-secondary border border-border-primary text-text-primary text-base placeholder-text-muted focus:outline-none focus:border-border-focus transition-colors";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="current-password"
          className="mb-1.5 block text-sm font-medium text-text-tertiary"
        >
          Current password
        </label>
        <input
          id="current-password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </div>
      <div>
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-sm font-medium text-text-tertiary"
        >
          New password
        </label>
        <input
          id="new-password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClass}
          placeholder="8+ characters"
        />
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-400/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-lg bg-green-400/10 px-3 py-2 text-sm text-green-800 dark:text-green-300"
        >
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="min-h-[48px] w-full rounded-xl bg-accent-gold px-5 py-3 text-base font-semibold text-text-primary transition-colors hover:bg-accent-gold-hover disabled:opacity-30 sm:w-auto"
      >
        {loading ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}
