import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

export type NpmPackageVersionStatus = 'published' | 'missing';

interface NpmViewCommandResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

interface NpmPackageVersionStatusOptions {
  name: string;
  version: string;
  runNpmView?: (name: string, version: string) => NpmViewCommandResult;
}

export interface WaitForNpmPackageVersionOptions extends NpmPackageVersionStatusOptions {
  /** Total wait budget in milliseconds; 0 performs a single lookup without retrying. */
  budgetMs?: number;
  /** Interval in milliseconds between consecutive registry lookups. */
  intervalMs?: number;
  /** Injectable delay implementation used by unit tests to avoid real timers. */
  sleep?: (ms: number) => Promise<void>;
  /** Injectable clock used by unit tests for deterministic elapsed-time accounting. */
  now?: () => number;
}

export interface WaitForNpmPackageVersionResult {
  status: NpmPackageVersionStatus;
  attempts: number;
  waitedMs: number;
}

function runNpmView(name: string, version: string): NpmViewCommandResult {
  const commandResult = spawnSync('npm', ['view', `${name}@${version}`, 'version'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 30_000,
  });
  return {
    status: commandResult.status,
    stdout: commandResult.stdout,
    stderr: commandResult.stderr,
    error: commandResult.error,
  };
}

export function npmPackageVersionStatus({
  name,
  version,
  runNpmView: executeNpmView = runNpmView,
}: NpmPackageVersionStatusOptions): NpmPackageVersionStatus {
  const commandResult = executeNpmView(name, version);
  if (commandResult.error) {
    throw new Error(`npm registry lookup could not start for ${name}@${version}`, {
      cause: commandResult.error,
    });
  }
  if (commandResult.status === 0) {
    const publishedVersion = commandResult.stdout.trim();
    if (publishedVersion !== version) {
      throw new Error(`npm returned ${publishedVersion || 'no version'} for ${name}, expected ${version}`);
    }
    return 'published';
  }
  if (/\bE404\b/.test(commandResult.stderr)) return 'missing';
  throw new Error(`npm registry lookup failed for ${name}@${version} (exit ${String(commandResult.status)})`);
}

/**
 * Queries npm package version visibility and performs bounded retries on `missing` (E404).
 *
 * Newly published workspace dependencies (such as `@svadmin/ui` required by `@svadmin/create`)
 * can briefly return E404 due to npm registry CDN propagation lag during the same release job;
 * a single lookup would misclassify transient lag as unpublished and skip the scaffold release.
 * Only `missing` triggers retries while real lookup failures throw immediately (fail-closed).
 */
export async function waitForNpmPackageVersion({
  name,
  version,
  runNpmView: executeNpmView,
  budgetMs = 0,
  intervalMs = 10_000,
  sleep = (ms: number) => delay(ms),
  now = () => Date.now(),
}: WaitForNpmPackageVersionOptions): Promise<WaitForNpmPackageVersionResult> {
  const startedAt = now();
  let attempts = 0;
  for (;;) {
    attempts += 1;
    const status = npmPackageVersionStatus(executeNpmView ? { name, version, runNpmView: executeNpmView } : { name, version });
    const waitedMs = now() - startedAt;
    if (status === 'published') return { status, attempts, waitedMs };
    if (waitedMs + intervalMs > budgetMs) return { status, attempts, waitedMs };
    await sleep(intervalMs);
  }
}

/** Minimum positive CLI wait window in seconds so multi-package releases survive npm CDN propagation lag. */
export const MIN_CLI_PROPAGATION_WAIT_SECONDS = 300;

export function resolveCliWaitBudgetMs(flags: readonly string[]): number {
  const waitIndex = flags.indexOf('--wait');
  if (waitIndex === -1) return 0;
  const seconds = Number(flags[waitIndex + 1]);
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new Error('--wait requires a non-negative number of seconds');
  }
  if (seconds === 0) return 0;
  return Math.max(seconds, MIN_CLI_PROPAGATION_WAIT_SECONDS) * 1000;
}

if (import.meta.main) {
  try {
    const [name, version, ...flags] = process.argv.slice(2);
    if (!name || !version) {
      throw new Error(
        `Usage: bun scripts/npm-package-version.ts <package-name> <version> [--wait <seconds>] (minimum positive wait floor: ${MIN_CLI_PROPAGATION_WAIT_SECONDS}s)`,
      );
    }
    const budgetMs = resolveCliWaitBudgetMs(flags);
    if (budgetMs === 0) {
      console.info(npmPackageVersionStatus({ name, version }));
    } else {
      const result = await waitForNpmPackageVersion({ name, version, budgetMs });
      console.info(result.status);
      if (result.status !== 'published') {
        console.error(
          `npm did not expose ${name}@${version} within ${String(budgetMs / 1000)}s (${String(result.attempts)} lookups)`,
        );
      }
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
