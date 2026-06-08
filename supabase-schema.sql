create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text unique,
  login_type text not null,
  social_provider text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_preferences (
  user_id uuid primary key references users(id) on delete cascade,
  interests text[] not null default '{}',
  budget text not null default 'mid',
  travel_style text not null default 'relax',
  preferred_season text,
  updated_at timestamptz not null default now()
);

create table if not exists destinations (
  id text primary key,
  name text not null,
  country text not null,
  description text not null,
  image_url text not null,
  tags text[] not null default '{}',
  budget_level text not null default 'mid',
  rating numeric(2,1) not null default 4.5,
  suggested_days integer not null default 3,
  popularity_score integer not null default 50,
  seasonal_score integer not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists places (
  id text primary key,
  destination_id text not null references destinations(id) on delete cascade,
  name text not null,
  type text not null,
  latitude numeric(10,6) not null,
  longitude numeric(10,6) not null,
  map_x integer not null,
  map_y integer not null,
  description text not null,
  sort_order integer not null default 1
);

create table if not exists itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  destination_id text not null references destinations(id),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists itinerary_items (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references itineraries(id) on delete cascade,
  day_number integer not null,
  place_id text references places(id),
  note text,
  sort_order integer not null default 1
);

create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  usability_score integer not null check (usability_score between 1 and 5),
  ui_score integer not null check (ui_score between 1 and 5),
  recommendation_score integer not null check (recommendation_score between 1 and 5),
  map_score integer not null check (map_score between 1 and 5),
  itinerary_score integer not null check (itinerary_score between 1 and 5),
  category text not null default 'general',
  comment text,
  created_at timestamptz not null default now()
);

insert into destinations (id, name, country, description, image_url, tags, budget_level, rating, suggested_days, popularity_score, seasonal_score)
values
  ('bali', 'Bali', 'Indonesia', 'Rice terraces, temple routes, beaches, and slow island days.', 'assets/bali.png', array['Beach', 'Culture', 'Relax'], 'mid', 4.8, 5, 92, 88),
  ('kyoto', 'Kyoto', 'Japan', 'Traditional streets, temples, refined food, and calm city walks.', 'assets/kyoto.png', array['Culture', 'City', 'Food'], 'mid', 4.9, 4, 89, 94),
  ('swiss', 'Swiss Alps', 'Switzerland', 'Alpine lakes, scenic trains, mountain villages, and hiking trails.', 'assets/swiss-alps.png', array['Nature', 'Adventure', 'Premium'], 'premium', 4.9, 6, 86, 91),
  ('mallorca', 'Mallorca Coast', 'Spain', 'Clear water, coastal trails, village lunches, and easy day trips.', 'assets/hero-coast.png', array['Beach', 'Nature', 'Relax'], 'mid', 4.7, 4, 84, 95)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  description = excluded.description,
  image_url = excluded.image_url,
  tags = excluded.tags,
  budget_level = excluded.budget_level,
  rating = excluded.rating,
  suggested_days = excluded.suggested_days,
  popularity_score = excluded.popularity_score,
  seasonal_score = excluded.seasonal_score;

insert into places (id, destination_id, name, type, latitude, longitude, map_x, map_y, description, sort_order)
values
  ('ubud', 'bali', 'Ubud Terraces', 'Nature', -8.4319, 115.2793, 31, 38, 'Morning walk and local cafes.', 1),
  ('tanah-lot', 'bali', 'Tanah Lot', 'Culture', -8.6212, 115.0868, 62, 57, 'Sunset temple viewpoint.', 2),
  ('seminyak', 'bali', 'Seminyak Beach', 'Beach', -8.6913, 115.1682, 45, 76, 'Beach dinner and coastal walk.', 3),
  ('gion', 'kyoto', 'Gion District', 'Culture', 35.0036, 135.7786, 34, 42, 'Historic lanes and tea houses.', 1),
  ('kiyomizu', 'kyoto', 'Kiyomizu Route', 'Culture', 34.9949, 135.7850, 58, 34, 'Temple route with city views.', 2),
  ('nishiki', 'kyoto', 'Nishiki Market', 'Food', 35.0050, 135.7649, 66, 68, 'Local snacks and lunch stop.', 3),
  ('alpine-lake', 'swiss', 'Alpine Lake', 'Nature', 46.6693, 7.8756, 28, 62, 'Quiet lake route.', 1),
  ('scenic-train', 'swiss', 'Scenic Train', 'Route', 46.5981, 7.9077, 53, 46, 'Panoramic rail section.', 2),
  ('summit-trail', 'swiss', 'Summit Trail', 'Adventure', 46.5775, 7.9904, 72, 28, 'Half-day mountain hike.', 3),
  ('blue-cove', 'mallorca', 'Blue Cove', 'Beach', 39.3332, 3.1704, 24, 55, 'Swim stop and photos.', 1),
  ('coastal-trail', 'mallorca', 'Coastal Trail', 'Route', 39.7967, 2.6942, 54, 42, 'Cliff walk route.', 2),
  ('stone-village', 'mallorca', 'Stone Village', 'Food', 39.7107, 2.6222, 74, 67, 'Lunch and local shops.', 3)
on conflict (id) do update set
  destination_id = excluded.destination_id,
  name = excluded.name,
  type = excluded.type,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  map_x = excluded.map_x,
  map_y = excluded.map_y,
  description = excluded.description,
  sort_order = excluded.sort_order;

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
