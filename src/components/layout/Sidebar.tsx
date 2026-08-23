import React from 'react';
import { useShop } from '../../context/ShopContext';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Boxes,
  FolderTree,
  History,
  BarChart3,
  Settings,
  Eye,
  EyeOff,
  Store,
  ShieldCheck,
  LogOut,
} from 'lucide-react';

interface SidebarProps {
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
  onOpenPinModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpenMobile,
  setIsOpenMobile,
  onOpenPinModal,
}) => {
  const {
    activeTab,
    setActiveTab,
    setIsAddProductOpen,
    settings,
    toggleCustomerMode,
    products,
    auth,
    logoutAdmin,
  } = useShop();

  const lowStockCount = products.filter(
    (p) => p.currentStock > 0 && p.currentStock <= (p.lowStockThreshold || settings.defaultLowStock)
  ).length;
  const outOfStockCount = products.filter((p) => p.currentStock <= 0).length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'products',
      label: 'Products',
      icon: Package,
      badge: products.length,
    },
    {
      id: 'stock',
      label: 'Stock Manager',
      icon: Boxes,
      badge: lowStockCount + outOfStockCount > 0 ? `${lowStockCount + outOfStockCount}` : undefined,
      badgeColor: outOfStockCount > 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300',
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: FolderTree,
    },
    {
      id: 'price-history',
      label: 'Price History',
      icon: History,
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      icon: BarChart3,
    },
    {
      id: 'settings',
      label: 'Settings & Storage',
      icon: Settings,
    },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsOpenMobile(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-950/40">
              <Store className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-100 text-base leading-tight truncate">
                {settings.shopName || 'Shop Manager'}
              </h1>
              <p className="text-xs text-emerald-400 font-medium truncate">Inventory & Profit Control</p>
            </div>
          </div>
        </div>

        {/* Quick Add Product Button */}
        <div className="p-4 pb-2">
          <button
            onClick={() => {
              setIsAddProductOpen(true);
              setIsOpenMobile(false);
            }}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm rounded-xl shadow-lg shadow-emerald-950/60 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1 scrollbar-thin">
          <div className="px-3 pb-1 pt-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Navigation
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/20 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold font-mono ${
                      item.badgeColor || (isActive ? 'bg-emerald-500/30 text-emerald-200' : 'bg-slate-800 text-slate-300')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Customer View Privacy Mode Switch */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
          <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-800 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {settings.isCustomerMode ? (
                  <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span className="text-xs font-semibold text-slate-200">
                  {settings.isCustomerMode ? 'Customer View Mode' : 'Admin View Mode'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (settings.isCustomerMode) {
                    onOpenPinModal();
                  } else {
                    toggleCustomerMode();
                  }
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.isCustomerMode ? 'bg-amber-500' : 'bg-emerald-600'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.isCustomerMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              {settings.isCustomerMode
                ? '🔒 Purchase cost & profit margins hidden.'
                : '🔓 All purchase cost & profit metrics visible.'}
            </p>
          </div>

          {/* Highlighted Admin LG Habib Profile Card */}
          <div className="mt-3 p-3 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-500/30 flex items-center justify-between gap-2 shadow-lg shadow-emerald-950/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-700 text-slate-950 font-black text-xs flex items-center justify-center shadow-md">
                  LH
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse" />
              </div>
              <div className="min-w-0 flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-slate-100 text-xs truncate">
                    {settings.shopOwner || 'LG Habib'}
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    ADMIN
                  </span>
                </div>
                <span className="text-[10px] text-emerald-400/90 font-medium truncate">
                  Shop Inventory Manager
                </span>
              </div>
            </div>
            <button
              onClick={logoutAdmin}
              title="Sign Out / Lock Admin Session"
              className="text-slate-400 hover:text-rose-400 p-2 rounded-xl hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
