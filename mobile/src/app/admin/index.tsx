import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, H2, ListRow, Loading, Screen, Small } from '@/components/ui';
import { fetchAdminDailyStats, fetchAdminOverview } from '@/lib/admin/api';
import { adminSections } from '@/lib/admin/sections';
import { DailyBars, StatTile, TileGrid } from '@/lib/admin/ui';
import { formatNumber } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

const RANGES = [7, 30, 90] as const;

// Admin-Startseite: Kennzahlen, Verlauf und Links zu den Bereichen (WS4).
export default function AdminHome() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const { data, error, loading } = useFocusData(
    async () => {
      const [overview, daily] = await Promise.all([fetchAdminOverview(), fetchAdminDailyStats(days)]);
      return { overview, daily };
    },
    [days],
  );

  const o = data?.overview ?? null;
  const daily = data?.daily ?? [];
  const updated = o ? new Date(o.generated_at).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <Screen
      title="Admin"
      kicker="MotoAllAbout"
      maxWidth={CONTENT_MAX_WIDTH}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
    >
      {error ? <ErrorBox message={error} /> : null}

      <H2>Übersicht</H2>
      {loading && !o ? (
        <Loading />
      ) : (
        <TileGrid>
          <StatTile label="Nutzer total" value={o?.users_total ?? null} />
          <StatTile label="Neu (7 Tage)" value={o?.users_new_7d ?? null} detail={o ? `30 Tage: ${formatNumber(o.users_new_30d)}` : undefined} />
          <StatTile label="Aktiv (7 Tage)" value={o?.users_active_7d ?? null} detail={o ? `30 Tage: ${formatNumber(o.users_active_30d)}` : undefined} />
          <StatTile
            label="Motorräder"
            value={o?.motorcycles ?? null}
            detail={o ? `davon von Hand erfasst: ${formatNumber(o.motorcycles_custom)}` : undefined}
          />
          <StatTile
            label="Wartungen"
            value={o?.maintenance_events ?? null}
            detail={o ? `erfasst in den letzten 30 Tagen: ${formatNumber(o.maintenance_30d)}` : undefined}
          />
          <StatTile
            label="Termine"
            value={o?.calendar_total ?? null}
            detail={o ? `bevorstehend: ${formatNumber(o.calendar_upcoming)}` : undefined}
          />
        </TileGrid>
      )}
      {updated ? <Small>Stand {updated} Uhr. «Aktiv» heisst: App benutzt oder angemeldet.</Small> : null}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <H2>Verlauf</H2>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {RANGES.map((r) => (
              <Chip key={r} label={`${r} Tage`} selected={days === r} onPress={() => setDays(r)} />
            ))}
          </View>
        </View>
        {loading && daily.length === 0 ? (
          <Loading />
        ) : (
          <>
            <DailyBars title="Neue Nutzer" points={daily.map((d) => ({ day: d.day, value: d.new_users }))} />
            <DailyBars title="Aktive Nutzer" points={daily.map((d) => ({ day: d.day, value: d.active_users }))} />
            <DailyBars title="Erfasste Wartungen" points={daily.map((d) => ({ day: d.day, value: d.maintenance }))} />
            <Small>Aktive Nutzer werden erst seit dem 13.12.2026 gezählt; frühere Tage zeigen darum 0.</Small>
          </>
        )}
      </Card>

      <H2>Bereiche</H2>
      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        {adminSections.map((section, i) => (
          <ListRow
            key={section.key}
            label={section.label}
            value={section.href ? undefined : 'folgt'}
            onPress={section.href ? () => router.push(section.href as Href) : undefined}
            last={i === adminSections.length - 1}
          />
        ))}
      </Card>
      <Body muted>Alle Zahlen kommen direkt aus der Datenbank. Nur Admins können sie abrufen.</Body>
    </Screen>
  );
}
