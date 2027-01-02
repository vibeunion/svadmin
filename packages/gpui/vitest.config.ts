import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte(), svelteTesting()],
  resolve: { conditions: ['browser'] },
  ssr: {
    noExternal: ['@tanstack/svelte-query', '@svadmin/core'],
  },
  test: {
    environment: 'happy-dom',
    pool: 'threads',
    maxWorkers: 1,
    fileParallelism: false,
    globals: true,
    setupFiles: ['./setupTest.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.svelte.ts'],
  },
});
