import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, CONTENT_MAX_WIDTH, ErrorBox, H2, ListRow, Loading, Screen, Small } from '@/components/ui';
import { adminErrorText, deleteAdminUser, fetchAdminUser, setAdminUserBlocked } from '@/lib/admin/api';
import { Alert } from '@/lib/alert';
import { formatDate, formatNumber } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

const PLATFORM_LABEL: Record<string, string> = { web: 'Browser', ios: 'iPhone', android: 'Android' };

function dateTime(iso: string | null): string {
  if (!iso) return 'nie';
  const d = new Date(iso);
  return `${formatDate(d)}, ${d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })}`;
}

// Detail einer Person mit Sperren und Löschen (WS4, Paket 4.2).
export default function AdminUserDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: u, error, loading, reload } = useFocusData(() => fetchAdminUser(id), [id]);
  const [busy, setBusy] = useState<'block' | 'delete' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/admin/nutzer'));
  const name = u ? u.display_name?.trim() || u.email || 'Ohne E-Mail' : 'Nutzer';
  const protectedAccount = !!u?.is_admin;

  const toggleBlock = () => {
    if (!u) return;
    const blocking = !u.is_blocked;
    Alert.alert(
      blocking ? 'Konto sperren?' : 'Sperre aufheben?',
      blocking
        ? `${name} wird sofort abgemeldet und kann sich nicht mehr anmelden. Die Daten bleiben erhalten.`
        : `${name} kann sich wieder anmelden.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: blocking ? 'Sperren' : 'Aufheben',
          style: blocking ? 'destructive' : 'default',
          onPress: async () => {
            setBusy('block');
            setActionError(null);
            try {
              await setAdminUserBlocked(u.id, blocking);
              await reload();
            } catch (e) {
              setActionError(adminErrorText(e instanceof Error ? e.message : ''));
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  const remove = () => {
    if (!u) return;
    Alert.alert(
      'Konto endgültig löschen?',
      `${name} und alle Daten (Motorräder, Wartungen, Termine) werden gelöscht. Das lässt sich nicht rückgängig machen.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Endgültig löschen',
          style: 'destructive',
          onPress: async () => {
            setBusy('delete');
            setActionError(null);
            try {
              await deleteAdminUser(u.id);
              router.replace('/admin/nutzer');
            } catch (e) {
              setActionError(adminErrorText(e instanceof Error ? e.message : ''));
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen title={name} kicker="Nutzer" maxWidth={CONTENT_MAX_WIDTH} onBack={goBack}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !u ? (
        <Loading />
      ) : u ? (
        <>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            <ListRow label="E-Mail" value={u.email ?? '–'} />
            <ListRow label="Status" value={[u.is_admin ? 'Admin' : null, u.is_blocked ? 'gesperrt' : 'aktiv'].filter(Boolean).join(' · ')} />
            <ListRow label="Registriert" value={dateTime(u.created_at)} />
            <ListRow label="E-Mail bestätigt" value={u.email_confirmed_at ? dateTime(u.email_confirmed_at) : 'nein'} />
            <ListRow label="Letzte Anmeldung" value={dateTime(u.last_sign_in_at)} />
            <ListRow label="Zuletzt in der App" value={dateTime(u.last_event_at)} />
            <ListRow
              label="Geräte"
              value={u.platforms.length ? u.platforms.map((p) => PLATFORM_LABEL[p] ?? p).join(', ') : 'unbekannt'}
              last
            />
          </Card>

          <H2>Nutzung</H2>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            <ListRow label="Motorräder" value={formatNumber(u.motorcycles.length)} />
            <ListRow label="Wartungen" value={formatNumber(u.maintenance_events)} />
            <ListRow label="Termine" value={formatNumber(u.calendar_events)} last />
          </Card>
          {u.motorcycles.length > 0 ? (
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {u.motorcycles.map((m, i) => (
                <ListRow
                  key={m.id}
                  label={m.name}
                  value={[m.model_year ? String(m.model_year) : null, m.from_catalog ? 'Katalog' : 'von Hand', m.sold ? 'verkauft' : null]
                    .filter(Boolean)
                    .join(' · ')}
                  last={i === u.motorcycles.length - 1}
                />
              ))}
            </Card>
          ) : null}
          <Small>Inhalte wie Notizen, Kosten oder Fotos sind hier bewusst nicht sichtbar.</Small>

          <H2>Aktionen</H2>
          {actionError ? <ErrorBox message={actionError} /> : null}
          {protectedAccount ? (
            <Body muted>Admin-Konten lassen sich hier nicht sperren oder löschen.</Body>
          ) : (
            <View style={{ gap: 12 }}>
              <Button
                label={u.is_blocked ? 'Sperre aufheben' : 'Konto sperren'}
                variant="secondary"
                loading={busy === 'block'}
                disabled={busy !== null}
                onPress={toggleBlock}
              />
              <Button label="Konto löschen" variant="danger" icon="warnung" loading={busy === 'delete'} disabled={busy !== null} onPress={remove} />
              <Small>Jede Aktion wird mit Datum und Admin protokolliert.</Small>
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}
