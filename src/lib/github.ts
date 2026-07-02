import type {
  GitHubIssueResponse,
  GitHubRepoResponse,
  GitHubCommentResponse,
  GitHubSearchIssuesResponse,
} from "@/types";

const GITHUB_API = "https://api.github.com";

function authHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error(
      "GITHUB_TOKEN is not set. Create a GitHub personal access token " +
        "(no special scopes needed for public repos) and add it to .env.local"
    );
  }
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function githubFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${GITHUB_API}${path}`, { headers: authHeaders() });

  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const resetAt = res.headers.get("x-ratelimit-reset");
    if (remaining === "0" && resetAt) {
      const waitMs = Number(resetAt) * 1000 - Date.now() + 1000;
      console.warn(
        `[github] rate limited, waiting ${Math.ceil(waitMs / 1000)}s until reset...`
      );
      await new Promise((r) => setTimeout(r, Math.max(waitMs, 0)));
      return githubFetch<T>(path); // retry once after waiting
    }
  }

  if (!res.ok) {
    throw new Error(`GitHub API error ${res.status} on ${path}: ${await res.text()}`);
  }

  return res.json() as Promise<T>;
}

export async function fetchRepoMeta(
  owner: string,
  name: string
): Promise<GitHubRepoResponse> {
  return githubFetch<GitHubRepoResponse>(`/repos/${owner}/${name}`);
}

/**
 * Fetch open issues for a repo, excluding pull requests (GitHub's
 * issues endpoint returns both — we filter PRs out since the product
 * is about issues to solve, not PRs to review).
 */
export async function fetchOpenIssues(
  owner: string,
  name: string,
  perPage = 30
): Promise<GitHubIssueResponse[]> {
  const data = await githubFetch<GitHubIssueResponse[]>(
    `/repos/${owner}/${name}/issues?state=open&per_page=${perPage}&sort=updated&direction=desc`
  );
  return data.filter((issue) => !issue.pull_request);
}

export async function fetchIssueComments(
  owner: string,
  name: string,
  issueNumber: number
): Promise<GitHubCommentResponse[]> {
  // Only need the first page — if there are >30 comments, that alone
  // is already captured by comment count, we don't need every body.
  return githubFetch<GitHubCommentResponse[]>(
    `/repos/${owner}/${name}/issues/${issueNumber}/comments?per_page=30`
  );
}

/**
 * Search for PRs that reference a given issue and were closed without
 * merging — our proxy for "someone attempted this and abandoned it."
 */
export async function fetchAbandonedPRsForIssue(
  owner: string,
  name: string,
  issueNumber: number
): Promise<boolean> {
  const query = encodeURIComponent(
    `repo:${owner}/${name} is:pr is:closed is:unmerged ${issueNumber} in:body`
  );
  const data = await githubFetch<GitHubSearchIssuesResponse>(
    `/search/issues?q=${query}&per_page=5`
  );
  return data.total_count > 0;
}

export function normalizeLabels(
  labels: GitHubIssueResponse["labels"]
): string[] {
  return labels.map((l) => (typeof l === "string" ? l : l.name));
}
