import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Content Security Policy, injected only into the production build (the Vite dev server relies on
// inline scripts for HMR, which this policy would block).
// - connect-src: the site itself (bundled ZIP -> zone table) and the Abacus visit counter only
//   (src/lib/visits.js). No location or climate API is called at runtime.
// - img-src data:/blob: for crop icons drawn to canvas (PNG export) and journal photos from IndexedDB.
// - style-src 'unsafe-inline' for React style attributes used by the grid and timeline.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://abacus.jasoncameron.dev",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'"
].join('; ');

function cspPlugin() {
  return {
    name: 'plotwise-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    }
  };
}

// base must match the GitHub repo name so assets resolve on GitHub Pages.
export default defineConfig({
  base: '/garden-planner/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [
    react(),
    cspPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo.svg', 'mark.svg', 'apple-touch-icon.png', 'silverlight-mark.svg'],
      manifest: {
        name: 'Plotwise — Garden Planner',
        short_name: 'Plotwise',
        description: 'Plan, plant, lay out and harvest your vegetable garden. Works offline; your data stays on your device.',
        theme_color: '#3b6a2b',
        background_color: '#f1e7d1',
        display: 'standalone',
        start_url: '/garden-planner/',
        scope: '/garden-planner/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      },
      workbox: {
        // App shell, the bundled fonts and the ZIP -> zone table (data/zones.json) so everything works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,json,woff2}'],
        globIgnores: ['**/og-image.png', 'grow/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
        // The static SEO pages, sitemap and robots.txt are real files: never answer them with the app shell.
        navigateFallbackDenylist: [/\/grow\//, /\/sitemap\.xml$/, /\/robots\.txt$/],
        // Never cache the anonymous visit counter (cross-origin, see src/lib/visits.js).
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://abacus.jasoncameron.dev',
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js']
  }
});
