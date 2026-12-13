import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';

import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';

/**
 * Startseite «/»:
 * - Handy-App: wie bisher direkt zu Login bzw. Home.
 * - Browser, eingeloggt: zu Home.
 * - Browser, nicht eingeloggt: die Landingpage (children).
 */
export function StartGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (session) return <Redirect href="/home" />;
  if (Platform.OS !== 'web') return <Redirect href="/login" />;
  return <>{children}</>;
}
