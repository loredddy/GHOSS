"use client";

import { useState, useCallback } from "react";
import type { ScoredIssue, IssueStatus } from "@/types";
import IssueCard from "./IssueCard";

interface Props {
  issues: ScoredIssue[];
  userStatuses: Record<string, IssueStatus>; // issueId → status
  isLoggedIn: boolean;
}

export default function IssueList({ issues, userStatuses: initial, isLoggedIn }: Props) {
  const [statuses, setStatuses] = useState<Record<string, IssueStatus>>(initial);

  const handleStatusChange = useCallback(
    (issueId: string, status: IssueStatus | null) => {
      setStatuses((prev) => {
        const next = { ...prev };
        if (status === null) delete next[issueId];
        else next[issueId] = status;
        return next;
      });
    },
    []
  );

  if (issues.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-[13px] font-[family-name:var(--font-mono-display)] text-[var(--ink-soft)]">
          No issues found.
        </p>
        <p className="text-[12px] text-[var(--ink-soft)] mt-1">
          Try adjusting your filters, or run the fetch job to populate the database.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {issues.map((issue) => (
        <IssueCard
          key={issue.id}
          issue={issue}
          userStatus={statuses[issue.id] ?? null}
          onStatusChange={handleStatusChange}
          isLoggedIn={isLoggedIn}
        />
      ))}
    </div>
  );
}
