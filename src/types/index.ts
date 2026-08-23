export interface Product {
  id: string;
  name: string; // e.g. Samsung A25 Display
  code: string; // SKU / Barcode, e.g. DIS-SAM-A25
  categoryId: string;
  brand: string; // e.g. Samsung
  model: string; // e.g. A25 5G
  description: string;
  images: string[];
  primaryImage: string;
  purchasePrice: number; // ক্রয়মূল্য (৳)
  customerPrice: number; // কাস্টমার রেট / খুচরা বিক্রয়মূল্য (৳)
  wholesalePrice: number; // পাইকারি / হোলসেল রেট (৳)
  minSellingPrice: number; // সর্বনিম্ন বিক্রয়মূল্য (৳)
  openingStock: number;
  currentStock: number;
  lowStockThreshold: number; // স্টক অ্যালার্ট লেভেল (default: 5)
  unit: string; // পিস / pcs, প্যাকেট, ইত্যাদি
  soldQuantity: number;
  damagedQuantity: number;
  stockInTotal: number;
  stockOutTotal: number;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface Category {
  id: string;
  name: string; // e.g. মোবাইল ডিসপ্লে, ব্যাটারি
  nameEn: string;
  slug: string;
  iconName: string;
  color: string;
  description?: string;
}

export interface StockTransaction {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  type: 'in' | 'sale' | 'damaged' | 'adjustment' | 'return';
  quantity: number;
  previousStock: number;
  newStock: number;
  unitPrice?: number;
  note?: string;
  date: string;
  performedBy: string;
}

export interface PriceHistoryRecord {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  oldPurchasePrice: number;
  newPurchasePrice: number;
  oldCustomerPrice: number;
  newCustomerPrice: number;
  oldWholesalePrice: number;
  newWholesalePrice: number;
  oldMinSellingPrice?: number;
  newMinSellingPrice?: number;
  date: string;
  changedBy: string;
  reason?: string;
}

export interface ShopSettings {
  shopName: string;
  shopOwner: string;
  shopPhone: string;
  shopAddress: string;
  currencySymbol: string;
  defaultLowStock: number;
  adminPin: string;
  isCustomerMode: boolean; // Hide purchase price and profit
  requirePinForAdminView: boolean;
}

export interface AdminAuth {
  isAuthenticated: boolean;
  user: {
    name: string;
    role: 'admin' | 'manager' | 'staff';
    lastLogin: string;
  } | null;
}
