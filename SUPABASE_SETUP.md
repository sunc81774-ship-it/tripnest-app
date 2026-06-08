# Supabase Setup

This app is already prepared for Supabase through Netlify Functions.

The deployed site is:

```text
https://tripnest-travel-planner.netlify.app
```

The backend API is:

```text
https://tripnest-travel-planner.netlify.app/api/*
```

## 1. Create A Supabase Project

1. Open Supabase.
2. Create a new project.
3. Choose any project name, for example `tripnest-travel-planner`.
4. Wait until the project is ready.

## 2. Create Tables And Seed Data

1. Open the Supabase SQL editor.
2. Open this project file:

```text
supabase-schema.sql
```

3. Copy the full SQL content.
4. Paste it into Supabase SQL editor.
5. Run it.

This creates and seeds:

- `users`
- `user_preferences`
- `destinations`
- `places`
- `itineraries`
- `itinerary_items`
- `feedback`

If the API returns `permission denied for table destinations`, run the permission
section at the end of `supabase-schema.sql` again. It grants the Netlify Function
service key access to the app tables.

## 3. Get Supabase Keys

From the Supabase project settings, copy:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Use the service role key only in Netlify environment variables. Do not expose it in frontend code.

## 4. Set Netlify Environment Variables

Set these variables on the Netlify project:

```text
SUPABASE_URL=<your Supabase project URL>
SUPABASE_SERVICE_ROLE_KEY=<your Supabase service role key>
```

Netlify project:

```text
https://app.netlify.com/projects/tripnest-travel-planner
```

After setting the variables, redeploy the site.

## 5. Verify Connection

After redeploy, open:

```text
https://tripnest-travel-planner.netlify.app/api/health
```

Expected response:

```json
{ "ok": true }
```

## 6. Features That Use Supabase

Once Supabase is connected:

- Phone login creates or reads a user record.
- Social login creates or reads a demo social user.
- Destinations load from Supabase.
- Recommendations are calculated in the Netlify Function using Supabase data.
- Preferences save to `user_preferences`.
- Itineraries save to `itineraries`.
- Feedback saves to `feedback`.
- Feedback summary reads live statistics from Supabase.

If Supabase is not configured, the frontend falls back to local demo data so the app remains usable.
