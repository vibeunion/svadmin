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
    noExternal: [
      '@tanstack/svelte-query',
      '@xyflow/svelte',
      '@xyflow/system',
      'katex',
      'streamdown-svelte',
    ],
  },
  test: {
    environment: 'happy-dom',
    pool: 'threads',
    globals: true,
    setupFiles: ['./setupTest.ts'],
    include: ['src/**/*.test.{ts,svelte.ts}'],
  },
});
