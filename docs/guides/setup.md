# Setup

## Run the app

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Run `npm run dev`.

## Check your work

- `npm run build` checks types and builds the app.
- `npm run lint` checks the code.
- `npm test` runs the database rule tests in memory. It never touches your Supabase project.

## Create the database

1. In the Supabase dashboard, open **SQL Editor**.
2. Paste in all of `supabase/migrations/20261221000000_init.sql` and run it once.

For later changes, add a new file to `supabase/migrations/` and run only that file. Don't edit a file that has already been run.
