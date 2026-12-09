import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { lucideDirectImports } from '../../../scripts/vitest-lucide-plugin';

const aiElementsSource = fileURLToPath(new URL('../../ai-elements/src/index.ts', import.meta.url));

export default defineConfig({
  plugins: [svelte(), lucideDirectImports()],
  resolve: {
    alias: {
      '@svadmin/ai-elements': aiElementsSource,
    },
  },
  ssr: {
    noExternal: ['@tanstack/svelte-query', 'streamdown-svelte', 'katex', /^@svar-ui\//],
  },
  test: {
    environment: 'node',
    globals: true,
    pool: 'threads',
    maxWorkers: 1,
    include: ['src/ssr-isolation.test-ssr.spec.integration.ts'],
  },
});
