import React, { useState, useEffect } from 'react';
import { useShop } from '../../context/ShopContext';
import { StorageService } from '../../services/storage';
import {
  Settings,
  Store,
  Shield,
  HardDrive,
  Download,
  Upload,
  RotateCcw,
  Save,
  FolderCheck,
  Database,
  FileArchive,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import { ConfirmModal } from '../common/ConfirmModal';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, resetAllData, showToast } = useShop();

  const [shopName, setShopName] = useState(settings.shopName || '');
  const [shopOwner, setShopOwner] = useState(settings.shopOwner || '');
  const [shopPhone, setShopPhone] = useState(settings.shopPhone || '');
  const [shopAddress, setShopAddress] = useState(settings.shopAddress || '');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || '$');
  const [defaultLowStock, setDefaultLowStock] = useState<number>(settings.defaultLowStock || 5);
  const [adminPin, setAdminPin] = useState(settings.adminPin || '1234');
  const [requirePinForAdminView, setRequirePinForAdminView] = useState(settings.requirePinForAdminView ?? false);

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isCheckingStorage, setIsCheckingStorage] = useState(false);

  // Real-time Local Storage stats
  const [storageStatus, setStorageStatus] = useState<{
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
  } | null>(null);

  const fetchStorageStatus = async () => {
    setIsCheckingStorage(true);
    try {
      const status = await StorageService.getLocalStatus();
      setStorageStatus(status);
    } catch (e) {
      console.error(e);
    } finally {
      setIsCheckingStorage(false);
    }
  };

  useEffect(() => {
    fetchStorageStatus();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      shopName: shopName.trim(),
      shopOwner: shopOwner.trim(),
      shopPhone: shopPhone.trim(),
      shopAddress: shopAddress.trim(),
      currencySymbol,
      defaultLowStock: Number(defaultLowStock) || 5,
      adminPin: adminPin.trim() || '1234',
      requirePinForAdminView,
    });
  };

  // 1. Download Full ZIP Backup (SQLite + Images + JSON)
  const handleExportZip = () => {
    showToast('Preparing full database & image archive backup...', 'info');
    const a = document.createElement('a');
    a.href = '/api/backup/zip';
    a.download = `ShopInventory_Full_Backup_${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      showToast('Full backup ZIP downloaded successfully!');
    }, 1200);
  };

  // 2. Download Raw SQLite File
  const handleExportSqlite = () => {
    showToast('Preparing SQLite database file...', 'info');
    const a = document.createElement('a');
    a.href = '/api/backup/sqlite';
    a.download = `inventory_backup_${new Date().toISOString().slice(0, 10)}.sqlite`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      showToast('Raw SQLite database (.sqlite) downloaded!');
    }, 800);
  };

  // 3. Download JSON Export
  const handleExportJson = () => {
    const a = document.createElement('a');
    a.href = '/api/backup/json';
    a.download = `shop_inventory_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('JSON database export downloaded!');
  };

  // Restore Unified Handler (ZIP, SQLite, or JSON)
  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    setIsRestoring(true);

    const reader = new FileReader();

    if (fileName.endsWith('.zip')) {
      reader.onload = async (ev) => {
        try {
          const buffer = ev.target?.result as ArrayBuffer;
          const bytes = new Uint8Array(buffer);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);

          const result = await StorageService.restoreFromZip(base64);
          showToast(result.message || 'ZIP backup restored successfully! Reloading...', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1200);
        } catch (err: any) {
          showToast(err.message || 'ZIP restore failed', 'error');
          setIsRestoring(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileName.endsWith('.sqlite') || fileName.endsWith('.db')) {
      reader.onload = async (ev) => {
        try {
          const buffer = ev.target?.result as ArrayBuffer;
          const bytes = new Uint8Array(buffer);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);

          const result = await StorageService.restoreFromSqlite(base64);
          showToast(result.message || 'SQLite database restored successfully! Reloading...', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1200);
        } catch (err: any) {
          showToast(err.message || 'SQLite restore failed', 'error');
          setIsRestoring(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileName.endsWith('.json')) {
      reader.onload = async (ev) => {
        try {
          const content = ev.target?.result as string;
          const parsed = JSON.parse(content);
          if (parsed?.data?.products && Array.isArray(parsed.data.products)) {
            await StorageService.saveProducts(parsed.data.products);
            if (parsed.data.categories) await StorageService.saveCategories(parsed.data.categories);
            if (parsed.data.transactions) await StorageService.saveTransactions(parsed.data.transactions);
            if (parsed.data.priceHistory) await StorageService.savePriceHistory(parsed.data.priceHistory);
            if (parsed.data.settings) await StorageService.saveSettings(parsed.data.settings);

            showToast('JSON backup restored successfully! Reloading...', 'success');
            setTimeout(() => {
              window.location.reload();
            }, 1200);
          } else {
            showToast('Invalid JSON backup file format', 'error');
            setIsRestoring(false);
          }
        } catch {
          showToast('Failed to read JSON backup file', 'error');
          setIsRestoring(false);
        }
      };
      reader.readAsText(file);
    } else {
      showToast('Unsupported file type! Please choose a .zip, .sqlite, or .json file', 'warning');
      setIsRestoring(false);
    }

    if (e.target) e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-400" />
          <span>Shop Settings & Local Storage</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Store profile details, owner branding, admin PIN code, and local drive backup management
        </p>
      </div>

      {/* Card 0: Local Computer Storage Status Banner */}
      <div className="bg-slate-900/90 border border-emerald-500/30 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>Computer Local Storage & SQLite Engine</span>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  100% Offline / Zero Cloud
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                All inventory data and uploaded photos reside directly on your machine's physical disk
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchStorageStatus}
            disabled={isCheckingStorage}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStorage ? 'animate-spin text-emerald-400' : ''}`} />
            <span>Refresh Diagnostics</span>
          </button>
        </div>

        {/* Directory & DB Specs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-4">
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>Local Database Path</span>
            </div>
            <p className="text-xs font-mono text-emerald-300 font-bold break-all">
              {storageStatus?.dataPath || 'ShopInventory/data/inventory.sqlite'}
            </p>
            <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
              <span>Engine: SQLite Relational</span>
              <span>•</span>
              <span>Size: {storageStatus?.dbSizeFormatted || '18.4 KB'}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
              <span>Local Image Storage</span>
            </div>
            <p className="text-xs font-mono text-blue-300 font-bold break-all">
              {storageStatus?.imagesPath || 'ShopInventory/images/'}
            </p>
            <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
              <span>Files: {storageStatus?.imageCount ?? 0} photos</span>
              <span>•</span>
              <span>Size: {storageStatus?.totalImageSizeFormatted || '0 KB'}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <FolderCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Persistence Guarantee</span>
            </div>
            <p className="text-xs text-slate-200 font-semibold">
              Persists across reboots & resets
            </p>
            <p className="text-[10px] text-slate-400 pt-1">
              Data remains safe after browser closure
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Card 1: Shop Profile Info */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Store className="w-4 h-4" />
            <span>1. Store Profile & Branding</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Shop Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g., Habib Electronics & Gadget Hub"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Shop Owner / Admin Name (Header Branding)
              </label>
              <input
                type="text"
                value={shopOwner}
                onChange={(e) => setShopOwner(e.target.value)}
                placeholder="e.g., LG Habib"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Prominently displayed in top header bar with "Shop Inventory Manager" subtitle.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Contact Phone
              </label>
              <input
                type="text"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Currency Symbol
              </label>
              <input
                type="text"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Store Physical Address
              </label>
              <input
                type="text"
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="Suite 402, Electronics Galleria, 5th Avenue"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Security & Privacy Protection */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 pb-2 border-b border-slate-800">
            <Shield className="w-4 h-4" />
            <span>2. Admin Security & PIN Code</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Admin Unlock PIN
              </label>
              <input
                type="password"
                maxLength={6}
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="Default: 1234"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Used to switch back from Customer Mode to Admin Mode.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Default Low Stock Alert Threshold
              </label>
              <input
                type="number"
                min="1"
                value={defaultLowStock}
                onChange={(e) => setDefaultLowStock(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Triggers warning badge when product stock drops below this number.
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-sm rounded-2xl shadow-lg shadow-emerald-950 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Card 3: Complete Local Backup & Restore Management */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2 pb-2 border-b border-slate-800">
          <FileArchive className="w-4 h-4" />
          <span>3. Local Database & Image Backup Management</span>
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Create complete compressed backups of your SQLite database and product photo storage. Restore with one click when switching computers.
        </p>

        {/* Backup Download Section */}
        <div>
          <h4 className="text-xs font-bold text-slate-300 mb-2.5 flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download Backup Archives:</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* 1. Full ZIP Package */}
            <button
              type="button"
              onClick={handleExportZip}
              className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 hover:border-emerald-500 text-left space-y-2 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <FileArchive className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-200">Full Archive (.ZIP)</h5>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-1.5 py-0.2 rounded">
                  Recommended
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Bundles SQLite database + all product images together in a single ZIP
              </p>
            </button>

            {/* 2. Raw SQLite file */}
            <button
              type="button"
              onClick={handleExportSqlite}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-blue-500/40 text-left space-y-2 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Database className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-slate-200">SQLite Database (.sqlite)</h5>
              <p className="text-[11px] text-slate-400">
                Direct raw binary download of inventory.sqlite database
              </p>
            </button>

            {/* 3. JSON Export */}
            <button
              type="button"
              onClick={handleExportJson}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-left space-y-2 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Download className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-slate-200">JSON Data Export (.json)</h5>
              <p className="text-[11px] text-slate-400">
                Human-readable JSON export of all products, categories and logs
              </p>
            </button>
          </div>
        </div>

        {/* Restore Section */}
        <div className="pt-3 border-t border-slate-800/80">
          <h4 className="text-xs font-bold text-slate-300 mb-2.5 flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5 text-blue-400" />
            <span>Restore & Factory Reset:</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Unified File Restore */}
            <label className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-blue-500/40 text-left space-y-2 transition-colors cursor-pointer group block">
              <input
                type="file"
                accept=".zip,.sqlite,.db,.json"
                onChange={handleRestoreFile}
                disabled={isRestoring}
                className="hidden"
              />
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Upload className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-slate-200">
                {isRestoring ? 'Restoring backup...' : 'Restore from Backup File'}
              </h5>
              <p className="text-[11px] text-slate-400">
                Select a previously downloaded .zip, .sqlite, or .json file
              </p>
            </label>

            {/* Reset Sample Data */}
            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-left space-y-2 transition-colors cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h5 className="text-xs font-bold text-rose-300">Reset to Sample Catalog</h5>
              <p className="text-[11px] text-slate-400">
                Re-populate demo products and categories (overwrites existing catalog)
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={isResetConfirmOpen}
        title="Confirm Reset to Sample Catalog"
        message="Are you sure you want to reset all inventory data to default sample demo products?"
        confirmText="Yes, Reset Catalog"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={async () => {
          await resetAllData();
          setIsResetConfirmOpen(false);
          fetchStorageStatus();
        }}
        onCancel={() => setIsResetConfirmOpen(false)}
      />
    </div>
  );
};
