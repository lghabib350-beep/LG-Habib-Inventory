import React, { useState, useEffect, useRef } from 'react';
import { useShop } from '../../context/ShopContext';
import { Product } from '../../types';
import { StorageService } from '../../services/storage';
import {
  X,
  Upload,
  Camera,
  Trash2,
  Check,
  Package,
  RefreshCw,
  Plus,
  Image as ImageIcon,
} from 'lucide-react';
import { calculateProfits, formatCurrency, generateSKU } from '../../utils/formatters';
import confetti from 'canvas-confetti';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
}) => {
  const { categories, addProduct, updateProduct, settings, addCategory } = useShop();

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [notes, setNotes] = useState('');

  // Pricing
  const [purchasePrice, setPurchasePrice] = useState<number | ''>('');
  const [customerPrice, setCustomerPrice] = useState<number | ''>('');
  const [wholesalePrice, setWholesalePrice] = useState<number | ''>('');
  const [minSellingPrice, setMinSellingPrice] = useState<number | ''>('');
  const [priceChangeReason, setPriceChangeReason] = useState('');

  // Stock
  const [openingStock, setOpeningStock] = useState<number | ''>(5);
  const [currentStock, setCurrentStock] = useState<number | ''>(5);
  const [lowStockThreshold, setLowStockThreshold] = useState<number | ''>(3);

  // Images
  const [images, setImages] = useState<string[]>([]);
  const [primaryImage, setPrimaryImage] = useState<string>('');
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Camera State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quick Category creation
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prepopulate form when editing
  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name || '');
      setCode(productToEdit.code || '');
      setCategoryId(productToEdit.categoryId || (categories[0]?.id || ''));
      setBrand(productToEdit.brand || '');
      setModel(productToEdit.model || '');
      setDescription(productToEdit.description || '');
      setUnit(productToEdit.unit || 'pcs');
      setNotes(productToEdit.notes || '');

      setPurchasePrice(productToEdit.purchasePrice ?? '');
      setCustomerPrice(productToEdit.customerPrice ?? '');
      setWholesalePrice(productToEdit.wholesalePrice ?? '');
      setMinSellingPrice(productToEdit.minSellingPrice ?? '');
      setPriceChangeReason('');

      setOpeningStock(productToEdit.openingStock ?? 0);
      setCurrentStock(productToEdit.currentStock ?? 0);
      setLowStockThreshold(productToEdit.lowStockThreshold ?? settings.defaultLowStock);

      setImages(productToEdit.images || []);
      setPrimaryImage(productToEdit.primaryImage || productToEdit.images?.[0] || '');
    } else {
      // Defaults for Add
      setName('');
      setCode(generateSKU('PRD'));
      setCategoryId(categories[0]?.id || '');
      setBrand('');
      setModel('');
      setDescription('');
      setUnit('pcs');
      setNotes('');

      setPurchasePrice('');
      setCustomerPrice('');
      setWholesalePrice('');
      setMinSellingPrice('');
      setPriceChangeReason('');

      setOpeningStock(10);
      setCurrentStock(10);
      setLowStockThreshold(settings.defaultLowStock || 3);

      setImages([]);
      setPrimaryImage('');
    }
    setErrors({});
  }, [productToEdit, isOpen, categories, settings]);

  // Clean up camera on unmount or close
  useEffect(() => {
    if (!isOpen && cameraStream) {
      stopCamera();
    }
  }, [isOpen, cameraStream]);

  if (!isOpen) return null;

  // Real-time calculations
  const numPurchase = Number(purchasePrice) || 0;
  const numCustomer = Number(customerPrice) || 0;
  const numWholesale = Number(wholesalePrice) || 0;

  const profits = calculateProfits(numPurchase, numCustomer, numWholesale);

  // File Upload Handler (Stores in local ShopInventory/images/ folder)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const result = event.target?.result as string;
        if (result) {
          try {
            const savedUrl = await StorageService.uploadImage(result, file.name);
            setImages((prev) => {
              const next = [...prev, savedUrl];
              if (!primaryImage) setPrimaryImage(savedUrl);
              return next;
            });
          } catch {
            setImages((prev) => {
              const next = [...prev, result];
              if (!primaryImage) setPrimaryImage(result);
              return next;
            });
          }
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  // Direct Camera Start
  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      alert('Unable to access camera. Please verify camera permissions in your browser.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      try {
        const savedUrl = await StorageService.uploadImage(dataUrl, 'camera_capture.jpg');
        setImages((prev) => {
          const next = [...prev, savedUrl];
          if (!primaryImage) setPrimaryImage(savedUrl);
          return next;
        });
      } catch {
        setImages((prev) => {
          const next = [...prev, dataUrl];
          if (!primaryImage) setPrimaryImage(dataUrl);
          return next;
        });
      }
      stopCamera();
    }
  };

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    setImages((prev) => {
      const next = [...prev, imageUrlInput.trim()];
      if (!primaryImage) setPrimaryImage(imageUrlInput.trim());
      return next;
    });
    setImageUrlInput('');
  };

  const removeImage = (index: number) => {
    const target = images[index];
    const nextImages = images.filter((_, i) => i !== index);
    setImages(nextImages);
    if (primaryImage === target) {
      setPrimaryImage(nextImages[0] || '');
    }
  };

  const handleQuickAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const created = await addCategory({
      name: newCategoryName.trim(),
      nameEn: newCategoryName.trim(),
      slug: newCategoryName.toLowerCase().replace(/\s+/g, '-'),
      iconName: 'Package',
      color: 'emerald',
    });
    setCategoryId(created.id);
    setNewCategoryName('');
    setIsAddingNewCategory(false);
  };

  // Form Validation & Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = 'Please enter product name';
    if (!code.trim()) newErrors.code = 'Product code / SKU is required';
    if (!categoryId) newErrors.categoryId = 'Please select a category';
    if (purchasePrice === '' || Number(purchasePrice) < 0) newErrors.purchasePrice = 'Enter a valid purchase cost';
    if (customerPrice === '' || Number(customerPrice) < 0) newErrors.customerPrice = 'Enter a valid retail price';
    if (wholesalePrice === '' || Number(wholesalePrice) < 0) newErrors.wholesalePrice = 'Enter a valid wholesale price';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const finalImages = images.length > 0 ? images : [
        'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80',
      ];
      const mainImg = primaryImage || finalImages[0];

      if (productToEdit) {
        // Edit mode
        await updateProduct(
          productToEdit.id,
          {
            name: name.trim(),
            code: code.trim(),
            categoryId,
            brand: brand.trim() || 'General / Generic',
            model: model.trim(),
            description: description.trim(),
            unit: unit.trim() || 'pcs',
            notes: notes.trim(),
            purchasePrice: Number(purchasePrice),
            customerPrice: Number(customerPrice),
            wholesalePrice: Number(wholesalePrice),
            minSellingPrice: minSellingPrice !== '' ? Number(minSellingPrice) : Number(customerPrice),
            currentStock: Number(currentStock) || 0,
            lowStockThreshold: Number(lowStockThreshold) || settings.defaultLowStock,
            images: finalImages,
            primaryImage: mainImg,
          },
          priceChangeReason
        );
      } else {
        // Add new
        await addProduct({
          name: name.trim(),
          code: code.trim(),
          categoryId,
          brand: brand.trim() || 'General / Generic',
          model: model.trim(),
          description: description.trim(),
          unit: unit.trim() || 'pcs',
          notes: notes.trim(),
          purchasePrice: Number(purchasePrice),
          customerPrice: Number(customerPrice),
          wholesalePrice: Number(wholesalePrice),
          minSellingPrice: minSellingPrice !== '' ? Number(minSellingPrice) : Number(customerPrice),
          openingStock: Number(openingStock) || 0,
          currentStock: Number(currentStock) || Number(openingStock) || 0,
          lowStockThreshold: Number(lowStockThreshold) || settings.defaultLowStock,
          images: finalImages,
          primaryImage: mainImg,
        });

        // Trigger celebratory confetti on new product
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.8 },
          });
        } catch {
          // ignore if canvas not ready
        }
      }

      onClose();
    } catch (err) {
      console.error('Error saving product:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 sm:px-8 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-400" />
              <span>{productToEdit ? 'Edit Product Details' : 'Add New Product'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Fill in product name, photos, purchase cost, retail rate, and inventory levels
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-8 space-y-7 flex-1">
          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              1. General Product Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Product Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Samsung Galaxy A25 Display (Original OLED)"
                  className={`w-full bg-slate-950 border ${
                    errors.name ? 'border-rose-500' : 'border-slate-800 focus:border-emerald-500'
                  } rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none transition-all`}
                />
                {errors.name && <p className="text-xs text-rose-400 mt-1">{errors.name}</p>}
              </div>

              {/* SKU / Product Code */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Product Code / SKU <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setCode(generateSKU('PRD'))}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Auto-generate SKU
                  </button>
                </div>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g., DIS-SAM-A25"
                  className={`w-full bg-slate-950 border ${
                    errors.code ? 'border-rose-500' : 'border-slate-800 focus:border-emerald-500'
                  } rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 placeholder-slate-400 focus:outline-none transition-all uppercase`}
                />
                {errors.code && <p className="text-xs text-rose-400 mt-1">{errors.code}</p>}
              </div>

              {/* Category */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Category <span className="text-rose-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingNewCategory(!isAddingNewCategory)}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> New Category
                  </button>
                </div>

                {isAddingNewCategory ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Category name..."
                      className="flex-1 bg-slate-950 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddCategory}
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingNewCategory(false)}
                      className="px-2 py-2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={`w-full bg-slate-950 border ${
                      errors.categoryId ? 'border-rose-500' : 'border-slate-800 focus:border-emerald-500'
                    } rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none transition-all cursor-pointer`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
                {errors.categoryId && <p className="text-xs text-rose-400 mt-1">{errors.categoryId}</p>}
              </div>

              {/* Brand */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Brand
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Samsung, Apple, Xiaomi, Remax..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
                />
              </div>

              {/* Model */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Model / Variant
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g., Galaxy A25 5G / RP-U120"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Unit of Measure
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none transition-all cursor-pointer"
                >
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="packet">Packet (pkt)</option>
                  <option value="box">Box (box)</option>
                  <option value="set">Set (set)</option>
                  <option value="dozen">Dozen (doz)</option>
                </select>
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specifications, compatibility, warranty terms..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing & Automated Profits */}
          <div className="space-y-4 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                2. Pricing & Automated Profit Calculations
              </h3>
              <span className="text-[11px] text-slate-400">Currency ({settings.currencySymbol})</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Purchase Price */}
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                <label className="block text-xs font-bold text-amber-400 mb-1.5">
                  Purchase Cost <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-amber-400">{settings.currencySymbol}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g., 28.00"
                    className="w-full bg-slate-950 border border-amber-500/30 focus:border-amber-400 rounded-xl pl-8 pr-3 py-2 text-sm font-bold font-mono text-amber-300 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Cost price paid to supplier</p>
                {errors.purchasePrice && <p className="text-xs text-rose-400 mt-1">{errors.purchasePrice}</p>}
              </div>

              {/* Customer / Retail Price */}
              <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                <label className="block text-xs font-bold text-emerald-400 mb-1.5">
                  Retail Price <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-emerald-400">{settings.currencySymbol}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={customerPrice}
                    onChange={(e) => setCustomerPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g., 40.00"
                    className="w-full bg-slate-950 border border-emerald-500/30 focus:border-emerald-400 rounded-xl pl-8 pr-3 py-2 text-sm font-bold font-mono text-emerald-300 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Normal customer selling price</p>
                {errors.customerPrice && <p className="text-xs text-rose-400 mt-1">{errors.customerPrice}</p>}
              </div>

              {/* Wholesale Price */}
              <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20">
                <label className="block text-xs font-bold text-blue-400 mb-1.5">
                  Wholesale Price <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-blue-400">{settings.currencySymbol}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g., 35.00"
                    className="w-full bg-slate-950 border border-blue-500/30 focus:border-blue-400 rounded-xl pl-8 pr-3 py-2 text-sm font-bold font-mono text-blue-300 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Bulk / wholesale customer rate</p>
                {errors.wholesalePrice && <p className="text-xs text-rose-400 mt-1">{errors.wholesalePrice}</p>}
              </div>

              {/* Minimum Selling Price */}
              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800">
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Min Selling Price
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">{settings.currencySymbol}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={minSellingPrice}
                    onChange={(e) => setMinSellingPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g., 33.00"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-slate-500 rounded-xl pl-8 pr-3 py-2 text-sm font-bold font-mono text-slate-200 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Floor price for discounts</p>
              </div>
            </div>

            {/* Live Profit Calculation Preview Banner */}
            {(numPurchase > 0 || numCustomer > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800/80 shadow-inner">
                {/* Customer Profit */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/40">
                  <div>
                    <span className="text-xs text-emerald-300 font-medium">Retail Margin:</span>
                    <p className="text-base font-extrabold text-emerald-400 font-mono-nums">
                      {formatCurrency(profits.customerProfit, settings.currencySymbol)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-emerald-300 font-medium">Margin %:</span>
                    <p className="text-sm font-bold text-emerald-400 font-mono">
                      {profits.customerMarginPct >= 0 ? `+${profits.customerMarginPct}%` : `${profits.customerMarginPct}%`}
                    </p>
                  </div>
                </div>

                {/* Wholesale Profit */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-blue-950/40 border border-blue-800/40">
                  <div>
                    <span className="text-xs text-blue-300 font-medium">Wholesale Margin:</span>
                    <p className="text-base font-extrabold text-blue-400 font-mono-nums">
                      {formatCurrency(profits.wholesaleProfit, settings.currencySymbol)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-blue-300 font-medium">Margin %:</span>
                    <p className="text-sm font-bold text-blue-400 font-mono">
                      {profits.wholesaleMarginPct >= 0 ? `+${profits.wholesaleMarginPct}%` : `${profits.wholesaleMarginPct}%`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Price change reason (if editing) */}
            {productToEdit && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Reason for Price Revision (recorded in history timeline)
                </label>
                <input
                  type="text"
                  value={priceChangeReason}
                  onChange={(e) => setPriceChangeReason(e.target.value)}
                  placeholder="e.g., New shipment arrived with updated cost"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Section 3: Product Images (Upload + Camera) */}
          <div className="space-y-4 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              3. Product Images (Local Upload & Camera Capture)
            </h3>

            {/* Upload Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Upload From Device</span>
              </button>

              <button
                type="button"
                onClick={isCameraActive ? stopCamera : startCamera}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  isCameraActive
                    ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                }`}
              >
                <Camera className="w-4 h-4 text-blue-400" />
                <span>{isCameraActive ? 'Close Camera' : 'Take Photo via Camera'}</span>
              </button>

              {/* URL Input */}
              <div className="flex-1 min-w-[240px] flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste direct image URL..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Live Camera View Finder */}
            {isCameraActive && (
              <div className="p-4 rounded-2xl bg-black border border-blue-500/40 relative overflow-hidden text-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full max-h-72 object-contain mx-auto rounded-xl bg-slate-950"
                />
                <div className="mt-3 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Image Gallery & Thumbnail Selector */}
            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-2">
                {images.map((img, idx) => {
                  const isPrimary = primaryImage === img || (!primaryImage && idx === 0);
                  return (
                    <div
                      key={idx}
                      className={`relative group rounded-2xl overflow-hidden border-2 transition-all aspect-square bg-slate-950 ${
                        isPrimary
                          ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                          : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <img src={img} alt="Product" className="w-full h-full object-cover" />

                      {/* Primary Badge */}
                      {isPrimary && (
                        <div className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
                          <Check className="w-3 h-3" /> Primary
                        </div>
                      )}

                      {/* Hover Actions */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                        {!isPrimary && (
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(img)}
                            className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                            title="Set as primary photo"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 border-2 border-dashed border-slate-800 rounded-2xl text-center text-xs text-slate-400">
                <ImageIcon className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                No images attached. Upload from your device or take a direct photo with the camera.
              </div>
            )}
          </div>

          {/* Section 4: Stock & Inventory Limits */}
          <div className="space-y-4 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              4. Stock & Inventory Management
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Opening Stock */}
              {!productToEdit && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Initial Opening Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={openingStock}
                    onChange={(e) => {
                      const v = e.target.value === '' ? '' : Number(e.target.value);
                      setOpeningStock(v);
                      setCurrentStock(v);
                    }}
                    placeholder="e.g., 5"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-slate-100 focus:outline-none transition-all"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Starting physical count</p>
                </div>
              )}

              {/* Current Stock */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Current Available Stock
                </label>
                <input
                  type="number"
                  min="0"
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g., 5"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm font-mono text-emerald-400 font-bold focus:outline-none transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-1">Units available for sale ({unit})</p>
              </div>

              {/* Low Stock Alert Threshold */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Low Stock Threshold
                </label>
                <input
                  type="number"
                  min="1"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g., 3"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-sm font-mono text-amber-300 focus:outline-none transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-1">Trigger reorder alert when stock reaches this level</p>
              </div>
            </div>
          </div>

          {/* Section 5: Internal Notes */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold text-slate-300">
              Internal Notes / Supplier Reference
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Supplier Batch #342, 6-month replacement warranty"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
            />
          </div>
        </form>

        {/* Footer Actions */}
        <div className="p-4 sm:px-8 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-7 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 rounded-xl shadow-lg shadow-emerald-950 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{productToEdit ? 'Update Product' : 'Save Product'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
