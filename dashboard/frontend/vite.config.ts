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
  },
});
