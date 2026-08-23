import express from 'express';
import path from 'path';
import fs from 'fs';
import { registerApiRoutes } from './server/apiRouter';
import { ensureDirectories } from './server/localDb';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// High limit for base64 images and backups
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure local folders exist
ensureDirectories();

// Register local API endpoints & local image serving
registerApiRoutes(app);

// Serve static frontend assets from dist in production
const distPath = path.join(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ShopInventory')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Local Shop Server] Running on http://0.0.0.0:${PORT}`);
  console.log(`[Storage] SQLite: ShopInventory/data/inventory.sqlite`);
  console.log(`[Storage] Images: ShopInventory/images/`);
});
