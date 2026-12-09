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
    for (const key of ['svelte', 'import', 'default', 'types']) {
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
        const appCssTarget = extractExportTarget(Reflect.get(exportsField, './app.css'));
        if (appCssTarget && !existsSync(join(pkgDir, appCssTarget))) {
          issues.push({
            category: 'exports',
            severity: 'error',
            message: `@svadmin/ui CSS export "${appCssTarget}" is missing.`,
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
                message: 'svadmin.schema.json contains an invalid resource entry (requires string "name" and array "fields").',
                action: 'Regenerate svadmin.schema.json via: npx @svadmin/create infer --file <spec> --out-dir src/resources --write',
              });
              break;
            }
          }
        }
      }
    }
  }

  const aiPath = join(projectDir, 'svadmin.ai.json');
  if (existsSync(aiPath)) {
    const parsed = readJsonSafe(aiPath);
    if (!parsed.ok) {
      issues.push({
        category: 'schema',
        severity: 'error',
        message: 'Malformed JSON in svadmin.ai.json.',
        action: 'Fix JSON syntax in svadmin.ai.json or regenerate platform files.',
      });
    }
  }

  return issues;
}

export function checkCssEntryConfiguration(projectDir: string): EnvironmentDoctorIssue[] {
  const issues: EnvironmentDoctorIssue[] = [];
  const candidateFiles = [
    'src/app.css',
    'src/main.ts',
    'src/App.svelte',
    'src/routes/+layout.svelte',
  ];

  let hasAppCss = false;
  let hasAppThemeCss = false;
  let hasLegacyCss = false;
  let srcAppCssPresent = false;

  for (const rel of candidateFiles) {
    const content = readTextSafe(join(projectDir, rel));
    if (content === null) continue;
    if (rel === 'src/app.css') srcAppCssPresent = true;
    if (content.includes('@svadmin/ui/app.css')) hasAppCss = true;
    if (content.includes('@svadmin/ui/app.theme.css')) hasAppThemeCss = true;
    if (/@svadmin\/ui\/(?:src|dist)\/app(?:\.theme)?\.css/.test(content)) {
      hasLegacyCss = true;
    }
  }

  if (hasAppCss && hasAppThemeCss) {
    issues.push({
      category: 'css',
      severity: 'error',
      message: 'Both @svadmin/ui/app.css and @svadmin/ui/app.theme.css are imported.',
      action: 'Keep only one CSS entry: @svadmin/ui/app.theme.css for Tailwind hosts or @svadmin/ui/app.css for plain CSS hosts.',
    });
  }
  if (hasLegacyCss) {
    issues.push({
      category: 'css',
      severity: 'warning',
      message: 'Legacy @svadmin/ui/(src|dist)/app*.css CSS import detected.',
      action: 'Run: npx @svadmin/create migrate --write',
    });
  }
  if (srcAppCssPresent && !hasAppCss && !hasAppThemeCss && !hasLegacyCss) {
    issues.push({
      category: 'css',
      severity: 'warning',
      message: 'src/app.css does not import @svadmin/ui/app.css or @svadmin/ui/app.theme.css.',
      action: 'Add `@import "@svadmin/ui/app.css";` (or `app.theme.css` for Tailwind) to src/app.css.',
    });
  }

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
    ...checkWorkspacePackageExports(projectDir, project, rangesIncompatible),
    ...validateSchemaJsonFile(projectDir),
    ...checkLockfilesAndDuplicates(projectDir, project),
    ...checkCssEntryConfiguration(projectDir),
  ];
}
