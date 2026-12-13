import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN').format(amount);
}

export function calculateEMI(price: number, months: number = 6): number {
  // Approximate standard 13% annual interest or no-cost calculation
  const monthly = Math.round(price / months);
  return monthly;
}

export function generateWhatsAppEnquiryLink(product: {
  name: string;
  price: number;
  slug: string;
  sku?: string;
}): string {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919745111141';
  const origin =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? window.location.origin
      : 'https://www.kochuvilaagencies.com';
  const url = `${origin}/product/${product.slug}`;
  
  const text = `Hello Kochuvila Agencies,\n\nI am interested in:\n*${product.name}*\nPrice: ${formatINR(product.price)}${product.sku ? `\nSKU: ${product.sku}` : ''}\n\nProduct Link: ${url}\n\nPlease let me know the availability, current offers, and delivery details.`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function generateGeneralWhatsAppLink(): string {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919745111141';
  const text = `Hello Kochuvila Agencies, I would like to inquire about appliances and furniture available at your showroom.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/**
 * Picks a diverse, non-repetitive list of products by round-robin across
 * subcategories while avoiding duplicate IDs or same-model color variants.
 */
export function pickDiverseProducts<
  T extends { _id: string; name: string; subcategory?: unknown; category?: unknown }
>(items: T[], limit: number, excludeIds?: Set<string>): T[] {
  const getKey = (val: unknown) =>
    typeof val === 'string'
      ? val.toLowerCase()
      : ((val as any)?.slug || (val as any)?.name || 'other').toLowerCase();

  const normalizeSeries = (name: string) =>
    name
      .toLowerCase()
      .replace(/\([^)]*\)/g, '')
      .replace(/\b(wa\d+[a-z0-9]*|ww\d+[a-z0-9]*|ua\d+[a-z0-9]*|qa\d+[a-z0-9]*)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 42);

  const buckets = new Map<string, T[]>();
  const seenIds = new Set<string>();
  const seenSeries = new Set<string>();

  for (const item of items) {
    if (!item || seenIds.has(item._id) || excludeIds?.has(item._id)) continue;
    const sub = getKey(item.subcategory || item.category);
    if (!buckets.has(sub)) buckets.set(sub, []);
    buckets.get(sub)!.push(item);
    seenIds.add(item._id);
  }

  const picked: T[] = [];
  const bucketLists = Array.from(buckets.values());
  let addedInRound = true;
  while (picked.length < limit && addedInRound) {
    addedInRound = false;
    for (const list of bucketLists) {
      while (list.length > 0) {
        const candidate = list.shift()!;
        const seriesKey = normalizeSeries(candidate.name);
        if (!seenSeries.has(seriesKey)) {
          seenSeries.add(seriesKey);
          picked.push(candidate);
          addedInRound = true;
          break;
        }
      }
      if (picked.length >= limit) break;
    }
  }

  if (picked.length < limit) {
    for (const item of items) {
      if (picked.length >= limit) break;
      if (!item || excludeIds?.has(item._id) || picked.some((p) => p._id === item._id)) continue;
      picked.push(item);
    }
  }

  return picked;
}
