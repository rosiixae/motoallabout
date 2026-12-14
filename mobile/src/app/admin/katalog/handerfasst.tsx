import { router, type Href } from 'expo-router';

import { Body, Card, CONTENT_MAX_WIDTH, ErrorBox, ListRow, Loading, Screen, Small } from '@/components/ui';
import { fetchCustomMotorcycles } from '@/lib/admin/catalog';
import { formatDate, formatNumber } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

// Von Hand erfasste Motorräder = Modelle, die im Katalog fehlen (WS4, Paket 4.3).
export default function AdminCustomBikes() {
  const { data, error, loading } = useFocusData(fetchCustomMotorcycles);

  return (
    <Screen title="Fehlende Modelle" kicker="Modellkatalog" maxWidth={CONTENT_MAX_WIDTH} onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/katalog' as Href))}>
      <Body muted>
        Diese Motorräder haben Nutzerinnen und Nutzer von Hand eingetragen, weil das Modell im Katalog fehlt. Antippen, um das Modell in den Katalog aufzunehmen.
      </Body>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : !data || data.length === 0 ? (
        <Body muted>Zurzeit fehlt kein Modell.</Body>
      ) : (
        <>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {data.map((g, i) => (
              <ListRow
                key={`${g.manufacturer}|${g.model}`}
                label={`${g.manufacturer} ${g.model}`}
                value={`${formatNumber(g.bikes)} ${g.bikes === 1 ? 'Motorrad' : 'Motorräder'} · zuletzt ${formatDate(new Date(g.last_at))}`}
                onPress={() =>
                  router.push({
                    pathname: '/admin/katalog/neu',
                    params: { marke: g.manufacturer === '(ohne Marke)' ? '' : g.manufacturer, modell: g.model },
                  } as Href)
                }
                last={i === data.length - 1}
              />
            ))}
          </Card>
          <Small>Gezählt werden Einträge ohne Katalogmodell, gruppiert nach der Schreibweise der Nutzer. Wer sie erfasst hat, ist hier nicht sichtbar.</Small>
        </>
      )}
    </Screen>
  );
}
