import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { Body, Screen } from '@/components/ui';

/** Lesbare Breite für Textseiten (Rechtliches, Kontakt). */
export const TEXT_MAX_WIDTH = 760;

/** Gerüst für öffentliche Unterseiten: Titel, Zurück zur Startseite, lesbare Breite. */
export function PublicPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Screen
      title={title}
      maxWidth={TEXT_MAX_WIDTH}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      {children}
    </Screen>
  );
}

/** Hinweis, solange eine Seite nur ein Platzhalter ist. */
export function PlaceholderNote() {
  return <Body muted>Diese Seite ist noch ein Platzhalter. Der Inhalt folgt.</Body>;
}
