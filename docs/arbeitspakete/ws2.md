# WS2 Landingpage & Rechtliches

Stand: 13.12.2026

## 2.1 Landingpage (`/`, nur Browser ohne Login)
- Datei: `mobile/src/app/(public)/index.tsx`, Texte in `mobile/src/content/public/landing.ts`.
- Abschnitte: Kopf (Nutzen, «Gratis starten», «Anmelden», Bild-Platzhalter), Funktionen (6 Karten), So funktioniert's (3 Schritte), Installationsanleitung PWA (iPhone/Android), Häufige Fragen (aufklappbar), Abschluss-Aufruf, Fusszeile.
- Bausteine in `mobile/src/components/PublicPage.tsx`: `PageHead`, `PublicPage` (jetzt mit Fusszeile), `Section`, `CardGrid` (ab 720 px Spalten), `FeatureCard`, `NumberedItem`, `FaqItem`, `ImagePlaceholder`, `PublicFooter`. Nur Farben aus `theme.tsx` und Stile aus `ui.tsx`.
- Design-Überarbeitung (WS8): `ImagePlaceholder` durch echte Bilder ersetzen, OG-Bild neu machen; sonst reicht das Theme.
- Entscheid «Gratis starten»: bleibt. Die FAQ sagt: Grundfunktionen bleiben gratis, später evtl. bezahlte Zusatzfunktionen (passt zu WS9 Abo).
- Nur Funktionen nennen, die live sind. Saison-Checklisten/Serviceheft (WS6) erst nach deren Merge ergänzen.

## 2.2 SEO & Teilen
- `mobile/public/index.html`: Beschreibung, Open Graph und Twitter-Card. Bild `mobile/public/og/og-image.png` (1200×630, Platzhalter).
- `mobile/public/robots.txt` (sperrt `/admin`, `/home`) und `mobile/public/sitemap.xml` (5 öffentliche Seiten).
- Seitentitel pro Seite über `PageHead` (`expo-router/head`), z. B. «Impressum · MotoAllAbout».
- Adresse steht an zwei Stellen fest: `SITE_URL` in `landing.ts` und in `index.html`/`robots.txt`/`sitemap.xml`. Bei eigener Domain (WS7.1) alle anpassen.
- **Statisches Rendern geprüft, bewusst nicht umgestellt**: `web.output: "static"` würde den Build und die Rewrites in `vercel.json` (WS7) ändern, und `StartGate` liest die Anmeldung erst im Browser. Google führt JavaScript aus; Teilen-Vorschauen (WhatsApp usw.) lesen nur `index.html`, und dort stehen die Landing-Angaben. Wieder prüfen, wenn die Seite in der Suche schlecht erscheint.
