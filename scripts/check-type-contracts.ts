import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { cpus } from 'node:os';
import { dirname, resolve } from 'node:path';
import './check-strict-boundaries';
import { assertStrictProject, checkWorkspaceCoverage } from './check-type-coverage';
import { checkSupabaseSerializerSource } from './check-supabase-serializer-source';

interface TypeCheckTask {
  label: string;
  command: string;
  args: string[];
}

function resolveConcurrency(envName: string, cap: number): number {
  const raw = process.env[envName];
  if (raw !== undefined) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return Math.min(cap, Math.max(2, cpus().length - 1));
}

function runTaskAsync(task: TypeCheckTask, cwd: string): Promise<{ code: number; output: string }> {
  return new Promise((resolvePromise) => {
    const child = spawn(task.command, task.args, {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
    child.stderr.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
    child.on('error', (error) => {
      resolvePromise({ code: 1, output: `${output}\n${error.message}`.trim() });
    });
    child.on('close', (code) => {
      resolvePromise({ code: code ?? 1, output: output.trim() });
    });
  });
}

async function runTasksInPool(
  tasks: readonly TypeCheckTask[],
  cwd: string,
  concurrency: number,
): Promise<void> {
  let cursor = 0;
  let failure: { task: TypeCheckTask; code: number; output: string } | null = null;

  const worker = async (): Promise<void> => {
    while (failure === null) {
      const index = cursor++;
      if (index >= tasks.length) return;
      const task = tasks[index];
      if (task === undefined) return;
      const result = await runTaskAsync(task, cwd);
      if (result.code !== 0) {
        if (failure === null) {
          failure = { task, code: result.code, output: result.output };
        }
        return;
      }
      console.info(`✓ ${task.label}`);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()));

  if (failure !== null) {
    const failed = failure as { task: TypeCheckTask; code: number; output: string };
    console.error(`\n✗ ${failed.task.label}`);
    if (failed.output.length > 0) console.error(failed.output);
    process.exit(failed.code);
  }
}

checkWorkspaceCoverage();
checkSupabaseSerializerSource();

const require = createRequire(import.meta.url);
const compiler = resolve(dirname(require.resolve('@typescript/native/package.json')), 'bin/tsc');
const root = resolve(import.meta.dir, '..');
const nodeBinary = process.env['NODE_BINARY'] ?? 'node';

const strictProjects = [
  'tsconfig.bun-tests.json',
  'packages/core/tsconfig.strict.json',
  'packages/core/tsconfig.strict-svelte.json',
  'packages/core/tsconfig.bun-tests.json',
  'packages/core/tsconfig.component-tests.json',
  'packages/auth-utils/tsconfig.strict.json',
  'packages/sso/tsconfig.strict.json',
  'packages/create-svadmin/tsconfig.strict.json',
  'packages/create-svadmin/tsconfig.json',
  'packages/clerk/tsconfig.json',
  'packages/elasticsearch/tsconfig.json',
  'packages/refine-adapter/tsconfig.json',
  'packages/sveltekit/tsconfig.json',
  'packages/directus/tsconfig.json',
  'packages/sanity/tsconfig.json',
  'packages/core/tsconfig.providers.json',
  'packages/core/tsconfig.tooling.json',
  'packages/drizzle/tsconfig.json',
  'scripts/fixtures/drizzle-types/tsconfig.json',
  'scripts/fixtures/flow-types/tsconfig.json',
  'scripts/fixtures/bits-types/tsconfig.json',
  'scripts/fixtures/ui-rendering/tsconfig.json',
  'scripts/fixtures/supabase-types/tsconfig.json',
  'scripts/fixtures/supabase-types/tsconfig.live.json',
  'scripts/fixtures/supabase-types/tsconfig.auth.json',
  'scripts/fixtures/supabase-types/tsconfig.audit.json',
  'scripts/fixtures/supabase-types/tsconfig.tasks.json',
  'scripts/fixtures/supabase-types/tsconfig.runtime.json',
  'packages/lite/tsconfig.server-tests.json',
  'packages/lite/example/tsconfig.bun-tests.json',
  'packages/pocketbase/tsconfig.json',
  'packages/pusher/tsconfig.json',
  'packages/ably/tsconfig.json',
  'packages/cerbos/tsconfig.json',
  'packages/meilisearch/tsconfig.json',
  'packages/qdrant/tsconfig.json',
  'packages/typesense/tsconfig.json',
  'packages/postgrest/tsconfig.json',
  'packages/sse/tsconfig.json',
  'packages/storage/tsconfig.json',
  'packages/s3/tsconfig.json',
  'scripts/fixtures/pocketbase-types/tsconfig.json',
  'packages/flow/tsconfig.tooling.json',
  'packages/elysia/tsconfig.json',
  'scripts/fixtures/elysia-types/tsconfig.json',
  'scripts/fixtures/elysia-types/tsconfig.runtime.json',
  'example/tsconfig.schemas.json',
] as const;

const coreResourceVariants = ['registered', 'unregistered', 'mutations', 'strict'] as const;
const rendererProject = 'scripts/fixtures/ui-rendering/tsconfig.svelte.json';
const rendererCheckProject = 'scripts/fixtures/ui-rendering/tsconfig.svelte-check.json';

// Validate all strict tsconfig flags synchronously up front before launching concurrent checks.
for (const project of strictProjects) assertStrictProject(project);
for (const name of coreResourceVariants) {
  assertStrictProject(`scripts/fixtures/core-resource-types/tsconfig.${name}.json`);
}
assertStrictProject(rendererProject);

// Projects relying on @sveltejs/ts-content-mapper keep @typescript/native until oven-sh/bun#45163 lands.
const contentMapperProjects = new Set<string>(['packages/core/tsconfig.component-tests.json']);
const useBunIncrementalCheck =
  typeof Bun !== 'undefined' && Bun.semver.satisfies(Bun.version, '>=1.5.0');

function createPureTsProjectTask(label: string, project: string): TypeCheckTask {
  if (useBunIncrementalCheck && !contentMapperProjects.has(project)) {
    return {
      label,
      command: process.execPath,
      args: ['check', '--no-script', '-i', '--no-pretty', '-p', project],
    };
  }
  return {
    label,
    command: nodeBinary,
    args: [compiler, '--runExternalCode', '--noEmit', '--pretty', 'false', '-p', project],
  };
}

const tasks: TypeCheckTask[] = [
  // Enqueue svelte-check first because template checking dominates tail latency.
  {
    label: `svelte-check: ${rendererCheckProject}`,
    command: process.execPath,
    args: ['run', 'svelte-check', '--tsgo', '--tsconfig', rendererCheckProject, '--fail-on-warnings'],
  },
  ...strictProjects.map((project): TypeCheckTask =>
    createPureTsProjectTask(`strict tsconfig: ${project}`, project),
  ),
  // Separate programs keep declaration merging from leaking into fallback tests.
  ...coreResourceVariants.map((name): TypeCheckTask =>
    createPureTsProjectTask(
      `core resource types: ${name}`,
      `scripts/fixtures/core-resource-types/tsconfig.${name}.json`,
    ),
  ),
];

const concurrency = resolveConcurrency('SVADMIN_TYPECHECK_CONCURRENCY', 6);
const startedAt = performance.now();
console.info(`Running ${tasks.length} type contract checks (concurrency=${concurrency})...`);
await runTasksInPool(tasks, root, concurrency);
console.info(`All ${tasks.length} type contract checks passed in ${((performance.now() - startedAt) / 1000).toFixed(2)}s.`);
