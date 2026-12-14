import { router } from 'expo-router';
import { Text, View } from 'react-native';

import {
  CardGrid,
  FaqItem,
  FeatureCard,
  NumberedItem,
  PageHead,
  PublicFooter,
  Section,
} from '@/components/PublicPage';
import { StartGate } from '@/components/StartGate';
import { Body, Button, Card, CONTENT_MAX_WIDTH, Screen, styles as ui } from '@/components/ui';
import { faq, features, hero, install, steps } from '@/content/public/landing';

// Landingpage im Browser (nicht eingeloggt). Die Weiterleitung
// (Handy-App, eingeloggt) macht StartGate. Texte: content/public/landing.ts.

// Bild im Kopf folgt mit dem Designkit (WS8), bis dahin nur Text.
function Hero() {
  return (
    <View style={{ gap: 14, maxWidth: 720 }}>
      <Text style={ui.title} accessibilityRole="header">
        {hero.title}
      </Text>
      <Text style={ui.h2}>{hero.claim}</Text>
      <Body muted>{hero.text}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
        <Button label={hero.primary} onPress={() => router.push('/registrieren')} style={{ minWidth: 180 }} />
        <Button label={hero.secondary} variant="secondary" onPress={() => router.push('/login')} style={{ minWidth: 140 }} />
      </View>
    </View>
  );
}

export default function Landing() {
  return (
    <StartGate>
      <Screen maxWidth={CONTENT_MAX_WIDTH}>
        <PageHead title="MotoAllAbout" />
        <Hero />

        <Section title="Funktionen">
          <CardGrid>
            {features.map((f) => (
              <FeatureCard key={f.title} icon={f.icon} title={f.title} text={f.text} />
            ))}
          </CardGrid>
        </Section>

        <Section title="So funktioniert's">
          <CardGrid>
            {steps.map((s, i) => (
              <Card key={s.title} style={{ flex: 1 }}>
                <NumberedItem number={i + 1} title={s.title} text={s.text} />
              </Card>
            ))}
          </CardGrid>
        </Section>

        <Section title="Auf dem Handy installieren" intro={install.intro}>
          <CardGrid columns={2}>
            {install.platforms.map((p) => (
              <Card key={p.title} style={{ flex: 1 }}>
                <Text style={ui.rowLabel}>{p.title}</Text>
                {p.steps.map((s, i) => (
                  <NumberedItem key={s} number={i + 1} text={s} />
                ))}
              </Card>
            ))}
          </CardGrid>
        </Section>

        <Section title="Häufige Fragen">
          <Card style={{ paddingVertical: 4 }}>
            {faq.map((f, i) => (
              <FaqItem key={f.q} question={f.q} answer={f.a} last={i === faq.length - 1} />
            ))}
          </Card>
        </Section>

        <Card style={{ alignItems: 'flex-start', marginTop: 12 }}>
          <Text style={ui.h2}>Bereit für die Saison?</Text>
          <Body muted>Konto erstellen, Motorrad erfassen, fertig.</Body>
          <Button label={hero.primary} onPress={() => router.push('/registrieren')} style={{ minWidth: 180 }} />
        </Card>

        <PublicFooter />
      </Screen>
    </StartGate>
  );
}
