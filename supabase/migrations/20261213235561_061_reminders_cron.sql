-- =====================================================================
--  Migration 061 · Erinnerungen alle 15 Minuten verschicken (WS5)
-- =====================================================================
--  pg_cron ruft alle 15 Minuten die Edge Function «reminders» auf.
--  Sie verschickt fällige Web-Push-Erinnerungen (reminder_queue) und
--  montags die E-Mail-Zusammenfassung.
--
--  Adresse und Passwort stehen im Supabase Vault. Das Passwort erzeugt
--  diese Migration zufällig in der Datenbank, es steht nirgends im Code.
--  Die Edge Function liest es über reminders_get_config() (Migration 060).
--  Fehlt die Edge Function noch, schlägt nur der Aufruf fehl (sichtbar in
--  net._http_response), die Datenbank läuft normal weiter.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret('https://bszhiiimzskgnwadjbpk.supabase.co', 'project_url',
                                'Supabase-Adresse für geplante Aufrufe (WS5)');
  end if;
  if not exists (select 1 from vault.secrets where name = 'reminders_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'reminders_cron_secret',
                                'Passwort pg_cron -> Edge Function reminders (WS5)');
  end if;
end $$;

-- Alten Auftrag gleichen Namens ersetzen (falls die Migration nochmals läuft)
select cron.unschedule(jobid) from cron.job where jobname = 'reminders-every-15-min';

select cron.schedule(
  'reminders-every-15-min',
  '*/15 * * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := jsonb_build_object('source', 'cron'),
    timeout_milliseconds := 60000
  );
  $job$
);

-- Aufräumen: Protokoll nach 180 Tagen löschen, verschickte oder
-- aufgegebene Erinnerungen nach 60 Tagen.
select cron.unschedule(jobid) from cron.job where jobname = 'notification-deliveries-cleanup';

select cron.schedule(
  'notification-deliveries-cleanup',
  '30 3 * * *',
  $job$
  delete from public.notification_deliveries where created_at < now() - interval '180 days';
  delete from public.reminder_queue
   where send_at < now() - interval '60 days' and (sent_at is not null or attempts >= 5);
  $job$
);
