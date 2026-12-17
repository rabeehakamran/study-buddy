-- Study Buddy — Streak Freeze
-- Run AFTER 008_profile_plans.sql.
--
-- Rules:
--   • Studying ≥ 3 hours (10 800 s) on any day earns 1 freeze token (max 3 banked).
--   • A token is consumed automatically on the NEXT day a student misses their streak
--     (< 25 min). The day is treated as if they had studied, keeping the streak alive.
--   • The client calls my_streak_freeze_tokens() to read the balance, and
--     consume_streak_freeze(tz) to use one (called by the Progress page on load when
--     yesterday was a miss but the student still had tokens).

-- ── Token wallet ─────────────────────────────────────────────────────────────
create table if not exists public.streak_freezes (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  tokens   int  not null default 0 check (tokens >= 0 and tokens <= 3),
  updated_at timestamptz not null default now()
);

alter table public.streak_freezes enable row level security;

drop policy if exists "own freeze wallet" on public.streak_freezes;
create policy "own freeze wallet" on public.streak_freezes
  for all to authenticated
  using  (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ── Read balance ──────────────────────────────────────────────────────────────
create or replace function public.my_streak_freeze_tokens()
returns int language sql stable security invoker set search_path = ''
as $$
  select coalesce(
    (select tokens from public.streak_freezes where user_id = (select auth.uid())),
    0
  );
$$;

-- ── Award a token when a 3-hour day is recorded ───────────────────────────────
-- Called by the client after a study session ends.
-- Returns the new token balance (or -1 if the day hasn't reached 3 h yet).
create or replace function public.maybe_award_freeze(tz text)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  uid   uuid := auth.uid();
  today date := (now() at time zone tz)::date;
  secs  int;
  bal   int;
begin
  if uid is null then raise exception 'Not signed in'; end if;

  -- Total focus seconds for today
  select coalesce(sum(s.focus_seconds), 0)
    into secs
    from public.study_sessions s
   where s.user_id = uid
     and (s.started_at at time zone tz)::date = today;

  if secs < 10800 then return -1; end if;  -- < 3 hours, nothing to award

  -- Upsert wallet, capping at 3 tokens
  insert into public.streak_freezes (user_id, tokens, updated_at)
    values (uid, 1, now())
    on conflict (user_id) do update
      set tokens = least(public.streak_freezes.tokens + 1, 3),
          updated_at = now()
   where public.streak_freezes.updated_at::date < today  -- award at most once per day
  returning tokens into bal;

  return coalesce(bal, (select tokens from public.streak_freezes where user_id = uid));
end;
$$;

-- ── Consume a token for a missed day ─────────────────────────────────────────
-- Pass yesterday's date as `missed_day` (YYYY-MM-DD).
-- Returns the remaining balance, or -1 if no tokens / already consumed today.
create or replace function public.consume_streak_freeze(tz text, missed_day date)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  uid  uuid := auth.uid();
  bal  int;
begin
  if uid is null then raise exception 'Not signed in'; end if;

  -- Only consume once per missed day (updated_at tracks last consumption date)
  update public.streak_freezes
     set tokens     = tokens - 1,
         updated_at = now()
   where user_id  = uid
     and tokens   > 0
     and updated_at::date < (now() at time zone tz)::date  -- not already used today
  returning tokens into bal;

  return coalesce(bal, -1);
end;
$$;

-- ── Grant / revoke ────────────────────────────────────────────────────────────
do $$
declare f text;
begin
  foreach f in array array[
    'public.my_streak_freeze_tokens()',
    'public.maybe_award_freeze(text)',
    'public.consume_streak_freeze(text, date)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant  execute on function %s to authenticated', f);
  end loop;
end;
$$;
