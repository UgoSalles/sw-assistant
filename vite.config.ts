import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Sous-chemin GitHub Pages (« /sw-assistant/ »). Par défaut « / » en développement.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Assistant Summoners War', short_name: 'SW Assistant', lang: 'fr', display: 'standalone',
        description: 'Mon compte Summoners War : monstres, runes et plan.',
        start_url: base, scope: base, background_color: '#14181f', theme_color: '#14181f',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,json}'] },
    }),
  ],
});
