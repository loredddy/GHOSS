"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Bookmark,
  Flag,
  CheckCircle,
  MessageCircle,
  Clock,
  Star,
  Tag,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import type { ScoredIssue, IssueStatus } from "@/types";
import DifficultyBadge from "./DifficultyBadge";
import ScoreBreakdown from "./ScoreBreakdown";

interface Props {
  issue: ScoredIssue;
  userStatus?: IssueStatus | null;
  onStatusChange?: (issueId: string, status: IssueStatus | null) => void;
  isLoggedIn: boolean;
}

const DIFFICULTY_BAR_COLOR = {
  easy: "bg-[var(--easy)]",
  medium: "bg-[var(--medium)]",
  hard: "bg-[var(--hard)]",
};

export default function IssueCard({
  issue,
  userStatus,
  onStatusChange,
  isLoggedIn,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);

  const repo = issue.repo;
  const age = formatDistanceToNow(new Date(issue.github_created_at), {
    addSuffix: false,
  });

  async function handleStatus(newStatus: IssueStatus) {
    if (!isLoggedIn || !onStatusChange) return;

    const target = userStatus === newStatus ? null : newStatus;
    setPendingStatus(target ?? "clearing");

    try {
      if (target === null) {
        await fetch(`/api/user-issues?issueId=${issue.id}`, { method: "DELETE" });
      } else {
        await fetch("/api/user-issues", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ issueId: issue.id, status: target }),
        });
      }
      onStatusChange(issue.id, target);
    } finally {
      setPendingStatus(null);
    }
  }

  return (
    <article className="flex group relative">
      {/* Left edge difficulty bar — the card's visual identity */}
      <div
        className={`w-1 shrink-0 rounded-l ${DIFFICULTY_BAR_COLOR[issue.difficulty]} transition-opacity group-hover:opacity-100`}
      />

      <div className="flex-1 bg-[var(--paper-raised)] border border-l-0 border-[var(--line)] rounded-r px-4 py-3 transition-shadow group-hover:shadow-sm">
        {/* Top row: repo + difficulty + action buttons */}
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            {repo && (
              <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] bg-[var(--paper)] border border-[var(--line)] rounded px-1.5 py-0.5">
                {repo.owner}/{repo.name}
              </span>
            )}
            {repo?.language && (
              <span className="text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
                {repo.language}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <DifficultyBadge
              difficulty={issue.difficulty}
              score={issue.difficulty_score}
            />
          </div>
        </div>

        {/* Issue title */}
        <h3 className="text-[15px] font-medium text-[var(--ink)] leading-snug mb-2 pr-2">
          {issue.title}
        </h3>

        {/* Signal strip — always visible, mono, secondary */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] mb-2">
          <SignalPill icon={<Clock size={10} />} label={`${issue.signal_age_days}d old`} />
          <SignalPill
            icon={<MessageCircle size={10} />}
            label={`${issue.signal_comment_count} comment${issue.signal_comment_count !== 1 ? "s" : ""}`}
          />
          {repo && (
            <SignalPill
              icon={<Star size={10} />}
              label={`${(issue.signal_repo_stars / 1000).toFixed(0)}k stars`}
            />
          )}
          {issue.signal_maintainer_scoped && (
            <SignalPill
              icon={<ShieldCheck size={10} />}
              label="maintainer scoped"
              highlight="easy"
            />
          )}
          {issue.signal_has_abandoned_pr && (
            <SignalPill
              icon={<AlertTriangle size={10} />}
              label="prior attempt abandoned"
              highlight="hard"
            />
          )}
          {issue.signal_label_hint && (
            <SignalPill icon={<Tag size={10} />} label={issue.signal_label_hint} />
          )}
        </div>

        {/* Bottom row: action buttons + expand toggle */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1">
            <a
              href={issue.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors px-2 py-1 rounded hover:bg-[var(--paper)]"
            >
              <ExternalLink size={11} />
              View on GitHub
            </a>

            {isLoggedIn && (
              <>
                <ActionButton
                  icon={<Bookmark size={11} />}
                  label="Save"
                  active={userStatus === "bookmarked"}
                  pending={pendingStatus === "bookmarked" || pendingStatus === "clearing"}
                  onClick={() => handleStatus("bookmarked")}
                />
                <ActionButton
                  icon={<Flag size={11} />}
                  label="Claim"
                  active={userStatus === "claimed"}
                  pending={pendingStatus === "claimed" || pendingStatus === "clearing"}
                  onClick={() => handleStatus("claimed")}
                />
                <ActionButton
                  icon={<CheckCircle size={11} />}
                  label="Solved"
                  active={userStatus === "solved"}
                  pending={pendingStatus === "solved" || pendingStatus === "clearing"}
                  onClick={() => handleStatus("solved")}
                />
              </>
            )}
          </div>

          <button
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors px-2 py-1 rounded hover:bg-[var(--paper)]"
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                <ChevronUp size={11} /> Hide breakdown
              </>
            ) : (
              <>
                <ChevronDown size={11} /> Why {issue.difficulty}?
              </>
            )}
          </button>
        </div>

        {/* Expandable score breakdown — the signature element */}
        {expanded && <ScoreBreakdown issue={issue} />}
      </div>
    </article>
  );
}

function SignalPill({
  icon,
  label,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  highlight?: "easy" | "hard";
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 ${
        highlight === "easy"
          ? "text-[var(--easy)]"
          : highlight === "hard"
          ? "text-[var(--hard)]"
          : ""
      }`}
    >
      {icon}
      {label}
    </span>
  );
}

function ActionButton({
  icon,
  label,
  active,
  pending,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  pending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={pending}
      className={`inline-flex items-center gap-1 text-[11px] font-[family-name:var(--font-mono-display)] px-2 py-1 rounded transition-colors
        ${
          active
            ? "text-[var(--ink)] bg-[var(--paper)] font-medium"
            : "text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--paper)]"
        }
        ${pending ? "opacity-50 cursor-not-allowed" : ""}
      `}
    >
      {icon}
      {label}
    </button>
  );
}
