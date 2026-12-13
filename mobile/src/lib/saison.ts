// Logik der Saison-Checklisten (ohne Supabase, damit sie testbar ist).

import { seasonChecklists, type ChecklistItem, type Season } from '../content/saison';

/** Welche Checkliste passt zum Datum? Juli bis Januar: Einwintern, Februar bis Juni: Auswintern. */
export function suggestedSeason(today: Date): Season {
  const m = today.getMonth() + 1;
  return m >= 2 && m <= 6 ? 'spring' : 'winter';
}

/**
 * Zu welchem Jahr gehört die Saison?
 * Einwintern zählt zum Herbst: im Januar bis Juni noch zum Vorjahr.
 * Auswintern zählt zum Frühling: ab Juli schon zum nächsten Jahr.
 */
export function seasonYear(season: Season, today: Date): number {
  const y = today.getFullYear();
  const m = today.getMonth() + 1;
  if (season === 'winter') return m <= 6 ? y - 1 : y;
  return m >= 7 ? y + 1 : y;
}

/** Punkte, die für dieses Motorrad gelten (z. B. Kette nur bei Kettenantrieb). */
export function itemsFor(season: Season, drive: string | null): ChecklistItem[] {
  return seasonChecklists[season].items.filter((i) => !i.drives || (drive != null && i.drives.includes(drive)));
}

/** Fortschritt: wie viele Pflichtpunkte sind abgehakt? Optionale Punkte zählen nicht mit. */
export function checklistProgress(items: ChecklistItem[], checked: Set<string>) {
  const required = items.filter((i) => !i.optional);
  const done = required.filter((i) => checked.has(i.key)).length;
  return { done, total: required.length, complete: required.length > 0 && done === required.length };
}

export function seasonLabel(season: Season, year: number): string {
  return `${seasonChecklists[season].title} ${year}`;
}
