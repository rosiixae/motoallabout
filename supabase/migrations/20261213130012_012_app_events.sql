-- =====================================================================
--  Migration 012 · Nutzungsereignisse für die Admin-Statistik
-- =====================================================================
--  Kleine, eigene Statistik ohne Dritte: Die App schreibt Ereignisse
--  wie «session_start», «bike_added», «maintenance_logged» (Helper
--  track() in mobile/src/lib/track.ts). Keine IP, kein Gerät, keine
--  Inhalte, nur Name, Plattform und wenige Zusatzwerte.
--
--  - Schreiben: nur eingeloggte Personen, nur mit der eigenen ID.
--  - Lesen: nur Admins (für das Dashboard, WS4).
--  - Wird ein Konto gelöscht, bleibt das Ereignis ohne Person stehen
--    (user_id wird leer) und ist damit anonym.
-- =====================================================================

create table public.app_events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text not null check (name ~ '^[a-z][a-z0-9_]{1,49}$'),
  user_id    uuid references auth.users (id) on delete set null default auth.uid(),
  platform   text check (platform in ('web', 'ios', 'android')),
  props      jsonb not null default '{}'::jsonb
             check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 2048)
);

comment on table public.app_events is 'Nutzungsereignisse für die eigene Statistik (Admin). Keine Daten an Dritte.';

create index app_events_created_at_idx on public.app_events (created_at desc);
create index app_events_name_created_at_idx on public.app_events (name, created_at desc);
create index app_events_user_id_idx on public.app_events (user_id);

alter table public.app_events enable row level security;

create policy "insert own events" on public.app_events
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "admin read" on public.app_events
  for select to authenticated using ((select public.is_admin()));

-- Rechte wie im Rest des Schemas ausdrücklich vergeben:
-- nur einfügen und (für Admins, per Regel) lesen, nie ändern oder löschen.
revoke all on public.app_events from anon, authenticated;
grant select, insert on public.app_events to authenticated;
