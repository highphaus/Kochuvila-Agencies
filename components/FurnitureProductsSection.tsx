'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import { SAMPLE_PRODUCTS } from '@/lib/data/sample-data';
import { pickDiverseProducts } from '@/lib/utils';
import ProductCard from './ProductCard';

interface FurnitureProductsSectionProps {
  products?: Product[];
  excludeIds?: Set<string>;
}

export default function FurnitureProductsSection({ products, excludeIds }: FurnitureProductsSectionProps) {
  // Fallback to sample furniture products if not supplied or empty
  const allFurniture = useMemo(() => {
    const list = products && products.length > 0 ? products : SAMPLE_PRODUCTS;
    const items = list.filter((p) => {
      if (!p) return false;
      const cat = typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '';
      return cat.toLowerCase() === 'furniture';
    });
    return [...items].sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.rating - a.rating);
  }, [products]);

  const displayList = useMemo(
    () => pickDiverseProducts(allFurniture, 5, excludeIds),
    [allFurniture, excludeIds]
  );

  return (
    <section className="py-12 sm:py-16 bg-[#FDFDFD] border-b border-[#E2EBF2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        
        {/* Section Header */}
        <div className="pb-5 border-b border-[#E2EBF2] mb-8">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-base xs:text-lg sm:text-2xl lg:text-3xl font-black text-black font-display uppercase tracking-tight whitespace-nowrap">
              Handcrafted Home Furniture
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Premium handcrafted living room sofas, hydraulic storage beds, dining suites, and orthopaedic mattresses built to last for generations.
            </p>
          </div>
        </div>

        {/* 5-Column Responsive Product Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-4.5">
          {displayList.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>

        {/* View All Furniture CTA */}
        <div className="mt-8 flex flex-col items-center justify-center text-center">
          <Link
            href="/furniture"
            className="group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-full bg-[#0097F3] hover:bg-[#017ED0] text-white font-bold text-xs tracking-normal shadow-md shadow-[#0097F3]/20 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
          >
            <span>Explore Furniture</span>
            <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-all duration-200">
              <ArrowRight className="w-3 h-3 text-white" />
            </div>
          </Link>
        </div>

      </div>
    </section>
  );
}
