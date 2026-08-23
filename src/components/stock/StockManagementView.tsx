import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import {
  Boxes,
  PlusCircle,
  MinusCircle,
  AlertTriangle,
  Download,
  Clock,
} from 'lucide-react';
import { formatDateBn, exportToCSV } from '../../utils/formatters';

export const StockManagementView: React.FC = () => {
  const {
    products,
    transactions,
    recordStockTransaction,
    settings,
    stockAdjustProduct,
    setStockAdjustProduct,
  } = useShop();

  // Transaction form state
  const [selectedProductId, setSelectedProductId] = useState<string>(
    stockAdjustProduct ? stockAdjustProduct.id : products[0]?.id || ''
  );
  const [transactionType, setTransactionType] = useState<'in' | 'sale' | 'damaged' | 'adjustment'>('in');
  const [quantity, setQuantity] = useState<number | ''>(1);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search & Filters for Ledger
  const [filterProduct, setFilterProduct] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !quantity || Number(quantity) <= 0) return;

    setIsSubmitting(true);
    try {
      const ok = await recordStockTransaction(
        selectedProductId,
        transactionType,
        Number(quantity),
        note.trim()
      );
      if (ok) {
        setQuantity(1);
        setNote('');
        if (stockAdjustProduct) {
          setStockAdjustProduct(null);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter((tx) => {
    if (filterProduct !== 'all' && tx.productId !== filterProduct) return false;
    if (filterType !== 'all' && tx.type !== filterType) return false;
    return true;
  });

  const handleExportStockCSV = () => {
    const exportData = filteredTransactions.map((tx) => ({
      'Date & Time': formatDateBn(tx.date),
      'Product Name': tx.productName,
      'SKU Code': tx.productCode,
      'Transaction Type':
        tx.type === 'in'
          ? 'Stock In (+)'
          : tx.type === 'sale'
          ? 'Sale (-)'
          : tx.type === 'damaged'
          ? 'Damaged / Scrap (-)'
          : 'Adjustment',
      'Quantity': tx.quantity,
      'Previous Stock': tx.previousStock,
      'New Stock': tx.newStock,
      'Reference Note': tx.note || '',
      'Recorded By': tx.performedBy,
    }));
    exportToCSV(`stock_ledger_${new Date().toISOString().slice(0, 10)}`, exportData);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <Boxes className="w-6 h-6 text-emerald-400" />
            <span>Stock & Inventory Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Record supplier stock arrivals, customer sales decrements, damaged write-offs and audit ledger
          </p>
        </div>

        <button
          onClick={handleExportStockCSV}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer w-fit"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Export Stock Ledger (CSV)</span>
        </button>
      </div>

      {/* Grid: Stock In/Out Form + Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Quick Action Entry Box */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Stock Entry Form</span>
              </h3>
              {selectedProduct && (
                <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-full bg-slate-800 text-slate-200">
                  In Stock: {selectedProduct.currentStock} {selectedProduct.unit}
                </span>
              )}
            </div>

            {/* 1. Transaction Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Select Transaction Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTransactionType('in')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    transactionType === 'in'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Stock In (+)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTransactionType('sale')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    transactionType === 'sale'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-950'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <MinusCircle className="w-4 h-4" />
                  <span>Sale (-)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTransactionType('damaged')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    transactionType === 'damaged'
                      ? 'bg-rose-600 text-white shadow-lg shadow-rose-950'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Damaged (-)</span>
                </button>
              </div>
            </div>

            {/* 2. Select Product */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Target Product
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none transition-all cursor-pointer"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code}) — Current: {p.currentStock} {p.unit}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Quantity & Unit */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Quantity ({selectedProduct?.unit || 'pcs'})
                </label>
                <div className="flex items-center gap-1">
                  {[1, 5, 10, 20, 50].map((quickN) => (
                    <button
                      key={quickN}
                      type="button"
                      onClick={() => setQuantity(quickN)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-300 cursor-pointer"
                    >
                      +{quickN}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-base font-mono font-bold text-slate-100 focus:outline-none transition-all"
              />
            </div>

            {/* 4. Note */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Reference / Invoice Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Supplier Batch #412 or Customer receipt"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-400 focus:outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !selectedProductId}
              className={`w-full py-3 px-4 font-bold text-sm text-white rounded-xl shadow-lg transition-all active:scale-[0.98] cursor-pointer ${
                transactionType === 'in'
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950'
                  : transactionType === 'sale'
                  ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-950'
                  : 'bg-rose-600 hover:bg-rose-500 shadow-rose-950'
              }`}
            >
              {transactionType === 'in'
                ? '+ Add Stock (Stock In)'
                : transactionType === 'sale'
                ? '- Record Customer Sale'
                : '- Write Off Damaged Stock'}
            </button>
          </form>
        </div>

        {/* Right: Low Stock & Summary Overview */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Product Preview Card */}
          {selectedProduct && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-lg flex items-center gap-4">
              <img
                src={selectedProduct.primaryImage || selectedProduct.images[0]}
                alt={selectedProduct.name}
                className="w-16 h-16 rounded-2xl object-cover bg-slate-950 border border-slate-800 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-slate-100 truncate">{selectedProduct.name}</h4>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {selectedProduct.code}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Current Stock</span>
                    <strong className="text-emerald-400 font-mono text-sm">
                      {selectedProduct.currentStock} {selectedProduct.unit}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Total In</span>
                    <strong className="text-slate-200 font-mono">
                      {selectedProduct.stockInTotal || selectedProduct.openingStock} {selectedProduct.unit}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Total Sold</span>
                    <strong className="text-blue-400 font-mono">
                      {selectedProduct.soldQuantity || 0} {selectedProduct.unit}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Damaged</span>
                    <strong className="text-rose-400 font-mono">
                      {selectedProduct.damagedQuantity || 0} {selectedProduct.unit}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Low Stock Items Fast List */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Restock Alerts (Low Stock & Out of Stock)</span>
              </h4>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {products
                .filter((p) => p.currentStock <= (p.lowStockThreshold || settings.defaultLowStock))
                .map((prod) => (
                  <div
                    key={prod.id}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={prod.primaryImage || prod.images[0]}
                        alt={prod.name}
                        className="w-9 h-9 rounded-lg object-cover bg-slate-900 border border-slate-800 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate">{prod.name}</p>
                        <p className="text-[10px] font-mono text-slate-400">{prod.code}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-bold font-mono px-2 py-0.5 rounded-md ${
                          prod.currentStock <= 0
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {prod.currentStock} {prod.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductId(prod.id);
                          setTransactionType('in');
                        }}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Restock
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stock Transactions Ledger Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span>Stock Movement Ledger & Audit History</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Comprehensive log of inward arrivals, sales out, and manual inventory adjustments
            </p>
          </div>

          {/* Ledger Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">All Movement Types</option>
              <option value="in">Stock In (+)</option>
              <option value="sale">Sales (-)</option>
              <option value="damaged">Damaged (-)</option>
            </select>

            <select
              value={filterProduct}
              onChange={(e) => setFilterProduct(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none max-w-xs truncate cursor-pointer"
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

        {/* Ledger Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-3">Product / SKU</th>
                <th className="py-3 px-3 text-center">Type</th>
                <th className="py-3 px-3 text-center">Qty</th>
                <th className="py-3 px-3 text-center">Stock Change</th>
                <th className="py-3 px-3">Reference / Note</th>
                <th className="py-3 px-4 text-right">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredTransactions.map((tx) => {
                const isIn = tx.type === 'in' || tx.type === 'return';
                const isSale = tx.type === 'sale';
                const isDamaged = tx.type === 'damaged';

                return (
                  <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 text-slate-400 font-mono">{formatDateBn(tx.date)}</td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-200 block truncate max-w-xs">
                        {tx.productName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{tx.productCode}</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${
                          isIn
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : isSale
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {isIn && <PlusCircle className="w-3 h-3" />}
                        {isSale && <MinusCircle className="w-3 h-3" />}
                        {isDamaged && <AlertTriangle className="w-3 h-3" />}
                        {isIn ? 'Stock In' : isSale ? 'Sale' : isDamaged ? 'Damaged' : 'Adjust'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-sm">
                      <span className={isIn ? 'text-emerald-400' : 'text-rose-400'}>
                        {isIn ? `+${tx.quantity}` : `-${tx.quantity}`}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-slate-300">
                      {tx.previousStock} → <strong className="text-slate-100">{tx.newStock}</strong>
                    </td>
                    <td className="py-3 px-3 text-slate-400 italic">{tx.note || '—'}</td>
                    <td className="py-3 px-4 text-right text-slate-400">{tx.performedBy}</td>
                  </tr>
                );
              })}

              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No stock transaction records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
