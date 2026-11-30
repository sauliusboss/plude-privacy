-- Plūdė+ map layers with real data: where patrols and bites were reported in the last 30 days.
-- Reports themselves are still deleted after 3 days. Before deletion only an anonymous point is kept
-- (type, place rounded to about 1 km, day; no user id) for 30 days. "Delete all my data" removes reports
-- before they are archived, so nothing of a deleted user is kept.

create table if not exists public.history (
  type text not null check (type in ('patrol', 'bite')),
  lat real not null,
  lng real not null,
  day date not null
);
create index if not exists history_type_day on public.history (type, day);
alter table public.history enable row level security;
-- No policies: the table is read only through map_history() below.

create or replace function public.map_history(kind text)
returns table (lat double precision, lng double precision)
language sql stable security definer set search_path = public as $$
  (select round(r.lat::numeric, 2)::float8, round(r.lng::numeric, 2)::float8
     from public.reports r
    where r.type = kind and not r.hidden and r.created_at > now() - interval '30 days')
  union all
  (select h.lat::float8, h.lng::float8 from public.history h where h.type = kind and h.day > current_date - 30)
  limit 20000;
$$;
revoke all on function public.map_history(text) from public, anon;
grant execute on function public.map_history(text) to authenticated;

-- Hourly housekeeping: archive anonymous points, then delete old reports, stale presence and old history.
select cron.unschedule('plude-cleanup');
select cron.schedule('plude-cleanup', '17 * * * *', $$
  insert into public.history (type, lat, lng, day)
    select type, round(lat::numeric, 2), round(lng::numeric, 2), created_at::date
      from public.reports
     where created_at < now() - interval '3 days' and not hidden and type in ('patrol', 'bite');
  delete from public.reports where created_at < now() - interval '3 days';
  delete from public.presence where updated_at < now() - interval '1 hour';
  delete from public.history where day < current_date - 30;
$$);
