-- =====================================================================
--  Migration 041 · Admin: Nutzer verwalten (WS4, Paket 4.2)
-- =====================================================================
--  - admin_list_users(p_search, p_limit, p_offset): Liste mit Suche
--    nach E-Mail oder Name.
--  - admin_get_user(p_user_id): Detail einer Person (Zahlen, keine
--    Inhalte wie Notizen oder Kosten).
--  - admin_set_user_blocked(p_user_id, p_blocked): sperren/entsperren.
--    Sperren setzt auth.users.banned_until und beendet alle Sitzungen.
--  - admin_delete_user(p_user_id): Konto löschen. Alle eigenen Daten
--    hängen per «on delete cascade» am Konto (wie delete_my_account).
--
--  Alle prüfen zuerst is_admin(). Sich selbst oder andere Admins kann
--  man nicht sperren oder löschen.
--
--  Jede Aktion landet im Protokoll admin_audit_log (wer, wann, was).
--  Die E-Mail steht dort, damit eine Löschung nachvollziehbar bleibt;
--  das Protokoll lesen nur Admins. Frist: Nach 12 Monaten wird die
--  E-Mail geleert (täglicher Auftrag mit pg_cron, unten).
-- =====================================================================

create table public.admin_audit_log (
  id             bigint generated always as identity primary key,
  created_at     timestamptz not null default now(),
  admin_id       uuid references auth.users (id) on delete set null,
  action         text not null check (action in ('user_blocked', 'user_unblocked', 'user_deleted')),
  target_user_id uuid,
  target_email   text,
  details        jsonb not null default '{}'::jsonb
);

comment on table public.admin_audit_log is 'Protokoll der Admin-Aktionen. Schreiben nur über Admin-Funktionen.';

create index admin_audit_log_created_at_idx on public.admin_audit_log (created_at desc);
create index admin_audit_log_target_idx on public.admin_audit_log (target_user_id);

alter table public.admin_audit_log enable row level security;

revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;

create policy "admin read" on public.admin_audit_log
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Liste
-- ---------------------------------------------------------------------
create or replace function public.admin_list_users(
  p_search text default null,
  p_limit  integer default 50,
  p_offset integer default 0
)
returns table (
  id              uuid,
  email           text,
  display_name    text,
  created_at      timestamptz,
  last_sign_in_at timestamptz,
  is_blocked      boolean,
  is_admin        boolean,
  motorcycles     integer,
  total_count     bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := nullif(lower(trim(coalesce(p_search, ''))), '');
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select u.id,
         u.email::text,
         p.display_name,
         u.created_at,
         u.last_sign_in_at,
         coalesce(u.banned_until > now(), false),
         exists (select 1 from public.app_admins a where a.user_id = u.id),
         (select count(*)::integer from public.motorcycles m
           where m.owner_id = u.id and m.deleted_at is null and m.sold_at is null),
         count(*) over ()
  from auth.users u
  left join public.profiles p on p.id = u.id
  where q is null
     or strpos(lower(coalesce(u.email, '')), q) > 0
     or strpos(lower(coalesce(p.display_name, '')), q) > 0
  order by u.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

revoke execute on function public.admin_list_users(text, integer, integer) from public, anon;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Detail
-- ---------------------------------------------------------------------
create or replace function public.admin_get_user(p_user_id uuid)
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

  select jsonb_build_object(
    'id',                 u.id,
    'email',              u.email,
    'display_name',       p.display_name,
    'created_at',         u.created_at,
    'email_confirmed_at', u.email_confirmed_at,
    'last_sign_in_at',    u.last_sign_in_at,
    'is_blocked',         coalesce(u.banned_until > now(), false),
    'is_admin',           exists (select 1 from public.app_admins a where a.user_id = u.id),
    'last_event_at',      (select max(e.created_at) from public.app_events e where e.user_id = u.id),
    'platforms',          coalesce((select jsonb_agg(distinct e.platform) from public.app_events e
                                     where e.user_id = u.id and e.platform is not null), '[]'::jsonb),
    'maintenance_events', (select count(*) from public.maintenance_events me
                             join public.motorcycles m on m.id = me.motorcycle_id
                           where m.owner_id = u.id and me.deleted_at is null),
    'calendar_events',    (select count(*) from public.calendar_events c
                           where c.user_id = u.id and c.deleted_at is null),
    'motorcycles',        coalesce((
                            select jsonb_agg(jsonb_build_object(
                                     'id', m.id,
                                     'name', coalesce(
                                       nullif(trim(concat_ws(' ', mf.name, mo.name)), ''),
                                       nullif(trim(concat_ws(' ', m.custom_manufacturer, m.custom_model)), ''),
                                       'Motorrad'),
                                     'from_catalog', m.model_variant_id is not null,
                                     'model_year', m.model_year,
                                     'sold', m.sold_at is not null,
                                     'created_at', m.created_at)
                                   order by m.created_at)
                            from public.motorcycles m
                            left join public.model_variants v on v.id = m.model_variant_id
                            left join public.models mo on mo.id = v.model_id
                            left join public.manufacturers mf on mf.id = mo.manufacturer_id
                            where m.owner_id = u.id and m.deleted_at is null), '[]'::jsonb)
  )
  into result
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = p_user_id;

  if result is null then
    raise exception 'user not found' using errcode = 'P0002';
  end if;

  return result;
end;
$$;

revoke execute on function public.admin_get_user(uuid) from public, anon;
grant execute on function public.admin_get_user(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Gemeinsame Prüfung für Aktionen (nicht über die API aufrufbar)
-- ---------------------------------------------------------------------
create or replace function public.admin_check_target(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target_email text;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'not allowed on own account' using errcode = '42501';
  end if;
  if exists (select 1 from public.app_admins a where a.user_id = p_user_id) then
    raise exception 'not allowed on admin account' using errcode = '42501';
  end if;
  select u.email::text into target_email from auth.users u where u.id = p_user_id;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  return target_email;
end;
$$;

revoke execute on function public.admin_check_target(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Sperren / entsperren
-- ---------------------------------------------------------------------
create or replace function public.admin_set_user_blocked(p_user_id uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_email text := public.admin_check_target(p_user_id);
begin
  if p_blocked then
    -- 100 Jahre, wie «ban_duration» beim Supabase-Admin-API (statt «infinity», das nicht jedes Programm lesen kann)
    update auth.users set banned_until = now() + interval '100 years' where id = p_user_id;
    -- laufende Sitzungen beenden (Refresh-Tokens hängen an den Sitzungen)
    delete from auth.sessions where user_id = p_user_id;
  else
    update auth.users set banned_until = null where id = p_user_id;
  end if;

  insert into public.admin_audit_log (admin_id, action, target_user_id, target_email)
  values ((select auth.uid()), case when p_blocked then 'user_blocked' else 'user_unblocked' end, p_user_id, target_email);
end;
$$;

revoke execute on function public.admin_set_user_blocked(uuid, boolean) from public, anon;
grant execute on function public.admin_set_user_blocked(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Löschen
-- ---------------------------------------------------------------------
create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_email text := public.admin_check_target(p_user_id);
begin
  insert into public.admin_audit_log (admin_id, action, target_user_id, target_email)
  values ((select auth.uid()), 'user_deleted', p_user_id, target_email);

  delete from auth.users where id = p_user_id;
end;
$$;

revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Frist: E-Mail im Protokoll nach 12 Monaten leeren
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.admin_audit_log_expire_emails()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.admin_audit_log
     set target_email = null
   where target_email is not null
     and created_at < now() - interval '12 months';
$$;

revoke execute on function public.admin_audit_log_expire_emails() from public, anon, authenticated;

-- täglich um 03:15 UTC; bei erneutem Einspielen wird der Auftrag ersetzt
select cron.schedule('admin-audit-log-expire-emails', '15 3 * * *', 'select public.admin_audit_log_expire_emails()');
