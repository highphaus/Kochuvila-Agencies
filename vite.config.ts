import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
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
} from './src/seo/routes';
import { SAMPLE_PRODUCTS } from './lib/data/sample-data';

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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiUrl = env.VITE_API_URL || env.NEXT_PUBLIC_API_URL || '/api';
  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919745111141';
  const razorpayKeyId = env.VITE_RAZORPAY_KEY_ID || env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';

  return {
    plugins: [react(), seoPrerenderPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './'),
        'next/link': path.resolve(__dirname, './src/shims/next-link.tsx'),
        'next/image': path.resolve(__dirname, './src/shims/next-image.tsx'),
        'next/navigation': path.resolve(__dirname, './src/shims/next-navigation.ts'),
        'next/dynamic': path.resolve(__dirname, './src/shims/next-dynamic.tsx'),
        'next/font/google': path.resolve(__dirname, './src/shims/next-font.ts'),
      },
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
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('error', (_err, _req, res) => {
              if (res && 'writeHead' in res && !res.headersSent) {
                res.writeHead(502, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Backend API service offline on port 5000' }));
              }
            });
          },
        },
      },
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
