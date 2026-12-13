// Daten-Export für Nutzerinnen und Nutzer (Datenschutz-Auskunft, WS3 Aufgabe 3.7).
// Nur reine Funktionen: Laden passiert in app/konto/daten.tsx.

export type ExportTables = Record<string, Record<string, unknown>[]>;

export type AccountExport = {
  format: 'motoallabout-export';
  version: 1;
  exported_at: string;
  account: { id: string; email: string | null; created_at: string | null; last_sign_in_at: string | null };
  tables: ExportTables;
};

export function buildExport(
  account: AccountExport['account'],
  tables: ExportTables,
  now: Date = new Date(),
): AccountExport {
  return { format: 'motoallabout-export', version: 1, exported_at: now.toISOString(), account, tables };
}

/** Ein Wert als CSV-Feld (Trennzeichen Semikolon, wie Excel in der Schweiz es erwartet). */
function csvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Formeln in Tabellenprogrammen verhindern (CSV-Injection)
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Zeilen als CSV mit Kopfzeile. Spalten = alle Schlüssel, die in den Zeilen vorkommen. */
export function toCsv(rows: Record<string, unknown>[]): string {
  const columns: string[] = [];
  for (const row of rows) for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
  const lines = [columns.map(csvField).join(';'), ...rows.map((row) => columns.map((c) => csvField(row[c])).join(';'))];
  // BOM, damit Excel Umlaute richtig anzeigt
  return `﻿${lines.join('\r\n')}\r\n`;
}

/** Dateiname wie «motoallabout-daten-2026-12-13.json». */
export function exportFileName(ext: 'json' | 'csv', now: Date = new Date(), part?: string): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `motoallabout-${part ?? 'daten'}-${d}.${ext}`;
}
