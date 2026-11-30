// Initial sample directory data
const initialPeople = [
  {
    id: 1,
    name: "Karthik Reddy",
    role: "Local",
    origin: "Hyderabad, India",
    currentCity: "Hyderabad, India",
    languages: ["English", "Telugu", "Hindi"],
    contact: "+91 98480 12345",
    bio: "Happy to show travelers around Charminar, Golconda Fort, and the best authentic Hyderabadi biryani spots!"
  },
  {
    id: 2,
    name: "Elena Rostova",
    role: "Traveler",
    origin: "Berlin, Germany",
    currentCity: "Hyderabad, India",
    languages: ["German", "English"],
    contact: "+49 170 555 0192",
    bio: "Solo backpacker visiting Hyderabad for 5 days. Would love company for museum visits and evening chai."
  },
  {
    id: 3,
    name: "Kenji Takahashi",
    role: "Local",
    origin: "Tokyo, Japan",
    currentCity: "Tokyo, Japan",
    languages: ["Japanese", "English"],
    contact: "+81 90-1234-5678",
    bio: "Coffee enthusiast in Shibuya. Ask me about hidden ramen alleys or let's grab a drink!"
  },
  {
    id: 4,
    name: "Sofia Martinez",
    role: "Traveler",
    origin: "Madrid, Spain",
    currentCity: "Paris, France",
    languages: ["Spanish", "French", "English"],
    contact: "+34 612 345 678",
    bio: "Exploring Montmartre and art galleries this week. Looking for fellow travelers to split café hopping."
  },
  {
    id: 5,
    name: "Tiago Silva",
    role: "Local",
    origin: "Lisbon, Portugal",
    currentCity: "Lisbon, Portugal",
    languages: ["Portuguese", "English", "Spanish"],
    contact: "+351 912 345 678",
    bio: "Surfer and history buff. Can recommend the best viewpoints (miradouros) and Fado spots."
  },
  {
    id: 6,
    name: "Maya Lin",
    role: "Traveler",
    origin: "Singapore",
    currentCity: "Bali, Indonesia",
    languages: ["English", "Mandarin"],
    contact: "+65 8123 4567",
    bio: "Working remotely from Canggu for a month. Down for sunset beach walks and co-working sessions."
  }
];

// Fallback global destinations list (used immediately & expanded with live world dataset)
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

// State management
let peopleList = JSON.parse(localStorage.getItem("roammates_people")) || initialPeople;
let isUnlocked = localStorage.getItem("roammates_unlocked") === "true";
let worldDestinations = [...fallbackDestinations];

// DOM Elements
const peopleGrid = document.getElementById("peopleGrid");
const citySearch = document.getElementById("citySearch");
const clearCityBtn = document.getElementById("clearCityBtn");
const cityFilterSuggestions = document.getElementById("cityFilterSuggestions");
const roleFilter = document.getElementById("roleFilter");
const langSearch = document.getElementById("langSearch");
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

// Initialize UI & load global countries/cities dataset
function init() {
  updateAccessUI();
  renderPeople();
  loadGlobalDestinations();
}

// Fetch world countries & major cities from public JSON dataset (russ666/all-countries-and-cities-json)
async function loadGlobalDestinations() {
  try {
    const response = await fetch(
      "https://cdn.jsdelivr.net/gh/russ666/all-countries-and-cities-json@master/countries.min.json"
    );
    if (!response.ok) return;

    const data = await response.json(); // { "Country Name": ["City1", "City2", ...] }
    const combined = new Set(fallbackDestinations);

    Object.entries(data).forEach(([country, cities]) => {
      combined.add(country);
      if (Array.isArray(cities)) {
        // Include up to 25 cities per country so autocomplete stays fast & responsive
        cities.slice(0, 25).forEach((city) => {
          combined.add(`${city}, ${country}`);
        });
      }
    });

    // Also include any destinations already added by users
    peopleList.forEach((p) => {
      if (p.currentCity) combined.add(p.currentCity);
      if (p.origin) combined.add(p.origin);
    });

    worldDestinations = Array.from(combined);
  } catch {
    // Keep fallbackDestinations if offline or blocked
  }
}

// Update header badge & button depending on unlock status
function updateAccessUI() {
  if (isUnlocked) {
    accessBadge.textContent = "🔓 Contacts Unlocked";
    accessBadge.className = "badge badge-unlocked";
    openModalBtn.textContent = "+ Add Another Profile";
  } else {
    accessBadge.textContent = "🔒 Contacts Locked";
    accessBadge.className = "badge badge-locked";
    openModalBtn.textContent = "+ Share Profile to Unlock";
  }
}

// Render cards based on active search & filters
function renderPeople() {
  const searchedDest = citySearch.value.trim().toLowerCase();
  const selectedRole = roleFilter.value;
  const searchedLang = langSearch.value.trim().toLowerCase();

  clearCityBtn.classList.toggle("hidden", searchedDest.length === 0);

  resultsTitle.textContent = searchedDest
    ? `People in "${citySearch.value.trim()}"`
    : "People Available to Meet";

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

  resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "person" : "people"}`;

  if (filtered.length === 0) {
    peopleGrid.innerHTML = `
      <p style="color: #64748b; grid-column: 1/-1;">
        No one is listed for "${escapeHTML(citySearch.value.trim() || "this filter")}" yet.
        Click <strong>"+ Share Profile to Unlock"</strong> to be the first!
      </p>
    `;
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

// Destination Searchable Autocomplete
function setupDestinationAutocomplete(inputEl, listEl, onSelectCallback) {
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

    // Always allow searching/using the exact custom text typed by the user
    const exactMatch = matches.some((m) => m.toLowerCase() === query);
    if (!exactMatch) {
      html = `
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

clearCityBtn.addEventListener("click", () => {
  citySearch.value = "";
  cityFilterSuggestions.classList.add("hidden");
  renderPeople();
});

// Close suggestion dropdowns when clicking outside
document.addEventListener("click", (e) => {
  if (!e.target.closest(".autocomplete-wrapper")) {
    cityFilterSuggestions.classList.add("hidden");
    originSuggestions.classList.add("hidden");
    destSuggestions.classList.add("hidden");
  }
});

// Modal controls
function openModal() {
  profileModal.classList.remove("hidden");
}

function closeModal() {
  profileModal.classList.add("hidden");
}

openModalBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
profileModal.addEventListener("click", (e) => {
  if (e.target === profileModal) closeModal();
});

// Handle Form Submission (Give-to-Get Logic)
profileForm.addEventListener("submit", (e) => {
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

  if (!worldDestinations.includes(currentCity)) {
    worldDestinations.unshift(currentCity);
  }
  if (!worldDestinations.includes(origin)) {
    worldDestinations.unshift(origin);
  }

  peopleList.unshift(newPerson);
  isUnlocked = true;

  localStorage.setItem("roammates_people", JSON.stringify(peopleList));
  localStorage.setItem("roammates_unlocked", "true");

  profileForm.reset();
  closeModal();
  updateAccessUI();
  renderPeople();
  showToast("Profile added! All contact numbers are now unlocked.");
});

// Copy phone number utility
function copyNumber(number) {
  navigator.clipboard.writeText(number);
  showToast(`Copied ${number}`);
}

// Toast feedback
function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

// Prevent XSS when rendering user input
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Filter listeners
roleFilter.addEventListener("change", renderPeople);
langSearch.addEventListener("input", renderPeople);

// Run on load
init();