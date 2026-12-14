# WS4 Admin-Dashboard

Stand: 13.12.2026 · Bereich: `mobile/src/app/admin/**`, `mobile/src/lib/admin/**`, Migrationen 040–059.

## Pakete

| Paket | Inhalt | Stand |
|---|---|---|
| 4.1 | Übersicht: Kennzahlen und Verlauf | gemergt (#8), Migration 040 live |
| 4.2 | Nutzerliste: suchen, Detail, sperren, löschen | gemergt (#11), Migration 041 live |
| 4.3 | Modellkatalog und von Hand erfasste Motorräder | gemergt (#15), Migration 042 live |
| 4.4 | Inhalte: Tipps und Warnleuchten | PR offen |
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

## 4.3 Modellkatalog

### Datenbank (Migration 042)
- Regeln «admin insert/update/delete» mit `is_admin()` auf `manufacturers`, `models`, `model_variants`, `data_sources`, `model_maintenance_intervals`, `model_maintenance_interval_sources`, `model_variant_sources`, dazu `grant insert, update, delete` an `authenticated`. Ohne Admin-Rolle greift keine Regel: Ändern bleibt für alle anderen verboten, Lesen bleibt wie bisher für alle offen. `anon` bekommt keine Schreibrechte.
- `admin_custom_motorcycles()`: von Hand erfasste Motorräder (ohne Katalogmodell), gruppiert nach Marke und Modell, mit Anzahl Motorräder und Personen. Ohne Konto-Angaben.

### App
- `/admin/katalog`: alle Varianten mit Suche und Filter nach Status (offen, prüfen, geprüft), Anzahl Intervalle und wie viele davon nicht geprüft sind.
- `/admin/katalog/[id]`: Modell in der App ein-/ausblenden; Variante bearbeiten (Bezeichnung, Baujahre, Hubraum, Öl, Ölmenge, Notiz, Status); Quellen der Variante; jedes Intervall mit km, Monaten, «erstmals bei», Notiz, Status und eigenen Quellen; Intervall hinzufügen (nur Wartungsarten, die zum Antrieb passen) und löschen.
- `/admin/katalog/neu`: neues Modell mit erster Variante (Marke wird angelegt, falls neu). Aus «Fehlende Modelle» vorausgefüllt.
- `/admin/katalog/handerfasst` (Knopf und Seite heissen «Fehlende Modelle»): Antippen öffnet «Neues Modell».
- Regeln in der App: «geprüft» geht nur mit mindestens einer Quelle (Quellenpflicht). Wird bei «geprüft» die letzte Quelle entfernt, springt der Status automatisch auf «prüfen» zurück, mit Hinweis. Neue Intervalle starten höchstens mit «prüfen». Neue Quellen bekommen den nächsten freien Code `A<n>` und das heutige Datum als «abgerufen am».
- Code: `src/lib/admin/catalog.ts` (Daten), `src/lib/admin/catalogEditors.tsx` (Eingabe-Bausteine).

### Noch nicht
- Von Hand erfasste Motorräder werden nach dem Aufnehmen nicht automatisch mit dem neuen Katalogmodell verknüpft (würde Nutzerdaten ändern). Kann als eigenes Paket folgen.

## 4.4 Inhalte

### Datenbank (Migration 043)
- Regeln «admin insert/update/delete» mit `is_admin()` auf `tips`, `tip_translations`, `warning_lights`, `warning_light_translations`, dazu Grants an `authenticated`.
- Neue Regel «admin read» auf `tips`: Admins sehen auch Entwürfe. Damit Entwürfe nicht in der normalen Tipp-Liste einer Admin-Person auftauchen, filtern `getTips()` und `getTip()` in `src/lib/data.ts` jetzt auf `published_at <= jetzt` (vorher erledigte das nur die Regel).
- `tip_translations`: «public read» ist neu an den Tipp gebunden (Text nur lesbar, wenn der Tipp sichtbar ist). Vorher waren Entwurfstexte über die API für alle lesbar.
- Neue Tabellen `tip_sources` und `warning_light_sources` (Verknüpfung zu `data_sources`): RLS an, `revoke all`, Lesen für alle, Einfügen/Löschen nur Admins.

### App
- `/admin/inhalte`: Tipps (Kategorie, Entwurf oder veröffentlicht, Anzahl Quellen) und Warnleuchten (Dringlichkeit, Anzahl Quellen).
- `/admin/inhalte/tipp/[id]` (`neu` für einen neuen Tipp): Titel, Kurzfassung, Text (Markdown), Kategorie, Schwierigkeit, Reihenfolge; veröffentlichen/zurückziehen mit Rückfrage; Quellen; löschen. Neue Tipps starten als Entwurf, die Adresse (`slug`) entsteht aus dem Titel und bleibt danach fest.
- `/admin/inhalte/warnleuchte/[code]`: Name, andere Namen, Bedeutung, «Was tun?», Farben, Dringlichkeit, genormtes Symbol; Quellen.
- Quellenpflicht: Tipps nur mit mindestens einer Quelle veröffentlichen, «Veröffentlichen» erst nach dem Speichern; bei einem veröffentlichten Tipp lässt sich die letzte Quelle nicht entfernen. Warnleuchten (sofort live, sicherheitsrelevant) lassen sich nur mit mindestens einer Quelle speichern, die letzte Quelle lässt sich nicht entfernen. Bestehende Tipps und Warnleuchten haben noch keine Quellen verknüpft (Liste zeigt «ohne Quelle»); sie bleiben sichtbar, bis Rosalie Quellen ergänzt.
- Neue Warnleuchten anlegen geht noch nicht (braucht ein Symbol in der App).

## Vor dem Launch (Inhalte)
- Bei allen bestehenden Tipps und Warnleuchten Quellen nachtragen (heute «ohne Quelle»).
- Wintertipp korrigieren: rät, den Motor im Winter laufen zu lassen; ADAC rät ab (siehe WS6).

## Hinweise für andere Workstreams
- **WS2 (Datenschutzerklärung)**: Bei einer Löschung oder Sperre durch die Betreiberin werden E-Mail-Adresse, Datum und Aktion im Admin-Protokoll gespeichert, um die Löschung nachweisen zu können. Die E-Mail wird nach 12 Monaten entfernt.

## Offen
- Nach dem Merge von 4.4: Migration 043 einspielen (Version auf 20261214100043 setzen), Advisors prüfen. Die Advisor-Warnung «authenticated kann security definer ausführen» ist bei den admin_*-Funktionen gewollt (sie prüfen is_admin()).
