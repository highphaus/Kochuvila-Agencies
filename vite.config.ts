import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath } from 'url';
import {
  SITE_URL,
  DEFAULT_ROBOTS,
  NOINDEX_ROBOTS,
  STATIC_ROUTE_SEO,
  NOINDEX_PREFIXES,
  normalizeCanonicalPath,
  resolveRouteSeo,
  SeoConfig,
} from './src/seo/routes.ts';
import {
  SAMPLE_PRODUCTS,
  SAMPLE_CATEGORIES,
  SAMPLE_BRANDS,
} from './lib/data/sample-data.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildRouteHtml(baseHtml: string, seo: SeoConfig): string {
  const indexable = seo.indexable !== false;
  const canonicalUrl =
    indexable && seo.canonicalPath !== undefined
      ? `${SITE_URL}${normalizeCanonicalPath(seo.canonicalPath)}`
      : null;
  const publicUrl = canonicalUrl || SITE_URL;
  const robotsValue = indexable ? DEFAULT_ROBOTS : NOINDEX_ROBOTS;
  const escapedTitle = escapeHtml(seo.title);
  const escapedDesc = escapeHtml(seo.description);
  const escapedUrl = escapeHtml(publicUrl);

  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
    `<meta name="robots" content="${robotsValue}" />`
  );

  if (canonicalUrl) {
    html = html.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    );
  } else {
    html = html.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i, '');
  }

  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:url" content="${escapedUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/>/i,
    `<meta name="twitter:url" content="${escapedUrl}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
    `<meta name="twitter:title" content="${escapedTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escapedDesc}" />`
  );

  return html;
}

/** Emits pre-rendered per-route HTML shells with accurate canonical, title, OG, and robots tags. */
function seoPrerenderPlugin(): Plugin {
  return {
    name: 'kochuvila-seo-prerender',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const baseHtml = fs.readFileSync(indexPath, 'utf-8');
      const routeMap = new Map<string, SeoConfig>();

      for (const [routePath, config] of Object.entries(STATIC_ROUTE_SEO)) {
        if (routePath !== '/') {
          routeMap.set(routePath, config);
        }
      }

      for (const prefix of NOINDEX_PREFIXES) {
        routeMap.set(prefix, resolveRouteSeo(prefix));
      }

      const productBySlug = new Map(SAMPLE_PRODUCTS.map((p) => [p.slug, p]));
      const sitemapPath = path.resolve(__dirname, 'public/sitemap.xml');
      const productSlugs = new Set<string>(SAMPLE_PRODUCTS.map((p) => p.slug));

      if (fs.existsSync(sitemapPath)) {
        const sitemapXml = fs.readFileSync(sitemapPath, 'utf-8');
        const locRegex = /<loc>https:\/\/www\.kochuvilaagencies\.com\/product\/([^<]+)<\/loc>/g;
        let match: RegExpExecArray | null;
        while ((match = locRegex.exec(sitemapXml)) !== null) {
          if (match[1]) productSlugs.add(match[1].trim());
        }
      }

      productSlugs.forEach((slug) => {
        const prod = productBySlug.get(slug);
        if (prod) {
          const desc = prod.description
            ? `${prod.brand} - ${prod.description.slice(0, 150)}`
            : `Buy ${prod.name} at Kochuvila Agencies Kerala with official manufacturer warranty.`;
          routeMap.set(`/product/${slug}`, {
            title: `${prod.name} | Kochuvila Agencies Kerala`,
            description: desc,
            canonicalPath: `/product/${slug}`,
            indexable: prod.isPublished !== false,
          });
        } else {
          routeMap.set(`/product/${slug}`, resolveRouteSeo(`/product/${slug}`));
        }
      });

      routeMap.forEach((seoConfig, routePath) => {
        const relPath = routePath.replace(/^\/+/, '');
        if (!relPath) return;
        const targetHtmlPath = path.join(distDir, `${relPath}.html`);
        fs.mkdirSync(path.dirname(targetHtmlPath), { recursive: true });
        fs.writeFileSync(targetHtmlPath, buildRouteHtml(baseHtml, seoConfig), 'utf-8');
      });

      console.log(`[seo-prerender] Generated ${routeMap.size} route HTML files with canonical metadata.`);
    },
  };
}

function getRelSlug(val: unknown): string {
  if (typeof val === 'string') return val.toLowerCase();
  if (val && typeof val === 'object') {
    const obj = val as { slug?: string; name?: string };
    return (obj.slug || obj.name || '').toLowerCase();
  }
  return '';
}

function filterSampleProductsForDev(urlObj: URL) {
  const sp = urlObj.searchParams;
  const category = sp.get('category')?.toLowerCase();
  const subcategory = sp.get('subcategory')?.toLowerCase();
  const brand = sp.get('brand')?.toLowerCase();
  const search = sp.get('search')?.toLowerCase().trim();
  const minPrice = sp.get('minPrice') ? Number(sp.get('minPrice')) : undefined;
  const maxPrice = sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined;
  const rating = sp.get('rating') ? Number(sp.get('rating')) : undefined;
  const isFeatured = sp.get('isFeatured');
  const isDeal = sp.get('isDeal');
  const sort = sp.get('sort') || 'popularity';
  const page = Math.max(1, Number(sp.get('page') || 1));
  const limit = Math.max(1, Number(sp.get('limit') || 20));

  let filtered = SAMPLE_PRODUCTS.filter((p) => {
    if (p.isPublished === false) return false;
    if (category && getRelSlug(p.category) !== category) return false;
    if (subcategory) {
      const sub = getRelSlug(p.subcategory);
      if (sub !== subcategory && !sub.includes(subcategory)) return false;
    }
    if (brand && getRelSlug(p.brand) !== brand && (p.brand || '').toLowerCase() !== brand) {
      return false;
    }
    if (minPrice !== undefined && p.price < minPrice) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (rating !== undefined && p.rating < rating) return false;
    if (isFeatured === 'true' && !p.isFeatured) return false;
    if (isDeal === 'true' && !p.isDeal) return false;
    if (search) {
      const hay = `${p.name} ${p.brand} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  if (sort === 'price_asc') filtered = [...filtered].sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') filtered = [...filtered].sort((a, b) => b.price - a.price);
  else if (sort === 'rating') filtered = [...filtered].sort((a, b) => b.rating - a.rating);

  const total = filtered.length;
  const start = (page - 1) * limit;
  const products = filtered.slice(start, start + limit);
  return {
    products,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Proxies /api requests to local backend (127.0.0.1:5000) when available, and falls back
 * gracefully to sample catalog JSON when running frontend standalone without ECONNREFUSED noise.
 */
function devApiProxyPlugin(): Plugin {
  let loggedOfflineNotice = false;
  return {
    name: 'kochuvila-dev-api-proxy',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api')) {
          return next();
        }

        const proxyReq = http.request(
          {
            hostname: '127.0.0.1',
            port: 5000,
            path: req.url,
            method: req.method,
            headers: {
              ...req.headers,
              host: '127.0.0.1:5000',
            },
            timeout: 2500,
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
            proxyRes.pipe(res, { end: true });
          }
        );

        proxyReq.on('timeout', () => {
          proxyReq.destroy(new Error('Proxy timeout'));
        });

        proxyReq.on('error', () => {
          if (!loggedOfflineNotice) {
            loggedOfflineNotice = true;
            console.info(
              '[dev-api] Local backend on port 5000 is offline — serving sample catalog JSON for /api read requests.'
            );
          }

          if (res.headersSent) return;

          const urlObj = new URL(req.url!, 'http://localhost');
          const pathname = urlObj.pathname;

          if (req.method === 'GET') {
            if (pathname === '/api/health') {
              res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
              res.end(JSON.stringify({ status: 'ok', mode: 'dev-sample-fallback' }));
              return;
            }
            if (pathname === '/api/categories') {
              res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
              res.end(JSON.stringify(SAMPLE_CATEGORIES));
              return;
            }
            if (pathname === '/api/brands') {
              res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
              res.end(JSON.stringify(SAMPLE_BRANDS));
              return;
            }
            if (pathname === '/api/reviews') {
              res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
              res.end(JSON.stringify([]));
              return;
            }
            if (pathname === '/api/products') {
              res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
              res.end(JSON.stringify(filterSampleProductsForDev(urlObj)));
              return;
            }
            if (pathname.startsWith('/api/products/')) {
              const key = decodeURIComponent(pathname.replace('/api/products/', ''));
              const match = SAMPLE_PRODUCTS.find((p) => p.slug === key || p._id === key);
              if (match) {
                res.writeHead(200, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
                res.end(JSON.stringify(match));
              } else {
                res.writeHead(404, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'sample-data' });
                res.end(JSON.stringify({ message: 'Product not found' }));
              }
              return;
            }
          }

          res.writeHead(503, { 'Content-Type': 'application/json', 'X-Dev-Fallback': 'backend-offline' });
          res.end(JSON.stringify({ error: 'Local backend offline on port 5000. Run "npm run dev" at repo root to start both servers.' }));
        });

        req.pipe(proxyReq, { end: true });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiUrl = env.VITE_API_URL || env.NEXT_PUBLIC_API_URL || '/api';
  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919745111141';
  const razorpayKeyId = env.VITE_RAZORPAY_KEY_ID || env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';

  return {
    cacheDir: env.VITE_CACHE_DIR || 'node_modules/.vite',
    plugins: [react(), devApiProxyPlugin(), seoPrerenderPlugin()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, './'),
        'next/link': path.resolve(__dirname, './src/shims/next-link.tsx'),
        'next/image': path.resolve(__dirname, './src/shims/next-image.tsx'),
        'next/navigation': path.resolve(__dirname, './src/shims/next-navigation.ts'),
        'next/dynamic': path.resolve(__dirname, './src/shims/next-dynamic.tsx'),
        'next/font/google': path.resolve(__dirname, './src/shims/next-font.ts'),
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', 'lucide-react', 'zustand', 'clsx', 'tailwind-merge'],
    },
    define: {
      'process.env.NEXT_PUBLIC_API_URL': JSON.stringify(apiUrl),
      'process.env.VITE_API_URL': JSON.stringify(apiUrl),
      'process.env.NEXT_PUBLIC_WHATSAPP_NUMBER': JSON.stringify(whatsappNumber),
      'process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID': JSON.stringify(razorpayKeyId),
      'process.env.VITE_RAZORPAY_KEY_ID': JSON.stringify(razorpayKeyId),
      'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
    },
    server: {
      port: 3000,
      host: true,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules')) {
              if (id.includes('lucide-react')) return 'icons';
              if (
                id.includes('react-router') ||
                id.includes('react-dom') ||
                id.includes('/react/') ||
                id.includes('\\react\\')
              ) {
                return 'vendor';
              }
            }
          },
        },
      },
    },
  };
});
