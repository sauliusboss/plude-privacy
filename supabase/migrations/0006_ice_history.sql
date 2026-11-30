-- Plūdė+ "ice history": every ice-thickness report of a water body this season, kept after the live report is deleted.
-- Only the water body, the thickness band, the day and how many anglers confirmed it. No user id, no exact place.

create table if not exists public.ice_history (
  water_id text not null,
  band text not null,
  day date not null,
  yes int not null default 0,
  no int not null default 0
);
create index if not exists ice_history_water_day on public.ice_history (water_id, day);
alter table public.ice_history enable row level security;
-- No policies: read only through water_ice_history() below.

-- Live (not yet deleted) and archived ice reports of one water body for the last 150 days, newest first.
create or replace function public.water_ice_history(wid text)
returns table (day date, band text, yes int, no int)
language sql stable security definer set search_path = public as $$
  (select r.created_at::date, r.detail, r.yes, r.no from public.reports r
    where r.type = 'ice' and r.water_id = wid and not r.hidden and r.detail is not null and r.created_at > now() - interval '150 days')
  union all
  (select h.day, h.band, h.yes, h.no from public.ice_history h where h.water_id = wid and h.day > current_date - 150)
  order by 1 desc
  limit 200;
$$;
revoke all on function public.water_ice_history(text) from public, anon;
grant execute on function public.water_ice_history(text) to authenticated;

-- Hourly housekeeping (replaces the job from 0002): archive anonymous patrol / bite points and ice reports,
-- then delete old reports, stale presence and old history.
select cron.unschedule('plude-cleanup');
select cron.schedule('plude-cleanup', '17 * * * *', $$
  insert into public.history (type, lat, lng, day)
    select type, round(lat::numeric, 2), round(lng::numeric, 2), created_at::date
      from public.reports
     where created_at < now() - interval '3 days' and not hidden and type in ('patrol', 'bite');
  insert into public.ice_history (water_id, band, day, yes, no)
    select water_id, detail, created_at::date, yes, no
      from public.reports
     where created_at < now() - interval '3 days' and not hidden and type = 'ice' and detail is not null;
  delete from public.reports where created_at < now() - interval '3 days';
  delete from public.presence where updated_at < now() - interval '1 hour';
  delete from public.history where day < current_date - 30;
  delete from public.ice_history where day < current_date - 200;
$$);
