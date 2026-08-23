import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_PRICE_HISTORY, DEFAULT_SHOP_SETTINGS } from '../src/data/initialData';
import { Product, Category, StockTransaction, PriceHistoryRecord, ShopSettings } from '../src/types';

// Dedicated local directories
export const WORKSPACE_ROOT = process.cwd();
export const DATA_DIR = path.join(WORKSPACE_ROOT, 'ShopInventory', 'data');
export const IMAGES_DIR = path.join(WORKSPACE_ROOT, 'ShopInventory', 'images');
export const DB_FILE_PATH = path.join(DATA_DIR, 'inventory.sqlite');
export const JSON_BACKUP_PATH = path.join(DATA_DIR, 'inventory.json');

let dbInstance: Database | null = null;
let SQL: any = null;

// Ensure directories exist
export function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }
}

// Initialize SQLite database
export async function getDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  ensureDirectories();

  if (!SQL) {
    SQL = await initSqlJs();
  }

  let dbBuffer: Buffer | null = null;
  if (fs.existsSync(DB_FILE_PATH)) {
    try {
      dbBuffer = fs.readFileSync(DB_FILE_PATH);
    } catch (e) {
      console.error('Failed reading existing sqlite file:', e);
    }
  }

  dbInstance = dbBuffer ? new SQL.Database(dbBuffer) : new SQL.Database();
  initializeTables(dbInstance);

  return dbInstance;
}

function initializeTables(db: Database) {
  // Create tables if they do not exist
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nameEn TEXT,
      slug TEXT,
      iconName TEXT,
      color TEXT,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      categoryId TEXT,
      brand TEXT,
      model TEXT,
      description TEXT,
      images TEXT,
      primaryImage TEXT,
      purchasePrice REAL DEFAULT 0,
      customerPrice REAL DEFAULT 0,
      wholesalePrice REAL DEFAULT 0,
      minSellingPrice REAL DEFAULT 0,
      openingStock REAL DEFAULT 0,
      currentStock REAL DEFAULT 0,
      lowStockThreshold REAL DEFAULT 5,
      unit TEXT DEFAULT 'পিস',
      soldQuantity REAL DEFAULT 0,
      damagedQuantity REAL DEFAULT 0,
      stockInTotal REAL DEFAULT 0,
      stockOutTotal REAL DEFAULT 0,
      notes TEXT,
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      productId TEXT NOT NULL,
      productName TEXT,
      productCode TEXT,
      type TEXT NOT NULL,
      quantity REAL NOT NULL,
      previousStock REAL DEFAULT 0,
      newStock REAL DEFAULT 0,
      unitPrice REAL DEFAULT 0,
      note TEXT,
      date TEXT,
      performedBy TEXT
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id TEXT PRIMARY KEY,
      productId TEXT NOT NULL,
      productName TEXT,
      productCode TEXT,
      oldPurchasePrice REAL DEFAULT 0,
      newPurchasePrice REAL DEFAULT 0,
      oldCustomerPrice REAL DEFAULT 0,
      newCustomerPrice REAL DEFAULT 0,
      oldWholesalePrice REAL DEFAULT 0,
      newWholesalePrice REAL DEFAULT 0,
      oldMinSellingPrice REAL DEFAULT 0,
      newMinSellingPrice REAL DEFAULT 0,
      date TEXT,
      changedBy TEXT,
      reason TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Check if categories table is empty, if so seed initial data
  const catCountRes = db.exec('SELECT COUNT(*) as count FROM categories');
  const catCount = catCountRes[0]?.values[0]?.[0] as number;
  if (catCount === 0) {
    seedInitialData(db);
  }

  saveDatabaseToFile(db);
}

function seedInitialData(db: Database) {
  // Seed Categories
  const catStmt = db.prepare(`
    INSERT INTO categories (id, name, nameEn, slug, iconName, color, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of INITIAL_CATEGORIES) {
    catStmt.run([c.id, c.name, c.nameEn, c.slug, c.iconName, c.color, c.description || '']);
  }
  catStmt.free();

  // Seed Products
  const prodStmt = db.prepare(`
    INSERT INTO products (
      id, name, code, categoryId, brand, model, description, images, primaryImage,
      purchasePrice, customerPrice, wholesalePrice, minSellingPrice,
      openingStock, currentStock, lowStockThreshold, unit,
      soldQuantity, damagedQuantity, stockInTotal, stockOutTotal,
      notes, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of INITIAL_PRODUCTS) {
    prodStmt.run([
      p.id,
      p.name,
      p.code,
      p.categoryId,
      p.brand,
      p.model,
      p.description,
      JSON.stringify(p.images || []),
      p.primaryImage,
      p.purchasePrice,
      p.customerPrice,
      p.wholesalePrice,
      p.minSellingPrice,
      p.openingStock,
      p.currentStock,
      p.lowStockThreshold,
      p.unit,
      p.soldQuantity || 0,
      p.damagedQuantity || 0,
      p.stockInTotal || p.openingStock,
      p.stockOutTotal || 0,
      p.notes || '',
      p.createdAt,
      p.updatedAt,
    ]);
  }
  prodStmt.free();

  // Seed Price History
  const histStmt = db.prepare(`
    INSERT INTO price_history (
      id, productId, productName, productCode,
      oldPurchasePrice, newPurchasePrice,
      oldCustomerPrice, newCustomerPrice,
      oldWholesalePrice, newWholesalePrice,
      oldMinSellingPrice, newMinSellingPrice,
      date, changedBy, reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const h of INITIAL_PRICE_HISTORY) {
    histStmt.run([
      h.id,
      h.productId,
      h.productName,
      h.productCode,
      h.oldPurchasePrice,
      h.newPurchasePrice,
      h.oldCustomerPrice,
      h.newCustomerPrice,
      h.oldWholesalePrice,
      h.newWholesalePrice,
      h.oldMinSellingPrice || 0,
      h.newMinSellingPrice || 0,
      h.date,
      h.changedBy,
      h.reason || '',
    ]);
  }
  histStmt.free();

  // Seed Settings
  const settStmt = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
  settStmt.run(['shop_settings', JSON.stringify(DEFAULT_SHOP_SETTINGS)]);
  settStmt.free();
}

// Persist SQLite DB to local disk file
export function saveDatabaseToFile(db: Database) {
  try {
    ensureDirectories();
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_FILE_PATH, buffer);

    // Also mirror to JSON for quick recovery and inspectability
    const jsonDump = exportFullDatabaseAsJson(db);
    fs.writeFileSync(JSON_BACKUP_PATH, JSON.stringify(jsonDump, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving SQLite to file:', err);
  }
}

// Export Full JSON for Backup
export function exportFullDatabaseAsJson(db: Database) {
  const products = getAllProductsFromDb(db);
  const categories = getAllCategoriesFromDb(db);
  const transactions = getAllTransactionsFromDb(db);
  const priceHistory = getAllPriceHistoryFromDb(db);
  const settings = getSettingsFromDb(db);

  return {
    version: '3.0-sqlite',
    exportDate: new Date().toISOString(),
    engine: 'SQLite Local Storage',
    dataPath: 'ShopInventory/data/inventory.sqlite',
    imagesPath: 'ShopInventory/images/',
    data: {
      products,
      categories,
      transactions,
      priceHistory,
      settings,
    },
  };
}

// Database Helpers
export function getAllProductsFromDb(db: Database): Product[] {
  const stmt = db.prepare('SELECT * FROM products ORDER BY createdAt DESC');
  const products: Product[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    let images: string[] = [];
    try {
      images = JSON.parse(row.images || '[]');
    } catch {
      images = [];
    }
    products.push({
      ...row,
      images,
      purchasePrice: Number(row.purchasePrice || 0),
      customerPrice: Number(row.customerPrice || 0),
      wholesalePrice: Number(row.wholesalePrice || 0),
      minSellingPrice: Number(row.minSellingPrice || 0),
      openingStock: Number(row.openingStock || 0),
      currentStock: Number(row.currentStock || 0),
      lowStockThreshold: Number(row.lowStockThreshold || 5),
      soldQuantity: Number(row.soldQuantity || 0),
      damagedQuantity: Number(row.damagedQuantity || 0),
      stockInTotal: Number(row.stockInTotal || 0),
      stockOutTotal: Number(row.stockOutTotal || 0),
    });
  }
  stmt.free();
  return products;
}

export function getAllCategoriesFromDb(db: Database): Category[] {
  const stmt = db.prepare('SELECT * FROM categories');
  const categories: Category[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    categories.push(row);
  }
  stmt.free();
  return categories;
}

export function getAllTransactionsFromDb(db: Database): StockTransaction[] {
  const stmt = db.prepare('SELECT * FROM transactions ORDER BY date DESC');
  const txs: StockTransaction[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    txs.push({
      ...row,
      quantity: Number(row.quantity || 0),
      previousStock: Number(row.previousStock || 0),
      newStock: Number(row.newStock || 0),
      unitPrice: Number(row.unitPrice || 0),
    });
  }
  stmt.free();
  return txs;
}

export function getAllPriceHistoryFromDb(db: Database): PriceHistoryRecord[] {
  const stmt = db.prepare('SELECT * FROM price_history ORDER BY date DESC');
  const records: PriceHistoryRecord[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    records.push({
      ...row,
      oldPurchasePrice: Number(row.oldPurchasePrice || 0),
      newPurchasePrice: Number(row.newPurchasePrice || 0),
      oldCustomerPrice: Number(row.oldCustomerPrice || 0),
      newCustomerPrice: Number(row.newCustomerPrice || 0),
      oldWholesalePrice: Number(row.oldWholesalePrice || 0),
      newWholesalePrice: Number(row.newWholesalePrice || 0),
      oldMinSellingPrice: Number(row.oldMinSellingPrice || 0),
      newMinSellingPrice: Number(row.newMinSellingPrice || 0),
    });
  }
  stmt.free();
  return records;
}

export function getSettingsFromDb(db: Database): ShopSettings {
  const stmt = db.prepare("SELECT value FROM settings WHERE key = 'shop_settings'");
  let result = DEFAULT_SHOP_SETTINGS;
  if (stmt.step()) {
    const row = stmt.getAsObject() as any;
    try {
      result = JSON.parse(row.value);
    } catch {}
  }
  stmt.free();
  return result;
}

// Reset in-memory instance (e.g. after database restore)
export function resetDbInstance(newDb: Database) {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {}
  }
  dbInstance = newDb;
  saveDatabaseToFile(newDb);
}
