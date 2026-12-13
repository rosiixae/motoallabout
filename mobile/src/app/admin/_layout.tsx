import { Redirect, Stack } from 'expo-router';

import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useIsAdmin } from '@/lib/roles';
import { colors } from '@/theme/theme';

// Admin-Bereich: nur für Personen in app_admins.
// Die Daten schützt die Datenbank (Regeln mit is_admin()); hier geht es nur um die Anzeige.
export default function AdminLayout() {
  const { session, loading } = useAuth();
  const { isAdmin } = useIsAdmin();

  if (loading) return <Loading />;
  if (!session) return <Redirect href="/login" />;
  if (isAdmin === null) return <Loading />;
  if (!isAdmin) return <Redirect href="/home" />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
