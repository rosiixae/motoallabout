// Browser: Mitteilungen ein- und ausschalten (WS5).
// Zeigt je nach Gerät, was geht: einschalten, erst installieren (iPhone),
// in den Browser-Einstellungen freigeben oder «geht hier nicht».
import { useEffect, useState } from 'react';

import { Body, Button, Card, H2, Small } from '@/components/ui';
import { disableWebPush, enableWebPush, getWebPushState, sendTestPush, type WebPushState } from '@/lib/notificationsWeb';
import { colors } from '@/theme/theme';

export function WebPushCard() {
  const [state, setState] = useState<WebPushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void getWebPushState().then(setState);
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch {
      setMessage('Das hat nicht geklappt. Bitte später nochmals versuchen.');
    } finally {
      setBusy(false);
    }
  }

  if (!state) return null;

  const warn = { backgroundColor: colors.warningSoft };

  return (
    <Card style={state === 'on' ? undefined : warn}>
      <H2>Mitteilungen in diesem Browser</H2>
      {state === 'on' ? (
        <>
          <Body>Eingeschaltet. Erinnerungen kommen als Mitteilung auf dieses Gerät, auch wenn die App zu ist.</Body>
          <Button
            label="Test-Mitteilung schicken"
            variant="secondary"
            loading={busy}
            onPress={() => run(async () => setMessage((await sendTestPush()) ?? 'Verschickt. Sie sollte gleich erscheinen.'))}
          />
          <Button
            label="Ausschalten"
            variant="ghost"
            disabled={busy}
            onPress={() => run(async () => {
              await disableWebPush();
              setState(await getWebPushState());
            })}
          />
        </>
      ) : state === 'off' ? (
        <>
          <Body>Schalte Mitteilungen ein, damit dich MotoAllAbout an Wartung, Termine und den Kilometerstand erinnert.</Body>
          <Button
            label="Mitteilungen einschalten"
            loading={busy}
            onPress={() => run(async () => {
              const next = await enableWebPush();
              setState(next);
              if (next === 'off') setMessage('Du hast die Anfrage geschlossen. Du kannst es jederzeit nochmals versuchen.');
            })}
          />
        </>
      ) : state === 'needs-install' ? (
        <>
          <Body>Auf dem iPhone gibt es Mitteilungen nur in der installierten App (ab iOS 16.4).</Body>
          <Small>In Safari: Teilen-Knopf, dann «Zum Home-Bildschirm». Danach MotoAllAbout vom Home-Bildschirm öffnen und hier einschalten.</Small>
        </>
      ) : state === 'denied' ? (
        <Body>Mitteilungen sind für diese Seite blockiert. Du kannst sie in den Einstellungen deines Browsers wieder erlauben.</Body>
      ) : (
        <Body>Dieser Browser kann keine Mitteilungen anzeigen. Deine Einstellungen werden trotzdem gespeichert und gelten in der Handy-App.</Body>
      )}
      {message ? <Small>{message}</Small> : null}
    </Card>
  );
}
