import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import {
  BarChart3,
  Download,
  Printer,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { formatCurrency, formatNumber, calculateProfits, exportToCSV, formatDateBn } from '../../utils/formatters';

export const ReportsView: React.FC = () => {
  const { products, categories, settings } = useShop();

  const [activeReportTab, setActiveReportTab] = useState<'financial' | 'profit' | 'low_stock' | 'category'>('financial');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Filter products by category if needed
  const filteredProducts = selectedCategory === 'all'
    ? products
    : products.filter((p) => p.categoryId === selectedCategory);

  // Financial aggregates
  const totalItems = filteredProducts.length;
  const totalStockQty = filteredProducts.reduce((acc, p) => acc + p.currentStock, 0);
  const totalPurchaseValue = filteredProducts.reduce((acc, p) => acc + p.purchasePrice * p.currentStock, 0);
  const totalCustomerValue = filteredProducts.reduce((acc, p) => acc + p.customerPrice * p.currentStock, 0);
  const totalWholesaleValue = filteredProducts.reduce((acc, p) => acc + p.wholesalePrice * p.currentStock, 0);
  const totalRetailProfit = totalCustomerValue - totalPurchaseValue;
  const totalWholesaleProfit = totalWholesaleValue - totalPurchaseValue;

  const lowStockItems = filteredProducts.filter((p) => p.currentStock <= (p.lowStockThreshold || settings.defaultLowStock));

  // Product profit ranking (sorted by per-item profit or total potential profit)
  const rankedByProfit = [...filteredProducts].sort((a, b) => {
    const pA = (a.customerPrice - a.purchasePrice) * a.currentStock;
    const pB = (b.customerPrice - b.purchasePrice) * b.currentStock;
    return pB - pA;
  });

  // Category breakdown
  const categoryReports = categories.map((cat) => {
    const catProds = products.filter((p) => p.categoryId === cat.id);
    const count = catProds.length;
    const stock = catProds.reduce((acc, p) => acc + p.currentStock, 0);
    const purchaseVal = catProds.reduce((acc, p) => acc + p.purchasePrice * p.currentStock, 0);
    const salesVal = catProds.reduce((acc, p) => acc + p.customerPrice * p.currentStock, 0);
    const profit = salesVal - purchaseVal;
    return {
      category: cat,
      count,
      stock,
      purchaseVal,
      salesVal,
      profit,
      marginPct: purchaseVal > 0 ? Math.round((profit / purchaseVal) * 100) : 0,
    };
  });

  const handleExportFinancialCSV = () => {
    const exportData = filteredProducts.map((p) => {
      const cat = categories.find((c) => c.id === p.categoryId)?.name || 'N/A';
      const profits = calculateProfits(p.purchasePrice, p.customerPrice, p.wholesalePrice);
      return {
        'Product Name': p.name,
        'SKU Code': p.code,
        'Category': cat,
        'Current Stock': `${p.currentStock} ${p.unit}`,
        'Unit Cost': p.purchasePrice,
        'Total Cost Value': p.purchasePrice * p.currentStock,
        'Retail Price': p.customerPrice,
        'Potential Retail Sales': p.customerPrice * p.currentStock,
        'Wholesale Price': p.wholesalePrice,
        'Potential Retail Profit': profits.customerProfit * p.currentStock,
        'Retail Margin %': `${profits.customerMarginPct}%`,
      };
    });
    exportToCSV(`inventory_financial_report_${new Date().toISOString().slice(0, 10)}`, exportData);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-400" />
            <span>Inventory Analytics & Financial Reports</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Total purchase value, sales projection, itemized profit margins and stock breakdown
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-purple-400" />
            <span>Print / PDF Report</span>
          </button>

          <button
            onClick={handleExportFinancialCSV}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-950 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV (Excel)</span>
          </button>
        </div>
      </div>

      {/* Printable Shop Banner (shown in print) */}
      <div className="hidden print:block p-4 border-b border-black text-black">
        <h1 className="text-2xl font-bold">{settings.shopName}</h1>
        <p className="text-sm">{settings.shopAddress} | Phone: {settings.shopPhone}</p>
        <p className="text-xs mt-1">Date: {formatDateBn(new Date().toISOString())}</p>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total Products */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 block uppercase">Total Products</span>
          <h3 className="text-2xl font-extrabold text-slate-100 font-mono-nums mt-1">
            {formatNumber(totalItems)}
          </h3>
          <span className="text-[10px] text-slate-400">SKUs tracked</span>
        </div>

        {/* Total Stock */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-400 block uppercase">Total Quantity</span>
          <h3 className="text-2xl font-extrabold text-blue-400 font-mono-nums mt-1">
            {formatNumber(totalStockQty)}
          </h3>
          <span className="text-[10px] text-slate-400">Units in stock</span>
        </div>

        {/* Total Purchase Value */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-amber-400 block uppercase">Inventory Cost</span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono-nums mt-1 truncate">
            {formatCurrency(totalPurchaseValue, settings.currencySymbol)}
          </h3>
          <span className="text-[10px] text-slate-400">Capital invested</span>
        </div>

        {/* Potential Retail Value */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-slate-300 block uppercase">Retail Value</span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-200 font-mono-nums mt-1 truncate">
            {formatCurrency(totalCustomerValue, settings.currencySymbol)}
          </h3>
          <span className="text-[10px] text-slate-400">Potential retail</span>
        </div>

        {/* Retail Potential Profit */}
        <div className="bg-slate-900/90 border border-emerald-800/60 bg-emerald-950/20 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-emerald-400 block uppercase">Retail Profit</span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-emerald-400 font-mono-nums mt-1 truncate">
            {formatCurrency(totalRetailProfit, settings.currencySymbol)}
          </h3>
          <span className="text-[10px] text-emerald-300/80">
            {totalPurchaseValue > 0 ? `+${Math.round((totalRetailProfit / totalPurchaseValue) * 100)}% margin` : '—'}
          </span>
        </div>

        {/* Wholesale Potential Profit */}
        <div className="bg-slate-900/90 border border-blue-800/60 bg-blue-950/20 p-4 rounded-2xl shadow-lg">
          <span className="text-[11px] font-semibold text-blue-400 block uppercase">Wholesale Profit</span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-blue-400 font-mono-nums mt-1 truncate">
            {formatCurrency(totalWholesaleProfit, settings.currencySymbol)}
          </h3>
          <span className="text-[10px] text-blue-300/80">
            {totalPurchaseValue > 0 ? `+${Math.round((totalWholesaleProfit / totalPurchaseValue) * 100)}% margin` : '—'}
          </span>
        </div>
      </div>

      {/* Report Navigation Tabs & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-2xl border border-slate-800 overflow-x-auto">
          {[
            { id: 'financial', label: 'Financial Balance Sheet' },
            { id: 'profit', label: 'Profitability Ranking' },
            { id: 'low_stock', label: `Low Stock Alert (${lowStockItems.length})` },
            { id: 'category', label: 'Category Breakdown' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeReportTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-60">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab 1: Comprehensive Financial Inventory Statement */}
      {activeReportTab === 'financial' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            <span>Itemized Financial Balance Sheet</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-3">Product / SKU</th>
                  <th className="py-3 px-2 text-center">Stock</th>
                  <th className="py-3 px-3 text-right">Cost Price</th>
                  <th className="py-3 px-3 text-right">Total Cost</th>
                  <th className="py-3 px-3 text-right">Retail Price</th>
                  <th className="py-3 px-3 text-right">Retail Total</th>
                  <th className="py-3 px-3 text-right">Wholesale Price</th>
                  <th className="py-3 px-3 text-right">Retail Profit</th>
                  <th className="py-3 px-2 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono-nums">
                {filteredProducts.map((p) => {
                  const profits = calculateProfits(p.purchasePrice, p.customerPrice, p.wholesalePrice);
                  const totalProdPurchase = p.purchasePrice * p.currentStock;
                  const totalProdCustomer = p.customerPrice * p.currentStock;
                  const totalProdProfit = profits.customerProfit * p.currentStock;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className="font-sans font-semibold text-slate-200 block truncate max-w-xs">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-slate-400">{p.code}</span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-slate-100">
                        {p.currentStock} {p.unit}
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-400">
                        {formatCurrency(p.purchasePrice, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-amber-400">
                        {formatCurrency(totalProdPurchase, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-200">
                        {formatCurrency(p.customerPrice, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-100">
                        {formatCurrency(totalProdCustomer, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-blue-400">
                        {formatCurrency(p.wholesalePrice, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-400">
                        +{formatCurrency(totalProdProfit, settings.currencySymbol)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-emerald-400 font-mono text-[11px]">
                        +{profits.customerMarginPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-700 bg-slate-950 font-bold text-slate-100 text-xs">
                  <td className="py-3 px-3">Total Balance:</td>
                  <td className="py-3 px-2 text-center font-mono">{totalStockQty} units</td>
                  <td className="py-3 px-3"></td>
                  <td className="py-3 px-3 text-right text-amber-400 font-mono">
                    {formatCurrency(totalPurchaseValue, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-3"></td>
                  <td className="py-3 px-3 text-right font-mono">
                    {formatCurrency(totalCustomerValue, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-3"></td>
                  <td className="py-3 px-3 text-right text-emerald-400 font-mono">
                    +{formatCurrency(totalRetailProfit, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-2 text-right text-emerald-400 font-mono">
                    {totalPurchaseValue > 0 ? `+${Math.round((totalRetailProfit / totalPurchaseValue) * 100)}%` : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Profit Ranking */}
      {activeReportTab === 'profit' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span>Product Profitability Rankings</span>
          </h3>

          <div className="space-y-3">
            {rankedByProfit.map((prod, idx) => {
              const profits = calculateProfits(prod.purchasePrice, prod.customerPrice, prod.wholesalePrice);
              const totalPotentialItemProfit = profits.customerProfit * prod.currentStock;

              return (
                <div
                  key={prod.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-emerald-500/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-slate-800 text-emerald-400 flex items-center justify-center font-mono font-bold text-sm shrink-0">
                      #{idx + 1}
                    </span>
                    <img
                      src={prod.primaryImage || prod.images[0]}
                      alt={prod.name}
                      className="w-12 h-12 rounded-xl object-cover bg-slate-900 border border-slate-800 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-slate-100 text-sm">{prod.name}</h4>
                      <p className="text-xs text-slate-400">
                        {prod.code} • In Stock: <strong className="text-slate-200">{prod.currentStock} {prod.unit}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Unit Profit</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono-nums">
                        +{formatCurrency(profits.customerProfit, settings.currencySymbol)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Margin</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono">
                        +{profits.customerMarginPct}%
                      </span>
                    </div>
                    <div className="pl-3 border-l border-slate-800">
                      <span className="text-[10px] text-slate-400 block">Total Potential Profit</span>
                      <span className="text-base font-extrabold text-emerald-400 font-mono-nums">
                        +{formatCurrency(totalPotentialItemProfit, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Low Stock Report */}
      {activeReportTab === 'low_stock' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Restock Priority & Low Stock Alerts</span>
          </h3>

          {lowStockItems.length > 0 ? (
            <div className="divide-y divide-slate-800/80">
              {lowStockItems.map((prod) => {
                const isOut = prod.currentStock <= 0;
                return (
                  <div key={prod.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.primaryImage || prod.images[0]}
                        alt={prod.name}
                        className="w-11 h-11 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0"
                      />
                      <div>
                        <h4 className="font-bold text-slate-100 text-sm">{prod.name}</h4>
                        <span className="text-xs font-mono text-slate-400">{prod.code}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-bold font-mono px-3 py-1 rounded-full ${
                          isOut ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {isOut ? 'Out of Stock (0 units)' : `Stock: ${prod.currentStock} ${prod.unit} (Threshold: ${prod.lowStockThreshold})`}
                      </span>
                      <span className="text-xs text-slate-400 font-mono-nums">
                        Cost: {formatCurrency(prod.purchasePrice, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              All inventory levels are healthy and above reorder thresholds.
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Category Report */}
      {activeReportTab === 'category' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <span>Category Financial Valuation</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryReports.map((item) => (
              <div
                key={item.category.id}
                className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="font-bold text-slate-100 text-sm">{item.category.name}</h4>
                  <span className="text-xs font-mono text-slate-300 px-2 py-0.5 rounded bg-slate-800">
                    {item.count} items | {item.stock} units
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Cost Invested</span>
                    <strong className="text-amber-400 font-mono font-bold">
                      {formatCurrency(item.purchaseVal, settings.currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Retail Value</span>
                    <strong className="text-slate-200 font-mono font-bold">
                      {formatCurrency(item.salesVal, settings.currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Potential Profit</span>
                    <strong className="text-emerald-400 font-mono font-bold">
                      +{formatCurrency(item.profit, settings.currencySymbol)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
