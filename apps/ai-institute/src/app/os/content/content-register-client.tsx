"use client";

/**
 * Content register UI: search/filter, item detail with platform
 * variants, state transitions and audit history. All rules are enforced
 * server-side by /api/os/content; this component only mirrors the pure
 * helpers from @/lib/content-register to disable impossible actions.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CONTENT_PLATFORMS,
  CONTENT_STATES,
  allowedTransitions,
  canApproveContent,
  canTransition,
  filterContentItems,
  itemHasPublishedUrl,
  type ContentHistoryEntry,
  type ContentItem,
  type ContentPlatform,
  type ContentState,
} from "@/lib/content-register";

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export function ContentRegisterClient({
  initialItems,
  role,
}: {
  initialItems: ContentItem[];
  role: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<ContentState | "">("");
  const [platform, setPlatform] = useState<ContentPlatform | "">("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItems[0]?.id ?? null,
  );
  const [history, setHistory] = useState<ContentHistoryEntry[]>([]);
  const [error, setError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [variantUrls, setVariantUrls] = useState<Record<string, string>>({});

  const visible = useMemo(
    () => filterContentItems(items, { query, state, platform }),
    [items, query, state, platform],
  );
  const selected = items.find((i) => i.id === selectedId) ?? null;
  const publishedCount = items.filter((i) => i.state === "PUBLISHED").length;

  function replaceItem(updated: ContentItem) {
    setItems((prev) =>
      prev.map((i) => (i.id === updated.id ? updated : i)),
    );
    router.refresh();
  }

  async function run(fn: () => Promise<void>) {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something failed");
    }
  }

  async function select(item: ContentItem) {
    setSelectedId(item.id);
    await run(async () => {
      const data = await api(`/api/os/content/${item.id}`);
      setHistory(data.history ?? []);
    });
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-text-tertiary">Items</div>
          <div className="text-2xl font-bold text-text-primary">
            {items.length}
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-text-tertiary">
            Published (URL recorded)
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {publishedCount}
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-text-tertiary">Your role</div>
          <div className="text-2xl font-bold text-text-primary">{role}</div>
          <div className="text-[11px] text-text-muted mt-1">
            {canApproveContent(role)
              ? "Can approve and publish"
              : "Approve/publish needs admin or trustee"}
          </div>
        </div>
      </div>

      {error && (
        <div className="glass rounded-xl p-4 mb-6 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title, idea, homework, URL…"
          className="glass rounded-lg px-3 py-2 text-sm text-text-primary flex-1 min-w-52"
        />
        <select
          value={state}
          onChange={(e) => setState(e.target.value as ContentState | "")}
          className="glass rounded-lg px-3 py-2 text-sm text-text-primary"
        >
          <option value="">All states</option>
          {CONTENT_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={platform}
          onChange={(e) =>
            setPlatform(e.target.value as ContentPlatform | "")
          }
          className="glass rounded-lg px-3 py-2 text-sm text-text-primary"
        >
          <option value="">All platforms</option>
          {CONTENT_PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="New idea title…"
          className="glass rounded-lg px-3 py-2 text-sm text-text-primary flex-1 min-w-52"
        />
        <button
          className="glass rounded-lg px-4 py-2 text-sm text-text-primary"
          onClick={() =>
            run(async () => {
              const item = await api("/api/os/content", {
                method: "POST",
                body: JSON.stringify({ title: newTitle }),
              });
              setItems((prev) => [item, ...prev]);
              setNewTitle("");
              setSelectedId(item.id);
              router.refresh();
            })
          }
        >
          Add idea
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          {visible.length === 0 && (
            <p className="text-sm text-text-tertiary">
              No items match. The register only shows real rows — nothing is
              seeded as published.
            </p>
          )}
          {visible.map((item) => (
            <button
              key={item.id}
              onClick={() => select(item)}
              className="glass rounded-xl p-4 w-full text-left"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-text-primary">
                  {item.title}
                </span>
                <span className="text-xs text-accent-gold">{item.state}</span>
              </div>
              <p className="text-sm text-text-tertiary mt-1">{item.idea}</p>
              <p className="text-[11px] text-text-muted mt-2">
                {item.variants.length} variant(s) ·{" "}
                {itemHasPublishedUrl(item)
                  ? "published URL recorded"
                  : "unpublished — no URL yet"}
              </p>
            </button>
          ))}
        </div>

        <div>
          {selected ? (
            <div className="glass rounded-xl p-5">
              <h2 className="text-xl font-bold text-text-primary">
                {selected.title}
              </h2>
              <p className="text-sm text-text-tertiary mt-1">
                {selected.idea}
              </p>
              {selected.homeworkCta && (
                <p className="text-sm text-text-secondary mt-3">
                  {selected.homeworkCta}
                </p>
              )}
              {selected.notes && (
                <p className="text-xs text-text-muted mt-2">
                  {selected.notes}
                </p>
              )}
              <p className="text-xs text-text-tertiary mt-3">
                State: <strong>{selected.state}</strong>
                {selected.curriculumRef &&
                  ` · Curriculum: ${selected.curriculumRef}`}
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {allowedTransitions(selected.state).map((to) => (
                  <button
                    key={to}
                    disabled={!canTransition(role, selected.state, to)}
                    className="glass rounded-lg px-3 py-1.5 text-sm text-text-primary disabled:opacity-40"
                    onClick={() =>
                      run(async () => {
                        const updated = await api(
                          `/api/os/content/${selected.id}/transition`,
                          {
                            method: "POST",
                            body: JSON.stringify({ to }),
                          },
                        );
                        replaceItem(updated);
                        const data = await api(
                          `/api/os/content/${selected.id}`,
                        );
                        setHistory(data.history ?? []);
                      })
                    }
                  >
                    → {to}
                  </button>
                ))}
              </div>

              <h3 className="font-semibold text-text-primary mt-6 mb-2">
                Platform variants
              </h3>
              <div className="space-y-3">
                {CONTENT_PLATFORMS.map((p) => {
                  const variant = selected.variants.find(
                    (v) => v.platform === p,
                  );
                  const urlValue =
                    variantUrls[`${selected.id}:${p}`] ??
                    variant?.publishedUrl ??
                    "";
                  return (
                    <div key={p} className="glass rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-text-primary capitalize">
                          {p}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {variant?.publishedUrl
                            ? "published"
                            : "draft / unpublished"}
                        </span>
                      </div>
                      {variant?.title && (
                        <p className="text-sm text-text-tertiary mt-1">
                          {variant.title}
                        </p>
                      )}
                      {variant?.body && (
                        <p className="text-xs text-text-muted mt-1">
                          {variant.body}
                        </p>
                      )}
                      <div className="flex gap-2 mt-2">
                        <input
                          value={urlValue}
                          onChange={(e) =>
                            setVariantUrls((prev) => ({
                              ...prev,
                              [`${selected.id}:${p}`]: e.target.value,
                            }))
                          }
                          placeholder="Published URL (after manual posting)"
                          className="glass rounded-lg px-3 py-1.5 text-sm text-text-primary flex-1"
                        />
                        <button
                          className="glass rounded-lg px-3 py-1.5 text-sm text-text-primary"
                          onClick={() =>
                            run(async () => {
                              const updated = await api(
                                `/api/os/content/${selected.id}/variants`,
                                {
                                  method: "PUT",
                                  body: JSON.stringify({
                                    platform: p,
                                    title: variant?.title ?? selected.title,
                                    caption: variant?.caption ?? "",
                                    body: variant?.body ?? "",
                                    publishedUrl: urlValue,
                                  }),
                                },
                              );
                              replaceItem(updated);
                            })
                          }
                        >
                          Save
                        </button>
                      </div>
                      {variant?.publishedUrl && (
                        <a
                          href={variant.publishedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-accent-gold break-all"
                        >
                          {variant.publishedUrl}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>

              <h3 className="font-semibold text-text-primary mt-6 mb-2">
                Audit history
              </h3>
              {history.length === 0 ? (
                <p className="text-xs text-text-muted">
                  Select the item again to load its history.
                </p>
              ) : (
                <ul className="space-y-1">
                  {history.map((h) => (
                    <li key={h.id} className="text-xs text-text-tertiary">
                      {h.createdAt} · {h.actorEmail || "system"} · {h.action}
                      {h.fromState || h.toState
                        ? ` (${h.fromState || "—"} → ${h.toState || "—"})`
                        : ""}
                      {h.detail ? ` — ${h.detail}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-text-tertiary">Select an item.</p>
          )}
        </div>
      </div>
    </div>
  );
}
