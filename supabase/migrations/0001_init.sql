-- Plūdė shared server (Supabase, free plan). Paste into SQL Editor once, or run by the deploy workflow.
-- Users sign in anonymously: no name, no email. Each phone gets a random user id.
-- Location: report places and, only while a user chooses to be visible at a water body, their position.

-- Reports from anglers ------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('patrol', 'hazard', 'ice', 'bite')),
  water_id text not null check (char_length(water_id) <= 40),
  place_key text check (char_length(place_key) <= 40),
  detail text check (char_length(detail) <= 40),
  lat double precision not null check (lat between 53.8 and 56.5),
  lng double precision not null check (lng between 20.9 and 26.9),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  yes int not null default 0,
  no int not null default 0,
  flags int not null default 0,
  hidden boolean not null default false
);
create index reports_recent on public.reports (created_at desc);

-- How long a report lives (hours), same as the app: patrol 2 h after the last confirmation.
create or replace function public.report_expires(r public.reports) returns timestamptz
language sql immutable as $$
  select case r.type
    when 'patrol' then greatest(r.created_at, coalesce(r.confirmed_at, r.created_at)) + interval '2 hours'
    when 'bite' then r.created_at + interval '6 hours'
    when 'hazard' then r.created_at + interval '12 hours'
    else r.created_at + interval '24 hours' end
$$;

-- At most 10 reports per user per hour.
create or replace function public.reports_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  if (select count(*) from reports where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_reports';
  end if;
  new.created_at := now();
  new.confirmed_at := null;
  new.yes := 0; new.no := 0; new.flags := 0; new.hidden := false;
  return new;
end $$;
create trigger reports_limit before insert on public.reports for each row execute function public.reports_limit();

-- Votes: one per user per report; "yes" on a patrol restarts its 2-hour clock -------
create table public.votes (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  value text not null check (value in ('yes', 'no')),
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create or replace function public.votes_apply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from reports where id = new.report_id and user_id = auth.uid()) then
    raise exception 'own_report';
  end if;
  new.user_id := auth.uid();
  update reports set
    yes = yes + (new.value = 'yes')::int,
    no = no + (new.value = 'no')::int,
    confirmed_at = case when new.value = 'yes' then now() else confirmed_at end
  where id = new.report_id;
  return new;
end $$;
create trigger votes_apply before insert on public.votes for each row execute function public.votes_apply();

-- "Report this post": three different users hide it until the owner checks -----
create table public.flags (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('false', 'personal', 'offensive', 'other')),
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create or replace function public.flags_apply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  update reports set flags = flags + 1, hidden = (flags + 1 >= 3) where id = new.report_id;
  return new;
end $$;
create trigger flags_apply before insert on public.flags for each row execute function public.flags_apply();

-- Visible anglers: only while they switch it on at a water body; gone after 15 min without an update.
create table public.presence (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  lat double precision not null check (lat between 53.8 and 56.5),
  lng double precision not null check (lng between 20.9 and 26.9),
  since timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row-level security: everyone reads live data; each user writes only their own rows.
alter table public.reports enable row level security;
alter table public.votes enable row level security;
alter table public.flags enable row level security;
alter table public.presence enable row level security;

-- Authors always see their own reports (also hidden ones), so they can delete them.
create policy "read live reports" on public.reports for select to authenticated
  using ((not hidden and public.report_expires(reports) > now()) or user_id = auth.uid());
create policy "add report" on public.reports for insert to authenticated with check (true);
create policy "delete own report" on public.reports for delete to authenticated using (user_id = auth.uid());

create policy "read own votes" on public.votes for select to authenticated using (user_id = auth.uid());
create policy "vote" on public.votes for insert to authenticated with check (true);

create policy "flag" on public.flags for insert to authenticated with check (true);

create policy "read fresh presence" on public.presence for select to authenticated using (updated_at > now() - interval '15 minutes');
create policy "set own presence" on public.presence for insert to authenticated with check (user_id = auth.uid());
create policy "update own presence" on public.presence for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own presence" on public.presence for delete to authenticated using (user_id = auth.uid());

-- Live updates for the map.
alter publication supabase_realtime add table public.reports;

-- Housekeeping: old reports and stale presence are deleted every hour.
create extension if not exists pg_cron;
select cron.schedule('plude-cleanup', '17 * * * *', $$
  delete from public.reports where created_at < now() - interval '3 days';
  delete from public.presence where updated_at < now() - interval '1 hour';
$$);

-- Owner's review list: hidden reports (open in Table Editor, delete or set hidden = false).
create view public.review_queue with (security_invoker = true) as
  select id, type, water_id, detail, created_at, yes, no, flags from public.reports where hidden;
revoke all on public.review_queue from anon, authenticated;
