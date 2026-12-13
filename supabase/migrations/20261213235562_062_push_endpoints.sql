-- =====================================================================
--  Migration 062 · Web-Push nur an bekannte Push-Dienste (WS5)
-- =====================================================================
--  Ein Web-Push-Abo ist eine Adresse beim Push-Dienst des Browsers.
--  Damit niemand eine beliebige Adresse eintragen kann, an die dann der
--  Server Anfragen schickt, sind nur diese Dienste erlaubt:
--   - Google (Chrome, Edge auf Android, Samsung, Opera): fcm.googleapis.com
--   - Apple (Safari, iPhone ab iOS 16.4): *.push.apple.com
--   - Mozilla (Firefox): *.push.services.mozilla.com
--   - Microsoft (Edge auf Windows): *.notify.windows.com
--  Kommt ein neuer Dienst dazu: Regel hier und in der Edge Function
--  (supabase/functions/reminders/logic.ts, isAllowedPushEndpoint) ergänzen.
-- =====================================================================

alter table public.push_tokens
  add constraint push_tokens_web_endpoint_host check (
    platform <> 'web'
    or token ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  );
