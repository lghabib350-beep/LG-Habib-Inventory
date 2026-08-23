import React, { useState } from 'react';
import { useShop } from '../../context/ShopContext';
import { Product } from '../../types';
import {
  X,
  Edit,
  Trash2,
  Boxes,
  Plus,
  Minus,
  TrendingUp,
  EyeOff,
  Calendar,
  History,
  Tag,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency, formatDateBn, calculateProfits } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';

interface ProductDetailsModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  onClose,
}) => {
  const {
    categories,
    deleteProduct,
    setEditingProduct,
    settings,
    priceHistory,
    recordStockTransaction,
  } = useShop();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isStockQuickOpen, setIsStockQuickOpen] = useState(false);
  const [stockActionType, setStockActionType] = useState<'in' | 'sale' | 'damaged'>('in');
  const [quickQty, setQuickQty] = useState<number | ''>(1);
  const [quickNote, setQuickNote] = useState('');

  if (!product) return null;

  const category = categories.find((c) => c.id === product.categoryId);
  const profits = calculateProfits(product.purchasePrice, product.customerPrice, product.wholesalePrice);
  const images = product.images?.length > 0 ? product.images : [product.primaryImage];
  const activeImage = images[activeImageIndex] || product.primaryImage;

  const isLowStock = product.currentStock > 0 && product.currentStock <= (product.lowStockThreshold || settings.defaultLowStock);
  const isOutOfStock = product.currentStock <= 0;

  // Filter price history for this product
  const productPriceHistory = priceHistory.filter((h) => h.productId === product.id);

  const handleDelete = async () => {
    await deleteProduct(product.id);
    setIsDeleteConfirmOpen(false);
    onClose();
  };

  const handleQuickStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQty || Number(quickQty) <= 0) return;
    const ok = await recordStockTransaction(product.id, stockActionType, Number(quickQty), quickNote);
    if (ok) {
      setIsStockQuickOpen(false);
      setQuickQty(1);
      setQuickNote('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-5 sm:px-8 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 shrink-0">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Tag className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-100 truncate max-w-md">
                    {product.name}
                  </h2>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300">
                    {product.code}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {category?.name || 'Category'} • {product.brand || 'General'} {product.model && `(${product.model})`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditingProduct(product);
                  onClose();
                }}
                className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
                title="Edit product"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="p-2 text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 rounded-xl transition-colors cursor-pointer"
                title="Delete product"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="overflow-y-auto p-5 sm:p-8 space-y-7 flex-1">
            {/* Top Grid: Images + Key Stats */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Column: Image Gallery */}
              <div className="md:col-span-5 space-y-3">
                <div className="aspect-square rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden relative group">
                  <img
                    src={activeImage}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Stock Pill on image */}
                  <div className="absolute top-3 left-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono shadow-lg backdrop-blur-md ${
                        isOutOfStock
                          ? 'bg-rose-600/90 text-white'
                          : isLowStock
                          ? 'bg-amber-600/90 text-white'
                          : 'bg-emerald-600/90 text-white'
                      }`}
                    >
                      <Boxes className="w-3.5 h-3.5" />
                      {isOutOfStock ? 'Out of Stock' : `${product.currentStock} ${product.unit} In Stock`}
                    </span>
                  </div>
                </div>

                {/* Thumbnails row */}
                {images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {images.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImageIndex(i)}
                        className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                          activeImageIndex === i ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-800 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="thumb" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Pricing Breakdown & Margins */}
              <div className="md:col-span-7 space-y-4">
                {/* Price Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {/* Purchase Price (Protected in customer mode) */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Purchase Cost
                    </span>
                    {settings.isCustomerMode ? (
                      <div className="flex items-center gap-1 text-amber-400 font-bold text-sm">
                        <EyeOff className="w-3.5 h-3.5" /> Hidden
                      </div>
                    ) : (
                      <p className="text-xl font-extrabold text-amber-400 font-mono-nums">
                        {formatCurrency(product.purchasePrice, settings.currencySymbol)}
                      </p>
                    )}
                  </div>

                  {/* Customer Price */}
                  <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-800/40">
                    <span className="text-[11px] font-semibold text-emerald-300 block mb-1">
                      Retail Price
                    </span>
                    <p className="text-xl font-extrabold text-emerald-400 font-mono-nums">
                      {formatCurrency(product.customerPrice, settings.currencySymbol)}
                    </p>
                  </div>

                  {/* Wholesale Price */}
                  <div className="p-3.5 rounded-2xl bg-blue-950/40 border border-blue-800/40">
                    <span className="text-[11px] font-semibold text-blue-300 block mb-1">
                      Wholesale Price
                    </span>
                    <p className="text-xl font-extrabold text-blue-400 font-mono-nums">
                      {formatCurrency(product.wholesalePrice, settings.currencySymbol)}
                    </p>
                  </div>
                </div>

                {/* Min Selling Price */}
                {product.minSellingPrice && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Minimum Selling Price:</span>
                    <span className="font-bold text-slate-200 font-mono-nums">
                      {formatCurrency(product.minSellingPrice, settings.currencySymbol)}
                    </span>
                  </div>
                )}

                {/* Profit Analysis (Admin only) */}
                {!settings.isCustomerMode ? (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      <span>Profit & Margin Analysis</span>
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                        <span className="text-xs text-slate-400 block">Retail Profit / Unit</span>
                        <p className="text-lg font-bold text-emerald-400 font-mono-nums mt-0.5">
                          +{formatCurrency(profits.customerProfit, settings.currencySymbol)}
                        </p>
                        <span className="text-[11px] text-emerald-300 font-mono font-semibold">
                          Margin: +{profits.customerMarginPct}%
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <span className="text-xs text-slate-400 block">Wholesale Profit / Unit</span>
                        <p className="text-lg font-bold text-blue-400 font-mono-nums mt-0.5">
                          +{formatCurrency(profits.wholesaleProfit, settings.currencySymbol)}
                        </p>
                        <span className="text-[11px] text-blue-300 font-mono font-semibold">
                          Margin: +{profits.wholesaleMarginPct}%
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-400 pt-1 flex items-center justify-between border-t border-slate-800/80">
                      <span>Total Stock Inventory Cost:</span>
                      <strong className="text-slate-200 font-mono-nums">
                        {formatCurrency(product.purchasePrice * product.currentStock, settings.currencySymbol)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center text-xs text-amber-300">
                    🔒 Customer mode active: cost and profit figures are protected and hidden.
                  </div>
                )}

                {/* Quick Stock Controls */}
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Boxes className="w-4 h-4 text-emerald-400" />
                      <span>Quick Stock Adjustment</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-300">
                      Current: {product.currentStock} {product.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => {
                        setStockActionType('in');
                        setIsStockQuickOpen(true);
                      }}
                      className="py-2.5 px-3 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-xl text-xs font-semibold border border-emerald-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Stock In (+)</span>
                    </button>

                    <button
                      onClick={() => {
                        setStockActionType('sale');
                        setIsStockQuickOpen(true);
                      }}
                      className="py-2.5 px-3 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white rounded-xl text-xs font-semibold border border-blue-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span>Sale (-)</span>
                    </button>

                    <button
                      onClick={() => {
                        setStockActionType('damaged');
                        setIsStockQuickOpen(true);
                      }}
                      className="py-2.5 px-3 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-semibold border border-rose-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Damaged</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stock In/Out Input Drawer */}
            {isStockQuickOpen && (
              <form
                onSubmit={handleQuickStockSubmit}
                className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/40 animate-in slide-in-from-top-2 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>
                      {stockActionType === 'in'
                        ? 'Add Stock (Stock In)'
                        : stockActionType === 'sale'
                        ? 'Record Sale'
                        : 'Record Damaged / Removed Stock'}
                    </span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsStockQuickOpen(false)}
                    className="text-slate-400 hover:text-white text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Quantity ({product.unit})
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={quickQty}
                      onChange={(e) => setQuickQty(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Note / Reference</label>
                    <input
                      type="text"
                      value={quickNote}
                      onChange={(e) => setQuickNote(e.target.value)}
                      placeholder="e.g., Invoice #1024 or Customer memo"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsStockQuickOpen(false)}
                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </form>
            )}

            {/* Description & Additional Info */}
            {product.description && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Description</h4>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-2xl border border-slate-800/80 whitespace-pre-wrap">
                  {product.description}
                </p>
              </div>
            )}

            {/* Notes */}
            {product.notes && (
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Internal Notes</h4>
                <p className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  {product.notes}
                </p>
              </div>
            )}

            {/* Price History Timeline */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-400" />
                  <span>Price History Log ({productPriceHistory.length})</span>
                </h4>
              </div>

              {productPriceHistory.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {productPriceHistory.map((hist) => (
                    <div
                      key={hist.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3 font-mono font-semibold">
                          <span className="text-amber-400">
                            Cost: {formatCurrency(hist.oldPurchasePrice, settings.currencySymbol)} → {formatCurrency(hist.newPurchasePrice, settings.currencySymbol)}
                          </span>
                          <span className="text-emerald-400">
                            Retail: {formatCurrency(hist.oldCustomerPrice, settings.currencySymbol)} → {formatCurrency(hist.newCustomerPrice, settings.currencySymbol)}
                          </span>
                          <span className="text-blue-400">
                            Wholesale: {formatCurrency(hist.oldWholesalePrice, settings.currencySymbol)} → {formatCurrency(hist.newWholesalePrice, settings.currencySymbol)}
                          </span>
                        </div>
                        {hist.reason && (
                          <p className="text-slate-400 text-[11px]">Reason: {hist.reason}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0 text-[11px] text-slate-400">
                        <span>{formatDateBn(hist.date)}</span>
                        <span className="block text-slate-400">{hist.changedBy}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  No previous price revisions recorded for this product yet.
                </p>
              )}
            </div>

            {/* Timestamps */}
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Added: {formatDateBn(product.createdAt)}
              </span>
              <span>Last updated: {formatDateBn(product.updatedAt)}</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:px-8 border-t border-slate-800 bg-slate-900/95 flex items-center justify-between shrink-0">
            <button
              onClick={() => {
                setEditingProduct(product);
                onClose();
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 text-emerald-400" />
              <span>Edit Details</span>
            </button>

            <button
              onClick={onClose}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title="Confirm Product Deletion"
        message={`Are you sure you want to permanently delete '${product.name}'? This action cannot be undone.`}
        confirmText="Yes, Permanently Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
    </>
  );
};
