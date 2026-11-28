'use client';

import React, { useState, useEffect } from 'react';
import HeroBanner from '@/components/HeroBanner';
import MobileAmazonHero from '@/components/MobileAmazonHero';
import FeaturedProductsSection from '@/components/FeaturedProductsSection';
import PromoBanners from '@/components/PromoBanners';
import BrandShowcase from '@/components/BrandShowcase';
import FurnitureProductsSection from '@/components/FurnitureProductsSection';
import AppliancesProductsSection from '@/components/AppliancesProductsSection';
import FAQSection from '@/components/FAQSection';
import { fetchProducts, fetchCategories, fetchBrands, applyProductOverrides, clearApiCache } from '@/lib/api';
import { SAMPLE_PRODUCTS, SAMPLE_CATEGORIES, SAMPLE_BRANDS } from '@/lib/data/sample-data';
import { Product, Category, Brand } from '@/types';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>(() =>
    applyProductOverrides(SAMPLE_PRODUCTS).filter((p) => p && p.isFeatured).slice(0, 10)
  );
  const [furnitureProducts, setFurnitureProducts] = useState<Product[]>(() =>
    applyProductOverrides(SAMPLE_PRODUCTS).filter((p) => {
      if (!p) return false;
      const cat = typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '';
      return cat.toLowerCase() === 'furniture';
    })
  );
  const [appliancesProducts, setAppliancesProducts] = useState<Product[]>(() =>
    applyProductOverrides(SAMPLE_PRODUCTS).filter((p) => {
      if (!p) return false;
      const cat = typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '';
      return cat.toLowerCase() === 'appliances';
    })
  );
  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(SAMPLE_BRANDS);

  const loadData = (isMounted: () => boolean) => {
    Promise.all([
      fetchProducts({ isFeatured: true, limit: 12 }),
      fetchProducts({ category: 'furniture', limit: 20 }),
      fetchProducts({ category: 'appliances', limit: 20 }),
      fetchCategories(),
      fetchBrands(),
    ])
      .then(([featuredData, furnData, appData, catData, brandData]) => {
        if (!isMounted()) return;
        if (featuredData?.products?.length) setFeaturedProducts(featuredData.products);
        if (furnData?.products?.length) setFurnitureProducts(furnData.products);
        if (appData?.products?.length) setAppliancesProducts(appData.products);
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
      {/* 1. HERO SECTION (Desktop Only Carousel + Trust Bar) */}
      <HeroBanner />

      {/* FLIPKART-STYLE FRAMED HERO CAROUSEL (Smaller Devices Only) */}
      <div className="block md:hidden">
        <MobileAmazonHero />
      </div>

      {/* 2. FEATURED PRODUCTS (Best Sellers, New Arrivals, Top Rated) */}
      <FeaturedProductsSection products={featuredProducts} />

      {/* 3. PROMOTIONAL EDITORIAL BANNERS (Comfort for Every Corner & Trusted Home Appliances) */}
      <PromoBanners />

      {/* 4. BRAND PARTNERS (Authorized dealer showcase) */}
      <div className="bg-[#FDFDFD]">
        <BrandShowcase brands={brands} />
      </div>

      {/* 5. HANDCRAFTED SOLID TEAK & HOME FURNITURE SECTION */}
      <FurnitureProductsSection products={furnitureProducts} />

      {/* 6. SMART HOME APPLIANCES & ELECTRONICS SECTION */}
      <AppliancesProductsSection products={appliancesProducts} />

      {/* 7. FREQUENTLY ASKED QUESTIONS */}
      <FAQSection />
    </div>
  );
}
