# WS5 PWA & Erinnerungen

Stand: 13.12.2026 · Paket 5.1 (Web-Push) und 5.2 (E-Mail-Zusammenfassung) in PR #13; 5.3 bis 5.5 (Hinweise, Offline, Manifest) und die Push-Adress-Regel im Folge-PR.

## Was es gibt

### Erinnerungen im Browser (Web-Push)
- Die Handy-App plant Mitteilungen wie bisher lokal auf dem Gerät (`src/lib/notifications.ts`).
- Im Browser rechnet die App dieselben Erinnerungen aus (gleicher Code, `plannedMaintenance()`), schickt sie aber an Supabase (`sync_reminders()` → Tabelle `reminder_queue`). Die Edge Function `reminders` verschickt sie zur geplanten Zeit als Web-Push.
- Abgedeckt: Wartung (pro Motorrad, wie auf dem Handy 9 Uhr, x Tage vorher), Saison, Termine (am Vortag), Kilometerstand (Sonntag 18 Uhr, wiederholt).
- Einschalten: Profil → Erinnerungen → «Mitteilungen einschalten» (`src/components/WebPushCard.tsx`). Dort gibt es auch «Test-Mitteilung schicken».
- iPhone/iPad: Web-Push gibt es nur in der installierten Webapp (Home-Bildschirm, ab iOS 16.4). Die Karte erklärt das.
- Tippen auf die Mitteilung öffnet die passende Seite (Service Worker `public/sw.js`, nur Pfade innerhalb der App).

### Wochen-Zusammenfassung per E-Mail
- Schalter in Profil → Erinnerungen (Handy und Browser). **Heute ausgeblendet** («kommt bald»), bis ein E-Mail-Dienst läuft: dann `EMAIL_DIGEST_AVAILABLE` in `src/lib/notificationsWeb.ts` auf `true` setzen. Kommt montags ab 7 Uhr Ortszeit (Zeitzone des Geräts beim Einschalten).
- Inhalt rechnet die Datenbank selbst aus (`reminder_digest()`, aus der Ansicht `motorcycle_maintenance_status` plus Termine der nächsten 14 Tage). Stimmt also auch für Leute, die nur die Handy-App nutzen. Saison-Aufgaben und MFK fehlen dort (die App hat dafür eigene Regeln); die E-Mail sagt das in einem Satz.
- Ist nichts fällig, geht keine E-Mail raus.
- **Anbieter einsteckbar** (`supabase/functions/reminders/email.ts`). Heute vorbereitet: Resend. Solange kein Anbieter eingerichtet ist, verschickt die Funktion keine E-Mails; Web-Push läuft trotzdem.

### Datenbank (Migrationen 060, 061; Dateien `20261213235560_060_web_push.sql`, `20261213235561_061_reminders_cron.sql`)
| Was | Zweck | Wer darf |
|---|---|---|
| `push_tokens` + `p256dh`, `auth_secret`, `user_agent` | Web-Push-Abos pro Browser | eigene Zeilen; Speichern über `register_web_push()` (ein Browser gehört der zuletzt angemeldeten Person) |
| `notification_preferences` + `km_weekly_reminder`, `email_digest`, `timezone` | Einstellungen | eigene Zeile |
| `reminder_queue` | geplante Erinnerungen | lesen/löschen eigene; anlegen/ändern nur über `sync_reminders()` (Versandstatus kann niemand von Hand setzen) |
| `notification_deliveries` | Versand-Protokoll ohne Inhalte (Art, Kanal, Status, Grund) | nur Admins lesen (für WS4) |
| `claim_due_reminders()`, `reminder_digest()`, `reminders_get_config()`, `reminders_set_vapid()` | nur für die Edge Function | nur `service_role` |
| pg_cron `reminders-every-15-min` | ruft die Edge Function alle 15 Min. auf | – |
| pg_cron `notification-deliveries-cleanup` | löscht Protokoll nach 180 Tagen, erledigte Erinnerungen nach 60 Tagen | – |

Grenzen gegen Missbrauch: höchstens 100 Erinnerungen pro Abgleich, 500 pro Person, 10 Browser pro Person, Test-Mitteilung höchstens 1 pro Minute. Zu spät verschickte Erinnerungen (Server mehr als 2 Tage aus) werden übersprungen statt nachgeholt.

### Schlüssel (nichts davon steht im Code)
- `reminders_cron_secret` (Passwort pg_cron → Edge Function): erzeugt Migration 061 zufällig im Supabase Vault.
- VAPID-Schlüssel (Web-Push): erzeugt die Edge Function beim ersten Aufruf selbst und legt sie im Vault ab. Die App holt den öffentlichen Schlüssel über die Funktion (`{"action": "public_key"}`).
- Achtung: Die VAPID-Schlüssel nie austauschen oder löschen, sonst sind alle Browser-Abos ungültig und alle müssen Mitteilungen neu einschalten.

## Einrichten (einmal)
1. PR mergen → die Supabase-GitHub-Integration spielt die Migrationen 060 und 061 ein.
2. Edge Function `reminders` deployen, **Verify JWT aus** (die Funktion prüft Cron-Passwort bzw. Login selbst):
   `supabase functions deploy reminders --no-verify-jwt` (oder per Supabase-MCP).
3. Prüfen: Profil → Erinnerungen im Browser → einschalten → «Test-Mitteilung schicken».
4. Später, sobald ein E-Mail-Dienst da ist (WS7, Rosalie legt das Konto an): in Supabase → Edge Functions → Secrets
   - `EMAIL_PROVIDER` = `resend`
   - `RESEND_API_KEY` = Schlüssel aus dem Resend-Konto
   - `EMAIL_FROM` = z. B. `MotoAllAbout <erinnerung@motoallabout.ch>` (Domain muss beim Dienst bestätigt sein)
   - optional `APP_URL`, wenn die eigene Domain live ist (Links in der E-Mail).
   Ein anderer Anbieter: eine Klasse in `email.ts` ergänzen, sonst nichts ändern.
5. Dann in der App `EMAIL_DIGEST_AVAILABLE = true` setzen (eigener kleiner PR).

## Tests
- Edge-Function-Logik: `deno test supabase/functions/reminders/` (15 Tests: Überspringen, Wiederholung, Zeitzone, E-Mail-Text, Escape).
- Migrationen 060/061 lokal auf Postgres 16 mit allen bisherigen Migrationen eingespielt; RLS und Rechte geprüft (fremde Zeilen unsichtbar, direkter Insert verboten, Server-Funktionen für `authenticated`/`anon` gesperrt, `//fremde-seite` als Link abgelehnt, erneuter Abgleich verschickt nichts doppelt).
- `npm run typecheck`, `npm test` grün.

## Hinweise für andere Workstreams
- **WS2 (Datenschutz)**: nennen, dass für Web-Push der Push-Dienst des Browsers (Google, Apple, Mozilla) die Mitteilung zustellt (Inhalt verschlüsselt), dass pro Browser ein Abo gespeichert wird und dass für die E-Mail-Zusammenfassung der E-Mail-Dienst (z. B. Resend) die Adresse erhält. Versand-Protokoll: 180 Tage.
- **WS3 (Abmelden, Pflicht vor dem Launch)**: beim Abmelden im Browser `disableWebPush()` aus `src/lib/notificationsWeb.ts` aufrufen, damit ein geteiltes Gerät keine Mitteilungen mehr bekommt.
- **WS4 (Admin)**: `notification_deliveries` für eine Kennzahl «Erinnerungen verschickt / fehlgeschlagen» nutzen (Admin-Leserecht ist schon da).
- **WS7**: E-Mail-Dienst einrichten (siehe oben), eigene Domain → `APP_URL`.

## Bekannte Grenzen
- Im Browser werden Wartungs-Erinnerungen beim Öffnen der Startseite neu berechnet (wie auf dem Handy). Wer die Webapp monatelang nicht öffnet, bekommt nur die zuletzt geplanten.
- Kilometer-Erinnerung: Schalter im Browser gilt für den Browser, auf dem Handy für das Handy (lokal).
- Gelöschte Termine: Die Funktion prüft vor dem Versand, ob es den Termin noch gibt.

### Hinweise in der Webapp (5.3, 5.4)
`src/components/PwaBanner.tsx` (eingebunden in `_layout.tsx`, nur im Browser) zeigt oben genau einen Hinweis, in dieser Reihenfolge:
1. **Keine Verbindung**: «Du siehst, was zuletzt geladen war. Speichern geht erst wieder mit Verbindung.»
2. **Neue Version**: Sobald ein neuer Service Worker übernimmt, Knopf «Jetzt neu laden». Beim Zurückkehren in die App fragt sie nach einer neuen Version.
3. **Installieren** (nur angemeldet, nicht auf Landing/Login/Admin/Onboarding): Chrome/Android mit Knopf «Installieren», iPhone-Safari mit Anleitung «Teilen → Zum Home-Bildschirm». «Später» blendet ihn 30 Tage aus.
Logik in `src/lib/pwa.ts` (`useOnline`, `useUpdateAvailable`, `useInstallHint`).

**Offline-Daten (Entscheid):** Persönliche Daten werden bewusst *nicht* dauerhaft im Browser gespeichert (geteilte Geräte, Datenschutz; so steht es schon in `sw.js`). Ohne Netz bleibt sichtbar, was im offenen Fenster schon geladen ist, und die Meldung oben erklärt es. Rosalie hat das am 17.12.2026 bestätigt: Daten werden nicht offline gespeichert.

### Manifest (5.5)
`id`, `categories` ergänzt. Icons 192, 512, maskable 512, Apple-Touch und Favicon sind da (Platzhalter bis zum Designkit, WS8). Lighthouse hat seit Version 12 keine eigene PWA-Wertung mehr; geprüft wurden die Installierbarkeits-Kriterien von Chrome (Manifest mit Name, Icons 192/512, `start_url`, `display: standalone`, Service Worker mit fetch-Handler): erfüllt.

### Nur bekannte Push-Dienste (Migration 062)
Web-Push-Adressen nur bei Google (`fcm.googleapis.com`), Apple (`*.push.apple.com`), Mozilla (`*.push.services.mozilla.com`) und Microsoft (`*.notify.windows.com`). Gleiche Regel in der Datenbank (Constraint) und in der Edge Function (`isAllowedPushEndpoint`). So kann niemand den Server Anfragen an beliebige Adressen schicken lassen.
