import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Trash2,
  Printer,
  Check,
  X,
  Plus,
  MapPin,
  CreditCard,
  Banknote,
  Smartphone,
} from "lucide-react";
import { Medicine, Invoice, OrderItem, Prescription } from "../types";

export type StaffSection = "pos" | "invoices" | "prescriptions" | "lookup";

interface StaffDashboardProps {
  section: StaffSection;
  medicines: Medicine[];
  invoices: Invoice[];
  prescriptions: Prescription[];
  staffName: string;
  isSyncing: boolean;
  onAddOrder: (invoicePayload: {
    customerName: string;
    customerPhone: string;
    items: OrderItem[];
    discount: number;
    paymentMethod: "Cash" | "Card" | "Mobile Pay";
  }) => Promise<boolean>;
  onUpdateInvoiceStatus: (id: string, status: "paid" | "pending" | "cancelled") => void;
  onVerifyPrescription: (id: string, status: "verified" | "rejected" | "filled") => void;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

export default function StaffDashboard({
  section,
  medicines,
  invoices,
  prescriptions,
  staffName,
  isSyncing,
  onAddOrder,
  onUpdateInvoiceStatus,
  onVerifyPrescription,
  onNotify,
}: StaffDashboardProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedItems, setSelectedItems] = useState<OrderItem[]>([]);
  const [discountField, setDiscountField] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "Mobile Pay">("Cash");

  const [medSearch, setMedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [activeInvoice, setActiveInvoice] = useState<Invoice | null>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const filteredMeds = useMemo(() => {
    const q = medSearch.toLowerCase();
    return medicines.filter((m) => {
      const matchSearch = m.name.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q);
      const matchCat = activeCategory === "All" || m.category === activeCategory;
      return matchSearch && matchCat && (section === "lookup" || m.stock > 0);
    });
  }, [medicines, medSearch, activeCategory, section]);

  const billCalc = useMemo(() => {
    const subtotal = selectedItems.reduce((sum, item) => sum + item.total, 0);
    const tax = Number((subtotal * 0.05).toFixed(2));
    const discount = Math.max(0, Number(discountField) || 0);
    const total = Number(Math.max(0, subtotal + tax - discount).toFixed(2));
    return { subtotal, tax, discount, total };
  }, [selectedItems, discountField]);

  const handleAddItem = (med: Medicine) => {
    const existingIdx = selectedItems.findIndex((item) => item.medicineId === med.id);
    if (existingIdx >= 0) {
      const existing = selectedItems[existingIdx];
      if (existing.qty >= med.stock) {
        onNotify(`Only ${med.stock} units of ${med.name} are currently available.`, "error");
        return;
      }
      const next = [...selectedItems];
      next[existingIdx] = {
        ...existing,
        qty: existing.qty + 1,
        total: Number(((existing.qty + 1) * med.price).toFixed(2)),
      };
      setSelectedItems(next);
    } else {
      setSelectedItems([
        ...selectedItems,
        {
          medicineId: med.id,
          name: `${med.name} (${med.strength})`,
          price: med.price,
          qty: 1,
          total: med.price,
        },
      ]);
    }
  };

  const handleUpdateQty = (medicineId: string, raw: string) => {
    const med = medicines.find((m) => m.id === medicineId);
    if (!med) return;
    const qty = parseInt(raw, 10) || 0;
    if (qty <= 0) {
      setSelectedItems((prev) => prev.filter((i) => i.medicineId !== medicineId));
      return;
    }
    if (qty > med.stock) {
      onNotify(`Cannot exceed available stock of ${med.stock} units.`, "error");
      return;
    }
    setSelectedItems((prev) =>
      prev.map((item) =>
        item.medicineId === medicineId
          ? { ...item, qty, total: Number((qty * item.price).toFixed(2)) }
          : item
      )
    );
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      onNotify("Add at least one medicine before generating an invoice.", "error");
      return;
    }

    const ok = await onAddOrder({
      customerName: customerName.trim() || "Walk-in Patient",
      customerPhone: customerPhone.trim(),
      items: selectedItems,
      discount: billCalc.discount,
      paymentMethod,
    });

    if (ok) {
      setCustomerName("");
      setCustomerPhone("");
      setSelectedItems([]);
      setDiscountField(0);
      setPaymentMethod("Cash");
    }
  };

  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.toLowerCase();
    return [...invoices]
      .reverse()
      .filter(
        (inv) =>
          inv.customerName.toLowerCase().includes(q) ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customerPhone.toLowerCase().includes(q)
      );
  }, [invoices, invoiceSearch]);

  return (
    <div className="space-y-6">
      {/* POINT OF SALE SECTION */}
      {section === "pos" && (
        <>
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Point of Sale Dispensing
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Select in-stock medicines to build a server-verified checkout slip
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Catalog browser */}
            <div className="lg:col-span-7 bg-white border border-[#DCE4E8] rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex items-center gap-2 px-3 py-2 bg-[#F7F9FA] border border-[#DCE4E8] rounded-lg flex-1 focus-within:border-[#0D6E64] focus-within:bg-white">
                  <Search className="h-4 w-4 text-[#5C7077] shrink-0" />
                  <input
                    type="text"
                    placeholder="Search brand or generic medicine..."
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    className="text-sm bg-transparent outline-none w-full text-[#0F1F24] placeholder-[#8A9AA3]"
                  />
                </div>
                <select
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] focus:outline-none focus:border-[#0D6E64] cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === "All" ? "All classes" : cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                {filteredMeds.length === 0 ? (
                  <p className="col-span-2 py-12 text-center text-sm text-[#5C7077]">
                    No in-stock medicines match your search.
                  </p>
                ) : (
                  filteredMeds.map((med) => (
                    <button
                      type="button"
                      key={med.id}
                      onClick={() => handleAddItem(med)}
                      className="p-4 text-left bg-[#F7F9FA] hover:bg-[#EDF6F5] border border-[#DCE4E8] hover:border-[#0D6E64]/40 rounded-lg transition-colors cursor-pointer flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F1F24] truncate">
                            {med.name} <span className="font-normal text-[#5C7077]">{med.strength}</span>
                          </p>
                          <p className="text-xs text-[#5C7077] truncate">{med.genericName}</p>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-semibold text-[#0F1F24] shrink-0">
                          ${med.price.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between w-full text-xs text-[#5C7077] border-t border-[#DCE4E8] pt-2">
                        <span className="font-mono tabular-nums">
                          {med.stock} in stock{med.requiresPrescription ? " · Rx" : ""}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-medium text-[#0D6E64]">
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Checkout Slip */}
            <form
              onSubmit={handleCheckout}
              className="lg:col-span-5 bg-white border border-[#DCE4E8] rounded-xl p-5 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F1F24]">Checkout Slip</h2>
                <span className="text-xs text-[#5C7077]">Served by {staffName}</span>
              </div>

              {/* Line items */}
              <div className="divide-y divide-[#EBF0F2] max-h-52 overflow-y-auto">
                {selectedItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#5C7077]">
                    Select medicines on the left to start an invoice.
                  </p>
                ) : (
                  selectedItems.map((item) => (
                    <div key={item.medicineId} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#0F1F24] truncate">{item.name}</p>
                        <p className="text-xs text-[#5C7077] font-mono tabular-nums">
                          ${item.price.toFixed(2)} each
                        </p>
                      </div>
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleUpdateQty(item.medicineId, e.target.value)}
                        aria-label={`Quantity for ${item.name}`}
                        className="w-14 px-2 py-1 text-center font-mono tabular-nums text-xs border border-[#DCE4E8] rounded-md focus:outline-none focus:border-[#0D6E64]"
                      />
                      <span className="font-mono tabular-nums font-medium text-[#0F1F24] w-16 text-right">
                        ${item.total.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedItems((prev) => prev.filter((i) => i.medicineId !== item.medicineId))
                        }
                        className="p-1 text-[#5C7077] hover:text-[#B91C1C] cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Patient inputs */}
              <div className="space-y-3 pt-4 border-t border-[#DCE4E8]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Patient name</label>
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#33474E] mb-1">Phone number</label>
                    <input
                      type="tel"
                      placeholder="+1 (555) 123-4567"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1">Discount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.10"
                    value={discountField}
                    onChange={(e) => setDiscountField(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DCE4E8] rounded-lg focus:outline-none focus:border-[#0D6E64]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#33474E] mb-1.5">Payment method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "Cash" as const, icon: Banknote },
                      { id: "Card" as const, icon: CreditCard },
                      { id: "Mobile Pay" as const, icon: Smartphone },
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`py-2 px-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? "bg-[#EDF6F5] border-[#0D6E64] text-[#0D6E64]"
                              : "bg-white border-[#DCE4E8] text-[#5C7077] hover:text-[#0F1F24]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{m.id}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-2 pt-4 border-t border-[#DCE4E8] text-sm">
                <div className="flex justify-between text-[#5C7077]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">${billCalc.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#5C7077]">
                  <span>Sales Tax (5% VAT)</span>
                  <span className="font-mono tabular-nums">${billCalc.tax.toFixed(2)}</span>
                </div>
                {billCalc.discount > 0 && (
                  <div className="flex justify-between text-[#B91C1C]">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">-${billCalc.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#DCE4E8] text-base font-bold text-[#0F1F24]">
                  <span>Total Due</span>
                  <span className="font-mono tabular-nums text-[#0D6E64]">${billCalc.total.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={selectedItems.length === 0 || isSyncing}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>Complete Sale &amp; Issue Receipt</span>
              </button>
            </form>
          </div>
        </>
      )}

      {/* INVOICES SECTION */}
      {section === "invoices" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Invoices &amp; Receipts
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Search completed transactions, update pending orders, or print patient receipts
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[#DCE4E8]">
              <div className="flex items-center gap-2 px-3 py-2 bg-[#F7F9FA] border border-[#DCE4E8] rounded-lg max-w-md focus-within:border-[#0D6E64] focus-within:bg-white">
                <Search className="h-4 w-4 text-[#5C7077] shrink-0" />
                <input
                  type="text"
                  placeholder="Search invoice number, patient, or phone..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="text-sm bg-transparent outline-none w-full text-[#0F1F24] placeholder-[#8A9AA3]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4E8] bg-[#F7F9FA] text-xs font-semibold text-[#5C7077]">
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF0F2] text-sm">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#5C7077]">
                        No invoices match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-[#F7F9FA]">
                        <td className="py-3 px-4 font-mono text-xs font-medium text-[#0F1F24]">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#0F1F24]">{inv.customerName}</p>
                          {inv.customerPhone && (
                            <p className="text-xs text-[#5C7077]">{inv.customerPhone}</p>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#5C7077]">
                          {inv.date}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#33474E]">{inv.paymentMethod}</td>
                        <td className="py-3 px-4 text-xs font-medium capitalize">
                          <span
                            className={
                              inv.status === "paid"
                                ? "text-[#15803D]"
                                : inv.status === "cancelled"
                                ? "text-[#B91C1C]"
                                : "text-[#B45309]"
                            }
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F1F24]">
                          ${inv.total.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {inv.status === "pending" && (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateInvoiceStatus(inv.id, "paid")}
                                className="mr-2 text-xs font-medium text-[#0D6E64] hover:underline cursor-pointer"
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateInvoiceStatus(inv.id, "cancelled")}
                                className="mr-2 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveInvoice(inv)}
                            className="text-xs font-medium text-[#33474E] hover:text-[#0D6E64] cursor-pointer"
                          >
                            Receipt
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRESCRIPTION QUEUE SECTION */}
      {section === "prescriptions" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Prescription Queue
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Review submitted prescriptions and verify dosage before dispensing
            </p>
          </div>

          <div className="bg-white border border-[#DCE4E8] rounded-xl divide-y divide-[#EBF0F2]">
            {prescriptions.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#5C7077]">No prescriptions queued.</p>
            ) : (
              prescriptions.map((rx) => (
                <div key={rx.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-[#0F1F24]">{rx.customerName}</span>
                      <span className="text-[#9AAAB4]">·</span>
                      <span className="text-xs font-mono text-[#5C7077]">{rx.date}</span>
                      <span className="text-[#9AAAB4]">·</span>
                      <span
                        className={`text-xs font-medium capitalize ${
                          rx.status === "verified" || rx.status === "filled" ? "text-[#15803D]" : rx.status === "rejected" ? "text-[#B91C1C]" : "text-[#B45309]"
                        }`}
                      >
                        {rx.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C7077]">
                      {(rx.extractedDetails || []).map((d) => `${d.medicineName} (${d.dosage})`).join(" · ") || "No line items attached"}
                    </p>
                  </div>
                  {rx.status === "verified" && (
                    <button
                      type="button"
                      onClick={() => onVerifyPrescription(rx.id, "filled")}
                      className="px-3 py-1.5 text-xs font-medium text-[#0D6E64] bg-[#EDF6F5] hover:bg-[#DDEEEB] rounded-lg cursor-pointer shrink-0"
                    >
                      Mark Filled
                    </button>
                  )}
                  {rx.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onVerifyPrescription(rx.id, "verified")}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onVerifyPrescription(rx.id, "rejected")}
                        className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SHELF & STOCK LOOKUP */}
      {section === "lookup" && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#0F1F24]">
              Shelf &amp; Stock Lookup
            </h1>
            <p className="text-sm text-[#5C7077] mt-0.5">
              Quick read-only access to aisle coordinates, stock levels, and warnings
            </p>
          </div>
          <div className="bg-white border border-[#DCE4E8] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[#DCE4E8]">
              <div className="flex items-center gap-2 px-3 py-2 bg-[#F7F9FA] border border-[#DCE4E8] rounded-lg max-w-md">
                <Search className="h-4 w-4 text-[#5C7077]" />
                <input
                  type="text"
                  placeholder="Find medicine or generic formula..."
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  className="text-sm bg-transparent outline-none w-full text-[#0F1F24]"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DCE4E8] bg-[#F7F9FA] text-xs font-semibold text-[#5C7077]">
                    <th className="py-3 px-4">Medicine</th>
                    <th className="py-3 px-4">Generic</th>
                    <th className="py-3 px-4">Shelf</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF0F2]">
                  {filteredMeds.map((med) => (
                    <tr key={med.id} className="hover:bg-[#F7F9FA]">
                      <td className="py-3 px-4 font-semibold text-[#0F1F24]">
                        {med.name} <span className="font-normal text-[#5C7077]">{med.strength}</span>
                      </td>
                      <td className="py-3 px-4 text-[#33474E]">{med.genericName}</td>
                      <td className="py-3 px-4 text-xs text-[#5C7077]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>{med.shelfLocation}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span className={med.stock <= med.minStock ? "text-[#B91C1C] font-semibold" : "text-[#0F1F24]"}>
                          {med.stock}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F1F24]">
                        ${med.price.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      <AnimatePresence>
        {activeInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#091315]/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-lg bg-white border border-[#DCE4E8] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-[#DCE4E8] flex items-center justify-between print:hidden">
                <span className="text-sm font-semibold text-[#0F1F24]">Clinical Receipt Preview</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveInvoice(null)}
                    className="p-1.5 rounded-lg text-[#5C7077] hover:bg-[#F1F5F7] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-8 overflow-y-auto space-y-6 text-sm text-[#0F1F24]">
                <div className="text-center border-b border-[#DCE4E8] pb-4 space-y-1">
                  <h2 className="text-lg font-bold tracking-tight">PharmaCare Pharmacy</h2>
                  <p className="text-xs text-[#5C7077]">A product of ZH Labs · Clinical Billing Voucher</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[#5C7077]">Billed to</p>
                    <p className="font-semibold text-[#0F1F24] mt-0.5">{activeInvoice.customerName}</p>
                    <p className="text-[#5C7077]">{activeInvoice.customerPhone || "No phone listed"}</p>
                  </div>
                  <div className="text-right space-y-0.5 font-mono tabular-nums">
                    <p>{activeInvoice.invoiceNumber}</p>
                    <p className="text-[#5C7077]">{activeInvoice.date}</p>
                    <p className="text-[#5C7077] font-sans">{activeInvoice.paymentMethod}</p>
                  </div>
                </div>

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-y border-[#DCE4E8] text-[#5C7077]">
                      <th className="py-2 text-left font-medium">Item</th>
                      <th className="py-2 text-right font-medium">Price</th>
                      <th className="py-2 text-right font-medium">Qty</th>
                      <th className="py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0F2]">
                    {(activeInvoice.items || []).map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 font-medium">{it.name}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">${it.price.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{it.qty}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                          ${it.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="ml-auto w-56 space-y-1.5 text-xs pt-2 border-t border-[#DCE4E8]">
                  <div className="flex justify-between text-[#5C7077]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${activeInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C7077]">
                    <span>VAT (5%)</span>
                    <span className="font-mono tabular-nums">${activeInvoice.tax.toFixed(2)}</span>
                  </div>
                  {activeInvoice.discount > 0 && (
                    <div className="flex justify-between text-[#B91C1C]">
                      <span>Discount</span>
                      <span className="font-mono tabular-nums">-${activeInvoice.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#DCE4E8] text-sm font-bold">
                    <span>Total Paid</span>
                    <span className="font-mono tabular-nums">${activeInvoice.total.toFixed(2)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-center text-[#5C7077] border-t border-[#DCE4E8] pt-4">
                  Served by {activeInvoice.servedBy} · PharmaCare by ZH Labs
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
