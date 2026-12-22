import { PGlite, types } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, beforeEach, expect, test } from 'vitest'

// Runs the real migrations in an in-memory Postgres, with stand-ins for the
// parts of a hosted Supabase project that they rely on.
const supabaseStub = `
  create role anon;
  create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`
const ME = '00000000-0000-0000-0000-000000000001'
const OTHER = '00000000-0000-0000-0000-000000000002'

let db: PGlite

const rows = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows
const value = async <T>(sql: string, params: unknown[] = []) =>
  Object.values((await rows<Record<string, T>>(sql, params))[0] ?? {})[0]

async function as(user: string, role = 'authenticated') {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [user])
  await db.exec(`set role ${role}`)
}

/** Sets the clock. It keeps ticking from there, so log order stays real. */
async function at(iso: string) {
  await db.exec(`reset role;
    create or replace function private.clock() returns timestamptz
    language sql volatile set search_path = '' as
    $$ select timestamptz '${iso}' + (clock_timestamp() - timestamptz '${new Date().toISOString()}') $$;
    set role authenticated`)
}
const on = (day: string) => at(`${day}T12:00:00Z`)

type Log = { earned: number; points: number; date: string }
type Redemption = { id: string; cost: number; quantity: number; bonus_week: string | null }

const habit = (name: string) => value<string>('select id from habits where name = $1', [name])
const reward = (name: string) => value<string>('select id from rewards where name = $1', [name])
const log = async (name: string, amount = 1, opts: { date?: string; bonus?: boolean } = {}) =>
  (await rows<Log>('select * from log_habit($1, $2, $3, $4)', [
    await habit(name), amount, opts.date ?? null, opts.bonus ?? false]))[0]
const undo = async (name: string) => rows('select * from undo_log($1)', [await habit(name)])
const redeem = async (name: string, quantity = 1) =>
  (await rows<Redemption>('select * from redeem_reward($1, $2)', [await reward(name), quantity]))[0]
const claim = async () => (await rows<Redemption>('select * from redeem_weekly_bonus()'))[0]
const balance = () => value<number>('select get_balance()')
const streak = async (name: string | null) =>
  value<number>('select streak from get_streaks() where habit_id is not distinct from $1::uuid',
    [name && (await habit(name))])
const statuses = async (week: string) =>
  (await rows<{ status: string }>('select status from get_week_days($1)', [week])).map((r) => r.status)

async function minimumDay({ work = true } = {}) {
  await log('Meditation', 5)
  await log('English speaking')
  if (work) await log('Work', 2)
}

/** 2026-01-05 is a Monday. Gym on the first 4 days, stretch on the last 3. */
async function perfectWeek({ meditationDays = 6 } = {}) {
  for (let i = 0; i < 7; i++) {
    await on(`2026-01-${String(5 + i).padStart(2, '0')}`)
    if (i < meditationDays) await log('Meditation', 5)
    await (i < 4 ? log('Gym') : log('Stretch', 45))
  }
}

beforeAll(async () => {
  db = new PGlite({ parsers: { [types.DATE]: (v: string) => v } })
  await db.exec(supabaseStub)
  const dir = join(import.meta.dirname, '../migrations')
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(dir, f), 'utf8'))
  }
}, 60_000)

beforeEach(async () => {
  // Also proves that deleting an account cascades cleanly.
  await db.exec('reset role; delete from auth.users')
  await db.query('insert into auth.users values ($1), ($2)', [ME, OTHER])
  await on('2026-01-05')
  await as(ME)
  await db.query(`select seed_defaults('UTC')`)
})

test('seeding twice creates the defaults once', async () => {
  await db.query(`select seed_defaults('UTC')`)
  expect(await value('select count(*)::int from habits')).toBe(5)
  expect(await value('select count(*)::int from rewards')).toBe(3)
})

test('the defaults come with covers, and a cover must look like a cover name', async () => {
  expect(await value("select cover from habits where name = 'Gym'")).toBe('gym')
  expect(await value("select cover from rewards where name = 'Factorio'")).toBe('factory')
  await db.exec("update habits set cover = null where name = 'Gym'")
  await expect(db.exec(`update rewards set cover = 'Not a cover!'`)).rejects.toThrow('check')
})

test('a perfect gym day earns 14', async () => {
  await log('Meditation', 10)
  for (let i = 0; i < 4; i++) await log('English speaking')
  await log('Work', 10)
  await log('Gym')
  expect(await balance()).toBe(14)
})

test("points come from the day's total, up to the daily maximum", async () => {
  expect((await log('Work', 1)).earned).toBe(0)
  expect((await log('Work', 1)).earned).toBe(1)
  expect((await log('Work', 20)).earned).toBe(4)
  for (let i = 0; i < 4; i++) await log('English speaking')
  expect((await log('English speaking')).earned).toBe(0)
})

test('undo removes the latest log only', async () => {
  await log('Work', 1)
  await log('Work', 1)
  await undo('Work')
  expect(await balance()).toBe(0)
  expect((await log('Work', 1)).earned).toBe(1)
  expect(await value('select count(*)::int from logs')).toBe(3) // soft delete
})

test('a log whose points are spent can\'t be undone until the reward is', async () => {
  await log('Work', 6)
  const spent = await redeem('Clash Royale match')
  await expect(undo('Work')).rejects.toThrow('Undo the reward first')
  await rows('select undo_redemption($1)', [spent.id])
  await undo('Work')
  expect(await balance()).toBe(0)
})

test('points over the balance cap are lost, not hidden', async () => {
  await db.exec('update settings set balance_cap = 3')
  expect(await log('Gym')).toMatchObject({ earned: 4, points: 3 })
  await redeem('Clash Royale match')
  expect(await balance()).toBe(2)
})

test('gym has no bonus for combining it with another habit', async () => {
  await expect(log('Gym', 1, { bonus: true })).rejects.toThrow('no bonus')
  expect((await log('Gym')).earned).toBe(4)
})

test('stretching earns nothing on a gym day', async () => {
  await log('Gym')
  expect((await log('Stretch', 45)).earned).toBe(0)
  await on('2026-01-06')
  expect((await log('Stretch', 45)).earned).toBe(2)
})

test('the day ends at 4 am in the user\'s timezone', async () => {
  await db.exec(`update settings set timezone = 'Asia/Tokyo'`) // UTC+9
  await at('2026-01-05T18:59:00Z')
  expect((await log('Work', 2)).date).toBe('2026-01-05')
  await at('2026-01-05T19:01:00Z')
  expect((await log('Work', 2)).date).toBe('2026-01-06')
  await expect(db.exec(`update settings set timezone = 'Nowhere/Land'`)).rejects.toThrow()
})

test('only today and yesterday can be logged', async () => {
  expect((await log('Work', 2, { date: '2026-01-04' })).earned).toBe(1)
  await expect(log('Work', 2, { date: '2026-01-03' })).rejects.toThrow('date')
  await expect(log('Work', 2, { date: '2026-01-06' })).rejects.toThrow('date')
  await expect(log('Work', 0)).rejects.toThrow('more than zero')
})

test('redeeming needs enough points and respects the daily cap', async () => {
  await expect(redeem('Clash Royale match')).rejects.toThrow('Not enough points')
  await log('Work', 10)
  await log('Gym')
  await log('English speaking', 4)
  await expect(redeem('Factorio', 3)).rejects.toThrow('Daily limit')
  expect((await redeem('Factorio', 2)).cost).toBe(8)
  expect(await balance()).toBe(5)
  await expect(redeem('Factorio')).rejects.toThrow('Daily limit')
  await on('2026-01-06')
  expect((await redeem('Factorio')).cost).toBe(4)
})

test('a redemption can be undone the same day, within the cap', async () => {
  await db.exec('update settings set balance_cap = 4')
  await log('Gym')
  const first = await redeem('Anime episode')
  await log('Work', 2)
  await expect(rows('select undo_redemption($1)', [first.id])).rejects.toThrow('balance cap')
  await undo('Work')
  await rows('select undo_redemption($1)', [first.id])
  expect(await balance()).toBe(4)
  const second = await redeem('Anime episode')
  await on('2026-01-06')
  await expect(rows('select undo_redemption($1)', [second.id])).rejects.toThrow('today')
})

test('streaks allow one day without work per week', async () => {
  await minimumDay()
  await on('2026-01-06')
  await minimumDay({ work: false })
  await on('2026-01-07')
  await minimumDay()
  expect(await statuses('2026-01-05')).toEqual(['done', 'rest', 'done'])
  expect([await streak(null), await streak('Work'), await streak('Meditation')]).toEqual([3, 2, 3])

  await on('2026-01-08')
  await minimumDay({ work: false })
  expect(await streak(null)).toBe(3) // today is still open
  await on('2026-01-09')
  expect(await statuses('2026-01-05')).toEqual(['done', 'rest', 'done', 'miss', 'pending'])
  expect([await streak(null), await streak('Work'), await streak('Meditation')]).toEqual([0, 0, 4])
})

test('a rest day still needs meditation and speaking', async () => {
  await minimumDay()
  await on('2026-01-06')
  await log('Meditation', 4)
  await log('English speaking')
  await on('2026-01-07')
  expect(await streak(null)).toBe(0)
  await minimumDay()
  expect(await streak(null)).toBe(1)
})

test('a new minimum-day habit does not break the existing streak', async () => {
  await minimumDay()
  await on('2026-01-06')
  await db.exec(`insert into habits (name, unit, target, min_amount, in_min_day)
                 values ('Reading', 'min', 20, 10, true)`)
  expect(await streak(null)).toBe(1)
})

test('a perfect week gives one free 3-hour session outside the daily cap', async () => {
  await perfectWeek()
  expect([await streak('Gym'), await streak('Stretch')]).toEqual([1, 1])
  await redeem('Factorio', 2)
  const before = await balance()
  expect(await claim()).toMatchObject({ quantity: 3, cost: 0, bonus_week: '2026-01-05' })
  expect(await balance()).toBe(before)
  await expect(claim()).rejects.toThrow('No weekly bonus')
})

test('the weekly bonus expires after the following week', async () => {
  await perfectWeek()
  await on('2026-01-18')
  expect(await value('select get_claimable_bonus_week()')).toBe('2026-01-05')
  await on('2026-01-19')
  await expect(claim()).rejects.toThrow('No weekly bonus')
})

test('the weekly bonus needs meditation on 6 days', async () => {
  await perfectWeek({ meditationDays: 5 })
  expect(await value('select get_claimable_bonus_week()')).toBeNull()
})

test("users can't see or use each other's data", async () => {
  const gym = await habit('Gym')
  await log('Gym')
  await as(OTHER)
  await db.query(`select seed_defaults('UTC')`)
  expect(await value('select count(*)::int from habits')).toBe(5)
  expect(await value('select count(*)::int from logs')).toBe(0)
  expect(await balance()).toBe(0)
  await expect(rows('select log_habit($1, 1)', [gym])).rejects.toThrow('Habit not found')
  await expect(rows('update habits set blocked_by_habit_id = $1 where name = $2', [gym, 'Work']))
    .rejects.toThrow('foreign key')
})

test('the client cannot write points directly, delete rows, or act signed out', async () => {
  await log('Gym')
  for (const sql of ['update logs set points = 0', 'delete from logs', 'delete from habits',
    'update redemptions set deleted = true', 'delete from rewards']) {
    await expect(db.exec(sql), sql).rejects.toThrow('permission denied')
  }
  await expect(db.query('update habits set user_id = $1', [OTHER])).rejects.toThrow()
  await as('', 'anon')
  await expect(db.exec('select * from habits')).rejects.toThrow('permission denied')
  await expect(db.exec('select get_balance()')).rejects.toThrow('permission denied')
})
