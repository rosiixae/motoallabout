import type { IconName } from '@/components/Icon';

// Texte der Landingpage. Inhalt hier pflegen, Darstellung in app/(public)/index.tsx.
// Nur Funktionen nennen, die es in der App wirklich gibt.

export const SITE_URL = 'https://motoallabout-mobile.vercel.app';

/** Standard-Beschreibung (gleich wie in public/index.html). */
export const SITE_DESCRIPTION =
  'Wartung, Termine und Tipps für dein Motorrad an einem Ort. Fälligkeiten nach Datum und Kilometern, Kalender, Warnleuchten und Occasion-Ratgeber. Gratis starten.';

export const hero = {
  title: 'MotoAllAbout',
  claim: 'Wartung, Termine und Tipps für dein Motorrad an einem Ort.',
  text: 'Du siehst auf einen Blick, wann Öl, Kette, Bremsen oder Service fällig sind, nach Datum und Kilometern. Ohne Zettel, ohne Excel.',
  primary: 'Gratis starten',
  secondary: 'Anmelden',
};

export type Feature = { icon: IconName; title: string; text: string };

export const features: Feature[] = [
  {
    icon: 'service',
    title: 'Wartung im Blick',
    text: 'Fälligkeiten nach Datum und Kilometern, mit Verlauf und einfachen Anleitungen.',
  },
  {
    icon: 'kalender',
    title: 'Kalender',
    text: 'Service, MFK und eigene Termine an einem Ort.',
  },
  {
    icon: 'warnung',
    title: 'Warnleuchten erklärt',
    text: 'Was eine Leuchte im Cockpit bedeutet und was du jetzt tun solltest.',
  },
  {
    icon: 'motorrad',
    title: 'Occasion kaufen',
    text: 'Schritt für Schritt: Papiere, Besichtigung, Probefahrt und Anmeldung.',
  },
  {
    icon: 'tipps',
    title: 'Tipps für Pflege und Saison',
    text: 'Kurze Ratgeber, zum Beispiel fürs Einwintern und für den Saisonstart.',
  },
  {
    icon: 'motorrad',
    title: 'Mehrere Motorräder',
    text: 'Aus dem Katalog wählen oder von Hand erfassen. Jedes Motorrad mit eigenem Stand.',
  },
];

export const steps = [
  { title: 'Konto erstellen', text: 'Mit E-Mail und Passwort, in einer Minute.' },
  { title: 'Motorrad erfassen', text: 'Modell aus dem Katalog wählen oder selbst eintragen.' },
  { title: 'Kilometer eintragen', text: 'Die App rechnet aus, was wann fällig ist.' },
];

export const install = {
  intro:
    'MotoAllAbout läuft im Browser. Du kannst die App aber wie eine normale App auf den Startbildschirm legen, ohne App Store.',
  platforms: [
    {
      title: 'iPhone und iPad',
      steps: [
        'Seite in Safari öffnen.',
        'Unten auf «Teilen» tippen (Quadrat mit Pfeil nach oben).',
        '«Zum Home-Bildschirm» wählen und bestätigen.',
      ],
    },
    {
      title: 'Android',
      steps: [
        'Seite in Chrome öffnen.',
        'Oben rechts auf das Menü (drei Punkte) tippen.',
        '«App installieren» oder «Zum Startbildschirm hinzufügen» wählen.',
      ],
    },
  ],
};

export const faq = [
  {
    q: 'Was kostet MotoAllAbout?',
    a: 'MotoAllAbout ist im Moment gratis. Später planen wir ein Abo für erweiterte Funktionen. Die Grundfunktionen sollen gratis bleiben. Bevor etwas kostet, informieren wir dich rechtzeitig, und nichts wird ohne deine Zustimmung kostenpflichtig.',
  },
  {
    q: 'Ist mein Motorrad dabei?',
    a: 'Der Katalog enthält viele in der Schweiz verbreitete Modelle mit Wartungsintervallen und wird laufend erweitert. Fehlt dein Modell, erfasst du es von Hand und trägst die Intervalle selbst ein.',
  },
  {
    q: 'Brauche ich eine App aus dem App Store?',
    a: 'Nein. MotoAllAbout läuft im Browser auf Handy, Tablet und Computer. Wie du es auf den Startbildschirm legst, steht oben unter «Auf dem Handy installieren».',
  },
  {
    q: 'Bekomme ich Erinnerungen?',
    a: 'Ja. Schalte im Profil unter «Erinnerungen» die Mitteilungen ein. Auf iPhone und iPad geht das nur, wenn du die App auf den Home-Bildschirm gelegt hast (ab iOS 16.4).',
  },
  {
    q: 'Gibt es Werbung? Werden meine Daten verkauft?',
    a: 'Nein. Es gibt keine Werbung in der App, und wir verkaufen keine Daten.',
  },
  {
    q: 'Wo sind meine Daten gespeichert?',
    a: 'Bei unserem Datenbank-Anbieter Supabase in einem Rechenzentrum in der EU (Irland). Mehr dazu in der Datenschutzerklärung.',
  },
  {
    q: 'Kann ich mein Konto löschen?',
    a: 'Ja, jederzeit im Profil. Dabei werden deine Motorräder, Wartungen und Termine gelöscht.',
  },
  {
    q: 'Ersetzt die App die Werkstatt?',
    a: 'Nein. Die Angaben sind Richtwerte. Massgebend sind die Vorgaben des Herstellers und die Einschätzung deiner Werkstatt.',
  },
];

export const legalLinks = [
  { href: '/datenschutz', label: 'Datenschutz' },
  { href: '/impressum', label: 'Impressum' },
  { href: '/nutzungsbedingungen', label: 'Nutzungsbedingungen' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;
