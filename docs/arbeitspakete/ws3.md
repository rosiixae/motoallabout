# WS3 Konto, Login & Onboarding

Stand: 13.12.2026 · Ordner: `src/app/(auth)/**`, `src/app/onboarding/**`, `src/lib/auth.tsx`, `supabase/templates/` · Migrationen 030–039

## Paket A: Zustimmung, E-Mail-Links, Vorlagen (3.1, 3.2, 3.3)

### Zustimmung bei der Registrierung (Migration 030)
- Registrieren geht nur mit Häkchen bei Nutzungsbedingungen und Datenschutzerklärung (Links auf die WS2-Seiten).
- Gespeichert in `profiles.terms_accepted_at` (Serverzeit) und `profiles.terms_version`.
  Die App schickt `terms_accepted` und `terms_version` als Metadaten mit, der Trigger `private.handle_new_user()` schreibt sie ins Profil.
- Die App kann diese zwei Spalten nicht selbst ändern (Spalten-Rechte). Nachholen oder neuer Fassung zustimmen: `rpc('accept_terms', { p_version })`.
- Fassung: `TERMS_VERSION` in `src/lib/auth.tsx`, heute **`2026-12-vorlaeufig`**, weil Nutzungsbedingungen und Datenschutzerklärung noch leer sind. Eine Zustimmung zu dieser Fassung gilt nur vorläufig.
- **Pflicht, sobald die echten Texte (WS2, Aufgabe 2.3) live gehen:** `TERMS_VERSION` erhöhen (z. B. `2027-01`, max. 20 Zeichen), danach bei jeder wesentlichen Änderung wieder. Wer einer anderen Fassung zugestimmt hat, wird beim nächsten Anmelden neu gefragt (Paket B).
- Neu in `profiles`: `onboarding_completed_at` (für Paket B). Bestehende Konten gelten als erledigt.
- Profile legt nur noch der Trigger an (`insert` für die App entzogen; die App hat nie selbst eingefügt).

### Links aus E-Mails
- Links in Mails führen immer in die Webapp (`WEB_APP_URL` bzw. die aktuelle Domain im Browser), auch wenn sie in der Handy-App angefordert wurden.
- `/bestaetigt`: Ziel nach «E-Mail bestätigen». Zeigt «bestätigt» oder «Link abgelaufen».
- `/passwort-neu`: Ziel nach «Passwort zurücksetzen». Neues Passwort zweimal eingeben. Ohne gültigen Link: Hinweis und Knopf «Neuen Link anfordern».
- In der Handy-App: auf «Passwort vergessen» kann man nach dem Senden den **Code aus dem Mail** eingeben und landet dann auf «Neues Passwort». Der Code steht erst im Mail, wenn die Vorlage `recovery.html` eingespielt ist.
- `useAuth()` liefert neu `recovery` (Anmeldung kam aus einem Passwort-Link). `authLinkError` enthält einen Fehler aus der Link-Adresse.

### E-Mail-Vorlagen
- Deutsch, in `supabase/templates/`. Einspielen von Hand im Dashboard: Anleitung in `supabase/templates/README.md`.

## Hinweis für WS2 (Landing & Rechtliches)
- Wenn die Texte für `/nutzungsbedingungen` und `/datenschutz` live gehen, im selben PR `TERMS_VERSION` in `mobile/src/lib/auth.tsx` erhöhen (siehe oben). Sonst bleiben alle bei der vorläufigen Zustimmung.
- Die Datenschutzerklärung soll nennen: gespeichert werden Zeitpunkt und Fassung der Zustimmung (`profiles.terms_accepted_at`, `terms_version`).

## Was Rosalie tun muss
1. Vorlagen im Supabase-Dashboard einfügen (Anleitung `supabase/templates/README.md`, ca. 5 Minuten).
2. Prüfen, dass unter Authentication → URL Configuration → Redirect URLs `https://motoallabout-mobile.vercel.app/**` steht.
3. Authentication → Passwords: «Leaked Password Protection» einschalten (Fehlermeldung dafür ist in der App schon auf Deutsch).

## Offen / nächste Pakete
- B (3.4): Onboarding nach erster Anmeldung (Name → Motorrad → km-Stand → Erinnerungen). Beim Anmelden wird die Zustimmung neu abgefragt, wenn sie **fehlt oder veraltet** ist (`terms_version` ≠ `TERMS_VERSION`).
- Später: eigenes Ziel für den Link «E-Mail-Adresse ändern» (heute führt er auf die Startseite).
- C (3.7): Daten-Export für Nutzer (JSON/CSV).
- 3.3 Absender/SMTP: mit WS7 (eigene Domain, Mail-Dienst).
- 3.5 Bot-Schutz und 3.6 Google/Apple/Magic Link: warten auf Rosalies Antworten im Fragebogen.

## Paket C: Daten-Export für Nutzer (3.7)

- Seite `/konto/daten` («Meine Daten herunterladen» im Profil, eine Zeile additiv in `(tabs)/profil.tsx`).
- **JSON** mit allem, was zum Konto gehört: Konto (E-Mail, erstellt, letzte Anmeldung) und die eigenen Zeilen aus `profiles`, `notification_preferences`, `motorcycles`, `odometer_readings`, `motorcycle_interval_overrides`, `maintenance_events`, `maintenance_event_items`, `calendar_events`, `seasonal_checklist_checks`, `attachments`, `favorite_workshops`, `notifications`, `push_tokens` (ohne den Geräte-Schlüssel). Row Level Security liefert nur eigene Zeilen.
- **CSV** (nur im Browser): Wartungen, eine Zeile pro erledigter Aufgabe, Semikolon und BOM für Excel, Formeln entschärft.
- Browser: Download. Handy-App: Teilen-Dialog mit dem JSON-Text (ohne Zusatzpaket).
- Reine Funktionen in `src/lib/account-export.ts` mit Tests.
- Nicht enthalten: Fotos/Belege als Dateien (nur Liste), `app_events` (nur für Admins lesbar; für eine vollständige Auskunft auf Anfrage per SQL). Neue Tabellen anderer Workstreams mit eigenen Daten in `TABLES` in `app/konto/daten.tsx` ergänzen.
