'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface MobileSlide {
  id: string;
  alt: string;
  href: string;
  imageSrc: string;
}

const MOBILE_HERO_SLIDES: MobileSlide[] = [
  {
    id: 'slide-home-appliances',
    alt: 'Home Appliances — For a smarter, more comfortable home',
    href: '/appliances',
    imageSrc: '/banners/Laptop/HOME APPLIANCES FINAL.jpg',
  },
  {
    id: 'slide-furniture',
    alt: 'Furnitures — Everything your home needs',
    href: '/furniture',
    imageSrc: '/banners/Laptop/FURNITURE FINAL.jpg',
  },
  {
    id: 'slide-kitchen',
    alt: 'Kitchen Appliances — Smart Choices. Better Cooking.',
    href: '/appliances/kitchen-appliances',
    imageSrc: '/banners/Laptop/KITCHEN FINAL.jpg',
  },
  {
    id: 'slide-mattresses',
    alt: "Mattresses — Comfort and support for a better night's sleep",
    href: '/furniture/beds',
    imageSrc: '/banners/Laptop/MATTRESSES.jpg',
  },
  {
    id: 'slide-local-appliances',
    alt: 'Local Appliances — Everyday essentials for a well-organised home',
    href: '/appliances',
    imageSrc: '/banners/Laptop/LOCAL APPLIANCES FINAL.jpg',
  },
];

export default function MobileAmazonHero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  // Auto-rotate slides every 4.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % MOBILE_HERO_SLIDES.length);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 45) {
      setCurrentSlide((prev) => (prev + 1) % MOBILE_HERO_SLIDES.length);
    } else if (distance < -45) {
      setCurrentSlide((prev) => (prev - 1 + MOBILE_HERO_SLIDES.length) % MOBILE_HERO_SLIDES.length);
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div className="w-full bg-[#FAFBFD] pt-2 pb-1">
      {/* Clean 16:9 Mobile Banner Carousel without overlaid text */}
      <div className="px-2.5 sm:px-4">
        <div
          className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden select-none bg-[#EBF6FC] shadow-sm border border-slate-200/80"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {MOBILE_HERO_SLIDES.map((slide, index) => {
            const isActive = index === currentSlide;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <Link href={slide.href} className="block relative w-full h-full">
                  <Image
                    src={slide.imageSrc}
                    alt={slide.alt}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 640px) 95vw, 600px"
                    className="object-cover object-center select-none"
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
