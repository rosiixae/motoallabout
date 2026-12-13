// Reine Hilfsfunktionen der Edge Function «reminders» (ohne Netz, ohne Datenbank).
// Tests: deno test supabase/functions/reminders/

export type Kind = 'maintenance' | 'seasonal' | 'event' | 'km_weekly';

export type QueueRow = {
  id: string;
  user_id: string;
  motorcycle_id: string | null;
  reminder_key: string;
  kind: Kind;
  title: string;
  body: string;
  url: string | null;
  send_at: string;
  repeat_every: string | null;
  attempts: number;
};

export type Prefs = {
  user_id: string;
  maintenance_reminders: boolean;
  seasonal_reminders: boolean;
  km_weekly_reminder: boolean;
  email_digest: boolean;
  timezone: string;
};

/** Zu spät verschickte Erinnerungen (Server war z. B. aus) nicht mehr senden. */
export const MAX_DELAY_MS = 2 * 24 * 3600 * 1000;

/** Warum eine Erinnerung nicht verschickt wird, oder null, wenn sie raus soll. */
export function skipReason(
  row: QueueRow,
  prefs: Prefs | undefined,
  bikeActive: boolean,
  now: Date,
): string | null {
  if (row.kind === 'maintenance' && prefs && !prefs.maintenance_reminders) return 'Wartung ausgeschaltet';
  if (row.kind === 'seasonal' && prefs && !prefs.seasonal_reminders) return 'Saison ausgeschaltet';
  if (row.kind === 'km_weekly' && !prefs?.km_weekly_reminder) return 'Kilometer ausgeschaltet';
  if (!bikeActive) return 'Motorrad gelöscht oder verkauft';
  if (!row.repeat_every && now.getTime() - new Date(row.send_at).getTime() > MAX_DELAY_MS) return 'zu spät';
  return null;
}

/** Nächster Termin einer wiederholten Erinnerung (nur «7 days» erlaubt), strikt nach now. */
export function nextOccurrence(sendAt: string, repeatEvery: string, now: Date): string {
  const step = parseDays(repeatEvery) * 24 * 3600 * 1000;
  if (step <= 0) throw new Error('invalid repeat');
  let t = new Date(sendAt).getTime();
  while (t <= now.getTime()) t += step;
  return new Date(t).toISOString();
}

function parseDays(value: string): number {
  const m = value.match(/^(\d+) days?$/) ?? value.match(/^P(\d+)D$/);
  if (m) return Number(m[1]);
  return 0;
}

/** Ortszeit (Wochentag 0 = Sonntag, Stunde) in einer Zeitzone. Ungültige Zone → Europe/Zurich. */
export function localWeekdayHour(now: Date, timeZone: string): { weekday: number; hour: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now);
  }
  const wd = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  return { weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd), hour };
}

/** Wochen-Zusammenfassung: Montag ab 7 Uhr Ortszeit, höchstens einmal in 6 Tagen. */
export function digestDue(now: Date, timeZone: string, lastSentAt: Date | null): boolean {
  const { weekday, hour } = localWeekdayHour(now, timeZone);
  if (weekday !== 1 || hour < 7) return false;
  return !lastSentAt || now.getTime() - lastSentAt.getTime() > 6 * 24 * 3600 * 1000;
}

// ---------------------------------------------------------------------
// E-Mail-Zusammenfassung
// ---------------------------------------------------------------------
export type Digest = {
  bikes: { bike: string; items: { name: string; due_on: string | null; km_remaining: number | null; overdue: boolean }[] }[];
  events: { title: string; starts_at: string; all_day: boolean }[];
};

export function digestIsEmpty(d: Digest): boolean {
  return d.bikes.every((b) => b.items.length === 0) && d.events.length === 0;
}

const MAX_ITEMS_PER_BIKE = 10;

function formatDateCh(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('de-CH', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
}

function formatDateTimeCh(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('de-CH', {
    timeZone, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

function formatKm(n: number): string {
  return new Intl.NumberFormat('de-CH').format(n);
}

function itemText(i: Digest['bikes'][number]['items'][number], timeZone: string): string {
  const parts: string[] = [];
  if (i.km_remaining != null) {
    parts.push(i.km_remaining < 0 ? `${formatKm(-i.km_remaining)} km überfällig` : `noch ${formatKm(i.km_remaining)} km`);
  }
  if (i.due_on) {
    parts.push(`${i.overdue && (i.km_remaining == null || i.km_remaining >= 0) ? 'fällig seit' : 'bis'} ${formatDateCh(i.due_on + 'T12:00:00Z', timeZone)}`);
  }
  return `${i.name}${parts.length ? ': ' + parts.join(', ') : ''}`;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Baut Betreff, Text- und HTML-Version der Wochen-Zusammenfassung. Design-neutral (nur Grundformatierung). */
export function buildDigestEmail(d: Digest, appUrl: string, timeZone: string): { subject: string; text: string; html: string } {
  const lines: string[] = ['Hallo', '', 'Das steht in den nächsten zwei Wochen an:', ''];
  const html: string[] = ['<p>Hallo</p>', '<p>Das steht in den nächsten zwei Wochen an:</p>'];
  let overdue = 0;
  for (const b of d.bikes) {
    if (!b.items.length) continue;
    const items = b.items.slice(0, MAX_ITEMS_PER_BIKE);
    overdue += b.items.filter((i) => i.overdue).length;
    lines.push(b.bike);
    html.push(`<h3>${escapeHtml(b.bike)}</h3><ul>`);
    for (const i of items) {
      lines.push(`- ${itemText(i, timeZone)}`);
      html.push(`<li>${escapeHtml(itemText(i, timeZone))}</li>`);
    }
    if (b.items.length > items.length) {
      lines.push(`- und ${b.items.length - items.length} weitere`);
      html.push(`<li>und ${b.items.length - items.length} weitere</li>`);
    }
    lines.push('');
    html.push('</ul>');
  }
  if (d.events.length) {
    lines.push('Termine');
    html.push('<h3>Termine</h3><ul>');
    for (const e of d.events) {
      const when = e.all_day ? formatDateCh(e.starts_at, timeZone) : formatDateTimeCh(e.starts_at, timeZone);
      lines.push(`- ${when}: ${e.title}`);
      html.push(`<li>${escapeHtml(when)}: ${escapeHtml(e.title)}</li>`);
    }
    lines.push('');
    html.push('</ul>');
  }
  const settings = `${appUrl}/profil/erinnerungen`;
  lines.push('MFK und Saison-Aufgaben (Einwintern, Frühlingscheck) siehst du in der App.', `Details in der App: ${appUrl}/home`, '', `Diese E-Mail kommt, weil du die Wochen-Zusammenfassung eingeschaltet hast. Ausschalten: ${settings}`);
  html.push(
    '<p>MFK und Saison-Aufgaben (Einwintern, Frühlingscheck) siehst du in der App.</p>',
    `<p><a href="${escapeHtml(appUrl)}/home">Details in der App</a></p>`,
    `<p><small>Diese E-Mail kommt, weil du die Wochen-Zusammenfassung eingeschaltet hast. <a href="${escapeHtml(settings)}">Ausschalten</a></small></p>`,
  );
  const subject = overdue > 0
    ? `MotoAllAbout: ${overdue} ${overdue === 1 ? 'Aufgabe ist' : 'Aufgaben sind'} fällig`
    : 'MotoAllAbout: deine Woche';
  return { subject, text: lines.join('\n'), html: html.join('\n') };
}

/** Vergleich in konstanter Zeit (für das Cron-Passwort). */
export function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

/**
 * Nur an bekannte Push-Dienste senden (gleiche Regel wie Migration 062).
 * Schützt davor, dass der Server Anfragen an beliebige Adressen schickt.
 */
export function isAllowedPushEndpoint(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase();
  return (
    host === 'fcm.googleapis.com' ||
    host === 'push.apple.com' || host.endsWith('.push.apple.com') ||
    host === 'push.services.mozilla.com' || host.endsWith('.push.services.mozilla.com') ||
    host === 'notify.windows.com' || host.endsWith('.notify.windows.com')
  );
}
