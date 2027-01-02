-- DAYLOCK Multi-User Database Schema (Supabase PostgreSQL)
-- Run this inside Supabase Dashboard -> SQL Editor -> New Query.
-- Password hashing & session tokens are handled securely by Supabase Auth (auth.users).
-- NEVER store plain-text passwords in any table.

-- 1. Public user profile table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) >= 2),
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can ONLY read, insert, update, or delete their own profile
create policy "Users view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users delete own profile"
  on public.profiles for delete using (auth.uid() = id);

-- 2. Private per-user app data table (tasks, routines, goals, habits, reports, theme)
create table if not exists public.user_app_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_app_data enable row level security;

-- Strict data isolation: User A can NEVER read or modify User B's data
create policy "Users read own app data"
  on public.user_app_data for select using (auth.uid() = user_id);
create policy "Users insert own app data"
  on public.user_app_data for insert with check (auth.uid() = user_id);
create policy "Users update own app data"
  on public.user_app_data for update using (auth.uid() = user_id);
create policy "Users delete own app data"
  on public.user_app_data for delete using (auth.uid() = user_id);

-- 3. Helper RPC to safely check if a username is already taken (returns boolean only)
create or replace function public.is_username_taken(candidate text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where username = lower(trim(candidate))
  );
$$;

-- 4. Allow a signed-in user to delete their OWN account completely (auth.users + cascade)
-- IMPORTANT: For full auth.users deletion, deploy a Supabase Edge Function that verifies
-- the user's JWT and calls supabaseAdmin.auth.admin.deleteUser(user.id).
