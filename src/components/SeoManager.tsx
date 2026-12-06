import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_URL = 'https://www.kochuvilaagencies.com';
const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  indexable?: boolean;
  ogImage?: string;
}

const DEFAULT_DESCRIPTION =
  'Discover genuine home appliances and handcrafted solid teakwood furniture in Kerala. Inverter ACs, 4K Smart TVs, double-door refrigerators, kitchen chimneys, washing machines, living sofas & dining sets with manufacturer warranty and doorstep delivery across Kerala.';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string | null): void {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  const link = document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  document.head.appendChild(link);
}

export function normalizeCanonicalPath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

/** Updates document title, canonical link, Open Graph, Twitter, and robots meta tags. */
export function applySeoMetadata(config: SeoConfig): void {
  const indexable = config.indexable !== false;
  const canonicalUrl =
    indexable && config.canonicalPath !== undefined
      ? `${SITE_URL}${normalizeCanonicalPath(config.canonicalPath)}`
      : null;

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', indexable ? DEFAULT_ROBOTS : NOINDEX_ROBOTS);

  setCanonicalLink(canonicalUrl);

  const publicUrl = canonicalUrl || SITE_URL;
  upsertMeta('property', 'og:url', publicUrl);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('name', 'twitter:url', publicUrl);
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);

  if (config.ogImage) {
    const absImage = config.ogImage.startsWith('http')
      ? config.ogImage
      : `${SITE_URL}${config.ogImage.startsWith('/') ? '' : '/'}${config.ogImage}`;
    upsertMeta('property', 'og:image', absImage);
    upsertMeta('property', 'og:image:secure_url', absImage);
    upsertMeta('name', 'twitter:image', absImage);
  }
}

const STATIC_ROUTE_SEO: Record<string, SeoConfig> = {
  '/': {
    title: 'Kochuvila Agencies | Premium Home Appliances & Solid Teak Furniture Kerala',
    description: DEFAULT_DESCRIPTION,
    canonicalPath: '/',
    indexable: true,
    ogImage: `${SITE_URL}/og-image.jpg`,
  },
  '/products': {
    title: 'All Products | Home Appliances & Furniture | Kochuvila Agencies',
    description:
      'Browse all genuine home appliances and solid teakwood furniture at Kochuvila Agencies Kerala. Authorized dealer warranty and doorstep delivery.',
    canonicalPath: '/products',
    indexable: true,
  },
  '/shop': {
    title: 'All Products | Home Appliances & Furniture | Kochuvila Agencies',
    description:
      'Browse all genuine home appliances and solid teakwood furniture at Kochuvila Agencies Kerala. Authorized dealer warranty and doorstep delivery.',
    canonicalPath: '/products',
    indexable: true,
  },
  '/appliances': {
    title: 'Home Appliances | Refrigerators, TVs, Washing Machines & ACs | Kochuvila Agencies',
    description:
      'Shop inverter refrigerators, 4K Smart TVs, washing machines, split ACs, and kitchen appliances from LG, Samsung, Whirlpool, Haier, Godrej, and Panasonic.',
    canonicalPath: '/appliances',
    indexable: true,
  },
  '/furniture': {
    title: 'Solid Teak & Home Furniture | Sofas, Beds & Dining | Kochuvila Agencies',
    description:
      'Explore handcrafted solid teakwood furniture, luxury living room sofas, dining tables, beds, and wardrobes in Trivandrum, Kerala.',
    canonicalPath: '/furniture',
    indexable: true,
  },
  '/about': {
    title: 'About Kochuvila Agencies | Trusted Since 1993 | Trivandrum, Kerala',
    description:
      'Trusted home appliances and solid wood furniture retailer in Pangode & Kallara, Trivandrum since 1993 with genuine warranties and local support.',
    canonicalPath: '/about',
    indexable: true,
  },
  '/brands': {
    title: 'Authorized Brand Partners | Kochuvila Agencies Kerala',
    description:
      'Authorized Tier-1 retail partner for LG, Samsung, Whirlpool, Godrej, Haier, Panasonic, Hyundai, Bosch, IFB, Sony, and Nilkamal in Kerala.',
    canonicalPath: '/brands',
    indexable: true,
  },
  '/contact': {
    title: 'Contact Us & Showrooms | Pangode & Kallara | Kochuvila Agencies',
    description:
      'Visit Kochuvila Agencies showrooms in Pangode & Kallara, Trivandrum, or call +91 97451 11141 for home appliances and furniture enquiries.',
    canonicalPath: '/contact',
    indexable: true,
  },
  '/track-order': {
    title: 'Track Your Order | Kochuvila Agencies',
    description:
      'Track your Kochuvila Agencies order and doorstep delivery status from our Trivandrum showroom.',
    canonicalPath: '/track-order',
    indexable: true,
  },
  '/shipping-policy': {
    title: 'Shipping & Delivery Policy | Kochuvila Agencies',
    description:
      'Doorstep delivery timelines, white-glove handling, and installation support across Kerala from Kochuvila Agencies.',
    canonicalPath: '/shipping-policy',
    indexable: true,
  },
  '/return-policy': {
    title: 'Returns & Exchange Policy | Kochuvila Agencies',
    description:
      '7-day defect replacement policy and official manufacturer warranty support at Kochuvila Agencies.',
    canonicalPath: '/return-policy',
    indexable: true,
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Kochuvila Agencies',
    description:
      'Learn how Kochuvila Agencies protects your customer contact, delivery, and payment information.',
    canonicalPath: '/privacy-policy',
    indexable: true,
  },
  '/terms': {
    title: 'Terms & Conditions | Kochuvila Agencies',
    description:
      'Standard terms, GST billing, pricing, and warranty conditions for Kochuvila Agencies.',
    canonicalPath: '/terms',
    indexable: true,
  },
  '/faq': {
    title: 'Frequently Asked Questions | Kochuvila Agencies',
    description:
      'Answers about genuine brand warranties, appliance installation, Cash on Delivery, and showroom support at Kochuvila Agencies.',
    canonicalPath: '/faq',
    indexable: true,
  },
};

const NOINDEX_PREFIXES = [
  '/admin',
  '/account',
  '/orders',
  '/my-orders',
  '/cart',
  '/checkout',
  '/order-success',
  '/wishlist',
  '/compare',
  '/login',
  '/register',
  '/signup',
];

function resolveRouteSeo(pathname: string): SeoConfig | null {
  const normalized = normalizeCanonicalPath(pathname);

  if (STATIC_ROUTE_SEO[normalized]) {
    return STATIC_ROUTE_SEO[normalized];
  }

  if (normalized.startsWith('/appliances/')) {
    const subLabel = normalized.replace('/appliances/', '').replace(/-/g, ' ');
    return {
      title: `${subLabel} | Home Appliances | Kochuvila Agencies`,
      description: `Shop ${subLabel} with official manufacturer warranty and doorstep delivery across Kerala at Kochuvila Agencies.`,
      canonicalPath: normalized,
      indexable: true,
    };
  }

  if (normalized.startsWith('/furniture/')) {
    const subLabel = normalized.replace('/furniture/', '').replace(/-/g, ' ');
    return {
      title: `${subLabel} | Furniture | Kochuvila Agencies`,
      description: `Shop ${subLabel} handcrafted furniture with doorstep delivery across Kerala at Kochuvila Agencies.`,
      canonicalPath: normalized,
      indexable: true,
    };
  }

  if (normalized.startsWith('/product/')) {
    const slug = normalized.slice('/product/'.length);
    if (!slug) {
      return {
        title: 'Product Not Found | Kochuvila Agencies',
        description: DEFAULT_DESCRIPTION,
        indexable: false,
      };
    }
    return {
      title: 'Product Details | Kochuvila Agencies Kerala',
      description: DEFAULT_DESCRIPTION,
      canonicalPath: `/product/${slug}`,
      indexable: true,
    };
  }

  if (NOINDEX_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return {
      title: 'Kochuvila Agencies',
      description: DEFAULT_DESCRIPTION,
      indexable: false,
    };
  }

  return {
    title: 'Page Not Found | Kochuvila Agencies',
    description: DEFAULT_DESCRIPTION,
    indexable: false,
  };
}

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = resolveRouteSeo(pathname);
    if (seo) {
      applySeoMetadata(seo);
    }
  }, [pathname]);

  return null;
}
