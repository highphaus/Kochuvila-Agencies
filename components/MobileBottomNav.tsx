'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Heart,
  Menu,
  ShoppingBag,
  User,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  Grid3X3,
  ChevronRight,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import { NAV_CATEGORIES } from '@/lib/data/nav-categories';
import AuthModal from './AuthModal';

const SORT_OPTIONS = [
  { id: 'popularity', label: 'Popularity' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'rating', label: 'Top Rated' },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<'all' | 'appliances' | 'furniture'>('all');
  const [selectedSort, setSelectedSort] = useState<string>('popularity');
  const [dealsOnly, setDealsOnly] = useState(false);

  const cartCount = useCartStore((state) => state.getItemCount());
  const wishlistCount = useWishlistStore((state) => state.getCount());
  const user = useAuthStore((state) => state.user);

  // Close menu drawer when route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Prevent background scroll when mobile menu drawer is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Hide on admin routes, checkout, or single product pages
  if (pathname.startsWith('/admin') || pathname.startsWith('/checkout') || pathname.startsWith('/product/')) {
    return null;
  }

  const handleApplyFilters = () => {
    const params = new URLSearchParams();
    if (selectedDept !== 'all') params.set('category', selectedDept);
    if (selectedSort && selectedSort !== 'popularity') params.set('sort', selectedSort);
    if (dealsOnly) params.set('isDeal', 'true');
    const qs = params.toString();
    setMenuOpen(false);
    router.push(qs ? `/products?${qs}` : '/products');
  };

  return (
    <>
      {/* Mobile Menu Drawer: Categories, Department Filter & Product Sorting */}
      {menuOpen && (
        <div
          id="mobile-menu-drawer"
          className="md:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex flex-col justify-end animate-fade-in"
        >
          <div
            className="flex-1"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />

          <div className="bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 max-h-[85vh] flex flex-col overflow-hidden safe-bottom">
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Menu className="w-4 h-4 text-slate-800" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Categories, Filter &amp; Sort
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="overflow-y-auto p-4 space-y-5 text-xs">
              {/* 1. Quick All-Products Shortcut */}
              <Link
                href="/products"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900 text-white font-bold shadow-xs"
              >
                <span className="flex items-center gap-2.5">
                  <Grid3X3 className="w-4 h-4" />
                  <span>Browse All Products</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </Link>

              {/* 2. Department Filter & Deal Toggle */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 font-black uppercase tracking-wider text-[11px] text-slate-700">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter Department</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'all', label: 'All Items' },
                    { id: 'appliances', label: 'Appliances' },
                    { id: 'furniture', label: 'Furniture' },
                  ].map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setSelectedDept(dept.id as any)}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                        selectedDept === dept.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {dept.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dealsOnly}
                    onChange={(e) => setDealsOnly(e.target.checked)}
                    className="w-4 h-4 rounded accent-slate-900"
                  />
                  <span className="font-semibold text-slate-800">Show Special Deals Only</span>
                </label>
              </div>

              {/* 3. Sort Products */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 font-black uppercase tracking-wider text-[11px] text-slate-700">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>Sort Products By</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedSort(opt.id)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                        selectedSort === opt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs cursor-pointer shadow-xs"
                >
                  Apply Filter &amp; Sort
                </button>
              </div>

              {/* 4. Categories Grid */}
              <div className="space-y-2.5">
                <p className="font-black uppercase tracking-wider text-[11px] text-slate-700">
                  Shop by Category
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {NAV_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.name}
                      href={cat.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-50 shrink-0 flex items-center justify-center">
                        <Image
                          src={cat.image}
                          alt={cat.name}
                          width={36}
                          height={36}
                          className={`w-full h-full ${
                            cat.fit === 'cover' ? 'object-cover' : 'object-contain p-1'
                          }`}
                        />
                      </div>
                      <span className="font-semibold text-slate-800 text-[11px] leading-tight line-clamp-2">
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* 5. Helpful Store Links */}
              <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-700 pb-2">
                <Link href="/track-order" onClick={() => setMenuOpen(false)} className="py-2 rounded-xl bg-slate-50 border border-slate-200">
                  Track Order
                </Link>
                <Link href="/about" onClick={() => setMenuOpen(false)} className="py-2 rounded-xl bg-slate-50 border border-slate-200">
                  Showrooms
                </Link>
                <Link href="/contact" onClick={() => setMenuOpen(false)} className="py-2 rounded-xl bg-slate-50 border border-slate-200">
                  Contact
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Mobile Bottom Bar (Neutral icons & labels — no blue toggle or active dot) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-1.5 px-3 shadow-lg safe-bottom">
        <nav aria-label="Mobile Bottom Navigation" className="flex items-center justify-around max-w-md mx-auto">
          {/* 1. Home */}
          <Link
            href="/"
            className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors"
          >
            <Home className="w-5 h-5 stroke-2" />
            <span className="text-[10px] mt-1 tracking-tight">Home</span>
          </Link>

          {/* 2. Wishlist */}
          <Link
            href="/wishlist"
            className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors relative"
          >
            <div className="relative">
              <Heart className="w-5 h-5 stroke-2" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 shadow-xs">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Wishlist</span>
          </Link>

          {/* 3. Menu (Categories, Filter & Sort) */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Open Menu"
            aria-expanded={menuOpen}
            className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5 stroke-2" />
            <span className="text-[10px] mt-1 tracking-tight">Menu</span>
          </button>

          {/* 4. Cart */}
          <Link
            href="/cart"
            className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors relative"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 stroke-2" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 bg-slate-900 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 shadow-xs">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Cart</span>
          </Link>

          {/* 5. Account / Sign In */}
          {user ? (
            <Link
              href="/account"
              className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors"
            >
              <div className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center text-[10px] font-black shadow-xs">
                {user.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <span className="text-[10px] mt-1 tracking-tight">Account</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex flex-col items-center justify-center min-w-[50px] py-1 px-1 rounded-xl text-slate-700 hover:text-slate-950 font-medium transition-colors cursor-pointer"
            >
              <User className="w-5 h-5 stroke-2" />
              <span className="text-[10px] mt-1 tracking-tight">Sign In</span>
            </button>
          )}
        </nav>
      </div>

      {/* Auth Modal triggered directly from bottom Sign In */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode="login"
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
}
