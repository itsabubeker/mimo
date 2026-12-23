import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Lets a phone on the same Wi-Fi open the preview.
  preview: { host: true },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Everything the app needs to open offline, with its font and pictures.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'] },
      manifest: {
        name: 'Metanoia',
        short_name: 'Metanoia',
        description: 'Earn points from habits, spend them on rewards.',
        display: 'standalone',
        background_color: '#faf9ff',
        theme_color: '#faf9ff',
        // The PNGs are drawn from favicon.svg. The maskable one and apple-touch-icon.png fill
        // the whole square, because phones cut out their own shape.
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
