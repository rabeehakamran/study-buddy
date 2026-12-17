-- Study Buddy — profiles (class, board, stream) + personalized study plans
-- Run AFTER 007_security.sql. Safe to run on a database that already has data.

-- =====================================================================
-- 1. Profile: class / board / stream (Buddy uses these to pitch answers at the right level)
-- =====================================================================
alter table public.profiles add column if not exists grade text;
alter table public.profiles add column if not exists board text;
alter table public.profiles add column if not exists stream text;

alter table public.profiles drop constraint if exists grade_length;
alter table public.profiles drop constraint if exists board_length;
alter table public.profiles drop constraint if exists stream_length;
alter table public.profiles add constraint grade_length check (grade is null or char_length(grade) <= 30);
alter table public.profiles add constraint board_length check (board is null or char_length(board) <= 40);
alter table public.profiles add constraint stream_length check (stream is null or char_length(stream) <= 40);

-- Same guard as before, now also tidying + checking the new fields.
create or replace function public.profiles_guard()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.display_name := public.clean_name(new.display_name, 30);
  if new.display_name = '' then raise exception 'Please choose a name'; end if;
  if not public.is_clean_text(new.display_name) then raise exception 'Please choose a kinder name 🎀'; end if;
  new.grade := nullif(public.clean_name(new.grade, 30), '');
  new.board := nullif(public.clean_name(new.board, 40), '');
  new.stream := nullif(public.clean_name(new.stream, 40), '');
  if not (public.is_clean_text(new.grade) and public.is_clean_text(new.board) and public.is_clean_text(new.stream)) then
    raise exception 'Please keep it kind 🎀';
  end if;
  if tg_op = 'UPDATE' then new.id := old.id; new.created_at := old.created_at; end if;
  return new;
end;
$$;
revoke execute on function public.profiles_guard() from public, anon, authenticated;

-- =====================================================================
-- 2. Study plans (made by Buddy, saved by the student; only she can see hers)
-- =====================================================================
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  exam_name text not null check (char_length(exam_name) between 1 and 60),
  exam_date date not null,
  inputs jsonb not null check (octet_length(inputs::text) <= 10000),
  plan jsonb not null check (octet_length(plan::text) <= 60000),
  done jsonb not null default '[]'::jsonb check (jsonb_typeof(done) = 'array' and octet_length(done::text) <= 5000)
);
create index if not exists study_plans_user_idx on public.study_plans (user_id, created_at desc);
alter table public.study_plans enable row level security;

drop policy if exists "own plans" on public.study_plans;
create policy "own plans" on public.study_plans
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop trigger if exists study_plans_limit on public.study_plans;
create trigger study_plans_limit before insert on public.study_plans
  for each row execute function public.enforce_row_limit('20');

-- =====================================================================
-- 3. AI usage: plans get their own daily count
-- =====================================================================
alter table public.ai_usage add column if not exists plans int not null default 0 check (plans >= 0);

create or replace function public.plans_used_today(tz text)
returns int language sql stable security invoker set search_path = ''
as $$
  select coalesce((select u.plans from public.ai_usage u
                   where u.user_id = (select auth.uid()) and u.day = (now() at time zone tz)::date), 0);
$$;

-- Same atomic "take one if any are left" as before, now also for 'plans'.
create or replace function public.claim_ai_credit(kind text, tz text, lim int)
returns int language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone tz)::date;
  n int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if kind not in ('chats', 'quizzes', 'plans') then raise exception 'Unknown kind'; end if;
  insert into public.ai_usage (user_id, day) values (uid, d) on conflict do nothing;
  if kind = 'chats' then
    update public.ai_usage set chats = chats + 1 where user_id = uid and day = d and chats < lim returning chats into n;
  elsif kind = 'quizzes' then
    update public.ai_usage set quizzes = quizzes + 1 where user_id = uid and day = d and quizzes < lim returning quizzes into n;
  else
    update public.ai_usage set plans = plans + 1 where user_id = uid and day = d and plans < lim returning plans into n;
  end if;
  return n;
end;
$$;

-- Everyone's plans today added up (one number, no names).
create or replace function public.ai_plan_total_today(tz text)
returns bigint language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(u.plans), 0) from public.ai_usage u where u.day = (now() at time zone tz)::date;
$$;

do $$
declare f text;
begin
  foreach f in array array['public.plans_used_today(text)', 'public.claim_ai_credit(text, text, int)', 'public.ai_plan_total_today(text)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
