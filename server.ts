import express, { Request, Response, NextFunction } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini Client (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "pharmacy.json");

type RoleType = "Admin" | "Staff" | "Customer";

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  phone?: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const sessions = new Map<string, SessionRecord>();

interface AuthenticatedRequest extends Request {
  user?: Omit<StoredUser, "passwordHash" | "salt">;
  authToken?: string;
}

function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hash, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeUser(u: StoredUser) {
  const { passwordHash, salt, ...safe } = u;
  return safe;
}

function createSession(userId: string): string {
  // Opportunistically prune expired sessions
  const now = Date.now();
  for (const [tok, sess] of sessions.entries()) {
    if (sess.expiresAt < now) sessions.delete(tok);
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { userId, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatOffsetDate(daysFromToday: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().split("T")[0];
}

function getDefaultSeedPayload() {
  const defaultMedicines = [
    {
      id: "med-1",
      name: "Lipitor",
      genericName: "Atorvastatin",
      category: "Cardiovascular",
      strength: "20mg",
      form: "Tablet",
      stock: 120,
      minStock: 30,
      price: 1.50,
      expiryDate: formatOffsetDate(420),
      shelfLocation: "Aisle A, Shelf 2",
      requiresPrescription: true,
      sideEffects: "Muscle pain, headache, nausea, mild dizziness"
    },
    {
      id: "med-2",
      name: "Amoxil",
      genericName: "Amoxicillin",
      category: "Antibiotics",
      strength: "500mg",
      form: "Capsule",
      stock: 12,
      minStock: 40,
      price: 0.85,
      expiryDate: formatOffsetDate(190),
      shelfLocation: "Aisle B, Shelf 1",
      requiresPrescription: true,
      sideEffects: "Diarrhea, stomach pain, vomiting, skin rashes"
    },
    {
      id: "med-3",
      name: "Glucophage",
      genericName: "Metformin",
      category: "Diabetes",
      strength: "500mg",
      form: "Tablet",
      stock: 250,
      minStock: 50,
      price: 0.40,
      expiryDate: formatOffsetDate(310),
      shelfLocation: "Aisle C, Shelf 4",
      requiresPrescription: true,
      sideEffects: "Nausea, flatulence, abdominal pain, fatigue"
    },
    {
      id: "med-4",
      name: "Tylenol",
      genericName: "Paracetamol",
      category: "Pain Relief",
      strength: "500mg",
      form: "Tablet",
      stock: 450,
      minStock: 50,
      price: 0.15,
      expiryDate: formatOffsetDate(26),
      shelfLocation: "Aisle D, Shelf 1",
      requiresPrescription: false,
      sideEffects: "Rare: skin rash, liver strain on excessive dosage"
    },
    {
      id: "med-5",
      name: "Ventolin HFA",
      genericName: "Albuterol",
      category: "Respiratory",
      strength: "90mcg",
      form: "Inhaler",
      stock: 8,
      minStock: 15,
      price: 18.50,
      expiryDate: formatOffsetDate(540),
      shelfLocation: "Inhalers Bin A",
      requiresPrescription: true,
      sideEffects: "Shakiness, rapid heartbeat, nervousness, coughing"
    },
    {
      id: "med-6",
      name: "Nexium",
      genericName: "Omeprazole",
      category: "Gastrointestinal",
      strength: "20mg",
      form: "Capsule",
      stock: 180,
      minStock: 30,
      price: 1.10,
      expiryDate: formatOffsetDate(365),
      shelfLocation: "Aisle C, Shelf 1",
      requiresPrescription: false,
      sideEffects: "Headache, diarrhea, dry mouth, mild abdominal ache"
    },
    {
      id: "med-7",
      name: "Zyrtec",
      genericName: "Cetirizine",
      category: "Antihistamine",
      strength: "10mg",
      form: "Tablet",
      stock: 350,
      minStock: 40,
      price: 0.50,
      expiryDate: formatOffsetDate(12),
      shelfLocation: "Aisle D, Shelf 3",
      requiresPrescription: false,
      sideEffects: "Drowsiness, dry mouth, fatigue, sore throat"
    },
    {
      id: "med-8",
      name: "Norvasc",
      genericName: "Amlodipine",
      category: "Cardiovascular",
      strength: "5mg",
      form: "Tablet",
      stock: 140,
      minStock: 30,
      price: 0.65,
      expiryDate: formatOffsetDate(285),
      shelfLocation: "Aisle A, Shelf 3",
      requiresPrescription: true,
      sideEffects: "Swelling of feet or ankles, fatigue, flushing"
    }
  ];

  const defaultPrescriptions = [
    {
      id: "pres-1",
      customerName: "Alice Jenkins",
      doctorName: "Dr. Sarah Henderson, MD",
      date: formatOffsetDate(-2),
      imageUrl: "",
      extractedDetails: [
        {
          medicineName: "Lipitor (Atorvastatin)",
          dosage: "1 tablet once daily in the evening",
          qty: 30,
          confidence: 0.95,
          matchedInventoryId: "med-1"
        },
        {
          medicineName: "Glucophage (Metformin)",
          dosage: "1 tablet twice daily with meals",
          qty: 60,
          confidence: 0.98,
          matchedInventoryId: "med-3"
        }
      ],
      status: "verified",
      notes: "Verified signature matches clinic registration."
    },
    {
      id: "pres-2",
      customerName: "Robert Miller",
      doctorName: "Dr. James Carter",
      date: formatOffsetDate(-1),
      imageUrl: "",
      extractedDetails: [
        {
          medicineName: "Amoxicillin 500mg",
          dosage: "1 capsule three times daily for 7 days",
          qty: 21,
          confidence: 0.92,
          matchedInventoryId: "med-2"
        }
      ],
      status: "pending",
      notes: "Submitted via patient portal. Awaiting pharmacist verification."
    }
  ];

  const defaultInvoices = [
    {
      id: "inv-1",
      invoiceNumber: "INV-2026-0001",
      customerName: "John Doe",
      customerPhone: "+1 (555) 321-7654",
      date: formatOffsetDate(-6),
      items: [
        { medicineId: "med-4", name: "Tylenol (Paracetamol)", price: 0.15, qty: 20, total: 3.00 },
        { medicineId: "med-6", name: "Nexium (Omeprazole)", price: 1.10, qty: 10, total: 11.00 }
      ],
      subtotal: 14.00,
      tax: 0.70,
      discount: 1.40,
      total: 13.30,
      status: "paid",
      paymentMethod: "Cash",
      servedBy: "Emma Watson"
    },
    {
      id: "inv-2",
      invoiceNumber: "INV-2026-0002",
      customerName: "Alice Jenkins",
      customerPhone: "+1 (555) 789-5678",
      date: formatOffsetDate(-4),
      items: [
        { medicineId: "med-1", name: "Lipitor (Atorvastatin)", price: 1.50, qty: 30, total: 45.00 },
        { medicineId: "med-3", name: "Glucophage (Metformin)", price: 0.40, qty: 30, total: 12.00 }
      ],
      subtotal: 57.00,
      tax: 2.85,
      discount: 5.00,
      total: 54.85,
      status: "paid",
      paymentMethod: "Card",
      servedBy: "Emma Watson"
    },
    {
      id: "inv-3",
      invoiceNumber: "INV-2026-0003",
      customerName: "Sarah Peterson",
      customerPhone: "+1 (555) 123-0987",
      date: formatOffsetDate(-2),
      items: [
        { medicineId: "med-7", name: "Zyrtec (Cetirizine)", price: 0.50, qty: 15, total: 7.50 },
        { medicineId: "med-8", name: "Norvasc (Amlodipine)", price: 0.65, qty: 20, total: 13.00 }
      ],
      subtotal: 20.50,
      tax: 1.03,
      discount: 0.00,
      total: 21.53,
      status: "paid",
      paymentMethod: "Mobile Pay",
      servedBy: "Emma Watson"
    },
    {
      id: "inv-4",
      invoiceNumber: "INV-2026-0004",
      customerName: "Zack Robinson",
      customerPhone: "+1 (555) 456-1122",
      date: formatOffsetDate(-1),
      items: [
        { medicineId: "med-5", name: "Ventolin HFA (Albuterol)", price: 18.50, qty: 1, total: 18.50 }
      ],
      subtotal: 18.50,
      tax: 0.93,
      discount: 1.50,
      total: 17.93,
      status: "pending",
      paymentMethod: "Cash",
      servedBy: "Mark Logan"
    }
  ];

  return {
    medicines: defaultMedicines,
    prescriptions: defaultPrescriptions,
    invoices: defaultInvoices,
  };
}

function normalizePrescription(p: any) {
  const allowedStatuses = ["pending", "verified", "filled", "rejected"];
  const rawStatus = typeof p?.status === "string" ? p.status.toLowerCase() : "pending";
  const normalizedStatus = allowedStatuses.includes(rawStatus)
    ? rawStatus
    : rawStatus.includes("pending")
    ? "pending"
    : "pending";

  return {
    id: typeof p?.id === "string" && p.id ? p.id : typeof p?.prescription_id === "string" ? p.prescription_id : "pres-" + crypto.randomBytes(4).toString("hex"),
    userId: typeof p?.userId === "string" ? p.userId : undefined,
    customerName: typeof p?.customerName === "string" && p.customerName.trim() ? p.customerName : typeof p?.customer_id === "string" ? p.customer_id : "Unknown Patient",
    doctorName: typeof p?.doctorName === "string" ? p.doctorName : "Unassigned",
    date: typeof p?.date === "string" ? p.date : typeof p?.uploaded_at === "string" ? p.uploaded_at.split("T")[0] : formatOffsetDate(0),
    imageUrl: typeof p?.imageUrl === "string" ? p.imageUrl : "",
    extractedDetails: Array.isArray(p?.extractedDetails) ? p.extractedDetails : [],
    status: normalizedStatus,
    notes: typeof p?.notes === "string" ? p.notes : "",
  };
}

function normalizeInvoice(inv: any) {
  return {
    id: typeof inv?.id === "string" && inv.id ? inv.id : "inv-" + crypto.randomBytes(4).toString("hex"),
    invoiceNumber: typeof inv?.invoiceNumber === "string" && inv.invoiceNumber ? inv.invoiceNumber : "INV-2026-0000",
    userId: typeof inv?.userId === "string" ? inv.userId : undefined,
    customerName: typeof inv?.customerName === "string" ? inv.customerName : "Walk-in Patient",
    customerPhone: typeof inv?.customerPhone === "string" ? inv.customerPhone : "",
    date: typeof inv?.date === "string" ? inv.date : formatOffsetDate(0),
    items: Array.isArray(inv?.items) ? inv.items : [],
    subtotal: Number(inv?.subtotal) || 0,
    tax: Number(inv?.tax) || 0,
    discount: Number(inv?.discount) || 0,
    total: Number(inv?.total) || 0,
    status: ["paid", "pending", "cancelled"].includes(inv?.status) ? inv.status : "pending",
    paymentMethod: ["Cash", "Card", "Mobile Pay"].includes(inv?.paymentMethod) ? inv.paymentMethod : "Cash",
    servedBy: typeof inv?.servedBy === "string" ? inv.servedBy : "Staff",
  };
}

function writeDb(data: any) {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tmpFile, DB_FILE);
  } catch (error) {
    console.error("Error writing database:", error);
  }
}

function initializeDatabase() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE) || fs.readFileSync(DB_FILE, "utf-8").trim() === "") {
    writeDb({
      ...getDefaultSeedPayload(),
      users: [] as StoredUser[],
    });
    console.log("Database initialized and seeded successfully.");
    return;
  }

  try {
    const existing = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
    const users: StoredUser[] = Array.isArray(existing.users) ? existing.users : [];
    const hasValidSchema =
      Array.isArray(existing.medicines) &&
      existing.medicines.length > 0 &&
      Array.isArray(existing.invoices) &&
      Array.isArray(existing.prescriptions);

    if (!hasValidSchema) {
      console.log("Detected legacy or incompatible pharmacy.json schema; migrating to canonical schema while preserving user accounts.");
      writeDb({
        ...getDefaultSeedPayload(),
        users,
      });
      return;
    }

    let dirty = false;
    if (!Array.isArray(existing.users)) {
      existing.users = users;
      dirty = true;
    }
    const amoxil = existing.medicines.find((m: any) => m.id === "med-2" && m.strength === "5000mg");
    if (amoxil) {
      amoxil.strength = "500mg";
      dirty = true;
    }
    if (dirty) {
      writeDb(existing);
    }
  } catch (err) {
    console.error("Failed reading existing pharmacy.json, re-initializing with defaults:", err);
    writeDb({
      ...getDefaultSeedPayload(),
      users: [] as StoredUser[],
    });
  }
}

initializeDatabase();

function readDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
      prescriptions: Array.isArray(parsed.prescriptions) ? parsed.prescriptions.map(normalizePrescription) : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices.map(normalizeInvoice) : [],
      users: Array.isArray(parsed.users) ? (parsed.users as StoredUser[]) : [],
    };
  } catch (error) {
    console.error("Error reading database:", error);
    return { medicines: [], prescriptions: [], invoices: [], users: [] as StoredUser[] };
  }
}

// ======================== Auth Middleware ========================
function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Authentication required." });
    return;
  }
  const token = header.slice(7).trim();
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessions.delete(token);
    res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    sessions.delete(token);
    res.status(401).json({ success: false, message: "Account not found." });
    return;
  }
  req.user = sanitizeUser(user);
  req.authToken = token;
  next();
}

function requireRoles(...roles: RoleType[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: "You do not have permission to perform this action." });
      return;
    }
    next();
  };
}

// ======================== Auth Endpoints ========================
app.get("/api/auth/status", (_req, res) => {
  const db = readDb();
  const hasAdmin = db.users.some((u) => u.role === "Admin");
  const envPasscodeSet = Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0);
  res.json({
    initialized: hasAdmin,
    requiresBootstrapCode: !hasAdmin && envPasscodeSet,
  });
});

app.post("/api/auth/bootstrap", (req, res) => {
  const db = readDb();
  const hasAdmin = db.users.some((u) => u.role === "Admin");
  if (hasAdmin) {
    res.status(409).json({ success: false, message: "Administrator account has already been initialized. Please sign in." });
    return;
  }

  const configuredCode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  const { name, email, password, bootstrapCode } = req.body || {};

  if (configuredCode) {
    if (typeof bootstrapCode !== "string" || !timingSafeCompareStrings(bootstrapCode.trim(), configuredCode)) {
      res.status(403).json({ success: false, message: "Invalid administrator setup passcode." });
      return;
    }
  }

  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPassword = typeof password === "string" ? password : "";

  if (cleanName.length < 2) {
    res.status(400).json({ success: false, message: "Please provide a full name (at least 2 characters)." });
    return;
  }
  if (!isValidEmail(cleanEmail)) {
    res.status(400).json({ success: false, message: "Please enter a valid email address." });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    return;
  }
  if (db.users.some((u) => u.email === cleanEmail)) {
    res.status(409).json({ success: false, message: "An account with this email already exists." });
    return;
  }

  const { hash, salt } = hashPassword(cleanPassword);
  const newAdmin: StoredUser = {
    id: "usr-" + crypto.randomBytes(6).toString("hex"),
    name: cleanName,
    email: cleanEmail,
    role: "Admin",
    passwordHash: hash,
    salt,
    createdAt: formatOffsetDate(0),
  };

  db.users.push(newAdmin);
  writeDb(db);

  const token = createSession(newAdmin.id);
  res.json({ success: true, token, user: sanitizeUser(newAdmin) });
});

app.post("/api/auth/register", (req, res) => {
  const { name, email, phone, password } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 32) : "";
  const cleanPassword = typeof password === "string" ? password : "";

  if (cleanName.length < 2) {
    res.status(400).json({ success: false, message: "Please provide your full name." });
    return;
  }
  if (!isValidEmail(cleanEmail)) {
    res.status(400).json({ success: false, message: "Please enter a valid email address." });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    return;
  }

  const db = readDb();
  if (db.users.some((u) => u.email === cleanEmail)) {
    res.status(409).json({ success: false, message: "An account with this email already exists." });
    return;
  }

  const { hash, salt } = hashPassword(cleanPassword);
  const newCustomer: StoredUser = {
    id: "usr-" + crypto.randomBytes(6).toString("hex"),
    name: cleanName,
    email: cleanEmail,
    role: "Customer",
    phone: cleanPhone,
    passwordHash: hash,
    salt,
    createdAt: formatOffsetDate(0),
  };

  db.users.push(newCustomer);
  writeDb(db);

  const token = createSession(newCustomer.id);
  res.json({ success: true, token, user: sanitizeUser(newCustomer) });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPassword = typeof password === "string" ? password : "";

  if (!cleanEmail || !cleanPassword) {
    res.status(400).json({ success: false, message: "Email and password are required." });
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.email === cleanEmail);
  if (!user || !verifyPassword(cleanPassword, user.passwordHash, user.salt)) {
    res.status(401).json({ success: false, message: "Invalid email or password." });
    return;
  }

  const token = createSession(user.id);
  res.json({ success: true, token, user: sanitizeUser(user) });
});

app.post("/api/auth/logout", requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.authToken) sessions.delete(req.authToken);
  res.json({ success: true });
});

app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, user: req.user });
});

app.post("/api/auth/staff", requireAuth, requireRoles("Admin"), (req: AuthenticatedRequest, res) => {
  const { name, email, password, role, phone } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPassword = typeof password === "string" ? password : "";
  const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 32) : "";
  const targetRole: RoleType = role === "Admin" ? "Admin" : role === "Customer" ? "Customer" : "Staff";

  if (cleanName.length < 2) {
    res.status(400).json({ success: false, message: "Full name is required." });
    return;
  }
  if (!isValidEmail(cleanEmail)) {
    res.status(400).json({ success: false, message: "A valid email address is required." });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    return;
  }

  const db = readDb();
  if (db.users.some((u) => u.email === cleanEmail)) {
    res.status(409).json({ success: false, message: "An account with this email already exists." });
    return;
  }

  const { hash, salt } = hashPassword(cleanPassword);
  const newUser: StoredUser = {
    id: "usr-" + crypto.randomBytes(6).toString("hex"),
    name: cleanName,
    email: cleanEmail,
    role: targetRole,
    phone: cleanPhone,
    passwordHash: hash,
    salt,
    createdAt: formatOffsetDate(0),
  };

  db.users.push(newUser);
  writeDb(db);

  res.json({
    success: true,
    user: sanitizeUser(newUser),
    users: db.users.map(sanitizeUser),
  });
});

app.delete("/api/auth/users/:id", requireAuth, requireRoles("Admin"), (req: AuthenticatedRequest, res) => {
  if (req.user?.id === req.params.id) {
    res.status(400).json({ success: false, message: "You cannot delete your own active account." });
    return;
  }
  const db = readDb();
  const nextUsers = db.users.filter((u) => u.id !== req.params.id);
  db.users = nextUsers;
  writeDb(db);

  for (const [tok, sess] of sessions.entries()) {
    if (sess.userId === req.params.id) sessions.delete(tok);
  }

  res.json({ success: true, users: db.users.map(sanitizeUser) });
});

// ======================== Public Summary Endpoint ========================
app.get("/api/pharmacy/public-summary", (_req, res) => {
  const data = readDb();
  const categories = Array.from(new Set(data.medicines.map((m: any) => m.category))) as string[];
  const prescriptionItems = data.medicines.filter((m: any) => m.requiresPrescription).length;
  res.json({
    totalMedicines: data.medicines.length,
    totalCategories: categories.length,
    categories,
    prescriptionItems,
    otcItems: data.medicines.length - prescriptionItems,
  });
});

// ======================== Protected Pharmacy Endpoints ========================
app.get("/api/pharmacy/data", requireAuth, (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const role = req.user!.role;

  if (role === "Admin") {
    res.json({
      medicines: data.medicines,
      prescriptions: data.prescriptions,
      invoices: data.invoices,
      users: data.users.map(sanitizeUser),
    });
    return;
  }

  if (role === "Staff") {
    res.json({
      medicines: data.medicines,
      prescriptions: data.prescriptions,
      invoices: data.invoices,
    });
    return;
  }

  const myPrescriptions = data.prescriptions.filter(
    (p: any) => p.userId === req.user!.id || p.customerName === req.user!.name
  );
  const myInvoices = data.invoices.filter(
    (inv: any) => inv.userId === req.user!.id || inv.customerName === req.user!.name
  );
  res.json({
    medicines: data.medicines,
    prescriptions: myPrescriptions,
    invoices: myInvoices,
  });
});

app.post("/api/pharmacy/medicines", requireAuth, requireRoles("Admin"), (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const body = req.body || {};

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const genericName = typeof body.genericName === "string" ? body.genericName.trim() : "";
  const price = Number(body.price);
  const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
  const minStock = Math.max(0, Math.floor(Number(body.minStock) || 0));

  if (!name || !genericName || !Number.isFinite(price) || price <= 0) {
    res.status(400).json({ success: false, message: "Name, generic formulation, and valid positive price are required." });
    return;
  }

  const sanitizedMed = {
    id: typeof body.id === "string" && body.id ? body.id : "med-" + crypto.randomBytes(4).toString("hex"),
    name,
    genericName,
    category: typeof body.category === "string" && body.category.trim() ? body.category.trim() : "General",
    strength: typeof body.strength === "string" ? body.strength.trim() : "",
    form: typeof body.form === "string" ? body.form.trim() : "Tablet",
    stock,
    minStock,
    price: Number(price.toFixed(2)),
    expiryDate: typeof body.expiryDate === "string" ? body.expiryDate : formatOffsetDate(365),
    shelfLocation: typeof body.shelfLocation === "string" ? body.shelfLocation.trim() : "Aisle A, Shelf 1",
    requiresPrescription: Boolean(body.requiresPrescription),
    sideEffects: typeof body.sideEffects === "string" ? body.sideEffects.trim() : "",
  };

  const index = data.medicines.findIndex((m: any) => m.id === sanitizedMed.id);
  if (index >= 0) {
    data.medicines[index] = { ...data.medicines[index], ...sanitizedMed };
  } else {
    data.medicines.push(sanitizedMed);
  }

  writeDb(data);
  res.json({ success: true, medicine: sanitizedMed, medicines: data.medicines });
});

app.delete("/api/pharmacy/medicines/:id", requireAuth, requireRoles("Admin"), (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const existed = data.medicines.some((m: any) => m.id === req.params.id);
  if (!existed) {
    res.status(404).json({ success: false, message: "Medicine not found." });
    return;
  }
  data.medicines = data.medicines.filter((m: any) => m.id !== req.params.id);
  writeDb(data);
  res.json({ success: true, medicines: data.medicines });
});

app.post("/api/pharmacy/prescriptions", requireAuth, (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const body = req.body || {};
  const role = req.user!.role;

  const isPrivileged = role === "Admin" || role === "Staff";
  const existingIdx = body.id ? data.prescriptions.findIndex((p: any) => p.id === body.id) : -1;

  if (existingIdx >= 0) {
    if (!isPrivileged) {
      res.status(403).json({ success: false, message: "Only pharmacy staff can update prescription status." });
      return;
    }
    const allowedStatuses = ["pending", "verified", "filled", "rejected"];
    const nextStatus = allowedStatuses.includes(body.status) ? body.status : data.prescriptions[existingIdx].status;
    data.prescriptions[existingIdx] = {
      ...data.prescriptions[existingIdx],
      status: nextStatus,
      notes: typeof body.notes === "string" ? body.notes : data.prescriptions[existingIdx].notes,
    };
    writeDb(data);
    res.json({ success: true, prescription: data.prescriptions[existingIdx], prescriptions: data.prescriptions });
    return;
  }

  const newRx = normalizePrescription({
    id: "pres-" + crypto.randomBytes(4).toString("hex"),
    userId: req.user!.id,
    customerName: typeof body.customerName === "string" && body.customerName.trim() ? body.customerName.trim() : req.user!.name,
    doctorName: typeof body.doctorName === "string" && body.doctorName.trim() ? body.doctorName.trim() : "Unassigned",
    date: typeof body.date === "string" && body.date ? body.date : formatOffsetDate(0),
    extractedDetails: Array.isArray(body.extractedDetails) ? body.extractedDetails : [],
    status: "pending",
    notes: typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : "Submitted via patient portal.",
  });

  data.prescriptions.push(newRx);
  writeDb(data);

  const visible = isPrivileged
    ? data.prescriptions
    : data.prescriptions.filter((p: any) => p.userId === req.user!.id || p.customerName === req.user!.name);

  res.json({ success: true, prescription: newRx, prescriptions: visible });
});

app.post("/api/pharmacy/orders", requireAuth, requireRoles("Admin", "Staff"), (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (rawItems.length === 0) {
    res.status(400).json({ success: false, message: "At least one line item is required." });
    return;
  }

  const aggregated = new Map<string, number>();
  for (const reqItem of rawItems) {
    if (!reqItem?.medicineId) continue;
    const qty = Math.floor(Number(reqItem.qty) || 0);
    if (qty <= 0) continue;
    aggregated.set(reqItem.medicineId, (aggregated.get(reqItem.medicineId) || 0) + qty);
  }

  const computedItems: any[] = [];
  for (const [medicineId, qty] of aggregated.entries()) {
    const med = data.medicines.find((m: any) => m.id === medicineId);
    if (!med) continue;
    if (qty > med.stock) {
      res.status(400).json({ success: false, message: `Insufficient stock for ${med.name}. Available: ${med.stock}.` });
      return;
    }
    computedItems.push({
      medicineId: med.id,
      name: `${med.name} (${med.strength})`,
      price: med.price,
      qty,
      total: Number((med.price * qty).toFixed(2)),
    });
  }

  if (computedItems.length === 0) {
    res.status(400).json({ success: false, message: "No valid inventory items found in order." });
    return;
  }

  const subtotal = Number(computedItems.reduce((sum, i) => sum + i.total, 0).toFixed(2));
  const tax = Number((subtotal * 0.05).toFixed(2));
  const discount = Math.max(0, Math.min(subtotal + tax, Number(body.discount) || 0));
  const total = Number(Math.max(0, subtotal + tax - discount).toFixed(2));

  const allowedMethods = ["Cash", "Card", "Mobile Pay"];
  const paymentMethod = allowedMethods.includes(body.paymentMethod) ? body.paymentMethod : "Cash";

  computedItems.forEach((item) => {
    const medIdx = data.medicines.findIndex((m: any) => m.id === item.medicineId);
    if (medIdx >= 0) {
      data.medicines[medIdx].stock = Math.max(0, data.medicines[medIdx].stock - item.qty);
    }
  });

  const count = data.invoices.length + 1;
  const invoice = {
    id: "inv-" + crypto.randomBytes(4).toString("hex"),
    invoiceNumber: `INV-2026-${String(count).padStart(4, "0")}`,
    customerName: typeof body.customerName === "string" && body.customerName.trim() ? body.customerName.trim() : "Walk-in Patient",
    customerPhone: typeof body.customerPhone === "string" ? body.customerPhone.trim() : "",
    date: formatOffsetDate(0),
    items: computedItems,
    subtotal,
    tax,
    discount: Number(discount.toFixed(2)),
    total,
    status: "paid",
    paymentMethod,
    servedBy: req.user!.name,
  };

  data.invoices.push(invoice);
  writeDb(data);

  res.json({ success: true, invoice, medicines: data.medicines, invoices: data.invoices });
});

app.post("/api/pharmacy/customer-orders", requireAuth, (req: AuthenticatedRequest, res) => {
  const data = readDb();
  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (rawItems.length === 0) {
    res.status(400).json({ success: false, message: "Your basket is empty." });
    return;
  }

  const aggregated = new Map<string, number>();
  for (const reqItem of rawItems) {
    if (!reqItem?.medicineId) continue;
    const qty = Math.floor(Number(reqItem.qty) || 0);
    if (qty <= 0) continue;
    aggregated.set(reqItem.medicineId, (aggregated.get(reqItem.medicineId) || 0) + qty);
  }

  const computedItems: any[] = [];
  for (const [medicineId, qty] of aggregated.entries()) {
    const med = data.medicines.find((m: any) => m.id === medicineId);
    if (!med) continue;
    if (qty > med.stock) {
      res.status(400).json({ success: false, message: `Insufficient stock for ${med.name}. Available: ${med.stock}.` });
      return;
    }
    computedItems.push({
      medicineId: med.id,
      name: `${med.name} (${med.strength})`,
      price: med.price,
      qty,
      total: Number((med.price * qty).toFixed(2)),
    });
  }

  if (computedItems.length === 0) {
    res.status(400).json({ success: false, message: "No valid catalog items found." });
    return;
  }

  const subtotal = Number(computedItems.reduce((sum, i) => sum + i.total, 0).toFixed(2));
  const tax = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  computedItems.forEach((item) => {
    const medIdx = data.medicines.findIndex((m: any) => m.id === item.medicineId);
    if (medIdx >= 0) {
      data.medicines[medIdx].stock = Math.max(0, data.medicines[medIdx].stock - item.qty);
    }
  });

  const count = data.invoices.length + 1;
  const invoice = {
    id: "inv-" + crypto.randomBytes(4).toString("hex"),
    invoiceNumber: `INV-2026-${String(count).padStart(4, "0")}`,
    userId: req.user!.id,
    customerName: req.user!.name,
    customerPhone: req.user!.phone || "",
    date: formatOffsetDate(0),
    items: computedItems,
    subtotal,
    tax,
    discount: 0,
    total,
    status: "pending",
    paymentMethod: "Card",
    servedBy: "Patient Portal Checkout",
  };

  data.invoices.push(invoice);
  writeDb(data);

  const visibleInvoices =
    req.user!.role === "Admin" || req.user!.role === "Staff"
      ? data.invoices
      : data.invoices.filter((inv: any) => inv.userId === req.user!.id || inv.customerName === req.user!.name);

  res.json({ success: true, invoice, medicines: data.medicines, invoices: visibleInvoices });
});

app.post("/api/pharmacy/invoices/status", requireAuth, requireRoles("Admin", "Staff"), (req: AuthenticatedRequest, res) => {
  const { id, status } = req.body || {};
  const allowed = ["paid", "pending", "cancelled"];
  if (!allowed.includes(status)) {
    res.status(400).json({ success: false, message: "Invalid invoice status." });
    return;
  }
  const data = readDb();
  const idx = data.invoices.findIndex((inv: any) => inv.id === id);
  if (idx >= 0) {
    data.invoices[idx].status = status;
    writeDb(data);
    res.json({ success: true, invoice: data.invoices[idx], invoices: data.invoices });
  } else {
    res.status(404).json({ success: false, message: "Invoice not found." });
  }
});

app.post("/api/pharmacy/reset", requireAuth, requireRoles("Admin"), (_req: AuthenticatedRequest, res) => {
  const current = readDb();
  const resetState = {
    ...getDefaultSeedPayload(),
    users: current.users,
  };
  writeDb(resetState);
  res.json({
    success: true,
    medicines: resetState.medicines,
    prescriptions: resetState.prescriptions,
    invoices: resetState.invoices,
    users: resetState.users.map(sanitizeUser),
  });
});

// ======================== Gemini Prescription Extraction (Interactions API) ========================
app.post("/api/pharmacy/prescriptions/analyze", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { imageBase64, textContent } = req.body || {};

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      success: false,
      message: "Prescription analysis service is not configured yet. Check your Settings > Secrets panel for GEMINI_API_KEY.",
    });
    return;
  }

  try {
    const systemPrompt = `You are a clinical pharmacist OCR extractor.
Evaluate the uploaded prescription document or note and return structured JSON matching the requested schema.
Extract:
1. Patient name (empty string if unreadable).
2. Prescribing doctor name with title (empty string if unreadable).
3. Prescription date in YYYY-MM-DD format (default to ${formatOffsetDate(0)} if unreadable).
4. Prescribed medicines array with exact brand or generic name, concise dosage instructions, integer quantity (default 10 if unreadable), and confidence from 0.0 to 1.0.`;

    let input: any;
    if (imageBase64 && typeof imageBase64 === "string") {
      const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
      const base64Clean = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");

      input = [
        {
          type: "image",
          mime_type: mimeType,
          data: base64Clean,
        },
        {
          type: "text",
          text: "Extract the structured prescription details from this image.",
        },
      ];
    } else if (textContent && typeof textContent === "string" && textContent.trim()) {
      input = `Parse the following prescription note and extract structured details:\n"${textContent.trim().slice(0, 6000)}"`;
    } else {
      res.status(400).json({
        success: false,
        message: "Provide a prescription image or written note to analyze.",
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input,
      system_instruction: systemPrompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            customerName: { type: "string", description: "Patient name or empty string" },
            doctorName: { type: "string", description: "Prescribing doctor name or empty string" },
            date: { type: "string", description: "YYYY-MM-DD date" },
            medicines: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  medicineName: { type: "string" },
                  dosage: { type: "string" },
                  qty: { type: "integer" },
                  confidence: { type: "number" },
                },
                required: ["medicineName", "dosage", "qty"],
              },
            },
          },
          required: ["medicines"],
        },
      },
    });

    const outputText = interaction.output_text?.trim() || "{}";
    const parsedData = JSON.parse(outputText);

    const dbState = readDb();
    const inventory = dbState.medicines;

    if (Array.isArray(parsedData.medicines)) {
      parsedData.medicines = parsedData.medicines.map((extracted: any) => {
        const query = String(extracted.medicineName || "").toLowerCase();
        let bestMatchIdx = -1;

        inventory.forEach((item: any, idx: number) => {
          const name = item.name.toLowerCase();
          const generic = item.genericName.toLowerCase();
          if (query && (name.includes(query) || generic.includes(query) || query.includes(name) || query.includes(generic))) {
            bestMatchIdx = idx;
          }
        });

        const safeQty = Math.max(1, Math.floor(Number(extracted.qty) || 10));
        const safeConf = Math.min(1, Math.max(0, Number(extracted.confidence) || 0.85));

        if (bestMatchIdx >= 0) {
          return {
            ...extracted,
            qty: safeQty,
            confidence: safeConf,
            matchedInventoryId: inventory[bestMatchIdx].id,
            inventoryItem: inventory[bestMatchIdx],
          };
        }
        return { ...extracted, qty: safeQty, confidence: safeConf };
      });
    } else {
      parsedData.medicines = [];
    }

    res.json({ success: true, extracted: parsedData });
  } catch (err: any) {
    console.error("Prescription extraction error:", err);
    res.status(500).json({
      success: false,
      message: `Prescription extraction failed: ${err?.message || "Unexpected error"}`,
    });
  }
});

// ======================== Unknown API 404 Handler ========================
app.all("/api/*", (_req, res) => {
  res.status(404).json({ success: false, message: "API endpoint not found." });
});

// ======================== Vite Dev / Production Static Serving ========================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server is mounted as Express middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully started on port ${PORT}`);
  });
}

startServer();
