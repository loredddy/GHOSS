import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ScoredIssue, IssueStatus } from "@/types";
import SearchBar from "@/components/SearchBar";
import IssueList from "@/components/IssueList";
import Pagination from "@/components/Pagination";
import AuthButton from "@/components/AuthButton";
import HeroIssue from "@/components/HeroIssue";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    difficulty?: string;
    language?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 20;

export default async function Home({ searchParams }: PageProps) {
  const params = await searchParams;
  const q = params.q ?? "";
  const difficulty = params.difficulty ?? "";
  const language = params.language ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const supabase = await createClient();

  // Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user
    ? (
        await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single()
      ).data
    : null;

  // Issue search — mirror the API route logic here for SSR (avoids
  // a round-trip fetch to our own API from the server)
  let issueQuery = supabase
    .from("issues")
    .select("*, repo:repos(*)", { count: "exact" })
    .eq("state", "open")
    .order("difficulty_score", { ascending: true })
    .order("fetched_at", { ascending: false });

  if (q) issueQuery = issueQuery.ilike("title", `%${q}%`);
  if (difficulty && ["easy", "medium", "hard"].includes(difficulty)) {
    issueQuery = issueQuery.eq("difficulty", difficulty);
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  issueQuery = issueQuery.range(from, to);

  const { data: issues, count } = await issueQuery;
  const total = count ?? 0;

  // Per-issue user status for the signed-in user
  let userStatuses: Record<string, IssueStatus> = {};
  if (user && issues && issues.length > 0) {
    const issueIds = issues.map((i: ScoredIssue) => i.id);
    const { data: ui } = await supabase
      .from("user_issues")
      .select("issue_id, status")
      .eq("user_id", user.id)
      .in("issue_id", issueIds);
    if (ui) {
      userStatuses = Object.fromEntries(
        ui.map((r: { issue_id: string; status: IssueStatus }) => [r.issue_id, r.status])
      );
    }
  }

  const isFirstVisit = !q && !difficulty && !language && page === 1;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      {/* Header */}
      <header className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-[13px] font-[family-name:var(--font-mono-display)] font-bold tracking-[0.2em] uppercase text-[var(--ink)] mb-0.5">
            OSS Issue Finder
          </h1>
          <p className="text-[12px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
            real difficulty ratings, not just labels
          </p>
        </div>
        <AuthButton profile={profile} />
      </header>

      {/* Hero: product demo card, only shown on the unfiltered first view */}
      {isFirstVisit && (
        <section className="mb-8">
          <p className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest mb-1">
            Here&apos;s what an easy issue actually looks like ↓
          </p>
          <HeroIssue />
          <p className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] mt-2">
            Every card shows the signals behind the rating. Search below to find one you can actually close.
          </p>
        </section>
      )}

      {/* Search */}
      <section className="mb-6">
        <Suspense>
          <SearchBar />
        </Suspense>
      </section>

      {/* Results header */}
      {!isFirstVisit && (
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
            {total === 0 ? "No results" : `${total} issue${total !== 1 ? "s" : ""}`}
            {q && (
              <> for &ldquo;<span className="text-[var(--ink)]">{q}</span>&rdquo;</>
            )}
          </p>
        </div>
      )}

      {/* Issue list */}
      <Suspense>
        <IssueList
          issues={(issues as ScoredIssue[]) ?? []}
          userStatuses={userStatuses}
          isLoggedIn={!!user}
        />
      </Suspense>

      {/* Pagination */}
      <div className="mt-6">
        <Suspense>
          <Pagination total={total} page={page} pageSize={PAGE_SIZE} />
        </Suspense>
      </div>

      {/* Footer */}
      <footer className="mt-12 pt-6 border-t border-[var(--line)]">
        <p className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] text-center">
          Issues fetched from{" "}
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-[var(--ink)]"
          >
            GitHub
          </a>
          {" · "}difficulty scored algorithmically · updated every 6h
        </p>
      </footer>
    </div>
  );
}
