import { LegalPage } from '@/components/PublicPage';
import { nutzungsbedingungen } from '@/content/legal/nutzungsbedingungen';

// Text in content/legal/nutzungsbedingungen.ts, Angaben zur Anbieterin in content/legal/anbieter.ts.
export default function NutzungsbedingungenSeite() {
  return <LegalPage doc={nutzungsbedingungen} />;
}
