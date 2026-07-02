"use client";

import type { ScoredIssue } from "@/types";
import { scoreIssue } from "@/lib/scoring";

interface Props {
  issue: ScoredIssue;
}

// Reconstruct the breakdown from the stored raw signals — this keeps
// the breakdown in sync with the current algorithm automatically.
function getBreakdown(issue: ScoredIssue) {
  const result = scoreIssue({
    ageDays: issue.signal_age_days,
    commentCount: issue.signal_comment_count,
    maintainerScoped: issue.signal_maintainer_scoped,
    hasAbandonedPR: issue.signal_has_abandoned_pr,
    repoStars: issue.signal_repo_stars,
    matchedLabel: issue.signal_label_hint,
  });
  return result.breakdown;
}

const SIGNAL_LABELS: Record<string, string> = {
  age: "Age",
  comments: "Discussion",
  "maintainer scoped": "Maintainer scoped",
  "abandoned attempt": "Prior attempt",
  "repo size": "Repo size",
  label: "Label hint",
};

export default function ScoreBreakdown({ issue }: Props) {
  const breakdown = getBreakdown(issue);

  return (
    <div className="mt-3 pt-3 border-t border-[var(--line)]">
      <p className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest mb-2">
        Score breakdown
      </p>
      <div className="space-y-1.5">
        {/* Always show the base line */}
        <Row signal="baseline" points={0} reason="Starting point (neutral)" isBaseline />
        {breakdown.length === 0 && (
          <Row signal="—" points={0} reason="No strong signals detected" />
        )}
        {breakdown.map((entry, i) => (
          <Row
            key={i}
            signal={SIGNAL_LABELS[entry.signal] ?? entry.signal}
            points={entry.points}
            reason={entry.reason}
          />
        ))}
        <div className="flex justify-between items-center pt-1 border-t border-[var(--line)] mt-1">
          <span className="text-[10px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] uppercase tracking-widest">
            Final score
          </span>
          <span className="text-[11px] font-[family-name:var(--font-mono-display)] font-medium text-[var(--ink)]">
            {issue.difficulty_score} / 100 →{" "}
            <span className="uppercase">{issue.difficulty}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Row({
  signal,
  points,
  reason,
  isBaseline = false,
}: {
  signal: string;
  points: number;
  reason: string;
  isBaseline?: boolean;
}) {
  const pos = points > 0;
  const neg = points < 0;
  const pointsStr = isBaseline
    ? "baseline"
    : pos
    ? `+${points}`
    : `${points}`;

  return (
    <div className="flex items-start gap-2 text-[11px]">
      <span
        className={`
          w-14 shrink-0 text-right font-[family-name:var(--font-mono-display)]
          ${isBaseline ? "text-[var(--ink-soft)]" : ""}
          ${pos ? "text-[var(--hard)]" : ""}
          ${neg ? "text-[var(--easy)]" : ""}
          ${!pos && !neg && !isBaseline ? "text-[var(--ink-soft)]" : ""}
        `}
      >
        {pointsStr}
      </span>
      <span className="font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)] w-28 shrink-0">
        {signal}
      </span>
      <span className="text-[var(--ink-soft)] leading-tight">{reason}</span>
    </div>
  );
}
