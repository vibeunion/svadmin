/**
 * 四层 Monorepo 工作区包依赖治理门禁。
 *
 * 强制校验：
 * 1. `packages/*` 下全部工作区包必须且只能归属一个架构分层（无遗漏、无重复、无幽灵条目）；
 * 2. 所有 `@svadmin/*` 运行时依赖（`dependencies` / `peerDependencies`）必须严格满足向下分层规则；
 * 3. 输出标准化分层目录 `buildWorkspaceTierRegistryCatalog`，供架构审查与自动化脚本复用。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export type WorkspaceTierId =
  | 'tier-0-kernel'
  | 'tier-1-targets'
  | 'tier-2-capabilities'
  | 'tier-3-providers';

export interface WorkspaceTierConfig {
  readonly description: string;
  readonly allowedRuntimeDependencyTiers: readonly WorkspaceTierId[];
  readonly packages: readonly string[];
}

export interface WorkspaceTierPolicy {
  readonly schemaVersion: number;
  readonly tiers: Readonly<Record<WorkspaceTierId, WorkspaceTierConfig>>;
}

interface WorkspacePackageMeta {
  readonly dir: string;
  readonly name: string;
  readonly version: string;
  readonly dependencies: readonly string[];
  readonly peerDependencies: readonly string[];
}

export interface WorkspaceTierCatalogEntry {
  readonly name: string;
  readonly dir: string;
  readonly version: string;
  readonly tier: WorkspaceTierId;
  readonly runtimeInternalDependencies: readonly string[];
}

export interface WorkspaceTierRegistryCatalog {
  readonly totalPackages: number;
  readonly tierCounts: Readonly<Record<WorkspaceTierId, number>>;
  readonly packages: readonly WorkspaceTierCatalogEntry[];
}

const DEFAULT_POLICY_PATH = resolve(import.meta.dir, 'workspace-tiers.json');

export function loadWorkspaceTierPolicy(rootDir: string): WorkspaceTierPolicy {
  const localPath = resolve(rootDir, 'scripts/workspace-tiers.json');
  const filePath = existsSync(localPath) ? localPath : DEFAULT_POLICY_PATH;
  return JSON.parse(readFileSync(filePath, 'utf8')) as WorkspaceTierPolicy;
}

function readWorkspacePackages(rootDir: string): WorkspacePackageMeta[] {
  const packagesDir = resolve(rootDir, 'packages');
  if (!existsSync(packagesDir)) return [];
  const entries = readdirSync(packagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const result: WorkspacePackageMeta[] = [];
  for (const entry of entries) {
    const pkgJsonPath = join(packagesDir, entry.name, 'package.json');
    if (!existsSync(pkgJsonPath)) continue;
    const raw = JSON.parse(readFileSync(pkgJsonPath, 'utf8')) as {
      name?: string;
      version?: string;
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    if (typeof raw.name !== 'string' || !raw.name.trim()) continue;
    const deps = Object.keys(raw.dependencies ?? {}).filter((d) => d.startsWith('@svadmin/')).sort();
    const peers = Object.keys(raw.peerDependencies ?? {}).filter((d) => d.startsWith('@svadmin/')).sort();
    result.push({
      dir: entry.name,
      name: raw.name,
      version: typeof raw.version === 'string' ? raw.version : '0.0.0',
      dependencies: deps,
      peerDependencies: peers,
    });
  }
  return result;
}

function indexPolicyTiers(policy: WorkspaceTierPolicy): {
  readonly pkgToTier: Map<string, WorkspaceTierId>;
  readonly duplicates: string[];
} {
  const pkgToTier = new Map<string, WorkspaceTierId>();
  const duplicates: string[] = [];
  for (const [tierId, config] of Object.entries(policy.tiers) as [WorkspaceTierId, WorkspaceTierConfig][]) {
    for (const pkgName of config.packages) {
      const existing = pkgToTier.get(pkgName);
      if (existing !== undefined) {
        duplicates.push(
          `workspace-tiers: duplicate package "${pkgName}" listed in both "${existing}" and "${tierId}"`,
        );
      } else {
        pkgToTier.set(pkgName, tierId);
      }
    }
  }
  return { pkgToTier, duplicates };
}

/**
 * 校验工作区包分层覆盖率与依赖方向规则，返回人类可读的违规消息列表。
 */
export function checkWorkspaceTiers(
  rootDir: string,
  policyOverride?: WorkspaceTierPolicy,
): string[] {
  const policy = policyOverride ?? loadWorkspaceTierPolicy(rootDir);
  const packages = readWorkspacePackages(rootDir);
  const realNames = new Set(packages.map((pkg) => pkg.name));
  const { pkgToTier, duplicates } = indexPolicyTiers(policy);
  const violations: string[] = [...duplicates];

  // 1. 幽灵条目检查：策略文件中声明但磁盘不存在的包
  for (const pkgName of pkgToTier.keys()) {
    if (!realNames.has(pkgName)) {
      violations.push(
        `workspace-tiers: ghost package "${pkgName}" is declared in workspace-tiers.json but missing from packages/`,
      );
    }
  }

  // 2. 遗漏包检查：磁盘存在但未归类的包
  for (const pkg of packages) {
    if (!pkgToTier.has(pkg.name)) {
      violations.push(
        `workspace-tiers: unclassified package "${pkg.name}" (packages/${pkg.dir}) must be assigned to a tier in scripts/workspace-tiers.json`,
      );
    }
  }

  // 3. 运行时依赖方向检查（dependencies + peerDependencies）
  for (const pkg of packages) {
    const sourceTier = pkgToTier.get(pkg.name);
    if (!sourceTier) continue;
    const allowed = new Set(policy.tiers[sourceTier].allowedRuntimeDependencyTiers);
    const runtimeDeps = new Set([...pkg.dependencies, ...pkg.peerDependencies]);
    for (const depName of [...runtimeDeps].sort()) {
      const targetTier = pkgToTier.get(depName);
      if (!targetTier) {
        violations.push(
          `workspace-tiers: "${pkg.name}" (${sourceTier}) depends on unclassified internal package "${depName}"`,
        );
        continue;
      }
      if (!allowed.has(targetTier)) {
        violations.push(
          `workspace-tiers: illegal dependency "${pkg.name}" (${sourceTier}) -> "${depName}" (${targetTier}); allowed target tiers: [${[...allowed].join(', ')}]`,
        );
      }
    }
  }

  return violations;
}

/**
 * 构建包含分层归属与内部依赖清单的标准注册目录。
 */
export function buildWorkspaceTierRegistryCatalog(
  rootDir: string,
  policyOverride?: WorkspaceTierPolicy,
): WorkspaceTierRegistryCatalog {
  const policy = policyOverride ?? loadWorkspaceTierPolicy(rootDir);
  const packages = readWorkspacePackages(rootDir);
  const { pkgToTier } = indexPolicyTiers(policy);
  const tierCounts: Record<WorkspaceTierId, number> = {
    'tier-0-kernel': 0,
    'tier-1-targets': 0,
    'tier-2-capabilities': 0,
    'tier-3-providers': 0,
  };
  const entries: WorkspaceTierCatalogEntry[] = [];

  for (const pkg of packages) {
    const tier = pkgToTier.get(pkg.name);
    if (!tier) continue;
    tierCounts[tier] += 1;
    entries.push({
      name: pkg.name,
      dir: pkg.dir,
      version: pkg.version,
      tier,
      runtimeInternalDependencies: [...new Set([...pkg.dependencies, ...pkg.peerDependencies])].sort(),
    });
  }

  return {
    totalPackages: entries.length,
    tierCounts,
    packages: entries,
  };
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, '..');
  const issues = checkWorkspaceTiers(root);
  if (issues.length > 0) {
    console.error(`Workspace tier governance failed (${issues.length} issue(s)):\n${issues.join('\n')}`);
    process.exit(1);
  }
  const catalog = buildWorkspaceTierRegistryCatalog(root);
  console.info(
    `Workspace tier governance passed for ${catalog.totalPackages} packages ` +
      `(T0:${catalog.tierCounts['tier-0-kernel']}, T1:${catalog.tierCounts['tier-1-targets']}, ` +
      `T2:${catalog.tierCounts['tier-2-capabilities']}, T3:${catalog.tierCounts['tier-3-providers']}).`,
  );
}
