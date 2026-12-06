import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [
    svelte(),
  ],
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3100', changeOrigin: true },
    },
  },
  optimizeDeps: {
    exclude: ['@svadmin/core', '@svadmin/ai-elements', '@svadmin/ui', '@svadmin/supabase'],
  },
  build: {
    cssMinify: 'esbuild',
    chunkSizeWarningLimit: 1500,
  },
});
