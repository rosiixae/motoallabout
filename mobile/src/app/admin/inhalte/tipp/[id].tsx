import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, CONTENT_MAX_WIDTH, ErrorBox, Field, H2, Loading, Screen, Small } from '@/components/ui';
import { fetchSources, type Source } from '@/lib/admin/catalog';
import { errorText, parseNumberField, SourceLinks, UserFacingError } from '@/lib/admin/catalogEditors';
import {
  createTip,
  deleteTip,
  fetchAdminTip,
  fetchTipCategories,
  linkTipSource,
  setTipPublished,
  tipDe,
  tipIsPublished,
  unlinkTipSource,
  updateTip,
  type AdminTip,
} from '@/lib/admin/content';
import { Alert } from '@/lib/alert';
import { formatDate } from '@/lib/format';
import { useFocusData } from '@/lib/hooks';

const DIFFICULTY = [
  { value: 1, label: 'Anfänger' },
  { value: 2, label: 'Mittel' },
  { value: 3, label: 'Fortgeschritten' },
];

// Einen Tipp schreiben, veröffentlichen oder löschen (WS4, Paket 4.4).
// «neu» als ID legt einen neuen Tipp als Entwurf an.
export default function AdminTipScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'neu';
  const { data, error, loading, reload, setData } = useFocusData(async () => {
    const [tip, categories, sources] = await Promise.all([isNew ? Promise.resolve(null) : fetchAdminTip(id), fetchTipCategories(), fetchSources()]);
    return { tip, categories, sources };
  }, [id]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/admin/inhalte' as Href));

  return (
    <Screen title={isNew ? 'Neuer Tipp' : data?.tip ? (tipDe(data.tip)?.title ?? 'Tipp') : 'Tipp'} kicker="Inhalte" maxWidth={CONTENT_MAX_WIDTH} onBack={goBack}>
      {error ? <ErrorBox message={error} /> : null}
      {loading && !data ? (
        <Loading />
      ) : data ? (
        <TipForm
          key={data.tip?.id ?? 'neu'}
          tip={data.tip}
          categories={data.categories}
          sources={data.sources}
          onSaved={reload}
          onSourceCreated={(s) => setData((d) => (d ? { ...d, sources: [...d.sources, s] } : d))}
        />
      ) : null}
    </Screen>
  );
}

function TipForm({
  tip,
  categories,
  sources,
  onSaved,
  onSourceCreated,
}: {
  tip: AdminTip | null;
  categories: { code: string; name: string }[];
  sources: Source[];
  onSaved: () => Promise<void>;
  onSourceCreated: (s: Source) => void;
}) {
  const de = tip ? tipDe(tip) : null;
  const [title, setTitle] = useState(de?.title ?? '');
  const [summary, setSummary] = useState(de?.summary ?? '');
  const [body, setBody] = useState(de?.body_md ?? '');
  const [category, setCategory] = useState(tip?.category_code ?? categories[0]?.code ?? '');
  const [difficulty, setDifficulty] = useState<number | null>(tip?.difficulty ?? null);
  const [sort, setSort] = useState(String(tip?.sort_order ?? 0));
  const [busy, setBusy] = useState<'save' | 'publish' | 'delete' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  const linked = (tip?.tip_sources ?? []).map((l) => l.data_sources).filter((s): s is Source => !!s);
  const published = tip ? tipIsPublished(tip) : false;

  const values = () => {
    const sortN = parseNumberField(sort);
    if (!title.trim() || !body.trim()) throw new Error('Bitte Titel und Text ausfüllen.');
    if (sortN === null || Number.isNaN(sortN) || !Number.isInteger(sortN)) throw new Error('Reihenfolge bitte als ganze Zahl.');
    return { category_code: category, difficulty, sort_order: sortN, title: title.trim(), summary: summary.trim() || null, body_md: body.trim() };
  };

  const save = async () => {
    let v;
    try {
      v = values();
    } catch (e) {
      setFormError((e as Error).message);
      return;
    }
    setBusy('save');
    setFormError(null);
    try {
      if (tip) {
        await updateTip(tip.id, v);
        await onSaved();
        setSaved(true);
        setDirty(false);
      } else {
        const newId = await createTip(v);
        router.replace(`/admin/inhalte/tipp/${newId}` as Href);
      }
    } catch (e) {
      setFormError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const togglePublish = () => {
    if (!tip) return;
    if (!published && linked.length === 0) {
      setFormError('Veröffentlichen geht nur mit mindestens einer Quelle (unten verknüpfen).');
      return;
    }
    Alert.alert(
      published ? 'Tipp zurückziehen?' : 'Tipp veröffentlichen?',
      published ? 'Der Tipp verschwindet sofort aus der App und wird wieder zum Entwurf.' : 'Der Tipp erscheint sofort für alle in der App.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: published ? 'Zurückziehen' : 'Veröffentlichen',
          onPress: async () => {
            setBusy('publish');
            setFormError(null);
            try {
              await setTipPublished(tip.id, !published);
              await onSaved();
            } catch (e) {
              setFormError(errorText(e));
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  const remove = () => {
    if (!tip) return;
    Alert.alert('Tipp löschen?', 'Der Tipp wird endgültig gelöscht. Das lässt sich nicht rückgängig machen.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          setBusy('delete');
          try {
            await deleteTip(tip.id);
            router.replace('/admin/inhalte' as Href);
          } catch (e) {
            setFormError(errorText(e));
            setBusy(null);
          }
        },
      },
    ]);
  };

  return (
    <>
      {tip ? (
        <Small>
          {published ? `Veröffentlicht seit ${formatDate(new Date(tip.published_at!))}` : 'Entwurf, in der App nicht sichtbar'} · Adresse /tipp/{tip.slug}
        </Small>
      ) : (
        <Small>Neue Tipps starten als Entwurf.</Small>
      )}

      <Card style={{ gap: 12 }}>
        <Field label="Titel" value={title} onChangeText={(t) => { setTitle(t); setSaved(false); setDirty(true); }} />
        <Field label="Kurzfassung (optional)" value={summary} onChangeText={(t) => { setSummary(t); setSaved(false); setDirty(true); }} multiline />
        <Field
          label="Text"
          value={body}
          onChangeText={(t) => { setBody(t); setSaved(false); setDirty(true); }}
          multiline
          style={{ minHeight: 220, textAlignVertical: 'top', paddingVertical: 12 }}
          hint="Markdown: Leerzeile = neuer Absatz, «## » = Zwischentitel, «- » = Aufzählung."
        />
      </Card>

      <H2>Kategorie</H2>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {categories.map((c) => (
          <Chip key={c.code} label={c.name} selected={category === c.code} onPress={() => { setCategory(c.code); setSaved(false); setDirty(true); }} />
        ))}
      </View>

      <H2>Schwierigkeit</H2>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {DIFFICULTY.map((d) => (
          <Chip key={d.value} label={d.label} selected={difficulty === d.value} onPress={() => { setDifficulty(difficulty === d.value ? null : d.value); setSaved(false); setDirty(true); }} />
        ))}
      </View>
      <Field label="Reihenfolge" value={sort} onChangeText={(t) => { setSort(t); setSaved(false); setDirty(true); }} inputMode="numeric" hint="Kleinere Zahl = weiter oben in der Kategorie." />

      {formError ? <ErrorBox message={formError} /> : null}
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button label={tip ? 'Speichern' : 'Entwurf anlegen'} loading={busy === 'save'} disabled={busy !== null} onPress={() => void save()} />
        {tip ? (
          <Button
            label={published ? 'Zurückziehen' : 'Veröffentlichen'}
            variant="secondary"
            loading={busy === 'publish'}
            disabled={busy !== null || (!published && dirty)}
            onPress={togglePublish}
          />
        ) : null}
        {saved ? <Small>Gespeichert.</Small> : null}
        {tip && !published && dirty ? <Small>Zuerst speichern, dann veröffentlichen.</Small> : null}
      </View>

      {tip ? (
        <>
          <H2>Quellen</H2>
          <Card>
            <SourceLinks
              linked={linked}
              allSources={sources}
              onLink={async (sid) => {
                await linkTipSource(tip.id, sid);
                await onSaved();
              }}
              onUnlink={async (sid) => {
                if (published && linked.length <= 1) throw new UserFacingError('Ein veröffentlichter Tipp braucht mindestens eine Quelle. Zuerst zurückziehen oder eine andere Quelle verknüpfen.');
                await unlinkTipSource(tip.id, sid);
                await onSaved();
              }}
              onSourceCreated={onSourceCreated}
            />
          </Card>
          <Button label="Tipp löschen" variant="danger" icon="warnung" disabled={busy !== null} onPress={remove} />
        </>
      ) : (
        <Body muted>Quellen verknüpfst du nach dem Anlegen.</Body>
      )}
    </>
  );
}
