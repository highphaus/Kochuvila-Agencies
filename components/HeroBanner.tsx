'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroSlide {
  id: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'home-appliances',
    imageSrc: '/banners/HOME APPLIANCES FINAL.jpg',
    imageAlt: 'Home Appliances — For a smarter, more comfortable home',
    href: '/appliances',
  },
  {
    id: 'furniture',
    imageSrc: '/banners/FURNITURE FINAL.jpg',
    imageAlt: 'Furnitures — Everything your home needs',
    href: '/furniture',
  },
  {
    id: 'kitchen-appliances',
    imageSrc: '/banners/KITCHEN FINAL.jpg',
    imageAlt: 'Kitchen Appliances — Smart Choices. Better Cooking.',
    href: '/appliances/kitchen-appliances',
  },
  {
    id: 'mattresses',
    imageSrc: '/banners/KITCHEN FINAL-1.jpg',
    imageAlt: "Mattresses — Comfort and support for a better night's sleep",
    href: '/furniture/beds',
  },
  {
    id: 'local-appliances',
    imageSrc: '/banners/LOCAL APPLIANCES FINAL.jpg',
    imageAlt: 'Local Appliances — Everyday essentials for a well-organised home',
    href: '/appliances',
  },
];

// Extended slides for seamless infinite loop (clones at boundaries)
const EXTENDED_SLIDES = [
  { ...HERO_SLIDES[HERO_SLIDES.length - 1], uniqueKey: 'loop-clone-last' },
  ...HERO_SLIDES.map((s) => ({ ...s, uniqueKey: s.id })),
  { ...HERO_SLIDES[0], uniqueKey: 'loop-clone-first' },
];

export default function HeroBanner() {
  const [currentIndex, setCurrentIndex] = React.useState(1); // Start at real first slide (index 1)
  const [isTransitioning, setIsTransitioning] = React.useState(true);
  const [touchStart, setTouchStart] = React.useState<number | null>(null);
  const [touchEnd, setTouchEnd] = React.useState<number | null>(null);

  const minSwipeDistance = 50;

  const nextSlide = React.useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  }, []);

  const prevSlide = React.useCallback(() => {
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev - 1);
  }, []);

  // Continuous auto-scroll loop every 4.5 seconds for main hero
  React.useEffect(() => {
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev + 1);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Re-enable smooth transition right after an instant jump
  React.useEffect(() => {
    if (!isTransitioning) {
      const raf = requestAnimationFrame(() => {
        setIsTransitioning(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isTransitioning]);

  const handleTransitionEnd = () => {
    // If reached the cloned first slide at the end, snap back instantly to real first slide
    if (currentIndex >= EXTENDED_SLIDES.length - 1) {
      setIsTransitioning(false);
      setCurrentIndex(1);
    }
    // If reached the cloned last slide at the start, snap back instantly to real last slide
    else if (currentIndex <= 0) {
      setIsTransitioning(false);
      setCurrentIndex(EXTENDED_SLIDES.length - 2);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > minSwipeDistance) {
      nextSlide();
    } else if (distance < -minSwipeDistance) {
      prevSlide();
    }
  };

  return (
    <section className="block w-full bg-[#FDFDFD] border-b border-[#E2EBF2] select-none">
      {/*
        Main Hero Carousel Canvas:
        - Visible on all devices (16:9 full-width on mobile/tablet, single-screen fit on desktop)
        - Pure full-bleed image banners without overlaid text or dots
        - Continuous infinite loop auto-scrolling with smooth forward slide animation
        - Left & Right navigation controls + touch swipe
      */}
      <div
        id="hero-section-viewport"
        className="relative w-full aspect-[16/9] md:aspect-auto md:h-[min(calc(100dvh-5rem-1px),62vw)] overflow-hidden bg-[#EBF6FC]"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Horizontal Sliding Track with Seamless Infinite Loop */}
        <div
          className={`flex h-full w-full ${
            isTransitioning ? 'transition-transform duration-700 ease-out will-change-transform' : ''
          }`}
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {EXTENDED_SLIDES.map((slide, index) => (
            <Link
              key={slide.uniqueKey}
              href={slide.href}
              aria-label={slide.imageAlt}
              className="relative w-full flex-shrink-0 h-full block cursor-pointer"
            >
              <Image
                src={slide.imageSrc}
                alt={slide.imageAlt}
                fill
                priority={index <= 1}
                quality={100}
                sizes="100vw"
                className="object-cover object-center select-none"
              />
            </Link>
          ))}
        </div>

        {/* Carousel Arrow Controls */}
        <button
          onClick={prevSlide}
          aria-label="Previous Slide"
          className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-white/80 hover:bg-white text-slate-800 hover:text-[#0097F3] border border-white/60 shadow-lg flex items-center justify-center backdrop-blur-sm transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          onClick={nextSlide}
          aria-label="Next Slide"
          className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-white/80 hover:bg-white text-slate-800 hover:text-[#0097F3] border border-white/60 shadow-lg flex items-center justify-center backdrop-blur-sm transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>
    </section>
  );
}
