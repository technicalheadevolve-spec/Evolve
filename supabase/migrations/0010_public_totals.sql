-- EVOLVE accounts: live numbers for the home page
--
-- Two totals anyone may see, visitors included: how many members have an account, and how many
-- points members earned this month. Only the totals: nothing about who they are.
--
-- Run after 0009. Safe to run more than once.

-- Counts the same way as leaderboard(): staff are left out, a month follows the calendar in Egypt,
-- and an award that was cancelled counts nowhere.
create or replace function public.public_totals()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'members', (
      select count(*) from public.profiles p where not public.is_staff_account(p.id)
    ),
    'points_this_month', (
      select coalesce(sum(l.amount), 0)
      from public.points_ledger l
      where l.reverses is null
        and not exists (select 1 from public.points_ledger r where r.reverses = l.id)
        and not public.is_staff_account(l.member_id)
        and l.created_at >=
          date_trunc('month', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo'
    )
  )
$$;

revoke all on function public.public_totals() from public;
grant execute on function public.public_totals() to anon, authenticated;
