# Overview

A habit tracker for one person, used on a phone and a PC. Habits earn points, and points buy rewards.

**Stack:** React, TypeScript, Vite, Tailwind CSS, TanStack Query, Supabase and vite-plugin-pwa. The browser calls Supabase directly. The app needs a connection for now.

## Rules

- **Balance** is points logged minus points spent. It's computed, never stored.
- **Balance cap** is 15. Points that don't fit when you log are lost.
- **Points** come from a day's total, so two 1-hour work logs earn the 2-hour point.
- **A day** ends at 4 am. You can log for today or yesterday.
- **Minimum day** is 5 min of meditation, 1 speaking block and 2 hrs of work.
- **Rest day:** one day a week counts without work. It's used automatically on the first day that needs it.
- **Streaks** count days, except gym and stretch, which count weeks on target.
- **Stretch** earns nothing if gym was already logged that day.
- **Weekly bonus** is 4 gym days, 3 stretch days and 6 meditation days. It gives one free 3-hour Factorio session, usable until the end of the next week and separate from the daily cap.
- **Changing a rule** never changes points already earned, but it does recalculate past streaks.

All of these numbers are stored in the database.

## Decisions

- **Rules run in Postgres functions**, so a phone and a PC can't spend the same points. The browser can't write logs or redemptions directly.
- **Undo** removes the latest log for a habit and day, which keeps the other logs' points correct.
- **Login uses Google only**, so there are no passwords or emails to manage. Emailed codes need an editable email template, which new free Supabase projects only get with their own email server. Google login in the installed iPhone app is unproven until task 7 tests it.
- **Nothing is hard deleted.** Rows are marked `archived` or `deleted`.
- **No browser testing.** Check work with the build, lint and rule tests.
- **The Supabase secret key is never used** by this app. Never put a secret in a `VITE_` variable, because those are public.
