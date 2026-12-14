'use client';

import React, { useState, useEffect } from 'react';
import HeroBanner from '@/components/HeroBanner';
import CategoryGrid from '@/components/CategoryGrid';
import FeaturedProductsSection from '@/components/FeaturedProductsSection';
import BrandShowcase from '@/components/BrandShowcase';
import FurnitureProductsSection from '@/components/FurnitureProductsSection';
import AppliancesProductsSection from '@/components/AppliancesProductsSection';
import DepartmentShowcaseSection from '@/components/DepartmentShowcaseSection';
import FAQSection from '@/components/FAQSection';
import { fetchProducts, fetchCategories, fetchBrands, applyProductOverrides, clearApiCache } from '@/lib/api';
import { pickDiverseProducts } from '@/lib/utils';
import { SAMPLE_PRODUCTS, SAMPLE_CATEGORIES, SAMPLE_BRANDS } from '@/lib/data/sample-data';
import { Product, Category, Brand } from '@/types';

const getCat = (p: Product) =>
  (typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '').toLowerCase();

const getSubcat = (p: Product) =>
  (typeof p.subcategory === 'string' ? p.subcategory : (p.subcategory as any)?.slug || (p.subcategory as any)?.name || '').toLowerCase();

const MAJOR_HOME_APPLIANCE_SUBCATS = new Set([
  'refrigerators',
  'televisions',
  'washing-machines',
  'air-conditioners',
]);

const LOCAL_ESSENTIAL_IDS = new Set([
  'prod-app-17',
  'prod-kit-08',
  'prod-kit-15',
  'prod-kit-37',
  'prod-kit-39',
  'prod-kit-40',
  'prod-kit-41',
  'prod-kit-44',
  'prod-kit-45',
  'prod-kit-46',
  'prod-kit-47',
  'prod-kit-53',
  'prod-kit-55',
  'prod-kit-56',
  'prod-kit-59',
  'prod-kit-60',
]);

export default function HomePage() {
  const [allCatalog, setAllCatalog] = useState<Product[]>(() => applyProductOverrides(SAMPLE_PRODUCTS));
  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(SAMPLE_BRANDS);

  const featuredProducts = React.useMemo(
    () => pickDiverseProducts(allCatalog.filter((p) => p && (p.isFeatured || p.rating >= 4.7)), 30),
    [allCatalog]
  );

  const shownFeaturedIds = React.useMemo(
    () => new Set(featuredProducts.slice(0, 10).map((p) => p._id)),
    [featuredProducts]
  );

  const furnitureProducts = React.useMemo(
    () => allCatalog.filter((p) => p && getCat(p) === 'furniture'),
    [allCatalog]
  );

  const appliancesProducts = React.useMemo(
    () => allCatalog.filter((p) => p && getCat(p) === 'appliances' && MAJOR_HOME_APPLIANCE_SUBCATS.has(getSubcat(p))),
    [allCatalog]
  );

  const kitchenProducts = React.useMemo(() => {
    const candidates = allCatalog.filter(
      (p) =>
        p &&
        getCat(p) === 'appliances' &&
        getSubcat(p) === 'kitchen-appliances' &&
        p._id.startsWith('prod-kit-') &&
        !LOCAL_ESSENTIAL_IDS.has(p._id)
    );
    return pickDiverseProducts(candidates, 5, shownFeaturedIds);
  }, [allCatalog, shownFeaturedIds]);

  const shownKitchenIds = React.useMemo(
    () => new Set([...Array.from(shownFeaturedIds), ...kitchenProducts.map((p) => p._id)]),
    [shownFeaturedIds, kitchenProducts]
  );

  const localAppliancesProducts = React.useMemo(() => {
    const candidates = allCatalog.filter(
      (p) => p && getCat(p) === 'appliances' && LOCAL_ESSENTIAL_IDS.has(p._id)
    );
    return pickDiverseProducts(candidates, 5, shownKitchenIds);
  }, [allCatalog, shownKitchenIds]);

  const loadData = (isMounted: () => boolean) => {
    Promise.all([
      fetchProducts({ limit: 300 }),
      fetchCategories(),
      fetchBrands(),
    ])
      .then(([catalogData, catData, brandData]) => {
        if (!isMounted()) return;
        if (catalogData?.products?.length) setAllCatalog(catalogData.products);
        if (catData?.length) setCategories(catData);
        if (brandData?.length) setBrands(brandData);
      })
      .catch((err) => {
        console.warn('Backend fetch failed, using local high-speed cache:', err);
      });
  };

  useEffect(() => {
    let mounted = true;
    loadData(() => mounted);

    const handleProductsUpdated = () => {
      clearApiCache();
      loadData(() => mounted);
    };

    window.addEventListener('kochuvila_products_updated', handleProductsUpdated);

    return () => {
      mounted = false;
      window.removeEventListener('kochuvila_products_updated', handleProductsUpdated);
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-[#FDFDFD]">
      <h1 className="sr-only">
        Kochuvila Agencies — Genuine Home Appliances &amp; Handcrafted Solid Teak Furniture in Kerala
      </h1>
      {/* 1. HERO SECTION (All Devices: Mobile, Tablet & Desktop) */}
      <HeroBanner />

      {/* 1B. CATEGORY SHOWCASE WITH IMAGES & ICONS (Tablet & Desktop below Hero) */}
      <CategoryGrid categories={categories} />

      {/* 2. FEATURED PRODUCTS (Best Sellers, New Arrivals, Top Rated) */}
      <FeaturedProductsSection products={featuredProducts} />

      {/* 3. BRAND PARTNERS (Authorized dealer showcase) */}
      <div className="bg-[#FDFDFD]">
        <BrandShowcase brands={brands} />
      </div>

      {/* 5. HANDCRAFTED SOLID TEAK & HOME FURNITURE SECTION */}
      <FurnitureProductsSection products={furnitureProducts} excludeIds={shownFeaturedIds} />

      {/* 6. SMART HOME APPLIANCES & ELECTRONICS SECTION */}
      <AppliancesProductsSection products={appliancesProducts} excludeIds={shownFeaturedIds} />

      {/* 7. KITCHEN APPLIANCES & COOKWARE SECTION */}
      <DepartmentShowcaseSection
        id="kitchen-appliances-section"
        title="Kitchen Appliances & Cookware"
        subtitle="Tri-ply kadais, non-stick cookware sets, steamers, pressure cookers & daily kitchen tools."
        products={kitchenProducts}
        ctaLabel="Explore Kitchen Appliances"
        ctaHref="/appliances/kitchen-appliances"
        bgClass="bg-[#FDFDFD]"
      />

      {/* 8. LOCAL APPLIANCES & EVERYDAY HOME ESSENTIALS SECTION */}
      <DepartmentShowcaseSection
        id="local-appliances-section"
        title="Local Appliances & Everyday Essentials"
        subtitle="Water heaters, microwave stands, kitchen storage racks & practical home utility essentials."
        products={localAppliancesProducts}
        ctaLabel="Explore Local Appliances"
        ctaHref="/products?category=appliances"
        bgClass="bg-[#F8FAFC]"
      />

      {/* 9. FREQUENTLY ASKED QUESTIONS */}
      <FAQSection />
    </div>
  );
}
