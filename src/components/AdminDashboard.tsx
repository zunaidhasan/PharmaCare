import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  Check,
  X,
  Search,
  MapPin,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import { AuthUser, Medicine, Prescription, Invoice, Role } from "../types";
import ConfirmDialog from "./ConfirmDialog";

export type AdminSection = "overview" | "inventory" | "prescriptions" | "team" | "settings";

interface AdminDashboardProps {
  section: AdminSection;
  onChangeSection: (section: AdminSection) => void;
  medicines: Medicine[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  users: AuthUser[];
  currentUserId: string;
  isSyncing: boolean;
  onAddOrUpdateMedicine: (med: Medicine) => void;
  onDeleteMedicine: (id: string) => void;
  onVerifyPrescription: (id: string, status: "verified" | "rejected" | "filled") => void;
  onCreateUser: (payload: { name: string; email: string; password: string; role: Role; phone: string }) => Promise<string | null>;
  onDeleteUser: (id: string) => void;
  onResetDatabase: () => void;
}

export default function AdminDashboard({
  section,
  onChangeSection,
  medicines,
  prescriptions,
  invoices,
  users,
  currentUserId,
  isSyncing,
  onAddOrUpdateMedicine,
  onDeleteMedicine,
  onVerifyPrescription,
  onCreateUser,
  onDeleteUser,
  onResetDatabase,
}: AdminDashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Medicine modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null);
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

  // Rx Preview modal
  const [previewPrescription, setPreviewPrescription] = useState<Prescription | null>(null);

  // Confirm dialogs
  const [deleteTargetMed, setDeleteTargetMed] = useState<Medicine | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<AuthUser | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Create team account form
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<Role>(Role.Staff);
  const [teamError, setTeamError] = useState("");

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

  const handleSubmitMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formGeneric.trim() || !formPrice) return;
    onAddOrUpdateMedicine({
      id: selectedMed?.id || "",
      name: formName.trim(),
      genericName: formGeneric.trim(),
      category: formCategory,
      strength: formStrength.trim(),
      form: formForm,
      stock: Number(formStock),
      minStock: Number(formMinStock),
      price: Number(formPrice),
      expiryDate: formExpiry,
      shelfLocation: formShelf.trim(),
      requiresPrescription: formRequiresRx,
      sideEffects: formSideEffects.trim(),
    });
    setIsFormOpen(false);
  };

  const handleCreateTeamAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError("");
    const err = await onCreateUser({
      name: newUserName,
      email: newUserEmail,
      phone: newUserPhone,
      password: newUserPassword,
      role: newUserRole,
    });
    if (err) {
      setTeamError(err);
    } else {
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPhone("");
      setNewUserPassword("");
      setNewUserRole(Role.Staff);
    }
  };

  const categories = useMemo(() => {
    return ["All", ...Array.from(new Set(medicines.map((m) => m.category)))];
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return medicines.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q);
      const matchCat = selectedCategory === "All" || m.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [medicines, searchTerm, selectedCategory]);

  const lowStockItems = useMemo(() => {
    return medicines.filter((m) => m.stock <= m.minStock);
  }, [medicines]);

  const expiringSoonItems = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return medicines
      .map((m) => {
        const exp = new Date(m.expiryDate);
        const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return { med: m, diffDays };
      })
      .filter(({ diffDays }) => Number.isFinite(diffDays) && diffDays <= 45)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [medicines]);

  const pendingPrescriptions = useMemo(
    () => prescriptions.filter((p) => p.status === "pending"),
    [prescriptions]
  );

  const stats = useMemo(() => {
    const paidInvoices = invoices.filter((inv) => inv.status === "paid");
    const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.total, 0);

    const salesGroup: Record<string, number> = {};
    paidInvoices.forEach((inv) => {
      salesGroup[inv.date] = (salesGroup[inv.date] || 0) + inv.total;
    });
    const salesChartData = Object.keys(salesGroup)
      .sort()
      .map((date) => ({
        date: date.slice(5),
        revenue: parseFloat(salesGroup[date].toFixed(2)),
      }));

    const catGroup: Record<string, number> = {};
    medicines.forEach((m) => {
      catGroup[m.category] = (catGroup[m.category] || 0) + m.stock;
    });
    const categoryChartData = Object.keys(catGroup).map((cat) => ({
      name: cat.length > 12 ? cat.slice(0, 11) + "…" : cat,
      fullName: cat,
      units: catGroup[cat],
    }));

    return {
      totalRevenue,
      orderCount: invoices.length,
      salesChartData: salesChartData.length > 0 ? salesChartData : [{ date: "Today", revenue: 0 }],
      categoryChartData,
    };
  }, [invoices, medicines]);

  return (
    <div className="space-y-6">
      {/* OVERVIEW SECTION */}
      {section === "overview" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
                Operations Overview
              </h1>
              <p className="text-sm text-[#5C7077] mt-0.5">
                Live revenue ledger, low-stock thresholds, and expiry watchlists
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Add Medicine</span>
            </button>
          </div>

          {/* 4-Column Flat KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE4E8] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4E8]">
            <div className="p-5 space-y-1">
              <p className="text-xs font-medium text-[#5C7077]">Paid Revenue</p>
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                ${stats.totalRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-[#15803D] font-medium">Settled invoices</p>
            </div>

            <div className="p-5 space-y-1">
              <p className="text-xs font-medium text-[#5C7077]">Low Stock Alerts</p>
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                {lowStockItems.length}
              </p>
              <p className={`text-xs font-medium ${lowStockItems.length > 0 ? "text-[#B91C1C]" : "text-[#15803D]"}`}>
                {lowStockItems.length > 0 ? "Below safety threshold" : "All SKUs nominal"}
              </p>
            </div>

            <div className="p-5 space-y-1">
              <p className="text-xs font-medium text-[#5C7077]">Expiring Soon</p>
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                {expiringSoonItems.length}
              </p>
              <p className={`text-xs font-medium ${expiringSoonItems.length > 0 ? "text-[#B45309]" : "text-[#15803D]"}`}>
                {expiringSoonItems.length > 0 ? "Within 45 days" : "No near-term lots"}
              </p>
            </div>

            <div className="p-5 space-y-1">
              <p className="text-xs font-medium text-[#5C7077]">Sales Invoices</p>
              <p className="text-2xl font-bold text-[#0F1F24] font-mono tabular-nums">
                {stats.orderCount}
              </p>
              <p className="text-xs text-[#5C7077] font-medium">
                {pendingPrescriptions.length} Rx awaiting review
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 min-w-0 bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F1F24]">Revenue by Date</h2>
                  <p className="text-xs text-[#5C7077]">Paid invoice totals across recorded dates</p>
                </div>
                <span className="text-xs font-mono text-[#5C7077] tabular-nums">USD</span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.salesChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="tealRevFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0D6E64" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#0D6E64" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EBF0F2" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" stroke="#5C7077" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#5C7077" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#DCE4E8",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#0F1F24",
                      }}
                      formatter={(val) => [`$${val}`, "Revenue"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0D6E64"
                      strokeWidth={2}
                      fill="url(#tealRevFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 min-w-0 bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F1F24]">Units by Therapeutic Class</h2>
                <p className="text-xs text-[#5C7077]">Current stock volume across categories</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.categoryChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#EBF0F2" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#5C7077" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#5C7077" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#DCE4E8",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#0F1F24",
                      }}
                      formatter={(val) => [`${val} units`, "Stock"]}
                    />
                    <Bar dataKey="units" fill="#0D6E64" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Watchlists Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F1F24]">
                  Low Stock Watchlist ({lowStockItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeSection("inventory")}
                  className="text-xs font-medium text-[#0D6E64] hover:underline cursor-pointer"
                >
                  View ledger
                </button>
              </div>
              <div className="divide-y divide-[#EBF0F2]">
                {lowStockItems.length === 0 ? (
                  <p className="py-6 text-sm text-[#5C7077] text-center">
                    All catalog medicines are above minimum safety stock.
                  </p>
                ) : (
                  lowStockItems.map((med) => (
                    <div key={med.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F1F24] truncate">
                          {med.name} <span className="font-normal text-[#5C7077]">{med.strength}</span>
                        </p>
                        <p className="text-xs text-[#5C7077] font-mono tabular-nums">
                          <span className="text-[#B91C1C] font-medium">{med.stock}</span> / {med.minStock} min units
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddOrUpdateMedicine({ ...med, stock: med.stock + 100 })}
                        className="px-3 py-1.5 text-xs font-medium text-[#0D6E64] bg-[#EDF6F5] hover:bg-[#DDEEEB] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        +100 Restock
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F1F24]">
                  Expiry Watchlist ({expiringSoonItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onChangeSection("inventory")}
                  className="text-xs font-medium text-[#0D6E64] hover:underline cursor-pointer"
                >
                  View ledger
                </button>
              </div>
              <div className="divide-y divide-[#EBF0F2]">
                {expiringSoonItems.length === 0 ? (
                  <p className="py-6 text-sm text-[#5C7077] text-center">
                    No batches are expired or scheduled to expire within 45 days.
                  </p>
                ) : (
                  expiringSoonItems.map(({ med, diffDays }) => (
                    <div key={med.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F1F24] truncate">
                          {med.name} <span className="font-normal text-[#5C7077] font-mono text-xs">{med.expiryDate}</span>
                        </p>
                        <p className={`text-xs font-mono tabular-nums ${diffDays <= 0 ? "text-[#B91C1C]" : "text-[#5C7077]"}`}>
                          ${med.price.toFixed(2)} · {diffDays <= 0 ? "Expired" : `Expires in ${diffDays}d`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddOrUpdateMedicine({
                            ...med,
                            price: Math.max(0.05, Number((med.price * 0.6).toFixed(2))),
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium text-[#B45309] bg-[#FEF3C7]/70 hover:bg-[#FDE68A]/70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Apply 40% Off
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* INVENTORY LEDGER SECTION */}
      {section === "inventory" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
                Medicine Inventory Ledger
              </h1>
              <p className="text-sm text-[#5C7077] mt-0.5">
                {medicines.length} active catalog items across {categories.length - 1} therapeutic classes
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              <span>New Medicine</span>
            </button>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 border-b border-[#DCE4E8] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 px-3 py-2 bg-[#F7F9FA] border border-[#DCE4E8] rounded-lg sm:w-80 focus-within:border-[#0D6E64] focus-within:bg-white transition-colors">
                <Search className="h-4 w-4 text-[#5C7077] shrink-0" />
                <input
                  type="text"
                  placeholder="Search brand or generic name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="text-sm bg-transparent outline-none w-full text-[#0F1F24] placeholder-[#8A9AA3]"
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="px-3 py-2 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] focus:outline-none focus:border-[#0D6E64] cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "All" ? "All categories" : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4E8] bg-[#F7F9FA] text-xs font-semibold text-[#5C7077]">
                    <th className="py-3 px-4">Medicine</th>
                    <th className="py-3 px-4">Generic</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4">Expiry Date</th>
                    <th className="py-3 px-4">Shelf</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF0F2] text-sm">
                  {filteredMedicines.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 px-4 text-center text-[#5C7077]">
                        No medicines match your current search or category filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMedicines.map((med) => {
                      const isLow = med.stock <= med.minStock;
                      return (
                        <tr key={med.id} className="hover:bg-[#F7F9FA] transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#0F1F24]">
                              {med.name} <span className="font-normal text-[#5C7077]">{med.strength}</span>
                            </p>
                            <p className="text-xs text-[#5C7077]">
                              {med.form}
                              {med.requiresPrescription ? " · Rx required" : " · OTC"}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-[#33474E]">{med.genericName}</td>
                          <td className="py-3 px-4 text-[#33474E]">{med.category}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <span className={isLow ? "font-semibold text-[#B91C1C]" : "text-[#0F1F24]"}>
                              {med.stock}
                            </span>
                            <span className="block text-[11px] text-[#5C7077]">
                              {isLow ? "Low · " : ""}min {med.minStock}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1F24]">
                            ${med.price.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#33474E]">
                            {med.expiryDate}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#5C7077]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span>{med.shelfLocation}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(med)}
                                className="p-1.5 rounded-lg text-[#5C7077] hover:text-[#0D6E64] hover:bg-[#EDF6F5] transition-colors cursor-pointer"
                                aria-label={`Edit ${med.name}`}
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTargetMed(med)}
                                className="p-1.5 rounded-lg text-[#5C7077] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                aria-label={`Delete ${med.name}`}
                              >
                                <Trash2 className="h-4 w-4" />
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
          </div>
        </div>
      )}

      {/* PRESCRIPTION VERIFICATION SECTION */}
      {section === "prescriptions" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Prescription Verification Queue
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Compare extracted prescriptions against live inventory before authorizing release
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl divide-y divide-[#EBF0F2]">
            {prescriptions.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#5C7077]">
                No prescriptions have been submitted yet.
              </p>
            ) : (
              prescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-[#0F1F24]">{rx.customerName}</span>
                      <span className="text-[#9AAAB4]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#5C7077] font-mono tabular-nums">{rx.date}</span>
                      <span className="text-[#9AAAB4]" aria-hidden="true">·</span>
                      <span
                        className={`text-xs font-medium capitalize ${
                          rx.status === "verified" || rx.status === "filled"
                            ? "text-[#15803D]"
                            : rx.status === "rejected"
                            ? "text-[#B91C1C]"
                            : "text-[#B45309]"
                        }`}
                      >
                        {rx.status === "pending" ? "Awaiting review" : rx.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C7077]">
                      Prescriber: {rx.doctorName || "Not specified"} · {(rx.extractedDetails || []).length} item(s)
                    </p>
                    <p className="text-xs text-[#33474E]">
                      {(rx.extractedDetails || []).map((d) => `${d.medicineName} (${d.qty})`).join(" · ") || "No line items attached"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewPrescription(rx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#33474E] bg-[#F7F9FA] hover:bg-[#EBF0F2] border border-[#DCE4E8] rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Review</span>
                    </button>
                    {rx.status === "verified" && (
                      <button
                        type="button"
                        onClick={() => onVerifyPrescription(rx.id, "filled")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0D6E64] bg-[#EDF6F5] hover:bg-[#DDEEEB] rounded-lg transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark Filled</span>
                      </button>
                    )}
                    {rx.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => onVerifyPrescription(rx.id, "verified")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onVerifyPrescription(rx.id, "rejected")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg transition-colors cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TEAM ACCOUNTS SECTION */}
      {section === "team" && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Team &amp; User Accounts
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Provision Pharmacist Staff logins and manage registered accounts
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateTeamAccount}
              className="lg:col-span-5 bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#0D6E64]" />
                <h2 className="text-sm font-semibold text-[#0F1F24]">Provision Account</h2>
              </div>

              {teamError && (
                <p className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                  {teamError}
                </p>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Emma Watson"
                    className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="emma@pharmacy.org"
                    className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Role</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as Role)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64] cursor-pointer"
                    >
                      <option value={Role.Staff}>Staff</option>
                      <option value={Role.Admin}>Admin</option>
                      <option value={Role.Customer}>Customer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Phone</label>
                    <input
                      type="tel"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(e.target.value)}
                      placeholder="+1 555-0102"
                      className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1">Temporary password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                Create Account
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
              <div className="p-4 border-b border-[#DCE4E8]">
                <h2 className="text-sm font-semibold text-[#0F1F24]">
                  Registered Accounts ({users.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE4E8] bg-[#F7F9FA] text-xs font-semibold text-[#5C7077]">
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Created</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0F2] text-sm">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F7F9FA]">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#0F1F24]">
                            {u.name}
                            {u.id === currentUserId && (
                              <span className="ml-2 text-xs font-normal text-[#0D6E64]">(You)</span>
                            )}
                          </p>
                          <p className="text-xs text-[#5C7077]">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-[#33474E]">{u.role}</td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#5C7077]">
                          {u.createdAt}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.id !== currentUserId && (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetUser(u)}
                              className="p-1.5 rounded-lg text-[#5C7077] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                              aria-label={`Remove ${u.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS / SEED DATA SECTION */}
      {section === "settings" && (
        <div className="space-y-5 max-w-2xl">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              System Data Controls
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Administrative utilities for PharmaCare by ZH Labs
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#0F1F24]">Restore Reference Seed Records</h2>
              <p className="text-sm text-[#5C7077] leading-relaxed">
                Resets the medicine catalog, sample prescriptions, and invoice ledger back to the initial reference records. Existing administrator, staff, and patient login accounts are preserved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
              <span>Reset Catalog to Defaults</span>
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Medicine Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091315]/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-lg bg-white border border-[#DCE4E8] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-[#DCE4E8] flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#0F1F24]">
                  {selectedMed ? `Edit ${selectedMed.name}` : "Add New Medicine"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 rounded-lg text-[#5C7077] hover:bg-[#F1F5F7] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitMedicine} className="p-6 overflow-y-auto space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Brand name</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Lipitor"
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Generic name</label>
                    <input
                      type="text"
                      required
                      value={formGeneric}
                      onChange={(e) => setFormGeneric(e.target.value)}
                      placeholder="Atorvastatin"
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Category</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64] cursor-pointer"
                    >
                      <option value="Pain Relief">Pain Relief</option>
                      <option value="Antibiotics">Antibiotics</option>
                      <option value="Cardiovascular">Cardiovascular</option>
                      <option value="Diabetes">Diabetes</option>
                      <option value="Antihistamine">Antihistamine</option>
                      <option value="Gastrointestinal">Gastrointestinal</option>
                      <option value="Respiratory">Respiratory</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Strength</label>
                    <input
                      type="text"
                      value={formStrength}
                      onChange={(e) => setFormStrength(e.target.value)}
                      placeholder="20mg"
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Form</label>
                    <select
                      value={formForm}
                      onChange={(e) => setFormForm(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64] cursor-pointer"
                    >
                      <option value="Tablet">Tablet</option>
                      <option value="Capsule">Capsule</option>
                      <option value="Inhaler">Inhaler</option>
                      <option value="Syrup">Syrup</option>
                      <option value="Injection">Injection</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={formStock}
                      onChange={(e) => setFormStock(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Min stock</label>
                    <input
                      type="number"
                      min="0"
                      value={formMinStock}
                      onChange={(e) => setFormMinStock(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Unit price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Expiry date</label>
                    <input
                      type="date"
                      value={formExpiry}
                      onChange={(e) => setFormExpiry(e.target.value)}
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg font-mono text-xs focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Shelf location</label>
                    <input
                      type="text"
                      value={formShelf}
                      onChange={(e) => setFormShelf(e.target.value)}
                      className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-[#33474E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formRequiresRx}
                    onChange={(e) => setFormRequiresRx(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DCE4E8] accent-[#0D6E64]"
                  />
                  <span>Requires verified medical prescription (Rx)</span>
                </label>

                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1">Side effects &amp; precautions</label>
                  <textarea
                    value={formSideEffects}
                    onChange={(e) => setFormSideEffects(e.target.value)}
                    rows={2}
                    placeholder="Optional clinical guidance..."
                    className="w-full px-3 py-2 border border-[#DCE4E8] rounded-lg resize-none focus:outline-none focus:border-[#0D6E64]"
                  />
                </div>

                <div className="pt-3 border-t border-[#DCE4E8] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-[#33474E] bg-white border border-[#DCE4E8] rounded-lg hover:bg-[#F7F9FA] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg cursor-pointer"
                  >
                    {selectedMed ? "Save Changes" : "Add to Ledger"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Prescription Review Modal */}
      <AnimatePresence>
        {previewPrescription && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091315]/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-2xl bg-white border border-[#DCE4E8] rounded-xl shadow-xl overflow-hidden max-h-[88vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-[#DCE4E8] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-[#0F1F24]">Prescription Comparison</h3>
                  <p className="text-xs text-[#5C7077]">
                    {previewPrescription.customerName} · {previewPrescription.date}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewPrescription(null)}
                  className="p-1.5 rounded-lg text-[#5C7077] hover:bg-[#F1F5F7] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 text-sm">
                <div className="grid grid-cols-3 gap-4 pb-4 border-b border-[#DCE4E8]">
                  <div>
                    <p className="text-xs text-[#5C7077]">Patient</p>
                    <p className="font-semibold text-[#0F1F24]">{previewPrescription.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5C7077]">Prescriber</p>
                    <p className="font-semibold text-[#0F1F24]">{previewPrescription.doctorName || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5C7077]">Status</p>
                    <p className="font-semibold capitalize text-[#0F1F24]">{previewPrescription.status}</p>
                  </div>
                </div>

                <div className="divide-y divide-[#EBF0F2]">
                  {(previewPrescription.extractedDetails || []).map((item, idx) => {
                    const matched = medicines.find((m) => m.id === item.matchedInventoryId);
                    return (
                      <div key={idx} className="py-4 first:pt-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#0F1F24]">{item.medicineName}</p>
                          <span className="text-xs font-mono tabular-nums text-[#5C7077]">
                            {Math.round((item.confidence || 0.9) * 100)}% confidence
                          </span>
                        </div>
                        <p className="text-xs text-[#33474E]">
                          {item.dosage} · Qty: <span className="font-mono tabular-nums">{item.qty}</span>
                        </p>
                        {matched ? (
                          <p className="text-xs text-[#15803D]">
                            Matched in stock: {matched.name} {matched.strength} ({matched.stock} units available · ${matched.price.toFixed(2)}/unit)
                          </p>
                        ) : (
                          <p className="text-xs text-[#B45309]">
                            No direct match in active inventory. Verify generic substitution before dispensing.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {previewPrescription.notes && (
                  <p className="text-xs text-[#5C7077] bg-[#F7F9FA] border border-[#DCE4E8] rounded-lg p-3">
                    Notes: {previewPrescription.notes}
                  </p>
                )}
              </div>

              <div className="px-6 py-4 border-t border-[#DCE4E8] bg-[#F7F9FA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewPrescription(null)}
                  className="px-4 py-2 text-sm font-medium text-[#33474E] bg-white border border-[#DCE4E8] rounded-lg hover:bg-[#F1F5F7] cursor-pointer"
                >
                  Close
                </button>
                {previewPrescription.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onVerifyPrescription(previewPrescription.id, "rejected");
                        setPreviewPrescription(null);
                      }}
                      className="px-4 py-2 text-sm font-medium text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onVerifyPrescription(previewPrescription.id, "verified");
                        setPreviewPrescription(null);
                      }}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg cursor-pointer"
                    >
                      Approve Prescription
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={Boolean(deleteTargetMed)}
        title="Delete medicine record?"
        description={
          deleteTargetMed
            ? `Remove "${deleteTargetMed.name} (${deleteTargetMed.strength})" from the active inventory ledger. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete Medicine"
        tone="danger"
        onCancel={() => setDeleteTargetMed(null)}
        onConfirm={() => {
          if (deleteTargetMed) onDeleteMedicine(deleteTargetMed.id);
          setDeleteTargetMed(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetUser)}
        title="Remove user account?"
        description={
          deleteTargetUser
            ? `Revoke access and remove ${deleteTargetUser.name} (${deleteTargetUser.email}) from PharmaCare.`
            : ""
        }
        confirmLabel="Remove Account"
        tone="danger"
        onCancel={() => setDeleteTargetUser(null)}
        onConfirm={() => {
          if (deleteTargetUser) onDeleteUser(deleteTargetUser.id);
          setDeleteTargetUser(null);
        }}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Restore reference seed data?"
        description="This will reset all medicines, prescriptions, and invoices back to the reference seed records. Your user accounts will stay intact."
        confirmLabel="Restore Defaults"
        tone="danger"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          onResetDatabase();
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
}
