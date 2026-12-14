import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Share } from 'react-native';

import { Body, Button, Card, ErrorBox, H2, Screen, Small } from '@/components/ui';
import { buildExport, exportFileName, toCsv, type AccountExport, type ExportTables } from '@/lib/account-export';
import { useAuth } from '@/lib/auth';
import { friendlyError } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';

// Eigene Tabellen und was daraus exportiert wird. Row Level Security liefert nur die eigenen Zeilen.
const TABLES: { table: string; columns: string }[] = [
  { table: 'profiles', columns: '*' },
  { table: 'notification_preferences', columns: '*' },
  { table: 'motorcycles', columns: '*' },
  { table: 'odometer_readings', columns: '*' },
  { table: 'motorcycle_interval_overrides', columns: '*' },
  { table: 'maintenance_events', columns: '*' },
  { table: 'maintenance_event_items', columns: '*' },
  { table: 'calendar_events', columns: '*' },
  { table: 'seasonal_checklist_checks', columns: '*' },
  { table: 'attachments', columns: '*' },
  { table: 'favorite_workshops', columns: '*' },
  { table: 'notifications', columns: '*' },
  // Geplante Web-Erinnerungen (WS5)
  { table: 'reminder_queue', columns: '*' },
  // Geräte-Schlüssel (token, p256dh, auth_secret) nicht in die Datei schreiben
  { table: 'push_tokens', columns: 'id, platform, user_agent, last_seen_at, created_at' },
];

async function loadExport(): Promise<AccountExport> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error(userError?.message ?? 'not authenticated');
  const user = userData.user;
  const results = await Promise.all(TABLES.map(({ table, columns }) => supabase.from(table).select(columns)));
  const tables: ExportTables = {};
  results.forEach((res, i) => {
    if (res.error) throw new Error(res.error.message);
    tables[TABLES[i].table] = (res.data ?? []) as unknown as Record<string, unknown>[];
  });
  return buildExport(
    { id: user.id, email: user.email ?? null, created_at: user.created_at ?? null, last_sign_in_at: user.last_sign_in_at ?? null },
    tables,
  );
}

/** Im Browser: Datei herunterladen. */
function download(content: string, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Wartungen als flache Liste für die CSV-Datei (eine Zeile pro erledigter Aufgabe). */
function maintenanceRows(ex: AccountExport): Record<string, unknown>[] {
  const bikes = new Map((ex.tables.motorcycles ?? []).map((m) => [m.id, m]));
  const items = ex.tables.maintenance_event_items ?? [];
  return (ex.tables.maintenance_events ?? []).flatMap((e) => {
    const bike = bikes.get(e.motorcycle_id);
    const base = {
      datum: e.performed_on,
      motorrad: bike?.nickname ?? bike?.custom_model ?? bike?.id ?? '',
      km: e.odometer_km,
      durch: e.performed_by,
      kosten: e.total_cost,
      waehrung: e.currency,
      notiz: e.notes,
    };
    const own = items.filter((i) => i.event_id === e.id);
    return own.length
      ? own.map((i) => ({ ...base, aufgabe: i.task_type_code, aufgabe_notiz: i.notes }))
      : [{ ...base, aufgabe: '', aufgabe_notiz: '' }];
  });
}

export default function MyData() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [busy, setBusy] = useState<'json' | 'csv' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (loading) return null;
  if (!session) return <Redirect href="/login" />;

  async function run(kind: 'json' | 'csv') {
    setError(null);
    setDone(false);
    setBusy(kind);
    try {
      const ex = await loadExport();
      if (kind === 'json') {
        const json = JSON.stringify(ex, null, 2);
        if (Platform.OS === 'web') download(json, exportFileName('json'), 'application/json');
        else await Share.share({ title: exportFileName('json'), message: json });
      } else {
        download(toCsv(maintenanceRows(ex)), exportFileName('csv', new Date(), 'wartungen'), 'text/csv;charset=utf-8');
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? friendlyError(e.message) : 'Das hat nicht geklappt.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen title="Meine Daten" onBack={() => router.back()}>
      <Card>
        <H2>Alles herunterladen</H2>
        <Body>
          Du bekommst alle Daten, die zu deinem Konto gespeichert sind: Profil, Motorräder, Kilometerstände, Wartungen, Termine und
          Einstellungen.
        </Body>
        <Small>Format JSON: lesbar mit jedem Texteditor und von anderen Programmen.</Small>
        <Button
          label={Platform.OS === 'web' ? 'Daten herunterladen (JSON)' : 'Daten teilen (JSON)'}
          onPress={() => run('json')}
          loading={busy === 'json'}
          disabled={!!busy}
        />
      </Card>
      {Platform.OS === 'web' ? (
        <Card>
          <H2>Wartungen als Tabelle</H2>
          <Body>Alle Wartungen als CSV-Datei, zum Öffnen in Excel oder Numbers.</Body>
          <Button
            label="Wartungen herunterladen (CSV)"
            variant="secondary"
            onPress={() => run('csv')}
            loading={busy === 'csv'}
            disabled={!!busy}
          />
        </Card>
      ) : null}
      {error ? <ErrorBox message={error} /> : null}
      {done ? <Small>Fertig. Die Datei ist bereit.</Small> : null}
      <Small>Fotos und Belege sind nur als Liste enthalten, nicht die Dateien selbst. Konto löschen kannst du im Profil.</Small>
    </Screen>
  );
}
