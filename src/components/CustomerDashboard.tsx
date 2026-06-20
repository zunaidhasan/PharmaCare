import React, { useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, Filter, Upload, FileText, AlertCircle, ShoppingCart, 
  MapPin, Check, Plus, Minus, X, Cpu, Eye, CheckCircle2, RefreshCw 
} from "lucide-react";
import { Medicine, Prescription, ExtractedMedicine } from "../types";

interface CustomerDashboardProps {
  medicines: Medicine[];
  onUploadPrescription: (prescription: Prescription) => void;
  onPlaceSimulatedOrder: (items: any) => void;
  isSyncing: boolean;
}

export default function CustomerDashboard({
  medicines,
  onUploadPrescription,
  onPlaceSimulatedOrder,
  isSyncing
}: CustomerDashboardProps) {
  // Navigation tabs in Customer workspace
  const [activeTab, setActiveTab] = useState<"shop" | "ai-uploader">("shop");

  // Search & Filter state for shopping
  const [shopSearch, setShopSearch] = useState("");
  const [shopCategory, setShopCategory] = useState("All");

  // Shopping Cart state
  const [cart, setCart] = useState<{ [id: string]: { medicine: Medicine; qty: number } }>({});

  // File Upload State
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [ocrResult, setOcrResult] = useState<any | null>(null);

  // Text fallback state
  const [typedPrescription, setTypedPrescription] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter available medicines
  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      const matchSearch = 
        m.name.toLowerCase().includes(shopSearch.toLowerCase()) || 
        m.genericName.toLowerCase().includes(shopSearch.toLowerCase());
      const matchCat = shopCategory === "All" || m.category === shopCategory;
      return matchSearch && matchCat;
    });
  }, [medicines, shopSearch, shopCategory]);

  const categories = useMemo(() => {
    const list = new Set(medicines.map((m) => m.category));
    return ["All", ...Array.from(list)];
  }, [medicines]);

  // Cart operations
  const cartItemsArray = useMemo(() => {
    return Object.values(cart);
  }, [cart]);

  const cartTotalling = useMemo(() => {
    const subtotal = cartItemsArray.reduce((sum, item) => sum + item.medicine.price * item.qty, 0);
    const tax = Number((subtotal * 0.05).toFixed(2));
    const total = Number((subtotal + tax).toFixed(2));
    return { subtotal, tax, total };
  }, [cartItemsArray]);

  const handleAddToCart = (med: Medicine) => {
    if (med.stock <= 0) return;
    setCart((prev) => {
      const existing = prev[med.id];
      const currentQty = existing ? existing.qty : 0;
      if (currentQty >= med.stock) {
        alert("Cannot add more. Limit of available stock reached.");
        return prev;
      }
      return {
        ...prev,
        [med.id]: { medicine: med, qty: currentQty + 1 }
      };
    });
  };

  const handleUpdateCartQty = (id: string, delta: number) => {
    setCart((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      const nextQty = existing.qty + delta;
      
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }

      if (nextQty > existing.medicine.stock) {
        alert("Cannot exceed available store stock count.");
        return prev;
      }

      return {
        ...prev,
        [id]: { ...existing, qty: nextQty }
      };
    });
  };

  const handleClearCart = () => setCart({});

  const handleCheckoutCart = () => {
    if (cartItemsArray.length === 0) return;

    // Build items payload
    const items = cartItemsArray.map(item => ({
      medicineId: item.medicine.id,
      name: `${item.medicine.name} (${item.medicine.strength})`,
      price: item.medicine.price,
      qty: item.qty,
      total: item.medicine.price * item.qty
    }));

    onPlaceSimulatedOrder({
      customerName: "Alice Jenkins", // Pre-assigned sample user
      customerPhone: "+1 (555) 789-5678",
      items,
      subtotal: cartTotalling.subtotal,
      tax: cartTotalling.tax,
      discount: 0,
      total: cartTotalling.total,
      status: "pending", // customer orders are initially pending approval / verification by Staff
      paymentMethod: "Card" as const,
      servedBy: "Client Portal Checkout"
    });

    handleClearCart();
    alert("Simulated Order request submitted successfully! Pharmacists will fill and package it once approved on the Staff dashboard.");
  };

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFileAndAnalyze = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Format unsupported. Please drop a clinical prescription PNG/JPEG image.");
      return;
    }
    setUploadError("");
    setIsAnalyzing(true);
    setOcrResult(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64String = reader.result as string;
      try {
        const response = await fetch("/api/pharmacy/prescriptions/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64String }),
        });

        const data = await response.json();
        if (data.success) {
          setOcrResult(data.extracted);
        } else {
          setUploadError(data.message || "Failed to analyze prescription details.");
        }
      } catch (err: any) {
        console.error(err);
        setUploadError("Severe analysis mismatch. Confirm prompt server connection is active.");
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFileAndAnalyze(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFileAndAnalyze(e.target.files[0]);
    }
  };

  // Sandbox trigger simulation presets using textContent fallback
  const handleSimulateTextPreset = async (presetText: string) => {
    setUploadError("");
    setIsAnalyzing(true);
    setOcrResult(null);

    try {
      const response = await fetch("/api/pharmacy/prescriptions/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textContent: presetText }),
      });

      const data = await response.json();
      if (data.success) {
        setOcrResult(data.extracted);
        setTypedPrescription("");
      } else {
        setUploadError(data.message || "Failed to analyze clinical preset details.");
      }
    } catch (err: any) {
      console.error(err);
      setUploadError("Failed connection response. Attempt resetting server node.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Add all matched medicines from AI result to Cart in one click!
  const handleAddAllMatchedToCart = () => {
    if (!ocrResult || !ocrResult.medicines) return;
    
    let addedCount = 0;
    ocrResult.medicines.forEach((extracted: any) => {
      // Look up matched item in state
      if (extracted.matchedInventoryId) {
        const item = medicines.find(m => m.id === extracted.matchedInventoryId);
        if (item && item.stock > 0) {
          const qtyRequested = Number(extracted.qty) || 10;
          setCart(prev => {
            const nextQty = Math.min(item.stock, (prev[item.id]?.qty || 0) + qtyRequested);
            return {
              ...prev,
              [item.id]: { medicine: item, qty: nextQty }
            };
          });
          addedCount++;
        }
      }
    });

    if (addedCount > 0) {
      alert(`Synchronized: Added ${addedCount} matched Rx treatments to your checkout basket!`);
      setActiveTab("shop");
    } else {
      alert("No in-stock matched inventory items were available to add.");
    }
  };

  // Save prescription result officially to database
  const handleConfirmRxUpload = () => {
    if (!ocrResult) return;

    // Formulate a proper prescription record format
    const newRx: Prescription = {
      id: "pres-" + (Math.random().toString(36).substr(2, 9)),
      customerName: ocrResult.customerName || "Alice Jenkins",
      doctorName: ocrResult.doctorName || "Dr. Self Assigned Medical",
      date: ocrResult.date || new Date().toISOString().split("T")[0],
      extractedDetails: ocrResult.medicines.map((m: any) => ({
        medicineName: m.medicineName,
        dosage: m.dosage,
        qty: m.qty,
        confidence: m.confidence || 0.85,
        matchedInventoryId: m.matchedInventoryId
      })),
      status: "pending"
    };

    onUploadPrescription(newRx);
    setOcrResult(null);
    alert("Smart Validation Signature sent! A pharmacist will verify and authorize release of medications shortly.");
  };

  // Prescription simulation preset cards data
  const rxPresets = [
    {
      title: "Routine Cholesterol & Diabetes Note",
      descr: "Clinical orders for Lipitor and Glucophage (Metformin)",
      text: "REPLICA CLINICAL Rx LOT:\nPatient: ALICE JENKINS | Date: 2026-06-20\nPrescribed Treatment:\n1. LIPITOR 20MG - Take 1 tablet once daily before bed. Dispense quantity 30.\n2. GLUCOPHAGE 500MG - 1 tab twice daily with main meals. Qty 60.\nAuthorized signature: Dr. S. Henderson"
    },
    {
      title: "Pediatric Antibiotics Note",
      descr: "Short bacterial chest infection treatment (Amoxicillin)",
      text: "KIDS CLINIC Rx CASE:\nPatient name: ROBERT MILLER | Age 8\nDate: 2026-06-19\nTake AMOXICILLIN (Amoxil) 500mg CAPSULE once every 8 hours (three times daily) for 7 complete days.\nDispense count: 21 caps.\nDo not skip doses. Keep refrigerated."
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Navbar Tabs */}
      <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 shadow-lg max-w-sm">
        <button
          onClick={() => setActiveTab("shop")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition duration-200 cursor-pointer ${
            activeTab === "shop" 
              ? "bg-white/10 text-white border border-white/10 shadow-[0_2px_10px_rgba(255,255,255,0.05)]" 
              : "text-slate-400 hover:text-white"
          }`}
        >
          Browse Medicine Shop
        </button>
        <button
          onClick={() => setActiveTab("ai-uploader")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "ai-uploader" 
              ? "bg-white/10 text-white border border-white/10 shadow-[0_2px_10px_rgba(255,255,255,0.05)]" 
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>Upload Prescription (AI)</span>
        </button>
      </div>

      {activeTab === "shop" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main Shop Shelf Catalog - 8 Columns */}
          <section className="lg:col-span-8 space-y-4">
            
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div>
                <h3 className="font-extrabold text-white text-base">Consumer Drug Store</h3>
                <p className="text-xs text-slate-400">Order over-the-counter wellness products or submit Rx items for courier packaging</p>
              </div>

              {/* Filtering */}
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2 glass-input rounded-xl px-3 py-1.5 justify-self-stretch w-full sm:w-48 text-xs">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search medicine..."
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    className="bg-transparent outline-none text-white w-full placeholder-slate-400"
                  />
                </div>

                <div className="flex items-center gap-1 glass-input rounded-xl px-2.5 py-1.5 text-xs">
                  <Filter className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={shopCategory}
                    onChange={(e) => setShopCategory(e.target.value)}
                    className="bg-transparent text-white font-semibold outline-none cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat} className="bg-[#1e293b] text-white">{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* In Stock Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredMedicines.map((med) => {
                const isOutOfStock = med.stock <= 0;
                const requiresPrescription = med.requiresPrescription;
                
                return (
                  <div 
                    key={med.id}
                    className="glass-card glass-card-hover rounded-2xl overflow-hidden p-4 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          {med.category}
                        </span>
                        {requiresPrescription && (
                          <span className="text-[9px] px-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-350 font-extrabold rounded-md">
                            Rx Needed
                          </span>
                        )}
                      </div>

                      <h4 className="font-extrabold text-white text-sm">
                        {med.name} <span className="font-normal text-slate-400">({med.strength})</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 italic leading-tight">{med.genericName}</p>
                      
                      {med.sideEffects && (
                        <p className="text-[10px] text-slate-300 leading-normal line-clamp-2 pt-1 font-medium bg-white/5 p-1.5 rounded-lg border border-white/5">
                          Side Warnings: {med.sideEffects}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                      <div>
                        <span className="text-[9px] text-slate-400 block font-semibold uppercase">Pricing</span>
                        <span className="font-mono font-bold text-white text-sm">${med.price.toFixed(2)}</span>
                      </div>

                      <button
                        onClick={() => handleAddToCart(med)}
                        disabled={isOutOfStock}
                        className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors ${
                          isOutOfStock
                            ? "bg-white/5 text-slate-500 cursor-not-allowed"
                            : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20"
                        }`}
                      >
                        <Plus className="h-3 w-3 stroke-[3]" />
                        <span>{isOutOfStock ? "Sold Out" : "Add cart"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

          </section>

          {/* Checkout Basket Cart Widget - 4 Columns */}
          <section className="lg:col-span-4 glass-container p-5 rounded-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <ShoppingCart className="h-4 w-4 text-emerald-400" />
                Shopping Checkout Cart
              </h4>
              {cartItemsArray.length > 0 && (
                <button onClick={handleClearCart} className="text-slate-400 hover:text-rose-400 font-bold hover:underline">
                  Clear
                </button>
              )}
            </div>

            <div className="divide-y divide-white/5 max-h-72 overflow-y-auto pr-1">
              {cartItemsArray.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <p className="font-medium">Your basket is currently empty.</p>
                  <p className="text-[10px]">Add over-the-counter products or go to analytical Prescription to extract from Rx clinical note!</p>
                </div>
              ) : (
                cartItemsArray.map((item) => (
                  <div key={item.medicine.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                    <div className="grow">
                      <h5 className="font-bold text-white">{item.medicine.name}</h5>
                      <p className="text-[10px] text-slate-400">Unit: ${item.medicine.price.toFixed(2)}</p>
                      {item.medicine.requiresPrescription && (
                        <span className="inline-block text-[8px] font-black bg-rose-500/10 text-rose-300 border border-rose-500/20 px-1 rounded">
                          Requires Approved Rx
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 select-none">
                      <button 
                        onClick={() => handleUpdateCartQty(item.medicine.id, -1)}
                        className="p-1 border border-white/10 text-slate-300 rounded hover:bg-white/10"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <span className="font-mono font-bold text-white w-5 text-center">{item.qty}</span>
                      <button 
                        onClick={() => handleUpdateCartQty(item.medicine.id, 1)}
                        className="p-1 border border-white/10 text-slate-300 rounded hover:bg-white/10"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>

                    <span className="font-mono font-bold text-white w-16 text-right">${(item.medicine.price * item.qty).toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>

            {cartItemsArray.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-white/5">
                <div className="flex justify-between font-semibold text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono text-white">${cartTotalling.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-400">
                  <span>Sales Tax (5% VAT)</span>
                  <span className="font-mono text-white">${cartTotalling.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm border-t border-dashed border-white/10 pt-2 text-white">
                  <span>Calculated total</span>
                  <span className="font-mono text-emerald-400 text-base">${cartTotalling.total.toFixed(2)}</span>
                </div>

                <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-300 rounded-xl space-y-1 text-[10px]">
                  <p className="font-bold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Pending Pharmacist Authorization
                  </p>
                  <p className="font-medium text-slate-400">
                    If your basket includes Rx marked drugs, orders must first be approved by staff in the Admin or Staff console.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCheckoutCart}
                  className="w-full py-2.5 text-center font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
                >
                  Place Rx Delivery Order
                </button>
              </div>
            )}
          </section>

        </div>
      ) : (
        /* Full Smart AI Prescription Extraction Screen */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left panel uploader - 7 Columns */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="glass-card p-5 rounded-2xl space-y-4">
              <div>
                <h3 className="font-extrabold text-white text-sm tracking-tight flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-emerald-400" />
                  Clinical Prescription AI Transcriber
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">Upload prescription files to auto-extract dosages and match catalog options instantly</p>
              </div>

              {/* Drag n Drop upload pad */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center space-y-2 ${
                  isDragging 
                    ? "border-emerald-500 bg-emerald-500/5" 
                    : "border-white/10 hover:border-blue-500 bg-white/5 hover:bg-white/10"
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept="image/*"
                />
                
                <Upload className="h-8 w-8 text-slate-400 stroke-[1.5]" />
                <h4 className="font-bold text-xs text-slate-200">Drag &amp; Drop prescription image file here</h4>
                <p className="text-[10px] text-slate-400 font-medium">Supports PNG, JPEG up to 10MB. Or simply click to select local image.</p>
              </div>

              {uploadError && (
                <div className="p-3 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-xl flex items-center gap-2 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Simulation presets as a direct savior for testing */}
              <div className="space-y-2 pt-2">
                <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">No clinical prescription image? Trigger simulated note:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {rxPresets.map((preset, pIdx) => (
                    <button
                      type="button"
                      key={pIdx}
                      onClick={() => handleSimulateTextPreset(preset.text)}
                      className="p-3 text-left border border-white/10 hover:border-blue-500/30 bg-white/5 hover:bg-white/10 rounded-xl cursor-pointer transition-all space-y-1 group"
                    >
                      <h5 className="font-bold text-xs text-white flex items-center justify-between group-hover:text-blue-400">
                        <span>{preset.title}</span>
                        <Cpu className="w-3.5 h-3.5 text-blue-400 opacity-60" />
                      </h5>
                      <p className="text-[10px] text-slate-400 leading-normal font-medium">{preset.descr}</p>
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Custom Manual clinical note text entry option */}
            <div className="glass-card p-5 rounded-2xl space-y-3">
              <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">Or Paste typed prescription / medical note manually:</span>
              <textarea
                value={typedPrescription}
                onChange={(e) => setTypedPrescription(e.target.value)}
                placeholder="Doctor prescription write-up. E.g. Lipitor Atorvastatin 20mg daily, take 1 tab in morning, dispense 30 units."
                className="w-full text-xs glass-input p-2.5 h-16 rounded-xl focus:border-blue-500 resize-none font-medium placeholder-slate-400"
              />
              <button
                type="button"
                onClick={() => handleSimulateTextPreset(typedPrescription)}
                disabled={!typedPrescription.trim() || isAnalyzing}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <span>Process Typed Text Note</span>
              </button>
            </div>

          </div>

          {/* Right panel OCR result outputs & matched inventory drug binders - 5 Columns */}
          <div className="lg:col-span-12 xl:col-span-5 space-y-6">
            
            {/* Visualizer loader */}
            {isAnalyzing && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-8 rounded-2xl text-center space-y-4"
              >
                <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin mx-auto stroke-[2.5]" />
                <h4 className="font-bold text-xs text-white">Reviewing prescription document with Gemini AI...</h4>
                <p className="text-[10px] text-slate-400 font-medium max-w-sm mx-auto">
                  Gemini generates structured metadata, transcribes clinical guidelines, and matches Generic and Brand formulas against PharmaCare dynamic catalog indexes.
                </p>
              </motion.div>
            )}

            {/* Transcription OCR Result Output Card */}
            {ocrResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 rounded-2xl space-y-5"
              >
                
                {/* AI banner */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h4 className="font-extrabold text-white text-sm flex items-center gap-1">
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
                      Extracted Rx Data Sheet
                    </h4>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Transcribed successfully by Gemini AI</p>
                  </div>
                  
                  <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-300 px-2 py-0.5 border border-emerald-500/20 font-bold rounded">
                    Validated
                  </span>
                </div>

                {/* Patient properties mapped by smart OCR */}
                <div className="grid grid-cols-2 gap-3 bg-white/5 p-3 rounded-xl border border-white/10 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-400 font-extrabold block uppercase text-[9px]">Extracted Patient</span>
                    <span className="text-white font-bold">{ocrResult.customerName || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-extrabold block uppercase text-[9px]">Clinic / Doctor Signature</span>
                    <span className="text-white font-bold">{ocrResult.doctorName || "N/A"}</span>
                  </div>
                </div>

                {/* Array of recognized medicine rows */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">Recognized drug listings:</span>
                  
                  <div className="space-y-3">
                    {ocrResult.medicines.map((extracted: ExtractedMedicine, idx: number) => {
                      const hasInvMatch = !!extracted.matchedInventoryId;
                      
                      return (
                        <div key={idx} className="p-3 border border-white/10 rounded-xl bg-white/5 space-y-1 text-xs">
                          <div className="flex items-start justify-between">
                            <span className="font-extrabold text-blue-400">{extracted.medicineName}</span>
                            <span className="text-[9px] text-slate-400">Confidence: {Math.round(extracted.confidence * 100)}%</span>
                          </div>

                          <div className="text-[11px] font-medium text-slate-300">
                            <span className="font-bold text-slate-400">Direction Rule:</span> {extracted.dosage} | <span className="font-bold text-slate-400">Qty:</span> {extracted.qty} units
                          </div>

                          {/* Inventory Match Block */}
                          {hasInvMatch ? (
                            <div className="pt-2 border-t border-dashed border-white/10 mt-2 flex items-center justify-between text-[11px] text-emerald-400 font-bold">
                              <span>✓ Available: {extracted.medicineName} in Store Catalog</span>
                              <span className="text-emerald-400">In stock</span>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-dashed border-white/10 mt-2 text-[10px] text-rose-400 font-bold">
                              ⚠️ No in-stock exact name matches in local ledger.
                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Direct Basket Actions */}
                <div className="pt-4 border-t border-white/10 space-y-2">
                  <button
                    onClick={handleAddAllMatchedToCart}
                    className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Collect and matches in basket</span>
                  </button>

                  <button
                    onClick={handleConfirmRxUpload}
                    className="w-full py-2 text-center text-slate-400 hover:text-white hover:bg-white/5 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Save as Verified Prescriptions records
                  </button>
                </div>

              </motion.div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
