import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base path defaults to /leetcode/ for GitHub Pages repo deployment;
// override with VITE_BASE_PATH=./ for local preview or custom hosting if needed.
const base = process.env.VITE_BASE_PATH ?? '/leetcode/';

export default defineConfig({
  plugins: [react()],
  base,
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) {
            return 'vendor-recharts';
          }
          if (id.includes('lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
            return 'vendor-react';
          }
        },
      },
    },
  },
});
