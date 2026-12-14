// Inhalte im Admin-Dashboard: Tipps und Warnleuchten (WS4, Paket 4.4).
// Schreiben erlauben die Regeln «admin …» aus Migration 043 nur Admins.

import { slugify, type Source } from '@/lib/admin/catalog';
import { supabase } from '@/lib/supabase';

function check<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function checkOk(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

const SOURCE_FIELDS = 'id, code, title, url, accessed_on';

// ---------------------------------------------------------------------
// Tipps
// ---------------------------------------------------------------------
export type AdminTip = {
  id: string;
  category_code: string;
  slug: string;
  difficulty: number | null;
  published_at: string | null;
  sort_order: number;
  updated_at: string;
  tip_translations: { locale_code: string; title: string; summary: string | null; body_md: string }[];
  tip_sources: { data_sources: Source | null }[];
};

export function tipIsPublished(t: Pick<AdminTip, 'published_at'>): boolean {
  return !!t.published_at && new Date(t.published_at) <= new Date();
}

export function tipDe(t: Pick<AdminTip, 'tip_translations'>) {
  return t.tip_translations.find((x) => x.locale_code === 'de') ?? null;
}

export async function fetchAdminTips(): Promise<AdminTip[]> {
  return check(
    await supabase
      .from('tips')
      .select(`id, category_code, slug, difficulty, published_at, sort_order, updated_at, tip_translations(locale_code, title, summary, body_md), tip_sources(data_sources(${SOURCE_FIELDS}))`)
      .order('category_code')
      .order('sort_order'),
  );
}

export async function fetchAdminTip(id: string): Promise<AdminTip> {
  return check(
    await supabase
      .from('tips')
      .select(`id, category_code, slug, difficulty, published_at, sort_order, updated_at, tip_translations(locale_code, title, summary, body_md), tip_sources(data_sources(${SOURCE_FIELDS}))`)
      .eq('id', id)
      .single(),
  );
}

export async function fetchTipCategories(): Promise<{ code: string; name: string }[]> {
  const rows = check<{ code: string; name_i18n: { de?: string } }[]>(await supabase.from('tip_categories').select('code, name_i18n').order('sort_order'));
  return rows.map((r) => ({ code: r.code, name: r.name_i18n.de ?? r.code }));
}

export type TipValues = {
  category_code: string;
  difficulty: number | null;
  sort_order: number;
  title: string;
  summary: string | null;
  body_md: string;
};

/** Neuen Tipp als Entwurf anlegen. Gibt die ID zurück. */
export async function createTip(v: TipValues): Promise<string> {
  const tip = check<{ id: string }>(
    await supabase
      .from('tips')
      .insert({ category_code: v.category_code, slug: slugify(v.title), difficulty: v.difficulty, sort_order: v.sort_order, published_at: null })
      .select('id')
      .single(),
  );
  checkOk(await supabase.from('tip_translations').insert({ tip_id: tip.id, locale_code: 'de', title: v.title, summary: v.summary, body_md: v.body_md }));
  return tip.id;
}

export async function updateTip(id: string, v: TipValues): Promise<void> {
  checkOk(await supabase.from('tips').update({ category_code: v.category_code, difficulty: v.difficulty, sort_order: v.sort_order }).eq('id', id));
  checkOk(
    await supabase
      .from('tip_translations')
      .upsert({ tip_id: id, locale_code: 'de', title: v.title, summary: v.summary, body_md: v.body_md }, { onConflict: 'tip_id,locale_code' }),
  );
}

export async function setTipPublished(id: string, published: boolean): Promise<void> {
  checkOk(await supabase.from('tips').update({ published_at: published ? new Date().toISOString() : null }).eq('id', id));
}

export async function deleteTip(id: string): Promise<void> {
  checkOk(await supabase.from('tips').delete().eq('id', id));
}

export async function linkTipSource(tipId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('tip_sources').upsert({ tip_id: tipId, source_id: sourceId }, { ignoreDuplicates: true }));
}

export async function unlinkTipSource(tipId: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('tip_sources').delete().eq('tip_id', tipId).eq('source_id', sourceId));
}

// ---------------------------------------------------------------------
// Warnleuchten
// ---------------------------------------------------------------------
export type AdminWarningLight = {
  code: string;
  severity_code: string;
  colors: string | null;
  is_standardized: boolean;
  sort_order: number;
  updated_at: string;
  warning_light_translations: { locale_code: string; name: string; aliases: string | null; meaning: string; action: string }[];
  warning_light_sources: { data_sources: Source | null }[];
};

export function lightDe(w: Pick<AdminWarningLight, 'warning_light_translations'>) {
  return w.warning_light_translations.find((x) => x.locale_code === 'de') ?? null;
}

const LIGHT_FIELDS = `code, severity_code, colors, is_standardized, sort_order, updated_at, warning_light_translations(locale_code, name, aliases, meaning, action), warning_light_sources(data_sources(${SOURCE_FIELDS}))`;

export async function fetchAdminWarningLights(): Promise<AdminWarningLight[]> {
  return check(await supabase.from('warning_lights').select(LIGHT_FIELDS).order('sort_order'));
}

export async function fetchAdminWarningLight(code: string): Promise<AdminWarningLight> {
  return check(await supabase.from('warning_lights').select(LIGHT_FIELDS).eq('code', code).single());
}

export async function fetchSeverities(): Promise<{ code: string; name: string }[]> {
  const rows = check<{ code: string; name_i18n: { de?: string } }[]>(await supabase.from('warning_severities').select('code, name_i18n').order('sort_order'));
  return rows.map((r) => ({ code: r.code, name: r.name_i18n.de ?? r.code }));
}

export type WarningLightValues = {
  severity_code: string;
  colors: string | null;
  is_standardized: boolean;
  name: string;
  aliases: string | null;
  meaning: string;
  action: string;
};

export async function updateWarningLight(code: string, v: WarningLightValues): Promise<void> {
  checkOk(await supabase.from('warning_lights').update({ severity_code: v.severity_code, colors: v.colors, is_standardized: v.is_standardized }).eq('code', code));
  checkOk(
    await supabase
      .from('warning_light_translations')
      .upsert(
        { warning_light_code: code, locale_code: 'de', name: v.name, aliases: v.aliases, meaning: v.meaning, action: v.action },
        { onConflict: 'warning_light_code,locale_code' },
      ),
  );
}

export async function linkWarningLightSource(code: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('warning_light_sources').upsert({ warning_light_code: code, source_id: sourceId }, { ignoreDuplicates: true }));
}

export async function unlinkWarningLightSource(code: string, sourceId: string): Promise<void> {
  checkOk(await supabase.from('warning_light_sources').delete().eq('warning_light_code', code).eq('source_id', sourceId));
}
