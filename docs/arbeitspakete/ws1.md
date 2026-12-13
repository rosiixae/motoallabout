# WS1 Fundament

Stand: 13.12.2026 · Grundlage für WS2 (Landing), WS3 (Konto), WS4 (Admin), WS5 (PWA).

## Was es gibt

### Admin-Rolle (Migration 011)
- Tabelle `app_admins(user_id, note, created_at)`. Eintragen nur per SQL/Migration, nie aus der App.
- Funktion `public.is_admin()`: `true`, wenn die eingeloggte Person in `app_admins` steht. `security definer`, `stable`, nur für `authenticated` ausführbar. Sie verrät nur den eigenen Status.
- Rosalie ist als erste Admin eingetragen.
- **Muster für Admin-Lesezugriff** auf eine Tabelle:
  ```sql
  create policy "admin read" on public.<tabelle>
    for select to authenticated using ((select public.is_admin()));
  ```
  Für Admin-Statistik oder -Aktionen über mehrere Tabellen: eigene RPC mit `security definer`, `set search_path = ''`, die zuerst `if not public.is_admin() then raise exception 'not allowed'; end if;` prüft.
- In der App: `useIsAdmin()` und `fetchIsAdmin()` aus `src/lib/roles.ts`. Das steuert nur die Anzeige; geschützt wird in der Datenbank.

### Nutzungsereignisse (Migration 012)
- Tabelle `app_events(id, created_at, name, user_id, platform, props)`.
- Schreiben: nur eingeloggt, nur mit eigener `user_id`. Lesen: nur Admins. Ändern/Löschen über die API: niemand.
- Wird ein Konto gelöscht, wird `user_id` leer, das Ereignis bleibt anonym für die Statistik.
- `props` ist ein kleines JSON-Objekt (max. 2 KB), keine Inhalte und keine persönlichen Daten hineinschreiben.
- In der App: `track(name, props?)` aus `src/lib/track.ts`. Wartet nicht, wirft nie, macht nichts ohne Login.
- Ereignisse heute: `session_start` (einmal pro App-Start und Person), `bike_added` (`from_catalog`), `maintenance_logged` (`tasks`, `by`), `calendar_event_added`.
- Neue Ereignisse: Namen im Typ `AppEventName` in `track.ts` ergänzen (klein, mit `_`).

### Routing
- `/` ist neu `src/app/(public)/index.tsx` (alte `src/app/index.tsx` entfernt).
  - Handy-App: wie bisher direkt zu Login bzw. Home.
  - Browser eingeloggt: zu `/home`. Browser nicht eingeloggt: Landingpage.
  - Die Weiterleitung steckt in `<StartGate>` (`src/components/StartGate.tsx`); WS2 ersetzt nur den Inhalt darin.
- Öffentliche Platzhalter-Seiten: `/datenschutz`, `/impressum`, `/nutzungsbedingungen`, `/kontakt` (Gerüst `PublicPage` in `src/components/PublicPage.tsx`).
- `/admin`: leere, geschützte Hülle. Ohne Login → `/login`, ohne Admin-Rolle → `/home`. Im Profil erscheint für Admins die Zeile «Admin».

### Volle Breite im Browser
- `WebFrame` in `src/app/_layout.tsx`: Die Gruppen `(public)` und `admin` nutzen die volle Breite, der Rest bleibt in der 560-px-Spalte.
- Neue Bausteine in `ui.tsx`: `CONTENT_MAX_WIDTH` (1080), `<PageWidth>` und die Option `maxWidth` bei `<Screen>`, damit Inhalte in der Mitte lesbar bleiben.

## Hinweise für andere Workstreams
- **WS2 (Pflicht vor dem öffentlichen Launch)**: Die Datenschutzerklärung muss `app_events` nennen: welche Daten (Ereignisname, Zeit, Plattform, Konto-ID, wenige Zusatzwerte), Zweck (eigene Nutzungsstatistik, keine Dritten) und dass die Konto-ID beim Löschen des Kontos entfernt wird.
- **WS2**: Landing-Inhalt in `(public)/index.tsx` innerhalb von `<StartGate>` bauen. Für statisches Rendern (SEO) später prüfen, ob `StartGate` beim Laden statt `<Loading>` direkt die Landing zeigen soll.
- **WS4**: Admin-RPCs immer mit `is_admin()`-Prüfung; Statistik aus `app_events` und `auth.users` (letzte Anmeldung).
- **WS5**: Das PWA-Manifest hat `start_url: "/"`. Eingeloggte landen damit auf Home, nicht eingeloggte auf der Landingpage. Falls die installierte App direkt das Login zeigen soll: `start_url` anpassen.

## Offen
- Nichts, das WS2–WS5 blockiert.
