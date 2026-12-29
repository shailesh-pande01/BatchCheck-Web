/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [],
      manifest: {
        name: 'BatchCheck – Offline Medicine Batch Alert Checker',
        short_name: 'BatchCheck',
        description:
          'Scan a medicine. Check its batch. Identify official quality alerts — even offline.',
        theme_color: '#0F4C81',
        background_color: '#F4F7FB',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/app',
        id: '/app',
        categories: ['medical', 'health', 'utilities'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
        shortcuts: [
          {
            name: 'Scan Medicine',
            short_name: 'Scan',
            url: '/app/scan',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Manual Batch Search',
            short_name: 'Search',
            url: '/app/manual',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Hold / Quarantine Log',
            short_name: 'Hold Log',
            url: '/app/hold-log',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        // Ensure local WASM/core + English traineddata + JS/CSS/fonts/audio are precached
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico,json,woff2,woff,wav}',
          'ocr/worker.min.js',
          'ocr/core/tesseract-core-lstm.wasm.js',
          'ocr/lang/eng.traineddata.gz',
        ],
        // Skip precaching huge non-English traineddata on initial install; cache them locally on first use
        globIgnores: ['**/node_modules/**/*', 'ocr/lang/hin.traineddata.gz', 'ocr/lang/mar.traineddata.gz'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/ocr\//, /^\/audio\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/ocr\/lang\/(hin|mar)\.traineddata\.gz$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'batchcheck-ocr-lang-v1',
              expiration: {
                maxEntries: 6,
                maxAgeSeconds: 60 * 60 * 24 * 180,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/audio\/.+\.wav$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'batchcheck-audio-v1',
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/tests/**/*.test.ts'],
  },
});
