import { LegalPage } from '@/components/PublicPage';
import { impressum } from '@/content/legal/impressum';

// Text in content/legal/impressum.ts, Angaben zur Anbieterin in content/legal/anbieter.ts.
export default function ImpressumSeite() {
  return <LegalPage doc={impressum} />;
}
