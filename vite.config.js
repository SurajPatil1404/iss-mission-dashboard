import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react') || id.includes('/node_modules/react-dom')) return 'vendor-react';
          if (id.includes('/node_modules/framer-motion')) return 'vendor-motion';
          if (id.includes('/node_modules/leaflet') || id.includes('/node_modules/react-leaflet')) return 'vendor-map';
          if (id.includes('/node_modules/recharts') || id.includes('/node_modules/d3-')) return 'vendor-charts';
          if (id.includes('/node_modules/zustand')) return 'vendor-state';
          if (id.includes('/node_modules/')) return 'vendor-misc';
        },
      },
    },
  },
  optimizeDeps: {
    include: ['leaflet', 'react-leaflet', 'recharts', 'framer-motion', 'zustand'],
  },
});
