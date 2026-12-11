import { Product, Category, Brand, Order, Coupon, StoreSettings } from '@/types';
import { SAMPLE_PRODUCTS, SAMPLE_CATEGORIES, SAMPLE_BRANDS, SAMPLE_COUPONS } from './data/sample-data';
import { useAuthStore } from '@/store/authStore';

function getAuthHeaders(includeContentType = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeContentType) headers['Content-Type'] = 'application/json';
  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().token;
    if (token && token !== 'demo-jwt-token') {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

export const API_BASE =
  typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? '/api'
    : (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) || '/api';

// Circuit breaker & in-memory cache for fast page loads
interface CacheEntry<T> {
  data: T;
  expiry: number;
}
const memoryCache = new Map<string, CacheEntry<any>>();
let failureCount = 0;
let nextHealthCheck = 0;

// Local override key constants so admin edits/deletions reflect immediately everywhere
const PRODUCT_OVERRIDES_KEY = 'kochuvila_product_overrides';
const DELETED_PRODUCTS_KEY = 'kochuvila_deleted_products';

export function clearApiCache(): void {
  memoryCache.clear();
}

export function getLocalProductOverrides(): Record<string, Product> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PRODUCT_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getLocalDeletedProductIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DELETED_PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalProductOverride(product: Product): void {
  if (typeof window === 'undefined' || !product) return;
  try {
    const overrides = getLocalProductOverrides();
    if (product._id) overrides[product._id] = product;
    if (product.slug) overrides[product.slug] = product;
    localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(overrides));

    // Remove from deleted list if previously marked deleted
    const deleted = getLocalDeletedProductIds().filter(
      (id) => id !== product._id && id !== product.slug
    );
    localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deleted));
  } catch (e) {
    console.warn('Failed to save local product override:', e);
  }
}

export function markProductAsDeleted(idOrSlug: string, secondaryIdOrSlug?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const deleted = getLocalDeletedProductIds();
    if (idOrSlug && !deleted.includes(idOrSlug)) deleted.push(idOrSlug);
    if (secondaryIdOrSlug && !deleted.includes(secondaryIdOrSlug)) deleted.push(secondaryIdOrSlug);
    localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deleted));

    // Remove from overrides
    const overrides = getLocalProductOverrides();
    if (idOrSlug) delete overrides[idOrSlug];
    if (secondaryIdOrSlug) delete overrides[secondaryIdOrSlug];
    localStorage.setItem(PRODUCT_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch (e) {
    console.warn('Failed to mark product as deleted:', e);
  }
}

export function applyProductOverrides(products: Product[]): Product[] {
  const overrides = getLocalProductOverrides();
  const deleted = getLocalDeletedProductIds();

  // 1. Filter out deleted products
  let list = (products || []).filter(
    (p) => !deleted.includes(p._id) && !deleted.includes(p.slug)
  );

  // 2. Apply property overrides
  list = list.map((p) => {
    const override = overrides[p._id] || overrides[p.slug];
    if (override) {
      const merged = { ...p, ...override };
      if (!merged.images || merged.images.length === 0 || !merged.images.some((img: string) => img && img.startsWith('/products/'))) {
        merged.images = p.images;
      }
      return merged;
    }
    return p;
  });

  // 3. Inject any newly created products stored in overrides that aren't yet in list
  const existingIds = new Set(list.map((p) => p._id));
  const existingSlugs = new Set(list.map((p) => p.slug));

  for (const key of Object.keys(overrides)) {
    const p = overrides[key];
    if (p && p._id && !deleted.includes(p._id) && !deleted.includes(p.slug)) {
      if (!existingIds.has(p._id) && !existingSlugs.has(p.slug)) {
        if (!p.images || p.images.length === 0 || !p.images.some((img: string) => img && img.startsWith('/products/'))) {
          p.images = ['/products/LG/Refrigerator/lg-side-by-side-black.avif'];
        }
        list.unshift(p);
        existingIds.add(p._id);
        if (p.slug) existingSlugs.add(p.slug);
      }
    }
  }

  return list;
}

export function applySingleProductOverride(product: Product | null, slugOrId?: string): Product | null {
  const overrides = getLocalProductOverrides();
  const deleted = getLocalDeletedProductIds();

  if (slugOrId && (deleted.includes(slugOrId) || (product && (deleted.includes(product._id) || deleted.includes(product.slug))))) {
    return null;
  }

  if (slugOrId && overrides[slugOrId]) {
    const res = overrides[slugOrId];
    if (!res.images || res.images.length === 0 || !res.images.some((img: string) => img && img.startsWith('/products/'))) {
      if (product && product.images?.length) res.images = product.images;
      else res.images = ['/products/LG/Refrigerator/lg-side-by-side-black.avif'];
    }
    return res;
  }

  if (product) {
    if (deleted.includes(product._id) || deleted.includes(product.slug)) return null;
    const override = overrides[product._id] || overrides[product.slug];
    if (override) {
      const merged = { ...product, ...override };
      if (!merged.images || merged.images.length === 0 || !merged.images.some((img: string) => img && img.startsWith('/products/'))) {
        merged.images = product.images;
      }
      return merged;
    }
    return product;
  }

  return null;
}

async function fetchWithFallback<T>(url: string, getFallback: () => T): Promise<T> {
  const now = Date.now();

  // 1. Check in-memory cache first (quick short-lived cache of 3000ms to allow instant edits)
  const cached = memoryCache.get(url);
  if (cached && cached.expiry > now) {
    return cached.data;
  }

  // 2. If circuit breaker is tripped due to consecutive failures, use fallback
  if (failureCount >= 3 && now < nextHealthCheck) {
    return getFallback();
  }

  // 3. Robust probe with 3500ms budget to accommodate database queries & cold starts
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        ...getAuthHeaders(true),
        'Cache-Control': 'no-cache',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`HTTP error ${res.status}`);

    const json = (await res.json()) as T;
    failureCount = 0; // Reset consecutive failures on success
    memoryCache.set(url, { data: json, expiry: now + 3000 }); // Short cache of 3 seconds for dynamic reactivity
    return json;
  } catch {
    // Increment failure counter
    failureCount += 1;
    if (failureCount >= 3) {
      nextHealthCheck = now + 15_000;
    }
    return getFallback();
  }
}

// Helper to filter sample products lazily ONLY if API is unavailable
function getLocalFilteredProducts(params?: {
  category?: string;
  subcategory?: string;
  brand?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  isFeatured?: boolean;
  isDeal?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  let filtered = applyProductOverrides([...SAMPLE_PRODUCTS]);
  const getCat = (p: Product) => (typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '');
  const getSub = (p: Product) => (typeof p.subcategory === 'string' ? p.subcategory : (p.subcategory as any)?.slug || (p.subcategory as any)?.name || '');
  const getBrand = (p: Product) => (typeof p.brand === 'string' ? p.brand : '');

  if (params?.category) {
    const target = params.category.toLowerCase();
    filtered = filtered.filter((p) => getCat(p).toLowerCase() === target);
  }
  if (params?.subcategory) {
    const target = params.subcategory.toLowerCase();
    filtered = filtered.filter((p) => getSub(p).toLowerCase() === target);
  }
  if (params?.brand) {
    const target = params.brand.toLowerCase();
    filtered = filtered.filter((p) => getBrand(p).toLowerCase() === target);
  }
  if (params?.isFeatured !== undefined) {
    filtered = filtered.filter((p) => p.isFeatured === params.isFeatured);
  }
  if (params?.isDeal !== undefined) {
    filtered = filtered.filter((p) => p.isDeal === params.isDeal);
  }
  if (params?.minPrice !== undefined) {
    filtered = filtered.filter((p) => p.price >= params.minPrice!);
  }
  if (params?.maxPrice !== undefined) {
    filtered = filtered.filter((p) => p.price <= params.maxPrice!);
  }
  if (params?.rating !== undefined) {
    filtered = filtered.filter((p) => p.rating >= params.rating!);
  }
  if (params?.search) {
    const q = params.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        getBrand(p).toLowerCase().includes(q) ||
        getCat(p).toLowerCase().includes(q) ||
        getSub(p).toLowerCase().includes(q) ||
        (Array.isArray(p.tags) && p.tags.some((t) => t.toLowerCase().includes(q))) ||
        (q === 'ibf' && getBrand(p).toLowerCase() === 'ifb')
    );
  }

  // Sorting
  if (params?.sort === 'price_asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (params?.sort === 'price_desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (params?.sort === 'discount') {
    filtered.sort((a, b) => b.discountPercentage - a.discountPercentage);
  } else if (params?.sort === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  const limit = params?.limit || 24;
  const page = params?.page || 1;
  const start = (page - 1) * limit;
  return {
    products: filtered.slice(start, start + limit),
    total: filtered.length,
    totalPages: Math.ceil(filtered.length / limit),
  };
}

export async function fetchProducts(params?: {
  category?: string;
  subcategory?: string;
  brand?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  isFeatured?: boolean;
  isDeal?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<{ products: Product[]; total: number; totalPages: number }> {
  const query = new URLSearchParams();
  if (params?.category) query.append('category', params.category);
  if (params?.subcategory) query.append('subcategory', params.subcategory);
  if (params?.brand) query.append('brand', params.brand);
  if (params?.search) query.append('search', params.search);
  if (params?.minPrice) query.append('minPrice', String(params.minPrice));
  if (params?.maxPrice) query.append('maxPrice', String(params.maxPrice));
  if (params?.rating) query.append('rating', String(params.rating));
  if (params?.isFeatured !== undefined) query.append('isFeatured', String(params.isFeatured));
  if (params?.isDeal !== undefined) query.append('isDeal', String(params.isDeal));
  if (params?.sort) query.append('sort', params.sort);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));

  const url = `${API_BASE}/products?${query.toString()}`;
  const res = await fetchWithFallback(url, () => getLocalFilteredProducts(params));
  if (res && Array.isArray(res.products)) {
    return {
      ...res,
      products: applyProductOverrides(res.products),
    };
  }
  return res;
}

export const fetchProductBySlug = async (slug: string): Promise<Product | null> => {
  const result = await fetchWithFallback(`${API_BASE}/products/${slug}`, () => {
    return SAMPLE_PRODUCTS.find((p) => p.slug === slug || p._id === slug) || null;
  });
  return applySingleProductOverride(result, slug);
};

export const fetchCategories = async (): Promise<Category[]> => {
  return fetchWithFallback(`${API_BASE}/categories`, () => SAMPLE_CATEGORIES);
};

export const fetchBrands = async (): Promise<Brand[]> => {
  return fetchWithFallback(`${API_BASE}/brands`, () => SAMPLE_BRANDS);
};

export async function fetchOrderById(id: string): Promise<Order | null> {
  return fetchWithFallback(`${API_BASE}/orders/${id}`, () => null);
}

export async function fetchOrders(): Promise<Order[]> {
  return fetchWithFallback(`${API_BASE}/orders`, () => []);
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  deliveryCharge: 0,
  freeDeliveryThreshold: 0,
  handlingCharge: 0,
  expressDeliveryCharge: 0,
  taxRate: 0,
  minOrderValue: 0,
  enableCod: true,
  codExtraCharge: 0,
  deliveryNotice: 'Careful doorstep delivery & unboxing across Kerala (Pangode & Kallara Showrooms)',
};

export async function fetchStoreSettings(): Promise<StoreSettings> {
  // Check local cache first so user-configured charges never flicker
  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem('kochuvila_store_settings');
      if (local) {
        const parsed = JSON.parse(local);
        if (parsed && typeof parsed.deliveryCharge === 'number') {
          // Refresh in background
          fetch(`${API_BASE}/settings`, { cache: 'no-store' })
            .then((r) => r.json())
            .then((d) => {
              if (d?.settings) {
                localStorage.setItem('kochuvila_store_settings', JSON.stringify(d.settings));
              }
            })
            .catch(() => {});
          return parsed;
        }
      }
    } catch {}
  }

  try {
    const res = await fetch(`${API_BASE}/settings`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.settings) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('kochuvila_store_settings', JSON.stringify(data.settings));
        }
        return data.settings;
      }
    }
  } catch (err) {
    console.warn('Could not fetch store settings, using fallback:', err);
  }
  return DEFAULT_STORE_SETTINGS;
}

export async function updateStoreSettings(settings: Partial<StoreSettings>): Promise<StoreSettings> {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'PUT',
    headers: getAuthHeaders(true),
    body: JSON.stringify(settings),
  });
  const data = await res.json();
  if (data?.settings) {
    return data.settings;
  }
  throw new Error(data?.error || 'Failed to update store settings');
}
