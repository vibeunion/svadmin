import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ProjectPackageJson } from './project-manifest';
import { buildSvelteKitResourceRoutes } from './sveltekit-resource-routes';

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
  tailwindVersion?: string;
  workspaceRoot?: string;
}

const DEFAULT_SVELTEKIT_RANGE = '^3.0.0';
const DEFAULT_ADAPTER_AUTO_RANGE = '^7.0.0';
const DEFAULT_TAILWIND_RANGE = '^4.3.5';
const DEFAULT_PACKAGE_FALLBACKS: Record<
  '@svadmin/sveltekit' | '@svadmin/core' | '@svadmin/ui' | '@svadmin/charts' | '@svadmin/devtools',
  string
> = {
  '@svadmin/sveltekit': '^0.13.43',
  '@svadmin/core': '^0.85.1',
  '@svadmin/ui': '^0.142.1',
  '@svadmin/charts': '^0.3.1',
  '@svadmin/devtools': '^0.6.23',
};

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
  packageName: '@svadmin/sveltekit' | '@svadmin/core' | '@svadmin/ui' | '@svadmin/charts' | '@svadmin/devtools',
  fallback?: string,
  workspaceRoot?: string,
): string {
  const effectiveFallback = fallback ?? DEFAULT_PACKAGE_FALLBACKS[packageName];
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

  return effectiveFallback;
}

export function buildSvelteKitScaffoldFiles(
  projectName: string,
  options: SvelteKitScaffoldOptions = {},
): ScaffoldFile[] {
  const safeName = projectName.trim() || 'svadmin-app';
  const safeJsName = safeName.replace(/'/g, "\\'");
  const ssrEnabled = options.ssr === true;
  const appComment = options.enterprise
    ? (ssrEnabled ? '// Enterprise SvelteKit SSR host' : '// Enterprise SvelteKit SPA host')
    : (ssrEnabled ? '// SvelteKit SSR host' : '// SvelteKit SPA host');

  return [
    {
      path: 'vite.config.ts',
      content: `import { existsSync } from 'node:fs';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type PluginOption } from 'vite';

async function resolveMockPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_MOCK'] === 'false') {
    return [];
  }
  const hasMockArtifacts = existsSync('mock') || existsSync('svadmin.schema.json');
  if (process.env['SVADMIN_MOCK'] !== 'true' && !hasMockArtifacts) {
    return [];
  }
  try {
    const { svadminMockVitePlugin } = await import('@svadmin/create/vite-mock-plugin');
    return [svadminMockVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

async function resolveDevtoolsPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_DEVTOOLS'] === 'false') {
    return [];
  }
  try {
    const { svadminDevtoolsVitePlugin } = await import('@svadmin/devtools/vite');
    return [svadminDevtoolsVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

export default defineConfig(async ({ command }) => ({
  plugins: [
    tailwindcss(),
    ...(await sveltekit()),
    ...(await resolveMockPlugin(command)),
    ...(await resolveDevtoolsPlugin(command)),
  ],
  server: {
    proxy: {
      // Keep local SvelteKit endpoints such as /api/health unproxied.
      '^/api/(?!health(?:$|[/?#]))': { target: 'http://127.0.0.1:3100', changeOrigin: true },
    },
  },
  ssr: {
    noExternal: ['@tanstack/svelte-query', '@svadmin/core', '@svadmin/ui', '@svadmin/sveltekit'],
  },
  optimizeDeps: {
    exclude: ['@svadmin/core', '@svadmin/ui', '@svadmin/sveltekit'],
  },
}));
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
      path: 'src/app.d.ts',
      content: `import type {
  AdminColorScheme,
  AdminSsrSession,
  AdminSsrState,
  SvelteKitLocalsSvadmin,
} from '@svadmin/sveltekit';

declare global {
  namespace App {
    interface Error {
      message: string;
      code?: string;
    }

    interface Locals {
      svadmin?: SvelteKitLocalsSvadmin;
      hasSession?: boolean;
      session?: AdminSsrSession;
      locale?: string;
      theme?: string;
      colorScheme?: AdminColorScheme;
      token?: string;
    }

    interface PageData {
      hasSessionCookie: boolean;
      locale: string;
      direction?: 'ltr' | 'rtl';
      theme: string;
      colorScheme: AdminColorScheme;
      translations?: Record<string, Record<string, string>>;
      adminState: AdminSsrState;
    }
  }
}

export {};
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
      path: 'src/hooks.server.ts',
      content: `import type { Handle } from '@sveltejs/kit';
import { composeSvelteKitHandles, createSvelteKitHandle } from '@svadmin/sveltekit/ssr';

const svadminHandle = createSvelteKitHandle();

const apiHealthBypassHandle: Handle = async ({ event, resolve }) => {
  // Preserve /api/health proxy bypass without session or locale middleware overhead.
  if (event.url.pathname === '/api/health') {
    return resolve(event);
  }
  return svadminHandle({ event, resolve });
};

export const handle: Handle = composeSvelteKitHandles(apiHealthBypassHandle);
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
      path: 'src/lib/server/data-provider.ts',
      content: `import type { DataProvider, DataProviderInput, ResourceDefinition } from '@svadmin/core';

export function resolveServerDataProvider(
  input: DataProviderInput | undefined,
  resource?: ResourceDefinition,
): DataProvider | undefined {
  if (!input) return undefined;
  if (typeof (input as DataProvider).getList === 'function') {
    return input as DataProvider;
  }
  const map = input as Record<string, DataProvider>;
  const preferred = resource?.provider?.dataProviderName;
  if (preferred && map[preferred]) {
    return map[preferred];
  }
  return map['default'] ?? Object.values(map)[0];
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
      content: `import type { LayoutServerLoad } from './$types';
import { createAdminLayoutServerLoad, dehydrateAdminState } from '@svadmin/sveltekit/ssr';

const baseLayoutLoad = createAdminLayoutServerLoad();

export const load: LayoutServerLoad = async (event) => {
  const baseData = await baseLayoutLoad(event);
  const svadmin = event.locals.svadmin;
  const hasSessionCookie =
    baseData?.hasSessionCookie
    ?? svadmin?.hasSession
    ?? event.locals.hasSession
    ?? Boolean(event.cookies.get('svadmin_session'));
  const locale = baseData?.locale ?? svadmin?.locale ?? event.locals.locale ?? 'en';
  const theme = baseData?.theme ?? svadmin?.theme ?? event.locals.theme ?? 'default';
  const colorScheme = baseData?.colorScheme ?? svadmin?.colorScheme ?? event.locals.colorScheme ?? 'system';
  const translations = baseData?.translations ?? svadmin?.translations ?? {};
  const adminState = dehydrateAdminState({
    locale,
    theme,
    colorScheme,
    translations,
    session: svadmin?.session ?? event.locals.session ?? { authenticated: hasSessionCookie },
    initialState: { hasSession: hasSessionCookie },
  });

  return {
    hasSessionCookie,
    locale,
    direction: baseData?.direction ?? svadmin?.direction ?? 'ltr',
    theme,
    colorScheme,
    translations,
    adminState,
  };
};
`,
    },
    {
      path: 'src/routes/+layout.svelte',
      content: `<script lang="ts">
  import '../app.css';
  import { untrack, type Snippet } from 'svelte';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { resolveAdminConfig } from '@svadmin/app';
  import {
    createI18nScope,
    provideAdminContext,
    provideI18nScope,
    provideInitialState,
    provideThemeScope,
  } from '@svadmin/core';
  import { ConfigProvider } from '@svadmin/ui';
  import { hydrateAdminState } from '@svadmin/sveltekit/ssr';
  import config from '../svadmin.config';
  import { createAppRouter } from '../lib/router';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children?: Snippet } = $props();

  const queryClient = new QueryClient();
  const initialState = untrack(() => hydrateAdminState(data?.adminState, { queryClient }));
  const initialTranslations =
    initialState.translations && Object.keys(initialState.translations).length > 0
      ? initialState.translations
      : untrack(() => data?.translations);
  const resolved = resolveAdminConfig(config);
  const routerProvider = createAppRouter();

  const i18nScope = createI18nScope({
    locale: initialState.locale,
    ...(initialTranslations ? { translations: initialTranslations } : {}),
  });
  provideI18nScope(i18nScope);
  provideThemeScope({
    defaultTheme: initialState.colorScheme,
    themeConfig: { colorPreset: initialState.theme },
  });

  provideInitialState(() => initialState.initialState, initialState.initialState);
  provideAdminContext({
    ...resolved.providers,
    resources: [...resolved.resources],
    routerProvider,
  });

  const currentState = $derived(hydrateAdminState(data?.adminState));
</script>

<svelte:head>
  <title>${safeName}</title>
</svelte:head>

<QueryClientProvider client={queryClient}>
  <ConfigProvider
    locale={currentState.locale}
    theme={currentState.colorScheme}
    colorPreset={currentState.theme}
    direction={data?.direction}
  >
    {@render children?.()}
  </ConfigProvider>
</QueryClientProvider>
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
    ...buildSvelteKitResourceRoutes(safeJsName),
    {
      path: 'src/routes/api/health/+server.ts',
      content: `export const GET = async () => {
  return new Response(JSON.stringify({ ok: true, service: '${safeJsName}', ssr: ${ssrEnabled} }), {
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
  ];
}

export function applySvelteKitPackageJson(
  pkg: ProjectPackageJson,
  options: SvelteKitPackageOptions = {},
): ProjectPackageJson {
  const sveltekitRange = resolveSvadminPackageRange(
    '@svadmin/sveltekit',
    pkg.dependencies['@svadmin/sveltekit'] ?? '^0.13.43',
    options.workspaceRoot,
  );
  const coreRange = resolveSvadminPackageRange(
    '@svadmin/core',
    pkg.dependencies['@svadmin/core'] ?? '^0.85.1',
    options.workspaceRoot,
  );
  const uiRange = resolveSvadminPackageRange(
    '@svadmin/ui',
    pkg.dependencies['@svadmin/ui'] ?? '^0.142.1',
    options.workspaceRoot,
  );
  const devtoolsRange = resolveSvadminPackageRange(
    '@svadmin/devtools',
    pkg.devDependencies['@svadmin/devtools'] ?? '^0.6.23',
    options.workspaceRoot,
  );
  const tailwindVersion = options.tailwindVersion ?? DEFAULT_TAILWIND_RANGE;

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
      '@svadmin/devtools': devtoolsRange,
      '@sveltejs/adapter-auto': options.adapterAutoVersion ?? DEFAULT_ADAPTER_AUTO_RANGE,
      '@sveltejs/kit': options.svelteKitVersion ?? DEFAULT_SVELTEKIT_RANGE,
      '@tailwindcss/vite': tailwindVersion,
      tailwindcss: tailwindVersion,
    },
  };
}
