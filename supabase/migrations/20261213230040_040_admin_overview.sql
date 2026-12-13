-- =====================================================================
--  Migration 040 · Admin-Übersicht (WS4, Paket 4.1)
-- =====================================================================
--  Zwei Funktionen für die Startseite des Admin-Dashboards:
--  - admin_overview(): Kennzahlen (Nutzer, neu, aktiv, Motorräder,
--    Wartungen, Termine) als ein JSON-Objekt.
--  - admin_daily_stats(p_days): Verlauf pro Tag (neue Nutzer, aktive
--    Nutzer, Wartungen) für die Grafik.
--
--  Beide lesen über Tabellen hinweg (auch auth.users), darum
--  security definer. Sie prüfen zuerst is_admin(), sonst Fehler.
--  Sie geben nur Zahlen zurück, keine E-Mails oder Inhalte.
--
--  «Aktiv» = mindestens ein Nutzungsereignis (app_events) im Zeitraum
--  oder eine Anmeldung (auth.users.last_sign_in_at) im Zeitraum.
--  Tage zählen nach Schweizer Zeit (Europe/Zurich).
-- =====================================================================

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with active as (
    select e.user_id, max(e.created_at) as last_at
    from public.app_events e
    where e.user_id is not null and e.created_at >= now() - interval '30 days'
    group by e.user_id
    union all
    select u.id, u.last_sign_in_at
    from auth.users u
    where u.last_sign_in_at >= now() - interval '30 days'
  ),
  active_per_user as (
    select user_id, max(last_at) as last_at from active group by user_id
  )
  select jsonb_build_object(
    'users_total',        (select count(*) from auth.users),
    'users_new_7d',       (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'users_new_30d',      (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'users_active_7d',    (select count(*) from active_per_user where last_at >= now() - interval '7 days'),
    'users_active_30d',   (select count(*) from active_per_user),
    'motorcycles',        (select count(*) from public.motorcycles where deleted_at is null and sold_at is null),
    'motorcycles_custom', (select count(*) from public.motorcycles where deleted_at is null and sold_at is null and model_variant_id is null),
    'maintenance_events', (select count(*) from public.maintenance_events where deleted_at is null),
    'maintenance_30d',    (select count(*) from public.maintenance_events where deleted_at is null and created_at >= now() - interval '30 days'),
    'calendar_upcoming',  (select count(*) from public.calendar_events where deleted_at is null and starts_at >= now()),
    'calendar_total',     (select count(*) from public.calendar_events where deleted_at is null),
    'generated_at',       now()
  )
  into result;

  return result;
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

create or replace function public.admin_daily_stats(p_days integer default 30)
returns table (
  day          date,
  new_users    integer,
  active_users integer,
  maintenance  integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  n integer := least(greatest(coalesce(p_days, 30), 1), 365);
  today date := (now() at time zone 'Europe/Zurich')::date;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  with days as (
    select generate_series(today - (n - 1), today, interval '1 day')::date as d
  ),
  since as (
    select ((today - (n - 1))::timestamp at time zone 'Europe/Zurich') as ts
  ),
  signups as (
    select (u.created_at at time zone 'Europe/Zurich')::date as d, count(*)::integer as c
    from auth.users u, since
    where u.created_at >= since.ts
    group by 1
  ),
  activity as (
    select (e.created_at at time zone 'Europe/Zurich')::date as d, count(distinct e.user_id)::integer as c
    from public.app_events e, since
    where e.created_at >= since.ts and e.user_id is not null
    group by 1
  ),
  maint as (
    select (m.created_at at time zone 'Europe/Zurich')::date as d, count(*)::integer as c
    from public.maintenance_events m, since
    where m.created_at >= since.ts and m.deleted_at is null
    group by 1
  )
  select days.d,
         coalesce(signups.c, 0),
         coalesce(activity.c, 0),
         coalesce(maint.c, 0)
  from days
  left join signups  on signups.d  = days.d
  left join activity on activity.d = days.d
  left join maint    on maint.d    = days.d
  order by days.d;
end;
$$;

revoke execute on function public.admin_daily_stats(integer) from public, anon;
grant execute on function public.admin_daily_stats(integer) to authenticated;
