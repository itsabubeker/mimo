-- Each habit is done on its own, so gym no longer gives a bonus for speaking
-- English on the walk. Points already earned stay. log_habit refuses a bonus on
-- any habit with bonus_points = 0.

update public.habits set bonus_label = null, bonus_points = 0 where bonus_points > 0;

-- The same as before, without the gym bonus.
create or replace function public.seed_defaults(p_timezone text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_from date;
  v_gym uuid;
  v_factorio uuid;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  insert into public.settings (user_id, timezone) values (v_uid, p_timezone)
    on conflict (user_id) do nothing;
  if not found then
    return;
  end if;
  select private.today() - backdate_days into v_from from public.settings where user_id = v_uid;

  insert into public.habits
    (user_id, name, details, unit, target, unit_size, points_per_unit, daily_max_points,
     min_amount, in_min_day, rest_day_exempt, weekly_target, active_from, sort_order)
  values
    (v_uid, 'Meditation', null, 'min', 10, 10, 1, 1, 5, true, false, 6, v_from, 1),
    (v_uid, 'English speaking', 'Blocks of 10, 10, 15 and 15 min', 'block', 4, 1, 1, 4,
     1, true, false, null, v_from, 2),
    (v_uid, 'Work', '8-10 focused hrs', 'hr', 8, 2, 1, 5, 2, true, true, null, v_from, 3);

  insert into public.habits
    (user_id, name, details, unit, target, unit_size, points_per_unit, daily_max_points,
     min_amount, weekly_target, active_from, sort_order)
  values
    (v_uid, 'Gym', '1.5-3 hrs, includes a 30 min walk', 'session', 1, 1, 4, 4,
     1, 4, v_from, 4)
  returning id into v_gym;

  insert into public.habits
    (user_id, name, details, unit, target, unit_size, points_per_unit, daily_max_points,
     min_amount, weekly_target, blocked_by_habit_id, active_from, sort_order)
  values
    (v_uid, 'Stretch', 'On non-gym days', 'min', 45, 45, 2, 2, 45, 3, v_gym, v_from, 5);

  insert into public.rewards (user_id, name, unit, cost, daily_cap, sort_order) values
    (v_uid, 'Clash Royale match', 'match', 1, null, 1),
    (v_uid, 'Anime episode', 'episode', 3, null, 2);
  insert into public.rewards (user_id, name, unit, cost, daily_cap, sort_order) values
    (v_uid, 'Factorio', 'hr', 4, 2, 3)
  returning id into v_factorio;

  update public.settings set weekly_bonus_reward_id = v_factorio where user_id = v_uid;
end $$;
