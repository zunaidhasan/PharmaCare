import React, { useState, useRef, useMemo } from "react";
import { motion } from "motion/react";
import {
  Search,
  Upload,
  Plus,
  Minus,
  ShoppingCart,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Medicine, Prescription, Invoice, ExtractedMedicine } from "../types";

export type CustomerSection = "catalog" | "upload" | "orders";

interface CustomerDashboardProps {
  section: CustomerSection;
  onChangeSection: (section: CustomerSection) => void;
  authToken: string;
  customerName: string;
  medicines: Medicine[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  isSyncing: boolean;
  onUploadPrescription: (rx: Prescription) => Promise<boolean>;
  onPlaceOrder: (items: { medicineId: string; qty: number }[]) => Promise<boolean>;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

export default function CustomerDashboard({
  section,
  onChangeSection,
  authToken,
  customerName,
  medicines,
  prescriptions,
  invoices,
  isSyncing,
  onUploadPrescription,
  onPlaceOrder,
  onNotify,
}: CustomerDashboardProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<Record<string, { medicine: Medicine; qty: number }>>({});

  // Prescription upload state
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [ocrResult, setOcrResult] = useState<any | null>(null);
  const [typedNote, setTypedNote] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const filteredMedicines = useMemo(() => {
    const q = search.toLowerCase();
    return medicines.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q);
      const matchCat = category === "All" || m.category === category;
      return matchSearch && matchCat;
    });
  }, [medicines, search, category]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const cartSummary = useMemo(() => {
    const subtotal = cartItems.reduce((sum, i) => sum + i.medicine.price * i.qty, 0);
    const tax = Number((subtotal * 0.05).toFixed(2));
    return { subtotal, tax, total: Number((subtotal + tax).toFixed(2)) };
  }, [cartItems]);

  const handleAddToCart = (med: Medicine) => {
    if (med.stock <= 0) return;
    setCart((prev) => {
      const existingQty = prev[med.id]?.qty || 0;
      if (existingQty >= med.stock) {
        onNotify(`Only ${med.stock} units of ${med.name} are available.`, "error");
        return prev;
      }
      return { ...prev, [med.id]: { medicine: med, qty: existingQty + 1 } };
    });
  };

  const handleAdjustCart = (id: string, delta: number) => {
    setCart((prev) => {
      const item = prev[id];
      if (!item) return prev;
      const next = item.qty + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      if (next > item.medicine.stock) {
        onNotify(`Cannot exceed stock limit of ${item.medicine.stock} units.`, "error");
        return prev;
      }
      return { ...prev, [id]: { ...item, qty: next } };
    });
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    const ok = await onPlaceOrder(
      cartItems.map((i) => ({ medicineId: i.medicine.id, qty: i.qty }))
    );
    if (ok) {
      setCart({});
      onChangeSection("orders");
    }
  };

  const analyzePayload = async (body: { imageBase64?: string; textContent?: string }) => {
    setUploadError("");
    setIsAnalyzing(true);
    setOcrResult(null);
    try {
      const res = await fetch("/api/pharmacy/prescriptions/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setUploadError(data.message || "Unable to analyze prescription.");
        return;
      }
      setOcrResult(data.extracted);
    } catch {
      setUploadError("Connection error while analyzing prescription.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload a PNG or JPEG image of your prescription.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Image is too large. Please upload a file under 10 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      analyzePayload({ imageBase64: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveExtractedRx = async () => {
    if (!ocrResult) return;
    const rx: Prescription = {
      id: "",
      customerName: ocrResult.customerName || customerName,
      doctorName: ocrResult.doctorName || "Not listed",
      date: ocrResult.date || new Date().toISOString().split("T")[0],
      extractedDetails: (ocrResult.medicines || []).map((m: any) => ({
        medicineName: m.medicineName,
        dosage: m.dosage,
        qty: m.qty,
        confidence: m.confidence || 0.85,
        matchedInventoryId: m.matchedInventoryId,
      })),
      status: "pending",
      notes: "Uploaded via patient portal.",
    };
    const ok = await onUploadPrescription(rx);
    if (ok) {
      setOcrResult(null);
      onChangeSection("orders");
    }
  };

  const handleAddMatchedToCart = () => {
    if (!ocrResult?.medicines) return;
    let added = 0;
    ocrResult.medicines.forEach((ext: any) => {
      if (!ext.matchedInventoryId) return;
      const med = medicines.find((m) => m.id === ext.matchedInventoryId);
      if (!med || med.stock <= 0) return;
      const qty = Math.min(med.stock, Math.max(1, Number(ext.qty) || 1));
      setCart((prev) => ({
        ...prev,
        [med.id]: { medicine: med, qty: Math.min(med.stock, (prev[med.id]?.qty || 0) + qty) },
      }));
      added++;
    });
    if (added > 0) {
      onNotify(`Added ${added} matched medicine(s) to your basket.`);
      onChangeSection("catalog");
    } else {
      onNotify("No matching in-stock medicines were found.", "error");
    }
  };

  const sampleNotes = [
    {
      title: "Cholesterol & Diabetes Prescription",
      desc: "Lipitor 20mg and Glucophage 500mg daily schedule",
      text: "Patient: " + customerName + " | Date: 2026-06-20\n1. Lipitor 20mg - Take 1 tablet once daily in the evening. Qty: 30.\n2. Glucophage 500mg - 1 tablet twice daily with meals. Qty: 60.\nDr. S. Henderson",
    },
    {
      title: "Short Antibiotic Course",
      desc: "Amoxicillin 500mg capsule regimen for 7 days",
      text: "Patient: " + customerName + " | Date: 2026-06-20\nAmoxil (Amoxicillin) 500mg capsules - Take 1 capsule every 8 hours for 7 days. Qty: 21.\nDr. J. Carter",
    },
  ];

  return (
    <div className="space-y-6">
      {/* CATALOG SECTION */}
      {section === "catalog" && (
        <>
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Medicine Catalog
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Browse available OTC and prescription items. Orders containing Rx drugs require pharmacist approval.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex items-center gap-2 px-3 py-2 bg-white border border-[#DCE4E8] rounded-lg flex-1 focus-within:border-[#0D6E64]">
                  <Search className="h-4 w-4 text-[#5C7077]" />
                  <input
                    type="text"
                    placeholder="Search brand or generic medicine..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="text-sm bg-transparent outline-none w-full text-[#0F1F24] placeholder-[#8A9AA3]"
                  />
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === "All" ? "All categories" : cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMedicines.map((med) => (
                  <article
                    key={med.id}
                    className="bg-white border border-[#DCE4E8] rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#5C7077]">
                        {med.category}
                        {med.requiresPrescription ? " · Rx required" : " · OTC"}
                      </p>
                      <h3 className="text-base font-semibold text-[#0F1F24]">
                        {med.name} <span className="font-normal text-[#5C7077]">{med.strength}</span>
                      </h3>
                      <p className="text-xs text-[#5C7077]">{med.genericName} · {med.form}</p>
                      {med.sideEffects && (
                        <p className="text-xs text-[#5C7077] pt-2 leading-relaxed line-clamp-2">
                          Precautions: {med.sideEffects}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-[#EBF0F2] flex items-center justify-between">
                      <span className="font-mono tabular-nums text-base font-bold text-[#0F1F24]">
                        ${med.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        disabled={med.stock <= 0}
                        onClick={() => handleAddToCart(med)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-[#0D6E64] bg-[#EDF6F5] hover:bg-[#DDEEEB] rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{med.stock <= 0 ? "Out of stock" : "Add to basket"}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Order Basket */}
            <aside className="lg:col-span-4 bg-white border border-[#DCE4E8] rounded-xl p-5 space-y-4 lg:sticky lg:top-22">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F1F24] inline-flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-[#0D6E64]" />
                  <span>Your Basket</span>
                </h2>
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart({})}
                    className="text-xs text-[#5C7077] hover:text-[#B91C1C] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#EBF0F2] max-h-72 overflow-y-auto">
                {cartItems.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#5C7077]">
                    Your basket is empty. Add items from the catalog or upload a prescription.
                  </p>
                ) : (
                  cartItems.map(({ medicine, qty }) => (
                    <div key={medicine.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#0F1F24] truncate">{medicine.name}</p>
                        <p className="text-xs text-[#5C7077] font-mono tabular-nums">
                          ${medicine.price.toFixed(2)}{medicine.requiresPrescription ? " · Rx" : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustCart(medicine.id, -1)}
                          className="p-1 border border-[#DCE4E8] rounded hover:bg-[#F7F9FA] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono tabular-nums text-xs">{qty}</span>
                        <button
                          type="button"
                          onClick={() => handleAdjustCart(medicine.id, 1)}
                          className="p-1 border border-[#DCE4E8] rounded hover:bg-[#F7F9FA] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cartItems.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-[#DCE4E8] text-sm">
                  <div className="flex justify-between text-[#5C7077]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${cartSummary.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C7077]">
                    <span>VAT (5%)</span>
                    <span className="font-mono tabular-nums">${cartSummary.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#0F1F24] pt-2 border-t border-[#DCE4E8]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums text-[#0D6E64]">${cartSummary.total.toFixed(2)}</span>
                  </div>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleCheckout}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    Submit Order Request
                  </button>
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {/* UPLOAD PRESCRIPTION SECTION */}
      {section === "upload" && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Upload Prescription
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Upload a photo or paste written instructions to extract medications and match them against live inventory
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? "border-[#0D6E64] bg-[#EDF6F5]"
                      : "border-[#DCE4E8] bg-[#F7F9FA] hover:border-[#0D6E64]/60"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleFile(e.target.files[0]);
                    }}
                  />
                  <Upload className="h-7 w-7 text-[#0D6E64] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#0F1F24]">
                    Drop a prescription image here, or click to browse
                  </p>
                  <p className="text-xs text-[#5C7077] mt-1">Supports PNG and JPEG files</p>
                </div>

                {uploadError && (
                  <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-[#5C7077]">Try a sample clinical note</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sampleNotes.map((note, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => analyzePayload({ textContent: note.text })}
                        className="p-3.5 text-left border border-[#DCE4E8] hover:border-[#0D6E64]/50 rounded-lg bg-white hover:bg-[#F7F9FA] transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#0F1F24]">{note.title}</p>
                        <p className="text-xs text-[#5C7077] mt-1">{note.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-3">
                <label className="block text-xs font-semibold text-[#0F1F24]">
                  Or paste typed prescription instructions
                </label>
                <textarea
                  value={typedNote}
                  onChange={(e) => setTypedNote(e.target.value)}
                  rows={3}
                  placeholder="e.g. Lipitor 20mg, 1 tablet nightly, dispense quantity 30."
                  className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg resize-none focus:outline-none focus:border-[#0D6E64]"
                />
                <button
                  type="button"
                  disabled={!typedNote.trim() || isAnalyzing}
                  onClick={() => analyzePayload({ textContent: typedNote })}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  Extract Details
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              {isAnalyzing && (
                <div className="bg-white border border-[#DCE4E8] rounded-xl p-8 text-center space-y-3">
                  <Loader2 className="h-6 w-6 text-[#0D6E64] animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-[#0F1F24]">Extracting prescription details...</p>
                  <p className="text-xs text-[#5C7077]">
                    Matching recognized medicines against current pharmacy stock.
                  </p>
                </div>
              )}

              {ocrResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-5"
                >
                  <div className="flex items-center gap-2 border-b border-[#DCE4E8] pb-3">
                    <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                    <h3 className="text-sm font-semibold text-[#0F1F24]">Extracted Prescription</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[#5C7077]">Patient</p>
                      <p className="font-semibold text-[#0F1F24]">{ocrResult.customerName || customerName}</p>
                    </div>
                    <div>
                      <p className="text-[#5C7077]">Prescriber</p>
                      <p className="font-semibold text-[#0F1F24]">{ocrResult.doctorName || "Not listed"}</p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#EBF0F2]">
                    {(ocrResult.medicines || []).map((m: ExtractedMedicine, idx: number) => (
                      <div key={idx} className="py-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#0F1F24]">{m.medicineName}</span>
                          <span className="font-mono tabular-nums text-[#5C7077]">
                            {Math.round((m.confidence || 0.9) * 100)}%
                          </span>
                        </div>
                        <p className="text-[#33474E]">
                          {m.dosage} · Qty {m.qty}
                        </p>
                        <p className={m.matchedInventoryId ? "text-[#15803D]" : "text-[#B45309]"}>
                          {m.matchedInventoryId ? "Matched in stock" : "Not directly matched in catalog"}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#DCE4E8]">
                    <button
                      type="button"
                      onClick={handleAddMatchedToCart}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg cursor-pointer"
                    >
                      Add Matched Items to Basket
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveExtractedRx}
                      className="w-full py-2 px-4 text-sm font-medium text-[#33474E] bg-white border border-[#DCE4E8] hover:bg-[#F7F9FA] rounded-lg cursor-pointer"
                    >
                      Submit for Pharmacist Verification
                    </button>
                  </div>
                </motion.div>
              )}

              {!isAnalyzing && !ocrResult && (
                <div className="bg-white border border-[#DCE4E8] rounded-xl p-8 text-center text-sm text-[#5C7077]">
                  Extracted medications, dosage instructions, and stock matches will appear here.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MY ORDERS & PRESCRIPTIONS */}
      {section === "orders" && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              My Orders &amp; Prescriptions
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Track verification status and past pharmacy requests
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[#DCE4E8]">
              <h2 className="text-sm font-semibold text-[#0F1F24]">
                Submitted Prescriptions ({prescriptions.length})
              </h2>
            </div>
            <div className="divide-y divide-[#EBF0F2]">
              {prescriptions.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#5C7077]">
                  You have not submitted any prescriptions yet.
                </p>
              ) : (
                prescriptions.map((rx) => (
                  <div key={rx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium text-[#0F1F24]">
                        {(rx.extractedDetails || []).map((d) => d.medicineName).join(", ") || "Submitted prescription"}
                      </p>
                      <p className="text-xs text-[#5C7077]">
                        {rx.doctorName || "Doctor not specified"} · <span className="font-mono">{rx.date}</span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize ${
                        rx.status === "verified" || rx.status === "filled" ? "text-[#15803D]" : rx.status === "rejected" ? "text-[#B91C1C]" : "text-[#B45309]"
                      }`}
                    >
                      {rx.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[#DCE4E8]">
              <h2 className="text-sm font-semibold text-[#0F1F24]">
                Order History ({invoices.length})
              </h2>
            </div>
            <div className="divide-y divide-[#EBF0F2]">
              {invoices.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#5C7077]">
                  No orders have been placed under your account yet.
                </p>
              ) : (
                [...invoices].reverse().map((inv) => (
                  <div key={inv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#0F1F24]">{inv.invoiceNumber}</p>
                      <p className="text-xs text-[#5C7077]">
                        {(inv.items || []).map((i) => `${i.name} ×${i.qty}`).join(" · ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono tabular-nums font-semibold text-[#0F1F24]">${inv.total.toFixed(2)}</p>
                      <p className="text-xs capitalize text-[#5C7077]">{inv.status} · {inv.date}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
