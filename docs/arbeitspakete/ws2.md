# WS2 Landingpage & Rechtliches

Stand: 13.12.2026

## 2.1 Landingpage (`/`, nur Browser ohne Login)
- Datei: `mobile/src/app/(public)/index.tsx`, Texte in `mobile/src/content/public/landing.ts`.
- Abschnitte: Kopf (Nutzen, «Gratis starten», «Anmelden»; Bild folgt mit dem Designkit, bis dahin kein sichtbarer Platzhalter), Funktionen (6 Karten), So funktioniert's (3 Schritte), Installationsanleitung PWA (iPhone/Android), Häufige Fragen (aufklappbar), Abschluss-Aufruf, Fusszeile.
- Bausteine in `mobile/src/components/PublicPage.tsx`: `PageHead`, `PublicPage` (jetzt mit Fusszeile), `Section`, `CardGrid` (ab 720 px Spalten), `FeatureCard`, `NumberedItem`, `FaqItem`, `PublicFooter`. Nur Farben aus `theme.tsx` und Stile aus `ui.tsx`.
- Design-Überarbeitung (WS8): Bild/Screenshot im Kopf ergänzen, OG-Bild neu machen; sonst reicht das Theme.
- Entscheid Rosalie 17.12.2026: App vorerst gratis, **keine Werbung, kein Datenverkauf** (fest zugesagt). Grundfunktionen bleiben *wahrscheinlich* gratis, später Abo für erweiterte Funktionen. Darum nirgends «für immer gratis» versprechen, sondern: «Die Grundfunktionen sollen gratis bleiben», «nichts wird ohne deine Zustimmung kostenpflichtig». «Gratis starten» bleibt.
- **Bewerben erst mit Rechtsseiten**: Die Landing wird erst geteilt/beworben, wenn Datenschutz und Impressum mit echten Angaben online sind.
- Nur Funktionen nennen, die live sind. Saison-Checklisten/Serviceheft (WS6) erst nach deren Merge ergänzen.

## 2.2 SEO & Teilen
- `mobile/public/index.html`: Beschreibung, Open Graph und Twitter-Card. Bild `mobile/public/og/og-image.png` (1200×630, Platzhalter).
- `mobile/public/robots.txt` (sperrt `/admin`, `/home`) und `mobile/public/sitemap.xml` (vorerst nur `/`; Rechtsseiten und Kontakt kommen dazu, sobald sie echten Inhalt haben).
- `PageHead`: Seitentitel über `expo-router/head` (z. B. «Impressum · MotoAllAbout»). Beschreibung und Canonical-Link ändern die vorhandenen Tags in `index.html` (keine Duplikate); der Canonical-Pfad kommt aus `usePathname()`, jede Unterseite zeigt auf sich selbst.
- Adresse steht an zwei Stellen fest: `SITE_URL` in `landing.ts` und in `index.html`/`robots.txt`/`sitemap.xml`. Bei eigener Domain (WS7.1) alle anpassen.
- **Statisches Rendern geprüft, bewusst nicht umgestellt**: `web.output: "static"` würde den Build und die Rewrites in `vercel.json` (WS7) ändern, und `StartGate` liest die Anmeldung erst im Browser. Google führt JavaScript aus; Teilen-Vorschauen (WhatsApp usw.) lesen nur `index.html`, und dort stehen die Landing-Angaben. Wieder prüfen, wenn die Seite in der Suche schlecht erscheint.

## 2.3 Rechtsseiten (Entwurf, rechtlich prüfen lassen)
- Texte als Daten in `mobile/src/content/legal/`: `datenschutz.ts`, `impressum.ts`, `nutzungsbedingungen.ts`, Aufbau in `types.ts`. Darstellung über `LegalPage` in `PublicPage.tsx`; die Seiten in `app/(public)/` sind nur noch Einzeiler.
- **Anbieter-Angaben an einer Stelle**: `content/legal/anbieter.ts` (Name, Adresse, E-Mail, Gerichtsstand). Solange `complete: false`, zeigen alle Rechtsseiten oben «Entwurf». Wenn Rosalie die Angaben liefert (Fragebogen «anbieter», «kontakt»): dort eintragen, `complete: true`, `LEGAL_UPDATED` anpassen, Rechtsseiten in `sitemap.xml` aufnehmen und **im selben PR `TERMS_VERSION` in `mobile/src/lib/auth.tsx` erhöhen** (WS3, heute `2026-12-vorlaeufig`), damit alle neu zustimmen.
- Datenschutz nennt das Admin-Protokoll bei Sperren/Löschen (WS4, E-Mail nach 12 Monaten entfernt) und dass Handy-Erinnerungen lokal geplant werden.
- Datenschutz nennt die gespeicherte Zustimmung (`profiles.terms_accepted_at`/`terms_version`, WS3).
- Datenschutz nach revDSG (Art. 19 ff.) und DSGVO: Verantwortliche, Datenarten, Zwecke und Rechtsgrundlagen, eigene Statistik `app_events` (Hinweis aus WS1: Datenarten, Zweck, Konto-ID wird beim Löschen entfernt), lokaler Speicher statt Cookies, Auftragsbearbeiter Supabase (EU, Irland, `eu-west-1`) und Vercel, Übermittlung USA (DPF bzw. Standardvertragsklauseln), Aufbewahrung, Rechte, EDÖB, Sicherheit.
- Web-Push (WS5) ist seit 14.12. drin: Push-Dienste Google/Apple/Mozilla/Microsoft, Abo pro Browser, geplante Erinnerungen 60 Tage, Versand-Protokoll 180 Tage. Landing-FAQ «Bekomme ich Erinnerungen?» angepasst.
- **Muss nachgeführt werden**, sobald es live ist: E-Mail-Dienst/SMTP und E-Mail-Wochenzusammenfassung (WS3/WS5/WS7, heute ausgeblendet; dann E-Mail-Dienst z. B. Resend nennen: erhält Adresse und Inhalt der Zusammenfassung), Fehler-Monitoring und Besucherstatistik (WS7), Fotos/Belege (WS6), Zahlungen/Stripe (WS9, plus eigene Abo-Bedingungen).
- Versprechen (seit 17.12.): «keine Werbung» und «kein Datenverkauf» stehen in Datenschutz, Nutzungsbedingungen (Werbung) und FAQ. Wer später Werbung oder Datenweitergabe einführen will, muss diese Texte und die Nutzer vorher informieren.
- Offline: Persönliche Daten werden nicht offline im Browser gespeichert (Entscheid Rosalie 17.12., passt zu Ziffer 5).
- Aufbewahrung Kontakt-Nachrichten «höchstens zwei Jahre»: braucht eine Löschroutine (mit 2.4 bzw. WS4 umsetzen).
- Nutzungsbedingungen: Richtwerte statt Werkstatt, Konto, Verbote, Inhalte, Verfügbarkeit, Haftung soweit gesetzlich zulässig, Änderungen, Schweizer Recht.

## 2.4 Kontaktformular (Migration 020)
- Seite `/kontakt` (`app/(public)/kontakt.tsx`): Name (freiwillig), E-Mail (eingeloggt vorausgefüllt), Nachricht. Logik und Prüfung in `mobile/src/lib/contact.ts` mit Tests `contact.test.ts`.
- Tabelle `contact_messages` (`supabase/migrations/20261213235020_020_contact_messages.sql`):
  - Schreiben: alle (anon und eingeloggt), aber nur die Spalten `name`, `email`, `message`. `user_id` (eingeloggt automatisch), `status`, `created_at` setzt der Trigger.
  - Lesen, Status ändern (`status`, `handled_at`), Löschen: nur Admins (`is_admin()`). Für das Postfach in WS4.6.
  - Spam-Schutz in der Datenbank: höchstens 3 Nachrichten pro E-Mail und Stunde, 30 insgesamt in 10 Minuten (Fehler `too many messages`, Hint `rate_limit_email`/`rate_limit_global`). In der App zusätzlich ein Honigtopf-Feld (ausgefüllt: «Danke» anzeigen, nichts senden) und eine Mindestzeit von 3 s (zu schnell: Hinweis, beim zweiten Klick wird gesendet, damit keine echte Nachricht verloren geht).
  - Nachteil des Gesamt-Limits: Ein Angriff kann das Formular für 10 Minuten sperren. Reicht für den Start; bei Bedarf Turnstile (WS3.5) oder Edge Function.
  - Aufbewahrung: Der Trigger löscht bei jeder neuen Nachricht ältere als 2 Jahre. Kommt `pg_cron` (WS4, PR #11), zusätzlich einen täglichen Job anlegen, damit auch ohne neue Nachrichten gelöscht wird.
- Getestet lokal mit Postgres 16 und nachgebauten Supabase-Rollen: Rechte, Regeln, Limits, Aufräumen.
- **Nachrichten lesen, bis das Postfach in WS4 (4.6) da ist** (Anleitung für Rosalie):
  1. https://supabase.com/dashboard öffnen, Projekt «MotoAllAbout» wählen.
  2. Links «Table Editor», Tabelle `contact_messages`. Neueste oben: nach `created_at` absteigend sortieren.
  3. Antworten per E-Mail an die Adresse in `email`. Danach `status` auf `erledigt` setzen (und `handled_at` auf jetzt).
  4. Neue Nachrichten finden: Filter `status = neu`.
- Postfach im Admin-Dashboard und Kachel «Neue Nachrichten» auf `/admin`: WS4 (4.6) ist informiert; die Tabelle ist dafür vorbereitet (Admin darf lesen, Status setzen, löschen).
- Benachrichtigung per E-Mail bei neuer Nachricht gibt es noch nicht: braucht den E-Mail-Dienst (WS3/WS7).
- Sobald die echte E-Mail in `anbieter.ts` steht (`complete: true`), zeigt die Seite sie oben an.
