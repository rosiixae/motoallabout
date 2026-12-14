import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { disableWebPush } from './notificationsWeb';
import { supabase } from './supabase';

/**
 * Fassung der Nutzungsbedingungen und Datenschutzerklärung, der man bei der
 * Registrierung zustimmt (max. 20 Zeichen). Heute vorläufig, weil die Texte noch fehlen.
 * Erhöhen, sobald die echten Texte (WS2) live sind und bei jeder wesentlichen Änderung:
 * Wer einer anderen Fassung zugestimmt hat, wird beim nächsten Anmelden neu gefragt.
 */
export const TERMS_VERSION = '2026-12-vorlaeufig';

/**
 * Adresse der Webapp. Links in E-Mails führen immer hierhin, auch wenn sie
 * in der Handy-App angefordert wurden (die Seiten gibt es nur im Browser sicher).
 * Bei eigener Domain (WS7) hier und in Supabase (Auth → URL Configuration) anpassen.
 */
export const WEB_APP_URL = 'https://motoallabout-mobile.vercel.app';

/** Adresse, auf die ein Link in einer E-Mail zurückführt (im Browser die aktuelle Domain). */
export function emailLinkTo(path: string): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.origin}${path}`;
  return `${WEB_APP_URL}${path}`;
}

/**
 * Angaben aus einem E-Mail-Link (Art des Links, Fehler wie «abgelaufen»),
 * so wie sie in der Adresse standen. Wird beim Laden gelesen, bevor Supabase
 * die Adresse aufräumt.
 */
const linkParams = readLinkParams();
export const authLinkError: string | null = linkParams?.get('error_code') ?? linkParams?.get('error') ?? null;
const authLinkType: string | null = linkParams?.get('type') ?? null;

function readLinkParams(): URLSearchParams | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return new URLSearchParams(`${window.location.hash.replace(/^#/, '')}&${window.location.search.replace(/^\?/, '')}`);
}

type AuthValue = {
  session: Session | null;
  userId: string | null;
  loading: boolean;
  /** true, wenn die Anmeldung aus einem Link «Passwort zurücksetzen» stammt. */
  recovery: boolean;
};

const AuthContext = createContext<AuthValue>({ session: null, userId: null, loading: true, recovery: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(authLinkType === 'recovery');

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') setRecovery(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, userId: session?.user.id ?? null, loading, recovery }}>{children}</AuthContext.Provider>
  );
}

/**
 * Abmelden. Im Browser zuerst die Web-Erinnerungen dieses Browsers abschalten,
 * damit ein geteilter Computer keine Mitteilungen der vorherigen Person bekommt.
 * Das darf das Abmelden nie blockieren (Fehler werden ignoriert, max. 3 Sekunden).
 */
export async function signOut(): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      await Promise.race([disableWebPush(), new Promise((resolve) => setTimeout(resolve, 3000))]);
    } catch {
      // Abmelden geht trotzdem weiter
    }
  }
  await supabase.auth.signOut();
}

export function useAuth(): AuthValue {
  return useContext(AuthContext);
}

// Fehlermeldungen von Supabase auf Deutsch übersetzen
export function authErrorText(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-Mail oder Passwort stimmt nicht.';
  if (m.includes('banned')) return 'Dieses Konto ist gesperrt. Bei Fragen melde dich über das Kontaktformular.';
  if (m.includes('email not confirmed')) return 'Bitte bestätige zuerst deine E-Mail-Adresse (Link im Mail).';
  if (m.includes('user already registered')) return 'Mit dieser E-Mail gibt es schon ein Konto.';
  if (m.includes('password should be at least')) return 'Das Passwort muss mindestens 6 Zeichen haben.';
  if (m.includes('unable to validate email') || m.includes('invalid email')) return 'Diese E-Mail-Adresse ist ungültig.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Zu viele Versuche. Bitte warte kurz.';
  if (m.includes('network') || m.includes('fetch')) return 'Keine Verbindung. Prüfe dein Internet.';
  if (m.includes('expired') || m.includes('token is invalid') || m.includes('otp')) return 'Der Code ist falsch oder abgelaufen.';
  if (m.includes('should be different')) return 'Das neue Passwort muss anders sein als das alte.';
  if (m.includes('weak') || m.includes('pwned') || m.includes('leaked')) return 'Dieses Passwort ist zu unsicher. Bitte wähle ein anderes.';
  return 'Das hat nicht geklappt. Bitte versuche es nochmals.';
}
