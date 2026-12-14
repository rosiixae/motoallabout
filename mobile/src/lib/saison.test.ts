import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checklistProgress, itemsFor, seasonStart, seasonYear, suggestedSeason } from './saison';

test('Saison-Vorschlag nach Monat', () => {
  assert.equal(suggestedSeason(new Date(2026, 9, 10)), 'winter'); // Oktober
  assert.equal(suggestedSeason(new Date(2027, 0, 5)), 'winter'); // Januar
  assert.equal(suggestedSeason(new Date(2027, 2, 15)), 'spring'); // März
  assert.equal(suggestedSeason(new Date(2027, 5, 30)), 'spring'); // Juni
  assert.equal(suggestedSeason(new Date(2027, 6, 1)), 'winter'); // Juli
});

test('Saison-Jahr: Einwintern zählt zum Herbst, Auswintern zum Frühling', () => {
  assert.equal(seasonYear('winter', new Date(2026, 9, 10)), 2026);
  assert.equal(seasonYear('winter', new Date(2027, 0, 5)), 2026);
  assert.equal(seasonYear('spring', new Date(2027, 2, 15)), 2027);
  assert.equal(seasonYear('spring', new Date(2026, 11, 13)), 2027);
});

test('Kette nur bei Kettenantrieb', () => {
  assert.ok(itemsFor('winter', 'chain').some((i) => i.key === 'chain'));
  assert.ok(!itemsFor('winter', 'shaft').some((i) => i.key === 'chain'));
});

test('Unbekannter Antrieb: Kettenpunkt freiwillig mit Hinweis', () => {
  for (const s of ['winter', 'spring'] as const) {
    const chain = itemsFor(s, null).find((i) => i.key === 'chain');
    assert.ok(chain);
    assert.equal(chain.optional, true);
    assert.ok(chain.hint?.startsWith('Nur bei Kettenantrieb.'));
  }
  // Pflichtpunkt bei bekanntem Kettenantrieb
  assert.equal(itemsFor('winter', 'chain').find((i) => i.key === 'chain')?.optional, undefined);
});

test('Saisonbeginn für «schon eingetragen»', () => {
  assert.equal(seasonStart('winter', 2026), '2026-08-01');
  assert.equal(seasonStart('spring', 2027), '2027-01-01');
});

test('Fortschritt zählt nur Pflichtpunkte', () => {
  const items = itemsFor('winter', 'shaft');
  const required = items.filter((i) => !i.optional);
  const none = checklistProgress(items, new Set());
  assert.equal(none.done, 0);
  assert.equal(none.total, required.length);
  assert.equal(none.complete, false);
  const all = checklistProgress(items, new Set(required.map((i) => i.key)));
  assert.equal(all.complete, true);
});

test('Schlüssel sind pro Checkliste eindeutig', () => {
  for (const s of ['winter', 'spring'] as const) {
    const keys = itemsFor(s, 'chain').map((i) => i.key);
    assert.equal(new Set(keys).size, keys.length);
  }
});
