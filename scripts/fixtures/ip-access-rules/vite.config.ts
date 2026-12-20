import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwindcss(), svelte()],
  server: { host: '127.0.0.1', port: 4198, strictPort: true },
  build: { outDir: '../../../.ip-access-dist', emptyOutDir: true },
});
