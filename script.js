// Initial sample directory data
const initialPeople = [
  {
    id: 1,
    name: "Karthik Reddy",
    role: "Local",
    origin: "Hyderabad, India",
    currentCity: "Hyderabad",
    languages: ["English", "Telugu", "Hindi"],
    contact: "+91 98480 12345",
    bio: "Happy to show travelers around Charminar, Golconda Fort, and the best authentic Hyderabadi biryani spots!"
  },
  {
    id: 2,
    name: "Elena Rostova",
    role: "Traveler",
    origin: "Berlin, Germany",
    currentCity: "Hyderabad",
    languages: ["German", "English"],
    contact: "+49 170 555 0192",
    bio: "Solo backpacker visiting Hyderabad for 5 days. Would love company for museum visits and evening chai."
  },
  {
    id: 3,
    name: "Kenji Takahashi",
    role: "Local",
    origin: "Tokyo, Japan",
    currentCity: "Tokyo",
    languages: ["Japanese", "English"],
    contact: "+81 90-1234-5678",
    bio: "Coffee enthusiast in Shibuya. Ask me about hidden ramen alleys or let's grab a drink!"
  },
  {
    id: 4,
    name: "Sofia Martinez",
    role: "Traveler",
    origin: "Madrid, Spain",
    currentCity: "Paris",
    languages: ["Spanish", "French", "English"],
    contact: "+34 612 345 678",
    bio: "Exploring Montmartre and art galleries this week. Looking for fellow travelers to split café hopping."
  },
  {
    id: 5,
    name: "Tiago Silva",
    role: "Local",
    origin: "Lisbon, Portugal",
    currentCity: "Lisbon",
    languages: ["Portuguese", "English", "Spanish"],
    contact: "+351 912 345 678",
    bio: "Surfer and history buff. Can recommend the best viewpoints (miradouros) and Fado spots."
  },
  {
    id: 6,
    name: "Maya Lin",
    role: "Traveler",
    origin: "Singapore",
    currentCity: "Bali",
    languages: ["English", "Mandarin"],
    contact: "+65 8123 4567",
    bio: "Working remotely from Canggu for a month. Down for sunset beach walks and co-working sessions."
  }
];

// State management (persisted in localStorage)
let peopleList = JSON.parse(localStorage.getItem("roammates_people")) || initialPeople;
let isUnlocked = localStorage.getItem("roammates_unlocked") === "true";

// DOM Elements
const peopleGrid = document.getElementById("peopleGrid");
const cityFilter = document.getElementById("cityFilter");
const roleFilter = document.getElementById("roleFilter");
const langSearch = document.getElementById("langSearch");
const resultsCount = document.getElementById("resultsCount");
const accessBadge = document.getElementById("accessBadge");
const openModalBtn = document.getElementById("openModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const toast = document.getElementById("toast");

// Initialize UI
function init() {
  updateAccessUI();
  renderPeople();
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

// Render cards based on active filters
function renderPeople() {
  const selectedCity = cityFilter.value;
  const selectedRole = roleFilter.value;
  const searchedLang = langSearch.value.trim().toLowerCase();

  const filtered = peopleList.filter((person) => {
    const matchCity =
      selectedCity === "ALL" ||
      person.currentCity.toLowerCase().includes(selectedCity.toLowerCase());
    const matchRole = selectedRole === "ALL" || person.role === selectedRole;
    const matchLang =
      searchedLang === "" ||
      person.languages.some((lang) => lang.toLowerCase().includes(searchedLang));

    return matchCity && matchRole && matchLang;
  });

  resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "person" : "people"}`;

  if (filtered.length === 0) {
    peopleGrid.innerHTML = `<p style="color: #64748b; grid-column: 1/-1;">No people match your filters yet. Be the first to add your profile for this destination!</p>`;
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
  const origin = document.getElementById("userOrigin").value.trim();
  const currentCity = document.getElementById("userCurrentCity").value.trim();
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

  // Add new profile to top of list & unlock contacts
  peopleList.unshift(newPerson);
  isUnlocked = true;

  // Save to browser localStorage
  localStorage.setItem("roammates_people", JSON.stringify(peopleList));
  localStorage.setItem("roammates_unlocked", "true");

  // Add city to dropdown if it doesn't exist yet
  addCityOptionIfMissing(currentCity);

  profileForm.reset();
  closeModal();
  updateAccessUI();
  renderPeople();
  showToast("Profile added! All contact numbers are now unlocked.");
});

function addCityOptionIfMissing(city) {
  const exists = Array.from(cityFilter.options).some(
    (opt) => opt.value.toLowerCase() === city.toLowerCase()
  );
  if (!exists) {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    cityFilter.appendChild(option);
  }
}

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
cityFilter.addEventListener("change", renderPeople);
roleFilter.addEventListener("change", renderPeople);
langSearch.addEventListener("input", renderPeople);

// Run on load
init();