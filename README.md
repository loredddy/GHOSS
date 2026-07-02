# OSS Issue Finder

Find open-source GitHub issues rated **Easy / Medium / Hard** by an algorithm
that reads the actual signals — not just whatever label a maintainer happened to add.

## How it works

A scheduled job pulls open issues from a curated list of repos, scores each one
using five observable signals, and writes the scored results into Supabase.
The website reads from that database — no live GitHub API calls per user, no
rate-limit anxiety, fast search.

**Scoring signals (lower score = easier):**
| Signal | Weight | Why |
|---|---|---|
| Issue age | ±4–8 pts | Older open issues may be harder or stale |
| Comment count | ±3–15 pts | More debate → more complexity |
| Maintainer scoped | −20 pts | Strongest signal: someone already did the thinking |
| Prior abandoned PR | +18 pts | Someone tried and bailed |
| Repo size (stars) | +5 pts | Larger codebase = more context required |
| GitHub label hint | ±10 pts | Secondary nudge, not the source of truth |

Score 0–33 → **Easy** · 34–66 → **Medium** · 67–100 → **Hard**

---

## Setup

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run `supabase/schema.sql` — this creates the tables,
   indexes, RLS policies, and the auto-profile trigger
3. Go to **Authentication → Providers → GitHub** and enable GitHub OAuth
   - You'll need a GitHub OAuth App: create one at
     https://github.com/settings/applications/new
   - Set the callback URL to:
     `https://your-project.supabase.co/auth/v1/callback`
4. Note your **Project URL**, **anon public key**, and **service-role key**
   from Settings → API

### 2. GitHub token

Create a personal access token at https://github.com/settings/tokens

No special scopes are required for reading public repos — a classic token with
zero scopes checked, or a fine-grained token with "public repositories (read-only)",
both work.

### 3. Environment variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
GITHUB_TOKEN=ghp_your_token
CRON_SECRET=any-random-string-you-choose
```

### 4. Run locally

```bash
npm install
npm run dev
```

The site runs at http://localhost:3000. The database will be empty until you
run the fetch job.

### 5. Seed the database

```bash
npm run fetch-issues
```

This pulls ~25 open issues from each of the 18 tracked repos, scores them,
and writes them to Supabase. On a fresh run with no rate limiting, it takes
about 3–5 minutes. You'll see per-issue output as it runs:

```
[facebook/react] fetching open issues...
  #31234 → easy (12) — Fix typo in useCallback docs
  #31201 → hard (78) — Concurrent rendering edge case with Suspense
```

---

## Adding more repos

Edit `src/lib/tracked-repos.ts` — one line per repo:

```ts
{ owner: "sindresorhus", name: "got" },
```

Re-run `npm run fetch-issues` to pick them up.

---

## Deployment (Vercel)

1. Push to GitHub and connect to Vercel
2. Set all env vars in Vercel project settings (same as `.env.local`)
3. The cron job is configured in `vercel.json` to run every 6 hours at
   `/api/cron/fetch-issues` — Vercel Cron calls it automatically with
   your `CRON_SECRET` in the Authorization header

---

## Project structure

```
src/
  app/
    page.tsx                    # Main search page (Server Component)
    layout.tsx                  # Root layout, fonts
    issue/[id]/page.tsx         # Issue detail page
    auth/error/page.tsx         # OAuth error fallback
    api/
      issues/route.ts           # GET: search/filter issues
      user-issues/route.ts      # GET/POST/DELETE: bookmark/claim/solved
      auth/callback/route.ts    # OAuth callback handler
      cron/fetch-issues/        # Vercel Cron endpoint
  components/
    IssueCard.tsx               # Card with left-bar, signals, actions
    IssueList.tsx               # Manages local status state
    ScoreBreakdown.tsx          # The expandable diagnostic readout
    DifficultyBadge.tsx         # Easy/Medium/Hard badge
    SearchBar.tsx               # Query + difficulty pills + language filter
    Pagination.tsx              # URL-based pagination
    HeroIssue.tsx               # Static demo card shown on first visit
    AuthButton.tsx              # GitHub OAuth login/logout
  lib/
    scoring.ts                  # The difficulty algorithm
    github.ts                   # GitHub API client
    tracked-repos.ts            # Curated repo list
    supabase/
      client.ts                 # Browser Supabase client
      server.ts                 # Server Supabase client (cookies)
      admin.ts                  # Service-role client (fetch job only)
  middleware.ts                 # Session refresh on every request
  types/index.ts                # Shared TypeScript types
scripts/
  fetch-issues.ts               # Standalone CLI fetch job
supabase/
  schema.sql                    # Full DB schema + RLS policies
```
