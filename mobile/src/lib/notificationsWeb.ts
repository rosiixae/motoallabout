// Erinnerungen im Browser (Web-Push, WS5).
// Die Handy-App plant Mitteilungen lokal (notifications.ts). Im Browser
// legt die App die Erinnerungen in Supabase ab (reminder_queue), und die
// Edge Function «reminders» schickt sie zur geplanten Zeit als Web-Push.
// Nur im Browser verwenden (Platform.OS === 'web').

import { supabase } from './supabase';

/**
 * Wochen-Zusammenfassung per E-Mail: erst einschalten, wenn ein E-Mail-Dienst
 * eingerichtet ist (WS7, Secrets siehe docs/arbeitspakete/ws5.md). Bis dahin
 * zeigt die App nur «kommt bald».
 */
export const EMAIL_DIGEST_AVAILABLE = false;

let publicKeyCache: string | null = null;

/**
 * Öffentlicher VAPID-Schlüssel vom Server (Edge Function «reminders»).
 * Der private Schlüssel bleibt im Supabase Vault.
 */
async function vapidPublicKey(): Promise<string> {
  if (publicKeyCache) return publicKeyCache;
  const { data, error } = await supabase.functions.invoke<{ publicKey?: string }>('reminders', {
    body: { action: 'public_key' },
  });
  if (error || !data?.publicKey) throw new Error('Kein Schlüssel vom Server');
  publicKeyCache = data.publicKey;
  return publicKeyCache;
}

export type WebPushState =
  /** Browser kann keine Mitteilungen (z. B. altes Gerät) */
  | 'unsupported'
  /** iPhone/iPad: geht nur in der installierten App (Home-Bildschirm), ab iOS 16.4 */
  | 'needs-install'
  /** Mitteilungen in den Browser-Einstellungen blockiert */
  | 'denied'
  /** möglich, aber noch nicht eingeschaltet */
  | 'off'
  /** eingeschaltet in diesem Browser */
  | 'on';

export type ReminderItem = {
  key: string;
  kind: 'maintenance' | 'seasonal' | 'event' | 'km_weekly';
  title: string;
  body: string;
  url?: string;
  due_on?: string | null;
  send_at: string;
  repeat_every?: '7 days' | null;
  motorcycle_id?: string | null;
};

function hasWindow(): boolean {
  return typeof window !== 'undefined' && typeof navigator !== 'undefined';
}

export function isIos(): boolean {
  if (!hasWindow()) return false;
  const ua = navigator.userAgent;
  // iPadOS meldet sich als Mac mit Touch
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

/** Läuft die Webapp installiert (vom Home-Bildschirm gestartet)? */
export function isStandalone(): boolean {
  if (!hasWindow()) return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function pushSupported(): boolean {
  return hasWindow() && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!pushSupported()) return null;
  try {
    // index.html meldet /sw.js an; hier sicherstellen, dass es ihn gibt
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) return existing;
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

/** Aktueller Stand in diesem Browser. Fragt nie nach Erlaubnis. */
export async function getWebPushState(): Promise<WebPushState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? 'needs-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  return sub ? 'on' : 'off';
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob((value + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function saveSubscription(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error('Abo unvollständig');
  const { error } = await supabase.rpc('register_web_push', {
    p_endpoint: json.endpoint,
    p_p256dh: json.keys.p256dh,
    p_auth: json.keys.auth,
    p_user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw error;
}

/**
 * Mitteilungen in diesem Browser einschalten. Nur nach einem Tipp der
 * Person aufrufen (Safari fragt sonst nicht nach).
 */
export async function enableWebPush(): Promise<WebPushState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? 'needs-install' : 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  const reg = await registration();
  if (!reg) return 'unsupported';
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(await vapidPublicKey()) });
  }
  await saveSubscription(sub);
  return 'on';
}

/** Mitteilungen in diesem Browser ausschalten (Abo löschen, auch auf dem Server). */
export async function disableWebPush(): Promise<void> {
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => false);
  await supabase.from('push_tokens').delete().eq('token', endpoint);
}

/**
 * Beim Öffnen der App: Ist das Abo noch da, auf dem Server auffrischen
 * (Browser erneuern Abos manchmal still). Wirft nie.
 */
export async function refreshWebPush(): Promise<void> {
  try {
    if (!pushSupported() || Notification.permission !== 'granted') return;
    const reg = await registration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) await saveSubscription(sub);
  } catch {
    // nicht wichtig genug für eine Meldung
  }
}

/** Test-Mitteilung an alle eigenen Browser. Gibt eine Fehlermeldung zurück oder null. */
export async function sendTestPush(): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke<{ sent?: number; error?: string }>('reminders', {
    body: { action: 'test' },
  });
  if (error) {
    // Fehlermeldung der Funktion lesen, wenn es eine gibt
    try {
      const ctx = (error as { context?: Response }).context;
      const body = ctx ? await ctx.json() : null;
      if (body?.error) return String(body.error);
    } catch {
      // ignorieren
    }
    return 'Das hat nicht geklappt. Bitte später nochmals versuchen.';
  }
  return data?.sent ? null : 'Keine Mitteilung verschickt.';
}

/**
 * Gleicht die geplanten Erinnerungen eines Bereichs ab (z. B. alle Wartungen
 * eines Motorrads). Was nicht mehr in items steht, wird gelöscht.
 */
export async function syncWebReminders(scope: string, items: ReminderItem[]): Promise<void> {
  const { error } = await supabase.rpc('sync_reminders', { p_scope: scope, p_items: items.slice(0, 100) });
  if (error) throw error;
}
