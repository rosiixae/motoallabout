// Webapp (PWA): Installieren, neue Version, Verbindung (WS5, Pakete 5.3 und 5.4).
// Nur im Browser aktiv; auf dem Handy liefern die Hooks immer «nichts zu tun».
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

// ---------------------------------------------------------------------
// Installieren
// ---------------------------------------------------------------------
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let deferredPrompt: InstallPromptEvent | null = null;
const installListeners = new Set<() => void>();

if (isWeb) {
  // Chrome/Edge/Android: Der Browser bietet «Installieren» an. Merken, damit
  // ein eigener Knopf das Fenster später öffnen kann.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as InstallPromptEvent;
    installListeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installListeners.forEach((l) => l());
  });
}

export function isStandaloneApp(): boolean {
  if (!isWeb) return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  if (!isWeb) return false;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  // Andere Browser auf dem iPhone (Chrome = CriOS, Firefox = FxiOS) können nicht installieren
  return ios && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

const DISMISS_KEY = 'motoallabout.installHint.dismissedAt';
const DISMISS_DAYS = 30;

function dismissedRecently(): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY) ?? 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 3600 * 1000;
  } catch {
    return false;
  }
}

export type InstallHint = 'prompt' | 'ios' | null;

/** Soll ein Installations-Hinweis erscheinen, und welcher? */
export function useInstallHint(): { hint: InstallHint; install: () => Promise<void>; dismiss: () => void } {
  const compute = (): InstallHint => {
    if (!isWeb || isStandaloneApp() || dismissedRecently()) return null;
    if (deferredPrompt) return 'prompt';
    if (isIosSafari()) return 'ios';
    return null;
  };
  const [hint, setHint] = useState<InstallHint>(compute);

  useEffect(() => {
    const update = () => setHint(compute());
    installListeners.add(update);
    return () => {
      installListeners.delete(update);
    };
  }, []);

  return {
    hint,
    install: async () => {
      const p = deferredPrompt;
      if (!p) return;
      deferredPrompt = null;
      await p.prompt();
      await p.userChoice.catch(() => null);
      setHint(compute());
    },
    dismiss: () => {
      try {
        window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // ohne Speicher erscheint der Hinweis beim nächsten Start wieder
      }
      setHint(null);
    },
  };
}

// ---------------------------------------------------------------------
// Neue Version
// ---------------------------------------------------------------------
/**
 * true, sobald ein neuer Service Worker die Seite übernommen hat. Dann läuft
 * im Fenster noch der alte Programmstand: Neu laden holt den neuen.
 */
export function useUpdateAvailable(): { available: boolean; reload: () => void } {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!isWeb || !('serviceWorker' in navigator)) return;
    // Beim ersten Besuch übernimmt der Service Worker auch: das ist kein Update
    const hadController = !!navigator.serviceWorker.controller;
    const onChange = () => {
      if (hadController) setAvailable(true);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);

    // Beim Zurückkehren in die App nach einer neuen Version fragen
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      void navigator.serviceWorker.getRegistration('/').then((r) => r?.update()).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', check);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  return { available, reload: () => window.location.reload() };
}

// ---------------------------------------------------------------------
// Verbindung
// ---------------------------------------------------------------------
/** false, wenn der Browser meldet, dass keine Internetverbindung da ist. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (isWeb ? navigator.onLine !== false : true));
  useEffect(() => {
    if (!isWeb) return;
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
