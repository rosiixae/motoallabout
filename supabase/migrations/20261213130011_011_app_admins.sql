-- =====================================================================
--  Migration 011 · Admin-Rolle
-- =====================================================================
--  Wer in «app_admins» steht, ist Admin und darf später das
--  Admin-Dashboard sehen. Eintragen geht nur per SQL/Migration, nie aus
--  der App heraus (keine Insert-/Update-/Delete-Regel).
--
--  public.is_admin() sagt, ob die eingeloggte Person Admin ist.
--  - Die App ruft sie auf: supabase.rpc('is_admin')
--  - Regeln (Policies) nutzen sie für Admin-Lesezugriff, Muster:
--      create policy "admin read" on public.<tabelle>
--        for select to authenticated using ((select public.is_admin()));
--  Sie verrät nur, ob man selbst Admin ist (kein Parameter), darum ist
--  security definer hier in Ordnung (wie delete_my_account).
-- =====================================================================

create table public.app_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  note       text,
  created_at timestamptz not null default now()
);

comment on table public.app_admins is 'Admins der App. Pflege nur per SQL/Migration.';

alter table public.app_admins enable row level security;

-- Über die API nur lesen (und das nur als Admin, siehe Regel unten).
revoke all on public.app_admins from anon, authenticated;
grant select on public.app_admins to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_admins a where a.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Admins dürfen die Admin-Liste lesen, sonst niemand.
create policy "admin read" on public.app_admins
  for select to authenticated using ((select public.is_admin()));

-- Rosalie als erste Admin eintragen (nur wenn das Konto existiert,
-- damit die Migration auch auf einer leeren Datenbank durchläuft).
insert into public.app_admins (user_id, note)
select id, 'Rosalie (Inhaberin)'
from auth.users
where id = '061f4479-1ce0-4d75-a926-8eb33a80db33'
on conflict (user_id) do nothing;
