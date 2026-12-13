import { router } from 'expo-router';

import { Body, Card, CONTENT_MAX_WIDTH, ListRow, Screen } from '@/components/ui';

// Admin-Übersicht (leere Hülle). Die Bereiche baut WS4 aus.
const sections = ['Übersicht und Statistik', 'Nutzer', 'Modellkatalog', 'Inhalte (Tipps, Warnleuchten)', 'Werkstätten', 'Postfach', 'System'];

export default function AdminHome() {
  return (
    <Screen
      title="Admin"
      kicker="MotoAllAbout"
      maxWidth={CONTENT_MAX_WIDTH}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
    >
      <Body muted>Hier entsteht das Admin-Dashboard. Die Bereiche folgen.</Body>
      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        {sections.map((label, i) => (
          <ListRow key={label} label={label} value="folgt" last={i === sections.length - 1} />
        ))}
      </Card>
    </Screen>
  );
}
