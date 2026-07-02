import { NextRequest, NextResponse } from "next/server";

// This route is triggered by Vercel Cron every 6h.
// It re-exports the fetch job logic as an HTTP handler so it can
// run in a serverless function without needing a dedicated server.
export async function GET(request: NextRequest) {
  // Validate the Vercel Cron secret so random people can't trigger it
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Dynamic import so this heavy module isn't bundled into every route
    const { TRACKED_REPOS } = await import("@/lib/tracked-repos");
    const { fetchRepoMeta, fetchOpenIssues, fetchIssueComments, fetchAbandonedPRsForIssue, normalizeLabels } =
      await import("@/lib/github");
    const { scoreIssue, detectMaintainerScoping, matchLabelHint } = await import("@/lib/scoring");
    const { createAdminClient } = await import("@/lib/supabase/admin");

    const supabase = createAdminClient();
    let processed = 0;
    let failed = 0;

    function daysSince(isoDate: string) {
      return Math.floor((Date.now() - new Date(isoDate).getTime()) / 86400000);
    }

    for (const { owner, name } of TRACKED_REPOS) {
      try {
        const repoMeta = await fetchRepoMeta(owner, name);
        const { data: repoRow } = await supabase
          .from("repos")
          .upsert({ owner, name, language: repoMeta.language, description: repoMeta.description, stars: repoMeta.stargazers_count, github_id: repoMeta.id, last_fetched_at: new Date().toISOString() }, { onConflict: "owner,name" })
          .select("id").single();

        if (!repoRow) { failed++; continue; }

        const issues = (await fetchOpenIssues(owner, name, 25)).slice(0, 25);

        for (const issue of issues) {
          try {
            const comments = issue.comments > 0 ? await fetchIssueComments(owner, name, issue.number) : [];
            const maintainerComments = comments.filter(c => ["OWNER","MEMBER","COLLABORATOR"].includes(c.author_association));
            const scopingText = [issue.body ?? "", ...maintainerComments.map(c => c.body)].join("\n");
            const maintainerScoped = detectMaintainerScoping(scopingText);
            const labels = normalizeLabels(issue.labels);
            const labelHint = matchLabelHint(labels);
            const ageDays = daysSince(issue.created_at);
            const hasAbandonedPR = ageDays > 30 ? await fetchAbandonedPRsForIssue(owner, name, issue.number) : false;
            const result = scoreIssue({ ageDays, commentCount: issue.comments, maintainerScoped, hasAbandonedPR, repoStars: repoMeta.stargazers_count, matchedLabel: labelHint });

            await supabase.from("issues").upsert({
              repo_id: repoRow.id, github_issue_id: issue.id, number: issue.number, title: issue.title,
              body: issue.body, url: issue.html_url, state: issue.state, github_labels: labels,
              difficulty: result.difficulty, difficulty_score: result.score, signal_age_days: ageDays,
              signal_comment_count: issue.comments, signal_maintainer_scoped: maintainerScoped,
              signal_has_abandoned_pr: hasAbandonedPR, signal_repo_stars: repoMeta.stargazers_count,
              signal_label_hint: labelHint, github_created_at: issue.created_at,
              github_updated_at: issue.updated_at, fetched_at: new Date().toISOString(),
            }, { onConflict: "github_issue_id" });
            processed++;
          } catch { failed++; }
        }
      } catch { failed++; }
    }

    return NextResponse.json({ ok: true, processed, failed });
  } catch (err) {
    console.error("Cron fetch failed:", err);
    return NextResponse.json({ error: "Fetch job failed." }, { status: 500 });
  }
}
