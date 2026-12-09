/**
 * `svadmin swizzle` — eject official UI components into user space for deep customization.
 *
 * Implements the Vibe Coding 4-Tier Escape Hatch Ladder (Level 4: source customization).
 * Supports single-file wrapper swizzling, multi-file `--eject` (copying component `.svelte`
 * plus co-located `.ts` helper/type modules), Pro components, and standard page templates.
 * Dry-run by default, applies with `--write`.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'picocolors';

export interface SwizzleCommandOptions {
  component?: string;
  list?: boolean;
  eject?: boolean;
  projectDirectory?: string;
  targetDir?: string;
  write?: boolean;
}

export type SwizzleCategory = 'core' | 'pro' | 'template';

export interface SwizzleCatalogEntry {
  name: string;
  category: SwizzleCategory;
  description: string;
  sourceFile: string;
  importPackage?: '@svadmin/ui' | '@svadmin/ui/pro';
}

export const SWIZZLE_CATALOG: SwizzleCatalogEntry[] = [
  // Core CRUD & shell components
  {
    name: 'AutoTable',
    category: 'core',
    description: 'Declarative data table with sorting, filtering, selection, and pagination',
    sourceFile: 'AutoTable.svelte',
  },
  {
    name: 'AutoForm',
    category: 'core',
    description: 'Schema-driven form with validation, dirty tracking, and responsive layout',
    sourceFile: 'AutoForm.svelte',
  },
  {
    name: 'ModalForm',
    category: 'core',
    description: 'Dialog-based modal form with submit and cancel lifecycle',
    sourceFile: 'ModalForm.svelte',
  },
  {
    name: 'DrawerForm',
    category: 'core',
    description: 'Slide-over drawer form for detail editing without page leaves',
    sourceFile: 'DrawerForm.svelte',
  },
  {
    name: 'Sidebar',
    category: 'core',
    description: 'Application navigation sidebar with collapsible menu tree and badge indicators',
    sourceFile: 'Sidebar.svelte',
  },
  {
    name: 'RecordDetailDrawer',
    category: 'core',
    description: 'High-density record preview and detail drawer',
    sourceFile: 'RecordDetailDrawer.svelte',
  },

  // Pro components
  {
    name: 'BetaSchemaForm',
    category: 'pro',
    description: 'JSON-driven Pro schema form supporting step, query, modal, and drawer layouts',
    sourceFile: 'BetaSchemaForm.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'QueryFilter',
    category: 'pro',
    description: 'Collapsible multi-column table filter bar with reset and expand controls',
    sourceFile: 'QueryFilter.svelte',
  },
  {
    name: 'LightFilter',
    category: 'pro',
    description: 'Compact inline popover filter bar for high-density toolbars',
    sourceFile: 'LightFilter.svelte',
  },
  {
    name: 'ProDescriptions',
    category: 'pro',
    description: 'Structured key-value detail grid with valueType formatting and copy actions',
    sourceFile: 'ProDescriptions.svelte',
  },
  {
    name: 'ProCard',
    category: 'pro',
    description: 'Composable dashboard card with tabs, split panes, and collapsible header',
    sourceFile: 'ProCard.svelte',
  },
  {
    name: 'ProField',
    category: 'pro',
    description: 'Unified read/edit field primitive driven by valueType',
    sourceFile: 'ProField.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'LoginFormPage',
    category: 'pro',
    description: 'Split-screen Pro login page with activity showcase and brand chrome',
    sourceFile: 'LoginFormPage.svelte',
    importPackage: '@svadmin/ui/pro',
  },
  {
    name: 'ThemeSettingsDrawer',
    category: 'pro',
    description: 'Interactive layout, density, preset, and color-scheme settings drawer',
    sourceFile: 'ThemeSettingsDrawer.svelte',
  },

  // Standard page templates
  {
    name: 'WorkplaceTemplate',
    category: 'template',
    description: 'Executive workplace dashboard page template with metrics and activity slots',
    sourceFile: 'templates/WorkplaceTemplate.svelte',
  },
  {
    name: 'MonitorTemplate',
    category: 'template',
    description: 'Real-time operations monitor page template for telemetry gauges and charts',
    sourceFile: 'templates/MonitorTemplate.svelte',
  },
  {
    name: 'AnalysisTemplate',
    category: 'template',
    description: 'KPI strip and analytical charts page template',
    sourceFile: 'templates/AnalysisTemplate.svelte',
  },
  {
    name: 'MultiDimensionAnalysisTemplate',
    category: 'template',
    description: 'Multi-dimensional analytical breakdown page template',
    sourceFile: 'templates/MultiDimensionAnalysisTemplate.svelte',
  },
  {
    name: 'SearchTableTemplate',
    category: 'template',
    description: 'Standard search-filter + data-table operational page template',
    sourceFile: 'templates/SearchTableTemplate.svelte',
  },
  {
    name: 'SearchListTemplate',
    category: 'template',
    description: 'Searchable list and catalog page template',
    sourceFile: 'templates/SearchListTemplate.svelte',
  },
  {
    name: 'BasicFormTemplate',
    category: 'template',
    description: 'Single-column focused form page template',
    sourceFile: 'templates/BasicFormTemplate.svelte',
  },
  {
    name: 'GroupFormTemplate',
    category: 'template',
    description: 'Grouped multi-section form page template with contextual summary',
    sourceFile: 'templates/GroupFormTemplate.svelte',
  },
  {
    name: 'AdvancedFormTemplate',
    category: 'template',
    description: 'Wide enterprise form template with sticky FooterToolbar',
    sourceFile: 'templates/AdvancedFormTemplate.svelte',
  },
  {
    name: 'StepFormTemplate',
    category: 'template',
    description: 'Multi-step wizard form page template',
    sourceFile: 'templates/StepFormTemplate.svelte',
  },
  {
    name: 'BasicDetailTemplate',
    category: 'template',
    description: 'Structured read-only detail page template',
    sourceFile: 'templates/BasicDetailTemplate.svelte',
  },
  {
    name: 'AdvancedDetailTemplate',
    category: 'template',
    description: 'Multi-panel enterprise detail page template',
    sourceFile: 'templates/AdvancedDetailTemplate.svelte',
  },
  {
    name: 'BasicListTemplate',
    category: 'template',
    description: 'Clean administrative list page template',
    sourceFile: 'templates/BasicListTemplate.svelte',
  },
  {
    name: 'CardListTemplate',
    category: 'template',
    description: 'Multi-column card catalog page template',
    sourceFile: 'templates/CardListTemplate.svelte',
  },
  {
    name: 'AccountCenterTemplate',
    category: 'template',
    description: 'Account center overview page template with profile and tabs',
    sourceFile: 'templates/AccountCenterTemplate.svelte',
  },
  {
    name: 'UserInfoTemplate',
    category: 'template',
    description: 'User profile overview page template',
    sourceFile: 'templates/UserInfoTemplate.svelte',
  },
  {
    name: 'UserSettingsTemplate',
    category: 'template',
    description: 'Tabbed personal account and security settings page template',
    sourceFile: 'templates/UserSettingsTemplate.svelte',
  },
  {
    name: 'ProfileTemplate',
    category: 'template',
    description: 'Standard profile page template',
    sourceFile: 'templates/ProfileTemplate.svelte',
  },
  {
    name: 'BasicProfileTemplate',
    category: 'template',
    description: 'Basic profile page template',
    sourceFile: 'templates/BasicProfileTemplate.svelte',
  },
  {
    name: 'AdvancedProfileTemplate',
    category: 'template',
    description: 'Advanced profile page template with timeline and tabs',
    sourceFile: 'templates/AdvancedProfileTemplate.svelte',
  },
  {
    name: 'LoginTemplate',
    category: 'template',
    description: 'Standard login page template',
    sourceFile: 'templates/LoginTemplate.svelte',
  },
  {
    name: 'ResultTemplate',
    category: 'template',
    description: 'Success / info / warning outcome page template',
    sourceFile: 'templates/ResultTemplate.svelte',
  },
  {
    name: 'ExceptionTemplate',
    category: 'template',
    description: 'Standard 403 / 404 / 500 exception page template',
    sourceFile: 'templates/ExceptionTemplate.svelte',
  },
];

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
  const subDirs = ['', 'fields', 'content', 'pro', 'templates'];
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

function findRootForFile(filePath: string, roots: Array<{ kind: 'dist' | 'src'; dir: string }>): { kind: 'dist' | 'src'; dir: string } | undefined {
  const resolved = path.resolve(filePath);
  return roots.find((r) => resolved.startsWith(r.dir + path.sep) || resolved === r.dir);
}

function resolveCompanionSource(
  specifier: string,
  fromSourceFile: string,
  roots: Array<{ kind: 'dist' | 'src'; dir: string }>,
): { sourceFilePath: string; targetRelPath: string; kind: 'component' | 'helper' } | null {
  if (!specifier.startsWith('./') || specifier.startsWith('./ui/')) return null;

  const fromRoot = findRootForFile(fromSourceFile, roots);
  const fromDir = path.dirname(fromSourceFile);
  const baseTargetDir = fromRoot ? path.relative(fromRoot.dir, fromDir) : '';

  const isSvelte = specifier.endsWith('.svelte');
  if (isSvelte) {
    // Only co-locate template shell dependency for templates; other sibling Svelte components stay on @svadmin/ui.
    if (path.basename(specifier) !== 'TemplatePageShell.svelte') return null;
    const candidate = path.resolve(fromDir, specifier);
    if (!fs.existsSync(candidate)) return null;
    return {
      sourceFilePath: candidate,
      targetRelPath: path.basename(candidate),
      kind: 'component',
    };
  }

  // Co-located .ts / .svelte.ts helper/types modules (often imported with .js extension in ESM).
  const stripped = specifier.replace(/^\.\//, '').replace(/\.(?:js|ts|mts)$/, '');
  if (!stripped || stripped.endsWith('.test') || stripped.endsWith('.test.svelte')) return null;

  const candidateSubPaths = [
    `${stripped}.ts`,
    `${stripped}.svelte.ts`,
    `${stripped}.js`,
  ];

  // Prefer src/components for clean TypeScript helpers, then fall back to dist/components.
  const orderedRoots = [
    ...roots.filter((r) => r.kind === 'src'),
    ...roots.filter((r) => r.kind === 'dist'),
  ];

  for (const root of orderedRoots) {
    const dirInRoot = baseTargetDir ? path.join(root.dir, baseTargetDir) : root.dir;
    for (const sub of candidateSubPaths) {
      const candidate = path.resolve(dirInRoot, sub);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const cleanSub = sub.replace(/\\/g, '/');
        return {
          sourceFilePath: candidate,
          targetRelPath: cleanSub,
          kind: 'helper',
        };
      }
    }
  }
  return null;
}

const RELATIVE_IMPORT_RE = /(from\s+|import\s*\(\s*)(['"])(\.[^'"]+)\2/g;

function rewriteEjectedImports(
  rawSource: string,
  fromSourceFile: string,
  componentsRootDir: string,
  copiedSpecifiers: ReadonlySet<string>,
): string {
  const fromRelDir = path.posix.normalize(
    path.relative(componentsRootDir, path.dirname(fromSourceFile)).replace(/\\/g, '/'),
  );
  const baseComponentsPosix = fromRelDir === '.' ? '' : fromRelDir;

  return rawSource.replace(RELATIVE_IMPORT_RE, (full, prefix: string, quoteChar: string, spec: string) => {
    if (spec.startsWith('./ui/')) {
      const sub = baseComponentsPosix ? `${baseComponentsPosix}/${spec.slice(2)}` : spec.slice(2);
      return `${prefix}${quoteChar}@svadmin/ui/components/${sub}${quoteChar}`;
    }
    if (copiedSpecifiers.has(spec)) {
      return full;
    }
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const joined = path.posix.normalize(
        baseComponentsPosix ? `${baseComponentsPosix}/${spec}` : spec,
      );
      if (joined.startsWith('../')) {
        const pkgSub = joined.replace(/^\.\.\//, '').replace(/\.js$/, '');
        return `${prefix}${quoteChar}@svadmin/ui/${pkgSub}${quoteChar}`;
      }
      return `${prefix}${quoteChar}@svadmin/ui/components/${joined}${quoteChar}`;
    }
    return full;
  });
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
  }

  const queue: QueueItem[] = [
    { sourceFilePath: entrySourceFile, targetFilePath: entryTargetFilePath, kind: 'component' },
  ];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const resolvedSrc = path.resolve(current.sourceFilePath);
    if (visitedSources.has(resolvedSrc)) continue;
    visitedSources.add(resolvedSrc);

    const raw = fs.readFileSync(resolvedSrc, 'utf8');
    const copiedSpecifiers = new Set<string>();

    // Discover relative ./ helper/template dependencies for this file.
    const matches = raw.matchAll(RELATIVE_IMPORT_RE);
    for (const match of matches) {
      const spec = match[3];
      if (!spec) continue;
      const companion = resolveCompanionSource(spec, resolvedSrc, roots);
      if (!companion) continue;
      copiedSpecifiers.add(spec);
      const companionTarget = path.join(path.dirname(current.targetFilePath), companion.targetRelPath);
      if (!visitedSources.has(path.resolve(companion.sourceFilePath))) {
        queue.push({
          sourceFilePath: companion.sourceFilePath,
          targetFilePath: companionTarget,
          kind: companion.kind,
        });
      }
    }

    const root = findRootForFile(resolvedSrc, roots);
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

  // Ensure helper subpaths never escape targetBaseDir
  return plans.filter((p) => path.resolve(p.targetFilePath).startsWith(path.resolve(targetBaseDir)));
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

  const wrapperContent = `<script lang="ts">
  // Swizzled from ${importPkg}: ${catalogEntry.name}
  // Customize slots, classes, or wrapper state to match your design tokens.
  import { ${catalogEntry.name} as Base${catalogEntry.name} } from '${importPkg}';
  let props = $props();
</script>

<div class="svadmin-swizzled svadmin-swizzled--${catalogEntry.name.toLowerCase()}" data-swizzled-component="${catalogEntry.name}">
  <Base${catalogEntry.name} {...props} />
</div>
`;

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
