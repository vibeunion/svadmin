import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { matchesGlob, relative, resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dir, '..');
const extensions = [{ extension: '.svelte', isMixedContent: true, scriptKind: ts.ScriptKind.Deferred }];
const host: ts.ParseConfigFileHost = {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: diagnostic => {
    throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  },
};

function project(path: string): ts.ParsedCommandLine {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    resolve(root, path), {}, host, undefined, undefined, extensions,
  );
  if (!parsed) throw new Error(`Could not parse ${path}`);
  if (parsed.errors.length) {
    throw new Error(parsed.errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n'));
  }
  return parsed;
}

const requiredStrictFlags = [
  'strict', 'noUncheckedIndexedAccess', 'exactOptionalPropertyTypes',
  'noImplicitOverride', 'noPropertyAccessFromIndexSignature', 'noFallthroughCasesInSwitch',
] as const;
const inheritedStrictFlags = [
  'noImplicitAny', 'noImplicitThis', 'strictNullChecks', 'strictFunctionTypes',
  'strictBindCallApply', 'strictPropertyInitialization', 'alwaysStrict',
  'useUnknownInCatchVariables', 'strictBuiltinIteratorReturn',
] as const;

export function assertStrictOptions(name: string, options: ts.CompilerOptions): void {
  const missing = requiredStrictFlags.filter(flag => options[flag] !== true);
  const disabled = inheritedStrictFlags.filter(flag => options[flag] === false);
  if (options.skipLibCheck !== false || missing.length || disabled.length) {
    throw new Error(`${name} weakens strict checks: ${[
      ...missing, ...disabled, ...(options.skipLibCheck !== false ? ['skipLibCheck'] : []),
    ].join(', ')}`);
  }
}

export function assertStrictProject(path: string): void {
  assertStrictOptions(path, project(path).options);
}

export function assertCoverage(
  expected: readonly string[],
  browser: readonly string[],
  bun: readonly string[],
): void {
  const covered = new Set([...browser, ...bun]);
  const missing = expected.filter(file => !covered.has(file));
  if (missing.length) throw new Error(`Files missing strict checking:\n${missing.join('\n')}`);
}

export function assertRuntimeImports(file: string, source: string, runtime: 'browser' | 'bun'): void {
  const info = ts.preProcessFile(source, true, true);
  const references = [...info.importedFiles, ...info.typeReferenceDirectives].map(item => item.fileName);
  const incompatible = references.filter(name => runtime === 'browser'
    ? name === 'bun' || name === '@types/bun' || name === 'bun-types' || name.startsWith('bun:')
    : name === 'vite/client' || name === 'vitest' || name.startsWith('vitest/'));
  if (incompatible.length) {
    throw new Error(`${file} is assigned to ${runtime} but imports ${incompatible.join(', ')}`);
  }
}

export function assertContentMapperCoverage(patterns: readonly string[], files: readonly string[]): void {
  if (patterns.length === 0) {
    throw new Error('tsconfig.json must declare contentMappers.include patterns for workspace Svelte files');
  }
  const missing = files.filter(file => !patterns.some(pattern => matchesGlob(file, pattern)));
  if (missing.length) {
    throw new Error(`Svelte files missing from contentMappers.include:\n${missing.join('\n')}`);
  }
}

export function assertVendorDeclarationBridges(files: readonly string[], hasDeclaration: (file: string) => boolean): void {
  const missing = files.filter(file => !hasDeclaration(file));
  if (missing.length) {
    throw new Error(`Vendor Svelte files excluded from content mapper must ship sibling .svelte.d.ts bridges:\n${missing.join('\n')}`);
  }
}

const skippedDirectories = new Set(['node_modules', 'dist', '.svelte-kit', 'build', '.git', '.vite', '.content-recipe-verification']);
const vendorPrefix = 'packages/ai-elements/vendor/';

function workspaceSvelteFiles(): { files: string[]; vendorFiles: string[] } {
  const files: string[] = [];
  const vendorFiles: string[] = [];
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      const file = relative(root, path).split('\\').join('/');
      if (entry.isDirectory()) {
        if (skippedDirectories.has(entry.name)) continue;
        visit(path);
        continue;
      }
      if (!entry.name.endsWith('.svelte')) continue;
      if (file.startsWith(vendorPrefix)) vendorFiles.push(file);
      else files.push(file);
    }
  };
  for (const directory of ['packages', 'example', 'docs', 'scripts', '.storybook', 'design']) {
    try {
      visit(resolve(root, directory));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return { files, vendorFiles };
}

const svelteCheckProjects = [
  'tsconfig.svelte-check.json',
  'tsconfig.dependencies.json',
  'packages/ui/tsconfig.json',
  'packages/ai-elements/tsconfig.json',
  'packages/ui-enterprise/tsconfig.json',
  'packages/surface/tsconfig.check.json',
  'packages/lite/example/tsconfig.svelte-check.json',
  'packages/charts/tsconfig.json',
  'packages/flow/tsconfig.svelte-check.json',
  'packages/dock/tsconfig.json',
  'packages/gpui/tsconfig.json',
  'example/tsconfig.json',
  'scripts/fixtures/svar-grid/tsconfig.json',
  'scripts/fixtures/ui-rendering/tsconfig.svelte-check.json',
  'design/admin-ui/preview/tsconfig.json',
] as const;

function remindSvelteCheckSkipLibCheckOverrides(): void {
  const skipped = svelteCheckProjects.filter(path => project(path).options.skipLibCheck === true);
  if (skipped.length === 0) return;
  console.warn(
    `Reminder: ${skipped.length} svelte-check projects use skipLibCheck:true to avoid the TS 7.1.2 hang with --noErrorTruncation + content mappers; strict tsc projects still enforce skipLibCheck:false. Remove each override once the upstream fix is available: ${skipped.join(', ')}`,
  );
}

function checkContentMapperCoverage(): void {
  const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
  if (config.error) {
    throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  }
  const mappers = (config.config as { contentMappers?: { include?: string[] }[] | null }).contentMappers;
  const patterns = Array.isArray(mappers) ? mappers.flatMap(mapper => mapper.include ?? []) : [];
  const { files, vendorFiles } = workspaceSvelteFiles();
  assertContentMapperCoverage(patterns, files);
  assertVendorDeclarationBridges(vendorFiles, file => existsSync(resolve(root, `${file}.d.ts`)));
  console.info(`Content mapper coverage: ${files.length} workspace Svelte files matched; ${vendorFiles.length} vendor Svelte declaration bridges verified.`);
  remindSvelteCheckSkipLibCheckOverrides();
}

export function checkWorkspaceCoverage(): void {
  const browser = project('tsconfig.browser.json');
  const bun = project('tsconfig.bun-tests.json');
  const inventory = project('tsconfig.json');
  assertStrictOptions('tsconfig.browser.json', browser.options);
  assertStrictOptions('tsconfig.bun-tests.json', bun.options);
  assertStrictOptions('tsconfig.json', inventory.options);
  assertCoverage(inventory.fileNames, browser.fileNames, bun.fileNames);
  for (const [runtime, files] of [['browser', browser.fileNames], ['bun', bun.fileNames]] as const) {
    for (const file of files) {
      if (file.endsWith('.svelte')) continue;
      assertRuntimeImports(relative(root, file), readFileSync(file, 'utf8'), runtime);
    }
  }
  checkContentMapperCoverage();
  console.info(`Type coverage: ${inventory.fileNames.length} source files; ${browser.fileNames.length} browser/Node, ${bun.fileNames.length} Bun roots.`);
}

if (import.meta.main) {
  const projects = process.argv.slice(2);
  if (projects.length) {
    for (const path of projects) assertStrictProject(path);
  } else checkWorkspaceCoverage();
}
