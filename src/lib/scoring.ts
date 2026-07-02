/**
 * Difficulty scoring for GitHub issues.
 *
 * Design intent: GitHub's own `good-first-issue` label is applied
 * inconsistently across maintainers, so we compute an independent score
 * from observable signals and use labels only as a secondary nudge.
 * The breakdown is stored alongside the score (see issues.signal_*
 * columns) so the UI can show *why* an issue got its rating — that
 * transparency is the actual product, not just the final label.
 *
 * Score is 0-100. Lower = easier. Bucketed into easy/medium/hard
 * with thresholds tuned in `bucketize()` below.
 */

export interface RawIssueSignals {
  ageDays: number;
  commentCount: number;
  maintainerScoped: boolean;
  hasAbandonedPR: boolean;
  repoStars: number;
  matchedLabel: string | null; // e.g. 'good-first-issue', or null
}

export interface ScoreResult {
  score: number; // 0-100, lower = easier
  difficulty: "easy" | "medium" | "hard";
  breakdown: ScoreBreakdownEntry[];
}

export interface ScoreBreakdownEntry {
  signal: string;
  points: number; // contribution to score (can be negative = makes it easier)
  reason: string; // human-readable explanation, shown in the UI
}

// Phrases that suggest a maintainer has already scoped the fix for
// whoever picks up the issue. Checked against issue body + comments
// (case-insensitive substring match — cheap, no NLP dependency, and
// transparent: every match is an exact phrase we can show the user).
const SCOPING_PHRASES = [
  "should be a simple",
  "should be straightforward",
  "the fix is to",
  "just need to",
  "just needs to",
  "easy fix",
  "good first issue",
  "this is a good starter",
  "a simple change",
  "one line fix",
  "one-line fix",
  "happy to mentor",
  "happy to help anyone",
];

const GOOD_FIRST_LABELS = [
  "good first issue",
  "good-first-issue",
  "beginner friendly",
  "beginner-friendly",
  "easy",
  "starter",
  "low-hanging-fruit",
  "first-timers-only",
];

const HARD_LABELS = [
  "help wanted",
  "complex",
  "needs design",
  "architecture",
  "breaking change",
  "rfc",
];

export function detectMaintainerScoping(text: string): boolean {
  const lower = text.toLowerCase();
  return SCOPING_PHRASES.some((phrase) => lower.includes(phrase));
}

export function matchLabelHint(labels: string[]): string | null {
  const lowerLabels = labels.map((l) => l.toLowerCase());
  const goodMatch = lowerLabels.find((l) =>
    GOOD_FIRST_LABELS.some((hint) => l.includes(hint))
  );
  if (goodMatch) return goodMatch;
  const hardMatch = lowerLabels.find((l) =>
    HARD_LABELS.some((hint) => l.includes(hint))
  );
  if (hardMatch) return hardMatch;
  return null;
}

function bucketize(score: number): "easy" | "medium" | "hard" {
  if (score <= 33) return "easy";
  if (score <= 66) return "medium";
  return "hard";
}

export function scoreIssue(signals: RawIssueSignals): ScoreResult {
  const breakdown: ScoreBreakdownEntry[] = [];
  let score = 40; // neutral baseline before signals adjust it

  // ── Age ──────────────────────────────────────────────
  // Weak signal on its own. Very old + still open nudges toward
  // harder (likely tried-and-stuck, or low priority/no urgency),
  // but we cap its influence — plenty of easy issues just sit
  // unclaimed for a long time with nothing wrong with them.
  if (signals.ageDays > 365) {
    score += 8;
    breakdown.push({
      signal: "age",
      points: 8,
      reason: `Open for ${Math.floor(signals.ageDays / 365)}+ year(s) — may be stale or genuinely tricky`,
    });
  } else if (signals.ageDays < 14) {
    score -= 4;
    breakdown.push({
      signal: "age",
      points: -4,
      reason: "Recently opened — likely still fresh and relevant",
    });
  }

  // ── Comment count ────────────────────────────────────
  // Low comments + maintainer scoping = ready to go. High comment
  // count usually signals debate or unresolved design questions,
  // though we can't fully separate that from "+1" noise without
  // reading comment content, so the weight stays moderate.
  if (signals.commentCount === 0) {
    score -= 3;
    breakdown.push({
      signal: "comments",
      points: -3,
      reason: "No discussion yet — likely simple enough to need none",
    });
  } else if (signals.commentCount > 15) {
    score += 15;
    breakdown.push({
      signal: "comments",
      points: 15,
      reason: `${signals.commentCount} comments — significant back-and-forth, possibly unresolved debate`,
    });
  } else if (signals.commentCount > 6) {
    score += 6;
    breakdown.push({
      signal: "comments",
      points: 6,
      reason: `${signals.commentCount} comments — some discussion happened`,
    });
  }

  // ── Maintainer scoping ───────────────────────────────
  // Strongest signal we have. A maintainer explicitly describing
  // the fix means someone already did the hard thinking part.
  if (signals.maintainerScoped) {
    score -= 20;
    breakdown.push({
      signal: "maintainer scoped",
      points: -20,
      reason: "A maintainer has already described the fix in the thread",
    });
  }

  // ── Abandoned PR ──────────────────────────────────────
  // Someone tried and didn't finish. Real signal that it's harder
  // than the surface description suggests, or has a hidden snag.
  if (signals.hasAbandonedPR) {
    score += 18;
    breakdown.push({
      signal: "abandoned attempt",
      points: 18,
      reason: "A previous pull request for this issue was opened and abandoned",
    });
  }

  // ── Repo size (stars as proxy) ────────────────────────
  // Bigger repos generally mean more codebase context required
  // and stricter review/test expectations. Small weight — this is
  // a proxy, not a direct measurement of issue difficulty.
  if (signals.repoStars > 50000) {
    score += 5;
    breakdown.push({
      signal: "repo size",
      points: 5,
      reason: "Large, high-traffic repo — expect more context and review rigor",
    });
  }

  // ── Label hint (secondary nudge, per design decision) ─
  if (signals.matchedLabel) {
    const isGood = GOOD_FIRST_LABELS.some((hint) =>
      signals.matchedLabel!.toLowerCase().includes(hint)
    );
    if (isGood) {
      score -= 10;
      breakdown.push({
        signal: "label",
        points: -10,
        reason: `Labeled "${signals.matchedLabel}" by maintainers`,
      });
    } else {
      score += 10;
      breakdown.push({
        signal: "label",
        points: 10,
        reason: `Labeled "${signals.matchedLabel}" by maintainers`,
      });
    }
  }

  const clamped = Math.max(0, Math.min(100, score));

  return {
    score: clamped,
    difficulty: bucketize(clamped),
    breakdown,
  };
}
