import { spawn, spawnSync } from 'node:child_process';
import type { SpawnSyncReturns } from 'node:child_process';
import { access, cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { basename, dirname, join, posix, resolve } from 'node:path';
import { AI_ELEMENT_PARITY } from '../packages/ai-elements/src/parity-manifest.js';

interface PackFile {
  path: string;
}

interface PackResult {
  filename: string;
  files: PackFile[];
}

interface PackageExpectation {
  directory: string;
  name: string;
  requiredFiles: string[];
  // 明确不能出现在发布 tarball 中的文件（例如仅用于本地编译的样式输入）。
  excludedFiles?: string[];
  contentAssertions?: Array<{
    path: string;
    includes?: string[];
    excludes?: string[];
  }>;
}

interface PackageManifest {
  name: string;
  version?: string;
  main?: string;
  types?: string;
  svelte?: string;
  bin?: string | Record<string, string>;
  exports?: unknown;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

interface WorkspacePackage {
  directory: string;
  manifest: PackageManifest;
}

interface PackedCliExpectation {
  args: string[];
  cwd: string;
  expectedStatus: number;
  label: string;
  outputIncludes: string[];
}

interface PackedScaffoldDependencies {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

interface PackedCliFixtures {
  cleanDirectory: string;
  driftDirectory: string;
  driftSource: string;
}

const repositoryRoot = resolve(import.meta.dir, '..');
const packagesRoot = join(repositoryRoot, 'packages');
const tscPath = join(repositoryRoot, 'node_modules', '@typescript', 'native', 'bin', 'tsc');
const aiElementsConsumerFixture = join(repositoryRoot, 'scripts', 'fixtures', 'ai-elements-packed-consumer');
const pnpmVersion = '11.11.0';
const packedCliTimeoutMs = 15_000;
const packedInstallTimeoutMs = 120_000;
const optionalMarkdownPeers = ['highlight.js', 'isomorphic-dompurify', 'marked', 'marked-highlight'] as const;
const expectations: PackageExpectation[] = [
  {
    directory: 'packages/ai-elements',
    name: '@svadmin/ai-elements',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/contracts.js',
      'dist/contracts.d.ts',
      'dist/generated-components.js',
      'dist/generated-components.d.ts',
      'dist/parity-manifest.js',
      'dist/parity-manifest.d.ts',
      'dist/components/context/index.js',
      'dist/components/context/index.d.ts',
      'dist/components/context/Context.svelte',
      'dist/components/context/Context.svelte.d.ts',
      'dist/components/context/context-state.svelte.js',
      'dist/components/context/context-state.svelte.d.ts',
      'dist/components/loader/index.js',
      'dist/components/loader/index.d.ts',
      'dist/components/copy-button/index.js',
      'dist/components/copy-button/index.d.ts',
      'dist/components/Response.svelte',
      'dist/components/Response.svelte.d.ts',
      'dist/ai.css',
    ],
    contentAssertions: [
      {
        path: 'dist/ai.theme.css',
        includes: ['@import "./ai.css";'],
        excludes: ['@source', '@theme', '@apply', '@import "tailwindcss"'],
      },
    ],
  },
  {
    directory: 'packages/ui',
    name: '@svadmin/ui',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/components/AdminApp.svelte',
      'dist/components/AdminApp.svelte.d.ts',
      'dist/component-registry.d.svelte.ts',
      'dist/components/LazyPage.svelte',
      'dist/components/LazyPage.svelte.d.ts',
      'dist/components/AboutSettings.svelte',
      'dist/tailwind.css',
      'dist/styles/tokens.css',
      'dist/styles/base.css',
      'dist/styles/component-tokens.css',
      'dist/styles/anatomy.css',
      'dist/styles/anatomy/actions-and-badges.css',
      'dist/styles/anatomy/inputs-and-dialogs.css',
      'dist/styles/anatomy/selection-and-menus.css',
      'dist/styles/anatomy/content-and-metrics.css',
      'dist/styles/anatomy/activity-and-auth.css',
      'dist/styles/anatomy/pickers-and-navigation.css',
      'dist/styles/anatomy/shell-and-panels.css',
      'dist/styles/aliases.css',
    ],
    contentAssertions: [
      {
        path: 'dist/component-registry.d.svelte.ts',
        includes: ["export * from './component-registry.svelte.js';"],
      },
      {
        path: 'dist/components/AboutSettings.svelte',
        includes: ['const buildVersion = ', 'const version = $derived(suppliedVersion ?? ('],
        excludes: ['__SVADMIN_VERSION__'],
      },
      {
        path: 'dist/tailwind.css',
        includes: [
          '@layer theme, base, components, utilities;',
          '@source "./components";',
          '@source "./recipes.js";',
          '@theme inline',
          '--color-primary:var(--primary);',
        ],
        excludes: ['--color-*: initial', '@apply', '@import "tailwindcss"'],
      },
      {
        path: 'dist/styles/anatomy.css',
        includes: ['@import "./anatomy/actions-and-badges.css";', '@import "./anatomy/shell-and-panels.css";'],
        excludes: ['@theme', '@source', '@apply', '@import "tailwindcss"', 'dist/components.css'],
      },
      {
        path: 'dist/styles/anatomy/shell-and-panels.css',
        includes: ['@layer components', 'svadmin-app-shell', 'svadmin-filter-toolbar'],
        excludes: ['@theme', '@source', '@apply', '@import "tailwindcss"', 'dist/components.css', 'svadmin-page-header__title'],
      },
    ],
  },
  {
    directory: 'packages/ui-enterprise',
    name: '@svadmin/ui-enterprise',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/enterprise.css',
      'dist/tailwind.css',
      'styles/enterprise-components.css',
    ],
    // styles/tailwind.css 只是本地 Tailwind 编译器输入，不应随 npm 包发布。
    excludedFiles: ['styles/tailwind.css'],
    contentAssertions: [
      {
        path: 'dist/enterprise.css',
        excludes: ['@theme', '@source', '@apply', '@import "tailwindcss"'],
      },
      {
        path: 'dist/tailwind.css',
        includes: [
          '@layer theme, base, components, utilities;',
          '@source "./components";',
          '@import "../styles/enterprise-components.css";',
          '@custom-variant dark',
        ],
        excludes: ['../src/components', '@apply', '@import "tailwindcss"'],
      },
    ],
  },
  {
    directory: 'packages/editor',
    name: '@svadmin/editor',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/components/Editor.svelte',
      'dist/components/Editor.svelte.d.ts',
      'dist/styles/editor.css',
    ],
  },
  {
    directory: 'packages/flow',
    name: '@svadmin/flow',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/components/FlowCanvas.svelte',
      'dist/components/FlowCanvas.svelte.d.ts',
      'dist/components/FlowPalette.svelte',
      'dist/components/FlowPalette.svelte.d.ts',
      'dist/flow.css',
      'README.md',
    ],
    contentAssertions: [
      {
        path: 'dist/flow.css',
        includes: ["@import '@xyflow/svelte/dist/style.css' layer(base);"],
      },
    ],
  },
  {
    directory: 'packages/lite',
    name: '@svadmin/lite',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/components/LiteForm.svelte',
      'dist/components/LiteForm.svelte.d.ts',
      'dist/components/layout/LiteMenuList.svelte',
      'dist/components/layout/LiteMenuList.svelte.d.ts',
      'dist/fragment-id.js',
      'dist/fragment-id.d.ts',
      'dist/lite.css',
      'dist/enhance.js',
    ],
    contentAssertions: [
      {
        path: 'dist/lite.css',
        includes: ['.lite-confirm-target:target'],
        excludes: ['display: grid', 'gap:', '.lite-confirm-details'],
      },
      {
        path: 'dist/components/LiteTable.svelte',
        includes: ['lite-confirm-target', 'method="POST"'],
        excludes: ['<details', '<summary', 'onclick='],
      },
      {
        path: 'dist/enhance.js',
        includes: ['window.location.hash = closedTarget.id'],
        excludes: ['=>', 'const ', 'let ', 'onclick='],
      },
    ],
  },
  {
    directory: 'packages/auth-utils',
    name: '@svadmin/auth-utils',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/password.js',
      'dist/password.d.ts',
      'dist/session.js',
      'dist/session.d.ts',
      'dist/totp.js',
      'dist/totp.d.ts',
    ],
  },
  {
    directory: 'packages/sso',
    name: '@svadmin/sso',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts'],
  },
  {
    directory: 'packages/create-svadmin',
    name: '@svadmin/create',
    requiredFiles: [
      'dist/index.js',
      'scaffold-manifest.json',
      'guidance/AGENTS.md',
      'guidance/DESIGN.md',
      'template/src/App.svelte',
      'template/vite.config.ts',
      'blueprints/customer-workspace/tests/workspace.spec.ts',
    ],
  },
  {
    directory: 'packages/devtools-contract',
    name: '@svadmin/devtools-contract',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts', 'README.md'],
  },
  {
    directory: 'packages/app',
    name: '@svadmin/app',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts', 'README.md'],
  },
  {
    directory: 'packages/devtools',
    name: '@svadmin/devtools',
    requiredFiles: ['dist/index.js', 'dist/index.d.ts', 'README.md'],
  },
  {
    directory: 'packages/surface',
    name: '@svadmin/surface',
    requiredFiles: [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/svelte.js',
      'dist/svelte.d.ts',
      'dist/components/SurfaceRenderer.svelte',
      'dist/components/SurfaceRenderer.svelte.d.ts',
      'compatibility.json',
      'README.md',
    ],
  },
];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

// CSS entries document host usage in header comments, so assertions must inspect
// real stylesheet statements while preserving `/*` sequences inside quoted globs.
export function stripCssComments(content: string): string {
  let output = '';
  for (let index = 0; index < content.length;) {
    if (content.startsWith('/*', index)) {
      const closeIndex = content.indexOf('*/', index + 2);
      if (closeIndex < 0) break;
      output += ' ';
      index = closeIndex + 2;
      continue;
    }
    const char = content[index];
    if (char === '"' || char === "'") {
      const quote = char;
      output += quote;
      index += 1;
      while (index < content.length) {
        const current = content[index] ?? '';
        output += current;
        index += 1;
        if (current === '\\' && index < content.length) {
          output += content[index] ?? '';
          index += 1;
          continue;
        }
        if (current === quote) break;
      }
      continue;
    }
    output += char ?? '';
    index += 1;
  }
  return output;
}

function staticCssSourcePrefix(specifier: string): string {
  const segments = specifier.split('/');
  const staticSegments: string[] = [];
  for (const segment of segments) {
    if (/[*?[\]{}]/u.test(segment)) break;
    staticSegments.push(segment);
  }
  return staticSegments.length > 0 ? staticSegments.join('/') : '.';
}

function tarballHasPathOrDirectory(filePaths: ReadonlySet<string>, target: string): boolean {
  if (target === '.' || target === '') return filePaths.size > 0;
  const clean = target.replace(/\/+$/u, '');
  if (filePaths.has(clean)) return true;
  const prefix = `${clean}/`;
  for (const entry of filePaths) {
    if (entry.startsWith(prefix)) return true;
  }
  return false;
}

export function assertPackedCssReferences(
  packageName: string,
  cssPath: string,
  cssContent: string,
  filePaths: ReadonlySet<string>,
): void {
  const normalizedCssPath = cssPath.replace(/\\/gu, '/').replace(/^\.\//u, '');
  const cssDirectory = posix.dirname(normalizedCssPath);
  const stripped = stripCssComments(cssContent);

  for (const match of stripped.matchAll(/@source\s+(not\s+)?(?:inline\s*\([^)]*\)|(["'])([^"']+)\2)\s*;/gu)) {
    const specifier = match[3]?.trim();
    if (specifier === undefined) continue;
    const isNegated = Boolean(match[1]);
    const directiveLabel = `@source ${isNegated ? 'not ' : ''}${JSON.stringify(specifier)}`;
    assert(
      !specifier.startsWith('/'),
      `${packageName}: ${normalizedCssPath} ${directiveLabel} must not use an absolute path`,
    );
    const prefix = staticCssSourcePrefix(specifier);
    const target = posix.normalize(posix.join(cssDirectory, prefix)).replace(/\/+$/u, '');
    assert(
      target !== '..' && !target.startsWith('../'),
      `${packageName}: ${normalizedCssPath} ${directiveLabel} escapes the package root (-> ${target})`,
    );
    assert(
      tarballHasPathOrDirectory(filePaths, target),
      `${packageName}: ${normalizedCssPath} ${directiveLabel} resolves to "${target}", which is missing from the packed tarball`,
    );
  }

  for (const match of stripped.matchAll(
    /@import\s+(?:url\(\s*(?:(["'])([^"']+)\1|([^\s)"']+))\s*\)|(["'])([^"']+)\4)[^;]*;/gu,
  )) {
    const specifier = (match[2] ?? match[3] ?? match[5] ?? '').trim();
    if (specifier.length === 0) continue;
    assert(
      !specifier.startsWith('/'),
      `${packageName}: ${normalizedCssPath} @import ${JSON.stringify(specifier)} must not use an absolute path`,
    );
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) continue;
    const target = posix.normalize(posix.join(cssDirectory, specifier));
    assert(
      target !== '..' && !target.startsWith('../'),
      `${packageName}: ${normalizedCssPath} @import ${JSON.stringify(specifier)} escapes the package root (-> ${target})`,
    );
    assert(
      filePaths.has(target),
      `${packageName}: ${normalizedCssPath} @import ${JSON.stringify(specifier)} resolves to "${target}", which is missing from the packed tarball`,
    );
  }
}

function isTestArtifactPath(path: string): boolean {
  const fileName = basename(path);

  return (
    /[.-](?:test|spec)(?:[.-]|$)/i.test(fileName) ||
    /(?:^|[.-])test-host(?:[.-]|$)/i.test(fileName) ||
    /TestHost(?:[.-]|$)/.test(fileName) ||
    /^setupTest(?:[.-]|$)/.test(fileName)
  );
}

export function isUnexpectedPackedTestArtifact(packageName: string, path: string): boolean {
  if (packageName === '@svadmin/create' && path === 'blueprints/customer-workspace/tests/workspace.spec.ts')
    return false;
  return isTestArtifactPath(path);
}

function parsePackResult(output: string, packageName: string): PackResult {
  const parsed: unknown = JSON.parse(output);
  const entries: readonly unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null
      ? Object.values(parsed)
      : [];
  assert(entries.length === 1, `${packageName}: npm pack did not return one result`);

  const result: unknown = entries[0];
  assert(typeof result === 'object' && result !== null, `${packageName}: invalid npm pack result`);

  const filename = Reflect.get(result, 'filename');
  const files = Reflect.get(result, 'files');
  assert(typeof filename === 'string', `${packageName}: npm pack result has no filename`);
  assert(Array.isArray(files), `${packageName}: npm pack result has no file list`);

  const parsedFiles = files.map((file: unknown) => {
    assert(typeof file === 'object' && file !== null, `${packageName}: invalid npm pack file entry`);
    const path = Reflect.get(file, 'path');
    assert(typeof path === 'string', `${packageName}: npm pack file entry has no path`);
    return { path };
  });

  return { filename, files: parsedFiles };
}

function collectExportTargets(value: unknown, targets: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith('./') && !value.includes('*')) targets.add(value.slice(2));
    return;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return;
  for (const nested of Object.values(value)) collectExportTargets(nested, targets);
}

function collectManifestTargets(manifest: PackageManifest): string[] {
  const targets = new Set<string>();
  for (const target of [manifest.main, manifest.types, manifest.svelte]) {
    if (typeof target === 'string' && !target.includes('*')) {
      targets.add(target.replace(/^\.\//, ''));
    }
  }

  if (typeof manifest.bin === 'string') {
    targets.add(manifest.bin.replace(/^\.\//, ''));
  } else if (manifest.bin) {
    for (const target of Object.values(manifest.bin)) {
      targets.add(target.replace(/^\.\//, ''));
    }
  }

  collectExportTargets(manifest.exports, targets);
  return [...targets].sort();
}

function assertUiDependencyContract(manifest: PackageManifest): void {
  const dependencies = manifest.dependencies ?? {};

  assert(
    dependencies['svelte-sonner'] === '^1.2.3' ||
      dependencies['svelte-sonner'] === '^1.2.1' ||
      dependencies['svelte-sonner'] === '^1.1.1',
    '@svadmin/ui: toast runtime must use the Svelte 5-compatible svelte-sonner@^1.1.1',
  );
  assert(
    !('sonner-svelte' in dependencies),
    '@svadmin/ui: deprecated Svelte 4-only sonner-svelte must not be published',
  );
  assert(
    !('cmdk-sv' in dependencies),
    '@svadmin/ui: cmdk-sv must not reintroduce the Svelte 4-only @melt-ui/svelte dependency chain',
  );
  assert(
    manifest.peerDependencies?.['svelte'] === '^5.59.1',
    '@svadmin/ui: Svelte peer range must match the supported Svelte 5 release line',
  );
}

async function assertAiElementsPackageSurface(
  packageDirectory: string,
  manifest: PackageManifest,
  filePaths: Set<string>,
): Promise<void> {
  const exportsMap = manifest.exports;
  assert(
    typeof exportsMap === 'object' && exportsMap !== null && !Array.isArray(exportsMap),
    '@svadmin/ai-elements: exports must be an object',
  );
  assert(
    Reflect.has(exportsMap, './components/*'),
    '@svadmin/ai-elements: component-family wildcard export is missing',
  );
  assert(
    Reflect.has(exportsMap, './components/*.svelte'),
    '@svadmin/ai-elements: top-level Svelte component wildcard export is missing',
  );

  const sourceComponents = await readdir(join(packageDirectory, 'src', 'components'), {
    withFileTypes: true,
  });
  const familyEntries = sourceComponents.filter((entry) => entry.isDirectory());
  const parityFamilyDirectories = new Set(AI_ELEMENT_PARITY.map(({ localDirectory }) => localDirectory));
  assert(
    parityFamilyDirectories.size === 49,
    `@svadmin/ai-elements: expected 49 parity families, found ${parityFamilyDirectories.size}`,
  );
  const sourceFamilyDirectories = new Set(familyEntries.map(({ name }) => name));
  const missingParityFamilies = [...parityFamilyDirectories].filter(
    (directory) => !sourceFamilyDirectories.has(directory),
  );
  assert(
    missingParityFamilies.length === 0,
    `@svadmin/ai-elements: missing parity component families: ${missingParityFamilies.join(', ')}`,
  );
  for (const entry of sourceComponents) {
    if (entry.isDirectory()) {
      const prefix = `dist/components/${entry.name}/index`;
      assert(
        filePaths.has(`${prefix}.js`) && filePaths.has(`${prefix}.d.ts`),
        `@svadmin/ai-elements: tarball is missing the ${entry.name} component-family subpath`,
      );
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.svelte')) continue;
    if (isTestArtifactPath(entry.name)) continue;
    const target = `dist/components/${entry.name}`;
    assert(
      filePaths.has(target) && filePaths.has(`${target}.d.ts`),
      `@svadmin/ai-elements: tarball is missing the ${entry.name} component subpath`,
    );
  }
}

async function discoverWorkspacePackages(): Promise<WorkspacePackage[]> {
  const entries = await readdir(packagesRoot, { withFileTypes: true });
  const packages: WorkspacePackage[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const directory = join(packagesRoot, entry.name);
    try {
      const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8')) as PackageManifest;
      assert(typeof manifest.name === 'string' && manifest.name.length > 0, `${entry.name}: package name is missing`);
      packages.push({ directory, manifest });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  return packages.sort((left, right) => left.manifest.name.localeCompare(right.manifest.name));
}

function resolvePackConcurrency(envName: string, cap: number): number {
  const raw = process.env[envName];
  if (raw !== undefined) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return Math.min(cap, Math.max(2, cpus().length - 1));
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  const worker = async (): Promise<void> => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      const item = items[index];
      if (item === undefined) return;
      results[index] = await mapper(item, index);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => worker()));
  return results;
}

function runAsync(command: string, args: string[], cwd: string, timeoutMs?: number): Promise<string> {
  const invocation = `${command} ${args.join(' ')}`;
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (timeoutMs !== undefined) {
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill('SIGTERM');
        rejectPromise(new Error(`${invocation}: timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    }

    child.stdout.on('data', (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });
    child.on('error', (error) => {
      if (timer !== undefined) clearTimeout(timer);
      if (settled) return;
      settled = true;
      rejectPromise(new Error(`${invocation}: failed to start: ${error.message}`));
    });
    child.on('close', (code) => {
      if (timer !== undefined) clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (code !== 0) {
        rejectPromise(new Error(`${invocation} failed:\n${stderr || stdout}`));
        return;
      }
      resolvePromise(stdout);
    });
  });
}

function commandOutput(execution: SpawnSyncReturns<string>): string {
  return `${execution.stdout}\n${execution.stderr}`.trim();
}

function assertPackedCliStarted(
  execution: SpawnSyncReturns<string>,
  expectation: PackedCliExpectation,
  invocation: string,
): void {
  if (execution.error !== undefined) {
    const timedOut = (execution.error as NodeJS.ErrnoException).code === 'ETIMEDOUT';
    const cause = timedOut ? `timed out after ${packedCliTimeoutMs}ms` : `failed to start: ${execution.error.message}`;
    throw new Error(`${expectation.label}: ${cause}\nCommand: ${invocation}`);
  }
}

function assertPackedCliCompleted(
  execution: SpawnSyncReturns<string>,
  expectation: PackedCliExpectation,
  invocation: string,
): string {
  const combinedOutput = commandOutput(execution);
  assert(
    execution.status === expectation.expectedStatus,
    `${expectation.label}: expected exit ${expectation.expectedStatus}, received ` +
      `${execution.status ?? `signal ${execution.signal ?? 'unknown'}`}\nCommand: ${invocation}\n${combinedOutput}`,
  );
  for (const expectedText of expectation.outputIncludes) {
    assert(
      combinedOutput.includes(expectedText),
      `${expectation.label}: missing ${JSON.stringify(expectedText)}\n${combinedOutput}`,
    );
  }
  return combinedOutput;
}

function runPackedCli(cliEntry: string, expectation: PackedCliExpectation): string {
  const execution = spawnSync('node', [cliEntry, ...expectation.args], {
    cwd: expectation.cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: packedCliTimeoutMs,
  });
  const invocation = `node ${cliEntry} ${expectation.args.join(' ')}`;
  assertPackedCliStarted(execution, expectation, invocation);
  return assertPackedCliCompleted(execution, expectation, invocation);
}

function runPackedBinShim(consumerDirectory: string, cleanProjectDirectory: string): string {
  const args = ['run', '--silent', 'packed-doctor', '--', cleanProjectDirectory];
  const expectation: PackedCliExpectation = {
    args,
    cwd: consumerDirectory,
    expectedStatus: 0,
    label: '@svadmin/create packed bin shim (clean doctor)',
    outputIncludes: ['Dependencies match'],
  };
  const execution = spawnSync('npm', args, {
    cwd: consumerDirectory,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: packedCliTimeoutMs,
  });
  const invocation = `npm ${args.join(' ')}`;
  assertPackedCliStarted(execution, expectation, invocation);
  return assertPackedCliCompleted(execution, expectation, invocation);
}

function requiredStringRecord(candidate: unknown, path: string): Record<string, string> {
  assert(typeof candidate === 'object' && candidate !== null && !Array.isArray(candidate), `${path} must be an object`);
  for (const [key, dependencyRange] of Object.entries(candidate)) {
    assert(typeof dependencyRange === 'string', `${path}.${key} must be a string`);
  }
  return candidate as Record<string, string>;
}

async function packedScaffoldDependencies(packageDirectory: string): Promise<PackedScaffoldDependencies> {
  const parsedManifest: unknown = JSON.parse(await readFile(join(packageDirectory, 'scaffold-manifest.json'), 'utf8'));
  assert(typeof parsedManifest === 'object' && parsedManifest !== null, 'packed scaffold must be an object');
  return {
    dependencies: requiredStringRecord(Reflect.get(parsedManifest, 'dependencies'), 'packed scaffold.dependencies'),
    devDependencies: requiredStringRecord(
      Reflect.get(parsedManifest, 'devDependencies'),
      'packed scaffold.devDependencies',
    ),
  };
}

async function packedCreateCliEntry(packageDirectory: string): Promise<string> {
  const parsedManifest: unknown = JSON.parse(await readFile(join(packageDirectory, 'package.json'), 'utf8'));
  assert(typeof parsedManifest === 'object' && parsedManifest !== null, 'packed package.json must be an object');
  const binDeclaration = Reflect.get(parsedManifest, 'bin');
  assert(
    typeof binDeclaration === 'object' && binDeclaration !== null,
    '@svadmin/create: packed bin must be an object',
  );
  const binTarget = Reflect.get(binDeclaration, 'create-svadmin');
  assert(binTarget === './dist/index.js', '@svadmin/create: packed bin must target ./dist/index.js');

  const cliEntry = resolve(packageDirectory, binTarget);
  await access(cliEntry);
  return cliEntry;
}

async function installPackedCreatePackage(consumerDirectory: string, tarballPath: string): Promise<string> {
  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify(
      {
        name: 'svadmin-packed-cli-consumer',
        private: true,
        scripts: { 'packed-doctor': 'create-svadmin doctor' },
      },
      null,
      2,
    )}\n`,
  );
  await runAsync(
    'npm',
    ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', resolve(tarballPath)],
    consumerDirectory,
    packedInstallTimeoutMs,
  );

  const shimName = process.platform === 'win32' ? 'create-svadmin.cmd' : 'create-svadmin';
  await access(join(consumerDirectory, 'node_modules', '.bin', shimName));
  return join(consumerDirectory, 'node_modules', '@svadmin', 'create');
}

async function writePackedCliFixtures(
  fixtureRoot: string,
  scaffold: PackedScaffoldDependencies,
): Promise<PackedCliFixtures> {
  const cleanDirectory = join(fixtureRoot, 'clean-project');
  const driftDirectory = join(fixtureRoot, 'drift-project');
  await Promise.all([mkdir(cleanDirectory, { recursive: true }), mkdir(driftDirectory, { recursive: true })]);

  const cleanPackage = {
    name: 'packed-cli-clean',
    private: true,
    dependencies: { ...scaffold.dependencies },
    devDependencies: { ...scaffold.devDependencies },
  };
  assert(
    cleanPackage.dependencies['@svadmin/core'] !== undefined,
    'packed scaffold.dependencies must include @svadmin/core',
  );
  const driftPackage = {
    ...cleanPackage,
    name: 'packed-cli-drift',
    dependencies: { ...cleanPackage.dependencies, '@svadmin/core': '^999.0.0' },
  };
  const driftSource = `${JSON.stringify(driftPackage, null, 2)}\n`;
  await Promise.all([
    writeFile(join(cleanDirectory, 'package.json'), `${JSON.stringify(cleanPackage, null, 2)}\n`),
    writeFile(join(driftDirectory, 'package.json'), driftSource),
  ]);
  return { cleanDirectory, driftDirectory, driftSource };
}

function verifyPackedDoctors(cliEntry: string, fixtureRoot: string, projectFixtures: PackedCliFixtures): void {
  runPackedCli(cliEntry, {
    args: ['doctor', projectFixtures.cleanDirectory],
    cwd: fixtureRoot,
    expectedStatus: 0,
    label: '@svadmin/create packed doctor (clean)',
    outputIncludes: ['Dependencies match'],
  });
  runPackedCli(cliEntry, {
    args: ['doctor', projectFixtures.driftDirectory],
    cwd: fixtureRoot,
    expectedStatus: 1,
    label: '@svadmin/create packed doctor (drift)',
    outputIncludes: ['@svadmin/core: incompatible', 'actionable issue'],
  });
}

async function verifyPackedUpgradeDryRun(
  cliEntry: string,
  fixtureRoot: string,
  projectFixtures: PackedCliFixtures,
): Promise<void> {
  runPackedCli(cliEntry, {
    args: ['upgrade', projectFixtures.driftDirectory],
    cwd: fixtureRoot,
    expectedStatus: 0,
    label: '@svadmin/create packed upgrade (dry-run)',
    outputIncludes: ['Dry run only'],
  });
  assert(
    (await readFile(join(projectFixtures.driftDirectory, 'package.json'), 'utf8')) === projectFixtures.driftSource,
    '@svadmin/create packed upgrade dry-run changed package.json',
  );
  assert(
    (await readdir(projectFixtures.driftDirectory)).sort().join(',') === 'package.json',
    '@svadmin/create packed upgrade dry-run created an unexpected file',
  );
}

async function verifyPackedGuidance(cliEntry: string, fixtureRoot: string): Promise<void> {
  const projectDirectory = join(fixtureRoot, 'guidance-project');
  const customerDesign = '# Customer design\n';
  await mkdir(projectDirectory, { recursive: true });
  await writeFile(join(projectDirectory, 'DESIGN.md'), customerDesign);

  runPackedCli(cliEntry, {
    args: ['guidance', projectDirectory],
    cwd: fixtureRoot,
    expectedStatus: 0,
    label: '@svadmin/create packed guidance (dry-run)',
    outputIncludes: ['Dry run only'],
  });
  assert(
    (await readdir(projectDirectory)).sort().join(',') === 'DESIGN.md',
    '@svadmin/create packed guidance dry-run created an unexpected file',
  );

  runPackedCli(cliEntry, {
    args: ['guidance', projectDirectory, '--write'],
    cwd: fixtureRoot,
    expectedStatus: 0,
    label: '@svadmin/create packed guidance (write)',
    outputIncludes: ['existing files were preserved'],
  });
  assert(
    (await readFile(join(projectDirectory, 'DESIGN.md'), 'utf8')) === customerDesign,
    '@svadmin/create packed guidance overwrote customer DESIGN.md',
  );
  assert(
    (await readFile(join(projectDirectory, 'AGENTS.md'), 'utf8')).includes('one event -> one primary feedback surface'),
    '@svadmin/create packed guidance did not install the feedback invariant',
  );
}

async function verifyPackedInfer(cliEntry: string, fixtureRoot: string): Promise<void> {
  const inferDirectory = join(fixtureRoot, 'infer-project');
  const sampleDataPath = join(fixtureRoot, 'sample.json');
  const outDir = join(inferDirectory, 'resources');
  await mkdir(inferDirectory, { recursive: true });
  await writeFile(sampleDataPath, JSON.stringify([{ id: 1, name: 'Sample Item', active: true }]));

  runPackedCli(cliEntry, {
    args: ['infer', '--file', sampleDataPath, '--resource', 'items', '--out-dir', outDir, '--write'],
    cwd: fixtureRoot,
    expectedStatus: 0,
    label: '@svadmin/create packed infer (write)',
    outputIncludes: ['Written', 'items.resource.ts', 'items.schema.ts'],
  });
  assert(
    await access(join(outDir, 'items.resource.ts'))
      .then(() => true)
      .catch(() => false),
    '@svadmin/create packed infer did not generate items.resource.ts',
  );
}

export async function verifyCreateSvadminPackedCli(tarballPath: string): Promise<string> {
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'svadmin-create-packed-cli-'));
  try {
    const packageDirectory = await installPackedCreatePackage(fixtureRoot, tarballPath);
    const cliEntry = await packedCreateCliEntry(packageDirectory);
    const packedScaffold = await packedScaffoldDependencies(packageDirectory);
    const projectFixtures = await writePackedCliFixtures(fixtureRoot, packedScaffold);
    runPackedBinShim(fixtureRoot, projectFixtures.cleanDirectory);
    verifyPackedDoctors(cliEntry, fixtureRoot, projectFixtures);
    await verifyPackedUpgradeDryRun(cliEntry, fixtureRoot, projectFixtures);
    await verifyPackedGuidance(cliEntry, fixtureRoot);
    await verifyPackedInfer(cliEntry, fixtureRoot);
    return [
      'packed npm install passed',
      'packed bin shim doctor passed',
      'packed doctor clean passed',
      'packed doctor drift passed',
      'packed upgrade dry-run passed',
      'packed guidance migration passed',
      'packed infer generation passed',
    ].join('\n');
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
}

export function packedConsumerDependencies(
  packDirectory: string,
  results: ReadonlyMap<string, PackResult>,
  manifests: ReadonlyMap<string, PackageManifest>,
  roots: readonly string[],
  selected: Readonly<Record<string, string>> = {},
): Record<string, string> {
  const dependencies: Record<string, string> = { ...selected };
  const visited = new Set<string>();

  function visit(name: string): void {
    if (visited.has(name)) return;
    const pack = results.get(name);
    const manifest = manifests.get(name);
    assert(pack, `${name}: missing tarball for packed consumer`);
    assert(manifest, `${name}: missing manifest for packed consumer`);
    visited.add(name);
    dependencies[name] = `file:${resolve(packDirectory, pack.filename)}`;

    // 只展开本地运行时依赖；显式选择的最低兼容版本和外部 peer 约束保持原样。
    const runtimeDependencies = {
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
    };
    const requiredPeers = Object.fromEntries(
      Object.entries(manifest.peerDependencies ?? {}).filter(
        ([peer]) => manifest.peerDependenciesMeta?.[peer]?.optional !== true,
      ),
    );
    for (const [dependency, version] of Object.entries({
      ...requiredPeers,
      ...runtimeDependencies,
    })) {
      if (selected[dependency] !== undefined) {
        assert(
          !selected[dependency]?.startsWith('workspace:'),
          `${dependency}: packed consumer cannot use workspace protocol`,
        );
        continue;
      }
      if (manifests.has(dependency) || version.startsWith('workspace:')) visit(dependency);
    }
  }

  for (const root of roots) visit(root);
  for (const [name, version] of Object.entries(dependencies)) {
    assert(!version.startsWith('workspace:'), `${name}: packed consumer cannot use workspace protocol`);
  }
  return dependencies;
}

export function packedRuntimeOverrides(
  dependencies: Readonly<Record<string, string>>,
  manifests: ReadonlyMap<string, PackageManifest>,
): Record<string, string> {
  const overrides: Record<string, string> = {};
  for (const [name, source] of Object.entries(dependencies)) {
    if (!source.startsWith('file:')) continue;
    const manifest = manifests.get(name);
    if (!manifest) continue;
    // 只替换本次消费者选中的运行时 tarball；不覆盖 peer 或最低发布版本。
    for (const dependency of Object.keys({ ...manifest.dependencies, ...manifest.optionalDependencies })) {
      const target = dependencies[dependency];
      if (manifests.has(dependency) && target?.startsWith('file:')) {
        overrides[`${name}>${dependency}`] = target;
      }
    }
  }
  return overrides;
}

async function configurePackedPnpmConsumer(
  consumerDirectory: string,
  manifests: ReadonlyMap<string, PackageManifest>,
  peerOverrides: Readonly<Record<string, string>> = {},
): Promise<void> {
  const consumer = JSON.parse(await readFile(join(consumerDirectory, 'package.json'), 'utf8')) as PackageManifest;
  await writeFile(
    join(consumerDirectory, 'pnpm-workspace.yaml'),
    `${JSON.stringify(
      {
        overrides: {
          // `@lucide/svelte@1.97.0` 将产物错打进 `dist/src/` 与 exports 不匹配（1.98.0 已修复），
          // 避免 pnpm minimumReleaseAge 在窗口期命中损坏版本 1.97.0。
          '@lucide/svelte': '>=1.71.0 <1.97.0 || >=1.98.0 <2.0.0',
          ...peerOverrides,
          ...packedRuntimeOverrides(consumer.dependencies ?? {}, manifests),
        },
      },
      null,
      2,
    )}\n`,
  );
}

export function publishedWorkspaceManifest(
  manifest: PackageManifest,
  versions: ReadonlyMap<string, string>,
): PackageManifest {
  const published = structuredClone(manifest);
  for (const section of ['dependencies', 'optionalDependencies', 'peerDependencies', 'devDependencies'] as const) {
    for (const [name, specifier] of Object.entries(published[section] ?? {})) {
      if (!specifier.startsWith('workspace:')) continue;
      const version = versions.get(name);
      assert(version, `${manifest.name}: unknown workspace dependency ${name}`);
      const range = specifier.slice('workspace:'.length);
      assert(
        range === '*' || range === '^' || range === '~' || /^[~^<>=\d]/.test(range),
        `${manifest.name}: unsupported workspace specifier ${name}@${specifier}`,
      );
      const dependencies = published[section];
      assert(dependencies, `${manifest.name}: missing ${section}`);
      dependencies[name] = range === '*' ? version : range === '^' || range === '~' ? `${range}${version}` : range;
    }
  }
  return published;
}

export async function stagePublishedPack(
  packDirectory: string,
  result: PackResult,
  versions: ReadonlyMap<string, string>,
): Promise<PackResult> {
  const staging = await mkdtemp(join(packDirectory, 'publish-stage-'));
  try {
    await runAsync('tar', ['-xzf', join(packDirectory, result.filename), '-C', staging], repositoryRoot);
    const packageDirectory = join(staging, 'package');
    const manifestPath = join(packageDirectory, 'package.json');
    const original = JSON.parse(await readFile(manifestPath, 'utf8')) as PackageManifest;
    const published = publishedWorkspaceManifest(original, versions);
    // 仅改解包后的临时清单；源目录和实际发布版本不变，禁止再次执行生命周期脚本。
    await writeFile(manifestPath, `${JSON.stringify(published, null, 2)}\n`);
    const packed = parsePackResult(
      await runAsync(
        'npm',
        ['pack', '--ignore-scripts', '--json', '--pack-destination', packDirectory],
        packageDirectory,
      ),
      original.name,
    );
    assert(
      JSON.stringify(packed.files.map(({ path }) => path).sort()) ===
        JSON.stringify(result.files.map(({ path }) => path).sort()),
      `${original.name}: staging changed tarball file inventory`,
    );
    const verified = JSON.parse(
      await runAsync('tar', ['-xOf', join(packDirectory, packed.filename), 'package/package.json'], repositoryRoot),
    ) as PackageManifest;
    assert(JSON.stringify(verified) === JSON.stringify(published), `${original.name}: staged manifest mismatch`);
    return packed;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

async function verifyUiPeerTree(
  packDirectory: string,
  results: Map<string, PackResult>,
  manifests: Map<string, PackageManifest>,
): Promise<string> {
  const uiManifest = manifests.get('@svadmin/ui');
  assert(uiManifest, '@svadmin/ui: missing manifest for peer dependency verification');

  const rootManifest = JSON.parse(await readFile(join(repositoryRoot, 'package.json'), 'utf8')) as {
    overrides?: Record<string, string>;
  };
  const svelteVersion = rootManifest.overrides?.['svelte'];
  const queryVersion = uiManifest.peerDependencies?.['@tanstack/svelte-query'];
  assert(svelteVersion, 'root package.json: overrides.svelte is required for peer dependency verification');
  assert(queryVersion, '@svadmin/ui: @tanstack/svelte-query peer range is required');

  const consumerDirectory = join(packDirectory, 'peer-consumer');
  await mkdir(consumerDirectory, { recursive: true });
  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify(
      {
        private: true,
        dependencies: {
          ...packedConsumerDependencies(packDirectory, results, manifests, ['@svadmin/ui', '@svadmin/core']),
          '@tanstack/svelte-query': queryVersion,
          svelte: svelteVersion,
        },
      },
      null,
      2,
    )}\n`,
  );

  await runAsync(
    'npm',
    ['install', '--ignore-scripts', '--strict-peer-deps', '--no-audit', '--no-fund'],
    consumerDirectory,
  );
  const dependencyTree = await runAsync('npm', ['ls', 'svelte', '--all'], consumerDirectory);
  const packageLock = await readFile(join(consumerDirectory, 'package-lock.json'), 'utf8');

  for (const forbiddenDependency of [
    'cmdk-sv',
    'sonner-svelte',
    '@melt-ui/svelte',
    'jspdf',
    'html2canvas',
    'canvg',
    'postcss-selector-parser',
    'papaparse',
    '@types/papaparse',
    'lru-cache',
  ]) {
    assert(
      !packageLock.includes(`node_modules/${forbiddenDependency}`),
      `@svadmin/ui: strict consumer unexpectedly installed ${forbiddenDependency}`,
    );
  }

  return dependencyTree;
}

async function verifyUiPnpmPeerTree(
  packDirectory: string,
  results: Map<string, PackResult>,
  manifests: Map<string, PackageManifest>,
): Promise<string> {
  const uiManifest = manifests.get('@svadmin/ui');
  const uiPack = results.get('@svadmin/ui');
  const corePack = results.get('@svadmin/core');
  assert(uiManifest, '@svadmin/ui: missing manifest for pnpm peer verification');
  assert(uiPack, '@svadmin/ui: missing tarball for pnpm peer verification');
  assert(corePack, '@svadmin/core: missing tarball for pnpm peer verification');

  const rootManifest = JSON.parse(await readFile(join(repositoryRoot, 'package.json'), 'utf8')) as {
    overrides?: Record<string, string>;
  };
  const svelteVersion = rootManifest.overrides?.['svelte'];
  const viteVersion = rootManifest.overrides?.['vite'];
  const queryVersion = uiManifest.peerDependencies?.['@tanstack/svelte-query'];
  const sveltePluginVersion = uiManifest.devDependencies?.['@sveltejs/vite-plugin-svelte'];
  assert(svelteVersion, 'root package.json: overrides.svelte is required for pnpm verification');
  assert(viteVersion, 'root package.json: overrides.vite is required for pnpm verification');
  assert(queryVersion, '@svadmin/ui: @tanstack/svelte-query peer range is required for pnpm verification');
  assert(
    sveltePluginVersion,
    '@svadmin/ui: @sveltejs/vite-plugin-svelte dev dependency is required for pnpm verification',
  );

  const consumerDirectory = join(packDirectory, 'pnpm-peer-consumer');
  await mkdir(consumerDirectory, { recursive: true });
  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify(
      {
        name: 'svadmin-pnpm-peer-consumer',
        private: true,
        packageManager: `pnpm@${pnpmVersion}`,
        dependencies: {
          ...packedConsumerDependencies(packDirectory, results, manifests, ['@svadmin/ui', '@svadmin/core']),
          '@tanstack/svelte-query': queryVersion,
          svelte: svelteVersion,
        },
        devDependencies: {
          '@sveltejs/vite-plugin-svelte': sveltePluginVersion,
          vite: viteVersion,
        },
      },
      null,
      2,
    )}\n`,
  );

  // `@xyflow/system` → d3-zoom declares `d3-transition: "2 - 3"`; pnpm's strict
  // peer resolver can pick v2, whose peer requires d3-selection 2. Pin the
  // compatible major so the packed consumer installs deterministically.
  await configurePackedPnpmConsumer(consumerDirectory, manifests, { 'd3-transition': '^3.0.1' });
  await runAsync(
    'npx',
    [
      '--yes',
      `pnpm@${pnpmVersion}`,
      'install',
      '--strict-peer-dependencies',
      '--ignore-scripts',
      '--reporter',
      'append-only',
      '--store-dir',
      join(consumerDirectory, '.pnpm-store'),
    ],
    consumerDirectory,
  );

  const pnpmLock = await readFile(join(consumerDirectory, 'pnpm-lock.yaml'), 'utf8');
  for (const forbiddenDependency of [
    'cmdk-sv',
    'sonner-svelte',
    '@melt-ui/svelte',
    'jspdf',
    'html2canvas',
    'canvg',
    'postcss-selector-parser',
    'papaparse',
    '@types/papaparse',
    'lru-cache',
  ]) {
    assert(
      !pnpmLock.includes(forbiddenDependency),
      `@svadmin/ui: pnpm strict consumer unexpectedly installed ${forbiddenDependency}`,
    );
  }

  const installedUiManifest = JSON.parse(
    await readFile(join(consumerDirectory, 'node_modules', '@svadmin', 'ui', 'package.json'), 'utf8'),
  ) as PackageManifest;
  assert(
    installedUiManifest.name === '@svadmin/ui',
    '@svadmin/ui: pnpm strict consumer did not install the packed UI tarball',
  );
  const installedCoreManifest = JSON.parse(
    await readFile(join(consumerDirectory, 'node_modules', '@svadmin', 'core', 'package.json'), 'utf8'),
  ) as PackageManifest;
  assert(
    installedCoreManifest.name === '@svadmin/core',
    '@svadmin/core: pnpm strict consumer did not install the packed core tarball',
  );

  const virtualStoreEntries = await readdir(join(consumerDirectory, 'node_modules', '.pnpm'));
  for (const optionalPeer of optionalMarkdownPeers) {
    assert(
      !virtualStoreEntries.some((entry) => entry.startsWith(`${optionalPeer}@`)),
      `@svadmin/ui: pnpm strict consumer unexpectedly installed optional peer ${optionalPeer}`,
    );
  }
  const svelteVersions = new Set(
    virtualStoreEntries
      .map((entry) => /^svelte@([^_]+)(?:_|$)/.exec(entry)?.[1])
      .filter((version): version is string => version !== undefined),
  );
  assert(
    svelteVersions.size === 1,
    `@svadmin/ui: pnpm strict consumer resolved multiple Svelte versions: ${[...svelteVersions].join(', ')}`,
  );
  const [resolvedSvelteVersion] = svelteVersions;
  assert(
    resolvedSvelteVersion?.startsWith('5.'),
    `@svadmin/ui: pnpm strict consumer did not resolve Svelte 5: ${resolvedSvelteVersion ?? 'none'}`,
  );

  const dependencyTree = await runAsync(
    'npx',
    ['--yes', `pnpm@${pnpmVersion}`, 'list', 'svelte', '--depth', 'Infinity'],
    consumerDirectory,
  );

  const consumerEntry = join(consumerDirectory, 'ui-import.ts');
  await writeFile(consumerEntry, `import { AdminApp } from '@svadmin/ui';\nconsole.info(typeof AdminApp);\n`);
  const viteConfig = join(consumerDirectory, 'vite.config.mjs');
  await writeFile(
    viteConfig,
    `import { svelte } from '@sveltejs/vite-plugin-svelte';\nexport default { root: ${JSON.stringify(consumerDirectory)}, plugins: [svelte()], build: { lib: { entry: ${JSON.stringify(consumerEntry)}, formats: ['es'] } } };\n`,
  );
  const vitePath = join(repositoryRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const optionalPeerBuild = await runAsync('node', [vitePath, 'build', '--config', viteConfig], consumerDirectory);

  return `pnpm@${pnpmVersion} strict packed consumer passed\nforbidden dependencies absent: cmdk-sv, sonner-svelte, @melt-ui/svelte\noptional markdown peers absent: ${optionalMarkdownPeers.join(', ')}\n${optionalPeerBuild.trim()}\n${dependencyTree.trim()}\nresolved Svelte versions: ${resolvedSvelteVersion}`;
}

async function verifyAiElementsPnpmConsumer(
  packDirectory: string,
  results: Map<string, PackResult>,
  manifests: Map<string, PackageManifest>,
): Promise<string> {
  const aiElementsManifest = manifests.get('@svadmin/ai-elements');
  const aiElementsPack = results.get('@svadmin/ai-elements');
  const coreManifest = manifests.get('@svadmin/core');
  const corePack = results.get('@svadmin/core');
  assert(aiElementsManifest, '@svadmin/ai-elements: missing manifest for pnpm verification');
  assert(aiElementsPack, '@svadmin/ai-elements: missing tarball for pnpm verification');
  assert(coreManifest, '@svadmin/core: missing manifest for AI Elements pnpm verification');
  assert(corePack, '@svadmin/core: missing tarball for AI Elements pnpm verification');

  const rootManifest = JSON.parse(await readFile(join(repositoryRoot, 'package.json'), 'utf8')) as {
    overrides?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const typescriptVersion = rootManifest.devDependencies?.['typescript'] ?? rootManifest.dependencies?.['typescript'];
  assert(
    typescriptVersion,
    'root package.json: devDependencies.typescript is required for strict consumer verification',
  );
  const svelteVersion = rootManifest.overrides?.['svelte'];
  const viteVersion = rootManifest.overrides?.['vite'];
  const queryVersion = aiElementsManifest.peerDependencies?.['@tanstack/svelte-query'];
  const sveltePluginVersion = aiElementsManifest.devDependencies?.['@sveltejs/vite-plugin-svelte'];
  assert(svelteVersion, 'root package.json: overrides.svelte is required for AI Elements pnpm verification');
  assert(viteVersion, 'root package.json: overrides.vite is required for AI Elements pnpm verification');
  assert(queryVersion, '@svadmin/ai-elements: @tanstack/svelte-query peer range is required for pnpm verification');
  assert(
    aiElementsManifest.peerDependenciesMeta?.['@tanstack/svelte-query']?.optional !== true,
    '@svadmin/ai-elements: @tanstack/svelte-query must be a non-optional peer dependency',
  );
  assert(
    sveltePluginVersion,
    '@svadmin/ai-elements: @sveltejs/vite-plugin-svelte dev dependency is required for pnpm verification',
  );

  const consumerDirectory = join(packDirectory, 'pnpm-ai-elements-consumer');
  await mkdir(consumerDirectory, { recursive: true });
  await writeFile(
    join(consumerDirectory, 'package.json'),
    `${JSON.stringify(
      {
        name: 'svadmin-pnpm-ai-elements-consumer',
        private: true,
        packageManager: `pnpm@${pnpmVersion}`,
        dependencies: {
          ...packedConsumerDependencies(packDirectory, results, manifests, ['@svadmin/ai-elements', '@svadmin/core']),
          '@tanstack/svelte-query': queryVersion,
          svelte: svelteVersion,
        },
        devDependencies: {
          '@sveltejs/vite-plugin-svelte': sveltePluginVersion,
          // Svelte 编译器经 esrap 暴露此可选 peer，严格声明检查需要显式安装。
          '@typescript-eslint/types': '^8.2.0',
          typescript: typescriptVersion,
          vite: viteVersion,
        },
      },
      null,
      2,
    )}\n`,
  );

  // `@xyflow/system` → d3-zoom declares `d3-transition: "2 - 3"`; pnpm's strict
  // peer resolver can pick v2, whose peer requires d3-selection 2. Pin the
  // compatible major so the packed consumer installs deterministically.
  await configurePackedPnpmConsumer(consumerDirectory, manifests, { 'd3-transition': '^3.0.1' });
  await runAsync(
    'npx',
    [
      '--yes',
      `pnpm@${pnpmVersion}`,
      'install',
      '--strict-peer-dependencies',
      '--ignore-scripts',
      '--reporter',
      'append-only',
      '--store-dir',
      join(consumerDirectory, '.pnpm-store'),
    ],
    consumerDirectory,
  );

  const installedCoreManifest = JSON.parse(
    await readFile(join(consumerDirectory, 'node_modules', '@svadmin', 'core', 'package.json'), 'utf8'),
  ) as PackageManifest;
  assert(
    installedCoreManifest.name === '@svadmin/core',
    '@svadmin/core: pnpm strict consumer did not install the packed core tarball',
  );
  const installedAiElementsManifest = JSON.parse(
    await readFile(join(consumerDirectory, 'node_modules', '@svadmin', 'ai-elements', 'package.json'), 'utf8'),
  ) as PackageManifest;
  assert(
    installedAiElementsManifest.name === '@svadmin/ai-elements',
    '@svadmin/ai-elements: pnpm strict consumer did not install the packed tarball',
  );
  assert(
    installedAiElementsManifest.peerDependencies?.['@tanstack/svelte-query'] === queryVersion,
    '@svadmin/ai-elements: packed manifest lost the @tanstack/svelte-query peer range',
  );
  assert(
    installedAiElementsManifest.peerDependenciesMeta?.['@tanstack/svelte-query']?.optional !== true,
    '@svadmin/ai-elements: packed manifest marks @tanstack/svelte-query as optional',
  );

  const aiElementsPnpmLock = await readFile(join(consumerDirectory, 'pnpm-lock.yaml'), 'utf8');
  for (const forbiddenDependency of [
    'jspdf',
    'graphql',
    'postcss-selector-parser',
    'papaparse',
    '@types/papaparse',
    'lru-cache',
  ]) {
    assert(
      !aiElementsPnpmLock.includes(forbiddenDependency),
      `@svadmin/ai-elements: pnpm strict consumer unexpectedly installed ${forbiddenDependency}`,
    );
  }

  const virtualStoreEntries = await readdir(join(consumerDirectory, 'node_modules', '.pnpm'));
  const svelteVersions = new Set(
    virtualStoreEntries
      .map((entry) => /^svelte@([^_]+)(?:_|$)/.exec(entry)?.[1])
      .filter((version): version is string => version !== undefined),
  );
  assert(
    svelteVersions.size === 1,
    `@svadmin/ai-elements: pnpm strict consumer resolved multiple Svelte versions: ${[...svelteVersions].join(', ')}`,
  );
  const [resolvedSvelteVersion] = svelteVersions;
  assert(
    resolvedSvelteVersion?.startsWith('5.'),
    `@svadmin/ai-elements: pnpm strict consumer did not resolve Svelte 5: ${resolvedSvelteVersion ?? 'none'}`,
  );

  const dependencyTree = await runAsync(
    'npx',
    ['--yes', `pnpm@${pnpmVersion}`, 'list', 'svelte', '--depth', 'Infinity'],
    consumerDirectory,
  );

  await cp(aiElementsConsumerFixture, consumerDirectory, { recursive: true });
  await runAsync('node', [tscPath, '--runExternalCode', '--project', 'tsconfig.json'], consumerDirectory);

  const vitePath = join(repositoryRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const optionalPeerBuild = await runAsync(
    'node',
    [vitePath, 'build', '--config', 'vite.config.mjs'],
    consumerDirectory,
  );
  const ssrOutput = await runAsync('node', ['ssr-smoke.mjs'], consumerDirectory);

  return `@svadmin/ai-elements pnpm@${pnpmVersion} strict packed consumer passed\nContextUsage strict type consumer passed\n${ssrOutput.trim()}\n${optionalPeerBuild.trim()}\n${dependencyTree.trim()}\nresolved Svelte versions: ${resolvedSvelteVersion}`;
}

async function createConsumer(packDirectory: string, results: Map<string, PackResult>): Promise<string> {
  const consumerDirectory = join(packDirectory, 'consumer');
  const nodeModules = join(consumerDirectory, 'node_modules');
  await mkdir(nodeModules, { recursive: true });
  await writeFile(join(consumerDirectory, 'package.json'), '{"private":true,"type":"module"}\n');

  const aiElementsPack = results.get('@svadmin/ai-elements');
  assert(aiElementsPack, '@svadmin/ai-elements: missing pack result for consumer verification');
  const aiElementComponentSpecifiers = aiElementsPack.files
    .flatMap(({ path }) => {
      const family = /^dist\/components\/([^/]+)\/index\.js$/.exec(path)?.[1];
      if (family) return [`@svadmin/ai-elements/components/${family}`];
      const component = /^dist\/components\/([^/]+\.svelte)$/.exec(path)?.[1];
      return component ? [`@svadmin/ai-elements/components/${component}`] : [];
    })
    .sort();

  const externalDependencies = new Set<string>();
  for (const expectation of expectations) {
    const result = results.get(expectation.name);
    assert(result, `${expectation.name}: missing pack result`);

    const packageDirectory = join(nodeModules, ...expectation.name.split('/'));
    await mkdir(packageDirectory, { recursive: true });
    await runAsync(
      'tar',
      ['-xzf', join(packDirectory, result.filename), '-C', packageDirectory, '--strip-components=1'],
      repositoryRoot,
    );
    const manifest = JSON.parse(await readFile(join(packageDirectory, 'package.json'), 'utf8')) as PackageManifest;
    for (const dependency of Object.keys({
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
    })) {
      if (!dependency.startsWith('@svadmin/')) externalDependencies.add(dependency);
    }
  }
  for (const dependency of externalDependencies) {
    const target = join(nodeModules, ...dependency.split('/'));
    const exists = await access(target).then(
      () => true,
      () => false,
    );
    if (exists) continue;
    const source = join(repositoryRoot, 'node_modules', ...dependency.split('/'));
    const sourceExists = await access(source).then(
      () => true,
      () => false,
    );
    if (!sourceExists) continue;
    await mkdir(dirname(target), { recursive: true });
    await symlink(source, target, 'dir');
  }

  const coreStubDirectory = join(nodeModules, '@svadmin', 'core');
  await mkdir(coreStubDirectory, { recursive: true });
  await writeFile(
    join(coreStubDirectory, 'package.json'),
    JSON.stringify({
      name: '@svadmin/core',
      type: 'module',
      exports: {
        '.': {
          types: './index.d.ts',
          default: './index.js',
        },
      },
    }),
  );
  await writeFile(join(coreStubDirectory, 'index.js'), 'export {};\n');
  await writeFile(
    join(coreStubDirectory, 'index.d.ts'),
    `export interface AuthProvider {}
export interface Identity { [key: string]: unknown }
`,
  );

  const smokePath = join(consumerDirectory, 'smoke.mjs');
  await writeFile(
    smokePath,
    `import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const resolvable = [
  '@svadmin/ai-elements',
  '@svadmin/ai-elements/contracts',
  '@svadmin/ai-elements/parity',
  '@svadmin/ai-elements/ai.css',
  '@svadmin/ai-elements/tailwind.css',
  ...${JSON.stringify(aiElementComponentSpecifiers)},
  '@svadmin/ui',
  '@svadmin/ui/components/AdminApp.svelte',
  '@svadmin/ui/tailwind.css',
  '@svadmin/ui-enterprise',
  '@svadmin/ui-enterprise/enterprise.css',
  '@svadmin/ui-enterprise/tailwind.css',
  '@svadmin/editor',
  '@svadmin/editor/components/Editor.svelte',
  '@svadmin/editor/editor.css',
  '@svadmin/flow',
  '@svadmin/flow/components/FlowCanvas.svelte',
  '@svadmin/flow/components/FlowPalette.svelte',
  '@svadmin/flow/flow.css',
  '@svadmin/lite',
  '@svadmin/lite/lite.css',
  '@svadmin/lite/enhance.js',
  '@svadmin/surface',
  '@svadmin/surface/svelte',
  '@svadmin/surface/tailwind.css',
];

for (const specifier of resolvable) {
  const resolved = import.meta.resolve(specifier);
  await access(fileURLToPath(resolved));
  console.info('resolved', specifier, resolved);
}

const authUtils = await import('@svadmin/auth-utils');
const password = await import('@svadmin/auth-utils/password');
const session = await import('@svadmin/auth-utils/session');
const totp = await import('@svadmin/auth-utils/totp');
const sso = await import('@svadmin/sso');

if (typeof authUtils.hashPassword !== 'function' || typeof password.verifyPassword !== 'function') {
  throw new Error('@svadmin/auth-utils exports are incomplete');
}
if (typeof session.createSessionManager !== 'function' || typeof totp.generateTOTP !== 'function') {
  throw new Error('@svadmin/auth-utils subpath exports are incomplete');
}
if (typeof sso.createSSOAuthProvider !== 'function' || typeof sso.generateChallenge !== 'function') {
  throw new Error('@svadmin/sso exports are incomplete');
}
if (typeof sso.SSOAuthError !== 'function') {
  throw new Error('@svadmin/sso error export is missing');
}

const ssoStorageValues = new Map();
const ssoProvider = sso.createSSOAuthProvider({
  issuer: 'https://idp.example',
  clientId: 'pack-check',
  redirectUri: 'https://app.example/callback',
  autoRefresh: false,
  storage: {
    getItem: (key) => ssoStorageValues.get(key) ?? null,
    setItem: (key, value) => { ssoStorageValues.set(key, value); },
    removeItem: (key) => { ssoStorageValues.delete(key); },
  },
});
for (const method of [
  'getSession',
  'refreshSession',
  'getAccessToken',
  'onAuthStateChange',
  'createAuthenticatedFetch',
  'destroy',
]) {
  if (typeof ssoProvider[method] !== 'function') {
    throw new Error(\`@svadmin/sso provider is missing \${method}\`);
  }
}
ssoProvider.destroy();

console.info('consumer imports passed');
`,
  );

  const runtimeOutput = await runAsync('node', [smokePath], consumerDirectory);

  await writeFile(
    join(consumerDirectory, 'smoke.ts'),
    `import { createSessionManager } from '@svadmin/auth-utils';
import type { PasswordOptions } from '@svadmin/auth-utils/password';
import { createGoogleAuth, SSOAuthError } from '@svadmin/sso';
import type {
  GetAccessTokenOptions,
  RefreshLock,
  SSOAuthProvider,
  SSOConfig,
  SSOSession,
} from '@svadmin/sso';

type PublishedTypes = PasswordOptions | SSOConfig | SSOSession | GetAccessTokenOptions;

void createSessionManager;
const provider: SSOAuthProvider = createGoogleAuth('pack-check', {
  redirectUri: 'https://app.example/callback',
  autoRefresh: false,
});
const refreshLock: RefreshLock = {
  request: async (_name, operation) => operation(),
};
const authError = new SSOAuthError('pack check', 401);
const publishedTypes: PublishedTypes | undefined = undefined;
void provider;
void refreshLock;
void authError;
void publishedTypes;
`,
  );
  await writeFile(
    join(consumerDirectory, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
      },
      include: ['smoke.ts'],
    }),
  );
  await runAsync('node', [tscPath, '--runExternalCode', '--project', join(consumerDirectory, 'tsconfig.json')], consumerDirectory);

  return `${runtimeOutput.trim()}\nconsumer type imports passed\n`;
}

interface SurfaceCompatibility {
  minimumSupported: {
    '@svadmin/core': string;
    '@svadmin/ui': string;
    svelte: string;
  };
}

// UI 0.127.0 的 ^0.6.12 会选到要求 core ^0.83.0 的新版 devtools。
// 最低组合固定兼容的已发布运行时，不覆盖其 peer 声明或使用当前源码 tarball。
export const surfaceMinimumRuntimeOverrides: Readonly<Record<string, string>> = {
  '@svadmin/ui>@svadmin/devtools': '0.6.12',
};

async function verifySurfaceCompatibility(
  packDirectory: string,
  results: Map<string, PackResult>,
  manifests: Map<string, PackageManifest>,
): Promise<string> {
  const surfacePack = results.get('@svadmin/surface');
  const corePack = results.get('@svadmin/core');
  const uiPack = results.get('@svadmin/ui');
  const uiManifest = manifests.get('@svadmin/ui');
  assert(surfacePack, '@svadmin/surface: missing tarball for compatibility verification');
  assert(corePack, '@svadmin/core: missing tarball for Surface compatibility verification');
  assert(uiPack, '@svadmin/ui: missing tarball for Surface compatibility verification');
  assert(uiManifest, '@svadmin/ui: missing manifest for Surface compatibility verification');

  const compatibility = JSON.parse(
    await readFile(join(repositoryRoot, 'packages', 'surface', 'compatibility.json'), 'utf8'),
  ) as SurfaceCompatibility;
  const rootManifest = JSON.parse(await readFile(join(repositoryRoot, 'package.json'), 'utf8')) as {
    overrides?: Record<string, string>;
  };
  const workspaceSvelte = rootManifest.overrides?.['svelte'];
  const workspaceVite = rootManifest.overrides?.['vite'];
  const queryVersion = uiManifest.peerDependencies?.['@tanstack/svelte-query'];
  const sveltePlugin = uiManifest.devDependencies?.['@sveltejs/vite-plugin-svelte'];
  assert(workspaceSvelte, 'root package.json: overrides.svelte is required for Surface verification');
  assert(workspaceVite, 'root package.json: overrides.vite is required for Surface verification');
  assert(queryVersion, '@svadmin/ui: @tanstack/svelte-query peer range is required for Surface verification');
  assert(sveltePlugin, '@svadmin/ui: Svelte Vite plugin version is required for Surface verification');

  const combinations = [
    {
      name: 'workspace-packed',
      core: `file:${join(packDirectory, corePack.filename)}`,
      ui: `file:${join(packDirectory, uiPack.filename)}`,
      svelte: workspaceSvelte,
      runtimeOverrides: {},
    },
    {
      name: 'minimum-supported',
      core: compatibility.minimumSupported['@svadmin/core'],
      ui: compatibility.minimumSupported['@svadmin/ui'],
      svelte: compatibility.minimumSupported.svelte,
      runtimeOverrides: surfaceMinimumRuntimeOverrides,
    },
  ] as const;

  const outputs: string[] = [];
  for (const combination of combinations) {
    const consumerDirectory = join(packDirectory, `surface-${combination.name}`);
    await mkdir(consumerDirectory, { recursive: true });
    await writeFile(
      join(consumerDirectory, 'package.json'),
      `${JSON.stringify(
        {
          name: `svadmin-surface-${combination.name}`,
          private: true,
          type: 'module',
          packageManager: `pnpm@${pnpmVersion}`,
          dependencies: {
            ...packedConsumerDependencies(
              packDirectory,
              results,
              manifests,
              combination.name === 'workspace-packed'
                ? ['@svadmin/surface', '@svadmin/core', '@svadmin/ui']
                : ['@svadmin/surface'],
              combination.name === 'minimum-supported'
                ? { '@svadmin/core': combination.core, '@svadmin/ui': combination.ui }
                : {},
            ),
            '@tanstack/svelte-query': queryVersion,
            svelte: combination.svelte,
          },
          devDependencies: {
            '@sveltejs/vite-plugin-svelte': sveltePlugin,
            vite: workspaceVite,
          },
        },
        null,
        2,
      )}\n`,
    );
    await writeFile(
      join(consumerDirectory, 'entry.ts'),
      `import { validateSurfaceSpec } from '@svadmin/surface';\n` +
        `import { SurfaceRenderer, defaultSurfaceCatalog } from '@svadmin/surface/svelte';\n` +
        `console.info(typeof validateSurfaceSpec, typeof SurfaceRenderer, defaultSurfaceCatalog.version);\n`,
    );
    await writeFile(
      join(consumerDirectory, 'vite.config.mjs'),
      `import { svelte } from '@sveltejs/vite-plugin-svelte';\n` +
        `export default { plugins: [svelte()], build: { lib: { entry: 'entry.ts', formats: ['es'] } } };\n`,
    );

    await configurePackedPnpmConsumer(consumerDirectory, manifests, combination.runtimeOverrides);
    await runAsync(
      'npx',
      [
        '--yes',
        `pnpm@${pnpmVersion}`,
        'install',
        '--strict-peer-dependencies',
        '--ignore-scripts',
        '--reporter',
        'append-only',
        '--store-dir',
        join(consumerDirectory, '.pnpm-store'),
      ],
      consumerDirectory,
    );
    const nodeOutput = await runAsync(
      'node',
      [
        '--input-type=module',
        '-e',
        "import('@svadmin/surface').then((module) => console.info(typeof module.validateSurfaceSpec))",
      ],
      consumerDirectory,
    );
    const vitePath = join(repositoryRoot, 'node_modules', 'vite', 'bin', 'vite.js');
    const buildOutput = await runAsync('node', [vitePath, 'build', '--config', 'vite.config.mjs'], consumerDirectory);
    outputs.push(`${combination.name}: ${nodeOutput.trim()}\n${buildOutput.trim()}`);
  }

  return outputs.join('\n');
}

async function main(): Promise<void> {
  const temporaryDirectory = await mkdtemp(join(tmpdir(), 'svadmin-pack-check-'));

  try {
    const results = new Map<string, PackResult>();
    const manifests = new Map<string, PackageManifest>();
    const expectationsByDirectory = new Map(
      expectations.map((expectation) => [join(repositoryRoot, expectation.directory), expectation]),
    );
    const workspacePackages = await discoverWorkspacePackages();
    const versions = new Map(
      workspacePackages.map(({ manifest }) => {
        assert(manifest.version, `${manifest.name}: missing workspace version`);
        return [manifest.name, manifest.version] as const;
      }),
    );
    const uiPackage = workspacePackages.find(({ manifest }) => manifest.name === '@svadmin/ui');
    assert(uiPackage, '@svadmin/ui: workspace package was not discovered');
    assertUiDependencyContract(uiPackage.manifest);

    const packConcurrency = resolvePackConcurrency('SVADMIN_PACK_CONCURRENCY', 6);
    const packedEntries = await mapWithConcurrency(
      workspacePackages,
      packConcurrency,
      async ({ directory: packageDirectory, manifest }) => {
        const expectation = expectationsByDirectory.get(packageDirectory);
        const output = await runAsync(
          'npm',
          ['pack', '--json', '--pack-destination', temporaryDirectory],
          packageDirectory,
        );
        const result = await stagePublishedPack(temporaryDirectory, parsePackResult(output, manifest.name), versions);
        const filePaths = new Set(result.files.map((file) => file.path));

        for (const target of collectManifestTargets(manifest)) {
          assert(filePaths.has(target), `${manifest.name}: manifest target is missing from tarball: ${target}`);
        }

        for (const file of result.files) {
          if (!file.path.endsWith('.css')) continue;
          const packedCssContent = await readFile(join(packageDirectory, file.path), 'utf8');
          assertPackedCssReferences(manifest.name, file.path, packedCssContent, filePaths);
        }

        assert(
          !result.files.some((file) => isUnexpectedPackedTestArtifact(manifest.name, file.path)),
          `${manifest.name}: tarball unexpectedly publishes test or fixture files`,
        );

        if (expectation) {
          for (const requiredFile of expectation.requiredFiles) {
            assert(filePaths.has(requiredFile), `${expectation.name}: tarball is missing ${requiredFile}`);
          }

          for (const excludedFile of expectation.excludedFiles ?? []) {
            assert(!filePaths.has(excludedFile), `${expectation.name}: tarball unexpectedly publishes ${excludedFile}`);
          }

          for (const contentAssertion of expectation.contentAssertions ?? []) {
            const rawContent = await readFile(join(packageDirectory, contentAssertion.path), 'utf8');
            const content = contentAssertion.path.endsWith('.css') ? stripCssComments(rawContent) : rawContent;
            for (const expectedText of contentAssertion.includes ?? []) {
              assert(
                content.includes(expectedText),
                `${expectation.name}: ${contentAssertion.path} is missing ${JSON.stringify(expectedText)}`,
              );
            }
            for (const forbiddenText of contentAssertion.excludes ?? []) {
              assert(
                !content.includes(forbiddenText),
                `${expectation.name}: ${contentAssertion.path} unexpectedly contains ${JSON.stringify(forbiddenText)}`,
              );
            }
          }

          // These packages are intentionally built to dist and must not fall back
          // to publishing source files when their build step is misconfigured.
          assert(
            !result.files.some((file) => file.path.startsWith('src/')),
            `${expectation.name}: tarball unexpectedly publishes raw src files`,
          );
        }

        if (manifest.name === '@svadmin/ai-elements') {
          await assertAiElementsPackageSurface(packageDirectory, manifest, filePaths);
        }

        return { manifest, result };
      },
    );

    for (const { manifest, result } of packedEntries) {
      results.set(manifest.name, result);
      manifests.set(manifest.name, manifest);
      console.info(`${manifest.name}: ${result.files.length} tarball entries verified`);
    }

    for (const expectation of expectations) {
      if (!results.has(expectation.name)) {
        assert(false, `${expectation.name}: expected workspace package was not discovered`);
      }
    }

    const createSvadminPack = results.get('@svadmin/create');
    assert(createSvadminPack, '@svadmin/create: missing tarball for packed CLI verification');

    // 预先热身 npx pnpm 缓存，避免多个并发消费者安装同时首次下载 pnpm 导致缓存竞争。
    await runAsync('npx', ['--yes', `pnpm@${pnpmVersion}`, '--version'], temporaryDirectory);

    const consumerConcurrency = resolvePackConcurrency('SVADMIN_PACK_CONSUMER_CONCURRENCY', 3);
    const consumerTasks: ReadonlyArray<() => Promise<string>> = [
      () => createConsumer(temporaryDirectory, results),
      () => verifyCreateSvadminPackedCli(join(temporaryDirectory, createSvadminPack.filename)),
      () => verifyUiPeerTree(temporaryDirectory, results, manifests),
      () => verifyUiPnpmPeerTree(temporaryDirectory, results, manifests),
      () => verifyAiElementsPnpmConsumer(temporaryDirectory, results, manifests),
      () => verifySurfaceCompatibility(temporaryDirectory, results, manifests),
    ];
    const consumerOutputs = await mapWithConcurrency(consumerTasks, consumerConcurrency, async (task) => task());
    for (const output of consumerOutputs) {
      console.info(output.trim());
    }

    for (const result of results.values()) {
      await access(join(temporaryDirectory, result.filename));
    }
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

if (import.meta.main) await main();
