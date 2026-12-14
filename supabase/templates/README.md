# E-Mail-Vorlagen (Supabase Auth)

Deutsche Vorlagen für die Mails, die Supabase beim Registrieren, Passwort-Zurücksetzen usw. verschickt.
Farben wie in `mobile/src/theme/theme.tsx` (Akzent Orange). Mit dem Designkit (WS8) hier anpassen.

**Wichtig:** Die GitHub-Integration spielt diese Dateien nicht automatisch ein (siehe `supabase/config.toml`).
Sie müssen einmal von Hand im Supabase-Dashboard eingefügt werden.

## Einspielen (ca. 5 Minuten)

Supabase-Dashboard → Projekt MotoAllAbout → **Authentication → Emails → Templates**. Für jede Vorlage:
Betreff eintragen, den ganzen Inhalt der Datei in «Message body» einfügen, speichern.

| Vorlage im Dashboard | Datei | Betreff |
|---|---|---|
| Confirm sign up | `confirmation.html` | Bitte bestätige deine E-Mail für MotoAllAbout |
| Reset password | `recovery.html` | Neues Passwort für MotoAllAbout |
| Change email address | `email_change.html` | Neue E-Mail-Adresse für MotoAllAbout bestätigen |
| Magic link | `magic_link.html` | Dein Anmelde-Link für MotoAllAbout |
| Reauthentication | `reauthentication.html` | Dein Bestätigungs-Code für MotoAllAbout |

«Invite user» wird nicht gebraucht (keine Einladungen).

## Weitere Einstellungen im Dashboard

- **Authentication → URL Configuration → Redirect URLs** muss `https://motoallabout-mobile.vercel.app/**` enthalten
  (bei eigener Domain auch diese). Sonst landen die Links aus den Mails auf der Startseite statt auf
  `/bestaetigt` bzw. `/passwort-neu`.
- **Absender «MotoAllAbout»** und mehr als ein paar Mails pro Stunde gehen erst mit eigenem SMTP-Dienst
  (Authentication → Emails → SMTP Settings). Das richtet WS7 zusammen mit der eigenen Domain ein.

## Platzhalter

`{{ .ConfirmationURL }}` Link, `{{ .Token }}` Code zum Eingeben in der App, `{{ .Email }}` / `{{ .NewEmail }}` Adressen.
Der Code in `recovery.html` wird auf der Seite «Passwort vergessen» der App gebraucht: ohne diese Vorlage
funktioniert dort nur der Link.
