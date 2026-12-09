import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { lucideDirectImports } from '../../scripts/vitest-lucide-plugin.ts';

export default defineConfig({
  plugins: [svelte(), svelteTesting(), lucideDirectImports()],
  resolve: {
    conditions: ['browser'],
  },
  ssr: {
    noExternal: ['@tanstack/svelte-query', 'layerchart'],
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
