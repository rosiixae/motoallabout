// Eigene, kleine Nutzungsstatistik für das Admin-Dashboard (Tabelle app_events).
// Keine Dritten, keine IP, keine Inhalte: nur Ereignisname, Plattform und
// wenige Zusatzwerte. Fehler werden verschluckt, Statistik darf die App nie stören.

import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { supabase } from './supabase';

/** Erlaubte Ereignisse. Neue Namen hier ergänzen (klein, mit _). */
export type AppEventName =
  | 'session_start'
  | 'bike_added'
  | 'maintenance_logged'
  | 'calendar_event_added'
  | 'onboarding_completed';

type Props = Record<string, string | number | boolean | null>;

function platform(): 'web' | 'ios' | 'android' | null {
  return Platform.OS === 'web' || Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
}

/** Schreibt ein Ereignis, wenn jemand eingeloggt ist. Wartet nicht und wirft nie. */
export function track(name: AppEventName, props: Props = {}): void {
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return;
      await supabase.from('app_events').insert({ name, user_id: userId, platform: platform(), props });
    } catch {
      // bewusst still
    }
  })();
}

/** Zählt einen App-Start pro angemeldeter Person und App-Lauf. */
export function useSessionTracking(userId: string | null): void {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!userId || last.current === userId) return;
    last.current = userId;
    track('session_start');
  }, [userId]);
}
