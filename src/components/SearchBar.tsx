"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Search, X } from "lucide-react";
import type { Difficulty } from "@/types";

const DIFFICULTIES: { value: Difficulty | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const LANGUAGES = [
  "",
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "Ruby",
];

const DIFFICULTY_ACTIVE: Record<string, string> = {
  easy: "border-[var(--easy)] text-[var(--easy)] bg-[var(--easy-soft)]",
  medium: "border-[var(--medium)] text-[var(--medium)] bg-[var(--medium-soft)]",
  hard: "border-[var(--hard)] text-[var(--hard)] bg-[var(--hard-soft)]",
};

export default function SearchBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const q = params.get("q") ?? "";
  const difficulty = params.get("difficulty") ?? "";
  const language = params.get("language") ?? "";

  const push = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(params.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) next.set(k, v);
        else next.delete(k);
      });
      next.delete("page"); // reset pagination on filter change
      startTransition(() => router.push(`/?${next.toString()}`));
    },
    [params, router]
  );

  const hasFilters = q || difficulty || language;

  return (
    <div className="space-y-3">
      {/* Search input */}
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] pointer-events-none"
        />
        <input
          type="text"
          placeholder="Search issue titles…"
          defaultValue={q}
          onChange={(e) => push({ q: e.target.value })}
          className="w-full pl-9 pr-4 py-2.5 text-[13px] font-[family-name:var(--font-mono-display)]
            bg-[var(--paper-raised)] border border-[var(--line)] rounded
            text-[var(--ink)] placeholder:text-[var(--ink-soft)]
            focus:outline-none focus:ring-1 focus:ring-[var(--ink)]
            transition-shadow"
        />
        {isPending && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-[var(--ink-soft)] border-t-transparent animate-spin" />
        )}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Difficulty pills */}
        <div className="flex items-center gap-1">
          {DIFFICULTIES.map(({ value, label }) => {
            const isActive = difficulty === value;
            const activeClass =
              value && isActive ? DIFFICULTY_ACTIVE[value] : "";
            return (
              <button
                key={value}
                onClick={() => push({ difficulty: value })}
                className={`px-2.5 py-1 text-[11px] font-[family-name:var(--font-mono-display)] rounded border transition-colors
                  ${
                    isActive && !value
                      ? "border-[var(--ink)] text-[var(--ink)] bg-[var(--paper-raised)]"
                      : isActive && value
                      ? activeClass
                      : "border-[var(--line)] text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)] bg-[var(--paper-raised)]"
                  }
                `}
              >
                {label}
              </button>
            );
          })}
        </div>

        <span className="w-px h-4 bg-[var(--line)]" />

        {/* Language select */}
        <select
          value={language}
          onChange={(e) => push({ language: e.target.value })}
          className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] bg-[var(--paper-raised)] border border-[var(--line)] rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
        >
          <option value="">All languages</option>
          {LANGUAGES.filter(Boolean).map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        {/* Clear all */}
        {hasFilters && (
          <button
            onClick={() =>
              startTransition(() => router.push("/"))
            }
            className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors px-2 py-1 rounded hover:bg-[var(--paper-raised)]"
          >
            <X size={10} />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
