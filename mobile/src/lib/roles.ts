// Rollen: Ist die eingeloggte Person Admin? (Tabelle app_admins, Funktion is_admin)
// Die echte Sperre machen die Regeln in der Datenbank. Diese Prüfung in der App
// steuert nur, was angezeigt wird.

import { useEffect, useState } from 'react';

import { useAuth } from './auth';
import { supabase } from './supabase';

export async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) return false;
  return data === true;
}

/** isAdmin ist null, solange noch geprüft wird. */
export function useIsAdmin(): { isAdmin: boolean | null } {
  const { userId, loading } = useAuth();
  const [state, setState] = useState<{ userId: string | null; isAdmin: boolean | null }>({ userId: null, isAdmin: null });

  useEffect(() => {
    if (loading) return;
    if (!userId) {
      setState({ userId: null, isAdmin: false });
      return;
    }
    let active = true;
    void fetchIsAdmin().then((isAdmin) => {
      if (active) setState({ userId, isAdmin });
    });
    return () => {
      active = false;
    };
  }, [userId, loading]);

  if (loading) return { isAdmin: null };
  if (!userId) return { isAdmin: false };
  return { isAdmin: state.userId === userId ? state.isAdmin : null };
}
