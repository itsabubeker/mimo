-- Each habit and reward shows a cover picked in Settings, instead of one picked
-- from its name. Null shows the generic picture. The app lists the covers, so
-- the check only keeps the value to the shape of a cover name.

alter table public.habits add column cover text check (cover ~ '^[a-z][a-z0-9-]{0,39}$');
alter table public.rewards add column cover text check (cover ~ '^[a-z][a-z0-9-]{0,39}$');

-- Keeps the pictures the name used to pick, so nothing changes on screen.
update public.habits set cover = case
  when name ~* 'meditat' then 'meditation'
  when name ~* 'speak|english|language' then 'speaking'
  when name ~* 'gym|workout|lift' then 'gym'
  when name ~* 'work|study' then 'work'
  when name ~* 'stretch|yoga' then 'stretch'
end;
update public.rewards set cover = case
  when name ~* 'clash|match|battle' then 'battle'
  when name ~* 'anime|episode|movie|show' then 'show'
  when name ~* 'factorio|build' then 'factory'
end;

-- The same as before, with covers.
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
     min_amount, in_min_day, rest_day_exempt, weekly_target, active_from, sort_order, cover)
  values
    (v_uid, 'Meditation', null, 'min', 10, 10, 1, 1, 5, true, false, 6, v_from, 1, 'meditation'),
    (v_uid, 'English speaking', 'Blocks of 10, 10, 15 and 15 min', 'block', 4, 1, 1, 4,
     1, true, false, null, v_from, 2, 'speaking'),
    (v_uid, 'Work', '8-10 focused hrs', 'hr', 8, 2, 1, 5, 2, true, true, null, v_from, 3, 'work');

  insert into public.habits
    (user_id, name, details, unit, target, unit_size, points_per_unit, daily_max_points,
     min_amount, weekly_target, active_from, sort_order, cover)
  values
    (v_uid, 'Gym', '1.5-3 hrs, includes a 30 min walk', 'session', 1, 1, 4, 4,
     1, 4, v_from, 4, 'gym')
  returning id into v_gym;

  insert into public.habits
    (user_id, name, details, unit, target, unit_size, points_per_unit, daily_max_points,
     min_amount, weekly_target, blocked_by_habit_id, active_from, sort_order, cover)
  values
    (v_uid, 'Stretch', 'On non-gym days', 'min', 45, 45, 2, 2, 45, 3, v_gym, v_from, 5, 'stretch');

  insert into public.rewards (user_id, name, unit, cost, daily_cap, sort_order, cover) values
    (v_uid, 'Clash Royale match', 'match', 1, null, 1, 'battle'),
    (v_uid, 'Anime episode', 'episode', 3, null, 2, 'show');
  insert into public.rewards (user_id, name, unit, cost, daily_cap, sort_order, cover) values
    (v_uid, 'Factorio', 'hr', 4, 2, 3, 'factory')
  returning id into v_factorio;

  update public.settings set weekly_bonus_reward_id = v_factorio where user_id = v_uid;
end $$;
