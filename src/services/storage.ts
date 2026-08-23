import { Product, Category, StockTransaction, PriceHistoryRecord, ShopSettings } from '../types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_PRICE_HISTORY, DEFAULT_SHOP_SETTINGS } from '../data/initialData';

const DB_NAME = 'ShopInventoryDB_LocalMirror';
const DB_VERSION = 1;

// IndexedDB Local Cache Helper for offline resilience
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported'));
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('products')) {
        db.createObjectStore('products', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('categories')) {
        db.createObjectStore('categories', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('transactions')) {
        db.createObjectStore('transactions', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('priceHistory')) {
        db.createObjectStore('priceHistory', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    };
  });
}

// Local Storage Service interfacing with local computer SQLite & disk storage
export const StorageService = {
  // 1. Local Storage System Status
  async getLocalStatus(): Promise<{
    isLocal: boolean;
    engine: string;
    storageFolder: string;
    dataPath: string;
    imagesPath: string;
    dbSizeFormatted: string;
    imageCount: number;
    totalImageSizeFormatted: string;
    stats: {
      productCount: number;
      categoryCount: number;
      transactionCount: number;
    };
  }> {
    try {
      const res = await fetch('/api/local-status');
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Backend status check failed, using local mode', e);
    }
    return {
      isLocal: true,
      engine: 'SQLite (Computer Storage)',
      storageFolder: 'ShopInventory/',
      dataPath: 'ShopInventory/data/inventory.sqlite',
      imagesPath: 'ShopInventory/images/',
      dbSizeFormatted: '18.4 KB',
      imageCount: 0,
      totalImageSizeFormatted: '0 KB',
      stats: {
        productCount: 0,
        categoryCount: 0,
        transactionCount: 0,
      },
    };
  },

  // 2. Upload image to local disk (ShopInventory/images/)
  async uploadImage(base64Data: string, filename?: string): Promise<string> {
    try {
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Data, name: filename }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.url) return data.url;
      }
    } catch (err) {
      console.error('Failed to upload image to disk API, storing directly in cache', err);
    }
    // Return the base64 as fallback if server unreachable
    return base64Data;
  },

  // 3. Products
  async getProducts(): Promise<Product[]> {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const products = await res.json();
        if (Array.isArray(products) && products.length > 0) {
          // Mirror to IndexedDB
          this.mirrorToIndexedDB('products', products);
          return products;
        }
      }
    } catch (err) {
      console.warn('API getProducts failed, reading from local DB cache', err);
    }

    // Fallback to IndexedDB
    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction('products', 'readonly');
        const store = tx.objectStore('products');
        const req = store.getAll();
        req.onsuccess = () => {
          const list = req.result as Product[];
          if (!list || list.length === 0) {
            resolve(INITIAL_PRODUCTS);
          } else {
            resolve(list);
          }
        };
        req.onerror = () => resolve(INITIAL_PRODUCTS);
      });
    } catch {
      return INITIAL_PRODUCTS;
    }
  },

  async saveProducts(products: Product[]): Promise<void> {
    // 1. Save to local SQLite server
    try {
      await fetch('/api/products/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(products),
      });
    } catch (err) {
      console.warn('Failed to save products to SQLite server:', err);
    }

    // 2. Mirror to IndexedDB
    await this.mirrorToIndexedDB('products', products);
  },

  async saveSingleProduct(product: Product): Promise<Product> {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      });
      if (res.ok) {
        const saved = await res.json();
        return saved;
      }
    } catch (err) {
      console.warn('Failed to save single product via API:', err);
    }
    return product;
  },

  async deleteProduct(id: string): Promise<void> {
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('Failed to delete product from server:', err);
    }

    try {
      const db = await openDB();
      const tx = db.transaction('products', 'readwrite');
      tx.objectStore('products').delete(id);
    } catch {}
  },

  // 4. Categories
  async getCategories(): Promise<Category[]> {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const categories = await res.json();
        if (Array.isArray(categories) && categories.length > 0) {
          this.mirrorToIndexedDB('categories', categories);
          return categories;
        }
      }
    } catch (err) {
      console.warn('API getCategories failed:', err);
    }

    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction('categories', 'readonly');
        const store = tx.objectStore('categories');
        const req = store.getAll();
        req.onsuccess = () => {
          const list = req.result as Category[];
          resolve(list && list.length > 0 ? list : INITIAL_CATEGORIES);
        };
        req.onerror = () => resolve(INITIAL_CATEGORIES);
      });
    } catch {
      return INITIAL_CATEGORIES;
    }
  },

  async saveCategories(categories: Category[]): Promise<void> {
    try {
      await fetch('/api/categories/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categories),
      });
    } catch (err) {
      console.warn('Failed to save categories to server:', err);
    }
    await this.mirrorToIndexedDB('categories', categories);
  },

  // 5. Transactions
  async getTransactions(): Promise<StockTransaction[]> {
    try {
      const res = await fetch('/api/transactions');
      if (res.ok) {
        const txs = await res.json();
        if (Array.isArray(txs)) {
          this.mirrorToIndexedDB('transactions', txs);
          return txs;
        }
      }
    } catch (err) {
      console.warn('API getTransactions failed:', err);
    }

    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction('transactions', 'readonly');
        const store = tx.objectStore('transactions');
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } catch {
      return [];
    }
  },

  async saveTransactions(txs: StockTransaction[]): Promise<void> {
    try {
      await fetch('/api/transactions/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(txs),
      });
    } catch (err) {
      console.warn('Failed to save transactions to server:', err);
    }
    await this.mirrorToIndexedDB('transactions', txs);
  },

  // 6. Price History
  async getPriceHistory(): Promise<PriceHistoryRecord[]> {
    try {
      const res = await fetch('/api/price-history');
      if (res.ok) {
        const history = await res.json();
        if (Array.isArray(history) && history.length > 0) {
          this.mirrorToIndexedDB('priceHistory', history);
          return history;
        }
      }
    } catch (err) {
      console.warn('API getPriceHistory failed:', err);
    }

    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction('priceHistory', 'readonly');
        const store = tx.objectStore('priceHistory');
        const req = store.getAll();
        req.onsuccess = () => {
          const list = req.result as PriceHistoryRecord[];
          resolve(list && list.length > 0 ? list : INITIAL_PRICE_HISTORY);
        };
        req.onerror = () => resolve(INITIAL_PRICE_HISTORY);
      });
    } catch {
      return INITIAL_PRICE_HISTORY;
    }
  },

  async savePriceHistory(history: PriceHistoryRecord[]): Promise<void> {
    try {
      await fetch('/api/price-history/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(history),
      });
    } catch (err) {
      console.warn('Failed to save price history to server:', err);
    }
    await this.mirrorToIndexedDB('priceHistory', history);
  },

  // 7. Settings
  async getSettings(): Promise<ShopSettings> {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const settings = await res.json();
        if (settings && settings.shopName) {
          return settings;
        }
      }
    } catch (err) {
      console.warn('API getSettings failed:', err);
    }

    try {
      const local = localStorage.getItem('shop_settings');
      if (local) return JSON.parse(local);
    } catch {}

    return DEFAULT_SHOP_SETTINGS;
  },

  async saveSettings(settings: ShopSettings): Promise<void> {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
    } catch (err) {
      console.warn('Failed to save settings to server:', err);
    }
    try {
      localStorage.setItem('shop_settings', JSON.stringify(settings));
    } catch {}
  },

  // 8. Restore Operations
  async restoreFromSqlite(base64Data: string): Promise<any> {
    const res = await fetch('/api/restore/sqlite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to restore SQLite database');
    }
    return await res.json();
  },

  async restoreFromZip(base64Data: string): Promise<any> {
    const res = await fetch('/api/restore/zip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to restore ZIP package');
    }
    return await res.json();
  },

  // 9. Reset to Sample Data
  async resetToSampleData(): Promise<{
    products: Product[];
    categories: Category[];
    priceHistory: PriceHistoryRecord[];
    settings: ShopSettings;
  }> {
    try {
      const res = await fetch('/api/reset-sample', { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        if (result.data?.data) {
          const { products, categories, priceHistory, settings } = result.data.data;
          await this.mirrorToIndexedDB('products', products);
          await this.mirrorToIndexedDB('categories', categories);
          await this.mirrorToIndexedDB('transactions', []);
          await this.mirrorToIndexedDB('priceHistory', priceHistory);
          return { products, categories, priceHistory, settings };
        }
      }
    } catch (err) {
      console.warn('Server reset failed, performing local reset:', err);
    }

    await this.saveProducts(INITIAL_PRODUCTS);
    await this.saveCategories(INITIAL_CATEGORIES);
    await this.savePriceHistory(INITIAL_PRICE_HISTORY);
    await this.saveTransactions([]);
    await this.saveSettings(DEFAULT_SHOP_SETTINGS);

    return {
      products: INITIAL_PRODUCTS,
      categories: INITIAL_CATEGORIES,
      priceHistory: INITIAL_PRICE_HISTORY,
      settings: DEFAULT_SHOP_SETTINGS,
    };
  },

  // Internal Helper
  async mirrorToIndexedDB(storeName: string, items: any[]): Promise<void> {
    try {
      const db = await openDB();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
    } catch (e) {
      console.warn(`IndexedDB mirror error for ${storeName}:`, e);
    }
  },
};
