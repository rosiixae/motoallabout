# WS6 Neue Funktionen

Workstream aus dem Launch-Plan. Jede Funktion kommt als eigener Pull Request.
Migrationsnummern für WS6: 070–089.

## 6.5 Saison-Checklisten Einwintern/Auswintern

**Stand:** gemergt (PR #4)

Was es macht:
- Neuer Bildschirm `Wartung › Saison-Checkliste` (`mobile/src/app/wartung/saison.tsx`). Erreichbar über die Wartung «Winter-Vorbereitung» bzw. «Frühlings-Check» › «Checkliste öffnen».
- Zwei Listen: Einwintern (10 Punkte) und Auswintern (12 Punkte). Die App schlägt je nach Monat die passende vor (Februar bis Juni Auswintern, sonst Einwintern), man kann umschalten.
- Kettenpunkte sind bei Kettenantrieb Pflicht, bei Kardan/Zahnriemen/Variomatik ausgeblendet und bei unbekanntem Antrieb freiwillig mit Hinweis «Nur bei Kettenantrieb». Freiwillige Punkte (z. B. Kontrollschild hinterlegen) zählen nicht zum Fortschritt.
- Ist die Saison-Wartung für diese Saison schon eingetragen, zeigt die Liste «bereits eingetragen am …».
- Abgehakte Punkte werden pro Motorrad und Saison gespeichert (Einwintern 2026, Auswintern 2027 …). Nächstes Jahr beginnt die Liste leer.
- Sind alle Pflichtpunkte erledigt, bietet die App an, die Wartung «Winter-Vorbereitung» bzw. «Frühlings-Check» einzutragen. Damit verschwindet die Erinnerung wie bisher.

Technik:
- Inhalte: `mobile/src/content/saison.ts` (Schlüssel `key` nie ändern, sie sind in der Datenbank gespeichert).
- Logik und Tests: `mobile/src/lib/saison.ts`, `mobile/src/lib/saison.test.ts`.
- Datenbank: Migration `20261213233070_070_saison_checkliste.sql`, Tabelle `seasonal_checklist_checks` mit Row Level Security (nur eigene Motorräder über `private.owns_motorcycle`). Zugriffe in `mobile/src/lib/saisonData.ts`.

Quellen der Inhalte (Stand 13.12.2026):

| Punkt | Quelle |
|---|---|
| Einwintern: waschen, Lack/Chrom pflegen, Konservierungsmittel, Kette reinigen und schmieren, Ölwechsel vor dem Winter, Reifendruck ca. 0,5 bar höher, Reifen über Ständer entlasten, Batterie ausbauen und nachladen, keine luftdichte Plane, Stahltank randvoll | [ADAC: Motorrad richtig einwintern](https://www.adac.de/rund-ums-fahrzeug/zweirad/motorrad-roller/pflege-und-wartung/motorrad-einwintern/) |
| Kunststoff-/Alutank muss nicht voll sein | [ACE: Motorrad einwintern](https://www.ace.de/ratgeber/rund-ums-zweirad/motorrad/motorrad-einwintern/), ADAC (s. oben) |
| Ohne Ständer verschieben, Kontrollschild hinterlegen | Tipp «Wintervorbereitung» (Migration 006) |
| Auswintern: Batterie (Plus zuerst), Reifendruck kalt, Flanken auf Risse, Profil, Bremsen beim Schieben testen, Bremsflüssigkeit ca. alle 2 Jahre, Ölstand, Flecken/Bremsleitungen, Licht/Hupe/Seitenständer-/Notausschalter, Kette, Bremsen und Kupplung, erste Wochen aufmerksam | [MOTORRAD: Ratgeber zum Saisonstart](https://www.motorradonline.de/ratgeber/ratgeber-zum-saisonstart-kuessen-sie-endlich-ihr-schaetzchen-wach/) |
| Mindestprofil 1,6 mm | VTS Art. 58 (Schweiz), auch im MOTORRAD-Ratgeber |
| Helm nach Sturz mit Bodenberührung ersetzen | [ACE: Motorradhelme](https://www.ace.de/ratgeber/rund-ums-zweirad/motorrad/motorradhelme/) |
| MFK-Datum | Regel der App (Migration 004, Quellen G11–G13) |

Weggelassen, weil nicht belegt: Auspuff/Ansaugung abdecken, Benzin-Stabilisator, Schrauben nachziehen, Kühlflüssigkeit.

Offener Punkt (Folgeaufgabe, nicht WS6): Der Tipp «Wintervorbereitung» (Migration 006) rät, den Motor im Winter alle paar Wochen laufen zu lassen. ADAC rät davon ab (nur durchdrehen, nicht laufen lassen). Der Tipp sollte korrigiert werden.

Später möglich: Erinnerung per Push (WS5), Saison-Checkliste auf dem Home-Bildschirm verlinken (WS1-Datei).

## 6.1 Digitales Serviceheft als PDF

**Stand:** PR offen (Branch `ws6-serviceheft-pdf`)

Was es macht:
- Neuer Bildschirm `Serviceheft` (`mobile/src/app/fahrzeug/serviceheft.tsx`), erreichbar über Home › Verlauf › «Serviceheft als PDF». Spalten: Datum, km, Arbeiten, Gemacht von, Kosten (wählbar), Notizen (wählbar).
- PDF mit Angaben zum Motorrad (Jahrgang, 1. Inverkehrsetzung, Kaufdatum, km-Stand, nächste MFK) und allen Wartungen, ältester Eintrag zuerst.
- Wählbar: Kosten (Standard aus, für den Verkauf) und Notizen (Standard an). Kein Name und keine E-Mail im PDF.
- Handy-App: PDF wird erzeugt und über «Teilen» weitergegeben. Browser/PWA: Druckdialog, dort «Als PDF sichern».
- Hinweis im PDF: Angaben selbst erfasst, nicht amtlich bestätigt.

Technik:
- HTML-Vorlage und Tests: `mobile/src/lib/export/serviceheft.ts`, `mobile/src/lib/serviceheft.test.ts` (Escaping, Sortierung, Kosten/Notizen, Dateiname).
- Ausgabe: `mobile/src/lib/export/pdf.ts` (`expo-print` + `expo-sharing`, im Browser verstecktes iframe mit `print()`).
- Neue Pakete: `expo-print ~58.0.9`, `expo-sharing ~58.0.24` (Versionen laut Expo SDK 58). Keine Migration.

Später möglich: teilbarer Link (öffentliche, widerrufbare Ansicht), Belege/Fotos anhängen (6.2), Werkstattname pro Eintrag.
