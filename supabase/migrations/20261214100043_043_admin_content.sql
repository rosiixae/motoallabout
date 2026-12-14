-- =====================================================================
--  Migration 043 · Admin: Inhalte pflegen (WS4, Paket 4.4)
-- =====================================================================
--  Tipps und Warnleuchten im Admin-Dashboard bearbeiten.
--
--  - Regeln «admin insert/update/delete» mit is_admin() auf tips,
--    tip_translations, warning_lights, warning_light_translations.
--  - Admins dürfen auch Entwürfe lesen (tips.published_at leer oder in
--    der Zukunft). Die App filtert in getTips()/getTip() selber auf
--    veröffentlichte Tipps, damit Entwürfe nicht in der normalen Liste
--    einer Admin-Person erscheinen.
--  - Neue Verknüpfungen tip_sources und warning_light_sources zu den
--    bestehenden Quellen (data_sources): Inhalte brauchen Quellen.
--    Lesen alle, schreiben nur Admins.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array['tips', 'tip_translations', 'warning_lights', 'warning_light_translations'] loop
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Update und Delete auf tips brauchen eine Zeile, die die Person sehen darf.
-- Entwürfe sind für alle unsichtbar («public read published»); darum
-- dürfen Admins tips zusätzlich lesen (Filter in der App: data.ts).
create policy "admin read" on public.tips
  for select to authenticated using ((select public.is_admin()));

-- Texte von Entwürfen waren bisher über «public read» (using true) für
-- alle lesbar. Neu sieht man einen Text nur, wenn man den Tipp sehen darf
-- (veröffentlicht für alle, Entwürfe nur für Admins). Die Unterabfrage
-- läuft mit den Regeln der aufrufenden Person.
drop policy "public read" on public.tip_translations;
create policy "public read" on public.tip_translations
  for select using (exists (select 1 from public.tips t where t.id = tip_translations.tip_id));

-- ---------------------------------------------------------------------
-- Quellen für Tipps und Warnleuchten
-- ---------------------------------------------------------------------
create table public.tip_sources (
  tip_id     uuid not null references public.tips (id) on delete cascade,
  source_id  uuid not null references public.data_sources (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tip_id, source_id)
);

create table public.warning_light_sources (
  warning_light_code text not null references public.warning_lights (code) on delete cascade,
  source_id          uuid not null references public.data_sources (id) on delete cascade,
  created_at         timestamptz not null default now(),
  primary key (warning_light_code, source_id)
);

create index tip_sources_source_idx on public.tip_sources (source_id);
create index warning_light_sources_source_idx on public.warning_light_sources (source_id);

do $$
declare t text;
begin
  foreach t in array array['tip_sources', 'warning_light_sources'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, delete on public.%I to authenticated', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;
