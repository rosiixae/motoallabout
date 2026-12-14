-- =====================================================================
--  Migration 030 · Zustimmung und Onboarding im Profil (WS3)
-- =====================================================================
--  1. profiles bekommt:
--     - terms_accepted_at / terms_version: wann und welcher Fassung der
--       Nutzungsbedingungen und Datenschutzerklärung zugestimmt wurde.
--     - onboarding_completed_at: Einführung nach der ersten Anmeldung
--       erledigt oder übersprungen.
--  2. Die Zustimmung setzt nur die Datenbank (Zeit = Serverzeit):
--     - bei der Registrierung aus den Metadaten (terms_accepted = true),
--     - später über die Funktion accept_terms(version).
--     Die App darf diese zwei Spalten nicht direkt ändern.
--  3. Bestehende Konten gelten als «Onboarding erledigt», damit sie die
--     Einführung nicht nachträglich sehen. Ihre Zustimmung fehlt noch und
--     wird beim nächsten Anmelden einmal abgefragt.
-- =====================================================================

alter table public.profiles
  add column terms_accepted_at       timestamptz,
  add column terms_version           text check (char_length(terms_version) <= 20),
  add column onboarding_completed_at timestamptz;

update public.profiles set onboarding_completed_at = now() where onboarding_completed_at is null;

-- Neues Konto → Profil (mit Zustimmung) + Benachrichtigungs-Einstellungen.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  accepted boolean := coalesce(new.raw_user_meta_data ->> 'terms_accepted', '') = 'true';
begin
  insert into public.profiles (id, display_name, terms_accepted_at, terms_version)
  values (
    new.id,
    new.raw_user_meta_data ->> 'display_name',
    case when accepted then now() end,
    case when accepted then left(new.raw_user_meta_data ->> 'terms_version', 20) end
  );
  insert into public.notification_preferences (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

-- Zustimmung nachholen oder einer neuen Fassung zustimmen.
create or replace function public.accept_terms(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if p_version is null or char_length(p_version) not between 1 and 20 then
    raise exception 'invalid version';
  end if;
  update public.profiles
     set terms_accepted_at = now(), terms_version = p_version
   where id = uid;
end;
$$;

revoke execute on function public.accept_terms(text) from public, anon;
grant execute on function public.accept_terms(text) to authenticated;

-- Die App darf nur diese Spalten ändern (nicht die Zustimmung).
-- Profile legt nur der Trigger an, die App fügt nie selbst eines ein.
revoke insert, update on public.profiles from authenticated;
grant update (display_name, locale_code, country_code, distance_unit, riding_since, onboarding_completed_at)
  on public.profiles to authenticated;
