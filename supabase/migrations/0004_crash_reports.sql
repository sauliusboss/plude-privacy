-- Crash reports the user chose to send: app version, phone model, Android version and the error's stack trace.
-- No location, no name. Phones can only add; only the developer reads them (dashboard). Kept 90 days.
create table if not exists public.crash_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  report text not null check (char_length(report) <= 14000)
);
alter table public.crash_reports enable row level security;
create policy "send crash report" on public.crash_reports for insert to authenticated with check (true);
select cron.schedule('plude-crash-cleanup', '53 4 * * *', $$
  delete from public.crash_reports where created_at < now() - interval '90 days';
$$);
