const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const os = require("os");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";
const dataFile = path.join(__dirname, "data.json");
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5000,http://127.0.0.1:3000,http://127.0.0.1:5000").split(",").map((origin) => origin.trim()).filter(Boolean);

app.set("trust proxy", 1);
const usersFile = path.join(__dirname, "users.json");
const JWT_SECRET = process.env.JWT_SECRET || "smartpaw-secret-key";
const MONGODB_URI = process.env.MONGODB_URI || "";
let mongoReady = false;

const defaultStore = {
    owner: {
       name: "Pet Parent",
       email: "petparent@email.com"
    },
    pets: [
       { id: 1, name: "Bruno", type: "Dog", breed: "Golden Retriever", gender: "Male", age: 2, health: "Healthy", emoji: "🐶" },
       { id: 2, name: "Luna", type: "Cat", breed: "Persian Cat", gender: "Female", age: 1, health: "Healthy", emoji: "🐱" }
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
       { id: 1, pet: "Bruno", doctor: "Dr. Priya", date: "2026-08-27", reason: "Vaccination follow-up", status: "Confirmed" },
       { id: 2, pet: "Luna", doctor: "Dr. Arun", date: "2026-09-02", reason: "General checkup", status: "Pending" }
    ],
    vets: [
       { id: 1, name: "Dr. Priya", specialty: "Veterinary Specialist" },
       { id: 2, name: "Dr. Arun", specialty: "Veterinary Specialist" }
    ],
    clinics: [
       { id: 1, name: "Happy Paws Veterinary Clinic", distance: "2.5 km away", open: true },
       { id: 2, name: "Care & Cure Pet Hospital", distance: "4.1 km away", open: true }
    ],
    products: [
       { id: 1, name: "Healthy Dog Treats", kind: "Nutritious snacks", price: 299, emoji: "🦴" },
       { id: 2, name: "Interactive Toy", kind: "Fun & engaging", price: 399, emoji: "🧸" },
       { id: 3, name: "Food Bowl", kind: "Stainless steel", price: 249, emoji: "🥣" }
    ],
    adoption: [
       { id: 1, name: "Max", breed: "Golden Retriever", age: "1 Year", location: "Coimbatore", status: "Available", emoji: "🐶" },
       { id: 2, name: "Milo", breed: "Persian Cat", age: "8 Months", location: "Coimbatore", status: "Available", emoji: "🐱" },
       { id: 3, name: "Rocky", breed: "Labrador", age: "2 Years", location: "Coimbatore", status: "Available", emoji: "🐕" }
    ],
    community: [
       { id: 1, author: "Priya", avatar: "👩", text: "Bruno completed his vaccination today! 🐶❤️", likes: 18, comments: 5 },
       { id: 2, author: "Arun", avatar: "👨", text: "What is the best activity for a young puppy? 🐕", likes: 10, comments: 8 }
    ],
    notifications: [
       { id: 1, icon: "💉", title: "Vaccination Reminder", message: "Bruno's vaccination is due in 3 days." },
       { id: 2, icon: "🍗", title: "Feeding Reminder", message: "Bruno's dinner is scheduled for 7:00 PM." },
       { id: 3, icon: "🩺", title: "Vet Appointment", message: "Your appointment is scheduled for September 5." }
    ],
    cartCount: 0,
    language: "EN"
};

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, default: "owner" }
}, { timestamps: true });

const petSchema = new mongoose.Schema({
    id: { type: String },
    name: { type: String, required: true },
    type: { type: String, required: true },
    breed: { type: String, default: "Unknown" },
    gender: { type: String, default: "Unknown" },
    age: { type: Number, default: 1 },
    health: { type: String, default: "Healthy" },
    emoji: { type: String, default: "🐾" },
    ownerEmail: { type: String, default: "petparent@email.com" }
}, { timestamps: true });

const reminderSchema = new mongoose.Schema({
    id: { type: String },
    icon: { type: String, default: "🔔" },
    title: { type: String, required: true },
    pet: { type: String, required: true },
    date: { type: String, default: "NEW" },
    days: { type: String, default: "Added" },
    ownerEmail: { type: String, default: "petparent@email.com" }
}, { timestamps: true });

const recordSchema = new mongoose.Schema({
    id: { type: String },
    icon: { type: String, default: "📋" },
    title: { type: String, required: true },
    pet: { type: String, required: true },
    doctor: { type: String, default: "Dr. SmartPaw" },
    date: { type: String, default: "Today" },
    notes: { type: String, default: "" },
    ownerEmail: { type: String, default: "petparent@email.com" }
}, { timestamps: true });

const notificationSchema = new mongoose.Schema({
    id: { type: String },
    icon: { type: String, default: "🔔" },
    title: { type: String, required: true },
    message: { type: String, required: true },
    ownerEmail: { type: String, default: "petparent@email.com" }
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Pet = mongoose.models.Pet || mongoose.model("Pet", petSchema);
const Reminder = mongoose.models.Reminder || mongoose.model("Reminder", reminderSchema);
const Record = mongoose.models.Record || mongoose.model("Record", recordSchema);
const Notification = mongoose.models.Notification || mongoose.model("Notification", notificationSchema);

function ensureDataFile() {
    if (!fs.existsSync(dataFile)) {
       fs.writeFileSync(dataFile, JSON.stringify(defaultStore, null, 2));
    }
}

function readStore() {
    ensureDataFile();
    const raw = fs.readFileSync(dataFile, "utf8");
    try {
       return JSON.parse(raw);
    } catch (error) {
       return JSON.parse(JSON.stringify(defaultStore));
    }
}

function writeStore(store) {
    fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
}

function ensureUsersFile() {
    if (!fs.existsSync(usersFile)) {
       const demoHash = bcrypt.hashSync("SmartPaw@2026", 10);
       fs.writeFileSync(usersFile, JSON.stringify([
           { name: "Pet Parent", email: "petparent@email.com", password: demoHash }
       ], null, 2));
    }
}

function readUsers() {
    ensureUsersFile();
    const raw = fs.readFileSync(usersFile, "utf8");
    try {
       return JSON.parse(raw);
    } catch (error) {
       return [];
    }
}

function writeUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function getLocalNetworkAddresses() {
    const interfaces = os.networkInterfaces();
    const addresses = [];

    Object.values(interfaces).forEach((details = []) => {
        details.forEach((detail) => {
            if (detail.family === "IPv4" && !detail.internal) {
                addresses.push(detail.address);
            }
        });
    });

    return addresses;
}

function signToken(user) {
    return jwt.sign(
       { id: user.id || user.email, name: user.name, email: user.email },
       JWT_SECRET,
       { expiresIn: "7d" }
    );
}

function authRequired(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
       return res.status(401).json({ message: "Authentication required." });
    }

    try {
       req.user = jwt.verify(token, JWT_SECRET);
       return next();
    } catch (error) {
       return res.status(401).json({ message: "Invalid or expired token." });
    }
}

function normalizeMongoDoc(item) {
    if (!item) return item;
    const plain = item.toObject ? item.toObject() : { ...item };
    if (!plain.id && plain._id) {
       plain.id = String(plain._id);
    }
    delete plain._id;
    return plain;
}

async function seedMongoData() {
    if (!mongoReady) return;

    const demoUser = await User.findOne({ email: "petparent@email.com" });
    if (!demoUser) {
       await User.create({
           name: "Pet Parent",
           email: "petparent@email.com",
           password: bcrypt.hashSync("SmartPaw@2026", 10)
       });
    }

    const petCount = await Pet.countDocuments();
    if (petCount === 0) {
       const initialPets = readStore().pets.map((pet) => ({
           ...pet,
           id: String(pet.id || Date.now().toString())
       }));
       await Pet.insertMany(initialPets);
    }

    const reminderCount = await Reminder.countDocuments();
    if (reminderCount === 0) {
       const initialReminders = readStore().reminders.map((item) => ({
           ...item,
           id: String(item.id || Date.now().toString())
       }));
       await Reminder.insertMany(initialReminders);
    }

    const recordCount = await Record.countDocuments();
    if (recordCount === 0) {
       const initialRecords = readStore().records.map((item) => ({
           ...item,
           id: String(item.id || Date.now().toString())
       }));
       await Record.insertMany(initialRecords);
    }

    const notificationCount = await Notification.countDocuments();
    if (notificationCount === 0) {
       const initialNotifications = readStore().notifications.map((item) => ({
           ...item,
           id: String(item.id || Date.now().toString())
       }));
       await Notification.insertMany(initialNotifications);
    }
}

async function connectDatabase() {
    if (!MONGODB_URI) {
       return false;
    }

    try {
       await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
       mongoReady = true;
       await seedMongoData();
       console.log("MongoDB connected successfully.");
       return true;
    } catch (error) {
       mongoReady = false;
       console.warn("MongoDB connection failed, fell back to file-based storage.");
       return false;
    }
}

async function listPets() {
    if (mongoReady) {
       const pets = await Pet.find({}).lean();
       return pets.map(normalizeMongoDoc);
    }
    return readStore().pets;
}

async function createPet(payload) {
    if (mongoReady) {
       const doc = await Pet.create({
           name: String(payload.name || "").trim(),
           type: String(payload.type || "Pet").trim(),
           breed: String(payload.breed || payload.type || "Unknown").trim(),
           gender: String(payload.gender || "Unknown").trim(),
           age: Number(payload.age) || 1,
           health: String(payload.health || "Healthy").trim(),
           emoji: String(payload.emoji || (payload.type === "Cat" ? "🐱" : payload.type === "Dog" ? "🐶" : "🐾")).trim(),
           ownerEmail: String(payload.ownerEmail || "petparent@email.com").trim()
       });
       return normalizeMongoDoc(doc);
    }

    const store = readStore();
    const newPet = {
       id: Date.now(),
       name: String(payload.name || "").trim(),
       type: String(payload.type || "Pet").trim(),
       breed: String(payload.breed || payload.type || "Unknown").trim(),
       gender: String(payload.gender || "Unknown").trim(),
       age: Number(payload.age) || 1,
       health: String(payload.health || "Healthy").trim(),
       emoji: String(payload.emoji || (payload.type === "Cat" ? "🐱" : payload.type === "Dog" ? "🐶" : "🐾")).trim()
    };
    store.pets.unshift(newPet);
    writeStore(store);
    return newPet;
}

async function updatePet(id, payload) {
    if (mongoReady) {
       const doc = await Pet.findByIdAndUpdate(id, {
           name: String(payload.name || "").trim(),
           type: String(payload.type || "Pet").trim(),
           breed: String(payload.breed || payload.type || "Unknown").trim(),
           gender: String(payload.gender || "Unknown").trim(),
           age: Number(payload.age) || 1,
           health: String(payload.health || "Healthy").trim(),
           emoji: String(payload.emoji || (payload.type === "Cat" ? "🐱" : payload.type === "Dog" ? "🐶" : "🐾")).trim()
       }, { new: true });
       return normalizeMongoDoc(doc);
    }

    const store = readStore();
    const index = store.pets.findIndex((pet) => String(pet.id) === String(id));
    if (index === -1) {
       return null;
    }

    store.pets[index] = {
       ...store.pets[index],
       name: String(payload.name || store.pets[index].name).trim(),
       type: String(payload.type || store.pets[index].type).trim(),
       breed: String(payload.breed || store.pets[index].breed || payload.type || store.pets[index].type).trim(),
       gender: String(payload.gender || store.pets[index].gender || "Unknown").trim(),
       age: Number(payload.age) || store.pets[index].age || 1,
       health: String(payload.health || store.pets[index].health || "Healthy").trim(),
       emoji: String(payload.emoji || store.pets[index].emoji || (payload.type === "Cat" ? "🐱" : payload.type === "Dog" ? "🐶" : "🐾")).trim()
    };

    writeStore(store);
    return store.pets[index];
}

async function deletePet(id) {
    if (mongoReady) {
       await Pet.findByIdAndDelete(id);
       return true;
    }

    const store = readStore();
    const nextPets = store.pets.filter((pet) => String(pet.id) !== String(id));
    if (nextPets.length === store.pets.length) {
       return false;
    }
    store.pets = nextPets;
    writeStore(store);
    return true;
}

async function listRecords() {
    if (mongoReady) {
       const records = await Record.find({}).lean();
       return records.map(normalizeMongoDoc);
    }
    return readStore().records;
}

async function createRecord(payload) {
    if (mongoReady) {
       const doc = await Record.create({
           icon: String(payload.icon || "📋").trim(),
           title: String(payload.title || "New Vet Record").trim(),
           pet: String(payload.pet || "Pet").trim(),
           doctor: String(payload.doctor || "Dr. SmartPaw").trim(),
           date: String(payload.date || "Today").trim(),
           notes: String(payload.notes || "").trim()
       });
       return normalizeMongoDoc(doc);
    }

    const store = readStore();
    const record = {
       id: Date.now(),
       icon: String(payload.icon || "📋").trim(),
       title: String(payload.title || "New Vet Record").trim(),
       pet: String(payload.pet || "Pet").trim(),
       doctor: String(payload.doctor || "Dr. SmartPaw").trim(),
       date: String(payload.date || "Today").trim(),
       notes: String(payload.notes || "").trim()
    };
    store.records.unshift(record);
    writeStore(store);
    return record;
}

async function deleteRecord(id) {
    if (mongoReady) {
       await Record.findByIdAndDelete(id);
       return true;
    }

    const store = readStore();
    const nextRecords = store.records.filter((record) => String(record.id) !== String(id));
    if (nextRecords.length === store.records.length) return false;
    store.records = nextRecords;
    writeStore(store);
    return true;
}

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "index.html"));
});

app.post("/api/auth/signup", async (req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
       return res.status(400).json({ message: "Name, email, and password are required." });
    }

    if (mongoReady) {
       const existing = await User.findOne({ email: String(email).trim().toLowerCase() });
       if (existing) {
           return res.status(409).json({ message: "Account already exists with this email." });
       }

       const user = await User.create({
           name: String(name).trim(),
           email: String(email).trim().toLowerCase(),
           password: await bcrypt.hash(password, 10)
       });

       const token = signToken({ ...user.toObject(), id: String(user._id) });
       return res.status(201).json({
           token,
           user: { name: user.name, email: user.email }
       });
    }

    const users = readUsers();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (users.some(user => user.email.toLowerCase() === normalizedEmail)) {
       return res.status(409).json({ message: "Account already exists with this email." });
    }

    const user = {
       id: Date.now().toString(),
       name: String(name).trim(),
       email: normalizedEmail,
       password: await bcrypt.hash(password, 10)
    };

    users.push(user);
    writeUsers(users);

    const token = signToken(user);
    return res.status(201).json({
       token,
       user: { name: user.name, email: user.email }
    });
});

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
       return res.status(400).json({ message: "Email and password are required." });
    }

    if (mongoReady) {
       const normalizedEmail = String(email).trim().toLowerCase();
       const user = await User.findOne({ email: normalizedEmail });
       if (!user) {
           return res.status(401).json({ message: "Invalid email or password." });
       }

       const matches = await bcrypt.compare(password, user.password);
       if (!matches) {
           return res.status(401).json({ message: "Invalid email or password." });
       }

       const token = signToken({ ...user.toObject(), id: String(user._id) });
       return res.json({ token, user: { name: user.name, email: user.email } });
    }

    const users = readUsers();
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find(item => item.email.toLowerCase() === normalizedEmail);

    if (!user) {
       return res.status(401).json({ message: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
       return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user);
    return res.json({
       token,
       user: { name: user.name, email: user.email }
    });
});

app.get("/api/auth/me", authRequired, (req, res) => {
    res.json({ user: { name: req.user.name, email: req.user.email } });
});

app.get("/api/dashboard", async (req, res) => {
    const pets = await listPets();
    const store = readStore();
    res.json({
       petCount: pets.length,
       reminderCount: store.reminders.length,
       nextFeeding: { id: 3, name: "Dinner", time: "7:00 PM", status: "upcoming" },
       activity: { walk: 25, play: 20, running: 10, rest: 8, goal: 75 },
       user: store.owner,
       notifications: store.notifications.length
    });
});

app.get("/api/pets", async (req, res) => {
    res.json(await listPets());
});

app.get("/api/health", (req, res) => {
    const store = readStore();
    res.json(store.reminders);
});

app.get("/api/records", async (req, res) => {
    res.json(await listRecords());
});

app.get("/api/vets", (req, res) => {
    const store = readStore();
    res.json(store.vets);
});

app.get("/api/clinics", (req, res) => {
    const store = readStore();
    res.json(store.clinics);
});

app.get("/api/shop", (req, res) => {
    const store = readStore();
    res.json(store.products);
});

app.get("/api/community", (req, res) => {
    const store = readStore();
    res.json(store.community);
});

app.get("/api/notifications", (req, res) => {
    const store = readStore();
    res.json(store.notifications);
});

app.get("/api/appointments", (req, res) => {
    const store = readStore();
    res.json(store.appointments || []);
});

app.get("/api/adoption", (req, res) => {
    const store = readStore();
    res.json(store.adoption);
});

app.post("/api/pets", async (req, res) => {
    const { name, type, age, breed, gender, health } = req.body || {};
    if (!name || !type) {
       return res.status(400).json({ message: "Pet name and type are required." });
    }

    const newPet = await createPet({ name, type, age, breed, gender, health });
    return res.status(201).json(newPet);
});

app.put("/api/pets/:id", async (req, res) => {
    const { id } = req.params;
    const updatedPet = await updatePet(id, req.body || {});
    if (!updatedPet) {
       return res.status(404).json({ message: "Pet not found." });
    }
    return res.json(updatedPet);
});

app.delete("/api/pets/:id", async (req, res) => {
    const { id } = req.params;
    const deleted = await deletePet(id);
    if (!deleted) {
       return res.status(404).json({ message: "Pet not found." });
    }
    return res.json({ success: true });
});

app.post("/api/records", async (req, res) => {
    const { title, pet, doctor, date } = req.body || {};
    if (!title || !pet) {
       return res.status(400).json({ message: "Record title and pet are required." });
    }

    const record = await createRecord({ title, pet, doctor, date, notes: req.body.notes || "" });
    return res.status(201).json(record);
});

app.delete("/api/records/:id", async (req, res) => {
    const { id } = req.params;
    const deleted = await deleteRecord(id);
    if (!deleted) {
       return res.status(404).json({ message: "Record not found." });
    }
    return res.json({ success: true });
});

app.post("/api/reminders", (req, res) => {
    const { title, pet, date, days, icon } = req.body || {};
    if (!title || !pet) {
       return res.status(400).json({ message: "Reminder title and pet are required." });
    }

    const store = readStore();
    const reminder = {
       id: Date.now(),
       icon: icon || "🔔",
       title,
       pet,
       date: date || "NEW",
       days: days || "Added"
    };

    store.reminders.unshift(reminder);
    store.notifications.unshift({
       id: Date.now() + 1,
       icon: icon || "🔔",
       title,
       message: `${pet}'s reminder has been added.`
    });
    writeStore(store);
    return res.status(201).json(reminder);
});

app.post("/api/appointments", (req, res) => {
    const { doctor, pet, date, reason } = req.body || {};
    if (!doctor) {
       return res.status(400).json({ message: "Doctor name is required." });
    }

    const store = readStore();
    const appointment = {
       id: Date.now(),
       pet: pet || "Bruno",
       doctor,
       date: date || new Date(Date.now() + 86400000).toISOString().slice(0, 10),
       reason: reason || "Routine checkup",
       status: "Confirmed"
    };

    if (!Array.isArray(store.appointments)) {
       store.appointments = [];
    }
    store.appointments.unshift(appointment);
    store.notifications.unshift({
       id: Date.now() + 1,
       icon: "🩺",
       title: "Vet Appointment",
       message: `${appointment.pet}'s appointment with ${doctor} is confirmed.`
    });
    writeStore(store);
    return res.status(201).json({
       id: appointment.id,
       pet: appointment.pet,
       doctor: appointment.doctor,
       date: appointment.date,
       reason: appointment.reason,
       status: appointment.status,
       message: `${appointment.pet}'s appointment with ${doctor} is confirmed.`
    });
});

app.put("/api/appointments/:id", (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const index = store.appointments?.findIndex((appointment) => String(appointment.id) === String(id));

    if (index === undefined || index === -1) {
       return res.status(404).json({ message: "Appointment not found." });
    }

    const existing = store.appointments[index];
    const updated = {
       ...existing,
       pet: req.body.pet || existing.pet,
       doctor: req.body.doctor || existing.doctor,
       date: req.body.date || existing.date,
       reason: req.body.reason || existing.reason,
       status: req.body.status || existing.status
    };

    store.appointments[index] = updated;
    writeStore(store);
    return res.json(updated);
});

app.delete("/api/appointments/:id", (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const previousLength = store.appointments?.length || 0;
    store.appointments = (store.appointments || []).filter((appointment) => String(appointment.id) !== String(id));

    if (store.appointments.length === previousLength) {
       return res.status(404).json({ message: "Appointment not found." });
    }

    writeStore(store);
    return res.json({ success: true });
});

app.post("/api/cart", (req, res) => {
    const { product } = req.body || {};
    if (!product) {
       return res.status(400).json({ message: "Product name is required." });
    }

    const store = readStore();
    store.cartCount += 1;
    store.notifications.unshift({
       id: Date.now(),
       icon: "🛒",
       title: "Shopping",
       message: `${product} added to cart.`
    });
    writeStore(store);
    return res.status(201).json({ cartCount: store.cartCount });
});

connectDatabase().finally(() => {
    app.listen(PORT, HOST, () => {
       const localUrls = [`http://localhost:${PORT}`];
       const networkAddresses = getLocalNetworkAddresses();

       networkAddresses.forEach((address) => {
           localUrls.push(`http://${address}:${PORT}`);
       });

       console.log(`SmartPaw API running on ${localUrls.join(" | ")}`);
       console.log("Open the LAN URL on your phone, e.g. http://<your-pc-ip>:5000");
    });
});
