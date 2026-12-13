-- =====================================================================
--  Migration 020 · Kontakt-Nachrichten (WS2.4)
-- =====================================================================
--  Kontaktformular auf /kontakt. Alle dürfen schreiben (auch ohne
--  Login), lesen/bearbeiten/löschen nur Admins (Postfach, WS4.6).
--
--  Spam-Schutz in der Datenbank (Trigger, nicht umgehbar über die API):
--  - höchstens 3 Nachrichten pro E-Mail-Adresse und Stunde,
--  - höchstens 30 Nachrichten insgesamt in 10 Minuten.
--  Dazu in der App ein verstecktes Feld (Honigtopf) und eine Mindestzeit.
--
--  Aufbewahrung laut Datenschutzerklärung höchstens zwei Jahre: Der
--  gleiche Trigger löscht bei jeder neuen Nachricht ältere als 2 Jahre
--  (kein pg_cron nötig).
-- =====================================================================

create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text check (name is null or char_length(name) between 1 and 100),
  email       text not null check (
                char_length(email) <= 254
                and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
              ),
  message     text not null check (char_length(message) between 10 and 4000),
  -- eingeloggt: eigene ID automatisch, sonst leer; Konto gelöscht -> leer
  user_id     uuid references auth.users (id) on delete set null default auth.uid(),
  status      text not null default 'neu' check (status in ('neu', 'erledigt')),
  handled_at  timestamptz
);

comment on table public.contact_messages is 'Nachrichten aus dem Kontaktformular. Lesen nur Admins. Ältere als 2 Jahre werden gelöscht.';

create index contact_messages_created_at_idx on public.contact_messages (created_at desc);
create index contact_messages_email_created_at_idx on public.contact_messages (lower(email), created_at desc);
create index contact_messages_user_id_idx on public.contact_messages (user_id);

-- ---------------------------------------------------------------------
-- Spam-Schutz und Aufräumen
-- ---------------------------------------------------------------------
create or replace function public.contact_messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Werte, die niemand von aussen setzen darf
  new.status := 'neu';
  new.handled_at := null;
  new.created_at := now();
  new.user_id := (select auth.uid());
  new.email := lower(trim(new.email));
  new.name := nullif(trim(new.name), '');
  new.message := trim(new.message);

  if (select count(*) from public.contact_messages
       where lower(email) = new.email and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'too many messages' using errcode = 'P0001', hint = 'rate_limit_email';
  end if;

  if (select count(*) from public.contact_messages
       where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many messages' using errcode = 'P0001', hint = 'rate_limit_global';
  end if;

  delete from public.contact_messages where created_at < now() - interval '2 years';

  return new;
end;
$$;

revoke execute on function public.contact_messages_before_insert() from public, anon, authenticated;

create trigger contact_messages_before_insert
  before insert on public.contact_messages
  for each row execute function public.contact_messages_before_insert();

-- ---------------------------------------------------------------------
-- Regeln (RLS)
-- ---------------------------------------------------------------------
alter table public.contact_messages enable row level security;

create policy "anyone can send" on public.contact_messages
  for insert to anon, authenticated
  with check (true);

create policy "admin read" on public.contact_messages
  for select to authenticated using ((select public.is_admin()));

create policy "admin update" on public.contact_messages
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "admin delete" on public.contact_messages
  for delete to authenticated using ((select public.is_admin()));

-- Rechte ausdrücklich: schreiben nur die drei Formularfelder,
-- Admins lesen, setzen den Status und löschen.
revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, message) on public.contact_messages to anon, authenticated;
grant select, delete on public.contact_messages to authenticated;
grant update (status, handled_at) on public.contact_messages to authenticated;
