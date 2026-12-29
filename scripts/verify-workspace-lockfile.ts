import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface WorkspaceLockfileMismatch {
  path: string;
  name: string;
  packageVersion: string;
  lockfileName?: string;
  lockfileVersion?: string;
}

interface WorkspacePackageManifest {
  path: string;
  name: string;
  version: string;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 使用 `Bun.JSONC.parse` 解析 `bun.lock`（支持尾逗号与注释的 JSONC 格式），
 * 安全遍历 `workspaces` 段提取各工作区包的 `name` 与 `version`。
 */
export function readLockfileWorkspaceMetadata(
  lockfile: string,
): Map<string, { name?: string; version?: string }> {
  const workspaces = new Map<string, { name?: string; version?: string }>();
  if (!lockfile.trim()) return workspaces;

  const parsed: unknown = Bun.JSONC.parse(lockfile);
  if (!isPlainRecord(parsed)) return workspaces;

  const rawWorkspaces = parsed['workspaces'];
  if (!isPlainRecord(rawWorkspaces)) return workspaces;

  for (const [workspacePath, rawEntry] of Object.entries(rawWorkspaces)) {
    if (!isPlainRecord(rawEntry)) continue;
    const entry: { name?: string; version?: string } = {};
    if (typeof rawEntry['name'] === 'string') {
      entry.name = rawEntry['name'];
    }
    if (typeof rawEntry['version'] === 'string') {
      entry.version = rawEntry['version'];
    }
    workspaces.set(workspacePath, entry);
  }
  return workspaces;
}

function discoverWorkspaceManifests(repositoryRoot: string): WorkspacePackageManifest[] {
  const packagesDirectory = join(repositoryRoot, 'packages');
  if (!existsSync(packagesDirectory)) return [];
  return readdirSync(packagesDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const manifestPath = join(packagesDirectory, entry.name, 'package.json');
      if (!existsSync(manifestPath)) return [];
      const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return [];
      const { name, version } = manifest as { name?: unknown; version?: unknown };
      return typeof name === 'string' && typeof version === 'string'
        ? [{ path: `packages/${entry.name}`, name, version }]
        : [];
    })
    .sort((left, right) => left.path.localeCompare(right.path));
}

/**
 * 发布提交必须让 bun.lock 中记录的 workspace 版本与 package.json 一致。
 * 否则发布任务里的 `bun install` 会重写锁文件，旧版本又不会出现在 npm 上。
 */
export function verifyWorkspaceLockfile({
  repositoryRoot,
  lockfile,
}: {
  repositoryRoot: string;
  lockfile?: string;
}): WorkspaceLockfileMismatch[] {
  const resolvedRoot = resolve(repositoryRoot);
  const lockfileText = lockfile ?? readFileSync(join(resolvedRoot, 'bun.lock'), 'utf8');
  const workspaces = readLockfileWorkspaceMetadata(lockfileText);
  return discoverWorkspaceManifests(resolvedRoot).flatMap((manifest) => {
    const workspace = workspaces.get(manifest.path);
    if (workspace?.version === manifest.version && workspace.name === manifest.name) return [];
    return [{
      path: manifest.path,
      name: manifest.name,
      packageVersion: manifest.version,
      ...(workspace?.name === undefined ? {} : { lockfileName: workspace.name }),
      ...(workspace?.version === undefined ? {} : { lockfileVersion: workspace.version }),
    }];
  });
}

export function formatWorkspaceLockfileMismatches(
  mismatches: WorkspaceLockfileMismatch[],
): string[] {
  return mismatches.map((mismatch) => {
    const lockfileState = `lock=${mismatch.lockfileVersion ?? '<missing>'}`;
    const lockfileName = mismatch.lockfileName && mismatch.lockfileName !== mismatch.name
      ? ` lock-name=${mismatch.lockfileName}`
      : '';
    return `${mismatch.path} (${mismatch.name}) package.json=${mismatch.packageVersion} ${lockfileState}${lockfileName}`;
  });
}

if (import.meta.main) {
  try {
    const repositoryRoot = process.argv[2] ?? resolve(import.meta.dir, '..');
    const mismatches = verifyWorkspaceLockfile({ repositoryRoot });
    if (mismatches.length > 0) {
      for (const line of formatWorkspaceLockfileMismatches(mismatches)) {
        console.error(`bun.lock workspace version mismatch: ${line}`);
      }
      console.error('Run `bun install` and commit bun.lock before publishing.');
      process.exitCode = 1;
    } else {
      console.info('bun.lock workspace versions match every packages/*/package.json');
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
