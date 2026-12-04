// Inhalt der Seite «Occasion kaufen» (Stand 03.12.2026).
// Quellen: ch.ch (Fahrzeug einlösen/verkaufen), TCS (Amtliche Nachprüfung MFK),
// comparis.ch (Halterwechsel, Motorrad anmelden), BAFU (Strassenverkehr),
// Kantone BL und ZH (Annullation, Fahrzeugwechsel, Wechselschild), Allianz und moneyland (Wechselschild).
// Kantonale Regeln können abweichen – darum verweist der Text aufs Strassenverkehrsamt.

export type Situation = 'erstes' | 'ersatz' | 'zweites';

export type Block = {
  kind: 'text' | 'bullet' | 'tip' | 'info';
  text: string;
  title?: string;
  only?: Situation[];
};

export type Step = {
  title: string;
  numbered?: boolean;
  only?: Situation[];
  blocks: Block[];
};

export type ChecklistGroup = {
  title: string;
  items: { text: string; hint?: string }[];
};

export const situations: { code: Situation; label: string }[] = [
  { code: 'erstes', label: 'Mein erstes Motorrad' },
  { code: 'ersatz', label: 'Ersatz für mein altes' },
  { code: 'zweites', label: 'Zweites Motorrad dazu' },
];

export const steps: Step[] = [
  {
    title: 'Altes Motorrad verkauft oder Totalschaden',
    numbered: false,
    only: ['ersatz'],
    blocks: [
      {
        kind: 'bullet',
        text: 'Verkauft: Du hast deinen Fahrzeugausweis beim Strassenverkehrsamt annullieren lassen und ihn dem Käufer gegeben. Die Schilder behältst du.',
      },
      { kind: 'bullet', text: 'Totalschaden: Lass den Fahrzeugausweis des alten Motorrads jetzt beim Strassenverkehrsamt annullieren.' },
      {
        kind: 'info',
        text: 'Nach der Annullierung hast du meist 14 Tage Zeit: Entweder ein neues Motorrad auf dein Schild einlösen oder das Schild deponieren. Deponierte Schilder bleiben eine Zeit lang für dich reserviert, je nach Kanton z. B. 1 Jahr.',
      },
    ],
  },
  {
    title: 'Wechselschild oder zweite Nummer?',
    numbered: false,
    only: ['zweites'],
    blocks: [
      {
        kind: 'info',
        title: 'Wechselschild',
        text: 'Eine Nummer für beide. Nur eins darf auf der Strasse sein, du schraubst das Schild um. Günstiger: Steuer nur fürs teurere Motorrad, tiefere Prämie.',
      },
      {
        kind: 'info',
        title: 'Zweite Nummer',
        text: 'Jedes Motorrad hat sein eigenes Schild. Beide gleichzeitig fahrbar, z. B. wenn jemand mitfährt. Zwei Versicherungen und zwei Steuern.',
      },
      { kind: 'text', text: 'Wechselschild geht nur mit zwei Motorrädern, die beide dir gehören und im gleichen Kanton stehen.' },
    ],
  },
  {
    title: 'Vorbereiten',
    blocks: [
      { kind: 'bullet', text: 'Versicherung offerieren lassen (Haftpflicht ist Pflicht, Teilkasko freiwillig)', only: ['erstes'] },
      {
        kind: 'bullet',
        text: 'Deiner Versicherung sagen, dass es ein Fahrzeugwechsel ist, und fragen, ob dein Rabatt übernommen wird',
        only: ['ersatz'],
      },
      {
        kind: 'bullet',
        text: 'Entscheiden: Wechselschild oder zweite Nummer, dann Offerte einholen (beide bei der gleichen Versicherung lohnt sich)',
        only: ['zweites'],
      },
      { kind: 'bullet', text: 'Nachschauen, ob eine MFK fällig wird (Schritt 7)' },
    ],
  },
  {
    title: 'Besichtigen und Probe fahren',
    blocks: [{ kind: 'text', text: 'Nimm die Checkliste im Tab «Besichtigung» mit. Probefahrt mindestens 30 Minuten.' }],
  },
  {
    title: 'Papiere prüfen',
    blocks: [
      { kind: 'bullet', text: 'Fahrzeugausweis im Original, Name gleich wie auf der ID des Verkäufers' },
      { kind: 'bullet', text: 'Rahmennummer am Motorrad = Nummer im Ausweis' },
      { kind: 'bullet', text: 'Kein Eintrag «Code 178» (Halterwechsel verboten, z. B. Leasing)' },
      { kind: 'bullet', text: 'Datum der letzten MFK, Serviceheft und Rechnungen' },
      {
        kind: 'tip',
        text: 'Der Fahrzeugausweis muss annulliert sein (Stempel vom Strassenverkehrsamt). Der Verkäufer lässt das bei seinem Amt machen, bevor er ihn dir gibt. Ohne Annullierung kannst du das Motorrad nicht auf dich umschreiben.',
      },
    ],
  },
  {
    title: 'Kaufvertrag und bezahlen',
    blocks: [
      { kind: 'bullet', text: 'Schriftlicher Vertrag (Vorlagen gratis bei TCS oder AXA)' },
      { kind: 'bullet', text: 'Bekannte Mängel und Kilometerstand reinschreiben' },
      { kind: 'bullet', text: 'Bezahlen erst bei Übergabe, gegen Quittung' },
      { kind: 'text', text: 'Du bekommst: annullierten Fahrzeugausweis, alle Schlüssel, Serviceheft.' },
      { kind: 'tip', text: 'Nie vorauszahlen, ohne das Motorrad gesehen zu haben.' },
    ],
  },
  {
    title: 'Versicherungsnachweis bestellen',
    blocks: [
      {
        kind: 'text',
        text: 'Neue Police abschliessen. Die Versicherung schickt den Nachweis elektronisch ans Strassenverkehrsamt deines Wohnkantons.',
        only: ['erstes'],
      },
      {
        kind: 'text',
        text: 'Die Versicherung schickt einen neuen Nachweis für dein bestehendes Kontrollschild, jetzt mit dem neuen Motorrad.',
        only: ['ersatz'],
      },
      {
        kind: 'text',
        text: 'Wechselschild: Nachweis für deine bestehende Nummer, als Wechselschild für beide Motorräder. Zweite Nummer: neue Police wie bei einem ersten Motorrad.',
        only: ['zweites'],
      },
    ],
  },
  {
    title: 'Beim Strassenverkehrsamt anmelden',
    blocks: [
      { kind: 'text', text: 'Abgeben am Schalter oder per Post:' },
      { kind: 'bullet', text: 'Annullierter Fahrzeugausweis des neuen Motorrads' },
      { kind: 'bullet', text: 'Kaufvertrag' },
      { kind: 'bullet', text: 'ID oder Führerausweis' },
      { kind: 'bullet', text: 'Anmeldeformular, falls dein Kanton eins verlangt' },
      { kind: 'bullet', text: 'Deine Schildnummer angeben, falls deponiert: sagen, dass du sie wieder einlösen willst', only: ['ersatz'] },
      {
        kind: 'bullet',
        text: 'Bei Wechselschild: ausdrücklich beantragen, sonst gibt es automatisch eine normale neue Nummer',
        only: ['zweites'],
      },
      {
        kind: 'text',
        text: 'Du bekommst: neuen Fahrzeugausweis und ein neues Kontrollschild. Kosten meist 50 bis 100 Franken.',
        only: ['erstes'],
      },
      { kind: 'text', text: 'Du bekommst: neuen Fahrzeugausweis. Dein altes Schild kommt ans neue Motorrad.', only: ['ersatz'] },
      { kind: 'text', text: 'Du bekommst: einen zweiten Fahrzeugausweis, beim Wechselschild mit derselben Nummer.', only: ['zweites'] },
      { kind: 'tip', text: 'Per Post: Mit der «vorläufigen Verkehrsberechtigung» darfst du bis zu 30 Tage fahren.' },
    ],
  },
  {
    title: 'MFK, falls nötig',
    blocks: [
      { kind: 'bullet', text: 'Weniger als 10 Jahre seit der ersten Zulassung: keine neue Prüfung' },
      { kind: 'bullet', text: 'Älter: je nach Kanton, wenn die letzte Prüfung über 1 oder 2 Jahre her ist' },
      { kind: 'info', text: 'Tipp vom TCS: Am besten ein Motorrad kaufen, dessen letzte MFK höchstens 8 Monate zurückliegt.' },
    ],
  },
  {
    title: 'Motorrad abholen',
    blocks: [
      {
        kind: 'text',
        text: 'Das Kontrollschild gehört dem Verkäufer und bleibt bei ihm. Also zuerst anmelden, dann mit deinem eigenen Schild abholen. Oder mit Anhänger oder Tagesschild.',
        only: ['erstes'],
      },
      {
        kind: 'text',
        text: 'Mit deinem eigenen Schild abholen, sobald die Anmeldung läuft (oder mit der vorläufigen Verkehrsberechtigung).',
        only: ['ersatz'],
      },
      {
        kind: 'text',
        text: 'Wechselschild: Schild vom ersten Motorrad abschrauben und ans neue machen. Das erste bleibt dann stehen. Zweite Nummer: mit dem neuen Schild abholen.',
        only: ['zweites'],
      },
    ],
  },
  {
    title: 'Danach',
    blocks: [
      { kind: 'bullet', text: 'Autobahnvignette (gilt auch fürs Motorrad)' },
      { kind: 'bullet', text: 'Rechnung für die Verkehrsabgaben kommt vom Kanton' },
      { kind: 'bullet', text: 'Altes Motorrad in der App entfernen, neues erfassen', only: ['ersatz'] },
      { kind: 'bullet', text: 'Zweites Motorrad in der App erfassen, damit beide eigene Erinnerungen haben', only: ['zweites'] },
      { kind: 'bullet', text: 'Kilometerstand eintragen, damit die Service-Erinnerungen stimmen' },
    ],
  },
];

export const checklist: ChecklistGroup[] = [
  {
    title: 'Mitnehmen',
    items: [
      { text: 'Taschenlampe, Lappen, Profiltiefenmesser' },
      { text: 'Schieblehre (Messschieber)', hint: 'Damit misst du, wie dick die Bremsscheiben noch sind.' },
      { text: 'Multimeter', hint: 'Damit misst du die Spannung der Batterie.' },
      { text: 'Begleitperson, die sich auskennt' },
      { text: 'Helm, Schutzkleidung, Führerausweis für die Probefahrt' },
    ],
  },
  {
    title: 'Motor',
    items: [
      { text: 'Motor ist kalt beim Start', hint: 'Vorher anfassen. Warm vorgefahren kann Probleme verstecken.' },
      { text: 'Rauch prüfen', hint: 'Blau = verbrennt Öl, weiss und bleibt = Kühlwasser, schwarz = zu fett' },
      { text: 'Kein Klappern, läuft ruhig im Leerlauf' },
      { text: 'Kein Öl unter dem Motor, keine nassen Stellen' },
    ],
  },
  {
    title: 'Fahrwerk und Bremsen',
    items: [
      { text: 'Gabel trocken, nicht ölig an den Dichtungen' },
      { text: 'Lenker dreht leicht von links nach rechts, rastet nicht ein' },
      { text: 'Bremsscheiben ohne tiefe Rillen, Beläge nicht abgefahren' },
      {
        text: 'Bremsscheiben mit der Schieblehre messen',
        hint: 'Die Mindestdicke steht auf der Scheibe, z. B. «MIN TH 4.5». Ist die Scheibe gleich dünn oder dünner, muss sie ersetzt werden.',
      },
      { text: 'Kette lässt sich hinten nicht weit abziehen, Zähne am Ritzel nicht spitz' },
      { text: 'Reifen: Profil mind. 1,6 mm, keine Risse', hint: 'Die DOT-Nummer zeigt das Alter. Ab etwa 5 bis 6 Jahren ersetzen.' },
    ],
  },
  {
    title: 'Zustand',
    items: [
      { text: 'Keine Sturzspuren', hint: 'Kratzer an Hebeln, Spiegeln, Lenkerenden, Fussrasten, Verkleidung' },
      { text: 'Alle Lichter, Blinker, Hupe gehen, Warnleuchten gehen nach dem Start aus' },
      {
        text: 'Batterie mit dem Multimeter messen',
        hint: 'Motor aus: etwa 12,5 bis 12,8 Volt ist gut, unter 12,2 Volt ist die Batterie schwach. Motor läuft: etwa 13,5 bis 14,5 Volt heisst, sie wird richtig geladen.',
      },
      { text: 'Umbauten (z. B. Auspuff) sind zugelassen oder im Ausweis eingetragen' },
    ],
  },
  {
    title: 'Probefahrt',
    items: [
      { text: 'Kupplung rutscht nicht, Gänge gehen sauber rein' },
      { text: 'Fährt geradeaus, ohne zu ziehen, Bremsen greifen gleichmässig' },
    ],
  },
];

export const warnSignals: string[] = [
  'Verkäufer drängt',
  'Keine Papiere oder Ausweis nicht annulliert',
  'Preis viel zu tief',
  'Motor schon warm',
  'Anzahlung vor der Besichtigung verlangt',
];
