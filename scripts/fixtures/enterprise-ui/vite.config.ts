import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwindcss(), svelte()],
  resolve: {
    alias: {
      // The published editor entry points at dist, which this fixture does not build.
      '@svadmin/editor': fileURLToPath(new URL('../../../packages/editor/src/index.ts', import.meta.url)),
    },
  },
  build: { outDir: '../../../.enterprise-ui-dist', emptyOutDir: true },
  preview: {
    host: '127.0.0.1', port: 4187, strictPort: true,
    headers: {
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'",
    },
  },
});
