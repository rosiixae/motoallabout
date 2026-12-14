// Kontaktformular (WS2.4): Prüfung der Eingaben und Spam-Schutz in der App.
// Die gleichen Grenzen prüft die Datenbank (Migration 020), die App gibt
// nur früher eine verständliche Meldung.

export const CONTACT_LIMITS = { name: 100, email: 254, messageMin: 10, messageMax: 4000 } as const;

/** Wer das Formular schneller als das abschickt, ist sehr wahrscheinlich ein Bot. */
export const MIN_FILL_MS = 3000;

export type ContactInput = { name: string; email: string; message: string };
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  if (name.length > CONTACT_LIMITS.name) errors.name = `Höchstens ${CONTACT_LIMITS.name} Zeichen.`;
  if (!email) errors.email = 'Bitte gib deine E-Mail-Adresse an, damit wir antworten können.';
  else if (email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email)) errors.email = 'Diese E-Mail-Adresse sieht nicht richtig aus.';
  if (message.length < CONTACT_LIMITS.messageMin) errors.message = `Bitte schreib mindestens ${CONTACT_LIMITS.messageMin} Zeichen.`;
  else if (message.length > CONTACT_LIMITS.messageMax) errors.message = `Höchstens ${CONTACT_LIMITS.messageMax} Zeichen.`;
  return errors;
}

/** Honigtopf ausgefüllt: sehr wahrscheinlich ein Bot. Die App zeigt «Danke», schickt aber nichts. */
export function isHoneypotFilled(honeypot: string): boolean {
  return honeypot.trim() !== '';
}

/**
 * Zu schnell abgeschickt (unter MIN_FILL_MS). Kann auch ein Mensch sein
 * (z. B. Autofill), darum nicht still verwerfen, sondern um einen zweiten Klick bitten.
 */
export function isTooFast(startedAt: number, now: number): boolean {
  return now - startedAt < MIN_FILL_MS;
}

export const TOO_FAST_MESSAGE = 'Bitte prüfe deine Nachricht noch einmal und tippe dann erneut auf «Nachricht senden».';

/** Werte für die Datenbank: getrimmt, leerer Name als null. */
export function toContactRow(input: ContactInput) {
  const name = input.name.trim();
  return { name: name === '' ? null : name, email: input.email.trim().toLowerCase(), message: input.message.trim() };
}

/** Verständliche Meldung zu einem Fehler beim Senden. */
export function contactErrorMessage(err: { message?: string; hint?: string | null } | null): string {
  if (err?.hint?.startsWith('rate_limit') || err?.message === 'too many messages') {
    return 'Es wurden gerade sehr viele Nachrichten gesendet. Bitte versuch es in einer Stunde nochmals.';
  }
  return 'Die Nachricht konnte nicht gesendet werden. Bitte prüfe die Verbindung und versuch es nochmals.';
}
