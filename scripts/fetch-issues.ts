/**
 * Fetch job: pulls open issues from every tracked repo, scores them,
 * and upserts into Supabase. Designed to run on a schedule (see
 * README for cron / Vercel Cron / GitHub Actions setup options).
 *
 * Usage: npx tsx scripts/fetch-issues.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { TRACKED_REPOS } from "../src/lib/tracked-repos";
import {
  fetchRepoMeta,
  fetchOpenIssues,
  fetchIssueComments,
  fetchAbandonedPRsForIssue,
  normalizeLabels,
} from "../src/lib/github";
import {
  scoreIssue,
  detectMaintainerScoping,
  matchLabelHint,
} from "../src/lib/scoring";
import { createAdminClient } from "../src/lib/supabase/admin";

const MAX_ISSUES_PER_REPO = 25; // keep API usage + DB writes bounded per run
const COMMENT_SAMPLE_LIMIT = 30; // matches fetchIssueComments per_page

function daysSince(isoDate: string): number {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

async function processRepo(
  owner: string,
  name: string,
  supabase: ReturnType<typeof createAdminClient>
) {
  console.log(`\n[${owner}/${name}] fetching repo metadata...`);
  const repoMeta = await fetchRepoMeta(owner, name);

  const { data: repoRow, error: repoError } = await supabase
    .from("repos")
    .upsert(
      {
        owner,
        name,
        language: repoMeta.language,
        description: repoMeta.description,
        stars: repoMeta.stargazers_count,
        github_id: repoMeta.id,
        last_fetched_at: new Date().toISOString(),
      },
      { onConflict: "owner,name" }
    )
    .select("id")
    .single();

  if (repoError || !repoRow) {
    console.error(`[${owner}/${name}] failed to upsert repo:`, repoError);
    return { processed: 0, failed: 1 };
  }

  console.log(`[${owner}/${name}] fetching open issues...`);
  const issues = (await fetchOpenIssues(owner, name, MAX_ISSUES_PER_REPO)).slice(
    0,
    MAX_ISSUES_PER_REPO
  );
  console.log(`[${owner}/${name}] found ${issues.length} open issues`);

  let processed = 0;
  let failed = 0;

  for (const issue of issues) {
    try {
      // Pull comments to check for maintainer scoping language.
      // Capped sample size keeps this bounded for very chatty issues.
      const comments =
        issue.comments > 0
          ? await fetchIssueComments(owner, name, issue.number)
          : [];

      const maintainerComments = comments
        .filter((c) =>
          ["OWNER", "MEMBER", "COLLABORATOR"].includes(c.author_association)
        )
        .slice(0, COMMENT_SAMPLE_LIMIT);

      const scopingText = [
        issue.body ?? "",
        ...maintainerComments.map((c) => c.body),
      ].join("\n");
      const maintainerScoped = detectMaintainerScoping(scopingText);

      const labels = normalizeLabels(issue.labels);
      const labelHint = matchLabelHint(labels);

      // Abandoned-PR search is its own API call — only worth doing
      // for issues old enough that an attempt would've had time to
      // surface, to keep total request volume reasonable.
      const ageDays = daysSince(issue.created_at);
      const hasAbandonedPR =
        ageDays > 30 ? await fetchAbandonedPRsForIssue(owner, name, issue.number) : false;

      const result = scoreIssue({
        ageDays,
        commentCount: issue.comments,
        maintainerScoped,
        hasAbandonedPR,
        repoStars: repoMeta.stargazers_count,
        matchedLabel: labelHint,
      });

      const { error: issueError } = await supabase.from("issues").upsert(
        {
          repo_id: repoRow.id,
          github_issue_id: issue.id,
          number: issue.number,
          title: issue.title,
          body: issue.body,
          url: issue.html_url,
          state: issue.state,
          github_labels: labels,
          difficulty: result.difficulty,
          difficulty_score: result.score,
          signal_age_days: ageDays,
          signal_comment_count: issue.comments,
          signal_maintainer_scoped: maintainerScoped,
          signal_has_abandoned_pr: hasAbandonedPR,
          signal_repo_stars: repoMeta.stargazers_count,
          signal_label_hint: labelHint,
          github_created_at: issue.created_at,
          github_updated_at: issue.updated_at,
          fetched_at: new Date().toISOString(),
        },
        { onConflict: "github_issue_id" }
      );

      if (issueError) {
        console.error(`  issue #${issue.number} upsert failed:`, issueError.message);
        failed++;
      } else {
        processed++;
        console.log(
          `  #${issue.number} → ${result.difficulty} (${result.score}) — ${issue.title.slice(0, 60)}`
        );
      }
    } catch (err) {
      console.error(`  issue #${issue.number} processing failed:`, err);
      failed++;
    }
  }

  return { processed, failed };
}

async function main() {
  const supabase = createAdminClient();
  let totalProcessed = 0;
  let totalFailed = 0;

  console.log(`Starting fetch job for ${TRACKED_REPOS.length} repos...`);

  for (const { owner, name } of TRACKED_REPOS) {
    try {
      const { processed, failed } = await processRepo(owner, name, supabase);
      totalProcessed += processed;
      totalFailed += failed;
    } catch (err) {
      console.error(`[${owner}/${name}] repo-level failure, skipping:`, err);
      totalFailed++;
    }
  }

  console.log(
    `\nDone. ${totalProcessed} issues processed, ${totalFailed} failures.`
  );
}

main().catch((err) => {
  console.error("Fatal error in fetch job:", err);
  process.exit(1);
});
