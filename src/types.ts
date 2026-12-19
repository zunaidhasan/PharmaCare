export enum Role {
  Admin = "Admin",
  Staff = "Staff",
  Customer = "Customer"
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  createdAt: string;
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  category: string;
  strength: string;
  form: string;
  stock: number;
  minStock: number;
  price: number;
  expiryDate: string;
  shelfLocation: string;
  requiresPrescription: boolean;
  sideEffects?: string;
}

export interface ExtractedMedicine {
  medicineName: string;
  dosage: string;
  qty: number;
  confidence: number; // 0 to 1
  matchedInventoryId?: string;
  inventoryItem?: Medicine;
}

export interface Prescription {
  id: string;
  userId?: string;
  customerName: string;
  doctorName?: string;
  date: string;
  imageUrl?: string;
  extractedDetails: ExtractedMedicine[];
  status: "pending" | "verified" | "filled" | "rejected";
  notes?: string;
}

export interface OrderItem {
  medicineId: string;
  name: string;
  price: number;
  qty: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  date: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: "paid" | "pending" | "cancelled";
  paymentMethod: "Cash" | "Card" | "Mobile Pay";
  servedBy: string;
}

export interface PublicSummary {
  totalMedicines: number;
  totalCategories: number;
  categories: string[];
  prescriptionItems: number;
  otcItems: number;
}

export interface AppState {
  medicines: Medicine[];
  prescriptions: Prescription[];
  invoices: Invoice[];
  users?: AuthUser[];
}
