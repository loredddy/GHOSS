// Shared domain types. These mirror the Supabase schema in
// supabase/schema.sql — keep both in sync when one changes.

export type Difficulty = "easy" | "medium" | "hard";
export type IssueStatus = "bookmarked" | "claimed" | "solved";

export interface Repo {
  id: string;
  owner: string;
  name: string;
  full_name: string;
  language: string | null;
  description: string | null;
  stars: number;
  github_id: number;
  is_active: boolean;
  last_fetched_at: string | null;
  created_at: string;
}

export interface ScoredIssue {
  id: string;
  repo_id: string;
  github_issue_id: number;
  number: number;
  title: string;
  body: string | null;
  url: string;
  state: "open" | "closed";
  github_labels: string[];

  difficulty: Difficulty;
  difficulty_score: number;

  signal_age_days: number;
  signal_comment_count: number;
  signal_maintainer_scoped: boolean;
  signal_has_abandoned_pr: boolean;
  signal_repo_stars: number;
  signal_label_hint: string | null;

  github_created_at: string;
  github_updated_at: string;
  fetched_at: string;
  created_at: string;

  // populated via join when fetching for display
  repo?: Repo;
}

export interface Profile {
  id: string;
  github_username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserIssue {
  id: string;
  user_id: string;
  issue_id: string;
  status: IssueStatus;
  claimed_at: string | null;
  solved_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── GitHub REST API response shapes (subset we actually use) ──

export interface GitHubIssueResponse {
  id: number;
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: string;
  comments: number;
  created_at: string;
  updated_at: string;
  labels: Array<{ name: string } | string>;
  pull_request?: unknown; // presence means it's actually a PR, not an issue
}

export interface GitHubRepoResponse {
  id: number;
  full_name: string;
  language: string | null;
  description: string | null;
  stargazers_count: number;
}

export interface GitHubCommentResponse {
  body: string;
  user: { login: string } | null;
  author_association: string; // 'OWNER' | 'MEMBER' | 'COLLABORATOR' | 'CONTRIBUTOR' | 'NONE' etc.
}

export interface GitHubSearchIssuesResponse {
  total_count: number;
  items: GitHubIssueResponse[];
}
