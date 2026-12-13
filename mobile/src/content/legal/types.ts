// Aufbau der Rechtstexte. Ein Block ist ein Absatz (string) oder eine Aufzählung.
export type LegalBlock = string | { list: string[] };
export type LegalSection = { heading: string; blocks: LegalBlock[] };
export type LegalDoc = {
  title: string;
  /** Kurzbeschreibung für Suchmaschinen. */
  description: string;
  /** Stand des Textes, z. B. «13.12.2026». */
  updated: string;
  intro?: LegalBlock[];
  sections: LegalSection[];
};
