import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { npmPackageVersionStatus, type NpmPackageVersionStatus } from './npm-package-version';
import { reconcileReleaseManifest } from './reconcile-release-manifest';
import { verifyReleaseManifest, type ReleaseManifestEntry } from './verify-release-manifest';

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

const RELEASE_MAIN_SUBJECT_PATTERN = /^release(?:\([^)]+\))?:\s+release\s+main(?:\s+\(#\d+\))?$/;

export function isReleaseMainCommitSubject(subject: string): boolean {
  return RELEASE_MAIN_SUBJECT_PATTERN.test(subject.trim());
}

export function buildGhWorkflowDispatchArgs(
  releaseSha: string,
  releaseManifest: readonly ReleaseManifestEntry[],
  repo = 'vibeunion/svadmin',
  ref = 'main',
): string[] {
  return [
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
  const statuses: Array<NpmPackageVersionStatus | undefined> = [];
  let cursor = 0;

  const worker = async (): Promise<void> => {
    while (cursor < resolved.packages.length) {
      const index = cursor++;
      const pkg = resolved.packages[index];
      if (!pkg) return;
      statuses[index] = await checkPackageVersionStatus(pkg.name, pkg.version);
    }
  };

  const workerCount = Math.max(1, Math.min(lookupConcurrency, resolved.packages.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const unpublishedPackages = resolved.packages.filter(
    (_, index) => statuses[index] === 'missing',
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

import { parseArgs } from 'node:util';

export interface RecoverReleaseCliArguments {
  dispatch: boolean;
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

  const repo = values.repo?.trim() || 'vibeunion/svadmin';
  const ref = values.ref?.trim() || 'main';

  return {
    dispatch: Boolean(values.dispatch),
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
      'Usage: bun scripts/recover-unpublished-release.ts [--dispatch] [--max-history-depth <n>] [--concurrency <n>] [--repo <owner/repo>] [--ref <branch>]',
    );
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
    );
    execFileSync('gh', ghArgs, { cwd: repositoryRoot, stdio: 'inherit' });
    console.info(`Dispatched ci.yml publish run for ${result.releaseSha}.`);
  }
}
