import React from 'react';
import { useShop } from '../../context/ShopContext';
import {
  Package,
  Boxes,
  TrendingUp,
  Wallet,
  AlertTriangle,
  XCircle,
  PlusCircle,
  ArrowUpRight,
  ShieldCheck,
  EyeOff,
  Clock,
  ChevronRight,
  HardDrive,
} from 'lucide-react';
import { formatCurrency, formatNumber, calculateProfits } from '../../utils/formatters';

export const DashboardView: React.FC = () => {
  const {
    products,
    categories,
    settings,
    setActiveTab,
    setIsAddProductOpen,
    setSelectedProductForDetail,
    setStockAdjustProduct,
  } = useShop();

  // Metrics calculation
  const totalProducts = products.length;
  const totalStockQuantity = products.reduce((acc, p) => acc + (p.currentStock || 0), 0);

  // Total Purchase Value
  const totalPurchaseValue = products.reduce(
    (acc, p) => acc + (p.purchasePrice || 0) * (p.currentStock || 0),
    0
  );

  // Total Customer Potential Sales Value
  const totalPotentialSalesValue = products.reduce(
    (acc, p) => acc + (p.customerPrice || 0) * (p.currentStock || 0),
    0
  );

  // Total Potential Profit (Customer Retail)
  const totalPotentialProfit = totalPotentialSalesValue - totalPurchaseValue;

  // Potential Wholesale Value & Profit
  const totalWholesaleValue = products.reduce(
    (acc, p) => acc + (p.wholesalePrice || 0) * (p.currentStock || 0),
    0
  );

  const lowStockProducts = products.filter(
    (p) => p.currentStock > 0 && p.currentStock <= (p.lowStockThreshold || settings.defaultLowStock)
  );

  const outOfStockProducts = products.filter((p) => p.currentStock <= 0);

  // Recently added (sorted by createdAt)
  const recentProducts = [...products]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 5);

  // Category breakdown
  const categoryStats = categories.map((cat) => {
    const prods = products.filter((p) => p.categoryId === cat.id);
    const stock = prods.reduce((acc, p) => acc + p.currentStock, 0);
    const value = prods.reduce((acc, p) => acc + p.purchasePrice * p.currentStock, 0);
    return {
      category: cat,
      productCount: prods.length,
      stockCount: stock,
      stockValue: value,
    };
  }).sort((a, b) => b.stockCount - a.stockCount);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome & Quick Action Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center gap-1.5 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Admin: {settings.shopOwner || 'LG Habib'}</span>
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 flex items-center gap-1.5">
              <HardDrive className="w-3 h-3 text-emerald-400" />
              <span>Local Storage: SQLite (ShopInventory/)</span>
            </span>
            {settings.isCustomerMode && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 flex items-center gap-1">
                <EyeOff className="w-3 h-3" /> Customer Mode Active
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">{settings.shopOwner || 'LG Habib'}</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-xl">
            Real-time management of {settings.shopName || 'Shop Inventory'}, wholesale cost auditing, stock movements, and margins.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 flex-wrap">
          <button
            onClick={() => setIsAddProductOpen(true)}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-semibold text-sm rounded-2xl shadow-lg shadow-emerald-950 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Product</span>
          </button>
          <button
            onClick={() => setActiveTab('stock')}
            className="flex items-center gap-2 px-5 py-3 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 font-semibold text-sm rounded-2xl border border-slate-700/80 transition-all cursor-pointer"
          >
            <Boxes className="w-4 h-4 text-emerald-400" />
            <span>Stock In / Out</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Products */}
        <div
          onClick={() => setActiveTab('products')}
          className="bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Product Items</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-100 font-mono-nums">
              {formatNumber(totalProducts)}
            </h3>
            <span className="text-xs font-medium text-slate-400 group-hover:text-blue-400 flex items-center gap-0.5">
              View List <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Organized across {categories.length} categories
          </p>
        </div>

        {/* Total Stock Quantity */}
        <div
          onClick={() => setActiveTab('stock')}
          className="bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 p-5 rounded-2xl shadow-lg transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Stock Count</span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-100 font-mono-nums">
              {formatNumber(totalStockQuantity)} <span className="text-sm font-normal text-slate-400">units</span>
            </h3>
            <span className="text-xs font-medium text-slate-400 group-hover:text-purple-400 flex items-center gap-0.5">
              Stock Ledger <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Total physical inventory on hand
          </p>
        </div>

        {/* Total Purchase Value (Secret in Customer Mode) */}
        <div className="bg-slate-900/90 border border-slate-800/80 p-5 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Investment Cost</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          {settings.isCustomerMode ? (
            <div className="py-1">
              <span className="inline-flex items-center gap-1.5 text-lg font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-xl">
                <EyeOff className="w-4 h-4" /> Protected (Hidden)
              </span>
              <p className="text-xs text-slate-400 mt-2">Customer view mode is active</p>
            </div>
          ) : (
            <>
              <h3 className="text-3xl font-extrabold text-amber-400 font-mono-nums">
                {formatCurrency(totalPurchaseValue, settings.currencySymbol)}
              </h3>
              <p className="text-xs text-slate-400 mt-2">
                Total purchase cost of current stock
              </p>
            </>
          )}
        </div>

        {/* Potential Retail Profit (Secret in Customer Mode) */}
        <div className="bg-slate-900/90 border border-slate-800/80 p-5 rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Potential Profit (Retail)</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          {settings.isCustomerMode ? (
            <div className="py-1">
              <span className="inline-flex items-center gap-1.5 text-lg font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl">
                <EyeOff className="w-4 h-4" /> Protected (Hidden)
              </span>
              <p className="text-xs text-slate-400 mt-2">Customer view mode is active</p>
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-extrabold text-emerald-400 font-mono-nums">
                  {formatCurrency(totalPotentialProfit, settings.currencySymbol)}
                </h3>
                {totalPurchaseValue > 0 && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md font-mono">
                    +{Math.round((totalPotentialProfit / totalPurchaseValue) * 100)}%
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Retail value: <span className="text-slate-300 font-mono font-semibold">{formatCurrency(totalPotentialSalesValue, settings.currencySymbol)}</span>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Stock Alerts Grid (Low Stock & Out of Stock) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Out of Stock Alert Box */}
        <div className="bg-slate-900/90 border border-rose-900/40 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <XCircle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Out of Stock (0 Units)</h4>
                <p className="text-xs text-slate-400">These items have zero inventory remaining</p>
              </div>
            </div>
            <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300">
              {outOfStockProducts.length} Items
            </span>
          </div>

          <div className="divide-y divide-slate-800/60 mt-3 max-h-56 overflow-y-auto">
            {outOfStockProducts.length > 0 ? (
              outOfStockProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={prod.primaryImage || prod.images[0]}
                      alt={prod.name}
                      className="w-9 h-9 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-200 truncate">{prod.name}</p>
                      <p className="text-[11px] font-mono text-slate-400">{prod.code}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setStockAdjustProduct(prod)}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      + Stock In
                    </button>
                    <button
                      onClick={() => setSelectedProductForDetail(prod)}
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                🎉 Great! No products are currently out of stock.
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alert Box */}
        <div className="bg-slate-900/90 border border-amber-900/40 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Low Stock Warning</h4>
                <p className="text-xs text-slate-400">Inventory reached reorder threshold</p>
              </div>
            </div>
            <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300">
              {lowStockProducts.length} Items
            </span>
          </div>

          <div className="divide-y divide-slate-800/60 mt-3 max-h-56 overflow-y-auto">
            {lowStockProducts.length > 0 ? (
              lowStockProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={prod.primaryImage || prod.images[0]}
                      alt={prod.name}
                      className="w-9 h-9 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-200 truncate">{prod.name}</p>
                      <p className="text-[11px] text-amber-400 font-medium">
                        Only <strong className="font-mono">{prod.currentStock} {prod.unit}</strong> left (Threshold: {prod.lowStockThreshold})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setStockAdjustProduct(prod)}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      + Reorder
                    </button>
                    <button
                      onClick={() => setSelectedProductForDetail(prod)}
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                ✨ All products have sufficient stock inventory.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recently Added Products & Example Showcase */}
      <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span>Recently Updated Products</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Overview of latest added and updated catalog entries
            </p>
          </div>
          <button
            onClick={() => setActiveTab('products')}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <span>View All Products ({products.length})</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Product Table */}
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3">Product & SKU</th>
                <th className="py-3 px-3">Category</th>
                {!settings.isCustomerMode && <th className="py-3 px-3 text-right">Purchase Cost</th>}
                <th className="py-3 px-3 text-right">Retail Price</th>
                <th className="py-3 px-3 text-right">Wholesale Price</th>
                <th className="py-3 px-3 text-center">Stock</th>
                {!settings.isCustomerMode && <th className="py-3 px-3 text-right">Retail Margin</th>}
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {recentProducts.map((prod) => {
                const category = categories.find((c) => c.id === prod.categoryId);
                const profits = calculateProfits(prod.purchasePrice, prod.customerPrice, prod.wholesalePrice);
                const isOut = prod.currentStock <= 0;
                const isLow = prod.currentStock > 0 && prod.currentStock <= (prod.lowStockThreshold || settings.defaultLowStock);

                return (
                  <tr
                    key={prod.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedProductForDetail(prod)}
                  >
                    {/* Product Name & Image */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.primaryImage || prod.images[0]}
                          alt={prod.name}
                          className="w-11 h-11 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-100 group-hover:text-emerald-400 transition-colors truncate max-w-xs">
                            {prod.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                            <span className="font-mono font-medium text-slate-400">{prod.code}</span>
                            <span>•</span>
                            <span>{prod.brand}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-3">
                      <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300">
                        {category?.name || 'General'}
                      </span>
                    </td>

                    {/* Purchase Price (Protected) */}
                    {!settings.isCustomerMode && (
                      <td className="py-3 px-3 text-right font-mono-nums font-bold text-amber-400">
                        {formatCurrency(prod.purchasePrice, settings.currencySymbol)}
                      </td>
                    )}

                    {/* Customer Price */}
                    <td className="py-3 px-3 text-right font-mono-nums font-bold text-emerald-400">
                      {formatCurrency(prod.customerPrice, settings.currencySymbol)}
                    </td>

                    {/* Wholesale Price */}
                    <td className="py-3 px-3 text-right font-mono-nums font-semibold text-blue-400">
                      {formatCurrency(prod.wholesalePrice, settings.currencySymbol)}
                    </td>

                    {/* Stock status */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                          isOut
                            ? 'bg-rose-500/20 text-rose-300'
                            : isLow
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {prod.currentStock} {prod.unit}
                      </span>
                    </td>

                    {/* Profit */}
                    {!settings.isCustomerMode && (
                      <td className="py-3 px-3 text-right">
                        <div className="font-mono-nums font-bold text-emerald-400">
                          +{formatCurrency(profits.customerProfit, settings.currencySymbol)}
                        </div>
                        <div className="text-[10px] text-emerald-400/80 font-mono">
                          +{profits.customerMarginPct}%
                        </div>
                      </td>
                    )}

                    {/* Action */}
                    <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedProductForDetail(prod)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Wise Distribution */}
      <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-lg">
        <h3 className="text-base font-bold text-slate-100 mb-4">Inventory by Category Breakdown</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {categoryStats.map((item) => (
            <div
              key={item.category.id}
              onClick={() => setActiveTab('products')}
              className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-emerald-500/40 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200 truncate group-hover:text-emerald-400 transition-colors">
                  {item.category.name}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {item.productCount} items
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-slate-400">
                <span>Stock: <strong className="text-slate-200 font-mono">{item.stockCount}</strong> units</span>
                {!settings.isCustomerMode && (
                  <span className="text-emerald-400 font-mono font-semibold">
                    {formatCurrency(item.stockValue, settings.currencySymbol)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
