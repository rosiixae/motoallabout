import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Card, ErrorBox, Field, H2, Screen } from '@/components/ui';
import { authErrorText, emailLinkTo } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function send() {
    setError(null);
    if (!email.trim()) return setError('Bitte deine E-Mail eingeben.');
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      // Der Link im Mail öffnet die Seite «Neues Passwort» der Webapp.
      redirectTo: emailLinkTo('/passwort-neu'),
    });
    setBusy(false);
    if (err) return setError(authErrorText(err.message));
    setSent(true);
  }

  // Alternative zum Link: Code aus dem Mail eingeben (praktisch in der Handy-App).
  async function verify() {
    setError(null);
    const token = code.replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(token)) return setError('Bitte den Code aus dem Mail eingeben (nur Ziffern).');
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'recovery' });
    setBusy(false);
    if (err) return setError(authErrorText(err.message));
    router.replace('/passwort-neu');
  }

  return (
    <Screen title="Passwort vergessen" onBack={() => router.back()}>
      {sent ? (
        <>
          <Card>
            <H2>Schau in dein Postfach</H2>
            <Body>
              Wenn es ein Konto mit {email.trim()} gibt, kommt gleich ein Mail. Tippe auf den Link darin, um ein neues Passwort zu
              setzen.
            </Body>
            <Body muted>Kein Mail bekommen? Schau im Spam-Ordner nach.</Body>
          </Card>
          <Body muted>Oder gib den Code aus dem Mail hier ein:</Body>
          <Field
            label="Code aus dem Mail"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            onSubmitEditing={verify}
          />
          {error ? <ErrorBox message={error} /> : null}
          <Button label="Code prüfen" onPress={verify} loading={busy} />
          <Button label="Mail nochmals schicken" variant="ghost" onPress={() => setSent(false)} />
        </>
      ) : (
        <>
          <Body muted>Gib deine E-Mail ein. Wir schicken dir einen Link, mit dem du ein neues Passwort setzen kannst.</Body>
          <Field
            label="E-Mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            onSubmitEditing={send}
          />
          {error ? <ErrorBox message={error} /> : null}
          <Button label="Link schicken" onPress={send} loading={busy} />
        </>
      )}
    </Screen>
  );
}
