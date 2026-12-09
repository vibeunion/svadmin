import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildEnterpriseStarterFiles } from './enterprise-starter';
import { createProBlocks } from './pro-blocks';
import {
  ADMIN_AI_MANIFEST_FILENAME,
  ADMIN_SCHEMA_FILENAME,
  SCAFFOLD_CONFIG_PATH,
  buildAdminAiManifest,
  buildAdminSchemaJson,
  buildScaffoldPlatformFiles,
  buildSvadminConfigSource,
  checkAdminManifest,
  wireConfigSource,
} from './scaffold-platform';
import { buildSvelteKitScaffoldFiles, resolveSvadminPackageRange } from './sveltekit-scaffold';
import { DATA_PROVIDER_CHOICES } from './project-manifest';

test('config source wires the selected data and auth providers', () => {
  const simpleRest = buildSvadminConfigSource({
    projectName: 'demo-app',
    dataProvider: 'simple-rest',
    authProvider: 'mock',
  });
  expect(simpleRest).toContain("import { createProviderBundle, defineAdminConfig } from '@svadmin/app';");
  expect(simpleRest).toContain("import { createSimpleRestDataProvider } from '@svadmin/simple-rest';");
  expect(simpleRest).toContain("import { mockAuthProvider } from './providers/mockAuth';");
  expect(simpleRest).toContain("name: 'demo-app'");
  expect(simpleRest).toContain('dataProvider,');
  expect(simpleRest).toContain('authProvider: mockAuthProvider,');
  expect(simpleRest).toContain("import { resources } from './resources';");

  const supabase = buildSvadminConfigSource({
    projectName: 'supa',
    dataProvider: 'supabase',
    authProvider: 'supabase',
  });
  expect(supabase).toContain("import { createSupabaseDataProvider } from '@svadmin/supabase';");
  expect(supabase).toContain("import { createSupabaseAuthProvider } from '@svadmin/supabase';");
  expect(supabase).toContain("import { supabaseClient } from './providers/supabase';");
  expect(supabase).toContain('const dataProvider = createSupabaseDataProvider(supabaseClient);');
  expect(supabase).toContain('const authProvider = createSupabaseAuthProvider(supabaseClient);');
  expect(supabase).toContain('authProvider: authProvider,');
  expect(supabase).toContain('VITE_SUPABASE_URL');
});

test('every official provider is wired without a TODO stub', () => {
  for (const choice of DATA_PROVIDER_CHOICES) {
    const source = buildSvadminConfigSource({
      projectName: 'demo',
      dataProvider: choice,
      authProvider: 'none',
    });
    expect(source).not.toContain('TODO');
    expect(source).toContain('const dataProvider');
    expect(source).toContain('/* @svadmin data-provider */');
  }
  const pocketbase = buildSvadminConfigSource({
    projectName: 'demo',
    dataProvider: 'pocketbase',
    authProvider: 'jwt',
  });
  expect(pocketbase).toContain('createPocketBaseDataProvider');
  expect(pocketbase).toContain('createSimpleRestAuthProvider');
});

test('wireConfigSource refuses to replace a non-svadmin config and still creates a blank one', () => {
  const custom = 'export default defineConfig({ name: "legacy" });\n';
  expect(() => wireConfigSource(custom, { projectName: 'demo', dataProvider: 'directus' })).toThrow(/defineAdminConfig/);
  const created = wireConfigSource('', { projectName: 'demo', dataProvider: 'simple-rest' });
  expect(created).toContain('defineAdminConfig');
  expect(created).toContain('createSimpleRestDataProvider');
});

test('wireConfigSource replaces the data provider and keeps auth', () => {
  const original = buildSvadminConfigSource({
    projectName: 'demo',
    dataProvider: 'simple-rest',
    authProvider: 'mock',
  });
  const wired = wireConfigSource(original, { projectName: 'demo', dataProvider: 'directus' });
  expect(wired).toContain('createDirectusDataProvider');
  expect(wired).not.toContain('createSimpleRestDataProvider');
  expect(wired).toContain('mockAuthProvider');
  expect(wired).not.toContain('TODO');
});

test('custom data provider yields a typed placeholder instead of a broken import', () => {
  const source = buildSvadminConfigSource({
    projectName: 'custom',
    dataProvider: 'none',
    authProvider: 'none',
  });
  expect(source).toContain("import type { DataProvider } from '@svadmin/core';");
  expect(source).toContain('const dataProvider: DataProvider = {');
  expect(source).not.toContain('authProvider:');
});

test('AI manifest captures providers, resources, and guardrails', () => {
  const manifest = buildAdminAiManifest({
    projectName: 'shop',
    dataProvider: 'graphql',
    authProvider: 'jwt',
  });
  expect(manifest.version).toBe(1);
  expect(manifest.$schema).toBe(`./${ADMIN_SCHEMA_FILENAME}`);
  expect(manifest.project.name).toBe('shop');
  expect(manifest.project.entrypoints.config).toBe(SCAFFOLD_CONFIG_PATH);
  expect(manifest.project.entrypoints.manifest).toBe(ADMIN_AI_MANIFEST_FILENAME);
  expect(manifest.providers.data).toEqual({
    choice: 'graphql',
    package: '@svadmin/refine-adapter',
    capabilities: ['data', 'graphql'],
  });
  expect(manifest.providers.auth.package).toBe('@svadmin/simple-rest');
  expect(manifest.resources.map((resource) => resource.name)).toEqual(['posts', 'users', 'comments', 'todos']);
  expect(manifest.routes[0]).toEqual({ resource: 'posts', path: '/posts', operations: ['list', 'create', 'edit', 'show', 'delete'] });
  expect(manifest.components.some((component) => component.name === 'AdminApp')).toBe(true);
  expect(manifest.components.find((component) => component.name === 'ResizableGrid')?.import).toBe('@svadmin/ui');
  expect(manifest.components.find((component) => component.name === 'AppFooter')?.import).toBe('@svadmin/ui');
  expect(manifest.components.find((component) => component.name === 'CodeEditor')?.import).toBe('@svadmin/ui/code-editor');
  expect(manifest.components.find((component) => component.name === 'JsonEditor')?.import).toBe('@svadmin/ui/json-editor');
  expect(manifest.components.find((component) => component.name === 'QRCode')?.import).toBe('@svadmin/ui/qr-code');
  expect(manifest.components.find((component) => component.name === 'CodeEditorPresets')?.import).toBe('@svadmin/ui/code-editor/presets');
  expect(manifest.providerCatalog.map((entry) => entry.name)).toContain('pocketbase');
  expect(manifest.providerCatalog.find((entry) => entry.name === 'hasura')?.capabilities).toEqual(['data', 'graphql', 'live']);
  expect(manifest.migration.scaffoldVersion).toBe('0.0.0');
  expect(manifest.migration.notes.length).toBeGreaterThan(0);
  expect(manifest.project.forbiddenImports).toContain('@svadmin/ui/src');
  expect(() => JSON.stringify(manifest)).not.toThrow();
});

test('buildScaffoldPlatformFiles emits the config, manifest, and schema entrypoints', () => {
  const files = buildScaffoldPlatformFiles({
    projectName: 'demo',
    dataProvider: 'simple-rest',
    authProvider: 'mock',
  });
  expect(files.config.path).toBe(SCAFFOLD_CONFIG_PATH);
  expect(files.aiManifest.path).toBe(ADMIN_AI_MANIFEST_FILENAME);
  expect(files.schema.path).toBe(ADMIN_SCHEMA_FILENAME);
  expect(JSON.parse(files.aiManifest.content).version).toBe(1);
  expect(JSON.parse(files.schema.content).$schema).toBe('https://json-schema.org/draft/2020-12/schema');
});

test('buildAdminSchemaJson requires the core manifest fields', () => {
  const schema = buildAdminSchemaJson();
  expect(schema['required']).toEqual(['version', 'project', 'providers', 'resources']);
});

test('checkAdminManifest flags provider core-range mismatches', async () => {
  const projectDirectory = await mkdtemp(join(tmpdir(), 'create-svadmin-provider-meta-'));
  try {
    await mkdir(join(projectDirectory, 'src'), { recursive: true });
    await writeFile(join(projectDirectory, SCAFFOLD_CONFIG_PATH), 'export default {};\n');
    await writeFile(
      join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME),
      `${JSON.stringify(buildAdminAiManifest({ projectName: 'demo', dataProvider: 'simple-rest', authProvider: 'mock' }))}\n`,
    );
    await writeFile(join(projectDirectory, ADMIN_SCHEMA_FILENAME), `${JSON.stringify(buildAdminSchemaJson())}\n`);
    const project = {
      name: 'demo',
      dependencies: { '@svadmin/simple-rest': '^0.11.0', '@svadmin/core': '^0.55.0' },
    };

    const providerDirectory = join(projectDirectory, 'node_modules', '@svadmin', 'simple-rest');
    await mkdir(providerDirectory, { recursive: true });
    await writeFile(
      join(providerDirectory, 'package.json'),
      `${JSON.stringify({ name: '@svadmin/simple-rest', svadmin: { capabilities: ['data'], core: '^0.40.0' } })}\n`,
    );

    const issues = checkAdminManifest(projectDirectory, project);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain('@svadmin/core ^0.40.0');

    await writeFile(
      join(providerDirectory, 'package.json'),
      `${JSON.stringify({ name: '@svadmin/simple-rest', svadmin: { capabilities: ['data'], core: '^0.55.0' } })}\n`,
    );
    expect(checkAdminManifest(projectDirectory, project)).toEqual([]);
  } finally {
    await rm(projectDirectory, { recursive: true, force: true });
  }
});

test('checkAdminManifest is opt-in and validates provider dependencies', async () => {
  const projectDirectory = await mkdtemp(join(tmpdir(), 'create-svadmin-manifest-'));
  const project = {
    name: 'demo',
    dependencies: { '@svadmin/simple-rest': '^0.11.0' },
  };

  try {
    expect(checkAdminManifest(projectDirectory, project)).toEqual([]);

    await mkdir(join(projectDirectory, 'src'), { recursive: true });
    await writeFile(join(projectDirectory, SCAFFOLD_CONFIG_PATH), 'export default {};\n');
    const missing = checkAdminManifest(projectDirectory, project);
    expect(missing).toHaveLength(1);
    expect(missing[0]?.message).toContain(`${ADMIN_AI_MANIFEST_FILENAME} is missing`);

    const manifest = buildAdminAiManifest({
      projectName: 'demo',
      dataProvider: 'simple-rest',
      authProvider: 'mock',
    });
    await writeFile(join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME), `${JSON.stringify(manifest)}\n`);
    await writeFile(join(projectDirectory, ADMIN_SCHEMA_FILENAME), `${JSON.stringify(buildAdminSchemaJson())}\n`);
    expect(checkAdminManifest(projectDirectory, project)).toEqual([]);

    const driftManifest = buildAdminAiManifest({
      projectName: 'demo',
      dataProvider: 'supabase',
      authProvider: 'supabase',
    });
    await writeFile(join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME), `${JSON.stringify(driftManifest)}\n`);
    const drift = checkAdminManifest(projectDirectory, project);
    expect(drift[0]?.message).toContain('@svadmin/supabase');

    await writeFile(join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME), '{ invalid json');
    const invalid = checkAdminManifest(projectDirectory, project);
    expect(invalid[0]?.message).toContain('not valid JSON');
  } finally {
    await rm(projectDirectory, { recursive: true, force: true });
  }
});

test('enterprise starter imports Progress from primitives, queries via DataProvider hooks, and charts range resolves dynamically', () => {
  const files = buildEnterpriseStarterFiles('acme-admin');
  const starterPage = files.find((f) => f.path === 'src/pages/EnterpriseStarterPage.svelte')?.content ?? '';
  const fixturesFile = files.find((f) => f.path === 'src/lib/enterprise-fixtures.ts')?.content ?? '';
  expect(starterPage).toContain("import { Button, Input, Progress } from '@svadmin/ui/primitives';");
  expect(starterPage).not.toMatch(/\bProgress,\s*\n[\s\S]*from '@svadmin\/ui\/pro'/);
  expect(starterPage).toContain("import { useCustom, useList } from '@svadmin/core';");
  expect(starterPage).toContain('useList({');
  expect(starterPage).toContain('useCustom({');
  expect(fixturesFile).toContain('createEnterpriseMockDataProvider');
  expect(fixturesFile).toContain("defineCommand('enterprise.telemetry'");

  const workspaceVersion = (name: string): string => {
    const manifest = JSON.parse(readFileSync(join(import.meta.dir, `../../../packages/${name}/package.json`), 'utf8')) as { version: string };
    return `^${manifest.version}`;
  };
  const chartsRange = resolveSvadminPackageRange('@svadmin/charts');
  expect(chartsRange).toBe(workspaceVersion('charts'));
  const devtoolsRange = resolveSvadminPackageRange('@svadmin/devtools');
  expect(devtoolsRange).toBe(workspaceVersion('devtools'));

  const proBlocks = createProBlocks('^0.142.1');
  const analysis = proBlocks.find((b) => b.name === 'analysis');
  expect(analysis?.requires).toEqual(['@svadmin/ui', '@svadmin/charts']);
});

test('SvelteKit scaffold wires SSR hydration, DevTools Vite plugin, progressive form actions, and health proxy bypass', () => {
  const files = buildSvelteKitScaffoldFiles('demo-kit', { ssr: true, enterprise: true });
  const byPath = new Map(files.map((f) => [f.path, f.content]));

  const viteConfig = byPath.get('vite.config.ts') ?? '';
  expect(viteConfig).toContain("'^/api/(?!health");
  expect(viteConfig).not.toContain("'/api':");
  expect(viteConfig).toContain("import('@svadmin/devtools/vite')");
  expect(viteConfig).toContain('svadminDevtoolsVitePlugin');

  const hooksServer = byPath.get('src/hooks.server.ts') ?? '';
  expect(hooksServer).toContain("from '@svadmin/sveltekit/ssr'");
  expect(hooksServer).toContain('composeSvelteKitHandles');
  expect(hooksServer).toContain('createSvelteKitHandle');
  expect(hooksServer).toContain("event.url.pathname === '/api/health'");

  const rootLayoutServer = byPath.get('src/routes/+layout.server.ts') ?? '';
  expect(rootLayoutServer).toContain('createAdminLayoutServerLoad');
  expect(rootLayoutServer).toContain('dehydrateAdminState');
  expect(rootLayoutServer).toContain('translations');

  const rootLayout = byPath.get('src/routes/+layout.svelte') ?? '';
  expect(rootLayout).not.toContain('setLocale(');
  expect(rootLayout).not.toContain('setTheme(');
  expect(rootLayout).not.toContain('setColorTheme(');
  expect(rootLayout).not.toContain('$effect(');
  expect(rootLayout).toContain('<ConfigProvider');
  expect(rootLayout).toContain('createI18nScope');
  expect(rootLayout).toContain('provideI18nScope');
  expect(rootLayout).toContain('provideThemeScope');

  const resourcesLayout = byPath.get('src/routes/resources/+layout.svelte') ?? '';
  expect(resourcesLayout).toContain('<Layout');

  const resourceListPage = byPath.get('src/routes/resources/[resource]/+page.svelte') ?? '';
  expect(resourceListPage).toContain('dataSource={data.records}');
  expect(resourceListPage).toContain('<AutoTable');

  const createPage = byPath.get('src/routes/resources/[resource]/create/+page.svelte') ?? '';
  expect(createPage).toContain("from '$app/forms'");
  expect(createPage).toContain("from '@svadmin/sveltekit'");
  expect(createPage).toContain('createFormActionBridge');
  expect(createPage).toContain('serializeFormActionPayload');
  expect(createPage).toContain('multipart/form-data');
  expect(createPage).toContain('type="file"');
  expect(createPage).toContain('use:enhance');
  expect(createPage).toContain('<AutoForm');
  expect(createPage).toContain('method="POST"');

  const editPage = byPath.get('src/routes/resources/[resource]/[id]/edit/+page.svelte') ?? '';
  expect(editPage).toContain("from '$app/forms'");
  expect(editPage).toContain("from '@svadmin/sveltekit'");
  expect(editPage).toContain('createFormActionBridge');
  expect(editPage).toContain('serializeFormActionPayload');
  expect(editPage).toContain('multipart/form-data');
  expect(editPage).toContain('use:enhance');
  expect(editPage).toContain('action="?/update"');
  expect(editPage).toContain('action="?/delete"');
  expect(editPage).toContain('<AutoForm');

  const serverHelper = byPath.get('src/lib/server/data-provider.ts') ?? '';
  expect(serverHelper).toContain('resolveServerDataProvider');
  expect(serverHelper).toContain('dataProviderName');

  const resourceServer = byPath.get('src/routes/resources/[resource]/+page.server.ts') ?? '';
  expect(resourceServer).toContain('resolveServerDataProvider');
  expect(resourceServer).toContain("from '@svadmin/sveltekit/server'");
});