import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendTarget =
    env.VITE_BACKEND_TARGET ||
    'https://asemanyar-backend.onrender.com'

  return {
    plugins: [react()],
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
