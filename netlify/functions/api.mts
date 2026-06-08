function json(data, status = 200) {
  return Response.json(data, { status });
}

function getEnv(name) {
  const netlifyEnv = globalThis.Netlify?.env?.get?.(name);
  return netlifyEnv || process.env[name];
}

function getEnvStatus() {
  return {
    hasSupabaseUrl: Boolean(getEnv("SUPABASE_URL")),
    hasServiceRoleKey: Boolean(getEnv("SUPABASE_SERVICE_ROLE_KEY"))
  };
}

function getSupabaseConfig() {
  const rawUrl = getEnv("SUPABASE_URL");
  const key = getEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!rawUrl || !key) {
    throw new Error("Supabase environment variables are not configured.");
  }
  const url = rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
  return { url: url.replace(/\/$/, ""), key };
}

async function supabase(path, options = {}) {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(body?.message || `Supabase request failed: ${response.status}`);
  }
  return body;
}

function normalizeDestination(destination, places = []) {
  return {
    id: destination.id,
    name: destination.name,
    country: destination.country,
    image: destination.image_url,
    tags: destination.tags || [],
    budget: destination.budget_level,
    rating: Number(destination.rating),
    days: destination.suggested_days,
    popularity: destination.popularity_score,
    season: destination.seasonal_score,
    description: destination.description,
    places: places.map((place) => ({
      id: place.id,
      name: place.name,
      type: place.type,
      x: place.map_x,
      y: place.map_y,
      lat: Number(place.latitude),
      lng: Number(place.longitude),
      note: place.description
    }))
  };
}

async function getDestinations(url) {
  const search = url.searchParams.get("search")?.trim();
  const tag = url.searchParams.get("tag");
  let query = "destinations?select=*&order=popularity_score.desc";
  if (search) {
    const value = encodeURIComponent(`%${search}%`);
    query += `&or=(name.ilike.${value},country.ilike.${value},description.ilike.${value})`;
  }
  if (tag && tag !== "All") {
    query += `&tags=cs.{${encodeURIComponent(tag)}}`;
  }
  const destinations = await supabase(query);
  const places = await supabase("places?select=*&order=sort_order.asc");
  return destinations.map((destination) =>
    normalizeDestination(
      destination,
      places.filter((place) => place.destination_id === destination.id)
    )
  );
}

async function getDestination(id) {
  const destinations = await supabase(`destinations?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!destinations.length) return null;
  const places = await supabase(`places?destination_id=eq.${encodeURIComponent(id)}&select=*&order=sort_order.asc`);
  return normalizeDestination(destinations[0], places);
}

async function upsertUser(user) {
  const payload = {
    name: user.name,
    phone: user.phone || null,
    login_type: user.loginType,
    social_provider: user.provider || null
  };
  const existingQuery = user.phone
    ? `users?phone=eq.${encodeURIComponent(user.phone)}&select=*&limit=1`
    : `users?login_type=eq.${encodeURIComponent(user.loginType)}&select=*&limit=1`;
  const existing = await supabase(existingQuery);

  if (existing.length) {
    const [updated] = await supabase(`users?id=eq.${existing[0].id}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    return formatUser(updated);
  }

  const [created] = await supabase("users", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return formatUser(created);
}

function formatUser(user) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    loginType: user.login_type
  };
}

async function getPreferences(userId) {
  const rows = await supabase(`user_preferences?user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`);
  if (!rows.length) return { tags: [], budget: "mid", travelStyle: "relax" };
  return {
    tags: rows[0].interests || [],
    budget: rows[0].budget || "mid",
    travelStyle: rows[0].travel_style || "relax"
  };
}

async function savePreferences(userId, preferences) {
  const payload = {
    user_id: userId,
    interests: preferences.tags || [],
    budget: preferences.budget || "mid",
    travel_style: preferences.travelStyle || "relax"
  };
  const [row] = await supabase("user_preferences?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(payload)
  });
  return {
    tags: row.interests || [],
    budget: row.budget || "mid",
    travelStyle: row.travel_style || "relax"
  };
}

async function getItineraries(userId) {
  const rows = await supabase(`itineraries?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc`);
  return rows.map(formatTrip);
}

async function createItinerary(payload) {
  const [row] = await supabase("itineraries", {
    method: "POST",
    body: JSON.stringify({
      user_id: payload.userId,
      name: payload.name,
      destination_id: payload.destinationId,
      start_date: payload.startDate,
      end_date: payload.endDate
    })
  });
  return formatTrip(row);
}

async function deleteItinerary(id) {
  await supabase(`itineraries?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  return { ok: true };
}

function formatTrip(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    destinationId: row.destination_id,
    startDate: row.start_date,
    endDate: row.end_date
  };
}

async function getRecommendations(userId) {
  const [destinations, preferences, trips] = await Promise.all([
    getDestinations(new URL("https://local/api/destinations")),
    userId ? getPreferences(userId) : Promise.resolve({ tags: [], budget: "mid" }),
    userId ? getItineraries(userId) : Promise.resolve([])
  ]);
  const hasTrips = trips.length > 0;
  const hasPreferences = preferences.tags.length > 0;

  return destinations
    .map((destination) => {
      const preferenceScore = destination.tags.filter((tag) => preferences.tags.includes(tag)).length * 22;
      const budgetScore = destination.budget === preferences.budget ? 12 : 0;
      const tripScore = trips.some((trip) => trip.destinationId === destination.id) ? 8 : 0;
      const score =
        hasTrips || hasPreferences
          ? destination.popularity * 0.35 + destination.rating * 8 + preferenceScore + budgetScore + tripScore
          : destination.popularity * 0.5 + destination.rating * 6 + destination.season * 0.2;
      return { ...destination, score };
    })
    .sort((a, b) => b.score - a.score);
}

async function saveFeedback(payload) {
  const [row] = await supabase("feedback", {
    method: "POST",
    body: JSON.stringify({
      user_id: payload.userId || null,
      usability_score: payload.usabilityScore,
      ui_score: payload.uiScore,
      recommendation_score: payload.recommendationScore,
      map_score: payload.mapScore,
      itinerary_score: payload.itineraryScore,
      category: payload.category || "general",
      comment: payload.comment || ""
    })
  });
  return row;
}

async function getFeedbackSummary() {
  const rows = await supabase("feedback?select=*");
  if (!rows.length) {
    return { count: 0, averages: {}, categories: {} };
  }
  const scoreKeys = ["usability_score", "ui_score", "recommendation_score", "map_score", "itinerary_score"];
  const averages = Object.fromEntries(
    scoreKeys.map((key) => [key, Number((rows.reduce((sum, row) => sum + Number(row[key] || 0), 0) / rows.length).toFixed(1))])
  );
  const categories = rows.reduce((acc, row) => {
    acc[row.category || "general"] = (acc[row.category || "general"] || 0) + 1;
    return acc;
  }, {});
  return { count: rows.length, averages, categories };
}

async function readJson(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const parts = path.split("/").filter(Boolean);

  try {
    if (path === "health") {
      getSupabaseConfig();
      return json({ ok: true, env: getEnvStatus() });
    }

    if (path === "auth/send-code" && req.method === "POST") {
      return json({ code: "123456" });
    }

    if (path === "auth/verify-code" && req.method === "POST") {
      const body = await readJson(req);
      if (body.code !== "123456") return json({ error: "Invalid verification code." }, 400);
      const user = await upsertUser({ name: "Guest Traveler", phone: body.phone, loginType: "Phone login" });
      return json({ user, preferences: await getPreferences(user.id), trips: await getItineraries(user.id) });
    }

    if (path === "auth/social-login" && req.method === "POST") {
      const body = await readJson(req);
      const provider = body.provider || "Social";
      const user = await upsertUser({ name: `${provider} Traveler`, loginType: `${provider} login`, provider });
      return json({ user, preferences: await getPreferences(user.id), trips: await getItineraries(user.id) });
    }

    if (parts[0] === "destinations" && req.method === "GET") {
      if (parts[1]) return json(await getDestination(parts[1]));
      return json(await getDestinations(url));
    }

    if (path === "recommendations" && req.method === "GET") {
      return json(await getRecommendations(url.searchParams.get("userId")));
    }

    if (parts[0] === "users" && parts[2] === "preferences") {
      if (req.method === "GET") return json(await getPreferences(parts[1]));
      if (req.method === "PUT") return json(await savePreferences(parts[1], await readJson(req)));
    }

    if (parts[0] === "itineraries") {
      if (req.method === "GET") return json(await getItineraries(url.searchParams.get("userId")));
      if (req.method === "POST") return json(await createItinerary(await readJson(req)), 201);
      if (req.method === "DELETE" && parts[1]) return json(await deleteItinerary(parts[1]));
    }

    if (path === "places" && req.method === "GET") {
      const destinationId = url.searchParams.get("destinationId");
      return json(await supabase(`places?destination_id=eq.${encodeURIComponent(destinationId)}&select=*&order=sort_order.asc`));
    }

    if (path === "feedback" && req.method === "POST") {
      return json(await saveFeedback(await readJson(req)), 201);
    }

    if (path === "feedback/summary" && req.method === "GET") {
      return json(await getFeedbackSummary());
    }

    return json({ error: "Not found." }, 404);
  } catch (error) {
    return json({ error: error.message }, error.message.includes("environment variables") ? 503 : 500);
  }
};

export const config = {
  path: "/api/*"
};
