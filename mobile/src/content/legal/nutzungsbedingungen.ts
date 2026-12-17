import { anbieter, LEGAL_UPDATED } from './anbieter';
import type { LegalDoc } from './types';

// Nutzungsbedingungen. ENTWURF: vor dem Launch rechtlich prüfen lassen.
// Bezahlte Funktionen (WS9, Stripe) brauchen später eigene Abo-Bedingungen.

export const nutzungsbedingungen: LegalDoc = {
  title: 'Nutzungsbedingungen',
  description: 'Die Regeln für die Nutzung von MotoAllAbout.',
  updated: LEGAL_UPDATED,
  intro: [
    `Diese Bedingungen gelten für die Nutzung von MotoAllAbout im Browser und als App. Anbieterin ist ${anbieter.name}, ${anbieter.ort}, ${anbieter.land} («wir»). Mit der Registrierung bist du mit diesen Bedingungen einverstanden.`,
  ],
  sections: [
    {
      heading: '1. Was MotoAllAbout bietet',
      blocks: [
        'MotoAllAbout hilft dir, Wartung, Termine und Pflege deines Motorrads im Blick zu behalten. Dazu gehören unter anderem Fälligkeiten nach Datum und Kilometern, ein Kalender, Erklärungen zu Warnleuchten, Tipps und ein Ratgeber für den Kauf einer Occasion.',
        'Die Nutzung ist heute gratis, und die App zeigt keine Werbung. Wir planen, später erweiterte Funktionen gegen Bezahlung (Abo) anzubieten. Dafür gelten dann eigene Bedingungen, die du vorher siehst und annehmen musst. Ohne deine Zustimmung wird nichts kostenpflichtig.',
      ],
    },
    {
      heading: '2. Richtwerte, keine Werkstatt',
      blocks: [
        'Wartungsintervalle, Anleitungen, Tipps und Erklärungen sind Richtwerte, die wir sorgfältig aus Herstellerangaben und anderen Quellen zusammengestellt haben. Sie können unvollständig oder für dein Motorrad nicht passend sein.',
        'Massgebend sind die Vorgaben des Herstellers (Betriebsanleitung, Serviceheft) und die Beurteilung einer Fachwerkstatt. Arbeiten an Bremsen, Reifen, Fahrwerk und anderen sicherheitsrelevanten Teilen sollen Fachleute ausführen oder prüfen. Bei einer Warnleuchte oder einem Defekt entscheidest du selbst, ob du weiterfährst.',
      ],
    },
    {
      heading: '3. Dein Konto',
      blocks: [
        {
          list: [
            'Du gibst bei der Registrierung eine gültige E-Mail-Adresse an und hältst dein Passwort geheim.',
            'Wer unter 18 Jahre alt ist, braucht das Einverständnis der Eltern.',
            'Ein Konto ist für eine Person. Du bist für alles verantwortlich, was über dein Konto passiert.',
            'Du kannst dein Konto jederzeit im Profil löschen. Damit werden deine Daten gelöscht (siehe Datenschutz).',
          ],
        },
      ],
    },
    {
      heading: '4. Was nicht erlaubt ist',
      blocks: [
        {
          list: [
            'die App missbrauchen, zum Beispiel automatisiert abfragen, überlasten oder Sicherheitsmassnahmen umgehen,',
            'auf fremde Konten oder Daten zugreifen,',
            'rechtswidrige oder verletzende Inhalte eintragen oder uns schicken.',
          ],
        },
        'Bei Verstössen können wir ein Konto sperren oder löschen. Wenn möglich, informieren wir dich vorher.',
      ],
    },
    {
      heading: '5. Deine Daten und Inhalte',
      blocks: [
        'Was du einträgst, gehört dir. Wir nutzen es nur, um die App für dich zu betreiben, und wie in der Datenschutzerklärung beschrieben. Texte, Daten und Gestaltung der App selbst gehören uns oder unseren Quellen und dürfen nicht ohne Erlaubnis kopiert oder weiterverbreitet werden.',
      ],
    },
    {
      heading: '6. Verfügbarkeit und Änderungen der App',
      blocks: [
        'Wir bemühen uns, dass MotoAllAbout immer läuft, können das aber nicht garantieren. Wartung, Störungen bei Anbietern oder Fehler können zu Unterbrüchen führen. Wir dürfen die App weiterentwickeln, Funktionen ändern oder einstellen. Stellen wir den Dienst ganz ein, informieren wir dich rechtzeitig, damit du deine Daten sichern kannst.',
      ],
    },
    {
      heading: '7. Haftung',
      blocks: [
        'Soweit das Gesetz es erlaubt, haften wir nicht für Schäden aus der Nutzung der App, insbesondere nicht für Schäden am Motorrad, Unfälle oder Kosten, die durch falsche oder fehlende Angaben, verpasste Fälligkeiten oder Erinnerungen oder Unterbrüche entstehen. Für Vorsatz und grobe Fahrlässigkeit haften wir nach Gesetz.',
      ],
    },
    {
      heading: '8. Änderungen dieser Bedingungen',
      blocks: [
        'Wir können diese Bedingungen anpassen. Über wichtige Änderungen informieren wir dich vorher in der App oder per E-Mail. Bist du nicht einverstanden, kannst du dein Konto löschen.',
      ],
    },
    {
      heading: '9. Recht und Gerichtsstand',
      blocks: [
        `Es gilt Schweizer Recht. Gerichtsstand ist ${anbieter.gerichtsstand}. Zwingende Gerichtsstände, zum Beispiel für Konsumentinnen und Konsumenten, bleiben vorbehalten.`,
      ],
    },
  ],
};
