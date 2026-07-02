import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Calendar, MessageCircle, Star } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import type { ScoredIssue } from "@/types";
import DifficultyBadge from "@/components/DifficultyBadge";
import ScoreBreakdown from "@/components/ScoreBreakdown";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function IssuePage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: issue } = await supabase
    .from("issues")
    .select("*, repo:repos(*)")
    .eq("id", id)
    .single();

  if (!issue) notFound();

  const typed = issue as ScoredIssue;
  const repo = typed.repo;
  const age = formatDistanceToNow(new Date(typed.github_created_at), {
    addSuffix: true,
  });
  const createdFormatted = format(new Date(typed.github_created_at), "MMM d, yyyy");

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
      {/* Back nav */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors mb-6"
      >
        <ArrowLeft size={11} />
        Back to search
      </Link>

      {/* Card */}
      <div className="flex">
        <div
          className={`w-1.5 shrink-0 rounded-l ${
            typed.difficulty === "easy"
              ? "bg-[var(--easy)]"
              : typed.difficulty === "medium"
              ? "bg-[var(--medium)]"
              : "bg-[var(--hard)]"
          }`}
        />
        <div className="flex-1 bg-[var(--paper-raised)] border border-l-0 border-[var(--line)] rounded-r px-5 py-4">
          {/* Repo + difficulty */}
          <div className="flex items-start justify-between gap-3 mb-2">
            {repo && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] bg-[var(--paper)] border border-[var(--line)] rounded px-1.5 py-0.5">
                  {repo.owner}/{repo.name}
                </span>
                {repo.language && (
                  <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
                    {repo.language}
                  </span>
                )}
              </div>
            )}
            <DifficultyBadge difficulty={typed.difficulty} score={typed.difficulty_score} />
          </div>

          {/* Title */}
          <h1 className="text-xl font-medium text-[var(--ink)] leading-snug mb-4">
            {typed.title}
          </h1>

          {/* Meta strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] mb-4 pb-4 border-b border-[var(--line)]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={11} />
              opened {age} ({createdFormatted})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={11} />
              {typed.signal_comment_count} comment{typed.signal_comment_count !== 1 ? "s" : ""}
            </span>
            {repo && (
              <span className="inline-flex items-center gap-1.5">
                <Star size={11} />
                {(typed.signal_repo_stars / 1000).toFixed(1)}k stars
              </span>
            )}
          </div>

          {/* Issue body preview */}
          {typed.body && (
            <div className="mb-4 pb-4 border-b border-[var(--line)]">
              <p className="text-[12px] text-[var(--ink-soft)] leading-relaxed line-clamp-6 whitespace-pre-wrap break-words">
                {typed.body}
              </p>
            </div>
          )}

          {/* Score breakdown */}
          <ScoreBreakdown issue={typed} />

          {/* CTA */}
          <div className="mt-4 pt-3 border-t border-[var(--line)]">
            <a
              href={typed.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-[family-name:var(--font-mono-display)] font-medium
                bg-[var(--ink)] text-[var(--paper)] px-3 py-2 rounded
                hover:opacity-90 transition-opacity"
            >
              <ExternalLink size={12} />
              Open on GitHub
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
