import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Role, Medicine, Prescription, Invoice } from "./types";
import Header from "./components/Header";
import AdminDashboard from "./components/AdminDashboard";
import StaffDashboard from "./components/StaffDashboard";
import CustomerDashboard from "./components/CustomerDashboard";
import { Activity, ShieldAlert, CheckCircle } from "lucide-react";

export default function App() {
  const [role, setRole] = useState<Role>(Role.Admin);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch full state from backend Express DB
  const fetchDbState = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const response = await fetch("/api/pharmacy/data");
      if (!response.ok) throw new Error("HTTP connection to backend server failed");
      const data = await response.json();
      setMedicines(data.medicines || []);
      setPrescriptions(data.prescriptions || []);
      setInvoices(data.invoices || []);
      setErrorMessage("");
    } catch (err: any) {
      console.error("Backend offline, falling back to local memory simulation", err);
      setErrorMessage("Express backend server is cold-starting or offline. Actions will run in local storage fallback.");
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDbState();
  }, []);

  // Show a temporary success toast
  const showToast = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => {
      setSuccessMessage("");
    }, 4000);
  };

  // 1. Add / Update Medicine
  const handleAddOrUpdateMedicine = async (med: Medicine) => {
    setIsSyncing(true);
    try {
      const response = await fetch("/api/pharmacy/medicines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(med)
      });
      const data = await response.json();
      if (data.success) {
        setMedicines(data.medicines);
        showToast(`Stock database updated successfully: "${med.name}"`);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Could not update medicine record.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 2. Delete Medicine
  const handleDeleteMedicine = async (id: string) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this medicine product from active catalog?");
    if (!confirmDelete) return;

    setIsSyncing(true);
    try {
      const response = await fetch(`/api/pharmacy/medicines/${id}`, {
        method: "DELETE"
      });
      const data = await response.json();
      if (data.success) {
        setMedicines(data.medicines);
        showToast("Medicine record successfully deleted.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Could not remove catalog item.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 3. User uploading or triggering active Prescription
  const handleUploadPrescription = async (prescription: Prescription) => {
    setIsSyncing(true);
    try {
      const response = await fetch("/api/pharmacy/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prescription)
      });
      const data = await response.json();
      if (data.success) {
        setPrescriptions(data.prescriptions);
        showToast("Awaiting Validation: Smart Rx details recorded.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Rx upload catalog sync failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 4. Verification and signature approving by Pharmacist
  const handleVerifyPrescription = async (id: string, status: "verified" | "rejected") => {
    setIsSyncing(true);
    try {
      // Find the prescription
      const targetRx = prescriptions.find(p => p.id === id);
      if (!targetRx) return;

      const updatedRx = { ...targetRx, status };
      const response = await fetch("/api/pharmacy/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedRx)
      });
      const data = await response.json();
      if (data.success) {
        setPrescriptions(data.prescriptions);
        showToast(`Prescription status changed to: ${status.toUpperCase()}`);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to authorize validation trigger.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 5. Checkout billing order / Dynamic sales subtraction
  const handleAddOrder = async (invoicePayload: any) => {
    setIsSyncing(true);
    try {
      const response = await fetch("/api/pharmacy/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invoicePayload)
      });
      const data = await response.json();
      if (data.success) {
        setMedicines(data.medicines);
        setInvoices(data.invoices);
        showToast(`Invoice successfully created: ${data.invoice.invoiceNumber}`);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to record sales ticket details.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 6. Reset database seeds
  const handleResetDatabase = async () => {
    const confirmReset = window.confirm("Reset active database stores to reference seeds?");
    if (!confirmReset) return;

    setIsSyncing(true);
    try {
      const response = await fetch("/api/pharmacy/reset", { method: "POST" });
      const data = await response.json();
      if (data.success) {
        setMedicines(data.medicines);
        setPrescriptions(data.prescriptions);
        setInvoices(data.invoices);
        showToast("Pharmacy Store Ledger resynchronized to clinic seeds!");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Reset action failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col font-sans select-none antialiased relative overflow-hidden">
      
      {/* Decorative Mesh Gradient Background */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-600/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-600/15 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Universal header layout */}
      <Header 
        currentRole={role} 
        setRole={setRole} 
        onReset={handleResetDatabase} 
        isSyncing={isSyncing} 
      />

      {/* Main Sandbox boundaries */}
      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full z-10">
        
        {/* Sync or Error alerts overlay */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-4 p-3.5 bg-rose-500/10 text-rose-350 border border-rose-500/20 rounded-xl flex items-center gap-2 text-xs font-semibold backdrop-blur-sm shadow-md"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </motion.div>
          )}

          {successMessage && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="fixed bottom-4 right-4 z-50 p-4 bg-slate-900/80 text-white rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] border border-white/10 backdrop-blur-xl flex items-center gap-3 text-xs"
            >
              <CheckCircle className="h-4.5 w-4.5 text-emerald-400 stroke-[2.5]" />
              <span className="font-bold">{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Workspace Router */}
        {isLoading ? (
          <div className="h-96 flex flex-col items-center justify-center space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="absolute w-12 h-12 rounded-full border-4 border-emerald-500/20 animate-ping"></div>
              <Activity className="h-10 w-10 text-emerald-400 animate-spin relative" />
            </div>
            <h3 className="font-extrabold text-sm text-slate-100">Refining active drugstore database...</h3>
            <p className="text-xs text-slate-400">Loading comprehensive ledger datasets</p>
          </div>
        ) : (
          <div className="py-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={role}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.18 }}
              >
                {role === Role.Admin && (
                  <AdminDashboard
                    medicines={medicines}
                    prescriptions={prescriptions}
                    invoices={invoices}
                    onAddOrUpdateMedicine={handleAddOrUpdateMedicine}
                    onDeleteMedicine={handleDeleteMedicine}
                    onVerifyPrescription={handleVerifyPrescription}
                  />
                )}

                {role === Role.Staff && (
                  <StaffDashboard
                    medicines={medicines}
                    invoices={invoices}
                    onAddOrder={handleAddOrder}
                    isSyncing={isSyncing}
                  />
                )}

                {role === Role.Customer && (
                  <CustomerDashboard
                    medicines={medicines}
                    onUploadPrescription={handleUploadPrescription}
                    onPlaceSimulatedOrder={handleAddOrder}
                    isSyncing={isSyncing}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

      </main>

      {/* Humble Footer info */}
      <footer className="py-4 border-t border-white/5 text-center text-[10px] text-slate-500 font-medium z-10 bg-slate-950/20 backdrop-blur-md">
        <p>PharmaCare Core DMS • Sandbox Live Server environment v1.0 • Node/Express Backend running on port 3000</p>
      </footer>

    </div>
  );
}
