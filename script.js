// Supabase config for shared real-time registrations across all devices
const SUPABASE_URL = "https://fmjgmvmgbrchixtldsgg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_scjFJigU06tXxCC3eSsUSA_N98YxUB_";

let sbClient = null;
try {
  const hasSupabase =
    SUPABASE_URL &&
    SUPABASE_PUBLISHABLE_KEY &&
    !SUPABASE_PUBLISHABLE_KEY.includes("YOUR_SUPABASE_") &&
    typeof window.supabase !== "undefined";

  if (hasSupabase) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
} catch (err) {
  console.warn("Supabase init skipped, falling back to localStorage:", err);
  sbClient = null;
}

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

// Attach modal controls first so opening/closing always works
function openModal() {
  if (profileModal) profileModal.classList.remove("hidden");
}

function closeModal() {
  if (profileModal) profileModal.classList.add("hidden");
}

openModalBtn?.addEventListener("click", openModal);
closeModalBtn?.addEventListener("click", closeModal);
profileModal?.addEventListener("click", (e) => {
  if (e.target === profileModal) closeModal();
});

async function init() {
  updateAccessUI();
  renderPeople();
  await loadRegisteredPeople();
  renderPeople();
  loadGlobalDestinations();
  subscribeToRealtimeProfiles();
}

async function loadRegisteredPeople() {
  if (!sbClient) {
    peopleList = JSON.parse(localStorage.getItem("roammates_registered_people")) || [];
    return;
  }

  try {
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
  } catch (err) {
    console.warn("Could not fetch from Supabase:", err);
  }
}

function subscribeToRealtimeProfiles() {
  if (!sbClient) return;

  try {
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
  } catch (err) {
    console.warn("Realtime subscription skipped:", err);
  }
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
          combined.add(`${city}, ${country}`);
        });
      }
    });

    worldDestinations = Array.from(combined);
  } catch {
    // Keep fallback list if offline
  }
}

function updateAccessUI() {
  if (!accessBadge || !openModalBtn) return;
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
  if (!peopleGrid) return;

  const searchedDest = (citySearch?.value || "").trim().toLowerCase();
  const selectedRole = roleFilter?.value || "ALL";
  const searchedLang = (langSearch?.value || "").trim().toLowerCase();

  clearCityBtn?.classList.toggle("hidden", searchedDest.length === 0);

  if (resultsTitle) {
    resultsTitle.textContent = searchedDest
      ? `Registered People in "${citySearch.value.trim()}"`
      : "All Registered People";
  }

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

  if (resultsCount) {
    resultsCount.textContent =
      filtered.length === peopleList.length
        ? `${peopleList.length} ${peopleList.length === 1 ? "person" : "people"}`
        : `${filtered.length} of ${peopleList.length} people`;
  }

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
                <div class="meta-line">📍 Currently in <strong>${escapeHTML(person.currentCity)}</strong></div>
                <div class="meta-line">🏠 From <strong>${escapeHTML(person.origin)}</strong></div>
              </div>
              <span class="role-tag ${roleClass}">${escapeHTML(person.role)}</span>
            </div>

            <p class="bio" style="margin-top: 12px;">${escapeHTML(person.bio)}</p>

            <div class="languages" style="margin-top: 14px;">
              ${person.languages
                .map((lang) => `<span class="lang-chip">💬 ${escapeHTML(lang)}</span>`)
                .join("")}
            </div>
          </div>

          <div class="contact-box">
            ${contactSection}
          </div>
        </article>
      `;
    })
    .join("");
}

function setupDestinationAutocomplete(inputEl, listEl, onSelectCallback) {
  if (!inputEl || !listEl) return;

  function showMatches() {
    const query = inputEl.value.trim().toLowerCase();
    if (!query) {
      listEl.classList.add("hidden");
      return;
    }

    const matches = worldDestinations
      .filter((place) => place.toLowerCase().includes(query))
      .slice(0, 12);

    let html = matches
      .map(
        (place) => `
          <div class="suggestion-item" data-value="${escapeHTML(place)}">
            <span>📍 ${escapeHTML(place)}</span>
            <span class="suggestion-tag">World Place</span>
          </div>
        `
      )
      .join("");

    const exactMatch = matches.some((m) => m.toLowerCase() === query);
    if (!exactMatch) {
      html =
        `
        <div class="suggestion-item" data-value="${escapeHTML(inputEl.value.trim())}">
          <span>Use custom destination: <strong>"${escapeHTML(inputEl.value.trim())}"</strong></span>
          <span class="suggestion-tag">Custom</span>
        </div>
      ` + html;
    }

    listEl.innerHTML = html;
    listEl.classList.remove("hidden");

    listEl.querySelectorAll(".suggestion-item").forEach((item) => {
      item.addEventListener("click", () => {
        const chosen = item.getAttribute("data-value");
        inputEl.value = chosen;
        listEl.classList.add("hidden");
        if (onSelectCallback) onSelectCallback(chosen);
      });
    });
  }

  inputEl.addEventListener("input", () => {
    showMatches();
    if (onSelectCallback) onSelectCallback(inputEl.value);
  });

  inputEl.addEventListener("focus", showMatches);
}

setupDestinationAutocomplete(citySearch, cityFilterSuggestions, () => renderPeople());
setupDestinationAutocomplete(userOriginInput, originSuggestions, null);
setupDestinationAutocomplete(userCurrentCityInput, destSuggestions, null);

clearCityBtn?.addEventListener("click", () => {
  if (citySearch) citySearch.value = "";
  cityFilterSuggestions?.classList.add("hidden");
  renderPeople();
});

resetFiltersBtn?.addEventListener("click", () => {
  if (citySearch) citySearch.value = "";
  if (roleFilter) roleFilter.value = "ALL";
  if (langSearch) langSearch.value = "";
  cityFilterSuggestions?.classList.add("hidden");
  renderPeople();
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".autocomplete-wrapper")) {
    cityFilterSuggestions?.classList.add("hidden");
    originSuggestions?.classList.add("hidden");
    destSuggestions?.classList.add("hidden");
  }
});

profileForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("userName").value.trim();
  const role = document.getElementById("userRole").value;
  const origin = userOriginInput.value.trim();
  const currentCity = userCurrentCityInput.value.trim();
  const languagesRaw = document.getElementById("userLanguages").value;
  const contact = document.getElementById("userContact").value.trim();
  const bio = document.getElementById("userBio").value.trim();

  const languages = languagesRaw
    .split(",")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const newPerson = {
    id: Date.now(),
    name,
    role,
    origin,
    currentCity,
    languages,
    contact,
    bio
  };

  if (sbClient) {
    const { error } = await sbClient.from("profiles").insert([
      {
        id: newPerson.id,
        name: newPerson.name,
        role: newPerson.role,
        origin: newPerson.origin,
        current_city: newPerson.currentCity,
        languages: newPerson.languages,
        contact: newPerson.contact,
        bio: newPerson.bio
      }
    ]);

    if (error) {
      showToast("Could not save to database. Check Supabase table/policies.");
      console.error(error);
      return;
    }
  } else {
    peopleList.unshift(newPerson);
    localStorage.setItem("roammates_registered_people", JSON.stringify(peopleList));
  }

  if (!peopleList.some((p) => p.id === newPerson.id)) {
    peopleList.unshift(newPerson);
  }
  addProfilePlacesToSuggestions([newPerson]);

  isUnlocked = true;
  localStorage.setItem("roammates_unlocked", "true");

  profileForm.reset();
  closeModal();
  updateAccessUI();
  renderPeople();
  showToast("Registered! All contact numbers are now unlocked.");
});

function copyNumber(number) {
  navigator.clipboard.writeText(number);
  showToast(`Copied ${number}`);
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

roleFilter?.addEventListener("change", renderPeople);
langSearch?.addEventListener("input", renderPeople);

init();