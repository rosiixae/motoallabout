// Supabase-Zugriffe der Saison-Checklisten (Tabelle seasonal_checklist_checks, Migration 070).

import type { Season } from '../content/saison';
import { supabase } from './supabase';

export async function getSeasonChecks(motorcycleId: string, season: Season, year: number): Promise<string[]> {
  const { data, error } = await supabase
    .from('seasonal_checklist_checks')
    .select('item_key')
    .eq('motorcycle_id', motorcycleId)
    .eq('season', season)
    .eq('season_year', year);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: { item_key: string }) => r.item_key);
}

export async function setSeasonCheck(motorcycleId: string, season: Season, year: number, itemKey: string, checked: boolean): Promise<void> {
  if (checked) {
    const { error } = await supabase
      .from('seasonal_checklist_checks')
      .upsert(
        { motorcycle_id: motorcycleId, season, season_year: year, item_key: itemKey },
        { onConflict: 'motorcycle_id,season,season_year,item_key', ignoreDuplicates: true },
      );
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('seasonal_checklist_checks')
      .delete()
      .eq('motorcycle_id', motorcycleId)
      .eq('season', season)
      .eq('season_year', year)
      .eq('item_key', itemKey);
    if (error) throw new Error(error.message);
  }
}
