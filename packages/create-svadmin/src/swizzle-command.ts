/**
 * `svadmin swizzle` — eject official UI components into user space for deep customization.
 *
 * Implements the Vibe Coding 4-Tier Escape Hatch Ladder (Level 4: source customization).
 * Supports single-file wrapper swizzling with Svelte 5 `bind:` prop forwarding,
 * multi-file `--eject` (copying component `.svelte` plus co-located `.ts` helper/type modules),
 * Pro components, and standard page templates. Dry-run by default, applies with `--write`.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';
import {
  extractBindablePropsFromSource,
  SWIZZLE_CATALOG,
  type SwizzleCatalogEntry,
  type SwizzleCategory,
} from './swizzle-catalog';

export { SWIZZLE_CATALOG, type SwizzleCatalogEntry, type SwizzleCategory };

export interface SwizzleCommandOptions {
  component?: string;
  list?: boolean;
  eject?: boolean;
  projectDirectory?: string;
  targetDir?: string;
  write?: boolean;
}

export interface SwizzleFilePlan {
  targetFilePath: string;
  relativePath: string;
  content: string;
  exists: boolean;
  sourceFilePath?: string;
  kind: 'component' | 'helper';
}

export interface SwizzlePlan {
  component: string;
  targetFilePath: string;
  relativePath: string;
  content: string;
  exists: boolean;
  sourceFilePath?: string;
  files: SwizzleFilePlan[];
}

/** Map internal `packages/ui/src/*` module keys (outside `components/`) to valid public `@svadmin/ui` exports. */
const PUBLIC_UI_MODULE_EXPORTS: Readonly<Record<string, string>> = {
  index: '@svadmin/ui',
  'pro/index': '@svadmin/ui/pro',
  pro: '@svadmin/ui/pro',
  'primitives/index': '@svadmin/ui/primitives',
  primitives: '@svadmin/ui/primitives',
  'rendering/index': '@svadmin/ui/rendering',
  rendering: '@svadmin/ui/rendering',
  'media/index': '@svadmin/ui/media',
  media: '@svadmin/ui/media',
  'rich-content/index': '@svadmin/ui/rich-content',
  'rich-content': '@svadmin/ui/rich-content',
  'design-contract': '@svadmin/ui/design-contract',
  recipes: '@svadmin/ui/recipes',
  'component-registry.svelte': '@svadmin/ui/component-registry',
  'component-registry': '@svadmin/ui/component-registry',
  'editor-config.svelte': '@svadmin/ui/editor-config',
  'editor-config': '@svadmin/ui/editor-config',
  utils: '@svadmin/ui/primitives',
  icons: '@svadmin/ui',
  'notifications.svelte': '@svadmin/ui',
  'confirm-dialog.svelte': '@svadmin/ui',
  'ui-preferences.svelte': '@svadmin/ui',
  'admin-feedback.svelte': '@svadmin/ui',
  'devtools-bridge': '@svadmin/ui',
  'breakpoint.svelte': '@svadmin/ui',
  'theme-token-export': '@svadmin/ui',
  'reference-data': '@svadmin/ui',
  'r3-exports': '@svadmin/ui',
  'r4-exports': '@svadmin/ui',
  'wave29-exports': '@svadmin/ui',
  'core-governance': '@svadmin/ui',
};

function collectUiRootDirs(projectDir?: string): Array<{ kind: 'dist' | 'src'; dir: string }> {
  const roots: Array<{ kind: 'dist' | 'src'; dir: string }> = [];
  const seen = new Set<string>();
  const pushIfDir = (kind: 'dist' | 'src', candidate: string | undefined): void => {
    if (!candidate) return;
    const resolved = path.resolve(candidate);
    if (!seen.has(resolved) && fs.existsSync(resolved)) {
      seen.add(resolved);
      roots.push({ kind, dir: resolved });
    }
  };

  const tryRequireUiPkg = (anchorFile: string): void => {
    try {
      const req = createRequire(anchorFile);
      const pkgPath = req.resolve('@svadmin/ui/package.json');
      const uiRoot = path.dirname(pkgPath);
      pushIfDir('dist', path.join(uiRoot, 'dist', 'components'));
      pushIfDir('src', path.join(uiRoot, 'src', 'components'));
    } catch {
      // Continue fallback probing when @svadmin/ui is not resolvable here.
    }
  };

  if (projectDir) {
    tryRequireUiPkg(path.join(path.resolve(projectDir), 'package.json'));
    pushIfDir('dist', path.join(projectDir, 'node_modules', '@svadmin', 'ui', 'dist', 'components'));
    pushIfDir('src', path.join(projectDir, 'node_modules', '@svadmin', 'ui', 'src', 'components'));
  }

  tryRequireUiPkg(import.meta.url);
  pushIfDir('dist', path.join(process.cwd(), 'node_modules', '@svadmin', 'ui', 'dist', 'components'));
  pushIfDir('src', path.join(process.cwd(), 'node_modules', '@svadmin', 'ui', 'src', 'components'));

  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  pushIfDir('dist', path.resolve(moduleDir, '../../ui/dist/components'));
  pushIfDir('src', path.resolve(moduleDir, '../../ui/src/components'));
  pushIfDir('dist', path.resolve(moduleDir, '../../../packages/ui/dist/components'));
  pushIfDir('src', path.resolve(moduleDir, '../../../packages/ui/src/components'));

  return roots;
}

/**
 * 解析 `@svadmin/ui` 组件源码目录列表，优先从已构建包 `@svadmin/ui/dist/components/` 解析，
 * 并回退到工作区 `packages/ui/dist/components/` 与 `src/components/`。
 */
export function resolveUiComponentsDirs(projectDir?: string): string[] {
  return collectUiRootDirs(projectDir).map((entry) => entry.dir);
}

/** 按文件名在 `@svadmin/ui/dist/components/` 及子目录中定位组件源文件。 */
export function resolveUiComponentSource(sourceFile: string, projectDir?: string): string | null {
  const dirs = resolveUiComponentsDirs(projectDir);
  const subDirs = ['', 'fields', 'content', 'pro', 'pro-form', 'templates'];
  for (const dir of dirs) {
    if (sourceFile.includes('/')) {
      const direct = path.join(dir, sourceFile);
      if (fs.existsSync(direct)) return direct;
    }
    for (const sub of subDirs) {
      const candidate = sub ? path.join(dir, sub, sourceFile) : path.join(dir, sourceFile);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function findRootForFile(
  filePath: string,
  roots: Array<{ kind: 'dist' | 'src'; dir: string }>,
): { kind: 'dist' | 'src'; dir: string } | undefined {
  const resolved = path.resolve(filePath);
  return roots.find((r) => resolved.startsWith(r.dir + path.sep) || resolved === r.dir);
}

function findParentRootForFile(
  filePath: string,
  roots: Array<{ kind: 'dist' | 'src'; dir: string }>,
): { kind: 'dist' | 'src'; dir: string } | undefined {
  const resolved = path.resolve(filePath);
  return roots.find((r) => {
    const pkgRoot = path.dirname(r.dir);
    return resolved.startsWith(pkgRoot + path.sep) || resolved === pkgRoot;
  });
}

function resolveCompanionSource(
  specifier: string,
  fromSourceFile: string,
  roots: Array<{ kind: 'dist' | 'src'; dir: string }>,
  isEntryFile: boolean,
): { sourceFilePath: string; targetRelPath: string; kind: 'component' | 'helper' } | null {
  const fromRoot = findRootForFile(fromSourceFile, roots) ?? findParentRootForFile(fromSourceFile, roots);
  const fromDir = path.dirname(fromSourceFile);

  if (specifier.startsWith('./') && !specifier.startsWith('./ui/')) {
    const isSvelte = specifier.endsWith('.svelte');
    if (isSvelte) {
      if (path.basename(specifier) !== 'TemplatePageShell.svelte') return null;
      const candidate = path.resolve(fromDir, specifier);
      if (!fs.existsSync(candidate)) return null;
      return {
        sourceFilePath: candidate,
        targetRelPath: path.basename(candidate),
        kind: 'component',
      };
    }

    const stripped = specifier.replace(/^\.\//, '').replace(/\.(?:js|ts|mts)$/, '');
    if (!stripped || stripped.endsWith('.test') || stripped.endsWith('.test.svelte')) return null;

    const baseTargetDir = fromRoot ? path.relative(fromRoot.dir, fromDir) : '';
    const candidateSubPaths = [`${stripped}.ts`, `${stripped}.svelte.ts`, `${stripped}.js`];
    const orderedRoots = [
      ...roots.filter((r) => r.kind === 'src'),
      ...roots.filter((r) => r.kind === 'dist'),
    ];

    for (const root of orderedRoots) {
      const dirInRoot = baseTargetDir && !baseTargetDir.startsWith('..')
        ? path.join(root.dir, baseTargetDir)
        : root.dir;
      for (const sub of candidateSubPaths) {
        const candidate = path.resolve(dirInRoot, sub);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return {
            sourceFilePath: candidate,
            targetRelPath: sub.replace(/\\/g, '/'),
            kind: 'helper',
          };
        }
      }
    }
    return null;
  }

  // Co-locate unexported internal helpers referenced via `../<helper>` above `components/`
  // (e.g. `../router-state.svelte.js`, `../overflow-tooltip.js`, `../default-theme.js`).
  if (specifier.startsWith('../') && fromRoot) {
    const fromRelDir = path.posix.normalize(
      path.relative(fromRoot.dir, fromDir).replace(/\\/g, '/'),
    );
    const basePosix = fromRelDir === '.' ? '' : fromRelDir;
    const joined = path.posix.normalize(basePosix ? `${basePosix}/${specifier}` : specifier);
    if (!joined.startsWith('../')) return null;

    const pkgRel = joined.replace(/^\.\.\//, '').replace(/\.(?:js|ts|mts)$/, '');
    if (pkgRel in PUBLIC_UI_MODULE_EXPORTS) return null;

    const orderedRoots = [
      ...roots.filter((r) => r.kind === 'src'),
      ...roots.filter((r) => r.kind === 'dist'),
    ];
    for (const root of orderedRoots) {
      const uiRoot = path.dirname(root.dir);
      for (const ext of ['.ts', '.svelte.ts', '.js']) {
        const candidate = path.resolve(uiRoot, `${pkgRel}${ext}`);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const prefix = isEntryFile ? '_helpers/' : '';
          return {
            sourceFilePath: candidate,
            targetRelPath: `${prefix}${pkgRel}${ext}`,
            kind: 'helper',
          };
        }
      }
    }
  }

  return null;
}

const RELATIVE_IMPORT_RE = /(from\s+|import\s*\(\s*)(['"])(\.[^'"]+)\2/g;

function normalizeSubpathForPackage(joined: string, componentsRootDir: string): string {
  if (joined.startsWith('ui/') && !/\.[a-z0-9]+$/i.test(joined)) {
    const indexJs = path.join(componentsRootDir, joined, 'index.js');
    const indexTs = path.join(componentsRootDir, joined, 'index.ts');
    if (fs.existsSync(indexJs) || fs.existsSync(indexTs)) {
      return `${joined}/index.js`;
    }
  }
  return joined;
}

/**
 * Rewrite relative imports inside an ejected `@svadmin/ui` component or helper so they
 * point to valid `@svadmin/ui` package exports (`@svadmin/ui`, `@svadmin/ui/primitives`,
 * `@svadmin/ui/components/...`) or co-located local paths rather than nonexistent subpaths.
 */
export function rewriteEjectedImports(
  rawSource: string,
  fromSourceFile: string,
  componentsRootDir: string,
  copiedSpecifiers: ReadonlyMap<string, string> | ReadonlySet<string>,
): string {
  const fromRelDir = path.posix.normalize(
    path.relative(componentsRootDir, path.dirname(fromSourceFile)).replace(/\\/g, '/'),
  );
  const baseComponentsPosix = fromRelDir === '.' ? '' : fromRelDir;

  return rawSource.replace(RELATIVE_IMPORT_RE, (full, prefix: string, quoteChar: string, spec: string) => {
    if (copiedSpecifiers instanceof Map) {
      const localRel = copiedSpecifiers.get(spec);
      if (localRel) {
        return `${prefix}${quoteChar}${localRel}${quoteChar}`;
      }
    } else if (copiedSpecifiers.has(spec)) {
      return full;
    }

    if (spec.startsWith('./ui/')) {
      const sub = normalizeSubpathForPackage(
        baseComponentsPosix ? `${baseComponentsPosix}/${spec.slice(2)}` : spec.slice(2),
        componentsRootDir,
      );
      return `${prefix}${quoteChar}@svadmin/ui/components/${sub}${quoteChar}`;
    }

    if (spec.startsWith('./') || spec.startsWith('../')) {
      const joined = path.posix.normalize(
        baseComponentsPosix ? `${baseComponentsPosix}/${spec}` : spec,
      );
      if (joined.startsWith('../')) {
        const pkgRel = joined.replace(/^\.\.\//, '');
        const pkgKey = pkgRel.replace(/\.(?:js|ts|mts)$/, '');
        const mappedExport = PUBLIC_UI_MODULE_EXPORTS[pkgKey];
        if (mappedExport) {
          return `${prefix}${quoteChar}${mappedExport}${quoteChar}`;
        }
        // Fallback: if another `../` prefix climbed out of nested components, strip extra `../` safely.
        const cleanSub = pkgKey.replace(/^\.\.\//, '');
        return `${prefix}${quoteChar}${PUBLIC_UI_MODULE_EXPORTS[cleanSub] ?? '@svadmin/ui'}${quoteChar}`;
      }
      const normalizedSub = normalizeSubpathForPackage(joined, componentsRootDir);
      return `${prefix}${quoteChar}@svadmin/ui/components/${normalizedSub}${quoteChar}`;
    }

    return full;
  });
}

function toPosixRelativeImport(fromFile: string, toFile: string): string {
  let rel = path.relative(path.dirname(fromFile), toFile).replace(/\\/g, '/');
  if (!rel.startsWith('.')) {
    rel = `./${rel}`;
  }
  return rel.replace(/\.ts$/, '');
}

function collectEjectedFiles(
  entrySourceFile: string,
  entryTargetFilePath: string,
  projectDir: string,
  roots: Array<{ kind: 'dist' | 'src'; dir: string }>,
): SwizzleFilePlan[] {
  const targetBaseDir = path.dirname(entryTargetFilePath);
  const visitedSources = new Set<string>();
  const plans: SwizzleFilePlan[] = [];

  interface QueueItem {
    sourceFilePath: string;
    targetFilePath: string;
    kind: 'component' | 'helper';
    isEntry: boolean;
  }

  const queue: QueueItem[] = [
    { sourceFilePath: entrySourceFile, targetFilePath: entryTargetFilePath, kind: 'component', isEntry: true },
  ];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const resolvedSrc = path.resolve(current.sourceFilePath);
    if (visitedSources.has(resolvedSrc)) continue;
    visitedSources.add(resolvedSrc);

    const raw = fs.readFileSync(resolvedSrc, 'utf8');
    const copiedSpecifiers = new Map<string, string>();
    const helpersRootDir = path.join(targetBaseDir, '_helpers');

    const matches = raw.matchAll(RELATIVE_IMPORT_RE);
    for (const match of matches) {
      const spec = match[3];
      if (!spec) continue;
      const companion = resolveCompanionSource(spec, resolvedSrc, roots, current.isEntry);
      if (!companion) continue;
      const companionTarget = companion.targetRelPath.startsWith('_helpers/')
        ? path.join(targetBaseDir, companion.targetRelPath)
        : current.isEntry
          ? path.join(path.dirname(current.targetFilePath), companion.targetRelPath)
          : path.join(helpersRootDir, path.basename(companion.targetRelPath));
      copiedSpecifiers.set(spec, toPosixRelativeImport(current.targetFilePath, companionTarget));
      if (!visitedSources.has(path.resolve(companion.sourceFilePath))) {
        queue.push({
          sourceFilePath: companion.sourceFilePath,
          targetFilePath: companionTarget,
          kind: companion.kind,
          isEntry: false,
        });
      }
    }

    const root = findRootForFile(resolvedSrc, roots) ?? findParentRootForFile(resolvedSrc, roots);
    const rootDir = root?.dir ?? path.dirname(resolvedSrc);
    const rewritten = rewriteEjectedImports(raw, resolvedSrc, rootDir, copiedSpecifiers);

    plans.push({
      targetFilePath: current.targetFilePath,
      relativePath: path.relative(projectDir, current.targetFilePath),
      content: rewritten,
      exists: fs.existsSync(current.targetFilePath),
      sourceFilePath: resolvedSrc,
      kind: current.kind,
    });
  }

  return plans.filter((p) => path.resolve(p.targetFilePath).startsWith(path.resolve(targetBaseDir)));
}

function resolveWrapperBindableProps(
  entry: SwizzleCatalogEntry,
  projectDir: string,
): string[] {
  const fromCatalog = entry.bindableProps ?? [];
  const sourcePath = resolveUiComponentSource(entry.sourceFile, projectDir);
  if (!sourcePath) return [...fromCatalog];
  try {
    const raw = fs.readFileSync(sourcePath, 'utf8');
    const detected = extractBindablePropsFromSource(raw);
    const merged = new Set([...fromCatalog, ...detected]);
    return [...merged];
  } catch {
    return [...fromCatalog];
  }
}

function buildSwizzleWrapperContent(
  entry: SwizzleCatalogEntry,
  importPkg: '@svadmin/ui' | '@svadmin/ui/pro',
  bindableProps: readonly string[],
): string {
  const baseName = `Base${entry.name}`;
  const slug = entry.name.toLowerCase();

  if (bindableProps.length === 0) {
    return `<script lang="ts">
  // Swizzled from ${importPkg}: ${entry.name}
  // Customize slots, classes, or wrapper state to match your design tokens.
  import type { ComponentProps } from 'svelte';
  import { ${entry.name} as ${baseName} } from '${importPkg}';

  type Props = ComponentProps<typeof ${baseName}>;
  let props: Props = $props();
</script>

<div class="svadmin-swizzled svadmin-swizzled--${slug}" data-swizzled-component="${entry.name}">
  <${baseName} {...props} />
</div>
`;
  }

  const destructuredBindings = bindableProps.map((prop) => `    ${prop} = $bindable(),`).join('\n');
  const forwardedBindings = bindableProps.map((prop) => `bind:${prop}`).join(' ');

  return `<script lang="ts">
  // Swizzled from ${importPkg}: ${entry.name}
  // Customize slots, classes, or wrapper state to match your design tokens.
  import type { ComponentProps } from 'svelte';
  import { ${entry.name} as ${baseName} } from '${importPkg}';

  type Props = ComponentProps<typeof ${baseName}>;
  let {
${destructuredBindings}
    ...restProps
  }: Props = $props();
</script>

<div class="svadmin-swizzled svadmin-swizzled--${slug}" data-swizzled-component="${entry.name}">
  <${baseName} ${forwardedBindings} {...restProps} />
</div>
`;
}

/** Eject a raw `@svadmin/ui` component file by name (used by legacy `svadmin eject` command). */
export function ejectUiComponentFiles(
  componentFileName: string,
  projectDir: string,
  targetDir = 'src/components/svadmin',
): SwizzleFilePlan[] {
  const candidateSource = resolveUiComponentSource(componentFileName, projectDir);
  if (!candidateSource) return [];
  const roots = collectUiRootDirs(projectDir);
  const targetFilePath = path.join(projectDir, targetDir, path.basename(componentFileName));
  return collectEjectedFiles(candidateSource, targetFilePath, projectDir, roots);
}

export function planSwizzle(options: SwizzleCommandOptions): SwizzlePlan {
  if (!options.component) {
    throw new Error('Component name is required. Use --list to see available components.');
  }

  const component = options.component;
  const catalogEntry = SWIZZLE_CATALOG.find(
    (c) => c.name.toLowerCase() === component.toLowerCase(),
  );

  if (!catalogEntry) {
    const valid = SWIZZLE_CATALOG.map((c) => c.name).join(', ');
    throw new Error(`Unknown component "${options.component}". Available components: ${valid}`);
  }

  const projectDir = path.resolve(process.cwd(), options.projectDirectory ?? '.');
  const targetSubDir = options.targetDir ?? 'src/components/svadmin';
  const targetFileName = `${catalogEntry.name}.svelte`;
  const targetFilePath = path.join(projectDir, targetSubDir, targetFileName);
  const relativePath = path.relative(projectDir, targetFilePath);
  const importPkg = catalogEntry.importPackage ?? '@svadmin/ui';
  const bindableProps = resolveWrapperBindableProps(catalogEntry, projectDir);
  const wrapperContent = buildSwizzleWrapperContent(catalogEntry, importPkg, bindableProps);

  if (options.eject) {
    const candidateSource = resolveUiComponentSource(catalogEntry.sourceFile, projectDir);
    if (candidateSource) {
      const roots = collectUiRootDirs(projectDir);
      const files = collectEjectedFiles(candidateSource, targetFilePath, projectDir, roots);
      const primary = files[0];
      if (primary) {
        return {
          component: catalogEntry.name,
          targetFilePath: primary.targetFilePath,
          relativePath: primary.relativePath,
          content: primary.content,
          exists: primary.exists,
          ...(primary.sourceFilePath !== undefined ? { sourceFilePath: primary.sourceFilePath } : {}),
          files,
        };
      }
    }
  }

  const exists = fs.existsSync(targetFilePath);
  const primaryFile: SwizzleFilePlan = {
    targetFilePath,
    relativePath,
    content: wrapperContent,
    exists,
    kind: 'component',
  };

  return {
    component: catalogEntry.name,
    targetFilePath,
    relativePath,
    content: wrapperContent,
    exists,
    files: [primaryFile],
  };
}

export async function swizzleCommand(args: string[]): Promise<void> {
  let list = false;
  let write = false;
  let eject = false;
  let component: string | undefined;
  let targetDir: string | undefined;
  let projectDirectory: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg === '--list' || arg === '-l') {
      list = true;
    } else if (arg === '--write' || arg === '-w') {
      write = true;
    } else if (arg === '--eject' || arg === '-e') {
      eject = true;
    } else if (arg === '--target' || arg === '-t') {
      targetDir = args[++i];
    } else if (arg.startsWith('--target=')) {
      targetDir = arg.slice(9);
    } else if (!arg.startsWith('-') && !component) {
      component = arg;
    } else if (!arg.startsWith('-') && component && !projectDirectory) {
      projectDirectory = arg;
    }
  }

  if (list) {
    console.log(pc.cyan('\nAvailable ejectable components & templates for `svadmin swizzle`:\n'));
    for (const entry of SWIZZLE_CATALOG) {
      const badge = pc.magenta(`[${entry.category}]`.padEnd(10));
      console.log(`  ${pc.bold(entry.name.padEnd(32))} ${badge} ${pc.dim(entry.description)}`);
    }
    console.log('');
    return;
  }

  if (!component) {
    console.log(pc.yellow('Usage: svadmin swizzle <component> [--eject] [--write] [--target <dir>]'));
    console.log(pc.dim('Run `svadmin swizzle --list` to view all available components and templates.\n'));
    return;
  }

  const planOptions: SwizzleCommandOptions = { component, write, eject };
  if (projectDirectory !== undefined) planOptions.projectDirectory = projectDirectory;
  if (targetDir !== undefined) planOptions.targetDir = targetDir;
  const plan = planSwizzle(planOptions);

  console.log(pc.cyan(`\nSwizzle Plan for <${plan.component}> (${plan.files.length} file(s)):`));
  for (const file of plan.files) {
    const tag = file.kind === 'helper' ? pc.dim('[helper]') : pc.cyan('[component]');
    const status = file.exists ? pc.yellow('overwrite') : pc.green('new');
    console.log(`  ${tag} ${pc.bold(file.relativePath)} (${status})`);
  }

  if (write) {
    for (const file of plan.files) {
      fs.mkdirSync(path.dirname(file.targetFilePath), { recursive: true });
      fs.writeFileSync(file.targetFilePath, file.content, 'utf8');
    }
    console.log(pc.green(`\n✓ Successfully swizzled <${plan.component}> (${plan.files.length} file(s)) to ${path.dirname(plan.relativePath)}!\n`));
  } else {
    console.log(pc.dim('\nDry-run complete. Re-run with `--write` to apply.\n'));
  }
}
