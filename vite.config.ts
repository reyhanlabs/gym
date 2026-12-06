import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon-32.png', 'icons/favicon-64.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Gofitly — Your Personal Gym Coach',
        short_name: 'Gofitly',
        description: 'Gym guidance from beginner to pro: programs, schedule, workout logger and smart coaching.',
        lang: 'en',
        theme_color: '#fbf6f9',
        background_color: '#fbf6f9',
        display: 'standalone',
        orientation: 'any',
        id: '/',
        scope: '/',
        start_url: '/',
        categories: ['health', 'fitness', 'lifestyle'],
        shortcuts: [
          { name: 'Start workout', short_name: 'Workout', url: '/workout', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'My program', short_name: 'Program', url: '/program', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] }
        ],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        // jangan cache endpoint auth/firebase; hanya aset aplikasi
        navigateFallbackDenylist: [/^\/__\//, /^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}']
      }
    })
  ],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          'firebase-auth': ['firebase/app', 'firebase/auth'],
          'firebase-db': ['firebase/firestore']
        }
      }
    }
  }
})
