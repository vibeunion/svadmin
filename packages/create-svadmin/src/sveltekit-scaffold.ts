import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ProjectPackageJson } from './project-manifest';

export interface ScaffoldFile {
  path: string;
  content: string;
}

export interface SvelteKitScaffoldOptions {
  enterprise?: boolean;
  ssr?: boolean;
}

export interface SvelteKitPackageOptions {
  svelteKitVersion?: string;
  adapterAutoVersion?: string;
  workspaceRoot?: string;
}

const DEFAULT_SVELTEKIT_RANGE = '^2.20.0';
const DEFAULT_ADAPTER_AUTO_RANGE = '^4.0.0';

function readPackageVersionFromFile(pkgJsonPath: string): string | null {
  if (!existsSync(pkgJsonPath)) return null;
  try {
    const parsed: unknown = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null) return null;
    const version = Reflect.get(parsed, 'version');
    return typeof version === 'string' && /^\d+\.\d+\.\d+/.test(version) ? `^${version}` : null;
  } catch {
    return null;
  }
}

/**
 * Dynamically resolve `@svadmin/*` dependency ranges from workspace packages,
 * `node_modules`, or the shipped `scaffold-manifest.json` instead of hardcoding stale versions.
 */
export function resolveSvadminPackageRange(
  packageName: '@svadmin/sveltekit' | '@svadmin/core' | '@svadmin/ui',
  fallback: string,
  workspaceRoot?: string,
): string {
  const shortName = packageName.replace('@svadmin/', '');
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates: string[] = [];

  if (workspaceRoot) {
    candidates.push(path.join(workspaceRoot, 'packages', shortName, 'package.json'));
    candidates.push(path.join(workspaceRoot, 'node_modules', '@svadmin', shortName, 'package.json'));
  }

  candidates.push(
    path.resolve(moduleDir, `../../${shortName}/package.json`),
    path.resolve(moduleDir, `../../../packages/${shortName}/package.json`),
    path.join(process.cwd(), 'packages', shortName, 'package.json'),
    path.join(process.cwd(), 'node_modules', '@svadmin', shortName, 'package.json'),
  );

  for (const candidate of candidates) {
    const resolved = readPackageVersionFromFile(candidate);
    if (resolved) return resolved;
  }

  try {
    const req = createRequire(import.meta.url);
    const resolvedPath = req.resolve(`${packageName}/package.json`);
    const resolved = readPackageVersionFromFile(resolvedPath);
    if (resolved) return resolved;
  } catch {
    // Ignore unresolvable optional workspace packages.
  }

  // Fallback to shipped scaffold-manifest.json for @svadmin/core and @svadmin/ui
  const manifestCandidates = [
    path.resolve(moduleDir, '../scaffold-manifest.json'),
    path.resolve(moduleDir, '../../scaffold-manifest.json'),
  ];
  for (const manifestPath of manifestCandidates) {
    if (!existsSync(manifestPath)) continue;
    try {
      const parsed: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (typeof parsed === 'object' && parsed !== null) {
        const deps = Reflect.get(parsed, 'dependencies');
        if (typeof deps === 'object' && deps !== null) {
          const val = Reflect.get(deps, packageName);
          if (typeof val === 'string' && val.length > 0) return val;
        }
      }
    } catch {
      // Ignore malformed manifest fallback
    }
  }

  return fallback;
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
    {
      path: 'src/routes/resources/+page.svelte',
      content: `<script lang="ts">
  import type { ResourceDefinition } from '@svadmin/core';
  import { ResourceOverview } from '@svadmin/ui';
  import { resources } from '../../resources';

  const resourceList: readonly ResourceDefinition[] = resources;
</script>

<ResourceOverview resources={[...resourceList]} />
`,
    },
    {
      path: 'src/routes/resources/[resource]/+page.ts',
      content: `import type { ResourceDefinition } from '@svadmin/core';
import { resources } from '../../../resources';

export interface ResourcePageData {
  resourceName: string;
  resource: ResourceDefinition | null;
}

export const load = ({ params }: { params: { resource: string } }): ResourcePageData => {
  const matched = resources.find((entry) => entry.name === params.resource) ?? null;
  return {
    resourceName: params.resource,
    resource: matched,
  };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/+page.svelte',
      content: `<script lang="ts">
  import { AutoTable, ListPage } from '@svadmin/ui';
  import type { ResourcePageData } from './+page';

  let { data }: { data: ResourcePageData } = $props();
</script>

<ListPage resourceName={data.resourceName}>
  <AutoTable resourceName={data.resourceName} />
</ListPage>
`,
    },
    {
      path: 'src/routes/resources/[resource]/create/+page.ts',
      content: `export const load = ({ params }: { params: { resource: string } }) => {
  return { resourceName: params.resource };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/create/+page.svelte',
      content: `<script lang="ts">
  import { AutoForm, CreatePage } from '@svadmin/ui';

  let { data }: { data: { resourceName: string } } = $props();
</script>

<CreatePage resourceName={data.resourceName}>
  <AutoForm resourceName={data.resourceName} mode="create" />
</CreatePage>
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/+page.ts',
      content: `export const load = ({ params }: { params: { resource: string; id: string } }) => {
  return { resourceName: params.resource, id: params.id };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/+page.svelte',
      content: `<script lang="ts">
  import { AutoForm, ShowPage } from '@svadmin/ui';

  let { data }: { data: { resourceName: string; id: string } } = $props();
</script>

<ShowPage resourceName={data.resourceName} id={data.id}>
  <AutoForm resourceName={data.resourceName} id={data.id} mode="show" />
</ShowPage>
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/edit/+page.ts',
      content: `export const load = ({ params }: { params: { resource: string; id: string } }) => {
  return { resourceName: params.resource, id: params.id };
};
`,
    },
    {
      path: 'src/routes/resources/[resource]/[id]/edit/+page.svelte',
      content: `<script lang="ts">
  import { AutoForm, EditPage } from '@svadmin/ui';

  let { data }: { data: { resourceName: string; id: string } } = $props();
</script>

<EditPage resourceName={data.resourceName} id={data.id}>
  <AutoForm resourceName={data.resourceName} id={data.id} mode="edit" />
</EditPage>
`,
    },
    {
      path: 'src/routes/api/health/+server.ts',
      content: `export const GET = async () => {
  return new Response(JSON.stringify({ ok: true, service: '${safeName.replace(/'/g, "\\'")}', ssr: ${ssrEnabled} }), {
    headers: { 'content-type': 'application/json' },
  });
};
`,
    },
    ...(options.enterprise
      ? [
          {
            path: 'src/routes/starter/[slug]/+page.svelte',
            content: `<script lang="ts">
  import EnterpriseStarterPage from '../../../pages/EnterpriseStarterPage.svelte';

  let { data }: { data?: { slug?: string } } = $props();
</script>

<EnterpriseStarterPage route={\`/starter/\${data?.slug ?? 'workplace'}\`} />
`,
          },
          {
            path: 'src/routes/starter/[slug]/+page.ts',
            content: `export const load = ({ params }: { params: { slug: string } }) => {
  return { slug: params.slug };
};
`,
          },
        ]
      : []),
    ...(ssrEnabled
      ? [
          {
            path: 'src/hooks.server.ts',
            content: `export const handle = async ({ event, resolve }: { event: { locals: Record<string, unknown>; cookies: { get: (name: string) => string | undefined } }; resolve: (e: unknown) => Promise<Response> }) => {
  event.locals['hasSession'] = Boolean(event.cookies.get('svadmin_session'));
  return resolve(event);
};
`,
          },
        ]
      : []),
  ];
}

export function applySvelteKitPackageJson(
  pkg: ProjectPackageJson,
  options: SvelteKitPackageOptions = {},
): ProjectPackageJson {
  const sveltekitRange = resolveSvadminPackageRange(
    '@svadmin/sveltekit',
    pkg.dependencies['@svadmin/sveltekit'] ?? '^0.13.42',
    options.workspaceRoot,
  );
  const coreRange = resolveSvadminPackageRange(
    '@svadmin/core',
    pkg.dependencies['@svadmin/core'] ?? '^0.85.0',
    options.workspaceRoot,
  );
  const uiRange = resolveSvadminPackageRange(
    '@svadmin/ui',
    pkg.dependencies['@svadmin/ui'] ?? '^0.142.0',
    options.workspaceRoot,
  );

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
      '@svadmin/core': coreRange,
      '@svadmin/ui': uiRange,
      '@svadmin/sveltekit': sveltekitRange,
    },
    devDependencies: {
      ...pkg.devDependencies,
      '@sveltejs/adapter-auto': options.adapterAutoVersion ?? DEFAULT_ADAPTER_AUTO_RANGE,
      '@sveltejs/kit': options.svelteKitVersion ?? DEFAULT_SVELTEKIT_RANGE,
    },
  };
}
