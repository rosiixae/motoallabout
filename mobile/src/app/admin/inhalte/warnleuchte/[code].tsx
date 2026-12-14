import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, Field, H2, Loading, Screen, Small } from '@/components/ui';
import { fetchSources, type Source } from '@/lib/admin/catalog';
import { errorText, SourceLinks, UserFacingError } from '@/lib/admin/catalogEditors';
import {
  fetchAdminWarningLight,
  fetchSeverities,
  lightDe,
  linkWarningLightSource,
  unlinkWarningLightSource,
  updateWarningLight,
  type AdminWarningLight,
} from '@/lib/admin/content';
import { useFocusData } from '@/lib/hooks';

// Eine Warnleuchte bearbeiten (WS4, Paket 4.4).
export default function AdminWarningLightScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { data, error, loading, reload, setData } = useFocusData(async () => {
    const [light, severities, sources] = await Promise.all([fetchAdminWarningLight(code), fetchSeverities(), fetchSources()]);
    return { light, severities, sources };
  }, [code]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/admin/inhalte' as Href));
  const title = data ? (lightDe(data.light)?.name ?? data.light.code) : 'Warnleuchte';

  return (
    <Screen title={title} kicker="Warnleuchten" maxWidth={CONTENT_MAX_WIDTH} onBack={goBack}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : data ? (
        <>
          <LightForm key={data.light.code} light={data.light} severities={data.severities} sourceCount={data.light.warning_light_sources.length} onSaved={reload} />
          <H2>Quellen</H2>
          <Card>
            <SourceLinks
              linked={data.light.warning_light_sources.map((l) => l.data_sources).filter((s): s is Source => !!s)}
              allSources={data.sources}
              onLink={async (sid) => {
                await linkWarningLightSource(data.light.code, sid);
                await reload();
              }}
              onUnlink={async (sid) => {
                if (data.light.warning_light_sources.length <= 1) {
                  throw new UserFacingError('Eine Warnleuchte braucht mindestens eine Quelle. Zuerst eine andere Quelle verknüpfen.');
                }
                await unlinkWarningLightSource(data.light.code, sid);
                await reload();
              }}
              onSourceCreated={(s) => setData((d) => (d ? { ...d, sources: [...d.sources, s] } : d))}
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function LightForm({
  light,
  severities,
  sourceCount,
  onSaved,
}: {
  light: AdminWarningLight;
  severities: { code: string; name: string }[];
  sourceCount: number;
  onSaved: () => Promise<void>;
}) {
  const de = lightDe(light);
  const [name, setName] = useState(de?.name ?? '');
  const [aliases, setAliases] = useState(de?.aliases ?? '');
  const [meaning, setMeaning] = useState(de?.meaning ?? '');
  const [action, setAction] = useState(de?.action ?? '');
  const [colors, setColors] = useState(light.colors ?? '');
  const [severity, setSeverity] = useState(light.severity_code);
  const [standard, setStandard] = useState(light.is_standardized);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setSaved(false);
  };

  const save = async () => {
    if (!name.trim() || !meaning.trim() || !action.trim()) {
      setFormError('Bitte Name, Bedeutung und «Was tun?» ausfüllen.');
      return;
    }
    if (sourceCount === 0) {
      setFormError('Speichern geht nur mit mindestens einer Quelle (unten verknüpfen). Warnleuchten-Texte sind sicherheitsrelevant und sofort live.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await updateWarningLight(light.code, {
        severity_code: severity,
        colors: colors.trim() || null,
        is_standardized: standard,
        name: name.trim(),
        aliases: aliases.trim() || null,
        meaning: meaning.trim(),
        action: action.trim(),
      });
      await onSaved();
      setSaved(true);
    } catch (e) {
      setFormError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Small>Änderungen sind nach dem Speichern sofort in der App sichtbar. Speichern geht nur mit mindestens einer Quelle.</Small>
      <Card style={{ gap: 12 }}>
        <Field label="Name" value={name} onChangeText={touch(setName)} />
        <Field label="Andere Namen (optional)" value={aliases} onChangeText={touch(setAliases)} />
        <Field label="Bedeutung" value={meaning} onChangeText={touch(setMeaning)} multiline style={{ minHeight: 90, textAlignVertical: 'top', paddingVertical: 12 }} />
        <Field label="Was tun?" value={action} onChangeText={touch(setAction)} multiline style={{ minHeight: 90, textAlignVertical: 'top', paddingVertical: 12 }} />
        <Field label="Farben (optional)" value={colors} onChangeText={touch(setColors)} placeholder="z. B. rot oder gelb" />
      </Card>
      <H2>Dringlichkeit</H2>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {severities.map((s) => (
          <Chip key={s.code} label={s.name} selected={severity === s.code} onPress={() => touch(setSeverity)(s.code)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label="Genormtes Symbol (ISO 2575)" selected={standard} onPress={() => touch(setStandard)(!standard)} />
      </View>
      {formError ? <ErrorBox message={formError} /> : null}
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Button label="Speichern" loading={busy} onPress={() => void save()} />
        {saved ? <Small>Gespeichert.</Small> : null}
      </View>
    </>
  );
}
