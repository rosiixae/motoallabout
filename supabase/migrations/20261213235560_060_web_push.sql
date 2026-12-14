-- =====================================================================
--  Migration 060 · Erinnerungen im Browser (Web-Push) und per E-Mail (WS5)
-- =====================================================================
--  Die Handy-App plant Erinnerungen lokal auf dem Gerät. Im Browser geht
--  das nicht: Dort schickt der Server die Mitteilung (Web-Push).
--
--  1. push_tokens: Schlüssel für Web-Push-Abos (Browser).
--  2. notification_preferences: Kilometer-Erinnerung und E-Mail-Zusammenfassung.
--  3. reminder_queue: geplante Erinnerungen. Die Webapp rechnet wie die
--     Handy-App aus, was wann fällig ist, und legt die Erinnerungen hier ab.
--     Die Edge Function «reminders» verschickt sie zur geplanten Zeit.
--  4. notification_deliveries: Versand-Protokoll (nur für Admins lesbar).
--  5. Funktionen für die App (Abo speichern, Erinnerungen abgleichen) und
--     für den Server (fällige Erinnerungen holen, Wochen-Zusammenfassung).
--
--  Geplanter Aufruf der Edge Function: Migration 061.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Web-Push-Abos
-- ---------------------------------------------------------------------
-- token = Endpoint-Adresse des Push-Dienstes (Google, Apple, Mozilla …).
alter table public.push_tokens
  add column p256dh      text check (char_length(p256dh) between 20 and 200),
  add column auth_secret text check (char_length(auth_secret) between 10 and 100),
  add column user_agent  text check (char_length(user_agent) <= 300),
  add constraint push_tokens_token_length check (char_length(token) <= 1000),
  add constraint push_tokens_web_keys check (
    platform <> 'web'
    or (token ~ '^https://' and p256dh is not null and auth_secret is not null)
  );

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

comment on column public.push_tokens.p256dh is 'Web-Push: öffentlicher Schlüssel des Browsers (base64url).';
comment on column public.push_tokens.auth_secret is 'Web-Push: Auth-Geheimnis des Browsers (base64url).';


-- ---------------------------------------------------------------------
-- 2. Einstellungen
-- ---------------------------------------------------------------------
alter table public.notification_preferences
  add column km_weekly_reminder boolean not null default false,
  add column email_digest       boolean not null default false,
  add column timezone           text not null default 'Europe/Zurich'
                                check (char_length(timezone) between 1 and 64);

comment on column public.notification_preferences.km_weekly_reminder is
  'Web: jeden Sonntag 18 Uhr an den Kilometerstand erinnern (die Handy-App plant das lokal).';
comment on column public.notification_preferences.email_digest is
  'Wochen-Zusammenfassung per E-Mail (Montag, 7 Uhr Ortszeit).';


-- ---------------------------------------------------------------------
-- 3. Geplante Erinnerungen
-- ---------------------------------------------------------------------
create table public.reminder_queue (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  motorcycle_id  uuid references public.motorcycles(id) on delete cascade,
  reminder_key   text not null check (reminder_key ~ '^[a-z_]+:[A-Za-z0-9_:.-]{1,150}$'),
  kind           text not null check (kind in ('maintenance', 'seasonal', 'event', 'km_weekly')),
  title          text not null check (char_length(title) between 1 and 120),
  body           text not null check (char_length(body) between 1 and 300),
  -- nur Pfade innerhalb der App (kein fremder Link in der Mitteilung)
  url            text check (url ~ '^/[A-Za-z0-9_/?=&.%-]*$' and url !~ '^//' and char_length(url) <= 300),
  due_on         date,
  send_at        timestamptz not null,
  repeat_every   interval check (repeat_every is null or repeat_every = interval '7 days'),
  sent_at        timestamptz,
  claimed_at     timestamptz,
  attempts       smallint not null default 0,
  last_error     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, reminder_key)
);

comment on table public.reminder_queue is
  'Geplante Erinnerungen für Web-Push. Die App legt sie per sync_reminders() an, die Edge Function «reminders» verschickt sie.';

create index reminder_queue_due_idx on public.reminder_queue (send_at) where sent_at is null;
create index reminder_queue_motorcycle_idx on public.reminder_queue (motorcycle_id);

alter table public.reminder_queue enable row level security;

create policy "own rows read" on public.reminder_queue
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows delete" on public.reminder_queue
  for delete to authenticated using (user_id = (select auth.uid()));

-- Anlegen und Ändern nur über sync_reminders(): so kann niemand den
-- Versandstatus (sent_at, attempts) von Hand setzen.
revoke all on public.reminder_queue from anon, authenticated;
grant select, delete on public.reminder_queue to authenticated;


-- ---------------------------------------------------------------------
-- 4. Versand-Protokoll
-- ---------------------------------------------------------------------
create table public.notification_deliveries (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid references auth.users(id) on delete set null,
  kind        text not null check (kind in ('maintenance', 'seasonal', 'event', 'km_weekly', 'digest', 'test')),
  channel     text not null check (channel in ('push', 'email')),
  status      text not null check (status in ('sent', 'failed', 'skipped')),
  detail      text check (char_length(detail) <= 300)
);

comment on table public.notification_deliveries is
  'Protokoll verschickter Erinnerungen (für Admin-Statistik und Fehlersuche). Keine Inhalte.';

create index notification_deliveries_created_idx on public.notification_deliveries (created_at desc);
create index notification_deliveries_user_idx on public.notification_deliveries (user_id, kind, created_at desc);

alter table public.notification_deliveries enable row level security;

create policy "admin read" on public.notification_deliveries
  for select to authenticated using ((select public.is_admin()));

revoke all on public.notification_deliveries from anon, authenticated;
grant select on public.notification_deliveries to authenticated;


-- ---------------------------------------------------------------------
-- 5a. App: Web-Push-Abo speichern
-- ---------------------------------------------------------------------
-- Ein Browser hat genau ein Abo. Meldet sich auf demselben Browser eine
-- andere Person an, wechselt das Abo zu ihr (sonst bekäme die erste
-- Person weiter Mitteilungen auf einem fremden Gerät).
create function public.register_web_push(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not allowed';
  end if;
  if (select count(*) from public.push_tokens where user_id = uid and platform = 'web' and token <> p_endpoint) >= 10 then
    -- höchstens 10 Browser pro Person: den ältesten entfernen
    delete from public.push_tokens
     where id = (select id from public.push_tokens
                  where user_id = uid and platform = 'web'
                  order by last_seen_at asc limit 1);
  end if;
  insert into public.push_tokens (user_id, token, platform, p256dh, auth_secret, user_agent, last_seen_at)
  values (uid, p_endpoint, 'web', p_p256dh, p_auth, left(p_user_agent, 300), now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = 'web',
        p256dh = excluded.p256dh,
        auth_secret = excluded.auth_secret,
        user_agent = excluded.user_agent,
        last_seen_at = now(),
        updated_at = now();
end;
$$;

revoke execute on function public.register_web_push(text, text, text, text) from public, anon;
grant execute on function public.register_web_push(text, text, text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 5b. App: Erinnerungen abgleichen
-- ---------------------------------------------------------------------
-- p_scope: Präfix der Schlüssel, die die App gerade neu berechnet hat,
--          z. B. 'wartung:<motorrad-id>'. Erinnerungen mit diesem Präfix,
--          die nicht mehr in p_items stehen, werden gelöscht.
-- p_items: [{key, kind, title, body, url, due_on, send_at, repeat_every, motorcycle_id}]
-- Bleibt send_at gleich, bleibt auch der Versandstatus: Eine schon
-- verschickte Erinnerung geht nicht ein zweites Mal raus.
create function public.sync_reminders(p_scope text, p_items jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not allowed';
  end if;
  if p_scope !~ '^[a-z_]+:[A-Za-z0-9_:.-]{0,150}$' then
    raise exception 'invalid scope';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 100 then
    raise exception 'invalid items';
  end if;

  delete from public.reminder_queue q
   where q.user_id = uid
     and starts_with(q.reminder_key, p_scope)
     and not exists (select 1 from jsonb_array_elements(p_items) i where i->>'key' = q.reminder_key);

  insert into public.reminder_queue as q
    (user_id, motorcycle_id, reminder_key, kind, title, body, url, due_on, send_at, repeat_every)
  select
    uid,
    -- nur eigene Motorräder verknüpfen
    (select m.id from public.motorcycles m
      where m.id = nullif(i->>'motorcycle_id', '')::uuid and m.owner_id = uid),
    i->>'key',
    i->>'kind',
    i->>'title',
    i->>'body',
    nullif(i->>'url', ''),
    nullif(i->>'due_on', '')::date,
    (i->>'send_at')::timestamptz,
    nullif(i->>'repeat_every', '')::interval
  from jsonb_array_elements(p_items) i
  where starts_with(i->>'key', p_scope)
    and (i->>'send_at')::timestamptz between now() - interval '1 day' and now() + interval '400 days'
  on conflict (user_id, reminder_key) do update
    set motorcycle_id = excluded.motorcycle_id,
        kind = excluded.kind,
        title = excluded.title,
        body = excluded.body,
        url = excluded.url,
        due_on = excluded.due_on,
        repeat_every = excluded.repeat_every,
        send_at = excluded.send_at,
        sent_at = case when q.send_at = excluded.send_at then q.sent_at end,
        attempts = case when q.send_at = excluded.send_at then q.attempts else 0 end,
        last_error = case when q.send_at = excluded.send_at then q.last_error end,
        updated_at = now();

  if (select count(*) from public.reminder_queue where user_id = uid) > 500 then
    raise exception 'too many reminders';
  end if;
end;
$$;

revoke execute on function public.sync_reminders(text, jsonb) from public, anon;
grant execute on function public.sync_reminders(text, jsonb) to authenticated;


-- ---------------------------------------------------------------------
-- 5c. Server: fällige Erinnerungen holen (nur Edge Function, service_role)
-- ---------------------------------------------------------------------
-- Markiert die Zeilen als «in Arbeit» (claimed_at), damit zwei Läufe
-- dieselbe Erinnerung nicht doppelt verschicken.
create function public.claim_due_reminders(p_limit integer default 200)
returns setof public.reminder_queue
language sql
security definer
set search_path = ''
as $$
  update public.reminder_queue q
     set claimed_at = now(), attempts = q.attempts + 1
   where q.id in (
     select id from public.reminder_queue
      where sent_at is null
        and send_at <= now()
        and attempts < 5
        and (claimed_at is null or claimed_at < now() - interval '10 minutes')
      order by send_at
      limit least(greatest(p_limit, 1), 500)
      for update skip locked)
  returning q.*;
$$;

revoke execute on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;


-- ---------------------------------------------------------------------
-- 5d. Server: Inhalt der Wochen-Zusammenfassung (nur service_role)
-- ---------------------------------------------------------------------
-- Rechnet direkt aus der Datenbank (Ansicht motorcycle_maintenance_status),
-- damit die Zusammenfassung auch für Leute stimmt, die nur die Handy-App nutzen.
-- Liefert: [{bike, items: [{name, due_on, km_remaining, overdue}]}] und die Termine.
-- Saison-Aufgaben und MFK fehlen hier (die App rechnet sie mit eigenen Regeln);
-- im Browser kommen sie als Web-Push aus reminder_queue.
create function public.reminder_digest(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  prefs public.notification_preferences;
  bikes jsonb;
  events jsonb;
begin
  select * into prefs from public.notification_preferences where user_id = p_user;
  if not found then
    return jsonb_build_object('bikes', '[]'::jsonb, 'events', '[]'::jsonb);
  end if;

  if prefs.maintenance_reminders then
    select coalesce(jsonb_agg(b order by b->>'bike'), '[]'::jsonb) into bikes
    from (
      select jsonb_build_object(
               'bike', coalesce(nullif(m.nickname, ''),
                                nullif(concat_ws(' ', coalesce(mf.name, m.custom_manufacturer), coalesce(md.name, m.custom_model)), ''),
                                'Mein Motorrad'),
               'items', (
                 select jsonb_agg(jsonb_build_object(
                          'name', coalesce(t.name_i18n->>'de', s.task_type_code),
                          'due_on', s.due_on,
                          'km_remaining', s.km_remaining,
                          'overdue', (s.due_on is not null and s.due_on < current_date)
                                     or (s.km_remaining is not null and s.km_remaining < 0))
                        order by s.due_on nulls last)
                 from public.motorcycle_maintenance_status s
                 join public.maintenance_task_types t on t.code = s.task_type_code
                 where s.motorcycle_id = m.id
                   -- Saison-Aufgaben und MFK rechnet die App separat (Kalender, Fahrzeugausweis)
                   and t.seasonal_month is null
                   and s.task_type_code <> 'mfk'
                   and ((s.due_on is not null and s.due_on <= current_date + prefs.remind_days_before)
                        or (s.km_remaining is not null and s.km_remaining <= prefs.remind_km_before))
               )) as b
      from public.motorcycles m
      left join public.model_variants v on v.id = m.model_variant_id
      left join public.models md on md.id = v.model_id
      left join public.manufacturers mf on mf.id = md.manufacturer_id
      where m.owner_id = p_user and m.deleted_at is null and m.sold_at is null
    ) x
    where b->'items' is not null and jsonb_typeof(b->'items') = 'array';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'title', e.title, 'starts_at', e.starts_at, 'all_day', e.is_all_day)
         order by e.starts_at), '[]'::jsonb) into events
  from public.calendar_events e
  where e.user_id = p_user and e.deleted_at is null
    and e.starts_at >= now() and e.starts_at < now() + interval '14 days';

  return jsonb_build_object('bikes', coalesce(bikes, '[]'::jsonb), 'events', events);
end;
$$;

revoke execute on function public.reminder_digest(uuid) from public, anon, authenticated;
grant execute on function public.reminder_digest(uuid) to service_role;


-- ---------------------------------------------------------------------
-- 5e. Server: Schlüssel aus dem Vault (nur service_role)
-- ---------------------------------------------------------------------
-- Die Schlüssel stehen nie im Code:
--  - reminders_cron_secret: erzeugt Migration 061 in der Datenbank.
--  - vapid_public_key / vapid_private_key: erzeugt die Edge Function beim
--    ersten Aufruf selbst und legt sie hier ab.
create function public.reminders_get_config()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'cron_secret',   (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret'),
    'vapid_public',  (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public_key'),
    'vapid_private', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_private_key')
  );
$$;

revoke execute on function public.reminders_get_config() from public, anon, authenticated;
grant execute on function public.reminders_get_config() to service_role;

-- Speichert die VAPID-Schlüssel genau einmal. Gibt false zurück, wenn es
-- schon welche gibt (dann gelten die gespeicherten).
create function public.reminders_set_vapid(p_public text, p_private text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_public !~ '^[A-Za-z0-9_-]{80,100}$' or p_private !~ '^[A-Za-z0-9_-]{40,50}$' then
    raise exception 'invalid key';
  end if;
  -- zwei gleichzeitige Aufrufe nicht beide speichern lassen
  perform pg_advisory_xact_lock(hashtext('reminders_set_vapid'));
  if exists (select 1 from vault.secrets where name in ('vapid_public_key', 'vapid_private_key')) then
    return false;
  end if;
  perform vault.create_secret(p_public, 'vapid_public_key', 'Web-Push: öffentlicher VAPID-Schlüssel (WS5)');
  perform vault.create_secret(p_private, 'vapid_private_key', 'Web-Push: privater VAPID-Schlüssel (WS5)');
  return true;
end;
$$;

revoke execute on function public.reminders_set_vapid(text, text) from public, anon, authenticated;
grant execute on function public.reminders_set_vapid(text, text) to service_role;
