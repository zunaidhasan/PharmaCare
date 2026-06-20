import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Trash2, Search, Smartphone, ShoppingCart, User, Receipt, 
  Check, Printer, ArrowLeftRight, CreditCard, DollarSign, Activity, X 
} from "lucide-react";
import { Medicine, Invoice, OrderItem } from "../types";

interface StaffDashboardProps {
  medicines: Medicine[];
  invoices: Invoice[];
  onAddOrder: (invoice: any) => void;
  isSyncing: boolean;
}

export default function StaffDashboard({
  medicines,
  invoices,
  onAddOrder,
  isSyncing
}: StaffDashboardProps) {
  // Billing form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedItems, setSelectedItems] = useState<OrderItem[]>([]);
  const [discountField, setDiscountField] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "Mobile Pay">("Cash");
  const [servedBy, setServedBy] = useState("Pharmacist Emma Watson");

  // Filter state for invoice search log
  const [invoiceSearch, setInvoiceSearch] = useState("");

  // Medicine selection search
  const [medSearchInput, setMedSearchInput] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Selected invoice for detail preview modal
  const [activeInvoiceDetails, setActiveInvoiceDetails] = useState<Invoice | null>(null);

  // Filter medicines for billing search
  const filteredMeds = useMemo(() => {
    return medicines.filter((m) => {
      const matchSearch = 
        m.name.toLowerCase().includes(medSearchInput.toLowerCase()) ||
        m.genericName.toLowerCase().includes(medSearchInput.toLowerCase());
      const matchCat = activeCategory === "All" || m.category === activeCategory;
      const hasStock = m.stock > 0;
      return matchSearch && matchCat && hasStock;
    });
  }, [medicines, medSearchInput, activeCategory]);

  const categories = useMemo(() => {
    const list = new Set(medicines.map((m) => m.category));
    return ["All", ...Array.from(list)];
  }, [medicines]);

  // Billing calculation values
  const billCalc = useMemo(() => {
    const subtotal = selectedItems.reduce((sum, item) => sum + item.total, 0);
    const tax = Number((subtotal * 0.05).toFixed(2)); // 5% VAT tax
    const discount = Number(discountField);
    const total = Number(Math.max(0, subtotal + tax - discount).toFixed(2));
    return { subtotal, tax, discount, total };
  }, [selectedItems, discountField]);

  // Billing Item actions
  const handleAddItem = (med: Medicine) => {
    const existingIndex = selectedItems.findIndex((item) => item.medicineId === med.id);
    
    if (existingIndex >= 0) {
      const existingItem = selectedItems[existingIndex];
      if (existingItem.qty >= med.stock) {
        alert(`Cannot add more. Only ${med.stock} units are currently in stock.`);
        return;
      }
      const updated = [...selectedItems];
      updated[existingIndex] = {
        ...existingItem,
        qty: existingItem.qty + 1,
        total: (existingItem.qty + 1) * med.price
      };
      setSelectedItems(updated);
    } else {
      setSelectedItems([
        ...selectedItems,
        {
          medicineId: med.id,
          name: `${med.name} (${med.strength})`,
          price: med.price,
          qty: 1,
          total: med.price
        }
      ]);
    }
  };

  const handleUpdateQty = (medicineId: string, newQtyRaw: string) => {
    const med = medicines.find(m => m.id === medicineId);
    if (!med) return;

    const newQty = parseInt(newQtyRaw) || 0;
    if (newQty <= 0) {
      handleRemoveItem(medicineId);
      return;
    }

    if (newQty > med.stock) {
      alert(`Cannot exceed available stock level of ${med.stock} units.`);
      return;
    }

    setSelectedItems(
      selectedItems.map((item) => {
        if (item.medicineId === medicineId) {
          return {
            ...item,
            qty: newQty,
            total: newQty * item.price
          };
        }
        return item;
      })
    );
  };

  const handleRemoveItem = (id: string) => {
    setSelectedItems(selectedItems.filter((i) => i.medicineId !== id));
  };

  // Checkout and send order to backend
  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      alert("Please add at least one medicine item to generate a bill.");
      return;
    }

    const payload = {
      customerName: customerName || "Anonymous Patient",
      customerPhone: customerPhone || "+1 (555) 000-0000",
      date: new Date("2026-06-20").toISOString().split("T")[0],
      items: selectedItems,
      subtotal: billCalc.subtotal,
      tax: billCalc.tax,
      discount: billCalc.discount,
      total: billCalc.total,
      status: "paid" as const,
      paymentMethod: paymentMethod,
      servedBy: servedBy
    };

    // Callback triggers atomic stock deduction on server database also!
    onAddOrder(payload);

    // Reset local billing desk state
    setCustomerName("");
    setCustomerPhone("");
    setSelectedItems([]);
    setDiscountField(0);
    setPaymentMethod("Cash");
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const term = invoiceSearch.toLowerCase();
      return (
        inv.customerName.toLowerCase().includes(term) ||
        inv.invoiceNumber.toLowerCase().includes(term) ||
        inv.customerPhone.includes(term)
      );
    }).reverse(); // Latest first
  }, [invoices, invoiceSearch]);

  const handlePrintMock = () => {
    window.print();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

      {/* POS Billing dynamic compilation Desk - 7 Columns */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Medicine items quick browser */}
        <div className="bg-slate-950/40 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl space-y-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-emerald-500/30 via-teal-500/20 to-transparent" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-white text-sm tracking-tight flex items-center gap-1.5">
                <ShoppingCart className="h-4 w-4 text-emerald-450" />
                POS Dispensation Registry
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">Click medicines to compile a customer checkout slip</p>
            </div>

            {/* Quick selectors */}
            <div className="flex bg-slate-950/60 p-0.5 rounded-lg border border-white/5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeCategory === cat 
                      ? "bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-300 shadow-xs" 
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Search */}
          <div className="flex items-center gap-2 bg-slate-900/50 border border-white/10 focus-within:border-emerald-500/30 rounded-xl px-3 py-1.5 text-xs">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Filter active stocks by generic or brand..."
              value={medSearchInput}
              onChange={(e) => setMedSearchInput(e.target.value)}
              className="text-xs text-slate-200 placeholder-slate-500 bg-transparent outline-hidden w-full"
            />
          </div>

          {/* Medicine Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {filteredMeds.length === 0 ? (
              <p className="p-6 text-center text-slate-450 text-xs w-full col-span-2 font-medium">
                No medication matching the criteria is in-stock.
              </p>
            ) : (
              filteredMeds.map((med) => {
                const isRx = med.requiresPrescription;
                return (
                  <button
                    type="button"
                    key={med.id}
                    onClick={() => handleAddItem(med)}
                    className="p-3 text-left bg-white/5 border border-white/5 hover:border-emerald-500/30 hover:bg-white/10 rounded-xl transition-all cursor-pointer shadow-sm group flex flex-col justify-between"
                  >
                    <div className="w-full flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-200 text-xs tracking-tight group-hover:text-emerald-300 transition-colors">{med.name}</span>
                          <span className="text-[9px] font-bold bg-slate-950/60 text-slate-300 border border-white/5 px-1.5 rounded-sm">{med.strength}</span>
                        </div>
                        <span className="text-[10px] italic text-slate-400 block font-medium mt-0.5">{med.genericName}</span>
                      </div>
                      <span className="font-bold text-white text-xs">${med.price.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center justify-between mt-3 text-[10px] w-full pt-1.5 border-t border-white/10">
                      <span className="text-slate-400 font-semibold">Stock: <span className="text-emerald-400 font-extrabold">{med.stock}</span> units</span>
                      <div className="flex items-center gap-1.5">
                        {isRx && (
                          <span className="text-[8px] font-black bg-rose-500/10 text-rose-300 border border-rose-500/20 px-1.5 py-0.5 rounded-sm animate-pulse">
                            Rx Req
                          </span>
                        )}
                        <span className="text-[9px] text-emerald-400 font-bold group-hover:underline flex items-center gap-0.5">
                          + Add
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

        </div>

        {/* Selected bill items compiled sheet */}
        <div className="bg-slate-950/40 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl space-y-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-teal-500/30 via-emerald-500/10 to-transparent" />
          <h4 className="font-bold text-slate-200 text-xs uppercase tracking-wider">Checkout Slip Items</h4>
          
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {selectedItems.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs font-medium border border-dashed border-white/10 rounded-xl bg-slate-900/10">
                No items added yet. Click on meds above to start preparing invoice.
              </div>
            ) : (
              selectedItems.map((item) => (
                <div key={item.medicineId} className="flex items-center justify-between gap-4 p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs hover:bg-white/10 transition-colors">
                  <div className="grow">
                    <h5 className="font-semibold text-slate-200">{item.name}</h5>
                    <span className="text-[10px] text-slate-450">Unit Price: <span className="font-semibold text-slate-300">${item.price.toFixed(2)}</span></span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 font-bold">Qty:</span>
                      <input
                        type="number"
                        value={item.qty}
                        onChange={(e) => handleUpdateQty(item.medicineId, e.target.value)}
                        className="w-12 border border-white/10 rounded-lg p-1 font-mono text-center text-xs font-bold text-white bg-slate-900/50 focus:border-emerald-500/30 focus:outline-hidden"
                        min="1"
                      />
                    </div>
                    <span className="font-mono font-bold text-slate-200 min-w-[64px] text-right">${item.total.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.medicineId)}
                      className="text-slate-450 hover:text-rose-450 p-1 rounded-md hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Remove Row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* POS Billing values & customer meta input card - 5 Columns */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Patient Details & billing summary trigger */}
        <form onSubmit={handleCheckout} className="bg-slate-950/40 backdrop-blur-md rounded-2xl border border-white/10 p-5 shadow-xl space-y-4 text-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-emerald-500/30 via-teal-500/20 to-transparent" />
          <div>
            <h3 className="font-bold text-slate-200 text-sm tracking-tight flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-emerald-400" />
              Invoice Statement Core
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">Capture details to print invoice voucher</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Customer / Patient Full Name</label>
              <div className="flex items-center gap-2 border border-white/10 focus-within:border-emerald-500/30 rounded-xl px-2.5 py-1.5 bg-slate-900/50">
                <User className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-transparent outline-hidden text-slate-200 placeholder-slate-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Contact Phone Number</label>
              <div className="flex items-center gap-2 border border-white/10 focus-within:border-emerald-500/30 rounded-xl px-2.5 py-1.5 bg-slate-900/50">
                <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  placeholder="e.g. +1 (555) 123-4567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-transparent outline-hidden text-slate-200 placeholder-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-slate-350 font-semibold mb-1">Operator/Staff Name</label>
                <input
                  type="text"
                  value={servedBy}
                  onChange={(e) => setServedBy(e.target.value)}
                  className="w-full border border-white/10 rounded-xl p-2 bg-white/5 text-slate-400 font-medium cursor-not-allowed outline-none font-semibold"
                  disabled
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Deducted Promo Discount ($)</label>
                <input
                  type="number"
                  value={discountField}
                  onChange={(e) => setDiscountField(Number(e.target.value) || 0)}
                  className="w-full border border-white/10 focus:border-emerald-500/30 rounded-xl p-2 text-slate-200 bg-slate-900/50"
                  min="0"
                  step="0.1"
                />
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="pt-2">
              <label className="block text-slate-300 font-semibold mb-1.5">Selected Settlement Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {["Cash", "Card", "Mobile Pay"].map((method) => (
                  <button
                    type="button"
                    key={method}
                    onClick={() => setPaymentMethod(method as any)}
                    className={`p-2.5 border rounded-xl flex flex-col items-center gap-1 font-bold cursor-pointer transition-all ${
                      paymentMethod === method
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-500/30 shadow-md shadow-emerald-900/20 font-black"
                        : "bg-slate-900/40 text-slate-400 border-white/10 hover:bg-white/5"
                    }`}
                  >
                    {method === "Card" ? <CreditCard className="h-3.5 w-3.5" /> : method === "Mobile Pay" ? <Smartphone className="h-3.5 w-3.5" /> : <DollarSign className="h-3.5 w-3.5" />}
                    <span>{method}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing Ledger details */}
          <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-2 mt-4">
            <div className="flex items-center justify-between text-slate-400">
              <span>Gross Basket Subtotal</span>
              <span className="font-mono text-slate-200">${billCalc.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>National Sales Tax (5% VAT)</span>
              <span className="font-mono text-slate-200">${billCalc.tax.toFixed(2)}</span>
            </div>
            {billCalc.discount > 0 && (
              <div className="flex items-center justify-between text-rose-450 font-medium">
                <span>Promotional Discount Deduction</span>
                <span className="font-mono">-${billCalc.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-slate-100 font-extrabold text-sm">
              <span>Settled Statement Total</span>
              <span className="font-mono text-base text-emerald-450 font-black">${billCalc.total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            id="checkout-trigger-btn"
            disabled={selectedItems.length === 0 || isSyncing}
            className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm rounded-xl transition-all shadow-lg hover:shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            <span>Approve & Print Bill Receipt</span>
          </button>
        </form>

        {/* Live Past Invoices / Tickets Audit Log */}
        <div className="bg-slate-950/40 backdrop-blur-md rounded-2xl border border-white/10 p-5 shadow-xl space-y-4 text-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-emerald-500/30 via-teal-500/20 to-transparent" />
          <div>
            <h3 className="font-bold text-slate-200 text-sm tracking-tight">Vouchers History Log</h3>
            <p className="text-[10px] text-slate-400 font-medium">Search complete checkout details and statements</p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/50 border border-white/10 rounded-xl px-2.5 py-1.5 focus-within:border-emerald-500/30">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, invoice ID..."
              value={invoiceSearch}
              onChange={(e) => setInvoiceSearch(e.target.value)}
              className="text-[11px] text-slate-200 bg-transparent outline-hidden w-full placeholder-slate-500"
            />
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {filteredInvoices.length === 0 ? (
              <p className="text-center text-slate-400 py-4 font-medium">No past invoice logs matched.</p>
            ) : (
              filteredInvoices.map((inv) => (
                <button
                  type="button"
                  key={inv.id}
                  onClick={() => setActiveInvoiceDetails(inv)}
                  className="w-full p-2.5 text-left border border-white/10 hover:border-emerald-500/40 bg-white/5 rounded-xl hover:bg-white/10 transition-all flex items-center justify-between cursor-pointer group"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-200 text-[11px]">{inv.invoiceNumber}</span>
                      <span className="text-[9px] px-1.5 rounded-full font-black bg-slate-950/80 text-emerald-400 uppercase border border-emerald-500/20">
                        {inv.paymentMethod}
                      </span>
                    </div>
                    <span className="text-slate-400 block tracking-tight font-semibold">Patient: {inv.customerName}</span>
                    <span className="text-[10px] text-slate-400 block font-medium">{inv.date}</span>
                  </div>

                  <div className="text-right">
                    <span className="font-mono font-bold text-white block">${inv.total.toFixed(2)}</span>
                    <span className="text-[9px] text-emerald-400 font-bold group-hover:underline flex items-center gap-0.5 justify-end mt-1">
                      View Details
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Bill / Invoice Details Print Preview overlay modal */}
      <AnimatePresence>
        {activeInvoiceDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-905 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-w-lg w-full flex flex-col max-h-[90vh] relative"
            >
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-emerald-500 via-teal-500 to-transparent" />
              
              {/* Header controls (Non-printing UI) */}
              <div className="px-6 py-4 bg-white/5 border-b border-white/10 flex items-center justify-between print:hidden">
                <span className="font-bold text-slate-200 text-xs uppercase tracking-widest flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-emerald-450" />
                  Clinical Billing Station
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handlePrintMock}
                    className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <Printer className="h-3 w-3" />
                    <span>Print Receipt</span>
                  </button>
                  <button 
                    onClick={() => setActiveInvoiceDetails(null)} 
                    className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Printable Invoice Container */}
              <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300 print:text-black print:bg-white flex-1" id="invoice-print-area">
                
                {/* Pharmacy letterhead */}
                <div className="text-center space-y-1.5">
                  <div className="inline-flex p-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl mb-1 print:bg-slate-100 print:border-none print:text-black">
                    <Activity className="h-6 w-6 stroke-[2.5]" />
                  </div>
                  <h2 className="text-base font-extrabold text-white print:text-black uppercase tracking-wide">PharmaCare Pharmacy Ltd</h2>
                  <p className="text-[10px] text-slate-400 print:text-slate-600">120 Clinical Plaza Medical Drive, WA | Tel: (555) rx-sales</p>
                  <div className="border-b border-double border-white/10 print:border-black/20 pt-2" />
                </div>

                {/* Patient / Ticket properties */}
                <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-400 print:text-slate-800 font-semibold">
                  <div className="space-y-1">
                    <span className="text-slate-500 print:text-slate-500 font-bold block uppercase text-[9px]">Receipt To</span>
                    <span className="text-slate-200 print:text-black font-extrabold text-xs">{activeInvoiceDetails.customerName}</span>
                    <p className="text-slate-400 print:text-slate-600 font-medium">{activeInvoiceDetails.customerPhone || "No contact digits registered"}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="text-slate-500 print:text-slate-500 font-bold block uppercase text-[9px]">Properties</span>
                    <p className="text-slate-200 print:text-black"><span className="font-bold">INVOICE:</span> {activeInvoiceDetails.invoiceNumber}</p>
                    <p className="text-slate-400 print:text-slate-650"><span className="font-bold">DATE:</span> {activeInvoiceDetails.date}</p>
                    <p className="text-slate-400 print:text-slate-650"><span className="font-bold">METHOD:</span> {activeInvoiceDetails.paymentMethod}</p>
                  </div>
                </div>

                {/* Line Items dynamic grid table */}
                <div className="space-y-2">
                  <div className="grid grid-cols-12 font-bold uppercase text-[9px] text-slate-500 print:text-slate-500 py-1.5 border-b border-white/10 print:border-black/10">
                    <span className="col-span-6">Medicine Description</span>
                    <span className="col-span-2 text-center">Price</span>
                    <span className="col-span-2 text-center">Qty</span>
                    <span className="col-span-2 text-right">Total</span>
                  </div>

                  <div className="divide-y divide-white/5 print:divide-black/10 border-b border-white/10 print:border-black/10 pb-2">
                    {activeInvoiceDetails.items.map((it, idx) => (
                      <div key={idx} className="grid grid-cols-12 py-2.5 text-[11px] hover:bg-white/5 print:hover:bg-transparent">
                        <div className="col-span-6 font-bold text-slate-200 print:text-black">{it.name}</div>
                        <div className="col-span-2 text-center font-mono text-slate-400 print:text-slate-700">${it.price.toFixed(2)}</div>
                        <div className="col-span-2 text-center font-mono font-bold text-slate-300 print:text-slate-600">{it.qty}</div>
                        <div className="col-span-2 text-right font-mono font-bold text-slate-200 print:text-black">${it.total.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Calculations summary row */}
                <div className="w-1/2 ml-auto text-[11px] text-slate-400 print:text-slate-700 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono text-slate-300 print:text-black">${activeInvoiceDetails.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT Sales Tax (5%)</span>
                    <span className="font-mono text-slate-300 print:text-black">${activeInvoiceDetails.tax.toFixed(2)}</span>
                  </div>
                  {activeInvoiceDetails.discount > 0 && (
                    <div className="flex justify-between text-rose-400 print:text-rose-600 font-bold">
                      <span>Deduction Discount</span>
                      <span className="font-mono">-${activeInvoiceDetails.discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 print:border-black/20 pt-2 text-slate-200 print:text-black font-extrabold text-xs">
                    <span>Total Amount Paid</span>
                    <span className="font-mono text-emerald-400 print:text-emerald-700 font-black">${activeInvoiceDetails.total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Terminal warning legal disclaimer footer */}
                <div className="pt-6 border-t border-white/10 print:border-black/10 text-center font-semibold text-[9px] text-slate-500 print:text-slate-500 space-y-1">
                  <p>Voucher processed securely by {activeInvoiceDetails.servedBy}</p>
                  <p>Thank you for choosing PharmaCare. Medicines non-refundable after dispenser seals are compromised.</p>
                </div>

              </div>

              {/* Close panel context footer (Non-printing UI) */}
              <div className="p-4 bg-white/5 border-t border-white/10 flex justify-end print:hidden">
                <button
                  onClick={() => setActiveInvoiceDetails(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                >
                  Close &amp; Dismiss
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
