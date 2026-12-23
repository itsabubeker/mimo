# Overview

A habit tracker for one person, used on a phone and a PC. Habits earn points, and points buy rewards.

**Stack:** React, TypeScript, Vite, Tailwind CSS, TanStack Query, Supabase and vite-plugin-pwa. The browser calls Supabase directly. The app needs a connection for now.

## Rules

- **Balance** is points logged minus points spent. It's computed, never stored.
- **Balance cap** is 15. Points that don't fit when you log are lost.
- **Points** come from a day's total, so two 1-hour work logs earn the 2-hour point.
- **Habits** are done and logged on their own. Combining two gives nothing extra.
- **A day** ends at 4 am. You can log for today or yesterday.
- **Minimum day** is 5 min of meditation, 1 speaking block and 2 hrs of work.
- **Rest day:** one day a week counts without work. It's used automatically on the first day that needs it.
- **Streaks** count days, except gym and stretch, which count weeks on target.
- **Stretch** earns nothing if gym was already logged that day.
- **Weekly bonus** is 4 gym days, 3 stretch days and 6 meditation days. It gives one free 3-hour Factorio session, usable until the end of the next week and separate from the daily cap.
- **Changing a rule** never changes points already earned, but it does recalculate past streaks.

All of these numbers are stored in the database.

## Look

Clean and friendly: white cards with pastel areas and flat illustrations, on a light page. Colors, the font, animations and the `btn`, `field` and `checkbox` styles are in `src/index.css`.

- The page has a small, pale doodle pattern: sun, wind and clouds by day, moon and stars in dark mode. Pastel areas have white confetti. Text right on the page gets `on-pattern`, a halo that hides the doodles behind it. The fox is the mascot and logo. It sits in a scene (`fox-scene` and `fox-mat`): grass, sky, clouds and sun by day, and a mat under the moon and stars in dark mode. On the balance card the grass fills the whole card, with plain `bg-card` boxes on it. On Login and Offline it fades into the card before the title. No butterflies.
- Text is `ink`, or `muted` for secondary text. Never put colored or light grey text on a pastel.
- Dark mode follows the device, or the theme picked in Settings, saved on each device. It swaps the color values in `src/index.css`, so use the color names and never `white` or `black`: cards are `bg-card` and text on `bg-ink` is `text-on-ink`.
- A habit's or reward's illustration and colors come from the cover picked in Settings, listed in `src/lib/covers.ts`. Without one it gets the default. Covers are SVG files in `src/assets/habits/` and `src/assets/rewards/`. Their ids are stored, so never rename or remove one.
- Main buttons are black pills and secondary ones are light grey. Use the `Button` component, which also shows loading and success. Keep text small and medium weight.
- Progress bars are split into sections, like one per block or day (`Meter`).
- Forms for something new open in a `Modal`. Errors from small icon buttons, like undo, show in a toast (`showToast`), not in the card.
- Offline, a message sits above every screen, and loads and taps wait for the connection. Without a usable session the app shows `Offline` instead of `Login`, because the user may still be signed in.
- Motion is short and only answers an action or a change. Anything that moves uses `motion-safe:`.
- PCs get the full width with an icon rail. Phones get one column and a floating bar.

## Decisions

- **Rules run in Postgres functions**, so a phone and a PC can't spend the same points. The browser can't write logs or redemptions directly.
- **Settings write habits, rewards and rules straight to their tables.** Row level security keeps each user to their own rows, and points are stored on each log, so an edit can't change points already earned.
- **Undo** removes the latest log for a habit and day, which keeps the other logs' points correct.
- **The balance never goes below zero.** Undoing a log whose points are spent is refused until the reward is undone. Clamping at zero instead would let a fake log pay for a reward. A reward can only be undone on its day, so a spent log from an earlier day stays.
- **Login uses Google only**, so there are no passwords or emails to manage. Emailed codes need an editable email template, which new free Supabase projects only get with their own email server. Google login in the installed iPhone app is unproven until task 7 tests it.
- **Nothing is hard deleted.** Rows are marked `archived` or `deleted`.
- **No browser testing.** Check work with the build, lint and rule tests.
- **The Supabase secret key is never used** by this app. Never put a secret in a `VITE_` variable, because those are public.
