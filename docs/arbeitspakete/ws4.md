# WS4 Admin-Dashboard

Stand: 13.12.2026 · Bereich: `mobile/src/app/admin/**`, `mobile/src/lib/admin/**`, Migrationen 040–059.

## Pakete

| Paket | Inhalt | Stand |
|---|---|---|
| 4.1 | Übersicht: Kennzahlen und Verlauf | PR offen |
| 4.2 | Nutzerliste: suchen, Detail, sperren, löschen | folgt |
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

## Offen
- Nach dem Merge: Migration 040 auf Supabase einspielen, danach Security Advisors prüfen.
