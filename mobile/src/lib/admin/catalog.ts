// Modellkatalog im Admin-Dashboard (WS4, Paket 4.3).
// Schreiben erlauben die Regeln «admin insert/update/delete» (Migration 042) nur Admins.

import { supabase } from '@/lib/supabase';

function check<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function checkOk(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

export type DataStatus = 'verified' | 'to_check' | 'open';

export const STATUS_LABEL: Record<DataStatus, string> = { verified: 'geprüft', to_check: 'prüfen', open: 'offen' };
export const STATUS_ORDER: DataStatus[] = ['open', 'to_check', 'verified'];

export type CatalogListItem = {
  id: string;
  label: string | null;
  year_from: number | null;
  year_to: number | null;
  data_status_code: DataStatus;
  updated_at: string;
  models: { id: string; name: string; is_active: boolean; manufacturers: { name: string } | null } | null;
  model_maintenance_intervals: { data_status_code: DataStatus }[];
};

export type Source = { id: string; code: string; title: string | null; url: string | null; accessed_on: string | null };

export type CatalogInterval = {
  id: string;
  task_type_code: string;
  interval_km: number | null;
  interval_period: string | null;
  first_at_km: number | null;
  data_status_code: DataStatus;
  notes: string | null;
  model_maintenance_interval_sources: { data_sources: Source | null }[];
};

export type CatalogVariant = {
  id: string;
  model_id: string;
  label: string | null;
  year_from: number | null;
  year_to: number | null;
  engine_cc: number | null;
  oil_spec: string | null;
  oil_capacity_with_filter_l: number | null;
  data_status_code: DataStatus;
  notes: string | null;
  updated_at: string;
  models: {
    id: string;
    name: string;
    category_code: string;
    drive_type_code: string | null;
    is_active: boolean;
    manufacturers: { id: string; name: string } | null;
  } | null;
  model_variant_sources: { data_sources: Source | null }[];
  model_maintenance_intervals: CatalogInterval[];
};

export type CodeName = { code: string; name: string; drive_type_code?: string | null };

export function variantTitle(v: { label: string | null; year_from: number | null; year_to: number | null; models: { name: string; manufacturers: { name: string } | null } | null }): string {
  const name = [v.models?.manufacturers?.name, v.models?.name].filter(Boolean).join(' ') || 'Modell';
  return name;
}

export function variantSub(v: { label: string | null; year_from: number | null; year_to: number | null }): string {
  const years = v.year_from ? `${v.year_from}–${v.year_to ?? 'heute'}` : null;
  return [v.label, years].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------------
// Lesen
// ---------------------------------------------------------------------
export async function fetchCatalogList(): Promise<CatalogListItem[]> {
  const rows = check<CatalogListItem[]>(
    await supabase
      .from('model_variants')
      .select('id, label, year_from, year_to, data_status_code, updated_at, models(id, name, is_active, manufacturers(name)), model_maintenance_intervals(data_status_code)')
      .limit(2000),
  );
  return rows.sort((a, b) => variantTitle(a).localeCompare(variantTitle(b), 'de') || (a.year_from ?? 0) - (b.year_from ?? 0));
}

export async function fetchCatalogVariant(id: string): Promise<CatalogVariant> {
  const v = check<CatalogVariant>(
    await supabase
      .from('model_variants')
      .select(
        'id, model_id, label, year_from, year_to, engine_cc, oil_spec, oil_capacity_with_filter_l, data_status_code, notes, updated_at, ' +
          'models(id, name, category_code, drive_type_code, is_active, manufacturers(id, name)), ' +
          'model_variant_sources(data_sources(id, code, title, url, accessed_on)), ' +
          'model_maintenance_intervals(id, task_type_code, interval_km, interval_period, first_at_km, data_status_code, notes, model_maintenance_interval_sources(data_sources(id, code, title, url, accessed_on)))',
      )
      .eq('id', id)
      .single(),
  );
  return v;
}

export async function fetchTaskTypes(): Promise<CodeName[]> {
  const rows = check<{ code: string; name_i18n: { de?: string }; drive_type_code: string | null }[]>(
    await supabase.from('maintenance_task_types').select('code, name_i18n, drive_type_code').order('sort_order'),
  );
  return rows.map((r) => ({ code: r.code, name: r.name_i18n.de ?? r.code, drive_type_code: r.drive_type_code }));
}

export async function fetchCategories(): Promise<CodeName[]> {
  const rows = check<{ code: string; name_i18n: { de?: string } }[]>(await supabase.from('bike_categories').select('code, name_i18n').order('sort_order'));
  return rows.map((r) => ({ code: r.code, name: r.name_i18n.de ?? r.code }));
}

export async function fetchDriveTypes(): Promise<CodeName[]> {
  const rows = check<{ code: string; name_i18n: { de?: string } }[]>(await supabase.from('drive_types').select('code, name_i18n').order('sort_order'));
  return rows.map((r) => ({ code: r.code, name: r.name_i18n.de ?? r.code }));
}

export async function fetchManufacturers(): Promise<{ id: string; name: string }[]> {
  return check(await supabase.from('manufacturers').select('id, name').order('name'));
}

export async function fetchSources(): Promise<Source[]> {
  return check(await supabase.from('data_sources').select('id, code, title, url, accessed_on').order('code'));
}

export type CustomMotorcycleGroup = { manufacturer: string; model: string; bikes: number; owners: number; first_at: string; last_at: string };

export async function fetchCustomMotorcycles(): Promise<CustomMotorcycleGroup[]> {
  const { data, error } = await supabase.rpc('admin_custom_motorcycles');
  if (error) throw new Error(error.message);
  return (data ?? []) as CustomMotorcycleGroup[];
}

// ---------------------------------------------------------------------
// Schreiben
// ---------------------------------------------------------------------
export type VariantChanges = Partial<
  Pick<CatalogVariant, 'label' | 'year_from' | 'year_to' | 'engine_cc' | 'oil_spec' | 'oil_capacity_with_filter_l' | 'data_status_code' | 'notes'>
>;

export async function updateVariant(id: string, changes: VariantChanges): Promise<void> {
  checkOk(await supabase.from('model_variants').update(changes).eq('id', id));
}

export async function updateModel(id: string, changes: { name?: string; category_code?: string; drive_type_code?: string | null; is_active?: boolean }): Promise<void> {
  checkOk(await supabase.from('models').update(changes).eq('id', id));
}

export type IntervalValues = {
  interval_km: number | null;
  interval_months: number | null;
  first_at_km: number | null;
  data_status_code: DataStatus;
  notes: string | null;
};

function intervalRow(v: IntervalValues) {
  return {
    interval_km: v.interval_km,
    interval_period: v.interval_months ? `${v.interval_months} months` : null,
    first_at_km: v.first_at_km,
    data_status_code: v.data_status_code,
    notes: v.notes,
  };
}

export async function updateInterval(id: string, values: IntervalValues): Promise<void> {
  checkOk(await supabase.from('model_maintenance_intervals').update(intervalRow(values)).eq('id', id));
}

export async function setIntervalStatus(id: string, status: DataStatus): Promise<void> {
  checkOk(await supabase.from('model_maintenance_intervals').update({ data_status_code: status }).eq('id', id));
}

export async function createInterval(variantId: string, taskType: string, values: IntervalValues): Promise<void> {
  checkOk(await supabase.from('model_maintenance_intervals').insert({ model_variant_id: variantId, task_type_code: taskType, ...intervalRow(values) }));
}

export async function deleteInterval(id: string): Promise<void> {
  checkOk(await supabase.from('model_maintenance_intervals').delete().eq('id', id));
}

export async function linkVariantSource(variantId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('model_variant_sources').upsert({ model_variant_id: variantId, source_id: sourceId }, { ignoreDuplicates: true }));
}

export async function unlinkVariantSource(variantId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('model_variant_sources').delete().eq('model_variant_id', variantId).eq('source_id', sourceId));
}

export async function linkIntervalSource(intervalId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('model_maintenance_interval_sources').upsert({ interval_id: intervalId, source_id: sourceId }, { ignoreDuplicates: true }));
}

export async function unlinkIntervalSource(intervalId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('model_maintenance_interval_sources').delete().eq('interval_id', intervalId).eq('source_id', sourceId));
}

export async function createSource(values: { code: string; title: string; url: string | null; accessed_on: string | null }): Promise<Source> {
  return check(await supabase.from('data_sources').insert(values).select('id, code, title, url, accessed_on').single());
}

/** Nächster freier Quellen-Code mit Präfix «A» (Admin), z. B. «A3». */
export function nextSourceCode(sources: Source[]): string {
  const used = sources.map((s) => s.code.match(/^A(\d+)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => Number(m[1]));
  return `A${(used.length ? Math.max(...used) : 0) + 1}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export type NewModel = {
  manufacturerId: string | null;
  newManufacturer: string | null;
  name: string;
  category_code: string;
  drive_type_code: string | null;
  label: string | null;
  year_from: number | null;
  year_to: number | null;
};

/** Legt (falls nötig) die Marke, das Modell und eine erste Variante an. Gibt die Varianten-ID zurück. */
export async function createModelWithVariant(m: NewModel): Promise<string> {
  let manufacturerId = m.manufacturerId;
  if (!manufacturerId) {
    const name = (m.newManufacturer ?? '').trim();
    const created = check<{ id: string }>(await supabase.from('manufacturers').insert({ name, slug: slugify(name) }).select('id').single());
    manufacturerId = created.id;
  }
  const model = check<{ id: string }>(
    await supabase
      .from('models')
      .insert({ manufacturer_id: manufacturerId, name: m.name.trim(), slug: slugify(m.name), category_code: m.category_code, drive_type_code: m.drive_type_code })
      .select('id')
      .single(),
  );
  const variant = check<{ id: string }>(
    await supabase
      .from('model_variants')
      .insert({ model_id: model.id, label: m.label, year_from: m.year_from, year_to: m.year_to, data_status_code: 'open' })
      .select('id')
      .single(),
  );
  return variant.id;
}

export function catalogErrorText(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('duplicate key') && m.includes('slug')) return 'Diesen Namen gibt es schon.';
  if (m.includes('duplicate key') && m.includes('code')) return 'Diesen Quellen-Code gibt es schon.';
  if (m.includes('duplicate key')) return 'Diesen Eintrag gibt es schon.';
  if (m.includes('row-level security') || m.includes('not allowed') || m.includes('permission')) return 'Dafür fehlt die Admin-Berechtigung.';
  if (m.includes('check constraint')) return 'Ein Wert passt nicht (z. B. Jahr oder Kilometer). Bitte prüfen.';
  return 'Etwas hat nicht geklappt. Bitte versuche es nochmals.';
}
