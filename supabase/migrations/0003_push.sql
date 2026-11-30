-- Alerts on the phone (Firebase Cloud Messaging), also when the app is closed.
-- Each phone that switched alerts on keeps one row: its push token, an approximate place (~1 km, where the
-- app was last opened), radius, report types, saved water bodies and quiet hours. No name, no email.
-- A new report calls the Edge Function "notify", which finds who should get it and sends the alerts.

create table if not exists public.push_targets (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  token text not null check (char_length(token) <= 400),
  lat real,
  lng real,
  radius_km int not null default 10 check (radius_km between 1 and 50),
  types text[] not null default '{patrol,hazard,ice,bite}',
  waters text[] not null default '{}' check (coalesce(array_length(waters, 1), 0) <= 30),
  quiet boolean not null default true,
  lang text not null default 'lt' check (lang in ('lt', 'en')),
  updated_at timestamptz not null default now()
);
alter table public.push_targets enable row level security;
create policy "own push target read" on public.push_targets for select to authenticated using (user_id = auth.uid());
create policy "own push target add" on public.push_targets for insert to authenticated with check (user_id = auth.uid());
create policy "own push target change" on public.push_targets for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own push target remove" on public.push_targets for delete to authenticated using (user_id = auth.uid());

-- Each report is announced once.
alter table public.reports add column if not exists notified boolean not null default false;

-- Who gets an alert about this report: same type switched on, within their radius of their last place,
-- or the report is on one of their saved water bodies. Not the author. Quiet hours 22:00–06:00 Lithuanian time.
create or replace function public.push_targets_for(rid uuid)
returns table (token text, lang text, dist_km double precision, watched boolean)
language sql stable security definer set search_path = public as $$
  with r as (select * from public.reports where id = rid),
       quiet_now as (select extract(hour from now() at time zone 'Europe/Vilnius') >= 22
                         or extract(hour from now() at time zone 'Europe/Vilnius') < 6 as q)
  select t.token, t.lang,
         case when t.lat is null then null else
           sqrt(power((t.lat - r.lat) * 110.54, 2) + power((t.lng - r.lng) * 111.32 * cos(radians(r.lat)), 2)) end,
         r.water_id = any (t.waters)
    from public.push_targets t, r, quiet_now
   where t.user_id <> r.user_id
     and r.type = any (t.types)
     and t.updated_at > now() - interval '30 days'
     and not (t.quiet and quiet_now.q)
     and (r.water_id = any (t.waters)
          or (t.lat is not null and
              sqrt(power((t.lat - r.lat) * 110.54, 2) + power((t.lng - r.lng) * 111.32 * cos(radians(r.lat)), 2)) <= t.radius_km));
$$;
revoke all on function public.push_targets_for(uuid) from public, anon, authenticated;
grant execute on function public.push_targets_for(uuid) to service_role;

-- New report -> Edge Function "notify" (it checks the report itself, so the call needs no secret).
create extension if not exists pg_net;
create or replace function public.reports_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://ggvvqkfpzzyhilqvwfdl.supabase.co/functions/v1/notify',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('id', new.id)
  );
  return new;
end $$;
drop trigger if exists reports_notify on public.reports;
create trigger reports_notify after insert on public.reports for each row execute function public.reports_notify();

-- Stale phones are forgotten after 60 days.
select cron.schedule('plude-push-cleanup', '41 3 * * *', $$
  delete from public.push_targets where updated_at < now() - interval '60 days';
$$);
