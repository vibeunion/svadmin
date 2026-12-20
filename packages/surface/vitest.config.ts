import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';
import { lucideDirectImports } from '../../scripts/vitest-lucide-plugin.ts';

export default defineConfig({
  plugins: [svelte(), svelteTesting(), lucideDirectImports()],
  ssr: {
    // Compile the real packaged form and its Svelte dependencies in component tests.
    noExternal: ['@tanstack/svelte-query', '@svadmin/ui', '@svadmin/charts', 'layerchart', 'bits-ui', '@lucide/svelte', /^@svar-ui\//],
  },
  test: {
    environment: 'happy-dom',
    pool: 'threads',
    maxWorkers: 1,
    fileParallelism: false,
    globals: true,
    setupFiles: ['./setupTest.ts'],
    include: ['src/**/*.test.{ts,svelte.ts}'],
  },
});
