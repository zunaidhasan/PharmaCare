import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Package,
  FileCheck,
  Users,
  Settings,
  ShoppingCart,
  Receipt,
  ClipboardList,
  MapPin,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Role,
  AuthUser,
  Medicine,
  Prescription,
  Invoice,
  OrderItem,
  PublicSummary,
} from "./types";
import LandingPage from "./components/LandingPage";
import LoginConsole from "./components/LoginConsole";
import WorkspaceShell, { NavItem } from "./components/WorkspaceShell";
import AdminDashboard, { AdminSection } from "./components/AdminDashboard";
import StaffDashboard, { StaffSection } from "./components/StaffDashboard";
import CustomerDashboard, { CustomerSection } from "./components/CustomerDashboard";

type AppView = "landing" | "login" | "app";

interface ToastState {
  message: string;
  tone: "success" | "error";
}

export default function App() {
  const [view, setView] = useState<AppView>("landing");
  const [preferredRole, setPreferredRole] = useState<Role | undefined>(undefined);

  // In-memory auth session (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  // Active workspace sidebar section
  const [activeNav, setActiveNav] = useState<string>("overview");

  // Public landing summary
  const [publicSummary, setPublicSummary] = useState<PublicSummary | null>(null);

  // Protected pharmacy state
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  const refreshPublicSummary = useCallback((medList: Medicine[]) => {
    const categories = Array.from(new Set(medList.map((m) => m.category)));
    const prescriptionItems = medList.filter((m) => m.requiresPrescription).length;
    setPublicSummary({
      totalMedicines: medList.length,
      totalCategories: categories.length,
      categories,
      prescriptionItems,
      otcItems: medList.length - prescriptionItems,
    });
  }, []);

  // Load safe aggregate catalog metrics for the Landing Page
  useEffect(() => {
    fetch("/api/pharmacy/public-summary")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setPublicSummary(data);
      })
      .catch(() => {
        // Silent fallback to defaults on LandingPage
      });
  }, []);

  // Enforce guard: any management view must pass through Login Console
  const effectiveView: AppView = view === "app" && (!authToken || !currentUser) ? "login" : view;

  const navigateToLogin = (role?: Role) => {
    setPreferredRole(role);
    setView("login");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateToHome = () => {
    setView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fetchProtectedData = useCallback(
    async (token: string) => {
      setIsLoadingData(true);
      try {
        const res = await fetch("/api/pharmacy/data", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAuthToken(null);
          setCurrentUser(null);
          setView("login");
          notify("Session expired. Please sign in again.", "error");
          return;
        }
        const data = await res.json();
        setMedicines(data.medicines || []);
        setPrescriptions(data.prescriptions || []);
        setInvoices(data.invoices || []);
        setUsers(data.users || []);
      } catch {
        notify("Unable to load pharmacy records from the server.", "error");
      } finally {
        setIsLoadingData(false);
      }
    },
    [notify]
  );

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setCurrentUser(user);
    if (user.role === Role.Admin) {
      setActiveNav("overview");
    } else if (user.role === Role.Staff) {
      setActiveNav("pos");
    } else {
      setActiveNav("catalog");
    }
    setView("app");
    notify(`Signed in as ${user.name} (${user.role}).`);
    fetchProtectedData(token);
  };

  const handleSignOut = async () => {
    if (authToken) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Proceed with local session clear regardless
      }
    }
    setAuthToken(null);
    setCurrentUser(null);
    setMedicines([]);
    setPrescriptions([]);
    setInvoices([]);
    setUsers([]);
    setPreferredRole(undefined);
    setView("login");
    notify("You have been signed out.");
  };

  const authHeaders = useMemo(
    () => ({
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    }),
    [authToken]
  );

  // Admin: Add / Update Medicine
  const handleAddOrUpdateMedicine = async (med: Medicine) => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/medicines", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(med),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMedicines(data.medicines);
        refreshPublicSummary(data.medicines);
        notify(`Saved "${med.name}" to inventory ledger.`);
      } else {
        notify(data.message || "Could not save medicine.", "error");
      }
    } catch {
      notify("Network error while saving medicine.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Admin: Delete Medicine
  const handleDeleteMedicine = async (id: string) => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/pharmacy/medicines/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMedicines(data.medicines);
        refreshPublicSummary(data.medicines);
        notify("Medicine removed from active catalog.");
      } else {
        notify(data.message || "Could not remove medicine.", "error");
      }
    } catch {
      notify("Network error while deleting medicine.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Prescription verification (Admin / Staff)
  const handleVerifyPrescription = async (id: string, status: "verified" | "rejected" | "filled") => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/prescriptions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPrescriptions(data.prescriptions);
        notify(`Prescription marked as ${status}.`);
      } else {
        notify(data.message || "Could not update prescription status.", "error");
      }
    } catch {
      notify("Network error while updating prescription.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Customer: Upload Prescription
  const handleUploadPrescription = async (prescription: Prescription): Promise<boolean> => {
    if (!authToken) return false;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/prescriptions", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(prescription),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPrescriptions(data.prescriptions);
        notify("Prescription submitted for pharmacist verification.");
        return true;
      }
      notify(data.message || "Could not submit prescription.", "error");
      return false;
    } catch {
      notify("Network error while submitting prescription.", "error");
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Admin / Staff POS Order
  const handleAddOrder = async (invoicePayload: {
    customerName: string;
    customerPhone: string;
    items: OrderItem[];
    discount: number;
    paymentMethod: "Cash" | "Card" | "Mobile Pay";
  }): Promise<boolean> => {
    if (!authToken) return false;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/orders", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(invoicePayload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMedicines(data.medicines);
        setInvoices(data.invoices);
        notify(`Issued invoice ${data.invoice.invoiceNumber}.`);
        return true;
      }
      notify(data.message || "Could not complete sale.", "error");
      return false;
    } catch {
      notify("Network error while recording invoice.", "error");
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Customer Order Request
  const handleCustomerOrder = async (items: { medicineId: string; qty: number }[]): Promise<boolean> => {
    if (!authToken) return false;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/customer-orders", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMedicines(data.medicines);
        setInvoices(data.invoices);
        notify(`Order request ${data.invoice.invoiceNumber} submitted for review.`);
        return true;
      }
      notify(data.message || "Could not place order.", "error");
      return false;
    } catch {
      notify("Network error while placing order.", "error");
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  // Update invoice status (Admin / Staff)
  const handleUpdateInvoiceStatus = async (id: string, status: "paid" | "pending" | "cancelled") => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/invoices/status", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setInvoices(data.invoices);
        notify(`Invoice status updated to ${status}.`);
      } else {
        notify(data.message || "Could not update invoice status.", "error");
      }
    } catch {
      notify("Network error while updating invoice.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Admin: Create Staff/Admin/Customer Account
  const handleCreateUser = async (payload: {
    name: string;
    email: string;
    password: string;
    role: Role;
    phone: string;
  }): Promise<string | null> => {
    if (!authToken) return "Not authenticated.";
    setIsSyncing(true);
    try {
      const res = await fetch("/api/auth/staff", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(data.users);
        notify(`Created ${payload.role} account for ${payload.name}.`);
        return null;
      }
      return data.message || "Could not create account.";
    } catch {
      return "Network error while creating account.";
    } finally {
      setIsSyncing(false);
    }
  };

  // Admin: Delete user
  const handleDeleteUser = async (id: string) => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/auth/users/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(data.users);
        notify("User account removed.");
      } else {
        notify(data.message || "Could not remove user account.", "error");
      }
    } catch {
      notify("Network error while removing user.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  // Admin: Reset seed data
  const handleResetDatabase = async () => {
    if (!authToken) return;
    setIsSyncing(true);
    try {
      const res = await fetch("/api/pharmacy/reset", {
        method: "POST",
        headers: authHeaders,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMedicines(data.medicines);
        setPrescriptions(data.prescriptions);
        setInvoices(data.invoices);
        setUsers(data.users || users);
        refreshPublicSummary(data.medicines);
        notify("Catalog and ledger restored to reference seeds.");
      } else {
        notify(data.message || "Reset failed.", "error");
      }
    } catch {
      notify("Network error while resetting database.", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  const pendingRxCount = useMemo(
    () => prescriptions.filter((p) => p.status === "pending").length,
    [prescriptions]
  );

  const navItems: NavItem[] = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === Role.Admin) {
      return [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "inventory", label: "Inventory Ledger", icon: Package, count: medicines.length },
        { id: "prescriptions", label: "Rx Verification", icon: FileCheck, count: pendingRxCount },
        { id: "pos", label: "Point of Sale", icon: ShoppingCart },
        { id: "invoices", label: "Invoices", icon: Receipt, count: invoices.length },
        { id: "team", label: "Team Accounts", icon: Users, count: users.length },
        { id: "settings", label: "Data Controls", icon: Settings },
      ];
    }
    if (currentUser.role === Role.Staff) {
      return [
        { id: "pos", label: "Point of Sale", icon: ShoppingCart },
        { id: "invoices", label: "Invoices", icon: Receipt, count: invoices.length },
        { id: "prescriptions", label: "Rx Queue", icon: ClipboardList, count: pendingRxCount },
        { id: "lookup", label: "Shelf Lookup", icon: MapPin },
      ];
    }
    return [
      { id: "catalog", label: "Medicine Catalog", icon: Package },
      { id: "upload", label: "Upload Prescription", icon: Upload },
      { id: "orders", label: "My Orders & Rx", icon: Receipt },
    ];
  }, [currentUser, medicines.length, pendingRxCount, invoices.length, users.length]);

  const workspaceLabel = currentUser
    ? currentUser.role === Role.Admin
      ? "Admin Console"
      : currentUser.role === Role.Staff
      ? "Staff Portal"
      : "Patient Portal"
    : "";

  return (
    <>
      {effectiveView === "landing" && (
        <LandingPage summary={publicSummary} onNavigateLogin={navigateToLogin} />
      )}

      {effectiveView === "login" && (
        <LoginConsole
          preferredRole={preferredRole}
          onBackToLanding={navigateToHome}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {effectiveView === "app" && currentUser && authToken && (
        <WorkspaceShell
          user={currentUser}
          workspaceLabel={workspaceLabel}
          navItems={navItems}
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          onSignOut={handleSignOut}
          onBackHome={navigateToHome}
        >
          {isLoadingData ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 text-sm text-[#5C7077]">
              <Loader2 className="h-6 w-6 text-[#0D6E64] animate-spin" />
              <span>Loading pharmacy workspace...</span>
            </div>
          ) : currentUser.role === Role.Admin ? (
            activeNav === "pos" || activeNav === "invoices" ? (
              <StaffDashboard
                section={activeNav as StaffSection}
                medicines={medicines}
                invoices={invoices}
                prescriptions={prescriptions}
                staffName={currentUser.name}
                isSyncing={isSyncing}
                onAddOrder={handleAddOrder}
                onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
                onVerifyPrescription={handleVerifyPrescription}
                onNotify={notify}
              />
            ) : (
              <AdminDashboard
                section={activeNav as AdminSection}
                onChangeSection={(sec) => setActiveNav(sec)}
                medicines={medicines}
                prescriptions={prescriptions}
                invoices={invoices}
                users={users}
                currentUserId={currentUser.id}
                isSyncing={isSyncing}
                onAddOrUpdateMedicine={handleAddOrUpdateMedicine}
                onDeleteMedicine={handleDeleteMedicine}
                onVerifyPrescription={handleVerifyPrescription}
                onCreateUser={handleCreateUser}
                onDeleteUser={handleDeleteUser}
                onResetDatabase={handleResetDatabase}
              />
            )
          ) : currentUser.role === Role.Staff ? (
            <StaffDashboard
              section={activeNav as StaffSection}
              medicines={medicines}
              invoices={invoices}
              prescriptions={prescriptions}
              staffName={currentUser.name}
              isSyncing={isSyncing}
              onAddOrder={handleAddOrder}
              onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              onVerifyPrescription={handleVerifyPrescription}
              onNotify={notify}
            />
          ) : (
            <CustomerDashboard
              section={activeNav as CustomerSection}
              onChangeSection={(sec) => setActiveNav(sec)}
              authToken={authToken}
              customerName={currentUser.name}
              medicines={medicines}
              prescriptions={prescriptions}
              invoices={invoices}
              isSyncing={isSyncing}
              onUploadPrescription={handleUploadPrescription}
              onPlaceOrder={handleCustomerOrder}
              onNotify={notify}
            />
          )}
        </WorkspaceShell>
      )}

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            className={`fixed bottom-5 right-5 z-[60] max-w-sm px-4 py-3 rounded-lg border shadow-lg text-sm flex items-center gap-2.5 print:hidden ${
              toast.tone === "error"
                ? "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                : "bg-[#0D1B1E] border-[#1F3A40] text-white"
            }`}
          >
            {toast.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#7AD2C6] shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
