import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Switch, Text, View } from 'react-native';

import { Body, Button, Card, Checkbox, ErrorBox, Field, H2, Loading, ProgressBar, Screen, Small } from '@/components/ui';
import { TERMS_VERSION, useAuth } from '@/lib/auth';
import { addOdometerReading, getCurrentKm, getProfile, motorcycleTitle, updateNotificationPreferences, updateProfile } from '@/lib/data';
import { useGarage } from '@/lib/garage';
import { friendlyError } from '@/lib/hooks';
import { ensurePermission, setWeeklyKmReminder } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';
import { track } from '@/lib/track';
import type { Profile } from '@/lib/types';
import { colors, useTheme } from '@/theme/theme';

/**
 * Einführung nach der ersten Anmeldung (und Sammelstelle nach jedem Login):
 * - Fehlt die Zustimmung oder gilt sie für eine ältere Fassung (TERMS_VERSION), wird sie zuerst eingeholt.
 * - Ist die Einführung schon erledigt, geht es direkt weiter zu Home.
 * - Sonst: Name → erstes Motorrad → km-Stand → Erinnerungen. Alles überspringbar.
 */
type Step = 'terms' | 'name' | 'bike' | 'km' | 'reminders';

function termsOk(p: Profile): boolean {
  return !!p.terms_accepted_at && p.terms_version === TERMS_VERSION;
}

export default function Onboarding() {
  const { userId } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!userId) return;
    setError(null);
    getProfile(userId)
      .then((p) => setProfile(p ?? ({ id: userId } as Profile)))
      .catch((e: unknown) => setError(e instanceof Error ? friendlyError(e.message) : 'Laden hat nicht geklappt.'));
  }, [userId]);

  useEffect(load, [load]);

  if (error) {
    return (
      <Screen title="Willkommen">
        <ErrorBox message={error} />
        <Button label="Nochmals versuchen" onPress={load} />
      </Screen>
    );
  }
  if (!profile || !userId) return <Loading />;
  if (termsOk(profile) && profile.onboarding_completed_at) return <Redirect href="/home" />;
  return (
    <Wizard
      userId={userId}
      profile={profile}
      onTermsAccepted={() => setProfile({ ...profile, terms_accepted_at: new Date().toISOString(), terms_version: TERMS_VERSION })}
    />
  );
}

function Wizard({ userId, profile, onTermsAccepted }: { userId: string; profile: Profile; onTermsAccepted: () => void }) {
  const router = useRouter();
  // Schritte einmal beim Start festlegen (nicht neu berechnen, wenn die Zustimmung gespeichert ist).
  const [steps] = useState<Step[]>(() => [
    ...(termsOk(profile) ? [] : (['terms'] as Step[])),
    ...(profile.onboarding_completed_at ? [] : (['name', 'bike', 'km', 'reminders'] as Step[])),
  ]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const step = steps[Math.min(index, steps.length - 1)];

  async function finish(skipped: boolean) {
    setError(null);
    setBusy(true);
    try {
      if (!profile.onboarding_completed_at) {
        await updateProfile(userId, { onboarding_completed_at: new Date().toISOString() });
        track('onboarding_completed', { skipped, steps_done: index });
      }
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? friendlyError(e.message) : 'Speichern hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  }

  function next() {
    setError(null);
    if (index + 1 >= steps.length) void finish(false);
    else setIndex(index + 1);
  }

  // Schritt ausführen; bei Fehler bleibt man auf dem Schritt.
  async function run(action: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      next();
    } catch (e) {
      setError(e instanceof Error ? friendlyError(e.message) : 'Speichern hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  }

  const onboardingSteps = steps.filter((s) => s !== 'terms');
  const position = (onboardingSteps as Step[]).indexOf(step);
  const progress = position < 0 ? null : (position + 1) / onboardingSteps.length;
  const canSkipAll = step !== 'terms';

  return (
    <Screen
      kicker={progress !== null ? `Schritt ${position + 1} von ${onboardingSteps.length}` : undefined}
      title={step === 'terms' ? 'Kurz zustimmen' : 'Willkommen'}
      right={canSkipAll ? <Button label="Überspringen" variant="ghost" onPress={() => void finish(true)} disabled={busy} /> : undefined}
    >
      {progress !== null ? <ProgressBar value={progress} /> : null}
      {step === 'terms' ? (
        <TermsStep busy={busy} onAccept={() => run(async () => {
          const { error: err } = await supabase.rpc('accept_terms', { p_version: TERMS_VERSION });
          if (err) throw new Error(err.message);
          onTermsAccepted();
        })} />
      ) : step === 'name' ? (
        <NameStep initial={profile.display_name ?? ''} busy={busy} onNext={(name) => run(() => updateProfile(userId, { display_name: name || null }))} onSkip={next} />
      ) : step === 'bike' ? (
        <BikeStep onNext={next} />
      ) : step === 'km' ? (
        <KmStep busy={busy} onSave={(motorcycleId, km) => run(() => addOdometerReading(motorcycleId, km))} onSkip={next} />
      ) : (
        <RemindersStep
          busy={busy}
          onSave={(prefs) =>
            run(async () => {
              await updateNotificationPreferences(userId, { maintenance_reminders: prefs.maintenance, seasonal_reminders: prefs.seasonal });
              if (Platform.OS !== 'web') {
                if (prefs.maintenance || prefs.seasonal || prefs.weeklyKm) await ensurePermission();
                await setWeeklyKmReminder(prefs.weeklyKm);
              }
            })
          }
        />
      )}
      {error ? <ErrorBox message={error} /> : null}
    </Screen>
  );
}

function LinkText({ label, path }: { label: string; path: '/nutzungsbedingungen' | '/datenschutz' }) {
  const { accent } = useTheme();
  const router = useRouter();
  return (
    <Text
      style={{ color: accent.accent, fontWeight: '600' }}
      accessibilityRole="link"
      onPress={(e) => {
        e.stopPropagation();
        router.push(path);
      }}
    >
      {label}
    </Text>
  );
}

function TermsStep({ busy, onAccept }: { busy: boolean; onAccept: () => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <>
      <Card>
        <Body>Damit du MotoAllAbout weiter nutzen kannst, brauchen wir deine Zustimmung zur aktuellen Fassung.</Body>
        <Checkbox checked={checked} onChange={setChecked} label="Ich stimme den Nutzungsbedingungen und der Datenschutzerklärung zu">
          <Body>
            Ich stimme den <LinkText label="Nutzungsbedingungen" path="/nutzungsbedingungen" /> und der{' '}
            <LinkText label="Datenschutzerklärung" path="/datenschutz" /> zu.
          </Body>
        </Checkbox>
      </Card>
      <Button label="Weiter" onPress={onAccept} loading={busy} disabled={!checked} />
    </>
  );
}

function NameStep({ initial, busy, onNext, onSkip }: { initial: string; busy: boolean; onNext: (name: string) => void; onSkip: () => void }) {
  const [name, setName] = useState(initial);
  return (
    <>
      <Card>
        <H2>Wie heisst du?</H2>
        <Body muted>So sprechen wir dich in der App an. Freiwillig.</Body>
        <Field label="Vorname" value={name} onChangeText={setName} autoComplete="given-name" onSubmitEditing={() => onNext(name.trim())} />
      </Card>
      <Button label="Weiter" onPress={() => onNext(name.trim())} loading={busy} />
      <Button label="Später" variant="ghost" onPress={onSkip} />
    </>
  );
}

function BikeStep({ onNext }: { onNext: () => void }) {
  const router = useRouter();
  const { motorcycles, refresh } = useGarage();
  // Nach dem Zurückkommen von «Motorrad hinzufügen» neu laden
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );
  const first = motorcycles[0];
  return (
    <>
      <Card>
        <H2>Dein Motorrad</H2>
        {first ? (
          <Body>
            Erfasst: <Text style={{ fontWeight: '700' }}>{motorcycleTitle(first).full}</Text>. Weitere kannst du später unter «Motorrad»
            hinzufügen.
          </Body>
        ) : (
          <Body muted>Wähle dein Modell aus der Liste oder trage es von Hand ein. Danach kennt die App die passenden Wartungen.</Body>
        )}
      </Card>
      {first ? (
        <Button label="Weiter" onPress={onNext} />
      ) : (
        <>
          <Button label="Motorrad hinzufügen" icon="plus" onPress={() => router.push('/fahrzeug/neu')} />
          <Button label="Später" variant="ghost" onPress={onNext} />
        </>
      )}
    </>
  );
}

function KmStep({ busy, onSave, onSkip }: { busy: boolean; onSave: (motorcycleId: string, km: number) => void; onSkip: () => void }) {
  const { current, loading } = useGarage();
  const [km, setKm] = useState('');
  const [known, setKnown] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (current) getCurrentKm(current.id).then(setKnown).catch(() => setKnown(null));
  }, [current?.id]);

  // Ohne Motorrad gibt es keinen km-Stand
  useEffect(() => {
    if (!loading && !current) onSkip();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, current]);
  if (!current) return null;

  function save() {
    setError(null);
    const value = Number(km.replace(/['’\s.]/g, ''));
    if (!km.trim() || !Number.isInteger(value) || value < 0 || value > 2_000_000) return setError('Bitte eine ganze Zahl eingeben, z. B. 12500.');
    onSave(current!.id, value);
  }

  return (
    <>
      <Card>
        <H2>Kilometerstand</H2>
        <Body muted>Wie viele Kilometer zeigt der Tacho von {motorcycleTitle(current).full}? Damit berechnet die App, wann der nächste Service fällig ist.</Body>
        <Field
          label="Kilometer"
          value={km}
          onChangeText={setKm}
          keyboardType="number-pad"
          placeholder={known ? String(known) : 'z. B. 12500'}
          error={error}
          onSubmitEditing={save}
        />
      </Card>
      <Button label="Speichern" onPress={save} loading={busy} />
      <Button label="Später" variant="ghost" onPress={onSkip} />
    </>
  );
}

type ReminderPrefs = { maintenance: boolean; seasonal: boolean; weeklyKm: boolean };

function RemindersStep({ busy, onSave }: { busy: boolean; onSave: (prefs: ReminderPrefs) => void }) {
  const { accent } = useTheme();
  const [prefs, setPrefs] = useState<ReminderPrefs>({ maintenance: true, seasonal: true, weeklyKm: false });
  const rows: { key: keyof ReminderPrefs; label: string; hint: string; native?: boolean }[] = [
    { key: 'maintenance', label: 'Wartung', hint: 'Mitteilung, bevor etwas fällig wird' },
    { key: 'seasonal', label: 'Saison', hint: 'Einwintern im Oktober, Frühlingscheck im März' },
    { key: 'weeklyKm', label: 'Kilometerstand', hint: 'Jeden Sonntag um 18 Uhr daran erinnern', native: true },
  ];
  return (
    <>
      <Card>
        <H2>Erinnerungen</H2>
        {Platform.OS === 'web' ? (
          <Small>In der Web-Version gibt es noch keine Mitteilungen. Deine Wahl gilt in der Handy-App.</Small>
        ) : null}
        {rows
          .filter((r) => !r.native || Platform.OS !== 'web')
          .map((r) => (
            <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flexShrink: 1 }}>
                <Body style={{ fontWeight: '600' }}>{r.label}</Body>
                <Small>{r.hint}</Small>
              </View>
              <Switch
                value={prefs[r.key]}
                onValueChange={(v) => setPrefs({ ...prefs, [r.key]: v })}
                trackColor={{ true: accent.accent, false: colors.track }}
                accessibilityLabel={r.label}
              />
            </View>
          ))}
        <Small>Du kannst das jederzeit unter Profil → Erinnerungen ändern.</Small>
      </Card>
      <Button label="Fertig" onPress={() => onSave(prefs)} loading={busy} />
    </>
  );
}
