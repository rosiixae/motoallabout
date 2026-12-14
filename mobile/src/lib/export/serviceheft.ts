// Digitales Serviceheft: baut eine druckbare HTML-Seite, aus der
// die App ein PDF macht (Handy: expo-print, Browser: Drucken › Als PDF sichern).
// Bewusst ohne Supabase und ohne React, damit es testbar bleibt.

import { formatDate, formatKm, formatNumber } from '../format';
import type { MaintenanceEvent } from '../types';

export type ServiceheftInput = {
  title: string; // z. B. "Yamaha MT-07"
  nickname?: string | null;
  modelYear?: number | null;
  firstRegistrationOn?: string | null;
  purchasedOn?: string | null;
  currentKm?: number | null;
  nextInspectionOn?: string | null;
  events: MaintenanceEvent[];
  /** Code → Name der Wartungsart, z. B. oil_change → Ölwechsel */
  taskNames: Record<string, string>;
  createdOn: Date;
  showCosts: boolean;
  showNotes: boolean;
};

const whoText = { self: 'Selbst', workshop: 'Werkstatt', other: 'Andere Person' } as const;

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

function money(n: number): string {
  const [int, dec] = n.toFixed(2).split('.');
  return `CHF ${formatNumber(Number(int))}.${dec}`;
}

/** Ältester Eintrag zuerst, wie in einem Papier-Serviceheft. */
export function sortedEvents(events: MaintenanceEvent[]): MaintenanceEvent[] {
  return [...events].sort((a, b) => a.performed_on.localeCompare(b.performed_on) || (a.odometer_km ?? 0) - (b.odometer_km ?? 0));
}

export function serviceheftFileName(title: string, createdOn: Date): string {
  const safe = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const d = createdOn;
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `Serviceheft-${safe || 'Motorrad'}-${date}.pdf`;
}

export function buildServiceheftHtml(input: ServiceheftInput): string {
  const e = escapeHtml;
  const events = sortedEvents(input.events);
  const total = events.reduce((sum, ev) => sum + (ev.total_cost ?? 0), 0);

  const facts: [string, string][] = [
    ['Motorrad', input.title],
    ...(input.nickname ? ([['Name', input.nickname]] as [string, string][]) : []),
    ['Jahrgang', input.modelYear ? String(input.modelYear) : '–'],
    ['1. Inverkehrsetzung', input.firstRegistrationOn ? formatDate(input.firstRegistrationOn) : '–'],
    ['Gekauft am', input.purchasedOn ? formatDate(input.purchasedOn) : '–'],
    ['Kilometerstand', input.currentKm ? formatKm(input.currentKm) : '–'],
    ['Nächste MFK', input.nextInspectionOn ? formatDate(input.nextInspectionOn) : '–'],
    ['Einträge', String(events.length)],
  ];

  const head = ['Datum', 'km', 'Arbeiten', 'Gemacht von', ...(input.showCosts ? ['Kosten'] : []), ...(input.showNotes ? ['Notizen'] : [])];

  const rows = events
    .map((ev) => {
      const tasks = (ev.maintenance_event_items ?? []).map((i) => input.taskNames[i.task_type_code] ?? i.task_type_code).join(', ');
      const cells = [
        formatDate(ev.performed_on),
        ev.odometer_km != null ? formatNumber(ev.odometer_km) : '–',
        tasks || '–',
        whoText[ev.performed_by] ?? '–',
        ...(input.showCosts ? [ev.total_cost != null ? money(ev.total_cost) : '–'] : []),
        ...(input.showNotes ? [ev.notes ?? ''] : []),
      ];
      // Datum, km und Kosten nicht umbrechen
      const nowrap = new Set([0, 1, ...(input.showCosts ? [4] : [])]);
      return `<tr>${cells.map((c, i) => `<td${nowrap.has(i) ? ' class="nowrap"' : ''}>${e(c)}</td>`).join('')}</tr>`;
    })
    .join('\n');

  const table = events.length
    ? `<table class="log"><thead><tr>${head.map((h) => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="empty">Noch keine Wartungen eingetragen.</p>';

  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${e(`Serviceheft ${input.title}`)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #16191D; font-size: 11pt; margin: 0; }
  h1 { font-size: 20pt; margin: 0 0 2mm; }
  .sub { color: #5B6168; margin: 0 0 6mm; }
  .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 8mm; margin-bottom: 7mm; padding: 4mm; border: 1px solid #C9CDC8; border-radius: 2mm; }
  .facts div { display: flex; justify-content: space-between; gap: 4mm; border-bottom: 1px dotted #DDE0DC; padding: 1mm 0; }
  .facts span:first-child { color: #5B6168; }
  .facts span:last-child { font-weight: 600; text-align: right; }
  h2 { font-size: 13pt; margin: 0 0 3mm; }
  table.log { width: 100%; border-collapse: collapse; }
  table.log th, table.log td { text-align: left; vertical-align: top; padding: 2mm; border-bottom: 1px solid #DDE0DC; }
  table.log th { font-size: 9.5pt; color: #3A3F45; border-bottom: 1.5px solid #16191D; }
  table.log tr { page-break-inside: avoid; }
  td.nowrap { white-space: nowrap; }
  .total { text-align: right; font-weight: 600; margin-top: 3mm; }
  .empty { color: #5B6168; }
  .note { margin-top: 8mm; font-size: 9pt; color: #5B6168; }
</style>
</head>
<body>
  <h1>Serviceheft</h1>
  <p class="sub">${e(input.title)} · erstellt am ${e(formatDate(input.createdOn))} mit MotoAllAbout</p>
  <div class="facts">${facts.map(([k, v]) => `<div><span>${e(k)}</span><span>${e(v)}</span></div>`).join('')}</div>
  <h2>Wartungen</h2>
  ${table}
  ${input.showCosts && total > 0 ? `<p class="total">Kosten total: ${e(money(total))}</p>` : ''}
  <p class="note">Die Angaben wurden von der Besitzerin oder dem Besitzer selbst in der App erfasst und sind nicht amtlich bestätigt. Belege und Werkstattrechnungen gelten als Nachweis.</p>
</body>
</html>`;
}
