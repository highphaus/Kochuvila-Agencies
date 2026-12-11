export const SITE_URL = 'https://www.kochuvilaagencies.com';
export const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const NOINDEX_ROBOTS = 'noindex, nofollow';

export interface SeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  indexable?: boolean;
  ogImage?: string;
}

export const DEFAULT_DESCRIPTION =
  'Discover genuine home appliances and handcrafted solid teakwood furniture in Kerala. Inverter ACs, 4K Smart TVs, double-door refrigerators, kitchen chimneys, washing machines, living sofas & dining sets with manufacturer warranty and doorstep delivery across Kerala.';

export const STATIC_ROUTE_SEO: Record<string, SeoConfig> = {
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
  '/appliances/refrigerators': {
    title: 'Refrigerators | Single, Double Door & Side-by-Side | Kochuvila Agencies',
    description:
      'Shop inverter double-door, single-door, and side-by-side refrigerators from LG, Samsung, Whirlpool, Haier, Godrej, and Panasonic in Kerala.',
    canonicalPath: '/appliances/refrigerators',
    indexable: true,
  },
  '/appliances/washing-machines': {
    title: 'Washing Machines | Front Load, Top Load & Semi-Automatic | Kochuvila Agencies',
    description:
      'Shop front-load, top-load, and semi-automatic washing machines from LG, Samsung, Whirlpool, Haier, Hyundai, Panasonic, Bosch, and IFB in Kerala.',
    canonicalPath: '/appliances/washing-machines',
    indexable: true,
  },
  '/appliances/televisions': {
    title: 'Smart TVs | 4K UHD, QLED & OLED Televisions | Kochuvila Agencies',
    description:
      'Explore 4K Ultra HD, QLED, OLED, and Google Smart TVs from Samsung, Sony, and LG with official Kerala installation and warranty.',
    canonicalPath: '/appliances/televisions',
    indexable: true,
  },
  '/appliances/air-conditioners': {
    title: 'Inverter Split Air Conditioners | 3-Star & 5-Star ACs | Kochuvila Agencies',
    description:
      'Buy 5-star and 3-star inverter split ACs from Daikin, LG, Voltas, and Blue Star with authorized warranty in Trivandrum, Kerala.',
    canonicalPath: '/appliances/air-conditioners',
    indexable: true,
  },
  '/appliances/kitchen-appliances': {
    title: 'Kitchen Appliances | Mixer Grinders, Microwaves & Chimneys | Kochuvila Agencies',
    description:
      'Shop mixer grinders, convection microwaves, induction cooktops, water heaters, and kitchen chimneys at Kochuvila Agencies Kerala.',
    canonicalPath: '/appliances/kitchen-appliances',
    indexable: true,
  },
  '/furniture': {
    title: 'Solid Teak & Home Furniture | Sofas, Beds & Dining | Kochuvila Agencies',
    description:
      'Explore handcrafted solid teakwood furniture, luxury living room sofas, dining tables, beds, and wardrobes in Trivandrum, Kerala.',
    canonicalPath: '/furniture',
    indexable: true,
  },
  '/furniture/sofas': {
    title: 'Living Room Sofas & Teakwood Lounge Sets | Kochuvila Agencies',
    description:
      'Browse solid teakwood sofas, L-shape sectionals, fabric 3-seaters, and recliners in Trivandrum, Kerala.',
    canonicalPath: '/furniture/sofas',
    indexable: true,
  },
  '/furniture/beds': {
    title: 'Beds & Orthopaedic Mattresses | King & Queen Teak Beds | Kochuvila Agencies',
    description:
      'Shop solid teakwood storage beds, king and queen beds, and orthopaedic mattresses at Kochuvila Agencies Kerala.',
    canonicalPath: '/furniture/beds',
    indexable: true,
  },
  '/furniture/dining': {
    title: 'Teakwood Dining Tables & Chair Sets | Kochuvila Agencies',
    description:
      'Discover 4-seater and 6-seater solid teakwood dining sets handcrafted for Kerala homes.',
    canonicalPath: '/furniture/dining',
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

export const NOINDEX_PREFIXES = [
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

export function normalizeCanonicalPath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function resolveRouteSeo(pathname: string): SeoConfig {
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
    const readableName = slug.replace(/-/g, ' ');
    return {
      title: `${readableName} | Kochuvila Agencies Kerala`,
      description: `Buy ${readableName} at Kochuvila Agencies Kerala with official manufacturer warranty and doorstep delivery.`,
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
