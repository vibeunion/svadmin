import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { cpus } from 'node:os';
import { join, relative, resolve } from 'node:path';

export interface WorkspacePackageNode {
  dir: string;
  name: string;
  path: string;
  hasBuild: boolean;
  workspaceDeps: string[];
  buildableDeps: string[];
}

interface PackageManifest {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

interface BuildCacheEntry {
  fingerprint: string;
  builtAt: string;
  durationMs: number;
}

const IGNORED_DIRS = new Set(['node_modules', 'dist', '.svelte-kit', '.vite', '.astro', '.cache']);
const INPUT_ROOT_DIRS = ['src', 'styles', 'scripts', 'static'] as const;

function isTestOrArtifactPath(relPath: string): boolean {
  const normalized = relPath.replaceAll('\\', '/');
  if (normalized.includes('/dist/') || normalized.startsWith('dist/')) return true;
  if (normalized.includes('__fixtures__')) return true;
  const base = normalized.split('/').pop() ?? '';
  return /\.(?:test|spec)\./.test(base) || /\.test-/.test(base) || /\.spec-/.test(base) || /\.stories\./.test(base);
}

function collectInputFiles(pkgPath: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(pkgPath, { withFileTypes: true })) {
    if (entry.isFile()) {
      if (entry.name === 'package.json' || /^tsconfig.*\.json$/.test(entry.name)) {
        files.push(entry.name);
      }
      continue;
    }
    if (!entry.isDirectory() || !(INPUT_ROOT_DIRS as readonly string[]).includes(entry.name)) continue;
    const walk = (absDir: string): void => {
      for (const child of readdirSync(absDir, { withFileTypes: true })) {
        if (IGNORED_DIRS.has(child.name)) continue;
        const absChild = join(absDir, child.name);
        if (child.isDirectory()) {
          walk(absChild);
        } else if (child.isFile()) {
          const rel = relative(pkgPath, absChild).replaceAll('\\', '/');
          if (!isTestOrArtifactPath(rel)) files.push(rel);
        }
      }
    };
    walk(join(pkgPath, entry.name));
  }
  return files.sort();
}

/** 扫描 workspaces 并构造包名、路径与内部依赖图 */
export function discoverWorkspacePackages(repositoryRoot: string): Map<string, WorkspacePackageNode> {
  const packagesDir = join(repositoryRoot, 'packages');
  const manifests = new Map<string, { dir: string; path: string; manifest: PackageManifest }>();
  const nameToDir = new Map<string, string>();

  for (const entry of readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkgPath = join(packagesDir, entry.name);
    const manifestPath = join(pkgPath, 'package.json');
    if (!existsSync(manifestPath)) continue;
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as PackageManifest;
    if (!manifest.name) continue;
    manifests.set(entry.name, { dir: entry.name, path: pkgPath, manifest });
    nameToDir.set(manifest.name, entry.name);
  }

  const graph = new Map<string, WorkspacePackageNode>();
  for (const [dir, { path, manifest }] of manifests) {
    const depNames = new Set<string>([
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.peerDependencies ?? {}),
      ...Object.keys(manifest.devDependencies ?? {}),
      ...Object.keys(manifest.optionalDependencies ?? {}),
    ]);
    const workspaceDeps = [...depNames]
      .filter((depName) => depName !== manifest.name && nameToDir.has(depName))
      .map((depName) => nameToDir.get(depName) as string)
      .sort();
    const buildableDeps = workspaceDeps.filter((depDir) => Boolean(manifests.get(depDir)?.manifest.scripts?.build));
    graph.set(dir, {
      dir,
      name: manifest.name as string,
      path,
      hasBuild: Boolean(manifest.scripts?.build),
      workspaceDeps,
      buildableDeps,
    });
  }

  return graph;
}

/** 计算拓扑构建层级（同层无互相依赖，可并行执行）并检测循环依赖 */
export function computeBuildWaves(
  graph: ReadonlyMap<string, WorkspacePackageNode>,
  targetDirs: readonly string[],
): string[][] {
  const active = new Set(targetDirs);
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const dir of active) {
    const node = graph.get(dir);
    if (!node) throw new Error(`Unknown workspace package directory: ${dir}`);
    const deps = node.buildableDeps.filter((dep) => active.has(dep));
    inDegree.set(dir, deps.length);
    for (const dep of deps) {
      const list = dependents.get(dep) ?? [];
      list.push(dir);
      dependents.set(dep, list);
    }
  }

  const waves: string[][] = [];
  let ready = [...inDegree.entries()]
    .filter(([, deg]) => deg === 0)
    .map(([dir]) => dir)
    .sort();
  let processed = 0;

  while (ready.length > 0) {
    waves.push(ready);
    processed += ready.length;
    const nextReady: string[] = [];
    for (const dir of ready) {
      for (const downstream of dependents.get(dir) ?? []) {
        const nextDeg = (inDegree.get(downstream) ?? 1) - 1;
        inDegree.set(downstream, nextDeg);
        if (nextDeg === 0) nextReady.push(downstream);
      }
    }
    ready = nextReady.sort();
  }

  if (processed !== active.size) {
    const stuck = [...inDegree.entries()].filter(([, deg]) => deg > 0).map(([dir]) => dir);
    throw new Error(`Workspace build dependency cycle detected involving: ${stuck.join(', ')}`);
  }

  return waves;
}

/** 解析 --filter 指定的包目录或包名，并补全其全部可构建上游依赖 */
export function resolveFilteredTargets(
  graph: ReadonlyMap<string, WorkspacePackageNode>,
  filters: readonly string[],
): string[] {
  const byName = new Map<string, string>();
  for (const node of graph.values()) byName.set(node.name, node.dir);

  const selected = new Set<string>();
  const visit = (dir: string): void => {
    if (selected.has(dir)) return;
    const node = graph.get(dir);
    if (!node) throw new Error(`Unknown package in --filter: ${dir}`);
    selected.add(dir);
    for (const dep of node.buildableDeps) visit(dep);
  };

  for (const raw of filters) {
    const token = raw.trim();
    if (!token) continue;
    const dir = graph.has(token) ? token : byName.get(token);
    if (!dir) throw new Error(`Filter "${token}" did not match any workspace package`);
    if (!graph.get(dir)?.hasBuild) {
      throw new Error(`Package "${token}" does not define scripts.build`);
    }
    visit(dir);
  }

  return [...selected].sort();
}

/** 基于自身源码输入及上游 workspace 依赖指纹计算稳定构建哈希 */
export function computePackageFingerprint(
  dir: string,
  graph: ReadonlyMap<string, WorkspacePackageNode>,
  memo: Map<string, string>,
  stack = new Set<string>(),
): string {
  const cached = memo.get(dir);
  if (cached) return cached;
  if (stack.has(dir)) throw new Error(`Workspace dependency cycle detected at: ${dir}`);

  const node = graph.get(dir);
  if (!node) throw new Error(`Missing package node: ${dir}`);

  stack.add(dir);
  const hash = createHash('sha256');
  hash.update(`pkg:${node.name}\n`);

  for (const relFile of collectInputFiles(node.path)) {
    hash.update(`file:${relFile}\n`);
    hash.update(readFileSync(join(node.path, relFile)));
    hash.update('\0');
  }

  for (const depDir of [...node.workspaceDeps].sort()) {
    hash.update(`dep:${depDir}:${computePackageFingerprint(depDir, graph, memo, stack)}\n`);
  }

  stack.delete(dir);
  const digest = hash.digest('hex');
  memo.set(dir, digest);
  return digest;
}

function hasBuiltOutput(pkgPath: string): boolean {
  const distDir = join(pkgPath, 'dist');
  if (!existsSync(distDir)) return false;
  const stats = statSync(distDir);
  if (!stats.isDirectory()) return false;
  return readdirSync(distDir).length > 0;
}

function runPackageBuild(pkgDir: string, repositoryRoot: string): Promise<{ code: number; output: string; durationMs: number }> {
  const startedAt = performance.now();
  const nodeOpts = process.env['NODE_OPTIONS'] ?? '';
  const mergedNodeOpts = nodeOpts.includes('--max-old-space-size')
    ? nodeOpts
    : `${nodeOpts} --max-old-space-size=4096`.trim();

  return new Promise((resolvePromise) => {
    const child = spawn('bun', ['run', '--cwd', join('packages', pkgDir), 'build'], {
      cwd: repositoryRoot,
      env: { ...process.env, NODE_OPTIONS: mergedNodeOpts },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
    child.stderr.on('data', (chunk: Buffer | string) => { output += chunk.toString(); });
    child.on('close', (code) => {
      resolvePromise({
        code: code ?? 1,
        output: output.trim(),
        durationMs: Math.round(performance.now() - startedAt),
      });
    });
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== '--');
  const force = args.includes('--force') || process.env['SVADMIN_BUILD_FORCE'] === '1';
  const dryRun = args.includes('--dry-run');

  let filters: string[] = [];
  let concurrency = Math.min(4, Math.max(2, cpus().length - 1));
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? '';
    const nextArg = args[i + 1];
    if (arg === '--filter' && nextArg) {
      filters = nextArg.split(',');
      i++;
    } else if (arg.startsWith('--filter=')) {
      filters = arg.slice('--filter='.length).split(',');
    } else if (arg === '--concurrency' && nextArg) {
      concurrency = Math.max(1, Number.parseInt(nextArg, 10) || concurrency);
      i++;
    } else if (arg.startsWith('--concurrency=')) {
      concurrency = Math.max(1, Number.parseInt(arg.slice('--concurrency='.length), 10) || concurrency);
    }
  }

  const repositoryRoot = resolve(import.meta.dir, '..');
  const graph = discoverWorkspacePackages(repositoryRoot);
  const allBuildable = [...graph.values()].filter((n) => n.hasBuild).map((n) => n.dir).sort();
  const targets = filters.length > 0 ? resolveFilteredTargets(graph, filters) : allBuildable;
  const waves = computeBuildWaves(graph, targets);
  const fingerprints = new Map<string, string>();
  const cacheDir = join(repositoryRoot, '.cache', 'build-packages');

  for (const dir of targets) {
    computePackageFingerprint(dir, graph, fingerprints);
  }

  if (dryRun) {
    console.info(`Build plan (${targets.length} packages, ${waves.length} waves, concurrency=${concurrency}):`);
    waves.forEach((wave, index) => {
      const items = wave.map((dir) => {
        const node = graph.get(dir) as WorkspacePackageNode;
        const cacheFile = join(cacheDir, `${dir}.json`);
        let cached = false;
        if (!force && existsSync(cacheFile) && hasBuiltOutput(node.path)) {
          try {
            const parsed = JSON.parse(readFileSync(cacheFile, 'utf8')) as BuildCacheEntry;
            cached = parsed.fingerprint === fingerprints.get(dir);
          } catch {
            cached = false;
          }
        }
        return `${dir}${cached ? '(cached)' : '(build)'}`;
      });
      console.info(`  Wave ${index + 1}: ${items.join(', ')}`);
    });
    return;
  }

  mkdirSync(cacheDir, { recursive: true });
  const totalStart = performance.now();
  const pendingDeps = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  const targetSet = new Set(targets);

  for (const dir of targets) {
    const deps = (graph.get(dir) as WorkspacePackageNode).buildableDeps.filter((d) => targetSet.has(d));
    pendingDeps.set(dir, deps.length);
    for (const d of deps) {
      const list = dependents.get(d) ?? [];
      list.push(dir);
      dependents.set(d, list);
    }
  }

  const queue = [...pendingDeps.entries()].filter(([, deg]) => deg === 0).map(([dir]) => dir).sort();
  let running = 0;
  let builtCount = 0;
  let cachedCount = 0;
  let failed: { dir: string; output: string } | null = null;

  await new Promise<void>((done) => {
    const launchNext = (): void => {
      if (failed && running === 0) {
        done();
        return;
      }
      while (!failed && running < concurrency && queue.length > 0) {
        const dir = queue.shift() as string;
        const node = graph.get(dir) as WorkspacePackageNode;
        const fp = fingerprints.get(dir) as string;
        const cacheFile = join(cacheDir, `${dir}.json`);

        let hit = false;
        if (!force && existsSync(cacheFile) && hasBuiltOutput(node.path)) {
          try {
            const prev = JSON.parse(readFileSync(cacheFile, 'utf8')) as BuildCacheEntry;
            hit = prev.fingerprint === fp;
          } catch {
            hit = false;
          }
        }

        if (hit) {
          cachedCount++;
          console.info(`[cached] ${node.name} (packages/${dir})`);
          for (const nextDir of dependents.get(dir) ?? []) {
            const left = (pendingDeps.get(nextDir) ?? 1) - 1;
            pendingDeps.set(nextDir, left);
            if (left === 0) queue.push(nextDir);
          }
          queue.sort();
          continue;
        }

        running++;
        void runPackageBuild(dir, repositoryRoot).then((res) => {
          running--;
          if (res.code !== 0) {
            if (!failed) failed = { dir, output: res.output };
          } else {
            builtCount++;
            console.info(`[built ${res.durationMs}ms] ${node.name} (packages/${dir})`);
            const entry: BuildCacheEntry = {
              fingerprint: fp,
              builtAt: new Date().toISOString(),
              durationMs: res.durationMs,
            };
            writeFileSync(cacheFile, `${JSON.stringify(entry, null, 2)}\n`, 'utf8');
            for (const nextDir of dependents.get(dir) ?? []) {
              const left = (pendingDeps.get(nextDir) ?? 1) - 1;
              pendingDeps.set(nextDir, left);
              if (left === 0) queue.push(nextDir);
            }
            queue.sort();
          }
          if ((queue.length === 0 && running === 0) || (failed && running === 0)) {
            done();
          } else {
            launchNext();
          }
        });
      }
      if (queue.length === 0 && running === 0) done();
    };
    launchNext();
  });

  if (failed) {
    console.error(`\n[build-packages] FAILED in packages/${(failed as { dir: string }).dir}:`);
    console.error((failed as { output: string }).output);
    process.exit(1);
  }

  const totalMs = Math.round(performance.now() - totalStart);
  console.info(
    `[build-packages] ${builtCount} built, ${cachedCount} cached (${targets.length} total) in ${(totalMs / 1000).toFixed(2)}s`,
  );
}

if (import.meta.main) {
  await main();
}
