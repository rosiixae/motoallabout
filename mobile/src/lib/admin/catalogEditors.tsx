// Eingabe-Bausteine für den Modellkatalog im Admin-Dashboard (WS4, Paket 4.3).

import { useMemo, useState } from 'react';
import { Linking, View } from 'react-native';

import { Body, Button, Card, Chip, ErrorBox, Field, H2, ListRow, Small } from '@/components/ui';
import {
  catalogErrorText,
  createInterval,
  createSource,
  deleteInterval,
  nextSourceCode,
  STATUS_LABEL,
  STATUS_ORDER,
  updateInterval,
  type CatalogInterval,
  type DataStatus,
  type Source,
} from '@/lib/admin/catalog';
import { Alert } from '@/lib/alert';
import { toIsoDate } from '@/lib/format';
import { parseInterval } from '@/lib/maintenance';

/** Fehler mit einem Text, der so der Admin-Person gezeigt werden darf. */
export class UserFacingError extends Error {}

export function errorText(e: unknown): string {
  if (e instanceof UserFacingError) return e.message;
  return catalogErrorText(e instanceof Error ? e.message : '');
}

/** Zahl aus einem Eingabefeld: leer → null, ungültig → NaN. */
export function parseNumberField(text: string): number | null {
  const t = text.trim().replace(/'/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export function StatusChips({ value, onChange }: { value: DataStatus; onChange: (s: DataStatus) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Small>Status</Small>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {STATUS_ORDER.map((s) => (
          <Chip key={s} label={STATUS_LABEL[s]} selected={value === s} onPress={() => onChange(s)} />
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------
// Quellen: verknüpfte anzeigen, vorhandene suchen und verknüpfen, neue anlegen
// ---------------------------------------------------------------------
export function SourceLinks({
  linked,
  allSources,
  onLink,
  onUnlink,
  onSourceCreated,
}: {
  linked: Source[];
  allSources: Source[];
  onLink: (sourceId: string) => Promise<void>;
  onUnlink: (sourceId: string) => Promise<void>;
  onSourceCreated: (s: Source) => void;
}) {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkedIds = new Set(linked.map((s) => s.id));
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return allSources
      .filter((s) => !linkedIds.has(s.id) && `${s.code} ${s.title ?? ''} ${s.url ?? ''}`.toLowerCase().includes(q))
      .slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, allSources, linked]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const create = () => {
    if (!title.trim() || !/^https?:\/\//i.test(url.trim())) {
      setError('Bitte Titel und einen Link mit https:// angeben.');
      return;
    }
    void run(async () => {
      const s = await createSource({ code: (code.trim() || nextSourceCode(allSources)).toUpperCase(), title: title.trim(), url: url.trim(), accessed_on: toIsoDate(new Date()) });
      onSourceCreated(s);
      await onLink(s.id);
      setTitle('');
      setUrl('');
      setCode('');
      setCreating(false);
    });
  };

  return (
    <View style={{ gap: 8 }}>
      {linked.length === 0 ? <Small>Noch keine Quelle verknüpft.</Small> : null}
      {linked.map((s) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Body>
              {s.code}: {s.title ?? s.url ?? ''}
            </Body>
            {s.url ? <Small>{s.url}</Small> : null}
          </View>
          {s.url ? <Button label="Öffnen" variant="ghost" onPress={() => void Linking.openURL(s.url!)} /> : null}
          <Button label="Entfernen" variant="ghost" disabled={busy} onPress={() => void run(() => onUnlink(s.id))} />
        </View>
      ))}
      {error ? <ErrorBox message={error} /> : null}
      {!adding ? (
        <Button label="Quelle verknüpfen" variant="ghost" icon="plus" onPress={() => setAdding(true)} />
      ) : (
        <View style={{ gap: 8 }}>
          <Field label="Quelle suchen" placeholder="Code, Titel oder Link" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} />
          {matches.map((s) => (
            <ListRow key={s.id} label={s.code} value={s.title ?? s.url ?? ''} onPress={() => void run(async () => { await onLink(s.id); setSearch(''); })} />
          ))}
          {search.trim() && matches.length === 0 ? <Small>Keine passende Quelle.</Small> : null}
          {!creating ? (
            <Button label="Neue Quelle anlegen" variant="ghost" onPress={() => setCreating(true)} />
          ) : (
            <Card style={{ gap: 10 }}>
              <Field label="Titel" value={title} onChangeText={setTitle} placeholder="z. B. Yamaha Bedienungsanleitung MT-07 (2021)" />
              <Field label="Link" value={url} onChangeText={setUrl} placeholder="https://…" autoCapitalize="none" autoCorrect={false} inputMode="url" />
              <Field label="Code (optional)" value={code} onChangeText={setCode} placeholder={nextSourceCode(allSources)} autoCapitalize="characters" hint="Leer lassen für den nächsten freien Code." />
              <Button label="Quelle speichern und verknüpfen" loading={busy} onPress={create} />
            </Card>
          )}
          <Button label="Fertig" variant="ghost" onPress={() => { setAdding(false); setCreating(false); setSearch(''); }} />
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------
// Ein Intervall bearbeiten oder neu anlegen
// ---------------------------------------------------------------------
function monthsOf(period: string | null): string {
  const iv = parseInterval(period);
  if (!iv) return '';
  const months = iv.years * 12 + iv.months + Math.round(iv.days / 30.44);
  return months ? String(months) : '';
}

export function IntervalEditor({
  variantId,
  taskType,
  taskName,
  interval,
  allSources,
  onSaved,
  onCancel,
  onLinkSource,
  onUnlinkSource,
  onSourceCreated,
}: {
  variantId: string;
  taskType: string;
  taskName: string;
  interval: CatalogInterval | null;
  allSources: Source[];
  onSaved: () => Promise<void> | void;
  onCancel?: () => void;
  onLinkSource: (intervalId: string, sourceId: string) => Promise<void>;
  onUnlinkSource: (intervalId: string, sourceId: string) => Promise<void>;
  onSourceCreated: (s: Source) => void;
}) {
  const [km, setKm] = useState(interval?.interval_km ? String(interval.interval_km) : '');
  const [months, setMonths] = useState(monthsOf(interval?.interval_period ?? null));
  const [firstKm, setFirstKm] = useState(interval?.first_at_km ? String(interval.first_at_km) : '');
  const [notes, setNotes] = useState(interval?.notes ?? '');
  const [status, setStatus] = useState<DataStatus>(interval?.data_status_code ?? 'open');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const linked = (interval?.model_maintenance_interval_sources ?? []).map((l) => l.data_sources).filter((s): s is Source => !!s);
  const hasDays = !!interval?.interval_period && (parseInterval(interval.interval_period)?.days ?? 0) % 30 !== 0;

  const save = async () => {
    const vKm = parseNumberField(km);
    const vMonths = parseNumberField(months);
    const vFirst = parseNumberField(firstKm);
    if ([vKm, vMonths, vFirst].some((v) => v !== null && (!Number.isInteger(v) || v <= 0))) {
      setError('Kilometer und Monate bitte als ganze Zahl grösser als 0.');
      return;
    }
    if (vKm === null && vMonths === null) {
      setError('Bitte Kilometer oder Monate angeben (was zuerst eintritt, gilt).');
      return;
    }
    if (status === 'verified' && linked.length === 0 && interval) {
      setError('«geprüft» geht nur mit mindestens einer Quelle.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const values = { interval_km: vKm, interval_months: vMonths, first_at_km: vFirst, data_status_code: status, notes: notes.trim() || null };
      if (interval) await updateInterval(interval.id, values);
      else await createInterval(variantId, taskType, { ...values, data_status_code: status === 'verified' ? 'to_check' : status });
      setSaved(true);
      await onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!interval) return;
    Alert.alert('Intervall löschen?', `«${taskName}» wird für diese Variante entfernt. Die App nutzt dann den Standardwert, falls es einen gibt.`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteInterval(interval.id);
            await onSaved();
          } catch (e) {
            setError(errorText(e));
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Card style={{ gap: 12 }}>
      <H2>{taskName}</H2>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field label="alle … km" value={km} onChangeText={(t) => { setKm(t); setSaved(false); }} inputMode="numeric" />
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field label="alle … Monate" value={months} onChangeText={(t) => { setMonths(t); setSaved(false); }} inputMode="numeric" />
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field label="erstmals bei … km" value={firstKm} onChangeText={(t) => { setFirstKm(t); setSaved(false); }} inputMode="numeric" hint="z. B. Einfahrservice" />
        </View>
      </View>
      {hasDays ? <Small>Gespeichert ist «{interval?.interval_period}». Beim Speichern wird auf ganze Monate gerundet.</Small> : null}
      <Field label="Notiz" value={notes} onChangeText={(t) => { setNotes(t); setSaved(false); }} multiline />
      <StatusChips value={status} onChange={(s) => { setStatus(s); setSaved(false); }} />
      {interval ? (
        <View style={{ gap: 6 }}>
          <Small>Quellen</Small>
          <SourceLinks
            linked={linked}
            allSources={allSources}
            onLink={(id) => onLinkSource(interval.id, id)}
            onUnlink={(id) => onUnlinkSource(interval.id, id)}
            onSourceCreated={onSourceCreated}
          />
        </View>
      ) : (
        <Small>Quellen kannst du nach dem Speichern verknüpfen. Neue Intervalle starten höchstens mit «prüfen».</Small>
      )}
      {error ? <ErrorBox message={error} /> : null}
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button label={interval ? 'Speichern' : 'Intervall anlegen'} onPress={() => void save()} loading={busy} />
        {interval ? <Button label="Löschen" variant="danger" onPress={remove} disabled={busy} /> : null}
        {onCancel ? <Button label="Abbrechen" variant="ghost" onPress={onCancel} /> : null}
        {saved ? <Small>Gespeichert.</Small> : null}
      </View>
    </Card>
  );
}
