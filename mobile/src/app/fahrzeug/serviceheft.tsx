import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';

import { Body, Button, Card, ErrorBox, H2, Loading, Screen, Small } from '@/components/ui';
import { motorcycleTitle } from '@/lib/data';
import { formatDate, formatKm } from '@/lib/format';
import { useGarage } from '@/lib/garage';
import { friendlyError } from '@/lib/hooks';
import { exportPdf } from '@/lib/export/pdf';
import { buildServiceheftHtml, serviceheftFileName } from '@/lib/export/serviceheft';
import { useMaintenance } from '@/lib/useMaintenance';
import { colors, useTheme } from '@/theme/theme';

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  const { accent } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 }}>
      <View style={{ flexShrink: 1, gap: 2 }}>
        <Body style={{ fontWeight: '600' }}>{label}</Body>
        <Small>{hint}</Small>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: accent.accent, false: colors.track }}
      />
    </View>
  );
}

export default function Serviceheft() {
  const router = useRouter();
  const { current } = useGarage();
  const maintenance = useMaintenance(current);
  const [showCosts, setShowCosts] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!current) {
    return (
      <Screen title="Serviceheft" onBack={() => router.back()}>
        <Card>
          <Body muted>Leg zuerst ein Motorrad an.</Body>
          <Button label="Motorrad hinzufügen" icon="plus" onPress={() => router.push('/fahrzeug/neu')} />
        </Card>
      </Screen>
    );
  }

  const data = maintenance.data;
  const title = motorcycleTitle(current);
  const nextMfk = data?.statuses.find((s) => s.code === 'mfk')?.dueOn ?? null;

  async function create() {
    if (!current || !data) return;
    setError(null);
    setBusy(true);
    try {
      const createdOn = new Date();
      const html = buildServiceheftHtml({
        title: title.full,
        nickname: current.nickname,
        modelYear: current.model_year,
        firstRegistrationOn: current.first_registration_on,
        purchasedOn: current.purchased_on,
        currentKm: data.currentKm,
        nextInspectionOn: nextMfk,
        events: data.events,
        taskNames: Object.fromEntries(data.taskTypes.map((t) => [t.code, t.name_i18n.de ?? t.code])),
        createdOn,
        showCosts,
        showNotes,
      });
      await exportPdf(html, serviceheftFileName(title.full, createdOn));
    } catch (e) {
      setError(friendlyError(String(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Serviceheft" onBack={() => router.back()}>
      <Body muted>
        Alle eingetragenen Wartungen als PDF, zum Beispiel für den Verkauf oder für die Werkstatt.
      </Body>

      {maintenance.error ? <ErrorBox message={maintenance.error} /> : null}
      {!data && !maintenance.error ? <Loading /> : null}

      {data ? (
        <>
          <Card style={{ gap: 6 }}>
            <H2>{title.full}</H2>
            <Small>
              {data.events.length === 1 ? '1 Wartung' : `${data.events.length} Wartungen`}
              {data.currentKm ? ` · ${formatKm(data.currentKm)}` : ''}
              {nextMfk ? ` · nächste MFK ${formatDate(nextMfk)}` : ''}
            </Small>
            {data.events.length === 0 ? (
              <Small>Noch keine Wartungen eingetragen. Das Serviceheft enthält dann nur die Angaben zum Motorrad.</Small>
            ) : null}
          </Card>

          <Card style={{ gap: 8 }}>
            <H2>Was soll drinstehen?</H2>
            <Toggle label="Kosten" hint="Für einen Verkauf eher weglassen." value={showCosts} onChange={setShowCosts} />
            <Toggle label="Notizen" hint="Erscheinen genau so, wie du sie eingetragen hast. Vorher kurz durchlesen." value={showNotes} onChange={setShowNotes} />
          </Card>

          {error ? <ErrorBox message={error} /> : null}
          <Button label="PDF erstellen" icon="check" onPress={() => void create()} loading={busy} />
          <Small>
            {Platform.OS === 'web'
              ? 'Es öffnet sich der Druckdialog. Wähle dort «Als PDF sichern» bzw. «PDF speichern».'
              : 'Danach kannst du das PDF teilen, zum Beispiel per Mail oder in Dateien sichern.'}
          </Small>
          <Small>Das Serviceheft enthält deinen Namen und deine E-Mail-Adresse nicht.</Small>
        </>
      ) : null}
    </Screen>
  );
}
