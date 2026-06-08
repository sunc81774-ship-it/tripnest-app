# AGENTS.md

## Project Overview

This project is a mobile-first travel planning app prototype named **TripNest**.

Current scope:

- Mobile-first frontend app located in this folder.
- Netlify production deployment is live at `https://tripnest-travel-planner.netlify.app`.
- Netlify Functions API is implemented under `netlify/functions`.
- Supabase is connected through Netlify Function environment variables.
- Supabase schema, seed data, and grants are maintained in `supabase-schema.sql`.
- Login and social auth are simulated.
- Destination, itinerary, recommendation, preference, feedback, and map flows call the API first and fall back to local demo state if the API is unavailable.
- Generated travel images are stored locally in `assets/`.

## Project Structure

```text
travel planning/
  index.html
  styles.css
  app.js
  netlify.toml
  supabase-schema.sql
  netlify/
    functions/
      api.mts
  assets/
    hero-coast.png
    bali.png
    kyoto.png
    swiss-alps.png
```

## How To Run

Open `index.html` directly in a browser for frontend-only fallback testing.

No package install is required for the current frontend prototype.

The map uses Leaflet from a CDN and OpenStreetMap tiles. If the network is unavailable, the app keeps a fallback interactive map UI instead of showing a blank map.

The deployed Netlify site is:

```text
https://tripnest-travel-planner.netlify.app
```

API routes are served through one Netlify Function:

```text
/api/*
```

Production API health check:

```text
https://tripnest-travel-planner.netlify.app/api/health
```

Expected configured response:

```json
{ "ok": true, "env": { "hasSupabaseUrl": true, "hasServiceRoleKey": true } }
```

## Current Frontend Features

- Simulated phone login.
  - Demo verification code: `123456`.
- Simulated social login.
  - Google, Apple, and Facebook buttons create a demo user session.
- Home recommendations.
  - New users receive cold-start recommendations based on popularity, season, rating, and diversity.
  - Saved preferences and created trips influence recommendation order.
- Destination discovery.
  - Search by destination, country, or travel style.
  - Filter by tags such as Beach, Culture, Nature, Adventure, Food, City, and Relax.
- Destination detail modal.
  - Shows image, rating, suggested days, budget, places, and add-trip action.
- Itinerary management.
  - Create itinerary.
  - Add destination as itinerary.
  - View and delete trips.
- Profile and preferences.
  - Save travel interests and budget preference.
  - Preferences are saved through `/api/users/:id/preferences` when Supabase is configured.
  - Before Supabase is configured, preferences fall back to `localStorage`.
- Interactive map.
  - Uses real map tiles when Leaflet loads.
  - Shows destination place markers.
  - Shows route polyline when enabled.
  - Has fallback map markers if online map resources fail.
- Feedback collection.
  - Feedback form collects ease of use, UI, recommendation, map, itinerary scores, category, and comment.
  - Feedback statistics are loaded from `/api/feedback/summary` when Supabase is configured.

## Data Model Notes

Fallback demo data lives in `app.js`.

Important arrays/state:

- `destinations`: destination records, images, tags, rating, budget, popularity, seasonal score, and places.
- `preferenceTags`: selectable user preference tags.
- `state.user`: current demo user.
- `state.preferences`: selected tags and budget.
- `state.trips`: created itineraries.

Frontend persistence currently uses:

```text
localStorage keys:
  tripnest:user
  tripnest:preferences
  tripnest:trips
```

The frontend now prefers API calls and falls back to local data if the API is unavailable or Supabase environment variables are missing.

## Netlify + Supabase Backend

Keep Netlify and Supabase responsibilities separate:

- Netlify hosts the frontend.
- Netlify Functions provide API endpoints.
- Supabase stores users, preferences, destinations, places, itineraries, itinerary items, and feedback.

Netlify environment variables required for the API:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

`SUPABASE_SERVICE_ROLE_KEY` is a backend-only secret. Never add it to `app.js`, `index.html`, client-side code, screenshots, or public docs.

Supabase tables created by `supabase-schema.sql`:

- `users`
- `user_preferences`
- `destinations`
- `places`
- `itineraries`
- `itinerary_items`
- `feedback`

The SQL file also grants the Netlify Function's service role access to the public schema and app tables. If `/api/destinations` returns `permission denied for table destinations`, rerun the grant block at the end of `supabase-schema.sql` in the Supabase SQL Editor.

Implemented API paths:

- `POST /api/auth/send-code`
- `POST /api/auth/verify-code`
- `POST /api/auth/social-login`
- `GET /api/destinations`
- `GET /api/destinations/:id`
- `GET /api/recommendations`
- `GET /api/users/:id/preferences`
- `PUT /api/users/:id/preferences`
- `GET /api/itineraries?userId=...`
- `POST /api/itineraries`
- `DELETE /api/itineraries/:id`
- `GET /api/places?destinationId=...`
- `POST /api/feedback`
- `GET /api/feedback/summary`
- `GET /api/health`

## Design Guidelines

Maintain the current visual direction:

- Mobile-first.
- Clean, simple, and easy to use.
- Rounded corners should stay modest, around `8px`.
- Use local generated images from `assets/` for destination visuals.
- Keep text concise and practical.
- Avoid decorative UI that does not support travel planning.
- Avoid making the app feel like a marketing landing page; the first screen after login should remain the usable app.

When adding new UI:

- Keep controls obvious and tappable.
- Do not introduce crowded layouts.
- Check that text does not overflow on narrow mobile widths.
- Keep navigation consistent with the current six tabs: Home, Explore, Trips, Map, Profile, Feedback.

## Map Notes

The real map currently uses Leaflet and OpenStreetMap:

```html
https://unpkg.com/leaflet@1.9.4/dist/leaflet.css
https://unpkg.com/leaflet@1.9.4/dist/leaflet.js
```

Places include both:

- Real coordinates: `lat`, `lng`
- Fallback map positions: `x`, `y`

Do not remove fallback positions unless the app is fully migrated to a guaranteed map provider.

## Verification

After editing JavaScript, run:

```bash
node --check app.js
node --check netlify/functions/api.mts
```

If the system `node` is unavailable, use the bundled Codex app Node runtime if present:

```bash
/Applications/Codex.app/Contents/Resources/node --check netlify/functions/api.mts
```

Recommended manual test flow:

1. Open `index.html`.
2. Click `Send` to fill demo code.
3. Continue into the app.
4. Check Home recommendations.
5. Search for `Kyoto` in Explore.
6. Open a destination detail modal.
7. Add a trip.
8. Create a trip from the Trips tab.
9. Open Map and toggle Route.
10. Save preferences and confirm Home recommendations update.
11. Submit feedback and check the feedback summary.

Production backend test flow:

1. Open `https://tripnest-travel-planner.netlify.app/api/health`.
2. Confirm both env booleans are `true`.
3. Open `https://tripnest-travel-planner.netlify.app/api/destinations`.
4. Confirm the response is a destination array.
5. Log in on the site with demo code `123456`.
6. Check Supabase `Table Editor > users` for a created user row.
7. Save preferences and check `user_preferences`.
8. Create a trip and check `itineraries`.
9. Submit feedback and check `feedback`.

Before Supabase environment variables are configured, `/api/health` returns a service-unavailable message. After configuration, it should return:

```json
{ "ok": true, "env": { "hasSupabaseUrl": true, "hasServiceRoleKey": true } }
```

## Editing Rules

- Keep project code in `/Users/greych/Documents/travel planning`.
- Do not move generated assets out of `assets/`.
- Do not add build tooling unless the user asks for a framework migration.
- Do not replace the current frontend with backend code; backend integration should be added incrementally.
- Avoid unrelated refactors while adding features.
- Keep API secrets in Netlify environment variables only.
