import { anbieter, LEGAL_UPDATED } from './anbieter';
import type { LegalDoc } from './types';

// Impressum (Pflichtangaben nach Art. 3 Abs. 1 lit. s UWG). ENTWURF: Angaben in anbieter.ts.

export const impressum: LegalDoc = {
  title: 'Impressum',
  description: 'Wer hinter MotoAllAbout steht und wie du uns erreichst.',
  updated: LEGAL_UPDATED,
  sections: [
    {
      heading: 'Anbieterin',
      blocks: [anbieter.name, anbieter.strasse, `${anbieter.ort}, ${anbieter.land}`],
    },
    {
      heading: 'Kontakt',
      blocks: [`E-Mail: ${anbieter.email}`, 'Oder über die Seite «Kontakt».'],
    },
    {
      heading: 'Haftung für Inhalte',
      blocks: [
        'Wir stellen die Inhalte mit Sorgfalt zusammen. Wartungsintervalle, Anleitungen und Tipps sind aber Richtwerte. Massgebend sind die Angaben des Herstellers und die Beurteilung einer Fachwerkstatt. Details in den Nutzungsbedingungen.',
      ],
    },
    {
      heading: 'Links',
      blocks: [
        'Für Inhalte externer Websites, auf die wir verlinken, sind deren Betreiber verantwortlich.',
      ],
    },
  ],
};
