let destinations = [
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    image: "assets/bali.png",
    tags: ["Beach", "Culture", "Relax"],
    budget: "mid",
    rating: 4.8,
    days: 5,
    popularity: 92,
    season: 88,
    description: "Rice terraces, temple routes, beaches, and slow island days.",
    places: [
      { id: "ubud", name: "Ubud Terraces", type: "Nature", x: 31, y: 38, lat: -8.4319, lng: 115.2793, note: "Morning walk and local cafes." },
      { id: "temple", name: "Tanah Lot", type: "Culture", x: 62, y: 57, lat: -8.6212, lng: 115.0868, note: "Sunset temple viewpoint." },
      { id: "seminyak", name: "Seminyak Beach", type: "Beach", x: 45, y: 76, lat: -8.6913, lng: 115.1682, note: "Beach dinner and coastal walk." }
    ]
  },
  {
    id: "kyoto",
    name: "Kyoto",
    country: "Japan",
    image: "assets/kyoto.png",
    tags: ["Culture", "City", "Food"],
    budget: "mid",
    rating: 4.9,
    days: 4,
    popularity: 89,
    season: 94,
    description: "Traditional streets, temples, refined food, and calm city walks.",
    places: [
      { id: "gion", name: "Gion District", type: "Culture", x: 34, y: 42, lat: 35.0036, lng: 135.7786, note: "Historic lanes and tea houses." },
      { id: "kiyomizu", name: "Kiyomizu Route", type: "Culture", x: 58, y: 34, lat: 34.9949, lng: 135.7850, note: "Temple route with city views." },
      { id: "market", name: "Nishiki Market", type: "Food", x: 66, y: 68, lat: 35.0050, lng: 135.7649, note: "Local snacks and lunch stop." }
    ]
  },
  {
    id: "swiss",
    name: "Swiss Alps",
    country: "Switzerland",
    image: "assets/swiss-alps.png",
    tags: ["Nature", "Adventure", "Premium"],
    budget: "premium",
    rating: 4.9,
    days: 6,
    popularity: 86,
    season: 91,
    description: "Alpine lakes, scenic trains, mountain villages, and hiking trails.",
    places: [
      { id: "lake", name: "Alpine Lake", type: "Nature", x: 28, y: 62, lat: 46.6693, lng: 7.8756, note: "Quiet lake route." },
      { id: "rail", name: "Scenic Train", type: "Route", x: 53, y: 46, lat: 46.5981, lng: 7.9077, note: "Panoramic rail section." },
      { id: "trail", name: "Summit Trail", type: "Adventure", x: 72, y: 28, lat: 46.5775, lng: 7.9904, note: "Half-day mountain hike." }
    ]
  },
  {
    id: "mallorca",
    name: "Mallorca Coast",
    country: "Spain",
    image: "assets/hero-coast.png",
    tags: ["Beach", "Nature", "Relax"],
    budget: "mid",
    rating: 4.7,
    days: 4,
    popularity: 84,
    season: 95,
    description: "Clear water, coastal trails, village lunches, and easy day trips.",
    places: [
      { id: "cove", name: "Blue Cove", type: "Beach", x: 24, y: 55, lat: 39.3332, lng: 3.1704, note: "Swim stop and photos." },
      { id: "trail", name: "Coastal Trail", type: "Route", x: 54, y: 42, lat: 39.7967, lng: 2.6942, note: "Cliff walk route." },
      { id: "village", name: "Stone Village", type: "Food", x: 74, y: 67, lat: 39.7107, lng: 2.6222, note: "Lunch and local shops." }
    ]
  }
];

const preferenceTags = ["Beach", "Culture", "Nature", "Adventure", "Food", "City", "Relax"];
let remoteRecommendations = null;

async function apiRequest(path, options = {}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `API request failed: ${response.status}`);
  }
  return data;
}

function applySession(payload) {
  state.user = payload.user;
  state.preferences = payload.preferences || state.preferences;
  state.trips = payload.trips || state.trips;
  saveState();
}

const state = {
  user: JSON.parse(localStorage.getItem("tripnest:user")) || null,
  preferences: JSON.parse(localStorage.getItem("tripnest:preferences")) || {
    tags: [],
    budget: "mid"
  },
  trips: JSON.parse(localStorage.getItem("tripnest:trips")) || [],
  activeFilter: "All",
  selectedMapDestination: "bali",
  selectedPlaceId: null,
  showRoute: false
};

const els = {
  authScreen: document.querySelector("#authScreen"),
  appScreen: document.querySelector("#appScreen"),
  loginForm: document.querySelector("#loginForm"),
  sendCodeBtn: document.querySelector("#sendCodeBtn"),
  phoneInput: document.querySelector("#phoneInput"),
  codeInput: document.querySelector("#codeInput"),
  tabs: document.querySelectorAll(".tab"),
  views: document.querySelectorAll(".view"),
  recommendationList: document.querySelector("#recommendationList"),
  recommendationReason: document.querySelector("#recommendationReason"),
  destinationList: document.querySelector("#destinationList"),
  searchInput: document.querySelector("#searchInput"),
  filterChips: document.querySelector("#filterChips"),
  tripDestination: document.querySelector("#tripDestination"),
  tripForm: document.querySelector("#tripForm"),
  tripList: document.querySelector("#tripList"),
  homeTrips: document.querySelector("#homeTrips"),
  mapDestination: document.querySelector("#mapDestination"),
  mapMarkers: document.querySelector("#mapMarkers"),
  mapInfo: document.querySelector("#mapInfo"),
  routeToggle: document.querySelector("#routeToggle"),
  routePath: document.querySelector("#routePath"),
  mapCard: document.querySelector(".map-card"),
  realMap: document.querySelector("#realMap"),
  preferenceGrid: document.querySelector("#preferenceGrid"),
  preferenceForm: document.querySelector("#preferenceForm"),
  budgetSelect: document.querySelector("#budgetSelect"),
  profileShortcut: document.querySelector("#profileShortcut"),
  profileInitial: document.querySelector("#profileInitial"),
  profileAvatar: document.querySelector("#profileAvatar"),
  profileName: document.querySelector("#profileName"),
  profileLoginType: document.querySelector("#profileLoginType"),
  headerKicker: document.querySelector("#headerKicker"),
  destinationDialog: document.querySelector("#destinationDialog"),
  destinationDetail: document.querySelector("#destinationDetail"),
  feedbackForm: document.querySelector("#feedbackForm"),
  feedbackSummary: document.querySelector("#feedbackSummary"),
  toast: document.querySelector("#toast")
};

let leafletMap;
let leafletLayers = [];

function saveState() {
  localStorage.setItem("tripnest:user", JSON.stringify(state.user));
  localStorage.setItem("tripnest:preferences", JSON.stringify(state.preferences));
  localStorage.setItem("tripnest:trips", JSON.stringify(state.trips));
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("active");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("active"), 2200);
}

function switchScreen(isLoggedIn) {
  els.authScreen.classList.toggle("active", !isLoggedIn);
  els.appScreen.classList.toggle("active", isLoggedIn);
}

function switchView(viewId) {
  els.views.forEach((view) => view.classList.toggle("active", view.id === viewId));
  els.tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === viewId));
  const titleMap = {
    homeView: "Where to next?",
    exploreView: "Explore destinations",
    tripsView: "Manage trips",
    mapView: "Explore the map",
    profileView: "Your profile",
    feedbackView: "Share feedback"
  };
  document.querySelector("#headerTitle").textContent = titleMap[viewId];
  if (viewId === "mapView") {
    window.setTimeout(renderMap, 60);
  }
}

function getRecommendations() {
  const hasTrips = state.trips.length > 0;
  const hasPreferences = state.preferences.tags.length > 0;

  if (!hasTrips && !hasPreferences) {
    els.recommendationReason.textContent = "Popular, seasonal, and varied picks";
    return [...destinations]
      .sort((a, b) => b.popularity + b.season + b.rating * 10 - (a.popularity + a.season + a.rating * 10))
      .slice(0, 4);
  }

  els.recommendationReason.textContent = hasTrips ? "Based on your trip history" : "Based on your preferences";
  return [...destinations]
    .map((destination) => {
      const preferenceScore = destination.tags.filter((tag) => state.preferences.tags.includes(tag)).length * 22;
      const budgetScore = destination.budget === state.preferences.budget ? 12 : 0;
      const tripScore = state.trips.some((trip) => trip.destinationId === destination.id) ? 8 : 0;
      return {
        ...destination,
        score: destination.popularity * 0.35 + destination.rating * 8 + preferenceScore + budgetScore + tripScore
      };
    })
    .sort((a, b) => b.score - a.score);
}

function destinationCard(destination, compact = false) {
  const tags = destination.tags.map((tag) => `<span class="tag">${tag}</span>`).join("");
  return `
    <article class="destination-card">
      <div class="destination-media">
        <img src="${destination.image}" alt="${destination.name}" />
        <span class="score-pill">${destination.rating.toFixed(1)}</span>
      </div>
      <div class="destination-body">
        <div class="card-title-row">
          <div>
            <h4>${destination.name}</h4>
            <p>${destination.country} · ${destination.days} days</p>
          </div>
          <strong>${budgetLabel(destination.budget)}</strong>
        </div>
        ${compact ? "" : `<p>${destination.description}</p>`}
        <div class="tag-row">${tags}</div>
        <div class="card-actions">
          <button class="icon-link" type="button" data-open-destination="${destination.id}">Details</button>
          <button class="icon-link" type="button" data-quick-trip="${destination.id}">Add trip</button>
        </div>
      </div>
    </article>
  `;
}

function budgetLabel(value) {
  return {
    budget: "$",
    mid: "$$",
    premium: "$$$"
  }[value];
}

function renderRecommendations() {
  els.recommendationList.innerHTML = (remoteRecommendations || getRecommendations())
    .map((destination) => destinationCard(destination, true))
    .join("");
}

function renderFilters() {
  const filters = ["All", ...preferenceTags];
  els.filterChips.innerHTML = filters
    .map((filter) => `<button class="chip ${state.activeFilter === filter ? "active" : ""}" type="button" data-filter="${filter}">${filter}</button>`)
    .join("");
}

function renderDestinations() {
  const query = els.searchInput.value.trim().toLowerCase();
  const results = destinations.filter((destination) => {
    const matchesFilter = state.activeFilter === "All" || destination.tags.includes(state.activeFilter);
    const haystack = `${destination.name} ${destination.country} ${destination.tags.join(" ")}`.toLowerCase();
    return matchesFilter && haystack.includes(query);
  });

  els.destinationList.innerHTML = results.length
    ? results.map((destination) => destinationCard(destination)).join("")
    : `<p class="empty-state">No destination matches this search.</p>`;
}

function renderTripSelects() {
  const options = destinations.map((destination) => `<option value="${destination.id}">${destination.name}</option>`).join("");
  els.tripDestination.innerHTML = options;
  els.mapDestination.innerHTML = options;
  if (!destinations.some((destination) => destination.id === state.selectedMapDestination)) {
    state.selectedMapDestination = destinations[0]?.id || "bali";
  }
  els.mapDestination.value = state.selectedMapDestination;
}

function renderTrips() {
  const tripMarkup = state.trips.length
    ? state.trips
        .map((trip) => {
          const destination = destinations.find((item) => item.id === trip.destinationId);
          if (!destination) return "";
          return `
            <article class="trip-card">
              <img class="trip-thumb" src="${destination.image}" alt="${destination.name}" />
              <div>
                <h4>${trip.name}</h4>
                <p>${destination.name} · ${trip.startDate} to ${trip.endDate}</p>
                <p>${destination.places.map((place) => place.name).join(" · ")}</p>
                <div class="trip-actions">
                  <button class="icon-link" type="button" data-map-trip="${trip.destinationId}">Map</button>
                  <button class="icon-link" type="button" data-delete-trip="${trip.id}">Delete</button>
                </div>
              </div>
            </article>
          `;
        })
        .join("")
    : `<p class="empty-state">Create an itinerary to keep routes, dates, and places together.</p>`;

  els.tripList.innerHTML = tripMarkup;
  els.homeTrips.innerHTML = state.trips.length ? tripMarkup : `<p class="empty-state">No itinerary yet. Add a destination from recommendations or create one in Trips.</p>`;
}

function renderMap() {
  const destination = destinations.find((item) => item.id === state.selectedMapDestination);
  if (!destination) return;
  els.mapMarkers.innerHTML = destination.places
    .map(
      (place, index) => `
        <button
          class="map-marker ${place.id === state.selectedPlaceId ? "selected" : ""}"
          style="left: ${place.x}%; top: ${place.y}%"
          type="button"
          aria-label="${place.name}"
          data-place="${place.id}"
        >${index + 1}</button>
      `
    )
    .join("");

  const selectedPlace = destination.places.find((place) => place.id === state.selectedPlaceId) || destination.places[0];
  state.selectedPlaceId = selectedPlace.id;
  els.routePath.classList.toggle("active", state.showRoute);
  els.mapInfo.innerHTML = `
    <h4>${selectedPlace.name}</h4>
    <p>${destination.name} · ${selectedPlace.type}</p>
    <p>${selectedPlace.note}</p>
  `;
  renderRealMap(destination);
}

function renderRealMap(destination) {
  if (!window.L || !els.realMap) return;
  if (!document.querySelector("#mapView").classList.contains("active")) return;

  if (!leafletMap) {
    leafletMap = L.map(els.realMap, {
      zoomControl: false,
      attributionControl: false
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18
    }).addTo(leafletMap);
    els.mapCard.classList.add("leaflet-ready");
  }

  leafletLayers.forEach((layer) => layer.remove());
  leafletLayers = [];

  const coordinates = destination.places.map((place) => [place.lat, place.lng]);
  destination.places.forEach((place, index) => {
    const marker = L.marker([place.lat, place.lng])
      .addTo(leafletMap)
      .bindPopup(`<strong>${index + 1}. ${place.name}</strong><br>${place.type}<br>${place.note}`);
    marker.on("click", () => {
      state.selectedPlaceId = place.id;
      renderMap();
    });
    leafletLayers.push(marker);
    if (place.id === state.selectedPlaceId) marker.openPopup();
  });

  if (state.showRoute) {
    leafletLayers.push(
      L.polyline(coordinates, {
        color: "#ee6f4d",
        weight: 5,
        opacity: 0.9
      }).addTo(leafletMap)
    );
  }

  leafletMap.fitBounds(coordinates, { padding: [28, 28], maxZoom: 12 });
  window.setTimeout(() => leafletMap.invalidateSize(), 50);
}

function renderPreferences() {
  els.preferenceGrid.innerHTML = preferenceTags
    .map(
      (tag) => `
        <button class="preference-option ${state.preferences.tags.includes(tag) ? "active" : ""}" type="button" data-preference="${tag}">
          ${tag}
        </button>
      `
    )
    .join("");
  els.budgetSelect.value = state.preferences.budget;
}

function renderProfile() {
  const user = state.user || { name: "Guest Traveler", loginType: "Phone login" };
  const initial = user.name.slice(0, 1).toUpperCase();
  els.profileName.textContent = user.name;
  els.profileLoginType.textContent = user.loginType;
  els.profileInitial.textContent = initial;
  els.profileAvatar.textContent = initial;
  els.headerKicker.textContent = state.preferences.tags.length ? `${state.preferences.tags.length} preferences saved` : "New traveler";
}

function openDestination(id) {
  const destination = destinations.find((item) => item.id === id);
  const places = destination.places.map((place) => `<span class="tag">${place.name}</span>`).join("");
  els.destinationDetail.innerHTML = `
    <div class="detail-image">
      <img src="${destination.image}" alt="${destination.name}" />
    </div>
    <div class="detail-content">
      <h3>${destination.name}</h3>
      <p>${destination.country} · ${destination.description}</p>
      <div class="fact-grid">
        <div class="fact"><span>Rating</span><strong>${destination.rating.toFixed(1)}</strong></div>
        <div class="fact"><span>Days</span><strong>${destination.days}</strong></div>
        <div class="fact"><span>Budget</span><strong>${budgetLabel(destination.budget)}</strong></div>
      </div>
      <div class="tag-row">${places}</div>
      <div class="detail-actions">
        <button class="secondary-btn" type="button" data-close-dialog>Close</button>
        <button class="primary-btn" type="button" data-quick-trip="${destination.id}">Add trip</button>
      </div>
    </div>
  `;
  els.destinationDialog.showModal();
}

async function quickTrip(destinationId) {
  const destination = destinations.find((item) => item.id === destinationId);
  const today = new Date();
  const start = today.toISOString().slice(0, 10);
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + Math.max(destination.days - 1, 1));

  const draftTrip = {
    id: crypto.randomUUID(),
    name: `${destination.name} itinerary`,
    destinationId,
    startDate: start,
    endDate: endDate.toISOString().slice(0, 10)
  };
  if (state.user?.id) {
    try {
      const savedTrip = await apiRequest("itineraries", {
        method: "POST",
        body: JSON.stringify({ ...draftTrip, userId: state.user.id })
      });
      state.trips.unshift(savedTrip);
    } catch (error) {
      state.trips.unshift(draftTrip);
      showToast("Saved locally; Supabase is not connected");
    }
  } else {
    state.trips.unshift(draftTrip);
  }
  saveState();
  renderAll();
  showToast("Itinerary added");
}

function renderAll() {
  renderProfile();
  renderRecommendations();
  renderFilters();
  renderDestinations();
  renderTripSelects();
  renderTrips();
  renderMap();
  renderPreferences();
}

async function refreshFromApi() {
  try {
    destinations = await apiRequest("destinations");
    if (state.user?.id) {
      const [preferences, trips, recommendations] = await Promise.all([
        apiRequest(`users/${state.user.id}/preferences`),
        apiRequest(`itineraries?userId=${encodeURIComponent(state.user.id)}`),
        apiRequest(`recommendations?userId=${encodeURIComponent(state.user.id)}`)
      ]);
      state.preferences = preferences;
      state.trips = trips;
      remoteRecommendations = recommendations;
      saveState();
    } else {
      remoteRecommendations = await apiRequest("recommendations");
    }
    renderAll();
  } catch {
    remoteRecommendations = null;
    renderAll();
  }
}

async function refreshFeedbackSummary() {
  try {
    const summary = await apiRequest("feedback/summary");
    if (!summary.count) return;
    els.feedbackSummary.innerHTML = `
      <h4>Feedback summary</h4>
      <p>${summary.count} responses collected.</p>
      <p>Ease ${summary.averages.usability_score} · UI ${summary.averages.ui_score} · Recommendation ${summary.averages.recommendation_score} · Map ${summary.averages.map_score} · Itinerary ${summary.averages.itinerary_score}</p>
    `;
  } catch {
    els.feedbackSummary.innerHTML = `
      <h4>Feedback summary</h4>
      <p>Connect Supabase environment variables to show live response statistics.</p>
    `;
  }
}

els.sendCodeBtn.addEventListener("click", async () => {
  els.codeInput.value = "123456";
  try {
    await apiRequest("auth/send-code", {
      method: "POST",
      body: JSON.stringify({ phone: els.phoneInput.value.trim() })
    });
  } catch {
    // Demo fallback keeps the login flow available before Supabase is configured.
  }
  showToast("Demo code filled: 123456");
});

els.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (els.codeInput.value.trim() !== "123456") {
    showToast("Use demo code 123456");
    return;
  }
  try {
    applySession(
      await apiRequest("auth/verify-code", {
        method: "POST",
        body: JSON.stringify({ phone: els.phoneInput.value.trim(), code: els.codeInput.value.trim() })
      })
    );
    await refreshFromApi();
  } catch {
    state.user = {
      name: "Guest Traveler",
      phone: els.phoneInput.value.trim(),
      loginType: "Phone login"
    };
    saveState();
  }
  saveState();
  switchScreen(true);
  renderAll();
});

document.querySelectorAll("[data-provider]").forEach((button) => {
  button.addEventListener("click", async () => {
    const provider = button.dataset.provider;
    try {
      applySession(
        await apiRequest("auth/social-login", {
          method: "POST",
          body: JSON.stringify({ provider })
        })
      );
      await refreshFromApi();
    } catch {
      state.user = {
        name: `${provider} Traveler`,
        phone: "",
        loginType: `${provider} login`
      };
      saveState();
    }
    saveState();
    switchScreen(true);
    renderAll();
  });
});

els.tabs.forEach((tab) => tab.addEventListener("click", () => switchView(tab.dataset.view)));
els.profileShortcut.addEventListener("click", () => switchView("profileView"));

document.body.addEventListener("click", async (event) => {
  const openButton = event.target.closest("[data-open-destination]");
  const quickButton = event.target.closest("[data-quick-trip]");
  const closeButton = event.target.closest("[data-close-dialog]");
  const filterButton = event.target.closest("[data-filter]");
  const preferenceButton = event.target.closest("[data-preference]");
  const deleteButton = event.target.closest("[data-delete-trip]");
  const mapButton = event.target.closest("[data-map-trip]");
  const markerButton = event.target.closest("[data-place]");

  if (openButton) openDestination(openButton.dataset.openDestination);
  if (quickButton) {
    await quickTrip(quickButton.dataset.quickTrip);
    if (els.destinationDialog.open) els.destinationDialog.close();
  }
  if (closeButton) els.destinationDialog.close();
  if (filterButton) {
    state.activeFilter = filterButton.dataset.filter;
    renderFilters();
    renderDestinations();
  }
  if (preferenceButton) {
    const tag = preferenceButton.dataset.preference;
    state.preferences.tags = state.preferences.tags.includes(tag)
      ? state.preferences.tags.filter((item) => item !== tag)
      : [...state.preferences.tags, tag];
    renderPreferences();
  }
  if (deleteButton) {
    if (state.user?.id) {
      try {
        await apiRequest(`itineraries/${deleteButton.dataset.deleteTrip}`, { method: "DELETE" });
      } catch {
        showToast("Deleted locally; Supabase is not connected");
      }
    }
    state.trips = state.trips.filter((trip) => trip.id !== deleteButton.dataset.deleteTrip);
    saveState();
    renderAll();
    showToast("Itinerary deleted");
  }
  if (mapButton) {
    state.selectedMapDestination = mapButton.dataset.mapTrip;
    state.selectedPlaceId = null;
    switchView("mapView");
    renderAll();
  }
  if (markerButton) {
    state.selectedPlaceId = markerButton.dataset.place;
    renderMap();
  }
});

els.searchInput.addEventListener("input", renderDestinations);

els.tripForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const draftTrip = {
    id: crypto.randomUUID(),
    name: document.querySelector("#tripName").value.trim(),
    destinationId: els.tripDestination.value,
    startDate: document.querySelector("#startDate").value,
    endDate: document.querySelector("#endDate").value
  };
  if (state.user?.id) {
    try {
      const savedTrip = await apiRequest("itineraries", {
        method: "POST",
        body: JSON.stringify({ ...draftTrip, userId: state.user.id })
      });
      state.trips.unshift(savedTrip);
    } catch {
      state.trips.unshift(draftTrip);
      showToast("Saved locally; Supabase is not connected");
    }
  } else {
    state.trips.unshift(draftTrip);
  }
  event.target.reset();
  saveState();
  renderAll();
  showToast("Itinerary saved");
});

els.mapDestination.addEventListener("change", () => {
  state.selectedMapDestination = els.mapDestination.value;
  state.selectedPlaceId = null;
  renderMap();
});

els.routeToggle.addEventListener("click", () => {
  state.showRoute = !state.showRoute;
  els.routeToggle.textContent = state.showRoute ? "Hide" : "Route";
  renderMap();
});

els.preferenceForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  state.preferences.budget = els.budgetSelect.value;
  if (state.user?.id) {
    try {
      state.preferences = await apiRequest(`users/${state.user.id}/preferences`, {
        method: "PUT",
        body: JSON.stringify(state.preferences)
      });
      remoteRecommendations = await apiRequest(`recommendations?userId=${encodeURIComponent(state.user.id)}`);
    } catch {
      showToast("Saved locally; Supabase is not connected");
    }
  }
  saveState();
  renderAll();
  showToast("Preferences saved");
  switchView("homeView");
});

els.feedbackForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    userId: state.user?.id,
    usabilityScore: Number(document.querySelector("#usabilityScore").value),
    uiScore: Number(document.querySelector("#uiScore").value),
    recommendationScore: Number(document.querySelector("#recommendationScore").value),
    mapScore: Number(document.querySelector("#mapScore").value),
    itineraryScore: Number(document.querySelector("#itineraryScore").value),
    category: document.querySelector("#feedbackCategory").value,
    comment: document.querySelector("#feedbackComment").value.trim()
  };
  try {
    await apiRequest("feedback", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    event.target.reset();
    showToast("Feedback submitted");
    await refreshFeedbackSummary();
  } catch {
    showToast("Connect Supabase before collecting live feedback");
  }
});

if (state.user) {
  switchScreen(true);
}

renderAll();
refreshFromApi();
refreshFeedbackSummary();
