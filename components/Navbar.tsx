'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  ShoppingCart,
  Heart,
  User,
  X,
  Package,
  LogOut,
  ChevronDown,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  Check,
  Plus,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import Logo from './Logo';
import SearchAutocomplete from './SearchAutocomplete';
import AuthModal from './AuthModal';

// Compact visual category strip displayed across mobile, tablet, and desktop
const NAV_CATEGORIES = [
  {
    name: 'Appliances',
    href: '/appliances',
    image: '/banners/Laptop/HOME APPLIANCES FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Furniture',
    href: '/furniture',
    image: '/banners/Laptop/FURNITURE FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Refrigerators',
    href: '/appliances/refrigerators',
    image: '/products/LG/Refrigerator/lg-side-by-side-black.avif',
    fit: 'contain' as const,
  },
  {
    name: 'Televisions',
    href: '/appliances/televisions',
    image: '/products/Samsung/Television/imgi_45_in-oled-s95h-qa55s95hxulxl-thumb-551462223.png',
    fit: 'contain' as const,
  },
  {
    name: 'Washing Machines',
    href: '/appliances/washing-machines',
    image: '/products/Samsung/Washing Machine/imgi_41_in-ww8400d-ww12db8b54gstl-thumb-543876715.png',
    fit: 'contain' as const,
  },
  {
    name: 'Air Conditioners',
    href: '/appliances/air-conditioners',
    image: '/banners/Laptop/HOME APPLIANCES FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Kitchen',
    href: '/appliances/kitchen-appliances',
    image: '/banners/Laptop/KITCHEN FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Sofas',
    href: '/furniture/sofas',
    image: '/banners/Laptop/FURNITURE FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Beds & Mattresses',
    href: '/furniture/beds',
    image: '/banners/Laptop/MATTRESSES.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Local Appliances',
    href: '/products',
    image: '/banners/Laptop/LOCAL APPLIANCES FINAL.jpg',
    fit: 'cover' as const,
  },
  {
    name: 'Brands',
    href: '/brands',
    image: '/Logo/kochuvila-logo.png',
    fit: 'contain' as const,
  },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const cartItemCount = useCartStore((state) => state.getItemCount());
  const wishlistCount = useWishlistStore((state) => state.getCount());
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const updateUser = useAuthStore((state) => state.updateUser);
  const token = useAuthStore((state) => state.token);

  // Delivery Address & Pincode State (Desktop Address Dropdown)
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [customPincode, setCustomPincode] = useState('695609');
  const [customCity, setCustomCity] = useState('Trivandrum');
  const [pincodeInput, setPincodeInput] = useState('');
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const [pincodeSuccess, setPincodeSuccess] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const addressDropdownRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Load custom pincode from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPin = localStorage.getItem('kochuvila_delivery_pincode');
      const savedCity = localStorage.getItem('kochuvila_delivery_city');
      if (savedPin) setCustomPincode(savedPin);
      if (savedCity) setCustomCity(savedCity);
    }
  }, []);

  // Compute addresses
  const userAddresses = user?.addresses || [];
  const defaultAddress = userAddresses.find((a) => a.isDefault) || userAddresses[0] || null;

  // Resolved display text
  const displayCity = defaultAddress?.city || customCity;
  const displayPincode = defaultAddress?.pincode || customPincode;
  const displayRecipient = defaultAddress?.fullName
    ? defaultAddress.fullName.split(' ')[0]
    : user?.name
    ? user.name.split(' ')[0]
    : null;

  // Resolve Kerala city by postal code
  function getKeralaCityFromPincode(pin: string): string {
    if (!pin || pin.length < 3) return 'Kerala';
    if (pin === '695609') return 'Trivandrum';
    const prefix = pin.substring(0, 3);
    switch (prefix) {
      case '695': return 'Trivandrum';
      case '691': return 'Kollam';
      case '689': return 'Pathanamthitta';
      case '688': return 'Alappuzha';
      case '686': return 'Kottayam';
      case '685': return 'Idukki';
      case '682':
      case '683': return 'Ernakulam';
      case '680': return 'Thrissur';
      case '678': return 'Palakkad';
      case '676':
      case '679': return 'Malappuram';
      case '673': return 'Kozhikode';
      case '670': return 'Kannur';
      case '671': return 'Kasaragod';
      default: return 'Kerala';
    }
  }

  // Handle manual pincode update
  const handleApplyPincode = (pinToApply?: string) => {
    const pin = (pinToApply || pincodeInput).trim();
    if (!/^\d{6}$/.test(pin)) {
      setPincodeError('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (!pin.startsWith('67') && !pin.startsWith('68') && !pin.startsWith('69')) {
      setPincodeError('We currently deliver only in Kerala (PIN 67xxxx - 69xxxx).');
      return;
    }
    const detectedCity = getKeralaCityFromPincode(pin);
    setCustomPincode(pin);
    setCustomCity(detectedCity);
    setPincodeError(null);
    setPincodeSuccess(`Delivery set to ${detectedCity} (${pin})`);
    if (typeof window !== 'undefined') {
      localStorage.setItem('kochuvila_delivery_pincode', pin);
      localStorage.setItem('kochuvila_delivery_city', detectedCity);
    }
    setTimeout(() => {
      setPincodeSuccess(null);
    }, 3000);
  };

  // Handle setting another saved address as default
  const handleSetDefaultAddress = async (addressId?: string) => {
    if (!addressId || !user) return;
    try {
      const updatedAddresses = userAddresses.map((a) => ({
        ...a,
        isDefault: a._id === addressId,
      }));
      updateUser({ addresses: updatedAddresses });
      if (token) {
        await fetch(`/api/auth/address/${addressId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isDefault: true, email: user.email }),
        });
      }
    } catch (err) {
      console.warn('Could not update default address:', err);
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (addressDropdownRef.current && !addressDropdownRef.current.contains(event.target as Node)) {
        setAddressDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      {/* 
      {/* 
        ========================================================================
        1. FLIPKART-STYLE MOBILE HEADER (For smaller devices):
        - Flipkart signature blue top bar with official Kochuvila logo
        - Integrated white search bar with clean autocomplete
        - Trivandrum showroom location strip
        - Flipkart's iconic circular category tray with real icons & labels
        ========================================================================
      */}
      <header className="block md:hidden bg-[#0097F3] shadow-md safe-top select-none relative z-40">
        {/* Top Brand Bar & Search Row */}
        <div className="px-3 pt-2.5 pb-2">
          <div className="flex items-center justify-between gap-3 mb-2">
            {/* Brand Title (Text only, no logo, no explore plus) */}
            <Link href="/" className="flex items-center group">
              <span className="font-extrabold text-white text-lg tracking-tight font-display leading-none">
                KOCHUVILA
              </span>
            </Link>

            {/* My Orders (Mobile top bar) */}
            <Link
              href="/account?tab=orders"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold border border-white/20 active:scale-95 transition-transform"
            >
              <Package className="w-3.5 h-3.5 text-amber-300" />
              <span>My Orders</span>
            </Link>
          </div>

          {/* Flipkart-style White Search Box */}
          <div className="relative">
            <SearchAutocomplete isMobile={true} />
          </div>
        </div>

        {/* Compact Kerala Location Strip */}
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#0086D9] text-white/95 text-[11px] font-medium border-t border-white/10">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">
              Deliver to {displayCity} {displayPincode}
            </span>
          </div>
        </div>
      </header>

      {/* 
        ========================================================================
        2. DESKTOP / TABLET HEADER (Hidden on mobile phones, shown on md+):
        - Always visible sticky enterprise mega-menu desktop navbar
        ========================================================================
      */}
      <header className="hidden md:block sticky top-0 z-50 bg-[#FDFDFD] shadow-2xs transition-all duration-200 border-b border-[#E2EBF2] safe-top w-full max-w-full">
        <div className="w-full px-3 md:px-4 lg:px-6 xl:px-10" ref={searchContainerRef}>
          <div className="flex items-center justify-between h-16 md:h-20 gap-2 lg:gap-4 xl:gap-6">
            {/* 1. Brand Logo & Delivery Location Selector */}
            <div className="flex items-center gap-1.5 lg:gap-3 xl:gap-5 flex-shrink-0">
              <Logo isLight={false} />

              {/* Delivery Address & Pincode Dropdown (Desktop / Larger Devices) */}
              <div className="relative" ref={addressDropdownRef}>
                <button
                  type="button"
                  onClick={() => setAddressDropdownOpen(!addressDropdownOpen)}
                  className="flex items-center gap-1.5 lg:gap-2 px-1.5 lg:px-2.5 py-1.5 rounded-xl hover:bg-[#EBF6FC] border border-transparent hover:border-[#BAE6FD] transition-all text-left cursor-pointer group focus:outline-hidden"
                  title="Choose Delivery Location"
                  aria-expanded={addressDropdownOpen}
                >
                  <div className="w-7 h-7 lg:w-8 lg:h-8 rounded-full bg-[#EBF6FC] text-[#0097F3] flex items-center justify-center shrink-0 group-hover:bg-[#0097F3] group-hover:text-white transition-colors shadow-2xs">
                    <MapPin className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                  </div>
                  <div className="flex flex-col text-left leading-tight">
                    <span className="text-[10px] lg:text-[11px] text-slate-500 font-medium truncate max-w-[85px] lg:max-w-[115px] xl:max-w-[130px]">
                      {displayRecipient ? `Deliver to ${displayRecipient}` : 'Deliver to'}
                    </span>
                    <span className="text-[11px] lg:text-xs font-bold text-slate-900 flex items-center gap-1">
                      <span className="truncate max-w-[90px] lg:max-w-[120px] xl:max-w-[140px]">
                        {displayCity} {displayPincode}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                          addressDropdownOpen ? 'rotate-180 text-[#0097F3]' : 'group-hover:text-slate-600'
                        }`}
                      />
                    </span>
                  </div>
                </button>

                {/* Dropdown Popover */}
                {addressDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-3.5 px-4 z-50 text-xs text-slate-800 animate-in fade-in duration-150">
                    {/* Dropdown Header */}
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-[#EBF6FC] text-[#0097F3] flex items-center justify-center">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-tight">Delivery Location</h4>
                          <p className="text-[10px] text-slate-500 leading-tight">Kerala Doorstep Delivery &amp; Showroom Dispatch</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAddressDropdownOpen(false)}
                        className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                        aria-label="Close"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Scenario 1: User Logged in with Default Address */}
                    {user && defaultAddress && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                            Default Address
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Default
                          </span>
                        </div>

                        <div className="bg-gradient-to-br from-[#F8FAFC] to-[#F1F5F9] rounded-xl p-3 border border-slate-200 relative group">
                          <p className="font-bold text-slate-900 text-xs flex items-center justify-between">
                            <span>{defaultAddress.fullName}</span>
                            <span className="text-[11px] font-medium text-slate-600">{defaultAddress.phone}</span>
                          </p>
                          <p className="text-slate-600 text-[11px] mt-1 leading-relaxed">
                            {defaultAddress.street}
                            {defaultAddress.landmark ? `, Near ${defaultAddress.landmark}` : ''}
                          </p>
                          <p className="text-slate-700 text-[11px] font-semibold mt-0.5">
                            {defaultAddress.city}, {defaultAddress.district}, {defaultAddress.state || 'Kerala'} –{' '}
                            <span className="text-[#0097F3] font-bold">{defaultAddress.pincode}</span>
                          </p>
                        </div>

                        {/* Other saved addresses if present */}
                        {userAddresses.length > 1 && (
                          <div className="mt-2.5 space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Other Saved Addresses ({userAddresses.length - 1})
                            </p>
                            {userAddresses
                              .filter((addr) => (addr._id || addr.street) !== (defaultAddress._id || defaultAddress.street))
                              .map((addr, idx) => (
                                <div
                                  key={addr._id || idx}
                                  className="p-2 rounded-lg bg-slate-50 hover:bg-[#EBF6FC] border border-slate-200/70 hover:border-[#BAE6FD] transition-all flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="font-bold text-slate-800 text-[11px] truncate">
                                      {addr.fullName} – {addr.city} ({addr.pincode})
                                    </p>
                                    <p className="text-[10px] text-slate-500 truncate">{addr.street}</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSetDefaultAddress(addr._id)}
                                    className="shrink-0 px-2 py-1 rounded-md bg-white hover:bg-[#0097F3] hover:text-white border border-slate-200 text-[#0097F3] text-[10px] font-bold transition-colors cursor-pointer"
                                  >
                                    Set Default
                                  </button>
                                </div>
                              ))}
                          </div>
                        )}

                        <div className="mt-3 flex items-center gap-2">
                          <Link
                            href="/account?tab=addresses"
                            onClick={() => setAddressDropdownOpen(false)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-white hover:bg-[#EBF6FC] text-[#0097F3] border border-[#0097F3]/40 text-center font-bold text-[11px] flex items-center justify-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Manage / Add Addresses</span>
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Scenario 2: User Logged in with NO addresses */}
                    {user && !defaultAddress && (
                      <div className="mb-3 p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-900">
                        <p className="font-bold text-xs">No address saved in your account</p>
                        <p className="text-[11px] text-amber-700 mt-0.5 leading-snug">
                          Add your delivery address to view exact delivery schedules &amp; enjoy faster checkout.
                        </p>
                        <Link
                          href="/account?tab=addresses"
                          onClick={() => setAddressDropdownOpen(false)}
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0097F3] hover:bg-[#0086D9] text-white text-[11px] font-bold shadow-xs transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Delivery Address</span>
                        </Link>
                      </div>
                    )}

                    {/* Scenario 3: Guest / Not Logged In */}
                    {!user && (
                      <div className="mb-3 p-3 bg-[#EBF6FC]/60 rounded-xl border border-[#BAE6FD] text-slate-800">
                        <p className="font-bold text-xs text-slate-900">Sign in to view your saved addresses</p>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          Access your saved Kerala addresses, fast showroom delivery slots, and order history.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setAddressDropdownOpen(false);
                            setAuthMode('login');
                            setAuthModalOpen(true);
                          }}
                          className="mt-2.5 w-full py-2 px-3 rounded-lg bg-[#0097F3] hover:bg-[#0086D9] text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>Sign In to See Addresses</span>
                        </button>
                      </div>
                    )}

                    {/* Pincode Updater / Kerala Delivery Checker (Available for everyone) */}
                    <div className="pt-2.5 border-t border-slate-100">
                      <label htmlFor="pincode-input" className="block text-[11px] font-bold text-slate-700 mb-1.5">
                        Check Kerala Pincode Delivery
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id="pincode-input"
                          type="text"
                          maxLength={6}
                          placeholder="Enter 6-digit PIN (e.g. 695609)"
                          value={pincodeInput}
                          onChange={(e) => {
                            setPincodeInput(e.target.value.replace(/\D/g, ''));
                            setPincodeError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleApplyPincode();
                            }
                          }}
                          className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#0097F3] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyPincode()}
                          className="px-3 py-1.5 bg-[#0097F3] hover:bg-[#0086D9] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>

                      {pincodeError && (
                        <p className="text-[10px] text-rose-600 font-semibold mt-1">{pincodeError}</p>
                      )}
                      {pincodeSuccess && (
                        <p className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>{pincodeSuccess}</span>
                        </p>
                      )}

                      {/* Quick Kerala Pincode presets */}
                      <div className="mt-2.5 flex items-center flex-wrap gap-1.5">
                        <span className="text-[10px] text-slate-500 font-medium mr-1">Quick Select:</span>
                        {[
                          { label: 'Trivandrum', pin: '695609' },
                          { label: 'Tvm City', pin: '695001' },
                          { label: 'Kollam', pin: '691001' },
                          { label: 'Ernakulam', pin: '682001' },
                        ].map((item) => (
                          <button
                            key={item.pin}
                            type="button"
                            onClick={() => {
                              setPincodeInput(item.pin);
                              handleApplyPincode(item.pin);
                            }}
                            className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                              displayPincode === item.pin
                                ? 'bg-[#EBF6FC] border-[#0097F3] text-[#0097F3] font-bold'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {item.label} ({item.pin})
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Desktop Search Input Bar */}
            <div className="flex-1 min-w-0 max-w-2xl mx-1 lg:mx-3 xl:mx-6">
              <SearchAutocomplete />
            </div>

            {/* 3. Action Icons: My Orders -> Wishlist -> Cart -> Profile */}
            <div className="flex items-center gap-1 lg:gap-2 xl:gap-3 flex-shrink-0">
              {/* My Orders Button */}
              <Link
                href="/account?tab=orders"
                className="flex items-center gap-1.5 px-2 lg:px-2.5 xl:px-3 py-2 rounded-xl text-slate-700 hover:text-[#0097F3] hover:bg-[#EBF6FC] border border-transparent hover:border-[#BAE6FD] transition-all text-xs font-bold active:scale-95 group"
                title="My Orders"
                aria-label="My Orders"
              >
                <Package className="w-4.5 h-4.5 text-[#0097F3] group-hover:scale-110 transition-transform shrink-0" />
                <span className="hidden xl:inline whitespace-nowrap">My Orders</span>
              </Link>

              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="p-2.5 rounded-full text-[#1E293B] hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-all relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95"
                title="My Wishlist"
                aria-label={`Wishlist with ${wishlistCount} items`}
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-[#0097F3] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Shopping Cart */}
              <Link
                href="/cart"
                className="p-2.5 rounded-full text-[#1E293B] hover:text-[#0097F3] hover:bg-[#EBF6FC] transition-all relative min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95"
                title="Shopping Cart"
                aria-label={`Shopping Cart with ${cartItemCount} items`}
              >
                <ShoppingCart className="w-5 h-5" />
                {cartItemCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-[#0097F3] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {cartItemCount}
                  </span>
                )}
              </Link>

              {/* Account / Profile / Sign In */}
              <div className="relative" ref={dropdownRef}>
                {user ? (
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-1.5 p-1 rounded-full hover:bg-[#EBF6FC] transition-colors min-w-[44px] min-h-[44px] justify-center active:scale-95"
                    title="Account Menu"
                    aria-label="Account Menu"
                    aria-expanded={userDropdownOpen}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#0097F3] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                      {user.name ? user.name[0].toUpperCase() : 'U'}
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-2.5 lg:px-3.5 xl:px-4 py-2 rounded-full text-slate-800 hover:text-[#0097F3] bg-slate-50 hover:bg-[#EBF6FC] border border-[#E2EBF2] transition-all text-xs font-bold shadow-2xs min-h-[44px] active:scale-95 whitespace-nowrap"
                    title="Sign In / Register"
                    aria-label="Sign In"
                  >
                    <User className="w-4 h-4 text-[#0097F3]" />
                    <span>Sign In</span>
                  </button>
                )}

                {/* Desktop User Dropdown Menu */}
                {user && userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-[#E2EBF2] py-2 z-50 text-xs animate-fade-in">
                    <div className="px-4 py-2 border-b border-[#E2EBF2]">
                      <p className="font-bold text-[#000000] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/account?tab=profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[#1E293B] hover:bg-[#EBF6FC] hover:text-[#0097F3] transition-colors"
                    >
                      <User className="w-4 h-4 text-[#0097F3]" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      href="/account?tab=orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[#1E293B] hover:bg-[#EBF6FC] hover:text-[#0097F3] transition-colors font-semibold"
                    >
                      <Package className="w-4 h-4 text-[#0097F3]" />
                      <span>My Orders</span>
                    </Link>
                    <Link
                      href="/account?tab=addresses"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[#1E293B] hover:bg-[#EBF6FC] hover:text-[#0097F3] transition-colors"
                    >
                      <MapPin className="w-4 h-4 text-[#0097F3]" />
                      <span>Saved Addresses</span>
                    </Link>
                    <Link
                      href="/wishlist"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[#1E293B] hover:bg-[#EBF6FC] hover:text-[#0097F3] transition-colors"
                    >
                      <Heart className="w-4 h-4 text-[#0097F3]" />
                      <span>My Wishlist ({wishlistCount})</span>
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-[#0097F3] font-semibold hover:bg-[#EBF6FC] transition-colors border-t border-[#E2EBF2]"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#0097F3]" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-rose-600 hover:bg-rose-50 text-left transition-colors border-t border-[#E2EBF2] cursor-pointer font-semibold"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Compact Visual Category Icon Bar (All Devices: Mobile, Tablet & Desktop) */}
      <nav
        aria-label="Product Categories"
        className="w-full max-w-full overflow-hidden bg-white border-b border-[#E2EBF2] select-none relative z-30"
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-1.5 overflow-x-auto scrollbar-none flex items-center justify-start lg:justify-center gap-3 sm:gap-5">
          {NAV_CATEGORIES.map((cat) => {
            const isSelected =
              pathname === cat.href || (cat.href !== '/' && pathname.startsWith(cat.href));
            return (
              <Link
                key={cat.name}
                href={cat.href}
                className="flex flex-col items-center gap-1 shrink-0 group active:scale-95 transition-transform"
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden flex items-center justify-center bg-[#F8FBFE] transition-all shadow-2xs border ${
                    isSelected
                      ? 'border-[#0097F3] ring-2 ring-[#0097F3]/25'
                      : 'border-slate-200 group-hover:border-[#0097F3]'
                  }`}
                >
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    width={40}
                    height={40}
                    className={`w-full h-full ${
                      cat.fit === 'cover' ? 'object-cover object-center' : 'object-contain p-1'
                    } group-hover:scale-105 transition-transform duration-200`}
                  />
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-semibold text-center leading-tight truncate max-w-[64px] sm:max-w-[76px] ${
                    isSelected ? 'text-[#0097F3]' : 'text-slate-700 group-hover:text-[#0097F3]'
                  }`}
                >
                  {cat.name}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authMode}
      />
    </>
  );
}
