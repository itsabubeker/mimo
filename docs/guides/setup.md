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
2. Run each file in `supabase/migrations/` once, oldest first: paste in the whole file and run it.

For later changes, add a new file to `supabase/migrations/` and run only that file. Don't edit a file that has already been run.

## Turn on Google login

In [Google Cloud](https://console.cloud.google.com/):

1. Create a project, then set up the **Google Auth Platform** with an app name and your email. Choose **External** and leave it in testing.
2. Under **Audience**, add your Google account as a test user.
3. Under **Clients**, create a client of type **Web application**.
4. Add `http://localhost:5173` as an authorized JavaScript origin.
5. Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI. Supabase shows the exact URL on its Google provider page.

In the Supabase dashboard, under **Authentication**:

1. Under **Sign In / Providers**, turn on **Google** and paste in the client ID and client secret. The secret belongs only here, never in this project's files.
2. Under **URL Configuration**, set the Site URL to `http://localhost:5173` and add the same address to Redirect URLs.

Run the app and sign in once. Then turn off **Allow new users to sign up** in Supabase, so nobody else can create an account.
