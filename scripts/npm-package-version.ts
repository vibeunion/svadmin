import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

export type NpmPackageVersionStatus = 'published' | 'missing';

interface NpmViewCommandResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error | undefined;
}

interface NpmPackageVersionStatusOptions {
  name: string;
  version: string;
  runNpmView?: (name: string, version: string) => NpmViewCommandResult;
}

export interface WaitForNpmPackageVersionOptions extends NpmPackageVersionStatusOptions {
  /** 总等待预算（毫秒）；0 表示只查询一次。 */
  budgetMs?: number;
  /** 两次查询之间的间隔（毫秒）。 */
  intervalMs?: number;
  /** 可注入的等待实现，测试用它替代真实计时。 */
  sleep?: (ms: number) => Promise<void>;
  /** 可注入的时钟，测试用它避免真实时间依赖。 */
  now?: () => number;
}

export interface WaitForNpmPackageVersionResult {
  status: NpmPackageVersionStatus;
  attempts: number;
  waitedMs: number;
}

function runNpmView(name: string, version: string): NpmViewCommandResult {
  const commandResult = spawnSync('npm', ['view', '--prefer-online', `${name}@${version}`, 'version'], {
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
 * 查询 npm 版本状态，并在 `missing` 时有限重试。
 *
 * 同一发布任务里刚推送的依赖（例如脚手架依赖的 `@svadmin/ui`）会因为 registry
 * 传播延迟瞬时 404；单次查询会把这种抖动误判成“依赖未发布”，从而跳过本应
 * 发布的包并让整个发布任务失败。这里只对 `missing` 重试，真正的查询错误依然
 * 立刻抛出，保持 fail-closed。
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

/** CLI 正等待窗口的最小下限（秒），防止同批次大批量发版时 npm CDN 传播延迟超过旧版 120s 预算。 */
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
        `Usage: bun scripts/npm-package-version.ts <package-name> <version> [--wait <seconds>] (正数等待下限 ${MIN_CLI_PROPAGATION_WAIT_SECONDS}s)`,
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
