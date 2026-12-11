import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SITE_URL,
  DEFAULT_ROBOTS,
  NOINDEX_ROBOTS,
  SeoConfig,
  normalizeCanonicalPath,
  resolveRouteSeo,
} from '@/src/seo/routes';

export { SITE_URL, normalizeCanonicalPath };
export type { SeoConfig };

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

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = resolveRouteSeo(pathname);
    applySeoMetadata(seo);
  }, [pathname]);

  return null;
}
