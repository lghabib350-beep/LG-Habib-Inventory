import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';
import {
  getDatabase,
  saveDatabaseToFile,
  resetDbInstance,
  exportFullDatabaseAsJson,
  getAllProductsFromDb,
  getAllCategoriesFromDb,
  getAllTransactionsFromDb,
  getAllPriceHistoryFromDb,
  getSettingsFromDb,
  DATA_DIR,
  IMAGES_DIR,
  DB_FILE_PATH,
  JSON_BACKUP_PATH,
  ensureDirectories,
} from './localDb';
import { Product, Category, StockTransaction, PriceHistoryRecord, ShopSettings } from '../src/types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_PRICE_HISTORY, DEFAULT_SHOP_SETTINGS } from '../src/data/initialData';

// Helper to save base64 / binary image to ShopInventory/images/
export function saveImageToDisk(base64Data: string, originalName?: string): string {
  ensureDirectories();
  const match = base64Data.match(/^data:image\/([a-zA-Z0-9-+.]+);base64,(.+)$/);
  let ext = 'jpg';
  let buffer: Buffer;

  if (match) {
    ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    buffer = Buffer.from(match[2], 'base64');
  } else {
    // If it's already a raw base64 or URL
    if (base64Data.startsWith('http://') || base64Data.startsWith('https://')) {
      return base64Data; // keep external url as-is
    }
    buffer = Buffer.from(base64Data, 'base64');
  }

  const filename = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
  const filePath = path.join(IMAGES_DIR, filename);
  fs.writeFileSync(filePath, buffer);

  return `/api/images/${filename}`;
}

export function registerApiRoutes(app: any) {
  // 1. Local Filesystem Status
  app.get('/api/local-status', async (_req: any, res: any) => {
    try {
      ensureDirectories();
      const db = await getDatabase();
      const dbExists = fs.existsSync(DB_FILE_PATH);
      const dbSize = dbExists ? fs.statSync(DB_FILE_PATH).size : 0;
      
      let imageCount = 0;
      let totalImageSize = 0;
      if (fs.existsSync(IMAGES_DIR)) {
        const files = fs.readdirSync(IMAGES_DIR);
        imageCount = files.length;
        for (const file of files) {
          try {
            totalImageSize += fs.statSync(path.join(IMAGES_DIR, file)).size;
          } catch {}
        }
      }

      const products = getAllProductsFromDb(db);
      const categories = getAllCategoriesFromDb(db);
      const txs = getAllTransactionsFromDb(db);

      res.json({
        success: true,
        isLocal: true,
        engine: 'SQLite (Computer Storage)',
        storageFolder: 'ShopInventory/',
        dataPath: 'ShopInventory/data/inventory.sqlite',
        imagesPath: 'ShopInventory/images/',
        fullDataDir: DATA_DIR,
        fullImagesDir: IMAGES_DIR,
        dbSizeBytes: dbSize,
        dbSizeFormatted: `${(dbSize / 1024).toFixed(1)} KB`,
        imageCount,
        totalImageSizeFormatted: `${(totalImageSize / 1024).toFixed(1)} KB`,
        stats: {
          productCount: products.length,
          categoryCount: categories.length,
          transactionCount: txs.length,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. Serve Local Images
  app.get('/api/images/:filename', (req: any, res: any) => {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(IMAGES_DIR, filename);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
      };
      res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.status(404).json({ error: 'Image not found in ShopInventory/images/' });
    }
  });

  // Also support direct /ShopInventory/images/:filename url
  app.get('/ShopInventory/images/:filename', (req: any, res: any) => {
    const filename = path.basename(req.params.filename);
    const filePath = path.join(IMAGES_DIR, filename);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
      };
      res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.status(404).send('Not found');
    }
  });

  // 3. Upload Image endpoint
  app.post('/api/upload-image', (req: any, res: any) => {
    try {
      const { image, name } = req.body;
      if (!image) {
        return res.status(400).json({ error: 'No image data provided' });
      }
      const localUrl = saveImageToDisk(image, name);
      res.json({ success: true, url: localUrl });
    } catch (err: any) {
      console.error('Error in /api/upload-image:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // 4. Products CRUD
  app.get('/api/products', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      const products = getAllProductsFromDb(db);
      res.json(products);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/products', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const p: Product = req.body;
      
      // Process images: if any image is base64, save to ShopInventory/images/
      const processedImages = (p.images || []).map((img) => {
        if (img.startsWith('data:image/')) {
          return saveImageToDisk(img);
        }
        return img;
      });
      let processedPrimary = p.primaryImage;
      if (processedPrimary && processedPrimary.startsWith('data:image/')) {
        processedPrimary = saveImageToDisk(processedPrimary);
      } else if (!processedPrimary && processedImages.length > 0) {
        processedPrimary = processedImages[0];
      }

      const stmt = db.prepare(`
        INSERT OR REPLACE INTO products (
          id, name, code, categoryId, brand, model, description, images, primaryImage,
          purchasePrice, customerPrice, wholesalePrice, minSellingPrice,
          openingStock, currentStock, lowStockThreshold, unit,
          soldQuantity, damagedQuantity, stockInTotal, stockOutTotal,
          notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run([
        p.id,
        p.name,
        p.code,
        p.categoryId,
        p.brand,
        p.model,
        p.description,
        JSON.stringify(processedImages),
        processedPrimary,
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
        p.stockInTotal || 0,
        p.stockOutTotal || 0,
        p.notes || '',
        p.createdAt,
        p.updatedAt,
      ]);
      stmt.free();
      saveDatabaseToFile(db);

      res.json({
        ...p,
        images: processedImages,
        primaryImage: processedPrimary,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/products/batch', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const products: Product[] = req.body;
      
      db.run('DELETE FROM products');
      const stmt = db.prepare(`
        INSERT INTO products (
          id, name, code, categoryId, brand, model, description, images, primaryImage,
          purchasePrice, customerPrice, wholesalePrice, minSellingPrice,
          openingStock, currentStock, lowStockThreshold, unit,
          soldQuantity, damagedQuantity, stockInTotal, stockOutTotal,
          notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const p of products) {
        stmt.run([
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
          p.stockInTotal || 0,
          p.stockOutTotal || 0,
          p.notes || '',
          p.createdAt,
          p.updatedAt,
        ]);
      }
      stmt.free();
      saveDatabaseToFile(db);
      res.json({ success: true, count: products.length });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/products/:id', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const stmt = db.prepare('DELETE FROM products WHERE id = ?');
      stmt.run([req.params.id]);
      stmt.free();
      saveDatabaseToFile(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 5. Categories CRUD
  app.get('/api/categories', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      res.json(getAllCategoriesFromDb(db));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/categories/batch', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const categories: Category[] = req.body;
      db.run('DELETE FROM categories');
      const stmt = db.prepare(`
        INSERT INTO categories (id, name, nameEn, slug, iconName, color, description)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of categories) {
        stmt.run([c.id, c.name, c.nameEn, c.slug, c.iconName, c.color, c.description || '']);
      }
      stmt.free();
      saveDatabaseToFile(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 6. Transactions
  app.get('/api/transactions', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      res.json(getAllTransactionsFromDb(db));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/transactions/batch', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const txs: StockTransaction[] = req.body;
      db.run('DELETE FROM transactions');
      const stmt = db.prepare(`
        INSERT INTO transactions (id, productId, productName, productCode, type, quantity, previousStock, newStock, unitPrice, note, date, performedBy)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of txs) {
        stmt.run([t.id, t.productId, t.productName, t.productCode, t.type, t.quantity, t.previousStock, t.newStock, t.unitPrice || 0, t.note || '', t.date, t.performedBy]);
      }
      stmt.free();
      saveDatabaseToFile(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 7. Price History
  app.get('/api/price-history', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      res.json(getAllPriceHistoryFromDb(db));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/price-history/batch', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const history: PriceHistoryRecord[] = req.body;
      db.run('DELETE FROM price_history');
      const stmt = db.prepare(`
        INSERT INTO price_history (id, productId, productName, productCode, oldPurchasePrice, newPurchasePrice, oldCustomerPrice, newCustomerPrice, oldWholesalePrice, newWholesalePrice, oldMinSellingPrice, newMinSellingPrice, date, changedBy, reason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const h of history) {
        stmt.run([
          h.id, h.productId, h.productName, h.productCode,
          h.oldPurchasePrice, h.newPurchasePrice,
          h.oldCustomerPrice, h.newCustomerPrice,
          h.oldWholesalePrice, h.newWholesalePrice,
          h.oldMinSellingPrice || 0, h.newMinSellingPrice || 0,
          h.date, h.changedBy, h.reason || ''
        ]);
      }
      stmt.free();
      saveDatabaseToFile(db);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 8. Settings
  app.get('/api/settings', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      res.json(getSettingsFromDb(db));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/settings', async (req: any, res: any) => {
    try {
      const db = await getDatabase();
      const settings: ShopSettings = req.body;
      const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
      stmt.run(['shop_settings', JSON.stringify(settings)]);
      stmt.free();
      saveDatabaseToFile(db);
      res.json(settings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 9. Raw SQLite Database File Download
  app.get('/api/backup/sqlite', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      saveDatabaseToFile(db);
      if (fs.existsSync(DB_FILE_PATH)) {
        res.setHeader('Content-Type', 'application/x-sqlite3');
        res.setHeader('Content-Disposition', `attachment; filename="inventory_backup_${new Date().toISOString().slice(0, 10)}.sqlite"`);
        fs.createReadStream(DB_FILE_PATH).pipe(res);
      } else {
        res.status(404).send('Database file not found');
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 10. Complete Backup ZIP (SQLite Database + Images + JSON)
  app.get('/api/backup/zip', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      saveDatabaseToFile(db);

      const zip = new JSZip();

      // 1. Add SQLite file
      if (fs.existsSync(DB_FILE_PATH)) {
        zip.file('ShopInventory/data/inventory.sqlite', fs.readFileSync(DB_FILE_PATH));
      }

      // 2. Add JSON Dump
      const jsonDump = exportFullDatabaseAsJson(db);
      zip.file('ShopInventory/data/inventory.json', JSON.stringify(jsonDump, null, 2));

      // 3. Add all local images
      if (fs.existsSync(IMAGES_DIR)) {
        const imageFiles = fs.readdirSync(IMAGES_DIR);
        const imagesFolder = zip.folder('ShopInventory/images');
        for (const file of imageFiles) {
          const filePath = path.join(IMAGES_DIR, file);
          try {
            const content = fs.readFileSync(filePath);
            imagesFolder?.file(file, content);
          } catch {}
        }
      }

      // 4. Add Readme instructions
      zip.file(
        'README.txt',
        `======================================================
SHOP PRODUCT & INVENTORY MANAGEMENT - COMPLETE BACKUP
======================================================
Date: ${new Date().toISOString()}
Data Sovereignty: 100% Local Computer Storage (0 Cloud)

Contents:
- ShopInventory/data/inventory.sqlite : Raw SQLite Database File
- ShopInventory/data/inventory.json   : JSON Database Export
- ShopInventory/images/              : All Local Product Images

Restore Instructions:
Use the "Restore from ZIP Backup" button in Settings to automatically
unpack and restore the entire database and images.
`
      );

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="ShopInventory_Full_Backup_${new Date().toISOString().slice(0, 10)}.zip"`
      );
      res.send(zipBuffer);
    } catch (err: any) {
      console.error('ZIP backup failed:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // 11. JSON Backup Export
  app.get('/api/backup/json', async (_req: any, res: any) => {
    try {
      const db = await getDatabase();
      const dump = exportFullDatabaseAsJson(db);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="shop_inventory_backup_${new Date().toISOString().slice(0, 10)}.json"`
      );
      res.send(JSON.stringify(dump, null, 2));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 12. Restore SQLite binary file
  app.post('/api/restore/sqlite', async (req: any, res: any) => {
    try {
      const { base64Data } = req.body;
      if (!base64Data) {
        return res.status(400).json({ error: 'No SQLite file data provided' });
      }
      const buffer = Buffer.from(base64Data, 'base64');
      const SQL = await initSqlJs();
      const newDb = new SQL.Database(buffer);

      // Verify schema
      const test = newDb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='products'");
      if (!test || test.length === 0) {
        return res.status(400).json({ error: 'Invalid SQLite file: missing products table' });
      }

      resetDbInstance(newDb);
      res.json({
        success: true,
        message: 'SQLite database restored successfully',
        data: exportFullDatabaseAsJson(newDb),
      });
    } catch (err: any) {
      console.error('Error restoring SQLite:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // 13. Restore ZIP package (Database + Images)
  app.post('/api/restore/zip', async (req: any, res: any) => {
    try {
      const { base64Data } = req.body;
      if (!base64Data) {
        return res.status(400).json({ error: 'No ZIP file data provided' });
      }
      const buffer = Buffer.from(base64Data, 'base64');
      const zip = await JSZip.loadAsync(buffer);

      ensureDirectories();

      // Extract images
      for (const relativePath of Object.keys(zip.files)) {
        const file = zip.files[relativePath];
        if (file.dir) continue;

        if (relativePath.includes('images/') || relativePath.startsWith('images/')) {
          const filename = path.basename(relativePath);
          if (filename) {
            const content = await file.async('nodebuffer');
            fs.writeFileSync(path.join(IMAGES_DIR, filename), content);
          }
        }
      }

      // Check for SQLite file in ZIP
      let sqliteFile =
        zip.file('ShopInventory/data/inventory.sqlite') ||
        zip.file('data/inventory.sqlite') ||
        zip.file('inventory.sqlite');

      if (sqliteFile) {
        const sqliteBuffer = await sqliteFile.async('nodebuffer');
        const SQL = await initSqlJs();
        const newDb = new SQL.Database(sqliteBuffer);
        resetDbInstance(newDb);
        return res.json({
          success: true,
          message: 'ZIP backup (SQLite database & images) restored successfully',
          data: exportFullDatabaseAsJson(newDb),
        });
      }

      // If no SQLite file, look for JSON file
      let jsonFile =
        zip.file('ShopInventory/data/inventory.json') ||
        zip.file('data/inventory.json') ||
        zip.file('inventory.json');

      if (jsonFile) {
        const jsonText = await jsonFile.async('string');
        const parsed = JSON.parse(jsonText);
        const db = await getDatabase();
        if (parsed.data) {
          // batch insert into DB
          if (parsed.data.products) {
            db.run('DELETE FROM products');
            const stmt = db.prepare(`
              INSERT INTO products (
                id, name, code, categoryId, brand, model, description, images, primaryImage,
                purchasePrice, customerPrice, wholesalePrice, minSellingPrice,
                openingStock, currentStock, lowStockThreshold, unit,
                soldQuantity, damagedQuantity, stockInTotal, stockOutTotal,
                notes, createdAt, updatedAt
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            for (const p of parsed.data.products) {
              stmt.run([
                p.id, p.name, p.code, p.categoryId, p.brand, p.model, p.description,
                JSON.stringify(p.images || []), p.primaryImage, p.purchasePrice, p.customerPrice,
                p.wholesalePrice, p.minSellingPrice, p.openingStock, p.currentStock,
                p.lowStockThreshold, p.unit, p.soldQuantity || 0, p.damagedQuantity || 0,
                p.stockInTotal || 0, p.stockOutTotal || 0, p.notes || '', p.createdAt, p.updatedAt
              ]);
            }
            stmt.free();
          }
          saveDatabaseToFile(db);
          return res.json({
            success: true,
            message: 'ZIP backup restored successfully',
            data: exportFullDatabaseAsJson(db),
          });
        }
      }

      res.status(400).json({ error: 'No valid database found in ZIP archive' });
    } catch (err: any) {
      console.error('Error restoring ZIP:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // 14. Reset to Initial Sample Data
  app.post('/api/reset-sample', async (_req: any, res: any) => {
    try {
      const SQL = await initSqlJs();
      const newDb = new SQL.Database();
      
      // Initialize with sample data
      const db = await getDatabase();
      db.run('DELETE FROM products');
      db.run('DELETE FROM categories');
      db.run('DELETE FROM transactions');
      db.run('DELETE FROM price_history');
      db.run('DELETE FROM settings');

      // Re-seed
      const catStmt = db.prepare(`
        INSERT INTO categories (id, name, nameEn, slug, iconName, color, description)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of INITIAL_CATEGORIES) {
        catStmt.run([c.id, c.name, c.nameEn, c.slug, c.iconName, c.color, c.description || '']);
      }
      catStmt.free();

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
          p.id, p.name, p.code, p.categoryId, p.brand, p.model, p.description,
          JSON.stringify(p.images || []), p.primaryImage, p.purchasePrice, p.customerPrice,
          p.wholesalePrice, p.minSellingPrice, p.openingStock, p.currentStock,
          p.lowStockThreshold, p.unit, p.soldQuantity || 0, p.damagedQuantity || 0,
          p.stockInTotal || p.openingStock, p.stockOutTotal || 0, p.notes || '',
          p.createdAt, p.updatedAt,
        ]);
      }
      prodStmt.free();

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
          h.id, h.productId, h.productName, h.productCode,
          h.oldPurchasePrice, h.newPurchasePrice,
          h.oldCustomerPrice, h.newCustomerPrice,
          h.oldWholesalePrice, h.newWholesalePrice,
          h.oldMinSellingPrice || 0, h.newMinSellingPrice || 0,
          h.date, h.changedBy, h.reason || '',
        ]);
      }
      histStmt.free();

      const settStmt = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
      settStmt.run(['shop_settings', JSON.stringify(DEFAULT_SHOP_SETTINGS)]);
      settStmt.free();

      saveDatabaseToFile(db);

      res.json({
        success: true,
        data: exportFullDatabaseAsJson(db),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });
}
