import { assert, assertEquals } from 'jsr:@std/assert@1';

import { buildDigestEmail, digestDue, escapeHtml, isAllowedPushEndpoint, localWeekdayHour, nextOccurrence, safeEqual, skipReason, type QueueRow, type Prefs } from './logic.ts';

const row = (over: Partial<QueueRow> = {}): QueueRow => ({
  id: '1', user_id: 'u', motorcycle_id: 'b', reminder_key: 'wartung:b:oil', kind: 'maintenance',
  title: 'Yamaha MT-07', body: 'Ölwechsel', url: '/home', send_at: '2026-12-14T08:00:00Z', repeat_every: null, attempts: 1, ...over,
});
const prefs = (over: Partial<Prefs> = {}): Prefs => ({
  user_id: 'u', maintenance_reminders: true, seasonal_reminders: true, km_weekly_reminder: false, email_digest: false, timezone: 'Europe/Zurich', ...over,
});
const now = new Date('2026-12-14T08:05:00Z');

Deno.test('skipReason: normal → senden', () => assertEquals(skipReason(row(), prefs(), true, now), null));
Deno.test('skipReason: Wartung aus', () => assert(skipReason(row(), prefs({ maintenance_reminders: false }), true, now)));
Deno.test('skipReason: Saison aus', () => assert(skipReason(row({ kind: 'seasonal' }), prefs({ seasonal_reminders: false }), true, now)));
Deno.test('skipReason: km nur wenn eingeschaltet', () => {
  assert(skipReason(row({ kind: 'km_weekly', repeat_every: '7 days' }), prefs(), true, now));
  assertEquals(skipReason(row({ kind: 'km_weekly', repeat_every: '7 days' }), prefs({ km_weekly_reminder: true }), true, now), null);
});
Deno.test('skipReason: Motorrad verkauft', () => assert(skipReason(row(), prefs(), false, now)));
Deno.test('skipReason: drei Tage zu spät', () => assert(skipReason(row({ send_at: '2026-12-11T08:00:00Z' }), prefs(), true, now)));
Deno.test('skipReason: Termin ohne Einstellungen geht raus', () => assertEquals(skipReason(row({ kind: 'event' }), undefined, true, now), null));

Deno.test('nextOccurrence: eine Woche weiter', () => {
  assertEquals(nextOccurrence('2026-12-13T17:00:00Z', '7 days', now), '2026-12-20T17:00:00.000Z');
});
Deno.test('nextOccurrence: mehrere Wochen verpasst', () => {
  assertEquals(nextOccurrence('2026-11-22T17:00:00Z', '7 days', now), '2026-12-20T17:00:00.000Z');
});

Deno.test('localWeekdayHour: Zürich im Winter (UTC+1)', () => {
  assertEquals(localWeekdayHour(new Date('2026-12-14T06:30:00Z'), 'Europe/Zurich'), { weekday: 1, hour: 7 });
});
Deno.test('localWeekdayHour: ungültige Zone → Zürich', () => {
  assertEquals(localWeekdayHour(new Date('2026-12-14T06:30:00Z'), 'Mars/Base'), { weekday: 1, hour: 7 });
});
Deno.test('digestDue: Montag 7 Uhr ja, 6 Uhr nein, schon geschickt nein', () => {
  assert(digestDue(new Date('2026-12-14T06:30:00Z'), 'Europe/Zurich', null));
  assert(!digestDue(new Date('2026-12-14T05:30:00Z'), 'Europe/Zurich', null));
  assert(!digestDue(new Date('2026-12-15T06:30:00Z'), 'Europe/Zurich', null));
  assert(!digestDue(new Date('2026-12-14T09:00:00Z'), 'Europe/Zurich', new Date('2026-12-14T06:15:00Z')));
  assert(digestDue(new Date('2026-12-14T09:00:00Z'), 'Europe/Zurich', new Date('2026-12-07T06:15:00Z')));
});

Deno.test('buildDigestEmail: Inhalt und Escape', () => {
  const m = buildDigestEmail({
    bikes: [{ bike: 'Yamaha <MT-07>', items: [
      { name: 'Ölwechsel', due_on: '2026-12-01', km_remaining: null, overdue: true },
      { name: 'Kette', due_on: null, km_remaining: 250, overdue: false },
    ] }],
    events: [{ title: 'Werkstatt', starts_at: '2026-12-18T09:30:00Z', all_day: false }],
  }, 'https://app.example', 'Europe/Zurich');
  assertEquals(m.subject, 'MotoAllAbout: 1 Aufgabe ist fällig');
  assert(m.text.includes('Ölwechsel: fällig seit 01.12.2026'));
  assert(m.text.includes('Kette: noch 250 km'));
  assert(m.text.includes('10:30'));
  assert(m.text.includes('MFK und Saison'));
  assert(m.html.includes('Yamaha &lt;MT-07&gt;'));
  assert(!m.html.includes('<MT-07>'));
  assert(!m.text.includes('ß') && !m.html.includes('ß'));
});

Deno.test('escapeHtml', () => assertEquals(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;'));
Deno.test('safeEqual', () => {
  assert(safeEqual('abc', 'abc'));
  assert(!safeEqual('abc', 'abd'));
  assert(!safeEqual('abc', 'abcd'));
});

Deno.test('isAllowedPushEndpoint', () => {
  assert(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'));
  assert(isAllowedPushEndpoint('https://web.push.apple.com/QGx'));
  assert(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x'));
  assert(isAllowedPushEndpoint('https://wns2-par02p.notify.windows.com/w/?token=x'));
  assert(!isAllowedPushEndpoint('http://fcm.googleapis.com/x'));
  assert(!isAllowedPushEndpoint('https://evil.example/fcm.googleapis.com/'));
  assert(!isAllowedPushEndpoint('https://push.apple.com.evil.com/x'));
  assert(!isAllowedPushEndpoint('https://fcm.googleapis.com@evil.com/x'));
  assert(!isAllowedPushEndpoint('https://fcm.googleapis.com:8443/x'));
  assert(!isAllowedPushEndpoint('kein link'));
});
