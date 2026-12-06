import { expect, test } from 'bun:test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { INIT_PRESETS, parseInitArguments, resolvePresetSelections } from './init-arguments';
import { buildSvelteKitScaffoldFiles } from './sveltekit-scaffold';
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

  const explicit = parseInitArguments(['--data-provider', 'graphql', '--auth-provider', 'none', '--install']);
  expect(explicit.dataProvider).toBe('graphql');
  expect(explicit.authProvider).toBe('none');
  expect(explicit.installDependencies).toBe(true);
});

test('parseInitArguments rejects unknown presets, providers, and extra positionals', () => {
  expect(() => parseInitArguments(['--preset', 'sveltekit'])).toThrow(/Unknown preset/);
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
    expect(entPkg.devDependencies?.['@sveltejs/kit']).toBeTruthy();
    expect(entPkg.scripts?.['dev']).toBe('vite dev');

    expect(buildSvelteKitScaffoldFiles('demo', { enterprise: true }).map((f) => f.path)).toContain('vite.config.ts');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});
