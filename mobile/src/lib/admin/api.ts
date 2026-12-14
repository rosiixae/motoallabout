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

// ---------------------------------------------------------------------
// Nutzer (Migration 041)
// ---------------------------------------------------------------------
export type AdminUserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_blocked: boolean;
  is_admin: boolean;
  motorcycles: number;
  total_count: number;
};

export type AdminUserDetail = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  is_blocked: boolean;
  is_admin: boolean;
  last_event_at: string | null;
  platforms: string[];
  maintenance_events: number;
  calendar_events: number;
  motorcycles: { id: string; name: string; from_catalog: boolean; model_year: number | null; sold: boolean; created_at: string }[];
};

export const USERS_PAGE_SIZE = 50;

export async function fetchAdminUsers(search: string, offset: number): Promise<AdminUserRow[]> {
  const { data, error } = await supabase.rpc('admin_list_users', {
    p_search: search.trim() || null,
    p_limit: USERS_PAGE_SIZE,
    p_offset: offset,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminUserRow[];
}

export async function fetchAdminUser(id: string): Promise<AdminUserDetail> {
  const { data, error } = await supabase.rpc('admin_get_user', { p_user_id: id });
  if (error) throw new Error(error.message);
  return data as AdminUserDetail;
}

export async function setAdminUserBlocked(id: string, blocked: boolean): Promise<void> {
  const { error } = await supabase.rpc('admin_set_user_blocked', { p_user_id: id, p_blocked: blocked });
  if (error) throw new Error(error.message);
}

export async function deleteAdminUser(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_user', { p_user_id: id });
  if (error) throw new Error(error.message);
}

/** Fehlertexte der Admin-Funktionen in einfache Sätze übersetzen. */
export function adminErrorText(message: string): string {
  if (message.includes('own account')) return 'Das eigene Konto kann man hier nicht sperren oder löschen.';
  if (message.includes('admin account')) return 'Admin-Konten kann man hier nicht sperren oder löschen.';
  if (message.includes('user not found')) return 'Dieses Konto gibt es nicht mehr.';
  if (message.includes('not allowed')) return 'Dafür fehlt die Admin-Berechtigung.';
  return 'Etwas hat nicht geklappt. Bitte versuche es nochmals.';
}
