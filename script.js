// Supabase config for shared real-time registrations across all devices
const SUPABASE_URL = "https://fmjgmvmgbrchixtldsgg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_scjFJigU06tXxCC3eSsUSA_N98YxUB_";

const hasSupabase =
  SUPABASE_URL &&
  SUPABASE_PUBLISHABLE_KEY &&
  !SUPABASE_PUBLISHABLE_KEY.includes("YOUR_SUPABASE_") &&
  typeof window.supabase !== "undefined";

const sbClient = hasSupabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

// Fallback global destinations list
const fallbackDestinations = [
  "Hyderabad, India", "Bengaluru, India", "Mumbai, India", "Delhi, India", "Goa, India",
  "Jaipur, India", "Chennai, India", "Kolkata, India", "Kochi, India", "Varanasi, India",
  "Tokyo, Japan", "Kyoto, Japan", "Osaka, Japan", "Seoul, South Korea", "Bangkok, Thailand",
  "Singapore", "Bali, Indonesia", "Kuala Lumpur, Malaysia", "Hanoi, Vietnam", "Ho Chi Minh City, Vietnam",
  "Dubai, United Arab Emirates", "Abu Dhabi, United Arab Emirates", "Doha, Qatar", "Istanbul, Turkey",
  "Paris, France", "Nice, France", "London, United Kingdom", "Edinburgh, United Kingdom",
  "Rome, Italy", "Florence, Italy", "Venice, Italy", "Milan, Italy",
  "Barcelona, Spain", "Madrid, Spain", "Lisbon, Portugal", "Porto, Portugal",
  "Berlin, Germany", "Munich, Germany", "Amsterdam, Netherlands", "Vienna, Austria",
  "Zurich, Switzerland", "Prague, Czechia", "Budapest, Hungary", "Athens, Greece",
  "Reykjavik, Iceland", "Dublin, Ireland", "Copenhagen, Denmark", "Stockholm, Sweden",
  "New York, United States", "Los Angeles, United States", "San Francisco, United States",
  "Chicago, United States", "Miami, United States", "Austin, United States",
  "Toronto, Canada", "Vancouver, Canada", "Mexico City, Mexico", "Cancun, Mexico",
  "Rio de Janeiro, Brazil", "São Paulo, Brazil", "Buenos Aires, Argentina", "Lima, Peru", "Cusco, Peru",
  "Sydney, Australia", "Melbourne, Australia", "Auckland, New Zealand", "Queenstown, New Zealand",
  "Cape Town, South Africa", "Johannesburg, South Africa", "Cairo, Egypt", "Marrakech, Morocco", "Nairobi, Kenya"
];

let peopleList = JSON.parse(localStorage.getItem("roammates_registered_people")) || [];
let isUnlocked = localStorage.getItem("roammates_unlocked") === "true";
let worldDestinations = [...fallbackDestinations];

// DOM Elements
const peopleGrid = document.getElementById("peopleGrid");
const citySearch = document.getElementById("citySearch");
const clearCityBtn = document.getElementById("clearCityBtn");
const cityFilterSuggestions = document.getElementById("cityFilterSuggestions");
const roleFilter = document.getElementById("roleFilter");
const langSearch = document.getElementById("langSearch");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const accessBadge = document.getElementById("accessBadge");
const openModalBtn = document.getElementById("openModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const userOriginInput = document.getElementById("userOrigin");
const originSuggestions = document.getElementById("originSuggestions");
const userCurrentCityInput = document.getElementById("userCurrentCity");
const destSuggestions = document.getElementById("destSuggestions");
const toast = document.getElementById("toast");

async function init() {
  updateAccessUI();
  await loadRegisteredPeople();
  renderPeople();
  loadGlobalDestinations();
  subscribeToRealtimeProfiles();
}

// Load all registered profiles from Supabase (or localStorage if Supabase isn't active)
async function loadRegisteredPeople() {
  if (!sbClient) {
    peopleList = JSON.parse(localStorage.getItem("roammates_registered_people")) || [];
    return;
  }

  const { data, error } = await sbClient
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (!error && Array.isArray(data)) {
    peopleList = data.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      origin: row.origin,
      currentCity: row.current_city,
      languages: Array.isArray(row.languages) ? row.languages : [],
      contact: row.contact,
      bio: row.bio
    }));
    addProfilePlacesToSuggestions(peopleList);
  }
}

// Listen for new registrations from other visitors in real time
function subscribeToRealtimeProfiles() {
  if (!sbClient) return;

  sbClient
    .channel("public:profiles")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "profiles" },
      (payload) => {
        const row = payload.new;
        if (!peopleList.some((p) => p.id === row.id)) {
          const incoming = {
            id: row.id,
            name: row.name,
            role: row.role,
            origin: row.origin,
            currentCity: row.current_city,
            languages: Array.isArray(row.languages) ? row.languages : [],
            contact: row.contact,
            bio: row.bio
          };
          peopleList.unshift(incoming);
          addProfilePlacesToSuggestions([incoming]);
          renderPeople();
        }
      }
    )
    .subscribe();
}

function addProfilePlacesToSuggestions(list) {
  const set = new Set(worldDestinations);
  list.forEach((p) => {
    if (p.currentCity) set.add(p.currentCity);
    if (p.origin) set.add(p.origin);
  });
  worldDestinations = Array.from(set);
}

async function loadGlobalDestinations() {
  try {
    const response = await fetch(
      "https://cdn.jsdelivr.net/gh/russ666/all-countries-and-cities-json@master/countries.min.json"
    );
    if (!response.ok) return;

    const data = await response.json();
    const combined = new Set(worldDestinations);

    Object.entries(data).forEach(([country, cities]) => {
      combined.add(country);
      if (Array.isArray(cities)) {
        cities.slice(0, 25).forEach((city) => {
          combined.add(`${city},${country}`);
        });
      }
    });

    worldDestinations = Array.from(combined);
  } catch {
    // Keep current list if offline
  }
}

function updateAccessUI() {
  if (isUnlocked) {
    accessBadge.textContent = "🔓 Contacts Unlocked";
    accessBadge.className = "badge badge-unlocked";
    openModalBtn.textContent = "+ Register Another Person";
  } else {
    accessBadge.textContent = "🔒 Contacts Locked";
    accessBadge.className = "badge badge-locked";
    openModalBtn.textContent = "+ Share Profile to Unlock";
  }
}

function renderPeople() {
  const searchedDest = citySearch.value.trim().toLowerCase();
  const selectedRole = roleFilter.value;
  const searchedLang = langSearch.value.trim().toLowerCase();

  clearCityBtn.classList.toggle("hidden", searchedDest.length === 0);

  resultsTitle.textContent = searchedDest
    ? `Registered People in "${citySearch.value.trim()}"`
    : "All Registered People";

  const filtered = peopleList.filter((person) => {
    const matchDest =
      searchedDest === "" ||
      person.currentCity.toLowerCase().includes(searchedDest) ||
      person.origin.toLowerCase().includes(searchedDest);
    const matchRole = selectedRole === "ALL" || person.role === selectedRole;
    const matchLang =
      searchedLang === "" ||
      person.languages.some((lang) => lang.toLowerCase().includes(searchedLang));

    return matchDest && matchRole && matchLang;
  });

  resultsCount.textContent =
    filtered.length === peopleList.length
      ? `${peopleList.length}${peopleList.length === 1 ? "person" : "people"}`
      : `${filtered.length} of${peopleList.length} people`;

  if (filtered.length === 0) {
    const emptyMsg =
      peopleList.length === 0
        ? `No one has registered yet. Click <strong>"+ Share Profile to Unlock"</strong> to register the first profile!`
        : `No registered people match your active filters. Click <strong>"Show All"</strong> to view everyone.`;

    peopleGrid.innerHTML = `<p style="color: #64748b; grid-column: 1/-1;">${emptyMsg}</p>`;
    return;
  }

  peopleGrid.innerHTML = filtered
    .map((person) => {
      const roleClass = person.role === "Local" ? "role-local" : "role-traveler";
      const cleanPhone = person.contact.replace(/[^0-9]/g, "");

      const contactSection = isUnlocked
        ? `
          <div class="unlocked-contact">
            <span class="phone-number">📞 ${escapeHTML(person.contact)}</span>
            <div class="action-btns">
              <button class="mini-btn" onclick="copyNumber('${escapeHTML(person.contact)}')">Copy</button>
              <a class="mini-btn whatsapp" href="https://wa.me/${cleanPhone}" target="_blank" rel="noopener">WhatsApp</a>
            </div>
          </div>
        `
        : `
          <div class="locked-overlay">
            <span class="blurred-number">+91 98XXX XXXXX</span>
            <button class="unlock-link" onclick="openModal()">Unlock Contact</button>
          </div>
        `;

      return `
        <article class="card">
          <div>
            <div class="card-top">
              <div class="person-info">
                <h3>${escapeHTML(person.name)}</h3>
                <div class="meta-line">📍 Currently in <strong>${escape