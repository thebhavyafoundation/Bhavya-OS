"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface Msg {
  from: "user" | "bhavya";
  text: string;
  links?: { label: string; href: string }[];
}

const STARTERS = [
  "Courses kaise shuru karun?",
  "Meri progress kya hai?",
  "Agla lesson kaunsa hai?",
  "Volunteer kaise banun?",
];

/**
 * Robot Bhavya assistant — floating icon, panel chat.
 * Offset above the lesson sticky Agla bar on lesson pages so it never
 * covers Ho gaya / Agla. Mobile: full-sheet. Reduced-motion: no float.
 * Answers come from /api/assistant, permission-scoped server-side.
 */
export function BhavyaAssistant() {
  const pathname = usePathname() ?? "";
  const onLesson = /\/lessons\//.test(pathname);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [role, setRole] = useState<string>("public");
  const [messages, setMessages] = useState<Msg[]>([
    {
      from: "bhavya",
      text: "Namaste! Main Bhavya assistant hoon — robot presenter Bhavya ka saathi. Bhavya Foundation, courses ya apni progress ke baare mein poochho. Public jaankari sabko, tumhari progress sirf tumhe.",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setMessages((m) => [...m, { from: "user", text: q }]);
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = (await res.json()) as {
        answer?: string;
        error?: string;
        links?: { label: string; href: string }[];
        role?: string;
      };
      if (data.role) setRole(data.role);
      setMessages((m) => [
        ...m,
        {
          from: "bhavya",
          text: data.answer || data.error || "Abhi jawab nahi de paaya.",
          links: data.links,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { from: "bhavya", text: "Network atak gaya — phir se poochho." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed right-4 z-50 print:hidden"
      style={{ bottom: onLesson ? "calc(5.5rem + env(safe-area-inset-bottom))" : "1rem" }}
    >
      {open && (
        <section
          aria-label="Bhavya assistant"
          className="mb-3 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-[#bd9651]/40 bg-[#fffefa] shadow-2xl"
        >
          <header className="flex items-center gap-3 bg-[#102a22] px-4 py-3 text-[#f6f2e8]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/imagery/robot-bhavya.svg"
              alt=""
              className="h-11 w-11 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-lg leading-tight">Bhavya</p>
              <p className="text-xs opacity-80">
                Assistant · {role === "public" ? "public jaankari" : `${role} access`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Band karo"
              className="flex h-11 w-11 items-center justify-center rounded-full text-xl hover:bg-white/10"
            >
              ×
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={msg.from === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    msg.from === "user"
                      ? "max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-[#183c30] px-3.5 py-2.5 text-sm text-[#f6f2e8]"
                      : "max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-[#f6f2e8] px-3.5 py-2.5 text-sm text-[#24342c]"
                  }
                >
                  {msg.text}
                  {msg.links && msg.links.length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-2">
                      {msg.links.map((link) => (
                        <Link
                          key={link.href + link.label}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-[#bd9651] px-3 py-1 text-xs font-semibold text-[#183c30]"
                        >
                          {link.label} →
                        </Link>
                      ))}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-[#526d4b]">Bhavya soch raha hai…</p>}
          </div>

          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {STARTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                className="rounded-full bg-[#e9e2d2] px-3 py-1.5 text-xs font-medium text-[#183c30]"
              >
                {s}
              </button>
            ))}
          </div>

          <form
            className="flex gap-2 border-t border-[#e9e2d2] p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <label className="sr-only" htmlFor="bhavya-assistant-input">
              Sawaal likho
            </label>
            <input
              id="bhavya-assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Sawaal likho…"
              maxLength={500}
              className="min-h-11 flex-1 rounded-full border border-[#d8cfb8] bg-white px-4 text-base text-[#24342c] outline-none focus:border-[#bd9651]"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-full bg-[#bd9651] px-5 font-semibold text-[#102a22] disabled:opacity-50"
            >
              Bhejo
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Bhavya assistant band karo" : "Bhavya assistant se poochho"}
        aria-expanded={open}
        className="ml-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#bd9651] bg-[#102a22] shadow-xl transition-transform hover:scale-105 motion-safe:animate-[bhavya-float_4s_ease-in-out_infinite]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/imagery/robot-bhavya.svg"
          alt=""
          className="h-full w-full object-cover"
        />
      </button>
      <style>{`@keyframes bhavya-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
    </div>
  );
}
