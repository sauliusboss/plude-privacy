# Plūdė server setup (Supabase, free plan)

1. supabase.com → Sign in with GitHub → New project: name `plude`, region in the EU (the live project uses **West EU (Ireland)**). Keep the database password to yourself.
2. Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins** → Save.
3. SQL Editor → New query → paste the whole of `migrations/0001_init.sql` → Run. It should end with "Success".
4. Settings → API: copy **Project URL** and the **anon / publishable** key. These two are public (they go into the app).
   Never share the `service_role` / secret key.
5. The two public values are in the GitHub workflows (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`).

Moderation: Table Editor → `reports`, filter `hidden = true`. Delete a bad post, or set `hidden` to false to restore it.
