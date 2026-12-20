-- Server-only timestamp of the last summary email, used as a cooldown so the
-- "email my summary" button can't be used to spam an inbox.
alter table public.fh_profiles add column if not exists summary_sent_at timestamptz;
-- No grant to authenticated: only the edge function (service role) writes it.
