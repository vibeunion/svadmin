import { defineConfig } from 'vitest/config';
import baseConfig from '../vitest.config.ts';

export default defineConfig({
  ...baseConfig,
  resolve: {
    ...baseConfig.resolve,
    conditions: ['browser'],
  },
  ssr: {
    ...baseConfig.ssr,
    noExternal: [
      '@tanstack/svelte-query',
      'streamdown-svelte',
      'katex',
      /^@svar-ui\//,
      'layerchart',
      /^@svadmin\//,
    ],
  },
  test: {
    ...baseConfig.test,
    include: ['stories/showcase-play.test.svelte.ts', 'src/stories-play.test.svelte.ts'],
  },
});
