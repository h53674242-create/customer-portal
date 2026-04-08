-- Dedupe table for Video Clone API webhook deliveries.
-- The worker retries on 5xx/timeout, so the same event_id may arrive 2-3 times.
-- We store seen ids for 7 days and no-op on repeats.
create table if not exists public.webhook_events (
  event_id     text primary key,
  source       text not null default 'video_clone',
  job_id       text,
  status       text,
  received_at  timestamptz not null default now()
);

create index if not exists webhook_events_received_at_idx
  on public.webhook_events (received_at desc);

-- RLS: only the service role writes to this table.
alter table public.webhook_events enable row level security;

-- Service role policy for webhook_events
create policy "Service role full access webhook_events" on public.webhook_events
  for all to service_role using (true) with check (true);

-- Purge rows older than 7 days (run from a cron route or pg_cron).
-- For now a manual DELETE works:
--   delete from webhook_events where received_at < now() - interval '7 days';
