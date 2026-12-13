# WS6 Neue Funktionen

Workstream aus dem Launch-Plan. Jede Funktion kommt als eigener Pull Request.
Migrationsnummern für WS6: 070–089.

## 6.5 Saison-Checklisten Einwintern/Auswintern

**Stand:** PR offen (Branch `ws6-saison-checklisten`)

Was es macht:
- Neuer Bildschirm `Wartung › Saison-Checkliste` (`mobile/src/app/wartung/saison.tsx`). Erreichbar über die Wartung «Winter-Vorbereitung» bzw. «Frühlings-Check» › «Checkliste öffnen».
- Zwei Listen: Einwintern (11 Punkte) und Auswintern (14 Punkte). Die App schlägt je nach Monat die passende vor (Februar bis Juni Auswintern, sonst Einwintern), man kann umschalten.
- Kettenpunkte erscheinen nur bei Kettenantrieb. Freiwillige Punkte (z. B. Kontrollschild hinterlegen) zählen nicht zum Fortschritt.
- Abgehakte Punkte werden pro Motorrad und Saison gespeichert (Einwintern 2026, Auswintern 2027 …). Nächstes Jahr beginnt die Liste leer.
- Sind alle Pflichtpunkte erledigt, bietet die App an, die Wartung «Winter-Vorbereitung» bzw. «Frühlings-Check» einzutragen. Damit verschwindet die Erinnerung wie bisher.

Technik:
- Inhalte: `mobile/src/content/saison.ts` (Schlüssel `key` nie ändern, sie sind in der Datenbank gespeichert).
- Logik und Tests: `mobile/src/lib/saison.ts`, `mobile/src/lib/saison.test.ts`.
- Datenbank: Migration `070_saison_checkliste.sql`, Tabelle `seasonal_checklist_checks` mit Row Level Security (nur eigene Motorräder über `private.owns_motorcycle`). Zugriffe in `mobile/src/lib/saisonData.ts`.
- Quellen der Inhalte: allgemeine Pflegehinweise wie im Tipp «Wintervorbereitung» (Migration 006); Mindestprofil 1,6 mm nach Schweizer Verkehrsregeln (VTS).

Später möglich: Erinnerung per Push (WS5), Saison-Checkliste auf dem Home-Bildschirm verlinken (WS1-Datei).
