import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { fileURLToPath } from 'node:url';
import { lucideDirectImports } from '../../scripts/vitest-lucide-plugin.ts';

const aiElementsSource = fileURLToPath(new URL('../ai-elements/src/index.ts', import.meta.url));

export default defineConfig({
  plugins: [svelte(), svelteTesting(), lucideDirectImports()],
  resolve: {
    alias: {
      '@svadmin/ai-elements': aiElementsSource,
    },
  },
  ssr: {
    noExternal: ['@tanstack/svelte-query', 'streamdown-svelte', 'katex', /^@svar-ui\//],
  },
  test: {
    environment: 'happy-dom',
    pool: 'threads',
    globals: true,
    hookTimeout: 30_000,
    testTimeout: 60_000,
    setupFiles: ['./setupTest.ts'],
    include: ['src/**/*.test.{ts,svelte.ts}'],
  },
});
