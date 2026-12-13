import { Redirect, Stack, useSegments } from 'expo-router';

import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/theme';

// Seiten, die auch mit Anmeldung offen bleiben (sie kommen aus Links in E-Mails).
const OPEN_WITH_SESSION = ['passwort-neu', 'bestaetigt'];

export default function AuthLayout() {
  const { session, loading, recovery } = useAuth();
  const segments = useSegments();
  const page = segments[segments.length - 1] ?? '';
  if (loading) return <Loading />;
  const stay = OPEN_WITH_SESSION.includes(page) || (recovery && page === 'passwort');
  // Nach dem Anmelden über die Einführung: sie prüft Zustimmung und Onboarding
  // und leitet sonst direkt zu Home weiter.
  if (session && !stay) return <Redirect href="/onboarding" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
