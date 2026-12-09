import { expect, test } from 'bun:test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { INIT_PRESETS, parseInitArguments, resolvePresetSelections } from './init-arguments';
import { applySvelteKitPackageJson, buildSvelteKitScaffoldFiles } from './sveltekit-scaffold';
import { createProjectPackageJson, loadScaffoldManifest } from './project-manifest';
import { ADMIN_AI_MANIFEST_FILENAME, ADMIN_SCHEMA_FILENAME, SCAFFOLD_CONFIG_PATH } from './scaffold-platform';

const cliEntry = resolve(import.meta.dir, 'index.ts');

test('parseInitArguments captures presets, providers, and install flags', () => {
  const preset = parseInitArguments(['my-app', '--preset', 'supabase', '--no-install']);
  expect(preset.projectName).toBe('my-app');
  expect(preset.preset).toBe('supabase');
  expect(preset.installDependencies).toBe(false);

  const proPreset = parseInitArguments(['pro-app', '--preset', 'pro', '--from-openapi', './api.json']);
  expect(proPreset.preset).toBe('pro');
  expect(proPreset.fromOpenApi).toBe('./api.json');

  const entKit = parseInitArguments(['ent-app', '--preset', 'enterprise', '--framework', 'sveltekit']);
  expect(entKit.preset).toBe('enterprise');
  expect(entKit.framework).toBe('sveltekit');

  const eqKit = parseInitArguments(['--framework=vite']);
  expect(eqKit.framework).toBe('vite');

  const eqMinimal = parseInitArguments(['--preset=minimal', '--data-provider=none', '--auth-provider=none']);
  expect(eqMinimal.preset).toBe('minimal');
  expect(eqMinimal.dataProvider).toBe('none');
  expect(eqMinimal.authProvider).toBe('none');

  const eqTemplate = parseInitArguments(['--template=enterprise', '--locale=zh-CN']);
  expect(eqTemplate.preset).toBe('enterprise');
  expect(eqTemplate.locale).toBe('zh-CN');

  const litePreset = parseInitArguments(['lite-app', '--preset', 'lite']);
  expect(litePreset.preset).toBe('lite');
  expect(resolvePresetSelections(litePreset)).toEqual(INIT_PRESETS.lite);
  expect(resolvePresetSelections({ preset: 'minimal' })).toEqual(INIT_PRESETS.minimal);

  const explicit = parseInitArguments(['--data-provider', 'graphql', '--auth-provider', 'none', '--install']);
  expect(explicit.dataProvider).toBe('graphql');
  expect(explicit.authProvider).toBe('none');
  expect(explicit.installDependencies).toBe(true);
});

test('parseInitArguments rejects unknown presets, providers, and extra positionals', () => {
  expect(() => parseInitArguments(['--preset', 'sveltekit'])).toThrow(/Unknown preset/);
  expect(() => parseInitArguments(['--preset='])).toThrow(/requires a value/);
  expect(() => parseInitArguments(['--template='])).toThrow(/requires a value/);
  expect(() => parseInitArguments(['--framework', 'next'])).toThrow(/Unknown framework/);
  expect(() => parseInitArguments(['--data-provider', 'mysql'])).toThrow(/Unknown data provider/);
  expect(() => parseInitArguments(['--auth-provider', 'oidc'])).toThrow(/Unknown auth provider/);
  expect(() => parseInitArguments(['a', 'b'])).toThrow(/Unexpected argument/);
  expect(() => parseInitArguments(['--preset'])).toThrow(/requires a value/);
});

test('resolvePresetSelections applies presets and explicit overrides', () => {
  expect(resolvePresetSelections({ preset: 'rest' })).toEqual(INIT_PRESETS.rest);
  expect(resolvePresetSelections({ preset: 'supabase', authProvider: 'none' }))
    .toEqual({ dataProvider: 'supabase', authProvider: 'none' });
  expect(resolvePresetSelections({ dataProvider: 'simple-rest', authProvider: 'mock' }))
    .toEqual({ dataProvider: 'simple-rest', authProvider: 'mock' });
  expect(resolvePresetSelections({ dataProvider: 'simple-rest' })).toBeUndefined();
  expect(resolvePresetSelections({})).toBeUndefined();
});

test('init runs non-interactively with a preset and writes platform files', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'create-svadmin-preset-'));
  const projectDirectory = join(parent, 'rest-app');
  try {
    const run = spawnSync(process.execPath, [cliEntry, projectDirectory, '--preset', 'rest', '--no-install'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    expect(run.status).toBe(0);
    expect(existsSync(join(projectDirectory, SCAFFOLD_CONFIG_PATH))).toBe(true);
    expect(existsSync(join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME))).toBe(true);
    expect(existsSync(join(projectDirectory, ADMIN_SCHEMA_FILENAME))).toBe(true);
    expect(existsSync(join(projectDirectory, 'src/providers/supabase.ts'))).toBe(false);
    expect(existsSync(join(projectDirectory, 'patches/bits-ui@2.22.0.patch'))).toBe(true);

    const manifest = JSON.parse(readFileSync(join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME), 'utf8'));
    expect(manifest.providers.data.choice).toBe('simple-rest');
    expect(manifest.providers.auth.choice).toBe('jwt');

    const config = readFileSync(join(projectDirectory, SCAFFOLD_CONFIG_PATH), 'utf8');
    expect(config).toContain("import { createSimpleRestDataProvider } from '@svadmin/simple-rest';");
    expect(config).toContain('createSimpleRestAuthProvider');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('init supports --preset simple, --preset pro, and --from-openapi code generation', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'create-svadmin-pro-'));
  const openApiPath = join(parent, 'openapi.json');
  writeFileSync(
    openApiPath,
    JSON.stringify({
      openapi: '3.0.3',
      info: { title: 'Sample API', version: '1.0.0' },
      paths: {
        '/invoices': {
          get: { responses: { '200': { description: 'ok' } } },
        },
      },
      components: {
        schemas: {
          Invoice: {
            type: 'object',
            required: ['id', 'number'],
            properties: {
              id: { type: 'string' },
              number: { type: 'string' },
              total: { type: 'number' },
            },
          },
        },
      },
    }),
  );

  const proDir = join(parent, 'pro-app');
  const simpleDir = join(parent, 'simple-app');
  try {
    const simpleRun = spawnSync(process.execPath, [cliEntry, simpleDir, '--preset', 'simple', '--no-install'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    expect(simpleRun.status).toBe(0);
    const simpleManifest = JSON.parse(readFileSync(join(simpleDir, ADMIN_AI_MANIFEST_FILENAME), 'utf8'));
    expect(simpleManifest.providers.data.choice).toBe('simple-rest');
    expect(simpleManifest.providers.auth.choice).toBe('mock');

    const proRun = spawnSync(
      process.execPath,
      [cliEntry, proDir, '--preset', 'pro', '--from-openapi', openApiPath, '--no-install'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    expect(proRun.status).toBe(0);
    expect(existsSync(join(proDir, 'svadmin.preferences.json'))).toBe(true);
    expect(existsSync(join(proDir, 'src/svadmin.preferences.json'))).toBe(true);
    expect(existsSync(join(proDir, 'src/resources'))).toBe(true);
    const proApp = readFileSync(join(proDir, 'src/App.svelte'), 'utf8');
    expect(proApp).toContain('initialPreferences');
    expect(proApp).toContain('keepAliveTabs');
    expect(proApp).toContain('enableLockScreen');
    expect(proApp).toContain('pageRoutes={proCustomRoutes}');
    expect(existsSync(join(proDir, 'src/pages/ProCrudWorkspace.svelte'))).toBe(true);
    expect(existsSync(join(proDir, 'src/lib/pro-routes.ts'))).toBe(true);
    const proWorkspace = readFileSync(join(proDir, 'src/pages/ProCrudWorkspace.svelte'), 'utf8');
    expect(proWorkspace).toContain('<AutoTable');
    expect(proWorkspace).toContain('<ProForm');
    expect(proWorkspace).toContain('<PageContainer');
    expect(proWorkspace).not.toContain('fetch(');
    const proPkg = JSON.parse(readFileSync(join(proDir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
    expect(proPkg.scripts?.['mock']).toBeTruthy();

    const entDir = join(parent, 'enterprise-kit-app');
    const entRun = spawnSync(
      process.execPath,
      [cliEntry, entDir, '--preset', 'enterprise', '--framework', 'sveltekit', '--no-install'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    expect(entRun.status).toBe(0);
    expect(existsSync(join(entDir, 'svelte.config.js'))).toBe(true);
    expect(existsSync(join(entDir, 'src/app.html'))).toBe(true);
    expect(existsSync(join(entDir, 'src/lib/router.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/+layout.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/+layout.server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/+layout.svelte'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/[...path]/+page.svelte'))).toBe(true);
    const entVite = readFileSync(join(entDir, 'vite.config.ts'), 'utf8');
    expect(entVite).toContain('sveltekit()');
    expect(entVite).toContain('@tailwindcss/vite');
    expect(entVite).toContain('@svadmin/create/vite-mock-plugin');
    expect(existsSync(join(entDir, 'src/app.d.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/hooks.server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/resources/[resource]/+page.server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/resources/[resource]/create/+page.server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/resources/[resource]/[id]/edit/+page.server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/pages/EnterpriseStarterPage.svelte'))).toBe(true);
    expect(existsSync(join(entDir, 'src/lib/enterprise-routes.ts'))).toBe(true);
    const entApp = readFileSync(join(entDir, 'src/App.svelte'), 'utf8');
    expect(entApp).toContain('menuLoader');
    expect(entApp).toContain('pageRoutes={enterpriseCustomRoutes}');
    expect(entApp).toContain('createAppRouter');
    expect(entApp).toContain('{routerProvider}');
    const entPrefs = JSON.parse(readFileSync(join(entDir, 'svadmin.preferences.json'), 'utf8')) as {
      navigation?: string;
      showWatermark?: boolean;
      searchableSidebar?: boolean;
      borderRadiusPx?: number;
      fontSizePx?: number;
      densityPreset?: string;
    };
    expect(entPrefs.navigation).toBe('mix');
    expect(entPrefs.showWatermark).toBe(true);
    expect(entPrefs.searchableSidebar).toBe(true);
    expect(entPrefs.borderRadiusPx).toBe(6);
    expect(entPrefs.fontSizePx).toBe(14);
    expect(entPrefs.densityPreset).toBe('default');
    const entPkg = JSON.parse(readFileSync(join(entDir, 'package.json'), 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; scripts?: Record<string, string> };
    expect(entPkg.dependencies?.['@svadmin/sveltekit']).toBeTruthy();
    expect(entPkg.dependencies?.['@svadmin/charts']).toBeTruthy();
    expect(entPkg.devDependencies?.['@sveltejs/kit']).toBeTruthy();
    expect(entPkg.scripts?.['dev']).toBe('vite dev');

    // Enterprise starter charts use array datasets (not invalid AreaPoint[] inside series)
    const starterContent = readFileSync(join(entDir, 'src/pages/EnterpriseStarterPage.svelte'), 'utf8');
    expect(starterContent).toContain('<AreaChart data={telemetrySeries}');
    expect(starterContent).toContain('<BarChart data={regionThroughput}');
    expect(starterContent).not.toContain('series={[{ name: \'RPS\', data: telemetrySeries }]}');
    expect(existsSync(join(entDir, 'src/pages/enterprise/MonitorPage.svelte'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/api/health/+server.ts'))).toBe(true);
    expect(existsSync(join(entDir, 'src/routes/starter/[slug]/+page.svelte'))).toBe(true);

    const ssrKitFiles = buildSvelteKitScaffoldFiles('demo', { enterprise: true, ssr: true });
    const ssrKitPaths = ssrKitFiles.map((f) => f.path);
    expect(ssrKitPaths).toContain('vite.config.ts');
    expect(ssrKitPaths).toContain('src/hooks.server.ts');
    expect(ssrKitPaths).toContain('src/routes/starter/[slug]/+page.svelte');
    expect(ssrKitPaths).toContain('src/routes/resources/+page.svelte');
    expect(ssrKitPaths).toContain('src/routes/resources/[resource]/+page.ts');
    expect(ssrKitPaths).toContain('src/routes/resources/[resource]/+page.svelte');
    expect(ssrKitPaths).toContain('src/routes/resources/[resource]/create/+page.svelte');
    expect(ssrKitPaths).toContain('src/routes/resources/[resource]/[id]/+page.svelte');
    expect(ssrKitPaths).toContain('src/routes/resources/[resource]/[id]/edit/+page.svelte');

    const scaffoldManifest = loadScaffoldManifest(resolve(import.meta.dir, '..', 'scaffold-manifest.json'));
    const basePkg = createProjectPackageJson(scaffoldManifest, {
      projectName: 'kit-demo',
      dataProvider: 'simple-rest',
      authProvider: 'jwt',
    });
    const kitPkg = applySvelteKitPackageJson(basePkg);
    const sveltekitPkgJson = JSON.parse(readFileSync(resolve(import.meta.dir, '../../sveltekit/package.json'), 'utf8')) as { version: string };
    expect(kitPkg.devDependencies['@sveltejs/kit']).toBe('^3.0.0');
    expect(kitPkg.devDependencies['@tailwindcss/vite']).toBeTruthy();
    expect(kitPkg.devDependencies['tailwindcss']).toBeTruthy();
    expect(kitPkg.dependencies['@svadmin/sveltekit']).toBe(`^${sveltekitPkgJson.version}`);

    // --registry wiring persists .npmrc
    const regDir = join(parent, 'reg-app');
    const regRun = spawnSync(
      process.execPath,
      [cliEntry, regDir, '--preset', 'rest', '--registry', 'https://npm.custom.test', '--no-install'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    expect(regRun.status).toBe(0);
    expect(readFileSync(join(regDir, '.npmrc'), 'utf8')).toContain('registry=https://npm.custom.test');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});
