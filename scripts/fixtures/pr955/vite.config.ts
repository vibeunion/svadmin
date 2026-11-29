import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [svelte()],
  build: { outDir: '../../../.pr955-dist', emptyOutDir: true },
  preview: { host: '127.0.0.1', port: 4195, strictPort: true },
});
