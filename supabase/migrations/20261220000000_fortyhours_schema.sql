-- FortyHours schema. Every object is prefixed fh_ so it can live safely
-- next to other apps in a shared Supabase project.

-- ---------------------------------------------------------------
-- Profiles: one row per student (created by the app on first login)
-- ---------------------------------------------------------------
create table if not exists public.fh_profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  full_name        text not null default '' check (char_length(full_name) <= 120),
  school           text not null default '' check (char_length(school) <= 160),
  student_number   text not null default '' check (char_length(student_number) <= 32),
  graduation_year  int check (graduation_year between 2020 and 2045),
  guidance_email   text check (guidance_email is null or guidance_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  congrats_sent_at timestamptz,          -- set once by the server when 40h email goes out
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Activities: each volunteer session a student logs
-- ---------------------------------------------------------------
create table if not exists public.fh_activities (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  organization     text not null check (char_length(btrim(organization)) between 1 and 160),
  activity_date    date not null check (activity_date >= date '2015-01-01'),
  hours            numeric(5,2) not null check (hours > 0 and hours <= 24),
  description      text not null default '' check (char_length(description) <= 1000),
  supervisor_name  text not null default '' check (char_length(supervisor_name) <= 120),
  supervisor_email text not null default '' check (
    supervisor_email = '' or supervisor_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists fh_activities_user_date_idx
  on public.fh_activities (user_id, activity_date desc);

-- ---------------------------------------------------------------
-- Triggers: keep updated_at fresh, block future-dated activities
-- (CHECK constraints can't use "today", so a trigger does it)
-- ---------------------------------------------------------------
create or replace function public.fh_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.fh_validate_activity()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- one day of slack for time zones
  if new.activity_date > ((now() at time zone 'America/Toronto')::date + 1) then
    raise exception 'Activity date cannot be in the future' using errcode = '23514';
  end if;
  new.organization := btrim(new.organization);
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists fh_profiles_touch on public.fh_profiles;
create trigger fh_profiles_touch before update on public.fh_profiles
  for each row execute function public.fh_touch_updated_at();

drop trigger if exists fh_activities_validate on public.fh_activities;
create trigger fh_activities_validate before insert or update on public.fh_activities
  for each row execute function public.fh_validate_activity();

-- ---------------------------------------------------------------
-- Row Level Security: a student only ever sees their own rows
-- ---------------------------------------------------------------
alter table public.fh_profiles   enable row level security;
alter table public.fh_activities enable row level security;

drop policy if exists "fh_profiles own select" on public.fh_profiles;
drop policy if exists "fh_profiles own insert" on public.fh_profiles;
drop policy if exists "fh_profiles own update" on public.fh_profiles;
create policy "fh_profiles own select" on public.fh_profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "fh_profiles own insert" on public.fh_profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "fh_profiles own update" on public.fh_profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "fh_activities own select" on public.fh_activities;
drop policy if exists "fh_activities own insert" on public.fh_activities;
drop policy if exists "fh_activities own update" on public.fh_activities;
drop policy if exists "fh_activities own delete" on public.fh_activities;
create policy "fh_activities own select" on public.fh_activities
  for select to authenticated using (user_id = (select auth.uid()));
create policy "fh_activities own insert" on public.fh_activities
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "fh_activities own update" on public.fh_activities
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "fh_activities own delete" on public.fh_activities
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------
-- Grants: logged-out visitors get nothing. Students can't touch
-- congrats_sent_at (only the server can), so the 40h email can't be replayed.
-- ---------------------------------------------------------------
revoke all on public.fh_profiles   from anon, authenticated;
revoke all on public.fh_activities from anon, authenticated;

grant select on public.fh_profiles to authenticated;
grant insert (id, full_name, school, student_number, graduation_year, guidance_email)
  on public.fh_profiles to authenticated;
grant update (full_name, school, student_number, graduation_year, guidance_email)
  on public.fh_profiles to authenticated;

grant select, delete on public.fh_activities to authenticated;
grant insert (organization, activity_date, hours, description, supervisor_name, supervisor_email)
  on public.fh_activities to authenticated;
grant update (organization, activity_date, hours, description, supervisor_name, supervisor_email)
  on public.fh_activities to authenticated;

revoke execute on function public.fh_touch_updated_at() from public, anon, authenticated;
revoke execute on function public.fh_validate_activity() from public, anon, authenticated;
