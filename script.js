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
let myProfileIds = JSON.parse(localStorage.getItem("roammates_my_profile_ids")) || [];
let isUnlocked = localStorage.getItem("roammates_unlocked") === "true";
let worldDestinations = [...fallbackDestinations];

const bluorphicLoader = document.getElementById("bluorphicLoader");
const bluorphicStatus = document.getElementById("bluorphicStatus");
const bluorphicBar = document.getElementById("bluorphicBar");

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

function setBluorphicProgress(percent, statusText) {
  if (bluorphicBar) bluorphicBar.style.width = `${percent}%`;
  if (bluorphicStatus && statusText) bluorphicStatus.textContent = statusText;
}

function hideBluorphicLoader() {
  setBluorphicProgress(100, "BLUORPHIC ready");
  bluorphicLoader?.classList.add("is-done");
}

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

function saveMyProfileId(id) {
  const numId = Number(id);
  if (!myProfileIds.includes(numId)) {
    myProfileIds.push(numId);
    localStorage.setItem("roammates_my_profile_ids", JSON.stringify(myProfileIds));
  }
}

function removeMyProfileId(id) {
  const numId = Number(id);
  myProfileIds = myProfileIds.filter((x) => x !== numId);
  localStorage.setItem("roammates_my_profile_ids", JSON.stringify(myProfileIds));
}

function getOwnedProfiles() {
  return peopleList.filter((p) => myProfileIds.includes(Number(p.id)));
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
  if (ownedProfiles.length === 0) {
    showToast("Register your profile first to edit or delete it.");
    return;
  }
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

openModalBtn?.addEventListener("click", openCreateModal);
editMyProfileBtn?.addEventListener("click", openLookupModal);
closeModalBtn?.addEventListener("click", closeModal);
cancelModalBtn?.addEventListener("click", closeModal);
closeLookupBtn?.addEventListener("click", closeLookupModal);
cancelLookupBtn?.addEventListener("click", closeLookupModal);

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
  const matches = getOwnedProfiles().filter((person) => {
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
  const startTime = Date.now();
  const minDisplayMs = 3000;

  setBluorphicProgress(25, "Initializing BLUORPHIC...");
  updateAccessUI();
  updateMetrics();
  renderPeople();

  const step1Timer = setTimeout(() => {
    setBluorphicProgress(58, "Syncing profiles & destinations...");
  }, 900);

  const step2Timer = setTimeout(() => {
    setBluorphicProgress(85, "Opening RoamMates...");
  }, 1900);

  await Promise.allSettled([
    loadRegisteredPeople(),
    loadGlobalDestinations()
  ]);

  updateAccessUI();
  updateMetrics();
  renderPeople();
  subscribeToRealtimeProfiles();

  const elapsed = Date.now() - startTime;
  const remaining = Math.max(0, minDisplayMs - elapsed);

  setTimeout(() => {
    clearTimeout(step1Timer);
    clearTimeout(step2Timer);
    hideBluorphicLoader();
  }, remaining);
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
      peopleList = data.map(mapDbRowToPerson);
      addProfilePlacesToSuggestions(peopleList);

      // Drop ownership of profiles that no longer exist
      myProfileIds = myProfileIds.filter((id) => peopleList.some((p) => Number(p.id) === id));
      localStorage.setItem("roammates_my_profile_ids", JSON.stringify(myProfileIds));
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
          const deletedId = payload.old && payload.old.id;
          if (deletedId === undefined || deletedId === null) return;
          peopleList = peopleList.filter((p) => String(p.id) !== String(deletedId));
          removeMyProfileId(deletedId);
          updateAccessUI();
          updateMetrics();
          renderPeople();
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
  // Edit Profile is only visible once the visitor owns a registered profile
  editMyProfileBtn?.classList.toggle("hidden", getOwnedProfiles().length === 0);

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

    peopleGrid.innerHTML = `<p style="color: #94a3b8; grid-column: 1/-1;">${emptyMsg}</p>`;
    return;
  }

  peopleGrid.innerHTML = filtered
    .map((person) => {
      const roleClass = person.role === "Local" ? "role-local" : "role-traveler";
      const cleanPhone = person.contact.replace(/[^0-9]/g, "");
      const isOwnedByUser = myProfileIds.includes(Number(person.id));

      const editBtnHtml = isOwnedByUser
        ? `<div class="owner-actions">
             <button type="button" class="edit-card-btn" data-edit-id="${person.id}">✎ Edit Profile</button>
             <button type="button" class="delete-card-btn" data-delete-id="${person.id}">🗑 Delete</button>
           </div>`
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
            ${editBtnHtml}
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
      deleteProfile(btn.getAttribute("data-delete-id"));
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
    if (isEditing) {
      const { error } = await sbClient
        .from("profiles")
        .update(dbRow)
        .eq("id", profileId);

      if (error) {
        showToast(`Update Error: ${error.message || error.code || "Failed"}`);
        console.error(error);
        return;
      }
    } else {
      const { error } = await sbClient
        .from("profiles")
        .insert([{ id: profileId, ...dbRow }]);

      if (error) {
        showToast(`DB Error: ${error.message || error.code || "Failed"}`);
        console.error(error);
        return;
      }
    }
  }

  const idx = peopleList.findIndex((p) => String(p.id) === String(profileId));
  if (idx !== -1) {
    peopleList[idx] = personPayload;
  } else {
    peopleList.unshift(personPayload);
  }

  if (!sbClient) {
    localStorage.setItem("roammates_registered_people", JSON.stringify(peopleList));
  }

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

async function deleteProfile(profileId) {
  const numId = Number(profileId);
  if (!myProfileIds.includes(numId)) {
    showToast("You can only delete your own profile.");
    return;
  }

  const person = peopleList.find((p) => Number(p.id) === numId);
  const label = person ? person.name : "this profile";
  if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;

  if (sbClient) {
    const { data, error } = await sbClient
      .from("profiles")
      .delete()
      .eq("id", numId)
      .select();

    if (error) {
      showToast(`Delete Error: ${error.message || error.code || "Failed"}`);
      console.error(error);
      return;
    }

    if (!data || data.length === 0) {
      showToast("Could not delete. Check that your Supabase table allows DELETE.");
      return;
    }
  }

  peopleList = peopleList.filter((p) => Number(p.id) !== numId);
  if (!sbClient) {
    localStorage.setItem("roammates_registered_people", JSON.stringify(peopleList));
  }
  removeMyProfileId(numId);

  // No profile left means contacts lock again (give-to-get)
  if (getOwnedProfiles().length === 0) {
    isUnlocked = false;
    localStorage.setItem("roammates_unlocked", "false");
  }

  updateAccessUI();
  updateMetrics();
  renderPeople();
  showToast("Profile deleted.");
}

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
  }, 5000);
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

roleFilter?.addEventListener("change", renderPeople);
langSearch?.addEventListener("input", renderPeople);

init();
