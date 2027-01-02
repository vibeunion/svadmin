import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import policy from './architecture-boundaries.json';
import { checkWorkspaceTiers } from './check-workspace-tiers';

const root = resolve(import.meta.dir, '..');
const ignored = new Set(['node_modules', 'dist', '.svelte-kit', 'build', '.git', 'styled-system']);
const failures: string[] = [];

function checkFeatureRoots(): void {
  const legacyPages = resolve(root, 'example/src/pages');
  if (existsSync(legacyPages) && readdirSync(legacyPages).length > 0) {
    failures.push('example/src/pages: legacy page directory is forbidden; add new pages under example/src/features/<module>');
  }

  const featuresRoot = resolve(root, 'example/src/features');
  if (!existsSync(featuresRoot)) return;
  for (const entry of readdirSync(featuresRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const entrypoint = resolve(featuresRoot, entry.name, 'index.ts');
    if (!existsSync(entrypoint)) {
      failures.push(`example/src/features/${entry.name}: every feature must expose a public index.ts entrypoint`);
    }
  }
}

function walk(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (['.ts', '.svelte'].includes(extname(entry.name))
      && !entry.name.endsWith('.d.ts')
      && !path.includes('.test.')
      && !path.includes('.spec.')) files.push(path);
  }
  return files;
}

// Windows 上 relative() 返回反斜杠，统一转成 POSIX 分隔符以匹配策略表里的路径键。
function repoRelative(path: string): string {
  return relative(root, path).replace(/\\/gu, '/');
}

function checkSize(path: string): void {
  const name = repoRelative(path);
  const lines = readFileSync(path, 'utf8').split(/\r?\n/u).length;
  const baseline = policy.largeFileBaseline[name as keyof typeof policy.largeFileBaseline];
  if (baseline !== undefined) {
    if (lines > baseline) failures.push(`${name}: ${lines} lines exceeds baseline ${baseline}`);
  } else if (lines > policy.maxSourceLines) {
    failures.push(`${name}: ${lines} lines exceeds module limit ${policy.maxSourceLines}`);
  }
}

function checkFeatureImports(path: string): void {
  const name = repoRelative(path);
  const feature = name.match(/^(?:example\/src|packages\/[^/]+\/src)\/features\/([^/]+)\//u)?.[1];
  if (feature === undefined) return;
  const source = readFileSync(path, 'utf8');
  for (const match of source.matchAll(/(?:from\s+|import\s*\(\s*)['"]([^'"]+)['"]/gu)) {
    const specifier = match[1];
    if (specifier === undefined || !specifier.startsWith('.')) continue;
    const target = relative(root, resolve(dirname(path), specifier)).replace(/\\/gu, '/');
    const targetFeature = target.match(/^(?:example\/src|packages\/[^/]+\/src)\/features\/([^/]+)\//u)?.[1];
    if (targetFeature !== undefined && targetFeature !== feature) {
      failures.push(`${name}: private feature import crosses ${feature} -> ${targetFeature}`);
    }
  }
}

function checkFeaturePublicImports(path: string): void {
  const name = repoRelative(path);
  const sourceFeature = name.match(/^(?:example\/src|packages\/[^/]+\/src)\/features\/([^/]+)\//u)?.[1];
  const source = readFileSync(path, 'utf8');
  for (const match of source.matchAll(/(?:from\s+|import\s*\(\s*)['"]([^'"]+)['"]/gu)) {
    const specifier = match[1];
    if (specifier === undefined || !specifier.startsWith('.')) continue;
    const target = relative(root, resolve(dirname(path), specifier)).replace(/\\/gu, '/');
    const targetMatch = target.match(/^(?:example\/src|packages\/[^/]+\/src)\/features\/([^/]+)\/(.+)$/u);
    if (targetMatch === null || targetMatch[1] === sourceFeature) continue;
    const entry = targetMatch[2].replace(/\.(?:js|ts|svelte)$/u, '');
    if (entry !== 'index' && entry !== 'data') {
      failures.push(`${name}: feature import must use public index.ts or data.ts, got ${specifier}`);
    }
  }
}

function extractRuntimeRelativeSpecifiers(path: string, source: string): string[] {
  const scriptSource = path.endsWith('.svelte')
    ? [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gu)].map(match => match[1] ?? '').join('\n')
    : source;
  // 按分号/换行线性扫描顶层 import/export 语句，避免多行正则回溯。
  const cleaned = scriptSource
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/^[ \t]*\/\/.*$/gmu, '');
  const specifiers: string[] = [];
  const lines = cleaned.split(/\r?\n/u);
  let pending: string | null = null;

  for (const line of lines) {
    if (pending === null) {
      if (!/^[ \t]*(?:import|export)\b/u.test(line)) continue;
      if (/^[ \t]*(?:import|export)[ \t]+type\b/u.test(line)) continue;
      // 跳过 export const/function/class/interface/enum/default 等声明
      if (/^[ \t]*export[ \t]+(?:default|const|let|var|function|async|class|interface|enum|declare)\b/u.test(line)) continue;
      pending = line;
    } else {
      pending += ` ${line.trim()}`;
    }

    const fromMatch = pending.match(/\bfrom[ \t]+['"](\.[^'"]+)['"]/u);
    if (fromMatch !== null) {
      const specifier = fromMatch[1];
      if (specifier !== undefined) {
        const brace = pending.match(/\{([^}]*)\}/u);
        const isAllTypeBrace = brace !== null
          && !pending.includes('*')
          && !/^[ \t]*(?:import|export)[ \t]+[A-Za-z_$]/u.test(pending)
          && (() => {
            const members = (brace[1] ?? '').split(',').map(part => part.trim()).filter(Boolean);
            return members.length > 0 && members.every(member => member.startsWith('type '));
          })();
        if (!isAllTypeBrace) specifiers.push(specifier);
      }
      pending = null;
      continue;
    }

    // 单行裸 import 或带分号结束的声明不再向后延续
    if (pending.includes(';') || pending.length > 2000) {
      pending = null;
    }
  }
  return specifiers;
}

function checkRuntimeCycles(files: readonly string[]): void {
  const runtimeFiles = files.filter(file => {
    if (file.includes('.stories.')) return false;
    const rel = relative(root, file).replace(/\\/gu, '/');
    return !rel.includes('/vendor/');
  });
  const allowedCycles = new Set(
    (policy.allowedRuntimeCycles ?? []).map(group => [...group].sort().join(' <-> ')),
  );
  const fileSet = new Set(runtimeFiles);
  const adjacency = new Map<string, string[]>();

  for (const file of runtimeFiles) {
    const source = readFileSync(file, 'utf8');
    const deps: string[] = [];
    for (const specifier of extractRuntimeRelativeSpecifiers(file, source)) {
      const base = resolve(dirname(file), specifier);
      const candidates = [
        base,
        `${base}.ts`,
        `${base}.svelte`,
        `${base}.svelte.ts`,
        base.replace(/\.js$/u, '.ts'),
        base.replace(/\.js$/u, '.svelte.ts'),
        resolve(base, 'index.ts'),
      ];
      const hit = candidates.find(candidate => fileSet.has(candidate));
      if (hit !== undefined && hit !== file) deps.push(hit);
    }
    adjacency.set(file, [...new Set(deps)]);
  }

  let nextIndex = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];

  const visit = (node: string): void => {
    indices.set(node, nextIndex);
    lowlink.set(node, nextIndex);
    nextIndex++;
    stack.push(node);
    onStack.add(node);

    for (const dep of adjacency.get(node) ?? []) {
      if (!indices.has(dep)) {
        visit(dep);
        lowlink.set(node, Math.min(lowlink.get(node) ?? 0, lowlink.get(dep) ?? 0));
      } else if (onStack.has(dep)) {
        lowlink.set(node, Math.min(lowlink.get(node) ?? 0, indices.get(dep) ?? 0));
      }
    }

    if (lowlink.get(node) === indices.get(node)) {
      const scc: string[] = [];
      while (true) {
        const current = stack.pop();
        if (current === undefined) break;
        onStack.delete(current);
        scc.push(relative(root, current).replace(/\\/gu, '/'));
        if (current === node) break;
      }
      if (scc.length > 1) {
        const signature = scc.sort().join(' <-> ');
        if (!allowedCycles.has(signature)) {
          failures.push(`Runtime circular dependency detected (${scc.length} files): ${signature}`);
        }
      }
    }
  };

  for (const file of runtimeFiles) {
    if (!indices.has(file)) visit(file);
  }
}

export interface SurfaceAreaCeiling {
  readonly directory: string;
  readonly pattern: string;
  readonly maxCount: number;
  readonly remediation: string;
}

export interface ArchitecturePolicyExtensions {
  readonly maxHandAuthoredCssLineLength: number;
  readonly handAuthoredCssPaths: readonly string[];
  readonly forbiddenLegacyUiStylePaths: readonly string[];
  readonly surfaceAreaCeilings: readonly SurfaceAreaCeiling[];
}

export function checkForbiddenLegacyPaths(
  repoRoot: string,
  forbiddenPaths: readonly string[],
): string[] {
  const issues: string[] = [];
  for (const relPath of forbiddenPaths) {
    const absPath = resolve(repoRoot, relPath);
    if (existsSync(absPath)) {
      issues.push(
        `${relPath}: retired legacy UI stylesheet path must remain removed.\n  Fix: Consolidate tokens in packages/ui/src/styles/tokens.css, layered rules in packages/ui/src/styles/base.css, and @theme mappings in packages/ui/src/tailwind.css.`,
      );
    }
  }
  return issues;
}

export function checkHandAuthoredCssLineLengths(
  repoRoot: string,
  cssPaths: readonly string[],
  maxLineLength: number,
): string[] {
  const issues: string[] = [];
  for (const relPath of cssPaths) {
    const absPath = resolve(repoRoot, relPath);
    if (!existsSync(absPath)) continue;
    const lines = readFileSync(absPath, 'utf8').split(/\r?\n/u);
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? '';
      if (line.length > maxLineLength) {
        issues.push(
          `${relPath}:${index + 1}: line length ${line.length} exceeds readable CSS limit ${maxLineLength}.\n  Fix: Format hand-authored CSS as multi-line indented rules instead of minifying into single lines.`,
        );
        break;
      }
    }
  }
  return issues;
}

export function checkSurfaceAreaCeilings(
  repoRoot: string,
  ceilings: readonly SurfaceAreaCeiling[],
): string[] {
  const issues: string[] = [];
  for (const ceiling of ceilings) {
    const absDir = resolve(repoRoot, ceiling.directory);
    if (!existsSync(absDir)) continue;
    const matcher = new RegExp(ceiling.pattern, 'u');
    const count = readdirSync(absDir).filter(name => matcher.test(name)).length;
    if (count > ceiling.maxCount) {
      issues.push(
        `${ceiling.directory} (/${ceiling.pattern}/): ${count} files exceeds frozen ceiling ${ceiling.maxCount}.\n  Fix: ${ceiling.remediation}`,
      );
    }
  }
  return issues;
}

if (import.meta.main) {
  checkFeatureRoots();
  const files = policy.sourceRoots.flatMap(sourceRoot => walk(resolve(root, sourceRoot)));
  for (const file of files) {
    checkSize(file);
    checkFeatureImports(file);
    checkFeaturePublicImports(file);
  }
  checkRuntimeCycles(files);
  const extendedPolicy = policy as typeof policy & ArchitecturePolicyExtensions;
  failures.push(
    ...checkWorkspaceTiers(root),
    ...checkForbiddenLegacyPaths(root, extendedPolicy.forbiddenLegacyUiStylePaths),
    ...checkHandAuthoredCssLineLengths(
      root,
      extendedPolicy.handAuthoredCssPaths,
      extendedPolicy.maxHandAuthoredCssLineLength,
    ),
    ...checkSurfaceAreaCeilings(root, extendedPolicy.surfaceAreaCeilings),
  );
  if (failures.length > 0) throw new Error(`Architecture boundary check failed:\n${failures.join('\n')}`);
  console.info(
    `Architecture boundaries passed for ${files.length} source files (0 unexpected runtime cycles, CSS readability & surface ceilings intact).`,
  );
}
