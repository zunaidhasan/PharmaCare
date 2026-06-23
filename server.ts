import express from "express";
import fs from "fs";
import path from "path";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const app = express();
const PORT = 3000;

// Setup body limit for uploaded image binary data

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use(cors());

// Resolve a robust data directory path. Try multiple candidates so the
// server works regardless of current working directory when launched.
function resolveDataFile() {
  const candidates = [
    path.join(process.cwd(), "data"),
    path.join(path.dirname(new URL(import.meta.url).pathname), "data"),
    path.join(process.cwd(), "src", "data"),
  ];

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) return path.join(dir, "pharmacy.json");
    } catch (e) {
      // ignore
    }
  }

  const fallback = path.join(process.cwd(), "data");
  if (!fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true });
  return path.join(fallback, "pharmacy.json");
}

const DB_FILE = resolveDataFile();
const DB_DIR = path.dirname(DB_FILE);

// Ensure DB directory and seed file exist
function initializeDatabase() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  // Check if database exists, if not seed it with realistic, comprehensive data
  if (!fs.existsSync(DB_FILE) || fs.readFileSync(DB_FILE, "utf-8").trim() === "") {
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
        expiryDate: "2027-11-15",
        shelfLocation: "Aisle A, Shelf 2",
        requiresPrescription: true,
        sideEffects: "Muscle pain, headache, nausea, mild dizziness"
      },
      {
        id: "med-2",
        name: "Amoxil",
        genericName: "Amoxicillin",
        category: "Antibiotics",
        strength: "5000mg", // We set stock low for demo
        form: "Capsule",
        stock: 12, // LOW STOCK ALERT
        minStock: 40,
        price: 0.85,
        expiryDate: "2026-08-10",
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
        expiryDate: "2027-02-28",
        shelfLocation: "Aisle C, Shelf 4",
        requiresPrescription: true,
        sideEffects: "Nausea, flatulence, abdominal pain, generic fatigue"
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
        expiryDate: "2026-07-02", // EXPIRING SOON! (Current time is June 2026)
        shelfLocation: "Aisle D, Shelf 1",
        requiresPrescription: false,
        sideEffects: "Rare: skin rash, liver strain (only on high overdose)"
      },
      {
        id: "med-5",
        name: "Ventolin HFA",
        genericName: "Albuterol",
        category: "Respiratory",
        strength: "90mcg",
        form: "Inhaler",
        stock: 8, // LOW STOCK ALERT
        minStock: 15,
        price: 18.50,
        expiryDate: "2028-01-20",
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
        expiryDate: "2027-09-05",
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
        expiryDate: "2026-06-25", // EXPIRING VERY SOON! (In 5 days!)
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
        expiryDate: "2027-05-18",
        shelfLocation: "Aisle A, Shelf 3",
        requiresPrescription: true,
        sideEffects: "Swelling of feet/ankles, fatigue, flushing"
      }
    ];

    const defaultPrescriptions = [
      {
        id: "pres-1",
        customerName: "Alice Jenkins",
        doctorName: "Dr. Sarah Henderson, MD",
        date: "2026-06-18",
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
        notes: "Verified signature matches registration base."
      },
      {
        id: "pres-2",
        customerName: "Robert Miller",
        doctorName: "Dr. James Carter",
        date: "2026-06-19",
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
        notes: "Uploaded via Customer Dashboard. Needs Pharmacist verification."
      }
    ];

    const defaultInvoices = [
      {
        id: "inv-1",
        invoiceNumber: "INV-2026-0001",
        customerName: "John Doe",
        customerPhone: "+1 (555) 321-7654",
        date: "2026-06-12",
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
        servedBy: "Pharmacist Emma Watson"
      },
      {
        id: "inv-2",
        invoiceNumber: "INV-2026-0002",
        customerName: "Alice Jenkins",
        customerPhone: "+1 (555) 789-5678",
        date: "2026-06-15",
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
        date: "2026-06-17",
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
        date: "2026-06-19",
        items: [
          { medicineId: "med-5", name: "Ventolin HFA (Albuterol)", price: 18.50, qty: 1, total: 18.50 }
        ],
        subtotal: 18.50,
        tax: 0.93,
        discount: 1.50,
        total: 17.93,
        status: "pending",
        paymentMethod: "Cash",
        servedBy: "Staff Mark Logan"
      }
    ];

    const initialData = {
      medicines: defaultMedicines,
      prescriptions: defaultPrescriptions,
      invoices: defaultInvoices
    };

    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), "utf-8");
    console.log("Database initialized and seeded successfully.");
  }
}

initializeDatabase();

// Helper to read data from JSON DB
function readDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);

    // Normalize legacy schema variants to the app's expected shape
    // Current app expects: { medicines: [], prescriptions: [], invoices: [] }
    let normalized = parsed;

    const looksLikeNew = parsed && (parsed.medicines || parsed.prescriptions || parsed.invoices);
    if (!looksLikeNew) {
      normalized = {
        medicines: [],
        prescriptions: [],
        invoices: [],
      };

      // Map `inventory` -> `medicines`
      if (Array.isArray(parsed.inventory)) {
        normalized.medicines = parsed.inventory.map((it: any) => ({
          id: it.sku || it.id || `med-${Math.random().toString(36).slice(2,8)}`,
          name: it.medicine_name || it.name || "Unknown",
          genericName: it.generic_name || "",
          category: it.category || "",
          strength: it.dosage || it.strength || "",
          form: it.form || "",
          stock: Number(it.stock_level || it.stock || 0),
          minStock: Number(it.reorder_point || it.minStock || 0),
          price: Number(it.unit_price || it.price || 0),
          expiryDate: it.expiry_date || it.expiryDate || "",
          shelfLocation: it.shelf || it.shelfLocation || "",
          requiresPrescription: Boolean(it.requires_prescription || it.requiresPrescription || false),
          sideEffects: it.sideEffects || it.side_effects || "",
        }));
      }

      // Map `prescriptions` if available (may already match)
      if (Array.isArray(parsed.prescriptions)) {
        normalized.prescriptions = parsed.prescriptions.map((p: any) => ({
          id: p.prescription_id || p.id || `pres-${Math.random().toString(36).slice(2,8)}`,
          customerName: p.customer_name || p.customer || p.customer_id || "",
          doctorName: p.doctor_name || p.doctor || "",
          date: p.uploaded_at || p.date || "",
          imageUrl: p.file_url || p.imageUrl || "",
          extractedDetails: p.extractedDetails || p.matched_inventory_skus || [],
          status: (p.status || p.status_text || "pending").toLowerCase(),
          notes: p.notes || "",
        }));
      }

      // Map `billing_transactions` -> `invoices`
      if (Array.isArray(parsed.billing_transactions)) {
        normalized.invoices = parsed.billing_transactions.map((inv: any) => ({
          id: inv.invoice_id || inv.id || `inv-${Math.random().toString(36).slice(2,8)}`,
          invoiceNumber: inv.invoice_number || inv.invoice_id || "",
          customerName: inv.customer_name || inv.customer || "",
          customerPhone: inv.customer_phone || inv.customerPhone || "",
          date: inv.timestamp || inv.date || "",
          items: (inv.items || []).map((it: any) => ({
            medicineId: it.sku || it.medicineId || "",
            name: it.name || it.medicine_name || "",
            price: Number(it.price_per_unit || it.price || 0),
            qty: Number(it.quantity || it.qty || 0),
            total: Number((it.price_per_unit || it.price || 0) * (it.quantity || it.qty || 0)),
          })),
          subtotal: Number(inv.subtotal || inv.sub_total || 0),
          tax: Number(inv.tax || 0),
          discount: Number((inv.discount_applied && inv.discount_applied.amount) || inv.discount || 0),
          total: Number(inv.total_amount || inv.total || 0),
          status: (inv.payment_status || inv.status || "pending").toLowerCase(),
          paymentMethod: inv.payment_method || inv.paymentMethod || "",
          servedBy: inv.operator_id || inv.servedBy || "",
        }));
      }

      // If normalization changed the structure, persist it back to disk to avoid repeated migrations
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(normalized, null, 2), "utf-8");
        console.log("Migrated legacy DB schema to normalized shape.");
      } catch (e) {
        console.error("Failed to persist normalized DB file:", e);
      }
    }

    return normalized;
  } catch (error) {
    console.error("Error reading database:", error);
    return { medicines: [], prescriptions: [], invoices: [] };
  }
}

// Helper to write data to JSON DB
function writeDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database:", error);
  }
}

// ======================== API Endpoints ========================

// Get Full State Data
app.get("/api/pharmacy/data", (req, res) => {
  const data = readDb();
  res.json(data);
});

// Update/Add Medicine
app.post("/api/pharmacy/medicines", (req, res) => {
  const data = readDb();
  const index = data.medicines.findIndex((m: any) => m.id === req.body.id);
  const updatedMed = req.body;

  if (index >= 0) {
    data.medicines[index] = { ...data.medicines[index], ...updatedMed };
  } else {
    // Generate a unique ID
    const nextId = "med-" + (Math.random().toString(36).substr(2, 9));
    updatedMed.id = nextId;
    data.medicines.push(updatedMed);
  }

  writeDb(data);
  res.json({ success: true, medicine: updatedMed, medicines: data.medicines });
});

// Delete Medicine
app.delete("/api/pharmacy/medicines/:id", (req, res) => {
  const data = readDb();
  const filtered = data.medicines.filter((m: any) => m.id !== req.params.id);
  data.medicines = filtered;
  writeDb(data);
  res.json({ success: true, medicines: data.medicines });
});

// Save a Prescription
app.post("/api/pharmacy/prescriptions", (req, res) => {
  const data = readDb();
  const newPrescription = req.body;
  if (!newPrescription.id) {
    newPrescription.id = "pres-" + (Math.random().toString(36).substr(2, 9));
  }
  
  // Try to push or update
  const index = data.prescriptions.findIndex((p: any) => p.id === newPrescription.id);
  if (index >= 0) {
    data.prescriptions[index] = { ...data.prescriptions[index], ...newPrescription };
  } else {
    data.prescriptions.push(newPrescription);
  }

  writeDb(data);
  res.json({ success: true, prescription: newPrescription, prescriptions: data.prescriptions });
});

// Handle incoming Order / Invoice and auto-deduct stock
app.post("/api/pharmacy/orders", (req, res) => {
  const data = readDb();
  const invoice = req.body;
  
  // Set ID and Invoice number if missing
  if (!invoice.id) {
    invoice.id = "inv-" + (Math.random().toString(36).substr(2, 9));
  }
  if (!invoice.invoiceNumber) {
    const count = data.invoices.length + 1;
    invoice.invoiceNumber = `INV-2026-${String(count).padStart(4, "0")}`;
  }

  // Deduct medicine stock if status is 'paid' or 'pending'
  invoice.items.forEach((item: any) => {
    const medIdx = data.medicines.findIndex((m: any) => m.id === item.medicineId);
    if (medIdx >= 0) {
      const currentStock = data.medicines[medIdx].stock;
      const deduction = Number(item.qty);
      // Reduce stock, but clamp to 0
      data.medicines[medIdx].stock = Math.max(0, currentStock - deduction);
    }
  });

  data.invoices.push(invoice);
  writeDb(data);

  res.json({ success: true, invoice, medicines: data.medicines, invoices: data.invoices });
});

// Update Invoice status (e.g., mark as Paid, Cancelled, etc.)
app.post("/api/pharmacy/invoices/status", (req, res) => {
  const { id, status } = req.body;
  const data = readDb();
  const idx = data.invoices.findIndex((inv: any) => inv.id === id);
  if (idx >= 0) {
    data.invoices[idx].status = status;
    writeDb(data);
    res.json({ success: true, invoice: data.invoices[idx], invoices: data.invoices });
  } else {
    res.status(404).json({ success: false, message: "Invoice not found" });
  }
});

// RESET database to seeded defaults
app.post("/api/pharmacy/reset", (req, res) => {
  if (fs.existsSync(DB_FILE)) {
    fs.unlinkSync(DB_FILE);
  }
  initializeDatabase();
  res.json({ success: true, ...readDb() });
});

// ======================== Gemini AI Prescription Extract Endpoint ========================
app.post("/api/pharmacy/prescriptions/analyze", async (req, res) => {
  const { imageBase64, textContent } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not defined.");
    return res.status(500).json({
      success: false,
      message: "Gemini API key is missing on the server. Please check your secrets panel.",
    });
  }

  try {
    let contents: any;
    let systemPrompt = `You are an expert digital pharmacist OCR extractor.
Evaluate the uploaded prescription document and extract details into a structured JSON schema.
Ensure to extract:
1. Patient's / Customer's name (or specify 'None' / leave empty if not readable).
2. Prescribing Doctor's name (with title, e.g. Dr. John Carter).
3. Prescription Date (format YYYY-MM-DD, default to current 2026-06-20 if unreadable).
4. List of prescribed medicines. For each medicine:
   - Identify the exact brand-name or generic formulation (e.g. Atorvastatin or Amoxicillin).
   - Carefully extract the dosage directions (e.g. "Take 1 tablet capsule three times a day").
   - Extract the quantity prescribed (integer value only: 10, 30, 60. If unreadable specify 10).
   - Set confidence level indicator (between 0.0 and 1.0) on how clear the text was.

Make your absolute best medical transcription estimate. Be detailed and highly professional.`;

    if (imageBase64) {
      // Base64 image payload handling
      // Base64 string may contain standard data URL header like "data:image/png;base64,"
      const base64Clean = imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, "");
      
      contents = {
        parts: [
          {
            inlineData: {
              data: base64Clean,
              mimeType: "image/png",
            },
          },
          {
            text: "Extract information from this prescription image. Be accurate and detailed.",
          },
        ],
      };
    } else if (textContent) {
      // Fallback for typing/uploading text-only instructions
      contents = `Please parse the following written/typed prescription instructions and extract medicines into structured properties:\n"${textContent}"`;
    } else {
      return res.status(400).json({
        success: false,
        message: "No prescription image or text content was provided to analyze.",
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            customerName: { type: Type.STRING, description: "Name of the patient, empty string if unknown" },
            doctorName: { type: Type.STRING, description: "Name of the medical doctor, empty string if unknown" },
            date: { type: Type.STRING, description: "Date on prescription YYYY-MM-DD" },
            medicines: {
              type: Type.ARRAY,
              description: "Extracted prescriptions",
              items: {
                type: Type.OBJECT,
                properties: {
                  medicineName: { type: Type.STRING, description: "Generic or brand name of medicine" },
                  dosage: { type: Type.STRING, description: "Instruction/dosage rule" },
                  qty: { type: Type.INTEGER, description: "Prescribed quantity" },
                  confidence: { type: Type.NUMBER, description: "Confidence decimal from 0 to 1" },
                },
                required: ["medicineName", "dosage", "qty"],
              },
            },
          },
          required: ["medicines"],
        },
      },
    });

    const outputText = response.text || "{}";
    const parsedData = JSON.parse(outputText);

    // Cross-reference extracted medicines with inventory to find closest matches
    const dbState = readDb();
    const inventory = dbState.medicines;

    if (parsedData.medicines && Array.isArray(parsedData.medicines)) {
      parsedData.medicines = parsedData.medicines.map((extracted: any) => {
        // Look for fuzzy matches across inventory names or generic names
        const query = extracted.medicineName.toLowerCase();
        
        let bestMatchIdx = -1;
        let score = 0;

        inventory.forEach((item: any, idx: number) => {
          const name = item.name.toLowerCase();
          const generic = item.genericName.toLowerCase();

          // Exact or starts-with match gets highest score
          if (name.includes(query) || generic.includes(query) || query.includes(name) || query.includes(generic)) {
            bestMatchIdx = idx;
          }
        });

        if (bestMatchIdx >= 0) {
          extracted.matchedInventoryId = inventory[bestMatchIdx].id;
          // Clean the name to matches the inventory item name for customer's clarity
          extracted.inventoryItem = inventory[bestMatchIdx];
        }

        return extracted;
      });
    }

    res.json({
      success: true,
      extracted: parsedData,
    });
  } catch (err: any) {
    console.error("Gemini OCR extraction failed:", err);
    res.status(500).json({
      success: false,
      message: `Gemini OCR Extraction failed error: ${err.message || err}`,
    });
  }
});


// =================================================================

// Vite Server middleware or Static Server hand-off
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server is mounted as Express middleware.");
  } else {
    // Production Assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully started on port ${PORT}`);
  });
}

startServer();
