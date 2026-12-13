'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Package,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Plus,
  RefreshCw,
  Search,
  Edit,
  Trash2,
  CheckCircle,
  CheckCircle2,
  Truck,
  Eye,
  LogOut,
  Lock,
  Layers,
  Sparkles,
  ExternalLink,
  Image as ImageIcon,
  Users,
  Tag,
  Shield,
  ShieldCheck,
  Check,
  Copy,
  AlertCircle,
  Loader2,
  X,
  Star,
  Building,
  ChevronRight,
  ChevronDown,
  Clock,
  ArrowUpRight,
  Filter,
  CreditCard,
  Sliders,
  Percent,
  Save,
  HelpCircle,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  Upload,
  Images,
  IndianRupee,
} from 'lucide-react';
import {
  Product,
  Order,
  Category,
  Brand,
  Coupon,
  User,
  ProductVariant,
  ProductReview,
  SpecificationGroup,
  StoreSettings,
} from '@/types';
import { formatINR } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { clearApiCache, saveLocalProductOverride, markProductAsDeleted } from '@/lib/api';

interface AdminDashboardClientProps {
  initialProducts: Product[];
  initialOrders: Order[];
  initialCategories: Category[];
  initialBrands: Brand[];
  initialSettings?: StoreSettings;
}

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return '/api';
    }
  }
  return (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) || '/api';
}

function formatFriendlyImageName(imgUrl: string, customNames?: Record<string, string>): string {
  if (!imgUrl) return 'Product Image';
  if (customNames?.[imgUrl]) {
    return customNames[imgUrl].replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() || customNames[imgUrl];
  }
  if (imgUrl.startsWith('data:')) return 'Uploaded Photo';
  const rawFile = decodeURIComponent(imgUrl.split('?')[0].split('/').pop() || '');
  const clean = rawFile
    .replace(/\.[^/.]+$/, '')
    .replace(/^imgi_\d+_/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Product Image';
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function compressImageFileToDataUrl(file: File, maxDimension = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpUrl = canvas.toDataURL('image/webp', 0.82);
        resolve(webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboardClient({
  initialProducts,
  initialOrders,
  initialCategories,
  initialBrands,
  initialSettings,
}: AdminDashboardClientProps) {
  const { user, token, setAuth, logout } = useAuthStore();
  const API_URL = useMemo(() => getApiBaseUrl(), []);

  // Authentication State (never hardcode admin credentials in client bundle)
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const getAuthHeaders = (includeJson = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    const activeToken = token || useAuthStore.getState().token;
    if (activeToken && activeToken !== 'demo-jwt-token') {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }
    return headers;
  };

  // Active Tab & Collapsible Sidebar
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'products' | 'orders' | 'categories' | 'brands' | 'coupons' | 'reviews' | 'users' | 'delivery'
  >('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [uploadedImageNames, setUploadedImageNames] = useState<Record<string, string>>({});
  const [showCatalogImagePicker, setShowCatalogImagePicker] = useState(false);
  const [catalogImageSearch, setCatalogImageSearch] = useState('');

  // Core Data Lists
  const [products, setProducts] = useState<Product[]>(initialProducts || []);
  const [orders, setOrders] = useState<Order[]>(initialOrders || []);
  const [categories, setCategories] = useState<Category[]>(initialCategories || []);
  const [brands, setBrands] = useState<Brand[]>(initialBrands || []);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [reviewsList, setReviewsList] = useState<ProductReview[]>([]);

  // Loading & Action States
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Search & Filter States
  const [searchProductQuery, setSearchProductQuery] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productStockFilter, setProductStockFilter] = useState<'all' | 'instock' | 'outofstock'>('all');

  const [searchOrderQuery, setSearchOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  const [searchCategoryQuery, setSearchCategoryQuery] = useState('');
  const [categoryTypeFilter, setCategoryTypeFilter] = useState<'all' | 'appliances' | 'furniture'>('all');

  const [searchBrandQuery, setSearchBrandQuery] = useState('');
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [searchReviewQuery, setSearchReviewQuery] = useState('');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<string>('all');

  // Product Modal State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productSaving, setProductSaving] = useState(false);
  const [productModalError, setProductModalError] = useState('');

  // Product Form Fields
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formBrand, setFormBrand] = useState('LG');
  const [formCategory, setFormCategory] = useState('appliances');
  const [formSubcategory, setFormSubcategory] = useState('refrigerators');
  const [formPrice, setFormPrice] = useState<number>(39990);
  const [formMrp, setFormMrp] = useState<number>(49990);
  const [formStock, setFormStock] = useState<number>(10);
  const [formInStock, setFormInStock] = useState<boolean>(true);
  const [formSku, setFormSku] = useState('');
  const [formEnergyRating, setFormEnergyRating] = useState('5 Star');
  const [formCapacity, setFormCapacity] = useState('');
  const [formWarranty, setFormWarranty] = useState('1 Year Manufacturer Warranty');
  const [formDimensions, setFormDimensions] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formDeliveryInfo, setFormDeliveryInfo] = useState('Fast Doorstep Delivery Across Kerala (24-48 hrs)');
  const [formTags, setFormTags] = useState('kerala, appliances, inverter');
  const [formIsFeatured, setFormIsFeatured] = useState<boolean>(false);
  const [formIsDeal, setFormIsDeal] = useState<boolean>(false);
  const [formDealTag, setFormDealTag] = useState('');
  const [formIsPublished, setFormIsPublished] = useState<boolean>(true);
  const [formRating, setFormRating] = useState<number>(5.0);
  const [formReviewCount, setFormReviewCount] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formFeatures, setFormFeatures] = useState('');
  const [formSpecifications, setFormSpecifications] = useState<SpecificationGroup[]>([]);
  const [formImages, setFormImages] = useState<string[]>([
    '/products/LG/Refrigerator/lg-side-by-side-black.avif',
  ]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [formVariants, setFormVariants] = useState<ProductVariant[]>([]);

  // Category Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [categoryType, setCategoryType] = useState<'appliances' | 'furniture'>('appliances');
  const [categoryImage, setCategoryImage] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [categorySubcategories, setCategorySubcategories] = useState<string>('');
  const [categoryDisplayOrder, setCategoryDisplayOrder] = useState<number>(0);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryModalError, setCategoryModalError] = useState('');

  // Brand Modal State
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [brandCategoryTypes, setBrandCategoryTypes] = useState<('appliances' | 'furniture')[]>(['appliances']);
  const [brandIsFeatured, setBrandIsFeatured] = useState(true);
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandModalError, setBrandModalError] = useState('');

  // Order Details Modal State
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);

  // Tracking Modal State
  const [trackingModalOrder, setTrackingModalOrder] = useState<Order | null>(null);
  const [courierServiceInput, setCourierServiceInput] = useState('Delhivery');
  const [customCourierInput, setCustomCourierInput] = useState('');
  const [trackingIdInput, setTrackingIdInput] = useState('');
  const [trackingUrlInput, setTrackingUrlInput] = useState('');
  const [trackingStatusInput, setTrackingStatusInput] = useState<Order['orderStatus']>('Shipped');
  const [trackingNotesInput, setTrackingNotesInput] = useState('');
  const [isUpdatingTracking, setIsUpdatingTracking] = useState(false);

  // Coupon Modal State
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'flat'>('percentage');
  const [couponValue, setCouponValue] = useState<number>(10);
  const [couponMinOrder, setCouponMinOrder] = useState<number>(10000);
  const [couponMaxCap, setCouponMaxCap] = useState<number>(5000);
  const [couponDescription, setCouponDescription] = useState('');
  const [couponSaving, setCouponSaving] = useState(false);

  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewModalError, setReviewModalError] = useState('');
  const [formReviewProductId, setFormReviewProductId] = useState('');
  const [formReviewProductName, setFormReviewProductName] = useState('');
  const [formReviewUserName, setFormReviewUserName] = useState('');
  const [formReviewUserEmail, setFormReviewUserEmail] = useState('');
  const [formReviewRating, setFormReviewRating] = useState<number>(5);
  const [formReviewHeadline, setFormReviewHeadline] = useState('');
  const [formReviewComment, setFormReviewComment] = useState('');
  const [formReviewVerified, setFormReviewVerified] = useState<boolean>(true);

  // Delivery & Store Charges State
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    initialSettings || {
      deliveryCharge: 0,
      freeDeliveryThreshold: 0,
      handlingCharge: 0,
      expressDeliveryCharge: 0,
      taxRate: 0,
      minOrderValue: 0,
      enableCod: true,
      codExtraCharge: 0,
      deliveryNotice: 'Careful doorstep delivery & unboxing across Kerala (Pangode & Kallara Showrooms)',
    }
  );

  useEffect(() => {
    if (initialSettings) {
      setStoreSettings(initialSettings);
    }
  }, [initialSettings]);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsNoticeSuccess, setSettingsNoticeSuccess] = useState('');
  const [simulatedSubtotal, setSimulatedSubtotal] = useState<number>(25000);

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Live Refresh Data from Database
  const fetchProductsData = async () => {
    try {
      const res = await fetch(`${API_URL}/products?limit=500`);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.products)) setProducts(data.products);
      }
    } catch (err) {
      console.warn('Could not load products:', err);
    }
  };

  const fetchOrdersData = async () => {
    try {
      const res = await fetch(`${API_URL}/orders`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setOrders(data);
      }
    } catch (err) {
      console.warn('Could not load orders:', err);
    }
  };

  const fetchCategoriesData = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setCategories(data);
      }
    } catch (err) {
      console.warn('Could not load categories:', err);
    }
  };

  const fetchBrandsData = async () => {
    try {
      const res = await fetch(`${API_URL}/brands`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setBrands(data);
      }
    } catch (err) {
      console.warn('Could not load brands:', err);
    }
  };

  const fetchCouponsData = async () => {
    try {
      const res = await fetch(`${API_URL}/coupons`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setCoupons(data);
      }
    } catch (err) {
      console.warn('Could not load coupons:', err);
    }
  };

  const fetchUsersData = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/users`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.users)) setUsersList(data.users);
      }
    } catch (err) {
      console.warn('Could not load users:', err);
    }
  };

  const fetchReviewsData = async () => {
    try {
      const res = await fetch(`${API_URL}/reviews`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setReviewsList(data);
      }
    } catch (err) {
      console.warn('Could not load reviews:', err);
    }
  };

  const fetchSettingsData = async () => {
    try {
      const res = await fetch(`${API_URL}/settings`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.settings) {
          setStoreSettings(data.settings);
          useCartStore.getState().setDeliverySettings(data.settings);
          if (typeof window !== 'undefined') {
            localStorage.setItem('kochuvila_store_settings', JSON.stringify(data.settings));
          }
        }
      }
    } catch (err) {
      console.warn('Could not load store settings:', err);
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingSettings(true);
    setSettingsNoticeSuccess('');

    try {
      const res = await fetch(`${API_URL}/settings`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        body: JSON.stringify(storeSettings),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setStoreSettings(data.settings);
        useCartStore.getState().setDeliverySettings(data.settings);
        if (typeof window !== 'undefined') {
          localStorage.setItem('kochuvila_store_settings', JSON.stringify(data.settings));
        }
        showToast('Delivery and extra charges updated successfully!');
        setSettingsNoticeSuccess('Settings saved and synchronized with customer checkout.');
        setTimeout(() => setSettingsNoticeSuccess(''), 5000);
      } else {
        showToast(data.error || 'Failed to save settings', 'error');
      }
    } catch {
      showToast('Error communicating with server', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const refreshAllData = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([
      fetchProductsData(),
      fetchOrdersData(),
      fetchCategoriesData(),
      fetchBrandsData(),
      fetchCouponsData(),
      fetchUsersData(),
      fetchReviewsData(),
      fetchSettingsData(),
    ]);
    setIsRefreshing(false);
    showToast('Dashboard data synchronized with database.');
  };

  useEffect(() => {
    fetchSettingsData();
  }, []);

  useEffect(() => {
    if (user && user.role === 'admin' && token && token !== 'demo-jwt-token') {
      refreshAllData();
    }
  }, [user, token]);

  // Executive Metric Calculations
  const totalRevenue = useMemo(() => orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0), [orders]);
  const paidOrdersCount = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'paid' || o.orderStatus === 'Delivered').length,
    [orders]
  );
  const totalUnitsSold = useMemo(
    () => orders.reduce((sum, o) => sum + (o.items || []).reduce((s, item) => s + (item.quantity || 1), 0), 0),
    [orders]
  );
  const lowStockCount = useMemo(() => products.filter((p) => p.stock <= 0 || p.inStock === false).length, [products]);
  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'Order Placed' || o.orderStatus === 'Processing' || o.orderStatus === 'Confirmed').length,
    [orders]
  );

  // Catalog image gallery choices for UI-friendly selection in the Product Form
  const catalogImageOptions = useMemo(() => {
    const map = new Map<string, { url: string; label: string; productName: string }>();
    for (const p of products) {
      for (const url of p.images || []) {
        if (!url || map.has(url)) continue;
        map.set(url, {
          url,
          label: formatFriendlyImageName(url),
          productName: p.name,
        });
      }
    }
    const q = catalogImageSearch.trim().toLowerCase();
    const list = Array.from(map.values());
    if (!q) return list.slice(0, 24);
    return list.filter(
      (item) => item.label.toLowerCase().includes(q) || item.productName.toLowerCase().includes(q)
    );
  }, [products, catalogImageSearch]);

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const added: string[] = [];
      const namesMap: Record<string, string> = {};
      for (const file of files) {
        const dataUrl = await compressImageFileToDataUrl(file);
        added.push(dataUrl);
        namesMap[dataUrl] = file.name;
      }
      setUploadedImageNames((prev) => ({ ...prev, ...namesMap }));
      setFormImages((prev) => [...prev, ...added]);
    } catch {
      showToast('Could not process selected image file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTHENTICATION LOGIN
  // ═══════════════════════════════════════════════════════════════════════════
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.user?.role !== 'admin') {
          setLoginError('Access denied: Administrator permissions required.');
          return;
        }
        setAuth(data.user, data.token);
        showToast(`Welcome back, ${data.user.name || 'Admin'}!`);
      } else {
        setLoginError(data.error || 'Invalid administrator email or password.');
      }
    } catch {
      setLoginError('Could not reach backend service. Please ensure the server is online.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // PRODUCT ACTIONS (ADD, EDIT, DELETE, TOGGLE STOCK)
  // ═══════════════════════════════════════════════════════════════════════════
  const handleOpenAddProduct = () => {
    setEditingProductId(null);
    setFormName('');
    setFormSlug('');
    setFormBrand('LG');
    setFormCategory('appliances');
    setFormSubcategory('refrigerators');
    setFormPrice(39990);
    setFormMrp(49990);
    setFormStock(10);
    setFormInStock(true);
    setFormSku(`SKU-${Date.now().toString().slice(-6)}`);
    setFormEnergyRating('5 Star');
    setFormCapacity('655 Litres');
    setFormWarranty('1 Year Comprehensive + 10 Years on Compressor');
    setFormDimensions('');
    setFormWeight('');
    setFormDeliveryInfo('Fast Doorstep Delivery Across Kerala (24-48 hrs)');
    setFormTags('kerala, appliances, inverter, warranty');
    setFormIsFeatured(false);
    setFormIsDeal(false);
    setFormDealTag('Special Offer');
    setFormIsPublished(true);
    setFormRating(5.0);
    setFormReviewCount(0);
    setFormDescription('');
    setFormFeatures('');
    setFormSpecifications([
      {
        groupName: 'General Specifications',
        items: [
          { key: 'Model Name', value: '2026 Inverter Edition' },
          { key: 'Colour / Finish', value: 'Shiny Steel Finish' },
        ],
      },
    ]);
    setFormImages([
      '/products/LG/Refrigerator/lg-side-by-side-black.avif',
    ]);
    setNewImageUrl('');
    setFormVariants([]);
    setProductModalError('');
    setShowCatalogImagePicker(false);
    setCatalogImageSearch('');
    setActiveTab('products');
    setShowProductModal(true);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProductId(p._id);
    setFormName(p.name);
    setFormSlug(p.slug || '');
    setFormBrand(p.brand || 'LG');
    setFormCategory(p.category || 'appliances');
    setFormSubcategory(p.subcategory || '');
    setFormPrice(p.price || 0);
    setFormMrp(p.mrp || p.price || 0);
    setFormStock(p.stock !== undefined ? p.stock : 10);
    setFormInStock(p.inStock !== false && p.stock > 0);
    setFormSku(p.sku || '');
    setFormEnergyRating(p.energyRating || '5 Star');
    setFormCapacity(p.capacity || '');
    setFormWarranty(p.warranty || '1 Year Manufacturer Warranty');
    setFormDimensions(p.dimensions || '');
    setFormWeight(p.weight || '');
    setFormDeliveryInfo(p.deliveryInfo || 'Fast Doorstep Delivery Across Kerala (24-48 hrs)');
    setFormTags(Array.isArray(p.tags) ? p.tags.join(', ') : '');
    setFormIsFeatured(!!p.isFeatured);
    setFormIsDeal(!!p.isDeal);
    setFormDealTag(p.dealTag || '');
    setFormIsPublished(p.isPublished !== false);
    setFormRating(p.rating || 5.0);
    setFormReviewCount(p.reviewCount || 0);
    setFormDescription(p.description || '');
    setFormFeatures(Array.isArray(p.features) ? p.features.join('\n') : '');
    setFormSpecifications(p.specifications && p.specifications.length > 0 ? JSON.parse(JSON.stringify(p.specifications)) : []);
    setFormImages(p.images && p.images.length > 0 ? p.images : ['/products/LG/Refrigerator/lg-side-by-side-black.avif']);
    setNewImageUrl('');
    setFormVariants(p.variants ? JSON.parse(JSON.stringify(p.variants)) : []);
    setProductModalError('');
    setShowCatalogImagePicker(false);
    setCatalogImageSearch('');
    setActiveTab('products');
    setShowProductModal(true);
  };

  const handleSaveProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPrice) {
      setProductModalError('Product Title and Selling Price are required.');
      return;
    }

    setProductSaving(true);
    setProductModalError('');

    const cleanImages = formImages.filter((img) => img.trim().length > 0);
    if (cleanImages.length === 0) {
      cleanImages.push('/products/LG/Refrigerator/lg-side-by-side-black.avif');
    }

    const payload: Partial<Product> = {
      _id: editingProductId || undefined,
      name: formName.trim(),
      slug: formSlug.trim() || formName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      brand: formBrand.trim(),
      category: formCategory,
      subcategory: formSubcategory.trim(),
      price: Number(formPrice),
      mrp: Number(formMrp) || Number(formPrice),
      stock: Number(formStock),
      inStock: formInStock,
      sku: formSku.trim() || `SKU-${Date.now().toString().slice(-6)}`,
      energyRating: formEnergyRating.trim() || undefined,
      capacity: formCapacity.trim() || undefined,
      warranty: formWarranty.trim() || '1 Year Manufacturer Warranty',
      dimensions: formDimensions.trim() || undefined,
      weight: formWeight.trim() || undefined,
      deliveryInfo: formDeliveryInfo.trim() || 'Fast Doorstep Delivery Across Kerala (24-48 hrs)',
      tags: formTags.split(',').map((t) => t.trim()).filter((t) => t.length > 0),
      isFeatured: formIsFeatured,
      isDeal: formIsDeal,
      dealTag: formDealTag.trim() || undefined,
      isPublished: formIsPublished,
      rating: Number(formRating) || 5.0,
      reviewCount: Number(formReviewCount) || 0,
      description: formDescription.trim(),
      features: formFeatures.split('\n').map((f) => f.trim()).filter((f) => f.length > 0),
      specifications: formSpecifications,
      images: cleanImages,
      variants: formVariants,
    };

    try {
      const targetSlugOrId = editingProductId || (payload.slug as string);
      const url = editingProductId ? `${API_URL}/products/${encodeURIComponent(targetSlugOrId)}` : `${API_URL}/products`;
      const method = editingProductId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      const savedProduct = await res.json();
      if (res.ok) {
        saveLocalProductOverride(savedProduct);
        clearApiCache();
        useCartStore.getState().syncProduct(savedProduct);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kochuvila_products_updated', { detail: savedProduct }));
        }

        if (editingProductId) {
          setProducts((prev) =>
            prev.map((p) => (p._id === editingProductId || p.slug === editingProductId ? savedProduct : p))
          );
          showToast(`Product "${savedProduct.name}" updated successfully!`);
        } else {
          setProducts((prev) => [savedProduct, ...prev]);
          showToast(`Product "${savedProduct.name}" created and added to catalog!`);
        }
        setShowProductModal(false);
      } else {
        setProductModalError(savedProduct.error || 'Failed to save product in database.');
      }
    } catch (err: any) {
      setProductModalError(err.message || 'Error communicating with database.');
    } finally {
      setProductSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, slug: string, name?: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${name || slug || 'this product'}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/products/${encodeURIComponent(slug || id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        markProductAsDeleted(id, slug);
        clearApiCache();
        useCartStore.getState().syncDeletedProduct(id, slug);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kochuvila_products_updated', { detail: { id, slug, deleted: true } }));
        }

        setProducts((prev) => prev.filter((p) => p._id !== id && p.slug !== slug));
        showToast(`Product deleted successfully.`);
      } else {
        showToast('Failed to delete product from database.', 'error');
      }
    } catch {
      showToast('Error deleting product.', 'error');
    }
  };

  const handleToggleStock = async (product: Product) => {
    const nextInStock = product.inStock === false || product.stock <= 0 ? true : false;
    const nextStock = nextInStock ? (product.stock > 0 ? product.stock : 10) : 0;

    try {
      const res = await fetch(`${API_URL}/products/${encodeURIComponent(product.slug || product._id)}/stock`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ inStock: nextInStock, stock: nextStock }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        const updatedProduct: Product = data?.product || { ...product, inStock: nextInStock, stock: nextStock };
        saveLocalProductOverride(updatedProduct);
        clearApiCache();
        useCartStore.getState().syncProduct(updatedProduct);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('kochuvila_products_updated', { detail: updatedProduct }));
        }

        setProducts((prev) =>
          prev.map((p) => (p._id === product._id ? updatedProduct : p))
        );
        showToast(`Stock updated: ${product.name} is now ${nextInStock ? 'In Stock' : 'Out of Stock'}.`);
      } else {
        showToast('Failed to update stock status.', 'error');
      }
    } catch {
      showToast('Failed to update stock status.', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // ORDER ACTIONS (STATUS, TRACKING, DELETE)
  // ═══════════════════════════════════════════════════════════════════════════
  const handleUpdateOrderStatus = async (orderId: string, newStatus: Order['orderStatus']) => {
    try {
      const res = await fetch(`${API_URL}/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId || o.orderNumber === orderId ? { ...o, orderStatus: newStatus } : o))
        );
        showToast(`Order status updated to "${newStatus}".`);
      } else {
        showToast('Failed to update order status.', 'error');
      }
    } catch {
      showToast('Error updating order status.', 'error');
    }
  };

  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Are you sure you want to delete order "${orderNumber}" from system records?`)) return;
    try {
      const res = await fetch(`${API_URL}/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.filter((o) => o._id !== orderId && o.orderNumber !== orderId && o.orderNumber !== orderNumber)
        );
        showToast(`Order ${orderNumber} deleted.`);
      } else {
        showToast('Failed to delete order.', 'error');
      }
    } catch {
      showToast('Error deleting order.', 'error');
    }
  };

  const handleOpenTrackingModal = (order: Order) => {
    setTrackingModalOrder(order);
    const existingCourier = order.courierService || 'Delhivery';
    const knownCouriers = ['Delhivery', 'Blue Dart', 'DTDC', 'India Post / Speed Post', 'Kochuvila Express (Own Fleet)'];
    if (knownCouriers.includes(existingCourier)) {
      setCourierServiceInput(existingCourier);
      setCustomCourierInput('');
    } else {
      setCourierServiceInput('Custom');
      setCustomCourierInput(existingCourier);
    }
    setTrackingIdInput(order.trackingId || '');
    setTrackingUrlInput(order.trackingUrl || '');
    setTrackingStatusInput(order.orderStatus || 'Shipped');
    setTrackingNotesInput(order.notes || '');
  };

  const handleSaveTrackingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingModalOrder) return;

    setIsUpdatingTracking(true);
    const activeCourier = courierServiceInput === 'Custom' ? customCourierInput.trim() : courierServiceInput;

    try {
      const res = await fetch(`${API_URL}/orders/${encodeURIComponent(trackingModalOrder.orderNumber || trackingModalOrder._id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          status: trackingStatusInput,
          courierService: activeCourier,
          trackingId: trackingIdInput.trim(),
          trackingUrl: trackingUrlInput.trim() || undefined,
          notes: trackingNotesInput.trim() || undefined,
        }),
      });

      const updated = await res.json();
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.orderNumber === trackingModalOrder.orderNumber || o._id === trackingModalOrder._id
              ? {
                  ...o,
                  orderStatus: trackingStatusInput,
                  courierService: activeCourier,
                  trackingId: trackingIdInput.trim(),
                  trackingUrl: updated.trackingUrl || trackingUrlInput.trim(),
                  notes: trackingNotesInput.trim() || o.notes,
                }
              : o
          )
        );
        showToast(`Tracking saved for order ${trackingModalOrder.orderNumber}!`);
        setTrackingModalOrder(null);
      } else {
        showToast('Failed to save tracking details.', 'error');
      }
    } catch {
      showToast('Error communicating with database.', 'error');
    } finally {
      setIsUpdatingTracking(false);
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // CATEGORY ACTIONS (ADD, EDIT, DELETE)
  // ═══════════════════════════════════════════════════════════════════════════
  const handleOpenAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryName('');
    setCategorySlug('');
    setCategoryType('appliances');
    setCategoryImage('/products/LG/Refrigerator/lg-side-by-side-black.avif');
    setCategoryDescription('');
    setCategorySubcategories('Refrigerators, Washing Machines, Air Conditioners');
    setCategoryDisplayOrder(categories.length + 1);
    setCategoryModalError('');
    setShowCategoryModal(true);
  };

  const handleOpenEditCategory = (cat: Category) => {
    setEditingCategoryId(cat._id);
    setCategoryName(cat.name);
    setCategorySlug(cat.slug);
    setCategoryType(cat.type);
    setCategoryImage(cat.image || '');
    setCategoryDescription(cat.description || '');
    setCategorySubcategories(cat.subcategories?.map((s) => s.name).join(', ') || '');
    setCategoryDisplayOrder(cat.displayOrder || 0);
    setCategoryModalError('');
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) {
      setCategoryModalError('Category Name is required.');
      return;
    }
    setCategorySaving(true);
    setCategoryModalError('');

    const subcats = categorySubcategories
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
      }));

    const payload = {
      _id: editingCategoryId || undefined,
      name: categoryName.trim(),
      slug: categorySlug.trim() || categoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      type: categoryType,
      image: categoryImage.trim() || '/products/LG/Refrigerator/lg-side-by-side-black.avif',
      description: categoryDescription.trim(),
      subcategories: subcats,
      displayOrder: Number(categoryDisplayOrder) || 0,
      isFeatured: true,
    };

    try {
      const url = editingCategoryId ? `${API_URL}/categories/${encodeURIComponent(editingCategoryId)}` : `${API_URL}/categories`;
      const method = editingCategoryId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        if (editingCategoryId) {
          setCategories((prev) => prev.map((c) => (c._id === editingCategoryId ? data : c)));
          showToast(`Category "${data.name}" updated successfully!`);
        } else {
          setCategories((prev) => [...prev, data]);
          showToast(`Category "${data.name}" created successfully!`);
        }
        setShowCategoryModal(false);
      } else {
        setCategoryModalError(data.error || 'Failed to save category');
      }
    } catch (err: any) {
      setCategoryModalError(err.message || 'Error saving category');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c._id !== id && c.slug !== id));
        showToast(`Category "${name}" deleted successfully.`);
      } else {
        showToast('Failed to delete category.', 'error');
      }
    } catch {
      showToast('Error deleting category.', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // BRAND ACTIONS (ADD, EDIT, DELETE)
  // ═══════════════════════════════════════════════════════════════════════════
  const handleOpenAddBrand = () => {
    setEditingBrandId(null);
    setBrandName('');
    setBrandSlug('');
    setBrandLogo('https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Sony_logo.svg/320px-Sony_logo.svg.png');
    setBrandCategoryTypes(['appliances']);
    setBrandIsFeatured(true);
    setBrandModalError('');
    setShowBrandModal(true);
  };

  const handleOpenEditBrand = (b: Brand) => {
    setEditingBrandId(b._id);
    setBrandName(b.name);
    setBrandSlug(b.slug);
    setBrandLogo(b.logo || '');
    setBrandCategoryTypes(b.categoryTypes || ['appliances']);
    setBrandIsFeatured(b.isFeatured !== false);
    setBrandModalError('');
    setShowBrandModal(true);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) {
      setBrandModalError('Brand name is required.');
      return;
    }
    setBrandSaving(true);
    setBrandModalError('');

    const payload = {
      _id: editingBrandId || undefined,
      name: brandName.trim(),
      slug: brandSlug.trim() || brandName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      logo: brandLogo.trim(),
      categoryTypes: brandCategoryTypes,
      isFeatured: brandIsFeatured,
    };

    try {
      const url = editingBrandId ? `${API_URL}/brands/${encodeURIComponent(editingBrandId)}` : `${API_URL}/brands`;
      const method = editingBrandId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        if (editingBrandId) {
          setBrands((prev) => prev.map((b) => (b._id === editingBrandId ? data : b)));
          showToast(`Brand "${data.name}" updated successfully!`);
        } else {
          setBrands((prev) => [...prev, data]);
          showToast(`Brand "${data.name}" added successfully!`);
        }
        setShowBrandModal(false);
      } else {
        setBrandModalError(data.error || 'Failed to save brand');
      }
    } catch (err: any) {
      setBrandModalError(err.message || 'Error saving brand');
    } finally {
      setBrandSaving(false);
    }
  };

  const handleDeleteBrand = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete brand "${name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/brands/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setBrands((prev) => prev.filter((b) => b._id !== id && b.slug !== id));
        showToast(`Brand "${name}" removed.`);
      } else {
        showToast('Failed to delete brand.', 'error');
      }
    } catch {
      showToast('Error deleting brand.', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // COUPON ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const handleOpenAddCoupon = () => {
    setEditingCouponId(null);
    setCouponCode('');
    setCouponType('percentage');
    setCouponValue(10);
    setCouponMinOrder(10000);
    setCouponMaxCap(5000);
    setCouponDescription('');
    setShowCouponModal(true);
  };

  const handleOpenEditCoupon = (coupon: Coupon) => {
    setEditingCouponId(coupon._id || coupon.code);
    setCouponCode(coupon.code);
    setCouponType(coupon.type || (coupon.discountType as any) || 'percentage');
    setCouponValue(coupon.value !== undefined ? coupon.value : (coupon.discountPercentage || coupon.discountAmount || 0));
    setCouponMinOrder(coupon.minOrderAmount || 0);
    setCouponMaxCap(coupon.maxDiscountAmount || 0);
    setCouponDescription(coupon.description || '');
    setShowCouponModal(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponSaving(true);

    const payload = {
      _id: editingCouponId || undefined,
      code: couponCode.trim().toUpperCase(),
      type: couponType,
      value: Number(couponValue),
      minOrderAmount: Number(couponMinOrder),
      maxDiscountAmount: Number(couponMaxCap),
      description: couponDescription.trim(),
      isActive: true,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    };

    try {
      const res = await fetch(`${API_URL}/coupons`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.coupon) {
        if (editingCouponId) {
          setCoupons((prev) => prev.map((c) => (c.code === data.coupon.code || c._id === data.coupon._id ? data.coupon : c)));
          showToast(`Coupon "${data.coupon.code}" updated successfully!`);
        } else {
          setCoupons((prev) => [data.coupon, ...prev]);
          showToast(`Coupon "${data.coupon.code}" created successfully!`);
        }
        setShowCouponModal(false);
      } else {
        showToast(data.error || 'Failed to save coupon', 'error');
      }
    } catch {
      showToast('Error saving coupon.', 'error');
    } finally {
      setCouponSaving(false);
    }
  };

  const handleToggleCouponActive = async (coupon: Coupon) => {
    const nextState = !coupon.isActive;
    try {
      const res = await fetch(`${API_URL}/coupons/${encodeURIComponent(coupon._id || coupon.code)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ isActive: nextState }),
      });
      if (res.ok) {
        setCoupons((prev) =>
          prev.map((c) => (c._id === coupon._id || c.code === coupon.code ? { ...c, isActive: nextState } : c))
        );
        showToast(`Coupon ${coupon.code} is now ${nextState ? 'Active' : 'Disabled'}.`);
      }
    } catch {
      showToast('Failed to toggle coupon status.', 'error');
    }
  };

  const handleDeleteCoupon = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete coupon "${code}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/coupons/${encodeURIComponent(id || code)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c._id !== id && c.code !== code));
        showToast(`Coupon ${code} deleted.`);
      }
    } catch {
      showToast('Failed to delete coupon.', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // USER ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`${API_URL}/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsersList((prev) => prev.map((u) => (u._id === userId ? { ...u, role: newRole as any } : u)));
        showToast(`User role updated to ${newRole}.`);
      } else {
        showToast('Failed to update role.', 'error');
      }
    } catch {
      showToast('Error updating role.', 'error');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // REVIEW ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const handleOpenAddReview = () => {
    setEditingReviewId(null);
    setFormReviewProductId(products[0]?._id || 'prod-app-01');
    setFormReviewProductName(products[0]?.name || 'Appliance Product');
    setFormReviewUserName('');
    setFormReviewUserEmail('');
    setFormReviewRating(5);
    setFormReviewHeadline('');
    setFormReviewComment('');
    setFormReviewVerified(true);
    setReviewModalError('');
    setShowReviewModal(true);
  };

  const handleOpenEditReview = (rev: ProductReview) => {
    setEditingReviewId(rev._id);
    setFormReviewProductId(rev.productId);
    setFormReviewProductName(rev.productName || '');
    setFormReviewUserName(rev.userName);
    setFormReviewUserEmail(rev.userEmail || '');
    setFormReviewRating(rev.rating);
    setFormReviewHeadline(rev.headline);
    setFormReviewComment(rev.comment);
    setFormReviewVerified(rev.verifiedPurchase !== false);
    setReviewModalError('');
    setShowReviewModal(true);
  };

  const handleSaveReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formReviewUserName.trim() || !formReviewComment.trim()) {
      setReviewModalError('Reviewer Name and Comment are required.');
      return;
    }
    setReviewSaving(true);
    setReviewModalError('');

    const payload = {
      _id: editingReviewId || undefined,
      productId: formReviewProductId,
      productName: formReviewProductName,
      userName: formReviewUserName.trim(),
      userEmail: formReviewUserEmail.trim() || undefined,
      rating: Number(formReviewRating),
      headline: formReviewHeadline.trim() || 'Verified Customer Review',
      comment: formReviewComment.trim(),
      verifiedPurchase: formReviewVerified,
    };

    try {
      const url = editingReviewId ? `${API_URL}/reviews/${encodeURIComponent(editingReviewId)}` : `${API_URL}/reviews`;
      const method = editingReviewId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        if (editingReviewId) {
          setReviewsList((prev) => prev.map((r) => (r._id === editingReviewId ? data : r)));
          showToast('Customer review updated successfully!');
        } else {
          setReviewsList((prev) => [data, ...prev]);
          showToast('Customer review added successfully!');
        }
        setShowReviewModal(false);
      } else {
        setReviewModalError(data.error || 'Failed to save review');
      }
    } catch (err: any) {
      setReviewModalError(err.message || 'Error communicating with database');
    } finally {
      setReviewSaving(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer review?')) return;
    try {
      const res = await fetch(`${API_URL}/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setReviewsList((prev) => prev.filter((r) => r._id !== id));
        showToast('Review deleted.');
      } else {
        showToast('Failed to delete review.', 'error');
      }
    } catch {
      showToast('Error deleting review.', 'error');
    }
  };

  // Filtered Lists
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchProductQuery ||
        p.name.toLowerCase().includes(searchProductQuery.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchProductQuery.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(searchProductQuery.toLowerCase()));

      const matchesCat = productCategoryFilter === 'all' || p.category.toLowerCase() === productCategoryFilter.toLowerCase();

      const matchesStock =
        productStockFilter === 'all' ||
        (productStockFilter === 'instock' && p.inStock !== false && p.stock > 0) ||
        (productStockFilter === 'outofstock' && (p.inStock === false || p.stock <= 0));

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, searchProductQuery, productCategoryFilter, productStockFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        !searchOrderQuery ||
        o.orderNumber.toLowerCase().includes(searchOrderQuery.toLowerCase()) ||
        (o.customer?.fullName && o.customer.fullName.toLowerCase().includes(searchOrderQuery.toLowerCase())) ||
        (o.customer?.phone && o.customer.phone.includes(searchOrderQuery)) ||
        (o.customer?.address?.city && o.customer.address.city.toLowerCase().includes(searchOrderQuery.toLowerCase()));

      const matchesStatus = orderStatusFilter === 'All' || o.orderStatus === orderStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchOrderQuery, orderStatusFilter]);

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const matchesSearch =
        !searchCategoryQuery ||
        c.name.toLowerCase().includes(searchCategoryQuery.toLowerCase()) ||
        c.slug.toLowerCase().includes(searchCategoryQuery.toLowerCase());
      const matchesType = categoryTypeFilter === 'all' || c.type === categoryTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [categories, searchCategoryQuery, categoryTypeFilter]);

  const filteredBrands = useMemo(() => {
    return brands.filter((b) => {
      return (
        !searchBrandQuery ||
        b.name.toLowerCase().includes(searchBrandQuery.toLowerCase()) ||
        b.slug.toLowerCase().includes(searchBrandQuery.toLowerCase())
      );
    });
  }, [brands, searchBrandQuery]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      return (
        !searchUserQuery ||
        u.name.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
        (u.phone && u.phone.includes(searchUserQuery))
      );
    });
  }, [usersList, searchUserQuery]);

  const filteredReviews = useMemo(() => {
    return reviewsList.filter((r) => {
      const matchesSearch =
        !searchReviewQuery ||
        r.userName.toLowerCase().includes(searchReviewQuery.toLowerCase()) ||
        (r.productName && r.productName.toLowerCase().includes(searchReviewQuery.toLowerCase())) ||
        (r.headline && r.headline.toLowerCase().includes(searchReviewQuery.toLowerCase()));
      const matchesRating = reviewRatingFilter === 'all' || String(r.rating) === reviewRatingFilter;
      return matchesSearch && matchesRating;
    });
  }, [reviewsList, searchReviewQuery, reviewRatingFilter]);

  // ═══════════════════════════════════════════════════════════════════════════
  // IF NOT AUTHENTICATED AS ADMIN: SHOW CLEAN LOGIN SCREEN
  // ═══════════════════════════════════════════════════════════════════════════
  if (!user || user.role !== 'admin' || !token || token === 'demo-jwt-token') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-[#EBF6FC] text-[#0097F3] flex items-center justify-center mx-auto shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight font-display">
              Kochuvila Admin Portal
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Authorized access for store management &amp; operations
            </p>
          </div>

          {loginError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold text-slate-700 mb-1">Admin Email</label>
              <input
                id="admin-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@kochuvila.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:border-[#0097F3] focus:ring-2 focus:ring-[#0097F3]/20 outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-bold text-slate-700 mb-1">Admin Password</label>
              <input
                id="admin-password"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:border-[#0097F3] focus:ring-2 focus:ring-[#0097F3]/20 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 px-4 bg-[#0097F3] hover:bg-[#0086D9] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Access Dashboard</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Demo Admin: admin@kochuvila.com</span>
            <Link href="/" className="text-[#0097F3] font-bold hover:underline">
              Storefront &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MAIN ADMIN DASHBOARD INTERFACE
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 pb-16">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 text-xs font-bold transition-all animate-in fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-white border-slate-200 text-slate-900 shadow-2xl ring-1 ring-[#0097F3]/20'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
        {/* Mobile Sidebar Toggle */}
        <div className="flex lg:hidden items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-[#0097F3] text-xs font-bold shadow-2xs cursor-pointer"
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            <span>{sidebarOpen ? 'Hide Menu' : 'Open Menu'}</span>
          </button>
        </div>

        {/* Two-Column Admin Workspace: Collapsible Left Sidebar + Active Content Panel */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Navigation Sidebar */}
          <aside
            aria-label="Admin Navigation"
            className={`${
              sidebarOpen
                ? 'w-full lg:w-64'
                : 'hidden lg:block lg:w-[72px]'
            } shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-2.5 lg:sticky lg:top-20 transition-all duration-200`}
          >
            <div className={`flex items-center ${sidebarOpen ? 'justify-between px-2.5' : 'justify-center'} pt-1 pb-2`}>
              {sidebarOpen && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Admin Menu
                </p>
              )}
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-[#0097F3] hover:bg-slate-100 transition-colors cursor-pointer"
                title={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
                aria-label={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>
            </div>
            <nav className={sidebarOpen ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1' : 'flex flex-col gap-1'}>
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, count: null },
                { id: 'products', label: 'Inventory', icon: Package, count: products.length },
                { id: 'coupons', label: 'Offers & Coupons', icon: Tag, count: coupons.length },
                { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length },
                { id: 'categories', label: 'Categories', icon: Layers, count: categories.length },
                { id: 'brands', label: 'Brands', icon: Building, count: brands.length },
                { id: 'reviews', label: 'Reviews', icon: Star, count: reviewsList.length },
                { id: 'users', label: 'Customers & Staff', icon: Users, count: usersList.length },
                {
                  id: 'delivery',
                  label: 'Delivery & Charges',
                  icon: Truck,
                  count: storeSettings.deliveryCharge === 0 ? 'FREE' : `₹${storeSettings.deliveryCharge}`,
                },
              ].map((tabItem) => {
                const Icon = tabItem.icon;
                const isActive = activeTab === tabItem.id;
                return (
                  <button
                    key={tabItem.id}
                    type="button"
                    title={tabItem.label}
                    onClick={() => {
                      setActiveTab(tabItem.id as any);
                      if (tabItem.id !== 'products') setShowProductModal(false);
                    }}
                    className={`w-full flex items-center ${
                      sidebarOpen ? 'justify-between px-3' : 'justify-center px-2'
                    } gap-2 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#0097F3] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      {sidebarOpen && <span className="truncate">{tabItem.label}</span>}
                    </span>
                    {sidebarOpen && tabItem.count !== null && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                          isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tabItem.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Utility Actions (Sync Data & Log Out) */}
            <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
              <button
                type="button"
                onClick={refreshAllData}
                disabled={isRefreshing}
                title="Sync live data with MongoDB"
                className={`w-full flex items-center ${
                  sidebarOpen ? 'justify-start px-3' : 'justify-center px-2'
                } gap-2.5 py-2 rounded-xl text-xs font-bold text-[#0097F3] hover:bg-[#EBF6FC] transition-colors disabled:opacity-50 cursor-pointer`}
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                {sidebarOpen && <span>{isRefreshing ? 'Syncing...' : 'Sync Data'}</span>}
              </button>
              <button
                type="button"
                onClick={logout}
                title="Log Out"
                className={`w-full flex items-center ${
                  sidebarOpen ? 'justify-start px-3' : 'justify-center px-2'
                } gap-2.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer`}
              >
                <LogOut className="w-4 h-4 shrink-0" />
                {sidebarOpen && <span>Log Out</span>}
              </button>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0 w-full space-y-6">
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 0: DASHBOARD (SALES, REVENUE & OVERVIEW) */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Sales & Inventory Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Sales Amount</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1 font-display">
                    {formatINR(totalRevenue)}
                  </h3>
                  <p className="text-[11px] text-emerald-600 font-bold mt-1">
                    {orders.length} orders • {totalUnitsSold} units sold
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <IndianRupee className="w-6 h-6" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-[#0097F3] shadow-2xs flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Orders &amp; Dispatch</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1 font-display">
                    {orders.length}
                  </h3>
                  <p className="text-[11px] text-amber-600 font-bold mt-1">
                    {pendingOrdersCount} pending • {paidOrdersCount} paid/delivered
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('products');
                  setShowProductModal(false);
                }}
                className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-[#0097F3] shadow-2xs flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Inventory</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1 font-display">
                    {products.length}
                  </h3>
                  <p className="text-[11px] text-[#0097F3] font-bold mt-1">
                    {lowStockCount === 0 ? 'All items in stock' : `${lowStockCount} out of stock`}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#EBF6FC] text-[#0097F3] flex items-center justify-center shrink-0">
                  <Package className="w-6 h-6" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('coupons')}
                className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-[#0097F3] shadow-2xs flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Offers &amp; Coupons</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1 font-display">
                    {coupons.length}
                  </h3>
                  <p className="text-[11px] text-purple-600 font-bold mt-1">
                    {categories.length} categories • {brands.length} brands
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Tag className="w-6 h-6" />
                </div>
              </button>
            </div>

            {/* Quick Actions + Recent Orders */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900 font-display">
                    Recent Sales &amp; Orders
                  </h2>
                  <p className="text-xs text-slate-500">
                    Latest customer orders and total revenue activity
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenAddProduct}
                    className="px-3.5 py-2 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Product</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs cursor-pointer"
                  >
                    View All Orders
                  </button>
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No orders recorded yet. Orders and sales amounts will appear here once customers check out.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Items Sold</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o._id} className="hover:bg-slate-50/75">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800">{o.customer?.fullName || 'Customer'}</td>
                          <td className="py-3 px-4">
                            {(o.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0)} items
                          </td>
                          <td className="py-3 px-4 font-black text-slate-900">{formatINR(o.totalAmount || 0)}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF6FC] text-[#0097F3]">
                              {o.orderStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: INVENTORY MANAGEMENT & FULL PRODUCT FORM */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'products' && showProductModal && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Form Header Bar */}
            <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-[#0097F3] hover:border-[#0097F3] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Inventory</span>
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 font-display">
                    {editingProductId ? 'Edit Product' : 'Add New Product'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    All product images, details, pricing, and specifications in one form
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close product form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {productModalError && (
              <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{productModalError}</span>
              </div>
            )}

            {/* Complete Full-View Product Form */}
            <form onSubmit={handleSaveProductSubmit} className="p-4 sm:p-6 space-y-6 text-xs">
              {/* 1. IMAGES AT THE VERY TOP (UI-FRIENDLY WITH IMAGE NAMES) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FBFE] border border-[#E2EBF2] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-[#0097F3] flex items-center gap-1.5">
                      <Images className="w-4 h-4" />
                      <span>1. Product Images</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Upload a photo, choose from existing catalog images, or paste an image link
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                    {formImages.length} {formImages.length === 1 ? 'image added' : 'images added'}
                  </span>
                </div>

                {/* UI-Friendly Image Controls */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                  <label className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>Choose Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageFileSelect}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowCatalogImagePicker((prev) => !prev)}
                    className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#0097F3] text-slate-700 hover:text-[#0097F3] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>{showCatalogImagePicker ? 'Hide Store Images' : 'Pick Store Image'}</span>
                  </button>

                  <div className="md:col-span-6 flex gap-2">
                    <input
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="Or paste image path (/products/... or https://...)"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-800 outline-none focus:border-[#0097F3]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newImageUrl.trim()) {
                          setFormImages([...formImages, newImageUrl.trim()]);
                          setNewImageUrl('');
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Optional Searchable Catalog Image Gallery */}
                {showCatalogImagePicker && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={catalogImageSearch}
                          onChange={(e) => setCatalogImageSearch(e.target.value)}
                          placeholder="Search image name (e.g. Samsung, Kadai, Sofa)..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none focus:border-[#0097F3]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCatalogImagePicker(false)}
                        className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 max-h-60 overflow-y-auto pr-1">
                      {catalogImageOptions.map((item) => (
                        <button
                          key={item.url}
                          type="button"
                          onClick={() => {
                            if (!formImages.includes(item.url)) {
                              setFormImages((prev) => [...prev, item.url]);
                            }
                          }}
                          className="p-2 rounded-xl border border-slate-200 hover:border-[#0097F3] bg-slate-50 hover:bg-[#EBF6FC] text-left transition-all cursor-pointer flex flex-col gap-1.5"
                          title={item.url}
                        >
                          <div className="w-full h-16 rounded-lg bg-white overflow-hidden flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.url} alt={item.label} className="w-full h-full object-contain p-1" />
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Added Images with Friendly Names & Cover Controls */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                  {formImages.map((imgUrl, idx) => {
                    const friendlyName = formatFriendlyImageName(imgUrl, uploadedImageNames);
                    return (
                      <div
                        key={`${idx}-${imgUrl.slice(0, 40)}`}
                        className="rounded-xl border border-slate-200 bg-white p-2 flex flex-col gap-2 shadow-2xs"
                        title={imgUrl}
                      >
                        <div className="relative rounded-lg bg-slate-50 h-28 overflow-hidden flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imgUrl} alt={friendlyName} className="w-full h-full object-contain p-1.5" />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#0097F3] text-white text-[10px] font-bold">
                              Main Image
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setFormImages(formImages.filter((_, i) => i !== idx))}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-white/90 hover:bg-rose-600 text-rose-600 hover:text-white border border-slate-200 transition-colors cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="px-0.5 flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-slate-800 truncate" title={friendlyName}>
                            {friendlyName}
                          </span>
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const reordered = [imgUrl, ...formImages.filter((_, i) => i !== idx)];
                                setFormImages(reordered);
                              }}
                              className="text-[10px] font-bold text-[#0097F3] hover:underline shrink-0 cursor-pointer"
                            >
                              Set Main
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. PRODUCT NAME & DETAILS */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#0097F3] border-b border-slate-100 pb-1.5">
                  2. Product Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block font-bold text-slate-700 mb-1">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. LG 655L Side-by-Side Inverter Refrigerator"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:border-[#0097F3] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brand *</label>
                    <input
                      type="text"
                      required
                      value={formBrand}
                      onChange={(e) => setFormBrand(e.target.value)}
                      placeholder="e.g. LG, Samsung, Whirlpool"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:border-[#0097F3] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Department *</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white outline-none"
                    >
                      <option value="appliances">Appliances</option>
                      <option value="furniture">Furniture</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Subcategory *</label>
                    <input
                      type="text"
                      required
                      value={formSubcategory}
                      onChange={(e) => setFormSubcategory(e.target.value)}
                      placeholder="e.g. refrigerators, televisions, washing-machines"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Selling Price (₹) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formPrice}
                      onChange={(e) => setFormPrice(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-black text-slate-900 focus:border-[#0097F3] outline-none text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">MRP Original Price (₹)</label>
                    <input
                      type="number"
                      value={formMrp}
                      onChange={(e) => setFormMrp(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-black text-slate-900 focus:border-[#0097F3] outline-none text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Stock Quantity</label>
                    <input
                      type="number"
                      value={formStock}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormStock(val);
                        setFormInStock(val > 0);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">SKU Code</label>
                    <input
                      type="text"
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-slate-700 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">URL Slug (Optional)</label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="auto-generated-if-empty"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-slate-700 outline-none"
                    />
                  </div>

                  <div className="flex items-end">
                    <label className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formInStock}
                        onChange={(e) => setFormInStock(e.target.checked)}
                        className="w-4 h-4 text-[#0097F3] rounded"
                      />
                      <span className="font-bold text-slate-800">In Stock</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Product Description</label>
                    <textarea
                      rows={3}
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="Overview of design, technology, craftsmanship, and performance..."
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Key Features (One per line)
                    </label>
                    <textarea
                      rows={3}
                      value={formFeatures}
                      onChange={(e) => setFormFeatures(e.target.value)}
                      placeholder="Smart Inverter Compressor&#10;Door Cooling+ Technology"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 3. SPECIFICATIONS & BADGES */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#0097F3] border-b border-slate-100 pb-1.5">
                  3. Specifications &amp; Badges
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Warranty</label>
                    <input
                      type="text"
                      value={formWarranty}
                      onChange={(e) => setFormWarranty(e.target.value)}
                      placeholder="1 Year Comprehensive"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Energy Rating / Star</label>
                    <input
                      type="text"
                      value={formEnergyRating}
                      onChange={(e) => setFormEnergyRating(e.target.value)}
                      placeholder="5 Star"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Capacity</label>
                    <input
                      type="text"
                      value={formCapacity}
                      onChange={(e) => setFormCapacity(e.target.value)}
                      placeholder="655 Litres / 3-Seater"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Search Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={formTags}
                      onChange={(e) => setFormTags(e.target.value)}
                      placeholder="kerala, inverter, fridge"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-5 sm:col-span-2 lg:col-span-4 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={formIsFeatured}
                        onChange={(e) => setFormIsFeatured(e.target.checked)}
                        className="w-4 h-4 text-[#0097F3] rounded"
                      />
                      <span>Mark as Featured Product</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={formIsDeal}
                        onChange={(e) => setFormIsDeal(e.target.checked)}
                        className="w-4 h-4 text-amber-500 rounded"
                      />
                      <span>Deal of the Day</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Submit Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={productSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {productSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving to Database...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingProductId ? 'Update Product' : 'Create Product'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'products' && !showProductModal && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 max-w-2xl">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchProductQuery}
                    onChange={(e) => setSearchProductQuery(e.target.value)}
                    placeholder="Search products by title, brand, or SKU..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#0097F3] outline-none"
                  />
                </div>

                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">All Departments</option>
                  <option value="appliances">Appliances</option>
                  <option value="furniture">Furniture</option>
                </select>

                <select
                  value={productStockFilter}
                  onChange={(e) => setProductStockFilter(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">All Stock Status</option>
                  <option value="instock">In Stock</option>
                  <option value="outofstock">Out of Stock</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="px-4 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Product Details</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Price &amp; MRP</th>
                    <th className="py-3 px-4">Stock Status</th>
                    <th className="py-3 px-4">Badges</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No products found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const isOutOfStock = p.inStock === false || p.stock <= 0;
                      return (
                        <tr key={p._id} className="hover:bg-slate-50/75 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={p.images?.[0] || '/products/LG/Refrigerator/lg-side-by-side-black.avif'}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="font-bold text-slate-900 hover:text-[#0097F3] truncate max-w-xs block text-left cursor-pointer"
                                  title="Open product form"
                                >
                                  {p.name}
                                </button>
                                <p className="text-[11px] text-slate-500">
                                  {p.brand} • <span className="font-mono text-[10px]">{p.sku}</span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                p.category === 'appliances'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {p.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div>
                              <span className="font-bold text-slate-900">{formatINR(p.price)}</span>
                              {p.mrp && p.mrp > p.price && (
                                <span className="text-[10px] text-slate-400 line-through ml-1.5">
                                  {formatINR(p.mrp)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleStock(p)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                                isOutOfStock
                                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              }`}
                              title="Click to toggle stock status"
                            >
                              {isOutOfStock ? '● Out of Stock (0)' : `● In Stock (${p.stock})`}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1">
                              {p.isFeatured && (
                                <span className="px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
                                  Featured
                                </span>
                              )}
                              {p.isDeal && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-200">
                                  Deal
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/product/${p.slug}`}
                                target="_blank"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                title="View on Live Store"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenEditProduct(p)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-colors cursor-pointer"
                                title="Edit Product"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p._id, p.slug, p.name)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: ORDERS MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Toolbar & Status Filters */}
            <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchOrderQuery}
                    onChange={(e) => setSearchOrderQuery(e.target.value)}
                    placeholder="Search by order number (KCH-...), customer, phone..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-[#0097F3] outline-none"
                  />
                </div>
              </div>

              {/* Status Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
                {[
                  'All',
                  'Order Placed',
                  'Confirmed',
                  'Processing',
                  'Packed',
                  'Shipped',
                  'Delivered',
                  'Cancelled',
                ].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      orderStatusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Order Number</th>
                    <th className="py-3 px-4">Customer Details</th>
                    <th className="py-3 px-4">Amount &amp; Payment</th>
                    <th className="py-3 px-4">Order Status</th>
                    <th className="py-3 px-4">Courier / Tracking</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No customer orders found matching filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr key={o._id || o.orderNumber} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? 's' : ''}
                            </p>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>
                            <p className="font-bold text-slate-900">{o.customer?.fullName || 'Customer'}</p>
                            <p className="text-[11px] text-slate-500">
                              {o.customer?.phone} • {o.customer?.address?.city || 'Kerala'}
                            </p>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900">{formatINR(o.totalAmount)}</span>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span
                                className={`px-1.5 py-0.2 rounded-md text-[9px] font-black uppercase ${
                                  o.paymentStatus === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {o.paymentStatus}
                              </span>
                              <span className="text-[10px] text-slate-400 capitalize">({o.paymentMethod})</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={o.orderStatus}
                            onChange={(e) => handleUpdateOrderStatus(o.orderNumber || o._id, e.target.value as any)}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none"
                          >
                            <option value="Order Placed">Order Placed</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Processing">Processing</option>
                            <option value="Packed">Packed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          {o.trackingId ? (
                            <div>
                              <span className="font-semibold text-slate-800">{o.courierService || 'Courier'}</span>
                              <p className="font-mono text-[10px] text-slate-500">{o.trackingId}</p>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderDetails(o)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-colors"
                              title="View Order Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenTrackingModal(o)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                              title="Courier & Tracking Details"
                            >
                              <Truck className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(o._id, o.orderNumber)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Order"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: CATEGORIES MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'categories' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchCategoryQuery}
                    onChange={(e) => setSearchCategoryQuery(e.target.value)}
                    placeholder="Search categories..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  />
                </div>
                <select
                  value={categoryTypeFilter}
                  onChange={(e) => setCategoryTypeFilter(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">All Types</option>
                  <option value="appliances">Appliances</option>
                  <option value="furniture">Furniture</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleOpenAddCategory}
                className="px-4 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Subcategories</th>
                    <th className="py-3 px-4">Display Order</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        No categories found.
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{c.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono">/{c.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              c.type === 'appliances'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {c.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {c.subcategories && c.subcategories.length > 0 ? (
                              c.subcategories.map((sub) => (
                                <span
                                  key={sub.slug}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px]"
                                >
                                  {sub.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-400 text-[10px]">None</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-800">{c.displayOrder || 0}</span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCategory(c)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-colors"
                              title="Edit Category"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(c._id, c.name)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Category"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 4: BRANDS MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'brands' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchBrandQuery}
                  onChange={(e) => setSearchBrandQuery(e.target.value)}
                  placeholder="Search brand partners..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleOpenAddBrand}
                className="px-4 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Brand Partner</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Brand Logo &amp; Name</th>
                    <th className="py-3 px-4">Slug Identifier</th>
                    <th className="py-3 px-4">Departments</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredBrands.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        No brand partners found.
                      </td>
                    </tr>
                  ) : (
                    filteredBrands.map((b) => (
                      <tr key={b._id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-8 rounded-lg bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0">
                              {b.logo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={b.logo} alt={b.name} className="max-h-full object-contain" />
                              ) : (
                                <Building className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <span className="font-bold text-slate-900">{b.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-slate-500 text-[11px]">{b.slug}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1">
                            {b.categoryTypes?.map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 capitalize"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {b.isFeatured ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Featured Partner
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Standard</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditBrand(b)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-colors"
                              title="Edit Brand"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBrand(b._id, b.name)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Brand"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 5: COUPONS MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'coupons' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Promotional Discount Coupons</h3>
                <p className="text-xs text-slate-500">Manage promo codes and checkout incentives</p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddCoupon}
                className="px-4 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Coupon</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Coupon Code</th>
                    <th className="py-3 px-4">Discount Value</th>
                    <th className="py-3 px-4">Min. Spend / Cap</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {coupons.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No promotional coupons created yet.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((c) => (
                      <tr key={c._id || c.code} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-black text-slate-900 text-sm bg-slate-100 px-2 py-0.5 rounded-md">
                            {c.code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#0097F3]">
                            {(c.type || c.discountType) === 'flat'
                              ? `₹${c.value !== undefined ? c.value : (c.discountAmount || 0)} FLAT`
                              : `${c.value !== undefined ? c.value : (c.discountPercentage || 0)}% OFF`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          Min: {formatINR(c.minOrderAmount || 0)} {c.maxDiscountAmount ? `• Cap: ₹${c.maxDiscountAmount}` : ''}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                          {c.description || 'General discount'}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleCouponActive(c)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                              c.isActive
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-500'
                            }`}
                          >
                            {c.isActive ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCoupon(c)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC]"
                              title="Edit Coupon"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCoupon(c._id || '', c.code)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete Coupon"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 6: CUSTOMER REVIEWS MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'reviews' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchReviewQuery}
                    onChange={(e) => setSearchReviewQuery(e.target.value)}
                    placeholder="Search reviews by customer or product..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                  />
                </div>
                <select
                  value={reviewRatingFilter}
                  onChange={(e) => setReviewRatingFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">All Stars</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleOpenAddReview}
                className="px-4 py-2.5 rounded-xl bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Review</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Reviewer</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Rating &amp; Headline</th>
                    <th className="py-3 px-4">Comment</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredReviews.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        No customer reviews found.
                      </td>
                    </tr>
                  ) : (
                    filteredReviews.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <div>
                            <p className="font-bold text-slate-900">{r.userName}</p>
                            {r.verifiedPurchase && (
                              <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                                <Check className="w-3 h-3" /> Verified Buyer
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs truncate">
                          <span className="font-semibold text-slate-800">{r.productName || r.productId}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1">
                            <span className="font-bold text-amber-500 flex items-center gap-0.5">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {r.rating}
                            </span>
                            <span className="font-bold text-slate-800 truncate ml-1">{r.headline}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-md truncate text-slate-600">
                          {r.comment}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditReview(r)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#0097F3] hover:bg-[#EBF6FC]"
                              title="Edit Review"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(r._id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Delete Review"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 7: USERS & STAFF MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchUserQuery}
                  onChange={(e) => setSearchUserQuery(e.target.value)}
                  placeholder="Search users by name, email, phone..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Phone Number</th>
                    <th className="py-3 px-4">Role Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-400">
                        No registered users found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                              {u.name ? u.name[0].toUpperCase() : 'U'}
                            </div>
                            <span className="font-bold text-slate-900">{u.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">{u.email}</td>
                        <td className="py-3.5 px-4 text-slate-600">{u.phone || '—'}</td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.role || 'customer'}
                            onChange={(e) => handleUpdateUserRole(u._id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none"
                          >
                            <option value="customer">Customer</option>
                            <option value="manager">Store Manager</option>
                            <option value="admin">Administrator</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 8: DELIVERY & CHARGES MANAGEMENT */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'delivery' && (
          <div className="space-y-6">
            {/* Header / Notice */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#0097F3] flex items-center justify-center shrink-0 shadow-inner">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 font-display">
                    Delivery, Shipping & Extra Charges
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Adjust standard Kerala doorstep delivery fee, free shipping thresholds, packaging charges, and checkout policies.
                  </p>
                </div>
              </div>

              {settingsNoticeSuccess && (
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settingsNoticeSuccess}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Controls */}
              <div className="lg:col-span-7 space-y-6">
                {/* Section 1: Standard Delivery & Free Delivery Threshold */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-5">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <Truck className="w-4 h-4 text-[#0097F3]" />
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      Standard Doorstep Delivery
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Standard Delivery Charge (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={storeSettings.deliveryCharge}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              deliveryCharge: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                          required
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Applied to customer orders when free shipping is not unlocked. (Set 0 for free delivery).
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Free Delivery Threshold (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="500"
                          value={storeSettings.freeDeliveryThreshold}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              freeDeliveryThreshold: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                          placeholder="0 = Disabled"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Orders equal to or above this cart value get ₹0 Free Delivery. (Enter 0 to disable).
                      </p>
                    </div>
                  </div>

                  {/* Preset Quick Actions */}
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Quick Delivery Presets:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setStoreSettings((prev) => ({
                            ...prev,
                            deliveryCharge: 150,
                            freeDeliveryThreshold: 0,
                          }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#0097F3] hover:bg-sky-50 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        Flat ₹150 (Always Charged)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStoreSettings((prev) => ({
                            ...prev,
                            deliveryCharge: 150,
                            freeDeliveryThreshold: 25000,
                          }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#0097F3] hover:bg-sky-50 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        Free above ₹25,000
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStoreSettings((prev) => ({
                            ...prev,
                            deliveryCharge: 200,
                            freeDeliveryThreshold: 50000,
                          }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#0097F3] hover:bg-sky-50 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        ₹200 (Free above ₹50,000)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setStoreSettings((prev) => ({
                            ...prev,
                            deliveryCharge: 0,
                            freeDeliveryThreshold: 0,
                          }))
                        }
                        className="px-3 py-1.5 rounded-xl border border-emerald-200 hover:border-emerald-500 bg-emerald-50 text-[11px] font-bold text-emerald-800 transition-colors cursor-pointer"
                      >
                        100% Free Delivery (₹0)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 2: Additional Handling, Packaging & Express Surcharges */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <Sliders className="w-4 h-4 text-[#0097F3]" />
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      Handling, Packaging & Service Charges
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Packaging & Handling Fee (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="5"
                          value={storeSettings.handlingCharge}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              handlingCharge: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Optional handling or corrugated carton fee (0 for none).
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Express Delivery Fee (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={storeSettings.expressDeliveryCharge}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              expressDeliveryCharge: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Expedited same-day delivery option.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Minimum Order Value (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="50"
                          value={storeSettings.minOrderValue}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              minOrderValue: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Minimum checkout basket requirement.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 3: COD & Delivery SLA Policy Notice */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <CreditCard className="w-4 h-4 text-[#0097F3]" />
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      Cash on Delivery & SLA Notice
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">
                          Accept Cash on Delivery (COD)
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Allow customers to pay cash or UPI at doorstep unboxing.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={storeSettings.enableCod}
                        onChange={(e) =>
                          setStoreSettings((prev) => ({
                            ...prev,
                            enableCod: e.target.checked,
                          }))
                        }
                        className="w-5 h-5 accent-[#0097F3] cursor-pointer"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        COD Surcharge Fee (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={storeSettings.codExtraCharge}
                          onChange={(e) =>
                            setStoreSettings((prev) => ({
                              ...prev,
                              codExtraCharge: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-[#0097F3] outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Extra convenience charge when paying via COD (0 for free).
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Delivery Banner & Checkout SLA Notice Text
                    </label>
                    <textarea
                      rows={2}
                      value={storeSettings.deliveryNotice}
                      onChange={(e) =>
                        setStoreSettings((prev) => ({
                          ...prev,
                          deliveryNotice: e.target.value,
                        }))
                      }
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:border-[#0097F3] outline-none"
                      placeholder="e.g. Careful doorstep delivery & unboxing across Kerala (Pangode & Kallara Showrooms)"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      This message appears across the customer cart, checkout page, and order confirmations.
                    </p>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isSavingSettings}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#0097F3] hover:bg-[#0082d4] text-white font-bold text-xs shadow-md transition-all active:scale-98 disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingSettings ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving Settings...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save & Publish Store Charges</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={fetchSettingsData}
                    className="px-4 py-3.5 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Reset to Last Saved
                  </button>
                </div>
              </div>

              {/* Right Column: Live Customer Cart & Checkout Simulator */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-xl border border-slate-700 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-700/80">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      <span className="text-xs font-black uppercase tracking-wider text-sky-400">
                        Live Checkout Simulation
                      </span>
                    </div>
                    <span className="text-[10px] bg-slate-700/80 text-slate-300 px-2 py-0.5 rounded-full font-bold">
                      Customer View
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-2">
                      Simulate Customer Cart Value (₹):
                    </label>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-bold text-slate-400 text-sm">₹</span>
                      <input
                        type="number"
                        min="500"
                        step="1000"
                        value={simulatedSubtotal}
                        onChange={(e) => setSimulatedSubtotal(Math.max(0, Number(e.target.value) || 0))}
                        className="flex-1 px-3 py-2 bg-slate-800 border border-slate-600 rounded-xl text-sm font-bold text-white outline-none focus:border-sky-400"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '₹2,500', val: 2500 },
                        { label: '₹15,000', val: 15000 },
                        { label: '₹35,000', val: 35000 },
                        { label: '₹65,000', val: 65000 },
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => setSimulatedSubtotal(preset.val)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            simulatedSubtotal === preset.val
                              ? 'bg-sky-500 text-white'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Free Shipping Progress Indicator */}
                  {storeSettings.freeDeliveryThreshold > 0 && (
                    <div className="bg-slate-800/90 rounded-2xl p-3.5 border border-slate-700 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-300">Free Delivery Progress</span>
                        {simulatedSubtotal >= storeSettings.freeDeliveryThreshold ? (
                          <span className="text-emerald-400 flex items-center gap-1 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked Free Delivery!
                          </span>
                        ) : (
                          <span className="text-sky-300">
                            {formatINR(storeSettings.freeDeliveryThreshold - simulatedSubtotal)} away
                          </span>
                        )}
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((simulatedSubtotal / storeSettings.freeDeliveryThreshold) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Receipt Breakdown Card */}
                  <div className="bg-slate-800/70 rounded-2xl p-4 border border-slate-700 space-y-2.5 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>Cart Subtotal</span>
                      <span className="font-bold text-white">{formatINR(simulatedSubtotal)}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span>Showroom Doorstep Delivery</span>
                      {storeSettings.freeDeliveryThreshold > 0 &&
                      simulatedSubtotal >= storeSettings.freeDeliveryThreshold ? (
                        <span className="text-emerald-400 font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-[11px] flex items-center gap-1">
                          <Check className="w-3 h-3" /> FREE (Above {formatINR(storeSettings.freeDeliveryThreshold)})
                        </span>
                      ) : storeSettings.deliveryCharge === 0 ? (
                        <span className="text-emerald-400 font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-[11px]">
                          FREE DELIVERY
                        </span>
                      ) : (
                        <span className="font-bold text-white">{formatINR(storeSettings.deliveryCharge)}</span>
                      )}
                    </div>

                    {storeSettings.handlingCharge > 0 && (
                      <div className="flex justify-between text-slate-300">
                        <span>Handling & Packaging Fee</span>
                        <span className="font-bold text-white">{formatINR(storeSettings.handlingCharge)}</span>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-slate-700 flex justify-between items-baseline">
                      <span className="text-sm font-bold text-white">Estimated Final Total</span>
                      <span className="text-xl font-black text-sky-400">
                        {formatINR(
                          simulatedSubtotal +
                            (storeSettings.freeDeliveryThreshold > 0 &&
                            simulatedSubtotal >= storeSettings.freeDeliveryThreshold
                              ? 0
                              : storeSettings.deliveryCharge) +
                            storeSettings.handlingCharge
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Delivery notice preview */}
                  {storeSettings.deliveryNotice && (
                    <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 text-[11px] text-slate-400 flex items-start gap-2">
                      <Truck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <span>{storeSettings.deliveryNotice}</span>
                    </div>
                  )}
                </div>
              </div>
            </form>
          </div>
        )}
          </div>
        </div>
      </main>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: ADD / EDIT CATEGORY */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 font-display">
                {editingCategoryId ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {categoryModalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{categoryModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="e.g. Smart Refrigerators, Teakwood Living"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:border-[#0097F3] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <select
                    value={categoryType}
                    onChange={(e) => setCategoryType(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white outline-none"
                  >
                    <option value="appliances">Appliances</option>
                    <option value="furniture">Furniture</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={categoryDisplayOrder}
                    onChange={(e) => setCategoryDisplayOrder(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Banner Image URL</label>
                <input
                  type="url"
                  value={categoryImage}
                  onChange={(e) => setCategoryImage(e.target.value)}
                  placeholder="/products/..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-xs outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Subcategories (comma-separated)</label>
                <input
                  type="text"
                  value={categorySubcategories}
                  onChange={(e) => setCategorySubcategories(e.target.value)}
                  placeholder="Double Door, Side by Side, Single Door"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={categorySaving}
                  className="px-5 py-2 bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold rounded-xl shadow-xs"
                >
                  {categorySaving ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: ADD / EDIT BRAND */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {showBrandModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 font-display">
                {editingBrandId ? 'Edit Brand Partner' : 'Add Brand Partner'}
              </h3>
              <button
                type="button"
                onClick={() => setShowBrandModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {brandModalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{brandModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveBrand} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Brand Name *</label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Sony, Whirlpool, Godrej"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:border-[#0097F3] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Logo URL</label>
                <input
                  type="url"
                  value={brandLogo}
                  onChange={(e) => setBrandLogo(e.target.value)}
                  placeholder="https://upload.wikimedia.org/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs outline-none"
                />
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={brandCategoryTypes.includes('appliances')}
                    onChange={(e) => {
                      if (e.target.checked) setBrandCategoryTypes([...brandCategoryTypes, 'appliances']);
                      else setBrandCategoryTypes(brandCategoryTypes.filter((t) => t !== 'appliances'));
                    }}
                    className="w-4 h-4 text-[#0097F3] rounded"
                  />
                  <span>Appliances</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={brandCategoryTypes.includes('furniture')}
                    onChange={(e) => {
                      if (e.target.checked) setBrandCategoryTypes([...brandCategoryTypes, 'furniture']);
                      else setBrandCategoryTypes(brandCategoryTypes.filter((t) => t !== 'furniture'));
                    }}
                    className="w-4 h-4 text-[#0097F3] rounded"
                  />
                  <span>Furniture</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowBrandModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={brandSaving}
                  className="px-5 py-2 bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold rounded-xl shadow-xs"
                >
                  {brandSaving ? 'Saving...' : editingBrandId ? 'Update Brand' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: VIEW ORDER DETAILS */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-200 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 font-display">
                  Order Details: {selectedOrderDetails.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Placed on {selectedOrderDetails.createdAt ? new Date(selectedOrderDetails.createdAt).toLocaleString('en-IN') : 'Recent'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="font-bold text-slate-900 text-sm mb-1">{selectedOrderDetails.customer?.fullName}</p>
                <p className="text-slate-600">Phone: {selectedOrderDetails.customer?.phone}</p>
                <p className="text-slate-600">Email: {selectedOrderDetails.customer?.email}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="font-bold text-slate-900 mb-1">Delivery Destination</p>
                <p className="text-slate-600 leading-relaxed">
                  {selectedOrderDetails.customer?.address?.street},{' '}
                  {selectedOrderDetails.customer?.address?.city}, {selectedOrderDetails.customer?.address?.district} –{' '}
                  <span className="font-bold text-slate-900">{selectedOrderDetails.customer?.address?.pincode}</span>
                </p>
              </div>
            </div>

            {/* Items List */}
            <div>
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">Purchased Items</h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {selectedOrderDetails.items?.map((item, i) => (
                  <div key={i} className="p-3 flex items-center justify-between text-xs gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="text-[10px] text-slate-400">
                          Qty: {item.quantity} × {formatINR(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900">{formatINR(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">{formatINR(selectedOrderDetails.subtotal)}</span>
              </div>
              {selectedOrderDetails.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-bold">-{formatINR(selectedOrderDetails.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span className="font-bold text-slate-900">{formatINR(selectedOrderDetails.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-sm font-black pt-2 border-t border-slate-200 text-slate-900">
                <span>Total Amount</span>
                <span className="text-[#0097F3]">{formatINR(selectedOrderDetails.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: DISPATCH & TRACKING */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {trackingModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 font-display">Courier &amp; Tracking Details</h3>
                <p className="text-xs text-slate-500">Order: {trackingModalOrder.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setTrackingModalOrder(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTrackingSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Courier Partner</label>
                <select
                  value={courierServiceInput}
                  onChange={(e) => setCourierServiceInput(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold bg-white text-slate-900 outline-none"
                >
                  <option value="Delhivery">Delhivery</option>
                  <option value="Blue Dart">Blue Dart</option>
                  <option value="DTDC">DTDC</option>
                  <option value="India Post / Speed Post">India Post / Speed Post</option>
                  <option value="Kochuvila Express (Own Fleet)">Kochuvila Express (Own Fleet)</option>
                  <option value="Custom">Other / Custom</option>
                </select>
              </div>

              {courierServiceInput === 'Custom' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Custom Courier Name</label>
                  <input
                    type="text"
                    value={customCourierInput}
                    onChange={(e) => setCustomCourierInput(e.target.value)}
                    placeholder="e.g. Professional Couriers"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tracking ID / Consignment Number</label>
                <input
                  type="text"
                  value={trackingIdInput}
                  onChange={(e) => setTrackingIdInput(e.target.value)}
                  placeholder="e.g. DEL123456789IN"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Live Tracking URL</label>
                <input
                  type="url"
                  value={trackingUrlInput}
                  onChange={(e) => setTrackingUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-xs outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Update Status</label>
                <select
                  value={trackingStatusInput}
                  onChange={(e) => setTrackingStatusInput(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold bg-white text-slate-900 outline-none"
                >
                  <option value="Processing">Processing</option>
                  <option value="Packed">Packed</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setTrackingModalOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingTracking}
                  className="px-5 py-2 bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold rounded-xl shadow-xs"
                >
                  {isUpdatingTracking ? 'Updating...' : 'Save Tracking Info'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: ADD / EDIT COUPON */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {showCouponModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 font-display">
                {editingCouponId ? 'Edit Promo Coupon' : 'Create Promo Coupon'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCouponModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. KERALA10, FESTIVE500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-black text-slate-900 uppercase outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={couponType}
                    onChange={(e) => setCouponType(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold bg-white text-slate-900 outline-none"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Value {couponType === 'percentage' ? '(%)' : '(₹)'} *
                  </label>
                  <input
                    type="number"
                    required
                    value={couponValue}
                    onChange={(e) => setCouponValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-black text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min. Order Amount (₹)</label>
                  <input
                    type="number"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Cap (₹)</label>
                  <input
                    type="number"
                    value={couponMaxCap}
                    onChange={(e) => setCouponMaxCap(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={couponDescription}
                  onChange={(e) => setCouponDescription(e.target.value)}
                  placeholder="e.g. 10% OFF on all teak living room furniture"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCouponModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={couponSaving}
                  className="px-5 py-2 bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold rounded-xl shadow-xs"
                >
                  {couponSaving ? 'Saving...' : editingCouponId ? 'Update Coupon' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: ADD / EDIT REVIEW */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 font-display">
                {editingReviewId ? 'Edit Review' : 'Add Customer Review'}
              </h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reviewModalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{reviewModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveReviewSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Product *</label>
                <select
                  value={formReviewProductId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setFormReviewProductId(selId);
                    const match = products.find((p) => p._id === selId || p.slug === selId);
                    if (match) setFormReviewProductName(match.name);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold bg-white text-slate-900 outline-none"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.brand})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={formReviewUserName}
                    onChange={(e) => setFormReviewUserName(e.target.value)}
                    placeholder="Mathew Thomas"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Rating (1 to 5 Stars)</label>
                  <div className="flex items-center gap-1 py-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormReviewRating(star)}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= formReviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Review Headline *</label>
                <input
                  type="text"
                  required
                  value={formReviewHeadline}
                  onChange={(e) => setFormReviewHeadline(e.target.value)}
                  placeholder="e.g. Excellent service and fast delivery in Trivandrum"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Comment *</label>
                <textarea
                  rows={3}
                  required
                  value={formReviewComment}
                  onChange={(e) => setFormReviewComment(e.target.value)}
                  placeholder="Write the full customer feedback..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="px-5 py-2 bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold rounded-xl shadow-xs"
                >
                  {reviewSaving ? 'Saving...' : editingReviewId ? 'Update Review' : 'Save Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
