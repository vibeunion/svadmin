import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { npmPackageVersionStatus, type NpmPackageVersionStatus } from './npm-package-version';
import { reconcileReleaseManifest } from './reconcile-release-manifest';
import { isReleasePackagePath, verifyReleaseManifest, type ReleaseManifestEntry } from './verify-release-manifest';

export interface FirstParentCommit {
  sha: string;
  subject: string;
}

export interface ReleasePackageSpec {
  path: string;
  tag: string;
  name: string;
  version: string;
}

export interface ResolvedTaggedRelease {
  releaseSha: string;
  releaseManifest: ReleaseManifestEntry[];
  packages: ReleasePackageSpec[];
}

export interface RecoverUnpublishedReleaseOptions {
  repositoryRoot: string;
  maxHistoryDepth?: number;
  lookupConcurrency?: number;
  listFirstParentCommits?: (repositoryRoot: string, maxDepth: number) => FirstParentCommit[];
  inspectTaggedRelease?: (repositoryRoot: string, releaseSha: string) => ResolvedTaggedRelease;
  checkPackageVersionStatus?: (name: string, version: string) => Promise<NpmPackageVersionStatus>;
}

export interface RecoverUnpublishedReleaseResult {
  shouldRecover: boolean;
  releaseSha?: string;
  releaseManifest: ReleaseManifestEntry[];
  unpublishedPackages: ReleasePackageSpec[];
}

export interface CurrentHeadReleaseTarget {
  path: string;
  name: string;
  version: string;
}

export interface UnpublishedReleaseBatch {
  releaseSha: string;
  releaseManifest: ReleaseManifestEntry[];
  unpublishedPackages: ReleasePackageSpec[];
}

export interface DiscoverUnpublishedCurrentReleaseBatchesOptions
  extends RecoverUnpublishedReleaseOptions {
  readCurrentTargets?: (repositoryRoot: string) => CurrentHeadReleaseTarget[];
}

export interface WorkflowDispatchExtraOptions {
  e2eSha?: string;
  forcePublish?: boolean;
  publishTag?: string;
}

const RELEASE_MAIN_SUBJECT_PATTERN = /^release(?:\([^)]+\))?:\s+release\s+main(?:\s+\(#\d+\))?$/;

export function isReleaseMainCommitSubject(subject: string): boolean {
  return RELEASE_MAIN_SUBJECT_PATTERN.test(subject.trim());
}

export function buildGhWorkflowDispatchArgs(
  releaseSha: string,
  releaseManifest: readonly ReleaseManifestEntry[],
  repo = 'vibeunion/svadmin',
  ref = 'main',
  extra: WorkflowDispatchExtraOptions = {},
): string[] {
  const args = [
    'workflow',
    'run',
    'ci.yml',
    '--repo',
    repo,
    '--ref',
    ref,
    '-f',
    `release_sha=${releaseSha}`,
    '-f',
    `release_manifest=${JSON.stringify(releaseManifest)}`,
    '-f',
    'publish=true',
  ];
  if (extra.e2eSha) {
    args.push('-f', `e2e_sha=${extra.e2eSha}`);
  }
  if (extra.forcePublish) {
    args.push('-f', 'force_publish=true');
  }
  if (extra.publishTag) {
    args.push('-f', `publish_tag=${extra.publishTag}`);
  }
  return args;
}

export function defaultListFirstParentCommits(
  repositoryRoot: string,
  maxDepth: number,
): FirstParentCommit[] {
  const output = execFileSync(
    'git',
    ['log', '-n', String(maxDepth), '--first-parent', '--format=%H%x09%s', 'HEAD'],
    { cwd: repositoryRoot, encoding: 'utf8' },
  ).trim();
  if (!output) return [];
  return output.split('\n').flatMap((line) => {
    const tabIndex = line.indexOf('\t');
    if (tabIndex <= 0) return [];
    const sha = line.slice(0, tabIndex).trim();
    const subject = line.slice(tabIndex + 1).trim();
    return /^[0-9a-f]{40,64}$/.test(sha) ? [{ sha, subject }] : [];
  });
}

export function defaultReadCurrentTargets(repositoryRoot: string): CurrentHeadReleaseTarget[] {
  const manifestPath = resolve(repositoryRoot, '.release-please-manifest.json');
  const rawManifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!rawManifest || typeof rawManifest !== 'object' || Array.isArray(rawManifest)) {
    throw new Error(`Expected a JSON object in ${manifestPath}`);
  }

  const targets: CurrentHeadReleaseTarget[] = [];
  for (const [packagePath, expectedVersion] of Object.entries(rawManifest)) {
    if (!isReleasePackagePath(packagePath)) {
      throw new Error(`Invalid release package path in .release-please-manifest.json: ${packagePath}`);
    }
    if (typeof expectedVersion !== 'string' || expectedVersion.length === 0) {
      throw new Error(`Invalid version for ${packagePath} in .release-please-manifest.json`);
    }
    const pkgJsonPath = resolve(repositoryRoot, packagePath, 'package.json');
    if (!existsSync(pkgJsonPath)) continue;
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, 'utf8')) as {
      name?: unknown;
      version?: unknown;
      private?: unknown;
    };
    if (pkgJson.private === true) continue;
    if (typeof pkgJson.name !== 'string' || pkgJson.name.length === 0) {
      throw new Error(`Invalid package name in ${pkgJsonPath}`);
    }
    if (typeof pkgJson.version !== 'string' || pkgJson.version.length === 0) {
      throw new Error(`Invalid package version in ${pkgJsonPath}`);
    }
    targets.push({
      path: packagePath,
      name: pkgJson.name,
      version: pkgJson.version,
    });
  }
  return targets;
}

export function defaultInspectTaggedRelease(
  repositoryRoot: string,
  releaseSha: string,
): ResolvedTaggedRelease {
  const worktreeParent = mkdtempSync(join(tmpdir(), 'svadmin-recover-release-'));
  const worktreeDir = join(worktreeParent, 'tree');
  try {
    execFileSync('git', ['worktree', 'add', '--quiet', '--detach', worktreeDir, releaseSha], {
      cwd: repositoryRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const reconciled = reconcileReleaseManifest({
      repositoryRoot: worktreeDir,
      releaseSha,
      releaseManifest: '[]',
    });
    const verifiedManifest = verifyReleaseManifest({
      repositoryRoot: worktreeDir,
      releaseSha,
      releaseManifest: JSON.stringify(reconciled.releaseManifest),
    });

    const packages: ReleasePackageSpec[] = verifiedManifest.map((entry) => {
      const pkgJson = JSON.parse(
        readFileSync(resolve(worktreeDir, entry.path, 'package.json'), 'utf8'),
      ) as { name?: unknown; version?: unknown };
      if (typeof pkgJson.name !== 'string' || pkgJson.name.length === 0) {
        throw new Error(`Invalid package name at ${releaseSha}:${entry.path}`);
      }
      if (typeof pkgJson.version !== 'string' || pkgJson.version.length === 0) {
        throw new Error(`Invalid package version at ${releaseSha}:${entry.path}`);
      }
      return {
        path: entry.path,
        tag: entry.tag,
        name: pkgJson.name,
        version: pkgJson.version,
      };
    });

    return {
      releaseSha,
      releaseManifest: verifiedManifest,
      packages,
    };
  } finally {
    try {
      execFileSync('git', ['worktree', 'remove', '--force', worktreeDir], {
        cwd: repositoryRoot,
        stdio: 'ignore',
      });
    } catch {
      // ignore worktree cleanup errors when directory was never attached
    }
    rmSync(worktreeParent, { recursive: true, force: true });
  }
}

export async function defaultCheckPackageVersionStatus(
  name: string,
  version: string,
): Promise<NpmPackageVersionStatus> {
  const encodedName = encodeURIComponent(name);
  const encodedVersion = encodeURIComponent(version);
  const url = `https://registry.npmjs.org/${encodedName}/${encodedVersion}`;
  const userAgent = process.env['SVADMIN_HTTP_USER_AGENT'] ?? 'svadmin-release-recovery/1.0';
  try {
    const response = await fetch(url, {
      headers: {
        accept: 'application/json',
        'user-agent': userAgent,
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 200) {
      const body = (await response.json()) as { version?: unknown };
      if (body.version !== version) {
        throw new Error(
          `npm registry returned version ${String(body.version)} for ${name}@${version}`,
        );
      }
      return 'published';
    }
    if (response.status === 404) {
      return 'missing';
    }
  } catch {
    // Fall through to fail-closed npm CLI verification when HTTP lookup hits a transient error.
  }
  return npmPackageVersionStatus({ name, version });
}

async function resolveMissingStatuses<T extends { name: string; version: string }>(
  items: readonly T[],
  lookupConcurrency: number,
  checkPackageVersionStatus: (name: string, version: string) => Promise<NpmPackageVersionStatus>,
): Promise<T[]> {
  if (items.length === 0) return [];
  const statuses = new Array<NpmPackageVersionStatus | undefined>(items.length);
  let cursor = 0;

  const worker = async (): Promise<void> => {
    while (cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      if (!item) return;
      statuses[index] = await checkPackageVersionStatus(item.name, item.version);
    }
  };

  const workerCount = Math.max(1, Math.min(lookupConcurrency, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return items.filter((_, index) => statuses[index] === 'missing');
}

export async function recoverUnpublishedRelease({
  repositoryRoot,
  maxHistoryDepth = 25,
  lookupConcurrency = 8,
  listFirstParentCommits = defaultListFirstParentCommits,
  inspectTaggedRelease = defaultInspectTaggedRelease,
  checkPackageVersionStatus = defaultCheckPackageVersionStatus,
}: RecoverUnpublishedReleaseOptions): Promise<RecoverUnpublishedReleaseResult> {
  const commits = listFirstParentCommits(repositoryRoot, maxHistoryDepth);
  const latestReleaseCommit = commits.find((commit) => isReleaseMainCommitSubject(commit.subject));
  if (!latestReleaseCommit) {
    return {
      shouldRecover: false,
      releaseManifest: [],
      unpublishedPackages: [],
    };
  }

  const resolved = inspectTaggedRelease(repositoryRoot, latestReleaseCommit.sha);
  const unpublishedPackages = await resolveMissingStatuses(
    resolved.packages,
    lookupConcurrency,
    checkPackageVersionStatus,
  );

  if (unpublishedPackages.length === 0) {
    return {
      shouldRecover: false,
      releaseSha: resolved.releaseSha,
      releaseManifest: resolved.releaseManifest,
      unpublishedPackages: [],
    };
  }

  return {
    shouldRecover: true,
    releaseSha: resolved.releaseSha,
    releaseManifest: resolved.releaseManifest,
    unpublishedPackages,
  };
}

/**
 * 发现当前 `HEAD` 仍处于激活状态、但尚未发布到 npm 的全部发布批次（按从旧到新的时间/依赖拓扑顺序排列）。
 *
 * 当某次历史 Release PR 的 CI 发布因临时门禁问题中断，而后续又合并了新的 Release PR 时：
 * - 新 Release PR 可能通过 `workspace:*` 依赖前序未上 npm 的包（例如 `@svadmin/devtools`、`@svadmin/charts`）；
 * - 历史 Release 提交中同时还可能包含已被后续版本取代的旧版包（例如旧版 `@svadmin/ui`）。
 *
 * 本函数仅提取每个历史发布提交里「版本号仍等于当前 `HEAD` 版本且 npm 缺失」的最小安全子集，
 * 避免旧版本覆盖 npm `latest` dist-tag，并保证前序依赖批次先于下游发布批次补齐。
 */
export async function discoverUnpublishedCurrentReleaseBatches({
  repositoryRoot,
  maxHistoryDepth = 50,
  lookupConcurrency = 8,
  readCurrentTargets = defaultReadCurrentTargets,
  listFirstParentCommits = defaultListFirstParentCommits,
  inspectTaggedRelease = defaultInspectTaggedRelease,
  checkPackageVersionStatus = defaultCheckPackageVersionStatus,
}: DiscoverUnpublishedCurrentReleaseBatchesOptions): Promise<UnpublishedReleaseBatch[]> {
  const currentTargets = readCurrentTargets(repositoryRoot);
  const missingTargets = await resolveMissingStatuses(
    currentTargets,
    lookupConcurrency,
    checkPackageVersionStatus,
  );
  if (missingTargets.length === 0) {
    return [];
  }

  const pendingByPath = new Map(missingTargets.map((target) => [target.path, target]));
  const commits = listFirstParentCommits(repositoryRoot, maxHistoryDepth).filter((commit) =>
    isReleaseMainCommitSubject(commit.subject),
  );
  const newestFirstBatches: UnpublishedReleaseBatch[] = [];

  for (const commit of commits) {
    if (pendingByPath.size === 0) break;
    const resolved = inspectTaggedRelease(repositoryRoot, commit.sha);
    const matchedPackages = resolved.packages.filter((pkg) => {
      const pending = pendingByPath.get(pkg.path);
      return pending !== undefined && pending.name === pkg.name && pending.version === pkg.version;
    });
    if (matchedPackages.length === 0) continue;

    for (const matched of matchedPackages) {
      pendingByPath.delete(matched.path);
    }
    newestFirstBatches.push({
      releaseSha: resolved.releaseSha,
      releaseManifest: matchedPackages.map(({ path, tag }) => ({ path, tag })),
      unpublishedPackages: matchedPackages,
    });
  }

  return newestFirstBatches.reverse();
}

export interface RecoverReleaseCliArguments {
  dispatch: boolean;
  allCurrent?: boolean;
  json?: boolean;
  e2eSha?: string;
  forcePublish?: boolean;
  publishTag?: string;
  maxHistoryDepth?: number;
  lookupConcurrency?: number;
  repo: string;
  ref: string;
  help: boolean;
}

/**
 * 使用 `node:util` `parseArgs` 统一解析发布补偿脚本参数（支持 `--flag=value`、`--flag value`、布尔标志与 `--` 分隔符）。
 */
export function parseRecoverReleaseArgs(argv: readonly string[]): RecoverReleaseCliArguments {
  const { values, positionals } = parseArgs({
    args: [...argv],
    strict: true,
    allowPositionals: true,
    options: {
      dispatch: { type: 'boolean' },
      'all-current': { type: 'boolean' },
      json: { type: 'boolean' },
      'e2e-sha': { type: 'string' },
      'force-publish': { type: 'boolean' },
      'publish-tag': { type: 'string' },
      'max-history-depth': { type: 'string' },
      concurrency: { type: 'string' },
      repo: { type: 'string' },
      ref: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (positionals.length > 0) {
    throw new Error(`Unexpected positional arguments: ${positionals.join(', ')}`);
  }

  let maxHistoryDepth: number | undefined;
  if (values['max-history-depth'] !== undefined) {
    const parsedDepth = Number(values['max-history-depth']);
    if (!Number.isSafeInteger(parsedDepth) || parsedDepth < 1) {
      throw new Error(`Invalid --max-history-depth "${values['max-history-depth']}" (expected positive integer)`);
    }
    maxHistoryDepth = parsedDepth;
  }

  let lookupConcurrency: number | undefined;
  if (values.concurrency !== undefined) {
    const parsedConcurrency = Number(values.concurrency);
    if (!Number.isSafeInteger(parsedConcurrency) || parsedConcurrency < 1) {
      throw new Error(`Invalid --concurrency "${values.concurrency}" (expected positive integer)`);
    }
    lookupConcurrency = parsedConcurrency;
  }

  const e2eSha = values['e2e-sha']?.trim() || undefined;
  if (e2eSha !== undefined && !/^[0-9a-f]{40,64}$/.test(e2eSha)) {
    throw new Error(`Invalid --e2e-sha "${e2eSha}" (expected 40-64 char hex commit SHA)`);
  }
  const publishTag = values['publish-tag']?.trim() || undefined;
  const repo = values.repo?.trim() || 'vibeunion/svadmin';
  const ref = values.ref?.trim() || 'main';

  return {
    dispatch: Boolean(values.dispatch),
    ...(values['all-current'] ? { allCurrent: true } : {}),
    ...(values.json ? { json: true } : {}),
    ...(e2eSha !== undefined ? { e2eSha } : {}),
    ...(values['force-publish'] ? { forcePublish: true } : {}),
    ...(publishTag !== undefined ? { publishTag } : {}),
    ...(maxHistoryDepth !== undefined ? { maxHistoryDepth } : {}),
    ...(lookupConcurrency !== undefined ? { lookupConcurrency } : {}),
    repo,
    ref,
    help: Boolean(values.help),
  };
}

if (import.meta.main) {
  const repositoryRoot = resolve(import.meta.dir, '..');
  const cliArgs = parseRecoverReleaseArgs(process.argv.slice(2));
  if (cliArgs.help) {
    console.info(
      'Usage: bun scripts/recover-unpublished-release.ts [--all-current] [--json] [--dispatch] [--e2e-sha <sha>] [--force-publish] [--publish-tag <tag>] [--max-history-depth <n>] [--concurrency <n>] [--repo <owner/repo>] [--ref <branch>]',
    );
    process.exit(0);
  }

  const dispatchExtra: WorkflowDispatchExtraOptions = {
    ...(cliArgs.e2eSha ? { e2eSha: cliArgs.e2eSha } : {}),
    ...(cliArgs.forcePublish ? { forcePublish: true } : {}),
    ...(cliArgs.publishTag ? { publishTag: cliArgs.publishTag } : {}),
  };

  if (cliArgs.allCurrent) {
    const batches = await discoverUnpublishedCurrentReleaseBatches({
      repositoryRoot,
      ...(cliArgs.maxHistoryDepth !== undefined ? { maxHistoryDepth: cliArgs.maxHistoryDepth } : {}),
      ...(cliArgs.lookupConcurrency !== undefined ? { lookupConcurrency: cliArgs.lookupConcurrency } : {}),
    });

    if (cliArgs.json) {
      console.info(JSON.stringify(batches));
    } else if (batches.length === 0) {
      console.info('All current HEAD release package versions are already published on npm.');
    } else {
      for (const batch of batches) {
        console.info(
          `Batch ${batch.releaseSha}: ${batch.unpublishedPackages.map((pkg) => `${pkg.name}@${pkg.version}`).join(', ')}`,
        );
      }
    }

    const oldestBatch = batches[0];
    if (cliArgs.dispatch && oldestBatch) {
      const ghArgs = buildGhWorkflowDispatchArgs(
        oldestBatch.releaseSha,
        oldestBatch.releaseManifest,
        cliArgs.repo,
        cliArgs.ref,
        dispatchExtra,
      );
      execFileSync('gh', ghArgs, { cwd: repositoryRoot, stdio: 'inherit' });
      console.info(`Dispatched oldest pending ci.yml publish batch for ${oldestBatch.releaseSha}.`);
    }
    process.exit(0);
  }

  const result = await recoverUnpublishedRelease({
    repositoryRoot,
    ...(cliArgs.maxHistoryDepth !== undefined ? { maxHistoryDepth: cliArgs.maxHistoryDepth } : {}),
    ...(cliArgs.lookupConcurrency !== undefined ? { lookupConcurrency: cliArgs.lookupConcurrency } : {}),
  });
  if (!result.shouldRecover || !result.releaseSha) {
    console.info(
      result.releaseSha
        ? `All ${result.releaseManifest.length} package(s) from latest release ${result.releaseSha} are already published on npm.`
        : 'No recent release commit found in first-parent history.',
    );
    process.exit(0);
  }

  console.info(
    `Recovering ${result.unpublishedPackages.length}/${result.releaseManifest.length} unpublished package(s) for tagged release ${result.releaseSha}.`,
  );
  const githubOutput = process.env['GITHUB_OUTPUT'];
  if (githubOutput) {
    appendFileSync(githubOutput, 'releases_created=true\n');
    appendFileSync(githubOutput, `sha=${result.releaseSha}\n`);
    appendFileSync(
      githubOutput,
      `release_manifest=${JSON.stringify(result.releaseManifest)}\n`,
    );
  }

  if (cliArgs.dispatch) {
    const ghArgs = buildGhWorkflowDispatchArgs(
      result.releaseSha,
      result.releaseManifest,
      cliArgs.repo,
      cliArgs.ref,
      dispatchExtra,
    );
    execFileSync('gh', ghArgs, { cwd: repositoryRoot, stdio: 'inherit' });
    console.info(`Dispatched ci.yml publish run for ${result.releaseSha}.`);
  }
}
