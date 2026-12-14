// Angaben zur Anbieterin. Einzige Stelle für Name, Adresse und Kontakt:
// Impressum, Datenschutz, Nutzungsbedingungen und Kontakt lesen von hier.
//
// OFFEN (Fragebogen «anbieter» und «kontakt»): Rosalie trägt die echten
// Angaben ein bzw. bestätigt sie. Solange `complete` false ist, zeigen die
// Seiten einen Hinweis, dass die Angaben noch folgen.

export const anbieter = {
  complete: false,
  name: '[Name der Anbieterin folgt]',
  strasse: '[Strasse und Nr. folgen]',
  ort: '[PLZ und Ort folgen]',
  land: 'Schweiz',
  email: '[E-Mail-Adresse folgt]',
  /** Ort für den Gerichtsstand (Sitz/Wohnort der Anbieterin). */
  gerichtsstand: '[Ort folgt]',
};

/** Stand aller Rechtstexte. */
export const LEGAL_UPDATED = '14.12.2026';
