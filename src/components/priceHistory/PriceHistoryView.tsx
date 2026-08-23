import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import {
  History,
  Search,
  Download,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { formatCurrency, formatDateBn, exportToCSV } from '../../utils/formatters';

export const PriceHistoryView: React.FC = () => {
  const { priceHistory, products, settings } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('all');

  const filteredHistory = priceHistory.filter((item) => {
    if (selectedProduct !== 'all' && item.productId !== selectedProduct) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.productName.toLowerCase().includes(q);
      const matchCode = item.productCode.toLowerCase().includes(q);
      const matchReason = (item.reason || '').toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchReason) return false;
    }
    return true;
  });

  const handleExportCSV = () => {
    const exportData = filteredHistory.map((h) => ({
      'Date & Time': formatDateBn(h.date),
      'Product Name': h.productName,
      'SKU Code': h.productCode,
      'Old Purchase Cost': h.oldPurchasePrice,
      'New Purchase Cost': h.newPurchasePrice,
      'Old Retail Price': h.oldCustomerPrice,
      'New Retail Price': h.newCustomerPrice,
      'Old Wholesale Price': h.oldWholesalePrice,
      'New Wholesale Price': h.newWholesalePrice,
      'Reason for Revision': h.reason || '',
      'Updated By': h.changedBy,
    }));
    exportToCSV(`price_history_${new Date().toISOString().slice(0, 10)}`, exportData);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <History className="w-6 h-6 text-emerald-400" />
            <span>Price Revision History</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Complete audit trail of cost, retail, and wholesale price changes over time
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer w-fit"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Download History (CSV)</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product name, SKU, or revision reason..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 pl-10 pr-3 text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
          />
        </div>

        <div className="sm:w-72">
          <select
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="all">All Products ({products.length})</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* History Timeline Cards */}
      <div className="space-y-3">
        {filteredHistory.map((item) => {
          const purchaseDiff = item.newPurchasePrice - item.oldPurchasePrice;
          const customerDiff = item.newCustomerPrice - item.oldCustomerPrice;
          const wholesaleDiff = item.newWholesalePrice - item.oldWholesalePrice;

          return (
            <div
              key={item.id}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold font-mono">
                    {settings.currencySymbol}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100 text-sm">{item.productName}</h3>
                    <span className="text-[11px] font-mono text-slate-400">{item.productCode}</span>
                  </div>
                </div>

                <div className="text-right text-xs text-slate-400">
                  <div className="flex items-center gap-1 font-mono sm:justify-end">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDateBn(item.date)}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-0.5 block">
                    Updated By: <strong className="text-slate-300">{item.changedBy}</strong>
                  </span>
                </div>
              </div>

              {/* Pricing Cards Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {/* Purchase Price Change */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-amber-400 font-semibold">Purchase Cost</span>
                    {purchaseDiff !== 0 && (
                      <span
                        className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                          purchaseDiff > 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {purchaseDiff > 0 ? `+${formatCurrency(purchaseDiff, settings.currencySymbol)}` : formatCurrency(purchaseDiff, settings.currencySymbol)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold mt-1">
                    <span className="text-slate-400 line-through">{formatCurrency(item.oldPurchasePrice, settings.currencySymbol)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-amber-400">{formatCurrency(item.newPurchasePrice, settings.currencySymbol)}</span>
                  </div>
                </div>

                {/* Customer Price Change */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-emerald-400 font-semibold">Retail Price</span>
                    {customerDiff !== 0 && (
                      <span
                        className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                          customerDiff > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {customerDiff > 0 ? `+${formatCurrency(customerDiff, settings.currencySymbol)}` : formatCurrency(customerDiff, settings.currencySymbol)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold mt-1">
                    <span className="text-slate-400 line-through">{formatCurrency(item.oldCustomerPrice, settings.currencySymbol)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-emerald-400">{formatCurrency(item.newCustomerPrice, settings.currencySymbol)}</span>
                  </div>
                </div>

                {/* Wholesale Price Change */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-blue-400 font-semibold">Wholesale Price</span>
                    {wholesaleDiff !== 0 && (
                      <span
                        className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                          wholesaleDiff > 0 ? 'bg-blue-500/20 text-blue-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {wholesaleDiff > 0 ? `+${formatCurrency(wholesaleDiff, settings.currencySymbol)}` : formatCurrency(wholesaleDiff, settings.currencySymbol)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold mt-1">
                    <span className="text-slate-400 line-through">{formatCurrency(item.oldWholesalePrice, settings.currencySymbol)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-blue-400">{formatCurrency(item.newWholesalePrice, settings.currencySymbol)}</span>
                  </div>
                </div>
              </div>

              {item.reason && (
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60 text-xs text-slate-300">
                  <strong className="text-slate-400">Reason:</strong> {item.reason}
                </div>
              )}
            </div>
          );
        })}

        {filteredHistory.length === 0 && (
          <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-3xl text-slate-400 text-xs">
            No price change records found.
          </div>
        )}
      </div>
    </div>
  );
};
