/* =========================================
   SMARTPAW JAVASCRIPT
========================================= */

const STORAGE_KEY = "smartpaw-state-v1";
const USERS_KEY = "smartpaw-users-v1";
const SESSION_KEY = "smartpaw-session-v1";
const API_BASE_URL = window.SMARTPAW_API_BASE_URL || "";

function apiUrl(path) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    if (!API_BASE_URL) {
        return normalizedPath;
    }
    return `${API_BASE_URL.replace(/\/$/, "")}${normalizedPath}`;
}

const fallbackState = {
   owner: {
       name: "Pet Parent",
       email: "petparent@email.com"
   },
   pets: [
       { id: 1, name: "Bruno", type: "Dog", breed: "Golden Retriever", age: 2, gender: "Male", health: "Healthy", emoji: "🐶" },
       { id: 2, name: "Luna", type: "Cat", breed: "Persian Cat", age: 1, gender: "Female", health: "Healthy", emoji: "🐱" }
   ],
   reminders: [
       { id: 1, icon: "💉", title: "Rabies Vaccination", pet: "Bruno", date: "AUG 20", days: "3 days" },
       { id: 2, icon: "💊", title: "Deworming", pet: "Luna", date: "AUG 25", days: "8 days" },
       { id: 3, icon: "🩺", title: "General Checkup", pet: "Bruno", date: "SEP 05", days: "Scheduled" }
   ],
   records: [
       { id: 1, icon: "💉", title: "Rabies Vaccination", pet: "Bruno", doctor: "Dr. Priya", date: "Aug 10, 2026" },
       { id: 2, icon: "💊", title: "Deworming Treatment", pet: "Luna", doctor: "Dr. Arun", date: "Jul 22, 2026" }
   ],
   appointments: [
       { id: 1, pet: "Bruno", doctor: "Dr. Priya", date: "Aug 27, 2026", reason: "Vaccination follow-up", status: "Confirmed" },
       { id: 2, pet: "Luna", doctor: "Dr. Arun", date: "Sep 02, 2026", reason: "General checkup", status: "Pending" }
   ],
   adoption: [
       { id: 1, name: "Max", breed: "Golden Retriever", age: "1 Year", location: "Coimbatore", status: "Available", emoji: "🐶" },
       { id: 2, name: "Milo", breed: "Persian Cat", age: "8 Months", location: "Coimbatore", status: "Available", emoji: "🐱" },
       { id: 3, name: "Rocky", breed: "Labrador", age: "2 Years", location: "Coimbatore", status: "Available", emoji: "🐕" }
   ],
   products: [
       { id: 1, name: "Healthy Dog Treats", kind: "Nutritious snacks", price: 299, emoji: "🦴" },
       { id: 2, name: "Interactive Toy", kind: "Fun & engaging", price: 399, emoji: "🧸" },
       { id: 3, name: "Food Bowl", kind: "Stainless steel", price: 249, emoji: "🥣" }
   ],
   vets: [
       { id: 1, name: "Dr. Priya", specialty: "Veterinary Specialist" },
       { id: 2, name: "Dr. Arun", specialty: "Veterinary Specialist" }
   ],
   notifications: [
       { id: 1, icon: "💉", title: "Vaccination Reminder", message: "Bruno's vaccination is due in 3 days." },
       { id: 2, icon: "🍗", title: "Feeding Reminder", message: "Bruno's dinner is scheduled for 7:00 PM." },
       { id: 3, icon: "🩺", title: "Vet Appointment", message: "Your appointment is scheduled for September 5." }
   ],
   community: [
       { id: 1, author: "Priya", avatar: "👩", text: "Bruno completed his vaccination today! 🐶❤️", likes: 18, comments: 5 },
       { id: 2, author: "Arun", avatar: "👨", text: "What is the best activity for a young puppy? 🐕", likes: 10, comments: 8 }
   ],
   cartCount: 0,
   language: "EN"
};

const state = loadState();

function loadState() {
   try {
       const raw = localStorage.getItem(STORAGE_KEY);
       if (!raw) return structuredClone(fallbackState);
       return { ...structuredClone(fallbackState), ...JSON.parse(raw) };
   } catch (error) {
       return structuredClone(fallbackState);
   }
}

function saveState() {
   localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function fetchJson(url, options = {}) {
   const response = await fetch(apiUrl(url), {
       headers: { "Content-Type": "application/json" },
       ...options
   });

   if (!response.ok) {
       const errorText = await response.text();
       throw new Error(errorText || "Request failed");
   }

   return response.json();
}

async function loadRemoteAppData() {
   try {
       const [pets, reminders, records, vets, products, community, notifications, adoption, appointments, dashboard] = await Promise.all([
           fetchJson("/api/pets"),
           fetchJson("/api/health"),
           fetchJson("/api/records"),
           fetchJson("/api/vets"),
           fetchJson("/api/shop"),
           fetchJson("/api/community"),
           fetchJson("/api/notifications"),
           fetchJson("/api/adoption"),
           fetchJson("/api/appointments"),
           fetchJson("/api/dashboard")
       ]);

       state.pets = Array.isArray(pets) ? pets : state.pets;
       state.reminders = Array.isArray(reminders) ? reminders : state.reminders;
       state.records = Array.isArray(records) ? records : state.records;
       state.vets = Array.isArray(vets) ? vets : state.vets;
       state.products = Array.isArray(products) ? products : state.products;
       state.community = Array.isArray(community) ? community : state.community;
       state.notifications = Array.isArray(notifications) ? notifications : state.notifications;
       state.adoption = Array.isArray(adoption) ? adoption : state.adoption;
       state.appointments = Array.isArray(appointments) ? appointments : state.appointments;

       if (dashboard && dashboard.user) {
           state.owner = {
               name: dashboard.user.name || state.owner.name,
               email: dashboard.user.email || state.owner.email
           };
       }

       state.cartCount = Number(dashboard?.notifications || state.cartCount || 0);
       saveState();
       renderAll();
   } catch (error) {
       console.error("Failed to load app data:", error);
       renderAll();
   }
}

function getUsers() {
   try {
       const raw = localStorage.getItem(USERS_KEY);
       return raw ? JSON.parse(raw) : [];
   } catch (error) {
       return [];
   }
}

function saveUsers(users) {
   localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentSessionUser() {
   try {
       const raw = localStorage.getItem(SESSION_KEY);
       return raw ? JSON.parse(raw) : null;
   } catch (error) {
       return null;
   }
}

function setCurrentSessionUser(user) {
   localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearCurrentSessionUser() {
   localStorage.removeItem(SESSION_KEY);
}

function ensureDemoUser() {
   const users = getUsers();
   const demoUser = {
       name: "Pet Parent",
       email: "petparent@email.com",
       password: "SmartPaw@2026"
   };

   if (!users.some(user => user.email === demoUser.email)) {
       users.push(demoUser);
       saveUsers(users);
   }

   return demoUser;
}

function handleSuccessfulLogin(user) {
   state.owner = {
       name: user.name,
       email: user.email
   };
   saveState();
   renderProfile();
   renderAll();
   closeAuthModal();
   showToast(`Welcome back, ${user.name}! 🐾`);
}

function updateBadge() {
   const notificationBadge = document.querySelector(".badge");
   const notificationCount = state.notifications.length;
   if (notificationBadge) {
       notificationBadge.textContent = notificationCount;
   }
}

function renderProfile() {
   const profileName = document.querySelector(".profile-box h2");
   const profileEmail = document.querySelector(".profile-box p");
   const ownerName = document.querySelector(".owner strong");
   const ownerRole = document.querySelector(".owner small");

   if (profileName) profileName.textContent = state.owner.name;
   if (profileEmail) profileEmail.textContent = state.owner.email;
   if (ownerName) ownerName.textContent = state.owner.name;
   if (ownerRole) ownerRole.textContent = "Owner";

   const nameInput = document.getElementById("ownerNameInput");
   const emailInput = document.getElementById("ownerEmailInput");
   if (nameInput) nameInput.value = state.owner.name;
   if (emailInput) emailInput.value = state.owner.email;
}

function renderDashboardStats() {
   const statValues = document.querySelectorAll(".stat strong");
   if (statValues.length >= 4) {
       statValues[0].textContent = String(state.pets.length);
       statValues[1].textContent = String(state.reminders.length);
       const nextMeal = state.reminders[0] ? state.reminders[0].date : "7:00 PM";
       statValues[2].textContent = nextMeal;
       statValues[3].textContent = "75%";
   }
}

function renderPets() {
   const petGrid = document.querySelector("#pets .pet-grid");
   if (!petGrid) return;

   if (!state.pets.length) {
       petGrid.innerHTML = '<div class="empty-state">No pets added yet. Add your first furry companion to get started.</div>';
       return;
   }

   petGrid.innerHTML = state.pets.map((pet) => `
       <div class="pet-card">
           <div class="pet-photo ${pet.type === "Cat" ? "cat-bg" : ""}">${pet.emoji}</div>
           <h2>${pet.name}</h2>
           <p>${pet.breed}</p>
           <div class="pet-tags">
               <span>${pet.gender}</span>
               <span>${pet.age} Years</span>
               <span>${pet.health}</span>
           </div>
           <button class="outline-btn" onclick="showToast('${pet.name} profile is ready 🐾')">View Pet Profile</button>
           <div class="pet-actions">
               <button class="ghost-btn" onclick="editPet('${pet.id}')">Edit</button>
               <button class="danger-btn" onclick="deletePet('${pet.id}')">Delete</button>
           </div>
       </div>
   `).join("");
}

function renderAdoption() {
   const adoptionGrid = document.querySelector("#adoption .adoption-grid");
   if (!adoptionGrid) return;

   adoptionGrid.innerHTML = state.adoption.map((pet) => `
       <div class="adoption-card">
           <div class="big-adopt-img ${pet.type === "Cat" ? "cat-bg" : ""}">${pet.emoji}</div>
           <div class="adopt-info">
               <span class="available">● ${pet.status}</span>
               <h2>${pet.name}</h2>
               <p>${pet.breed} • ${pet.age}</p>
               <div class="details">
                   📍 ${pet.location}<br>
                   💉 Vaccinated<br>
                   ❤️ Friendly
               </div>
               <button class="primary-btn" onclick="adopt('${pet.name}')">❤️ Adopt ${pet.name}</button>
           </div>
       </div>
   `).join("");
}

function renderHealth() {
   const healthList = document.querySelector("#health .health-list");
   if (!healthList) return;

   healthList.innerHTML = state.reminders.map((item) => `
       <div class="health-reminder">
           <div>${item.icon}</div>
           <section>
               <span>${item.date}</span>
               <h3>${item.title}</h3>
               <p>${item.pet}</p>
           </section>
           <b>${item.days}</b>
       </div>
   `).join("");
}

function renderRecords() {
   const recordsSection = document.getElementById("records");
   if (!recordsSection) return;

   const recordsMarkup = Array.isArray(state.records) && state.records.length
       ? state.records.map((record) => `
           <div class="record">
               <div class="record-icon">${record.icon}</div>
               <div>
                   <h3>${record.title}</h3>
                   <p>${record.pet} • ${record.doctor} • ${record.date}</p>
               </div>
               <div class="record-actions">
                   <button class="ghost-btn" onclick="deleteRecord('${record.id}')">Delete</button>
               </div>
           </div>
       `).join("")
       : '<div class="empty-state">No health records yet. Add your first record to track your pet’s medical history.</div>';

   recordsSection.innerHTML = `
       <div class="page-title row-title">
           <div>
               <h2>📋 Pet Health Records</h2>
               <p>All medical information in one place.</p>
           </div>
           <button class="primary-btn" onclick="openModal('recordModal')">+ Add Record</button>
       </div>
       ${recordsMarkup}
   `;
}

function renderVets() {
   const vetsSection = document.getElementById("vets");
   if (!vetsSection) return;

   const vetList = Array.isArray(state.vets) ? state.vets : fallbackState.vets;
   const appointmentList = Array.isArray(state.appointments) ? state.appointments : [];
   const confirmedAppointments = appointmentList.filter((item) => String(item.status || "Confirmed").toLowerCase() === "confirmed").length;
   const pendingAppointments = appointmentList.length - confirmedAppointments;

   vetsSection.innerHTML = `
       <div class="page-title">
           <h2>🩺 Vet Availability & Booking</h2>
           <p>Check availability and book appointments.</p>
       </div>

       <div class="booking-layout">
           <div class="vet-grid">
               ${vetList.map((vet) => `
                   <div class="vet-card">
                       <div class="doctor">${vet.name.includes("Priya") ? "👩‍⚕️" : "👨‍⚕️"}</div>
                       <h2>${vet.name}</h2>
                       <p>${vet.specialty}</p>
                       <span class="available-now">● Available Now</span>
                       <button class="primary-btn" onclick="bookVet('${vet.name}')">📅 Book Appointment</button>
                   </div>
               `).join("")}
           </div>

           <div class="booking-panel">
               <h3>📅 Book a visit</h3>
               <div class="booking-form">
                   <input id="bookingPetName" placeholder="Pet name" value="${state.pets[0]?.name || "Bruno"}">
                   <select id="bookingDoctor">
                       ${vetList.map((vet) => `<option value="${vet.name}">${vet.name}</option>`).join("")}
                   </select>
                   <input id="bookingDate" type="date">
                   <input id="bookingReason" placeholder="Reason for visit">
                   <button class="primary-btn" onclick="submitVetBooking()">Confirm booking</button>
               </div>

               <div class="booking-list">
                   <h4>Upcoming appointments</h4>
                   ${appointmentList.length
                       ? appointmentList.map((item) => `
                           <div class="booking-item">
                               <div>
                                   <strong>${item.pet}</strong>
                                   <small>${item.doctor}</small>
                               </div>
                               <span>${item.date}</span>
                               <b>${item.status || "Confirmed"}</b>
                           </div>
                       `).join("")
                       : '<div class="empty-state">No appointments yet. Book your first visit.</div>'}
               </div>
           </div>
       </div>

       <div class="admin-dashboard">
           <div class="admin-header-row">
               <h3>📊 Vet Admin Dashboard</h3>
               <button class="outline-btn small-btn" onclick="loadRemoteAppData()">Refresh</button>
           </div>

           <div class="admin-metrics">
               <div class="metric-card purple">
                   <span>Total</span>
                   <strong>${appointmentList.length}</strong>
               </div>
               <div class="metric-card green">
                   <span>Confirmed</span>
                   <strong>${confirmedAppointments}</strong>
               </div>
               <div class="metric-card orange">
                   <span>Pending</span>
                   <strong>${pendingAppointments}</strong>
               </div>
           </div>

           <div class="admin-appointment-list">
               ${appointmentList.length
                   ? appointmentList.map((item) => `
                       <div class="admin-appointment-item">
                           <div class="admin-appointment-main">
                               <div>
                                   <strong>${item.pet}</strong>
                                   <small>${item.doctor} • ${item.date}</small>
                               </div>
                               <p>${item.reason || "Routine checkup"}</p>
                           </div>

                           <div class="admin-appointment-controls">
                               <select class="status-select" onchange="updateAppointment('${item.id}', { status: this.value })">
                                   <option value="Confirmed" ${String(item.status || "Confirmed") === "Confirmed" ? "selected" : ""}>Confirmed</option>
                                   <option value="Pending" ${String(item.status || "Confirmed") === "Pending" ? "selected" : ""}>Pending</option>
                                   <option value="Completed" ${String(item.status || "Confirmed") === "Completed" ? "selected" : ""}>Completed</option>
                               </select>
                               <button class="ghost-btn danger" onclick="deleteAppointment('${item.id}')">Delete</button>
                           </div>
                       </div>
                   `).join("")
                   : '<div class="empty-state">No appointments in the admin queue yet.</div>'}
           </div>
       </div>
   `;
}

function renderProducts() {
   const shopGrid = document.querySelector("#shop .shop-grid");
   if (!shopGrid) return;

   shopGrid.innerHTML = state.products.map((product) => `
       <div class="product">
           <div>${product.emoji}</div>
           <h3>${product.name}</h3>
           <p>${product.kind}</p>
           <strong>₹${product.price}</strong>
           <button onclick="cart('${product.name}')">Add to Cart</button>
       </div>
   `).join("");
}

function renderCommunity() {
   const communityContainer = document.querySelector("#community .community");
   if (!communityContainer) return;

   communityContainer.innerHTML = state.community.map((post) => `
       <div class="post">
           <div class="user">${post.avatar}</div>
           <div>
               <b>${post.author}</b>
               <p>${post.text}</p>
               <small>❤️ ${post.likes} Likes • 💬 ${post.comments} Comments</small>
           </div>
       </div>
   `).join("") + `
       <button class="primary-btn" onclick="showToast('Create post feature opened 💬')">+ Create Post</button>
   `;
}

function renderNotifications() {
   const notificationsSection = document.getElementById("notifications");
   if (!notificationsSection) return;

   const notificationMarkup = state.notifications.length
       ? state.notifications.map((item) => `
           <div class="notification">
               ${item.icon} <b>${item.title}</b>
               <span>${item.message}</span>
           </div>
       `).join("")
       : '<div class="empty-state">No notifications yet. Your pet-care reminders will appear here.</div>';

   notificationsSection.innerHTML = `
       <div class="page-title">
           <h2>🔔 Smart Notifications</h2>
           <p>Your important pet-care alerts.</p>
       </div>
       ${notificationMarkup}
   `;
}

function renderAll() {
   renderDashboardStats();
   renderProfile();
   renderPets();
   renderAdoption();
   renderHealth();
   renderRecords();
   renderVets();
   renderProducts();
   renderCommunity();
   renderNotifications();
   updateBadge();
}

function toggleAuthMode(mode) {
   const loginForm = document.getElementById("loginForm");
   const signupForm = document.getElementById("signupForm");
   const tabs = document.querySelectorAll(".auth-tab");

   const isLogin = mode === "login";
   loginForm.classList.toggle("active", isLogin);
   signupForm.classList.toggle("active", !isLogin);

   tabs.forEach(tab => {
       tab.classList.toggle("active", tab.dataset.mode === mode);
   });

   const authTitle = document.getElementById("authTitle");
   if (authTitle) {
       authTitle.textContent = isLogin ? "Welcome back" : "Create your account";
   }
}

function openAuthModal() {
   const modal = document.getElementById("authModal");
   if (modal) modal.classList.add("show");
}

function closeAuthModal() {
   const modal = document.getElementById("authModal");
   if (modal) modal.classList.remove("show");
}

function logout() {
   clearCurrentSessionUser();
   state.owner = {
       name: "Pet Parent",
       email: "petparent@email.com"
   };
   saveState();
   renderProfile();
   openAuthModal();
   showToast("You have been logged out. 🐾");
}

async function loginUser(event) {
   event.preventDefault();

   const email = document.getElementById("loginEmail").value.trim();
   const password = document.getElementById("loginPassword").value.trim();

   try {
       const result = await fetchJson("/api/auth/login", {
           method: "POST",
           body: JSON.stringify({ email, password })
       });

       setCurrentSessionUser({ name: result.user.name, email: result.user.email, token: result.token });
       handleSuccessfulLogin(result.user);
   } catch (error) {
       const users = getUsers();
       const match = users.find(user => user.email.toLowerCase() === email.toLowerCase() && user.password === password);

       if (!match) {
           showToast(error.message || "Invalid email or password.");
           return;
       }

       setCurrentSessionUser({ name: match.name, email: match.email, token: "fallback-token" });
       handleSuccessfulLogin(match);
   }
}

async function signupUser(event) {
   event.preventDefault();

   const name = document.getElementById("signupName").value.trim();
   const email = document.getElementById("signupEmail").value.trim();
   const password = document.getElementById("signupPassword").value.trim();

   if (!name || !email || !password) {
       showToast("Please fill in all sign-up details.");
       return;
   }

   try {
       const result = await fetchJson("/api/auth/signup", {
           method: "POST",
           body: JSON.stringify({ name, email, password })
       });

       setCurrentSessionUser({ name: result.user.name, email: result.user.email, token: result.token });
       handleSuccessfulLogin(result.user);
   } catch (error) {
       const users = getUsers();
       if (users.some(user => user.email.toLowerCase() === email.toLowerCase())) {
           showToast("An account with that email already exists.");
           return;
       }

       const newUser = { name, email, password };
       users.push(newUser);
       saveUsers(users);
       setCurrentSessionUser({ name, email, token: "fallback-token" });
       handleSuccessfulLogin(newUser);
   }
}

/* ================= PAGE NAVIGATION ================= */

function openPage(pageId, button = null) {
   const pages = document.querySelectorAll(".page");
   pages.forEach(page => page.classList.remove("active"));

   const selected = document.getElementById(pageId);
   if (selected) selected.classList.add("active");

   const menuItems = document.querySelectorAll(".menu-item");
   menuItems.forEach(item => item.classList.remove("active"));
   if (button) button.classList.add("active");

   const titles = {
       dashboard: ["Good Morning, Pet Parent! 👋", "Your pet's health and happiness in one place."],
       profile: ["My Profile 👤", "Manage your personal information."],
       pets: ["My Pets 🐶", "Manage all your pets."],
       adoption: ["Pet Adoption 🏡", "Find your new best friend."],
       ai: ["AI Pet Assistant 🤖", "Personalized pet-care guidance."],
       feeding: ["Feeding Reminder 🍗", "Smart nutrition and water reminders."],
       activity: ["Activity Tracker 🐕", "Track your pet's daily activity."],
       health: ["Health & Reminders 💉", "Never miss important healthcare."],
       records: ["Health Records 📋", "Your pet's medical history."],
       vets: ["Vet Availability 🩺", "Find and book a veterinarian."],
       nearby: ["Nearby Clinics 📍", "Find veterinary care near you."],
       shop: ["Pet Shopping 🛒", "Everything your pet needs."],
       community: ["Pet Community 💬", "Connect with other pet owners."],
       notifications: ["Smart Notifications 🔔", "Your latest pet-care alerts."]
   };

   if (titles[pageId]) {
       document.getElementById("title").textContent = titles[pageId][0];
       document.getElementById("subtitle").textContent = titles[pageId][1];
   }

   window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ================= MODAL ================= */

function openModal(id) {
   document.getElementById(id).classList.add("show");
}

function closeModal(id) {
   document.getElementById(id).classList.remove("show");
}

window.addEventListener("click", function(event) {
   document.querySelectorAll(".modal").forEach(modal => {
       if (event.target === modal) {
           modal.classList.remove("show");
       }
   });
});

/* ================= ADD PET ================= */

function openPetModal(pet = null) {
   const modal = document.getElementById("petModal");
   const title = document.getElementById("petModalTitle");
   const idInput = document.getElementById("petModalId");
   const nameInput = document.getElementById("newPetName");
   const typeInput = document.getElementById("newPetType");
   const breedInput = document.getElementById("newPetBreed");
   const genderInput = document.getElementById("newPetGender");
   const ageInput = document.getElementById("newPetAge");
   const healthInput = document.getElementById("newPetHealth");

   if (!modal || !title || !idInput || !nameInput || !typeInput || !breedInput || !genderInput || !ageInput || !healthInput) {
       return;
   }

   if (pet) {
       title.textContent = "✏️ Edit Pet";
       idInput.value = pet.id;
       nameInput.value = pet.name || "";
       typeInput.value = pet.type || "Dog";
       breedInput.value = pet.breed || "";
       genderInput.value = pet.gender || "";
       ageInput.value = pet.age || "";
       healthInput.value = pet.health || "";
   } else {
       title.textContent = "🐶 Add New Pet";
       idInput.value = "";
       nameInput.value = "";
       typeInput.value = "Dog";
       breedInput.value = "";
       genderInput.value = "";
       ageInput.value = "";
       healthInput.value = "";
   }

   openModal("petModal");
}

function editPet(petId) {
   const pet = state.pets.find(item => String(item.id) === String(petId));
   if (!pet) {
       showToast("Pet not found.");
       return;
   }
   openPetModal(pet);
}

async function deletePet(petId) {
   const pet = state.pets.find(item => String(item.id) === String(petId));
   if (!pet) return;

   const confirmed = confirm(`Delete ${pet.name} from your pet list?`);
   if (!confirmed) return;

   try {
       await fetchJson(`/api/pets/${petId}`, { method: "DELETE" });
       state.pets = state.pets.filter(item => String(item.id) !== String(petId));
       saveState();
       renderAll();
       showToast(`${pet.name} was removed from your pets.`);
   } catch (error) {
       console.error(error);
       showToast("Could not delete this pet right now.");
   }
}

async function addPet() {
   const petId = document.getElementById("petModalId").value;
   const name = document.getElementById("newPetName").value.trim();
   const type = document.getElementById("newPetType").value;
   const breed = document.getElementById("newPetBreed").value.trim();
   const gender = document.getElementById("newPetGender").value.trim();
   const age = Number(document.getElementById("newPetAge").value) || 1;
   const health = document.getElementById("newPetHealth").value.trim();

   if (!name) {
       showToast("Please enter your pet's name 🐶");
       return;
   }

   const payload = { name, type, breed, gender, age, health };

   try {
       const result = petId
           ? await fetchJson(`/api/pets/${petId}`, {
               method: "PUT",
               body: JSON.stringify(payload)
           })
           : await fetchJson("/api/pets", {
               method: "POST",
               body: JSON.stringify(payload)
           });

       if (petId) {
           state.pets = state.pets.map((pet) => String(pet.id) === String(petId) ? { ...pet, ...result } : pet);
           showToast(`${name} was updated successfully! 🐾`);
       } else {
           state.pets.unshift(result);
           showToast(`${name} (${type}) added successfully! 🐾`);
       }

       saveState();
       renderAll();
       closeModal("petModal");
       document.getElementById("petModalId").value = "";
       document.getElementById("newPetName").value = "";
       document.getElementById("newPetBreed").value = "";
       document.getElementById("newPetGender").value = "";
       document.getElementById("newPetAge").value = "";
       document.getElementById("newPetHealth").value = "";
   } catch (error) {
       console.error(error);
       showToast(petId ? "Could not update pet right now." : "Could not add pet right now.");
   }
}

async function addRecord() {
   const title = document.getElementById("newRecordTitle").value.trim();
   const pet = document.getElementById("newRecordPet").value.trim();
   const doctor = document.getElementById("newRecordDoctor").value.trim();
   const date = document.getElementById("newRecordDate").value.trim();
   const notes = document.getElementById("newRecordNotes").value.trim();

   if (!title || !pet) {
       showToast("Please provide a record title and pet name.");
       return;
   }

   try {
       const record = await fetchJson("/api/records", {
           method: "POST",
           body: JSON.stringify({ title, pet, doctor, date, notes })
       });

       state.records.unshift(record);
       saveState();
       renderAll();
       closeModal("recordModal");
       document.getElementById("newRecordTitle").value = "";
       document.getElementById("newRecordPet").value = "";
       document.getElementById("newRecordDoctor").value = "";
       document.getElementById("newRecordDate").value = "";
       document.getElementById("newRecordNotes").value = "";
       showToast(`${title} added to health records 📋`);
   } catch (error) {
       console.error(error);
       showToast("Could not add health record right now.");
   }
}

async function deleteRecord(recordId) {
   const record = state.records.find(item => String(item.id) === String(recordId));
   if (!record) return;

   const confirmed = confirm(`Delete ${record.title}?`);
   if (!confirmed) return;

   try {
       await fetchJson(`/api/records/${recordId}`, { method: "DELETE" });
       state.records = state.records.filter(item => String(item.id) !== String(recordId));
       saveState();
       renderAll();
       showToast(`${record.title} removed from records.`);
   } catch (error) {
       console.error(error);
       showToast("Could not delete this record right now.");
   }
}

/* ================= ADOPTION ================= */

function adopt(name) {
   const confirmAdoption = confirm(`Would you like to start the adoption process for ${name}? ❤️`);
   if (confirmAdoption) {
       showToast(`Adoption request for ${name} submitted! 🏡`);
   }
}

/* ================= ADOPTION SEARCH ================= */

function filterPets() {
   const search = document.getElementById("searchPets").value.toLowerCase();
   const cards = document.querySelectorAll(".adoption-card");

   cards.forEach(card => {
       const text = card.textContent.toLowerCase();
       card.style.display = text.includes(search) ? "" : "none";
   });
}

/* ================= FEEDING ================= */

async function addFeeding() {
   const petName = state.pets[0]?.name || "Bruno";

   try {
       const reminder = await fetchJson("/api/reminders", {
           method: "POST",
           body: JSON.stringify({
               title: "New Feeding Reminder",
               pet: petName,
               date: "NEW",
               days: "Added today",
               icon: "🍗"
           })
       });

       state.reminders.unshift(reminder);
       state.notifications.unshift({
           id: Date.now(),
           icon: "🍗",
           title: "Feeding Reminder",
           message: `${petName}'s feeding reminder has been created.`
       });
       saveState();
       renderAll();
       showToast("New feeding reminder created 🍗");
   } catch (error) {
       console.error(error);
       showToast("Could not add feeding reminder.");
   }
}

/* ================= VET ================= */

async function submitVetBooking() {
   const pet = document.getElementById("bookingPetName")?.value.trim() || state.pets[0]?.name || "Bruno";
   const doctor = document.getElementById("bookingDoctor")?.value || "Dr. Priya";
   const date = document.getElementById("bookingDate")?.value || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
   const reason = document.getElementById("bookingReason")?.value.trim() || "Routine checkup";

   await bookVet(doctor, { pet, date, reason });
}

async function bookVet(doctor, details = {}) {
   const pet = details.pet || document.getElementById("bookingPetName")?.value.trim() || state.pets[0]?.name || "Bruno";
   const bookingDate = details.date || document.getElementById("bookingDate")?.value || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
   const reason = details.reason || document.getElementById("bookingReason")?.value.trim() || "Routine checkup";
   const confirmation = confirm(`Book an appointment with ${doctor} for ${pet}? 🩺`);
   if (!confirmation) return;

   try {
       const result = await fetchJson("/api/appointments", {
           method: "POST",
           body: JSON.stringify({ doctor, pet, date: bookingDate, reason })
       });

       if (!state.appointments) state.appointments = [];
       state.appointments.unshift({
           id: result.id || Date.now(),
           pet,
           doctor,
           date: bookingDate,
           reason,
           status: result.status || "Confirmed"
       });

       state.notifications.unshift({
           id: Date.now(),
           icon: "🩺",
           title: "Vet Appointment",
           message: result.message || `Appointment booked with ${doctor}.`
       });
       saveState();
       renderVets();
       renderNotifications();
       updateBadge();
       showToast(`Appointment booked with ${doctor}! 📅`);
   } catch (error) {
       console.error(error);
       showToast("Could not book this appointment.");
   }
}

async function updateAppointment(appointmentId, changes = {}) {
   const appointment = state.appointments.find((item) => String(item.id) === String(appointmentId));
   if (!appointment) {
       showToast("Appointment not found.");
       return;
   }

   try {
       const result = await fetchJson(`/api/appointments/${appointmentId}`, {
           method: "PUT",
           body: JSON.stringify(changes)
       });

       state.appointments = state.appointments.map((item) => String(item.id) === String(appointmentId)
           ? { ...item, ...result }
           : item
       );
       saveState();
       renderVets();
       renderNotifications();
       showToast(`Appointment updated to ${result.status || appointment.status}.`);
   } catch (error) {
       console.error(error);
       showToast("Could not update this appointment.");
   }
}

async function deleteAppointment(appointmentId) {
   const appointment = state.appointments.find((item) => String(item.id) === String(appointmentId));
   if (!appointment) return;

   const confirmed = confirm(`Delete ${appointment.pet}'s appointment with ${appointment.doctor}?`);
   if (!confirmed) return;

   try {
       await fetchJson(`/api/appointments/${appointmentId}`, { method: "DELETE" });
       state.appointments = state.appointments.filter((item) => String(item.id) !== String(appointmentId));
       state.notifications.unshift({
           id: Date.now(),
           icon: "🩺",
           title: "Vet Appointment",
           message: `${appointment.pet}'s appointment was removed.`
       });
       saveState();
       renderVets();
       renderNotifications();
       updateBadge();
       showToast(`Appointment cancelled for ${appointment.pet}.`);
   } catch (error) {
       console.error(error);
       showToast("Could not cancel this appointment.");
   }
}

/* ================= SHOPPING ================= */

async function cart(product) {
   try {
       const result = await fetchJson("/api/cart", {
           method: "POST",
           body: JSON.stringify({ product })
       });

       state.cartCount = result.cartCount || state.cartCount + 1;
       state.notifications.unshift({
           id: Date.now(),
           icon: "🛒",
           title: "Shopping",
           message: `${product} added to your cart.`
       });
       saveState();
       updateBadge();
       showToast(`${product} added to your cart 🛒`);
   } catch (error) {
       console.error(error);
       showToast("Shopping cart update failed.");
   }
}

/* ================= EMERGENCY ================= */

function openEmergency() {
   openModal("emergencyModal");
}

/* ================= LANGUAGE ================= */

const languages = ["EN", "தமிழ்", "हिन्दी"];
let languageIndex = 0;

function changeLanguage() {
   languageIndex = (languageIndex + 1) % languages.length;
   const currentLanguage = languages[languageIndex];
   document.getElementById("languageText").textContent = currentLanguage;
   state.language = currentLanguage;
   saveState();
   showToast(`Language changed to ${currentLanguage} 🌐`);
}

/* ================= AI ================= */

function enterAI(event) {
   if (event.key === "Enter") sendAI();
}

function sendAI() {
   const input = document.getElementById("aiInput");
   const question = input.value.trim();
   if (!question) return;

   addMessage(question, "user-message");
   input.value = "";
   setTimeout(() => addMessage(getAIResponse(question), "ai-message"), 700);
}

function addMessage(text, className) {
   const chat = document.getElementById("chat");
   const message = document.createElement("div");
   message.className = className;
   message.innerHTML = text;
   chat.appendChild(message);
   chat.scrollTop = chat.scrollHeight;
}

/* ================= QUICK AI ================= */

function quickAI(topic) {
   let question = "";
   if (topic === "vaccination") question = "Tell me about pet vaccination";
   if (topic === "food") question = "What food is good for my pet?";
   if (topic === "grooming") question = "How should I groom my pet?";
   if (topic === "activity") question = "How much activity does my pet need?";

   document.getElementById("aiInput").value = question;
   sendAI();
}

/* ================= DEMO AI ================= */

function getAIResponse(question) {
   const q = question.toLowerCase();

   if (q.includes("vaccine") || q.includes("vaccination")) {
       return `💉 Vaccinations help protect pets from several serious diseases.<br><br>Keep your pet's vaccination schedule updated according to your veterinarian's recommendations.`;
   }

   if (q.includes("food") || q.includes("feeding") || q.includes("eat")) {
       return `🍗 A balanced diet should be appropriate for your pet's species, age, size and activity level.<br><br>Your veterinarian can recommend the most suitable diet for your pet.`;
   }

   if (q.includes("activity") || q.includes("exercise") || q.includes("walk")) {
       return `🐕 Regular age-appropriate exercise, walks and play can support your pet's overall wellbeing.<br><br>Activity needs vary between pets.`;
   }

   if (q.includes("groom") || q.includes("bath")) {
       return `🛁 Grooming needs depend on the pet's breed and coat type.<br><br>Regular brushing, nail care and appropriate bathing can help maintain good hygiene.`;
   }

   if (q.includes("emergency") || q.includes("injury") || q.includes("breathing")) {
       return `🚨 If your pet is seriously injured, having difficulty breathing, unconscious, or experiencing another emergency, contact a veterinarian immediately.<br><br>AI guidance should not replace professional veterinary care.`;
   }

   return `🤖 I can help with general questions about pet food, vaccination, grooming, activity and everyday pet care.<br><br>For serious health problems, please contact a veterinarian.`;
}

/* ================= PWA INSTALL ================= */

let deferredPrompt = null;

async function installApp() {
   if (!deferredPrompt) {
       showToast("This browser does not support app install yet.");
       return;
   }

   deferredPrompt.prompt();
   const choice = await deferredPrompt.userChoice;
   if (choice.outcome === "accepted") {
       showToast("SmartPaw installed successfully! 🐾");
   }
   deferredPrompt = null;
   const installButton = document.getElementById("installAppBtn");
   if (installButton) {
       installButton.classList.add("hidden");
   }
}

function registerServiceWorker() {
   if (!("serviceWorker" in navigator)) {
       return;
   }

   navigator.serviceWorker.register("/sw.js").catch((error) => {
       console.error("Service worker registration failed:", error);
   });
}

function setupInstallPrompt() {
   const installButton = document.getElementById("installAppBtn");
   if (!installButton) return;

   window.addEventListener("beforeinstallprompt", (event) => {
       event.preventDefault();
       deferredPrompt = event;
       installButton.classList.remove("hidden");
   });

   if (window.matchMedia("(display-mode: standalone)").matches) {
       installButton.classList.add("hidden");
   }
}

/* ================= TOAST ================= */

function showToast(message) {
   const toast = document.getElementById("toast");
   toast.textContent = message;
   toast.classList.add("show");
   setTimeout(() => toast.classList.remove("show"), 2500);
}

/* ================= START ================= */

document.addEventListener("DOMContentLoaded", () => {
   ensureDemoUser();

   const sessionUser = getCurrentSessionUser();
   if (sessionUser) {
       state.owner = {
           name: sessionUser.name,
           email: sessionUser.email
       };
   } else {
       state.owner = {
           name: "Pet Parent",
           email: "petparent@email.com"
       };
   }

   const loginForm = document.getElementById("loginForm");
   const signupForm = document.getElementById("signupForm");

   if (loginForm) {
       loginForm.addEventListener("submit", loginUser);
   }
   if (signupForm) {
       signupForm.addEventListener("submit", signupUser);
   }

   if (!sessionUser) {
       openAuthModal();
       showToast("Please sign in to continue. 🐾");
   } else {
       closeAuthModal();
   }

   registerServiceWorker();
   setupInstallPrompt();

   renderAll();
   loadRemoteAppData();
   const languageText = document.getElementById("languageText");
   if (languageText) {
       languageText.textContent = state.language || "EN";
   }
   console.log("🐾 SmartPaw successfully loaded!");
});
