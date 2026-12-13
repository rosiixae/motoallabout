import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Body, Button, Card, Chip, ErrorBox, Loading, ProgressBar, Screen, Small } from '@/components/ui';
import { seasonChecklists, type Season } from '@/content/saison';
import { getMaintenanceEvents, lastDoneByTask, motorcycleDrive, motorcycleTitle } from '@/lib/data';
import { formatDate } from '@/lib/format';
import { useGarage } from '@/lib/garage';
import { friendlyError } from '@/lib/hooks';
import { checklistProgress, itemsFor, seasonLabel, seasonStart, seasonYear, suggestedSeason } from '@/lib/saison';
import { getSeasonChecks, setSeasonCheck } from '@/lib/saisonData';
import { colors, useTheme } from '@/theme/theme';

type Loaded = { checked: Set<string>; doneOn: string | null };

export default function SaisonCheckliste() {
  const router = useRouter();
  const { accent } = useTheme();
  const params = useLocalSearchParams<{ art?: string }>();
  const { current } = useGarage();
  const [season, setSeason] = useState<Season>(
    params.art === 'winter' || params.art === 'spring' ? params.art : suggestedSeason(new Date()),
  );
  const year = seasonYear(season, new Date());
  const motorcycleId = current?.id ?? null;
  // Abgehakte Punkte pro Motorrad, Saison und Jahr getrennt. So kann beim
  // Umschalten nie ein Haken der anderen Liste angezeigt oder gespeichert werden.
  const storeKey = `${motorcycleId}:${season}:${year}`;
  const [store, setStore] = useState<Record<string, Loaded>>({});
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!motorcycleId) return;
      let active = true;
      setError(null);
      const taskCode = seasonChecklists[season].taskCode;
      Promise.all([getSeasonChecks(motorcycleId, season, year), getMaintenanceEvents(motorcycleId)])
        .then(([keys, events]) => {
          if (!active) return;
          const last = lastDoneByTask(events)[taskCode] ?? null;
          const doneOn = last && last >= seasonStart(season, year) ? last : null;
          setStore((s) => ({ ...s, [storeKey]: { checked: new Set(keys), doneOn } }));
        })
        .catch((e) => {
          if (active) setError(friendlyError(String(e)));
        });
      return () => {
        active = false;
      };
    }, [motorcycleId, season, year, storeKey]),
  );

  if (!current || !motorcycleId) {
    return (
      <Screen title="Saison-Checkliste" onBack={() => router.back()}>
        <Card>
          <Body muted>Leg zuerst ein Motorrad an.</Body>
          <Button label="Motorrad hinzufügen" icon="plus" onPress={() => router.push('/fahrzeug/neu')} />
        </Card>
      </Screen>
    );
  }

  const list = seasonChecklists[season];
  const items = itemsFor(season, motorcycleDrive(current));
  const loaded = store[storeKey];
  const checked = loaded?.checked ?? new Set<string>();
  const progress = checklistProgress(items, checked);

  function update(key: string, itemKey: string, on: boolean) {
    setStore((s) => {
      const entry = s[key];
      if (!entry) return s;
      const next = new Set(entry.checked);
      if (on) next.add(itemKey);
      else next.delete(itemKey);
      return { ...s, [key]: { ...entry, checked: next } };
    });
  }

  async function toggle(itemKey: string) {
    if (!loaded || !motorcycleId) return;
    const key = storeKey;
    const on = !loaded.checked.has(itemKey);
    setError(null);
    update(key, itemKey, on); // sofort anzeigen, dann speichern
    try {
      await setSeasonCheck(motorcycleId, season, year, itemKey, on);
    } catch (e) {
      update(key, itemKey, !on); // nur diesen Punkt zurücksetzen
      setError(friendlyError(String(e)));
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
      {!loaded && !error ? <Loading /> : null}

      {loaded ? (
        <Card style={{ padding: 0, gap: 0 }}>
          {items.map((item, index) => {
            const on = checked.has(item.key);
            return (
              <Pressable
                key={`${season}-${item.key}`}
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

      {loaded?.doneOn ? (
        <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.successSoft }}>
          <Body style={{ fontWeight: '600' }}>
            {list.title} ist für diese Saison bereits eingetragen (am {formatDate(loaded.doneOn)}).
          </Body>
        </Card>
      ) : loaded && progress.complete ? (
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
