import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildServiceheftHtml, escapeHtml, serviceheftFileName, sortedEvents } from './export/serviceheft';
import type { MaintenanceEvent } from './types';

function ev(p: Partial<MaintenanceEvent>): MaintenanceEvent {
  return {
    id: p.id ?? 'e',
    motorcycle_id: 'm',
    performed_on: '2026-05-01',
    odometer_km: null,
    performed_by: 'self',
    workshop_id: null,
    total_cost: null,
    currency: 'CHF',
    notes: null,
    maintenance_event_items: [],
    ...p,
  };
}

const base = {
  title: 'Yamaha MT-07',
  modelYear: 2021,
  currentKm: 12500,
  taskNames: { oil_change: 'Ölwechsel', chain_lube: 'Kette schmieren' },
  createdOn: new Date(2026, 11, 13),
};

test('HTML wird escaped', () => {
  assert.equal(escapeHtml('<b>"A&B"</b>'), '&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
  const html = buildServiceheftHtml({
    ...base,
    events: [ev({ notes: '<script>alert(1)</script>' })],
    showCosts: false,
    showNotes: true,
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('Ältester Eintrag zuerst', () => {
  const list = sortedEvents([ev({ id: 'b', performed_on: '2026-08-01' }), ev({ id: 'a', performed_on: '2025-04-01' })]);
  assert.deepEqual(
    list.map((e) => e.id),
    ['a', 'b'],
  );
});

test('Kosten und Notizen nur, wenn gewünscht', () => {
  const events = [
    ev({ total_cost: 1234.5, notes: 'Motul 10W-40', odometer_km: 10000, maintenance_event_items: [{ task_type_code: 'oil_change', notes: null }] }),
  ];
  const without = buildServiceheftHtml({ ...base, events, showCosts: false, showNotes: false });
  assert.ok(!without.includes('CHF'));
  assert.ok(!without.includes('Motul'));
  assert.ok(without.includes('Ölwechsel'));
  assert.ok(without.includes('10&#39;000'));
  const withAll = buildServiceheftHtml({ ...base, events, showCosts: true, showNotes: true });
  assert.ok(withAll.includes('CHF 1&#39;234.50'));
  assert.ok(withAll.includes('Motul 10W-40'));
});

test('Leeres Serviceheft', () => {
  const html = buildServiceheftHtml({ ...base, events: [], showCosts: true, showNotes: true });
  assert.ok(html.includes('Noch keine Wartungen eingetragen.'));
});

test('Dateiname ohne Sonderzeichen', () => {
  assert.equal(serviceheftFileName('Moto Guzzi V85 TT «Güsel»', new Date(2026, 11, 13)), 'Serviceheft-Moto-Guzzi-V85-TT-Gusel-2026-12-13.pdf');
});
