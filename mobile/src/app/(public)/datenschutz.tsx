import { LegalPage } from '@/components/PublicPage';
import { datenschutz } from '@/content/legal/datenschutz';

// Text in content/legal/datenschutz.ts, Angaben zur Anbieterin in content/legal/anbieter.ts.
export default function DatenschutzSeite() {
  return <LegalPage doc={datenschutz} />;
}
