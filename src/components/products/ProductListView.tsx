import React, { useState, useMemo } from 'react';
import { useShop } from '../../context/ShopContext';
import { Product } from '../../types';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Edit,
  Trash2,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
  Package,
} from 'lucide-react';
import { formatCurrency, calculateProfits, exportToCSV } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';

export const ProductListView: React.FC = () => {
  const {
    products,
    categories,
    settings,
    setIsAddProductOpen,
    setSelectedProductForDetail,
    setEditingProduct,
    deleteProduct,
  } = useShop();

  // View mode
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedStockStatus, setSelectedStockStatus] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [sortBy, setSortBy] = useState<string>('date_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Delete modal state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Unique Brands list
  const uniqueBrands = useMemo(() => {
    const brands = new Set<string>();
    products.forEach((p) => {
      if (p.brand && p.brand.trim()) brands.add(p.brand.trim());
    });
    return Array.from(brands);
  }, [products]);

  // Filtering Logic
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const categoryName = categories.find((c) => c.id === product.categoryId)?.name.toLowerCase() || '';
        const matchName = product.name.toLowerCase().includes(q);
        const matchCode = product.code.toLowerCase().includes(q);
        const matchBrand = (product.brand || '').toLowerCase().includes(q);
        const matchModel = (product.model || '').toLowerCase().includes(q);
        const matchCat = categoryName.includes(q);
        if (!matchName && !matchCode && !matchBrand && !matchModel && !matchCat) {
          return false;
        }
      }

      // Category filter
      if (selectedCategory !== 'all' && product.categoryId !== selectedCategory) {
        return false;
      }

      // Brand filter
      if (selectedBrand !== 'all' && product.brand !== selectedBrand) {
        return false;
      }

      // Stock status filter
      const lowThreshold = product.lowStockThreshold || settings.defaultLowStock;
      if (selectedStockStatus === 'in_stock') {
        if (product.currentStock <= lowThreshold) return false;
      } else if (selectedStockStatus === 'low_stock') {
        if (product.currentStock <= 0 || product.currentStock > lowThreshold) return false;
      } else if (selectedStockStatus === 'out_of_stock') {
        if (product.currentStock > 0) return false;
      }

      return true;
    });
  }, [products, categories, searchQuery, selectedCategory, selectedBrand, selectedStockStatus, settings]);

  // Sorting Logic
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'price_asc':
          return a.customerPrice - b.customerPrice;
        case 'price_desc':
          return b.customerPrice - a.customerPrice;
        case 'stock_asc':
          return a.currentStock - b.currentStock;
        case 'stock_desc':
          return b.currentStock - a.currentStock;
        case 'profit_desc':
          return (b.customerPrice - b.purchasePrice) - (a.customerPrice - a.purchasePrice);
        case 'date_asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'date_desc':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [filteredProducts, sortBy]);

  // Pagination Logic
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedProducts.slice(start, start + itemsPerPage);
  }, [sortedProducts, currentPage, itemsPerPage]);

  const handleExportCSV = () => {
    const exportData = sortedProducts.map((p) => {
      const cat = categories.find((c) => c.id === p.categoryId)?.name || 'N/A';
      const profits = calculateProfits(p.purchasePrice, p.customerPrice, p.wholesalePrice);
      return {
        'Product Name': p.name,
        'SKU Code': p.code,
        'Category': cat,
        'Brand': p.brand,
        'Model': p.model || '',
        'Purchase Cost': p.purchasePrice,
        'Retail Price': p.customerPrice,
        'Wholesale Price': p.wholesalePrice,
        'Min Selling Price': p.minSellingPrice || '',
        'Current Stock': p.currentStock,
        'Unit': p.unit,
        'Retail Margin': profits.customerProfit,
        'Margin %': `${profits.customerMarginPct}%`,
        'Total Stock Cost': p.purchasePrice * p.currentStock,
      };
    });
    exportToCSV(`products_catalog_${new Date().toISOString().slice(0, 10)}`, exportData);
  };

  const confirmDelete = async () => {
    if (productToDelete) {
      await deleteProduct(productToDelete.id);
      setProductToDelete(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-400" />
            <span>Product Catalog & Inventory</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Total <strong className="text-slate-200">{products.length}</strong> items | Filtered:{' '}
            <strong className="text-emerald-400">{sortedProducts.length}</strong> items
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
            title="Download CSV / Excel spreadsheet"
          >
            <Download className="w-4 h-4 text-blue-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsAddProductOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-950 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search product, SKU code, brand or model..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 pl-10 pr-3 text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => {
                const count = products.filter((p) => p.categoryId === c.id).length;
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Brand Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedBrand}
              onChange={(e) => {
                setSelectedBrand(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all">All Brands</option>
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="lg:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="date_desc">Date: Newest First</option>
              <option value="date_asc">Date: Oldest First</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
              <option value="price_desc">Retail Price: High to Low</option>
              <option value="price_asc">Retail Price: Low to High</option>
              <option value="profit_desc">Highest Profit Margin</option>
              <option value="stock_asc">Lowest Stock First</option>
              <option value="stock_desc">Highest Stock First</option>
            </select>
          </div>
        </div>

        {/* Second Row: Stock Status Pills + View Mode Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          {/* Stock Status Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 mr-1">Stock Status:</span>
            {[
              { id: 'all', label: 'All Items' },
              { id: 'in_stock', label: 'In Stock' },
              { id: 'low_stock', label: 'Low Stock' },
              { id: 'out_of_stock', label: 'Out of Stock' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => {
                  setSelectedStockStatus(st.id as any);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedStockStatus === st.id
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Table / Grid Toggle */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Grid Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Product List Content (Table or Grid) */}
      {paginatedProducts.length > 0 ? (
        viewMode === 'table' ? (
          /* Table View */
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Product & SKU</th>
                    <th className="py-3.5 px-3">Category / Brand</th>
                    {!settings.isCustomerMode && <th className="py-3.5 px-3 text-right">Purchase Cost</th>}
                    <th className="py-3.5 px-3 text-right">Retail Price</th>
                    <th className="py-3.5 px-3 text-right">Wholesale Price</th>
                    <th className="py-3.5 px-3 text-center">Current Stock</th>
                    {!settings.isCustomerMode && <th className="py-3.5 px-3 text-right">Retail Profit</th>}
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {paginatedProducts.map((prod) => {
                    const category = categories.find((c) => c.id === prod.categoryId);
                    const profits = calculateProfits(prod.purchasePrice, prod.customerPrice, prod.wholesalePrice);
                    const isOut = prod.currentStock <= 0;
                    const isLow = prod.currentStock > 0 && prod.currentStock <= (prod.lowStockThreshold || settings.defaultLowStock);

                    return (
                      <tr
                        key={prod.id}
                        onClick={() => setSelectedProductForDetail(prod)}
                        className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      >
                        {/* Name & Image */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.primaryImage || prod.images[0]}
                              alt={prod.name}
                              className="w-12 h-12 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-100 group-hover:text-emerald-400 transition-colors truncate max-w-xs">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                                <span className="font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                                  {prod.code}
                                </span>
                                {prod.model && <span>{prod.model}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category & Brand */}
                        <td className="py-3 px-3">
                          <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300">
                            {category?.name || 'General'}
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-0.5">
                            {prod.brand || 'General'}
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

                        {/* Current Stock */}
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold font-mono ${
                                isOut
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : isLow
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {prod.currentStock} {prod.unit}
                            </span>
                            {isLow && (
                              <span className="text-[10px] text-amber-400 mt-0.5">Low Stock</span>
                            )}
                            {isOut && (
                              <span className="text-[10px] text-rose-400 mt-0.5">Out of Stock</span>
                            )}
                          </div>
                        </td>

                        {/* Retail Profit */}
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

                        {/* Actions */}
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedProductForDetail(prod)}
                              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                              title="Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingProduct(prod)}
                              className="p-1.5 text-slate-300 hover:text-emerald-400 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setProductToDelete(prod)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Grid Card View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedProducts.map((prod) => {
              const category = categories.find((c) => c.id === prod.categoryId);
              const profits = calculateProfits(prod.purchasePrice, prod.customerPrice, prod.wholesalePrice);
              const isOut = prod.currentStock <= 0;
              const isLow = prod.currentStock > 0 && prod.currentStock <= (prod.lowStockThreshold || settings.defaultLowStock);

              return (
                <div
                  key={prod.id}
                  onClick={() => setSelectedProductForDetail(prod)}
                  className="bg-slate-900/90 border border-slate-800/90 hover:border-emerald-500/50 rounded-2xl p-4 shadow-lg flex flex-col justify-between transition-all group cursor-pointer"
                >
                  <div>
                    {/* Image & Stock Badge */}
                    <div className="aspect-video rounded-xl bg-slate-950 border border-slate-800 overflow-hidden relative mb-3">
                      <img
                        src={prod.primaryImage || prod.images[0]}
                        alt={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 left-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono shadow-md backdrop-blur-md ${
                            isOut
                              ? 'bg-rose-600 text-white'
                              : isLow
                              ? 'bg-amber-600 text-white'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {prod.currentStock} {prod.unit}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/70 text-slate-200 backdrop-blur-sm">
                          {prod.code}
                        </span>
                      </div>
                    </div>

                    {/* Name & Category */}
                    <h3 className="font-bold text-slate-100 group-hover:text-emerald-400 transition-colors line-clamp-1">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {category?.name} • {prod.brand}
                    </p>

                    {/* Pricing Grid */}
                    <div className="grid grid-cols-2 gap-2 my-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Retail Price</span>
                        <span className="text-sm font-extrabold text-emerald-400 font-mono-nums">
                          {formatCurrency(prod.customerPrice, settings.currencySymbol)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Wholesale Price</span>
                        <span className="text-sm font-bold text-blue-400 font-mono-nums">
                          {formatCurrency(prod.wholesalePrice, settings.currencySymbol)}
                        </span>
                      </div>

                      {!settings.isCustomerMode && (
                        <>
                          <div className="pt-1 border-t border-slate-800">
                            <span className="text-[10px] text-slate-400 block">Purchase Cost</span>
                            <span className="text-xs font-bold text-amber-400 font-mono-nums">
                              {formatCurrency(prod.purchasePrice, settings.currencySymbol)}
                            </span>
                          </div>
                          <div className="pt-1 border-t border-slate-800">
                            <span className="text-[10px] text-slate-400 block">Retail Margin</span>
                            <span className="text-xs font-bold text-emerald-400 font-mono-nums">
                              +{formatCurrency(profits.customerProfit, settings.currencySymbol)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div
                    className="flex items-center justify-between pt-2 border-t border-slate-800/60"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => setEditingProduct(prod)}
                      className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => setProductToDelete(prod)}
                      className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Empty State */
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-3xl space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Package className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-200">No matching products found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No products match the selected filters. Try clearing the search query or adding new products.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedBrand('all');
              setSelectedStockStatus('all');
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-900/90 border border-slate-800 rounded-2xl">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Show per page:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span>items</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold font-mono px-3 py-1 rounded-lg bg-slate-950 text-slate-200 border border-slate-800">
              Page {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-slate-200 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!productToDelete}
        title="Confirm Product Deletion"
        message={`Are you sure you want to permanently delete '${productToDelete?.name}'?`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={confirmDelete}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
};
