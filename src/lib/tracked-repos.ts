// Curated starting list of repos the fetch job tracks. Add a new
// repo by appending one line here — no migration needed, the fetch
// job upserts into the `repos` table on every run.
//
// Mix rationale: spans common languages, and leans toward projects
// with an active track record of approachable, well-scoped issues
// (docs-heavy or explicitly mentorship-oriented repos tend to have
// a higher ratio of issues a first-timer can actually finish).

export interface TrackedRepo {
  owner: string;
  name: string;
}

export const TRACKED_REPOS: TrackedRepo[] = [
  // JavaScript / TypeScript
  { owner: "facebook", name: "react" },
  { owner: "vuejs", name: "vue" },
  { owner: "sveltejs", name: "svelte" },
  { owner: "vitejs", name: "vite" },
  { owner: "expressjs", name: "express" },
  { owner: "axios", name: "axios" },

  // Python
  { owner: "psf", name: "requests" },
  { owner: "pallets", name: "flask" },
  { owner: "django", name: "django" },
  { owner: "pandas-dev", name: "pandas" },

  // Go
  { owner: "gin-gonic", name: "gin" },
  { owner: "spf13", name: "cobra" },

  // Rust
  { owner: "tokio-rs", name: "tokio" },
  { owner: "BurntSushi", name: "ripgrep" },

  // Docs-heavy / mentorship-oriented (tend to have genuinely
  // approachable first issues)
  { owner: "freeCodeCamp", name: "freeCodeCamp" },
  { owner: "github", name: "docs" },
  { owner: "microsoft", name: "vscode" },
  { owner: "supabase", name: "supabase" },
];
