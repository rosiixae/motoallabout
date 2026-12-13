// Datenzugriff für das Admin-Dashboard (WS4).
// Alle Abfragen laufen über Admin-Funktionen in der Datenbank (Migration 040 ff.).
// Diese prüfen selber, ob die Person Admin ist; die App zeigt nur an.

import { supabase } from '@/lib/supabase';

export type AdminOverview = {
  users_total: number;
  users_new_7d: number;
  users_new_30d: number;
  users_active_7d: number;
  users_active_30d: number;
  motorcycles: number;
  motorcycles_custom: number;
  maintenance_events: number;
  maintenance_30d: number;
  calendar_upcoming: number;
  calendar_total: number;
  generated_at: string;
};

export type AdminDailyStat = {
  day: string;
  new_users: number;
  active_users: number;
  maintenance: number;
};

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const { data, error } = await supabase.rpc('admin_overview');
  if (error) throw new Error(error.message);
  return data as AdminOverview;
}

export async function fetchAdminDailyStats(days: number): Promise<AdminDailyStat[]> {
  const { data, error } = await supabase.rpc('admin_daily_stats', { p_days: days });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminDailyStat[];
}
