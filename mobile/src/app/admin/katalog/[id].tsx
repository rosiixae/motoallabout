import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, Field, H2, Loading, Screen, Small } from '@/components/ui';
import {
  fetchCatalogVariant,
  fetchSources,
  fetchTaskTypes,
  linkIntervalSource,
  linkVariantSource,
  setIntervalStatus,
  unlinkIntervalSource,
  unlinkVariantSource,
  updateModel,
  updateVariant,
  variantSub,
  variantTitle,
  type CatalogVariant,
  type DataStatus,
  type Source,
} from '@/lib/admin/catalog';
import { errorText, IntervalEditor, parseNumberField, SourceLinks, StatusChips } from '@/lib/admin/catalogEditors';
import { formatDate } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

// Eine Modell-Variante mit Intervallen und Quellen bearbeiten (WS4, Paket 4.3).
export default function AdminCatalogVariant() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload, setData } = useFocusData(async () => {
    const [variant, taskTypes, sources] = await Promise.all([fetchCatalogVariant(id), fetchTaskTypes(), fetchSources()]);
    return { variant, taskTypes, sources };
  }, [id]);
  const [newTask, setNewTask] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const v = data?.variant ?? null;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/admin/katalog' as Href));

  const addSource = (s: Source) => setData((d) => (d ? { ...d, sources: [...d.sources, s] } : d));
  const taskName = (code: string) => data?.taskTypes.find((t) => t.code === code)?.name ?? code;

  const missingTasks = useMemo(() => {
    if (!data || !v) return [];
    const have = new Set(v.model_maintenance_intervals.map((i) => i.task_type_code));
    const drive = v.models?.drive_type_code ?? null;
    return data.taskTypes.filter((t) => !have.has(t.code) && (!t.drive_type_code || !drive || t.drive_type_code === drive));
  }, [data, v]);

  const intervals = useMemo(() => {
    if (!data || !v) return [];
    const order = new Map(data.taskTypes.map((t, i) => [t.code, i]));
    return [...v.model_maintenance_intervals].sort((a, b) => (order.get(a.task_type_code) ?? 99) - (order.get(b.task_type_code) ?? 99));
  }, [data, v]);

  return (
    <Screen title={v ? variantTitle(v) : 'Modell'} kicker="Modellkatalog" maxWidth={CONTENT_MAX_WIDTH} onBack={goBack}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !v ? (
        <Loading />
      ) : v && data ? (
        <>
          <Small>
            {[variantSub(v), `zuletzt geändert ${formatDate(new Date(v.updated_at))}`].filter(Boolean).join(' · ')}
          </Small>

          {notice ? (
            <Card style={{ gap: 8 }}>
              <View accessibilityRole="alert" accessibilityLiveRegion="polite"><Body>{notice}</Body></View>
              <Button label="OK" variant="ghost" onPress={() => setNotice(null)} />
            </Card>
          ) : null}
          <ModelCard variant={v} onSaved={reload} />
          <VariantCard variant={v} onSaved={reload} />

          <H2>Quellen für Öl und Mengen</H2>
          <Card>
            <SourceLinks
              linked={v.model_variant_sources.map((l) => l.data_sources).filter((s): s is Source => !!s)}
              allSources={data.sources}
              onLink={async (sid) => {
                await linkVariantSource(v.id, sid);
                await reload();
              }}
              onUnlink={async (sid) => {
                await unlinkVariantSource(v.id, sid);
                // Quellenpflicht: ohne Quelle kann «geprüft» nicht bleiben
                if (v.data_status_code === 'verified' && v.model_variant_sources.length <= 1) {
                  await updateVariant(v.id, { data_status_code: 'to_check' });
                  setNotice('Die letzte Quelle der Variante ist entfernt. Der Status steht darum wieder auf «prüfen».');
                }
                await reload();
              }}
              onSourceCreated={addSource}
            />
          </Card>

          <H2>Wartungsintervalle</H2>
          <Small>Was zuerst eintritt (Kilometer oder Monate), gilt. Fehlt ein Intervall, nimmt die App den Standardwert der Wartungsart.</Small>
          {intervals.length === 0 ? <Body muted>Noch keine Intervalle.</Body> : null}
          {intervals.map((iv) => (
            <IntervalEditor
              key={iv.id}
              variantId={v.id}
              taskType={iv.task_type_code}
              taskName={taskName(iv.task_type_code)}
              interval={iv}
              allSources={data.sources}
              onSaved={reload}
              onLinkSource={async (iid, sid) => {
                await linkIntervalSource(iid, sid);
                await reload();
              }}
              onUnlinkSource={async (iid, sid) => {
                await unlinkIntervalSource(iid, sid);
                // Quellenpflicht: ohne Quelle kann «geprüft» nicht bleiben
                if (iv.data_status_code === 'verified' && iv.model_maintenance_interval_sources.length <= 1) {
                  await setIntervalStatus(iid, 'to_check');
                  setNotice(`Die letzte Quelle von «${taskName(iv.task_type_code)}» ist entfernt. Der Status steht darum wieder auf «prüfen».`);
                }
                await reload();
              }}
              onSourceCreated={addSource}
            />
          ))}

          {newTask ? (
            <IntervalEditor
              variantId={v.id}
              taskType={newTask}
              taskName={taskName(newTask)}
              interval={null}
              allSources={data.sources}
              onSaved={async () => {
                setNewTask(null);
                await reload();
              }}
              onCancel={() => setNewTask(null)}
              onLinkSource={async () => undefined}
              onUnlinkSource={async () => undefined}
              onSourceCreated={addSource}
            />
          ) : missingTasks.length > 0 ? (
            <Card>
              <Small>Intervall hinzufügen</Small>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {missingTasks.map((t) => (
                  <Chip key={t.code} label={t.name} selected={false} onPress={() => setNewTask(t.code)} />
                ))}
              </View>
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function ModelCard({ variant, onSaved }: { variant: CatalogVariant; onSaved: () => Promise<void> }) {
  const model = variant.models;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!model) return null;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      await updateModel(model.id, { is_active: !model.is_active });
      await onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 10 }}>
      <Body>
        {model.is_active ? 'Das Modell ist in der Auswahl der App sichtbar.' : 'Das Modell ist in der Auswahl der App ausgeblendet.'}
      </Body>
      {error ? <ErrorBox message={error} /> : null}
      <Button label={model.is_active ? 'In der App ausblenden' : 'In der App anzeigen'} variant="secondary" loading={busy} onPress={() => void toggle()} />
    </Card>
  );
}

function VariantCard({ variant, onSaved }: { variant: CatalogVariant; onSaved: () => Promise<void> }) {
  const [label, setLabel] = useState(variant.label ?? '');
  const [yearFrom, setYearFrom] = useState(variant.year_from ? String(variant.year_from) : '');
  const [yearTo, setYearTo] = useState(variant.year_to ? String(variant.year_to) : '');
  const [cc, setCc] = useState(variant.engine_cc ? String(variant.engine_cc) : '');
  const [oilSpec, setOilSpec] = useState(variant.oil_spec ?? '');
  const [oilL, setOilL] = useState(variant.oil_capacity_with_filter_l ? String(variant.oil_capacity_with_filter_l) : '');
  const [notes, setNotes] = useState(variant.notes ?? '');
  const [status, setStatus] = useState<DataStatus>(variant.data_status_code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => setSaved(false), [label, yearFrom, yearTo, cc, oilSpec, oilL, notes, status]);

  const save = async () => {
    const nums = [parseNumberField(yearFrom), parseNumberField(yearTo), parseNumberField(cc), parseNumberField(oilL)];
    if (nums.some((n) => n !== null && (Number.isNaN(n) || n <= 0))) {
      setError('Baujahr, Hubraum und Ölmenge bitte als Zahl.');
      return;
    }
    if (status === 'verified' && variant.model_variant_sources.length === 0) {
      setError('«geprüft» geht nur mit mindestens einer Quelle (unten verknüpfen).');
      return;
    }
    const [yf, yt, ccN, oil] = nums;
    setBusy(true);
    setError(null);
    try {
      await updateVariant(variant.id, {
        label: label.trim() || null,
        year_from: yf,
        year_to: yt,
        engine_cc: ccN === null ? null : Math.round(ccN),
        oil_spec: oilSpec.trim() || null,
        oil_capacity_with_filter_l: oil,
        notes: notes.trim() || null,
        data_status_code: status,
      });
      await onSaved();
      setSaved(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <H2>Variante</H2>
      <Field label="Bezeichnung" value={label} onChangeText={setLabel} placeholder="z. B. 2. Generation" />
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 120 }}>
          <Field label="Baujahr von" value={yearFrom} onChangeText={setYearFrom} inputMode="numeric" />
        </View>
        <View style={{ flex: 1, minWidth: 120 }}>
          <Field label="bis" value={yearTo} onChangeText={setYearTo} inputMode="numeric" placeholder="heute" />
        </View>
        <View style={{ flex: 1, minWidth: 120 }}>
          <Field label="Hubraum (cm³)" value={cc} onChangeText={setCc} inputMode="numeric" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 2, minWidth: 200 }}>
          <Field label="Öl" value={oilSpec} onChangeText={setOilSpec} placeholder="z. B. 10W-40, JASO MA2" />
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field label="Ölmenge mit Filter (Liter)" value={oilL} onChangeText={setOilL} inputMode="decimal" />
        </View>
      </View>
      <Field label="Notiz" value={notes} onChangeText={setNotes} multiline />
      <StatusChips value={status} onChange={setStatus} />
      {error ? <ErrorBox message={error} /> : null}
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Button label="Variante speichern" loading={busy} onPress={() => void save()} />
        {saved ? <Small>Gespeichert.</Small> : null}
      </View>
    </Card>
  );
}
