import { Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PwaBanner } from '@/components/PwaBanner';
import { AuthProvider, useAuth } from '@/lib/auth';
import { GarageProvider } from '@/lib/garage';
import { useSessionTracking } from '@/lib/track';
import { colors, ThemeProvider } from '@/theme/theme';

// Im Browser auf breiten Bildschirmen: App in einer schmalen Spalte in der Mitte,
// damit Felder und Knöpfe nicht über die ganze Breite gehen.
const MAX_WIDTH = 560;

// Bereiche, die im Browser die volle Breite nutzen (Landingpage, Rechtliches, Admin).
// Ihre Seiten begrenzen die Breite selbst mit <PageWidth> aus ui.tsx.
const FULL_WIDTH_SEGMENTS = ['(public)', 'admin'];

function WebFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const segments = useSegments();
  if (Platform.OS !== 'web') return <>{children}</>;
  // Gleicher Aufbau in beiden Fällen, nur andere Stile: so bleibt die
  // Navigation erhalten, wenn man zwischen den Bereichen wechselt.
  const fullWidth = FULL_WIDTH_SEGMENTS.includes(segments[0] ?? '');
  const wide = !fullWidth && width > MAX_WIDTH;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: wide ? '#E4E6E1' : colors.background }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: fullWidth ? undefined : MAX_WIDTH,
          backgroundColor: colors.background,
          overflow: 'hidden',
          ...(wide
            ? { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border, boxShadow: '0 0 24px rgba(0,0,0,0.06)' }
            : null),
        }}
      >
        {children}
      </View>
    </View>
  );
}

// Zählt App-Starts für die eigene Statistik (siehe lib/track.ts).
function SessionTracking() {
  const { userId } = useAuth();
  useSessionTracking(userId);
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <GarageProvider>
            <StatusBar style="dark" />
            <SessionTracking />
            <WebFrame>
              <PwaBanner />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
            </WebFrame>
          </GarageProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
