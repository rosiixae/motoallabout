import { anbieter, LEGAL_UPDATED } from './anbieter';
import type { LegalDoc } from './types';

// Datenschutzerklärung nach Schweizer Datenschutzgesetz (DSG, seit 1.9.2023)
// und, soweit anwendbar, EU-DSGVO. ENTWURF: vor dem Launch rechtlich prüfen lassen.
// Bei neuen Datenflüssen (z. B. E-Mail-Dienst, Web-Push, Fehler-Monitoring,
// Besucherstatistik, Zahlungen) hier ergänzen.

export const datenschutz: LegalDoc = {
  title: 'Datenschutz',
  description: 'Welche Daten MotoAllAbout bearbeitet, wozu, bei welchen Anbietern und welche Rechte du hast.',
  updated: LEGAL_UPDATED,
  intro: [
    'Uns ist wichtig, dass du weisst, was mit deinen Daten passiert. Hier erklären wir in einfachen Worten, welche Daten MotoAllAbout bearbeitet, wozu und wie lange. Wir verkaufen keine Daten und zeigen keine Werbung.',
  ],
  sections: [
    {
      heading: '1. Wer ist verantwortlich?',
      blocks: [
        `Verantwortlich für die Bearbeitung deiner Daten ist: ${anbieter.name}, ${anbieter.strasse}, ${anbieter.ort}, ${anbieter.land}. E-Mail: ${anbieter.email}.`,
        'Für Fragen zum Datenschutz und für deine Rechte (siehe Ziffer 8) genügt eine E-Mail an diese Adresse.',
      ],
    },
    {
      heading: '2. Welche Daten wir bearbeiten',
      blocks: [
        {
          list: [
            'Konto: E-Mail-Adresse und Passwort (das Passwort nur als unumkehrbarer Hash, wir können es nicht lesen), Datum der Registrierung und der letzten Anmeldung, Zeitpunkt und Version deiner Zustimmung zu Nutzungsbedingungen und Datenschutz.',
            'Profil: Name, falls du einen angibst, Land, Masseinheit und auf Wunsch seit wann du fährst.',
            'Motorräder: Marke, Modell, Jahrgang, Übername, Farbe, Kaufdatum, Kilometerstände.',
            'Wartung und Termine: erledigte Arbeiten mit Datum und Kilometerstand, Notizen, Kalendertermine.',
            'Einstellungen: zum Beispiel, ob und wann du an Wartungen erinnert werden willst. Erinnerungen in der Handy-App plant das Handy selbst. Schaltest du Mitteilungen im Browser ein, speichern wir pro Browser ein Abo (Push-Adresse, Schlüssel, Browser-Kennung), die geplanten Erinnerungen (Art, Zeitpunkt, kurzer Text) und ein Versand-Protokoll ohne Inhalte (Art, Weg, Erfolg oder Fehler).',
            'Nutzungsereignisse: Name des Ereignisses (z. B. «Motorrad erfasst»), Zeit, Plattform (Web, Android, iPhone), deine Konto-ID und wenige Zusatzwerte ohne Inhalte. Siehe Ziffer 4.',
            'Technische Daten: Beim Aufruf der Seite speichern unsere Anbieter in Protokollen unter anderem IP-Adresse, Zeit, aufgerufene Adresse und Browser. Das ist für Betrieb und Sicherheit nötig.',
            'Nachrichten an uns: Wenn du uns schreibst, deine E-Mail-Adresse, deinen Namen, falls angegeben, und den Inhalt der Nachricht.',
          ],
        },
        'Bitte trage in Notizen keine besonders schützenswerten Daten ein, zum Beispiel zur Gesundheit.',
      ],
    },
    {
      heading: '3. Wozu wir die Daten brauchen',
      blocks: [
        {
          list: [
            'Damit die App funktioniert: Konto führen, Fälligkeiten berechnen, deine Motorräder, Wartungen und Termine speichern und anzeigen.',
            'Damit du dich anmelden kannst: E-Mails zur Bestätigung der Adresse und zum Zurücksetzen des Passworts.',
            'Damit wir deine Anfragen beantworten können.',
            'Damit wir die App verbessern können: eigene, einfache Nutzungsstatistik (Ziffer 4).',
            'Für Sicherheit und Betrieb: Fehler finden, Missbrauch verhindern.',
          ],
        },
        'Rechtsgrundlage nach DSGVO, falls sie für dich gilt: die Erfüllung des Nutzungsvertrags (Art. 6 Abs. 1 lit. b), unser berechtigtes Interesse an Statistik, Sicherheit und Betrieb (Art. 6 Abs. 1 lit. f) und, wo wir dich fragen, deine Einwilligung (Art. 6 Abs. 1 lit. a).',
      ],
    },
    {
      heading: '4. Eigene Nutzungsstatistik',
      blocks: [
        'Wir zählen einige Ereignisse in der App, zum Beispiel App-Start, Motorrad erfasst, Wartung eingetragen oder Termin erstellt. Gespeichert werden Ereignisname, Zeit, Plattform, deine Konto-ID und wenige Zusatzwerte (zum Beispiel, ob das Motorrad aus dem Katalog stammt), aber keine Inhalte wie Notizen.',
        'Die Statistik liegt in unserer eigenen Datenbank. Wir nutzen dafür keine Analyse- oder Werbedienste Dritter und keine Cookies. Nur wir als Betreiberin können sie einsehen.',
        'Löschst du dein Konto, wird die Konto-ID aus diesen Ereignissen entfernt. Übrig bleiben anonyme Zahlen.',
      ],
    },
    {
      heading: '5. Speicher im Browser, keine Tracking-Cookies',
      blocks: [
        'Die App speichert im Speicher deines Browsers bzw. Handys nur, was sie zum Funktionieren braucht: deine Anmeldung, das zuletzt gewählte Motorrad und die gewählte Farbe. Die Webapp legt ausserdem Dateien im Zwischenspeicher ab, damit sie schneller lädt. Tracking- oder Werbe-Cookies verwenden wir nicht.',
      ],
    },
    {
      heading: '6. Anbieter, die für uns arbeiten',
      blocks: [
        'Wir verkaufen deine Daten nicht und geben sie nicht für Werbung weiter. Wir geben sie nur an Dienstleister weiter, die wir für den Betrieb brauchen. Sie bearbeiten die Daten in unserem Auftrag und nach unseren Vorgaben:',
        {
          list: [
            'Supabase Inc. (USA): Datenbank, Anmeldung und Versand der Konto-E-Mails. Die Daten liegen in einem Rechenzentrum in der EU (Irland).',
            'Vercel Inc. (USA): Hosting der Webapp. Beim Aufruf der Seite werden technische Daten (Ziffer 2) über Server von Vercel verarbeitet, auch ausserhalb der Schweiz und der EU.',
            'Push-Dienst deines Browsers (je nach Browser Google, Apple, Mozilla oder Microsoft): stellt Mitteilungen im Browser zu, wenn du sie einschaltest. Der Inhalt ist verschlüsselt, der Dienst erhält nur die Push-Adresse und den Zeitpunkt.',
          ],
        },
        'Sobald wir weitere Dienste einsetzen, zum Beispiel einen eigenen E-Mail-Versand für Erinnerungen per E-Mail, ergänzen wir diese Liste.',
        'Ins Ausland: Die EU gilt nach Schweizer Recht als Land mit angemessenem Datenschutz. Bei einer Übermittlung in die USA stützen wir uns auf das Swiss-U.S. bzw. EU-U.S. Data Privacy Framework, soweit der Anbieter dort zertifiziert ist, sonst auf die Standardvertragsklauseln der EU-Kommission, die auch die Schweiz anerkennt.',
      ],
    },
    {
      heading: '7. Wie lange wir Daten aufbewahren',
      blocks: [
        {
          list: [
            'Konto und alle Daten in der App: bis du dein Konto löschst. Das geht jederzeit im Profil unter «Konto löschen». Dabei werden Profil, Motorräder, Wartungen, Kilometerstände, Termine und Einstellungen gelöscht.',
            'Nutzungsereignisse: ohne Konto-ID weiter als anonyme Statistik (Ziffer 4).',
            'Nachrichten an uns: bis die Anfrage erledigt ist, danach höchstens zwei Jahre für Rückfragen.',
            'Sperren oder löschen wir ein Konto (zum Beispiel bei Missbrauch oder auf deinen Wunsch), halten wir E-Mail-Adresse, Datum und Aktion in einem internen Protokoll fest, als Nachweis. Die E-Mail-Adresse wird daraus nach 12 Monaten automatisch entfernt.',
            'Mitteilungen im Browser: Das Abo bleibt gespeichert, bis du die Mitteilungen ausschaltest oder der Browser das Abo beendet. Verschickte Erinnerungen löschen wir nach 60 Tagen, das Versand-Protokoll nach 180 Tagen.',
            'Technische Protokolle: nur kurz, nach den Fristen unserer Anbieter.',
            'Gesicherte Kopien (Backups) der Datenbank werden nach den Fristen des Anbieters überschrieben.',
          ],
        },
      ],
    },
    {
      heading: '8. Deine Rechte',
      blocks: [
        'Du kannst jederzeit:',
        {
          list: [
            'Auskunft verlangen, welche Daten wir über dich bearbeiten,',
            'falsche Daten berichtigen lassen (vieles kannst du direkt in der App ändern),',
            'deine Daten löschen lassen oder dein Konto selbst löschen,',
            'deine Daten in einem gängigen Format herausverlangen,',
            'einer Bearbeitung widersprechen und eine Einwilligung widerrufen.',
          ],
        },
        `Schreib dafür an ${anbieter.email}. Wir können dich bitten, dich auszuweisen, damit niemand fremde Daten erhält.`,
        'Du kannst dich ausserdem beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB, edoeb.admin.ch) beschweren. Wohnst du in der EU, kannst du dich auch an die Datenschutzbehörde in deinem Land wenden.',
      ],
    },
    {
      heading: '9. Sicherheit',
      blocks: [
        'Die Verbindung zur App ist verschlüsselt (HTTPS). In der Datenbank sieht jede Person nur ihre eigenen Daten. Das ist technisch abgesichert, nicht nur in der App. Passwörter speichern wir nur als unumkehrbaren Hash.',
      ],
    },
    {
      heading: '10. Änderungen',
      blocks: [
        'Wenn sich die App ändert, passen wir diese Erklärung an. Es gilt die Fassung auf dieser Seite. Über wichtige Änderungen informieren wir dich in der App oder per E-Mail.',
      ],
    },
  ],
};
