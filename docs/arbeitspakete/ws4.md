# WS4 Admin-Dashboard

Stand: 13.12.2026 · Bereich: `mobile/src/app/admin/**`, `mobile/src/lib/admin/**`, Migrationen 040–059.

## Pakete

| Paket | Inhalt | Stand |
|---|---|---|
| 4.1 | Übersicht: Kennzahlen und Verlauf | gemergt (#8), Migration 040 live |
| 4.2 | Nutzerliste: suchen, Detail, sperren, löschen | PR offen |
| 4.3 | Modellkatalog und von Hand erfasste Motorräder | folgt |
| 4.4 | Inhalte: Tipps und Warnleuchten | folgt |
| 4.5 | Werkstätten | folgt |
| 4.6 | Postfach (braucht WS2 2.4 und WS6 6.7) | zuletzt |
| 4.7 | System: Links, Advisors, Mitteilungen | folgt |

## 4.1 Übersicht

### Datenbank (Migration 040)
- `admin_overview()` → JSON mit: `users_total`, `users_new_7d`, `users_new_30d`, `users_active_7d`, `users_active_30d`, `motorcycles` (ohne gelöschte und verkaufte), `motorcycles_custom` (von Hand erfasst, ohne Katalogmodell), `maintenance_events`, `maintenance_30d`, `calendar_total`, `calendar_upcoming`, `generated_at`.
- `admin_daily_stats(p_days)` → eine Zeile pro Tag (`day`, `new_users`, `active_users`, `maintenance`). `p_days` wird auf 1–365 begrenzt. Tage nach Schweizer Zeit (Europe/Zurich).
- Beide: `security definer`, `set search_path = ''`, prüfen zuerst `is_admin()` (sonst Fehler `not allowed`, Code 42501). Nur für `authenticated` ausführbar. Sie geben nur Zahlen zurück, keine E-Mails oder Inhalte.
- **Aktiv** heisst: mindestens ein Ereignis in `app_events` im Zeitraum oder eine Anmeldung (`auth.users.last_sign_in_at`). Im Tagesverlauf zählt nur `app_events`, weil `last_sign_in_at` nur die letzte Anmeldung kennt.

### App
- `/admin` zeigt jetzt die Übersicht: sechs Kacheln, Verlauf (7/30/90 Tage) mit drei Säulendiagrammen, darunter die Bereiche.
- Bausteine `StatTile`, `TileGrid`, `DailyBars` in `src/lib/admin/ui.tsx` (nur Theme-Farben). Säule antippen oder mit der Maus darüberfahren zeigt Tag und Wert; Screenreader hören eine Zusammenfassung.
- Bereiche stehen in `src/lib/admin/sections.ts`. Ein Bereich ohne `href` zeigt «folgt». Jedes Paket schaltet seinen Bereich dort frei.
- Datenzugriff in `src/lib/admin/api.ts`.

### Geprüft
- Migration in einer Transaktion auf der Live-Datenbank ausprobiert und zurückgerollt: Admin bekommt Zahlen, Nicht-Admin bekommt `not allowed`.
- `npm run typecheck` und `expo export --platform web` laufen durch.

## 4.2 Nutzer

### Datenbank (Migration 041)
- Tabelle `admin_audit_log` (wer, wann, Aktion, betroffenes Konto mit E-Mail). Lesen nur Admins, schreiben nur über die Admin-Funktionen. Die E-Mail bleibt nach dem Löschen stehen, damit nachvollziehbar ist, was gelöscht wurde. **Frist: 12 Monate**, danach leert ein täglicher Auftrag (`pg_cron`, `admin-audit-log-expire-emails`, 03:15 UTC) die E-Mail; der Eintrag selbst (Aktion, Datum, Konto-ID) bleibt.
- `admin_list_users(p_search, p_limit, p_offset)`: Suche in E-Mail und Name (Teiltext, gross/klein egal), neueste zuerst, max. 200 pro Seite, `total_count` für «weitere laden».
- `admin_get_user(p_user_id)`: Registrierung, Bestätigung, letzte Anmeldung, zuletzt in der App, Geräte, Anzahl Wartungen/Termine, Motorräder (Name, Jahrgang, Katalog oder von Hand). Keine Notizen, Kosten oder Fotos.
- `admin_set_user_blocked(p_user_id, p_blocked)`: setzt `auth.users.banned_until` auf 100 Jahre (wie `ban_duration` im Supabase-Admin-API) und löscht alle Sitzungen; entsperren setzt es leer. Ein schon ausgestelltes Zugangs-Token gilt höchstens bis zu seinem Ablauf (Standard 1 Stunde).
- `admin_delete_user(p_user_id)`: löscht das Konto, alle eigenen Daten gehen per `on delete cascade` mit (wie `delete_my_account`).
- Sperren und Löschen gehen nie für das eigene Konto und nie für Admins (`admin_check_target`, nicht über die API aufrufbar).

### App
- `/admin/nutzer`: Suche, Liste (Name oder E-Mail, Status, seit wann, Anzahl Motorräder), 50 pro Seite.
- `/admin/nutzer/[id]`: Angaben, Nutzung, Motorräder, Knöpfe «Konto sperren»/«Sperre aufheben» und «Konto löschen», beide mit Rückfrage.

- Gesperrte Konten sehen beim Login: «Dieses Konto ist gesperrt …» (eine Zeile in `authErrorText`, `src/lib/auth.tsx`).

## Hinweise für andere Workstreams
- **WS2 (Datenschutzerklärung)**: Bei einer Löschung oder Sperre durch die Betreiberin werden E-Mail-Adresse, Datum und Aktion im Admin-Protokoll gespeichert, um die Löschung nachweisen zu können. Die E-Mail wird nach 12 Monaten entfernt.

## Offen
- Nach dem Merge von 4.2: Migration 041 einspielen (Version auf 20261213230041 setzen), Advisors prüfen. Die Advisor-Warnung «authenticated kann security definer ausführen» ist bei den admin_*-Funktionen gewollt (sie prüfen is_admin()).
