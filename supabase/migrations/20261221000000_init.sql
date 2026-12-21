-- Metanoia: tables, access rules and game rules.
--
-- Logs and redemptions are read-only to the client. Only the functions below
-- write them, holding a per-user lock so two devices can't spend the same points.

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  details text,
  unit text not null,
  target numeric not null check (target > 0),              -- full daily goal, for display
  unit_size numeric not null default 1 check (unit_size > 0), -- amount that earns points_per_unit
  points_per_unit int not null default 1 check (points_per_unit >= 0),
  daily_max_points int check (daily_max_points >= 0),      -- null = no limit
  bonus_label text,
  bonus_points int not null default 0 check (bonus_points >= 0),
  min_amount numeric not null check (min_amount > 0),      -- amount that makes the day count
  in_min_day boolean not null default false,               -- required for the daily streak
  rest_day_exempt boolean not null default false,          -- not required on a rest day
  weekly_target int check (weekly_target between 1 and 7), -- days needed for the weekly bonus
  blocked_by_habit_id uuid,                                -- earns nothing on days that habit is done
  active_from date not null,                               -- streak rules ignore earlier days
  sort_order int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (blocked_by_habit_id, user_id) references public.habits (id, user_id),
  check (blocked_by_habit_id <> id)
);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  unit text,
  cost int not null check (cost >= 0),
  daily_cap int check (daily_cap > 0),                     -- units per day, null = no limit
  sort_order int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance_cap int not null default 15 check (balance_cap > 0),
  timezone text not null
    check ((timestamptz '2000-01-01 00:00+00' at time zone timezone) is not null),
  day_start_hour int not null default 4 check (day_start_hour between 0 and 23),
  backdate_days int not null default 1 check (backdate_days between 0 and 7),
  rest_days_per_week int not null default 1 check (rest_days_per_week between 0 and 7),
  weekly_bonus_reward_id uuid,
  weekly_bonus_quantity int not null default 3 check (weekly_bonus_quantity > 0),
  weekly_bonus_valid_weeks int not null default 1 check (weekly_bonus_valid_weeks between 0 and 8),
  updated_at timestamptz not null default now(),
  foreign key (weekly_bonus_reward_id, user_id) references public.rewards (id, user_id)
);

create table public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null,
  date date not null,
  amount numeric not null check (amount > 0),
  bonus boolean not null default false,
  earned int not null check (earned >= 0),                 -- before the balance cap
  points int not null check (points between 0 and earned), -- what was actually banked
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (habit_id, user_id) references public.habits (id, user_id)
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reward_id uuid not null,
  date date not null,
  quantity int not null check (quantity > 0),
  cost int not null check (cost >= 0),                     -- total for the whole quantity
  bonus_week date,                                         -- set when paid for by a weekly bonus
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (reward_id, user_id) references public.rewards (id, user_id),
  check (bonus_week is null or cost = 0)
);

create index on public.habits (user_id);
create index on public.rewards (user_id);
create index on public.logs (user_id, date) where not deleted;
create index on public.logs (habit_id);
create index on public.redemptions (user_id, date) where not deleted;
create index on public.redemptions (reward_id);
create unique index redemptions_one_per_bonus_week
  on public.redemptions (user_id, bonus_week) where bonus_week is not null and not deleted;

-- ---------------------------------------------------------------------------
-- Access rules
-- ---------------------------------------------------------------------------

alter table public.habits enable row level security;
alter table public.rewards enable row level security;
alter table public.settings enable row level security;
alter table public.logs enable row level security;
alter table public.redemptions enable row level security;

create policy own_rows on public.habits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on public.rewards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on public.settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_rows on public.logs for select to authenticated
  using (user_id = (select auth.uid()));
create policy own_rows on public.redemptions for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.habits, public.rewards, public.settings, public.logs, public.redemptions
  from anon, authenticated;
grant select, insert, update on public.habits, public.rewards to authenticated;
grant select, update on public.settings to authenticated;
grant select on public.logs, public.redemptions to authenticated;

-- ---------------------------------------------------------------------------
-- Private helpers (not reachable through the API)
-- ---------------------------------------------------------------------------

-- The only source of "now" for the game rules, so tests can replace it.
create function private.clock() returns timestamptz
language sql volatile set search_path = '' as $$ select clock_timestamp() $$;

-- The user's current day. Before day_start_hour it is still yesterday.
create function private.today() returns date
language sql volatile set search_path = '' as $$
  select ((private.clock() at time zone s.timezone) - make_interval(hours => s.day_start_hour))::date
  from public.settings s where s.user_id = auth.uid()
$$;

alter table public.habits alter column active_from set default private.today();

create function private.week_of(p_day date) returns date  -- Monday
language sql immutable set search_path = '' as $$ select date_trunc('week', p_day::timestamp)::date $$;

create function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.habits for each row execute function private.touch();
create trigger touch before update on public.rewards for each row execute function private.touch();
create trigger touch before update on public.settings for each row execute function private.touch();
create trigger touch before update on public.logs for each row execute function private.touch();
create trigger touch before update on public.redemptions for each row execute function private.touch();

create function private.balance() returns int
language sql stable set search_path = '' as $$
  select (
    coalesce((select sum(l.points) from public.logs l
              where l.user_id = auth.uid() and not l.deleted), 0)
    - coalesce((select sum(r.cost) from public.redemptions r
                where r.user_id = auth.uid() and not r.deleted), 0)
  )::int
$$;

-- Points a whole day's amount is worth, before the bonus and the balance cap.
create function private.points_for(p_habit public.habits, p_amount numeric) returns int
language sql immutable set search_path = '' as $$
  select least(floor(p_amount / p_habit.unit_size) * p_habit.points_per_unit,
               p_habit.daily_max_points)::int
$$;

-- One row per habit per logged day. "met" = the day counts for that habit.
create function private.habit_days(p_from date, p_to date)
returns table (habit_id uuid, day date, amount numeric, points int, met boolean)
language sql stable set search_path = '' as $$
  with totals as (
    select l.habit_id, l.date as day, sum(l.amount) as amount, sum(l.points)::int as points
    from public.logs l
    where l.user_id = auth.uid() and not l.deleted and l.date between p_from and p_to
    group by l.habit_id, l.date
  ), reached as (
    select t.*, h.blocked_by_habit_id, t.amount >= h.min_amount as reached
    from totals t join public.habits h on h.id = t.habit_id
  )
  select r.habit_id, r.day, r.amount, r.points,
    r.reached and not exists (
      select 1 from reached b
      where b.habit_id = r.blocked_by_habit_id and b.day = r.day and b.reached
    )
  from reached r
$$;

create function private.first_day() returns date
language sql stable set search_path = '' as $$
  select min(l.date) from public.logs l where l.user_id = auth.uid() and not l.deleted
$$;

-- Status of each day against the minimum-day rule: done, rest, miss or pending.
-- The first days in a week that miss only rest-exempt habits become rest days.
create function private.day_statuses() returns table (day date, status text)
language sql volatile set search_path = '' as $$
  with now_ as (select private.today() as today),
  days as (
    select d::date as day, n.today
    from now_ n, generate_series(private.first_day()::timestamp, n.today::timestamp, interval '1 day') d
  ), checks as (
    select d.day, d.today,
      count(h.id) as required,
      count(h.id) filter (where not h.rest_day_exempt and not coalesce(hd.met, false)) as core_missing,
      count(h.id) filter (where h.rest_day_exempt and not coalesce(hd.met, false)) as exempt_missing
    from days d
    left join public.habits h
      on h.user_id = auth.uid() and h.in_min_day and not h.archived and h.active_from <= d.day
    left join private.habit_days('-infinity', 'infinity') hd on hd.habit_id = h.id and hd.day = d.day
    group by d.day, d.today
  ), ranked as (
    select c.*,
      c.required > 0 and c.core_missing = 0 and c.exempt_missing = 0 as is_done,
      c.required > 0 and c.core_missing = 0 and c.exempt_missing > 0 as can_rest
    from checks c
  ), numbered as (
    select r.*, row_number() over (
      partition by private.week_of(r.day), r.can_rest order by r.day) as nth
    from ranked r
  )
  select n.day,
    case
      when n.is_done then 'done'
      when n.day = n.today then 'pending'
      when n.can_rest and n.nth <= (select s.rest_days_per_week from public.settings s
                                    where s.user_id = auth.uid()) then 'rest'
      else 'miss'
    end
  from numbered n
$$;

create function private.week_progress(p_week date)
returns table (habit_id uuid, days_done int, days_target int)
language sql stable set search_path = '' as $$
  select h.id, count(hd.day) filter (where hd.met)::int, h.weekly_target
  from public.habits h
  left join private.habit_days(p_week, p_week + 6) hd on hd.habit_id = h.id
  where h.user_id = auth.uid() and not h.archived
    and h.weekly_target is not null and h.active_from <= p_week + 6
  group by h.id, h.weekly_target
$$;

-- Oldest week whose bonus is earned, unused and not expired. Null if none.
create function private.claimable_bonus_week() returns date
language sql volatile set search_path = '' as $$
  with cfg as (
    select private.week_of(private.today()) as this_week, s.weekly_bonus_valid_weeks as valid
    from public.settings s
    where s.user_id = auth.uid() and s.weekly_bonus_reward_id is not null
  )
  select min(w.week) from (
    select c.this_week - 7 * n as week from cfg c, generate_series(0, c.valid) n
  ) w
  where (select coalesce(bool_and(p.days_done >= p.days_target), false)
         from private.week_progress(w.week) p)
    and not exists (
      select 1 from public.redemptions r
      where r.user_id = auth.uid() and r.bonus_week = w.week and not r.deleted)
$$;

-- Serializes one user's writes and returns their settings.
create function private.lock_user() returns public.settings
language plpgsql volatile set search_path = '' as $$
declare s public.settings;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select * into s from public.settings where user_id = auth.uid() for update;
  if not found then
    raise exception 'Account is not set up yet';
  end if;
  return s;
end $$;

-- ---------------------------------------------------------------------------
-- API: writes
-- ---------------------------------------------------------------------------

create function public.log_habit(
  p_habit_id uuid, p_amount numeric, p_date date default null, p_bonus boolean default false
) returns public.logs
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings := private.lock_user();
  h public.habits;
  v_today date := private.today();
  v_date date := coalesce(p_date, v_today);
  v_before numeric;
  v_had_bonus boolean;
  v_earned int := 0;
  v_log public.logs;
begin
  select * into h from public.habits
    where id = p_habit_id and user_id = auth.uid() and not archived;
  if not found then
    raise exception 'Habit not found';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount in ('NaN', 'Infinity') then
    raise exception 'Amount must be more than zero';
  end if;
  if v_date > v_today or v_date < v_today - s.backdate_days then
    raise exception 'That date can''t be logged';
  end if;

  select coalesce(sum(amount), 0), coalesce(bool_or(bonus), false) into v_before, v_had_bonus
    from public.logs
    where user_id = auth.uid() and habit_id = h.id and date = v_date and not deleted;

  if p_bonus and h.bonus_points = 0 then
    raise exception 'This habit has no bonus';
  elsif p_bonus and v_had_bonus then
    raise exception 'The bonus is already logged for that day';
  elsif p_bonus and v_before + p_amount < h.min_amount then
    raise exception 'Finish the habit before adding the bonus';
  end if;

  if not exists (
    select 1 from private.habit_days(v_date, v_date) d
    where d.habit_id = h.blocked_by_habit_id and d.met
  ) then
    -- Points come from the day's total, so two 1-hour logs earn the 2-hour point.
    v_earned := greatest(
      private.points_for(h, v_before + p_amount) - private.points_for(h, v_before), 0);
    if p_bonus then
      v_earned := v_earned + h.bonus_points;
    end if;
  end if;

  insert into public.logs (user_id, habit_id, date, amount, bonus, earned, points, created_at)
  values (auth.uid(), h.id, v_date, p_amount, coalesce(p_bonus, false), v_earned,
          least(v_earned, greatest(s.balance_cap - private.balance(), 0)), private.clock())
  returning * into v_log;
  return v_log;
end $$;

-- Undoes the latest log for a habit and day. Always taking the latest keeps
-- the points of the remaining logs correct.
create function public.undo_log(p_habit_id uuid, p_date date default null) returns public.logs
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
  update public.logs set deleted = true
  where id = (
    select id from public.logs
    where user_id = auth.uid() and habit_id = p_habit_id and date = v_date and not deleted
    order by created_at desc limit 1)
  returning * into v_log;
  if not found then
    raise exception 'Nothing to undo';
  end if;
  return v_log;
end $$;

create function public.redeem_reward(p_reward_id uuid, p_quantity int default 1)
returns public.redemptions
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings := private.lock_user();
  r public.rewards;
  v_today date := private.today();
  v_used int;
  v_row public.redemptions;
begin
  select * into r from public.rewards
    where id = p_reward_id and user_id = auth.uid() and not archived;
  if not found then
    raise exception 'Reward not found';
  end if;
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantity must be at least 1';
  end if;

  select coalesce(sum(quantity), 0) into v_used from public.redemptions
    where user_id = auth.uid() and reward_id = r.id and date = v_today
      and bonus_week is null and not deleted;
  if v_used + p_quantity > r.daily_cap then
    raise exception 'Daily limit reached';
  end if;
  if r.cost * p_quantity > private.balance() then
    raise exception 'Not enough points';
  end if;

  insert into public.redemptions (user_id, reward_id, date, quantity, cost, created_at)
  values (auth.uid(), r.id, v_today, p_quantity, r.cost * p_quantity, private.clock())
  returning * into v_row;
  return v_row;
end $$;

-- Uses an earned weekly bonus. Free, and separate from the reward's daily cap.
create function public.redeem_weekly_bonus() returns public.redemptions
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings := private.lock_user();
  v_week date := private.claimable_bonus_week();
  v_row public.redemptions;
begin
  if v_week is null then
    raise exception 'No weekly bonus available';
  end if;
  insert into public.redemptions (user_id, reward_id, date, quantity, cost, bonus_week, created_at)
  values (auth.uid(), s.weekly_bonus_reward_id, private.today(), s.weekly_bonus_quantity, 0,
          v_week, private.clock())
  returning * into v_row;
  return v_row;
end $$;

create function public.undo_redemption(p_redemption_id uuid) returns public.redemptions
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings := private.lock_user();
  v_row public.redemptions;
begin
  select * into v_row from public.redemptions
    where id = p_redemption_id and user_id = auth.uid() and not deleted;
  if not found then
    raise exception 'Nothing to undo';
  end if;
  if v_row.date <> private.today() then
    raise exception 'Only today''s rewards can be undone';
  end if;
  if v_row.cost > 0 and private.balance() + v_row.cost > s.balance_cap then
    raise exception 'The refund would go over your balance cap. Undo your latest logs first.';
  end if;
  update public.redemptions set deleted = true where id = v_row.id returning * into v_row;
  return v_row;
end $$;

-- Creates the starting habits, rewards and settings. Does nothing the second time.
create function public.seed_defaults(p_timezone text) returns void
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
     bonus_label, bonus_points, min_amount, weekly_target, active_from, sort_order)
  values
    (v_uid, 'Gym', '1.5-3 hrs, includes a 30 min walk', 'session', 1, 1, 4, 4,
     'Walk with English audio or speaking', 1, 1, 4, v_from, 4)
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

-- ---------------------------------------------------------------------------
-- API: reads (run as the caller, so row level security applies)
-- ---------------------------------------------------------------------------

create function public.get_today() returns date
language sql volatile set search_path = '' as $$ select private.today() $$;

create function public.get_balance() returns int
language sql stable set search_path = '' as $$ select private.balance() $$;

create function public.get_week(p_week_start date default null)
returns table (day date, habit_id uuid, amount numeric, points int, met boolean)
language sql volatile set search_path = '' as $$
  select d.day, d.habit_id, d.amount, d.points, d.met
  from (select private.week_of(coalesce(p_week_start, private.today())) as w) x,
       lateral private.habit_days(x.w, x.w + 6) d
  order by d.day
$$;

create function public.get_week_days(p_week_start date default null)
returns table (day date, status text)
language sql volatile set search_path = '' as $$
  select d.day, d.status
  from (select private.week_of(coalesce(p_week_start, private.today())) as w) x,
       private.day_statuses() d
  where d.day between x.w and x.w + 6
  order by d.day
$$;

create function public.get_week_progress(p_week_start date default null)
returns table (habit_id uuid, days_done int, days_target int)
language sql volatile set search_path = '' as $$
  select p.habit_id, p.days_done, p.days_target
  from (select private.week_of(coalesce(p_week_start, private.today())) as w) x,
       lateral private.week_progress(x.w) p
$$;

create function public.get_claimable_bonus_week() returns date
language sql volatile set search_path = '' as $$ select private.claimable_bonus_week() $$;

-- Current streaks. The overall streak has a null habit_id. Habits with a weekly
-- target that aren't part of the minimum day count in weeks, the rest in days.
create function public.get_streaks() returns table (habit_id uuid, period text, streak int)
language sql volatile set search_path = '' as $$
  with cfg as (
    select private.today() as today, private.first_day() as first_day, s.rest_days_per_week as rest_days
    from public.settings s where s.user_id = auth.uid()
  ), met as (
    select d.habit_id, d.day from private.habit_days('-infinity', 'infinity') d where d.met
  ), habits as (
    select h.*, (h.weekly_target is not null and not h.in_min_day) as weekly
    from public.habits h where h.user_id = auth.uid() and not h.archived
  ), overall as (
    select d.day, d.status from private.day_statuses() d
  ), daily as (
    select h.id, h.rest_day_exempt, d::date as day, c.today, c.rest_days, m.day is not null as met,
      row_number() over (
        partition by h.id, private.week_of(d::date), m.day is not null order by d) as nth
    from cfg c
    cross join generate_series(c.first_day::timestamp, c.today::timestamp, interval '1 day') d
    join habits h on not h.weekly and h.active_from <= d::date
    left join met m on m.habit_id = h.id and m.day = d::date
  ), daily_status as (
    select d.id, d.day,
      case when d.met then 'done'
           when d.day = d.today then 'pending'
           when d.rest_day_exempt and d.nth <= d.rest_days then 'rest'
           else 'miss' end as status
    from daily d
  ), weekly_status as (
    select h.id, w::date as day,
      case when count(m.day) >= h.weekly_target then 'done'
           when w::date = private.week_of(c.today) then 'pending'
           else 'miss' end as status
    from cfg c
    cross join generate_series(
      private.week_of(c.first_day)::timestamp, c.today::timestamp, interval '7 days') w
    join habits h on h.weekly and h.active_from <= w::date + 6
    left join met m on m.habit_id = h.id and m.day between w::date and w::date + 6
    group by h.id, h.weekly_target, w, c.today
  ), habit_status as (
    select * from daily_status union all select * from weekly_status
  ), last_miss as (
    select hs.id, max(hs.day) as day from habit_status hs where hs.status = 'miss' group by hs.id
  )
  select null::uuid, 'day', count(*)::int
  from overall o
  where o.status in ('done', 'rest')
    and o.day > coalesce((select max(x.day) from overall x where x.status = 'miss'), '-infinity')
  union all
  select h.id, case when h.weekly then 'week' else 'day' end,
    (select count(*) from habit_status hs
     where hs.id = h.id and hs.status = 'done'
       and hs.day > coalesce((select lm.day from last_miss lm where lm.id = h.id), '-infinity'))::int
  from habits h
$$;

-- Only signed-in users may call the API functions.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'log_habit', 'undo_log', 'redeem_reward', 'redeem_weekly_bonus', 'undo_redemption',
      'seed_defaults', 'get_today', 'get_balance', 'get_week', 'get_week_days',
      'get_week_progress', 'get_claimable_bonus_week', 'get_streaks')
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
