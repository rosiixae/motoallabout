// Erinnerungen als Mitteilung auf dem Handy (lokal geplant, ohne Server).
// Im Browser gehen dieselben Erinnerungen an den Server und kommen als
// Web-Push zurück (notificationsWeb.ts, WS5).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { addMonths, parseDate } from './format';
import type { TaskStatus } from './maintenance';
import { type ReminderItem, refreshWebPush, syncWebReminders } from './notificationsWeb';
import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const MAINTENANCE_PREFIX = 'wartung-';
const KM_REMINDER_ID = 'km-woechentlich';

const CHANNEL_ID = 'erinnerungen';
let channelReady: Promise<boolean> | null = null;

/** Android: Kanal «Erinnerungen» einmal anlegen. Klappt das nicht, nutzt Android seinen Standardkanal. */
function ensureChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return Promise.resolve(true);
  if (!channelReady) {
    channelReady = (async () => {
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Erinnerungen',
          description: 'Wartung, Saison, Termine und Kilometerstand',
          importance: Notifications.AndroidImportance.DEFAULT,
          enableVibrate: true,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#C2410C',
          showBadge: false,
        });
        return true;
      } catch {
        try {
          await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: 'Erinnerungen',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
          return true;
        } catch {
          return false;
        }
      }
    })();
  }
  return channelReady;
}

/** Fragt bei Bedarf nach der Erlaubnis für Mitteilungen. Wirft nie einen Fehler. */
export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // Android 13+: Kanal vor der Anfrage anlegen, sonst erscheint die Anfrage nicht
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Nur nachsehen, ob Mitteilungen erlaubt sind (ohne zu fragen). */
export async function hasPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function channelOption(): Promise<{ channelId?: string }> {
  return (await ensureChannel()) && Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};
}

function at(date: Date, hour: number, minute = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
}

async function scheduleAt(identifier: string, title: string, body: string, date: Date, data: Record<string, string> = {}) {
  if (date.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title, body, data },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, ...(await channelOption()) },
  });
}

/** Erinnerung am Vortag eines Kalender-Termins (bei ganztägigen Terminen am Vortag um 18 Uhr). */
export async function scheduleEventReminder(title: string, start: Date, allDay: boolean, eventId?: string): Promise<void> {
  try {
    const dayBefore = new Date(start);
    dayBefore.setDate(dayBefore.getDate() - 1);
    const when = allDay ? at(dayBefore, 18) : new Date(start.getTime() - 24 * 3600 * 1000);
    const time = allDay ? '' : ` um ${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')} Uhr`;
    if (Platform.OS === 'web') {
      if (when.getTime() <= Date.now()) return;
      const key = `termin:${eventId ?? start.getTime()}`;
      await syncWebReminders(key, [
        {
          key,
          kind: 'event',
          title: 'Morgen: ' + title.slice(0, 100),
          body: `Dein Termin ist morgen${time}.`,
          url: eventId ? `/termine/${eventId}` : '/termine',
          send_at: when.toISOString(),
        },
      ]);
      return;
    }
    if (!(await ensurePermission())) return;
    await scheduleAt(`termin-${start.getTime()}`, 'Morgen: ' + title, `Dein Termin ist morgen${time}.`, when);
  } catch {
    // Erinnerung ist ein Extra: Termin bleibt trotzdem gespeichert
  }
}

let webPushRefreshed = false;

/**
 * Plant die Wartungs-Erinnerungen neu (wird beim Öffnen der Startseite aufgerufen).
 * Nur Aufgaben mit Datum lassen sich planen; km-Aufgaben zeigt die Startseite an.
 */
export async function syncMaintenanceReminders(
  statuses: TaskStatus[],
  options: { enabled: boolean; seasonal: boolean; daysBefore: number; bikeName: string; bikeId?: string },
): Promise<void> {
  if (Platform.OS === 'web') {
    if (!webPushRefreshed) {
      webPushRefreshed = true;
      void refreshWebPush();
    }
    if (options.bikeId) await syncWebMaintenance(statuses, { ...options, bikeId: options.bikeId });
    return;
  }
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.identifier.startsWith(MAINTENANCE_PREFIX))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    if (!options.enabled) return;
    const granted = (await Notifications.getPermissionsAsync()).granted;
    if (!granted) return;

    for (const r of plannedMaintenance(statuses, options)) {
      await scheduleAt(`${MAINTENANCE_PREFIX}${r.status.code}`, options.bikeName, r.body, r.when, { code: r.status.code });
    }
  } catch {
    // ohne Erinnerungen läuft die App normal weiter
  }
}

/** Welche Wartungs-Erinnerungen wann kommen (gleich für Handy und Browser). */
function plannedMaintenance(
  statuses: TaskStatus[],
  options: { seasonal: boolean; daysBefore: number },
): { status: TaskStatus; when: Date; body: string }[] {
  const limit = addMonths(new Date(), 6);
  const out: { status: TaskStatus; when: Date; body: string }[] = [];
  for (const s of statuses) {
    if (!s.dueOn || s.level === 'unknown') continue;
    if (s.intervalSource === 'season' && !options.seasonal) continue;
    const due = parseDate(s.dueOn);
    if (due > limit) continue;
    const remind = new Date(due);
    remind.setDate(remind.getDate() - options.daysBefore);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const when = at(remind < tomorrow ? tomorrow : remind, 9, 0);
    const body =
      s.level === 'overdue'
        ? `${s.name} ist fällig. Tippe hier für die Details.`
        : `${s.name} wird bald fällig (${s.label}).`;
    out.push({ status: s, when, body });
  }
  return out;
}

/** Browser: Wartungs-Erinnerungen eines Motorrads auf dem Server abgleichen. Wirft nie. */
async function syncWebMaintenance(
  statuses: TaskStatus[],
  options: { enabled: boolean; seasonal: boolean; daysBefore: number; bikeName: string; bikeId: string },
): Promise<void> {
  try {
    const scope = `wartung:${options.bikeId}`;
    const items: ReminderItem[] = options.enabled
      ? plannedMaintenance(statuses, options).map((r) => ({
          key: `${scope}:${r.status.code}`,
          kind: r.status.intervalSource === 'season' ? 'seasonal' : 'maintenance',
          title: options.bikeName.slice(0, 120),
          body: r.body.slice(0, 300),
          url: `/home`,
          due_on: r.status.dueOn,
          send_at: r.when.toISOString(),
          motorcycle_id: options.bikeId,
        }))
      : [];
    await syncWebReminders(scope, items);
  } catch {
    // ohne Erinnerungen läuft die App normal weiter
  }
}

const KM_WEB_KEY = 'km:weekly';

/** Nächster Sonntag 18 Uhr (Ortszeit), immer in der Zukunft. */
export function nextSunday18(now = new Date()): Date {
  const d = at(now, 18, 0);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  if (d <= now) d.setDate(d.getDate() + 7);
  return d;
}

/** Wöchentliche Erinnerung, den Kilometerstand einzutragen (Sonntag 18 Uhr). */
export async function setWeeklyKmReminder(on: boolean): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return;
      await supabase.from('notification_preferences').update({ km_weekly_reminder: on }).eq('user_id', userId);
      await syncWebReminders(
        KM_WEB_KEY,
        on
          ? [
              {
                key: KM_WEB_KEY,
                kind: 'km_weekly',
                title: 'Kilometerstand eintragen',
                body: 'Bist du diese Woche gefahren? Trag den Stand ein, dann stimmen die Erinnerungen.',
                url: '/km',
                send_at: nextSunday18().toISOString(),
                repeat_every: '7 days',
              },
            ]
          : [],
      );
    } catch {
      // ignorieren
    }
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(KM_REMINDER_ID);
    if (!on || !(await ensurePermission())) return;
    await Notifications.scheduleNotificationAsync({
      identifier: KM_REMINDER_ID,
      content: { title: 'Kilometerstand eintragen', body: 'Bist du diese Woche gefahren? Trag den Stand ein, dann stimmen die Erinnerungen.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1,
        hour: 18,
        minute: 0,
        ...(await channelOption()),
      },
    });
  } catch {
    // ignorieren
  }
}

export async function hasWeeklyKmReminder(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return false;
      const res = await supabase.from('notification_preferences').select('km_weekly_reminder').eq('user_id', userId).maybeSingle();
      return res.data?.km_weekly_reminder === true;
    } catch {
      return false;
    }
  }
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.some((n) => n.identifier === KM_REMINDER_ID);
  } catch {
    return false;
  }
}
