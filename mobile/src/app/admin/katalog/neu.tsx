import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, Field, H2, Loading, Screen, Small } from '@/components/ui';
import { catalogErrorText, createModelWithVariant, fetchCategories, fetchDriveTypes, fetchManufacturers } from '@/lib/admin/catalog';
import { useFocusData } from '@/lib/hooks';

function toYear(text: string): number | null {
  const n = Number(text.trim());
  return text.trim() && Number.isInteger(n) ? n : null;
}

// Neues Modell mit erster Variante anlegen (WS4, Paket 4.3).
// Aus «Fehlende Modelle» kommen Marke und Modell schon vorausgefüllt.
export default function AdminNewModel() {
  const params = useLocalSearchParams<{ marke?: string; modell?: string }>();
  const { data, error, loading } = useFocusData(async () => {
    const [manufacturers, categories, drives] = await Promise.all([fetchManufacturers(), fetchCategories(), fetchDriveTypes()]);
    return { manufacturers, categories, drives };
  });

  const [brand, setBrand] = useState(params.marke ?? '');
  const [name, setName] = useState(params.modell ?? '');
  const [category, setCategory] = useState<string | null>(null);
  const [drive, setDrive] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const existing = useMemo(
    () => data?.manufacturers.find((m) => m.name.toLowerCase() === brand.trim().toLowerCase()) ?? null,
    [data, brand],
  );
  const suggestions = useMemo(() => {
    const q = brand.trim().toLowerCase();
    if (!q || existing) return [];
    return (data?.manufacturers ?? []).filter((m) => m.name.toLowerCase().includes(q)).slice(0, 6);
  }, [data, brand, existing]);

  const missing = !brand.trim() ? 'Marke' : !name.trim() ? 'Modell' : !category ? 'Kategorie' : null;

  const save = async () => {
    if (missing) {
      setSaveError(`Bitte ${missing} angeben.`);
      return;
    }
    const from = toYear(yearFrom);
    const to = toYear(yearTo);
    if ((yearFrom.trim() && !from) || (yearTo.trim() && !to)) {
      setSaveError('Baujahre bitte als Zahl, z. B. 2021.');
      return;
    }
    setBusy(true);
    setSaveError(null);
    try {
      const id = await createModelWithVariant({
        manufacturerId: existing?.id ?? null,
        newManufacturer: existing ? null : brand.trim(),
        name,
        category_code: category!,
        drive_type_code: drive,
        label: label.trim() || null,
        year_from: from,
        year_to: to,
      });
      router.replace(`/admin/katalog/${id}` as Href);
    } catch (e) {
      setSaveError(catalogErrorText(e instanceof Error ? e.message : ''));
      setBusy(false);
    }
  };

  return (
    <Screen title="Neues Modell" kicker="Modellkatalog" maxWidth={CONTENT_MAX_WIDTH} onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/katalog' as Href))}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : (
        <>
          <Card>
            <Field label="Marke" value={brand} onChangeText={setBrand} placeholder="z. B. Yamaha" autoCorrect={false} hint={existing ? 'Marke ist schon im Katalog.' : brand.trim() ? 'Neue Marke wird angelegt.' : undefined} />
            {suggestions.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {suggestions.map((m) => (
                  <Chip key={m.id} label={m.name} selected={false} onPress={() => setBrand(m.name)} />
                ))}
              </View>
            ) : null}
            <Field label="Modell" value={name} onChangeText={setName} placeholder="z. B. MT-07" autoCorrect={false} />
          </Card>

          <H2>Kategorie</H2>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {data?.categories.map((c) => <Chip key={c.code} label={c.name} selected={category === c.code} onPress={() => setCategory(c.code)} />)}
          </View>

          <H2>Antrieb</H2>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {data?.drives.map((d) => (
              <Chip key={d.code} label={d.name} selected={drive === d.code} onPress={() => setDrive(drive === d.code ? null : d.code)} />
            ))}
          </View>

          <H2>Erste Variante</H2>
          <Card>
            <Field label="Bezeichnung (optional)" value={label} onChangeText={setLabel} placeholder="z. B. 2. Generation" />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Field label="Baujahr von" value={yearFrom} onChangeText={setYearFrom} inputMode="numeric" placeholder="2021" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="bis" value={yearTo} onChangeText={setYearTo} inputMode="numeric" placeholder="leer = heute" />
              </View>
            </View>
            <Small>Öl, Mengen und Intervalle erfasst du im nächsten Schritt. Neue Modelle starten mit Status «offen».</Small>
          </Card>

          {saveError ? <ErrorBox message={saveError} /> : null}
          <Button label="Modell anlegen" onPress={() => void save()} loading={busy} />
          <Body muted>Das Modell erscheint sofort in der Auswahl der App.</Body>
        </>
      )}
    </Screen>
  );
}
