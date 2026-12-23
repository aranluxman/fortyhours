-- Server-only timestamp of the last AI finder request, used to allow one
-- request per student every 10 seconds.
alter table public.fh_profiles add column if not exists finder_used_at timestamptz;
-- No grant to authenticated: only the edge function (service role) writes it.
