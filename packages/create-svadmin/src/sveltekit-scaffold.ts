import type { ProjectPackageJson } from './project-manifest';

export interface ScaffoldFile {
  path: string;
  content: string;
}

export interface SvelteKitScaffoldOptions {
  enterprise?: boolean;
  ssr?: boolean;
}

export function buildSvelteKitScaffoldFiles(
  projectName: string,
  options: SvelteKitScaffoldOptions = {},
): ScaffoldFile[] {
  const safeName = projectName.trim() || 'svadmin-app';
  const ssrEnabled = options.ssr === true;
  const appComment = options.enterprise
    ? (ssrEnabled ? '// Enterprise SvelteKit SSR host' : '// Enterprise SvelteKit SPA host')
    : (ssrEnabled ? '// SvelteKit SSR host' : '// SvelteKit SPA host');

  return [
    {
      path: 'vite.config.ts',
      content: `import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:3100', changeOrigin: true },
    },
  },
  optimizeDeps: {
    exclude: ['@svadmin/core', '@svadmin/ui', '@svadmin/sveltekit'],
  },
});
`,
    },
    {
      path: 'svelte.config.js',
      content: `import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
  },
};

export default config;
`,
    },
    {
      path: 'src/app.html',
      content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeName}</title>
    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
`,
    },
    {
      path: 'src/lib/router.ts',
      content: `import { createSvelteKitRouterProvider } from '@svadmin/sveltekit';

export function createAppRouter() {
  return createSvelteKitRouterProvider();
}
`,
    },
    {
      path: 'src/routes/+layout.ts',
      content: `export const ssr = ${ssrEnabled ? 'true' : 'false'};
export const prerender = false;
`,
    },
    {
      path: 'src/routes/+layout.server.ts',
      content: `export const load = async ({ cookies }: { cookies: { get: (name: string) => string | undefined } }) => {
  const hasSessionCookie = Boolean(cookies.get('svadmin_session'));
  return { hasSessionCookie };
};
`,
    },
    {
      path: 'src/routes/+layout.svelte',
      content: `<script lang="ts">
  import '../app.css';
  import type { Snippet } from 'svelte';

  let { children }: { children?: Snippet } = $props();
</script>

<svelte:head>
  <title>${safeName}</title>
</svelte:head>

{@render children?.()}
`,
    },
    {
      path: 'src/routes/+page.svelte',
      content: `<script lang="ts">
  ${appComment}
  import App from '../App.svelte';
</script>

<App />
`,
    },
    {
      path: 'src/routes/[...path]/+page.svelte',
      content: `<script lang="ts">
  ${appComment}
  import App from '../../App.svelte';
</script>

<App />
`,
    },
  ];
}

export function applySvelteKitPackageJson(pkg: ProjectPackageJson): ProjectPackageJson {
  return {
    ...pkg,
    scripts: {
      ...pkg.scripts,
      dev: 'vite dev',
      build: 'vite build',
      preview: 'vite preview',
      prepare: 'svelte-kit sync',
    },
    dependencies: {
      ...pkg.dependencies,
      '@svadmin/sveltekit': '^0.13.40',
    },
    devDependencies: {
      ...pkg.devDependencies,
      '@sveltejs/adapter-auto': '^4.0.0',
      '@sveltejs/kit': '^3.0.0',
    },
  };
}
