import { spawn, spawnSync } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import { resolve } from 'node:path';

interface SvelteCheckTarget {
  label: string;
  args: string[];
}

const repositoryRoot = resolve(import.meta.dir, '..');
const CONSTRAINED_RUNNER_MEMORY_GIB = 20;

function isMemoryConstrainedEnvironment(): boolean {
  const totalMemGiB = totalmem() / 1024 ** 3;
  return Boolean(process.env['CI']) || totalMemGiB <= CONSTRAINED_RUNNER_MEMORY_GIB;
}

export function resolveTypecheckConcurrency(envName: string, cap: number): number {
  const raw = process.env[envName];
  if (raw !== undefined) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  const effectiveCap = isMemoryConstrainedEnvironment() ? Math.min(cap, 2) : cap;
  return Math.min(effectiveCap, Math.max(2, cpus().length - 1));
}

function runSyncOrExit(command: string, args: string[]): void {
  const result = spawnSync(command, args, {
    cwd: repositoryRoot,
    env: process.env,
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runAsyncTarget(
  target: SvelteCheckTarget,
  concurrency: number,
): Promise<{ code: number; output: string; durationMs: number }> {
  const startedAt = performance.now();
  const nodeOpts = process.env['NODE_OPTIONS'] ?? '';
  const defaultHeapMb = isMemoryConstrainedEnvironment() ? 3584 : 4096;
  const mergedNodeOpts = nodeOpts.includes('--max-old-space-size')
    ? nodeOpts
    : `${nodeOpts} --max-old-space-size=${defaultHeapMb}`.trim();
  const childEnv: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_OPTIONS: mergedNodeOpts,
  };
  if (!childEnv['GOMAXPROCS'] && concurrency > 1) {
    childEnv['GOMAXPROCS'] = '2';
  }

  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, target.args, {
      cwd: repositoryRoot,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer | string) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer | string) => {
      output += chunk.toString();
    });
    child.on('error', (error) => {
      resolvePromise({
        code: 1,
        output: `${output}\n${error.message}`.trim(),
        durationMs: Math.round(performance.now() - startedAt),
      });
    });
    child.on('close', (code) => {
      resolvePromise({
        code: code ?? 1,
        output: output.trim(),
        durationMs: Math.round(performance.now() - startedAt),
      });
    });
  });
}

// 按历史耗时从重到轻排序，让最重的 root / ui-enterprise / example 最先启动以压缩并发长尾。
const svelteCheckTargets: readonly SvelteCheckTarget[] = [
  {
    label: 'root (tsconfig.svelte-check.json)',
    args: ['run', 'svelte-check', '--tsgo', '--tsconfig', './tsconfig.svelte-check.json'],
  },
  { label: 'packages/ui-enterprise', args: ['run', '--cwd', 'packages/ui-enterprise', 'check'] },
  { label: 'example', args: ['run', '--cwd', 'example', 'check'] },
  { label: 'packages/surface', args: ['run', '--cwd', 'packages/surface', 'check'] },
  { label: 'packages/lite/example', args: ['run', '--cwd', 'packages/lite/example', 'check'] },
  { label: 'packages/charts', args: ['run', '--cwd', 'packages/charts', 'check'] },
  { label: 'packages/flow', args: ['run', '--cwd', 'packages/flow', 'check'] },
  { label: 'packages/dock', args: ['run', '--cwd', 'packages/dock', 'check'] },
  { label: 'packages/gpui', args: ['run', '--cwd', 'packages/gpui', 'check'] },
];

async function main(): Promise<void> {
  const totalStart = performance.now();

  runSyncOrExit(process.execPath, ['run', 'check:architecture']);
  runSyncOrExit(process.execPath, ['run', 'check:type-boundaries']);
  runSyncOrExit(process.execPath, ['run', 'check:types']);

  const concurrency = resolveTypecheckConcurrency('SVADMIN_SVELTE_CHECK_CONCURRENCY', 4);
  console.info(
    `Running ${svelteCheckTargets.length} svelte-check targets (concurrency=${concurrency})...`,
  );

  let cursor = 0;
  let failure: { target: SvelteCheckTarget; code: number; output: string } | null = null;

  const worker = async (): Promise<void> => {
    while (failure === null) {
      const index = cursor++;
      if (index >= svelteCheckTargets.length) return;
      const target = svelteCheckTargets[index];
      if (target === undefined) return;
      const result = await runAsyncTarget(target, concurrency);
      if (result.code !== 0) {
        if (failure === null) failure = { target, code: result.code, output: result.output };
        return;
      }
      console.info(
        `✓ svelte-check ${target.label} (${(result.durationMs / 1000).toFixed(2)}s)`,
      );
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, svelteCheckTargets.length) }, () => worker()),
  );

  if (failure !== null) {
    const failed = failure as { target: SvelteCheckTarget; code: number; output: string };
    console.error(`\n✗ svelte-check ${failed.target.label}`);
    if (failed.output.length > 0) console.error(failed.output);
    process.exit(failed.code);
  }

  console.info(
    `Typecheck completed cleanly in ${((performance.now() - totalStart) / 1000).toFixed(2)}s.`,
  );
}

if (import.meta.main) {
  await main();
}
