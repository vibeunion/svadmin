import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { lucideDirectImports } from '../scripts/vitest-lucide-plugin.ts';

export default defineConfig({
  plugins: [svelte(), svelteTesting(), lucideDirectImports()],
  resolve: {
    conditions: ['browser'],
  },
  ssr: {
    noExternal: [/^@svar-ui\//, 'layerchart'],
  },
  test: {
    environment: 'happy-dom',
    pool: 'threads',
    include: ['test/**/*.test.ts', 'test/**/*.test.svelte.ts'],
    setupFiles: ['./test/setupTest.ts'],
  },
});
