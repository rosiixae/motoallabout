import { Link, router } from 'expo-router';
import { View } from 'react-native';

import { StartGate } from '@/components/StartGate';
import { Body, Button, CONTENT_MAX_WIDTH, H2, Screen, Small } from '@/components/ui';

// Landingpage (Platzhalter). Inhalt und Gestaltung kommen mit WS2.
// Die Weiterleitung (Handy-App, eingeloggt) macht StartGate.
const legalLinks = [
  { href: '/datenschutz', label: 'Datenschutz' },
  { href: '/impressum', label: 'Impressum' },
  { href: '/nutzungsbedingungen', label: 'Nutzungsbedingungen' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;

const features = [
  'Wartung im Blick: Fälligkeiten nach Datum und Kilometern',
  'Kalender für Service, MFK und Termine',
  'Warnleuchten einfach erklärt',
  'Ratgeber für den Kauf einer Occasion',
  'Tipps für Pflege und Saison',
];

export default function Landing() {
  return (
    <StartGate>
      <Screen title="MotoAllAbout" maxWidth={CONTENT_MAX_WIDTH}>
        <Body>Wartung, Termine und Tipps für dein Motorrad an einem Ort.</Body>
        <View style={{ gap: 12, maxWidth: 360 }}>
          <Button label="Gratis starten" onPress={() => router.push('/registrieren')} />
          <Button label="Anmelden" variant="secondary" onPress={() => router.push('/login')} />
        </View>
        <H2>Funktionen</H2>
        <View style={{ gap: 6 }}>
          {features.map((f) => (
            <Body key={f}>• {f}</Body>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }} accessibilityRole="navigation">
          {legalLinks.map((l) => (
            <Link key={l.href} href={l.href}>
              <Small>{l.label}</Small>
            </Link>
          ))}
        </View>
      </Screen>
    </StartGate>
  );
}
