import { Link, router, usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Body, Card, H2, IconBadge, Screen, Small, styles as ui } from '@/components/ui';
import { anbieter } from '@/content/legal/anbieter';
import type { LegalBlock, LegalDoc } from '@/content/legal/types';
import { legalLinks, SITE_DESCRIPTION, SITE_URL } from '@/content/public/landing';
import { colors, useTheme } from '@/theme/theme';

// Bausteine für die öffentlichen Seiten (Landing, Rechtliches, Kontakt).
// Nur Farben aus theme.tsx und Stile aus ui.tsx, damit das Designkit
// später an einer Stelle eingespielt werden kann.

/** Lesbare Breite für Textseiten (Rechtliches, Kontakt). */
export const TEXT_MAX_WIDTH = 760;

/** Ab dieser Fensterbreite stehen Karten nebeneinander. */
const WIDE = 720;

/**
 * Seitentitel, Beschreibung und Canonical-Link (nur Web).
 * Beschreibung und Canonical ändern die bestehenden Tags aus public/index.html,
 * statt neue anzuhängen, damit es sie nur einmal gibt. Der Pfad kommt aus der
 * aktuellen Adresse, so zeigt jede Unterseite auf sich selbst.
 */
export function PageHead({ title, description }: { title: string; description?: string }) {
  const pathname = usePathname();
  const full = title === 'MotoAllAbout' ? title : `${title} · MotoAllAbout`;
  const desc = description ?? SITE_DESCRIPTION;
  const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    upsert('meta[name="description"]', () => {
      const m = document.createElement('meta');
      m.setAttribute('name', 'description');
      return m;
    }).setAttribute('content', desc);
    upsert('link[rel="canonical"]', () => {
      const l = document.createElement('link');
      l.setAttribute('rel', 'canonical');
      return l;
    }).setAttribute('href', url);
  }, [desc, url]);
  return (
    <Head>
      <title>{full}</title>
    </Head>
  );
}

function upsert(selector: string, create: () => Element): Element {
  const found = document.head.querySelector(selector);
  if (found) return found;
  const el = create();
  document.head.appendChild(el);
  return el;
}

/** Gerüst für öffentliche Unterseiten: Titel, Zurück zur Startseite, lesbare Breite, Fusszeile. */
export function PublicPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Screen
      title={title}
      maxWidth={TEXT_MAX_WIDTH}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      <PageHead title={title} description={description} />
      {children}
      <PublicFooter />
    </Screen>
  );
}

/** Hinweis, solange eine Seite nur ein Platzhalter ist. */
export function PlaceholderNote() {
  return <Body muted>Der Inhalt folgt in Kürze.</Body>;
}

/** Abschnitt mit Überschrift. */
export function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12, marginTop: 12 }}>
      <H2>{title}</H2>
      {intro ? <Body muted>{intro}</Body> : null}
      {children}
    </View>
  );
}

/** Karten in einem Raster: schmal untereinander, breit in Spalten. */
export function CardGrid({ children, columns = 3 }: { children: ReactNode[]; columns?: number }) {
  const { width } = useWindowDimensions();
  const cols = width >= WIDE ? columns : 1;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {children.map((child, i) => (
        <View key={i} style={{ flexGrow: 1, flexBasis: cols === 1 ? '100%' : `${100 / cols - 2}%` }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function FeatureCard({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <IconBadge name={icon} size={40} />
      <Text style={ui.rowLabel}>{title}</Text>
      <Body muted>{text}</Body>
    </Card>
  );
}

/** Nummerierter Schritt (So funktioniert's, Installationsanleitung). */
export function NumberedItem({ number, title, text }: { number: number; title?: string; text: string }) {
  const { accent } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: accent.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={[ui.rowLabel, { color: accent.accentDark, fontSize: 14 }]}>{number}</Text>
      </View>
      <View style={{ flex: 1, gap: 2, paddingTop: 4 }}>
        {title ? <Text style={ui.rowLabel}>{title}</Text> : null}
        <Body muted>{text}</Body>
      </View>
    </View>
  );
}

/** Aufklappbare Frage mit Antwort. */
export function FaqItem({ question, answer, last }: { question: string; answer: string; last?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={!last ? ui.rowBorder : null}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[ui.row, { paddingHorizontal: 0 }]}
      >
        <Text style={[ui.rowLabel, { flex: 1 }]}>{question}</Text>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="weiter" size={20} color={colors.muted} />
        </View>
      </Pressable>
      {open ? <Body muted style={{ paddingBottom: 16 }}>{answer}</Body> : null}
    </View>
  );
}

/** Fusszeile mit Links zum Rechtlichen. */
export function PublicFooter() {
  return (
    <View style={{ gap: 10, marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }} accessibilityRole="navigation">
        <Link href="/">
          <Small>Startseite</Small>
        </Link>
        {legalLinks.map((l) => (
          <Link key={l.href} href={l.href}>
            <Small>{l.label}</Small>
          </Link>
        ))}
      </View>
      <Small>© {new Date().getFullYear()} MotoAllAbout</Small>
    </View>
  );
}

/** Hinweis oben auf Rechtsseiten, solange die Texte ein Entwurf sind. */
export function DraftNote({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.warningSoft, borderRadius: 12, padding: 12 }}>
      <Icon name="warnung" size={18} color={colors.warning} />
      <Body style={{ flex: 1 }}>{text}</Body>
    </View>
  );
}

function LegalBlockView({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') return <Body>{block}</Body>;
  return (
    <View style={{ gap: 6 }}>
      {block.list.map((item) => (
        <View key={item} style={{ flexDirection: 'row', gap: 8 }}>
          <Body muted>•</Body>
          <Body style={{ flex: 1 }}>{item}</Body>
        </View>
      ))}
    </View>
  );
}

/** Ganze Rechtsseite aus einem Text in content/legal. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <PublicPage title={doc.title} description={doc.description}>
      {!anbieter.complete ? (
        <DraftNote text="Entwurf: Angaben zur Anbieterin folgen, der Text wird vor dem Start noch geprüft." />
      ) : null}
      {doc.intro?.map((b, i) => <LegalBlockView key={i} block={b} />)}
      {doc.sections.map((s) => (
        <View key={s.heading} style={{ gap: 10 }}>
          <H2>{s.heading}</H2>
          {s.blocks.map((b, i) => (
            <LegalBlockView key={i} block={b} />
          ))}
        </View>
      ))}
      <Small>Stand: {doc.updated}</Small>
    </PublicPage>
  );
}
