import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { Body, Button, Card, ErrorBox, Field, H2, Screen } from '@/components/ui';
import { authErrorText, authLinkError, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

/**
 * «Neues Passwort setzen»: Ziel des Links im Mail «Passwort zurücksetzen»
 * (oder nach Eingabe des Codes auf der Seite «Passwort vergessen»).
 */
export default function NewPassword() {
  const router = useRouter();
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function save() {
    setError(null);
    if (password.length < 8) return setError('Das Passwort muss mindestens 8 Zeichen haben.');
    if (password !== password2) return setError('Die beiden Passwörter sind nicht gleich.');
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(authErrorText(err.message));
    setDone(true);
  }

  if (done) {
    return (
      <Screen title="Passwort geändert">
        <Card>
          <H2>Alles klar</H2>
          <Body>Dein neues Passwort ist gespeichert. Ab jetzt meldest du dich damit an, auch in der Handy-App.</Body>
        </Card>
        <Button label="Weiter zur App" onPress={() => router.replace('/onboarding')} />
      </Screen>
    );
  }

  // Ohne Anmeldung: Link abgelaufen, schon benutzt oder direkt aufgerufen.
  if (!session) {
    return (
      <Screen title="Neues Passwort">
        <Card>
          <H2>{authLinkError ? 'Link abgelaufen' : 'Kein gültiger Link'}</H2>
          <Body>
            {authLinkError
              ? 'Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.'
              : 'Öffne diese Seite über den Link im Mail «Passwort zurücksetzen».'}
          </Body>
        </Card>
        <Button label="Neuen Link anfordern" onPress={() => router.replace('/passwort')} />
        <Button label="Zur Anmeldung" variant="ghost" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title="Neues Passwort">
        <Body muted>Wähle ein neues Passwort für {session.user.email}.</Body>
        <Field
          label="Neues Passwort"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          hint="Mindestens 8 Zeichen"
        />
        <Field
          label="Passwort wiederholen"
          value={password2}
          onChangeText={setPassword2}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={save}
        />
        {error ? <ErrorBox message={error} /> : null}
        <Button label="Passwort speichern" onPress={save} loading={busy} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
