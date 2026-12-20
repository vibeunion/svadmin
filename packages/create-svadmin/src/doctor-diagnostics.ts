import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type DoctorDiagnosticCategory =
  | 'runtime'
  | 'exports'
  | 'schema'
  | 'lockfile'
  | 'peers'
  | 'css';

export interface EnvironmentDoctorIssue {
  category: DoctorDiagnosticCategory;
  severity: 'error' | 'warning';
  message: string;
  action: string;
}

export interface DoctorPackageJsonLike {
  [key: string]: unknown;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const LOCKFILES = [
  'bun.lock',
  'bun.lockb',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
] as const;

const RETIRED_UI_CSS_IMPORT_RE =
  /@svadmin\/ui\/(?:(?:src|dist)\/)?(?:app(?:\.theme)?|app-shell|page-chrome|data-panel|styles\/[a-z0-9-]+)\.css/g;

const TAILWIND_ROOT_IMPORT_RE = /@import\s+(?:url\(\s*)?['"]tailwindcss['"]\s*\)?/;
const SVADMIN_TAILWIND_ENTRY_RE = /@import\s+(?:url\(\s*)?['"]@svadmin\/ui\/tailwind\.css['"]\s*\)?/;
const LEGACY_TAILWIND_V3_DIRECTIVE_RE = /@tailwind\s+(?:base|components|utilities)\b/;
const LEGACY_UTILITY_HASH_ALIAS_RE = /\bsvadmin-u-[a-f0-9]{12}\b/;

function readTextSafe(filePath: string): string | null {
  try {
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function readJsonSafe(filePath: string): { ok: true; value: unknown } | { ok: false } {
  const text = readTextSafe(filePath);
  if (text === null) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

function stripComments(source: string, isCssOnly = false): string {
  const withoutBlocks = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  if (isCssOnly) return withoutBlocks;
  return withoutBlocks.replace(/(^|[\t ])\/\/.*$/gm, '$1');
}

function checkRuntimeVersions(
  projectDir: string,
  project: DoctorPackageJsonLike,
): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const nodeVersion = process.versions.node;
  const nodeMajor = Number(nodeVersion.split('.')[0] ?? 0);
  if (Number.isFinite(nodeMajor) && nodeMajor > 0 && nodeMajor < 18) {
    issues.push({
      category: 'runtime',
      severity: 'error',
      message: `Node.js ${nodeVersion} is unsupported (requires >= 18.0.0).`,
      action: 'Upgrade Node.js to >= 20 LTS before running builds or CLI tools.',
    });
  }

  const bunRuntime = (process.versions as Record<string, string | undefined>)['bun'];
  if (typeof bunRuntime === 'string') {
    const [maj, min] = bunRuntime.split('.').map(Number);
    if ((maj ?? 0) < 1 || ((maj ?? 0) === 1 && (min ?? 0) < 2)) {
      issues.push({
        category: 'runtime',
        severity: 'warning',
        message: `Bun ${bunRuntime} is older than recommended (>= 1.4.0).`,
        action: 'Upgrade Bun: curl -fsSL https://bun.sh/install | bash',
      });
    }
  }

  const bunVersionText = readTextSafe(join(projectDir, '.bun-version'))?.trim();
  const pkgManager = typeof project['packageManager'] === 'string' ? project['packageManager'] : undefined;
  if (bunVersionText && pkgManager?.startsWith('bun@')) {
    const expected = pkgManager.slice(4);
    if (expected && bunVersionText !== expected) {
      issues.push({
        category: 'runtime',
        severity: 'warning',
        message: `.bun-version (${bunVersionText}) differs from packageManager (${pkgManager}).`,
        action: `Sync .bun-version and package.json#packageManager to ${expected}.`,
      });
    }
  }

  return issues;
}

function checkLockfilesAndDuplicates(
  projectDir: string,
  project: DoctorPackageJsonLike,
): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const presentLocks = LOCKFILES.filter((name) => existsSync(join(projectDir, name)));
  const hasBunLock = presentLocks.includes('bun.lock') || presentLocks.includes('bun.lockb');
  const nonBunLocks = presentLocks.filter((name) => name !== 'bun.lock' && name !== 'bun.lockb');

  if (presentLocks.length > 1) {
    issues.push({
      category: 'lockfile',
      severity: 'warning',
      message: `Multiple lockfiles detected (${presentLocks.join(', ')}), which can cause version drift.`,
      action: nonBunLocks.length > 0
        ? `Remove competing lockfiles and refresh with Bun: rm -f ${nonBunLocks.join(' ')} && bun install`
        : 'Keep a single canonical bun.lock file and run: bun install',
    });
  } else if (project['patchedDependencies'] !== undefined && nonBunLocks.length > 0 && !hasBunLock) {
    issues.push({
      category: 'lockfile',
      severity: 'warning',
      message: `Found ${nonBunLocks.join(', ')} in a project using Bun patchedDependencies.`,
      action: `Remove ${nonBunLocks.join(', ')} and run: bun install`,
    });
  }

  const deps = project.dependencies ?? {};
  const devDeps = project.devDependencies ?? {};
  for (const pkgName of Object.keys(deps)) {
    if (pkgName in devDeps) {
      issues.push({
        category: 'peers',
        severity: 'warning',
        message: `${pkgName} is declared in both dependencies and devDependencies.`,
        action: `Keep ${pkgName} in only one section of package.json and run: svadmin upgrade --write`,
      });
    }
  }

  return issues;
}

function extractExportTarget(entry: unknown): string | null {
  if (typeof entry === 'string') return entry;
  if (typeof entry === 'object' && entry !== null) {
    for (const key of ['svelte', 'import', 'style', 'default', 'types']) {
      const val = Reflect.get(entry, key);
      if (typeof val === 'string') return val;
    }
  }
  return null;
}

function checkWorkspacePackageExports(
  projectDir: string,
  project: DoctorPackageJsonLike,
  rangesIncompatible: (actual: string, expected: string) => boolean,
): EnvironmentDoctorIssue[] {
  const nodeModulesDir = join(projectDir, 'node_modules');
  if (!existsSync(nodeModulesDir)) return [];

  const issues: EnvironmentDoctorIssue[] = [];
  const allDeps = { ...(project.dependencies ?? {}), ...(project.devDependencies ?? {}) };

  for (const [pkgName, declaredRange] of Object.entries(allDeps)) {
    const pkgDir = join(nodeModulesDir, ...pkgName.split('/'));
    const pkgJsonPath = join(pkgDir, 'package.json');
    if (!existsSync(pkgJsonPath)) {
      if (pkgName.startsWith('@svadmin/')) {
        issues.push({
          category: 'exports',
          severity: 'error',
          message: `Declared package ${pkgName} is missing from node_modules.`,
          action: 'Run: bun install',
        });
      }
      continue;
    }

    const parsed = readJsonSafe(pkgJsonPath);
    if (!parsed.ok || typeof parsed.value !== 'object' || parsed.value === null) {
      issues.push({
        category: 'exports',
        severity: 'error',
        message: `Installed manifest for ${pkgName} is unreadable JSON.`,
        action: `Reinstall dependencies: rm -rf node_modules/${pkgName} && bun install`,
      });
      continue;
    }

    const manifest = parsed.value as Record<string, unknown>;
    if (pkgName.startsWith('@svadmin/')) {
      const exportsField = manifest['exports'];
      if (typeof exportsField === 'object' && exportsField !== null) {
        const rootTarget = extractExportTarget(Reflect.get(exportsField, '.'));
        if (rootTarget && !rootTarget.includes('*') && !existsSync(join(pkgDir, rootTarget))) {
          issues.push({
            category: 'exports',
            severity: 'error',
            message: `${pkgName} root export "${rootTarget}" is missing (package may not be built).`,
            action: 'Run: bun run build:packages && bun install',
          });
        }
      }
      if (pkgName === '@svadmin/ui' && typeof exportsField === 'object' && exportsField !== null) {
        const tailwindTarget = extractExportTarget(Reflect.get(exportsField, './tailwind.css'));
        const fallbackCssTarget = extractExportTarget(Reflect.get(exportsField, './app.css'));
        const expectedCssTarget = tailwindTarget ?? fallbackCssTarget;
        if (expectedCssTarget && !existsSync(join(pkgDir, expectedCssTarget))) {
          issues.push({
            category: 'exports',
            severity: 'error',
            message: `@svadmin/ui CSS export "${expectedCssTarget}" is missing.`,
            action: 'Run: bun run --cwd packages/ui build',
          });
        }
      }
    }

    const peers = manifest['peerDependencies'];
    if (typeof peers === 'object' && peers !== null) {
      for (const [peerName, peerRange] of Object.entries(peers as Record<string, unknown>)) {
        if (typeof peerRange !== 'string' || peerRange.startsWith('workspace:')) continue;
        const actualRange = allDeps[peerName];
        if (actualRange && rangesIncompatible(actualRange, peerRange)) {
          issues.push({
            category: 'peers',
            severity: 'error',
            message: `Peer conflict: ${pkgName} (${declaredRange}) requires ${peerName}@${peerRange}, but package.json has ${actualRange}.`,
            action: `Align ${peerName} in package.json with ${peerRange} or run: npx @svadmin/create upgrade --write`,
          });
        }
      }
    }
  }

  return issues;
}

export function validateSchemaJsonFile(projectDir: string): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const schemaPath = join(projectDir, 'svadmin.schema.json');
  if (existsSync(schemaPath)) {
    const parsed = readJsonSafe(schemaPath);
    if (!parsed.ok) {
      issues.push({
        category: 'schema',
        severity: 'error',
        message: 'Malformed JSON in svadmin.schema.json.',
        action: 'Fix JSON syntax or regenerate via: npx @svadmin/create infer --file <openapi> --out-dir src/resources --write',
      });
    } else if (typeof parsed.value !== 'object' || parsed.value === null || Array.isArray(parsed.value)) {
      issues.push({
        category: 'schema',
        severity: 'error',
        message: 'svadmin.schema.json must be a JSON object.',
        action: 'Regenerate svadmin.schema.json via `svadmin infer` or `svadmin init`.',
      });
    } else {
      const obj = parsed.value as Record<string, unknown>;
      const resources = obj['resources'];
      if (resources !== undefined) {
        if (!Array.isArray(resources)) {
          issues.push({
            category: 'schema',
            severity: 'error',
            message: 'svadmin.schema.json field "resources" must be an array.',
            action: 'Update svadmin.schema.json so "resources" is an array of { name, fields }.',
          });
        } else {
          for (const res of resources) {
            if (typeof res !== 'object' || res === null || typeof Reflect.get(res, 'name') !== 'string' || !Array.isArray(Reflect.get(res, 'fields'))) {
              issues.push({
                category: 'schema',
                severity: 'error',
                message: 'svadmin.schema.json contains an invalid resource entry (expected { name: string, fields: [] }).',
                action: 'Validate resource definitions in svadmin.schema.json.',
              });
              break;
            }
          }
        }
      }
    }
  }
  return issues;
}

function checkViteTailwindPlugin(projectDir: string): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const viteCandidates = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'] as const;
  const viteFile = viteCandidates.find((rel) => existsSync(join(projectDir, rel)));
  if (!viteFile) return issues;

  const raw = readTextSafe(join(projectDir, viteFile));
  if (raw === null) return issues;
  const clean = stripComments(raw);

  const importMatch = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]@tailwindcss\/vite['"]/.exec(clean);
  const pluginIdent = importMatch?.[1];
  const callMatch = pluginIdent ? new RegExp(`\\b${pluginIdent}\\s*\\(`).exec(clean) : null;

  if (!pluginIdent || !callMatch) {
    issues.push({
      category: 'css',
      severity: 'error',
      message: `${viteFile} is missing the @tailwindcss/vite plugin required by @svadmin/ui/tailwind.css.`,
      action: 'Run: bunx @svadmin/create migrate --write',
    });
    return issues;
  }

  const svelteCallMatch = /\b(?:svelte|sveltekit)\s*\(/.exec(clean);
  if (svelteCallMatch && callMatch.index > svelteCallMatch.index) {
    issues.push({
      category: 'css',
      severity: 'error',
      message: `In ${viteFile}, ${pluginIdent}() from @tailwindcss/vite must be placed before svelte()/sveltekit() in plugins.`,
      action: 'Move tailwindcss() ahead of svelte()/sveltekit() or run: bunx @svadmin/create migrate --write',
    });
  }

  return issues;
}

function checkPostcssLegacyTailwind(projectDir: string): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const postcssCandidates = ['postcss.config.js', 'postcss.config.cjs', 'postcss.config.mjs'] as const;
  for (const rel of postcssCandidates) {
    const raw = readTextSafe(join(projectDir, rel));
    if (raw === null) continue;
    const clean = stripComments(raw);
    if (
      !clean.includes('@tailwindcss/postcss') &&
      (/\btailwindcss\s*:/.test(clean) || /['"]tailwindcss['"]/.test(clean))
    ) {
      issues.push({
        category: 'css',
        severity: 'error',
        message: `${rel} configures the legacy Tailwind v3 PostCSS plugin, which conflicts with @tailwindcss/vite v4.`,
        action: 'Run: bunx @svadmin/create migrate --write',
      });
    }
  }
  return issues;
}

/**
 * Enforce the Tailwind v4 CSS-first single-entry hard gate:
 * 1. Reject retired `@svadmin/ui/app(.theme).css`, `styles/*.css`, and chrome sub-entries as errors.
 * 2. Require `src/app.css` (when present) to import `"tailwindcss"` followed by `"@svadmin/ui/tailwind.css"`.
 * 3. Reject legacy `@tailwind` v3 directives, legacy `postcss.config.*` Tailwind v3 plugins,
 *    missing `@tailwindcss/vite` in `vite.config.*`, and leftover `svadmin-u-*` hash aliases.
 */
export function checkCssEntryConfiguration(projectDir: string): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const candidateFiles = [
    'src/app.css',
    'src/main.ts',
    'src/main.js',
    'src/App.svelte',
    'src/routes/+layout.svelte',
  ] as const;

  const retiredEntries = new Set<string>();
  let hasLegacyHashAlias = false;
  let cleanAppCss: string | null = null;

  for (const rel of candidateFiles) {
    const content = readTextSafe(join(projectDir, rel));
    if (content === null) continue;
    const isCss = rel.endsWith('.css');
    const clean = stripComments(content, isCss);
    if (rel === 'src/app.css') cleanAppCss = clean;

    RETIRED_UI_CSS_IMPORT_RE.lastIndex = 0;
    for (const match of clean.matchAll(RETIRED_UI_CSS_IMPORT_RE)) {
      if (match[0]) retiredEntries.add(match[0]);
    }
    if (LEGACY_UTILITY_HASH_ALIAS_RE.test(clean)) {
      hasLegacyHashAlias = true;
    }
  }

  if (retiredEntries.size > 0) {
    const listed = [...retiredEntries].join(', ');
    issues.push({
      category: 'css',
      severity: 'error',
      message: `Retired @svadmin/ui CSS entry detected (${listed}). Use the single Tailwind v4 entry @svadmin/ui/tailwind.css.`,
      action: 'Run: bunx @svadmin/create migrate --write',
    });
  }

  if (cleanAppCss !== null) {
    if (/@svadmin\/ai-elements\/(?:(?:src|dist)\/)?ai\.theme\.css/.test(cleanAppCss)) {
      issues.push({
        category: 'css',
        severity: 'error',
        message: 'Retired @svadmin/ai-elements/ai.theme.css import detected in src/app.css. Use @svadmin/ai-elements/tailwind.css.',
        action: 'Run: bunx @svadmin/create migrate --write',
      });
    }
    if (LEGACY_TAILWIND_V3_DIRECTIVE_RE.test(cleanAppCss)) {
      issues.push({
        category: 'css',
        severity: 'error',
        message: 'Legacy Tailwind v3 @tailwind directives detected in src/app.css.',
        action: 'Run: bunx @svadmin/create migrate --write',
      });
    }

    const twMatch = TAILWIND_ROOT_IMPORT_RE.exec(cleanAppCss);
    const svMatch = SVADMIN_TAILWIND_ENTRY_RE.exec(cleanAppCss);
    if (!twMatch || !svMatch) {
      issues.push({
        category: 'css',
        severity: 'error',
        message: 'src/app.css must import both "tailwindcss" and "@svadmin/ui/tailwind.css".',
        action: 'Add `@import "tailwindcss";` followed by `@import "@svadmin/ui/tailwind.css";` to src/app.css, or run: bunx @svadmin/create migrate --write',
      });
    } else if (svMatch.index < twMatch.index) {
      issues.push({
        category: 'css',
        severity: 'error',
        message: 'In src/app.css, @import "tailwindcss" must appear before @import "@svadmin/ui/tailwind.css".',
        action: 'Reorder src/app.css imports or run: bunx @svadmin/create migrate --write',
      });
    }
  }

  if (hasLegacyHashAlias) {
    issues.push({
      category: 'css',
      severity: 'error',
      message: 'Legacy svadmin-u-* transitional utility hash alias detected in entry files.',
      action: 'Run: bunx @svadmin/create migrate --write',
    });
  }

  issues.push(...checkViteTailwindPlugin(projectDir));
  issues.push(...checkPostcssLegacyTailwind(projectDir));

  return issues;
}

/**
 * Run comprehensive environment, export, schema, lockfile, peer, and CSS diagnostics
 * with actionable fix commands.
 */
export function doctorProjectEnvironment(
  projectDir: string,
  project: DoctorPackageJsonLike,
  rangesIncompatible: (actual: string, expected: string) => boolean,
): EnvironmentDoctorIssue[] {
  return [
    ...checkRuntimeVersions(projectDir, project),
    ...checkLockfilesAndDuplicates(projectDir, project),
    ...validateSchemaJsonFile(projectDir),
    ...checkCssEntryConfiguration(projectDir),
    ...checkWorkspacePackageExports(projectDir, project, rangesIncompatible),
  ];
}
