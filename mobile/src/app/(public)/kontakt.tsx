import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import { DraftNote, PublicPage } from '@/components/PublicPage';
import { Body, Button, Card, ErrorBox, Field, H2 } from '@/components/ui';
import { anbieter } from '@/content/legal/anbieter';
import { useAuth } from '@/lib/auth';
import {
  CONTACT_LIMITS,
  contactErrorMessage,
  isHoneypotFilled,
  isTooFast,
  TOO_FAST_MESSAGE,
  toContactRow,
  validateContact,
  type ContactErrors,
} from '@/lib/contact';
import { supabase } from '@/lib/supabase';

// Kontaktformular. Nachrichten landen in der Tabelle contact_messages
// (Migration 020), lesen kann sie nur die Admin (Postfach, WS4).

export default function KontaktSeite() {
  const { session } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(session?.user.email ?? '');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const startedAt = useRef(Date.now());

  async function send() {
    setSendError(null);
    const input = { name, email, message };
    const found = validateContact(input);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (isHoneypotFilled(honeypot)) {
      setSent(true); // Bots merken nichts, gesendet wird aber nichts.
      return;
    }
    if (isTooFast(startedAt.current, Date.now())) {
      // Kein stilles Verwerfen: Menschen schicken einfach nochmals.
      startedAt.current = 0;
      setSendError(TOO_FAST_MESSAGE);
      return;
    }

    setSending(true);
    const { error } = await supabase.from('contact_messages').insert(toContactRow(input));
    setSending(false);
    if (error) {
      setSendError(contactErrorMessage(error));
      return;
    }
    setSent(true);
  }

  return (
    <PublicPage title="Kontakt" description="Fragen, Ideen oder ein fehlendes Motorrad-Modell? Schreib uns.">
      {!anbieter.complete ? null : <Body>E-Mail: {anbieter.email}</Body>}
      {sent ? (
        <Card>
          <H2>Danke für deine Nachricht!</H2>
          <Body muted>Wir melden uns so bald wie möglich per E-Mail.</Body>
          <Button
            label="Weitere Nachricht schreiben"
            variant="secondary"
            onPress={() => {
              setMessage('');
              setSent(false);
              startedAt.current = Date.now();
            }}
          />
        </Card>
      ) : (
        <>
          <Body muted>
            Fragen, Ideen, ein Fehler in der App oder fehlt dein Motorrad-Modell? Schreib uns, wir antworten per E-Mail.
          </Body>
          {!anbieter.complete ? <DraftNote text="Die Kontaktseite ist neu. Antworten können in der Startphase etwas dauern." /> : null}
          <Card>
            <Field
              label="Name (freiwillig)"
              value={name}
              onChangeText={setName}
              autoComplete="name"
              maxLength={CONTACT_LIMITS.name}
              error={errors.name}
            />
            <Field
              label="E-Mail"
              value={email}
              onChangeText={setEmail}
              autoComplete="email"
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={CONTACT_LIMITS.email}
              error={errors.email}
            />
            <Field
              label="Nachricht"
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={6}
              maxLength={CONTACT_LIMITS.messageMax}
              style={{ minHeight: 140, paddingTop: 12, textAlignVertical: 'top' }}
              error={errors.message}
              hint={`${message.trim().length} / ${CONTACT_LIMITS.messageMax} Zeichen`}
            />
            {/* Honigtopf: für Menschen unsichtbar, Bots füllen es aus. */}
            <View
              style={{ position: 'absolute', left: -10000, width: 1, height: 1, overflow: 'hidden' }}
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              <TextInput value={honeypot} onChangeText={setHoneypot} autoComplete="off" placeholder="Website" tabIndex={-1} />
            </View>
            {sendError ? <ErrorBox message={sendError} /> : null}
            <Button label="Nachricht senden" onPress={send} loading={sending} />
            <Body muted>
              Wir nutzen deine Angaben nur, um deine Nachricht zu beantworten. Mehr dazu in der{' '}
              <Link href="/datenschutz">Datenschutzerklärung</Link>.
            </Body>
          </Card>
        </>
      )}
    </PublicPage>
  );
}
