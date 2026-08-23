import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import {
  Menu,
  Search,
  Plus,
  Eye,
  EyeOff,
  Bell,
  AlertTriangle,
  Package,
  Layers,
  X,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface TopBarProps {
  onToggleMobileMenu: () => void;
  onOpenPinModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onToggleMobileMenu,
  onOpenPinModal,
}) => {
  const {
    products,
    categories,
    settings,
    auth,
    toggleCustomerMode,
    setIsAddProductOpen,
    setSelectedProductForDetail,
    setActiveTab,
  } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchActive, setIsMobileSearchActive] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Filter products by search
  const filteredSearchResults = searchQuery.trim()
    ? products.filter((p) => {
        const q = searchQuery.toLowerCase();
        const cat = categories.find((c) => c.id === p.categoryId)?.name || '';
        return (
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q)
        );
      }).slice(0, 6)
    : [];

  const lowStockProducts = products.filter(
    (p) => p.currentStock > 0 && p.currentStock <= (p.lowStockThreshold || settings.defaultLowStock)
  );
  const outOfStockProducts = products.filter((p) => p.currentStock <= 0);
  const totalAlerts = lowStockProducts.length + outOfStockProducts.length;

  const ownerDisplayName = settings.shopOwner || auth.user?.name || 'LG Habib';

  return (
    <header className="sticky top-0 z-30 min-h-[4.25rem] bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 sm:gap-4 transition-all">
      {/* Zone 1: Mobile Hamburger & Prominent Header Branding (LG Habib) */}
      <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
        <button
          onClick={onToggleMobileMenu}
          className="p-2 -ml-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl lg:hidden transition-colors cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Authenticated Admin Header Branding: LG Habib */}
        {auth.isAuthenticated && !settings.isCustomerMode ? (
          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 sm:gap-3.5 group cursor-pointer select-none py-1 px-1.5 -ml-1.5 rounded-2xl hover:bg-slate-800/40 transition-all duration-300 relative"
            title="LG Habib — Shop Inventory Manager"
          >
            {/* Subtle Ambient Glow Behind Brand */}
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-transparent rounded-2xl blur-md opacity-50 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Illuminated Premium Brand Emblem Badge */}
            <div className="relative shrink-0 z-10">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-800 p-[1.5px] shadow-[0_0_20px_rgba(16,185,129,0.3)] group-hover:shadow-[0_0_28px_rgba(16,185,129,0.5)] transition-all duration-300 transform group-hover:scale-105">
                <div className="w-full h-full bg-slate-950/90 rounded-[14px] flex items-center justify-center backdrop-blur-sm">
                  <span className="font-black text-sm sm:text-base tracking-wider bg-gradient-to-br from-white via-emerald-200 to-emerald-400 bg-clip-text text-transparent drop-shadow-sm">
                    LH
                  </span>
                </div>
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-400 border-2 border-slate-900 rounded-full shadow-sm animate-pulse" />
            </div>

            {/* Typography: Bold, crisp, illuminated admin branding */}
            <div className="flex flex-col justify-center min-w-0 z-10">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg md:text-xl font-black tracking-tight leading-none truncate bg-gradient-to-r from-white via-emerald-100 to-emerald-300 bg-clip-text text-transparent group-hover:from-emerald-200 group-hover:via-white group-hover:to-teal-200 transition-all duration-300 drop-shadow-[0_2px_8px_rgba(16,185,129,0.25)]">
                  {ownerDisplayName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 leading-none shadow-sm shadow-emerald-950/50 group-hover:border-emerald-400/60 group-hover:bg-emerald-500/25 transition-all duration-300">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  <span>ADMIN</span>
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-emerald-400/90 group-hover:text-emerald-300 tracking-wide mt-0.5 sm:mt-1 leading-none truncate flex items-center gap-1.5 transition-colors duration-300">
                <span>Shop Inventory Manager</span>
                <span className="hidden sm:inline text-slate-400 font-normal">• Active Session</span>
              </p>
            </div>
          </div>
        ) : (
          /* Public / Customer Mode View Branding */
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold">
              <Store className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-sm sm:text-base font-bold text-slate-100 leading-none truncate">
                {settings.shopName || 'Smart Electronics'}
              </span>
              <span className="text-[10px] sm:text-[11px] text-amber-400 font-medium mt-0.5 leading-none">
                Customer View Mode
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Zone 2: Global Search Bar (Responsive Desktop & Tablet) */}
      <div className="hidden md:flex flex-1 max-w-md relative mx-2">
        <div className="relative w-full flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            onFocus={() => setIsSearchOpen(true)}
            placeholder="Search products, SKU, brand, model..."
            className="w-full bg-slate-950/80 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 pl-10 pr-9 text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              className="absolute right-3 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {isSearchOpen && searchQuery.trim() && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsSearchOpen(false)}
            />
            <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-3 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>Search Results ({filteredSearchResults.length})</span>
                <span className="text-[11px] text-slate-400">Click to view details</span>
              </div>

              {filteredSearchResults.length > 0 ? (
                <div className="divide-y divide-slate-800/50 max-h-80 overflow-y-auto">
                  {filteredSearchResults.map((prod) => {
                    const category = categories.find((c) => c.id === prod.categoryId);
                    return (
                      <button
                        key={prod.id}
                        onClick={() => {
                          setSelectedProductForDetail(prod);
                          setIsSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left p-3 hover:bg-slate-800/70 transition-colors flex items-center gap-3"
                      >
                        <img
                          src={prod.primaryImage || prod.images[0]}
                          alt={prod.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-100 truncate">{prod.name}</p>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {prod.code}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                            <span>{category?.name || 'General'}</span>
                            <span>•</span>
                            <span>Stock: <strong className={prod.currentStock <= 0 ? 'text-rose-400' : 'text-slate-200'}>{prod.currentStock} {prod.unit}</strong></span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-emerald-400 font-mono-nums">
                            {formatCurrency(prod.customerPrice)}
                          </p>
                          {!settings.isCustomerMode && (
                            <p className="text-[11px] text-slate-400 font-mono-nums">
                              Cost: {formatCurrency(prod.purchasePrice)}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 text-center text-sm text-slate-400">
                  No matching products found
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Zone 3: Actions (Mobile Search Toggle, Privacy Toggle, Stock Alerts, Add Product) */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Mobile Search Button */}
        <button
          onClick={() => setIsMobileSearchActive(!isMobileSearchActive)}
          className="p-2 sm:p-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-300 hover:text-white md:hidden transition-colors"
          aria-label="Search products"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Customer Privacy Mode Quick Toggle */}
        <button
          onClick={() => {
            if (settings.isCustomerMode) {
              onOpenPinModal();
            } else {
              toggleCustomerMode();
            }
          }}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            settings.isCustomerMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
          }`}
          title={settings.isCustomerMode ? 'Unlock to view cost & profit' : 'Hide cost & profit for customer'}
        >
          {settings.isCustomerMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden lg:inline whitespace-nowrap">Customer View (Cost Hidden)</span>
              <span className="lg:hidden whitespace-nowrap">Customer</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="hidden lg:inline whitespace-nowrap">Admin View (Full Access)</span>
              <span className="lg:hidden whitespace-nowrap">Admin</span>
            </>
          )}
        </button>

        {/* Stock Alert Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className={`relative p-2 sm:p-2.5 rounded-xl border transition-colors cursor-pointer ${
              totalAlerts > 0
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white'
            }`}
            title="Stock alerts"
          >
            <Bell className="w-4 h-4" />
            {totalAlerts > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-rose-600 text-white font-bold text-[9px] sm:text-[10px] rounded-full flex items-center justify-center border-2 border-slate-900 animate-pulse">
                {totalAlerts}
              </span>
            )}
          </button>

          {/* Stock Notification Menu */}
          {isNotificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsNotificationsOpen(false)}
              />
              <div className="absolute right-0 mt-2 z-50 w-72 sm:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-3 sm:p-3.5 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wide">Stock Alerts</h4>
                  </div>
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {totalAlerts} Total
                  </span>
                </div>

                <div className="divide-y divide-slate-800/60 max-h-72 overflow-y-auto">
                  {outOfStockProducts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProductForDetail(p);
                        setIsNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-slate-800/60 flex items-center gap-3 transition-colors"
                    >
                      <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate">{p.name}</p>
                        <p className="text-[11px] text-rose-400 font-medium">Out of Stock (0 {p.unit})</p>
                      </div>
                      <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded font-mono">
                        {p.code}
                      </span>
                    </button>
                  ))}

                  {lowStockProducts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProductForDetail(p);
                        setIsNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-slate-800/60 flex items-center gap-3 transition-colors"
                    >
                      <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate">{p.name}</p>
                        <p className="text-[11px] text-amber-400 font-medium">
                          Low Stock: only {p.currentStock} {p.unit} remaining
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded font-mono">
                        {p.code}
                      </span>
                    </button>
                  ))}

                  {totalAlerts === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No stock alerts. All items are adequately stocked!
                    </div>
                  )}
                </div>

                {totalAlerts > 0 && (
                  <div className="p-2 border-t border-slate-800 bg-slate-950/50">
                    <button
                      onClick={() => {
                        setActiveTab('stock');
                        setIsNotificationsOpen(false);
                      }}
                      className="w-full py-2 text-center text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      Go to Stock Manager →
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Add Product Button */}
        <button
          onClick={() => setIsAddProductOpen(true)}
          className="flex items-center gap-1.5 sm:gap-2 py-1.5 sm:py-2 px-3 sm:px-4 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-950/60 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Add Product</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Mobile Search Overlay when toggled */}
      {isMobileSearchActive && (
        <div className="absolute top-full left-0 right-0 p-3 bg-slate-900 border-b border-slate-800 md:hidden z-50 shadow-xl">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, SKU code..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 pl-10 pr-9 text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            <button
              onClick={() => {
                setSearchQuery('');
                setIsMobileSearchActive(false);
              }}
              className="absolute right-3 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {searchQuery.trim() && (
            <div className="mt-2 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              {filteredSearchResults.length > 0 ? (
                filteredSearchResults.map((prod) => (
                  <button
                    key={prod.id}
                    onClick={() => {
                      setSelectedProductForDetail(prod);
                      setIsMobileSearchActive(false);
                      setSearchQuery('');
                    }}
                    className="w-full text-left p-2.5 border-b border-slate-800/60 hover:bg-slate-800/60 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-100 truncate">{prod.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{prod.code}</p>
                    </div>
                    <span className="font-bold text-emerald-400 font-mono ml-2">
                      {formatCurrency(prod.customerPrice)}
                    </span>
                  </button>
                ))
              ) : (
                <div className="p-3 text-center text-xs text-slate-400">No products found</div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
