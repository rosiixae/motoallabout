import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Body, Button, Card, Chip, ErrorBox, Loading, ProgressBar, Screen, Small } from '@/components/ui';
import { seasonChecklists, type Season } from '@/content/saison';
import { motorcycleDrive, motorcycleTitle } from '@/lib/data';
import { useGarage } from '@/lib/garage';
import { friendlyError, useFocusData } from '@/lib/hooks';
import { checklistProgress, itemsFor, seasonLabel, seasonYear, suggestedSeason } from '@/lib/saison';
import { getSeasonChecks, setSeasonCheck } from '@/lib/saisonData';
import { colors, useTheme } from '@/theme/theme';

export default function SaisonCheckliste() {
  const router = useRouter();
  const { accent } = useTheme();
  const params = useLocalSearchParams<{ art?: string }>();
  const { current } = useGarage();
  const [season, setSeason] = useState<Season>(
    params.art === 'winter' || params.art === 'spring' ? params.art : suggestedSeason(new Date()),
  );
  const year = seasonYear(season, new Date());
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data, error, loading, setData } = useFocusData(async () => {
    if (!current) return null;
    return new Set(await getSeasonChecks(current.id, season, year));
  }, [current?.id, season, year]);

  if (!current) {
    return (
      <Screen title="Saison-Checkliste" onBack={() => router.back()}>
        <Body muted>Leg zuerst ein Motorrad an.</Body>
      </Screen>
    );
  }

  const list = seasonChecklists[season];
  const items = itemsFor(season, motorcycleDrive(current));
  const checked = data ?? new Set<string>();
  const progress = checklistProgress(items, checked);
  const motorcycleId = current.id;

  async function toggle(key: string) {
    setSaveError(null);
    const next = new Set(checked);
    const isOn = !next.has(key);
    if (isOn) next.add(key);
    else next.delete(key);
    setData(next); // sofort anzeigen, dann speichern
    try {
      await setSeasonCheck(motorcycleId, season, year, key, isOn);
    } catch (e) {
      setData(checked);
      setSaveError(friendlyError(String(e)));
    }
  }

  return (
    <Screen title="Saison-Checkliste" onBack={() => router.back()}>
      <Body muted>{motorcycleTitle(current).full}</Body>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Einwintern" selected={season === 'winter'} onPress={() => setSeason('winter')} />
        <Chip label="Auswintern" selected={season === 'spring'} onPress={() => setSeason('spring')} />
      </View>

      <Card>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }} accessibilityRole="header">
          {seasonLabel(season, year)}
        </Text>
        <Body muted>{list.intro}</Body>
        <ProgressBar value={progress.total ? progress.done / progress.total : 0} color={progress.complete ? colors.success : undefined} />
        <Small>
          {progress.done} von {progress.total} Punkten erledigt
          {items.some((i) => i.optional) ? ' (freiwillige Punkte zählen nicht mit)' : ''}
        </Small>
      </Card>

      {error ? <ErrorBox message={error} /> : null}
      {saveError ? <ErrorBox message={saveError} /> : null}
      {loading && !data ? <Loading /> : null}

      {data ? (
        <Card style={{ padding: 0, gap: 0 }}>
          {items.map((item, index) => {
            const on = checked.has(item.key);
            return (
              <Pressable
                key={item.key}
                onPress={() => void toggle(item.key)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={item.title}
                accessibilityHint={item.hint}
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    minHeight: 56,
                  },
                  index < items.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null,
                  pressed ? { backgroundColor: colors.background } : null,
                ]}
              >
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    marginTop: 1,
                    borderWidth: 2,
                    borderColor: on ? accent.accent : colors.inputBorder,
                    backgroundColor: on ? accent.accent : colors.white,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {on ? <Icon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '600', color: on ? colors.muted : colors.text }}>
                    {item.title}
                    {item.optional ? <Text style={{ fontWeight: '400', color: colors.muted }}> · freiwillig</Text> : null}
                  </Text>
                  {item.hint ? <Small>{item.hint}</Small> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : null}

      {progress.complete ? (
        <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.successSoft }}>
          <Body style={{ fontWeight: '600' }}>Alles erledigt. Trag es als Wartung ein, dann weiss die App, dass {list.title} für dieses Jahr gemacht ist.</Body>
          <Button
            label={`${list.title} als erledigt eintragen`}
            icon="check"
            onPress={() => router.push({ pathname: '/wartung/neu', params: { task: list.taskCode } })}
          />
        </Card>
      ) : null}
    </Screen>
  );
}
