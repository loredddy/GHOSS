-- OSS Issue Finder — initial schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).

-- ─────────────────────────────────────────────────────────────
-- repos: the curated list of repositories the fetch job tracks
-- ─────────────────────────────────────────────────────────────
create table if not exists repos (
  id              uuid primary key default gen_random_uuid(),
  owner           text not null,
  name            text not null,
  full_name       text generated always as (owner || '/' || name) stored,
  language        text,
  description     text,
  stars           integer default 0,
  github_id       bigint unique,
  is_active       boolean default true,        -- toggle without deleting history
  last_fetched_at timestamptz,
  created_at      timestamptz default now(),
  unique (owner, name)
);

-- ─────────────────────────────────────────────────────────────
-- issues: pulled GitHub issues with computed difficulty + the
-- raw signals that produced it (so the UI can show its work)
-- ─────────────────────────────────────────────────────────────
create table if not exists issues (
  id                  uuid primary key default gen_random_uuid(),
  repo_id             uuid not null references repos(id) on delete cascade,
  github_issue_id     bigint not null unique,
  number              integer not null,
  title               text not null,
  body                text,
  url                 text not null,
  state               text not null default 'open',  -- open | closed
  github_labels       text[] default '{}',

  -- computed scoring output
  difficulty          text not null check (difficulty in ('easy', 'medium', 'hard')),
  difficulty_score    numeric not null,              -- raw 0-100 score before bucketing

  -- raw signals the scorer used, stored so the breakdown UI never
  -- has to recompute or guess — this is the product's signature feature
  signal_age_days          integer not null,
  signal_comment_count      integer not null,
  signal_maintainer_scoped boolean not null default false,
  signal_has_abandoned_pr   boolean not null default false,
  signal_repo_stars         integer not null default 0,
  signal_label_hint         text,                    -- e.g. 'good-first-issue', null if none matched

  github_created_at  timestamptz not null,
  github_updated_at  timestamptz not null,
  fetched_at         timestamptz default now(),

  created_at         timestamptz default now()
);

create index if not exists idx_issues_repo on issues(repo_id);
create index if not exists idx_issues_difficulty on issues(difficulty);
create index if not exists idx_issues_state on issues(state);
create index if not exists idx_issues_fetched on issues(fetched_at desc);

-- ─────────────────────────────────────────────────────────────
-- profiles: extends Supabase auth.users with public-facing info
-- ─────────────────────────────────────────────────────────────
create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  github_username text,
  display_name    text,
  avatar_url      text,
  created_at      timestamptz default now()
);

-- auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, github_username, display_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'user_name',
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'user_name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- user_issues: join table tracking bookmark/claim/solved status
-- ─────────────────────────────────────────────────────────────
create table if not exists user_issues (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  issue_id    uuid not null references issues(id) on delete cascade,
  status      text not null check (status in ('bookmarked', 'claimed', 'solved')),
  claimed_at  timestamptz,
  solved_at   timestamptz,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  unique (user_id, issue_id)
);

create index if not exists idx_user_issues_user on user_issues(user_id);
create index if not exists idx_user_issues_status on user_issues(status);

-- ─────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────
alter table repos enable row level security;
alter table issues enable row level security;
alter table profiles enable row level security;
alter table user_issues enable row level security;

-- repos & issues: public read, no public write (only the fetch
-- job's service-role key can write — it bypasses RLS entirely)
create policy "repos are publicly readable"
  on repos for select using (true);

create policy "issues are publicly readable"
  on issues for select using (true);

-- profiles: publicly readable (for public profile pages later),
-- but only the owner can update their own row
create policy "profiles are publicly readable"
  on profiles for select using (true);

create policy "users can update own profile"
  on profiles for update using (auth.uid() = id);

-- user_issues: strictly private to the owning user
create policy "users can view own issue statuses"
  on user_issues for select using (auth.uid() = user_id);

create policy "users can insert own issue statuses"
  on user_issues for insert with check (auth.uid() = user_id);

create policy "users can update own issue statuses"
  on user_issues for update using (auth.uid() = user_id);

create policy "users can delete own issue statuses"
  on user_issues for delete using (auth.uid() = user_id);
