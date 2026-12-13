import { Stack } from 'expo-router';

import { colors } from '@/theme/theme';

// Öffentliche Seiten ohne Login: Landingpage und Rechtliches (Inhalt: WS2).
// Im Browser in voller Breite (siehe WebFrame in app/_layout.tsx).
export default function PublicLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
