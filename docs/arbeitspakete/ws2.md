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
