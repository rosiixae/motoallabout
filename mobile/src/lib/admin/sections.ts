// Bereiche des Admin-Dashboards. «href» fehlt, solange der Bereich noch nicht gebaut ist.
// Jedes WS4-Paket schaltet hier seinen Bereich frei.

export type AdminSection = { key: string; label: string; href?: string };

export const adminSections: AdminSection[] = [
  { key: 'nutzer', label: 'Nutzer', href: '/admin/nutzer' },
  { key: 'katalog', label: 'Modellkatalog', href: '/admin/katalog' },
  { key: 'inhalte', label: 'Inhalte (Tipps, Warnleuchten)', href: '/admin/inhalte' },
  { key: 'werkstaetten', label: 'Werkstätten' },
  { key: 'postfach', label: 'Postfach' },
  { key: 'system', label: 'System' },
];
