'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Category } from '@/types';
import { NAV_CATEGORIES } from '@/lib/data/nav-categories';

interface CategoryGridProps {
  categories?: Category[];
}

/**
 * Desktop/tablet visual category showcase rendered directly below the hero banner.
 * Smaller mobile devices use the compact scrollable bar inside Navbar.
 */
export default function CategoryGrid({ categories: _categories }: CategoryGridProps) {
  return (
    <section
      id="shop-by-category"
      aria-label="Shop by Category"
      className="hidden md:block py-4 lg:py-5 bg-white border-b border-[#E2EBF2] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-5 xl:grid-cols-10 gap-3">
          {NAV_CATEGORIES.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="group p-1.5 flex flex-col items-center text-center transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full overflow-hidden bg-[#F8FBFE] flex items-center justify-center mb-2">
                <Image
                  src={item.image}
                  alt={item.name}
                  width={80}
                  height={80}
                  priority
                  className={`w-full h-full ${
                    item.fit === 'cover'
                      ? 'object-cover object-center'
                      : 'object-contain p-2'
                  } group-hover:scale-105 transition-transform duration-300`}
                />
              </div>
              <span className="font-semibold text-[11px] lg:text-xs text-[#0F172A] group-hover:text-[#0097F3] transition-colors leading-snug line-clamp-2 min-h-[2em] flex items-center">
                {item.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
