import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, Field, ListRow, Loading, Screen, Small } from '@/components/ui';
import { fetchCatalogList, STATUS_LABEL, STATUS_ORDER, variantSub, variantTitle, type DataStatus } from '@/lib/admin/catalog';
import { formatNumber } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

type Filter = 'all' | DataStatus;

// Modellkatalog: alle Varianten mit Status, Suche und Filter (WS4, Paket 4.3).
export default function AdminCatalog() {
  const { data, error, loading } = useFocusData(fetchCatalogList);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(() => {
    const c: Record<DataStatus, number> = { open: 0, to_check: 0, verified: 0 };
    for (const v of data ?? []) c[v.data_status_code] += 1;
    return c;
  }, [data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter(
      (v) => (filter === 'all' || v.data_status_code === filter) && (!q || `${variantTitle(v)} ${v.label ?? ''}`.toLowerCase().includes(q)),
    );
  }, [data, search, filter]);

  return (
    <Screen title="Modellkatalog" kicker="Admin" maxWidth={CONTENT_MAX_WIDTH} onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin'))}>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <Button label="Neues Modell" icon="plus" onPress={() => router.push('/admin/katalog/neu' as Href)} />
        <Button label="Von Hand erfasste Motorräder" variant="secondary" onPress={() => router.push('/admin/katalog/handerfasst' as Href)} />
      </View>

      <Field label="Suchen" placeholder="Marke oder Modell" value={search} onChangeText={setSearch} autoCorrect={false} inputMode="search" />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label={`Alle (${formatNumber(data?.length ?? 0)})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        {STATUS_ORDER.map((s) => (
          <Chip key={s} label={`${STATUS_LABEL[s]} (${formatNumber(counts[s])})`} selected={filter === s} onPress={() => setFilter(s)} />
        ))}
      </View>

      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Body muted>Keine Modelle gefunden.</Body>
      ) : (
        <>
          <Small>Status gilt für die Variante (Öl, Mengen). Die Intervalle haben je einen eigenen Status.</Small>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {rows.map((v, i) => {
              const open = v.model_maintenance_intervals.filter((iv) => iv.data_status_code !== 'verified').length;
              const sub = variantSub(v);
              return (
                <ListRow
                  key={v.id}
                  label={`${variantTitle(v)}${sub ? ` (${sub})` : ''}`}
                  value={[
                    STATUS_LABEL[v.data_status_code],
                    `${formatNumber(v.model_maintenance_intervals.length)} Intervalle${open ? `, ${formatNumber(open)} nicht geprüft` : ''}`,
                    v.models?.is_active === false ? 'ausgeblendet' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  onPress={() => router.push(`/admin/katalog/${v.id}` as Href)}
                  last={i === rows.length - 1}
                />
              );
            })}
          </Card>
        </>
      )}
    </Screen>
  );
}
