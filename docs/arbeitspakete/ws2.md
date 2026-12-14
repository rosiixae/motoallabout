# WS2 Landingpage & Rechtliches

Stand: 13.12.2026

## 2.1 Landingpage (`/`, nur Browser ohne Login)
- Datei: `mobile/src/app/(public)/index.tsx`, Texte in `mobile/src/content/public/landing.ts`.
- Abschnitte: Kopf (Nutzen, «Gratis starten», «Anmelden»; Bild folgt mit dem Designkit, bis dahin kein sichtbarer Platzhalter), Funktionen (6 Karten), So funktioniert's (3 Schritte), Installationsanleitung PWA (iPhone/Android), Häufige Fragen (aufklappbar), Abschluss-Aufruf, Fusszeile.
- Bausteine in `mobile/src/components/PublicPage.tsx`: `PageHead`, `PublicPage` (jetzt mit Fusszeile), `Section`, `CardGrid` (ab 720 px Spalten), `FeatureCard`, `NumberedItem`, `FaqItem`, `PublicFooter`. Nur Farben aus `theme.tsx` und Stile aus `ui.tsx`.
- Design-Überarbeitung (WS8): Bild/Screenshot im Kopf ergänzen, OG-Bild neu machen; sonst reicht das Theme.
- Entscheid «Gratis starten»: bleibt (Gratis-Stufe bleibt). Die FAQ verspricht nichts Weiteres: «Sollten später Funktionen etwas kosten, informieren wir dich rechtzeitig vorher.» Aussagen wie «Grundfunktionen bleiben gratis», «keine Werbung», «kein Datenverkauf» erst nach Rosalies Bestätigung (Frage liegt bei ihr).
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
- Datenschutz nennt die gespeicherte Zustimmung (`profiles.terms_accepted_at`/`terms_version`, WS3).
- Datenschutz nach revDSG (Art. 19 ff.) und DSGVO: Verantwortliche, Datenarten, Zwecke und Rechtsgrundlagen, eigene Statistik `app_events` (Hinweis aus WS1: Datenarten, Zweck, Konto-ID wird beim Löschen entfernt), lokaler Speicher statt Cookies, Auftragsbearbeiter Supabase (EU, Irland, `eu-west-1`) und Vercel, Übermittlung USA (DPF bzw. Standardvertragsklauseln), Aufbewahrung, Rechte, EDÖB, Sicherheit.
- **Muss nachgeführt werden**, sobald es live ist: E-Mail-Dienst/SMTP (WS3/WS7), Web-Push (WS5), Fehler-Monitoring und Besucherstatistik (WS7), Fotos/Belege (WS6), Zahlungen/Stripe (WS9, plus eigene Abo-Bedingungen).
- Versprechen: Aussagen wie «keine Werbung», «kein Datenverkauf», «Grundfunktionen bleiben gratis» stehen nicht drin, bis Rosalie sie bestätigt.
- Aufbewahrung Kontakt-Nachrichten «höchstens zwei Jahre»: braucht eine Löschroutine (mit 2.4 bzw. WS4 umsetzen).
- Nutzungsbedingungen: Richtwerte statt Werkstatt, Konto, Verbote, Inhalte, Verfügbarkeit, Haftung soweit gesetzlich zulässig, Änderungen, Schweizer Recht.
