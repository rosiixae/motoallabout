-- =====================================================================
--  Migration 070 · Saison-Checklisten (WS6, Aufgabe 6.5)
--  Speichert, welche Punkte der Checkliste «Einwintern» bzw.
--  «Auswintern» pro Motorrad und Saison abgehakt sind.
--  Die Punkte selbst stehen in der App (mobile/src/content/saison.ts),
--  hier nur der Schlüssel des Punkts.
-- =====================================================================

create table public.seasonal_checklist_checks (
  id             uuid primary key default gen_random_uuid(),
  motorcycle_id  uuid not null references public.motorcycles(id) on delete cascade,
  season         text not null check (season in ('winter', 'spring')),
  -- Einwintern 2026 = Herbst 2026, Auswintern 2027 = Frühling 2027
  season_year    smallint not null check (season_year between 2000 and 2100),
  item_key       text not null check (char_length(item_key) between 1 and 60),
  checked_at     timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (motorcycle_id, season, season_year, item_key)
);

create index seasonal_checklist_checks_bike_idx
  on public.seasonal_checklist_checks (motorcycle_id, season, season_year);

create trigger seasonal_checklist_checks_set_updated_at
  before update on public.seasonal_checklist_checks
  for each row execute function public.set_updated_at();

alter table public.seasonal_checklist_checks enable row level security;

-- Nur die Besitzerin / der Besitzer des Motorrads
create policy "own seasonal checks" on public.seasonal_checklist_checks
  for all using (private.owns_motorcycle(motorcycle_id))
  with check (private.owns_motorcycle(motorcycle_id));

revoke all on public.seasonal_checklist_checks from anon, authenticated;
grant select, insert, update, delete on public.seasonal_checklist_checks to authenticated;
