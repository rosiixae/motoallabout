import { router, type Href } from 'expo-router';

import { Body, Button, Card, CONTENT_MAX_WIDTH, ErrorBox, H2, ListRow, Loading, Screen, Small } from '@/components/ui';
import { fetchAdminTips, fetchAdminWarningLights, fetchTipCategories, lightDe, tipDe, tipIsPublished } from '@/lib/admin/content';
import { formatNumber } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

const SEVERITY: Record<string, string> = { red: 'rot', yellow: 'gelb', info: 'Info' };

function sourcesLabel(n: number): string {
  return n === 0 ? 'ohne Quelle' : `${formatNumber(n)} ${n === 1 ? 'Quelle' : 'Quellen'}`;
}

// Inhalte: Tipps und Warnleuchten (WS4, Paket 4.4).
export default function AdminContent() {
  const { data, error, loading } = useFocusData(async () => {
    const [tips, lights, categories] = await Promise.all([fetchAdminTips(), fetchAdminWarningLights(), fetchTipCategories()]);
    return { tips, lights, categories };
  });

  const catName = (code: string) => data?.categories.find((c) => c.code === code)?.name ?? code;
  const drafts = data?.tips.filter((t) => !tipIsPublished(t)).length ?? 0;

  return (
    <Screen title="Inhalte" kicker="Admin" maxWidth={CONTENT_MAX_WIDTH} onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin'))}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <H2>Tipps</H2>
          <Small>
            {formatNumber(data.tips.length)} Tipps, davon {formatNumber(drafts)} {drafts === 1 ? 'Entwurf' : 'Entwürfe'}. Entwürfe sieht nur der Admin-Bereich.
          </Small>
          <Button label="Neuer Tipp" icon="plus" onPress={() => router.push('/admin/inhalte/tipp/neu' as Href)} />
          {data.tips.length === 0 ? (
            <Body muted>Noch keine Tipps.</Body>
          ) : (
            <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
              {data.tips.map((t, i) => (
                <ListRow
                  key={t.id}
                  label={tipDe(t)?.title ?? t.slug}
                  value={[catName(t.category_code), tipIsPublished(t) ? 'veröffentlicht' : 'Entwurf', sourcesLabel(t.tip_sources.length)].join(' · ')}
                  onPress={() => router.push(`/admin/inhalte/tipp/${t.id}` as Href)}
                  last={i === data.tips.length - 1}
                />
              ))}
            </Card>
          )}

          <H2>Warnleuchten</H2>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {data.lights.map((w, i) => (
              <ListRow
                key={w.code}
                label={lightDe(w)?.name ?? w.code}
                value={[SEVERITY[w.severity_code] ?? w.severity_code, sourcesLabel(w.warning_light_sources.length)].join(' · ')}
                onPress={() => router.push(`/admin/inhalte/warnleuchte/${w.code}` as Href)}
                last={i === data.lights.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
