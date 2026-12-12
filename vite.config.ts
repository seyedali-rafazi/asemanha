import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendTarget =
    env.VITE_BACKEND_TARGET ||
    'https://asemanyar-backend.onrender.com'

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        manifest: {
          id: '/',
          name: 'Asemanyar — Flight Tracking & Aviation Map',
          short_name: 'Asemanyar',
          description:
            'Real-time flight tracking & aviation map for Iranian airspace. Track aircraft, airports, and antennas.',
          start_url: '/?source=pwa',
          scope: '/',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
          orientation: 'any',
          theme_color: '#0f1113',
          background_color: '#0b0d12',
          categories: ['navigation', 'travel', 'utilities'],
          icons: [
            {
              src: '/pwa/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa/icon-maskable-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/pwa/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Live Flight Map',
              short_name: 'Live Map',
              description: 'Open the live Iranian airspace map',
              url: '/?source=pwa-shortcut',
              icons: [{ src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Aircraft Fleet',
              short_name: 'Airplanes',
              description: 'Browse live aircraft directory',
              url: '/airplane?source=pwa-shortcut',
              icons: [{ src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['aircraft/icons/source/**', 'data/**'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/health/, /^\/map-proxy\//],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/data/'),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'aviation-datasets',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
              },
            },
            {
              urlPattern: ({ url }) =>
                url.pathname.startsWith('/aircraft/') ||
                url.pathname.startsWith('/icons/') ||
                url.pathname.startsWith('/images/') ||
                url.pathname.startsWith('/sprites/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'static-media-assets',
                expiration: {
                  maxEntries: 150,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
              },
            },
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/styles/'),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'map-styles',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
    envPrefix: ["VITE_", "REACT_APP_"],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('maplibre-gl') || id.includes('react-map-gl')) {
              return 'vendor-maplibre'
            }
            if (
              id.includes('@deck.gl') ||
              id.includes('@luma.gl') ||
              id.includes('@loaders.gl') ||
              id.includes('@math.gl') ||
              id.includes('@probe.gl')
            ) {
              return 'vendor-deckgl'
            }
            if (id.includes('@mui') || id.includes('@emotion')) {
              return 'vendor-mui'
            }
            if (
              id.includes('@tanstack') ||
              id.includes('sonner')
            ) {
              return 'vendor-query'
            }
            if (
              id.includes('react-dom') ||
              id.includes('react-router') ||
              id.includes('redux') ||
              id.includes('/react/')
            ) {
              return 'vendor-react'
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          rewrite: (path) =>
            path.startsWith('/api/v1') ? path : path.replace(/^\/api/, '/api/v1'),
        },
        '/health': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
        },
        '/map-proxy/carto': {
          target: 'https://basemaps.cartocdn.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/map-proxy\/carto/, ''),
        },
        '/map-proxy/carto-tiles': {
          target: 'https://tiles.basemaps.cartocdn.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/map-proxy\/carto-tiles/, ''),
        },
        '/map-proxy/esri': {
          target: 'https://server.arcgisonline.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/map-proxy\/esri/, ''),
        },
      },
    },
  }
})
