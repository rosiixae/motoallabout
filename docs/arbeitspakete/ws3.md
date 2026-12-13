# WS3 Konto, Login & Onboarding

Stand: 13.12.2026 · Ordner: `src/app/(auth)/**`, `src/app/onboarding/**`, `src/lib/auth.tsx`, `supabase/templates/` · Migrationen 030–039

## Paket A: Zustimmung, E-Mail-Links, Vorlagen (3.1, 3.2, 3.3)

### Zustimmung bei der Registrierung (Migration 030)
- Registrieren geht nur mit Häkchen bei Nutzungsbedingungen und Datenschutzerklärung (Links auf die WS2-Seiten).
- Gespeichert in `profiles.terms_accepted_at` (Serverzeit) und `profiles.terms_version`.
  Die App schickt `terms_accepted` und `terms_version` als Metadaten mit, der Trigger `private.handle_new_user()` schreibt sie ins Profil.
- Die App kann diese zwei Spalten nicht selbst ändern (Spalten-Rechte). Nachholen oder neuer Fassung zustimmen: `rpc('accept_terms', { p_version })`.
- Fassung: `TERMS_VERSION` in `src/lib/auth.tsx` (heute `2026-12`). **WS2**: bei wesentlicher Änderung der Texte erhöhen.
- Neu in `profiles`: `onboarding_completed_at` (für Paket B). Bestehende Konten gelten als erledigt.
- Profile legt nur noch der Trigger an (`insert` für die App entzogen; die App hat nie selbst eingefügt).

### Links aus E-Mails
- Links in Mails führen immer in die Webapp (`WEB_APP_URL` bzw. die aktuelle Domain im Browser), auch wenn sie in der Handy-App angefordert wurden.
- `/bestaetigt`: Ziel nach «E-Mail bestätigen». Zeigt «bestätigt» oder «Link abgelaufen».
- `/passwort-neu`: Ziel nach «Passwort zurücksetzen». Neues Passwort zweimal eingeben. Ohne gültigen Link: Hinweis und Knopf «Neuen Link anfordern».
- In der Handy-App: auf «Passwort vergessen» kann man nach dem Senden den **Code aus dem Mail** eingeben und landet dann auf «Neues Passwort». Der Code steht erst im Mail, wenn die Vorlage `recovery.html` eingespielt ist.
- `useAuth()` liefert neu `recovery` (Anmeldung kam aus einem Passwort-Link). `authLinkError` enthält einen Fehler aus der Link-Adresse.

### E-Mail-Vorlagen
- Deutsch, in `supabase/templates/`. Einspielen von Hand im Dashboard: Anleitung in `supabase/templates/README.md`.

## Was Rosalie tun muss
1. Vorlagen im Supabase-Dashboard einfügen (Anleitung `supabase/templates/README.md`, ca. 5 Minuten).
2. Prüfen, dass unter Authentication → URL Configuration → Redirect URLs `https://motoallabout-mobile.vercel.app/**` steht.
3. Authentication → Passwords: «Leaked Password Protection» einschalten (Fehlermeldung dafür ist in der App schon auf Deutsch).

## Offen / nächste Pakete
- B (3.4): Onboarding nach erster Anmeldung (Name → Motorrad → km-Stand → Erinnerungen), fehlende Zustimmung bei bestehenden Konten nachholen.
- C (3.7): Daten-Export für Nutzer (JSON/CSV).
- 3.3 Absender/SMTP: mit WS7 (eigene Domain, Mail-Dienst).
- 3.5 Bot-Schutz und 3.6 Google/Apple/Magic Link: warten auf Rosalies Antworten im Fragebogen.
