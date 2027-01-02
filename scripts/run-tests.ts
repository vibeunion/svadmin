import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cpus, tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const repositoryRoot = resolve(import.meta.dir, '..');
const packagesDirectory = join(repositoryRoot, 'packages');
const exampleDirectory = join(repositoryRoot, 'example');
const scriptsDirectory = join(repositoryRoot, 'scripts');
const workspaceTestRoots = [packagesDirectory, exampleDirectory, scriptsDirectory];
const ignoredDirectories = new Set(['node_modules', 'dist', '.svelte-kit']);
const nodeExecutable = process.env.NODE_BINARY ?? 'node';

interface TestTask {
  label: string;
  command: string;
  args: string[];
  cwd: string;
  heavy?: boolean;
}

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...await collectFiles(join(directory, entry.name)));
      }
    } else if (entry.isFile()) {
      files.push(join(directory, entry.name));
    }
  }

  return files;
}

function runInherited(command: string, args: string[], cwd: string): void {
  console.info(`Running: ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runBuffered(task: TestTask): Promise<{ code: number; output: string; durationMs: number }> {
  const startedAt = performance.now();
  return new Promise((resolvePromise) => {
    const child = spawn(task.command, task.args, {
      cwd: task.cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
    child.stderr.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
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

async function runConcurrentTasks(tasks: readonly TestTask[], concurrency: number): Promise<void> {
  if (tasks.length === 0) return;
  let cursor = 0;
  let failure: { task: TestTask; code: number; output: string } | null = null;

  const worker = async (): Promise<void> => {
    while (failure === null) {
      const index = cursor++;
      if (index >= tasks.length) return;
      const task = tasks[index];
      if (task === undefined) return;
      const result = await runBuffered(task);
      if (result.code !== 0) {
        if (failure === null) failure = { task, code: result.code, output: result.output };
        return;
      }
      console.info(`✓ ${task.label} (${(result.durationMs / 1000).toFixed(2)}s)`);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()));

  if (failure !== null) {
    const failed = failure as { task: TestTask; code: number; output: string };
    console.error(`\n✗ ${failed.task.label}`);
    if (failed.output.length > 0) console.error(failed.output);
    process.exit(failed.code);
  }
}

function resolveSuiteConcurrency(): number {
  const raw = process.env['SVADMIN_TEST_CONCURRENCY'];
  if (raw !== undefined) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return Math.min(3, Math.max(2, Math.floor(cpus().length / 2)));
}

function isTestFile(path: string): boolean {
  return /\.(?:test|spec)(?:\.[^.]+)?\.(?:[cm]?[jt]s|svelte\.ts)$/.test(path);
}

export function customVitestConfigTestPrefix(path: string): string | null {
  const fileName = basename(path);
  const configSuffix = '.config.ts';
  if (!fileName.endsWith(configSuffix)) {
    return null;
  }

  const testPrefix = fileName.slice(0, -configSuffix.length);
  return /\.test(?:[-.][^.]+)*$/.test(testPrefix) ? testPrefix : null;
}

export function testsForCustomVitestConfig(
  customConfig: string,
  packageTests: string[],
  packageDirectory: string,
): string[] {
  const testPrefix = customVitestConfigTestPrefix(customConfig);
  if (testPrefix === null) {
    throw new Error(`${customConfig} is not a custom Vitest config`);
  }

  const includedTests = packageTests
    .filter((testFile) => basename(testFile).startsWith(`${testPrefix}.`))
    .map((testFile) => relative(packageDirectory, testFile).split(sep).join('/'))
    .sort();

  if (includedTests.length === 0) {
    throw new Error(`${customConfig} does not match any Vitest test files`);
  }

  return includedTests;
}

function packageDirectoryFor(path: string): string {
  if (path === exampleDirectory || path.startsWith(`${exampleDirectory}${sep}`)) {
    return exampleDirectory;
  }
  const packageName = relative(packagesDirectory, path).split(sep)[0];
  return join(packagesDirectory, packageName);
}

async function main(): Promise<void> {
  const totalStart = performance.now();
  const files = (await Promise.all(workspaceTestRoots.map(collectFiles))).flat();
  const testFiles = files.filter(isTestFile);
  const bunTestFiles: string[] = [];
  const vitestFilesByPackage = new Map<string, string[]>();

  for (const testFile of testFiles) {
    const source = await readFile(testFile, 'utf8');
    if (/from\s+['"]bun:test['"]/.test(source)) {
      bunTestFiles.push(relative(repositoryRoot, testFile));
    } else if (/from\s+['"]vitest['"]/.test(source)) {
      const packageDirectory = packageDirectoryFor(testFile);
      const packageTests = vitestFilesByPackage.get(packageDirectory) ?? [];
      packageTests.push(testFile);
      vitestFilesByPackage.set(packageDirectory, packageTests);
    }
  }

  if (bunTestFiles.length === 0) {
    throw new Error('No bun:test files were found');
  }

  bunTestFiles.sort();

  const temporaryDirectory = await mkdtemp(join(tmpdir(), 'svadmin-test-config-'));
  const lucidePluginUrl = pathToFileURL(join(repositoryRoot, 'scripts', 'vitest-lucide-plugin.ts')).href;

  try {
    // 阶段 1：独享 CPU 运行全部 bun:test，避免多线程 Vitest 抢占导致超时型安全测试抖动。
    const bunStart = performance.now();
    runInherited(process.execPath, ['test', ...bunTestFiles], repositoryRoot);
    console.info(`✓ bun test (${bunTestFiles.length} files) (${((performance.now() - bunStart) / 1000).toFixed(2)}s)`);

    // 阶段 2：单 worker / 微型测试套件（custom configs、surface、charts/dock/flow/devtools-contract）并发执行。
    const singleWorkerDirectories = new Set([
      join(packagesDirectory, 'charts'),
      join(packagesDirectory, 'devtools-contract'),
      join(packagesDirectory, 'dock'),
      join(packagesDirectory, 'flow'),
      join(packagesDirectory, 'gpui'),
      join(packagesDirectory, 'surface'),
    ]);
    const parallelSuites: TestTask[] = [];
    const threadedSuites: TestTask[] = [];

    for (const [packageDirectory, packageTests] of [...vitestFilesByPackage.entries()].sort()) {
      const packageRequire = createRequire(join(packageDirectory, 'package.json'));
      const vitestCli = join(dirname(packageRequire.resolve('vitest')), 'vitest.mjs');
      const defaultConfig = join(packageDirectory, 'vitest.config.ts');
      const relPkg = relative(repositoryRoot, packageDirectory).split(sep).join('/');
      const defaultTask: TestTask = {
        label: `vitest ${relPkg} (${packageTests.length} files)`,
        command: nodeExecutable,
        args: [vitestCli, 'run', '--config', defaultConfig],
        cwd: packageDirectory,
      };
      if (singleWorkerDirectories.has(packageDirectory)) {
        parallelSuites.push(defaultTask);
      } else {
        threadedSuites.push(defaultTask);
      }

      const customConfigs = files
        .filter(
          (file) =>
            file.startsWith(`${packageDirectory}${sep}`) && customVitestConfigTestPrefix(file) !== null,
        )
        .sort();
      for (const [index, customConfig] of customConfigs.entries()) {
        const includedTests = testsForCustomVitestConfig(customConfig, packageTests, packageDirectory);
        const relConfig = relative(repositoryRoot, customConfig).split(sep).join('/');
        const wrapperConfig = join(temporaryDirectory, `vitest-${basename(packageDirectory)}-${index}.mjs`);
        await writeFile(
          wrapperConfig,
          `import config from ${JSON.stringify(pathToFileURL(customConfig).href)};\n` +
            `import { lucideDirectImports } from ${JSON.stringify(lucidePluginUrl)};\n` +
            `export default {\n` +
            `  ...config,\n` +
            `  plugins: [...(config.plugins ?? []), lucideDirectImports()],\n` +
            `  test: { ...config.test, pool: config.test?.pool ?? 'threads', include: ${JSON.stringify(includedTests)} },\n` +
            `};\n`,
        );
        parallelSuites.push({
          label: `vitest custom ${relConfig} (${includedTests.join(', ')})`,
          command: nodeExecutable,
          args: [vitestCli, 'run', '--config', wrapperConfig],
          cwd: packageDirectory,
        });
      }
    }

    const concurrency = resolveSuiteConcurrency();
    console.info(`\nRunning ${parallelSuites.length} single-worker/small Vitest suites (concurrency=${concurrency})...`);
    await runConcurrentTasks(parallelSuites, concurrency);

    // 阶段 3：多线程 Vitest 大套件各自已满载线程池，逐一运行避免跨进程线程颠簸。
    for (const suite of threadedSuites) {
      const suiteStart = performance.now();
      console.info(`\nRunning threaded suite: ${suite.label}`);
      runInherited(suite.command, suite.args, suite.cwd);
      console.info(`✓ ${suite.label} (${((performance.now() - suiteStart) / 1000).toFixed(2)}s)`);
    }

    console.info(`\nAll workspace test suites passed in ${((performance.now() - totalStart) / 1000).toFixed(2)}s.`);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  await main();
}
