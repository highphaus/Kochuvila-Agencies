'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import ProductCard from './ProductCard';

interface DepartmentShowcaseSectionProps {
  id?: string;
  title: string;
  subtitle: string;
  products: Product[];
  ctaLabel: string;
  ctaHref: string;
  bgClass?: string;
}

/**
 * Reusable 5-column product showcase section for Homepage departments
 * (e.g., Kitchen Appliances & Local Appliances).
 */
export default function DepartmentShowcaseSection({
  id,
  title,
  subtitle,
  products,
  ctaLabel,
  ctaHref,
  bgClass = 'bg-[#FDFDFD]',
}: DepartmentShowcaseSectionProps) {
  if (!products || products.length === 0) return null;

  return (
    <section id={id} className={`py-12 sm:py-16 ${bgClass} border-b border-[#E2EBF2]`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="pb-5 border-b border-[#E2EBF2] mb-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-base xs:text-lg sm:text-2xl lg:text-3xl font-black text-black font-display uppercase tracking-tight">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              {subtitle}
            </p>
          </div>
        </div>

        {/* 5-Column Responsive Product Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-4.5">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>

        {/* Explore CTA */}
        <div className="mt-8 flex flex-col items-center justify-center text-center">
          <Link
            href={ctaHref}
            className="group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-full bg-[#0097F3] hover:bg-[#017ED0] text-white font-bold text-xs tracking-normal shadow-md shadow-[#0097F3]/20 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-all duration-200">
              <ArrowRight className="w-3 h-3 text-white" />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
