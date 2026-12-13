# MotoAllAbout als Webapp (PWA) auf Vercel

Die App läuft auch im Browser. Auf dem Handy kann man sie «installieren»:

- **iPhone (Safari):** Teilen-Knopf → «Zum Home-Bildschirm».
- **Android (Chrome):** Menü (⋮) → «App installieren» bzw. «Zum Startbildschirm hinzufügen».

Dann hat sie ein eigenes Symbol und öffnet sich ohne Browser-Leiste.

## Einmal einrichten: Vercel

1. <https://vercel.com/signup> öffnen → **Hobby** (gratis) → **Continue with GitHub**.
2. **Add New… → Project** → beim Repo `motoallabout` auf **Import**.
3. Bei **Root Directory** auf **Edit** und den Ordner `mobile` wählen.
4. Alles andere so lassen (steht in `mobile/vercel.json`) → **Deploy**.
5. Nach 2–3 Minuten erscheint die Adresse, z. B. `https://motoallabout.vercel.app`.

Ab jetzt: Jede Änderung auf `main` geht automatisch online. Pull Requests bekommen eine eigene Vorschau-Adresse.

## Einmal einrichten: Supabase (Links in den E-Mails)

Supabase → Projekt → **Authentication → URL Configuration**:

- **Site URL:** die Vercel-Adresse, z. B. `https://motoallabout.vercel.app`
- **Redirect URLs:** `https://motoallabout.vercel.app/**` hinzufügen

Sonst führt der Link in der Bestätigungs-E-Mail ins Leere.

## Was im Web anders ist

- **Mitteilungen** (Erinnerungen) muss man im Browser einmal einschalten: Profil → Erinnerungen. Auf dem iPhone geht das nur in der installierten Webapp (ab iOS 16.4). Details: `docs/arbeitspakete/ws5.md`.
- **Passwort vergessen:** Der Link im Mail meldet dich an und öffnet «Persönliche Angaben». Dort ein neues Passwort setzen.
- Das Symbol (oranges «M») ist ein Platzhalter bis zum richtigen App-Icon (Phase 11).

## Selbst ausprobieren (Mac)

```
cd ~/Downloads/motoallabout-main/mobile
npm install
npm run web
```
