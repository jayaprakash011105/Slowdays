-- Run once in the Supabase SQL editor. One row per person holds the whole planner.
create table if not exists public.planner (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Only the signed-in owner can see or change their row.
alter table public.planner enable row level security;

create policy "own planner: read" on public.planner for select to authenticated using ((select auth.uid()) = user_id);
create policy "own planner: add" on public.planner for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own planner: change" on public.planner for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update on public.planner to authenticated;
revoke all on public.planner from anon;
