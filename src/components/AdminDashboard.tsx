import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Edit2, Trash2, AlertTriangle, TrendingUp, DollarSign, Package, 
  Layers, ShoppingBag, Eye, Calendar, MapPin, Check, X, Search, Filter 
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, 
  PieChart, Pie, Legend
} from "recharts";
import { Medicine, Prescription, Invoice, Role } from "../types";

interface AdminDashboardProps {
  medicines: Medicine[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  onAddOrUpdateMedicine: (med: Medicine) => void;
  onDeleteMedicine: (id: string) => void;
  onVerifyPrescription: (id: string, status: "verified" | "rejected") => void;
}

export default function AdminDashboard({
  medicines,
  prescriptions,
  invoices,
  onAddOrUpdateMedicine,
  onDeleteMedicine,
  onVerifyPrescription
}: AdminDashboardProps) {
  // Search & Filter state for catalog
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null);
  
  // Detailed Prescription Preview Modal
  const [previewPrescription, setPreviewPrescription] = useState<Prescription | null>(null);

  // Default Form values
  const [formName, setFormName] = useState("");
  const [formGeneric, setFormGeneric] = useState("");
  const [formCategory, setFormCategory] = useState("Pain Relief");
  const [formStrength, setFormStrength] = useState("");
  const [formForm, setFormForm] = useState("Tablet");
  const [formStock, setFormStock] = useState(100);
  const [formMinStock, setFormMinStock] = useState(20);
  const [formPrice, setFormPrice] = useState(1.0);
  const [formExpiry, setFormExpiry] = useState("2027-12-31");
  const [formShelf, setFormShelf] = useState("Aisle A, Shelf 1");
  const [formRequiresRx, setFormRequiresRx] = useState(false);
  const [formSideEffects, setFormSideEffects] = useState("");

  const openAddModal = () => {
    setSelectedMed(null);
    setFormName("");
    setFormGeneric("");
    setFormCategory("Pain Relief");
    setFormStrength("500mg");
    setFormForm("Tablet");
    setFormStock(100);
    setFormMinStock(20);
    setFormPrice(1.0);
    setFormExpiry("2027-12-31");
    setFormShelf("Aisle A, Shelf 1");
    setFormRequiresRx(false);
    setFormSideEffects("");
    setIsFormOpen(true);
  };

  const openEditModal = (med: Medicine) => {
    setSelectedMed(med);
    setFormName(med.name);
    setFormGeneric(med.genericName);
    setFormCategory(med.category);
    setFormStrength(med.strength);
    setFormForm(med.form);
    setFormStock(med.stock);
    setFormMinStock(med.minStock);
    setFormPrice(med.price);
    setFormExpiry(med.expiryDate);
    setFormShelf(med.shelfLocation);
    setFormRequiresRx(med.requiresPrescription);
    setFormSideEffects(med.sideEffects || "");
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formGeneric || !formPrice) return;

    const partialMed: Medicine = {
      id: selectedMed?.id || "",
      name: formName,
      genericName: formGeneric,
      category: formCategory,
      strength: formStrength,
      form: formForm,
      stock: Number(formStock),
      minStock: Number(formMinStock),
      price: Number(formPrice),
      expiryDate: formExpiry,
      shelfLocation: formShelf,
      requiresPrescription: formRequiresRx,
      sideEffects: formSideEffects
    };

    onAddOrUpdateMedicine(partialMed);
    setIsFormOpen(false);
  };

  // Quick action: restock item
  const handleQuickRestock = (med: Medicine) => {
    onAddOrUpdateMedicine({
      ...med,
      stock: med.stock + 100
    });
  };

  // Quick action: apply clearance discount for near expiry
  const handleApplyDiscount = (med: Medicine) => {
    onAddOrUpdateMedicine({
      ...med,
      price: Number((med.price * 0.6).toFixed(2)) // 40% off
    });
  };

  // Calculations
  const categories = useMemo(() => {
    const list = new Set(medicines.map((m) => m.category));
    return ["All", ...Array.from(list)];
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      const matchSearch = 
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.genericName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === "All" || m.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [medicines, searchTerm, selectedCategory]);

  const lowStockItems = useMemo(() => {
    return medicines.filter((m) => m.stock <= m.minStock);
  }, [medicines]);

  const expiringSoonItems = useMemo(() => {
    const today = new Date("2026-06-20");
    return medicines.filter((m) => {
      const exp = new Date(m.expiryDate);
      const diffTime = exp.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= 45; // Expiring in next 45 days
    });
  }, [medicines]);

  // Statistics Computations
  const stats = useMemo(() => {
    const paidInvoices = invoices.filter((inv) => inv.status === "paid");
    const totalRevenues = paidInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const orderCount = invoices.length;
    
    // Revenue history by date
    const salesGroup: { [date: string]: number } = {};
    paidInvoices.forEach((inv) => {
      salesGroup[inv.date] = (salesGroup[inv.date] || 0) + inv.total;
    });
    const salesChartData = Object.keys(salesGroup).sort().map((date) => ({
      date: date.substring(5), // Short date MM-DD
      revenue: parseFloat(salesGroup[date].toFixed(2))
    }));

    // Category count distribution
    const catGroup: { [cat: string]: number } = {};
    medicines.forEach((m) => {
      catGroup[m.category] = (catGroup[m.category] || 0) + 1;
    });
    const categoryChartData = Object.keys(catGroup).map((cat) => ({
      name: cat,
      value: catGroup[cat]
    }));

    return {
      totalRevenues,
      orderCount,
      salesChartData: salesChartData.length > 0 ? salesChartData : [{ date: "Current", revenue: 0 }],
      categoryChartData
    };
  }, [invoices, medicines]);

  const COLORS = ["#0ea5e9", "#10b981", "#6366f1", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"];

  return (
    <div className="space-y-6">
      
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="glass-container p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-300">
            <DollarSign className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Revenue</p>
            <h3 className="text-2xl font-bold text-white">${stats.totalRevenues.toFixed(2)}</h3>
            <span className="text-xs text-slate-400">Paid Invoice Balance</span>
          </div>
        </div>

        <div className="glass-container p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 rounded-xl text-rose-300">
            <AlertTriangle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Low Stock Alerts</p>
            <h3 className="text-2xl font-bold text-white">{lowStockItems.length}</h3>
            <span className="text-xs text-rose-350 font-medium">Needs Attention</span>
          </div>
        </div>

        <div className="glass-container p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-300">
            <Calendar className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Lots Expiring Near-term</p>
            <h3 className="text-2xl font-bold text-white">{expiringSoonItems.length}</h3>
            <span className="text-xs text-amber-300 font-medium">{`< 45 Days remaining`}</span>
          </div>
        </div>

        <div className="glass-container p-5 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-300">
            <ShoppingBag className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Sales Tickets</p>
            <h3 className="text-2xl font-bold text-white">{stats.orderCount}</h3>
            <span className="text-xs text-slate-400">Transactions stored</span>
          </div>
        </div>

      </div>

      {/* Analytics Charts & Watchlists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recharts Analytics */}
        <div className="glass-card p-5 rounded-2xl space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              Store Sales Performance (Invoices)
            </h4>
            <span className="text-xs font-mono text-slate-400">Live UTC Stream</span>
          </div>
          <div className="h-64 text-xs font-sans">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.salesChartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#1e293b", borderColor: "#475569", borderRadius: "12px", color: "white" }}
                  formatter={(value) => [`$${value}`, 'Revenue']} 
                />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Medicines category distribution */}
        <div className="glass-card p-5 rounded-2xl space-y-4 flex flex-col justify-between">
          <h4 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-indigo-400" />
            Inventory Class Category Share
          </h4>
          <div className="h-48 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categoryChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {stats.categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#1e293b", borderColor: "#475569", borderRadius: "12px", color: "white" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend helper */}
          <div className="flex flex-wrap gap-x-2 gap-y-1 justify-center text-[11px] font-medium text-slate-300">
            {stats.categoryChartData.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span>{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Critical Operational Watchlists & Low Stock / Expiry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Low Stock Watchlist */}
        <div className="glass-container p-5 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 animate-pulse" />
              Low Stock Alerts watchlist ({lowStockItems.length})
            </h4>
          </div>

          <div className="divide-y divide-white/5 max-h-60 overflow-y-auto pr-1">
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">✓ All inventory stocks are in safe margins</p>
            ) : (
              lowStockItems.map((med) => (
                <div key={med.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <h5 className="text-xs font-bold text-white">{med.name} <span className="font-normal text-slate-400">({med.strength})</span></h5>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Current Stock: <span className="text-rose-350 font-semibold">{med.stock}</span> / Min Safety: {med.minStock} Units
                    </p>
                  </div>
                  <button
                    onClick={() => handleQuickRestock(med)}
                    className="px-2.5 py-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
                  >
                    +100 Restock
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Expiry Alert Tracker */}
        <div className="glass-container p-5 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-white text-sm tracking-tight flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-amber-400" />
              Lot Expiry Alert Board ({expiringSoonItems.length})
            </h4>
          </div>

          <div className="divide-y divide-white/5 max-h-60 overflow-y-auto pr-1">
            {expiringSoonItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">✓ No medicine lots expiring soon.</p>
            ) : (
              expiringSoonItems.map((med) => (
                <div key={med.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <h5 className="text-xs font-bold text-white">{med.name} <span className="font-normal text-slate-400">({med.expiryDate})</span></h5>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Current Price: <span className="text-slate-200 font-semibold">${med.price.toFixed(2)}</span> / Unit
                    </p>
                  </div>
                  <button
                    onClick={() => handleApplyDiscount(med)}
                    className="px-2.5 py-1 text-[10px] font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/30 rounded-lg transition-colors cursor-pointer"
                  >
                    40% Discount Promo
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Main Stock Inventory Catalog Grid */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        
        {/* Controls and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div>
            <h3 className="font-extrabold text-white text-base" id="inventory-heading">Medicine Stock Ledger</h3>
            <p className="text-xs text-slate-400 font-medium">Add, update, or remove pharmaceutical commodities</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 glass-input rounded-xl px-3 py-1.5 w-full sm:w-64">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search generic or brand..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="text-xs text-white placeholder-slate-400 bg-transparent outline-hidden w-full"
              />
            </div>

            <div className="flex items-center gap-1 glass-input rounded-xl px-2 py-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs bg-transparent text-white outline-hidden font-semibold cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#1e293b] text-white">{cat}</option>
                ))}
              </select>
            </div>

            <button
              onClick={openAddModal}
              id="add-medicine-btn"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New Medicine</span>
            </button>
          </div>
        </div>

        {/* Catalog Table */}
        <div className="overflow-x-auto border border-white/10 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="p-3">Medicine Detail / Brand</th>
                <th className="p-3">Generic Formulation</th>
                <th className="p-3">Category</th>
                <th className="p-3">Stock Count</th>
                <th className="p-3">Unit Price</th>
                <th className="p-3">Expiry / Lot Date</th>
                <th className="p-3">Loc. Shelf</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {filteredMedicines.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs font-medium">
                    No matching medicines found in catalog database.
                  </td>
                </tr>
              ) : (
                filteredMedicines.map((med) => {
                  const isLow = med.stock <= med.minStock;
                  return (
                    <tr key={med.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-white text-sm">{med.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/25">
                            {med.strength}
                          </span>
                          {med.requiresPrescription && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md font-extrabold bg-rose-500/15 text-rose-350 border border-rose-500/25">
                              Rx Required
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium tracking-tight">Form: {med.form}</span>
                      </td>
                      <td className="p-3 text-slate-350 font-medium italic">{med.genericName}</td>
                      <td className="p-3 text-slate-300">{med.category}</td>
                      <td className="p-3">
                        <span className={`font-bold ${isLow ? "text-rose-350 bg-rose-500/15 px-1.5 py-0.5 rounded-md border border-rose-500/30 animate-pulse" : "text-slate-200"}`}>
                          {med.stock}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-medium">Min guard: {med.minStock}</span>
                      </td>
                      <td className="p-3 font-semibold text-white font-mono">${med.price.toFixed(2)}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-400">{med.expiryDate}</td>
                      <td className="p-3 text-slate-300 font-mono text-[11px]">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-450" />
                          <span>{med.shelfLocation}</span>
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(med)}
                            className="p-1.5 text-slate-400 hover:text-blue-300 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteMedicine(med.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-350 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                            title="Delete Stock"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </section>

      {/* Customer uploaded Rx verifying board */}
      <section className="glass-container rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-extrabold text-white text-base">Prescriptions Verification Terminal</h3>
          <p className="text-xs text-slate-400">Approve patient prescriptions in order to filled prescription medicines securely</p>
        </div>

        <div className="divide-y divide-white/5">
          {prescriptions.filter((p) => p.status === "pending").length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">✓ Zero pending prescription validations queued.</p>
          ) : (
            prescriptions.filter((p) => p.status === "pending").map((rx) => (
              <div key={rx.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h5 className="text-xs font-bold text-white">Patient: {rx.customerName}</h5>
                    <span className="text-[10px] px-1.5 py-0.5 font-bold rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      Awaiting Check
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Received: {rx.date} | Matches found for {rx.extractedDetails.length} drugs.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rx.extractedDetails.map((det, dIdx) => (
                      <span key={dIdx} className="text-[10px] bg-white/5 text-slate-300 border border-white/5 px-2 py-0.5 rounded-md font-semibold">
                        {det.medicineName} ({det.dosage})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewPrescription(rx)}
                    className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg cursor-pointer transition-colors"
                  >
                    <Eye className="h-3 w-3" />
                    <span>Compare Rx &amp; Validate</span>
                  </button>
                  <button
                    onClick={() => onVerifyPrescription(rx.id, "verified")}
                    className="p-1.5 text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg cursor-pointer transition-colors"
                    title="Quick approve"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                  </button>
                  <button
                    onClick={() => onVerifyPrescription(rx.id, "rejected")}
                    className="p-1.5 text-rose-350 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg cursor-pointer transition-colors"
                    title="Reject Prescription"
                  >
                    <X className="h-4 w-4 stroke-[3]" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* CRUD Add/Edit Medicine Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-w-lg w-full max-h-[90vh] flex flex-col"
            >
              
              <div className="bg-white/5 px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <h4 className="font-bold text-white text-sm">
                  {selectedMed ? `Modify ${selectedMed.name} details` : "Register New Trade Medicine"}
                </h4>
                <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-white">
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Brand Name / Label</label>
                    <input 
                      type="text" 
                      value={formName} 
                      onChange={(e) => setFormName(e.target.value)} 
                      placeholder="e.g. Lipitor"
                      className="w-full glass-input p-2 rounded-lg text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Generic Scientific Formula</label>
                    <input 
                      type="text" 
                      value={formGeneric} 
                      onChange={(e) => setFormGeneric(e.target.value)} 
                      placeholder="e.g. Atorvastatin"
                      className="w-full glass-input p-2 rounded-lg text-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Therapeutic Class</label>
                    <select 
                      value={formCategory} 
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-white cursor-pointer"
                    >
                      <option value="Pain Relief" className="bg-[#1e293b] text-white">Pain Relief</option>
                      <option value="Antibiotics" className="bg-[#1e293b] text-white">Antibiotics</option>
                      <option value="Cardiovascular" className="bg-[#1e293b] text-white">Cardiovascular</option>
                      <option value="Diabetes" className="bg-[#1e293b] text-white">Diabetes</option>
                      <option value="Antihistamine" className="bg-[#1e293b] text-white">Antihistamine</option>
                      <option value="Gastrointestinal" className="bg-[#1e293b] text-white">Gastrointestinal</option>
                      <option value="Respiratory" className="bg-[#1e293b] text-white">Respiratory</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Strength</label>
                    <input 
                      type="text" 
                      value={formStrength} 
                      onChange={(e) => setFormStrength(e.target.value)} 
                      placeholder="e.g. 20mg or 100ml"
                      className="w-full glass-input p-2 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Form</label>
                    <select
                      value={formForm}
                      onChange={(e) => setFormForm(e.target.value)}
                      className="w-full glass-input p-2 rounded-lg text-white cursor-pointer"
                    >
                      <option value="Tablet" className="bg-[#1e293b] text-white">Tablet</option>
                      <option value="Capsule" className="bg-[#1e293b] text-white">Capsule</option>
                      <option value="Inhaler" className="bg-[#1e293b] text-white">Inhaler</option>
                      <option value="Syrup" className="bg-[#1e293b] text-white">Syrup</option>
                      <option value="Injection" className="bg-[#1e293b] text-white">Injection</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Available Stock</label>
                    <input 
                      type="number" 
                      value={formStock} 
                      onChange={(e) => setFormStock(Number(e.target.value))} 
                      className="w-full glass-input p-2 rounded-lg text-white"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Safety Cap (Min)</label>
                    <input 
                      type="number" 
                      value={formMinStock} 
                      onChange={(e) => setFormMinStock(Number(e.target.value))} 
                      className="w-full glass-input p-2 rounded-lg text-white"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Retail Unit Price ($)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={formPrice} 
                      onChange={(e) => setFormPrice(Number(e.target.value))} 
                      className="w-full glass-input p-2 rounded-lg text-white"
                      min="0.01"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Lot Expiration Date</label>
                    <input 
                      type="date" 
                      value={formExpiry} 
                      onChange={(e) => setFormExpiry(e.target.value)} 
                      className="w-full glass-input p-2 rounded-lg text-white cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Shelf Bin Location</label>
                    <input 
                      type="text" 
                      value={formShelf} 
                      onChange={(e) => setFormShelf(e.target.value)} 
                      className="w-full glass-input p-2 rounded-lg text-white"
                      placeholder="e.g. Shelf A-3"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 py-1 select-none">
                  <input
                    type="checkbox"
                    id="requiresRx"
                    checked={formRequiresRx}
                    onChange={(e) => setFormRequiresRx(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-[#0f172a] text-blue-500 focus:ring-0 cursor-pointer"
                  />
                  <label htmlFor="requiresRx" className="font-bold text-slate-200 cursor-pointer">
                    Requires medical prescription verification (Rx)
                  </label>
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Associated Side Effects / Warnings</label>
                  <textarea
                    value={formSideEffects}
                    onChange={(e) => setFormSideEffects(e.target.value)}
                    placeholder="Describe any minor side effects or patient precautions..."
                    className="w-full glass-input p-2 h-16 resize-none rounded-lg focus:border-blue-500 placeholder-slate-400"
                  />
                </div>

                <div className="pt-4 border-t border-white/5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 border border-white/10 text-slate-300 hover:bg-white/10 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-white bg-gradient-to-r from-emerald-600 to-teal-605 hover:from-emerald-500 hover:to-teal-505 font-bold rounded-lg transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Prescription Comprehensive Comparative Validation Modal */}
      <AnimatePresence>
        {previewPrescription && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-w-2xl w-full max-h-[85vh] flex flex-col"
            >
              <div className="bg-white/5 px-6 py-4 border-b border-white/10 flex items-center justify-between text-white">
                <div>
                  <h4 className="font-bold text-white text-sm">Medical Prescription Validation Terminal</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Verify extracted instructions against active catalog codes</p>
                </div>
                <button onClick={() => setPreviewPrescription(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-white">
                
                {/* Meta details */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                  <div>
                    <span className="text-slate-450 font-medium block text-[9px] uppercase">Patient Name:</span>
                    <p className="font-bold text-white">{previewPrescription.customerName}</p>
                  </div>
                  <div>
                    <span className="text-slate-455 font-medium block text-[9px] uppercase">Doctor / Clinic:</span>
                    <p className="font-bold text-white">{previewPrescription.doctorName || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-slate-450 font-medium block text-[9px] uppercase">Recorded Date:</span>
                    <p className="font-bold text-white">{previewPrescription.date}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h5 className="font-bold text-white text-xs">AI Extracted Items vs Inventory Stock Match</h5>
                  
                  <div className="space-y-3">
                    {previewPrescription.extractedDetails.map((extractedMed, idx) => {
                      // Match the item
                      const matchedItem = medicines.find(m => m.id === extractedMed.matchedInventoryId);
                      
                      return (
                        <div key={idx} className="p-3 border border-white/10 bg-white/5 rounded-xl space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <span className="text-slate-400 font-bold block text-[9px] uppercase">AI Extracted Code</span>
                              <span className="text-[13px] font-extrabold text-blue-400">{extractedMed.medicineName}</span>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white/10 text-slate-350">
                              Confidence: {Math.round(extractedMed.confidence * 100)}%
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/5 p-2 rounded-lg border border-white/5">
                            <div>
                              <span className="text-slate-400 font-medium block text-[9px]">Dosage Instructions</span>
                              <p className="font-semibold text-slate-200">{extractedMed.dosage}</p>
                            </div>
                            <div>
                              <span className="text-slate-400 font-medium block text-[9px]">Quantity Prescribed</span>
                              <p className="font-semibold text-slate-200">{extractedMed.qty} units</p>
                            </div>
                          </div>

                          {/* Inventory Status Match */}
                          {matchedItem ? (
                            <div className="flex items-center justify-between border-t border-dashed border-white/10 pt-2 text-[11px]">
                              <span className="font-bold text-emerald-450 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                                Inventory Match: {matchedItem.name} ({matchedItem.strength})
                              </span>
                              <span className="text-slate-400 font-mono">
                                Stock: <span className="font-bold text-slate-200">{matchedItem.stock}</span> Units | Price: <span className="font-medium text-slate-200">${matchedItem.price.toFixed(2)}</span>
                              </span>
                            </div>
                          ) : (
                            <div className="border-t border-dashed border-white/10 pt-2 text-[11px]">
                              <span className="text-rose-400 font-medium">⚠️ No exact active inventory match found. Might require ordering generic fallback.</span>
                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                </div>

                {previewPrescription.notes && (
                  <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-300">
                    <span className="text-[10px] font-bold uppercase tracking-wider block">Validation Notes</span>
                    <p className="text-[11px] text-slate-300 italic mt-0.5">{previewPrescription.notes}</p>
                  </div>
                )}

              </div>

              <div className="p-4 border-t border-white/10 bg-white/5 flex justify-end gap-2 text-xs">
                <button
                  onClick={() => setPreviewPrescription(null)}
                  className="px-4 py-2 border border-white/10 text-slate-300 bg-white/5 font-bold rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    onVerifyPrescription(previewPrescription.id, "rejected");
                    setPreviewPrescription(null);
                  }}
                  className="px-4 py-2 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-350 font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Reject &amp; Cancel
                </button>
                <button
                  onClick={() => {
                    onVerifyPrescription(previewPrescription.id, "verified");
                    setPreviewPrescription(null);
                  }}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Verify Signature &amp; Approve Rx
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
