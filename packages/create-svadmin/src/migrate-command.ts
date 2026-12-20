/**
 * `svadmin migrate` — automated codemod scanner and rewriter for SVAdmin projects.
 * Upgrades host projects in one clean cut to the Tailwind v4 CSS-first single-entry
 * architecture (`@svadmin/ui/tailwind.css` + `@tailwindcss/vite`), rewrites all 974
 * `svadmin-u-*` transitional utility hash aliases, normalizes legacy imports, and
 * emits advisories for manual API migrations.
 * Dry-run by default; pass `--write` to apply edits in-place.
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { rewriteLegacyUtilityAliases } from './legacy-utility-alias-map';
import {
  CANONICAL_TAILWIND_V4_APP_CSS,
  fileImportsLocalAppCss,
  inspectLegacyPostcssConfig,
  transformCssStylesheet,
  transformPackageJsonForTailwindV4,
  transformScriptCssImports,
  transformViteConfigSource,
} from './tailwind-v4-codemod';

export interface MigrationRule {
  id: string;
  description: string;
  pattern: RegExp;
  replace: string;
}

export interface MigrationAdvisoryRule {
  id: string;
  description: string;
  pattern: RegExp;
  guidance: string;
}

export interface MigrationAdvisory {
  ruleId: string;
  relativePath: string;
  message: string;
  guidance: string;
}

export const MIGRATION_RULES: readonly MigrationRule[] = [
  {
    id: 'theme-register',
    description: 'Replace legacy createSvadminTheme with registerColorTheme',
    pattern: /\bcreateSvadminTheme\b/g,
    replace: 'registerColorTheme',
  },
  {
    id: 'table-primary-key',
    description: 'Migrate getRowKey prop to primaryKey',
    pattern: /\bgetRowKey=/g,
    replace: 'primaryKey=',
  },
  {
    id: 'core-package-scope',
    description: "Normalize unscoped 'svadmin/core' imports to '@svadmin/core'",
    pattern: /(['"])svadmin\/core(['"/])/g,
    replace: '$1@svadmin/core$2',
  },
  {
    id: 'ui-package-scope',
    description: "Normalize unscoped 'svadmin/ui' imports to '@svadmin/ui'",
    pattern: /(['"])svadmin\/ui(['"/])/g,
    replace: '$1@svadmin/ui$2',
  },
  {
    id: 'charts-package-scope',
    description: "Normalize unscoped 'svadmin/charts' imports to '@svadmin/charts'",
    pattern: /(['"])svadmin\/charts(['"/])/g,
    replace: '$1@svadmin/charts$2',
  },
  {
    id: 'app-package-scope',
    description: "Normalize unscoped 'svadmin/app' imports to '@svadmin/app'",
    pattern: /(['"])svadmin\/app(['"/])/g,
    replace: '$1@svadmin/app$2',
  },
  {
    id: 'sveltekit-package-scope',
    description: "Normalize unscoped 'svadmin/sveltekit' imports to '@svadmin/sveltekit'",
    pattern: /(['"])svadmin\/sveltekit(['"/])/g,
    replace: '$1@svadmin/sveltekit$2',
  },
  {
    id: 'simple-rest-package-scope',
    description: "Normalize unscoped 'svadmin/simple-rest' imports to '@svadmin/simple-rest'",
    pattern: /(['"])svadmin\/simple-rest(['"/])/g,
    replace: '$1@svadmin/simple-rest$2',
  },
  {
    id: 'supabase-package-scope',
    description: "Normalize unscoped 'svadmin/supabase' imports to '@svadmin/supabase'",
    pattern: /(['"])svadmin\/supabase(['"/])/g,
    replace: '$1@svadmin/supabase$2',
  },
  {
    id: 'v2-core-deep-import',
    description: 'Rewrite internal @svadmin/core/(src|dist) imports to public @svadmin/core entry',
    pattern: /(['"])@svadmin\/core\/(?:src|dist)(?:\/[^'"]*)?\1/g,
    replace: '$1@svadmin/core$1',
  },
  {
    id: 'v2-ui-src-import',
    description: 'Rewrite internal @svadmin/ui/src imports to public @svadmin/ui entry',
    pattern: /(['"])@svadmin\/ui\/src(?:\/index(?:\.ts)?)?\1/g,
    replace: '$1@svadmin/ui$1',
  },
  {
    id: 'typebox-v1-import',
    description: "Migrate legacy '@sinclair/typebox' imports to 'typebox' 1.x",
    pattern: /(['"])@sinclair\/typebox((?:\/value|\/compiler|\/system)?)\1/g,
    replace: '$1typebox$2$1',
  },
  {
    id: 'toast-configure',
    description: 'Replace legacy setToastConfig with configureToast',
    pattern: /\bsetToastConfig\b/g,
    replace: 'configureToast',
  },
  {
    id: 'css-theme-attribute',
    description: 'Migrate legacy data-theme-mode attribute to data-color-scheme',
    pattern: /\bdata-theme-mode=/g,
    replace: 'data-color-scheme=',
  },
];

export const MIGRATION_ADVISORIES: readonly MigrationAdvisoryRule[] = [
  {
    id: 'deprecated-hook-alias',
    description: 'useSimpleList is a Refine compatibility alias for useList',
    pattern: /\buseSimpleList\b/,
    guidance: 'Replace useSimpleList(...) with useList(...) from @svadmin/core.',
  },
  {
    id: 'deprecated-component-alias',
    description: 'Legacy component alias detected (ScreenLock, ItemList, GlobalNoticeDrawer, FullScreenButton, UnsavedChangesModal)',
    pattern: /\b(?:ScreenLock|ItemList|GlobalNoticeDrawer|FullScreenButton|UnsavedChangesModal)\b/,
    guidance: 'Prefer canonical names: LockScreen, ProList, NotificationDrawer, FullscreenButton, UnsavedChangesGuard.',
  },
  {
    id: 'legacy-pagination-keys',
    description: 'Legacy { page, perPage } pagination option detected',
    pattern: /\bperPage\s*:/,
    guidance: 'SVAdmin Pro tables and @svadmin/core use { current, pageSize } pagination.',
  },
  {
    id: 'legacy-css-tokens',
    description: 'Legacy --sv-color-* or --svadmin-color-* token prefix detected',
    pattern: /--(?:sv|svadmin)-color-[a-z0-9-]+/,
    guidance: 'Override semantic tokens (--primary, --background, --foreground, --border, --color-*) instead of legacy prefixes.',
  },
];

export interface FileMigrationMatch {
  filePath: string;
  relativePath: string;
  ruleIds: string[];
  nextContent: string;
  action?: 'update' | 'create' | 'delete';
}

export interface MigrationPlan {
  projectDirectory: string;
  matches: FileMigrationMatch[];
  advisories: MigrationAdvisory[];
}

function toPosixRelative(rootDir: string, targetPath: string): string {
  return path.relative(rootDir, targetPath).replaceAll('\\', '/');
}

function entrySortRank(relativePosixPath: string): number {
  if (relativePosixPath === 'src/main.ts' || relativePosixPath === 'src/main.js') return 0;
  if (relativePosixPath === 'src/routes/+layout.svelte') return 1;
  if (relativePosixPath === 'src/App.svelte') return 2;
  if (relativePosixPath === 'src/app.css') return 3;
  return 10;
}

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.svelte-kit') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSourceFiles(full, acc);
    else if (/\.(svelte|ts|js|mts|mjs|css)$/i.test(entry.name)) acc.push(full);
  }
  return acc;
}

export function planMigrations(projectDirectory: string): MigrationPlan {
  const resolvedRoot = path.resolve(process.cwd(), projectDirectory);
  const srcRoot = path.join(resolvedRoot, 'src');
  const files = collectSourceFiles(srcRoot).sort((left, right) => {
    const leftRel = toPosixRelative(resolvedRoot, left);
    const rightRel = toPosixRelative(resolvedRoot, right);
    const rankDiff = entrySortRank(leftRel) - entrySortRank(rightRel);
    return rankDiff !== 0 ? rankDiff : leftRel.localeCompare(rightRel);
  });

  const matches: FileMigrationMatch[] = [];
  const advisories: MigrationAdvisory[] = [];

  // Pre-scan whether any entry file already imports local `src/app.css`.
  let rootAlreadyImportsAppCss = false;
  for (const filePath of files) {
    if (filePath.endsWith('.css')) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    if (fileImportsLocalAppCss(content, filePath, resolvedRoot)) {
      rootAlreadyImportsAppCss = true;
      break;
    }
  }

  let needsSynthesizedAppCss = false;
  let touchedTailwindStyling = false;

  for (const filePath of files) {
    const original = fs.readFileSync(filePath, 'utf8');
    const relativePath = toPosixRelative(resolvedRoot, filePath);
    let nextContent = original;
    const ruleIds: string[] = [];

    for (const rule of MIGRATION_RULES) {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(nextContent)) {
        rule.pattern.lastIndex = 0;
        nextContent = nextContent.replace(rule.pattern, rule.replace);
        ruleIds.push(rule.id);
      }
    }

    // Rewrite all 974 historical `svadmin-u-<12-hex>` utility aliases to canonical Tailwind v4 classes.
    const aliasRewrite = rewriteLegacyUtilityAliases(nextContent);
    if (aliasRewrite.replacedCount > 0) {
      nextContent = aliasRewrite.nextContent;
      ruleIds.push('tailwind-v4-utility-alias');
      touchedTailwindStyling = true;
    }
    if (aliasRewrite.unknownAliases.length > 0) {
      advisories.push({
        ruleId: 'unknown-utility-hash-alias',
        relativePath,
        message: `Unmapped svadmin-u-* utility alias detected (${aliasRewrite.unknownAliases.join(', ')})`,
        guidance: 'Replace unknown transitional hash classes with standard Tailwind v4 utilities.',
      });
    }

    if (filePath.endsWith('.css')) {
      const cssResult = transformCssStylesheet(nextContent);
      if (cssResult.ruleIds.length > 0) {
        nextContent = cssResult.nextContent;
        ruleIds.push(...cssResult.ruleIds);
        touchedTailwindStyling = true;
      }
    } else {
      const scriptCssResult = transformScriptCssImports(
        nextContent,
        filePath,
        resolvedRoot,
        rootAlreadyImportsAppCss,
      );
      if (scriptCssResult.ruleIds.length > 0) {
        nextContent = scriptCssResult.nextContent;
        ruleIds.push(...scriptCssResult.ruleIds);
        touchedTailwindStyling = true;
        if (scriptCssResult.claimedRootAppCssImport) {
          rootAlreadyImportsAppCss = true;
        }
        if (scriptCssResult.needsAppCssEntry) {
          needsSynthesizedAppCss = true;
        }
      }
    }

    for (const advisoryRule of MIGRATION_ADVISORIES) {
      advisoryRule.pattern.lastIndex = 0;
      if (advisoryRule.pattern.test(nextContent)) {
        advisories.push({
          ruleId: advisoryRule.id,
          relativePath,
          message: advisoryRule.description,
          guidance: advisoryRule.guidance,
        });
      }
    }

    if (nextContent !== original && ruleIds.length > 0) {
      matches.push({
        filePath,
        relativePath,
        ruleIds,
        nextContent,
        action: 'update',
      });
    }
  }

  // Synthesize `src/app.css` when a script/component migrated away from a direct `@svadmin/ui/*.css` import and no `src/app.css` existed.
  const appCssPath = path.join(resolvedRoot, 'src', 'app.css');
  if (needsSynthesizedAppCss && !fs.existsSync(appCssPath)) {
    matches.push({
      filePath: appCssPath,
      relativePath: 'src/app.css',
      ruleIds: ['tailwind-v4-css-entry'],
      nextContent: CANONICAL_TAILWIND_V4_APP_CSS,
      action: 'create',
    });
  }

  // Inspect Vite config for `@tailwindcss/vite` plugin injection and ordering.
  const viteCandidates = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'] as const;
  const viteRel = viteCandidates.find((rel) => fs.existsSync(path.join(resolvedRoot, rel)));
  if (viteRel) {
    const viteFullPath = path.join(resolvedRoot, viteRel);
    const viteOriginal = fs.readFileSync(viteFullPath, 'utf8');
    const viteResult = transformViteConfigSource(viteOriginal);
    if (viteResult.ruleIds.length > 0 && viteResult.nextContent !== viteOriginal) {
      matches.push({
        filePath: viteFullPath,
        relativePath: viteRel,
        ruleIds: viteResult.ruleIds,
        nextContent: viteResult.nextContent,
        action: 'update',
      });
      touchedTailwindStyling = true;
    }
  }

  // Inspect `package.json` to ensure `tailwindcss` and `@tailwindcss/vite` v4 (`^4.3.5`) are declared.
  const pkgJsonPath = path.join(resolvedRoot, 'package.json');
  if (fs.existsSync(pkgJsonPath)) {
    const pkgOriginal = fs.readFileSync(pkgJsonPath, 'utf8');
    const hasUiOrCssContext =
      touchedTailwindStyling || Boolean(viteRel) || fs.existsSync(appCssPath);
    const pkgResult = transformPackageJsonForTailwindV4(pkgOriginal, hasUiOrCssContext);
    if (pkgResult.ruleIds.length > 0 && pkgResult.nextContent !== pkgOriginal) {
      matches.push({
        filePath: pkgJsonPath,
        relativePath: 'package.json',
        ruleIds: pkgResult.ruleIds,
        nextContent: pkgResult.nextContent,
        action: 'update',
      });
    }
  }

  // Inspect obsolete Tailwind v3 `postcss.config.*` files.
  const postcssResult = inspectLegacyPostcssConfig(resolvedRoot);
  if (postcssResult) {
    if (postcssResult.action === 'delete') {
      matches.push({
        filePath: postcssResult.filePath,
        relativePath: postcssResult.relativePath,
        ruleIds: ['tailwind-v4-remove-legacy-postcss'],
        nextContent: '',
        action: 'delete',
      });
    } else if (postcssResult.action === 'advisory') {
      advisories.push({
        ruleId: 'legacy-postcss-tailwind-plugin',
        relativePath: postcssResult.relativePath,
        message: `${postcssResult.relativePath} configures legacy tailwindcss alongside custom PostCSS plugins`,
        guidance: 'Remove tailwindcss from postcss.config.* because @tailwindcss/vite compiles Tailwind v4 directly.',
      });
    }
  }

  return { projectDirectory: resolvedRoot, matches, advisories };
}

export function applyMigrations(plan: MigrationPlan): string[] {
  const written: string[] = [];
  for (const item of plan.matches) {
    if (item.action === 'delete') {
      fs.rmSync(item.filePath, { force: true });
    } else {
      fs.mkdirSync(path.dirname(item.filePath), { recursive: true });
      fs.writeFileSync(item.filePath, item.nextContent, 'utf8');
    }
    written.push(item.relativePath);
  }
  return written;
}

export function migrateCommand(args: string[]): void {
  const write = args.includes('--write') || args.includes('-w');
  const json = args.includes('--json');
  const check = args.includes('--check');
  const positional = args.filter((a) => !a.startsWith('-'));
  const targetDir = positional[0] ?? '.';
  const plan = planMigrations(targetDir);

  if (json) {
    console.log(JSON.stringify({
      projectDirectory: plan.projectDirectory,
      matches: plan.matches.map((m) => ({
        relativePath: m.relativePath,
        ruleIds: m.ruleIds,
        action: m.action ?? 'update',
      })),
      advisories: plan.advisories,
    }, null, 2));
    if (check && plan.matches.length > 0 && !write) {
      process.exitCode = 1;
    }
    if (write && plan.matches.length > 0) {
      applyMigrations(plan);
    }
    return;
  }

  console.log(pc.cyan(`\nsvadmin migrate — ${plan.projectDirectory}`));
  if (plan.matches.length === 0 && plan.advisories.length === 0) {
    console.log(pc.green('  ✔ No deprecated patterns found.\n'));
    return;
  }

  for (const match of plan.matches) {
    const symbol =
      match.action === 'delete'
        ? pc.red('-')
        : match.action === 'create'
          ? pc.green('+')
          : pc.yellow('~');
    console.log(`  ${symbol} ${match.relativePath} ${pc.dim(`[${match.ruleIds.join(', ')}]`)}`);
  }

  if (plan.advisories.length > 0) {
    console.log(pc.bold('\n  Migration Advisories:'));
    for (const advisory of plan.advisories) {
      console.log(`  ${pc.yellow('⚠')} ${advisory.relativePath}: ${advisory.message}`);
      console.log(pc.dim(`    → ${advisory.guidance}`));
    }
  }

  if (plan.matches.length === 0) {
    console.log('');
    return;
  }

  if (write) {
    const written = applyMigrations(plan);
    console.log(pc.green(`\n  ✔ Updated ${written.length} file(s).\n`));
  } else {
    console.log(pc.dim('\nDry-run complete. Re-run with `--write` to apply codemods.\n'));
    if (check) {
      process.exitCode = 1;
    }
  }
}
