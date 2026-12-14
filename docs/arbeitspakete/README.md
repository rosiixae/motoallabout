# Arbeitspakete bis zum Launch

Jeder Workstream (WS) führt hier seine eigene Datei `<ws>.md` mit Stand, Entscheidungen und offenen Punkten.
`ROADMAP.md` bleibt für den Überblick und wird von den Workstreams nicht geändert (sonst gibt es Konflikte).

| WS | Thema | Datei |
|---|---|---|
| WS1 | Fundament (Admin-Rolle, Routing, Statistik-Ereignisse) | [ws1.md](ws1.md) |
| WS2 | Landingpage & Rechtliches | [ws2.md](ws2.md) |
| WS3 | Konto, Login & Onboarding | [ws3.md](ws3.md) |
| WS4 | Admin-Dashboard | [ws4.md](ws4.md) |
| WS5 | PWA & Erinnerungen | [ws5.md](ws5.md) |
| WS6 | Neue Funktionen | ws6.md |
| WS7 | Launch & Betrieb | ws7.md |

## Regeln für alle Workstreams

1. **Design-neutral bauen**: nur Bausteine aus `mobile/src/components/ui.tsx` und Farben/Schriften aus `mobile/src/theme/theme.tsx`. Keine neuen fest codierten Farben, Schriften oder Abstände. Neue wiederverwendbare Bausteine kommen additiv in `ui.tsx`. So lässt sich das Designkit später an einer Stelle einspielen.
2. **Eigene Ordner**: jeder Workstream arbeitet in seinen Ordnern (Tabelle unten). Geteilte Dateien (`_layout.tsx`, `types.ts`, `ui.tsx`) nur additiv ändern.
3. **Migrationen**: Dateiname `YYYYMMDDHHMMSS_<nr>_<name>.sql`, Nummer aus dem Bereich des Workstreams. Jede neue Tabelle mit RLS und ausdrücklichen `grant`s (das Schema vergibt keine Rechte automatisch, siehe Migration 001). Der Zeitstempel muss eindeutig sein: vor dem Push mit `main` und den offenen PRs vergleichen (`supabase/migrations/`). Danach Security Advisors prüfen.
4. **Doku**: in `docs/arbeitspakete/<ws>.md`, nicht in `ROADMAP.md`.
5. **Texte**: Deutsch, Schweizer Schreibweise (kein ß), einfach.
6. **PRs**: klein halten (ein Paket = ein PR). PR-Agent und QM-Agent müssen beide GO geben, erst dann mergen.

| WS | Ordner/Dateien | Migrationen |
|---|---|---|
| WS1 Fundament | `src/app/_layout.tsx`, `src/components/StartGate.tsx`, `src/lib/roles.ts`, `src/lib/track.ts`, `docs/` | 011–019 |
| WS2 Landing & Recht | `src/app/(public)/**`, `src/components/PublicPage.tsx`, `src/content/legal/**`, `public/` (Meta/OG) | 020–029 |
| WS3 Konto & Login | `src/app/(auth)/**`, `src/app/onboarding/**`, `src/lib/auth.tsx`, `supabase/templates/` | 030–039 |
| WS4 Admin | `src/app/admin/**`, `src/lib/admin/**` | 040–059 |
| WS5 PWA & Erinnerungen | `public/sw.js`, `public/manifest.webmanifest`, `src/lib/notifications*.ts`, `supabase/functions/**` | 060–069 |
| WS6 Neue Funktionen | `src/app/wartung/**`, `src/app/fahrzeug/**`, `src/app/kosten/**`, `src/lib/export/**` | 070–089 |
| WS7 Launch & Betrieb | `.github/workflows/**`, `e2e/**`, `mobile/vercel.json` | 090–099 |

(Pfade unter `src/` liegen in `mobile/`.)
