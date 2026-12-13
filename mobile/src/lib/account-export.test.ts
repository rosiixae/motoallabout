import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildExport, exportFileName, toCsv } from './account-export';

test('toCsv: Kopfzeile aus allen Schlüsseln, Semikolon, BOM', () => {
  const csv = toCsv([{ a: 1, b: 'x' }, { a: 2, c: null }]);
  assert.equal(csv, '﻿a;b;c\r\n1;x;\r\n2;;\r\n');
});

test('toCsv: Anführungszeichen, Semikolon und Zeilenumbruch werden eingepackt', () => {
  const csv = toCsv([{ notiz: 'Öl "Motul"; neu\nFilter' }]);
  assert.equal(csv, '﻿notiz\r\n"Öl ""Motul""; neu\nFilter"\r\n');
});

test('toCsv: Formeln werden entschärft, negative Zahlen nicht', () => {
  const csv = toCsv([{ a: '=HYPERLINK("x")', b: '-5', c: '@cmd' }]);
  assert.equal(csv, '﻿a;b;c\r\n"\'=HYPERLINK(""x"")";-5;\'@cmd\r\n');
});

test('toCsv: leere Liste gibt nur eine leere Kopfzeile', () => {
  assert.equal(toCsv([]), '﻿\r\n');
});

test('exportFileName und buildExport', () => {
  const now = new Date(2026, 11, 3, 10, 0);
  assert.equal(exportFileName('json', now), 'motoallabout-daten-2026-12-03.json');
  assert.equal(exportFileName('csv', now, 'wartungen'), 'motoallabout-wartungen-2026-12-03.csv');
  const ex = buildExport({ id: 'u', email: 'a@b.ch', created_at: null, last_sign_in_at: null }, { profiles: [] }, now);
  assert.equal(ex.format, 'motoallabout-export');
  assert.equal(ex.exported_at, now.toISOString());
  assert.deepEqual(ex.tables, { profiles: [] });
});
