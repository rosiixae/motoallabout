# WS6 Neue Funktionen

Workstream aus dem Launch-Plan. Jede Funktion kommt als eigener Pull Request.
Migrationsnummern für WS6: 070–089.

## 6.1 Digitales Serviceheft als PDF

**Stand:** PR offen (Branch `ws6-serviceheft-pdf`)

Was es macht:
- Neuer Bildschirm `Serviceheft` (`mobile/src/app/fahrzeug/serviceheft.tsx`), erreichbar über Home › Verlauf › «Serviceheft als PDF».
- PDF mit Angaben zum Motorrad (Jahrgang, 1. Inverkehrsetzung, Kaufdatum, km-Stand, nächste MFK) und allen Wartungen, ältester Eintrag zuerst.
- Wählbar: Kosten (Standard aus, für den Verkauf) und Notizen (Standard an). Kein Name und keine E-Mail im PDF.
- Handy-App: PDF wird erzeugt und über «Teilen» weitergegeben. Browser/PWA: Druckdialog, dort «Als PDF sichern».
- Hinweis im PDF: Angaben selbst erfasst, nicht amtlich bestätigt.

Technik:
- HTML-Vorlage und Tests: `mobile/src/lib/export/serviceheft.ts`, `mobile/src/lib/serviceheft.test.ts` (Escaping, Sortierung, Kosten/Notizen, Dateiname).
- Ausgabe: `mobile/src/lib/export/pdf.ts` (`expo-print` + `expo-sharing`, im Browser verstecktes iframe mit `print()`).
- Neue Pakete: `expo-print ~58.0.9`, `expo-sharing ~58.0.24` (Versionen laut Expo SDK 58). Keine Migration.

Später möglich: teilbarer Link (öffentliche, widerrufbare Ansicht), Belege/Fotos anhängen (6.2), Werkstattname pro Eintrag.
