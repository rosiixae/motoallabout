// Saison-Checklisten: Einwintern (Herbst) und Auswintern (Frühling).
// Quellen pro Punkt: docs/arbeitspakete/ws6.md (ADAC «Motorrad richtig
// einwintern», ACE «Motorrad einwintern» und «Motorradhelme»,
// MOTORRAD «Ratgeber zum Saisonstart», VTS Art. 58, Tipp «Wintervorbereitung»).
// Die Schlüssel (key) werden in der Datenbank gespeichert: nie ändern, nur neue hinzufügen.

export type Season = 'winter' | 'spring';

export type ChecklistItem = {
  key: string;
  title: string;
  hint?: string;
  /** Nur bei diesen Antriebsarten anzeigen (z. B. Kette). Leer = immer. */
  drives?: string[];
  optional?: boolean;
};

export type SeasonChecklist = {
  season: Season;
  title: string;
  intro: string;
  /** Code der Wartungsaufgabe, die nach dem Abhaken eingetragen wird. */
  taskCode: 'winter_prep' | 'spring_check';
  items: ChecklistItem[];
};

export const seasonChecklists: Record<Season, SeasonChecklist> = {
  winter: {
    season: 'winter',
    title: 'Einwintern',
    intro: 'Gut eingewintert startet dein Motorrad im Frühling ohne Ärger. Hake ab, was erledigt ist.',
    taskCode: 'winter_prep',
    items: [
      { key: 'wash', title: 'Gründlich waschen und gut trocknen lassen', hint: 'Streusalz und Schmutz greifen Lack und Metall über den Winter an.' },
      { key: 'protect', title: 'Lack, Chrom und rostanfällige Teile pflegen', hint: 'Mit Pflegemittel behandeln, Auspuff, Felgen und Speichen sparsam mit Konservierungsmittel einsprühen.', optional: true },
      { key: 'chain', title: 'Kette reinigen und schmieren', drives: ['chain'] },
      { key: 'fuel', title: 'Tank richtig füllen', hint: 'Ein Tank aus Stahlblech randvoll füllen, damit er innen nicht rostet. Bei Kunststoff- oder Alutank ist das nicht nötig, siehe Handbuch.' },
      { key: 'oil', title: 'Ölwechsel vor dem Winter', hint: 'Altes Öl am besten vor der Pause wechseln, danach den Motor nicht mehr laufen lassen.', optional: true },
      { key: 'tyres', title: 'Reifendruck etwas erhöhen', hint: 'Etwa 0,5 bar über dem normalen Wert, damit die Reifen keine Standplatten bekommen.' },
      { key: 'battery', title: 'Batterie ausbauen oder ans Erhaltungsladegerät', hint: 'Ausgebaut trocken, kühl und frostfrei lagern und ab und zu nachladen.' },
      { key: 'stand', title: 'Auf einen Ständer stellen', hint: 'So werden die Reifen entlastet. Ohne Ständer alle paar Wochen ein Stück verschieben.' },
      { key: 'cover', title: 'Trocken und gut belüftet abstellen, atmungsaktiv abdecken', hint: 'Keine luftdichte Plastikplane: darunter bildet sich Kondenswasser.' },
      { key: 'plate', title: 'Kontrollschild hinterlegen', hint: 'In der Schweiz kannst du das Schild über den Winter beim Strassenverkehrsamt abgeben und sparst Verkehrssteuer und Versicherung. Bedingungen bei deinem Kanton und deiner Versicherung prüfen.', optional: true },
    ],
  },
  spring: {
    season: 'spring',
    title: 'Auswintern',
    intro: 'Bevor es wieder losgeht: so startest du sicher in die Saison. Hake ab, was erledigt ist.',
    taskCode: 'spring_check',
    items: [
      { key: 'plate', title: 'Kontrollschild abholen, Versicherung aktiv', hint: 'Nur nötig, wenn du das Schild über den Winter hinterlegt hast.', optional: true },
      { key: 'battery', title: 'Batterie laden und anschliessen', hint: 'Zuerst Plus, dann Minus anschliessen.' },
      { key: 'leaks', title: 'Unter dem Motorrad nach Flecken schauen', hint: 'Öl oder Bremsflüssigkeit dürfen nirgends austreten. Auch die Bremsleitungen anschauen.' },
      { key: 'fluids', title: 'Ölstand prüfen', hint: 'Am Peilstab oder Schauglas, Motorrad dabei gerade hinstellen.' },
      { key: 'tyres', title: 'Reifen prüfen: Druck, Risse, Profil', hint: 'Druck kalt auf den Normalwert, Reifenflanken auf Risse prüfen. Profiltiefe mindestens 1,6 mm (gesetzlich), besser deutlich mehr.' },
      { key: 'brakes', title: 'Bremsen prüfen: Beläge, Bremsflüssigkeit, Wirkung', hint: 'Beim Schieben testen: greifen die Bremsen, schleift nichts? Bremsflüssigkeit altert und gehört etwa alle zwei Jahre gewechselt.' },
      { key: 'chain', title: 'Kette spannen und schmieren', drives: ['chain'] },
      { key: 'lights', title: 'Licht, Blinker, Bremslicht und Hupe testen', hint: 'Auch Seitenständer- und Notausschalter.' },
      { key: 'controls', title: 'Bremsen und Kupplung funktionieren einwandfrei' },
      { key: 'gear', title: 'Schutzausrüstung prüfen', hint: 'Helm, Handschuhe, Jacke und Stiefel. Ein Helm, der bei einem Sturz den Boden berührt hat, gehört ersetzt.', optional: true },
      { key: 'mfk', title: 'MFK-Datum im Blick', hint: 'Steht eine Kontrolle an, früh einen Termin planen.' },
      { key: 'first_ride', title: 'Erste Fahrt ruhig angehen', hint: 'Nach der Pause brauchst du ein paar Kilometer, bis alles wieder sitzt. Bleib auch nach den ersten Wochen aufmerksam.' },
    ],
  },
};
