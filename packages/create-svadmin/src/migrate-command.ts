/**
 * `svadmin migrate` — automated codemod scanner and rewriter for deprecated SVAdmin patterns.
 * Covers v2/legacy imports, CSS token/theme entries, and deprecated prop/alias guidance.
 * Dry-run by default; pass `--write` to apply edits in-place.
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';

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
    id: 'v2-ui-css-dist-import',
    description: 'Normalize @svadmin/ui/(src|dist)/app(.theme).css imports to package CSS export',
    pattern: /(['"])@svadmin\/ui\/(?:src|dist)\/(app(?:\.theme)?\.css)\1/g,
    replace: '$1@svadmin/ui/$2$1',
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
}

export interface MigrationPlan {
  projectDirectory: string;
  matches: FileMigrationMatch[];
  advisories: MigrationAdvisory[];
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
  const files = collectSourceFiles(path.join(resolvedRoot, 'src'));
  const matches: FileMigrationMatch[] = [];
  const advisories: MigrationAdvisory[] = [];

  let hasAppCss = false;
  let hasAppThemeCss = false;

  for (const filePath of files) {
    const original = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(resolvedRoot, filePath);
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

    if (nextContent.includes('@svadmin/ui/app.css')) hasAppCss = true;
    if (nextContent.includes('@svadmin/ui/app.theme.css')) hasAppThemeCss = true;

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
      });
    }
  }

  if (hasAppCss && hasAppThemeCss) {
    advisories.push({
      ruleId: 'dual-css-entry',
      relativePath: 'src/app.css',
      message: 'Project imports both @svadmin/ui/app.css and @svadmin/ui/app.theme.css',
      guidance: 'Keep only one CSS entry: @svadmin/ui/app.theme.css for Tailwind hosts or @svadmin/ui/app.css for plain CSS hosts.',
    });
  }

  return { projectDirectory: resolvedRoot, matches, advisories };
}

export function applyMigrations(plan: MigrationPlan): string[] {
  const written: string[] = [];
  for (const item of plan.matches) {
    fs.writeFileSync(item.filePath, item.nextContent, 'utf8');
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
    console.log(`  ${pc.yellow('~')} ${match.relativePath} ${pc.dim(`[${match.ruleIds.join(', ')}]`)}`);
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
