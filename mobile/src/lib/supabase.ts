import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Im Browser: Login aus dem Link in der E-Mail übernehmen
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// Login nur auffrischen, solange die App im Vordergrund ist.
/** Im Browser: Adresse, auf die Links in E-Mails zurückführen. Auf dem Handy: undefined (Supabase-Standard). */
export function webRedirect(path = '/'): string | undefined {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
  return `${window.location.origin}${path}`;
}

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
