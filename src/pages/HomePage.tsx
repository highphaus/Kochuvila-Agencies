'use client';

import React, { useState, useEffect } from 'react';
import HeroBanner from '@/components/HeroBanner';
import CategoryGrid from '@/components/CategoryGrid';
import FeaturedProductsSection from '@/components/FeaturedProductsSection';
import BrandShowcase from '@/components/BrandShowcase';
import FurnitureProductsSection from '@/components/FurnitureProductsSection';
import AppliancesProductsSection from '@/components/AppliancesProductsSection';
import FAQSection from '@/components/FAQSection';
import { fetchProducts, fetchCategories, fetchBrands, applyProductOverrides, clearApiCache } from '@/lib/api';
import { pickDiverseProducts } from '@/lib/utils';
import { SAMPLE_PRODUCTS, SAMPLE_CATEGORIES, SAMPLE_BRANDS } from '@/lib/data/sample-data';
import { Product, Category, Brand } from '@/types';

const getCat = (p: Product) =>
  (typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '').toLowerCase();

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
    () => allCatalog.filter((p) => p && getCat(p) === 'appliances'),
    [allCatalog]
  );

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

      {/* 7. FREQUENTLY ASKED QUESTIONS */}
      <FAQSection />
    </div>
  );
}
