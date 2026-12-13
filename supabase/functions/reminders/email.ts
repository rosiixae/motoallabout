// E-Mail-Versand mit austauschbarem Anbieter.
// Welcher Dienst genutzt wird, steht in den Edge-Function-Secrets:
//   EMAIL_PROVIDER = resend      (heute einziger Anbieter, weitere hier ergänzen)
//   RESEND_API_KEY = re_…        (geheim, nur als Secret)
//   EMAIL_FROM     = "MotoAllAbout <erinnerung@deine-domain.ch>"
// Ist nichts eingerichtet, gibt emailProviderFromEnv() null zurück und es
// werden keine E-Mails verschickt (Web-Push läuft trotzdem).

export type EmailMessage = { to: string; subject: string; text: string; html: string };

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}

class ResendProvider implements EmailProvider {
  readonly name = 'resend';
  constructor(private apiKey: string, private from: string) {}

  async send(m: EmailMessage): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.from, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
    });
    if (!res.ok) {
      // Antwort kürzen: keine Adressen oder Inhalte ins Protokoll
      throw new Error(`resend ${res.status}`);
    }
    await res.body?.cancel();
  }
}

export function emailProviderFromEnv(env: (key: string) => string | undefined = (k) => Deno.env.get(k)): EmailProvider | null {
  const provider = (env('EMAIL_PROVIDER') ?? '').trim().toLowerCase();
  const from = env('EMAIL_FROM');
  if (provider === 'resend') {
    const key = env('RESEND_API_KEY');
    if (!key || !from) return null;
    return new ResendProvider(key, from);
  }
  return null;
}
