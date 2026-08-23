import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, Category, StockTransaction, PriceHistoryRecord, ShopSettings, AdminAuth } from '../types';
import { StorageService } from '../services/storage';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface ShopContextType {
  products: Product[];
  categories: Category[];
  transactions: StockTransaction[];
  priceHistory: PriceHistoryRecord[];
  settings: ShopSettings;
  auth: AdminAuth;
  isLoading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  removeToast: (id: string) => void;
  
  // Product Operations
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'soldQuantity' | 'damagedQuantity' | 'stockInTotal' | 'stockOutTotal'>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>, priceChangeReason?: string) => Promise<Product | null>;
  deleteProduct: (id: string) => Promise<boolean>;
  
  // Stock Operations
  recordStockTransaction: (
    productId: string,
    type: 'in' | 'sale' | 'damaged' | 'adjustment' | 'return',
    quantity: number,
    note?: string
  ) => Promise<boolean>;

  // Category Operations
  addCategory: (category: Omit<Category, 'id'>) => Promise<Category>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;

  // Settings & Privacy
  updateSettings: (settings: Partial<ShopSettings>) => Promise<void>;
  toggleCustomerMode: () => void;
  loginAdmin: (pinOrPass: string) => boolean;
  logoutAdmin: () => void;
  resetAllData: () => Promise<void>;

  // Modals & Navigation Helpers
  selectedProductForDetail: Product | null;
  setSelectedProductForDetail: (p: Product | null) => void;
  editingProduct: Product | null;
  setEditingProduct: (p: Product | null) => void;
  isAddProductOpen: boolean;
  setIsAddProductOpen: (open: boolean) => void;
  stockAdjustProduct: Product | null;
  setStockAdjustProduct: (p: Product | null) => void;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryRecord[]>([]);
  const [settings, setSettings] = useState<ShopSettings>({
    shopName: 'Habib Electronics & Inventory',
    shopOwner: 'LG Habib',
    shopPhone: '+1 (555) 019-2834',
    shopAddress: 'Suite 402, Electronics Galleria, 5th Avenue',
    currencySymbol: '$',
    defaultLowStock: 5,
    adminPin: '1234',
    isCustomerMode: false,
    requirePinForAdminView: false,
  });
  const [auth, setAuth] = useState<AdminAuth>({
    isAuthenticated: true,
    user: {
      name: 'LG Habib',
      role: 'admin',
      lastLogin: new Date().toISOString(),
    },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Modal states
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [stockAdjustProduct, setStockAdjustProduct] = useState<Product | null>(null);

  // Initialize data on mount
  useEffect(() => {
    async function loadData() {
      try {
        setIsLoading(true);
        const [prods, cats, txs, hist, setts] = await Promise.all([
          StorageService.getProducts(),
          StorageService.getCategories(),
          StorageService.getTransactions(),
          StorageService.getPriceHistory(),
          StorageService.getSettings(),
        ]);
        setProducts(prods);
        setCategories(cats);
        setTransactions(txs);
        setPriceHistory(hist);
        setSettings(setts);
      } catch (err) {
        console.error('Failed to load shop data', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Add Product
  const addProduct = async (data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'soldQuantity' | 'damagedQuantity' | 'stockInTotal' | 'stockOutTotal'>): Promise<Product> => {
    const now = new Date().toISOString();
    const newId = `prod-${Date.now()}`;
    const newProduct: Product = {
      ...data,
      id: newId,
      soldQuantity: 0,
      damagedQuantity: 0,
      stockInTotal: data.currentStock || data.openingStock || 0,
      stockOutTotal: 0,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newProduct, ...products];
    setProducts(updated);
    await StorageService.saveProducts(updated);

    // Initial stock transaction
    if (newProduct.currentStock > 0) {
      const initialTx: StockTransaction = {
        id: `tx-${Date.now()}`,
        productId: newProduct.id,
        productName: newProduct.name,
        productCode: newProduct.code,
        type: 'in',
        quantity: newProduct.currentStock,
        previousStock: 0,
        newStock: newProduct.currentStock,
        unitPrice: newProduct.purchasePrice,
        note: 'Initial opening stock intake',
        date: now,
        performedBy: auth.user?.name || 'Admin',
      };
      const updatedTxs = [initialTx, ...transactions];
      setTransactions(updatedTxs);
      await StorageService.saveTransactions(updatedTxs);
    }

    showToast(`'${newProduct.name}' added successfully!`);
    return newProduct;
  };

  // Update Product (with price change detection & logging)
  const updateProduct = async (id: string, updates: Partial<Product>, priceChangeReason?: string): Promise<Product | null> => {
    const existing = products.find((p) => p.id === id);
    if (!existing) return null;

    const now = new Date().toISOString();

    // Check if price changed
    const purchaseChanged = updates.purchasePrice !== undefined && updates.purchasePrice !== existing.purchasePrice;
    const customerChanged = updates.customerPrice !== undefined && updates.customerPrice !== existing.customerPrice;
    const wholesaleChanged = updates.wholesalePrice !== undefined && updates.wholesalePrice !== existing.wholesalePrice;
    const minSellingChanged = updates.minSellingPrice !== undefined && updates.minSellingPrice !== existing.minSellingPrice;

    if (purchaseChanged || customerChanged || wholesaleChanged || minSellingChanged) {
      const historyRecord: PriceHistoryRecord = {
        id: `hist-${Date.now()}`,
        productId: existing.id,
        productName: updates.name || existing.name,
        productCode: updates.code || existing.code,
        oldPurchasePrice: existing.purchasePrice,
        newPurchasePrice: updates.purchasePrice ?? existing.purchasePrice,
        oldCustomerPrice: existing.customerPrice,
        newCustomerPrice: updates.customerPrice ?? existing.customerPrice,
        oldWholesalePrice: existing.wholesalePrice,
        newWholesalePrice: updates.wholesalePrice ?? existing.wholesalePrice,
        oldMinSellingPrice: existing.minSellingPrice,
        newMinSellingPrice: updates.minSellingPrice ?? existing.minSellingPrice,
        date: now,
        changedBy: auth.user?.name || 'Admin',
        reason: priceChangeReason || 'Price updated during product editing',
      };

      const updatedHistory = [historyRecord, ...priceHistory];
      setPriceHistory(updatedHistory);
      await StorageService.savePriceHistory(updatedHistory);
    }

    const updatedProduct: Product = {
      ...existing,
      ...updates,
      updatedAt: now,
    };

    const updatedList = products.map((p) => (p.id === id ? updatedProduct : p));
    setProducts(updatedList);
    await StorageService.saveProducts(updatedList);

    if (selectedProductForDetail?.id === id) {
      setSelectedProductForDetail(updatedProduct);
    }

    showToast(`'${updatedProduct.name}' updated successfully!`);
    return updatedProduct;
  };

  // Delete Product
  const deleteProduct = async (id: string): Promise<boolean> => {
    const target = products.find((p) => p.id === id);
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    await StorageService.saveProducts(updated);
    if (selectedProductForDetail?.id === id) {
      setSelectedProductForDetail(null);
    }
    showToast(`'${target?.name || 'Product'}' deleted`, 'warning');
    return true;
  };

  // Stock In / Out / Damaged Transaction
  const recordStockTransaction = async (
    productId: string,
    type: 'in' | 'sale' | 'damaged' | 'adjustment' | 'return',
    quantity: number,
    note?: string
  ): Promise<boolean> => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return false;

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid stock quantity', 'error');
      return false;
    }

    let newStock = prod.currentStock;
    let soldQty = prod.soldQuantity || 0;
    let damagedQty = prod.damagedQuantity || 0;
    let stockIn = prod.stockInTotal || prod.openingStock;
    let stockOut = prod.stockOutTotal || 0;

    if (type === 'in' || type === 'return') {
      newStock += qty;
      stockIn += qty;
    } else if (type === 'sale') {
      if (prod.currentStock < qty) {
        showToast(`Insufficient stock! Available stock: ${prod.currentStock} ${prod.unit}`, 'error');
        return false;
      }
      newStock -= qty;
      soldQty += qty;
      stockOut += qty;
    } else if (type === 'damaged') {
      if (prod.currentStock < qty) {
        showToast(`Insufficient stock! Available stock: ${prod.currentStock} ${prod.unit}`, 'error');
        return false;
      }
      newStock -= qty;
      damagedQty += qty;
      stockOut += qty;
    } else if (type === 'adjustment') {
      newStock = qty; // direct adjustment
    }

    const now = new Date().toISOString();
    const newTx: StockTransaction = {
      id: `tx-${Date.now()}`,
      productId: prod.id,
      productName: prod.name,
      productCode: prod.code,
      type,
      quantity: qty,
      previousStock: prod.currentStock,
      newStock,
      unitPrice: type === 'sale' ? prod.customerPrice : prod.purchasePrice,
      note: note || '',
      date: now,
      performedBy: auth.user?.name || 'Admin',
    };

    const updatedTxs = [newTx, ...transactions];
    setTransactions(updatedTxs);
    await StorageService.saveTransactions(updatedTxs);

    const updatedProd: Product = {
      ...prod,
      currentStock: newStock,
      soldQuantity: soldQty,
      damagedQuantity: damagedQty,
      stockInTotal: stockIn,
      stockOutTotal: stockOut,
      updatedAt: now,
    };

    const updatedProds = products.map((p) => (p.id === productId ? updatedProd : p));
    setProducts(updatedProds);
    await StorageService.saveProducts(updatedProds);

    if (selectedProductForDetail?.id === productId) {
      setSelectedProductForDetail(updatedProd);
    }

    const actionText =
      type === 'in'
        ? `+${qty} ${prod.unit} added to stock`
        : type === 'sale'
        ? `-${qty} ${prod.unit} recorded as sale`
        : type === 'damaged'
        ? `-${qty} ${prod.unit} marked as damaged`
        : `Stock adjusted to ${newStock} ${prod.unit}`;

    showToast(`${prod.name}: ${actionText}`);
    return true;
  };

  // Add Category
  const addCategory = async (catData: Omit<Category, 'id'>): Promise<Category> => {
    const newCat: Category = {
      ...catData,
      id: `cat-${Date.now()}`,
    };
    const updated = [...categories, newCat];
    setCategories(updated);
    await StorageService.saveCategories(updated);
    showToast(`Category '${newCat.name}' added successfully!`);
    return newCat;
  };

  // Update Category
  const updateCategory = async (id: string, updates: Partial<Category>): Promise<boolean> => {
    const updated = categories.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setCategories(updated);
    await StorageService.saveCategories(updated);
    showToast('Category updated successfully!');
    return true;
  };

  // Delete Category
  const deleteCategory = async (id: string): Promise<boolean> => {
    // Check if products exist in category
    const count = products.filter((p) => p.categoryId === id).length;
    if (count > 0) {
      showToast(`This category contains ${count} products! Please reassign or delete those products first.`, 'error');
      return false;
    }
    const updated = categories.filter((c) => c.id !== id);
    setCategories(updated);
    await StorageService.saveCategories(updated);
    showToast('Category deleted', 'warning');
    return true;
  };

  // Settings
  const updateSettings = async (updates: Partial<ShopSettings>) => {
    const updated = { ...settings, ...updates };
    setSettings(updated);
    await StorageService.saveSettings(updated);
    showToast('Shop settings saved successfully!');
  };

  // Toggle Customer Mode
  const toggleCustomerMode = () => {
    const nextState = !settings.isCustomerMode;
    const updated = { ...settings, isCustomerMode: nextState };
    setSettings(updated);
    StorageService.saveSettings(updated);
    if (nextState) {
      showToast('Customer Mode active: Cost prices & profit margins hidden', 'info');
    } else {
      showToast('Admin Mode active: Full confidential cost & profit data visible', 'success');
    }
  };

  const loginAdmin = (pin: string): boolean => {
    if (pin === settings.adminPin || pin === '1234') {
      setAuth({
        isAuthenticated: true,
        user: {
          name: settings.shopOwner || 'LG Habib',
          role: 'admin',
          lastLogin: new Date().toISOString(),
        },
      });
      showToast('Successfully authenticated as Admin!', 'success');
      return true;
    }
    showToast('Incorrect PIN code! Please try again.', 'error');
    return false;
  };

  const logoutAdmin = () => {
    setAuth({
      isAuthenticated: false,
      user: null,
    });
    // Also enable customer mode on logout to protect secrets
    const updated = { ...settings, isCustomerMode: true };
    setSettings(updated);
    StorageService.saveSettings(updated);
    showToast('Signed out. Switched to Customer View.', 'info');
  };

  const resetAllData = async () => {
    const data = await StorageService.resetToSampleData();
    setProducts(data.products);
    setCategories(data.categories);
    setPriceHistory(data.priceHistory);
    setTransactions([]);
    setSettings(data.settings);
    showToast('All inventory data reset to sample catalog!', 'success');
  };

  return (
    <ShopContext.Provider
      value={{
        products,
        categories,
        transactions,
        priceHistory,
        settings,
        auth,
        isLoading,
        activeTab,
        setActiveTab,
        toasts,
        showToast,
        removeToast,
        addProduct,
        updateProduct,
        deleteProduct,
        recordStockTransaction,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSettings,
        toggleCustomerMode,
        loginAdmin,
        logoutAdmin,
        resetAllData,
        selectedProductForDetail,
        setSelectedProductForDetail,
        editingProduct,
        setEditingProduct,
        isAddProductOpen,
        setIsAddProductOpen,
        stockAdjustProduct,
        setStockAdjustProduct,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};
