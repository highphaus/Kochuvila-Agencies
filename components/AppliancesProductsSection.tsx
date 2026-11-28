'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, Zap, ShieldCheck, Wrench, CreditCard } from 'lucide-react';
import { Product } from '@/types';
import { SAMPLE_PRODUCTS } from '@/lib/data/sample-data';
import ProductCard from './ProductCard';

interface AppliancesProductsSectionProps {
  products?: Product[];
}

export default function AppliancesProductsSection({ products }: AppliancesProductsSectionProps) {
  const [activeSubcat, setActiveSubcat] = useState<
    'all' | 'refrigerators' | 'televisions' | 'washing-machines' | 'air-conditioners' | 'kitchen-appliances'
  >('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');

  // Fallback to sample appliance products if not supplied or empty
  const allAppliances = useMemo(() => {
    const list = products && products.length > 0 ? products : SAMPLE_PRODUCTS;
    const items = list.filter((p) => {
      if (!p) return false;
      const cat = typeof p.category === 'string' ? p.category : (p.category as any)?.slug || (p.category as any)?.name || '';
      return cat.toLowerCase() === 'appliances';
    });
    return [...items].sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.rating - a.rating);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = allAppliances;
    if (activeSubcat !== 'all') {
      list = list.filter((p) => {
        if (!p) return false;
        const sub = typeof p.subcategory === 'string' ? p.subcategory : (p.subcategory as any)?.slug || (p.subcategory as any)?.name || '';
        return sub.toLowerCase() === activeSubcat;
      });
    }
    if (selectedBrand !== 'all') {
      list = list.filter((p) => {
        if (!p || !p.brand) return false;
        return p.brand.toLowerCase() === selectedBrand.toLowerCase();
      });
    }
    return list.slice(0, 10);
  }, [allAppliances, activeSubcat, selectedBrand]);

  const displayList = filteredProducts.length > 0 ? filteredProducts : allAppliances.slice(0, 10);

  const majorBrands = ['all', 'LG', 'Samsung', 'IFB', 'Whirlpool', 'Bosch', 'Godrej'];

  return (
    <section className="py-12 sm:py-16 bg-[#F8FAFC] border-b border-[#E2EBF2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        
        {/* Header & Subcategory Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E2EBF2] mb-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-brand-lightBlueSoft text-brand-deepBlue border border-brand-lightBlue/60 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand-primary" />
              <span>Smart Home Appliances</span>
              <span className="w-1 h-1 rounded-full bg-brand-primary" />
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 lowercase">official warranty</span>
            </div>

            <h2 className="text-sm xs:text-base sm:text-2xl lg:text-3xl font-black text-black font-display uppercase tracking-tight whitespace-nowrap">
              Smart Home Appliances &amp; Electronics
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Energy-efficient 5-Star inverter refrigerators, 4K OLED Smart TVs, front-load washers, and split inverter air conditioners from LG, Samsung, IFB, Whirlpool, Bosch &amp; more.
            </p>
          </div>

          {/* Subcategory Filter Tabs with touch-friendly horizontal scroll */}
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-bold overflow-x-auto scrollbar-none pb-1 max-w-full flex-nowrap sm:flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSubcat('all')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'all'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              All Appliances
            </button>
            <button
              type="button"
              onClick={() => setActiveSubcat('refrigerators')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'refrigerators'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              Refrigerators
            </button>
            <button
              type="button"
              onClick={() => setActiveSubcat('televisions')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'televisions'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              4K Smart TVs
            </button>
            <button
              type="button"
              onClick={() => setActiveSubcat('washing-machines')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'washing-machines'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              Washing Machines
            </button>
            <button
              type="button"
              onClick={() => setActiveSubcat('air-conditioners')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'air-conditioners'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              Air Conditioners
            </button>
            <button
              type="button"
              onClick={() => setActiveSubcat('kitchen-appliances')}
              className={`px-3 sm:px-3.5 py-2 rounded-xl transition-all shrink-0 min-h-[38px] ${
                activeSubcat === 'kitchen-appliances'
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              Kitchen
            </button>
          </div>
        </div>

        {/* Brand Filter Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-4 mb-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 shrink-0 mr-1">
            Brand:
          </span>
          {majorBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setSelectedBrand(b)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedBrand === b
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {b === 'all' ? 'All Brands' : b}
            </button>
          ))}
        </div>

        {/* 5-Column Responsive Product Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-4.5">
          {displayList.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>

        {/* Authorized Dealer & Service Highlights Bar */}
        {/* Mobile: Horizontal auto-scrolling circular loop carousel */}
        <div className="block sm:hidden mt-6 pt-4 border-t border-slate-200 overflow-hidden relative -mx-4 px-4">
          <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

          <div className="animate-marquee-loop-fast flex items-center gap-2.5 select-none py-1">
            {[
              {
                icon: Zap,
                title: 'Inverter Tech',
                desc: 'Up to 50% power savings',
                bg: 'bg-amber-100',
                color: 'text-amber-700',
              },
              {
                icon: ShieldCheck,
                title: 'Official Warranty',
                desc: 'Authorized brand support',
                bg: 'bg-emerald-100',
                color: 'text-emerald-700',
              },
              {
                icon: Wrench,
                title: 'Free In-Home Demo',
                desc: 'Certified brand engineers',
                bg: 'bg-blue-100',
                color: 'text-blue-700',
              },
              {
                icon: CreditCard,
                title: '0% Paperless EMI',
                desc: '5-min instant approval',
                bg: 'bg-purple-100',
                color: 'text-purple-700',
              },
              // Duplicate items for continuous circular loop
              {
                icon: Zap,
                title: 'Inverter Tech',
                desc: 'Up to 50% power savings',
                bg: 'bg-amber-100',
                color: 'text-amber-700',
              },
              {
                icon: ShieldCheck,
                title: 'Official Warranty',
                desc: 'Authorized brand support',
                bg: 'bg-emerald-100',
                color: 'text-emerald-700',
              },
              {
                icon: Wrench,
                title: 'Free In-Home Demo',
                desc: 'Certified brand engineers',
                bg: 'bg-blue-100',
                color: 'text-blue-700',
              },
              {
                icon: CreditCard,
                title: '0% Paperless EMI',
                desc: '5-min instant approval',
                bg: 'bg-purple-100',
                color: 'text-purple-700',
              },
            ].map((h, i) => {
              const Icon = h.icon;
              return (
                <div
                  key={i}
                  className="w-[190px] shrink-0 flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${h.bg} ${h.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{h.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{h.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop / Tablet: Static 4-column grid */}
        <div className="hidden sm:grid sm:grid-cols-4 gap-3 sm:gap-4 mt-8 pt-6 border-t border-slate-200">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Inverter Tech</p>
              <p className="text-[11px] text-slate-500">Up to 50% power savings</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Official Warranty</p>
              <p className="text-[11px] text-slate-500">Authorized brand support</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">Free In-Home Demo</p>
              <p className="text-[11px] text-slate-500">Certified brand engineers</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">0% Paperless EMI</p>
              <p className="text-[11px] text-slate-500">5-min instant approval</p>
            </div>
          </div>
        </div>

        {/* View All Appliances CTA */}
        <div className="mt-8 flex flex-col items-center justify-center text-center">
          <Link
            href="/appliances"
            className="group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-full bg-[#0097F3] hover:bg-[#017ED0] text-white font-bold text-xs tracking-normal shadow-md shadow-[#0097F3]/20 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
          >
            <span>Explore Appliances</span>
            <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-all duration-200">
              <ArrowRight className="w-3 h-3 text-white" />
            </div>
          </Link>
        </div>

      </div>
    </section>
  );
}
