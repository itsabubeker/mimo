-- A log whose points are already spent can't be undone, so the balance never
-- goes below zero. Undoing the reward first puts the points back.

create or replace function public.undo_log(p_habit_id uuid, p_date date default null)
returns public.logs
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings := private.lock_user();
  v_today date := private.today();
  v_date date := coalesce(p_date, v_today);
  v_log public.logs;
begin
  if v_date > v_today or v_date < v_today - s.backdate_days then
    raise exception 'That date can''t be changed';
  end if;
  select * into v_log from public.logs
    where user_id = auth.uid() and habit_id = p_habit_id and date = v_date and not deleted
    order by created_at desc limit 1;
  if not found then
    raise exception 'Nothing to undo';
  end if;
  if private.balance() - v_log.points < 0 then
    raise exception 'Those points are already spent. Undo the reward first.';
  end if;
  update public.logs set deleted = true where id = v_log.id returning * into v_log;
  return v_log;
end $$;
