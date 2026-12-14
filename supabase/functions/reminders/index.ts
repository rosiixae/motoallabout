// Edge Function «reminders» (WS5)
//
// 1. Aufruf durch pg_cron alle 15 Minuten (Header x-cron-secret, Migration 061):
//    - fällige Web-Push-Erinnerungen aus reminder_queue verschicken
//    - montags ab 7 Uhr Ortszeit die E-Mail-Zusammenfassung (falls eingerichtet)
// 2. Aufruf aus der App mit Login: {"action": "test"} schickt eine Test-Mitteilung
//    an alle Browser der eingeloggten Person.
//
// 3. Aufruf aus der App mit Login: {"action": "public_key"} gibt den öffentlichen
//    VAPID-Schlüssel zurück (zum Abonnieren im Browser).
//
// Schlüssel: Cron-Passwort und VAPID-Schlüssel liegen im Supabase Vault
// (reminders_get_config, Migration 060/061). Die VAPID-Schlüssel erzeugt
// diese Funktion beim ersten Aufruf selbst. Nichts davon steht im Code.
// Optionale Secrets (Supabase → Edge Functions → Secrets):
//   APP_URL                                  (Standard: https://motoallabout-mobile.vercel.app)
//   VAPID_SUBJECT                            (Standard: APP_URL)
//   EMAIL_PROVIDER, RESEND_API_KEY, EMAIL_FROM  (E-Mail, siehe email.ts)
// SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY stellt Supabase selbst bereit.
//
// Beim Deploy «Verify JWT» ausschalten: die Funktion prüft Cron-Passwort bzw. Login selbst.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

import { emailProviderFromEnv, type EmailProvider } from './email.ts';
import {
  buildDigestEmail,
  type Digest,
  digestDue,
  digestIsEmpty,
  isAllowedPushEndpoint,
  nextOccurrence,
  type Prefs,
  type QueueRow,
  safeEqual,
  skipReason,
} from './logic.ts';

const APP_URL = (Deno.env.get('APP_URL') ?? 'https://motoallabout-mobile.vercel.app').replace(/\/$/, '');
const DIGEST_BATCH = 100;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

type Delivery = { user_id: string; kind: string; channel: 'push' | 'email'; status: 'sent' | 'failed' | 'skipped'; detail?: string };
type Token = { id: string; user_id: string; token: string; p256dh: string; auth_secret: string };

type Config = { cron_secret: string | null; vapid_public: string | null; vapid_private: string | null };

async function loadConfig(db: SupabaseClient): Promise<Config> {
  const { data, error } = await db.rpc('reminders_get_config');
  if (error) throw error;
  return data as Config;
}

let vapidPublic: string | null = null;
/** VAPID-Schlüssel laden; beim allerersten Mal erzeugen und im Vault speichern. */
async function setupVapid(db: SupabaseClient, config: Config): Promise<string> {
  if (vapidPublic) return vapidPublic;
  let pub = config.vapid_public;
  let priv = config.vapid_private;
  if (!pub || !priv) {
    const keys = webpush.generateVAPIDKeys();
    const { error } = await db.rpc('reminders_set_vapid', { p_public: keys.publicKey, p_private: keys.privateKey });
    if (error) throw error;
    // Gespeichert ist, was im Vault steht (bei gleichzeitigem Aufruf gewinnt der erste)
    const fresh = await loadConfig(db);
    pub = fresh.vapid_public;
    priv = fresh.vapid_private;
    if (!pub || !priv) throw new Error('VAPID keys missing');
  }
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? APP_URL, pub, priv);
  vapidPublic = pub;
  return pub;
}

/** Schickt eine Mitteilung an alle Browser einer Person. Abgelaufene Abos werden gelöscht. */
async function pushToUser(
  db: SupabaseClient,
  tokens: Token[],
  payload: { title: string; body: string; url: string; tag: string },
): Promise<{ sent: number; failed: number; error?: string }> {
  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  const expired: string[] = [];
  for (const t of tokens) {
    try {
      await webpush.sendNotification(
        { endpoint: t.token, keys: { p256dh: t.p256dh, auth: t.auth_secret } },
        JSON.stringify(payload),
        { TTL: 24 * 3600, urgency: 'normal' },
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        expired.push(t.id); // Abo gibt es nicht mehr (Browser gelöscht, Erlaubnis entzogen)
      } else {
        failed++;
        error = `push ${status ?? 'error'}`;
      }
    }
  }
  if (expired.length) await db.from('push_tokens').delete().in('id', expired);
  return { sent, failed, error };
}

async function loadTokens(db: SupabaseClient, userIds: string[]): Promise<Map<string, Token[]>> {
  const map = new Map<string, Token[]>();
  if (!userIds.length) return map;
  const { data, error } = await db
    .from('push_tokens')
    .select('id, user_id, token, p256dh, auth_secret')
    .eq('platform', 'web')
    .in('user_id', userIds);
  if (error) throw error;
  for (const t of (data ?? []) as Token[]) {
    if (!t.p256dh || !t.auth_secret || !isAllowedPushEndpoint(t.token)) continue;
    map.set(t.user_id, [...(map.get(t.user_id) ?? []), t]);
  }
  return map;
}

// ---------------------------------------------------------------------
// 1a. Fällige Web-Push-Erinnerungen
// ---------------------------------------------------------------------
async function sendDueReminders(db: SupabaseClient, now: Date) {
  const { data, error } = await db.rpc('claim_due_reminders', { p_limit: 200 });
  if (error) throw error;
  const rows = (data ?? []) as QueueRow[];
  if (!rows.length) return { due: 0, sent: 0 };

  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const bikeIds = [...new Set(rows.map((r) => r.motorcycle_id).filter((x): x is string => !!x))];
  // Termin-Erinnerungen: Schlüssel termin:<id>. Gelöschte Termine nicht mehr melden.
  const uuid = /^termin:([0-9a-f-]{36})$/;
  const eventIds = [...new Set(rows.map((r) => r.reminder_key.match(uuid)?.[1]).filter((x): x is string => !!x))];
  const [prefsRes, tokens, bikesRes, eventsRes] = await Promise.all([
    db.from('notification_preferences')
      .select('user_id, maintenance_reminders, seasonal_reminders, km_weekly_reminder, email_digest, timezone')
      .in('user_id', userIds),
    loadTokens(db, userIds),
    bikeIds.length
      ? db.from('motorcycles').select('id').in('id', bikeIds).is('deleted_at', null).is('sold_at', null)
      : Promise.resolve({ data: [] as { id: string }[], error: null }),
    eventIds.length
      ? db.from('calendar_events').select('id').in('id', eventIds).is('deleted_at', null)
      : Promise.resolve({ data: [] as { id: string }[], error: null }),
  ]);
  if (eventsRes.error) throw eventsRes.error;
  const activeEvents = new Set((eventsRes.data ?? []).map((e) => e.id));
  if (prefsRes.error) throw prefsRes.error;
  if (bikesRes.error) throw bikesRes.error;
  const prefs = new Map((prefsRes.data as Prefs[]).map((p) => [p.user_id, p]));
  const activeBikes = new Set((bikesRes.data ?? []).map((b) => b.id));

  const deliveries: Delivery[] = [];
  let sentCount = 0;
  for (const row of rows) {
    const bikeActive = !row.motorcycle_id || activeBikes.has(row.motorcycle_id);
    let reason = skipReason(row, prefs.get(row.user_id), bikeActive, now);
    const eventId = row.reminder_key.match(uuid)?.[1];
    if (!reason && eventId && !activeEvents.has(eventId)) reason = 'Termin gelöscht';
    const userTokens = tokens.get(row.user_id) ?? [];
    if (!reason && !userTokens.length) reason = 'kein Browser-Abo';

    let done = true; // false = später nochmals versuchen
    let lastError: string | null = null;
    if (reason) {
      deliveries.push({ user_id: row.user_id, kind: row.kind, channel: 'push', status: 'skipped', detail: reason });
      lastError = reason;
    } else {
      const r = await pushToUser(db, userTokens, {
        title: row.title,
        body: row.body,
        url: row.url ?? '/home',
        tag: row.reminder_key,
      });
      if (r.sent > 0) {
        sentCount++;
        deliveries.push({ user_id: row.user_id, kind: row.kind, channel: 'push', status: 'sent' });
      } else if (r.failed > 0) {
        done = false;
        lastError = r.error ?? 'push failed';
        deliveries.push({ user_id: row.user_id, kind: row.kind, channel: 'push', status: 'failed', detail: lastError });
      } else {
        lastError = 'Abo abgelaufen';
        deliveries.push({ user_id: row.user_id, kind: row.kind, channel: 'push', status: 'skipped', detail: lastError });
      }
    }

    const update = row.repeat_every && done
      ? { send_at: nextOccurrence(row.send_at, row.repeat_every, now), sent_at: null, attempts: 0, claimed_at: null, last_error: lastError }
      : done
      ? { sent_at: now.toISOString(), claimed_at: null, last_error: lastError }
      : { claimed_at: null, last_error: lastError };
    const { error: upErr } = await db.from('reminder_queue').update(update).eq('id', row.id);
    if (upErr) console.error('reminder_queue update failed', upErr.message);
  }

  if (deliveries.length) {
    const { error: logErr } = await db.from('notification_deliveries').insert(deliveries);
    if (logErr) console.error('delivery log failed', logErr.message);
  }
  return { due: rows.length, sent: sentCount };
}

// ---------------------------------------------------------------------
// 1b. Wochen-Zusammenfassung per E-Mail
// ---------------------------------------------------------------------
async function sendDigests(db: SupabaseClient, mail: EmailProvider, now: Date) {
  const { data: prefRows, error } = await db
    .from('notification_preferences')
    .select('user_id, timezone')
    .eq('email_digest', true)
    .limit(5000);
  if (error) throw error;
  const candidates = (prefRows ?? []) as { user_id: string; timezone: string }[];
  if (!candidates.length) return { digests: 0 };

  // Wann ging die letzte Zusammenfassung raus?
  const { data: recent, error: recentErr } = await db
    .from('notification_deliveries')
    .select('user_id, created_at')
    .eq('kind', 'digest')
    .in('status', ['sent', 'skipped'])
    .gte('created_at', new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString());
  if (recentErr) throw recentErr;
  const last = new Map<string, Date>();
  for (const r of recent ?? []) {
    const d = new Date(r.created_at);
    if (!last.has(r.user_id) || d > last.get(r.user_id)!) last.set(r.user_id, d);
  }

  const due = candidates.filter((c) => digestDue(now, c.timezone, last.get(c.user_id) ?? null)).slice(0, DIGEST_BATCH);
  let sent = 0;
  for (const c of due) {
    const delivery: Delivery = { user_id: c.user_id, kind: 'digest', channel: 'email', status: 'sent' };
    try {
      const { data: digest, error: dErr } = await db.rpc('reminder_digest', { p_user: c.user_id });
      if (dErr) throw dErr;
      if (digestIsEmpty(digest as Digest)) {
        delivery.status = 'skipped';
        delivery.detail = 'nichts faellig';
      } else {
        const { data: u, error: uErr } = await db.auth.admin.getUserById(c.user_id);
        if (uErr || !u.user?.email) {
          delivery.status = 'skipped';
          delivery.detail = 'keine E-Mail-Adresse';
        } else {
          const msg = buildDigestEmail(digest as Digest, APP_URL, c.timezone || 'Europe/Zurich');
          await mail.send({ to: u.user.email, ...msg });
          sent++;
        }
      }
    } catch (e) {
      delivery.status = 'failed';
      delivery.detail = String((e as Error).message ?? e).slice(0, 200);
    }
    const { error: logErr } = await db.from('notification_deliveries').insert(delivery);
    if (logErr) console.error('delivery log failed', logErr.message);
  }
  return { digests: sent };
}

// ---------------------------------------------------------------------
// 2. Test-Mitteilung aus der App
// ---------------------------------------------------------------------
async function sendTest(db: SupabaseClient, userId: string) {
  const { count } = await db
    .from('notification_deliveries')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('kind', 'test')
    .gte('created_at', new Date(Date.now() - 60_000).toISOString());
  if ((count ?? 0) > 0) return json({ error: 'Bitte eine Minute warten.' }, 429);

  const tokens = (await loadTokens(db, [userId])).get(userId) ?? [];
  if (!tokens.length) return json({ error: 'Mitteilungen sind in keinem Browser eingeschaltet.' }, 400);
  const r = await pushToUser(db, tokens, {
    title: 'MotoAllAbout',
    body: 'Test: So sehen deine Erinnerungen aus.',
    url: '/profil/erinnerungen',
    tag: 'test',
  });
  await db.from('notification_deliveries').insert({
    user_id: userId,
    kind: 'test',
    channel: 'push',
    status: r.sent > 0 ? 'sent' : 'failed',
    detail: r.error ?? null,
  });
  return json({ sent: r.sent });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let config: Config;
  try {
    config = await loadConfig(db);
  } catch (e) {
    console.error('config failed', (e as Error).message);
    return json({ error: 'not ready' }, 503);
  }

  // 1. Zeitplan (pg_cron)
  const given = req.headers.get('x-cron-secret');
  if (given !== null) {
    if (!config.cron_secret || !safeEqual(given, config.cron_secret)) return json({ error: 'unauthorized' }, 401);
    const now = new Date();
    try {
      await setupVapid(db, config);
      const push = await sendDueReminders(db, now);
      const mail = emailProviderFromEnv();
      const digest = mail ? await sendDigests(db, mail, now) : { digests: 0, email: 'not configured' };
      return json({ ok: true, ...push, ...digest });
    } catch (e) {
      console.error('reminders run failed', (e as Error).message);
      return json({ error: 'run failed' }, 500);
    }
  }

  // 2. Test aus der App (mit Login)
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ error: 'unauthorized' }, 401);
  const { data: userData, error: authErr } = await db.auth.getUser(jwt);
  if (authErr || !userData.user) return json({ error: 'unauthorized' }, 401);
  let body: { action?: string } = {};
  try {
    body = await req.json();
  } catch {
    // leer
  }
  try {
    const publicKey = await setupVapid(db, config);
    if (body.action === 'public_key') return json({ publicKey });
    if (body.action === 'test') return await sendTest(db, userData.user.id);
    return json({ error: 'unknown action' }, 400);
  } catch (e) {
    console.error('action failed', (e as Error).message);
    return json({ error: 'Mitteilungen sind auf dem Server noch nicht bereit.' }, 503);
  }
});
