// Saison-Checklisten: Einwintern (Herbst) und Auswintern (Frühling).
// Allgemeine Pflegeschritte, wie sie Hersteller-Handbücher und der
// Tipp «Wintervorbereitung» empfehlen. Die Schlüssel (key) werden in der
// Datenbank gespeichert: nie ändern, nur neue hinzufügen.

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
      { key: 'protect', title: 'Lack und blanke Metallteile pflegen', hint: 'Ein Pflegemittel oder Korrosionsschutz-Spray schützt vor Rost.', optional: true },
      { key: 'chain', title: 'Kette reinigen und schmieren', drives: ['chain'] },
      { key: 'fuel', title: 'Volltanken', hint: 'Ein voller Tank rostet innen nicht. Ein Benzin-Stabilisator hält den Treibstoff frisch.' },
      { key: 'oil', title: 'Ölwechsel vor dem Winter, wenn er bald fällig ist', hint: 'Altes Öl enthält Säuren und Wasser, die über den Winter im Motor stehen.', optional: true },
      { key: 'tyres', title: 'Reifendruck etwas erhöhen', hint: 'Etwa 0,5 bar über dem normalen Wert, damit die Reifen keine flachen Stellen bekommen.' },
      { key: 'battery', title: 'Batterie ans Erhaltungsladegerät oder ausbauen', hint: 'Ausgebaut kühl, trocken und frostfrei lagern und alle paar Wochen nachladen.' },
      { key: 'stand', title: 'Auf einen Ständer stellen', hint: 'So stehen die Räder nicht auf dem Boden. Ohne Ständer alle paar Wochen ein Stück verschieben.' },
      { key: 'exhaust', title: 'Auspuff-Ende und Ansaugung abdecken', hint: 'Gegen Feuchtigkeit und Mäuse. Einen Zettel an den Lenker kleben, damit du es im Frühling nicht vergisst.', optional: true },
      { key: 'cover', title: 'Trocken und frostfrei abstellen, atmungsaktiv abdecken', hint: 'Keine Plastikplane: darunter bildet sich Kondenswasser.' },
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
      { key: 'covers', title: 'Abdeckungen an Auspuff und Ansaugung entfernen' },
      { key: 'battery', title: 'Batterie laden und anschliessen', hint: 'Zuerst Plus, dann Minus anschliessen.' },
      { key: 'leaks', title: 'Unter dem Motorrad nach Flecken schauen', hint: 'Öl, Kühlflüssigkeit oder Bremsflüssigkeit dürfen nirgends austreten.' },
      { key: 'fluids', title: 'Ölstand und Kühlflüssigkeit prüfen' },
      { key: 'tyres', title: 'Reifen prüfen: Druck, Risse, Profil', hint: 'Druck auf den Normalwert. Profiltiefe mindestens 1,6 mm (gesetzlich), besser deutlich mehr.' },
      { key: 'brakes', title: 'Bremsen prüfen: Beläge, Bremsflüssigkeit, Wirkung', hint: 'Vorsichtig im Stand und dann langsam testen. Rostige Scheiben werden nach ein paar Bremsungen wieder blank.' },
      { key: 'chain', title: 'Kette spannen und schmieren', drives: ['chain'] },
      { key: 'lights', title: 'Licht, Blinker, Bremslicht und Hupe testen' },
      { key: 'controls', title: 'Gas, Kupplung und Lenkung leichtgängig' },
      { key: 'screws', title: 'Spiegel und lose Schrauben festziehen' },
      { key: 'gear', title: 'Schutzausrüstung prüfen', hint: 'Helm, Handschuhe, Jacke und Stiefel. Ein Helm nach einem Sturz gehört ersetzt.' },
      { key: 'mfk', title: 'MFK-Datum im Blick', hint: 'Steht eine Kontrolle an, früh einen Termin planen.' },
      { key: 'first_ride', title: 'Erste Fahrt ruhig angehen', hint: 'Kalte Reifen haben wenig Haftung, und nach der Pause brauchst auch du ein paar Kilometer.' },
    ],
  },
};
