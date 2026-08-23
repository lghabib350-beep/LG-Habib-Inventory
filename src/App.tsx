/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShopProvider, useShop } from './context/ShopContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardView } from './components/dashboard/DashboardView';
import { ProductListView } from './components/products/ProductListView';
import { StockManagementView } from './components/stock/StockManagementView';
import { CategoryManagementView } from './components/categories/CategoryManagementView';
import { PriceHistoryView } from './components/priceHistory/PriceHistoryView';
import { ReportsView } from './components/reports/ReportsView';
import { SettingsView } from './components/settings/SettingsView';
import { ProductFormModal } from './components/products/ProductFormModal';
import { ProductDetailsModal } from './components/products/ProductDetailsModal';
import { AdminAuthModal } from './components/common/AdminAuthModal';
import { ToastContainer } from './components/common/ToastContainer';
import { Loader2 } from 'lucide-react';

const MainApp: React.FC = () => {
  const {
    activeTab,
    isLoading,
    isAddProductOpen,
    setIsAddProductOpen,
    editingProduct,
    setEditingProduct,
    selectedProductForDetail,
    setSelectedProductForDetail,
  } = useShop();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-9 h-9 text-emerald-400 animate-spin" />
        <p className="text-sm font-semibold">Loading shop inventory database...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Sidebar Navigation */}
      <Sidebar
        isOpenMobile={isMobileMenuOpen}
        setIsOpenMobile={setIsMobileMenuOpen}
        onOpenPinModal={() => setIsPinModalOpen(true)}
      />

      {/* Main Layout Area */}
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        <TopBar
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onOpenPinModal={() => setIsPinModalOpen(true)}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'products' && <ProductListView />}
          {activeTab === 'stock' && <StockManagementView />}
          {activeTab === 'categories' && <CategoryManagementView />}
          {activeTab === 'price-history' && <PriceHistoryView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Modals & Dialogs */}
      {/* 1. Add / Edit Product Modal */}
      {(isAddProductOpen || editingProduct) && (
        <ProductFormModal
          isOpen={isAddProductOpen || !!editingProduct}
          productToEdit={editingProduct}
          onClose={() => {
            setIsAddProductOpen(false);
            setEditingProduct(null);
          }}
        />
      )}

      {/* 2. Product Detail View Modal */}
      {selectedProductForDetail && (
        <ProductDetailsModal
          product={selectedProductForDetail}
          onClose={() => setSelectedProductForDetail(null)}
        />
      )}

      {/* 3. Admin PIN Unlock Modal */}
      <AdminAuthModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
      />

      {/* 4. Global Toast Notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ShopProvider>
      <MainApp />
    </ShopProvider>
  );
}
