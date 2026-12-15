// RoamMates client-side logic with Supabase persistence, localStorage fallback,
// registration gating for Edit/Delete actions, and 3-second launch screen transition.

const SUPABASE_URL = "https://fmjgmvmgbrchixtldsgg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_scjFJigU06tXxCC3eSsUSA_N98YxUB_";

let sbClient = null;
try {
  const hasSupabase =
    SUPABASE_URL &&
    SUPABASE_PUBLISHABLE_KEY &&
    typeof window.supabase !== "undefined";

  if (hasSupabase) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
} catch (err) {
  console.warn("Supabase init skipped, falling back to localStorage:", err);
  sbClient = null;
}

const previewSeedProfiles = [
  {
    id: 1700000001001,
    name: "Aarav Reddy",
    role: "Local",
    origin: "Hyderabad, India",
    currentCity: "Hyderabad, India",
    languages: ["English", "Telugu", "Hindi"],
    contact: "+91 98490 11223",
    bio: "Food & heritage explorer around Charminar and Jubilee Hills. Happy to share hidden biryani spots and weekend routes!"
  },
  {
    id: 1700000001002,
    name: "Elena Rostova",
    role: "Traveler",
    origin: "Lisbon, Portugal",
    currentCity: "Tokyo, Japan",
    languages: ["English", "Portuguese", "Japanese"],
    contact: "+351 912 345 678",
    bio: "Solo slow-traveler hopping between Shibuya coffee shops, night ramen alleys, and Mount Fuji day trains."
  },
  {
    id: 1700000001003,
    name: "Kenji Takahashi",
    role: "Local",
    origin: "Kyoto, Japan",
    currentCity: "Tokyo, Japan",
    languages: ["Japanese", "English"],
    contact: "+81 90 4412 8890",
    bio: "Architect and street photographer in Shimokitazawa. Always down for evening izakaya walks and gallery tips."
  },
  {
    id: 1700000001004,
    name: "Sofia Alvarez",
    role: "Traveler",
    origin: "Madrid, Spain",
    currentCity: "Bengaluru, India",
    languages: ["Spanish", "English"],
    contact: "+34 611 234 908",
    bio: "Remote product designer exploring Cubbon Park, filter coffee trails, and weekend trips to Hampi and Coorg."
  },
  {
    id: 1700000001005,
    name: "Diya Menon",
    role: "Local",
    origin: "Kochi, India",
    currentCity: "Bengaluru, India",
    languages: ["English", "Malayalam", "Kannada", "Tamil"],
    contact: "+91 99001 77432",
    bio: "Live music fan in Indiranagar. Can recommend the best breakfast dosa joints and co-working spaces."
  },
  {
    id: 1700000001006,
    name: "Liam O'Connor",
    role: "Traveler",
    origin: "Dublin, Ireland",
    currentCity: "Lisbon, Portugal",
    languages: ["English", "French"],
    contact: "+353 87 654 3210",
    bio: "Chasing Atlantic surf breaks in Ericeira and sunset miradouros in Alfama. Looking for hiking buddies!"
  }
];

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

let storedPeople = [];
try {
  storedPeople = JSON.parse(localStorage.getItem("roammates_registered_people")) || [];
} catch {
  storedPeople = [];
}

let myProfileIds = [];
try {
  myProfileIds = JSON.parse(localStorage.getItem("roammates_my_profile_ids")) || [];
} catch {
  myProfileIds = [];
}

let peopleList = storedPeople.length > 0 ? storedPeople : [...previewSeedProfiles];
let isUnlocked = localStorage.getItem("roammates_unlocked") === "true";
let worldDestinations = [...fallbackDestinations];
let pendingDeleteProfileId = null;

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
const editMyProfileBtn = document.getElementById("editMyProfileBtn");
const deleteMyProfileBtn = document.getElementById("deleteMyProfileBtn");
const deleteConfirmModal = document.getElementById("deleteConfirmModal");
const deleteConfirmText = document.getElementById("deleteConfirmText");
const deleteProfileChoices = document.getElementById("deleteProfileChoices");
const closeDeleteConfirmBtn = document.getElementById("closeDeleteConfirmBtn");
const cancelDeleteConfirmBtn = document.getElementById("cancelDeleteConfirmBtn");
const confirmDeleteProfileBtn = document.getElementById("confirmDeleteProfileBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const profileModal = document.getElementById("profileModal");
const modalTitle = document.getElementById("modalTitle");
const submitProfileBtn = document.getElementById("submitProfileBtn");
const editingProfileIdInput = document.getElementById("editingProfileId");
const profileForm = document.getElementById("profileForm");
const userOriginInput = document.getElementById("userOrigin");
const originSuggestions = document.getElementById("originSuggestions");
const userCurrentCityInput = document.getElementById("userCurrentCity");
const destSuggestions = document.getElementById("destSuggestions");
const lookupModal = document.getElementById("lookupModal");
const closeLookupBtn = document.getElementById("closeLookupBtn");
const cancelLookupBtn = document.getElementById("cancelLookupBtn");
const lookupForm = document.getElementById("lookupForm");
const lookupQueryInput = document.getElementById("lookupQuery");
const lookupMatchesEl = document.getElementById("lookupMatches");
const totalProfilesMetric = document.getElementById("totalProfilesMetric");
const localsMetric = document.getElementById("localsMetric");
const travelersMetric = document.getElementById("travelersMetric");
const toast = document.getElementById("toast");

// Convert a database row into the front-end profile shape
function mapDbRowToPerson(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    origin: row.origin,
    currentCity: row.current_city,
    languages: Array.isArray(row.languages) ? row.languages : [],
    contact: row.contact,
    bio: row.bio
  };
}

// Track a profile ID registered in this browser session
function saveMyProfileId(id) {
  const numId = Number(id);
  if (!myProfileIds.includes(numId)) {
    myProfileIds.push(numId);
    localStorage.setItem("roammates_my_profile_ids", JSON.stringify(myProfileIds));
  }
}

// Remove a profile ID from owned session IDs
function removeMyProfileId(id) {
  const numId = Number(id);
  myProfileIds = myProfileIds.filter((storedId) => Number(storedId) !== numId);
  localStorage.setItem("roammates_my_profile_ids", JSON.stringify(myProfileIds));
}

// Return profiles currently in the directory that belong to this user
function getOwnedProfiles() {
  return peopleList.filter((p) => myProfileIds.includes(Number(p.id)));
}

// Check whether the current user has at least one registered profile
function hasRegisteredProfile() {
  return getOwnedProfiles().length > 0;
}

function openCreateModal() {
  if (!profileModal || !profileForm) return;
  profileForm.reset();
  editingProfileIdInput.value = "";
  modalTitle.textContent = "Share Your Profile to Unlock Contacts";
  submitProfileBtn.textContent = "Save & Unlock Contacts";
  profileModal.classList.remove("hidden");
}

function openEditModalForPerson(person) {
  if (!profileModal || !person) return;
  if (!myProfileIds.includes(Number(person.id))) {
    showToast("You can only edit a profile you registered.");
    return;
  }

  editingProfileIdInput.value = String(person.id);
  document.getElementById("userName").value = person.name || "";
  document.getElementById("userRole").value = person.role || "Traveler";
  userOriginInput.value = person.origin || "";
  userCurrentCityInput.value = person.currentCity || "";
  document.getElementById("userLanguages").value = Array.isArray(person.languages)
    ? person.languages.join(", ")
    : "";
  document.getElementById("userContact").value = person.contact || "";
  document.getElementById("userBio").value = person.bio || "";

  modalTitle.textContent = "Update Your Profile";
  submitProfileBtn.textContent = "Save Profile Changes";
  profileModal.classList.remove("hidden");
}

function closeModal() {
  if (profileModal) profileModal.classList.add("hidden");
}

function openLookupModal() {
  if (!lookupModal) return;
  lookupMatchesEl?.classList.add("hidden");
  if (lookupMatchesEl) lookupMatchesEl.innerHTML = "";

  const ownedProfiles = getOwnedProfiles();
  if (ownedProfiles.length === 1) {
    openEditModalForPerson(ownedProfiles[0]);
    return;
  }

  if (ownedProfiles.length > 1 && lookupMatchesEl) {
    lookupMatchesEl.innerHTML = ownedProfiles
      .map(
        (p) => `
          <button type="button" class="match-pick-btn" data-id="${p.id}">
            <strong>${escapeHTML(p.name)}</strong> · ${escapeHTML(p.currentCity)} (${escapeHTML(p.contact)})
          </button>
        `
      )
      .join("");
    lookupMatchesEl.classList.remove("hidden");
    lookupMatchesEl.querySelectorAll(".match-pick-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = peopleList.find((item) => String(item.id) === btn.getAttribute("data-id"));
        if (picked) {
          closeLookupModal();
          openEditModalForPerson(picked);
        }
      });
    });
  }

  lookupModal.classList.remove("hidden");
}

function closeLookupModal() {
  if (lookupModal) lookupModal.classList.add("hidden");
}

function openDeleteConfirmModal(targetPerson = null) {
  if (!deleteConfirmModal) return;
  const owned = getOwnedProfiles();
  if (owned.length === 0) return;

  deleteProfileChoices?.classList.add("hidden");
  if (deleteProfileChoices) deleteProfileChoices.innerHTML = "";

  if (targetPerson) {
    pendingDeleteProfileId = Number(targetPerson.id);
    if (deleteConfirmText) {
      deleteConfirmText.innerHTML = `Are you sure you want to permanently remove <strong>${escapeHTML(targetPerson.name)}</strong> (${escapeHTML(targetPerson.currentCity)}) from RoamMates?`;
    }
    confirmDeleteProfileBtn?.classList.remove("hidden");
  } else if (owned.length === 1) {
    pendingDeleteProfileId = Number(owned[0].id);
    if (deleteConfirmText) {
      deleteConfirmText.innerHTML = `Are you sure you want to permanently remove <strong>${escapeHTML(owned[0].name)}</strong> (${escapeHTML(owned[0].currentCity)}) from RoamMates?`;
    }
    confirmDeleteProfileBtn?.classList.remove("hidden");
  } else {
    pendingDeleteProfileId = null;
    if (deleteConfirmText) {
      deleteConfirmText.textContent = "Select which registered profile you want to permanently delete:";
    }
    confirmDeleteProfileBtn?.classList.add("hidden");
    if (deleteProfileChoices) {
      deleteProfileChoices.innerHTML = owned
        .map(
          (p) => `
            <button type="button" class="match-pick-btn" data-delete-pick-id="${p.id}">
              🗑 <strong>${escapeHTML(p.name)}</strong> · ${escapeHTML(p.currentCity)} (${escapeHTML(p.contact)})
            </button>
          `
        )
        .join("");
      deleteProfileChoices.classList.remove("hidden");
      deleteProfileChoices.querySelectorAll("[data-delete-pick-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = owned.find((item) => String(item.id) === btn.getAttribute("data-delete-pick-id"));
          if (picked) openDeleteConfirmModal(picked);
        });
      });
    }
  }

  deleteConfirmModal.classList.remove("hidden");
}

function closeDeleteConfirmModal() {
  pendingDeleteProfileId = null;
  if (deleteConfirmModal) deleteConfirmModal.classList.add("hidden");
}

async function executeProfileDeletion(profileId) {
  if (profileId === null || profileId === undefined) return;
  const targetId = Number(profileId);
  if (!myProfileIds.includes(targetId)) {
    showToast("You can only delete a profile you registered.");
    return;
  }

  if (sbClient) {
    try {
      const { error } = await sbClient
        .from("profiles")
        .delete()
        .eq("id", targetId);

      if (error) {
        console.warn("Supabase delete notice:", error);
      }
    } catch (dbErr) {
      console.warn("Supabase delete fallback:", dbErr);
    }
  }

  peopleList = peopleList.filter((p) => Number(p.id) !== targetId);
  localStorage.setItem("roammates_registered_people", JSON.stringify(peopleList));
  removeMyProfileId(targetId);

  if (getOwnedProfiles().length === 0) {
    isUnlocked = false;
    localStorage.setItem("roammates_unlocked", "false");
  }

  closeDeleteConfirmModal();
  updateAccessUI();
  updateMetrics();
  renderPeople();
  showToast("Your profile has been deleted.");
}

openModalBtn?.addEventListener("click", openCreateModal);
editMyProfileBtn?.addEventListener("click", openLookupModal);
deleteMyProfileBtn?.addEventListener("click", () => openDeleteConfirmModal());
closeModalBtn?.addEventListener("click", closeModal);
cancelModalBtn?.addEventListener("click", closeModal);
closeLookupBtn?.addEventListener("click", closeLookupModal);
cancelLookupBtn?.addEventListener("click", closeLookupModal);
closeDeleteConfirmBtn?.addEventListener("click", closeDeleteConfirmModal);
cancelDeleteConfirmBtn?.addEventListener("click", closeDeleteConfirmModal);

confirmDeleteProfileBtn?.addEventListener("click", () => {
  if (pendingDeleteProfileId !== null) {
    executeProfileDeletion(pendingDeleteProfileId);
  }
});

deleteConfirmModal?.addEventListener("click", (e) => {
  if (e.target === deleteConfirmModal) closeDeleteConfirmModal();
});

profileModal?.addEventListener("click", (e) => {
  if (e.target === profileModal) closeModal();
});

lookupModal?.addEventListener("click", (e) => {
  if (e.target === lookupModal) closeLookupModal();
});

lookupForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = (lookupQueryInput?.value || "").trim().toLowerCase();
  if (!q || !lookupMatchesEl) return;

  const cleanQDigits = q.replace(/[^0-9]/g, "");
  const matches = peopleList.filter((person) => {
    const nameMatch = person.name.toLowerCase().includes(q);
    const contactMatch = person.contact.toLowerCase().includes(q);
    const phoneDigits = person.contact.replace(/[^0-9]/g, "");
    const digitMatch = cleanQDigits.length >= 4 && phoneDigits.includes(cleanQDigits);
    return nameMatch || contactMatch || digitMatch;
  });

  if (matches.length === 0) {
    lookupMatchesEl.innerHTML = `<p class="lookup-hint">No matching profile found. Check your spelling or phone number.</p>`;
    lookupMatchesEl.classList.remove("hidden");
    return;
  }

  lookupMatchesEl.innerHTML = matches
    .map(
      (p) => `
        <button type="button" class="match-pick-btn" data-id="${p.id}">
          <strong>${escapeHTML(p.name)}</strong> · ${escapeHTML(p.currentCity)} (${escapeHTML(p.contact)})
        </button>
      `
    )
    .join("");
  lookupMatchesEl.classList.remove("hidden");

  lookupMatchesEl.querySelectorAll(".match-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = peopleList.find((item) => String(item.id) === btn.getAttribute("data-id"));
      if (picked) {
        saveMyProfileId(picked.id);
        closeLookupModal();
        openEditModalForPerson(picked);
      }
    });
  });
});

async function init() {
  updateAccessUI();
  updateMetrics();
  renderPeople();

  await Promise.allSettled([
    loadRegisteredPeople(),
    loadGlobalDestinations()
  ]);

  updateMetrics();
  renderPeople();
  subscribeToRealtimeProfiles();
}

async function loadRegisteredPeople() {
  if (!sbClient) {
    const local = JSON.parse(localStorage.getItem("roammates_registered_people")) || [];
    if (local.length > 0) peopleList = local;
    return;
  }

  try {
    const { data, error } = await sbClient
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      peopleList = data.map(mapDbRowToPerson);
      addProfilePlacesToSuggestions(peopleList);
    }
  } catch (err) {
    console.warn("Could not fetch from Supabase, keeping preview profiles:", err);
  }
}

function subscribeToRealtimeProfiles() {
  if (!sbClient) return;

  const isSandboxedOrigin =
    window.location.protocol === "about:" ||
    window.location.origin === "null" ||
    typeof window.WebSocket === "undefined";

  if (isSandboxedOrigin) return;

  try {
    const channel = sbClient
      .channel("public:profiles")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "profiles" },
        (payload) => {
          const incoming = mapDbRowToPerson(payload.new);
          if (!peopleList.some((p) => String(p.id) === String(incoming.id))) {
            peopleList.unshift(incoming);
            addProfilePlacesToSuggestions([incoming]);
            updateMetrics();
            renderPeople();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles" },
        (payload) => {
          const updated = mapDbRowToPerson(payload.new);
          const idx = peopleList.findIndex((p) => String(p.id) === String(updated.id));
          if (idx !== -1) {
            peopleList[idx] = updated;
          } else {
            peopleList.unshift(updated);
          }
          addProfilePlacesToSuggestions([updated]);
          updateMetrics();
          renderPeople();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "profiles" },
        (payload) => {
          const deletedId = payload.old?.id;
          if (deletedId !== undefined && deletedId !== null) {
            peopleList = peopleList.filter((p) => String(p.id) !== String(deletedId));
            removeMyProfileId(deletedId);
            updateAccessUI();
            updateMetrics();
            renderPeople();
          }
        }
      );

    channel.subscribe((status, err) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || err) {
        try {
          sbClient.removeChannel(channel);
        } catch {
          // Ignore cleanup errors
        }
      }
    });
  } catch {
    // Skip realtime WebSockets if blocked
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
    // Keep fallback list
  }
}

function updateMetrics() {
  if (totalProfilesMetric) totalProfilesMetric.textContent = String(peopleList.length);
  if (localsMetric) {
    localsMetric.textContent = String(peopleList.filter((p) => p.role === "Local").length);
  }
  if (travelersMetric) {
    travelersMetric.textContent = String(peopleList.filter((p) => p.role === "Traveler").length);
  }
}

function updateAccessUI() {
  if (!accessBadge || !openModalBtn) return;
  const registered = hasRegisteredProfile();

  editMyProfileBtn?.classList.toggle("hidden", !registered);
  deleteMyProfileBtn?.classList.toggle("hidden", !registered);

  if (isUnlocked && registered) {
    accessBadge.textContent = "🔓 Contacts Unlocked";
    accessBadge.className = "badge badge-unlocked";
    openModalBtn.textContent = "+ Register Another Person";
  } else {
    isUnlocked = false;
    localStorage.setItem("roammates_unlocked", "false");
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

    peopleGrid.innerHTML = `<p style="color: #94a3b8; grid-column: 1/-1;">${emptyMsg}</p>`;
    return;
  }

  peopleGrid.innerHTML = filtered
    .map((person) => {
      const roleClass = person.role === "Local" ? "role-local" : "role-traveler";
      const cleanPhone = person.contact.replace(/[^0-9]/g, "");
      const isOwnedByUser = hasRegisteredProfile() && myProfileIds.includes(Number(person.id));

      const ownerActionsHtml = isOwnedByUser
        ? `
          <div class="card-owner-actions">
            <button type="button" class="edit-card-btn" data-edit-id="${person.id}">✎ Edit Profile</button>
            <button type="button" class="delete-card-btn" data-delete-id="${person.id}">🗑 Delete Profile</button>
          </div>
        `
        : "";

      const contactSection = isUnlocked
        ? `
          <div class="unlocked-contact">
            <span class="phone-number">📞 ${escapeHTML(person.contact)}</span>
            <div class="action-btns">
              <button type="button" class="mini-btn copy-phone-btn" data-phone="${escapeHTML(person.contact)}">Copy</button>
              <a class="mini-btn whatsapp" href="https://wa.me/${cleanPhone}" target="_blank" rel="noopener">WhatsApp</a>
            </div>
          </div>
        `
        : `
          <div class="locked-overlay">
            <span class="blurred-number">+91 98XXX XXXXX</span>
            <button type="button" class="unlock-link unlock-contact-btn">Unlock Contact</button>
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

          <div class="card-footer-stack">
            ${ownerActionsHtml}
            <div class="contact-box">
              ${contactSection}
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  peopleGrid.querySelectorAll(".edit-card-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-edit-id");
      const targetPerson = peopleList.find((p) => String(p.id) === targetId);
      if (targetPerson) openEditModalForPerson(targetPerson);
    });
  });

  peopleGrid.querySelectorAll(".delete-card-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-delete-id");
      const targetPerson = peopleList.find((p) => String(p.id) === targetId);
      if (targetPerson) openDeleteConfirmModal(targetPerson);
    });
  });

  peopleGrid.querySelectorAll(".copy-phone-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const phone = btn.getAttribute("data-phone") || "";
      copyNumber(phone);
    });
  });

  peopleGrid.querySelectorAll(".unlock-contact-btn").forEach((btn) => {
    btn.addEventListener("click", openCreateModal);
  });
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

  const existingIdRaw = (editingProfileIdInput?.value || "").trim();
  const isEditing = existingIdRaw.length > 0;
  const profileId = isEditing ? Number(existingIdRaw) : Date.now();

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

  const personPayload = {
    id: profileId,
    name,
    role,
    origin,
    currentCity,
    languages,
    contact,
    bio
  };

  const dbRow = {
    name: personPayload.name,
    role: personPayload.role,
    origin: personPayload.origin,
    current_city: personPayload.currentCity,
    languages: personPayload.languages,
    contact: personPayload.contact,
    bio: personPayload.bio
  };

  if (sbClient) {
    try {
      if (isEditing) {
        const { error } = await sbClient
          .from("profiles")
          .update(dbRow)
          .eq("id", profileId);

        if (error) console.warn("Supabase update notice:", error);
      } else {
        const { error } = await sbClient
          .from("profiles")
          .insert([{ id: profileId, ...dbRow }]);

        if (error) console.warn("Supabase insert notice:", error);
      }
    } catch (dbErr) {
      console.warn("Supabase write fallback:", dbErr);
    }
  }

  const idx = peopleList.findIndex((p) => String(p.id) === String(profileId));
  if (idx !== -1) {
    peopleList[idx] = personPayload;
  } else {
    peopleList.unshift(personPayload);
  }

  localStorage.setItem("roammates_registered_people", JSON.stringify(peopleList));
  saveMyProfileId(profileId);
  addProfilePlacesToSuggestions([personPayload]);

  isUnlocked = true;
  localStorage.setItem("roammates_unlocked", "true");

  profileForm.reset();
  editingProfileIdInput.value = "";
  closeModal();
  updateAccessUI();
  updateMetrics();
  renderPeople();
  showToast(
    isEditing
      ? "Profile updated across RoamMates!"
      : "Registered! All contact numbers are now unlocked."
  );
});

function copyNumber(number) {
  const textarea = document.createElement("textarea");
  textarea.value = number;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
    showToast(`Copied ${number}`);
  } catch {
    showToast(`Number: ${number}`);
  }
  document.body.removeChild(textarea);
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => {
    toast.classList.add("hidden");
  }, 4500);
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

roleFilter?.addEventListener("change", renderPeople);
langSearch?.addEventListener("input", renderPeople);

function dismissLaunchScreen() {
  const launchEl = document.getElementById("launchScreen");
  if (!launchEl) return;
  setTimeout(() => {
    launchEl.classList.add("fade-out");
    setTimeout(() => {
      launchEl.remove();
    }, 600);
  }, 3000);
}

window.addEventListener("load", () => {
  dismissLaunchScreen();
  init();
});