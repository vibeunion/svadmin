import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertPackedCssReferences, isUnexpectedPackedTestArtifact, packedConsumerDependencies, packedRuntimeOverrides, publishedWorkspaceManifest, stagePublishedPack, stripCssComments, surfaceMinimumRuntimeOverrides } from './check-package-packs';

test('only the shipped customer acceptance test is exempt from the packed test exclusion', () => {
  const shipped = 'blueprints/customer-workspace/tests/workspace.spec.ts';
  expect(isUnexpectedPackedTestArtifact('@svadmin/create', shipped)).toBe(false);
  expect(isUnexpectedPackedTestArtifact('@svadmin/core', shipped)).toBe(true);
  for (const path of [
    'src/workspace.spec.ts',
    'blueprints/customer-workspace/tests/other.spec.ts',
    'blueprints/customer-workspace/tests/workspace.spec.js',
    'blueprints/other/tests/workspace.spec.ts',
    'src/component.test-host.svelte',
    'src/setupTest.ts',
  ]) {
    expect(isUnexpectedPackedTestArtifact('@svadmin/create', path)).toBe(true);
  }
  expect(isUnexpectedPackedTestArtifact('@svadmin/create', 'dist/index.js')).toBe(false);
});

type Manifest = Parameters<typeof packedConsumerDependencies>[2] extends ReadonlyMap<string, infer M>
  ? M
  : never;

test('Surface declared minimum and peer floors agree with the published UI requirements', async () => {
  const surface = await Bun.file(new URL('../packages/surface/package.json', import.meta.url)).json();
  const compatibility = await Bun.file(new URL('../packages/surface/compatibility.json', import.meta.url)).json();
  expect(Object.keys(surface.peerDependencies).sort()).toEqual(['@svadmin/core', '@svadmin/ui', 'svelte']);
  for (const [peer, minimum] of Object.entries<string>(compatibility.minimumSupported)) {
    const range = surface.peerDependencies[peer];
    expect(Bun.semver.satisfies(minimum, range)).toBe(true);
    const manifestPath = peer === 'svelte'
      ? '../node_modules/svelte/package.json'
      : `../packages/${peer.slice('@svadmin/'.length)}/package.json`;
    const current = await Bun.file(new URL(manifestPath, import.meta.url)).json();
    expect(Bun.semver.satisfies(current.version, range)).toBe(true);
  }
  expect(Bun.semver.satisfies('0.52.999', surface.peerDependencies['@svadmin/core'])).toBe(false);
  expect(Bun.semver.satisfies('0.81.1', surface.peerDependencies['@svadmin/core'])).toBe(false);
  expect(Bun.semver.satisfies('0.72.999', surface.peerDependencies['@svadmin/ui'])).toBe(false);
  expect(Bun.semver.satisfies('0.126.1', surface.peerDependencies['@svadmin/ui'])).toBe(false);
  expect(Bun.semver.satisfies('5.59.0', surface.peerDependencies.svelte)).toBe(false);
  expect(compatibility.minimumSupported).toEqual({
    '@svadmin/core': '0.82.0',
    '@svadmin/ui': '0.127.0',
    svelte: '5.59.1',
  });
  expect(compatibility.testedCombinations).toContainEqual({
    name: 'minimum-supported', core: '0.82.0', ui: '0.127.0', svelte: '5.59.1',
  });
});

test('pnpm tarball overrides bind only selected runtime edges and preserve peer and published minimum constraints', () => {
  const manifests = new Map<string, Manifest>([
    ['@svadmin/ui', {
      name: '@svadmin/ui',
      dependencies: { '@svadmin/devtools-contract': 'workspace:*' },
      optionalDependencies: { '@svadmin/editor': 'workspace:*' },
      peerDependencies: { '@svadmin/core': 'workspace:*' },
    }],
    ['@svadmin/devtools-contract', { name: '@svadmin/devtools-contract' }],
    ['@svadmin/editor', { name: '@svadmin/editor' }],
    ['@svadmin/core', { name: '@svadmin/core' }],
  ]);
  const dependencies = {
    '@svadmin/ui': 'file:/packs/ui.tgz',
    '@svadmin/devtools-contract': 'file:/packs/devtools.tgz',
    '@svadmin/core': 'file:/packs/core.tgz',
  };
  expect(packedRuntimeOverrides(dependencies, manifests)).toEqual({
    '@svadmin/ui>@svadmin/devtools-contract': 'file:/packs/devtools.tgz',
  });
  expect(packedRuntimeOverrides({ ...dependencies, '@svadmin/ui': '0.73.0' }, manifests)).toEqual({});
  expect(packedRuntimeOverrides({ ...dependencies, '@svadmin/devtools-contract': '0.1.0' }, manifests)).toEqual({});
  expect(packedRuntimeOverrides({
    ...dependencies, '@svadmin/editor': 'file:/packs/editor.tgz',
  }, manifests)).toEqual({
    '@svadmin/ui>@svadmin/devtools-contract': 'file:/packs/devtools.tgz',
    '@svadmin/ui>@svadmin/editor': 'file:/packs/editor.tgz',
  });
});

function fixture() {
  const manifests = new Map<string, Manifest>([
    ['@svadmin/ui', {
      name: '@svadmin/ui',
      dependencies: { '@svadmin/devtools-contract': 'workspace:*', external: '^2.0.0' },
      peerDependencies: { '@svadmin/core': 'workspace:*', svelte: '^5.59.1' },
      devDependencies: { '@svadmin/ai-elements': 'workspace:*' },
    }],
    ['@svadmin/devtools-contract', {
      name: '@svadmin/devtools-contract',
      dependencies: { '@svadmin/shared': '^1.0.0' },
    }],
    ['@svadmin/shared', {
      name: '@svadmin/shared',
      dependencies: { '@svadmin/devtools-contract': 'workspace:*' },
    }],
    ['@svadmin/core', { name: '@svadmin/core' }],
    ['@svadmin/surface', {
      name: '@svadmin/surface',
      peerDependencies: { '@svadmin/ui': '>=0.73.0 <0.74.0', '@svadmin/core': '^0.53.0' },
    }],
    ['@svadmin/ai-elements', {
      name: '@svadmin/ai-elements',
      peerDependencies: { '@svadmin/core': 'workspace:*' },
    }],
  ]);
  const results = new Map([...manifests.keys()].map((name) => [
    name, { filename: `${name.slice('@svadmin/'.length)}.tgz`, files: [] },
  ]));
  return { manifests, results };
}

test('local runtime closure includes transitive dependencies and required peers, handles cycles', () => {
  const { manifests, results } = fixture();
  const before = JSON.stringify([...manifests]);
  expect(packedConsumerDependencies('/packs', results, manifests, ['@svadmin/ui'])).toEqual({
    '@svadmin/ui': 'file:/packs/ui.tgz',
    '@svadmin/core': 'file:/packs/core.tgz',
    '@svadmin/devtools-contract': 'file:/packs/devtools-contract.tgz',
    '@svadmin/shared': 'file:/packs/shared.tgz',
  });
  expect(JSON.stringify([...manifests])).toBe(before);
});

test('AI Elements and Surface fixtures use complete local tarball closures', () => {
  const { manifests, results } = fixture();
  expect(packedConsumerDependencies('/packs', results, manifests, ['@svadmin/ai-elements'])).toEqual({
    '@svadmin/ai-elements': 'file:/packs/ai-elements.tgz',
    '@svadmin/core': 'file:/packs/core.tgz',
  });
  expect(packedConsumerDependencies('/packs', results, manifests, ['@svadmin/surface']))
    .toHaveProperty('@svadmin/devtools-contract', 'file:/packs/devtools-contract.tgz');
});

test('minimum-supported fixture keeps published versions without traversing newer local packages', () => {
  const { manifests, results } = fixture();
  expect(packedConsumerDependencies('/packs', results, manifests, ['@svadmin/surface'], {
    '@svadmin/ui': '0.73.0',
    '@svadmin/core': '0.53.0',
    svelte: '5.59.1',
  })).toEqual({
    '@svadmin/surface': 'file:/packs/surface.tgz',
    '@svadmin/ui': '0.73.0',
    '@svadmin/core': '0.53.0',
    svelte: '5.59.1',
  });
});

test('minimum Surface runtime snapshot pins only the compatible published UI dependency edge', () => {
  expect(surfaceMinimumRuntimeOverrides).toEqual({
    '@svadmin/ui>@svadmin/devtools': '0.6.12',
  });
  expect(surfaceMinimumRuntimeOverrides).not.toHaveProperty('@svadmin/core');
  expect(surfaceMinimumRuntimeOverrides).not.toHaveProperty('@svadmin/ui');
  expect(Object.values(surfaceMinimumRuntimeOverrides).some((version) => version.startsWith('file:'))).toBe(false);
});

test('optional runtime dependencies remain local without enabling unused optional peers', () => {
  const { manifests, results } = fixture();
  manifests.set('@svadmin/core', {
    name: '@svadmin/core',
    optionalDependencies: { '@svadmin/shared': 'workspace:*' },
    peerDependencies: { '@svadmin/ai-elements': 'workspace:*' },
    peerDependenciesMeta: { '@svadmin/ai-elements': { optional: true } },
  });
  const dependencies = packedConsumerDependencies('/packs', results, manifests, ['@svadmin/core']);
  expect(dependencies).toHaveProperty('@svadmin/shared', 'file:/packs/shared.tgz');
  expect(dependencies).not.toHaveProperty('@svadmin/ai-elements');
});

test('missing local artifacts or manifests fail instead of dropping dependencies', () => {
  const { manifests, results } = fixture();
  results.delete('@svadmin/devtools-contract');
  expect(() => packedConsumerDependencies('/packs', results, manifests, ['@svadmin/ui']))
    .toThrow('@svadmin/devtools-contract: missing tarball');
  manifests.delete('@svadmin/core');
  expect(() => packedConsumerDependencies('/packs', results, manifests, ['@svadmin/ui']))
    .toThrow('@svadmin/core: missing manifest');
});

test('explicit consumer selections cannot leak workspace protocols', () => {
  const { manifests, results } = fixture();
  expect(() => packedConsumerDependencies('/packs', results, manifests, ['@svadmin/ui'], {
    '@svadmin/core': 'workspace:*',
  })).toThrow('cannot use workspace protocol');
});

test('publication replaces workspace shorthand but preserves versions, explicit ranges and peer metadata', () => {
  const manifest = {
    name: 'consumer',
    version: '4.5.6',
    dependencies: { a: 'workspace:*', external: '^9.0.0' },
    optionalDependencies: { a: 'workspace:~' },
    devDependencies: { a: 'workspace:^' },
    peerDependencies: { a: 'workspace:>=1.0.0 <2.0.0' },
    peerDependenciesMeta: { a: { optional: true } },
  };
  const original = structuredClone(manifest);
  expect(publishedWorkspaceManifest(manifest, new Map([['a', '1.2.3']]))).toEqual({
    ...manifest,
    dependencies: { a: '1.2.3', external: '^9.0.0' },
    optionalDependencies: { a: '~1.2.3' },
    devDependencies: { a: '^1.2.3' },
    peerDependencies: { a: '>=1.0.0 <2.0.0' },
  });
  expect(manifest).toEqual(original);
  expect(() => publishedWorkspaceManifest(manifest, new Map())).toThrow('unknown workspace dependency');
});

test('npm strict consumer installs actual local transitive tarballs and preserves peer constraints', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pack-closure-test-'));
  const { manifests, results } = fixture();
  // Use real offline tarballs to verify consumer manifests install cleanly via npm without mutating inner package manifests.
  manifests.set('@svadmin/ui', {
    name: '@svadmin/ui',
    dependencies: { '@svadmin/devtools-contract': 'workspace:*' },
    peerDependencies: { '@svadmin/core': 'workspace:^' },
  });
  manifests.set('@svadmin/devtools-contract', {
    name: '@svadmin/devtools-contract',
    dependencies: { '@svadmin/shared': '1.0.0' },
  });
  manifests.set('@svadmin/shared', { name: '@svadmin/shared' });
  try {
    for (const [name, manifest] of manifests) {
      const artifact = results.get(name);
      expect(artifact).toBeDefined();
      if (!artifact) throw new Error(`missing test artifact: ${name}`);
      const source = join(directory, name.slice('@svadmin/'.length), 'package');
      await mkdir(source, { recursive: true });
      await writeFile(join(source, 'package.json'), JSON.stringify({ ...manifest, version: '1.0.0' }));
      const pack = spawnSync('tar', ['-czf', join(directory, artifact.filename), '-C', join(source, '..'), 'package']);
      expect(pack.status).toBe(0);
      const before = await readFile(join(source, 'package.json'), 'utf8');
      const staged = await stagePublishedPack(directory, {
        filename: artifact.filename, files: [{ path: 'package.json' }],
      }, new Map([...manifests.keys()].map((key) => [key, '1.0.0'])));
      results.set(name, staged);
      expect(await readFile(join(source, 'package.json'), 'utf8')).toBe(before);
    }
    const consumer = join(directory, 'consumer');
    await mkdir(consumer);
    await writeFile(join(consumer, 'package.json'), JSON.stringify({
      private: true,
      dependencies: packedConsumerDependencies(directory, results, manifests, ['@svadmin/ui']),
    }));
    const install = spawnSync('npm', [
      'install', '--offline', '--ignore-scripts', '--strict-peer-deps', '--no-audit', '--no-fund',
    ], { cwd: consumer, encoding: 'utf8', timeout: 20_000 });
    expect(install.status, install.stderr).toBe(0);
    const lock = JSON.parse(await readFile(join(consumer, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, { resolved?: string; peerDependencies?: Record<string, string> }>;
    };
    for (const name of ['ui', 'core', 'devtools-contract', 'shared']) {
      expect(lock.packages[`node_modules/@svadmin/${name}`]?.resolved).toContain(`${name}-1.0.0.tgz`);
    }
    expect(lock.packages['node_modules/@svadmin/ui']?.peerDependencies).toEqual({
      '@svadmin/core': '^1.0.0',
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 30_000);

test('packed CSS @source and relative @import verification enforces tarball path existence and preserves quoted globs', () => {
  const enterpriseFiles = new Set([
    'package.json',
    'dist/index.js',
    'dist/enterprise.css',
    'dist/tailwind.css',
    'dist/components/ApprovalCenter.svelte',
    'styles/enterprise-components.css',
  ]);

  const validCss = [
    '/* Example comment mentioning @source "../src/components"; and @import "./ghost.css"; */',
    '@layer theme, base, components, utilities;',
    '@source "./components";',
    '@source not "./components/**/*.test.*";',
    '@source not "./components/**/*.spec.*";',
    '@source inline("bg-primary text-primary-foreground");',
    '@import "../styles/enterprise-components.css";',
    '@import "@xyflow/svelte/dist/style.css";',
  ].join('\n');

  expect(stripCssComments(validCss)).toContain('@source not "./components/**/*.test.*";');
  expect(() =>
    assertPackedCssReferences('@svadmin/ui-enterprise', 'dist/tailwind.css', validCss, enterpriseFiles),
  ).not.toThrow();

  // Exact regression from @svadmin/ui-enterprise@0.6.0 where styles/tailwind.css pointed to unpackaged ../src/components.
  expect(() =>
    assertPackedCssReferences(
      '@svadmin/ui-enterprise',
      'styles/tailwind.css',
      '@import "./enterprise-components.css";\n@source "../src/components";\n',
      enterpriseFiles,
    ),
  ).toThrow('resolves to "src/components", which is missing from the packed tarball');

  // Uncompiled file extension target (e.g. recipes.ts instead of recipes.js).
  expect(() =>
    assertPackedCssReferences(
      '@svadmin/ui',
      'dist/tailwind.css',
      '@source "./recipes.ts";',
      new Set(['dist/tailwind.css', 'dist/recipes.js']),
    ),
  ).toThrow('resolves to "dist/recipes.ts", which is missing from the packed tarball');

  // Missing relative @import target inside packed stylesheet.
  expect(() =>
    assertPackedCssReferences(
      '@svadmin/ui-enterprise',
      'dist/tailwind.css',
      '@import "./styles/missing.css";',
      enterpriseFiles,
    ),
  ).toThrow('resolves to "dist/styles/missing.css", which is missing from the packed tarball');

  // Escaping package root is always rejected.
  expect(() =>
    assertPackedCssReferences(
      '@svadmin/ui-enterprise',
      'dist/tailwind.css',
      '@source "../../outside";',
      enterpriseFiles,
    ),
  ).toThrow('escapes the package root');
});
