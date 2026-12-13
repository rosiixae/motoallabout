import { useRouter } from 'expo-router';

import { Body, Button, Card, H2, Screen } from '@/components/ui';
import { authLinkError, useAuth } from '@/lib/auth';

/** Ziel des Links im Bestätigungs-Mail nach der Registrierung. */
export default function EmailConfirmed() {
  const router = useRouter();
  const { session } = useAuth();

  if (authLinkError && !session) {
    return (
      <Screen title="Link abgelaufen">
        <Card>
          <H2>Das hat nicht geklappt</H2>
          <Body>
            Dieser Bestätigungs-Link ist abgelaufen oder wurde schon benutzt. Wenn du deine E-Mail schon bestätigt hast, kannst du dich
            einfach anmelden.
          </Body>
        </Card>
        <Button label="Zur Anmeldung" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  return (
    <Screen title="E-Mail bestätigt">
      <Card>
        <H2>Willkommen bei MotoAllAbout</H2>
        <Body>
          Deine E-Mail-Adresse ist bestätigt.{' '}
          {session ? 'Du bist angemeldet und kannst gleich loslegen.' : 'Melde dich jetzt an, hier oder in der Handy-App.'}
        </Body>
      </Card>
      {session ? (
        <Button label="Los geht's" onPress={() => router.replace('/onboarding')} />
      ) : (
        <Button label="Zur Anmeldung" onPress={() => router.replace('/login')} />
      )}
    </Screen>
  );
}
