// Hinweise oben in der Webapp (WS5): keine Verbindung, neue Version, installieren.
// Design-neutral: nur Bausteine aus ui.tsx und Farben aus dem Theme.
import { useSegments } from 'expo-router';
import { Platform, View } from 'react-native';

import { Body, Button, Small } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useInstallHint, useOnline, useUpdateAvailable } from '@/lib/pwa';
import { colors } from '@/theme/theme';

// Auf der Landingpage erklärt WS2 das Installieren selbst; im Admin stört es.
const NO_INSTALL_HINT = ['(public)', '(auth)', 'admin', 'onboarding'];

function Bar({ tone, children }: { tone: 'warning' | 'info'; children: React.ReactNode }) {
  return (
    <View
      // Warnung (keine Verbindung) sofort vorlesen, Hinweise nur höflich
      accessibilityRole={tone === 'warning' ? 'alert' : 'summary'}
      aria-live={tone === 'warning' ? 'assertive' : 'polite'}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 6,
        backgroundColor: tone === 'warning' ? colors.warningSoft : colors.card,
        borderBottomWidth: 1,
        borderColor: colors.border,
      }}
    >
      {children}
    </View>
  );
}

export function PwaBanner() {
  const online = useOnline();
  const update = useUpdateAvailable();
  const install = useInstallHint();
  const { userId } = useAuth();
  const segments = useSegments();

  if (Platform.OS !== 'web') return null;

  if (!online) {
    return (
      <Bar tone="warning">
        <Body>Keine Internetverbindung. Du siehst, was zuletzt geladen war. Speichern geht erst wieder mit Verbindung.</Body>
      </Bar>
    );
  }

  if (update.available) {
    return (
      <Bar tone="info">
        <Body>Eine neue Version von MotoAllAbout ist da.</Body>
        <Button label="Jetzt neu laden" variant="secondary" onPress={update.reload} />
      </Bar>
    );
  }

  const showInstall = install.hint && userId && !NO_INSTALL_HINT.includes(segments[0] ?? '');
  if (showInstall) {
    return (
      <Bar tone="info">
        {install.hint === 'prompt' ? (
          <>
            <Body>Installiere MotoAllAbout als App: eigenes Symbol, ohne Browser-Leiste, mit Erinnerungen.</Body>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Button label="Installieren" onPress={() => void install.install()} />
              <Button label="Später" variant="ghost" onPress={install.dismiss} />
            </View>
          </>
        ) : (
          <>
            <Body>Tipp: Lege MotoAllAbout auf deinen Home-Bildschirm. Dann geht es wie eine App, mit Erinnerungen.</Body>
            <Small>In Safari auf «Teilen» tippen (unten oder im Menü «…»), dann «Zum Home-Bildschirm».</Small>
            <Button label="Verstanden" variant="ghost" onPress={install.dismiss} />
          </>
        )}
      </Bar>
    );
  }

  return null;
}
