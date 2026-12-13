import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/lib/auth';
import { GarageProvider } from '@/lib/garage';
import { colors, ThemeProvider } from '@/theme/theme';

// Im Browser auf breiten Bildschirmen: App in einer schmalen Spalte in der Mitte,
// damit Felder und Knöpfe nicht über die ganze Breite gehen.
const MAX_WIDTH = 560;

function WebFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;
  const wide = width > MAX_WIDTH;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: wide ? '#E4E6E1' : colors.background }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: MAX_WIDTH,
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

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <GarageProvider>
            <StatusBar style="dark" />
            <WebFrame>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
            </WebFrame>
          </GarageProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
