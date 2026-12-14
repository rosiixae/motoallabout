-- =====================================================================
--  Migration 042 · Admin: Modellkatalog pflegen (WS4, Paket 4.3)
-- =====================================================================
--  Alle lesen den Katalog schon («public read»). Neu dürfen Admins ihn
--  auch ändern: Regeln «admin write» mit is_admin() für Einfügen,
--  Ändern und Löschen. Ohne Admin-Rolle greift keine Regel, also
--  bleibt der Katalog für alle anderen nur lesbar.
--
--  Dazu admin_custom_motorcycles(): von Hand erfasste Motorräder
--  (ohne Katalogmodell), gruppiert nach Marke und Modell mit Anzahl.
--  Ohne Besitzerin oder Besitzer, nur was fehlt und wie oft.
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'manufacturers', 'models', 'model_variants', 'data_sources',
    'model_maintenance_intervals', 'model_maintenance_interval_sources',
    'model_variant_sources'
  ] loop
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

create or replace function public.admin_custom_motorcycles()
returns table (
  manufacturer text,
  model        text,
  bikes        integer,
  owners       integer,
  first_at     timestamptz,
  last_at      timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select coalesce(nullif(trim(m.custom_manufacturer), ''), '(ohne Marke)'),
         trim(m.custom_model),
         count(*)::integer,
         count(distinct m.owner_id)::integer,
         min(m.created_at),
         max(m.created_at)
  from public.motorcycles m
  where m.model_variant_id is null
    and m.deleted_at is null
  group by 1, 2
  order by 3 desc, 6 desc;
end;
$$;

revoke execute on function public.admin_custom_motorcycles() from public, anon;
grant execute on function public.admin_custom_motorcycles() to authenticated;
